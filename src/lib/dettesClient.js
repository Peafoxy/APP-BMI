// ============================================================
// lib/dettesClient.js — 👤 LE TOTAL DES DETTES D'UN MÊME CLIENT
// (Timo, 20/12/2026 : « un total de dette pour un même client, avec la
// possibilité d'envoyer un message WhatsApp du total de toutes ses dettes »).
//
// Règle PURE, sans import. Reçoit une liste de dettes DÉJÀ filtrée par
// l'écran (la boutique regardée, le mur de l'espace) — elle ne parcourt jamais
// une base entière.
//   • Un client se reconnaît à ses 8 derniers chiffres de téléphone (comme
//     partout dans l'application) ; sans numéro, à son nom (sans accents ni
//     majuscules) — et le groupe le dit (`sansNumero`).
//   • Le total est ce qui RESTE À PAYER (montant − payé), jamais le montant
//     d'origine (Timo : « a » = « le reste à payer »). Une dette soldée n'y est pas.
//   • Les réservations prépayées n'y sont pas : l'écran ne les passe pas.
// ============================================================
export const reste = (d) => Math.max(0, Number(d?.montant || 0) - Number(d?.paye || 0));
const sansAccents = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const chiffres = (t) => String(t || "").replace(/\D/g, "");

// La clé d'un client : « t:90112233 » ou « n:mr eric », "" s'il n'y a rien.
export function cleClientDette(d) {
  const t = chiffres(d?.tel);
  if (t.length >= 8) return `t:${t.slice(-8)}`;
  const n = sansAccents(d?.client);
  return n ? `n:${n}` : "";
}

// Les dettes EN COURS (reste > 0) de ce client, de la plus ancienne à la plus récente.
export function dettesEnCoursDuClient(liste, d) {
  const cle = cleClientDette(d);
  if (!cle) return [];
  return (Array.isArray(liste) ? liste : []).filter((x) => cleClientDette(x) === cle && reste(x) > 0)
    .sort((a, b) => `${a.date}`.localeCompare(`${b.date}`));
}

export const totalDuClient = (dettes) => (dettes || []).reduce((s, d) => s + reste(d), 0);

// Un groupe par client qui doit encore de l'argent, le plus gros total en tête.
export function groupesParClient(liste) {
  const par = new Map();
  for (const d of Array.isArray(liste) ? liste : []) {
    if (reste(d) <= 0) continue;
    const cle = cleClientDette(d);
    if (!cle) continue;
    if (!par.has(cle)) par.set(cle, []);
    par.get(cle).push(d);
  }
  return [...par.entries()].map(([cle, dettes]) => {
    dettes.sort((a, b) => `${a.date}`.localeCompare(`${b.date}`));
    const recente = dettes[dettes.length - 1];
    const avecNumero = [...dettes].reverse().find((x) => chiffres(x.tel).length >= 8);
    return { cle, client: recente.client || "Client non renseigné", tel: avecNumero ? avecNumero.tel : "", sansNumero: !avecNumero, dettes, nb: dettes.length, total: totalDuClient(dettes), plusAncienne: dettes[0] };
  }).sort((a, b) => b.total - a.total || a.client.localeCompare(b.client));
}
