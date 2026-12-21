// ============================================================
// api/rappels-du-matin.js — LA TOURNÉE DU MATIN des notifications « pour
// information » qui dépendent du jour : une caisse d'hier non clôturée, une
// dette qui passe les 30 jours, un devis qui atteint ses 15 jours sans
// réponse. Règle pure : src/lib/rappels.js (le serveur l'importe telle
// quelle — pas de copie).
//
// Lancée par Vercel chaque matin (vercel.json → crons, 07:00, heure de
// Lomé = UTC). Vercel signe l'appel avec la variable CRON_SECRET : sans
// elle, ou avec une autre valeur, la fonction refuse — personne d'autre ne
// peut déclencher la tournée. Pour les notifications, elle LIT les tables
// et envoie ; elle n'écrit rien dans la base.
//
// ⌛ 26/09/2026 — LA RELANCE AUTOMATIQUE D'UN DEVIS À 8 JOURS (Timo : « texte
// ok, une seule relance, lance »). Même tournée, même heure. Règle pure :
// src/lib/relanceAutoDevis.js. Pour ELLE seulement, la tournée écrit —
// et seulement APRÈS que WhatsApp a accepté le message : la ligne du fil
// 📲 WhatsApp, sa fiche légère, et la marque `relance_auto_le` sur le devis.
// Un refus de WhatsApp (modèle pas encore approuvé…) part dans le journal
// Vercel et n'écrit rien : on retentera le lendemain, jusqu'au 15e jour.
// ↻ 16/10/2026 — une relance ACCEPTÉE puis NON REMISE (❌ posé par l'adresse
// d'arrivée, ex. la limite des messages commerciaux) se retente UNE fois le
// lendemain, dans la même fenêtre (`relanceAutoARetenter`) : une seconde
// ligne du fil, et la marque du devis passe à la date du nouvel essai.
//
// 🔧 26/09/2026 — LE RAPPEL D'ENTRETIEN (Timo : « 5 », « 10 jours »). Même
// tournée. Règle pure : src/lib/rappelEntretien.js. Dix jours avant la date
// d'entretien d'un chantier : le modèle `rappel_entretien` au client (écrit
// APRÈS l'accord de WhatsApp, comme la relance), et une tâche ✅ pour le chef
// du chantier, avec sa notification. La marque `rappel_entretien` sur le
// chantier empêche qu'un geste reparte pour la même date.
//
// ⭐ 26/09/2026 — LA DEMANDE D'AVIS GOOGLE (Timo : « 6 », « 10 jours »). Même
// tournée. Règle pure : src/lib/demandeAvis.js. Du 10e au 40e jour après la
// réception d'un chantier, UNE fois : le modèle `demande_avis`, puis (après
// l'accord de WhatsApp) la ligne du fil et la marque `avis_demande_le`.
// ============================================================
import { createClient } from "@supabase/supabase-js";
import { rappelsDuMatin, fabriquerEnvoi } from "../src/lib/rappels.js";
import { configurerWebPush, envoyerAuxPersonnes } from "./_push.js";
import { relancesAutoDuJour, ligneRelanceAuto, enteteApresRelance, compteApresRelance, MODELE_RELANCE_AUTO } from "../src/lib/relanceAutoDevis.js";
import { idEntete, cleConversation } from "../src/lib/whatsappConversations.js";
import { numeroWhatsApp, LANGUE_MODELES } from "../src/lib/whatsappModeles.js";
import { configYCloud, envoyerYCloud, televerserYCloud, composantDocument } from "./_ycloud.js";
import { champsEnvoi } from "../src/lib/suiviEnvoi.js";
import { rappelsEntretienDuJour, notificationRappelJour, ligneRappelEntretien, enteteApresRappel, chantierApresRappel, tacheEntretien, notificationTache, tacheEntretienExiste, MODELE_RAPPEL_ENTRETIEN, avisTacheEntretien, ligneAvisTache, enteteApresAvisTache, MODELE_TACHE_ASSIGNEE } from "../src/lib/rappelEntretien.js";
import { demandesAvisDuJour, ligneDemandeAvis, enteteApresAvis, chantierApresAvis, MODELE_DEMANDE_AVIS } from "../src/lib/demandeAvis.js";
import { soldesPoseDuJour, ligneRappelSolde, enteteApresRappelSolde, detteApresRappelSolde, texteAlerteSolde, MODELE_RAPPEL_SOLDE } from "../src/lib/poseSeule.js";
import { idsAdmins } from "../src/lib/espace.js";
import { fmt, dFR } from "../src/lib/core.js";
import { randomUUID } from "node:crypto";
import { lireTable } from "./_tables.js";
import { numerosStop, cleStop } from "../src/lib/stopCommercial.js";
import { estSupprime } from "../src/lib/corbeille.js";
import { anniversairesDuJour, ligneAnniversaire, enteteApresAnniversaire, MODELE_ANNIVERSAIRE } from "../src/lib/anniversaires.js";
import { rappelFinsDeContrat } from "../src/lib/contratTravail.js";
import { fusionnerPaie } from "../src/lib/paie.js";
import { rappelerLesRendezVous } from "./_rendezVous.js";
import { attestationsEtFermetures } from "./_attestationSortie.js";
import { relancerLesConversations } from "./_relanceAssistant.js";
import { prevenirLesClientsAttente } from "./_attentesArticles.js";
import { purgerVocauxStockes } from "./_vocauxStockes.js";
import { relancesSalaireDuJour, notificationRelanceSalaire, paieApresRelance, ligneRelanceSalaire, enteteApresRelanceSalaire, MODELE_RELANCE_SALAIRE } from "../src/lib/relanceSalaire.js";

import { rappelsProformaDuJour, ligneRappelProforma, enteteApresRappelProforma, proformaApresRappel, MODELE_RAPPEL_PROFORMA } from "../src/lib/rappelProforma.js";

const TABLES = ["users", "boutiques", "ventes", "dettes", "depenses", "clotures", "messages", "clients_installes", "proformas", "prospects"];

export default async function handler(req, res) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.authorization !== `Bearer ${secret}`) {
    return res.status(401).json({ error: "Appel non autorisé." });
  }
  const url = process.env.VITE_SUPABASE_URL;
  const cleService = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !cleService) return res.status(500).json({ error: "Serveur mal configuré" });
  const admin = createClient(url, cleService, { auth: { persistSession: false } });

  try {
    const db = {};
    for (const t of TABLES) db[t] = await lireTable(admin, t);
    // 🗑 Une dette mise à la CORBEILLE (12/10/2026) n'existe plus pour la
    // tournée : ni retard, ni rappel. Le serveur lit les lignes brutes, la
    // corbeille n'y est pas séparée — on l'écarte ici, une fois pour toutes.
    db.dettes = db.dettes.filter((d) => !estSupprime(d));
    // 🗑 Une vente à la corbeille aussi (01/11/2026) : elle n'existe plus.
    db.ventes = db.ventes.filter((v) => !estSupprime(v));
    const aujourdhui = new Date().toISOString().slice(0, 10);
    // 📄 La fin d'un CDD (05/10/2026) : la date vit dans la fiche de PAIE,
    // recollée ici sur une copie des fiches (lue seulement, jamais réécrite).
    const paie = await lireTable(admin, "paie");
    const finsDeContrat = rappelFinsDeContrat({ ...db, users: fusionnerPaie(db.users, paie) }, aujourdhui);
    // ⏳ La relance de confirmation d'un salaire payé (31/10/2026, « a et b ») :
    // au 3e jour sans confirmation, une notification et le WhatsApp, une fois.
    const salaires = await relancerLesConfirmationsSalaire(admin, { ...db, users: fusionnerPaie(db.users, paie) }, aujourdhui);
    // ⚠ La relance ne dépend pas des notifications : l'une en panne
    // n'empêche pas l'autre.
    const relances = await relancerLesDevis(admin, db, aujourdhui);
    // ⌛ Le rappel d'expiration d'une proforma, au 13e jour (15/11/2026).
    const proformas = await rappelerLesProformas(admin, db, aujourdhui);
    // 🔧 Les entretiens : le message au client et la tâche du chef. Les
    // notifications des tâches rejoignent celles de la tournée.
    const entretiens = await rappelerLesEntretiens(admin, db, aujourdhui);
    // ⭐ La demande d'avis Google, dix jours après la réception.
    const avis = await demanderLesAvis(admin, db, aujourdhui);
    // 🔧 Le solde d'une pose seule, 3 jours après la signature du PV
    // (Timo, 29/09/2026) : un message au client, une notification à
    // l'administrateur.
    const soldes = await rappelerLesSoldesDePose(admin, db, aujourdhui);
    // 🎂 Les vœux d'anniversaire aux employés, du numéro BMI (Timo,
    // 03/10/2026, « 1b ») — le rappel de la veille part à 17 h
    // (api/rappels-du-soir.js).
    const anniversaires = await souhaiterLesAnniversaires(admin, db, aujourdhui);
    // 📅 Les rendez-vous d'AUJOURD'HUI (12/10/2026, « le jour même à 7h »),
    // du numéro BMI ; ceux de demain partent à 14 h (api/rappels-du-soir.js).
    const rendez_vous = await rappelerLesRendezVous(admin, db, aujourdhui, "jour");
    // 📄 L'attestation de fin d'un CDD (et stage, apprentissage) mise à
    // disposition d'elle-même ; les accès fermés 24 h après (14/10/2026).
    const attestations = await attestationsEtFermetures(admin, db, aujourdhui);
    // 🤖 Le filet de la relance de l'assistant (17/10/2026) : les conversations
    // arrivées à leur 20e heure pendant la nuit, que personne n'a réveillées.
    const relances_assistant = await relancerLesConversations(admin, { boutiques: db.boutiques, limite: 5, delaiIA: 20000 }).catch((e) => ({ relances: 0, pourquoi: e?.message || "erreur" }));
    // 🔔 Les articles attendus arrivés en stock : le client est prévenu (05/12/2026).
    const attentes_articles = await prevenirLesClientsAttente(admin, { boutiques: db.boutiques, limite: 30 }).catch((e) => ({ envoyes: 0, pourquoi: e?.message || "erreur" }));
    // 🎤 Les notes vocales envoyées par BMI ne se gardent que 30 jours
    // (21/10/2026) : les jours plus vieux s'effacent de l'espace privé.
    const vocaux = await purgerVocauxStockes(admin, aujourdhui);
    if (!configurerWebPush()) return res.status(500).json({ error: "Notifications non configurées sur le serveur (VAPID_PRIVATE_KEY).", relances, proformas, entretiens: entretiens.bilan, avis, soldes: soldes.bilan, anniversaires, rendez_vous, attestations: attestations.bilan, relances_assistant, attentes_articles, vocaux, salaires: salaires.bilan });
    const envois = [...rappelsDuMatin(db, aujourdhui), ...entretiens.notifications, ...salaires.notifications, ...soldes.notifications, ...attestations.notifications,
      ...(finsDeContrat ? [fabriquerEnvoi({ ...finsDeContrat, ecran: "users" })].filter(Boolean) : [])];
    const bilan = envois.length ? await envoyerAuxPersonnes(admin, envois) : { appareils: 0, envoyes: 0, retires: 0 };
    return res.status(200).json({ ok: true, jour: aujourdhui, rappels: envois.length, ...bilan, relances, proformas, entretiens: entretiens.bilan, avis, soldes: soldes.bilan, anniversaires, rendez_vous, attestations: attestations.bilan, relances_assistant, attentes_articles, vocaux, salaires: salaires.bilan });
  } catch (e) {
    return res.status(500).json({ error: e?.message || "Erreur serveur" });
  }
}

// ---- ⌛ LA RELANCE AUTOMATIQUE À 8 JOURS ----
// Rend { a_relancer, envoyees, refusees }. Rien n'est écrit tant que
// WhatsApp n'a pas accepté (un fil qui ment est pire qu'un fil vide).
async function relancerLesDevis(admin, db, aujourdhui) {
  // 🔕 Un client qui a dit STOP ne reçoit plus de relance (14/11/2026).
  const stop = numerosStop(db.messages);
  const liste = relancesAutoDuJour(db, aujourdhui).filter((r) => !stop.has(cleStop(r.tel)));
  const bilan = { a_relancer: liste.length, envoyees: 0, refusees: 0 };
  if (!liste.length) return bilan;
  const { cle, expediteurBrut } = configYCloud();
  const expediteur = numeroWhatsApp(expediteurBrut);
  if (!cle || !expediteur) { console.error("[rappels-du-matin] relance auto : WhatsApp non configuré sur le serveur"); return bilan; }
  for (const r of liste) {
    try {
      const envoi = await envoyerYCloud(cle, {
        from: expediteur, to: r.tel, type: "template",
        template: { name: MODELE_RELANCE_AUTO, language: { code: LANGUE_MODELES }, components: [{ type: "body", parameters: r.envoi.variables.map((text) => ({ type: "text", text })) }] },
      });
      if (!envoi.ok) { bilan.refusees++; console.error("[rappels-du-matin] relance auto refusée", envoi.code_whatsapp, envoi.motif); continue; }
      bilan.envoyees++;
      const ts = new Date().toISOString();
      const ligneBase = ligneRelanceAuto({ id: randomUUID(), tel: r.tel, compte: r.compte, devis: r.devis, variables: r.envoi.variables, ts });
      // ✓✓ Le numéro de suivi, pour les coches (lib/suiviEnvoi.js).
      const ligne = ligneBase ? { ...ligneBase, ...champsEnvoi(envoi) } : null;
      if (ligne) {
        const { error } = await admin.from("messages").insert({ id: ligne.id, data: ligne, updated_at: ts });
        if (error) console.error("[rappels-du-matin] relance auto : ligne du fil non écrite", error.message);
        const entete = (db.messages || []).find((m) => m.id === idEntete(cleConversation(r.tel)));
        const fiche = enteteApresRelance({ tel: r.tel, compte: r.compte, ts, entete });
        if (fiche) {
          const { error: e2 } = await admin.from("messages").upsert({ id: fiche.id, data: fiche, updated_at: ts });
          if (e2) console.error("[rappels-du-matin] relance auto : fiche légère non posée", e2.message);
        }
      }
      // La marque sur le devis : la fiche du client est RELUE juste avant,
      // pour ne pas réécrire une copie vieille de quelques secondes.
      const { data: frais } = await admin.from("users").select("id, data").eq("id", r.compte.id).maybeSingle();
      if (frais?.data) {
        // ⚠ `updated_at` dans la ligne ET dans la fiche, comme l'application
        // l'écrit (src/sync.js) : sans lui la marque ne descendrait pas.
        const data = { ...compteApresRelance({ ...frais.data, id: frais.id }, r.devis.id, ts), updated_at: ts };
        const { error: e3 } = await admin.from("users").update({ data, updated_at: ts }).eq("id", frais.id);
        if (e3) console.error("[rappels-du-matin] relance auto : marque du devis non posée", e3.message);
      }
    } catch (e) {
      console.error("[rappels-du-matin] relance auto", e?.message || e);
    }
  }
  return bilan;
}

// ---- ⌛ LE RAPPEL D'EXPIRATION D'UNE PROFORMA (13e jour) ----
// Rend { a_rappeler, envoyees, refusees }. Rien n'est écrit tant que WhatsApp
// n'a pas accepté ; refusé (modèle pas encore approuvé…), on retente le
// lendemain (le 14e jour), puis plus rien.
async function rappelerLesProformas(admin, db, aujourdhui) {
  // 🔕 Un client qui a dit STOP ne reçoit pas ce rappel (un message commercial).
  const stop = numerosStop(db.messages);
  const liste = rappelsProformaDuJour(db, aujourdhui).filter((r) => !stop.has(cleStop(r.tel)));
  const bilan = { a_rappeler: liste.length, envoyees: 0, refusees: 0 };
  if (!liste.length) return bilan;
  const { cle, expediteurBrut } = configYCloud();
  const expediteur = numeroWhatsApp(expediteurBrut);
  if (!cle || !expediteur) { console.error("[rappels-du-matin] rappel proforma : WhatsApp non configuré sur le serveur"); return bilan; }
  // 📎 Le PDF de la proforma part AVEC le message (en-tête Document du
  // modèle) : fabriqué ici par LA fabrique de l'écran, déposé chez YCloud,
  // jamais rangé chez nous. Sans PDF (fabrique ou dépôt en panne), le message
  // ne part pas ce matin : on retente le lendemain, et le journal le dit.
  let fabrique = null, produits = [];
  try {
    fabrique = (await import("./_pdfProforma.js")).fichierProformaServeur;
    produits = await lireTable(admin, "produits");
  } catch (e) {
    console.error("[rappels-du-matin] rappel proforma : fabrique du PDF indisponible", e?.message || e);
    bilan.refusees = liste.length;
    return bilan;
  }
  for (const r of liste) {
    try {
      const piece = fabrique(r.proforma, { boutiques: db.boutiques, produits });
      if (!piece) { bilan.refusees++; console.error("[rappels-du-matin] rappel proforma : PDF non fabriqué", r.proforma.numero); continue; }
      const depot = await televerserYCloud(cle, expediteur, piece);
      if (!depot.ok) { bilan.refusees++; console.error("[rappels-du-matin] rappel proforma : dépôt du PDF refusé", depot.motif); continue; }
      const envoi = await envoyerYCloud(cle, {
        from: expediteur, to: r.tel, type: "template",
        template: { name: MODELE_RAPPEL_PROFORMA, language: { code: LANGUE_MODELES }, components: [composantDocument(depot.id, piece.nom), { type: "body", parameters: r.envoi.variables.map((text) => ({ type: "text", text })) }] },
      });
      if (!envoi.ok) { bilan.refusees++; console.error("[rappels-du-matin] rappel proforma refusé", envoi.code_whatsapp, envoi.motif); continue; }
      bilan.envoyees++;
      const ts = new Date().toISOString();
      const ligneBase = ligneRappelProforma({ id: randomUUID(), tel: r.tel, proforma: r.proforma, variables: r.envoi.variables, ts });
      const ligne = ligneBase ? { ...ligneBase, ...champsEnvoi(envoi) } : null;
      if (ligne) {
        const { error } = await admin.from("messages").insert({ id: ligne.id, data: ligne, updated_at: ts });
        if (error) console.error("[rappels-du-matin] rappel proforma : ligne du fil non écrite", error.message);
        const entete = (db.messages || []).find((m) => m.id === idEntete(cleConversation(r.tel)));
        const fiche = enteteApresRappelProforma({ tel: r.tel, proforma: r.proforma, ts, entete });
        if (fiche) {
          const { error: e2 } = await admin.from("messages").upsert({ id: fiche.id, data: fiche, updated_at: ts });
          if (e2) console.error("[rappels-du-matin] rappel proforma : fiche légère non posée", e2.message);
        }
      }
      // La marque sur la proforma : RELUE juste avant d'écrire.
      const { data: frais } = await admin.from("proformas").select("id, data").eq("id", r.proforma.id).maybeSingle();
      if (frais?.data) {
        const data = { ...proformaApresRappel({ ...frais.data, id: frais.id }, aujourdhui), updated_at: ts };
        const { error: e3 } = await admin.from("proformas").update({ data, updated_at: ts }).eq("id", frais.id);
        if (e3) console.error("[rappels-du-matin] rappel proforma : marque non posée", e3.message);
      }
    } catch (e) {
      console.error("[rappels-du-matin] rappel proforma", e?.message || e);
    }
  }
  return bilan;
}

// ---- 🔧 LE RAPPEL D'ENTRETIEN ----
// Rend { bilan, notifications }. Le message au client n'écrit rien tant que
// WhatsApp ne l'a pas accepté ; la tâche, elle, ne dépend pas de WhatsApp.
async function rappelerLesEntretiens(admin, db, aujourdhui) {
  const liste = rappelsEntretienDuJour(db, aujourdhui);
  const bilan = { a_rappeler: liste.length, messages: 0, refuses: 0, taches: 0, rappels_jour: 0 };
  const notifications = [];
  if (!liste.length) return { bilan, notifications };
  const { cle, expediteurBrut } = configYCloud();
  const expediteur = numeroWhatsApp(expediteurBrut);
  for (const r of liste) {
    try {
      const ts = new Date().toISOString();
      const marque = {};
      if (r.whatsapp && cle && expediteur) {
        const envoi = await envoyerYCloud(cle, {
          from: expediteur, to: r.tel, type: "template",
          template: { name: r.envoi.modele, language: { code: LANGUE_MODELES }, components: [{ type: "body", parameters: r.envoi.variables.map((text) => ({ type: "text", text })) }] },
        });
        if (!envoi.ok) { bilan.refuses++; console.error("[rappels-du-matin] rappel d'entretien refusé", envoi.code_whatsapp, envoi.motif); }
        else {
          bilan.messages++;
          marque.whatsapp_le = aujourdhui;
          const ligneBase = ligneRappelEntretien({ id: randomUUID(), tel: r.tel, compte: r.compte, chantier: r.chantier, variables: r.envoi.variables, ts });
          const ligne = ligneBase ? { ...ligneBase, ...champsEnvoi(envoi) } : null;
          if (ligne) {
            const { error } = await admin.from("messages").insert({ id: ligne.id, data: ligne, updated_at: ts });
            if (error) console.error("[rappels-du-matin] rappel d'entretien : ligne du fil non écrite", error.message);
            const entete = (db.messages || []).find((m) => m.id === idEntete(cleConversation(r.tel)));
            const fiche = enteteApresRappel({ tel: r.tel, compte: r.compte, chantier: r.chantier, ts, entete });
            if (fiche) {
              const { error: e2 } = await admin.from("messages").upsert({ id: fiche.id, data: fiche, updated_at: ts });
              if (e2) console.error("[rappels-du-matin] rappel d'entretien : fiche légère non posée", e2.message);
            }
          }
        }
      } else if (r.whatsapp) {
        console.error("[rappels-du-matin] rappel d'entretien : WhatsApp non configuré sur le serveur");
      }
      if (r.tache) {
        // La fiche du responsable est RELUE juste avant, pour ne pas réécrire
        // une copie vieille de quelques secondes ni poser la tâche deux fois.
        const { data: frais } = await admin.from("users").select("id, data").eq("id", r.pour.id).maybeSingle();
        if (frais?.data && !tacheEntretienExiste(frais.data, r.chantier)) {
          const tache = tacheEntretien({ id: randomUUID(), chantier: r.chantier, aujourdhui });
          const data = { ...frais.data, taches: [...(frais.data.taches || []), tache], updated_at: ts };
          const { error: e3 } = await admin.from("users").update({ data, updated_at: ts }).eq("id", frais.id);
          if (e3) console.error("[rappels-du-matin] rappel d'entretien : tâche non posée", e3.message);
          else {
            bilan.taches++; marque.tache_le = aujourdhui; marque.tache_pour = frais.data.nom || ""; notifications.push(notificationTache({ pour: r.pour, chantier: r.chantier, tache }));
            // ✅ « B b » (14/10/2026) : l'avis WhatsApp de la tâche, à qui la porte.
            // Rien n'est écrit tant que WhatsApp n'a pas accepté ; un refus ne
            // touche ni la tâche ni le rappel du client.
            await avertirDeLaTache(admin, db, { ...frais.data, id: frais.id }, tache, bilan);
          }
        } else if (frais?.data) {
          marque.tache_le = aujourdhui; marque.tache_pour = frais.data.nom || "";
        }
      }
      // 🔔 Le matin même : une notification de plus à la personne désignée.
      if (r.jour && r.pour) {
        notifications.push(notificationRappelJour({ pour: r.pour, chantier: r.chantier }));
        bilan.rappels_jour++; marque.rappel_jour_le = aujourdhui;
      }
      if (marque.whatsapp_le || marque.tache_le || marque.rappel_jour_le) {
        const { data: fraisC } = await admin.from("clients_installes").select("id, data").eq("id", r.chantier.id).maybeSingle();
        // Une date changée entre-temps (entretien fait, reporté) : on ne
        // marque pas l'ancienne sur la nouvelle.
        if (fraisC?.data && String(fraisC.data.date_entretien || "").slice(0, 10) === String(r.chantier.date_entretien).slice(0, 10)) {
          const data = { ...chantierApresRappel({ ...fraisC.data, id: fraisC.id }, marque), updated_at: ts };
          const { error: e4 } = await admin.from("clients_installes").update({ data, updated_at: ts }).eq("id", fraisC.id);
          if (e4) console.error("[rappels-du-matin] rappel d'entretien : marque du chantier non posée", e4.message);
        }
      }
    } catch (e) {
      console.error("[rappels-du-matin] rappel d'entretien", e?.message || e);
    }
  }
  return { bilan, notifications };
}

// ---- ✅ L'AVIS WHATSAPP D'UNE TÂCHE AUTOMATIQUE ----
async function avertirDeLaTache(admin, db, membre, tache, bilan) {
  try {
    const avis = avisTacheEntretien(db, membre, tache);
    if (!avis) return;
    const { cle, expediteurBrut } = configYCloud();
    const expediteur = numeroWhatsApp(expediteurBrut);
    if (!cle || !expediteur) { console.error("[rappels-du-matin] avis de tâche : WhatsApp non configuré sur le serveur"); return; }
    const envoi = await envoyerYCloud(cle, {
      from: expediteur, to: avis.tel, type: "template",
      template: { name: MODELE_TACHE_ASSIGNEE, language: { code: LANGUE_MODELES }, components: [{ type: "body", parameters: avis.envoi.variables.map((text) => ({ type: "text", text })) }] },
    });
    if (!envoi.ok) { bilan.avis_tache_refuses = (bilan.avis_tache_refuses || 0) + 1; console.error("[rappels-du-matin] avis de tâche refusé", envoi.code_whatsapp, envoi.motif); return; }
    bilan.avis_tache = (bilan.avis_tache || 0) + 1;
    const ts = new Date().toISOString();
    const base = ligneAvisTache({ id: randomUUID(), tel: avis.tel, membre, tache, ts });
    if (!base) return;
    const ligne = { ...base, ...champsEnvoi(envoi) };
    const { error } = await admin.from("messages").insert({ id: ligne.id, data: ligne, updated_at: ts });
    if (error) console.error("[rappels-du-matin] avis de tâche : ligne du fil non écrite", error.message);
    const entete = (db.messages || []).find((m) => m.id === idEntete(cleConversation(avis.tel)));
    const fiche = enteteApresAvisTache({ tel: avis.tel, membre, ts, entete });
    if (fiche) {
      const { error: e2 } = await admin.from("messages").upsert({ id: fiche.id, data: fiche, updated_at: ts });
      if (e2) console.error("[rappels-du-matin] avis de tâche : fiche légère non posée", e2.message);
    }
  } catch (e) {
    console.error("[rappels-du-matin] avis de tâche", e?.message || e);
  }
}

// ---- ⭐ LA DEMANDE D'AVIS GOOGLE ----
// Rend { a_demander, envoyees, refusees }. Rien n'est écrit tant que
// WhatsApp n'a pas accepté ; refusée, on retente le lendemain.
async function demanderLesAvis(admin, db, aujourdhui) {
  // 🔕 Un client qui a dit STOP ne reçoit pas de demande d'avis (14/11/2026).
  const stop = numerosStop(db.messages);
  const liste = demandesAvisDuJour(db, aujourdhui).filter((r) => !stop.has(cleStop(r.tel)));
  const bilan = { a_demander: liste.length, envoyees: 0, refusees: 0 };
  if (!liste.length) return bilan;
  const { cle, expediteurBrut } = configYCloud();
  const expediteur = numeroWhatsApp(expediteurBrut);
  if (!cle || !expediteur) { console.error("[rappels-du-matin] demande d'avis : WhatsApp non configuré sur le serveur"); return bilan; }
  for (const r of liste) {
    try {
      const envoi = await envoyerYCloud(cle, {
        from: expediteur, to: r.tel, type: "template",
        template: { name: MODELE_DEMANDE_AVIS, language: { code: LANGUE_MODELES }, components: [{ type: "body", parameters: r.envoi.variables.map((text) => ({ type: "text", text })) }] },
      });
      if (!envoi.ok) { bilan.refusees++; console.error("[rappels-du-matin] demande d'avis refusée", envoi.code_whatsapp, envoi.motif); continue; }
      bilan.envoyees++;
      const ts = new Date().toISOString();
      const ligneBase = ligneDemandeAvis({ id: randomUUID(), tel: r.tel, compte: r.compte, chantier: r.chantier, variables: r.envoi.variables, ts });
      const ligne = ligneBase ? { ...ligneBase, ...champsEnvoi(envoi) } : null;
      if (ligne) {
        const { error } = await admin.from("messages").insert({ id: ligne.id, data: ligne, updated_at: ts });
        if (error) console.error("[rappels-du-matin] demande d'avis : ligne du fil non écrite", error.message);
        const entete = (db.messages || []).find((m) => m.id === idEntete(cleConversation(r.tel)));
        const fiche = enteteApresAvis({ tel: r.tel, compte: r.compte, chantier: r.chantier, ts, entete });
        if (fiche) {
          const { error: e2 } = await admin.from("messages").upsert({ id: fiche.id, data: fiche, updated_at: ts });
          if (e2) console.error("[rappels-du-matin] demande d'avis : fiche légère non posée", e2.message);
        }
      }
      // La marque sur le chantier : fiche RELUE juste avant.
      const { data: fraisC } = await admin.from("clients_installes").select("id, data").eq("id", r.chantier.id).maybeSingle();
      if (fraisC?.data) {
        const data = { ...chantierApresAvis({ ...fraisC.data, id: fraisC.id }, aujourdhui), updated_at: ts };
        const { error: e3 } = await admin.from("clients_installes").update({ data, updated_at: ts }).eq("id", fraisC.id);
        if (e3) console.error("[rappels-du-matin] demande d'avis : marque du chantier non posée", e3.message);
      }
    } catch (e) {
      console.error("[rappels-du-matin] demande d'avis", e?.message || e);
    }
  }
  return bilan;
}

// ---- 🎂 LES VŒUX D'ANNIVERSAIRE AUX EMPLOYÉS ----
// Rend { a_souhaiter, envoyes, refuses }. Rien n'est écrit tant que WhatsApp
// n'a pas accepté. Refusé (modèle pas encore approuvé…), il n'est pas
// retenté : la tournée ne passe qu'une fois par jour, et on ne souhaite pas
// un anniversaire en retard. Le refus part dans le journal Vercel.
async function souhaiterLesAnniversaires(admin, db, aujourdhui) {
  const liste = anniversairesDuJour(db, aujourdhui);
  const bilan = { a_souhaiter: liste.length, envoyes: 0, refuses: 0 };
  if (!liste.length) return bilan;
  const { cle, expediteurBrut } = configYCloud();
  const expediteur = numeroWhatsApp(expediteurBrut);
  if (!cle || !expediteur) { console.error("[rappels-du-matin] anniversaire : WhatsApp non configuré sur le serveur"); return bilan; }
  for (const r of liste) {
    try {
      const envoi = await envoyerYCloud(cle, {
        from: expediteur, to: r.tel, type: "template",
        template: { name: MODELE_ANNIVERSAIRE, language: { code: LANGUE_MODELES }, components: [{ type: "body", parameters: r.envoi.variables.map((text) => ({ type: "text", text })) }] },
      });
      if (!envoi.ok) { bilan.refuses++; console.error("[rappels-du-matin] anniversaire refusé", envoi.code_whatsapp, envoi.motif); continue; }
      bilan.envoyes++;
      const ts = new Date().toISOString();
      const ligneBase = ligneAnniversaire({ id: randomUUID(), tel: r.tel, employe: r.employe, variables: r.envoi.variables, ts });
      const ligne = ligneBase ? { ...ligneBase, ...champsEnvoi(envoi) } : null;
      if (ligne) {
        const { error } = await admin.from("messages").insert({ id: ligne.id, data: ligne, updated_at: ts });
        if (error) console.error("[rappels-du-matin] anniversaire : ligne du fil non écrite", error.message);
        const entete = (db.messages || []).find((m) => m.id === idEntete(cleConversation(r.tel)));
        const fiche = enteteApresAnniversaire({ tel: r.tel, employe: r.employe, ts, entete });
        if (fiche) {
          const { error: e2 } = await admin.from("messages").upsert({ id: fiche.id, data: fiche, updated_at: ts });
          if (e2) console.error("[rappels-du-matin] anniversaire : fiche légère non posée", e2.message);
        }
      }
    } catch (e) {
      console.error("[rappels-du-matin] anniversaire", e?.message || e);
    }
  }
  return bilan;
}

// ---- 🔧 LE SOLDE D'UNE POSE SEULE, 3 JOURS APRÈS LE PV ----
// Rend { bilan, notifications }. Le message au client : rien n'est écrit tant
// que WhatsApp ne l'a pas accepté ; refusé, on retente le lendemain (la
// marque `rappel_solde_le` n'est pas posée). La notification à
// l'administrateur part UNE fois (`rappel_solde_admin_le`). La dette est
// RELUE juste avant d'être marquée — et si le client a payé entre-temps, on
// ne marque rien de plus.
async function rappelerLesSoldesDePose(admin, db, aujourdhui) {
  const liste = soldesPoseDuJour(db, aujourdhui, { fmt, dFR });
  const bilan = { a_rappeler: liste.length, messages: 0, refuses: 0, alertes: 0 };
  const notifications = [];
  if (!liste.length) return { bilan, notifications };
  const { cle, expediteurBrut } = configYCloud();
  const expediteur = numeroWhatsApp(expediteurBrut);
  for (const r of liste) {
    try {
      const ts = new Date().toISOString();
      let clientParti = false;
      if (r.client && r.envoi && cle && expediteur) {
        const envoi = await envoyerYCloud(cle, {
          from: expediteur, to: r.tel, type: "template",
          template: { name: MODELE_RAPPEL_SOLDE, language: { code: LANGUE_MODELES }, components: [{ type: "body", parameters: r.envoi.variables.map((text) => ({ type: "text", text })) }] },
        });
        if (!envoi.ok) { bilan.refuses++; console.error("[rappels-du-matin] rappel du solde de pose refusé", envoi.code_whatsapp, envoi.motif); }
        else {
          bilan.messages++;
          clientParti = true;
          const ligneBase = ligneRappelSolde({ id: randomUUID(), tel: r.tel, compte: r.compte, dette: r.dette, variables: r.envoi.variables, ts });
          const ligne = ligneBase ? { ...ligneBase, ...champsEnvoi(envoi) } : null;
          if (ligne) {
            const { error } = await admin.from("messages").insert({ id: ligne.id, data: ligne, updated_at: ts });
            if (error) console.error("[rappels-du-matin] rappel du solde : ligne du fil non écrite", error.message);
            const entete = (db.messages || []).find((m) => m.id === idEntete(cleConversation(r.tel)));
            const fiche = enteteApresRappelSolde({ tel: r.tel, compte: r.compte, dette: r.dette, ts, entete });
            if (fiche) {
              const { error: e2 } = await admin.from("messages").upsert({ id: fiche.id, data: fiche, updated_at: ts });
              if (e2) console.error("[rappels-du-matin] rappel du solde : fiche légère non posée", e2.message);
            }
          }
        }
      } else if (r.client) {
        console.error("[rappels-du-matin] rappel du solde de pose : WhatsApp non configuré sur le serveur");
      }
      if (r.admin) {
        const n = fabriquerEnvoi({
          destinataires: idsAdmins(db, false),
          titre: "🔧 Solde de pose non réglé", texte: texteAlerteSolde({ ...r, client: clientParti }, { fmt, dFR }),
          ecran: "parc", tag: `solde-pose:${r.dette.id}`,
          cible: { ligne: r.chantier?.id },
        });
        if (n) { notifications.push(n); bilan.alertes++; }
      }
      if (clientParti || r.admin) {
        const { data: fraisD } = await admin.from("dettes").select("id, data").eq("id", r.dette.id).maybeSingle();
        if (fraisD?.data) {
          const data = { ...detteApresRappelSolde({ ...fraisD.data, id: fraisD.id }, aujourdhui, { client: clientParti, admin: r.admin }), updated_at: ts };
          const { error: e3 } = await admin.from("dettes").update({ data, updated_at: ts }).eq("id", fraisD.id);
          if (e3) console.error("[rappels-du-matin] rappel du solde : marque de la dette non posée", e3.message);
        }
      }
    } catch (e) {
      console.error("[rappels-du-matin] rappel du solde de pose", e?.message || e);
    }
  }
  return { bilan, notifications };
}

// ---- ⏳ LA RELANCE DE CONFIRMATION D'UN SALAIRE (31/10/2026) ----
// Rend { bilan, notifications }. Le WhatsApp : rien n'est écrit tant qu'il
// n'est pas accepté ; refusé (modèle pas encore approuvé…), il se retente le
// lendemain dans la fenêtre. La notification part une fois. La marque est
// posée sur la fiche de PAIE RELUE juste avant (seul CE virement change).
async function relancerLesConfirmationsSalaire(admin, db, aujourdhui) {
  const liste = relancesSalaireDuJour(db, aujourdhui, { fmt, dFR });
  const bilan = { a_relancer: liste.length, notifications: 0, envoyes: 0, refuses: 0 };
  const notifications = [];
  if (!liste.length) return { bilan, notifications };
  const { cle, expediteurBrut } = configYCloud();
  const expediteur = numeroWhatsApp(expediteurBrut);
  for (const r of liste) {
    try {
      let parti = false;
      if (r.whatsapp) {
        if (!cle || !expediteur) console.error("[rappels-du-matin] relance de salaire : WhatsApp non configuré sur le serveur");
        else {
          const envoi = await envoyerYCloud(cle, {
            from: expediteur, to: r.tel, type: "template",
            template: { name: MODELE_RELANCE_SALAIRE, language: { code: LANGUE_MODELES }, components: [{ type: "body", parameters: r.envoi.variables.map((text) => ({ type: "text", text })) }] },
          });
          if (!envoi.ok) { bilan.refuses++; console.error("[rappels-du-matin] relance de salaire refusée", envoi.code_whatsapp, envoi.motif); }
          else {
            parti = true; bilan.envoyes++;
            const ts = new Date().toISOString();
            const ligneBase = ligneRelanceSalaire({ id: randomUUID(), tel: r.tel, employe: r.employe, virement: r.virement, variables: r.envoi.variables, ts });
            if (ligneBase) {
              const ligne = { ...ligneBase, ...champsEnvoi(envoi) };
              const { error } = await admin.from("messages").insert({ id: ligne.id, data: ligne, updated_at: ts });
              if (error) console.error("[rappels-du-matin] relance de salaire : ligne du fil non écrite", error.message);
              const entete = (db.messages || []).find((m) => m.id === idEntete(cleConversation(r.tel)));
              const fiche = enteteApresRelanceSalaire({ tel: r.tel, employe: r.employe, ts, entete });
              if (fiche) {
                const { error: e2 } = await admin.from("messages").upsert({ id: fiche.id, data: fiche, updated_at: ts });
                if (e2) console.error("[rappels-du-matin] relance de salaire : fiche légère non posée", e2.message);
              }
            }
          }
        }
      }
      if (r.notifier) {
        const n = fabriquerEnvoi(notificationRelanceSalaire(r.employe, r.virement, { fmt, dFR }));
        if (n) { notifications.push(n); bilan.notifications++; }
      }
      if (r.notifier || parti) {
        const { data: lu } = await admin.from("paie").select("id, data").eq("id", r.employe.id).maybeSingle();
        if (lu?.data) {
          const ts = new Date().toISOString();
          const data = { ...paieApresRelance({ ...lu.data, id: lu.id }, r.virement.id, { le: aujourdhui, notif: r.notifier, whatsapp: parti }), updated_at: ts };
          const { error: e3 } = await admin.from("paie").update({ data, updated_at: ts }).eq("id", lu.id);
          if (e3) console.error("[rappels-du-matin] relance de salaire : marque non posée", e3.message);
        }
      }
    } catch (e) {
      console.error("[rappels-du-matin] relance de salaire", e?.message || e);
    }
  }
  return { bilan, notifications };
}
