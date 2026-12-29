// ============================================================
// components/DecorNoel.jsx — le décor de Noël derrière la carte de connexion
// (22/12/2026, « le fond de B, le message de C »). Boules suspendues, flocons,
// cadeaux en bas ; le message « BMI TOGO VOUS SOUHAITE — Joyeux Noël » se pose
// au-dessus de la carte (MessageNoel). Tout est `pointer-events: none` (voir
// index.css) : jamais entre le doigt et un champ. Positions FIXES, pas de
// hasard (React ne les fait pas sauter).
// ============================================================
import { MESSAGE_NOEL, feteDuJour } from "../lib/decorNoel";
import { today } from "../lib/core";
const fete = () => feteDuJour(today()) || { ...MESSAGE_NOEL, bas: ["🎁", "🎄", "🎁", "⛄", "🎁"], icones: ["🎄", "🎁"] };

const BOULES = [
  { x: 4, h: 54, c: "#dc2626", d: 0 }, { x: 14, h: 70, c: "#facc15", d: 0.6 }, { x: 33, h: 30, c: "#16a34a", d: 1.1 },
  { x: 50, h: 26, c: "#38bdf8", d: 0.3 }, { x: 66, h: 30, c: "#e11d48", d: 0.9 }, { x: 86, h: 96, c: "#a855f7", d: 0.2 }, { x: 94, h: 64, c: "#dc2626", d: 0.7 },
];
const FLOCONS = Array.from({ length: 26 }, (_, i) => ({ x: (i * 37) % 100, t: 8 + ((i * 5) % 9), d: -((i * 1.7) % 12), s: 9 + ((i * 7) % 12) }));

export function DecorNoel() {
  return (
    <div className="bmi-noel" data-decor-noel aria-hidden="true">
      {BOULES.map((b, i) => (
        <span key={`b${i}`} className="bmi-noel-fil" style={{ left: `${b.x}%`, height: b.h, animationDelay: `${b.d}s` }}>
          <i style={{ background: b.c }} />
        </span>
      ))}
      {FLOCONS.map((f, i) => (
        <span key={`f${i}`} className="bmi-noel-flocon" style={{ left: `${f.x}%`, fontSize: f.s, animationDuration: `${f.t}s`, animationDelay: `${f.d}s` }}>❄</span>
      ))}
      <div className="bmi-noel-sol">{fete().bas.map((e, i) => <span key={i}>{e}</span>)}</div>
    </div>
  );
}

export function MessageNoel() {
  const f = fete();
  return (
    <div className="bmi-noel-message text-center" data-message-noel>
      <div className="text-xs tracking-[0.3em] text-amber-200">{f.haut}</div>
      <div className="text-3xl font-extrabold text-white">{f.titre}</div>
    </div>
  );
}

// 🎄 LE BANDEAU DE NOËL DE L'ESPACE CLIENT (22/12/2026, « mets-le aussi dans
// l'espace client ») : une carte autonome en haut de 🏠 Mon espace, avec ses
// boules et ses flocons DEDANS (rien ne se pose sur le reste de l'écran). Mêmes
// dates et même message que l'écran de connexion.
const BOULES_BANDEAU = [{ x: 4, h: 26, c: "#dc2626", d: 0 }, { x: 11, h: 44, c: "#facc15", d: 0.6 }, { x: 89, h: 40, c: "#38bdf8", d: 0.3 }, { x: 96, h: 24, c: "#e11d48", d: 0.9 }];
export function BandeauNoel() {
  const f = fete();
  return (
    <div className="relative overflow-hidden rounded-xl text-center px-12 py-5 text-white" data-bandeau-noel style={{ background: "linear-gradient(180deg,#0b2a6b,#1e3a8a)" }}>
      <div className="bmi-noel" aria-hidden="true">
        {BOULES_BANDEAU.map((b, i) => (
          <span key={`b${i}`} className="bmi-noel-fil" style={{ left: `${b.x}%`, height: b.h, animationDelay: `${b.d}s` }}><i style={{ background: b.c }} /></span>
        ))}
        {FLOCONS.slice(0, 10).map((f, i) => (
          <span key={`f${i}`} className="bmi-noel-flocon" style={{ left: `${f.x}%`, fontSize: f.s, animationDuration: `${f.t}s`, animationDelay: `${f.d}s` }}>❄</span>
        ))}
      </div>
      <div className="relative" style={{ textShadow: "0 2px 10px rgba(0,0,0,.5)" }}>
        <div className="text-xs tracking-[0.3em] text-amber-200">{f.haut}</div>
        <div className="text-2xl font-extrabold">{f.icones[0]} {f.titre} {f.icones[1]}</div>
      </div>
    </div>
  );
}
