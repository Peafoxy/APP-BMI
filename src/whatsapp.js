// ============================================================
// src/whatsapp.js — LE SEUL CHEMIN D'UN MESSAGE WHATSAPP
//
// Timo, 19/09/2026 : « lance l'étape 1 » — le message part du numéro BMI
// sans que personne n'ouvre WhatsApp, et la trace reste sur le devis.
//
// ⚠⚠ UN SEUL CHEMIN, comme `src/push.js` pour les notifications. Aucun
// écran n'appelle `whatsappEnLigne` ; ils appellent TOUS `envoyerModele`
// ci-dessous, et le banc l'impose. Sans cette règle, un écran oublierait le
// mur de la formation, ou le repli — et personne ne le verrait avant qu'un
// client de formation reçoive un vrai message.
//
// ⚠⚠ RIEN N'EST JAMAIS PERDU EN SILENCE. Tout refus, toute panne, tout
// numéro illisible RAMÈNE le bouton WhatsApp d'aujourd'hui, avec son texte
// complet. C'est la règle du 08/09/2026 (« si le navigateur bloque
// l'ouverture, on le DIT »), poussée d'un cran : ici c'est l'envoi
// automatique qui peut manquer, et le vendeur doit pouvoir finir à la main.
//
// ⚠ PAS DE FILE D'ATTENTE, et c'est VOULU — contrairement aux notifications.
// Une notification qui arrive avec deux heures de retard reste juste. Une
// relance de devis partie trois jours plus tard, alors que le client est
// déjà passé payer, est une faute. Hors ligne, on ouvre WhatsApp tout de
// suite : la personne voit, décide, envoie.
// ============================================================
import { ouvrirWhatsAppApresAnnonce, nouveauMessage, SYSTEME, uid, poserCompteOuvreur } from "./lib/core";
import { maintenantISO, maintenantMs as horlogeMs } from "./lib/horloge";
import { idsAdmins } from "./lib/espace";
import { versEcran } from "./lib/cibleNotification";
// 🚫 Personne n'écrit de son propre numéro, sauf l'administrateur (07/11/2026).
import { estPanneServeur, peutEcrireDeSonNumero, entreeFile, ajouterAFile, trierFile, texteAlerteAdmins, texteEmployeGarde, texteEmployeAdmins } from "./lib/numeroPersonnel";
import { MODELES_EN_SERVICE, MODELES_FILE_SEULE, PREFIXE_LIGNE_ENVOI, critiqueEnvoiAuto, motifEchecWhatsApp, envoiIdentifiants, MODELES_IDENTIFIANTS, texteEspaceMasque, ligneEnvoiModele, motifAttendu, messageRepli, lignePrivee, lignePriveeEnvoi, ligneMasquee, recuPdfDepuis, lignePdfNonParti } from "./lib/whatsappModeles";
import { CANAL_WA, cleConversation, messagesAvecEntete, idEntete } from "./lib/whatsappConversations";
import { texteIdentifiantsClient, texteIdentifiantsEmploye } from "./lib/comptesClients";
// ✓✓ Les coches (26/09/2026) : le numéro de suivi se range sur la ligne.
import { champsEnvoi } from "./lib/suiviEnvoi";
import { champRelaisTexte } from "./lib/relaisRecuPdf";
import { MOTIFS_CONTACT_GOOGLE } from "./lib/contactGoogle";
import { motifReseau } from "./lib/motifReseau";
import { critiqueStop } from "./lib/stopCommercial";
// 🔁 Le même message ne part pas deux fois (18/10/2026, « les deux, lance »).
import { creerRegistre, cleEnvoi, critiqueDoublon, marquerEnCours, marquerParti, oublierEnvoi, nettoyerRegistre } from "./lib/antiDoublonEnvoi";

const enLigne = () => typeof navigator === "undefined" || navigator.onLine !== false;

// Le registre des envois de CET appareil (il meurt avec la page, et c'est
// assez : un double appui se joue en une seconde, pas en un jour).
const registreEnvois = creerRegistre();

// ---------------------------------------------------------------
// 🚫 LE COMPTE CONNECTÉ, ET LES MESSAGES GARDÉS (07/11/2026)
// ---------------------------------------------------------------
// App.jsx pose le compte connecté et son `save` à chaque rendu
// (`poserContexteEnvoi`), comme le registre des noms des documents : la règle
// « personne n'écrit de son propre numéro, sauf l'administrateur »
// (lib/numeroPersonnel.js) le lit ici, et nulle part ailleurs. Sans contexte
// (un banc), rien ne change.
const contexte = { profile: null, save: null, choisir: null };
export const poserContexteEnvoi = ({ profile, save, prevenir, choisir }) => {
  contexte.profile = profile || null;
  contexte.choisir = typeof choisir === "function" ? choisir : null;
  contexte.save = typeof save === "function" ? save : null;
  poserCompteOuvreur(profile || null, prevenir);
};

// La question posée à l'administrateur quand le réseau manque.
export const CHOIX_SANS_RESEAU = {
  question: "📶 Pas de connexion : le message ne peut pas partir du numéro BMI maintenant.\n\nQue voulez-vous faire ?",
  ouvrir: "📱 Ouvrir WhatsApp sur cet appareil (mon numéro)",
  garder: "⏳ Le garder : il partira du numéro BMI au retour du réseau",
};

// La file vit dans le navigateur, par COMPTE : un téléphone partagé ne fait
// pas repartir les messages de quelqu'un d'autre.
const cleFile = (id) => `bmi_file_wa:${id}`;
const lireFile = (id) => {
  try { const v = JSON.parse(localStorage.getItem(cleFile(id)) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; }
};
const ecrireFile = (id, liste) => {
  try {
    if (liste.length) localStorage.setItem(cleFile(id), JSON.stringify(liste));
    else localStorage.removeItem(cleFile(id));
  } catch { /* navigation privée : on prévient les administrateurs à la place */ }
};
export const nombreEnvoisGardes = (id) => (id ? lireFile(id).length : 0);

// Une annonce d'écran sans sa phrase « WhatsApp s'ouvre » (elle serait fausse).
const annonceSansOuverture = (annonce) => String(annonce || "")
  .split(/\n\s*\n/).filter((p) => !/WhatsApp s'ouvre|Appuyez sur OK/i.test(p)).join("\n\n").trim();

// Ce que dit la ligne du fil, sans son « 📲 Envoyé du numéro BMI — ».
const ceQueDitLeMessage = (modele, variables, ref) => {
  if (lignePriveeEnvoi(modele, ref || {})) return ligneMasquee(modele);
  return String(ligneEnvoiModele(modele, variables) || "").replace(PREFIXE_LIGNE_ENVOI, "").trim();
};

// « a » : un message aux ADMINISTRATEURS (liste A : il notifie). Écrit par
// le `save` de l'application — il part avec le reste, réseau ou pas.
function prevenirLesAdmins({ tel, modele, variables, ligne, motif, expire = false, par }) {
  const save = contexte.save;
  if (typeof save !== "function") return false;
  const auteur = contexte.profile || SYSTEME;
  save((e) => {
    const ids = idsAdmins(e, false).filter((id) => id !== auteur.id);
    if (!ids.length) return e;
    const texte = texteAlerteAdmins({ quoi: ceQueDitLeMessage(modele, variables, ligne?.ref), client: ligne?.nom || "", tel, par: par || auteur.nom, motif, expire });
    const vers = versEcran(ligne?.ecran || "whatsapp", ligne?.boutique || "", ligne?.cible || "");
    return { ...e, messages: [...ids.map((id) => nouveauMessage(auteur, { a_id: id, texte, ...(vers ? { vers } : {}) })), ...(e.messages || [])] };
  });
  return true;
}

// Garder (pas de réseau) ou prévenir les administrateurs (tout le reste).
async function garderOuSignaler({ tel, modele, variables, motif, reessayable, ligne, prevenir, annonceRepli, fichier }) {
  const p = contexte.profile;
  const annonce = annonceSansOuverture(annonceRepli);
  if (reessayable && !fichier && p?.id && MODELES_EN_SERVICE.includes(modele)) {
    const entree = entreeFile({ id: uid(), tel, modele, variables, nom: ligne?.nom, ref: { ...(ligne?.ref || {}), ...(ligne?.ecran ? { _ecran: ligne.ecran, _boutique: ligne.boutique || "", _cible: ligne.cible || "" } : {}) }, motif, le: maintenantISO(), par: p.nom });
    ecrireFile(p.id, ajouterAFile(lireFile(p.id), entree));
    if (typeof prevenir === "function") await prevenir(texteEmployeGarde(annonce));
    return { garde: true, annonce: typeof prevenir === "function" };
  }
  prevenirLesAdmins({ tel, modele, variables, ligne, motif, par: p?.nom });
  if (typeof prevenir === "function") await prevenir(texteEmployeAdmins(motif, annonce));
  return { admins: true, annonce: typeof prevenir === "function" };
}

// Pour un écran qui a fait ses essais lui-même (`sansRepli` : le reçu, le
// bon) et veut, pour un employé, garder le message ou prévenir les
// administrateurs au lieu d'ouvrir WhatsApp. Rend { garde } ou { admins }.
// `reessayable` : pas de réseau / session tombée. Sans `prevenir`, rien n'est dit.
export async function signalerEnvoiImpossible({ tel, envoi, motif, reessayable, ligne, prevenir }) {
  if (!envoi?.modele) return {};
  return garderOuSignaler({ tel, modele: envoi.modele, variables: envoi.variables, motif, reessayable: !!reessayable || !enLigne(), ligne, prevenir });
}

// « b » : la file repart du numéro BMI. App.jsx l'appelle au retour du
// réseau, à l'ouverture et chaque minute. Une à la fois (`enCours`).
let relanceEnCours = false;
export async function relancerEnvoisGardes() {
  const p = contexte.profile;
  // 22/12/2026 : l'administrateur a, lui aussi, sa file (il la choisit quand le
  // réseau manque, voir `repli`).
  if (relanceEnCours || !p?.id || !enLigne()) return 0;
  const file = lireFile(p.id);
  if (!file.length) return 0;
  relanceEnCours = true;
  let partis = 0;
  try {
    const { expirees, aRelancer } = trierFile(file, horlogeMs());
    const reste = [];
    for (const e of expirees) {
      const ligne = { nom: e.nom, ref: e.ref, ecran: e.ref?._ecran, boutique: e.ref?._boutique, cible: e.ref?._cible };
      prevenirLesAdmins({ tel: e.tel, modele: e.modele, variables: e.variables, ligne, motif: e.motif, expire: true, par: e.par });
    }
    for (const e of aRelancer) {
      if (!enLigne()) { reste.push(e); continue; }
      let rep;
      try {
        const { whatsappEnLigne } = await import("./supabaseClient");
        rep = await whatsappEnLigne({ tel: e.tel, modele: e.modele, variables: e.variables });
      } catch (err) { rep = { error: err?.message, reseau: true }; }
      const ligne = { nom: e.nom, ref: e.ref, ecran: e.ref?._ecran, boutique: e.ref?._boutique, cible: e.ref?._cible };
      if (rep && !rep.error) {
        partis += 1;
        const ref = Object.fromEntries(Object.entries(e.ref || {}).filter(([k]) => !k.startsWith("_")));
        if (typeof contexte.save === "function") {
          contexte.save((etat) => ({ ...etat, messages: messagesAvecLigneEnvoi(etat.messages, { profile: p, tel: e.tel, nom: e.nom, modele: e.modele, variables: e.variables, ref, envoi: { auto: true, id: rep.id || "", wamid: rep.wamid || "" } }) }));
        }
      } else if (!rep || rep.reseau || rep.statut === 401 || rep.error === "Hors ligne." || estPanneServeur(rep)) {
        reste.push(e);
      } else {
        prevenirLesAdmins({ tel: e.tel, modele: e.modele, variables: e.variables, ligne, motif: motifEchecWhatsApp({ statut: rep.statut, erreur: rep.error, code: rep.code_whatsapp }), par: e.par });
      }
    }
    // Ce qui a pu entrer dans la file PENDANT la relance est gardé.
    const pendant = lireFile(p.id).filter((x) => !file.some((y) => y.id === x.id));
    ecrireFile(p.id, [...reste, ...pendant]);
  } finally {
    relanceEnCours = false;
  }
  return partis;
}

// Rend { auto, parti, motif, id } :
//   auto  — vrai si le message est parti tout seul, du numéro BMI ;
//   parti — vrai si le client a reçu quelque chose, d'une façon ou d'une
//           autre (c'est LUI que l'écran regarde avant d'écrire sa trace) ;
//   motif — pourquoi l'envoi automatique n'a pas eu lieu, en français.
//
// `texteRepli` est le message d'aujourd'hui, mot pour mot : on ne le
// remplace pas, on le garde sous la main.
// ⚠ `sansRepli` (23/09/2026, le reçu automatique de 💰 Ventes) : quand le
// numéro BMI ne peut pas envoyer, on NE fait PAS ouvrir WhatsApp — un vendeur
// qui encaisse dix ventes ne doit pas le voir s'ouvrir dix fois. On rend le
// motif, l'écran le dit discrètement, et le bouton du reçu reste là.
// ⚠ `prevenir` (29/09/2026, capture Timo : « pourquoi elle vient après que
// le message soit déjà passé ? ») : le motif du repli se dit AVANT d'ouvrir
// WhatsApp, jamais après. L'écran passe sa fenêtre (`uAlert`) ; elle est
// ATTENDUE, puis WhatsApp s'ouvre. Un motif attendu (formation, premier
// contact) ne dérange personne. `annonce` dit à l'écran que c'est déjà dit.
// `annonceRepli` : ce que l'écran veut dire AVANT l'ouverture même quand le
// motif est attendu (formation, premier contact) — sinon rien n'est dit.
// 📎 `fichier` (17/10/2026) : le PDF d'un modèle à en-tête document
// (`devis_pdf`) — { nom, mime, donnees } en base64. Sans lui, ce modèle est
// refusé ici même, avant tout appel (critiqueEnvoiAuto).
export async function envoyerModele({ tel, modele, variables, espaceFormation, premierContact, texteRepli, demanderConfirmation, sansRepli = false, prevenir, annonceRepli, fichier = null, ligne = null, mediaId = "" }) {
  // `reseau` : la connexion est tombée AVANT la réponse du serveur — on ne
  // sait pas si le message est parti (18/10/2026). L'écran peut le dire.
  // 📶 `reessayable` : pas de réseau, ou session tombée — le message peut
  // repartir plus tard, tel quel (07/11/2026).
  const repliInterne = async (motif, reseau = false, reessayable = false) => {
    // 🚫 PERSONNE N'ÉCRIT DE SON PROPRE NUMÉRO, SAUF L'ADMINISTRATEUR
    // (07/11/2026). Un employé ne voit jamais WhatsApp s'ouvrir chez lui : le
    // message est GARDÉ (pas de réseau) ou les administrateurs sont prévenus.
    // ⚠ `sansRepli` (un essai suivi d'un autre : le PDF puis le texte, le
    // modèle d'accès puis l'autre, le reçu automatique) n'ouvrait déjà rien :
    // c'est l'appelant qui décide de la suite, rien ne change pour lui.
    if (sansRepli) return { auto: false, motif, annonce: false, parti: false, reseau };
    // 🗂 Une relance de DETTE : la FILE SEULEMENT (22/12/2026, « je veux file
    // d'attente seulement ») — sans réseau, pour l'employé comme pour
    // l'administrateur : aucune question, WhatsApp ne s'ouvre jamais ; elle
    // repart du numéro BMI au retour du réseau (24 h au plus).
    const fileSeule = MODELES_FILE_SEULE.includes(modele);
    if (fileSeule && reessayable && !premierContact && !fichier && contexte.profile?.id && !espaceFormation) {
      const r = await garderOuSignaler({ tel, modele, variables, motif, reessayable: true, ligne, prevenir, annonceRepli, fichier });
      return { auto: false, motif, reseau, parti: false, ...r };
    }
    if (!peutEcrireDeSonNumero(contexte.profile) && !espaceFormation) {
      // Un premier contact porte des codes qu'un modèle ne porte pas : il ne
      // se garde pas, l'administrateur le reprend.
      const r = await garderOuSignaler({ tel, modele, variables, motif, reessayable: reessayable && !premierContact, ligne, prevenir, annonceRepli, fichier });
      return { auto: false, motif, reseau, parti: false, ...r };
    }
    if (!peutEcrireDeSonNumero(contexte.profile)) {
      // 🎓 Formation : rien ne part, et rien ne s'ouvre chez l'employé.
      const dire = !sansRepli && typeof prevenir === "function";
      if (dire) await prevenir(`${annonceSansOuverture(annonceRepli)}${annonceSansOuverture(annonceRepli) ? "\n\n" : ""}🎓 Espace formation : aucun message WhatsApp ne part d'ici.`);
      return { auto: false, motif, annonce: dire, parti: false, reseau };
    }
    if (sansRepli) return { auto: false, motif, annonce: false, parti: false, reseau };
    // 📶 22/12/2026 (« il choisit ») : l'ADMINISTRATEUR, sans réseau, choisit —
    // ouvrir WhatsApp sur son appareil (son numéro) OU garder le message dans la
    // file, qui repartira du numéro BMI au retour du réseau. Jamais pour un
    // premier contact (il porte des codes), un fichier ou un modèle non en service.
    if (reessayable && !fileSeule && !premierContact && !fichier && contexte.profile?.id && !espaceFormation
        && typeof contexte.choisir === "function" && MODELES_EN_SERVICE.includes(modele)) {
      const choix = await contexte.choisir(CHOIX_SANS_RESEAU.question, [CHOIX_SANS_RESEAU.ouvrir, CHOIX_SANS_RESEAU.garder]);
      if (choix === CHOIX_SANS_RESEAU.garder) {
        const r = await garderOuSignaler({ tel, modele, variables, motif, reessayable: true, ligne, prevenir, annonceRepli, fichier });
        return { auto: false, motif, reseau, parti: false, ...r };
      }
      if (choix !== CHOIX_SANS_RESEAU.ouvrir) return { auto: false, motif, reseau, parti: false, annule: true, annonce: true };
    }
    const imprevu = !!motif && !motifAttendu(motif);
    const texteAnnonce = imprevu ? messageRepli(motif, annonceRepli) : (annonceRepli || "");
    const annonce = !!texteAnnonce && typeof prevenir === "function";
    return {
      auto: false,
      motif,
      reseau,
      annonce,
      parti: await ouvrirWhatsAppApresAnnonce({ tel, texte: texteRepli, annonce: texteAnnonce, prevenir, demanderConfirmation }),
    };
  };
  // 🔌 `reessayable` est rendu à l'appelant : un écran qui encaisse sans repli sait ainsi s'il doit GARDER le message.
  const repli = async (...a) => ({ ...(await repliInterne(...a)), reessayable: !!a[2] });

  // 🔕 LE CLIENT A DIT STOP (14/11/2026) : un message COMMERCIAL ne part plus
  // vers son numéro. ⚠ AUCUN REPLI : ouvrir WhatsApp sur l'appareil ferait
  // partir exactement ce qu'il a refusé. On le DIT, et rien ne part. Le
  // serveur (api/whatsapp.js) le revérifie sur la base.
  const stop = critiqueStop({ modele, tel });
  if (stop) {
    const dire = !sansRepli && typeof prevenir === "function";
    if (dire) await prevenir(stop);
    return { auto: false, parti: false, motif: stop, stop: true, annonce: dire, reseau: false };
  }

  const refus = critiqueEnvoiAuto({ modele, variables, tel, espaceFormation, premierContact, enLigne: enLigne(), avecDocument: !!fichier || !!mediaId });
  if (refus) return repli(refus, false, !enLigne() && !premierContact && !espaceFormation);

  // 🔁 LE FILET ANTI-DOUBLON (18/10/2026) : le MÊME message (même modèle,
  // même numéro, mêmes mots) ne repart pas pendant qu'il part, ni dans la
  // minute qui suit. ⚠ AUCUN REPLI ici : ouvrir WhatsApp ferait justement
  // partir la copie. On le DIT (la fenêtre de l'écran), et rien ne part.
  const cle = cleEnvoi({ modele, tel, variables, fichier });
  const maintenantMs = Date.now();
  nettoyerRegistre(registreEnvois, maintenantMs);
  const doublon = critiqueDoublon(registreEnvois, cle, maintenantMs);
  if (doublon) {
    const dire = !sansRepli && typeof prevenir === "function";
    if (dire) await prevenir(doublon);
    return { auto: false, parti: false, motif: doublon, doublon: true, annonce: dire, reseau: false };
  }
  marquerEnCours(registreEnvois, cle, maintenantMs);

  let reponse;
  try {
    // ⚠ CHARGÉ AU MOMENT DE L'ENVOI, jamais au chargement de l'écran.
    // `supabaseClient` lit `import.meta.env` dès qu'il est importé : un
    // écran qui l'entraîne dans sa suite ne peut plus être monté par le
    // banc (esbuild + Node), et un écran que le banc ne peut pas monter
    // est un écran blanc en puissance (leçon du 19/09/2026). Le message
    // n'en part pas moins vite : personne ne clique en moins d'une seconde.
    const { whatsappEnLigne } = await import("./supabaseClient");
    reponse = await whatsappEnLigne({ tel, modele, variables, ...(mediaId ? { media_id: mediaId } : {}), ...(fichier ? { fichier: { nom: fichier.nom, mime: fichier.mime, donnees: fichier.donnees } } : {}) });
  } catch (e) {
    oublierEnvoi(registreEnvois, cle);
    return repli(motifEchecWhatsApp({ erreur: e?.message }), false, true);
  }
  if (!reponse || reponse.error) {
    // Refusé ou coupé : on peut réessayer tout de suite.
    oublierEnvoi(registreEnvois, cle);
    // ⚠ LE REFUS DE WHATSAPP ARRIVE EN ANGLAIS : `motifEchecWhatsApp` le
    // traduit quand il le reconnaît, et le laisse entier quand il ne le
    // reconnaît pas (on n'invente jamais une explication). La phrase
    // d'origine part TOUJOURS dans la console — pour dépanner, jamais à
    // l'écran : le diagnostic affiché a déjà été retiré une fois (Timo,
    // 16/09/2026, « je n'aime plus voir ça »).
    if (reponse?.error) console.info("[whatsapp] refus :", reponse.error, reponse.code_whatsapp || "");
    return repli(motifEchecWhatsApp({ statut: reponse?.statut, erreur: reponse?.error, code: reponse?.code_whatsapp }), !!reponse?.reseau,
      !reponse || !!reponse.reseau || reponse.statut === 401 || reponse.error === "Hors ligne." || estPanneServeur(reponse));
  }
  marquerParti(registreEnvois, cle, Date.now());
  return { auto: true, parti: true, motif: "", id: reponse.id || "", wamid: reponse.wamid || "" };
}

// ---------------------------------------------------------------
// 📣 LES CAMPAGNES DE MASSE (25/12/2026) — UN chemin, comme tout le reste
// ---------------------------------------------------------------
// Dépose l'IMAGE une fois chez WhatsApp (administrateur principal : le serveur
// le revérifie) et rend son numéro. Rien n'est rangé chez nous.
export async function deposerImageCampagne(fichier) {
  if (!fichier) return { motif: "Choisissez d'abord une image." };
  if (!enLigne()) return { motif: "Pas de connexion : l'image ne peut pas être préparée maintenant." };
  try {
    const { imageCampagneEnLigne } = await import("./supabaseClient");
    const r = await imageCampagneEnLigne({ nom: fichier.nom, mime: fichier.mime, donnees: fichier.donnees });
    if (!r || r.error) return { motif: motifEchecWhatsApp({ statut: r?.statut, erreur: r?.error, code: r?.code_whatsapp }) };
    return { mediaId: r.media_id };
  } catch (e) {
    return { motif: motifReseau(e) };
  }
}

// Envoie UN lot, une personne après l'autre (jamais en parallèle : on ménage le
// numéro). Chaque message parti laisse sa ligne dans 📲 WhatsApp, marquée de la
// campagne — c'est ELLE qui dit « déjà envoyé » au prochain lot. Les lignes
// s'écrivent par paquets de 40 (le serveur refuse plus de 200 opérations d'un
// coup : une ligne de message et sa fiche légère font deux opérations).
// ⚠ AUCUN REPLI : une campagne ne s'ouvre jamais sur l'appareil de quelqu'un.
// ⚠ Cinq refus d'affilée arrêtent tout (quelque chose ne va pas : modèle pas
// approuvé, limite de Meta, session tombée) — insister abîmerait le numéro.
export const REFUS_D_AFFILEE_MAX = 5;
const PAUSE_ENTRE_ENVOIS_MS = 250;
// 📣 La trace des envois d'une campagne s'écrit par paquets de 5 (31/12/2026, avant : 40) :
// plus tôt le serveur sait que BMI a écrit, moins l'assistant risque de répondre à un vœu retourné.
export const PAQUET_LIGNES_CAMPAGNE = 5;
export async function envoyerLotCampagne({ lot, construire, mediaId, campagne, nomCampagne = "", profile, save, progression, doitArreter }) {
  let envoyes = 0, tampon = [], affilee = 0;
  const refus = [];
  const vider = () => {
    if (!tampon.length) return;
    const l = tampon; tampon = [];
    save((etat) => ({ ...etat, messages: l.reduce((m, x) => messagesAvecLigneEnvoi(m, x), etat.messages || []) }));
  };
  let arret = "";
  for (let i = 0; i < lot.length; i++) {
    if (typeof doitArreter === "function" && doitArreter()) { arret = "demande"; break; }
    const d = lot[i];
    const envoi = construire(d);
    if (!envoi) { refus.push({ d, motif: "Message impossible à composer." }); continue; }
    const r = await envoyerModele({ tel: d.tel, modele: envoi.modele, variables: envoi.variables, espaceFormation: false, sansRepli: true, mediaId });
    if (r && r.auto && r.parti) {
      envoyes++; affilee = 0;
      tampon.push({ profile, tel: d.tel, nom: d.nom, modele: envoi.modele, variables: envoi.variables, ref: { campagne, campagne_nom: nomCampagne, campagne_media: mediaId, campagne_vars: envoi.modele === "voeux_image" ? envoi.variables.slice(1) : [] }, envoi: r });
      if (tampon.length >= PAQUET_LIGNES_CAMPAGNE) vider();
    } else {
      refus.push({ d, motif: (r && r.motif) || "Refusé." });
      if (!(r && r.stop)) affilee++;
      if (affilee >= REFUS_D_AFFILEE_MAX) { arret = "refus"; break; }
    }
    if (typeof progression === "function") progression({ fait: i + 1, total: lot.length, envoyes, refus: refus.length });
    await new Promise((ok) => setTimeout(ok, PAUSE_ENTRE_ENVOIS_MS));
  }
  vider();
  return { envoyes, refus, arret };
}

// ---------------------------------------------------------------
// 🔑 LES IDENTIFIANTS D'UN COMPTE QU'ON VIENT DE CRÉER (22/09/2026)
// ---------------------------------------------------------------
// Capture Timo : « la création d'un compte redirige toujours vers le
// WhatsApp du téléphone… le message ne passe pas par le numéro BMI ».
// Depuis : le modèle `espace` part du numéro BMI, et l'ouverture WhatsApp
// d'avant reste le REPLI, avec le texte d'avant mot pour mot (« je veux que
// les 2 existent », 21/09). UNE fonction pour les six écrans qui créent ou
// renvoient un compte — six copies finiraient par oublier le mur.
// ⚠ LE MUR : `espaceFormation` est l'espace du COMPTE CRÉÉ (sa marque), jamais
// celui de la personne qui clique.
// ⚠ `premierContact` n'est pas passé : c'est CE message qui porte les
// identifiants, la règle du premier contact ne le concerne pas.
export async function envoyerIdentifiantsDuNumeroBmi({ nomAffiche, identifiant, motDePasse, tel, role, espaceFormation, demanderConfirmation, prevenir }) {
  const texteRepli = role && role !== "client"
    ? texteIdentifiantsEmploye(nomAffiche, identifiant, motDePasse, role)
    : texteIdentifiantsClient(nomAffiche, identifiant, motDePasse);
  // 14/10/2026, décision « a » : `espace_portail` d'abord, SANS repli (sinon
  // WhatsApp s'ouvrirait deux fois) ; s'il ne part pas, `espace` prend le
  // relais avec le repli d'avant. Le modèle parti suit la réponse (`modele`) :
  // la ligne de 📲 WhatsApp écrit SON texte.
  const [premier, relais] = MODELES_IDENTIFIANTS;
  const a = envoiIdentifiants({ nomAffiche, identifiant, motDePasse, modele: premier });
  const r1 = await envoyerModele({ tel, modele: a.modele, variables: a.variables, espaceFormation: !!espaceFormation, sansRepli: true });
  if (r1.auto) return { ...r1, modele: a.modele };
  const b = envoiIdentifiants({ nomAffiche, identifiant, motDePasse, modele: relais });
  const r2 = await envoyerModele({ tel, modele: b.modele, variables: b.variables, espaceFormation: !!espaceFormation, texteRepli, demanderConfirmation, prevenir });
  return { ...r2, modele: b.modele };
}

// Les accès SANS repli (le premier devis d'un client : si rien ne part, le
// devis repart à la main avec ses codes). Même ordre, même relais.
export async function envoyerAccesSansRepli({ nomAffiche, identifiant, motDePasse, tel, espaceFormation }) {
  let r = null;
  for (const modele of MODELES_IDENTIFIANTS) {
    const e = envoiIdentifiants({ nomAffiche, identifiant, motDePasse, modele });
    r = await envoyerModele({ tel, modele: e.modele, variables: e.variables, espaceFormation: !!espaceFormation, sansRepli: true });
    if (r.auto) return { ...r, modele: e.modele };
  }
  return r;
}

// ---------------------------------------------------------------
// 🔑 LA LIGNE « ACCÈS ENVOYÉS » DANS LA CONVERSATION (23/09/2026)
// ---------------------------------------------------------------
// Décision Timo : le message `espace` se lit dans 📲 WhatsApp, en clair pour
// le créateur et l'administrateur, masqué pour tout autre utilisateur.
// ⚠ On n'écrit la ligne QUE si le message est PARTI du numéro BMI (`r.auto`)
// — une ouverture WhatsApp part d'un autre numéro, le fil mentirait. Donc
// jamais en formation. ⚠ Le mot de passe n'y est PAS : le texte rangé est
// celui du modèle, trous masqués (lib/whatsappModeles.js), et c'est l'écran
// qui remplit pour qui a le droit. La fiche légère de la conversation suit,
// sans toucher à qui elle est confiée (seul « 🔁 Confier » le fait).
// Cinq écrans s'en servent, par `save((etat) => …)` : l'écran a déjà
// enregistré le compte avant d'envoyer, il ne doit pas réécrire un état
// périmé (la création serait prise pour une suppression).
export function messagesAvecLigneAcces(messages, { profile, client, renvoi = false, envoi = null }) {
  const liste = Array.isArray(messages) ? messages : [];
  const tel = client && client.tel;
  const cle = cleConversation(tel);
  if (!cle || !client) return liste;
  const nom = client.nom_base || client.nom || "";
  const entete = liste.find((x) => x && x.id === idEntete(cle)) || {};
  const m = nouveauMessage(profile, {
    canal: CANAL_WA, wa_tel: cle, wa_numero: tel, wa_nom: nom,
    texte: texteEspaceMasque(nom, envoi && envoi.modele),
    wa_acces: { client_id: client.id, renvoi: !!renvoi, modele: (envoi && envoi.modele) || "espace" },
    ...champsEnvoi(envoi),
  });
  return messagesAvecEntete([m, ...liste], {
    cle, tel, nom, derniere: m.ts,
    proprietaire_id: entete.proprietaire_id, proprietaire_nom: entete.proprietaire_nom,
  });
}

// ---------------------------------------------------------------
// 📲 LA LIGNE D'UN ENVOI PAR MODÈLE DANS LA CONVERSATION (23/09/2026)
// ---------------------------------------------------------------
// Timo : « les discussions de relance ne remontent pas ». Un devis, une
// relance de devis, un rappel de dette partaient du numéro BMI sans écrire
// une ligne dans le fil : la conversation restait à la date de son dernier
// vrai message, et personne n'y lisait que la relance était partie. UNE
// fonction pour les trois écrans (Partages, Tous les devis, Dettes), même
// charpente que `messagesAvecLigneAcces` :
//   ⚠ seulement si le message est PARTI du numéro BMI (`r.auto`) — donc
//     jamais en formation, jamais sur le repli ;
//   ⚠ la phrase vient de `ligneEnvoiModele` (lib/whatsappModeles.js) :
//     jamais un secret, jamais « livré » ni « lu » ; modèle inconnu → rien ;
//   ⚠ la conversation ne change PAS de propriétaire (règle du 20/09 :
//     seul « 🔁 Confier » le fait) — la fiche légère suit avec le sien ;
//   ⚠ la fenêtre de 24 h ne s'ouvre pas (seul un message ENTRANT l'ouvre),
//     aucune pastille rouge (la ligne n'est pas un entrant).
// Appelée par `save((etat) => …)` : l'écran a déjà enregistré la trace sur
// le devis ou la dette, on ne repart jamais d'un état périmé.
// ⚠ `donnerAuSender` (23/09/2026, le mot de fidélité de 📋 Clients) : comme
// « ✍️ Écrire », le mot de fidélité DONNE la conversation à celui qui l'envoie
// — sinon le vendeur écrit à son client et la réponse tombe au support. MAIS
// seulement si elle n'est à PERSONNE : une conversation déjà confiée à un
// collègue ne se prend pas au passage (seul « 🔁 Confier » le fait). Une
// relance, un reçu de vente ne la donnent jamais (`donnerAuSender` absent).
// ✓✓ `envoi` = la réponse de `envoyerModele` : son numéro de suivi se range
// sur la ligne, c'est lui qui permettra d'y poser les coches (26/09/2026).
export function messagesAvecLigneEnvoi(messages, { profile, tel, nom, modele, variables, ref = {}, donnerAuSender = false, envoi = null, relais = null }) {
  const liste = Array.isArray(messages) ? messages : [];
  const cle = cleConversation(tel);
  // 🔒 Un reçu de vente ou un bon : la ligne rangée ne porte pas le détail
  // (lib/whatsappModeles.js, MODELES_PRIVES) — l'écran le recompose depuis la
  // vente pour le vendeur et l'administrateur principal.
  const prive = lignePriveeEnvoi(modele, ref);
  const texte = ligneEnvoiModele(modele, variables) ? (prive ? ligneMasquee(modele) : ligneEnvoiModele(modele, variables)) : "";
  if (!cle || !texte) return liste;
  const nomClient = String(nom || "");
  const entete = liste.find((x) => x && x.id === idEntete(cle)) || {};
  const libre = !entete.proprietaire_id || entete.proprietaire_id === profile?.id;
  const prop = donnerAuSender && libre && profile?.id
    ? { proprietaire_id: profile.id, proprietaire_nom: profile.nom || "" }
    : {};
  const m = nouveauMessage(profile, {
    canal: CANAL_WA, wa_tel: cle, wa_numero: tel, wa_nom: nomClient,
    texte,
    wa_modele: String(modele || ""),
    ...(ref && ref.devis_id ? { devis_id: ref.devis_id } : {}),
    ...(ref && ref.dette_id ? { dette_id: ref.dette_id } : {}),
    ...(ref && ref.vente_id ? { vente_id: ref.vente_id } : {}),
    // ✏️ 29/10/2026 : la remise après-vente retrouve SON entrée sur la vente.
    ...(ref && ref.remise_ref ? { remise_ref: ref.remise_ref } : {}),
    ...(ref && ref.bon_numero ? { bon_numero: ref.bon_numero } : {}),
    ...(ref && ref.bon_vente_id ? { bon_vente_id: ref.bon_vente_id } : {}),
    ...(ref && ref.salaire_user_id ? { salaire_user_id: ref.salaire_user_id, virement_id: ref.virement_id } : {}),
    ...(ref && ref.evolution_id ? { evolution_id: ref.evolution_id } : {}),
    ...(ref && ref.commission_ref ? { commission_ref: ref.commission_ref } : {}),
    ...(ref && ref.loyer_depense_id ? { loyer_depense_id: ref.loyer_depense_id } : {}),
    ...(ref && ref.rdv_id ? { rdv_id: ref.rdv_id } : {}),
    ...(ref && ref.depense_id ? { depense_id: ref.depense_id } : {}),
    ...(ref && ref.tache_id ? { tache_user_id: ref.tache_user_id, tache_id: ref.tache_id } : {}),
    ...(ref && ref.contact_id ? { contact_type: ref.contact_type, contact_id: ref.contact_id, contact_pour_id: ref.contact_pour_id } : {}),
    ...(ref && ref.prime_user_id ? { chantier_id: ref.chantier_id, prime_user_id: ref.prime_user_id } : {}),
    // 🏗 07/11/2026 : le lien du PV, l'avenant… gardent leur chantier — la
    // fiche sait ainsi si son lien est vraiment parti du numéro BMI.
    ...(ref && ref.chantier_id && !ref.prime_user_id ? { chantier_id: ref.chantier_id } : {}),
    // 📣 25/12/2026 : le message d'une campagne garde son identifiant — c'est lui qui dit « déjà envoyé » (lib/campagneMasse.js).
    ...(ref && ref.campagne ? { wa_campagne: ref.campagne } : {}),
    // 📣 Pour REPRENDRE une campagne le lendemain (25/12/2026) : son nom tel que tapé, le numéro de l'image
    // chez WhatsApp (un POINTEUR vivant ~30 jours, pas le fichier), l'occasion et l'année des vœux.
    ...(ref && ref.campagne && ref.campagne_nom ? { wa_campagne_nom: String(ref.campagne_nom).slice(0, 80) } : {}),
    ...(ref && ref.campagne && ref.campagne_media ? { wa_campagne_media: String(ref.campagne_media) } : {}),
    ...(ref && ref.campagne && Array.isArray(ref.campagne_vars) && ref.campagne_vars.length ? { wa_campagne_vars: ref.campagne_vars.map((v) => String(v).slice(0, 120)) } : {}),
    ...(ref && ref.attestation_user_id ? { attestation_user_id: ref.attestation_user_id } : {}),
    ...(prive ? { wa_prive: true } : {}),
    // 📎 Un reçu ou une proforma en PDF garde le message TEXTE qui le
    // remplacerait si Meta rejette le PDF après coup (lib/relaisRecuPdf.js) ;
    // jamais sur une ligne privée (une vente : le serveur recompose).
    ...champRelaisTexte(modele, ref, relais),
    ...prop,
    ...champsEnvoi(envoi),
  });
  return messagesAvecEntete([m, ...liste], {
    cle, tel, nom: nomClient, derniere: m.ts,
    proprietaire_id: prop.proprietaire_id || entete.proprietaire_id,
    proprietaire_nom: prop.proprietaire_nom || entete.proprietaire_nom,
  });
}

// ---------------------------------------------------------------
// 💬 RÉPONDRE À UN CLIENT DANS LA FENÊTRE DE 24 H (étape 2, 20/09/2026)
// ---------------------------------------------------------------
// ⚠ AUCUN REPLI ICI, et c'est VOULU — au contraire d'un modèle. Une
// relance qui n'est pas partie du numéro BMI peut finir à la main : le
// texte est le même, le client reçoit la même chose. Une RÉPONSE, non :
// elle doit arriver DANS la conversation WhatsApp qu'il a ouverte, sous
// le numéro BMI. L'ouvrir sur le téléphone du vendeur ferait partir le
// message d'un AUTRE numéro, et le client ne saurait pas qui lui écrit.
// Donc : ça part, ou ça ne part pas et on DIT pourquoi.
export async function repondreWhatsApp({ tel, texte, fichier = null }) {
  if (!enLigne()) return { parti: false, motif: "Pas de connexion : le message ne peut pas partir du numéro BMI." };
  // 🔁 Le filet anti-doublon vaut aussi pour une réponse (18/10/2026).
  const cle = cleEnvoi({ modele: "reponse_libre", tel, variables: [String(texte || "")], fichier });
  const maintenantMs = Date.now();
  nettoyerRegistre(registreEnvois, maintenantMs);
  const doublon = critiqueDoublon(registreEnvois, cle, maintenantMs);
  if (doublon) return { parti: false, motif: doublon, doublon: true };
  marquerEnCours(registreEnvois, cle, maintenantMs);
  let reponse;
  try {
    const { whatsappEnLigne } = await import("./supabaseClient");
    // 📎 Le fichier voyage codé, sans sa taille annoncée : le serveur la
    // remesure lui-même sur les octets reçus.
    reponse = await whatsappEnLigne({ tel, texte, fichier: fichier ? { nom: fichier.nom, mime: fichier.mime, donnees: fichier.donnees, ...(fichier.vocal ? { vocal: true } : {}), ...(fichier.micro ? { micro: true } : {}) } : null });
  } catch (e) {
    oublierEnvoi(registreEnvois, cle);
    return { parti: false, motif: motifEchecWhatsApp({ erreur: e?.message }) };
  }
  if (!reponse || reponse.error) {
    oublierEnvoi(registreEnvois, cle);
    if (reponse?.error) console.info("[whatsapp] refus :", reponse.error, reponse.code_whatsapp || "");
    return { parti: false, motif: motifEchecWhatsApp({ statut: reponse?.statut, erreur: reponse?.error, code: reponse?.code_whatsapp }) };
  }
  marquerParti(registreEnvois, cle, Date.now());
  // 🎤 Le chemin de la note rangée 30 jours (21/10/2026), s'il y en a un.
  return { parti: true, motif: "", id: reponse.id || "", wamid: reponse.wamid || "", stocke: reponse.vocal_stocke || "" };
}

// ---------------------------------------------------------------
// 📎 PRÉPARER UN FICHIER À ENVOYER (03/10/2026)
// ---------------------------------------------------------------
// Une photo de téléphone pèse souvent 3 à 6 Mo : elle est RÉDUITE ici, dans
// le navigateur, avant de partir (1600 px au plus sur le grand côté, JPEG
// qualité 0,82 — bien lisible sur un téléphone, environ 300 Ko). Un document
// part tel quel : on ne touche jamais à un PDF. Une image que le navigateur
// ne sait pas lire (HEIC sur un PC) part telle quelle, comme document.
// Rend { nom, mime, taille, donnees } (donnees = le fichier codé en base64).
export const COTE_MAX_PHOTO = 1600;
const lireEnBase64 = (blob) => new Promise((ok, ko) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result || "").split(",")[1] || "");
  r.onerror = () => ko(r.error);
  r.readAsDataURL(blob);
});
async function reduirePhoto(file) {
  if (!/^image\/(jpeg|png|webp)$/i.test(file.type || "") || typeof createImageBitmap !== "function") return null;
  if (file.size < 400 * 1024) return null; // déjà légère : on n'y touche pas
  try {
    const img = await createImageBitmap(file);
    const echelle = Math.min(1, COTE_MAX_PHOTO / Math.max(img.width, img.height));
    const toile = document.createElement("canvas");
    toile.width = Math.round(img.width * echelle);
    toile.height = Math.round(img.height * echelle);
    const ctx = toile.getContext("2d");
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, toile.width, toile.height); // un PNG transparent ne devient pas noir
    ctx.drawImage(img, 0, 0, toile.width, toile.height);
    const blob = await new Promise((ok) => toile.toBlob(ok, "image/jpeg", 0.82));
    if (!blob || blob.size >= file.size) return null;
    const nom = String(file.name || "photo").replace(/\.[^.]+$/, "") + ".jpg";
    return { blob, nom, mime: "image/jpeg" };
  } catch { return null; }
}
export async function preparerFichier(file) {
  if (!file) return null;
  const reduite = await reduirePhoto(file);
  const blob = reduite ? reduite.blob : file;
  return {
    nom: reduite ? reduite.nom : String(file.name || "fichier"),
    mime: reduite ? reduite.mime : String(file.type || "application/octet-stream"),
    taille: blob.size,
    donnees: await lireEnBase64(blob),
  };
}

// ---------------------------------------------------------------
// 📷 OUVRIR UN FICHIER REÇU (photo, note vocale, document) — 20/09/2026
// ---------------------------------------------------------------
// ⚠ MÊME RÈGLE QUE LE RESTE DU FICHIER : un seul chemin. L'écran n'appelle
// pas le serveur lui-même, il passe par ici — et le banc l'impose.
// ⚠ La clé YCloud n'est pas dans le navigateur : c'est la fonction serveur
// qui va chercher le fichier chez WhatsApp, après avoir revérifié que cette
// personne a le droit de voir cette conversation.
// ---- 📇 ENREGISTRER LE CLIENT DANS LES CONTACTS GOOGLE DE BMI (09/10/2026) ----
// UN chemin, comme le reste : l'écran ne parle jamais au serveur lui-même.
// Rend { ok, deja, nom } ou { motif } — le motif est déjà en français.
export async function enregistrerContactGoogle({ cle, nom, tel }) {
  if (!enLigne()) return { motif: "Pas de connexion : le contact ne peut pas être enregistré maintenant." };
  let r;
  try {
    const { contactGoogleEnLigne } = await import("./supabaseClient");
    r = await contactGoogleEnLigne({ cle, nom, tel });
  } catch (e) {
    return { motif: motifReseau(e) };
  }
  if (r && r.ok) return { ok: true, deja: !!r.deja, nom: r.nom || nom };
  return { motif: (r && r.code && MOTIFS_CONTACT_GOOGLE[r.code]) || r?.error || MOTIFS_CONTACT_GOOGLE.google };
}

// ---- 🤖 RENDRE LA CONVERSATION À L'ASSISTANT (21/10/2026) ----
// UN chemin, comme le reste. Rend { ok, deja, repondu, pourquoi } ou
// { motif } — le motif est déjà en français.
export async function rendreALAssistant({ cle }) {
  if (!enLigne()) return { motif: "Pas de connexion : la conversation ne peut pas être rendue à l'assistant maintenant." };
  let r;
  try {
    const { rendreAssistantEnLigne } = await import("./supabaseClient");
    r = await rendreAssistantEnLigne({ cle });
  } catch (e) {
    return { motif: motifReseau(e) };
  }
  if (r && r.ok) return { ok: true, deja: !!r.deja, repondu: !!r.repondu, pourquoi: r.pourquoi || "" };
  return { motif: r?.error || "La conversation n'a pas pu être rendue à l'assistant." };
}

export async function chargerMediaWa(messageId) {
  if (!enLigne()) return { url: "", motif: "Pas de connexion : le fichier ne peut pas être ouvert." };
  let reponse;
  try {
    const { mediaWaEnLigne } = await import("./supabaseClient");
    reponse = await mediaWaEnLigne(messageId);
  } catch (e) {
    return { url: "", motif: motifReseau(e) };
  }
  if (!reponse || reponse.error || !reponse.blob) {
    return { url: "", motif: reponse?.error || "Fichier indisponible." };
  }
  return { url: URL.createObjectURL(reponse.blob), motif: "" };
}

// ---------------------------------------------------------------
// 🧾 UN REÇU QUI PART TOUT SEUL (25/09/2026)
// ---------------------------------------------------------------
// Le versement sur une dette et la réservation (📋 Dettes, 🏠 Clients
// installés, 💰 Ventes). UNE fonction pour les quatre gestes : le modèle part
// du numéro BMI SANS question et SANS repli (WhatsApp ne s'ouvre jamais), la
// ligne entre dans 📲 WhatsApp sans donner la conversation à personne. Rend
// la phrase à afficher discrètement (vide si rien à dire : pas de numéro,
// formation — le cas normal ne dérange personne).
// ---------------------------------------------------------------
// 📎 LE REÇU AVEC SON PDF (19/10/2026, Timo : « Ab, Ba, Cb, textes ok »)
// ---------------------------------------------------------------
// `recu_pdf` est essayé D'ABORD, sans case ni question (« B a »), avec le PDF
// du reçu imprimé (`fabriquer`, l'écran le fournit). Le reçu PDF se déduit du
// reçu en texte (`recuPdfDepuis`) — mêmes mots. Rend { auto, motif, incertain,
// rien } ; parti, la ligne entre dans 📲 WhatsApp (privée pour une vente). Ne
// part pas (pas encore approuvé, PDF impossible, réseau) : l'appelant envoie
// le reçu en texte d'aujourd'hui. ⚠ Rien en formation, rien sans numéro : on
// ne fabrique même pas le PDF (la règle refuserait l'envoi de toute façon).
// ⏱ 23/10/2026 (BMID-2026-0070 : ni PDF, ni texte, rien de dit) : le PDF a
// DELAI_PDF_RECU_MS pour être prêt. Au-delà on l'abandonne (`lent`) et le reçu
// en texte part tout de suite : une fabrication qui ne finit jamais ne doit
// plus retenir le reçu en silence. Un PDF fini trop tard n'est jamais envoyé.
export const DELAI_PDF_RECU_MS = 20000;
// Ce que la phrase sous le titre ajoute : parti en texte, ou rien du tout.
export const PHRASE_PDF_LENT = "Le PDF n'a pas pu être préparé à temps : le reçu est parti en texte.";
export const PHRASE_PDF_LENT_RIEN = "Le PDF n'a pas pu être préparé à temps.";
export function avecDelai(promesse, ms) {
  let minuteur;
  const delai = new Promise((resoudre) => { minuteur = setTimeout(() => resoudre({ hors_delai: true }), ms); });
  return Promise.race([Promise.resolve(promesse).then((v) => ({ valeur: v })), delai]).finally(() => clearTimeout(minuteur));
}
export async function envoyerRecuPdf({ envoi, numero, fabriquer, tel, nom, espaceFormation, save, profile, ref = {}, delaiMs = DELAI_PDF_RECU_MS }) {
  const envoiPdf = recuPdfDepuis(envoi, { numero });
  if (!envoiPdf || typeof fabriquer !== "function" || espaceFormation || String(tel || "").replace(/\D/g, "").length < 8) return { auto: false, motif: "", rien: true };
  let fichier = null;
  try {
    const r = await avecDelai(fabriquer(), delaiMs);
    if (r.hors_delai) return { auto: false, motif: "le PDF du reçu n'a pas pu être préparé à temps.", lent: true };
    fichier = r.valeur;
  } catch (e) { console.error("PDF du reçu à joindre :", e); }
  if (!fichier || !fichier.donnees) return { auto: false, motif: "le PDF du reçu n'a pas pu être fabriqué.", rate: true };
  const r = await envoyerModele({ tel, modele: envoiPdf.modele, variables: envoiPdf.variables, espaceFormation, sansRepli: true, fichier });
  if (!r.auto) return { auto: false, motif: r.motif || "", incertain: !!r.reseau };
  // ⚠ Le message est PARTI : une écriture qui trébuche ne doit pas le faire
  // passer pour un échec (on le renverrait en double au client).
  if (typeof save === "function") {
    try {
      save((etat) => ({
        ...etat,
        messages: messagesAvecLigneEnvoi(etat.messages, { profile, tel, nom, modele: envoiPdf.modele, variables: envoiPdf.variables, ref, envoi: r, relais: envoi }),
      }));
    } catch (e) { console.error("[whatsapp] ligne du reçu PDF :", e); }
  }
  return { auto: true, motif: "" };
}

// ---------------------------------------------------------------
// 📎 DES PDF ESSAYÉS DANS L'ORDRE (13/11/2026, la proforma MODIFIÉE)
// ---------------------------------------------------------------
// Timo : « Proforma modifié… un modèle de message à renvoyer au client avec
// pdf » → « A a, C oui, texte ok, lance ». Une proforma modifiée essaie
// d'abord SON message (`proforma_modifiee_pdf`), puis la proforma PDF
// ordinaire (tant que Meta n'a pas approuvé le nouveau modèle) ; une proforma
// neuve n'a que la seconde. Le PREMIER qui part arrête tout.
// ⚠ SANS REPLI : c'est l'écran qui décide de la suite (le message texte).
// ⚠ Une connexion COUPÉE arrête les essais : on ne sait pas si le PDF est
// parti, le client le recevrait deux fois.
// Rend { auto, essai, id, wamid, motif, reseau, refus } — `refus` = chaque essai
// refusé, dans l'ordre ({ modele, motif, reseau }), pour que l'écran le DISE.
export async function envoyerPdfsDansLOrdre({ essais, tel, fichier, espaceFormation }) {
  const refus = [];
  for (const essai of (essais || []).filter(Boolean)) {
    const r = await envoyerModele({ tel, modele: essai.modele, variables: essai.variables, espaceFormation: !!espaceFormation, sansRepli: true, fichier });
    if (r.auto) return { ...r, essai, refus };
    refus.push({ modele: essai.modele, motif: r.motif || "", reseau: !!r.reseau });
    if (r.reseau) break;
  }
  const dernier = refus[refus.length - 1] || { motif: "", reseau: false };
  return { auto: false, essai: null, motif: dernier.motif, reseau: dernier.reseau, refus };
}

// `apresEnvoi(etat)` (22/10/2026) : ce que l'écran pose en plus, DANS la même
// écriture que la ligne du fil, seulement si le message est parti (la marque
// « déjà prévenu » d'une dépense payée directement).
// ⚠ 23/10/2026 : une erreur en route ne fait plus taire l'écran — la phrase le
// dit (`envoyerRecuSansQuestionSur`, le corps d'avant, sans un mot changé).
export async function envoyerRecuSansQuestion(args) {
  try { return await envoyerRecuSansQuestionSur(args); }
  catch (e) {
    console.error("[whatsapp] reçu automatique :", e);
    const sujet = (args && args.noms && args.noms.sujet) || "Le reçu";
    return `${sujet} n'est pas parti du numéro BMI : une erreur est survenue pendant l'envoi.`;
  }
}
async function envoyerRecuSansQuestionSur({ envoi, tel, nom, espaceFormation, save, profile, ref = {}, noms = { titre: "Reçu", sujet: "Le reçu" }, pdf = null, apresEnvoi = null }) {
  if (!envoi) return "";
  // 📎 Le reçu avec son PDF d'abord (`pdf` = { numero, fabriquer }) ; le
  // texte d'aujourd'hui s'il ne part pas. Après une connexion coupée on ne
  // sait pas si le PDF est parti : le texte part quand même, et on le DIT.
  let notePdf = "", lent = false;
  if (pdf) {
    const rp = await envoyerRecuPdf({ envoi, numero: pdf.numero, fabriquer: pdf.fabriquer, tel, nom, espaceFormation, save, profile, ref, delaiMs: pdf.delaiMs });
    if (rp.auto) return `📲 ${noms.titre} envoyé du numéro BMI à ${nom}, avec le PDF.`;
    if (rp.incertain) notePdf = ` ${lignePdfNonParti("", true)}`;
    else if (rp.lent) lent = true;
  }
  const r = await envoyerModele({ tel, modele: envoi.modele, variables: envoi.variables, espaceFormation, sansRepli: true });
  if (r.auto) {
    if (typeof save === "function") {
      try {
        save((etat) => {
          const suite = typeof apresEnvoi === "function" ? apresEnvoi(etat) : etat;
          return { ...suite, messages: messagesAvecLigneEnvoi(etat.messages, { profile, tel, nom, modele: envoi.modele, variables: envoi.variables, ref, envoi: r }) };
        });
      } catch (e) { console.error("[whatsapp] ligne du reçu :", e); }
    }
    return `📲 ${noms.titre} envoyé du numéro BMI à ${nom}.${notePdf}${lent ? ` ${PHRASE_PDF_LENT}` : ""}`;
  }
  // 🔌 29/12/2026 : pas de réseau, ou serveur indisponible (pause, panne) : le reçu est GARDÉ sur l'appareil et repart tout
  // seul (72 h au plus) — il n'est plus perdu avec une simple note. Un vrai refus de WhatsApp garde sa note comme avant.
  if (!espaceFormation && profile?.id && (r.reessayable || r.reseau)) {
    try {
      const g = await signalerEnvoiImpossible({ tel, envoi, motif: r.motif, reessayable: true, ligne: { nom, ref } });
      if (g && g.garde) return `📶 ${noms.sujet} sera envoyé du numéro BMI dès que la connexion ou le serveur reviendra (gardé sur cet appareil, 72 h au plus).${notePdf}`;
    } catch (e) { console.error("[whatsapp] file du reçu :", e); }
  }
  if (lent) notePdf += ` ${PHRASE_PDF_LENT_RIEN}`;
  return r.motif && !motifAttendu(r.motif) ? `${noms.sujet} n'est pas parti du numéro BMI : ${r.motif}${notePdf}` : notePdf.trim();
}
