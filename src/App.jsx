import React, { useState, useEffect, useLayoutEffect, useCallback, useRef } from "react";
import { suitesDevisCorriges } from "./lib/modifDevis";
import { typesDeChantiersARedresser } from "./lib/validationDevis";
import { createPortal } from "react-dom";
import { Login } from "./screens/Connexion";
import { PageIcones, LibelleOnglet, ColonneIcones } from "./components/PageIcones";
import { THEME_CLAIR, THEME_SOMBRE, THEMES, LIBELLES_THEME, themeDe, themeApplique, critiqueChoixTheme, LIBELLES_ANIMATION, animationActive, critiqueChoixAnimation } from "./lib/modeSombre";
import { PastilleAutresNotifs } from "./components/PastilleAutresNotifs";
import { depensesAValider } from "./lib/validationDepenses";
import { versementsAValiderParDG } from "./lib/versements";
import { demandesAAutoriser } from "./lib/autorisationRemise";
import { ACCUEIL, INTERFACE_BARRE, INTERFACE_ICONES, INTERFACE_COLONNE, INTERFACES, aQuelqueChoseEnAttente, LIBELLES_INTERFACE, interfaceDe, interfaceImposee, critiqueChoixInterface, couleurFondIcones, texteClairSurIcones, FOND_ICONES } from "./lib/pageIcones";
import { Dashboard } from "./screens/Dashboard";
import { Ventes } from "./screens/Ventes";
import { NouvelleCommande, CommandesRecues } from "./screens/Commandes";
import { Depenses, ChezComptable } from "./screens/Depenses";
import { Dettes } from "./screens/Dettes";
import { CreerClient, Clients } from "./screens/Clients";
import { Caisse } from "./screens/Caisse";
import { DemandeRavitaillement, DemandesTransfertRecues } from "./screens/Ravitaillement";
import { Stocks } from "./screens/Stocks";
import { BoutiqueTabs } from "./components/SelecteurBoutique";
import { SelecteurArticle } from "./components/SelecteurArticle";
import { CarteChoixPosition } from "./components/Carte";
import { RechercheGlobale, BarreRecherche } from "./components/RechercheGlobale";
// Timo (12/09/2026) : « appui long et on déplace, tout court » — l'ordre des
// onglets est personnel (fiche, `ordre_onglets`), règle pure lib/ordreOnglets.js.
import { OngletsDeplacables } from "./components/OngletsDeplacables";
import { poserBlocageRetour, useRetour, useRetourOnglets } from "./retour";
import { appliquerOrdre, ordreApres } from "./lib/ordreOnglets";
import { lireAdresseCible, ecranOuConversation, ciblePourMoi } from "./lib/cibleNotification";
import { Dimensionnement, TYPES_PORTAIL } from "./screens/dimensionnement";
import { TousLesDevis } from "./screens/TousLesDevis";
import { Prospects } from "./screens/Prospects";
import { EspaceClient } from "./screens/EspaceClient";
import { MesDonnees } from "./screens/MesDonnees";
import { Messagerie, peutVoirFilClient } from "./screens/Messagerie";
import { Whatsapp, compterNonLusWa } from "./screens/Whatsapp";
import { ClientsInstalles } from "./screens/ClientsInstalles";
import { Travaux } from "./screens/Travaux";
import { Outillage } from "./screens/Outillage";
import { RendezVous } from "./screens/RendezVous";
import { AppelsOffres } from "./screens/AppelsOffres";
import { rendezVousVisibles, personnesDuRdv, STATUT_A_VENIR } from "./lib/rendezVous";
import { mesOutils, doitJustifier, peutTenirOutillage } from "./lib/outillage";
import { commissionsAAviser, marquerCommissionAvisee } from "./lib/commissionsDues";
import { PrimesRemises } from "./screens/PrimesRemises";
import { PrimesRecues } from "./screens/PrimesRecues";
import { ArgentRecu } from "./screens/ArgentRecu";
import { argentRecu, nbAExpliquer } from "./lib/argentChantier";
import { ContratsInstallation } from "./screens/ContratsInstallation";
import { Commerciaux } from "./screens/Commerciaux";
import { MesTaches } from "./screens/MesTaches";
import { Rentabilite } from "./screens/Rentabilite";
import { SalairesAdmin, Salaire } from "./screens/Salaires";
import { MonEquipe } from "./screens/MonEquipe";
import { MaCommission } from "./screens/MaCommission";
import { Fournisseurs } from "./screens/Fournisseurs";
import { Users } from "./screens/Utilisateurs";
import { Historique } from "./screens/Historique";
import { Parametres } from "./screens/Parametres";

// ═══════════ LOT D (2.99.45) : MÉMOÏSATION DES ÉCRANS ═══════════
// Tous les onglets visités restent montés (choix assumé depuis 2.98.99 pour
// préserver les brouillons). Revers : chaque rendu d'App — y compris le
// simple battement de synchronisation toutes les 20 s — re-rendait TOUS les
// écrans visités, avec leurs calculs (stocks, commissions...). memoEcran ne
// re-rend un écran que si une DONNÉE qu'il reçoit a réellement changé.
// Les props FONCTIONS sont ignorées dans la comparaison : App les recrée à
// chaque rendu, mais elles lisent leurs données via dbRef (toujours à jour)
// et via les props comparées ici (profile, db...) — les ignorer est donc
// sans danger, et c'est ce qui rend la mémoïsation efficace.
const propsEcranEgales = (avant, apres) => {
  for (const k of new Set([...Object.keys(avant), ...Object.keys(apres)])) {
    if (typeof avant[k] === "function" && typeof apres[k] === "function") continue;
    if (!Object.is(avant[k], apres[k])) return false;
  }
  return true;
};
const memoEcran = (C) => React.memo(C, propsEcranEgales);
const M = Object.fromEntries(Object.entries({
  Dashboard, Ventes, NouvelleCommande, CommandesRecues, Depenses, ChezComptable,
  Dettes, CreerClient, Clients, Caisse, DemandeRavitaillement, DemandesTransfertRecues, Stocks,
  Dimensionnement, TousLesDevis, Prospects, EspaceClient, MesDonnees, Messagerie, Whatsapp,
  ClientsInstalles, PrimesRemises, PrimesRecues, ArgentRecu, ContratsInstallation,
  Commerciaux, MesTaches, Rentabilite, SalairesAdmin, Salaire, MonEquipe,
  MaCommission, Fournisseurs, Users, Historique, Parametres, Travaux, Outillage, RendezVous, AppelsOffres,
}).map(([n, C]) => [n, memoEcran(C)]));
import {
  ADRESSE_APP, chiffresTel, identifiantClient, motDePasseClient, envoyerIdentifiantsWhatsApp,
  fabriquerCompteClient, messagesNouveauClient, motDePasseConnu,
} from "./lib/comptesClients";
import { TABLES, initialiserDonnees, amorcerSiVide, chargerTout, sauvegarderDiff, joursDepuisSauvegarde, marquerSauvegarde, forcerResynchronisation, autoResyncDejaFaite, marquerAutoResyncFaite, compteSynchroNote, noterCompteSynchro, oublierCompteSynchro,
  memoriserDossier, lireDossier, oublierDossier, marquerSauvegardeAuto, heuresDepuisSauvegardeAuto, viderLocal, compterEnAttente, majComptesSecours, lireComptesSecours } from "./db";
import { rebaser } from "./lib/rebase";
import { faitRepartirDeZero } from "./lib/versionDistante";
import { attendUneReponse, INTERVALLE_ATTENTE_MS } from "./lib/attenteReponse";
import { demarrerSync, arreterSync, synchroniser, synchroniserOuverture, reinitialiserDistant, reconcilierMiroir, abandonnerGesteRefuse } from "./sync";
import { planAbandon, resumeAbandon } from "./lib/abandonLot";
import { idb } from "./db";
import { synchroniserAuth, etatAuth, etatComptesAuth, supabaseConfigure, chargerApparence, fermerSessionEtrangere, sessionDuCompteConnecte, oublierSession } from "./supabaseClient";
// Notifications (13/09/2026) : ce qui part est décidé par lib/notifications.js
// à chaque save (un seul appel) ; src/push.js parle à l'appareil et au serveur.
import { envoisDepuisSave } from "./lib/notifications";
import { enregistrerAppareil, oublierAppareil, envoyerPush, viderFilePush } from "./push";
import { compterTransfertsStockAValider } from "./lib/transfertsStock";
import { genererPDF, genererDevis, genererProforma } from "./pdf";
import { LOGO_CLAIR, SEED, VERSION, PAIEMENTS, CATEGORIES, SALARIES, SALARIES_BOUTIQUE, PALETTE, COMPTE_TRESORERIE, COMPTE_CHARGE, TYPES_INSTALLATION,
  BARRE_RECHERCHE,
  BANDEAU_A_BUTEES,
} from "./lib/constants";
import { uid, normPaiement, lignesJournal, lignesVente, brutVente, qteVente, resumeArticles, totalVente, hacher, PBKDF2_ITERATIONS, genererSelHex, hacherFort, definirMotDePasse, verifierMotDePasse, prefixeBoutique, prochainNumeroVente, repararNumerosVentes, numeroRecu, fmt, today, dFR, telDigits, inP, COLORS, col, light, setColors } from "./lib/core";
import { adminPrincipal, utilisateursDeLEspace } from "./lib/calculs";
import { poserPersonnesDesDocuments } from "./lib/nomSurDocument";
import { poserNumerosStop, numerosStop } from "./lib/stopCommercial";
import { poserContexteEnvoi, relancerEnvoisGardes } from "./whatsapp";
import { posesAEncaisser } from "./lib/poseSeule";
import { CLES_CORBEILLE, aPurger, purgerCorbeille, nomDeLaFiche } from "./lib/corbeille";
import { doitVerrouiller, doitDeconnecter, apresErreur } from "./lib/verrou";
// 👆 L'empreinte qui ouvre le verrou d'inactivité (Timo, 16/09/2026, « lance
// le niveau 1 sur le verrou »). Les règles sont pures (lib/empreinte.js) ;
// tout ce qui parle au capteur vit dans src/empreinte.js, et nulle part
// ailleurs — le banc l'impose, comme pour les notifications.
import { empreinteOuvreCeVerrou, empreinteDeLAppareil, poserEmpreinte, retirerEmpreinte } from "./lib/empreinte";
import { idAppareil, nomDeCetAppareil, verifierEmpreinte } from "./empreinte";
import { EcranVerrou } from "./components/EcranVerrou";
// 👋 LE MOT D'INFORMATION, à la première ouverture (Timo, 19/09/2026 :
// « faire en sorte que le message ne mette pas mal à l'aise »).
import { MotInformation } from "./components/MotInformation";
import { motAMontrer, motPour, marquerMotLu, CLE_VU_ICI } from "./lib/motInformation";
// La durée annoncée au client suit le réglage de ⚙ Paramètres — jamais un
// chiffre gravé dans le texte.
import { dureeConservation } from "./lib/conservation";
import {
  Field, inputCls, btnDark, Badge, Panel, LoadingSpinner,
  uAlert, uConfirm, uPrompt, uChoix, DialogHost, InfobulleHost, PrintHost, ExportHost, Info, remonterEnHaut, allerALaLigne,
} from "./components/ui";
import {
  stockVendu, stockAjuste, stockActuel, virementsMois,
  totalRembourseCredit, resteCredit, creditsDe, creditsEnAttente, creditsEnCours,
  moisPlus, retenueCreditMois, appliquerRetenuesCredit,
  choisirBoutiqueDebitG, messagesNotifSortieCaisse, messagesNotifPaiementCommission, annulerLiensDepense, envoyerVirementG,
  derniereActivite, joursSansActivite, estDormant, toucher, SEUIL_COMMERCIAL,
  TAUX_PARRAINAGE_CLIENT, CRITERES_NOTE, moyenneNote, noteMoyenne, etoiles, tauxParrainageDefaut, tauxParrain,
  SEUIL_CHEF_EQUIPE, TAUX_EQUIPE_DEFAUT, filleulsDe, estChefEquipe, boutiquesVisibles,
  commissionBloquee, commissionBrute, commissionVente, commissionEnAttente, commissionPour,
  normNom, trouverArticle,
  estReservation, reservations, dettesClassiques, resteAPayer, totalReservation,
  demandesDe, demandesEnAttente, alertesBoutiques,
  aUnTaux, apporteursPossibles, estApporteur,
  estDepot, boutiquesVente, magasinsDe,
  LIBELLE_ONGLET, ONGLETS_ROLE, ACTIONS_POUVOIR, pouvoirsDuRole, ROLES_PRIMES_RECUES,
  droitsOffDe, aDroit, peutEcrire, bloquerSiLecture,
  tachesDe, tachesOuvertes, compterReponsesRavitaillement, compterDemandesTransfertRecues, compterDemandesTransfertToutes, compterTaches, compterTachesAValider, compterNotifsSalaire, compterDemandesCredit,
  paieMois, libelleMoisFR, periodes,
  NOTE_DIM_DEFAUT, noteDimensionnement, statutChantier, estAppWindows,
  debloquerCommissionsReception, chantiersAReconcilier, construireIndexDb,
  verifierEcritureEspace, messageEcritureRefusee, estCompteFormation, espaceDuCompte, chantiersDeMonEspace, marqueEspace, setRegardeFormation, lireEspaceRegarde, memoriserEspaceRegarde, voitLesDeuxEspaces, boutiquesFormation, estAdminPrincipal
} from "./lib/calculs";
import { imprimerRecu, imprimerProforma, imprimerBonRavitaillement, imprimerBulletin, recuWhatsApp } from "./lib/impression";
import { telechargerSauvegarde, NOM_FICHIER_AUTO, dossierDispo, ecrireDansDossier } from "./lib/sauvegarde";
import { exportCSV } from "./lib/export";
import { maintenantISO, maintenantMs } from "./lib/horloge";
import { surveillerHorloge } from "./horloge";
import { HeureServeur } from "./components/HeureServeur";
import { MonAttestation } from "./screens/MonAttestation";
import { enPeriodeDeSortie, accesFerme, messageAccesFerme, ONGLET_ATTESTATION } from "./lib/attestationSortie";
import { signerNouveauxMessages } from "./lib/ecritPar";
import { estAssistantDirection, tablesInterditesAssistant, MESSAGE_LECTURE_ASSISTANT } from "./lib/assistantDirection";

// ⚠ Demande Timo (09/09/2026) : plus de DÉCONNEXION automatique par
// inactivité (avant : 30 min sur PC, 5 sur Android). À la place, un VERROU :
// après 20 minutes sans geste (3 à l'origine, 10 le 11/09/2026, 20 le 19/10/2026), l'écran se floute et
// demande le mot de passe du compte ; la session reste ouverte, rien n'est
// perdu. Règles dans lib/verrou.js, fenêtre dans components/EcranVerrou.jsx.
const UA = navigator.userAgent || "";

// Onglet à ouvrir à la connexion (fraîche ou restaurée après actualisation
// de la page) : on reprend le DERNIER onglet où la personne travaillait,
// s'il existe encore et reste valide pour son rôle — sinon on retombe sur
// l'onglet par défaut habituel de ce rôle. Demandé par Timo : ne plus jamais
// revenir au premier onglet après une actualisation de la page.
function ongletParDefaut(role) {
  return role === "admin" || role === "comptable" || role === "assistant_direction" ? "dashboard"
    : (role === "commercial" || role === "technicien") ? "commande"
    : role === "resp_commercial" ? "equipe"
    : role === "technicien_bmi" ? "dimensionnement"
    : role === "magasinier" ? "stocks"
    : role === "client" ? "espace_client" : "ventes";
}
// 🧭 06/11/2026 (« 1b ») : en BARRE D'ONGLETS, la page d'icônes n'existe pas —
// la connexion ouvre l'écran d'habitude du rôle, comme avant.
function tabDeDepart(role, userId, affichage = INTERFACE_BARRE) {
  const parDefaut = affichage === INTERFACE_ICONES ? ACCUEIL : ongletParDefaut(role);
  try {
    // Clé PROPRE À CHAQUE COMPTE (id inclus) — sinon, sur un appareil
    // partagé (plusieurs employés sur le même téléphone Android), la
    // personne qui se connecte après une autre atterrit dans l'onglet où
    // celle-ci travaillait. Bug signalé par Timo.
    const dernier = localStorage.getItem(`bmi_dernier_onglet:${userId}`);
    // 🔲 La page d'icônes (06/11/2026) se retrouve elle aussi après un F5.
    if (dernier === ACCUEIL) return affichage === INTERFACE_ICONES ? ACCUEIL : ongletParDefaut(role);
    if (dernier && ((ONGLETS_ROLE[role] || []).includes(dernier) || (dernier === "argent_recu" && role !== "client"))) return dernier;
  } catch {}
  return parDefaut;
}

// ============ APPLICATION PRINCIPALE ============
export default function App() {
  const [db, setDbRaw] = useState(null);
  const [profile, setProfile] = useState(null);
  // 🔲 06/11/2026 : on arrive sur la PAGE D'ICÔNES (Timo, « A2, B1, C1 »).
  const [tab, setTab] = useState(ACCUEIL);
  // Tout écran contenant un formulaire perd ses données non enregistrées en
  // changeant d'onglet — React démonte le composant, réinitialisant son
  // state interne (demande Timo, d'abord pour Dimensionnement en 2.98.98,
  // puis étendue à TOUS les onglets ici). Chaque onglet visité une fois
  // reste désormais « en veille » (masqué via CSS, jamais détruit) au lieu
  // d'être démonté — rien n'est chargé avant sa première visite, pour ne
  // rien alourdir chez qui n'utilise pas tel ou tel écran.
  const [ongletsVisites, setOngletsVisites] = useState({});
  useEffect(() => { setOngletsVisites((v) => (v[tab] ? v : { ...v, [tab]: true })); }, [tab]);
  // Notifications (13/09/2026) : un clic sur une notification ouvre l'écran
  // qu'elle vise — par l'adresse (?ecran=…) quand l'application était
  // fermée, par un message du service worker quand elle était ouverte.
  // ⚠ 16/10/2026 (Timo : « elles ne conduisent pas à la source ») : elle
  // ouvre aussi SA chose — la boutique, la ligne, la conversation (la
  // `cible`, lib/cibleNotification.js) — et un écran que le rôle n'a pas
  // se replie sur le plus proche (le vendeur : 📦 Stocks → 🚚 Ravitaillement).
  // L'écran doit être un onglet AFFICHÉ pour cette personne (pouvoirs
  // retirés compris), sinon rien ne bouge. La cible ne fait que DEMANDER :
  // chaque écran revérifie le mur comme d'habitude.
  // ⚠ L'adresse est lue UNE fois au démarrage et NETTOYÉE aussitôt ; la
  // demande attend la connexion (session expirée : on se reconnecte, puis on
  // arrive sur la ligne). Une cible écrite pour quelqu'un d'autre (téléphone
  // partagé) ne mène qu'à l'onglet.
  const [cibleEnAttente, setCibleEnAttente] = useState(() => {
    if (typeof window === "undefined") return null;
    const c = lireAdresseCible(window.location.search);
    if (c) { try { window.history.replaceState({}, "", window.location.pathname); } catch { /* rien */ } }
    return c;
  });
  const [cible, setCible] = useState(null);
  const compteurCible = useRef(0);
  const ongletsAffichesRef = useRef([]);
  // 🔍 Un résultat de la loupe mène à SA ligne (05/12/2026) : même mécanique
  // qu'une notification — l'écran s'ouvre, la boutique est posée, la fiche se
  // déplie et la page vient à elle (`ouvrir`, `vente`, `proforma`, `recherche`).
  const ouvrirDepuisRecherche = useCallback((t, c) => {
    setTab(t);
    if (!c) return;
    compteurCible.current += 1;
    setCible({ ...c, ligne: c.ouvrir || c.vente || c.proforma || "", ecran: t, n: compteurCible.current });
  }, []);
  const ouvrirDepuisNotification = useCallback(({ ecran, cible: c, pour }) => {
    if (!profile) return;
    const affiches = ongletsAffichesRef.current;
    const permis = affiches.length ? affiches : [...(ONGLETS_ROLE[profile.role] || []), ...(profile.role !== "client" ? ["argent_recu"] : [])];
    const e = ecranOuConversation(permis, ecran, c);
    if (!e) return;
    setTab(e);
    const mienne = ciblePourMoi(c, pour, profile.id);
    compteurCible.current += 1;
    setCible(mienne ? { ...mienne, ecran: e, n: compteurCible.current } : null);
  }, [profile]);
  useEffect(() => {
    if (!profile || !db) return;
    if (cibleEnAttente) { ouvrirDepuisNotification(cibleEnAttente); setCibleEnAttente(null); }
  }, [profile, !!db, cibleEnAttente, ouvrirDepuisNotification]);
  useEffect(() => {
    if (!profile || !("serviceWorker" in navigator)) return undefined;
    const ecouteur = (e) => {
      if (e.data && e.data.type === "ouvrir-ecran") ouvrirDepuisNotification({ ecran: e.data.ecran, cible: e.data.cible, pour: e.data.pour });
      // ⚡ Une notification vient d'arriver : on relit tout de suite (voir public/push-sw.js).
      if (e.data && e.data.type === "notification-recue") synchroniser();
    };
    navigator.serviceWorker.addEventListener("message", ecouteur);
    return () => navigator.serviceWorker.removeEventListener("message", ecouteur);
  }, [profile, ouvrirDepuisNotification]);
  // ⚡ 01/12/2026 (« le client attend au comptoir ») : tant que MA demande de remise,
  // de transfert ou ma commande attend une réponse, on relit toutes les 4 s au lieu
  // de 60 s (lib/attenteReponse.js).
  const attendReponse = attendUneReponse(db, profile);
  useEffect(() => {
    if (!attendReponse) return undefined;
    const m = setInterval(() => { synchroniser(); }, INTERVALLE_ATTENTE_MS);
    return () => clearInterval(m);
  }, [attendReponse]);
  // La LIGNE visée : l'écran est ouvert, la page vient à elle et la marque
  // un instant (`allerALaLigne`, la règle « ce qu'on ouvre se voit »).
  useEffect(() => {
    if (!cible?.ligne) return undefined;
    return allerALaLigne(cible.ligne);
  }, [cible]);
  // Barre(s) d'onglets défilantes (mobile horizontale, barre latérale
  // desktop) : après une actualisation de la page, l'onglet retrouvé (voir
  // tabDeDepart) peut être hors du cadre visible — la barre reste à son
  // point de départ. On la positionne sur l'onglet actif AVANT que le
  // navigateur n'affiche quoi que ce soit (useLayoutEffect, pas useEffect) :
  // aucun saut visible, l'onglet est déjà à la bonne place dès la première
  // image affichée — pas un défilement animé, juste jamais la mauvaise
  // position à l'écran. Demandé par Timo après avoir vu un bref instant où
  // la barre montrait Tableau de bord avant de se corriger.
  useLayoutEffect(() => {
    document.querySelectorAll(`[data-tab-id="${tab}"]`).forEach((el) => el.scrollIntoView?.({ inline: "center", block: "nearest" }));
  }, [tab]);
  // Timo (29/09/2026, « tu cliques, l'écran s'affiche ») : un écran qui
  // s'ouvre s'affiche depuis son haut — pas à la hauteur où l'on avait
  // cliqué dans l'écran d'avant (« 📋 → devis », « Facturer », « Reprendre »).
  // La première image (retour après F5) n'est pas touchée.
  const ongletPrecedent = useRef(tab);
  useEffect(() => {
    if (ongletPrecedent.current === tab) return;
    ongletPrecedent.current = tab;
    remonterEnHaut();
  }, [tab]);
  // Mémorise l'onglet actif à chaque changement, pour le retrouver après une
  // actualisation de la page (voir tabDeDepart ci-dessus) — seulement une
  // fois connecté, pour ne jamais mémoriser l'écran de connexion lui-même.
  useEffect(() => {
    if (!profile) return;
    try { localStorage.setItem(`bmi_dernier_onglet:${profile.id}`, tab); } catch {}
  }, [tab, profile]);
  // ⬅ La TOUCHE RETOUR d'Android (Timo, 13/10/2026, « A a, B b, C a ») :
  // quitter un onglet pose une marque — retour ramène à l'onglet d'avant.
  // Rien avant la connexion ; à la déconnexion la pile se vide ; au premier
  // écran (pile vide) le téléphone quitte, comme avant (B b). Les panneaux
  // et fenêtres posent les leurs (useRetour, src/retour.js).
  useRetourOnglets(tab, setTab, profile?.id || null);
  const [saveStatus, setSaveStatus] = useState("saved");
  const [sync, setSync] = useState({ enLigne: navigator.onLine, supabaseOk: false, enAttente: 0 });
  // Vrai pendant le rechargement complet qui suit une connexion : l'écran
  // part de zéro et un bandeau explique que les données arrivent du serveur.
  const [syncInitiale, setSyncInitiale] = useState(false);
  // Apparence de l'écran de connexion rapportée par le serveur, pour un
  // appareil qui n'a pas encore les fiches boutiques (voir api/apparence.js).
  const [apparence, setApparence] = useState(null);

  // ---- Réception AUTOMATIQUE : 7 jours après la fin de travaux déclarée
  // par BMI, si le client n'a pas réceptionné dans son espace, la réception
  // est actée d'office (statut « Réceptionné », commissions débloquées,
  // parrain prévenu). S'exécute à la connexion d'un compte pouvant écrire.
  useEffect(() => {
    if (!db || !profile || syncInitiale) return;
    if (!peutEcrire(dbRef.current, profile)) return;
    // ⚠ 23/10/2026 : jamais sur l'appareil d'un CLIENT — il n'écrit pas les
    // ventes (la base refuse, le lot restait coincé). Un compte de BMI s'en charge.
    if (profile.role === "client") return;
    const seuil = Date.now() - 7 * 86400000;
    // ⚠ Cloisonnement : ce rattrapage tourne sous le compte connecté et
    // écrit tout d'un seul save(). S'il mélangeait des chantiers réels et
    // des chantiers de formation, le verrou d'espace refuserait le save
    // ENTIER — et la réception automatique ne passerait plus jamais. On ne
    // traite donc que les chantiers de l'espace du compte connecté.
    const eligibles = chantiersDeMonEspace(db, profile).filter((x) =>
      x.statut === "termine" && x.date_fin && new Date(x.date_fin).getTime() <= seuil);
    // ⚠ RATTRAPAGE (2.100.55) — les chantiers déjà RÉCEPTIONNÉS dont la vente
    // porte encore une commission gelée : les deux chemins de SIGNATURE du PV
    // (app et bmitogo.com) réceptionnaient sans jamais débloquer, et J+7 les
    // sautait. Voir chantiersAReconcilier (lib/calculs.js). Couvre aussi tout
    // le passé, site compris.
    const aReconcilier = chantiersAReconcilier(db, profile);
    if (!eligibles.length && !aReconcilier.length) return;
    let next = { ...db };
    const noms = [];
    for (const x of eligibles) {
      next = {
        ...next,
        clients_installes: next.clients_installes.map((y) => (y.id === x.id
          ? { ...y, statut: "receptionne", receptionne_le: today(), receptionne_par: "Réception automatique (7 jours après fin de travaux)" }
          : y)),
        ...debloquerCommissionsReception(next, x.vente_id, "automatique, 7 jours après la fin des travaux"),
      };
      noms.push(`${x.nom} ${x.prenom || ""}`.trim());
    }
    const nomsRattrapes = [];
    for (const x of aReconcilier) {
      next = { ...next, ...debloquerCommissionsReception(next, x.vente_id, "rattrapage — chantier déjà réceptionné") };
      nomsRattrapes.push(`${x.nom} ${x.prenom || ""}`.trim());
    }
    const traces = [
      ...(noms.length ? [`Réception AUTOMATIQUE (7 jours après fin de travaux) : ${noms.join(", ")} — commissions débloquées`] : []),
      ...(nomsRattrapes.length ? [`RATTRAPAGE : commissions débloquées sur chantier(s) déjà réceptionné(s) — ${nomsRattrapes.join(", ")}`] : []),
    ];
    save(next, traces.join(" · "));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, syncInitiale, db?.clients_installes]);
  // ---- ✏️ LA SUITE D'UN DEVIS CORRIGÉ ACCEPTÉ (16/11/2026) : le téléphone du
  // client ne peut écrire ni la dette ni les frais du chantier (la base le
  // refuse). C'est l'appareil d'un ADMINISTRATEUR qui les aligne sur le
  // nouveau montant, à son ouverture — les chantiers de SON espace seulement.
  useEffect(() => {
    if (!db || !profile || syncInitiale) return;
    if (profile.role !== "admin" || !peutEcrire(dbRef.current, profile)) return;
    const suite = suitesDevisCorriges(db, chantiersDeMonEspace(db, profile));
    if (!suite) return;
    save({ ...db, dettes: suite.dettes, clients_installes: suite.clients_installes },
      `Devis corrigé accepté par le client : dette et frais du chantier alignés sur le nouveau montant — ${suite.noms.join(", ")}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, syncInitiale, db?.users, db?.clients_installes]);
  // ---- 🏗 LE TYPE DES CHANTIERS NÉS D'UN DEVIS D'AVANT LE 19/12/2026 : un
  // forage ou un portail portait « Solaire résidentiel ». L'administrateur
  // remet chaque fiche à son vrai type, à son ouverture (le type d'office
  // seulement, jamais un type choisi à la main). Une fois : la fiche corrigée
  // ne porte plus le type d'office.
  useEffect(() => {
    if (!db || !profile || syncInitiale) return;
    if (profile.role !== "admin" || !peutEcrire(dbRef.current, profile)) return;
    const mon = new Set(chantiersDeMonEspace(db, profile).map((c) => c.id));
    const aFaire = typesDeChantiersARedresser(db).filter((x) => mon.has(x.id));
    if (!aFaire.length) return;
    const par = new Map(aFaire.map((x) => [x.id, x.type]));
    save({ ...db, clients_installes: db.clients_installes.map((c) => (par.has(c.id) ? { ...c, type_installation: par.get(c.id) } : c)) },
      `Type d'installation remis d'après le devis : ${aFaire.map((x) => `${x.nom} → ${x.type}`).join(", ")}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, syncInitiale, db?.users, db?.clients_installes]);
  // ---- 💰 LES COMMISSIONS DEVENUES DUES (Timo, 03/10/2026 : « 2 due,
  // commercial et technicien, parrain et apporteur externe », « 3 oui » : le
  // message part le jour où l'administrateur PRINCIPAL ouvre l'application).
  // Une fois par jour et par appareil ; chaque message part du numéro BMI
  // (modèle `commission_due`, sans question ni repli) et la commission n'est
  // marquée « annoncée » qu'APRÈS l'accord de WhatsApp — refusé (modèle pas
  // encore approuvé…), on retentera le lendemain. Le réel seulement
  // (lib/commissionsDues.js), quel que soit l'espace regardé.
  useEffect(() => {
    if (!db || !profile || syncInitiale) return;
    if (!estAdminPrincipal(db, profile) || !peutEcrire(dbRef.current, profile)) return;
    const cle = `bmi_avis_commissions:${profile.id}:${today()}`;
    try { if (localStorage.getItem(cle)) return; localStorage.setItem(cle, "1"); } catch { /* navigation privée */ }
    const aEnvoyer = commissionsAAviser(dbRef.current);
    if (!aEnvoyer.length) return;
    (async () => {
      const { envoyerModele, messagesAvecLigneEnvoi } = await import("./whatsapp.js");
      for (const c of aEnvoyer) {
        const r = await envoyerModele({ tel: c.tel, modele: c.envoi.modele, variables: c.envoi.variables, espaceFormation: false, sansRepli: true });
        if (!r.auto) { console.warn("[commission due] pas partie :", c.nom, r.motif || ""); continue; }
        const quand = maintenantISO();
        save((etat) => ({
          ...marquerCommissionAvisee(etat, c.ref, quand),
          messages: messagesAvecLigneEnvoi(etat.messages, { profile, tel: c.tel, nom: c.nom, modele: c.envoi.modele, variables: c.envoi.variables, ref: { commission_ref: c.ref }, envoi: r }),
        }), `Avis de commission due envoyé du numéro BMI à ${c.nom}`);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, syncInitiale]);
  // Comptes de secours : copie minimale des comptes (voir db.js), utilisée
  // par l'écran de connexion quand la table users est vide (purge + hors ligne).
  const [secours, setSecours] = useState([]);
  const [rappelSauvegarde, setRappelSauvegarde] = useState(false);
  const [preRempli, setPreRempli] = useState(null); // { boutique, panier } transmis depuis le Dimensionnement solaire
  const [rdvPreRempli, setRdvPreRempli] = useState(null); // 📅 « Planifier une visite » depuis 🧲 Prospects
  const [devisAReprendre, setDevisAReprendre] = useState(null); // { devis, client } — devis en modification/rejeté que le vendeur reprend
  const [rechercheOuverte, setRechercheOuverte] = useState(false);
  const dbRef = useRef(null);
  const autoSauvFaite = useRef(false);
  // ⚠ « JE REGARDE LE RÉEL » ou « JE REGARDE L'ENTRAÎNEMENT » — demande
  // Timo (26/08/2026). UN SEUL réglage, en haut, qui commande TOUS les
  // écrans : onglets de boutique, listes, chiffres.
  //
  // ⚠ Il ne donne AUCUN droit nouveau. Il ne fait que choisir, dans ce qu'un
  // compte a DÉJÀ le droit de voir, ce qu'il affiche. Un compte placé en
  // formation n'est pas concerné : il y reste, quoi qu'il arrive.
  //
  // ⚠ Il ne survit PAS à un rechargement : on ne doit jamais ouvrir
  // l'application et lire des chiffres d'entraînement en les croyant vrais.
  // C'est la seule exception à la règle « ne rien changer après une
  // actualisation » — et elle va dans le sens de la prudence.
  // ⚠ MÉMORISÉ D'UNE OUVERTURE À L'AUTRE (décision de Timo, 26/08/2026 :
  // « F5 et nouvelle version ne doivent pas ramener en réel, il ne doit pas
  // changer »). J'avais fait le choix inverse par prudence ; il a tranché,
  // et c'est cohérent avec sa règle du 25/08 — l'application ne doit rien
  // changer toute seule après une actualisation.
  //
  // ⚠ PAR COMPTE, jamais par appareil : deux personnes qui se relaient sur
  // le même ordinateur n'héritent pas du réglage l'une de l'autre. C'est ce
  // qui garde bouché le trou trouvé juste avant (v2.101.10).
  //
  // ⚠ CE QUI REMPLACE LA REMISE À ZÉRO : le bouton du menu reste VIOLET tant
  // qu'on regarde l'entraînement, et les écrans de synthèse affichent leur
  // bandeau « 🎓 Chiffres de l'espace FORMATION ». Le réglage est visible en
  // permanence — c'est ce qui empêche de lire des chiffres d'école en les
  // croyant vrais.
  // ⚠ La clé et sa lecture vivent dans lib/calculs.js (lireEspaceRegarde,
  // memoriserEspaceRegarde) : deux écrans l'écrivent maintenant, et deux
  // copies de la même clé, c'est deux occasions de diverger.
  const [regardeFormation, setRegardeFormationEtat] = useState(false);
  // ⚠ Le basculement lui-même vit maintenant dans lib/calculs.js
  // (changerEspaceRegarde) : il est appelé depuis ⚙ Paramètres, et il RECHARGE
  // la page. Deux endroits écrivaient la même clé — deux occasions de
  // diverger, et une divergence ici ferait travailler quelqu'un dans un espace
  // en lui en affichant un autre.
  // ⚠ RÈGLE POSÉE PAR TIMO (26/08/2026) : « à la déconnexion, revenir sur
  // réel... mais à un chargement de nouvelle version ou de la page, on ne
  // doit pas changer d'espace ».
  //
  // C'est la bonne frontière, et elle est plus juste que celle que j'avais
  // choisie : ce qui compte n'est pas le rechargement, c'est la FIN DE LA
  // SESSION. Tant que la même personne travaille, l'application ne décide
  // rien à sa place — F5 ou nouvelle version ne changent rien. Mais quand
  // elle s'en va, le réglage meurt avec sa session : personne ne revient le
  // lendemain dans un espace qu'il a oublié avoir quitté.
  const terminerEspaceRegarde = () => {
    const id = profile?.id;
    if (id) memoriserEspaceRegarde(id, false);
    setRegardeFormation(false);
    setRegardeFormationEtat(false);
  };

  // Applique le réglage mémorisé d'un compte sans le réécrire.
  const restaurerEspaceRegarde = (id) => {
    const v = lireEspaceRegarde(id);
    setRegardeFormation(v);
    setRegardeFormationEtat(v);
  };
  // ⚠ RÉSERVÉ À L'ADMINISTRATEUR PRINCIPAL (Timo, 26/08/2026 : « tout ce
  // qu'on construit actuellement, c'est pour l'admin principal
  // normalement »). Mesure faite avant de le croire sur parole : ce n'était
  // PAS le cas. La condition était « voit les deux espaces » — c'est-à-dire
  // le pouvoir act_voir_tout, ACTIF PAR DÉFAUT sur tout compte
  // administrateur. Un second administrateur pouvait donc basculer sur
  // l'entraînement, le consulter, et y créer des données puisque depuis la
  // veille ce qu'on crée suit l'espace regardé.
  //
  // ⚠ On restreint le BOUTON, pas voitLesDeuxEspaces : cette fonction sert
  // aussi au verrou d'écriture et à d'autres écrans. La toucher aurait
  // changé bien plus que ce qui était demandé. Conséquence : un autre
  // administrateur reste en permanence sur le réel — ce qui est exactement
  // l'intention.
  const peutRegarderLaFormation = db && profile
    && estAdminPrincipal(db, profile) && boutiquesFormation(db).size > 0;

  const [dossierAuto, setDossierAuto] = useState(null);
  const [dernierAuto, setDernierAuto] = useState(null);

  // Au démarrage : on récupère le dossier mémorisé, s'il y en a un
  useEffect(() => {
    if (!dossierDispo()) return;
    (async () => {
      try {
        const h = await lireDossier();
        if (h) setDossierAuto(h);
        const t = await heuresDepuisSauvegardeAuto();
        setDernierAuto(t);
      } catch {}
    })();
  }, []);

  // SAUVEGARDE HORAIRE : réécrit le même fichier toutes les heures, en silence.
  // Contrôle toutes les 5 minutes ; n'écrit que si plus d'une heure s'est écoulée
  // ET que des données ont changé depuis la dernière écriture.
  useEffect(() => {
    // ⚠ Capture Timo (15/09/2026) : « Autoriser ce site à modifier les
    // fichiers ? » à chaque connexion. JAMAIS de demande d'autorisation au
    // démarrage : ecrireDansDossier sans `demander` passe son tour en silence
    // et réessaiera. Seul un CLIC dans ⚙ Paramètres peut ouvrir la fenêtre.
    if (!dossierAuto || !db) return;
    let vivant = true;
    const tenter = async () => {
      if (!vivant) return;
      try {
        const t = await heuresDepuisSauvegardeAuto();
        if (t !== null && t < 1) return;           // moins d'une heure : on ne fait rien
        await ecrireDansDossier(dbRef.current || db, dossierAuto);
        setDernierAuto(0);
      } catch (e) {
        console.warn("Sauvegarde horaire impossible :", e.message);
      }
    };
    tenter();                                       // une fois à l'ouverture
    const minuteur = setInterval(tenter, 5 * 60 * 1000);
    return () => { vivant = false; clearInterval(minuteur); };
  }, [dossierAuto, db]);

  // SAUVEGARDE AUTOMATIQUE : au premier lancement de la journée par un administrateur,
  // la base complète est téléchargée dans un fichier daté, sans rien demander.
  useEffect(() => {
    if (!db || !profile || profile.role !== "admin" || autoSauvFaite.current) return;
    autoSauvFaite.current = true;
    (async () => {
      try {
        const j = await joursDepuisSauvegarde();
        if (j === null || j >= 1) {
          telechargerSauvegarde(db, "_auto");
          await marquerSauvegarde();
          setRappelSauvegarde(false);
        }
      } catch {}
    })();
  }, [db, profile]);

  // ============ RÉPARATION DES COLLISIONS DE NUMÉROS (2.99.44 — Lot C) ============
  // Si deux appareils hors ligne ont émis le même numéro de reçu, la
  // synchronisation fait apparaître le doublon ici. La réparation est
  // DÉTERMINISTE (voir repararNumerosVentes) : tous les appareils calculent
  // la même correction, qui se propage ensuite normalement. L'ancien numéro
  // reste conservé sur la vente (numero_avant_collision) et une ligne de
  // journal est écrite — le reçu papier déjà imprimé reste retrouvable.
  const chargerEtReparer = async () => {
    const donnees = await chargerTout();
    const r = repararNumerosVentes(donnees);
    if (!r) return donnees;
    const final = {
      ...donnees,
      ventes: r.ventes,
      audits: [{
        id: uid(), date: maintenantISO(), user: "Système",
        action: `Collision de numéros de reçu réparée (ventes hors ligne simultanées) : ${r.corrections.map((c) => `${c.ancien} → ${c.nouveau}`).join(", ")}`,
      }, ...(donnees.audits || [])],
    };
    try { await sauvegarderDiff(donnees, final); synchroniser({ urgent: true }); } catch { /* réessaiera au prochain chargement */ }
    return final;
  };

  // ⚠ Numéro de version de l'état, et mémoire des derniers états servis.
  // Un écran qui enregistre renvoie `{ ...db, ... }` : il rapporte donc le
  // numéro de l'état qu'il avait reçu. S'il ne correspond plus à l'état
  // courant, c'est que des données sont arrivées entre-temps — et il faut
  // reporter la seule intention de l'écran au lieu d'écraser tout (voir
  // lib/rebase.js, et le défaut de suppression fantôme qu'il corrige).
  const versionRef = useRef(0);
  const etatsServis = useRef(new Map());

  const setDb = (d) => {
    // LOT D : index précalculés, TOUJOURS reconstruits ici (jamais réutilisés
    // d'un ancien état — un save({...db, ventes}) recopierait sinon un index
    // périmé). Construction O(ventes), payée UNE fois par vrai changement.
    const version = ++versionRef.current;
    const enrichi = { ...d, __index: construireIndexDb(d), __v: version };
    // On ne garde que les derniers états : au-delà, une fenêtre restée
    // ouverte si longtemps ne mérite plus d'être rejouée telle quelle.
    etatsServis.current.set(version, enrichi);
    if (etatsServis.current.size > 12) {
      const trop = etatsServis.current.size - 12;
      for (const cle of [...etatsServis.current.keys()].slice(0, trop)) etatsServis.current.delete(cle);
    }
    setColors(Object.fromEntries((enrichi.boutiques || []).map((b) => [b.nom, b.couleur])));
    dbRef.current = enrichi;
    setDbRaw(enrichi);
  };

  useEffect(() => {
    (async () => {
      await initialiserDonnees(SEED);      // 1er lancement : données de départ
      const donnees = await chargerEtReparer(); // lecture LOCALE (hors ligne OK) + réparation éventuelle des numéros
      setDb(donnees);

      // ⚠ RETIRÉ — ÉTAPE 2 de la fermeture du « trou n° 1 » (19/08/2026).
      // On téléchargeait ici TOUTE la table des comptes sur chaque appareil
      // neuf, avant même toute connexion : c'est ce qui obligeait à la
      // laisser lisible par n'importe qui, y compris sans compte. Les
      // téléphones du personnel partaient ainsi au premier venu, et les mots
      // de passe des comptes clients — qui se RECALCULENT depuis le nom et
      // le téléphone — devenaient reconstituables par un inconnu.
      // Désormais l'écran de connexion demande au serveur LA seule fiche
      // correspondant à l'identifiant saisi, et ne l'obtient que si le mot
      // de passe est le bon (api/chercher-compte.js). Rien ne change pour un
      // appareil déjà utilisé : sa copie locale suffit, hors réseau compris.
      // ⚠ La lecture SANS CONNEXION de la table des boutiques est FERMÉE
      // (05/10/2026, collé par Timo) : sa fiche porte le loyer, le cachet,
      // les numéros mobiles, l'outillage. L'amorçage qui la lisait ici a été
      // retiré : l'écran de connexion prend son apparence du serveur.
      // ⚠ Constaté par Timo (20/08/2026) : sur un appareil NEUF, les fiches
      // boutiques ne sont pas encore là — l'écran de connexion s'affichait
      // donc dans son habillage par défaut jusqu'à la première connexion.
      // Le serveur nous en donne l'apparence, et RIEN d'autre : ni adresses,
      // ni téléphones, ni réglages internes (voir api/apparence.js).
      chargerApparence().then((a) => { if (a) setApparence(a); });

      // Restaure la session après un rafraîchissement de page (site web),
      // à condition que le compte soit toujours actif. ⚠ Plus de limite de
      // temps (Timo, 09/09/2026) : une session ne meurt que par « Se
      // déconnecter ». Si elle était verrouillée, ou si le délai sans geste
      // est dépassé, elle ROUVRE VERROUILLÉE — jamais déverrouillée seule.
      try {
        const brut = localStorage.getItem("bmi_session");
        if (brut) {
          const { id, ts, verrouille: etaitVerrouillee } = JSON.parse(brut);
          let u = donnees.users.find((x) => x.id === id);
          // Table users vide (actualisation pendant la fenêtre purge → sync) :
          // on restaure depuis les comptes de secours, comme l'écran de
          // connexion. Si la table est remplie et que l'identifiant n'y est
          // pas, le compte n'existe vraiment plus : pas de repêchage.
          if (!u && donnees.users.length === 0) {
            u = (await lireComptesSecours()).find((x) => x.id === id);
          }
          // ⚠ Timo (09/09/2026) : 30 min sans geste = déconnexion, même
          // verrouillée. Une session plus vieille que ça ne se restaure pas.
          if (u && u.actif !== false && !accesFerme(u, maintenantMs()) && !doitDeconnecter(ts, Date.now())) {
            // ⚠ 07/10/2026 : la session sécurisée gardée par l'appareil doit
            // être la SIENNE. Celle d'un autre compte se ferme avant la
            // première lecture ; le verrou demandera son mot de passe.
            // Ce que cette session étrangère a fait effacer revient en entier :
            // tout se relit dès que son mot de passe a rouvert la sienne.
            if (await fermerSessionEtrangere(u.id)) { try { await forcerResynchronisation(); } catch {} }
            setProfile(u);
            if (etaitVerrouillee || doitVerrouiller(ts, Date.now(), UA)) verrouiller();
            // Notifications : l'appareil reste rattaché à la personne (un
            // abonnement peut changer), et la file d'envois repart.
            enregistrerAppareil(u).then(() => viderFilePush()).catch(() => {});
            // ⚠ C'est ICI que se joue la demande : après un F5 ou une
            // nouvelle version, on remet le compte dans l'espace qu'il
            // regardait, au lieu de le ramener au réel.
            restaurerEspaceRegarde(u.id);
            setTab(tabDeDepart(u.role, u.id, interfaceDe(u)));
          } else {
            localStorage.removeItem("bmi_session");
          }
        }
      } catch {}

      // Fichier de secours des comptes : instantané au démarrage, puis
      // rafraîchi après chaque synchronisation réussie (etat.rafraichir).
      majComptesSecours().then(() => lireComptesSecours().then(setSecours)).catch(() => {});
      demarrerSync(async (etat) => {       // sync Supabase en arrière-plan
        setSync(etat);
        if (etat.rafraichir) {
          setDb(await chargerEtReparer());
          majComptesSecours().then(() => lireComptesSecours().then(setSecours)).catch(() => {});
        }
      });
      try {
        const j = await joursDepuisSauvegarde();
        setRappelSauvegarde(j === null || j > 7);
      } catch {}
      // Après la 1re synchro, on amorce le seed SEULEMENT si la base est encore
      // vide (vrai premier lancement). Ainsi, un nettoyage du navigateur suivi
      // d'une synchro ne réinstalle jamais de fausses boutiques par-dessus le serveur.
      const amorcageApresSync = async () => {
        try { await amorcerSiVide(); setDb(await chargerEtReparer()); } catch {}
      };

      // À CHAQUE OUVERTURE : synchronisation d'ouverture sûre.
      // Elle ENVOIE d'abord tout ce qui a été fait hors ligne, PUIS relit le
      // serveur. Les ventes du matin faites sans réseau partent donc en premier
      // et ne peuvent pas être écrasées. C'est la version prudente d'un
      // « tout retélécharger » — sans le danger de perdre des données locales.
      try {
        await synchroniserOuverture();
        await amorcageApresSync();
      } catch {}

      // Le rattrapage complet historique (données d'avant Supabase) reste fait
      // UNE seule fois par machine, après la synchro d'ouverture.
      try {
        const dejaFait = await autoResyncDejaFaite();
        if (!dejaFait) {
          await forcerResynchronisation();
          await synchroniser();
          await marquerAutoResyncFaite();
        }
      } catch {}
    })();
    return () => arreterSync();
  }, []);

  // ---- LE VERROU D'INACTIVITÉ (Timo, 09/09/2026) ----
  // Sans geste pendant le délai (lib/verrou.js : 20 min, PC comme téléphone),
  // l'écran se verrouille : flouté, mot de passe du compte demandé. La
  // session enregistrée localement est rafraîchie à chaque geste (pour
  // survivre à une actualisation) et note l'état verrouillé.
  const [verrouille, setVerrouille] = useState(false);
  // ⬅ Verrouillée, la touche retour ne ferme rien derrière la fenêtre du mot
  // de passe ; la recherche générale se ferme par retour (Timo, 13/10/2026).
  useEffect(() => { poserBlocageRetour(() => verrouille); }, [verrouille]);
  useRetour(rechercheOuverte, () => setRechercheOuverte(false));
  // 📌 La colonne d'icônes ouverte sur téléphone (bouton ☰, 08/11/2026) : la
  // touche retour la replie.
  const [colonneOuverte, setColonneOuverte] = useState(false);
  // 📱 La colonne du téléphone sort SOUS le bandeau d'en-tête (09/11/2026,
  // photo Timo : « elle ne devrait pas monter sur le logo… sortir en bas du
  // bandeau ») : le bas de l'en-tête est mesuré au moment de l'ouvrir.
  const refEnTete = useRef(null);
  const [hautColonne, setHautColonne] = useState(0);
  const ouvrirColonne = () => {
    const bas = refEnTete.current?.getBoundingClientRect().bottom || 0;
    setHautColonne(Math.max(0, Math.round(bas)));
    setColonneOuverte(true);
  };
  useRetour(colonneOuverte, () => setColonneOuverte(false));
  // 📌 LE BANDEAU D'EN-TÊTE RESTE EN HAUT AU DÉFILEMENT (Timo, 10/11/2026 :
  // « en affichage page d'icône ou colonne d'icône, fixer le bandeau d'en
  // haut… qu'il ne disparaisse pas au défilement »). Sa hauteur est MESURÉE
  // (elle change avec la largeur de l'écran) : le nom de l'écran et la
  // colonne d'icônes se collent juste dessous, jamais derrière lui.
  const [hautEnTete, setHautEnTete] = useState(0);
  useEffect(() => {
    const el = refEnTete.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const mesurer = () => setHautEnTete(Math.round(el.getBoundingClientRect().height));
    mesurer();
    const ro = new ResizeObserver(mesurer);
    ro.observe(el);
    return () => ro.disconnect();
  });
  const [erreursVerrou, setErreursVerrou] = useState(0);
  // Pourquoi c'est verrouillé : "inactivite" (ou clic sur Verrouiller), ou
  // "session" — la session sécurisée est tombée, le mot de passe la rouvre.
  const [motifVerrou, setMotifVerrou] = useState("inactivite");
  const ecrireSession = (champs) => {
    try {
      const brut = localStorage.getItem("bmi_session");
      if (brut) localStorage.setItem("bmi_session", JSON.stringify({ ...JSON.parse(brut), ...champs }));
    } catch {}
  };
  const verrouiller = (motif = "inactivite") => { setMotifVerrou(motif); setVerrouille(true); setErreursVerrou(0); ecrireSession({ verrouille: true }); };
  // ⚠ Décision Timo (09/09/2026) : session tombée = MÊME fenêtre que le
  // verrou d'inactivité ; le mot de passe la déverrouille ET la rouvre.
  // Mais JAMAIS par surprise (« comment faire pour que l'utilisateur ne
  // soit pas surpris brusquement ? ») : pas de verrou immédiat. Une bande
  // discrète en haut le dit, « Rétablir » ouvre la fenêtre ; sinon le verrou
  // d'inactivité viendra de lui-même, et le mot de passe rouvrira la
  // session à ce moment-là (deverrouiller regarde etatAuth.sessionPerdue).
  const sessionAretablir = !!profile && sync.sessionPerdue === true && !verrouille;
  // 🕓 L'HEURE DU SERVEUR (14/10/2026, ventes de SEVERIN et ERIC : « l'application
  // doit utiliser l'heure du serveur ») : l'écart de l'horloge de l'appareil est
  // mesuré (src/horloge.js) et retiré de toute date et heure écrite
  // (lib/horloge.js). ~~Une bande au-delà de 5 min~~ — RETOURNÉ le jour même
  // (« cette bande devient éternelle… plus de bande ») : « 🕓 Heure serveur »
  // dans la barre du haut (HeureServeur).
  useEffect(() => { surveillerHorloge(); }, []);
  const derniereActiviteRef = useRef(Date.now());
  // ⚠ Timo (11/09/2026) : « cette page survit toujours, et dès que je rentre
  // le mot de passe, la page d'accueil revient ». La fermeture des 30 min
  // commençait par ATTENDRE la synchronisation : pendant ce temps la fenêtre
  // restait, un mot de passe correct rouvrait la session… puis la
  // déconnexion aboutissait et jetait l'utilisateur dehors. Ce drapeau dit
  // qu'une fermeture est engagée : plus rien ne la rouvre.
  const fermetureRef = useRef(false);
  useEffect(() => {
    if (!profile || verrouille) return;
    derniereActiviteRef.current = Date.now();
    const activite = () => { derniereActiviteRef.current = Date.now(); ecrireSession({ ts: derniereActiviteRef.current }); };
    const evts = ["mousemove", "keydown", "click", "touchstart"];
    evts.forEach((e) => window.addEventListener(e, activite));
    const minuterie = setInterval(() => {
      if (doitVerrouiller(derniereActiviteRef.current, Date.now(), UA)) verrouiller();
    }, 10000);
    return () => { evts.forEach((e) => window.removeEventListener(e, activite)); clearInterval(minuterie); };
  }, [profile, verrouille]);
  // ⚠ Timo (09/09/2026) : « ne pas laisser indéfiniment la session
  // verrouillée » — 30 minutes sans geste, verrou compris, et la session se
  // ferme (déconnexion silencieuse : les saisies restent sur l'appareil).
  useEffect(() => {
    if (!profile || !verrouille) return;
    const minuterie = setInterval(() => {
      if (doitDeconnecter(derniereActiviteRef.current, Date.now()) && !fermetureRef.current) {
        fermetureRef.current = true;
        // La session est finie : on le montre AVANT d'attendre le réseau.
        // L'envoi des opérations en attente se termine en arrière-plan ;
        // rien n'est perdu, elles repartent à la prochaine connexion.
        setVerrouille(false); setMotifVerrou("inactivite"); setProfile(null);
        deconnexion(true).finally(() => { fermetureRef.current = false; });
      }
    }, 30000);
    return () => clearInterval(minuterie);
  }, [profile, verrouille]);

  // Le mot de passe est vérifié contre la fiche ACTUELLE du compte (si
  // l'administrateur l'a changé entre-temps, c'est le nouveau qui ouvre),
  // sur l'appareil : sans internet aussi.
  // 👆 OUVRIR AVEC L'EMPREINTE — le verrou d'INACTIVITÉ seulement.
  // ⚠ Les deux autres motifs gardent le mot de passe, et ce n'est pas un
  // oubli : à 30 min la session est finie (le mot de passe non plus ne la
  // ressuscite pas), et une session sécurisée tombée a besoin du VRAI mot
  // de passe pour être rouverte auprès du serveur (synchroniserAuth).
  const deverrouillerParEmpreinte = async () => {
    if (fermetureRef.current || doitDeconnecter(derniereActiviteRef.current, Date.now())) {
      fermetureRef.current = true;
      setVerrouille(false); setMotifVerrou("inactivite"); setProfile(null);
      deconnexion(true).finally(() => { fermetureRef.current = false; });
      uAlert("⏳ Session expirée : 30 minutes sans activité.\n\nReconnectez-vous pour continuer. Rien n'est perdu.");
      return { ok: false, expiree: true };
    }
    if (!empreinteOuvreCeVerrou(motifVerrou, etatAuth.sessionPerdue)) return { ok: false };
    const compte = (dbRef.current?.users || []).find((x) => x.id === profile?.id) || profile;
    const e = empreinteDeLAppareil(compte, idAppareil());
    if (!e) return { ok: false };
    const r = await verifierEmpreinte(e.cle);
    if (!r.ok) return { ok: false, erreur: r.erreur };
    // ⚠ Un doigt mouillé n'est PAS un mot de passe faux : on ne touche pas
    // au compteur des 5 erreurs, qui ferme la session.
    derniereActiviteRef.current = Date.now();
    setVerrouille(false); setErreursVerrou(0); setMotifVerrou("inactivite");
    ecrireSession({ verrouille: false, ts: derniereActiviteRef.current });
    return { ok: true };
  };

  // Poser ou retirer la clé de CET appareil sur la fiche de la personne.
  // La fiche accepte déjà un champ personnel (comme l'ordre de ses onglets
  // et ses brouillons de devis) : rien à coller dans Supabase.
  // ⚠ La clé arrive DÉJÀ FABRIQUÉE (la fenêtre de verrou a touché le capteur
  // dans le clic — voir src/empreinte.js : un `await` avant l'appel fait
  // perdre le droit, c'est ce qui a fait échouer la première version).
  // Ici on ne fait que RANGER, une fois le mot de passe vérifié.
  const activerEmpreinteIci = async (cle) => {
    const compte = (dbRef.current?.users || []).find((x) => x.id === profile?.id) || profile;
    const appareil = idAppareil();
    if (!appareil || !cle) return false;
    const majs = poserEmpreinte(compte, { appareil, cle, nom: nomDeCetAppareil(), le: today() });
    await save({ ...dbRef.current, users: (dbRef.current.users || []).map((x) => (x.id === compte.id ? majs : x)) },
      `Empreinte activée sur un appareil (${nomDeCetAppareil()})`);
    return true;
  };

  const retirerEmpreinteIci = async () => {
    const compte = (dbRef.current?.users || []).find((x) => x.id === profile?.id) || profile;
    const majs = retirerEmpreinte(compte, idAppareil());
    await save({ ...dbRef.current, users: (dbRef.current.users || []).map((x) => (x.id === compte.id ? majs : x)) },
      `Empreinte retirée d'un appareil (${nomDeCetAppareil()})`);
    return true;
  };

  const deverrouiller = async (saisie, options = {}) => {
    // ⚠ Les 30 minutes sont passées (ou la fermeture est déjà engagée) : le
    // mot de passe ne rouvre RIEN. On ferme et on dit pourquoi, au lieu de
    // laisser croire que la session reprend.
    if (fermetureRef.current || doitDeconnecter(derniereActiviteRef.current, Date.now())) {
      fermetureRef.current = true;
      setVerrouille(false); setMotifVerrou("inactivite"); setProfile(null);
      deconnexion(true).finally(() => { fermetureRef.current = false; });
      uAlert("⏳ Session expirée : 30 minutes sans activité.\n\nReconnectez-vous pour continuer. Rien n'est perdu.");
      return { ok: false, expiree: true };
    }
    const compte = (dbRef.current?.users || []).find((x) => x.id === profile?.id) || profile;
    const { ok } = await verifierMotDePasse(compte, saisie);
    if (ok) {
      // Session tombée : le même mot de passe la rouvre auprès du serveur.
      // Sans réseau, on déverrouille quand même — les identifiants sont
      // maintenant en mémoire, la synchronisation réessaiera toute seule.
      if (motifVerrou === "session" || etatAuth.sessionPerdue) {
        try { await synchroniserAuth(compte.id, saisie); } catch { /* réessayé par la synchronisation */ }
        synchroniser({ urgent: true });
      }
      // Le compteur des 30 min repart de zéro : sans cela, la minuterie
      // pouvait refermer la session juste après le déverrouillage.
      // 👆 Le mot de passe vient de prouver que c'est bien elle : c'est le
      // bon moment pour poser l'empreinte, sans lui poser une question de
      // plus ailleurs (le vendeur n'a même pas l'onglet ⚙ Paramètres).
      if (options.cleEmpreinte) { try { await activerEmpreinteIci(options.cleEmpreinte); } catch { /* le mot de passe a marché : on ouvre quand même */ } }
      derniereActiviteRef.current = Date.now();
      setVerrouille(false); setErreursVerrou(0); setMotifVerrou("inactivite");
      ecrireSession({ verrouille: false, ts: derniereActiviteRef.current });
      return { ok: true };
    }
    const r = apresErreur(erreursVerrou);
    setErreursVerrou(r.erreurs);
    if (r.fermer) { await deconnexion(true); setVerrouille(false); }
    return { ok: false, restantes: r.restantes, fermer: r.fermer };
  };

  // Toute modification est écrite d'abord en local (instantané, même sans
  // réseau), puis mise en file pour Supabase.
  // Toute action sensible est tracée dans le journal d'audit (onglet Historique)
  const save = async (next, action, options = {}) => {
    // Un écran qui a DÉJÀ enregistré (la création d'un compte) et veut
    // ajouter une ligne juste après (les accès partis du numéro BMI,
    // 23/09/2026) passe une FONCTION de l'état courant : repartir de son
    // `db` d'avant prendrait la création pour une suppression.
    if (typeof next === "function") next = next(dbRef.current);
    // ---- VERROU LECTURE SEULE À LA SOURCE ----
    // TOUTE écriture de l'application passe par ici : un compte privé du
    // pouvoir « act_ecriture » ne peut rien persister, quel que soit l'écran
    // ou le bouton — y compris ceux qui n'appellent pas bloquerSiLecture.
    // Les actions volontaires (avec libellé de journal) déclenchent l'alerte ;
    // les écritures techniques sans libellé (marquages « vu / lu ») sont
    // simplement ignorées, sans alerte.
    // SEULE exception : le POINTAGE DES DÉCAISSEMENTS par le comptable
    // (options.pointageComptable, posé uniquement par le panneau « Chez le
    // comptable ») — il marque « remis / pas encore remis » les sorties de SA
    // caisse, sans autre pouvoir d'écriture.
    // …et, depuis le 10/09/2026, le REJET d'un versement « Chez le comptable »
    // (options.rejetVersement, posé par le même panneau) — le serveur
    // (securite-12) revérifie que c'est bien un versement chez lui, en attente.
    const pointageAutorise = (options.pointageComptable === true || options.rejetVersement === true) && profile?.role === "comptable";
    if (profile && !peutEcrire(dbRef.current, profile) && !pointageAutorise) {
      if (action) uAlert("🔒 Votre compte est en lecture seule : vous pouvez consulter et exporter, mais pas modifier ni supprimer.");
      return;
    }
    // ⚠ L'écran a-t-il travaillé sur un état périmé ? (fenêtre de
    // confirmation restée ouverte pendant qu'une synchronisation apportait
    // des données). Si oui, on ne retient QUE ce qu'il a voulu changer et on
    // le reporte sur l'état courant — sinon une vente arrivée entre-temps,
    // absente de l'état qu'il renvoie, serait prise pour une suppression
    // voulue et effacée partout, serveur compris.
    if (next && next.__v != null && dbRef.current && next.__v !== dbRef.current.__v) {
      const base = etatsServis.current.get(next.__v);
      if (base) {
        // Les clés de corbeille se reportent comme des tables : sinon une fiche
        // mise à la corbeille sur un état périmé serait perdue au report.
        next = rebaser(base, next, dbRef.current, [...TABLES, ...CLES_CORBEILLE]);
      } else {
        // État trop ancien pour être retrouvé : on refuse plutôt que de
        // risquer d'effacer ce qu'on ne sait plus comparer.
        uAlert("⏳ Cette fenêtre est restée ouverte trop longtemps pendant que d'autres données arrivaient.\n\nRien n'a été enregistré, pour ne rien effacer par erreur. Refaites l'opération : l'écran est à jour.");
        return;
      }
    }
    const prev = dbRef.current;
    // 🗂 L'ASSISTANT(E) DE DIRECTION (01/11/2026, « D a ») : elle / il regarde
    // tout et n'écrit QUE ses tâches, rendez-vous, messages, le journal et la
    // confirmation de SON salaire (lib/assistantDirection.js). Toute autre
    // table changée = lecture seule, quel que soit l'écran. Le serveur refuse
    // la même chose (securite-48).
    if (estAssistantDirection(profile) && next && typeof next === "object"
        && tablesInterditesAssistant(prev, next, [...TABLES, ...CLES_CORBEILLE]).length) {
      if (action) uAlert(MESSAGE_LECTURE_ASSISTANT);
      return;
    }
    // ---- VERROU DE CLOISONNEMENT FORMATION / RÉEL, À LA SOURCE ----
    // Deuxième verrou du même genre que celui juste au-dessus, et pour la
    // même raison : TOUTE écriture de l'application passe par ici, donc un
    // écran qui aurait oublié de filtrer ses boutiques (ou un circuit
    // indirect : demande de transfert, bon de ravitaillement, paiement de
    // prime) ne peut pas pour autant écrire dans l'autre espace. Le save
    // est refusé EN ENTIER — jamais à moitié : un paiement écrit toujours
    // sa dépense ET la fiche liée dans le même appel, les deux tombent
    // donc ensemble. `options.horsCloisonnement` est réservé aux actions
    // de l'admin principal qui doivent traverser volontairement les deux
    // espaces (réinitialisation de la formation).
    if (profile && !options.horsCloisonnement) {
      const infraction = verifierEcritureEspace(prev, next, profile);
      if (infraction) {
        uAlert(messageEcritureRefusee(infraction, estCompteFormation(prev, profile)));
        return;
      }
    }
    // ✍️ securite-47 (01/11/2026) : chaque message qui NAÎT ici porte le
    // compte qui l'a écrit — la base ne laisse relire un message interne
    // qu'à ses lecteurs, et à celui qui l'a écrit (lib/ecritPar.js).
    next = signerNouveauxMessages(prev, next, profile?.id);
    const final = action
      // ⚠ Le journal portait les actions des DEUX espaces mélangées : les
      // gestes d'entraînement apparaissaient dans l'historique réel, avec de
      // vrais montants dans leur libellé (point 13 de l'audit du 20/08/2026).
      // Il porte désormais sa marque, comme les prospects, et le serveur le
      // cloisonne (supabase/securite-1-audits-et-tombstones.sql).
      // ⚠ user_id (31/08/2026, compte ESSO) : le serveur interdit le journal
      // aux comptes clients (role_client_pas_de_journal) — mais chaque geste
      // d'un client ÉCRIT sa ligne de journal, et ce refus bloquait tout son
      // lot d'écritures (validation de devis comprise). La règle serveur
      // laisse désormais passer les lignes dont l'auteur est le compte
      // lui-même : il faut donc signer chaque ligne de son identifiant.
      ? { ...next, audits: [{ id: uid(), date: maintenantISO(), user: profile?.nom || "Système", user_id: profile?.id || null, action, ...marqueEspace(next, profile) }, ...(next.audits || [])] }
      : next;
    setDb(final);
    // Notifications : LE seul endroit qui décide d'un envoi — comparaison de
    // l'état avant / après (messages nouveaux, et la liste « pour
    // information »). Ne fait jamais échouer un enregistrement.
    try { envoyerPush(envoisDepuisSave(prev, final, profile)); } catch {}
    setSaveStatus("saving");
    try {
      // ⚠ Qui écrit ? C'est ce qui décide des fiches de PAIE que cet appareil
      // a le droit de détacher et d'envoyer : la sienne toujours, celles des
      // autres seulement pour un administrateur. Sans cette précaution, un
      // appareil de vendeur — qui ne reçoit pas les fiches de paie des autres
      // — en fabriquerait des vides et les enverrait au serveur, qui les
      // refuserait : opération bloquée dans la file (voir lib/paie.js).
      await sauvegarderDiff(prev, final, { id: profile?.id, admin: profile?.role === "admin" });
      setSaveStatus("saved");
      // ⚠ « urgent » : si un cycle tourne déjà, cette demande est MÉMORISÉE et
      // repart dès sa fin, au lieu d'être abandonnée. C'est ce qui faisait
      // patienter une vente jusqu'à vingt secondes (signalé par Timo).
      synchroniser({ urgent: true }); // tentative immédiate si on est en ligne
    } catch {
      setSaveStatus("error");
    }
  };

  const [syncEnCours, setSyncEnCours] = useState(false);
  const load = async () => {
    if (syncEnCours) return;          // évite les clics multiples
    setSyncEnCours(true);
    try {
      await synchroniser();
      setDb(await chargerEtReparer());
    } finally {
      setSyncEnCours(false);          // s'arrête TOUJOURS, même en cas d'erreur
    }
  };

  // ---- L'ESPACE FORMATION EST VIOLET (demande Timo, 29/08/2026) ----
  // « Un coup d'œil suffit alors à savoir où l'on est. » On pose une marque
  // sur la page ; tout le reste se joue dans src/index.css, qui redonne une
  // valeur violette aux variables de couleur de Tailwind. Aucune classe des
  // 29 écrans n'est touchée — donc aucun risque d'en casser un, et toute
  // nuance de bleu ajoutée plus tard suivra d'elle-même.
  //
  // La marque suit l'espace REGARDÉ : elle bouge avec le sélecteur « Je
  // regarde » pour l'administrateur principal, et reste posée en permanence
  // pour un compte d'entraînement, qui ne verra jamais l'application en bleu.
  // Retirée à la déconnexion : l'écran de connexion reste bleu.
  //
  // ⚠ Ce crochet est placé ICI, avant les points de sortie, pour la même
  // raison que celui décrit juste en dessous.
  // ⚠ LA CORBEILLE SE VIDE TOUTE SEULE APRÈS 30 JOURS — sur l'appareil de
  // l'administrateur principal seulement (le serveur réserve la suppression
  // définitive d'un chantier à l'administrateur ou au commercial rattaché ;
  // c'est lui qui a la corbeille sous les yeux). Placé AVANT tout point de
  // sortie du composant, comme les autres crochets.
  useEffect(() => {
    if (!db || !profile || adminPrincipal(db)?.id !== profile.id) return;
    const perimes = aPurger(db);
    if (!perimes.length) return;
    save(purgerCorbeille(db), `🗑 Corbeille vidée automatiquement : ${perimes.length} fiche(s) de plus de 30 jours (${perimes.map((x) => `${x.libelle} ${nomDeLaFiche(x.table, x.fiche)}`).join(", ")})`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db?.__v, profile?.id]);

  useEffect(() => {
    const racine = document.documentElement;
    const enFormation = !!(db && profile && espaceDuCompte(db, profile));
    if (enFormation) racine.dataset.espace = "formation";
    else delete racine.dataset.espace;
    return () => { delete racine.dataset.espace; };
  }, [db, profile, regardeFormation]);

  // 🌗 LE MODE CLAIR / SOMBRE de la personne (12/11/2026, lib/modeSombre.js).
  // « Automatique » suit le réglage de l'appareil, et le suit s'il change.
  // « D » : sur la page d'icônes, rien ne bascule (elle garde son fond).
  const [appareilSombre, setAppareilSombre] = useState(() => {
    try { return !!window.matchMedia?.("(prefers-color-scheme: dark)").matches; } catch { return false; }
  });
  useEffect(() => {
    let mq;
    try { mq = window.matchMedia?.("(prefers-color-scheme: dark)"); } catch { mq = null; }
    if (!mq) return undefined;
    const suivre = (e) => setAppareilSombre(!!e.matches);
    mq.addEventListener?.("change", suivre);
    return () => mq.removeEventListener?.("change", suivre);
  }, []);
  const ficheTheme = db && profile ? (db.users || []).find((u) => u.id === profile.id) || profile : null;
  const themeAffiche = ficheTheme ? themeApplique(themeDe(ficheTheme), appareilSombre) : THEME_CLAIR;
  const surLaPageIcones = !!ficheTheme && tab === ACCUEIL && interfaceDe(ficheTheme) === INTERFACE_ICONES;
  useEffect(() => {
    const racine = document.documentElement;
    if (themeAffiche === THEME_SOMBRE && !surLaPageIcones) racine.dataset.theme = THEME_SOMBRE;
    else delete racine.dataset.theme;
    return () => { delete racine.dataset.theme; };
  }, [themeAffiche, surLaPageIcones]);

  // ✨ L'animation des écrans, au choix de la personne (src/index.css).
  const animationsOn = ficheTheme ? animationActive(ficheTheme) : true;
  useEffect(() => {
    const racine = document.documentElement;
    if (!animationsOn) racine.dataset.animations = "non";
    else delete racine.dataset.animations;
    return () => { delete racine.dataset.animations; };
  }, [animationsOn]);

  // ⚠ PLACÉ AVANT TOUT POINT DE SORTIE de ce composant — il y en a DEUX :
  // l'écran de chargement juste en dessous (« if (!db) »), puis l'écran de
  // connexion plus bas. Un `useEffect` déclaré après l'un ou l'autre n'existe
  // pas au premier affichage puis apparaît ensuite : React refuse ce
  // changement du nombre de crochets et cesse d'afficher l'application.
  // Écran blanc, signalé par Timo en 2.100.76 — puis de nouveau en 2.100.77,
  // parce que je n'avais remonté ce bloc qu'au-dessus du SECOND point de
  // sortie, sans voir le premier.
  // ⚠ UN COMPTE BLOQUÉ PERD LA MAIN IMMÉDIATEMENT (point 12 de l'audit du
  // 20/08/2026). L'application ne vérifiait `actif` qu'à la connexion et à la
  // reprise de session : un employé bloqué — ou licencié — continuait donc de
  // travailler normalement jusqu'à l'expiration de son jeton.
  //
  // On surveille désormais SA fiche en continu. Dès que la synchronisation
  // rapporte le blocage (ou la désactivation faite depuis un autre appareil),
  // la session se ferme, avec un message qui explique.
  //
  // Ce que cela ne fait PAS, et il faut le savoir : le jeton de session reste
  // valable côté serveur jusqu'à son expiration. Quelqu'un qui contournerait
  // l'application pourrait donc encore écrire pendant ce laps de temps. La
  // fermeture complète demanderait au serveur de révoquer la session — c'est
  // le prolongement naturel de cette correction.
  useEffect(() => {
    if (!profile || !db?.users) return;
    const moi = db.users.find((u) => u.id === profile.id);
    const fermer = (message) => {
      setProfile(null);
      // Fin de session : le réglage meurt avec elle (voir
      // terminerEspaceRegarde).
      terminerEspaceRegarde();
      try { localStorage.removeItem("bmi_session"); } catch {}
      uAlert(message);
    };

    // ⚠ COMPTE SUPPRIMÉ PENDANT QU'IL TRAVAILLE (demande Timo, 20/08/2026 :
    // « les anciens comptes supprimés arrivent toujours à se connecter »).
    // Sa fiche a disparu de la table : la synchronisation vient de rapporter
    // la suppression faite ailleurs.
    //
    // ⚠ On exige que la table soit PEUPLÉE (plus d'un compte). Une fiche
    // absente d'une table quasi vide ne prouve rien : ce serait une
    // synchronisation encore en cours, ou un appareil neuf qui ne connaît
    // que celui qui vient de se connecter. Déconnecter sur ce seul indice
    // mettrait des gens dehors sans raison.
    if (!moi) {
      if ((db.users || []).length > 1) {
        fermer("🔒 Votre compte a été supprimé par l'administrateur.\n\nVous êtes déconnecté. Rapprochez-vous de la direction si vous pensez qu'il s'agit d'une erreur.");
      }
      return;
    }
    if (moi.actif === false) {
      fermer("🔒 Votre compte vient d'être désactivé par l'administrateur.\n\nVous êtes déconnecté. Rapprochez-vous de la direction si vous pensez qu'il s'agit d'une erreur.");
      return;
    }
    // 📄 L'ACCÈS FERMÉ 24 H APRÈS LA MISE À DISPOSITION DE L'ATTESTATION
    // (14/10/2026, lib/attestationSortie.js) : à l'heure du SERVEUR, à la
    // minute près — on revérifie chaque minute, pas seulement quand la fiche change.
    if (accesFerme(moi, maintenantMs())) { fermer(`🔒 ${messageAccesFerme(moi)}`); return; }
    if (enPeriodeDeSortie(moi, maintenantMs())) {
      const t = setInterval(() => { if (accesFerme(moi, maintenantMs())) { clearInterval(t); fermer(`🔒 ${messageAccesFerme(moi)}`); } }, 60000);
      return () => clearInterval(t);
    }
  }, [db?.users, profile]);

  // 🚫 PERSONNE N'ÉCRIT DE SON PROPRE NUMÉRO, SAUF L'ADMINISTRATEUR
  // (07/11/2026, « a + b, lance… dans toute l'application ») : le chemin
  // commun des envois (src/whatsapp.js) connaît le compte connecté et son
  // `save` ; un message gardé faute de réseau (« b ») repart tout seul du
  // numéro BMI — à l'ouverture, au retour du réseau, et chaque minute.
  poserContexteEnvoi({ profile, save, prevenir: uAlert, choisir: uChoix });
  useEffect(() => {
    if (!profile?.id) return undefined;
    const relancer = () => { relancerEnvoisGardes().catch((e) => console.error("[whatsapp] messages gardés :", e)); };
    relancer();
    const t = setInterval(relancer, 60000);
    window.addEventListener("online", relancer);
    return () => { clearInterval(t); window.removeEventListener("online", relancer); };
  }, [profile?.id]);

  if (!db) return <div className="min-h-screen flex items-center justify-center bg-slate-100"><LoadingSpinner /></div>;
  if (!profile) {
    // Table users vide (purge + hors ligne) : l'écran de connexion s'appuie
    // sur les comptes de secours. Dans ce mode, pas de sauvegarde (la
    // migration de mot de passe écrirait des fiches minimales par-dessus
    // les fiches complètes du serveur) — elle se fera à la prochaine
    // connexion avec la vraie table.
    const dbLogin = db.users.length > 0 ? db : { ...db, users: secours };
    const saveLogin = db.users.length > 0 ? save : null;
    return <><DialogHost /><InfobulleHost /><Login db={dbLogin} apparence={apparence} save={saveLogin} onLogin={(u) => {
    setProfile(u);
    // ⚠ Une connexion démarre TOUJOURS sur le réel, puisque la déconnexion
    // précédente a remis le réglage à zéro. On relit quand même la valeur
    // mémorisée plutôt que de forcer « false » : c'est elle qui fait
    // autorité, et on évite deux vérités contradictoires dans le même code.
    restaurerEspaceRegarde(u.id);
    try { localStorage.setItem("bmi_session", JSON.stringify({ id: u.id, ts: Date.now() })); } catch {}
    // Notifications : cet appareil est désormais celui de `u` (la session
    // sécurisée vient d'être établie par l'écran de connexion).
    enregistrerAppareil(u).then(() => viderFilePush()).catch(() => {});
    (async () => {
      // MIROIR : à chaque connexion avec réseau, retéléchargement complet du
      // serveur (curseurs à 1970) PUIS réconciliation — toute ligne locale
      // inconnue du serveur est supprimée. Après cela, le local est une copie
      // exacte du serveur. Hors ligne : on travaille sur les données de la
      // dernière synchronisation (vente et dimensionnement restent possibles),
      // et rien n'est supprimé. S'il reste des opérations à envoyer, elles
      // partent d'abord ; le miroir attendra qu'elles soient toutes parties.
      setSyncInitiale(true);
      // ⚡ 08/11/2026 (Timo, « a+b+c lance ») : on ne repart de zéro que si le
      // compte (ou ce qui décide de ce que le serveur lui montre) a changé
      // depuis la dernière connexion réussie sur CET appareil — sinon,
      // seulement ce qui a changé. lib/versionDistante.js.
      try {
        if ((await compterEnAttente()) === 0 && faitRepartirDeZero(await compteSynchroNote(), u)) {
          await oublierCompteSynchro();
          await forcerResynchronisation();
        }
      } catch {}
      try { await synchroniserOuverture(); } catch {}
      // ⚠ 07/10/2026 : le miroir n'efface RIEN si la session n'est pas celle
      // de la personne qui vient d'entrer — avec les droits d'un autre, il
      // effaçait tout ce que cet autre ne voit pas.
      let miroir = null;
      try { if (await sessionDuCompteConnecte()) miroir = await reconcilierMiroir(); } catch {}
      // La note n'est posée qu'après un miroir RÉUSSI (file vide, tout lu).
      try { if (miroir && miroir.fait) await noterCompteSynchro(u); } catch {}
      setDb(await chargerEtReparer());
      majComptesSecours().then(() => lireComptesSecours().then(setSecours)).catch(() => {});
      setSyncInitiale(false);
    })();
    // 🔲 06/11/2026 : à la connexion, la page d'icônes (Timo, « A2, B1, C1 »)
    // — si c'est l'affichage de la personne ; en barre d'onglets, l'écran
    // d'habitude de son rôle (🧭 « 1b »).
    setTab(interfaceDe(db.users.find((x) => x.id === u.id) || u) === INTERFACE_ICONES ? ACCUEIL : ongletParDefaut(u.role));
  }} /></>;
  }

  // 🪪 Le nom sur les documents imprimés (Timo, 17/10/2026, « A a ») : le nom
  // complet (🆔 Identité) quand il est renseigné, sinon l'identifiant. Les
  // fiches où chercher = les personnes de l'espace regardé (le mur), plus le
  // compte connecté. Aucun hook ici (rien après un return anticipé).
  poserPersonnesDesDocuments([...utilisateursDeLEspace(db, profile), profile]);
  // 🔕 Les numéros qui ont dit STOP (14/11/2026) : l'envoi (src/whatsapp.js)
  // les lit avant tout message commercial. Aucun hook ici non plus.
  poserNumerosStop(numerosStop(db.messages));

  // ---- DÉCONNEXION AVEC PURGE SÉCURISÉE ----
  // Objectif : plus jamais d'anciennes données affichées après un changement
  // d'utilisateur. À la déconnexion : on POUSSE d'abord tout ce qui attend,
  // puis on PURGE les données locales (sauf les comptes, pour pouvoir se
  // reconnecter même hors ligne). Si des opérations n'ont pas pu partir
  // (hors ligne), on NE purge PAS — perdre une vente serait bien pire que
  // voir un chiffre périmé — et on préviendra à la déconnexion suivante.
  const deconnexion = async (automatique = false) => {
    // Dernière tentative d'envoi immédiat avant toute décision.
    try { await synchroniser(); } catch { /* hors ligne : on vérifie l'outbox juste après */ }
    let restants = 0;
    try { restants = await compterEnAttente(); } catch {}
    if (restants > 0 && !automatique) {
      // PLUS DE BLOCAGE (décision Timo, 2.98.66) : depuis le passage au
      // miroir, la déconnexion ne purge RIEN — l'ancienne règle stricte
      // (héritée de l'époque où déconnexion = purge) n'avait plus que ses
      // inconvénients : elle EMPRISONNAIT l'utilisateur quand l'envoi était
      // durablement impossible (session refusée, réseau instable). On informe
      // et on laisse choisir : les opérations restent sur l'appareil et
      // partiront automatiquement, dans l'ordre, à la prochaine connexion —
      // le miroir ne supprime jamais rien tant que la file n'est pas vide.
      const ok = await uConfirm(
        `⚠ ${restants} opération(s) ne sont pas encore envoyées au serveur.\n\n` +
        `Se déconnecter quand même ?\n\n` +
        `Elles restent enregistrées sur CET appareil et partiront automatiquement, dans l'ordre, à la prochaine connexion. Rien n'est perdu — mais n'effacez pas les données du navigateur d'ici là.`
      );
      if (!ok) return;
    }
    // Pas de purge : les données locales restent le cache de travail hors
    // ligne. Leur exactitude est garantie par le miroir à chaque connexion
    // avec réseau — plus par l'effacement.
    // Notifications : l'appareil est DÉTACHÉ de la personne AVANT la fin de
    // la session (il faut le jeton) — un téléphone partagé ne vibre jamais
    // pour l'ancien occupant.
    try { await oublierAppareil(); } catch {}
    // ⚠ 07/10/2026 : la session sécurisée se ferme AUSSI. Restée ouverte, elle
    // servait au compte suivant sur ce téléphone si la sienne ne s'ouvrait pas.
    try { await oublierSession(); } catch {}
    setProfile(null);
    // Fin de session : le réglage meurt avec elle (voir
    // terminerEspaceRegarde).
    terminerEspaceRegarde();
    try { localStorage.removeItem("bmi_session"); } catch {}
  };

  const isAdmin = profile.role === "admin";
  const isCommercial = profile.role === "commercial";
  const isMagasinier = profile.role === "magasinier";
  const isGerant = profile.role === "gerant";
  const isVendeur = profile.role === "vendeur";
  const isTechnicien = profile.role === "technicien";
  const isTechnicienBMI = profile.role === "technicien_bmi";
  const isRespCom = profile.role === "resp_commercial";
  const isComptable = profile.role === "comptable";
  const isAssistant = estAssistantDirection(profile);
  const isClient = profile.role === "client";

  const nonLus = compterNonLus(db, profile);
  const labelMessages = `💬 Messages${nonLus ? ` (${nonLus})` : ""}`;
  // 🔔 24/12/2026 (Timo : « dépense à valider, versement disponible : rien dans
  // la notification ») : ces trois attentes n'avaient PAS de chiffre sur leur
  // onglet, donc ni pastille ni 🔔. Elles reprennent LES listes des écrans
  // (jamais un second calcul), sur les boutiques de l'espace REGARDÉ (le mur,
  // `boutiquesVisibles`), toutes boutiques confondues : le DG (administrateur
  // principal) valide dépenses et versements ; tout administrateur autorise
  // les remises. Les autres rôles : 0.
  const boutiquesAttentes = (profile?.role === "admin") ? boutiquesVisibles(db, profile, db.boutiques || []) : [];
  const nbDepensesDG = estAdminPrincipal(db, profile) ? depensesAValider(db, boutiquesAttentes.map((b) => b.nom)).length : 0;
  const nbVersementsDG = estAdminPrincipal(db, profile) ? versementsAValiderParDG(db, boutiquesAttentes.map((b) => b.nom)).length : 0;
  const nbRemisesAutoriser = boutiquesAttentes.length ? demandesAAutoriser(boutiquesAttentes).length : 0;
  const labelDepenses = `📤 Dépenses${nbDepensesDG ? ` (${nbDepensesDG})` : ""}`;
  const labelCaisse = `🔒 Caisse${nbVersementsDG ? ` (${nbVersementsDG})` : ""}`;
  const labelVentes = `💰 Ventes${nbRemisesAutoriser ? ` (${nbRemisesAutoriser})` : ""}`;
  // ⚠⚠ LE COMPTEUR EST CE QUI REND LA SÉPARATION SANS DANGER (20/09/2026) :
  // une conversation WhatsApp se FERME toute seule au bout de 24 h. Derrière
  // un onglet qu'on ne regarde pas, la fenêtre passerait sans que personne
  // le sache. ⚠ Et il compte ce que CETTE personne a le droit de voir — un
  // commercial n'a pas de pastille pour une conversation qu'il ne peut même
  // pas ouvrir.
  const nonLusWa = compterNonLusWa(db, profile);
  const labelWhatsapp = `📲 WhatsApp${nonLusWa ? ` (${nonLusWa})` : ""}`;
  const nouveauxDevis = compterNouveauxDevis(db, profile);
  const labelTousDevis = `📋 Tous les devis${nouveauxDevis ? ` (${nouveauxDevis})` : ""}`;
  const commandesEnAttente = compterCommandesEnAttente(db, profile);
  const labelCommandes = `📥 Commandes reçues${commandesEnAttente ? ` (${commandesEnAttente})` : ""}`;
  const chantiersAProgrammer = compterChantiersAProgrammer(db, profile);
  // 🔲 06/11/2026 : les libellés sont des TEXTES — le chiffre « (N) » devient
  // la pastille rouge de l'icône (decomposerLibelle, lib/pageIcones.js).
  const labelParc = `🏠 Clients installés${chantiersAProgrammer ? ` (${chantiersAProgrammer})` : ""}`;
  const notifsPaie = compterNotifsSalaire(db, profile);
  const labelSalaire = `💵 Salaire${notifsPaie ? ` (${notifsPaie})` : ""}`;
  const jeSuisApporteur = estApporteur(db, profile);
  const nbReponsesRav = compterReponsesRavitaillement(db, profile);
  const labelRavitaillement = `🚚 Ravitaillement${nbReponsesRav ? ` (${nbReponsesRav})` : ""}`;
  // 🔁 Transfert compte les demandes de transfert reçues ET les transferts de
  // STOCK à valider (Timo, 14/09/2026) ; l'admin, sans boutique, les voit
  // tous sur 📦 Stocks.
  const nbTransfertRecu = compterDemandesTransfertRecues(db, profile) + (profile.boutique ? compterTransfertsStockAValider(db, profile) : 0);
  const labelTransfert = `🔁 Transfert${nbTransfertRecu ? ` (${nbTransfertRecu})` : ""}`;
  const nbTransfertToutes = compterDemandesTransfertToutes(db, profile) + (profile.boutique ? 0 : compterTransfertsStockAValider(db, profile));
  const labelStocksAdmin = `📦 Stocks${nbTransfertToutes ? ` (${nbTransfertToutes})` : ""}`;
  const nbTaches = compterTaches(db, profile);
  const nbAValider = compterTachesAValider(db, profile);
  // 🗂 L'assistant(e) de direction : son onglet compte aussi les tâches de
  // gérants qui attendent sa validation (elle / il les valide là).
  const nbTachesOnglet = nbTaches + (isAssistant ? nbAValider : 0);
  const labelTaches = isAssistant ? `✅ Tâches${nbTachesOnglet ? ` (${nbTachesOnglet})` : ""}` : `✅ Mes tâches${nbTaches ? ` (${nbTaches})` : ""}`;
  const labelEquipe = `👑 Équipe${nbAValider ? ` (${nbAValider})` : ""}`;
  const labelMonEquipe = `👑 Mon équipe${nbAValider ? ` (${nbAValider})` : ""}`;
  // 🧰 Outillage : le chef tient le registre ; un technicien ordinaire n'a
  // que CE QU'IL DÉTIENT — et son onglet compte les retards qu'il doit
  // justifier (Timo, 18/09/2026 : « dans son interface »).
  // ⚠ « Outillage » ou « Mes outils » : c'est le DROIT DE TENIR LE REGISTRE
  // qui décide, jamais l'étoile seule — sinon l'administrateur et le
  // magasinier, qui ne sont pas chefs d'équipe, verraient « Mes outils ».
  const tientLeRegistre = peutTenirOutillage(profile);
  const retardsAJustifier = (isTechnicien || isTechnicienBMI) && !tientLeRegistre
    ? mesOutils(boutiquesVisibles(db, profile, db.boutiques || []), profile.id).filter(({ outil }) => doitJustifier(outil, profile.id, today())).length
    : 0;
  const labelOutillage = tientLeRegistre ? "🧰 Outillage" : `🧰 Mes outils${retardsAJustifier ? ` (${retardsAJustifier})` : ""}`;
  const demandesCredit = isAdmin ? compterDemandesCredit(db) : 0;
  const labelUsers = `👥 Utilisateurs${demandesCredit ? ` (${demandesCredit})` : ""}`;

  // 📅 Rendez-vous (12/10/2026) : le nombre de ceux d'AUJOURD'HUI qui me
  // concernent (auteur ou participant), encore à venir.
  const rdvDuJour = isClient ? 0 : rendezVousVisibles(db.rendez_vous, profile, espaceDuCompte(db, profile) === true)
    .filter((r) => r.statut === STATUT_A_VENIR && r.date === today() && personnesDuRdv(r).includes(profile.id)).length;
  const labelRdv = `📅 Rendez-vous${rdvDuJour ? ` (${rdvDuJour})` : ""}`;
  const tabs = isAdmin
    ? [["dashboard", "📊 Tableau de bord"], ["rentabilite", "📈 Rentabilité"], ["ventes", labelVentes], ["commandes", labelCommandes], ["dimensionnement", "☀️ Dimensionnement"], ["tous_devis", labelTousDevis], ["contrats", "📄 Contrats"], ["depenses", labelDepenses], ["chez_comptable", "🧾 Chez le comptable"], ["dettes", "🧾 Dettes"], ["clients", "👤 Clients"], ["caisse", labelCaisse], ["stocks", labelStocksAdmin], ["fournisseurs", "🚚 Fournisseurs"], ["commerciaux", "🎯 Commerciaux"], ["equipe", labelEquipe], ["prospects", "🧲 Prospects"], ["parc", labelParc], ["travaux", "🛠 Travaux à crédit"], ["outillage", labelOutillage], ["rendez_vous", labelRdv], ["appels_offres", "📑 AO"], ["messages", labelMessages], ["whatsapp", labelWhatsapp], ["salaires", "💵 Salaires"], ["users", labelUsers], ["historique", "🕘 Historique"], ["parametres", "⚙ Paramètres"]]
    // ⚠ Le comptable N'A PAS 📲 WhatsApp (Timo, 20/09/2026, « 2a ») : l'onglet
    // était resté ici et s'ouvrait vide. Trouvé le 01/10/2026 en écrivant son
    // guide ; un contrôle compare désormais ces lignes à ONGLETS_ROLE.
    // 🗂 L'assistant(e) de direction (01/11/2026) : les écrans en lecture
    // seule (garde dans save()), ✅ Tâches pour les gérants, ses rendez-vous,
    // ses messages et WhatsApp. Pas la paie des autres (« B a »).
    : isAssistant
    ? [["dashboard", "📊 Tableau de bord"], ["taches", labelTaches], ["ventes", labelVentes], ["commandes", labelCommandes], ["tous_devis", labelTousDevis], ["dettes", "🧾 Dettes"], ["clients", "👤 Clients"], ["caisse", labelCaisse], ["stocks", "📦 Stocks"], ["fournisseurs", "🚚 Fournisseurs"], ["depenses", labelDepenses], ["parc", labelParc], ["rendez_vous", labelRdv], ["messages", labelMessages], ["whatsapp", labelWhatsapp], ["salaire", labelSalaire], ["primes_recues", "💰 Primes reçues"]]
    : isComptable
    ? [["dashboard", "📊 Tableau de bord"], ["rentabilite", "📈 Rentabilité"], ["depenses", labelDepenses], ["chez_comptable", "🧾 Chez le comptable"], ["dettes", "🧾 Dettes"], ["caisse", labelCaisse], ["stocks", "📦 Stocks"], ["clients", "👤 Clients"], ["historique", "🕘 Historique"], ["rendez_vous", labelRdv], ["messages", labelMessages], ["salaire", labelSalaire], ["primes_recues", "💰 Primes reçues"], ["nouveau_client", "🙋 Créer un client"]]
    : isRespCom
    ? [["equipe", labelMonEquipe], ["ventes", labelVentes], ["prospects", "🧲 Prospects"], ["taches", labelTaches], ["parc", labelParc], ["dimensionnement", "☀️ Dimensionnement"], ["tous_devis", labelTousDevis], ["contrats", "📄 Contrats"], ["rendez_vous", labelRdv], ["messages", labelMessages], ["whatsapp", labelWhatsapp], ["commission", "💵 Ma commission"], ["salaire", labelSalaire], ["primes_recues", "💰 Primes reçues"], ["nouveau_client", "🙋 Créer un client"]]
    : (isCommercial || isTechnicien)
    ? [["commande", "🛒 Nouvelle commande"], ["dimensionnement", "☀️ Dimensionnement"], ["tous_devis", labelTousDevis], ["prospects", "🧲 Prospects"], ["parc", "🏠 Clients installés"], ["taches", labelTaches], ["rendez_vous", labelRdv], ["messages", labelMessages], ["whatsapp", labelWhatsapp], ["commission", "💵 Ma commission"], ["nouveau_client", "🙋 Créer un client"], ...(estChefEquipe(db, profile) ? [["equipe", labelMonEquipe]] : []), ...(isTechnicien ? [["outillage", labelOutillage]] : []), ...(isTechnicien ? [["depenses", labelDepenses]] : []), ...(isTechnicien ? [["primes_recues", "💰 Primes reçues"]] : []), ["contrats", "📄 Contrats"]]
    : isTechnicienBMI
    ? [["dimensionnement", "☀️ Dimensionnement"], ["tous_devis", labelTousDevis], ["contrats", "📄 Contrats"], ["parc", "🏠 Clients installés"], ["prospects", "🧲 Prospects"], ["taches", labelTaches], ...(estChefEquipe(db, profile) ? [["equipe", labelMonEquipe]] : []), ["outillage", labelOutillage], ["commission", "💵 Ma commission"], ["rendez_vous", labelRdv], ["messages", labelMessages], ["whatsapp", labelWhatsapp], ["salaire", labelSalaire], ["primes_recues", "💰 Primes reçues"], ["nouveau_client", "🙋 Créer un client"], ["depenses", labelDepenses]]
    : isMagasinier
    ? [["stocks", "📦 Stocks"], ["salaire", labelSalaire], ["primes_recues", "💰 Primes reçues"], ["rendez_vous", labelRdv], ["messages", labelMessages], ["whatsapp", labelWhatsapp], ["nouveau_client", "🙋 Créer un client"], ["travaux", "🛠 Travaux à crédit"], ["outillage", labelOutillage]]
    : isGerant
    ? [["ventes", labelVentes], ["commandes", labelCommandes], ["dimensionnement", "☀️ Dimensionnement"], ["tous_devis", labelTousDevis], ["contrats", "📄 Contrats"], ["stocks", "📦 Stocks"], ["transfert", labelTransfert], ["depenses", labelDepenses], ["dettes", "🧾 Dettes"], ["clients", "👤 Clients"], ["caisse", labelCaisse], ["fournisseurs", "🚚 Fournisseurs"], ["equipe", labelMonEquipe], ["taches", labelTaches], ["salaire", labelSalaire], ["primes_recues", "💰 Primes reçues"], ["rendez_vous", labelRdv], ["messages", labelMessages], ["whatsapp", labelWhatsapp], ["nouveau_client", "🙋 Créer un client"], ["travaux", "🛠 Travaux à crédit"], ["primes_remises", "💰 Primes remises"]]
    : isClient
    ? [["espace_client", "🏠 Mon espace"], ["messages", labelMessages], ["mes_donnees", "🔒 Mes données"]]
    // ⚠ "parc" (Clients installés) ajouté au menu vendeur — demande Timo :
    // un vendeur doit pouvoir encaisser un chantier "pose seule" payé en
    // boutique (cas rare), ce qui exige d'atteindre cette fiche.
    // ⚠ Décision Timo (09/09/2026) : plus d'onglet « 🔁 Transfert » pour le
    // vendeur — il voyait des demandes qu'il ne peut pas traiter (valider
    // ou refuser un transfert : magasinier, gérant, admin, règle du 04/09).
    // Un bouton qui ne commande rien se retire. Le gérant garde l'onglet.
    // ⚠ Décision Timo (15/09/2026) : plus d'onglet « 📤 Dépenses » pour le
    // vendeur non plus — « le vendeur en boutique clôture juste la caisse, il
    // ne fait jamais le versement ni dépense ; ici c'est le gérant aussi qui
    // vend ». Il garde 🔒 Caisse : la clôture reste son geste (règle du
    // 09/09/2026, « comment la clôture peut être impossible à un vendeur ? »).
    : [["ventes", labelVentes], ["commandes", labelCommandes], ["dimensionnement", "☀️ Dimensionnement"], ["tous_devis", labelTousDevis], ["ravitaillement", labelRavitaillement], ["parc", labelParc], ["travaux", "🛠 Travaux à crédit"], ["dettes", "🧾 Dettes"], ["clients", "👤 Clients"], ["caisse", labelCaisse], ["salaire", labelSalaire], ["primes_recues", "💰 Primes reçues"], ["rendez_vous", labelRdv], ["messages", labelMessages], ["whatsapp", labelWhatsapp], ["nouveau_client", "🙋 Créer un client"], ["primes_remises", "💰 Primes remises"], ["contrats", "📄 Contrats"]];

  // Tout utilisateur qui amène un client voit son onglet « Ma commission »
  // 🎁 …et tout employé qui a reçu une PRIME DE CHANTIER (07/10/2026) : c'est
  // là qu'il la voit, à percevoir puis payée (« rien à valider »).
  const aUnePrimeDeChantier = !isClient && (db.clients_installes || []).some((c) => (c.equipe || []).some((e) => e.user_id === profile.id && e.prime_employe));
  const tabsCom = (jeSuisApporteur || aUnePrimeDeChantier) && !tabs.some(([id]) => id === "commission") && !isClient
    ? [...tabs, ["commission", "💵 Ma commission"]]
    : tabs;
  // 💼 Timo (10/10/2026, « C a ») : qui a reçu de l'argent (chantier ou non)
  // l'explique dans SON onglet « 💼 Argent reçu » — il n'apparaît que chez lui,
  // avec le nombre de sommes qui attendent encore une explication.
  const ficheArgent = isClient ? null : (db.users || []).find((u) => u.id === profile.id);
  const aDeLArgentRecu = !!ficheArgent && argentRecu(db.depenses, ficheArgent).length > 0;
  const nbArgentAExpliquer = aDeLArgentRecu ? nbAExpliquer(db.depenses, ficheArgent) : 0;
  const tabsPlus = aDeLArgentRecu ? [...tabsCom, ["argent_recu", `💼 Argent reçu${nbArgentAExpliquer ? ` (${nbArgentAExpliquer})` : ""}`]] : tabsCom;

  // "Mes contrats" apparaît pour un client SEULEMENT le jour où il a
  // effectivement signé au moins un contrat — pas avant (demande Timo).
  // Même principe que "Ma commission" ci-dessus pour un apporteur.
  const maFiche = db.users.find((u) => u.id === profile.id);
  const aUnContratSigne = isClient && (maFiche?.devis || []).some((d) => d.contrat_signature);
  const tabsPlus2 = aUnContratSigne && !tabsPlus.some(([id]) => id === "mes_contrats")
    ? [...tabsPlus, ["mes_contrats", "📄 Mes contrats"]]
    : tabsPlus;

  // Pouvoirs retirés par l'administrateur
  // …puis l'ordre choisi par la personne (Timo, 12/09/2026) : le rôle décide
  // QUELS onglets, chacun décide de leur ORDRE, pour lui seul.
  // 📄 « B b » (14/10/2026) : pendant ses 24 dernières heures, un employé sorti
  // ne voit QUE « Mon attestation » (lib/attestationSortie.js).
  const enSortie = !isClient && enPeriodeDeSortie(maFiche, maintenantMs());
  const tabsAutorises = enSortie ? [ONGLET_ATTESTATION] : appliquerOrdre(tabsPlus2.filter(([id]) => aDroit(db, profile, id)), maFiche?.ordre_onglets);
  // Ce qu'un clic de notification a le droit d'ouvrir : les onglets AFFICHÉS.
  ongletsAffichesRef.current = tabsAutorises.map((t) => (Array.isArray(t) ? t[0] : t));
  const reordonnerOnglets = (ids) => {
    const ordre = ordreApres(ids, maFiche?.ordre_onglets);
    if (!ordre || !maFiche) return;
    save({ ...db, users: db.users.map((u) => (u.id === profile.id ? { ...u, ordre_onglets: ordre } : u)) });
  };
  // 🧭 L'AFFICHAGE de la personne (06/11/2026, « 1b, 2b ») : la barre
  // d'onglets d'office, la page d'icônes si elle l'a choisie, ou ce que
  // l'administrateur a fixé (lib/pageIcones.js).
  const affichage = interfaceDe(maFiche || profile);
  const modeIcones = affichage === INTERFACE_ICONES;
  // 📌 La colonne d'icônes (08/11/2026) prend l'en-tête unique de la page
  // d'icônes, sans la page d'accueil : les icônes sont à gauche.
  const modeColonne = affichage === INTERFACE_COLONNE;
  const enTeteUnique = modeIcones || modeColonne;
  const choisirDansLaColonne = (id) => { setTab(id); setColonneOuverte(false); };
  // En barre d'onglets, la page d'icônes n'existe pas : on ouvre l'écran
  // d'habitude du rôle (s'il est affiché), sinon le premier onglet.
  if (!modeIcones && tab === ACCUEIL && !enSortie && tabsAutorises.length) {
    const d = ongletParDefaut(profile.role);
    setTab(tabsAutorises.some(([id]) => id === d) ? d : tabsAutorises[0][0]);
  }
  // 🧭 Affichage pose d'abord la question : la disposition (barre, icônes,
  // colonne) ou les couleurs (clair, sombre, automatique — 12/11/2026).
  const QUOI_DISPOSITION = "🧭 Disposition (barre, icônes ou colonne)";
  const QUOI_COULEURS = "🌗 Couleurs (mode clair ou sombre)";
  const QUOI_ANIMATION = "✨ Animation des écrans";
  const choisirAnimation = async () => {
    const actuel = animationActive(maFiche || profile) ? "oui" : "non";
    const libelle = (v) => LIBELLES_ANIMATION[v] + (v === actuel ? " (actuel)" : "");
    const choix = await uChoix(`✨ Animation des écrans\n\nActuellement : ${LIBELLES_ANIMATION[actuel]}.\n\nQuand vous changez d'écran, le nouvel écran apparaît en fondu. Votre choix vous suit sur tous vos appareils.`, ["oui", "non"].map(libelle));
    if (choix === null || choix === undefined) return;
    const valeur = ["oui", "non"].find((v) => choix === libelle(v));
    if (!valeur || valeur === actuel || !maFiche) return;
    const refus = critiqueChoixAnimation(valeur);
    if (refus) { uAlert(refus); return; }
    save({ ...db, users: db.users.map((u) => (u.id === profile.id ? { ...u, animation: valeur } : u)) });
  };
  const choisirAffichage = async () => {
    const quoi = await uChoix("🧭 Mon affichage\n\nQue voulez-vous régler ?", [QUOI_DISPOSITION, QUOI_COULEURS, QUOI_ANIMATION]);
    if (quoi === QUOI_ANIMATION) { await choisirAnimation(); return; }
    if (quoi === QUOI_COULEURS) { await choisirTheme(); return; }
    if (quoi !== QUOI_DISPOSITION) return;
    const fixe = interfaceImposee(maFiche);
    if (fixe) { uAlert(critiqueChoixInterface(maFiche, fixe)); return; }
    const options = INTERFACES;
    const choix = await uChoix(`🧭 Mon affichage\n\nActuellement : ${LIBELLES_INTERFACE[affichage]}.\n\nVotre choix vous suit sur tous vos appareils.`, options.map((v) => LIBELLES_INTERFACE[v] + (v === affichage ? " (actuel)" : "")));
    if (choix === null || choix === undefined) return;
    const valeur = options.find((v) => choix === LIBELLES_INTERFACE[v] + (v === affichage ? " (actuel)" : ""));
    if (!valeur || valeur === affichage || !maFiche) return;
    // La fiche FRAÎCHE : l'administrateur a pu fixer l'affichage entre-temps.
    const refus = critiqueChoixInterface(db.users.find((u) => u.id === profile.id), valeur);
    if (refus) { uAlert(refus); return; }
    save({ ...db, users: db.users.map((u) => (u.id === profile.id ? { ...u, interface: valeur } : u)) });
    if (valeur === INTERFACE_ICONES) setTab(ACCUEIL);
  };
  const choisirTheme = async () => {
    const actuel = themeDe(maFiche || profile);
    const libelle = (v) => LIBELLES_THEME[v] + (v === actuel ? " (actuel)" : "");
    const choix = await uChoix(`🌗 Mes couleurs\n\nActuellement : ${LIBELLES_THEME[actuel]}.\n\nLe mode clair est l'affichage habituel. Les reçus, devis et autres documents restent toujours clairs.\n\nVotre choix vous suit sur tous vos appareils.`, THEMES.map(libelle));
    if (choix === null || choix === undefined) return;
    const valeur = THEMES.find((v) => choix === libelle(v));
    if (!valeur || valeur === actuel || !maFiche) return;
    const refus = critiqueChoixTheme(valeur);
    if (refus) { uAlert(refus); return; }
    save({ ...db, users: db.users.map((u) => (u.id === profile.id ? { ...u, theme: valeur } : u)) });
  };
  const boutonAffichage = (classe) => (
    <button type="button" data-choix-affichage onClick={choisirAffichage} className={classe}
      title={interfaceImposee(maFiche) ? "Affichage fixé par l'administrateur" : "Choisir mon affichage : barre d'onglets, page d'icônes ou colonne d'icônes, mode clair ou sombre"}>🧭<span className="hidden sm:inline"> Affichage</span></button>
  );
  // 🔲 La page d'icônes (06/11/2026) : elle n'existe que hors période de
  // sortie, s'il reste au moins un onglet, et dans l'affichage « icônes ».
  const surAccueil = modeIcones && tab === ACCUEIL && !enSortie && tabsAutorises.length > 0;
  const ongletAutorise = enSortie || surAccueil || tabsAutorises.some(([id]) => id === tab);
  const titreOnglet = enSortie ? ONGLET_ATTESTATION[1] : surAccueil ? "Accueil" : (tabsAutorises.find(([id]) => id === tab) || ["", ""])[1];
  // Le logo BMI ramène à la page d'icônes (« B1 »), depuis n'importe quel écran.
  const allerAccueil = () => { if (!enSortie) setTab(ACCUEIL); };
  // ⚠ Le fond de la fenêtre de verrou (06/11/2026, « 2b ») a été RETOURNÉ le 08/11/2026 :
  // la page d'icônes a désormais SON fond, celui de l'image de Timo (FOND_ICONES).
  // 🎨 08/11/2026 (Timo : « remplacer le fond des icônes en couleur modifiable
  // dans les paramètres » → « 1a, 2a, 3 ») : une couleur choisie par le
  // principal remplace la photo du verrou (page d'icônes) et le dégradé
  // (colonne d'icônes) ; le texte passe en blanc ou en foncé selon elle.
  const couleurIcones = couleurFondIcones(db?.boutiques);
  const texteIconesClair = texteClairSurIcones(couleurIcones);
  // 🖼 08/11/2026 (Timo, son image bleue « Bonjour TIMO » : « reprendre exactement ces icônes
  // avec le fond d'écran sans rien changer ») : sans couleur réglée, la page d'icônes ET la
  // colonne prennent le fond de SON image (FOND_ICONES), plus la photo du verrou.
  const imageFondIcones = { backgroundImage: `url(${FOND_ICONES})`, backgroundColor: "#00246e" };
  const fondPageIcones = couleurIcones ? { classe: "", style: { backgroundColor: couleurIcones } } : { classe: "bg-cover bg-center bg-fixed", style: imageFondIcones };
  const classeColonneIcones = couleurIcones ? "" : "bg-cover bg-left";
  const styleColonneIcones = couleurIcones ? { backgroundColor: couleurIcones } : imageFondIcones;

  const abandonnerLeRefus = async () => {
    const refus = sync.refus;
    if (!refus || !estAdminPrincipal(db, profile)) return;
    const ops = await idb.outbox.orderBy("seq").toArray();
    const plan = planAbandon(ops, refus);
    if (!plan.seqs.length) { uAlert("Rien à abandonner : la file d'attente ne contient plus ce geste."); return; }
    if (!await uConfirm(resumeAbandon(refus, plan))) return;
    await abandonnerGesteRefuse(refus);
    const dbApres = await chargerEtReparer();
    setDb(dbApres);
    save(dbApres, `Geste REFUSÉ par le serveur abandonné par ${profile.nom} (${refus.tables.join(" + ")}) — motif : ${refus.motif}`);
    synchroniser({ urgent: true });
  };


  // 📋 La barre latérale de la BARRE D'ONGLETS (🧭, 06/11/2026) porte l'état de la synchronisation.
  const BadgeSync = ({ sombre }) => (
    <span className="inline-flex flex-col shrink-0">
      <span className="inline-flex items-center gap-1.5">
        {sync.enLigne && sync.supabaseOk
          ? <span className={`text-xs font-semibold whitespace-nowrap ${sombre ? "text-green-400" : "text-green-700"}`}><span aria-hidden="true" className="inline-block w-2.5 h-2.5 rounded-full bg-green-500 mr-1.5 align-middle" />En ligne{sync.enAttente ? ` · ${sync.enAttente} à envoyer` : ""}</span>
          : <span className={`text-xs font-semibold whitespace-nowrap ${sombre ? "text-amber-400" : "text-amber-600"}`}>🔌 Hors ligne{sync.enAttente ? ` · ${sync.enAttente} en attente` : ""}</span>}
        {/* La version : maintenant déjà affichée en haut à côté de « Lomé, Togo »
            (visible partout, y compris sur téléphone). Ici, on ne la garde en double
            que sur ordinateur, où la barre latérale est toujours visible — sur
            téléphone, elle ferait doublon avec l'en-tête juste au-dessus. */}
        <span className={`hidden lg:inline text-[10px] font-bold ${sombre ? "text-sky-300/80" : "text-slate-400"}`}>v{VERSION}</span>
      </span>
      {/* Le nom de l'utilisateur connecté, en orange, sous le point vert.
          Visible partout — y compris sur téléphone où la barre latérale est cachée. */}
      {profile?.nom && (
        <span className="inline-flex items-center gap-1.5">
          <span className="text-xs font-bold text-orange-500 [text-shadow:0_0_6px_rgba(249,115,22,0.95),0_0_14px_rgba(249,115,22,0.6)]">{profile.nom}</span>
          {nonLus > 0 && (
            <button
              onClick={() => setTab("messages")}
              className="inline-flex items-center gap-0.5 text-[10px] font-bold text-white bg-red-600 rounded-full px-1.5 py-0.5 animate-pulse"
              title={`${nonLus} message${nonLus > 1 ? "s" : ""} non lu${nonLus > 1 ? "s" : ""}`}
            >
              💬 +{nonLus}
            </button>
          )}
          <PastilleAutresNotifs onglets={tabsAutorises} onOuvrir={setTab} />
        </span>
      )}
      {sync.erreur && <span className="text-[10px] text-red-400 max-w-[260px] truncate" title={sync.erreur}>⚠ {sync.erreur}</span>}
      {/* Dans le logiciel Windows, l'absence de VITE_SYNC_AUTH_URL empêche toute
          session sécurisée. On le dit, au lieu de laisser un « Failed to fetch » nu. */}
      {estAppWindows() && !etatAuth.ok && (
        <span className="text-[10px] text-amber-400 max-w-[260px] truncate" title={etatAuth.raison}>🔐 {etatAuth.raison}</span>
      )}
    </span>
  );

  const contenu = enSortie ? <MonAttestation db={db} profile={profile} /> : !tabsAutorises.length ? (
    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
      <div className="text-3xl mb-2">🔒</div>
      <div className="font-bold text-slate-800">Aucun accès</div>
      <div className="text-sm text-slate-500 mt-1">Tous vos pouvoirs ont été retirés par l'administrateur.</div>
    </div>
  ) : !ongletAutorise ? (
    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
      <div className="text-3xl mb-2">🔒</div>
      <div className="font-bold text-slate-800">Accès non autorisé</div>
      <div className="text-sm text-slate-500 mt-1">Cet onglet a été désactivé par l'administrateur, ou n'est pas disponible pour votre compte. Choisissez un autre onglet dans le menu.</div>
    </div>
  ) : (
    <>
      {!peutEcrire(db, profile) && (
        <div className="mb-4 rounded-lg border border-slate-300 bg-slate-100 px-4 py-2 text-sm text-slate-700">
          🔒 <b>Compte en lecture seule.</b> Vous pouvez consulter les données et faire les exports, mais pas créer, modifier ni supprimer.
        </div>
      )}
      {sync.enLigne && sync.enAttente > 0 && sync.erreur && (
        <div className="mb-4 rounded-lg border-2 border-red-300 bg-red-50 px-4 py-2 text-sm text-red-800">
          ⚠ <b>{sync.enAttente} opération(s) n'arrivent pas à partir vers le serveur.</b>
          <div className="text-xs mt-1 whitespace-pre-line">{sync.erreur}</div>
          {/* ⚠ LE FILET (vague 3, étape 1) : quand une RÈGLE du serveur refuse
              un geste, réessayer ne sert à rien et tout ce qui attend derrière
              sur les mêmes enregistrements reste coincé. L'administrateur
              principal — et lui seul — peut abandonner ce geste : la file se
              libère, l'appareil revient à l'état d'avant, rien n'est
              enregistré à moitié. */}
          {sync.refus && estAdminPrincipal(db, profile) && (
            <button onClick={abandonnerLeRefus} className="mt-2 px-3 py-1.5 rounded-lg bg-red-700 text-white text-xs font-bold hover:bg-red-800">🗑 Abandonner ce geste refusé (administrateur principal)</button>
          )}
          {/* ⚠ 01/10/2026 (chapitre 24) : cette ligne disait « déconnectez-vous
              puis reconnectez-vous » — la phrase que Timo a bannie le 09/09 —, et
              même devant un REFUS du serveur, où se reconnecter ne change rien. */}
          <div className="text-xs mt-1 text-red-700" data-envoi-bloque={sync.refus ? "refus" : "reessai"}>{sync.refus
            ? `Une règle du serveur refuse ce geste : réessayer n'y changera rien, et ce qui attend derrière reste sur cet appareil. ${estAdminPrincipal(db, profile) ? "Abandonnez-le avec le bouton ci-dessus, puis refaites-le correctement." : "Prévenez l'administrateur principal : lui seul peut l'abandonner."} Rien n'est perdu : tout est enregistré sur cet appareil.`
            : "L'application réessaie toute seule toutes les minutes. Rien n'est perdu : vos opérations sont enregistrées sur cet appareil et partiront dès que le serveur répondra."}</div>
        </div>
      )}
      {/* ⚠ Vague 3 : le serveur ne connaît l'administrateur principal que par
          le DRAPEAU admin_principal (api/sync-auth.js). L'application, elle,
          se replie sur le premier admin quand personne ne le porte. Si les
          deux divergent, le principal se verrait refuser ses gestes réservés
          dès les prochains verrous : on le prévient, et seul un SQL peut
          poser le drapeau (le serveur refuse qu'on se l'attribue soi-même). */}
      {isAdmin && (() => { const chef = adminPrincipal(db); return chef && chef.id === profile.id && chef.admin_principal !== true; })() && (
        <div className="mb-4 rounded-lg border-2 border-amber-400 bg-amber-50 px-4 py-2 text-sm text-amber-900">
          ⚠ <b>Votre fiche ne porte pas le drapeau « administrateur principal ».</b> L'application vous reconnaît comme tel, mais le serveur ne le saura pas à votre prochaine connexion. Demandez le SQL qui pose ce drapeau sur votre compte ({profile.id}).
        </div>
      )}
      {isAdmin && rappelSauvegarde && (
        <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-800">
          💾 Aucune sauvegarde de secours récente. Allez dans <b>⚙ Paramètres → Sauvegarde de secours</b> pour exporter une copie de vos données.
        </div>
      )}
      {/* Interrupteur de disponibilité — pour les techniciens (commission et BMI). */}
      {profile.role === "technicien" && (() => {
        const moi = db.users.find((u) => u.id === profile.id) || {};
        const dispo = moi.indisponible !== true;
        const basculer = () => {
          const next = !dispo; // next = nouvelle disponibilité
          save({
            ...db,
            users: db.users.map((u) => (u.id === profile.id ? { ...u, indisponible: !next } : u)),
          }, `${profile.nom} se déclare ${next ? "DISPONIBLE" : "INDISPONIBLE"}`);
        };
        return (
          <div className={`mb-4 rounded-xl p-4 border-2 ${dispo ? "bg-green-50 border-green-300" : "bg-slate-100 border-slate-300"}`}>
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <div className={`font-bold ${dispo ? "text-green-800" : "text-slate-600"}`}>
                  {dispo ? <><span aria-hidden="true" className="inline-block w-2.5 h-2.5 rounded-full bg-green-500 mr-1.5 align-middle" />Vous êtes DISPONIBLE</> : "⛔ Vous êtes INDISPONIBLE"}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {dispo
                    ? "On peut vous affecter à des installations."
                    : "Vous n'apparaîtrez pas dans les équipes à affecter, tant que vous restez indisponible."}
                </div>
              </div>
              <button onClick={basculer} className={`px-5 py-2 rounded-lg font-bold text-sm ${dispo ? "bg-slate-700 text-white hover:bg-slate-800" : "bg-green-700 text-white hover:bg-green-800"}`}>
                {dispo ? "Me mettre indisponible" : "Me remettre disponible"}
              </button>
            </div>
          </div>
        );
      })()}

      {ongletsVisites.dashboard && (isAdmin || isComptable || isAssistant) && (
        <div className="anim-ecran" style={{ display: tab === "dashboard" ? "block" : "none" }}>
          <M.Dashboard db={db} profile={profile} save={save} onVoirDevis={ongletsAffichesRef.current.includes("tous_devis") ? (id, nom) => ouvrirDepuisRecherche("tous_devis", { ouvrir: id, recherche: nom }) : null} />
        </div>
      )}
      {ongletsVisites.ventes && !isCommercial && (
        <div className="anim-ecran" style={{ display: tab === "ventes" ? "block" : "none" }}>
          <M.Ventes db={db} save={save} profile={profile} cible={cible} preRempli={preRempli} onPreRempliConsomme={() => setPreRempli(null)}
            onTransformerEnDevis={(pseudoDevis) => { setDevisAReprendre(pseudoDevis); setTab("dimensionnement"); }} />
        </div>
      )}
      {ongletsVisites.commande && (isCommercial || isTechnicien) && (
        <div className="anim-ecran" style={{ display: tab === "commande" ? "block" : "none" }}>
          <M.NouvelleCommande db={db} save={save} profile={profile} preRempli={preRempli} onPreRempliConsomme={() => setPreRempli(null)} />
        </div>
      )}
      {ongletsVisites.commandes && !isCommercial && (
        <div className="anim-ecran" style={{ display: tab === "commandes" ? "block" : "none" }}>
          <M.CommandesRecues db={db} save={save} profile={profile} cible={cible} onValider={(boutique, panier, commercial, responsable, rabais, origineDevis, remisePct, client, tel, commandeId) => { setPreRempli({ boutique, panier, commercial, responsable, rabais, origineDevis, remise: remisePct, client, tel, commandeId }); setTab("ventes"); }} />
        </div>
      )}
      {ongletsVisites.dimensionnement && (
        <div className="anim-ecran" style={{ display: tab === "dimensionnement" ? "block" : "none" }}>
          <M.Dimensionnement db={db} profile={profile} save={save} cible={cible} devisAReprendre={devisAReprendre} onDevisRepriseConsomme={() => setDevisAReprendre(null)} onConvertirEnVente={(boutique, panier, remise, apporteur) => {
            if (isTechnicienBMI) { uAlert("Un compte Technicien BMI ne peut pas convertir un devis en vente. Transmettez le devis à un vendeur ou à l'administration."); return; }
            // 🤝 L'apporteur nommé dans le volet suit le panier jusqu'à 💰 Ventes
            // (29/09/2026). Une COMMANDE ne le porte pas : on le dit.
            if (apporteur && (isCommercial || isTechnicien)) uAlert(`🤝 L'apporteur ${apporteur.nom} ne suit pas une commande : envoyez plutôt le devis au client, c'est lui qui le garde jusqu'à l'encaissement.`);
            setPreRempli({ boutique, panier, remise, apporteur: apporteur || null });
            setTab((isCommercial || isTechnicien) ? "commande" : "ventes");
          }} />
        </div>
      )}
      {ongletsVisites.tous_devis && (
        <div className="anim-ecran" style={{ display: tab === "tous_devis" ? "block" : "none" }}>
          <M.TousLesDevis db={db} save={save} profile={profile} cible={cible} onModifierDevis={(devis, client, extra) => { setDevisAReprendre({ devis, client, ...(extra || {}) }); setTab("dimensionnement"); }}
            onEncaisserCommande={(pre) => { setPreRempli(pre); setTab("ventes"); }} />
        </div>
      )}
      {ongletsVisites.depenses && (
        <div className="anim-ecran" style={{ display: tab === "depenses" ? "block" : "none" }}>
          <M.Depenses db={db} save={save} profile={profile} cible={cible} />
        </div>
      )}
      {ongletsVisites.chez_comptable && (
        <div className="anim-ecran" style={{ display: tab === "chez_comptable" ? "block" : "none" }}>
          <M.ChezComptable db={db} save={save} profile={profile} />
        </div>
      )}
      {ongletsVisites.dettes && (
        <div className="anim-ecran" style={{ display: tab === "dettes" ? "block" : "none" }}>
          <M.Dettes db={db} save={save} profile={profile} cible={cible} />
        </div>
      )}
      {ongletsVisites.clients && (
        <div className="anim-ecran" style={{ display: tab === "clients" ? "block" : "none" }}>
          <M.Clients db={db} save={save} profile={profile} cible={cible} />
        </div>
      )}
      {ongletsVisites.nouveau_client && (
        <div className="anim-ecran" style={{ display: tab === "nouveau_client" ? "block" : "none" }}>
          <M.CreerClient db={db} save={save} profile={profile} />
        </div>
      )}
      {ongletsVisites.caisse && (
        <div className="anim-ecran" style={{ display: tab === "caisse" ? "block" : "none" }}>
          <M.Caisse db={db} save={save} profile={profile} cible={cible} onVoirDevis={ongletsAffichesRef.current.includes("tous_devis") ? (id, nom) => ouvrirDepuisRecherche("tous_devis", { ouvrir: id, recherche: nom }) : null} />
        </div>
      )}
      {ongletsVisites.stocks && (isAdmin || isMagasinier || isGerant || isComptable || isAssistant) && (
        <div className="anim-ecran" style={{ display: tab === "stocks" ? "block" : "none" }}>
          <M.Stocks db={db} save={save} profile={profile} cible={cible} />
        </div>
      )}
      {ongletsVisites.fournisseurs && (isAdmin || isGerant || isAssistant) && (
        <div className="anim-ecran" style={{ display: tab === "fournisseurs" ? "block" : "none" }}>
          <M.Fournisseurs db={db} save={save} profile={profile} />
        </div>
      )}
      {ongletsVisites.commerciaux && isAdmin && (
        <div className="anim-ecran" style={{ display: tab === "commerciaux" ? "block" : "none" }}>
          <M.Commerciaux db={db} save={save} profile={profile} />
        </div>
      )}
      {ongletsVisites.rentabilite && (isAdmin || isComptable) && (
        <div className="anim-ecran" style={{ display: tab === "rentabilite" ? "block" : "none" }}>
          <M.Rentabilite db={db} profile={profile} />
        </div>
      )}
      {ongletsVisites.salaires && isAdmin && (
        <div className="anim-ecran" style={{ display: tab === "salaires" ? "block" : "none" }}>
          <M.SalairesAdmin db={db} save={save} profile={profile} />
        </div>
      )}
      {ongletsVisites.users && isAdmin && (
        <div className="anim-ecran" style={{ display: tab === "users" ? "block" : "none" }}>
          <M.Users db={db} save={save} profile={profile} />
        </div>
      )}
      {ongletsVisites.historique && (isAdmin || isComptable) && (
        <div className="anim-ecran" style={{ display: tab === "historique" ? "block" : "none" }}>
          <M.Historique db={db} profile={profile} />
        </div>
      )}
      {ongletsVisites.commission && (jeSuisApporteur || aUnePrimeDeChantier || isTechnicienBMI || isRespCom || isCommercial || isTechnicien) && (
        <div className="anim-ecran" style={{ display: tab === "commission" ? "block" : "none" }}>
          <M.MaCommission db={db} profile={profile} />
        </div>
      )}
      {ongletsVisites.equipe && (isAdmin || isRespCom || isGerant || ((isCommercial || isTechnicien || isTechnicienBMI) && estChefEquipe(db, profile))) && (
        <div className="anim-ecran" style={{ display: tab === "equipe" ? "block" : "none" }}>
          <M.MonEquipe db={db} save={save} profile={profile} cible={cible} />
        </div>
      )}
      {ongletsVisites.taches && (isCommercial || isTechnicien || isTechnicienBMI || isRespCom || isGerant || isAssistant) && (
        <div className="anim-ecran" style={{ display: tab === "taches" ? "block" : "none" }}>
          <M.MesTaches db={db} save={save} profile={profile} />
        </div>
      )}
      {ongletsVisites.parc && (isAdmin || isCommercial || isTechnicien || isTechnicienBMI || isRespCom || isVendeur || isAssistant) && (
        <div className="anim-ecran" style={{ display: tab === "parc" ? "block" : "none" }}>
          <M.ClientsInstalles db={db} save={save} profile={profile} isAdmin={isAdmin} />
        </div>
      )}
      {ongletsVisites.travaux && (isAdmin || isGerant || isVendeur || isMagasinier) && (
        <div className="anim-ecran" style={{ display: tab === "travaux" ? "block" : "none" }}>
          <M.Travaux db={db} save={save} profile={profile} onFacturer={(pre) => { setPreRempli(pre); setTab("ventes"); }} />
        </div>
      )}
      {/* 🧰 Outillage — le registre du matériel de travail. Admin, magasinier,
          et le CHEF des techniciens (⭐), jamais un technicien ordinaire :
          celui qui prend l'outil ne s'enregistre pas lui-même. */}
      {ongletsVisites.outillage && (isAdmin || isMagasinier || isTechnicien || isTechnicienBMI) && (
        <div className="anim-ecran" style={{ display: tab === "outillage" ? "block" : "none" }}>
          <M.Outillage db={db} save={save} profile={profile} />
        </div>
      )}
      {/* 💰 Primes remises : le vendeur ET le gérant de la boutique (Timo,
          07/10/2026 : le gérant recevait la notification « Prime à payer »
          sans avoir l'onglet pour la payer). */}
      {ongletsVisites.primes_remises && (isVendeur || isGerant) && (
        <div className="anim-ecran" style={{ display: tab === "primes_remises" ? "block" : "none" }}>
          <M.PrimesRemises db={db} save={save} profile={profile} />
        </div>
      )}
      {/* 📅 Rendez-vous (12/10/2026) : tout le personnel, jamais un client. */}
      {ongletsVisites.rendez_vous && !isClient && (
        <div className="anim-ecran" style={{ display: tab === "rendez_vous" ? "block" : "none" }}>
          <M.RendezVous db={db} save={save} profile={profile} preRempli={rdvPreRempli} onPreRempliLu={() => setRdvPreRempli(null)} />
        </div>
      )}
      {/* 📑 AO — appels d'offres (15/12/2026) : les administrateurs seuls. */}
      {ongletsVisites.appels_offres && isAdmin && (
        <div className="anim-ecran" style={{ display: tab === "appels_offres" ? "block" : "none" }}>
          <M.AppelsOffres db={db} save={save} profile={profile} />
        </div>
      )}
      {ongletsVisites.argent_recu && aDeLArgentRecu && (
        <div className="anim-ecran" style={{ display: tab === "argent_recu" ? "block" : "none" }}>
          <M.ArgentRecu db={db} save={save} profile={profile} />
        </div>
      )}
      {ongletsVisites.primes_recues && ROLES_PRIMES_RECUES.includes(profile.role) && (
        <div className="anim-ecran" style={{ display: tab === "primes_recues" ? "block" : "none" }}>
          <M.PrimesRecues db={db} profile={profile} />
        </div>
      )}
      {ongletsVisites.contrats && (isAdmin || isRespCom || isCommercial || isTechnicien || isTechnicienBMI || isGerant || isVendeur) && (
        <div className="anim-ecran" style={{ display: tab === "contrats" ? "block" : "none" }}>
          <M.ContratsInstallation db={db} save={save} profile={profile} />
        </div>
      )}
      {ongletsVisites.mes_contrats && isClient && (
        <div className="anim-ecran" style={{ display: tab === "mes_contrats" ? "block" : "none" }}>
          <M.ContratsInstallation db={db} save={save} profile={profile} />
        </div>
      )}
      {ongletsVisites.messages && (
        <div className="anim-ecran" style={{ display: tab === "messages" ? "block" : "none" }}>
          <M.Messagerie db={db} save={save} profile={profile} cible={cible} />
        </div>
      )}
      {ongletsVisites.whatsapp && (
        <div className="anim-ecran" style={{ display: tab === "whatsapp" ? "block" : "none" }}>
          <M.Whatsapp db={db} save={save} profile={profile} cible={cible} />
        </div>
      )}
      {ongletsVisites.ravitaillement && profile.boutique && (
        <div className="anim-ecran" style={{ display: tab === "ravitaillement" ? "block" : "none" }}>
          <M.DemandeRavitaillement db={db} save={save} profile={profile} boutique={profile.boutique} marquerVues />
        </div>
      )}
      {ongletsVisites.transfert && profile.boutique && (
        <div className="anim-ecran" style={{ display: tab === "transfert" ? "block" : "none" }}>
          <M.DemandesTransfertRecues db={db} save={save} profile={profile} boutique={profile.boutique} />
        </div>
      )}
      {ongletsVisites.salaire && SALARIES.includes(profile.role) && (
        <div className="anim-ecran" style={{ display: tab === "salaire" ? "block" : "none" }}>
          <M.Salaire db={db} save={save} profile={profile} />
        </div>
      )}
      {ongletsVisites.espace_client && isClient && (
        <div className="anim-ecran" style={{ display: tab === "espace_client" ? "block" : "none" }}>
          <M.EspaceClient db={db} profile={profile} save={save} setTab={setTab} />
        </div>
      )}
      {ongletsVisites.mes_donnees && isClient && (
        <div className="anim-ecran" style={{ display: tab === "mes_donnees" ? "block" : "none" }}>
          <M.MesDonnees db={db} profile={profile} />
        </div>
      )}
      {ongletsVisites.prospects && (isAdmin || isCommercial || isTechnicien || isTechnicienBMI || isRespCom) && (
        <div className="anim-ecran" style={{ display: tab === "prospects" ? "block" : "none" }}>
          <M.Prospects db={db} save={save} profile={profile} isAdmin={isAdmin} cible={cible}
            onPreparerDevis={(pseudoDevis) => { setDevisAReprendre(pseudoDevis); setTab("dimensionnement"); }}
            onPlanifierVisite={(prospect) => { setRdvPreRempli({ prospect }); setTab("rendez_vous"); }}
            onVoirDevis={() => setTab("tous_devis")} />
        </div>
      )}
      {ongletsVisites.parametres && isAdmin && (
        <div className="anim-ecran" style={{ display: tab === "parametres" ? "block" : "none" }}>
          <M.Parametres db={db} save={save} setDb={setDb} profile={profile} dossierAuto={dossierAuto} setDossierAuto={setDossierAuto} dernierAuto={dernierAuto} />
        </div>
      )}
    </>
  );

  // Le nom de l'écran ouvert, écrit UNE fois (en haut, ou à droite de la colonne d'icônes).
  const barreTitre = (
          <div data-titre-ecran className="flex items-center gap-3 bg-white border-b border-slate-200 px-2 sm:px-4 lg:px-6 py-2.5 sticky top-0 z-20 shadow-sm" style={enTeteUnique ? { top: hautEnTete } : undefined}>
            {/* 📌 Téléphone : le bouton ☰ (Timo, 08/11/2026 : « menu classique en
                3 tirets », en haut à gauche, « oui avec le point rouge »). */}
            {modeColonne && !enSortie && (
              <button type="button" data-bouton-colonne onClick={ouvrirColonne} aria-label="Ouvrir les icônes" title="Ouvrir les icônes"
                className="lg:hidden relative shrink-0 -ml-4 w-14 h-11 inline-flex items-center justify-center rounded-r-2xl border-[3px] border-l-0 border-slate-200 bg-gradient-to-b from-blue-500 to-blue-700 text-white shadow-md">
                <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" /></svg>
                {aQuelqueChoseEnAttente(tabsAutorises) && <span data-point-rouge className="absolute top-1 right-1.5 w-3 h-3 rounded-full bg-red-600 ring-2 ring-white" />}
              </button>
            )}
            {modeIcones && !enSortie && (
              <button type="button" onClick={allerAccueil} className="shrink-0 text-sky-700 text-sm font-semibold hover:underline" title="Retour à la page d'icônes">← Accueil</button>
            )}
            <div className="text-base lg:text-lg font-bold text-slate-800 truncate">{titreOnglet}</div>
          </div>
  );

  return (
    <>
    {verrouille && <EcranVerrou profile={profile} db={db} apparence={apparence} motif={motifVerrou} onDeverrouiller={deverrouiller}
      empreintePosee={!!empreinteDeLAppareil((db?.users || []).find((x) => x.id === profile?.id) || profile, idAppareil())}
      empreinteOuvrable={empreinteOuvreCeVerrou(motifVerrou, etatAuth.sessionPerdue)}
      onEmpreinte={deverrouillerParEmpreinte} onRetirerEmpreinte={retirerEmpreinteIci}
      onDeconnecter={async () => { await deconnexion(true); setVerrouille(false); }} />}
    {/* 👋 LE MOT D'INFORMATION — une seule fois, à la première ouverture.
        ⚠ JAMAIS par-dessus le verrou : quelqu'un qui doit taper son mot de
        passe n'a pas à lire un mot d'accueil d'abord. Il attend son tour. */}
    {!verrouille && (() => {
      const fiche = (db?.users || []).find((x) => x.id === profile?.id);
      let vuIci = false;
      try { vuIci = !!localStorage.getItem(CLE_VU_ICI + ":" + (profile?.id || "")); } catch { /* navigation privée */ }
      if (!motAMontrer(fiche, vuIci)) return null;
      return <MotInformation mot={motPour(fiche.role, dureeConservation(db))} onCompris={() => {
        // ⚠ On note D'ABORD dans le navigateur : un compte en LECTURE SEULE
        // (le comptable) ne persiste rien, et le mot reviendrait à chaque
        // ouverture — précisément ce qu'il ne faut pas.
        try { localStorage.setItem(CLE_VU_ICI + ":" + fiche.id, "1"); } catch { /* ignoré */ }
        // Puis sur la fiche, pour que ses AUTRES appareils le sachent aussi.
        // Sans libellé : lire un mot n'est pas un geste de gestion, il n'a
        // rien à faire dans le journal (comme la barre qu'on réarrange).
        save(marquerMotLu(dbRef.current, fiche.id, today()), "");
      }} />;
    })()}
    {/* ⚠ Le voile du verrou est un FRÈRE de ce cadre, jamais un enfant.
        Plus de flou (filter) sur ce cadre (Timo, 09/09/2026 : « le mot de
        passe ne s'écrit pas ») : la fenêtre de verrou couvre tout l'écran
        avec son fond, le flou ne se voyait pas et coûtait un redessin de
        toute l'application à chaque lettre tapée sur un PC modeste. */}
    <div className={`min-h-screen bg-slate-100${enTeteUnique ? "" : " lg:flex"}${verrouille ? " pointer-events-none select-none" : ""}`} aria-hidden={verrouille || undefined}>
      {syncInitiale && (
        <div className="fixed top-0 inset-x-0 z-[9999] bg-sky-800 text-white text-center text-sm font-semibold py-2 shadow-lg">
          ⏳ Synchronisation avec le serveur — les données arrivent…
        </div>
      )}
      {sessionAretablir && (
        <div className="fixed top-0 inset-x-0 z-[9998] bg-amber-500 text-slate-900 text-center text-sm font-semibold py-2 px-3 shadow-lg flex items-center justify-center gap-3 flex-wrap">
          <span>⚠ Votre session sécurisée a expiré. Vos saisies restent sur cet appareil.</span>
          <button onClick={() => verrouiller("session")} className="px-3 py-1 rounded-lg bg-slate-900 text-white text-xs font-bold hover:bg-slate-800">Rétablir</button>
        </div>
      )}
      <DialogHost />
      <InfobulleHost />
      <ExportHost />
      <PrintHost />
      {rechercheOuverte && (
        <RechercheGlobale
          db={db}
          profile={profile}
          onFermer={() => setRechercheOuverte(false)}
          onNaviguer={(t, c) => { ouvrirDepuisRecherche(t, c); setRechercheOuverte(false); }}
        />
      )}

      {/* 🧭 L'AFFICHAGE CHOISI (06/11/2026, « 1b, 2b ») : la page d'icônes, ou
          la BARRE D'ONGLETS — la première interface, d'office. */}
      {enTeteUnique ? (<>
      {/* ══ 🔲 LA PAGE D'ICÔNES (06/11/2026, Timo : « A2, B1, C1 », « 1 ») ══
          Plus de barre latérale ni de barre d'onglets : chaque onglet est une
          icône de la page d'accueil, et le LOGO BMI en haut à gauche y ramène
          (téléphone ET ordinateur). La touche retour d'Android ramène à
          l'écran d'avant (useRetourOnglets). Ce que la barre latérale portait
          (version, recherche, état de la synchronisation, boutique,
          Synchroniser, Se déconnecter) est dans l'en-tête, pour tous. */}
      <div className={`min-w-0 min-h-screen flex flex-col${surAccueil && fondPageIcones.classe ? ` ${fondPageIcones.classe}` : ""}`}
        style={surAccueil ? fondPageIcones.style : undefined}>
        <header ref={refEnTete} data-en-tete-unique data-garder-clair className="sticky top-0 z-30 bg-gradient-to-r from-slate-900 via-sky-950 to-sky-900 text-white shadow-md">
          <div className="px-2 sm:px-4 pt-3 pb-2 flex items-center gap-3 justify-between">
            <div className="flex items-center gap-3 min-w-0">
              {/* « B1 » : le logo ramène à la page d'icônes, depuis n'importe quel écran. */}
              <button type="button" data-logo-accueil onClick={allerAccueil} aria-label={modeColonne ? "Écran d'accueil" : "Accueil : toutes les icônes"}
                className="shrink-0 rounded-lg p-0.5 hover:bg-white/10" title={modeColonne ? "Revenir à l'écran habituel" : "Accueil — toutes les icônes"}>
                <img src={LOGO_CLAIR} alt="BMI Togo" className="h-10 w-auto" />
              </button>
              <div className="min-w-0">
                <div className="font-bold text-lg leading-tight truncate">BMI-GESTION SYSTÈME</div>
                <div className="text-xs text-slate-400 truncate flex items-center gap-2 flex-wrap">
                  {profile?.nom && <span className="font-bold text-orange-500 lg:hidden [text-shadow:0_0_6px_rgba(249,115,22,0.95),0_0_14px_rgba(249,115,22,0.6)]">{profile.nom}</span>}
                  <span>v{VERSION}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              {peutRegarderLaFormation && regardeFormation && (
                <span className="shrink-0 px-2 py-1 rounded-lg text-[10px] font-bold bg-violet-600 text-white"
                      title="Vous regardez l'espace d'entraînement. Pour en changer : ⚙ Paramètres.">
                  🎓 Formation
                </span>
              )}
              {nonLus > 0 && (
                <button onClick={() => setTab("messages")} className="shrink-0 inline-flex items-center gap-0.5 text-[10px] font-bold text-white bg-red-600 rounded-full px-1.5 py-0.5 animate-pulse" title={`${nonLus} message${nonLus > 1 ? "s" : ""} non lu${nonLus > 1 ? "s" : ""}`}>
                  💬 +{nonLus}
                </button>
              )}
              <PastilleAutresNotifs onglets={tabsAutorises} onOuvrir={setTab} />
              {/* 🕓 Timo (14/10/2026) : l'heure du serveur, à gauche de « Verrouiller » (ordinateur). */}
              <span className="hidden lg:inline"><HeureServeur sombre avecDate /></span>
              {/* Téléphone (Timo, 09/09/2026) : juste le cadenas, sur la ligne du titre. */}
              <button onClick={verrouiller} className="shrink-0 lg:hidden px-2 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-base leading-none" aria-label="Verrouiller la session" title="Verrouiller la session maintenant">🔐</button>
              {/* Ordinateur (capture Timo, 09/09/2026) : un bouton « Verrouiller », sans cadenas. */}
              <button onClick={verrouiller} className="hidden lg:inline-block px-3 py-1.5 rounded-lg bg-sky-700 text-white text-xs font-bold hover:bg-sky-600" title="Verrouiller la session maintenant (mot de passe pour reprendre)">Verrouiller</button>
            </div>
          </div>
          {/* Une seule ligne, qui défile sur le côté si l'écran est trop étroit —
              plutôt qu'un empilement désordonné quand tout ne tient pas. */}
          <div data-bandeau-butees={BANDEAU_A_BUTEES ? "oui" : undefined} className="relative px-2 sm:px-4 pt-1 pb-3 flex items-center gap-2 text-sm overflow-x-auto">
                        <button onClick={() => setRechercheOuverte(true)} className={`shrink-0 ${BARRE_RECHERCHE ? "lg:hidden" : ""} px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold`} aria-label="Rechercher">🔍{!BARRE_RECHERCHE && <span className="hidden lg:inline"> Rechercher…</span>}</button>
            {boutonAffichage("shrink-0 px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold whitespace-nowrap")}
            {saveStatus === "error" && <span className="shrink-0 text-xs text-red-400 whitespace-nowrap">⚠ Erreur locale</span>}
            <button onClick={load} disabled={syncEnCours} className="shrink-0 px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold disabled:opacity-70 whitespace-nowrap">
              <span className={`inline-block ${syncEnCours ? "animate-spin" : ""}`}>⟳</span> {syncEnCours ? "Synchronisation…" : "Synchroniser"}
            </button>
            {profile.boutique && <span className="shrink-0 hidden sm:flex lg:hidden items-center gap-2 text-slate-300"><Badge boutique={profile.boutique} /></span>}
            <button onClick={() => deconnexion(false)} title={sync.enAttente > 0 ? "Des opérations restent à envoyer — vous pouvez vous déconnecter : elles partiront à la prochaine connexion" : ""} className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${sync.enAttente > 0 ? "bg-amber-600 text-white opacity-90 hover:opacity-100" : "bg-slate-700 hover:bg-slate-600"}`}>{sync.enAttente > 0 ? `📤 ${sync.enAttente} à envoyer — se déconnecter` : "Se déconnecter"}</button>
            <span className="shrink-0 inline-flex items-center gap-1.5 whitespace-nowrap">
              {sync.enLigne && sync.supabaseOk
                ? <span className="text-xs font-semibold text-green-400 whitespace-nowrap"><span aria-hidden="true" className="inline-block w-2.5 h-2.5 rounded-full bg-green-500 mr-1.5 align-middle" />En ligne{sync.enAttente ? ` · ${sync.enAttente}` : ""}</span>
                : <span className="text-xs font-semibold text-amber-400 whitespace-nowrap">🔌 Hors ligne{sync.enAttente ? ` · ${sync.enAttente}` : ""}</span>}
            </span>
            {/* 🔍 Timo (21/11/2026) : la barre reste AU MILIEU (là où elle était), mais sur la ligne des boutons ; on tape dedans. */}
            {BARRE_RECHERCHE && <span data-barre-centree className="hidden lg:flex flex-1 min-w-0 justify-center xl:flex-none xl:absolute xl:left-1/2 xl:top-1/2 xl:-translate-x-1/2 xl:-translate-y-[calc(50%+4px)]"><BarreRecherche db={db} profile={profile} onNaviguer={(t, c) => ouvrirDepuisRecherche(t, c)} /></span>}
            {/* Timo (18/11/2026) : sur ordinateur, le nom et la boutique passent à droite de la ligne des boutons, sous « Verrouiller » et la date. */}
            <span data-nom-boutique-droite className="hidden lg:flex shrink-0 items-center gap-3 ml-auto">
              {profile?.nom && <span className="font-bold text-orange-500 text-sm [text-shadow:0_0_6px_rgba(249,115,22,0.95),0_0_14px_rgba(249,115,22,0.6)]">{profile.nom}</span>}
              {profile.boutique && <Badge boutique={profile.boutique} />}
            </span>
          </div>
        </header>

        {/* Le nom de l'écran ouvert (la page d'icônes n'en a pas : elle dit bonjour).
            📌 En colonne d'icônes, il est posé À DROITE de la colonne (Timo,
            08/11/2026 : « la colonne d'icônes devrait croiser le bandeau
            d'en-tête juste en bas de la loupe de recherche ») — voir plus bas. */}
        {!surAccueil && !modeColonne && barreTitre}

        {/* ⚠ LA LARGEUR DE TOUT L'ÉCRAN (Timo, 20/09/2026, capture de 💰 Ventes
            sur son XPS : « pourquoi ces marges des 2 côtés ? », puis « ces
            marges c'est sur ordinateur » — et « b »). C'était `max-w-6xl`,
            soit 1152 px : tout ce qui dépassait partait en marges égales, et
            la liste des ventes se tassait pendant qu'il y avait 300 px de
            blanc de chaque côté. Élargi à 1600 px.
            ⚠ Le TÉLÉPHONE n'est pas concerné, par construction : son écran
            fait moins que la limite, elle ne l'a donc jamais rogné — ni avant,
            ni maintenant. La limite reste, pour qu'un formulaire à quatre
            colonnes ne s'étale pas sur un moniteur de 2560 px.
            ⚠ Ici `max-w-*` COMMANDE (c'est un bloc) — le piège du § 5 ne vaut
            que pour les champs de saisie. Le banc MESURE la largeur obtenue
            dans Chromium, il ne lit pas la classe. */}
        {modeColonne ? (
          <div className="flex-1 flex min-w-0">
            {/* 📌 Ordinateur : la colonne d'icônes toujours ouverte, à gauche,
                collée sous la ligne de la loupe (elle longe le nom de l'écran). */}
            {!enSortie && (
              <aside data-colonne-icones data-garder-clair className={`hidden lg:flex lg:flex-col w-24 shrink-0 ${classeColonneIcones} sticky top-0 h-screen`} style={{ ...styleColonneIcones, top: hautEnTete, height: `calc(100vh - ${hautEnTete}px)` }}>
                <ColonneIcones tabs={tabsAutorises} tab={tab} onChoisir={setTab} onReordonner={reordonnerOnglets} className="flex-1" clair={texteIconesClair} />
              </aside>
            )}
            <div data-droite-colonne className="flex-1 min-w-0 flex flex-col">
              {!surAccueil && barreTitre}
              <main className="flex-1 min-w-0 w-full max-w-[1600px] mx-auto px-2 sm:px-4 py-5">
                {contenu}
              </main>
            </div>
          </div>
        ) : (
        <main className="w-full max-w-[1600px] mx-auto px-2 sm:px-4 py-5">
          {contenu}
          {surAccueil && <div className="anim-ecran"><PageIcones tabs={tabsAutorises} onChoisir={setTab} onReordonner={reordonnerOnglets} nom={profile?.nom || ""} clair={texteIconesClair} /></div>}
        </main>
        )}
      </div>
      {/* 📌 Téléphone : les icônes sortent par-dessus l'écran, se replient
          après le choix, au toucher à côté, par ✕ ou par la touche retour. */}
      {modeColonne && colonneOuverte && !enSortie && (
        <div data-colonne-ouverte className="lg:hidden fixed inset-x-0 bottom-0 z-40" style={{ top: hautColonne }}>
          <div className="absolute inset-0 bg-black/40" onClick={() => setColonneOuverte(false)} />
          <aside data-garder-clair className={`absolute left-0 top-0 bottom-0 w-[72px] flex flex-col ${classeColonneIcones} shadow-2xl`} style={styleColonneIcones}>
            <ColonneIcones tabs={tabsAutorises} tab={tab} onChoisir={choisirDansLaColonne} onReordonner={reordonnerOnglets} className="flex-1" clair={texteIconesClair} />
          </aside>
          <button type="button" data-fermer-colonne onClick={() => setColonneOuverte(false)} aria-label="Replier les icônes"
            className="absolute left-[72px] top-3 w-14 h-11 inline-flex items-center justify-center rounded-r-2xl border-[3px] border-l-0 border-slate-200 bg-gradient-to-b from-blue-500 to-blue-700 text-white shadow-md">
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" /></svg>
          </button>
        </div>
      )}
      </>) : (<>
      {/* ══ Barre latérale professionnelle (grand écran) ══ */}
      <aside data-garder-clair className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-gradient-to-b from-slate-950 via-sky-950 to-slate-900 text-white h-screen sticky top-0">
        <div className="px-4 py-4 flex items-center gap-3 border-b border-white/10">
          {/* ⚠ Version CLAIRE, posée directement sur le menu — plus de plaque
              blanche. Le logo est déjà sans fond ; c'était `bg-white` qui lui
              collait ce carré. Voir LOGO_CLAIR dans lib/constants.js. */}
          <img src={LOGO_CLAIR} alt="BMI Togo" className="h-11 w-auto" />
          <div>
            <div className="font-bold leading-tight tracking-wide">BMI-GESTION SYSTÈME</div>
            <div className="text-[10px] text-sky-200/70 uppercase tracking-widest">v{VERSION} — Lomé, Togo</div>
          </div>
        </div>
        <div className="px-4 pt-3">
          <button onClick={() => setRechercheOuverte(true)} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-sm text-sky-100/80 text-left">
            🔍 Rechercher…
          </button>
        </div>
        {/* ⚠ Le sélecteur « Je regarde » est reparti dans ⚙ Paramètres
            (demande Timo, 29/08/2026 : « ramener le basculement dans les
            paramètres »). Il ne reste ici qu'un RAPPEL, sans bouton : on doit
            voir d'un coup d'œil dans quel espace on travaille, mais changer
            d'espace est un geste rare, qui n'a pas à occuper le menu de tous
            les écrans. La couleur violette dit déjà l'essentiel. */}
        {peutRegarderLaFormation && regardeFormation && (
          <div className="px-4 pt-3">
            <div className="rounded-lg bg-violet-600/30 border border-violet-400/40 px-2 py-1.5 text-[11px] font-bold text-violet-100 text-center">
              🎓 Vous regardez la FORMATION
            </div>
          </div>
        )}
        <OngletsDeplacables tabs={tabsAutorises} tab={enSortie ? ONGLET_ATTESTATION[0] : tab} onChoisir={setTab} onReordonner={reordonnerOnglets} sens="vertical" contenu={LibelleOnglet}
          className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5"
          classeBouton={(id, actif) => `w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold ${actif ? "bg-sky-700/60 text-white shadow-inner" : "text-sky-100/70 hover:bg-white/10 hover:text-white"}`} />
        <div className="px-4 py-3 border-t border-white/10 space-y-2">
          <BadgeSync sombre />
          {profile.boutique && <div className="text-xs text-sky-100 flex items-center gap-2"><Badge boutique={profile.boutique} /></div>}
          <div className="flex gap-2">
            <button onClick={load} disabled={syncEnCours} className="flex-1 px-2 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold disabled:opacity-70">
              <span className={`inline-block ${syncEnCours ? "animate-spin" : ""}`}>⟳</span> {syncEnCours ? "Synchronisation…" : "Synchroniser"}
            </button>
            <button onClick={() => deconnexion(false)} title={sync.enAttente > 0 ? "Des opérations restent à envoyer — vous pouvez vous déconnecter : elles partiront à la prochaine connexion" : ""} className={`flex-1 px-2 py-1.5 rounded-lg text-xs font-semibold ${sync.enAttente > 0 ? "bg-amber-500/30 text-amber-100 hover:bg-amber-500/40" : "bg-white/10 hover:bg-white/20"}`}>{sync.enAttente > 0 ? `📤 ${sync.enAttente} à envoyer — se déconnecter` : "Se déconnecter"}</button>
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        {/* ══ En-tête compact (petit écran) ══ */}
        <header data-garder-clair className="lg:hidden bg-gradient-to-r from-slate-900 via-sky-950 to-sky-900 text-white shadow-md">
          <div className="px-2 sm:px-4 pt-3 pb-2 flex items-center gap-3 justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <img src={LOGO_CLAIR} alt="BMI Togo" className="h-10 w-auto shrink-0" />
              <div className="min-w-0">
                <div className="font-bold text-lg leading-tight truncate">BMI-GESTION SYSTÈME</div>
                <div className="text-xs text-slate-400 truncate flex items-center gap-2 flex-wrap">
                  {profile?.nom && <span className="font-bold text-orange-500 lg:hidden [text-shadow:0_0_6px_rgba(249,115,22,0.95),0_0_14px_rgba(249,115,22,0.6)]">{profile.nom}</span>}
                  <span>v{VERSION}</span>
                </div>
              </div>
            </div>
            {peutRegarderLaFormation && regardeFormation && (
              <span className="shrink-0 px-2 py-1 rounded-lg text-[10px] font-bold bg-violet-600 text-white"
                    title="Vous regardez l'espace d'entraînement. Pour en changer : ⚙ Paramètres.">
                🎓 Formation
              </span>
            )}
            {nonLus > 0 && (
              <button onClick={() => setTab("messages")} className="shrink-0 inline-flex items-center gap-0.5 text-[10px] font-bold text-white bg-red-600 rounded-full px-1.5 py-0.5 animate-pulse" title={`${nonLus} message${nonLus > 1 ? "s" : ""} non lu${nonLus > 1 ? "s" : ""}`}>
                💬 +{nonLus}
              </button>
            )}
            <PastilleAutresNotifs onglets={tabsAutorises} onOuvrir={setTab} />
            {/* Téléphone (Timo, 09/09/2026) : juste le cadenas, sur la ligne du titre. */}
            <button onClick={verrouiller} className="shrink-0 px-2 py-1 rounded-lg bg-slate-700 hover:bg-slate-600 text-base leading-none" aria-label="Verrouiller la session" title="Verrouiller la session maintenant">🔐</button>
          </div>
          {/* Une seule ligne, qui défile sur le côté si l'écran est trop étroit —
              plutôt qu'un empilement désordonné quand tout ne tient pas. */}
          <div className="px-2 sm:px-4 pb-3 flex items-center gap-2 text-sm overflow-x-auto">
            <button onClick={() => setRechercheOuverte(true)} className="shrink-0 px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold" aria-label="Rechercher">🔍</button>
            {boutonAffichage("shrink-0 px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold whitespace-nowrap")}
            <span className="shrink-0 inline-flex items-center gap-1.5 whitespace-nowrap">
              {sync.enLigne && sync.supabaseOk
                ? <span className="text-xs font-semibold text-green-400 whitespace-nowrap"><span aria-hidden="true" className="inline-block w-2.5 h-2.5 rounded-full bg-green-500 mr-1.5 align-middle" />En ligne{sync.enAttente ? ` · ${sync.enAttente}` : ""}</span>
                : <span className="text-xs font-semibold text-amber-400 whitespace-nowrap">🔌 Hors ligne{sync.enAttente ? ` · ${sync.enAttente}` : ""}</span>}
            </span>
            {saveStatus === "error" && <span className="shrink-0 text-xs text-red-400 whitespace-nowrap">⚠ Erreur locale</span>}
            <button onClick={load} disabled={syncEnCours} className="shrink-0 px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold disabled:opacity-70 whitespace-nowrap">
              <span className={`inline-block ${syncEnCours ? "animate-spin" : ""}`}>⟳</span> {syncEnCours ? "Synchronisation…" : "Synchroniser"}
            </button>
            {profile.boutique && <span className="shrink-0 hidden sm:flex lg:hidden items-center gap-2 text-slate-300"><Badge boutique={profile.boutique} /></span>}
            <button onClick={() => deconnexion(false)} title={sync.enAttente > 0 ? "Des opérations restent à envoyer — vous pouvez vous déconnecter : elles partiront à la prochaine connexion" : ""} className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${sync.enAttente > 0 ? "bg-amber-600 text-white opacity-90 hover:opacity-100" : "bg-slate-700 hover:bg-slate-600"}`}>{sync.enAttente > 0 ? `📤 ${sync.enAttente} à envoyer — se déconnecter` : "Se déconnecter"}</button>
          </div>
          <OngletsDeplacables tabs={tabsAutorises} tab={enSortie ? ONGLET_ATTESTATION[0] : tab} onChoisir={setTab} onReordonner={reordonnerOnglets} sens="horizontal" contenu={LibelleOnglet}
            className="px-2 sm:px-4 flex gap-1 overflow-x-auto"
            classeBouton={(id, actif) => `px-3 py-2 text-sm font-semibold whitespace-nowrap rounded-t-lg ${actif ? "bg-slate-100 text-slate-900" : "text-slate-300 hover:text-white"}`} />
        </header>

        {/* ══ Barre supérieure (grand écran) ══ */}
        <div className="hidden lg:flex items-center justify-between bg-white border-b border-slate-200 px-6 py-3 sticky top-0 z-20 shadow-sm">
          <div className="text-lg font-bold text-slate-800">{titreOnglet}</div>
          <div className="flex items-center gap-4">
            {saveStatus === "error" && <span className="text-xs text-red-600 font-semibold">⚠ Erreur locale</span>}
            {/* ⚠ Capture Timo (09/09/2026) : plus de « En ligne / version / nom »
                ici (la barre latérale les garde) — un bouton « Verrouiller »,
                sans cadenas, qui pose le verrou tout de suite. */}
            {/* 🕓 Timo (14/10/2026) : l'heure du serveur, entre le nom de l'onglet et « Verrouiller ». */}
            <HeureServeur />
            {boutonAffichage("px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 whitespace-nowrap")}
            <button onClick={verrouiller} className="px-3 py-1.5 rounded-lg bg-sky-800 text-white text-xs font-bold hover:bg-sky-900" title="Verrouiller la session maintenant (mot de passe pour reprendre)">Verrouiller</button>
            <span className="text-xs text-slate-400">{dFR(today())}</span>
          </div>
        </div>

        {/* ⚠ LA LARGEUR DE TOUT L'ÉCRAN (Timo, 20/09/2026, capture de 💰 Ventes
            sur son XPS : « pourquoi ces marges des 2 côtés ? », puis « ces
            marges c'est sur ordinateur » — et « b »). C'était `max-w-6xl`,
            soit 1152 px : tout ce qui dépassait partait en marges égales, et
            la liste des ventes se tassait pendant qu'il y avait 300 px de
            blanc de chaque côté. Élargi à 1600 px.
            ⚠ Le TÉLÉPHONE n'est pas concerné, par construction : son écran
            fait moins que la limite, elle ne l'a donc jamais rogné — ni avant,
            ni maintenant. La limite reste, pour qu'un formulaire à quatre
            colonnes ne s'étale pas sur un moniteur de 2560 px.
            ⚠ Ici `max-w-*` COMMANDE (c'est un bloc) — le piège du § 5 ne vaut
            que pour les champs de saisie. Le banc MESURE la largeur obtenue
            dans Chromium, il ne lit pas la classe. */}
        <main className="w-full max-w-[1600px] mx-auto px-2 sm:px-4 py-5">
          {contenu}
        </main>
      </div>
      </>)}
    </div>
    </>
  );
}



function compterNonLus(db, profile) {
  const messages = db.messages || [];
  const groupes = db.groupes || [];
  return messages.filter((m) => {
    if (m.de_id === profile.id) return false;
    if ((m.lu_par || []).includes(profile.id)) return false;
    if (m.canal === "support") return peutVoirFilClient(profile, m.client_id, db);
    if (m.canal === "groupe") {
      if (profile.role === "admin") return true;
      const g = groupes.find((x) => x.id === m.groupe_id);
      return !!g && (g.membres || []).includes(profile.id);
    }
    return m.a_id === profile.id;
  }).length;
}

// Nombre de devis pas encore ouverts par cet utilisateur, dans la même
// visibilité que « Tous les devis » (l'admin et le resp. commercial voient
// tout ; les autres élaborateurs ne comptent que les leurs).
function compterNouveauxDevis(db, profile) {
  const voitTout = profile.role === "admin" || profile.role === "resp_commercial";
  // Même visibilité que l'écran, cloisonnement compris : sans cela, la
  // pastille rouge comptait les devis de l'autre espace — et pointait vers
  // une liste où ils n'apparaissent pas.
  const espace = espaceDuCompte(db, profile);
  return db.users
    .filter((u) => u.role === "client")
    .flatMap((u) => u.devis || [])
    .filter((d) => espace === undefined || !!d.formation === espace)
    .filter((d) => voitTout || d.par_id === profile.id)
    // 📁 Un devis classé sans suite est rangé : il n'appelle plus l'attention.
    .filter((d) => (d.statut || "") !== "sans_suite")
    .filter((d) => !(d.vu_par || []).includes(profile.id))
    .length;
}

// Commandes en attente de validation, dans la même visibilité que l'écran
// « Commandes reçues » (l'admin voit toutes les boutiques ; un gérant ou
// vendeur ne voit que la sienne, et seulement celles qui lui sont destinées).
function compterCommandesEnAttente(db, profile) {
  const isAdmin = profile.role === "admin";
  return (db.commandes || []).filter((c) =>
    c.statut === "en_attente" &&
    (isAdmin || c.boutique === profile.boutique) &&
    (isAdmin || !c.vendeur_cible || c.vendeur_cible === profile.nom)
  ).length
  // 🔧 Les acomptes de pose seule à encaisser dans SA boutique (29/09/2026) :
  // sans pastille, les 70 % attendraient sans que personne le sache.
  // L'administrateur n'a pas de boutique attitrée : il les voit dans l'écran.
  + (!isAdmin && profile.boutique
    ? posesAEncaisser(db.dettes, db.clients_installes, profile.boutique).filter((p) => p.etat.etape === "acompte").length
    : 0);
}

// Chantiers créés par le paiement d'un devis, mais jamais encore programmés —
// sans alerte, ils peuvent rester en dormance indéfiniment, personne ne
// pensant à revenir les vérifier. Seuls l'administrateur et le responsable
// commercial peuvent programmer : eux seuls voient cette pastille.
function compterChantiersAProgrammer(db, profile) {
  if (profile.role !== "admin" && profile.role !== "resp_commercial") return 0;
  return (db.clients_installes || []).filter((c) => c.a_programmer && !c.date_installation).length;
}
