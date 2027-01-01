// ============================================================
// api/_marqueEnvoi.js — LE REPÈRE « BMI A ÉCRIT À CE NUMÉRO » (31/12/2026)
//
// Timo, deux captures : après une campagne de vœux, des clients répondent
// « 🙏 » ou « mes vœux réciproques » et l'assistant leur répond, avec même
// sa présentation complète. Cause : la ligne de la campagne était écrite dans
// la base par un NAVIGATEUR, par paquets, plusieurs dizaines de secondes après
// l'envoi — le serveur croyait la conversation neuve.
//
// Ici le SERVEUR note l'heure, au moment où WhatsApp accepte le message, sur la
// fiche légère de la conversation (`wa_envoi_bmi_le`). L'assistant la lit comme
// un mot de BMI (lib/assistantWhatsapp.js : ligneDuRepere).
//
// ⚠ Ne lève JAMAIS : un repère qui n'a pas pu s'écrire ne doit pas faire croire
// qu'un message n'est pas parti. Jamais un texte, jamais un secret : une heure.
// ⚠ Une conversation à la corbeille n'est pas ressuscitée.
// ============================================================
import { construireEntete, idEntete } from "../src/lib/whatsappConversations.js";
import { estSupprime } from "../src/lib/corbeille.js";

export async function marquerEnvoiBmi(admin, cle, tel, ts = new Date().toISOString()) {
  try {
    const k = String(cle || "");
    if (!k || !admin) return false;
    const id = idEntete(k);
    const { data } = await admin.from("messages").select("id, data").eq("id", id).maybeSingle();
    const avant = data ? { ...(data.data || {}), id } : null;
    if (avant && estSupprime(avant)) return false;
    const fiche = avant
      ? { ...avant, wa_envoi_bmi_le: [String(avant.wa_envoi_bmi_le || ""), ts].sort().pop() }
      : construireEntete({ cle: k, tel: String(tel || k), derniere: ts, envoi_bmi_le: ts });
    if (!fiche) return false;
    const { error } = await admin.from("messages").upsert({ id, data: fiche, updated_at: ts });
    if (error) { console.error("[marqueEnvoi] repère non écrit", error.message); return false; }
    return true;
  } catch (e) {
    console.error("[marqueEnvoi]", e?.message || e);
    return false;
  }
}

// Le repère d'une conversation, relu sur la base (la fiche légère, rien d'autre).
export async function lireFiche(admin, cle) {
  try {
    const k = String(cle || "");
    if (!k) return null;
    const { data } = await admin.from("messages").select("id, data").eq("id", idEntete(k)).maybeSingle();
    return data ? { ...(data.data || {}), id: data.id } : null;
  } catch { return null; }
}
