// ============================================================
// 🔔 NOTER L'ATTENTE D'UN ARTICLE — le geste, écrit UNE fois (05/12/2026).
// Les règles (quantité, 30 jours, boutique visée) vivent dans
// lib/attenteArticle.js ; ici on lit l'état de l'application pour les poser.
// Deux endroits l'emploient : le cadre « 🔔 Clients en attente d'un article »
// de 💰 Ventes (components/AttentesArticles.jsx) et le choix « Stock
// insuffisant » de l'encaissement (screens/Ventes.jsx).
// ============================================================
import { stockActuel, boutiquesVisibles, boutiquesVente, espaceDuCompte } from "../lib/calculs";
import { uid } from "../lib/core";
import { estSupprime } from "../lib/corbeille";
import {
  critiqueAttente, normaliserLignes, construireAttente, idAttente, attentesDe, lignesNouvelles, disponibilitePour,
  reserveParBoutiqueProduit, cleNomArticle, cleTelAttente, messagesAvecAttente, motArticle, MOTIF_ATTENTE_FORMATION,
} from "../lib/attenteArticle";

// Les boutiques où un client peut attendre : celles de l'espace REGARDÉ.
export const boutiquesDAttente = (db, profile) => boutiquesVisibles(db, profile, boutiquesVente(db)).map((b) => b.nom);

// Prépare l'attente — ou dit pourquoi pas. ⚠ Une ligne déjà disponible QUELQUE
// PART (la quantité demandée, le matériel réservé retiré) ne se note pas :
// c'est un transfert à demander, pas une attente.
// Rend { refus } ou { attente, nouvelles }.
export function preparerAttente({ db, profile, tel, nom, lignes, maintenant }) {
  const formation = !!espaceDuCompte(db, profile);
  const brut = (lignes || []).map((l) => ({ article: l.article, qte: l.qte, boutique: l.boutique || "" }));
  const refus = critiqueAttente({ profile, tel, lignes: brut, formation });
  if (refus) return { refus };
  const id = idAttente(tel, uid());
  const reelles = new Set(boutiquesDAttente(db, profile));
  const produits = (db.produits || []).filter((p) => p && !estSupprime(p));
  const reserve = reserveParBoutiqueProduit((db.clients_installes || []).filter((c) => !estSupprime(c)), (db.ventes || []).filter((v) => !estSupprime(v)));
  for (const l of normaliserLignes(brut, id)) {
    const d = disponibilitePour(l, { produits, reelles, stockDe: (p) => stockActuel(db, p), reserve });
    if (d) return { refus: `« ${l.article} » est déjà disponible à ${d.boutique} pour cette quantité : pas besoin d'attente. Proposez au client de passer, ou demandez un transfert.` };
  }
  const nouvelles = lignesNouvelles(attentesDe(db.messages), tel, brut, maintenant);
  if (!nouvelles.length) return { refus: "Ce client est déjà en attente de cet article : rien à ajouter." };
  const attente = construireAttente({ id, tel, nom, lignes: nouvelles, source: "vendeur", par: profile.nom, par_id: profile.id, formation: false, maintenant });
  return { attente, nouvelles };
}

// Ranger l'attente (sur l'état COURANT : l'écran a pu bouger entre-temps).
export function rangerAttente({ save, profile, attente }) {
  const resume = attente.lignes.map((l) => motArticle({ article: l.article, qte: l.qte })).join(", ");
  save((etat) => ({ ...etat, messages: messagesAvecAttente(etat.messages || [], attente) }),
    `🔔 Attente d'article notée par ${profile.nom} : ${attente.nom || attente.tel} (${attente.tel}) attend ${resume}`);
}

export { cleNomArticle, cleTelAttente, MOTIF_ATTENTE_FORMATION };
