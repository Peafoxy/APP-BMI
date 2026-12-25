// ============================================================
// lib/stopAuto.js — 🔕 « STOP » RECONNU TOUT SEUL (25/12/2026)
//
// Timo : « si on demande, pour ne plus recevoir nos offres, écrire STOP… la
// reconnaissance automatique de STOP… à la suite d'une publicité, sinon c'est
// une discussion normale » → puis, devant le défaut de la règle à la lettre
// (« le dernier message de BMI est la publicité » laisse passer celui qui a
// reçu une réponse entre-temps) : « B, lance la reconnaissance de STOP sur
// 5 jours ». La règle :
//   • le message du client est le MOT STOP SEUL (STOP, ARRÊT, DÉSABONNER,
//     UNSUBSCRIBE, avec « svp » ou « merci ») — jamais une phrase : une phrase
//     reste une discussion, un humain peut cocher 🔕 à la main ;
//   • une PUBLICITÉ (un modèle de `MODELES_COMMERCIAUX`, ou la relance de
//     l'assistant) est partie vers CE numéro dans les 5 JOURS qui précèdent,
//     même si la conversation a continué depuis ;
//   • sans publicité récente, « stop » est un mot comme un autre.
// Règle pure, lue par le serveur : un seul import, écrit avec `.js`.
// ============================================================
import { MODELES_COMMERCIAUX, ligneStop } from "./stopCommercial.js";

export const JOURS_STOP_APRES_PUB = 5;
export const TEXTE_STOP_RECU = "C'est noté : vous ne recevrez plus nos offres ni nos vœux. Vos devis, reçus et rappels de paiement continuent d'arriver. Merci. BMI TOGO";

const normaliser = (t) => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]+/g, " ").replace(/\s+/g, " ").trim();

const MOT_STOP = /^(stop|arret|arretez|arreter|desabonner|desabonnez|desabonnement|unsubscribe)( (stop|moi|nous|svp|stp|merci|please|s il vous plait|sil vous plait))*$/;
export const estMotStop = (texte) => {
  const n = normaliser(texte);
  return n.length > 0 && n.length <= 40 && MOT_STOP.test(n);
};

const estPub = (m) => !!m && m.wa_entrant !== true && !m.wa_systeme
  && ((m.wa_modele && MODELES_COMMERCIAUX.includes(String(m.wa_modele))) || !!(m.wa_assistant && m.wa_assistant.relance));

// Une publicité est-elle partie vers cette conversation dans les 5 jours qui
// précèdent le message `ligne` ?
export function pubRecente(fil, ligne) {
  const fin = Date.parse(ligne && ligne.ts);
  if (!Number.isFinite(fin)) return false;
  const debut = fin - JOURS_STOP_APRES_PUB * 86400000;
  return (Array.isArray(fil) ? fil : []).some((m) => {
    if (!estPub(m)) return false;
    const t = Date.parse(m.ts);
    return Number.isFinite(t) && t <= fin && t >= debut;
  });
}

// La décision, d'un bloc : mot seul, sans fichier, publicité récente.
export const stopApresPub = ({ fil, ligne }) =>
  !!ligne && !ligne.wa_media && estMotStop(ligne.texte) && pubRecente(fil, ligne);

// Ce qu'on écrit : la ligne du 🔕 (même forme que le geste à la main, au nom
// du client) et la note du fil (ligne SYSTÈME : elle ne fait pas taire
// l'assistant comme le ferait une personne de BMI).
export function lignesStopAuto({ cle, tel, nom, ts, confirme }) {
  const stop = ligneStop({ tel, actif: true, profile: { id: "stop-client", nom: "Le client (STOP)" }, maintenant: ts });
  const note = {
    id: `wa-stop-${String(ts || "").replace(/\D/g, "").slice(0, 17) || Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    date: String(ts || "").slice(0, 10), ts: String(ts || ""),
    canal: "whatsapp", wa_tel: String(cle || ""), wa_numero: String(tel || ""), ...(nom ? { wa_nom: String(nom) } : {}),
    wa_entrant: false, wa_systeme: true, de_id: "", de_nom: "BMI TOGO",
    texte: confirme
      ? `🔕 STOP reçu après une publicité : ce numéro ne recevra plus de messages commerciaux. Réponse automatique envoyée : « ${TEXTE_STOP_RECU} »`
      : "🔕 STOP reçu après une publicité : ce numéro ne recevra plus de messages commerciaux. (La réponse automatique n'a pas pu partir.)",
    wa_stop_auto: true,
    lu_par: [],
  };
  return { stop, note };
}
