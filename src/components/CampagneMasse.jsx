import React, { useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Field, inputCls, uAlert, uConfirm, BoutonEnvoi } from "./ui";
import { utilisateursDeLEspace, filtreEspaceAffichage, estAdminPrincipal, espaceDuCompte } from "../lib/calculs";
import { today, fmt } from "../lib/core";
import { preparerFichier, deposerImageCampagne } from "../whatsapp";
import { lireCampagne, suivreCampagne, lancerCampagne, arreterCampagne, fermerFenetreCampagne } from "../campagneFond";
import { envoiOffreImage, envoiVoeuxImage, TEXTE_OFFRE_IMAGE, TEXTE_VOEUX_IMAGE } from "../lib/whatsappModeles";
import { ChampSuggestions } from "./ChampSuggestions";
import { TYPES_CAMPAGNE, LIMITE_PAR_JOUR, COUT_MARKETING_F, LOT_ESSAI, destinatairesCampagne, planCampagne, idCampagne, critiqueNomCampagne, critiqueImageCampagne, critiqueLot, campagnesEnCours, campagnesEnvoyees, mediaReutilisable } from "../lib/campagneMasse";

// 📣 LA CAMPAGNE DE MASSE (25/12/2026, Timo : « un message de masse avec image
// pour toute personne ayant son numéro dans BMI » → « comme tu proposes »).
// Tout se règle dans lib/campagneMasse.js : ici, l'écran seulement. Il ne range
// RIEN : la liste se recalcule, « déjà envoyé » se lit dans 📲 WhatsApp.
export function CampagneMasse({ db, profile, save, onFermer, modeleInitial = "" }) {
  const annee = String(Number(today().slice(0, 4)) + (today().slice(5, 7) >= "11" ? 1 : 0));
  // ⚠ LE MUR : les listes de l'espace REGARDÉ, jamais `db` en entier.
  const dansEspace = utilisateursDeLEspace(db, profile);
  const destinataires = destinatairesCampagne({
    comptes: dansEspace.filter((u) => u.role === "client"),
    employes: dansEspace.filter((u) => u.role !== "client"),
    ventes: (db.ventes || []).filter(filtreEspaceAffichage(db, profile)),
    prospects: (db.prospects || []).filter((p) => !p.formation),
    messages: db.messages || [],
  });
  // ↩ REPRENDRE (25/12/2026) : si ce message a une campagne commencée et pas finie, son nom, ses vœux et le numéro de son image reviennent tout seuls.
  const suiteDe = (m) => (m ? campagnesEnCours({ destinataires, messages: db.messages || [], modele: m, jour: today() })[0] || null : null);
  const suiteInitiale = suiteDe(modeleInitial);
  // ⚠ AUCUN message d'office (Timo, 25/12/2026 : « cette sélection par défaut va toujours tromper ») : on le CHOISIT, et rien ne s'affiche avant.
  const [modele, setModele] = useState(modeleInitial);
  const [nom, setNom] = useState(suiteInitiale ? suiteInitiale.nom : "");
  const [nomAuto, setNomAuto] = useState(!!suiteInitiale);
  const [occasion, setOccasion] = useState((suiteInitiale && suiteInitiale.vars && suiteInitiale.vars[0]) || "un joyeux Noël et de belles fêtes de fin d'année");
  const [anneeV, setAnneeV] = useState((suiteInitiale && suiteInitiale.vars && suiteInitiale.vars[1]) || annee);
  const [fichier, setFichier] = useState(null);
  const [apercu, setApercu] = useState("");
  const [lot, setLot] = useState("");
  // 📣 L'envoi tourne en ARRIÈRE-PLAN (src/campagneFond.js) : cette fenêtre le regarde, elle ne le porte pas.
  const fond = useSyncExternalStore(suivreCampagne, lireCampagne, lireCampagne);
  const enCours = fond.actif;
  const prog = fond.actif ? fond : null;
  const bilan = fond.bilan;
  const [erreur, setErreur] = useState("");
  const mediaRef = useRef({ cle: "", id: "" });

  const type = TYPES_CAMPAGNE.find((t) => t.modele === modele) || null;
  const texteApercu = !type ? "" : (modele === "voeux_image" ? TEXTE_VOEUX_IMAGE : TEXTE_OFFRE_IMAGE)
    .replace("{{1}}", "(prénom du client)").replace("{{2}}", occasion.trim() || "…").replace("{{3}}", String(anneeV).trim() || "…");
  const id = idCampagne(modele, nom);
  const plan = planCampagne({ destinataires, messages: db.messages || [], id, jour: today() });
  const n = lot === "" ? plan.lotConseille : Number(lot);
  const suite = type ? suiteDe(modele) : null;
  const mediaConnu = type && !fichier ? mediaReutilisable(db.messages || [], id) : null;
  const toutesEnCours = type ? campagnesEnCours({ destinataires, messages: db.messages || [], modele, jour: today() }) : [];
  const dejaEnvoyeesListe = type ? campagnesEnvoyees({ destinataires, messages: db.messages || [], modele, jour: today() }) : [];
  // Choisir une campagne EN COURS dans la liste la reprend (vœux, image) ; taper un autre nom en commence une nouvelle.
  const reprendreParNom = (c) => {
    const x = toutesEnCours.find((k) => k.nom === c.valeur);
    if (!x) return;
    setNom(x.nom); setNomAuto(true);
    if (modele === "voeux_image" && x.vars) { setOccasion(x.vars[0]); setAnneeV(x.vars[1]); }
  };
  const choisirMessage = (v) => {
    setModele(v); setLot("");
    const c = suiteDe(v);
    if (c) {
      setNom(c.nom); setNomAuto(true);
      if (v === "voeux_image" && c.vars) { setOccasion(c.vars[0]); setAnneeV(c.vars[1]); }
    } else if (nomAuto) { setNom(""); setNomAuto(false); }
  };

  // ⚠ Les fenêtres de question sont à z-[70] ; cet écran est SOUS elles (z-[60]) : chaque refus s'écrit AUSSI dans l'écran.
  const refuser = (t) => { setErreur(t); uAlert(t); };
  const choisirImage = async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    const p = await preparerFichier(f);
    const refus = critiqueImageCampagne(p || {});
    if (refus) { refuser(refus); return; }
    mediaRef.current = { cle: "", id: "" };
    setFichier(p);
    setApercu(`data:${p.mime};base64,${p.donnees}`);
  };

  const construire = (d) => (modele === "voeux_image"
    ? envoiVoeuxImage({ client: d.nom, occasion, annee: anneeV })
    : envoiOffreImage({ client: d.nom }));

  const envoyer = async () => {
    // ⚠ Les fenêtres de question sont à z-[70] ; cet écran est SOUS elles (z-[60]) — une première
    // version était au même niveau et cachait la question : « le bouton ne réagit pas » (25/12/2026).
    // Chaque refus s'écrit AUSSI dans l'écran, sous le bouton.
    setErreur("");
    if (!type) { refuser("Choisissez d'abord le message à envoyer."); return; }
    const refusNom = critiqueNomCampagne(nom);
    if (refusNom) { refuser(refusNom); return; }
    if (!fichier && !mediaConnu) { refuser("Choisissez d'abord l'image de la campagne."); return; }
    if (modele === "voeux_image" && (!occasion.trim() || !String(anneeV).trim())) { refuser("Indiquez l'occasion et l'année."); return; }
    const refusLot = critiqueLot(plan, n);
    if (refusLot) { refuser(refusLot); return; }
    if (!await uConfirm(`📣 ${type.libelle}\n« ${nom.trim()} »\n\nEnvoyer à ${n} personne${n > 1 ? "s" : ""} ?\n\nIls partent du numéro WhatsApp BMI, un par un. Coût d'environ ${fmt(n * COUT_MARKETING_F)} (${COUT_MARKETING_F} F par message). Ceux qui ont dit STOP, les employés et les doublons sont déjà écartés.\n\nIl restera ${plan.restants.length - n} personne(s) pour les jours suivants.`)) return;
    // L'image se dépose UNE fois (le numéro vit ~30 jours chez WhatsApp), puis l'envoi part
    // en arrière-plan : cette fonction rend tout de suite, on peut fermer la fenêtre.
    // Sans nouveau fichier, on reprend le numéro déjà déposé pour cette campagne.
    let mediaId = mediaConnu ? mediaConnu.id : "";
    if (fichier) {
      const cle = `${fichier.nom}|${fichier.taille}`;
      if (mediaRef.current.cle !== cle) {
        const r = await deposerImageCampagne(fichier);
        if (!r.mediaId) { refuser(`L'image n'a pas pu être préparée : ${r.motif}`); return; }
        mediaRef.current = { cle, id: r.mediaId };
      }
      mediaId = mediaRef.current.id;
    }
    if (!lancerCampagne({ lot: plan.restants.slice(0, n), construire, mediaId, campagne: id, nomCampagne: nom.trim(), nom: `${type.libelle} — ${nom.trim()}` })) { refuser("Une campagne est déjà en cours d'envoi."); return; }
    setLot("");
  };

  const corps = (
    <div className="fixed inset-0 z-[60] bg-black/50 overflow-y-auto p-3" data-campagne-masse data-garder-clair>
      <div className="mx-auto max-w-xl rounded-2xl bg-white text-slate-800 shadow-2xl p-4 space-y-3 my-4">
        <div className="flex items-center justify-between gap-3">
          <div className="text-lg font-bold">📣 Campagne WhatsApp avec image</div>
          <button onClick={onFermer} className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50">Fermer</button>
        </div>
        <Field label="Quel message envoyer ?">
          <select className={inputCls} value={modele} onChange={(e) => choisirMessage(e.target.value)} disabled={enCours} data-type-campagne-liste>
            <option value="">— Choisir le message —</option>
            {TYPES_CAMPAGNE.map((t) => <option key={t.modele} value={t.modele}>{t.libelle}</option>)}
          </select>
        </Field>
        {!type && <div className="rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-sm p-2" data-choisir-message>Choisissez d'abord le message : le nombre de personnes, ce qui reste et le coût se calculent pour CE message (une offre et des vœux sont deux campagnes séparées).</div>}
        {type && (<>
        <Field label="Nom de la campagne (il sert à ne pas écrire deux fois à la même personne)">
          <ChampSuggestions valeur={nom} onChange={(t) => { setNom(t); setNomAuto(false); }} onChoisir={reprendreParNom}
            suggestions={toutesEnCours.map((c) => ({ valeur: c.nom, detail: `en cours — ${c.dejaEnvoyes} reçu(s), ${c.restants} restent` }))}
            className={inputCls} placeholder={toutesEnCours.length ? "Choisir une campagne en cours, ou taper un nouveau nom" : "Noël 2026"} disabled={enCours} />
        </Field>
        {suite && nomAuto && <div className="rounded-lg border border-green-300 bg-green-50 text-green-900 text-sm p-2" data-reprise-campagne>↩ Campagne reprise : « {suite.nom} » — {suite.dejaEnvoyes} personne(s) l'ont déjà reçue, <b>{suite.restants}</b> restent. Changez le nom pour en commencer une autre.</div>}
        {dejaEnvoyeesListe.length > 0 && <div className="text-xs text-slate-600" data-campagnes-envoyees>✅ Déjà envoyées : {dejaEnvoyeesListe.map((c) => `${c.nom} (${c.envoyes})`).join(" · ")}. Reprendre un de ces noms repart de zéro.</div>}
        {modele === "voeux_image" && (
          <div className="grid sm:grid-cols-2 gap-2">
            <Field label="Les vœux (après « vous souhaite »)"><input className={inputCls} value={occasion} onChange={(e) => setOccasion(e.target.value)} disabled={enCours} /></Field>
            <Field label="L'année (« à votre disposition en… »)"><input className={inputCls} value={anneeV} onChange={(e) => setAnneeV(e.target.value)} disabled={enCours} /></Field>
          </div>
        )}
        <Field label="L'image (JPEG ou PNG, 3 Mo au plus — à rechoisir chaque jour, elle n'est pas gardée)">
          <input type="file" accept="image/jpeg,image/png" onChange={choisirImage} disabled={enCours} data-image-campagne />
        </Field>
        {mediaConnu && <div className="rounded-lg border border-green-300 bg-green-50 text-green-900 text-sm p-2" data-image-reprise>🖼 L'image de cette campagne est déjà chez WhatsApp (déposée le {mediaConnu.le.slice(0, 10).split("-").reverse().join("/")}) : elle sera reprise telle quelle. Choisissez un fichier seulement pour la remplacer.</div>}
        {apercu && <img src={apercu} alt="Aperçu de la campagne" className="max-h-48 rounded-lg border border-slate-200" />}
        <div className="rounded-lg border border-slate-200 bg-white p-2 text-xs whitespace-pre-line text-slate-700" data-apercu-message><b>Le message qui part avec l'image :</b>{"\n"}{texteApercu}</div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm space-y-1" data-apercu-campagne>
          <div><b>{plan.total}</b> personne{plan.total > 1 ? "s" : ""} avec un numéro (clients, acheteurs, prospects, ceux qui ont écrit), sans les employés, les comptes bloqués, les STOP ni les doublons.</div>
          <div>Déjà reçu cette campagne : <b>{plan.dejaEnvoyes}</b> · Reste : <b>{plan.restants.length}</b></div>
          <div>Coût du reste : environ <b>{fmt(plan.coutRestant)}</b> · {plan.joursRestants} jour{plan.joursRestants > 1 ? "s" : ""} à {LIMITE_PAR_JOUR} par jour</div>
          <div>Aujourd'hui : <b>{plan.aujourdhui}</b> déjà envoyé(s) (toutes campagnes) · reste <b>{plan.resteAujourdhui}</b></div>
          {plan.dejaEnvoyes === 0 && <div className="text-amber-800">Premier lot : {LOT_ESSAI} personnes d'abord, pour voir la qualité du numéro chez Meta avant d'envoyer à tout le monde.</div>}
        </div>

        <Field label={enCours ? "Envoi en cours à ce nombre de personnes" : "Envoyer maintenant à combien de personnes ?"}>
          <input className={inputCls} type="number" min="1" value={enCours ? prog.total : (lot === "" ? plan.lotConseille : lot)} onChange={(e) => setLot(e.target.value)} disabled={enCours} data-lot-campagne />
        </Field>

        </>)}
        {enCours && prog && (
          <div className="rounded-lg bg-green-100 p-3 text-sm" data-progression-campagne>
            ⏳ « {prog.nom} » : {prog.fait} / {prog.total} — {prog.envoyes} envoyé(s), {prog.refus} refusé(s). <span className="text-slate-600">Vous pouvez fermer cette fenêtre : l'envoi continue (pastille 📣 en haut).</span>
            <button onClick={arreterCampagne} className="ml-3 px-2 py-0.5 rounded border border-slate-400 font-semibold">⏹ Arrêter</button>
          </div>
        )}
        {bilan && (
          <div className="rounded-lg border border-slate-200 p-3 text-sm space-y-1" data-bilan-campagne>
            <div>✅ <b>{bilan.envoyes}</b> envoyé(s){bilan.refus.length ? <> · ❌ <b>{bilan.refus.length}</b> refusé(s)</> : null}.</div>
            {bilan.arret === "refus" && <div className="text-red-700">⛔ Arrêté : plusieurs refus d'affilée. Vérifiez que les modèles sont approuvés chez Meta ; si vous reprenez l'image déjà déposée, rechoisissez-la (le numéro a pu expirer).</div>}
            {bilan.arret === "demande" && <div className="text-amber-800">⏹ Arrêté à votre demande : reprenez plus tard, personne ne recevra deux fois.</div>}
            {bilan.refus.slice(0, 3).map((r, i) => <div key={i} className="text-xs text-red-700">{r.d.nom || r.d.tel} : {r.motif}</div>)}
          </div>
        )}

        {erreur && <div className="rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm p-2" data-erreur-campagne>{erreur}</div>}
        {/* ⏳ Grisé dès l'APPUI (question comprise), pas seulement pendant l'envoi : un double appui n'ouvre pas deux envois (BoutonEnvoi, la règle des boutons qui envoient). */}
        {type && (        <BoutonEnvoi onClick={() => envoyer()} disabled={enCours} data-envoyer-campagne libelleEnvoi="⏳ Envoi en cours…"
            className="w-full px-4 py-2.5 rounded-lg bg-green-700 text-white font-bold hover:bg-green-800 disabled:opacity-50">
            {`📣 Envoyer à ${Number.isFinite(n) ? n : 0} personne${n > 1 ? "s" : ""}`}
          </BoutonEnvoi>)}
      </div>
    </div>
  );
  return typeof document !== "undefined" ? createPortal(corps, document.body) : corps;
}

// 📣 La fenêtre est montée UNE fois, au niveau de l'application (App.jsx) : la
// pastille de l'en-tête la rouvre depuis n'importe quel écran. Administrateur
// principal seul, jamais en formation (revérifié ICI, comme le bouton).
export function FenetreCampagne({ db, profile, save }) {
  const c = useSyncExternalStore(suivreCampagne, lireCampagne, lireCampagne);
  if (!c.fenetre || !profile || !estAdminPrincipal(db, profile) || espaceDuCompte(db, profile) === true) return null;
  return <CampagneMasse db={db} profile={profile} save={save} onFermer={fermerFenetreCampagne} />;
}
