// ============================================================
// components/Calepinage.jsx — « 📐 CALEPINAGE » d'un devis solaire (Timo,
// 14/12/2026). La règle vit dans lib/calepinage.js. Tout se tape ICI : les
// dimensions d'un panneau (mm), celles du pan de toit (m), la marge et
// l'écart (réglables). Rien n'est enregistré : c'est un outil de calcul et de
// dessin ; le plan peut s'imprimer (🖨).
// ============================================================
import { useState } from "react";
import { Field, inputCls } from "./ui";
import { calepinage, phraseCalepinage, lireNombre, MARGE_BORD_DEFAUT, ECART_DEFAUT } from "../lib/calepinage";

const VIDE = { long: "", large: "", L: "", H: "", marge: String(MARGE_BORD_DEFAUT), ecart: String(ECART_DEFAUT), orientation: "auto" };

export function PlanCalepinage({ c }) {
  if (!c || c.erreur) return null;
  const { retenu, largeurToit: L, hauteurToit: H, marge, besoin } = c;
  const echelle = 320 / Math.max(L, H);
  const px = (m) => Math.round(m * echelle * 10) / 10;
  const x0 = marge + (c.utileL - (retenu.cols * retenu.w + (retenu.cols - 1) * c.ecart)) / 2;
  const y0 = marge;
  const cases = [];
  let k = 0;
  for (let r = 0; r < retenu.rows; r++) for (let q = 0; q < retenu.cols; q++) {
    k += 1;
    const utilise = !besoin || k <= besoin;
    cases.push(
      <g key={k} data-panneau-plan={k}>
        <rect x={px(x0 + q * (retenu.w + c.ecart))} y={px(y0 + r * (retenu.h + c.ecart))} width={px(retenu.w)} height={px(retenu.h)}
          fill={utilise ? "#bfdbfe" : "#e2e8f0"} stroke={utilise ? "#1d4ed8" : "#94a3b8"} strokeWidth="1" />
        {px(retenu.w) > 16 && <text x={px(x0 + q * (retenu.w + c.ecart) + retenu.w / 2)} y={px(y0 + r * (retenu.h + c.ecart) + retenu.h / 2) + 3} fontSize="9" textAnchor="middle" fill="#334155">{k}</text>}
      </g>,
    );
  }
  return (
    <svg data-plan-calepinage viewBox={`-2 -2 ${px(L) + 4} ${px(H) + 4}`} className="w-full max-w-md border border-slate-300 rounded bg-white" role="img" aria-label="Plan de pose des panneaux sur le pan de toit">
      <rect x="0" y="0" width={px(L)} height={px(H)} fill="#f8fafc" stroke="#475569" strokeWidth="2" />
      <rect x={px(marge)} y={px(marge)} width={px(c.utileL)} height={px(c.utileH)} fill="none" stroke="#f59e0b" strokeDasharray="4 3" strokeWidth="1" />
      {cases}
    </svg>
  );
}

export function BlocCalepinage({ panneaux = 0, initial = null, ouvertInitial = false }) {
  const [ouvert, setOuvert] = useState(ouvertInitial);
  const [f, setF] = useState({ ...VIDE, ...(initial || {}) });
  const champ = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  // Le panneau se tape en millimètres (ce que dit sa fiche), le toit en mètres.
  const mm = (v) => { const n = lireNombre(v); return Number.isFinite(n) ? n / 1000 : NaN; };
  const c = ouvert
    ? calepinage({ panneau: { long: mm(f.long), large: mm(f.large) }, toit: { largeur: f.L, hauteur: f.H }, margeBord: f.marge, ecart: f.ecart, orientation: f.orientation, besoin: panneaux })
    : null;
  const pret = c && !c.erreur;
  return (
    <div className="px-4 py-3 border-t border-slate-200" data-calepinage>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="rounded-lg border border-sky-300 bg-sky-50 px-3 py-1.5 text-sm font-semibold text-sky-900" onClick={() => setOuvert(!ouvert)} data-bouton-calepinage>
          📐 Calepinage (plan de pose) {ouvert ? "▲" : "▼"}
        </button>
        <span className="text-xs text-slate-500">Les panneaux du devis tiennent-ils sur le toit ? Tout se tape ici, rien n'est enregistré.</span>
      </div>
      {ouvert && (
        <div className="mt-2 rounded-lg border border-slate-200 bg-white p-3 space-y-3">
          <div className="grid sm:grid-cols-4 gap-3">
            <Field label="Panneau — longueur (mm)"><input inputMode="decimal" className={inputCls} value={f.long} onChange={champ("long")} placeholder="2278" data-calep="long" /></Field>
            <Field label="Panneau — largeur (mm)"><input inputMode="decimal" className={inputCls} value={f.large} onChange={champ("large")} placeholder="1134" data-calep="large" /></Field>
            <Field label="Pan de toit — largeur (m)"><input inputMode="decimal" className={inputCls} value={f.L} onChange={champ("L")} placeholder="8" data-calep="L" /></Field>
            <Field label="Pan de toit — hauteur, dans la pente (m)"><input inputMode="decimal" className={inputCls} value={f.H} onChange={champ("H")} placeholder="4,5" data-calep="H" /></Field>
            <Field label="Marge au bord du toit (m)"><input inputMode="decimal" className={inputCls} value={f.marge} onChange={champ("marge")} data-calep="marge" /></Field>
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
              <div className="text-xs text-slate-500">En bleu : les panneaux du devis. En gris : la place qui reste. Trait orange : la marge au bord du toit.</div>
              <button type="button" className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm" onClick={() => window.print()}>🖨 Imprimer le plan</button>
            </div>
          )}
          <div className="text-xs text-slate-500">Niveau simple : un pan de toit rectangulaire, panneaux posés à plat (toit en pente). Ni cheminée, ni lucarne, ni terrasse à cadres inclinés — à mesurer sur place.</div>
        </div>
      )}
    </div>
  );
}
