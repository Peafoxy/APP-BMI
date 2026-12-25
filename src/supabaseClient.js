import { createClient } from "@supabase/supabase-js";
import { emailDeSession, sessionEtrangere } from "./lib/verrou.js";
import { motifReseau } from "./lib/motifReseau.js";

const url = import.meta.env.VITE_SUPABASE_URL;
const cle = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Si Supabase n'est pas configuré, l'application fonctionne en mode 100 % local.
export const supabaseConfigure = Boolean(url && cle);
export const supabase = supabaseConfigure ? createClient(url, cle) : null;

// URL des fonctions serveur.
// - Sur le site Vercel (PWA) : un chemin relatif suffit (même origine).
// - Dans l'application Windows (Electron) : il FAUT l'URL complète du site,
//   renseignée dans .env via VITE_SYNC_AUTH_URL. Sans elle, le poste Windows
//   n'obtiendra JAMAIS de session : toute écriture sera refusée dès que la
//   sécurité Supabase sera activée.
// On accepte les deux écritures : l'adresse de base (https://mon-site.vercel.app)
// ou l'ancienne forme complète (https://mon-site.vercel.app/api/sync-auth).
const BASE = (import.meta.env.VITE_SYNC_AUTH_URL || "")
  .replace(/\/api\/sync-auth\/?$/, "")
  .replace(/\/$/, "");
const URL_SYNC_AUTH = BASE ? `${BASE}/api/sync-auth` : "/api/sync-auth";
// ⚠ ÉTAPE 2 de la fermeture du « trou n° 1 » : la table des comptes n'est
// plus lisible sans connexion. Un appareil NEUF ne peut donc plus
// télécharger l'annuaire pour retrouver quelqu'un — il demande au serveur
// LA fiche correspondant à l'identifiant saisi, et ne l'obtient que si le
// mot de passe est le bon (voir api/chercher-compte.js).
const URL_CHERCHER_COMPTE = BASE ? `${BASE}/api/chercher-compte` : "/api/chercher-compte";
const URL_APPARENCE = BASE ? `${BASE}/api/apparence` : "/api/apparence";

// L'apparence de l'écran de connexion, servie SANS connexion — mais sans
// publier pour autant la table des boutiques (adresses, téléphones, réglages
// internes). Voir api/apparence.js.
//
// ⚠ MÉMOIRE LOCALE (relevé par Timo, 31/08/2026) : sur le téléphone d'un
// client, la base locale est PURGÉE à chaque déconnexion — l'écran de
// connexion n'a donc plus de fiche boutique et dépend entièrement de cet
// appel. S'il échoue à cet instant (réseau lent, hors ligne), l'écran
// retombait sur l'habillage par défaut. La dernière apparence reçue est
// désormais gardée en réserve sur l'appareil et sert de repli : l'habillage
// reste celui que l'administrateur a réglé, même sans réseau au lancement.
export async function chargerApparence() {
  const CLE = "bmi_apparence";
  const reserve = () => {
    try { return JSON.parse(localStorage.getItem(CLE)) || null; } catch { return null; }
  };
  if (!supabaseConfigure || !navigator.onLine) return reserve();
  try {
    const reponse = await fetch(URL_APPARENCE, { method: "GET" });
    if (!reponse.ok) return reserve();
    const corps = await reponse.json().catch(() => ({}));
    const apparence = corps?.apparence || null;
    if (apparence) { try { localStorage.setItem(CLE, JSON.stringify(apparence)); } catch { /* stockage plein : le repli est un confort */ } }
    return apparence || reserve();
  } catch {
    return reserve();
  }
}

// Renvoie { user } si le compte existe ET que le mot de passe est correct,
// sinon { error } avec un message affichable tel quel.
// N'est appelée QUE lorsque le compte est introuvable en local : une
// connexion hors réseau sur un appareil déjà utilisé ne passe jamais par ici.
// ⚡ 10/11/2026 : `preparerSession` demande au serveur de préparer le compte
// sécurisé dans le même appel (connexion rapide) ; la réponse dit alors
// `session_prete`. Sans lui, comme avant.
export async function chercherCompteEnLigne(nom, motDePasse, { preparerSession = false } = {}) {
  if (!supabaseConfigure) return { error: "Application non configurée pour le réseau." };
  if (!navigator.onLine) return { error: "hors_ligne" };
  try {
    const reponse = await fetch(URL_CHERCHER_COMPTE, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(preparerSession ? { nom, motDePasse, preparerSession: true } : { nom, motDePasse }),
    });
    const corps = await reponse.json().catch(() => ({}));
    if (!reponse.ok) {
      // ⚠ « refuse » distingue LE SERVEUR A RÉPONDU NON d'un simple souci de
      // réseau. C'est décisif : un compte supprimé doit être bloqué, alors
      // qu'un serveur injoignable doit laisser la connexion locale se faire
      // (sinon plus personne ne travaille dès que le réseau faiblit).
      const refuse = reponse.status === 401 || reponse.status === 403;
      return {
        refuse,
        error: corps?.error || (reponse.status === 404
          ? "Serveur introuvable. Dans l'application Windows, renseignez VITE_SYNC_AUTH_URL."
          : `Le serveur a répondu ${reponse.status}.`),
      };
    }
    return { user: corps?.user || null, session_prete: corps?.session_prete === true };
  } catch (e) {
    return { error: motifReseau(e) };
  }
}
const URL_CREER_FILLEUL = BASE ? `${BASE}/api/creer-filleul` : "/api/creer-filleul";

// ⚠ Le parrainage passe par le serveur depuis le 25/08/2026 (voir
// api/creer-filleul.js). Les quatre contrôles qu'il exige — téléphone déjà
// connu, identifiant libre, mot de passe sans conflit, administrateurs
// prévenus — demandent de voir TOUTE la table des comptes. Les faire sur le
// téléphone du client obligeait à lui envoyer l'annuaire entier de vos
// clients. Ils se font désormais côté serveur.
//
// ⚠ Il faut donc du réseau pour parrainer. Ce n'est pas une régression :
// le parrainage se termine par un message WhatsApp au filleul, qui en
// demande déjà.
export async function creerFilleulEnLigne({ nom, tel, note }) {
  if (!supabaseConfigure) return { error: "Application non configurée pour le réseau." };
  if (!navigator.onLine) return { error: "Le parrainage demande une connexion internet. Réessayez une fois en ligne." };
  try {
    await assurerSession().catch(() => false);
    const { data } = await supabase.auth.getSession();
    const jeton = data?.session?.access_token;
    if (!jeton) return { error: "La session sécurisée n'a pas pu être rétablie. Entrez votre mot de passe dans la fenêtre de verrouillage, puis réessayez." };
    const reponse = await fetch(URL_CREER_FILLEUL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jeton, nom, tel, note }),
    });
    const corps = await reponse.json().catch(() => ({}));
    if (!reponse.ok) return { error: corps?.error || `Le serveur a répondu ${reponse.status}.` };
    return corps;
  } catch (e) {
    return { error: motifReseau(e) };
  }
}

const URL_ETAT_AUTH = BASE ? `${BASE}/api/etat-auth` : "/api/etat-auth";

// ---- Notifications (13/09/2026) — deux appels, même façon de faire que le
// parrainage : le jeton de session part dans le corps, le serveur vérifie.
const URL_ABONNER_PUSH = BASE ? `${BASE}/api/abonner-push` : "/api/abonner-push";
const URL_NOTIFIER = BASE ? `${BASE}/api/notifier` : "/api/notifier";

// ⚠⚠ LE JETON SE RENOUVELLE AVANT L'APPEL, ET UNE FOIS DE PLUS SI LE
// SERVEUR LE REFUSE (capture Timo, 25/09/2026 : 📋 Clients → WhatsApp →
// « Votre session a expiré. Reconnectez-vous »). Les écritures passaient
// déjà par `assurerSession` ; ces appels-là prenaient le jeton tel quel —
// un téléphone resté en veille envoyait un jeton périmé. Et « reconnectez-
// vous » est interdit depuis le 09/09/2026 : une session tombée se rétablit
// toute seule, sinon la fenêtre de verrou demande le mot de passe.
// ⚠ UNE SEULE FAÇON D'APPELER AVEC LE JETON (20/10/2026, capture Timo : les
// notes vocales des clients affichaient « Session expirée. Reconnectez-vous »
// alors que la session était en ligne) : `mediaWaEnLigne` faisait son propre
// appel, sans renouveler le jeton. Toute fonction serveur passe par ici.
// Rend la réponse brute, ou { perdue: true } si le jeton reste refusé.
async function reponseAvecJeton(urlFonction, corps) {
  const envoyer = async () => {
    const { data } = await supabase.auth.getSession();
    const jeton = data?.session?.access_token;
    if (!jeton) return null;
    return fetch(urlFonction, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jeton, ...corps }),
    });
  };
  await assurerSession().catch(() => false);
  let reponse = await envoyer();
  if (!reponse || reponse.status === 401) {
    try { await supabase.auth.refreshSession(); } catch { /* on tente les identifiants */ }
    if (!(await sessionActive())) await assurerSession().catch(() => false);
    reponse = await envoyer();
  }
  if (!reponse || reponse.status === 401) {
    marquerSessionPerdue("Session sécurisée expirée : entrez votre mot de passe pour la rétablir.");
    return { perdue: true };
  }
  return reponse;
}

async function appelAvecJeton(urlFonction, corps) {
  if (!supabaseConfigure) return { error: "Application non configurée pour le réseau." };
  if (typeof navigator !== "undefined" && navigator.onLine === false) return { error: "Hors ligne." };
  try {
    const reponse = await reponseAvecJeton(urlFonction, corps);
    if (reponse.perdue) return { error: "Session sécurisée expirée.", statut: 401 };
    const resultat = await reponse.json().catch(() => ({}));
    // ⚠ On garde ce que la fonction serveur a mis en plus (le code de refus
    // de WhatsApp, par exemple) : `error` et `statut` restent les seuls
    // champs sur lesquels on compte, mais un appelant qui sait lire le reste
    // ne doit pas le trouver jeté en route.
    if (!reponse.ok) return { ...resultat, error: resultat?.error || `Le serveur a répondu ${reponse.status}.`, statut: reponse.status };
    return resultat;
  } catch (e) {
    return { error: motifReseau(e), reseau: true };
  }
}
export const abonnerPushEnLigne = ({ abonnement, appareil, retirer = false }) => appelAvecJeton(URL_ABONNER_PUSH, { abonnement, appareil, retirer });
export const notifierEnLigne = (envois) => appelAvecJeton(URL_NOTIFIER, { envois });
// 👥 Qui a déjà ouvert son compte (15/10/2026) : l'administrateur principal
// seul, revérifié par le serveur (lib/connexionsComptes.js).
export const connexionsComptesEnLigne = (ids) => appelAvecJeton(URL_ETAT_AUTH, { action: "connexions", ids });

// ---- WhatsApp depuis le numéro BMI (19/09/2026) ----
// ⚠ La clé YCloud n'est PAS ici : elle ne vit que dans une variable Vercel,
// côté serveur (api/whatsapp.js). Ce que l'application envoie, c'est le nom
// d'un modèle approuvé et les mots qui remplissent ses trous — rien de
// secret. `src/whatsapp.js` est le SEUL à appeler cette fonction.
const URL_WHATSAPP = BASE ? `${BASE}/api/whatsapp` : "/api/whatsapp";
// ⚠ DEUX FORMES, UNE SEULE PORTE : un MODÈLE approuvé, ou une RÉPONSE
// LIBRE (`texte`) dans la fenêtre de 24 h — c'est le serveur qui revérifie
// la fenêtre sur la base, jamais l'écran.
export const whatsappEnLigne = ({ tel, modele, variables, texte, fichier, media_id }) => appelAvecJeton(URL_WHATSAPP, { tel, modele, variables, texte, ...(fichier ? { fichier } : {}), ...(media_id ? { media_id } : {}) });
// 📣 L'image d'une campagne (25/12/2026) : déposée UNE fois chez WhatsApp, son
// numéro est cité par chaque message. Administrateur principal seul (le serveur).
export const imageCampagneEnLigne = (image) => appelAvecJeton(URL_WHATSAPP, { action: "media_campagne", image });

// ---- 📇 UN CLIENT WHATSAPP DANS LES CONTACTS GOOGLE DE BMI (09/10/2026) ----
// L'accès Google ne vit que côté serveur (api/_contactGoogle.js, appelé par
// api/whatsapp.js — l'offre Vercel ne permet que douze fonctions) ; ici on
// envoie le nom, le numéro et la conversation, rien de secret.
export const contactGoogleEnLigne = ({ cle, nom, tel }) => appelAvecJeton(URL_WHATSAPP, { action: "contact_google", cle, nom, tel });
// 🤖 Rendre une conversation à l'assistant (21/10/2026), par la même fonction.
export const rendreAssistantEnLigne = ({ cle }) => appelAvecJeton(URL_WHATSAPP, { action: "rendre_assistant", cle });

// ---- 📷 LE FICHIER QU'UN CLIENT A ENVOYÉ (20/09/2026) ----
// ⚠ Ce n'est PAS du JSON qui revient, c'est le fichier lui-même : cette
// fonction ne lit pas la réponse comme `appelAvecJeton` — mais elle passe
// par LA MÊME porte, `reponseAvecJeton` (jeton renouvelé). Le jeton reste
// dans le CORPS de la requête, comme partout ailleurs — jamais dans
// l'adresse, qui se retrouverait dans les journaux du serveur.
const URL_WHATSAPP_MEDIA = BASE ? `${BASE}/api/whatsapp-media` : "/api/whatsapp-media";
export async function mediaWaEnLigne(messageId) {
  if (!supabaseConfigure) return { error: "Application non configurée pour le réseau." };
  if (typeof navigator !== "undefined" && navigator.onLine === false) return { error: "Hors ligne." };
  try {
    const reponse = await reponseAvecJeton(URL_WHATSAPP_MEDIA, { message: messageId });
    if (reponse.perdue) return { error: "Session sécurisée expirée : entrez votre mot de passe, puis réessayez.", statut: 401 };
    if (!reponse.ok) {
      const resultat = await reponse.json().catch(() => ({}));
      return { error: resultat?.error || `Le serveur a répondu ${reponse.status}.`, statut: reponse.status };
    }
    return { blob: await reponse.blob() };
  } catch (e) {
    return { error: motifReseau(e) };
  }
}

// Identifiants de la session en cours, gardés EN MÉMOIRE uniquement (jamais
// écrits sur le disque) : ils servent à rétablir la session si elle expire
// pendant que l'application est ouverte.
let identifiants = null;

// Dernier diagnostic connu, lisible par l'interface.
export const etatAuth = { ok: false, raison: "Session jamais établie", sessionPerdue: false };

// La session est tombée (lecture refusée « permission denied », jeton
// expiré) : le verrou d'écran (App.jsx) le voit et demande le mot de passe,
// qui rouvre la session (Timo, 09/09/2026).
export function marquerSessionPerdue(raison) {
  Object.assign(etatAuth, { ok: false, sessionPerdue: true, raison });
}
// Les identifiants sont-ils encore en mémoire ? Sans eux (page rechargée),
// seule une saisie du mot de passe peut rouvrir la session.
export const aDesIdentifiants = () => identifiants !== null;

// Établit une VRAIE session Supabase (indispensable une fois la sécurité activée).
// Renvoie { ok, raison }. Ne bloque jamais la connexion locale.
export async function synchroniserAuth(id, motDePasse) {
  if (!supabaseConfigure) {
    Object.assign(etatAuth, { ok: false, raison: "Supabase n'est pas configuré (mode 100 % local)" });
    return { ...etatAuth };
  }
  identifiants = { id, motDePasse };

  // ⚠ 07/10/2026 : une session restée d'un AUTRE compte (un client connecté
  // avant sur ce téléphone) se ferme AVANT tout. Sinon, si l'ouverture de la
  // nôtre échoue, le serveur continue de répondre avec les droits de l'autre.
  await fermerSessionEtrangere(id);

  if (String(motDePasse).length < 6) {
    Object.assign(etatAuth, { ok: false, raison: "Mot de passe de moins de 6 caractères : Supabase refuse de créer le compte. L'administrateur doit le changer." });
    return { ...etatAuth };
  }

  try {
    const reponse = await fetch(URL_SYNC_AUTH, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, motDePasse }),
    });
    if (!reponse.ok) {
      const txt = await reponse.text().catch(() => "");
      Object.assign(etatAuth, {
        ok: false,
        raison: reponse.status === 404
          ? "Serveur d'authentification introuvable. Dans l'application Windows, renseignez VITE_SYNC_AUTH_URL avec l'adresse complète du site."
          : `Le serveur d'authentification a répondu ${reponse.status}. ${txt.slice(0, 120)}`,
      });
      return { ...etatAuth };
    }

    const email = emailDeSession(id);
    const { error } = await supabase.auth.signInWithPassword({ email, password: motDePasse });
    if (error) {
      Object.assign(etatAuth, { ok: false, raison: `Supabase a refusé la session : ${error.message}` });
      return { ...etatAuth };
    }
    Object.assign(etatAuth, { ok: true, sessionPerdue: false, raison: "Session sécurisée active" });
    return { ...etatAuth };
  } catch (e) {
    Object.assign(etatAuth, { ok: false, raison: motifReseau(e) });
    return { ...etatAuth };
  }
}

// La session gardée par cet appareil appartient-elle à un AUTRE compte que
// `id` ? Si oui, on la ferme (sur cet appareil seulement) et on le dit : rien
// ne doit partir ni arriver avec les droits de quelqu'un d'autre. Rend vrai si
// une session a été fermée.
// ⚡ LA CONNEXION RAPIDE (10/11/2026, « d ») : l'écran s'ouvre dès que le
// mot de passe est reconnu, pendant que la session sécurisée finit de
// s'ouvrir. Tout ce qui a besoin d'elle (synchronisation, appels au serveur)
// passe par assurerSession, qui ATTEND d'abord cette ouverture — sinon il
// lancerait une seconde ouverture en même temps, et la réécriture du mot de
// passe de l'une fermerait la session de l'autre. 30 s au plus : au-delà,
// assurerSession reprend la main comme avant.
let ouvertureEnCours = null;
export const ATTENTE_OUVERTURE_MAX_MS = 30000;
export function poserOuvertureSession(promesse) {
  const p = Promise.resolve(promesse).catch(() => {});
  ouvertureEnCours = p;
  p.then(() => { if (ouvertureEnCours === p) ouvertureEnCours = null; });
  return p;
}
export async function attendreOuvertureSession(maxMs = ATTENTE_OUVERTURE_MAX_MS) {
  const p = ouvertureEnCours;
  if (!p) return;
  let minuteur;
  await Promise.race([p, new Promise((r) => { minuteur = setTimeout(r, maxMs); })]);
  clearTimeout(minuteur);
}

// ⚡ « c » : le serveur a DÉJÀ préparé le compte sécurisé (chercher-compte,
// session_prete) — il ne reste qu'à ouvrir la session. ⚠ Refusée, la VIEILLE
// MÉTHODE reprend la main (synchroniserAuth : un appel à sync-auth).
export async function ouvrirSessionPreparee(id, motDePasse) {
  if (!supabaseConfigure) return synchroniserAuth(id, motDePasse);
  identifiants = { id, motDePasse };
  await fermerSessionEtrangere(id);
  try {
    const { error } = await supabase.auth.signInWithPassword({ email: emailDeSession(id), password: motDePasse });
    if (!error) {
      Object.assign(etatAuth, { ok: true, sessionPerdue: false, raison: "Session sécurisée active" });
      return { ...etatAuth };
    }
  } catch { /* la vieille méthode ci-dessous */ }
  return synchroniserAuth(id, motDePasse);
}

export async function fermerSessionEtrangere(id) {
  if (!supabaseConfigure || !id) return false;
  try {
    const { data } = await supabase.auth.getSession();
    if (!sessionEtrangere(data?.session, id)) return false;
    await supabase.auth.signOut({ scope: "local" });
    Object.assign(etatAuth, { ok: false, raison: "Session d'un autre compte fermée" });
    return true;
  } catch {
    return false;
  }
}

// La session en cours est-elle bien celle du compte connecté (identifiants
// en mémoire) ? Le miroir de la connexion ne supprime RIEN sans elle.
export async function sessionDuCompteConnecte() {
  if (!supabaseConfigure || !identifiants || !etatAuth.ok) return false;
  try {
    const { data } = await supabase.auth.getSession();
    return !!data?.session && !sessionEtrangere(data.session, identifiants.id);
  } catch {
    return false;
  }
}

// Y a-t-il une session Supabase valide en ce moment ?
export async function sessionActive() {
  if (!supabaseConfigure) return false;
  try {
    const { data } = await supabase.auth.getSession();
    return Boolean(data?.session);
  } catch {
    return false;
  }
}

// Le jeton expire-t-il bientôt ? (moins de MARGE_RENOUVELLEMENT_S secondes).
// On le renouvelle AVANT, pendant qu'il y a du réseau — au lieu d'attendre
// qu'une lecture échoue (Timo, 09/09/2026 : que la session tombe moins).
export const MARGE_RENOUVELLEMENT_S = 10 * 60;
export const expireBientot = (session, maintenantS = Date.now() / 1000) =>
  !!session && Number.isFinite(Number(session.expires_at)) && Number(session.expires_at) - maintenantS < MARGE_RENOUVELLEMENT_S;

// Garantit une session AVANT d'écrire. Si elle a expiré et que l'on connaît
// encore les identifiants de la session en cours, on la rétablit.
// C'est CE point qui manquait : sans lui, chaque écriture était rejetée en
// silence et restait « en attente » pour toujours.
export async function assurerSession() {
  if (!supabaseConfigure) return false;
  // ⚡ Une ouverture de session lancée par la connexion rapide : on l'attend.
  await attendreOuvertureSession();
  // Si un refus d'écriture a marqué la session comme morte (etatAuth.ok à
  // false), on NE la croit PAS sur parole même si supabase-js la dit active :
  // on force le rafraîchissement, puis la reconnexion complète si possible.
  // Sans cela, la boucle « session crue valide → écriture refusée → session
  // crue valide » ne guérissait jamais.
  if (etatAuth.ok && await sessionActive()) {
    // Session présente : si son jeton expire bientôt, on le renouvelle tout
    // de suite (réseau présent) ; un échec ici n'est pas grave, on garde la
    // session telle quelle et on réessaiera au cycle suivant.
    try {
      const { data } = await supabase.auth.getSession();
      if (expireBientot(data?.session)) await supabase.auth.refreshSession();
    } catch { /* réessayé au prochain cycle */ }
    return true;
  }
  // Rafraîchissement EXPLICITE : quand une coupure réseau fait échouer le
  // rafraîchissement automatique, supabase-js peut laisser tomber la session
  // alors que le jeton de rafraîchissement stocké est encore valable. On
  // retente donc l'échange nous-mêmes avant de déclarer la session perdue —
  // c'est ce qui évite le blocage « au retour de la connexion, ça ne part
  // toujours pas ».
  try {
    const { data } = await supabase.auth.refreshSession();
    if (data?.session) {
      Object.assign(etatAuth, { ok: true, sessionPerdue: false, raison: "Session sécurisée active" });
      return true;
    }
  } catch { /* on continue avec les identifiants s'ils sont connus */ }
  if (!identifiants) {
    Object.assign(etatAuth, { ok: false, raison: "Session expirée : appuyez sur « Rétablir » en haut de l'écran et tapez votre mot de passe." });
    return false;
  }
  const r = await synchroniserAuth(identifiants.id, identifiants.motDePasse);
  return r.ok;
}

export async function oublierSession() {
  identifiants = null;
  // ⚠ 07/10/2026 : appelée ENFIN par « Se déconnecter ». Fermée sur cet
  // appareil seulement : les autres appareils de la personne gardent la leur.
  if (supabase) { try { await supabase.auth.signOut({ scope: "local" }); } catch { /* rien à fermer */ } }
  Object.assign(etatAuth, { ok: false, raison: "Déconnecté" });
}

// ÉCRAN DE CONTRÔLE : quels utilisateurs BMI possèdent réellement un compte
// d'authentification Supabase ? Sans compte, ils ne pourront plus rien
// synchroniser une fois la sécurité activée.
export async function etatComptesAuth(ids) {
  // ⚠ Depuis 2.99.42, le serveur exige l'identité de l'administrateur (vérifiée
  // côté serveur, avec anti-« brute force ») : sans cela, n'importe qui pouvait
  // lui demander quels comptes existent. Les identifiants de la session en
  // cours sont gardés EN MÉMOIRE uniquement (voir plus haut) — s'ils sont
  // absents (connexion faite hors ligne), on explique quoi faire.
  if (!identifiants) {
    return { ok: false, raison: "Vérification impossible : la session sécurisée n'a pas été établie. Déconnectez-vous puis reconnectez-vous avec une connexion internet active, et réessayez.", existants: [] };
  }
  try {
    const reponse = await fetch(URL_ETAT_AUTH, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids, id: identifiants.id, motDePasse: identifiants.motDePasse }),
    });
    if (!reponse.ok) {
      const txt = await reponse.text().catch(() => "");
      let msg = `Le serveur a répondu ${reponse.status}`;
      try { const j = JSON.parse(txt); if (j.error) msg = j.error; } catch { /* réponse non JSON */ }
      return { ok: false, raison: msg, existants: [] };
    }
    const d = await reponse.json();
    return { ok: true, existants: d.existants || [], total: d.total || 0 };
  } catch (e) {
    return { ok: false, raison: motifReseau(e), existants: [] };
  }
}
