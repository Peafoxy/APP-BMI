// ============================================================
// lib/impression.js — Génération de documents imprimables : reçu
// client, proforma, bon de ravitaillement, bulletin de paie, et
// message WhatsApp du reçu. printApi vit dans components/ui.jsx
// (liaisons « live » des modules ES — voir le commentaire là-bas).
// ============================================================
import { remisesApresVenteDe, today, dFR, fmt, fmtFcfa, pctRemiseLisible, numeroBulletin, totalVente, brutVente, lignesVente, numeroRecu, numeroRecuDette, titreRecuDette, documentDeVente, telDigits, nomDocument, envoyerWhatsApp, estDepotChantier, numeroDuRecuDeVente, mentionModificationProforma, phraseValiditeProforma } from "./core";
import { TITRE_RECU_DEPOT } from "./depotChantier";
import { TYPE_BON_REPRISE, texteBon } from "./bons";
import { LOGO, CACHET_BMI_DEFAUT } from "./constants";
import { printApi, fichierPdfDepuisHtml } from "../components/ui";
import { paieMois, resteCredit, libelleMoisFR, totalRembourseCredit, estReservation, cumulsPaieAnnee } from "./calculs";
import { genererSVGCode128 } from "./barcode";
import { identiteClient, ligneClient, partieClientContrat } from "./clientEntreprise";
import { libelleRoleEmploye } from "./comptesClients";
import { compteMasque } from "./banques";
import { numeroMasque } from "./carteFidelite";
import { affectationDe } from "./affectation";
import { TITRE_FACTURE_ACHAT, PAIEMENT_CHANTIER } from "./achatsChantier";
import { phraseContrat } from "./contratTravail";
import { civilite } from "./civilite";
import { TITRE_FACTURE_TRAVAUX, TITRE_RELEVE_TRAVAUX, avecInfoTravaux, lignesReleve, montantPrestation, totalArticles, totalAFacturer, LIGNE_PRESTATION } from "./travaux";
import { nomSurDocument, nomSurDocumentDans } from "./nomSurDocument";
import { ficheDeLaLigne } from "./pompes";

// 🏢 29/09/2026 (Timo) : le client d'un reçu — la personne (NOM Prénom), ou
// l'ENTREPRISE qu'elle représente, avec ses coordonnées et « Représentée
// par ». Écrit UNE fois pour le reçu de vente et le reçu d'une dette.
function lignesNomClient(doc) {
  const i = identiteClient(doc);
  if (!i.entreprise) return `<div><b>Nom :</b> ${esc(i.titre || "________________________")}</div>`;
  return `<div><b>Entreprise :</b> ${esc(i.titre)}</div>`
    + (i.coordonnees ? `<div>${esc(i.coordonnees)}</div>` : "")
    + (i.personne ? `<div><b>Représentée par :</b> ${esc(i.personne)}</div>` : "");
}

// 🧾 Le chantier d'un reçu de travaux (10/10/2026, « a ») : la vente ou la
// dette porte `travaux_info` (posé par avecInfoTravaux) ou au moins
// `travaux_id`. Rien pour une vente du comptoir.
const travauxDu = (doc) => doc?.travaux_info || (doc?.travaux_id ? { lieu: doc.travaux_lieu || "", objet: doc.travaux_objet || "" } : null);
function blocTravaux(t) {
  if (!t) return "";
  const lignes = [t.lieu ? `<div><b>Lieu :</b> ${esc(t.lieu)}</div>` : "", t.objet ? `<div><b>Objet :</b> ${esc(t.objet)}</div>` : ""].join("");
  return `<div class="btitre">TRAVAUX</div><div class="client" data-recu-travaux>${lignes || "<div>Travaux réalisés par BMI TOGO</div>"}</div>`;
}

// ============ ÉCHAPPEMENT HTML (partagé par tous les documents) ============
// Une seule définition pour tout le fichier (elle était dupliquée 7 fois).
// Le guillemet double est échappé aussi : sans cela, un nom contenant «"»
// pouvait casser un attribut HTML (ex. alt="...") du document imprimé.
const esc = (x) => String(x ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// ⚠ Bandeau "DOCUMENT DE FORMATION" (demande Timo) : même style visuel que
// le bandeau DUPLICATA existant plus bas, réutilisé pour tout document
// (reçu, PV, contrat, bon...) émis depuis une boutique de formation — pour
// qu'il ne soit JAMAIS confondu avec un vrai document, même si le nom de la
// boutique seul n'est pas assez explicite.
const bandeauFormation = (estFormation) => estFormation
  ? `<div style="text-align:center;font-weight:bold;color:#b45309;border:2px dashed #b45309;border-radius:6px;padding:5px;margin:0 auto 10px;max-width:680px;font-family:Arial">🎓 DOCUMENT DE FORMATION — SANS VALEUR</div>`
  : "";

// Le style du reçu, écrit UNE fois : le reçu de vente, le bon de reprise et
// le bon de retour (14/09/2026) ont la même présentation.
const STYLE_RECU = `
  <style>
  #zone-impression .recu-doc{font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#111;max-width:680px;margin:0 auto}
  #zone-impression .recu-doc .entete{width:100%;border-collapse:collapse}
  #zone-impression .recu-doc .entete td{vertical-align:middle;padding:0 0 8px 0}
  #zone-impression .recu-doc .entete img{max-width:150px;max-height:110px;object-fit:contain}
  #zone-impression .recu-doc .soc{text-align:right;line-height:1.5}
  #zone-impression .recu-doc .soc .nom{font-size:20px;font-weight:bold;color:#1e5a8a}
  #zone-impression .recu-doc .soc .marque{font-size:12px;font-weight:bold;color:#3d8b40}
  #zone-impression .recu-doc h1{text-align:center;font-size:17px;letter-spacing:2px;margin:10px 0 12px;color:#1e5a8a;border-bottom:3px solid #1e5a8a;padding-bottom:8px}
  #zone-impression .recu-doc .meta{display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px;background:#f2f6fa;border:1px solid #d5e2ee;border-radius:6px;padding:8px 10px;margin-bottom:10px}
  #zone-impression .recu-doc .btitre{font-weight:bold;color:#1e5a8a;border-bottom:1px solid #d5e2ee;margin:10px 0 4px;font-size:12px;letter-spacing:1px}
  #zone-impression .recu-doc .client div{padding:2px 0}
  #zone-impression .recu-doc table.articles{width:100%;border-collapse:collapse;margin:10px 0 6px}
  #zone-impression .recu-doc table.articles th{background:#1e5a8a;color:#fff;padding:6px;font-size:11px;text-align:left}
  #zone-impression .recu-doc table.articles th:not(:first-child),#zone-impression .recu-doc table.articles td:not(:first-child){text-align:right}
  #zone-impression .recu-doc table.articles td{border:1px solid #d5e2ee;padding:6px}
  #zone-impression .recu-doc table.articles small.fiche{color:#475569;font-size:10px}
  #zone-impression .recu-doc table.totaux{width:52%;margin-left:auto;border-collapse:collapse}
  #zone-impression .recu-doc table.totaux td{padding:4px 6px}
  #zone-impression .recu-doc table.totaux td:last-child{text-align:right;white-space:nowrap}
  #zone-impression .recu-doc table.totaux tr.total td{border-top:2px solid #1e5a8a;font-weight:bold;font-size:14px;color:#1e5a8a}
  #zone-impression .recu-doc table.totaux tr.reste td{border-top:2px solid #dc2626;font-weight:bold;font-size:14px;color:#dc2626}
  #zone-impression .recu-doc .paiement{margin:12px 0;padding:8px 10px;background:#f2f6fa;border:1px solid #d5e2ee;border-radius:6px}
  #zone-impression .recu-doc .case{margin-right:14px;white-space:nowrap}
  #zone-impression .recu-doc table.sign{width:100%;border-collapse:collapse;margin-top:26px}
  #zone-impression .recu-doc table.sign td{width:33%;text-align:center;font-size:11px;color:#333;padding:0 12px}
  #zone-impression .recu-doc table.sign .ligne{border-top:1px solid #555;padding-top:4px}
  #zone-impression .recu-doc .merci{text-align:center;font-style:italic;color:#555;margin-top:16px;border-top:1px dashed #aaa;padding-top:8px}
  </style>
`;

// 🧾 23/10/2026 : la fiche d'un article (une pompe, un convertisseur, une
// batterie…) se lit SOUS son nom, en petit gris — lue dans le stock au jour
// de l'impression (`ficheDeLaLigne`, lib/pompes.js). Rien sans fiche.
const ligneFiche = (fiche) => (fiche ? `<br><small class="fiche" data-fiche-article>${esc(fiche)}</small>` : "");

// ============ REÇU CLIENT ============
export function imprimerRecu(v, bq = {}, produits = [], { rendre = false, remisesOrigine = [] } = {}) {
  // MODULE GARANTIES : si l'article vendu a une "Garantie boutique"
  // renseignée sur sa fiche produit, on l'ajoute entre parenthèses après le
  // nom — jamais si le champ est vide, pour ne rien changer aux reçus déjà
  // habituels (demande Timo, cahier des charges garanties).
  const garantieBoutiqueDe = (l) => {
    const p = l.produit_id ? produits.find((x) => x.id === l.produit_id) : null;
    return p?.garantie_boutique ? ` (Garantie : ${esc(p.garantie_boutique)})` : "";
  };
  const logo = bq.logo || LOGO;
  const brut = brutVente(v);
  const net = totalVente(v);
  const numero = numeroRecu(v);
  const modes = [
    ["Espèces", /Espèces/i],
    ["Mobile Money", /Mobile Money/i],
    ["Virement", /Virement/i],
    ["Crédit", /Crédit/i],
  ];
  const travaux = travauxDu(v);
  // 🏗 Un devis avec installation encaissé est un DÉPÔT CHANTIER (12/10/2026).
  const depot = !travaux && estDepotChantier(v);
  const casesMode = modes
    .map(([lbl, re]) => `<span class="case">${re.test(v.paiement || "") ? "☑" : "☐"} ${lbl}</span>`)
    .join("");

  const html = `
  ${STYLE_RECU}
  <div class="recu-doc">
    ${bandeauFormation(bq.formation)}
    <table class="entete"><tr>
      <td><img src="${logo}" alt="${esc(v.boutique)}"></td>
      <td class="soc">
        <div class="nom">${esc(v.boutique)}</div>
        <div>${esc(bq.adresse || "Lomé, Togo")}</div>
        ${bq.tel ? `<div>Tél : ${esc(bq.tel)}</div>` : ""}
        <div>Email : ${esc(bq.email || "Bmitogo.info@gmail.com")}</div>
        <div>NIF : 1001790098</div>
        <div>RCCM : TG-LFW-01-2022-A10-01523</div>
      </td>
    </tr></table>

    <h1>${travaux ? TITRE_FACTURE_TRAVAUX : depot ? TITRE_RECU_DEPOT : "REÇU DE VENTE"}</h1>
    ${v.echange_de ? `<div data-mention-echange style="text-align:center;font-size:11px;color:#0f766e;margin:-6px 0 10px">🔄 Échange du reçu n° ${esc(v.echange_de.numero)} (${esc(v.echange_de.ref || "")}) : ${esc((v.echange_de.rendus || []).map((r) => `${r.qte} × ${r.article}`).join(", "))} rendu(s).</div>` : ""}
    ${depot ? `<div data-mention-depot style="text-align:center;font-size:11px;color:#1e5a8a;margin:-6px 0 10px">Somme déposée pour votre chantier : le matériel en sortira au fil de l'installation.</div>` : ""}

    <div class="meta">
      <div><b>${travaux ? "N° de facture (reçu)" : "Numéro de reçu"} :</b> ${numero}</div>
      ${v.numero_avant_collision ? `<div style="font-size:10px;color:#92400e">Annule et remplace le reçu n° ${esc(v.numero_avant_collision)} (renumérotation après saisie hors ligne simultanée — même vente, même montant).</div>` : ""}
      <div><b>Date :</b> ${dFR(v.date)}</div>
      <div><b>Heure :</b> ${esc(v.heure || "—")}</div>
    </div>

    <div class="btitre">CLIENT</div>
    <div class="client">
      ${lignesNomClient(v)}
      <div><b>Téléphone :</b> ${esc(v.tel || "________________________")}</div>
    </div>
    ${blocTravaux(travaux)}

    <table class="articles">
      <thead><tr><th>Description</th><th>Quantité</th><th>Prix Unitaire</th><th>Montant</th></tr></thead>
      <tbody>
        ${lignesVente(v).map((l) => { const rl = Number(l.remise_ligne || 0); const net = Number(l.qte) * Number(l.pu) - rl;
          return `<tr><td>${esc(l.article)}${garantieBoutiqueDe(l)}${ligneFiche(ficheDeLaLigne(l, produits, v.boutique))}${rl > 0 ? `<br><small style="color:#3d8b40">Remise −${fmt(rl)} (prix normal <s>${fmt(Number(l.qte) * Number(l.pu))}</s>)</small>` : ""}</td><td>${l.qte}</td><td>${fmt(l.pu)}</td><td>${fmt(net)}</td></tr>`; }).join("")}
      </tbody>
    </table>

    <table class="totaux">
      <tr><td>Sous-total articles :</td><td>${fmt(brut)}</td></tr>
      <tr><td>Remise${pctRemiseLisible(v)} :</td><td>${v.remise ? "−" + fmt(v.remise) : fmt(0)}</td></tr>
      ${Number(v.rabais || 0) > 0 ? `<tr><td>Rabais commercial${v.commercial ? ` (${esc(v.commercial)})` : ""} :</td><td>−${fmt(v.rabais)}</td></tr>` : ""}
      ${Number(v.frais_installation || 0) > 0 ? `<tr><td>Frais d'installation :</td><td>${fmt(v.frais_installation)}</td></tr>` : ""}
      ${Number(v.frais_transport || 0) > 0 ? `<tr><td>Transport / livraison :</td><td>${fmt(v.frais_transport)}</td></tr>` : ""}
      <tr class="total"><td>TOTAL HT :</td><td>${fmt(net + Number(v.frais_installation || 0) + Number(v.frais_transport || 0))}</td></tr>
      ${v.echange_de ? `<tr><td>Article(s) rendu(s) — reçu n° ${esc(v.echange_de.numero)} :</td><td>−${fmt(Number(v.echange_de.valeur_rendue || v.avoir_echange || 0))}</td></tr><tr class="total"><td>PAYÉ PAR LE CLIENT :</td><td>${fmt(Math.max(0, net + Number(v.frais_installation || 0) + Number(v.frais_transport || 0) - Number(v.avoir_echange || 0)))}</td></tr>${Number(v.echange_de.rendu || 0) > 0 ? `<tr class="reste"><td>RENDU AU CLIENT :</td><td>${fmt(v.echange_de.rendu)}</td></tr>` : ""}` : ""}
      ${[...(v.remises_apres_vente || []).map((r) => ({ ...r, apres: "l'achat" })), ...(remisesOrigine || []).map((r) => ({ ...r, apres: "l'échange" }))].map((r) => `<tr class="remise-apres-vente"><td style="color:#3d8b40">Remise accordée après ${r.apres} (${esc(dFR(r.date))})${r.motif ? ` — ${esc(r.motif)}` : ""} :</td><td style="color:#3d8b40">−${fmt(r.montant)}</td></tr>${Number(r.rembourse || 0) > 0 ? `<tr class="remise-apres-vente"><td style="color:#3d8b40">Rendu au client${r.moyen ? ` (${esc(r.moyen)})` : ""} :</td><td style="color:#3d8b40">${fmt(r.rembourse)}</td></tr>` : ""}`).join("")}
      ${v.echange_de && ((v.remises_apres_vente || []).length || (remisesOrigine || []).length) ? `<tr class="total"><td>NET PAYÉ PAR LE CLIENT :</td><td>${fmt(Math.max(0, net + Number(v.frais_installation || 0) + Number(v.frais_transport || 0) - Number(v.avoir_echange || 0) - [...(v.remises_apres_vente || []), ...(remisesOrigine || [])].reduce((x, r) => x + Number(r.montant || 0), 0)))}</td></tr>` : ""}
      ${v.paiement === "Crédit (dette)" ? `<tr><td>Avance versée :</td><td>${fmt(v.avance || 0)}</td></tr><tr class="reste"><td>RESTE À PAYER :</td><td>${fmt(Math.max(0, net + Number(v.frais_installation || 0) + Number(v.frais_transport || 0) - (Number(v.avance) || 0)))}</td></tr>` : ""}
    </table>

    <div class="paiement"><b>Mode de paiement :</b><br>${casesMode}<div style="margin-top:4px;font-size:11px;color:#555">${esc(v.paiement || "")}</div></div>

    <table class="sign"><tr>
      <td></td>
      <td><div class="ligne">Vendeur${v.par ? ` : ${esc(v.par)}` : ""}${Number(v.rabais || 0) > 0 ? `<br><span style="font-size:10px;color:#666">Rabais de ${esc(v.commercial || "")} : ${fmt(v.rabais)}</span>` : ""}</div></td>
      <td></td>
    </tr></table>

    <div class="merci">${esc(bq.message || "Merci pour votre achat ! / Thank you for your purchase!")}</div>
  </div>`;
  // Mode 2 exemplaires (réglage de la boutique dans Paramètres) : le même
  // reçu deux fois — l'exemplaire client d'abord, puis, sur une nouvelle
  // page, la souche boutique marquée DUPLICATA.
  // 📎 `rendre` (19/10/2026) : la page du reçu, SANS le duplicata de la
  // boutique, pour en faire le PDF du message WhatsApp — rien ne s'imprime.
  if (rendre) return html;
const sortie = bq.recu_duplicata
    ? html +
      `<div class="saut-page" style="break-before:page;page-break-before:always"><div style="text-align:center;font-weight:bold;color:#b45309;border:2px dashed #b45309;border-radius:6px;padding:5px;margin:0 auto 10px;max-width:680px;font-family:Arial">DUPLICATA — EXEMPLAIRE BOUTIQUE</div></div>` +
      html
    : html;
  if (printApi) printApi.open(sortie, nomDocument("Reçu", { client: v.client, numero: v.numero }));
}

// ============ PROFORMA (aperçu avant impression, pas de téléchargement direct) ============
// Même base visuelle que le reçu de vente : titre souligné (pas de pavé plein),
// bandeaux clairs, en-têtes de tableau bleus, total en bordure — sobre à
// l'impression maintenant que les couleurs sortent réellement sur papier.
// ============ REÇU DE VERSEMENT (dette / réservation prépayée) ============
// Émis à CHAQUE versement partiel (demande Timo) : reprend tout l'historique
// des versements déjà faits (celui du jour compris), pas seulement le
// dernier — pour que le client ait toujours, en main, la preuve complète de
// ce qu'il a déjà payé. Quand le versement solde la dette (reste = 0), le
// document devient automatiquement le REÇU DÉFINITIF plutôt qu'un simple
// reçu de versement de plus.
// 14/09/2026 (capture Timo, MR ERIC à 0 F versé titré « REÇU DE VERSEMENT ») :
// tant que rien n'a été encaissé, c'est un REÇU DE DETTE — daté du jour de la
// dette, établi par celui qui l'a saisie, sans historique de versements. Le
// titre vient de la règle `titreRecuDette` (core.js), jamais d'ici.
export function imprimerRecuVersement(d, bq = {}, { rendre = false, produits = [] } = {}) {
  const logo = bq.logo || LOGO;
  const { solde, versement, titre, montantDu, totalVerse, reste } = titreRecuDette(d);
  const paiements = d.paiements || [];
  const dernier = paiements[paiements.length - 1];
  const travaux = travauxDu(d);

  const html = `
  <style>
  #zone-impression .recu-doc{font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#111;max-width:680px;margin:0 auto}
  #zone-impression .recu-doc .entete{width:100%;border-collapse:collapse}
  #zone-impression .recu-doc .entete td{vertical-align:middle;padding:0 0 8px 0}
  #zone-impression .recu-doc .entete img{max-width:150px;max-height:110px;object-fit:contain}
  #zone-impression .recu-doc .soc{text-align:right;line-height:1.5}
  #zone-impression .recu-doc .soc .nom{font-size:20px;font-weight:bold;color:#1e5a8a}
  #zone-impression .recu-doc h1{text-align:center;font-size:17px;letter-spacing:2px;margin:10px 0 12px;color:#1e5a8a;border-bottom:3px solid #1e5a8a;padding-bottom:8px}
  #zone-impression .recu-doc h1.solde{color:#166534;border-bottom-color:#166534}
  #zone-impression .recu-doc .meta{display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px;background:#f2f6fa;border:1px solid #d5e2ee;border-radius:6px;padding:8px 10px;margin-bottom:10px}
  #zone-impression .recu-doc .btitre{font-weight:bold;color:#1e5a8a;border-bottom:1px solid #d5e2ee;margin:10px 0 4px;font-size:12px;letter-spacing:1px}
  #zone-impression .recu-doc .client div{padding:2px 0}
  #zone-impression .recu-doc table.articles{width:100%;border-collapse:collapse;margin:10px 0 6px}
  #zone-impression .recu-doc table.articles th{background:#1e5a8a;color:#fff;padding:6px;font-size:11px;text-align:left}
  #zone-impression .recu-doc table.articles th:not(:first-child),#zone-impression .recu-doc table.articles td:not(:first-child){text-align:right}
  #zone-impression .recu-doc table.articles td{border:1px solid #d5e2ee;padding:6px}
  #zone-impression .recu-doc table.articles small.fiche{color:#475569;font-size:10px}
  #zone-impression .recu-doc table.articles tr.jour td{background:#f2f6fa;font-weight:bold}
  #zone-impression .recu-doc table.totaux{width:60%;margin-left:auto;border-collapse:collapse}
  #zone-impression .recu-doc table.totaux td{padding:4px 6px}
  #zone-impression .recu-doc table.totaux td:last-child{text-align:right;white-space:nowrap}
  #zone-impression .recu-doc table.totaux tr.total td{border-top:2px solid #1e5a8a;font-weight:bold;font-size:14px;color:#1e5a8a}
  #zone-impression .recu-doc table.totaux tr.reste td{border-top:2px solid #dc2626;font-weight:bold;font-size:14px;color:#dc2626}
  #zone-impression .recu-doc table.totaux tr.solde td{border-top:2px solid #166534;font-weight:bold;font-size:14px;color:#166534}
  #zone-impression .recu-doc .bandeau-solde{margin:12px 0;padding:10px;background:#f0fdf4;border:2px solid #166534;border-radius:6px;text-align:center;font-weight:bold;color:#166534;letter-spacing:1px}
  #zone-impression .recu-doc .bandeau-livree{margin:12px 0;padding:10px;background:#eff6ff;border:2px solid #1e5a8a;border-radius:6px;text-align:center;font-weight:bold;color:#1e5a8a;letter-spacing:1px}
  #zone-impression .recu-doc table.sign{width:100%;border-collapse:collapse;margin-top:26px}
  #zone-impression .recu-doc table.sign td{width:33%;text-align:center;font-size:11px;color:#333;padding:0 12px}
  #zone-impression .recu-doc table.sign .ligne{border-top:1px solid #555;padding-top:4px}
  #zone-impression .recu-doc .merci{text-align:center;font-style:italic;color:#555;margin-top:16px;border-top:1px dashed #aaa;padding-top:8px}
  #zone-impression .recu-doc{position:relative}
  #zone-impression .recu-doc .filigrane{position:absolute;top:45%;left:50%;transform:translate(-50%,-50%) rotate(-28deg);font-size:56px;font-weight:900;letter-spacing:6px;color:#dc2626;opacity:0.18;white-space:nowrap;pointer-events:none;z-index:1;user-select:none}
  </style>
  <div class="recu-doc">
    ${bandeauFormation(bq.formation)}
    ${estReservation(d) && d.statut !== "livree" ? `<div class="filigrane">NON LIVRÉ</div>` : ""}
    <table class="entete"><tr>
      <td><img src="${logo}" alt="${esc(d.boutique)}"></td>
      <td class="soc">
        <div class="nom">${esc(d.boutique)}</div>
        <div>${esc(bq.adresse || "Lomé, Togo")}</div>
        ${bq.tel ? `<div>Tél : ${esc(bq.tel)}</div>` : ""}
        <div>Email : ${esc(bq.email || "Bmitogo.info@gmail.com")}</div>
        <div>NIF : 1001790098</div>
        <div>RCCM : TG-LFW-01-2022-A10-01523</div>
      </td>
    </tr></table>

    <h1${solde ? ' class="solde"' : ""}>${titre}</h1>
    ${travaux ? `<div data-mention-travaux style="text-align:center;font-weight:bold;color:#1e5a8a;margin:-6px 0 10px;letter-spacing:1px">${TITRE_FACTURE_TRAVAUX}</div>` : ""}
    ${!travaux && d.depot_chantier ? `<div data-mention-depot style="text-align:center;font-weight:bold;color:#1e5a8a;margin:-6px 0 10px;letter-spacing:1px">${TITRE_RECU_DEPOT}</div>` : ""}

    <div class="meta">
      <div><b>N° de reçu :</b> ${esc(numeroRecuDette(d))}</div>
      ${versement
        ? `<div><b>Date du versement :</b> ${dFR(dernier?.date || d.date)}${dernier?.heure ? ` à ${dernier.heure}` : ""}</div>
      <div><b>Reçu par :</b> ${esc(dernier?.par || d.par || "—")}</div>`
        : `<div><b>Date :</b> ${dFR(d.date)}</div>
      <div><b>Établi par :</b> ${esc(d.par || "—")}</div>`}
    </div>

    <div class="btitre">CLIENT</div>
    <div class="client">
      ${lignesNomClient(d)}
      <div><b>Téléphone :</b> ${esc(d.tel || "________________________")}</div>
      <div><b>Motif :</b> ${travaux ? "Travaux à crédit" : (d.articles && d.articles.length > 0) ? (estReservation(d) ? "Réservation" : "Vente à crédit") : esc(d.motif || "—")}</div>
    </div>
    ${blocTravaux(travaux)}

    ${(d.articles && d.articles.length > 0) ? `
    <div class="btitre">ARTICLES</div>
    <table class="articles">
      <thead><tr><th>Description</th><th>Quantité</th><th>Prix Unitaire</th><th>Montant</th></tr></thead>
      <tbody>
        ${d.articles.map((l) => `<tr><td>${esc(l.nom || l.article || "")}${ligneFiche(ficheDeLaLigne(l, produits, d.boutique_vente || d.boutique))}</td><td>${l.qte}</td><td>${fmt(l.pu)}</td><td>${fmt(Number(l.qte) * Number(l.pu) - Number(l.remise_ligne || 0))}</td></tr>`).join("")}
      </tbody>
    </table>` : ""}

    ${paiements.length > 0 ? `
    <div class="btitre">HISTORIQUE DES VERSEMENTS</div>
    <table class="articles">
      <thead><tr><th>Date</th><th>Moyen</th><th>Reçu par</th><th>Montant</th></tr></thead>
      <tbody>
        ${paiements.map((p, i) => `<tr${p === dernier && i === paiements.length - 1 ? ' class="jour"' : ""}><td>${dFR(p.date)}${p.heure ? ` ${p.heure}` : ""}</td><td>${esc(p.paiement || "—")}</td><td>${esc(p.par || "—")}</td><td>${fmt(p.montant)}</td></tr>`).join("")}
      </tbody>
    </table>` : `
    <div class="btitre">VERSEMENTS</div>
    <div class="client"><div>Aucun versement à ce jour.</div></div>`}

    <table class="totaux">
      <tr><td>Montant total dû :</td><td>${fmt(montantDu)}</td></tr>
      <tr class="${solde ? "solde" : "total"}"><td>Total versé à ce jour :</td><td>${fmt(totalVerse)}</td></tr>
      ${!solde ? `<tr class="reste"><td>RESTE À PAYER :</td><td>${fmt(reste)}</td></tr>` : ""}
    </table>

    ${solde ? `<div class="bandeau-solde">✔ CETTE DETTE EST INTÉGRALEMENT SOLDÉE — AUCUN MONTANT NE RESTE DÛ</div>` : ""}

    ${d.vente_id ? `<div class="bandeau-livree">📦 MARCHANDISE DÉJÀ LIVRÉE${d.date_livraison ? ` LE ${dFR(d.date_livraison)}` : ""}</div>` : ""}

    <table class="sign"><tr>
      <td></td>
      <td><div class="ligne">${versement ? `Reçu par${dernier?.par ? ` : ${esc(dernier.par)}` : ""}` : `Établi par${d.par ? ` : ${esc(d.par)}` : ""}`}</div></td>
      <td></td>
    </tr></table>

    <div class="merci">${esc(bq.message || "Merci pour votre confiance !")}</div>
  </div>`;
  // Même mécanisme de duplicata que le reçu de vente (imprimerRecu) — couvre
  // à la fois les versements sur dette classique ET sur réservation, puisque
  // les deux passent par cette même fonction. Trouvé manquant ici par Timo :
  // le réglage boutique existait déjà, juste jamais branché sur ce reçu-là.
  if (rendre) return html;
const sortie = bq.recu_duplicata
    ? html +
      `<div class="saut-page" style="break-before:page;page-break-before:always"><div style="text-align:center;font-weight:bold;color:#b45309;border:2px dashed #b45309;border-radius:6px;padding:5px;margin:0 auto 10px;max-width:680px;font-family:Arial">DUPLICATA — EXEMPLAIRE BOUTIQUE</div></div>` +
      html
    : html;
  if (printApi) printApi.open(sortie, nomDocument("Reçu", { client: d.client, numero: d.numero }));
}

// ---- Le reçu d'une vente : UN chemin (14/09/2026) ----
// Vente comptant → reçu de vente ; vente à crédit → le reçu de sa dette
// (règle `documentDeVente`, core.js). Ventes ne choisit jamais lui-même.
export function imprimerRecuDeVente(db, v, bq = {}, produits = [], { rendre = false } = {}) {
  // 🧾 Une vente de travaux s'imprime « FACTURE — TRAVAUX » (10/10/2026).
  const vt = avecInfoTravaux(db, v);
  const doc = documentDeVente(db, vt);
  if (doc.type === "dette") return imprimerRecuVersement(avecInfoTravaux(db, estDepotChantier(vt) ? { ...doc.dette, depot_chantier: true } : doc.dette), bq, { rendre, produits });
  // 🧾 09/12/2026 : le reçu d'un ÉCHANGE dit aussi la remise après-vente accordée sur l'ANCIENNE vente depuis l'échange (le cas de MZ AZI : remise de 100 000 sur le reçu 0162, lue sur le reçu 0171).
  const origine = vt.echange_de ? (db?.ventes || []).find((x) => x.id === vt.echange_de.vente_id) : null;
  const remisesOrigine = origine ? remisesApresVenteDe(origine).filter((r) => String(r.date || "") >= String(vt.date || "")) : [];
  return imprimerRecu(vt, bq, produits, { rendre, remisesOrigine });
}

// ---- 📎 LE PDF DU REÇU, POUR LE MESSAGE WHATSAPP (19/10/2026, « B a ») ----
// La MÊME page que le reçu imprimé (jamais une seconde mise en page), rendue
// en PDF comme « 📤 Partager » — `fichierPdfDepuisHtml` (components/ui.jsx).
export function fichierRecuDeVente(db, v, bq = {}, produits = []) {
  return fichierPdfDepuisHtml(imprimerRecuDeVente(db, v, bq, produits, { rendre: true }), nomDocument("Reçu", { client: v.client, numero: numeroDuRecuDeVente(db, v) }));
}
export function fichierRecuVersement(d, bq = {}, produits = []) {
  return fichierPdfDepuisHtml(imprimerRecuVersement(d, bq, { rendre: true, produits }), nomDocument("Reçu", { client: d.client, numero: numeroRecuDette(d) }));
}

// ============ 🧾 LE RELEVÉ DES TRAVAUX (10/10/2026, « b ») ============
// Avant de facturer, ce que BMI a posé chez le client et le total à venir,
// pour qu'il vérifie. Ce n'est PAS une facture : aucun numéro de reçu, rien
// d'encaissé, rien de compté — le document le dit en toutes lettres. Ni prix
// d'achat ni marge : c'est le papier du client.
// ---- 🏗 LA FACTURE D'ACHAT POUR LE CHANTIER (Timo, 11/10/2026, « A a ») ----
// Le matériel que la gérante remet aux techniciens pour un chantier : prix de
// la boutique, remises comme au comptoir, « Payé par le dépôt chantier ». Un
// document INTERNE (point 4) : jamais envoyé au client, aucun tiroir touché.
// `argent` = argentDuChantier après cet achat (couvert / en attente).
export function imprimerAchatChantier(achat, chantier, bq = {}, argent = null) {
  const logo = bq.logo || LOGO;
  const lignes = achat.lignes || [];
  const avecRemise = lignes.some((l) => Number(l.remise_ligne || 0) > 0);
  const brut = lignes.reduce((s, l) => s + Number(l.qte || 0) * Number(l.pu || 0) - Number(l.remise_ligne || 0), 0);
  const total = Math.max(0, Math.round(brut - Number(achat.remise || 0)));
  const nom = `${chantier.prenom ? `${chantier.prenom} ` : ""}${chantier.nom || ""}`.trim();
  const c = argent && argent.couverture ? argent.couverture.get(achat.id) : null;
  const html = `
  ${STYLE_RECU}
  <div class="recu-doc" data-facture-achat-chantier>
    ${bandeauFormation(bq.formation)}
    <table class="entete"><tr>
      <td><img src="${logo}" alt="${esc(achat.boutique)}"></td>
      <td class="soc">
        <div class="nom">${esc(achat.boutique)}</div>
        <div>${esc(bq.adresse || "Lomé, Togo")}</div>
        ${bq.tel ? `<div>Tél : ${esc(bq.tel)}</div>` : ""}
      </td>
    </tr></table>

    <h1>${esc(TITRE_FACTURE_ACHAT)} ${esc(nom.toUpperCase())}</h1>
    <div style="text-align:center;font-size:11px;color:#92400e;margin:-6px 0 10px" data-achat-interne>Document interne : le matériel remis pour ce chantier. Rien n'est encaissé, rien n'entre dans le tiroir.</div>

    <div class="meta">
      <div><b>N° :</b> ${esc(achat.numero)}</div>
      <div><b>Date :</b> ${dFR(achat.date)}${achat.heure ? ` à ${esc(achat.heure)}` : ""}</div>
    </div>

    <div class="btitre">CHANTIER</div>
    <div class="client">
      <div><b>Client :</b> ${esc(nom || "—")}</div>
      ${chantier.tel ? `<div><b>Téléphone :</b> ${esc(chantier.tel)}</div>` : ""}
      ${chantier.localisation ? `<div><b>Lieu :</b> ${esc(chantier.localisation)}</div>` : ""}
    </div>

    <table class="articles">
      <thead><tr><th>Description</th><th>Quantité</th><th>Prix Unitaire</th>${avecRemise ? "<th>Remise</th>" : ""}<th>Montant</th></tr></thead>
      <tbody>
        ${lignes.map((l) => `<tr><td>${esc(l.article)}</td><td>${l.qte}</td><td>${fmt(l.pu)}</td>${avecRemise ? `<td>${Number(l.remise_ligne || 0) > 0 ? `−${fmt(l.remise_ligne)}` : "—"}</td>` : ""}<td>${fmt(Number(l.qte || 0) * Number(l.pu || 0) - Number(l.remise_ligne || 0))}</td></tr>`).join("")}
      </tbody>
    </table>

    <table class="totaux">
      ${Number(achat.remise || 0) > 0 ? `<tr><td>Sous-total :</td><td>${fmt(brut)}</td></tr><tr><td>Remise${pctRemiseLisible(achat)} :</td><td>−${fmt(achat.remise)}</td></tr>` : ""}
      <tr class="total"><td>TOTAL :</td><td>${fmt(total)}</td></tr>
      <tr><td>Paiement :</td><td>${esc(PAIEMENT_CHANTIER)}</td></tr>
      ${c ? `<tr><td>Réglé par l'argent du chantier :</td><td>${fmt(c.couvert)}</td></tr>${c.enAttente > 0 ? `<tr><td class="reste">⏳ En attente du chantier :</td><td class="reste" data-achat-en-attente>${fmt(c.enAttente)}</td></tr>` : ""}` : ""}
    </table>
    ${c && c.enAttente > 0 ? `<div style="font-size:11px;color:#92400e;margin:6px 0" data-achat-phrase-attente>Le client n'a pas encore payé assez pour ce matériel : son prochain versement le réglera d'abord.</div>` : ""}

    <table class="sign"><tr>
      <td><div class="ligne">Remis par : ${esc(nomSurDocument(achat.par, achat.par_id))}</div></td>
      <td></td>
      <td><div class="ligne">Reçu par (technicien)</div></td>
    </tr></table>
  </div>`;
  if (printApi) printApi.open(html, nomDocument("Facture d'achat chantier", { client: nom, numero: achat.numero }));
}

export function imprimerReleveTravaux(c, bq = {}, auteur = "", aujourdhui = today()) {
  const logo = bq.logo || LOGO;
  const prestation = montantPrestation(c);
  const p = c.prestation || {};
  const lignes = lignesReleve(c);
  // 🏷 La colonne Remise n'apparaît que si une ligne en porte une (10/10/2026).
  const avecRemise = lignes.some((l) => l.remise > 0);
  const html = `
  ${STYLE_RECU}
  <div class="recu-doc" data-releve-travaux>
    ${bandeauFormation(bq.formation)}
    <table class="entete"><tr>
      <td><img src="${logo}" alt="${esc(c.boutique)}"></td>
      <td class="soc">
        <div class="nom">${esc(c.boutique)}</div>
        <div>${esc(bq.adresse || "Lomé, Togo")}</div>
        ${bq.tel ? `<div>Tél : ${esc(bq.tel)}</div>` : ""}
        <div>Email : ${esc(bq.email || "Bmitogo.info@gmail.com")}</div>
        <div>NIF : 1001790098</div>
        <div>RCCM : TG-LFW-01-2022-A10-01523</div>
      </td>
    </tr></table>

    <h1>${TITRE_RELEVE_TRAVAUX}</h1>
    <div style="text-align:center;font-size:11px;color:#92400e;margin:-6px 0 10px" data-releve-pas-facture>Ce relevé n'est pas une facture : rien n'est encaissé. La facture et son numéro vous seront remis au paiement.</div>

    <div class="meta">
      <div><b>Date :</b> ${dFR(aujourdhui)}</div>
      <div><b>Travaux ouverts le :</b> ${dFR(c.date)}</div>
    </div>

    <div class="btitre">CLIENT</div>
    <div class="client">
      <div><b>Nom :</b> ${esc(`${c.nom || ""} ${c.prenom || ""}`.trim() || "________________________")}</div>
      <div><b>Téléphone :</b> ${esc(c.tel || "________________________")}</div>
    </div>
    ${blocTravaux({ lieu: c.adresse || "", objet: c.description || "" })}

    <table class="articles">
      <thead><tr><th>Description</th><th>Quantité</th><th>Prix Unitaire</th>${avecRemise ? "<th>Remise</th>" : ""}<th>Montant</th></tr></thead>
      <tbody>
        ${lignes.length ? lignes.map((l) => `<tr><td>${esc(l.nom)}</td><td>${l.qte}</td><td>${fmt(l.pu)}</td>${avecRemise ? `<td data-releve-remise>${l.remise > 0 ? `−${fmt(l.remise)}` : "—"}</td>` : ""}<td>${fmt(l.montant)}</td></tr>`).join("") : `<tr><td colspan="${avecRemise ? 5 : 4}">Aucun article pour l'instant.</td></tr>`}
      </tbody>
    </table>

    <table class="totaux">
      <tr><td>Total articles :</td><td>${fmt(totalArticles(c))}</td></tr>
      ${prestation > 0 ? `<tr><td>${esc(LIGNE_PRESTATION)}${p.mode === "pct" && Number(p.valeur) > 0 ? ` (${p.valeur} %)` : ""} :</td><td>${fmt(prestation)}</td></tr>` : ""}
      <tr class="total"><td>TOTAL À FACTURER :</td><td>${fmt(totalAFacturer(c))}</td></tr>
    </table>

    <table class="sign"><tr>
      <td></td>
      <td><div class="ligne">Établi par${auteur ? ` : ${esc(nomSurDocument(auteur))}` : ""}</div></td>
      <td></td>
    </tr></table>

    <div class="merci">Merci de votre confiance ! BMI TOGO</div>
  </div>`;
  if (printApi) printApi.open(html, nomDocument("Relevé des travaux", { client: `${c.nom || ""} ${c.prenom || ""}`.trim() }));
}

// ⚠ 26/09/2026 : la proforma lit la fiche de la boutique (`bq`), comme le
// reçu — adresse, téléphone, e-mail. Sans fiche, l'en-tête d'avant.
export function imprimerProforma(p, logo, estFormation = false, bq = {}) {
  // ✏️ 13/11/2026 (Timo, « C oui ») : une proforma MODIFIÉE garde sa date
  // d'origine et le DIT (lib/core.js, la même phrase que le PDF).
  const modifiee = mentionModificationProforma(p);
  const validite = phraseValiditeProforma(p);
  const html = `
  <style>
  #zone-impression .prf-doc{font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#111;max-width:680px;margin:0 auto}
  #zone-impression .prf-doc .entete{width:100%;border-collapse:collapse}
  #zone-impression .prf-doc .entete td{vertical-align:middle;padding:0 0 8px 0}
  #zone-impression .prf-doc .entete img{max-width:150px;max-height:110px;object-fit:contain}
  #zone-impression .prf-doc .soc{text-align:right;line-height:1.5}
  #zone-impression .prf-doc .soc .nom{font-size:20px;font-weight:bold;color:#1e5a8a}
  #zone-impression .prf-doc .soc .legal{font-size:10px;color:#777}
  #zone-impression .prf-doc h1{text-align:center;font-size:17px;letter-spacing:2px;margin:10px 0 12px;color:#1e5a8a;border-bottom:3px solid #1e5a8a;padding-bottom:8px}
  #zone-impression .prf-doc .meta{display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px;background:#f2f6fa;border:1px solid #d5e2ee;border-radius:6px;padding:8px 10px;margin-bottom:10px}
  #zone-impression .prf-doc .modifiee{color:#b45309;font-weight:bold;margin:-4px 0 10px}
  #zone-impression .prf-doc .btitre{font-weight:bold;color:#1e5a8a;border-bottom:1px solid #d5e2ee;margin:10px 0 4px;font-size:12px;letter-spacing:1px}
  #zone-impression .prf-doc .client div{padding:2px 0}
  #zone-impression .prf-doc table.articles{width:100%;border-collapse:collapse;margin:10px 0 6px}
  #zone-impression .prf-doc table.articles th{background:#1e5a8a;color:#fff;padding:6px;font-size:11px;text-align:left}
  #zone-impression .prf-doc table.articles th:not(:first-child),#zone-impression .prf-doc table.articles td:not(:first-child){text-align:right}
  #zone-impression .prf-doc table.articles td{border:1px solid #d5e2ee;padding:6px}
  #zone-impression .prf-doc table.articles small.fiche{color:#475569;font-size:10px}
  #zone-impression .prf-doc table.totaux{width:52%;margin-left:auto;border-collapse:collapse}
  #zone-impression .prf-doc table.totaux td{padding:6px}
  #zone-impression .prf-doc table.totaux tr.total td{border-top:2px solid #1e5a8a;font-weight:bold;font-size:14px;color:#1e5a8a}
  #zone-impression .prf-doc .mentions{margin-top:16px;font-size:10px;color:#555;font-style:italic;text-align:center;border-top:1px dashed #aaa;padding-top:8px}
  </style>
  <div class="prf-doc">
    ${bandeauFormation(estFormation)}
    <table class="entete"><tr>
      <td><img src="${logo}" alt="BMI" /></td>
      <td class="soc"><div class="nom">${esc((bq && bq.nom) || "BMI TOGO")}</div><div>${esc((bq && bq.adresse) || "Lomé, Togo")}</div>${bq && bq.nom ? `<div>${[bq.tel ? `Tél : ${esc(bq.tel)}` : "", `Email : ${esc(bq.email || "Bmitogo.info@gmail.com")}`].filter(Boolean).join(" · ")}</div>` : ""}<div class="legal">NIF : 1001790098 · RCCM : TG-LFW-01-2022-A10-01523</div></td>
    </tr></table>
    <h1>FACTURE PROFORMA</h1>
    <div class="meta">
      <div><b>N° :</b> ${esc(p.numero)}</div>
      <div><b>Date :</b> ${esc(p.date)}</div>
      ${p.boutique ? `<div><b>Boutique :</b> ${esc(p.boutique)}</div>` : ""}
      ${p.par ? `<div><b>Établi par :</b> ${esc(p.par)}</div>` : ""}
    </div>
    ${modifiee ? `<div class="modifiee" data-proforma-modifiee-doc>${esc(modifiee)}</div>` : ""}
    <div class="btitre">CLIENT</div>
    <div class="client">
      <div><b>${esc(identiteClient(p).titre || "—")}</b></div>
      ${identiteClient(p).coordonnees ? `<div>${esc(identiteClient(p).coordonnees)}</div>` : ""}
      ${identiteClient(p).represente ? `<div>${esc(identiteClient(p).represente)}</div>` : ""}
      ${p.tel ? `<div>Tél : ${esc(p.tel)}</div>` : ""}
    </div>
    <table class="articles">
      <thead><tr><th>Article</th><th>Qté</th><th>Prix unitaire</th><th>Total</th></tr></thead>
      <tbody>
        ${p.lignes.map((l) => { const rl = Number(l.remise_ligne || 0);
          return `<tr><td>${esc(l.article)}${ligneFiche(l.fiche)}${rl > 0 ? `<br><small style="color:#3d8b40">Remise −${fmt(rl)} (prix normal <s>${fmt(Number(l.qte) * Number(l.pu))}</s>)</small>` : ""}</td><td>${l.qte}</td><td>${fmt(l.pu)}</td><td>${fmt(l.total)}</td></tr>`; }).join("")}
      </tbody>
    </table>
    <table class="totaux">
      ${Number(p.remise_montant || 0) > 0 ? `<tr><td>Sous-total</td><td style="text-align:right">${fmt(p.sous_total)}</td></tr>
      <tr><td style="color:#3d8b40">Remise${pctRemiseLisible(p)}</td><td style="text-align:right;color:#3d8b40">-${fmt(p.remise_montant)}</td></tr>` : ""}
      <tr class="total"><td>TOTAL</td><td style="text-align:right">${fmtFcfa(p.total)}</td></tr>
    </table>
    <div class="mentions">
      Ce document est une facture proforma : il constitue une offre de prix et n'a pas de valeur comptable.<br>
      Il ne vaut pas reçu de paiement. Prix indicatifs, susceptibles de variation.${validite ? ` ${esc(validite)}` : ""}
    </div>
  </div>`;
  if (printApi) printApi.open(html, nomDocument("Proforma", { client: p.client, numero: p.numero }));
}

// ============ CONTRAT DE RÉCEPTION DE PRESTATION ============
// Même base visuelle que la proforma/le reçu. Le montant est le VRAI total
// de la vente d'origine (équipements + installation), pas seulement les
// frais d'installation — demande Timo. La signature (image, écrite par la
// page bmitogo.com au moment où le client signe) est intégrée si présente ;
// sinon la zone reste vide (contrat pas encore signé, ou réception forcée
// sans signature — cas exceptionnel, déjà signalé par ailleurs sur la fiche).
// ============ PROCÈS-VERBAL DE RÉCEPTION (ex-"imprimerContrat" — mal
// nommé à l'origine, corrigé sur demande de Timo : ce document constate la
// RÉCEPTION en fin de chantier, ce n'est pas le contrat signé avant
// travaux). Enrichi du matériel posé (avec numéros de série si connus,
// déjà saisi sur la fiche du chantier — jamais affiché avant) et du chef
// d'équipe qui l'a constaté. ============
export function imprimerPV(c, db) {
  const vente = db.ventes.find((v) => v.id === c.vente_id);
  const montant = vente ? totalVente(vente) : Number(c.frais_installation || 0);
  // ⚠ Boutique du chantier (demande Timo — bandeau formation) : via la
  // vente si elle existe, sinon via la dette liée (chantier "pose seule",
  // qui n'a ni commande ni vente — voir la chaîne établie ailleurs).
  const detteC = c.dette_id ? (db.dettes || []).find((x) => x.id === c.dette_id) : null;
  const boutiqueDuChantier = vente?.boutique || detteC?.boutique;
  const estFormationPv = (db.boutiques || []).find((b) => b.nom === boutiqueDuChantier)?.formation;
  const avenant = c.avenant_statut === "signe";
  const chef = (c.equipe || []).find((e) => e.chef);
  const chefCompte = chef ? (db.users || []).find((u) => u.nom === chef.nom) : null;
  const cachet = (db.boutiques || []).find((b) => b.cachet_bmi)?.cachet_bmi || CACHET_BMI_DEFAUT;
  // Identification du projet (Timo, après relecture ChatGPT) : relie le PV
  // au reste du dossier — n° de vente/facture, et n° du contrat
  // d'installation signé avant travaux, retrouvé via la chaîne
  // vente → commande → devis (aucun champ direct, jamais construit avant).
  const commande = vente?.commande_id ? (db.commandes || []).find((cm) => cm.id === vente.commande_id) : null;
  const devisOrigine = commande?.devis_id
    ? (db.users || []).flatMap((u) => u.devis || []).find((d) => d.id === commande.devis_id)
    : null;
  const dateSignature = avenant ? c.avenant_date_signature : (c.contrat_date_signature || c.contrat_force_le);
  const heureSignature = dateSignature && dateSignature.includes("T") ? dateSignature.slice(11, 16) : "";
  const html = `
  <style>
  #zone-impression .ctr-doc{font-family:Arial,Helvetica,sans-serif;font-size:11.5px;color:#111;max-width:680px;margin:0 auto;line-height:1.45}
  #zone-impression .ctr-doc .entete{width:100%;border-collapse:collapse}
  #zone-impression .ctr-doc .entete td{vertical-align:middle;padding:0 0 6px 0}
  #zone-impression .ctr-doc .entete img{max-width:130px;max-height:90px;object-fit:contain}
  #zone-impression .ctr-doc .soc{text-align:right;line-height:1.4}
  #zone-impression .ctr-doc .soc .nom{font-size:18px;font-weight:bold;color:#1e5a8a}
  #zone-impression .ctr-doc h1{text-align:center;font-size:15px;letter-spacing:1.5px;margin:6px 0 10px;color:#1e5a8a;border-bottom:3px solid #1e5a8a;padding-bottom:6px}
  #zone-impression .ctr-doc .art{margin:7px 0}
  #zone-impression .ctr-doc .art b{color:#1e5a8a}
  #zone-impression .ctr-doc .etat{background:#f2f6fa;border:1px solid #d5e2ee;border-radius:6px;padding:6px 9px;margin:6px 0}
  #zone-impression .ctr-doc .reserve{color:#b91c1c;font-weight:bold}
  /* ⚠ Signature en TABLEAU plutôt qu'en flexbox — même choix que l'en-tête
     ci-dessus, plus fiable à l'impression réelle (Timo a signalé le cachet
     absent du document imprimé — le tableau ne dépend d'aucun calcul de
     largeur flexible qui pourrait être mal interprété par le moteur
     d'impression). page-break-inside:avoid garde toute la ligne de
     signature ensemble, jamais coupée entre deux pages. */
  #zone-impression .ctr-doc .sig3{width:100%;border-collapse:collapse;margin-top:14px;page-break-inside:avoid;break-inside:avoid}
  #zone-impression .ctr-doc .sig3 td{vertical-align:bottom;text-align:center;font-size:11px;padding:0}
  #zone-impression .ctr-doc .sig3-head{font-weight:bold;margin-bottom:4px}
  #zone-impression .ctr-doc .sig3 td:first-child{width:150px}
  #zone-impression .ctr-doc .sig3 td:nth-child(2){width:110px;padding-right:30px}
  #zone-impression .ctr-doc .sig3-col img.signature{max-height:50px;display:block;margin:5px auto 2px}
  #zone-impression .ctr-doc .sig3-col .ligne{border-top:1px solid #333;padding-top:4px;margin-top:4px}
  #zone-impression .ctr-doc .sig3-cachet img{max-width:110px;opacity:0.9}
  #zone-impression .ctr-doc .mentions{margin-top:10px;font-size:9.5px;color:#555;font-style:italic;text-align:center;border-top:1px dashed #aaa;padding-top:6px}
  </style>
  <div class="ctr-doc">
    ${bandeauFormation(estFormationPv)}
    <table class="entete"><tr>
      <td><img src="${LOGO}" alt="BMI" /></td>
      <td class="soc"><div class="nom">BMI TOGO</div><div>Lomé, Togo</div><div>NIF : 1001790098</div><div>RCCM : TG-LFW-01-2022-A10-01523</div></td>
    </tr></table>
    <h1>${avenant ? "AVENANT AU PROCÈS-VERBAL DE RÉCEPTION" : "PROCÈS-VERBAL DE RÉCEPTION"}${c.contrat_numero ? ` N° ${esc(c.contrat_numero)}` : ""}</h1>

    <div class="art">Entre <b>BMI Togo</b> (Les Bâtiments Modernes et Intelligents), NIF 1001790098, RCCM TG-LFW-01-2022-A10-01523, ci-après « le Prestataire »,<br>
    Et <b>${esc(c.prenom)} ${esc(c.nom)}</b>${c.tel ? `, tél. ${esc(c.tel)}` : ""}, ci-après « le Client »,</div>

    ${avenant ? `
    <div class="art"><b>Objet.</b> Le présent avenant constate que les réserves émises lors de la réception initiale (contrat N° ${esc(c.contrat_numero || "—")}) ont été corrigées par le Prestataire, à savoir : <i>${esc(c.contrat_reserve_texte || "—")}</i>. En signant, le Client confirme la réception définitive, sans réserve, de la prestation.</div>
    ` : `
    <div class="art"><b>Article 1 — Objet.</b> Le présent procès-verbal constate la réception, par le Client, des travaux de <b>${esc(c.type_installation)}</b> réalisés à l'adresse suivante : <b>${esc(c.adresse_contrat || "—")}</b>, pour un montant total de <b>${fmtFcfa(montant)}</b>.
    <div style="margin-top:6px;font-size:11px;color:#555">Identification du dossier — ${devisOrigine?.contrat_numero ? `N° du contrat d'installation : ${esc(devisOrigine.contrat_numero)} · ` : ""}${vente?.numero ? `N° de facture : ${esc(vente.numero)}` : "N° de facture : —"}</div></div>
    <div class="art"><b>Article 2 — Matériel installé${c.pose_seule ? " (fourni par le Client)" : ""}.</b> ${(c.materiel || []).length > 0
      ? `<ul style="margin:6px 0 0 18px;padding:0">${c.materiel.map((m) => `<li>${esc(m.nom)} — quantité : ${esc(m.qte)}${m.serie ? ` — N° de série : ${esc(m.serie)}` : ""}</li>`).join("")}</ul>`
      : "Liste du matériel non renseignée."}${c.pose_seule ? `<div style="margin-top:6px;font-size:11px;color:#555">Ce matériel a été fourni par le Client — BMI Togo n'assure que la pose (voir Article 6 du contrat de prestation de pose).</div>` : ""}${chef ? `<div style="margin-top:6px;font-size:11px;color:#555">Constaté par ${esc(chef.nom)}, chef d'équipe.</div>` : ""}</div>
    <div class="art etat"><b>Article 3 — État de la réception.</b> ${c.contrat_reserve_texte
      ? `Le Client accepte les travaux <span class="reserve">avec les réserves suivantes</span>, que le Prestataire s'engage à corriger${c.reserves_delai ? ` avant le <b>${dFR(c.reserves_delai)}</b>` : " dans un délai raisonnable"} : <i>${esc(c.contrat_reserve_texte)}</i>.`
      : "Le Client reconnaît que les travaux sont entièrement achevés conformément au devis accepté, testés en sa présence, et réceptionnés <b>sans réserve</b>."} Les documents remis (fiches techniques, consignes d'utilisation et de sécurité) ont été transmis au Client, conformément à l'Article 2 du contrat d'installation.</div>
    <div class="art"><b>Article 4 — Garantie.</b> Le Prestataire garantit les équipements installés contre tout défaut de fabrication ou d'installation pour une durée de <b>${esc(c.garantie_mois || "24")} mois</b> à compter de la date de signature, hors usure normale, mauvaise utilisation, ou intervention d'un tiers non autorisé.</div>
    <div class="art"><b>Article 5 — Transfert de responsabilité.</b> À compter de la signature du présent procès-verbal, l'installation est réputée réceptionnée. La garde, l'utilisation et l'entretien de l'installation sont transférés au Client, sous réserve des garanties prévues à l'Article 4.</div>
    <div class="art"><b>Article 6 — Signature.</b> En signant ci-dessous, le Client reconnaît avoir vérifié la conformité des travaux et accepte les termes du présent procès-verbal.</div>
    `}

    <div class="art">Fait à Lomé, le ${dFR(dateSignature)}${heureSignature ? ` à ${heureSignature}` : ""}.${!avenant && c.date_entretien ? ` Prochain entretien recommandé : ${dFR(c.date_entretien)}.` : ""}</div>

    <table class="sig3"><tr>
      <td class="sig3-col">
        <div class="sig3-head">POUR BMI</div>
        Chef d'équipe
        ${chefCompte?.signature_personnelle ? `<img class="signature" src="${chefCompte.signature_personnelle}" alt="Signature" />` : "<br><br>"}
        <div class="ligne">${chef ? esc(nomSurDocumentDans(chefCompte ? [chefCompte] : [], chef.nom, chefCompte?.id)) : "Nom du chef d'équipe"}</div>
      </td>
      <td class="sig3-cachet">
        <img src="${cachet}" alt="Cachet BMI Togo" />
      </td>
      <td class="sig3-col">
        <div class="sig3-head">LE CLIENT</div>
        ${c.contrat_force_par
          ? `<div style="color:#b91c1c;font-weight:bold;font-size:10px">⚠ Réceptionné sans signature<br>(forcé par ${esc(nomSurDocument(c.contrat_force_par))})</div>`
          : (avenant ? c.avenant_signature : c.contrat_signature)
            ? `<img class="signature" src="${avenant ? c.avenant_signature : c.contrat_signature}" alt="Signature" />`
            : "<br><br>(en attente)"}
        <div class="ligne">${esc(c.prenom)} ${esc(c.nom)}</div>
      </td>
    </tr></table>

    <div class="mentions">Document généré automatiquement — BMI-Gestion-Boutiques.</div>
  </div>`;
  if (printApi) printApi.open(html, nomDocument(avenant ? "Avenant" : "PV", { client: `${c.nom || ""} ${c.prenom || ""}`, numero: c.contrat_numero }));
}

// ============ CONTRAT D'INSTALLATION (avant travaux, lu+signé à la
// validation du devis) — distinct du imprimerContrat ci-dessus, qui sert
// le PROCÈS-VERBAL DE RÉCEPTION (fin de chantier). Même style visuel que
// les autres documents, mêmes 8 articles que ceux lus/signés dans
// EspaceClient.jsx — permet au client de retélécharger son contrat depuis
// son espace, à tout moment après signature (demande Timo). ============
// Le texte du contrat, tel qu'il s'imprime — aussi affiché à l'écran du
// vendeur quand le client signe en boutique (TousLesDevis), pour ne pas
// avoir une TROISIÈME copie du contrat.
export function htmlContratInstallation(d, db) {
  const client = (db.users || []).find((u) => (u.devis || []).some((x) => x.id === d.id));
  // Cachet BMI Togo (2.99.29) : un seul cachet pour toute l'entreprise, quel
  // que soit l'initiateur — stocké sur chaque boutique (broadcast), comme
  // l'image d'accueil de l'écran de connexion. Signature de l'initiateur :
  // retrouvée via d.par (le nom saisi sur le devis) plutôt que par id, car
  // c'est déjà ainsi que le devis identifie qui l'a créé.
  // Cachet BMI Togo : celui uploadé par l'admin (Paramètres) a priorité s'il
  // existe, sinon le VRAI cachet extrait du modèle Word fourni par Timo sert
  // de valeur par défaut — l'app a donc toujours un cachet correct, sans
  // dépendre d'un upload préalable.
  const cachet = (db.boutiques || []).find((b) => b.cachet_bmi)?.cachet_bmi || CACHET_BMI_DEFAUT;
  const initiateur = (db.users || []).find((u) => u.nom === d.par);
  // ⚠ Boutique du contrat (demande Timo — bandeau formation) : celle de la
  // personne qui a créé le devis (initiateur), faute d'un champ boutique
  // direct sur le devis lui-même avant toute vente.
  const estFormationContrat = (db.boutiques || []).find((b) => b.nom === initiateur?.boutique)?.formation;
  // Libellé du rôle affiché à la place de "Pour BMI Togo" — demande Timo sur
  // la base d'un vrai modèle Word qu'il a fourni ("Le (rôle de l'initiateur
  // du devis)"). Rôles pouvant initier un devis, cf. ONGLETS_ROLE.
  const LIBELLE_ROLE_CONTRAT = { commercial: "Le Commercial", vendeur: "Le Vendeur", technicien: "Le Technicien", technicien_bmi: "Le Technicien", gerant: "Le Gérant", admin: "L'Administrateur", resp_commercial: "Le Responsable Commercial" };
  const libelleRoleInitiateur = LIBELLE_ROLE_CONTRAT[initiateur?.role] || "Pour BMI Togo";
  const garanties = (d.panier || [])
    .map((l) => (db.produits || []).find((p) => p.id === l.produit_id))
    .filter((p) => p?.garantie_fabricant)
    .map((p) => `${esc(p.nom)} : garantie fabricant ${esc(p.garantie_fabricant)}${p.conditions_garantie ? ` (${esc(p.conditions_garantie)})` : ""}`);
  // Liste complète des équipements du devis (pas seulement ceux garantis) —
  // pour l'Article 1, périmètre exact de la prestation (relecture ChatGPT,
  // demande Timo). Reprend le panier tel quel, comme le fait déjà le PV
  // pour le matériel réellement posé.
  const listeEquipements = (d.panier || []).map((l) => `${esc(l.article)} — quantité : ${esc(l.qte)}`);
  // ⚠ "Pose seule" (2.99.97) : le panier peut contenir du matériel VENDU
  // par BMI en plus de la pose (ex. disjoncteurs) — l'Article 1 disait à
  // tort "aucun équipement fourni" même dans ce cas (signalé par Timo).
  // Séparé du reste du panier via la catégorie "Installation" (= la ligne
  // de pose elle-même, jamais un vrai équipement).
  const equipementsBMI = (d.panier || []).filter((l) => l.categorie !== "Installation");
  const totalEquipementsBMI = equipementsBMI.reduce((s, l) => s + Number(l.total || 0), 0);
  const estSolaire = d.type_devis !== "garage" && d.type_devis !== "autre";
  const montantAcompte = Number(d.montant_acompte ?? d.total);
  const pctAcompteAffiche = Number(d.pct_acompte ?? 100);
  const html = `
  <style>
  #zone-impression .ctr-doc{font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#111;max-width:680px;margin:0 auto;line-height:1.6}
  #zone-impression .ctr-doc .entete{width:100%;border-collapse:collapse}
  #zone-impression .ctr-doc .entete td{vertical-align:middle;padding:0 0 8px 0}
  #zone-impression .ctr-doc .entete img{max-width:150px;max-height:110px;object-fit:contain}
  #zone-impression .ctr-doc .soc{text-align:right;line-height:1.5}
  #zone-impression .ctr-doc .soc .nom{font-size:20px;font-weight:bold;color:#1e5a8a}
  #zone-impression .ctr-doc h1{text-align:center;font-size:16px;letter-spacing:1.5px;margin:10px 0 14px;color:#1e5a8a;border-bottom:3px solid #1e5a8a;padding-bottom:8px}
  #zone-impression .ctr-doc .art{margin:12px 0}
  #zone-impression .ctr-doc .art b{color:#1e5a8a}
  #zone-impression .ctr-doc .sig3-row{display:flex;align-items:flex-end;gap:6px;margin-top:22px}
  #zone-impression .ctr-doc .sig3-head{font-weight:bold;margin-bottom:4px}
  #zone-impression .ctr-doc .sig3-col{text-align:center;font-size:11px}
  #zone-impression .ctr-doc .sig3-col:first-child{flex:0 0 150px}
  #zone-impression .ctr-doc .sig3-col:last-child{flex:1}
  #zone-impression .ctr-doc .sig3-col img.signature{max-height:55px;display:block;margin:6px auto 2px}
  #zone-impression .ctr-doc .sig3-col .ligne{border-top:1px solid #333;padding-top:4px;margin-top:4px}
  #zone-impression .ctr-doc .sig3-cachet{flex:0 0 110px;text-align:center;margin-right:30px}
  #zone-impression .ctr-doc .sig3-cachet img{max-width:120px;opacity:0.9}
  #zone-impression .ctr-doc .mentions{margin-top:16px;font-size:10px;color:#555;font-style:italic;text-align:center;border-top:1px dashed #aaa;padding-top:8px}
  </style>
  <div class="ctr-doc">
    ${bandeauFormation(estFormationContrat)}
    <table class="entete"><tr>
      <td><img src="${LOGO}" alt="BMI" /></td>
      <td class="soc"><div class="nom">BMI TOGO</div><div>E-mail : info@bmitogo.com</div><div>NIF : 1001790098 · RCCM : TG-LFW-01-2022-A10-01523</div><div>Représenté par Mr EGBAOU Essozimna</div></td>
    </tr></table>
    <h1>${d.pose_seule ? "CONTRAT DE PRESTATION DE POSE" : `CONTRAT DE FOURNITURE D'INSTALLATION${d.type_devis === "garage" ? " D'UN SYSTEME DE MOTORISATION" : d.type_devis === "autre" ? "" : " D'UN SYSTEME SOLAIRE PHOTOVOLTAIQUE"}`}${d.contrat_numero ? ` N° ${esc(d.contrat_numero)}` : ""}</h1>

    <div class="art">Date : ${dFR(d.contrat_date_signature)}</div>
    <div class="art">Entre les soussignés :</div>
    <div class="art">BMI (Bâtiments Modernes et Intelligents) E-mail : info@bmitogo.com ; NIF : 1001790098 · RCCM : TG-LFW-01-2022-A10-01523 ; représenté par Mr EGBAOU Essozimna</div>
    <div class="art">Et :</div>
    <div class="art">${esc(partieClientContrat({ nom: client?.nom_base || client?.nom || "", prenom: d.prenom || client?.prenom, tel: client?.tel, entreprise: d.entreprise || null, civ: civilite(client, "Mr/Mme") }))}</div>

    ${d.pose_seule ? `
    <div class="art"><b>Article 1 — Objet.</b> Le présent contrat a pour objet la prestation de pose, d'installation, d'essais et de mise en service d'équipements <b>fournis par le Client</b>${totalEquipementsBMI > 0 ? `, ainsi que la fourniture des équipements complémentaires listés ci-dessous` : ""}, pour un <b>montant total dû à BMI TOGO de ${fmtFcfa(d.total)}</b>, se décomposant comme suit : main d'œuvre de pose — <b>${fmtFcfa(d.total - totalEquipementsBMI)}</b>${totalEquipementsBMI > 0 ? ` ; équipements fournis par BMI TOGO — <b>${fmtFcfa(totalEquipementsBMI)}</b>` : ""}. <b>Ce montant ne comprend pas le coût des équipements que le Client a acquis par ailleurs, hors du présent contrat.</b> Le Client déclare avoir acquis lui-même le matériel principal à installer, dont la liste figure en annexe ou sera constatée sur le procès-verbal de réception.
    ${totalEquipementsBMI > 0 ? `<div style="margin-top:6px"><b>Équipements fournis par BMI TOGO :</b><ul style="margin:6px 0 0 18px;padding:0">${equipementsBMI.map((l) => `<li>${esc(l.article)} — quantité : ${esc(l.qte)}</li>`).join("")}</ul></div>` : ""}</div>
    ${totalEquipementsBMI > 0 ? `
    <div class="art"><b>Article 1 bis — Garantie, propriété et risques des équipements fournis par BMI TOGO.</b> ${garanties.length > 0 ? garanties.join(" ; ") + "." : "Selon la garantie fabricant de chaque équipement, le cas échéant."} Ces équipements demeurent la propriété de BMI TOGO jusqu'au paiement intégral du prix convenu ; les risques de perte, vol ou détérioration les concernant sont transférés au Client à compter de leur livraison ou de leur installation. Ces dispositions ne s'appliquent en aucun cas au matériel apporté par le Client lui-même (Article 2).</div>
    ` : ""}
    <div class="art"><b>Article 2 — Origine et conformité du matériel.</b> Le Client garantit que les équipements fournis sont neufs ou en bon état de fonctionnement, conformes à l'usage prévu, et compatibles entre eux. Le Prestataire se réserve le droit de refuser la pose d'un équipement qu'il jugerait manifestement défectueux, non conforme aux normes de sécurité, ou incompatible avec l'installation prévue — sans que ce refus n'engage sa responsabilité.</div>
    <div class="art"><b>Article 3 — Documents remis.</b> BMI TOGO remettra au Client les consignes d'utilisation et de sécurité relatives à la pose réalisée.</div>
    <div class="art"><b>Article 4 — Modalités de paiement.</b> Le montant de la prestation, fixé au présent contrat, est payable à <b>70 % avant le début des travaux</b> et les <b>30 % restants à la signature du procès-verbal de réception</b>, qui constate l'achèvement des travaux. Le Client s'engage à régler ce solde au moment de cette signature, ou dans les <b>3 jours</b> qui suivent au plus tard.</div>
    <div class="art"><b>Article 5 — Délai d'exécution.</b> Les travaux seront exécutés dans un délai indicatif de <b>${esc(d.delai_installation) || "à convenir avec le Client"}</b> à compter de la signature du présent contrat ou de la mise à disposition effective du matériel par le Client, selon la dernière de ces deux dates. Ce délai pourra être prolongé en cas de force majeure, de retard imputable au Client, ou de mise à disposition tardive du matériel.</div>
    <div class="art"><b>Article 6 — Garantie de la pose.</b> Le Prestataire garantit la qualité de son intervention (pose, raccordement, mise en service) pendant <b>12 mois</b> à compter de la signature du procès-verbal de réception, contre tout défaut lié directement à l'installation. Cette garantie ne couvre en aucun cas les équipements eux-mêmes : leur garantie relève exclusivement du fabricant ou du vendeur auprès duquel le Client les a acquis.</div>
    <div class="art"><b>Article 7 — Exclusions de garantie.</b> La garantie de pose ne s'applique pas en cas de : défaut inhérent au matériel fourni par le Client ; catastrophe naturelle ; surtension ou défaut du réseau électrique ; mauvaise utilisation ou négligence ; modification ou intervention effectuée par un tiers non autorisé par BMI TOGO.</div>
    <div class="art"><b>Article 8 — Responsabilité limitée.</b> Le Prestataire n'est pas responsable des dommages, pannes ou dysfonctionnements résultant d'un défaut, d'une non-conformité, ou d'une incompatibilité du matériel fourni par le Client — y compris lorsque ce défaut n'était pas décelable au moment de la pose.</div>
    <div class="art"><b>Article 9 — Obligations de BMI TOGO.</b> Réaliser la pose conformément aux règles de l'art et aux normes de sécurité applicables, et former le Client à l'utilisation de l'installation.</div>
    <div class="art"><b>Article 10 — Obligations du Client.</b> Mettre à disposition le matériel à installer, en bon état et complet, à la date convenue ; faciliter l'accès au chantier ; garantir la sécurité du site ; s'assurer de la solidité de tout support d'installation concerné ; mettre à disposition un réseau électrique conforme si nécessaire.</div>
    <div class="art"><b>Article 11 — Travaux supplémentaires.</b> Toute prestation non prévue au présent contrat fait l'objet d'un devis complémentaire, soumis à l'accord écrit préalable du Client.</div>
    <div class="art"><b>Article 12 — Réception.</b> Un procès-verbal de réception sera signé à la fin des travaux ; sa date de signature marque le début de la garantie de pose (Article 6). Le Client vérifie la prestation lors de la réception et peut formuler des réserves précises dans le procès-verbal.</div>
    <div class="art"><b>Article 13 — Résiliation ou renonciation du Client.</b> Le Client peut renoncer au présent contrat avant le commencement des travaux, par notification écrite. Si les travaux ont déjà commencé, le Client reste tenu du paiement des prestations déjà exécutées.</div>
    <div class="art"><b>Article 14 — Force majeure.</b> Aucune des parties ne pourra être tenue responsable d'un manquement résultant d'un événement de force majeure.</div>
    <div class="art"><b>Article 15 — Confidentialité des données.</b> BMI TOGO s'engage à traiter les données personnelles du Client conformément à la loi n° 2019-014 relative à la protection des données à caractère personnel en République Togolaise.</div>
    <div class="art"><b>Article 16 — Hiérarchie des documents.</b> En cas de contradiction entre le présent contrat et tout autre document, le présent contrat prévaut, sauf accord écrit contraire des parties.</div>
    <div class="art"><b>Article 17 — Litiges.</b> Tout différend sera réglé à l'amiable ; à défaut, les tribunaux compétents de la République Togolaise seront seuls compétents.</div>
    <div class="art"><b>Article 18 — Défaut de paiement.</b> En cas de non-paiement à l'échéance convenue, BMI TOGO pourra suspendre toute intervention restant à exécuter et réclamer le paiement des sommes dues, conformément aux dispositions légales applicables.</div>
    ` : `
    <div class="art"><b>Article 1 — Objet.</b> Le présent contrat a pour objet la fourniture, l'installation, les essais et la mise en service des équipements prévus au devis accepté, pour un montant total de <b>${fmtFcfa(d.total)}</b>. Le devis accepté, ainsi que ses éventuelles annexes techniques, nomenclatures, fiches techniques et plans validés par les parties, font partie intégrante du présent contrat. Ils définissent notamment les équipements fournis, leurs quantités, leurs caractéristiques principales et les prestations d'installation comprises dans le prix. Toute prestation ou fourniture non expressément prévue dans ces documents fait l'objet d'un devis complémentaire soumis à l'accord préalable du Client.
    ${listeEquipements.length > 0 ? `<ul style="margin:6px 0 0 18px;padding:0">${listeEquipements.map((l) => `<li>${l}</li>`).join("")}</ul>` : ""}</div>
    <div class="art"><b>Article 2 — Documents remis.</b> BMI TOGO remettra au Client les fiches techniques, le rapport de mise en service, les consignes d'utilisation et de sécurité.</div>
    <div class="art"><b>Article 3 — Modalités de paiement.</b> ${pctAcompteAffiche >= 100
      ? `Le prix est payable intégralement, soit <b>${fmtFcfa(d.total)}</b>, avant le commencement des travaux.`
      : `Un acompte de <b>${pctAcompteAffiche} %</b> du montant total, soit <b>${fmtFcfa(montantAcompte)}</b>, est exigible avant le commencement des travaux. Le solde, soit <b>${fmtFcfa(d.total - montantAcompte)}</b>, est exigible selon les modalités prévues à l'Article 21.`}</div>
    <div class="art"><b>Article 4 — Délai d'exécution.</b> Les travaux seront exécutés dans un délai indicatif de <b>${esc(d.delai_installation) || "à convenir avec le Client"}</b> à compter du paiement de l'acompte ou de la signature du présent contrat, selon le cas. Ce délai pourra être prolongé en cas de force majeure ou de retard imputable au Client, sans que cela n'engage la responsabilité de BMI TOGO.</div>
    <div class="art"><b>Article 5 — Garanties des équipements.</b> ${garanties.length > 0 ? garanties.join(" ; ") + "." : "Selon la garantie fabricant de chaque équipement."}</div>
    <div class="art"><b>Article 6 — Garantie d'installation.</b> BMI TOGO garantit les travaux d'installation pendant 12 mois à compter de la signature du procès-verbal de réception, contre tout défaut lié à la pose. En cas de dysfonctionnement, BMI TOGO procède d'abord à un diagnostic pour déterminer l'origine du problème. Si le défaut relève de l'installation, la réparation est prise en charge intégralement et gratuitement par BMI TOGO. Si le défaut relève de l'équipement lui-même, BMI TOGO accompagne le Client dans les démarches de prise en charge auprès du fabricant ou du fournisseur ; le remplacement ou la réparation est soumis aux conditions de garantie du fabricant, et les frais de main-d'œuvre, de déplacement ou de réinstallation pourront être facturés au Client si ceux-ci ne sont pas pris en charge par le fabricant. Cette garantie ne constitue pas une garantie de performance des équipements : toute baisse de performance liée au vieillissement normal, aux conditions climatiques, à une mauvaise utilisation ou à des facteurs externes relève, le cas échéant, de la garantie du fabricant.</div>
    <div class="art"><b>Article 7 — Exclusions de garantie.</b> La garantie ne s'applique pas en cas de : catastrophe naturelle (foudre, inondation, incendie...) ; surtension ou défaut du réseau électrique ; mauvaise utilisation ou négligence ; défaut d'entretien ; modification, réparation ou intervention effectuée par une personne non autorisée par BMI TOGO ; usure normale des équipements.</div>
    <div class="art"><b>Article 8 — Performance${estSolaire ? " du système solaire" : " des équipements"}.</b> ${estSolaire
      ? "La production effective du système photovoltaïque dépend notamment de l'ensoleillement, de la consommation du Client, de l'orientation et de l'inclinaison des équipements, de l'ombrage, des conditions météorologiques et de la qualité du réseau électrique. BMI TOGO ne garantit aucun niveau de production déterminé."
      : "Les performances de fonctionnement des équipements dépendent des conditions d'usage et de l'environnement d'installation. BMI TOGO ne garantit aucun niveau de performance déterminé au-delà des spécifications du fabricant."}</div>
    <div class="art"><b>Article 9 — Réserve de propriété.</b> Les équipements fournis demeurent la propriété de BMI TOGO jusqu'au paiement intégral du prix convenu, nonobstant leur installation. Le Client s'interdit de céder, gager ou transférer à un tiers les équipements avant paiement complet.</div>
    <div class="art"><b>Article 10 — Transfert des risques.</b> Les risques de perte, vol ou détérioration des équipements sont transférés au Client à compter de leur livraison sur le site, ou de leur installation si celle-ci est immédiate, sous réserve des dispositions de l'Article 9 relatives à la propriété.</div>
    <div class="art"><b>Article 11 — Obligations de BMI TOGO.</b> Installer les équipements conformément aux règles de l'art, respecter les normes de sécurité, former le Client à l'utilisation du système.</div>
    <div class="art"><b>Article 12 — Obligations du Client.</b> Régler les paiements conformément au devis accepté, faciliter l'accès au chantier, ne pas modifier l'installation sans accord écrit de BMI TOGO. Le Client s'engage également à garantir l'accès et la sécurité du site, à s'assurer de la solidité de la toiture, du mur, du pilier ou de tout autre support d'installation concerné, à réaliser, le cas échéant, les travaux préparatoires convenus, et à mettre à disposition un réseau électrique conforme.</div>
    <div class="art"><b>Article 13 — Travaux supplémentaires.</b> Toute prestation ou fourniture non prévue au devis initial fait l'objet d'un devis complémentaire, soumis à l'accord écrit préalable du Client avant exécution.</div>
    <div class="art"><b>Article 14 — Maintenance.</b> La garantie prévue au présent contrat ne comprend pas les prestations de maintenance préventive ou périodique, qui font l'objet d'une offre distincte si le Client le souhaite.</div>
    <div class="art"><b>Article 15 — Réception.</b> Un procès-verbal de réception sera signé à la fin des travaux ; sa date de signature marque le début des garanties. Le Client vérifie l'installation lors de la réception et peut formuler des réserves précises dans le procès-verbal ; ces réserves ne peuvent porter que sur des éléments constatables lors de la réception, et leur levée fait l'objet d'une constatation ultérieure. En cas de refus du Client de procéder à la réception sans motif valable, BMI TOGO pourra constater la mise à disposition de l'installation par tout moyen, notamment par notification écrite au Client.</div>
    <div class="art"><b>Article 16 — Résiliation ou renonciation du Client.</b> Le Client peut renoncer au présent contrat avant le commencement des travaux, par notification écrite à BMI TOGO. Dans ce cas, le Client reste tenu du remboursement des sommes effectivement engagées par BMI TOGO pour l'exécution du contrat, notamment les commandes de matériel, frais de transport, d'importation, de réservation, de mobilisation ou toute autre dépense directement liée au projet, sous réserve des dispositions légales applicables. Lorsque les travaux ont déjà commencé ou que tout ou partie du matériel a été commandé, livré ou installé, le Client reste tenu du paiement des prestations déjà exécutées et des dépenses effectivement engagées par BMI TOGO. Toute résiliation ou renonciation du Client ne peut avoir pour effet d'annuler les sommes déjà devenues exigibles.</div>
    <div class="art"><b>Article 17 — Force majeure.</b> Aucune des parties ne pourra être tenue responsable d'un manquement à ses obligations résultant d'un événement de force majeure, c'est-à-dire un événement extérieur, imprévisible et irrésistible au sens de la loi applicable, rendant impossible l'exécution de tout ou partie des obligations. La partie affectée en informe l'autre dans les meilleurs délais. Les obligations concernées sont suspendues pendant la durée de l'événement. Si celui-ci se prolonge au-delà d'un délai raisonnable, chacune des parties pourra résilier le présent contrat, sans indemnité, sous réserve du règlement des prestations déjà exécutées.</div>
    <div class="art"><b>Article 18 — Confidentialité des données.</b> BMI TOGO s'engage à collecter, traiter et conserver les données personnelles du Client (identité, coordonnées, adresse, et toute donnée enregistrée dans son système de gestion) conformément à la loi n° 2019-014 relative à la protection des données à caractère personnel en République Togolaise. Ces données sont utilisées exclusivement dans le cadre de l'exécution du présent contrat et de la relation commerciale, conservées pour la durée nécessaire à cette finalité, et ne sont communiquées à des tiers sans l'accord du Client, sauf obligation légale. Le Client dispose d'un droit d'accès, de rectification et, dans les conditions prévues par la loi, de suppression de ses données, qu'il peut exercer auprès de BMI TOGO.</div>
    <div class="art"><b>Article 19 — Hiérarchie des documents.</b> En cas de contradiction entre le présent contrat, le devis accepté et toute fiche technique ou annexe, le présent contrat prévaut, sauf stipulation contraire expresse et écrite des parties.</div>
    <div class="art"><b>Article 20 — Litiges.</b> Tout différend sera réglé à l'amiable ; à défaut, les tribunaux compétents de la République Togolaise seront seuls compétents.</div>
    <div class="art"><b>Article 21 — Paiement, défaut de paiement et suspension des prestations.</b> Le Client s'engage à effectuer les paiements conformément aux échéances prévues à l'Article 3 et au devis accepté. En cas de non-paiement total ou partiel d'une somme arrivée à échéance, BMI TOGO pourra adresser au Client une mise en demeure de payer. À défaut de régularisation dans le délai indiqué dans la mise en demeure, BMI TOGO pourra, conformément aux dispositions légales applicables : a) suspendre les travaux, la livraison, la mise en service ou toute autre prestation restant à exécuter ; b) suspendre toute intervention ou prestation non encore exécutée ; c) demander le paiement des sommes échues et de toute somme devenue exigible ; d) résilier le contrat en cas de manquement suffisamment grave du Client ; e) réclamer, lorsque les conditions légales sont réunies, la réparation des préjudices et frais résultant du défaut de paiement. Les prestations déjà exécutées, les équipements déjà fournis ou commandés ainsi que les frais effectivement engagés par BMI TOGO restent dus par le Client, sous réserve des dispositions légales applicables. La réception de l'installation ne constitue pas une renonciation de BMI TOGO au paiement du solde restant dû : lorsque le prix n'a pas été intégralement payé, la signature du procès-verbal de réception ne vaut pas quittance du prix total. En cas de défaut de paiement, BMI TOGO conserve l'ensemble des droits et recours prévus par la législation applicable.</div>
    `}

    <div class="art">Fait à Lomé, le ${dFR(d.contrat_date_signature)}.${d.pose_seule ? "" : ` Paiement prévu à la boutique ${esc(d.boutique_paiement || "—")}.`}${d.contrat_signe_en_boutique ? ` Signé en boutique ${esc(d.contrat_signe_en_boutique)}, devant ${esc(d.contrat_signe_devant || "—")}.` : ""}${d.contrat_papier ? ` Signé sur papier — original archivé à la boutique ${esc(d.contrat_papier_boutique || "—")} (reçu par ${esc(d.contrat_papier_par || "—")}).` : ""}</div>

    <div class="sig3-row">
      <div class="sig3-col">
        <div class="sig3-head">POUR BMI</div>
        ${libelleRoleInitiateur}
        ${initiateur?.signature_personnelle ? `<img class="signature" src="${initiateur.signature_personnelle}" alt="Signature" />` : "<br><br>"}
        <div class="ligne">${initiateur ? esc(nomSurDocumentDans([initiateur], initiateur.nom, initiateur.id)) : "Nom de l'initiateur du devis"}</div>
      </div>
      <div class="sig3-cachet">
        <img src="${cachet}" alt="Cachet BMI Togo" />
      </div>
      <div class="sig3-col">
        <div class="sig3-head">LE CLIENT</div>
        ${d.contrat_signature ? `<img class="signature" src="${d.contrat_signature}" alt="Signature" />`
          : d.contrat_papier ? `<div style="font-size:10px;color:#555;padding:8px 0">Signé sur papier<br>le ${dFR(d.contrat_date_signature)}</div>` : "<br><br>"}
        <div class="ligne">${esc(client?.nom || "Nom du client")}</div>
      </div>
    </div>

    <div class="mentions">Document généré automatiquement — BMI-Gestion-Boutiques.</div>
  </div>`;
  return html;
}

export function imprimerContratInstallation(d, db) {
  const client = (db.users || []).find((u) => (u.devis || []).some((x) => x.id === d.id));
  if (printApi) printApi.open(htmlContratInstallation(d, db), nomDocument("Contrat", { client: client?.nom_base || client?.nom, numero: d.contrat_numero }));
}

// ============ BON DE RAVITAILLEMENT ============
export function imprimerBonRavitaillement(bon, db) {
  const bqSrc = (db.boutiques || []).find((b) => b.nom === bon.source) || {};
  const logo = bqSrc.logo || LOGO;
  const total = bon.lignes.reduce((s, l) => s + Number(l.qte || 0), 0);
  // ⚠ Un transfert touche DEUX boutiques (source ET destination) — le
  // bandeau s'affiche si l'UNE des deux est une boutique de formation
  // (demande Timo).
  const bqDest = (db.boutiques || []).find((b) => b.nom === bon.destination);
  const estFormationBon = bqSrc.formation || bqDest?.formation;
  const html = `
  <style>
  #zone-impression .bon{font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#111;max-width:680px;margin:0 auto}
  #zone-impression .bon .entete{width:100%;border-collapse:collapse}
  #zone-impression .bon .entete td{vertical-align:middle;padding:0 0 8px 0}
  #zone-impression .bon .entete img{max-width:150px;max-height:110px;object-fit:contain}
  #zone-impression .bon .soc{text-align:right;line-height:1.5}
  #zone-impression .bon .soc .nom{font-size:20px;font-weight:bold;color:#1e5a8a}
  #zone-impression .bon h1{text-align:center;font-size:17px;letter-spacing:2px;margin:10px 0 12px;color:#1e5a8a;border-bottom:3px solid #1e5a8a;padding-bottom:8px}
  #zone-impression .bon .meta{display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px;background:#f2f6fa;border:1px solid #d5e2ee;border-radius:6px;padding:8px 10px;margin-bottom:10px}
  #zone-impression .bon .flux{text-align:center;font-size:14px;font-weight:bold;color:#1e5a8a;margin:10px 0}
  #zone-impression .bon table.art{width:100%;border-collapse:collapse;margin:8px 0}
  #zone-impression .bon table.art th{background:#1e5a8a;color:#fff;padding:6px;font-size:11px;text-align:left}
  #zone-impression .bon table.art th:last-child,#zone-impression .bon table.art td:last-child{text-align:right}
  #zone-impression .bon table.art td{border:1px solid #d5e2ee;padding:6px}
  #zone-impression .bon table.art tr.tot td{background:#eaf3ea;border-top:2px solid #1e5a8a;font-weight:bold;color:#1e5a8a}
  #zone-impression .bon table.sign{width:100%;border-collapse:collapse;margin-top:30px}
  #zone-impression .bon table.sign td{width:50%;text-align:center;font-size:11px;color:#333;padding:0 12px}
  #zone-impression .bon table.sign .ligne{border-top:1px solid #555;padding-top:4px}
  </style>
  <div class="bon">
    ${bandeauFormation(estFormationBon)}
    <table class="entete"><tr>
      <td><img src="${logo}" alt="BMI" /></td>
      <td class="soc"><div class="nom">BMI TOGO</div><div>${esc(bqSrc.adresse || "Lomé, Togo")}</div><div>NIF : 1001790098</div><div>RCCM : TG-LFW-01-2022-A10-01523</div></td>
    </tr></table>
    <h1>BON DE RAVITAILLEMENT</h1>
    <div class="meta">
      <div><b>N° :</b> ${esc(bon.numero)}</div>
      <div><b>Date :</b> ${esc(dFR(bon.date))}</div>
      <div><b>Établi par :</b> ${esc(nomSurDocument(bon.par))}</div>
    </div>
    <div class="flux">🏭 ${esc(bon.source)} &nbsp;→&nbsp; 🏪 ${esc(bon.destination)}</div>
    <table class="art">
      <thead><tr><th>Article</th><th>Catégorie</th><th>Quantité</th></tr></thead>
      <tbody>
        ${bon.lignes.map((l) => `<tr><td>${esc(l.nom)}</td><td>${esc(l.categorie || "—")}</td><td>${l.qte}</td></tr>`).join("")}
        <tr class="tot"><td colspan="2">TOTAL ARTICLES</td><td>${total}</td></tr>
      </tbody>
    </table>
    <table class="sign"><tr>
      <td><div class="ligne">Le magasinier (sortie)</div></td>
      <td><div class="ligne">Le réceptionnaire (boutique)</div></td>
    </tr></table>
  </div>`;
  if (printApi) printApi.open(html, nomDocument("Bon", { client: bon.destination, numero: bon.numero }));
}

// ============ BULLETIN DE PAIE ============
export function imprimerBulletin(u, mois, db) {
  const bq = (db.boutiques || []).find((b) => b.nom === u.boutique) || (db.boutiques || [])[0] || {};
  const logo = bq.logo || LOGO;
  const p = paieMois(u, mois);
  const primes = (u.primes || []).filter((x) => x.mois === mois);
  const avances = (u.avances || []).filter((x) => x.mois === mois);
  const credits = (u.credits || []).filter((c) => c.statut === "approuve" && resteCredit(c) > 0);
  // ⚠ Le libellé du rôle vient de LA liste des rôles (05/10/2026) : la copie
  // d'ici ne connaissait que trois rôles et écrivait « Vendeur » pour un
  // comptable ou un responsable commercial — le défaut réparé le 30/09 dans
  // 💵 Salaires, oublié sur le bulletin imprimé.
  const roleLbl = libelleRoleEmploye(u) || "—";
  const numero = numeroBulletin(mois, u.id);

  // 🧾 NIVEAU 2 (05/10/2026) : deux colonnes Gains / Retenues, comme un
  // bulletin de solde. Une ligne n'a qu'UN montant, dans SA colonne.
  const ligne = (lib, montant, sens) =>
    `<tr><td>${esc(lib)}</td><td class="g">${sens === "+" ? fmt(Math.abs(Number(montant) || 0)) : ""}</td><td class="r">${sens === "-" ? fmt(Math.abs(Number(montant) || 0)) : ""}</td></tr>`;
  const totalGains = p.base + p.primes;
  const totalRetenues = p.avances + p.retenueCredit + p.retenueCNSS;
  const cumul = cumulsPaieAnnee(u, mois);

  const html = `
  <style>
  #zone-impression .bp{font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#111;max-width:680px;margin:0 auto}
  #zone-impression .bp .entete{width:100%;border-collapse:collapse}
  #zone-impression .bp .entete td{vertical-align:middle;padding:0 0 8px 0}
  #zone-impression .bp .entete img{max-width:150px;max-height:110px;object-fit:contain}
  #zone-impression .bp .soc{text-align:right;line-height:1.5}
  #zone-impression .bp .soc .nom{font-size:20px;font-weight:bold;color:#1e5a8a}
  #zone-impression .bp h1{text-align:center;font-size:17px;letter-spacing:2px;margin:10px 0 12px;color:#1e5a8a;border-bottom:3px solid #1e5a8a;padding-bottom:8px}
  #zone-impression .bp .meta{display:flex;justify-content:space-between;flex-wrap:wrap;gap:4px;background:#f2f6fa;border:1px solid #d5e2ee;border-radius:6px;padding:8px 10px;margin-bottom:10px}
  #zone-impression .bp .btitre{font-weight:bold;color:#1e5a8a;border-bottom:1px solid #d5e2ee;margin:12px 0 4px;font-size:12px;letter-spacing:1px}
  #zone-impression .bp .sal div{padding:2px 0}
  #zone-impression .bp table.el{width:100%;border-collapse:collapse;margin:6px 0}
  #zone-impression .bp table.el th{background:#1e5a8a;color:#fff;padding:6px;font-size:11px;text-align:left}
  #zone-impression .bp table.el th:last-child,#zone-impression .bp table.el td:last-child{text-align:right;white-space:nowrap}
  #zone-impression .bp table.el td{border:1px solid #d5e2ee;padding:6px}
  #zone-impression .bp table.el td.plus{color:#2e7d32;font-weight:bold}
  #zone-impression .bp table.el td.moins{color:#c62828;font-weight:bold}
  #zone-impression .bp table.el td.g,#zone-impression .bp table.el td.r,#zone-impression .bp table.el th.n{text-align:right;white-space:nowrap;width:110px}
  #zone-impression .bp table.el td.g{color:#2e7d32;font-weight:bold}
  #zone-impression .bp table.el td.r{color:#c62828;font-weight:bold}
  #zone-impression .bp table.el tr.tot td{background:#f2f6fa;font-weight:bold}
  #zone-impression .bp table.bases{width:100%;border-collapse:collapse;margin:6px 0}
  #zone-impression .bp table.bases td{border:1px solid #d5e2ee;padding:5px 6px;text-align:center;font-size:11px}
  #zone-impression .bp table.bases td b{display:block;font-size:13px;color:#1e5a8a}
  #zone-impression .bp table.el tr.net td{background:#eaf3ea;border-top:2px solid #1e5a8a;font-weight:bold;font-size:14px;color:#1e5a8a}
  #zone-impression .bp .enc{background:#f7f2fb;border:1px solid #e0d3ee;border-radius:6px;padding:8px 10px;margin-top:8px;font-size:11px}
  #zone-impression .bp table.sign{width:100%;border-collapse:collapse;margin-top:30px}
  #zone-impression .bp table.sign td{width:50%;text-align:center;font-size:11px;color:#333;padding:0 12px}
  #zone-impression .bp table.sign .ligne{border-top:1px solid #555;padding-top:4px}
  #zone-impression .bp .pied{text-align:center;font-style:italic;color:#555;margin-top:16px;border-top:1px dashed #aaa;padding-top:8px;font-size:11px}
  </style>
  <div class="bp">
    <table class="entete"><tr>
      <td><img src="${logo}" alt="BMI" /></td>
      <td class="soc">
        <div class="nom">BMI TOGO</div>
        <div>${esc(bq.adresse || "Lomé, Togo")}</div>
        ${bq.tel ? `<div>Tél : ${esc(bq.tel)}</div>` : ""}
      </td>
    </tr></table>

    <h1>BULLETIN DE PAIE</h1>

    <div class="meta">
      <div><b>Période :</b> ${esc(libelleMoisFR(mois))}</div>
      <div><b>N° :</b> ${esc(numero)}</div>
      <div><b>Édité le :</b> ${esc(dFR(today()))}</div>
    </div>

    <div class="btitre">SALARIÉ</div>
    <div class="sal">
      <div><b>Nom et prénom(s) :</b> ${esc(u.nom_complet || u.nom)}</div>
      ${u.piece_num ? `<div><b>Pièce d'identité :</b> ${esc(u.piece_type || "CNI")} n° ${esc(u.piece_num)}</div>` : ""}
      <div><b>Fonction :</b> ${esc(roleLbl)}</div>
      ${/* Timo (05/10/2026) : un employé qui n'est rattaché à aucune boutique
            n'a que sa FONCTION sur le bulletin (plus d'affectation « toutes »),
            sauf si l'administrateur lui a écrit un lieu d'affectation — la
            boutique l'emporte toujours (`affectationDe`). */""}
      ${affectationDe(u) ? `<div><b>Affectation :</b> ${esc(affectationDe(u))}</div>` : ""}
      ${/* Ce que la fiche de paie porte déjà (05/10/2026, comparaison avec un
            bulletin de solde, « 1 ») : une ligne n'apparaît que si elle est
            renseignée. Le numéro de compte n'est JAMAIS imprimé en entier
            (règle du 19/09/2026) : les quatre derniers chiffres. */""}
      ${u.cnss_matricule ? `<div><b>Matricule :</b> ${esc(u.cnss_matricule)}</div>` : ""}
      ${u.cnss_numero_assurance ? `<div><b>N° d'assuré CNSS :</b> ${esc(u.cnss_numero_assurance)}</div>` : ""}
      ${u.cnss_date_embauche ? `<div><b>Date d'embauche :</b> ${esc(dFR(u.cnss_date_embauche))}</div>` : ""}
      ${phraseContrat(u) ? `<div><b>Contrat :</b> ${esc(phraseContrat(u))}</div>` : ""}
      ${u.banque || u.compte_bancaire ? `<div><b>Banque :</b> ${esc(u.banque || "—")}${u.compte_bancaire ? ` · compte ${esc(compteMasque(u.compte_bancaire))}` : ""}</div>` : ""}
      ${Number(u.taux_avancement || 0) > 0 ? `<div><b>Taux d'avancement annuel :</b> ${esc(u.taux_avancement)} %</div>` : ""}
    </div>

    <div class="btitre">ÉLÉMENTS DE PAIE</div>
    <table class="el">
      <thead><tr><th>Libellé</th><th class="n">Gains (F CFA)</th><th class="n">Retenues (F CFA)</th></tr></thead>
      <tbody>
        ${ligne("Salaire de base", p.base, "+")}
        ${/* ⚠ Seul texte SAISI encore inséré sans échappement dans un document
              HTML : le motif d'une prime ou d'une avance, tapé librement par
              l'administration. Tout le reste (nom du client, nom d'article,
              adresse, garanties) passait déjà par esc(). */""}
        ${primes.map((x) => ligne(`${x.hors_cnss ? "Remboursement de frais avancés (hors brut)" : "Prime"}${x.motif ? " — " + esc(x.motif) : ""}`, x.montant, "+")).join("")}
        ${avances.map((x) => ligne(`Avance sur salaire déjà versée${x.motif ? " — " + esc(x.motif) : ""}`, x.montant, "-")).join("")}
        ${p.retenueCredit > 0 ? ligne("Retenue crédit BMI", p.retenueCredit, "-") : ""}
        ${p.retenueCNSS > 0 ? ligne("Retenue CNSS (9 % — pension vieillesse + AMU)", p.retenueCNSS, "-") : ""}
        <tr class="tot"><td>TOTAUX</td><td class="g">${fmt(totalGains)}</td><td class="r">${fmt(totalRetenues)}</td></tr>
        <tr class="net"><td>NET À PERCEVOIR</td><td colspan="2">${fmt(p.net)}</td></tr>
      </tbody>
    </table>
    <table class="bases"><tr>
      <td>Salaire brut<b>${fmt(p.remunerationCNSS)}</b></td>
      <td>Base CNSS<b>${u.cnss_assujetti ? fmt(p.remunerationCNSS) : "Non assujetti"}</b></td>
      <td>Total des gains<b>${fmt(totalGains)}</b></td>
      <td>Total des retenues<b>${fmt(totalRetenues)}</b></td>
    </tr></table>

    <div class="btitre">CUMULS ${esc(cumul.au.slice(0, 4))} — de ${esc(libelleMoisFR(cumul.du))} à ${esc(libelleMoisFR(cumul.au))} (${cumul.nbMois} mois)</div>
    <table class="bases"><tr>
      <td>Brut cumulé<b>${fmt(cumul.brut)}</b></td>
      <td>CNSS retenue<b>${fmt(cumul.retenueCNSS)}</b></td>
      <td>Net cumulé<b>${fmt(cumul.net)}</b></td>
      <td>Versé<b>${fmt(cumul.verse)}</b></td>
      <td>Mois avec versement<b>${cumul.moisPayes} / ${cumul.nbMois}</b></td>
    </tr></table>

    <div class="btitre">VERSEMENTS</div>
    <table class="el">
      <thead><tr><th>Date · Moyen</th><th>Montant</th></tr></thead>
      <tbody>
        ${p.virements.length
          ? p.virements.map((v) => `<tr><td>${esc(dFR(v.date_envoi))} · ${esc(v.moyen || "—")} · ${v.statut === "accepte" ? "Réception confirmée" : "En attente de confirmation"}</td><td>${fmt(v.montant)}</td></tr>`).join("")
          : `<tr><td colspan="2" style="text-align:center;color:#888">Aucun versement enregistré pour cette période</td></tr>`}
        <tr class="net"><td>RESTE À PERCEVOIR</td><td>${fmt(Math.max(0, p.reste))}</td></tr>
      </tbody>
    </table>

    ${credits.length ? `<div class="enc"><b>🏦 Crédit BMI en cours :</b> ${credits.map((c) => `accordé ${fmt(c.montant_accorde)} · remboursé ${fmt(totalRembourseCredit(c))} · <b>reste dû ${fmt(resteCredit(c))}</b>${c.mode === "salaire" ? " (retenue sur salaire)" : " (remboursement libre)"}`).join(" ; ")}</div>` : ""}

    <table class="sign"><tr>
      <td><div class="ligne">Le salarié</div></td>
      <td><div class="ligne">L'administration</div></td>
    </tr></table>

    <div class="pied">Document généré par BMI-Gestions Boutiques — à conserver.</div>
  </div>`;
  if (printApi) printApi.open(html, nomDocument("Bulletin", { client: u.nom, numero: mois }));
}

// ============ CERTIFICAT DE TRAVAIL ET ATTESTATIONS (12/10/2026) ============
// Timo : « les attestations pour les 4 types de contrat… à chaque sortie »,
// puis « Aa, Bb, Cb, Db ». Le CONTENU vient de lib/certificatTravail.js
// (`contenuDocument`, données déjà échappées là-bas) ; ici la mise en page
// seulement : l'en-tête de BMI, le titre, le texte, « Fait à Lomé », la
// signature de celui qui délivre (« B b ») et LE cachet de la maison.
export function imprimerDocumentEmploye(contenu, db, estFormation = false) {
  if (!contenu) return;
  const cachet = (db.boutiques || []).find((b) => b.cachet_bmi)?.cachet_bmi || CACHET_BMI_DEFAUT;
  const s = contenu.signataire || {};
  const html = `
  <style>
  #zone-impression .att{font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#111;max-width:680px;margin:0 auto;line-height:1.7}
  #zone-impression .att .entete{width:100%;border-collapse:collapse}
  #zone-impression .att .entete td{vertical-align:middle;padding:0 0 8px 0}
  #zone-impression .att .entete img{max-width:140px;max-height:100px;object-fit:contain}
  #zone-impression .att .soc{text-align:right;line-height:1.5;font-size:11.5px}
  #zone-impression .att .soc .nom{font-size:19px;font-weight:bold;color:#1e5a8a}
  #zone-impression .att h1{text-align:center;font-size:19px;letter-spacing:2px;margin:30px 0 32px;color:#1e5a8a}
  #zone-impression .att h1 span{border-bottom:3px solid #1e5a8a;padding-bottom:6px}
  #zone-impression .att p{text-align:justify;text-indent:28px;margin:0 0 14px;line-height:1.85}
  #zone-impression .att .fait{text-align:right;margin-top:28px}
  #zone-impression .att .sig{width:280px;margin:14px 0 0 auto;text-align:center;font-size:12.5px;page-break-inside:avoid;break-inside:avoid}
  #zone-impression .att .sig .zone{position:relative;height:110px}
  #zone-impression .att .sig .zone img.cachet{position:absolute;left:50%;top:0;transform:translateX(-60%);width:110px;opacity:0.85}
  #zone-impression .att .sig .zone img.signature{position:absolute;left:50%;top:22px;transform:translateX(-35%);max-height:70px;max-width:180px}
  #zone-impression .att .sig .ligne{border-top:1px solid #333;padding-top:4px;font-weight:bold}
  #zone-impression .att .pied{text-align:center;font-style:italic;color:#555;margin-top:40px;border-top:1px dashed #aaa;padding-top:8px;font-size:10.5px}
  </style>
  <div class="att" data-document-employe="${esc(contenu.type)}">
    ${bandeauFormation(estFormation)}
    <table class="entete"><tr>
      <td><img src="${LOGO}" alt="BMI" /></td>
      <td class="soc"><div class="nom">BMI TOGO</div><div>Les Bâtiments Modernes et Intelligents</div><div>Lomé, Togo</div><div>NIF : 1001790098 · RCCM : TG-LFW-01-2022-A10-01523</div></td>
    </tr></table>
    <h1><span>${esc(contenu.titre)}</span></h1>
    ${contenu.paragraphes.map((x) => `<p>${x}</p>`).join("")}
    <div class="fait">${esc(contenu.fait)}</div>
    <div class="sig">
      <div>Pour BMI TOGO,</div>
      <div>${esc(s.titre || "")}</div>
      <div class="zone">
        <img class="cachet" src="${cachet}" alt="Cachet BMI Togo" />
        ${s.signature ? `<img class="signature" src="${s.signature}" alt="Signature" />` : ""}
      </div>
      <div class="ligne">${esc(s.nom || "")}</div>
    </div>
    <div class="pied">Document délivré par BMI TOGO — BMI-Gestion.</div>
  </div>`;
  if (printApi) printApi.open(html, nomDocument(contenu.nom, { client: contenu.employe }));
}

// Le texte du reçu COMPLET (un article par ligne) : c'est ce qui part quand
// WhatsApp s'ouvre sur l'appareil — le numéro BMI ne peut pas le porter tel
// quel (Meta refuse un retour à la ligne dans un trou).
export function recuWhatsApp(v, bq = {}) {
  envoyerWhatsApp(v.tel, texteRecuComplet(v, bq));
}
export function texteRecuComplet(v, bq = {}) {
  const lignes = [
    // ⚠ Bandeau formation : il était présent sur le reçu imprimé, le reçu de
    // versement, la proforma, le devis, le PV, le contrat et le bon — mais
    // PAS ici. C'est pourtant le seul de tous ces documents qui part chez
    // un tiers : un reçu d'entraînement arrivait donc chez le client avec
    // l'apparence d'un vrai.
    bq.formation ? `🎓 *DOCUMENT DE FORMATION — SANS VALEUR*` : null,
    bq.formation ? `------------------------` : null,
    estDepotChantier(v) ? `🧾 *${TITRE_RECU_DEPOT} — ${v.boutique}*` : `🧾 *REÇU — ${v.boutique}*`,
    bq.adresse || "Lomé, Togo",
    bq.tel ? `Tél : ${bq.tel}` : null,
    `------------------------`,
    `Date : ${dFR(v.date)}${v.heure ? ` à ${v.heure}` : ""}`,
    `Reçu N° : ${numeroRecu(v)}`,
    v.client ? `Client : ${ligneClient(v)}` : null,
    `------------------------`,
    // ⚠ 2.99.51 : chaque ligne affiche désormais son montant NET (remise de
    // ligne déjà soustraite), sinon la somme des lignes ne correspondait plus
    // au "Sous-total" juste en dessous depuis la correction de brutVente().
    ...lignesVente(v).map((l) => {
      const rl = Number(l.remise_ligne || 0);
      const net = Number(l.qte) * Number(l.pu) - rl;
      return `${l.qte} × ${l.article} = ${fmt(net)}${rl > 0 ? ` (remise −${fmt(rl)})` : ""}`;
    }),
    `Sous-total : ${fmt(brutVente(v))}`,
    v.remise ? `Remise${pctRemiseLisible(v)} : −${fmt(v.remise)}` : null,
    Number(v.rabais || 0) > 0 ? `Rabais commercial${v.commercial ? ` (${v.commercial})` : ""} : −${fmt(v.rabais)}` : null,
    `*TOTAL : ${fmt(totalVente(v))}*`,
    v.paiement === "Crédit (dette)" ? `Avance versée : ${fmt(v.avance || 0)}` : null,
    v.paiement === "Crédit (dette)" ? `*RESTE À PAYER : ${fmt(Math.max(0, totalVente(v) - (Number(v.avance) || 0)))}*` : null,
    `Paiement : ${v.paiement}`,
    `Vendeur : ${v.par || ""}`,
    `------------------------`,
    bq.message || "Merci de votre confiance !",
  ].filter(Boolean);
  return lignes.join("\n");
}

// ============ BON DE REPRISE / BON DE RETOUR (Timo, 14/09/2026) ============
// « Ce n'est pas judicieux de sortir un reçu ? comment ça se passe avec les
// grands logiciels ? » → un avoir / bon à part, le reçu de vente reste tel
// quel. Les données viennent de lib/bons.js (bonReprise / bonRetour) ; ici
// la mise en page seulement, sur le style du reçu.
const enteteDocument = (bq, boutique) => `
    ${bandeauFormation(bq.formation)}
    <table class="entete"><tr>
      <td><img src="${bq.logo || LOGO}" alt="${esc(boutique)}"></td>
      <td class="soc">
        <div class="nom">${esc(boutique)}</div>
        <div>${esc(bq.adresse || "Lomé, Togo")}</div>
        ${bq.tel ? `<div>Tél : ${esc(bq.tel)}</div>` : ""}
        <div>Email : ${esc(bq.email || "Bmitogo.info@gmail.com")}</div>
        <div>NIF : 1001790098</div>
        <div>RCCM : TG-LFW-01-2022-A10-01523</div>
      </td>
    </tr></table>`;
export function imprimerBon(bon, bq = {}) {
  if (!bon) return;
  const reprise = bon.type === TYPE_BON_REPRISE;
  const html = `
  ${STYLE_RECU}
  <div class="recu-doc">
    ${enteteDocument(bq, bon.boutique)}
    <h1>${reprise ? "BON DE REPRISE" : "BON DE RETOUR — ÉCHANGE SOUS GARANTIE"}</h1>
    <div class="meta">
      <div><b>N° :</b> ${esc(bon.numero)}</div>
      <div><b>Date :</b> ${dFR(bon.date)}</div>
      <div><b>Reçu d'origine :</b> ${esc(bon.recu)} du ${dFR(bon.dateVente)}</div>
      ${reprise && bon.vendeur ? `<div><b>Vendeur :</b> ${esc(nomSurDocument(bon.vendeur))}</div>` : ""}
    </div>
    <div class="btitre">CLIENT</div>
    <div class="client">
      <div><b>Nom :</b> ${esc(bon.client || "________________________")}</div>
      <div><b>Téléphone :</b> ${esc(bon.tel || "________________________")}</div>
    </div>
    ${reprise && bon.venteInitiale?.length ? `
    <div class="btitre" data-bon-vente-initiale>1. VENTE D'ORIGINE</div>
    <table class="articles">
      <thead><tr><th>Article</th><th>Qté</th><th>Prix unitaire</th><th>Montant</th></tr></thead>
      <tbody>${bon.venteInitiale.map((l) => `<tr><td>${esc(l.article)}</td><td>${l.qte}</td><td>${fmt(l.pu)}</td><td>${fmt(l.montant)}</td></tr>`).join("")}</tbody>
    </table>
    <table class="totaux">
      ${bon.remiseVente > 0 ? `<tr><td>Remise :</td><td>−${fmt(bon.remiseVente)}</td></tr>` : ""}
      ${bon.frais > 0 ? `<tr><td>Frais (installation, transport) :</td><td>${fmt(bon.frais)}</td></tr>` : ""}
      <tr><td><b>Total d'origine :</b></td><td><b>${fmt(bon.montantInitial)}</b></td></tr>
    </table>
    <div class="btitre">2. ARTICLES REPRIS PAR BMI</div>` : ""}
    <table class="articles">
      <thead><tr><th>${reprise ? "Article repris par BMI" : "Article échangé"}</th><th>Quantité</th>${reprise ? "<th>Prix unitaire</th><th>Valeur reprise</th>" : ""}</tr></thead>
      <tbody>${(reprise && bon.lignes?.length ? (bon.lignesPrix || bon.lignes) : [{ article: bon.article, qte: bon.qte, montant: bon.montant }]).map((l) => `<tr><td>${esc(l.article)}</td><td>${l.qte}</td>${reprise ? `<td>${l.pu ? fmt(l.pu) : "—"}</td><td>${fmt(l.montant)}</td>` : ""}</tr>`).join("")}</tbody>
    </table>
    ${reprise && bon.venteInitiale?.length ? `<div style="font-size:10px;color:#666;margin:2px 0 6px">La valeur reprise est le prix payé, remises déduites.</div>` : ""}
    <div class="btitre">${reprise ? "MOTIF DE LA REPRISE" : "MOTIF DU RETOUR (panne constatée)"}</div>
    <div class="client"><div style="font-size:13px"><b>${esc(bon.motif || "—")}</b></div></div>
    ${reprise ? `
    <table class="totaux">
      <tr><td>Valeur reprise (prix payé, remises comprises) :</td><td>${fmt(bon.montant)}</td></tr>
      ${bon.dette ? `<tr><td>Dette du client réduite de${bon.dette.numero ? ` (dette ${esc(bon.dette.numero)})` : ""} :</td><td>−${fmt(bon.dette.reduction)}</td></tr>` : ""}
      <tr class="total"><td>RENDU AU CLIENT :</td><td>${fmt(bon.rembourse)}</td></tr>
    </table>
    ${bon.venteInitiale?.length ? `
    <div class="btitre" data-bon-situation>3. NOUVELLE SITUATION</div>
    <table class="totaux">
      <tr><td>Montant d'origine :</td><td>${fmt(bon.montantInitial)}</td></tr>
      ${bon.reprisAvant > 0 ? `<tr><td>Reprises précédentes (${bon.nbReprisesAvant}) :</td><td>−${fmt(bon.reprisAvant)}</td></tr>` : ""}
      <tr><td>Repris par ce bon :</td><td>−${fmt(bon.montant)}</td></tr>
      <tr class="total"><td>NOUVEAU MONTANT DE LA VENTE :</td><td>${fmt(bon.nouveauMontant)}</td></tr>
      <tr><td>Déjà payé (à ce jour, argent rendu déduit) :</td><td>${fmt(bon.dejaPaye)}</td></tr>
      <tr${bon.resteAPayer > 0 ? ' class="reste"' : ""}><td>Reste à payer :</td><td>${fmt(bon.resteAPayer)}</td></tr>
    </table>` : ""}
    <div class="paiement"><b>${bon.rembourse > 0 ? `Remboursé en : ${esc(bon.moyen)}` : "Rien à rendre : la dette est réduite d'autant."}</b><div style="margin-top:4px;font-size:11px;color:#555">L'article revient au stock de ${esc(bon.boutique)}. Le reçu de vente ${esc(bon.recu)} reste valable pour le reste.</div></div>`
    : `
    <div class="paiement"><b>${bon.gratuit ? "Échange GRATUIT sous garantie." : `Frais facturés au client : ${fmt(bon.frais.montant)}${bon.frais.detail ? ` — ${esc(bon.frais.detail)}` : ""}${bon.frais.numero ? ` (dette ${esc(bon.frais.numero)})` : ""}`}</b>
      <div style="margin-top:4px;font-size:11px;color:#555">${bon.qte} article(s) de remplacement remis au client. L'article défectueux est repris par ${esc(bon.boutique)} (service après-vente). Le reçu de vente ${esc(bon.recu)} reste valable.</div></div>`}
    <table class="sign"><tr>
      <td><div class="ligne">Pour ${esc(bon.boutique)}${bon.par ? ` : ${esc(nomSurDocument(bon.par))}` : ""}</div></td>
      <td></td>
      <td><div class="ligne">${reprise
        ? (bon.rembourse > 0 ? `Le client reconnaît avoir reçu ${fmt(bon.rembourse)}` : "Le client reconnaît la reprise et la réduction de sa dette")
        : "Le client reconnaît avoir reçu l'article de remplacement et remis le défectueux"}</div></td>
    </tr></table>
    <div class="merci">${esc(bq.message || "Merci de votre confiance !")}</div>
  </div>`;
  if (printApi) printApi.open(html, nomDocument(reprise ? "Bon de reprise" : "Bon de retour", { client: bon.client, numero: bon.numero }));
}
export function bonWhatsApp(bon, bq = {}) {
  if (!bon) return;
  envoyerWhatsApp(bon.tel, texteBon(bon, bq));
}

// ============ ÉTIQUETTE PRODUIT (code-barres) ============
// Fonctionnalité nouvelle, indépendante des documents existants
// ci-dessus : imprime une étiquette avec le nom de l'article, son
// code-barres Code128 (généré ci-dessus dans ./barcode, sans
// bibliothèque externe) et le code en clair en dessous (au cas où
// le lecteur n'arrive pas à scanner). Passe par le MÊME aperçu et
// le même mécanisme d'impression que les autres documents.
// ============ CE QU'UNE ÉTIQUETTE PEUT PORTER ============
// ⚠ Constaté en passant du 80 mm au 60 mm de large (Timo, 25/08/2026) : la
// LARGEUR de l'étiquette decide de la finesse des barres, donc de la capacité
// du scanner à les lire. Le code s'étale sur toute la largeur disponible ;
// plus il a de caractères, plus chaque barre est fine.
//
// Repère du métier : la barre la plus fine doit faire au moins 0,25 mm. En
// dessous, un lecteur ordinaire commence à refuser, surtout sur du papier
// ordinaire ou une impression un peu pâle.
//
// Code128 occupe 11 modules par caractère, plus 35 modules fixes
// (départ + contrôle + arrêt). D'où le calcul ci-dessous, vérifié au banc.
// ⚠⚠ LA ZONE DE SILENCE (26/10/2026, Timo : « le code barre ne marche pas
// avec le lecteur »). Capture : il a scanné une étiquette collée et le
// lecteur a lu « QRTXEDV1PDA? » au lieu du vrai « ARTXEDV1PDQM » — le
// MILIEU parfait, les deux BOUTS faux. C'est la signature exacte d'un
// défaut connu : le code-barres allait jusqu'au bord de l'étiquette, sans
// la moindre marge blanche. Un lecteur a besoin d'un espace totalement
// vide avant la première barre et après la dernière pour savoir où le
// code COMMENCE et FINIT ; sans lui, il devine — et il se trompe
// justement au début et à la fin, pendant que le milieu (encadré de
// barres des deux côtés) se lit sans ambiguïté. On réserve désormais
// cette marge, DE CHAQUE CÔTÉ du dessin, qui ne fait plus partie du
// code-barres lui-même.
// ⚠ 3 mm est une valeur choisie, pas calculée au plus juste pour CHAQUE
// longueur de code : la règle courante (10 × la barre la plus fine) donne
// une marge qui grandit quand le code est COURT (barres plus épaisses) et
// rétrécit quand il est LONG. Un code très court et tapé à la main
// (au lieu du code généré par l'application, toujours sur 12 caractères)
// pourrait en théorie demander un peu plus que 3 mm — mais c'est sans
// commune mesure avec l'absence totale de marge d'avant, qui est ce qui a
// été scanné et mal lu.
export const ZONE_SILENCE_MM = 3;
export const LARGEUR_CODE_BARRES_MM = 51.1; // mesuré sur l'étiquette 60 mm, marge de silence déduite
export const BARRE_LA_PLUS_FINE_MM = 0.25;
export const modulesCode128 = (code) => 11 * String(code || "").length + 35;
export const largeurBarreMm = (code) => LARGEUR_CODE_BARRES_MM / modulesCode128(code);
// Le nombre de caractères au-delà duquel l'étiquette devient douteuse.
export const LONGUEUR_MAX_CODE = Math.floor(
  (LARGEUR_CODE_BARRES_MM / BARRE_LA_PLUS_FINE_MM - 35) / 11
);

export function imprimerEtiquetteProduit(p) {
  // ⚠ FORMAT : ROULEAUX D'ÉTIQUETTES 60 × 30 mm (choix de Timo, 25/08/2026).
  // Tout est fixé en MILLIMÈTRES RÉELS : l'étiquette sort à la taille de la
  // vignette prédécoupée, quel que soit le réglage d'échelle du navigateur.
  //
  // ⚠ ET LE FORMAT DE PAGE AVEC. Sans lui, le navigateur imprimait sur une
  // page A4 : l'étiquette partait dans un coin de la feuille et le rouleau
  // se dévidait pour rien.
  //
  // ⚠ HAUTEUR DU CODE-BARRES IMPOSÉE (14 mm), et c'est un correctif, pas un
  // réglage. Avant, le dessin gardait ses proportions : un code LONG
  // s'étirait en largeur et s'écrasait donc en hauteur. Mesuré sur l'ancien
  // format : 13 mm de haut pour un code de 8 caractères, mais 6,3 mm pour un
  // code de 20 — avec des barres de 0,21 mm, sous le seuil de lecture fiable
  // (0,25 mm de barre fine, 10 mm de hauteur). Une étiquette sur trois aurait
  // refusé de se lire. La hauteur ne dépend plus de la longueur du code.
  // 11 mm : le maximum qui tienne dans 30 mm de haut une fois la boutique,
  // le code en clair, le prix et le nom placés — et toujours au-dessus du
  // seuil de lecture fiable (10 mm). C'est le premier chiffre à revoir si le
  // format de rouleau change encore.
  const svg = genererSVGCode128(p.code, {
    largeurModule: 2, hauteur: 60,
    styleCss: "width:100%;height:11mm;display:block",
    etirerEnHauteur: true,
  });
  if (!svg) return false; // code invalide (caractères non ASCII) : on n'imprime rien de cassé
  //
  // ⚠ DEMANDE TIMO : NOM DE LA BOUTIQUE EN HAUT, NOM DE L'ARTICLE EN BAS —
  // le code-barres, le code en clair et le prix entre les deux. L'étiquette
  // se lit donc « d'où elle vient » d'abord, « ce que c'est » en dernier.
  // Pourquoi ce repère compte : un même article existe dans plusieurs
  // boutiques, souvent au même prix. Sans le nom, une étiquette imprimée ici
  // et posée là-bas ne se distingue plus, et personne ne peut dire d'où sort
  // un carton d'étiquettes préparé la veille.
  //
  // ⚠ Le nom de l'article est limité à DEUX lignes : au-delà il déborderait
  // de la vignette, et c'est le code-barres qui serait rogné. Sur 30 mm de
  // haut, chaque dixième de millimètre compte — les tailles ci-dessous ont
  // été MESURÉES, pas estimées (voir npm run apercu-etiquette).
  const html = `
    <div style="width:60mm;height:30mm;padding:1.2mm;border:0.3mm solid #94a3b8;border-radius:1.5mm;text-align:center;font-family:Arial,sans-serif;box-sizing:border-box;line-height:1.05;overflow:hidden;display:flex;flex-direction:column;justify-content:center;gap:0.3mm">
      ${p.boutique ? `<div style="font-size:9px;font-weight:700;letter-spacing:0.4px;color:#475569;word-break:break-word">${esc(p.boutique)}</div>` : ""}
      <div style="padding:0 ${ZONE_SILENCE_MM}mm">${svg}</div>
      <div style="font-family:monospace;font-size:10px;letter-spacing:0.8px">${esc(p.code)}</div>
      ${p.prix_vente ? `<div style="font-weight:700;font-size:13px">${fmt(p.prix_vente)}</div>` : ""}
      <div style="font-weight:700;font-size:10px;word-break:break-word;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(p.nom)}</div>
    </div>`;
  if (printApi) printApi.open(html, nomDocument("Étiquette", { client: p.nom }), "size: 60mm 30mm; margin: 0;");
  return true;
}

// 💳 LA CARTE DE FIDÉLITÉ (Timo, 29/10/2026) : format CARTE BANCAIRE, 85,6 × 54 mm,
// le logo BMI, le nom du client, sa remise, le code-barres Code128 de son numéro
// (lu par le même lecteur que les articles) avec sa zone de silence, et le numéro
// en clair — tapé à la main si le code-barres s'abîme. Imprimée par
// l'administrateur PRINCIPAL seul (le geste le revérifie) ; le vendeur la REMET.
// Les activités de BMI dessinées au VERSO de la carte (Timo, 29/10/2026 :
// « le verso aussi avoir une représentation de nos activités et le logo BMI »).
// Les deux photos de fond de la carte (public/, servies à la racine du site).
export const FOND_CARTE_RECTO = "/carte-fidelite-recto.jpg";
export const FOND_CARTE_VERSO = "/carte-fidelite-verso.jpg";
export const ACTIVITES_CARTE = [
  ["☀️", "Énergie solaire"],
  ["🚪", "Portails et garages motorisés"],
  ["🏠", "Domotique"],
  ["🌬️", "Ventilation (VMC)"],
  ["📹", "Vidéosurveillance"],
  ["💧", "Forage et pompage"],
];

export function imprimerCarteFidelite(compte, { rendre = false } = {}) {
  const carte = compte && compte.fidelite;
  if (!carte || !carte.numero) return false;
  // Le code-barres porte le numéro ENTIER (c'est lui qui se scanne) ; le texte
  // en clair dessous est MASQUÉ, seuls les deux derniers chiffres se lisent.
  const svg = genererSVGCode128(carte.numero, { largeurModule: 2, hauteur: 60, styleCss: "width:100%;height:12mm;display:block", etirerEnHauteur: true });
  if (!svg) return false;
  const nom = [compte.nom_base || compte.nom, compte.prenom].filter(Boolean).join(" ");
  const cadre = "width:85.6mm;height:54mm;padding:3mm 3.5mm;border:0.3mm solid #1e3a8a;border-radius:3mm;font-family:Arial,sans-serif;box-sizing:border-box;overflow:hidden;display:flex;flex-direction:column;-webkit-print-color-adjust:exact;print-color-adjust:exact";
  const formation = compte.formation ? `<div style="font-size:7px;font-weight:700;color:#7c3aed">FORMATION — carte d'entraînement, sans valeur</div>` : "";
  // RECTO : la photo de Timo (maison solaire, porte de garage), FLOUTÉE dans le
  // fichier et voilée de blanc pour que le nom se lise (30/10/2026 : « la
  // flouter un peu légèrement pour permettre une meilleure visibilité des
  // informations »). Le code-barres garde son cadre BLANC plein : il doit se
  // scanner. La remise ne dit PAS son pourcentage : il peut changer à tout
  // moment (« pas bien de le mentionner sur la carte »).
  const recto = `
    <div style="${cadre};gap:1.2mm;background:linear-gradient(90deg,rgba(255,255,255,0.88) 0%,rgba(255,255,255,0.72) 45%,rgba(255,255,255,0.45) 100%),url('${FOND_CARTE_RECTO}') center/cover no-repeat,#ffffff">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:2mm">
        <img src="${LOGO}" style="height:9mm;object-fit:contain" />
        <div style="text-align:right;line-height:1.1">
          <div style="font-size:9px;font-weight:800;letter-spacing:0.6px;color:#1e3a8a">CARTE DE FIDÉLITÉ</div>
          <div style="font-size:8px;color:#1e3a8a">BMI TOGO</div>
        </div>
      </div>
      ${formation}
      <div style="font-size:12px;font-weight:800;color:#0f172a;word-break:break-word;line-height:1.1">${esc(nom)}</div>
      <div style="font-size:10px;font-weight:700;color:#047857">Remise sur vos achats</div>
      <div style="margin-top:auto;padding:${ZONE_SILENCE_MM / 2}mm ${ZONE_SILENCE_MM}mm 0.8mm;background:#ffffff;border-radius:1.5mm">${svg}
        <div style="font-family:monospace;font-size:10px;letter-spacing:1px;text-align:center;color:#0f172a">${esc(numeroMasque(carte.numero))}</div>
      </div>
    </div>`;
  // VERSO : la photo de Timo en fond (30/10/2026 : « cette image pour en faire
  // le fond de la carte sur le verso ») ; le logo, la devise et les activités
  // dans sa partie BLANCHE, à droite de la vague.
  const verso = `
    <div style="${cadre};padding:0;background:url('${FOND_CARTE_VERSO}') center/cover no-repeat,#ffffff">
      <div style="margin-left:50%;height:100%;padding:2.5mm 3mm 2.5mm 2mm;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:1mm">
        <img src="${LOGO}" style="height:10mm;object-fit:contain" />
        <div style="font-size:6.5px;font-weight:800;letter-spacing:0.3px;color:#1e3a8a;text-align:center;line-height:1.15">LES BÂTIMENTS MODERNES ET INTELLIGENTS</div>
        <div style="display:flex;flex-direction:column;gap:0.5mm;width:100%;margin-top:0.5mm">
          ${ACTIVITES_CARTE.map(([ic, t]) => `<div style="font-size:7px;color:#0f172a;line-height:1.15"><span style="font-size:8px">${ic}</span> ${esc(t)}</div>`).join("")}
        </div>
        ${formation}
        <div style="margin-top:auto;font-size:6.5px;color:#1e3a8a;text-align:center;line-height:1.2">www.bmitogo.com<br/>Présentez cette carte à chaque achat</div>
      </div>
    </div>`;
  const html = `${recto}<div class="saut-page" style="break-before:page;page-break-before:always"></div>${verso}`;
  if (rendre) return html;
  if (printApi) printApi.open(html, nomDocument("Carte de fidélité", { client: nom, numero: carte.numero }), "size: 85.6mm 54mm; margin: 0;");
  return true;
}
