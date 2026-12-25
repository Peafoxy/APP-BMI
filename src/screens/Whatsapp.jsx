// ============================================================
// screens/Whatsapp.jsx — LES CONVERSATIONS WHATSAPP, À PART
//
// Timo, 20/09/2026, capture de 💬 Messages : « dans conversation, on peut
// séparer WhatsApp et message interne à l'app ? » → décision « b » : un
// ÉCRAN à part, pas deux onglets dans la même liste.
//
// ⚠ POURQUOI ÇA COMPTE, et ce n'est pas qu'une question de rangement : sur
// sa capture, ESSO le CLIENT (WhatsApp) et ESSO le TECHNICIEN (équipe) se
// suivaient dans la même liste. Deux ESSO, deux mondes, une seule liste —
// c'est exactement la confusion du matin même, à l'écran cette fois.
//
// ⚠⚠ UNE CONVERSATION WHATSAPP A UN COMPTE À REBOURS (24 h), les internes
// non. C'est la vraie raison de la séparation : ce qui se ferme tout seul
// ne se range pas avec ce qui attend. D'où le compteur DANS LE NOM DE
// L'ONGLET (App.jsx) — derrière un onglet qu'on ne regarde pas, une fenêtre
// se fermerait sans que personne le sache.
//
// ⚠ Les RÈGLES ne sont pas ici : elles vivent dans lib/whatsappConversations.js
// (qui voit quoi, la fenêtre, le refus) et l'envoi dans src/whatsapp.js —
// cet écran ne fait que les montrer. Rien n'a changé d'elles en déménageant.
// ============================================================
import { useCible } from "../components/cibleEcran";
import React, { useState, useEffect, useRef } from "react";
import { maintenantISO } from "../lib/horloge";
import { dFR, today, nouveauMessage } from "../lib/core";
import { CampagneMasse } from "../components/CampagneMasse";
import { Field, inputCls, champRecherche, uAlert, uChoix, uConfirm, uPrompt, CochesEnvoi, PanneauQuiSeMontre, useFilSurSaFin, useAppuiLong, LIBELLE_ENVOI_EN_COURS, BoutonEnvoi, copierTexte } from "../components/ui";
import { ChampSuggestions } from "../components/ChampSuggestions";
import { HistoriqueArchive } from "../components/HistoriqueArchive";
import { correspond } from "../lib/suggestions";
import { utilisateursDeLEspace, estCompteFormation, espaceDuCompte, estAdminPrincipal, refuserSaufAdminPrincipal, bloquerSiLecture, comptesAvecCeNumero } from "../lib/calculs";
import { lignesDeLaConversation, mettreConversationALaCorbeille, DUREE_CORBEILLE_JOURS } from "../lib/corbeille";
import { stopDuNumero, stopActif, critiqueStopGeste, messagesAvecStop, phraseStop } from "../lib/stopCommercial";
import { motsDuNumero } from "../lib/clientsConnus";
import { separerNonLues } from "../lib/conversations";
import { estLigneAssistant, NOM_ASSISTANT, attenteConseiller, libelleAttente, assistantActif, assistantEnRetrait } from "../lib/assistantWhatsapp";
import { peutApprendreDuMessage, phraseApprise, phraseDejaDansMemo, memoAvecPhrase, memoAssistant, poserMemoAssistant, critiqueMemoAssistant } from "../lib/assistantIA";
import { conversationsWa, critiqueReponse, libelleFenetre, peutReattribuer, aAccesWhatsapp, libelleMedia, motifVerrouillee, messagesAvecEntete, idEntete, MARQUE_RENDUE, CANAL_WA, cleConversation, MOTIF_WA_FORMATION, critiqueNomContact, nettoyerNomContact, critiqueFichier, mediaEnvoye, tailleLisible, texteLisibleWa } from "../lib/whatsappConversations";
import { texteContact, texteAccesAffiche, peutLireLignePrivee } from "../lib/whatsappModeles";
import { texteLignePrivee, lecteursEnPlus } from "../lib/lignesPrivees";
import { motDePasseConnu, libelleRoleEmploye } from "../lib/comptesClients";
import { peutEnregistrerContact, critiqueContactGoogle, nettoyerNomGoogle, traceContactGoogle, COMPTE_CONTACTS_BMI } from "../lib/contactGoogle";
import { envoyerModele, repondreWhatsApp, chargerMediaWa, preparerFichier, enregistrerContactGoogle, rendreALAssistant, messagesAvecLigneAcces } from "../whatsapp";
import { texteEspace } from "../lib/whatsappModeles";
import { estSansAcces } from "../lib/identiteClient";
import { LecteurVocal, BoutonMicro, garderVocal, useCopieVocale } from "../components/NoteVocale";
import { dureeVocale } from "../lib/oggOpus";
import { lireCheminVocal, vocalExpire } from "../lib/vocauxStockes";
import { champsEnvoi } from "../lib/suiviEnvoi";
import { useRetour } from "../retour";
import { ROLE_ASSISTANT_DIRECTION, libelleAssistantDirection } from "../lib/civilite";

// Libellé du rôle, pour la question « à qui confier ». Même mots que
// 💬 Messages — un rôle ne se nomme pas de deux façons dans l'application.
// ⚠ Reçoit la PERSONNE (01/11/2026) : le mot de l'assistant(e) de direction
// suit le sexe de sa fiche.
const libelleRole = (u) => u?.role === ROLE_ASSISTANT_DIRECTION ? libelleAssistantDirection(u)
  : ((role) => role === "admin" ? "Admin" : role === "gerant" ? "Gérant" : role === "magasinier" ? "Magasinier"
  : role === "commercial" ? "Commercial" : role === "technicien" ? "Technicien"
  : role === "technicien_bmi" ? "Technicien BMI" : role === "resp_commercial" ? "Resp. Commercial"
  : role === "comptable" ? "Comptable" : role === "client" ? "Client" : "Vendeur")(u?.role);

// ---- LES MESSAGES D'UNE CONVERSATION, ET CEUX QU'ON N'A PAS LUS ----
// ⚠ Écrit UNE fois et exporté : App.jsx s'en sert pour le compteur de
// l'onglet. Deux façons de compter finiraient par afficher deux chiffres.
export const filWa = (messages, cle) =>
  (messages || []).filter((m) => m.canal === CANAL_WA && m.wa_tel === cle)
    .sort((a, b) => String(a.ts).localeCompare(String(b.ts)));

// ⚠ LE MUR DE LA VISIBILITÉ TIENT ICI AUSSI : on ne compte que les
// conversations que CETTE personne a le droit de voir (`conversationsWa`
// les a déjà filtrées). Un commercial ne doit pas voir une pastille rouge
// pour une conversation qu'il ne peut même pas ouvrir.
export function compterNonLusWa(db, profile) {
  if (!aAccesWhatsapp(profile)) return 0;
  const messages = db.messages || [];
  // 🎓 L'espace REGARDÉ (jamais celui du compte : l'administrateur principal
  // est un compte réel même quand il regarde la formation). En formation, le
  // compteur de l'onglet reste à zéro — décision « B », 22/09/2026.
  const espaceFormation = espaceDuCompte(db, profile) === true;
  return conversationsWa(messages, profile, undefined, { espaceFormation }).reduce(
    // ⚠ UNE CONVERSATION GRISÉE NE COMPTE POUR RIEN (21/09/2026) : mettre
    // une pastille rouge à quelqu'un pour un message qu'il ne peut pas
    // ouvrir, c'est lui demander d'aller voir ailleurs.
    (n, c) => n + (c.verrouillee ? 0 : filWa(messages, c.cle).filter((m) => m.de_id !== profile.id && !(m.lu_par || []).includes(profile.id)).length),
    0
  );
}

// `cleInitiale` : la conversation ouverte au montage — le banc s'en sert pour
// RENDRE un fil (une phrase de l'IA, une ligne du robot) ; l'application
// ne la passe pas.
export function Whatsapp({ db, save, profile, cleInitiale = null, rechercheInitiale = "", profilInitial = false, cible = null }) {
  const messages = db.messages || [];
  const [cleOuverte, setCleOuverte] = useState(cleInitiale);
  const [texte, setTexte] = useState("");
  const [envoi, setEnvoi] = useState(false);
  // ⏳ 18/10/2026 : le verrou posé dans le même instant que l'appui (un état
  // React seul laisse passer deux appuis rapprochés, ou Entrée + clic).
  const verrouEnvoi = useRef(false);
  const [contact, setContact] = useState(null);
  const [recherche, setRecherche] = useState(rechercheInitiale);
  // 📎 Le fichier choisi (03/10/2026), déjà préparé : il part avec la phrase
  // FACULTATIVE de la case. Changer de conversation le retire — on n'envoie
  // pas à Paul le devis préparé pour Pierre.
  const [fichier, setFichier] = useState(null);
  const [prepare, setPrepare] = useState(false);
  const champFichier = useRef(null);
  useEffect(() => { setFichier(null); }, [cleOuverte]);
  // 👤 Le profil du contact (09/10/2026, « a1 ») : un clic sur le nom en haut
  // du fil l'ouvre PAR-DESSUS le fil (le fil reste en place derrière).
  // Changer de conversation le referme.
  // `profilInitial` : pour le banc seul (rendre le profil ouvert).
  const [profilOuvert, setProfilOuvert] = useState(profilInitial);
  // ⬅ La touche retour d'Android (Timo, 13/10/2026, « A a ») : d'abord le
  // profil, puis la conversation, puis l'onglet d'avant.
  useRetour(!!cleOuverte, () => setCleOuverte(null));
  useRetour(!!profilOuvert, () => setProfilOuvert(false));
  const [enregistre, setEnregistre] = useState(false);
  const clePrecedente = useRef(cleOuverte);
  useEffect(() => {
    if (clePrecedente.current === cleOuverte) return;
    clePrecedente.current = cleOuverte;
    setProfilOuvert(false);
  }, [cleOuverte]);

  // ⚠ Ce que la règle rend est DÉJÀ filtré : un commercial ou un technicien
  // à commission n'y trouve que ce qu'il a engagé, plus le support que
  // personne n'a engagé (décision « c » de Timo). ⚠ Mais c'est un filtre
  // d'AFFICHAGE : la table des messages n'est pas cloisonnée par personne
  // côté serveur — c'est dit à Timo, ce n'est pas caché.
  // ⚠ LE MUR : les personnes passent par `utilisateursDeLEspace` — la table
  // des comptes n'est PAS cloisonnée par le serveur, ce filtre est la SEULE
  // barrière. Jamais `db.users` en entier.
  const comptesEspace = aAccesWhatsapp(profile) ? utilisateursDeLEspace(db, profile) : [];
  const aQui = comptesEspace
    .filter((u) => u.role === "client" && u.actif !== false && String(u.tel || "").trim())
    .map((u) => ({ valeur: u.nom_base || u.nom, tel: u.tel, mots: motsDuNumero(u.tel), detail: u.tel }));

  // 🎓 LES CONVERSATIONS N'EXISTENT QU'EN RÉEL (décision « B », 22/09/2026) :
  // c'est l'espace REGARDÉ qui décide, et la règle reçoit ce booléen — elle
  // ne peut pas le calculer elle-même (le serveur la lit).
  const regardeFormation = espaceDuCompte(db, profile) === true;
  const tousConvs = aAccesWhatsapp(profile) ? conversationsWa(messages, profile, undefined, { espaceFormation: regardeFormation }) : [];
  // ⚠ LA RÈGLE COMMUNE `correspond` (lib/suggestions.js), comme partout
  // ailleurs — jamais un filtre maison. Elle cherche le NOM et le NUMÉRO :
  // « 90112233 », « +228 90 11 22 33 » et « 228 » trouvent la même
  // conversation (`motsDuNumero`, la règle des 16/09 et 18/09).
  // ⚠⚠ ET ELLE CHERCHE DANS TOUT, ARCHIVES COMPRISES : une recherche qui
  // ne regarde que ce qui est affiché ment — on chercherait justement une
  // vieille conversation qu'on ne voit plus.
  const convs = !recherche.trim() ? tousConvs
    : tousConvs.filter((c) => correspond(`${c.nomAffiche || ""} ${c.nom || ""} ${c.profil || ""} ${motsDuNumero(c.tel)}`, recherche));
  const ouverte = convs.find((c) => c.cle === cleOuverte) || null;
  const fil = ouverte ? filWa(messages, ouverte.cle) : [];
  // Le fil s'ouvre sur son DERNIER message (règle commune, ui.jsx).
  const boiteFil = useFilSurSaFin(ouverte?.cle || "", fil.length);

  // ⚠ Une conversation GRISÉE ne porte ni fil ni non-lus : sa date vient de
  // sa fiche légère (`c.derniere`), la seule chose qu'on ait d'elle.
  const nonLusPour = (c) => (c.verrouillee ? 0 : filWa(messages, c.cle).filter((m) => m.de_id !== profile.id && !(m.lu_par || []).includes(profile.id)).length);
  const derniereActivite = (c) => {
    if (c.verrouillee) return String(c.derniere || "");
    const f = filWa(messages, c.cle);
    return f.length ? String(f[f.length - 1].ts || "") : String(c.derniere || "");
  };

  // ---- 📲 LA LISTE COMME DANS WHATSAPP (Timo, 09/10/2026, « a1 b1 c1 d2 ») ----
  // « b1 » : plus de bloc « 🔴 Nouveaux messages » — des FILTRES en haut
  // (Toutes · Non lues · Attendent un conseiller), et la liste rangée par la
  // date du DERNIER message : un client qui écrit remonte tout en haut.
  // ⚠ LA RÈGLE COMMUNE `separerNonLues` sépare toujours les non lues (un
  // second tri maison finirait par classer autrement que 💬 Messages), et
  // c'est le composant d'archivage qui range les deux ensemble par date.
  const [filtre, setFiltre] = useState("toutes");
  const [campagneOuverte, setCampagneOuverte] = useState(false);
  const attend = (c) => !c.verrouillee && !!attenteConseiller(c.fil);
  const classer = (lesConvs) => separerNonLues(
    [{ cle: "whatsapp", items: lesConvs.map((c) => ({ cle: c.cle, conv: { type: "wa", id: c.cle }, wa: c })) }],
    (conv) => { const c = convs.find((x) => x.cle === conv.id); return c ? nonLusPour(c) : 0; },
    (conv) => { const c = convs.find((x) => x.cle === conv.id); return c ? derniereActivite(c) : ""; }
  );
  const liste = classer(filtre === "attente" ? convs.filter(attend) : convs);
  const nbNonLues = filtre === "attente" ? classer(convs).nonLues.length : liste.nonLues.length;
  const nbAttente = convs.filter(attend).length;
  // ⚠⚠ L'ARCHIVAGE NE TOUCHE QUE LES CONVERSATIONS LUES. `separerNonLues`
  // a déjà sorti celles qui portent un non lu : un client qui attend une
  // réponse ne doit JAMAIS disparaître derrière un bouton « archives »,
  // même si son message a trois mois. Elles passent en `toujoursVisibles`,
  // jamais en `lignes`. C'est le point le plus important, et le banc l'éprouve.
  const lues = filtre === "nonlues" ? [] : (liste.sections[0]?.items || []);

  // ---- 🔒 LES CONVERSATIONS D'AVANT LA FICHE LÉGÈRE (21/09/2026) ----
  // ⚠⚠ SANS CE RATTRAPAGE, LA RÈGLE MENTIRAIT LE PREMIER JOUR : les
  // conversations qui existaient déjà n'ont pas de fiche, donc elles
  // DISPARAÎTRAIENT chez les autres au lieu d'apparaître grisées — c'est
  // exactement ce que Timo a refusé (« pas juste la faire disparaître »).
  // Elles ne reviendraient qu'au message suivant.
  // ⚠ C'est l'ADMINISTRATEUR qui les pose, et lui seul : il est le seul à
  // voir TOUTES les conversations, donc le seul à pouvoir en poser un jeu
  // complet. Une fois par ouverture d'écran, et seulement s'il en manque.
  const rattrape = useRef(false);
  useEffect(() => {
    if (rattrape.current || !peutReattribuer(profile)) return;
    const manquantes = tousConvs.filter((c) => !c.verrouillee && !messages.some((m) => m.id === idEntete(c.cle)));
    if (!manquantes.length) return;
    rattrape.current = true;
    let liste = messages;
    manquantes.forEach((c) => {
      liste = messagesAvecEntete(liste, {
        cle: c.cle, tel: c.tel, nom: c.nom,
        proprietaire_id: c.proprietaire_id, proprietaire_nom: c.proprietaire_nom,
        derniere: c.derniere,
      });
    });
    save({ ...db, messages: liste });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tousConvs.length]);

  // ✓ « Tout marquer comme lu » (24/12/2026, Timo) : les messages non lus de
  // MES conversations lisibles — jamais une ligne grisée (confiée à un autre :
  // elle ne porte rien), jamais mes propres messages. Même écriture que
  // l'ouverture d'une conversation (`lu_par`). 150 messages au plus par appui :
  // le serveur refuse un lot de plus de 200 opérations ; au-delà on le dit.
  const LOT_MAX_LU = 150;
  const toutMarquerLu = () => {
    const aLire = [];
    for (const c of tousConvs) {
      if (c.verrouillee) continue;
      for (const m of filWa(messages, c.cle)) if (m.de_id !== profile.id && !(m.lu_par || []).includes(profile.id)) aLire.push(m.id);
    }
    if (!aLire.length) return;
    const ids = new Set(aLire.slice(0, LOT_MAX_LU));
    save({ ...db, messages: messages.map((m) => (ids.has(m.id) ? { ...m, lu_par: [...(m.lu_par || []), profile.id] } : m)) });
    if (aLire.length > LOT_MAX_LU) uAlert(`${ids.size} messages marqués comme lus. Il en reste ${aLire.length - ids.size} : appuyez encore une fois.`);
  };
  const nonLusTotal = tousConvs.reduce((n, c) => n + nonLusPour(c), 0);

  const ouvrir = (c) => {
    // ⚠ REVÉRIFIÉ DANS LE GESTE, comme partout : l'écran grise la ligne,
    // mais c'est ici qu'on refuse — et le refus NOMME la personne à qui la
    // conversation est confiée, pour qu'on sache à qui la demander.
    if (c.verrouillee) { uAlert(motifVerrouillee(c)); return; }
    setCleOuverte(c.cle);
    const aLire = filWa(messages, c.cle).filter((m) => m.de_id !== profile.id && !(m.lu_par || []).includes(profile.id));
    if (aLire.length > 0) {
      const ids = new Set(aLire.map((m) => m.id));
      save({ ...db, messages: messages.map((m) => (ids.has(m.id) ? { ...m, lu_par: [...(m.lu_par || []), profile.id] } : m)) });
    }
  };

  // 🔔 Une notification cliquée (16/10/2026) : CETTE conversation — si je
  // peux la lire. Grisée (confiée à un collègue) ou d'un autre espace : on
  // reste sur la liste, sans rien ouvrir.
  useCible(cible, "whatsapp", (c) => {
    const conv = tousConvs.find((x) => x.cle === c.conv);
    if (conv && !conv.verrouillee) ouvrir(conv);
  });

  // ---- 📲 RÉPONDRE À UN CLIENT SUR WHATSAPP ----
  // ⚠ REVÉRIFIÉ DANS LE GESTE : la fenêtre de 24 h a pu se fermer pendant
  // que l'écran était ouvert. Et le serveur la revérifie une troisième fois
  // sur la base — c'est lui qui a le dernier mot, parce que l'écran peut se
  // tromper, la base non.
  // ⚠ ON N'ÉCRIT DANS LA BASE QUE SI LE MESSAGE EST PARTI. Écrire d'abord
  // ferait croire au vendeur qu'il a répondu alors que le client n'a rien
  // reçu : un fil qui ment est pire qu'un fil vide.
  // 🔑 LA LIGNE « ACCÈS ENVOYÉS » (23/09/2026) : le texte rangé porte ses deux
  // trous masqués ; le créateur et l'administrateur les voient remplis, à
  // partir de la fiche du client (le mot de passe est RECALCULÉ, jamais lu
  // dans la conversation). Les autres lisent « •••••• ». La fiche vient de
  // l'espace regardé, jamais de db.users en entier.
  // 🔒 UN REÇU DE VENTE OU UN BON (26/09/2026) : la ligne rangée est neutre ;
  // celui qui l'a envoyé et l'administrateur PRINCIPAL lisent le détail,
  // recomposé depuis la vente (lib/lignesPrivees.js). Les autres, la phrase
  // neutre. Une vente absente de l'appareil laisse la phrase neutre.
  const texteDuFil = (m) => {
    if (m && m.wa_prive) return (peutLireLignePrivee(m, profile, estAdminPrincipal(db, profile), lecteursEnPlus(m, db)) && texteLignePrivee(m, db)) || m.texte;
    if (!m || !m.wa_acces) return m ? texteLisibleWa(m) : "";
    const client = utilisateursDeLEspace(db, profile).find((u) => u.id === m.wa_acces.client_id);
    return texteAccesAffiche(m, profile, client ? { identifiant: client.nom, motDePasse: motDePasseConnu(client) } : null);
  };

  // 📋🧠 L'APPUI LONG SUR UNE BULLE (22/10/2026, Timo : « appui long… copier
  // et apprendre ceci à l'IA apparaît ») : « 📋 Copier » pour tous ; « 🧠
  // Apprendre ceci à l'IA » pour l'administrateur PRINCIPAL seul, sur un
  // message écrit par une PERSONNE de BMI. La phrase se relit et se corrige,
  // puis s'AJOUTE au mémo « Nos choix BMI » (lib/assistantIA.js) — l'assistant
  // n'apprend rien tout seul.
  const [copiee, setCopiee] = useState(null);
  const LIBELLE_COPIER = "📋 Copier";
  const LIBELLE_APPRENDRE = "🧠 Apprendre ceci à l'IA";
  const apprendreALIA = async (m, texte) => {
    if (refuserSaufAdminPrincipal(db, profile, "Apprendre une phrase à l'assistant")) return;
    if (bloquerSiLecture(db, profile)) return;
    const fraiche = (db.messages || []).find((x) => x && x.id === m.id);
    if (!peutApprendreDuMessage(fraiche)) { uAlert("Seul un message écrit par une personne de BMI s'apprend à l'assistant (ni celui du client, ni celui de l'assistant, ni un message automatique)."); return; }
    const saisie = await uPrompt("🧠 Apprendre ceci à l'assistant\n\nIl suivra cette phrase avec TOUS les clients. Corrigez-la pour qu'elle serve à tous : ni le nom d'un client, ni un prix, ni une date.", texte);
    if (saisie === null) return;
    const phrase = phraseApprise(saisie);
    if (!phrase) { uAlert("Phrase vide : rien n'est appris."); return; }
    const memo = memoAssistant(db.boutiques);
    if (phraseDejaDansMemo(memo, phrase)) { uAlert("Cette phrase est déjà dans « Nos choix BMI ». Rien n'a changé."); return; }
    const nouveau = memoAvecPhrase(memo, phrase);
    const motif = critiqueMemoAssistant(nouveau);
    if (motif) { uAlert(`${motif}\n\nRien n'est appris. Le mémo entier se relit dans ⚙ Paramètres → 🤖 Assistant → « Nos choix BMI ».`); return; }
    if (!await uConfirm(`Ajouter à « Nos choix BMI » :\n\n« ${phrase} »\n\nL'assistant la suivra quand il conseille un client, et la présentera comme ce que BMI TOGO recommande. Elle se corrige ou se retire dans ⚙ Paramètres → 🤖 Assistant.`)) return;
    save({ ...db, boutiques: poserMemoAssistant(db.boutiques, nouveau) }, `Assistant WhatsApp : phrase apprise depuis une conversation (« ${phrase} »)`);
    uAlert("🧠 Appris : l'assistant la suivra dès le prochain message d'un client.");
  };
  const menuBulle = async (m) => {
    const texte = texteDuFil(m);
    const apprendre = estAdminPrincipal(db, profile) && peutApprendreDuMessage(m);
    const choix = await uChoix("Ce message :", [LIBELLE_COPIER, ...(apprendre ? [LIBELLE_APPRENDRE] : [])]);
    if (choix === LIBELLE_COPIER) {
      if (await copierTexte(texte)) { setCopiee(m.id); setTimeout(() => setCopiee((x) => (x === m.id ? null : x)), 2000); }
      else uAlert("La copie n'a pas marché sur cet appareil. Sélectionnez le texte du message et copiez-le à la main.");
    } else if (choix === LIBELLE_APPRENDRE) await apprendreALIA(m, texte);
  };

  // 📎 Choisir un fichier : il est préparé (une photo est réduite) et
  // vérifié TOUT DE SUITE — le refus se dit au choix, pas après avoir écrit.
  const choisirFichier = async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    setPrepare(true);
    try {
      const pret = await preparerFichier(f);
      const refus = critiqueFichier(pret);
      if (refus) { uAlert(refus); return; }
      setFichier(pret);
    } catch {
      uAlert("Ce fichier n'a pas pu être lu.");
    } finally { setPrepare(false); }
  };

  // 🎤 `vocal` (20/10/2026, « B ») : la note enregistrée part par LE MÊME
  // chemin qu'un fichier choisi — mêmes refus, même ligne écrite APRÈS
  // l'envoi — sans phrase (un son n'en porte pas chez WhatsApp).
  const envoyer = async (vocal = null) => {
    const t = vocal ? "" : texte.trim();
    const piece = vocal || fichier;
    if ((!t && !piece) || !ouverte || envoi || verrouEnvoi.current) return;
    const refus = critiqueReponse({ profile, conv: ouverte, texte: t, fichier: piece, enLigne: navigator.onLine !== false, espaceFormation: regardeFormation });
    if (refus) { uAlert(refus); return; }
    verrouEnvoi.current = true;
    setEnvoi(true);
    let r;
    try { r = await repondreWhatsApp({ tel: ouverte.tel, texte: t, fichier: piece }); }
    finally { verrouEnvoi.current = false; setEnvoi(false); }
    if (!r.parti) { if (!r.annonce) uAlert(r.motif || "Le message n'est pas parti."); return; }
    // ⚠ La ligne garde le NOM du fichier, jamais le fichier (décision du
    // 20/09/2026 : on ne range pas de fichiers dans la base).
    const m = nouveauMessage(profile, {
      canal: CANAL_WA, wa_tel: ouverte.cle, wa_numero: ouverte.tel,
      ...(ouverte.nom ? { wa_nom: ouverte.nom } : {}),
      wa_id: r.id || "", texte: t, ...champsEnvoi(r),
      ...(piece ? { wa_media: mediaEnvoye(piece, r.stocke) } : {}),
      ...(ouverte.proprietaire_id ? { proprietaire_id: ouverte.proprietaire_id, proprietaire_nom: ouverte.proprietaire_nom } : {}),
    });
    // ⚠ LA FICHE LÉGÈRE SUIT LE FIL (21/09/2026) : sans ce geste, une
    // conversation qui n'a jamais reçu de message entrant depuis le
    // correctif resterait invisible aux autres au lieu d'apparaître grisée.
    // 🎤 Une note envoyée se réécoute sur CET appareil (jamais dans la base).
    if (vocal?.blob) garderVocal(m.id, vocal.blob);
    save({ ...db, messages: messagesAvecEntete([m, ...messages], {
      cle: ouverte.cle, tel: ouverte.tel, nom: ouverte.nom,
      proprietaire_id: ouverte.proprietaire_id, proprietaire_nom: ouverte.proprietaire_nom,
      derniere: m.ts,
    }) });
    if (!vocal) { setTexte(""); setFichier(null); }
  };

  // ---- ✍️ ÉCRIRE LE PREMIER À QUELQU'UN (20/09/2026) ----
  // Timo : « comment engager une 1re discussion WhatsApp avec quelqu'un qui
  // n'a jamais écrit à BMI depuis l'application ». Hors de la fenêtre de
  // 24 h, Meta n'accepte QU'UN MODÈLE APPROUVÉ — et les quatre premiers
  // parlent tous d'un devis. D'où `prise_de_contact`, qui n'en parle pas.
  //
  // ⚠⚠ ET C'EST L'ENVOI QUI DONNE LA CONVERSATION À SON AUTEUR : le message
  // sortant porte `proprietaire_id`, donc la réponse du client arrivera
  // « dans l'espace du personnel qui a écrit » (sa demande de l'étape 2, mot
  // pour mot) sans attendre une trace de devis.
  // ⚠ La fenêtre de 24 h N'EST PAS ouverte par notre message : seul un
  // message ENTRANT l'ouvre. La conversation apparaît donc « fenêtre
  // fermée » tant que le client n'a pas répondu — et l'écran le dit, plutôt
  // que de laisser croire qu'on peut enchaîner.
  const envoyerContact = async () => {
    const nom = String(contact?.nom || "").trim();
    const tel = String(contact?.tel || "").trim();
    const sujet = String(contact?.sujet || "").trim();
    if (!tel) { uAlert("Dites à quel numéro écrire."); return; }
    if (!sujet) { uAlert("Dites de quoi il s'agit : c'est ce que le client lira après « concernant »."); return; }
    if (contact.envoi || verrouEnvoi.current) return;
    verrouEnvoi.current = true;
    try { await envoyerContactVerrouille(nom, tel, sujet); } finally { verrouEnvoi.current = false; }
  };
  const envoyerContactVerrouille = async (nom, tel, sujet) => {
    const client = comptesEspace.find((u) => u.role === "client" && cleConversation(u.tel) === cleConversation(tel));
    const message = texteContact({ client: nom || client?.nom, auteur: profile.nom, sujet });
    if (!(await uConfirm(`Envoyer ce message du numéro BMI à ${nom || tel} ?\n\n${message}`))) return;
    setContact((c) => ({ ...c, envoi: true }));
    // ⚠ LE MUR : c'est l'espace du DESTINATAIRE qui décide quand on le
    // connaît — l'administrateur principal est un compte RÉEL même quand il
    // regarde la formation (leçon de `retenueOutilPourPrime`, 18/09). Sur un
    // numéro libre, on retombe sur l'espace REGARDÉ.
    const r = await envoyerModele({
      tel,
      modele: "prise_de_contact",
      variables: [nom || client?.nom || "cher client", profile.nom, sujet],
      espaceFormation: client ? estCompteFormation(db, client) : espaceDuCompte(db, profile),
      // ⚠ PAS de `premierContact` ici, et c'est tout le point : cette règle
      // existe parce que le premier message d'un client porte ses
      // IDENTIFIANTS, qu'un modèle ne peut pas porter. Celui-ci n'en porte
      // aucun — il n'y a donc rien à protéger.
      texteRepli: message,
      demanderConfirmation: uConfirm,
      // Tout se dit AVANT l'ouverture de WhatsApp (29/09/2026), jamais après.
      prevenir: uAlert,
      annonceRepli: "Appuyez sur OK : WhatsApp s'ouvre avec le texte. Le message partira de VOTRE numéro : la réponse du client n'arrivera donc pas ici.",
    });
    setContact((c) => (c ? { ...c, envoi: false } : c));
    if (!r.parti) { uAlert(r.motif || "Le message n'est pas parti."); return; }
    // ⚠ RIEN N'EST ÉCRIT TANT QUE LE MESSAGE N'EST PAS PARTI (règle de
    // l'étape 2) — et on n'écrit le fil QUE s'il est parti du numéro BMI :
    // une ouverture WhatsApp part d'un AUTRE numéro, le client ne répondrait
    // pas à BMI et la conversation mentirait.
    if (!r.auto) {
      setContact(null);
      return;
    }
    const m = nouveauMessage(profile, {
      canal: CANAL_WA, wa_tel: cleConversation(tel), wa_numero: tel,
      ...(nom || client?.nom ? { wa_nom: nom || client.nom } : {}),
      wa_id: r.id || "", texte: message, ...champsEnvoi(r),
      proprietaire_id: profile.id, proprietaire_nom: profile.nom,
    });
    save({ ...db, messages: messagesAvecEntete([m, ...messages], {
      cle: cleConversation(tel), tel, nom: nom || client?.nom,
      proprietaire_id: profile.id, proprietaire_nom: profile.nom,
      derniere: m.ts,
    }) }, `📲 WhatsApp — premier message à ${nom || tel} par ${profile.nom}`);
    setContact(null);
    setCleOuverte(cleConversation(tel));
  };

  // ---- 🔁 CONFIER LA CONVERSATION À QUELQU'UN D'AUTRE (décision « a ») ----
  // ⚠ RIEN N'EST RÉÉCRIT : on POSE une ligne de plus, qui porte le nouveau
  // propriétaire et se lit dans le fil. Un message ne se modifie jamais
  // après coup — c'est la trace, et elle ne rétrécit pas.
  // ⚠ Répondre ne s'approprie PAS une conversation : seul ce geste-ci
  // change le propriétaire. Sinon le premier qui répond à un client du
  // support le ferait disparaître pour tous les autres.
  const reattribuer = async () => {
    if (!ouverte) return;
    if (!peutReattribuer(profile)) { uAlert("Seul un administrateur peut confier une conversation à quelqu'un d'autre."); return; }
    // ⚠ 01/10/2026 (trouvé en écrivant le chapitre 20) : la liste proposait
    // le COMPTABLE, qui n'a pas 📲 WhatsApp — confiée à lui, la conversation
    // n'était plus lisible que par l'administrateur. On ne confie qu'à
    // quelqu'un qui peut l'ouvrir : LA règle de l'onglet, `aAccesWhatsapp`.
    const gens = utilisateursDeLEspace(db, profile).filter((u) => u.actif !== false && aAccesWhatsapp(u));
    if (!gens.length) { uAlert("Aucun membre de l'équipe à qui la confier."); return; }
    const noms = gens.map((u) => `${u.nom} — ${libelleRole(u)}`);
    const choix = await uChoix(`📲 Confier la conversation de ${ouverte.nomAffiche || ouverte.tel} à qui ?`, noms);
    if (choix === null) return;
    const u = gens[noms.indexOf(choix)];
    if (!u) return;
    const m = nouveauMessage(profile, {
      canal: CANAL_WA, wa_tel: ouverte.cle, wa_numero: ouverte.tel,
      ...(ouverte.nom ? { wa_nom: ouverte.nom } : {}),
      wa_systeme: true,
      texte: `🔁 Conversation confiée à ${u.nom} par ${profile.nom}.`,
      proprietaire_id: u.id, proprietaire_nom: u.nom,
    });
    // ⚠ C'EST LE GESTE QUI FERME LA PORTE : à partir de cette ligne, les
    // autres ne verront plus que la fiche légère — le nom du client, et à
    // qui la conversation est confiée. Rien du contenu.
    save({ ...db, messages: messagesAvecEntete([m, ...messages], {
      cle: ouverte.cle, tel: ouverte.tel, nom: ouverte.nom,
      proprietaire_id: u.id, proprietaire_nom: u.nom,
      derniere: m.ts,
    }) }, `📲 WhatsApp — conversation de ${ouverte.nomAffiche || ouverte.tel} confiée à ${u.nom} par ${profile.nom}`);
  };

  // ---- 🔓 RENDRE LA CONVERSATION À TOUT LE MONDE (21/09/2026) ----
  // Timo : « donner la possibilité à l'administrateur de rendre la
  // discussion déjà confiée à redevenir accessible à tous les
  // utilisateurs ». Une conversation confiée à quelqu'un qui part en congé
  // n'avait aucune porte de sortie — on ne pouvait que la donner à un autre.
  // ⚠ RIEN N'EST RÉÉCRIT : on pose une ligne qui porte la MARQUE, et
  // `proprietaireDe` s'y arrête en remontant. L'histoire reste entière, on
  // lit encore à qui elle avait été confiée et par qui.
  const rendreATous = async () => {
    if (!ouverte) return;
    if (!peutReattribuer(profile)) { uAlert("Seul un administrateur peut rendre une conversation à tout le monde."); return; }
    // ⚠ Un bouton qui ne commande rien ne s'affiche pas : sans propriétaire,
    // il n'y a rien à rendre. Revérifié ici, comme partout.
    if (!ouverte.proprietaire_id) { uAlert("Cette conversation n'est confiée à personne : tout le personnel la voit déjà."); return; }
    const qui = ouverte.proprietaire_nom || "quelqu'un";
    if (!(await uConfirm(`Rendre la conversation de ${ouverte.nomAffiche || ouverte.tel} à tout le personnel ?\n\nElle n'appartiendra plus à ${qui} : chacun pourra l'ouvrir et y répondre, comme un client du support.`))) return;
    const m = nouveauMessage(profile, {
      canal: CANAL_WA, wa_tel: ouverte.cle, wa_numero: ouverte.tel,
      ...(ouverte.nom ? { wa_nom: ouverte.nom } : {}),
      wa_systeme: true,
      texte: `🔓 Conversation rendue à tout le personnel par ${profile.nom}.`,
      [MARQUE_RENDUE]: true,
    });
    // ⚠ LA FICHE LÉGÈRE SUIT : sans propriétaire, la ligne cesse d'être
    // grisée chez les autres. Elle est REMPLACÉE (même id), donc l'ancien
    // propriétaire n'y reste pas.
    save({ ...db, messages: messagesAvecEntete([m, ...messages], {
      cle: ouverte.cle, tel: ouverte.tel, nom: ouverte.nom, derniere: m.ts,
    }) }, `📲 WhatsApp — conversation de ${ouverte.nomAffiche || ouverte.tel} rendue à tout le personnel par ${profile.nom}`);
  };

  // ---- ✏️ NOMMER UNE CONVERSATION (06/10/2026, décision « b » de Timo) ----
  // Le répertoire du téléphone BMI n'arrive jamais jusqu'ici : l'administrateur
  // donne lui-même un nom, comme dans un répertoire. Il passe AVANT le compte
  // BMI et le nom WhatsApp. ⚠ Il vit sur la FICHE LÉGÈRE (tout le personnel
  // la reçoit, la ligne grisée aussi) — aucune ligne n'est ajoutée au fil, la
  // conversation ne remonte pas. Vide = on retire le nom donné.
  const nommer = async () => {
    if (!ouverte) return;
    if (bloquerSiLecture(db, profile)) return;
    const refus = critiqueNomContact(profile, "");
    if (refus) { uAlert(refus); return; }
    const avant = ouverte.origineNom === "donne" ? ouverte.nomAffiche : "";
    const saisi = await uPrompt(
      `✏️ Nom de cette conversation (${ouverte.tel})\n\n`
      + (ouverte.profil ? `Nom WhatsApp du client : ${ouverte.profil}\n` : "")
      + (ouverte.nom ? `Compte BMI : ${ouverte.nom}\n` : "")
      + "\nCe nom passe avant tous les autres, pour tout le personnel. Laissez vide pour le retirer.",
      avant || ouverte.nom || ouverte.profil || "");
    if (saisi === null) return;
    const refus2 = critiqueNomContact(profile, saisi);
    if (refus2) { uAlert(refus2); return; }
    const nom = nettoyerNomContact(saisi);
    if (nom === avant) return;
    // Sur la liste FRAÎCHE : la fiche peut avoir bougé depuis l'ouverture.
    const frais = db.messages || [];
    const fiche = frais.find((m) => m && m.id === idEntete(ouverte.cle));
    save({ ...db, messages: messagesAvecEntete(frais, {
      cle: ouverte.cle, tel: ouverte.tel, nom: ouverte.nom,
      proprietaire_id: ouverte.proprietaire_id, proprietaire_nom: ouverte.proprietaire_nom,
      derniere: fiche?.derniere || ouverte.derniere, nom_donne: nom,
    }) }, nom
      ? `📲 WhatsApp — conversation ${ouverte.tel} nommée « ${nom} »${avant ? ` (avant : « ${avant} »)` : ""} par ${profile.nom}`
      : `📲 WhatsApp — nom « ${avant} » retiré de la conversation ${ouverte.tel} par ${profile.nom}`);
  };

  // ---- 🔕 « NE PLUS LUI ENVOYER DE MESSAGES COMMERCIAUX » (14/11/2026) ----
  // Le client l'a demandé (« STOP ») : tout employé qui a 📲 WhatsApp coche ;
  // seul l'administrateur rouvre. Revérifié DANS le geste, sur la ligne
  // FRAÎCHE. La règle : lib/stopCommercial.js.
  const reglerStop = async () => {
    if (!ouverte) return;
    if (bloquerSiLecture(db, profile)) return;
    const actif = !stopActif(stopDuNumero(db.messages, ouverte.tel));
    const refus = critiqueStopGeste(profile, { actif, tel: ouverte.tel });
    if (refus) { uAlert(refus); return; }
    const qui = ouverte.nomAffiche || ouverte.tel;
    if (!await uConfirm(actif
      ? `🔕 Ne plus envoyer de messages commerciaux à ${qui} (${ouverte.tel}) ?\n\nNe partiront plus vers ce numéro : le mot de fidélité, les relances de devis et de prospect, la demande d'avis, « ✍️ Écrire », la relance de l'assistant.\n\nContinuent de partir : ses devis, ses reçus, ses rappels de paiement, tout ce qui suit une affaire en cours.\n\nSeul l'administrateur pourra rouvrir.`
      : `🔔 Rouvrir les messages commerciaux pour ${qui} (${ouverte.tel}) ?\n\nNe le faites que si le client l'a demandé.`)) return;
    save((etat) => {
      const encore = stopActif(stopDuNumero(etat.messages, ouverte.tel));
      if (encore === actif) return etat;
      return { ...etat, messages: messagesAvecStop(etat.messages || [], { tel: ouverte.tel, actif, profile, maintenant: maintenantISO() }) };
    }, actif
      ? `🔕 WhatsApp — ${ouverte.tel} ne reçoit plus de messages commerciaux (noté par ${profile.nom})`
      : `🔔 WhatsApp — messages commerciaux rouverts pour ${ouverte.tel} par ${profile.nom}`);
  };

  // ---- 📇 ENREGISTRER LE CONTACT DANS LE COMPTE GOOGLE DE BMI (09/10/2026, « b2 ») ----
  // ~~L'administrateur seul~~ — depuis le 09/10/2026, tout le personnel qui a
  // 📲 WhatsApp (revérifié ici ET par le serveur, qui refuse aussi une
  // conversation confiée à un collègue). Le nom se
  // relit avant de partir ; rien n'est écrit dans la fiche tant que Google
  // n'a pas répondu oui.
  const enregistrerContact = async () => {
    if (!ouverte || enregistre) return;
    if (bloquerSiLecture(db, profile)) return;
    const refus = critiqueContactGoogle(profile, { nom: "x", tel: ouverte.tel });
    if (refus) { uAlert(refus); return; }
    const propose = ouverte.origineNom ? ouverte.nomAffiche : (ouverte.nom || ouverte.profil || "");
    const saisi = await uPrompt(`📇 Enregistrer ${ouverte.tel} dans les contacts Google de BMI (${COMPTE_CONTACTS_BMI}).\n\nSous quel nom ?`, propose);
    if (saisi === null) return;
    const nom = nettoyerNomGoogle(saisi);
    const refus2 = critiqueContactGoogle(profile, { nom, tel: ouverte.tel });
    if (refus2) { uAlert(refus2); return; }
    setEnregistre(true);
    const r = await enregistrerContactGoogle({ cle: ouverte.cle, nom, tel: ouverte.tel });
    setEnregistre(false);
    if (!r.ok) { uAlert(`❌ Le contact n'a pas été enregistré.\n\n${r.motif}`); return; }
    const le = maintenantISO();
    save((etat) => {
      const frais = etat.messages || [];
      const fiche = frais.find((m) => m && m.id === idEntete(ouverte.cle));
      return { ...etat, messages: messagesAvecEntete(frais, {
        cle: ouverte.cle, tel: ouverte.tel, nom: ouverte.nom,
        proprietaire_id: ouverte.proprietaire_id, proprietaire_nom: ouverte.proprietaire_nom,
        derniere: fiche?.derniere || ouverte.derniere,
        contact_google: traceContactGoogle({ nom: r.nom || nom, par: profile.nom, le, deja: r.deja }),
      }) };
    }, `📲 WhatsApp — ${ouverte.tel} ${r.deja ? "était déjà" : "enregistré"} dans les contacts Google de BMI (« ${r.nom || nom} ») par ${profile.nom}`);
    uAlert(r.deja
      ? `📇 Ce numéro était déjà dans les contacts de BMI, sous le nom « ${r.nom || nom} ». Rien n'a été créé en double.`
      : `✅ ${nom} est enregistré dans les contacts Google de BMI (${COMPTE_CONTACTS_BMI}).`);
  };

  // ---- 🗑 SUPPRIMER UNE CONVERSATION PAR UN APPUI LONG (05/10/2026) ----
  // Timo : « possibilité de supprimer les discussions dans WhatsApp de l'app
  // BMI par un appui long… seul l'admin principal » → « 1 corbeille, 2 oui ».
  // ⚠ L'ADMINISTRATEUR PRINCIPAL SEUL, revérifié DANS le geste (la base le
  // revérifie aussi : securite-36). Chez tout autre, l'appui long ne fait rien.
  // ⚠ RIEN N'EST DÉTRUIT : toutes les lignes de la conversation (messages ET
  // fiche légère) partent à la corbeille 30 jours, d'où elle se remet.
  // ⚠ Le téléphone BMI et le client gardent leur copie : on ne peut rien
  // effacer chez WhatsApp, et la confirmation le DIT.
  // ⚠ La trace nomme la conversation et le nombre de messages, jamais leur
  // contenu.
  // ---- 🤖 RENDRE LA CONVERSATION À L'ASSISTANT (21/10/2026, « 1 oui ») ----
  // Timo : « Nous même ne pouvons pas donner instruction à l'assistant de
  // répondre à un message ? » → « il ne peut pas continuer toute la
  // conversation ? ». Le bouton n'apparaît que si l'assistant s'est tu à cause
  // d'une personne (`assistantEnRetrait`). Le serveur pose la marque, répond
  // TOUT DE SUITE au dernier message du client resté sans réponse, puis
  // l'assistant continue seul jusqu'à ce qu'une personne de BMI réécrive.
  // ⚠ Tout est revérifié par le serveur (droits, formation, réglage coupé).
  const assistantPeutReprendre = !!ouverte && !ouverte.verrouillee && assistantActif(db.boutiques || [])
    && assistantEnRetrait({ fil, proprietaireId: ouverte.proprietaire_id || "", maintenant: maintenantISO() });
  const rendreAssistant = async () => {
    if (!ouverte) return;
    if (bloquerSiLecture(db, profile)) return;
    if (!assistantActif(db.boutiques || [])) { uAlert("L'assistant est coupé dans ⚙ Paramètres → 🤖 Assistant : il ne peut pas reprendre la conversation."); return; }
    const qui = ouverte.nomAffiche || ouverte.tel;
    if (!(await uConfirm(
      `🤖 Rendre la conversation de ${qui} à l'assistant ?\n\n`
      + "Il répond tout de suite au dernier message du client s'il est resté sans réponse, puis il continue la conversation seul.\n\n"
      + "Pour reprendre la main, écrivez simplement au client."
    ))) return;
    const r = await rendreALAssistant({ cle: ouverte.cle });
    if (!r.ok) { uAlert(`❌ La conversation n'a pas été rendue à l'assistant.\n\n${r.motif}`); return; }
    if (r.deja) { uAlert("L'assistant a déjà la main dans cette conversation."); return; }
    uAlert(r.repondu
      ? "✅ Conversation rendue à l'assistant. Il vient de répondre au client : sa réponse apparaît ici dans quelques secondes.\n\nPour reprendre la main, écrivez au client."
      : `✅ Conversation rendue à l'assistant. Il répondra au prochain message du client${r.pourquoi === "la fenêtre de 24 h est fermée" ? " (la fenêtre de 24 h est fermée : il ne peut rien envoyer avant)" : ""}.\n\nPour reprendre la main, écrivez au client.`);
  };

  // 🔑 ENVOYER SES ACCÈS EN TEXTE LIBRE (17/12/2026, capture de YVON : Meta refuse
  // un modèle d'accès « commercial » quand le client en a déjà reçu trop). Le
  // texte libre n'est jamais limité, mais ne part que pendant les 24 h qui
  // suivent un message du client : AUCUN modèle à faire approuver. Le texte est
  // celui du modèle `espace`, mot pour mot ; le mot de passe est RECALCULÉ
  // depuis la fiche et n'est jamais écrit dans la conversation (la ligne du fil
  // est masquée, comme celle d'un accès par modèle).
  // Qui : l'administrateur, celui qui a créé le compte, l'auteur d'un de ses devis.
  const comptesAcces = !ouverte || ouverte.verrouillee ? [] : comptesAvecCeNumero(db, profile, ouverte.tel).filter((u) => u.role === "client"
    && !estSansAcces(u) && u.actif !== false && !u.bloque
    && (profile.role === "admin" || u.amene_par_id === profile.id || (u.devis || []).some((d) => d && d.par_id === profile.id)));
  const envoyerSesAcces = async () => {
    if (!ouverte || ouverte.verrouillee || verrouEnvoi.current) return;
    if (bloquerSiLecture(db, profile)) return;
    // Sur la liste FRAÎCHE : l'écran peut avoir un état périmé.
    const frais = comptesAvecCeNumero(db, profile, ouverte.tel).filter((u) => comptesAcces.some((c) => c.id === u.id));
    let compte = frais[0];
    if (!compte) { uAlert("Aucun compte client ouvert, à vous, ne porte ce numéro."); return; }
    if (frais.length > 1) {
      const noms = frais.map((u) => `${u.nom_base || u.nom} (${u.nom})`);
      const choisi = await uChoix("Les accès de quel compte ?", noms);
      compte = frais[noms.indexOf(choisi)];
      if (!compte) return;
    }
    const motDePasse = motDePasseConnu(compte);
    if (!motDePasse || !compte.nom) { uAlert("Son mot de passe a été choisi à la main : l'application ne peut pas le recalculer. Voyez 👥 Utilisateurs."); return; }
    const message = texteEspace({ nomAffiche: compte.nom_base || compte.nom, identifiant: compte.nom, motDePasse, modele: "espace" });
    const refus = critiqueReponse({ profile, conv: ouverte, texte: message, enLigne: navigator.onLine !== false, espaceFormation: regardeFormation });
    if (refus) {
      uAlert(`${refus}\n\nLes accès en texte libre ne partent que pendant les 24 h qui suivent un message du client. Demandez-lui de vous écrire (même « bonjour »), puis recliquez ; sinon, 🙋 Créer un client → ↻ Renvoyer ses accès les envoie par un modèle.`);
      return;
    }
    if (!(await uConfirm(`🔑 Envoyer à ${compte.nom_base || compte.nom} (${ouverte.tel}) son identifiant et son mot de passe, du numéro BMI ?\n\nIls partent dans un message libre (le mot de passe n'est pas écrit dans la conversation).`))) return;
    verrouEnvoi.current = true; setEnvoi(true);
    let r;
    try { r = await repondreWhatsApp({ tel: ouverte.tel, texte: message }); }
    finally { verrouEnvoi.current = false; setEnvoi(false); }
    if (!r.parti) { if (!r.annonce) uAlert(r.motif || "Le message n'est pas parti."); return; }
    save((etat) => ({ ...etat, messages: messagesAvecLigneAcces(etat.messages, { profile, client: { ...compte, tel: ouverte.tel }, renvoi: true, envoi: { id: r.id, wamid: r.wamid, modele: "espace" } }) }));
    uAlert("✅ Ses accès sont partis du numéro BMI.");
  };

  const jeSuisPrincipal = estAdminPrincipal(db, profile);
  const supprimerConversation = async (c) => {
    if (bloquerSiLecture(db, profile)) return;
    if (refuserSaufAdminPrincipal(db, profile, "Supprimer une conversation WhatsApp")) return;
    // Sur la liste FRAÎCHE : l'écran peut avoir un état périmé.
    const lignes = lignesDeLaConversation(db.messages, c.cle);
    if (!lignes.length) { uAlert("Cette conversation n'existe plus."); return; }
    const nb = lignes.filter((m) => m.canal === CANAL_WA).length;
    const qui = [c.nomAffiche !== c.tel ? c.nomAffiche : "", c.tel].filter(Boolean).join(" — ") || c.cle;
    if (!(await uConfirm(
      `Supprimer la conversation avec ${qui} (${nb} message${nb > 1 ? "s" : ""}) ?\n\n`
      + `Elle disparaît de 📲 WhatsApp pour tout le monde et part à la corbeille pendant ${DUREE_CORBEILLE_JOURS} jours (⚙ Paramètres → 🗑 Corbeille), d'où vous pouvez la remettre.\n\n`
      + "Le téléphone BMI et le client gardent leur copie : rien n'est effacé chez WhatsApp.\n"
      + "Si le client réécrit, une nouvelle conversation commence : au support, et l'assistant se présente de nouveau."
    ))) return;
    save(mettreConversationALaCorbeille(db, c.cle, profile),
      `🗑 WhatsApp — conversation de ${qui} (${nb} message${nb > 1 ? "s" : ""}) mise à la corbeille par ${profile.nom}`);
    if (cleOuverte === c.cle) setCleOuverte(null);
  };
  const supprimer = jeSuisPrincipal ? supprimerConversation : null;

  // 🎓 En formation, l'écran le DIT au lieu d'afficher une liste vide qui
  // ressemblerait à une panne. ⚠ Placé APRÈS tous les hooks : un retour
  // anticipé avant un hook est un écran blanc (piège du § 5).
  if (regardeFormation) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 text-center" data-whatsapp="formation">
        <div className="font-bold text-slate-800">📲 WhatsApp</div>
        <div className="mt-2 text-sm text-slate-600">{MOTIF_WA_FORMATION}</div>
        <div className="mt-1 text-xs text-slate-400">Repassez en réel (⚙ Paramètres → 👁 Je regarde) pour retrouver les conversations.</div>
      </div>
    );
  }

  // ⚠ « a1 » : le vert de WhatsApp, sur CET écran seulement (il n'existe pas
  // en formation : le violet n'y a jamais servi). Les couleurs sont écrites
  // UNE fois ici.
  const filtres = [
    ["toutes", "Toutes"],
    ["nonlues", `Non lues${nbNonLues ? ` ${nbNonLues}` : ""}`],
    ...(nbAttente || filtre === "attente" ? [["attente", `👨‍💼 Attendent un conseiller${nbAttente ? ` ${nbAttente}` : ""}`]] : []),
  ];
  const videFiltre = filtre === "nonlues" ? "Aucune conversation non lue." : filtre === "attente" ? "Aucun client n'attend un conseiller." : "Aucune conversation.";

  return (
    // 🖥 Ordinateur : deux panneaux, comme WhatsApp sur Windows. 📱 Téléphone :
    // la liste prend tout l'écran ; une conversation ouverte la RECOUVRE, en
    // plein écran, avec la flèche ← pour revenir.
    <div className="grid lg:grid-cols-[380px_1fr] gap-0 lg:h-[calc(100vh-170px)] lg:min-h-[520px] lg:rounded-xl lg:overflow-hidden lg:border lg:border-slate-200 lg:shadow-sm bg-white" data-whatsapp="ecran">
      {campagneOuverte && estAdminPrincipal(db, profile) && !regardeFormation && <CampagneMasse db={db} profile={profile} save={save} onFermer={() => setCampagneOuverte(false)} />}
      {/* ── LA LISTE ── */}
      <div className={`bg-white flex flex-col min-h-0 rounded-xl lg:rounded-none border border-slate-200 lg:border-0 lg:border-r shadow-sm lg:shadow-none ${ouverte ? "hidden lg:flex" : "flex"}`}>
        <div className="px-4 pt-3 pb-2 flex items-center justify-between gap-2">
          <span className="text-xl font-bold text-slate-800">📲 Discussions</span>
          <button onClick={() => setContact(contact ? null : { nom: "", tel: "", sujet: "" })}
            className="text-xs font-bold text-white bg-[#008069] hover:bg-[#006e5a] rounded-full px-3 py-1.5 whitespace-nowrap">{contact ? "Annuler" : "✍️ Écrire"}</button>
        </div>
        {contact && (<PanneauQuiSeMontre cle={`${contact.tel}|${contact.nom}` || "contact"} onFermer={() => setContact(null)}>
          <div className="border-y border-slate-200 bg-[#f0f2f5] p-3 space-y-2">
            <Field label="À qui ?">
              <ChampSuggestions valeur={contact.nom} onChange={(v) => setContact({ ...contact, nom: v })}
                onChoisir={(c) => setContact({ ...contact, nom: c.valeur, tel: c.tel || contact.tel })}
                suggestions={aQui} placeholder="Nom du client" />
            </Field>
            <Field label="Numéro">
              <input className={inputCls} type="tel" value={contact.tel} onChange={(e) => setContact({ ...contact, tel: e.target.value })} placeholder="+228 ..." />
            </Field>
            <Field label="De quoi s'agit-il ?">
              <input className={inputCls} value={contact.sujet} onChange={(e) => setContact({ ...contact, sujet: e.target.value })} placeholder="votre installation solaire" />
            </Field>
            {/* ⚠ L'APERÇU EST LE MESSAGE LUI-MÊME : on ne fait jamais partir
                au nom de BMI un texte que personne n'a relu. */}
            <div className="rounded-lg bg-[#d9fdd3] p-2 text-xs text-slate-700 whitespace-pre-line shadow-sm">
              {texteContact({ client: contact.nom, auteur: profile.nom, sujet: contact.sujet || "…" })}
            </div>
            <button onClick={envoyerContact} disabled={contact.envoi || !contact.tel.trim() || !contact.sujet.trim()}
              className="w-full px-4 py-2 rounded-full bg-[#008069] text-white font-bold text-sm hover:bg-[#006e5a] disabled:opacity-50">
              {contact.envoi ? LIBELLE_ENVOI_EN_COURS : "Envoyer du numéro BMI"}
            </button>
            <div className="text-[11px] text-slate-500">
              Le client pourra répondre ici. Tant qu'il n'a pas répondu, WhatsApp n'accepte pas d'autre message libre.
            </div>
          </div>
        </PanneauQuiSeMontre>)}
        {tousConvs.length > 0 && (
          <div className="px-3 pb-2 space-y-2">
            <input className={champRecherche} value={recherche} onChange={(e) => setRecherche(e.target.value)}
              placeholder="Rechercher une conversation..." />
            {/* « b1 » : les filtres de WhatsApp. Un client qui attend une
                réponse se retrouve d'un clic, quelle que soit sa place. */}
            <div className="flex flex-wrap gap-1.5" data-whatsapp="filtres">
              {filtres.map(([v, l]) => (
                <button key={v} onClick={() => setFiltre(v)} data-filtre={v}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border ${filtre === v ? "bg-[#d9fdd3] border-[#d9fdd3] text-[#0b5c4a]" : "bg-white border-slate-300 text-slate-600 hover:bg-slate-50"}`}>{l}</button>
              ))}
              {/* 📣 25/12/2026 : la campagne de masse avec image — l'administrateur PRINCIPAL seul, jamais en formation. */}
              {estAdminPrincipal(db, profile) && !regardeFormation && (
                <button onClick={() => setCampagneOuverte(true)} data-ouvrir-campagne
                  className="px-3 py-1 rounded-full text-xs font-semibold border border-slate-300 text-slate-700 bg-white hover:bg-slate-50">📣 Campagne</button>
              )}
              {nonLusTotal > 0 && (
                <button onClick={toutMarquerLu} data-tout-marquer-lu
                  className="px-3 py-1 rounded-full text-xs font-semibold border border-[#0b5c4a] text-[#0b5c4a] bg-white hover:bg-[#d9fdd3]"
                  title="Marque comme lus tous les messages non lus de vos conversations">✓ Tout marquer comme lu ({nonLusTotal})</button>
              )}
            </div>
          </div>
        )}
        <div className="flex-1 min-h-0 lg:overflow-y-auto" data-whatsapp="conversations">
          {/* ⚠ LA RÈGLE D'ARCHIVAGE EST CELLE DE TIMO (13/09/2026), par SON
              composant : au-delà des 20 plus récentes, une conversation LUE
              sans activité depuis 3 mois passe dans « 📁 Archivées », en tête
              comme dans WhatsApp. Aucun tri, aucun `slice` maison ici. */}
          {tousConvs.length > 0 && convs.length > 0 && (
            <HistoriqueArchive
              lignes={lues}
              toujoursVisibles={liste.nonLues}
              archivesEnHaut
              sansCadre
              // ⚠ 26/09/2026 (capture Timo : une conversation de 5 jours rangée
              // dans « anciennes », mois « — ») : on passait `it.conv` — qui ne
              // porte que { type, id } — au lieu de la conversation `it.wa`. La
              // date sortait VIDE pour toutes, chacune passait pour ancienne, et
              // tout ce qui dépassait les 20 premières partait aux archives.
              dateDe={(it) => derniereActivite(it.wa)}
              aujourdhui={today()}
              titreArchives="Archivées"
              rendre={(it) => <LigneWa key={it.cle} item={it} cleOuverte={cleOuverte} ouvrir={ouvrir} supprimer={supprimer} apercu={apercu} />}
              vide={videFiltre}
              // ⚠ « table-fixed » (capture Timo, 13/10/2026, la page sur
              // téléphone) : un tableau ordinaire prend la largeur de son plus
              // long contenu — l'aperçu « truncate » ne se coupait jamais, la
              // ligne courait sur 1 900 px et le téléphone rétrécissait toute
              // la page. Fixé, le tableau garde la largeur de la liste et
              // l'aperçu se coupe par « … ». Mesuré dans Chromium.
              classeTable="w-full table-fixed"
            />
          )}
          {tousConvs.length === 0 && (
            <div className="px-4 py-6 text-sm text-slate-400 text-center">
              Aucune conversation WhatsApp pour l'instant.
              <div className="mt-2 text-xs">Elles apparaissent ici dès qu'un client écrit au numéro BMI, ou répond à un message qui en est parti.</div>
            </div>
          )}
          {tousConvs.length > 0 && convs.length === 0 && (
            <div className="px-4 py-6 text-sm text-slate-400 text-center">Aucune conversation ne correspond à « {recherche} ».</div>
          )}
        </div>
      </div>

      {/* ── LA CONVERSATION ── (téléphone : en plein écran, par-dessus la liste) */}
      <div className={`flex-col min-h-0 bg-[#efeae2] ${ouverte ? "flex fixed inset-0 z-40 lg:relative lg:z-auto" : "hidden lg:flex"}`} data-whatsapp="fil">
        {!ouverte ? (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-500 text-sm p-6 text-center bg-[#f0f2f5]">
            <div className="text-4xl mb-2">📲</div>
            Sélectionnez une conversation dans la liste pour lire et répondre.
          </div>
        ) : (
          <>
            {/* « c1 » : c'est ICI que se lisent « Support » ou « Conversation de … »
                et la fenêtre de 24 h — la liste n'en garde que l'essentiel. */}
            <div className="px-3 py-2 bg-[#f0f2f5] border-b border-slate-200 flex items-center gap-3 flex-wrap">
              <button onClick={() => setCleOuverte(null)} className="lg:hidden text-[#008069] font-bold text-2xl leading-none px-1" aria-label="Retour">←</button>
              {/* 👤 Un clic sur le nom ouvre le PROFIL (09/10/2026, « a1 ») —
                  comme dans WhatsApp. Les gestes de l'administrateur y vivent. */}
              <button type="button" data-ouvrir-profil onClick={() => setProfilOuvert(true)} className="flex-1 min-w-0 flex items-center gap-3 text-left" title="Voir le profil du contact">
                <Avatar c={ouverte} />
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold text-slate-900 truncate"><NomConversation c={ouverte} /></span>
                  <span className="block text-xs text-slate-500 truncate">
                    {ouverte.proprietaire_nom
                      ? `Conversation de ${ouverte.proprietaire_nom}`
                      : "🛟 Support — personne ne l'a engagée, tout le personnel la voit"}
                  </span>
                </span>
              </button>
              {comptesAcces.length > 0 && (
                <BoutonEnvoi data-envoyer-acces onClick={() => envoyerSesAcces()} libelleEnvoi="⏳ Envoi des accès…"
                  title="Envoie son identifiant et son mot de passe en texte libre du numéro BMI (pendant les 24 h qui suivent un message du client)"
                  className="text-xs font-bold text-white bg-sky-700 hover:bg-sky-800 rounded-full px-3 py-1.5 whitespace-nowrap">
                  🔑 Envoyer ses accès
                </BoutonEnvoi>
              )}
              {assistantPeutReprendre && (
                <BoutonEnvoi data-rendre-assistant onClick={() => rendreAssistant()} libelleEnvoi="⏳ L'assistant reprend…"
                  title="L'assistant répond au dernier message du client, puis continue seul jusqu'à ce qu'une personne de BMI réécrive"
                  className="text-xs font-bold text-white bg-[#008069] hover:bg-[#006e5a] rounded-full px-3 py-1.5 whitespace-nowrap">
                  🤖 Rendre à l'assistant
                </BoutonEnvoi>
              )}
            </div>
            {profilOuvert && (
              <ProfilWa c={ouverte} fil={fil} comptes={comptesAvecCeNumero(db, profile, ouverte.tel)} profile={profile}
                onFermer={() => setProfilOuvert(false)}
                actions={peutReattribuer(profile) && (<>
                  <button data-nommer onClick={nommer} className="text-xs font-bold text-[#008069] whitespace-nowrap" title="Donner un nom à cette conversation, pour tout le personnel">✏️ Nommer</button>
                  {ouverte.proprietaire_id && (
                    <button onClick={rendreATous} className="text-xs font-bold text-slate-600 whitespace-nowrap" title="Tout le personnel pourra l'ouvrir et y répondre">🔓 Rendre à tous</button>
                  )}
                  <button onClick={reattribuer} className="text-xs font-bold text-[#008069] whitespace-nowrap">🔁 Confier</button>
                </>)}
                stop={stopDuNumero(db.messages, ouverte.tel)} reglerStop={reglerStop} peutRouvrir={profile.role === "admin"}
                enregistrer={peutEnregistrerContact(profile) ? enregistrerContact : null}
                enregistre={enregistre} />
            )}
            {/* ⏳ LA FENÊTRE DE 24 H SE VOIT, TOUJOURS. Sans ce bandeau, le
                vendeur tape un message qui ne partira jamais et ne comprend
                pas pourquoi — c'est la règle de Meta, pas la nôtre, mais
                c'est à nous de la DIRE. */}
            {/* 👨‍💼 LE CLIENT A DEMANDÉ UNE PERSONNE (25/09/2026) : l'assistant
                s'est tu, c'est à nous. Le bandeau part dès qu'on répond. */}
            {attenteConseiller(ouverte.fil) && (
              <div data-attente-conseiller="fil" className="px-4 py-2 text-xs bg-amber-50 border-b border-amber-200 text-amber-800">
                <b>👨‍💼 Ce client attend un conseiller {libelleAttente(attenteConseiller(ouverte.fil).depuis)}.</b> L'assistant s'est tu : répondez-lui ci-dessous. Ce bandeau disparaît dès qu'une personne a répondu.
              </div>
            )}
            <div className={`px-4 py-1.5 text-xs font-semibold text-center border-b ${ouverte.fenetre.ouverte ? "bg-emerald-50 border-emerald-100 text-emerald-800" : "bg-amber-50 border-amber-100 text-amber-800"}`}>
              {libelleFenetre(ouverte.fenetre)}
            </div>
            <div ref={boiteFil.ref} onScroll={boiteFil.onScroll} data-fil-boite="" className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-8 py-4 space-y-1.5">
              {fil.length === 0 && <div className="text-center text-slate-500 text-sm py-8">Aucun message pour l'instant.</div>}
              {/* 🤖 Une réponse de l'assistant (24/09/2026) se voit du côté
                  de BMI, mais PAS comme celle d'une personne : cadre clair,
                  étiquette « Assistant » — le personnel doit savoir ce que
                  le robot a dit au client. */}
              {fil.map((m) => {
                // Tout ce qui part de BMI est à DROITE (une personne, un
                // modèle, l'assistant) ; le client à GAUCHE ; une ligne
                // « système » au milieu.
                const sortant = !m.wa_entrant && !m.wa_systeme;
                const assistant = estLigneAssistant(m);
                return (
                  <BulleAppuiLong key={m.id} actif={!!String(m.texte || "").trim()} onAppui={() => menuBulle(m)} data-bulle-wa={m.id} data-assistant={estLigneAssistant(m) ? "oui" : undefined} className={`w-fit max-w-[85%] sm:max-w-[70%] rounded-lg px-2.5 py-1.5 text-sm shadow-sm [-webkit-touch-callout:none] [@media(pointer:coarse)]:select-none ${m.wa_systeme ? "mx-auto bg-[#fff5c4] text-slate-600 text-xs" : assistant ? "ml-auto bg-[#e7f8ec] border border-emerald-200 text-slate-900" : sortant ? "ml-auto bg-[#d9fdd3] text-slate-900" : "bg-white text-slate-900"}`}>
                    {assistant && <div className="text-xs font-bold mb-0.5 text-[#008069]">🤖 {NOM_ASSISTANT}{m.wa_assistant.ia ? " (IA)" : ""}{m.wa_assistant.relance ? " · relance" : ""}</div>}
                    {sortant && !assistant && m.de_id !== profile.id && m.de_nom && <div className="text-xs font-bold mb-0.5 text-[#008069]">{m.de_nom}</div>}
                    {m.wa_media && <MediaWa message={m} />}
                    {m.texte ? <div className="whitespace-pre-line break-words">{texteDuFil(m)}</div> : null}
                    <div className="text-[10px] mt-0.5 text-slate-500 text-right whitespace-nowrap">{dFR(m.date)} {String(m.ts || "").slice(11, 16)}{m.wa_envoi_id && <CochesEnvoi statut={m.wa_statut} surFonce={false} />}</div>
                    {m.wa_statut?.etat === "echec" && <div data-echec-envoi className="text-[11px] mt-1 font-semibold text-red-600 bg-white/90 rounded px-1">❌ Non reçu : {m.wa_statut.motif}</div>}
                    {copiee === m.id && <div data-bulle-copiee className="text-[11px] mt-0.5 font-semibold text-[#008069]">📋 Copié</div>}
                  </BulleAppuiLong>
                );
              })}
            </div>
            {!ouverte.fenetre.ouverte ? (
              // ⚠ DÉFAUT RÉPARÉ LE 20/09/2026 : cette phrase envoyait le
              // vendeur vers 📋 Tous les devis — or un client SANS devis n'y
              // est pas, et c'est justement lui qu'on n'arrive pas à
              // joindre (question de Timo). Depuis `prise_de_contact`, la
              // réponse est UN BOUTON au-dessus, dans le même écran : on la
              // donne ici. « L'écran ne décrit jamais autre chose que ce qui
              // est possible » (règle du 19/09).
              <div className="p-3 bg-[#f0f2f5] border-t border-slate-200 text-xs text-slate-600 space-y-2">
                <div>WhatsApp n'accepte plus de réponse libre : la fenêtre s'est fermée. Seul un message approuvé peut repartir — et dès que le client y répond, vous pourrez lui écrire librement pendant 24 h.</div>
                <button
                  onClick={() => { setContact({ nom: ouverte.nom || (ouverte.origineNom ? ouverte.nomAffiche : ""), tel: ouverte.tel || "", sujet: "" }); setCleOuverte(null); }}
                  className="px-4 py-1.5 rounded-full bg-[#008069] text-white font-bold text-xs hover:bg-[#006e5a]">
                  ✍️ Lui écrire quand même
                </button>
                <div>Pour relancer un DEVIS en attente, passez plutôt par 📋 Tous les devis.</div>
              </div>
            ) : (
              <div className="px-3 py-2 bg-[#f0f2f5] border-t border-slate-200 space-y-2">
                {fichier && (
                  <div data-fichier-choisi className="flex items-center gap-2 rounded-lg bg-white px-3 py-1.5 text-xs text-slate-700 shadow-sm">
                    <span className="font-bold truncate">📎 {fichier.nom}</span>
                    <span className="text-slate-500 whitespace-nowrap">{tailleLisible(fichier.taille)}</span>
                    <button onClick={() => setFichier(null)} title="Retirer le fichier" className="ml-auto font-bold text-slate-500 hover:text-red-600">✕</button>
                  </div>
                )}
                <div className="relative flex items-center gap-2">
                  <input ref={champFichier} type="file" className="hidden" data-champ-fichier onChange={choisirFichier}
                    accept="image/*,video/mp4,video/3gpp,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv" />
                  <button onClick={() => champFichier.current && champFichier.current.click()} disabled={envoi || prepare}
                    title="Joindre un fichier (photo, PDF, Word, Excel, vidéo, son — 3 Mo au plus)" data-joindre
                    className="w-10 h-10 shrink-0 rounded-full text-xl leading-none text-slate-600 hover:bg-slate-200 disabled:opacity-50">{prepare ? "…" : "📎"}</button>
                  <input className={`${inputCls} rounded-full bg-white border-transparent`} placeholder={fichier ? "Phrase facultative pour accompagner le fichier…" : "Votre réponse, envoyée du numéro BMI..."} value={texte} onChange={(e) => setTexte(e.target.value)} onKeyDown={(e) => e.key === "Enter" && envoyer()} />
                  {texte.trim() || fichier || envoi ? (
                    <button onClick={() => envoyer()} disabled={envoi || prepare} title="Envoyer" aria-label="Envoyer" data-envoyer
                      className="w-10 h-10 shrink-0 rounded-full bg-[#008069] text-white font-bold text-lg leading-none hover:bg-[#006e5a] disabled:opacity-50">{envoi ? "⏳" : "➤"}</button>
                  ) : (
                    <BoutonMicro desactive={prepare} onEnvoyer={(f) => envoyer(f)} onRefus={(motif) => uAlert(motif)} />
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ---- LE DÉBUT DU DERNIER MESSAGE, SOUS LE NOM (09/10/2026) ----
// ⚠ C'est le texte RANGÉ (`m.texte`) qui s'affiche, jamais celui que l'écran
// recompose : une ligne d'accès garde ses trous masqués, un reçu privé sa
// phrase neutre. La liste se lit par-dessus l'épaule ; le détail reste au fil.
export function apercuDernier(c) {
  const m = (c?.fil || [])[(c?.fil || []).length - 1];
  if (!m) return null;
  const media = m.wa_media ? (m.wa_media.envoye ? `📎 ${m.wa_media.nom || libelleMedia(m.wa_media)}` : libelleMedia(m.wa_media)) : "";
  const texte = String(m.texte || "").split("\n").find((l) => l.trim()) || "";
  return {
    sortant: !m.wa_entrant && !m.wa_systeme,
    assistant: estLigneAssistant(m),
    systeme: !!m.wa_systeme,
    texte: [media, texte].filter(Boolean).join(" "),
    envoi: m.wa_envoi_id ? m.wa_statut : null,
  };
}
const apercu = apercuDernier;

// L'heure du dernier message, comme WhatsApp : l'heure aujourd'hui, « Hier »,
// sinon la date.
export function heureListe(ts, aujourdhui = today()) {
  const t = String(ts || "");
  if (!t) return "";
  const jour = t.split("T")[0];
  if (jour === aujourdhui) return t.slice(11, 16);
  const [a, mo, j] = aujourdhui.split("-").map(Number);
  const hier = new Date(Date.UTC(a, mo - 1, j - 1)).toISOString().split("T")[0];
  return jour === hier ? "Hier" : dFR(jour);
}

// Le rond du contact : ses initiales (WhatsApp ne nous donne pas sa photo).
export const initiales = (c) => {
  const nom = String(c?.nomAffiche || c?.nom || "");
  if (!nom || nom === String(c?.tel || "")) return "";
  const [m1, m2] = nom.split(/\s+/).filter((x) => /\p{L}/u.test(x));
  return [m1, m2].filter(Boolean).map((x) => x.match(/\p{L}/u)[0].toUpperCase()).join("");
};
function Avatar({ c }) {
  const ini = initiales(c);
  return (
    <span className={`w-11 h-11 shrink-0 rounded-full flex items-center justify-center font-bold ${c.verrouillee ? "bg-slate-200 text-slate-400" : "bg-[#dfe5e7] text-[#54656f]"}`}>
      {c.verrouillee ? "🔒" : ini || "👤"}
    </span>
  );
}

// Une ligne de la liste — écrite UNE fois, comme LigneConversation de 💬 Messages.
// ⚠ C'est une LIGNE DE TABLEAU : le composant commun d'archivage dessine un
// <table>. UNE seule ligne pour la liste et les archives.
// Une bulle du fil qui répond à l'appui long (½ s, LE hook commun) : un clic
// reste un clic (le lecteur d'une note vocale, un lien), un doigt qui bouge
// fait défiler.
function BulleAppuiLong({ actif, onAppui, children, ...props }) {
  const appui = useAppuiLong(onAppui, { actif });
  return <div {...props} {...appui}>{children}</div>;
}

function LigneWa({ item, cleOuverte, ouvrir, supprimer = null, apercu }) {
  const c = item.wa;
  // 🗑 L'appui long n'existe QUE pour l'administrateur principal (`supprimer`
  // n'est passé qu'à lui) ; chez les autres, la ligne se comporte comme avant.
  const appuiLong = useAppuiLong(() => supprimer && supprimer(c), { actif: !!supprimer });
  // ⚠⚠ « ON PEUT VOIR LA DISCUSSION MAIS GRISÉ… PAS JUSTE LA FAIRE
  // DISPARAÎTRE » (Timo, 21/09/2026). La ligne reste à sa place, en gris,
  // avec un cadenas et le nom de la personne à qui elle est confiée : on
  // sait qu'elle existe et à qui la demander. Le clic ne l'ouvre pas — il
  // EXPLIQUE (`ouvrir` refuse et nomme). Un bouton mort n'apprend rien.
  // ⚠ Elle ne porte NI aperçu, NI pastille de non-lus : il n'y a rien à
  // montrer, et la règle ne lui a donné aucun message.
  const verrou = !!c.verrouillee;
  // 👨‍💼 Une ligne grisée n'a pas de fil : rien à attendre de ce côté.
  const attente = verrou ? null : attenteConseiller(c.fil);
  const ap = verrou ? null : apercu(c);
  const derniere = verrou ? c.derniere : ((c.fil || [])[(c.fil || []).length - 1]?.ts || c.derniere);
  const nonLu = !verrou && item.nb > 0;
  // « d2 » : le numéro passe SOUS le nom, en petit — il ne disparaît jamais.
  return (
    <tr><td className="p-0">
    <button onClick={() => ouvrir(c)} data-wa-verrou={verrou ? "1" : "0"} {...appuiLong}
      title={supprimer ? "Appui long : supprimer cette conversation (corbeille 30 jours)" : undefined}
      className={`w-full text-left pl-3 pr-4 py-2.5 flex items-center gap-3 ${supprimer ? "select-none" : ""} ${verrou ? "bg-slate-50 text-slate-400 cursor-not-allowed" : "hover:bg-[#f5f6f6]"} ${!verrou && cleOuverte === c.cle ? "bg-[#f0f2f5]" : ""}`}>
      <Avatar c={c} />
      <span className="flex-1 min-w-0 border-b border-slate-100 pb-2.5 -mb-2.5">
        <span className="flex items-baseline gap-2">
          <span className={`flex-1 min-w-0 truncate ${verrou ? "font-semibold text-slate-500" : "font-semibold text-slate-900"}`}><NomConversation c={c} sansNumero /></span>
          <span className={`text-[11px] whitespace-nowrap ${nonLu ? "text-[#1fa855] font-bold" : "text-slate-500"}`}>{heureListe(derniere)}</span>
        </span>
        {c.tel && (c.nomAffiche || c.nom || c.tel) !== c.tel && (
          <span data-numero-conversation className="block text-[11px] text-slate-500 truncate">{c.tel}</span>
        )}
        <span className="flex items-center gap-2">
          <span className={`flex-1 min-w-0 truncate text-[13px] ${nonLu ? "text-slate-800 font-medium" : "text-slate-500"}`}>
            {verrou
              ? `Confiée à ${c.proprietaire_nom || "quelqu'un d'autre"} — vous ne pouvez pas l'ouvrir`
              : ap ? (<>{ap.sortant && ap.envoi && <CochesEnvoi statut={ap.envoi} surFonce={false} />}{ap.assistant ? "🤖 " : ""}<span className={ap.systeme ? "italic" : ""}>{ap.texte}</span></>) : ""}
          </span>
          {nonLu && <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#25d366] text-white text-[11px] font-bold flex items-center justify-center">{item.nb}</span>}
        </span>
        {attente && <span data-attente-conseiller="1" className="block text-xs font-bold text-amber-700">👨‍💼 Attend un conseiller {libelleAttente(attente.depuis)}</span>}
      </span>
    </button>
    </td></tr>
  );
}

// ---- 👤 LE NOM D'UNE CONVERSATION (06/10/2026) ----
// ⚠ Le nom WhatsApp est choisi par le CLIENT : il se lit MARQUÉ, jamais comme
// un client vérifié (un compte BMI ou un nom donné par l'administrateur).
// ⚠ LE NUMÉRO NE DISPARAÎT JAMAIS (Timo, 06/10/2026) — « d2 » (09/10/2026) :
// dans la LISTE il passe SOUS le nom, en petit (LigneWa) ; dans l'en-tête du
// fil il suit le nom sur la même ligne.
// ---- 👤 LE PROFIL D'UN CONTACT (09/10/2026, « a1 ») ----
// Une fiche courte, par-dessus le fil : qui c'est, depuis quand il écrit, à
// qui la conversation est confiée — et les gestes de l'administrateur.
// ⚠ Rien de secret : ce sont les données que l'écran montrait déjà.
const ORIGINE_NOM = {
  donne: "nom donné par l'administrateur",
  compte: "nom du compte BMI",
  google: "nom des contacts Google de BMI",
  whatsapp: "nom que le client s'est donné dans son WhatsApp",
};
function ProfilWa({ c, fil, comptes = [], onFermer, actions, enregistrer, enregistre, stop = null, reglerStop = null, peutRouvrir = false }) {
  const entrants = fil.filter((m) => m.wa_entrant);
  const premier = entrants[0];
  const dernier = fil[fil.length - 1];
  const quand = (m) => (m ? `${dFR(m.date || String(m.ts || "").split("T")[0])} ${String(m.ts || "").slice(11, 16)}` : "—");
  const libelleRole = (u) => (u.role === "client" ? "client" : libelleRoleEmploye(u));
  const g = c.contactGoogle;
  const ligne = (titre, valeur) => (
    <div className="py-2 border-b border-slate-100">
      <div className="text-[11px] uppercase tracking-wide text-slate-400">{titre}</div>
      <div className="text-sm text-slate-800 break-words">{valeur}</div>
    </div>
  );
  return (
    <div data-profil-contact className="absolute inset-0 z-10 flex flex-col bg-[#f0f2f5]">
      <div className="px-3 py-3 bg-white border-b border-slate-200 flex items-center gap-3">
        <button onClick={onFermer} className="text-[#008069] font-bold text-2xl leading-none px-1" aria-label="Fermer le profil">←</button>
        <div className="font-semibold text-slate-800">Infos du contact</div>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto">
        <div className="bg-white px-4 py-5 flex flex-col items-center text-center">
          <span className="w-20 h-20 rounded-full flex items-center justify-center text-2xl font-bold bg-[#dfe5e7] text-[#54656f]">{initiales(c) || "👤"}</span>
          <div className="mt-2 text-lg font-semibold text-slate-900">{c.nomAffiche || c.tel}</div>
          {c.origineNom && <div className="text-xs text-slate-500">{ORIGINE_NOM[c.origineNom]}</div>}
          <div data-numero-profil className="mt-1 text-sm text-slate-600">{c.tel}</div>
          {actions && <div className="mt-3 flex flex-wrap gap-4 justify-center">{actions}</div>}
        </div>
        <div className="mt-2 bg-white px-4">
          {c.profil && ligne("Nom WhatsApp (choisi par le client)", c.profil)}
          {ligne("Compte BMI", comptes.length
            ? comptes.map((u) => `${u.nom}${u.prenom ? ` ${u.prenom}` : ""} — ${libelleRole(u)}${u.boutique ? ` · ${u.boutique}` : ""}`).join(" / ")
            : "Aucun compte BMI avec ce numéro")}
          {ligne("Conversation", c.proprietaire_nom ? `Confiée à ${c.proprietaire_nom}` : "🛟 Support — tout le personnel la voit")}
          {ligne("Écrit depuis", premier ? quand(premier) : "Il ne nous a pas encore écrit")}
          {ligne("Dernier message", quand(dernier))}
          {ligne("Messages", `${fil.length} dans la conversation (${entrants.length} du client)`)}
          {ligne("Fenêtre de 24 h", libelleFenetre(c.fenetre))}
        </div>
        {reglerStop && (
          <div data-stop-commercial={stopActif(stop) ? "actif" : "non"} className="mt-2 bg-white px-4 py-3">
            <div className="text-[11px] uppercase tracking-wide text-slate-400">Messages commerciaux</div>
            {stopActif(stop) ? (<>
              <div className="text-sm text-rose-700 mt-1 font-semibold">{phraseStop(stop)}.</div>
              <div className="text-xs text-slate-500 mt-1">Fidélité, relances, demande d'avis ne partent plus vers ce numéro. Ses devis, ses reçus et ses rappels de paiement continuent.</div>
              {peutRouvrir && (
                <button data-rouvrir-commercial onClick={reglerStop} className="mt-2 px-4 py-2 rounded-full text-sm font-bold text-slate-700 border border-slate-300">🔔 Rouvrir les messages commerciaux</button>
              )}
            </>) : (<>
              <div className="text-sm text-slate-600 mt-1">Ce client reçoit nos messages commerciaux (fidélité, relances, demande d'avis).</div>
              <button data-stop-bouton onClick={reglerStop} className="mt-2 px-4 py-2 rounded-full text-sm font-bold text-rose-700 border border-rose-300">🔕 Ne plus lui en envoyer (il a dit STOP)</button>
            </>)}
          </div>
        )}
        <div className="mt-2 bg-white px-4 py-3 mb-4">
          <div className="text-[11px] uppercase tracking-wide text-slate-400">Contacts Google de BMI ({COMPTE_CONTACTS_BMI})</div>
          {g ? (
            <div data-contact-google="enregistre" className="text-sm text-emerald-700 mt-1">
              📇 {g.auto ? "Trouvé tout seul" : g.deja ? "Déjà présent" : "Enregistré"} sous le nom « {g.nom} »{g.le ? ` — ${dFR(String(g.le).split("T")[0])}` : ""}{!g.auto && g.par ? ` par ${g.par}` : ""}.
            </div>
          ) : (
            <div className="text-sm text-slate-600 mt-1">Pas encore enregistré dans les contacts de BMI.</div>
          )}
          {enregistrer && !g && (
            <button data-enregistrer-contact onClick={enregistrer} disabled={enregistre}
              className="mt-2 px-4 py-2 rounded-full text-sm font-bold text-white bg-[#008069] disabled:opacity-60">
              {enregistre ? "Enregistrement…" : "📇 Enregistrer dans les contacts BMI"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function NomConversation({ c, sansNumero = false }) {
  const tel = String(c?.tel || "");
  const nom = c?.nomAffiche || c?.nom || tel;
  return (<>{nom}{c?.origineNom === "whatsapp" && (
    <span data-nom-whatsapp className="ml-1 text-[10px] font-normal text-slate-500 whitespace-nowrap">(nom WhatsApp)</span>
  )}{!sansNumero && tel && nom !== tel && (
    <span data-numero-conversation className="ml-1 text-xs font-normal text-slate-500 whitespace-nowrap">· {tel}</span>
  )}</>);
}

// ---- 📷 CE QUE LE CLIENT A ENVOYÉ QUI N'EST PAS DU TEXTE (20/09/2026) ----
// ⚠ LE FICHIER NE VIENT PAS DE WHATSAPP DIRECTEMENT : son lien exige la clé
// YCloud, qui n'existe que côté serveur. On passe donc par notre fonction
// `api/whatsapp-media.js`, qui revérifie que CETTE personne a le droit de
// voir CETTE conversation avant d'aller chercher le fichier. Le navigateur
// ne voit jamais la clé, et rien n'est stocké chez nous.
// ⚠ UNE PHOTO S'AFFICHE TOUTE SEULE (c'est ce qui a été demandé) ; une
// vidéo, un son ou un document attendent un clic — on ne fait pas payer
// dix mégaoctets de forfait à quelqu'un qui ouvre une conversation.
// 🎤 « a2 » (20/10/2026) : une note vocale se charge AUSSI toute seule, comme
// sur WhatsApp — elle pèse quelques dizaines de Ko.
const MEDIA_AUTO = ["image", "sticker", "audio", "voice"];
const estSon = (media) => media.type === "audio" || media.type === "voice";
export const PHRASE_VOCAL_AILLEURS = "À réécouter sur l'appareil qui l'a envoyée, ou sur le téléphone BMI.";
// 🎤 Gardée 30 jours pour toute l'équipe (21/10/2026) ; au-delà, cette phrase.
export const PHRASE_VOCAL_EFFACE = "Effacée 30 jours après son envoi : à réécouter sur l'appareil qui l'a envoyée, ou sur le téléphone BMI.";

export function MediaWa({ message }) {
  const media = message.wa_media || {};
  const [url, setUrl] = useState("");
  const [charge, setCharge] = useState(false);
  const [motif, setMotif] = useState("");
  // 🎤 « a » (20/10/2026) : YCloud ne rend pas une note que BMI a déposée ;
  // elle se réécoute par la copie gardée sur l'appareil qui l'a enregistrée.
  const sonEnvoye = !!(media.envoye && estSon(media));
  const copie = useCopieVocale(message.id, sonEnvoye);
  // 🎤 RANGÉE 30 JOURS POUR TOUTE L'ÉQUIPE (21/10/2026) : sans copie sur cet
  // appareil, la note se charge depuis l'espace privé de Supabase (le serveur
  // revérifie le mur). Passé 30 jours, on ne demande plus rien.
  const stockeVivant = sonEnvoye && !!lireCheminVocal(media.stocke)
    && !vocalExpire(lireCheminVocal(media.stocke).jour, today());
  const depuisLEspace = stockeVivant && copie === null;

  const charger = async () => {
    setCharge(true);
    setMotif("");
    const r = await chargerMediaWa(message.id);
    if (r.url) setUrl(r.url); else { setMotif(r.motif || "Fichier indisponible."); setCharge(false); }
  };
  const ouvrir = () => { if (!charge) charger(); };

  useEffect(() => {
    if (MEDIA_AUTO.includes(media.type) && !media.envoye) ouvrir();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message.id]);
  useEffect(() => {
    if (depuisLEspace && !url && !charge && !motif) charger();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [message.id, depuisLEspace]);

  // ⚠ On rend la mémoire du navigateur quand la conversation se ferme :
  // sans ça, chaque photo ouverte resterait accrochée jusqu'au F5.
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  const nom = libelleMedia(media);

  // 📎 UN FICHIER QUE BMI A ENVOYÉ (03/10/2026) : la ligne ne garde que son
  // nom — le fichier n'est pas chez nous, sa copie reste sur le téléphone
  // BMI. On ne va donc rien chercher : on dit ce qui est parti.
  if (sonEnvoye) {
    // 🎤 « a » (20/10/2026) : la note se réécoute sur l'appareil qui l'a
    // enregistrée (la mémoire de la page, puis la copie du navigateur,
    // 30 jours). Ailleurs, il ne reste que sa ligne : le son est sur le
    // téléphone BMI. On ne demande RIEN à WhatsApp (il ne le rend pas).
    if (copie) return <LecteurVocal url={copie} duree={media.duree} sortant />;
    if (copie === "") return <div data-vocal-chargement className="text-xs italic opacity-80 py-2">{nom} — chargement…</div>;
    if (depuisLEspace) {
      if (url) return <div data-vocal-equipe><LecteurVocal url={url} duree={media.duree} sortant /></div>;
      if (motif) {
        return (
          <div data-media-echec className="text-xs italic opacity-80">
            {nom} — {motif}{" "}
            <button type="button" data-media-reessayer onClick={charger} className="not-italic font-bold underline">↻ Réessayer</button>
          </div>
        );
      }
      return <div data-vocal-chargement className="text-xs italic opacity-80 py-2">{nom} — chargement…</div>;
    }
    return (
      <div data-media-envoye className="text-xs font-bold">
        {media.type === "voice" ? "🎤 Message vocal" : `🎵 ${media.nom || nom}`}{media.duree ? ` · ${dureeVocale(media.duree)}` : ""} <span className="font-normal opacity-80">— envoyé</span>
        <div data-vocal-ailleurs className="font-normal italic opacity-80">{media.stocke ? PHRASE_VOCAL_EFFACE : PHRASE_VOCAL_AILLEURS}</div>
      </div>
    );
  }
  if (media.envoye) {
    return <div data-media-envoye className="text-xs font-bold">📎 {media.nom || nom}{media.taille ? ` · ${tailleLisible(media.taille)}` : ""} <span className="font-normal opacity-80">— envoyé</span></div>;
  }

  if (motif) {
    // ⚠ ON DIT POURQUOI. WhatsApp efface ses fichiers au bout de 30 jours :
    // un cadre vide laisserait croire à une panne de l'application.
    // ↻ Et on peut RÉESSAYER sans recharger la page (20/10/2026 : une
    // session renouvelée entre-temps, un réseau revenu).
    return (
      <div data-media-echec className="text-xs italic opacity-80">
        {nom} — {motif}{" "}
        <button type="button" data-media-reessayer onClick={charger} className="not-italic font-bold underline">↻ Réessayer</button>
      </div>
    );
  }
  if (!url && estSon(media)) {
    return <div data-vocal-chargement className="text-xs italic opacity-80 py-2">{nom} — chargement…</div>;
  }
  if (!url) {
    return (
      <button onClick={ouvrir} disabled={charge} className="text-xs font-bold underline disabled:opacity-60">
        {charge ? `${nom} — ouverture…` : `${nom} — ouvrir`}
      </button>
    );
  }
  if (media.type === "image" || media.type === "sticker") {
    return <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={nom} className="rounded-lg max-w-full" style={{ maxHeight: 260 }} /></a>;
  }
  if (media.type === "video") return <video src={url} controls className="rounded-lg max-w-full" style={{ maxHeight: 260 }} />;
  if (estSon(media)) return <LecteurVocal url={url} sortant={!message.wa_entrant} />;
  return <a href={url} download={media.nom || "document"} className="text-xs font-bold underline">{nom} — enregistrer</a>;
}
