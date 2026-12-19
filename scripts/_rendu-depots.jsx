// ============================================================
// scripts/_rendu-depots.jsx — 🏗 LES DÉPÔTS CHANTIER, RENDUS POUR DE VRAI
// (19/12/2026, « A reste, B libre ») : la charte des listes, le 💸 par dépôt,
// le détail (utilisé pour le matériel, versé, reste).
// ============================================================
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DepotsChantier } from "../src/components/DepotsChantier.jsx";
export * as V from "../src/lib/versements.js";
export * as D from "../src/lib/depotChantier.js";

export const rendreDepots = (db, profile, depots, extra = {}) => renderToStaticMarkup(React.createElement(DepotsChantier, { db, save() {}, profile, depots, ...extra }));
