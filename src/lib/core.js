// ============================================================
// lib/core.js — Fonctions
// utilitaires pures (aucun JSX, aucun état React) partagées par
// toute l'application : formatage, dates, comptabilité SYSCOHADA,
// hachage des mots de passe.
//
// Extrait de App.jsx (refactorisation) — copié tel quel, sans
// modification de logique.
// ============================================================

import { maintenantISO } from "./horloge.js";
import { peutEcrireDeSonNumero, MOTIF_NUMERO_PERSONNEL } from "./numeroPersonnel.js";
import { COMPTE_TRESORERIE, COMPTE_CHARGE, depensesComptees, MOYENS_ENCAISSEMENT, CATEGORIE_APPORT_EXPLOITANT, CATEGORIE_PRELEVEMENT_EXPLOITANT, CATEGORIE_PRET_PERSONNEL } from "./constants.js";

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

// Jeton de signature de contrat : DOIT être imprévisible (contrairement à
// uid() ci-dessus, qui utilise Math.random() — bien pour un simple id
// d'enregistrement, pas pour un droit d'accès). crypto.getRandomValues est
// la source aléatoire réellement sûre du navigateur.
export const genererJetonSignature = () => {
  const octets = new Uint8Array(32);
  crypto.getRandomValues(octets);
  return [...octets].map((o) => o.toString(16).padStart(2, "0")).join("");
};

// Normalise un moyen de paiement saisi librement vers la liste officielle
// Les boutons du moyen de paiement, le moyen proposé EN PREMIER (c'est ce
// que « defaut » voulait dire du temps où la réponse se tapait).
export const moyensProposes = (defaut = "Espèces") => {
  const d = normPaiement(defaut);
  return [d, ...MOYENS_ENCAISSEMENT.filter((m) => m !== d)];
};
export const normPaiement = (t) => {
  const s = String(t || "").toLowerCase();
  if (/flooz/.test(s)) return "Mobile Money (Flooz)";
  if (/mixx|t-?money/.test(s)) return "Mobile Money (Mixx/T-Money)";
  if (/banqu|virement|bank/.test(s)) return "Virement bancaire";
  return "Espèces";
};

// Journal en partie double : chaque opération produit une ligne au débit
// et une ligne au crédit, équilibrées, avec les comptes SYSCOHADA.
// `chiffre` (facultatif) : ce qui compte comme vente (ventesAuChiffre,
// lib/depotChantier.js). 🏗 Un DÉPÔT CHANTIER (Timo, 12/10/2026, « C b ») n'est
// pas une vente : il s'écrit en 4191 (clients — avances reçues) ; les achats
// « 🏗 Chantier » et le reste à la réception le font passer en 701.
export function lignesJournal(db, a, b, dansLEspace = null, chiffre = null) {
  const lignes = [];
  const pousser = (date, journal, piece, compte, intitule, libelle, debit, credit, boutique) =>
    lignes.push([String(date).slice(0, 10), journal, piece, compte, intitule, libelle, debit || "", credit || "", boutique || ""]);

  // ⚠ Cloisonnement formation / réel : ce journal est le document remis au
  // COMPTABLE. Il parcourait db.ventes / db.depenses / db.dettes en brut —
  // les écritures d'entraînement s'y retrouvaient donc en partie double,
  // indiscernables des vraies. Le filtre est posé ici, une seule fois,
  // plutôt que chez chaque appelant. (La liste des boutiques de formation
  // est reconstruite localement : lib/core.js ne dépend de rien, et ne doit
  // pas importer lib/calculs.js — qui, lui, importe déjà core.)
  const formation = new Set((db.boutiques || []).filter((x) => x.formation).map((x) => x.nom));
  // ⚠ 01/10/2026 (chapitre 22) : le journal excluait la formation « en dur ».
  // Le principal qui REGARDAIT la formation exportait donc les VRAIES
  // écritures, pendant que tout le reste du tableau de bord montrait
  // l'entraînement. L'écran passe désormais SON filtre d'espace ; sans lui,
  // le réel seul (ce que l'application faisait avant).
  const reel = dansLEspace || ((x) => !formation.has(x.boutique));

  // Ventes : débit trésorerie (ou clients si crédit) / crédit 701
  db.ventes.filter((v) => reel(v) && inP(v.date, a, b)).forEach((v) => {
    const net = totalVente(v);
    const [ct, it] = COMPTE_TRESORERIE(v.paiement || "");
    const piece = numeroRecu(v);
    const lib = `Vente ${resumeArticles(v)}${v.client ? " — " + v.client : ""}`;
    if (estDepotChantier(v)) {
      const libD = `Dépôt chantier${v.client ? " — " + v.client : ""}`;
      pousser(v.date, "VE", piece, ct, it, libD, net, "", v.boutique);
      pousser(v.date, "VE", piece, "4191", "Clients — avances et acomptes reçus", libD, "", net, v.boutique);
      return;
    }
    pousser(v.date, "VE", piece, ct, it, lib, net, "", v.boutique);
    pousser(v.date, "VE", piece, "701", "Ventes de marchandises", lib, "", net, v.boutique);
  });
  // 🏗 Le dépôt qui devient vente : un achat « 🏗 Chantier », ou le reste du
  // devis à la réception — débit 4191 / crédit 701, aucune trésorerie.
  (chiffre || []).filter((x) => (x.achat_chantier || x.reste_depot) && reel(x) && inP(x.date, a, b)).forEach((x) => {
    const m = totalVente(x);
    if (!(m > 0)) return;
    const piece = x.achat_chantier ? (x.numero || "ACH") : `${x.numero || "DEP"}-REC`;
    const lib = `${x.achat_chantier ? "Matériel puisé dans le dépôt chantier" : "Reste du dépôt chantier à la réception"}${x.client ? " — " + x.client : ""}`;
    pousser(x.date, "VE", piece, "4191", "Clients — avances et acomptes reçus", lib, m, "", x.boutique);
    pousser(x.date, "VE", piece, "701", "Ventes de marchandises", lib, "", m, x.boutique);
  });

  // Dépenses : débit compte de charge / crédit trésorerie.
  // Un versement de fonds n'est pas une charge (Timo, 10/09/2026) : hors journal.
  // Une dépense en attente de validation non plus (Timo, 12/09/2026).
  depensesComptees(db.depenses).filter((x) => reel(x) && inP(x.date, a, b)).forEach((x) => {
    const [cc, ic] = COMPTE_CHARGE[x.categorie] || COMPTE_CHARGE["Autre"];
    const [ct, it] = COMPTE_TRESORERIE(x.paiement || "");
    const piece = "DEP-" + String(x.id).slice(0, 6).toUpperCase();
    const lib = `${x.categorie}${x.description ? " — " + x.description : ""}`;
    const m = Number(x.montant);
    if (m < 0) {
      // Montant négatif = argent qui RENTRE (ex : remboursement d'un prêt au personnel)
      pousser(x.date, "AC", piece, ct, it, lib, -m, "", x.boutique);
      pousser(x.date, "AC", piece, cc, ic, lib, "", -m, x.boutique);
    } else {
      pousser(x.date, "AC", piece, cc, ic, lib, m, "", x.boutique);
      pousser(x.date, "AC", piece, ct, it, lib, "", m, x.boutique);
    }
  });

  // Le compte de l'exploitant (Timo, 23/09/2026 — entreprise individuelle,
  // compte 104 OHADA) : un APPORT = débit caisse / crédit 1041 ; un
  // PRÉLÈVEMENT = débit 1048 / crédit caisse. Jamais une charge : le
  // comptable vide le 104 dans le capital personnel (103) en fin d'année.
  (db.depenses || []).filter(reel).filter((x) => !!x.exploitant && (x.categorie === CATEGORIE_APPORT_EXPLOITANT || x.categorie === CATEGORIE_PRELEVEMENT_EXPLOITANT) && inP(x.date, a, b)).forEach((x) => {
    const piece = "EXP-" + String(x.id).slice(0, 6).toUpperCase();
    const lib = `${x.categorie}${x.exploitant.note ? " — " + x.exploitant.note : ""}`;
    const m = Number(x.montant);
    if (x.categorie === CATEGORIE_APPORT_EXPLOITANT) {
      pousser(x.date, "OD", piece, "571", "Caisse", lib, m, "", x.boutique);
      pousser(x.date, "OD", piece, "1041", "Compte de l'exploitant — apports temporaires", lib, "", m, x.boutique);
    } else {
      pousser(x.date, "OD", piece, "1048", "Compte de l'exploitant — autres prélèvements", lib, m, "", x.boutique);
      pousser(x.date, "OD", piece, "571", "Caisse", lib, "", m, x.boutique);
    }
  });

  // Un PRÊT AU PERSONNEL (Timo, 03/10/2026) n'est pas une charge : hors des
  // dépenses comptées, il garde ici SON écriture en 421 (créance sur
  // l'employé). Prêt = débit 421 / crédit trésorerie ; un montant négatif
  // (remboursement, retenue sur salaire) = débit trésorerie / crédit 421.
  (db.depenses || []).filter(reel).filter((x) => x.categorie === CATEGORIE_PRET_PERSONNEL && x.validation?.statut !== "attente" && Number(x.montant) && inP(x.date, a, b)).forEach((x) => {
    const [ct, it] = COMPTE_TRESORERIE(x.paiement || "");
    const piece = "PRT-" + String(x.id).slice(0, 6).toUpperCase();
    const lib = `${x.categorie}${x.description ? " — " + x.description : ""}`;
    const m = Number(x.montant);
    if (m < 0) {
      pousser(x.date, "OD", piece, ct, it, lib, -m, "", x.boutique);
      pousser(x.date, "OD", piece, "421", "Personnel — avances et acomptes", lib, "", -m, x.boutique);
    } else {
      pousser(x.date, "OD", piece, "421", "Personnel — avances et acomptes", lib, m, "", x.boutique);
      pousser(x.date, "OD", piece, ct, it, lib, "", m, x.boutique);
    }
  });

  // 📥 LE SOLDE D'OUVERTURE D'UN CRÉDIT D'AVANT L'APPLICATION (Timo,
  // 03/10/2026, « lance aussi la ligne d'ouverture ») : le prêt est sorti AVANT
  // l'application, aucune écriture ne l'a ouvert — sans cette ligne, le 421
  // finissait négatif sous les retenues mensuelles. Journal des à-nouveaux
  // (AN) : débit 421 / crédit 471 (compte d'attente), à rapprocher par le
  // comptable de ses propres livres. AUCUNE trésorerie touchée.
  const espaceDeLEmploye = (u) => {
    const b = (db.boutiques || []).find((x) => x.nom === u.boutique);
    if (b) return reel({ boutique: b.nom });
    const repere = (db.boutiques || []).find((x) => !!x.formation === !!u.formation);
    return reel({ boutique: repere ? repere.nom : null });
  };
  (db.users || []).filter((u) => u.role !== "client" && espaceDeLEmploye(u)).forEach((u) => {
    (u.credits || []).filter((c) => c.anterieur && Number(c.montant_accorde) > 0 && inP(c.anterieur.le, a, b)).forEach((c) => {
      const piece = "AN-" + String(c.id).slice(0, 6).toUpperCase();
      const lib = `Crédit BMI d'avant l'application — ${u.nom} — solde d'ouverture à rapprocher de vos livres`;
      pousser(c.anterieur.le, "AN", piece, "421", "Personnel — avances et acomptes", lib, Number(c.montant_accorde), "", u.boutique || "");
      pousser(c.anterieur.le, "AN", piece, "471", "Compte d'attente — solde d'ouverture", lib, "", Number(c.montant_accorde), u.boutique || "");
    });
  });

  // Règlements de dettes clients : débit caisse / crédit clients
  db.dettes.filter(reel).forEach((d) => (d.paiements || []).filter((p) => inP(p.date, a, b)).forEach((p) => {
    const piece = "REG-" + String(p.id).slice(0, 6).toUpperCase();
    // Une RÉSERVATION prépayée n'est pas une créance client : c'est une AVANCE reçue (4191).
    const prepaye = d.type === "prepaye";
    const [cc, ic] = prepaye ? ["4191", "Clients — avances et acomptes reçus"] : ["411", "Clients"];
    const lib = `${prepaye ? "Versement réservation" : "Règlement dette"} — ${d.client}`;
    const [ct, it] = COMPTE_TRESORERIE(p.paiement || "Espèces");
    pousser(p.date, "CA", piece, ct, it, lib, p.montant, "", d.boutique);
    pousser(p.date, "CA", piece, cc, ic, lib, "", p.montant, d.boutique);
  }));

  lignes.sort((l1, l2) => String(l1[0]).localeCompare(String(l2[0])));
  return lignes.map((l) => [dFR(l[0]), ...l.slice(1)]);
}

// Une vente peut contenir plusieurs articles (panier). Les anciennes ventes
// à article unique restent compatibles.
// Les lignes d'une DETTE, pour l'afficher comme une vente (Timo,
// 13/09/2026 : « appliquer la même règle que dans Ventes pour restructurer
// les dettes ») : une dette née d'une vente à crédit porte `articles`
// ({ nom, qte }) ; une dette saisie à la main n'a qu'un motif libre. Un motif
// écrit par resumeArticles (« 2× Récepteur, 2× Moteur ») se redécoupe en
// lignes — seulement si CHAQUE morceau a la forme « N× … », sinon le motif
// reste une seule ligne (une virgule dans un motif libre n'est pas une
// liste). Même forme que lignesVente : { qte, article }.
export const lignesDette = (d) => {
  if (Array.isArray(d?.articles) && d.articles.length) return d.articles.map((l) => ({ qte: l.qte, article: l.nom || l.article || "" }));
  const motif = String(d?.motif || "").trim();
  if (!motif) return [];
  const morceaux = motif.split(/,\s*/).map((m) => m.trim()).filter(Boolean);
  const forme = /^(\d+(?:[.,]\d+)?)\s*[\u00d7x]\s*(.+)$/i; // \u00d7 = « × »
  if (morceaux.length > 1 && morceaux.every((m) => forme.test(m))) return morceaux.map((m) => { const [, q, a] = m.match(forme); return { qte: Number(q.replace(",", ".")), article: a.trim() }; });
  return [{ qte: null, article: motif }];
};
// 📋 Le STATUT d'une dette, et le filtre de 📋 Dettes (Timo, 12/10/2026 :
// « tout, en cours, partielle et Payée… par défaut sur tout, mais dans tout
// afficher que les dettes en cours et partielle seulement… payé n'est plus une
// dette »). « Tout » = ce qui reste à régler ; « Payée » se demande à part. Un
// filtre inconnu vaut « Tout » (jamais une liste vide par une faute de frappe).
export const statutDette = (d) => {
  const montant = Number(d?.montant || 0), paye = Number(d?.paye || 0);
  return montant - paye <= 0 ? "Payée" : paye > 0 ? "Partielle" : "En cours";
};
export const FILTRES_STATUT_DETTE = ["Tout", "En cours", "Partielle", "Payée"];
export const detteDansFiltre = (d, filtre = "Tout") => {
  const st = statutDette(d);
  if (filtre === "Tout" || !FILTRES_STATUT_DETTE.includes(filtre)) return st !== "Payée";
  return st === filtre;
};
// 💲 Une remise ou des frais en MONTANT LIBRE (Timo, 12/10/2026) : le montant
// tapé, et son pourcentage ÉQUIVALENT (six décimales : appliqué à la même base
// il redonne le montant au franc près — la limite des 3 % et le serveur le lisent).
export const MODE_REMISE_MONTANT = "montant";
export const montantSaisi = (v) => Math.max(0, Math.round(Number(String(v ?? "").replace(/\s/g, "").replace(",", ".")) || 0));
export const pctEquivalent = (montant, base) => (Number(base) > 0 ? Math.round(((Number(montant) || 0) * 100 / Number(base)) * 1e6) / 1e6 : 0);
// Le pourcentage d'une remise tel qu'un document l'écrit : rien pour une remise libre.
// Un pourcentage venu d'une remise libre (devis converti) a des décimales : 2 au plus à l'écrit.
export const pctRemiseLisible = (doc, pct = doc?.remise_pct) => (doc?.remise_mode === MODE_REMISE_MONTANT || !Number(pct) ? "" : ` (${String(Math.round(Number(pct) * 100) / 100).replace(".", ",")} %)`);
// 🧾 19/10/2026 (Timo : « remise sur un proforma n'apparaît pas sur le
// fichier pdf ») : une proforma RELUE (🖨️ Réimprimer) passe par ici, pour
// que son document garde sous-total, remise et mode — la réimpression ne les
// transmettait pas, la remise disparaissait. Une ancienne proforma sans
// sous-total le retrouve dans ses lignes.
export const proformaPourDocument = (pf) => {
  const lignes = (pf?.lignes || []).map((l) => ({ ...l,
    total: l.total != null ? Number(l.total) : Number(l.qte || 0) * Number(l.pu || 0) - Number(l.remise_ligne || 0) }));
  const sousTotal = pf?.sous_total != null ? Number(pf.sous_total) : lignes.reduce((s, l) => s + Number(l.total || 0), 0);
  return { ...pf, lignes, sous_total: sousTotal, remise_montant: Number(pf?.remise_montant || 0), validite: pf?.validite || "15 jours" };
};
// ✏️ 13/11/2026 (Timo : « Proforma modifié… » → « C oui ») : une proforma
// MODIFIÉE garde sa date d'origine (son numéro aussi), et ses documents — le
// PDF envoyé, l'impression, la réimpression — le DISENT : le jour de la
// modification, et qu'elle remplace la version précédente. La validité se
// compte depuis la modification, comme le message WhatsApp (« valable
// jusqu'au … » = modification + 15 jours). Lu sur `modifie_le` (posé par
// `proformaModifiee`, calculs.js) : une proforma jamais modifiée ne change pas.
export const dateModificationProforma = (pf) => (pf && pf.modifie_le ? dFR(String(pf.modifie_le).slice(0, 10)) : "");
export const mentionModificationProforma = (pf) => {
  const le = dateModificationProforma(pf);
  return le ? `Modifiée le ${le} — remplace la version précédente` : "";
};
export const phraseValiditeProforma = (pf) => {
  if (!pf || !pf.validite) return "";
  const le = dateModificationProforma(pf);
  return `Offre valable ${pf.validite}${le ? ` à compter du ${le}` : ""}.`;
};
export const remisesDeLignes = (lignes) => (lignes || []).reduce((s, l) => s + Number(l.remise_ligne || 0), 0);
export const lignesVente = (v) => (v.articles && v.articles.length ? v.articles : [{ produit_id: v.produit_id, article: v.article, qte: v.qte, pu: v.pu }]);
// ⚠ CORRECTIF 2.99.50 : brutVente() ignorait les remises PAR LIGNE
// (remise_ligne) — elle ne faisait que qte×pu, sans jamais les soustraire.
// Résultat concret : un reçu avec des remises par article (et aucune remise
// globale) affichait un total supérieur de exactement la somme des remises
// de ligne au montant réellement encaissé. Comme totalVente() ET tout le
// reste de l'app (commissions, dettes, contrats, message WhatsApp) partent
// de brutVente(), le bug se propageait partout SAUF sur l'écran de vente
// lui-même (qui recalculait déjà correctement, en local, dans Ventes.jsx).
export const brutVente = (v) => lignesVente(v).reduce((s, l) => s + Number(l.qte || 0) * Number(l.pu || 0) - Number(l.remise_ligne || 0), 0);
export const qteVente = (v) => lignesVente(v).reduce((s, l) => s + Number(l.qte || 0), 0);
export const resumeArticles = (v) => lignesVente(v).map((l) => `${l.qte}× ${l.article}`).join(", ");
// ⚠ DÉFAUT TROUVÉ EN AUDIT (20/08/2026) — LE RABAIS ÉTAIT OUBLIÉ ICI.
// Ventes.jsx demande au client `brut − remise − rabais`, mais cette fonction
// s'arrêtait à `brut − remise`. Or c'est ELLE qui alimente la caisse du jour
// (Caisse.jsx) et le reçu (impression.js). Conséquence à chaque vente avec
// rabais commercial : la caisse réclamait 100 000 quand le client en avait
// payé 95 000 — un écart rouge systématique — et le reçu affichait un montant
// que le client n'avait pas versé.
export const totalVente = (v) => brutVente(v) - Number(v.remise || 0) - Number(v.rabais || 0);

// ⚠ FONCTIONNALITÉ 2.99.53 (demande Timo) : le CHIFFRE D'AFFAIRES n'est PAS
// toujours égal au montant total payé par le client — deux cas l'excluent :
//   1. Une ligne cochée « hors boutique » (HB) dans le devis d'origine — un
//      article facturé par BMI mais qui ne vient pas de son propre stock.
//   2. Une ligne marquée automatiquement quand un devis a été créé à partir
//      d'une vente déjà encaissée (voir Ventes.jsx « Transformer en devis ») —
//      son montant a DÉJÀ été compté au CA le jour de cette première vente ;
//      seuls les articles ajoutés ENSUITE doivent recompter.
// Les deux cas utilisent le MÊME champ `hors_boutique` sur la ligne : l'effet
// sur le CA est identique, qu'importe la raison. Le montant réellement
// encaissé (totalVente, le reçu, le "à payer" du client) n'est JAMAIS touché
// par cette exclusion — seuls les calculs INTERNES (CA, commissions) la
// respectent.
//
// La remise globale (v.remise, en F, calculée sur TOUT le panier) est
// répartie au PRORATA entre lignes incluses et exclues, plutôt que
// soustraite en bloc du CA : sinon une remise de 10 % sur un panier mi-HB
// mi-boutique ferait porter TOUTE la remise sur la seule part boutique.
// La part d'une réduction globale qui retombe sur les lignes COMPTÉES au
// chiffre d'affaires (voir la répartition au prorata expliquée ci-dessus).
// Extraite pour que le calcul de commission puisse réutiliser EXACTEMENT la
// même part du rabais que celle retirée du chiffre d'affaires.
export const partIncluse = (v) => {
  const lignes = lignesVente(v);
  const netLigne = (l) => Number(l.qte || 0) * Number(l.pu || 0) - Number(l.remise_ligne || 0);
  const brutTotal = lignes.reduce((s, l) => s + netLigne(l), 0);
  const brutInclus = lignes.reduce((s, l) => (l.hors_boutique ? s : s + netLigne(l)), 0);
  return { brutInclus, part: brutTotal > 0 ? brutInclus / brutTotal : 0 };
};
export const rabaisImpute = (v) => Math.round(Number(v.rabais || 0) * partIncluse(v).part);

// ⚠ MÊME DÉFAUT QUE totalVente (audit du 20/08/2026) : le rabais n'était pas
// retiré du chiffre d'affaires. La formule de commission, elle, le rajoutait
// (« total avant le rabais du commercial ») en supposant qu'il en avait été
// retiré — il était donc compté en trop, et chaque commission dépassait le dû
// de « taux × rabais ». En le retirant ici, la formule de commission redevient
// juste sans y toucher : elle rajoute une somme qui a réellement été ôtée.
// ---- LA REPRISE D'UN ARTICLE PAR LE CLIENT (Timo, 10/09/2026) ----
// « Un article vendu, mais sur le champ le client ne veut plus le prendre. »
// La vente reste telle qu'elle a été encaissée (le reçu, le total payé, la
// caisse du jour ne bougent pas) ; la reprise est notée SUR la vente
// (`reprises`), l'article revient au stock (ajustement) et l'argent rendu
// est une sortie de caisse du jour. Le chiffre d'affaires et la commission,
// eux, sont NETS des reprises : ci-dessous. Règle complète : lib/reprises.js.
export const reprisesDe = (v) => (Array.isArray(v?.reprises) ? v.reprises : []);
export const qteReprise = (v, produit_id) => reprisesDe(v).filter((r) => r.produit_id === produit_id).reduce((s, r) => s + Number(r.qte || 0), 0);
export const montantRepris = (v, produit_id) => reprisesDe(v)
  .filter((r) => produit_id === undefined || r.produit_id === produit_id)
  .reduce((s, r) => s + Number(r.montant || 0), 0);

// ---- ✏️ LA REMISE APRÈS-VENTE (Timo, 29/10/2026) ----
// « Je veux que ça soit une fonctionnalité » : une remise accordée APRÈS
// l'encaissement, sans qu'aucun article ne revienne (au contraire d'une
// reprise). Notée SUR la vente (`remises_apres_vente`), elle se traite
// EXACTEMENT comme la remise générale (`v.remise`) — un montant qui réduit
// le chiffre d'affaires de TOUTE la vente, réparti au prorata entre les
// lignes — mais posée après coup. Règle complète : lib/remiseApresVente.js.
export const remisesApresVenteDe = (v) => (Array.isArray(v?.remises_apres_vente) ? v.remises_apres_vente : []);
export const montantRemiseApresVente = (v) => remisesApresVenteDe(v).reduce((s, r) => s + Number(r.montant || 0), 0);

// Le chiffre d'affaires TEL QUE VENDU (avant toute reprise) — sert à chiffrer
// une reprise au prix effectivement payé par le client. ✏️ Une remise
// après-vente y est déjà déduite (comme v.remise/v.rabais) : une reprise
// faite ensuite se chiffre sur ce qui reste réellement dû.
export const caVenteBrut = (v) => {
  const { brutInclus, part } = partIncluse(v);
  if (part === 0) return 0;
  return Math.max(0, Math.round(brutInclus - (Number(v.remise || 0) + montantRemiseApresVente(v)) * part - Number(v.rabais || 0) * part));
};
export const caVente = (v) => Math.max(0, caVenteBrut(v) - montantRepris(v));

// ---- 🔄 UN ÉCHANGE COMPTE LE JOUR DE L'ÉCHANGE, POUR SA SEULE DIFFÉRENCE ----
// Timo, 14/10/2026 : « si le client ajoute l'argent, c'est en ce moment ça
// rentre dans les ventes du jour… sinon on ne peut pas restituer l'argent au
// client et on va nous dire qu'on a vendu » → « même règle dans le tableau de
// bord ». `caVente` reste ce qu'elle est (la commission du commercial la lit) ;
// le tableau de bord lit `caVenteDuJour` :
//   • l'ANCIENNE vente garde l'article rendu dans son chiffre (il a été vendu
//     ce jour-là) — seules les reprises ordinaires en sortent ;
//   • la vente NÉE de l'échange ne compte que ce que le client a AJOUTÉ
//     (nouvel article − avoir) : jamais un chiffre négatif. ~~ − l'argent
//     rendu ~~ RETOURNÉ le 14/10/2026 au soir (capture Timo, −23 500 F :
//     « les 45 000 ne sont pas déduits de la vente d'aujourd'hui mais de la
//     caisse globale de la boutique… les ventes doivent révéler ce qui est
//     réellement rentré aujourd'hui ») : l'argent rendu est une SORTIE DU
//     TIROIR (« Rendu sur échange », l'enveloppe complète), pas une vente en
//     moins ; le jour de la vente d'origine ne bouge pas (« décision A »).
export const montantReprisEchange = (v) => reprisesDe(v).filter((r) => r?.echange).reduce((s, r) => s + Number(r.montant || 0), 0);
export const caVenteDuJour = (v) => v?.echange_de
  ? Math.max(0, caVente(v) - Number(v.avoir_echange || 0))
  : Math.max(0, caVenteBrut(v) - (montantRepris(v) - montantReprisEchange(v)));
export const qteRepriseHorsEchange = (v, produit_id) => reprisesDe(v).filter((r) => r.produit_id === produit_id && !r?.echange).reduce((s, r) => s + Number(r.qte || 0), 0);

// ⚠ LE CHIFFRE D'AFFAIRES D'UNE SEULE LIGNE (audit du 29/08/2026).
//
// L'écran Rentabilité additionnait « qte × pu − remise_ligne » et s'arrêtait
// là : ni la remise globale de la vente, ni le rabais du commercial n'étaient
// retirés. Le Tableau de bord, lui, les retire (caVente ci-dessus). Les deux
// écrans annonçaient donc deux chiffres d'affaires différents pour la MÊME
// vente — et la marge de Rentabilité s'en trouvait surévaluée.
//
// Sur 1 000 000 F d'articles remisés à 10 % et 700 000 F d'achat :
//   Tableau de bord → CA 900 000, marge 200 000 (22 %)
//   Rentabilité     → CA 1 000 000, marge 300 000 (30 %)
// C'est l'écran sur lequel se décident les prix. Une marge qu'on croit à 30 %
// alors qu'elle est à 22 % fait vendre trop bas, durablement.
//
// La réduction globale est répartie au PRORATA du poids de chaque ligne dans
// le panier entier — exactement la répartition de partIncluse(), pour que la
// somme des lignes redonne caVente(v) au franc près.
// Tel que vendu, avant reprise (la reprise se chiffre à partir de là).
export const caLigneVenteBrut = (v, ligne) => {
  if (ligne.hors_boutique) return 0;
  const net = Number(ligne.qte || 0) * Number(ligne.pu || 0) - Number(ligne.remise_ligne || 0);
  const brutTotal = lignesVente(v).reduce(
    (s, l) => s + Number(l.qte || 0) * Number(l.pu || 0) - Number(l.remise_ligne || 0), 0);
  if (!(brutTotal > 0)) return 0;
  // ✏️ Une remise après-vente est répartie comme la remise générale (ci-dessus).
  const reduction = Number(v.remise || 0) + Number(v.rabais || 0) + montantRemiseApresVente(v);
  return net - reduction * (net / brutTotal);
};
// Net des reprises de CET article (Timo, 10/09/2026) — Rentabilité.
export const caLigneVente = (v, ligne) => Math.max(0, caLigneVenteBrut(v, ligne) - montantRepris(v, ligne.produit_id));

// 🔄 LES LIGNES D'UNE VENTE AU JOUR OÙ ELLES COMPTENT (Timo, 14/10/2026 :
// « oui, même règle pour Rentabilité et le Top 5 »). Les lignes de la vente
// nettes des reprises ORDINAIRES seulement (l'article rendu par un échange
// reste vendu le jour de sa vente) ; une vente née d'un échange ajoute
// l'article rendu en NÉGATIF pour la QUANTITÉ (il revient au stock, son prix
// d'achat aussi) mais à 0 F de chiffre, et ses lignes ne portent que ce que
// le client a AJOUTÉ (au prorata) : la somme vaut caVenteDuJour, jamais un
// chiffre négatif (Timo, 14/10/2026 au soir, « décision A »).
export function lignesAuChiffre(v) {
  const reprisOrd = (pid) => reprisesDe(v).filter((r) => r.produit_id === pid && !r?.echange).reduce((s, r) => s + Number(r.montant || 0), 0);
  let lignes = lignesVente(v).map((l) => ({
    produit_id: l.produit_id, article: l.article, hors_boutique: !!l.hors_boutique,
    qte: Math.max(0, Number(l.qte || 0) - qteRepriseHorsEchange(v, l.produit_id)),
    ca: l.hors_boutique ? 0 : Math.max(0, caLigneVenteBrut(v, l) - reprisOrd(l.produit_id)),
  }));
  if (v?.echange_de) {
    const somme = lignes.reduce((s, l) => s + l.ca, 0);
    const part = somme > 0 ? caVenteDuJour(v) / somme : 0;
    lignes = lignes.map((l) => ({ ...l, ca: l.ca * part }));
  }
  const rendus = (v?.echange_de?.rendus || []).map((r) => ({
    produit_id: r.produit_id || null, article: r.article, hors_boutique: false, rendu: true,
    qte: -Number(r.qte || 0), ca: 0,
  }));
  return [...lignes, ...rendus];
}

// ---- 💰 LE PRIX D'ACHAT DES ARTICLES VENDUS (Timo, 07/10/2026, « c avec
// l'avertissement ») ----
// La carte « Résultat » du tableau de bord ne retirait que les dépenses :
// une vente de 100 000 F d'un article acheté 80 000 F comptait pour 100 000 F
// de bénéfice. Elle retire désormais le prix d'achat, celui écrit AUJOURD'HUI
// sur la fiche de l'article (comme 📈 Rentabilité), quantités reprises ôtées.
//   - une ligne HB (hors boutique) n'est pas comptée (elle n'est pas au CA) ;
//   - une ligne SANS article lié (frais de prestation, installation…) est un
//     service : aucun prix d'achat, rien à signaler ;
//   - ⚠ un article SANS prix d'achat (ou dont la fiche a disparu) ne passe
//     JAMAIS en bénéfice entier sans le dire : il est compté à 0, mais listé
//     dans `sansPrix`, et l'écran l'annonce (« bénéfice surestimé »).
// Reçoit les ventes DÉJÀ filtrées par l'écran (le mur), jamais db en entier.
export function coutDesVentes(produits, ventes) {
  const parId = new Map((produits || []).map((p) => [p.id, p]));
  let cout = 0, caSansPrix = 0;
  const manquants = new Map();
  (ventes || []).forEach((v) => {
    // 🔄 La vente née d'un échange : le prix d'achat de l'article RENDU revient
    // ce jour-là (par l'article, sinon par son nom dans la boutique).
    (v?.echange_de?.rendus || []).forEach((r) => {
      const p = parId.get(r.produit_id) || (produits || []).find((x) => x.boutique === v.boutique && x.nom === r.article);
      cout -= Number(r.qte || 0) * Number(p?.prix_achat || 0);
    });
    lignesVente(v).forEach((l) => {
      // 🏗 Une ligne « au chantier » (11/10/2026) ne sort pas le stock au
      // paiement : son prix d'achat se compte sur l'ACHAT POUR LE CHANTIER,
      // quand le matériel part vraiment (une fois, jamais deux).
      if (l.hors_boutique || !l.produit_id || l.au_chantier) return;
      // 🔄 L'article rendu par un ÉCHANGE n'est pas ôté de l'ancienne vente :
      // son prix d'achat revient le jour de l'échange (ci-dessous).
      const qte = Math.max(0, Number(l.qte || 0) - qteRepriseHorsEchange(v, l.produit_id));
      if (!qte) return;
      const p = parId.get(l.produit_id);
      const achat = p ? Number(p.prix_achat || 0) : 0;
      if (achat > 0) { cout += qte * achat; return; }
      const ca = caLigneVente(v, l);
      caSansPrix += ca;
      const nom = p?.nom || l.article || "Article inconnu";
      const cle = p ? p.id : `?${nom}`;
      const m = manquants.get(cle) || { nom, boutique: p?.boutique || v.boutique || "", qte: 0, ca: 0 };
      m.qte += qte; m.ca += ca;
      manquants.set(cle, m);
    });
  });
  const sansPrix = [...manquants.values()].map((m) => ({ ...m, ca: Math.round(m.ca) })).sort((a, b) => b.ca - a.ca);
  return { cout: Math.round(cout), sansPrix, caSansPrix: Math.round(caSansPrix) };
}
// La phrase d'avertissement, UNE fois pour le tableau de bord et Rentabilité.
export function avertissementSansPrix(sansPrix, caSansPrix) {
  const n = (sansPrix || []).length;
  if (!n) return "";
  const noms = sansPrix.slice(0, 3).map((m) => m.nom).join(", ") + (n > 3 ? `… (+${n - 3})` : "");
  return `${n} article${n > 1 ? "s" : ""} vendu${n > 1 ? "s" : ""} sans prix d'achat (${fmt(caSansPrix)} de ventes) : le bénéfice est surestimé. Renseignez leur prix d'achat dans 📦 Stocks → ✏️ Corriger. Article${n > 1 ? "s" : ""} : ${noms}.`;
}

// Hachage SHA-256 des mots de passe (plus de stockage en clair)
// Ancien hachage (conservé UNIQUEMENT pour reconnaître et migrer les comptes
// pas encore mis à jour) : SHA-256 avec un sel unique partagé par toute
// l'entreprise — c'est justement ce qui posait problème (voir plus bas).
export async function hacher(txt) {
  const donnees = new TextEncoder().encode("bmi-sel-2026::" + String(txt));
  const buf = await crypto.subtle.digest("SHA-256", donnees);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ⚠ CORRECTIF SÉCURITÉ : hachage renforcé des mots de passe.
// Avant : SHA-256 avec le MÊME sel pour tout le monde → un seul calcul
// (une "rainbow table") suffisait à casser tous les mots de passe de
// l'entreprise d'un coup, et deux personnes avec le même mot de passe
// avaient le même hachage (visible dans la base).
// Maintenant : un sel ALÉATOIRE différent pour chaque utilisateur
// (pwd_salt) + PBKDF2 (150 000 tours) au lieu d'un simple SHA-256 — un
// calcul volontairement lent, pour rendre un essai systématique hors ligne
// beaucoup plus coûteux même si la base venait à fuiter.
export const PBKDF2_ITERATIONS = 150000;

export function genererSelHex() {
  const octets = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(octets).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function hacherFort(txt, selHex) {
  const selOctets = new Uint8Array(selHex.match(/.{2}/g).map((h) => parseInt(h, 16)));
  const cle = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(txt)), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: selOctets, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" }, cle, 256);
  return Array.from(new Uint8Array(bits)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// À utiliser PARTOUT où un nouveau mot de passe est défini (création de
// compte, changement de mot de passe) — jamais hacher() directement.
export async function definirMotDePasse(txt) {
  const pwd_salt = genererSelHex();
  const pwd_hash2 = await hacherFort(txt, pwd_salt);
  return { pwd_salt, pwd_hash2, pwd_hash: undefined, pwd: undefined };
}

// Vérifie un mot de passe saisi contre un compte, quel que soit son format
// (nouveau hachage salé, ancien hachage à sel partagé, ou très ancien mot
// de passe en clair) — et signale s'il faut migrer vers le format fort.
export async function verifierMotDePasse(u, saisie) {
  if (u.pwd_salt && u.pwd_hash2) {
    return { ok: (await hacherFort(saisie, u.pwd_salt)) === u.pwd_hash2, aMigrer: false };
  }
  if (u.pwd_hash) {
    const ok = u.pwd_hash === (await hacher(saisie));
    return { ok, aMigrer: ok };
  }
  const ok = u.pwd === saisie;
  return { ok, aMigrer: ok };
}

export const prefixeBoutique = (nom) => (String(nom || "").replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase() || "RCP");

// ⚠ Cloisonnement formation / réel : prefixeBoutique() ne retient que TROIS
// lettres — « APESSITO » et « APESSITO FORMATION » donnaient donc tous deux
// « APE », c'est-à-dire la MÊME série de numéros de reçu et de dettes. Les
// ventes d'entraînement consommaient ainsi des numéros de la série réelle,
// et la réparation automatique des collisions pouvait renuméroter une vraie
// vente à cause d'une vente fictive. Les documents de formation ont
// désormais leur propre série, visiblement distincte : FOR-APE-2026-0001.
export const prefixeEspace = (db, boutique) =>
  ((db?.boutiques || []).find((b) => b.nom === boutique)?.formation ? "FOR-" : "");
// ⚠ Point 16 de l'audit du 20/08/2026 : deux boutiques dont le nom commence
// par les MÊMES TROIS LETTRES — « Agoè Nord » et « Agoè Sud » — partagent le
// préfixe « AGO ». Il n'en résulte AUCUN doublon (la numérotation balaie tous
// les numéros portant ce préfixe, quelle que soit la boutique), mais un reçu
// ne dit plus de quelle boutique il vient.
//
// Plutôt que de changer la règle pour tout le monde — ce qui couperait les
// séries en cours —, chaque boutique peut porter son propre préfixe, réglé
// dans Paramètres. Sans réglage, le comportement d'avant ne bouge pas.
// ⚠ POINT 17 DE L'AUDIT DU 20/08/2026 — la bibliothèque « xlsx » est
// signalée comme ancienne par les outils de sécurité. Elle reste en place,
// délibérément, pour deux raisons vérifiées :
//   1. l'application ne s'en sert QUE POUR ÉCRIRE (aoa_to_sheet, book_new,
//      writeFile). Les failles connues concernent la LECTURE d'un fichier
//      reçu de l'extérieur — chemin qui n'existe nulle part ici ;
//   2. les versions récentes ne sont plus publiées sur npm par leur auteur.
//      Changer de source ou de bibliothèque casserait vos exports CNSS et
//      comptables pour un risque qui, chez vous, n'a aucun chemin.
// À revoir le jour où l'application devra LIRE un tableur.

export const prefixeDe = (db, nom) => {
  const perso = (db?.boutiques || []).find((b) => b.nom === nom)?.prefixe;
  const propre = String(perso || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  return propre || prefixeBoutique(nom);
};

const serieDe = (db, boutique, annee, suffixe = "") =>
  `${prefixeEspace(db, boutique)}${prefixeDe(db, boutique)}-${suffixe}${annee}-`;

// ============ NUMÉROTATION DES VENTES (2.99.44 — Lot C) ============
// ⚠ L'ancien calcul « nombre de ventes + 1 » produisait des DOUBLONS de
// numéro de reçu dans deux cas réels :
//   1. Une vente supprimée : la suivante reprenait le numéro de la dernière
//      (10 ventes − 1 supprimée = compte 9 → prochain « n°10 », déjà émis).
//   2. Deux appareils de la même boutique vendant HORS LIGNE en même temps :
//      chacun comptait le même total local → même numéro des deux côtés.
// Nouveau calcul : (plus grand numéro déjà attribué) + 1, avec vérification
// finale que le numéro n'existe pas encore. Le cas n°1 disparaît totalement ;
// le cas n°2 devient rare et, s'il survient quand même, il est réparé
// automatiquement à la synchronisation (voir repararNumerosVentes).
// LA règle du prochain numéro d'une série (point A5 du relevé des doublons,
// 08/09/2026) : (plus grand numéro déjà attribué dans la série) + 1, puis on
// avance tant que le numéro existe déjà. Ventes et dettes l'appellent avec
// leur propre liste et leur propre préfixe.
export const prochainNumeroDeSerie = (lignes, prefixe) => {
  const pris = new Set();
  let maxSeq = 0;
  for (const l of lignes || []) {
    const n = String(l.numero || "");
    if (!n.startsWith(prefixe)) continue;
    pris.add(n);
    const seq = parseInt(n.slice(prefixe.length), 10);
    if (Number.isFinite(seq) && seq > maxSeq) maxSeq = seq;
  }
  let seq = maxSeq + 1;
  while (pris.has(prefixe + String(seq).padStart(4, "0"))) seq += 1;
  return prefixe + String(seq).padStart(4, "0");
};
// 🗑 Un numéro de la corbeille reste RÉSERVÉ (01/11/2026) : une vente restaurée
// ne doit jamais retrouver son numéro pris par une autre.
export const prochainNumeroVente = (db, boutique, date = today()) =>
  prochainNumeroDeSerie([...(db.ventes || []), ...(db.corbeille_ventes || [])], serieDe(db, boutique, String(date).slice(0, 4)));
// 🏗 Un achat pour un chantier (11/10/2026) : sa propre série, « BMID-ACH-2026-0001 »
// — il n'est pas une vente, il ne prend pas un numéro de reçu de vente.
export const prochainNumeroAchatChantier = (db, boutique, date = today()) =>
  prochainNumeroDeSerie((db.clients_installes || []).flatMap((c) => (Array.isArray(c.achats_chantier) ? c.achats_chantier : [])), serieDe(db, boutique, String(date).slice(0, 4), "ACH-"));

// Répare les collisions de numéros (deux ventes portant le même numéro,
// typiquement après une période hors ligne sur deux appareils).
// Règle DÉTERMINISTE — identique sur tous les appareils, pour que chacun
// aboutisse au MÊME résultat sans se contredire : parmi les ventes en
// collision, la « première » (date, puis heure, puis id) GARDE son numéro ;
// les autres reçoivent le prochain numéro libre de leur boutique/année, et
// leur ancien numéro est conservé dans `numero_avant_collision` (le reçu
// papier déjà imprimé reste ainsi retrouvable).
// Renvoie null s'il n'y a rien à réparer.
export function repararNumerosVentes(db) {
  const parNumero = new Map();
  for (const v of db.ventes || []) {
    if (!v.numero) continue;
    const liste = parNumero.get(v.numero) || [];
    liste.push(v);
    parNumero.set(v.numero, liste);
  }
  const groupes = [...parNumero.values()].filter((l) => l.length > 1);
  if (!groupes.length) return null;
  const pris = new Set([...parNumero.keys()]);
  const corrections = [];
  for (const liste of groupes) {
    liste.sort((a, b) =>
      String(a.date).localeCompare(String(b.date)) ||
      String(a.heure || "").localeCompare(String(b.heure || "")) ||
      String(a.id).localeCompare(String(b.id)));
    for (const v of liste.slice(1)) {
      const annee = String(v.date).slice(0, 4);
      const prefixe = serieDe(db, v.boutique, annee);
      let maxSeq = 0;
      for (const n of pris) {
        if (!n.startsWith(prefixe)) continue;
        const s = parseInt(n.slice(prefixe.length), 10);
        if (Number.isFinite(s) && s > maxSeq) maxSeq = s;
      }
      let seq = maxSeq + 1;
      while (pris.has(prefixe + String(seq).padStart(4, "0"))) seq += 1;
      const nouveau = prefixe + String(seq).padStart(4, "0");
      pris.add(nouveau);
      corrections.push({ id: v.id, ancien: v.numero, nouveau });
    }
  }
  const parId = new Map(corrections.map((c) => [c.id, c]));
  return {
    ventes: db.ventes.map((v) => (parId.has(v.id)
      ? { ...v, numero: parId.get(v.id).nouveau, numero_avant_collision: v.numero }
      : v)),
    corrections,
  };
}

// Même principe anti-collision que prochainNumeroVente (voir ci-dessus) —
// mais pour les dettes/réservations, qui ont leur PROPRE numérotation :
// préfixe "-DET-" pour ne jamais se confondre visuellement avec un numéro
// de vente sur un même reçu (une réservation n'est pas encore une vente).
// 📅 LA DATE D'UNE DETTE SAISIE À LA MAIN (29/12/2026, Timo : « choisir la date à laquelle les dettes sont contractées » ;
// « si l'acompte est ≥ 1, considérer la dette comme contractée aujourd'hui même »). Gérant et administrateur seulement
// (un vendeur ne peut pas antidater) ; jamais une date à venir ; AVEC un acompte (1 F ou plus) la dette date d'aujourd'hui
// d'office — son argent entre dans la caisse du jour, jamais dans une journée déjà clôturée.
export const ROLES_DATE_DETTE = ["gerant", "admin"];
export function dateDeLaDette({ date = "", acompte = 0, role = "", jour = today() } = {}) {
  const d = String(date || "").slice(0, 10);
  if (!d || d === jour || Number(acompte) >= 1) return { ok: true, date: jour, ignoree: !!d && d !== jour };
  if (!ROLES_DATE_DETTE.includes(role)) return { ok: false, motif: "🔒 Seul le gérant ou l'administrateur peut choisir une autre date que celle d'aujourd'hui." };
  const lue = new Date(`${d}T00:00:00Z`);
  if (Number.isNaN(lue.getTime()) || lue.toISOString().slice(0, 10) !== d) return { ok: false, motif: "La date de la dette n'est pas valable." };
  if (d > jour) return { ok: false, motif: "La date de la dette ne peut pas être dans le futur." };
  return { ok: true, date: d, ignoree: false };
}
export const prochainNumeroDette = (db, boutique, date = today()) =>
  prochainNumeroDeSerie([...(db.dettes || []), ...(db.corbeille_dettes || [])], serieDe(db, boutique, String(date).slice(0, 4), "DET-"));
// Secours pour une dette/réservation créée AVANT ce numéro (legacy) — même
// principe que numeroRecu() ci-dessus.
export const numeroRecuDette = (d) => d.numero || `${prefixeBoutique(d.boutique)}-DET-${String(d.date).slice(0, 4)}-${String(d.id).slice(0, 4).toUpperCase()}`;

// ---- Le TITRE du reçu d'une dette (14/09/2026) ----
// Capture Timo : le document imprimé depuis 📋 Dettes pour MR ERIC (1 000 000 F
// dû, 0 F versé) disait « REÇU DE VERSEMENT ». Sa règle, mot pour mot :
// « Si pas d'avance donné, il doit rester : reçu de dette jusqu'au jour où il
// y a un 1er versement… Mais si le premier jour, il y a eu une avance, il peut
// être nommé reçu de versement en même temps ». Donc :
//   - rien d'encaissé (ni avance, ni versement)  → REÇU DE DETTE
//   - au moins un versement (l'avance du jour de la dette en est un) → REÇU DE VERSEMENT
//   - tout est versé                              → REÇU DÉFINITIF — DETTE SOLDÉE
// UNE règle, lue par le document (impression.js) et exercée par le banc.
export const TITRE_RECU_DETTE = "REÇU DE DETTE";
export const TITRE_RECU_VERSEMENT = "REÇU DE VERSEMENT";
export const TITRE_RECU_SOLDE = "REÇU DÉFINITIF — DETTE SOLDÉE";
export function titreRecuDette(d) {
  const montantDu = Number(d?.montant || 0);
  const totalVerse = Number(d?.paye || 0);
  const nbVersements = (d?.paiements || []).length;
  const reste = Math.max(0, montantDu - totalVerse);
  const solde = reste <= 0;
  const versement = solde || nbVersements > 0 || totalVerse > 0;
  return {
    solde, versement,
    titre: solde ? TITRE_RECU_SOLDE : versement ? TITRE_RECU_VERSEMENT : TITRE_RECU_DETTE,
    montantDu, totalVerse, reste,
  };
}

// ---- Quel document remet une vente ? (14/09/2026) ----
// Timo, devant le reçu qui sort d'une vente à crédit sans avance : « le document
// porte reçu de vente au lieu de reçu de dette, le motif a disparu ». Décision :
// une vente à crédit ne produit plus de « reçu de vente » — elle remet le reçu
// de SA dette (reçu de dette sans avance, reçu de versement avec, définitif
// une fois soldée), avec motif, articles, historique. Une vente comptant garde
// son reçu de vente. Une vieille vente à crédit dont la dette n'est pas liée
// (avant `vente_id`) garde le reçu de vente : on ne devine jamais une dette.
export const estVenteACredit = (v) => v?.paiement === "Crédit (dette)";
export const detteDeVente = (db, v) => (v?.id && (db?.dettes || []).find((d) => d.vente_id === v.id)) || null;
// L'AVANCE d'une vente à crédit (Timo, 09/10/2026 : « il faut qu'on sache déjà
// dans les ventes combien le client a donné comme avance ») : ce que le client a
// donné LE JOUR DE LA VENTE — rangé sur la vente depuis longtemps (`avance`) ;
// une vieille vente sans ce champ le lit sur le premier règlement de SA dette
// fait le même jour (la règle des bandes noires). Les versements des jours
// suivants ne s'y ajoutent pas (📋 Dettes les suit). null hors crédit.
export function avanceDeVente(db, v) {
  if (!estVenteACredit(v)) return null;
  if (v.avance !== undefined && v.avance !== null && v.avance !== "") return Math.max(0, Number(v.avance) || 0);
  const p0 = (detteDeVente(db, v)?.paiements || [])[0];
  return p0 && String(p0.date || "").slice(0, 10) === String(v.date || "").slice(0, 10) ? Math.max(0, Number(p0.montant) || 0) : 0;
}
// Le RESTE À PAYER d'une vente dans 💰 Ventes (Timo, 09/10/2026, « a et b oui ») :
// à crédit → ce que SA dette doit AUJOURD'HUI (il baisse à chaque versement) ;
// comptant, ou vieille vente à crédit sans dette liée → null (« — »).
export function resteAPayerVente(db, v) {
  if (!estVenteACredit(v)) return null;
  const d = detteDeVente(db, v);
  return d ? Math.max(0, Number(d.montant || 0) - Number(d.paye || 0)) : null;
}
export function documentDeVente(db, v) {
  const dette = estVenteACredit(v) ? detteDeVente(db, v) : null;
  return dette ? { type: "dette", dette } : { type: "vente" };
}

// ---- 🏗 LE DÉPÔT CHANTIER (Timo, 12/10/2026, « A oui, B oui, C b ») ----
// L'encaissement d'un devis « 🔧 Avec installation » n'est pas une vente :
// c'est un DÉPÔT que le client fait pour son chantier ; les achats
// « 🏗 Chantier » y puisent, et ce sont EUX les ventes. Une vente l'est
// quand ses lignes du stock attendent le chantier (`au_chantier`), ou quand
// elle porte la marque `depot_chantier` (posée à l'encaissement, ou par un
// script pour un encaissement d'avant). Les règles : lib/depotChantier.js.
export const estDepotChantier = (v) => !!v && (v.depot_chantier === true || (Array.isArray(v.articles) && v.articles.some((l) => l && l.au_chantier)));
export const numeroRecu = (v) => v.numero || `${prefixeBoutique(v.boutique)}-${String(v.date).slice(0, 4)}-${String(v.id).slice(0, 4).toUpperCase()}`;
// 📎 Le numéro écrit SUR le reçu remis pour une vente (19/10/2026, le PDF du
// reçu WhatsApp) : une vente à crédit remet le reçu de SA dette, donc le
// numéro de la dette ; sinon celui de la vente. La règle `documentDeVente`.
export const numeroDuRecuDeVente = (db, v) => {
  const doc = documentDeVente(db, v);
  return doc.type === "dette" ? numeroRecuDette(doc.dette) : numeroRecu(v);
};
// Deux enregistrements sont-ils identiques ? Par référence d'abord (l'app
// met à jour par recopie immuable : une ligne inchangée garde son objet),
// repli sur le contenu. UNE règle (point A6 du relevé des doublons,
// 08/09/2026) pour le contrôle d'espace (calculs.js) et le report d'état
// périmé (rebase.js), qui en avaient chacun une copie.
export const memeContenu = (a, b) => {
  if (Object.is(a, b)) return true;
  if (!a || !b) return false;
  try { return JSON.stringify(a) === JSON.stringify(b); } catch { return false; }
};
// ---- Fabriquer un message (point B2 du relevé des doublons, 08/09/2026) ----
// Dix endroits recopiaient id, date, heure, de qui, « lu par ». UNE
// fabrique : `de` est la personne qui écrit (profile) — ou SYSTEME pour un
// message que l'application envoie d'elle-même —, `champs` ce qui reste
// (a_id, ou canal + client_id / groupe_id, texte, devis_id…). L'auteur a
// déjà lu son propre message ; le système, lui, ne lit rien.
export const SYSTEME = { id: "bmi-systeme", nom: "BMI TOGO", systeme: true };
export const nouveauMessage = (de, champs = {}) => ({
  id: uid(),
  date: today(),
  ts: maintenantISO(),
  de_id: de?.id ?? null,
  de_nom: de?.nom || "Système",
  lu_par: de?.id && !de.systeme ? [de.id] : [],
  ...champs,
});

// ---- Fabriquer une dépense automatique (point B3, 08/09/2026) ----
// Salaire, avance, crédit, remboursement, commissions, prime, CNSS : huit
// endroits écrivaient la même fiche. `moyen` est la réponse brute à la
// question du moyen de paiement (normalisée ici) ; `auto` dit d'où vient
// la dépense (voir aLienAAnnuler dans calculs.js) ; le reste (user_id,
// credit_id, mois…) s'ajoute tel quel.
// 🕓 L'HEURE DE CHAQUE DÉPENSE (Timo, 10/10/2026, « c, lance ») : sans elle,
// une dépense se rangeait en TÊTE de sa journée dans la marche du tiroir — une
// dépense de 17 h s'affichait avant un versement de 16 h 49 (🔍 Détail du
// tiroir). L'heure de Lomé, la même source que la date (heureCourte). Une
// dépense datée d'un AUTRE jour (date libre) ne reçoit pas l'heure de
// maintenant : elle mentirait. Les dépenses d'avant restent sans heure.
export const nouvelleDepense = (profile, { boutique, categorie, description, montant, moyen, auto, ...reste }) => ({
  id: uid(),
  date: today(),
  ...(reste.date && String(reste.date).slice(0, 10) !== today() ? {} : { heure: heureCourte() }),
  boutique,
  categorie,
  description,
  montant,
  paiement: normPaiement(moyen),
  par: profile.nom,
  ...(auto ? { auto } : {}),
  ...reste,
});
// ⚡ 31/12/2026 : le formateur est créé UNE fois (il l'était à chaque appel —
// l'écran 💰 Ventes l'appelle des milliers de fois par frappe, mesuré :
// c'était la première ligne du profil sur un téléphone).
const formateurFr = new Intl.NumberFormat("fr-FR");
export const fmt = (n) => (n === 0 || n ? formateurFr.format(Math.round(n)) + " F" : "—");
// ⚠ 01/10/2026 (trouvé en écrivant le chapitre 21) : les contrats écrivaient
// « 1 200 000 F FCFA » et l'espace client « 120 000 F F » — `fmt` colle DÉJÀ
// le « F ». Un document qui dit « FCFA » passe par CETTE fonction, jamais par
// `fmt(…)` suivi d'une unité tapée à la main (le banc l'interdit).
export const fmtFcfa = (n) => fmt(n).replace(/ F$/, " FCFA");
// ⚠ `fmt` est LE format de L'ARGENT : il arrondit au franc et colle « F ».
// Une MESURE ne s'écrit jamais comme ça (défaut trouvé par Timo, 20/09/2026,
// capture : « Débit max : 0 F → 2 F » alors qu'il avait tapé 1,5 — la valeur
// était juste dans la fiche, c'est la PHRASE qui mentait, deux fois : la
// fausse unité et l'arrondi). `nombreFr` garde les décimales (deux au plus,
// virgule française) et pose l'unité qu'on lui donne — « 1,5 m³/h », « 130 m »,
// « 48 V », ou rien du tout pour une quantité.
export const nombreFr = (n, unite = "") => {
  if (n === "" || n === null || n === undefined || Number.isNaN(Number(n))) return "—";
  const texte = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(Number(n));
  return unite ? `${texte} ${unite}` : texte;
};
// ⚠ La date du SERVEUR (14/10/2026) : `maintenantISO` retire l'écart mesuré
// entre l'horloge de l'appareil et celle du serveur (lib/horloge.js).
export const today = () => maintenantISO().slice(0, 10);
// Le numéro d'un bulletin de paie : UNE règle, lue par le bulletin imprimé
// et par l'avis de salaire WhatsApp (sa référence quand aucune n'est tapée).
export const numeroBulletin = (mois, userId) => `BP-${String(mois || "").replace("-", "")}-${String(userId || "").slice(0, 4).toUpperCase()}`;
export const dFR = (iso) => (iso ? String(iso).slice(0, 10).split("-").reverse().join("/") : "");
// L'heure du geste, « 14:12 » — L'HEURE DE LOMÉ, jamais celle du réglage de
// l'appareil (25/09/2026, capture Timo : une vente d'ANGELE affichée à 18:44
// alors que le journal disait 16:44 — son téléphone était réglé à +2 h, et
// les numéros de reçu semblaient sortir dans le désordre). Le Togo vit à
// l'heure universelle (GMT+0, sans heure d'été) : on la lit comme `today()`
// lit la date, sur la MÊME source, pour que date et heure ne divergent plus.
// Toute heure écrite sur une ligne (vente, versement, devis…) passe par ici.
// ⚠ Et depuis le 14/10/2026 (ventes de SEVERIN et ERIC), l'heure du SERVEUR :
// une horloge d'appareil fausse ne change plus rien (lib/horloge.js).
export const heureCourte = () => maintenantISO().slice(11, 16);

// ============ LE NOM DES DOCUMENTS (impression et téléchargement) ============
// ⚠ UNE SEULE RÈGLE (demande Timo, 04/09/2026 : « que le nom du client fasse
// partie du nom du fichier — normalement c'est une seule règle qui gère
// cet aspect ») : « Type - Client - Numéro ». Le titre sert à la fenêtre
// d'impression (elle propose ce nom pour « Enregistrer en PDF ») et au
// fichier PDF téléchargé. Les caractères interdits dans un nom de fichier
// sont retirés ; un morceau vide est simplement omis.
const propreFichier = (s) => String(s ?? "").replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, " ").trim();
export const nomDocument = (type, { client, numero } = {}) =>
  [propreFichier(type), propreFichier(client), propreFichier(numero)]
    .filter((x) => x && x !== "—").join(" - ");
export const fichierPdf = (type, infos) => `${nomDocument(type, infos)}.pdf`;

export const telDigits = (t) => {
  if (!t) return "";
  let num = String(t).replace(/[^0-9]/g, "");
  if (num.startsWith("0")) num = num.slice(1);
  if (!num.startsWith("228") && num.length === 8) num = "228" + num;
  return num;
};

export let COLORS = {};
export const col = (nom) => COLORS[nom] || "#475569";
export const light = (nom) => col(nom) + "14";


// Une date (iso ou "yyyy-mm-dd...") tombe-t-elle dans l'intervalle [a, b] ?
export const inP = (dt, a, b) => {
  const d = String(dt).slice(0, 10);
  return d >= a && d <= b;
};

// COLORS ne peut pas être réassigné directement par les modules qui
// l'importent (liaison ES module en lecture seule) — on passe par ce
// setter, appelé quand les boutiques (et leurs couleurs) sont chargées.
export function setColors(c) {
  COLORS = c;
}

// Compresse une photo avant stockage : sans cela, quelques clichés suffiraient
// à saturer la base. Cible : ~1000 px de large, qualité 55 % → environ 80 Ko.
// ============ BROUILLON PERSISTANT (survit à une actualisation de page) ============
// Uniquement pour le dimensionnement (demande Timo) : ces formulaires sont les
// plus longs de l'app, perdre 15 appareils saisis à cause d'une actualisation
// est le scénario le plus coûteux. Clé PROPRE À CHAQUE COMPTE (id inclus) —
// même piège que le dernier onglet mémorisé (2.98.80) : sur un appareil
// partagé, un brouillon ne doit jamais fuiter vers le compte suivant.
export function brouillonLire(cle) {
  try {
    const brut = localStorage.getItem(cle);
    return brut ? JSON.parse(brut) : null;
  } catch { return null; }
}
export function brouillonEcrire(cle, valeur) {
  try { localStorage.setItem(cle, JSON.stringify(valeur)); } catch {}
}
export function brouillonEffacer(cle) {
  try { localStorage.removeItem(cle); } catch {}
}

export function compresserPhoto(fichier, maxLargeur = 1000, qualite = 0.55) {
  return new Promise((resolve, reject) => {
    const lecteur = new FileReader();
    lecteur.onerror = () => reject(new Error("Lecture impossible"));
    lecteur.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Image illisible"));
      img.onload = () => {
        const ratio = Math.min(1, maxLargeur / img.width);
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * ratio);
        c.height = Math.round(img.height * ratio);
        const ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", qualite));
      };
      img.src = lecteur.result;
    };
    lecteur.readAsDataURL(fichier);
  });
}

// ⚠ OUVERTURE DE WHATSAPP — jamais perdue en silence (relevé par Timo,
// 18/08/2026). Les navigateurs bloquent une ouverture de fenêtre qui n'est
// pas la conséquence IMMÉDIATE d'un clic : passé environ 5 secondes, ils
// considèrent que la page agit d'elle-même. Or un envoi de devis passe par
// des calculs et des questions avant d'arriver ici.
// Quand c'était bloqué, RIEN ne le disait : l'utilisateur croyait son client
// prévenu alors qu'il n'avait rien reçu.
// window.open renvoie null quand il est bloqué. On le détecte, et on propose
// un bouton — un clic direct n'est JAMAIS bloqué, la fenêtre s'ouvre.
// ⚠ UNE SEULE règle pour fabriquer le lien WhatsApp (point A10 du relevé
// des doublons, Timo : « lance les doublons WhatsApp », 08/09/2026) : le
// numéro nettoyé (telDigits), le texte encodé, et sans numéro on ouvre
// WhatsApp pour choisir le contact. Avant, douze endroits refaisaient ce
// lien chacun à leur façon.
export const lienWhatsApp = (tel, texte) => {
  const num = telDigits(tel);
  const txt = String(texte ?? "").trim() ? `?text=${encodeURIComponent(String(texte))}` : "";
  return `https://wa.me/${num || ""}${txt}`;
};
// L'envoi : fabrique le lien, ouvre WhatsApp, et si le navigateur bloque
// l'ouverture (voir ouvrirWhatsApp), le DIT et propose un bouton dès qu'on
// lui passe de quoi poser la question (uConfirm). L'ouverture se fait de
// façon synchrone, avant tout await : un clic reste un clic.
export function envoyerWhatsApp(tel, texte, demanderConfirmation) {
  return ouvrirWhatsApp(lienWhatsApp(tel, texte), demanderConfirmation);
}
// 🪟 UNE RÈGLE POUR LA FENÊTRE QUI ACCOMPAGNE UNE OUVERTURE DE WHATSAPP
// (29/09/2026, capture Timo : « pourquoi elle vient après que le message soit
// déjà passé ? » puis « une seule règle qui régisse ces fenêtres »). Ce qui
// va se passer se dit AVANT : la fenêtre (`prevenir`, l'`uAlert` de l'écran)
// est ATTENDUE, puis WhatsApp s'ouvre. Plus aucune fenêtre APRÈS au sujet de
// l'ouverture — la personne est déjà dans WhatsApp, elle ne la lirait qu'en
// revenant, le message parti. Sans annonce, WhatsApp s'ouvre directement
// (décision « b » : quand le bouton dit déjà ce qu'il fait, pas de clic en
// plus). Le banc interdit toute phrase « s'est ouvert » après coup.
export async function ouvrirWhatsAppApresAnnonce({ tel, texte, annonce, prevenir, demanderConfirmation }) {
  // 🚫 Rien ne s'ouvrira (07/11/2026) : l'annonce « WhatsApp s'ouvre »
  // serait fausse — `ouvrirWhatsApp` dit pourquoi, une seule fois.
  if (ouvertureInterdite()) return ouvrirWhatsApp("", demanderConfirmation);
  if (annonce && typeof prevenir === "function") await prevenir(annonce);
  return envoyerWhatsApp(tel, texte, demanderConfirmation);
}
// 🚫 PERSONNE N'ÉCRIT DE SON PROPRE NUMÉRO, SAUF L'ADMINISTRATEUR (Timo,
// 07/11/2026 : « dans toute l'application, que personne ne puisse envoyer
// quoi que ce soit avec son numéro personnel, à part les administrateurs »).
// TOUTE ouverture de WhatsApp sur l'appareil passe ici (`envoyerWhatsApp`,
// `ouvrirWhatsAppApresAnnonce`) : pour un employé qui n'est pas
// administrateur, rien ne s'ouvre, et on le DIT (`prevenirOuvreur`). Le
// compte est posé par App.jsx (src/whatsapp.js, `poserContexteEnvoi`). Le
// client écrit de SON numéro (parrainage, 🔒 Mes données) : permis.
const ouvreur = { profile: null, prevenir: null };
export const poserCompteOuvreur = (profile, prevenir) => {
  ouvreur.profile = profile || null;
  if (typeof prevenir === "function") ouvreur.prevenir = prevenir;
};
export const ouvertureInterdite = () => !peutEcrireDeSonNumero(ouvreur.profile);
export async function ouvrirWhatsApp(url, demanderConfirmation) {
  if (ouvertureInterdite()) {
    if (typeof ouvreur.prevenir === "function") await ouvreur.prevenir(`🚫 ${MOTIF_NUMERO_PERSONNEL}`);
    return false;
  }
  let fenetre = null;
  try { fenetre = window.open(url, "_blank"); } catch { fenetre = null; }
  if (fenetre) return true;
  if (typeof demanderConfirmation !== "function") return false;
  const reessayer = await demanderConfirmation(
    "📵 WhatsApp n'a pas pu s'ouvrir tout seul.\n\n" +
    "Votre navigateur a bloqué l'ouverture — cela arrive quand l'enregistrement a pris quelques secondes. " +
    "Rien n'est perdu : l'enregistrement est bien fait, seul le message n'est pas parti.\n\n" +
    "Ouvrir WhatsApp maintenant ?");
  if (!reessayer) return false;
  // Ce second essai part d'un vrai clic : il n'est jamais bloqué.
  try { window.open(url, "_blank"); return true; } catch { return false; }
}
