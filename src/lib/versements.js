// ============================================================
// lib/versements.js — LE VERSEMENT DES FONDS PAR LES BOUTIQUES
//
// Demande Timo (09/09/2026) : « le versement des fonds par les vendeurs et
// gérants ». Décisions, mot pour mot :
//   • destinations : « Chez le DG », « BANQUE », « Chez le comptable » ;
//   • BANQUE : le nom de la banque et le numéro de bordereau sont saisis ;
//   • validation : BANQUE et Chez le DG → le DG, c'est-à-dire
//     l'ADMINISTRATEUR PRINCIPAL ; Chez le comptable → le comptable, avec
//     son pointage « ✅ Encaissé » habituel ;
//   • le gérant (et l'admin) versent — pas le vendeur (décision du même
//     jour) ; versement libre (pas imposé à la clôture).
//
// UNE règle, pure (le banc l'exerce) : un versement est une DÉPENSE de la
// boutique (catégorie « Versement de fonds », espèces) qui porte le détail
// dans `versement` ; pour « Chez le comptable », une ENTRÉE miroir (montant
// négatif, convention déjà en place) est posée dans la caisse du comptable,
// liée par `versement_id` — c'est elle que le comptable pointe.
// ============================================================
import { nouvelleDepense, nouveauMessage, uid, fmt, dFR, heureCourte, today } from "./core.js";
import { CATEGORIE_VERSEMENT, CATEGORIE_FONDS_CAISSE, horsVersements, estMoyenMobile, mobileParMoyen, caisseDeVente, estRemiseTiroir, remiseTiroirRecue } from "./constants.js";
import { compteDansLaCaisse } from "./validationDepenses.js";
import { versEcran } from "./cibleNotification.js";

// La catégorie vit dans constants.js (lue aussi par le journal comptable) :
// importée ET réexportée — jamais `export { x } from` seul (piège connu).
export { CATEGORIE_VERSEMENT, CATEGORIE_FONDS_CAISSE, horsVersements };
export const DEST_DG = "Chez le DG";
export const DEST_BANQUE = "BANQUE";
export const DEST_COMPTABLE = "Chez le comptable";
export const DESTINATIONS_VERSEMENT = [DEST_DG, DEST_BANQUE, DEST_COMPTABLE];
// ---- 📱 D'OÙ PART L'ARGENT (Timo, 21/09/2026 : « si on a des pastilles
// mix/flooz, le versement se fera comment ? ») ----
// Le versement ne change pas de règle : c'est le MÊME geste, avec une case de
// plus. `source` est le moyen de paiement du compte qui se vide — les espèces
// du tiroir (comme avant, et c'est le défaut), ou un compte mobile.
// ⚠ C'est ce qui rend la chose sans risque : un versement est DÉJÀ écrit
// comme une dépense qui porte son moyen de paiement. En laissant ce moyen
// porter « Mobile Money (Flooz) » au lieu d'« Espèces », la sortie ne touche
// PAS le tiroir (`sortDuTiroir` ne connaît que les billets) et descend le
// solde du compte mobile. Rien d'autre à inventer.
export const SOURCE_ESPECES = "Espèces";
// Une destination qui n'a de sens QUE pour un compte mobile : le retrait au
// guichet. L'argent quitte T-Money et devient des billets dans le tiroir.
// Sans elle, un retrait en liquide serait impossible à enregistrer.
export const DEST_TIROIR = "Le tiroir de la boutique";
// ⚠ Timo (09/09/2026) : « on va restreindre le versement au vendeur pour le
// moment… c'est au gérant de faire le versement ». Serveur : securite-11.
export const ROLES_VERSEMENT = ["gerant", "admin"];
// La caisse « Chez le comptable » est RÉELLE et n'a pas de jumelle : un
// compte de formation ne la voit jamais (règle du mur formation / réel).
export const destinationsPour = (enFormation, source = SOURCE_ESPECES) => {
  const base = enFormation ? DESTINATIONS_VERSEMENT.filter((d) => d !== DEST_COMPTABLE) : DESTINATIONS_VERSEMENT;
  // « Le tiroir de la boutique » n'existe que pour un compte mobile : on ne
  // verse pas le tiroir dans lui-même.
  return estMoyenMobile(source) ? [...base, DEST_TIROIR] : base;
};
// Toutes les destinations possibles, sources mobiles comprises — c'est cette
// liste que le contrôle de forme regarde, jamais DESTINATIONS_VERSEMENT seul.
export const TOUTES_DESTINATIONS = [...DESTINATIONS_VERSEMENT, DEST_TIROIR];

// Le versement est-il bien formé ? Renvoie le motif du refus, ou "".
// ⚠ Timo (09/09/2026, deuxième idée) : plus de « recette du … au … ». À la
// place, l'application ATTEND un montant (fondsAVerser) ; si le montant
// versé est différent, une justification est obligatoire.
export const montantDifferent = (montant, attendu) => Math.round(Number(montant) || 0) !== Math.round(Number(attendu) || 0);
export const messageJustification = (attendu) => `Justifiez pourquoi le montant n'est pas ${fmt(Math.round(Number(attendu) || 0))}`;

export function critiqueVersement({ montant, destination, banque, bordereau, attendu, note, source = SOURCE_ESPECES }) {
  const m = Number(montant);
  if (!Number.isFinite(m) || m <= 0) return "Indiquez le montant versé (supérieur à zéro).";
  if (!TOUTES_DESTINATIONS.includes(destination)) return "Choisissez la destination : Chez le DG, BANQUE ou Chez le comptable.";
  // ⚠ Revérifié DANS la règle, pas seulement dans la liste de l'écran : on ne
  // verse pas le tiroir dans lui-même.
  if (destination === DEST_TIROIR && !estMoyenMobile(source)) return "« Le tiroir de la boutique » n'est possible qu'en partant d'un compte mobile (Flooz, Mixx/T-Money).";
  if (destination === DEST_BANQUE) {
    if (!String(banque || "").trim()) return "Indiquez le nom de la banque.";
    if (!String(bordereau || "").trim()) return "Indiquez le numéro du bordereau de versement.";
  }
  if (attendu !== undefined && attendu !== null && montantDifferent(m, attendu) && !String(note || "").trim()) return messageJustification(attendu);
  return "";
}

// « Versement du 09/09/2026 » — chez le DG et le comptable, jamais un intervalle.
// 💸 Le versement d'UNE vente ou d'UN règlement (09/10/2026) dit d'où vient
// l'argent : « Versement de la vente BMID-2026-0048 du 09/10/2026 ».
export const libelleVersementDu = (dep) => {
  const o = dep?.versement?.origine;
  if (o?.type === ORIGINE_VENTE) return `Versement de la vente ${o.numero || ""}${o.client ? ` (${o.client})` : ""} du ${dFR(dep?.date)}`.replace(/\s+/g, " ");
  if (o?.type === ORIGINE_DEPOT) return `Versement du dépôt chantier ${o.numero || ""}${o.client ? ` (${o.client})` : ""} du ${dFR(dep?.date)}`.replace(/\s+/g, " ");
  if (o?.type === ORIGINE_REGLEMENT) return `Versement du règlement de ${o.client || "la dette"}${o.numero ? ` (${o.numero})` : ""} du ${dFR(dep?.date)}`;
  return `Versement du ${dFR(dep?.date)}`;
};

// ---- 💸 VERSER UNE VENTE OU UN RÈGLEMENT (Timo, 09/10/2026) ----
// « Les 120 mil c'est une vente de ANGELE mais que le DG a encaissé… le
// problème c'est la ligne de versement qui vient se mettre entre les ventes »
// → « sur chaque fiche de ventes, un bouton Verser… pour que la bande se pose
// seulement entre les versements généraux » ; « souvent ce sont les ventes à
// crédit… il part et ensuite remet l'argent au DG » ; « 1 non pour le vendeur,
// on garde l'ancienne règle ; 2 tout de suite ».
// - Le bouton vit sur une vente PAYÉE (💰 Ventes) et sur CHAQUE RÈGLEMENT
//   d'une dette (📋 Dettes) : c'est là qu'est l'argent d'une vente à crédit.
// - C'est un versement ORDINAIRE (gérant + admin, validation du DG ou du
//   comptable, rejet avec motif) qui sort du tiroir TOUT DE SUITE et revient
//   si on le rejette — il porte seulement `versement.origine`.
// - Il ne pose PAS de bande noire (lib/bandesVersement.js) et n'a pas de
//   montant « attendu » : c'est le montant de la vente ou du règlement.
// - Une vente, un règlement ne se versent qu'UNE fois (un versement rejeté
//   rend la main).
export const ORIGINE_VENTE = "vente";
export const ORIGINE_REGLEMENT = "reglement";
// 🏗 Un DÉPÔT CHANTIER se verse en plusieurs fois, au montant libre (Timo,
// 19/12/2026, « A reste, B libre ») : plafond = le reste en dépôt moins ce qui
// a déjà été versé (par ce bouton, par la vente, ou par un règlement de SA dette).
export const ORIGINE_DEPOT = "depot";
// La clé d'un règlement : son id, sinon sa place dans la liste (une liste de
// paiements ne rétrécit jamais, la place ne bouge donc pas).
export const cleReglement = (dette, p, i) => (p?.id ? String(p.id) : `${dette?.id}#${i}`);
// Les moyens qu'on peut verser : les billets du tiroir et les comptes mobiles.
// Un virement est DÉJÀ à la banque ; un crédit n'a rien encaissé.
export const moyenVersable = (moyen) => (moyen || SOURCE_ESPECES) === SOURCE_ESPECES || estMoyenMobile(moyen);
const vivant = (d) => estVersement(d) && !estRejete(d) && d.versement?.origine;
// Ce qui a déjà été versé d'UN dépôt chantier : ses versements « dépôt », celui
// de sa vente entière, et ceux des règlements de SA dette (`cles`).
export function verseDuDepot(db, { vente_id, cles = [] }) {
  let t = 0;
  for (const d of db?.depenses || []) {
    if (!vivant(d)) continue;
    const o = d.versement.origine;
    if (((o.type === ORIGINE_DEPOT || o.type === ORIGINE_VENTE) && o.vente_id === vente_id) || (o.type === ORIGINE_REGLEMENT && cles.includes(o.reglement))) t += Number(d.montant || 0);
  }
  return t;
}
// Les versements d'un dépôt, pour les lire sous la ligne (le plus récent d'abord).
export const versementsDuDepot = (db, vente_id, cles = []) => (db?.depenses || []).filter((d) => vivant(d) && (((d.versement.origine.type === ORIGINE_DEPOT || d.versement.origine.type === ORIGINE_VENTE) && d.versement.origine.vente_id === vente_id)
  || (d.versement.origine.type === ORIGINE_REGLEMENT && cles.includes(d.versement.origine.reglement))))
  .sort((a, b) => `${b.date} ${b.versement?.heure || ""}`.localeCompare(`${a.date} ${a.versement?.heure || ""}`));
export const versementDeVente = (db, venteId) => (db?.depenses || []).find((d) => vivant(d) && d.versement.origine.type === ORIGINE_VENTE && d.versement.origine.vente_id === venteId) || null;
export const versementDeReglement = (db, cle) => (db?.depenses || []).find((d) => vivant(d) && d.versement.origine.type === ORIGINE_REGLEMENT && d.versement.origine.reglement === cle) || null;
// 🩶 Les ventes dont la LIGNE se grise dans 💰 Ventes (Timo, 10/10/2026, « A a,
// B b ») : versées à part par le bouton 💸 (jamais celles emportées par un
// versement général) ET déjà validées — en attente, la ligne reste normale ;
// rejeté, le versement n'est plus vivant et la ligne redevient normale.
// Le même geste pour un RÈGLEMENT de dette dans 📋 Dettes (Timo, 10/10/2026,
// « fais pareil pour les règlements versés ») : UNE marche, deux clés.
const origineVerseeValidee = (db, type, cle) => {
  const ids = new Set();
  for (const d of db?.depenses || []) {
    if (vivant(d) && d.versement.origine.type === type && validationVersement(db, d)) ids.add(d.versement.origine[cle]);
  }
  return ids;
};
export const idsVentesVerseesValidees = (db) => origineVerseeValidee(db, ORIGINE_VENTE, "vente_id");
export const clesReglementsVersesValides = (db) => origineVerseeValidee(db, ORIGINE_REGLEMENT, "reglement");
// L'état lisible sous la ligne : « 💸 versée chez le DG — ⏳ en attente ».
export function etatVersementOrigine(db, dep) {
  if (!dep) return null;
  const val = validationVersement(db, dep);
  return { destination: libelleDestination(dep.versement), valide: val, texte: `${libelleDestination(dep.versement)} — ${val ? `✅ validé le ${dFR(val.le)}${val.par ? ` par ${val.par}` : ""}` : "⏳ en attente"}` };
}
// ---- 💸 L'ARGENT DÉJÀ EMPORTÉ PAR UN VERSEMENT GÉNÉRAL (Timo, 09/10/2026) ----
// « Les ventes qui font partie des versements généraux ne doivent plus avoir le
// bouton de versement… de même les avances déjà dans un versement » ; « mais un
// versement d'une dette fait après un versement général aura le bouton ». Un
// versement général (🔒 Caisse : sans `origine`, pas rejeté) vide la caisse :
// tout ce qui y est entré AVANT lui est parti avec. Le compte mobile suit la
// même règle avec un versement parti de CE compte. Rend le premier versement
// général qui a emporté cet argent, ou null.
// `quand` = { date, heure } de la vente ou du règlement (sans heure : début du jour).
const cleQuand = (q) => `${String(q?.date || "").slice(0, 10)} ${q?.heure || ""}`;
const cleDuVersement = (d) => `${String(d?.date || "").slice(0, 10)} ${d?.versement?.heure || d?.heure || "99:99"}`;
export function versementGeneralQuiEmporte(db, { caisse, source, quand }) {
  const moyen = source || SOURCE_ESPECES;
  const cle = cleQuand(quand);
  return (db?.depenses || [])
    .filter((d) => estVersement(d) && !d.versement.origine && !estRejete(d) && d.boutique === caisse
      && (d.versement.source || SOURCE_ESPECES) === moyen && Number(d.montant || 0) > 0 && cleDuVersement(d) >= cle)
    .sort((a, b) => cleDuVersement(a).localeCompare(cleDuVersement(b)))[0] || null;
}
// La mention grise qui remplace le bouton : « dans le versement du 09/10/2026 à 16:49 ».
export const mentionVersementGeneral = (d) => (d
  ? `dans le versement du ${dFR(d.date)}${d.versement?.heure || d.heure ? ` à ${d.versement?.heure || d.heure}` : ""} → ${libelleDestination(d.versement)}`
  : "");

// "" si le versement de cette vente / ce règlement est possible, sinon le motif.
// `caisse` + `quand` : revérifie DANS le geste qu'aucun versement général n'a
// déjà emporté cet argent.
export function critiqueVersementOrigine(db, { origine, montant, source, caisse, quand }) {
  if (!origine || ![ORIGINE_VENTE, ORIGINE_REGLEMENT, ORIGINE_DEPOT].includes(origine.type)) return "Ce versement ne dit pas de quelle vente ou de quel règlement vient l'argent.";
  if (!(Number(montant) > 0)) return "Il n'y a rien à verser : le montant encaissé est nul.";
  if (!moyenVersable(source)) return `Un paiement « ${source} » ne se verse pas : ${/virement/i.test(String(source)) ? "l'argent est déjà à la banque" : "rien n'a été encaissé"}.`;
  if (origine.type === ORIGINE_DEPOT) {
    const reste = Math.round(Number(origine.plafond || 0)) - Math.round(verseDuDepot(db, origine));
    if (Math.round(Number(montant)) > reste) return `Il ne reste que ${fmt(Math.max(0, reste))} à verser sur ce dépôt : le reste en dépôt, moins ce qui a déjà été versé.`;
  }
  const deja = origine.type === ORIGINE_DEPOT ? null : origine.type === ORIGINE_VENTE ? versementDeVente(db, origine.vente_id) : versementDeReglement(db, origine.reglement);
  if (deja) return `${origine.type === ORIGINE_VENTE ? "Cette vente" : "Ce règlement"} est déjà versé${origine.type === ORIGINE_VENTE ? "e" : ""} : ${libelleDestination(deja.versement)}, le ${dFR(deja.date)} par ${deja.par}.`;
  const general = caisse && quand ? versementGeneralQuiEmporte(db, { caisse, source, quand }) : null;
  if (general) return `Cet argent est déjà parti ${mentionVersementGeneral(general)} : il ne se verse pas une seconde fois.`;
  return "";
}
// Les écritures : celles d'un versement ordinaire, avec son origine.
export function construireVersementOrigine(profile, db, { origine, boutique, montant, source = SOURCE_ESPECES, destination, banque = "", bordereau = "", quand = null }) {
  const refus = critiqueVersementOrigine(db, { origine, montant, source, caisse: boutique, quand });
  if (refus) return { refus };
  if (destination === DEST_TIROIR) return { refus: "Une vente se verse Chez le DG, à la BANQUE ou Chez le comptable." };
  const r = construireVersement(profile, { boutique, montant, destination, banque, bordereau, source });
  if (r.refus) return r;
  const o = { ...origine };
  const lib = o.type === ORIGINE_DEPOT ? `dépôt chantier ${o.numero || ""}${o.client ? ` (${o.client})` : ""}` : o.type === ORIGINE_VENTE ? `vente ${o.numero || ""}${o.client ? ` (${o.client})` : ""}` : `règlement de ${o.client || "la dette"}${o.numero ? ` (${o.numero})` : ""}`;
  const marque = (d) => (d ? { ...d, versement: d.versement ? { ...d.versement, origine: o } : d.versement } : d);
  const sortie = marque({ ...r.sortie, description: `Versement de la ${lib.replace(/\s+/g, " ").trim()} → ${libelleDestination(r.versement)}` });
  const entree = r.entree ? { ...r.entree, description: `${r.entree.description} — ${lib.trim()}` } : null;
  return { sortie, entree, versement: { ...r.versement, origine: o } };
}
// L'écart entre versé et attendu, lisible : « attendu 200 000 F, écart − 50 000 F ».
export const libelleEcart = (v) => (v && v.attendu !== undefined && v.attendu !== null && montantDifferent(v.montant, v.attendu)
  ? `attendu ${fmt(Math.round(Number(v.attendu)))}, écart ${Number(v.montant) - Number(v.attendu) >= 0 ? "+" : "−"} ${fmt(Math.abs(Math.round(Number(v.montant) - Number(v.attendu))))}`
  : "");

// Libellé lisible de la destination, avec la banque et le bordereau.
export const libelleDestination = (v) => (v?.destination === DEST_BANQUE
  ? `BANQUE ${String(v.banque || "").trim()}${v.bordereau ? ` — bordereau ${String(v.bordereau).trim()}` : ""}`
  : (v?.destination || ""));

// Construit les écritures : { sortie, entree } — `entree` vaut null sauf
// pour « Chez le comptable ». Les deux portent le même `versement.id`.
export function construireVersement(profile, { boutique, montant, destination, banque = "", bordereau = "", note = "", attendu = null, source = SOURCE_ESPECES }) {
  const refus = critiqueVersement({ montant, destination, banque, bordereau, attendu, note, source });
  if (refus) return { refus };
  const id = uid();
  const versement = {
    id, destination, source,
    banque: destination === DEST_BANQUE ? String(banque).trim() : "",
    bordereau: destination === DEST_BANQUE ? String(bordereau).trim() : "",
    montant: Number(montant),
    attendu: attendu === null || attendu === undefined ? null : Math.round(Number(attendu)),
    note: String(note || "").trim(),
    // 🕓 L'heure de Lomé (08/10/2026) : c'est elle qui pose la bande noire du
    // versement à sa place dans la liste des ventes (lib/bandesVersement.js).
    // Rangée DANS `versement`, pas sur la dépense : la marche du tiroir
    // (mouvementsEspeces) ne change pas d'ordre pour autant.
    heure: heureCourte(),
  };
  const complement = [libelleEcart(versement), versement.note].filter(Boolean).join(" : ");
  const description = `Versement de fonds → ${libelleDestination(versement)}${complement ? ` (${complement})` : ""}`;
  // `par_id` : pour retrouver l'auteur si le versement est rejeté (message).
  const sortie = nouvelleDepense(profile, { boutique, categorie: CATEGORIE_VERSEMENT, description, montant: Number(montant), moyen: source, versement, par_id: profile.id ?? null });
  // ⚠ Le retrait d'un compte mobile vers le tiroir a lui aussi son miroir, sur
  // la MÊME boutique : une ligne d'espèces NÉGATIVE, c'est-à-dire une entrée
  // dans le tiroir (la convention de la caisse du comptable, réemployée telle
  // quelle). Sans elle, l'argent quitterait le compte mobile sans arriver
  // nulle part.
  const entree = destination === DEST_TIROIR
    ? nouvelleDepense(profile, { boutique, categorie: CATEGORIE_VERSEMENT, description: `Retrait ${mobileParMoyen(source)?.court || source} du ${dFR(today())} — entré dans le tiroir de ${boutique} (par ${profile.nom})${complement ? ` — ${complement}` : ""}`, montant: -Number(montant), moyen: "Espèces", versement_id: id })
    : destination === DEST_COMPTABLE
    // Chez le comptable : « Versement du <date> reçu de … », l'écart et la
    // justification suivent — jamais un intervalle (Timo, 09/09/2026).
    ? nouvelleDepense(profile, { boutique: DEST_COMPTABLE, categorie: CATEGORIE_VERSEMENT, description: `Versement du ${dFR(today())} reçu de ${boutique} (par ${profile.nom})${complement ? ` — ${complement}` : ""}`, montant: -Number(montant), moyen: "Espèces", versement_id: id })
    : null;
  return { sortie, entree, versement };
}

export const estVersement = (dep) => !!dep?.versement && dep.categorie === CATEGORIE_VERSEMENT;

// Le versement est-il validé ? Chez le comptable : quand l'entrée miroir est
// pointée (decaisse_le). DG / BANQUE : quand le DG l'a validé sur la sortie.
export function validationVersement(db, dep) {
  if (!estVersement(dep) || estRejete(dep)) return null;
  // ⚠ Un retrait vers le tiroir de la MÊME boutique ne se valide pas : l'argent
  // n'a pas quitté la boutique. Et s'il n'est pas arrivé dans le tiroir, la
  // clôture du soir le trouvera en moins — le contrôle existe déjà.
  if (dep.versement.destination === DEST_TIROIR) return { le: dep.date, par: dep.par, interne: true };
  if (dep.versement.destination === DEST_COMPTABLE) {
    const entree = (db.depenses || []).find((x) => x.versement_id === dep.versement.id);
    return entree?.decaisse_le ? { le: entree.decaisse_le, par: entree.decaisse_par } : null;
  }
  return dep.versement_valide_le ? { le: dep.versement_valide_le, par: dep.versement_valide_par } : null;
}

// Les versements d'une boutique, du plus récent au plus ancien.
export const versementsDe = (db, boutique) => (db.depenses || [])
  .filter((d) => estVersement(d) && d.boutique === boutique)
  .sort((a, b) => `${b.date} ${b.heure || ""}`.localeCompare(`${a.date} ${a.heure || ""}`));

// Ce que la boutique doit encore verser : le SOLDE d'espèces en caisse —
// tout ce qui est entré (ventes en espèces, règlements de dettes en
// espèces) moins tout ce qui est sorti (dépenses en espèces, versements
// compris). Un versement fait baisser ce solde d'autant, rien d'autre.
// ⚠ Capture Timo (09/09/2026) : la première version repartait de la DATE du
// dernier versement — elle ne comptait que les entrées de ce jour-là mais
// retranchait le versement entier : « attendu 252 299, versé 202 299 »
// donnait −150 900 au lieu des 50 000 restants.
// `periode` (Timo, 13/09/2026 : « ajouter période dans résumé… appliquée aussi
// aux boutiques ») : { du, au } facultatif. Avec une période, entrées et
// sorties sont celles de la période, et `montant` est le solde d'espèces À LA
// FIN de la période (tout ce qui précède `au`), comme le relevé des caisses
// centrales. Sans période : depuis le début, comme avant — c'est ce que le
// formulaire de versement attend TOUJOURS (le montant à verser est un solde).
const dansPeriode = (date, periode) => !periode || ((String(date || "").slice(0, 10) >= periode.du) && (String(date || "").slice(0, 10) <= periode.au));
const avantFin = (date, periode) => !periode || String(date || "").slice(0, 10) <= periode.au;
// ---- Le FONDS DE CAISSE FIXE (Timo, 13/09/2026) ----
// « Si chaque mois je laisse un fonds d'argent au revendeur, histoire de
// faire une dépense s'il n'y a pas encore une vente » → réglage par boutique
// (`fonds_caisse_fixe`, ⚙ Paramètres → Boutiques, admin) : l'application
// attend un versement de `solde − fonds fixe`, sans justification à écrire,
// et « Fonds à verser » montre ce qu'il y a AU-DELÀ du fonds. Le fonds ne
// se verse jamais : il reste dans le tiroir de la boutique.
export const fondsCaisseFixe = (db, boutique) => Math.max(0, Math.round(Number((db?.boutiques || []).find((b) => b.nom === boutique)?.fonds_caisse_fixe || 0)));
export const aVerserAuDela = (solde, fondsFixe) => Math.max(0, Math.round(Number(solde) || 0) - Math.round(Number(fondsFixe) || 0));
// Ce qu'il RESTE du fonds dans le tiroir (Timo, 14/09/2026 : « s'il n'y a pas
// de vente et que les dépenses sont soustraites du fonds de caisse, par où
// voir le restant du fonds ? ») : le solde d'espèces, borné au fonds fixe —
// intact quand le solde le couvre, entamé quand les dépenses l'ont mangé.
export function etatFondsCaisse(solde, fondsFixe) {
  const fixe = Math.max(0, Math.round(Number(fondsFixe) || 0));
  const s = Math.round(Number(solde) || 0);
  const reste = Math.max(0, Math.min(s, fixe));
  return { fondsFixe: fixe, reste, entame: fixe - reste, intact: fixe > 0 && reste === fixe };
}

// ---- ON NE SORT PAS DU TIROIR PLUS QU'IL NE CONTIENT (Timo, 15/09/2026) ----
// « Si dépense dépasse fonds de caisse, impossible de dépenser » — puis, sur
// deux dépenses en attente : « si on valide la première, la seconde refuse
// jusqu'à ce que le tiroir contienne l'argent nécessaire » — et sur l'argent
// avancé de sa poche : « elle attendra que le tiroir soit capable et après
// validation elle reprend son argent ».
// Avant, rien ne bloquait : une dépense en espèces de 200 000 passait avec
// 40 000 dans le tiroir, et le solde partait en négatif.
//
// LA LIMITE, c'est TOUT ce que le tiroir contient — l'argent des recettes ET
// ce qu'il reste du fonds de caisse —, pas le fonds seul : avec 100 000 de
// recettes et un fonds de 50 000, une dépense de 60 000 doit passer.
//
// ⚠ Une dépense EN ATTENTE du DG n'est pas encore sortie (règle du 12/09,
// « sans validation, ça ne compte pas ») : elle ne réduit donc pas la limite.
// C'est sa VALIDATION qui se heurte au tiroir — mot pour mot la réponse de
// Timo. Le contrôle se pose donc aux DEUX moments, et au remboursement d'une
// avance de frais en espèces (le troisième chemin par lequel le tiroir se vide
// en dehors d'un versement).
// ⚠ Le remboursement d'une avance n'est JAMAIS automatique (30/09/2026, relu
// en écrivant le chapitre 17 du manuel) : c'est un geste — en espèces par le
// gérant ou l'administrateur, avec le salaire, ou par le DG (🔒 Caisse).
export const MSG_AVANCE_PERSONNELLE = "Sinon, choisissez « une avance personnelle » dans « Payé avec » : la personne qui a payé de sa poche sera remboursée ensuite (🔒 Caisse → Avances de frais à rembourser).";
export function critiqueSortieTiroir({ tiroir, fondsFixe = 0, montant, geste = "Cette dépense", boutique = "", avecAvance = true }) {
  const m = Math.round(Number(montant) || 0);
  if (!Number.isFinite(m) || m <= 0) return "";
  const t = Math.round(Number(tiroir) || 0);
  if (m <= t) return "";
  const etat = etatFondsCaisse(t, fondsFixe);
  const dispo = Math.max(0, t);
  return `${geste} (${fmt(m)}) dépasse ce qu'il y a dans le tiroir${boutique ? ` de ${boutique}` : ""} : ${fmt(dispo)}`
    + (etat.fondsFixe > 0 ? ` (dont ${fmt(etat.reste)} de fonds de caisse)` : "")
    + `. Attendez une recette.${avecAvance ? ` ${MSG_AVANCE_PERSONNELLE}` : ""}`;
}

// ---- LE FONDS DE CAISSE REMIS PAR LE DG (Timo, 14/09/2026) ----
// Capture d'APESSITO : 348 000 d'entrées, 50 000 de dépenses, 298 000 versés
// — et « dans la foulée on avait aussi donné un fonds de caisse de 50 000 ».
// L'application ne connaissait le tiroir que par les ventes, encaissements,
// dépenses et versements : ces 50 000, venus du DG, n'étaient écrits nulle
// part — solde 0, « 50 000 conservé » faux, clôture faussée de 50 000.
// « Il ne faut pas mélanger le fonds de caisse avec ce qu'on va verser…
// on ne verse jamais le fonds de caisse. »
// Donc : « 💼 Remettre le fonds de caisse » dans 🔒 Caisse, pour
// l'administrateur PRINCIPAL seul (c'est l'argent de BMI qui sort de chez le
// DG ou de la banque) : une ENTRÉE dans la caisse de la boutique (ligne de
// `depenses` à montant NÉGATIF, convention déjà en place pour la caisse du
// comptable) — jamais une vente, jamais du chiffre d'affaires, jamais une
// charge (CATEGORIES_HORS_CHARGES) — et une SORTIE de la caisse « Chez le DG »
// ou « BANQUE » (lib/caissesCentrales.js). Un fonds laissé en versant moins
// reste ce qu'il est : rien à écrire. Serveur : securite-16.
export const ORIGINES_FONDS = [DEST_DG, DEST_BANQUE];
// Timo (14/09/2026, après coup) : « fonds de caisse, les deux ne peuvent jamais
// être deux choses différentes… je le préfère dans la fiche de la boutique,
// puisque c'est une opération une fois de bon » — puis, devant un choix
// « laissé sur les ventes » qui n'écrivait rien (« il y a un trou… il faut
// revoir ») : « **il ne doit y avoir aucun lien entre le fonds de caisse et
// les ventes. Le seul lien, c'est la compensation : fonds de caisse entamé,
// les ventes viennent rembourser. C'est tout.** »
// Donc le fonds d'une boutique est TOUJOURS de l'argent remis par le DG (ou
// la banque), jamais « laissé sur les ventes » : UN geste, « Remettre », dans
// ⚙ Paramètres → Boutiques → 💼 Fonds de caisse. Chaque remise AUGMENTE le
// fonds de la boutique (`fonds_caisse_fixe`) ET entre dans son tiroir.
// Le « trou » : un fonds réglé (13/09) sans remise enregistrée — le tiroir ne
// le connaît pas. `manqueRemises` le mesure, et une remise « de
// régularisation » comble le manque SANS changer le montant du fonds.
export const totalRemisesFonds = (db, boutique) => remisesFondsDe(db, boutique).reduce((s, d) => s + Number(d.fonds_caisse?.montant || 0), 0);
export const manqueRemises = (db, boutique) => Math.max(0, fondsCaisseFixe(db, boutique) - totalRemisesFonds(db, boutique));
// ⚠ Timo (15/09/2026) : « le réglage dans les paramètres doit rester utile,
// car à tout moment je peux augmenter ou diminuer le fonds de caisse et ça
// devrait passer par les paramètres. » Le réglage `fonds_caisse_fixe` EST donc
// le niveau du fonds, et on le change en donnant le NOUVEAU montant :
//   • à la hausse  → le DG APPORTE la différence (elle entre dans l'enveloppe
//     et sort de sa caisse : Chez le DG ou BANQUE) ;
//   • à la baisse  → le DG REPREND la différence (elle sort de l'enveloppe et
//     rentre dans sa caisse).
// Le plafond de l'enveloppe est donc toujours la somme de ces mouvements,
// c'est-à-dire le réglage lui-même — et « Régulariser » ne sert plus qu'à
// rattraper un fonds réglé AVANT que ce geste existe (le trou de traçabilité).
export const SENS_REMISE = "remise";
export const SENS_REPRISE = "reprise";
export function planFondsCaisse({ fondsActuel, nouveau, manque, montant, regularisation = false }) {
  const f = Math.max(0, Math.round(Number(fondsActuel) || 0));
  if (regularisation) {
    const m = Math.round(Number(montant));
    const q = Math.max(0, Math.round(Number(manque) || 0));
    if (!Number.isFinite(m) || m <= 0) return { refus: "Indiquez le montant remis (supérieur à zéro)." };
    if (q <= 0) return { refus: "Rien à régulariser : toutes les remises de ce fonds sont enregistrées." };
    if (m > q) return { refus: `La régularisation ne peut pas dépasser le manque (${fmt(q)}).` };
    return { sens: SENS_REMISE, montant: m, fondsApres: f, regularisation: true };
  }
  const n = Math.round(Number(nouveau));
  if (!Number.isFinite(n) || n < 0) return { refus: "Indiquez le nouveau montant du fonds de caisse (zéro ou plus)." };
  const delta = n - f;
  if (delta === 0) return { refus: `Le fonds de caisse est déjà de ${fmt(f)}.` };
  return { sens: delta > 0 ? SENS_REMISE : SENS_REPRISE, montant: Math.abs(delta), fondsApres: n, regularisation: false };
}
export const estFondsCaisseRemis = (dep) => !!dep?.fonds_caisse && dep.categorie === CATEGORIE_FONDS_CAISSE;
export function critiqueRemiseFonds({ montant, origine, banque, date }) {
  const m = Number(montant);
  if (!Number.isFinite(m) || m <= 0) return "Indiquez le montant (supérieur à zéro).";
  if (!ORIGINES_FONDS.includes(origine)) return "Indiquez d'où vient l'argent (ou où il retourne) : Chez le DG ou BANQUE.";
  if (origine === DEST_BANQUE && !String(banque || "").trim()) return "Indiquez le nom de la banque.";
  if (!date || Number.isNaN(new Date(String(date)).getTime())) return "Indiquez la date.";
  return "";
}
// Une remise ENTRE dans l'enveloppe (ligne à montant négatif, convention de la
// caisse du comptable) ; une reprise en SORT (montant positif). Dans les deux
// cas `fonds_caisse.montant` porte le signe du mouvement de l'enveloppe.
export function construireRemiseFonds(profile, { boutique, montant, origine, banque = "", note = "", date, regularisation = false, sens = SENS_REMISE }) {
  const refus = critiqueRemiseFonds({ montant, origine, banque, date });
  if (refus) return { refus };
  const m = Math.round(Number(montant));
  const signe = sens === SENS_REPRISE ? -1 : 1;
  const fonds_caisse = { id: uid(), origine, banque: origine === DEST_BANQUE ? String(banque).trim() : "", montant: signe * m, note: String(note || "").trim(), regularisation: !!regularisation, sens };
  const verbe = sens === SENS_REPRISE ? "repris" : "remis";
  const entree = {
    ...nouvelleDepense(profile, { boutique, categorie: CATEGORIE_FONDS_CAISSE, description: `Fonds de caisse ${verbe} le ${dFR(date)} par ${profile.nom} (${libelleOrigineFonds(fonds_caisse)})${fonds_caisse.note ? ` — ${fonds_caisse.note}` : ""}`, montant: -signe * m, moyen: "Espèces", fonds_caisse, par_id: profile.id ?? null }),
    date: String(date),
  };
  return { entree, fonds_caisse, sens, journal: `Fonds de caisse ${fmt(m)} ${verbe} ${sens === SENS_REPRISE ? "de" : "à"} ${boutique} (${libelleOrigineFonds(fonds_caisse)}) par ${profile.nom}` };
}
// ⚠ Timo, 15/09/2026 (capture de la clôture du 14/09 à DEMAKPOE, écart
// −40 800) : « pourquoi tu additionnes le fonds de caisse aux ventes ? » puis
// « l'argent était remis depuis [avant] ». Les 50 000 F avaient bien été
// remis par le DG, mais des semaines plus tôt. « Régulariser » pré-remplissait
// la date à AUJOURD'HUI — alors qu'une régularisation parle par définition
// d'un argent remis dans le PASSÉ : les 50 000 tombaient donc dans la clôture
// du jour, comme s'ils venaient d'arriver dans le tiroir.
// La remise elle-même était juste ; c'est sa DATE qui était fausse. Elle se
// corrige donc, sans rien recalculer d'autre : le montant, l'origine et le
// fonds ne bougent pas. La description porte la date en clair : elle suit.
export function corrigerDateRemise(remise, nouvelleDate) {
  if (!estFondsCaisseRemis(remise)) return { refus: "Cette ligne n'est pas une remise de fonds de caisse." };
  const d = String(nouvelleDate || "").trim();
  if (!d || Number.isNaN(new Date(d).getTime())) return { refus: "Indiquez la date réelle de la remise (AAAA-MM-JJ)." };
  if (d === String(remise.date)) return { refus: "C'est déjà la date de cette remise." };
  return {
    remise: { ...remise, date: d, description: String(remise.description || "").replace(/(remis|repris) le [^ ]+ par/, (_, v) => `${v} le ${dFR(d)} par`) },
    journal: `Date de la remise de fonds de ${remise.boutique} corrigée : ${dFR(remise.date)} → ${dFR(d)} (${fmt(Math.abs(Number(remise.montant || 0)))})`,
  };
}
export const libelleOrigineFonds = (f) => (f?.origine === DEST_BANQUE ? `BANQUE ${String(f.banque || "").trim()}`.trim() : (f?.origine || DEST_DG));
// Les remises de fonds d'une boutique, la plus récente en premier.
export const remisesFondsDe = (db, boutique) => (db?.depenses || []).filter((d) => d.boutique === boutique && estFondsCaisseRemis(d))
  .sort((a, b) => `${b.date} ${b.heure || ""}`.localeCompare(`${a.date} ${a.heure || ""}`));
// ═══════════ LES DEUX POCHES (Timo, 15/09/2026) ═══════════
// « Pourquoi tu veux toujours impliquer le fonds de caisse dans les totaux ?
//  …fais appel au fonds de caisse QUE s'il n'y a pas de vente et qu'il faut
//  une dépense » — puis, à la question « ces 50 000, ils sont où
//  physiquement ? », réponse **B : à part** (une enveloppe, pas le tiroir).
//
// ⚠ CE QUI CHANGE PAR RAPPORT AU 14/09. Ce jour-là, le fonds remis par le DG
// « entrait dans le tiroir » et tous les totaux le traînaient : la clôture du
// 14/09 à DEMAKPOE attendait 50 000 F de trop. Le fonds n'est PAS dans le
// tiroir : c'est une poche à part, qui n'entre dans AUCUN total de caisse.
//
// DEUX POCHES, suivies dans l'ordre du temps :
//   • LA RECETTE (le tiroir) : ventes et règlements en espèces, moins les
//     dépenses qu'elle a pu payer, moins les versements.
//   • LE FONDS (l'enveloppe) : ce que le DG y a mis, moins ce qu'on y a pris.
// Les règles de Timo, dans l'ordre où elles s'appliquent :
//   1. une ENTRÉE rembourse d'abord le fonds s'il est entamé (« fonds de
//      caisse entamé, les ventes viennent rembourser »), le reste va au tiroir ;
//   2. une DÉPENSE se paie sur le tiroir ; on ne pioche dans l'enveloppe que
//      pour ce que le tiroir ne couvre pas (« que si pas de vente ») ;
//   3. un VERSEMENT ne sort QUE du tiroir — on ne verse jamais le fonds ;
//   4. une REMISE du DG va dans l'enveloppe, jamais dans le tiroir ;
//   5. une vente ou un règlement versé DIRECT par 💸, QUEL QUE SOIT LE JOUR
//      (25/10/2026, capture Timo : une vente de 15 000 F versée en entier,
//      à la minute même, « Chez le DG » — le fonds de caisse entamé de
//      2 500 F devenait « intact » tout seul, et le tiroir tombait à
//      −2 500 F ; **même soir, deuxième capture** : versée le LENDEMAIN,
//      l'enveloppe se réparait bien, mais le tiroir tombait quand même à
//      −2 500 F — impossible à compter, puisqu'un tiroir ne contient jamais
//      moins que 0 F) ne touche NI le tiroir NI l'enveloppe, **quel que soit
//      le jour où le versement est fait** : l'argent n'y est jamais entré, il
//      est parti tout de suite, qu'il reparte à la minute ou des jours plus
//      tard. ⚠⚠ **Option « B », celle que Timo a choisie** (entre deux
//      proposées le 25/10/2026 : « A » faisait rembourser l'enveloppe par CE
//      versement au moment où il part — refusée, parce qu'elle aurait
//      remis à neuf l'enveloppe même pour un versement fait le jour même,
//      exactement ce que la toute première capture du jour refusait déjà) :
//      **l'enveloppe RESTE entamée** si elle l'était — rien dans cette paire
//      ne la rembourse jamais. Elle ne se renfloue que par une vente
//      ORDINAIRE (règle 1, non versée directement) ou par une vraie remise du
//      DG (règle 4). C'est la MÊME paire que « 🔍 LE DÉTAIL DU TIROIR »
//      affiche déjà en gris, « hors totaux » (10/10/2026) — ici on l'applique
//      aussi au CALCUL, pas seulement à l'affichage ; voir `mouvementsAPart`,
//      réutilisée par les deux.
//      ⚠ Ce que ça ne change PAS : un versement GÉNÉRAL (🔒 Caisse → 💸 Verser
//      les fonds, sans origine) reste étranger à cette paire — la règle 1
//      continue de s'appliquer immédiatement, comme toujours, à toute vente
//      qui n'est PAS versée directement par son propre bouton 💸.
// Ce que le client remet pour une vente : la vente, plus les frais qui partent
// avec elle. ⚠ EXPORTÉE : lib/cloture.js s'en sert pour le bloc « Ventes du
// jour, tous moyens » (Timo, 21/09/2026). Deux formules finiraient par donner
// deux chiffres différents pour la même vente — et la ligne « Espèces » du
// bloc DOIT être exactement celle de la clôture, sinon plus rien ne se
// vérifie. `totalVente` est passée par l'appelant (lib/core.js).
// 🔄 Une vente née d'un ÉCHANGE (14/10/2026, lib/echanges.js) : la part payée
// par l'article rendu (`avoir_echange`) était déjà dans la caisse — seul le
// complément y entre.
export const montantEncaisseVente = (v, totalVente) => totalVente(v) + Number(v.frais_installation || 0) + Number(v.frais_transport || 0) - Number(v.avoir_echange || 0);

// 📅 Une réservation prépayée ANNULÉE dont l'argent a été RENDU en espèces, pour le
// montant exact versé en espèces, est comme si rien ne s'était passé côté tiroir
// (Timo, 30/11/2026 : « mon historique affiche toujours dont les 100 mil »). Son
// versement ET sa sortie « Remboursement client » sortent ensemble des mouvements :
// le tiroir ne change pas d'un franc (+X puis −X), mais la recette du jour, le détail
// des encaissements et les sorties ne les montrent plus. Les traces restent dans
// 📋 Dettes (« Réservations annulées ») et 📤 Dépenses. Sinon (autre moyen, autre
// montant), rien n'est neutralisé : on compte les deux, comme avant.
export function reservationsNeutralisees(db) {
  const dettes = new Set(), depenses = new Set();
  const deps = db?.depenses || [];
  (db?.dettes || []).forEach((d) => {
    const rb = d.statut === "annulee" && d.rembourse;
    if (!rb || !rb.depense_id) return;
    const dep = deps.find((x) => x.id === rb.depense_id && x.reservation_ref === d.id);
    const pays = d.paiements || [];
    if (!dep || (dep.paiement || "Espèces") !== "Espèces" || !pays.length) return;
    if (!pays.every((p) => (p.paiement || "Espèces") === "Espèces")) return;
    if (Math.round(pays.reduce((n, p) => n + Number(p.montant || 0), 0)) !== Math.round(Number(dep.montant || 0))) return;
    dettes.add(d.id); depenses.add(dep.id);
  });
  return { dettes, depenses };
}

const mouvementsEspecesCalcul = (db, boutique, totalVente) => {
  const out = [];
  const neutres = reservationsNeutralisees(db);
  const quand = (x) => `${String(x.date || "").slice(0, 10)} ${x.heure || ""}`;
  const montantVente = (v) => montantEncaisseVente(v, totalVente);
  (db?.ventes || []).forEach((v) => {
    // 🏗 La caisse de la vente : une vente issue d'un devis entre dans CHANTIER.
    if (caisseDeVente(v) === boutique && v.paiement === "Espèces") out.push({ q: quand(v), date: String(v.date).slice(0, 10), type: "vente", montant: montantVente(v), src: v });
  });
  (db?.dettes || []).forEach((d) => {
    if (d.boutique !== boutique || neutres.dettes.has(d.id)) return;
    (d.paiements || []).forEach((p, i) => {
      if ((p.paiement || "Espèces") === "Espèces") out.push({ q: quand(p), date: String(p.date).slice(0, 10), type: "reglement", montant: Number(p.montant || 0), src: p, dette: d, place: i });
    });
  });
  // Timo (12/09/2026) : une dépense en attente de validation ne compte pas ;
  // une avance personnelle ou l'argent du DG ne sortent pas du tiroir.
  (db?.depenses || []).forEach((x) => {
    // 💵 Une REMISE DU DG AU TIROIR (Timo, 10/11/2026, « A b, C a ») : rien ne
    // compte tant que le gérant n'a pas confirmé « ✅ Reçu » ; confirmée, elle
    // ENTRE dans le tiroir au moment de la confirmation — tout entière, sans
    // rembourser l'enveloppe (« C a » : c'est ce que le DG a remis).
    if (estRemiseTiroir(x)) {
      if (x.boutique === boutique && remiseTiroirRecue(x)) {
        const r = x.remise_tiroir;
        out.push({ q: `${String(r.recue_le).slice(0, 10)} ${r.recue_heure || ""}`, date: String(r.recue_le).slice(0, 10), type: "apport", montant: -Number(x.montant || 0), src: x });
      }
      return;
    }
    if (x.boutique !== boutique || !compteDansLaCaisse(x) || neutres.depenses.has(x.id)) return;
    const base = { q: quand(x), date: String(x.date).slice(0, 10), src: x };
    if (estFondsCaisseRemis(x)) out.push({ ...base, type: "remise", montant: -Number(x.montant || 0) });
    // ⚠ Une ligne de versement NÉGATIVE sur la boutique elle-même est un
    // RETRAIT d'un compte mobile qui entre dans le tiroir (Timo, 21/09/2026).
    // C'est de l'argent qui ARRIVE : elle se comporte comme une recette — elle
    // rembourse l'enveloppe si elle est entamée, le reste va au tiroir. La
    // traiter comme un « versement » de signe inverse ferait mentir le carré
    // « Sorties ».
    else if (x.categorie === CATEGORIE_VERSEMENT && Number(x.montant || 0) < 0) out.push({ ...base, type: "retrait", montant: -Number(x.montant || 0) });
    else if (x.categorie === CATEGORIE_VERSEMENT) out.push({ ...base, type: "versement", montant: Number(x.montant || 0) });
    else out.push({ ...base, type: "sortie", montant: Number(x.montant || 0) });
  });
  return out.sort((a, b) => (a.q < b.q ? -1 : a.q > b.q ? 1 : 0));
};
// ⚡ 31/12/2026 : un même affichage de 🔒 Caisse relit ces mouvements plusieurs
// fois (carrés, résumé, clôture). On garde le dernier résultat TANT QUE les
// listes d'où il vient sont les mêmes objets (l'application remplace une liste
// à chaque écriture : un changement la rend neuve, la mémoire n'est jamais périmée).
const memoMouvements = new WeakMap();
const mouvementsEspeces = (db, boutique, totalVente) => {
  if (!db || typeof db !== "object") return mouvementsEspecesCalcul(db, boutique, totalVente);
  let m = memoMouvements.get(db);
  if (!m) { m = new Map(); memoMouvements.set(db, m); }
  const cle = `${boutique}`;
  const e = m.get(cle);
  if (e && e.ventes === db.ventes && e.dettes === db.dettes && e.depenses === db.depenses && e.tv === totalVente) return e.out;
  const out = mouvementsEspecesCalcul(db, boutique, totalVente);
  m.set(cle, { ventes: db.ventes, dettes: db.dettes, depenses: db.depenses, tv: totalVente, out });
  return out;
};

// 💸 LES MOUVEMENTS VERSÉS À PART (10/10/2026 pour l'affichage, 25/10/2026
// pour le calcul LE MÊME JOUR, 25/10/2026 au soir pour N'IMPORTE QUEL JOUR —
// UNE seule règle, réutilisée par `deuxPoches` ET par `detailDuTiroir`, pour
// que les deux disent la même chose). Une vente (ou un règlement) versée
// DIRECTEMENT par le bouton 💸 n'a JAMAIS dormi dans le tiroir — qu'elle soit
// versée le jour même ou des jours plus tard (Timo, capture d'une vente
// versée le LENDEMAIN : le tiroir attendu tombait quand même à −2 500 F,
// impossible à compter, un tiroir ne contenant jamais moins que 0 F — « on
// peut construire que ça soit n'importe quel jour si une vente veut se
// verser seule »). La vente et SON versement forment une PAIRE qu'on
// retrouve ici, par référence d'objet, quelle que soit la date de chacun
// des deux.
function mouvementsAPart(db, mouvements) {
  const aPart = new Set();
  // ⚡ 31/12/2026 (l'écran 🔒 Caisse ramait à la frappe : 2,9 s par affichage
  // avec 3 000 ventes) : on INDEXE une fois les versements d'origine et les
  // mouvements « versement », au lieu de relire toute la table des dépenses
  // et tous les mouvements pour CHAQUE vente. Même résultat (le premier gagne,
  // comme `find`), calculé en un seul passage.
  const parVente = new Map(), parReglement = new Map();
  (db?.depenses || []).forEach((d) => {
    if (!vivant(d)) return;
    const o = d.versement.origine;
    if (o.type === ORIGINE_VENTE && !parVente.has(o.vente_id)) parVente.set(o.vente_id, d);
    else if (o.type === ORIGINE_REGLEMENT && !parReglement.has(o.reglement)) parReglement.set(o.reglement, d);
  });
  const sortieDe = new Map();
  mouvements.forEach((x) => { if (x.type === "versement" && !sortieDe.has(x.src)) sortieDe.set(x.src, x); });
  mouvements.forEach((m) => {
    if (m.type !== "vente" && m.type !== "reglement") return;
    const v = m.type === "vente"
      ? parVente.get(m.src?.id)
      : parReglement.get(cleReglement(m.dette, m.src, m.place));
    const sortie = v && sortieDe.get(v);
    if (sortie) { aPart.add(m); aPart.add(sortie); }
  });
  return aPart;
}

// L'état des deux poches à la fin d'une période (ou depuis toujours), et le
// détail de ce qui s'est passé PENDANT la période.
export function deuxPoches(db, boutique, totalVente, periode = null) {
  let recette = 0, fonds = 0, plafond = 0;
  const d = { ventes: 0, reglements: 0, depenses: 0, surRecette: 0, surFonds: 0, versements: 0, remises: 0, rendu: 0, retraits: 0, apports: 0 };
  const mouvements = mouvementsEspeces(db, boutique, totalVente);
  const aPart = mouvementsAPart(db, mouvements);
  for (const m of mouvements) {
    if (!avantFin(m.date, periode)) break;
    const dedans = dansPeriode(m.date, periode);
    if (aPart.has(m)) {
      // 💸 Règle 5 (voir plus haut, option « B » de Timo) : NI le tiroir NI
      // l'enveloppe ne bougent pour cette paire, quel que soit le jour — les
      // compteurs du détail restent justes (`detailDuTiroir` les affiche puis
      // les retranche lui-même des totaux du jour), mais rien n'est écrit ni
      // dans `recette` ni dans `fonds`.
      if (dedans) {
        if (m.type === "vente") d.ventes += m.montant;
        else if (m.type === "reglement") d.reglements += m.montant;
        else d.versements += m.montant;
      }
      continue;
    }
    if (m.type === "remise") {
      fonds += m.montant; plafond += m.montant;
      if (dedans) d.remises += m.montant;
    } else if (m.type === "apport") {
      // 💵 « C a » : tout dans le tiroir, l'enveloppe n'est pas remboursée.
      recette += m.montant;
      if (dedans) d.apports += m.montant;
    } else if (m.type === "versement") {
      recette -= m.montant;
      if (dedans) d.versements += m.montant;
    } else if (m.type === "sortie") {
      // Le tiroir d'abord ; l'enveloppe seulement pour ce qu'il ne couvre pas.
      const surRecette = Math.min(Math.max(0, recette), m.montant);
      let reste = m.montant - surRecette;
      // ⚠ On ne prend dans l'enveloppe que ce qu'elle CONTIENT : au-delà, c'est
      // le tiroir qui se creuse (une saisie ancienne, une dépense enregistrée
      // avant la vente qui la couvre). L'enveloppe ne part jamais en négatif.
      const surFonds = Math.min(Math.max(0, fonds), reste);
      fonds -= surFonds;
      reste -= surFonds;
      recette -= surRecette + reste;
      if (dedans) { d.depenses += m.montant; d.surRecette += surRecette + reste; d.surFonds += surFonds; }
    } else {
      // Une entrée rembourse d'abord ce qui manque à l'enveloppe.
      const manque = Math.max(0, plafond - fonds);
      const rendu = Math.min(manque, m.montant);
      fonds += rendu;
      recette += m.montant - rendu;
      if (dedans) { if (m.type === "vente") d.ventes += m.montant; else if (m.type === "retrait") d.retraits += m.montant; else d.reglements += m.montant; d.rendu += rendu; }
    }
  }
  return { recette: Math.round(recette), fonds: Math.round(fonds), plafond: Math.round(plafond), detail: d };
}

// Ce qu'il y a dans le TIROIR (la recette), et ce qu'il reste dans
// l'ENVELOPPE — deux nombres, jamais additionnés dans un total de caisse.
export function fondsAVerser(db, boutique, totalVente, periode = null) {
  const p = deuxPoches(db, boutique, totalVente, periode);
  // « Dernier versement le … » = le dernier versement GÉNÉRAL (Timo,
  // 10/10/2026) : le versement d'une vente ou d'un règlement ne vide pas le
  // tiroir, il ne date donc rien.
  const dernier = dernierVersementGeneral(db, boutique, periode);
  const derniereRemise = remisesFondsDe(db, boutique).find((x) => avantFin(x.date, periode));
  // Le fonds RÉGLÉ (⚙ Paramètres) est la référence ; le plafond réel de
  // l'enveloppe est ce que le DG y a effectivement mis (voir manqueRemises).
  const fondsFixe = fondsCaisseFixe(db, boutique);
  const etat = etatFondsCaisse(p.fonds, p.plafond);
  return {
    // `montant` = le tiroir (la recette) ; `aVerser` = la même chose : le
    // fonds n'en fait plus partie, il n'y a plus rien à en retrancher.
    montant: p.recette, aVerser: Math.max(0, p.recette),
    ventes: p.detail.ventes, reglements: p.detail.reglements,
    // Ce qui est entré dans le tiroir en venant d'un compte mobile (retraits).
    retraits: p.detail.retraits,
    // 💵 Ce que le DG (la BANQUE, le comptable) a remis DANS le tiroir, confirmé.
    remisesDg: p.detail.apports,
    // « Sorties » = tout ce qui est sorti en espèces (dépenses + versements),
    // quelle que soit la poche ; `depensesSurFonds` dit la part de l'enveloppe.
    depenses: p.detail.depenses + p.detail.versements,
    depensesSurFonds: p.detail.surFonds, fondsRemis: p.detail.remises,
    dernierVersement: dernier ? String(dernier.date) : "", derniereRemise: derniereRemise ? String(derniereRemise.date) : "",
    fondsFixe, fondsPlafond: p.plafond, resteFonds: etat.reste, fondsEntame: etat.entame, fondsIntact: etat.intact,
  };
}

// ---- 🔍 LE DÉTAIL DU TIROIR (Timo, 10/10/2026, « a ensuite b ») ----
// Capture de 💰 Ventes et de 🔒 Caisse : « avec ces ventes, pourquoi on a dans
// le tiroir 115 200 ? ». Le tiroir compte tout le liquide depuis le premier
// jour — rien ne permettait de le retrouver ligne par ligne. Ce détail part du
// DERNIER VERSEMENT GÉNÉRAL (celui de 🔒 Caisse, qui vide le tiroir ; un
// versement d'une vente ou d'un règlement n'en est pas un, un rejeté non plus),
// et dit, jour par jour, tout ce qui est entré et sorti en espèces.
// ⚠ AUCUN CALCUL À PART : les chiffres de chaque jour sont ceux de deuxPoches
// — la règle même du carré « Fonds à verser ». Le dernier « Dans le tiroir le
// soir » est donc, au franc près, le chiffre du carré. Dans une journée, les
// lignes suivent l'ordre de la marche du tiroir. Une dépense d'avant le
// 10/10/2026 n'a pas d'heure (elle se range en tête de son jour) : c'est
// pourquoi on ne donne le solde qu'en FIN de journée, jamais ligne par ligne
// — un solde au milieu d'un jour pourrait mentir. Depuis, chaque dépense porte
// son heure (nouvelleDepense) et se place au bon moment.
export const estVersementGeneral = (d) => estVersement(d) && !d.versement.origine && !estRejete(d)
  && Number(d.montant || 0) > 0 && (d.versement.source || SOURCE_ESPECES) === SOURCE_ESPECES;
export function dernierVersementGeneral(db, boutique, periode = null) {
  return (db?.depenses || []).filter((d) => d.boutique === boutique && estVersementGeneral(d) && avantFin(d.date, periode))
    .sort((a, b) => cleDuVersement(b).localeCompare(cleDuVersement(a)))[0] || null;
}
const veilleDe = (jour) => {
  const d = new Date(`${jour}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
};
const heureDuMouvement = (m) => (m.type === "apport" ? (m.src?.remise_tiroir?.recue_heure || "")
  : m.type === "versement" || m.type === "retrait"
    ? (m.src?.versement?.heure || m.src?.heure || "")
    : (m.src?.heure || ""));
// D'où vient l'argent d'une dotation de caisse, en clair.
export const libelleSourceRemise = (r) => (r?.source === DEST_BANQUE ? `BANQUE ${String(r.banque || "").trim()}`.trim() : (r?.source || DEST_DG));
function libelleMouvement(db, m) {
  const x = m.src || {};
  if (m.type === "vente") return `Vente ${x.numero || ""}${x.client ? ` — ${x.client}` : ""}`.trim();
  if (m.type === "reglement") return `Règlement de dette${m.dette?.numero ? ` ${m.dette.numero}` : ""}${m.dette?.client ? ` — ${m.dette.client}` : ""}`;
  if (m.type === "remise") return "💼 Fonds de caisse remis — il va dans l'enveloppe, pas dans le tiroir";
  if (m.type === "retrait") return "📱 Retrait d'un compte mobile, entré dans le tiroir";
  if (m.type === "apport") return `💵 Dotation de caisse (${libelleSourceRemise(x.remise_tiroir)})${x.remise_tiroir?.motif ? ` — ${x.remise_tiroir.motif}` : ""} · reçue par ${x.remise_tiroir?.recue_par || "?"}`;
  if (m.type === "versement") {
    const etat = estRejete(x) ? "✖ rejeté (compte comme jamais versé)" : (validationVersement(db, x) ? "✅ validé" : "⏳ en attente");
    const genre = x.versement?.origine ? "💸 Versement d'une vente ou d'un règlement" : "💸 Versement général";
    return `${genre} → ${libelleDestination(x.versement)} — ${etat}`;
  }
  return `Dépense — ${x.categorie || "sans catégorie"}${x.description ? ` : ${x.description}` : ""}${x.validation?.statut === "rejetee" ? " (✖ rejetée par le DG)" : ""}`;
}
export function detailDuTiroir(db, boutique, totalVente) {
  const general = dernierVersementGeneral(db, boutique);
  const tous = mouvementsEspeces(db, boutique, totalVente);
  // 💸 VERSÉE À PART (Timo, 10/10/2026, « il détaille mais ne le compte pas
  // dans les totaux » → « a, dans le détail »), ÉLARGIE le 25/10/2026 à
  // n'importe quel jour : la paire se retrouve sur TOUTE l'histoire, pas
  // seulement dans le jour qu'on affiche — sinon une vente du 24 versée le
  // 25 ne trouverait jamais son versement. MÊME règle, `mouvementsAPart`
  // (ci-dessus), jamais une copie : deux formules finiraient par donner deux
  // chiffres. La paire reste AFFICHÉE (en gris) sur chacun de ses deux jours,
  // mais sort des entrées et des sorties de CHACUN.
  const aPart = mouvementsAPart(db, tous);
  const debut = general ? String(general.date).slice(0, 10) : (tous[0]?.date || "");
  const dedans = tous.filter((m) => m.date >= debut);
  const avant = debut ? deuxPoches(db, boutique, totalVente, { du: debut, au: veilleDe(debut) }).recette : 0;
  const jours = [...new Set(dedans.map((m) => m.date))].sort();
  const parJour = jours.map((jour) => {
    const p = deuxPoches(db, boutique, totalVente, { du: jour, au: jour });
    const duJour = dedans.filter((m) => m.date === jour);
    let aPartEntrees = 0, aPartSorties = 0;
    const lignes = duJour.map((m) => {
      const entre = ["vente", "reglement", "retrait", "apport"].includes(m.type);
      const entree = entre ? m.montant : 0;
      const sortie = m.type === "versement" || m.type === "sortie" ? m.montant : 0;
      const part = aPart.has(m);
      if (part) { aPartEntrees += entree; aPartSorties += sortie; }
      return {
        type: m.type, heure: heureDuMouvement(m),
        libelle: `${libelleMouvement(db, m)}${part ? (m.type === "versement" ? " — versement à part, hors totaux" : " — versée à part, hors totaux") : ""}`,
        entree, sortie, aPart: part,
        general: m.type === "versement" && m.src === general,
      };
    });
    return {
      jour, lignes,
      entrees: p.detail.ventes + p.detail.reglements + p.detail.retraits + p.detail.apports - aPartEntrees,
      sorties: p.detail.depenses + p.detail.versements - aPartSorties,
      aPartEntrees, aPartSorties,
      renduEnveloppe: p.detail.rendu, prisEnveloppe: p.detail.surFonds,
      soir: p.recette,
    };
  });
  return { general, debut, avant, jours: parJour, maintenant: parJour.length ? parJour[parJour.length - 1].soir : avant };
}

// ---- Le RÉSUMÉ des caisses (Timo, 13/09/2026) ----
// « Ajouter un carré présentant le total versé… dans Caisse, à côté des
// boutiques, un bouton RÉSUMÉ dans lequel on reprend les carrés » : Fonds à
// verser / Total versé / Entrées / Sorties — dans Caisse, pas dans le
// tableau de bord (confirmé). Rien n'est écrit : une lecture.
// Total versé = tous les versements de la boutique, REJETÉS EXCLUS (un
// versement rejeté est « comme jamais versé »), depuis le début ; ce qui
// attend encore sa validation (DG, banque, comptable) est dit à part, et
// le mois en cours aussi.
export function totalVerse(db, boutique, aujourdhui, periode = null) {
  const liste = versementsDe(db, boutique).filter((d) => !estRejete(d) && dansPeriode(d.date, periode));
  const mois = String(aujourdhui || "").slice(0, 7);
  const somme = (l) => l.reduce((s, d) => s + Number(d.montant || 0), 0);
  return {
    total: somme(liste),
    enAttente: somme(liste.filter((d) => !validationVersement(db, d))),
    ceMois: somme(liste.filter((d) => String(d.date).slice(0, 7) === mois)),
    nb: liste.length,
  };
}
// Une ligne par boutique (les quatre carrés) et la ligne Total en bas ;
// `periode` { du, au } facultative (voir fondsAVerser).
export function resumeCaisses(db, nomsBoutiques, totalVente, aujourdhui, periode = null) {
  const lignes = (nomsBoutiques || []).map((boutique) => {
    const f = fondsAVerser(db, boutique, totalVente, periode);
    const v = totalVerse(db, boutique, aujourdhui, periode);
    // `entrees` = ventes + règlements (le fonds remis est dit à part : `fondsRemis`).
    return { boutique, aVerser: f.aVerser, solde: f.montant, fondsFixe: f.fondsFixe, fondsPlafond: f.fondsPlafond, resteFonds: f.resteFonds, fondsRemis: f.fondsRemis, dernierVersement: f.dernierVersement, entrees: f.ventes + f.reglements, sorties: f.depenses, verse: v.total, verseEnAttente: v.enAttente, verseCeMois: v.ceMois };
  });
  const total = lignes.reduce((t, l) => ({ aVerser: t.aVerser + l.aVerser, solde: t.solde + l.solde, fondsFixe: t.fondsFixe + l.fondsFixe, fondsPlafond: t.fondsPlafond + l.fondsPlafond, resteFonds: t.resteFonds + l.resteFonds, fondsRemis: t.fondsRemis + l.fondsRemis, entrees: t.entrees + l.entrees, sorties: t.sorties + l.sorties, verse: t.verse + l.verse, verseEnAttente: t.verseEnAttente + l.verseEnAttente, verseCeMois: t.verseCeMois + l.verseCeMois }),
    { aVerser: 0, solde: 0, fondsFixe: 0, fondsPlafond: 0, resteFonds: 0, fondsRemis: 0, entrees: 0, sorties: 0, verse: 0, verseEnAttente: 0, verseCeMois: 0 });
  return { lignes, total };
}

// Les versements que le DG (administrateur principal) doit valider : DG et
// BANQUE, sans validation, dans les boutiques données.
export const versementsAValiderParDG = (db, nomsBoutiques) => (db.depenses || [])
  .filter((d) => estVersement(d) && d.versement.destination !== DEST_COMPTABLE && d.versement.destination !== DEST_TIROIR && !d.versement_valide_le && !estRejete(d) && nomsBoutiques.includes(d.boutique))
  .sort((a, b) => `${a.date} ${a.heure || ""}`.localeCompare(`${b.date} ${b.heure || ""}`));

// Les versements DG / BANQUE déjà traités (validés OU rejetés), du plus
// récent au plus ancien.
export const versementsValidesParDG = (db, nomsBoutiques) => (db.depenses || [])
  .filter((d) => estVersement(d) && d.versement.destination !== DEST_COMPTABLE && d.versement.destination !== DEST_TIROIR && (!!d.versement_valide_le || estRejete(d)) && nomsBoutiques.includes(d.boutique))
  .sort((a, b) => `${b.versement_valide_le || b.versement_rejete_le} ${b.date}`.localeCompare(`${a.versement_valide_le || a.versement_rejete_le} ${a.date}`));

// ============ LE REJET D'UN VERSEMENT (Timo, 10/09/2026) ============
// « L'admin ou le comptable doit avoir la possibilité de rejeter une demande
// de versement » — « l'argent doit retourner comme jamais versé ».
// Qui rejette = qui valide : le DG (administrateur principal) pour Chez le
// DG et BANQUE, le comptable pour Chez le comptable. Seulement un versement
// EN ATTENTE : validé, il ne se rejette plus ; rejeté, il ne se valide plus,
// et le rejet ne s'annule pas. Un motif est obligatoire.
// « Jamais versé » : la sortie de la boutique ET l'entrée miroir chez le
// comptable passent à 0 F — le montant d'origine reste dans `versement`.
// Ainsi TOUT ce qui additionne les dépenses (fonds à verser, clôture,
// tableau de bord, écran Dépenses) l'ignore sans qu'on ait à le lui dire.
// Serveur : securite-12 (mêmes règles, et le montant forcé à 0).
export const estRejete = (dep) => !!dep?.versement_rejete_le;
export const rejetVersement = (dep) => (estRejete(dep) ? { le: dep.versement_rejete_le, par: dep.versement_rejete_par, motif: dep.versement_rejet_motif || "" } : null);

// Le rôle qui peut rejeter CE versement : "principal" (le DG) ou "comptable".
export const juryDuVersement = (dep) => (dep?.versement?.destination === DEST_COMPTABLE ? "comptable" : "principal");

// "" si le rejet est possible, sinon le motif du refus.
export function critiqueRejet(db, dep, motif, { estPrincipal, role }) {
  if (!estVersement(dep)) return "Cette ligne n'est pas un versement de fonds.";
  if (estRejete(dep)) return "Ce versement est déjà rejeté.";
  if (validationVersement(db, dep)) return "Ce versement est déjà validé : il ne se rejette plus.";
  if (juryDuVersement(dep) === "comptable" ? role !== "comptable" : !estPrincipal) {
    return juryDuVersement(dep) === "comptable" ? "Seul le comptable peut rejeter un versement « Chez le comptable »." : "Seul le DG (administrateur principal) peut rejeter un versement Chez le DG ou BANQUE.";
  }
  if (!String(motif || "").trim()) return "Indiquez pourquoi ce versement est rejeté.";
  return "";
}

// Les écritures du rejet : la liste des dépenses corrigée, et le message au
// gérant qui avait versé. Ne vérifie pas le droit : critiqueRejet d'abord.
export function rejeterVersement(db, profile, dep, motif, aujourdhui) {
  const m = String(motif || "").trim();
  const marque = { montant: 0, versement_rejete_le: aujourdhui, versement_rejete_par: profile.nom, versement_rejet_motif: m };
  const depenses = (db.depenses || []).map((x) => {
    if (x.id === dep.id) return { ...x, ...marque, description: `✖ REJETÉ (${m}) — ${x.description || ""}`.trim() };
    if (x.versement_id && x.versement_id === dep.versement.id) return { ...x, ...marque, description: `✖ REJETÉ (${m}) — ${x.description || ""}`.trim() };
    return x;
  });
  const auteur = (db.users || []).find((u) => (dep.par_id && u.id === dep.par_id) || (!dep.par_id && u.nom === dep.par));
  const texte = `✖ ${libelleVersementDu(dep)} REJETÉ : ${fmt(dep.versement.montant)} de ${dep.boutique} → ${libelleDestination(dep.versement)}, rejeté par ${profile.nom}. Motif : ${m}. L'argent est considéré comme toujours en caisse à ${dep.boutique} : refaites le versement.`;
  const messages = auteur ? [nouveauMessage(profile, { a_id: auteur.id, vers: versEcran("caisse", dep.boutique, dep.id), texte })] : [];
  return { depenses, messages, journal: `Versement de fonds REJETÉ par ${profile.nom} : ${fmt(dep.versement.montant)} de ${dep.boutique} → ${libelleDestination(dep.versement)} — ${m}` };
}

// Le message à celui qui avait versé, quand le DG VALIDE son versement
// (Timo, 08/12/2026 : « la gérante n'a pas reçu le message »). Même charpente
// que le rejet : 💬 Messages + notification, un clic mène à 🔒 Caisse.
export function messageValidationVersement(db, profile, dep) {
  const auteur = (db.users || []).find((u) => (dep.par_id && u.id === dep.par_id) || (!dep.par_id && u.nom === dep.par));
  if (!auteur || auteur.id === profile.id) return [];
  const montant = dep.versement?.montant ?? dep.montant;
  const texte = `✅ ${libelleVersementDu(dep)} VALIDÉ : ${fmt(montant)} de ${dep.boutique} → ${libelleDestination(dep.versement)}, validé par ${profile.nom}.`;
  return [nouveauMessage(profile, { a_id: auteur.id, vers: versEcran("caisse", dep.boutique, dep.id), texte })];
}

// Qui prévenir : le comptable pour « Chez le comptable », le DG (admin
// principal) pour les deux autres. Même fabrique de message que partout.
export function messagesVersement(db, profile, sortie) {
  const v = sortie.versement;
  // ⚠ Un retrait vers le tiroir de la même boutique n'est « à valider » par
  // personne : on ne fait pas vibrer le téléphone du DG pour ça. La règle le
  // dit ici, pas l'écran — sinon un autre écran redemanderait la validation.
  if (v.destination === DEST_TIROIR) return [];
  const texte = `💸 Versement de fonds : ${fmt(sortie.montant)} de ${sortie.boutique} → ${libelleDestination(v)}, par ${profile.nom}. À valider.`;
  const destinataires = v.destination === DEST_COMPTABLE
    ? (db.users || []).filter((u) => u.role === "comptable" && u.actif !== false)
    : (db.users || []).filter((u) => u.role === "admin" && u.admin_principal === true && u.actif !== false);
  // 📍 Le DG valide dans 🔒 Caisse (la boutique du versement) ; le comptable
  // pointe « Encaissé » dans 🧾 Chez le comptable.
  const vers = v.destination === DEST_COMPTABLE ? versEcran("chez_comptable") : versEcran("caisse", sortie.boutique, sortie.id);
  return destinataires.map((u) => nouveauMessage(profile, { a_id: u.id, vers, texte }));
}
