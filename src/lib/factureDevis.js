// 🧾 LA FACTURE D'UN DEVIS EXÉCUTÉ (Timo, 09/12/2026 : « un devis qui n'est pas
// passé par travaux à crédit mais qui a été exécuté… le client demande une
// facture pour payer » → « FACTURE, visible dès que le devis est validé, admin
// et gérant »). Rien n'est ÉCRIT : la facture LIT le devis et les paiements.
//
//   • UN seul numéro : celui du reçu que le client a déjà (la vente du devis, ou
//     la dette de sa pose seule) — jamais un second compteur ; sans paiement
//     encore, le numéro du devis.
//   • Le total est celui du devis ; « déjà versé » vient de la vente (comptant)
//     ou de la dette (crédit, pose seule) ; le reste = total − versé.
//   • Aucune TVA (BMI n'est pas enregistré) : « TOTAL HT », comme le reçu.
import { numeroRecu, numeroRecuDette, detteDeVente, estVenteACredit, totalVente } from "./core.js";
import { montantEncaisseVente } from "./versements.js";
import { dettePoseDuDevis } from "./poseSeule.js";

export const ROLES_FACTURE = ["admin", "gerant"];
export const STATUTS_FACTURABLES = ["valide", "paye"];

export const devisFacturable = (d) => !!d && STATUTS_FACTURABLES.includes(d.statut);
export const peutSortirLaFacture = (profile) => !!profile && ROLES_FACTURE.includes(profile.role);

// "" si permis, sinon le motif (revérifié DANS le geste).
export function critiqueFacture(profile, d) {
  if (!peutSortirLaFacture(profile)) return "La facture d'un devis est réservée à l'administrateur et au gérant.";
  if (!devisFacturable(d)) return "Une facture ne se sort que pour un devis validé ou payé.";
  return "";
}

// 🔎 Le NUMÉRO d'un devis (25/12/2026) : huit caractères de son identifiant — celui que porte le nom du PDF
// (« Devis - LOUI - MYBMU6NS.pdf »), la facture, et que la recherche retrouve. UNE règle.
export const numeroDuDevis = (d) => String(d?.id || "").slice(0, 8).toUpperCase();

// Ce que la facture dit des paiements : { numero, verse, reste, reglements: [{ date, montant, moyen }] }.
export function etatFacture(db, d) {
  const total = Math.max(0, Math.round(Number(d?.total || 0)));
  const numeroDevis = numeroDuDevis(d);
  // Deux liens possibles vers la vente : la vente qui cite le devis, ou le devis qui
  // cite sa vente (`vente_id`, posé à l'encaissement) — la facture lit les deux,
  // sinon un devis « Payé » dont le premier lien manque affichait « Déjà versé 0 ».
  const vente = (db?.ventes || []).find((v) => v.origine_devis?.devis_id === d.id)
    || (d?.vente_id ? (db?.ventes || []).find((v) => v.id === d.vente_id) : null)
    || (db?.clients_installes || []).map((c) => (c.devis_id === d.id && c.vente_id ? (db?.ventes || []).find((v) => v.id === c.vente_id) : null)).find(Boolean)
    || null;
  let numero = numeroDevis;
  let verse = 0;
  let reglements = [];
  if (vente) {
    if (estVenteACredit(vente)) {
      const dette = detteDeVente(db, vente);
      numero = dette ? numeroRecuDette(dette) : numeroRecu(vente);
      verse = Number(dette?.paye || 0);
      reglements = (dette?.paiements || []).map((p) => ({ date: p.date, montant: Number(p.montant || 0), moyen: p.moyen || p.paiement || "" }));
    } else {
      numero = numeroRecu(vente);
      verse = Math.min(total, Math.max(0, montantEncaisseVente(vente, totalVente)));
      reglements = [{ date: vente.date, montant: verse, moyen: vente.paiement || "" }];
    }
  } else {
    const dette = dettePoseDuDevis(db?.dettes, db?.clients_installes, d?.id);
    if (dette) {
      numero = numeroRecuDette(dette);
      verse = Number(dette.paye || 0);
      reglements = (dette.paiements || []).map((p) => ({ date: p.date, montant: Number(p.montant || 0), moyen: p.moyen || p.paiement || "" }));
    }
  }
  verse = Math.min(total, Math.max(0, Math.round(verse)));
  return { numero, numeroDevis, total, verse, reste: total - verse, reglements };
}
