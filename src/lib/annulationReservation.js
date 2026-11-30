// ============================================================
// lib/annulationReservation.js — ANNULER UNE RÉSERVATION PRÉPAYÉE, et
// MODIFIER la fiche d'une dette (30/11/2026).
// ============================================================
// Timo (capture de 🔒 Caisse) : une réservation prépayée de 100 000 F annulée
// continuait de compter dans la recette du jour, et 📋 Dettes n'en gardait
// aucune trace. Cas 1 (sa réponse) : « si c'est annulé, l'argent est rendu au
// client ». L'annulation fait donc DEUX choses d'un coup :
//   • la réservation passe « annulée » (motif, qui, quand — elle reste lisible) ;
//   • l'argent versé sort par une dépense « Remboursement client » (hors
//     charges, comme une reprise) : la recette du jour garde l'encaissement
//     (il est vraiment entré), la sortie le compense, le tiroir redevient juste.
// ⚠ « Remboursement client » = l'administrateur PRINCIPAL seul côté base
// (securite-13) : annuler une réservation DÉJÀ PAYÉE lui est donc réservé ;
// une réservation sans argent versé s'annule comme avant, pour tout le monde.
import { today, nouvelleDepense, fmt } from "./core";
import { CATEGORIE_REMBOURSEMENT } from "./constants";

export const MESSAGE_PRINCIPAL_SEUL = "🔒 Cette réservation a déjà reçu de l'argent : l'annuler oblige à le rendre au client (sortie « Remboursement client »), réservé à l'administrateur principal.";

export function critiqueAnnulation(r, { principal }) {
  if (!r) return "Cette réservation n'existe plus.";
  if (r.statut === "livree") return "Cette réservation est déjà livrée : elle ne s'annule plus.";
  if (r.statut === "annulee") return "Cette réservation est déjà annulée.";
  if (Number(r.paye || 0) > 0 && !principal) return MESSAGE_PRINCIPAL_SEUL;
  return null;
}

export function critiqueMotif(motif) {
  return String(motif || "").trim().length >= 3 ? null : "Le motif est obligatoire : une annulation sans motif ne s'explique à personne.";
}

const depenseDuRemboursement = (profile, r, { moyen, motif, aujourdhui }) => ({
  ...nouvelleDepense(profile, {
    boutique: r.boutique, categorie: CATEGORIE_REMBOURSEMENT, moyen, montant: Number(r.paye || 0),
    description: `Argent rendu au client — réservation ${r.numero || ""} annulée${r.client ? ` (${r.client})` : ""} — motif : ${String(motif).trim()}`,
    reservation_ref: r.id,
  }),
  date: aujourdhui,
});

// Rend { dette, depense } : la réservation annulée (avec ce qui a été rendu) et
// la sortie d'argent (null si rien n'avait été versé).
export function construireAnnulation(r, profile, { moyen, motif, aujourdhui = today() }) {
  const paye = Number(r.paye || 0);
  const depense = paye > 0 ? depenseDuRemboursement(profile, r, { moyen, motif, aujourdhui }) : null;
  const dette = {
    ...r, statut: "annulee", date_annulation: aujourdhui, annulee_par: profile.nom, annulee_motif: String(motif).trim(),
    ...(depense ? { rembourse: { montant: paye, moyen, depense_id: depense.id, le: aujourdhui, par: profile.nom } } : {}),
  };
  return { dette, depense };
}

// Une réservation annulée AVANT cette règle : l'argent n'a pas été noté comme rendu.
export function critiqueRemboursementTardif(r, { principal }) {
  if (!r || r.statut !== "annulee") return "Cette réservation n'est pas annulée.";
  if (!(Number(r.paye || 0) > 0)) return "Rien n'avait été versé : il n'y a rien à rendre.";
  if (r.rembourse) return "Le remboursement est déjà noté.";
  if (!principal) return MESSAGE_PRINCIPAL_SEUL;
  return null;
}
export function construireRemboursementTardif(r, profile, { moyen, aujourdhui = today() }) {
  const motif = r.annulee_motif || "annulation (remboursement noté après coup)";
  const depense = depenseDuRemboursement(profile, r, { moyen, motif, aujourdhui });
  return { dette: { ...r, rembourse: { montant: Number(r.paye || 0), moyen, depense_id: depense.id, le: aujourdhui, par: profile.nom } }, depense };
}

export const phraseAnnulation = (r) => `Réservation ${r.numero || ""} de ${r.client} ANNULÉE — ${fmt(r.paye || 0)} versés${r.rembourse ? `, rendus au client (${r.rembourse.moyen})` : ""}${r.annulee_motif ? ` — motif : ${r.annulee_motif}` : ""}`;

// ---- ✏️ Modifier la fiche d'une dette (30/11/2026) ----
// Le client, son téléphone, le motif — jamais un montant ni ce qui est versé
// (ce serait de l'argent : la base le garde, securite-53).
export const CHAMPS_FICHE_DETTE = ["client", "tel", "motif"];
export function critiqueFicheDette(d, champs) {
  if (!d) return "Cette dette n'existe plus.";
  if (!String(champs.client ?? d.client ?? "").trim()) return "Le nom du client est obligatoire.";
  return null;
}
export function modifierFicheDette(d, champs) {
  const apres = { ...d };
  const diffs = [];
  CHAMPS_FICHE_DETTE.forEach((k) => {
    if (champs[k] === undefined) return;
    const nv = String(champs[k]).trim();
    if (nv !== String(d[k] ?? "")) { apres[k] = nv; diffs.push(`${k === "tel" ? "téléphone" : k} : ${d[k] || "—"} → ${nv || "—"}`); }
  });
  return { dette: apres, diffs };
}
