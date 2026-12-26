// ============================================================
// lib/abandonLot.js — LE FILET : ABANDONNER UN GESTE QUE LE SERVEUR REFUSE
//
// Vague 3, étape 1 (04/09/2026). Les écritures d'un même geste partent en
// UN lot, tout ou rien. Quand le serveur en refuse une (règle de sécurité),
// le lot entier reste en attente — et, comme l'ordre des opérations sur un
// même enregistrement doit être préservé, tout ce qui touche ces
// enregistrements ensuite attend aussi. Avec les verrous de rôle qui
// arrivent, un appareil en retard de version ou un geste contourné peut
// coincer ainsi toute une journée de travail derrière lui.
//
// Ce module calcule, sans rien toucher, ce qu'« abandonner ce geste » veut
// dire : quelles opérations retirer de la file, et comment remettre la copie
// locale dans l'état d'AVANT le geste. Pur, rejoué par le banc ; c'est
// sync.js qui l'applique.
// ============================================================

const cleDe = (op) => `${op.table}:${op.id}`;

// ops   : la file d'attente, dans l'ordre (seq croissant) ;
// refus : { lot, cles } — le lot refusé et/ou les enregistrements visés.
// Retourne :
//   seqs          : les opérations à retirer de la file ;
//   restaurations : par enregistrement, l'état à remettre en local
//                   (base = la version d'avant le geste ; null = la ligne
//                   n'existait pas, on l'efface) ;
//   aRetelecharger: les tables dont il faut relire le serveur (une
//                   suppression locale n'a pas gardé la version d'avant).
export function planAbandon(ops, refus) {
  const cles = new Set(refus?.cles || []);
  for (const op of ops || []) {
    if (refus?.lot && op.lot === refus.lot) cles.add(cleDe(op));
  }
  // Tout ce qui touche ces enregistrements, dans l'ordre : le geste refusé
  // ET ce qui a été fait dessus après (qui attendait derrière lui).
  const touches = (ops || []).filter((op) => cles.has(cleDe(op))).sort((a, b) => a.seq - b.seq);
  const seqs = touches.map((op) => op.seq);
  const restaurations = [];
  const aRetelecharger = new Set();
  const vues = new Set();
  for (const op of touches) {
    const cle = cleDe(op);
    if (vues.has(cle)) continue; // seule la PREMIÈRE opération connaît l'état d'avant
    vues.add(cle);
    if (op.op === "upsert") {
      restaurations.push({ table: op.table, id: op.id, base: op.base || null });
    } else {
      // Une suppression locale n'a pas gardé la ligne : le serveur la rendra.
      aRetelecharger.add(op.table);
    }
  }
  return { seqs, restaurations, aRetelecharger: [...aRetelecharger], cles: [...cles] };
}

// Le texte montré avant de confirmer — nomme ce qui va être retiré.
export function resumeAbandon(refus, plan) {
  const nb = plan.seqs.length;
  const suites = nb - (plan.cles.length ? Math.min(nb, plan.cles.length) : 0);
  return `Abandonner le geste refusé par le serveur (${(refus?.tables || []).join(" + ") || "?"}) ?\n\n`
    + `Motif du serveur : ${refus?.motif || "—"}\n\n`
    + `${nb} opération(s) seront retirées de la file d'attente${suites > 0 ? ` (dont ${suites} faite(s) ensuite sur les mêmes enregistrements)` : ""}, `
    + `et cet appareil reviendra à l'état d'AVANT le geste. Le reste de la file partira normalement.\n\n`
    + `Ce qui a été refusé ne sera PAS enregistré — ni ici, ni au serveur.`;
}

// ⚠⚠ UNE VENTE ÉCRITE PAR L'APPAREIL D'UN CLIENT (23/10/2026, capture Timo,
// compte KLOMEGAN : « role_client_ne_cree_pas_de_vente »). La base refuse à un
// client TOUTE écriture d'une vente — même la mise à jour, puisqu'un upsert
// passe par la création. Le rattrapage des commissions (App.jsx) et la
// signature du PV (EspaceClient) en écrivaient une : tout le lot restait
// coincé. On retire de la file ces ventes, et le mot au parrain du même lot
// (un compte de BMI le reposera en débloquant). Le reste — le chantier
// réceptionné, le journal — part. Seulement si la session est celle d'un client.
export const DEBUT_MOT_PARRAIN = "🎉 Bonne nouvelle ! L'installation de votre filleul";
export function ventesRefuseesAuClient(ops, role) {
  if (role !== "client") return [];
  const lots = new Set((ops || []).filter((op) => op?.table === "ventes" && op.lot).map((op) => op.lot));
  return (ops || []).filter((op) => op?.table === "ventes"
    || (op?.op !== "delete" && op?.table === "messages" && lots.has(op.lot) && String(op.data?.texte || "").startsWith(DEBUT_MOT_PARRAIN)))
    .map((op) => op.seq);
}

// ⚠ UN DEVIS CORRIGÉ ACCEPTÉ DEPUIS LE TÉLÉPHONE DU CLIENT (16/11/2026) :
// avant le correctif, ce geste écrivait aussi la DETTE et les FRAIS du
// chantier — que la base refuse à un client ; tout le lot restait coincé. On
// reconnaît le lot à son message (« Le client ACCEPTE le devis corrigé ») et
// on en retire ces deux écritures : l'accord et la signature partent, la dette
// et le chantier suivront sur l'appareil d'un administrateur.
export const DEBUT_ACCORD_CORRIGE = "✅ Le client ACCEPTE le devis corrigé";
export function suitesRefuseesAuClient(ops, role) {
  if (role !== "client") return [];
  const lots = new Set((ops || []).filter((op) => op?.op !== "delete" && op?.table === "messages" && op.lot
    && String(op.data?.texte || "").startsWith(DEBUT_ACCORD_CORRIGE)).map((op) => op.lot));
  return (ops || []).filter((op) => lots.has(op?.lot) && (op.table === "dettes" || op.table === "clients_installes")).map((op) => op.seq);
}

// ⚠⚠ LES EFFACEMENTS PARASITES D'UN PAIEMENT DE PART D'INSTALLATION
// (07/10/2026, capture Timo : ANGELE, « 538 opération(s) n'arrivent pas »).
// `construirePaiementPrime` remplaçait la liste des messages par les deux
// nouveaux : le geste emportait un effacement de CHAQUE message de
// l'appareil. Le serveur l'a refusé (lot trop grand), rien n'est perdu chez
// lui — mais la file d'attente garde ces effacements. On les reconnaît à
// leur signature EXACTE : un lot qui porte la ligne de journal d'un paiement
// de part d'installation ne peut JAMAIS effacer un message. Le paiement
// lui-même (dépense, chantier, journal, messages nouveaux) reste et part.
export const JOURNAUX_PAIEMENT_PRIME = [/^Part d'installation payée/, /^Prime d'installation validée et payée/];
export function suppressionsParasitesDePrime(ops) {
  const lots = new Set();
  for (const op of ops || []) {
    if (op?.op === "delete" || !op?.lot) continue;
    if (op.table === "audits" && JOURNAUX_PAIEMENT_PRIME.some((r) => r.test(String(op.data?.action || "")))) lots.add(op.lot);
    // …ou le chantier lui-même : une ligne de l'équipe qui PASSE à « payée »
    // dans ce lot (même si le journal a un autre libellé).
    if (op.table === "clients_installes" && Array.isArray(op.data?.equipe)) {
      const avant = new Map((op.base?.equipe || []).filter(Boolean).map((e) => [e.user_id, e]));
      if (op.data.equipe.some((e) => e && e.paye && !(avant.get(e.user_id) || {}).paye)) lots.add(op.lot);
    }
  }
  return (ops || []).filter((op) => op?.op === "delete" && op.table === "messages" && lots.has(op.lot)).map((op) => op.seq);
}

// ⚠⚠ LES EFFACEMENTS D'UN DEVIS CORRIGÉ ET RENVOYÉ (20/10/2026, capture Timo,
// compte d'un gérant : « Effacer une conversation WhatsApp : réservé à
// l'administrateur principal »). « Modifier et renvoyer » effaçait les
// messages qui citent le devis, y compris la ligne « 📲 Envoyé du numéro
// BMI » de 📲 WhatsApp : la base refuse, tout le lot reste coincé (défaut
// réparé : messagesApresCorrectionDevis, lib/whatsappConversations.js).
// Un effacement en file ne garde pas la ligne effacée : on ne sait plus si
// c'était une ligne WhatsApp. On reconnaît donc le LOT : il porte un compte
// dont un devis voit son nombre de corrections MONTER (marquerModification).
// Les effacements de messages de ce lot sont retirés de la file — la
// correction du devis, le journal et les nouvelles lignes partent ; au pire,
// une demande de modification interne déjà traitée reste dans le fil.
export function suppressionsParasitesDeCorrection(ops) {
  const lots = new Set();
  for (const op of ops || []) {
    if (op?.op !== "upsert" || op.table !== "users" || !op.lot || !Array.isArray(op.data?.devis)) continue;
    const avant = new Map((op.base?.devis || []).filter(Boolean).map((d) => [d.id, Number(d.nb_modifications || 0)]));
    if (op.data.devis.some((d) => d && avant.has(d.id) && Number(d.nb_modifications || 0) > avant.get(d.id))) lots.add(op.lot);
  }
  return (ops || []).filter((op) => op?.op === "delete" && op.table === "messages" && lots.has(op.lot)).map((op) => op.seq);
}

// …et le CHANTIER de ce lot portait `retenue_outil` / `montant_verse` sur la
// ligne du technicien : le serveur les refuse au vendeur et au gérant (« réservé
// à l'administrateur »). On les retire de la ligne en attente — le paiement
// (payé, date, dépense) part tel quel. ⚠ Seulement là où la version d'AVANT
// (`base`, ce que le serveur a) ne les portait pas : une ligne déjà payée par
// l'administrateur les garde, sinon les retirer serait à son tour un
// changement refusé. Rend [{ seq, data, retires }] à réécrire.
const CHAMPS_REFUSES = ["retenue_outil", "montant_verse"];
export function chantiersARedresserDePrime(ops) {
  const out = [];
  for (const op of ops || []) {
    if (op?.op !== "upsert" || op.table !== "clients_installes" || !Array.isArray(op.data?.equipe)) continue;
    const avant = new Map((op.base?.equipe || []).filter(Boolean).map((e) => [e.user_id, e]));
    const retires = [];
    const equipe = op.data.equipe.map((e) => {
      if (!e) return e;
      const b = avant.get(e.user_id) || {};
      const aRetirer = CHAMPS_REFUSES.filter((k) => k in e && !(k in b));
      if (!aRetirer.length) return e;
      const r = { ...e };
      for (const k of aRetirer) delete r[k];
      retires.push({ user_id: e.user_id, champs: aRetirer });
      return r;
    });
    if (retires.length) out.push({ seq: op.seq, data: { ...op.data, equipe }, retires });
  }
  return out;
}


// 👁 25/12/2026 (DJEDJE, technicien : « new row violates … wa_conversations_visibles », la même ligne renvoyée
// toutes les minutes). Une conversation WhatsApp qu'un employé a ouverte puis qui a été CONFIÉE à un collègue ne
// lui est plus lisible : sa marque « lu » (`lu_par`) posée sur un message D'UN AUTRE est refusée pour toujours.
// Ce n'est qu'une marque de lecture — rien d'argent, rien dit au client : on la retire de la file au lieu de
// coincer l'appareil. Seulement : table des messages, canal WhatsApp, ligne qui EXISTE déjà (op.base) et écrite
// par quelqu'un d'autre que ce compte. Une ligne qu'il a écrite lui-même n'est jamais concernée.
export function marqueDeLectureRefusee(op, moiId) {
  if (!op || op.table !== "messages" || op.op !== "upsert" || !op.base || !op.data) return false;
  if (op.data.canal !== "whatsapp") return false;
  const de = String(op.data.de_id || "");
  return !!moiId && de !== moiId;
}

// 🗑 25/12/2026 (Timo : « abandonne-les toute seule ») : toute ligne de 📲 WhatsApp que la règle des conversations
// confiées (`wa_conversations_visibles`) refuse, seule dans son enregistrement. Une ligne de ce canal est
// écrite APRÈS l'envoi au client (jamais avant) : ce qui se perd, c'est la trace dans le fil, jamais un message
// ni un geste d'argent. On la retire de la file au lieu de coincer l'appareil ; l'application le dit dans la console.
export function ligneWhatsappRefusee(op, motif) {
  if (!op || op.table !== "messages" || op.op !== "upsert" || !op.data) return false;
  if (op.data.canal !== "whatsapp" && op.data.canal !== "whatsapp_entete") return false;
  return /wa_conversations_visibles/.test(String(motif || ""));
}
