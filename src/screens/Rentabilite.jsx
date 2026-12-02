// ============================================================
// screens/Rentabilite.jsx — Rentabilité par produit : marge sur
// prix d'achat/vente, tri, totaux par boutique.
// ============================================================
import { useState } from "react";
import { fmt, today, inP, lignesAuChiffre, coutDesVentes, avertissementSansPrix } from "../lib/core";
import { Field, inputCls, btnDark, Badge, Stat, TableauDefilant, champRecherche } from "../components/ui";
import { domainesDefinis, stockActuel, periodes, filtreEspaceAffichage, afficheChiffresFormation, voitLesDeuxEspaces, boutiquesFormation, coutGarantie, boutiqueDuChantier } from "../lib/calculs";
import { exportCSV } from "../lib/export";
import { correspond } from "../lib/suggestions";
import { capitalParDomaine, SANS_DOMAINE, ENTETES_ARTICLES_STOCK, ENTETES_ARTICLES_DORMANTS, ENTETES_DOMAINES, lignesCsvArticles, lignesCsvDomaines } from "../lib/capitalStock";
import { genererCapitalStock } from "../pdf";
import { LOGO } from "../lib/constants";
import { ventesAuChiffre } from "../lib/depotChantier";

// ============ RENTABILITÉ PAR PRODUIT ============
export function Rentabilite({ db, profile }) {
  const [periode, setPeriode] = useState("mois");
  const P = periodes();
  const choix = P.find((p) => p[0].toLowerCase().includes(periode)) || P[0];
  const [, a, b] = choix;
  const [tri, setTri] = useState("marge");
  // 💰 02/12/2026 : filtres du capital en stock (boutique, domaine, recherche).
  const [filtreBq, setFiltreBq] = useState("");
  const [filtreDom, setFiltreDom] = useState("");
  const [rechCap, setRechCap] = useState("");

  // ⚠ Boutiques de formation (2.100.16) : exclues via la fonction centrale
  // ventesReelles() — même principe que le Tableau de bord, une vente
  // d'entraînement ne doit jamais fausser la rentabilité réelle.
  // ⚠ Même correctif que le Tableau de bord : cet écran excluait la
  // formation sans regarder qui le consulte — un compte de formation y
  // voyait donc les marges réelles de l'entreprise.
  // ⚠ Le sélecteur est désormais GLOBAL (voir setRegardeFormation dans
  // lib/calculs.js) : il vit en haut de l'application et commande TOUS les
  // écrans. Cet écran se contente de le consulter.
  const enFormation = afficheChiffresFormation(db, profile);
  const dansMonEspace = filtreEspaceAffichage(db, profile);
  // 🏗 Ce qui compte comme vente (Timo, 12/10/2026, « C b ») : jamais un dépôt
  // chantier ; les achats « 🏗 Chantier » (prix de la boutique ET prix
  // d'achat) et le reste d'un dépôt réceptionné, oui (lib/depotChantier.js).
  const chantiersEspace = (db.clients_installes || []).filter((c) => dansMonEspace({ boutique: boutiqueDuChantier(db, c) }));
  const ventesP = ventesAuChiffre((db.ventes || []).filter(dansMonEspace), chantiersEspace).filter((v) => inP(v.date, a, b));

  // Agrégation par NOM d'article (tous sites confondus)
  const parProduit = {};
  ventesP.forEach((v) => {
    // 🔄 lignesAuChiffre (lib/core.js, Timo 14/10/2026 : « même règle pour
    // Rentabilité ») : nettes des reprises ordinaires, et l'article rendu par un
    // échange compté EN MOINS le jour de l'échange — la même règle que le tableau de bord.
    lignesAuChiffre(v).forEach((l) => {
      // ⚠ Demande Timo : un article « hors boutique » (HB) n'entre ni dans le
      // CA ni dans les commissions — logiquement, il sort aussi de la
      // rentabilité par produit (ce n'est pas une vente de stock BMI).
      if (l.hors_boutique) return;
      // Le reste d'un dépôt réduit aux frais (le matériel a tout puisé) porte
      // une ligne vide : rien à ranger ici.
      if (!l.rendu && !(Number(l.qte || 0) > 0)) return;
      const p = db.produits.find((x) => x.id === l.produit_id)
        || (l.rendu ? db.produits.find((x) => x.boutique === v.boutique && x.nom === l.article) : null);
      const nom = p ? p.nom : (l.article || "?");
      const achat = p ? Number(p.prix_achat || 0) : 0;
      if (!parProduit[nom]) parProduit[nom] = { nom, categorie: p?.categorie || "—", qte: 0, ca: 0, cout: 0 };
      // Net des reprises client (Timo, 10/09/2026) : l'article repris n'a été ni vendu ni coûté.
      parProduit[nom].qte += l.qte;
      // ⚠ DÉFAUT TROUVÉ EN AUDIT (29/08/2026) : on additionnait ici
      // « qte × pu − remise_ligne », donc SANS la remise globale de la vente
      // ni le rabais du commercial. Le Tableau de bord, lui, les retire :
      // les deux écrans donnaient deux chiffres d'affaires différents pour la
      // même vente, et la marge affichée ici était plus belle que la vraie.
      // caLigneVenteBrut (lib/core.js) répartit ces réductions au prorata, de
      // sorte que la somme des lignes redonne exactement la vente.
      parProduit[nom].ca += l.ca;
      parProduit[nom].cout += l.qte * achat;
    });
  });

  // Les centimes de la répartition au prorata sont arrondis ICI, une seule
  // fois par produit — jamais ligne à ligne, sinon les arrondis s'accumulent.
  const lignes = Object.values(parProduit).map((x) => {
    const ca = Math.round(x.ca);
    return { ...x, ca, marge: ca - x.cout, tauxMarge: ca > 0 ? Math.round(((ca - x.cout) / ca) * 1000) / 10 : 0 };
  });
  lignes.sort((x, y) => tri === "marge" ? y.marge - x.marge : tri === "ca" ? y.ca - x.ca : tri === "qte" ? y.qte - x.qte : y.tauxMarge - x.tauxMarge);

  // ⚠ Un article sans prix d'achat passait ici à 100 % de marge, sans un mot
  // (07/10/2026) : il est listé, et l'écran le dit — la règle du tableau de bord.
  const { sansPrix, caSansPrix } = coutDesVentes(db.produits, ventesP);
  const caTotal = lignes.reduce((s, x) => s + x.ca, 0);
  const margeTotale = lignes.reduce((s, x) => s + x.marge, 0);
  const tauxGlobal = caTotal > 0 ? Math.round((margeTotale / caTotal) * 1000) / 10 : 0;

  // Articles jamais vendus sur la période, mais en stock : capital immobilisé
  // ⚠ Cloisonnement : ces deux mesures partaient de db.produits BRUT — le
  // stock des boutiques d'entraînement gonflait donc le « capital dormant »
  // et polluait la liste des invendus, alors même que le tableau des ventes
  // juste au-dessus excluait bien la formation.
  // Ce que les échanges sous garantie ont coûté sur la période (🔁 Retour,
  // écran Ventes) : les remplacements sortis du stock SANS être vendus,
  // valorisés au prix d'achat photographié au moment de l'échange. Un
  // modèle qui revient trop souvent se verra ici. (Demande Timo, 31/08/2026.)
  const coutSav = coutGarantie(db, a, b, dansMonEspace);

  // 💰 02/12/2026 (Timo : « valeur du stock pour chaque domaine et valeur du stock
  // dormant pour chaque domaine ») : le capital par domaine, lib/capitalStock.js.
  // DORMANT = en stock et NON VENDU sur la période choisie, boutique par
  // boutique (par identifiant d'article, plus par nom). Listes déjà filtrées par
  // l'espace regardé — jamais db.produits en entier.
  const produitsEspace = (db.produits || []).filter(dansMonEspace);
  const vendusIds = new Set();
  ventesP.forEach((v) => lignesAuChiffre(v).forEach((l) => {
    if (l.hors_boutique || l.rendu || !(Number(l.qte || 0) > 0)) return;
    const p = produitsEspace.find((x) => x.id === l.produit_id) || produitsEspace.find((x) => x.boutique === v.boutique && x.nom === l.article);
    if (p) vendusIds.add(p.id);
  }));
  const derniereVente = new Map();
  (db.ventes || []).filter(dansMonEspace).forEach((v) => (v.articles || []).forEach((l) => {
    const p = produitsEspace.find((x) => x.id === l.produit_id) || produitsEspace.find((x) => x.boutique === v.boutique && x.nom === l.article);
    if (p && String(v.date || "") > String(derniereVente.get(p.id) || "")) derniereVente.set(p.id, v.date);
  }));
  const cap = capitalParDomaine({ produits: produitsEspace, stockDe: (p) => stockActuel(db, p), vendus: vendusIds, derniereVente, domaines: domainesDefinis(db) });
  const capitalDormant = cap.total.dormant;
  const boutiquesCap = [...new Set(cap.enStock.map((a) => a.boutique))].sort((x, y) => String(x).localeCompare(String(y), "fr"));
  const gardeCap = (a) => (!filtreBq || a.boutique === filtreBq) && (!filtreDom || a.domaineCle === filtreDom)
    && (!rechCap.trim() || correspond(`${a.nom} ${a.categorie} ${a.domaine}`, rechCap));
  const listeStock = cap.enStock.filter(gardeCap);
  const listeDormants = cap.dormants.filter(gardeCap);
  const sommeValeur = (l) => l.reduce((t, a) => t + a.valeur, 0);
  const nomDomaineFiltre = filtreDom ? (filtreDom === SANS_DOMAINE ? "Sans domaine" : (domainesDefinis(db).find((d) => d.id === filtreDom)?.nom || filtreDom)) : "";
  const pdfListe = (lignes, dormant) => genererCapitalStock({ lignes, total: sommeValeur(lignes), titre: dormant ? "STOCK DORMANT" : "CAPITAL EN STOCK", avecDerniereVente: dormant },
    { periode: choix[0], boutique: filtreBq, domaine: nomDomaineFiltre, logo: LOGO, formation: enFormation, edite: today().split("-").reverse().join("/") });
  const suffixeFichier = [filtreBq, nomDomaineFiltre].filter(Boolean).join("_").replace(/\s+/g, "-");


  return (
    <div className="space-y-4">
      {enFormation && (
        <div className="rounded-xl border-2 border-amber-400 bg-amber-50 px-4 py-3">
          <div className="font-bold text-amber-900">🎓 Rentabilité de l'espace FORMATION</div>
          <div className="text-xs text-amber-800 mt-0.5">{voitLesDeuxEspaces(db, profile)
            ? "Vous regardez l'espace de formation : seules les boutiques d'entraînement sont prises en compte. Pour revenir aux vrais chiffres : ⚙ Paramètres → 👁 Je regarde."
            : "Votre compte travaille en formation : seules les boutiques d'entraînement sont prises en compte."}</div>
        </div>
      )}
      <div className="rounded-xl p-4 bg-white border border-slate-200">
        <div className="font-bold mb-1">📈 Rentabilité par produit</div>
        <div className="text-xs text-slate-500 mb-3">Marge = prix auquel l'article a été vendu (remises déduites, articles repris retirés) − son prix d'achat actuel, celui de sa fiche. Une vente à crédit compte dès qu'elle est faite.</div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Field label="Période">
            <select className={inputCls} value={periode} onChange={(e) => setPeriode(e.target.value)}>
              <option value="jour">Aujourd'hui</option>
              <option value="semaine">Cette semaine</option>
              <option value="mois">Ce mois</option>
              <option value="année">Cette année</option>
            </select>
          </Field>
          <Field label="Trier par">
            <select className={inputCls} value={tri} onChange={(e) => setTri(e.target.value)}>
              <option value="marge">Marge (F CFA)</option>
              <option value="taux">Taux de marge (%)</option>
              <option value="ca">Chiffre d'affaires</option>
              <option value="qte">Quantités vendues</option>
            </select>
          </Field>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
          <Stat label="Chiffre d'affaires" valeur={fmt(caTotal)} nature="entree" />
          <Stat label="Marge brute" valeur={fmt(margeTotale)} nature="regle" />
          <Stat label="Taux de marge global" valeur={`${tauxGlobal} %`} nature={tauxGlobal < 15 ? "du" : "regle"} />
          <Stat label="Capital dormant" valeur={fmt(capitalDormant)} nature="attente" />
          {coutSav > 0 && <Stat label="Coût des échanges garantie (SAV)" valeur={fmt(coutSav)} nature="sortie" />}
        </div>
        {sansPrix.length > 0 && (
          <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900" data-sans-prix-achat>
            ⚠ {avertissementSansPrix(sansPrix, caSansPrix)}
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <div className="px-4 py-3 font-bold text-slate-800 border-b border-slate-200 bg-slate-50 flex flex-wrap justify-between gap-2">
          <span>Produits vendus — {choix[0]}</span>
          <button className={btnDark} onClick={() => exportCSV(`rentabilite_${today()}`,
            ["Article", "Catégorie", "Quantité vendue", "Chiffre d'affaires", "Coût d'achat", "Marge", "Taux de marge (%)"],
            lignes.map((x) => [x.nom, x.categorie, x.qte, x.ca, x.cout, x.marge, x.tauxMarge]), choix[0])}>📄 Exporter</button>
        </div>
        {lignes.length === 0 ? (
          <div className="text-sm text-slate-400 text-center py-6">Aucune vente sur cette période.</div>
        ) : (
          <table className="w-full text-sm min-w-[720px]">
            <thead><tr className="text-xs text-slate-500 uppercase">{["Article", "Catégorie", "Vendus", "CA", "Coût", "Marge", "Taux"].map((h) => <th key={h} className="text-left px-3 py-2">{h}</th>)}</tr></thead>
            <tbody>
              {lignes.map((x) => (
                <tr key={x.nom} className="border-t border-slate-100 hover:bg-sky-50">
                  <td className="px-3 py-2 font-semibold">{x.nom}</td>
                  <td className="px-3 py-2 text-slate-500">{x.categorie}</td>
                  <td className="px-3 py-2 tabular-nums">{x.qte}</td>
                  <td className="px-3 py-2 tabular-nums">{fmt(x.ca)}</td>
                  <td className="px-3 py-2 tabular-nums text-slate-500">{fmt(x.cout)}</td>
                  <td className={`px-3 py-2 tabular-nums font-bold ${x.marge >= 0 ? "text-green-700" : "text-red-600"}`}>{fmt(x.marge)}</td>
                  <td className={`px-3 py-2 tabular-nums font-bold ${x.tauxMarge < 0 ? "text-red-600" : x.tauxMarge < 15 ? "text-orange-600" : "text-green-700"}`}>{x.tauxMarge} %</td>
                </tr>
              ))}
              <tr className="border-t-2 border-slate-300 bg-slate-50 font-bold">
                <td className="px-3 py-2" colSpan={3}>TOTAL</td>
                <td className="px-3 py-2 tabular-nums">{fmt(caTotal)}</td>
                <td className="px-3 py-2 tabular-nums">{fmt(caTotal - margeTotale)}</td>
                <td className="px-3 py-2 tabular-nums text-green-700">{fmt(margeTotale)}</td>
                <td className="px-3 py-2 tabular-nums">{tauxGlobal} %</td>
              </tr>
            </tbody>
          </table>
        )}
      </div>

      <div className="bg-white rounded-xl border border-orange-200 shadow-sm overflow-x-auto" data-capital-domaines>
        <div className="px-4 py-3 border-b border-orange-200 bg-orange-50 flex flex-wrap justify-between gap-2 items-center">
          <span className="font-bold text-orange-800">💰 Capital en stock par domaine — au prix d'achat · dormant = non vendu sur « {choix[0]} »</span>
          <button className={btnDark} onClick={() => exportCSV(`capital_par_domaine`, ENTETES_DOMAINES, lignesCsvDomaines(cap), choix[0])}>📄 Exporter</button>
        </div>
        <TableauDefilant>
        <table className="w-full text-sm min-w-[620px]">
          <thead><tr className="text-xs text-slate-500 uppercase">{["Domaine", "Valeur du stock", "Valeur dormante", "Part qui dort"].map((h, i) => <th key={h} className={`${i ? "text-right" : "text-left"} px-3 py-2`}>{h}</th>)}</tr></thead>
          <tbody>
            {cap.domaines.map((l) => (
              <tr key={l.cle} data-domaine-capital={l.cle} onClick={() => setFiltreDom(filtreDom === l.cle ? "" : l.cle)}
                className={`border-t border-slate-100 cursor-pointer ${filtreDom === l.cle ? "bg-sky-100" : "hover:bg-sky-50"}`}>
                <td className="px-3 py-2 font-semibold">{l.icone} {l.nom} <span className="text-xs font-normal text-slate-500">({l.nbArticles} article{l.nbArticles > 1 ? "s" : ""})</span></td>
                <td className="px-3 py-2 tabular-nums text-right">{fmt(l.capital)}</td>
                <td className="px-3 py-2 tabular-nums text-right font-bold text-orange-600">{fmt(l.dormant)}</td>
                <td className="px-3 py-2 tabular-nums text-right">{l.part} %</td>
              </tr>
            ))}
            <tr className="border-t-2 border-slate-300 bg-slate-50 font-bold" data-capital-total>
              <td className="px-3 py-2">TOTAL</td>
              <td className="px-3 py-2 tabular-nums text-right">{fmt(cap.total.capital)}</td>
              <td className="px-3 py-2 tabular-nums text-right text-orange-600">{fmt(cap.total.dormant)}</td>
              <td className="px-3 py-2 tabular-nums text-right">{cap.total.part} %</td>
            </tr>
          </tbody>
        </table>
        </TableauDefilant>
        <div className="px-4 py-2 text-xs text-slate-500 border-t border-slate-100">Un clic sur un domaine filtre les deux listes ci-dessous ; un second clic enlève le filtre.</div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-3 flex flex-wrap gap-3 items-end" data-filtres-capital>
        <Field label="Boutique">
          <select className={inputCls} value={filtreBq} onChange={(e) => setFiltreBq(e.target.value)}>
            <option value="">Toutes</option>
            {boutiquesCap.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </Field>
        <Field label="Domaine">
          <select className={inputCls} value={filtreDom} onChange={(e) => setFiltreDom(e.target.value)}>
            <option value="">Tous</option>
            {cap.domaines.map((l) => <option key={l.cle} value={l.cle}>{l.nom}</option>)}
          </select>
        </Field>
        <input className={champRecherche} placeholder="Chercher un article…" value={rechCap} onChange={(e) => setRechCap(e.target.value)} />
      </div>

      {[
        { cle: "stock", titre: "📦 Tous les articles en stock", liste: listeStock, dormant: false, couleur: "slate" },
        { cle: "dormants", titre: "😴 Articles dormants — non vendus sur la période", liste: listeDormants, dormant: true, couleur: "orange" },
      ].map((b) => (
        <div key={b.cle} data-liste-capital={b.cle} className={`bg-white rounded-xl border shadow-sm overflow-x-auto ${b.dormant ? "border-orange-200" : "border-slate-200"}`}>
          <div className={`px-4 py-3 font-bold border-b flex flex-wrap justify-between gap-2 items-center ${b.dormant ? "text-orange-800 border-orange-200 bg-orange-50" : "text-slate-800 border-slate-200 bg-slate-50"}`}>
            <span>{b.titre} — {b.liste.length} article{b.liste.length > 1 ? "s" : ""} · {fmt(sommeValeur(b.liste))}</span>
            <span className="flex gap-2">
              <button className={btnDark} data-export-capital-csv={b.cle} onClick={() => exportCSV(b.dormant ? "stock_dormant" : "stock", b.dormant ? ENTETES_ARTICLES_DORMANTS : ENTETES_ARTICLES_STOCK, lignesCsvArticles(b.liste, b.dormant), suffixeFichier)}>📄 Exporter (Excel)</button>
              <button className={btnDark} data-export-capital-pdf={b.cle} onClick={() => pdfListe(b.liste, b.dormant)}>🖨 PDF</button>
            </span>
          </div>
          {b.liste.length === 0 ? (
            <div className="text-sm text-slate-400 text-center py-6">Aucun article.</div>
          ) : (
            <TableauDefilant>
            <table className="w-full text-sm min-w-[760px]">
              <thead><tr className="text-xs text-slate-500 uppercase">{(b.dormant ? ENTETES_ARTICLES_DORMANTS : ENTETES_ARTICLES_STOCK).map((h, i) => <th key={h} className={`${i >= 4 && h !== "Dernière vente" ? "text-right" : "text-left"} px-3 py-2`}>{h}</th>)}</tr></thead>
              <tbody>
                {b.liste.map((a) => (
                  <tr key={a.id} className="border-t border-slate-100">
                    <td className="px-3 py-2 font-semibold">{a.nom}</td>
                    <td className="px-3 py-2 text-slate-600">{a.domaine}</td>
                    <td className="px-3 py-2 text-slate-500">{a.categorie || "—"}</td>
                    <td className="px-3 py-2"><Badge boutique={a.boutique} /></td>
                    <td className="px-3 py-2 tabular-nums text-right">{a.stock}</td>
                    <td className="px-3 py-2 tabular-nums text-right">{fmt(a.prixAchat)}</td>
                    <td className={`px-3 py-2 tabular-nums text-right font-bold ${b.dormant ? "text-orange-600" : ""}`}>{fmt(a.valeur)}</td>
                    {b.dormant && <td className="px-3 py-2 text-slate-500 whitespace-nowrap">{a.derniereVente ? a.derniereVente.slice(0, 10).split("-").reverse().join("/") : "jamais vendu"}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
            </TableauDefilant>
          )}
        </div>
      ))}
    </div>
  );
}
