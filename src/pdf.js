import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { fichierPdf, pctRemiseLisible, dFR, today, remisesDeLignes, mentionModificationProforma, phraseValiditeProforma } from "./lib/core.js";
import { VALIDITE_OFFRE_JOURS, libelleCaisse } from "./lib/constants.js";
import { identiteClient } from "./lib/clientEntreprise.js";
import { groupesEquipement } from "./lib/lignesDevis.js";
import { estLigneCfVisite, devisACompleter, MENTION_CF_VISITE, PHRASE_A_COMPLETER } from "./lib/devisCfVisite.js";
import { nomSurDocument, nomCourtSurDocument } from "./lib/nomSurDocument.js";
import { qteAppareil } from "./lib/solaire.js";
import { motsPdf } from "./lib/demandesPrix.js";
import { calculerProposition, montantEnLettres, totalLigne, libelleStatutAO, DATES_CLES, ETAPES_CONTROLE } from "./lib/appelsOffres.js";
// La phrase d'un devis à compléter tient sur UNE ligne sous le bandeau (toute
// la largeur : rien d'autre n'est écrit là). Le banc mesure qu'elle y tient.
const LARGEUR_PHRASE_CF = 176;

// Formatage des montants pour le PDF. On N'UTILISE PAS toLocaleString("fr-FR")
// car jsPDF n'affiche pas correctement son espace insécable (il apparaît comme
// « / » ou un caractère parasite). On sépare les milliers par une espace normale.
function fmtMontant(n) {
  return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

// ⚠ Capture Timo (12/09/2026, « Rapport — versements ») : la description
// « Versement de fonds → Chez le DG » sortait en lettres espacées
// (« V e r s e m e n t … ! C h e z ») et « écart − 50 000 F » en
// « 50/000 F ». La police de base du PDF ne connaît ni la flèche, ni le signe
// moins typographique, ni l'espace fine que fmt() glisse entre les milliers :
// devant un caractère inconnu, jsPDF change d'encodage pour toute la
// chaîne, et le texte se disloque. On traduit donc AVANT d'écrire : UNE règle,
// pour tout texte venu des données (descriptions, libellés, noms).
export function texteSurPdf(x) {
  return String(x ?? "")
    .replace(/[\u202F\u00A0\u2009]/g, " ")
    .replace(/[\u2212\u2013\u2014]/g, "-")
    .replace(/\u2192/g, "->")
    .replace(/\u2190/g, "<-")
    .replace(/\u2026/g, "...")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D\u00AB\u00BB]/g, '"')
    .replace(/\u2716/g, "X")
    .replace(/\u2705/g, "OK")
    .replace(/\u23F3/g, "")
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F]/gu, "")
    .replace(/[^\x00-\xFF]/g, "?")
    .replace(/ {2,}/g, " ")
    .trim();
}

// Génère un véritable fichier .pdf téléchargé directement,
// sans passer par la fenêtre d'impression.
export function genererPDF(d, logo) {
  // Paysage si le tableau a beaucoup de colonnes
  const paysage = d.headers.length >= 9;
  const doc = new jsPDF({ orientation: paysage ? "landscape" : "portrait", unit: "mm", format: "a4", compress: true });
  const largeur = doc.internal.pageSize.getWidth();
  const hauteur = doc.internal.pageSize.getHeight();

  // En-tête : logo + titre
  let xTexte = 14;
  if (logo) {
    try {
      const props = doc.getImageProperties(logo);
      const w = 30;
      const h = (props.height * w) / props.width;
      doc.addImage(logo, "JPEG", 14, 8, w, Math.min(h, 18));
      xTexte = 50;
    } catch {}
  }
  doc.setFontSize(15);
  doc.setTextColor(30, 90, 138);
  doc.text(`Rapport — ${d.nom}`, xTexte, 15);
  doc.setFontSize(9);
  doc.setTextColor(90, 90, 90);
  doc.text(
    `Édité le ${dFR(today())} · ${d.lignes} ligne(s) · BMI-Gestions Boutiques, Lomé`,
    xTexte, 21
  );

  // Tableau
  autoTable(doc, {
    head: [d.headers.map(texteSurPdf)],
    body: d.rows.map((r) => r.map((c) => texteSurPdf(c))),
    startY: 30,
    styles: { fontSize: 8, cellPadding: 1.6 },
    headStyles: { fillColor: [30, 90, 138], textColor: 255, fontSize: 8 },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    margin: { left: 10, right: 10 },
    didDrawPage: () => {
      doc.setFontSize(8);
      doc.setTextColor(150, 150, 150);
      doc.text(`Page ${doc.getCurrentPageInfo().pageNumber}`, largeur - 22, hauteur - 6);
    },
  });

  doc.save(d.fichier.replace(/\.csv$/i, "") + ".pdf");
}

// ============ LES BRIQUES COMMUNES DU DEVIS ET DU PROFORMA ============
// Point A9 du relevé des doublons (Timo : « lance tout », 08/09/2026) :
// l'entête (logo, société, NIF, RCCM), le bandeau de titre avec sa mention
// de formation, le bandeau TOTAL, les mentions d'offre de prix et le pied
// de page étaient recopiés dans les deux documents. Un changement d'adresse
// ou de logo fait sur l'un et pas sur l'autre donnait deux papiers
// différents pour la même entreprise. UNE écriture, ici.
const BLEU = [30, 90, 138];
// ⚠ 26/09/2026 (Timo : « pourquoi sur les proformas il n'y a pas le numéro
// de la boutique ? » → « b, lance ») : le devis et la proforma écrivaient
// l'en-tête EN DUR (« Lomé, Togo », NIF, RCCM) — sans téléphone, alors que le
// reçu lit la fiche de la boutique. Ils reçoivent désormais cette fiche (`bq`)
// et disent comme le reçu : adresse, téléphone, e-mail. Sans fiche, rien ne
// change (les trois lignes d'avant). Toujours TROIS lignes, pour ne jamais
// toucher le bandeau du titre posé à 32 mm.
export const EMAIL_BMI_DEFAUT = "Bmitogo.info@gmail.com";
// Le NIF et le RCCM de BMI, écrits UNE fois (le banc y veille).
const NIF_BMI = "NIF : 1001790098";
const RCCM_BMI = "RCCM : TG-LFW-01-2022-A10-01523";
export function coordonneesBoutique(bq) {
  if (!bq || !bq.nom) return ["Lomé, Togo", NIF_BMI, RCCM_BMI];
  const contact = [bq.tel ? `Tél : ${bq.tel}` : "", `Email : ${bq.email || EMAIL_BMI_DEFAUT}`].filter(Boolean).join("  ·  ");
  return [
    texteSurPdf(bq.adresse || "Lomé, Togo"),
    texteSurPdf(contact),
    `${NIF_BMI}  ·  ${RCCM_BMI}`,
  ];
}
export const titreEntete = (bq) => (bq && bq.nom ? bq.nom : "BMI TOGO");
const enteteSociete = (doc, logo, largeur, bq = null) => {
  if (logo) {
    try {
      const props = doc.getImageProperties(logo);
      const w = 30;
      const h = (props.height * w) / props.width;
      doc.addImage(logo, "JPEG", 14, 10, w, Math.min(h, 18));
    } catch {}
  }
  doc.setFontSize(16);
  doc.setTextColor(...BLEU);
  // ⚠ 26/09/2026 (Timo : « et si on enlevait BMI TOGO… le logo fait déjà le
  // job ») : avec une fiche de boutique, le titre est le NOM de la boutique,
  // comme sur le reçu ; sans fiche (relevé, dossier personnel), « BMI TOGO ».
  doc.text(texteSurPdf(titreEntete(bq)), largeur - 14, 16, { align: "right" });
  doc.setFontSize(8);
  doc.setTextColor(110, 110, 110);
  coordonneesBoutique(bq).forEach((t, i) => doc.text(t, largeur - 14, 21 + i * 4, { align: "right" }));
};
// Le bandeau bleu du titre, puis — demande Timo — le bandeau « DOCUMENT DE
// FORMATION » quand le document vient de l'espace d'entraînement. Renvoie
// la hauteur où le contenu peut commencer.
const bandeauTitre = (doc, largeur, titre, formation) => {
  doc.setFillColor(...BLEU);
  doc.rect(14, 32, largeur - 28, 10, "F");
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text(titre, largeur / 2, 39, { align: "center" });
  if (!formation) return 42;
  doc.setFillColor(180, 83, 9);
  doc.rect(14, 44, largeur - 28, 8, "F");
  doc.setFontSize(11);
  doc.setTextColor(255, 255, 255);
  doc.text("DOCUMENT DE FORMATION — SANS VALEUR", largeur / 2, 49.5, { align: "center" });
  return 54;
};
// Bandeau TOTAL : un rectangle plein aligné à droite, texte blanc à
// l'intérieur — le montant ET « FCFA » tiennent toujours, sans coupure.
const bandeauTotal = (doc, largeur, y, total, libelle = "TOTAL") => {
  const bandeauLargeur = 90;
  const bandeauX = largeur - 14 - bandeauLargeur;
  doc.setFillColor(...BLEU);
  doc.roundedRect(bandeauX, y - 6, bandeauLargeur, 11, 1.5, 1.5, "F");
  doc.setFontSize(12);
  doc.setTextColor(255, 255, 255);
  doc.text(libelle, bandeauX + 5, y + 1.5);
  doc.text(`${fmtMontant(total)} FCFA`, largeur - 18, y + 1.5, { align: "right" });
  return y + 5;
};
// Les mentions d'une offre de prix (devis ou proforma) : pas un reçu.
// Largeur de la colonne des mentions quand elles sont posées À GAUCHE des
// cadres de signature (devis) : assez étroite pour ne jamais toucher le cadre.
const MENTIONS_LARGEUR = 62;
const MENTIONS_INTERLIGNE = 3.2;
// Les DEUX phrases, écrites une seule fois : le proforma les pose en pleine
// largeur, le devis en colonne étroite à gauche de ses cadres de signature.
const phrasesOffre = (nature) => [
  `Ce document est ${nature} : il constitue une offre de prix et n'a pas de valeur comptable.`,
  "Il ne vaut pas reçu de paiement. Prix indicatifs, susceptibles de variation.",
];
const mentionsOffre = (doc, y, nature, largeurMax) => {
  doc.setTextColor(120, 120, 120);
  const phrases = phrasesOffre(nature);
  if (!largeurMax) {
    doc.setFontSize(8);
    phrases.forEach((t, i) => doc.text(t, 14, y + i * 4));
    return;
  }
  doc.setFontSize(7);
  doc.splitTextToSize(phrases.join(" "), largeurMax)
    .forEach((t, i) => doc.text(t, 14, y + i * MENTIONS_INTERLIGNE));
};
const piedDePage = (doc, largeur, hauteur) => {
  doc.setFontSize(8);
  doc.setTextColor(150, 150, 150);
  doc.text("BMI-Gestions Boutiques", largeur / 2, hauteur - 8, { align: "center" });
};

// ============ PROFORMA ============
// Document commercial remis à un client qui demande un prix. Il porte la mention
// PROFORMA (pas « Reçu ») et n'a AUCUNE valeur comptable : il n'est pas enregistré
// comme une vente, ne déduit pas le stock. C'est une simple offre de prix.
export function genererProforma(p, logo, retournerDoc = false) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const largeur = doc.internal.pageSize.getWidth();
  const hauteur = doc.internal.pageSize.getHeight();

  enteteSociete(doc, logo, largeur, p.bq);
  // Bandeau PROFORMA — bien visible, pour qu'on ne le confonde pas avec un reçu
  const yApresPf = bandeauTitre(doc, largeur, "FACTURE PROFORMA", p.formation);

  // Infos client + numéro
  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  doc.text(`N° ${p.numero}`, 14, yApresPf + 8);
  doc.text(`Date : ${p.date}`, 14, yApresPf + 13);
  if (p.boutique) doc.text(`Boutique : ${p.boutique}`, 14, yApresPf + 18);
  // 🧾 23/10/2026 (« c ») : qui a établi la proforma, par son NOM DE CONNEXION
  // (comme les reçus, jamais le nom complet).
  if (p.par) doc.text(texteSurPdf(`Établi par : ${p.par}`), 14, yApresPf + 22);
  // 🏢 29/09/2026 : l'entreprise cliente et son répondant (lib/clientEntreprise.js).
  const idPf = identiteClient(p);
  doc.text(texteSurPdf(`Client : ${idPf.titre || "—"}`), largeur - 14, yApresPf + 8, { align: "right" });
  if (p.tel) doc.text(`Tél : ${p.tel}`, largeur - 14, yApresPf + 13, { align: "right" });
  if (idPf.represente) doc.text(texteSurPdf(idPf.represente), largeur - 14, yApresPf + 18, { align: "right" });
  if (idPf.coordonnees) doc.text(texteSurPdf(idPf.coordonnees), largeur - 14, yApresPf + 22, { align: "right" });

  // Tableau des articles. 🧾 19/10/2026 : une remise sur un article a SA
  // colonne (le PDF ne la montrait nulle part : prix × qté ne donnait pas le
  // total, sans un mot) — seulement s'il y en a une.
  const avecRemiseLigne = remisesDeLignes(p.lignes) > 0;
  // ✏️ 13/11/2026 (Timo, « C oui ») : une proforma MODIFIÉE garde sa date
  // d'origine (ligne « Date ») et le DIT sur sa propre ligne, en ambre, juste
  // au-dessus des articles : « Modifiée le … — remplace la version précédente ».
  let debutTableau = yApresPf + (idPf.coordonnees || p.par ? 27 : 24);
  const modifiee = mentionModificationProforma(p);
  if (modifiee) {
    doc.setFontSize(9);
    doc.setTextColor(180, 83, 9);
    doc.text(texteSurPdf(modifiee), 14, debutTableau + 2);
    doc.setTextColor(60, 60, 60);
    debutTableau += 6;
  }
  autoTable(doc, {
    // Un titre de colonne porte son alignement (il ne reçoit pas columnStyles).
    head: [[enTete("Article"), enTete("Qté", "center"), enTete("Prix unitaire", "right"),
      ...(avecRemiseLigne ? [enTete("Remise", "right")] : []), enTete("Total", "right")]],
    body: p.lignes.map((l) => {
      const rl = Number(l.remise_ligne || 0);
      return [
        // 🧾 23/10/2026 : la fiche de l'article sous son nom, comme sur le
        // devis (Ventes passe `fiche`, lue au jour de l'impression).
        texteSurPdf(l.fiche ? `${String(l.article)}\n${String(l.fiche)}` : String(l.article)),
        String(l.qte),
        `${fmtMontant(l.pu)} F`,
        ...(avecRemiseLigne ? [rl > 0 ? `-${fmtMontant(rl)} F` : ""] : []),
        `${fmtMontant(l.total)} F`,
      ];
    }),
    startY: debutTableau,
    styles: { fontSize: 9, cellPadding: 2 },
    headStyles: { fillColor: [30, 90, 138], textColor: 255 },
    alternateRowStyles: { fillColor: [245, 247, 250] },
    columnStyles: avecRemiseLigne
      ? { 1: { halign: "center" }, 2: { halign: "right" }, 3: { halign: "right", textColor: [61, 139, 64] }, 4: { halign: "right" } }
      : { 1: { halign: "center" }, 2: { halign: "right" }, 3: { halign: "right" } },
    margin: { left: 14, right: 14 },
  });

  let y = doc.lastAutoTable.finalY + 8;
  // Sous-total et remise globale, au-dessus du bandeau TOTAL
  if (Number(p.remise_montant || 0) > 0) {
    doc.setFontSize(10);
    doc.setTextColor(60, 60, 60);
    doc.text("Sous-total :", largeur - 60, y);
    doc.text(`${fmtMontant(p.sous_total)} F`, largeur - 18, y, { align: "right" });
    y += 5;
    doc.setTextColor(61, 139, 64);
    doc.text(`Remise${pctRemiseLisible(p)} :`, largeur - 60, y);
    doc.text(`-${fmtMontant(p.remise_montant)} F`, largeur - 18, y, { align: "right" });
    doc.setTextColor(60, 60, 60);
    y += 7;
  }
  y = bandeauTotal(doc, largeur, y, p.total);

  // Mentions légales du proforma
  y += 12;
  mentionsOffre(doc, y, "une facture proforma");
  // ✏️ Modifiée : « à compter du » jour de la modification (phraseValiditeProforma).
  const validite = phraseValiditeProforma(p);
  if (validite) doc.text(texteSurPdf(validite), 14, y + 8);
  piedDePage(doc, largeur, hauteur);

  if (retournerDoc) return doc;
  doc.save(fichierPdf("Proforma", { client: p.client, numero: p.numero }));
}

// ============ DEVIS (dimensionnement solaire / garage / autre) ============
// Même présentation que le proforma, avec le statut et l'élaborateur en plus —
// utile pour la rubrique « Tous les devis » consultée par l'admin et le
// responsable commercial.
// ============ LE DEVIS, PRÉSENTATION COMMERCIALE ============
// Timo (11/09/2026) : le solaire d'abord, puis « fais le même rendu pour
// portail et autre ». UNE charpente pour les trois volets — Votre besoin,
// Équipement proposé, TOTAL DU PROJET avec acompte et solde, mentions +
// validité + bon pour accord. Seul le BLOC DU BESOIN change d'un volet à
// l'autre : chacun montre ce qu'il a, on n'invente pas un bloc vide. Un
// ancien devis sans besoins passe par la même charpente, sans ce bloc.
// Les données du devis ne changent pas : seule la mise en page.
// Aucun accès à db ici : tout vient de `d`.
const GRIS_CLAIR = [241, 245, 249];
const GRIS_TEXTE = [71, 85, 105];
const kWh = (wh) => `${(Number(wh || 0) / 1000).toFixed(1).replace(".", ",")} kWh`;
const kW = (w) => (Number(w || 0) >= 1000 ? `${(Number(w) / 1000).toFixed(1).replace(".", ",")} kW` : `${fmtMontant(w)} W`);
const nb = (x) => String(Number(x || 0)).replace(".", ",");
const LIBELLE_BATTERIE = { lifepo4: "Lithium LiFePO4", gel: "Gel", plomb: "Plomb" };
// Un titre de colonne PORTE l'alignement de sa colonne : `columnStyles` ne
// descend pas jusqu'aux en-têtes (mesuré le 11/09/2026 — « Total » commençait
// à 163 mm alors que ses montants finissaient à 195).
const enTete = (texte, halign = "left") => ({ content: texte, styles: { halign } });
// Une nouvelle page si le bloc suivant ne tient pas.
const placePour = (doc, y, hauteur, besoin) => { if (y + besoin > hauteur - 20) { doc.addPage(); return 20; } return y; };
const titreBloc = (doc, y, texte) => {
  doc.setFontSize(10);
  doc.setTextColor(...BLEU);
  doc.text(texte.toUpperCase(), 14, y);
  doc.setDrawColor(...BLEU);
  doc.setLineWidth(0.4);
  doc.line(14, y + 1.5, 14 + doc.getTextWidth(texte.toUpperCase()), y + 1.5);
  return y + 5;
};
// Les trois grandes cases du besoin : un chiffre lisible de loin, son libellé dessous.
const grandesCases = (doc, y, largeur, cases) => {
  const lc = (largeur - 28 - 8) / cases.length;
  cases.forEach(([valeur, libelle], i) => {
    const x = 14 + i * (lc + 4);
    doc.setFillColor(...GRIS_CLAIR);
    doc.roundedRect(x, y, lc, 15, 1.5, 1.5, "F");
    doc.setFontSize(String(valeur).length > 12 ? 11 : 15);
    doc.setTextColor(...BLEU);
    doc.text(String(valeur), x + lc / 2, y + 7.5, { align: "center" });
    doc.setFontSize(7.5);
    doc.setTextColor(...GRIS_TEXTE);
    doc.text(libelle, x + lc / 2, y + 12.5, { align: "center" });
  });
  return y + 19;
};
const ligneDetail = (doc, y, morceaux) => {
  const t = morceaux.filter(Boolean).join("   •   ");
  if (!t) return y;
  doc.setFontSize(8);
  doc.setTextColor(...GRIS_TEXTE);
  doc.text(t, 14, y, { maxWidth: doc.internal.pageSize.getWidth() - 28 });
  return y + 5;
};

// ---- Le bloc du besoin, volet par volet ----
function besoinSolaire(doc, d, largeur, hauteur, y) {
  const b = d.besoins;
  y = titreBloc(doc, y, "Votre besoin");
  y = grandesCases(doc, y, largeur, [
    [kWh(b.wh_jour), "Besoin estimé par jour"],
    [kW(b.puissance_simultanee), "Puissance cumulée"],
    [`${Number(b.autonomie || 1)} jour${Number(b.autonomie || 1) > 1 ? "s" : ""}`, "Autonomie souhaitée"],
  ]);
  y = ligneDetail(doc, y, [
    b.tension ? `Tension du système : ${b.tension} V` : "",
    b.type_batterie ? `Batterie : ${LIBELLE_BATTERIE[b.type_batterie] || b.type_batterie}` : "",
    // ⚡ 23/10/2026 : dit seulement en triphasé (un devis d'avant ou
    // monophasé ne change pas d'une ligne).
    b.raccordement === "tri" ? "Raccordement triphasé" : "",
  ]);
  y = placePour(doc, y, hauteur, 30);
  // 🔌 Consommation connue (25/10/2026, Timo) : pas de liste d'appareils
  // dans ce mode — on dit sur quoi le calcul s'est appuyé (la facture CEET,
  // ou la puissance cumulée × les heures d'utilisation), puis la
  // description libre du client, si elle a été donnée.
  if (b.conso_connue) {
    y = titreBloc(doc, y, "Votre consommation");
    y = ligneDetail(doc, y, [
      b.conso_connue.consommation_mensuelle_kwh ? `Consommation mensuelle (facture CEET) : ${fmtMontant(b.conso_connue.consommation_mensuelle_kwh)} kWh` : "",
      !b.conso_connue.consommation_mensuelle_kwh && b.conso_connue.puissance_cumulee_kw && b.conso_connue.heures_utilisation
        ? `Puissance cumulée : ${fmtMontant(b.conso_connue.puissance_cumulee_kw)} kW, ${fmtMontant(b.conso_connue.heures_utilisation)} h/jour`
        : "",
    ]);
    if (b.conso_connue.description) {
      y = placePour(doc, y, hauteur, 10);
      doc.setFontSize(8);
      doc.setTextColor(...GRIS_TEXTE);
      const l = doc.splitTextToSize(`Équipements du client : ${texteSurPdf(b.conso_connue.description)}`, largeur - 28);
      doc.text(l, 14, y + 1);
      y += 4 * l.length + 3;
    }
    return y;
  }
  y = titreBloc(doc, y, "Vos appareils");
  const totalW = b.appareils.reduce((s, a) => s + Number(a.puissance || 0) * qteAppareil(a), 0);
  autoTable(doc, {
    // ⚠ Capture Timo (11/09/2026) : « la puissance (W) n'est pas centrée sous
    // la ligne… même souci dans équipement proposé ». Les VALEURS étaient bien
    // à droite / au centre, mais les EN-TÊTES étaient restés à gauche : une
    // colonne ne transmet pas son alignement à son titre. On le dit donc sur
    // chaque cellule de titre — et sur le pied, qui l'ignorait aussi.
    head: [[enTete("Appareil à alimenter"), enTete("Puissance (W)", "right"), enTete("Qté", "center"), enTete("Heures / jour", "center")]],
    body: b.appareils.map((a) => [String(a.nom), fmtMontant(a.puissance), String(qteAppareil(a)), String(a.heures || 0)]),
    foot: [["Puissance totale installée", { content: `${fmtMontant(totalW)} W`, styles: { halign: "right" } }, "", ""]],
    startY: y,
    styles: { fontSize: 7.5, cellPadding: 1, textColor: GRIS_TEXTE },
    headStyles: { fillColor: GRIS_CLAIR, textColor: GRIS_TEXTE, fontStyle: "bold" },
    footStyles: { fillColor: [255, 255, 255], textColor: GRIS_TEXTE, fontStyle: "bold" },
    columnStyles: { 1: { halign: "right" }, 2: { halign: "center" }, 3: { halign: "center" } },
    margin: { left: 14, right: 14 },
  });
  return doc.lastAutoTable.finalY + 4;
}

function besoinPortail(doc, d, largeur, hauteur, y) {
  const b = d.besoins;
  const retenu = Number(b.poids_ajuste || b.poids || 0);
  // ⚠ Timo (11/09/2026) : « votre ouvrant ??? » — « ouvrant » est le mot du
  // code, pas celui du client. Le titre reprend le TYPE réel du projet :
  // « VOTRE PORTAIL COULISSANT », « VOTRE RIDEAU MÉTALLIQUE »…
  y = titreBloc(doc, y, b.type_ouvrant ? `Votre ${b.type_ouvrant}` : "Votre installation");
  y = grandesCases(doc, y, largeur, [
    [b.largeur && b.hauteur ? `${nb(b.largeur)} × ${nb(b.hauteur)} m` : "—", "Dimensions"],
    [retenu ? `${fmtMontant(retenu)} kg` : "—", "Poids retenu"],
    // La fréquence arrive déjà en clair (« Moyenne (10 à 30 cycles/j) ») :
    // le mot en grand, le détail dans la ligne dessous.
    [String(b.frequence || "—").split("(")[0].trim() || "—", "Usage quotidien"],
  ]);
  y = ligneDetail(doc, y, [
    Number(b.nb_portes) > 1 ? `${b.nb_portes} portes identiques` : "",
    Number(b.vantaux) > 1 ? `${b.vantaux} vantaux` : "",
    b.surface_porte ? `${Number(b.nb_portes) > 1 ? "Surface d'une porte" : "Surface"} : ${nb(b.surface_porte)} m²` : "",
    b.poids && Number(b.poids) !== retenu ? `Poids mesuré : ${fmtMontant(b.poids)} kg` : "",
    b.frequence ? `Usage : ${b.frequence}` : "",
    b.telecommandes ? `Télécommandes : ${b.telecommandes}` : "",
  ]);
  return y + 2;
}

function besoinAutre(doc, d, largeur, hauteur, y) {
  const b = d.besoins;
  y = titreBloc(doc, y, "Votre demande");
  autoTable(doc, {
    head: [[enTete("Ce que vous avez demandé"), enTete("Qté", "center")]],
    body: b.articles_demandes.map((a) => [String(a.nom), String(a.qte || 1)]),
    startY: y,
    styles: { fontSize: 8, cellPadding: 1.2, textColor: GRIS_TEXTE },
    headStyles: { fillColor: GRIS_CLAIR, textColor: GRIS_TEXTE, fontStyle: "bold" },
    columnStyles: { 1: { halign: "center", cellWidth: 20 } },
    margin: { left: 14, right: 14 },
  });
  return doc.lastAutoTable.finalY + 8;
}

// ---- Les blocs communs aux trois volets ----
function blocEquipement(doc, d, largeur, hauteur, y, titre = "Équipement proposé") {
  y = placePour(doc, y, hauteur, 40);
  y = titreBloc(doc, y, titre);
  // Groupé par catégorie ; un ancien devis qui n'en a aucune reste une
  // simple liste, sans en-tête de groupe inventé.
  const avecCategorie = d.lignes.some((l) => l.categorie);
  const body = [];
  if (avecCategorie) {
    // ⚠ Timo (11/09/2026, capture) : « je pense qu'il y a trop de tautologie
    // dans les équipements proposés » — « Panneaux solaires » au-dessus de
    // « Panneau 400W »… LA RÈGLE : un en-tête de catégorie n'apparaît que
    // s'il regroupe AU MOINS 2 lignes.
    // ⚠ Timo (17/10/2026, « b ») : les articles SANS titre passent AVANT les
    // catégories titrées, les frais toujours en dernier — sinon une ligne
    // seule se lisait sous le titre du groupe d'avant. L'ordre est UNE règle,
    // `groupesEquipement` (lib/lignesDevis.js).
    for (const g of groupesEquipement(d.lignes)) {
      if (g.titre) body.push([{ content: g.cat, colSpan: 4, styles: { fontStyle: "bold", fillColor: [226, 232, 240], textColor: BLEU } }]);
      g.lignes.forEach((l, i) => {
        const cellules = ligneEquipement(l);
        // Le trait qui ferme la catégorie titrée d'avant (aucune hauteur).
        body.push(g.separe && i === 0
          ? cellules.map((c) => {
            const cel = typeof c === "object" && c !== null ? c : { content: c };
            return { ...cel, styles: { ...(cel.styles || {}), lineWidth: { top: 0.5 }, lineColor: BLEU } };
          })
          : cellules);
      });
    }
  } else {
    for (const l of d.lignes) body.push(ligneEquipement(l));
  }
  autoTable(doc, {
    head: [[enTete("Désignation"), enTete("Qté", "center"), enTete("Prix unitaire", "right"), enTete("Total", "right")]],
    body,
    startY: y,
    styles: { fontSize: 8.5, cellPadding: 1.3 },
    headStyles: { fillColor: BLEU, textColor: 255 },
    columnStyles: { 1: { halign: "center", cellWidth: 16 }, 2: { halign: "right", cellWidth: 34 }, 3: { halign: "right", cellWidth: 34 } },
    margin: { left: 14, right: 14 },
  });
  // ⚠ Capture Timo (11/09/2026) : le bandeau TOTAL était dessiné PAR-DESSUS
  // « Frais d'installation ». Le bandeau ne commence pas à ce `y` : il monte
  // 6 mm PLUS HAUT (bandeauTotal dessine son rectangle de y-6 à y+5). En
  // resserrant les blancs, j'avais oublié ces 6 mm. Il faut donc rendre
  // finalY + 6 + l'écart voulu — pas l'écart seul.
  return doc.lastAutoTable.finalY + 6 + 2;
}
// Une remise est une ligne négative : elle se lit en rouge.
// 📋 Un élément à compléter après la visite (08/10/2026) n'a pas de prix :
// « Cf. visite » dans les deux colonnes de montants, en italique ambre.
const ligneEquipement = (l) => {
  if (estLigneCfVisite(l)) {
    const st = { textColor: [146, 64, 14], fontStyle: "italic" };
    return [
      { content: String(l.article), styles: st },
      { content: l.qte ? String(l.qte) : "-", styles: { halign: "center", ...st } },
      { content: MENTION_CF_VISITE, styles: { halign: "right", ...st } },
      { content: MENTION_CF_VISITE, styles: { halign: "right", ...st } },
    ];
  }
  const style = Number(l.total) < 0 ? { textColor: [185, 28, 28] } : {};
  return [
    // ⚠ La fiche technique (une pompe : « 1,1 kW · 60 m · 3 m³/h · 220 V »)
    // se lit SOUS le nom — c'est ce que le client veut savoir avant de
    // signer. Une ligne ordinaire ne porte rien et ne grandit donc pas :
    // la mise en page du bas du devis est mesurée au millimètre (§ 4).
    { content: l.fiche ? `${String(l.article)}\n${String(l.fiche)}` : String(l.article), styles: style },
    { content: String(l.qte), styles: { halign: "center", ...style } },
    { content: `${fmtMontant(l.pu)} F`, styles: { halign: "right", ...style } },
    { content: `${fmtMontant(l.total)} F`, styles: { halign: "right", fontStyle: "bold", ...style } },
  ];
};

function blocFinancier(doc, d, largeur, hauteur, y) {
  // La place a déjà été retenue pour TOUT le bas du devis (hauteurBlocFinal) :
  // ce bloc ne change plus de page de son côté.
  // 📋 Décision « B » (08/10/2026) : un devis qui porte des éléments
  // cf. visite n'a qu'un total PROVISOIRE, et aucun acompte n'est demandé.
  const aCompleter = devisACompleter(d);
  y = bandeauTotal(doc, largeur, y, d.total, aCompleter ? "TOTAL PROVISOIRE" : "TOTAL DU PROJET");
  if (aCompleter) {
    y += 6;
    doc.setFontSize(8.5); doc.setTextColor(146, 64, 14);
    for (const ligne of doc.splitTextToSize(PHRASE_A_COMPLETER, LARGEUR_PHRASE_CF)) {
      doc.text(ligne, largeur - 18, y, { align: "right" });
      y += 4;
    }
    y += 2;
    if (d.delai_installation) {
      doc.setFontSize(9); doc.setTextColor(...GRIS_TEXTE);
      doc.text(`Délai d'installation : ${d.delai_installation}`, largeur - 18, y, { align: "right" });
      y += 6;
    }
    return y;
  }
  const total = Number(d.total || 0);
  const acompte = Math.max(0, Math.min(total, Math.round(Number(d.montant_acompte ?? (total * Number(d.pct_acompte ?? 100)) / 100))));
  const solde = total - acompte;
  // ⚠ Essayé puis ABANDONNÉ le 11/09/2026 : poser les mentions dans le blanc
  // à gauche du total. Le banc a mesuré le chevauchement — la première ligne
  // (108 mm) mordait sur « Acompte à la commande (60 %) », qui commence à
  // 100 mm. Elles restent donc SOUS la colonne des montants, et les
  // millimètres cherchés ont été pris ailleurs (blancs entre les blocs,
  // cases du besoin, cadres de signature).
  y += 6;
  doc.setFontSize(9.5);
  doc.setTextColor(...GRIS_TEXTE);
  if (solde > 0) {
    const pct = d.pct_acompte !== undefined && d.pct_acompte !== null ? ` (${Number(d.pct_acompte)} %)` : "";
    doc.text(`Acompte à la commande${pct} :`, largeur - 60, y, { align: "right" });
    doc.setTextColor(...BLEU); doc.setFontSize(10.5);
    doc.text(`${fmtMontant(acompte)} FCFA`, largeur - 18, y, { align: "right" });
    y += 6;
    doc.setFontSize(9.5); doc.setTextColor(...GRIS_TEXTE);
    doc.text("Solde à l'installation :", largeur - 60, y, { align: "right" });
    doc.setTextColor(...BLEU); doc.setFontSize(10.5);
    doc.text(`${fmtMontant(solde)} FCFA`, largeur - 18, y, { align: "right" });
    y += 6;
  } else {
    doc.text("Paiement intégral à la commande.", largeur - 18, y, { align: "right" });
    y += 6;
  }
  if (d.delai_installation) {
    doc.setFontSize(9); doc.setTextColor(...GRIS_TEXTE);
    doc.text(`Délai d'installation : ${d.delai_installation}`, largeur - 18, y, { align: "right" });
    y += 6;
  }
  return y;
}

// Une image posée dans un cadre, à sa proportion, sans jamais déborder ni
// faire tomber le PDF si la donnée est illisible.
function imageDansCadre(doc, image, x, y, wMax, hMax) {
  if (!image) return false;
  try {
    const props = doc.getImageProperties(image);
    const ech = Math.min(wMax / props.width, hMax / props.height);
    const w = props.width * ech, h = props.height * ech;
    doc.addImage(image, props.fileType || "PNG", x + (wMax - w) / 2, y + (hMax - h) / 2, w, h);
    return true;
  } catch { return false; }
}

// ⚠ Timo (11/09/2026) : « un devis devrait avoir une signature ? » — le bas
// du devis ne portait QUE le cadre du client : BMI n'engageait rien. Un devis
// est pourtant un engagement de la maison (ce prix, ce matériel, ce délai,
// 15 jours). Le cadre de gauche devient donc « Pour BMI Togo » : le nom de
// celui qui l'a élaboré, sa signature personnelle si sa fiche en porte une,
// et LE cachet de l'entreprise — le même que sur les contrats, on n'en crée
// pas un deuxième. La date libre qui occupait ce cadre est descendue DANS le
// cadre du client (« la date d'en bas n'est plus importante car en haut déjà
// il y a une date » : celle du haut est la date du devis, celle d'en bas le
// jour où le client dit oui — deux dates différentes, une seule à sa place).
function blocMentions(doc, d, largeur, hauteur, y) {
  y += 3;
  // ⚠ Deux captures de Timo le 11/09/2026, dans cet ordre : « le cachet est
  // trop petit dans le cadre, l'agrandir davantage » (le cachet est CARRÉ :
  // c'est la HAUTEUR du cadre qui le bridait à 17 mm, pas sa largeur), puis
  // « les cadres des signatures sont trop trop gros, réduire au max ». Les
  // deux tiennent ensemble en serrant les marges INTÉRIEURES à presque rien :
  // cadre 56 × 30 (au lieu de 70 × 40, soit 40 % de surface en moins) et le
  // cachet dessiné à 22 mm — toujours bien plus gros que les 17 mm du départ.
  // ⚠ Capture Timo (11/09/2026, « le problème est revenu ») : le bas du devis
  // partait SEUL sur une page suivante — il ne manquait pourtant que 1 à 13 mm
  // (mesuré). Les mentions occupaient 12 mm en pleine largeur AU-DESSUS des
  // deux cadres, alors que la place à GAUCHE des cadres était blanche. Elles
  // s'y installent : même texte (mentionsOffre, la règle commune), serrées en
  // colonne étroite, et les cadres rétrécis d'autant. 15 mm rendus au devis —
  // de quoi faire tenir sur UNE page tous les devis qui débordaient de peu.
  const L = 48, H = 28, xG = MENTIONS_LARGEUR + 20, xD = largeur - 14 - L;
  doc.setDrawColor(...GRIS_TEXTE);
  doc.setLineWidth(0.3);
  doc.roundedRect(xG, y, L, H, 1.5, 1.5, "S");
  doc.roundedRect(xD, y, L, H, 1.5, 1.5, "S");
  mentionsOffre(doc, y + 3, "un devis", MENTIONS_LARGEUR);
  doc.setFontSize(7);
  doc.setTextColor(120, 120, 120);
  doc.text(`Offre valable ${VALIDITE_OFFRE_JOURS} jours à compter du ${d.date}.`, 14, y + 3 + 4 * MENTIONS_INTERLIGNE, { maxWidth: MENTIONS_LARGEUR });
  doc.setFontSize(7.5);
  doc.setTextColor(...GRIS_TEXTE);
  doc.text("Pour BMI Togo", xG + 2.5, y + 4);
  if (d.par) doc.text(texteSurPdf(nomCourtSurDocument(d.par, d.par_id)), xG + 2.5, y + 7.5);
  imageDansCadre(doc, d.signature, xG + 1, y + 8, 20, 19);
  imageDansCadre(doc, d.cachet, xG + 23, y + 7, 23, 20);
  doc.text("Bon pour accord — signature du client", xD + 2, y + 4);
  doc.text("Date : ____ / ____ / ________", xD + 2, y + H - 3);
  piedDePage(doc, largeur, hauteur);
}
// La hauteur dont le bas du devis a besoin — total, mentions et signatures
// réunis. ⚠ Timo (11/09/2026) : « est-ce possible d'avoir les signatures sur
// la même page ? ». La page ne se décide plus TROIS fois (équipement, total,
// mentions) : le total, les mentions et les deux cadres forment UN bloc
// insécable. Le client qui n'imprime que la première page n'aura plus jamais
// le matériel sans le prix ni la signature.
const hauteurBlocFinal = (d) => {
  if (devisACompleter(d)) return 12 + 4 + 2 + (d.delai_installation ? 6 : 0) + 3 + 28 + 1;
  const total = Number(d.total || 0);
  const acompte = Math.max(0, Math.min(total, Math.round(Number(d.montant_acompte ?? (total * Number(d.pct_acompte ?? 100)) / 100))));
  // Bandeau TOTAL, puis acompte / solde / délai, puis les trois lignes de
  // mentions, puis les deux cadres : la hauteur exacte, jamais une réserve
  // au jugé (c'est elle qui envoyait la signature seule sur une page 2).
  const montants = 12 + (total - acompte > 0 ? 6 : 0) + (d.delai_installation ? 6 : 0);
  // Les mentions tiennent MAINTENANT à gauche des cadres : la hauteur du bas
  // du devis, c'est le bandeau et les montants, puis la rangée cadres.
  return montants + 3 + 28 + 1;
};

// Le bloc du besoin qui convient à CE devis — null si le devis n'en porte
// pas (ancien devis) : la charpente commence alors à l'équipement.
const blocBesoin = (b) => {
  if (b && Array.isArray(b.appareils) && b.appareils.length > 0) return besoinSolaire;
  // 🔌 Consommation connue (25/10/2026) : ce mode part avec `appareils: []`
  // (décision Timo — aucune liste à détailler), donc la ligne du dessus ne
  // le voit jamais ; sans celle-ci, `besoinSolaire` n'était JAMAIS appelée
  // et la description du client disparaissait du devis (défaut trouvé par
  // Timo le 26/10/2026, réparé le jour même).
  if (b && b.conso_connue) return besoinSolaire;
  if (b && b.type_ouvrant) return besoinPortail;
  if (b && Array.isArray(b.articles_demandes) && b.articles_demandes.length > 0) return besoinAutre;
  return null;
};

// ---- 📝 La ligne « NB » du devis (Timo, 08/10/2026, « 1a, 2b ») ----
// Tapée à la main, jusqu'à 300 caractères : « NB : … » dans la place BLANCHE
// À GAUCHE du bandeau TOTAL (capture Timo, le même jour : « je préfère que le
// NB soit logé là », le cadre rouge). Une colonne de 80 mm, de 14 à 94 mm : les
// libellés de l'acompte (« Acompte à la commande (60 %) : ») commencent vers
// 100 mm — c'est cette largeur qui avait fait abandonner les mentions à cet
// endroit le 11/09/2026 (108 mm). Elle s'ouvre à la hauteur du HAUT du
// bandeau (`y - 6`) ; si elle descend plus bas que les montants, les cadres
// de signature descendent d'autant — jamais de chevauchement.
const INTERLIGNE_NB = 3.6;
const LARGEUR_NB = 80;
const lignesNb = (doc, d) => {
  const t = String(d.nb || "").trim();
  if (!t) return [];
  doc.setFontSize(8);
  return doc.splitTextToSize(texteSurPdf(`NB : ${t}`), LARGEUR_NB);
};
// ⚠ Un devis à compléter (cf. visite) écrit sa phrase sur presque toute la
// largeur juste sous le bandeau : son NB commence donc SOUS cette phrase.
const debutNb = (d) => (devisACompleter(d) ? 15.5 : -3);
// Le bas de la colonne NB (dernière ligne + 1 mm), compté depuis le `y` du bandeau.
const basNb = (lignes, d) => (lignes.length ? debutNb(d) + (lignes.length - 1) * INTERLIGNE_NB + 1 : -Infinity);
// Ce que le NB ajoute au bloc du bas quand il descend plus bas que les montants.
const surplusNb = (lignes, d) => Math.max(0, basNb(lignes, d) - (hauteurBlocFinal(d) - 32));
function blocNb(doc, lignes, y, d) {
  if (!lignes.length) return;
  doc.setFontSize(8);
  doc.setTextColor(...GRIS_TEXTE);
  lignes.forEach((l, i) => doc.text(l, 14, y + debutNb(d) + i * INTERLIGNE_NB));
}

function devisCommercial(doc, d, largeur, hauteur, yDepart) {
  const rendreBesoin = blocBesoin(d.besoins || null);
  let y = yDepart + 24;
  if (rendreBesoin) y = rendreBesoin(doc, d, largeur, hauteur, y);
  y = blocEquipement(doc, d, largeur, hauteur, y);
  const nb = lignesNb(doc, d);
  y = placePour(doc, y, hauteur, hauteurBlocFinal(d) + surplusNb(nb, d));
  blocNb(doc, nb, y, d);
  const yBandeau = y;
  y = blocFinancier(doc, d, largeur, hauteur, y);
  y = Math.max(y, yBandeau + basNb(nb, d));
  blocMentions(doc, d, largeur, hauteur, y);
}

export function genererDevis(d, logo, retournerDoc = false) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const largeur = doc.internal.pageSize.getWidth();
  const hauteur = doc.internal.pageSize.getHeight();

  enteteSociete(doc, logo, largeur, d.bq);
  // Bandeau DEVIS — `d.formation` est calculé par l'appelant (qui a accès à
  // db, ce module ne l'a pas).
  const yApres = bandeauTitre(doc, largeur, `DEVIS — ${d.titre || ""}`.trim(), d.formation);

  // Infos client + numéro + statut + élaborateur
  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  // Resserré le 11/09/2026 (Timo veut la signature sur la même page) : les
  // quatre lignes d'identité passent de 5 à 4 mm d'écart. Rien n'est retiré,
  // c'est l'air entre les lignes qui est repris — 6 mm gagnés.
  doc.text(`N° ${d.numero}`, 14, yApres + 6.5);
  doc.text(`Date : ${d.date}`, 14, yApres + 10.5);
  if (d.boutique) doc.text(`Boutique : ${d.boutique}`, 14, yApres + 14.5);
  if (d.par) doc.text(texteSurPdf(`Élaboré par : ${nomCourtSurDocument(d.par, d.par_id)}`), 14, yApres + 18.5);
  // 🏢 29/09/2026 : l'entreprise cliente, et son répondant sur la ligne libre.
  const idDv = identiteClient(d);
  doc.text(texteSurPdf(`Client : ${idDv.titre || "—"}`), largeur - 14, yApres + 6.5, { align: "right" });
  if (idDv.represente) doc.text(texteSurPdf(idDv.represente), largeur - 14, yApres + 18.5, { align: "right" });
  if (d.tel) doc.text(`Tél : ${d.tel}`, largeur - 14, yApres + 10.5, { align: "right" });
  if (d.statut) doc.text(`Statut : ${d.statut}`, largeur - 14, yApres + 14.5, { align: "right" });

  // ⚠ RELEVÉ PAR TIMO (02/09/2026) : « c'est juste les articles qui
  // apparaissent — les équipements et la charge dimensionnée devraient
  // aussi apparaître sur le devis en PDF ». Le devis GARDE ces données
  // (d.besoins, posé par le dimensionnement) ; elles sont rendues AVANT
  // l'équipement, selon le volet d'origine — reconnu à la forme des
  // besoins, ce module n'ayant pas accès à db.
  devisCommercial(doc, d, largeur, hauteur, yApres);

  if (retournerDoc) return doc;
  // ⚠ RELEVÉ PAR TIMO (02/09/2026) : le fichier doit porter le NOM DU
  // CLIENT. La règle du nom vit dans lib/core.js (nomDocument) — la même
  // pour tout ce qui s'imprime ou se télécharge.
  doc.save(fichierPdf("Devis", { client: d.client, numero: d.numero }));
}

// ============ 🧾 LA FACTURE D'UN DEVIS EXÉCUTÉ (Timo, 09/12/2026) ============
// Mêmes briques que le devis (en-tête, bandeau, tableau des lignes, bandeau
// TOTAL, pied de page). Le PDF ne calcule RIEN : `d` porte le total, le versé et
// le reste (lib/factureDevis.js). Aucune TVA : « TOTAL HT », comme le reçu.
export function genererFacture(d, logo, retournerDoc = false) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const largeur = doc.internal.pageSize.getWidth();
  const hauteur = doc.internal.pageSize.getHeight();
  enteteSociete(doc, logo, largeur, d.bq);
  const yApres = bandeauTitre(doc, largeur, "FACTURE", d.formation);
  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  doc.text(texteSurPdf(`N° ${d.numero}`), 14, yApres + 6.5);
  doc.text(`Date : ${d.date}`, 14, yApres + 10.5);
  doc.text(texteSurPdf(`Établie d'après le devis N° ${d.numeroDevis} du ${d.dateDevis}`), 14, yApres + 14.5);
  if (d.boutique) doc.text(texteSurPdf(`Boutique : ${d.boutique}`), 14, yApres + 18.5);
  const idF = identiteClient(d);
  doc.text(texteSurPdf(`Client : ${idF.titre || "—"}`), largeur - 14, yApres + 6.5, { align: "right" });
  if (d.tel) doc.text(`Tél : ${d.tel}`, largeur - 14, yApres + 10.5, { align: "right" });
  if (idF.represente) doc.text(texteSurPdf(idF.represente), largeur - 14, yApres + 14.5, { align: "right" });
  let y = blocEquipement(doc, { ...d, lignes: d.lignes || [] }, largeur, hauteur, yApres + 26, "Détail de la facture");
  y = placePour(doc, y, hauteur, 70);
  y = bandeauTotal(doc, largeur, y, d.total, "TOTAL HT");
  y += 8;
  doc.setFontSize(10);
  doc.setTextColor(60, 60, 60);
  doc.text("Déjà versé", largeur - 18 - 70, y);
  doc.text(`${fmtMontant(d.verse)} FCFA`, largeur - 18, y, { align: "right" });
  y += 7;
  doc.setFontSize(12);
  doc.setTextColor(...(Number(d.reste) > 0 ? [185, 28, 28] : [21, 128, 61]));
  doc.text(Number(d.reste) > 0 ? "RESTE À PAYER" : "SOLDE : RÉGLÉ", largeur - 18 - 70, y);
  doc.text(`${fmtMontant(d.reste)} FCFA`, largeur - 18, y, { align: "right" });
  y += 8;
  if ((d.reglements || []).length) {
    y = placePour(doc, y, hauteur, 30);
    y = titreBloc(doc, y, "Règlements reçus");
    autoTable(doc, {
      head: [[enTete("Date"), enTete("Moyen"), enTete("Montant", "right")]],
      body: d.reglements.map((r) => [String(r.date || "").slice(0, 10).split("-").reverse().join("/"), texteSurPdf(r.moyen || "—"), { content: `${fmtMontant(r.montant)} F`, styles: { halign: "right" } }]),
      startY: y,
      styles: { fontSize: 8.5, cellPadding: 1.3 },
      headStyles: { fillColor: BLEU, textColor: 255 },
      columnStyles: { 2: { halign: "right", cellWidth: 34 } },
      margin: { left: 14, right: 14 },
    });
    y = doc.lastAutoTable.finalY + 8;
  }
  y = placePour(doc, y, hauteur, 40);
  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text(texteSurPdf("Facture établie pour les travaux et fournitures du devis ci-dessus."), 14, y);
  const L = 56, H = 28, xG = largeur - 14 - L;
  doc.setDrawColor(...GRIS_TEXTE);
  doc.setLineWidth(0.3);
  doc.roundedRect(xG, y + 4, L, H, 1.5, 1.5, "S");
  doc.setFontSize(7.5);
  doc.setTextColor(...GRIS_TEXTE);
  doc.text("Pour BMI Togo", xG + 2.5, y + 8);
  imageDansCadre(doc, d.cachet, xG + 6, y + 9, 22, 18);
  imageDansCadre(doc, d.signature, xG + 30, y + 9, 22, 18);
  piedDePage(doc, largeur, hauteur);
  if (retournerDoc) return doc;
  doc.save(fichierPdf("Facture", { client: d.client, numero: d.numero }));
  return null;
}

// ============ LE DOCUMENT TECHNIQUE D'UN DEVIS SOLAIRE (Timo, 16/11/2026) ============
// Un second PDF qui SUIT le devis : mêmes briques (en-tête, bandeau, pied de
// page, bandeau de formation), aucun prix. `t` = lib/documentTechnique.js ;
// `d` = les données du devis (numéro, client, boutique…). Le PDF ne calcule
// rien : il écrit ce que la règle lui donne.
export function genererDocumentTechnique(t, d, logo, retournerDoc = false) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const largeur = doc.internal.pageSize.getWidth();
  const hauteur = doc.internal.pageSize.getHeight();
  enteteSociete(doc, logo, largeur, d.bq);
  let y = bandeauTitre(doc, largeur, `${t.titre} — ${d.titre || "Solaire"}`.trim(), d.formation);
  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  doc.text(`Devis N° ${d.numero}`, 14, y + 6.5);
  doc.text(`Date : ${d.date}`, 14, y + 10.5);
  if (d.boutique) doc.text(`Boutique : ${d.boutique}`, 14, y + 14.5);
  const idDv = identiteClient(d);
  doc.text(texteSurPdf(`Client : ${idDv.titre || "—"}`), largeur - 14, y + 6.5, { align: "right" });
  if (d.tel) doc.text(`Tél : ${d.tel}`, largeur - 14, y + 10.5, { align: "right" });
  y += 22;

  const paragraphe = (texte, taille = 8.5) => {
    doc.setFontSize(taille);
    doc.setTextColor(...GRIS_TEXTE);
    const l = doc.splitTextToSize(texteSurPdf(texte), largeur - 28);
    y = placePour(doc, y, hauteur, 4 * l.length + 2);
    doc.text(l, 14, y);
    y += 4 * l.length + 1.5;
  };
  const styles = { fontSize: 7.5, cellPadding: 1, textColor: GRIS_TEXTE };
  const headStyles = { fillColor: GRIS_CLAIR, textColor: GRIS_TEXTE, fontStyle: "bold" };

  y = titreBloc(doc, y, "1. Résumé");
  t.resume.forEach((p) => paragraphe(p));
  paragraphe(`Raccordement : ${t.libelleRaccordement}.`);
  y += 2;

  y = placePour(doc, y, hauteur, 30);
  y = titreBloc(doc, y, "2. Données recensées");
  if (t.appareils.length > 0) {
    autoTable(doc, {
      head: [[enTete("Appareil"), enTete("Puissance (W)", "right"), enTete("Qté", "center"), enTete("Puissance cumulée (W)", "right"), enTete("Heures / jour", "center"), enTete("Consommation (Wh)", "right")]],
      body: t.appareils.map((a) => [texteSurPdf(a.nom), fmtMontant(a.puissance), String(a.qte), fmtMontant(a.cumulee), nb(a.heures), fmtMontant(a.wh)]),
      foot: [["Total", "", "", { content: `${fmtMontant(t.totalCumulee)} W`, styles: { halign: "right" } }, "", { content: `${fmtMontant(t.totalWh)} Wh`, styles: { halign: "right" } }]],
      startY: y, styles, headStyles,
      footStyles: { fillColor: [255, 255, 255], textColor: GRIS_TEXTE, fontStyle: "bold" },
      columnStyles: { 1: { halign: "right" }, 2: { halign: "center" }, 3: { halign: "right" }, 4: { halign: "center" }, 5: { halign: "right" } },
      margin: { left: 14, right: 14 },
    });
    y = doc.lastAutoTable.finalY + 5;
  } else if (t.consoConnue) {
    const c = t.consoConnue;
    paragraphe([
      c.consommation_mensuelle_kwh ? `Consommation mensuelle (facture CEET) : ${fmtMontant(c.consommation_mensuelle_kwh)} kWh.` : "",
      !c.consommation_mensuelle_kwh && c.puissance_cumulee_kw && c.heures_utilisation ? `Puissance cumulée : ${nb(c.puissance_cumulee_kw)} kW, ${nb(c.heures_utilisation)} h par jour.` : "",
      c.description ? `Équipements du client : ${c.description}` : "",
    ].filter(Boolean).join(" "));
  }

  y = placePour(doc, y, hauteur, 30);
  y = titreBloc(doc, y, "3. Dimensionnement");
  paragraphe(`Heures de soleil retenues : ${nb(t.soleil)} h par jour${t.soleilNonRange ? " (valeur d'office : ce devis ne les avait pas enregistrées)" : ""}.`);
  autoTable(doc, {
    head: [[enTete("Élément"), enTete("Besoin calculé", "right"), enTete("Comment")]],
    body: t.calcul.map((c) => [c.libelle, c.valeur, texteSurPdf(c.detail)]),
    startY: y, styles, headStyles,
    columnStyles: { 0: { cellWidth: 42 }, 1: { halign: "right", cellWidth: 38 } },
    margin: { left: 14, right: 14 },
  });
  y = doc.lastAutoTable.finalY + 5;

  y = placePour(doc, y, hauteur, 30);
  y = titreBloc(doc, y, "4. Matériel retenu");
  if (t.materiel.length > 0) {
    autoTable(doc, {
      head: [[enTete("Catégorie"), enTete("Article"), enTete("Qté", "center"), enTete("Caractéristiques"), enTete("Garantie")]],
      body: t.materiel.map((m) => [texteSurPdf(m.categorie), texteSurPdf(m.article), String(nb(m.qte)), texteSurPdf(m.caracteristiques), texteSurPdf(m.garantie)]),
      startY: y, styles, headStyles,
      columnStyles: { 2: { halign: "center", cellWidth: 12 } },
      margin: { left: 14, right: 14 },
    });
    y = doc.lastAutoTable.finalY + 4;
  }
  if (t.couverture.length > 0) {
    autoTable(doc, {
      head: [[enTete("Ce que le matériel apporte"), enTete("Retenu", "right"), enTete("Comment")]],
      body: t.couverture.map((c) => [c.libelle, c.valeur, texteSurPdf(c.detail)]),
      startY: y, styles, headStyles,
      columnStyles: { 0: { cellWidth: 42 }, 1: { halign: "right", cellWidth: 30 } },
      margin: { left: 14, right: 14 },
    });
    y = doc.lastAutoTable.finalY + 3;
    paragraphe("Le matériel retenu peut s'écarter du besoin calculé : les articles se vendent par modèle entier et le choix tient compte du site.", 7.5);
  }
  y += 2;

  y = placePour(doc, y, hauteur, 30);
  y = titreBloc(doc, y, "5. Implantation, câblage et protections");
  const co = t.complement;
  if (co.vide) {
    paragraphe(`Implantation (emplacement du champ, local technique, distances) : ${PHRASE_A_CONFIRMER_PDF}`);
    paragraphe(t.cablage);
  } else {
    if (co.implantation.length > 0) {
      autoTable(doc, {
        head: [[enTete("Implantation"), enTete("Valeur")]],
        body: co.implantation.map((i) => [texteSurPdf(i.libelle), texteSurPdf(i.valeur)]),
        startY: y, styles, headStyles,
        columnStyles: { 0: { cellWidth: 70 } },
        margin: { left: 14, right: 14 },
      });
      y = doc.lastAutoTable.finalY + 4;
    } else {
      paragraphe(`Implantation (emplacement du champ, local technique, distances) : ${PHRASE_A_CONFIRMER_PDF}`);
    }
    if (co.montage) paragraphe(`Montage des panneaux : ${co.montage}`);
    // Un tableau ne commence jamais seul en bas de page (son titre sans ses lignes).
    y = placePour(doc, y, hauteur, 32);
    autoTable(doc, {
      head: [[enTete("Câble"), enTete("Trajet"), enTete("Section", "right"), enTete("Longueur", "right")]],
      body: co.cables.map((c) => [texteSurPdf(c.libelle), texteSurPdf(c.trajet), c.section || PHRASE_A_CONFIRMER_COURT, c.longueur || PHRASE_A_CONFIRMER_COURT]),
      startY: y, styles, headStyles,
      columnStyles: { 2: { halign: "right", cellWidth: 28 }, 3: { halign: "right", cellWidth: 28 } },
      margin: { left: 14, right: 14 },
    });
    y = doc.lastAutoTable.finalY + 4;
    y = placePour(doc, y, hauteur, 50);
    autoTable(doc, {
      head: [[enTete("Protection"), enTete("Prévue", "center"), enTete("Calibre", "right"), enTete("Qté", "right")]],
      body: co.protections.map((p) => [texteSurPdf(p.libelle), p.prevue ? "Oui" : PHRASE_A_CONFIRMER_COURT, p.calibre || (p.prevue ? "—" : ""), p.qte ? String(p.qte) : (p.prevue ? "—" : "")]),
      startY: y, styles, headStyles,
      columnStyles: { 1: { halign: "center", cellWidth: 28 }, 2: { halign: "right", cellWidth: 28 }, 3: { halign: "right", cellWidth: 16 } },
      margin: { left: 14, right: 14 },
    });
    y = doc.lastAutoTable.finalY + 4;
    if (co.autres) paragraphe(`Précisions : ${co.autres}`);
    paragraphe(co.phrase, 7.5);
  }
  // 📐 Le calepinage JOINT (16/12/2026) : le plan de pose, dessiné ici comme à l'écran.
  if (t.calepinage) {
    const k = t.calepinage, c = k.c, r = c.retenu;
    const echelle = Math.min(100 / c.largeurToit, 75 / c.hauteurToit);
    y = placePour(doc, y, hauteur, c.hauteurToit * echelle + 40);
    y = titreBloc(doc, y, "5 bis. Calepinage (plan de pose)");
    autoTable(doc, {
      head: [[enTete("Donnée"), enTete("Valeur")]],
      body: k.lignes.map((i) => [texteSurPdf(i.libelle), texteSurPdf(i.valeur)]),
      startY: y, styles, headStyles, columnStyles: { 0: { cellWidth: 80 } }, margin: { left: 14, right: 14 },
    });
    y = doc.lastAutoTable.finalY + 4;
    paragraphe(k.phrase);
    const lx = 14 + 2, ly = y + 2, mm = (m) => m * echelle;
    y = placePour(doc, y, hauteur, mm(c.hauteurToit) + 14);
    const oy = y + 2;
    doc.setDrawColor(71, 85, 105); doc.setFillColor(216, 180, 154); doc.setLineWidth(0.5);
    doc.rect(lx, oy, mm(c.largeurToit), mm(c.hauteurToit), "FD");
    doc.setDrawColor(245, 158, 11); doc.setLineWidth(0.2); doc.setLineDashPattern([1.2, 1], 0);
    doc.rect(lx + mm(c.marge), oy + mm(c.marge), mm(c.utileL), mm(c.utileH), "S");
    doc.setLineDashPattern([], 0);
    const entre = r.entre ?? c.ecart;
    const x0 = c.marge + (c.utileL - (r.cols * r.w + (r.cols - 1) * c.ecart)) / 2;
    let numero = 0;
    for (let ro = 0; ro < r.rows; ro++) for (let q = 0; q < r.cols; q++) {
      numero += 1;
      const px = lx + mm(x0 + q * (r.w + c.ecart)), py = oy + mm(c.marge + ro * (r.h + entre));
      const pris = !c.besoin || numero <= c.besoin;
      doc.setLineWidth(0.25);
      if (pris) { doc.setDrawColor(71, 85, 105); doc.setFillColor(23, 50, 95); } else { doc.setDrawColor(148, 163, 184); doc.setFillColor(226, 232, 240); }
      doc.rect(px, py, mm(r.w), mm(r.h), "FD");
      if (pris && mm(r.w) > 6) { doc.setFontSize(6); doc.setTextColor(255, 255, 255); doc.text(String(numero), px + mm(r.w) / 2, py + mm(r.h) / 2 + 1, { align: "center" }); }
    }
    y = oy + mm(c.hauteurToit) + 3;
    paragraphe("Panneaux foncés numérotés : ceux du devis. Panneaux gris : la place qui reste. Trait orange : la marge au bord. Plan indicatif, à vérifier sur place.", 7.5);
    // 📐 La VUE DE PROFIL (dalle / sol, 16/12/2026) : l'inclinaison, le bord bas surélevé, le bord haut, l'ombre portée.
    if (c.pose !== "toit") {
      const nR = r.mode === "plan" ? r.rows : Math.min(3, Math.max(1, r.rows));
      const profondeur = nR * r.h + Math.max(0, nR - 1) * r.entre;
      const largeurCoupe = profondeur + r.ombreSol;
      const e = Math.min(110 / largeurCoupe, 38 / r.hauteurHaut);
      const m2 = (m) => m * e;
      const virg = (n) => String(Math.round(n * 100) / 100).replace(".", ",");
      y = placePour(doc, y, hauteur, m2(r.hauteurHaut) + 26);
      doc.setFontSize(8.5); doc.setTextColor(...GRIS_TEXTE);
      doc.text("Vue de profil (Sud à gauche, Nord à droite)", 14, y + 3);
      const sol = y + 6 + m2(r.hauteurHaut), x0p = 18;
      doc.setDrawColor(71, 85, 105); doc.setLineWidth(0.6);
      doc.line(14, sol, 14 + m2(largeurCoupe) + 10, sol);
      doc.setLineWidth(0.3); doc.setDrawColor(100, 116, 139);
      const pas = r.h + r.entre;
      if (r.mode === "plan") {
        doc.line(x0p, sol, x0p, sol - m2(r.garde));
        doc.line(x0p + m2(profondeur), sol, x0p + m2(profondeur), sol - m2(r.hauteurHaut));
        doc.setDrawColor(23, 50, 95); doc.setLineWidth(1.2);
        for (let k = 0; k < r.rows; k++) {
          doc.line(x0p + m2(k * pas), sol - m2(r.garde + (r.bord * (k * pas)) / profondeur), x0p + m2(k * pas + r.h), sol - m2(r.garde + (r.bord * (k * pas + r.h)) / profondeur));
        }
        doc.setDrawColor(245, 158, 11); doc.setLineWidth(0.25); doc.setLineDashPattern([1.2, 1], 0);
        doc.line(x0p + m2(profondeur), sol - m2(r.hauteurHaut), x0p + m2(profondeur + r.ombreSol), sol);
        doc.setLineDashPattern([], 0);
      } else {
        for (let k = 0; k < nR; k++) {
          const bx = x0p + m2(k * pas), hx = bx + m2(r.h);
          doc.setDrawColor(100, 116, 139); doc.setLineWidth(0.3);
          doc.line(bx, sol, bx, sol - m2(r.garde)); doc.line(hx, sol, hx, sol - m2(r.hauteurHaut));
          doc.setDrawColor(23, 50, 95); doc.setLineWidth(1.2);
          doc.line(bx, sol - m2(r.garde), hx, sol - m2(r.hauteurHaut));
          doc.setDrawColor(245, 158, 11); doc.setLineWidth(0.25); doc.setLineDashPattern([1.2, 1], 0);
          doc.line(hx, sol - m2(r.hauteurHaut), hx + m2(r.ombreSol), sol);
          doc.setLineDashPattern([], 0);
        }
      }
      y = sol + 3;
      paragraphe(`Inclinaison ${virg(c.inclinaison)}° — bord bas à ${virg(r.garde)} m du sol, bord haut à ${virg(r.hauteurHaut)} m — ombre portée de ${virg(r.ombreSol)} m derrière ${r.mode === "plan" ? "le plan" : "chaque rangée"} (soleil à ${virg(c.soleilMin)}°). Hauteur du bord haut à vérifier pour le vent et la structure.`, 7.5);
    }
  }
  y += 2;

  y = placePour(doc, y, hauteur, 40);
  y = titreBloc(doc, y, "6. Entretien");
  autoTable(doc, {
    head: [[enTete("N°", "center"), enTete("Activité d'entretien"), ...["1 mois", "6 mois", "1 an"].map((m) => enTete(m, "center"))]],
    body: t.maintenance.map((m, i) => [String(i + 1), texteSurPdf(m.activite), ...["1 mois", "6 mois", "1 an"].map((q) => (m.quand === q ? "X" : ""))]),
    startY: y, styles, headStyles,
    columnStyles: { 0: { halign: "center", cellWidth: 9 }, 2: { halign: "center", cellWidth: 16 }, 3: { halign: "center", cellWidth: 16 }, 4: { halign: "center", cellWidth: 16 } },
    margin: { left: 14, right: 14 },
  });
  y = doc.lastAutoTable.finalY + 4;
  paragraphe("Les garanties applicables sont celles indiquées pour chaque article au paragraphe 4. Ce document ne contient aucun prix : les prix figurent sur le devis.", 7.5);

  // 7. Validation : le document ENGAGE la maison comme le devis. Mêmes cadres,
  // même cachet, même signature personnelle que « Pour BMI Togo » du devis ;
  // à droite, le cadre du client. Un bloc insécable (jamais coupé en deux pages).
  y += 2;
  y = placePour(doc, y, hauteur, 52);
  y = titreBloc(doc, y, "7. Validation");
  paragraphe(`Ce document technique accompagne le devis N° ${d.numero}. Il se lit avec lui.`, 7.5);
  const L = 88, H = 34, xG = 14, xD = largeur - 14 - L;
  doc.setDrawColor(...GRIS_TEXTE);
  doc.setLineWidth(0.3);
  doc.roundedRect(xG, y, L, H, 1.5, 1.5, "S");
  doc.roundedRect(xD, y, L, H, 1.5, 1.5, "S");
  doc.setFontSize(7.5);
  doc.setTextColor(...GRIS_TEXTE);
  doc.text("Établi par — pour BMI Togo", xG + 2.5, y + 4.5);
  if (d.par) doc.text(texteSurPdf(nomCourtSurDocument(d.par, d.par_id)), xG + 2.5, y + 8.5);
  imageDansCadre(doc, d.signature, xG + 2, y + 10, 38, 22);
  imageDansCadre(doc, d.cachet, xG + 44, y + 9, 40, 24);
  doc.text("Lu et approuvé — le client", xD + 2.5, y + 4.5);
  doc.text("Nom : ______________________________", xD + 2.5, y + 14);
  doc.text("Signature :", xD + 2.5, y + 22);
  doc.text("Date : ____ / ____ / ________", xD + 2.5, y + H - 3);
  y += H + 2;

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) { doc.setPage(i); piedDePage(doc, largeur, hauteur); }
  if (retournerDoc) return doc;
  doc.save(fichierPdf("Document technique", { client: d.client, numero: d.numero }));
}
const PHRASE_A_CONFIRMER_PDF = "à confirmer lors de la visite technique.";
const PHRASE_A_CONFIRMER_COURT = "à confirmer";

// ============ LE RELEVÉ D'UNE CAISSE CENTRALE (Timo, 12/09/2026) ============
// « Vous avez dit que c'est comme un relevé… pourquoi c'est impossible
// d'exporter pour imprimer ? » — le relevé de Chez le DG, BANQUE ou Chez le
// comptable (lib/caissesCentrales.js, `releve`) s'imprime : les briques
// communes (entête, bandeau de titre, pied de page), la période, les quatre
// lignes du relevé en grandes cases, puis les mouvements de la période dans
// l'ordre des dates. Rien n'est écrit : le PDF reprend l'écran, tel quel.
// `r` : { du, au, soldeDebut, entrees, sorties, soldeFin, mouvements }.
export function genererReleve(r, { caisse, periode, logo, formation = false, edite = "" } = {}, retournerDoc = false) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const largeur = doc.internal.pageSize.getWidth();
  const hauteur = doc.internal.pageSize.getHeight();
  const dFRl = (iso) => (iso ? String(iso).slice(0, 10).split("-").reverse().join("/") : "");
  const depuisLeDebut = String(r.du) <= "0000-01-01";
  const jusquAuBout = String(r.au) >= "9999-12-31";
  const libellePeriode = depuisLeDebut && jusquAuBout ? "Depuis le début"
    : `du ${depuisLeDebut ? "début" : dFRl(r.du)} au ${jusquAuBout ? "aujourd'hui" : dFRl(r.au)}`;

  enteteSociete(doc, logo, largeur);
  // Un tiret simple : la police de base du PDF n'écrit pas le tiret long.
  const yApres = bandeauTitre(doc, largeur, texteSurPdf(`RELEVÉ - ${caisse || ""}`), formation);
  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  doc.text(`Période : ${periode ? `${periode} (${libellePeriode})` : libellePeriode}`, 14, yApres + 7);
  if (edite) doc.text(`Édité le ${edite}`, largeur - 14, yApres + 7, { align: "right" });

  let y = grandesCases(doc, yApres + 12, largeur, [
    [`${fmtMontant(r.soldeDebut)} F`, "Solde au début"],
    [`+ ${fmtMontant(r.entrees)} F`, "Entrées de la période"],
    [`- ${fmtMontant(r.sorties)} F`, "Sorties de la période"],
    [`${fmtMontant(r.soldeFin)} F`, "Solde à la fin"],
  ]);

  const mouvements = [...(r.mouvements || [])].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  autoTable(doc, {
    head: [["Date", "Mouvement", "Boutique", "Entrée", "Sortie"]],
    body: mouvements.length
      ? mouvements.map((m) => [dFRl(m.date), texteSurPdf(m.libelle), texteSurPdf(m.boutique), m.sens === "entree" ? fmtMontant(m.montant) : "", m.sens === "sortie" ? fmtMontant(m.montant) : ""])
      : [["", "Aucun mouvement sur cette période.", "", "", ""]],
    foot: [["", "Total de la période", "", fmtMontant(r.entrees), fmtMontant(r.sorties)]],
    startY: y + 2,
    styles: { fontSize: 8, cellPadding: 1.6 },
    headStyles: { fillColor: BLEU, textColor: 255, fontSize: 8 },
    footStyles: { fillColor: GRIS_CLAIR, textColor: GRIS_TEXTE, fontStyle: "bold" },
    columnStyles: { 0: { cellWidth: 20 }, 2: { cellWidth: 34 }, 3: { cellWidth: 26, halign: "right" }, 4: { cellWidth: 26, halign: "right" } },
    margin: { left: 14, right: 14 },
    didDrawPage: () => piedDePage(doc, largeur, hauteur),
  });
  if (retournerDoc) return doc;
  doc.save(fichierPdf("Relevé", { client: caisse, numero: depuisLeDebut && jusquAuBout ? "depuis le début" : `${dFRl(r.du).replace(/\//g, "-")} au ${dFRl(r.au).replace(/\//g, "-")}` }));
  return null;
}

// ============ 🧾 L'HISTORIQUE DES PAIEMENTS DE COMMISSION (13/11/2026) ============
// Timo : « EST CE ON A UN HISTORIQUE DE PAIEMENT DE COMMISSION ? TELECHARGEABLE
// EN PDF » → « A c, B b, C oui ». Le PDF reprend l'écran TEL QUEL : les lignes
// viennent de `lignesHistorique`, le total de `resumePaiements`
// (lib/historiqueCommissions.js) — AUCUN calcul ici. Le même dessin pour
// l'historique de 👑 Mon équipe (toutes les personnes) et pour le relevé d'UNE
// personne (son bouton 📄, ou 💵 Ma commission), avec les briques communes.
// En paysage : huit colonnes. `h` : { entetes, lignes, resume: { nb, total,
// commissions, primes } } ; `fichier` : { type, client, numero } pour le nom.
const LARGEURS_HISTORIQUE = { "Date": 27, "Bénéficiaire": 44, "Type": 32, "Montant versé": 24, "Moyen": 30, "Caisse": 40, "Payé par": 20 };
export function genererHistoriqueCommissions(h, { titre = "HISTORIQUE DES PAIEMENTS DE COMMISSION", beneficiaire = "", periode = "", logo, formation = false, edite = "", fichier = {} } = {}, retournerDoc = false) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4", compress: true });
  const largeur = doc.internal.pageSize.getWidth();
  const hauteur = doc.internal.pageSize.getHeight();
  const entetes = h.entetes || [];
  const lignes = h.lignes || [];
  const r = h.resume || {};
  const iMontant = entetes.indexOf("Montant versé");

  enteteSociete(doc, logo, largeur);
  const yApres = bandeauTitre(doc, largeur, texteSurPdf(titre), formation);
  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  doc.text(texteSurPdf(`Période : ${periode || "Depuis le début"}`), 14, yApres + 7);
  if (edite) doc.text(`Édité le ${edite}`, largeur - 14, yApres + 7, { align: "right" });
  let yInfo = yApres + 7;
  if (beneficiaire) { yInfo += 5; doc.text(texteSurPdf(`Bénéficiaire : ${beneficiaire}`), 14, yInfo); }

  const y = grandesCases(doc, yInfo + 5, largeur, [
    [`${fmtMontant(r.total)} F`, "Total versé"],
    [String(Number(r.nb || 0)), "Paiements"],
    [`${fmtMontant(r.commissions)} F`, "Commissions"],
    [`${fmtMontant(r.primes)} F`, "Primes d'installation"],
  ]);
  // Chaque colonne a sa largeur (mesuré : laissées libres, « CLAUDE (90000001) »
  // et « La caisse de DEMAKPOE » se coupaient en deux) ; « Pour » prend le reste.
  const columnStyles = {};
  entetes.forEach((t, i) => {
    if (LARGEURS_HISTORIQUE[t]) columnStyles[i] = { cellWidth: LARGEURS_HISTORIQUE[t], ...(i === iMontant ? { halign: "right" } : {}) };
  });
  autoTable(doc, {
    head: [entetes.map((t, i) => enTete(texteSurPdf(t), i === iMontant ? "right" : "left"))],
    body: lignes.length
      ? lignes.map((l) => l.map((c, i) => (i === iMontant ? fmtMontant(c) : texteSurPdf(c))))
      : [[{ content: "Aucun paiement sur cette période.", colSpan: Math.max(1, entetes.length) }]],
    foot: iMontant > 0
      ? [[{ content: "Total versé sur la période", colSpan: iMontant }, { content: fmtMontant(r.total), styles: { halign: "right" } }, ...entetes.slice(iMontant + 1).map(() => "")]]
      : undefined,
    // Le total une fois, à la fin ; une ligne n'est jamais coupée entre deux pages.
    showFoot: "lastPage",
    rowPageBreak: "avoid",
    startY: y + 2,
    styles: { fontSize: 8, cellPadding: 1.6 },
    headStyles: { fillColor: BLEU, textColor: 255, fontSize: 8 },
    footStyles: { fillColor: GRIS_CLAIR, textColor: GRIS_TEXTE, fontStyle: "bold" },
    columnStyles,
    margin: { left: 14, right: 14 },
    didDrawPage: () => piedDePage(doc, largeur, hauteur),
  });
  // Ce que disent ces montants — écrit sous le tableau, jamais deviné.
  const yNote = placePour(doc, (doc.lastAutoTable?.finalY || y) + 6, hauteur, 8);
  doc.setFontSize(7.5);
  doc.setTextColor(...GRIS_TEXTE);
  doc.text(texteSurPdf("Montants réellement versés. Une part d'installation retenue pour un outil perdu est indiquée sur sa ligne. Un paiement annulé n'apparaît pas."), 14, yNote);
  if (retournerDoc) return doc;
  doc.save(fichierPdf(fichier.type || "Historique des commissions", { client: fichier.client, numero: fichier.numero }));
  return null;
}

// ============ 🔩 L'HISTORIQUE DES INTERVENTIONS D'UNE INSTALLATION (17/11/2026) ============
// Timo : « les deux, lance… en plus du fichier qu'on peut remettre au client,
// ajouter le téléchargement pour l'administration, sur lequel il y aura la cause
// probable ». Les lignes viennent de lib/interventions.js (`historiqueInstallation`) :
// ici on ne fait que les DESSINER. Avec la cause (`avecCause`), le document est
// INTERNE et le dit en rouge sous le bandeau ; sans, c'est celui qu'on remet au
// client — la cause n'y est jamais. `h` : { entetes, lignes, resume }.
const LARGEURS_INTERVENTIONS = {
  sans: { "Date": 22, "Élément": 32, "Panne": 76, "Technicien": 30, "Solution": 76, "État": 33 },
  avec: { "Date": 22, "Élément": 28, "Panne": 52, "Cause probable": 52, "Technicien": 28, "Solution": 52, "État": 35 },
};
export function genererHistoriqueInterventions(h, { client = "", installation = "", avecCause = false, logo, formation = false, edite = "", fichier = {} } = {}, retournerDoc = false) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4", compress: true });
  const largeur = doc.internal.pageSize.getWidth();
  const hauteur = doc.internal.pageSize.getHeight();
  const entetes = h.entetes || [];
  const lignes = h.lignes || [];
  const r = h.resume || {};

  enteteSociete(doc, logo, largeur);
  const yApres = bandeauTitre(doc, largeur, texteSurPdf("HISTORIQUE DES INTERVENTIONS"), formation);
  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  doc.text(texteSurPdf(`Client : ${client || "-"}${installation ? `  -  Installation : ${installation}` : ""}`), 14, yApres + 7);
  if (edite) doc.text(`Édité le ${edite}`, largeur - 14, yApres + 7, { align: "right" });
  let yInfo = yApres + 7;
  if (avecCause) {
    yInfo += 5;
    doc.setFontSize(9);
    doc.setTextColor(185, 28, 28);
    doc.text(texteSurPdf("DOCUMENT INTERNE - contient la cause probable des pannes - à ne pas remettre au client"), 14, yInfo);
    doc.setTextColor(60, 60, 60);
  }
  const delai = r.delaiMoyenJours === null || r.delaiMoyenJours === undefined ? "-" : `${String(r.delaiMoyenJours).replace(".", ",")} j`;
  const y = grandesCases(doc, yInfo + 5, largeur, [
    [String(Number(r.total || 0)), "Interventions"],
    [String(Number(r.resolues || 0)), "Résolues"],
    [String(Number(r.ouvertes || 0)), "En cours"],
    [delai, "Délai moyen de résolution"],
  ]);
  const largeurs = LARGEURS_INTERVENTIONS[avecCause ? "avec" : "sans"];
  const columnStyles = {};
  entetes.forEach((t, i) => { if (largeurs[t]) columnStyles[i] = { cellWidth: largeurs[t] }; });
  autoTable(doc, {
    head: [entetes.map((t) => enTete(texteSurPdf(t)))],
    body: lignes.length
      ? lignes.map((l) => l.map((c) => texteSurPdf(c)))
      : [[{ content: "Aucune intervention notée sur cette installation.", colSpan: Math.max(1, entetes.length) }]],
    rowPageBreak: "avoid",
    startY: y + 2,
    styles: { fontSize: 8, cellPadding: 1.6, overflow: "linebreak" },
    headStyles: { fillColor: BLEU, textColor: 255, fontSize: 8 },
    columnStyles,
    margin: { left: 14, right: 14 },
    didDrawPage: () => piedDePage(doc, largeur, hauteur),
  });
  const yNote = placePour(doc, (doc.lastAutoTable?.finalY || y) + 6, hauteur, 8);
  doc.setFontSize(7.5);
  doc.setTextColor(...GRIS_TEXTE);
  doc.text(texteSurPdf(avecCause
    ? "Document réservé à l'administration de BMI TOGO. La cause probable est une hypothèse du technicien, pas un constat."
    : "Historique des interventions de BMI TOGO sur votre installation. Pour toute question, contactez-nous."), 14, yNote);
  if (retournerDoc) return doc;
  doc.save(fichierPdf(fichier.type || "Historique des interventions", { client: fichier.client, numero: fichier.numero }));
  return null;
}

// ============ 📋 L'INVENTAIRE DES VENTES D'UNE BOUTIQUE (10/10/2026) ============
// Timo : « D a » — l'inventaire de 💰 Ventes s'imprime. La structure vient
// de lib/inventaireVentes.js ; ici on ne fait que la DESSINER, avec les
// briques communes (entête, bandeau de titre, pied de page). Aucun calcul.
export function genererInventaire(inv, { boutique = "", periode = "", logo, formation = false, edite = "" } = {}, retournerDoc = false) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const largeur = doc.internal.pageSize.getWidth();
  const hauteur = doc.internal.pageSize.getHeight();
  const dFRl = (iso) => (iso ? String(iso).slice(0, 10).split("-").reverse().join("/") : "");
  const m = (n) => fmtMontant(n);
  const signe = (n) => (Math.round(Number(n) || 0) > 0 ? `+ ${m(n)}` : Math.round(Number(n) || 0) < 0 ? `- ${m(-n)}` : "0");

  enteteSociete(doc, logo, largeur);
  // 📊 L'inventaire GÉNÉRAL (10/10/2026) : toutes les caisses, le même dessin,
  // plus le tableau par caisse et les caisses centrales.
  const general = !!inv.general;
  const caisseLue = (n) => texteSurPdf(libelleCaisse(n));
  const yApres = bandeauTitre(doc, largeur, texteSurPdf(general ? "INVENTAIRE GÉNÉRAL - toutes les boutiques" : `INVENTAIRE - ${boutique}`), formation);
  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  doc.text(texteSurPdf(`Période : ${periode}`), 14, yApres + 7);
  if (edite) doc.text(`Édité le ${edite}`, largeur - 14, yApres + 7, { align: "right" });

  let y = grandesCases(doc, yApres + 12, largeur, [
    [`${m(inv.ventes.total)} F`, "Vendu"],
    [`${m(inv.recettes.total)} F`, "Recettes"],
    [`${m(inv.depenses.total)} F`, "Dépenses"],
    [`${m(inv.caisse.tiroir)} F`, "Tiroir maintenant"],
  ]);

  const bloc = (titre, head, body, foot, colonnesDroite = []) => {
    y = placePour(doc, y, hauteur, 22);
    y = titreBloc(doc, y + 2, texteSurPdf(titre));
    const styles = {};
    colonnesDroite.forEach((c) => { styles[c] = { halign: "right" }; });
    autoTable(doc, {
      head: [head.map((h, i) => enTete(texteSurPdf(h), colonnesDroite.includes(i) ? "right" : "left"))],
      body: body.length ? body.map((r) => r.map((c) => texteSurPdf(c))) : [[texteSurPdf("Rien sur cette période."), ...head.slice(1).map(() => "")]],
      foot: foot ? [foot.map((c, i) => ({ content: texteSurPdf(c), styles: { halign: colonnesDroite.includes(i) ? "right" : "left" } }))] : undefined,
      startY: y,
      styles: { fontSize: 8, cellPadding: 1.4 },
      headStyles: { fillColor: BLEU, textColor: 255, fontSize: 8 },
      footStyles: { fillColor: GRIS_CLAIR, textColor: GRIS_TEXTE, fontStyle: "bold" },
      columnStyles: styles,
      margin: { left: 14, right: 14 },
      didDrawPage: () => piedDePage(doc, largeur, hauteur),
    });
    y = doc.lastAutoTable.finalY + 3;
  };
  const phrase = (t) => {
    if (!t) return;
    y = placePour(doc, y, hauteur, 6);
    doc.setFontSize(8);
    doc.setTextColor(...GRIS_TEXTE);
    const l = doc.splitTextToSize(texteSurPdf(t), largeur - 28);
    doc.text(l, 14, y + 1);
    y += 4 * l.length + 1;
  };

  if (general) {
    const tl = inv.totalLignes;
    bloc("Par caisse", ["Caisse", "Vendu", "Recettes", "Dépenses", "Versé", "Tiroir", "Dettes", "Écarts"],
      inv.lignes.map((l) => [caisseLue(l.boutique), m(l.vendu), m(l.recettes), m(l.depenses), m(l.verse), m(l.tiroir), m(l.dettes), `${signe(l.ecarts)}${l.nonClotures ? ` (${l.nonClotures} non clôt.)` : ""}`]),
      ["TOTAL", m(tl.vendu), m(tl.recettes), m(tl.depenses), m(tl.verse), m(tl.tiroir), m(tl.dettes), signe(tl.ecarts)], [1, 2, 3, 4, 5, 6, 7]);
    phrase("La caisse DÉPÔT CHANTIER est comptée avec les boutiques ; les magasins ne vendent pas, ils n'y sont pas. Une dette de devis n'est comptée qu'une fois.");
  }

  const v = inv.ventes;
  bloc("1. Les ventes - tous moyens de paiement", ["Moyen", "Ventes", "Montant"],
    [...v.lignes.map((l) => [l.moyen, String(l.nb), m(l.montant)]),
      ...(v.reprises.nb ? [["Reprises faites dans la période", String(v.reprises.nb), `- ${m(v.reprises.montant)}`]] : [])],
    [v.reprises.nb ? "Net" : "Total vendu", String(v.nb), m(v.reprises.nb ? v.net : v.total)], [1, 2]);
  if (v.chantier.nb) phrase(`Dont ${v.chantier.nb} vente(s) issue(s) d'un devis (${m(v.chantier.montant)} F) : leur argent va dans la caisse DÉPÔT CHANTIER, pas dans le tiroir.`);
  if (v.depots?.nb) phrase(`${v.depots.nb} dépôt(s) chantier reçu(s) (${m(v.depots.montant)} F) : pas des ventes ; ils le deviennent quand le matériel sort pour le chantier, puis à la réception.`);

  const r = inv.recettes;
  bloc("2. Les recettes - l'argent entré dans la caisse", ["Moyen", "Ventes payées", "Règlements de dettes", "Total"],
    r.lignes.map((l) => [l.moyen, m(l.ventes), m(l.reglements), m(l.total)]),
    ["Total des recettes", m(r.ventes), m(r.reglements), m(r.total)], [1, 2, 3]);

  const d = inv.depenses;
  bloc("3. Les dépenses - par catégorie", ["Catégorie", "Nombre", "Montant"],
    d.lignes.map((l) => [l.categorie, String(l.nb), m(l.montant)]),
    ["Total des dépenses", String(d.nb), m(d.total)], [1, 2]);
  if (d.total) phrase(`Dont payées par le tiroir (espèces) : ${m(d.duTiroir)} F.`);
  if (d.enAttente.nb) phrase(`En attente du DG, pas comptées : ${d.enAttente.nb} dépense(s), ${m(d.enAttente.montant)} F.`);
  if (d.rejetees.nb) phrase(`Rejetées par le DG, pas comptées : ${d.rejetees.nb} (${m(d.rejetees.montant)} F).`);
  if (d.autres.lignes.length) bloc("Autres sorties d'argent - pas des charges", ["Catégorie", "Nombre", "Montant"], d.autres.lignes.map((l) => [l.categorie, String(l.nb), m(l.montant)]), null, [1, 2]);
  if (inv.centrales) {
    inv.centrales.blocs.forEach((b) => bloc(`Payées ${b.caisse === "BANQUE" ? "par la BANQUE" : b.caisse.replace(/^Chez/, "chez")} - dans aucune boutique`, ["Catégorie", "Nombre", "Montant"],
      b.lignes.map((l) => [l.categorie, String(l.nb), m(l.montant)]), ["Total", String(b.nb), m(b.total)], [1, 2]));
    phrase(inv.centrales.total
      ? `Toutes les dépenses (boutiques + caisses centrales) : ${m(d.total + inv.centrales.total)} F.`
      : "Aucune dépense payée chez le DG, par la BANQUE ou chez le comptable sur cette période.");
  }

  const w = inv.versements;
  const etat = { valide: "validé", attente: "en attente", rejete: "rejeté" };
  bloc("4. Les versements de la période", ["Date", "Vers", "État", "Montant"],
    w.lignes.map((x) => [`${dFRl(x.date)}${x.heure ? ` ${x.heure}` : ""}`, `${general ? `${caisseLue(x.boutique)} -> ` : ""}${x.destination}${x.aPart ? " (vente ou règlement)" : ""}${x.source !== "Espèces" ? ` - depuis ${x.source}` : ""}${x.par ? ` - par ${nomSurDocument(x.par)}` : ""}`, etat[x.etat], m(x.montant)]),
    ["Total versé (rejetés exclus)", "", w.enAttente ? `dont ${m(w.enAttente)} en attente` : "", m(w.total)], [3]);

  const c = inv.caisse;
  bloc("5. La caisse", ["", "Montant"],
    [["Dans le tiroir maintenant (fonds à verser)", m(c.tiroir)],
      ...(c.fondsPlafond ? [[`Enveloppe du fonds de caisse (sur ${m(c.fondsPlafond)} F, à part du tiroir)`, m(c.enveloppe)]] : []),
      ...c.mobiles.map((x) => [`Solde ${x.libelle}${x.numero ? ` (n° ${x.numero})` : ""}, d'après les saisies`, m(x.solde)]),
      ["Tiroir la veille au soir de la période", m(c.periode.debut)],
      ["+ Entrées en espèces", m(c.periode.entrees)],
      ...(c.periode.remisesDg ? [["  dont dotation de caisse", m(c.periode.remisesDg)]] : []),
      ...(c.periode.renduEnveloppe ? [["- Retourné dans l'enveloppe", m(c.periode.renduEnveloppe)]] : []),
      ["- Dépenses payées par le tiroir", m(c.periode.depenses)],
      ["- Versements", m(c.periode.versements)]],
    [`Dans le tiroir le soir du ${dFRl(c.periode.jusquau)}`, m(c.periode.fin)], [1]);

  const t = inv.dettes;
  bloc("6. Les dettes", ["", "Nombre", "Montant"],
    [["Créées dans la période", String(t.creees.nb), m(t.creees.montant)],
      ["Règlements reçus dans la période", String(t.reglees.nb), m(t.reglees.montant)],
      ["En retard (plus de 30 jours)", String(t.retard.nb), m(t.retard.montant)],
      ...(t.reservations.nb ? [["Réservations en cours (reste)", String(t.reservations.nb), m(t.reservations.montant)]] : [])],
    ["Reste total à recouvrer", String(t.reste.nb), m(t.reste.montant)], [1, 2]);
  if (t.retard.lignes.length) bloc("Dettes en retard", ["Client", "Depuis le", "Jours", "Reste"], t.retard.lignes.map((x) => [`${x.client || "-"}${x.numero ? ` (${x.numero})` : ""}${general && x.boutique ? ` - ${caisseLue(x.boutique)}` : ""}`, dFRl(x.date), String(x.jours), m(x.reste)]), null, [2, 3]);

  const k = inv.comptage;
  if (general) bloc("7. Le comptage - ce qui a été compté aux clôtures", ["Caisse", "Clôtures", "Jours avec écart", "Écarts"],
    k.parBoutique.map((l) => [`${caisseLue(l.boutique)}${l.nonClotures.length ? ` - non clôturé : ${l.nonClotures.map(dFRl).join(", ")}` : ""}`, String(l.nbClotures), String(l.joursAvecEcart), signe(l.totalEcarts)]),
    [`Total des écarts (${k.nbClotures} clôture(s))`, "", "", signe(k.totalEcarts)], [1, 2, 3]);
  else bloc("7. Le comptage - ce qui a été compté aux clôtures", ["Jour", "Attendu", "Compté", "Écart"],
    k.lignes.map((l) => [`${dFRl(l.date)}${l.par ? ` - ${nomSurDocument(l.par)}` : ""}${l.bouge ? " (a bougé après la clôture)" : ""}`, m(l.attendu),
      l.statut === "cloture" ? m(l.compte) : (l.statut === "aujourdhui" ? "pas encore clôturé" : "NON CLÔTURÉ"),
      l.statut === "cloture" ? signe(l.ecart) : ""]),
    [`Total des écarts (${k.nbClotures} clôture(s))`, "", "", signe(k.totalEcarts)], [1, 2, 3]);
  if (k.nonClotures.length && !general) phrase(`Journées non clôturées : ${k.nonClotures.map(dFRl).join(", ")}.`);
  phrase("Écart négatif = il manquait de l'argent dans le tiroir ; positif = il y en avait trop. Le fonds de caisse (l'enveloppe) n'est jamais compté.");

  if (retournerDoc) return doc;
  doc.save(fichierPdf(general ? "Inventaire général" : "Inventaire", { client: general ? "toutes les boutiques" : boutique, numero: String(periode || "").replace(/\//g, "-") }));
  return null;
}

// ============ 📄 LE DOSSIER PERSONNEL D'UN CLIENT (droit d'accès, 18/09/2026) ============
// Timo : « lance le point 2 » — répondre à « qu'est-ce que vous avez sur
// moi ? » en un bouton. La structure vient de lib/dossierPersonnel.js ; ici
// on ne fait que la DESSINER, avec les mêmes briques que le relevé (entête,
// bandeau de titre, pied de page). Aucune donnée n'est choisie ici.
//
// ⚠ Tout texte venu des données passe par texteSurPdf : sans lui, un « → »
// ou un tiret long fait basculer jsPDF en lettres espacées (capture Timo,
// 12/09/2026 — « V e r s e m e n t »).
export function genererDossierPersonnel(vue, { logo, formation = false, edite = "", client = "" } = {}, retournerDoc = false) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const largeur = doc.internal.pageSize.getWidth();
  const hauteur = doc.internal.pageSize.getHeight();

  enteteSociete(doc, logo, largeur);
  const yApres = bandeauTitre(doc, largeur, texteSurPdf("VOS DONNÉES PERSONNELLES"), formation);
  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  doc.text(texteSurPdf("Document établi à votre demande"), 14, yApres + 7);
  if (edite) doc.text(`Édité le ${edite}`, largeur - 14, yApres + 7, { align: "right" });

  // ---- Votre identité
  let y = titreBloc(doc, yApres + 13, "VOTRE IDENTITÉ");
  autoTable(doc, {
    body: (vue.identite || []).map(([l, x]) => [texteSurPdf(l), texteSurPdf(x)]),
    startY: y,
    theme: "plain",
    styles: { fontSize: 9, cellPadding: 1.4 },
    columnStyles: { 0: { cellWidth: 55, textColor: GRIS_TEXTE }, 1: { fontStyle: "bold" } },
    margin: { left: 14, right: 14 },
    didDrawPage: () => piedDePage(doc, largeur, hauteur),
  });
  y = doc.lastAutoTable.finalY + 4;

  // ---- Une section par famille de données
  for (const s of vue.sections || []) {
    y = titreBloc(doc, placePour(doc, y + 3, hauteur, 26), texteSurPdf(s.titre));
    const colonnes = {};
    (s.alignDroite || []).forEach((i) => { colonnes[i] = { halign: "right" }; });
    autoTable(doc, {
      head: [s.colonnes.map((c, i) => enTete(texteSurPdf(c), (s.alignDroite || []).includes(i) ? "right" : "left"))],
      body: s.lignes.length
        ? s.lignes.map((l) => l.map((x) => texteSurPdf(x)))
        : [[{ content: texteSurPdf(s.vide), colSpan: s.colonnes.length, styles: { textColor: GRIS_TEXTE } }]],
      startY: y,
      styles: { fontSize: 8, cellPadding: 1.5, overflow: "linebreak" },
      headStyles: { fillColor: BLEU, textColor: 255, fontSize: 8 },
      columnStyles: colonnes,
      margin: { left: 14, right: 14 },
      didDrawPage: () => piedDePage(doc, largeur, hauteur),
    });
    y = doc.lastAutoTable.finalY + 2;
  }

  // ---- Vos droits
  y = titreBloc(doc, placePour(doc, y + 5, hauteur, 40), "VOS DROITS SUR CES DONNÉES");
  doc.setFontSize(8);
  doc.setTextColor(60, 60, 60);
  for (const m of vue.mentions || []) {
    const lignes = doc.splitTextToSize(texteSurPdf(m), largeur - 28);
    y = placePour(doc, y, hauteur, lignes.length * 3.6 + 4);
    doc.text(lignes, 14, y);
    y += lignes.length * 3.6 + 2.5;
  }
  piedDePage(doc, largeur, hauteur);

  if (retournerDoc) return doc;
  doc.save(fichierPdf("Dossier personnel", { client }));
  return null;
}

// ============ 📨 LA DEMANDE DE PRIX À UN FOURNISSEUR (11/11/2026) ============
// Timo : « est-ce possible que le document soit en anglais ? » — oui : les mots
// viennent de lib/demandesPrix.js (`motsPdf`, anglais d'office, français au
// choix). Le prix se laisse VIDE : c'est le fournisseur qui le remplit.
// `d` : { numero, le, lignes, note, langue } ; `fournisseur` : son nom ;
// `bq` : la fiche de la boutique (téléphone, e-mail).
export function genererDemandePrix(d, { fournisseur = "", bq = null, logo, formation = false } = {}, retournerDoc = false) {
  const m = motsPdf(d.langue);
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const largeur = doc.internal.pageSize.getWidth();
  const hauteur = doc.internal.pageSize.getHeight();
  const dateDoc = String(d.le || today()).slice(0, 10).split("-").reverse().join("/");
  if (logo) {
    try {
      const props = doc.getImageProperties(logo);
      const w = 30;
      doc.addImage(logo, "JPEG", 14, 10, w, Math.min((props.height * w) / props.width, 18));
    } catch {}
  }
  const tel = (bq && bq.tel) || "+228 99 96 84 88";
  const email = (bq && bq.email) || EMAIL_BMI_DEFAUT;
  doc.setFontSize(16);
  doc.setTextColor(...BLEU);
  doc.text("BMI TOGO", largeur - 14, 16, { align: "right" });
  doc.setFontSize(8);
  doc.setTextColor(110, 110, 110);
  [m.lomé, texteSurPdf(`${m.tel} : ${tel}  ·  ${m.email} : ${email}`), `${NIF_BMI}  ·  ${RCCM_BMI}`]
    .forEach((t, i) => doc.text(t, largeur - 14, 21 + i * 4, { align: "right" }));
  doc.setFillColor(...BLEU);
  doc.rect(14, 32, largeur - 28, 10, "F");
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text(m.titre, largeur / 2, 39, { align: "center" });
  let y = 42;
  if (formation) {
    doc.setFillColor(180, 83, 9);
    doc.rect(14, 44, largeur - 28, 8, "F");
    doc.setFontSize(11);
    doc.text(m.formation, largeur / 2, 49.5, { align: "center" });
    y = 54;
  }
  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  doc.text(texteSurPdf(`${m.numero} ${d.numero}`), 14, y + 8);
  doc.text(`${m.date} : ${dateDoc}`, 14, y + 13);
  doc.text(texteSurPdf(`${m.livraison} : ${m.lomé}`), 14, y + 18);
  if (fournisseur) {
    doc.setFontSize(10);
    doc.setTextColor(30, 30, 30);
    doc.text(texteSurPdf(`${m.a} : ${fournisseur}`), largeur - 14, y + 8, { align: "right" });
  }
  autoTable(doc, {
    head: [m.colonnes.map((t, i) => ({ content: t, styles: { halign: i === 0 || i === 2 ? "center" : "left" } }))],
    body: (d.lignes || []).map((l, i) => [String(i + 1), texteSurPdf(l.precision ? `${l.nom}\n${l.precision}` : l.nom), String(l.qte), "", ""]),
    startY: y + 24,
    styles: { fontSize: 9, cellPadding: 2.2, minCellHeight: 9 },
    headStyles: { fillColor: BLEU, textColor: 255, fontSize: 9 },
    columnStyles: { 0: { cellWidth: 9, halign: "center" }, 2: { cellWidth: 16, halign: "center" }, 3: { cellWidth: 34 }, 4: { cellWidth: 34 } },
    margin: { left: 14, right: 14 },
    didDrawPage: () => piedDePage(doc, largeur, hauteur),
  });
  y = doc.lastAutoTable.finalY + 8;
  if (d.note) {
    doc.setFontSize(9);
    doc.setTextColor(30, 30, 30);
    const lignesNote = doc.splitTextToSize(texteSurPdf(`${m.note} : ${d.note}`), largeur - 28);
    doc.text(lignesNote, 14, y);
    y += lignesNote.length * 4.5 + 3;
  }
  if (y > hauteur - 60) { doc.addPage(); piedDePage(doc, largeur, hauteur); y = 20; }
  doc.setFontSize(10);
  doc.setTextColor(...BLEU);
  doc.text(m.demandeTitre, 14, y);
  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  m.demandes.forEach((t, i) => doc.text(texteSurPdf(`- ${t}`), 18, y + 6 + i * 5));
  y += 6 + m.demandes.length * 5 + 4;
  doc.text(texteSurPdf(m.retour), 14, y);
  doc.text(texteSurPdf(`${m.contact} : ${tel}  ·  ${email}`), 14, y + 5);
  doc.setTextColor(...BLEU);
  doc.text(m.merci, 14, y + 12);
  if (retournerDoc) return doc;
  doc.save(fichierPdf(d.langue === "fr" ? "Demande de prix" : "RFQ", { client: fournisseur, numero: d.numero }));
  return null;
}

// ============ 💰 LE CAPITAL EN STOCK, ET CE QUI DORT (02/12/2026) ============
// Timo : « tous les articles en stock et dormants, avec possibilité d'exporter
// chacun » → « oui, aussi en PDF ». Le PDF reprend l'écran TEL QUEL : les lignes
// viennent de `lib/capitalStock.js` — AUCUN calcul de valeur ici. Une liste,
// A4 paysage ; la colonne « Dernière vente » seulement pour les dormants.
// `d` : { lignes, total (valeur), titre, avecDerniereVente }.
export function genererCapitalStock(d, { periode = "", boutique = "", domaine = "", logo, formation = false, edite = "" } = {}, retournerDoc = false) {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4", compress: true });
  const largeur = doc.internal.pageSize.getWidth();
  const hauteur = doc.internal.pageSize.getHeight();
  const dFRl = (iso) => (iso ? String(iso).slice(0, 10).split("-").reverse().join("/") : "");
  enteteSociete(doc, logo, largeur);
  const yApres = bandeauTitre(doc, largeur, texteSurPdf(d.titre || "CAPITAL EN STOCK"), formation);
  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  const filtres = [boutique ? `Boutique : ${boutique}` : "Toutes les boutiques", domaine ? `Domaine : ${domaine}` : "Tous les domaines", periode ? `Sans vente sur : ${periode}` : ""].filter(Boolean).join("  -  ");
  doc.text(texteSurPdf(filtres), 14, yApres + 7);
  if (edite) doc.text(`Édité le ${edite}`, largeur - 14, yApres + 7, { align: "right" });
  const lignes = d.lignes || [];
  const y = grandesCases(doc, yApres + 12, largeur, [
    [`${fmtMontant(d.total)} F`, d.avecDerniereVente ? "Valeur du stock dormant" : "Valeur du stock"],
    [String(lignes.length), "Articles"],
  ]);
  const avec = !!d.avecDerniereVente;
  autoTable(doc, {
    head: [["Article", "Domaine", "Boutique", "Stock", "Prix d'achat", "Valeur", ...(avec ? ["Dernière vente"] : [])]],
    body: lignes.length
      ? lignes.map((a) => [texteSurPdf(a.nom), texteSurPdf(a.domaine), texteSurPdf(a.boutique), String(a.stock), fmtMontant(a.prixAchat), fmtMontant(a.valeur), ...(avec ? [a.derniereVente ? dFRl(a.derniereVente) : "jamais vendu"] : [])])
      : [["Aucun article.", "", "", "", "", "", ...(avec ? [""] : [])]],
    foot: [["TOTAL", "", "", "", "", fmtMontant(d.total), ...(avec ? [""] : [])]],
    startY: y + 2,
    styles: { fontSize: 8, cellPadding: 1.6 },
    headStyles: { fillColor: BLEU, textColor: 255, fontSize: 8 },
    footStyles: { fillColor: GRIS_CLAIR, textColor: GRIS_TEXTE, fontStyle: "bold" },
    columnStyles: { 3: { halign: "right", cellWidth: 16 }, 4: { halign: "right", cellWidth: 28 }, 5: { halign: "right", cellWidth: 30 }, 6: { cellWidth: 28 } },
    margin: { left: 14, right: 14 },
    didDrawPage: () => piedDePage(doc, largeur, hauteur),
  });
  if (retournerDoc) return doc;
  doc.save(fichierPdf(avec ? "Stock dormant" : "Stock", { client: [boutique, domaine].filter(Boolean).join(" - ") || "tous", numero: periode || "" }));
  return null;
}


// ============ 📑 DOSSIER D'APPEL D'OFFRES (étape 2B, 17/12/2026) ============
// UN seul PDF (page de garde, fiche de contrôle, sommaire, puis les parties)
// ou, avec `sections`, un fichier PAR PARTIE (offre technique, offre
// financière, pièces administratives) : la même fabrique, un autre choix de
// parties. Les parties, dans l'ordre : "technique" (site, descriptif, calculs
// du devis lié, entretien, présentation de BMI et références), "financier"
// (chaque proposition : lignes, frais, HT, TVA, TTC et le total en lettres),
// "pieces" (la liste des pièces administratives, cochées ou non).
// `ctx` : { bq, formation, tva, t (le document technique du devis lié, sinon
// null), presentation, references, edite }. Le PDF ne calcule rien d'autre :
// les totaux viennent de calculerProposition, les mots de montantEnLettres.
export const PARTIES_DOSSIER_AO = {
  technique: "Offre technique",
  financier: "Offre financière",
  pieces: "Pièces administratives",
};
export function genererDossierAO(ao, ctx = {}, { sections = ["technique", "financier", "pieces"], logo = null } = {}, retournerDoc = false) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const largeur = doc.internal.pageSize.getWidth();
  const hauteur = doc.internal.pageSize.getHeight();
  const complet = sections.length === 3;
  const titreDoc = complet ? "DOSSIER D'APPEL D'OFFRES" : PARTIES_DOSSIER_AO[sections[0]].toUpperCase();
  const t = ctx.t || null;
  const styles = { fontSize: 8, cellPadding: 1.2, textColor: GRIS_TEXTE };
  const headStyles = { fillColor: GRIS_CLAIR, textColor: GRIS_TEXTE, fontStyle: "bold" };
  const refAO = texteSurPdf(ao.reference || ao.intitule || "");

  enteteSociete(doc, logo, largeur, ctx.bq || null);
  let y = bandeauTitre(doc, largeur, titreDoc, ctx.formation);
  y += 6;
  doc.setFontSize(15); doc.setTextColor(...BLEU);
  const intitule = doc.splitTextToSize(texteSurPdf(ao.intitule || ao.reference || "Appel d'offres"), largeur - 28);
  doc.text(intitule, 14, y); y += 7 * intitule.length;
  doc.setFontSize(9.5); doc.setTextColor(...GRIS_TEXTE);
  const infos = [
    ["Référence", ao.reference], ["Maître d'ouvrage", ao.maitre_ouvrage], ["Lieu du projet", ao.lieu],
    ...DATES_CLES.filter(([k]) => ao.dates?.[k]).map(([k, nom]) => [nom.replace(/^\S+\s/, ""), dFR(ao.dates[k])]),
    ["Statut", libelleStatutAO(ao.statut).replace(/^\S+\s/, "")],
  ].filter(([, v]) => v);
  infos.forEach(([k, v]) => { doc.text(`${k} : ${texteSurPdf(v)}`, 14, y); y += 5; });
  y += 3;
  y = titreBloc(doc, y, "Fiche de contrôle");
  autoTable(doc, {
    head: [[enTete("Étape"), enTete("Nom"), enTete("Date et signature")]],
    body: ETAPES_CONTROLE.map(([k, nom]) => [nom, texteSurPdf(ao.controle?.[k] || ""), ""]),
    startY: y, styles: { ...styles, minCellHeight: 9 }, headStyles, columnStyles: { 0: { cellWidth: 40 }, 2: { cellWidth: 60 } },
    margin: { left: 14, right: 14 },
  });
  y = doc.lastAutoTable.finalY + 6;
  const ySommaire = y;           // le sommaire se remplit à la fin (il connaît alors les pages)
  const parties = [];            // { titre, page }

  const paragraphe = (texte, taille = 9) => {
    doc.setFontSize(taille); doc.setTextColor(...GRIS_TEXTE);
    const lignes = doc.splitTextToSize(texteSurPdf(texte), largeur - 28);
    for (const l of lignes) { y = placePour(doc, y, hauteur, 5); doc.text(l, 14, y); y += 4.4; }
    y += 1.5;
  };
  const nouvellePartie = (titre) => {
    doc.addPage(); y = 20;
    parties.push({ titre, page: doc.internal.getNumberOfPages() });
    y = titreBloc(doc, y, titre) + 2;
  };
  let n = 0;
  const numero = (titre) => `${++n}. ${titre}`;

  if (sections.includes("technique")) {
    if (ao.site) { nouvellePartie(numero("Présentation du site")); paragraphe(ao.site); }
    nouvellePartie(numero("Offre technique"));
    if (ao.technique_texte) paragraphe(ao.technique_texte);
    if (t) {
      if (t.appareils.length > 0) {
        y = placePour(doc, y, hauteur, 30);
        autoTable(doc, {
          head: [[enTete("Appareil"), enTete("Puissance (W)", "right"), enTete("Qté", "center"), enTete("Cumulée (W)", "right"), enTete("Heures / jour", "center"), enTete("Consommation (Wh)", "right")]],
          body: t.appareils.map((a) => [texteSurPdf(a.nom), fmtMontant(a.puissance), String(a.qte), fmtMontant(a.cumulee), nb(a.heures), fmtMontant(a.wh)]),
          foot: [["Total", "", "", { content: `${fmtMontant(t.totalCumulee)} W`, styles: { halign: "right" } }, "", { content: `${fmtMontant(t.totalWh)} Wh`, styles: { halign: "right" } }]],
          startY: y, styles, headStyles, footStyles: { fillColor: [255, 255, 255], textColor: GRIS_TEXTE, fontStyle: "bold" },
          columnStyles: { 1: { halign: "right" }, 2: { halign: "center" }, 3: { halign: "right" }, 4: { halign: "center" }, 5: { halign: "right" } },
          margin: { left: 14, right: 14 },
        });
        y = doc.lastAutoTable.finalY + 5;
      }
      y = placePour(doc, y, hauteur, 30);
      autoTable(doc, {
        head: [[enTete("Dimensionnement"), enTete("Besoin calculé", "right"), enTete("Comment")]],
        body: t.calcul.map((c) => [c.libelle, c.valeur, texteSurPdf(c.detail)]),
        startY: y, styles, headStyles, columnStyles: { 0: { cellWidth: 42 }, 1: { halign: "right", cellWidth: 38 } }, margin: { left: 14, right: 14 },
      });
      y = doc.lastAutoTable.finalY + 5;
      if (t.materiel.length > 0) {
        y = placePour(doc, y, hauteur, 30);
        autoTable(doc, {
          head: [[enTete("Catégorie"), enTete("Article"), enTete("Qté", "center"), enTete("Caractéristiques"), enTete("Garantie")]],
          body: t.materiel.map((m) => [texteSurPdf(m.categorie), texteSurPdf(m.article), String(nb(m.qte)), texteSurPdf(m.caracteristiques), texteSurPdf(m.garantie)]),
          startY: y, styles, headStyles, columnStyles: { 2: { halign: "center", cellWidth: 12 } }, margin: { left: 14, right: 14 },
        });
        y = doc.lastAutoTable.finalY + 5;
      }
      nouvellePartie(numero("Plan d'entretien"));
      autoTable(doc, {
        head: [[enTete("N°", "center"), enTete("Activité d'entretien"), ...["1 mois", "6 mois", "1 an"].map((m) => enTete(m, "center"))]],
        body: t.maintenance.map((m, i) => [String(i + 1), texteSurPdf(m.activite), ...["1 mois", "6 mois", "1 an"].map((q) => (m.quand === q ? "X" : ""))]),
        startY: y, styles, headStyles, columnStyles: { 0: { halign: "center", cellWidth: 9 }, 2: { halign: "center", cellWidth: 16 }, 3: { halign: "center", cellWidth: 16 }, 4: { halign: "center", cellWidth: 16 } },
        margin: { left: 14, right: 14 },
      });
      y = doc.lastAutoTable.finalY + 4;
    }
    if (ctx.presentation || ctx.references) {
      nouvellePartie(numero("Présentation de BMI TOGO et références"));
      if (ctx.presentation) paragraphe(ctx.presentation);
      if (ctx.references) {
        y = titreBloc(doc, y + 2, "Références") + 1;
        String(ctx.references).split("\n").map((l) => l.trim()).filter(Boolean).forEach((l) => paragraphe(`- ${l}`));
      }
    }
  }

  if (sections.includes("financier")) {
    nouvellePartie(numero("Offre financière"));
    const props = ao.propositions || [];
    if (props.length === 0) paragraphe("Aucune proposition n'a encore été établie.");
    props.forEach((pr, i) => {
      const c = calculerProposition(pr, ctx.tva);
      y = placePour(doc, y, hauteur, 50);
      if (props.length > 1 || pr.nom) { doc.setFontSize(10.5); doc.setTextColor(...BLEU); doc.text(texteSurPdf(`Proposition ${i + 1} — ${pr.nom || ""}`), 14, y); y += 4; }
      autoTable(doc, {
        head: [[enTete("N°", "center"), enTete("Désignation"), enTete("Qté", "center"), enTete("Prix unitaire", "right"), enTete("Total", "right")]],
        body: pr.lignes.map((l, k) => [String(k + 1), texteSurPdf(l.designation), String(nb(l.qte)), fmtMontant(l.pu), fmtMontant(totalLigne(l))]),
        startY: y, styles, headStyles,
        columnStyles: { 0: { halign: "center", cellWidth: 9 }, 2: { halign: "center", cellWidth: 14 }, 3: { halign: "right", cellWidth: 30 }, 4: { halign: "right", cellWidth: 32 } },
        margin: { left: 14, right: 14 },
      });
      y = doc.lastAutoTable.finalY + 3;
      const lignesTot = [
        ["Total articles", c.articles], ...(c.transport ? [["Transport", c.transport]] : []), ...(c.installation ? [["Installation", c.installation]] : []),
        ...(c.remise ? [["Remise", -c.remise]] : []), ["TOTAL HT", c.ht], [`TVA ${nb(ctx.tva)} %`, c.tva], ["TOTAL TTC", c.ttc],
      ];
      y = placePour(doc, y, hauteur, lignesTot.length * 5 + 16);
      autoTable(doc, {
        body: lignesTot.map(([k, v]) => [k, `${v < 0 ? "- " : ""}${fmtMontant(Math.abs(v))} FCFA`]),
        startY: y, styles: { ...styles, fontStyle: "normal" }, theme: "plain",
        columnStyles: { 0: { halign: "right", fontStyle: "bold" }, 1: { halign: "right", cellWidth: 40, fontStyle: "bold" } },
        margin: { left: largeur - 14 - 100, right: 14 },
        didParseCell: (h) => { if (h.row.index >= lignesTot.length - 3) { h.cell.styles.textColor = BLEU; } },
      });
      y = doc.lastAutoTable.finalY + 3;
      paragraphe(`Arrêtée la présente proposition à la somme de : ${montantEnLettres(c.ttc)} toutes taxes comprises.`, 8.5);
      y += 4;
    });
  }

  if (sections.includes("pieces")) {
    nouvellePartie(numero("Pièces administratives"));
    autoTable(doc, {
      head: [[enTete("Pièce"), enTete("Obtenue", "center")]],
      body: (ao.pieces || []).map((p) => [texteSurPdf(p.nom), p.fait ? "Oui" : "À obtenir"]),
      startY: y, styles, headStyles, columnStyles: { 1: { halign: "center", cellWidth: 28 } }, margin: { left: 14, right: 14 },
    });
    y = doc.lastAutoTable.finalY + 4;
  }

  // Le sommaire, rempli à la fin (page 1) quand on connaît les pages.
  if (parties.length > 0) {
    doc.setPage(1);
    let ys = titreBloc(doc, ySommaire, "Sommaire") + 1;
    doc.setFontSize(9); doc.setTextColor(...GRIS_TEXTE);
    parties.forEach((p) => { doc.text(texteSurPdf(p.titre), 14, ys); doc.text(String(p.page), largeur - 14, ys, { align: "right" }); ys += 5; });
  }
  // Pied de chaque page : la référence et « Page X / N ».
  const total = doc.internal.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setFontSize(8); doc.setTextColor(150, 150, 150);
    doc.text(refAO, 14, hauteur - 8);
    doc.text(`Page ${i} / ${total}`, largeur - 14, hauteur - 8, { align: "right" });
  }
  if (retournerDoc) return doc;
  doc.save(fichierPdf(complet ? "Appel d'offres" : `Appel d'offres - ${PARTIES_DOSSIER_AO[sections[0]]}`, { client: ao.reference || ao.intitule || "", numero: "" }));
  return doc;
}
