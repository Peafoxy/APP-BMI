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
import { espaceDuCompte, utilisateursDeLEspace, bloquerSiLecture } from "../lib/calculs";
import { fmt } from "../lib/core";
import {
  STATUTS_AO, DATES_CLES, ETAPES_CONTROLE, NOTE_MAX, libelleStatutAO, nombrePiecesFaites,
  nouvelAppelOffres, depuisDevis, devisSolairesPossibles, critiqueAppelOffres, nettoyerAppelOffres,
  compteARebours, prochaineEcheance, peutVoirAppelsOffres, appelsOffresVisibles,
} from "../lib/appelsOffres";
import { tableAbsente } from "../sync";

const CLASSE_URGENCE = { urgent: "bg-red-100 text-red-800", passee: "bg-slate-200 text-slate-600", normal: "bg-emerald-100 text-emerald-800" };

export function AppelsOffres({ db, save, profile }) {
  const [ouvert, setOuvert] = useState(false);
  const [f, setF] = useState(null);           // le formulaire de création
  const [devisChoisi, setDevisChoisi] = useState("");
  const [edition, setEdition] = useState(null); // le dossier ouvert (copie modifiable)
  const [absente, setAbsente] = useState(false);
  const aujourdhui = today();
  const formation = espaceDuCompte(db, profile) === true;

  useEffect(() => { let vivant = true; tableAbsente("appels_offres").then((x) => { if (vivant) setAbsente(x); }); return () => { vivant = false; }; }, [db]);

  if (!peutVoirAppelsOffres(profile)) return null;
  const liste = appelsOffresVisibles(db.appels_offres, profile, formation)
    .slice().sort((a, b) => String(b.cree_le || "").localeCompare(String(a.cree_le || "")));
  const clients = utilisateursDeLEspace(db, profile).filter((u) => u.role === "client");
  const devis = devisSolairesPossibles(clients);

  const ouvrirCreation = () => { setF(nouvelAppelOffres({ id: uid(), profile, formation, maintenant: maintenantISO() })); setDevisChoisi(""); setOuvert(true); };

  const choisirDevis = (cle) => {
    setDevisChoisi(cle);
    if (!cle) { setF((x) => ({ ...x, devis: null })); return; }
    const trouve = devis.find((p) => `${p.client.id}:${p.devis.id}` === cle);
    if (trouve) setF((x) => depuisDevis(x, trouve.client, trouve.devis));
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

                  <Field label={`Notes internes (${NOTE_MAX} caractères au plus)`}>
                    <textarea className={inputCls} rows={3} maxLength={NOTE_MAX} value={edition.notes || ""} onChange={(e) => setEdition({ ...edition, notes: e.target.value })} />
                  </Field>

                  <div className="flex flex-wrap gap-2">
                    <button className={btnDark} onClick={enregistrer} data-ao-enregistrer>💾 Enregistrer</button>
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
