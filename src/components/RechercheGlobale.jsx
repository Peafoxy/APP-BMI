// ============================================================
// components/RechercheGlobale.jsx — Recherche transversale (ventes,
// produits, devis, clients, prospects) avec la même visibilité que
// les écrans respectifs. Aiguillage rapide, pas un rapport complet.
// ============================================================
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { libelleTypeDevis } from "../screens/TousLesDevis";
import { Ventes } from "../screens/Ventes";
import { Clients } from "../screens/Clients";
import { totalVente, numeroRecu, numeroRecuDette, fmt, col } from "../lib/core";
import { Badge } from "../components/ui";
import { normNom, espaceDuCompte, boutiquesVisibles, stockActuel, dettesClassiques } from "../lib/calculs";
import { correspond } from "../lib/suggestions";
import { numeroDuDevis } from "../lib/factureDevis";

// ============ RECHERCHE GLOBALE ============
// Cherche en même temps dans les ventes, produits, devis, clients et
// prospects — chacun dans la même visibilité que son propre écran (un
// vendeur ne voit que sa boutique, un commercial que ses propres prospects
// et devis, etc.). Limité à quelques résultats par catégorie : c'est un
// aiguillage rapide, pas un rapport complet.
export function rechercherGlobalement(db, profile, texte) {
  const q = normNom(texte);
  if (q.length < 2) return null;
  const isAdmin = profile.role === "admin";
  const voitToutDevis = isAdmin || profile.role === "resp_commercial";
  const voitToutProspects = isAdmin || profile.chef_equipe || profile.role === "resp_commercial";
  const maBoutique = profile.boutique;

  // ⚠ Cloisonnement formation / réel. Le filtre par boutique ci-dessous
  // s'écrit `!maBoutique || …` : il ne s'applique donc PAS aux comptes sans
  // boutique rattachée (admin, commercial, technicien, responsable
  // commercial, comptable), qui voyaient ainsi les deux espaces d'un coup —
  // dans les deux sens. Clients, devis et prospects, eux, n'étaient pas
  // filtrés du tout. `espace` vaut undefined pour l'admin principal.
  const espace = espaceDuCompte(db, profile);
  const boutiquesEspace = new Set(boutiquesVisibles(db, profile, db.boutiques || []).map((b) => b.nom));
  const bonneBoutique = (nom) => (maBoutique ? nom === maBoutique : boutiquesEspace.has(nom));
  const bonEspace = (x) => espace === undefined || !!x.formation === espace;

  const clients = db.users
    .filter((u) => u.role === "client" && u.actif !== false && bonEspace(u))
    .filter((u) => correspond(`${u.nom_base || u.nom} ${u.tel || ""}`, q))
    .slice(0, 6);

  const ventesTous = (db.ventes || [])
    .filter((v) => bonneBoutique(v.boutique))
    .filter((v) => correspond(`${numeroRecu(v)} ${v.client || ""} ${v.tel || ""}`, q))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const ventes = ventesTous.slice(0, 6);

  // Même règle de recherche que les champs à suggestions (lib/suggestions) :
  // accents et majuscules ignorés, chaque mot tapé dans n'importe quel ordre.
  // 🏪 Rangés PAR BOUTIQUE (16/10/2026, capture Timo : « ranger par boutique
  // que de mélanger tantôt DEMAKPOE, tantôt APESSITO » → « a, 6 par
  // boutique ») : la boutique de la personne d'abord, puis les autres par
  // ordre alphabétique ; dans une boutique, par nom (les nombres lus comme des
  // nombres : 650VA avant 1200VA) ; 6 articles au plus PAR boutique.
  const produitsParBoutique = grouperProduitsParBoutique(
    (db.produits || [])
      .filter((p) => bonneBoutique(p.boutique))
      .filter((p) => correspond(`${p.nom} ${p.code || ""}`, q)),
    maBoutique,
  );
  const produits = produitsParBoutique.flatMap((g) => g.items);
  // 📍 Le stock des AUTRES boutiques, pour qui a une boutique (Timo, 30/10/2026 :
  // « comment un gérant saura qu'il y a du stock à APESSITO pour faire une
  // demande ? » → « a ») : des QUANTITÉS seulement, jamais un prix ni une
  // vente, et seulement dans l'espace regardé (boutiquesEspace). Rangé À PART,
  // APRÈS sa boutique (31/10/2026 : « faire afficher sa boutique d'abord,
  // ensuite le stock d'ailleurs ») — jamais mêlé à ses propres lignes.
  const autresBoutiques = maBoutique
    ? stockAilleurs(db, (db.produits || []).filter((p) => correspond(`${p.nom} ${p.code || ""}`, q)), maBoutique,
        (db.boutiques || []).filter((b) => boutiquesEspace.has(b.nom) && !b.terrain && b.nom !== maBoutique).map((b) => b.nom))
    : [];

  const devis = db.users
    .filter((u) => u.role === "client")
    .flatMap((u) => (u.devis || []).map((d) => ({ ...d, client: u })))
    .filter(bonEspace)
    .filter((d) => voitToutDevis || d.par_id === profile.id)
    .filter((d) => correspond(`${d.client?.nom_base || d.client?.nom || ""} ${libelleTypeDevis(d)} ${numeroDuDevis(d)} ${d.contrat_numero || ""}`, q))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .slice(0, 6);

  // Proformas : mêmes yeux que la liste « Proformas émis » de l'onglet Ventes
  const voitProformas = ["vendeur", "gerant", "resp_commercial", "admin"].includes(profile.role);
  const proformasTous = !voitProformas ? [] : (db.proformas || [])
    .filter((pf) => bonneBoutique(pf.boutique))
    .filter((pf) => correspond(`${pf.numero || ""} ${pf.client || ""} ${pf.tel || ""}`, q))
    .sort((a, b) => String(b.ts || b.date).localeCompare(String(a.ts || a.date)));
  const proformas = proformasTous.slice(0, 6);
  // 📋 Dettes (05/12/2026) : mêmes yeux que 📋 Dettes (la boutique, le mur), hors corbeille.
  const dettesTous = dettesClassiques(db)
    .filter((d) => !d.supprime_le && bonneBoutique(d.boutique))
    .filter((d) => correspond(`${numeroRecuDette(d)} ${d.client || ""} ${d.tel || ""}`, q))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const dettes = dettesTous.slice(0, 6);

  // 01/12/2026 : les boutiques qui ont un résultat (produit, vente ou proforma) — ma boutique d'abord, puis l'alphabet.
  const boutiquesTrouvees = [...new Set([...produitsParBoutique.map((g) => g.boutique), ...ventesTous.map((v) => v.boutique), ...proformasTous.map((x) => x.boutique), ...dettesTous.map((x) => x.boutique)].filter(Boolean))]
    .sort((a, b) => (a === maBoutique) !== (b === maBoutique) ? (a === maBoutique ? -1 : 1) : comparerFr(a, b));

  const prospects = (db.prospects || [])
    .filter(bonEspace)
    .filter((p) => voitToutProspects || p.commercial === profile.nom)
    .filter((p) => correspond(`${p.nom} ${p.tel || ""}`, q))
    .slice(0, 6);

  const total = clients.length + ventes.length + produits.length + autresBoutiques.reduce((n, g) => n + g.items.length, 0) + devis.length + prospects.length + proformas.length + dettes.length;
  return { clients, ventes, ventesTous, proformasTous, dettesTous, dettes, boutiquesTrouvees, produits, produitsParBoutique, autresBoutiques, devis, prospects, proformas, total };
}

// Les articles trouvés (`trouves`, déjà cherchés) dans les boutiques `autres`,
// rangés PAR BOUTIQUE (ordre alphabétique) : [{ boutique, items: [{ nom, stock, chezMoi }] }].
// `chezMoi` dit si ma boutique a aussi cet article ; ceux que je n'ai pas viennent
// en tête de leur boutique. PRODUITS_PAR_BOUTIQUE au plus chacune. Rien d'autre
// que le nom et la quantité : ni prix de vente, ni prix d'achat.
export function stockAilleurs(db, trouves, maBoutique, autres) {
  const autresSet = new Set(autres || []);
  const chezMoi = new Set((trouves || []).filter((p) => p.boutique === maBoutique).map((p) => normNom(p.nom)));
  const groupes = new Map();
  (trouves || []).forEach((p) => {
    if (!autresSet.has(p.boutique)) return;
    if (!groupes.has(p.boutique)) groupes.set(p.boutique, []);
    groupes.get(p.boutique).push({ nom: p.nom, stock: stockActuel(db, p), chezMoi: chezMoi.has(normNom(p.nom)) });
  });
  return [...groupes.entries()]
    .sort(([a], [b]) => comparerFr(a, b))
    .map(([boutique, items]) => ({ boutique, items: [...items]
      .sort((x, y) => (x.chezMoi !== y.chezMoi ? (x.chezMoi ? 1 : -1) : comparerFr(x.nom, y.nom)))
      .slice(0, PRODUITS_PAR_BOUTIQUE) }));
}

export const PRODUITS_PAR_BOUTIQUE = 6;
const comparerFr = (a, b) => String(a || "").localeCompare(String(b || ""), "fr", { numeric: true, sensitivity: "base" });

// [{ boutique, items }] — la boutique de la personne en tête, puis l'ordre
// alphabétique ; les articles par nom ; PRODUITS_PAR_BOUTIQUE au plus chacune.
export function grouperProduitsParBoutique(produits, maBoutique = "") {
  const groupes = new Map();
  (produits || []).forEach((p) => {
    const b = p.boutique || "";
    if (!groupes.has(b)) groupes.set(b, []);
    groupes.get(b).push(p);
  });
  return [...groupes.entries()]
    .sort(([a], [b]) => (a === maBoutique) !== (b === maBoutique) ? (a === maBoutique ? -1 : 1) : comparerFr(a, b))
    .map(([boutique, items]) => { const tous = [...items].sort((x, y) => comparerFr(x.nom, y.nom)); return { boutique, items: tous.slice(0, PRODUITS_PAR_BOUTIQUE), tous, total: tous.length }; });
}

// Les résultats eux-mêmes : écrits UNE fois, lus par la fenêtre de la loupe ET par la barre de l'en-tête.
function ResultatsRecherche({ db, texte, resultats, onNaviguer }) {
  // 01/12/2026 : un clic sur le bouton d'une boutique montre TOUS ses articles ; un second revient à la vue d'ensemble.
  const [boutiqueChoisie, setBoutiqueChoisie] = useState("");
  const Categorie = ({ titre, tab, items, rendu, vers }) => items.length === 0 ? null : (
    <div className="mb-3">
      <div className="text-xs font-bold text-slate-500 uppercase px-1 mb-1">{titre}</div>
      <div className="space-y-1">
        {items.map((item, i) => (
          <button key={i} data-resultat={tab} onClick={() => onNaviguer(tab, vers ? vers(item) : undefined)} className="w-full text-left px-3 py-2 rounded-lg hover:bg-sky-50 border border-slate-100 flex items-center justify-between gap-2">
            {rendu(item)}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <>
      {texte.trim().length < 2 ? (
        <div className="text-sm text-slate-400 text-center py-8">Tapez au moins 2 lettres pour lancer la recherche.</div>
      ) : resultats.total === 0 ? (
        <div className="text-sm text-slate-400 text-center py-8">Aucun résultat pour « {texte} ».</div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2 mb-3" data-boutiques-recherche>
            {resultats.boutiquesTrouvees.map((b) => (
              <button key={b} type="button" data-choix-boutique={b} onClick={() => setBoutiqueChoisie(boutiqueChoisie === b ? "" : b)}
                className={`rounded-full ${boutiqueChoisie === b ? "ring-2 ring-slate-700" : ""}`}>
                <Badge boutique={b} />
              </button>
            ))}
          </div>
          {!boutiqueChoisie && <Categorie titre="👤 Clients" tab="clients" items={resultats.clients} vers={(u) => ({ recherche: u.nom_base || u.nom })} rendu={(u) => (
            <>
              <span className="font-semibold text-sm">{u.nom_base || u.nom}</span>
              <span className="text-xs text-slate-400">{u.tel || ""}</span>
            </>
          )} />}
          <Categorie titre="🧾 Ventes" tab="ventes" vers={(v) => ({ boutique: v.boutique, vente: v.id, recherche: numeroRecu(v) })} items={boutiqueChoisie ? resultats.ventesTous.filter((v) => v.boutique === boutiqueChoisie) : resultats.ventes} rendu={(v) => (
            <>
              <span className="text-sm"><span className="font-mono text-xs text-slate-500">{numeroRecu(v)}</span> — <span className="font-semibold">{v.client || "Client"}</span></span>
              <span className="text-xs font-bold text-sky-800 whitespace-nowrap">{fmt(totalVente(v))}</span>
            </>
          )} />
          <Categorie titre="📄 Proformas" tab="ventes" vers={(pf) => ({ boutique: pf.boutique, proforma: pf.id, recherche: pf.numero })} items={boutiqueChoisie ? resultats.proformasTous.filter((x) => x.boutique === boutiqueChoisie) : resultats.proformas} rendu={(pf) => (
            <>
              <span className="text-sm"><span className="font-mono text-xs text-slate-500">{pf.numero}</span> — <span className="font-semibold">{pf.client || "Client"}</span></span>
              <span className="text-xs font-bold text-sky-800 whitespace-nowrap">{fmt(pf.total)}</span>
            </>
          )} />
          <Categorie titre="📋 Dettes" tab="dettes" vers={(d) => ({ boutique: d.boutique, ouvrir: d.id })} items={boutiqueChoisie ? resultats.dettesTous.filter((d) => d.boutique === boutiqueChoisie) : resultats.dettes} rendu={(d) => (
            <>
              <span className="text-sm"><span className="font-mono text-xs text-slate-500">{numeroRecuDette(d)}</span> — <span className="font-semibold">{d.client || "Client"}</span></span>
              <span className="text-xs font-bold text-amber-800 whitespace-nowrap">reste {fmt(Math.max(0, Number(d.montant || 0) - Number(d.paye || 0)))}</span>
            </>
          )} />
          {resultats.produits.length > 0 && (
            <div className="mb-3" data-produits-par-boutique>
              <div className="text-xs font-bold text-slate-500 uppercase px-1 mb-1">📦 Produits</div>
              {resultats.produitsParBoutique.filter((g) => !boutiqueChoisie || g.boutique === boutiqueChoisie).map((g) => (
                <div key={g.boutique} className="mb-2" data-groupe-boutique={g.boutique}>
                  <div className="px-1 mb-1"><Badge boutique={g.boutique} /></div>
                  <div className="space-y-1">
                    {(boutiqueChoisie ? g.tous : g.items).map((p, i) => (
                      <button key={p.id || i} data-resultat="stocks" onClick={() => onNaviguer("stocks", { boutique: p.boutique, ouvrir: p.id, recherche: p.nom })} className="w-full text-left px-3 py-2 rounded-lg hover:bg-sky-50 border border-slate-100 flex items-center justify-between gap-2">
                        {/* Le prix et le stock accompagnent l'article (Timo, 08/09/2026 :
                            « le prix n'est pas accompagné »). */}
                        <span className="text-sm"><span className="font-semibold">{p.nom}</span> <span className="text-xs text-slate-500 whitespace-nowrap">— {stockActuel(db, p)} en stock</span></span>
                        <span className="text-xs font-bold text-sky-800 whitespace-nowrap">{fmt(p.prix_vente)}</span>
                      </button>
                    ))}
                    {!boutiqueChoisie && g.total > g.items.length && (
                      <button type="button" data-autres-articles onClick={() => setBoutiqueChoisie(g.boutique)} className="w-full text-center px-3 py-2 rounded-lg border border-dashed border-sky-400 text-xs text-sky-700">+ {g.total - g.items.length} autres… (toucher pour tout voir)</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          {!boutiqueChoisie && resultats.autresBoutiques.length > 0 && (
            <div className="mb-3" data-stock-autres-boutiques>
              <div className="text-xs font-bold text-slate-500 uppercase px-1 mb-1">📍 Stock des autres boutiques</div>
              {resultats.autresBoutiques.map((g) => (
                <div key={g.boutique} className="mb-2" data-autre-boutique={g.boutique}>
                  <div className="px-1 mb-1"><Badge boutique={g.boutique} /></div>
                  <div className="space-y-1">
                    {g.items.map((a, i) => (
                      <button key={i} data-resultat="stocks" onClick={() => onNaviguer("stocks", { boutique: g.boutique, recherche: a.nom })} className="w-full text-left px-3 py-2 rounded-lg hover:bg-sky-50 border border-slate-100 flex items-center justify-between gap-2" data-stock-ailleurs>
                        <span className="text-sm"><span className="font-semibold">{a.nom}</span> <span className="text-xs text-slate-500 whitespace-nowrap">— {a.stock} en stock</span></span>
                        {!a.chezMoi && <span className="text-xs text-amber-700 whitespace-nowrap" data-pas-chez-moi>pas chez vous</span>}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              <div className="text-xs text-slate-400 px-1 mt-1">Pour en obtenir : 📦 Stocks → ⇄ → « 📨 Demander à une autre boutique », ou depuis une vente.</div>
            </div>
          )}
          <Categorie titre="📋 Devis" tab="tous_devis" vers={(d) => ({ ouvrir: d.id, recherche: d.client?.nom_base || d.client?.nom || "" })} items={boutiqueChoisie ? [] : resultats.devis} rendu={(d) => (
            <>
              <span className="text-sm"><span className="font-semibold">{d.client?.nom_base || d.client?.nom}</span> — {libelleTypeDevis(d)} <span className="text-xs text-slate-500">· N° {numeroDuDevis(d)}</span></span>
              <span className="text-xs font-bold text-sky-800 whitespace-nowrap">{fmt(d.total)}</span>
            </>
          )} />
          <Categorie titre="🧲 Prospects" tab="prospects" vers={(p) => ({ ouvrir: p.id, recherche: p.nom })} items={boutiqueChoisie ? [] : resultats.prospects} rendu={(p) => (
            <>
              <span className="font-semibold text-sm">{p.nom}</span>
              <span className="text-xs text-slate-400">{p.tel || ""}</span>
            </>
          )} />
        </>
      )}
    </>
  );
}

// Modale de recherche globale : ouverte depuis la loupe toujours visible en
// haut de l'application. Cherche en direct dans plusieurs catégories à la
// fois, et amène à l'onglet correspondant d'un clic.
// `texteInitial` : pour le banc seul (l'écran RENDU avec une recherche tapée).
export function RechercheGlobale({ db, profile, onFermer, onNaviguer, texteInitial = "" }) {
  const [texte, setTexte] = useState(texteInitial);
  const resultats = rechercherGlobalement(db, profile, texte);

  return (
    <div className="fixed inset-0 z-[60] bg-black/50 flex items-start justify-center p-4 pt-16 sm:pt-24" onClick={onFermer}>
      <div className="bg-white rounded-xl shadow-xl w-full max-w-xl max-h-[75vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="p-3 border-b border-slate-200 flex items-center gap-2">
          <span className="text-slate-400">🔍</span>
          <input
            autoFocus
            className="flex-1 outline-none text-sm py-1"
            placeholder="Chercher un client, une vente, un produit, un devis, un prospect…"
            value={texte}
            onChange={(e) => setTexte(e.target.value)}
          />
          <button onClick={onFermer} className="px-2 py-1 rounded-lg text-slate-400 hover:bg-slate-100 text-sm">✕</button>
        </div>
        <div className="overflow-y-auto p-3">
          <ResultatsRecherche db={db} texte={texte} resultats={resultats} onNaviguer={onNaviguer} />
        </div>
      </div>
    </div>
  );
}

// 🔍 Timo (21/11/2026) : « une vraie barre de recherche : on tape directement dans la barre ».
// Une VRAIE case de saisie dans l'en-tête (ordinateur) ; les résultats tombent juste dessous
// (même contenu que la fenêtre de la loupe : ResultatsRecherche). Un clic ailleurs, Échap ou le
// choix d'un résultat referme la liste. `texteInitial` / `ouverteInitiale` : pour le banc seul.
export function BarreRecherche({ db, profile, onNaviguer, texteInitial = "", ouverteInitiale = false }) {
  const [texte, setTexte] = useState(texteInitial);
  const [ouverte, setOuverte] = useState(ouverteInitiale);
  const [pos, setPos] = useState(null);
  const racine = useRef(null);
  const panneau = useRef(null);
  const resultats = rechercherGlobalement(db, profile, texte);
  const placer = () => {
    const r = racine.current?.getBoundingClientRect();
    if (r) setPos({ top: r.bottom + 6, left: Math.max(8, Math.min(r.left, window.innerWidth - 8 - Math.min(576, window.innerWidth - 16))) });
  };
  useEffect(() => {
    if (!ouverte) return undefined;
    const dehors = (e) => { if (racine.current && !racine.current.contains(e.target) && !(panneau.current && panneau.current.contains(e.target))) setOuverte(false); };
    document.addEventListener("mousedown", dehors);
    window.addEventListener("resize", placer);
    return () => { document.removeEventListener("mousedown", dehors); window.removeEventListener("resize", placer); };
  }, [ouverte]);
  const aller = (t, c) => { setOuverte(false); setTexte(""); onNaviguer(t, c); };
  // 🌗 Timo (21/11/2026) : la liste suit le mode clair / sombre et se lit à travers un fond flouté.
  // L'en-tête garde ses couleurs (`data-garder-clair`) : la liste est donc posée HORS de lui (portail),
  // sinon elle resterait claire la nuit. Sans navigateur (le banc), elle reste sous la barre.
  const liste = ouverte && texte.trim().length >= 2 && (
    <div ref={panneau} data-barre-recherche-resultats className="fixed z-[60] rounded-2xl border border-white/30 bg-white/70 text-slate-800 shadow-2xl backdrop-blur-xl max-h-[70vh] overflow-y-auto p-4"
         style={{ top: (pos || { top: 0 }).top, left: (pos || { left: 0 }).left, width: Math.min(576, (typeof window !== "undefined" ? window.innerWidth : 600) - 16) }}>
      <ResultatsRecherche db={db} texte={texte} resultats={resultats} onNaviguer={aller} />
    </div>
  );
  return (
    <div ref={racine} data-barre-recherche className="relative w-80 shrink-0">
      <div className="flex items-center gap-2 rounded-full bg-white/10 border border-white/25 px-4 py-1.5 focus-within:border-sky-300 focus-within:bg-white/15">
        <span aria-hidden="true" className="text-slate-400">🔍</span>
        <input
          type="text"
          data-barre-recherche-champ
          aria-label="Rechercher"
          className="flex-1 min-w-0 bg-transparent outline-none text-sm text-white placeholder:text-slate-400"
          placeholder="Rechercher un client, un article, un devis…"
          value={texte}
          onFocus={() => { placer(); setOuverte(true); }}
          onChange={(e) => { setTexte(e.target.value); placer(); setOuverte(true); }}
          onKeyDown={(e) => { if (e.key === "Escape") { setOuverte(false); setTexte(""); e.currentTarget.blur(); } }}
        />
        {texte && <button type="button" aria-label="Effacer la recherche" onClick={() => { setTexte(""); setOuverte(false); }} className="text-slate-400 hover:text-white text-xs">✕</button>}
      </div>
      {typeof document !== "undefined" && liste ? createPortal(liste, document.body) : liste}
    </div>
  );
}
