// ============================================================
// components/DepotsChantier.jsx — 🏗 la pastille DÉPÔT CHANTIER du tableau
// de bord (Timo, 12/10/2026 : « l'encaissement d'un devis d'installation est
// il une vente ? Si oui pourquoi dans l'onglet chantier il n'y a rien ? » →
// « dépôt chantier… les ventes viendront puiser dans ce dépôt »).
// Ce que chaque client a déposé, ce que les achats « 🏗 Chantier » en ont
// puisé (devenu vente dans la boutique qui a remis le matériel), ce qui est
// devenu vente à la réception, et ce qui dort encore dans la caisse. Rien
// n'est calculé ici : tout vient de `etatsDesDepots` (lib/depotChantier.js).
// 19/12/2026 (Timo, « les lignes de dépôt ne se dessinent pas comme les lignes de
// vente… verser chaque ligne… combien utilisé pour le matériel, combien il reste ») :
// LA charte des listes (ListeCarnet) — un clic déplie, les gestes en mots, une carte
// par dépôt sur téléphone — et un 💸 Verser PAR DÉPÔT, au montant libre, plafonné
// au reste en dépôt (verserOrigine.js, ORIGINE_DEPOT). Rien de calculé ici non plus.
// ============================================================
import { useState } from "react";
import { fmt, dFR } from "../lib/core";
import { Stat, BoutonGeste, uAlert, uPrompt } from "./ui";
import { ListeCarnet, GestesLigne, GestesDetail, useTelephone } from "./ListeCarnet";
import { ROLES_VERSEMENT, ORIGINE_DEPOT, SOURCE_ESPECES, cleReglement, verseDuDepot, versementsDuDepot, etatVersementOrigine } from "../lib/versements";
import { achatsActifs, totalAchat } from "../lib/depotChantier";
import { caisseDeVente } from "../lib/constants";
import { imprimerRecuDeVente } from "../lib/impression";
import { verserDepuisOrigine } from "./verserOrigine";
import { renvoyerRecuDepot } from "./recuDepotWhatsapp";

export function DepotsChantier({ depots, db, save, profile, onVoirDevis = null, telephoneInitial = false, ouvertInitial = null }) {
  const liste = Array.isArray(depots) ? depots : [];
  const [ouvert, setOuvert] = useState(ouvertInitial);
  const telephone = useTelephone(telephoneInitial);
  const enCours = liste.filter((d) => !d.receptionne_le);
  const somme = (l, k) => l.reduce((s, x) => s + Number(x[k] || 0), 0);
  const peutVerser = !!profile && ROLES_VERSEMENT.includes(profile.role);
  // Ce que chaque dépôt a sous la main : sa vente, son chantier, sa dette.
  const lectures = (d) => {
    const vente = (db?.ventes || []).find((v) => v.id === d.id) || null;
    const chantier = (db?.clients_installes || []).find((c) => c.id === d.chantier_id) || null;
    const dette = (db?.dettes || []).find((x) => x.vente_id === d.id) || null;
    const cles = dette ? (dette.paiements || []).map((p, i) => cleReglement(dette, p, i)) : [];
    const verse = verseDuDepot(db, { vente_id: d.id, cles });
    const versible = d.receptionne_le ? 0 : Math.max(0, Math.round(d.enDepot - verse));
    return { vente, chantier, dette, cles, verse, versible, achats: chantier ? achatsActifs(chantier) : [] };
  };
  const verser = async (d) => {
    const l = lectures(d);
    if (!l.vente || !(l.versible > 0)) { uAlert("Il ne reste rien à verser sur ce dépôt."); return; }
    const saisie = await uPrompt(`Combien verser du dépôt de ${d.client || "ce client"} ? (au plus ${fmt(l.versible)} : le reste en dépôt)`, String(l.versible));
    if (saisie === null) return;
    const montant = Math.round(Number(String(saisie).replace(/[\s\u202f\u00a0]/g, "").replace(",", ".")));
    if (!(montant > 0)) { uAlert("Indiquez un montant."); return; }
    await verserDepuisOrigine({
      db, save, profile, boutique: caisseDeVente(l.vente), montant, source: SOURCE_ESPECES,
      origine: { type: ORIGINE_DEPOT, vente_id: d.id, numero: d.numero || "", client: d.client || "", plafond: d.enDepot, cles: l.cles },
      quand: null,
    });
  };
  const reimprimer = (d) => {
    const l = lectures(d);
    if (!l.vente) return;
    try { imprimerRecuDeVente(db, l.vente, (db.boutiques || []).find((b) => b.nom === l.vente.boutique) || {}, db.produits || []); } catch (e) { console.error("[depot] reçu :", e); }
  };
  // 📋 Le devis de ce dépôt : retrouvé par le chantier (`devis_id`), jamais en parcourant toutes les fiches clients.
  const devisDe = (d) => {
    const l = lectures(d);
    const id = l.chantier?.devis_id || l.vente?.origine_devis?.devis_id || l.vente?.devis_id || null;
    if (!id) return null;
    const client = (db?.users || []).find((u) => (u.devis || []).some((x) => x.id === id));
    return { id, nom: client?.nom_complet || client?.nom || d.client || "" };
  };
  const gestes = (d) => {
    const l = lectures(d);
    const dv = typeof onVoirDevis === "function" ? devisDe(d) : null;
    return {
      verser: peutVerser && l.versible > 0 ? <BoutonGeste icone="💸" nom="Verser" teinte="bleu" titre={`Verser une partie du reste en dépôt (au plus ${fmt(l.versible)})`} onClick={() => verser(d)} /> : null,
      recu: <BoutonGeste icone="🧾" nom="Reçu de dépôt (réimprimer)" onClick={() => reimprimer(d)} />,
      whatsapp: l.vente ? <BoutonGeste envoi icone="📲" nom="Renvoyer par WhatsApp (avec le PDF)" teinte="vert" titre="Renvoyer le reçu de dépôt au client, du numéro BMI" onClick={() => renvoyerRecuDepot({ db, vente: l.vente, save, profile })} /> : null,
      devis: dv ? <BoutonGeste icone="📋" nom="Voir le devis" onClick={() => onVoirDevis(dv.id, dv.nom)} /> : null,
    };
  };
  const phraseVerse = (l) => (l.verse > 0 ? `💸 versé : ${fmt(l.verse)}` : "");
  const detail = (d) => {
    const l = lectures(d);
    const vers = versementsDuDepot(db, d.id, l.cles);
    return (
      <div className="space-y-3" data-detail-depot>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
          <div className="rounded-lg bg-white border border-slate-200 p-2"><div className="text-xs text-slate-500">Déposé par le client</div><div className="font-bold tabular-nums">{fmt(d.paye)}</div></div>
          <div className="rounded-lg bg-white border border-slate-200 p-2"><div className="text-xs text-slate-500">Utilisé pour le matériel</div><div className="font-bold tabular-nums" data-depot-utilise>{fmt(d.puise)}</div>{d.enAttente > 0 && <div className="text-[11px] text-red-700">⏳ {fmt(d.enAttente)} au-delà du déposé</div>}</div>
          <div className="rounded-lg bg-white border border-slate-200 p-2"><div className="text-xs text-slate-500">Versé à part</div><div className="font-bold tabular-nums" data-depot-verse>{fmt(l.verse)}</div></div>
          <div className="rounded-lg bg-white border border-sky-300 p-2"><div className="text-xs text-slate-500">Reste en dépôt</div><div className="font-bold tabular-nums" data-depot-reste>{d.receptionne_le ? "—" : fmt(d.enDepot)}</div>{!d.receptionne_le && l.verse > 0 && <div className="text-[11px] text-slate-500">dont encore versible : {fmt(l.versible)}</div>}</div>
        </div>
        <div className="text-xs text-slate-500">Devis : {fmt(d.devis)}{d.receptionne_le ? ` · réceptionné le ${dFR(d.receptionne_le)} : vente du reste ${fmt(d.resteVendu)}` : " · la vente du reste se fait à la réception"}</div>
        <div>
          <div className="text-xs font-bold text-slate-600 mb-1">Achats qui ont puisé dans ce dépôt</div>
          {l.achats.length === 0 && <div className="text-sm text-slate-400">Aucun achat « 🏗 Chantier » pour l'instant.</div>}
          {l.achats.map((a) => (
            <div key={a.id} className="text-sm" data-depot-achat>{dFR(a.date)} · {(a.lignes || []).map((x) => `${x.article || x.nom} × ${x.qte}`).join(", ")} — {fmt(totalAchat(a))}{a.numero ? ` · ${a.numero}` : ""}</div>
          ))}
        </div>
        {vers.length > 0 && (
          <div>
            <div className="text-xs font-bold text-slate-600 mb-1">Versements de ce dépôt</div>
            {vers.map((v) => <div key={v.id} className="text-sm" data-depot-versement>{dFR(v.date)} · {fmt(v.montant)} — {etatVersementOrigine(db, v)?.texte}</div>)}
          </div>
        )}
        <GestesDetail g={gestes(d)} moment="verser" lignes={[["Reçu", ["recu", "whatsapp"]], ["Devis", ["devis"]]]} />
      </div>
    );
  };
  return (
    <div className="space-y-3" data-depots-chantier>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Déposé (chantiers en cours)" value={fmt(somme(enCours, "paye"))} nature="entree" />
        <Stat label="Puisé — devenu vente" value={fmt(somme(enCours, "puise"))} nature="regle" />
        <Stat label="Reste en dépôt" value={fmt(somme(enCours, "enDepot"))} nature="attente" />
        {somme(enCours, "enAttente") > 0 && <Stat label="⏳ Puisé au-delà du déposé" value={fmt(somme(enCours, "enAttente"))} nature="du" />}
      </div>
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <div className="px-4 py-3 font-bold text-slate-800 border-b border-slate-200 bg-slate-50">🏗 Les dépôts des chantiers</div>
        <ListeCarnet items={liste} cle={(d) => d.id} telephone={telephone} ouvert={ouvert}
          onBasculer={(d) => setOuvert(ouvert === d.id ? null : d.id)}
          marques={{ cartes: "data-cartes-depots", carte: "data-carte-depot", etat: "data-ligne-depot", detail: "data-detail-depot-bloc" }}
          aucun="Aucun dépôt chantier pour l'instant." largeurMin="min-w-[820px]"
          colonnes={[
            { titre: "Client", figee: true, classe: "font-semibold", cellule: (d) => <>{d.client || "—"}<div className="text-[11px] font-normal text-slate-500">{d.numero || "—"} · {dFR(d.date)}</div></> },
            { titre: "Boutique du devis", cellule: (d) => d.boutique },
            { titre: "Devis", align: "right", classe: "tabular-nums", cellule: (d) => fmt(d.devis) },
            { titre: "Déposé", align: "right", classe: "tabular-nums", cellule: (d) => fmt(d.paye) },
            { titre: "Reste en dépôt", align: "right", classe: "tabular-nums font-bold whitespace-nowrap", cellule: (d) => <>{d.receptionne_le ? <span className="text-slate-400">— réceptionné</span> : fmt(d.enDepot)}{lectures(d).verse > 0 && <div className="text-[11px] font-normal text-slate-500">{phraseVerse(lectures(d))}</div>}</> },
            { titre: "À faire", actions: true, largeur: "min-w-[200px] max-w-[260px]" },
          ]}
          carte={(d) => (
            <div>
              <div className="font-semibold text-slate-800">{d.client || "—"}</div>
              <div className="text-xs text-slate-500">{d.numero || "—"} · {dFR(d.date)} · {d.boutique}</div>
              <div className="mt-1 grid grid-cols-2 gap-x-3 text-sm">
                <span className="text-slate-500">Devis</span><span className="text-right tabular-nums">{fmt(d.devis)}</span>
                <span className="text-slate-500">Déposé</span><span className="text-right tabular-nums">{fmt(d.paye)}</span>
                <span className="text-slate-500">Reste en dépôt</span><span className="text-right tabular-nums font-bold">{d.receptionne_le ? "— réceptionné" : fmt(d.enDepot)}</span>
              </div>
            </div>
          )}
          gestes={(d, deplie) => <GestesLigne g={gestes(d)} moment="verser" deplie={deplie} onDetail={() => setOuvert(deplie ? null : d.id)} marque="data-detail-depot-bouton" />}
          detail={detail} />
        <div className="px-4 py-2 text-xs text-slate-500 border-t border-slate-100">Un dépôt n'est pas une vente. Chaque achat « 🏗 Chantier » devient une vente, au prix de la boutique, dans la boutique qui remet le matériel. À la réception, ce qui reste du devis devient la dernière vente. « 💸 Verser » remet une partie du reste en dépôt au DG, à la banque ou au comptable ; le versement général de 🔒 Caisse reste possible à côté.</div>
      </div>
    </div>
  );
}
