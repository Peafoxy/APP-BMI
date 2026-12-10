// ============================================================
// scripts/verifier-ecran-solaire.mjs — LE VOLET SOLAIRE DU DIMENSIONNEMENT,
// MONTÉ DANS UN VRAI NAVIGATEUR
//
//   npm run verifier-ecran-solaire
//
// Timo (07/10/2026, captures) : après le mode Libre, la ligne Convertisseur
// restait « Convertisseur hybride 48V — 3 kW », sans liste ni prix — puis
// « même chose pour la ligne panneaux ». Le chemin : choisir l'article À LA
// MAIN sur la boutique (ce qui le verrouille), passer en Libre, revenir sur
// la boutique. On le REJOUE avec le vrai écran (DimensionnementSolaire) et on
// lit ce qui s'affiche.
//
// Et le volet « Autre » (capture Timo, 17/10/2026, devis de KLIRA repris) :
// une ligne hors stock reprise, son nom changé, « Valider » répondait
// « Indiquez au moins le nom et le prix de l'article » alors que les deux
// cases étaient remplies. On REJOUE la reprise avec le vrai écran
// (DimensionnementAutre) : changer le nom, Valider, lire la ligne.
// ============================================================
import { build } from "esbuild";
import { mkdtempSync, writeFileSync, rmSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require("/opt/node22/lib/node_modules/playwright");
let ok = 0, ko = 0;
const test = (nom, cond, detail = "") => { if (cond) { ok++; console.log(`  ✓ ${nom}`); } else { ko++; console.log(`  ✗ ${nom}${detail ? `\n     ${detail}` : ""}`); } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const propre = (t) => String(t).replace(/[  ]/g, " ").replace(/\s+/g, " ").trim();

const dossier = mkdtempSync(join(tmpdir(), "bmi-solaire-"));
const entree = join(dossier, "entree.jsx");
writeFileSync(entree, `
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { DimensionnementSolaire } from "${process.cwd()}/src/screens/dimensionnement/Solaire.jsx";
import { DimensionnementAutre } from "${process.cwd()}/src/screens/dimensionnement/Autre.jsx";
import { DimensionnementGarage } from "${process.cwd()}/src/screens/dimensionnement/Garage.jsx";
import { Dimensionnement } from "${process.cwd()}/src/screens/dimensionnement/index.jsx";
import { DialogHost } from "${process.cwd()}/src/components/ui.jsx";
const admin = { id: "adm", nom: "TIMO", role: "admin" };
const depart = {
  boutiques: [{ nom: "LOME", formation: false, couleur: "#0369a1" }],
  users: [{ ...admin, formation: false }],
  produits: [
    { id: "p1", nom: "Panneau 400W", boutique: "LOME", initial: 50, prix_vente: 60000, prix_achat: 40000 },
    { id: "p2", nom: "Panneau 550W", boutique: "LOME", initial: 50, prix_vente: 80000, prix_achat: 60000 },
    { id: "b1", nom: "Batterie lithium 48V100AH", boutique: "LOME", initial: 10, prix_vente: 500000, prix_achat: 400000, tension: "48" },
    { id: "c1", nom: "Convertisseur hybride 6KW", boutique: "LOME", initial: 5, prix_vente: 400000, prix_achat: 300000, tension: "48" },
    { id: "c2", nom: "Convertisseur hybride 8KW", boutique: "LOME", initial: 5, prix_vente: 550000, prix_achat: 450000, tension: "48" },
  ],
  ventes: [], dettes: [], ajustements: [], messages: [], depenses: [], clients_installes: [],
};
function Essai({ profile = admin }) {
  const [db, setDb] = useState(depart);
  const [bq, setBq] = useState("LOME");
  const save = (next) => { setDb(typeof next === "function" ? next(db) : next); };
  return <DimensionnementSolaire db={db} profile={profile} save={save} bq={bq} setBq={setBq} />;
}
createRoot(document.getElementById("r")).render(<Essai />);
// 🔌 Consommation connue (25/10/2026, Timo) : une instance à part, pour ne
// pas se mélanger avec le chemin « mode Libre » joué sur #r.
createRoot(document.getElementById("r5")).render(<Essai />);
// 🔌 F5 — le brouillon est DÉJÀ dans localStorage AVANT que l'écran ne se
// monte (comme après une vraie actualisation de page) : #r6 se monte sur un
// localStorage pré-rempli par le banc, jamais tapé à l'écran. UN AUTRE
// compte (admF5) : localStorage est GLOBAL à la page — avec le même id que
// #r/#r5, le brouillon posé pour #r6 aurait aussi basculé #r et #r5.
const admF5 = { id: "admF5", nom: "TIMO F5", role: "admin" };
createRoot(document.getElementById("r6")).render(<Essai profile={admF5} />);
// Le devis repris de KLIRA : une ligne hors stock (aucun article du stock ne
// porte ce nom), 6 × 850 000 F.
const reprise = { devis: { id: "dv1", besoins: { categorie: "Barrière levante" }, lignes: [
  { categorie: "barriere lévante", article: "PARK-501DFC", qte: 6, pu: 850000, total: 5100000 },
] } };
function EssaiAutre() {
  const [db, setDb] = useState(depart);
  const [bq, setBq] = useState("LOME");
  const save = (next) => { setDb(typeof next === "function" ? next(db) : next); };
  return <><DimensionnementAutre db={db} profile={admin} save={save} bq={bq} setBq={setBq}
    domaine={{ id: "d1", nom: "Barrière levante" }} devisAReprendre={reprise} onDevisRepriseConsomme={() => {}} /><DialogHost /></>;
}
createRoot(document.getElementById("r2")).render(<EssaiAutre />);
// 🔁 Le brouillon de DJEDJE repris par Timo (20/10/2026) : l'écran est DÉJÀ
// monté (il reste en veille), puis un devis arrive, puis un autre. Les
// « autres équipements » doivent suivre chaque reprise.
const avecAutres = (id) => ({ brouillon_id: id, devis: { id, type_devis: "solaire", besoins: { appareils: [{ nom: "Climatiseur", puissance: 1000, heures: 6, qte: 2 }] }, lignes: [
  { categorie: "Autres équipements", article: "LOT DE CABLE", qte: 1, pu: 0, total: 0, hors_boutique: true },
  { categorie: "Autres équipements", article: "SYSTEME DE PROTECTION", qte: 1, pu: 0, total: 0, hors_boutique: true },
] } });
const sansAutres = (id) => ({ brouillon_id: id, devis: { id, type_devis: "solaire", besoins: { appareils: [{ nom: "Télévision", puissance: 100, heures: 5, qte: 1 }] }, lignes: [] } });
function EssaiReprise({ Volet, nom }) {
  const [db, setDb] = useState(depart);
  const [bq, setBq] = useState("LOME");
  const [reprise, setReprise] = useState(null);
  window["reprendre" + nom] = setReprise;
  const save = (next) => { setDb(typeof next === "function" ? next(db) : next); };
  return <Volet db={db} profile={admin} save={save} bq={bq} setBq={setBq} devisAReprendre={reprise} onDevisRepriseConsomme={() => setReprise(null)} />;
}
// 0 climatiseur dans le brouillon de DJEDJE (YOMEDA, 20/10/2026) : repris, il
// montrait 1. Un 0 tapé reste 0 ; une quantité absente vaut 1.
const avecZero = (id) => ({ brouillon_id: id, devis: { id, type_devis: "solaire", besoins: { appareils: [
  { nom: "Climatiseur 1.5 CV", puissance: 1100, heures: 8, qte: 0 },
  { nom: "Congélateur coffre", puissance: 200, heures: 24, qte: 0 },
  { nom: "Télévision", puissance: 100, heures: 5 },
] }, lignes: [] } });
window.avecAutres = avecAutres; window.sansAutres = sansAutres; window.avecZero = avecZero;
createRoot(document.getElementById("r3")).render(<EssaiReprise Volet={DimensionnementSolaire} nom="Solaire" />);
createRoot(document.getElementById("r4")).render(<EssaiReprise Volet={DimensionnementGarage} nom="Garage" />);
// 🚪 09/12/2026 (Timo : « double garage… pas obligatoirement 2, ça peut être 3 ou 4 ») : un volet Garage avec SON stock
// (moteur, crémaillère, télécommande, cellule, lampe, déverrouillage), pour jouer « Nombre de portes identiques ».
const departGarage = { ...depart, produits: [
  { id: "m1", nom: "Moteur portail 800KG", boutique: "LOME", initial: 40, prix_vente: 150000, prix_achat: 100000 },
  { id: "cr1", nom: "Crémaillère 1M", boutique: "LOME", initial: 200, prix_vente: 3000, prix_achat: 2000 },
  { id: "t1", nom: "Télécommande 433MHz", boutique: "LOME", initial: 40, prix_vente: 8000, prix_achat: 5000 },
  { id: "ce1", nom: "Photocellule infrarouge", boutique: "LOME", initial: 40, prix_vente: 12000, prix_achat: 8000 },
  { id: "cl1", nom: "Lampe clignotante", boutique: "LOME", initial: 40, prix_vente: 9000, prix_achat: 6000 },
  { id: "dv1", nom: "Déverrouillage manuel", boutique: "LOME", initial: 40, prix_vente: 7000, prix_achat: 4000 },
] };
function EssaiGarage() {
  const [db, setDb] = useState(departGarage);
  const [bq, setBq] = useState("LOME");
  const save = (next) => { setDb(typeof next === "function" ? next(db) : next); };
  return <DimensionnementGarage db={db} profile={{ id: "admG", nom: "TIMO G", role: "admin" }} save={save} bq={bq} setBq={setBq} devisAReprendre={null} onDevisRepriseConsomme={() => {}} />;
}
createRoot(document.getElementById("r8")).render(<EssaiGarage />);
// 📱 La rangée des métiers (26/10/2026, Timo : « 2 ok » — la bande qui
// défile sur téléphone) : plusieurs domaines, pour que la rangée déborde
// sur un téléphone étroit.
const avecBeaucoupDeDomaines = {
  ...depart,
  boutiques: [{ ...depart.boutiques[0], domaines: [
    { id: "solaire", nom: "Solaire", icone: "☀️", calcul: "solaire", familles: [] },
    { id: "garage", nom: "Garage", icone: "🚪", calcul: "garage", familles: [] },
    { id: "video", nom: "Vidéosurveillance", icone: "📹", calcul: "libre", familles: [] },
    { id: "elec", nom: "Électricité", icone: "⚡", calcul: "libre", familles: [] },
    { id: "forage", nom: "Forage", icone: "💧", calcul: "libre", familles: [] },
    { id: "domotique", nom: "Domotique", icone: "🏠", calcul: "libre", familles: [] },
    { id: "autre", nom: "Autre", icone: "📦", calcul: "libre", familles: [] },
  ] }],
};
function EssaiDomaines() {
  const [db, setDb] = useState(avecBeaucoupDeDomaines);
  const [bq, setBq] = useState("LOME");
  const save = (next) => { setDb(typeof next === "function" ? next(db) : next); };
  return <Dimensionnement db={db} profile={admin} save={save} />;
}
createRoot(document.getElementById("r7")).render(<EssaiDomaines />);
`);
const sortie = join(dossier, "bundle.js");
await build({ entryPoints: [entree], bundle: true, format: "iife", outfile: sortie, logLevel: "silent", loader: { ".js": "jsx", ".jsx": "jsx" }, jsx: "automatic", nodePaths: [join(process.cwd(), "node_modules")], define: { "process.env.NODE_ENV": '"production"', "import.meta.env": "{}" } });
const html = join(dossier, "index.html");
// ⚠ Le VRAI CSS construit (npm run build d'abord) : sans lui, `flex` ne
// commande rien, les `<div>` s'empilent chacun sur sa ligne, et une
// vérification de POSITION (même ligne, largeur) mesurerait un rendu que
// personne ne voit jamais (leçon de `verifier-champs`, 20/09/2026).
const css = readdirSync("dist/assets").filter((f) => f.endsWith(".css"))[0];
if (!css) { console.log("❌ Pas de CSS construit — lancez `npm run build` d'abord."); process.exit(1); }
writeFileSync(html, `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="${join(process.cwd(), "dist/assets", css)}">
</head><body><div id="r"></div><div id="r2"></div><div id="r3"></div><div id="r4"></div><div id="r5"></div><div id="r6"></div><div id="r7"></div><div id="r8"></div><script src="bundle.js"></script></body></html>`);
const nav = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const page = await nav.newPage({ viewport: { width: 1300, height: 1000 } });
const erreurs = [];
page.on("pageerror", (e) => erreurs.push(String(e.message).split("\n")[0]));
// 🔌 F5 (26/10/2026, Timo : « le devis je connais la consommation est
// effacé et revient sur détail des appareils ») : on pose le brouillon dans
// localStorage AVANT que la page ne charge — exactement l'état d'un
// navigateur qu'on vient d'actualiser — plutôt que de taper à l'écran.
await page.addInitScript(() => {
  localStorage.setItem("bmi_brouillon_dim_solaire:admF5", JSON.stringify({
    appareils: [{ id: "x", nom: "", puissance: "", heures: "", qte: "1" }],
    autonomie: "1", soleil: 5, tension: "48", typeBatterie: "lifepo4", raccordement: "mono",
    choix: {}, rolesManuels: {}, rolesHB: {}, railsQte: 0, fixationManuelle: {}, supportId: null, autres: [],
    modeConsommation: true, consommationMensuelle: "", puissanceCumulee: "2", heuresUtilisation: "4",
    descriptionAppareils: "LE DEVIS SUR LA BASE D'UNE CONSOMMATION INSTANTANEE DE 2KVA",
  }));
});
await page.goto(`file://${html}`);
await attendre(600);

// La ligne d'un rôle dans le tableau des équipements.
const ligne = (label) => page.locator("tbody tr", { has: page.locator(`td:first-child:text-is("${label}")`) }).first();
const etat = async (label) => {
  const l = ligne(label);
  return { texte: propre(await l.innerText()), select: await l.locator("select").count() };
};

console.log("\nL'écran se monte, un appareil saisi");
{
  // Le premier appareil : 10 ampoules de 1 000 W, 6 h — de quoi demander
  // plusieurs panneaux et un convertisseur.
  const nombres = page.locator("input[type=number]");
  await page.locator("input").first().fill("Climatiseur");
  await nombres.nth(0).fill("1000");
  await nombres.nth(1).fill("6");
  await nombres.nth(2).fill("3");
  await attendre(400);
  const conv = await etat("Convertisseur");
  const pan = await etat("Panneaux solaires");
  test("★ l'écran se monte sans erreur ; convertisseur et panneaux sont proposés DANS LE STOCK (liste déroulante)", erreurs.length === 0 && conv.select === 1 && pan.select === 1, erreurs.join(" | ") || JSON.stringify({ conv, pan }));
}

console.log("\nLe chemin de Timo : choix à la main, mode Libre, retour sur la boutique");
{
  await ligne("Convertisseur").locator("select").selectOption("c2");
  await ligne("Panneaux solaires").locator("select").selectOption("p1");
  await attendre(250);
  await page.click("button:text-is('Libre')");
  await attendre(400);
  const convLibre = await etat("Convertisseur");
  test("en mode Libre, la ligne Convertisseur est la spécification du mode Libre (sans liste)", convLibre.select === 0 && /Convertisseur hybride 48V/.test(convLibre.texte), JSON.stringify(convLibre));
  // 🔩 15/11/2026 (deux captures de Timo, mode Libre) : 15 panneaux proposés
  // (un nombre impair au-delà de 10), et « Supports de rail » / « Étriers »
  // disaient « aucun article dans le stock » au lieu d'être calculés.
  {
    const qteDe = async (label) => Number(await ligne(label).locator("input[type=number]").nth(label === "Panneaux solaires" ? 1 : 0).inputValue());
    const nbPan = await qteDe("Panneaux solaires");
    const metres = Number(await page.locator("tbody tr", { hasText: "Rails de fixation" }).first().locator("input[type=number]").first().inputValue());
    const sup = await etat("Supports de rail");
    const etr = await etat("Étriers");
    const qSup = Number(await ligne("Supports de rail").locator("input[type=number]").first().inputValue());
    const qEtr = Number(await ligne("Étriers").locator("input[type=number]").first().inputValue());
    test("★ mode Libre : au-delà de 10, les panneaux vont par paire (jamais un nombre impair)", nbPan <= 10 || nbPan % 2 === 0, String(nbPan));
    test("★ mode Libre : les SUPPORTS sont calculés (un par mètre de rail) et les ÉTRIERS aussi ((panneaux × 2) + 8) — plus de « aucun article dans le stock »",
      nbPan > 0 && metres > 0 && qSup === metres && qEtr === nbPan * 2 + 8 && !/Aucun article/.test(sup.texte) && !/Aucun article/.test(etr.texte),
      JSON.stringify({ nbPan, metres, qSup, qEtr, sup: sup.texte.slice(0, 80) }));
    await ligne("Supports de rail").locator("input[type=number]").nth(1).fill("500");
    await attendre(250);
    const supPrix = await etat("Supports de rail");
    test("★ mode Libre : le prix d'un support se tape, et le total de la ligne suit (quantité × 500)",
      supPrix.texte.replace(/[\s\u202f\u00a0]/g, "").includes(String(qSup * 500)), supPrix.texte);
  }
  await page.click("button:text-is('LOME')");
  await attendre(500);
  const conv = await etat("Convertisseur");
  const pan = await etat("Panneaux solaires");
  test("★ de retour sur la boutique, le Convertisseur reprend SA LISTE du stock — plus de « Convertisseur hybride 48V — … kW » sans prix",
    conv.select === 1 && !/Convertisseur hybride 48V —/.test(conv.texte), JSON.stringify(conv));
  test("★ de retour sur la boutique, les Panneaux reprennent leur liste du stock — plus de « Panneaux solaires — 550 Wc »",
    pan.select === 1 && !/Panneaux solaires — \\d+ Wc/.test(pan.texte), JSON.stringify(pan));
  test("aucune erreur pendant le chemin", erreurs.length === 0, erreurs.join(" | "));
}

console.log("\nLe volet Autre : une ligne hors stock d'un devis repris, son nom changé, Valider");
{
  const zone = page.locator("#r2");
  const ligneHS = zone.locator("tbody tr", { has: page.locator('input[placeholder="Nom de l\'article"]') }).first();
  const champNom = ligneHS.locator('input[placeholder="Nom de l\'article"]');
  test("la ligne hors stock reprise montre son nom et son prix", (await champNom.inputValue()) === "PARK-501DFC"
    && (await ligneHS.locator('input[placeholder="Prix (F)"]').inputValue()) === "850000");
  await champNom.fill("MOTEUR PARK-501DFC + 2RC");
  await ligneHS.locator("button:text-is('Valider')").click();
  await attendre(300);
  const alerte = /Indiquez au moins le nom et le prix/.test(await page.locator("body").innerText());
  const texte = propre(await ligneHS.innerText());
  test("★ Valider accepte le nom changé : AUCUNE fenêtre « Indiquez au moins le nom et le prix »", !alerte, texte);
  test("★ la ligne garde son prix (850 000) et sa quantité (6) : sous-total 5 100 000",
    /850 000/.test(texte) && /5 100 000/.test(texte) && (await champNom.inputValue()) === "MOTEUR PARK-501DFC + 2RC", texte);
  if (alerte) { await page.locator("button:text-is('OK')").first().click().catch(() => {}); await attendre(150); }
  // Changer le PRIX seul garde le nom ; Valider sans rien toucher passe aussi.
  await ligneHS.locator('input[placeholder="Prix (F)"]').fill("900000");
  await ligneHS.locator("button:text-is('Valider')").click();
  await attendre(300);
  const alerte2 = /Indiquez au moins le nom et le prix/.test(await page.locator("body").innerText());
  const texte2 = propre(await ligneHS.innerText());
  test("★ changer le prix seul garde le nom ; 6 × 900 000 = 5 400 000", !alerte2 && /5 400 000/.test(texte2) && (await champNom.inputValue()) === "MOTEUR PARK-501DFC + 2RC", texte2);
  test("aucune erreur dans le volet Autre", erreurs.length === 0, erreurs.join(" | "));
}

console.log("\nUn brouillon repris quand l'écran est déjà ouvert : ses « Autres équipements » arrivent (Solaire, Portail)");
for (const nom of ["Solaire", "Garage"]) {
  const zone = page.locator(nom === "Solaire" ? "#r3" : "#r4");
  const valeurs = () => zone.locator("input").evaluateAll((els) => els.map((e) => e.value));
  await page.evaluate((n) => window["reprendre" + n](window.avecAutres("b1")), nom);
  await attendre(400);
  const v1 = await valeurs();
  test(`★ ${nom} : l'écran DÉJÀ ouvert, le brouillon repris montre ses deux « Autres équipements » (LOT DE CABLE, SYSTEME DE PROTECTION)`,
    v1.includes("LOT DE CABLE") && v1.includes("SYSTEME DE PROTECTION"), JSON.stringify(v1.filter(Boolean)));
  await page.evaluate((n) => window["reprendre" + n](window.sansAutres("b2")), nom);
  await attendre(400);
  const v2 = await valeurs();
  test(`★ ${nom} : un AUTRE devis repris ensuite ne garde pas les lignes du précédent`,
    !v2.includes("LOT DE CABLE") && !v2.includes("SYSTEME DE PROTECTION"), JSON.stringify(v2.filter(Boolean)));
}
console.log("\nUn appareil à 0 dans un brouillon repris reste à 0 (le brouillon de DJEDJE)");
{
  const zone = page.locator("#r3");
  await page.evaluate(() => window.reprendreSolaire(window.avecZero("b3")));
  await attendre(400);
  const nombres = await zone.locator("input[type=number]").evaluateAll((els) => els.map((e) => e.value));
  test("★ repris, « Climatiseur 1.5 CV » et « Congélateur coffre » gardent leur quantité 0 (jamais 1)",
    nombres[3] === "0" && nombres[7] === "0" /* RETOURNÉ 26/11/2026 : quatre cases par appareil (puissance, ☀️, 🌙, quantité) */, JSON.stringify(nombres.slice(0, 12)));
  test("une quantité ABSENTE vaut toujours 1 (la Télévision)", nombres[11] === "1", JSON.stringify(nombres.slice(0, 12)));
}
test("aucune erreur pendant les reprises", erreurs.length === 0, erreurs.join(" | "));

console.log("\n🔌 Consommation connue (facture CEET) : sans détailler les appareils");
{
  // Timo, 25/10/2026 : « puissance cumulée × nombre d'heures peut élaborer
  // le devis sans facture de la CEET… ou la consommation mensuelle ÷ 30 ».
  const zone = page.locator("#r5");
  const ligneDans = (label) => zone.locator("tbody tr", { has: page.locator(`td:first-child:text-is("${label}")`) }).first();
  const etatDans = async (label) => {
    const l = ligneDans(label);
    return { texte: propre(await l.innerText()), select: await l.locator("select").count() };
  };
  // 🔌 26/10/2026 (Timo, trois captures : « devant la boutique » → « cette
  // ligne est à poser là où j'ai mis mon doigt » — le cadre rouge, SUR LA
  // MÊME LIGNE que les boutiques et « Libre », juste à droite — puis
  // « qu'elle s'adapte à la longueur de ce qui est écrit à l'intérieur »,
  // pas une ligne étirée sur toute la largeur) — mesuré, pas présumé.
  const modeBox = await zone.locator("[data-select-mode-besoin]").boundingBox();
  const boiteLibre = await zone.locator('button:text-is("Libre")').boundingBox();
  test("★ le choix du besoin (liste déroulante) est SUR LA MÊME LIGNE que la rangée des boutiques, après « Libre »",
    Math.abs(modeBox.y - boiteLibre.y) < 15 && modeBox.x > boiteLibre.x + boiteLibre.width,
    JSON.stringify({ modeBox, boiteLibre }));
  // ⚠ Largeur mesurée avec le VRAI CSS (police, padding, bordure) : un
  // `<select>` colle à son option la PLUS LONGUE (« 🔌 Je connais la
  // consommation (facture CEET) »), jamais à l'option affichée — 364 px
  // mesurés, bien loin d'une ligne qui traverserait l'écran (plus de 700 px
  // dans sa capture).
  test("★ la liste n'est PAS étirée sur toute la largeur : elle colle à son contenu (moins de 420 px)",
    modeBox.width < 420, JSON.stringify(modeBox));
  await zone.locator("[data-select-mode-besoin]").selectOption("conso");
  await attendre(300);
  test("★ le mode activé cache la liste d'appareils et montre le bloc consommation connue",
    (await zone.locator("[data-bloc-consommation-connue]").count()) === 1
    && (await zone.locator('input[placeholder="Ex : tv, frigo, clim…"]').count()) === 0);
  // Puissance cumulée 3 kW, consommation mensuelle 300 kWh → 300*1000/30 = 10 000 Wh/jour.
  await zone.locator("[data-champ-puissance-cumulee]").fill("3");
  await zone.locator("[data-champ-consommation-mensuelle]").fill("300");
  await attendre(300);
  const phrase1 = propre(await zone.locator("[data-phrase-consommation-connue]").innerText());
  test("★ consommation mensuelle (300 kWh) ÷ 30 = 10 000 Wh/jour, dit à l'écran",
    /10000 Wh.*facture.*30/.test(phrase1), phrase1);
  const panMens = await etatDans("Panneaux solaires");
  test("★ les panneaux sont proposés à partir de cette consommation (liste du stock)",
    panMens.select === 1, JSON.stringify(panMens));
  // On vide la consommation mensuelle : le champ heures se débloque, et le
  // Wh/jour se calcule alors par puissance × heures (3 kW × 8 h = 24 000 Wh).
  await zone.locator("[data-champ-consommation-mensuelle]").fill("");
  await zone.locator("[data-champ-heures-utilisation]").fill("8");
  await attendre(300);
  const phrase2 = propre(await zone.locator("[data-phrase-consommation-connue]").innerText());
  test("★ sans facture : puissance cumulée (3 kW) × heures (8 h) = 24 000 Wh/jour",
    /24000 Wh/.test(phrase2), phrase2);
  const panHeures = await etatDans("Panneaux solaires");
  test("★ le besoin a changé (plus de panneaux qu'avec 10 000 Wh/jour) : la liste reste celle du stock",
    panHeures.select === 1 && panHeures.texte !== panMens.texte, JSON.stringify({ panHeures, panMens }));
  // La ligne libre, pour le devis — jamais calculée, juste gardée.
  await zone.locator("textarea").first().fill("2 climatiseurs, un congélateur");
  test("★ la description libre se tape sans erreur, le reste du bloc tient toujours",
    (await zone.locator("textarea").first().inputValue()) === "2 climatiseurs, un congélateur");
  // On revient au mode « Détailler les appareils » : rien n'a été perdu de
  // ce côté, l'ancienne liste réapparaît telle quelle.
  await zone.locator("[data-select-mode-besoin]").selectOption("appareils");
  await attendre(300);
  test("★ de retour en mode « appareils », le bloc consommation connue disparaît",
    (await zone.locator("[data-bloc-consommation-connue]").count()) === 0
    && (await zone.locator('input[placeholder="Ex : tv, frigo, clim…"]').count()) === 1);
  test("aucune erreur pendant le mode consommation connue", erreurs.length === 0, erreurs.join(" | "));
}

console.log("\n🔌 F5 : un brouillon « consommation connue » DÉJÀ dans localStorage se retrouve au montage");
{
  const zone = page.locator("#r6");
  test("★★ l'écran se monte DIRECTEMENT sur le mode « consommation connue » (le bouton est actif, pas « Détailler les appareils »)",
    (await zone.locator("[data-bloc-consommation-connue]").count()) === 1
    && (await zone.locator('input[placeholder="Ex : tv, frigo, clim…"]').count()) === 0);
  test("★ la puissance cumulée (2 kW) et les heures (4 h) du brouillon reviennent dans les cases",
    (await zone.locator("[data-champ-puissance-cumulee]").inputValue()) === "2"
    && (await zone.locator("[data-champ-heures-utilisation]").inputValue()) === "4");
  test("★ la description du client revient telle quelle",
    (await zone.locator("textarea").first().inputValue()) === "LE DEVIS SUR LA BASE D'UNE CONSOMMATION INSTANTANEE DE 2KVA");
  test("aucune erreur au montage sur un brouillon de consommation connue", erreurs.length === 0, erreurs.join(" | "));
}

console.log("\n📱 La rangée des métiers, en GRILLE à 2 colonnes sur téléphone, reste comme avant sur ordinateur (Timo : « 2 ok », puis « Oui, lance la grille » après l'aperçu)");
{
  const zone = page.locator("#r7");
  const rangee = zone.locator("[data-onglets-domaines]");
  // Téléphone (375 px) : sept métiers + « Mes brouillons » (8 boutons) ne
  // tiennent pas sur une ligne — la rangée doit tenir en LARGEUR (plus de
  // défilement, au contraire de la bande) en s'étalant sur PLUSIEURS rangées
  // de 2 colonnes.
  await page.setViewportSize({ width: 375, height: 900 });
  await attendre(200);
  const phone = await rangee.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth, hauteur: el.getBoundingClientRect().height }));
  const hauteurUnBouton = await zone.locator("button:text-is('☀️ Solaire')").evaluate((el) => el.getBoundingClientRect().height);
  test("★ sur téléphone (375 px), la rangée NE DÉBORDE PLUS (scrollWidth ≈ clientWidth — plus de défilement)",
    phone.scrollWidth <= phone.clientWidth + 2, JSON.stringify(phone));
  test("★ sur téléphone, la grille s'étale sur PLUSIEURS rangées (8 boutons ÷ 2 colonnes = 4 rangées)",
    phone.hauteur > hauteurUnBouton * 3, JSON.stringify({ phone, hauteurUnBouton }));
  // La grille est bien à DEUX colonnes, pas un simple retour à la ligne
  // (flex-wrap) : « Vidéosurveillance » (long nom) et « Électricité » (nom
  // court) sont sur la MÊME ligne (3e et 4e domaine), ET ont LA MÊME LARGEUR
  // — une grille impose deux colonnes égales, quelle que soit la longueur du
  // texte ; un simple flex-wrap aurait donné à chacun la largeur de son texte
  // (c'est exactement ce qui distingue la grille d'un empilement ordinaire).
  const bv = await zone.locator("button:text-is('📹 Vidéosurveillance')").evaluate((el) => el.getBoundingClientRect());
  const be = await zone.locator("button:text-is('⚡ Électricité')").evaluate((el) => el.getBoundingClientRect());
  test("★ « Vidéosurveillance » et « Électricité » sont sur la MÊME ligne (même y)",
    Math.abs(bv.y - be.y) < 2, JSON.stringify({ bv, be }));
  test("★★ les DEUX COLONNES ont la MÊME LARGEUR, malgré des noms de longueur différente (preuve de la grille)",
    Math.abs(bv.width - be.width) < 2, JSON.stringify({ bv, be }));
  // Ordinateur (1300 px, comme le reste du banc) : « ça reste comme
  // aujourd'hui » — la rangée tient sans défiler (pas de scrollWidth > clientWidth).
  await page.setViewportSize({ width: 1300, height: 1000 });
  await attendre(200);
  const pc = await rangee.evaluate((el) => ({ scrollWidth: el.scrollWidth, clientWidth: el.clientWidth }));
  test("★ sur ordinateur, la rangée ne défile pas (scrollWidth ≈ clientWidth, comme avant)",
    pc.scrollWidth <= pc.clientWidth + 2, JSON.stringify(pc));
  test("aucune erreur sur la rangée des métiers", erreurs.length === 0, erreurs.join(" | "));
}

// 🚪 09/12/2026 — Nombre de portes identiques (Garage) : joué avec un vrai stock.
console.log("\n🚪 Garage : le nombre de portes identiques");
{
  const g = (label) => page.locator("#r8 tbody tr", { has: page.locator(`td:first-child:text-is("${label}")`) }).first();
  const qte = async (label) => Number(await g(label).locator('input[type="number"]').first().inputValue());
  const champ = (txt) => page.locator(`#r8 label:has-text("${txt}") input`).first();
  await champ("Largeur à motoriser").fill("4");
  await champ("Hauteur (m)").fill("2");
  await champ("Poids du vantail").fill("300");
  await attendre(300);
  const un = { moteur: await qte("Moteur / motorisation"), crem: await qte("Crémaillère"), tel: await qte("Télécommande"), cel: await qte("Photocellules (cellules infrarouges)"), cli: await qte("Lampe clignotante"), dev: await qte("Déverrouillage manuel"), porte: propre(await g("Porte").innerText()) };
  test("une seule porte (d'office) : 1 moteur, 5 m de crémaillère, 2 télécommandes, 2 cellules, 1 lampe, 1 déverrouillage, 8 m²",
    un.moteur === 1 && un.crem === 5 && un.tel === 2 && un.cel === 2 && un.cli === 1 && un.dev === 1 && /8 m²/.test(un.porte), JSON.stringify(un));
  await page.locator("#r8 [data-nb-portes]").fill("2");
  await attendre(400);
  const deux = { moteur: await qte("Moteur / motorisation"), crem: await qte("Crémaillère"), tel: await qte("Télécommande"), cel: await qte("Photocellules (cellules infrarouges)"), cli: await qte("Lampe clignotante"), dev: await qte("Déverrouillage manuel"), porte: propre(await g("Porte").innerText()) };
  test("★ DEUX portes identiques : 2 moteurs, 10 m de crémaillère, cellules ×2, lampe ×2, déverrouillage ×2, 16 m² ; les télécommandes restent à 2 (tapées en tout)",
    deux.moteur === 2 && deux.crem === 10 && deux.tel === 2 && deux.cel === 4 && deux.cli === 2 && deux.dev === 2 && /16 m²/.test(deux.porte), JSON.stringify(deux));
  await page.locator("#r8 [data-nb-portes]").fill("4");
  await attendre(400);
  const quatre = { moteur: await qte("Moteur / motorisation"), crem: await qte("Crémaillère"), cel: await qte("Photocellules (cellules infrarouges)"), porte: propre(await g("Porte").innerText()) };
  test("★ QUATRE portes (pas seulement 2) : 4 moteurs, 20 m de crémaillère, 8 cellules, 32 m² ; l'aide dit « UNE porte »",
    quatre.moteur === 4 && quatre.crem === 20 && quatre.cel === 8 && /32 m²/.test(quatre.porte) && /4 portes identiques/.test(await page.locator("#r8 [data-aide-nb-portes]").innerText()), JSON.stringify(quatre));
  await page.locator("#r8 [data-nb-portes]").fill("1");
  await attendre(400);
  test("revenir à 1 porte rend les quantités d'une seule (moteur 1, crémaillère 5)", (await qte("Moteur / motorisation")) === 1 && (await qte("Crémaillère")) === 5 && (await page.locator("#r8 [data-aide-nb-portes]").count()) === 0);
}

await nav.close();
rmSync(dossier, { recursive: true, force: true });
console.log(`\n${ko === 0 ? "✅" : "❌"}  ${ok} vérification(s) passée(s), ${ko} en échec.`);
process.exit(ko === 0 ? 0 : 1);
