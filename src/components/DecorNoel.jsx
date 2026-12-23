// ============================================================
// components/DecorNoel.jsx — le décor de Noël derrière la carte de connexion
// (22/12/2026, « le fond de B, le message de C »). Boules suspendues, flocons,
// cadeaux en bas ; le message « BMI TOGO VOUS SOUHAITE — Joyeux Noël » se pose
// au-dessus de la carte (MessageNoel). Tout est `pointer-events: none` (voir
// index.css) : jamais entre le doigt et un champ. Positions FIXES, pas de
// hasard (React ne les fait pas sauter).
// ============================================================
import { MESSAGE_NOEL } from "../lib/decorNoel";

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
      <div className="bmi-noel-sol"><span>🎁</span><span>🎄</span><span>🎁</span><span>⛄</span><span>🎁</span></div>
    </div>
  );
}

export function MessageNoel() {
  return (
    <div className="bmi-noel-message text-center" data-message-noel>
      <div className="text-xs tracking-[0.3em] text-amber-200">{MESSAGE_NOEL.haut}</div>
      <div className="text-3xl font-extrabold text-white">{MESSAGE_NOEL.titre}</div>
    </div>
  );
}
