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
  controle: Object.fromEntries(ETAPES_CONTROLE.map(([k]) => [k, net(ao.controle?.[k], 80)])),
  dates: Object.fromEntries(DATES_CLES.map(([k]) => [k, ao.dates?.[k] || ""])),
  pieces: (ao.pieces || []).map((p) => ({ ...p, nom: net(p.nom, 120), fait: !!p.fait })).filter((p) => p.nom),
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
