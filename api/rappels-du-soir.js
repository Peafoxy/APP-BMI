// ============================================================
// api/rappels-du-soir.js — LA TOURNÉE DE 17 H (Vercel cron, 03/10/2026)
//
// Timo : « un message d'anniversaire… le jour J-1 à 17 h » → décision
// « 1b » : la VEILLE à 17 h, une notification à l'administrateur PRINCIPAL
// (« 🎂 Demain, c'est l'anniversaire de … ») ; les vœux eux-mêmes partent le
// jour même, à 7 h, du numéro BMI (api/rappels-du-matin.js).
// Lomé est à GMT+0 : « 0 17 * * * » = 17 h à Lomé.
// La règle vit dans src/lib/anniversaires.js (rappelVeilleAnniversaires) ;
// ici on ne fait que lire les tables et envoyer. Rien n'est écrit.
// Depuis « 1c » (le même jour), le rappel part AUSSI par WhatsApp sur le
// numéro de l'administrateur (modèle `rappel_anniversaire`).
// L'appel exige CRON_SECRET, comme la tournée du matin.
// 📅 12/10/2026 (« C a ») : la même tournée envoie au CHEF D'ÉQUIPE le
// rappel de l'installation du lendemain (modèle `rappel_installation`), du
// numéro BMI. La règle vit dans src/lib/affectationChantier.js
// (installationsDeDemain). Les deux rappels sont INDÉPENDANTS : pas
// d'anniversaire demain n'empêche pas le rappel d'installation.
// ============================================================
import { createClient } from "@supabase/supabase-js";
import { fabriquerEnvoi } from "../src/lib/rappels.js";
import { configurerWebPush, envoyerAuxPersonnes } from "./_push.js";
import { rappelVeilleAnniversaires, rappelWhatsAppVeille } from "../src/lib/anniversaires.js";
import { numeroWhatsApp, LANGUE_MODELES } from "../src/lib/whatsappModeles.js";
import { configYCloud, envoyerYCloud } from "./_ycloud.js";
import { lireTable } from "./_tables.js";
import { estSupprime } from "../src/lib/corbeille.js";
import { installationsDeDemain } from "../src/lib/affectationChantier.js";
import { rappelerLesRendezVous } from "./_rendezVous.js";
import { relancerLesConversations } from "./_relanceAssistant.js";
import { prevenirLesClientsAttente } from "./_attentesArticles.js";

const TABLES = ["users", "boutiques", "clients_installes", "ventes", "dettes"];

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
    // 🗑 La corbeille (chantiers, dettes, ventes) : le serveur lit les lignes brutes.
    for (const t of ["clients_installes", "ventes", "dettes"]) db[t] = (db[t] || []).filter((x) => !estSupprime(x));
    const aujourdhui = new Date().toISOString().slice(0, 10);
    // 🤖 Le filet de la relance de l'assistant (17/10/2026), à 14 h comme à
    // 17 h : les conversations arrivées à leur 20e heure que personne n'a
    // réveillées. Une relance en panne n'arrête pas la tournée.
    const relances_assistant = await relancerLesConversations(admin, { boutiques: db.boutiques, limite: 5, delaiIA: 20000 }).catch((e) => ({ relances: 0, pourquoi: e?.message || "erreur" }));
    // 🔔 Les articles attendus arrivés en stock : le client est prévenu (05/12/2026).
    // ⚠ À 14 h et à 17 h : la tournée de 14 h s'arrête plus bas, après les rendez-vous.
    const attentes_articles = await prevenirLesClientsAttente(admin, { boutiques: db.boutiques, limite: 30 }).catch((e) => ({ envoyes: 0, pourquoi: e?.message || "erreur" }));
    // 📅 LA TOURNÉE DE 14 H (12/10/2026, « C 14h la veille ») : les
    // rendez-vous de DEMAIN, et rien d'autre. Vercel l'appelle avec
    // ?tournee=rendez-vous ; l'heure sert de filet (sur l'offre gratuite,
    // l'appel part dans l'heure, jamais à la minute près) — avant 16 h,
    // c'est celle de 14 h.
    if (estTourneeRendezVous(req)) {
      const rendez_vous = await rappelerLesRendezVous(admin, db, aujourdhui, "veille");
      return res.status(200).json({ ok: true, jour: aujourdhui, tournee: "rendez-vous", rendez_vous, relances_assistant, attentes_articles });
    }
    // 📅 « C a » : le rappel de l'installation de demain, au chef d'équipe.
    const installations = await rappelerLesInstallations(db, aujourdhui);
    const rappel = rappelVeilleAnniversaires(db, aujourdhui);
    if (!rappel) return res.status(200).json({ ok: true, jour: aujourdhui, anniversaires_demain: 0, installations, relances_assistant, attentes_articles });
    // 🎂 « 1c » : le WhatsApp à l'administrateur part AVANT la notification
    // et sans dépendre d'elle (l'un en panne n'empêche pas l'autre).
    const whatsapp = await rappelerParWhatsApp(db, aujourdhui);
    if (!configurerWebPush()) return res.status(500).json({ error: "Notifications non configurées sur le serveur (VAPID_PRIVATE_KEY).", whatsapp, installations });
    const envoi = fabriquerEnvoi({ ...rappel, ecran: "users" });
    const bilan = envoi ? await envoyerAuxPersonnes(admin, [envoi]) : { appareils: 0, envoyes: 0, retires: 0 };
    return res.status(200).json({ ok: true, jour: aujourdhui, anniversaires_demain: 1, ...bilan, whatsapp, installations, relances_assistant, attentes_articles });
  } catch (e) {
    return res.status(500).json({ error: e?.message || "Erreur serveur" });
  }
}

// Le rappel par WhatsApp, du numéro BMI vers celui de l'administrateur.
// Rien n'est écrit dans la base (comme l'alerte conseiller) ; un refus part
// dans le journal Vercel.
async function rappelerParWhatsApp(db, aujourdhui) {
  const r = rappelWhatsAppVeille(db, aujourdhui);
  if (!r) return "aucun numéro";
  return envoyerDuNumeroBmi(r.tel, r.envoi, "rappel d'anniversaire");
}

// Les rappels d'installation de demain : un message par chef d'équipe et
// par chantier. Rien n'est écrit dans la base ; un refus part dans le
// journal Vercel (le modèle pas encore approuvé, par exemple).
async function rappelerLesInstallations(db, aujourdhui) {
  const bilan = { a_envoyer: 0, envoyes: 0 };
  for (const r of installationsDeDemain(db, aujourdhui)) {
    bilan.a_envoyer += 1;
    if (await envoyerDuNumeroBmi(r.tel, r.envoi, "rappel d'installation") === "envoyé") bilan.envoyes += 1;
  }
  return bilan;
}

// UN envoi d'un modèle du numéro BMI, pour les deux rappels du soir.
async function envoyerDuNumeroBmi(to, envoi, quoi) {
  const { cle, expediteurBrut } = configYCloud();
  const expediteur = numeroWhatsApp(expediteurBrut);
  if (!cle || !expediteur) { console.error("[rappels-du-soir] WhatsApp non configuré sur le serveur"); return "non configuré"; }
  try {
    const r = await envoyerYCloud(cle, {
      from: expediteur, to, type: "template",
      template: { name: envoi.modele, language: { code: LANGUE_MODELES }, components: [{ type: "body", parameters: envoi.variables.map((text) => ({ type: "text", text })) }] },
    });
    if (!r.ok) { console.error(`[rappels-du-soir] ${quoi} refusé`, r.code_whatsapp, r.motif); return "refusé"; }
    return "envoyé";
  } catch (e) {
    console.error(`[rappels-du-soir] ${quoi}`, e?.message || e);
    return "erreur";
  }
}

// La tournée de 14 h : le paramètre de l'appel, ou à défaut l'heure (avant
// 16 h à Lomé, GMT+0). Celle de 17 h n'envoie jamais les rendez-vous.
export function estTourneeRendezVous(req, maintenant = new Date()) {
  let t = "";
  try { t = new URL(req?.url || "", "http://x").searchParams.get("tournee") || ""; } catch { t = ""; }
  if (t) return t === "rendez-vous";
  return maintenant.getUTCHours() < 16;
}
