// ============================================================
// scripts/_rendu-appels-offres.jsx — 📑 AO, RENDU POUR DE VRAI (15/12/2026) :
// l'écran se monte sur une base garnie ET sur une base nue.
// ============================================================
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppelsOffres } from "../src/screens/AppelsOffres.jsx";
export * from "../src/lib/appelsOffres.js";
export { ONGLETS_ROLE } from "../src/lib/calculs.js";
export { TABLES as TABLES_SYNC } from "../src/db.js";

export const rendreAO = (db, profile, dossierOuvertInitial) => renderToStaticMarkup(React.createElement(AppelsOffres, { db, profile, save: () => {}, dossierOuvertInitial }));
