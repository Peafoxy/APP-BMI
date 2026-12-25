// ============================================================
// api/_stopAuto.js — 🔕 « STOP » RECONNU TOUT SEUL (25/12/2026)
//
// Appelé par l'adresse d'arrivée (whatsapp-entrant.js) AVANT l'assistant, pour
// chaque message de client. La règle vit dans lib/stopAuto.js : le MOT STOP
// seul, une publicité partie vers ce numéro dans les 5 derniers jours. Alors :
// le numéro passe en 🔕 (la même ligne que le geste à la main, que les trois
// barrières lisent déjà), une réponse de confirmation part (sans publicité,
// dans la fenêtre de 24 h que le client vient d'ouvrir), et l'assistant se tait
// pour ce message. Sinon : `{ recu: false }`, c'est une discussion normale.
// ⚠ Rien n'est écrit si la base refuse : le client reste entendu, une personne
// verra « STOP » dans le fil. Ce n'est pas une fonction à part (le « _ »).
// ============================================================
import { stopApresPub, lignesStopAuto, TEXTE_STOP_RECU } from "../src/lib/stopAuto.js";
import { numeroEnStopSurLaBase } from "./_tables.js";
import { configYCloud, envoyerYCloud, corpsTexte } from "./_ycloud.js";
import { numeroWhatsApp } from "../src/lib/whatsappModeles.js";

export async function traiterStopAuto({ admin, fil, ligne, from, cle, nom }) {
  if (!stopApresPub({ fil, ligne })) return { recu: false };
  // Déjà en 🔕 : rien à écrire, mais pas une discussion pour l'assistant non plus.
  if (await numeroEnStopSurLaBase(admin, from)) return { recu: true, deja: true, confirme: false };
  const ts = new Date(Math.max(Date.now(), Date.parse(ligne.ts) + 1000)).toISOString();
  // La confirmation d'abord (le client vient d'écrire : on est dans la fenêtre) ;
  // un refus de WhatsApp n'empêche JAMAIS d'enregistrer le STOP.
  let confirme = false;
  try {
    const { cle: cleYCloud, expediteurBrut } = configYCloud();
    const expediteur = numeroWhatsApp(expediteurBrut), destinataire = numeroWhatsApp(from);
    if (cleYCloud && expediteur && destinataire) {
      const r = await envoyerYCloud(cleYCloud, corpsTexte(expediteur, destinataire, TEXTE_STOP_RECU));
      confirme = !!r.ok;
      if (!r.ok) console.error("[stop-auto] confirmation refusée", r.code_whatsapp, r.motif);
    }
  } catch (e) {
    console.error("[stop-auto] confirmation", e?.message || e);
  }
  const { stop, note } = lignesStopAuto({ cle, tel: String(from), nom, ts, confirme });
  if (!stop) return { recu: false };
  const { error: errStop } = await admin.from("messages").upsert({ id: stop.id, data: stop, updated_at: ts });
  if (errStop) { console.error("[stop-auto] 🔕 non posé", errStop); return { recu: false }; }
  const { error: errNote } = await admin.from("messages").insert({ id: note.id, data: note, updated_at: ts });
  if (errNote) console.error("[stop-auto] note du fil non posée", errNote);
  return { recu: true, confirme };
}
