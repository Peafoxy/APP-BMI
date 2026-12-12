// 🤝 RATTACHER UN APPORTEUR EXTERNE OU UN COMMERCIAL À UN DEVIS DÉJÀ ENVOYÉ
// (Timo, 12/12/2026 : « si c'est apporteur externe ou commercial qu'on veut
// rattacher, pourquoi envoyer encore ? On ajoute et on enregistre »).
// Ce sont des informations INTERNES : le client ne les voit pas, rien ne lui
// est donc renvoyé. Le geste n'écrit QUE l'apporteur ou l'auteur — jamais le
// matériel, les prix, le statut, la date ni le numéro du devis.
//
// Qui : l'auteur du devis, l'administrateur, le responsable commercial pour
// l'apporteur ; l'administrateur et le responsable commercial seuls pour le
// commercial (même règle que « 👥 Devis établi pour »). Quand : ⏳ Proposé ou
// ✅ Validé, PAS 💰 Payé (la vente est faite : la commission est posée), ni
// rejeté, classé sans suite ou à la corbeille.
// Imports : la règle de l'apporteur (3 % d'office, le principal seul le change).
import { critiqueApporteur, apporteurPourDettePose, TAUX_APPORTEUR_DEFAUT } from "./apporteurDevis.js";

export const STATUTS_RATTACHABLES = ["propose", "valide"];
const ROLES_TOUT_DEVIS = ["admin", "resp_commercial"];

export function motifRefusRattachement(d, profile) {
  if (!d) return "Ce devis n'existe plus.";
  const statut = d.statut || "propose";
  if (d.supprime_le || d.corbeille_le) return "Ce devis est à la corbeille.";
  if (!STATUTS_RATTACHABLES.includes(statut)) {
    return statut === "paye"
      ? "Ce devis est déjà payé : la vente est faite et sa commission posée. On ne rattache plus personne."
      : "Seul un devis ⏳ Proposé ou ✅ Validé peut recevoir un apporteur ou un commercial.";
  }
  const estAuteur = !!profile && ((d.par_id && d.par_id === profile.id) || (!d.par_id && d.par && d.par === profile.nom));
  if (!profile || !(ROLES_TOUT_DEVIS.includes(profile.role) || estAuteur)) {
    return "Seuls l'auteur du devis, l'administrateur et le responsable commercial peuvent rattacher quelqu'un à ce devis.";
  }
  return "";
}
export const peutRattacherCommercial = (profile) => !!profile && ROLES_TOUT_DEVIS.includes(profile.role);

// 🤝 L'apporteur externe : 3 % d'office ; un autre taux = le principal seul.
// `saisie` = { nom, tel, taux } ; nom vide = retirer l'apporteur.
export function rattacherApporteur(db, clientId, devisId, saisie, { profile, principal = false, quand }) {
  const client = (db.users || []).find((u) => u.id === clientId);
  const d = (client?.devis || []).find((x) => x.id === devisId);
  const refus = motifRefusRattachement(d, profile);
  if (refus) return { erreur: refus };
  const retirer = !String(saisie?.nom || "").trim();
  if (retirer && !d.apporteur_externe) return { erreur: "Ce devis n'a pas d'apporteur externe à retirer." };
  if (d.apporteur_externe?.payee) return { erreur: "La commission de cet apporteur est déjà payée : on ne la change plus." };
  let apporteur = null;
  if (!retirer) {
    const taux = principal && saisie.taux !== undefined && saisie.taux !== "" ? Number(saisie.taux) : TAUX_APPORTEUR_DEFAUT;
    const form = { actif: true, nom: saisie.nom, tel: saisie.tel || "", taux: String(taux) };
    const crit = critiqueApporteur(form, { principal });
    if (crit) return { erreur: crit };
    apporteur = { nom: String(saisie.nom).trim(), tel: String(saisie.tel || "").trim(), taux,
      ...(principal && taux !== TAUX_APPORTEUR_DEFAUT ? { taux_fixe_par: profile.nom, taux_fixe_le: quand } : {}) };
  }
  const devis = { ...d, apporteur_externe: apporteur || undefined, rattache_le: quand, rattache_par: profile.nom };
  if (!apporteur) delete devis.apporteur_externe;
  // 🔧 Pose seule déjà validée : l'apporteur vit sur la DETTE de pose — sauf déjà payé.
  const chantier = (db.clients_installes || []).find((c) => c.devis_id === d.id && c.pose_seule && c.dette_id);
  const dbApres = {
    ...db,
    users: (db.users || []).map((u) => (u.id === clientId ? { ...u, devis: (u.devis || []).map((x) => (x.id === d.id ? devis : x)) } : u)),
    dettes: chantier
      ? (db.dettes || []).map((x) => {
          if (x.id !== chantier.dette_id || x.apporteur?.payee) return x;
          if (!apporteur) { const { apporteur: _retire, ...reste } = x; return reste; }
          return { ...x, apporteur: apporteurPourDettePose(devis) };
        })
      : db.dettes,
  };
  return { db: dbApres, devis, retire: retirer };
}

// 👤 Le commercial (la commission de vente va à l'AUTEUR du devis) : le devis
// passe à son nom (`prepare_par` dit qui l'a fait), et la commande déjà créée
// à la validation (en attente d'encaissement) suit.
export function rattacherCommercial(db, clientId, devisId, auteur, { profile, quand }) {
  const client = (db.users || []).find((u) => u.id === clientId);
  const d = (client?.devis || []).find((x) => x.id === devisId);
  const refus = motifRefusRattachement(d, profile);
  if (refus) return { erreur: refus };
  if (!peutRattacherCommercial(profile)) return { erreur: "Seuls l'administrateur et le responsable commercial rattachent un commercial à un devis." };
  if (!auteur || !auteur.id) return { erreur: "Choisissez le commercial." };
  if (d.par_id === auteur.id) return { erreur: `Ce devis est déjà au nom de ${auteur.nom}.` };
  // ⚠ La base fige le commercial d'une vente / commande hors administrateur
  // (securite-53) : si une commande attend déjà, seul l'administrateur change
  // son commercial (sinon le geste partirait, la base dirait non, et tout le
  // lot resterait coincé).
  const commandeEnAttente = (db.ventes || []).some((v) => v.statut === "en_attente" && v.origine_devis?.devis_id === d.id);
  if (commandeEnAttente && profile.role !== "admin") {
    return { erreur: "Ce devis est validé : une commande attend déjà son encaissement. Seul l'administrateur peut changer son commercial." };
  }
  const devis = { ...d, par: auteur.nom, par_id: auteur.id, par_role: auteur.role, prepare_par: d.prepare_par || profile.nom,
    rattache_le: quand, rattache_par: profile.nom };
  const estCom = auteur.role === "commercial" || auteur.role === "technicien";
  const dbApres = {
    ...db,
    users: (db.users || []).map((u) => (u.id === clientId ? { ...u, devis: (u.devis || []).map((x) => (x.id === d.id ? devis : x)) } : u)),
    // La commande en attente (validation faite, pas encore encaissée) porte l'auteur.
    ventes: (db.ventes || []).map((v) => (v.statut === "en_attente" && v.origine_devis?.devis_id === d.id
      ? { ...v, commercial: estCom ? auteur.nom : null, origine_devis: { ...v.origine_devis, par_id: auteur.id, par_role: auteur.role } }
      : v)),
  };
  return { db: dbApres, devis };
}
