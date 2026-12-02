// ============================================================
// lib/capitalStock.js — le capital immobilisé en stock, par domaine, et ce qui
// DORT (Timo, 02/12/2026 : « savoir combien de capital dormant pour chaque
// domaine », « valeur du stock pour chaque domaine ET valeur du stock
// dormant », « tous les articles en stock et dormants, avec export »).
// Règle pure, SANS import, qui ne lit RIEN d'elle-même : l'écran lui passe
// des listes DÉJÀ filtrées par l'espace regardé (le mur) — jamais `db` entier.
//   · valeur = stock × prix d'achat de la fiche (ce qui est vraiment immobilisé) ;
//   · DORMANT = un article EN STOCK qui n'a pas été vendu sur la période
//     choisie (la même période que le reste de 📈 Rentabilité), boutique par
//     boutique : une vente à DEMAKPOE ne réveille pas l'article d'APESSITO ;
//   · un article sans domaine (ou dont le domaine n'existe plus) tombe dans
//     « Sans domaine » : rien ne disparaît du total.
// ============================================================
export const SANS_DOMAINE = "__sans_domaine__";

// `vendus` : ensemble d'identifiants d'articles vendus sur la période ;
// `derniereVente` : Map identifiant → date ISO de la dernière vente (toutes périodes).
export function capitalParDomaine({ produits = [], stockDe = () => 0, vendus = new Set(), derniereVente = new Map(), domaines = [] } = {}) {
  const parId = new Map((domaines || []).map((d) => [d.id, d]));
  const libelleDe = (p) => {
    const d = parId.get(p?.domaine);
    return d ? { cle: d.id, nom: d.nom || d.id, icone: d.icone || "" } : { cle: SANS_DOMAINE, nom: "Sans domaine", icone: "" };
  };
  const lignesArticles = [];
  for (const p of produits || []) {
    const stock = Number(stockDe(p) || 0);
    if (!(stock > 0)) continue; // le capital, c'est ce qui est LÀ
    const prix = Number(p.prix_achat || 0);
    const dom = libelleDe(p);
    lignesArticles.push({
      id: p.id, nom: p.nom || "", categorie: p.categorie || "", boutique: p.boutique || "",
      domaineCle: dom.cle, domaine: dom.nom, icone: dom.icone,
      stock, prixAchat: prix, valeur: Math.round(stock * prix),
      derniereVente: derniereVente.get(p.id) || "", dormant: !vendus.has(p.id),
    });
  }
  const parDomaine = new Map();
  for (const a of lignesArticles) {
    if (!parDomaine.has(a.domaineCle)) parDomaine.set(a.domaineCle, { cle: a.domaineCle, nom: a.domaine, icone: a.icone, capital: 0, dormant: 0, nbArticles: 0, nbDormants: 0 });
    const l = parDomaine.get(a.domaineCle);
    l.capital += a.valeur; l.nbArticles += 1;
    if (a.dormant) { l.dormant += a.valeur; l.nbDormants += 1; }
  }
  const domainesLignes = [...parDomaine.values()]
    .map((l) => ({ ...l, part: l.capital > 0 ? Math.round((l.dormant / l.capital) * 1000) / 10 : 0 }))
    .sort((x, y) => (x.cle === SANS_DOMAINE) - (y.cle === SANS_DOMAINE) || y.capital - x.capital);
  const total = domainesLignes.reduce((t, l) => ({ capital: t.capital + l.capital, dormant: t.dormant + l.dormant, nbArticles: t.nbArticles + l.nbArticles, nbDormants: t.nbDormants + l.nbDormants }), { capital: 0, dormant: 0, nbArticles: 0, nbDormants: 0 });
  total.part = total.capital > 0 ? Math.round((total.dormant / total.capital) * 1000) / 10 : 0;
  const lourdsD = (x, y) => y.valeur - x.valeur || String(x.nom).localeCompare(String(y.nom), "fr");
  return {
    domaines: domainesLignes,
    total,
    enStock: [...lignesArticles].sort(lourdsD),
    dormants: lignesArticles.filter((a) => a.dormant).sort(lourdsD),
  };
}

const dFR = (iso) => (iso ? String(iso).slice(0, 10).split("-").reverse().join("/") : "");

export const ENTETES_ARTICLES_STOCK = ["Article", "Domaine", "Catégorie", "Boutique", "Stock", "Prix d'achat", "Valeur immobilisée"];
export const ENTETES_ARTICLES_DORMANTS = [...ENTETES_ARTICLES_STOCK, "Dernière vente"];
export const ENTETES_DOMAINES = ["Domaine", "Articles en stock", "Valeur du stock", "Articles dormants", "Valeur du stock dormant", "Part qui dort (%)"];

export const lignesCsvArticles = (rows, avecDerniereVente = false) => (rows || []).map((a) => [
  a.nom, a.domaine, a.categorie, a.boutique, a.stock, a.prixAchat, a.valeur,
  ...(avecDerniereVente ? [a.derniereVente ? dFR(a.derniereVente) : "jamais vendu"] : []),
]);
export const lignesCsvDomaines = (cap) => [
  ...(cap?.domaines || []).map((l) => [l.nom, l.nbArticles, l.capital, l.nbDormants, l.dormant, l.part]),
  ["TOTAL", cap?.total.nbArticles || 0, cap?.total.capital || 0, cap?.total.nbDormants || 0, cap?.total.dormant || 0, cap?.total.part || 0],
];
