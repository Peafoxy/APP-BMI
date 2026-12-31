// ============================================================
// components/recuDepotWhatsapp.js — 📲 LE REÇU DE DÉPÔT CHANTIER, DU NUMÉRO BMI
// (19/12/2026). Écrit UNE fois pour les deux endroits qui l'envoient :
// 💰 Ventes (l'encaissement et le bouton de la ligne) et 🏗 Dépôts chantier
// (« 📲 Renvoyer par WhatsApp », dépôts réceptionnés compris — Timo : « le
// client peut toujours redemander son reçu »).
// Le modèle `recu_depot_chantier` porte un EN-TÊTE DOCUMENT chez YCloud : il
// part TOUJOURS avec le PDF du reçu de dépôt, SANS repli en texte (Meta le
// refuserait). Pas de PDF = rien ne part, et le motif se dit.
// ============================================================
import { envoyerModele, messagesAvecLigneEnvoi, avecDelai, DELAI_PDF_RECU_MS, signalerEnvoiImpossible } from "../whatsapp";
import { envoisRecuDeVente } from "../lib/lignesPrivees";
import { fichierRecuDeVente } from "../lib/impression";
import { peutEcrireDeSonNumero } from "../lib/numeroPersonnel";
import { uAlert, uConfirm } from "./ui";

const fiche = (db, nom) => (db?.boutiques || []).find((b) => b.nom === nom) || {};

// Rend { auto, ... } comme envoyerRecuDuNumeroBmi de 💰 Ventes. `envoi` : le reçu
// déjà fabriqué par l'appelant (sinon refabriqué ici).
export async function envoyerRecuDepotPdf({ db, etat = null, vente, save, profile, envoi = null }) {
  const base = etat || db;
  const bq = fiche(base, vente.boutique);
  const dette = (base.dettes || []).find((d) => d.vente_id === vente.id) || null;
  const e = envoi || envoisRecuDeVente(vente, { boutique: bq, dette: dette || { paye: 0, montant: 0 } })[0];
  if (!e || e.modele !== "recu_depot_chantier") return { auto: false, motif: "Ce reçu n'est pas un reçu de dépôt chantier.", rien: true };
  if (bq.formation || String(vente.tel || "").replace(/\D/g, "").length < 8) return { auto: false, motif: "", rien: true };
  let fichier = null; let lent = false;
  try {
    const r0 = await avecDelai(fichierRecuDeVente(base, vente, bq, base.produits || db.produits), DELAI_PDF_RECU_MS);
    if (r0.hors_delai) lent = true; else fichier = r0.valeur;
  } catch (err) { console.error("PDF du reçu de dépôt :", err); }
  if (!fichier || !fichier.donnees) return { auto: false, motif: lent ? "le PDF du reçu de dépôt n'a pas pu être préparé à temps." : "le PDF du reçu de dépôt n'a pas pu être fabriqué.", pdfLent: lent, envoi: e };
  const rd = await envoyerModele({ tel: vente.tel, modele: e.modele, variables: e.variables, espaceFormation: !!bq.formation, sansRepli: true, fichier });
  if (rd.auto) {
    try {
      save((x) => ({ ...x, messages: messagesAvecLigneEnvoi(x.messages, { profile, tel: vente.tel, nom: vente.client, modele: e.modele, variables: e.variables, ref: { vente_id: vente.id }, envoi: rd }) }));
    } catch (err) { console.error("[whatsapp] ligne du reçu de dépôt :", err); }
    return { auto: true, detail: true, pdf: true, depot: true };
  }
  return { auto: false, motif: rd.motif || "", envoi: e, reseau: !!rd.reseau };
}

// Le geste d'un bouton : une question, l'envoi, puis ce qui s'est passé, dit en
// toutes lettres (jamais un échec silencieux).
export async function renvoyerRecuDepot({ db, vente, save, profile }) {
  if (!vente) { uAlert("La vente de ce dépôt est introuvable sur cet appareil."); return; }
  if (!await uConfirm(`Envoyer le reçu de dépôt N° ${vente.numero} à ${vente.client || "ce client"} (${vente.tel || "sans numéro"}) du numéro WhatsApp BMI, avec son PDF ?`)) return;
  let r;
  try { r = await envoyerRecuDepotPdf({ db, vente, save, profile }); }
  catch (err) { console.error("[whatsapp] reçu de dépôt :", err); r = { auto: false, motif: "Une erreur est survenue pendant l'envoi du numéro BMI." }; }
  if (r.auto) { await uAlert(`✅ Reçu de dépôt chantier N° ${vente.numero} envoyé du numéro BMI à ${vente.client || "ce client"}, avec son PDF.`); return; }
  if (r.rien && !r.motif) { await uAlert(`Ce reçu ne peut pas partir du numéro BMI : ${fiche(db, vente.boutique).formation ? "la boutique est un espace de formation." : "aucun numéro de téléphone n'est noté sur cette vente."}`); return; }
  if (!peutEcrireDeSonNumero(profile)) {
    await signalerEnvoiImpossible({ tel: vente.tel, envoi: r.envoi, motif: r.motif, reessayable: r.reseau || r.reessayable, ligne: { nom: vente.client, ref: { vente_id: vente.id }, ecran: "ventes", boutique: vente.boutique, cible: vente.id }, prevenir: uAlert });
    return;
  }
  await uAlert(`Le reçu n'est pas parti : ${r.motif || "raison inconnue"}.\n\nUn reçu de dépôt ne part qu'avec son PDF : il n'y a pas de version en texte.`);
}
