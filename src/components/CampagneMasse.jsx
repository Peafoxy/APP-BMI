import React, { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Field, inputCls, uAlert, uConfirm, BoutonEnvoi } from "./ui";
import { utilisateursDeLEspace, filtreEspaceAffichage } from "../lib/calculs";
import { today, fmt } from "../lib/core";
import { preparerFichier, deposerImageCampagne, envoyerLotCampagne } from "../whatsapp";
import { envoiOffreImage, envoiVoeuxImage } from "../lib/whatsappModeles";
import { TYPES_CAMPAGNE, LIMITE_PAR_JOUR, COUT_MARKETING_F, LOT_ESSAI, destinatairesCampagne, planCampagne, idCampagne, critiqueNomCampagne, critiqueImageCampagne, critiqueLot } from "../lib/campagneMasse";

// 📣 LA CAMPAGNE DE MASSE (25/12/2026, Timo : « un message de masse avec image
// pour toute personne ayant son numéro dans BMI » → « comme tu proposes »).
// Tout se règle dans lib/campagneMasse.js : ici, l'écran seulement. Il ne range
// RIEN : la liste se recalcule, « déjà envoyé » se lit dans 📲 WhatsApp.
export function CampagneMasse({ db, profile, save, onFermer }) {
  const annee = String(Number(today().slice(0, 4)) + (today().slice(5, 7) >= "11" ? 1 : 0));
  const [modele, setModele] = useState(TYPES_CAMPAGNE[0].modele);
  const [nom, setNom] = useState("");
  const [occasion, setOccasion] = useState("un joyeux Noël et de belles fêtes de fin d'année");
  const [anneeV, setAnneeV] = useState(annee);
  const [fichier, setFichier] = useState(null);
  const [apercu, setApercu] = useState("");
  const [lot, setLot] = useState("");
  const [enCours, setEnCours] = useState(false);
  const [prog, setProg] = useState(null);
  const [bilan, setBilan] = useState(null);
  const [erreur, setErreur] = useState("");
  const mediaRef = useRef({ cle: "", id: "" });
  const arretRef = useRef(false);

  const type = TYPES_CAMPAGNE.find((t) => t.modele === modele);
  // ⚠ LE MUR : les listes de l'espace REGARDÉ, jamais `db` en entier.
  const dansEspace = utilisateursDeLEspace(db, profile);
  const destinataires = destinatairesCampagne({
    comptes: dansEspace.filter((u) => u.role === "client"),
    employes: dansEspace.filter((u) => u.role !== "client"),
    ventes: (db.ventes || []).filter(filtreEspaceAffichage(db, profile)),
    prospects: (db.prospects || []).filter((p) => !p.formation),
    messages: db.messages || [],
  });
  const id = idCampagne(modele, nom);
  const plan = planCampagne({ destinataires, messages: db.messages || [], id, jour: today() });
  const n = lot === "" ? plan.lotConseille : Number(lot);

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
    const refusNom = critiqueNomCampagne(nom);
    if (refusNom) { refuser(refusNom); return; }
    if (!fichier) { refuser("Choisissez d'abord l'image de la campagne."); return; }
    if (modele === "voeux_image" && (!occasion.trim() || !String(anneeV).trim())) { refuser("Indiquez l'occasion et l'année."); return; }
    const refusLot = critiqueLot(plan, n);
    if (refusLot) { refuser(refusLot); return; }
    if (!await uConfirm(`📣 Envoyer « ${nom.trim()} » à ${n} personne${n > 1 ? "s" : ""} ?\n\nIls partent du numéro WhatsApp BMI, un par un. Coût d'environ ${fmt(n * COUT_MARKETING_F)} (${COUT_MARKETING_F} F par message). Ceux qui ont dit STOP, les employés et les doublons sont déjà écartés.\n\nIl restera ${plan.restants.length - n} personne(s) pour les jours suivants.`)) return;
    setBilan(null); arretRef.current = false; setEnCours(true); setProg({ fait: 0, total: n, envoyes: 0, refus: 0 });
    try {
      // L'image se dépose UNE fois (le numéro vit 30 jours chez WhatsApp).
      const cle = `${fichier.nom}|${fichier.taille}`;
      if (mediaRef.current.cle !== cle) {
        const r = await deposerImageCampagne(fichier);
        if (!r.mediaId) { refuser(`L'image n'a pas pu être préparée : ${r.motif}`); return; }
        mediaRef.current = { cle, id: r.mediaId };
      }
      const res = await envoyerLotCampagne({
        lot: plan.restants.slice(0, n), construire, mediaId: mediaRef.current.id, campagne: id, profile, save,
        progression: setProg, doitArreter: () => arretRef.current,
      });
      setBilan(res); setLot("");
    } finally {
      setEnCours(false);
    }
  };

  const corps = (
    <div className="fixed inset-0 z-[60] bg-black/50 overflow-y-auto p-3" data-campagne-masse data-garder-clair>
      <div className="mx-auto max-w-xl rounded-2xl bg-white text-slate-800 shadow-2xl p-4 space-y-3 my-4">
        <div className="flex items-center justify-between gap-3">
          <div className="text-lg font-bold">📣 Campagne WhatsApp avec image</div>
          <button onClick={onFermer} disabled={enCours} className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50">Fermer</button>
        </div>
        <div className="flex flex-wrap gap-2" data-rangee-boutons>
          {TYPES_CAMPAGNE.map((t) => (
            <button key={t.modele} onClick={() => setModele(t.modele)} disabled={enCours} data-type-campagne={t.modele}
              className={`px-3 py-1.5 rounded-lg border text-sm font-semibold ${modele === t.modele ? "bg-[#d9fdd3] border-[#0b5c4a] text-[#0b5c4a]" : "bg-white border-slate-300 text-slate-600"}`}>{t.libelle}</button>
          ))}
        </div>
        <Field label="Nom de la campagne (il sert à ne pas écrire deux fois à la même personne)">
          <input className={inputCls} value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Noël 2026" disabled={enCours} data-nom-campagne />
        </Field>
        {modele === "voeux_image" && (
          <div className="grid sm:grid-cols-2 gap-2">
            <Field label="Les vœux (après « vous souhaite »)"><input className={inputCls} value={occasion} onChange={(e) => setOccasion(e.target.value)} disabled={enCours} /></Field>
            <Field label="L'année (« à votre disposition en… »)"><input className={inputCls} value={anneeV} onChange={(e) => setAnneeV(e.target.value)} disabled={enCours} /></Field>
          </div>
        )}
        <Field label="L'image (JPEG ou PNG, 3 Mo au plus — à rechoisir chaque jour, elle n'est pas gardée)">
          <input type="file" accept="image/jpeg,image/png" onChange={choisirImage} disabled={enCours} data-image-campagne />
        </Field>
        {apercu && <img src={apercu} alt="Aperçu de la campagne" className="max-h-48 rounded-lg border border-slate-200" />}

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm space-y-1" data-apercu-campagne>
          <div><b>{plan.total}</b> personne{plan.total > 1 ? "s" : ""} avec un numéro (clients, acheteurs, prospects, ceux qui ont écrit), sans les employés, les comptes bloqués, les STOP ni les doublons.</div>
          <div>Déjà reçu cette campagne : <b>{plan.dejaEnvoyes}</b> · Reste : <b>{plan.restants.length}</b></div>
          <div>Coût du reste : environ <b>{fmt(plan.coutRestant)}</b> · {plan.joursRestants} jour{plan.joursRestants > 1 ? "s" : ""} à {LIMITE_PAR_JOUR} par jour</div>
          <div>Aujourd'hui : <b>{plan.aujourdhui}</b> déjà envoyé(s) (toutes campagnes) · reste <b>{plan.resteAujourdhui}</b></div>
          {plan.dejaEnvoyes === 0 && <div className="text-amber-800">Premier lot : {LOT_ESSAI} personnes d'abord, pour voir la qualité du numéro chez Meta avant d'envoyer à tout le monde.</div>}
        </div>

        <Field label="Envoyer maintenant à combien de personnes ?">
          <input className={inputCls} type="number" min="1" value={lot === "" ? plan.lotConseille : lot} onChange={(e) => setLot(e.target.value)} disabled={enCours} data-lot-campagne />
        </Field>

        {enCours && prog && (
          <div className="rounded-lg bg-[#d9fdd3] p-3 text-sm" data-progression-campagne>
            ⏳ {prog.fait} / {prog.total} — {prog.envoyes} envoyé(s), {prog.refus} refusé(s).
            <button onClick={() => { arretRef.current = true; }} className="ml-3 px-2 py-0.5 rounded border border-slate-400 font-semibold">⏹ Arrêter</button>
          </div>
        )}
        {bilan && (
          <div className="rounded-lg border border-slate-200 p-3 text-sm space-y-1" data-bilan-campagne>
            <div>✅ <b>{bilan.envoyes}</b> envoyé(s){bilan.refus.length ? <> · ❌ <b>{bilan.refus.length}</b> refusé(s)</> : null}.</div>
            {bilan.arret === "refus" && <div className="text-red-700">⛔ Arrêté : plusieurs refus d'affilée. Vérifiez que les modèles sont approuvés chez Meta.</div>}
            {bilan.arret === "demande" && <div className="text-amber-800">⏹ Arrêté à votre demande : reprenez plus tard, personne ne recevra deux fois.</div>}
            {bilan.refus.slice(0, 3).map((r, i) => <div key={i} className="text-xs text-red-700">{r.d.nom || r.d.tel} : {r.motif}</div>)}
          </div>
        )}

        {erreur && <div className="rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm p-2" data-erreur-campagne>{erreur}</div>}
        {/* ⏳ Grisé dès l'APPUI (question comprise), pas seulement pendant l'envoi : un double appui n'ouvre pas deux envois (BoutonEnvoi, la règle des boutons qui envoient). */}
        <BoutonEnvoi onClick={() => envoyer()} disabled={enCours} data-envoyer-campagne libelleEnvoi="⏳ Envoi en cours…"
          className="w-full px-4 py-2.5 rounded-lg bg-[#008069] text-white font-bold hover:bg-[#006e5a] disabled:opacity-50">
          {`📣 Envoyer à ${Number.isFinite(n) ? n : 0} personne${n > 1 ? "s" : ""}`}
        </BoutonEnvoi>
      </div>
    </div>
  );
  return typeof document !== "undefined" ? createPortal(corps, document.body) : corps;
}
