// ============================================================
// lib/decorNoel.js — LE DÉCOR DE NOËL DE L'ÉCRAN DE CONNEXION (22/12/2026)
//
// Timo : « joyeux Noël à l'équipe… à l'arrière-plan de l'écran de connexion »,
// puis « le fond de B, le message de C » (exemples jetables). Règle pure, sans
// import : le décor ne s'affiche QUE du 20 décembre au 2 janvier (compris),
// puis disparaît tout seul. `DECOR_NOEL` (constants.js) à false le coupe pour
// de bon.
// ============================================================
export const DEBUT_DECOR_NOEL = "12-20";
export const FIN_DECOR_NOEL = "01-02";
// `jour` : « AAAA-MM-JJ » (la date de Lomé, `today()`).
export function decorNoelActif(jour) {
  const m = /^\d{4}-(\d{2}-\d{2})$/.exec(String(jour || ""));
  if (!m) return false;
  const md = m[1];
  return md >= DEBUT_DECOR_NOEL || md <= FIN_DECOR_NOEL;
}
export const MESSAGE_NOEL = { haut: "BMI TOGO VOUS SOUHAITE", titre: "Joyeux Noël" };
