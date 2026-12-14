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
// 🏗 OÙ SONT POSÉS LES PANNEAUX (Timo, 16/12/2026 : « toit, dalle ou sol… sur dalle
// ou au sol on peut voir l'inclinaison ; sur le toit, il prend l'inclinaison du
// toit »). TOIT : à plat sur la pente (version simple, comme avant). DALLE et SOL :
// panneaux INCLINÉS sur des cadres — chaque rangée projette une ombre sur la
// suivante, il faut donc un écart entre rangées : h × sin(inclinaison) ÷ tan(hauteur
// du soleil retenue). Les 35° par défaut sont le soleil de Lomé vers 9 h et 15 h au
// solstice de décembre (calcul : latitude 6,1°) ; BMI les règle selon sa règle de pose.
export const POSES = ["toit", "dalle", "sol"];
export const INCLINAISON_DEFAUT = 10;   // degrés (Lomé : environ sa latitude)
export const SOLEIL_MIN_DEFAUT = 35;    // degrés
// Le bord BAS d'un cadre n'est presque jamais au ras du sol (éclaboussures, herbe, passage) :
// 0,5 m d'office, à régler. Il monte tout le plan, mais ne change PAS l'écart entre rangées
// (l'ombre du bord haut doit seulement passer le bord bas de la rangée suivante, au même niveau).
export const GARDE_AU_SOL_DEFAUT = 0.5;  // mètres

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
export function calepinage({ panneau, toit, margeBord = MARGE_BORD_DEFAUT, ecart = ECART_DEFAUT, orientation = "auto", besoin = 0, pose = "toit", inclinaison = INCLINAISON_DEFAUT, soleilMin = SOLEIL_MIN_DEFAUT, disposition = "rangees", gardeAuSol = GARDE_AU_SOL_DEFAUT }) {
  const long = nombre(panneau?.long), large = nombre(panneau?.large);
  const L = nombre(toit?.largeur), H = nombre(toit?.hauteur);
  const marge = nombre(margeBord), gap = nombre(ecart);
  if (!(long > 0) || !(large > 0)) return { erreur: "Indiquez la longueur et la largeur d'un panneau." };
  if (!(L > 0) || !(H > 0)) return { erreur: "Indiquez la largeur et la hauteur du pan de toit." };
  if (long > TAILLE_MAX_M || large > TAILLE_MAX_M || L > TAILLE_MAX_M || H > TAILLE_MAX_M) return { erreur: "Une dimension dépasse 100 m : vérifiez les unités (panneau en mm, toit en m)." };
  if (!(marge >= 0) || !(gap >= 0)) return { erreur: "Les marges et l'écart ne peuvent pas être négatifs." };
  const utileL = L - 2 * marge, utileH = H - 2 * marge;
  if (!(utileL > 0) || !(utileH > 0)) return { erreur: `Avec ${marge} m de marge de chaque côté, il ne reste plus de place sur ce pan de toit.` };
  const incline = pose === "dalle" || pose === "sol";
  const angle = nombre(inclinaison), soleil = nombre(soleilMin);
  if (incline) {
    if (!(angle >= 0 && angle <= 60)) return { erreur: "L'inclinaison des panneaux doit être entre 0° et 60°." };
    if (!(soleil >= 10 && soleil <= 80)) return { erreur: "La hauteur du soleil retenue doit être entre 10° et 80°." };
    if (!(nombre(gardeAuSol) >= 0 && nombre(gardeAuSol) <= 3)) return { erreur: "La hauteur du bord bas au-dessus du sol doit être entre 0 et 3 m." };
  }
  // Portrait : le grand côté du panneau suit la pente (panneau « debout »).
  // DALLE / SOL : `h` est la profondeur vue du DESSUS (côté × cos de l'inclinaison),
  // et l'écart entre rangées est celui de l'ombre.
  const rad = (d) => (d * Math.PI) / 180;
  // DISPOSITION (Timo, 16/12/2026, photo d'une dalle : « chaque rangée peut être
  // inclinée indépendamment, ou un quadrillage unique avec une seule inclinaison ») :
  //   « rangees » — chaque rangée est un cadre incliné à part, espacé de l'ombre ;
  //   « plan »    — UN SEUL plan incliné : les rangées se touchent (écart normal),
  //                 le bord haut monte de toute la longueur du plan.
  const unPlan = incline && disposition === "plan";
  const garde = incline ? nombre(gardeAuSol) : 0;
  const sur = (w, lg) => {
    if (!incline) return { ...grille(utileL, utileH, w, lg, gap), w, h: lg };
    if (unPlan) {
      const hP = lg * Math.cos(rad(angle));
      const colsP = Math.max(0, Math.floor((utileL + gap) / (w + gap) + 1e-9));
      const rowsP = Math.max(0, Math.floor((utileH + gap) / (hP + gap) + 1e-9));
      const pente = rowsP * lg + Math.max(0, rowsP - 1) * gap / Math.cos(rad(angle));
      const bordP = pente * Math.sin(rad(angle));
      return { cols: colsP, rows: rowsP, n: colsP * rowsP, w, h: hP, cote: lg, entre: gap, ombre: bordP / Math.tan(rad(soleil)), bord: bordP, garde, hauteurHaut: garde + bordP, ombreSol: (garde + bordP) / Math.tan(rad(soleil)), mode: "plan" };
    }
    const hProj = lg * Math.cos(rad(angle)), bord = lg * Math.sin(rad(angle));
    const ombre = bord / Math.tan(rad(soleil));
    const entre = Math.max(gap, ombre);
    const cols = Math.max(0, Math.floor((utileL + gap) / (w + gap) + 1e-9));
    const rows = Math.max(0, Math.floor((utileH + entre) / (hProj + entre) + 1e-9));
    return { cols, rows, n: cols * rows, w, h: hProj, cote: lg, entre, ombre, bord, garde, hauteurHaut: garde + bord, ombreSol: (garde + bord) / Math.tan(rad(soleil)), mode: "rangees" };
  };
  const portrait = sur(large, long);
  const paysage = sur(long, large);
  const choix = orientation === "portrait" ? "portrait" : orientation === "paysage" ? "paysage" : (portrait.n >= paysage.n ? "portrait" : "paysage");
  const retenu = { orientation: choix, ...(choix === "portrait" ? portrait : paysage) };
  const attendu = Math.max(0, Math.floor(nombre(besoin)) || 0);
  return {
    disposition: incline ? (unPlan ? "plan" : "rangees") : null,
    pose: incline ? pose : "toit", inclinaison: incline ? angle : null, soleilMin: incline ? soleil : null,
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
  const incl = c.pose === "toit" ? ""
    : c.retenu.mode === "plan"
      ? ` Un seul plan incliné à ${c.inclinaison}° : les rangées se touchent, le bord bas est à ${String(Math.round(c.retenu.garde * 100) / 100).replace(".", ",")} m du sol, le bord haut à ${String(Math.round(c.retenu.hauteurHaut * 100) / 100).replace(".", ",")} m.`
      : ` Panneaux inclinés à ${c.inclinaison}° : les rangées sont espacées de ${String(Math.round(c.retenu.entre * 100) / 100).replace(".", ",")} m pour qu'aucune ne fasse d'ombre à la suivante ; bord bas à ${String(Math.round(c.retenu.garde * 100) / 100).replace(".", ",")} m du sol.`;
  const base = `${c.retenu.n} panneau(x) tiennent ${o} : ${c.retenu.cols} par rangée, ${c.retenu.rows} rangée(s).${incl}`;
  if (!c.besoin) return base;
  return c.tient
    ? `✅ Les ${c.besoin} panneaux du devis tiennent. ${base}${c.reste ? ` Il reste de la place pour ${c.reste} de plus.` : ""}`
    : `⚠ Il manque de la place pour ${c.manque} panneau(x) : le devis en prévoit ${c.besoin}, ce pan de toit n'en reçoit que ${c.retenu.n}. ${base}`;
}
