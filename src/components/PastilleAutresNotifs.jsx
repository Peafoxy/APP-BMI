import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { attentesDesAutresOnglets } from "../lib/pageIcones";

// 🔔 TOUS LES CHIFFRES EN ATTENTE, MESSAGES COMPRIS (plus de « 💬 +N » à part) (Timo, 24/12/2026,
// « la 🔔 unique avec la liste »). Une seule pastille « 🔔 +N » (la somme des
// chiffres des autres onglets que le rôle peut ouvrir) ; un clic ouvre la
// liste « 📲 WhatsApp 3 · 🧾 Commandes 2 … », un clic sur une ligne ouvre
// l'onglet. Rien n'est calculé ici : les chiffres sont ceux des libellés
// d'onglets (`attentesDesAutresOnglets`, lib/pageIcones.js).
export function PastilleAutresNotifs({ onglets, onOuvrir }) {
  const { lignes, total } = attentesDesAutresOnglets(onglets);
  const [ouvert, setOuvert] = useState(false);
  const [pos, setPos] = useState(null);
  const bouton = useRef(null);

  useEffect(() => {
    if (!ouvert) return undefined;
    const fermer = () => setOuvert(false);
    const touche = (e) => { if (e.key === "Escape") fermer(); };
    const clic = (e) => { if (!e.target.closest || !e.target.closest("[data-autres-notifs]")) fermer(); };
    document.addEventListener("mousedown", clic);
    document.addEventListener("keydown", touche);
    window.addEventListener("scroll", fermer, true);
    window.addEventListener("resize", fermer);
    return () => {
      document.removeEventListener("mousedown", clic);
      document.removeEventListener("keydown", touche);
      window.removeEventListener("scroll", fermer, true);
      window.removeEventListener("resize", fermer);
    };
  }, [ouvert]);

  if (total <= 0) return null;

  const basculer = () => {
    if (!ouvert && bouton.current) {
      const r = bouton.current.getBoundingClientRect();
      setPos({ haut: r.bottom + 6, droite: Math.max(8, window.innerWidth - r.right) });
    }
    setOuvert((o) => !o);
  };

  const liste = ouvert && pos && (
    <div data-autres-notifs data-garder-clair role="menu"
      style={{ position: "fixed", top: pos.haut, right: pos.droite, zIndex: 60 }}
      className="min-w-[220px] max-w-[85vw] rounded-xl border border-slate-200 bg-white text-slate-800 shadow-xl p-1">
      {lignes.map((l) => (
        <button key={l.id} role="menuitem" data-autre-notif={l.id}
          onClick={() => { setOuvert(false); onOuvrir(l.id); }}
          className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-slate-100">
          <span aria-hidden="true">{l.icone}</span>
          <span className="flex-1">{l.nom}</span>
          <span className="rounded-full bg-red-600 text-white text-[11px] font-bold px-2 py-0.5">{l.nombre}</span>
        </button>
      ))}
    </div>
  );

  return (
    <span data-autres-notifs className="shrink-0 inline-flex">
      <button ref={bouton} onClick={basculer} data-pastille-autres-notifs
        className="inline-flex items-center gap-0.5 text-[10px] font-bold text-white bg-orange-600 rounded-full px-1.5 py-0.5"
        title={`${total} chose${total > 1 ? "s" : ""} en attente (messages, dépenses à valider, etc.) — cliquez pour la liste`}>
        🔔 +{total}
      </button>
      {typeof document !== "undefined" && liste ? createPortal(liste, document.body) : liste}
    </span>
  );
}
