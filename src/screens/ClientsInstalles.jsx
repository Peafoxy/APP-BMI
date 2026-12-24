// ============================================================
// screens/ClientsInstalles.jsx — Parc client : dossiers de chantier
// (photos compressées, garantie), réception des travaux (cycle
// en cours → terminé → réceptionné/réserves), frais d'installation
// répartis entre techniciens avec part majorée du chef de chantier.
// ============================================================
import { STATUT_CHANTIER } from "../lib/libellesStatuts";
import { maintenantISO } from "../lib/horloge";
import { useState, Fragment } from "react";
import { correspond } from "../lib/suggestions";
import { Clients } from "../screens/Clients";
import { CarteChoixPosition } from "../components/Carte";
import { chiffresTel, identifiantClient, motDePasseClient, resoudreMotDePasseClient, fabriquerCompteClient, messagesNouveauClient } from "../lib/comptesClients";
import { TYPES_INSTALLATION, libelleCaisse } from "../lib/constants";
// 🔑 Les identifiants partent du numéro BMI (22/09/2026), repli WhatsApp à la main.
import { envoyerIdentifiantsDuNumeroBmi, messagesAvecLigneAcces, envoyerModele, messagesAvecLigneEnvoi } from "../whatsapp";
import { messageIdentifiants, texteEnvoi, envoiLienPv, envoiAvenant, envoiAffectation, envoiChangementAffectation, envoiInstallationClient } from "../lib/whatsappModeles";
import { changementsAffectation } from "../lib/affectationChantier";
import { uid, lignesVente, totalVente, fmt, today, dFR, col, compresserPhoto, genererJetonSignature, telDigits, nouveauMessage } from "../lib/core";
import { imprimerPV } from "../lib/impression";
import { critiquePrenom, champsCompteClient } from "../lib/clientEntreprise";
import { ListeCarnet, useTelephone, GestesLigne, GestesDetail } from "../components/ListeCarnet";
import { Field, inputCls, Panel, PanneauQuiSeMontre, uAlert, uConfirm, uPrompt, uChoix, Info, demanderMoyenPaiement, demanderDate, champRecherche, useMontrerALOuverture, revenirSurLaLigne, FormulaireRepliable, BoutonEnvoi, BoutonGeste, CarteRepliable, NoteDepliable } from "../components/ui";
import { numeroPv, champsLienPv } from "../lib/contrat";
import { ChampSuggestions } from "../components/ChampSuggestions";
import { estPrimeChantier, primesDuChantier, totalPrimesChantier } from "../lib/primeChantier";
import { envoyerAvisSortieARemettre, envoyerAvisPaiementAValider } from "../lib/avisCaisse";
import { choisirBoutiqueDebitG, caisseDuChantier, primeParLeDepot, messagesNotifSortieCaisse, boutiquesVenteDuChantier, bloquerSiLecture, refuserSaufAdmin, refuserSaufRoles, refuserSaufProprietaire, ROLES_PROGRAMMATION, statutChantier, debloquerCommissionsReception, construirePaiementPrime, envoyerAvisPrimePayee, envoyerAvisTache, primeDejaPayee, retenueOutilPourPrime, resteAPayer, memeNumero, marqueEspace, chantiersDeLEspaceRegarde, boutiqueDuChantier, techniciensDeLEspace, utilisateursDeLEspace, espaceDuChantier, estCompteFormation } from "../lib/calculs";
import { ficheParId } from "../lib/banques";
import { InterventionsDuChantier, StatistiquesPannes } from "../components/Interventions";
import { useFiltrePeriode } from "../components/FiltrePeriode";
import { peutVoirStatistiques, resumeInterventions } from "../lib/interventions";
import { etatPose, libelleEncaissementPose, critiqueProgrammationPose, peutEncaisserPose } from "../lib/poseSeule";
import { encaisserDettePose } from "../components/encaissementPose";
import { mettreALaCorbeille, DUREE_CORBEILLE_JOURS } from "../lib/corbeille";
import { achatsActifs, argentDuChantier, venteDuChantier, detteDuChantier, critiqueTerminerChantier } from "../lib/achatsChantier";
import { estAdminPrincipal } from "../lib/calculs";
// Timo (13/09/2026) : les petites dépenses rattachées au chantier sont
// déduites des frais d'installation AVANT le partage entre techniciens.
import { totalDepensesChantier, depensesDuChantier, depenseCompteAuChantier, fraisAPartager } from "../lib/depensesChantier";
import { ArgentDuChantier } from "../components/ArgentChantier";
import { travauxSolde, filtreEspaceAffichage } from "../lib/calculs";
import { factureMontant, coutTravaux, margeTravaux } from "../lib/travaux";
import { dateApresMois, critiqueEntretienFait, marquerEntretienFait, dernierEntretien, MOIS_ENTRE_ENTRETIENS, MARQUE_TACHE_ENTRETIEN } from "../lib/rappelEntretien";
import { useRetour } from "../retour";
import { versEcran } from "../lib/cibleNotification";

// ============ FRAIS D'INSTALLATION ============
// Les frais facturés au client sont répartis entre les techniciens présents sur le
// chantier. Timo (29/09/2026, « b, mais… PART DE BMI ») : L'ENTREPRISE prend
// d'abord son pourcentage, et LE RESTE est partagé ÉGALEMENT entre les
// techniciens présents, le chef du chantier compris — le chef n'a plus de part
// majorée (avant : « part du chef » + une part égale, qui donnait 70 % au chef
// quand on tapait 60, sans que le mot le dise).
const PART_BMI_DEFAUT = 0;
const MAJORATION_CHEF_DEFAUT = 7;

// Qui peut intervenir sur un chantier

// ============ DOSSIER DE CHANTIER ============
const MAX_PHOTOS = 6;

// Fin de garantie = date d'installation + N mois
const finGarantie = (c) => {
  if (!c.date_installation || !c.garantie_mois) return null;
  const d = new Date(c.date_installation);
  d.setMonth(d.getMonth() + Number(c.garantie_mois));
  return d.toISOString().slice(0, 10);
};
const garantieActive = (c) => {
  const f = finGarantie(c);
  return f ? f >= today() : false;
};

// ============ RÉCEPTION DES TRAVAUX ============
const chefDuChantier = (c) => (c.equipe || []).find((e) => e.chef);
// Le chef de CE chantier, ou l'administrateur, peut le déclarer terminé.
// ⚠ 07/11/2026 (KOFFIVI MASSA : « En attente de signature » alors que rien
// n'était parti) : un lien posé depuis le 07/11 se dit « pas encore parti »
// tant qu'aucune ligne « lien de signature » de CE chantier, du numéro BMI,
// ne l'a suivi. Avant cette date, les lignes ne portaient pas le chantier :
// on ne dit rien (on ne crie pas à tort).
const DEBUT_SUIVI_LIEN_PV = "2026-11-07T12:00:00.000Z";
export const lienPvPasParti = (c, messages) => {
  const le = String(c?.contrat_jeton_le || "");
  if (!le || le < DEBUT_SUIVI_LIEN_PV) return false;
  return !(messages || []).some((m) => m && m.wa_modele === "lien_signature_pv" && m.chantier_id === c.id && String(m.ts || "") >= le);
};

const peutTerminer = (c, profile, isAdmin) =>
  statutChantier(c) === "en_cours" && (isAdmin || chefDuChantier(c)?.user_id === profile.id);

const techniciensActifs = (db) => (db.users || []).filter((u) => {
  if (u.actif === false) return false;
  if (!["technicien", "technicien_bmi"].includes(u.role)) return false;
  // Le technicien BMI est salarié : toujours affectable. Seul le technicien
  // COMMISSION peut se retirer en se déclarant indisponible.
  if (u.role === "technicien" && u.indisponible === true) return false;
  return true;
});

// Calcule la répartition proposée. Timo (29/09/2026, « b, lance mais au lieu
// de 15, mets 7 % ») : BMI garde part_bmi, le reste va aux techniciens
// présents, et la part du CHEF dépasse celle de chacun des autres de
// majoration_chef % (7 d'office) : chef = autre × 1,07. Ex. 4 techniciens,
// 40 % à partager → les autres 9,83 %, le chef 10,51 %.
// ⚠ Les parts étaient arrondies CHACUNE au dixième, sans jamais vérifier leur
// somme. Avec 7 ou 9 techniciens (60 / 7 = 8,571… → 8,6) le total montait à
// 100,2 ou 100,3 % : BMI distribuait plus que les frais facturés au client,
// et l'ancienne tolérance de 100,5 % laissait passer l'écart en silence.
// On arrondit les parts des NON-CHEFS, et le chef reçoit le reste exact — la
// somme des techniciens fait toujours 100 % − la part de BMI, au centième près.
function repartitionProposee(equipeIds, chefId, partBmi, majorationChef) {
  const n = equipeIds.length;
  if (!n) return {};
  const reste = Math.min(100, Math.max(0, 100 - Number(partBmi || 0)));
  const m = Math.max(0, Number(majorationChef || 0)) / 100;
  const chef = equipeIds.includes(chefId) ? chefId : equipeIds[0];
  const partAutre = Math.round((reste / (n + m)) * 100) / 100;
  const r = {};
  let distribue = 0;
  equipeIds.forEach((id) => {
    if (id === chef) return;
    r[id] = partAutre;
    distribue += partAutre;
  });
  r[chef] = Math.max(0, Math.round((reste - distribue) * 100) / 100);
  return r;
}

const fraisRepartis = (c) => (c.equipe || []).reduce((s, e) => s + Number(e.montant || 0), 0);

// ============ CLIENTS INSTALLÉS (parc client) ============

// `dossierInitial` : pour le banc seul (le dossier d'un chantier rendu ouvert).
export function ClientsInstalles({ db, save, profile, isAdmin, dossierInitial = null, telephoneInitial = false }) {
  const telephone = useTelephone(telephoneInitial);
  const estChef = !!profile.chef_equipe;
  // 30/09/2026 (chapitre 15 du manuel) : le technicien BMI aussi — il n'était
  // pas compté, et un technicien BMI de l'équipe (non chef) ne voyait pas le
  // chantier où il intervient (règle de Timo : ses dossiers + ceux où il travaille).
  const estTechnicien = profile.role === "technicien" || profile.role === "technicien_bmi";
  // Un technicien voyait TOUT auparavant (au même titre qu'un chef d'équipe
  // ou un admin) — demande Timo : il ne doit voir que SES PROPRES dossiers
  // (créés par lui) et ceux où il intervient réellement (présent dans
  // l'équipe du chantier). Le chef d'équipe et l'admin gardent leur vue
  // complète, inchangée.
  // 🗂 + l'assistant(e) de direction (01/11/2026) : tout, en lecture seule.
  const voitTout = isAdmin || estChef || profile.role === "assistant_direction";

  const vide = { nom: "", prenom: "", tel: "", type_installation: TYPES_INSTALLATION[0], date_installation: today(), date_entretien: "", localisation: "", adresse_contrat: "", lat: null, lng: null, user_id: "", vente_id: "", garantie_mois: "24", equipe_prevue: [], chef_prevu: "", materiel: [] };
  const [f, setF] = useState(vide);
  // ➕ Formulaire fermé d'office (règle commune FormulaireRepliable, 06/10/2026),
  // replié après l'enregistrement.
  const [nouveauOuvert, setNouveauOuvert] = useState(false);
  const [carteOuverte, setCarteOuverte] = useState(false);
  const [q, setQ] = useState("");
  // 🧾 25/09/2026 : ce que le reçu WhatsApp d'un versement est devenu.
  const [noteRecuWa, setNoteRecuWa] = useState("");
  const [filtreEntretien, setFiltreEntretien] = useState(false);
  // ⚠ LE MUR (30/09/2026) : la liste « Vente rattachée » lisait db.ventes EN
  // ENTIER — l'administrateur principal, qui charge les deux espaces, pouvait
  // rattacher une vente d'entraînement à un vrai chantier. L'espace regardé seul.
  const ventesDeLEspace = (db.ventes || []).filter(filtreEspaceAffichage(db, profile));

  // Comptes de rôle "client" pas encore rattachés à une fiche (pour lier un accès à l'app)
  // ⚠ Cloisonnement (29/08/2026) : sans ce filtre, on pouvait rattacher un
  // VRAI chantier au compte d'un client d'entraînement — et l'inverse.
  const comptesClientsLibres = utilisateursDeLEspace(db, profile).filter((u) => u.role === "client" && u.actif !== false && !(db.clients_installes || []).some((c) => c.user_id === u.id));

  // ---- CRÉER UN COMPTE CLIENT SUR PLACE ----
  // Tout employé peut créer un compte CLIENT — et RIEN d'autre. Le rôle est
  // imposé dans le code : impossible de fabriquer un vendeur ou un admin par ce
  // chemin. C'est ce qui permet au technicien ou au vendeur, face au client,
  // de lui ouvrir son espace immédiatement.
  // UNE SEULE règle d'identifiants dans toute l'application (fabriquerCompteClient) :
  // nom + téléphone suffisent, le mot de passe est CALCULÉ — donc recalculable,
  // donc renvoyable au client à tout moment sans jamais être stocké en clair.
  const creerCompteClient = async () => {
    if (bloquerSiLecture(db, profile)) return;

    const nom = (f.nom || "").trim();
    const tel = (f.tel || "").trim();
    if (!nom || chiffresTel(tel).length < 4) {
      uAlert("Renseignez d'abord le NOM et le NUMÉRO du client dans la fiche.\n\nLe mot de passe en est déduit automatiquement.");
      return;
    }

    // 29/09/2026 (« C a ») : le prénom est FACULTATIF (24/12/2026).
    const refusPrenom = critiquePrenom(f.prenom);
    if (refusPrenom) { uAlert(refusPrenom); return; }

    const identifiant = identifiantClient(db, nom, tel);
    const { motDePasse } = await resoudreMotDePasseClient(db, nom, tel);
    if (!await uConfirm(
      `Créer le compte client de ${nom.toUpperCase()} ?\n\n` +
      `👤 Identifiant : ${identifiant}\n🔑 Mot de passe : ${motDePasse}\n\n` +
      `Remettez-lui ces identifiants : c'est avec eux qu'il suivra son installation et réceptionnera les travaux.`
    )) return;

    const { user } = await fabriquerCompteClient(db, nom, tel, profile.nom, { ...marqueEspace(db, profile), ...champsCompteClient(nom, f.prenom) });
    save({ ...db, users: [...db.users, user], messages: [...messagesNouveauClient(db, user, profile), ...(db.messages || [])] }, `Compte CLIENT « ${user.nom} » créé par ${profile.nom}`);
    setF((p) => ({ ...p, user_id: user.id }));
    // Envoi automatique des identifiants par WhatsApp.
    if (await uConfirm(`✅ Compte créé.\n\n👤 ${identifiant}\n🔑 ${motDePasse}\n\nEnvoyer ces identifiants au client par WhatsApp ?`)) {
      // ⚠ LE MUR : l'espace du COMPTE CRÉÉ, jamais celui de qui clique.
      const r = await envoyerIdentifiantsDuNumeroBmi({ nomAffiche: nom, identifiant, motDePasse, tel, role: "client", espaceFormation: !!user.formation, demanderConfirmation: uConfirm, prevenir: uAlert });
      if (r && r.auto) save((etat) => ({ ...etat, messages: messagesAvecLigneAcces(etat.messages, { profile, client: user, envoi: r }) }));
      const m = messageIdentifiants(nom, r); if (m) uAlert(m);
    }
  };

  // ---- MATÉRIEL POSÉ ----
  const [mat, setMat] = useState({ nom: "", qte: "", serie: "" });

  // Reprend automatiquement les articles de la vente rattachée : plus de double saisie.
  // ⚠ CORRECTIF : avant, cette fonction préremplissait juste le nom/téléphone
  // en texte libre, SANS JAMAIS chercher si un compte client existait déjà —
  // d'où le message « aucun compte rattaché » même quand le client avait
  // bel et bien un compte, simplement parce que personne ne l'avait
  // sélectionné à la main dans le menu déroulant plus bas.
  const chargerDepuisVente = (venteId) => {
    const v = ventesDeLEspace.find((x) => x.id === venteId);
    if (!v) { setF((p) => ({ ...p, vente_id: "" })); return; }
    const lignes = lignesVente(v).map((l) => ({ nom: l.article, qte: Number(l.qte), serie: "" }));
    const telVente = chiffresTel(v.tel);
    const motsNom = (v.client || "").trim().split(/\s+/).filter(Boolean);
    // On cherche un compte "client" déjà existant correspondant à cette vente :
    // d'abord par téléphone (le plus fiable), puis par nom si pas de téléphone.
    const compteTrouve = db.users.find((u) => u.role === "client" && u.actif !== false && (
      // ⚠ memeNumero (audit du 29/08/2026) : avec les chiffres bruts, un
      // numéro noté avec l'indicatif ne retrouvait pas son compte — et le
      // client ne voyait jamais son installation dans son espace.
      (telVente.length >= 6 && memeNumero(u.tel, v.tel))
      || (v.client && (u.nom_complet || u.nom_base || u.nom || "").trim().toLowerCase() === v.client.trim().toLowerCase())
    ));
    setF((p) => ({
      ...p,
      vente_id: venteId,
      materiel: lignes,
      prenom: p.prenom || (motsNom.length > 1 ? motsNom.slice(0, -1).join(" ") : ""),
      nom: p.nom || (motsNom.length ? motsNom.slice(-1)[0] : ""),
      tel: p.tel || v.tel || "",
      user_id: p.user_id || compteTrouve?.id || "",
    }));
  };

  const ajouterMateriel = () => {
    if (!mat.nom.trim()) { uAlert("Indiquez le matériel."); return; }
    const q = Number(mat.qte) || 1;
    setF((p) => ({ ...p, materiel: [...(p.materiel || []), { nom: mat.nom.trim(), qte: q, serie: mat.serie.trim() }] }));
    setMat({ nom: "", qte: "", serie: "" });
  };

  // ---- ÉQUIPE PRÉVUE (avant le chantier) ----
  const basculerTechPrevu = (id) => {
    setF((p) => {
      const eq = (p.equipe_prevue || []).includes(id)
        ? p.equipe_prevue.filter((x) => x !== id)
        : [...(p.equipe_prevue || []), id];
      const chef = eq.includes(p.chef_prevu) ? p.chef_prevu : (eq[0] || "");
      return { ...p, equipe_prevue: eq, chef_prevu: chef };
    });
  };

  // ---- PHOTOS DU CHANTIER ----
  const ajouterPhoto = async (c, fichier) => {
    if (bloquerSiLecture(db, profile)) return;
    if (!fichier) return;
    if ((c.photos || []).length >= MAX_PHOTOS) { uAlert(`Maximum ${MAX_PHOTOS} photos par chantier.`); return; }
    try {
      const data = await compresserPhoto(fichier);
      const photo = { id: uid(), data, par: profile.nom, date: today() };
      save({
        ...db,
        clients_installes: db.clients_installes.map((x) => (x.id === c.id ? { ...x, photos: [...(x.photos || []), photo] } : x)),
      }, `Photo ajoutée au chantier ${c.nom} ${c.prenom} (par ${profile.nom})`);
    } catch (e) {
      uAlert("Photo illisible : " + e.message);
    }
  };

  const supprimerPhoto = async (c, photoId) => {
    if (refuserSaufAdmin(profile, "Supprimer une photo de chantier")) return;
    if (!await uConfirm("Supprimer cette photo ?")) return;
    save({
      ...db,
      clients_installes: db.clients_installes.map((x) => (x.id === c.id ? { ...x, photos: (x.photos || []).filter((p) => p.id !== photoId) } : x)),
    }, `Photo supprimée — chantier ${c.nom}`);
  };

  // ---- 🎁 OFFRIR UN CADEAU (administrateur uniquement) ----
  // Le client est prévenu DANS SON ESPACE, et par un message. Il vient le chercher
  // en boutique — c'est aussi une occasion de le revoir.
  const offrirCadeau = async (c) => {
    if (refuserSaufAdmin(profile, "Offrir un cadeau")) return;
    if (c.cadeau && !c.cadeau.retire) {
      if (!await uConfirm(`Un cadeau est déjà en attente pour ${c.prenom} ${c.nom}.\n\nLe remplacer ?`)) return;
    }

    const quoi = await uPrompt(`🎁 Cadeau pour ${c.prenom} ${c.nom}\n\nQue lui offrez-vous ?\n(ex : une lampe solaire, un bon d'entretien gratuit...)`, "");
    if (quoi === null || !quoi.trim()) return;

    const bqs = boutiquesVenteDuChantier(db, profile, c).map((b) => b.nom);
    if (bqs.length === 0) { uAlert("Aucune boutique enregistrée."); return; }
    const ou = await uPrompt(`Où doit-il venir le récupérer ?\n\n(${bqs.join(" / ")})`, bqs[0]);
    if (ou === null) return;
    const boutique = bqs.find((b) => b.toLowerCase() === String(ou).trim().toLowerCase());
    if (!boutique) { uAlert("Boutique inconnue."); return; }

    const cadeau = {
      id: uid(), date: today(), par: profile.nom,
      quoi: quoi.trim(), boutique, retire: false,
    };

    // Le message : il le verra même s'il ne regarde pas sa fiche.
    const message = c.user_id ? nouveauMessage(profile, {
      canal: "support", client_id: c.user_id, vers: versEcran("espace_client"),
      texte: `🎁 Bonne nouvelle ! BMI Togo vous offre : ${quoi.trim()}.\n\nPassez le récupérer à la boutique ${boutique}. À très bientôt !`,
    }) : null;

    save({
      ...db,
      clients_installes: db.clients_installes.map((x) => (x.id === c.id ? { ...x, cadeau } : x)),
      messages: message ? [message, ...(db.messages || [])] : (db.messages || []),
    }, `🎁 Cadeau « ${quoi.trim()} » offert à ${c.prenom} ${c.nom} — à retirer à ${boutique}`);

    uAlert(c.user_id
      ? `🎁 C'est fait.\n\n${c.prenom} ${c.nom} voit le cadeau dans son espace client et a reçu un message.`
      : `🎁 Cadeau enregistré.\n\n⚠ Ce client n'a PAS de compte : il ne sera pas prévenu automatiquement. Appelez-le.`);
  };

  const marquerRetire = async (c) => {
    if (refuserSaufAdmin(profile, "Marquer un cadeau comme retiré")) return;
    if (!await uConfirm(`Confirmer que ${c.prenom} ${c.nom} a bien récupéré son cadeau ?`)) return;
    save({
      ...db,
      clients_installes: db.clients_installes.map((x) => (x.id === c.id
        ? { ...x, cadeau: { ...x.cadeau, retire: true, retire_le: today() } }
        : x)),
    }, `🎁 Cadeau retiré par ${c.prenom} ${c.nom}`);
  };

  // ---- OBSERVATIONS DU TECHNICIEN ----
  const ecrireObservation = async (c) => {
    if (bloquerSiLecture(db, profile)) return;
    const txt = await uPrompt(`Observation du technicien — ${c.prenom} ${c.nom}\n\n(matériel particulier, difficulté rencontrée, conseil au client...)`, "");
    if (txt === null || !txt.trim()) return;
    const obs = { id: uid(), date: today(), par: profile.nom, texte: txt.trim() };
    save({
      ...db,
      clients_installes: db.clients_installes.map((x) => (x.id === c.id ? { ...x, observations: [obs, ...(x.observations || [])] } : x)),
    }, `Observation ajoutée — chantier ${c.nom} ${c.prenom}`);
  };

  // Le dossier détaillé, ouvert fiche par fiche
  const [dossierOuvert, setDossierOuvert] = useState(dossierInitial);
  // 📊 Les statistiques des pannes (17/11/2026) : fermées d'office, période libre.
  const [statsPannes, setStatsPannes] = useState(false);
  const periodePannes = useFiltrePeriode();
  useRetour(statsPannes, () => setStatsPannes(false));
  // ⬅ La touche retour referme le dossier (Timo, 13/10/2026, « A a »).
  useRetour(!!dossierOuvert, () => setDossierOuvert(null));

  const ajouter = async () => {
    if (!f.nom.trim() || !f.tel.trim()) { uAlert("Le nom et le numéro du client sont obligatoires."); return; }
    // Sans compte rattaché, le client ne pourra JAMAIS réceptionner les travaux.
    // On le signale maintenant, pas à la fin du chantier.
    if (!f.user_id) {
      const ok = await uConfirm(
        `⚠ Aucun compte client rattaché.\n\n${f.prenom} ${f.nom} ne pourra pas suivre son installation dans un espace client. Il signera quand même le PV de réception, par le lien envoyé sur WhatsApp.\n\nPour lui ouvrir un compte : bouton « + Créer » à côté de « Compte client ».\n\nCréer quand même la fiche sans compte ?`
      );
      if (!ok) return;
    }
    // L'équipe prévue devient l'équipe du chantier. Les montants restent à 0 :
    // ils seront calculés plus tard, quand l'administrateur répartira les frais.
    const equipe = (f.equipe_prevue || []).map((id) => {
      const u = db.users.find((x) => x.id === id);
      return { user_id: id, nom: u ? u.nom : "?", chef: id === f.chef_prevu, pct: 0, montant: 0, paye: false };
    });
    const c = {
      id: uid(), date: today(),
      commercial: profile.role === "admin" ? (f.commercial || null) : profile.nom,
      ...f, user_id: f.user_id || null, statut: "en_cours",
      equipe, garantie_mois: Number(f.garantie_mois || 0),
      // ⚠ 15/09/2026 : la fiche NAÎT dans l'espace regardé et le porte. Sans
      // cette marque, un chantier créé à la main (donc sans boutique) était
      // visible dans les DEUX espaces. « Faire toujours confiance à l'espace. »
      ...marqueEspace(db, profile),
    };
    delete c.equipe_prevue; delete c.chef_prevu;
    save({ ...db, clients_installes: [c, ...(db.clients_installes || [])] }, `Nouveau client installé « ${f.prenom} ${f.nom} » (${f.type_installation})`);
    setF(vide);
    setNouveauOuvert(false);
    setCarteOuverte(false);
  };

  const supprimer = async (c) => {
    if (bloquerSiLecture(db, profile)) return;
    if (refuserSaufProprietaire(profile, c.commercial, "Supprimer une fiche chantier")) return;
    // ⚠ Supprimer un chantier dont des primes ont été PAYÉES laisse en caisse
    // des dépenses qui ne se rattachent plus à rien : impossible de savoir à
    // quoi correspond la sortie d'argent, ni de l'annuler proprement.
    const primesPayees = (c.equipe || []).filter((e) => e.paye && Number(e.montant || 0) > 0);
    if (primesPayees.length) {
      uAlert(
        `Suppression impossible : ${primesPayees.length} prime(s) d'installation ont déjà été payées sur ce chantier ` +
        `(${fmt(primesPayees.reduce((s, e) => s + Number(e.montant || 0), 0))} au total).\n\n` +
        `Supprimer la fiche laisserait ces sorties d'argent en caisse sans plus rien à quoi les rattacher.\n\n` +
        `➡ Si ce chantier est une erreur, annulez d'abord les paiements depuis 📤 Dépenses, puis revenez ici.`);
      return;
    }
    // 🏗 Du matériel est parti pour ce chantier (11/10/2026) : la fiche porte
    // ses achats et le stock qu'ils ont sorti. On les annule d'abord.
    const achatsEnCours = achatsActifs(c);
    if (achatsEnCours.length) {
      uAlert(`Suppression impossible : ${achatsEnCours.length} achat(s) de matériel ont été faits pour ce chantier (${achatsEnCours.map((a) => a.numero).join(", ")}).\n\nSupprimer la fiche laisserait ce matériel sorti du stock sans chantier. Faites-les d'abord annuler par l'administrateur (💰 Ventes → 🏗 Achats chantier → ↩ Annuler) : le matériel reviendra en stock.`);
      return;
    }
    // Un chantier réceptionné (a fortiori avec un PV signé) est une pièce du
    // dossier client : on ne l'efface pas par simple clic.
    const receptionne = statutChantier(c) === "receptionne";
    const enAttente = (c.equipe || []).filter((e) => e.demande_prime).length;
    const avertissements = [
      receptionne ? `⚠ Ce chantier est RÉCEPTIONNÉ${c.contrat_numero ? ` et un PV existe (${c.contrat_numero})` : ""} : c'est une pièce du dossier client.` : "",
      enAttente ? `⚠ ${enAttente} demande(s) de paiement de prime en attente chez un vendeur seront annulées.` : "",
    ].filter(Boolean).join("\n");
    // ⚠ CORBEILLE (2.101.56, demande Timo) : la fiche n'est plus effacée
    // partout d'un coup. Elle est mise de côté ${DUREE_CORBEILLE_JOURS} jours,
    // visible et restaurable par l'administrateur principal (⚙ Paramètres →
    // 🗑 Corbeille), puis effacée pour de bon.
    if (!await uConfirm(`Supprimer la fiche de « ${c.prenom || ""} ${c.nom} » ?${avertissements ? `\n\n${avertissements}` : ""}\n\nElle sera mise à la corbeille ${DUREE_CORBEILLE_JOURS} jours : l'administrateur principal pourra la restaurer pendant ce délai. Ensuite, elle sera effacée définitivement.`)) return;
    save(mettreALaCorbeille(db, "clients_installes", c.id, profile),
      `🗑 Fiche client installé « ${c.nom} » mise à la corbeille${receptionne ? " (chantier RÉCEPTIONNÉ)" : ""} par ${profile.nom}`);
  };

  // ---- FRAIS D'INSTALLATION ----
  // L'admin saisit les frais facturés, désigne le chef DU CHANTIER, coche les
  // techniciens présents, et l'application propose la répartition.
  const [chantier, setChantier] = useState(null); // fiche en cours de répartition
  const refFrais = useMontrerALOuverture(chantier);
  // Timo (29/09/2026) : ce qu'on ouvre se voit — le dossier et les frais
  // s'ouvrent au-dessus de la liste, la page vient à eux.
  const refDossier = useMontrerALOuverture(dossierOuvert);
  const [rep, setRep] = useState({ frais: "", chef: "", partBmi: String(PART_BMI_DEFAUT), majChef: String(MAJORATION_CHEF_DEFAUT), equipe: [], pcts: {} });
  // ⚠ CLOISONNEMENT (2.100.38) — la liste des techniciens ne regardait aucun
  // espace : on pouvait affecter un VRAI technicien à un chantier
  // d'entraînement (et l'inverse). Sa part de frais était alors calculée à son
  // nom, et payable depuis une vraie caisse. C'est l'espace du CHANTIER qui
  // décide, pas celui de la personne qui regarde — sinon l'administrateur,
  // qui voit les deux, resterait libre de mélanger. Sur le formulaire de
  // création (pas encore de chantier), c'est l'espace du compte connecté.
  const tousLesTechs = techniciensActifs(db);
  const techsPour = (c) => techniciensDeLEspace(db, tousLesTechs, espaceDuChantier(db, c, profile));
  // ⚠ Timo (14/09/2026, « débat clos ») : plus AUCUNE mention des techniciens
  // de l'autre espace. En réel, un technicien de formation n'existe pas ; il
  // n'y a rien à signaler. La liste est simplement celle de l'espace regardé.
  // L'admin et le responsable commercial programment les chantiers.
  const peutProgrammer = isAdmin || profile.role === "resp_commercial";

  // État d'édition de la programmation, par chantier
  const [prog, setProg] = useState({}); // { [id]: { date, equipe:[], chef } }
  const progDe = (c) => prog[c.id] || {
    date: c.date_installation || "",
    equipe: (c.equipe || []).map((e) => e.user_id),
    chef: (c.equipe || []).find((e) => e.chef)?.user_id || "",
  };
  const setProgDe = (c, patch) => setProg((p) => ({ ...p, [c.id]: { ...progDe(c), ...patch } }));

  const basculerTechProg = (c, id) => {
    const p = progDe(c);
    const equipe = p.equipe.includes(id) ? p.equipe.filter((x) => x !== id) : [...p.equipe, id];
    const chef = equipe.includes(p.chef) ? p.chef : (equipe[0] || "");
    setProgDe(c, { equipe, chef });
  };

  const enregistrerProgrammation = async (c) => {
    if (refuserSaufRoles(profile, ROLES_PROGRAMMATION, "Programmer une installation")) return;
    const p = progDe(c);
    if (!p.date) { uAlert("Choisissez la date d'installation."); return; }
    if (p.equipe.length === 0) { uAlert("Affectez au moins un technicien."); return; }
    if (!p.chef) { uAlert("Désignez le chef d'équipe ⭐."); return; }
    // ⚠ Pose seule : pas de programmation avant les 70 % (Timo, 29/09/2026 :
    // « dès que les 70 % sont payés, on programme l'installation »).
    // Revérifié ICI sur la dette fraîche.
    const refusPose = critiqueProgrammationPose(c, (db.dettes || []).find((x) => x.id === c.dette_id), fmt);
    if (refusPose) { uAlert(refusPose); return; }
    const equipe = p.equipe.map((id) => {
      const u = db.users.find((x) => x.id === id);
      const ancien = (c.equipe || []).find((e) => e.user_id === id);
      return ancien ? { ...ancien, chef: id === p.chef, nom: u?.nom || ancien.nom }
                    : { user_id: id, nom: u?.nom || "?", chef: id === p.chef, pct: 0, montant: 0, paye: false };
    });

    // Qui est prévenu, et de quoi (12/10/2026, « Aa, Ba, Ca ») : UNE règle,
    // `changementsAffectation` — les nouveaux et le nouveau chef reçoivent
    // l'affectation ; un retiré, un chef remplacé, un chantier déplacé
    // reçoivent le changement. Rien de changé → personne n'est prévenu.
    const dateAvant = c.date_installation || "";
    const dateAChange = dateAvant !== p.date;
    const { principal, changements } = changementsAffectation({ equipe: c.equipe, date: dateAvant }, { equipe, date: p.date });
    const avis = [
      ...principal.map((e) => ({ e, texte: `📅 Vous avez été affecté${e.chef ? " comme chef d'équipe ⭐" : ""} à l'installation de ${c.prenom} ${c.nom} le ${dFR(p.date)}${c.localisation ? ` (${c.localisation})` : ""}.` })),
      ...changements.map(({ e, phrase }) => ({ e, texte: `📅 Changement sur l'installation de ${c.prenom} ${c.nom} : ${phrase}` })),
    ];
    const messagesNotif = avis.map(({ e, texte }) => nouveauMessage(profile, { a_id: e.user_id, vers: versEcran("parc", "", c.id), texte }));

    // Le CLIENT aussi doit savoir — surtout s'il avait émis des réserves et
    // attend un passage de rattrapage. Sans ce message, il n'avait aucun moyen
    // de savoir qu'une date (nouvelle ou changée) venait d'être fixée.
    const messageClient = (c.user_id && dateAChange) ? [nouveauMessage(profile, {
      a_id: c.user_id, vers: versEcran("espace_client"),
      texte: dateAvant
        ? `📅 La date de votre installation a été mise à jour : ${dFR(p.date)}${c.localisation ? ` (${c.localisation})` : ""}.`
        : `📅 Votre installation est programmée le ${dFR(p.date)}${c.localisation ? ` (${c.localisation})` : ""}.`,
    })] : [];

    save({
      ...db,
      clients_installes: db.clients_installes.map((x) => (x.id === c.id
        ? { ...x, date_installation: p.date, equipe, a_programmer: false }
        : x)),
      messages: [...messagesNotif, ...messageClient, ...(db.messages || [])],
    }, `📅 Installation de ${c.prenom} ${c.nom} programmée le ${dFR(p.date)} — chef ${db.users.find((u) => u.id === p.chef)?.nom || "?"}`);
    // 📲 Puis le WhatsApp du numéro BMI, à chacun (sans question ni repli).
    const phrasesWa = await envoyerAvisAffectation(c, p.date, equipe, principal, changements);
    const phraseClient = await envoyerAvisClient(c, p.date, dateAvant, equipe);
    if (phraseClient) phrasesWa.push(phraseClient);
    uAlert(`✅ Installation programmée le ${dFR(p.date)}.\n\nLe chef d'équipe pourra marquer les travaux terminés le jour venu.${messagesNotif.length ? `\n\n${messagesNotif.length} membre(s) de l'équipe ont été notifiés par message.` : ""}${messageClient.length ? `\nLe client a aussi été prévenu par message.` : ""}${phrasesWa.length ? `\n\n${phrasesWa.join("\n")}` : ""}`);
  };

  // 📲 Le CLIENT prévenu par WhatsApp (12/10/2026, « Ab, Bb, Ca ») : la
  // programmation, puis tout déplacement de date (`envoiInstallationClient`
  // décide) ; le numéro du chef d'équipe dedans. ⚠ LE MUR : l'espace du
  // CHANTIER ; un compte client bloqué ne reçoit rien. Sans numéro, c'est DIT.
  const envoyerAvisClient = async (c, date, dateAvant, equipe) => {
    const chefLigne = equipe.find((e) => e.chef);
    const chef = chefLigne ? ficheParId(db.users, chefLigne.user_id) : null;
    const envoi = envoiInstallationClient({ chantier: c, date, dateAvant, chefNom: chef?.nom_complet || chefLigne?.nom, chefTel: chef?.tel });
    if (!envoi) return "";
    if (espaceDuChantier(db, c, profile) === true) return "";
    const compte = c.user_id ? ficheParId(db.users, c.user_id) : null;
    if (compte?.bloque) return "";
    if (String(c.tel || "").replace(/\D/g, "").length < 8) return `📲 Le client n'a pas reçu de WhatsApp : sa fiche n'a pas de numéro.`;
    const { envoyerRecuSansQuestion } = await import("../whatsapp.js");
    return envoyerRecuSansQuestion({ envoi, tel: c.tel, nom: `${c.prenom || ""} ${c.nom || ""}`.trim(), espaceFormation: false, save, profile, ref: { chantier_id: c.id }, noms: { titre: "Avis au client", sujet: "L'avis au client" } });
  };

  // 📲 L'avis WhatsApp d'affectation (12/10/2026). ⚠ LE MUR : l'espace du
  // CHANTIER (jamais celui de qui clique), ou un technicien de formation →
  // rien ne part. « A a » : le numéro du client au chef seulement
  // (`envoiAffectation`). Une fiche sans numéro est DITE, jamais tue.
  const envoyerAvisAffectation = async (c, date, equipe, principal, changements) => {
    const chantierFormation = espaceDuChantier(db, c, profile) === true;
    const { envoyerRecuSansQuestion } = await import("../whatsapp.js");
    const phrases = [];
    const envoyer = async (e, envoi, noms) => {
      const fiche = ficheParId(db.users, e.user_id);
      if (!fiche || !envoi) return;
      const formation = chantierFormation || estCompteFormation(db, fiche);
      if (formation) return;
      if (String(fiche.tel || "").replace(/\D/g, "").length < 8) {
        phrases.push(`📲 Aucun avis WhatsApp : la fiche de ${e.nom} n'a pas de numéro (👥 Utilisateurs → ⋯ Gérer → 📞).`);
        return;
      }
      const r = await envoyerRecuSansQuestion({ envoi, tel: fiche.tel, nom: e.nom, espaceFormation: formation, save, profile, ref: { chantier_id: c.id }, noms });
      if (r) phrases.push(r);
    };
    for (const e of principal) {
      const fiche = ficheParId(db.users, e.user_id);
      await envoyer(e, envoiAffectation({ technicien: fiche?.nom_complet || e.nom, estChef: !!e.chef, chantier: c, date, equipe }), { titre: "Avis d'affectation", sujet: "L'avis d'affectation" });
    }
    for (const { e, phrase } of changements) {
      const fiche = ficheParId(db.users, e.user_id);
      await envoyer(e, envoiChangementAffectation({ technicien: fiche?.nom_complet || e.nom, chantier: c, changement: phrase }), { titre: "Avis de changement", sujet: "L'avis de changement" });
    }
    // 24/12/2026 (VALDO, « lance les deux ») : celui qui n'a rien reçu est
    // DIT, avec la raison — jamais un silence. Déjà dans l'équipe, date
    // inchangée : la règle ne renvoie l'avis qu'aux nouveaux, au nouveau chef
    // et à un changement de date ; « 📲 Renvoyer l'avis » le fait à la main.
    const prevenus = new Set([...principal, ...changements.map((x) => x.e)].map((e) => e.user_id));
    for (const e of equipe) {
      if (!e || !e.user_id || e.prime_employe || prevenus.has(e.user_id)) continue;
      phrases.push(`ℹ️ ${e.nom} n'a pas reçu de nouvel avis : déjà dans l'équipe, date inchangée. S'il ne l'a jamais reçu, utilisez « 📲 Renvoyer l'avis d'affectation ».`);
    }
    return phrases;
  };

  // 📲 RENVOYER L'AVIS D'AFFECTATION (24/12/2026, VALDO : programmé avant que
  // son numéro soit saisi, jamais prévenu, et la règle ne renvoie rien à un
  // membre déjà dans l'équipe). Mêmes personnes que la programmation, droit
  // revérifié ICI sur la fiche FRAÎCHE ; ni la date ni l'équipe ne bougent.
  const renvoyerAvisAffectation = async (c0) => {
    if (refuserSaufRoles(profile, ROLES_PROGRAMMATION, "Renvoyer l'avis d'affectation")) return;
    const c = (db.clients_installes || []).find((x) => x.id === c0.id);
    if (!c || !c.date_installation) { uAlert("Ce chantier n'est pas encore programmé."); return; }
    if ((c.statut || "en_cours") !== "en_cours") { uAlert("Ce chantier n'est plus en cours : l'avis ne se renvoie pas."); return; }
    const membres = (c.equipe || []).filter((e) => e && e.user_id && !e.prime_employe);
    if (!membres.length) { uAlert("Aucun technicien n'est affecté à ce chantier."); return; }
    const TOUS = "👥 Toute l'équipe";
    const libelles = membres.map((e) => `${e.chef ? "⭐ " : ""}${e.nom}`);
    const choix = await uChoix(`Renvoyer l'avis d'affectation de ${c.prenom || ""} ${c.nom} (${dFR(c.date_installation)}) à qui ?\n\nIl part du numéro WhatsApp BMI. Ni la date ni l'équipe ne changent.`, [TOUS, ...libelles]);
    if (!choix) return;
    const cibles = choix === TOUS ? membres : membres.filter((e, i) => libelles[i] === choix);
    if (!cibles.length) return;
    const phrases = await envoyerAvisAffectation(c, c.date_installation, c.equipe || [], cibles, []);
    uAlert(phrases.length ? phrases.join("\n") : "Rien n'est parti : vérifiez 📲 WhatsApp (modèle pas encore approuvé, ou conversation en formation).");
  };

  // ---- LE CHEF DE CHANTIER DÉCLARE LES TRAVAUX TERMINÉS ----
  // ⚠ Demande Timo : le message envoyé par WhatsApp propose DEUX façons de
  // signer — directement dans l'app (si un compte existe) OU via le lien
  // externe sans compte, comme avant.
  // ⚠⚠ SANS LES CODES DU CLIENT (Timo, 23/09/2026 : « à part le créateur et
  // l'administrateur, personne ne verrait le message espace »). Ce message
  // portait l'identifiant ET le mot de passe recalculé — et il s'ouvre sur
  // le téléphone du CHEF DE CHANTIER, qui n'est en général ni celui qui a
  // créé le compte ni l'administrateur : c'était le seul endroit de
  // l'application où un tiers lisait les codes d'un client. Le client a reçu
  // ses accès à la création (modèle `espace`, du numéro BMI) ; ici on lui
  // rappelle seulement OÙ signer. Le banc l'impose (verifier-cloisonnement).
  // 📲 01/10/2026 : le texte est celui du modèle `lien_signature_pv`, mot
  // pour mot (créé par Timo chez YCloud) — il part du numéro BMI, et sert de
  // repli quand le numéro BMI ne peut pas envoyer. Toujours SANS les codes.
  const construireMessagePv = (c, jeton) => texteEnvoi(envoiLienPv({ nom: `${c.nom} ${c.prenom || ""}`, installation: c.type_installation, jeton }));

  const genererEtEnvoyerLienPv = (c) => {
    const jeton = genererJetonSignature();
    const numero = numeroPv(c);
    return { jeton, numero, texte: construireMessagePv(c, jeton) };
  };

  // 📲 UN chemin pour le PV et l'avenant : le modèle du numéro BMI, puis
  // l'ouverture WhatsApp d'aujourd'hui en repli. ⚠ LE MUR : l'espace du
  // CHANTIER, jamais celui de qui clique. Parti du numéro BMI → une ligne
  // dans 📲 WhatsApp, qui ne donne la conversation à personne.
  const envoyerDuNumeroBmi = async (c, envoi, annonceRepli) => {
    const r = await envoyerModele({ tel: c.tel, modele: envoi.modele, variables: envoi.variables,
      ligne: { nom: `${c.nom} ${c.prenom || ""}`.trim(), ref: { chantier_id: c.id }, ecran: "parc", cible: c.id },
      espaceFormation: !!espaceDuChantier(db, c, profile), texteRepli: texteEnvoi(envoi),
      prevenir: uAlert, demanderConfirmation: uConfirm, annonceRepli });
    if (r.auto) {
      save((e) => ({
        ...e,
        messages: messagesAvecLigneEnvoi(e.messages, { profile, tel: c.tel, nom: `${c.nom} ${c.prenom || ""}`.trim(), modele: envoi.modele, variables: envoi.variables, ref: { chantier_id: c.id }, envoi: r }),
      }));
    }
    return r;
  };

  // ⚠ Demande Timo : dès que le chantier passe « terminé », le lien de
  // signature part AUTOMATIQUEMENT par WhatsApp — plus besoin du clic
  // séparé « Envoyer pour signature » (qui reste disponible juste après,
  // pour un RENVOI si le premier message a été perdu ou mal envoyé). Ce
  // geste étant désormais déclenché par la même personne qui termine le
  // chantier (souvent un technicien, pas forcément l'admin), la
  // restriction « admin seulement » ne s'applique qu'au bouton de renvoi
  // manuel ci-dessous, jamais à cet envoi automatique.
  const marquerTermine = async (c) => {
    if (bloquerSiLecture(db, profile)) return;
    if (!peutTerminer(c, profile, isAdmin)) { uAlert("🔒 Marquer les travaux terminés : réservé à l'administrateur ou au chef de CE chantier."); return; }
    // 🏗 D (Timo, 12/10/2026) : un chantier « 🔧 Avec installation » sans
    // AUCUN achat « 🏗 Chantier » ne se termine pas — sauf par l'administrateur
    // principal, averti. Revérifié sur la fiche FRAÎCHE.
    const fraiche = (db.clients_installes || []).find((x) => x.id === c.id) || c;
    const fin = critiqueTerminerChantier({ chantier: fraiche, vente: venteDuChantier(fraiche, db.ventes), principal: estAdminPrincipal(db, profile) });
    if (fin.refus) { uAlert(fin.refus); return; }
    if (!await uConfirm(
      `Déclarer l'installation de ${c.nom} ${c.prenom} TERMINÉE ?\n\n` +
      `Le lien de signature du PV sera envoyé automatiquement au client par WhatsApp, juste après.` +
      (fin.avertissement ? `\n\n${fin.avertissement}` : "")
    )) return;
    const champs = { statut: "termine", termine_par: profile.nom, date_fin: today() };
    if (!c.adresse_contrat || !c.tel) {
      save({ ...db, clients_installes: db.clients_installes.map((x) => (x.id === c.id ? { ...x, ...champs } : x)) },
        `Installation ${c.nom} ${c.prenom} déclarée TERMINÉE par ${profile.nom}`);
      uAlert(`✅ Travaux déclarés terminés.\n\n⚠ Le lien de signature n'a PAS pu être envoyé automatiquement : ${!c.adresse_contrat ? "l'« Adresse formelle (pour le PV) »" : "le numéro de téléphone"} manque sur la fiche. Renseignez-le, puis utilisez « Envoyer pour signature ».`);
      return;
    }
    const { jeton, numero } = genererEtEnvoyerLienPv(c);
    save({
      ...db,
      clients_installes: db.clients_installes.map((x) => (x.id === c.id
        ? { ...x, ...champs, ...champsLienPv(jeton, numero) }
        : x)),
    }, `Installation ${c.nom} ${c.prenom} déclarée TERMINÉE par ${profile.nom} — lien de signature envoyé automatiquement (${numero})`);
    // 📲 Du numéro BMI d'abord. Repli : dit AVANT l'ouverture (règle du
    // 29/09/2026), jamais après.
    const r = await envoyerDuNumeroBmi(c, envoiLienPv({ nom: `${c.nom} ${c.prenom || ""}`, installation: c.type_installation, jeton }),
      "✅ Travaux déclarés terminés.\n\nAppuyez sur OK : WhatsApp s'ouvre avec le lien de signature du PV, à envoyer au client.");
    if (r.auto) await uAlert(`✅ Travaux déclarés terminés.\n\n📲 Le lien de signature du PV est parti du numéro BMI à ${c.nom} ${c.prenom || ""}.`);
    else if (!r.annonce) await uAlert(`✅ Travaux déclarés terminés.\n\n⚠ Le lien de signature du PV n'est pas parti du numéro BMI${r.motif ? ` : ${r.motif}` : "."}`);
  };

  // ---- ENVOI DU LIEN DE SIGNATURE (contrat de réception) ----
  // Remplace l'ancien circuit "réception dans l'app" : désormais le SEUL
  // chemin normal vers "Réceptionné"/"Réserves" passe par la signature du
  // client sur bmitogo.com (jeton unique, aucun compte requis). Demande
  // Timo, "carte blanche" puis précisions successives. Sert maintenant de
  // RENVOI manuel — l'envoi initial est automatique (voir marquerTermine).
  const envoyerPourSignature = async (c) => {
    if (bloquerSiLecture(db, profile)) return;
    if (refuserSaufAdmin(profile, "Envoyer le lien de signature du PV")) return;
    if (!c.adresse_contrat) { uAlert("Merci de renseigner l'« Adresse formelle (pour le PV) » sur la fiche de ce chantier avant d'envoyer le lien de signature."); return; }
    if (!c.tel) { uAlert("Aucun numéro de téléphone enregistré pour ce client."); return; }
    const { jeton, numero } = genererEtEnvoyerLienPv(c);
    save({
      ...db,
      clients_installes: db.clients_installes.map((x) => (x.id === c.id
        ? { ...x, ...champsLienPv(jeton, numero) }
        : x)),
    }, `Lien de signature du PV envoyé — ${c.nom} ${c.prenom || ""} (${numero})`);
    // 📲 Du numéro BMI ; sans fenêtre avant (décision « b » du 29/09/2026 :
    // le bouton dit ce qu'il fait). Repli : l'ouverture d'aujourd'hui.
    const r = await envoyerDuNumeroBmi(c, envoiLienPv({ nom: `${c.nom} ${c.prenom || ""}`, installation: c.type_installation, jeton }));
    if (r.auto) await uAlert(`📲 Lien de signature du PV envoyé du numéro BMI à ${c.nom} ${c.prenom || ""}.`);
  };

  // ⚠ « Pose seule » (demande Timo) : le règlement de la main d'œuvre se
  // fait APRÈS les travaux, en un ou plusieurs versements — jamais figé en
  // un seul geste, exactement comme une dette classique. Réutilise ici la
  // MÊME mécanique que Dettes.jsx (resteAPayer, tableau paiements) plutôt
  // que d'en recréer une séparée. Visible : le chef d'équipe du chantier
  // (encaissement sur le terrain) OU tout vendeur / responsable commercial /
  // admin — l'argent entre toujours dans la caisse CHANTIER.
  // ⚠ « Pose seule » : le règlement se fait en versements, comme une dette —
  // les 70 % d'acompte (article 4) puis les 30 % à la signature du PV. Le
  // GESTE est écrit UNE fois (components/encaissementPose.js) : 🧾 Commandes
  // de la boutique s'en sert aussi. Qui que ce soit qui encaisse, l'argent
  // entre dans la caisse CHANTIER (08/10/2026).
  const encaisserPose = async (c) => {
    const enBoutique = profile.role !== "technicien" && profile.role !== "technicien_bmi";
    // 🏗 Plus de question sur la boutique (08/10/2026) : l'argent
    // d'une pose entre dans la caisse CHANTIER, qui que ce soit qui encaisse.
    const note = await encaisserDettePose({ db, save, profile, chantier: c, enBoutique });
    if (note !== null) setNoteRecuWa(note);
  };

  // BMI constate la réception SANS AUCUNE SIGNATURE (cas exceptionnel —
  // client injoignable, refus catégorique). Volontairement dissuasif :
  // confirmation explicite + trace PERMANENTE et visible sur la fiche
  // ensuite (pas juste un message qui disparait). Demande Timo.
  const forcerReceptionSansSignature = async (c) => {
    if (bloquerSiLecture(db, profile)) return;
    if (refuserSaufAdmin(profile, "Forcer la réception sans signature")) return;
    if (!await uConfirm(
      `⚠ Vous êtes sur le point de marquer ce chantier « Réceptionné » SANS SIGNATURE du client.\n\n` +
      `Aucun PV n'existera pour cette installation. Cette exception doit rester rare.\n\n` +
      `Confirmez-vous vraiment vouloir continuer ?`
    )) return;
    save({
      ...db,
      clients_installes: db.clients_installes.map((x) => (x.id === c.id
        ? { ...x, statut: "receptionne", receptionne_le: today(), receptionne_par: `BMI — forcé par ${profile.nom}`, contrat_force_par: profile.nom, contrat_force_le: today() }
        : x)),
      ...debloquerCommissionsReception(db, c.vente_id, `forcée par BMI (${profile.nom}), sans signature`),
    }, `⚠ Réception FORCÉE sans signature par ${profile.nom} — ${c.nom} ${c.prenom || ""}`);
    uAlert("⚠ Réception forcée sans signature — cette exception reste visible en permanence sur la fiche.");
  };


  // Une fois les réserves corrigées : un AVENANT (pas un nouveau contrat
  // entier) est signé par le client, référençant le contrat initial. Une
  // fois SIGNÉ (par le site, pas ici), le statut passera enfin à
  // "receptionne" définitif. Demande Timo.
  const envoyerAvenant = async (c) => {
    if (bloquerSiLecture(db, profile)) return;
    if (refuserSaufAdmin(profile, "Envoyer un avenant de levée de réserves")) return;
    if (!await uConfirm(`Les réserves de ${c.nom} ${c.prenom} ont-elles bien été corrigées ?\n\nUn nouveau lien de signature (avenant de levée de réserves, référençant le PV ${c.contrat_numero || "initial"}) sera envoyé au client.`)) return;
    const jeton = genererJetonSignature();
    // 📲 01/10/2026 : le modèle `avenant_reserves`, son texte en repli.
    const envoiAv = envoiAvenant({ nom: `${c.nom} ${c.prenom || ""}`, pv: c.contrat_numero, jeton });
    save({
      ...db,
      clients_installes: db.clients_installes.map((x) => (x.id === c.id
        ? { ...x, avenant_jeton: jeton, avenant_jeton_le: maintenantISO(), avenant_statut: "attente_signature", reserves_levees_le: today(), reserves_levees_par: profile.nom }
        : x)),
    }, `Avenant de levée de réserves envoyé — ${c.nom} ${c.prenom} (par ${profile.nom})`);
    const r = await envoyerDuNumeroBmi(c, envoiAv);
    if (r.auto) await uAlert(`📲 Avenant envoyé du numéro BMI à ${c.nom} ${c.prenom || ""}.`);
  };

  const ouvrirRepartition = (c) => {
    if (refuserSaufAdmin(profile, "Répartir les frais d'installation")) return;
    // 🎁 Les primes de chantier (07/10/2026) ne sont pas des techniciens : elles
    // restent hors du partage, et sont remises telles quelles à l'enregistrement.
    const techs = (c.equipe || []).filter((e) => !estPrimeChantier(e));
    const equipe = techs.map((e) => e.user_id);
    setChantier(c.id);
    setRep({
      frais: String(c.frais_installation || ""),
      chef: c.chef_id || "",
      // Une ancienne répartition (avant le 29/09/2026) n'a pas de part_bmi :
      // on la déduit de ses parts enregistrées, qui ne bougent pas.
      partBmi: String(techs.length
        ? Math.max(0, Math.round((100 - techs.reduce((s, e) => s + Number(e.pct || 0), 0)) * 10) / 10)
        : (c.part_bmi ?? PART_BMI_DEFAUT)),
      majChef: String(c.majoration_chef ?? MAJORATION_CHEF_DEFAUT),
      equipe,
      pcts: Object.fromEntries(techs.map((e) => [e.user_id, e.pct])),
    });
  };

  const basculerTech = (id) => {
    const equipe = rep.equipe.includes(id) ? rep.equipe.filter((x) => x !== id) : [...rep.equipe, id];
    const chef = equipe.includes(rep.chef) ? rep.chef : (equipe[0] || "");
    setRep((r) => ({ ...r, equipe, chef, pcts: repartitionProposee(equipe, chef, r.partBmi, r.majChef) }));
  };

  const designerChef = (id) => setRep((r) => ({ ...r, chef: id, pcts: repartitionProposee(r.equipe, id, r.partBmi, r.majChef) }));
  const changerPartBmi = (v) => setRep((r) => ({ ...r, partBmi: v, pcts: repartitionProposee(r.equipe, r.chef, v, r.majChef) }));
  const changerMajChef = (v) => setRep((r) => ({ ...r, majChef: v, pcts: repartitionProposee(r.equipe, r.chef, r.partBmi, v) }));

  const totalPct = Object.values(rep.pcts).reduce((s, v) => s + Number(v || 0), 0);
  const fraisRep = Number(rep.frais || 0);
  // Timo (13/09/2026) : « ces petites dépenses sont soustraites avant le
  // partage » — les parts se calculent sur les frais NETS des dépenses
  // rattachées qui comptent (ni en attente du DG, ni rejetées).
  const depRattachees = chantier ? totalDepensesChantier(db, chantier) : 0;
  const fraisNet = fraisAPartager(fraisRep, depRattachees);

  const validerRepartition = async (c) => {
    if (refuserSaufAdmin(profile, "Répartir les frais d'installation")) return;
    if (bloquerSiLecture(db, profile)) return;
    if (!fraisRep || fraisRep <= 0) { uAlert("Saisissez les frais d'installation facturés au client."); return; }
    if (!rep.equipe.length) { uAlert("Cochez au moins un technicien présent sur le chantier."); return; }
    if (!rep.chef) { uAlert("Désignez le chef du chantier."); return; }
    // Plus de tolérance à 100,5 % : au-dessus de 100, on distribue davantage
    // que les frais encaissés. L'arrondi ne peut plus créer l'écart (voir
    // repartitionProposee), il ne reste que les saisies manuelles.
    const totalArrondi = Math.round(totalPct * 10) / 10;
    if (totalArrondi > 100) { uAlert(`Le total des parts fait ${totalArrondi} % — il ne peut pas dépasser 100 %.\n\nAu-dessus de 100 %, vous verseriez aux techniciens plus que les ${fmt(fraisRep)} facturés au client.`); return; }
    // En dessous de 100 %, la différence est la PART BMI : on distribue une
    // partie des frais aux techniciens, l'entreprise garde le reste.
    // Protection des paiements : on ne réécrit pas une répartition dont des
    // parts réelles (> 0 F) ont déjà été payées.
    const partsPayees = (c.equipe || []).filter((e) => e.paye && Number(e.montant || 0) > 0);
    if (partsPayees.length) { uAlert(`Impossible de modifier : ${partsPayees.length} part(s) déjà payée(s). Les paiements effectués ne peuvent pas être effacés.`); return; }
    // ⚠ Une DEMANDE DE PAIEMENT en attente chez un vendeur disparaissait
    // silencieusement quand on refaisait la répartition : l'équipe était
    // reconstruite à neuf, sans les champs de la demande. Le vendeur voyait
    // la ligne s'évaporer de son écran « 💰 Primes remises », sans explication.
    // Désormais : une demande dont le MONTANT ne bouge pas est conservée ;
    // une demande devenue caduque est annulée, annoncée, et son vendeur prévenu.
    const annulees = [];
    const equipe = rep.equipe.map((id) => {
      const u = db.users.find((x) => x.id === id);
      const pct = Number(rep.pcts[id] || 0);
      const montant = Math.round((fraisNet * pct) / 100);
      const ancien = (c.equipe || []).find((e) => e.user_id === id);
      const base = { user_id: id, nom: u ? u.nom : "?", pct, montant, chef: id === rep.chef, paye: false,
        // L'avis « commission due » déjà parti reste valable si la part ne change pas.
        ...(ancien?.avise_le && Number(ancien.montant || 0) === montant ? { avise_le: ancien.avise_le } : {}) };
      if (ancien?.demande_prime && Number(ancien.montant || 0) === montant) {
        return { ...base, demande_prime: true, prime_boutique: ancien.prime_boutique,
                 prime_demandee_par: ancien.prime_demandee_par, prime_demandee_le: ancien.prime_demandee_le };
      }
      if (ancien?.demande_prime) annulees.push(ancien);
      return base;
    });
    // Les membres RETIRÉS de l'équipe qui avaient une demande en cours.
    (c.equipe || []).forEach((e) => {
      if (e.demande_prime && !rep.equipe.includes(e.user_id)) annulees.push(e);
    });

    // 🎁 Les primes de chantier sont prises sur la part de BMI : elles doivent
    // encore y tenir (« 2a », 07/10/2026), et elles restent dans l'équipe.
    const primes = primesDuChantier(c);
    const totalPrimes = totalPrimesChantier(c);
    const partTechs = equipe.reduce((s, e) => s + e.montant, 0);
    if (totalPrimes > 0 && partTechs + totalPrimes > fraisNet) {
      uAlert(`Impossible : les primes de chantier déjà posées (${fmt(totalPrimes)} — ${primes.map((p) => p.nom).join(", ")}) sont prises sur la part de BMI, et avec ce partage il ne resterait que ${fmt(Math.max(0, fraisNet - partTechs))} à BMI.\n\nAugmentez la part de BMI.`);
      return;
    }
    const resume = [...equipe.map((e) => `${e.chef ? "⭐ " : ""}${e.nom} : ${e.pct} % = ${fmt(e.montant)}`),
      ...primes.map((p) => `🎁 ${p.nom} : prime de chantier = ${fmt(p.montant)} (prise sur la part de BMI)`)].join("\n");
    const resteBmi = Math.max(0, fraisNet - partTechs - totalPrimes);
    // Sans prime, la formule d'avant mot pour mot ; une prime retire sa part en %.
    const pctPrimes = fraisNet > 0 ? (totalPrimes / fraisNet) * 100 : 0;
    const pctBMI = Math.max(0, Math.round((100 - totalPct - pctPrimes) * 10) / 10);
    const ligneBMI = pctBMI > 0.5 ? `\n🏢 Part BMI (non distribuée) : ${pctBMI} % = ${fmt(resteBmi)}` : "";
    const ligneDeduction = depRattachees > 0 ? `\n🧾 Petites dépenses rattachées : − ${fmt(depRattachees)} → ${fmt(fraisNet)} à partager` : "";
    const ligneAnnulees = annulees.length
      ? `\n\n⚠ ${annulees.length} demande(s) de paiement en attente seront ANNULÉES (le montant a changé ou la personne quitte le chantier) :\n${annulees.map((e) => `• ${e.nom} — ${fmt(e.montant)} chez ${e.prime_boutique}`).join("\n")}\nLes vendeurs concernés seront prévenus.`
      : "";
    if (!await uConfirm(`Répartir ${fmt(fraisRep)} de frais d'installation ?${ligneDeduction}\n\n${resume}${ligneBMI}${ligneAnnulees}\n\nLes techniciens verront leur part. Le paiement se fait ensuite, technicien par technicien.`)) return;

    // Prévenir les vendeurs dont la demande disparaît de leur écran.
    const avis = annulees.flatMap((e) => (db.users || [])
      .filter((u) => u.actif !== false && u.boutique === e.prime_boutique && ["vendeur", "gerant"].includes(u.role))
      .map((u) => nouveauMessage(profile, {
        a_id: u.id, vers: versEcran("primes_remises"),
        texte: `↩ La demande de prime de ${e.nom} (${fmt(e.montant)}, chantier ${c.nom} ${c.prenom || ""}) a été annulée : la répartition des frais vient d'être refaite par ${profile.nom}. Ne la payez pas — une nouvelle demande vous sera envoyée si besoin.`,
      })));

    save({
      ...db,
      clients_installes: db.clients_installes.map((x) => (x.id === c.id
        ? { ...x, frais_installation: fraisRep, depenses_deduites: depRattachees, frais_a_partager: fraisNet, chef_id: rep.chef, part_bmi: pctBMI, majoration_chef: Number(rep.majChef || 0), equipe: [...equipe, ...primes], date_repartition: today(), par_repartition: profile.nom }
        : x)),
      ...(avis.length ? { messages: [...avis, ...(db.messages || [])] } : {}),
    }, `Frais d'installation de ${fmt(fraisRep)}${depRattachees > 0 ? ` (− ${fmt(depRattachees)} de dépenses rattachées = ${fmt(fraisNet)})` : ""} répartis — chantier ${c.nom} (chef : ${equipe.find((e) => e.chef)?.nom}${pctBMI > 0.5 ? ` · part BMI ${pctBMI} %` : ""}${annulees.length ? ` · ${annulees.length} demande(s) de prime annulée(s)` : ""})`);
    setChantier(null);
    uAlert(`✅ Répartition enregistrée.${annulees.length ? `\n\n${annulees.length} demande(s) de paiement annulée(s) — les vendeurs ont été prévenus.` : ""}`);
  };

  // Paiement de la part d'un technicien, en DEUX temps (demande Timo) :
  // 1) demanderPaiementPrime — choisit la boutique qui paiera, crée une
  //    DEMANDE en attente (visible du vendeur de cette boutique-là).
  // 2) validerPaiementPrime — exécute la VRAIE sortie de caisse ; utilisable
  //    par le vendeur de la boutique concernée (plus besoin de l'admin à
  //    chaque fois), ou par l'admin directement comme avant.
  // Tout reste dans clients_installes (table déjà synchronisée) — aucune
  // nouvelle table Supabase à créer pour ce chantier.
  const demanderPaiementPrime = async (c, e) => {
    if (bloquerSiLecture(db, profile)) return;
    if (refuserSaufAdmin(profile, "Demander le paiement d'une prime d'installation")) return;
    if (!(Number(e.montant) > 0)) { uAlert("Cette part est de 0 F : rien à payer. Refaites la répartition avec le bon pourcentage."); return; }
    const bq = await choisirBoutiqueDebitG(db, {}, `Part d'installation de ${fmt(e.montant)} à ${e.nom}`, profile, { payeIci: caisseDuChantier(db, c), avecDepotChantier: true });
    if (bq === null) return;
    const apresDemande = {
      ...db,
      clients_installes: db.clients_installes.map((x) => (x.id === c.id
        ? { ...x, equipe: (x.equipe || []).map((y) => (y.user_id === e.user_id ? { ...y, demande_prime: true, prime_boutique: bq, prime_demandee_par: profile.nom, prime_demandee_le: today() } : y)) }
        : x)),
    };
    save(apresDemande, `Demande de paiement de prime d'installation — ${e.nom} · ${fmt(e.montant)} · ${bq}`);
    // 🏦 21/12/2026 : le gérant de la boutique (ou le comptable) est prévenu par WhatsApp — pas pour le dépôt chantier (l'administrateur seul le valide).
    const ligneDemandee = apresDemande.clients_installes.find((x) => x.id === c.id)?.equipe.find((y) => y.user_id === e.user_id);
    const avisDemande = primeParLeDepot(bq) ? "" : await envoyerAvisPaiementAValider({ db: apresDemande, save, profile, chantier: c, ligne: ligneDemandee });
    uAlert((primeParLeDepot(bq)
      ? `✅ Demande enregistrée : la part sortira de la caisse ${libelleCaisse(bq)}. L'administrateur la valide ici, avec « ✓ Valider et payer ».`
      : `✅ Demande envoyée. Le vendeur ou le gérant de ${bq} peut désormais la valider depuis son onglet « 💰 Primes remises ».`) + (avisDemande ? `\n\n${avisDemande}` : ""));
  };

  const validerPaiementPrime = async (c, e) => {
    if (bloquerSiLecture(db, profile)) return;
    // 🏗 Une part payée par le DÉPÔT CHANTIER : l'administrateur seul (14/10/2026, « B a »).
    if (!isAdmin && (primeParLeDepot(e.prime_boutique) || profile.boutique !== e.prime_boutique)) { uAlert(primeParLeDepot(e.prime_boutique) ? `Cette part sort de la caisse ${libelleCaisse(e.prime_boutique)} : seul l'administrateur valide ce paiement.` : `Seul le vendeur ou le gérant de ${e.prime_boutique} (ou l'administrateur) peut valider ce paiement.`); return; }
    if (e.user_id === profile.id) { uAlert("Vous ne pouvez pas valider le paiement de votre propre prime : un autre vendeur ou gérant de la boutique, ou l'administrateur, s'en charge."); return; }
    if (primeDejaPayee(db, c, e)) { uAlert(`La part de ${e.nom} sur ce chantier a déjà été payée.\n\nRien n'a été enregistré : sans ce contrôle, la caisse aurait été débitée une seconde fois.`); return; }
    const moyen = await demanderMoyenPaiement(`pour ${e.nom}`, "Espèces", "Moyen de paiement", ficheParId(db.users, e.user_id));
    if (moyen === null) return;
    // 🧰 Outil perdu : pour un technicien à COMMISSION, la retenue se prend ici
    // — c'est son seul revenu. Elle est ANNONCÉE, jamais silencieuse.
    const ret = retenueOutilPourPrime(db, e.user_id, e.montant, e.prime_boutique);
    const net = e.montant - ret.montant;
    if (!await uConfirm(`Payer ${fmt(e.montant)} à ${e.nom} pour l'installation de ${c.nom} ?${ret.montant > 0
      ? `\n\n🧰 Retenue pour outil perdu : ${fmt(ret.montant)} (${ret.lignes.map((l) => l.outil).join(", ")})\nIl reçoit : ${fmt(net)}\n\nSortie de caisse ${libelleCaisse(e.prime_boutique)} : ${fmt(net)}`
      : `\n\nSortie de caisse ${libelleCaisse(e.prime_boutique)} : ${fmt(e.montant)}`}`)) return;
    // Deuxième lecture APRÈS les questions : entre l'ouverture de la fenêtre
    // et la confirmation, une synchronisation a pu ramener le paiement fait
    // par quelqu'un d'autre (l'admin et le vendeur peuvent payer tous les deux).
    if (primeDejaPayee(db, c, e)) { uAlert(`⚠ La part de ${e.nom} vient d'être payée par quelqu'un d'autre.\n\nRien n'a été enregistré — la caisse n'a pas été débitée deux fois.`); return; }
    const apres = construirePaiementPrime(db, profile, c, e, moyen, ret);
    save(apres, `Part d'installation payée : ${fmt(net)} à ${e.nom} (chantier ${c.nom})${ret.montant > 0 ? ` — retenue outil perdu ${fmt(ret.montant)}` : ""}`);
    // 📲 L'avis de paiement part du numéro BMI, tout seul (07/10/2026).
    // 🏦 21/12/2026 : si c'est l'administrateur qui a payé, le gérant (ou le comptable) de la caisse est prévenu : il n'a qu'à remettre l'argent.
    const depPrime = apres.depenses !== db.depenses ? apres.depenses[0] : null;
    const avis = [await envoyerAvisPrimePayee({ db, save, profile, c, e, moyen, retenue: ret.montant }), depPrime ? await envoyerAvisSortieARemettre({ db: apres, save, profile, depense: depPrime }) : ""].filter(Boolean).join("\n\n");
    uAlert((ret.montant > 0
      ? `✅ ${fmt(net)} payés à ${e.nom} (${fmt(ret.montant)} retenus pour outil perdu). Sortie de caisse : ${libelleCaisse(e.prime_boutique)}.`
      : `✅ ${fmt(e.montant)} payés à ${e.nom}. Sortie de caisse : ${libelleCaisse(e.prime_boutique)}.`) + (avis ? `\n\n${avis}` : ""));
  };

  const modifierEntretien = async (c) => {
    if (refuserSaufAdmin(profile, "Modifier la date d'entretien")) return;
    const d = await demanderDate(`Prochaine date d'entretien pour ${c.prenom || ""} ${c.nom}`, c.date_entretien || today());
    if (!d) return;
    save({ ...db, clients_installes: db.clients_installes.map((x) => (x.id === c.id ? { ...x, date_entretien: d.trim() } : x)) }, `Entretien de ${c.nom} programmé le ${dFR(d.trim())}`);
  };

  // ✅ ENTRETIEN FAIT (26/09/2026, « 5 », « 6 mois ») : il se garde dans la
  // liste `entretiens` (qui ne rétrécit jamais), la prochaine date est
  // proposée à +6 mois, et la tâche automatique de cette date se ferme.
  // Administrateur : la date d'entretien est un champ de la fiche qu'il est
  // seul à écrire (le serveur le revérifie).
  const entretienFait = async (c0) => {
    if (refuserSaufAdmin(profile, "Noter un entretien fait")) return;
    if (bloquerSiLecture(db, profile)) return;
    const le = await demanderDate(`Entretien de ${c0.prenom || ""} ${c0.nom} — fait le :`, today());
    if (!le) return;
    const propose = dateApresMois(le.trim(), MOIS_ENTRE_ENTRETIENS);
    const prochaine = await demanderDate(`Prochain entretien (proposé à ${MOIS_ENTRE_ENTRETIENS} mois ; videz la case pour n'en prévoir aucun) :`, propose, true);
    if (prochaine === null) return;
    const c = db.clients_installes.find((x) => x.id === c0.id);
    const refus = critiqueEntretienFait(c, { le: le.trim(), prochaine: prochaine.trim() });
    if (refus) { uAlert(refus); return; }
    const prevu = String(c.date_entretien || "").slice(0, 10);
    const suivant = marquerEntretienFait(c, { le: le.trim(), prochaine: prochaine.trim(), par: profile.nom });
    const aPrevenir = []; // { membre, tache } — l'avis WhatsApp de la tâche validée
    const users = db.users.map((u) => (u.taches || []).some((t) => t.auto === MARQUE_TACHE_ENTRETIEN && t.chantier_id === c.id && t.echeance === prevu && t.statut !== "validee")
      ? { ...u, taches: u.taches.map((t) => {
        if (!(t.auto === MARQUE_TACHE_ENTRETIEN && t.chantier_id === c.id && t.echeance === prevu && t.statut !== "validee")) return t;
        const v = { ...t, statut: "validee", valide_par: profile.nom, valide_le: today() };
        aPrevenir.push({ membre: u, tache: v });
        return v;
      }) }
      : u);
    save({ ...db, users, clients_installes: db.clients_installes.map((x) => (x.id === c.id ? suivant : x)) },
      `Entretien de ${c.nom} fait le ${dFR(le.trim())}${prochaine.trim() ? ` — prochain le ${dFR(prochaine.trim())}` : " — aucun autre prévu"}`);
    // 📲 La tâche automatique validée : l'avis WhatsApp à qui la portait
    // (14/10/2026, « A c, B b »).
    const avis = [];
    for (const { membre, tache } of aPrevenir) {
      const a = await envoyerAvisTache({ db, save, profile, membre, tache, valide: true });
      if (a) avis.push(a);
    }
    uAlert(`✅ Entretien noté (${dFR(le.trim())}).${prochaine.trim() ? `\n\nProchain entretien : ${dFR(prochaine.trim())}. Le client sera prévenu par WhatsApp 10 jours avant, et une tâche sera posée pour le chef du chantier.` : "\n\nAucun autre entretien n'est prévu."}${avis.length ? `\n\n${avis.join("\n")}` : ""}`);
  };

  const lierCompte = async (c) => {
    if (refuserSaufAdmin(profile, "Lier un compte client à un chantier")) return;
    if (comptesClientsLibres.length === 0) { uAlert("Aucun compte « Client » disponible. Créez d'abord un compte avec le rôle Client dans Utilisateurs."); return; }
    const noms = comptesClientsLibres.map((u) => u.nom);
    const choix = await uPrompt(`Lier cette fiche à quel compte client ?\n(${noms.join(" / ")})`, noms[0]);
    if (!choix) return;
    const u = comptesClientsLibres.find((x) => x.nom.trim().toLowerCase() === choix.trim().toLowerCase());
    if (!u) { uAlert("Compte introuvable parmi les comptes clients libres."); return; }
    save({ ...db, clients_installes: db.clients_installes.map((x) => (x.id === c.id ? { ...x, user_id: u.id } : x)) }, `Fiche « ${c.nom} » liée au compte ${u.nom}`);
  };

  // Ses propres dossiers (créés par lui, champ "commercial") + ceux où il
  // intervient réellement (présent dans l'équipe du chantier).
  const voitCeDossier = (c) => c.commercial === profile.nom || (estTechnicien && (c.equipe || []).some((e) => e.user_id === profile.id))
    // ⚠ Demande Timo : un vendeur ou un responsable commercial doit pouvoir
    // retrouver N'IMPORTE QUEL chantier "pose seule" pas encore soldé, même
    // sans y être rattaché — c'est le cas rare où le client vient payer en
    // boutique plutôt que sur le terrain. Sans ça, impossible de l'encaisser.
    || (c.pose_seule && (profile.role === "vendeur" || profile.role === "resp_commercial") && (() => {
      const dette = (db.dettes || []).find((x) => x.id === c.dette_id);
      return dette && resteAPayer(dette) > 0;
    })());
  // ⚠ CLOISONNEMENT (2.100.38) — cet écran n'avait AUCUNE séparation
  // formation / réel. Un compte de formation administrateur ou chef d'équipe
  // y lisait tous les vrais chantiers : noms, téléphones, adresses formelles,
  // photos des installations, matériel et numéros de série. Plus sensible que
  // des chiffres : ce sont les coordonnées et le domicile de vos clients.
  //
  // ⚠ RETOURNÉ le 15/09/2026 (Timo : « même pour l'administrateur principal,
  // ça ne devrait pas apparaître, sauf si je suis dans l'espace formation »).
  // Avant, le principal gardait la liste des DEUX espaces, badge 🎓 sur les
  // fiches de formation — c'était le cinquième défaut du même genre : « je
  // vois les deux espaces » ne veut jamais dire « je les affiche ensemble ».
  // L'écran suit maintenant l'espace REGARDÉ, pour tout le monde.
  const mesChantiers = chantiersDeLEspaceRegarde(db, profile);
  // 🛠 Travaux à crédit : une fiche de travaux ne vient ici qu'une fois SOLDÉE
  // (Timo, 13/09/2026) ; avant, elle vit dans l'onglet Travaux à crédit.
  let liste = (voitTout ? mesChantiers : mesChantiers.filter(voitCeDossier)).filter((c) => !c.travaux || travauxSolde(db, c));
  if (q) liste = liste.filter((c) => correspond(String(c.nom) + " " + String(c.prenom) + " " + String(c.tel) + " " + String(c.type_installation), q));
  if (filtreEntretien) liste = liste.filter((c) => c.date_entretien && c.date_entretien <= today());

  const entretiensDus = (voitTout ? mesChantiers : mesChantiers.filter(voitCeDossier)).filter((c) => c.date_entretien && c.date_entretien <= today()).length;

  // ⚠ Cloisonnement : un vrai chantier ne s'attribue pas à un commercial
  // d'entraînement — sa commission serait calculée à son nom.
  const commerciauxActifs = utilisateursDeLEspace(db, profile).filter((u) => ["commercial", "technicien"].includes(u.role) && u.actif !== false);

  // ---- Regroupement par catégorie (demande Timo) : à programmer / en cours
  // / à réceptionner / réserves / réceptionné. Purement un tri + des lignes
  // d'en-tête insérées dans le MÊME tableau — le rendu de chaque ligne de
  // client, plus bas, reste totalement inchangé.
  const CATEGORIES_CHANTIER = [
    { id: "travaux", label: "🛠 Travaux soldés", test: (c) => !!c.travaux },
    { id: "a_programmer", label: "📅 À programmer", test: (c) => statutChantier(c) === "en_cours" && !(c.equipe || []).length },
    { id: "en_cours", label: "🔧 En cours", test: (c) => statutChantier(c) === "en_cours" && (c.equipe || []).length > 0 },
    { id: "termine", label: "⏳ En attente du client", test: (c) => statutChantier(c) === "termine" },
    { id: "reserves", label: "⚠ Réserves émises", test: (c) => statutChantier(c) === "reserves" },
    { id: "receptionne", label: "✅ Réceptionné", test: (c) => statutChantier(c) === "receptionne" },
  ];
  const categorieDe = (c) => CATEGORIES_CHANTIER.find((cat) => cat.test(c))?.id || "en_cours";
  const indexCategorie = (c) => CATEGORIES_CHANTIER.findIndex((cat) => cat.id === categorieDe(c));
  // ⚠ Onglets par catégorie (demande Timo, même principe que TousLesDevis.jsx
  // — filtres en pilule avec compteur). "Tout" garde les en-têtes de
  // catégorie groupées comme avant ; un onglet précis affiche sa liste
  // seule, sans en-tête redondant puisque déjà filtrée à cette catégorie.
  const [ongletChantier, setOngletChantier] = useState("tout");
  const listeTriee = [...liste].sort((a, b) => indexCategorie(a) - indexCategorie(b));
  const listeGroupee = ongletChantier === "tout" ? listeTriee : listeTriee.filter((c) => categorieDe(c) === ongletChantier);

  // 🔔 « À SUIVRE » (18/11/2026) : ce que le chantier attend ou porte, en
  // PASTILLES — écrit UNE fois, lu par le tableau (ordinateur) ET la carte
  // (téléphone). Les alertes (à programmer, lien du PV pas parti, signature
  // attendue…) restent visibles sur la ligne.
  const alertesDe = (c) => {
    const pastille = "inline-block rounded border px-1.5 py-0.5 text-[10.5px] font-bold mr-1 mb-1";
    const dette = c.pose_seule ? (db.dettes || []).find((x) => x.id === c.dette_id) : null;
    const nbInter = resumeInterventions(c).ouvertes;
    return (
      <div className="leading-snug">
        {c.a_programmer && !c.date_installation && <span className={`${pastille} bg-red-50 text-red-700 border-red-300 animate-pulse`}>🔔 À PROGRAMMER</span>}
        {nbInter > 0 && <span data-interventions-ouvertes className={`${pastille} bg-amber-50 text-amber-800 border-amber-300`}>🔩 {nbInter} intervention{nbInter > 1 ? "s" : ""} ouverte{nbInter > 1 ? "s" : ""}</span>}
        {c.contrat_force_par && (
          <span className={`${pastille} bg-red-50 text-red-700 border-red-300`} title="Aucun contrat signé n'existe pour ce chantier">
            ⚠ Réceptionné SANS SIGNATURE par {c.contrat_force_par}, le {dFR(c.contrat_force_le)}
          </span>
        )}
        {statutChantier(c) === "termine" && c.contrat_statut === "attente_signature" && (isAdmin && lienPvPasParti(c, db.messages)
          ? <span className={`${pastille} bg-red-50 text-red-700 border-red-300`} data-lien-pv-pas-parti>⚠ Lien du PV pas encore parti du numéro BMI — renvoyez-le</span>
          : <span className={`${pastille} bg-sky-50 text-sky-700 border-sky-200`}>📤 En attente de signature</span>)}
        {statutChantier(c) === "reserves" && c.avenant_statut === "attente_signature" && <span className={`${pastille} bg-sky-50 text-sky-700 border-sky-200`}>📤 Avenant en attente de signature</span>}
        {dette && resteAPayer(dette) <= 0 && <span className={`${pastille} bg-emerald-50 text-emerald-700 border-emerald-200`}>✅ Pose soldée</span>}
        {depensesDuChantier(db, c.id).length > 0 && (
          <span className={`${pastille} bg-purple-50 text-purple-800 border-purple-200`} title="Petites dépenses rattachées à ce chantier (📤 Dépenses) — déduites des frais avant le partage">
            🧾 Dépenses rattachées : {fmt(totalDepensesChantier(db, c.id))}
          </span>
        )}
        {/* 🏗 Le matériel parti pour ce chantier (11/10/2026) : ses achats (💰 Ventes, case « 🏗 Chantier »). */}
        {c.stock_au_chantier && (() => {
          const ar = argentDuChantier({ chantier: c, vente: venteDuChantier(c, db.ventes), dette: detteDuChantier(c, db.dettes) });
          return (
            <span className={`${pastille} bg-orange-50 text-orange-800 border-orange-200`} data-materiel-chantier title="Le matériel remis aux techniciens pour ce chantier, payé par l'argent du chantier">
              🏗 Matériel acheté : {fmt(ar.achete)}{ar.enAttente > 0 ? ` (⏳ ${fmt(ar.enAttente)} en attente)` : ""}{ar.depasseMateriel ? " ⚠ dépasse la part matériel du devis" : ""}
            </span>
          );
        })()}
        {/* ⭐ 26/09/2026 : la demande d'avis Google partie, une fois, dix jours après la réception. */}
        {c.avis_demande_le && <span data-avis-demande className={`${pastille} bg-amber-50 text-amber-700 border-amber-200`}>⭐ Avis demandé le {dFR(c.avis_demande_le)}</span>}
        {statutChantier(c) === "reserves" && <div className="text-[11px] text-red-600 italic">« {c.reserves} »</div>}
      </div>
    );
  };

  // 🔤 LES GESTES EN TOUTES LETTRES, SUR TROIS LIGNES (18/11/2026, « à la place des
  // logos, faire 3 lignes comme dans Boutiques ») : Suivi · Entretien · Autres.
  // Mêmes gestes, mêmes droits qu'avant — seul l'habillage change. Une ligne
  // sans bouton ne s'affiche pas.
  const gestesDe = (c) => {
    const dette = c.pose_seule ? (db.dettes || []).find((x) => x.id === c.dette_id) : null;
    const reste = dette ? resteAPayer(dette) : 0;
    const e = dette ? etatPose(dette) : null;
    return {
      terminer: peutTerminer(c, profile, isAdmin) && (
        <BoutonGeste icone="🏁" teinte="ambre" envoi onClick={() => marquerTermine(c)} titre="🏁 Marquer terminé" nom="Marquer terminé" />
      ),
      signature: statutChantier(c) === "termine" && isAdmin && c.contrat_statut !== "attente_signature" && (
        <BoutonGeste icone="📤" envoi onClick={() => envoyerPourSignature(c)} titre="📤 Envoyer pour signature" nom="Envoyer pour signature" />
      ),
      relancer: statutChantier(c) === "termine" && c.contrat_statut === "attente_signature" && isAdmin && (
        <BoutonGeste icone="📤" envoi onClick={() => envoyerPourSignature(c)} titre="📤 En attente de signature — renvoyer le lien" nom="Renvoyer le lien" />
      ),
      avenant: statutChantier(c) === "reserves" && isAdmin && c.avenant_statut !== "attente_signature" && (
        <BoutonGeste icone="📤" teinte="rouge" envoi onClick={() => envoyerAvenant(c)} titre="📤 Envoyer l'avenant (réserves corrigées)" nom="Envoyer l'avenant" />
      ),
      pv: (c.contrat_statut === "signe" || c.avenant_statut === "signe" || c.contrat_force_par) && (
        <BoutonGeste icone="📄" teinte="gris" onClick={() => imprimerPV(c, db)} titre="📄 Voir le PV" nom="Voir le PV" />
      ),
      encaisser: c.pose_seule && peutEncaisserPose(c, profile) && reste > 0 && (
        <BoutonGeste data-encaisser-pose icone="💰" teinte="vert" onClick={() => encaisserPose(c)}
          titre={`💰 ${e && e.acompte ? libelleEncaissementPose(dette) : "Encaisser"} (reste ${fmt(e && e.etape === "acompte" ? e.resteAcompte : reste)})`} nom="Encaisser" />
      ),
      forcer: statutChantier(c) === "termine" && isAdmin && (
        <BoutonGeste icone="⚠" teinte="rouge" onClick={() => forcerReceptionSansSignature(c)} titre="⚠ Forcer sans signature — cas exceptionnel, aucun PV n'existera" nom="Forcer sans signature" />
      ),
      frais: !c.travaux && (
        <BoutonGeste icone="🔧" teinte="violet" onClick={() => ouvrirRepartition(c)} titre={`🔧 Frais d'installation${Number(c.frais_installation || 0) > 0 ? ` (${fmt(c.frais_installation)})` : ""}`} nom="Frais d'installation" />
      ),
      entretien: !c.travaux && <BoutonGeste icone="📅" onClick={() => modifierEntretien(c)} titre="📅 Entretien — la date du prochain entretien" nom="Entretien" />,
      entretienFait: isAdmin && !c.travaux && c.date_entretien && <BoutonGeste data-entretien-fait icone="✅" teinte="vert" onClick={() => entretienFait(c)} titre="✅ Entretien fait" nom="Entretien fait" />,
      // 🎁 Réservé à l'administrateur : offrir un cadeau au client.
      cadeau: isAdmin && (
        c.cadeau && !c.cadeau.retire ? (
          <BoutonGeste icone="🎁" teinte="rose" onClick={() => marquerRetire(c)} titre={`🎁 En attente de retrait — ${c.cadeau.quoi} à retirer à ${c.cadeau.boutique} (cliquer quand il est retiré)`} nom="Cadeau à retirer" />
        ) : (
          <BoutonGeste icone="🎁" teinte="gris" onClick={() => offrirCadeau(c)} titre={`🎁 ${c.cadeau?.retire ? "Offrir à nouveau un cadeau" : "Offrir un cadeau"} à ce client`} nom="Cadeau" />
        )
      ),
      lier: isAdmin && !c.user_id && <BoutonGeste icone="🔗" onClick={() => lierCompte(c)} titre="🔗 Lier un compte" nom="Lier un compte" />,
      supprimer: (isAdmin || c.commercial === profile.nom) && <BoutonGeste icone="🗑" teinte="rouge" onClick={() => supprimer(c)} titre="🗑 Supprimer" nom="Supprimer" />,
    };
  };
  // 📖 La charte des listes (19/11/2026) : « À faire » = LE geste du moment de ce chantier
  // (terminer, signature, avenant, encaisser…), le reste en toutes lettres dans « ▸ Détail ».
  const momentDe = (c) => {
    const g = gestesDe(c);
    return ["terminer", "relancer", "signature", "avenant", "encaisser"].find((k) => g[k]) || null;
  };
  const LIGNES_GESTES_CHANTIER = [
    ["Suivi", ["terminer", "signature", "relancer", "avenant", "pv", "encaisser", "forcer"]],
    ["Entretien", ["frais", "entretien", "entretienFait"]],
    ["Autres", ["cadeau", "lier", "supprimer"]],
  ];

  return (
    <div className="space-y-4">
      {noteRecuWa && <div data-recu-whatsapp className="text-xs text-slate-600">{noteRecuWa}</div>}
      <Panel>
        <FormulaireRepliable ouvert={nouveauOuvert} onOuvrir={() => setNouveauOuvert(true)} onFermer={() => setNouveauOuvert(false)}
          bouton="➕ Nouveau client installé" titre="🏠 Nouveau client installé">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Field label="Nom"><input className={inputCls} value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} /></Field>
          <Field label="Prénom"><input className={inputCls} value={f.prenom} onChange={(e) => setF({ ...f, prenom: e.target.value })} /></Field>
          <Field label="Numéro"><input type="tel" placeholder="+228 ..." className={inputCls} value={f.tel} onChange={(e) => setF({ ...f, tel: e.target.value })} /></Field>
          {/* Le bouton est HORS du <label> : sinon un clic dessus ouvrirait la liste. */}
          <div className="block">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">🔑 Compte client (réception)</span>
              <BoutonEnvoi onClick={creerCompteClient} className="text-[10px] font-bold text-white bg-green-700 rounded px-2 py-0.5 hover:bg-green-800 shrink-0" libelleEnvoi="⏳">+ Créer</BoutonEnvoi>
            </div>
            <div className="mt-1">
              <select className={inputCls} value={f.user_id} onChange={(e) => {
                const u = db.users.find((x) => x.id === e.target.value);
                // Sélectionner un compte pré-remplit le nom, s'il est encore vide
                setF((p) => ({ ...p, user_id: e.target.value, nom: p.nom || (u ? (u.nom_complet || u.nom) : "") }));
              }}>
                <option value="">— Aucun compte —</option>
                {comptesClientsLibres.map((u) => <option key={u.id} value={u.id}>{u.nom_complet || u.nom}</option>)}
              </select>
            </div>
          </div>
          <Field label="Type d'installation">
            <select className={inputCls} value={f.type_installation} onChange={(e) => setF({ ...f, type_installation: e.target.value })}>
              {/* 19/12/2026 : un chantier né d'un forage ou d'un portail porte SON type (« Forage », « Portail coulissant ») : il reste choisissable. */}
              {(f.type_installation && !TYPES_INSTALLATION.includes(f.type_installation) ? [f.type_installation, ...TYPES_INSTALLATION] : TYPES_INSTALLATION).map((t) => <option key={t}>{t}</option>)}
            </select>
          </Field>
          <Field label="Date d'installation"><input type="date" className={inputCls} value={f.date_installation} onChange={(e) => setF({ ...f, date_installation: e.target.value })} /></Field>
          <Field label="Prochain entretien"><input type="date" className={inputCls} value={f.date_entretien} onChange={(e) => setF({ ...f, date_entretien: e.target.value })} /></Field>
          <Field label="🧾 Vente rattachée">
            <select className={inputCls} value={f.vente_id} onChange={(e) => chargerDepuisVente(e.target.value)}>
              <option value="">— Aucune —</option>
              {[...ventesDeLEspace].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 80).map((v) => (
                <option key={v.id} value={v.id}>{dFR(v.date)} — {v.client || "client"} — {fmt(totalVente(v))}</option>
              ))}
            </select>
          </Field>
          <Field label="🛡 Garantie (mois)"><input type="number" min="0" className={inputCls} value={f.garantie_mois} onChange={(e) => setF({ ...f, garantie_mois: e.target.value })} /></Field>
          {isAdmin && (
            <Field label="Commercial rattaché">
              <select className={inputCls} value={f.commercial || ""} onChange={(e) => setF({ ...f, commercial: e.target.value })}>
                <option value="">— Aucun —</option>
                {commerciauxActifs.map((u) => <option key={u.id} value={u.nom}>{u.nom}</option>)}
              </select>
            </Field>
          )}
          <div className="lg:col-span-2">
            <Field label="Localisation de la maison (quartier, repère)">
              <div className="flex gap-2">
                <input className={inputCls} value={f.localisation} onChange={(e) => setF({ ...f, localisation: e.target.value })} placeholder="Ex : Quartier Bè, près de la pharmacie..." />
                <button type="button" onClick={() => setCarteOuverte(!carteOuverte)} className={`px-4 rounded-lg text-sm font-bold whitespace-nowrap ${f.lat ? "bg-green-700 text-white" : "bg-slate-200 text-slate-700 hover:bg-slate-300"}`}>
                  📍 {f.lat ? "Position ✓" : "Choisir sur la carte"}
                </button>
              </div>
            </Field>
          </div>
          <div className="lg:col-span-2">
            <Field label="Adresse formelle (numéro, rue/quartier, ville) — pour le PV de réception">
              <input className={inputCls} value={f.adresse_contrat} onChange={(e) => setF({ ...f, adresse_contrat: e.target.value })} placeholder="Ex : 12 Rue des Palmiers, Bè, Lomé" />
            </Field>
          </div>
        </div>
        {carteOuverte && <div className="mt-3"><CarteChoixPosition lat={f.lat} lng={f.lng} onChoisir={(lat, lng) => setF({ ...f, lat, lng })} /></div>}
        {/* ---- ÉQUIPE PRÉVUE ---- */}
        <div className="mt-4 rounded-lg border border-sky-200 bg-sky-50 p-3">
          <div className="font-bold text-sm text-sky-900 mb-1">👷 Équipe prévue sur le chantier</div>
          <div className="text-xs text-slate-500 mb-2">Cochez les techniciens, puis désignez le chef ⭐. C'est lui qui pourra déclarer les travaux terminés.</div>
          {techsPour(null).length === 0 ? (
            <div className="text-xs text-slate-400">Aucun technicien enregistré dans votre espace de travail.</div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {techsPour(null).map((t) => {
                const choisi = (f.equipe_prevue || []).includes(t.id);
                const chef = f.chef_prevu === t.id;
                return (
                  <div key={t.id} className={`rounded-lg border px-2 py-1 text-xs flex items-center gap-2 ${choisi ? "bg-white border-sky-400" : "bg-white border-slate-200"}`}>
                    <label className="flex items-center gap-1 cursor-pointer font-semibold">
                      <input type="checkbox" checked={choisi} onChange={() => basculerTechPrevu(t.id)} />
                      {t.nom}
                    </label>
                    {choisi && (
                      <button onClick={() => setF({ ...f, chef_prevu: t.id })} className={`rounded px-1.5 py-0.5 font-bold ${chef ? "bg-amber-500 text-white" : "text-amber-600 hover:bg-amber-50"}`}>
                        {chef ? "⭐ Chef" : "⭐"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* ---- MATÉRIEL POSÉ ---- */}
        <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
          <div className="font-bold text-sm text-emerald-900 mb-1">🔩 Matériel posé</div>
          <div className="text-xs text-slate-500 mb-2">
            {f.vente_id
              ? "Repris automatiquement de la vente rattachée. Ajoutez les numéros de série si vous les avez."
              : "Rattachez une vente pour le remplir automatiquement, ou saisissez-le à la main."}
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
            <ChampSuggestions placeholder="Matériel (ex : Panneau 555W)" valeur={mat.nom} onChange={(v) => setMat({ ...mat, nom: v })}
              suggestions={[...new Set(db.produits.map((p) => p.nom))].map((n) => ({ valeur: n }))} />
            <input type="number" min="1" className={inputCls} placeholder="Quantité" value={mat.qte} onChange={(e) => setMat({ ...mat, qte: e.target.value })} />
            <input className={inputCls} placeholder="N° de série" value={mat.serie} onChange={(e) => setMat({ ...mat, serie: e.target.value })} />
            <button onClick={ajouterMateriel} className="px-4 py-2 rounded-lg bg-slate-800 text-white text-sm font-bold hover:bg-slate-900">+ Ajouter</button>
          </div>
          {(f.materiel || []).length > 0 && (
            <table className="w-full text-sm mt-3">
              <thead><tr className="text-xs text-slate-500 uppercase"><th className="text-left px-2 py-1">Matériel</th><th className="text-left px-2 py-1">Qté</th><th className="text-left px-2 py-1">N° série</th><th></th></tr></thead>
              <tbody>
                {f.materiel.map((m, i) => (
                  <tr key={i} className="border-t border-emerald-100">
                    <td className="px-2 py-1 font-semibold">{m.nom}</td>
                    <td className="px-2 py-1 tabular-nums">{m.qte}</td>
                    <td className="px-2 py-1">
                      <input className="w-32 rounded border border-slate-300 px-1 py-0.5 text-xs" placeholder="—" value={m.serie || ""}
                        onChange={(e) => setF({ ...f, materiel: f.materiel.map((x, j) => (j === i ? { ...x, serie: e.target.value } : x)) })} />
                    </td>
                    <td className="px-2 py-1 text-right">
                      <BoutonGeste icone="✕" teinte="rouge" nom="Retirer" titre="Retirer de la liste" onClick={() => setF({ ...f, materiel: f.materiel.filter((_, j) => j !== i) })} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <button onClick={ajouter} className="mt-4 px-6 py-2 rounded-lg bg-sky-800 text-white font-bold text-sm hover:bg-sky-900">Enregistrer le client</button>
        </FormulaireRepliable>
      </Panel>

      {/* ═══════ DOSSIER DE CHANTIER ═══════ */}
      {dossierOuvert && (() => {
        const c = db.clients_installes.find((x) => x.id === dossierOuvert);
        if (!c) return null;
        const fin = finGarantie(c);
        const jeSuisDeLEquipe = (c.equipe || []).some((e) => e.user_id === profile.id);
        const peutEcrireDossier = isAdmin || jeSuisDeLEquipe;
        return (
          <div ref={refDossier} data-panneau="dossier" className="rounded-xl p-4 bg-white border-2 border-sky-300">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="font-bold text-sky-900">📁 Dossier de chantier — {c.prenom} {c.nom}</div>
              <button onClick={() => { setDossierOuvert(null); revenirSurLaLigne(c.id); }} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-50">Fermer</button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
              <Info label="Statut" valeur={(STATUT_CHANTIER[statutChantier(c)] || STATUT_CHANTIER.en_cours).label} />
              <Info label="🛡 Garantie" valeur={fin ? `${garantieActive(c) ? "Active" : "Expirée"} — jusqu'au ${dFR(fin)}` : "Non renseignée"} />
              <Info label="🧾 Vente rattachée" valeur={c.vente_id ? (db.ventes.find((v) => v.id === c.vente_id) ? `${dFR(db.ventes.find((v) => v.id === c.vente_id).date)} — ${fmt(totalVente(db.ventes.find((v) => v.id === c.vente_id)))}` : "Vente supprimée") : "—"} />
              <Info label="👷 Équipe" valeur={(c.equipe || []).length ? c.equipe.map((e) => `${e.chef ? "⭐ " : ""}${e.nom}`).join(", ") : "Non affectée"} />
            </div>

            {/* 🔩 Le journal des interventions (17/11/2026) : panne, cause probable
                (interne), solution ; le client est prévenu à l'ouverture et à
                la résolution. L'entretien reste un geste à part. */}
            <InterventionsDuChantier c={c} db={db} profile={profile} save={save} boutique={boutiqueDuChantier(db, c)} />

            {/* ADRESSE FORMELLE + GARANTIE — éditables ici, pas seulement à
                la création : même défaut repéré pour la garantie que pour
                l'adresse (Timo, en vérifiant après le correctif précédent).
                Les chantiers créés avant ces champs (ou toute fiche à
                corriger) doivent pouvoir les renseigner après coup. */}
            {/* 18/11/2026 : Matériel, photos, observations et adresse sont des blocs
                repliables côte à côte (le vide tient en une ligne) — voir plus bas. */}
            {isAdmin && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 mb-3" data-bloc-adresse>
              <CarteRepliable titre="🏠 Adresse et garantie (pour le PV)" ouvertParDefaut={false}>
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label="🏠 Adresse formelle (numéro, rue/quartier, ville) — pour le PV">
                  <div className="flex gap-2">
                    <input className={inputCls} defaultValue={c.adresse_contrat || ""} placeholder="Ex : 12 Rue des Palmiers, Bè, Lomé"
                      onBlur={(e) => {
                        if (e.target.value === (c.adresse_contrat || "")) return;
                        if (refuserSaufAdmin(profile, "Corriger la fiche d'un chantier")) return;
                        save({ ...db, clients_installes: db.clients_installes.map((x) => (x.id === c.id ? { ...x, adresse_contrat: e.target.value } : x)) }, `Adresse (contrat) mise à jour — ${c.nom} ${c.prenom || ""}`);
                      }} />
                  </div>
                </Field>
                <Field label="🛡 Garantie (mois) — pour le PV">
                  <input type="number" min="0" className={inputCls} defaultValue={c.garantie_mois ?? ""} placeholder="Ex : 24"
                    onBlur={(e) => {
                      const val = Number(e.target.value || 0);
                      if (val === Number(c.garantie_mois || 0)) return;
                      if (refuserSaufAdmin(profile, "Corriger la fiche d'un chantier")) return;
                        save({ ...db, clients_installes: db.clients_installes.map((x) => (x.id === c.id ? { ...x, garantie_mois: val } : x)) }, `Garantie mise à jour — ${c.nom} ${c.prenom || ""} (${val} mois)`);
                    }} />
                </Field>
                {c.contrat_reserve_texte && (
                  <Field label="⏳ Délai convenu pour la levée des réserves — pour le PV">
                    <input type="date" className={inputCls} defaultValue={c.reserves_delai || ""}
                      onBlur={(e) => {
                        if (e.target.value === (c.reserves_delai || "")) return;
                        if (refuserSaufAdmin(profile, "Corriger la fiche d'un chantier")) return;
                        save({ ...db, clients_installes: db.clients_installes.map((x) => (x.id === c.id ? { ...x, reserves_delai: e.target.value } : x)) }, `Délai de levée des réserves fixé — ${c.nom} ${c.prenom || ""} (${e.target.value})`);
                      }} />
                  </Field>
                )}
              </div>
              </CarteRepliable>
              </div>
            )}

            {/* PROGRAMMATION — admin et responsable commercial */}
            {peutProgrammer && statutChantier(c) !== "receptionne" && !c.travaux && (
              <div className="rounded-lg border-2 border-purple-300 bg-purple-50 p-3 mb-3" data-bloc-programmer>
              <CarteRepliable titre="📅 Programmer l'installation" ouvertParDefaut={!c.date_installation}
                explication="Fixez la date et composez l'équipe. Le chef ⭐ pourra ensuite déclarer les travaux terminés.">

                <Field label="Date d'installation">
                  <input type="date" className={inputCls + " sm:w-80"} value={progDe(c).date} onChange={(e) => setProgDe(c, { date: e.target.value })} />
                </Field>

                <div className="mt-3">
                  <div className="text-xs font-semibold text-slate-500 uppercase mb-1">Équipe — cochez, puis désignez le chef ⭐</div>
            {techsPour(c).length === 0 ? (
                    <div className="text-xs text-slate-400">Aucun technicien enregistré dans l'espace de ce chantier.</div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {techsPour(c).map((t) => {
                        const choisi = progDe(c).equipe.includes(t.id);
                        const chef = progDe(c).chef === t.id;
                        return (
                          <div key={t.id} className={`rounded-lg border px-2 py-1 text-xs flex items-center gap-2 ${choisi ? "bg-white border-purple-400" : "bg-white border-slate-200"}`}>
                            <label className="flex items-center gap-1 cursor-pointer font-semibold">
                              <input type="checkbox" checked={choisi} onChange={() => basculerTechProg(c, t.id)} />
                              {t.nom}
                            </label>
                            {choisi && (
                              <button onClick={() => setProgDe(c, { chef: t.id })} className={`rounded px-1.5 py-0.5 font-bold ${chef ? "bg-amber-500 text-white" : "text-amber-600 hover:bg-amber-50"}`}>
                                {chef ? "⭐ Chef" : "⭐"}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <button onClick={() => enregistrerProgrammation(c)} className="mt-3 px-5 py-2 rounded-lg bg-purple-700 text-white font-bold text-sm hover:bg-purple-800">
                  {c.date_installation ? "✅ Mettre à jour la programmation" : "✅ Programmer l'installation"}
                </button>
                {c.date_installation && (
                  <BoutonEnvoi onClick={() => renvoyerAvisAffectation(c)} data-renvoyer-avis-affectation className="mt-3 ml-2 px-4 py-2 rounded-lg border border-purple-300 bg-white text-purple-800 font-bold text-sm hover:bg-purple-50" libelleEnvoi="⏳ Envoi…">📲 Renvoyer l'avis d'affectation</BoutonEnvoi>
                )}
              </CarteRepliable>
              </div>
            )}

            {/* 18/11/2026 : trois blocs repliables côte à côte — le vide tient en une ligne. */}
            <div className="grid lg:grid-cols-2 gap-3 items-start" data-blocs-dossier>
            {/* MATÉRIEL POSÉ */}
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3" data-bloc-materiel>
              <CarteRepliable titre={`🔩 Matériel posé (${(c.materiel || []).length})`} ouvertParDefaut={(c.materiel || []).length > 0} vide={(c.materiel || []).length === 0} resume="aucun matériel enregistré (c'est l'information la plus précieuse dans deux ans, au moment d'un dépannage)">
                <table className="w-full text-sm">
                  <thead><tr className="text-xs text-slate-500 uppercase"><th className="text-left px-2 py-1">Matériel</th><th className="text-left px-2 py-1">Qté</th><th className="text-left px-2 py-1">N° de série</th></tr></thead>
                  <tbody>
                    {(c.materiel || []).map((m, i) => (
                      <tr key={i} className="border-t border-emerald-100">
                        <td className="px-2 py-1 font-semibold">{m.nom}</td>
                        <td className="px-2 py-1 tabular-nums">{m.qte}</td>
                        <td className="px-2 py-1 font-mono text-xs text-slate-600">{m.serie || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CarteRepliable>
            </div>

            {/* PHOTOS */}
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3" data-bloc-photos>
              <CarteRepliable titre={`📷 Photos du chantier (${(c.photos || []).length} / ${MAX_PHOTOS})`} ouvertParDefaut={(c.photos || []).length > 0} vide={(c.photos || []).length === 0} resume="aucune photo (les photos avant/après protègent en cas de contestation)"
                action={peutEcrireDossier && (c.photos || []).length < MAX_PHOTOS ? (
                  <label className="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-bold hover:bg-slate-900 cursor-pointer">
                    + Ajouter une photo
                    <input type="file" accept="image/*" capture="environment" className="hidden"
                      onChange={(e) => { ajouterPhoto(c, e.target.files?.[0]); e.target.value = ""; }} />
                  </label>
                ) : null}>
                <div className="flex flex-wrap gap-2">
                  {(c.photos || []).map((ph) => (
                    <div key={ph.id} className="relative">
                      <a href={ph.data} target="_blank" rel="noreferrer">
                        <img src={ph.data} alt="" className="h-24 w-32 object-cover rounded-lg border border-slate-300" />
                      </a>
                      <div className="text-[10px] text-slate-500 mt-0.5">{ph.par} · {dFR(ph.date)}</div>
                      {isAdmin && <button onClick={() => supprimerPhoto(c, ph.id)} className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-5 h-5 text-xs font-bold leading-none">×</button>}
                    </div>
                  ))}
                </div>
              </CarteRepliable>
            </div>

            {/* OBSERVATIONS */}
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 lg:col-span-2" data-bloc-observations>
              <CarteRepliable titre={`📝 Observations du technicien (${(c.observations || []).length})`} ouvertParDefaut={(c.observations || []).length > 0} vide={(c.observations || []).length === 0} resume="aucune observation (notez ce qui servira au prochain technicien : accès difficile, matériel particulier, conseil donné au client)"
                action={peutEcrireDossier ? (
                  <button onClick={() => ecrireObservation(c)} className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold hover:bg-amber-700">+ Ajouter une observation</button>
                ) : null}>
                <div className="space-y-2">
                  {(c.observations || []).map((o) => (
                    <div key={o.id} className="rounded-lg bg-white border border-amber-100 p-2">
                      <div className="text-sm text-slate-800">{o.texte}</div>
                      <div className="text-[10px] text-slate-500 mt-1">{o.par} · {dFR(o.date)}</div>
                    </div>
                  ))}
                </div>
              </CarteRepliable>
            </div>
            </div>
          </div>
        );
      })()}

      {chantier && (() => {
        const c = db.clients_installes.find((x) => x.id === chantier);
        if (!c) return null;
        return (
          <div ref={refFrais} data-panneau="frais" className="rounded-xl p-4 bg-white border-2 border-purple-300">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <div className="font-bold text-purple-800">🔧 Frais d'installation — {c.prenom || ""} {c.nom}</div>
              <button onClick={() => { setChantier(null); revenirSurLaLigne(c.id); }} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-50">Fermer</button>
            </div>
            <div className="text-xs text-slate-500 mb-4">BMI prend d'abord sa part, puis le reste est partagé entre les techniciens présents : le chef du chantier touche un peu plus que chacun des autres. Vous pouvez ajuster chaque pourcentage à la main.</div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <Field label="Frais facturés au client (F CFA)">
                <input type="number" min="0" className={inputCls} value={rep.frais} onChange={(e) => setRep({ ...rep, frais: e.target.value })} />
              </Field>
              <Field label="Part de BMI (%)">
                <input type="number" min="0" max="100" step="5" className={inputCls} data-part-bmi value={rep.partBmi} onChange={(e) => changerPartBmi(e.target.value)} />
              </Field>
              <Field label="Le chef touche en plus (%)">
                <input type="number" min="0" max="100" step="1" className={inputCls} data-majoration-chef value={rep.majChef} onChange={(e) => changerMajChef(e.target.value)} />
              </Field>
              <div className="flex flex-col justify-end text-sm font-bold text-slate-600">
                <div>Aux techniciens : <span className={`ml-1 tabular-nums ${totalPct > 100.5 ? "text-red-600" : "text-green-700"}`}>{Math.round(totalPct * 10) / 10} %</span></div>
                {totalPct < 99.5 && (
                  <div className="text-xs text-slate-500">🏢 Part BMI : {Math.round((100 - totalPct) * 10) / 10} % = {fmt(Math.round((fraisNet * (100 - totalPct)) / 100))}</div>
                )}
              </div>
            </div>
            {/* Timo (13/09/2026) : les petites dépenses rattachées (carburant,
                nourriture) sont soustraites AVANT le partage. */}
            {(() => {
              const toutes = depensesDuChantier(db, c.id);
              if (!toutes.length) return null;
              const attente = toutes.filter((d) => !depenseCompteAuChantier(d) && Number(d.montant || 0) > 0);
              return (
                <div className="mt-3 rounded-lg border border-purple-200 bg-purple-50 p-3 text-sm">
                  <div className="font-bold text-purple-900">🧾 Petites dépenses rattachées : − {fmt(depRattachees)} → <span className="tabular-nums">{fmt(fraisNet)}</span> à partager entre les techniciens</div>
                  <div className="mt-1 text-xs text-slate-600">{toutes.filter(depenseCompteAuChantier).map((d) => `${dFR(d.date)} · ${d.categorie}${d.description ? ` — ${d.description}` : ""} · ${fmt(d.montant)} (${d.par})`).join(" ; ")}</div>
                  {attente.length > 0 && <div className="mt-1 text-xs text-amber-700">⏳ {attente.length} dépense(s) en attente de validation du DG ne sont pas encore déduites ({fmt(attente.reduce((s, d) => s + Number(d.montant || 0), 0))}).</div>}
                  <ArgentDuChantier db={db} profile={profile} chantierId={c.id} />
                </div>
              );
            })()}

            <div className="mt-4 text-xs font-bold text-slate-500 uppercase mb-2">Techniciens présents sur le chantier</div>
            {techsPour(c).length === 0 ? (
              <div className="text-sm text-slate-400">Aucun technicien actif dans l'espace de ce chantier. Créez des comptes Technicien ou Technicien BMI.</div>
            ) : (
              <div className="space-y-2">
                {techsPour(c).map((u) => {
                  const present = rep.equipe.includes(u.id);
                  const pct = Number(rep.pcts[u.id] || 0);
                  return (
                    <div key={u.id} className={`rounded-lg border p-2 grid sm:grid-cols-4 gap-2 items-center ${present ? "bg-purple-50 border-purple-200" : "bg-white border-slate-200"}`}>
                      <label className="flex items-center gap-2 text-sm font-semibold">
                        <input type="checkbox" checked={present} onChange={() => basculerTech(u.id)} />
                        {u.nom_complet || u.nom}
                      </label>
                      <div>
                        {present && (
                          <label className="flex items-center gap-2 text-xs font-bold text-amber-700">
                            <input type="radio" name="chefChantier" checked={rep.chef === u.id} onChange={() => designerChef(u.id)} />
                            ⭐ Chef du chantier
                          </label>
                        )}
                      </div>
                      <div>
                        {present && (
                          <div className="flex items-center gap-2">
                            <input type="number" min="0" max="100" step="0.5" className="w-24 rounded-lg border border-slate-300 px-2 py-1 text-sm"
                              value={pct} onChange={(e) => setRep({ ...rep, pcts: { ...rep.pcts, [u.id]: e.target.value } })} />
                            <span className="text-xs text-slate-500">%</span>
                          </div>
                        )}
                      </div>
                      <div className="text-sm font-bold tabular-nums text-right">
                        {present ? fmt(Math.round((fraisNet * pct) / 100)) : <span className="text-slate-300">—</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <button onClick={() => validerRepartition(c)} className="mt-4 px-5 py-2 rounded-lg bg-purple-700 text-white font-bold text-sm hover:bg-purple-800">✅ Valider la répartition</button>

            {(c.equipe || []).length > 0 && (
              <div className="mt-4 overflow-x-auto">
                <div className="text-xs font-bold text-slate-500 uppercase mb-2">Répartition enregistrée — paiement des parts</div>
                <table className="w-full text-sm min-w-[520px]">
                  <thead><tr className="text-xs text-slate-500 uppercase">{["Technicien", "Rôle", "%", "Montant", "Statut", ""].map((h) => <th key={h} className="text-left px-3 py-2">{h}</th>)}</tr></thead>
                  <tbody>
                    {(c.equipe || []).map((e) => (
                      <tr key={e.user_id} className="border-t border-slate-100">
                        <td className="px-3 py-2 font-semibold">{e.nom}</td>
                        <td className="px-3 py-2 text-xs">{estPrimeChantier(e) ? <span data-prime-chantier className="font-bold text-purple-700">🎁 Prime de chantier (part BMI)</span> : e.chef ? <span className="font-bold text-amber-600">⭐ Chef de chantier</span> : "Technicien"}</td>
                        <td className="px-3 py-2 tabular-nums">{estPrimeChantier(e) ? "—" : `${e.pct} %`}</td>
                        <td className="px-3 py-2 tabular-nums font-bold">{fmt(e.montant)}</td>
                        <td className="px-3 py-2">{e.paye
                          ? <span className="text-xs font-bold text-green-700">✅ Payé le {dFR(e.date_paiement)}</span>
                          : e.demande_prime
                            ? <span className="text-xs font-bold text-sky-700">📤 Demandé — {libelleCaisse(e.prime_boutique)}</span>
                            : <span className="text-xs font-bold text-orange-600">⏳ À payer</span>}</td>
                        <td className="px-3 py-2">
                          {!e.paye && !e.demande_prime && isAdmin && <BoutonGeste icone="📤" nom="Demander le paiement" onClick={() => demanderPaiementPrime(c, e)} titre="📤 Demander le paiement" />}
                          {!e.paye && e.demande_prime && (isAdmin || (!primeParLeDepot(e.prime_boutique) && profile.boutique === e.prime_boutique)) && <BoutonGeste icone="✓" teinte="vert" nom="Valider et payer" onClick={() => validerPaiementPrime(c, e)} titre="✓ Valider et payer" />}
                        </td>
                      </tr>
                    ))}
                    <tr className="border-t-2 border-slate-300 bg-slate-50 font-bold">
                      <td className="px-3 py-2" colSpan={3}>TOTAL RÉPARTI</td>
                      <td className="px-3 py-2 tabular-nums">{fmt(fraisRepartis(c))}</td>
                      <td className="px-3 py-2 text-xs text-slate-500" colSpan={2}>sur {fmt(c.frais_installation)} facturés</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })()}

      {statsPannes && peutVoirStatistiques(profile) && (
        <PanneauQuiSeMontre cle="stats-pannes" onFermer={() => setStatsPannes(false)}>
          <div className="mb-2 flex flex-wrap items-center gap-2 text-sm text-slate-600">Période : {periodePannes.selecteur}</div>
          <StatistiquesPannes
            chantiers={profile.role === "gerant" ? mesChantiers.filter((c) => boutiqueDuChantier(db, c) === profile.boutique) : mesChantiers}
            dans={periodePannes.dans} libellePeriode={periodePannes.libelle} onFermer={() => setStatsPannes(false)}
            profile={profile} boutiqueDe={(c) => boutiqueDuChantier(db, c)} />
        </PanneauQuiSeMontre>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between flex-wrap gap-2">
          <span className="font-bold text-slate-800">Clients installés ({liste.length})</span>
          <div className="flex gap-2 items-center flex-wrap">
            {peutVoirStatistiques(profile) && (
              <button onClick={() => setStatsPannes(!statsPannes)} data-bouton-stats-pannes className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${statsPannes ? "bg-sky-700 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
                📊 Pannes
              </button>
            )}
            <button onClick={() => setFiltreEntretien(!filtreEntretien)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${filtreEntretien ? "bg-orange-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
              🔔 Entretien dû{entretiensDus ? ` (${entretiensDus})` : ""}
            </button>
            <input className={champRecherche} placeholder="🔍 Rechercher..." value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        <div data-rangee-boutons className="px-4 py-2 border-b border-slate-200 flex gap-2 flex-wrap">
          <button onClick={() => setOngletChantier("tout")}
            className={`px-3 py-1.5 rounded-full text-sm font-bold border ${ongletChantier === "tout" ? "bg-sky-800 text-white border-sky-800" : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"}`}>
            Tout <span className={`ml-1 ${ongletChantier === "tout" ? "text-sky-200" : "text-slate-400"}`}>({liste.length})</span>
          </button>
          {CATEGORIES_CHANTIER.map(({ id, label }) => {
            const n = liste.filter((c) => categorieDe(c) === id).length;
            return (
              <button key={id} onClick={() => setOngletChantier(id)}
                className={`px-3 py-1.5 rounded-full text-sm font-bold border ${ongletChantier === id ? "bg-sky-800 text-white border-sky-800" : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"}`}>
                {label} <span className={`ml-1 ${ongletChantier === id ? "text-sky-200" : "text-slate-400"}`}>({n})</span>
              </button>
            );
          })}
        </div>
        <div className={telephone ? "" : "max-h-[625px] overflow-y-auto overflow-x-auto"} {...(telephone ? {} : { "data-clients-table": true })}>
        <ListeCarnet items={listeGroupee} cle={(c) => c.id} telephone={telephone} ouvert={dossierOuvert}
          onBasculer={(c) => setDossierOuvert(dossierOuvert === c.id ? null : c.id)}
          marques={{ cartes: "data-clients-cartes", carte: "data-carte-chantier", etat: "data-ligne-chantier", detail: "data-detail-chantier" }}
          aucun={`Aucun client installé${q ? " ne correspond à la recherche" : ongletChantier !== "tout" ? " dans cette catégorie" : " pour l'instant"}.`}
          largeurMin="min-w-[900px]" enTeteFond="bg-slate-100" enTeteClasse="sticky top-0 z-10 bg-slate-100"
          fond={(c) => (c.date_entretien && c.date_entretien <= today() ? "bg-orange-50" : "")}
          carteClasse={(c) => (c.date_entretien && c.date_entretien <= today() ? "border-orange-300 bg-orange-50" : "")}
          titreGroupe={(c, idx) => {
            if (ongletChantier !== "tout") return null;
            const cat = categorieDe(c);
            if (idx > 0 && cat === categorieDe(listeGroupee[idx - 1])) return null;
            return `${CATEGORIES_CHANTIER.find((x) => x.id === cat).label} (${listeGroupee.filter((x) => categorieDe(x) === cat).length})`;
          }}
          colonnes={[
            { titre: "Client", figee: true, classe: "font-semibold", cellule: (c) => (
              <>{c.prenom} {c.nom}{c.user_id ? " 🔑" : ""}
                {/* Plus de badge 🎓 ici (15/09/2026) : l'écran ne montre plus que l'espace REGARDÉ. */}
                <div className="text-xs font-normal text-slate-500 whitespace-nowrap">{c.tel}</div>
                <div className={`text-[10px] font-bold mt-1 inline-block rounded border px-1.5 py-0.5 ${(STATUT_CHANTIER[statutChantier(c)] || STATUT_CHANTIER.en_cours).couleur}`}>
                  {(STATUT_CHANTIER[statutChantier(c)] || STATUT_CHANTIER.en_cours).label}
                </div>
                {c.travaux && (
                  <div className="text-[10px] font-normal text-slate-600 mt-1">Facturé {fmt(factureMontant(db, c))}{c.facture_numero ? ` · reçu ${c.facture_numero}` : ""} · coût {fmt(coutTravaux(db, c))} · marge {fmt(margeTravaux(db, c))}</div>
                )}</>) },
            { titre: "Installation", cellule: (c) => (
              <>{c.type_installation}
                <div className="text-xs text-slate-500">
                  {c.localisation || "—"}
                  {c.lat && c.lng && <a href={`https://www.google.com/maps?q=${c.lat},${c.lng}`} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="ml-1 text-sky-700 underline whitespace-nowrap">📍 Carte</a>}
                  {c.commercial ? ` · com. ${c.commercial}` : ""}
                </div></>) },
            { titre: "Installé le", classe: "whitespace-nowrap", cellule: (c) => (c.date_installation ? dFR(c.date_installation) : "—") },
            { titre: "Entretien", classe: "whitespace-nowrap", cellule: (c) => {
              const entretienDu = c.date_entretien && c.date_entretien <= today();
              return (
                <>{c.date_entretien ? <span className={entretienDu ? "font-bold text-orange-700" : ""}>{entretienDu ? "⚠ " : ""}{dFR(c.date_entretien)}</span> : "—"}
                  {/* 🔧 26/09/2026 : ce que la tournée de 7 h a déjà fait pour CETTE date. */}
                  {c.date_entretien && c.rappel_entretien?.date === String(c.date_entretien).slice(0, 10) && (
                    <div className="text-[11px] text-slate-500 whitespace-normal" data-rappel-entretien>
                      {c.rappel_entretien.whatsapp_le && <div>📲 Client prévenu le {dFR(c.rappel_entretien.whatsapp_le)}</div>}
                      {c.rappel_entretien.tache_le && <div>✅ Tâche : {c.rappel_entretien.tache_pour || "posée"}</div>}
                    </div>
                  )}
                  {dernierEntretien(c) && <div className="text-[11px] text-slate-500">Dernier : {dFR(dernierEntretien(c).le)}</div>}</>
              );
            } },
            { titre: "À suivre", classe: "text-[11px] min-w-[150px] max-w-[260px]", cellule: (c) => alertesDe(c) },
            { titre: "À faire", actions: true, largeur: "min-w-[200px] max-w-[280px]" },
          ]}
          carte={(c) => {
            const entretienDu = c.date_entretien && c.date_entretien <= today();
            return (
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="font-semibold">{c.prenom} {c.nom}{c.user_id ? " 🔑" : ""}</div>
                  <div className={`text-[10px] font-bold rounded border px-1.5 py-0.5 shrink-0 ${(STATUT_CHANTIER[statutChantier(c)] || STATUT_CHANTIER.en_cours).couleur}`}>{(STATUT_CHANTIER[statutChantier(c)] || STATUT_CHANTIER.en_cours).label}</div>
                </div>
                <div className="text-xs text-slate-500">{c.tel}</div>
                <div className="text-sm mt-1">{c.type_installation}{c.localisation ? ` · ${c.localisation}` : ""}</div>
                <div className="text-xs text-slate-500">Installé le {c.date_installation ? dFR(c.date_installation) : "—"} · Entretien {c.date_entretien ? `${entretienDu ? "⚠ " : ""}${dFR(c.date_entretien)}` : "—"}</div>
                <div className="mt-1 text-[11px]">{alertesDe(c)}</div>
              </div>
            );
          }}
          gestes={(c, deplie) => <GestesLigne g={gestesDe(c)} moment={momentDe(c)} deplie={deplie} onDetail={() => setDossierOuvert(deplie ? null : c.id)} marque="data-detail-chantier-bouton" />}
          detail={(c) => <GestesDetail g={gestesDe(c)} moment={momentDe(c)} lignes={LIGNES_GESTES_CHANTIER} marque="data-gestes-chantier" />} />
        </div>
      </div>
      <NoteDepliable libelle="Légende et règles de cet écran" className="text-xs text-slate-400">🔑 = fiche liée à un compte d'accès client. ⚠ fond orange = entretien dû. Un clic sur une ligne ouvre le dossier du chantier et montre, dessous, tous ses gestes écrits en toutes lettres. Les commerciaux et les techniciens ne voient que leurs propres fiches et les chantiers où ils interviennent ; l'administrateur et les chefs d'équipe voient tout le parc.</NoteDepliable>
    </div>
  );
}
