// ============================================================
// 🔔 CLIENTS EN ATTENTE D'UN ARTICLE (Timo, 05/12/2026) — le cadre de
// 💰 Ventes : la liste des attentes, et le formulaire pour en noter une.
// Un client demande un article en rupture : on l'enregistre ici (un ou
// plusieurs articles, une boutique précise ou n'importe laquelle), et dès que
// le stock en reçoit assez, l'application lui écrit du numéro BMI avec le nom
// de la boutique (api/_attentesArticles.js). L'assistant WhatsApp en note
// aussi, après l'accord du client (« 🤖 noté par l'assistant »).
// Les règles : lib/attenteArticle.js. Le geste : components/gestesAttente.js.
// ============================================================
import { useMemo, useState } from "react";
import { stockActuel, bloquerSiLecture, espaceDuCompte } from "../lib/calculs";
import { dFR, fmt } from "../lib/core";
import { clientsConnus, propositionsClients, propositionsNumeros } from "../lib/clientsConnus";
import { estSupprime } from "../lib/corbeille";
import { maintenantISO } from "../lib/horloge";
import { Field, inputCls, btnDark, CarteRepliable, FormulaireRepliable, BoutonGeste, uAlert, uConfirm } from "./ui";
import { ChampSuggestions } from "./ChampSuggestions";
import {
  attentesDe, etatAttente, libelleEtatAttente, peutAnnulerAttente, annulerAttente, messagesAvecAttente, cleNomArticle, motArticle,
  TOUTES_LES_BOUTIQUES, JOURS_VALIDITE_ATTENTE, MOTIF_ATTENTE_FORMATION,
} from "../lib/attenteArticle";
import { preparerAttente, rangerAttente, boutiquesDAttente } from "./gestesAttente";

const LIGNE_VIDE = () => ({ article: "", qte: "1", boutique: TOUTES_LES_BOUTIQUES });

export function AttentesArticles({ db, profile, save, enOnglet = false }) {
  const [ouvert, setOuvert] = useState(false);
  const [nom, setNom] = useState("");
  const [tel, setTel] = useState("");
  const [lignes, setLignes] = useState([LIGNE_VIDE()]);
  const [msg, setMsg] = useState("");
  const [filtre, setFiltre] = useState("toutes");
  const formation = !!espaceDuCompte(db, profile);
  const maintenant = maintenantISO();
  const noms = useMemo(() => boutiquesDAttente(db, profile), [db.boutiques, db.users, profile]);
  const reelles = useMemo(() => new Set(noms), [noms]);

  // Les articles proposés : ceux des boutiques de l'espace regardé, un seul par
  // nom, avec le stock de chaque boutique dessous.
  const suggestions = useMemo(() => {
    const parNom = new Map();
    (db.produits || []).filter((p) => p && !estSupprime(p) && reelles.has(p.boutique)).forEach((p) => {
      const k = cleNomArticle(p.nom);
      if (!parNom.has(k)) parNom.set(k, { nom: p.nom, parBoutique: [] });
      parNom.get(k).parBoutique.push(`${p.boutique} : ${stockActuel(db, p)}`);
    });
    return [...parNom.values()].sort((a, b) => a.nom.localeCompare(b.nom, "fr")).map((x) => ({ cle: x.nom, valeur: x.nom, detail: x.parBoutique.join(" · ") }));
  }, [db.produits, db.ajustements, db.ventes, reelles]);

  // Les clients déjà connus (Timo, 05/12/2026 : « si le client est déjà dans
  // notre base, on le choisit ») : ceux des boutiques RÉELLES de l'espace
  // regardé (le mur), un seul par client ; taper un nom OU un numéro propose,
  // un clic remplit les deux cases, ce qui est tapé n'est jamais transformé.
  const clients = useMemo(() => {
    const vus = new Map();
    noms.forEach((n) => clientsConnus(db, n).forEach((c) => { const k = c.cle; if (!vus.has(k) || String(c.derniere) > String(vus.get(k).derniere)) vus.set(k, c); }));
    return [...vus.values()];
  }, [db.ventes, db.dettes, db.clients_installes, noms]);
  const propNoms = useMemo(() => propositionsClients(clients, { fmt, dFR }), [clients]);
  const propNums = useMemo(() => propositionsNumeros(clients, { fmt, dFR }), [clients]);

  // Les attentes de l'espace regardé : rien en formation (aucun message n'y part).
  const toutes = formation ? [] : attentesDe(db.messages).filter((a) => !a.formation);
  const recentes = toutes.filter((a) => etatAttente(a, maintenant) === "attend" || (Date.parse(maintenant) - Date.parse(a.cree_le)) / 86400000 < 2 * JOURS_VALIDITE_ATTENTE)
    .sort((a, b) => String(b.cree_le).localeCompare(String(a.cree_le)));
  const ouvertes = recentes.filter((a) => etatAttente(a, maintenant) === "attend");
  // 🔎 Le filtre (Timo, 05/12/2026) : en cours, déjà prévenus, annulées — et
  // « autres » (fermées après 30 jours, ou refusées par WhatsApp).
  const GROUPES = { en_cours: ["attend"], prevenues: ["prevenue"], annulees: ["fermee"], autres: ["expiree", "refusee"] };
  const nombre = (cle) => toutes.filter((a) => GROUPES[cle].includes(etatAttente(a, maintenant))).length;
  const visibles = filtre === "toutes" ? recentes
    : toutes.filter((a) => GROUPES[filtre].includes(etatAttente(a, maintenant))).sort((x, y) => String(y.cree_le).localeCompare(String(x.cree_le)));
  const barreFiltre = (
    <div data-rangee-boutons data-filtre-attentes className="flex gap-2 flex-wrap">
      {[["toutes", "Toutes", recentes.length], ["en_cours", "⏳ En cours", nombre("en_cours")], ["prevenues", "✅ Déjà prévenus", nombre("prevenues")], ["annulees", "✖ Annulées", nombre("annulees")], ["autres", "⌛ Expirées / refusées", nombre("autres")]].map(([cle, nomF, n]) => (
        <button key={cle} type="button" data-filtre-attente={cle} onClick={() => setFiltre(cle)}
          className={`px-3 py-1 rounded-lg text-xs font-bold ${filtre === cle ? "bg-sky-800 text-white" : "bg-white border border-slate-300 text-slate-600 hover:bg-slate-100"}`}>{nomF} ({n})</button>
      ))}
    </div>
  );

  const majLigne = (i, patch) => setLignes((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const fermer = () => { setOuvert(false); setNom(""); setTel(""); setLignes([LIGNE_VIDE()]); setMsg(""); };

  const enregistrer = () => {
    if (bloquerSiLecture(db, profile)) return;
    const res = preparerAttente({
      db, profile, tel, nom,
      lignes: lignes.filter((l) => String(l.article).trim()).map((l) => ({ article: l.article, qte: l.qte, boutique: l.boutique === TOUTES_LES_BOUTIQUES ? "" : l.boutique })),
      maintenant: maintenantISO(),
    });
    if (res.refus) { setMsg(`⚠ ${res.refus}`); return; }
    rangerAttente({ save, profile, attente: res.attente });
    fermer();
    setMsg(`✅ Noté : ${res.attente.nom || res.attente.tel} sera prévenu par WhatsApp dès que l'article sera disponible.`);
  };

  const annuler = async (a) => {
    if (bloquerSiLecture(db, profile)) return;
    if (!peutAnnulerAttente(profile, a)) { uAlert("Seul celui qui l'a notée, le gérant ou l'administrateur peut annuler cette attente."); return; }
    if (!await uConfirm(`Annuler l'attente de ${a.nom || a.tel} (${a.lignes.map((l) => motArticle(l)).join(", ")}) ?\n\nIl ne sera pas prévenu.`)) return;
    save((etat) => {
      const courante = attentesDe(etat.messages).find((m) => m.id === a.id);
      if (!courante || courante.ferme_le) return etat;
      return { ...etat, messages: messagesAvecAttente(etat.messages || [], annulerAttente(courante, { par: profile.nom, maintenant: maintenantISO() })) };
    }, `✖ Attente d'article annulée par ${profile.nom} : ${a.nom || a.tel}`);
  };

  return (
    <div data-attentes-articles className="mb-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
      {enOnglet ? (
        <div data-attentes-onglet>
          <div className="font-bold mb-2 flex items-center gap-2">🔔 Clients en attente d'un article {ouvertes.length ? <span data-attentes-ouvertes className="text-xs font-bold rounded-full bg-amber-100 text-amber-800 px-2 py-0.5">{ouvertes.length}</span> : null}</div>
          <p className="text-xs text-slate-600 mb-2">Un client demande un article en rupture ? Notez-le : dès que le stock en a assez, il reçoit un WhatsApp du numéro BMI avec la boutique. Fermée toute seule après {JOURS_VALIDITE_ATTENTE} jours.</p>
        <div className="space-y-2">
          {formation && <div data-attentes-formation className="text-sm text-violet-800 bg-violet-50 rounded p-2">🎓 {MOTIF_ATTENTE_FORMATION}</div>}
          {!formation && (
            <FormulaireRepliable ouvert={ouvert} onOuvrir={() => setOuvert(true)} onFermer={fermer} bouton="➕ Noter une attente" titre="🔔 Nouvelle attente d'article"
              apresBouton={msg ? <span data-attente-message className={`text-sm ${msg.startsWith("⚠") ? "text-red-700 font-semibold" : "text-emerald-700"}`}>{msg}</span> : null}>
              <div className="grid sm:grid-cols-2 gap-3 mb-3">
                <Field label="Nom du client">
                  <ChampSuggestions valeur={nom} onChange={setNom} onChoisir={(c) => { setNom(c.valeur); if (c.tel) setTel(c.tel); }} suggestions={propNoms} className={inputCls} placeholder="Tapez le nom ou le numéro : un client connu se choisit" />
                </Field>
                <Field label="Numéro WhatsApp du client">
                  <ChampSuggestions type="tel" valeur={tel} onChange={setTel} onChoisir={(c) => { setTel(c.valeur); if (c.nom) setNom(c.nom); }} suggestions={propNums} className={inputCls} placeholder="+228 90 11 22 33" />
                </Field>
              </div>
              <div className="space-y-2 mb-3">
                {lignes.map((l, i) => (
                  <div key={i} data-attente-ligne className="grid sm:grid-cols-[1fr_90px_1fr_auto] gap-2 items-end">
                    <Field label="Article">
                      <ChampSuggestions valeur={l.article} onChange={(v) => majLigne(i, { article: v })} suggestions={suggestions} placeholder="Tapez le nom : « rail », « batterie »…" className={inputCls} />
                    </Field>
                    <Field label="Quantité"><input data-attente-qte type="number" min="0" step="any" className={inputCls} value={l.qte} onChange={(e) => majLigne(i, { qte: e.target.value })} /></Field>
                    <Field label="Boutique voulue">
                      <select data-attente-boutique className={inputCls} value={l.boutique} onChange={(e) => majLigne(i, { boutique: e.target.value })}>
                        <option value={TOUTES_LES_BOUTIQUES}>{TOUTES_LES_BOUTIQUES}</option>
                        {noms.map((n) => <option key={n} value={n}>{n}</option>)}
                      </select>
                    </Field>
                    {lignes.length > 1 && <BoutonGeste icone="✕" nom="Retirer" titre="Retirer cet article" teinte="rouge" onClick={() => setLignes((ls) => ls.filter((_, j) => j !== i))} />}
                  </div>
                ))}
              </div>
              {msg.startsWith("⚠") && <div data-attente-refus className="mb-2 text-sm text-red-700 font-semibold">{msg}</div>}
              <div className="flex gap-2 flex-wrap">
                <button type="button" data-attente-ajouter className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-white" onClick={() => setLignes((ls) => [...ls, LIGNE_VIDE()])}>➕ Un autre article</button>
                <button type="button" data-attente-enregistrer className={btnDark} onClick={enregistrer}>🔔 Enregistrer l'attente</button>
              </div>
            </FormulaireRepliable>
          )}
          {!formation && barreFiltre}
          {visibles.length === 0 && !formation && <div className="text-sm text-slate-500">{filtre === "toutes" ? "Aucune attente notée pour le moment." : "Aucune attente dans ce filtre."}</div>}
          {visibles.map((a) => {
            const etat = etatAttente(a, maintenant);
            return (
              <div key={a.id} data-ligne={a.id} data-attente-article={etat} className="rounded-md bg-white border border-slate-200 p-2 text-sm flex flex-wrap items-start gap-3">
                <div className="flex-1 min-w-[220px]">
                  <div className="font-bold">{a.nom || "Client sans nom"} <span className="font-normal text-slate-500">· {a.tel}</span></div>
                  <div className="text-xs text-slate-700">{a.lignes.map((l) => `${motArticle(l)}${l.boutique ? ` (${l.boutique})` : ""}${l.prevenu_le ? ` — ✅ prévenu à ${l.prevenu_boutique || "?"}` : ""}`).join(" · ")}</div>
                  <div className="text-xs text-slate-500 mt-1">
                    {libelleEtatAttente(etat)} · notée le {dFR(String(a.cree_le).slice(0, 10))}{a.source === "assistant" ? " · 🤖 noté par l'assistant" : a.cree_par ? ` par ${a.cree_par}` : ""}
                    {etat === "refusee" ? " — WhatsApp n'a pas accepté le message (modèle pas encore approuvé ?) : appelez le client" : ""}
                  </div>
                </div>
                {etat === "attend" && peutAnnulerAttente(profile, a) && <BoutonGeste icone="✖" nom="Annuler l'attente" titre="Le client ne sera pas prévenu" teinte="rouge" onClick={() => annuler(a)} />}
              </div>
            );
          })}
        </div>
        </div>
      ) : (
      <CarteRepliable
        titre="🔔 Clients en attente d'un article"
        badge={ouvertes.length ? <span data-attentes-ouvertes className="text-xs font-bold rounded-full bg-amber-100 text-amber-800 px-2 py-0.5">{ouvertes.length}</span> : null}
        vide={!ouvertes.length && !recentes.length}
        resume="aucun client n'attend d'article"
        explication={`Un client demande un article qui est en rupture ? Notez-le ici : dès que le stock en a assez (la quantité demandée, le matériel réservé pour un chantier retiré), il reçoit un WhatsApp du numéro BMI avec le nom de la boutique. L'attente se ferme toute seule après ${JOURS_VALIDITE_ATTENTE} jours. L'assistant WhatsApp en note aussi, après l'accord du client.`}
        ouvertParDefaut={false}
      >
        <div className="space-y-2">
          {formation && <div data-attentes-formation className="text-sm text-violet-800 bg-violet-50 rounded p-2">🎓 {MOTIF_ATTENTE_FORMATION}</div>}
          {!formation && (
            <FormulaireRepliable ouvert={ouvert} onOuvrir={() => setOuvert(true)} onFermer={fermer} bouton="➕ Noter une attente" titre="🔔 Nouvelle attente d'article"
              apresBouton={msg ? <span data-attente-message className={`text-sm ${msg.startsWith("⚠") ? "text-red-700 font-semibold" : "text-emerald-700"}`}>{msg}</span> : null}>
              <div className="grid sm:grid-cols-2 gap-3 mb-3">
                <Field label="Nom du client"><input data-attente-nom className={inputCls} value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Facultatif" /></Field>
                <Field label="Numéro WhatsApp du client"><input data-attente-tel className={inputCls} value={tel} onChange={(e) => setTel(e.target.value)} inputMode="tel" placeholder="+228 90 11 22 33" /></Field>
              </div>
              <div className="space-y-2 mb-3">
                {lignes.map((l, i) => (
                  <div key={i} data-attente-ligne className="grid sm:grid-cols-[1fr_90px_1fr_auto] gap-2 items-end">
                    <Field label="Article">
                      <ChampSuggestions valeur={l.article} onChange={(v) => majLigne(i, { article: v })} suggestions={suggestions} placeholder="Tapez le nom : « rail », « batterie »…" className={inputCls} />
                    </Field>
                    <Field label="Quantité"><input data-attente-qte type="number" min="0" step="any" className={inputCls} value={l.qte} onChange={(e) => majLigne(i, { qte: e.target.value })} /></Field>
                    <Field label="Boutique voulue">
                      <select data-attente-boutique className={inputCls} value={l.boutique} onChange={(e) => majLigne(i, { boutique: e.target.value })}>
                        <option value={TOUTES_LES_BOUTIQUES}>{TOUTES_LES_BOUTIQUES}</option>
                        {noms.map((n) => <option key={n} value={n}>{n}</option>)}
                      </select>
                    </Field>
                    {lignes.length > 1 && <BoutonGeste icone="✕" nom="Retirer" titre="Retirer cet article" teinte="rouge" onClick={() => setLignes((ls) => ls.filter((_, j) => j !== i))} />}
                  </div>
                ))}
              </div>
              {msg.startsWith("⚠") && <div data-attente-refus className="mb-2 text-sm text-red-700 font-semibold">{msg}</div>}
              <div className="flex gap-2 flex-wrap">
                <button type="button" data-attente-ajouter className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-white" onClick={() => setLignes((ls) => [...ls, LIGNE_VIDE()])}>➕ Un autre article</button>
                <button type="button" data-attente-enregistrer className={btnDark} onClick={enregistrer}>🔔 Enregistrer l'attente</button>
              </div>
            </FormulaireRepliable>
          )}
          {!formation && barreFiltre}
          {visibles.length === 0 && !formation && <div className="text-sm text-slate-500">{filtre === "toutes" ? "Aucune attente notée pour le moment." : "Aucune attente dans ce filtre."}</div>}
          {visibles.map((a) => {
            const etat = etatAttente(a, maintenant);
            return (
              <div key={a.id} data-ligne={a.id} data-attente-article={etat} className="rounded-md bg-white border border-slate-200 p-2 text-sm flex flex-wrap items-start gap-3">
                <div className="flex-1 min-w-[220px]">
                  <div className="font-bold">{a.nom || "Client sans nom"} <span className="font-normal text-slate-500">· {a.tel}</span></div>
                  <div className="text-xs text-slate-700">{a.lignes.map((l) => `${motArticle(l)}${l.boutique ? ` (${l.boutique})` : ""}${l.prevenu_le ? ` — ✅ prévenu à ${l.prevenu_boutique || "?"}` : ""}`).join(" · ")}</div>
                  <div className="text-xs text-slate-500 mt-1">
                    {libelleEtatAttente(etat)} · notée le {dFR(String(a.cree_le).slice(0, 10))}{a.source === "assistant" ? " · 🤖 noté par l'assistant" : a.cree_par ? ` par ${a.cree_par}` : ""}
                    {etat === "refusee" ? " — WhatsApp n'a pas accepté le message (modèle pas encore approuvé ?) : appelez le client" : ""}
                  </div>
                </div>
                {etat === "attend" && peutAnnulerAttente(profile, a) && <BoutonGeste icone="✖" nom="Annuler l'attente" titre="Le client ne sera pas prévenu" teinte="rouge" onClick={() => annuler(a)} />}
              </div>
            );
          })}
        </div>
      </CarteRepliable>
      )}
    </div>
  );
}
