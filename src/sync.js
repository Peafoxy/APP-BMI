import { idb, TABLES, compterEnAttente } from "./db";
import { messagesASigner } from "./lib/ecritPar";
import { planAbandon, suppressionsParasitesDePrime, suppressionsParasitesDeCorrection, chantiersARedresserDePrime, ventesRefuseesAuClient, suitesRefuseesAuClient, marqueDeLectureRefusee, ligneWhatsappRefusee } from "./lib/abandonLot";
import { fusionner } from "./lib/fusion";
import { creerVerrou } from "./lib/fileUnique";
import { supabase, supabaseConfigure, assurerSession, etatAuth, marquerSessionPerdue, aDesIdentifiants } from "./supabaseClient";
import { sessionPerdueSelon, MESSAGE_SESSION_PERDUE } from "./lib/verrou";
import { prendreVersionServeur, horodatee, CLE_RELECTURE_HORLOGE, fautTelecharger, SEUIL_LECTURE_DIRECTE, peutSauterLaLecture } from "./lib/versionDistante";
import { mesurerParLaBase } from "./horloge";

// Moteur de synchronisation :
// - toutes les écritures se font d'abord en LOCAL (instantané, hors ligne)
// - dès que la connexion est là, on POUSSE l'outbox vers Supabase
// - puis on TIRE les modifications faites par les autres appareils
// - en cas de conflit sur un même enregistrement : la modification la plus
//   récente gagne — À L'ENVOI COMME À LA RÉCEPTION. Avant d'écrire sur le
//   serveur, on vérifie qu'on n'écrase pas plus récent que soi, et qu'on ne
//   ressuscite pas un enregistrement supprimé ailleurs.

let minuterie = null;
let rappel = null;
// ⚠ DÉFAUT SIGNALÉ PAR TIMO (20/08/2026) : « l'envoi des écritures prend
// souvent du temps ». La cause n'était pas le rythme de vingt secondes, mais
// ceci : une demande d'envoi arrivant pendant qu'un cycle tournait était
// purement ABANDONNÉE. Une vente enregistrée à ce moment-là attendait donc le
// rappel suivant. Le verrou mémorise désormais ces demandes (lib/fileUnique.js).
const verrouSync = creerVerrou();

// « serveurJoignable » est vrai seulement si le DERNIER échange avec Supabase a
// réussi. Auparavant, le voyant affichait « En ligne » dès que Windows avait du
// réseau et que les clés existaient — même si le serveur ne répondait pas du tout.
// Un voyant qui ment est pire que pas de voyant.
let serveurJoignable = true;

// Le dernier geste REFUSÉ par une règle du serveur (vague 3, étape 1) :
// { lot, tables, motif, cles }. Montré à l'écran ; l'administrateur
// principal peut l'abandonner (abandonnerGesteRefuse) pour libérer le reste
// de la file. Remis à null à chaque cycle d'envoi qui n'en rencontre pas.
let refusEnCours = null;

// 🔎 25/12/2026 (DJEDJE : « new row violates … wa_conversations_visibles » sans qu'on sache QUELLE ligne) :
// une ligne de 📲 WhatsApp refusée dit CE QU'ELLE EST (de qui, quel modèle, début du texte, conversation),
// pour retrouver la cause au lieu de deviner. Rien d'autre qu'une phrase en plus ; jamais pour les autres tables.
function resumeLigneRefusee(op) {
  try {
    if (op?.table !== "messages" || !op.data) return "";
    const d = op.data;
    return `\n\n🔎 Ligne refusée : canal « ${d.canal || "?"} » · de « ${d.de_id || "?"} » · modèle « ${d.wa_modele || (d.wa_acces ? "accès" : "aucun")} » · conversation « ${d.wa_tel || "?"} » · « ${String(d.texte || "").slice(0, 60)} »`;
  } catch { return ""; }
}

async function notifier(rafraichir = false, erreur = "") {
  if (!rappel) return;
  rappel({
    enLigne: navigator.onLine,
    supabaseOk: supabaseConfigure && serveurJoignable,
    enAttente: await compterEnAttente(),
    rafraichir,
    erreur,
    refus: refusEnCours,
    // La session est tombée et rien en mémoire ne peut la rouvrir : l'écran
    // se verrouille et demande le mot de passe (Timo, 09/09/2026).
    sessionPerdue: etatAuth.sessionPerdue === true && !aDesIdentifiants(),
  });
}

// ⚠ LE FILET (vague 3, étape 1). Retire de la file le geste refusé ET ce qui
// attendait derrière lui sur les mêmes enregistrements, remet la copie
// locale à l'état d'avant, et demande au serveur de rendre ce qu'une
// suppression locale n'avait pas gardé. Le calcul est dans lib/abandonLot.js
// (pur, rejoué par le banc) ; ici on l'applique. Réservé à l'administrateur
// principal par l'écran (App.jsx) — c'est lui qui décide qu'un geste refusé
// ne doit pas être enregistré.
export async function abandonnerGesteRefuse(refus) {
  const ops = await idb.outbox.orderBy("seq").toArray();
  const plan = planAbandon(ops, refus);
  await idb.transaction("rw", [...TABLES.map((t) => idb.table(t)), idb.outbox, idb.meta], async () => {
    for (const seq of plan.seqs) await idb.outbox.delete(seq);
    for (const r of plan.restaurations) {
      if (r.base) await idb.table(r.table).put(r.base);
      else await idb.table(r.table).delete(r.id);
    }
    for (const t of plan.aRetelecharger) {
      await idb.meta.put({ cle: `derniere_sync:${t}`, valeur: "1970-01-01T00:00:00Z" });
    }
  });
  refusEnCours = null;
  return plan;
}

// Les écouteurs sont mémorisés pour être RETIRÉS à l'arrêt. Sans cela, ils
// s'accumulaient à chaque déconnexion/reconnexion, déclenchant plusieurs
// synchronisations simultanées.
let ecouteurEnLigne = null;
let ecouteurHorsLigne = null;
let ecouteurReveil = null;
export const INTERVALLE_SYNC_MS = 60000;
// ⚡ 18/11/2026 : le moment de la dernière LECTURE réelle de chaque table (dans
// cette page) et l'état de la fonction `dernieres_modifs` de la base.
const lecturesTables = new Map();
let baseSansModifs = false; // vrai si le SQL n'est pas collé : on lit comme avant

// Une seule question à la base : la dernière modification de chaque table.
// Ne lève jamais ; null = pas de réponse, on lit tout comme avant.
async function lireDernieresModifs() {
  if (baseSansModifs) return null;
  try {
    const { data, error } = await supabase.rpc("dernieres_modifs");
    if (error) {
      if (error.code === "PGRST202" || error.code === "42883" || /dernieres_modifs/.test(error.message || "")) baseSansModifs = true;
      return null;
    }
    return data && typeof data === "object" ? data : null;
  } catch {
    return null;
  }
}

export function demarrerSync(callback) {
  arreterSync(); // on ne démarre jamais deux fois
  rappel = callback;
  ecouteurEnLigne = () => synchroniser();
  ecouteurHorsLigne = () => notifier(false);
  // ⚠ Timo (09/09/2026) : pour que la session tombe moins souvent, on la
  // renouvelle AU RÉVEIL de l'appareil (PC qui sort de veille, onglet qui
  // redevient visible) — avant qu'une lecture n'échoue. synchroniser()
  // commence par assurerSession(), qui rafraîchit un jeton près d'expirer.
  ecouteurReveil = () => { if (document.visibilityState === "visible") synchroniser(); };
  window.addEventListener("online", ecouteurEnLigne);
  window.addEventListener("offline", ecouteurHorsLigne);
  document.addEventListener("visibilitychange", ecouteurReveil);
  // 18/11/2026 (quota de journaux Supabase à 95 %) : toutes les 60 secondes, plus 20.
  // Chaque passage lit ~25 tables = ~28 lignes de journal ; trois fois moins de
  // passages = trois fois moins de journaux. Un changement arrive chez les autres
  // en 1 min au plus (au réveil de l'appareil ou après une écriture : tout de suite).
  minuterie = setInterval(ecouteurEnLigne, INTERVALLE_SYNC_MS);
  ecouteurEnLigne();
}

export function arreterSync() {
  lecturesTables.clear(); // un autre compte ne reprend jamais les « déjà lue » du précédent
  if (minuterie) clearInterval(minuterie);
  if (ecouteurEnLigne) window.removeEventListener("online", ecouteurEnLigne);
  if (ecouteurHorsLigne) window.removeEventListener("offline", ecouteurHorsLigne);
  if (ecouteurReveil) document.removeEventListener("visibilitychange", ecouteurReveil);
  minuterie = null;
  ecouteurEnLigne = null;
  ecouteurHorsLigne = null;
  ecouteurReveil = null;
  rappel = null;
}

// Marge de sécurité sur le curseur de synchronisation.
// Les dates sont écrites par les APPAREILS, pas par le serveur : si l'horloge
// d'un téléphone avance de quelques minutes, il écrit des dates « dans le
// futur ». Sans marge, les autres appareils sauteraient définitivement tout ce
// qui s'écrit pendant cet écart. On relit donc systématiquement les 10 dernières
// minutes : quelques lignes redondantes valent mieux qu'une vente perdue.
// Le serveur sait-il appliquer un lot d'écritures d'un seul bloc ? On le
// découvre au premier essai. S'il ne connaît pas la fonction (script SQL pas
// encore lancé), on cesse d'essayer pour la session et tout repasse par les
// envois séparés — l'application marche exactement comme avant.
let lotIndisponible = false;

const MARGE_HORLOGE_MS = 10 * 60 * 1000;
const PAGE = 1000; // plafond imposé par Supabase

const reculer = (iso, ms) => {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return "1970-01-01T00:00:00Z";
  return new Date(Math.max(0, t - ms)).toISOString();
};

// 📅 12/10/2026 : une table que l'application connaît mais que le serveur
// n'a pas encore (le SQL de Timo pas encore collé). PostgREST le dit par son
// code (PGRST205), PostgreSQL par 42P01.
export const tableAbsenteDuServeur = (e) => {
  const code = String(e?.code || "");
  return code === "PGRST205" || code === "42P01" || /Could not find the table|relation .* does not exist/i.test(String(e?.message || ""));
};
export const cleTableAbsente = (t) => `table_absente:${t}`;
// Vrai si la dernière lecture a trouvé la table absente du serveur.
export async function tableAbsente(t) {
  try { return !!(await idb.meta.get(cleTableAbsente(t))); } catch { return false; }
}

// Lit TOUTES les lignes d'une table, page par page.
// Sans .order() ni pagination, Supabase renvoie 1000 lignes AU HASARD sans
// prévenir : c'est la panne silencieuse par excellence.
async function lireTout(table, colonneDate, depuis) {
  const tout = [];
  let de = 0;
  for (;;) {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .gt(colonneDate, depuis)
      .order(colonneDate, { ascending: true })
      .range(de, de + PAGE - 1);
    if (error) throw error;
    const lot = data || [];
    tout.push(...lot);
    if (lot.length < PAGE) break;   // dernière page
    de += PAGE;
    if (de > 200000) break;         // garde-fou : jamais de boucle infinie
  }
  return tout;
}

// 📉 L'étiquette seule (id + heure du serveur) de ce qui a changé depuis
// `depuis` — quelques octets par ligne (04/11/2026, quota d'Egress).
async function lireEtiquettes(table, depuis) {
  const tout = [];
  let de = 0;
  for (;;) {
    const { data, error } = await supabase
      .from(table)
      .select("id,updated_at")
      .gt("updated_at", depuis)
      .order("updated_at", { ascending: true })
      .range(de, de + PAGE - 1);
    if (error) throw error;
    const lot = data || [];
    tout.push(...lot);
    if (lot.length < PAGE) break;
    de += PAGE;
    if (de > 200000) break;
  }
  return tout;
}

// Les lignes entières, par identifiant, en petits lots (une adresse trop
// longue serait refusée). Une ligne disparue entre-temps est simplement absente.
async function lireParIds(table, ids) {
  const tout = [];
  for (let i = 0; i < ids.length; i += 50) {
    const { data, error } = await supabase.from(table).select("*").in("id", ids.slice(i, i + 50));
    if (error) throw error;
    tout.push(...(data || []));
  }
  return tout;
}

// ============ AMORÇAGE DES COMPTES — RETIRÉ DU DÉMARRAGE ============
// ⚠ Cette fonction téléchargeait TOUTE la table des comptes sur un appareil
// neuf, avant toute connexion. C'est elle qui imposait de laisser `users`
// lisible sans session — l'ouverture par laquelle les téléphones du
// personnel, et de quoi recalculer les mots de passe des clients,
// s'échappaient (audit du 19/08/2026).
//
// Elle n'est PLUS APPELÉE au démarrage : l'écran de connexion demande
// désormais au serveur la seule fiche correspondant à l'identifiant saisi,
// et ne l'obtient qu'avec le bon mot de passe (api/chercher-compte.js).
//
// Conservée telle quelle, sans appelant : après la fermeture de la lecture
// publique elle ne renvoie plus rien, et son échec est déjà silencieux. Elle
// reste utile comme point de reprise si l'on devait un jour réamorcer un
// parc entier depuis un poste d'administration.
export async function amorcerComptes() {
  if (!supabaseConfigure || !navigator.onLine) return false;
  try {
    const { data, error } = await supabase.from("users").select("*");
    if (error) throw error;
    for (const ligne of data || []) {
      const local = await idb.table("users").get(ligne.id);
      const tsDistant = String(ligne.data?.updated_at || ligne.updated_at || "");
      if (!local || String(local.updated_at || "") < tsDistant) {
        await idb.table("users").put(ligne.data);
      }
    }
    return true;
  } catch (e) {
    console.warn("Amorçage des comptes reporté :", e?.message || e);
    return false;
  }
}

// ⚠ amorcerBoutiques() a été RETIRÉE (05/10/2026) : elle lisait la table des
// boutiques SANS connexion, porte fermée côté base le même jour (la fiche
// porte le loyer, le cachet, les numéros mobiles). L'écran de connexion
// prend son apparence par api/apparence.js, qui ne renvoie que l'habillage.

// Synchronisation d'OUVERTURE DE SESSION.
// Différence avec la synchro normale : on s'assure d'abord que TOUT ce qui a été
// créé hors ligne est bien PARTI vers le serveur, avant de lire quoi que ce soit.
// C'est ce qui protège les ventes du matin faites sans réseau : elles ne peuvent
// pas être écrasées par une lecture, puisqu'elles sont envoyées en premier.
export async function synchroniserOuverture() {
  if (!supabaseConfigure || !navigator.onLine) {
    await notifier(false);
    return;
  }
  // 1er passage : pousse la file d'attente + première lecture.
  await synchroniser();

  // S'il reste des éléments non envoyés (réseau lent, gros volume), on réessaie
  // quelques fois. On ne lit JAMAIS par-dessus une file encore pleine.
  for (let i = 0; i < 3; i++) {
    const reste = await compterEnAttente();
    if (reste === 0) break;
    await new Promise((r) => setTimeout(r, 1500));
    await synchroniser();
  }
}

export async function synchroniser(options = {}) {
  if (!verrouSync.prendre(options.urgent)) return;
  // ⚠ CE CHEMIN DOIT RELÂCHER LE VERROU. Il sort de la fonction AVANT le
  // try/finally qui s'en charge d'ordinaire : sans ce relâchement, une seule
  // tentative hors ligne garderait le verrou pour toujours et plus rien ne se
  // synchroniserait de la session. (Piège rencontré en écrivant ce correctif.)
  if (!supabaseConfigure || !navigator.onLine) {
    // On ne rejoue PAS une demande en attente ici : hors ligne, elle
    // échouerait pareil. Le rappel des vingt secondes la reprendra dès le
    // retour du réseau.
    verrouSync.relacher();
    await notifier(false);
    return;
  }
  let recuQuelqueChose = false;
  let derniereErreur = "";

  // try/finally : quoi qu'il arrive, le verrou sera relâché. Sans cela, une
  // seule exception inattendue bloquait la synchronisation pour toute la session.
  try {
    // ---------- 0) LA SESSION ----------
    // On tente d'établir une session sécurisée sans alarmer : tant que la base
    // est ouverte, son absence n'empêche rien. Un refus réel sera signalé plus bas.
    try { await assurerSession(); } catch (e) { console.warn("Session non établie :", e?.message || e); }
    // 🕓 15/10/2026 : à chaque synchronisation, la base dit l'heure elle-même
    // (heure_serveur). Lancée sans attendre : elle ne ralentit pas l'envoi.
    mesurerParLaBase(supabase);
    let echecReseau = false;

    // ---------- 1) POUSSER les modifications locales ----------
    // Chaque élément est traité indépendamment. MAIS si un élément échoue, on
    // saute les suivants qui portent sur le MÊME enregistrement : sinon une
    // suppression pourrait passer avant la création qu'elle est censée annuler.
    try {
      let ops = await idb.outbox.orderBy("seq").toArray();
      // ⚠⚠ 07/10/2026 : les effacements de messages emportés par un paiement
      // de part d'installation (défaut réparé dans construirePaiementPrime)
      // sont retirés de la file AVANT tout envoi ; les messages sont relus en
      // entier pour revenir sur l'appareil. Le paiement, lui, part.
      // …de même pour un devis corrigé et renvoyé (20/10/2026) : les lignes
      // de 📲 WhatsApp qu'il effaçait reviennent par la relecture.
      const parasites = new Set([...suppressionsParasitesDePrime(ops), ...suppressionsParasitesDeCorrection(ops)]);
      if (parasites.size) {
        for (const seq of parasites) await idb.outbox.delete(seq);
        ops = ops.filter((op) => !parasites.has(op.seq));
        await idb.meta.delete("derniere_sync:messages");
        console.warn(`${parasites.size} effacement(s) de messages retiré(s) de la file (paiement de part d'installation, devis corrigé) : les messages sont relus.`);
      }
      // …une vente écrite par l'appareil d'un CLIENT (23/10/2026) : la base la
      // refuse toujours ; on la retire, et les ventes sont relues.
      let roleSession = "";
      try { roleSession = (await supabase.auth.getSession())?.data?.session?.user?.app_metadata?.role || ""; } catch { /* sans session : rien à retirer */ }
      const refuseesClient = new Set(ventesRefuseesAuClient(ops, roleSession));
      if (refuseesClient.size) {
        for (const seq of refuseesClient) await idb.outbox.delete(seq);
        ops = ops.filter((op) => !refuseesClient.has(op.seq));
        await idb.meta.delete("derniere_sync:ventes");
        await idb.meta.delete("derniere_sync:messages");
        console.warn(`${refuseesClient.size} écriture(s) de vente retirée(s) de la file : un compte client n'écrit pas les ventes, elles sont relues.`);
      }
      // …la dette et les frais du chantier écrits par un CLIENT qui accepte un
      // devis corrigé (16/11/2026) : la base les refuse ; on les retire, et les
      // deux tables sont relues. Un administrateur les mettra à jour.
      const suitesClient = new Set(suitesRefuseesAuClient(ops, roleSession));
      if (suitesClient.size) {
        for (const seq of suitesClient) await idb.outbox.delete(seq);
        ops = ops.filter((op) => !suitesClient.has(op.seq));
        await idb.meta.delete("derniere_sync:dettes");
        await idb.meta.delete("derniere_sync:clients_installes");
        console.warn(`${suitesClient.size} écriture(s) retirée(s) de la file : un compte client n'écrit ni une dette ni les frais d'un chantier.`);
      }
      // …et les deux champs refusés au vendeur et au gérant sont retirés des
      // chantiers en attente (et de la copie locale, sinon le prochain geste
      // sur ce chantier les renverrait).
      const redresses = chantiersARedresserDePrime(ops);
      if (redresses.length) {
        for (const { seq, data, retires } of redresses) {
          await idb.outbox.update(seq, { data });
          const local = await idb.table("clients_installes").get(data.id);
          if (local && Array.isArray(local.equipe)) {
            const equipe = local.equipe.map((e) => {
              const r = retires.find((x) => e && x.user_id === e.user_id);
              if (!r) return e;
              const c = { ...e };
              for (const k of r.champs) delete c[k];
              return c;
            });
            await idb.table("clients_installes").put({ ...local, equipe });
          }
        }
        const parSeq = new Map(redresses.map((r) => [r.seq, r.data]));
        ops = ops.map((op) => (parSeq.has(op.seq) ? { ...op, data: parSeq.get(op.seq) } : op));
        recuQuelqueChose = true;
        console.warn(`${redresses.length} chantier(s) en attente redressé(s) : champs de retenue retirés.`);
      }
      // ✍️ …et les messages écrits AVANT securite-47, encore dans la file,
      // reçoivent la marque du compte qui les a écrits sur cet appareil :
      // sinon la base refuserait de les relire, et le lot resterait coincé.
      let moiSession = "";
      try { moiSession = String((await supabase.auth.getSession())?.data?.session?.user?.email || "").split("@")[0]; } catch { /* sans session : rien à marquer */ }
      const aSigner = messagesASigner(ops, moiSession);
      if (aSigner.length) {
        for (const { seq, data } of aSigner) {
          await idb.outbox.update(seq, { data });
          const local = await idb.table("messages").get(data.id);
          if (local && !local.ecrit_par) await idb.table("messages").put({ ...local, ecrit_par: data.ecrit_par });
        }
        const parSeq = new Map(aSigner.map((r) => [r.seq, r.data]));
        ops = ops.map((op) => (parSeq.has(op.seq) ? { ...op, data: parSeq.get(op.seq) } : op));
      }
      const bloques = new Set();
      refusEnCours = null; // ce cycle dira s'il y en a encore un

      // ── AVANT D'ÉCRIRE, ON REGARDE CE QU'IL Y A EN FACE ──
      // Deux dangers, tous deux invisibles :
      //   1. écraser une modification PLUS RÉCENTE faite par un autre appareil
      //      (un téléphone resté 3 jours hors ligne pousse ses vieilles données) ;
      //   2. RESSUSCITER un enregistrement supprimé entre-temps par quelqu'un d'autre.
      // On récupère donc, en une requête par table, l'état distant des
      // enregistrements concernés — et on décide ensuite, au cas par cas.
      const tablesAbsentes = new Set(); // tables non encore créées sur le serveur
      const etatDistant = new Map();   // "table:id" → updated_at distant
      const supprimes = new Map();     // "table:id" → deleted_at
      try {
        const parTable = new Map();
        for (const op of ops) {
          if (op.op !== "upsert") continue;
          if (!parTable.has(op.table)) parTable.set(op.table, new Set());
          parTable.get(op.table).add(op.id);
        }
        for (const [table, jeu] of parTable) {
          const ids = [...jeu];
          for (let i = 0; i < ids.length; i += 100) { // par lots : l'URL a une longueur limite
            const lot = ids.slice(i, i + 100);
            const { data: dist, error: errDist } = await supabase.from(table).select("id,updated_at").in("id", lot);
            // Table absente côté serveur (migration SQL non appliquée) : on la saute
            // au lieu de bloquer TOUTE la synchronisation des autres tables.
            if (errDist && /could not find the table|does not exist|PGRST205/i.test(errDist.message || errDist.code || "")) {
              console.warn(`Table "${table}" absente sur le serveur, ignorée.`);
              tablesAbsentes.add(table);
              break;
            }
            for (const r of dist || []) etatDistant.set(`${table}:${r.id}`, String(r.updated_at || ""));
            const { data: morts } = await supabase
              .from("tombstones").select("record_id,deleted_at")
              .eq("table_name", table).in("record_id", lot);
            for (const m of morts || []) supprimes.set(`${table}:${m.record_id}`, String(m.deleted_at || ""));
          }
        }
      } catch (e) {
        // Si cette vérification échoue (réseau), on n'envoie rien ce cycle-ci
        // plutôt que d'écraser à l'aveugle. On réessaiera dans 20 secondes.
        console.warn("Vérification avant envoi impossible, envoi reporté :", e?.message || e);
        echecReseau = true;
        throw e;
      }

      // ── LES ÉCRITURES LIÉES PARTENT ENSEMBLE, OU PAS DU TOUT ──
      // Un versement écrit sa dépense ET met à jour la dette. Envoyées
      // séparément, la première pouvait passer et la seconde être refusée :
      // l'argent noté en caisse, la dette inchangée, pour toujours (point 8
      // de l'audit du 20/08/2026).
      //
      // Les opérations nées d'un même geste portent le même numéro de lot.
      // Celles qui vont par deux ou plus sont confiées au serveur en UN SEUL
      // appel, qui les applique d'un bloc (supabase/lot-1-ecriture-groupee.sql).
      //
      // ⚠ Volontairement limité aux lots MULTIPLES : le geste courant, qui
      // n'écrit qu'une ligne, garde le chemin éprouvé. Et si la fonction
      // serveur n'est pas installée, tout repasse d'un coup par ce chemin —
      // l'application fonctionne exactement comme avant.
      const traitees = new Set();
      if (!lotIndisponible) {
        const parLot = new Map();
        for (const op of ops) {
          if (!op.lot || tablesAbsentes.has(op.table)) continue;
          if (!parLot.has(op.lot)) parLot.set(op.lot, []);
          parLot.get(op.lot).push(op);
        }
        for (const [, groupe] of parLot) {
          if (groupe.length < 2) continue;
          // Une seule opération refusée d'avance (supprimée ailleurs, ou
          // version distante plus récente) et on laisse le lot au chemin
          // habituel, qui sait traiter ces cas un par un.
          const charge = [];
          let simple = true;
          for (const op of groupe) {
            if (op.op !== "upsert") { charge.push({ table: op.table, id: op.id, op: "delete" }); continue; }
            const cle = `${op.table}:${op.id}`;
            const tsBase = String(op.base?.updated_at || "");
            const tsDistant = etatDistant.get(cle);
            if (supprimes.get(cle) || (tsDistant && tsBase && tsDistant !== tsBase)) { simple = false; break; }
            charge.push({ table: op.table, id: op.id, data: op.data, updated_at: op.data?.updated_at });
          }
          if (!simple) continue;
          try {
            const { error } = await supabase.rpc("appliquer_lot", { operations: charge });
            if (error) throw error;
            for (const op of groupe) { await idb.outbox.delete(op.seq); traitees.add(op.seq); }
            // ⚠ Même réalignement que pour un envoi séparé : la copie locale
            // reprend l'horodatage RÉEL du serveur. Sans lui, la prochaine
            // modification de ces lignes partirait avec une version de départ
            // que le serveur ne reconnaît pas, et déclencherait une fusion
            // inutile. Étape séparée et non bloquante : l'écriture a réussi,
            // un souci ici ne doit jamais la faire passer pour un échec.
            try {
              const parTableLot = new Map();
              for (const op of groupe) {
                if (op.op !== "upsert") continue;
                if (!parTableLot.has(op.table)) parTableLot.set(op.table, []);
                parTableLot.get(op.table).push(op);
              }
              for (const [table, liste] of parTableLot) {
                const { data: ecrits } = await supabase
                  .from(table).select("id,updated_at").in("id", liste.map((o) => o.id));
                for (const ligne of ecrits || []) {
                  const op = liste.find((o) => o.id === ligne.id);
                  if (op && ligne.updated_at) {
                    await idb.table(table).put({ ...op.data, updated_at: ligne.updated_at });
                  }
                }
              }
            } catch (e3) {
              console.warn("Alignement de l'horodatage après lot reporté (sans conséquence) :", e3?.message || e3);
            }
          } catch (e) {
            const msg = String(e?.message || e?.code || e);
            if (/PGRST202|could not find the function|does not exist/i.test(msg)) {
              // Fonction pas encore installée : on n'insistera plus de la
              // session, et tout repart par le chemin habituel.
              lotIndisponible = true;
              console.warn("Écriture groupée indisponible sur ce serveur : envois séparés.");
            } else {
              // Refus réel : le lot ENTIER reste en attente. Rien n'est passé
              // à moitié — c'est précisément ce qu'on cherchait.
              for (const op of groupe) bloques.add(`${op.table}:${op.id}`);
              // ⚠ LE REFUS DOIT SE VOIR (vécu par Timo avec le compte ESSO,
              // 31/08/2026) : ce chemin ne remplissait PAS derniereErreur —
              // l'écran affichait « 3 à envoyer » sans un mot d'explication,
              // pendant que le serveur refusait toutes les 20 secondes. Un
              // refus silencieux est le pire des refus : on met le motif du
              // serveur sous les yeux de celui qui pourra le corriger.
              const contenuRefuseLot = e?.code === "42501" || /new row violates row-level security/i.test(msg);
              if (contenuRefuseLot) {
                refusEnCours = { lot: groupe[0].lot || null, tables: [...new Set(groupe.map((o) => o.table))],
                  motif: msg.slice(0, 200), cles: groupe.map((o) => `${o.table}:${o.id}`) };
              }
              derniereErreur = contenuRefuseLot
                ? `⛔ Le serveur REFUSE un groupe d'écritures (${groupe.map((o) => o.table).join(" + ")}) — se reconnecter n'y changera rien.\n\n`
                  + `Une règle de sécurité du serveur refuse l'un de ces enregistrements, et comme ils partent ensemble (tout ou rien), les autres attendent avec lui. `
                  + `Rien n'est perdu : tout reste sur cet appareil.\n\n`
                  + `Prévenez l'administrateur principal en lui montrant ce message :\n${msg.slice(0, 200)}`
                : `Envoi groupé (${groupe.map((o) => o.table).join(" + ")}) : ${msg.slice(0, 200)}`;
              console.warn("Lot refusé en entier (aucune écriture partielle) :", msg.slice(0, 120));
            }
          }
        }
      }

      for (const op of ops) {
        if (traitees.has(op.seq)) continue;            // déjà parti dans son lot
        if (tablesAbsentes.has(op.table)) continue; // serveur pas encore migré pour cette table
        const cle = `${op.table}:${op.id}`;
        if (bloques.has(cle)) continue; // un envoi précédent sur cet enregistrement a échoué
        try {
          if (op.op === "upsert") {
            const tsLocal = String(op.data?.updated_at || "");

            // La version que l'enregistrement portait quand NOUS l'avons
            // modifié. C'est notre point de repère : il vient du serveur
            // (réalignement après chaque envoi), donc le comparer à l'état
            // distant ne fait jamais intervenir l'horloge de cet appareil.
            const tsBase = String(op.base?.updated_at || "");

            // (1) L'enregistrement a été SUPPRIMÉ ailleurs, après notre modification ?
            //     Alors la suppression l'emporte : on ne le ressuscite pas.
            //     ⚠ On se compare à la version de départ, pas à l'heure locale :
            //     une montre en retard faisait auparavant passer une suppression
            //     ancienne pour postérieure à notre travail.
            const tsMort = supprimes.get(cle);
            if (tsMort && tsMort > (tsBase || tsLocal)) {
              await idb.table(op.table).delete(op.id);
              await idb.outbox.delete(op.seq);
              recuQuelqueChose = true;
              console.warn("Envoi abandonné : l'enregistrement a été supprimé ailleurs.", cle);
              continue;
            }

            // (2) Quelqu'un est-il passé sur cet enregistrement depuis que
            //     nous l'avons lu ?
            //
            //     ⚠ ON NE COMPARE PLUS DEUX HORLOGES (point 7 de l'audit).
            //     L'ancienne règle opposait l'heure de CET APPAREIL à celle du
            //     SERVEUR : sur un téléphone dont la montre retarde, une
            //     modification pourtant plus récente paraissait plus ancienne,
            //     l'envoi était abandonné et l'opération SUPPRIMÉE de la file.
            //     Le travail disparaissait sans un mot. Une marge de dix
            //     minutes existait déjà à la lecture (MARGE_HORLOGE_MS), mais
            //     jamais à l'envoi : c'est cette asymétrie qu'on corrige.
            //
            //     La question posée est maintenant factuelle : le serveur
            //     porte-t-il TOUJOURS la version que nous avions en main ?
            let aEnvoyer = op.data;
            const tsDistant = etatDistant.get(cle);
            const quelquUnEstPasse = tsDistant && tsBase && tsDistant !== tsBase;

            if (quelquUnEstPasse) {
              // (3) VRAI conflit. Plutôt que de choisir un gagnant — et de
              //     perdre un versement au passage (point 6) — on fusionne à
              //     trois : la base commune, notre version, la leur.
              const { data: distant } = await supabase
                .from(op.table).select("data").eq("id", op.id).limit(1);
              const leur = distant?.[0]?.data;
              if (leur) {
                aEnvoyer = fusionner(op.table, op.base, op.data, leur);
                await idb.table(op.table).put(aEnvoyer);
                console.warn("Conflit fusionné :", cle);
              }
            }

            const { error } = await supabase
              .from(op.table)
              .upsert({ id: op.id, data: aEnvoyer, updated_at: aEnvoyer.updated_at });
            if (error) throw error;
            // Le déclencheur SQL "horodatage_serveur" impose sa propre valeur de
            // updated_at (l'heure réelle du serveur), qui peut différer de celle
            // qu'on vient d'envoyer (horloge de cet appareil potentiellement
            // fausse). On essaie d'aligner la copie locale sur cette valeur de
            // référence — mais en ÉTAPE SÉPARÉE, non bloquante : l'écriture
            // ci-dessus a déjà réussi, un souci ici ne doit jamais la faire
            // repasser pour un échec (c'est justement ce qui s'est produit avec
            // .single(), trop strict, dans une version précédente de ce correctif).
            try {
              const { data: ecrit } = await supabase.from(op.table).select("updated_at").eq("id", op.id).limit(1);
              if (ecrit?.[0]?.updated_at) {
                await idb.table(op.table).put({ ...aEnvoyer, updated_at: ecrit[0].updated_at });
              }
            } catch (e2) {
              console.warn("Alignement de l'horodatage local reporté (sans conséquence) :", op.table, e2?.message || e2);
            }
          } else {
            const del = await supabase.from(op.table).delete().eq("id", op.id);
            if (del.error) throw del.error;
            const { error } = await supabase.from("tombstones").upsert({
              id: `${op.table}:${op.id}`,
              table_name: op.table,
              record_id: op.id,
              deleted_at: new Date().toISOString(),
            });
            if (error) throw error;
          }
          await idb.outbox.delete(op.seq); // confirmé : on retire du journal
        } catch (e) {
          const msg = String(e?.message || e);
          // 👁 Une simple marque « lu » sur le message d'un autre, dans une conversation devenue illisible : abandonnée.
          if ((e?.code === "42501" || /new row violates row-level security/i.test(msg)) && (marqueDeLectureRefusee(op, moiSession) || ligneWhatsappRefusee(op, msg))) {
            await idb.outbox.delete(op.seq);
            console.warn("Ligne WhatsApp refusée par le serveur (conversation confiée à un autre) : retirée de la file.", cle);
            continue;
          }
          bloques.add(cle); // on préserve l'ordre des opérations sur cet enregistrement
          const refusRLS = /row-level security|permission denied|JWT|policy/i.test(msg);
          // ⚠ DEUX REFUS TRÈS DIFFÉRENTS, longtemps confondus (relevé par
          // Timo, 18/08/2026) :
          //   • la session a expiré → se reconnecter règle tout ;
          //   • le CONTENU de la ligne est refusé par une règle du serveur
          //     (erreur 42501, « new row violates row-level security
          //     policy ») → se reconnecter n'y changera JAMAIS rien.
          // Les traiter pareil produisait le pire des cas : l'application
          // conseillait de se reconnecter, l'opération repartait, était
          // refusée à nouveau, toutes les 20 secondes, indéfiniment. Timo
          // l'a rencontré en créant une boutique de formation que le
          // serveur n'acceptait pas.
          const contenuRefuse = e?.code === "42501"
            || /new row violates row-level security/i.test(msg);
          // Un refus d'écriture du serveur signifie que la session sécurisée ne
          // vaut plus rien — même si supabase-js la croit encore valide. On la
          // marque MORTE : (1) assurerSession forcera son rétablissement au
          // prochain cycle au lieu de la croire sur parole ; (2) le bouton de
          // déconnexion offrira la sortie « se déconnecter sans envoyer »
          // (sinon : compteur figé pour toujours, en ligne, sans issue).
          // On ne déclare la session morte QUE si le refus peut venir d'elle.
          // Un contenu refusé n'a rien à voir avec la session : la marquer
          // morte enverrait l'utilisateur se reconnaître en boucle.
          if (refusRLS && !contenuRefuse) {
            Object.assign(etatAuth, { ok: false, raison: "Écriture refusée par le serveur — session à rétablir" });
          }
          // ⚠ Le texte accusait uniquement le cloisonnement réel/formation —
          // or d'autres règles refusent aussi (fiche prospect sans étiquette,
          // fiche d'un autre compte…). On dit ce qu'on SAIT — une règle a
          // refusé — et on montre le motif exact du serveur, seul indice
          // fiable pour corriger (leçon ESSO, 31/08/2026).
          if (contenuRefuse) {
            refusEnCours = { lot: op.lot || null, tables: [op.table], motif: msg.slice(0, 200), cles: [cle] };
          }
          derniereErreur = contenuRefuse
            ? `⛔ Le serveur REFUSE cet enregistrement (${op.table}) — se reconnecter n'y changera rien.\n\n`
              + `Une règle de sécurité du serveur refuse cette écriture. `
              + `L'enregistrement reste sur cet appareil, rien n'est perdu, mais il ne partira pas tant que la situation n'aura pas été corrigée.\n\n`
              + `Prévenez l'administrateur principal en lui montrant ce message :\n${msg.slice(0, 200)}${resumeLigneRefusee(op)}`
            : refusRLS
              ? `⚠ ${etatAuth.ok ? `Écriture refusée par Supabase (${op.table}) : ${msg}` : `Session sécurisée expirée — appuyez sur « Rétablir » en haut de l'écran et tapez votre mot de passe : les opérations en attente partiront aussitôt.`}`
              : `Envoi (${op.table}) : ${msg}`;
          console.warn("Élément non envoyé, on réessaiera :", op.table, msg);
        }
      }
    } catch (e) {
      echecReseau = true;
      // ⚠ 01/10/2026 (chapitre 24) : « Failed to fetch » à l'écran n'apprend rien
      // à personne. Le détail part dans la console, l'écran dit ce qui se passe.
      console.warn("Envoi vers le serveur impossible :", String(e?.message || e));
      derniereErreur = "Le serveur ne répond pas (réseau coupé ou trop faible). Rien n'est perdu : l'application réessaie toute seule.";
    }

    // ---------- 2) TIRER : suppressions D'ABORD, données ENSUITE ----------
    // L'ordre compte. Si on lisait les données avant d'appliquer les suppressions,
    // le marqueur de réinitialisation effacerait aussitôt ce qu'on vient de lire —
    // y compris la trace de l'effacement lui-même.
    try {
      // ⚠ CURSEUR PAR TABLE, pas un seul curseur global pour toutes les tables.
      // Avant, une seule valeur « derniere_sync » avançait dès qu'UNE table
      // réussissait — si une AUTRE table avait échoué ce cycle-là (session pas
      // encore prête, etc.), le curseur global avançait quand même derrière
      // elle, et cette table en retard ne pouvait alors plus JAMAIS rattraper
      // ce qu'elle avait raté : le curseur avait déjà dépassé ses données non
      // lues. C'est ce qui a fait qu'un appareil ayant connu un souci de
      // synchronisation passager gardait des données manquantes pour toujours.
      const curseurDe = async (cle) => (await idb.meta.get(cle))?.valeur || "1970-01-01T00:00:00Z";

      // ⚡ Un seul contrôle avant de lire : la base dit où en est chaque table.
      const modifs = await lireDernieresModifs();

      // 2a) Les suppressions distantes
      // Isolée dans son propre essai : sur un appareil neuf sans session encore
      // établie, cette lecture peut échouer (table verrouillée aux sessions
      // authentifiées) — ça ne doit PAS empêcher la suite de tourner, sinon la
      // table users (elle, publique) ne serait jamais atteinte : cercle vicieux
      // qui empêchait un nouveau compte de se reconnaître à la première connexion.
      try {
        const curseur = await curseurDe("derniere_sync:tombstones");
        const depuis = reculer(curseur, MARGE_HORLOGE_MS); // marge anti-décalage d'horloge
        let maxVu = curseur;
        const sauterMorts = peutSauterLaLecture({ maxServeur: modifs ? modifs.tombstones : undefined, curseur, derniereLectureMs: lecturesTables.get("tombstones"), maintenantMs: Date.now(), secuMs: MARGE_HORLOGE_MS });
        const morts = sauterMorts ? [] : await lireTout("tombstones", "deleted_at", depuis);
        if (!sauterMorts) lecturesTables.set("tombstones", Date.now());
        for (const m of morts) {
          if (m.table_name === "*") {
            // Réinitialisation générale : cet appareil vide sa base locale ET sa
            // file d'attente, sinon il repousserait ses vieilles données.
            // On ne traite CHAQUE réinitialisation QU'UNE FOIS : sans ce garde-fou,
            // une relecture complète (curseur remis à zéro) reviderait la file
            // d'attente à chaque fois — et détruirait des ventes faites hors ligne.
            const dejaVu = await idb.meta.get("reset_traite");
            if (!dejaVu || String(dejaVu.valeur) < String(m.deleted_at)) {
              await idb.transaction("rw", [...TABLES.map((t) => idb.table(t)), idb.outbox, idb.meta], async () => {
                await idb.outbox.clear();
                for (const t of TABLES) {
                  if (t === "users") continue;
                  await idb.table(t).clear();
                }
                await idb.meta.put({ cle: "reset_traite", valeur: m.deleted_at });
              });
              recuQuelqueChose = true;
              console.warn("Réinitialisation reçue : base locale vidée.");
            }
          } else if (TABLES.includes(m.table_name) && m.record_id === "__TRUNCATE__") {
            // Table entière vidée directement en SQL (TRUNCATE) : on vide la copie
            // locale de CETTE table, sans toucher aux autres — même logique de
            // "traité une seule fois" que la réinitialisation générale ci-dessus,
            // mais table par table.
            const cleTraite = `truncate_traite:${m.table_name}`;
            const dejaVu = await idb.meta.get(cleTraite);
            if (!dejaVu || String(dejaVu.valeur) < String(m.deleted_at)) {
              await idb.table(m.table_name).clear();
              await idb.meta.put({ cle: cleTraite, valeur: m.deleted_at });
              recuQuelqueChose = true;
              console.warn(`Vidage reçu pour "${m.table_name}" : copie locale effacée.`);
            }
          } else if (TABLES.includes(m.table_name)) {
            await idb.table(m.table_name).delete(m.record_id);
            recuQuelqueChose = true;
          }
          if (m.deleted_at > maxVu) maxVu = m.deleted_at;
        }
        await idb.meta.put({ cle: "derniere_sync:tombstones", valeur: maxVu });
      } catch (e) {
        console.warn("Lecture des suppressions distantes reportée :", e?.message || e);
      }

      // 2b) Les données des autres appareils — PAR LOTS EN PARALLÈLE plutôt
      // qu'une table après l'autre. Avant : 18 allers-retours réseau l'un
      // derrière l'autre, un temps total qui grossit avec le nombre de
      // tables. Maintenant : plusieurs tables interrogées EN MÊME TEMPS.
      //
      // Chaque table reste ISOLÉE (son propre essai, son propre curseur, sa
      // propre erreur) — voir synchroniserTable ci-dessous : c'était déjà le
      // cas avant, la parallélisation ne change QUE l'ordre d'exécution, pas
      // la logique de chacune. « users » reste joignable même sans session
      // (nouveau compte) puisqu'elle est toujours dans le lot exécuté.
      //
      // Un LOT à la fois (pas les 18 tables d'un coup) : pour ne pas envoyer
      // trop de requêtes simultanées à Supabase (limite de connexions du
      // plan, prudence réseau mobile).
      // ⚠ 07/10/2026 (facture 0043 de SENA) : les enregistrements qui ont
      // encore une modification LOCALE dans la file d'envoi. Pour tous les
      // autres, la version du serveur l'emporte dès qu'elle diffère
      // (lib/versionDistante.js) — plus aucune heure d'appareil n'entre dans
      // la décision.
      const enAttente = new Set((await idb.outbox.toArray()).map((o) => `${o.table}:${o.id}`));

      // Une relecture complète, UNE fois par appareil, pour rattraper ce que
      // l'ancienne comparaison (deux horloges) avait laissé passer.
      if (!(await idb.meta.get(CLE_RELECTURE_HORLOGE))) {
        for (const t of TABLES) await idb.meta.delete(`derniere_sync:${t}`);
        await idb.meta.put({ cle: CLE_RELECTURE_HORLOGE, valeur: new Date().toISOString() });
      }

      const TABLES_PAR_LOT = 5;
      for (let i = 0; i < TABLES.length; i += TABLES_PAR_LOT) {
        const lot = TABLES.slice(i, i + TABLES_PAR_LOT);
        await Promise.all(lot.map((t) => synchroniserTable(t)));
      }

      // Isolée dans sa propre fonction pour pouvoir être lancée en parallèle
      // avec ses semblables (Promise.all ci-dessus) tout en gardant EXACTEMENT
      // la même logique qu'avant (curseur, marge d'horloge, comparaison du
      // plus récent, gestion d'erreur) — rien de fonctionnel n'a changé ici.
      async function synchroniserTable(t) {
        const cle = `derniere_sync:${t}`;
        try {
          const curseur = await curseurDe(cle);
          // ⚡ Rien de nouveau d'après la base, et lue il y a moins de 10 min : on passe.
          if (peutSauterLaLecture({ maxServeur: modifs ? modifs[t] : undefined, curseur, derniereLectureMs: lecturesTables.get(t), maintenantMs: Date.now(), secuMs: MARGE_HORLOGE_MS })) return;
          const depuis = reculer(curseur, MARGE_HORLOGE_MS);
          let maxVu = curseur;
          // 📉 04/11/2026 : l'étiquette d'abord, la ligne entière seulement si
          // elle manque ou a changé (lib/versionDistante.js, fautTelecharger).
          const etiquettes = await lireEtiquettes(t, depuis);
          for (const e of etiquettes) if (e.updated_at > maxVu) maxVu = e.updated_at;
          const locaux = new Map();
          // ⚡ 08/11/2026 (« c ») : la copie de l'appareil lue en UNE fois,
          // plus ligne par ligne (lent sur un téléphone modeste).
          const lusIci = etiquettes.length ? await idb.table(t).bulkGet(etiquettes.map((e) => e.id)) : [];
          etiquettes.forEach((e, k) => locaux.set(e.id, lusIci[k]));
          const aLire = etiquettes.filter((e) => fautTelecharger(locaux.get(e.id), e, enAttente.has(`${t}:${e.id}`))).map((e) => e.id);
          const lignes = !aLire.length ? []
            : aLire.length > SEUIL_LECTURE_DIRECTE ? await lireTout(t, "updated_at", depuis)
            : await lireParIds(t, aLire);
          // Les lignes lues d'un bloc (au-delà de 200) n'ont pas toutes été
          // regardées sur l'appareil : on complète, toujours en une fois.
          const manquantes = lignes.filter((l) => !locaux.has(l.id)).map((l) => l.id);
          if (manquantes.length) {
            const lus = await idb.table(t).bulkGet(manquantes);
            manquantes.forEach((id, k) => locaux.set(id, lus[k]));
          }
          const aRanger = [];
          for (const ligne of lignes) {
            // La version du serveur l'emporte dès qu'elle diffère, sauf si une
            // modification locale attend encore de partir : l'envoi la fusionnera.
            if (prendreVersionServeur(locaux.get(ligne.id), ligne, enAttente.has(`${t}:${ligne.id}`))) aRanger.push(horodatee(ligne));
            if (ligne.updated_at > maxVu) maxVu = ligne.updated_at;
          }
          if (aRanger.length) { await idb.table(t).bulkPut(aRanger); recuQuelqueChose = true; }
          // Le curseur de CETTE table n'avance que si CETTE table a réussi.
          await idb.meta.put({ cle, valeur: maxVu });
          lecturesTables.set(t, Date.now()); // lue pour de vrai (le filet des 10 min repart)
          await idb.meta.delete(cleTableAbsente(t));
        } catch (e) {
          // 📅 Une table NOUVELLE pas encore créée sur le serveur (son SQL
          // n'est pas encore collé) n'est pas une panne de réseau : on le
          // note, l'écran concerné le dit, et rien d'autre ne bouge.
          if (tableAbsenteDuServeur(e)) {
            await idb.meta.put({ cle: cleTableAbsente(t), valeur: new Date().toISOString() });
            console.warn(`Table "${t}" absente du serveur (script SQL pas encore collé).`);
            return;
          }
          echecReseau = true;
          const msg = String(e?.message || e);
          // ⚠ « permission denied for table users » = la demande est partie
          // SANS session (visiteur anonyme, à qui la lecture est fermée
          // depuis users-1). Ce n'est pas un problème de droits du compte :
          // la session est tombée. On le dit en français, et on la marque
          // MORTE pour que le verrou demande le mot de passe tout de suite
          // (avant, seule une écriture refusée le faisait).
          if (sessionPerdueSelon(msg)) {
            marquerSessionPerdue(MESSAGE_SESSION_PERDUE);
            if (!derniereErreur) derniereErreur = MESSAGE_SESSION_PERDUE;
          } else if (!derniereErreur) derniereErreur = `Lecture de « ${t} » impossible : ${msg}`;
          console.warn(`Lecture de "${t}" reportée :`, msg);
        }
      }
    } catch (e) {
      // Réseau ou Supabase : on réessaiera au prochain cycle. Rien n'est perdu :
      // tout ce qui n'est pas parti reste dans la file d'attente locale.
      console.warn("Réception reportée :", e?.message || e);
      echecReseau = true;
      if (!derniereErreur) derniereErreur = `Lecture du serveur impossible : ${String(e?.message || e)}`;
    }

    serveurJoignable = !echecReseau; // le voyant dit enfin la vérité
    await notifier(recuQuelqueChose, derniereErreur);
  } finally {
    // TOUJOURS relâché, même en cas d'exception inattendue.
    // Si une écriture est arrivée pendant ce cycle, on repart tout de suite
    // au lieu de la faire patienter jusqu'au rappel suivant. setTimeout
    // plutôt qu'un appel direct : ce cycle-ci se termine proprement d'abord,
    // sans empiler les appels les uns dans les autres.
    if (verrouSync.relacher()) {
      setTimeout(() => { synchroniser({ urgent: true }); }, 0);
    }
  }
}

// ============ RÉINITIALISATION DISTANTE ============
// Vide les tables Supabase EN UNE SEULE REQUÊTE PAR TABLE (au lieu d'une
// requête par enregistrement : impraticable au-delà de quelques centaines).
// Pose ensuite un marqueur global : les autres appareils, en le recevant,
// videront leur base locale au lieu de repousser leurs vieilles données.
export const MARQUEUR_RESET = "__RESET_GLOBAL__";

export async function reinitialiserDistant() {
  const rapport = { effacees: [], echecs: [] };
  for (const t of TABLES) {
    // ⚠ Bug réel trouvé par Timo (capture après réinitialisation) : "users"
    // était intégralement épargné pour préserver les COMPTES de connexion —
    // mais de nombreuses données métier vivent EMBARQUÉES à l'intérieur
    // même des fiches utilisateurs (devis, contrats, crédit BMI, infos
    // d'équipe/parrainage), jamais dans une table séparée. Les ignorer
    // entièrement laissait tout ça survivre à une "réinitialisation
    // complète". Corrigé : les fiches sont maintenant NETTOYÉES (pas
    // sautées) — seuls les champs nécessaires à la CONNEXION sont
    // conservés, tout le reste embarqué est retiré.
    if (t === "users") {
      try {
        const { data: comptes, error: errLecture } = await supabase.from("users").select("id,data");
        if (errLecture) throw errLecture;
        for (const ligne of comptes || []) {
          const u = ligne.data || {};
          const nettoye = {
            id: u.id, nom: u.nom, nom_base: u.nom_base, tel: u.tel,
            // ⚠ pwd_visible RETIRÉ : il conservait le mot de passe en clair
            // dans une table publiquement lisible (faille critique fermée).
            pwd_salt: u.pwd_salt, pwd_hash2: u.pwd_hash2,
            mdp_auto: u.mdp_auto, mdp_variante: u.mdp_variante, mdp_longueur: u.mdp_longueur,
            role: u.role, boutique: u.boutique, actif: u.actif, cree_par: u.cree_par,
            // ⚠ Bug réel trouvé par Timo (après réinitialisation, il n'était
            // plus admin principal) : ce champ manquait à la liste — sans
            // lui, TOUS les admins perdent le statut, et l'app retombe sur
            // le premier admin de la liste par défaut (voir adminPrincipal(),
            // calculs.js). Champ IDENTITAIRE au même titre que le rôle,
            // jamais une donnée métier — doit être conservé.
            admin_principal: u.admin_principal,
            // ⚠ Même famille de bug que admin_principal ci-dessus : ce sont
            // des STATUTS/AUTORISATIONS posés manuellement par un admin (via
            // un bouton "Nommer/Retirer"), pas des données d'activité liées
            // à une vente ou un client — à conserver au même titre qu'un rôle.
            chef_equipe: u.chef_equipe, chat_libre: u.chat_libre,
            // ⚠ Confirmé explicitement par Timo : le taux de commission (%)
            // et le lien parrain/filleul sont des RÉGLAGES d'organisation,
            // pas des données d'activité — survivent à la réinitialisation
            // au même titre que chef_equipe ci-dessus.
            taux_commission: u.taux_commission, taux_equipe: u.taux_equipe, parrain_id: u.parrain_id,
            updated_at: new Date().toISOString(),
          };
          const { error: errEcriture } = await supabase.from("users").upsert({ id: u.id, data: nettoye, updated_at: nettoye.updated_at });
          if (errEcriture) throw errEcriture;
        }
        rapport.effacees.push("users (fiches nettoyées, comptes conservés)");
      } catch (e) {
        rapport.echecs.push(`users : ${e?.message || e}`);
      }
      continue;
    }
    try {
      const { error } = await supabase.from(t).delete().neq("id", "___aucun___");
      if (error) throw error;
      rapport.effacees.push(t);
    } catch (e) {
      rapport.echecs.push(`${t} : ${e?.message || e}`);
    }
  }

  // Marqueur global, lu par tous les autres appareils
  try {
    const { error } = await supabase.from("tombstones").upsert({
      id: MARQUEUR_RESET,
      table_name: "*",
      record_id: MARQUEUR_RESET,
      deleted_at: new Date().toISOString(),
    });
    if (error) throw error;
  } catch (e) {
    rapport.echecs.push(`marqueur global : ${e?.message || e}`);
  }
  return rapport;
}

// ============ RÉCONCILIATION MIROIR ============
// Après un retéléchargement complet, supprime toute ligne locale que le
// serveur ne connaît pas. C'est la pièce qui manquait depuis le début :
// la synchronisation ajoute et modifie, les tombstones suppriment ce qui a
// été supprimé PAR l'application — mais une ligne née uniquement en local
// (données de démonstration, création avortée, vieux amorçage) n'a pas de
// tombstone et ne mourait jamais. Après ce passage, le local est une copie
// exacte du serveur : les données fantômes sont impossibles par construction.
// Règles de sécurité :
//  - jamais pendant qu'il reste des opérations à envoyer (l'outbox d'abord) ;
//  - à la moindre erreur de lecture (hors ligne, serveur), on ne supprime RIEN.
export async function reconcilierMiroirAvec(listerIdsServeur) {
  if ((await compterEnAttente()) > 0) return { fait: false, raison: "outbox" };
  let supprimees = 0;
  // ⚡ 08/11/2026 (« b ») : les listes du serveur se demandent cinq tables à
  // la fois (avant : une après l'autre). ET on lit TOUT avant d'effacer quoi
  // que ce soit : une seule lecture ratée, et rien n'est touché.
  const listes = new Map();
  const PAR_LOT = 5;
  for (let i = 0; i < TABLES.length; i += PAR_LOT) {
    const lot = TABLES.slice(i, i + PAR_LOT);
    const lus = await Promise.all(lot.map((t) => listerIdsServeur(t)));
    for (let k = 0; k < lot.length; k++) {
      if (lus[k] === null) return { fait: false, raison: "lecture", table: lot[k] }; // erreur : on s'arrête sans rien toucher
      listes.set(lot[k], lus[k]);
    }
  }
  // La file a pu se remplir pendant la lecture : on revérifie avant d'effacer.
  if ((await compterEnAttente()) > 0) return { fait: false, raison: "outbox" };
  for (const table of TABLES) {
    const ids = listes.get(table);
    const aEffacer = (await idb.table(table).toCollection().primaryKeys()).filter((id) => !ids.has(id));
    if (aEffacer.length) { await idb.table(table).bulkDelete(aEffacer); supprimees += aEffacer.length; }
  }
  return { fait: true, supprimees };
}

// Liste complète des identifiants d'une table côté serveur, page par page
// (même précaution que lireTout : sans .order() ni pagination, Supabase
// renvoie 1000 lignes au hasard). Renvoie null en cas d'erreur.
async function listerIdsSupabase(table) {
  const ids = new Set();
  let de = 0;
  for (;;) {
    const { data, error } = await supabase.from(table).select("id").order("id").range(de, de + PAGE - 1);
    // Une table pas encore créée sur le serveur n'a rien : on ne s'arrête
    // pas pour elle (le reste du miroir se fait).
    if (error && tableAbsenteDuServeur(error)) return ids;
    if (error) return null;
    for (const r of data || []) ids.add(r.id);
    if (!data || data.length < PAGE) break;
    de += PAGE;
  }
  return ids;
}

export async function reconcilierMiroir() {
  if (!supabaseConfigure || !navigator.onLine) return { fait: false, raison: "hors_ligne" };
  return reconcilierMiroirAvec(listerIdsSupabase);
}
