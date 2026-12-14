// ============================================================
// components/Calepinage.jsx — « 📐 CALEPINAGE » d'un devis solaire (Timo,
// 14/12/2026). La règle vit dans lib/calepinage.js. Tout se tape ICI : les
// dimensions d'un panneau (mm), celles du pan de toit (m), la marge et
// l'écart (réglables). Rien n'est enregistré : c'est un outil de calcul et de
// dessin ; le plan peut s'imprimer (🖨).
// ============================================================
import { useState } from "react";
import { Field, inputCls } from "./ui";
import { calepinage, phraseCalepinage, lireNombre, MARGE_BORD_DEFAUT, ECART_DEFAUT, INCLINAISON_DEFAUT, SOLEIL_MIN_DEFAUT, GARDE_AU_SOL_DEFAUT } from "../lib/calepinage";

const VIDE = { long: "", large: "", L: "", H: "", marge: String(MARGE_BORD_DEFAUT), ecart: String(ECART_DEFAUT), orientation: "auto", pose: "toit", inclinaison: String(INCLINAISON_DEFAUT), soleil: String(SOLEIL_MIN_DEFAUT), disposition: "rangees", garde: String(GARDE_AU_SOL_DEFAUT) };

// Un panneau dessiné comme un vrai : cadre alu, cellules (6 × 12 le long du
// grand côté, comme un 550 W), reflet en diagonale. Un panneau « libre » (la
// place qui reste) est un contour pointillé gris.
function Panneau({ x, y, w, h, numero, libre }) {
  if (libre) {
    return (
      <g data-panneau-libre>
        <rect x={x} y={y} width={w} height={h} fill="#e2e8f0" fillOpacity="0.55" stroke="#94a3b8" strokeWidth="1" strokeDasharray="4 3" rx="1" />
      </g>
    );
  }
  const cadre = Math.max(1, Math.min(w, h) * 0.035);
  const iw = w - 2 * cadre, ih = h - 2 * cadre;
  const petit = Math.min(iw, ih), grand = Math.max(iw, ih);
  const nPetit = 6, nGrand = 12;
  const colonnes = iw <= ih ? nPetit : nGrand, lignes = iw <= ih ? nGrand : nPetit;
  const traits = [];
  for (let k = 1; k < colonnes; k++) traits.push(<line key={"c" + k} x1={x + cadre + (iw * k) / colonnes} y1={y + cadre} x2={x + cadre + (iw * k) / colonnes} y2={y + cadre + ih} />);
  for (let k = 1; k < lignes; k++) traits.push(<line key={"l" + k} x1={x + cadre} y1={y + cadre + (ih * k) / lignes} x2={x + cadre + iw} y2={y + cadre + (ih * k) / lignes} />);
  const reflet = `${x + cadre},${y + cadre + ih * 0.55} ${x + cadre},${y + cadre + ih * 0.25} ${x + cadre + iw * 0.45},${y + cadre} ${x + cadre + iw * 0.75},${y + cadre}`;
  void petit; void grand;
  return (
    <g data-panneau-plan={numero}>
      <rect x={x} y={y} width={w} height={h} fill="#cbd5e1" stroke="#475569" strokeWidth="0.8" rx="1.2" />
      <rect x={x + cadre} y={y + cadre} width={iw} height={ih} fill="#17325f" />
      <g stroke="#6d93c9" strokeWidth="0.35" data-cellules>{traits}</g>
      <polygon points={reflet} fill="#ffffff" fillOpacity="0.13" />
      {Math.min(w, h) > 14 && (
        <g>
          <circle cx={x + w / 2} cy={y + h / 2} r={Math.min(7, Math.min(w, h) * 0.2)} fill="#0b1b36" fillOpacity="0.75" />
          <text x={x + w / 2} y={y + h / 2 + 3} fontSize="9" fontWeight="700" textAnchor="middle" fill="#fff">{numero}</text>
        </g>
      )}
    </g>
  );
}

// 📐 La COUPE de profil (dalle / sol) : on voit l'inclinaison des panneaux, leur
// hauteur au point haut et l'ombre du point haut sur le sol. Sud à gauche.
const virgule = (n) => String(Math.round(n * 100) / 100).replace(".", ",");
export function CoupeProfil({ c }) {
  if (!c || c.erreur || c.pose === "toit") return null;
  const { retenu } = c;
  if (retenu.mode === "plan") {
    // UN SEUL plan incliné : une pente continue, les rangées en segments.
    const profondeur = retenu.rows * retenu.h + Math.max(0, retenu.rows - 1) * retenu.entre;
    const echellePlan = 300 / Math.max(profondeur + retenu.ombreSol, retenu.hauteurHaut * 3, 1);
    const pp = (m) => Math.round(m * echellePlan * 10) / 10;
    const solP = pp(retenu.hauteurHaut) + 14, LP = pp(profondeur + retenu.ombreSol) + 20, HP = solP + 14;
    const segments = [];
    for (let k = 0; k < retenu.rows; k++) {
      const x1 = 10 + pp(k * (retenu.h + retenu.entre)), x2 = x1 + pp(retenu.h);
      const y1 = solP - pp(retenu.garde + (retenu.bord * (k * (retenu.h + retenu.entre))) / profondeur), y2 = solP - pp(retenu.garde + (retenu.bord * (k * (retenu.h + retenu.entre) + retenu.h)) / profondeur);
      segments.push(<line key={k} data-coupe-rangee={k + 1} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#17325f" strokeWidth="4" strokeLinecap="butt" />);
    }
    const xh = 10 + pp(profondeur);
    return (
      <div>
        <svg data-coupe-profil viewBox={`0 0 ${LP} ${HP}`} className="w-full max-w-md border border-slate-300 rounded bg-white" role="img" aria-label="Coupe de profil : un seul plan incliné">
          <line x1="2" y1={solP} x2={LP - 2} y2={solP} stroke="#475569" strokeWidth="2" />
          <line x1={xh} y1={solP - pp(retenu.hauteurHaut)} x2={xh} y2={solP} stroke="#64748b" strokeWidth="1.5" />
          <line x1="10" y1={solP - pp(retenu.garde)} x2="10" y2={solP} stroke="#64748b" strokeWidth="1.5" />
          {segments}
          <line x1={xh} y1={solP - pp(retenu.hauteurHaut)} x2={xh + pp(retenu.ombreSol)} y2={solP} stroke="#f59e0b" strokeWidth="1" strokeDasharray="3 2" />
          <text x="12" y="12" fontSize="9" fill="#334155">Sud ← → Nord</text>
        </svg>
        <div className="text-xs text-slate-500 mt-1" data-coupe-texte>
          Vue de profil : un seul plan incliné à {c.inclinaison}°, de {retenu.rows} rangée(s) qui se touchent. Bord bas à {virgule(retenu.garde)} m du sol, bord haut à {virgule(retenu.hauteurHaut)} m (à vérifier pour le vent et la structure), ombre portée de {virgule(retenu.ombreSol)} m derrière le plan (trait orange : soleil à {c.soleilMin}°).
        </div>
      </div>
    );
  }
  const n = Math.min(3, Math.max(1, retenu.rows));
  const total = n * retenu.h + (n - 1) * retenu.entre + retenu.ombreSol;
  const echelle = 300 / Math.max(total, retenu.hauteurHaut * 3, 1);
  const px = (m) => Math.round(m * echelle * 10) / 10;
  const sol = px(retenu.hauteurHaut) + 14;
  const L = px(total) + 20, H = sol + 14;
  const rangees = [];
  for (let k = 0; k < n; k++) {
    const bx = 10 + px(k * (retenu.h + retenu.entre));
    const hx = bx + px(retenu.h), hy = sol - px(retenu.hauteurHaut), by = sol - px(retenu.garde);
    rangees.push(
      <g key={k} data-coupe-rangee={k + 1}>
        <line x1={hx} y1={hy} x2={hx} y2={sol} stroke="#64748b" strokeWidth="1.5" />
        <line x1={bx} y1={by} x2={bx} y2={sol} stroke="#64748b" strokeWidth="1.5" />
        <line x1={bx} y1={by} x2={hx} y2={hy} stroke="#17325f" strokeWidth="4" strokeLinecap="round" />
        <line x1={hx} y1={hy} x2={hx + px(retenu.ombreSol)} y2={sol} stroke="#f59e0b" strokeWidth="1" strokeDasharray="3 2" />
      </g>,
    );
  }
  return (
    <div>
      <svg data-coupe-profil viewBox={`0 0 ${L} ${H}`} className="w-full max-w-md border border-slate-300 rounded bg-white" role="img" aria-label="Coupe de profil : inclinaison des panneaux">
        <line x1="2" y1={sol} x2={L - 2} y2={sol} stroke="#475569" strokeWidth="2" />
        {rangees}
        <text x="12" y="12" fontSize="9" fill="#334155">Sud ← → Nord</text>
      </svg>
      <div className="text-xs text-slate-500 mt-1" data-coupe-texte>
        Vue de profil : inclinaison {c.inclinaison}°, bord bas à {virgule(retenu.garde)} m du sol, bord haut à {virgule(retenu.hauteurHaut)} m, ombre portée de {virgule(retenu.ombreSol)} m derrière chaque rangée (trait orange : rayon de soleil à {c.soleilMin}°).
      </div>
    </div>
  );
}

export function PlanCalepinage({ c }) {
  if (!c || c.erreur) return null;
  const { retenu, largeurToit: L, hauteurToit: H, marge, besoin } = c;
  const echelle = 320 / Math.max(L, H);
  const px = (m) => Math.round(m * echelle * 10) / 10;
  const entre = retenu.entre ?? c.ecart; // dalle / sol : l'écart d'ombre entre rangées
  const x0 = marge + (c.utileL - (retenu.cols * retenu.w + (retenu.cols - 1) * c.ecart)) / 2;
  const y0 = marge;
  const cases = [];
  let k = 0;
  for (let r = 0; r < retenu.rows; r++) for (let q = 0; q < retenu.cols; q++) {
    k += 1;
    const utilise = !besoin || k <= besoin;
    cases.push(<Panneau key={k} x={px(x0 + q * (retenu.w + c.ecart))} y={px(y0 + r * (retenu.h + entre))} w={px(retenu.w)} h={px(retenu.h)} numero={k} libre={!utilise} />);
  }
  return (
    <svg data-plan-calepinage viewBox={`-2 -2 ${px(L) + 4} ${px(H) + 4}`} className="w-full max-w-md border border-slate-300 rounded bg-white" role="img" aria-label="Plan de pose des panneaux sur le pan de toit">
      <defs>
        <pattern id="tuiles" width="14" height="9" patternUnits="userSpaceOnUse">
          <rect width="14" height="9" fill="#d8b49a" />
          <path d="M0 8.5H14M7 0V8.5M0 4.2H14" stroke="#b98d70" strokeWidth="0.6" fill="none" />
        </pattern>
      </defs>
      <rect x="0" y="0" width={px(L)} height={px(H)} fill="url(#tuiles)" stroke="#475569" strokeWidth="2" />
      <rect x={px(marge)} y={px(marge)} width={px(c.utileL)} height={px(c.utileH)} fill="none" stroke="#f59e0b" strokeDasharray="4 3" strokeWidth="1.2" />
      {cases}
    </svg>
  );
}

// Ce qui se range sur le devis : seulement ce qui a été TAPÉ (jamais le résultat).
export function saisieCalepinage(f) {
  const n = (v) => lireNombre(v);
  const o = { pose: f.pose, panneau_long_mm: n(f.long), panneau_large_mm: n(f.large), largeur_m: n(f.L), hauteur_m: n(f.H), marge_m: n(f.marge), ecart_m: n(f.ecart), orientation: f.orientation };
  if (f.pose !== "toit") Object.assign(o, { inclinaison: n(f.inclinaison), soleil: n(f.soleil), disposition: f.disposition, garde_m: n(f.garde) });
  return o;
}
// L'inverse : relire un calepinage joint pour le remettre dans les cases.
export function formDepuisCalepinage(k) {
  if (!k) return {};
  const t = (v) => (v === undefined || v === null ? undefined : String(v));
  const o = { pose: k.pose || "toit", long: t(k.panneau_long_mm), large: t(k.panneau_large_mm), L: t(k.largeur_m), H: t(k.hauteur_m), marge: t(k.marge_m), ecart: t(k.ecart_m), orientation: k.orientation, inclinaison: t(k.inclinaison), soleil: t(k.soleil), disposition: k.disposition, garde: t(k.garde_m) };
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
}

// `joint` = le calepinage déjà joint au document technique (complément du devis) ;
// `onJoindre(saisie)` / `onRetirer()` le rangent ou le retirent : c'est le CHOIX de celui
// qui établit le devis (rien n'est joint tout seul).
export function BlocCalepinage({ panneaux = 0, initial = null, ouvertInitial = false, joint = null, onJoindre = null, onRetirer = null }) {
  const [ouvert, setOuvert] = useState(ouvertInitial);
  const [f, setF] = useState({ ...VIDE, ...formDepuisCalepinage(joint), ...(initial || {}) });
  const champ = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  // Le panneau se tape en millimètres (ce que dit sa fiche), le toit en mètres.
  const mm = (v) => { const n = lireNombre(v); return Number.isFinite(n) ? n / 1000 : NaN; };
  const c = ouvert
    ? calepinage({ panneau: { long: mm(f.long), large: mm(f.large) }, toit: { largeur: f.L, hauteur: f.H }, margeBord: f.marge, ecart: f.ecart, orientation: f.orientation, besoin: panneaux, pose: f.pose, inclinaison: f.inclinaison, soleilMin: f.soleil, disposition: f.disposition, gardeAuSol: f.garde })
    : null;
  const incline = f.pose === "dalle" || f.pose === "sol";
  const pret = c && !c.erreur;
  return (
    <div className="px-4 py-3 border-t border-slate-200" data-calepinage>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="rounded-lg border border-sky-300 bg-sky-50 px-3 py-1.5 text-sm font-semibold text-sky-900" onClick={() => setOuvert(!ouvert)} data-bouton-calepinage>
          📐 Calepinage (plan de pose) {ouvert ? "▲" : "▼"}
        </button>
        <span className="text-xs text-slate-500">Les panneaux du devis tiennent-ils sur le toit ? Tout se tape ici ; le plan ne va au document technique que si vous le joignez.</span>
      </div>
      {ouvert && (
        <div className="mt-2 rounded-lg border border-slate-200 bg-white p-3 space-y-3">
          <div className="grid sm:grid-cols-4 gap-3">
            <Field label="Où seront posés les panneaux ?">
              <select className={inputCls} value={f.pose} onChange={champ("pose")} data-calep="pose">
                <option value="toit">Sur un toit (à plat, suit la pente)</option>
                <option value="dalle">Sur une dalle / terrasse (cadres inclinés)</option>
                <option value="sol">Au sol (cadres inclinés)</option>
              </select>
            </Field>
            {incline && (
              <Field label="Disposition">
                <select className={inputCls} value={f.disposition} onChange={champ("disposition")} data-calep="disposition">
                  <option value="rangees">Rangées séparées (chacune inclinée, espacées de l'ombre)</option>
                  <option value="plan">Un seul plan incliné (les rangées se touchent)</option>
                </select>
              </Field>
            )}
            {incline && <Field label="Inclinaison des panneaux (°)"><input inputMode="decimal" className={inputCls} value={f.inclinaison} onChange={champ("inclinaison")} data-calep="inclinaison" /></Field>}
            {incline && <Field label="Bord bas au-dessus du sol (m)"><input inputMode="decimal" className={inputCls} value={f.garde} onChange={champ("garde")} data-calep="garde" /></Field>}
            {incline && <Field label="Hauteur du soleil retenue (°)"><input inputMode="decimal" className={inputCls} value={f.soleil} onChange={champ("soleil")} data-calep="soleil" /></Field>}
          </div>
          <div className="grid sm:grid-cols-4 gap-3">
            <Field label="Panneau — longueur (mm)"><input inputMode="decimal" className={inputCls} value={f.long} onChange={champ("long")} placeholder="2278" data-calep="long" /></Field>
            <Field label="Panneau — largeur (mm)"><input inputMode="decimal" className={inputCls} value={f.large} onChange={champ("large")} placeholder="1134" data-calep="large" /></Field>
            <Field label={incline ? `${f.pose === "sol" ? "Terrain" : "Dalle"} — largeur est-ouest (m)` : "Pan de toit — largeur (m)"}><input inputMode="decimal" className={inputCls} value={f.L} onChange={champ("L")} placeholder="8" data-calep="L" /></Field>
            <Field label={incline ? `${f.pose === "sol" ? "Terrain" : "Dalle"} — profondeur nord-sud (m)` : "Pan de toit — hauteur, dans la pente (m)"}><input inputMode="decimal" className={inputCls} value={f.H} onChange={champ("H")} placeholder="4,5" data-calep="H" /></Field>
            <Field label={incline ? "Marge au bord (m)" : "Marge au bord du toit (m)"}><input inputMode="decimal" className={inputCls} value={f.marge} onChange={champ("marge")} data-calep="marge" /></Field>
            <Field label="Écart entre panneaux (m)"><input inputMode="decimal" className={inputCls} value={f.ecart} onChange={champ("ecart")} data-calep="ecart" /></Field>
            <Field label="Rangement">
              <select className={inputCls} value={f.orientation} onChange={champ("orientation")} data-calep="orientation">
                <option value="auto">Le meilleur (automatique)</option>
                <option value="portrait">Portrait (debout)</option>
                <option value="paysage">Paysage (couchés)</option>
              </select>
            </Field>
            <Field label="Panneaux du devis"><div className="py-2 text-sm font-bold" data-calep-besoin>{panneaux || "—"}</div></Field>
          </div>
          {c && c.erreur && f.long && f.large && f.L && f.H && <div className="text-sm text-red-700" data-calep-erreur>{c.erreur}</div>}
          {pret && (
            <div className="space-y-2">
              <div className={`text-sm font-semibold ${c.besoin && !c.tient ? "text-red-700" : "text-slate-800"}`} data-calep-resultat>{phraseCalepinage(c)}</div>
              <div className="text-xs text-slate-500" data-calep-comparaison>Portrait : {c.portrait.n} ({c.portrait.cols} × {c.portrait.rows}) · Paysage : {c.paysage.n} ({c.paysage.cols} × {c.paysage.rows})</div>
              <PlanCalepinage c={c} />
              <CoupeProfil c={c} />
              <div className="text-xs text-slate-500">Panneaux foncés numérotés : ceux du devis. Contour gris pointillé : la place qui reste. Trait orange : la marge au bord du toit.</div>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm" onClick={() => window.print()}>🖨 Imprimer le plan</button>
                {onJoindre && (
                  <button type="button" data-joindre-calepinage className="rounded-lg bg-sky-700 px-3 py-1.5 text-sm font-semibold text-white" onClick={() => onJoindre(saisieCalepinage(f))}>
                    📎 {joint ? "Mettre à jour le calepinage joint" : "Joindre au document technique"}
                  </button>
                )}
                {onRetirer && joint && (
                  <button type="button" data-retirer-calepinage className="rounded-lg border border-red-300 px-3 py-1.5 text-sm text-red-700" onClick={onRetirer}>✖ Retirer du document</button>
                )}
              </div>
              {joint && <div className="text-xs font-semibold text-emerald-700" data-calepinage-joint>✅ Un calepinage est joint au document technique de ce devis (les cases ci-dessus sont celles qui ont été jointes ; « Mettre à jour » enregistre les valeurs actuelles).</div>}
            </div>
          )}
          <div className="text-xs text-slate-500">{incline ? "Niveau simple : une surface rectangulaire, rangées de cadres inclinés tous orientés au sud. Ni obstacle, ni pente du terrain — à mesurer sur place. Les 35° de soleil sont ceux de Lomé vers 9 h et 15 h en décembre : à régler selon votre règle de pose." : "Niveau simple : un pan de toit rectangulaire, panneaux posés à plat (toit en pente, ils prennent la pente du toit). Ni cheminée, ni lucarne — à mesurer sur place. Pour une dalle ou le sol, choisissez le lieu de pose."}</div>
        </div>
      )}
    </div>
  );
}
