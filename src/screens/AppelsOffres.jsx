// ============================================================
// screens/AppelsOffres.jsx — L'ONGLET 📑 AO (APPELS D'OFFRES) — étape 1
// (15/12/2026). La règle vit dans lib/appelsOffres.js ; les dossiers sont
// rangés dans une table que SEULS les administrateurs lisent
// (supabase/appels-offres-1-table.sql). Ici : la liste, la fiche, les dates
// clés avec leur compte à rebours, la fiche de contrôle, les pièces à
// obtenir, la création depuis un devis solaire. L'offre technique et
// l'offre financière viennent aux étapes suivantes.
// ============================================================
import { useEffect, useState } from "react";
import { uid, today, dFR } from "../lib/core";
import { maintenantISO } from "../lib/horloge";
import { Field, inputCls, btnDark, uAlert, uConfirm, uPrompt, FormulaireRepliable, PanneauQuiSeMontre } from "../components/ui";
import { espaceDuCompte, utilisateursDeLEspace, bloquerSiLecture, boutiquesVisibles, boutiquesVente } from "../lib/calculs";
import { ChampSuggestions } from "../components/ChampSuggestions";
import { propositionsStock } from "../lib/travaux";
import { fmt } from "../lib/core";
import {
  STATUTS_AO, DATES_CLES, ETAPES_CONTROLE, NOTE_MAX, libelleStatutAO, nombrePiecesFaites,
  nouvelAppelOffres, depuisDevis, devisSolairesPossibles, critiqueAppelOffres, nettoyerAppelOffres,
  compteARebours, prochaineEcheance, peutVoirAppelsOffres, appelsOffresVisibles,
  tvaDesBoutiques, nouvelleProposition, nouvelleLigne, calculerProposition, totalLigne, montantEnLettres, lignesDepuisDevis,
  MODE_POURCENT, MODE_MONTANT, PROPOSITIONS_MAX, TEXTE_LONG_MAX, presentationBmi, referencesBmi,
} from "../lib/appelsOffres";
import { tableAbsente } from "../sync";
import { LOGO } from "../lib/constants";
import { documentTechnique } from "../lib/documentTechnique";
import { genererDossierAO } from "../pdf";

const CLASSE_URGENCE = { urgent: "bg-red-100 text-red-800", passee: "bg-slate-200 text-slate-600", normal: "bg-emerald-100 text-emerald-800" };


// ---- 💰 L'OFFRE FINANCIÈRE (étape 2, morceau A) ----
const modeFrais = (f) => (f?.mode === MODE_POURCENT ? MODE_POURCENT : MODE_MONTANT);
function ChampFrais({ titre, frais, onChange, cle }) {
  return (
    <div className="flex items-end gap-2" data-ao-frais={cle}>
      <Field label={titre}>
        <select className={inputCls} value={modeFrais(frais)} onChange={(e) => onChange({ ...frais, mode: e.target.value })}>
          <option value={MODE_POURCENT}>en %</option>
          <option value={MODE_MONTANT}>montant libre (F)</option>
        </select>
      </Field>
      <input type="number" min="0" step="any" className={`${inputCls} w-28`} value={frais?.valeur ?? 0} onChange={(e) => onChange({ ...frais, valeur: e.target.value })} aria-label={titre} />
    </div>
  );
}

function OffreFinanciere({ ao, set, db, profile, tva, clients }) {
  const [boutique, setBoutique] = useState("");
  const [saisies, setSaisies] = useState({});
  const boutiques = boutiquesVisibles(db, profile, boutiquesVente(db)).filter((b) => !!b.formation === !!ao.formation);
  const bq = boutique || boutiques[0]?.nom || "";
  const produits = (db.produits || []).filter((p) => p.boutique === bq);
  const props = ao.propositions || [];
  const maj = (id, f) => set({ ...ao, propositions: props.map((x) => (x.id === id ? f(x) : x)) });
  const devisLie = ao.devis ? (clients.find((c) => c.id === ao.devis.client_id)?.devis || []).find((d) => d.id === ao.devis.devis_id) : null;

  return (
    <div className="space-y-4" data-ao-offre-financiere>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-semibold text-sm">💰 Offre financière (TVA {tva} % — réglée dans ⚙ Paramètres)</div>
        {props.length < PROPOSITIONS_MAX && (
          <button className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50" data-ao-ajouter-proposition
            onClick={() => set({ ...ao, propositions: [...props, nouvelleProposition(uid(), `Proposition ${props.length + 1}`)] })}>➕ Ajouter une proposition</button>
        )}
      </div>
      {props.length === 0 && <div className="text-sm text-slate-500">Aucune proposition. Une proposition = un jeu de lignes avec son propre total (ex. « Ultra-prioritaires », « Prioritaires »).</div>}
      {boutiques.length > 1 && (
        <Field label="Stock où chercher les articles">
          <select className={inputCls} value={bq} onChange={(e) => setBoutique(e.target.value)}>
            {boutiques.map((b) => <option key={b.id || b.nom} value={b.nom}>{b.nom}</option>)}
          </select>
        </Field>
      )}
      {props.map((pr) => {
        const c = calculerProposition(pr, tva);
        return (
          <div key={pr.id} className="border rounded-xl p-3 space-y-3 bg-slate-50" data-ao-proposition={pr.id}>
            <div className="flex flex-wrap items-end gap-2">
              <Field label="Nom de la proposition"><input className={inputCls} value={pr.nom} onChange={(e) => maj(pr.id, (x) => ({ ...x, nom: e.target.value }))} /></Field>
              <button className="px-2 py-1.5 text-xs rounded border border-slate-300 text-slate-700" onClick={() => set({ ...ao, propositions: [...props, { ...JSON.parse(JSON.stringify(pr)), id: uid(), nom: `${pr.nom} (copie)`, lignes: pr.lignes.map((l) => ({ ...l, id: uid() })) }] })}>Dupliquer</button>
              <button className="px-2 py-1.5 text-xs rounded border border-red-300 text-red-700" onClick={async () => { if (await uConfirm(`Retirer la proposition « ${pr.nom} » et ses ${pr.lignes.length} ligne(s) ?`)) set({ ...ao, propositions: props.filter((x) => x.id !== pr.id) }); }}>Retirer</button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-xs text-slate-500"><th className="pr-2">Désignation</th><th className="pr-2 w-20">Qté</th><th className="pr-2 w-32">Prix unitaire (F)</th><th className="pr-2 text-right w-32">Total</th><th /></tr></thead>
                <tbody>
                  {pr.lignes.map((l) => (
                    <tr key={l.id} data-ao-ligne={l.id}>
                      <td className="pr-2 py-1"><input className={inputCls} value={l.designation} onChange={(e) => maj(pr.id, (x) => ({ ...x, lignes: x.lignes.map((y) => (y.id === l.id ? { ...y, designation: e.target.value } : y)) }))} /></td>
                      <td className="pr-2"><input type="number" min="0" step="any" className={inputCls} value={l.qte} onChange={(e) => maj(pr.id, (x) => ({ ...x, lignes: x.lignes.map((y) => (y.id === l.id ? { ...y, qte: e.target.value } : y)) }))} /></td>
                      <td className="pr-2"><input type="number" min="0" step="any" className={inputCls} value={l.pu} onChange={(e) => maj(pr.id, (x) => ({ ...x, lignes: x.lignes.map((y) => (y.id === l.id ? { ...y, pu: e.target.value } : y)) }))} /></td>
                      <td className="pr-2 text-right tabular-nums whitespace-nowrap">{fmt(totalLigne(l))}</td>
                      <td><button className="px-2 py-1 text-xs rounded border border-red-300 text-red-700" onClick={() => maj(pr.id, (x) => ({ ...x, lignes: x.lignes.filter((y) => y.id !== l.id) }))}>Retirer</button></td>
                    </tr>
                  ))}
                  {pr.lignes.length === 0 && <tr><td colSpan={5} className="text-xs text-slate-500 py-2">Aucune ligne.</td></tr>}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-[260px] flex-1">
                <Field label="Ajouter un article du stock (le prix de vente est repris, modifiable)">
                  <ChampSuggestions valeur={saisies[pr.id] || ""} onChange={(v) => setSaisies({ ...saisies, [pr.id]: v })} suggestions={propositionsStock(db, produits)} placeholder="Taper le nom de l'article…" className={inputCls}
                    onChoisir={(sg) => {
                      const p = produits.find((x) => x.id === sg.produit_id);
                      maj(pr.id, (x) => ({ ...x, lignes: [...x.lignes, nouvelleLigne(uid(), { designation: p?.nom || sg.valeur, pu: Number(p?.prix_vente) || 0, produit_id: p?.id || "" })] }));
                      setSaisies({ ...saisies, [pr.id]: "" });
                    }} />
                </Field>
              </div>
              <button className="px-3 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-white" onClick={() => maj(pr.id, (x) => ({ ...x, lignes: [...x.lignes, nouvelleLigne(uid())] }))}>➕ Ligne libre</button>
              {devisLie && (
                <button className="px-3 py-2 rounded-lg border border-sky-300 text-sm font-semibold text-sky-800 hover:bg-sky-50" data-ao-reprendre-devis
                  onClick={async () => {
                    if (pr.lignes.length && !(await uConfirm(`Ajouter le matériel du devis (${fmt(devisLie.total)}) aux ${pr.lignes.length} ligne(s) déjà là ?`))) return;
                    const ajout = lignesDepuisDevis(devisLie, () => uid());
                    if (!ajout.length) { uAlert("Ce devis ne porte aucune ligne d'article à reprendre."); return; }
                    maj(pr.id, (x) => ({ ...x, lignes: [...x.lignes, ...ajout] }));
                  }}>↧ Reprendre le matériel du devis</button>
              )}
            </div>

            <div className="flex flex-wrap gap-4">
              <ChampFrais cle="transport" titre="Transport" frais={pr.transport} onChange={(f) => maj(pr.id, (x) => ({ ...x, transport: f }))} />
              <ChampFrais cle="installation" titre="Installation" frais={pr.installation} onChange={(f) => maj(pr.id, (x) => ({ ...x, installation: f }))} />
              <ChampFrais cle="remise" titre="Remise" frais={pr.remise} onChange={(f) => maj(pr.id, (x) => ({ ...x, remise: f }))} />
            </div>

            <div className="text-sm space-y-0.5 border-t pt-2" data-ao-totaux>
              <div className="flex justify-between"><span>Articles</span><span className="tabular-nums">{fmt(c.articles)}</span></div>
              {c.transport > 0 && <div className="flex justify-between"><span>Transport</span><span className="tabular-nums">{fmt(c.transport)}</span></div>}
              {c.installation > 0 && <div className="flex justify-between"><span>Installation</span><span className="tabular-nums">{fmt(c.installation)}</span></div>}
              {c.remise > 0 && <div className="flex justify-between text-red-700"><span>Remise</span><span className="tabular-nums">− {fmt(c.remise)}</span></div>}
              <div className="flex justify-between font-semibold"><span>Total HT</span><span className="tabular-nums" data-ao-ht>{fmt(c.ht)}</span></div>
              <div className="flex justify-between"><span>TVA {tva} %</span><span className="tabular-nums" data-ao-tva>{fmt(c.tva)}</span></div>
              <div className="flex justify-between font-bold text-sky-900"><span>Total TTC</span><span className="tabular-nums" data-ao-ttc>{fmt(c.ttc)}</span></div>
              <div className="text-xs text-slate-600 italic" data-ao-lettres>Arrêté la présente proposition à la somme de : {montantEnLettres(c.ttc)} TTC.</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function AppelsOffres({ db, save, profile, dossierOuvertInitial }) {
  const [ouvert, setOuvert] = useState(false);
  const [f, setF] = useState(null);           // le formulaire de création
  const [devisChoisi, setDevisChoisi] = useState("");
  const [edition, setEdition] = useState(() => { // le dossier ouvert (copie modifiable) ; `dossierOuvertInitial` : pour le banc seul
    const d = dossierOuvertInitial && (db.appels_offres || []).find((x) => x.id === dossierOuvertInitial);
    return d ? JSON.parse(JSON.stringify(d)) : null;
  });
  const [absente, setAbsente] = useState(false);
  const aujourdhui = today();
  const formation = espaceDuCompte(db, profile) === true;

  useEffect(() => { let vivant = true; tableAbsente("appels_offres").then((x) => { if (vivant) setAbsente(x); }); return () => { vivant = false; }; }, [db]);

  if (!peutVoirAppelsOffres(profile)) return null;
  const liste = appelsOffresVisibles(db.appels_offres, profile, formation)
    .slice().sort((a, b) => String(b.cree_le || "").localeCompare(String(a.cree_le || "")));
  const clients = utilisateursDeLEspace(db, profile).filter((u) => u.role === "client");
  const tva = tvaDesBoutiques(db.boutiques);
  const devis = devisSolairesPossibles(clients);

  const ouvrirCreation = () => { setF(nouvelAppelOffres({ id: uid(), profile, formation, maintenant: maintenantISO() })); setDevisChoisi(""); setOuvert(true); };

  const choisirDevis = (cle) => {
    setDevisChoisi(cle);
    if (!cle) { setF((x) => ({ ...x, devis: null })); return; }
    const trouve = devis.find((p) => `${p.client.id}:${p.devis.id}` === cle);
    if (trouve) setF((x) => depuisDevis(x, trouve.client, trouve.devis));
  };

  // 📄 Le dossier en PDF (étape 2B) : UN seul fichier, ou UN PAR PARTIE.
  // ⚠ On fabrique à partir de ce qui est ENREGISTRÉ (jamais d'un dossier à
  // moitié tapé) : l'écran demande d'enregistrer d'abord s'il y a des
  // changements en cours.
  const exporter = async (enregistre, mode) => {
    if (edition && JSON.stringify(nettoyerAppelOffres(edition)) !== JSON.stringify(nettoyerAppelOffres(enregistre))) {
      uAlert("Enregistrez d'abord vos changements (💾 Enregistrer) : le PDF est fait d'après le dossier enregistré.");
      return;
    }
    try {
      const devisLie = enregistre.devis ? (clients.find((c) => c.id === enregistre.devis.client_id)?.devis || []).find((d) => d.id === enregistre.devis.devis_id) : null;
      const t = devisLie ? documentTechnique(devisLie, { produits: devisLie.boutique ? (db.produits || []).filter((p) => p.boutique === devisLie.boutique) : [] }) : null;
      const bq = (db.boutiques || []).find((b) => b.nom === devisLie?.boutique) || boutiquesVisibles(db, profile, boutiquesVente(db))[0] || null;
      const ctx = { bq, formation: enregistre.formation, tva, t, presentation: presentationBmi(db.boutiques), references: referencesBmi(db.boutiques) };
      const parties = mode === "complet" ? [["technique", "financier", "pieces"]] : [["technique"], ["financier"], ["pieces"]];
      for (const sections of parties) {
        genererDossierAO(enregistre, ctx, { sections, logo: LOGO });
        if (parties.length > 1) await new Promise((r) => setTimeout(r, 400)); // le navigateur enchaîne les téléchargements
      }
    } catch (e) {
      console.error("[appels d'offres] PDF", e);
      uAlert("Le PDF n'a pas pu être fabriqué. Réessayez ; le dossier, lui, n'est pas touché.");
    }
  };

  const ranger = (ao, message, apres) => {
    if (bloquerSiLecture(db, profile)) return;
    if (absente) { uAlert("La table des appels d'offres n'existe pas encore sur le serveur : l'administrateur principal doit d'abord coller le script « appels-offres-1-table.sql »."); return; }
    const propre = nettoyerAppelOffres(ao);
    const motif = critiqueAppelOffres(propre);
    if (motif) { uAlert(motif); return; }
    save((etat) => ({
      ...etat,
      appels_offres: (etat.appels_offres || []).some((x) => x.id === propre.id)
        ? (etat.appels_offres || []).map((x) => (x.id === propre.id ? propre : x))
        : [...(etat.appels_offres || []), propre],
    }), message);
    apres?.();
  };

  const creer = () => ranger(f, `Appel d'offres créé : ${f.reference || f.intitule}`, () => { setOuvert(false); setF(null); });
  const enregistrer = () => ranger(edition, `Appel d'offres enregistré : ${edition.reference || edition.intitule}`, () => setEdition(null));

  const supprimer = async (ao) => {
    if (bloquerSiLecture(db, profile)) return;
    const motif = await uPrompt(`Pourquoi supprimer l'appel d'offres « ${ao.reference || ao.intitule} » ?\n\nLe motif est obligatoire : il reste dans le journal. La suppression est définitive.`, "Dossier créé par erreur");
    if (!motif || !motif.trim()) return;
    if (!(await uConfirm(`Supprimer définitivement « ${ao.reference || ao.intitule} » ?`))) return;
    save((etat) => ({ ...etat, appels_offres: (etat.appels_offres || []).filter((x) => x.id !== ao.id) }), `Appel d'offres supprimé : ${ao.reference || ao.intitule} — ${motif.trim()}`);
    setEdition(null);
  };

  const champs = (ao, set) => (
    <div className="grid sm:grid-cols-2 gap-3">
      <Field label="Référence (ex. DAO 002/2026)"><input className={inputCls} value={ao.reference} onChange={(e) => set({ ...ao, reference: e.target.value })} /></Field>
      <Field label="Intitulé"><input className={inputCls} value={ao.intitule} onChange={(e) => set({ ...ao, intitule: e.target.value })} /></Field>
      <Field label="Maître d'ouvrage"><input className={inputCls} value={ao.maitre_ouvrage} onChange={(e) => set({ ...ao, maitre_ouvrage: e.target.value })} /></Field>
      <Field label="Lieu du projet"><input className={inputCls} value={ao.lieu} onChange={(e) => set({ ...ao, lieu: e.target.value })} /></Field>
      {DATES_CLES.map(([k, nom]) => (
        <Field key={k} label={nom}><input type="date" className={inputCls} value={ao.dates?.[k] || ""} onChange={(e) => set({ ...ao, dates: { ...ao.dates, [k]: e.target.value } })} /></Field>
      ))}
    </div>
  );

  return (
    <div className="space-y-4" data-appels-offres>
      <h2 className="text-lg font-bold">📑 AO — appels d'offres</h2>
      <p className="text-sm text-slate-600">Réservé aux administrateurs. Un dossier = la fiche, les dates clés, la fiche de contrôle et les pièces à obtenir. L'offre technique et l'offre financière viennent ensuite.</p>
      {absente && <div className="rounded-lg bg-amber-100 border border-amber-300 text-amber-900 text-sm p-3" data-ao-table-absente>⚠ Le serveur n'a pas encore la table des appels d'offres : rien ne s'enregistre tant que l'administrateur principal n'a pas collé le script « appels-offres-1-table.sql ».</div>}

      <FormulaireRepliable ouvert={ouvert} onOuvrir={ouvrirCreation} onFermer={() => setOuvert(false)} bouton="➕ Nouvel appel d'offres" titre="➕ Nouvel appel d'offres">
        {f && (
          <div className="space-y-3 bg-white border rounded-xl p-4">
            <Field label="Partir d'un devis solaire déjà fait (reprend le client, le total et, plus tard, les appareils)">
              <select className={inputCls} value={devisChoisi} onChange={(e) => choisirDevis(e.target.value)} data-ao-devis>
                <option value="">— Aucun —</option>
                {devis.map((p) => <option key={`${p.client.id}:${p.devis.id}`} value={`${p.client.id}:${p.devis.id}`}>{`${p.client.nom_complet || p.client.nom} — ${dFR(p.devis.date)} — ${fmt(p.devis.total)}`}</option>)}
              </select>
            </Field>
            {champs(f, setF)}
            <button className={btnDark} onClick={creer} data-ao-creer>Créer le dossier</button>
          </div>
        )}
      </FormulaireRepliable>

      {liste.length === 0 && <div className="text-sm text-slate-500" data-ao-vide>Aucun appel d'offres pour l'instant.</div>}

      {liste.map((ao) => {
        const ech = prochaineEcheance(ao, aujourdhui);
        const ouvertIci = edition?.id === ao.id;
        return (
          <div key={ao.id} data-ligne={ao.id} className="bg-white border rounded-xl p-4 space-y-3" data-ao-carte>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="font-bold">{ao.reference || ao.intitule}</div>
                {ao.reference && ao.intitule && <div className="text-sm text-slate-600">{ao.intitule}</div>}
                <div className="text-xs text-slate-500">{[ao.maitre_ouvrage, ao.lieu].filter(Boolean).join(" · ")}</div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-800">{libelleStatutAO(ao.statut)}</span>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              {ech && <span data-ao-echeance className={`px-2 py-0.5 rounded-full font-semibold ${CLASSE_URGENCE[ech.urgence]}`}>{ech.nom} : {dFR(ech.date)} ({ech.texte})</span>}
              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">Pièces : {nombrePiecesFaites(ao)} / {(ao.pieces || []).length}</span>
              {ao.devis && <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">Depuis le devis de {ao.devis.client_nom} ({fmt(ao.devis.total)})</span>}
            </div>
            {!ouvertIci && <button className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50" onClick={() => setEdition(JSON.parse(JSON.stringify(ao)))} data-ao-ouvrir>▸ Ouvrir le dossier</button>}
            {ouvertIci && (
              <PanneauQuiSeMontre cle={`ao-${ao.id}`} retour={ao.id} onFermer={() => setEdition(null)}>
                <div className="space-y-4 border-t pt-3" data-ao-fiche>
                  <Field label="Statut">
                    <select className={inputCls} value={edition.statut} onChange={(e) => setEdition({ ...edition, statut: e.target.value })}>
                      {STATUTS_AO.map(([c, l]) => <option key={c} value={c}>{l}</option>)}
                    </select>
                  </Field>
                  {champs(edition, setEdition)}
                  {DATES_CLES.map(([k]) => { const c = compteARebours(edition.dates?.[k], aujourdhui); return c ? <div key={k} className="text-xs text-slate-500">{DATES_CLES.find(([x]) => x === k)[1]} : {c.texte}</div> : null; })}

                  <div>
                    <div className="font-semibold text-sm mb-1">✔ Fiche de contrôle</div>
                    <div className="grid sm:grid-cols-3 gap-3">
                      {ETAPES_CONTROLE.map(([k, nom]) => (
                        <Field key={k} label={nom}><input className={inputCls} value={edition.controle?.[k] || ""} onChange={(e) => setEdition({ ...edition, controle: { ...edition.controle, [k]: e.target.value } })} /></Field>
                      ))}
                    </div>
                  </div>

                  <div data-ao-pieces>
                    <div className="font-semibold text-sm mb-1">📎 Pièces administratives ({nombrePiecesFaites(edition)} / {edition.pieces.length} obtenues)</div>
                    <div className="space-y-1">
                      {edition.pieces.map((p) => (
                        <div key={p.id} className="flex items-center gap-2">
                          <input type="checkbox" checked={!!p.fait} onChange={(e) => setEdition({ ...edition, pieces: edition.pieces.map((x) => (x.id === p.id ? { ...x, fait: e.target.checked } : x)) })} />
                          <input className={`${inputCls} flex-1`} value={p.nom} onChange={(e) => setEdition({ ...edition, pieces: edition.pieces.map((x) => (x.id === p.id ? { ...x, nom: e.target.value } : x)) })} />
                          <button className="px-2 py-1 text-xs rounded border border-red-300 text-red-700" onClick={() => setEdition({ ...edition, pieces: edition.pieces.filter((x) => x.id !== p.id) })}>Retirer</button>
                        </div>
                      ))}
                    </div>
                    <button className="mt-2 px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50" onClick={() => setEdition({ ...edition, pieces: [...edition.pieces, { id: uid(), nom: "", fait: false }] })}>➕ Ajouter une pièce</button>
                  </div>

                  <OffreFinanciere ao={edition} set={setEdition} db={db} profile={profile} tva={tva} clients={clients} />

                  <Field label="🏗 Présentation du site (apparaît dans l'offre technique)">
                    <textarea className={inputCls} rows={4} maxLength={TEXTE_LONG_MAX} value={edition.site || ""} onChange={(e) => setEdition({ ...edition, site: e.target.value })} data-ao-site />
                  </Field>
                  <Field label="🛠 Descriptif de la solution proposée (offre technique)">
                    <textarea className={inputCls} rows={4} maxLength={TEXTE_LONG_MAX} value={edition.technique_texte || ""} onChange={(e) => setEdition({ ...edition, technique_texte: e.target.value })} data-ao-descriptif />
                  </Field>
                  {ao.devis && <div className="text-xs text-slate-600">Le devis lié ({ao.devis.client_nom}) ajoute à l'offre technique ses appareils, ses calculs, son matériel et le plan d'entretien.</div>}

                  <Field label={`Notes internes (${NOTE_MAX} caractères au plus)`}>
                    <textarea className={inputCls} rows={3} maxLength={NOTE_MAX} value={edition.notes || ""} onChange={(e) => setEdition({ ...edition, notes: e.target.value })} />
                  </Field>

                  <div className="flex flex-wrap gap-2">
                    <button className={btnDark} onClick={enregistrer} data-ao-enregistrer>💾 Enregistrer</button>
                    <button className="px-3 py-2 rounded-lg border border-sky-300 text-sm font-semibold text-sky-800 hover:bg-sky-50" onClick={() => exporter(ao, "complet")} data-ao-pdf-complet>📄 Dossier complet (un seul PDF)</button>
                    <button className="px-3 py-2 rounded-lg border border-sky-300 text-sm font-semibold text-sky-800 hover:bg-sky-50" onClick={() => exporter(ao, "separe")} data-ao-pdf-separe>📄 Trois fichiers (technique, financier, pièces)</button>
                    <button className="px-3 py-2 rounded-lg border border-red-300 text-sm font-semibold text-red-700 hover:bg-red-50" onClick={() => supprimer(ao)}>🗑 Supprimer le dossier</button>
                  </div>
                </div>
              </PanneauQuiSeMontre>
            )}
          </div>
        );
      })}
    </div>
  );
}
