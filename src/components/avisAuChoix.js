// ============================================================
// components/avisAuChoix.js — L'ADMINISTRATEUR CHOISIT PAR OÙ PART UN AVIS
// (22/12/2026, « virement_salaire, avancement_employe : donner le choix si par
// WhatsApp BMI ou sur téléphone ou annuler »).
//
// Pour l'avis de salaire et l'avis d'avancement, l'administrateur (seul à
// pouvoir écrire de son propre numéro) choisit : le numéro BMI (le modèle, la
// ligne entre dans 📲 WhatsApp), son propre WhatsApp (le texte complet, prêt à
// envoyer — rien dans 📲 WhatsApp, le message ne part pas du numéro BMI), ou
// rien (Annuler). Les autres rôles gardent l'envoi automatique. Un avis est
// annoncé AVANT l'ouverture (la question EST l'annonce).
// Rend "bmi" | "telephone" | "annule".
// ============================================================
import { uChoix, uConfirm } from "./ui";
import { envoyerWhatsApp } from "../lib/core";
import { peutEcrireDeSonNumero } from "../lib/numeroPersonnel";
import { texteAvisAdministratif } from "../lib/whatsappModeles";

export const CHOIX_AVIS_BMI = "📲 Par le WhatsApp BMI (le numéro de l'entreprise)";
export const CHOIX_AVIS_TELEPHONE = "📱 Sur mon téléphone / ordinateur (mon WhatsApp)";

export async function choisirCanalAvis({ envoi, tel, nom, profile, detail = "" }) {
  if (!envoi || !peutEcrireDeSonNumero(profile)) return "bmi";
  const choix = await uChoix(`📲 Avis à ${nom}${detail ? `\n\n${detail}` : ""}\n\nPar où l'envoyer ? (Annuler : aucun avis)`, [CHOIX_AVIS_BMI, CHOIX_AVIS_TELEPHONE]);
  if (choix === CHOIX_AVIS_BMI) return "bmi";
  if (choix === CHOIX_AVIS_TELEPHONE) {
    await envoyerWhatsApp(tel, texteAvisAdministratif(envoi), uConfirm);
    return "telephone";
  }
  return "annule";
}
