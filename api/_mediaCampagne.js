// ============================================================
// api/_mediaCampagne.js — 📣 DÉPOSER L'IMAGE D'UNE CAMPAGNE (25/12/2026)
//
// Timo : « un message de masse avec image pour toute personne ayant son
// numéro dans BMI ». L'image est déposée UNE fois chez WhatsApp pour toute la
// campagne : on rend son numéro, que chaque message cite dans l'EN-TÊTE IMAGE
// du modèle. ⚠ Rien n'est rangé chez nous (décision du 20/09/2026) : le
// numéro vit 30 jours chez WhatsApp ; le lendemain, on rechoisit l'image.
// ⚠ L'administrateur PRINCIPAL seul, jamais un compte de formation, revérifié
// ICI. Ce n'est pas une fonction à part (le « _ ») : douze au plus chez Vercel,
// api/whatsapp.js l'appelle quand la demande porte `action: "media_campagne"`.
// ============================================================
import { createClient } from "@supabase/supabase-js";
import { estAdminPrincipalActif, estCompteFormation } from "../src/lib/espace.js";
import { configYCloud, televerserYCloud } from "./_ycloud.js";
import { numeroWhatsApp } from "../src/lib/whatsappModeles.js";
import { critiqueImageCampagne, TAILLE_MAX_IMAGE_CAMPAGNE } from "../src/lib/campagneMasse.js";

export async function deposerImageCampagne(req, res) {
  const { jeton, image } = req.body || {};
  if (!jeton) return res.status(401).json({ error: "Reconnectez-vous." });
  const { cle, expediteurBrut } = configYCloud();
  const expediteur = numeroWhatsApp(expediteurBrut);
  if (!cle || !expediteur) return res.status(500).json({ error: "WhatsApp n'est pas encore configuré sur le serveur." });
  const url = process.env.VITE_SUPABASE_URL;
  const cleService = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !cleService) return res.status(500).json({ error: "Serveur mal configuré" });
  const admin = createClient(url, cleService, { auth: { persistSession: false } });
  try {
    const { data: auth, error: errAuth } = await admin.auth.getUser(jeton);
    if (errAuth || !auth?.user?.email) return res.status(401).json({ error: "Session expirée. Reconnectez-vous." });
    const id = auth.user.email.split("@")[0];
    const { data: fiche, error: errFiche } = await admin.from("users").select("data").eq("id", id).limit(1);
    if (errFiche) throw errFiche;
    const compte = fiche && fiche[0] ? { ...(fiche[0].data || {}), id } : null;
    if (!compte || !estAdminPrincipalActif(compte)) return res.status(403).json({ error: "Les campagnes sont réservées à l'administrateur principal." });
    const { data: bqs, error: errBq } = await admin.from("boutiques").select("data");
    if (errBq) throw errBq;
    const boutiques = (bqs || []).map((b) => b.data || {});
    if (estCompteFormation({ users: [compte], boutiques }, compte)) return res.status(403).json({ error: "Espace formation : aucune vraie campagne ne part d'ici." });
    const octets = Buffer.from(String(image?.donnees || ""), "base64");
    const piece = { nom: String(image?.nom || "image").slice(0, 120), mime: String(image?.mime || ""), taille: octets.length, octets };
    if (octets.length > TAILLE_MAX_IMAGE_CAMPAGNE + 1024) return res.status(413).json({ error: "Image trop lourde (3 Mo au plus)." });
    const refus = critiqueImageCampagne(piece);
    if (refus) return res.status(400).json({ error: refus });
    const depot = await televerserYCloud(cle, expediteur, piece);
    if (!depot.ok) return res.status(502).json({ error: depot.motif, statut_whatsapp: depot.statut_whatsapp, code_whatsapp: depot.code_whatsapp });
    return res.status(200).json({ ok: true, media_id: depot.id });
  } catch (e) {
    return res.status(500).json({ error: e?.message || "Erreur serveur" });
  }
}
