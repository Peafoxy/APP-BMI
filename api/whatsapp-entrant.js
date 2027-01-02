// ============================================================
// api/whatsapp-entrant.js — LA RÉPONSE DU CLIENT REVIENT DANS L'APPLICATION
//
// Timo, 20/09/2026 : « le personnel lui répond depuis l'application BMI et
// les réponses vont directement dans l'espace du personnel qui a écrit ».
// C'est l'ÉTAPE 2 : YCloud appelle cette adresse dès qu'un client écrit au
// numéro BMI, et le message est rangé dans 💬 Messages.
//
// ⚠⚠ CETTE ADRESSE EST PUBLIQUE : n'importe qui sur Internet peut la
// solliciter. Elle n'accepte donc que les appels qui portent le SECRET
// (`WHATSAPP_WEBHOOK_SECRET`, variable Vercel, jamais préfixée VITE_) —
// sans lui, on fabriquerait un faux message d'un vrai client dans la base
// de BMI. Le secret voyage dans l'adresse elle-même, parce que YCloud ne
// laisse rien d'autre passer ; il ne s'écrit donc JAMAIS dans un journal.
//
// ⚠ CE QUE JE N'AI PAS PU VÉRIFIER D'ICI : la FORME exacte du paquet que
// YCloud envoie (leur documentation n'est pas joignable depuis ce poste).
// La lecture ci-dessous accepte donc les formes connues ET range ce qu'elle
// ne comprend pas dans la réponse, pour qu'on puisse l'ajuster au premier
// vrai message au lieu de deviner. Un paquet illisible n'est jamais perdu
// en silence : il répond 200 (sinon YCloud le renverrait sans fin) en
// disant ce qu'il n'a pas su lire.
// ============================================================
import { createClient } from "@supabase/supabase-js";
import { cleConversation, CANAL_WA, filDeLaConversation, proprietaireDepuisDevis, proprietaireDe, MARQUE_RENDUE, lireMedia, libelleMedia, construireEntete, lireNomProfil, idEntete, estEnteteWa, nomDeConversation, doublonEntrant, numeroBmiConcerne, lireEchoTelephone, echoDejaLa, ligneEchoTelephone, texteDuMessageWa } from "../src/lib/whatsappConversations.js";
import { estSupprime } from "../src/lib/corbeille.js";
// 📇 Le nom des contacts Google de BMI, cherché tout seul (16/10/2026, « b »).
import { rechercheGoogleAFaire, traceContactAuto } from "../src/lib/contactGoogle.js";
import { chercherNomGoogle } from "./_contactGoogle.js";
import { lireConversation } from "./_tables.js";
import { lireFiche } from "./_marqueEnvoi.js";
import { numeroComparable } from "../src/lib/identiteClient.js";
import { estCompteFormation } from "../src/lib/espace.js";
import { numeroWhatsApp, conseillersAlerte, critiqueNumeroAlerte, variablesAlerte, LANGUE_MODELES } from "../src/lib/whatsappModeles.js";
// 🤖 L'assistant (24/09/2026) : la règle vit dans lib/assistantWhatsapp.js,
// ce fichier ne fait que l'appeler, envoyer, et écrire ce qui est parti.
import { decisionAssistant, reponseAssistant, ligneAssistant, articlesPourAssistant, construireDemandeDevis, assistantActif, interpreterEntree, conversationIAEnCours, ETAPE_MENU, ETAPE_PRODUIT, ATTENTE_GROUPEMENT_MS, messageDepasse, filPourReponse, bmiAEcritApres , avecRepere, estSimpleRemerciement, projetEnSuspens} from "../src/lib/assistantWhatsapp.js";
// 🤖 Niveau 3 (24/09/2026, « Lance avec ces trois réponses ») : l'assistant
// qui DISCUTE. La règle (consigne, outils, juge) vit dans lib/assistantIA.js,
// la porte réseau dans api/_assistantIA.js ; le menu reste le repli.
import { consignePour, messagesPourIA, executerOutil, converserAvecJuge, reponseDepuisIA, REPONSE_REPRISE_IA, ETAPE_IA, conversationNouvelle, modeAssistant, demandeDevisIA, derniereEstimation, domainesPourIA, memoAssistant, dejaPresente , estSilenceIA} from "../src/lib/assistantIA.js";
// L'estimation solaire lit LA règle du vendeur et LA liste des appareils.
import { idDomaineSolaireDes, prixRailDesBoutiques, longueurRailDesBoutiques } from "../src/lib/choixSolaire.js";
import { fusionnerCatalogue } from "../src/lib/catalogueAppareils.js";
import { configIA, appelerIA } from "./_assistantIA.js";
import { signalerPanneIA } from "./_alertePanneIA.js";
import { configYCloud, envoyerYCloud, corpsTexte } from "./_ycloud.js";
import { traiterStopAuto } from "./_stopAuto.js";
// ✓✓ Les coches (26/09/2026) : la règle vit dans lib/suiviEnvoi.js.
import { lireStatut, statutApres, ligneAttendue, champsEnvoi, valeurSure } from "../src/lib/suiviEnvoi.js";
import { relaisAFaire } from "../src/lib/relaisDevisPdf.js";
import { relayerDevisSansPdf } from "./_relaisDevisPdf.js";
import { relaisRecuAFaire, relayerRecuSansPdf } from "./_relaisRecuPdf.js";
import { relaisAccesAFaire, relayerAccesSansPortail } from "./_relaisAcces.js";
import { configurerWebPush, envoyerAuxPersonnes } from "./_push.js";
// 🤖 La relance du client qui s'est tu (17/10/2026) : la règle vit dans
// lib/relanceAssistant.js, le geste serveur dans api/_relanceAssistant.js.
import { relancerLesConversations } from "./_relanceAssistant.js";
// 🔔 Prévenir le client quand l'article attendu arrive (05/12/2026) : la règle
// vit dans lib/attenteArticle.js, le geste serveur dans api/_attentesArticles.js.
import { randomUUID } from "node:crypto";
import { prevenirLesClientsAttente } from "./_attentesArticles.js";
import { PREFIXE_ATTENTE, attentesDe, lignesNouvelles, construireAttente, idAttente, AUTEUR_ASSISTANT_ATTENTE } from "../src/lib/attenteArticle.js";

// ---- 🤖 LA RELANCE, PROFITANT DES NOUVELLES DE WHATSAPP (17/10/2026) ----
// Timo : « 20 h après la dernière discussion avec le client, il peut relancer ».
// Nos tournées automatiques ne passent qu'à 7 h, 14 h et 17 h (hébergement
// gratuit) : on profite donc de chaque appel de cette adresse (un message, une
// coche ✓ / ✓✓) pour regarder s'il y a une conversation arrivée à sa 20e heure.
// ⚠ Une fois toutes les 3 minutes au plus par serveur réveillé, une relance au
// plus par appel, l'IA bornée à 8 secondes : YCloud attend notre réponse.
// ⚠ Une relance qui trébuche ne fait jamais perdre le message ni la coche.
const ECART_RELANCES_MS = 3 * 60 * 1000;
const BUDGET_RELANCE_MS = 12000;
let prochaineRelance = 0;
// 🔔 05/12/2026 : le même appel regarde aussi si un article attendu est arrivé
// en stock (au plus toutes les 15 minutes par serveur réveillé ; deux lectures
// de tables seulement s'il existe une attente ouverte).
const ECART_ATTENTES_MS = 15 * 60 * 1000;
let prochaineAttente = 0;
async function prevenirSiLeMoment(admin, debut, boutiques = null) {
  if (Date.now() - debut > BUDGET_RELANCE_MS || Date.now() < prochaineAttente) return null;
  prochaineAttente = Date.now() + ECART_ATTENTES_MS;
  try {
    return await prevenirLesClientsAttente(admin, { boutiques, limite: 3 });
  } catch (e) {
    console.error("[whatsapp-entrant] attentes d'articles", e?.message || e);
    return null;
  }
}
async function relancerSiLeMoment(admin, debut, boutiques = null) {
  await prevenirSiLeMoment(admin, debut, boutiques);
  if (Date.now() - debut > BUDGET_RELANCE_MS || Date.now() < prochaineRelance) return null;
  prochaineRelance = Date.now() + ECART_RELANCES_MS;
  try {
    return await relancerLesConversations(admin, { boutiques, limite: 1, delaiIA: 8000 });
  } catch (e) {
    console.error("[whatsapp-entrant] relance", e?.message || e);
    return null;
  }
}

// Les formes que YCloud peut donner à un message entrant. On cherche le
// numéro, le texte et l'identifiant — le reste ne nous sert pas.
export function lireEntrant(corps) {
  const c = corps || {};
  const m = c.whatsappInboundMessage || c.inboundMessage || c.message || c.data || c;
  const from = m.from || m.wa_id || m.sender || c.from || "";
  // ⚠ LA RÈGLE DU FICHIER VIT DANS lib/whatsappConversations.js : elle est
  // exercée par le banc, elle n'est pas recopiée ici.
  const media = lireMedia(m);
  const ecrit = (typeof m.text === "string" ? m.text : m.text?.body) || m.body || "";
  // Une photo porte souvent sa légende : c'est ELLE le texte du message.
  // ⚠ Et si le type ne nous dit rien (une position, une fiche contact…),
  // on écrit quand même la ligne, avec le nom du type : un message perdu
  // en silence est pire qu'un message qu'on ne sait pas afficher. Un message
  // MODIFIÉ par le client se dit en français (texteDuMessageWa, 23/10/2026).
  const texte = texteDuMessageWa(m, media, { ecrit });
  const id = m.id || m.messageId || m.sid || "";
  // L'identifiant de Meta : le même pour un message renvoyé par YCloud.
  const wamid = m.wamid || "";
  const ts = m.timestamp || m.createTime || m.sendTime || "";
  return { from: String(from || ""), to: String(m.to || ""), texte: String(texte || ""), media, id: String(id || ""), wamid: String(wamid || ""), ts: String(ts || "") };
}

const horodatage = (brut) => {
  if (!brut) return new Date().toISOString();
  const n = Number(brut);
  // WhatsApp donne parfois des SECONDES depuis 1970, parfois une date.
  if (Number.isFinite(n) && n > 1e9) return new Date(n < 1e12 ? n * 1000 : n).toISOString();
  const d = new Date(brut);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
};

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Méthode non autorisée" });
  const debut = Date.now();

  const attendu = process.env.WHATSAPP_WEBHOOK_SECRET;
  const donne = String(req.query?.cle || req.headers["x-bmi-cle"] || "");
  if (!attendu || donne !== attendu) return res.status(401).json({ error: "Appel non reconnu." });

  // 📱 UN MESSAGE ÉCRIT DEPUIS LE TÉLÉPHONE BMI (21/10/2026, « les deux,
  // lance ») : il entre dans le fil comme une réponse de BMI. ⚠ AVANT le
  // suivi : il porte lui aussi `status: "sent"`, et pris pour une coche il
  // attendrait 15 minutes une ligne qui n'existera jamais.
  const echo = lireEchoTelephone(req.body);
  // 📞 Écrit depuis un AUTRE numéro de l'entreprise (second canal chez YCloud) :
  // ce n'est pas le fil du numéro BMI, on n'y touche pas.
  if (echo && !numeroBmiConcerne(echo.from, process.env.WHATSAPP_NUMERO_BMI)) return res.status(200).json({ ignore: true, pourquoi: "écrit depuis un autre numéro de l'entreprise" });
  if (echo) return traiterEchoTelephone(res, echo, debut);

  // ✓✓ UNE NOUVELLE DE SUIVI (envoyé, reçu, lu, échec) n'est pas un message
  // du client : elle met à jour la ligne partie du numéro BMI, rien d'autre.
  const suivi = lireStatut(req.body);
  // 📞 Une nouvelle d'un message parti d'un AUTRE numéro de l'entreprise : sa
  // ligne n'existe pas chez nous, inutile de la faire attendre 15 minutes.
  if (suivi && !numeroBmiConcerne(suivi.from, process.env.WHATSAPP_NUMERO_BMI)) return res.status(200).json({ ignore: true, pourquoi: "message parti d'un autre numéro de l'entreprise" });
  if (suivi) return traiterSuivi(req, res, suivi, debut);

  const { from, to, texte, media, id, wamid, ts } = lireEntrant(req.body);
  // 📞 Reçu sur un AUTRE numéro de l'entreprise (17/12/2026) : ni écrit dans le
  // fil, ni réponse de l'assistant, ni alerte aux administrateurs. 200, pour
  // que YCloud ne renvoie pas le paquet en boucle.
  if (!numeroBmiConcerne(to, process.env.WHATSAPP_NUMERO_BMI)) return res.status(200).json({ ignore: true, pourquoi: "reçu sur un autre numéro de l'entreprise", to: String(to || "") });
  // 👤 Le nom que le client s'est donné dans SON WhatsApp (06/10/2026).
  const profil = lireNomProfil(req.body);
  const cle = cleConversation(from);
  // ⚠ 200, jamais une erreur : YCloud renverrait le paquet en boucle. On
  // DIT ce qu'on n'a pas su lire — c'est ce qui permettra de l'ajuster.
  if (!cle) return res.status(200).json({ ignore: true, pourquoi: "numéro illisible", vu: Object.keys(req.body || {}) });
  // ⚠ 20/09/2026, décision « 3a » : une photo, une note vocale ou un
  // document ne sont PLUS refusés à l'entrée. Avant ce jour, le client
  // envoyait la photo de son compteur et personne ne savait qu'elle avait
  // existé. On ne refuse plus que ce qui ne porte RIEN du tout.
  if (!texte && !media) return res.status(200).json({ ignore: true, pourquoi: "message vide", de: cle, vu: Object.keys(req.body || {}) });

  const url = process.env.VITE_SUPABASE_URL;
  const cleService = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !cleService) return res.status(500).json({ error: "Serveur mal configuré" });
  const admin = createClient(url, cleService, { auth: { persistSession: false } });

  try {
    // ⚠ LA CONVERSATION SEULE, PAGE PAR PAGE (18/10/2026) : la table entière
    // était coupée à 1 000 lignes — doublons manqués, réponses en rafale.
    const messages = await lireConversation(admin, cle);

    // Le même message deux fois (YCloud réessaie quand il n'a pas eu de
    // réponse) ne s'écrit pas deux fois — et ne reçoit donc pas deux
    // réponses (18/10/2026 : l'identifiant de YCloud seul ne suffisait pas).
    if (doublonEntrant(messages, { cle, id, wamid, texte, mediaId: media?.media_id, ts: ts ? horodatage(ts) : "" })) return res.status(200).json({ deja: true });

    // ---- À QUI EST CETTE CONVERSATION ----
    // (1) ce que le fil dit déjà ; (2) sinon, qui lui a envoyé le dernier
    // devis du numéro BMI (la trace `envoi_whatsapp` existe depuis
    // l'étape 1) ; (3) sinon personne → SUPPORT, visible par tout le
    // personnel (décision « c » de Timo).
    // ⚠ Une conversation mise à la CORBEILLE (05/10/2026) ne compte plus :
    // le client qui réécrit recommence à zéro (support, présentation).
    const fil = filDeLaConversation(messages, cle);
    // La fiche d'AVANT porte le nom donné par l'administrateur : on la garde.
    const ficheAvant = messages.find((m) => m.id === idEntete(cle) && estEnteteWa(m)) || null;
    // ⚠ DÉFAUT RÉPARÉ LE 24/09/2026 : cette boucle était écrite ici à la main
    // et ne connaissait pas la marque « rendue à tous » (`MARQUE_RENDUE`,
    // 21/09) : au message suivant du client, l'ANCIEN propriétaire était
    // reposé sur la ligne — la conversation se reconfiait toute seule, en
    // silence. On lit LA règle (`proprietaireDe`), qui s'arrête sur la marque.
    let proprietaire = proprietaireDe(fil);
    // Et le repli par le devis ne joue que si le fil n'a JAMAIS rien dit :
    // une conversation rendue à tous ne se redonne pas à l'auteur du devis.
    const filMuet = !fil.some((m) => m.proprietaire_id || m[MARQUE_RENDUE]);

    const { data: comptes, error: errU } = await admin.from("users").select("id, data");
    if (errU) throw errU;
    const client = (comptes || [])
      .map((l) => ({ ...(l.data || {}), id: l.id }))
      .find((u) => u.role === "client" && numeroComparable(u.tel) === cle);

    // ⚠ LA RÈGLE VIT DANS lib/whatsappConversations.js, elle n'est pas
    // recopiée ici : le banc l'exerce pour de vrai, et une règle écrite à
    // deux endroits finit par dire deux choses.
    if (!proprietaire.id && filMuet && client) {
      const employes = (comptes || []).map((l) => ({ ...(l.data || {}), id: l.id }));
      proprietaire = proprietaireDepuisDevis(client, employes);
    }

    const ligne = {
      id: `wa-${id || Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      date: horodatage(ts).slice(0, 10),
      ts: horodatage(ts),
      canal: CANAL_WA,
      wa_tel: cle,
      wa_numero: String(from),
      wa_nom: client?.nom || "",
      ...(profil ? { wa_profil: profil } : {}),
      wa_entrant: true,
      wa_id: id,
      ...(wamid ? { wa_wamid_recu: wamid } : {}),
      de_id: null,
      de_nom: client?.nom || String(from),
      texte,
      // ⚠ ON GARDE LE LIEN, PAS LE FICHIER : il ne s'ouvre qu'avec la clé
      // YCloud, côté serveur (api/whatsapp-media.js). WhatsApp efface ses
      // fichiers au bout de 30 jours — l'écran le DIT le jour venu.
      ...(media ? { wa_media: media } : {}),
      lu_par: [],
      ...(proprietaire.id ? { proprietaire_id: proprietaire.id, proprietaire_nom: proprietaire.nom } : {}),
    };
    // ⚠ `updated_at` EST POSÉ ICI : c'est lui que la synchronisation compare
    // pour savoir qu'une ligne est nouvelle. Sans lui, le message existerait
    // dans la base sans jamais descendre sur les téléphones.
    const { error: errIns } = await admin.from("messages").insert({ id: ligne.id, data: ligne, updated_at: ligne.ts });
    if (errIns) throw errIns;

    // ---- 🔒 LA FICHE LÉGÈRE DE LA CONVERSATION (21/09/2026) ----
    // Décision « B » de Timo : une conversation confiée à quelqu'un ne
    // descend plus sur les autres téléphones (`securite-28`) — mais elle
    // doit s'y VOIR, grisée. Cette fiche est tout ce que les autres en
    // recevront : le numéro, le nom, à qui elle est confiée, la date.
    // ⚠ PAS UN MOT DU CONTENU, et c'est tout l'intérêt.
    // ⚠ Son id est DÉRIVÉ de la clé : un `upsert` la remplace, il n'en
    // empile pas une par message reçu.
    // ⚠ `updated_at` à la main, comme pour le message : sans lui la fiche
    // existerait dans la base sans jamais descendre sur les téléphones.
    // ---- 📇 LE NOM RANGÉ DANS LES CONTACTS GOOGLE DE BMI (16/10/2026, « b ») ----
    // Timo : « pourquoi le nom que la personne s'est donné prévaut sur celui
    // enregistré chez nous ? ». Sans nom de chez nous (ni nom donné, ni compte
    // BMI, ni contact enregistré depuis l'écran), on cherche le numéro chez
    // Google — une fois par jour au plus (la règle vit dans lib/contactGoogle.js).
    // ⚠ APRÈS l'écriture du message : une lenteur de Google ne le perd jamais.
    // ⚠ Google pas réglé ou qui refuse : rien n'est marqué, on réessaiera.
    let contactGoogle;
    let chercheLe;
    const maintenant = new Date().toISOString();
    if (rechercheGoogleAFaire({ entete: ficheAvant, nomCompte: client?.nom || ficheAvant?.wa_nom || "", aujourdhui: maintenant.slice(0, 10) })) {
      try {
        const g = await chercherNomGoogle(from);
        if (!g.code) {
          chercheLe = maintenant.slice(0, 10);
          if (g.nom) contactGoogle = traceContactAuto({ nom: g.nom, le: maintenant });
        }
      } catch (e) {
        console.error("[whatsapp-entrant] recherche Google", e?.message || e);
      }
    }
    // Le nom sous lequel on PARLE de ce client (alerte, notification) : la
    // même règle que l'écran.
    const nomDuClient = nomDeConversation({
      nomDonne: ficheAvant?.wa_nom_donne, nomCompte: client?.nom,
      nomGoogle: (contactGoogle || ficheAvant?.wa_contact_google)?.nom, profil, tel: String(from), cle,
    });
    const nomVu = nomDuClient.nom;

    const fiche = construireEntete({
      cle, tel: String(from), nom: client?.nom || "",
      proprietaire_id: proprietaire.id, proprietaire_nom: proprietaire.nom,
      derniere: ligne.ts, entete: ficheAvant, profil,
      contact_google: contactGoogle, google_cherche_le: chercheLe,
    });
    if (fiche) {
      const { error: errFiche } = await admin.from("messages")
        .upsert({ id: fiche.id, data: fiche, updated_at: fiche.ts });
      // ⚠ Une fiche qui ne se pose pas ne doit PAS perdre le message : il
      // est déjà écrit, le client a bien été entendu. On le dit dans le
      // journal du serveur, on ne lève pas.
      if (errFiche) console.error("whatsapp-entrant : fiche de conversation non posée", errFiche);
    }

    // ---- 🤖 L'ASSISTANT RÉPOND, S'IL A QUELQUE CHOSE À DIRE (24/09/2026) ----
    // La règle entière (quand il se tait, ce qu'il dit) vit dans
    // lib/assistantWhatsapp.js. Ici : on lui donne la conversation et les
    // listes RÉELLES dont il a besoin, on envoie par la porte commune, et
    // RIEN N'EST ÉCRIT TANT QUE LE MESSAGE N'EST PAS PARTI.
    const { data: bqs } = await admin.from("boutiques").select("data");
    const boutiques = (bqs || []).map((b) => b.data || {});
    let assistant = { repondu: false, conseiller: false };
    // ---- 🔕 « STOP » APRÈS UNE PUBLICITÉ (25/12/2026) : reconnu tout seul, AVANT
    // l'assistant (règle : lib/stopAuto.js — le mot seul, une publicité partie
    // vers ce numéro dans les 5 derniers jours ; sinon c'est une discussion).
    let stopRecu = false;
    try {
      stopRecu = (await traiterStopAuto({ admin, fil, ligne, from, cle, nom: nomVu })).recu;
    } catch (e) {
      console.error("[whatsapp-entrant] stop automatique", e?.message || e);
    }
    if (stopRecu) assistant = { repondu: true, conseiller: false, stop: true };
    if (!stopRecu) try {
      assistant = await repondreParAssistant({ admin, boutiques, fil: [...fil, ligne], proprietaireId: proprietaire.id, cle, from, client, ligne, entete: fiche || ficheAvant });
    } catch (e) {
      // Un assistant qui trébuche ne perd JAMAIS le message du client : il
      // est déjà écrit, une personne le verra.
      console.error("[whatsapp-entrant] assistant", e?.message || e);
    }

    // ---- 👨‍💼 L'ALERTE WHATSAPP À L'ADMINISTRATEUR (25/09/2026) ----
    // Timo : « si un client demande d'être mis en relation, il envoie un
    // message WhatsApp automatiquement à moi l'administrateur ». Le modèle
    // `alerte_conseiller` part du numéro BMI vers CHAQUE conseiller réglé
    // dans ⚙ Paramètres (4 au plus, 07/10/2026). UNE fois par demande : c'est le tour où l'assistant PASSE
    // LA MAIN ; ensuite il se tait, et les messages suivants du client ne
    // repassent pas ici. ⚠ Une demande de DEVIS n'y est pas : elle a sa fiche
    // dans 🧲 Prospects et sa notification. ⚠ Une alerte qui ne part pas ne
    // perd rien : le message est écrit, la notification suit.
    if (assistant.repondu && assistant.conseiller && !assistant.devis) {
      try {
        await envoyerAlerteConseiller({ boutiques, client: nomDuClient.origine ? nomVu : "", numero: from });
      } catch (e) {
        console.error("[whatsapp-entrant] alerte conseiller", e?.message || e);
      }
    }

    // ---- 🔔 PRÉVENIR, SINON LA FENÊTRE SE FERME SANS QUE PERSONNE LE SACHE ----
    // ⚠ La règle « liste A » (13/09/2026) veut qu'un message de 💬 Messages
    // prévienne son destinataire. Ici le message n'arrive PAS par le
    // `save()` de l'application — il arrive par cette adresse — donc
    // `envoisDepuisSave` ne le verra jamais : c'est à ce fichier de le
    // faire, exactement comme la tournée du matin.
    // ⚠ SANS PROPRIÉTAIRE, on prévient les ADMINISTRATEURS, pas « tout le
    // personnel » : la conversation reste VISIBLE par tous (décision « c »),
    // mais faire vibrer quinze téléphones pour un message de support
    // rendrait les notifications inutiles en une semaine.
    // ⚠ Quand l'ASSISTANT a répondu et garde la main (menu, prix, besoin en
    // cours), personne n'est dérangé : le message est dans 📲 WhatsApp, et
    // faire vibrer un téléphone pour « 5 » tapé par un client rendrait les
    // notifications inutiles. Dès qu'il PASSE LA MAIN (conseiller, SAV,
    // demande de devis) ou qu'il se tait, on prévient comme avant.
    try {
      const tous = (comptes || []).map((l) => ({ ...(l.data || {}), id: l.id }));
      const destinataires = proprietaire.id
        ? [proprietaire.id]
        : tous.filter((u) => u.role === "admin" && u.actif !== false && !estCompteFormation({ users: tous, boutiques }, u)).map((u) => u.id);
      // ⏳ Un message regroupé avec le suivant ne prévient pas : c'est l'appel
      // du dernier message qui décide (une notification, pas deux).
      const aPrevenir = (!assistant.repondu && !assistant.groupe) || assistant.conseiller;
      if (aPrevenir && destinataires.length && configurerWebPush()) {
        await envoyerAuxPersonnes(admin, [{
          destinataires,
          titre: assistant.devis ? `🧾 Demande de devis — ${assistant.nom || client?.nom || from}` : assistant.conseiller ? `👨‍💼 Demande un conseiller — ${nomVu}` : `📲 ${nomVu}`,
          texte: (texte || libelleMedia(media)).slice(0, 200),
          // ⚠ L'écran VISÉ, et il a changé le 20/09/2026 : les
          // conversations WhatsApp ont quitté 💬 Messages pour leur
          // propre onglet. Un clic qui ouvre le mauvais écran, c'est une
          // notification qui ne sert à rien.
          ecran: "whatsapp",
          tag: `wa-${cle}`,
          // Le clic ouvre CETTE conversation (16/10/2026).
          cible: { conv: cle },
        }]);
      }
    } catch (e) {
      // Une notification qui ne part pas ne doit JAMAIS perdre le message :
      // il est déjà écrit, il s'affichera à la prochaine ouverture.
      console.error("[whatsapp-entrant] notification", e?.message || e);
    }

    // 🤖 La relance d'une AUTRE conversation arrivée à sa 20e heure, s'il reste du temps.
    const relance = await relancerSiLeMoment(admin, debut, boutiques);
    return res.status(200).json({ ok: true, de: cle, proprietaire: proprietaire.id || "support", assistant: assistant.repondu ? assistant.etape : `silence : ${assistant.pourquoi || ""}`, ...(relance ? { relance: relance.relances } : {}) });
  } catch (e) {
    // ⚠ On répond 200 quand même : sinon YCloud renvoie le paquet sans fin.
    // Le motif part dans le journal Vercel, pas dans la réponse.
    console.error("[whatsapp-entrant]", e?.message || e);
    return res.status(200).json({ ok: false, erreur: "enregistrement impossible" });
  }
}

// ---- 📱 LE MESSAGE ÉCRIT DEPUIS LE TÉLÉPHONE BMI (21/10/2026) ----
// La règle vit dans lib/whatsappConversations.js (`ligneEchoTelephone`).
// Ici : la ligne écrite une fois, et la fiche légère qui remonte la
// conversation. ⚠ Personne n'est prévenu (c'est BMI qui a écrit), la
// conversation ne change pas de propriétaire, et l'assistant ne se réveille
// pas : il lira cette ligne comme celle d'une personne et se taira 24 h.
export async function traiterEchoTelephone(res, echo, debut = Date.now(), adminDonne = null) {
  const cle = cleConversation(echo.to);
  if (!cle) return res.status(200).json({ ignore: true, pourquoi: "numéro du client illisible (téléphone BMI)" });
  if (!echo.texte && !echo.media) return res.status(200).json({ ignore: true, pourquoi: "message vide (téléphone BMI)", de: cle });
  let admin = adminDonne;
  if (!admin) {
    const url = process.env.VITE_SUPABASE_URL;
    const cleService = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !cleService) return res.status(500).json({ error: "Serveur mal configuré" });
    admin = createClient(url, cleService, { auth: { persistSession: false } });
  }
  try {
    const messages = await lireConversation(admin, cle);
    if (echoDejaLa(messages, echo)) return res.status(200).json({ deja: true, telephone: true });
    const fil = filDeLaConversation(messages, cle);
    const ficheAvant = messages.find((m) => m.id === idEntete(cle) && estEnteteWa(m)) || null;
    const ts = horodatage(echo.ts);
    const ligne = ligneEchoTelephone({ echo, cle, nomClient: ficheAvant?.wa_nom || "", ts });
    const ecrit = new Date().toISOString();
    const { error: errIns } = await admin.from("messages").insert({ id: ligne.id, data: { ...ligne, updated_at: ecrit }, updated_at: ecrit });
    if (errIns) throw errIns;
    const prop = proprietaireDe(fil);
    const derniere = String(ficheAvant?.derniere || "") > ts ? ficheAvant.derniere : ts;
    const fiche = construireEntete({ cle, tel: echo.to, nom: ficheAvant?.wa_nom || "", proprietaire_id: prop.id || "", proprietaire_nom: prop.nom || "", derniere, entete: ficheAvant });
    if (fiche) {
      const { error: errFiche } = await admin.from("messages").upsert({ id: fiche.id, data: { ...fiche, updated_at: ecrit }, updated_at: ecrit });
      if (errFiche) console.error("whatsapp-entrant : fiche de conversation non posée (téléphone BMI)", errFiche);
    }
    await relancerSiLeMoment(admin, debut);
    return res.status(200).json({ ok: true, telephone: true, de: cle });
  } catch (e) {
    console.error("[whatsapp-entrant] téléphone BMI", e?.message || e);
    return res.status(200).json({ ok: false, erreur: "message du téléphone BMI non enregistré" });
  }
}

// ---- 👨‍💼 L'ALERTE : le modèle, vers CHAQUE conseiller réglé ----
// Rend { envoyes, pourquoi }. Rien n'est écrit dans la base : ce n'est pas
// une conversation avec un client. 👥 Jusqu'à 4 conseillers (07/10/2026,
// « A oui ») : TOUS la reçoivent, chacun avec SON nom dans « Bonjour {{1}} ».
// ⚠ Un conseiller refusé (numéro, WhatsApp) n'empêche pas les autres.
async function envoyerAlerteConseiller({ boutiques, client, numero }) {
  const conseillers = conseillersAlerte(boutiques).filter((c) => !critiqueNumeroAlerte(c.tel));
  if (!conseillers.length) return { envoyes: 0, pourquoi: "aucun conseiller réglé" };
  const { cle: cleYCloud, expediteurBrut } = configYCloud();
  const expediteur = numeroWhatsApp(expediteurBrut);
  if (!cleYCloud || !expediteur) return { envoyes: 0, pourquoi: "WhatsApp non configuré sur le serveur" };
  let envoyes = 0;
  for (const c of conseillers) {
    const destinataire = numeroWhatsApp(c.tel);
    if (!destinataire) continue;
    const valeurs = variablesAlerte({ administrateur: c.nom, client, numero: numeroWhatsApp(numero) || numero });
    try {
      const envoi = await envoyerYCloud(cleYCloud, {
        from: expediteur, to: destinataire, type: "template",
        template: { name: "alerte_conseiller", language: { code: LANGUE_MODELES }, components: [{ type: "body", parameters: valeurs.map((text) => ({ type: "text", text })) }] },
      });
      if (envoi.ok) envoyes += 1;
      else console.error("[whatsapp-entrant] alerte conseiller : WhatsApp a refusé", c.nom, envoi.code_whatsapp, envoi.motif);
    } catch (e) {
      console.error("[whatsapp-entrant] alerte conseiller", c.nom, e?.message || e);
    }
  }
  return { envoyes, pourquoi: envoyes ? "" : "aucune alerte acceptée" };
}

// ---- 🤖 L'ASSISTANT, DU CÔTÉ SERVEUR ----
// Rend { repondu, conseiller, devis, etape } ou { repondu: false, pourquoi }.
// ⚠ LE MUR : les articles viennent des boutiques RÉELLES seulement
// (`articlesPourAssistant` les filtre sur la fiche de boutique) ; une
// demande de devis naît réelle. Les listes ne sont chargées QUE si l'étape
// en a besoin (chercher un article) : un « 5 » tapé ne lit pas les ventes.
// Exportée pour le banc seul (la chaîne jouée sur une base jouée) ; Vercel ne
// sert que la fonction par défaut.
export async function repondreParAssistant({ admin, boutiques, fil: filRecu, proprietaireId, cle, from, client, ligne, entete = null, attente = ATTENTE_GROUPEMENT_MS }) {
  // 🙏 Un simple remerciement (« merci », 👍, un vœu retourné) n'attend rien :
  // aucun appel à l'IA, aucun message payant (31/12/2026).
  // 🧭 …sauf si le client s'était renseigné avant (un projet resté en suspens) : l'IA le remercie ET lui
  // demande s'il est toujours intéressé (01/01/2027).
  const politesse = estSimpleRemerciement(ligne);
  const courtoisieAvecProjet = politesse && projetEnSuspens(filRecu, ligne);
  if (politesse && !courtoisieAvecProjet) return { repondu: false, pourquoi: "simple remerciement : rien à répondre" };
  // 📍 Le repère posé par le SERVEUR à chaque envoi du numéro BMI : il compte
  // comme un mot de BMI (campagne de vœux : la ligne du fil arrive plus tard).
  const premiere = decisionAssistant({ fil: avecRepere(filRecu, entete), proprietaireId, actif: assistantActif(boutiques), maintenant: ligne.ts });
  if (!premiere.repondre) return { repondu: false, pourquoi: premiere.pourquoi };
  // ⏳ PLUSIEURS MESSAGES RAPIDES = UNE SEULE RÉPONSE (18/10/2026) : on attend
  // un peu, on relit la conversation ; si le client a réécrit entre-temps,
  // c'est l'appel de son DERNIER message qui répondra, en lisant tout.
  const relireFil = async () => {
    return filDeLaConversation(await lireConversation(admin, cle), cle);
  };
  if (attente > 0) await new Promise((ok) => setTimeout(ok, attente));
  const filFrais = await relireFil();
  // Le repère est RELU après l'attente : l'envoi a pu partir entre-temps.
  const enteteFrais = (await lireFiche(admin, cle)) || entete;
  if (messageDepasse(filFrais, ligne)) return { repondu: false, groupe: true, pourquoi: "le client a réécrit : une seule réponse partira" };
  // 👨‍💼 Une personne de BMI a répondu pendant l'attente (« b », 19/10/2026) : elle passe seule.
  if (bmiAEcritApres(avecRepere(filFrais, enteteFrais), ligne)) return { repondu: false, pourquoi: "une personne de BMI a répondu entre-temps" };
  const fil = filPourReponse(filFrais, ligne);
  const decision = decisionAssistant({ fil: filPourReponse(avecRepere(filFrais, enteteFrais), ligne), proprietaireId, actif: assistantActif(boutiques), maintenant: ligne.ts });
  if (!decision.repondre) return { repondu: false, pourquoi: decision.pourquoi };
  const nouvelle = conversationNouvelle(decision);
  // 👋 La présentation (« Bonjour et bienvenue… ») ne se pose qu'UNE fois pour
  // ce client, jamais à chaque reprise après 24 h (décision « B a », 18/10/2026).
  const presentation = nouvelle && !dejaPresente(fil) && !decision.dejaContacte;
  const clientIA = client ? { nom: client.nom } : null;

  // Le stock (boutiques RÉELLES seulement, le mur) se charge à la demande,
  // UNE fois : quand l'IA appelle chercher_article, ou quand le menu peut
  // viser un article.
  let articlesCharges = null;
  let produitsBruts = null;
  const chargerProduits = async () => {
    if (!produitsBruts) {
      const { data: prods } = await admin.from("produits").select("id, data");
      // 🗑 Un article à la corbeille n'existe plus pour l'assistant (01/11/2026).
      produitsBruts = (prods || []).map((l) => ({ ...(l.data || {}), id: l.id })).filter((p) => !estSupprime(p));
    }
    return produitsBruts;
  };
  // 🔔 `avecReserve` (05/12/2026) : le stock moins le matériel RÉSERVÉ pour un
  // chantier — seulement pour noter une attente ou comparer à une quantité.
  let ventesCharges = null;
  let ajustementsCharges = null;
  let articlesAvecReserve = null;
  const chargerArticles = async ({ avecReserve = false } = {}) => {
    if (avecReserve ? articlesAvecReserve : articlesCharges) return avecReserve ? articlesAvecReserve : articlesCharges;
    if (!ventesCharges) {
      const [{ data: vts }, { data: ajs }] = await Promise.all([
        admin.from("ventes").select("id, data"),
        admin.from("ajustements").select("data"),
      ]);
      ventesCharges = (vts || []).map((l) => ({ ...(l.data || {}), id: l.id })).filter((v) => !estSupprime(v));
      ajustementsCharges = (ajs || []).map((l) => l.data || {});
    }
    const produits = await chargerProduits();
    let chantiers = null;
    if (avecReserve) {
      const { data: chs } = await admin.from("clients_installes").select("id, data");
      chantiers = (chs || []).map((l) => ({ ...(l.data || {}), id: l.id })).filter((c) => !estSupprime(c));
    }
    // 🖼 Les articles qui ont au moins une photo sur le site (table du site vitrine, lecture seule) : eux seuls reçoivent un lien.
    // Table absente ou illisible : aucun lien (jamais une page vide).
    let avecPhoto = new Set();
    try {
      const { data: imgs, error: errImg } = await admin.from("produit_images").select("produit_id").range(0, 4999);
      if (!errImg) avecPhoto = new Set((imgs || []).map((l) => String(l.produit_id || "")).filter(Boolean));
    } catch { /* aucun lien */ }
    const liste = articlesPourAssistant({ produits, boutiques, ventes: ventesCharges, ajustements: ajustementsCharges, chantiers, avecPhoto });
    if (avecReserve) articlesAvecReserve = liste; else articlesCharges = liste;
    return liste;
  };
  // ⚠ LE MUR : l'estimation ne regarde que les boutiques RÉELLES (une
  // boutique de formation a des prix d'entraînement) ; chacune chiffre avec
  // SON stock. Le catalogue des appareils est celui réglé sur une boutique
  // réelle, sinon la liste d'origine.
  const reelles = boutiques.filter((b) => b && b.nom && !b.formation);
  const contexteSolaire = async () => {
    const produits = await chargerProduits();
    const perso = (reelles.find((b) => Array.isArray(b.appareils_catalogue)) || {}).appareils_catalogue || [];
    return {
      catalogue: fusionnerCatalogue(perso),
      boutiquesSolaire: reelles.map((b) => ({
        nom: b.nom,
        produits: produits.filter((p) => p.boutique === b.nom),
        prixRail: prixRailDesBoutiques(reelles),
        longueurRail: longueurRailDesBoutiques(reelles),
        idDomaineSolaire: idDomaineSolaireDes(reelles),
      })),
    };
  };

  // ---- 🤖 D'ABORD L'IA, si elle est choisie ET configurée ----
  // Elle ne SAIT rien toute seule : les faits viennent des outils que CE
  // serveur exécute (`executerOutil`), et sa réponse passe par le juge
  // (`garderReponse`) avant de partir. Tout ce qui échoue — réseau, refus du
  // service, réponse jetée — retombe sur le menu, en le disant au journal.
  let r = null;
  const ia = configIA();
  if (modeAssistant(boutiques) === "ia" && ia.pret) {
    try {
      // Une réponse jetée par le juge se RÉÉCRIT une fois (01/10/2026).
      const conv = await converserAvecJuge({
        consigne: consignePour({ client: clientIA, nouvelle, presentation, courtoisieAvecProjet, avecDates: true, metiers: domainesPourIA(boutiques), memo: memoAssistant(boutiques), rendu: !!decision.rendu, dejaVu: dejaPresente(fil) || fil.some((m) => m && m.wa_assistant) }),
        messages: messagesPourIA(fil, { dates: true }),
        appeler: (corps) => appelerIA(corps, ia),
        executer: async (nom, entree) => executerOutil(nom, entree, {
          // 🧮 Le total (calculer_total) lit le MÊME stock que la recherche.
          // 💧 Le choix d'une pompe aussi (01/10/2026) : les pompes du MÊME
          // stock, et les frottements réglés dans ⚙ Paramètres (réelles).
          articles: ["chercher_article", "calculer_total", "choisir_pompe", "panneaux_pour_pompe", "noter_attente_article"].includes(nom)
            ? await chargerArticles({ avecReserve: nom === "noter_attente_article" || (nom === "chercher_article" && Number(entree?.quantite) > 0) })
            : [],
          pertesPct: (reelles.find((b) => Number(b.pertes_tuyau_pct) > 0) || {}).pertes_tuyau_pct,
          client: clientIA,
          // 📍 Les adresses des boutiques (18/10/2026) : les RÉELLES (le mur).
          boutiques: reelles,
          ...(nom === "estimer_solaire" ? await contexteSolaire() : {}),
        }),
      });
      // 🤫 L'IA a jugé qu'une politesse n'attend aucune réponse : rien ne part,
      // et le menu ne reprend PAS la parole (31/12/2026). Jamais quand un outil
      // a agi (demande de devis, main passée, attente notée).
      if (estSilenceIA(conv.texte) && !conv.effets?.demandeDevis && !conv.effets?.conseiller && !conv.effets?.attente) {
        return { repondu: false, silence: true, pourquoi: "l'assistant a jugé qu'aucune réponse n'était utile" };
      }
      const juge = conv.juge;
      if (conv.reecrit) console.error("[whatsapp-entrant] IA : première réponse jetée —", conv.motifPremier, "(réécrite une fois)");
      r = reponseDepuisIA({ texte: conv.texte, effets: conv.effets, juge, nouvelle, presentation, nom: clientIA?.nom || "" });
      if (!juge.ok) console.error("[whatsapp-entrant] IA : réponse jetée —", juge.motif, r ? "(phrase fixe envoyée)" : "(le menu reprend)");
    } catch (e) {
      console.error("[whatsapp-entrant] IA indisponible, le menu reprend —", e?.message || e);
      // ⚠ Crédit épuisé, clé refusée (22/10/2026, « b ») : le principal est
      // prévenu, une fois par jour. Le client, lui, reçoit le menu comme avant.
      await signalerPanneIA(admin, e);
    }
    // ⚠ Au MILIEU d'une conversation de l'IA, le menu à chiffres ne coupe pas
    // la parole (capture Timo, 01/10/2026) : une phrase neutre, et l'IA reprend
    // au message suivant.
    if (!r && conversationIAEnCours(fil)) {
      r = { texte: REPONSE_REPRISE_IA, etape: ETAPE_IA, conseiller: false, demandeDevis: null, ia: true, repli: "reprise" };
    }
  }

  // ---- LE MENU À CHIFFRES, comme avant, quand l'IA n'a rien donné ----
  if (!r) {
    // Le stock ne se charge que s'il peut servir : un message LIBRE (pas un
    // chiffre, pas « menu ») à l'accueil, au menu ou à l'étape « produit ».
    // ⚠ 24/09/2026 (capture Timo) : au menu aussi, parce qu'un client écrit
    // « combien coûte le panneau 400 » sans avoir tapé 5.
    const entree = interpreterEntree(ligne.texte);
    const peutViserLeStock = [null, undefined, ETAPE_MENU, ETAPE_PRODUIT].includes(decision.etape) && !entree.chiffre && !entree.menu && !entree.vide;
    const articles = peutViserLeStock ? await chargerArticles() : [];
    r = reponseAssistant({
      etape: decision.etape, texte: ligne.texte, media: ligne.wa_media || null,
      client: clientIA, articles, memoire: decision.memoire || {},
    });
    if (!r) return { repondu: false, pourquoi: "rien à dire" };
  }

  const { cle: cleYCloud, expediteurBrut } = configYCloud();
  const expediteur = numeroWhatsApp(expediteurBrut);
  const destinataire = numeroWhatsApp(from);
  if (!cleYCloud || !expediteur || !destinataire) return { repondu: false, pourquoi: "WhatsApp non configuré sur le serveur" };
  // ⏳ Le client a pu réécrire pendant que la réponse se préparait : c'est
  // alors l'appel de son dernier message qui répondra (une seule réponse).
  const filAvantEnvoi = await relireFil();
  if (messageDepasse(filAvantEnvoi, ligne)) return { repondu: false, groupe: true, pourquoi: "le client a réécrit pendant la préparation : une seule réponse partira" };
  // 👨‍💼 Un conseiller a répondu pendant que la réponse se préparait (« b ») : l'assistant se tait.
  if (bmiAEcritApres(avecRepere(filAvantEnvoi, (await lireFiche(admin, cle)) || enteteFrais), ligne)) return { repondu: false, pourquoi: "une personne de BMI a répondu pendant la préparation" };
  const envoi = await envoyerYCloud(cleYCloud, corpsTexte(expediteur, destinataire, r.texte));
  if (!envoi.ok) {
    // ⚠ Le motif part dans le journal du serveur (en anglais, tel que Meta
    // l'a dit) ; rien n'est écrit dans le fil : un fil qui ment est pire
    // qu'un fil vide.
    console.error("[whatsapp-entrant] assistant : WhatsApp a refusé", envoi.code_whatsapp, envoi.motif);
    return { repondu: false, pourquoi: `refus WhatsApp ${envoi.code_whatsapp || ""}` };
  }

  // La réponse se range APRÈS le message du client (une seconde plus tard
  // au moins), sinon le fil la lirait avant la question.
  const ts = new Date(Math.max(Date.now(), Date.parse(ligne.ts) + 1000)).toISOString();
  // L'estimation donnée se range dans la mémoire de la ligne : la demande de
  // devis d'un tour suivant la retrouve (derniereEstimation).
  const memoireR = r.estimation ? { ...(r.memoire || {}), estimation: r.estimation } : (r.memoire || null);
  const ligneR = { ...ligneAssistant({ cle, tel: from, nom: client?.nom || "", texte: r.texte, etape: r.etape, ts, memoire: memoireR, ia: !!r.ia }), ...champsEnvoi(envoi) };
  const { error: errIns } = await admin.from("messages").insert({ id: ligneR.id, data: ligneR, updated_at: ligneR.ts });
  if (errIns) throw errIns;

  let nom = "";
  if (r.demandeDevis) {
    const p = r.ia
      ? demandeDevisIA({ cle, tel: from, demandeDevis: r.demandeDevis, ts, estimation: r.estimation || derniereEstimation(fil) })
      : construireDemandeDevis({ cle, tel: from, nom: r.demandeDevis.nom, besoin: r.demandeDevis.besoin, ts });
    nom = p.nom;
    const { error: errP } = await admin.from("prospects").insert({ id: p.id, data: p, updated_at: ts });
    if (errP) console.error("[whatsapp-entrant] assistant : demande de devis non enregistrée", errP);
  }

  // 🔔 L'attente d'un article, notée par l'assistant APRÈS l'accord du client
  // (05/12/2026) : rangée seulement maintenant que sa réponse est PARTIE, et
  // jamais deux fois le même article pour ce numéro.
  if (r.attente && Array.isArray(r.attente.lignes) && r.attente.lignes.length) {
    try {
      const { data: deja } = await admin.from("messages").select("id, data").like("id", `${PREFIXE_ATTENTE}${cle}%`);
      const nouvelles = lignesNouvelles(attentesDe((deja || []).map((l) => ({ ...(l.data || {}), id: l.id }))), from, r.attente.lignes, ts);
      if (nouvelles.length) {
        const att = construireAttente({
          id: idAttente(from, randomUUID().slice(0, 8)), tel: String(from), nom: r.attente.nom || client?.nom || "",
          lignes: nouvelles, source: "assistant", par: AUTEUR_ASSISTANT_ATTENTE.nom, par_id: AUTEUR_ASSISTANT_ATTENTE.id, formation: false, maintenant: ts,
        });
        const { error: errA } = await admin.from("messages").insert({ id: att.id, data: att, updated_at: ts });
        if (errA) console.error("[whatsapp-entrant] attente d'article non enregistrée", errA.message);
      }
    } catch (e) {
      console.error("[whatsapp-entrant] attente d'article", e?.message || e);
    }
  }

  // La fiche légère suit (dernier message). L'assistant ne s'approprie rien —
  // ⚠ et ne retire rien non plus (21/10/2026) : une conversation CONFIÉE puis
  // rendue à l'assistant garde son propriétaire sur la fiche, sinon elle
  // cesserait d'être grisée chez les autres.
  const garde = proprietaireId && entete?.proprietaire_id === proprietaireId ? entete.proprietaire_nom || "" : "";
  const fiche = construireEntete({ cle, tel: String(from), nom: client?.nom || "", proprietaire_id: proprietaireId || "", proprietaire_nom: garde, derniere: ts, entete });
  if (fiche) {
    const { error: errFiche } = await admin.from("messages").upsert({ id: fiche.id, data: fiche, updated_at: fiche.ts });
    if (errFiche) console.error("whatsapp-entrant : fiche de conversation non posée", errFiche);
  }
  return { repondu: true, conseiller: !!r.conseiller, devis: !!r.demandeDevis, attente: !!r.attente, nom, etape: r.etape, ia: !!r.ia };
}

// ---------------------------------------------------------------
// ✓✓ LE SUIVI D'UN MESSAGE PARTI DU NUMÉRO BMI (26/09/2026)
// ---------------------------------------------------------------
// Timo : « pourquoi ça ne coche pas ? » → « oui, lance ». Meta prévient par
// cette adresse quand un message est parti, arrivé sur le téléphone, lu, ou
// refusé. On retrouve la ligne par son numéro de suivi et on y écrit l'état.
// ⚠ LES COCHES NE RECULENT JAMAIS (`statutApres`).
// ⚠ SEULE la ligne concernée est réécrite, et `updated_at` est posé À LA MAIN
// (dans la ligne ET dans la fiche), sinon l'état ne descendrait jamais sur
// les téléphones. Un téléphone qui réécrit ensuite la ligne (il la marque
// lue) passe par la fusion à trois de src/sync.js : l'état n'est pas perdu.
// ⚠ Une nouvelle arrivée AVANT la ligne (le téléphone qui a envoyé n'a pas
// fini d'écrire) : on répond 503 pour que YCloud la renvoie, pendant
// `ATTENTE_LIGNE_MIN` minutes seulement ; au-delà, 200 et on n'insiste pas.
async function traiterSuivi(req, res, suivi, debut = Date.now()) {
  const url = process.env.VITE_SUPABASE_URL;
  const cleService = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !cleService) return res.status(500).json({ error: "Serveur mal configuré" });
  const admin = createClient(url, cleService, { auth: { persistSession: false } });
  try {
    const conditions = [
      suivi.id ? `data->>wa_envoi_id.eq.${valeurSure(suivi.id)}` : "",
      suivi.wamid ? `data->>wa_wamid.eq.${valeurSure(suivi.wamid)}` : "",
    ].filter(Boolean).join(",");
    const { data: lignes, error } = await admin.from("messages").select("id, data").or(conditions).limit(1);
    if (error) throw error;
    const trouvee = lignes && lignes[0];
    if (!trouvee) {
      if (ligneAttendue(suivi)) return res.status(503).json({ attente: true, pourquoi: "ligne pas encore écrite" });
      return res.status(200).json({ ignore: true, pourquoi: "message inconnu (parti avant le suivi, ou par le repli)" });
    }
    const nouveau = statutApres(trouvee.data?.wa_statut, suivi);
    if (!nouveau) {
      await relancerSiLeMoment(admin, debut);
      return res.status(200).json({ deja: true, etat: trouvee.data?.wa_statut?.etat || "" });
    }
    const ts = new Date().toISOString();
    // 📎 Un `devis_pdf` rejeté par Meta (18/10/2026, décision « a ») : la
    // marque du relais est posée AVEC la coche, avant l'envoi — UNE fois.
    // 📎 Un `recu_pdf` / `proforma_pdf` rejeté (19/10/2026, « prendre ceux du
    // texte ») : la même marque, le message TEXTE part (lib/relaisRecuPdf.js).
    const relais = relaisAFaire({ ...(trouvee.data || {}), id: trouvee.id }, nouveau);
    const relaisRecu = !relais && relaisRecuAFaire({ ...(trouvee.data || {}), id: trouvee.id }, nouveau);
    // 🔑 Un `espace_portail` rejeté (22/10/2026, KATAKA, « b ») : la même
    // marque, et les identifiants repartent par `espace` (lib/relaisAcces.js).
    const relaisAcces = !relais && !relaisRecu && relaisAccesAFaire({ ...(trouvee.data || {}), id: trouvee.id }, nouveau);
    const data = { ...(trouvee.data || {}), wa_statut: nouveau, ...(relais || relaisRecu || relaisAcces ? { wa_relais_le: ts } : {}), updated_at: ts };
    const { error: errMaj } = await admin.from("messages").update({ data, updated_at: ts }).eq("id", trouvee.id);
    if (errMaj) throw errMaj;
    if (relais) await relayerDevisSansPdf(admin, { ...data, id: trouvee.id });
    if (relaisRecu) await relayerRecuSansPdf(admin, { ...data, id: trouvee.id });
    if (relaisAcces) await relayerAccesSansPortail(admin, { ...data, id: trouvee.id });
    // 🤖 La coche est posée ; s'il reste du temps, une relance due (17/10/2026).
    await relancerSiLeMoment(admin, debut);
    return res.status(200).json({ ok: true, etat: nouveau.etat });
  } catch (e) {
    console.error("[whatsapp-entrant] suivi", e?.message || e);
    // 200 : une nouvelle de suivi perdue ne coûte qu'une coche.
    return res.status(200).json({ ok: false, erreur: "suivi non enregistré" });
  }
}
