// ============================================================
// lib/lignesPrivees.js — LE DÉTAIL D'UN REÇU OU D'UN BON, POUR QUI A LE DROIT
// (26/09/2026, Timo : « les messages des reçus vente et reçu vente détaillé
// ne doivent pas être lus par tout le monde… à part celui qui a vendu et les
// administrateurs » → « moi seul », « reprise et retour aussi »).
//
// La ligne rangée dans 📲 WhatsApp ne porte qu'une phrase neutre et le lien
// vers la vente (`wa_prive`, lib/whatsappModeles.js). Ce fichier RECOMPOSE le
// détail depuis la vente, par LES MÊMES fabriques que l'envoi — jamais une
// copie : l'envoi du reçu (💰 Ventes) et l'affichage passent par
// `envoisRecuDeVente`, le bon par `bonsDeLaVente` + `envoiBon`.
// ⚠ Le reçu recomposé reprend l'état À L'ENCAISSEMENT (l'avance posée sur la
// vente) : la ligne dit ce qui est parti ce jour-là, pas ce que la dette est
// devenue depuis.
// ============================================================
import { envoiReservationAnnulee, envoiBon, envoiVirementSalaire, envoiRappelConfirmationSalaire, envoiAvancement, envoiPrimeInstallationPayee, envoiDepenseRejetee, envoiDepenseValidee, envoiTacheAssignee, envoiTacheValidee, envoiAttestationDisponible, envoiFondsRemis, envoiRemiseApresVente, situationRemiseApresVente, envoiNouveauContact, ligneEnvoiModele, recuPdfDepuis } from "./whatsappModeles";
import { remisParDe } from "./payeDirectement";
import { contactDepuisRef } from "./nouveauContact";
import { attestationDe, momentFermeture, nomDocument } from "./attestationSortie";
import { suiteRejetDepense, suiteValidationDepense, auteurDeLaDepense } from "./validationDepenses";
import { libelleCaisse } from "./constants";
import { fmt, dFR, numeroBulletin, numeroDuRecuDeVente, numeroRecuDette } from "./core";
import { envoisRecuDeVente } from "./recuDeVente";
import { bonsRepriseDeVente, bonRetour, retoursDeVente } from "./bons";
import { libelleMoisFR } from "./calculs";
import { envoiDeCommission, envoiDeCommissionPayee } from "./commissionsDues";
import { avisSortieARemettre, avisPaiementAValider } from "./avisCaisse";

// Les deux reçus d'une vente : la fabrique vit dans lib/recuDeVente.js depuis
// le 19/10/2026 (le serveur la relit pour relayer un `recu_pdf` refusé).
// Importée PUIS réexportée (un `export … from` ne crée pas de nom local).
export { envoisRecuDeVente };

// Les bons d'une vente (reprises, puis retours sous garantie).
export const bonsDeLaVente = (db, vente) => [
  ...bonsRepriseDeVente(db, vente),
  ...retoursDeVente(db, vente).map((r) => bonRetour(db, vente, r)),
].filter(Boolean);

// Les lecteurs EN PLUS de celui qui a envoyé (et du principal) : l'avis
// `fonds_remis` part à la validation du DG au-delà du seuil — la personne qui
// a SAISI la dépense lit aussi son détail (Timo, 22/10/2026, « oui ajoute-le »).
// ⚠ Par l'identifiant de la dépense seul (`par_id`), jamais par le nom : deux
// homonymes ne lisent pas l'un pour l'autre.
export function lecteursEnPlus(m, db) {
  if (!m || !m.wa_prive || m.wa_modele !== "fonds_remis") return [];
  const dep = (db?.depenses || []).find((x) => x.id === m.depense_id);
  return dep && dep.par_id ? [dep.par_id] : [];
}

// Le détail d'une ligne privée, ou "" si la vente n'est pas sur cet appareil.
export function texteLignePrivee(m, db) {
  if (!m || !m.wa_prive) return "";
  // 💸 L'avis de salaire : recomposé depuis le virement de la fiche (la paie
  // ne descend que chez l'administrateur, le comptable et l'intéressé).
  if (m.wa_modele === "virement_salaire" || m.wa_modele === "virement_salaire_credit") {
    const u = (db?.users || []).find((x) => x.id === m.salaire_user_id);
    const v = (u?.virements || []).find((x) => x.id === m.virement_id);
    if (!u || !v) return "";
    const e = envoiVirementSalaire({ employe: u.nom_complet || u.nom, tel: m.wa_numero || u.tel || "0", mois: libelleMoisFR(v.mois), date: v.date_envoi, montant: v.montant, moyen: v.moyen, reference: v.ref || numeroBulletin(v.mois, u.id), initiateur: { role: v.par, tel: " " }, retenue: m.wa_modele === "virement_salaire_credit" ? v.retenue_credit : 0, resteCredit: v.reste_credit, fmt, dFR });
    return e ? ligneEnvoiModele(e.modele, e.variables) : "";
  }
  // ⏳ La relance de confirmation d'un salaire (31/10/2026) : recomposée
  // depuis le virement de la fiche.
  if (m.wa_modele === "rappel_confirmation_salaire") {
    const u = (db?.users || []).find((x) => x.id === m.salaire_user_id);
    const v = (u?.virements || []).find((x) => x.id === m.virement_id);
    if (!u || !v) return "";
    const e = envoiRappelConfirmationSalaire({ employe: u.nom_complet || u.nom, tel: m.wa_numero || u.tel || "0", mois: libelleMoisFR(v.mois), date: v.date_envoi, montant: v.montant, moyen: v.moyen, fmt, dFR });
    return e ? ligneEnvoiModele(e.modele, e.variables) : "";
  }
  // 📈 L'avis d'avancement : recomposé depuis l'évolution de salaire de la fiche.
  if (m.wa_modele === "avancement_employe") {
    const u = (db?.users || []).find((x) => x.id === m.salaire_user_id);
    const ev = (u?.evolutions_salaire || []).find((x) => x.id === m.evolution_id);
    if (!u || !ev) return "";
    const e = envoiAvancement({ employe: u.nom_complet || u.nom, tel: m.wa_numero || u.tel || "90000000", ancien: ev.ancien, nouveau: ev.nouveau, mois: libelleMoisFR(String(ev.date || "").slice(0, 7)), motif: ev.motif, fmt });
    return e ? ligneEnvoiModele(e.modele, e.variables) : "";
  }
  // 🔧 La part d'installation payée : recomposée depuis la ligne de l'équipe
  // et SA dépense (le net payé et le moyen ; la retenue = part − net).
  if (m.wa_modele === "prime_installation_payee") {
    const c = (db?.clients_installes || []).find((x) => x.id === m.chantier_id);
    const e = (c?.equipe || []).find((y) => y.user_id === m.prime_user_id);
    const u = (db?.users || []).find((x) => x.id === m.prime_user_id);
    if (!c || !e || !e.paye) return "";
    const dep = e.dep_id ? (db?.depenses || []).find((d) => d.id === e.dep_id) : null;
    const net = dep ? Number(dep.montant || 0) : 0;
    // ⚠ 13/11/2026 : le moyen se lit dans `paiement` — une dépense ne porte pas
    // de `moyen` (nouvelleDepense le range sous `paiement`). Le détail disait
    // donc toujours « en espèces », même pour une part payée par Flooz.
    const x = envoiPrimeInstallationPayee({ employe: u?.nom_complet || u?.nom || e.nom, tel: m.wa_numero || u?.tel || "0", client: [c.nom, c.prenom].filter(Boolean).join(" "), date: e.date_paiement, montant: net, moyen: dep?.paiement, retenue: Math.max(0, Number(e.montant || 0) - net), fmt, dFR });
    return x ? ligneEnvoiModele(x.modele, x.variables) : "";
  }
  // 💰 L'avis de commission due : recomposé depuis la vente ou la dette de pose.
  if (m.wa_modele === "commission_due") {
    const e = envoiDeCommission(db || {}, m.commission_ref)?.envoi;
    return e ? ligneEnvoiModele(e.modele, e.variables) : "";
  }
  // 🏦 Les deux avis au gérant ou au comptable (21/12/2026) : recomposés depuis la
  // dépense (sortie à remettre) ou depuis la ligne de l'équipe (paiement à valider).
  if (m.wa_modele === "sortie_a_remettre") {
    const dep = (db?.depenses || []).find((x) => x.id === m.depense_id);
    const a = dep ? avisSortieARemettre(db || {}, dep, { nom: m.wa_nom }) : null;
    return a && a.envoi ? ligneEnvoiModele(a.envoi.modele, a.envoi.variables) : "";
  }
  if (m.wa_modele === "paiement_a_valider") {
    const c = (db?.clients_installes || []).find((x) => x.id === m.chantier_id);
    const e = c ? (c.equipe || []).find((y) => y.user_id === m.prime_user_id) : null;
    const a = e ? avisPaiementAValider(db || {}, c, e, { nom: m.wa_nom }, { relu: true }) : null;
    return a && a.envoi ? ligneEnvoiModele(a.envoi.modele, a.envoi.variables) : "";
  }
  // 💰 L'avis de commission PAYÉE (13/11/2026) : recomposé depuis la dépense du
  // paiement et ce qu'elle a payé — la même fabrique que l'envoi.
  if (m.wa_modele === "commission_payee") {
    const e = envoiDeCommissionPayee(db || {}, m.depense_id, { tel: m.wa_numero })?.envoi;
    return e ? ligneEnvoiModele(e.modele, e.variables) : "";
  }
  // 🧾 L'avis de décision du DG sur une dépense : recomposé depuis la dépense.
  // Rejetée, son montant est à 0 : celui d'origine vit dans `validation`, et
  // la description porte « ✖ REJETÉE (motif) — » devant (rejeterDepense).
  if (m.wa_modele === "depense_rejetee4" || m.wa_modele === "depense_validee") {
    const dep = (db?.depenses || []).find((x) => x.id === m.depense_id);
    if (!dep) return "";
    const rejet = m.wa_modele === "depense_rejetee4";
    const motif = String(dep.validation?.motif || "");
    const avant = rejet
      ? { ...dep, montant: Number(dep.validation?.montant || 0), description: String(dep.description || "").replace(/^\u2716 REJET\u00c9E \(.*?\) \u2014 /, "") }
      : dep;
    if (rejet && avant.description === avant.categorie) avant.description = "";
    const u = auteurDeLaDepense(db || {}, dep);
    const commun = { employe: u?.nom_complet || u?.nom || m.wa_nom || dep.par, tel: m.wa_numero || u?.tel || "90000000", dep: avant, boutique: libelleCaisse(dep.boutique), fmt, dFR };
    const e = rejet ? envoiDepenseRejetee({ ...commun, motif, suite: suiteRejetDepense(avant) }) : envoiDepenseValidee({ ...commun, suite: suiteValidationDepense(avant) });
    return e ? ligneEnvoiModele(e.modele, e.variables) : "";
  }
  // 💸 L'argent remis directement à quelqu'un : recomposé depuis la dépense.
  if (m.wa_modele === "fonds_remis") {
    const dep = (db?.depenses || []).find((x) => x.id === m.depense_id);
    if (!dep || !dep.paye_a) return "";
    const u = auteurDeLaDepense(db || {}, dep);
    const e = envoiFondsRemis({ dep: { ...dep, paye_a: { ...dep.paye_a, tel: m.wa_numero || dep.paye_a.tel || "90000000" } }, remisPar: remisParDe(u?.nom_complet || u?.nom || dep.par, libelleCaisse(dep.boutique)), fmt, dFR });
    return e ? ligneEnvoiModele(e.modele, e.variables) : "";
  }
  // 📄 L'attestation de fin de contrat : recomposée depuis la marque de la fiche.
  if (m.wa_modele === "attestation_disponible") {
    const u = (db?.users || []).find((x) => x.id === m.attestation_user_id);
    const a = attestationDe(u);
    if (!u || !a) return "";
    const f = momentFermeture(a);
    const e = envoiAttestationDisponible({ employe: u.nom_complet || u.nom, tel: m.wa_numero || u.tel || "90000000", document: nomDocument(a), date: f.date, heure: f.heure });
    return e ? ligneEnvoiModele(e.modele, e.variables) : "";
  }
  // 🆕 L'avis d'un nouveau prospect / client : recomposé depuis sa fiche.
  if (m.wa_modele === "nouveau_contact") {
    const pour = (db?.users || []).find((x) => x.id === m.contact_pour_id);
    const c = contactDepuisRef(db || {}, m);
    if (!pour || !c) return "";
    const e = envoiNouveauContact({ destinataire: pour.nom_complet || pour.nom, tel: m.wa_numero || pour.tel || "90000000", ...c });
    return e ? ligneEnvoiModele(e.modele, e.variables) : "";
  }
  // ✅ L'avis d'une tâche : recomposé depuis la tâche, sur la fiche de la personne.
  if (m.wa_modele === "tache_assignee" || m.wa_modele === "tache_validee") {
    const u = (db?.users || []).find((x) => x.id === m.tache_user_id);
    const t = (u?.taches || []).find((x) => x && x.id === m.tache_id);
    if (!u || !t) return "";
    const commun = { employe: u.nom_complet || u.nom, tel: m.wa_numero || u.tel || "90000000", tache: t };
    const e = m.wa_modele === "tache_assignee" ? envoiTacheAssignee({ ...commun, dFR }) : envoiTacheValidee({ ...commun, par: t.valide_par });
    return e ? ligneEnvoiModele(e.modele, e.variables) : "";
  }
  // 📅 L'annulation d'une réservation : recomposée depuis la réservation annulée.
  if (m.wa_modele === "reservation_annulee") {
    const r = (db?.dettes || []).find((x) => x.id === m.dette_id);
    if (!r) return "";
    const e = envoiReservationAnnulee({ reservation: r, boutique: (db?.boutiques || []).find((b) => b.nom === r.boutique) || {}, fmt, numeroDe: numeroRecuDette, tel: m.wa_numero });
    return e ? ligneEnvoiModele(e.modele, e.variables) : "";
  }
  const idVente = m.vente_id || m.bon_vente_id;
  const vente = (db?.ventes || []).find((v) => v.id === idVente);
  if (!vente) return "";
  const boutique = (db?.boutiques || []).find((b) => b.nom === vente.boutique) || {};
  // 📎 Le reçu de vente AVEC son PDF (19/10/2026) : recomposé par la même
  // déduction que l'envoi (`recuPdfDepuis`, le numéro écrit sur le PDF).
  if (m.wa_modele === "recu_pdf") {
    const p = recuPdfDepuis(envoisRecuDeVente(vente, { boutique })[0], { numero: numeroDuRecuDeVente(db || {}, vente) });
    return p ? ligneEnvoiModele(p.modele, p.variables) : "";
  }
  if (m.wa_modele === "recu_vente" || m.wa_modele === "recu_vente_detail" || m.wa_modele === "recu_depot_chantier") {
    const e = envoisRecuDeVente(vente, { boutique }).find((x) => x.modele === m.wa_modele);
    return e ? ligneEnvoiModele(e.modele, e.variables) : "";
  }
  // ✏️ La remise après-vente : recomposée depuis l'entrée de la vente (son
  // `ref`, posé sur `m.remise_ref`). La dette liée, si elle existe, est
  // relue FRAÎCHE (elle a pu recevoir d'autres mouvements depuis).
  if (m.wa_modele === "remise_apres_vente") {
    const entree = (vente.remises_apres_vente || []).find((x) => x.ref === m.remise_ref);
    if (!entree) return "";
    const dette = entree.dette_id ? (db?.dettes || []).find((d) => d.id === entree.dette_id) : null;
    const e = envoiRemiseApresVente({
      client: vente.client, tel: m.wa_numero || vente.tel, numero: numeroDuRecuDeVente(db || {}, vente),
      montant: entree.montant, motif: entree.motif,
      situation: situationRemiseApresVente({ rembourse: entree.rembourse, moyen: entree.moyen, dette, fmt }),
      boutique, fmt,
    });
    return e ? ligneEnvoiModele(e.modele, e.variables) : "";
  }
  const bon = bonsDeLaVente(db, vente).find((b) => b.numero === m.bon_numero);
  const e = bon ? envoiBon({ bon, boutique, fmt, dFR }) : null;
  return e ? ligneEnvoiModele(e.modele, e.variables) : "";
}
