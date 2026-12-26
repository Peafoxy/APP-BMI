// ============================================================
// lib/sauvegardeFichier.js — LE FICHIER de sauvegarde : compact, compressé, relu dans les deux formats.
// Règle pure, SANS import (lue par le banc sous Node comme par le navigateur).
// ============================================================
// 💾 (25/12/2026, Timo : « la sauvegarde grandit à tout moment, est-il possible de la maîtriser ? » → « A + B + C »)
//  A. aucune mise en forme (le fichier aéré pesait un tiers de plus pour rien) ;
//  B. compression gzip (`.json.gz`) quand le navigateur sait la faire, sinon le JSON compact tel quel ;
//  C. la sauvegarde AUTOMATIQUE (fichier du jour, dossier horaire) ne porte plus les conversations WhatsApp
//     (les deux tiers du poids : elles existent déjà chez WhatsApp et chez YCloud) — jamais la messagerie interne.
//     ⚠ Une RESTAURATION ne les efface donc JAMAIS : le fichier le dit (`_sans_whatsapp`) et les lignes WhatsApp
//     d'aujourd'hui sont gardées telles quelles. L'export manuel « complet » et les copies de sécurité d'avant
//     restauration / réinitialisation gardent TOUT.
export const CANAUX_WHATSAPP = ["whatsapp", "whatsapp_entete"];
export const estLigneWhatsapp = (m) => !!m && CANAUX_WHATSAPP.includes(m.canal);

export function sansWhatsapp(donnees) {
  return { ...donnees, messages: (donnees.messages || []).filter((m) => !estLigneWhatsapp(m)), _sans_whatsapp: true };
}

// Après lecture d'un fichier « sans WhatsApp » : les messages internes du fichier + les lignes WhatsApp D'AUJOURD'HUI
// (`messagesActuels` = la corbeille comprise). Un fichier complet n'est pas touché.
export function rattacherWhatsapp(donnees, messagesActuels) {
  if (!donnees || !donnees._sans_whatsapp) return donnees;
  const { _sans_whatsapp, ...reste } = donnees;
  return { ...reste, messages: [...(donnees.messages || []).filter((m) => !estLigneWhatsapp(m)), ...(messagesActuels || []).filter(estLigneWhatsapp)] };
}

export const texteSauvegarde = (donnees) => JSON.stringify(donnees);

// gzip si le navigateur sait (Chrome, Edge, Android récents) ; sinon null et l'appelant garde le texte.
export async function compresserTexte(texte) {
  if (typeof CompressionStream === "undefined") return null;
  try {
    const flux = new Blob([texte]).stream().pipeThrough(new CompressionStream("gzip"));
    return new Uint8Array(await new Response(flux).arrayBuffer());
  } catch { return null; }
}

const estGzip = (o) => o.length > 2 && o[0] === 0x1f && o[1] === 0x8b;

// Lit un fichier de sauvegarde, compressé ou non (les anciens `.json` restent valables). Lève si illisible.
export async function lireFichierSauvegarde(buffer) {
  const octets = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let texte;
  if (estGzip(octets)) {
    if (typeof DecompressionStream === "undefined") throw new Error("Ce navigateur ne sait pas ouvrir un fichier compressé.");
    const flux = new Blob([octets]).stream().pipeThrough(new DecompressionStream("gzip"));
    texte = await new Response(flux).text();
  } else {
    texte = new TextDecoder("utf-8").decode(octets);
  }
  return JSON.parse(texte);
}
