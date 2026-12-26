// ============================================================
// lib/campagneMasse.js — 📣 LES CAMPAGNES DE MASSE (25/12/2026)
//
// Timo : « un message de masse avec image pour toute personne ayant son
// numéro dans le système de BMI » → « comme tu proposes, lance ». Deux modèles
// à en-tête image, créés chez YCloud : `offre_image` (une offre, une
// nouveauté) et `voeux_image` (Noël, Nouvel an… : l'occasion et l'année sont
// des trous). Les décisions :
//   • QUI REÇOIT : les clients (comptes), les acheteurs (ventes), les
//     prospects et ceux qui ont déjà écrit au numéro BMI ; JAMAIS un employé,
//     un compte bloqué ou désactivé, un numéro 🔕 STOP, ni un doublon
//     (les 8 derniers chiffres) ;
//   • QUI LANCE : l'administrateur PRINCIPAL seul (revérifié par le serveur) ;
//   • LE RYTHME : 200 par jour au plus (le numéro BMI est en coexistence,
//     Meta limite les personnes NOUVELLES par jour), avec l'aperçu du nombre
//     et du coût AVANT d'envoyer, et un petit lot d'essai la première fois ;
//   • RIEN N'EST RANGÉ : la liste se RECALCULE à chaque lot, et « déjà envoyé »
//     se lit sur la ligne que chaque envoi laisse dans 📲 WhatsApp
//     (`wa_campagne` = l'identifiant de la campagne). L'image n'est pas gardée :
//     on la rechoisit chaque jour (le numéro déposé chez WhatsApp meurt à 30 j).
// Règle pure, lue par le serveur : un seul import, écrit avec `.js`.
// ⚠ Les listes arrivent DÉJÀ filtrées par l'espace regardé (le mur) : cette
// règle ne reçoit jamais `db` en entier.
// ============================================================
import { cleStop, numerosStop } from "./stopCommercial.js";

export const LIMITE_PAR_JOUR = 200;
export const LOT_ESSAI = 20;
export const COUT_MARKETING_F = 14;
export const TAILLE_MAX_IMAGE_CAMPAGNE = 3 * 1024 * 1024;

export const TYPES_CAMPAGNE = [
  { modele: "offre_image", libelle: "📣 Offre / nouveauté", champs: [] },
  { modele: "voeux_image", libelle: "🎉 Vœux (Noël, Nouvel an…)", champs: ["occasion", "annee"] },
];

// WhatsApp n'accepte en en-tête que du JPEG ou du PNG.
export function critiqueImageCampagne({ mime, nom, taille } = {}) {
  if (!/^image\/(jpeg|png)$/i.test(String(mime || ""))) return "Choisissez une image JPEG ou PNG.";
  if (!/\.(jpe?g|png)$/i.test(String(nom || ""))) return "Le nom du fichier doit finir par .jpg, .jpeg ou .png.";
  if (Number(taille) > TAILLE_MAX_IMAGE_CAMPAGNE) return "Image trop lourde (3 Mo au plus).";
  if (!(Number(taille) > 0)) return "L'image est vide.";
  return "";
}

const sansAccents = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
export const critiqueNomCampagne = (nom) => (sansAccents(nom).replace(/[^a-zA-Z0-9]/g, "").length >= 3 ? "" : "Donnez un nom à la campagne (au moins 3 lettres), par exemple « Noël 2026 ».");
export const idCampagne = (modele, nom) =>
  `camp-${modele}-${sansAccents(nom).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40)}`;

const cle8 = (tel) => {
  const k = cleStop(tel);
  return k.length === 8 && !/^(\d)\1{7}$/.test(k) ? k : "";
};
const nomPropre = (t) => String(t || "").replace(/\s+/g, " ").trim();

// Qui reçoit. `employes` = les comptes du PERSONNEL de l'espace (leurs numéros
// sont exclus, même s'ils figurent aussi comme client d'une vente) ; les
// comptes clients bloqués ou désactivés sont exclus de TOUTES les sources.
export function destinatairesCampagne({ comptes = [], employes = [], ventes = [], prospects = [], messages = [] } = {}) {
  const exclus = new Set();
  for (const u of employes) { const k = cle8(u && u.tel); if (k) exclus.add(k); }
  for (const u of comptes) if (u && (u.bloque || u.actif === false)) { const k = cle8(u.tel); if (k) exclus.add(k); }
  for (const k of numerosStop(messages)) exclus.add(k);

  const parCle = new Map();
  const ajouter = (tel, nom, source) => {
    const k = cle8(tel);
    if (!k || exclus.has(k)) return;
    const n = nomPropre(nom);
    const ancien = parCle.get(k);
    if (!ancien) parCle.set(k, { cle: k, tel: String(tel).trim(), nom: n, source });
    else if (!ancien.nom && n) ancien.nom = n;
  };
  for (const u of comptes) if (u && !u.bloque && u.actif !== false) ajouter(u.tel, u.prenom || u.nom_base || u.nom, "compte");
  for (const v of ventes) if (v) ajouter(v.tel, v.client, "vente");
  for (const p of prospects) if (p) ajouter(p.tel, p.prenom || p.nom, "prospect");
  for (const m of messages) if (m && m.wa_entrant && m.wa_tel) ajouter(m.wa_numero || m.wa_tel, m.wa_nom, "whatsapp");
  return [...parCle.values()].sort((a, b) => a.cle.localeCompare(b.cle));
}

// Les numéros (8 chiffres) qui ont déjà reçu CETTE campagne.
// ♻ UN CYCLE (25/12/2026, Timo : « les campagnes doivent se réinitialiser après le nombre de jours qu'elles sont censées
// partir au complet : 253 contacts = 2 jours ; la règle = le nombre de jours + 1, après quoi elle rentre dans la liste
// des campagnes déjà envoyées »). Un cycle commence au premier envoi ; il reste OUVERT pendant `jours` + 1 jour
// (jours = ceil(destinataires ÷ 200), 1 au moins) ; un envoi plus tardif du même nom ouvre un NOUVEAU cycle, qui repart
// de zéro : personne n'est plus considéré « déjà servi » par un cycle fermé. Sans `nbDest`, aucun cycle (comme avant).
export const joursPrevus = (nbDest) => Math.max(1, Math.ceil((Number(nbDest) || 0) / LIMITE_PAR_JOUR));
const plusJours = (jour, n) => { const d = new Date(`${jour}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export function cycleDe(messages, id, nbDest, jour) {
  const dates = (Array.isArray(messages) ? messages : []).filter((m) => m && m.wa_campagne === id && m.ts).map((m) => String(m.ts).slice(0, 10)).sort();
  if (!dates.length) return { debut: "", fin: "", ouvert: false };
  const jours = joursPrevus(nbDest);
  let debut = "";
  for (const d of dates) if (!debut || d > plusJours(debut, jours)) debut = d;
  const fin = plusJours(debut, jours);
  return { debut, fin, ouvert: !jour || jour <= fin };
}
export const dejaEnvoyes = (messages, id, cycle = null) => {
  const s = new Set();
  if (cycle && !cycle.ouvert) return s; // cycle fermé : on repart de zéro
  for (const m of Array.isArray(messages) ? messages : []) {
    if (!m || m.wa_campagne !== id || !m.wa_tel) continue;
    if (cycle && cycle.debut && String(m.ts || "").slice(0, 10) < cycle.debut) continue;
    s.add(cleStop(m.wa_tel));
  }
  return s;
};
// Combien de messages de campagne sont partis AUJOURD'HUI (toutes campagnes) :
// la limite de Meta porte sur le numéro, pas sur la campagne.
export const envoyesAujourdhui = (messages, jour) =>
  (Array.isArray(messages) ? messages : []).filter((m) => m && m.wa_campagne && String(m.ts || "").slice(0, 10) === jour).length;

export function planCampagne({ destinataires = [], messages = [], id = "", jour = "" } = {}) {
  const faits = dejaEnvoyes(messages, id, jour ? cycleDe(messages, id, destinataires.length, jour) : null);
  const restants = destinataires.filter((d) => !faits.has(d.cle));
  const aujourdhui = envoyesAujourdhui(messages, jour);
  const resteAujourdhui = Math.max(0, LIMITE_PAR_JOUR - aujourdhui);
  return {
    total: destinataires.length,
    dejaEnvoyes: destinataires.length - restants.length,
    restants,
    aujourdhui,
    resteAujourdhui,
    coutRestant: restants.length * COUT_MARKETING_F,
    joursRestants: Math.ceil(restants.length / LIMITE_PAR_JOUR),
    // Le premier lot d'une campagne est un petit ESSAI (la qualité du numéro chez Meta).
    lotConseille: Math.min(restants.length, resteAujourdhui, faits.size === 0 ? LOT_ESSAI : LIMITE_PAR_JOUR),
  };
}

// Le nombre demandé, borné par ce qui reste ET par la limite du jour.
export function critiqueLot(plan, n) {
  const k = Math.floor(Number(n));
  if (!(k >= 1)) return "Indiquez combien de personnes (au moins 1).";
  if (plan.resteAujourdhui <= 0) return `La limite du jour est atteinte (${LIMITE_PAR_JOUR} par jour) : reprenez demain.`;
  if (k > plan.resteAujourdhui) return `Au plus ${plan.resteAujourdhui} aujourd'hui (limite de ${LIMITE_PAR_JOUR} par jour).`;
  if (k > plan.restants.length) return `Il n'en reste que ${plan.restants.length} à qui envoyer.`;
  return "";
}

// ── REPRENDRE UNE CAMPAGNE (25/12/2026, Timo : « dès qu'on choisit le message,
// le nom se pré-remplit s'il reste des gens à envoyer… l'image aussi si possible »).
// Tout se lit sur les lignes que chaque envoi a laissées dans 📲 WhatsApp.
// ⚠ L'image n'est PAS gardée chez nous : seul son NUMÉRO chez WhatsApp l'est
// (un pointeur qui vit ~30 jours, on le réutilise 28 jours au plus).
export const JOURS_IMAGE_REUTILISABLE = 28;
const deslug = (slug) => String(slug || "").replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
export function campagnesEnCours({ destinataires = [], messages = [], modele = "", jour = "" } = {}) {
  const prefixe = `camp-${modele}-`;
  const parId = new Map();
  for (const m of Array.isArray(messages) ? messages : []) {
    if (!m || typeof m.wa_campagne !== "string" || !m.wa_campagne.startsWith(prefixe)) continue;
    const g = parId.get(m.wa_campagne) || { id: m.wa_campagne, lignes: [] };
    g.lignes.push(m); parId.set(m.wa_campagne, g);
  }
  const out = [];
  for (const g of parId.values()) {
    const lignes = g.lignes.slice().sort((a, b) => String(a.ts).localeCompare(String(b.ts)));
    const derniere = lignes[lignes.length - 1];
    const cycle = cycleDe(lignes, g.id, destinataires.length, jour);
    if (jour && !cycle.ouvert) continue; // ♻ cycle terminé : elle est « déjà envoyée »
    const faits = dejaEnvoyes(lignes, g.id, jour ? cycle : null);
    const restants = destinataires.filter((d) => !faits.has(d.cle)).length;
    if (restants <= 0) continue;
    const avecNom = lignes.filter((m) => m.wa_campagne_nom).pop() || null;
    const avecMedia = lignes.filter((m) => m.wa_campagne_media).pop() || null;
    const avecVars = lignes.filter((m) => Array.isArray(m.wa_campagne_vars) && m.wa_campagne_vars.length).pop() || null;
    out.push({
      id: g.id, restants, dejaEnvoyes: destinataires.length - restants, derniere: String(derniere.ts || ""),
      nom: (avecNom && avecNom.wa_campagne_nom) || deslug(g.id.slice(prefixe.length)),
      media: avecMedia ? { id: String(avecMedia.wa_campagne_media), le: String(avecMedia.ts || "") } : null,
      vars: avecVars ? avecVars.wa_campagne_vars : null,
    });
  }
  return out.sort((a, b) => b.derniere.localeCompare(a.derniere));
}
// Le numéro d'image reprenable pour CETTE campagne, s'il n'a pas plus de 28 jours.
export function mediaReutilisable(messages, id, maintenantMs = Date.now()) {
  let meilleur = null;
  for (const m of Array.isArray(messages) ? messages : []) {
    if (m && m.wa_campagne === id && m.wa_campagne_media && (!meilleur || String(m.ts) > String(meilleur.ts))) meilleur = m;
  }
  if (!meilleur) return null;
  const t = Date.parse(meilleur.ts);
  if (!Number.isFinite(t) || maintenantMs - t > JOURS_IMAGE_REUTILISABLE * 86400000) return null;
  return { id: String(meilleur.wa_campagne_media), le: String(meilleur.ts) };
}

// Les campagnes DÉJÀ ENVOYÉES (cycle terminé ou tout le monde servi) : de quoi les lister, la plus récente d'abord.
export function campagnesEnvoyees({ destinataires = [], messages = [], modele = "", jour = "" } = {}) {
  const prefixe = `camp-${modele}-`;
  const ids = new Set();
  for (const m of Array.isArray(messages) ? messages : []) if (m && typeof m.wa_campagne === "string" && m.wa_campagne.startsWith(prefixe)) ids.add(m.wa_campagne);
  const enCours = new Set(campagnesEnCours({ destinataires, messages, modele, jour }).map((c) => c.id));
  const out = [];
  for (const id of ids) {
    if (enCours.has(id)) continue;
    const lignes = messages.filter((m) => m && m.wa_campagne === id);
    const nom = (lignes.filter((m) => m.wa_campagne_nom).pop() || {}).wa_campagne_nom || deslug(id.slice(prefixe.length));
    const derniere = lignes.map((m) => String(m.ts || "")).sort().pop() || "";
    out.push({ id, nom, envoyes: dejaEnvoyes(lignes, id).size, derniere });
  }
  return out.sort((a, b) => b.derniere.localeCompare(a.derniere));
}
