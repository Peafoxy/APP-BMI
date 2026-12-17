// ============================================================
// lib/appelsOffres.js — L'ONGLET 📑 AO (APPELS D'OFFRES) : LA RÈGLE
// (15/12/2026, « Tout admin par défaut… TVA à renseigner dans le
// paramétrage… un seul fichier, ou plusieurs »).
//
// Timo : un onglet pour préparer un dossier d'appel d'offres (comme celui du
// concurrent KYA pour le CMS Ségbé) : fiche, dates clés, fiche de contrôle,
// pièces administratives, puis offre technique et financière.
//
// ÉTAPE 1 (ici) : la fiche de l'appel d'offres, ses dates, sa fiche de
// contrôle, la liste de ses pièces, et sa création depuis un devis solaire.
//   • Table À PART (`appels_offres`, supabase/appels-offres-1-table.sql) :
//     les prix et les marges d'un dossier ne descendent QUE chez les
//     administrateurs — masquer à l'écran ne protège rien.
//   • Pour l'instant : les administrateurs seuls. Donner l'onglet à
//     d'autres personnes viendra plus tard (il n'existe pas encore de droit
//     « onglet accordé »).
//   • Le mur formation / réel : la fiche porte `formation`.
//
// Règle pure, sans import : lue par l'écran, par le banc et (plus tard) par
// le serveur. Rien n'est écrit ici.
// ============================================================

export const STATUTS_AO = [
  ["preparation", "📝 En préparation"],
  ["depose", "📤 Déposé"],
  ["gagne", "🏆 Gagné"],
  ["perdu", "✖ Perdu"],
];
export const STATUT_PREPARATION = "preparation";
export const libelleStatutAO = (s) => (STATUTS_AO.find(([c]) => c === s) || STATUTS_AO[0])[1];

export const REFERENCE_MAX = 60;
export const TEXTE_MAX = 200;
export const NOTE_MAX = 1500;
export const TEXTE_LONG_MAX = 4000; // la présentation du site, le descriptif de la solution

// 🏢 La présentation de BMI et les références (⚙ Paramètres) : lues sur la
// première boutique qui les porte, écrites sur toutes (un texte de politique).
export const PRESENTATION_MAX = 3000;
export const REFERENCES_MAX = 3000;
export const presentationBmi = (boutiques) => String((boutiques || []).find((b) => b && b.presentation_bmi)?.presentation_bmi || "");
export const referencesBmi = (boutiques) => String((boutiques || []).find((b) => b && b.references_bmi)?.references_bmi || "");

// Les trois dates qui commandent le travail : la visite du site, la date
// limite des questions, le dépôt.
export const DATES_CLES = [
  ["visite", "🔎 Visite du site"],
  ["questions", "❓ Questions au maître d'ouvrage"],
  ["depot", "📤 Dépôt de l'offre"],
];

// Les trois étapes de la fiche de contrôle (comme sur le dossier du
// concurrent : rédigé / vérifié / validé).
export const ETAPES_CONTROLE = [
  ["redige", "Rédigé par"],
  ["verifie", "Vérifié par"],
  ["valide", "Validé par"],
];

// Une liste de départ des pièces administratives : Timo la corrige (il n'a
// pas encore donné celle du dossier VSF). Chaque pièce se coche « obtenue ».
export const PIECES_DE_DEPART = [
  "Registre du commerce (RCCM)",
  "Numéro d'identification fiscale (NIF)",
  "Attestation de régularité fiscale",
  "Attestation de régularité sociale (CNSS)",
  "Références de marchés similaires",
  "Attestation de visite du site",
  "Garantie de soumission (si demandée)",
];

export const nombrePiecesFaites = (ao) => (ao?.pieces || []).filter((p) => p.fait).length;

const net = (t, max) => String(t == null ? "" : t).replace(/\s+/g, " ").trim().slice(0, max);

export const nouvelAppelOffres = ({ id, profile, formation, maintenant }) => ({
  id,
  reference: "",
  intitule: "",
  maitre_ouvrage: "",
  lieu: "",
  statut: STATUT_PREPARATION,
  dates: { visite: "", questions: "", depot: "" },
  controle: { redige: "", verifie: "", valide: "" },
  pieces: PIECES_DE_DEPART.map((nom, i) => ({ id: `p${i + 1}`, nom, fait: false })),
  devis: null,
  propositions: [],
  site: "",
  technique_texte: "",
  notes: "",
  formation: !!formation,
  par: profile?.nom || "",
  par_id: profile?.id || "",
  cree_le: maintenant || "",
});

// Un appel d'offres créé depuis un devis : on garde la RÉFÉRENCE du devis
// (le client, le devis) et deux faits pour le reconnaître. Le contenu — les
// appareils, les calculs — sera RELU sur le devis à l'étape suivante, jamais
// recopié ici (deux copies finiraient par se contredire).
export const refDeDevis = (client, devis) => ({
  client_id: client?.id || "",
  client_nom: client?.nom_complet || client?.nom || "",
  devis_id: devis?.id || "",
  date: devis?.date || "",
  total: Number(devis?.total) || 0,
});

export const depuisDevis = (base, client, devis) => ({
  ...base,
  intitule: base.intitule || `Installation solaire — ${client?.nom_complet || client?.nom || ""}`.trim(),
  maitre_ouvrage: base.maitre_ouvrage || client?.nom_complet || client?.nom || "",
  devis: refDeDevis(client, devis),
});

// Les devis SOLAIRES des clients de la liste donnée (déjà filtrée par
// l'espace regardé — jamais db.users en entier). Ni classés sans suite ni à
// la corbeille.
export const devisSolairesPossibles = (clients) => {
  const r = [];
  for (const c of clients || []) {
    for (const d of c.devis || []) {
      if (!d || d.statut === "sans_suite" || d.supprime_le) continue;
      if (!Array.isArray(d.besoins?.appareils) && !d.besoins?.conso_connue) continue;
      r.push({ client: c, devis: d });
    }
  }
  return r.sort((a, b) => String(b.devis.date || "").localeCompare(String(a.devis.date || "")));
};

// Ce que la personne peut enregistrer : une référence ou un intitulé, au
// moins ; des dates au format AAAA-MM-JJ ou vides.
const DATE_OK = { test: (s) => typeof s === "string" && s.length === 10 && s[4] === "-" && s[7] === "-" && !Number.isNaN(Date.parse(s)) };
export function critiqueAppelOffres(ao) {
  if (!net(ao?.reference, REFERENCE_MAX) && !net(ao?.intitule, TEXTE_MAX)) return "Indiquez au moins la référence ou l'intitulé de l'appel d'offres.";
  for (const [k, nom] of DATES_CLES) {
    const v = ao?.dates?.[k] || "";
    if (v && !DATE_OK.test(v)) return `La date « ${nom} » n'est pas valide.`;
  }
  if (!STATUTS_AO.some(([c]) => c === ao?.statut)) return "Le statut n'est pas reconnu.";
  for (const pr of ao?.propositions || []) { const m = critiqueProposition(pr); if (m) return m; }
  return "";
}

// Remet une fiche propre avant de la ranger (textes bornés, pièces sans
// nom retirées). ⚠ L'espace, l'auteur et l'identifiant ne changent jamais.
export const nettoyerAppelOffres = (ao) => ({
  ...ao,
  reference: net(ao.reference, REFERENCE_MAX),
  intitule: net(ao.intitule, TEXTE_MAX),
  maitre_ouvrage: net(ao.maitre_ouvrage, TEXTE_MAX),
  lieu: net(ao.lieu, TEXTE_MAX),
  notes: String(ao.notes || "").slice(0, NOTE_MAX),
  site: String(ao.site || "").slice(0, TEXTE_LONG_MAX),
  technique_texte: String(ao.technique_texte || "").slice(0, TEXTE_LONG_MAX),
  controle: Object.fromEntries(ETAPES_CONTROLE.map(([k]) => [k, net(ao.controle?.[k], 80)])),
  dates: Object.fromEntries(DATES_CLES.map(([k]) => [k, ao.dates?.[k] || ""])),
  pieces: (ao.pieces || []).map((p) => ({ ...p, nom: net(p.nom, 120), fait: !!p.fait })).filter((p) => p.nom),
  propositions: (ao.propositions || []).map(nettoyerProposition),
});

// Le compte à rebours d'une date : { jours, texte, urgence }. `aujourdhui`
// vient de l'heure du SERVEUR (jamais celle de l'appareil).
const jourNum = (iso) => { const [a, m, j] = iso.split("-").map(Number); return Math.round(Date.UTC(a, m - 1, j) / 86400000); };
export function compteARebours(dateIso, aujourdhui) {
  if (!dateIso || !DATE_OK.test(dateIso) || !DATE_OK.test(aujourdhui || "")) return null;
  const jours = jourNum(dateIso) - jourNum(aujourdhui);
  if (jours < 0) return { jours, texte: `passée depuis ${-jours} j`, urgence: "passee" };
  if (jours === 0) return { jours, texte: "aujourd'hui", urgence: "urgent" };
  if (jours === 1) return { jours, texte: "demain", urgence: "urgent" };
  return { jours, texte: `dans ${jours} j`, urgence: jours <= 3 ? "urgent" : "normal" };
}

// La prochaine date clé encore à venir d'un appel d'offres en préparation.
export function prochaineEcheance(ao, aujourdhui) {
  if (ao?.statut !== STATUT_PREPARATION) return null;
  let meilleur = null;
  for (const [k, nom] of DATES_CLES) {
    const c = compteARebours(ao.dates?.[k], aujourdhui);
    if (c && c.jours >= 0 && (!meilleur || c.jours < meilleur.jours)) meilleur = { cle: k, nom, ...c, date: ao.dates[k] };
  }
  return meilleur;
}

// Qui voit l'onglet : les administrateurs. (Plus tard : une personne à qui
// un administrateur l'a accordé.)
export const peutVoirAppelsOffres = (profile) => profile?.role === "admin";

// Les appels d'offres de l'espace regardé : la fiche porte son espace.
export const appelsOffresVisibles = (liste, profile, regardeFormation) =>
  !peutVoirAppelsOffres(profile) ? [] : (liste || []).filter((a) => !!a.formation === !!regardeFormation);


// ============================================================
// 💰 L'OFFRE FINANCIÈRE (étape 2, morceau A, 16/12/2026)
//
// Un dossier porte UNE OU PLUSIEURS propositions (« Ultra-prioritaires »,
// « Prioritaires »…), chacune avec ses lignes, ses frais et son total.
// ⚠ Les prix sont rangés dans le dossier, qui ne descend que chez les
// administrateurs : rien n'est jamais lu par un autre rôle.
// Les montants sont des francs entiers ; la TVA est un taux réglé dans
// ⚙ Paramètres (`tva_ao_pct` sur les boutiques), 18 % d'office À FAIRE
// CONFIRMER par le comptable — BMI n'est pas enregistré pour la TVA : ce
// taux ne sert qu'ici, jamais sur un reçu ni un devis.
// ============================================================
export const TVA_AO_DEFAUT = 18;
export const TVA_AO_MAX = 40;
export const INSTALLATION_PCT_DEFAUT = 10;
export const MODE_POURCENT = "pct";
export const MODE_MONTANT = "montant";
export const LIGNES_MAX = 200;
export const PROPOSITIONS_MAX = 6;

// Le taux réglé (n'importe quelle boutique qui le porte), sinon 18.
export const tvaDesBoutiques = (boutiques) => {
  for (const b of boutiques || []) {
    const v = Number(b?.tva_ao_pct);
    if (b && b.tva_ao_pct !== undefined && b.tva_ao_pct !== null && b.tva_ao_pct !== "" && !Number.isNaN(v) && v >= 0 && v <= TVA_AO_MAX) return v;
  }
  return TVA_AO_DEFAUT;
};
export const critiqueTva = (v) => {
  const n = Number(String(v).replace(",", "."));
  if (String(v).trim() === "" || Number.isNaN(n) || n < 0 || n > TVA_AO_MAX) return `Entrez un taux entre 0 et ${TVA_AO_MAX} % (0 = sans TVA).`;
  return "";
};

const nb = (x) => { const n = Number(String(x == null ? "" : x).replace(",", ".")); return Number.isFinite(n) ? n : 0; };
const arrondi = (n) => Math.round(n);

export const nouvelleProposition = (id, nom = "") => ({
  id, nom,
  lignes: [],
  installation: { mode: MODE_POURCENT, valeur: INSTALLATION_PCT_DEFAUT },
  transport: { mode: MODE_MONTANT, valeur: 0 },
  remise: { mode: MODE_MONTANT, valeur: 0 },
});

export const nouvelleLigne = (id, base = {}) => ({ id, designation: "", qte: 1, pu: 0, produit_id: "", ...base });

const montantFrais = (frais, base) => {
  const v = Math.max(0, nb(frais?.valeur));
  return frais?.mode === MODE_POURCENT ? arrondi((base * v) / 100) : arrondi(v);
};

// Le calcul d'une proposition : articles, frais, remise, HT, TVA, TTC.
// La remise ne dépasse jamais les articles ; la TVA se calcule sur le HT.
export function calculerProposition(prop, tvaPct) {
  const articles = arrondi((prop?.lignes || []).reduce((t, l) => t + Math.max(0, nb(l.qte)) * Math.max(0, nb(l.pu)), 0));
  const transport = montantFrais(prop?.transport, articles);
  const installation = montantFrais(prop?.installation, articles);
  const remise = Math.min(articles, montantFrais(prop?.remise, articles));
  const ht = articles + transport + installation - remise;
  const tva = arrondi((ht * Math.max(0, nb(tvaPct))) / 100);
  return { articles, transport, installation, remise, ht, tva, ttc: ht + tva };
}

export const totalLigne = (l) => arrondi(Math.max(0, nb(l?.qte)) * Math.max(0, nb(l?.pu)));

// ---- Le total EN LETTRES (« quarante-trois millions … francs CFA ») ----
const UNITES = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"];
const DIZAINES = ["", "", "vingt", "trente", "quarante", "cinquante", "soixante"];
function moinsDeCent(n, final) {
  if (n < 20) return UNITES[n];
  const d = Math.floor(n / 10), u = n % 10;
  if (d <= 6) return DIZAINES[d] + (u === 1 ? " et un" : u ? `-${UNITES[u]}` : "");
  if (d === 7) return u === 1 ? "soixante et onze" : `soixante-${UNITES[10 + u]}`;
  if (d === 8) return u ? `quatre-vingt-${UNITES[u]}` : (final ? "quatre-vingts" : "quatre-vingt");
  return `quatre-vingt-${UNITES[10 + u]}`;
}
function moinsDeMille(n, final) {
  const c = Math.floor(n / 100), r = n % 100;
  let t = "";
  if (c >= 1) t = c === 1 ? "cent" : `${UNITES[c]} cent`;
  if (c > 1 && r === 0 && final) t += "s";
  if (r) t += (t ? " " : "") + moinsDeCent(r, final);
  return t;
}
export function nombreEnLettres(n) {
  n = Math.floor(Math.abs(Number(n) || 0));
  if (n === 0) return "zéro";
  const parts = [];
  const mdd = Math.floor(n / 1e9), mm = Math.floor((n % 1e9) / 1e6), mi = Math.floor((n % 1e6) / 1e3), r = n % 1e3;
  if (mdd) parts.push(`${moinsDeMille(mdd, true)} milliard${mdd > 1 ? "s" : ""}`);
  if (mm) parts.push(`${moinsDeMille(mm, true)} million${mm > 1 ? "s" : ""}`);
  if (mi) parts.push(mi === 1 ? "mille" : `${moinsDeMille(mi, false)} mille`);
  if (r) parts.push(moinsDeMille(r, true));
  return parts.join(" ");
}
export const montantEnLettres = (n) => {
  const m = Math.floor(Math.abs(Number(n) || 0));
  const unite = m === 1 ? "franc" : (m >= 1e6 && m % 1e6 === 0 ? "de francs" : "francs");
  const t = `${nombreEnLettres(n)} ${unite} CFA`;
  return t.charAt(0).toUpperCase() + t.slice(1);
};

// ---- Reprendre le matériel d'un devis ----
// Les lignes d'ARTICLES d'un devis (jamais ses frais : installation,
// transport et remise se règlent dans la proposition elle-même, ni les
// éléments « cf. visite » sans prix). Le prix est CELUI DU DEVIS.
const CATEGORIES_FRAIS = ["Installation", "Transport", "Remise"];
export const lignesDepuisDevis = (devis, idDe) => (devis?.lignes || [])
  .filter((l) => l && !l.cf_visite && !CATEGORIES_FRAIS.includes(l.categorie) && Number(l.qte) > 0)
  .map((l, i) => nouvelleLigne(idDe(i), { designation: String(l.article || ""), qte: Number(l.qte), pu: Math.max(0, Number(l.pu) || 0), produit_id: l.produit_id || "" }));

// ---- Contrôle et nettoyage ----
export function critiqueProposition(pr) {
  const nom = net(pr?.nom, 60);
  if (!nom) return "Donnez un nom à chaque proposition (ex. « Ultra-prioritaires »).";
  if ((pr.lignes || []).length > LIGNES_MAX) return `Une proposition ne dépasse pas ${LIGNES_MAX} lignes.`;
  for (const l of pr.lignes || []) {
    if (!net(l.designation, 200)) return `Une ligne de « ${nom} » n'a pas de désignation.`;
    if (!(nb(l.qte) > 0)) return `La quantité de « ${l.designation} » doit être supérieure à zéro.`;
    if (nb(l.pu) < 0) return `Le prix de « ${l.designation} » ne peut pas être négatif.`;
  }
  for (const [cle, nomFrais] of [["installation", "installation"], ["transport", "transport"], ["remise", "remise"]]) {
    const f = pr[cle];
    if (f && nb(f.valeur) < 0) return `Le ${nomFrais} de « ${nom} » ne peut pas être négatif.`;
    if (f && f.mode === MODE_POURCENT && nb(f.valeur) > 100) return `Le pourcentage de ${nomFrais} de « ${nom} » ne dépasse pas 100.`;
  }
  return "";
}

const fraisNet = (f, dflt) => ({ mode: f?.mode === MODE_POURCENT ? MODE_POURCENT : MODE_MONTANT, valeur: Math.max(0, nb(f ? f.valeur : dflt)) });
export function nettoyerProposition(pr) {
  return {
    ...pr,
    nom: net(pr.nom, 60),
    lignes: (pr.lignes || []).slice(0, LIGNES_MAX).map((l) => ({ ...l, designation: net(l.designation, 200), qte: nb(l.qte), pu: Math.max(0, nb(l.pu)), produit_id: l.produit_id || "" })),
    installation: fraisNet(pr.installation, INSTALLATION_PCT_DEFAUT),
    transport: fraisNet(pr.transport, 0),
    remise: fraisNet(pr.remise, 0),
  };
}
