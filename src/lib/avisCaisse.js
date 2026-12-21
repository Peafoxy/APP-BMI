// ============================================================
// lib/avisCaisse.js — 🏦 LES DEUX AVIS WHATSAPP AU GÉRANT (OU AU COMPTABLE)
// QUAND UNE CAISSE VA PAYER UN TECHNICIEN OU UN COMMERCIAL
// (Timo, 21/12/2026 : « quand technicien ou commercial doit être payé par la
// caisse d'une boutique, le gérant ou le comptable devrait recevoir un message
// WhatsApp… 2 messages… on valide et on paie dans l'application, ensuite on
// remet l'argent à l'intéressé… on ajoute le pourquoi »).
//   • `paiement_a_valider` : une prime d'installation est DEMANDÉE sur la caisse
//     d'une boutique — le gérant la valide et la paie dans l'application, puis
//     remet l'argent.
//   • `sortie_a_remettre` : l'ADMINISTRATEUR a déjà validé et payé dans
//     l'application — il ne reste qu'à remettre l'argent à la personne.
// Quatre paiements seulement : commission, commission d'équipe, apporteur
// externe, prime d'installation (pas le salaire, l'avance ni le crédit).
// Les destinataires : les GÉRANTS actifs de la boutique dont la caisse paie
// (jamais les vendeurs) ; « Chez le comptable » → le comptable. Jamais celui
// qui fait le geste. Le mur : rien en formation. Règle PURE (aucun écran).
// ============================================================
import { fmt } from "./core";
import { envoiDeCommissionPayee } from "./commissionsDues";
import { envoiPaiementAValider, envoiSortieARemettre } from "./whatsappModeles";
import { boutiquesFormation, estCompteFormation } from "./calculs";

export const CAISSE_DU_COMPTABLE = "Chez le comptable";
export const TYPES_SORTIE = { commission: "Commission", commission_equipe: "Commission d'équipe", commission_ext: "Commission d'apporteur", installation: "Prime d'installation" };

// Qui reçoit : les gérants actifs de CETTE boutique, ou le comptable.
export function destinatairesDeLaCaisse(db, caisse) {
  const actifs = (db.users || []).filter((u) => u.actif !== false && u.bloque !== true);
  if (caisse === CAISSE_DU_COMPTABLE) return actifs.filter((u) => u.role === "comptable");
  return actifs.filter((u) => u.role === "gerant" && u.boutique === caisse);
}
const nomDe = (u) => (u && (u.nom_complet || u.nom)) || "";

// Ce que dit un paiement déjà écrit (une dépense) : { caisse, type, montant, beneficiaire, motif, validateur, formation }, ou null.
export function sortieDeLaDepense(db, dep) {
  if (!dep || !TYPES_SORTIE[dep.auto]) return null;
  const formationBq = boutiquesFormation(db).has(dep.boutique);
  if (dep.auto === "installation") {
    const u = (db.users || []).find((x) => x.id === dep.user_id);
    if (!u) return null;
    return { caisse: dep.boutique, type: TYPES_SORTIE.installation, montant: Number(dep.montant || 0), beneficiaire: nomDe(u), motif: String(dep.description || "part des frais d'installation"), validateur: dep.par, formation: formationBq || estCompteFormation(db, u) };
  }
  // Une commission : le bénéficiaire et le « pourquoi » se lisent comme dans l'avis de commission payée
  // (un numéro de secours : ici seul le texte compte, pas le numéro).
  const c = envoiDeCommissionPayee(db, dep, { tel: "00000000" });
  if (!c || !c.envoi) return null;
  return { caisse: dep.boutique, type: TYPES_SORTIE[dep.auto], montant: Number(dep.montant || 0), beneficiaire: c.envoi.variables[0], motif: c.envoi.variables[2], validateur: dep.par, formation: formationBq || c.formation };
}

// L'avis d'une sortie validée par l'administrateur, pour UN destinataire.
export function avisSortieARemettre(db, dep, destinataire) {
  const s = sortieDeLaDepense(db, dep);
  if (!s) return null;
  return { ...s, envoi: envoiSortieARemettre({ destinataire: nomDe(destinataire), caisse: s.caisse, type: s.type, montant: s.montant, beneficiaire: s.beneficiaire, motif: s.motif, validateur: s.validateur, fmt }) };
}

// L'avis d'une prime DEMANDÉE (la ligne de l'équipe porte la demande).
// `relu` : recomposer l'avis d'une demande DÉJÀ payée depuis (la ligne ne porte plus `demande_prime`).
export function avisPaiementAValider(db, chantier, ligne, destinataire, { relu = false } = {}) {
  if (!chantier || !ligne || (!relu && !ligne.demande_prime) || !ligne.prime_boutique) return null;
  const caisse = ligne.prime_boutique;
  const formation = boutiquesFormation(db).has(caisse) || estCompteFormation(db, (db.users || []).find((x) => x.id === ligne.user_id) || {});
  const motif = `part des frais d'installation du chantier ${[chantier.nom, chantier.prenom].filter(Boolean).join(" ")}`.trim();
  return { caisse, formation, envoi: envoiPaiementAValider({ destinataire: nomDe(destinataire), caisse, type: TYPES_SORTIE.installation, montant: Number(ligne.montant || 0), beneficiaire: ligne.nom, motif, demandeur: ligne.prime_demandee_par, fmt }) };
}

// ---------------------------------------------------------------
// LES ENVOIS (tout seuls, sans question ni repli, APRÈS l'enregistrement — comme
// l'avis de commission payée). Rendent la phrase à ajouter à la confirmation
// ("" si rien à dire). `db` = l'état APRÈS le geste.
// ---------------------------------------------------------------
async function envoyerA(destinataires, fabrique, { save, profile, ref, titre, sujet }) {
  const { envoyerRecuSansQuestion } = await import("../whatsapp.js");
  const phrases = [];
  for (const u of destinataires) {
    const a = fabrique(u);
    if (!a || !a.envoi) continue;
    if (!String(u.tel || "").replace(/\D/g, "")) { phrases.push(`📲 ${nomDe(u)} n'a pas de numéro sur sa fiche : l'avis ne lui est pas parti.`); continue; }
    const p = await envoyerRecuSansQuestion({ envoi: a.envoi, tel: u.tel, nom: nomDe(u), espaceFormation: false, save, profile, ref, noms: { titre, sujet } });
    if (p) phrases.push(p);
  }
  return phrases.join("\n");
}

// Une sortie que l'ADMINISTRATEUR vient de valider et de payer dans l'application.
export async function envoyerAvisSortieARemettre({ db, save, profile, depense, formation = false }) {
  if (!profile || profile.role !== "admin" || formation) return "";
  const s = sortieDeLaDepense(db, depense);
  if (!s || s.formation) return "";
  const dest = destinatairesDeLaCaisse(db, s.caisse).filter((u) => u.id !== profile.id);
  if (!dest.length) return "";
  return envoyerA(dest, (u) => avisSortieARemettre(db, depense, u), { save, profile, ref: { depense_id: depense.id }, titre: "Avis « à remettre »", sujet: "L'avis « à remettre »" });
}

// Une prime d'installation DEMANDÉE : le gérant de la boutique (ou le comptable) la valide et la paie.
export async function envoyerAvisPaiementAValider({ db, save, profile, chantier, ligne }) {
  const a0 = avisPaiementAValider(db, chantier, ligne, null);
  if (!a0 || a0.formation) return "";
  const dest = destinatairesDeLaCaisse(db, a0.caisse).filter((u) => u.id !== profile?.id);
  if (!dest.length) return "";
  return envoyerA(dest, (u) => avisPaiementAValider(db, chantier, ligne, u), { save, profile, ref: { chantier_id: chantier.id, prime_user_id: ligne.user_id }, titre: "Avis « à valider »", sujet: "L'avis « à valider »" });
}
