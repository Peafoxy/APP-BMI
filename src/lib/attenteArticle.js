// ============================================================
// 🔔 « PRÉVENIR LE CLIENT QUAND L'ARTICLE ARRIVE » (Timo, 05/12/2026).
//
// Timo : « un client qui demande : les rails sont-ils disponibles ? on dit
// non… on l'enregistre… dès que le stock reçoit une entrée d'un article, il
// reçoit automatiquement un message : l'article est disponible, avec le nom de
// la boutique » — puis « l'IA aussi peut enregistrer automatiquement ces
// demandes si l'article fait partie de notre catalogue mais qu'il est en
// rupture ou la quantité est insuffisante ».
// Ses réponses : « 1 oui » (disponible = la QUANTITÉ demandée, le matériel
// réservé pour un chantier ne compte pas), « 2 choix du vendeur » (une
// boutique précise, ou n'importe laquelle), « 3 oui » (tous ceux qui vendent
// notent), « 4 fermeture après 30 jours », « 5 OUI du client » (l'assistant ne
// note qu'après son accord).
//
// OÙ ÇA VIT : une ligne à part dans la table des messages, comme le STOP
// (lib/stopCommercial.js) — même canal que la fiche légère d'une conversation
// (elle descend donc chez tout le personnel, et la base la garde déjà : RIEN
// À COLLER), mais SANS `wa_tel` : elle n'appartient à aucune conversation.
// L'id est `waatt_<8 chiffres du numéro>_<hasard>`.
//
// ⚠ RIEN N'EST ÉCRIT QUAND L'ATTENTE SE FERME : « fermée après 30 jours » est
// CALCULÉ (`etatAttente`). Seul l'envoi réussi, ou un refus de WhatsApp, ou un
// geste (✕ Annuler) réécrit la ligne.
// ⚠ LE MUR : en formation, aucun message ne part aux clients — une attente
// n'y est jamais enregistrée (`formation` sur la ligne).
// ⚠ Un client qui a dit STOP n'est pas prévenu (modèle commercial).
//
// Ce fichier lit le serveur aussi (api/_attentesArticles.js) : imports avec
// `.js`, aucun accès à `db`.
// ============================================================
import { cleConversation, CANAL_WA, construireEntete } from "./whatsappConversations.js";
import { ligneEnvoiModele, envoiArticleDisponible, nomPourClient } from "./whatsappModeles.js";

export const CANAL_ATTENTE = "whatsapp_entete";
export const PREFIXE_ATTENTE = "waatt_";
export const JOURS_VALIDITE_ATTENTE = 30;
export const MAX_ESSAIS_ATTENTE = 3;
export const HEURES_ENTRE_ESSAIS = 20;
export const MAX_LIGNES_ATTENTE = 10;
export const MODELE_ARTICLE_DISPONIBLE = "article_disponible";
export const AUTEUR_ATTENTE = { id: "attente-article-bmi", nom: "Article disponible — automatique BMI" };
export const AUTEUR_ASSISTANT_ATTENTE = { id: "assistant-bmi", nom: "Assistant BMI TOGO" };
export const MOTIF_ATTENTE_FORMATION = "En formation, aucun message ne part aux clients : l'attente d'un article n'y est pas enregistrée.";
export const TOUTES_LES_BOUTIQUES = "N'importe quelle boutique";

// Les noms se comparent sans accents, majuscules ni espaces en trop (la règle
// de la maison pour apparier un article) ; un numéro sur ses 8 derniers chiffres.
export const cleNomArticle = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
export const cleTelAttente = (tel) => String(tel ?? "").replace(/\D/g, "").slice(-8);

export const estAttente = (m) => !!m && m.canal === CANAL_ATTENTE && m.attente_article === true && typeof m.id === "string" && m.id.startsWith(PREFIXE_ATTENTE) && !m.wa_tel;
export const attentesDe = (messages) => (Array.isArray(messages) ? messages : []).filter(estAttente);
export const idAttente = (tel, hasard) => `${PREFIXE_ATTENTE}${cleTelAttente(tel)}_${hasard}`;

// QUI note : tout employé (le client et le comptable n'ont pas 📲 WhatsApp).
export const peutNoterAttente = (profile) => !!profile && profile.role !== "client" && profile.role !== "comptable";

const joursEntre = (du, au) => (Date.parse(au) - Date.parse(du)) / 86400000;

// L'état se CALCULE : attend / prevenue / expiree / fermee / refusee.
export function etatAttente(a, maintenant) {
  if (!a) return "fermee";
  if (a.ferme_le) return "fermee";
  const lignes = Array.isArray(a.lignes) ? a.lignes : [];
  if (lignes.length && lignes.every((l) => l.prevenu_le)) return "prevenue";
  if (joursEntre(a.cree_le, maintenant) >= JOURS_VALIDITE_ATTENTE) return "expiree";
  if (Number(a.essais || 0) >= MAX_ESSAIS_ATTENTE) return "refusee";
  return "attend";
}
export const attenteOuverte = (a, maintenant) => etatAttente(a, maintenant) === "attend";
export const libelleEtatAttente = (etat) => ({
  attend: "⏳ En attente de l'article",
  prevenue: "✅ Client prévenu",
  expiree: "⌛ Fermée après 30 jours",
  fermee: "✖ Annulée",
  refusee: "⚠ WhatsApp a refusé le message",
}[etat] || "");

// ---- LA DEMANDE ----
export function critiqueAttente({ profile, tel, lignes, formation = false, source = "vendeur" } = {}) {
  if (formation) return MOTIF_ATTENTE_FORMATION;
  if (source !== "assistant" && !peutNoterAttente(profile)) return "Ce compte ne note pas d'attente d'article.";
  if (cleTelAttente(tel).length < 8) return "Il faut le numéro WhatsApp du client (8 chiffres au moins) : c'est là que le message partira.";
  const l = Array.isArray(lignes) ? lignes : [];
  if (!l.length) return "Choisissez au moins un article.";
  if (l.length > MAX_LIGNES_ATTENTE) return `Pas plus de ${MAX_LIGNES_ATTENTE} articles dans une même attente.`;
  for (const x of l) {
    if (!String(x?.article || "").trim()) return "Un article n'a pas de nom.";
    const q = Number(x.qte);
    if (!(q > 0) || q > 100000) return `La quantité de « ${x.article} » doit être supérieure à zéro.`;
  }
  return "";
}

// Les lignes (article, quantité, boutique visée — "" = n'importe laquelle).
export const normaliserLignes = (lignes, id) => (lignes || []).map((l, i) => ({
  id: `${id}-${i + 1}`,
  article: String(l.article).trim().slice(0, 120),
  cle: cleNomArticle(l.article),
  qte: Number(l.qte),
  boutique: String(l.boutique || ""),
  prevenu_le: "",
}));

export function construireAttente({ id, tel, nom, lignes, source = "vendeur", par, par_id, formation = false, maintenant } = {}) {
  const cle = cleTelAttente(tel);
  return {
    id, canal: CANAL_ATTENTE, attente_article: true,
    tel: String(tel || cle), cle, nom: String(nom || "").trim().slice(0, 80),
    lignes: normaliserLignes(lignes, id),
    source, cree_le: String(maintenant), cree_par: String(par || ""), cree_par_id: String(par_id || ""),
    formation: !!formation, essais: 0, essai_le: "", ferme_le: "", ferme_par: "",
    ts: String(maintenant),
  };
}

// Poser la ligne dans la liste des messages : on REMPLACE celle du même id.
export const messagesAvecAttente = (messages, attente) => [attente, ...(Array.isArray(messages) ? messages : []).filter((m) => !m || m.id !== attente.id)];

// Ce qui est DÉJÀ en attente pour ce numéro (jamais deux fois le même article
// et la même boutique) : rend les lignes vraiment nouvelles.
export function lignesNouvelles(attentes, tel, lignes, maintenant) {
  const cle = cleTelAttente(tel);
  const deja = (attentes || []).filter((a) => estAttente(a) && a.cle === cle && attenteOuverte(a, maintenant))
    .flatMap((a) => (a.lignes || []).filter((l) => !l.prevenu_le));
  return (lignes || []).filter((l) => !deja.some((d) => d.cle === cleNomArticle(l.article) && String(d.boutique || "") === String(l.boutique || "") && Number(d.qte) >= Number(l.qte)));
}

export function annulerAttente(a, { par, maintenant }) {
  return { ...a, ferme_le: String(maintenant), ferme_par: String(par || ""), ts: String(maintenant) };
}

// QUI annule : celui qui l'a notée, le gérant, l'administrateur.
export const peutAnnulerAttente = (profile, a) => !!profile && !!a && (profile.role === "admin" || profile.role === "gerant" || (!!a.cree_par_id && a.cree_par_id === profile.id));

// ---- LE STOCK DISPONIBLE (matériel réservé retiré) ----
// ⚠ DEUX CALCULS DÉJÀ ÉCRITS AILLEURS, recopiés ici parce que ce fichier lit le
// serveur : `stockDepuisLignes` (lib/assistantWhatsapp.js, que l'appelant
// passe en `stockDe`) et `reservations` / `reserveParProduit`
// (lib/achatsChantier.js). Le banc COMPARE les deux sur le même jeu d'essai.
const cleSeuil = (boutique, produit_id) => `${boutique}\u0001${produit_id}`;
export function reserveParBoutiqueProduit(chantiers, ventes) {
  const carte = new Map();
  (chantiers || []).forEach((c) => {
    // Un chantier réceptionné ne réserve plus ; ni travaux ni corbeille.
    if (!c || c.stock_au_chantier !== true || c.travaux || c.supprime_le || c.statut === "receptionne" || !c.vente_id) return;
    const v = (ventes || []).find((x) => x && x.id === c.vente_id);
    if (!v) return;
    const lignes = (v.articles && v.articles.length ? v.articles : [{ produit_id: v.produit_id, article: v.article, qte: v.qte }]);
    const parArticle = [];
    lignes.filter((l) => l.au_chantier && l.produit_id).forEach((l) => {
      const deja = parArticle.find((x) => x.produit_id === l.produit_id);
      if (deja) deja.reserve += Number(l.qte || 0);
      else parArticle.push({ produit_id: l.produit_id, article: l.article, reserve: Number(l.qte || 0) });
    });
    // Une sortie ne compte qu'UNE fois : on la consomme ligne par ligne.
    const restes = (Array.isArray(c.achats_chantier) ? c.achats_chantier : []).filter((a) => !a.annule)
      .flatMap((a) => (a.lignes || []).map((l) => ({ ...l, n: Number(l.qte || 0) })));
    parArticle.forEach((r) => {
      let sorti = 0;
      restes.forEach((s) => {
        const meme = (r.produit_id && r.produit_id === s.produit_id) || (cleNomArticle(r.article) && cleNomArticle(r.article) === cleNomArticle(s.article));
        if (s.n <= 0 || sorti >= r.reserve || !meme) return;
        const pris = Math.min(s.n, r.reserve - sorti);
        sorti += pris; s.n -= pris;
      });
      const reste = Math.max(0, r.reserve - sorti);
      if (reste > 0) { const k = cleSeuil(v.boutique, r.produit_id); carte.set(k, (carte.get(k) || 0) + reste); }
    });
  });
  return carte;
}
export const reserveDe = (carte, p) => (carte && p ? carte.get(cleSeuil(p.boutique, p.id)) || 0 : 0);

// La ligne est-elle disponible QUELQUE PART ? Rend { boutique, produit, reste }
// de la boutique qui en a le plus (ou la boutique visée), sinon null.
export function disponibilitePour(ligne, { produits, reelles = null, stockDe, reserve = null } = {}) {
  let meilleur = null;
  for (const p of produits || []) {
    if (!p || !p.nom || cleNomArticle(p.nom) !== ligne.cle) continue;
    if (reelles && !reelles.has(p.boutique)) continue;
    if (ligne.boutique && p.boutique !== ligne.boutique) continue;
    const reste = Number(stockDe(p)) - reserveDe(reserve, p);
    if (reste >= Number(ligne.qte) && (!meilleur || reste > meilleur.reste)) meilleur = { boutique: p.boutique, produit: p, reste };
  }
  return meilleur;
}

// Les envois à faire MAINTENANT : un groupe par (attente, boutique).
// Un essai refusé se retente une fois par jour au plus, trois fois en tout.
export function groupesAPrevenir(attentes, ctx, maintenant) {
  const sortie = [];
  (attentes || []).forEach((a) => {
    if (!estAttente(a) || a.formation || !attenteOuverte(a, maintenant)) return;
    if (Number(a.essais || 0) > 0 && a.essai_le && joursEntre(a.essai_le, maintenant) * 24 < HEURES_ENTRE_ESSAIS) return;
    const parBoutique = new Map();
    (a.lignes || []).filter((l) => !l.prevenu_le).forEach((l) => {
      const d = disponibilitePour(l, ctx);
      if (!d) return;
      if (!parBoutique.has(d.boutique)) parBoutique.set(d.boutique, []);
      parBoutique.get(d.boutique).push({ ligne: l, reste: d.reste });
    });
    parBoutique.forEach((lignes, boutique) => sortie.push({ attente: a, boutique, lignes }));
  });
  return sortie;
}

// Les mots du message : « 2 × Rail 4,2 m » quand la quantité dépasse 1.
export const motArticle = (l) => (Number(l.qte) > 1 ? `${Number.isInteger(Number(l.qte)) ? Number(l.qte) : String(l.qte).replace(".", ",")} × ${l.article}` : l.article);
export const envoiDuGroupe = (groupe, compte, telBoutique = "") => envoiArticleDisponible({
  client: compte ? nomPourClient(compte) : groupe.attente.nom,
  articles: groupe.lignes.map((x) => motArticle(x.ligne)),
  boutique: groupe.boutique,
  telBoutique,
});

// ---- CE QUI S'ÉCRIT APRÈS L'ENVOI RÉUSSI (jamais avant) ----
export function attenteApresEnvoi(a, groupe, ts) {
  const ids = new Set(groupe.lignes.map((x) => x.ligne.id));
  return { ...a, lignes: (a.lignes || []).map((l) => (ids.has(l.id) ? { ...l, prevenu_le: String(ts), prevenu_boutique: groupe.boutique } : l)), essais: 0, essai_le: "", ts: String(ts) };
}
export const attenteApresRefus = (a, ts) => ({ ...a, essais: Number(a.essais || 0) + 1, essai_le: String(ts), ts: String(ts) });

export function ligneAttentePrevenue({ id, tel, nom, variables, attenteId, ts }) {
  const cle = cleConversation(tel);
  const texte = ligneEnvoiModele(MODELE_ARTICLE_DISPONIBLE, variables);
  if (!cle || !texte) return null;
  return {
    id, date: String(ts).slice(0, 10), ts,
    de_id: AUTEUR_ATTENTE.id, de_nom: AUTEUR_ATTENTE.nom, lu_par: [],
    canal: CANAL_WA, wa_tel: cle, wa_numero: tel, wa_nom: nom || "",
    texte, wa_modele: MODELE_ARTICLE_DISPONIBLE, attente_id: attenteId,
  };
}
export const enteteApresAttente = ({ tel, nom, ts, entete }) =>
  construireEntete({
    cle: cleConversation(tel), tel, nom: nom || "",
    proprietaire_id: entete?.proprietaire_id || "", proprietaire_nom: entete?.proprietaire_nom || "", derniere: ts, entete,
  });

// ---- L'ASSISTANT : ce qu'il a le droit de noter (outil `noter_attente_article`) ----
// `articles` : la liste de l'assistant (nom, boutique, `reste` = stock moins le
// réservé). On ne note que ce qui est DANS LE CATALOGUE et qui manque (rupture
// ou quantité insuffisante) ; ce qui est déjà disponible quelque part est dit.
export function verifierAttenteIA({ demandes, articles, boutique = "" } = {}) {
  const liste = Array.isArray(demandes) ? demandes : [];
  if (!liste.length) return { ok: false, motif: "Aucun article donné. Demander au client lequel il attend." };
  if (liste.length > MAX_LIGNES_ATTENTE) return { ok: false, motif: `Pas plus de ${MAX_LIGNES_ATTENTE} articles à la fois.` };
  const lignes = [];
  for (const d of liste) {
    const cle = cleNomArticle(d?.article);
    const q = Number(d?.quantite);
    if (!cle) return { ok: false, motif: "Un article n'a pas de nom." };
    if (!(q > 0)) return { ok: false, motif: `La quantité de « ${d.article} » n'a pas été dite par le client : la lui demander (je ne suppose jamais un nombre).` };
    const trouves = (articles || []).filter((a) => a && cleNomArticle(a.nom) === cle && (!boutique || a.boutique === boutique));
    if (!trouves.length) return { ok: false, motif: `« ${d.article} » n'est pas dans notre catalogue${boutique ? ` à ${boutique}` : ""} : je ne note pas d'attente pour un article inconnu. Proposer une demande de devis ou un conseiller.` };
    const dispo = trouves.find((a) => Number(a.reste) >= q);
    if (dispo) return { ok: false, dejaDisponible: true, motif: `« ${dispo.nom} » est déjà disponible à ${dispo.boutique} pour cette quantité : pas besoin d'attente. Le dire au client (sans donner de quantité en stock).` };
    if (!lignes.some((l) => cleNomArticle(l.article) === cle && l.boutique === boutique)) lignes.push({ article: trouves[0].nom, qte: q, boutique });
  }
  return { ok: true, lignes };
}

export const texteAttenteNotee = (lignes) => `✅ C'est noté : dès que ${lignes.length > 1 ? "ces articles seront disponibles" : "cet article sera disponible"}, nous vous écrirons ici, sur ce numéro, avec la boutique concernée (${lignes.map(motArticle).join(", ")}). Je ne peux pas vous promettre de date d'arrivée.`;
