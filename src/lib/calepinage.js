// 📐 LE CALEPINAGE : le plan de pose des panneaux sur un pan de toit
// (Timo, 14/12/2026 : « je veux la fonction dans l'app… tout se renseigne au
// moment du calepinage »). Niveau A : un pan de toit RECTANGULAIRE posé à plat
// (toit en pente) — on dit combien de panneaux tiennent, comment les ranger, et
// si ceux du devis tiennent. Pas d'obstacles, pas de terrasse à cadres inclinés
// (il faudrait un écart d'ombre entre les rangées) : dit à l'écran.
//
// Aucune donnée n'est lue ni écrite : tout vient de ce qui est tapé dans le
// calepinage. Règle pure, SANS IMPORT, exercée par le banc. Les longueurs sont
// en MÈTRES ici ; l'écran convertit les millimètres des panneaux.
export const MARGE_BORD_DEFAUT = 0.4;   // m, du bord du toit (à régler selon les règles de pose)
export const ECART_DEFAUT = 0.02;       // m, entre deux panneaux
export const TAILLE_MAX_M = 100;

const nombre = (v) => { const n = Number(String(v ?? "").replace(",", ".")); return Number.isFinite(n) ? n : NaN; };
export const lireNombre = nombre;

// Combien tiennent dans une zone utile `largeur` × `hauteur` : des panneaux de
// `w` × `h`, séparés de `ecart`.
export function grille(largeur, hauteur, w, h, ecart) {
  const cols = Math.max(0, Math.floor((largeur + ecart) / (w + ecart) + 1e-9));
  const rows = Math.max(0, Math.floor((hauteur + ecart) / (h + ecart) + 1e-9));
  return { cols, rows, n: cols * rows };
}

// `p` = { long, large } du panneau (m) ; `toit` = { largeur, hauteur } (m) — la
// largeur est le long du faîtage, la hauteur dans le sens de la pente.
export function calepinage({ panneau, toit, margeBord = MARGE_BORD_DEFAUT, ecart = ECART_DEFAUT, orientation = "auto", besoin = 0 }) {
  const long = nombre(panneau?.long), large = nombre(panneau?.large);
  const L = nombre(toit?.largeur), H = nombre(toit?.hauteur);
  const marge = nombre(margeBord), gap = nombre(ecart);
  if (!(long > 0) || !(large > 0)) return { erreur: "Indiquez la longueur et la largeur d'un panneau." };
  if (!(L > 0) || !(H > 0)) return { erreur: "Indiquez la largeur et la hauteur du pan de toit." };
  if (long > TAILLE_MAX_M || large > TAILLE_MAX_M || L > TAILLE_MAX_M || H > TAILLE_MAX_M) return { erreur: "Une dimension dépasse 100 m : vérifiez les unités (panneau en mm, toit en m)." };
  if (!(marge >= 0) || !(gap >= 0)) return { erreur: "Les marges et l'écart ne peuvent pas être négatifs." };
  const utileL = L - 2 * marge, utileH = H - 2 * marge;
  if (!(utileL > 0) || !(utileH > 0)) return { erreur: `Avec ${marge} m de marge de chaque côté, il ne reste plus de place sur ce pan de toit.` };
  // Portrait : le grand côté du panneau suit la pente (panneau « debout »).
  const portrait = { ...grille(utileL, utileH, large, long, gap), w: large, h: long };
  const paysage = { ...grille(utileL, utileH, long, large, gap), w: long, h: large };
  const choix = orientation === "portrait" ? "portrait" : orientation === "paysage" ? "paysage" : (portrait.n >= paysage.n ? "portrait" : "paysage");
  const retenu = { orientation: choix, ...(choix === "portrait" ? portrait : paysage) };
  const attendu = Math.max(0, Math.floor(nombre(besoin)) || 0);
  return {
    portrait, paysage, retenu, utileL, utileH, marge, ecart: gap, largeurToit: L, hauteurToit: H,
    besoin: attendu,
    tient: attendu > 0 ? retenu.n >= attendu : null,
    manque: attendu > 0 ? Math.max(0, attendu - retenu.n) : 0,
    reste: attendu > 0 ? Math.max(0, retenu.n - attendu) : retenu.n,
  };
}

// La phrase que l'écran lit : jamais « ça tient » sans dire de combien.
export function phraseCalepinage(c) {
  if (!c || c.erreur) return c?.erreur || "";
  const o = c.retenu.orientation === "portrait" ? "en portrait (debout)" : "en paysage (couchés)";
  const base = `${c.retenu.n} panneau(x) tiennent ${o} : ${c.retenu.cols} par rangée, ${c.retenu.rows} rangée(s).`;
  if (!c.besoin) return base;
  return c.tient
    ? `✅ Les ${c.besoin} panneaux du devis tiennent. ${base}${c.reste ? ` Il reste de la place pour ${c.reste} de plus.` : ""}`
    : `⚠ Il manque de la place pour ${c.manque} panneau(x) : le devis en prévoit ${c.besoin}, ce pan de toit n'en reçoit que ${c.retenu.n}. ${base}`;
}
