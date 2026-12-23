// ============================================================
// lib/calculs.js — Fonctions de calcul métier pures (aucun JSX) :
// stocks, paie, crédit BMI, virements, notifications de sortie de
// caisse, prospects, parrainage, commissions, dettes/réservations,
// ravitaillement, apporteurs d'affaires, dépôts, droits/pouvoirs,
// tâches, config des onglets par rôle.
//
// Extrait de App.jsx (refactorisation) — copié tel quel.
// ============================================================
import { PERTES_PCT_DEFAUT } from "./pompes.js";
import { PRIX_RAIL_DEFAUT, LONGUEUR_RAIL_DEFAUT, prixRailDesBoutiques, longueurRailDesBoutiques } from "./choixSolaire.js";
import { uid, normPaiement, lignesVente, caVente, totalVente, montantRepris, rabaisImpute, fmt, today, dFR, prochainNumeroDette, memeContenu, nouveauMessage, nouvelleDepense, SYSTEME, numeroBulletin } from "./core";
import { choisirCanalAvis } from "../components/avisAuChoix";
import { envoiVirementSalaire, envoiPrimeInstallationPayee, envoiTacheAssignee, envoiTacheValidee, envoiNouveauContact } from "./whatsappModeles";
import { destinatairesNouveauContact, contactDepuisRef } from "./nouveauContact";
import { versEcran } from "./cibleNotification";
import { libelleRoleEmploye } from "./comptesClients";
import { mentionVirement, ficheParId } from "./banques";
import { SALARIES, MOYENS_ENCAISSEMENT, NOM_CAISSE_TERRAIN, NOM_CAISSE_TERRAIN_FORMATION, libelleCaisse, caisseDeVente, boutiqueDuDocument, estNomCaisseChantier } from "./constants";
import { mettreAuPanier } from "./panier";
import { TAUX_CNSS_SALARIE } from "./cnss";
import { uAlert, uConfirm, uPrompt, uChoix, demanderMoyenPaiement, demanderMois } from "../components/ui";
// ⚠ chiffresTel est IMPORTÉ ET réexporté — le piège « export { x } from »
// (voir CLAUDE.md) a été touché une TROISIÈME fois ici, le 29/08/2026 :
// compteClientPour l'appelait sans l'avoir importé, et seul le banc l'a vu.
import { chiffresTel, memeNumero, numeroComparable } from "./identiteClient";
import { estCompteFormation as estCompteFormationRegle } from "./espace";
import { clientsSansSuite, clientsSansActivite, dossierClient } from "./effacementClient";
// 🧰 Un outil perdu se rembourse. Pour un technicien à COMMISSION, il n'y a
// pas de salaire à amputer : la retenue se prend sur sa part d'installation.
import { modeRetenue, retenueSurPaiement, appliquerRetenues } from "./outillage";
import { fondsAVerser, critiqueSortieTiroir, DEST_DG, DEST_BANQUE } from "./versements";
import { PAYE_AVEC_DG } from "./validationDepenses";
import { maintenant, maintenantISO, maintenantMs } from "./horloge.js";
// ⚠ IMPORT **ET** RÉEXPORT — la deuxième fois que ce piège se présente le
// même jour. Un import ne rend pas la fonction disponible aux écrans qui
// importent depuis calculs.js : il faut le dire explicitement. La première
// fois, seul le banc l'a vu ; ici c'est la construction qui a refusé.
export { memeNumero, numeroComparable };

// ============ CALCULS ============
// ═══════════ LOT D (2.99.45) : INDEX PRÉCALCULÉS ═══════════
// Construit UNE FOIS par mise à jour des données (voir setDb dans App.jsx),
// au lieu de reparcourir TOUTES les ventes pour CHAQUE produit à CHAQUE
// rendu (Stocks passait de O(produits × ventes) à O(1) par produit, Équipe
// de plusieurs balayages complets par commercial à une simple lecture).
// `__index` n'est PAS une table : jamais sauvegardé (sauvegarderDiff ne
// parcourt que TABLES), jamais dans le fichier de secours (voir sauvegarde.js).
export function construireIndexDb(db) {
  const venduParProduit = new Map();
  const ventesParCommercial = new Map();
  // ⚠ Boutiques de formation (2.100.16) : leurs ventes ne doivent JAMAIS
  // compter dans la commission RÉELLE d'un commercial qui s'entraîne —
  // Supabase ne les isole pas physiquement, c'est à l'app de les exclure
  // ici, comme déjà fait pour le Tableau de bord (demande Timo, suite
  // audit après ajout de la boutique de formation).
  const boutiquesFormationSet = boutiquesFormation(db);
  for (const v of db.ventes || []) {
    for (const l of lignesVente(v)) {
      // 🏗 `au_chantier` (11/10/2026) : la vente d'un devis « avec installation »
      // ne sort pas le stock ; il sort par l'ACHAT POUR LE CHANTIER (ajustements).
      if (l.produit_id && !l.deja_sorti && !l.au_chantier) venduParProduit.set(l.produit_id, (venduParProduit.get(l.produit_id) || 0) + Number(l.qte || 0));
    }
    if (v.commercial && !boutiquesFormationSet.has(v.boutique)) {
      const liste = ventesParCommercial.get(v.commercial) || [];
      liste.push(v);
      ventesParCommercial.set(v.commercial, liste);
    }
  }
  const ajusteParProduit = new Map();
  for (const a of db.ajustements || []) {
    ajusteParProduit.set(a.produit_id, (ajusteParProduit.get(a.produit_id) || 0) + Number(a.qte || 0));
  }
  return { venduParProduit, ventesParCommercial, ajusteParProduit };
}

// Les ventes d'un commercial — via l'index quand il est là, sinon balayage
// (les tests unitaires et tout code recevant un db « nu » restent corrects).
// ⚠ Boutiques de formation (2.100.16-17) : source UNIQUE de vérité pour
// "quelles ventes comptent vraiment" — à utiliser PARTOUT où on calcule un
// total sur db.ventes (CA, commissions, dépenses liées...), plutôt que de
// reconstruire ce filtre à chaque écran (c'est justement l'absence de ce
// réflexe qui a laissé passer plusieurs trous : Dashboard "CA total" en
// tête, Rentabilité, Commission personnelle, Mon Équipe).
export const boutiquesFormation = (db) => new Set((db.boutiques || []).filter((b) => b.formation).map((b) => b.nom));
// L'espace (réel / formation) d'une boutique, à partir de son NOM — une
// boutique inconnue de la base (« Chez le comptable », un nom effacé) est
// traitée comme RÉELLE : le doute profite toujours aux vraies données.
export const estBoutiqueFormation = (db, nom) => !!(db.boutiques || []).find((b) => b.nom === nom)?.formation;

// ⚠ L'espace d'un COMPTE se lit EN DIRECT dans la base, jamais dans
// `profile` : le profil est figé à la connexion (voir App.jsx), si bien
// qu'une bascule formation ↔ réel décidée par l'admin ne prenait effet
// qu'à la reconnexion suivante — l'admin croyait la personne isolée alors
// qu'elle ne l'était pas encore. Même principe que droitsOffDe() plus bas.
// ⚠ LA BOUTIQUE RATTACHÉE FAIT FOI, quand il y en a une.
// Raison : la version 2.100.24 posait le drapeau `formation` sans déplacer
// le rattachement (c'est le défaut corrigé depuis — voir basculerFormation
// dans Utilisateurs.jsx). Un vendeur passé « en formation » à cette
// époque porte donc encore `formation: true` ET sa VRAIE boutique. Se
// fier au seul drapeau reviendrait, dès la mise à jour, à lui refuser
// toutes ses saisies alors qu'il travaille dans la vraie boutique : une
// panne, pas une protection.
//
// La boutique est de toute façon déjà la source de vérité de toute
// l'application (`boutique = profile.boutique || bq` dans chaque écran) :
// on ne fait ici que l'assumer. Un compte incohérent est donc traité selon
// l'endroit où il travaille RÉELLEMENT, et l'administrateur en est
// averti dans 👥 Utilisateurs (voir comptesEspaceIncoherent).
//
// Les comptes sans boutique (admin, commercial, technicien, responsable
// commercial, comptable, client) n'ont que le drapeau : il fait foi.
// ⚠ Depuis les notifications (13/09/2026), la règle vit dans lib/espace.js
// (lu aussi par le serveur, qui ne peut pas importer ce fichier) : on
// l'importe ET on la réexporte — jamais une copie.
export const estCompteFormation = estCompteFormationRegle;

// Les comptes dont le drapeau et la boutique se contredisent — héritage de
// la 2.100.24. Ils ne sont pas en panne (voir ci-dessus), mais leur
// bascule n'a jamais rien produit : l'administrateur doit la refaire pour
// qu'elle prenne effet.
// ⚠ SUPPRIMÉ EN 2.101.14 : adminsVoyantLesDeuxEspaces(db).
// Cette fonction listait les administrateurs qui traversaient encore le mur
// formation / réel, pour que l'administrateur principal puisse les
// cloisonner un par un. Depuis que voitLesDeuxEspaces() ne répond vrai que
// pour l'administrateur PRINCIPAL, cette liste est vide par construction :
// plus personne ne traverse, il n'y a donc plus rien à signaler ni à
// corriger. Le pouvoir « act_voir_tout » qu'elle interrogeait a disparu de
// ACTIONS_POUVOIR pour la même raison — il ne commandait plus rien.

// ⚠ RELEVÉ PAR TIMO (29/08/2026, capture des Paramètres) : « nous sommes
// dans les paramètres du RÉEL… toutes les boutiques et utilisateurs ne sont
// pas cloisonnés pour chaque espace ». Il voyait DFORMATION et AFORMATION
// dans la liste des boutiques alors que son sélecteur était sur « réel », et
// la même chose dans 👥 Utilisateurs.
//
// Ces deux écrans lisaient `db.boutiques` et `db.users` BRUTS. Le
// cloisonnement avait été posé partout où l'on compte de l'argent — pas dans
// les deux écrans d'administration, qui sont pourtant ceux où l'on se trompe
// le plus facilement de cible.
//
// La règle est la même que partout : la BOUTIQUE d'un compte prime sur son
// drapeau (estCompteFormation), et l'espace regardé décide.
// ---- Qui voit le fil « support » d'un client (💬 Messages) ----
// Venu de screens/Messagerie.jsx (13/09/2026) : la règle sert aussi aux
// notifications. L'admin toujours ; le technicien s'il est dans l'ÉQUIPE du
// chantier ; le commercial s'il en est l'apporteur (ou chef d'équipe d'une
// recrue apporteuse) ; le client lui-même.
export function peutVoirFilClient(moi, clientId, db) {
  if (moi.role === "admin") return true;
  const fiche = (db.clients_installes || []).find((c) => c.user_id === clientId);
  // ⚠ Audit du 29/08/2026 : TOUT technicien et TOUT chef d'équipe lisaient
  // les fils de TOUS les clients — noms, adresses, litiges. Or un technicien
  // intervient sur SES chantiers, pas sur tous. La restriction existait déjà
  // pour les commerciaux ; elle vaut désormais pour chacun selon son rôle
  // réel : le technicien s'il est dans l'ÉQUIPE du chantier, le commercial
  // s'il en est l'apporteur, le chef d'équipe si l'apporteur est une de ses
  // recrues.
  if (moi.role === "technicien" || moi.role === "technicien_bmi") {
    return !!fiche && ((fiche.equipe || []).some((e) => e.user_id === moi.id) || fiche.commercial === moi.nom);
  }
  if (moi.role === "commercial") {
    if (!fiche) return false;
    if (fiche.commercial === moi.nom) return true;
    if (moi.chef_equipe) {
      const recrues = (db.users || []).filter((u) => u.parrain_id === moi.id).map((u) => u.nom);
      return recrues.includes(fiche.commercial);
    }
    return false;
  }
  return moi.id === clientId; // le client lui-même
}

export const utilisateursDeLEspace = (db, profile, liste) => {
  const espace = espaceDuCompte(db, profile);
  return (liste || db.users || []).filter((u) => estCompteFormation(db, u) === espace);
};

export const comptesEspaceIncoherent = (db) =>
  (db.users || []).filter((u) => {
    if (!u.boutique || u.role === "client" || u.actif === false) return false;
    const b = (db.boutiques || []).find((x) => x.nom === u.boutique);
    return !!b && !!b.formation !== !!u.formation;
  });

// Qui a le droit de voir (et de toucher) les DEUX espaces à la fois :
// l'administrateur PRINCIPAL, et personne d'autre.
// ⚠ RÈGLE POSÉE PAR TIMO (26/08/2026), mot pour mot : « je suis le seul
// admin principal qui peut voir les 2 espaces à la fois. Le reste, soit tu
// es admin formation, soit admin réel ».
//
// Avant, la dérogation était accordée à TOUT compte administrateur, via le
// pouvoir act_voir_tout — actif par défaut. « Voir tout » voulait donc dire
// « voir les deux espaces », ce qui n'a jamais été l'intention : ce pouvoir
// sert à voir toutes les BOUTIQUES de son espace, pas à traverser le mur
// entre le réel et l'entraînement.
//
// Conséquence assumée, et c'est le fond de la demande : un administrateur
// autre que le principal appartient à UN espace et un seul. Il n'y voit que
// ses boutiques, n'y crée que ses données, et le verrou d'écriture — qui lui
// rendait la main jusqu'ici — s'applique désormais à lui comme à tout le
// monde.
export const voitLesDeuxEspaces = (db, profile) => estAdminPrincipal(db, profile);

// ⚠ Séparation formation/réel PAR COMPTE (demande Timo, suite au drapeau
// formation déjà posé sur les boutiques) : un compte marqué formation ne
// voit QUE les boutiques de formation, un compte réel ne voit QUE les
// vraies. Utilisée par BoutiqueTabs, remplace l'accès direct à db.boutiques
// dans TOUT sélecteur de boutique — sélecteur de vente, de caisse à débiter,
// de destination de transfert ou de ravitaillement.
// ============ « JE REGARDE LE RÉEL » ou « JE REGARDE L'ENTRAÎNEMENT » ============
//
// ⚠ DEMANDE TIMO (26/08/2026). Après la correction de la fuite, il a
// remarqué l'incohérence qui restait : « en gros même les boutiques
// formation dans stock n'apparaissent pas si je n'ai pas appuyé sur
// formation ? ». Non — le sélecteur ne commandait que deux écrans de
// synthèse ; partout ailleurs ses boutiques d'entraînement restaient
// mélangées aux vraies.
//
// Il devient donc UN SEUL RÉGLAGE, en haut de l'application, qui commande
// TOUS les écrans : onglets de boutique, listes, chiffres. En « Réels »,
// l'entraînement disparaît complètement ; en « Entraînement », on ne voit
// que lui.
//
// ⚠ IL NE CONCERNE QUE LES COMPTES QUI VOIENT DÉJÀ LES DEUX ESPACES —
// c'est-à-dire vous. Il ne donne AUCUN droit nouveau : il ne fait que
// choisir, dans ce qu'un compte a déjà le droit de voir, ce qu'il affiche.
// Un compte placé en formation n'est pas concerné : il reste en formation.
//
// ⚠ JAMAIS ACTIF AU DÉMARRAGE. On ne doit pas ouvrir l'application et lire
// des chiffres fictifs en les croyant vrais. Le réglage vit le temps de la
// session et repart toujours sur « Réels ».
//
// Même mécanisme que setColors (lib/core.js) : une valeur de module, posée
// par App.jsx, que tous les écrans consultent sans avoir à se la passer de
// main en main sur dix niveaux.
let regardeFormation = false;
export const setRegardeFormation = (v) => { regardeFormation = !!v; };
export const regardeLaFormation = () => regardeFormation;

// ---- LE RÉGLAGE, MÉMORISÉ PAR PERSONNE ----
// ⚠ Posé ICI et non dans App.jsx (29/08/2026) : depuis que le sélecteur vit
// dans ⚙ Paramètres, DEUX endroits l'écrivent. Deux copies de la même clé,
// c'est deux occasions de diverger — et une divergence, ici, ferait travailler
// quelqu'un dans un espace tout en lui en affichant un autre.
export const CLE_REGARDE = "bmi_regarde_formation";

export const lireEspaceRegarde = (idUtilisateur) => {
  if (!idUtilisateur) return false;
  try { return localStorage.getItem(`${CLE_REGARDE}:${idUtilisateur}`) === "1"; }
  catch { return false; }   // navigation privée : on repart du réel
};

export const memoriserEspaceRegarde = (idUtilisateur, v) => {
  if (!idUtilisateur) return;
  try { localStorage.setItem(`${CLE_REGARDE}:${idUtilisateur}`, v ? "1" : "0"); }
  catch { /* navigation privée */ }
};

// ⚠ CHANGER D'ESPACE RECHARGE LA PAGE (demande Timo, 29/08/2026) : « je
// préfère que le basculement actualise la page en même temps, plutôt que
// d'attendre 20 secondes ».
//
// Pourquoi c'était lent : les écrans déjà visités restent montés en veille
// (voir `ongletsVisites` dans App.jsx, choix fait pour que revenir sur un
// onglet soit instantané). Au basculement, ils ne se reconstruisaient qu'au
// fil des re-rendus — d'où l'impression que l'application traînait.
//
// Le rechargement est SANS RISQUE pour les données : tout ce qui n'est pas
// encore parti au serveur vit dans la file d'attente (IndexedDB, voir
// db.js), qui survit au rechargement et repart toute seule.
export const changerEspaceRegarde = (idUtilisateur, v) => {
  memoriserEspaceRegarde(idUtilisateur, v);
  setRegardeFormation(v);
  if (typeof window !== "undefined") window.location.reload();
};

export const boutiquesVisibles = (db, profile, liste) => {
  // ⚠ Un compte qui voit les deux espaces n'affiche plus les deux EN MÊME
  // TEMPS : il affiche celui qu'il regarde. C'est ce qui débarrasse les
  // onglets de boutique des boutiques d'entraînement quand on travaille.
  //
  // ⚠ MAIS L'ESPACE DU COMPTE PASSE AVANT LE RÉGLAGE. Un administrateur
  // PLACÉ en formation y reste, même si le réglage dit « réel » — sinon on
  // rouvrirait exactement la fuite corrigée une heure plus tôt, par une
  // autre porte. Le banc l'a attrapé à la première exécution.
  const monEspace = estCompteFormation(db, profile)
    ? true
    : (voitLesDeuxEspaces(db, profile) ? regardeFormation : false);
  // ⚠⚠ `liste` EST OBLIGATOIRE — mais un oubli ne doit plus coûter un ÉCRAN
  // BLANC (19/09/2026, capture Timo : un client se connectait et tombait sur
  // du blanc ; `undefined.filter` levait au rendu). Deux appels à deux
  // arguments s'étaient glissés dans l'application — et le banc EXIGEAIT la
  // forme fautive, parce qu'il lisait le TEXTE de l'appel au lieu de le faire
  // tourner. Le filet est ici ; le banc, lui, interdit désormais l'oubli.
  return (liste || []).filter((b) => !!b.formation === monEspace);
};

// ⚠ TROU TROUVÉ LE 25/08/2026, à la question de Timo « transfert entre
// boutique réel et formation possible ? ». Réponse mesurée : OUI, et pour
// SON compte.
//
// La cause est la même que celle de la présélection d'articles, corrigée le
// matin même : le code demandait « quelles boutiques ce compte a-t-il le
// droit de VOIR ? ». Comme l'administrateur principal voit les deux espaces
// (dérogation « tous »), toutes les boutiques lui étaient proposées comme
// destination — y compris celles d'entraînement. Et verifierEcritureEspace
// ne s'y oppose pas : il rend la main dès qu'un compte voit les deux espaces.
//
// Conséquence si le geste était fait : 3 batteries sortaient du stock RÉEL
// (donc de la valeur d'inventaire et des marges) et réapparaissaient dans une
// boutique d'entraînement. Aucune vente, aucune dépense, aucune trace
// comptable — de la marchandise qui s'évapore proprement.
//
// La bonne question n'est pas « qu'est-ce que ce compte peut voir » mais
// « OÙ VA LA MARCHANDISE ». Voir les deux espaces permet de travailler dans
// l'un puis dans l'autre ; jamais de les relier.
export const boutiquesDuMemeEspace = (db, profile, liste, boutique) => {
  const visibles = boutiquesVisibles(db, profile, liste);
  const depart = (db.boutiques || []).find((b) => b.nom === boutique);
  // Boutique de départ inconnue (écran ouvert pendant la synchronisation) :
  // on ne propose rien plutôt que n'importe quoi.
  if (!depart) return [];
  return visibles.filter((b) => !!b.formation === !!depart.formation);
};

// Le refus au moment du geste, en plus du filtrage de la liste. Une liste
// filtrée n'est qu'un AFFICHAGE : on a déjà vu (cloisonnement, lot 2) qu'un
// affichage ne protège rien dès qu'un autre chemin mène au même endroit.
// Renvoie un message si le mouvement traverse les deux espaces, sinon null.
export const refusMouvementEntreEspaces = (db, depart, arrivee) => {
  const a = (db.boutiques || []).find((b) => b.nom === depart);
  const z = (db.boutiques || []).find((b) => b.nom === arrivee);
  if (!a || !z) return null;
  if (!!a.formation === !!z.formation) return null;
  const nomEspace = (b) => (b.formation ? "entraînement" : "réel");
  return `🚫 Mouvement impossible : « ${depart} » est une boutique ${nomEspace(a)} et « ${arrivee} » une boutique ${nomEspace(z)}.\n\n`
    + `La marchandise réelle et celle d'entraînement ne doivent jamais se mélanger : sinon du stock réel disparaîtrait de votre inventaire sans aucune trace comptable.`;
};

// La boutique proposée par défaut à l'ouverture d'un écran.
// ⚠ Ne retombe JAMAIS sur db.boutiques[0] : c'était le repli historique de
// sept écrans, et il désignait la PREMIÈRE boutique de la base — donc une
// vraie — dès que la liste visible était vide (compte de formation avant
// qu'une boutique d'entraînement n'existe, ou l'inverse). La rangée
// d'onglets étant alors vide, rien ne signalait l'erreur, mais l'écran
// écrivait bel et bien dans la boutique de repli. On renvoie "" : chaque
// écran affiche alors <AucuneBoutique/> au lieu d'un formulaire piégé.
//
// ⚠ DEMANDE TIMO (25/08/2026) : « NE JAMAIS CHANGER DE BOUTIQUE APRÈS UNE
// SÉRIE D'ACTUALISATIONS DE LA PAGE ».
//
// Ce qui se passait : le choix de la boutique ne vivait QUE dans la mémoire
// vive de la page. Au moindre rechargement — F5, le bouton « Nouvelle
// version — recharger », un téléphone qui met l'application en veille, le
// redémarrage de l'application Windows — ce choix disparaissait et les
// écrans repartaient sur LA PREMIÈRE BOUTIQUE DE LA LISTE, en silence.
// L'utilisateur n'avait pas changé de boutique : l'application l'avait
// déplacé. C'est la cause du stock d'un magasin saisi dans un autre, et le
// même défaut touchait Ventes, Caisse, Dépenses et Dettes.
//
// La boutique choisie est donc mémorisée sur l'appareil, PAR COMPTE (deux
// personnes sur le même téléphone n'héritent pas de l'onglet l'une de
// l'autre), et retrouvée au rechargement.
const CLE_BOUTIQUE = "bmi_boutique";

// ⚠ UNE MÉMOIRE PAR ÉCRAN (choix de Timo, 25/08/2026 — « mémoire par écran
// c'est mieux »). La clé porte donc trois choses : le compte, et l'écran.
// Conséquence voulue : la boutique où vous encaissez (Ventes) et celle où
// vous rangez le stock (Stocks) sont deux réglages distincts, et aucun des
// deux ne bouge parce que vous avez travaillé dans l'autre.
//
// Un écran jamais utilisé n'a pas de mémoire : il ouvre sur la boutique par
// défaut, exactement comme avant.
const cleDe = (profile, ecran) => `${CLE_BOUTIQUE}:${profile.id}:${ecran || "general"}`;

// ⚠ Le stockage du navigateur n'existe pas partout où ce fichier est chargé
// (bancs d'essai sous Node, rendu hors navigateur). Toute lecture et toute
// écriture sont donc protégées : au pire on ne mémorise rien, on ne casse
// jamais rien.
export const boutiqueMemorisee = (profile, ecran) => {
  if (!profile?.id) return "";
  try { return localStorage.getItem(cleDe(profile, ecran)) || ""; }
  catch { return ""; }
};

export const memoriserBoutique = (profile, ecran, nom) => {
  if (!profile?.id || !nom) return;
  try { localStorage.setItem(cleDe(profile, ecran), String(nom)); }
  catch { /* navigation privée, stockage plein : sans conséquence */ }
};

// `options.ecran`    : quel écran demande — c'est lui qui a sa propre mémoire.
// `options.permises` : la liste dans laquelle la boutique doit se trouver.
//                      Par défaut les boutiques de vente — mais l'écran
//                      Stocks travaille AUSSI dans les magasins (dépôts) et
//                      doit pouvoir retrouver le sien.
export const boutiqueParDefaut = (db, profile, options = {}) => {
  const visibles = boutiquesVisibles(db, profile, options.permises || boutiquesVente(db));
  // ⚠ La boutique mémorisée ne court-circuite JAMAIS le cloisonnement ni la
  // liste autorisée : elle n'est retenue que si elle est encore visible pour
  // ce compte. Une boutique supprimée, ou une vraie boutique mémorisée avant
  // qu'un compte ne passe en formation, est simplement ignorée.
  const memo = boutiqueMemorisee(profile, options.ecran);
  if (memo && visibles.some((b) => b.nom === memo)) return memo;
  return visibles[0]?.nom || "";
};

// La boutique réellement retenue par un écran, à partir de celle que
// l'utilisateur a choisie (`choisie`, un état React).
//
// ⚠ Deux pièges, tous deux constatés en production :
//   1. `choisie` est initialisée UNE SEULE FOIS au premier montage, et les
//      écrans restent montés toute la session (2.98.99). Un écran ouvert
//      pendant la synchronisation d'ouverture — quand db.boutiques est
//      encore vide — gardait une valeur vide pour toujours.
//   2. `choisie` peut désigner une boutique qui N'EXISTE PLUS : supprimée
//      dans ⚙ Paramètres, ou effacée par une réinitialisation complète.
//      L'écran affichait alors son nom en en-tête comme si de rien
//      n'était, avec un stock vide et aucune explication.
// Dans les deux cas on retombe sur la boutique par défaut, recalculée à
// chaque rendu : l'écran se répare tout seul.
export const boutiqueRetenue = (db, profile, choisie, options = {}) => {
  if (profile?.boutique) return profile.boutique;
  const visibles = boutiquesVisibles(db, profile, db.boutiques || []);
  if (choisie && visibles.some((b) => b.nom === choisie)) return choisie;
  return boutiqueParDefaut(db, profile, options);
};

export const ventesReelles = (db) => {
  const f = boutiquesFormation(db);
  return (db.ventes || []).filter((v) => !f.has(v.boutique));
};
// Les dépenses, dettes et produits qui comptent VRAIMENT — mêmes pendants
// que ventesReelles(), à utiliser partout où un total global ou un export
// est calculé (c'est leur absence qui laissait « Total des dépenses », le
// capital dormant et le journal comptable compter l'entraînement).
// ⚠ Capture Timo (12/09/2026, « Rapport — stocks ») : « le rapport de stock
// doit être classé par boutique, par catégorie et par seuil ». UNE règle,
// pure : boutique, puis catégorie (sans accents ni majuscules), puis le plus
// URGENT d'abord (reste − seuil croissant : au seuil ou en dessous en tête),
// puis le nom. `stockDe(p)` rend le stock actuel de l'article.
export function trierPourRapportStocks(produits, stockDe) {
  const cle = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return [...(produits || [])].sort((a, b) =>
    cle(a.boutique).localeCompare(cle(b.boutique))
    || cle(a.categorie).localeCompare(cle(b.categorie))
    || ((Number(stockDe(a)) || 0) - (Number(a.seuil) || 0)) - ((Number(stockDe(b)) || 0) - (Number(b.seuil) || 0))
    || cle(a.nom).localeCompare(cle(b.nom)));
}

export const depensesReelles = (db) => {
  const f = boutiquesFormation(db);
  return (db.depenses || []).filter((d) => !f.has(d.boutique));
};
export const dettesReelles = (db) => {
  const f = boutiquesFormation(db);
  return (db.dettes || []).filter((d) => !f.has(d.boutique));
};
export const produitsReels = (db) => {
  const f = boutiquesFormation(db);
  return (db.produits || []).filter((p) => !f.has(p.boutique));
};
// Un chantier ne porte pas de boutique : elle se retrouve par la vente
// liée, à défaut par la dette (cas « pose seule »). Même chemin que
// imprimerPV() et que la réinitialisation de formation.
export const boutiqueDuChantier = (db, c) => {
  const vente = (db.ventes || []).find((v) => v.id === c.vente_id);
  if (vente) return vente.boutique;
  const dette = c.dette_id ? (db.dettes || []).find((d) => d.id === c.dette_id) : null;
  // Une fiche de 🛠 Travaux à crédit porte sa boutique elle-même (13/09/2026).
  return dette?.boutique || c.boutique;
};
// 🛠 Travaux à crédit (Timo, 13/09/2026) : « le jour où le client finit de
// payer, le travail quitte l'onglet pour rester dans Clients installés ».
// Soldé = facturé, et la dette (s'il y en a une) ne doit plus rien.
export const travauxSolde = (db, c) => {
  if (!c?.travaux || !c.vente_id) return false;
  if (!c.dette_id) return true;
  const d = (db.dettes || []).find((x) => x.id === c.dette_id);
  return !d || resteAPayer(d) === 0;
};
// ⚠ Les écrans de SYNTHÈSE (Tableau de bord, Rentabilité) excluaient la
// formation « en dur », sans jamais regarder QUI les consulte. Un compte
// marqué formation y voyait donc le vrai chiffre d'affaires de
// l'entreprise, ses dépenses et ses marges — le cloisonnement s'arrêtait
// à la porte de ces deux écrans.
//
// Renvoie un test à appliquer sur tout enregistrement portant une
// `boutique` : un compte de formation ne voit que SES chiffres, tous les
// autres (y compris l'admin principal) voient les vrais — c'est bien la
// vue « CA réel » qui est attendue là.
// ⚠ FUITE MESURÉE LE 26/08/2026, sur remarque de Timo (« un admin de
// formation, lui, voit clairement ces écrans »).
//
// L'ancienne règle disait : « si le compte est en formation ET qu'il ne voit
// pas les deux espaces, montre-lui la formation ; sinon, le réel ». Or TOUT
// compte administrateur voit les deux espaces — c'est le pouvoir
// act_voir_tout, actif par défaut. Un administrateur placé DANS la formation
// ne remplissait donc jamais la première condition et tombait dans le
// « sinon » : il voyait le CHIFFRE D'AFFAIRES, les dépenses, les dettes et
// les marges RÉELS de l'entreprise. Le vendeur stagiaire, lui, était
// correctement cloisonné — c'est ce qui rendait le défaut visible.
//
// LA RÈGLE CORRIGÉE : L'ESPACE DU COMPTE PRIME SUR SES POUVOIRS. Voir les
// deux espaces est une dérogation qui n'a de sens que pour quelqu'un qui
// travaille dans le RÉEL. Un compte placé dans la formation voit la
// formation, quels que soient ses galons — ils ne le sortent pas de son bac
// à sable.
//
// `voirFormation` : le sélecteur réservé à l'administrateur PRINCIPAL, qui
// lui permet de consulter volontairement les chiffres d'entraînement. Il
// n'est jamais actif par défaut — on ne doit pas ouvrir l'application et
// lire des chiffres fictifs en les croyant vrais.
export const filtreEspaceAffichage = (db, profile, voirFormation = regardeFormation) => {
  const f = boutiquesFormation(db);
  const enFormation = afficheChiffresFormation(db, profile, voirFormation);
  return (x) => (enFormation ? f.has(x?.boutique) : !f.has(x?.boutique));
};

// Vrai quand l'écran doit afficher les chiffres de l'ESPACE FORMATION.
export const afficheChiffresFormation = (db, profile, voirFormation = regardeFormation) =>
  estCompteFormation(db, profile) || (!!voirFormation && voitLesDeuxEspaces(db, profile));

export const chantiersReels = (db) => {
  const f = boutiquesFormation(db);
  return (db.clients_installes || []).filter((c) => !f.has(boutiqueDuChantier(db, c)));
};
// Les chantiers que le compte connecté a le droit de modifier — utilisé par
// les traitements de masse (réception automatique à J+7), qui écrivent tout
// en un seul save() et seraient refusés en bloc s'ils mélangeaient les deux
// espaces. Un chantier sans boutique identifiable reste traité par tous :
// il n'appartient à aucun espace, et le verrou le laisse passer.
// ⚠ Timo (15/09/2026) : « pourquoi pour moi elle rend tout alors que la règle
// est claire ?… même pour l'administrateur principal, ça ne devrait pas
// apparaître, sauf si je suis dans l'espace formation. »
// `chantiersDeMonEspace` dit ce qu'un compte a le DROIT D'ÉCRIRE (les
// traitements de masse s'en servent) : le principal peut écrire partout, donc
// elle rend tout pour lui. Ce n'est PAS ce qu'un écran doit AFFICHER — et
// c'était le cinquième défaut du même genre : « je vois les deux espaces » ne
// veut jamais dire « je les affiche ensemble ». Voici donc la règle
// d'AFFICHAGE, qui suit l'espace REGARDÉ, pour tout le monde y compris lui.
// Un chantier sans boutique identifiable suit l'espace regardé (règle du
// 14/09/2026, `espaceDuChantier`) : il reste donc visible.
export const chantiersDeLEspaceRegarde = (db, profile, voirFormation = undefined) => {
  const enFormation = voirFormation === undefined
    ? afficheChiffresFormation(db, profile)
    : afficheChiffresFormation(db, profile, voirFormation);
  return (db.clients_installes || []).filter((c) => {
    // La MARQUE de la fiche fait foi ; la boutique ne sert qu'aux anciennes.
    const marque = espaceDeLaFiche(c);
    if (marque !== null) return marque === enFormation;
    const b = boutiqueDuChantier(db, c);
    return !b || estBoutiqueFormation(db, b) === enFormation;
  });
};

// 📁 Les comptes clients SANS SUITE de l'espace regardé (30/09/2026) : un
// devis au moins, aucun validé, aucun achat. `archive` au bout de 30 jours,
// `effacable` (proposé, jamais automatique) un an plus tard.
// ⚠ LE MUR : les listes sont filtrées par l'espace regardé AVANT d'être
// remises à la règle pure — jamais db.users ni db.ventes en entier.
const comptesEtAchatsDeLEspace = (db, profile) => {
  const f = filtreEspaceAffichage(db, profile);
  return {
    comptes: utilisateursDeLEspace(db, profile),
    // Une vente à la corbeille aussi (01/11/2026) : devant un doute, elle protège.
    ventes: [...(db?.ventes || []), ...(db?.corbeille_ventes || [])].filter(f),
    // Une dette à la corbeille aussi (12/10/2026) : devant un doute, elle protège.
    dettes: [...(db?.dettes || []), ...(db?.corbeille_dettes || [])].filter(f),
    commandes: (db?.commandes || []).filter(f),
    // Un chantier à la corbeille porte encore le nom : devant un doute, il
    // protège le client (on n'archive pas quelqu'un qui a eu un chantier).
    chantiers: [...chantiersDeLEspaceRegarde(db, profile), ...(db?.corbeille_clients_installes || [])],
  };
};
export const clientsSansSuiteDeLEspace = (db, profile, aujourdhui = today()) =>
  clientsSansSuite(comptesEtAchatsDeLEspace(db, profile), aujourdhui);

// 🆕 Les comptes clients SANS ACTIVITÉ de l'espace regardé (05/10/2026) :
// aucun devis, aucun achat. Même mur, mêmes listes que les sans suite.
export const clientsSansActiviteDeLEspace = (db, profile) =>
  clientsSansActivite(comptesEtAchatsDeLEspace(db, profile));

// 🗂 LA FICHE D'UN CLIENT DANS 📋 CLIENTS (05/10/2026, Timo : « b, lance ») :
// tout ce qu'il a fait chez BMI dans TOUTES les boutiques de l'espace
// regardé. ⚠ UNE source : le dossier du droit d'accès (`dossierClient`),
// nourri des listes DÉJÀ filtrées par l'espace — jamais db.ventes en entier.
// Ni messages ni prospection : ils ont leurs propres règles de lecture.
export const ficheClientDeLEspace = (db, profile, cible) => {
  const f = filtreEspaceAffichage(db, profile);
  return dossierClient({
    comptes: utilisateursDeLEspace(db, profile),
    ventes: (db?.ventes || []).filter(f),
    dettes: (db?.dettes || []).filter(f),
    proformas: (db?.proformas || []).filter(f),
    commandes: (db?.commandes || []).filter(f),
    chantiers: chantiersDeLEspaceRegarde(db, profile),
    prospects: [], messages: [], audits: [],
  }, cible);
};

// Les identifiants des comptes ARCHIVÉS (pour les retirer d'une liste).
export const idsClientsArchives = (db, profile, aujourdhui = today()) =>
  new Set(clientsSansSuiteDeLEspace(db, profile, aujourdhui).filter((c) => c.archive).map((c) => c.compte.id));

// 🧲 LES COMPTES PROSPECTS (03/10/2026, Timo : « client reste pour les vrais
// clients qui ont payé un article ou validé un devis… oui lance, et oui pour
// la liste dans prospects »). Un prospect = un compte client SANS SUITE (un
// devis au moins, aucun validé, aucun achat) — LA règle de l'archivage,
// réutilisée, jamais recopiée. Rien n'est écrit : le compte reste un compte
// client (son espace, sa validation, sa signature ne bougent pas), et il
// devient client à la seconde où il valide ou achète.
// `archive` dit en plus s'il est déjà rangé (30 jours après son dernier devis).
export const idsComptesProspects = (db, profile, aujourdhui = today()) =>
  new Set(clientsSansSuiteDeLEspace(db, profile, aujourdhui).map((c) => c.compte.id));

// Ses devis, le plus récent d'abord, et ceux qu'a établis `profile`.
// `voitTout` (administrateur, resp. commercial, chef d'équipe) : tous.
// Sinon : seulement les comptes dont il a établi au moins un devis.
export const devisDuProspect = (compte) =>
  (compte?.devis || []).filter(Boolean).slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
export const prospectVisiblePour = (c, profile, voitTout) =>
  !!voitTout || devisDuProspect(c?.compte).some((d) => (d.par_id ? d.par_id === profile?.id : d.par === profile?.nom));

// Ce qu'un compte a le droit d'ÉCRIRE (traitements de masse : réception
// automatique à J+7…). Le principal écrit dans les deux espaces — c'est
// voulu. Pour AFFICHER, utiliser `chantiersDeLEspaceRegarde` ci-dessus.
export const chantiersDeMonEspace = (db, profile) => {
  if (voitLesDeuxEspaces(db, profile)) return db.clients_installes || [];
  const monEspace = estCompteFormation(db, profile);
  return (db.clients_installes || []).filter((c) => {
    const b = boutiqueDuChantier(db, c);
    return !b || estBoutiqueFormation(db, b) === monEspace;
  });
};

export const ventesDuCommercial = (db, nom) => {
  if (db.__index) return db.__index.ventesParCommercial.get(nom) || [];
  return ventesReelles(db).filter((v) => v.commercial === nom);
};

export const stockVendu = (db, pid) =>
  db.__index
    ? (db.__index.venduParProduit.get(pid) || 0)
    // `deja_sorti` (🛠 Travaux à crédit) : l'article a quitté le stock par un
    // ajustement au moment de la sortie ; la facture ne le ressort pas.
    : db.ventes.reduce((s, v) => s + lignesVente(v).filter((l) => l.produit_id === pid && !l.deja_sorti && !l.au_chantier).reduce((t, l) => t + Number(l.qte || 0), 0), 0);

export const stockAjuste = (db, pid) =>
  db.__index
    ? (db.__index.ajusteParProduit.get(pid) || 0)
    : (db.ajustements || []).filter((a) => a.produit_id === pid)
        .reduce((s, a) => s + Number(a.qte || 0), 0);

export const stockActuel = (db, p) =>
  Number(p.initial || 0) + Number(p.entrees || 0)
  - stockVendu(db, p.id) + stockAjuste(db, p.id);

// ============ RETOURS SOUS GARANTIE — ÉCHANGE D'UN ARTICLE DÉFECTUEUX ============
// Demande Timo (31/08/2026) : « comment faire pour que le système puisse
// sortir le produit sans être facturé, ou partiellement facturé — mais
// savoir que c'est suite à un retour, pas une vente classique ».
//
// TOUT PASSE PAR LES AJUSTEMENTS, JAMAIS PAR UNE VENTE :
//   • la sortie de l'article de remplacement est un ajustement NÉGATIF
//     (le stock vendable baisse) — donc AUCUN chiffre d'affaires, AUCUNE
//     commission, aucun reçu de vente ;
//   • l'article défectueux rendu entre dans un « stock SAV » à part —
//     un ajustement de quantité NULLE (qte: 0, le compte est dans
//     qte_sav) : il n'entre JAMAIS dans le stock vendable, personne ne
//     peut revendre un article en panne. De là, il finit « renvoyé au
//     fournisseur » (garantie fabricant) ou « au rebut » — les deux,
//     a tranché Timo ;
//   • si des frais sont facturés (déplacement du technicien,
//     main-d'œuvre, décote selon l'âge — ses trois cas), une DETTE
//     classique est créée pour CE montant-là et rien d'autre : elle suit
//     le circuit éprouvé des dettes (versements, échéancier, caisse).
//     Le montant est celui SAISI — jamais déduit du prix de l'article.
//
// Le tout est relié par une même référence (RET-…) et à la vente
// d'origine (vente_id) : on saura toujours que cette sortie est un
// retour. Le coût réel des garanties se mesure avec coutGarantie().
export const TYPE_ECHANGE_GARANTIE = "echange_garantie";
export const TYPE_RETOUR_DEFECTUEUX = "retour_defectueux";

// Construit les écritures d'un retour. Renvoie { erreur } si le geste est
// impossible, sinon { ajustements: [sortie, sav], dette|null, ref }.
// Fonction PURE : elle ne modifie rien, l'écran fait le save().
export const construireRetour = (db, vente, choix, profile) => {
  const { produit_id, qte, motif, montantFacture, detailFacture } = choix || {};
  const ligne = lignesVente(vente).find((l) => l.produit_id === produit_id && !l.hors_boutique);
  if (!ligne) return { erreur: "Cet article ne figure pas sur cette vente." };
  const n = Math.floor(Number(qte || 0));
  if (!(n >= 1 && n <= Number(ligne.qte || 0))) {
    return { erreur: `Quantité invalide : cette vente porte ${ligne.qte} exemplaire(s) de cet article.` };
  }
  if (!String(motif || "").trim()) return { erreur: "Indiquez le motif du retour (la panne constatée)." };
  const produit = (db.produits || []).find((p) => p.id === produit_id);
  if (!produit) return { erreur: "L'article n'existe plus dans le stock — impossible de préparer l'échange." };
  if (stockActuel(db, produit) < n) {
    return { erreur: `Stock insuffisant pour l'échange : il reste ${stockActuel(db, produit)} « ${produit.nom} » à ${produit.boutique}. Ravitaillez d'abord.` };
  }
  // ⚠ Le montant facturé est celui que l'administrateur SAISIT (déplacement,
  // main-d'œuvre, décote) — jamais calculé depuis le prix de l'article.
  const montant = Math.max(0, Math.round(Number(montantFacture || 0)));
  const ref = "RET-" + uid().slice(0, 8).toUpperCase();
  const sortie = {
    id: uid(), date: today(), produit_id, boutique: vente.boutique, qte: -n,
    type: TYPE_ECHANGE_GARANTIE, ref, vente_id: vente.id,
    motif: `Échange garantie (${ref}) — ${String(motif).trim()}`,
    par: profile?.nom || "?", autorise_par: profile?.nom || "?",
    // Le prix d'achat est photographié AU MOMENT de l'échange : c'est lui
    // qui mesure le coût de la garantie, même si le prix change ensuite.
    prix_achat: Number(produit.prix_achat || 0),
  };
  const sav = {
    id: uid(), date: today(), produit_id, boutique: vente.boutique,
    qte: 0, qte_sav: n, article: produit.nom,
    type: TYPE_RETOUR_DEFECTUEUX, statut: "en_sav", ref, vente_id: vente.id,
    motif: `Défectueux rendu — ${String(motif).trim()}`,
    par: profile?.nom || "?",
  };
  const dette = montant > 0 ? {
    id: uid(),
    client_user_id: compteClientPour(db, vente.tel, vente.client),
    numero: prochainNumeroDette(db, vente.boutique), date: today(),
    boutique: vente.boutique, client: vente.client || "", tel: vente.tel || "",
    motif: `SAV ${ref} — ${String(detailFacture || "frais d'échange").trim()}`,
    montant, paye: 0, paiements: [], par: profile?.nom || "?", retour_ref: ref,
  } : null;
  return { ajustements: [sortie, sav], dette, ref, produit };
};

// Les articles défectueux encore en attente de sort (renvoi ou rebut).
export const retoursEnSav = (db) => (db.ajustements || [])
  .filter((a) => a.type === TYPE_RETOUR_DEFECTUEUX && (a.statut || "en_sav") === "en_sav");

// Ce que les échanges sous garantie ont coûté (au prix d'achat photographié),
// sur une période. `filtre` = le filtre d'espace de l'écran appelant.
export const coutGarantie = (db, a, b, filtre = () => true) => (db.ajustements || [])
  .filter((x) => x.type === TYPE_ECHANGE_GARANTIE && filtre(x))
  .filter((x) => !a || !b || (x.date >= a && x.date <= b))
  .reduce((s, x) => s + (-Number(x.qte || 0)) * Number(x.prix_achat || 0), 0);

// ============ PAIE : calcul du net d'un mois + virements ============
// Un « virement » est un versement de salaire envoyé par l'administrateur.
// Il reste « en attente » tant que l'employé ne l'a pas confirmé (accepté).
export const virementsMois = (u, mois) => (u.virements || []).filter((v) => v.mois === mois);

// ============ CRÉDIT BMI (prêt accordé à un employé) ============
// Un employé demande un crédit ; l'admin approuve ou refuse.
// Remboursement : soit par retenue automatique sur salaire (échéancier),
// soit librement (versements saisis par l'admin).
export const totalRembourseCredit = (c) => (c.remboursements || []).reduce((s, r) => s + Number(r.montant || 0), 0);
export const resteCredit = (c) => Math.max(0, Number(c.montant_accorde || 0) - totalRembourseCredit(c));
export const creditsDe = (u) => u.credits || [];
export const creditsEnAttente = (u) => creditsDe(u).filter((c) => c.statut === "en_attente");
export const creditsEnCours = (u) => creditsDe(u).filter((c) => c.statut === "approuve" && resteCredit(c) > 0);

// Décale un mois "AAAA-MM" de k mois
export const moisPlus = (mois, k) => {
  const [a, m] = String(mois).split("-").map(Number);
  const d = new Date(a, m - 1 + k, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};

// Retenue de crédit prévue sur le salaire d'un mois donné
export const retenueCreditMois = (u, mois) =>
  creditsDe(u).filter((c) => c.statut === "approuve" || c.statut === "solde")
    .reduce((s, c) => s + (c.echeances || []).filter((e) => e.mois === mois).reduce((t, e) => t + Number(e.montant || 0), 0), 0);

// Marque les échéances du mois comme retenues (appelé quand l'admin verse le salaire)
export const appliquerRetenuesCredit = (u, mois, par) =>
  creditsDe(u).map((c) => {
    if (c.statut !== "approuve") return c;
    const dues = (c.echeances || []).filter((e) => e.mois === mois && !e.paye);
    if (!dues.length) return c;
    const total = dues.reduce((s, e) => s + Number(e.montant || 0), 0);
    const echeances = (c.echeances || []).map((e) => (e.mois === mois && !e.paye ? { ...e, paye: true, date_paiement: today() } : e));
    const remboursements = [...(c.remboursements || []), { date: today(), montant: total, par, source: "salaire", note: `Retenue sur salaire ${libelleMoisFR(mois)}` }];
    const rembourse = remboursements.reduce((s, r) => s + Number(r.montant || 0), 0);
    const solde = Number(c.montant_accorde || 0) - rembourse <= 0;
    return { ...c, echeances, remboursements, statut: solde ? "solde" : "approuve", date_solde: solde ? today() : c.date_solde };
  });

// ⚠ UNE RETENUE DÉJÀ MARQUÉE SUR UN MOIS QU'AUCUN PAIEMENT DE CE MOIS N'A
// FAITE (Timo, 07/11/2026, crédit d'ANGELE : la retenue du salaire de
// septembre avait été rangée sous « octobre » ; au paiement d'octobre, la
// retenue s'affichait dans le détail mais rien n'était noté sur le crédit).
// Rend { montant, dates } quand l'échéance du mois est déjà cochée sans qu'un
// virement de CE mois porte la retenue ; null sinon (une deuxième paie du même
// mois, après une première qui a retenu, est le cas normal : rien à dire).
export function retenueSansPaiementDuMois(u, mois) {
  const prises = creditsDe(u).filter((c) => c.statut === "approuve" || c.statut === "solde")
    .flatMap((c) => (c.echeances || []).filter((e) => e.mois === mois && e.paye));
  const montant = prises.reduce((s, e) => s + Number(e.montant || 0), 0);
  if (!(montant > 0)) return null;
  const parUnPaiement = (u.virements || []).filter((v) => v.mois === mois).reduce((s, v) => s + Number(v.retenue_credit || 0), 0);
  if (parUnPaiement >= montant) return null;
  return { montant: montant - parUnPaiement, dates: [...new Set(prises.map((e) => e.date_paiement).filter(Boolean))] };
}
export const phraseRetenueSansPaiement = (r, mois) => r
  ? `⚠ ATTENTION : la retenue crédit BMI de ${fmt(r.montant)} pour ${libelleMoisFR(mois)} est déjà marquée comme prise${r.dates.length ? ` (le ${r.dates.map(dFR).join(", ")})` : ""}, mais aucun paiement de salaire de ${libelleMoisFR(mois)} ne l'a faite. Ce paiement ne notera RIEN de plus sur le crédit : si cette retenue appartient en réalité à un autre mois, ne payez pas — faites corriger le crédit d'abord.`
  : "";

// ⚠⚠ UN CRÉDIT D'AVANT L'APPLICATION (Timo, 03/10/2026 : « en réalité
// c'était un ancien crédit dont il restait 400 mil… on n'avait pas l'app en
// ce moment » → « lance 1 et 2 »). Accorder un crédit écrit une dépense
// « Prêt au personnel » datée du jour : pour un prêt remis AVANT
// l'application, c'est une sortie de caisse qui n'a jamais eu lieu.
// - Enregistrer un crédit d'avant : on saisit ce qui RESTE dû — aucune
//   dépense, aucune caisse, la marque `anterieur` le dit.
// - Corriger un crédit déjà accordé par erreur : sa dépense part, le crédit
//   et ses échéances restent — seulement s'il n'a AUCUN remboursement (un
//   remboursement a pu être retenu sur un salaire déjà versé).
export const echeancesCredit = (montant, mensualites, depart) => {
  const n = Math.max(1, Math.min(36, Number(mensualites) || 1));
  const part = Math.round(Number(montant) / n);
  return Array.from({ length: n }, (_, i) => ({ mois: moisPlus(String(depart).trim(), i), montant: i === n - 1 ? Number(montant) - part * (n - 1) : part, paye: false }));
};

export function construireCreditAnterieur({ reste, mode, mensualites, depart, motif, note }, profile, aujourdhui) {
  const montant = Number(reste);
  if (!(montant > 0)) return { refus: "Indiquez ce qui reste dû, supérieur à zéro." };
  const salaire = mode === "salaire";
  // Le format du mois est vérifié par demanderMois (ui.jsx), la seule règle de saisie d'un mois.
  if (salaire && !String(depart || "").trim()) return { refus: "Indiquez le premier mois de retenue." };
  const echeances = salaire ? echeancesCredit(montant, mensualites, depart) : [];
  return {
    credit: {
      id: uid(), date_demande: aujourdhui, montant_demande: montant, motif: String(motif || "").trim() || "Crédit d'avant l'application",
      mode: salaire ? "salaire" : "libre", mensualites: echeances.length, statut: "approuve", montant_accorde: montant,
      echeances, remboursements: [], commentaire: String(note || "").trim(), date_decision: aujourdhui, decide_par: profile.nom,
      anterieur: { le: aujourdhui, par: profile.nom },
    },
  };
}

// La dépense écrite à l'approbation (auto « credit »), si elle existe encore.
export const depenseDuCredit = (depenses, credit) =>
  (depenses || []).find((d) => d.auto === "credit" && d.credit_id === credit?.id) || null;

export function critiqueCreditAnterieur(credit, depenses) {
  if (!credit) return "Ce crédit est introuvable.";
  if (credit.anterieur) return "Ce crédit est déjà marqué comme datant d'avant l'application.";
  if (credit.statut !== "approuve") return "Seul un crédit accordé peut être corrigé ainsi.";
  // 03/10/2026 : une RETENUE SUR SALAIRE ne bloque plus — l'argent du salaire a
  // vraiment été retenu, la sortie du prêt n'en devient pas plus vraie. Seul un
  // versement en caisse (« + Remboursement », peut-être réel) ferme la porte.
  const verses = (credit.remboursements || []).filter((r) => r.source !== "salaire");
  if (verses.length > 0) return `Ce crédit a déjà un remboursement versé en caisse (${fmt(verses.reduce((x, r) => x + Number(r.montant || 0), 0))}) : il ne se corrige plus ici. S'il s'agit d'une erreur de saisie, l'administrateur principal peut « Retirer ce crédit ».`;
  if (!depenseDuCredit(depenses, credit)) return "La sortie de caisse de ce crédit est introuvable : rien à retirer.";
  return "";
}

// 🗑 RETIRER UN CRÉDIT SAISI PAR ERREUR (Timo, 03/10/2026, « oui, répare » —
// les trois crédits d'ANGELE). Ses lignes d'argent : la sortie du prêt
// (auto « credit ») et ses remboursements versés en caisse (auto
// « remboursement »), où qu'ils aient été encaissés. Les RETENUES SUR SALAIRE
// (auto « retenue ») n'en font pas partie : elles vont avec le salaire payé.
export const lignesDuCredit = (depenses, credit) =>
  (depenses || []).filter((d) => credit && d.credit_id === credit.id && (d.auto === "credit" || d.auto === "remboursement"));
export function critiqueRetraitCredit(credit, motif) {
  if (!credit) return "Ce crédit est introuvable.";
  if (!String(motif || "").trim()) return "Le motif est obligatoire : un crédit retiré doit s'expliquer.";
  return "";
}
export const retenuesSalaireDuCredit = (credit) =>
  (credit?.remboursements || []).filter((r) => r.source === "salaire").reduce((x, r) => x + Number(r.montant || 0), 0);

// ↪ UNE RETENUE DÉJÀ FAITE SE RATTACHE À UN CRÉDIT (03/10/2026 — défaut de
// « 🗑 Retirer » : en retirant le crédit de 400 000 F d'ANGELE, la retenue
// d'octobre partait avec lui ; le bulletin ne la voyait plus et annonçait
// « reste à percevoir 25 000 F »). Le crédit qui la reçoit garde son RESTE DÛ
// tel quel (il a été saisi par l'administrateur, c'est lui la vérité) : le
// montant accordé monte d'autant, l'échéance du mois est marquée retenue.
export function rattacherRetenues(credit, retenues, par, aujourdhui) {
  const total = (retenues || []).reduce((x, r) => x + Number(r.montant || 0), 0);
  if (!credit || total <= 0) return credit;
  const echeances = [...(credit.echeances || []), ...retenues.map((r) => ({ mois: r.mois, montant: Number(r.montant), paye: true, date_paiement: r.date || aujourdhui }))]
    .sort((a, b) => String(a.mois).localeCompare(String(b.mois)));
  const remboursements = [...(credit.remboursements || []), ...retenues.map((r) => ({ date: r.date || aujourdhui, montant: Number(r.montant), par, source: "salaire", note: `Retenue sur salaire ${libelleMoisFR(r.mois)} (rattachée)` }))];
  return { ...credit, montant_accorde: Number(credit.montant_accorde || 0) + total, echeances, remboursements };
}
// Les retenues PRISES par un crédit (ses échéances déjà retenues sur salaire).
export const retenuesPrises = (credit) =>
  (credit?.echeances || []).filter((e) => e.paye).map((e) => ({ mois: e.mois, montant: Number(e.montant || 0), date: e.date_paiement }));
// Les retenues sur salaire écrites en caisse qu'AUCUN crédit ne porte plus.
export function retenuesOrphelines(u, depenses) {
  const portes = new Set(creditsDe(u).flatMap((c) => (c.echeances || []).filter((e) => e.paye).map((e) => e.mois)));
  return (depenses || []).filter((d) => d.auto === "retenue" && d.user_id === u?.id && Number(d.montant) < 0)
    .map((d) => ({ id: d.id, mois: d.mois || String(d.date || "").slice(0, 7), montant: -Number(d.montant), date: d.date }))
    .filter((r) => r.mois && !portes.has(r.mois));
}

export const marquerCreditAnterieur = (credit, profile, aujourdhui) =>
  ({ ...credit, anterieur: { le: aujourdhui, par: profile.nom, corrige: true }, boutique: undefined });

// Caisse « hors boutique » confiée au comptable — c'est un bac UNIQUE et
// bien réel (onglet « Chez le comptable ») : il n'a pas d'équivalent
// d'entraînement, et n'est donc jamais proposé à un compte de formation.
export const NOM_CAISSE_COMPTABLE = "Chez le comptable";

// Boutique dont la caisse supporte la sortie d'argent (salaire, prêt, commission…)
// Choix STRICT parmi les boutiques de vente (jamais un dépôt, qui n'a pas de
// caisse) + l'option « Chez le comptable » — jamais de texte libre, pour ne
// plus jamais risquer une boutique mal orthographiée ou inventée.
// ⚠ Cloisonnement : la liste passe par boutiquesVisibles(). Sans ce filtre,
// ce sélecteur — partagé par TOUS les paiements (commissions, primes,
// salaires, virements, fournisseurs, CNSS) — proposait les vraies boutiques
// à un compte de formation : une sortie de caisse d'entraînement creusait
// alors un trou dans une caisse réelle, et prévenait ses vrais vendeurs.
// `opts.payeIci` (07/10/2026, Timo « a ») : la caisse où le CLIENT a payé —
// proposée EN PREMIER et nommée dans la question (part d'installation). On
// propose, on ne choisit jamais à sa place ; une caisse qui n'est pas dans la
// liste (TERRAIN, autre espace) est seulement dite.
export async function choisirBoutiqueDebitG(db, u, titre, profile, opts = {}) {
  const noms = boutiquesVisibles(db, profile, boutiquesVente(db)).map((b) => b.nom);
  // Le comptable ne tient qu'une seule caisse, RÉELLE, sans équivalent
  // d'entraînement. On ne la propose donc que si l'on travaille dans le réel.
  // ⚠ La condition regardait l'espace du COMPTE (« estCompteFormation »), pas
  // celui qu'on REGARDE : l'administrateur principal se la voyait proposer
  // même en formation, et une dépense d'entraînement pouvait débiter la vraie
  // caisse du comptable — que le verrou de cloisonnement laisse passer,
  // justement parce qu'elle n'a pas de jumelle (relevé le 29/08/2026).
  // 🏗 `opts.avecDepotChantier` (14/10/2026, Timo : « pourquoi le dépôt chantier
  // n'est pas proposé pour débiter les frais d'installation ? » → « A oui ») :
  // la part d'installation d'un chantier peut sortir de la caisse 🏗 DÉPÔT
  // CHANTIER de l'espace REGARDÉ (le mur : boutiquesVisibles). Elle s'affiche
  // par son libellé, la fonction rend toujours le NOM rangé dans la base.
  const depot = opts.avecDepotChantier
    ? (boutiquesVisibles(db, profile, (db.boutiques || []).filter((b) => b.terrain))[0]?.nom || null)
    : null;
  const options = [...(espaceDuCompte(db, profile) ? noms : [...noms, NOM_CAISSE_COMPTABLE]), ...(depot ? [depot] : [])];
  if (options.length === 0) {
    uAlert("Aucune caisse disponible pour votre espace de travail.\n\nDemandez à l'administrateur de créer une boutique correspondante avant d'enregistrer ce paiement.");
    return null;
  }
  if (options.length === 1) return options[0];
  const aLecran = (n) => (n === depot ? libelleCaisse(n) : n);
  const versNom = (choix) => (choix === null || choix === undefined ? null : (options.find((o) => aLecran(o) === choix) ?? null));
  const payeIci = opts.payeIci || null;
  if (payeIci && options.includes(payeIci)) {
    const ordre = [payeIci, ...options.filter((o) => o !== payeIci)];
    return versNom(await uChoix(`${titre}\n\nBoutique dont la caisse est débitée ?\n💡 Le client a payé à ${aLecran(payeIci)} : c'est là qu'est son argent. Proposée en premier — vous pouvez en choisir une autre.`, ordre.map(aLecran)));
  }
  const defaut = u.boutique && noms.includes(u.boutique) ? u.boutique : null;
  const noteIci = payeIci ? `\n💡 Le client a payé dans la caisse ${libelleCaisse(payeIci)}, qui ne peut pas payer cette part ici : choisissez une boutique.` : "";
  const b = await uChoix(`${titre}\n\nBoutique dont la caisse est débitée ?${defaut ? ` (habituellement : ${defaut})` : ""}${noteIci}`, options.map(aLecran));
  return versNom(b); // null = annulé ; sinon une valeur EXACTE de la liste, jamais autre chose
}
// 🏗 La caisse où l'argent du client d'un chantier est ENTRÉ (14/10/2026) —
// à ne pas confondre avec `boutiqueDuChantier` (la boutique du stock et du
// chiffre d'affaires) : depuis le 08/10/2026, une vente de devis porte
// `caisse` = le DÉPÔT CHANTIER (`caisseDeVente`). Une pose seule : la caisse
// de sa dette. Une fiche de travaux : sa boutique.
export const caisseDuChantier = (db, c) => {
  const vente = (db.ventes || []).find((v) => v.id === c.vente_id);
  if (vente) return caisseDeVente(vente);
  const dette = c.dette_id ? (db.dettes || []).find((d) => d.id === c.dette_id) : null;
  return dette?.boutique || c.boutique;
};
// Une part payée par la caisse 🏗 DÉPÔT CHANTIER n'a ni vendeur ni gérant :
// l'administrateur seul la valide (Timo, 14/10/2026, « B a »).
export const primeParLeDepot = (nom) => estNomCaisseChantier(nom);

// ⚠⚠ D'OÙ SORT L'ARGENT QUAND ON PAIE UNE PERSONNE (Timo, 03/10/2026,
// capture du virement de salaire : « on peut ajouter les différentes caisses
// pour déduire des caisses boutique, DG, comptable ? » → « a, lance » : la
// MÊME question pour le salaire, les commissions, l'avance et le crédit BMI).
// Avant, « Boutique dont la caisse est débitée ? » ne connaissait que les
// boutiques et le comptable : on ne pouvait pas payer avec l'argent de BMI
// chez le DG, un virement demandait une « caisse » alors que l'argent part de
// la banque, et un salaire en espèces pouvait vider un tiroir sous zéro
// (la limite d'une dépense ordinaire ne s'appliquait pas).
// - Virement bancaire → « D'où sort l'argent ? » : 🏦 BANQUE (le relevé le
//   compte : dépense par virement, payée avec la caisse), 👤 Chez le DG
//   (paye_avec « dg »), 🧾 Chez le comptable (paye_avec « comptable », sortie
//   de sa caisse quand il la pointe « Remis ») — en formation, BANQUE seule ;
//   puis la boutique à qui IMPUTER la charge (03/10/2026).
// - Espèces / Flooz / Mixx → « D'où sort l'argent ? » : la caisse de chaque
//   boutique, 👤 Chez le DG (paye_avec « dg » : sa caisse, puis apport
//   automatique s'il n'y en a pas assez — compte de l'exploitant), 🧾 Chez le
//   comptable. DG et comptable : RÉEL seulement (sans jumelle de formation).
// - Espèces d'une boutique → la limite du tiroir (tiroir + enveloppe), comme
//   une dépense ordinaire (critiqueSortieTiroir).
// Rend { boutique, champs, libelle, notifier } ou null (annulé / refusé).
export const SOURCE_DG = "👤 Chez le DG (argent de BMI chez le DG)";
export const SOURCE_BANQUE = "🏦 BANQUE (compte de BMI à la banque)";
export const PREFIXE_CAISSE = "La caisse de ";
export async function choisirSourcePaiementG(db, u, titre, profile, moyen, montant) {
  const noms = boutiquesVisibles(db, profile, boutiquesVente(db)).map((b) => b.nom);
  if (noms.length === 0) {
    uAlert("Aucune caisse disponible pour votre espace de travail.\n\nDemandez à l'administrateur de créer une boutique correspondante avant d'enregistrer ce paiement.");
    return null;
  }
  const defaut = u?.boutique && noms.includes(u.boutique) ? u.boutique : null;
  const ordonnes = defaut ? [defaut, ...noms.filter((n) => n !== defaut)] : noms;
  const imputer = async () => (ordonnes.length === 1 ? ordonnes[0]
    : uChoix(`${titre}\n\nÀ quelle boutique imputer cette charge ?${defaut ? ` (habituellement : ${defaut})` : ""}`, ordonnes));
  const reel = !espaceDuCompte(db, profile);
  // ⚠⚠ UNE SEULE QUESTION : « D'où sort l'argent ? » (Timo, 05/10/2026 :
  // « une dépense faite par le DG ne devrait plus chercher une boutique, car
  // le DG a une caisse avec lui aussi »). Payé chez le DG, par la BANQUE ou
  // chez le comptable, la dépense est rangée dans CETTE caisse
  // (`boutique` = « Chez le DG », « BANQUE », « Chez le comptable ») : elle
  // compte dans les dépenses de BMI, jamais dans le résultat d'une boutique,
  // et se lit dans le relevé de la caisse qui a payé (caissesCentrales.js).
  // L'ancienne question « À quelle boutique imputer cette charge ? » ne reste
  // qu'en FORMATION : « BANQUE » n'y est pas une caisse, et une dépense rangée
  // sous un nom inconnu serait classée RÉELLE par le serveur (le mur).
  const DG = { boutique: DEST_DG, champs: { paye_avec: PAYE_AVEC_DG }, libelle: "👤 Chez le DG", notifier: null };
  const COMPTABLE = { boutique: NOM_CAISSE_COMPTABLE, champs: {}, libelle: `🧾 ${NOM_CAISSE_COMPTABLE}`, notifier: NOM_CAISSE_COMPTABLE };
  if (normPaiement(moyen) === "Virement bancaire") {
    // Timo (03/10/2026) : « virement veut dire payer… donc pas obligatoirement
    // par banque ». Un virement peut partir du compte de BMI, du DG ou du comptable.
    if (!reel) {
      const bq = await imputer();
      if (bq === null) return null;
      return { boutique: bq, champs: {}, libelle: `🏦 BANQUE (charge imputée à ${bq})`, notifier: null };
    }
    const source = await uChoix(`${titre}\n\nD'où sort l'argent ?`, [SOURCE_BANQUE, SOURCE_DG, NOM_CAISSE_COMPTABLE]);
    if (source === null) return null;
    if (source === SOURCE_DG) return { ...DG, libelle: "👤 Chez le DG, par virement" };
    if (source === NOM_CAISSE_COMPTABLE) return { ...COMPTABLE, libelle: `🧾 ${NOM_CAISSE_COMPTABLE}, par virement` };
    return { boutique: DEST_BANQUE, champs: {}, libelle: "🏦 BANQUE", notifier: null };
  }
  const options = [...ordonnes.map((n) => PREFIXE_CAISSE + n), ...(reel ? [SOURCE_DG, NOM_CAISSE_COMPTABLE] : [])];
  const choix = options.length === 1 ? options[0] : await uChoix(`${titre}\n\nD'où sort l'argent ?`, options);
  if (choix === null) return null;
  if (choix === NOM_CAISSE_COMPTABLE) return COMPTABLE;
  if (choix === SOURCE_DG) return DG;
  const bq = String(choix).slice(PREFIXE_CAISSE.length);
  if (!noms.includes(bq)) return null;
  if (normPaiement(moyen) === "Espèces") {
    const p = fondsAVerser(db, bq, totalVente);
    const refus = critiqueSortieTiroir({ tiroir: p.montant + p.resteFonds, fondsFixe: p.resteFonds, montant, geste: "Ce paiement", boutique: bq, avecAvance: false });
    if (refus) { uAlert(`${refus}\n\nChoisissez une autre caisse${reel ? ", ou « Chez le DG »" : ""}.`); return null; }
  }
  return { boutique: bq, champs: {}, libelle: bq, notifier: bq };
}

// Prévient la ou les bonnes personnes qu'une sortie de caisse vient d'être
// réglée (commission, salaire, avance, crédit, prime d'installation…) et
// d'où l'argent est sorti — pour que la caisse concernée (boutique ou
// comptable) sache que cette sortie est passée, et à qui.
export function messagesNotifSortieCaisse(db, profile, destination, nomBeneficiaire, montant, libelle = "Commission payée à", sens = "sortie") {
  const texte = `💰 ${libelle} ${nomBeneficiaire} : ${fmt(montant)} — ${sens === "entree" ? "entrée de caisse" : "sortie de caisse"} : ${destination}.`;
  const vers = destination === "Chez le comptable" ? versEcran("chez_comptable") : versEcran("caisse", destination);
  const destinataires = destination === "Chez le comptable"
    ? db.users.filter((u) => u.role === "comptable" && u.actif !== false)
    : db.users.filter((u) => (u.role === "vendeur" || u.role === "gerant") && u.boutique === destination && u.actif !== false);
  return destinataires.map((u) => nouveauMessage(profile, { a_id: u.id, vers, texte }));
}
// Ancien nom conservé par compatibilité (les 3 flux de commission l'utilisaient déjà).
export const messagesNotifPaiementCommission = messagesNotifSortieCaisse;

// ============ PRIME D'INSTALLATION : demande → validation par le vendeur ============
// Circuit à deux temps (demande Timo, même principe que la validation des
// commandes) : demanderPaiementPrime choisit la boutique qui paiera ;
// n'importe quel vendeur DE CETTE BOUTIQUE (ou l'admin) peut ensuite valider
// — plus besoin que ce soit systématiquement l'administrateur. Cette
// fonction fait le VRAI travail (sortie de caisse + notification), appelée
// à l'identique depuis ClientsInstalles.jsx (bouton inline) et depuis
// l'onglet dédié PrimesRemises.jsx — pour ne jamais avoir deux versions de
// la même logique qui pourraient un jour diverger.
// ⚠ DOUBLE PAIEMENT (corrigé en 2.100.36) — rien ne vérifiait qu'une prime
// n'était pas DÉJÀ payée. Deux chemins mènent ici (l'administrateur depuis
// 🏠 Clients installés, le vendeur depuis 💰 Primes remises) et l'application
// fonctionne hors ligne : deux personnes, ou deux appareils, pouvaient régler
// la même part. La fiche du chantier finissait correcte — une seule mention
// « payée » — mais DEUX dépenses étaient créées, et la caisse débitée deux
// fois sans que rien ne le signale.
// On relit donc l'état RÉEL de la part dans la base au moment du paiement,
// jamais celui affiché à l'écran (qui peut dater de la dernière synchro).
export function primeDejaPayee(db, c, e) {
  const chantier = (db.clients_installes || []).find((x) => x.id === c.id);
  const part = (chantier?.equipe || []).find((y) => y.user_id === e.user_id);
  return !!part?.paye;
}

// 🧰 LA RETENUE POUR UN OUTIL PERDU, sur la part d'installation d'un
// technicien à COMMISSION (Timo, 18/09/2026 : « pour les techniciens
// commissions, c'est retenu sur commission »). Le salarié, lui, est retenu
// sur son salaire — ce chemin-là ne le concerne pas et rend 0.
// ⚠ On ne retient jamais plus que ce qui est payé : une part d'installation
// ne devient pas une dette.
export function retenueOutilPourPrime(db, user_id, montant, boutiqueQuiPaie) {
  const u = ficheParId(db.users, user_id);
  if (!u || modeRetenue(u) !== "commission") return { montant: 0, lignes: [] };
  // ⚠ LE MUR. Sans ce filtre, `retenueSurPaiement` parcourait TOUTES les
  // boutiques du chargement : pour l'administrateur principal, qui télécharge
  // les deux espaces, une perte d'ENTRAÎNEMENT se retenait sur de l'argent
  // RÉEL (mesuré le 18/09/2026 : 30 000 F). L'espace de l'argent décide —
  // celui de la caisse QUI PAIE, jamais celui de la personne qui clique.
  const formation = estBoutiqueFormation(db, boutiqueQuiPaie);
  const mienne = (db.boutiques || []).filter((b) => !!b.formation === !!formation);
  return retenueSurPaiement(mienne, user_id, montant);
}

// Les deux champs que le serveur refuse au vendeur et au gérant (voir plus bas).
export const CHAMPS_ARGENT_DU_PAIEMENT = ["retenue_outil", "montant_verse"];
export const sansChampsArgentDuPaiement = (y) => {
  const r = { ...y };
  for (const k of CHAMPS_ARGENT_DU_PAIEMENT) delete r[k];
  return r;
};

export function construirePaiementPrime(db, profile, c, e, moyen, retenue) {
  const bq = e.prime_boutique;
  const pris = Math.max(0, Math.min(Number(retenue?.montant || 0), Number(e.montant || 0)));
  const net = Number(e.montant || 0) - pris;
  const mentionOutil = pris > 0 ? ` — retenue outil perdu : ${fmt(pris)}` : "";
  // Tout est retenu : rien ne sort de la caisse, donc aucune dépense. Écrire
  // une dépense de 0 F ferait mentir le journal.
  const dep = net > 0 ? nouvelleDepense(profile, {
    boutique: bq, categorie: "Prime d'installation",
    description: `Installation ${c.nom} — ${e.nom}${e.chef ? " (chef de chantier)" : ""} · ${e.pct} %${mentionOutil}`,
    montant: net, moyen, auto: "installation", user_id: e.user_id,
    // Payée par virement : la dépense garde la banque du technicien, telle
    // qu'elle était ce jour-là (Timo, 14/09/2026).
    ...mentionVirement(ficheParId(db.users, e.user_id), moyen),
  }) : null;
  // ⚠ 07/10/2026 : « 💰 Primes reçues » n'existe que pour le technicien à
  // commission ; les autres (technicien BMI, employé avec une prime de
  // chantier) lisent leur part dans « 💵 Ma commission ».
  const ongletDetail = ficheParId(db.users, e.user_id)?.role === "technicien" ? "💰 Primes reçues" : "💵 Ma commission";
  return {
    ...db,
    clients_installes: db.clients_installes.map((x) => (x.id === c.id
      // ⚠⚠ 07/10/2026 (capture Timo : « Répartir les frais… réservé à
      // l'administrateur (vous : gerant) ») : la ligne écrivait aussi
      // `retenue_outil` et `montant_verse`, que le serveur compte comme de
      // l'ARGENT de l'équipe (réservé à l'administrateur, securite-6) — le
      // paiement par un vendeur ou un gérant était donc REFUSÉ depuis le
      // 18/09. Aucun écran ne les lisait : la retenue se lit sur la dépense et
      // dans le registre de l'outillage. On n'écrit plus que les champs du
      // PAIEMENT (paye, date, dépense, validé par).
      ? { ...x, equipe: (x.equipe || []).map((y) => (y.user_id === e.user_id ? { ...sansChampsArgentDuPaiement(y), paye: true, date_paiement: today(), dep_id: dep ? dep.id : "", demande_prime: false, validee_par: profile.nom } : y)) }
      : x)),
    ...(pris > 0 ? {
      boutiques: appliquerRetenues(db.boutiques || [], retenue.lignes, {
        id: uid(), le: today(), sur: "commission",
        ref: `Part d'installation — ${c.nom}`, par: profile.nom,
      }),
    } : {}),
    depenses: dep ? [dep, ...db.depenses] : db.depenses,
    messages: [
      ...(e.user_id ? [nouveauMessage(profile, {
        a_id: e.user_id,
        vers: versEcran(ongletDetail === "💰 Primes reçues" ? "primes_recues" : "commission"),
        texte: pris > 0
          ? `💰 Votre prime d'installation du chantier ${c.nom} ${c.prenom || ""} : ${fmt(e.montant)}. Retenue pour outil perdu : ${fmt(pris)}. Vous recevez ${fmt(net)}${net > 0 ? ` (${normPaiement(moyen)})` : ""}. Retrouvez le détail dans « ${ongletDetail} ».`
          : `💰 Votre prime d'installation du chantier ${c.nom} ${c.prenom || ""} vous a été payée : ${fmt(e.montant)} (${normPaiement(moyen)}). Retrouvez le détail dans « ${ongletDetail} ».`,
      })] : []),
      ...(net > 0 ? messagesNotifSortieCaisse(db, profile, bq, e.nom, net, "Prime d'installation payée à") : []),
      // ⚠⚠ 07/10/2026 (capture Timo, ANGELE : « 538 opération(s) n'arrivent
      // pas ») : cette ligne MANQUAIT — la liste des messages était REMPLACÉE
      // par les deux nouveaux, et l'appareil croyait devoir effacer TOUS les
      // autres. Le banc interdit désormais toute liste de messages qui
      // n'emporte pas les anciens.
      ...(db.messages || []),
    ],
  };
}

// 🔧 L'AVIS WHATSAPP D'UNE PART D'INSTALLATION PAYÉE (Timo, 07/10/2026,
// « b, texte ok, lance ») : APRÈS `construirePaiementPrime`, écrit UNE fois pour
// 🏠 Clients installés et 💰 Primes remises. Tout seul, sans question et sans
// repli (comme l'avis de salaire). ⚠ Le mur : jamais si le compte de la
// personne OU la caisse qui paie est de formation. La ligne du fil est
// PRIVÉE (celui qui a payé et l'administrateur principal). Rend la phrase à
// ajouter à la confirmation ("" si rien à dire).
export async function envoyerAvisPrimePayee({ db, save, profile, c, e, moyen, retenue = 0 }) {
  const fiche = ficheParId(db.users, e.user_id);
  if (!fiche) return "";
  const formation = estCompteFormation(db, fiche) || estBoutiqueFormation(db, e.prime_boutique);
  const pris = Math.max(0, Math.min(Number(retenue || 0), Number(e.montant || 0)));
  const envoi = envoiPrimeInstallationPayee({
    employe: fiche.nom_complet || fiche.nom, tel: fiche.tel,
    client: [c.nom, c.prenom].filter(Boolean).join(" "), date: today(),
    montant: Number(e.montant || 0) - pris, moyen, retenue: pris, fmt, dFR,
  });
  if (!envoi) return formation ? "" : `📲 Aucun avis WhatsApp : la fiche de ${e.nom} n'a pas de numéro (👥 Utilisateurs → ⋯ Gérer → 📞).`;
  const { envoyerRecuSansQuestion } = await import("../whatsapp.js");
  return envoyerRecuSansQuestion({
    envoi, tel: fiche.tel, nom: e.nom, espaceFormation: formation, save, profile,
    ref: { chantier_id: c.id, prime_user_id: e.user_id }, noms: { titre: "Avis de paiement", sujet: "L'avis de paiement" },
  });
}

// ✅ L'AVIS WHATSAPP D'UNE TÂCHE (14/10/2026, « A c, B b, C b, texte ok ») :
// à l'ASSIGNATION (`tache_assignee`) et à la VALIDATION (`tache_validee`),
// écrit UNE fois pour 👑 Mon équipe et 🏠 Clients installés (« Entretien
// fait » valide la tâche automatique). Tout seul, sans question et sans
// repli. Jamais à soi-même ; ⚠ le mur : un compte de formation, désactivé ou
// bloqué ne reçoit rien. Ligne PRIVÉE (celui qui l'a envoyé et le principal).
// Rend la phrase à ajouter à la confirmation ("" si rien à dire).
export async function envoyerAvisTache({ db, save, profile, membre, tache, valide = false }) {
  const fiche = membre && ficheParId(db.users, membre.id);
  if (!fiche || !tache || fiche.id === profile?.id) return "";
  if (estCompteFormation(db, fiche) || fiche.actif === false || fiche.bloque) return "";
  const employe = fiche.nom_complet || fiche.nom;
  const envoi = valide
    ? envoiTacheValidee({ employe, tel: fiche.tel, tache, par: profile?.nom })
    : envoiTacheAssignee({ employe, tel: fiche.tel, tache, dFR });
  if (!envoi) return `📲 Aucun avis WhatsApp : la fiche de ${fiche.nom} n'a pas de numéro (👥 Utilisateurs → ⋯ Gérer → 📞 Téléphone).`;
  const { envoyerRecuSansQuestion } = await import("../whatsapp.js");
  return envoyerRecuSansQuestion({
    envoi, tel: fiche.tel, nom: fiche.nom, espaceFormation: false, save, profile,
    ref: { tache_user_id: fiche.id, tache_id: tache.id },
    noms: valide ? { titre: "Avis de tâche validée", sujet: "L'avis de tâche validée" } : { titre: "Avis de tâche", sujet: "L'avis de tâche" },
  });
}

// 🆕 L'AVIS D'UN NOUVEAU PROSPECT OU CLIENT (15/11/2026, « A a, B a, C b ») :
// du numéro BMI, sans question ni repli, au chef ⭐ de celui qui enregistre,
// au responsable commercial et aux administrateurs (lib/nouveauContact.js).
// `db` = l'état APRÈS l'enregistrement (la fiche y est). ⚠ Le mur : rien en
// formation. Pas de réseau → gardé 24 h, il repart seul (règle du 07/11) ;
// un refus de WhatsApp (modèle pas encore approuvé…) ne dérange personne.
// Rend le nombre d'avis partis.
export async function envoyerAvisNouveauContact({ db, save, profile, type, id, formation }) {
  if (formation) return 0;
  const ref = { contact_type: type, contact_id: id };
  const contact = contactDepuisRef(db, ref);
  if (!contact) return 0;
  const { envoyerModele, messagesAvecLigneEnvoi, signalerEnvoiImpossible } = await import("../whatsapp.js");
  let partis = 0;
  for (const u of destinatairesNouveauContact(db, profile, false)) {
    try {
      const envoi = envoiNouveauContact({ destinataire: u.nom_complet || u.nom, tel: u.tel, ...contact });
      if (!envoi) continue;
      const refLigne = { ...ref, contact_pour_id: u.id };
      const r = await envoyerModele({ tel: u.tel, modele: envoi.modele, variables: envoi.variables, espaceFormation: false, sansRepli: true });
      if (r.auto) {
        partis += 1;
        save((e) => ({ ...e, messages: messagesAvecLigneEnvoi(e.messages, { profile, tel: u.tel, nom: u.nom, modele: envoi.modele, variables: envoi.variables, ref: refLigne, envoi: r }) }));
      } else if (r.reseau) {
        await signalerEnvoiImpossible({ tel: u.tel, envoi, motif: r.motif, reessayable: true, ligne: { nom: u.nom, ref: refLigne, ecran: type === "prospect" ? "prospects" : "utilisateurs", cible: id } });
      }
    } catch (err) { console.error("[whatsapp] avis nouveau contact :", err); }
  }
  return partis;
}

// Toutes les demandes de prime en attente de validation, aplaties depuis
// chaque chantier — pour l'onglet du vendeur (filtré par sa boutique) et,
// avec includeToutes, pour l'admin qui voit tout.
// ⚠ Cloisonnement : `prime_boutique` est la caisse qui paiera — c'est elle
// qui décide de l'espace. Sans `profile`, un vendeur réel voyait (et
// pouvait valider) les demandes de prime d'un chantier d'entraînement.
export function primesEnAttente(db, boutique, profile) {
  const out = [];
  const filtrer = profile !== undefined && !voitLesDeuxEspaces(db, profile);
  const monEspace = filtrer ? estCompteFormation(db, profile) : null;
  for (const c of db.clients_installes || []) {
    for (const e of c.equipe || []) {
      if (!e.demande_prime) continue;
      if (boutique && e.prime_boutique !== boutique) continue;
      if (filtrer && estBoutiqueFormation(db, e.prime_boutique) !== monEspace) continue;
      out.push({ client: c, entree: e });
    }
  }
  return out;
}

// Toutes les primes (en attente + payées) d'UN technicien précis, aplaties
// depuis chaque chantier — pour son onglet « Primes reçues ».
// 💰 QUI A L'ONGLET « PRIMES REÇUES » (Timo, 10/10/2026 : « tout utilisateur
// qui peut recevoir une prime devrait avoir l'onglet » → « A b, B a, C a ») :
// d'office le technicien à commission (part d'installation) et tous les
// salariés (prime sur salaire, prime sur chantier, part d'installation du
// technicien BMI). Le commercial n'est ni sur la paie ni dans une équipe de
// chantier : il ne peut recevoir aucune prime.
export const ROLES_PRIMES_RECUES = ["technicien", ...SALARIES];
// Les primes sur salaire d'une fiche (« A b »), du plus récent au plus ancien.
// Un remboursement de frais avancés passe par la paie comme une prime
// (`hors_cnss`), mais ce n'est pas une prime : il n'y est pas.
// Versée = le salaire de son mois est entièrement payé.
export function primesSurSalaire(u) {
  return (u?.primes || [])
    .filter((p) => !p.hors_cnss && Number(p.montant) > 0)
    .map((p) => {
      const pm = paieMois(u, p.mois);
      return { ...p, montant: Number(p.montant), versee: pm.verse > 0 && pm.reste <= 0 };
    })
    .sort((a, b) => String(b.mois || "").localeCompare(String(a.mois || "")) || String(b.date || "").localeCompare(String(a.date || "")));
}
export function primesDeTechnicien(db, userId) {
  const out = [];
  for (const c of db.clients_installes || []) {
    for (const e of c.equipe || []) {
      if (e.user_id === userId && Number(e.montant) > 0) out.push({ client: c, entree: e });
    }
  }
  return out.sort((a, b) => (b.entree.date_paiement || b.entree.prime_demandee_le || "").localeCompare(a.entree.date_paiement || a.entree.prime_demandee_le || ""));
}

// Tous les contrats d'installation SIGNÉS, aplatis depuis chaque client —
// pour l'onglet "📄 Contrats" : admin et responsable commercial voient tout
// (aucun filtre), un commercial ne voit que ses propres devis (filtre
// `commercial`), un client ne voit que ses propres contrats (filtre
// `clientId`). Un devis sans contrat_signature n'apparaît jamais ici.
// `payeSeulement` (Timo) : tant que le devis n'est pas encaissé (statut
// "paye"), seul l'admin peut le voir — l'initiateur et le client doivent
// attendre l'encaissement pour accéder à leur contrat.
// ⚠ Cloisonnement : `espace` vaut true (formation), false (réel) ou
// undefined (les deux, réservé à l'admin principal). Un devis créé depuis
// un compte de formation porte `formation: true` (voir devisDeFormation()
// et envoyerDevisEtOuvrirWhatsApp) — les devis antérieurs à ce marquage
// n'ont pas le champ et sont donc traités comme réels.
export function contratsInstallation(db, { commercial, clientId, payeSeulement, espace } = {}) {
  const out = [];
  for (const u of db.users || []) {
    if (clientId && u.id !== clientId) continue;
    for (const d of u.devis || []) {
      if (espace !== undefined && !!d.formation !== espace) continue;
      // Un contrat existe s'il est signé à l'écran (image) OU sur papier
      // (contrat_papier, original archivé à la boutique — 04/09/2026).
      if ((d.contrat_signature || d.contrat_papier) && (!commercial || d.par === commercial) && (!payeSeulement || d.statut === "paye")) out.push({ client: u, devis: d });
    }
  }
  return out.sort((a, b) => (b.devis.contrat_date_signature || "").localeCompare(a.devis.contrat_date_signature || ""));
}

// L'espace à passer aux fonctions ci-dessus pour le compte connecté :
// undefined quand il a le droit de voir les deux (l'administrateur
// PRINCIPAL, et lui seul), sinon son propre espace.
// ⚠ Suit le même réglage : en « Réels », un administrateur ne se voit plus
// proposer les fournisseurs ni les commerciaux d'entraînement. Sans cela,
// les onglets de boutique seraient propres mais les listes resteraient
// mélangées — l'incohérence aurait simplement changé d'endroit.
export const espaceDuCompte = (db, profile) =>
  estCompteFormation(db, profile)
    ? true
    : (voitLesDeuxEspaces(db, profile) ? regardeFormation : false);

// Marque à poser sur tout enregistrement qui n'appartient à AUCUNE boutique
// (devis, compte client, prospect) et que le cloisonnement par boutique ne
// peut donc pas rattraper.
// ⚠ RELEVÉ PAR TIMO (18/08/2026) — l'espace était déduit de QUI VOUS ÊTES,
// jamais de LA BOUTIQUE DANS LAQUELLE VOUS TRAVAILLEZ.
//
// Pour tous les employés, les deux se confondent : un vendeur de FORMA1
// EST un compte de formation. Mais l'administrateur, lui, voit les deux
// espaces — il n'est donc ni l'un ni l'autre, et l'application le
// considérait comme RÉEL quelle que soit la boutique affichée à l'écran.
//
// Conséquence : l'administrateur qui s'entraînait sur une boutique de
// formation créait de VRAIS clients et de VRAIS devis, qui allaient
// ensuite polluer ses contrats, ses relances et ses chiffres réels. Le
// cloisonnement entier était contourné par la seule personne qui peut
// travailler des deux côtés.
//
// La boutique de travail fait donc foi quand elle est connue. À défaut
// (écran sans boutique), on retombe sur l'espace du compte, comme avant.
export const marqueEspace = (db, profile, boutique) => {
  if (boutique) return estBoutiqueFormation(db, boutique) ? { formation: true } : {};
  // ⚠ CORRIGÉ LE 26/08/2026 — défaut introduit la veille par le sélecteur
  // « je regarde ». Cette marque s'appuyait sur QUI VOUS ÊTES ; depuis que
  // l'administrateur peut regarder l'entraînement, elle doit s'appuyer sur
  // OÙ VOUS TRAVAILLEZ. Sans ce changement, un client créé en regardant la
  // formation partait dans les VRAIES données — et disparaissait de l'écran
  // dans la seconde, puisque l'affichage, lui, suivait déjà le sélecteur.
  return espaceDuCompte(db, profile) ? { formation: true } : {};
};

// ⚠ Demande Timo : le PV de réception doit apparaître sur la MÊME fiche
// que le contrat correspondant (onglet Contrats), pas dans une liste à
// part. Un devis n'a pas de lien direct vers son chantier — la chaîne
// passe par devis → commande (commande.devis_id) → vente (vente.commande_id)
// → chantier (clients_installes.vente_id), exactement le même chemin que
// celui déjà utilisé par imprimerPV() (lib/impression.js) en sens inverse.
export function pvDuContrat(db, devisId) {
  // ⚠ Correction (2.99.91 était trop fragile) : le chantier porte en fait
  // un lien DIRECT vers son devis (`devis_id`, posé dès sa création dans
  // Ventes.jsx au moment où le paiement déclenche l'installation) — pas
  // besoin de repasser par commande→vente. La chaîne indirecte reste en
  // repli pour d'éventuels chantiers créés à la main sans ce champ.
  const direct = (db.clients_installes || []).find((c) => c.devis_id === devisId);
  if (direct) return direct;
  const commande = (db.commandes || []).find((cm) => cm.devis_id === devisId);
  if (!commande) return null;
  const vente = (db.ventes || []).find((v) => v.commande_id === commande.id);
  if (!vente) return null;
  return (db.clients_installes || []).find((c) => c.vente_id === vente.id) || null;
}

// Quand on supprime une dépense générée automatiquement par un paiement
// (commission, prime d'installation…), il faut aussi redonner leur statut
// « non payé » aux ventes / chantiers liés — sinon la commission reste
// bloquée en "payée" pour toujours, sans qu'aucune trace de paiement ne subsiste.
// ⚠ CERTAINES DÉPENSES NE DOIVENT PAS ÊTRE SUPPRIMÉES D'ICI (audit du
// 29/08/2026). Un virement de salaire s'annule depuis 👥 Utilisateurs
// (« Annuler virement »), qui vérifie d'abord que l'employé n'a PAS confirmé
// l'avoir reçu, et qui retire proprement les DEUX écritures — le versement et
// la retenue de crédit qui l'accompagne. Supprimer la dépense depuis l'écran
// Dépenses contournait ce contrôle : le salaire restait marqué « payé » sur la
// fiche de l'employé alors que l'argent était revenu en caisse.
// Renvoie le message à afficher, ou null si la suppression est permise.
export function refusSuppressionDepense(db, d) {
  // 🔄 L'argent rendu sur un ÉCHANGE (14/10/2026) se lit maintenant dans
  // 📤 Dépenses : il ne s'efface pas seul — l'échange, lui, ne se défait pas,
  // et la caisse reprendrait un argent qui est chez le client.
  if (d?.echange_ref) {
    return `🔒 Cet argent a été rendu au client lors de l'échange ${d.echange_ref} : il ne se supprime pas seul.\n\n`
      + "L'échange ne se défait pas ; si le montant est faux, prévenez l'administrateur principal.";
  }
  // ↩ Et l'argent rendu sur une REPRISE (Timo, 14/10/2026, « même chose pour
  // le remboursement client ») : la reprise reste notée sur la vente, l'article
  // est revenu au stock — supprimer la sortie seule ferait mentir la caisse.
  if (d?.reprise_ref) {
    return `🔒 Cet argent a été rendu au client lors de la reprise ${d.reprise_ref} : il ne se supprime pas seul.\n\n`
      + "La reprise ne se défait pas ; si le montant est faux, prévenez l'administrateur principal.";
  }
  // 📅 Et l'argent rendu à l'annulation d'une RÉSERVATION prépayée (30/11/2026).
  if (d?.reservation_ref) {
    return "🔒 Cet argent a été rendu au client lors de l'annulation d'une réservation : il ne se supprime pas seul.\n\n"
      + "L'annulation ne se défait pas ; si le montant est faux, prévenez l'administrateur principal.";
  }
  // 🛒 Un paiement ou un frais d'une commande à l'étranger (10/11/2026) : il
  // entre dans le prix de revient des articles — il se retire depuis la commande.
  if (d?.commande_import) {
    return `🔒 Cette dépense appartient à la commande ${d.commande_import.numero || ""} (${d.commande_import.fournisseur || "fournisseur"}).\n\n`
      + "Elle se retire depuis 🚚 Fournisseurs → 🛒 la commande, tant que la marchandise n'est pas reçue.";
  }
  if (d.auto === "virement" || d.auto === "retenue") {
    return "🔒 Un paiement de salaire ne s'annule pas depuis cet écran.\n\n"
      + "Allez dans 👥 Utilisateurs → la fiche de l'employé → ⋯ Gérer → « Annuler le paiement ». "
      + "Cette porte-là vérifie d'abord qu'il n'a pas déjà confirmé avoir reçu l'argent, "
      + "et retire les deux écritures de caisse ensemble.";
  }
  // ⚠ RÉ-AUDIT DU 29/08/2026 : supprimer la sortie de caisse d'un crédit
  // DÉJÀ PARTIELLEMENT REMBOURSÉ le remettait « en demande »… en gardant les
  // remboursements reçus. Une demande de crédit qui porte de l'argent
  // encaissé n'a aucun sens, et plus personne ne sait ce que l'employé doit.
  // Les retenues sur salaire comptent aussi : appliquerRetenuesCredit les
  // range dans `remboursements` (source « salaire »), un seul contrôle
  // couvre donc les deux chemins.
  if (d.auto === "credit" && d.credit_id) {
    const credit = ((db?.users || []).find((u) => u.id === d.user_id)?.credits || [])
      .find((c) => c.id === d.credit_id);
    if ((credit?.remboursements || []).length > 0) {
      const recu = credit.remboursements.reduce((s, r) => s + Number(r.montant || 0), 0);
      return `🔒 Ce crédit a déjà été remboursé en partie : ${fmt(recu)} reçus`
        + ` (versements ou retenues sur salaire).\n\n`
        + `Supprimer la sortie de caisse le remettrait « en demande » avec de l'argent déjà encaissé dessus — plus personne ne saurait ce que l'employé doit.\n\n`
        + `Si ce crédit est une erreur, annulez d'abord ses remboursements (👥 Utilisateurs → Crédits), puis revenez le supprimer.`;
    }
  }
  return null;
}

// ⚠ DÉFAUT TROUVÉ EN AUDIT (29/08/2026). Le message affiché à la suppression
// promettait : « le statut payé correspondant sera aussi annulé ». C'était
// vrai pour 4 sortes de dépenses sur 10. Pour les six autres, l'application
// annonçait quelque chose qu'elle ne faisait pas — un crédit restait accordé
// alors que la sortie de caisse avait disparu, une avance restait déduite du
// salaire alors que l'argent était revenu.
// Les six sont traitées ci-dessous. `virement` et `retenue`, elles, sont
// refusées en amont (voir refusSuppressionDepense).
export function annulerLiensDepense(db, d) {
  if (d.auto === "commission") {
    return { ventes: (db.ventes || []).map((v) => (v.commission_dep === d.id ? { ...v, commission_payee: false, commission_dep: null } : v)) };
  }
  if (d.auto === "commission_equipe") {
    return { ventes: (db.ventes || []).map((v) => (v.override_dep === d.id ? { ...v, override_payee: false, override_dep: null } : v)) };
  }
  if (d.auto === "commission_ext") {
    const defaire = (v) => (v.apporteur?.dep_id === d.id ? { ...v, apporteur: { ...v.apporteur, payee: false, dep_id: null, date_paiement: null } } : v);
    // 🤝 Et la dette de pose qui portait l'apporteur (29/09/2026).
    return { ventes: (db.ventes || []).map(defaire), dettes: (db.dettes || []).map(defaire) };
  }
  if (d.auto === "installation") {
    return { clients_installes: (db.clients_installes || []).map((c) => ({ ...c, equipe: (c.equipe || []).map((e) => (e.dep_id === d.id ? { ...e, paye: false, date_paiement: null, dep_id: null } : e)) })) };
  }

  // ---- CRÉDIT BMI ACCORDÉ : il redevient une simple demande ----
  // Sans cela, l'employé restait débiteur d'un crédit dont l'argent n'était
  // jamais sorti, et ses échéances continuaient d'être retenues sur salaire.
  if (d.auto === "credit" && d.credit_id) {
    return { users: (db.users || []).map((u) => (u.id === d.user_id
      ? { ...u, credits: (u.credits || []).map((c) => (c.id === d.credit_id
          ? { ...c, statut: "en_attente", montant_accorde: undefined, echeances: [],
              date_decision: undefined, decide_par: undefined, boutique: undefined }
          : c)) }
      : u)) };
  }

  // ---- REMBOURSEMENT DE CRÉDIT : le versement n'a jamais eu lieu ----
  // Les remboursements n'ont pas d'identifiant : on retire CELUI qui
  // correspond à cette écriture — même jour, même montant (la dépense le
  // porte en négatif, l'argent rentrant en caisse). `unefois` garantit qu'on
  // n'en enlève qu'un, même si l'employé a remboursé deux fois la même somme
  // le même jour.
  if (d.auto === "remboursement" && d.credit_id) {
    const cible = Math.abs(Number(d.montant || 0));
    return { users: (db.users || []).map((u) => {
      if (u.id !== d.user_id) return u;
      return { ...u, credits: (u.credits || []).map((c) => {
        if (c.id !== d.credit_id) return c;
        let unefois = false;
        const restants = (c.remboursements || []).filter((r) => {
          if (!unefois && r.date === d.date && Number(r.montant || 0) === cible) { unefois = true; return false; }
          return true;
        });
        const encoreDu = Number(c.montant_accorde || 0) - restants.reduce((s, r) => s + Number(r.montant || 0), 0);
        return { ...c, remboursements: restants,
                 statut: encoreDu > 0 && c.statut === "solde" ? "approuve" : c.statut,
                 date_solde: encoreDu > 0 ? undefined : c.date_solde };
      }) };
    }) };
  }

  // ---- AVANCE SUR SALAIRE : elle ne doit plus être déduite du salaire ----
  // Même principe : pas d'identifiant sur le mouvement, on retire celui du
  // même jour et du même montant, une seule fois.
  if (d.auto === "avance") {
    const cible = Number(d.montant || 0);
    return { users: (db.users || []).map((u) => {
      if (u.id !== d.user_id) return u;
      let unefois = false;
      // Depuis le 22/10/2026 l'avance porte l'id de SA dépense : on la retrouve
      // par lui d'abord ; sinon une avance d'avant, du même jour et du même montant.
      const parId = (u.avances || []).some((a) => a.depense_id === d.id);
      return { ...u, avances: (u.avances || []).filter((a) => {
        const sienne = parId ? a.depense_id === d.id : (!a.depense_id && a.date === d.date && Number(a.montant || 0) === cible);
        if (!unefois && sienne) { unefois = true; return false; }
        return true;
      }) };
    }) };
  }

  // ---- COTISATIONS CNSS : rien à annuler ailleurs ----
  // Le paiement CNSS ne pose aucun « statut payé » sur une autre fiche : la
  // dépense EST la trace. La supprimer suffit — et l'écran ne doit donc pas
  // promettre une annulation qui n'a pas lieu d'être (voir aLienAAnnuler).
  return {};
}

// L'avertissement « le statut payé sera aussi annulé » ne doit s'afficher que
// lorsque c'est VRAI. Une case qui ne fait rien, une alerte qui annonce ce
// qu'elle ne fait pas : même défaut, même règle.
export const aLienAAnnuler = (d) =>
  ["commission", "commission_equipe", "commission_ext", "installation",
   "credit", "remboursement", "avance"].includes(d.auto);

// Envoi d'un virement de salaire (utilisé par 👥 Utilisateurs et 💵 Salaires)
export async function envoyerVirementG(db, save, profile, u, moisImpose) {
  if (refuserSaufAdmin(profile, "Payer un salaire")) return;
  const mois = moisImpose || await demanderMois(`Mois du salaire payé à ${u.nom}`, moisDePaiePropose());
  if (!mois) return;
  const m = String(mois).trim();
  const p = paieMois(u, m);
  const suggestion = Math.max(0, p.reste);
  // ⚠ 07/11/2026 : une retenue déjà cochée sur ce mois sans paiement de ce mois (crédit d'ANGELE).
  const avertRetenue = phraseRetenueSansPaiement(retenueSansPaiementDuMois(u, m), m);
  const v = await uPrompt(
    (avertRetenue ? `${avertRetenue}\n\n` : "") +
    `Montant payé (F CFA) — salaire de ${libelleMoisFR(m)}\n\n` +
    // ⚠ 30/09/2026 (relu en écrivant le chapitre 18) : la retenue CNSS manquait
    // au détail — pour un assujetti, les lignes n'aboutissaient pas au net annoncé.
    `Salaire de base : ${fmt(p.base)}\nPrimes : +${fmt(p.primes)}\nAvances : −${fmt(p.avances)}\nRetenue crédit BMI : −${fmt(p.retenueCredit)}\n${p.retenueCNSS ? `Retenue CNSS (9 %) : −${fmt(p.retenueCNSS)}\n` : ""}Net à percevoir : ${fmt(p.net)}\n` +
    `Déjà envoyé ce mois : ${fmt(p.verse)}\nReste à verser : ${fmt(Math.max(0, p.reste))}`,
    String(suggestion || "")
  );
  if (v === null) return;
  const montant = Number(v);
  if (!montant || montant <= 0) { uAlert("Montant invalide."); return; }
  const moyen = await demanderMoyenPaiement("", "Virement bancaire");
  if (moyen === null) return;
  const ref = await uPrompt("Référence ou note (facultatif) :", "");
  if (ref === null) return;
  const src = await choisirSourcePaiementG(db, u, `Salaire de ${fmt(montant)} à ${u.nom}`, profile, moyen, montant);
  if (src === null) return;
  const bq = src.boutique;
  const retenue = (u.credits || []).filter((c) => c.statut === "approuve")
    .reduce((s, c) => s + (c.echeances || []).filter((e) => e.mois === m && !e.paye).reduce((t, e) => t + Number(e.montant || 0), 0), 0);
  // Les crédits APRÈS la retenue de ce mois : ce qui restera à rembourser
  // (l'avis WhatsApp le dit — décision « b », 03/10/2026).
  const creditsApres = appliquerRetenuesCredit(u, m, profile.nom);
  if (!await uConfirm(`Payer ${fmt(montant)} de salaire à ${u.nom} pour ${libelleMoisFR(m)} ?\n\nSortie : ${src.libelle} — ${fmt(montant)}${retenue ? `\nRetenue crédit BMI comptabilisée : ${fmt(retenue)}` : ""}${avertRetenue ? `\n\n${avertRetenue}` : ""}\n\nIl devra confirmer la réception depuis son espace « Salaire ».`)) return;
  const virement = {
    id: uid(), mois: m, montant, moyen: String(moyen).trim(), ref: String(ref).trim(), boutique: bq,
    statut: "envoye", date_envoi: today(), par: profile.nom,
    ...(retenue > 0 ? { retenue_credit: retenue, reste_credit: creditsApres.filter((c) => c.statut === "approuve").reduce((t, c) => t + resteCredit(c), 0) } : {}),
  };
  const deps = [nouvelleDepense(profile, {
    boutique: bq, categorie: "Salaires",
    description: `Salaire ${libelleMoisFR(m)} — ${u.nom}`,
    montant: montant + retenue, moyen, auto: "virement", user_id: u.id,
    ...(retenue > 0 ? { retenue_credit: retenue } : {}),
    ...src.champs,
  })];
  if (retenue > 0) {
    deps.push(nouvelleDepense(profile, {
      boutique: bq, categorie: "Prêt au personnel",
      description: `Remboursement crédit BMI retenu sur salaire ${libelleMoisFR(m)} — ${u.nom}`,
      montant: -retenue, moyen, auto: "retenue", user_id: u.id, mois: m,
      ...src.champs,
    }));
  }
  save({
    ...db,
    users: db.users.map((x) => (x.id === u.id ? { ...x, virements: [...(x.virements || []), virement], credits: appliquerRetenuesCredit(x, m, profile.nom) } : x)),
    depenses: [...deps, ...db.depenses],
    messages: [...(src.notifier ? messagesNotifSortieCaisse(db, profile, src.notifier, u.nom, montant, "Salaire versé à") : []), ...(db.messages || [])],
  }, `Salaire de ${fmt(montant)} payé à ${u.nom} (${libelleMoisFR(m)})`);
  // 💸 L'AVIS DE PAIEMENT PART DU NUMÉRO BMI, TOUT SEUL (Timo, 03/10/2026,
  // modèle `virement_salaire`, son texte) : vers le numéro de la fiche de
  // l'employé, sans question et sans repli (WhatsApp ne s'ouvre pas) ; le mur
  // = l'espace du COMPTE de l'employé ; la ligne du fil est PRIVÉE (celui qui
  // a payé et l'administrateur principal en lisent le détail).
  const fiche = (db.users || []).find((x) => x.id === u.id) || u;
  const moi = (db.users || []).find((x) => x.id === profile.id) || profile;
  const formation = estCompteFormation(db, fiche);
  const envoi = envoiVirementSalaire({
    employe: fiche.nom_complet || fiche.nom, tel: fiche.tel, mois: libelleMoisFR(m), date: today(),
    montant, moyen, reference: String(ref).trim() || numeroBulletin(m, u.id),
    initiateur: { role: libelleRoleEmploye(moi), tel: moi.tel },
    retenue, resteCredit: virement.reste_credit || 0, fmt, dFR,
  });
  let note = "", canal = "bmi";
  if (!envoi) {
    if (!formation) note = `\n\n📲 Aucun avis WhatsApp : la fiche de ${u.nom} n'a pas de numéro (👥 Utilisateurs → ⋯ Gérer → 📞).`;
  } else if (!formation && (canal = await choisirCanalAvis({ envoi, tel: fiche.tel, nom: u.nom, profile, detail: `Salaire de ${fmt(montant)} — ${libelleMoisFR(m)}.` })) !== "bmi") {
    // 22/12/2026 : l'administrateur choisit — son propre WhatsApp, ou aucun avis.
    note = canal === "telephone" ? "\n\n📱 Avis de salaire préparé dans votre WhatsApp : appuyez sur envoyer là-bas." : "\n\n📲 Aucun avis de salaire envoyé (vous avez annulé).";
  } else {
    const { envoyerRecuSansQuestion } = await import("../whatsapp.js");
    // Le modèle AVEC le crédit d'abord ; s'il ne part pas (pas encore
    // approuvé par Meta…), le modèle simple prend le relais — jamais en
    // formation (rien n'y part).
    const essais = [envoi, envoi.modele === "virement_salaire_credit" ? envoiVirementSalaire({
      employe: fiche.nom_complet || fiche.nom, tel: fiche.tel, mois: libelleMoisFR(m), date: today(),
      montant, moyen, reference: String(ref).trim() || numeroBulletin(m, u.id),
      initiateur: { role: libelleRoleEmploye(moi), tel: moi.tel }, fmt, dFR,
    }) : null].filter(Boolean);
    let r = "";
    for (const e of essais) {
      r = await envoyerRecuSansQuestion({
        envoi: e, tel: fiche.tel, nom: u.nom, espaceFormation: formation, save, profile,
        ref: { salaire_user_id: u.id, virement_id: virement.id }, noms: { titre: "Avis de salaire", sujet: "L'avis de salaire" },
      });
      if (formation || r.startsWith("📲")) break;
    }
    if (r) note = `\n\n${r}`;
  }
  uAlert(`✅ Salaire de ${fmt(montant)} payé à ${u.nom}. Enregistré en dépense « Salaires » — sortie : ${src.libelle}.${note}`);
}

// À partir de ce nombre de clients apportés, un apporteur externe devient
// éligible au statut de Commercial (compte utilisateur avec commission).
export const SEUIL_COMMERCIAL = 5;

// ---- PROSPECTS DORMANTS ----
// Un prospect qui n'a pas bougé depuis des mois n'est plus un prospect : c'est un
// contact. Le laisser dans la file active fausse les tableaux de bord et noie les
// vraies pistes. On le signale, on l'archive — on ne le supprime jamais : un numéro
// qualifié garde de la valeur pour une campagne future.
export const SEUIL_DORMANT_JOURS = 150; // ~5 mois

// Dernière trace d'activité : la dernière modification, à défaut la création.
export const derniereActivite = (p) => p.maj_le || p.date;
export const joursSansActivite = (p) => {
  const d = Date.parse(derniereActivite(p));
  if (Number.isNaN(d)) return 0;
  return Math.floor((maintenantMs() - d) / 86400000);
};
export const estDormant = (p) => !p.converti && !p.archive && joursSansActivite(p) >= SEUIL_DORMANT_JOURS;

// Toute modification d'un prospect l'horodate : sans cela, impossible de savoir
// lequel dort vraiment.
export const toucher = (p) => ({ ...p, maj_le: today() });

// Un CLIENT peut en parrainer un autre. Il touche alors une commission sur la
// vente de son filleul — comme un apporteur externe, mais avec un compte.
// Taux par défaut ; l'administrateur peut le régler compte par compte
// (users[].taux_commission), exactement comme pour un commercial.
export const TAUX_PARRAINAGE_CLIENT = 3;

// Le client note celui qui est venu chez lui. Trois critères, notés sur 5.
export const CRITERES_NOTE = [
  { id: "habillement", label: "Présentation / tenue", emoji: "👔" },
  { id: "maitrise", label: "Maîtrise du sujet", emoji: "🎓" },
  { id: "respect", label: "Respect et courtoisie", emoji: "🤝" },
];
export const moyenneNote = (e) => {
  const n = CRITERES_NOTE.map((c) => Number(e[c.id] || 0)).filter((x) => x > 0);
  return n.length ? n.reduce((a, b) => a + b, 0) / n.length : 0;
};
// Toutes les évaluations reçues par un employé. Deux emplacements :
//   • u.evaluations — l'ancien : la note était écrite dans la fiche de
//     l'employé noté, PAR le client. Depuis la fermeture de l'annuaire
//     (client-1), le serveur refuse cette écriture — et ce refus bloquait
//     tout le lot d'écritures du client (vécu par Timo, 31/08/2026) ;
//   • evaluations_donnees dans la fiche de chaque CLIENT (par_id désigne
//     l'employé noté) — le nouvel emplacement, que le client a le droit
//     d'écrire puisque c'est SA fiche. Les notes déjà données restent
//     comptées : on additionne les deux.
export const evaluationsDe = (db, u) => [
  ...(u.evaluations || []),
  ...(db?.users || []).flatMap((c) => (c.evaluations_donnees || []).filter((e) => e.par_id === u.id)),
];

// Moyenne d'un employé sur toutes ses évaluations (les deux emplacements).
export const noteMoyenne = (db, u) => {
  const evs = evaluationsDe(db, u);
  if (!evs.length) return null;
  return evs.reduce((s, e) => s + moyenneNote(e), 0) / evs.length;
};
export const etoiles = (n) => "★".repeat(Math.round(n)) + "☆".repeat(5 - Math.round(n));
// Taux par défaut du parrainage, réglable dans ⚙ Paramètres. Rangé dans la fiche
// boutique — comme la note du dimensionnement — donc AUCUNE migration de base.
export const tauxParrainageDefaut = (db) => {
  const b = (db?.boutiques || []).find((x) => typeof x.taux_parrainage === "number");
  return b ? b.taux_parrainage : TAUX_PARRAINAGE_CLIENT;
};
// Le taux d'un parrain : son taux personnel s'il en a un, sinon le taux par défaut.
export const tauxParrain = (u, db) => Number(u?.taux_commission || tauxParrainageDefaut(db));

// Un commercial qui a recruté ce nombre de filleuls devient CHEF D'ÉQUIPE
// automatiquement, et touche une commission sur les commissions de son équipe.
export const SEUIL_CHEF_EQUIPE = 5;
export const TAUX_EQUIPE_DEFAUT = 10; // % de la commission de chaque filleul

// Les commerciaux recrutés par u (son équipe)
// Réseau COMMERCIAL uniquement : un client parrainé ne doit JAMAIS compter ici,
// sinon un client cumulant 5 filleuls deviendrait « chef d'équipe ».
// Le parrainage entre clients utilise un champ distinct : parrain_client_id.
export const filleulsDe = (db, u) => (db.users || []).filter((x) =>
  x.parrain_id === u.id && x.actif !== false && (x.role === "commercial" || x.role === "technicien"));

// Chef d'équipe : soit désigné par l'admin, soit atteint le seuil de recrutement
export const estChefEquipe = (db, u) => !!u.chef_equipe || filleulsDe(db, u).length >= SEUIL_CHEF_EQUIPE;

// COMMISSION D'UNE VENTE pour son commercial.
// Le RABAIS accordé au client est déduit de la commission : c'est le commercial
// qui l'offre, pas l'entreprise. La marge de BMI est donc préservée.
// Le verrou est posé ICI, à la source : toutes les vues des commissions passent
// par cette fonction. Une vente issue d'un devis ne rapporte RIEN tant que le
// client n'a pas réceptionné l'installation.
// ⚠ RÈGLE POSÉE PAR TIMO (29/08/2026), après sa question : « un client qui
// n'a pas payé la totalité et qui signe le PV débloque les commissions —
// comment sont-elles calculées, vu que le paiement n'est pas fini ? »
//
// Constat d'alors : la commission se calculait sur le TOTAL de la vente, et
// le seul verrou était la réception. Sur une installation de 1 000 000 F à
// 5 %, un client qui versait 300 000 F et signait son PV rendait exigibles
// les 50 000 F du commercial — alors qu'il restait 700 000 F à encaisser.
// BMI avançait la trésorerie, et si le client ne finissait jamais de payer,
// la commission, elle, était sortie.
//
// Sa décision : **réception ET dette soldée**. Un franc ne sort pas de la
// caisse avant d'y être entré.
//
// ⚠ `db` est FACULTATIF, et ce n'est pas une négligence : sans lui, on
// retrouve exactement le comportement d'avant. Un écran qui oublierait de le
// passer ne planterait pas — il appliquerait l'ancienne règle, en silence.
// C'est pour cela qu'un contrôle du banc vérifie, appel par appel, que tous
// le passent.
export const commissionBloquee = (v, db) => v.commission_a_la_reception === true
  || (db !== undefined && !venteSoldee(db, v));

// ---- À QUEL COMPTE CLIENT APPARTIENT CETTE LIGNE ? ----
// ⚠ VAGUE 2, ÉTAPE 1 (demande Timo, 29/08/2026 : « Lance 1 »). Une dette ou
// une vente ne portait qu'un NOM et un TÉLÉPHONE — du texte. Le serveur ne
// connaît un client que par son identifiant de compte : sans cette marque,
// impossible de lui dire un jour « ne montre à chacun que SES lignes ».
// Cette étape POSE la marque à la création, et ne ferme rien : rien ne
// change pour personne. (Étape 2 : rapprocher l'existant. Étape 3 : le SQL
// de fermeture, que Timo collera.)
//
// Le téléphone d'abord (memeNumero, les 8 derniers chiffres — le plus
// fiable) ; à défaut le nom EXACT, comme le fait déjà la fiche
// d'installation (chargerDepuisVente). Beaucoup de clients de passage n'ont
// pas de compte : null est alors la bonne réponse, pas une erreur.
export const compteClientPour = (db, tel, nomTexte) => {
  const clients = (db?.users || []).filter((u) => u.role === "client" && u.actif !== false);
  if (tel && chiffresTel(tel).length >= 6) {
    const parTel = clients.find((u) => u.tel && memeNumero(u.tel, tel));
    if (parTel) return parTel.id;
  }
  const nom = String(nomTexte || "").trim().toLowerCase();
  if (nom) {
    const parNom = clients.find((u) =>
      (u.nom_complet || u.nom_base || u.nom || "").trim().toLowerCase() === nom);
    if (parNom) return parNom.id;
  }
  return null;
};

// ---- LA DETTE NÉE D'UNE VENTE À CRÉDIT ----
// Le lien est posé à l'encaissement (Ventes.jsx). Les dettes créées AVANT la
// 2.101.19 ne le portent pas : leurs ventes restent donc traitées comme
// avant — payables dès la réception. On ne devine pas les rattachements
// anciens : deviner, en matière d'argent, est une mauvaise idée.
// ⚠ RÉ-AUDIT DU 29/08/2026 — LA VITESSE. La première écriture parcourait
// TOUTE la table des dettes (`.find`) à chaque vente examinée, jusqu'à trois
// fois par vente (bloquée ? pourquoi ? combien reste-t-il ?). Sur 👑 Équipe
// avec des milliers de ventes et de dettes, cela se serait compté en
// secondes un jour.
//
// On construit désormais la table de correspondance vente → dette UNE FOIS
// par état de la base, et on la retrouve tant que la liste des dettes n'a
// pas changé. La clé du cache est le TABLEAU `db.dettes` lui-même : chaque
// save() en fabrique un neuf (jamais de modification en place — c'est la
// règle de toute l'application), donc un tableau identique garantit des
// dettes identiques. WeakMap : quand un ancien état est oublié, son index
// part avec lui, aucune mémoire ne s'accumule.
//
// Même règle que le `.find` d'origine : la PREMIÈRE dette portant ce
// vente_id gagne.
const indexDettesParVente = new WeakMap();
export const detteDeVente = (db, v) => {
  if (!v || !v.id || !Array.isArray(db?.dettes)) return undefined;
  let index = indexDettesParVente.get(db.dettes);
  if (!index) {
    index = new Map();
    for (const d of db.dettes) if (d.vente_id && !index.has(d.vente_id)) index.set(d.vente_id, d);
    indexDettesParVente.set(db.dettes, index);
  }
  return index.get(v.id);
};

// Ce que le client doit ENCORE sur cette vente. 0 s'il a soldé, 0 aussi
// s'il n'y a jamais eu de dette (vente réglée comptant) — l'immense majorité.
export const resteDuSurVente = (db, v) => {
  const d = detteDeVente(db, v);
  return d ? resteAPayer(d) : 0;
};

export const venteSoldee = (db, v) => resteDuSurVente(db, v) === 0;

// ---- LA PART DU PARRAIN, MÊME RÈGLE ----
// Mot pour mot : « pour le parrain, c'est lorsque le client (filleul) a soldé
// sa dette ». Le filleul, ici, c'est le client de CETTE vente : c'est donc la
// dette de cette vente-là qui décide, la même que pour le commercial.
//
// ⚠ ET L'APPORTEUR EXTERNE AUSSI — TRANCHÉ PAR TIMO LE 29/08/2026.
// `v.apporteur` porte deux personnes différentes : le PARRAIN d'un filleul,
// et l'APPORTEUR D'AFFAIRES externe d'une vente ordinaire (le démarcheur qui
// amène un client sans être client lui-même). La règle du solde s'était
// appliquée aux deux par construction ; la question lui a été posée, sa
// réponse : « l'apporteur externe attend le solde comme le parrain ».
// Ce n'est donc plus un effet de bord, c'est la règle.
export const partParrainBloquee = (v, db) => !!(v.apporteur && v.apporteur.a_la_reception)
  || (db !== undefined && !venteSoldee(db, v));

// ---- 🤝 L'APPORTEUR D'UNE POSE SEULE (Timo, 29/09/2026) ----
// Une pose seule n'a pas de vente : l'apporteur nommé dans son devis est
// posé sur la DETTE de pose (lib/validationDevis.js). Même règle que sur une
// vente : due après la RÉCEPTION du chantier ET le solde du client.
// ⚠ LE MUR : reçoit les dettes et les chantiers DÉJÀ filtrés par l'espace —
// jamais `db.dettes` en entier.
export const posesAvecApporteur = (dettes, chantiers) => (dettes || [])
  .filter((d) => d && d.pose_seule && d.apporteur && d.apporteur.nom)
  .map((d) => {
    const ch = (chantiers || []).find((c) => c && c.dette_id === d.id) || null;
    const receptionne = !!ch && statutChantier(ch) === "receptionne";
    const soldee = Math.max(0, Number(d.montant || 0) - Number(d.paye || 0)) === 0;
    return { dette: d, chantier: ch, receptionne, soldee, bloquee: !receptionne || !soldee };
  });

// ---- 📌 LE MOYEN HABITUEL D'UN APPORTEUR EXTERNE (Timo, 21/09/2026) ----
// Capture de la fenêtre « Moyen de paiement pour FIFO » : **« on demande encore
// le moyen de paiement »**. Devant deux propositions (déduire le moyen du
// compte qui paie · le mémoriser sur la fiche de l'apporteur), il a d'abord
// choisi **« b »** : on le retient, on ne le redemande plus.
// ⚠ RETOURNÉ le jour même, sur sa capture du bouton ✓ Payer : « Sa devrai être
// automatique... Moyen utilisé avec le client ». Le moyen proposé vient donc
// de l'argent du CLIENT (`moyenDuClientPourApporteur`, plus bas) ; ce qui est
// mémorisé ici n'est plus qu'un CHOIX EXPLICITE, posé par ✏️ Moyen et lui
// seul — **le paiement ne l'écrit plus**, sinon le premier paiement figerait
// le moyen pour toujours et la déduction ne servirait jamais deux fois.
// ⚠ Un apporteur externe n'a PAS de fiche à lui — il n'existe que sur les
// ventes qu'il a amenées (`v.apporteur`). Sa « fiche », c'est donc l'ensemble
// de ces lignes : le moyen s'écrit sur toutes, et se relit sur la plus
// récente qui en porte un. Rien à coller dans Supabase.
export const cleApporteur = (nom, tel) => `${String(nom || "").trim()}|${String(tel || "").trim()}`;
export const memeApporteur = (app, nom, tel) => !!app && cleApporteur(app.nom, app.tel) === cleApporteur(nom, tel);
// ⚠ LE MUR : la règle reçoit les ventes DE CET APPORTEUR, déjà filtrées par
// l'espace regardé — jamais `db.ventes` en entier. Une fonction pure qui
// reçoit une table entière et la PARCOURT est un passage de mur en puissance
// (leçon payée deux fois le 18/09/2026).
export function moyenHabituelApporteur(sesVentes) {
  let quand = "", moyen = "";
  (sesVentes || []).forEach((v) => {
    const m = v && v.apporteur && v.apporteur.moyen_habituel;
    if (!m) return;
    const q = `${v.date || ""} ${v.heure || ""}`;
    if (q >= quand) { quand = q; moyen = String(m); }
  });
  return moyen;
}
// ---- 💳 LE MOYEN DU CLIENT, REPRIS D'OFFICE (Timo, 21/09/2026) ----
// Correction de la veille, mot pour mot : « Quand on clique sur payer, les
// moyens de paiement apparaissent encore... Je ne veux pas sa. Sa devrai être
// automatique... **Moyen utilisé avec le client, automatiquement utilisé pour
// payer l'apporteur externe**... Au cas où on veux changer, on clique sur
// moyen ». Le moyen proposé ne vient donc PLUS d'une première réponse
// mémorisée : il vient de l'argent que le CLIENT a versé sur les ventes qui
// ont produit cette commission. L'argent ressort par où il est entré.
// ⚠ On prend la vente la plus RÉCENTE du lot qui sache dire par quoi elle a
// été payée — c'est ce que « le moyen utilisé avec le client » veut dire quand
// un apporteur a amené plusieurs ventes. ✏️ Moyen reste la porte pour en
// changer, et ce choix-là prime.
// ⚠ Une vente à CRÉDIT n'a rien encaissé le jour de la vente : l'argent est
// entré par les règlements de SA dette (et une commission n'est due qu'une
// fois la dette soldée — `partParrainBloquee`). On lit donc le dernier
// règlement qui porte un vrai moyen.
// ⚠ « Crédit (dette) » n'est JAMAIS une façon de payer quelqu'un : seuls les
// moyens d'encaissement sortent d'ici (`MOYENS_ENCAISSEMENT`).
// ⚠ LE MUR : la règle reçoit les ventes DE CET APPORTEUR et les dettes DE
// L'ESPACE, déjà filtrées — jamais `db.ventes` ni `db.dettes` en entier. Une
// fonction pure qui reçoit une table entière et la PARCOURT est un passage de
// mur en puissance (leçon payée deux fois le 18/09/2026).
const quandLigne = (x) => `${x?.date || ""} ${x?.heure || ""}`;
const duPlusRecent = (liste) => [...(liste || [])].sort((a, b) => quandLigne(b).localeCompare(quandLigne(a)));
const moyenUtilisable = (m) => (MOYENS_ENCAISSEMENT.includes(String(m || "")) ? String(m) : "");
export function moyenDuClientPourApporteur(sesVentes, dettes, sesPoses = []) {
  for (const v of duPlusRecent(sesVentes)) {
    const direct = moyenUtilisable(v && v.paiement);
    if (direct) return direct;
    const d = (dettes || []).find((x) => x.vente_id === v.id);
    for (const p of duPlusRecent(d && d.paiements)) {
      const m = moyenUtilisable(p && p.paiement);
      if (m) return m;
    }
  }
  // 🤝 Une pose seule (29/09/2026) : pas de vente, l'argent du client est
  // entré par les règlements de SA dette de pose.
  for (const d of duPlusRecent(sesPoses)) {
    for (const p of duPlusRecent(d && d.paiements)) {
      const m = moyenUtilisable(p && p.paiement);
      if (m) return m;
    }
  }
  return "";
}

// On écrit le moyen sur les lignes DÉSIGNÉES (leurs identifiants), jamais sur
// « toutes les ventes qui portent ce nom » : deux personnes du même nom dans
// deux espaces ne doivent pas se mélanger.
export const poserMoyenApporteur = (ventes, ids, moyen) => {
  const cibles = new Set(ids || []);
  return (ventes || []).map((v) => (cibles.has(v.id) && v.apporteur
    ? { ...v, apporteur: { ...v.apporteur, moyen_habituel: String(moyen || "") } }
    : v));
};

// ---- Réception d'un chantier : déblocage des commissions + notification ----
// Utilisé par les TROIS chemins de réception : le client dans son espace,
// le constat par BMI, et la réception automatique à J+7. Retourne les
// fragments { ventes, messages } à étaler dans le save appelant.
// - débloque la commission du commercial/technicien (commission_a_la_reception)
// - débloque la part du parrain client (apporteur.a_la_reception)
// - si un parrain existe : dépose un message dans son fil « support »
//   (son espace client), non lu, pour qu'il soit prévenu activement.
export const debloquerCommissionsReception = (db, vente_id, contexte) => {
  const ventes = db.ventes || [];
  const vente = ventes.find((v) => v.id === vente_id);
  if (!vente) return { ventes, messages: db.messages || [] };
  const majVentes = ventes.map((v) => (v.id === vente_id
    ? { ...v, commission_a_la_reception: false, commission_debloquee_le: today(),
        apporteur: v.apporteur ? { ...v.apporteur, a_la_reception: false } : v.apporteur }
    : v));
  let messages = db.messages || [];
  const app = vente.apporteur;
  if (app && app.parrain_user_id && app.a_la_reception && Number(app.montant || 0) > 0) {
    messages = [nouveauMessage(SYSTEME, {
      canal: "support", client_id: app.parrain_user_id, vers: versEcran("espace_client"),
      // ⚠ « maintenant due » n'est vrai que si le filleul a fini de payer
      // (règle du 29/08/2026 : réception ET solde) — sinon on le dit.
      texte: `🎉 Bonne nouvelle ! L'installation de votre filleul${app.nom ? ` ${app.nom}` : ""} a été réceptionnée${contexte ? ` (${contexte})` : ""}. ${venteSoldee(db, vente)
        ? `Votre commission de parrainage de ${fmt(app.montant)} est maintenant due : elle vous sera versée par BMI TOGO.`
        : `Votre commission de parrainage de ${fmt(app.montant)} deviendra due dès que votre filleul aura fini de payer son installation.`} Merci de votre confiance !`,
    }), ...messages];
  }
  return { ventes: majVentes, messages };
};

// ---- RATTRAPAGE DES COMMISSIONS GELÉES SUR CHANTIER DÉJÀ RÉCEPTIONNÉ ----
// ⚠ Défaut trouvé lors de la revue de l'Espace client (18/08/2026), le plus
// grave de la revue écran par écran : les deux chemins de SIGNATURE du PV —
// dans l'app comme sur bmitogo.com — marquaient le chantier « réceptionné »
// sans jamais débloquer les commissions. Et le rattrapage J+7 ne regardant
// que les chantiers encore « terminés », il sautait ceux-là : la commission
// du commercial et la part du parrain restaient gelées POUR TOUJOURS.
// Le client qui faisait bien les choses (signer) privait son commercial de
// sa commission ; celui qui ignorait le PV 7 jours la débloquait.
//
// Cette fonction rend les chantiers déjà réceptionnés dont la vente porte
// encore un gel : le déblocage est rejoué pour eux. Elle couvre les DEUX
// chemins de signature (celui du site compris, qu'aucun code de l'app ne
// peut corriger) et tous les chantiers signés PAR LE PASSÉ. Idempotente :
// une vente débloquée n'est jamais resélectionnée.
export const chantiersAReconcilier = (db, profile) =>
  chantiersDeMonEspace(db, profile).filter((c) => {
    if (statutChantier(c) !== "receptionne" || !c.vente_id) return false;
    const v = (db.ventes || []).find((x) => x.id === c.vente_id);
    if (!v) return false;
    return v.commission_a_la_reception === true
      || !!(v.apporteur && v.apporteur.a_la_reception && Number(v.apporteur.montant || 0) > 0);
  });

// ⚠ Demande Timo : la commission se calcule sur le CHIFFRE D'AFFAIRES réel de
// la vente (caVente), pas sur le montant total payé par le client — un
// article « hors boutique » ou déjà compté lors d'une vente antérieure (voir
// Ventes.jsx « Transformer en devis ») n'ouvre droit à AUCUNE commission.
export const commissionBrute = (v, taux) => {
  // ⚠ On rajoute EXACTEMENT la part de rabais que caVente vient de retirer
  // (rabaisImpute), pas le rabais brut : sur un panier mêlant articles de la
  // boutique et articles « hors boutique », les deux diffèrent, et la base de
  // calcul serait faussée.
  const base = caVente(v) + rabaisImpute(v); // total avant le rabais du commercial
  return Math.max(0, Math.round((base * Number(taux || 0)) / 100) - Number(v.rabais || 0));
};

export const commissionVente = (v, taux, db) => (commissionBloquee(v, db) ? 0 : commissionBrute(v, taux));

// Ce qui est gagné mais pas encore exigible : réception des travaux, PUIS
// solde de la dette du client.
export const commissionEnAttente = (v, taux, db) => (commissionBloquee(v, db) ? commissionBrute(v, taux) : 0);

// Pourquoi cette commission est-elle retenue ? L'écran doit le DIRE : « en
// attente de réception » et « le client doit encore 700 000 F » n'appellent
// pas la même action de la part de Timo.
export const motifBlocageCommission = (v, db) => {
  if (v.commission_a_la_reception === true) return "reception";
  if (db !== undefined && !venteSoldee(db, v)) return "paiement";
  return null;
};

// Commission d'une personne sur une vente : seul le COMMERCIAL supporte le rabais
// qu'il a lui-même offert. Le responsable associé, lui, n'a pas à le payer.
//
// Le blocage « réception » est déjà appliqué par commissionVente ci-dessus.
export const commissionPour = (v, nom, taux, db) => (v.commercial === nom
  ? commissionVente(v, taux, db)
  : (commissionBloquee(v, db) ? 0 : Math.round((caVente(v) * Number(taux || 0)) / 100)));

// ---- CE QUI A DÉJÀ ÉTÉ VERSÉ (et non « ce qu'on aurait versé ») ----
// La colonne « Déjà payé » de 👑 Mon équipe RECONSTITUAIT le montant à partir
// du chiffre d'affaires et du taux du moment. Deux erreurs : elle oubliait le
// rabais offert par le commercial et les lignes hors boutique (donc un montant
// trop élevé), et elle changeait rétroactivement dès qu'on modifiait le taux
// d'un commercial — l'argent sorti de la caisse, lui, n'avait pas bougé.
// Depuis 2.100.35 le paiement INSCRIT le montant versé sur la vente ; on le
// relit. Les paiements plus anciens n'ont pas cette trace : on retombe sur la
// formule complète (commissionBrute, rabais déduit), qui reste bien plus juste
// que l'ancien CA × taux.
export const montantVerse = (v, taux) =>
  v?.commission_montant != null ? Number(v.commission_montant) : commissionBrute(v, taux);

// Même principe pour la part d'un chef d'équipe sur la vente d'une recrue.
export const montantVerseEquipe = (v, tauxFilleul, tauxEquipe) =>
  v?.override_montant != null
    ? Number(v.override_montant)
    : Math.round((commissionBrute(v, tauxFilleul) * Number(tauxEquipe || 0)) / 100);

// ---- QUELLES VENTES SONT RÉELLEMENT PAYÉES AUJOURD'HUI ----
// 👑 Mon équipe calculait le MONTANT sur les ventes exigibles, mais tamponnait
// « commission payée » sur TOUTES les ventes non réglées de la période —
// y compris celles dont la commission est gelée jusqu'à la réception de
// l'installation. Résultat : la vente gelée était close sans qu'un franc ne
// soit versé, et le jour où le client réceptionnait, la commission débloquée
// ne réapparaissait jamais. Le commercial la perdait définitivement.
//
// Le montant affiché et la liste tamponnée sortent maintenant de la MÊME
// fonction : ils ne peuvent plus diverger.
export const repartirCommissions = (ventes, taux, db) => {
  const exigibles = [], gelees = [];
  for (const v of ventes || []) (commissionBloquee(v, db) ? gelees : exigibles).push(v);
  // Deux raisons d'être gelée, deux colonnes à l'écran : on les sépare ICI
  // plutôt que dans chaque écran, pour qu'elles ne puissent pas diverger.
  const parMotif = (m) => gelees.filter((v) => motifBlocageCommission(v, db) === m);
  const enReception = parMotif("reception");
  const enPaiement = parMotif("paiement");
  return {
    exigibles, gelees, enReception, enPaiement,
    idsAPayer: exigibles.map((v) => v.id),
    du: exigibles.reduce((s, v) => s + commissionVente(v, taux, db), 0),
    gele: gelees.reduce((s, v) => s + commissionEnAttente(v, taux, db), 0),
    geleReception: enReception.reduce((s, v) => s + commissionBrute(v, taux), 0),
    gelePaiement: enPaiement.reduce((s, v) => s + commissionBrute(v, taux), 0),
    resteClients: enPaiement.reduce((s, v) => s + resteDuSurVente(db, v), 0),
  };
};

// Même règle pour la part d'un CHEF D'ÉQUIPE sur les ventes d'une de ses
// recrues : une vente gelée n'entre jamais dans la liste tamponnée.
// `partParVente` conserve le montant exact versé pour chaque vente : c'est lui
// qui est inscrit sur la vente au paiement, pour que « Déjà payé » relise un
// montant réel au lieu de le reconstituer avec le taux du moment.
// ---- QUI PEUT ÊTRE AFFECTÉ À UN CHANTIER ----
// La liste des techniciens ne regardait aucun espace : on pouvait affecter un
// VRAI technicien à un chantier d'entraînement (et l'inverse). Sa part de
// frais était alors calculée à son nom, et payable depuis une vraie caisse.
// `espaceFormation` est l'espace du CHANTIER (pas celui de la personne qui
// regarde) : c'est lui qui décide, y compris pour l'administrateur.
export const techniciensDeLEspace = (db, liste, espaceFormation) =>
  liste.filter((u) => estCompteFormation(db, u) === !!espaceFormation);

// L'espace d'un chantier : celui de sa boutique quand on peut la retrouver
// (via la vente ou la dette rattachée), sinon l'espace REGARDÉ par le compte
// qui travaille dessus — un chantier sans rattachement n'appartient à aucun
// des deux. ⚠ 14/09/2026 (capture Timo, formulaire de création) : c'était
// l'espace du COMPTE (estCompteFormation) — pour l'administrateur principal,
// toujours le réel, même en regardant la formation : les vrais techniciens
// étaient proposés sur un chantier d'entraînement. « C'est l'espace REGARDÉ
// qui décide, pour lui aussi » : espaceDuCompte.
// ⚠ Timo (15/09/2026) : « ne pas se fier à la boutique mais à l'ESPACE dans
// lequel le chantier ou le devis est élaboré… un travail effectué dans
// formation ne doit pas être visible dans réel, et vice versa. La règle doit
// respecter l'espace, et non la boutique de l'espace. » — c'est la règle qui
// existait déjà (« ce qu'on crée naît dans l'espace qu'on regarde »,
// `marqueEspace`) : elle n'était simplement posée sur AUCUN chantier.
// ORDRE DE CONFIANCE : la marque de la fiche d'abord (elle dit l'espace où le
// travail a été fait), la boutique ensuite (fiches anciennes, sans marque),
// l'espace regardé en dernier recours.
export const espaceDeLaFiche = (c) => (c && Object.prototype.hasOwnProperty.call(c, "formation") ? !!c.formation : null);
// L'espace d'un DEVIS — il n'appartient à aucune boutique, il porte donc sa
// marque (`formation`), posée à sa naissance. Sans marque (devis ancien),
// c'est l'espace REGARDÉ qui décide, jamais ce qu'EST le compte : règle du
// 14/09/2026, et elle compte ici, car c'est elle qui empêche un vrai
// message WhatsApp de partir d'un devis d'entraînement.
export const espaceDuDevis = (db, d, profile) => {
  const marque = espaceDeLaFiche(d);
  return marque !== null ? marque : espaceDuCompte(db, profile);
};

// 📋 L'espace d'une DETTE — même charpente que celle d'un chantier
// (20/09/2026, la relance du numéro BMI). ⚠ C'est l'espace de la DONNÉE qui
// décide, jamais celui de la personne qui clique : l'administrateur
// principal est un compte RÉEL même quand il regarde la formation (leçon de
// `retenueOutilPourPrime`, 18/09). Sans ça, une dette d'ENTRAÎNEMENT
// enverrait un vrai message WhatsApp à un vrai numéro.
export const espaceDeLaDette = (db, d, profile) => {
  const marque = espaceDeLaFiche(d);
  if (marque !== null) return marque;
  return d?.boutique ? estBoutiqueFormation(db, d.boutique) : espaceDuCompte(db, profile);
};

export const espaceDuChantier = (db, c, profile) => {
  const marque = espaceDeLaFiche(c);
  if (marque !== null) return marque;
  const b = c ? boutiqueDuChantier(db, c) : null;
  return b ? estBoutiqueFormation(db, b) : espaceDuCompte(db, profile);
};

// Les boutiques de vente où un geste sur CE chantier peut tomber (encaisser
// une pose, remettre un cadeau) : celles de l'espace regardé ET de l'espace
// du chantier — jamais l'autre (capture Timo, 29/09/2026 : « Encaissé dans
// quelle boutique ? » proposait DFORMATION et AFORMATION à côté de BMI
// DEMAKPOE sur un chantier réel). C'est l'espace de l'ARGENT qui décide.
export const boutiquesVenteDuChantier = (db, profile, c) => {
  const formation = !!espaceDuChantier(db, c, profile);
  return boutiquesVisibles(db, profile, boutiquesVente(db)).filter((b) => !!b.formation === formation);
};

export const repartirCommissionEquipe = (ventes, tauxFilleul, tauxEquipe, db) => {
  const tx = Number(tauxEquipe || 0);
  let due = 0, versees = 0, gelee = 0;
  const idsAPayer = [], partParVente = {};
  for (const v of ventes || []) {
    if (commissionBloquee(v, db)) { gelee += Math.round((commissionEnAttente(v, tauxFilleul, db) * tx) / 100); continue; }
    if (v.override_payee) { versees += montantVerseEquipe(v, tauxFilleul, tauxEquipe); continue; }
    const part = Math.round((commissionVente(v, tauxFilleul, db) * tx) / 100);
    due += part;
    partParVente[v.id] = part;
    idsAPayer.push(v.id);
  }
  return { due, versees, gelee, idsAPayer, partParVente };
};

// Normalise un nom d'article pour le comparer : majuscules, sans accents,
// sans ponctuation, sans espaces multiples, et au singulier grossier.
// « Panneaux 550 W » et « PANNEAU 550W » deviennent la même chose.
export const normNom = (s) => String(s || "")
  .toUpperCase()
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^A-Z0-9]+/g, " ")
  .trim()
  .split(" ").map((m) => (m.length > 3 && m.endsWith("S") ? m.slice(0, -1) : m)).join(" ");

// Cherche l'article correspondant dans une liste : d'abord exact, puis par inclusion.
export const trouverArticle = (liste, nom) => {
  const n = normNom(nom);
  if (!n) return null;
  return liste.find((p) => normNom(p.nom) === n)
    || liste.find((p) => normNom(p.nom).includes(n) || n.includes(normNom(p.nom)))
    || null;
};

// ---- REPRENDRE UNE PROFORMA DANS LE PANIER D'UNE VENTE ----
// Timo (11/09/2026), après avoir demandé comment font les grands logiciels :
// il choisit de garder la proforma telle qu'elle est, mais de la rendre
// REPRENABLE — « le vendeur ne ressaisit plus le panier au comptoir ».
// Depuis 2.101.135 chaque ligne émise garde `produit_id` ; les proformas plus
// anciennes sont retrouvées par leur nom dans la boutique (trouverArticle).
// Fonction PURE : elle ne modifie rien, l'écran décide quoi en faire.
//   • une proforma d'une AUTRE boutique n'est jamais reprise ici — le stock
//     n'est pas le même : on DIT laquelle, on ne change jamais de boutique
//     tout seul (règle Timo : « ne jamais changer de boutique ») ;
//   • un article introuvable dans la boutique n'entre pas au panier (la sortie
//     de stock a besoin de sa fiche) : il est listé au vendeur, qui l'ajoute ;
//   • le prix repris est celui de la proforma ; un écart avec le prix du jour
//     est SIGNALÉ, jamais corrigé en douce ;
//   • remise : depuis le 10/09/2026 une remise de ligne et une remise générale
//     ne cohabitent plus — une vieille proforma qui a les deux voit sa remise
//     générale écartée, et l'écran le dit (sinon l'encaissement serait refusé
//     sans que le vendeur comprenne pourquoi).
export function reprendreProforma(db, pf, boutique) {
  if (!pf) return { refus: "Proforma introuvable." };
  if (pf.boutique && pf.boutique !== boutique) {
    return { refus: `Cette proforma a été émise à ${pf.boutique}. Choisissez d'abord la boutique ${pf.boutique} pour la reprendre : le stock n'est pas le même.` };
  }
  const enStock = (db.produits || []).filter((p) => p.boutique === boutique);
  let panier = [];
  const introuvables = [];
  const prixChanges = [];
  for (const l of pf.lignes || []) {
    const p = (l.produit_id ? enStock.find((x) => x.id === l.produit_id) : null) || trouverArticle(enStock, l.article);
    if (!p) { introuvables.push(String(l.article || "?")); continue; }
    const pu = Number(l.pu || 0);
    if (Number(p.prix_vente || 0) !== pu) prixChanges.push({ article: p.nom, propose: pu, aujourdhui: Number(p.prix_vente || 0) });
    panier = mettreAuPanier(panier, p, Number(l.qte || 0), pu, Number(l.remise_ligne || 0));
  }
  const aRemiseLigne = panier.some((l) => Number(l.remise_ligne || 0) > 0);
  return {
    refus: "", panier, introuvables, prixChanges,
    remisePct: aRemiseLigne ? 0 : Number(pf.remise_pct || 0),
    remiseEcartee: aRemiseLigne && Number(pf.remise_pct || 0) > 0,
  };
}

// ---- ✏️ MODIFIER UNE PROFORMA (Timo, 30/09/2026, « a, 2 oui, 3 oui ») ----
//   a) celui qui l'a établie et l'administrateur, personne d'autre ;
//   2) une proforma déjà ENCAISSÉE ne se modifie plus (elle est devenue une
//      vente : on vendrait sur une offre qui n'est plus celle du reçu) ;
//   3) une proforma dont la remise dépasse 3 % (générale ou sur un article)
//      ne se modifie que par l'administrateur — sinon un vendeur changerait
//      les articles en gardant la remise, et l'encaisserait ensuite par la
//      règle de la remise gardée (remiseDeProformaGardee). Le serveur refuse
//      pareil (securite-34).
// Elle GARDE son numéro, remplace l'ancienne (jamais un doublon), et laisse
// sa TRACE : modifie_le, modifie_par, nb_modifications, et l'ancienne version
// dans historique_modif (liste qui ne rétrécit jamais).
export const proformaAuDelaDuPlafond = (pf, plafond = PLAFOND_REMISE_PCT_DEFAUT) =>
  remiseExigeAdmin(pf?.remise_pct, plafond) || (pf?.lignes || []).some((l) => remiseLigneExigeAdmin(l, plafond));
export const auteurDeLaProforma = (pf, profile) =>
  pf?.par_id ? pf.par_id === profile?.id : !!pf?.par && pf.par === profile?.nom;
export const critiqueModifProforma = (db, pf, profile) => {
  if (!pf) return "Proforma introuvable.";
  const vs = ventesDeProforma(db, pf);
  if (vs.length) return `La proforma N° ${pf.numero} a déjà été encaissée le ${dFR(vs[0].date)} : elle ne se modifie plus. Pour une nouvelle offre, établissez une nouvelle proforma.`;
  if (profile?.role !== "admin" && !auteurDeLaProforma(pf, profile)) return `Seuls ${pf.par || "son auteur"}, qui l'a établie, et l'administrateur peuvent modifier la proforma N° ${pf.numero}.`;
  const plafond = plafondRemise(db);
  if (profile?.role !== "admin" && proformaAuDelaDuPlafond(pf, plafond)) return `La proforma N° ${pf.numero} porte une remise de plus de ${plafond} % : seul l'administrateur peut la modifier.`;
  return "";
};
export const proformaModifiee = (avant, nouvelle, profile, quand = maintenantISO()) => {
  const { historique_modif, ...ancienne } = avant || {};
  // 🧾 19/10/2026 : le mode de la remise suit la nouvelle version (une remise
  // repassée en % ne garde pas l'ancien « libre »).
  const { remise_mode: _ancienMode, ...avantSansMode } = avant || {};
  return {
    ...avantSansMode,
    ...(nouvelle.remise_mode ? { remise_mode: nouvelle.remise_mode } : {}),
    client: nouvelle.client, tel: nouvelle.tel,
    prenom: nouvelle.prenom, entreprise: nouvelle.entreprise,
    sous_total: nouvelle.sous_total, remise_pct: nouvelle.remise_pct, remise_montant: nouvelle.remise_montant,
    total: nouvelle.total, lignes: nouvelle.lignes,
    id: avant.id, numero: avant.numero,
    modifie_le: quand, modifie_par: profile?.nom || "?", modifie_par_id: profile?.id || null,
    nb_modifications: Number(avant.nb_modifications || 0) + 1,
    historique_modif: [...(historique_modif || []), ancienne],
  };
};

// ---- LA REMISE D'UNE PROFORMA SUIT SA VENTE, SI LE PANIER N'A PAS BOUGÉ ----
// Timo (30/09/2026, capture : la proforma à 7 % faite par l'administrateur,
// reprise par le gérant, refusée à l'encaissement) → décision « b » : la
// remise accordée sur la proforma est gardée par TOUT vendeur, mais
// SEULEMENT si le panier est resté le même — mêmes articles, mêmes
// quantités, mêmes prix, mêmes remises de ligne, même pourcentage. La remise
// accordée porte sur une offre précise, pas sur ce que le client ajoutera.
// Le serveur applique LA MÊME comparaison (securite-33, panier_normalise).
// Deux lignes du même article au même prix se comptent ensemble (le panier
// les fusionne, mettreAuPanier). Une proforma sans `produit_id` sur chaque
// ligne (d'avant 2.101.135) n'ouvre rien : on ne compare pas sur un nom.
export const panierNormalise = (lignes) => {
  const m = new Map();
  for (const l of lignes || []) {
    const cle = `${l.produit_id || ""}|${Number(l.pu || 0)}`;
    const x = m.get(cle) || { p: String(l.produit_id || ""), pu: Number(l.pu || 0), q: 0, r: 0 };
    x.q += Number(l.qte || 0); x.r += Number(l.remise_ligne || 0);
    m.set(cle, x);
  }
  return [...m.values()].sort((a, b) => (a.p === b.p ? a.pu - b.pu : a.p < b.p ? -1 : 1));
};
export const remiseDeProformaGardee = (pf, panier, remisePct) => {
  const lignes = pf?.lignes || [];
  if (!lignes.length || lignes.some((l) => !l.produit_id)) return false;
  if (Number(pf.remise_pct || 0) !== Number(remisePct || 0)) return false;
  return JSON.stringify(panierNormalise(lignes)) === JSON.stringify(panierNormalise(panier));
};

// Ce qu'une proforma est DEVENUE : les ventes qui en sont issues, la plus
// récente d'abord. Timo (11/09/2026) : « une proforma reprise devrait plus
// être reprenable encore ? » — sa décision : **l'avertissement, pas le
// blocage**, « avec un nouveau numéro de reçu évidemment car c'est une
// nouvelle vente » (le numéro est de toute façon recalculé à chaque vente).
// Un client peut recommander le même matériel : on prévient, il tranche.
export const ventesDeProforma = (db, pf) => (!pf ? [] : (db.ventes || [])
  .filter((v) => v.proforma_id && v.proforma_id === pf.id)
  .sort((a, b) => `${b.date} ${b.heure || ""}`.localeCompare(`${a.date} ${a.heure || ""}`)));

// ⚠ DEMANDE TIMO (25/08/2026) — LA PRÉSÉLECTION D'UN ARTICLE DÉJÀ CONNU.
//
// Premier essai rejeté par lui : une question à l'ajout, « cet article existe
// déjà dans une autre boutique, est-ce bien la bonne ? ». Ses boutiques
// VENDENT LES MÊMES ÉQUIPEMENTS : l'article déjà présent ailleurs est donc le
// cas NORMAL, pas l'anomalie. Une alerte qui se déclenche sur le cas normal
// n'apprend rien, et habitue à cliquer OK sans lire.
//
// Sa proposition, retenue : « lorsqu'on tape le nom de l'article, s'il est
// déjà enregistré ailleurs, proposer la présélection ». On ne pose plus de
// question, on rend service.
//
// ⚠ CORRIGÉ LE MÊME JOUR : « dans la même boutique, les articles ne sont pas
// proposés ». C'était volontaire de ma part — et c'était une erreur. Voir un
// article DÉJÀ présent ici est justement ce qui évite de le créer deux fois,
// et donc de couper son stock en deux fiches. La proposition couvre
// désormais tout le catalogue de l'espace, boutique en cours comprise ;
// l'écran choisit quoi faire du clic (reprendre la fiche, ou ouvrir la
// correction si l'article est déjà ici).
//
// Renvoie [{ article, boutiques }] — une entrée par nom d'article distinct.
export const articlesSimilaires = (db, profile, boutique, nom, limite = 6) => {
  const cherche = normNom(nom);
  // ⚠ DÈS LA PREMIÈRE LETTRE (demande Timo, 25/08/2026). J'avais mis le seuil
  // à deux lettres pour éviter le bruit — mais taper « C » et ne rien voir
  // donne l'impression que la proposition ne marche pas. Le bruit est réglé
  // autrement : par le CLASSEMENT ci-dessous, qui fait remonter les noms qui
  // COMMENCENT par ce qu'on tape, et par la limite de la liste.
  if (!cherche) return [];
  // ⚠ DEUX FILTRES, ET LES DEUX SONT NÉCESSAIRES.
  //
  // 1. VISIBILITÉ : on ne propose que des boutiques que ce compte a le droit
  //    de voir. Sans ça, un compte d'entraînement verrait les vrais prix
  //    d'achat de l'entreprise.
  //
  // 2. MÊME ESPACE QUE LA BOUTIQUE VISÉE. L'administrateur principal, lui,
  //    voit LES DEUX espaces (dérogation « tous ») : ma première version lui
  //    proposait donc des articles d'ENTRAÎNEMENT, avec leurs prix fictifs
  //    (« vente 2 500 F »), pendant qu'il créait un article dans une VRAIE
  //    boutique. Un clic et un prix d'école entrait dans le stock réel.
  //    La règle qui compte n'est pas « ce que le compte peut voir » mais
  //    « où l'article va être créé ».
  const cible = (db.boutiques || []).find((b) => b.nom === boutique);
  if (!cible) return [];
  const visibles = new Set(
    boutiquesVisibles(db, profile, db.boutiques || [])
      .filter((b) => !!b.formation === !!cible.formation)
      .map((b) => b.nom)
  );
  const parNom = new Map();
  for (const x of db.produits || []) {
    if (!visibles.has(x.boutique)) continue;
    const n = normNom(x.nom);
    if (!n.includes(cherche)) continue;
    // ⚠ La fiche retenue pour un même nom est celle de la boutique EN COURS
    // quand elle existe : c'est elle qu'il faut corriger plutôt que
    // recopier, et c'est elle qui porte les bons prix pour ce point de vente.
    if (!parNom.has(n)) parNom.set(n, { article: x, boutiques: [] });
    const e = parNom.get(n);
    if (x.boutique === boutique) e.article = x;
    e.boutiques.push(x.boutique);
  }
  // ⚠ Le classement fait tout l'intérêt de la première lettre : « C » doit
  // proposer COFFRET et CABLE, pas le premier article qui contient un « c »
  // au milieu d'un mot. Trois rangs :
  //   0 — le nom commence par ce qu'on tape ;
  //   1 — un MOT du nom commence par ce qu'on tape (ex. « 12M » dans
  //       « COFFRET APPARENT 12M ») ;
  //   2 — le reste.
  // À rang égal, ordre alphabétique : la liste ne saute pas d'une frappe à
  // l'autre, ce qui compte quand on clique vite.
  const rang = (a) => {
    const n = normNom(a.nom);
    if (n.startsWith(cherche)) return 0;
    if (n.split(" ").some((mot) => mot.startsWith(cherche))) return 1;
    return 2;
  };
  return [...parNom.values()]
    .sort((x, y) => rang(x.article) - rang(y.article)
      || normNom(x.article.nom).localeCompare(normNom(y.article.nom)))
    .slice(0, limite);
};

// ⚠ QUI PORTE DÉJÀ CE NUMÉRO ? (demande Timo, 25/08/2026)
//
// Le contrôle « ce numéro est-il déjà connu ? » existait dans trois écrans,
// et les trois comparaient les CHIFFRES BRUTS : « +228 90 11 22 33 » et
// « 90112233 » n'étaient donc pas reconnus comme la même personne. On créait
// un doublon sans le savoir — et en parrainage, une deuxième prime était due.
//
// Et plutôt que de laisser l'utilisateur tout saisir avant de se voir refuser
// la création, on PROPOSE : dès qu'il tape le numéro, ceux qui le portent
// déjà s'affichent. Même principe que la présélection d'articles — on ne pose
// pas une question, on rend service.
export const comptesAvecCeNumero = (db, profile, tel, limite = 5) => {
  const cherche = numeroComparable(tel);
  if (cherche.length < 4) return [];
  // ⚠ Cloisonnement : un compte de formation ne doit pas voir les vrais
  // clients, ni l'inverse — même règle que partout ailleurs.
  const espace = espaceDuCompte(db, profile);
  return (db.users || [])
    .filter((u) => u.tel && memeNumero(u.tel, tel))
    .filter((u) => espace === undefined || !!u.formation === espace)
    .slice(0, limite);
};

// ============ RÉSERVATIONS PRÉPAYÉES ============
// Le client paie par tranches AVANT d'emporter. L'argent encaissé est une AVANCE
// (compte 4191), pas un chiffre d'affaires : il ne devient CA qu'à la livraison.
// Le stock n'est réservé qu'à la livraison (décision retenue).
export const estReservation = (d) => d.type === "prepaye";
export const reservations = (db) => (db.dettes || []).filter(estReservation);
export const dettesClassiques = (db) => (db.dettes || []).filter((d) => !estReservation(d));
export const resteAPayer = (d) => Math.max(0, Number(d.montant || 0) - Number(d.paye || 0));
export const totalReservation = (r) => (r.articles || []).reduce((s, l) => s + Number(l.qte) * Number(l.pu), 0);

// ============ DEMANDES DE RAVITAILLEMENT ============
// Une boutique demande de la marchandise ; la demande est stockée dans SA fiche
// (aucune migration de base). Le magasinier la voit, prépare le bon, et sert.
export const demandesDe = (b) => b.demandes || [];
// ⚠ Cloisonnement : le magasinier ne doit voir QUE les demandes de son
// espace. Sans `profile`, le magasinier réel recevait les demandes des
// boutiques d'entraînement et les servait depuis le VRAI dépôt — le stock
// physique ne correspondait alors plus au logiciel.
export const demandesEnAttente = (db, profile) =>
  boutiquesVisibles(db, profile, (db.boutiques || []).filter((b) => !b.depot))
    .flatMap((b) => demandesDe(b).filter((d) => d.statut === "en_attente").map((d) => ({ boutique: b.nom, d })));

// Articles sous le seuil dans les boutiques de vente (le magasinier voit l'alerte,
// pas le stock complet de la boutique) — dans son espace uniquement.
export const alertesBoutiques = (db, stock, profile) => {
  const visibles = new Set(boutiquesVisibles(db, profile, db.boutiques || []).map((b) => b.nom));
  return (db.produits || [])
    .filter((p) => !estDepot(db, p.boutique) && visibles.has(p.boutique))
    .map((p) => ({ p, actuel: stock(db, p) }))
    .filter((x) => x.actuel <= Number(x.p.seuil || 0))
    .sort((a, b) => a.actuel - b.actuel);
};

// ---- LA LISTE DES ARTICLES À RÉAPPROVISIONNER (Timo, 10/09/2026 :
// « comment avoir la liste de tous les articles à approvisionner ? ») ----
// Pour UNE boutique (ou un magasin) : tous les articles au seuil ou en
// dessous, du plus urgent au moins urgent (le plus loin sous son seuil
// d'abord, puis le plus petit reste). `manque` = seuil − reste, au moins 1 :
// c'est la quantité proposée dans la demande de ravitaillement.
// ---- LA QUANTITÉ À COMMANDER D'APRÈS LE RYTHME DES VENTES (26/09/2026) ----
// Timo, après la comparaison avec les autres logiciels : « 3 » — la liste ne
// regardait que le SEUIL (seuil 5, reste 3 → « commandez-en 2 »), sans savoir
// si l'article part à 2 par mois ou à 40. Décisions : on regarde les ventes des
// 30 derniers jours (« 3a »), on veut tenir 3 semaines (« ok pour tout ») ;
// ce dernier chiffre se règle dans ⚙ Paramètres (admin, sur les boutiques).
//   • ce qui est PARTI dans la période = lignes de vente (sauf `deja_sorti`,
//     déjà compté à la sortie des 🛠 travaux), plus les sorties de travaux
//     nettes de leurs retours, moins ce que BMI a REPRIS au client ;
//   • à commander = ce qu'on vendra pendant la durée choisie − ce qui reste ;
//   • ⚠ LE SEUIL RESTE UN PLANCHER : un article sous son seuil apparaît
//     toujours, même s'il ne se vend pas — c'est alors l'ancienne règle seule ;
//   • l'application PROPOSE, elle ne commande jamais : la demande au magasin
//     reprend ces quantités, modifiables avant l'envoi.
export const JOURS_RYTHME_VENTES = 30;
export const COUVERTURE_JOURS_DEFAUT = 21;
export const couvertureStockJours = (db) => {
  const b = (db?.boutiques || []).find((x) => Number(x?.reappro_couverture_jours) > 0);
  return b ? Number(b.reappro_couverture_jours) : COUVERTURE_JOURS_DEFAUT;
};
// 🏗 Le matériel parti au chantier (11/10/2026) se consomme comme une vente.
// 🔄 L'article rendu au stock à un échange (14/10/2026) revient comme une reprise.
const TYPES_SORTIE_RYTHME = ["sortie_travaux", "retour_travaux", "reprise_client", "echange_client", "sortie_chantier", "retour_chantier"];
const jourMoins = (jour, n) => {
  const d = new Date(`${String(jour).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return "";
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
};
// Unités parties sur les `jours` derniers jours (aujourd'hui compris), pour
// TOUS les articles en UN passage (une carte id → quantité) : l'écran Stocks
// se redessine souvent, on ne reparcourt pas les ventes article par article.
export const venduParProduitSurPeriode = (db, jours = JOURS_RYTHME_VENTES, aujourdhui = today()) => {
  const fin = String(aujourdhui).slice(0, 10);
  const debut = jourMoins(fin, jours - 1);
  const dansLaPeriode = (d) => { const j = String(d || "").slice(0, 10); return j >= debut && j <= fin; };
  const carte = new Map();
  const ajouter = (pid, n) => { if (pid) carte.set(pid, (carte.get(pid) || 0) + n); };
  (db.ventes || []).forEach((v) => {
    if (!dansLaPeriode(v.date)) return;
    lignesVente(v).forEach((l) => { if (!l.deja_sorti && !l.au_chantier) ajouter(l.produit_id, Number(l.qte || 0)); });
  });
  // Un ajustement négatif est une sortie : on le compte en positif.
  (db.ajustements || []).forEach((a) => {
    if (TYPES_SORTIE_RYTHME.includes(a.type) && dansLaPeriode(a.date)) ajouter(a.produit_id, -Number(a.qte || 0));
  });
  return carte;
};
export const venduSurPeriode = (db, pid, jours = JOURS_RYTHME_VENTES, aujourdhui = today()) =>
  Math.max(venduParProduitSurPeriode(db, jours, aujourdhui).get(pid) || 0, 0);

// 🎯 LE STOCK À ATTEINDRE (Timo, 29/09/2026, « b ») : le seuil dit QUAND
// commander, pas COMBIEN. Une fiche peut porter `stock_cible` (plus grand que
// le seuil) : sous le seuil, on propose de REMONTER jusqu'à lui, pas jusqu'au
// seuil — sinon l'article revient sur la liste à la vente suivante. Sans
// stock à atteindre (ou un chiffre qui n'est pas au-dessus du seuil), rien ne
// change : c'est le seuil.
export const niveauARemonter = (p) => {
  const seuil = Number(p?.seuil || 0);
  const cible = Number(p?.stock_cible || 0);
  return cible > seuil ? cible : seuil;
};
// Refus à la saisie : un stock à atteindre au niveau du seuil ou en dessous
// ne voudrait rien dire. Vide ou 0 = pas de stock à atteindre.
export const critiqueStockCible = (seuil, cible) => {
  const c = Number(cible || 0);
  if (!c) return "";
  if (c < 0) return "Le stock à atteindre ne peut pas être négatif.";
  if (c <= Number(seuil || 0)) return `Le stock à atteindre (${c}) doit être plus grand que le seuil (${Number(seuil || 0)}). Laissez la case vide pour commander jusqu'au seuil seulement.`;
  return "";
};

// `options` absent → l'ancienne règle du seuil seule (utile au banc et à un
// écran qui ne voudrait pas du rythme). Avec `options.couverture` → le rythme.
export const articlesAReapprovisionner = (db, stock, boutique, options = null) => {
  const vendus = options ? venduParProduitSurPeriode(db, options.jours || JOURS_RYTHME_VENTES, options.aujourdhui || today()) : null;
  return (db.produits || [])
  .filter((p) => p.boutique === boutique)
  .map((p) => {
    // 🔒 « C a » (Timo, 12/10/2026) : le matériel RÉSERVÉ pour un chantier
    // (lib/achatsChantier.js, `options.reserves` = Map produit → quantité) ne
    // compte pas : on regarde le DISPONIBLE. `stockReel` garde le stock.
    const stockReel = stock(db, p);
    const reserve = Number(options?.reserves?.get(p.id) || 0);
    const actuel = stockReel - reserve;
    const seuil = Number(p.seuil || 0);
    const niveau = niveauARemonter(p);
    const manqueSeuil = actuel <= seuil ? Math.max(niveau - actuel, 1) : 0;
    if (!options) return { p, actuel, seuil, niveau, manque: manqueSeuil };
    const jours = options.jours || JOURS_RYTHME_VENTES;
    const couverture = options.couverture || COUVERTURE_JOURS_DEFAUT;
    const vendu = Math.max(vendus.get(p.id) || 0, 0);
    const parJour = vendu / jours;
    const besoin = Math.ceil(parJour * couverture);
    const manqueRythme = Math.max(besoin - Math.max(actuel, 0), 0);
    const tientJours = parJour > 0 ? Math.max(Math.floor(Math.max(actuel, 0) / parJour), 0) : null;
    return { p, actuel, stockReel, reserve, seuil, niveau, vendu, parJour, tientJours, manque: Math.max(manqueSeuil, manqueRythme), parRythme: manqueRythme > manqueSeuil };
  })
  .filter((x) => (options ? x.manque > 0 : x.actuel <= x.seuil))
  .sort((a, b) => {
    if (options) {
      const ta = a.tientJours ?? Infinity, tb = b.tientJours ?? Infinity;
      if (ta !== tb) return ta - tb;
    }
    return (a.actuel - a.seuil) - (b.actuel - b.seuil) || a.actuel - b.actuel || a.p.nom.localeCompare(b.p.nom);
  });
};

// ============ APPORTEURS D'AFFAIRES ============
// N'IMPORTE QUEL utilisateur qui amène un client peut être crédité de la vente
// et toucher sa commission, s'il a un taux de commission défini par l'admin.
export const aUnTaux = (u) => Number(u.taux_commission || 0) > 0;

// 🎯 LE TAUX D'UN AGENT = CELUI DE SA FICHE D'EMPLOYÉ (Timo, 30/09/2026,
// décision « b »). Il en existait deux : `commerciaux[].taux` (🎯 Commerciaux,
// « Modifier ») ne servait qu'au classement, `users[].taux_commission`
// (👥 Utilisateurs → 💰 Commission) sert à PAYER — et ils ne se suivaient
// pas. 🎯 Commerciaux AFFICHE désormais celui qui paie, sans pouvoir le
// changer. Un agent sans compte n'est payé par personne : son taux est 0, et
// l'écran le dit. `comptes` = la liste DÉJÀ filtrée par l'espace regardé.
export const compteDeLAgent = (comptes, c) => {
  const memes = (comptes || []).filter((u) => u.role !== "client" && u.nom === c?.nom);
  return memes.find((u) => u.role === "commercial") || memes[0] || null;
};
export const tauxDeLAgent = (comptes, c) => Number(compteDeLAgent(comptes, c)?.taux_commission || 0);
// ⚠ Cloisonnement : on ne propose que des collègues du MÊME espace —
// créditer une vente d'entraînement à un commercial réel (ou l'inverse)
// n'aurait aucun sens, et la vente porterait son nom pour toujours.
export const apporteursPossibles = (db, profile) => {
  const noms = new Map();
  // ⚠ DÉFAUT TROUVÉ EN BALAYANT LES LISTES DÉROULANTES (29/08/2026) : la
  // condition était « je vois les deux espaces → je les prends TOUS ». Pour
  // l'administrateur principal, la liste des apporteurs mêlait donc les vrais
  // commerciaux et ceux d'entraînement, quel que soit l'espace regardé — et
  // une vraie vente pouvait être attribuée à un commercial de formation, dont
  // la commission aurait été calculée à son nom.
  // C'est l'espace REGARDÉ qui décide, comme partout ailleurs.
  const monEspace = espaceDuCompte(db, profile);
  const memeEspace = (u) => !!u.formation === monEspace;
  (db.users || []).filter((u) => u.actif !== false && u.role !== "client" && aUnTaux(u) && memeEspace(u))
    .forEach((u) => noms.set(u.nom, { id: u.id, nom: u.nom, taux: Number(u.taux_commission || 0), role: u.role }));
  // Depuis le 19/08/2026 la table `commerciaux` porte SA PROPRE marque
  // d'espace (voir TABLES_PAR_MARQUE). On la lit en priorité ; pour les
  // fiches créées avant, on retombe sur l'espace du compte du même nom,
  // et à défaut la fiche est considérée comme RÉELLE (le doute profite
  // aux vraies données).
  (db.commerciaux || []).filter((c) => c.actif !== false)
    .forEach((c) => {
      const compte = (db.users || []).find((u) => u.nom === c.nom);
      const reference = c.formation !== undefined ? c : (compte || {});
      if (!memeEspace(reference)) return;
      // Sans compte, personne ne le paie : taux 0 (décision « b », 30/09/2026 —
      // `c.taux` ne commande plus rien).
      if (!noms.has(c.nom)) noms.set(c.nom, { id: c.id, nom: c.nom, taux: 0, role: "commercial" });
    });
  return [...noms.values()].sort((a, b) => a.nom.localeCompare(b.nom));
};
// A-t-il quelque chose à voir dans « Ma commission » ?
export const estApporteur = (db, profile) => {
  const moi = (db.users || []).find((u) => u.id === profile.id);
  return (moi && aUnTaux(moi)) || (db.ventes || []).some((v) => v.commercial === profile.nom || v.responsable === profile.nom);
};

// ============ MAGASINS (dépôts) ============
// Une « boutique » marquée depot:true est un MAGASIN : on y stocke, on n'y vend pas.
// Les boutiques de vente sont ravitaillées depuis les magasins (transferts).
export const estDepot = (db, nom) => !!(db.boutiques || []).find((b) => b.nom === nom)?.depot;
export const boutiquesVente = (db) => (db.boutiques || []).filter((b) => !b.depot && !b.terrain);
export const magasinsDe = (db) => (db.boutiques || []).filter((b) => b.depot);
// ⚠ Boutique VIRTUELLE (pas un vrai point de vente) — sert uniquement de
// caisse séparée pour les encaissements de terrain (« Pose seule », demande
// Timo : un technicien encaisse en espèces/mobile money sur un chantier,
// sans jamais passer par une boutique physique). N'apparaît JAMAIS dans les
// sélecteurs de boutique classiques (vente, stock…) — seulement dans Caisse
// et dans le mécanisme d'encaissement dédié aux chantiers "pose seule".
export const NOM_BOUTIQUE_TERRAIN = NOM_CAISSE_TERRAIN;
// ⚠ La caisse TERRAIN existe en DEUX exemplaires depuis le lot 2 Espace
// client : une réelle, une d'entraînement. Sans la seconde, un client de
// FORMATION qui validait un devis « pose seule » créait sa dette dans la
// caisse TERRAIN réelle — geste que le verrou de cloisonnement (et le
// serveur) refusaient à juste titre : l'app proposait ce qu'elle
// interdisait ensuite, exactement la contradiction relevée par Timo sur
// les boutiques de formation.
export const NOM_BOUTIQUE_TERRAIN_FORMATION = NOM_CAISSE_TERRAIN_FORMATION;
export const boutiqueTerrain = (db, formation = false) =>
  (db.boutiques || []).find((b) => b.terrain && !!b.formation === !!formation) || null;
// Crée la boutique TERRAIN si elle n'existe pas encore — appelé au moment
// où la première fiche "pose seule" en a besoin, pas au démarrage de l'app
// (évite de l'imposer aux installations qui ne l'utiliseront jamais).
export const assurerBoutiqueTerrain = (db, formation = false) => {
  if (boutiqueTerrain(db, formation)) return db;
  const caisse = formation
    ? { id: "b_terrain_formation", nom: NOM_BOUTIQUE_TERRAIN_FORMATION, terrain: true, formation: true, actif: true }
    : { id: "b_terrain", nom: NOM_BOUTIQUE_TERRAIN, terrain: true, actif: true };
  return { ...db, boutiques: [...(db.boutiques || []), caisse] };
};

// 🏗 La caisse CHANTIER (08/10/2026) : celle de l'espace d'une boutique.
// L'argent d'un chantier y entre, la boutique garde le stock et le CA.
export { libelleCaisse, caisseDeVente, boutiqueDuDocument, estNomCaisseChantier };
export const nomCaisseChantier = (formation) => (formation ? NOM_CAISSE_TERRAIN_FORMATION : NOM_CAISSE_TERRAIN);
export const caisseChantierDe = (db, nomBoutique) => nomCaisseChantier(!!(db.boutiques || []).find((b) => b.nom === nomBoutique)?.formation);

// ============ SOUHAITS DE L'ÉCRAN DE CONNEXION ============
// ⚠ Demande Timo (20/08/2026) : « du texte qui monte comme les bulles, pour
// souhaiter les joyeux anniversaires aux employés et les joyeuses fêtes de
// fin d'année ».
//
// ⚠ CHOIX DE CONCEPTION — on ne garde que le JOUR et le MOIS, jamais l'année.
// L'écran de connexion s'affiche AVANT que quiconque se connecte : y porter
// une date de naissance complète reviendrait à publier l'âge de chacun. Le
// jour et le mois suffisent pour souhaiter, et peuvent rester sur la fiche
// employé — une date complète, elle, aurait sa place dans la table protégée
// `paie`, que l'écran de connexion ne peut justement pas lire (voir
// lib/paie.js).
//
// Format retenu : "MM-JJ" (ex. "04-12" pour le 12 avril), c'est-à-dire la
// fin d'une date ISO — comparable directement, sans conversion.
export const anniversaireDuJour = (dateDuJour = today()) => String(dateDuJour).slice(5, 10);

// Les messages qui monteront, dans l'ordre d'affichage : les anniversaires du
// jour d'abord, puis les messages libres saisis par l'administrateur.
// Renvoie un tableau vide quand il n'y a rien à souhaiter — l'écran de
// connexion n'affiche alors aucune animation de texte.
export const souhaitsDuJour = (db, dateDuJour = today()) => {
  const b0 = (db?.boutiques || [])[0] || {};
  const libres = String(b0.accueil_messages || "")
    .split("\n").map((t) => t.trim()).filter(Boolean);
  let fetes = [];
  if (b0.accueil_anniversaires === true) {
    const jour = anniversaireDuJour(dateDuJour);
    fetes = (db?.users || [])
      // Les comptes CLIENTS sont exclus : on souhaite aux employés.
      .filter((u) => u.actif !== false && u.role !== "client" && u.anniv && u.anniv === jour)
      .map((u) => `🎂 Joyeux anniversaire ${u.nom_complet || u.nom} !`);
  }
  // Au-delà de six, les messages se chevauchent à l'écran et deviennent
  // illisibles : on garde les premiers, anniversaires en tête.
  return [...fetes, ...libres].slice(0, 6);
};

// ============ POUVOIRS (droits désactivables par l'administrateur) ============
// Chaque compte possède, selon son rôle, une liste de pouvoirs par défaut.
// L'administrateur peut en désactiver n'importe lequel : les identifiants
// désactivés sont stockés dans u.droits_off.
export const LIBELLE_ONGLET = {
  travaux: "🛠 Travaux à crédit", rendez_vous: "📅 Rendez-vous", appels_offres: "📑 AO (appels d'offres)",
  dashboard: "📊 Tableau de bord", ventes: "💰 Ventes", commande: "🛒 Nouvelle commande", commandes: "📥 Commandes reçues",
  dimensionnement: "☀️ Dimensionnement", depenses: "📤 Dépenses", dettes: "🧾 Dettes", clients: "👤 Clients",
  caisse: "🔒 Caisse", stocks: "📦 Stocks", fournisseurs: "🚚 Fournisseurs", commerciaux: "🎯 Commerciaux",
  equipe: "👑 Équipe", prospects: "🧲 Prospects", parc: "🏠 Clients installés", messages: "💬 Messages",
  salaires: "💵 Salaires (tous)", users: "👥 Utilisateurs", historique: "🕘 Historique", parametres: "⚙ Paramètres", rentabilite: "📈 Rentabilité",
  commission: "💵 Ma commission", taches: "✅ Mes tâches", salaire: "💵 Salaire", espace_client: "🏠 Mon espace", ravitaillement: "🚚 Ravitaillement",
  nouveau_client: "🙋 Créer un client", tous_devis: "📋 Tous les devis", chez_comptable: "🧾 Chez le comptable",
  primes_remises: "💰 Primes remises", primes_recues: "💰 Primes reçues",
  contrats: "📄 Contrats", mes_contrats: "📄 Mes contrats", outillage: "🧰 Outillage", transfert: "🔁 Transfert",
  // ⚠ « MES » données, pas « VOS » (Timo, 19/09/2026) : c'est le client qui
  // vient chercher ce qui le concerne. Le mot suit la place.
  mes_donnees: "🔒 Mes données",
  // ⚠ Un écran À PART de 💬 Messages (Timo, 20/09/2026, décision « b ») :
  // une conversation WhatsApp a un compte à rebours de 24 h, les internes
  // non. Ce qui se ferme tout seul ne se range pas avec ce qui attend.
  whatsapp: "📲 WhatsApp",
};

export const ONGLETS_ROLE = {
  admin: ["dashboard", "rentabilite", "ventes", "commandes", "dimensionnement", "tous_devis", "contrats", "depenses", "chez_comptable", "dettes", "clients", "caisse", "stocks", "fournisseurs", "commerciaux", "equipe", "prospects", "parc", "rendez_vous", "messages", "whatsapp", "salaires", "users", "historique", "parametres", "travaux", "outillage", "appels_offres"],
  commercial: ["commande", "dimensionnement", "tous_devis", "prospects", "parc", "taches", "rendez_vous", "messages", "whatsapp", "commission", "equipe", "nouveau_client", "contrats"],
  technicien: ["commande", "dimensionnement", "tous_devis", "prospects", "parc", "taches", "rendez_vous", "messages", "whatsapp", "commission", "equipe", "nouveau_client", "primes_recues", "contrats", "depenses", "outillage"],
  resp_commercial: ["equipe", "ventes", "prospects", "taches", "parc", "dimensionnement", "tous_devis", "contrats", "rendez_vous", "messages", "whatsapp", "commission", "salaire", "primes_recues", "nouveau_client"],
  // ⚠ CHEF TECHNICIEN (17/09/2026, Timo : « ouvre le rôle technicien BMI »).
  // Le chef des techniciens de BMI est un SALARIÉ : le seul rôle qui lui
  // convient est « technicien BMI ». Or ce rôle ne pouvait même pas être
  // nommé chef (le bouton n'existait que pour commercial et technicien), et
  // il n'avait ni 👑 Équipe ni ✅ Mes tâches : un chef qui ne peut ni suivre
  // ses hommes ni leur donner du travail. « equipe » ne s'affiche que s'il
  // EST chef (App.jsx, comme pour le commercial et le technicien) ; il est
  // listé ici pour que l'administrateur puisse le lui retirer dans 🔐 Pouvoirs.
  // « taches » y manquait alors qu'App.jsx le donnait déjà : un onglet qu'on
  // ne peut pas retirer est un pouvoir qui échappe à l'administrateur.
  technicien_bmi: ["dimensionnement", "tous_devis", "parc", "prospects", "taches", "equipe", "commission", "primes_recues", "rendez_vous", "messages", "whatsapp", "salaire", "nouveau_client", "contrats", "depenses", "outillage"],
  magasinier: ["stocks", "salaire", "primes_recues", "rendez_vous", "messages", "whatsapp", "nouveau_client", "travaux", "outillage"],
  // ✅ « taches » ajouté le 01/11/2026 : l'assistant(e) de direction donne des
  // tâches aux gérants — sans cet onglet, elles ne s'affichaient nulle part chez eux.
  gerant: ["ventes", "commandes", "dimensionnement", "tous_devis", "stocks", "transfert", "depenses", "dettes", "clients", "caisse", "fournisseurs", "equipe", "taches", "salaire", "primes_recues", "rendez_vous", "messages", "whatsapp", "nouveau_client", "contrats", "travaux", "primes_remises"],
  // ⚠ 01/10/2026 : alignée sur App.jsx — « 📤 Dépenses » retiré (le vendeur
  // ne l'a plus depuis le 15/09), « 🏠 Clients installés » ajouté (il l'a).
  // Pareil pour 🔁 Transfert du gérant et 💰 Ventes du resp. commercial :
  // un onglet absent d'ici ne se retire pas dans 🔐 Pouvoirs, et une
  // notification n'ouvre pas son écran.
  vendeur: ["ventes", "commandes", "dimensionnement", "tous_devis", "ravitaillement", "parc", "dettes", "clients", "caisse", "salaire", "primes_recues", "rendez_vous", "messages", "whatsapp", "nouveau_client", "primes_remises", "contrats", "travaux"],
  // ⚠ Le comptable N'A PLUS 📲 WhatsApp (20/09/2026, décision « 2a » de Timo) :
  // il garde 💬 Messages. Voir `aAccesWhatsapp` dans lib/whatsappConversations.js.
  comptable: ["dashboard", "rentabilite", "depenses", "chez_comptable", "dettes", "caisse", "stocks", "clients", "historique", "rendez_vous", "messages", "salaire", "primes_recues", "nouveau_client"],
  // ⚠ « ramener ça en onglet À CÔTÉ DE MESSAGE » (Timo, 19/09/2026) : le
  // droit d'accès n'est plus un panneau au bas de 🏠 Mon espace, c'est un
  // onglet à lui. Listé ici, donc retirable dans 🔐 Pouvoirs — un onglet
  // qu'on ne peut pas retirer est un pouvoir qui échappe à l'administrateur.
  client: ["espace_client", "messages", "mes_donnees", "mes_contrats"],
  // 🗂 L'ASSISTANT(E) DE DIRECTION (01/11/2026, lib/assistantDirection.js) :
  // elle / il REGARDE (lecture seule, garde dans save()) et AGIT sur les
  // tâches des gérants, ses rendez-vous, ses messages et WhatsApp. Pas la
  // paie des autres (« B a pour le moment »).
  assistant_direction: ["dashboard", "taches", "ventes", "commandes", "tous_devis", "dettes", "clients", "caisse", "stocks", "fournisseurs", "depenses", "parc", "rendez_vous", "messages", "whatsapp", "salaire", "primes_recues"],
};

// Pouvoirs d'action (au-delà des onglets)
export const ACTIONS_POUVOIR = [
  ["act_ecriture", "✏️ Créer / modifier / supprimer (sinon : lecture seule)", (r) => r !== "comptable" && r !== "client"],
  ["act_credit", "🏦 Demander un crédit BMI", (r) => SALARIES.includes(r)],
  ["act_reaffecter", "🔁 Réaffecter les prospects", (r) => ["admin", "resp_commercial", "commercial", "technicien", "technicien_bmi"].includes(r)],
  // 👑 Le gérant (05/11/2026, « c ») : il ouvre 👑 Mon équipe et PAIE les
  // commissions calculées par l'application — listé ici pour que
  // l'administrateur puisse le lui retirer dans 🔐 Pouvoirs.
  ["act_commission", "💰 Valider / payer les commissions", (r) => ["admin", "resp_commercial", "commercial", "technicien", "technicien_bmi", "gerant"].includes(r)],
  ["act_taches", "✅ Assigner des tâches", (r) => ROLES_TACHES.includes(r)],
  // ⚠ RETIRÉ EN 2.101.14 : « act_voir_tout » (voir les deux espaces).
  // Il ne commande plus rien — seul l'administrateur PRINCIPAL traverse le
  // mur formation / réel, et ce n'est pas un pouvoir qu'on accorde, c'est
  // ce qu'il EST. Les fiches qui portent encore « act_voir_tout » dans
  // droits_off ne s'en trouvent pas gênées : un pouvoir inconnu est ignoré.
];

export const pouvoirsDuRole = (role) => [
  ...(ONGLETS_ROLE[role] || []).map((id) => [id, LIBELLE_ONGLET[id] || id, "Onglet"]),
  ...ACTIONS_POUVOIR.filter(([, , cond]) => cond(role)).map(([id, lbl]) => [id, lbl, "Action"]),
];

// Lecture EN DIRECT des droits (le profil de connexion est figé au login)
export const droitsOffDe = (db, profile) => (((db.users || []).find((u) => u.id === profile.id) || profile).droits_off) || [];
export const aDroit = (db, profile, id) => !droitsOffDe(db, profile).includes(id);

// Le comptable est en LECTURE SEULE par nature (consultation + exports).
// Pour les autres rôles, l'admin peut retirer le pouvoir « act_ecriture ».
// L'administrateur PRINCIPAL n'est jamais en lecture seule : si le pouvoir
// d'écriture était retiré à tous les admins, plus personne ne pourrait le
// rétablir (rétablir un pouvoir est aussi une écriture) — verrou définitif.
export const peutEcrire = (db, profile) =>
  estAdminPrincipal(db, profile) ||
  (profile.role !== "comptable" && aDroit(db, profile, "act_ecriture"));
export const bloquerSiLecture = (db, profile) => {
  if (peutEcrire(db, profile)) return false;
  uAlert("🔒 Votre compte est en lecture seule : vous pouvez consulter et exporter, mais pas modifier les données.");
  return true;
};

// ============ VAGUE 3 — LES GESTES RÉSERVÉS À UN RÔLE, VÉRIFIÉS DANS LE GESTE ============
// Décisions Timo du 04/09/2026 (docs/inventaire-verrous-employes-2026-09.md).
// Règle : un geste réservé à un rôle le revérifie ICI, dans le geste, pas
// seulement à l'affichage — le serveur appliquera les mêmes règles (vague 3,
// étapes 2 et suivantes), et l'application ne doit jamais proposer un geste
// que le serveur refuserait.
export const ROLES_STOCK = ["magasinier", "gerant", "admin"];        // entrées, ajustements, transferts, inventaire, bons
export const ROLES_CAISSE = ["vendeur", "gerant", "admin"];          // clôturer la caisse (vendeur aussi — Timo, 09/09/2026)
// Timo (14/09/2026) : « ouvre le retour sous garantie au gérant » — l'échange
// d'un article défectueux (🔁 Retour dans Ventes) ; statuer sur le défectueux
// (renvoyé au fournisseur / rebut) reste admin. Serveur : securite-17.
export const ROLES_RETOUR_GARANTIE = ["gerant", "admin"];
export const ROLES_FOURNISSEURS = ["gerant", "admin"];               // régler, endetter, supprimer un fournisseur
// 29/10/2026, Timo : « Ramener la limite de 3 % d'un gérant dans paramètres..
// Ou on peut augmenter ou diminuer à tout moment. » LA limite reste 3 % par
// défaut (PLAFOND_REMISE_PCT_DEFAUT), mais se règle désormais sur les
// boutiques (champ `plafond_remise_pct`), comme la durée de stock visée —
// UN chiffre pour toute la maison, rien à coller dans Supabase côté lecture.
// ⚠ LE COUPLE : le serveur (securite-42) lit le MÊME champ sur `boutiques`
// pour appliquer la même limite — sans lui, l'écran laisserait passer une
// remise que la base refuserait encore à 3 %, et tout le lot resterait coincé.
export const PLAFOND_REMISE_PCT_DEFAUT = 3;                           // au-delà : admin seul (valeur d'office)
export const plafondRemise = (db) => {
  const b = (db?.boutiques || []).find((x) => Number(x?.plafond_remise_pct) > 0);
  return b ? Number(b.plafond_remise_pct) : PLAFOND_REMISE_PCT_DEFAUT;
};
const LIBELLE_ROLE_COURT = { admin: "l'administrateur", gerant: "le gérant", magasinier: "le magasinier",
  vendeur: "le vendeur", commercial: "le commercial", technicien: "le technicien", resp_commercial: "le responsable commercial", comptable: "le comptable", assistant_direction: "l'assistant(e) de direction" };
export const refuserSaufRoles = (profile, roles, geste) => {
  if (roles.includes(profile?.role)) return false;
  uAlert(`🔒 ${geste} : réservé à ${roles.map((r) => LIBELLE_ROLE_COURT[r] || r).join(", ")}.`);
  return true;
};
export const refuserSaufAdmin = (profile, geste) => refuserSaufRoles(profile, ["admin"], geste);
export const remiseExigeAdmin = (pct, plafond = PLAFOND_REMISE_PCT_DEFAUT) => Number(pct || 0) > plafond;

// ---- LES REMISES PAR ARTICLE (Timo, 10/09/2026) ----
// « Même sur la remise sur un article, au-delà de 3 % ça devrait refuser »
// et « si la remise est offerte même sur un article, plus possible d'offrir
// une remise générale ». Donc :
//   • une remise de ligne dépasse 3 % du prix de la ligne → administrateur seul ;
//   • une remise sur au moins un article ET une remise générale → refusé,
//     pour tout le monde (l'une ou l'autre, jamais les deux).
// UNE règle pure ; le serveur applique la même (securite-14).
export const MSG_REMISE_EXCLUSIVE = "Une remise est déjà accordée sur un article : plus de remise générale possible (retirez l'une ou l'autre).";
export const pctRemiseLigne = (l) => {
  const base = Number(l.qte || 0) * Number(l.pu || 0);
  return base > 0 ? (Number(l.remise_ligne || 0) * 100) / base : 0;
};
export const remiseLigneExigeAdmin = (l, plafond = PLAFOND_REMISE_PCT_DEFAUT) => Number(l.remise_ligne || 0) > 0 && pctRemiseLigne(l) > plafond + 1e-9;
export const aRemiseSurArticle = (lignes) => (lignes || []).some((l) => Number(l.remise_ligne || 0) > 0);
// "" si les remises du panier sont acceptables pour ce rôle, sinon le motif.
export const critiqueRemises = (lignes, remisePct, remiseF, role, plafond = PLAFOND_REMISE_PCT_DEFAUT) => {
  const lg = lignes || [];
  if (aRemiseSurArticle(lg) && (Number(remisePct || 0) > 0 || Number(remiseF || 0) > 0)) return MSG_REMISE_EXCLUSIVE;
  if (role !== "admin") {
    const trop = lg.find((l) => remiseLigneExigeAdmin(l, plafond));
    if (trop) return `🔒 Une remise supérieure à ${plafond} % sur un article est réservée à l'administrateur (« ${trop.article || "article"} » : ${Math.round(pctRemiseLigne(trop) * 10) / 10} %).`;
  }
  return "";
};

// ---- Vague 3, étape 3 : LES COMPTES (validée par Timo le 05/09/2026) ----
// Trois niveaux, que le serveur applique lui aussi (securite-5-comptes.sql) :
//   • admin seul : bloquer / réactiver, supprimer un compte, et les « champs
//     de gestion » de la fiche d'un employé (rattachement, taux, identité,
//     paie…) ;
//   • admin PRINCIPAL seul : mot de passe d'un autre compte, transfert du
//     rôle principal, bascule réel ↔ formation ;
//   • le pouvoir « tâches » : assigner, valider ou rouvrir la tâche d'un
//     autre — admin, responsable commercial, commercial, technicien, sauf
//     si ce pouvoir leur a été retiré.
// Chacun garde SA propre fiche pour le quotidien : signature, disponibilité,
// ses tâches, sa demande de crédit, la confirmation de son virement.
// 🗂 + l'assistant(e) de direction (01/11/2026, « A a » : des tâches aux
// gérants). ⚠ LE COUPLE : `a_pouvoir_taches()` (securite-48) nomme les MÊMES.
export const ROLES_TACHES = ["admin", "resp_commercial", "commercial", "technicien", "technicien_bmi", "assistant_direction"];
export const refuserSaufAdminPrincipal = (db, profile, geste) => {
  if (estAdminPrincipal(db, profile)) return false;
  uAlert(`🔒 ${geste} : réservé à l'administrateur PRINCIPAL.`);
  return true;
};
// ---- Vague 3, étape 4 : DEVIS ET CHANTIERS (validée par Timo le 05/09/2026) ----
// « Admin ou son commercial » (décision « laisser comme tel ») : le
// propriétaire d'une fiche est le commercial dont le nom y est inscrit.
export const ROLES_PROGRAMMATION = ["admin", "resp_commercial"];
export const estProprietaireOuAdmin = (profile, nomProprietaire) =>
  profile?.role === "admin" || (!!nomProprietaire && nomProprietaire === profile?.nom);
export const refuserSaufProprietaire = (profile, nomProprietaire, geste) => {
  if (estProprietaireOuAdmin(profile, nomProprietaire)) return false;
  uAlert(`🔒 ${geste} : réservé à l'administrateur ou au commercial rattaché${nomProprietaire ? ` (${nomProprietaire})` : ""}.`);
  return true;
};
// Réaffecter un prospect : admin, responsable commercial ou chef d'équipe,
// avec le pouvoir « Réaffecter les prospects » encore en place.
export const peutReaffecter = (db, profile) =>
  (profile?.role === "admin" || profile?.role === "resp_commercial" || !!profile?.chef_equipe) && aDroit(db, profile, "act_reaffecter");
export const refuserSaufReaffectation = (db, profile, geste) => {
  if (peutReaffecter(db, profile)) return false;
  uAlert(`🔒 ${geste} : réservé à l'administrateur, au responsable commercial ou à un chef d'équipe ayant le pouvoir « Réaffecter les prospects ».`);
  return true;
};
export const refuserSaufTaches = (db, profile, geste) => {
  if (ROLES_TACHES.includes(profile?.role) && aDroit(db, profile, "act_taches")) return false;
  uAlert(`🔒 ${geste} : réservé aux comptes qui ont le pouvoir « Assigner des tâches » (administrateur, responsable commercial, commercial, technicien, technicien BMI, assistant(e) de direction).`);
  return true;
};

// ============ VERROU DE CLOISONNEMENT FORMATION / RÉEL ============
// ⚠ Le filtrage des sélecteurs (boutiquesVisibles) empêche de CHOISIR une
// boutique de l'autre espace ; il n'empêche pas d'y ÉCRIRE. Chaque écran
// oublié, chaque repli par défaut, chaque circuit indirect (demande de
// transfert, bon de ravitaillement, paiement de prime) était une brèche —
// et le restera à chaque nouvel écran ajouté.
//
// Ce verrou est posé UNE fois, à la source : App.jsx fait déjà passer
// TOUTES les écritures de l'application par save(), où vit déjà le verrou
// « lecture seule ». On y refuse désormais toute écriture portant sur une
// boutique qui n'est pas celle de l'espace du compte connecté. C'est le
// seul point de contrôle qui protège aussi ce qu'on n'a pas pensé à
// filtrer — y compris demain.
//
// Tables portant un champ `boutique` : ce sont elles qui décident.
export const TABLES_PAR_BOUTIQUE = ["ventes", "depenses", "dettes", "produits", "ajustements", "clotures", "commandes", "proformas"];

// ⚠ Tables qui n'appartiennent à AUCUNE boutique et que le cloisonnement par
// boutique ne pouvait donc pas rattraper : elles portent leur propre marque
// `formation` (voir marqueEspace), comme les prospects.
//
// TROU RÉEL TROUVÉ LE 19/08/2026, à la question de Timo « est-ce sûr que les
// deux espaces ne se mélangent jamais ? » : un compte de FORMATION pouvait
// enregistrer une commande à crédit chez un VRAI fournisseur — donc gonfler
// sa vraie ardoise — ou supprimer purement et simplement un fournisseur ou un
// commercial réel. Ni l'application ni le serveur ne s'y opposaient.
export const TABLES_PAR_MARQUE = ["fournisseurs", "commerciaux"];

// Deux enregistrements sont-ils identiques ? Comparaison par référence
// d'abord (l'app met à jour par recopie immuable : une ligne inchangée
// garde son objet), repli sur le contenu pour rester juste si un écran
// recopie tout de même ses lignes. Même principe que sauvegarderDiff.
const memeEnregistrement = memeContenu;

// Renvoie null si l'écriture est légitime, sinon la première infraction
// trouvée : { table, boutique, espaceBoutique }.
export function verifierEcritureEspace(prev, next, profile) {
  if (!profile) return null;
  if (voitLesDeuxEspaces(next, profile)) return null;   // l'administrateur principal, et lui seul
  const monEspace = estCompteFormation(next, profile);

  // Une boutique du BON espace, ou une valeur vide/inconnue qu'on laisse
  // passer (rien à cloisonner) — sauf « Chez le comptable » et TERRAIN,
  // deux caisses bien réelles qui n'ont pas d'équivalent d'entraînement.
  const boutiqueRefusee = (nom) => {
    if (!nom) return false;
    const b = (next.boutiques || []).find((x) => x.nom === nom);
    if (!b) return nom === NOM_CAISSE_COMPTABLE ? monEspace : false;
    // Les caisses de terrain suivent la règle commune : la réelle (TERRAIN)
    // n'a pas de drapeau formation, celle d'entraînement l'a — plus besoin
    // du cas particulier « terrain = toujours réel » d'avant le lot 2.
    return !!b.formation !== monEspace;
  };

  for (const t of TABLES_PAR_BOUTIQUE) {
    // L'app met à jour par recopie immuable : une table non touchée par ce
    // save garde EXACTEMENT le même tableau. La plupart des écritures ne
    // concernent qu'une ou deux tables — ce test évite de reparcourir les
    // milliers de lignes des autres à chaque fois.
    if (prev && prev[t] === next[t]) continue;
    const avant = new Map((prev?.[t] || []).map((r) => [r.id, r]));
    for (const r of next[t] || []) {
      const a = avant.get(r.id);
      // ⚠ Retirer la ligne de `avant` AVANT toute autre décision : ce qui
      // reste dans la carte à la fin, ce sont les suppressions. Sortir de la
      // boucle sans l'avoir retirée ferait passer une ligne simplement
      // INCHANGÉE pour une suppression — et refuserait alors la quasi-
      // totalité des enregistrements d'un compte de formation.
      avant.delete(r.id);
      if (a && memeEnregistrement(a, r)) continue;       // ligne inchangée
      if (boutiqueRefusee(r.boutique)) return { table: t, boutique: r.boutique };
      // ⚠ FAILLE 2.100.36 : on ne regardait QUE la boutique d'arrivée. Un
      // compte de formation pouvait donc prendre une ligne RÉELLE (une dette
      // client, une vente…) et la faire basculer dans son espace en
      // réécrivant simplement sa boutique — l'écriture passait, puisque la
      // destination était bien la sienne. La ligne disparaissait alors des
      // comptes réels sans être effacée nulle part.
      // Le chemin n'était pas théorique : l'encaissement d'une « pose seule »
      // (Clients installés) réécrit justement la boutique de la dette à
      // chaque versement.
      // On vérifie donc aussi d'OÙ la ligne vient, pas seulement où elle va.
      if (a && boutiqueRefusee(a.boutique)) return { table: t, boutique: a.boutique, deplacement: true };
    }
    // Suppressions : effacer une ligne de l'autre espace est tout aussi grave.
    for (const a of avant.values()) {
      if (boutiqueRefusee(a.boutique)) return { table: t, boutique: a.boutique, suppression: true };
    }
  }

  // Les tables marquées : mêmes trois cas que ci-dessus (écriture, bascule
  // d'un espace à l'autre, suppression), mais l'appartenance se lit sur la
  // marque de la ligne au lieu de sa boutique.
  for (const t of TABLES_PAR_MARQUE) {
    if (prev && prev[t] === next[t]) continue;
    const avant = new Map((prev?.[t] || []).map((r) => [r.id, r]));
    for (const r of next[t] || []) {
      const a = avant.get(r.id);
      avant.delete(r.id);
      if (a && memeEnregistrement(a, r)) continue;
      if (!!r.formation !== monEspace) return { table: t, marque: true };
      if (a && !!a.formation !== monEspace) return { table: t, marque: true, deplacement: true };
    }
    for (const a of avant.values()) {
      if (!!a.formation !== monEspace) return { table: t, marque: true, suppression: true };
    }
  }

  // Les chantiers ne portent pas de boutique : elle se retrouve par la
  // vente (ou la dette) liée — même chemin que partout ailleurs.
  if (prev && prev.clients_installes === next.clients_installes) return null;
  const chantiersAvant = new Map((prev?.clients_installes || []).map((c) => [c.id, c]));
  for (const c of next.clients_installes || []) {
    const a = chantiersAvant.get(c.id);
    if (a && memeEnregistrement(a, c)) continue;
    if (boutiqueRefusee(boutiqueDuChantier(next, c))) return { table: "clients_installes", boutique: boutiqueDuChantier(next, c) };
    // Même précaution qu'au-dessus : un chantier change d'espace dès qu'on le
    // rattache à une autre vente (ou à une autre dette).
    if (a && boutiqueRefusee(boutiqueDuChantier(prev, a))) {
      return { table: "clients_installes", boutique: boutiqueDuChantier(prev, a), deplacement: true };
    }
  }

  return null;
}

// Le message montré à l'utilisateur quand le verrou se déclenche. Il nomme
// la boutique en cause : sans elle, l'utilisateur ne peut pas comprendre ce
// qu'on lui refuse.
export const messageEcritureRefusee = (infraction, monEspace) => {
  const LIB = {
    ventes: "une vente", depenses: "une dépense", dettes: "une dette ou une réservation",
    produits: "un article de stock", ajustements: "un mouvement de stock",
    clotures: "une clôture du jour", commandes: "une commande",
    proformas: "une proforma", clients_installes: "un chantier",
    fournisseurs: "un fournisseur", commerciaux: "un commercial",
  };
  const geste = infraction.suppression ? "supprimerait"
    : infraction.deplacement ? "ferait basculer dans votre espace" : "écrirait";
  // Les tables marquées n'ont pas de boutique à nommer : le message doit
  // désigner l'enregistrement lui-même, sinon il finissait par « la boutique
  // « ? » », ce qui n'explique rien.
  if (infraction.marque) {
    return `🚫 Opération refusée — cloisonnement formation / réel.\n\n` +
      `Votre compte travaille dans l'espace ${monEspace ? "FORMATION" : "RÉEL"}, mais cette action ${geste} ${LIB[infraction.table] || "un enregistrement"} de l'espace ${monEspace ? "RÉEL" : "FORMATION"}.\n\n` +
      `Rien n'a été enregistré. ${infraction.suppression
        ? "Un enregistrement de l'autre espace ne peut pas être supprimé depuis le vôtre."
        : "Créez le vôtre depuis votre espace : les deux listes sont volontairement séparées."}`;
  }
  return `🚫 Opération refusée — cloisonnement formation / réel.\n\n` +
    `Votre compte travaille dans l'espace ${monEspace ? "FORMATION" : "RÉEL"}, mais cette action ${geste} ${LIB[infraction.table] || "un enregistrement"} ${infraction.deplacement ? "qui appartient à" : "sur"} la boutique « ${infraction.boutique || "?"} », qui appartient à l'espace ${monEspace ? "RÉEL" : "FORMATION"}.\n\n` +
    `Rien n'a été enregistré. ${infraction.deplacement
      ? "Un enregistrement d'un espace ne peut pas être déplacé dans l'autre : il disparaîtrait des comptes auxquels il appartient."
      : "Choisissez une boutique de votre espace, ou demandez à l'administrateur principal de vérifier le rattachement de votre compte."}`;
};

// ============ TÂCHES ASSIGNÉES ============
export const tachesDe = (u) => u.taches || [];
// Une tâche est « ouverte » tant qu'elle n'est ni déclarée terminée ni validée.
export const tachesOuvertes = (u) => tachesDe(u).filter((t) => t.statut !== "terminee" && t.statut !== "validee");
// Réponses du magasin (demande servie ou refusée) que la boutique n'a pas encore vues
export function compterReponsesRavitaillement(db, profile) {
  if (!profile.boutique) return 0;
  const b = (db.boutiques || []).find((x) => x.nom === profile.boutique);
  if (!b) return 0;
  return demandesDe(b).filter((d) => d.statut !== "en_attente" && !d.vu_boutique).length;
}

// Compte les demandes de TRANSFERT (boutique → boutique) en attente adressées
// à MA boutique — sert de badge de notification sur le nouvel onglet dédié.
export function compterDemandesTransfertRecues(db, profile) {
  if (!profile.boutique) return 0;
  const b = (db.boutiques || []).find((x) => x.nom === profile.boutique);
  if (!b) return 0;
  return demandesDe(b).filter((d) => d.type === "transfert" && d.statut === "en_attente").length;
}

// ⚠ L'administrateur n'est rattaché à AUCUNE boutique précise (il supervise
// tout) — compterDemandesTransfertRecues() lui renverrait toujours 0. Ce
// compteur additionne les demandes en attente de TOUTES les boutiques, pour
// un badge global sur son onglet Stocks (sinon rien ne l'avertit jamais).
export function compterDemandesTransfertToutes(db, profile) {
  return boutiquesVisibles(db, profile, db.boutiques || [])
    .reduce((s, b) => s + demandesDe(b).filter((d) => d.type === "transfert" && d.statut === "en_attente").length, 0);
}

export function compterTaches(db, profile) {
  const moi = (db.users || []).find((u) => u.id === profile.id);
  return moi ? tachesOuvertes(moi).length : 0;
}

// Notifications de l'onglet 💵 Salaire d'un employé :
// virements à confirmer + décisions de crédit pas encore vues.
export function compterNotifsSalaire(db, profile) {
  if (!SALARIES.includes(profile.role)) return 0;
  const moi = (db.users || []).find((u) => u.id === profile.id);
  if (!moi) return 0;
  const virements = (moi.virements || []).filter((v) => v.statut !== "accepte").length;
  const decisions = creditsDe(moi).filter((c) => (c.statut === "approuve" || c.statut === "refuse") && !c.vu_employe).length;
  return virements + decisions;
}

// Notifications de l'onglet 👥 Utilisateurs (admin) : demandes de crédit à traiter.
export const compterDemandesCredit = (db) => (db.users || []).reduce((s, u) => s + creditsEnAttente(u).length, 0);

// ============ LE PREMIER MOIS DE PAIE SUIVI (04/10/2026) ============
// Timo, capture du bulletin d'avril 2026 d'ANGELE (« Reste à percevoir
// 60 000 F, aucun versement ») : « est-ce bonne chose que les mois qui
// précèdent son début de paiement dans l'application s'affichent, puisque
// sur le bulletin un mois antérieur vient toujours comme impayé ? » — non :
// ce mois-là a été payé HORS de l'application, l'écrire « à percevoir »
// fait croire que BMI le doit. Décision « première voie » :
//  - la case « Premier mois de paie suivi » (`paie_debut`, fiche de paie,
//    👥 Utilisateurs → ⋯ Gérer → Paie, administrateur) ;
//  - vide : le premier mois où un virement, une prime ou une avance a été
//    enregistré ; rien du tout : le mois en cours seul.
// ⚠ On ne CACHE JAMAIS un argent enregistré : un mouvement antérieur à la
// case l'emporte (le plus ancien des deux). Jamais après le mois en cours.
// Rien n'est effacé : une façon d'afficher.
// (Le contrôle du format AAAA-MM n'est écrit qu'UNE fois, dans ui.jsx —
// calculs.js ne l'importe pas : on vérifie ici sans le recopier.)
const MOIS_VALIDE = { test: (m) => { const [a, mm, reste] = String(m ?? "").split("-"); return reste === undefined && /^[0-9]+$/.test(`${a}${mm}`) && String(a).length === 4 && String(mm).length === 2 && Number(mm) >= 1 && Number(mm) <= 12; } };
export const premierMoisPaie = (u, aujourdhui = today()) => {
  const courant = String(aujourdhui).slice(0, 7);
  const mouvements = [...(u?.virements || []), ...(u?.primes || []), ...(u?.avances || [])]
    .map((x) => String(x?.mois || "")).filter((m) => MOIS_VALIDE.test(m));
  const regle = MOIS_VALIDE.test(String(u?.paie_debut || "")) ? u.paie_debut : null;
  const candidats = regle ? [...mouvements, regle] : mouvements;
  if (candidats.length === 0) return courant;
  const premier = candidats.sort()[0];
  return premier > courant ? courant : premier;
};
export const moisSuiviPour = (u, mois, aujourdhui = today()) => String(mois) >= premierMoisPaie(u, aujourdhui);
// Les `n` derniers mois (le plus récent d'abord), jamais avant `premier`.
export const moisRecents = (premier, aujourdhui = today(), n = 12) => {
  const [a, m] = String(aujourdhui).slice(0, 7).split("-").map(Number);
  const out = [];
  for (let i = 0; i < n; i++) {
    const d = new Date(Date.UTC(a, m - 1 - i, 1));
    const cle = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
    if (premier && cle < premier) break;
    out.push(cle);
  }
  return out;
};
export const moisPaieProposes = (u, aujourdhui = today(), n = 12) => moisRecents(premierMoisPaie(u, aujourdhui), aujourdhui, n);
// 📅 LE MOIS PROPOSÉ QUAND ON PAIE UN SALAIRE (Timo, 22/10/2026, « oui, lance
// le mois précédent du 1er au 15 ») : les salaires de septembre payés début
// octobre avaient été rangés sur octobre (le mois en cours était proposé).
// Du 1er au 15 → le mois PRÉCÉDENT ; à partir du 16 → le mois en cours. Ce
// n'est qu'une proposition : on la change toujours à la main.
export const JOUR_LIMITE_MOIS_PRECEDENT = 15;
export const moisDePaiePropose = (aujourdhui = today()) => {
  const j = String(aujourdhui);
  if (Number(j.slice(8, 10)) > JOUR_LIMITE_MOIS_PRECEDENT) return j.slice(0, 7);
  const [a, m] = j.slice(0, 7).split("-").map(Number);
  const d = new Date(Date.UTC(a, m - 2, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};
export const critiqueDebutPaie = (valeur, aujourdhui = today()) => {
  const v = String(valeur || "").trim();
  if (v === "") return "";
  if (!MOIS_VALIDE.test(v)) return "Mois illisible : choisissez un mois dans le calendrier.";
  if (v > String(aujourdhui).slice(0, 7)) return "Le premier mois suivi ne peut pas être un mois à venir.";
  return "";
};

export function paieMois(u, mois) {
  const base = Number(u.salaire_base || 0);
  const primes = (u.primes || []).filter((p) => p.mois === mois).reduce((s, p) => s + Number(p.montant || 0), 0);
  const avances = (u.avances || []).filter((a) => a.mois === mois).reduce((s, a) => s + Number(a.montant || 0), 0);
  const retenueCredit = retenueCreditMois(u, mois);
  // ⚠ Demande Timo : la part SALARIALE de la CNSS (4% pension vieillesse +
  // 5% assurance maladie universelle = 9%) est retenue automatiquement sur
  // le net, mais SEULEMENT pour un employé coché « assujetti CNSS » (voir
  // PanneauCNSS, Salaires.jsx). Taux officiels : decret n°2012-038 (CNSS,
  // pensions) + CGAMU (AMU) — voir TAUX_CNSS_SALARIE dans lib/cnss.js.
  // Un remboursement de frais avancés (lib/validationDepenses.js) passe par
  // la paie comme une prime, mais ce n'est pas une rémunération : hors CNSS.
  const primesHorsCnss = (u.primes || []).filter((p) => p.mois === mois && p.hors_cnss).reduce((s, p) => s + Number(p.montant || 0), 0);
  const remunerationCNSS = base + primes - primesHorsCnss;
  const retenueCNSS = u.cnss_assujetti ? Math.round(remunerationCNSS * TAUX_CNSS_SALARIE) : 0;
  const vs = virementsMois(u, mois);
  const verse = vs.reduce((s, v) => s + Number(v.montant || 0), 0);
  const accepte = vs.filter((v) => v.statut === "accepte").reduce((s, v) => s + Number(v.montant || 0), 0);
  const enAttente = vs.filter((v) => v.statut !== "accepte").reduce((s, v) => s + Number(v.montant || 0), 0);
  const net = base + primes - avances - retenueCredit - retenueCNSS;
  return { base, primes, primesHorsCnss, remunerationCNSS, avances, retenueCredit, retenueCNSS, net, verse, accepte, enAttente, reste: net - verse, virements: vs };
}

// 🗑 RETIRER UNE PRIME OU UNE AVANCE SAISIE PAR ERREUR (Timo, 22/10/2026,
// « Possible de retirer une prime sur salaire ajoutée par erreur » → « lance,
// oui pour l'avance »). Administrateur seul (comme l'ajout), motif obligatoire,
// ligne de journal. Les mouvements d'avant n'ont pas d'identifiant : on retire
// CELUI-LÀ, une seule fois (même mois, montant, date, motif, auteur).
const memeMouvement = (a, b) => {
  if (!a || !b) return false;
  if (a.id || b.id) return a.id === b.id;
  return a.mois === b.mois && Number(a.montant) === Number(b.montant) && a.date === b.date
    && (a.motif || "") === (b.motif || "") && (a.par || "") === (b.par || "");
};
const sansUnMouvement = (liste, m) => {
  let fait = false;
  return (liste || []).filter((x) => { if (!fait && memeMouvement(x, m)) { fait = true; return false; } return true; });
};

// Une PRIME : jamais un remboursement d'avance de frais (il est lié à sa
// dépense, 💼 Avances de frais), et jamais quand le salaire déjà versé du mois
// dépasserait ce qui resterait dû — l'argent est parti, le retrait ferait
// croire à un trop-payé.
export function critiqueRetraitPrime(u, prime) {
  if (!u || !prime || !(u.primes || []).some((x) => memeMouvement(x, prime))) return "Cette prime n'est plus sur la fiche (déjà retirée ?).";
  if (prime.hors_cnss || prime.auto === "avance_frais") return "🔒 C'est le remboursement d'une avance de frais, pas une prime : il ne se retire pas ici (il est lié à la dépense que l'employé avait avancée).";
  const apres = paieMois({ ...u, primes: sansUnMouvement(u.primes, prime) }, prime.mois);
  if (apres.verse > 0 && apres.verse > apres.net) {
    return `🔒 Le salaire de ${libelleMoisFR(prime.mois)} est déjà versé avec cette prime : ${fmt(apres.verse)} payés, il ne resterait dû que ${fmt(Math.max(0, apres.net))}.\n\n`
      + "Si le paiement n'a pas encore été confirmé par l'employé, annulez-le d'abord (👥 Utilisateurs → ⋯ Gérer → « Annuler le paiement »), puis retirez la prime.";
  }
  return "";
}
export function retirerPrime(db, u, prime, motif, profile) {
  const users = (db.users || []).map((x) => (x.id === u.id ? { ...x, primes: sansUnMouvement(x.primes, prime) } : x));
  return {
    users,
    journal: `Prime RETIRÉE à ${u.nom} : ${fmt(prime.montant)} (${libelleMoisFR(prime.mois)})${prime.motif ? ` — motif d'origine : ${prime.motif}` : ""} — motif du retrait : ${String(motif).trim()} — par ${profile?.nom || ""}`,
  };
}

// La sortie de caisse d'une AVANCE : son identifiant si elle le porte (depuis
// le 22/10/2026), sinon la dépense « Salaires » automatique de CET employé, du
// même jour et du même montant (la règle d'annulerLiensDepense).
export function depenseDeLAvance(depenses, u, avance) {
  const liste = depenses || [];
  if (avance?.depense_id) return liste.find((d) => d.id === avance.depense_id) || null;
  // (Une dépense déjà rattachée à une autre avance n'est jamais prise.)
  const prises = new Set((u?.avances || []).map((a) => a.depense_id).filter(Boolean));
  return liste.find((d) => d.auto === "avance" && d.user_id === u?.id && !prises.has(d.id) && d.date === avance?.date
    && Number(d.montant || 0) === Number(avance?.montant || 0)) || null;
}
export function critiqueRetraitAvance(u, avance) {
  if (!u || !avance || !(u.avances || []).some((x) => memeMouvement(x, avance))) return "Cette avance n'est plus sur la fiche (déjà retirée ?).";
  return "";
}
// L'avance quitte la fiche ET sa sortie de caisse disparaît : l'argent revient
// dans la caisse qui l'avait payée (jamais sorti, ou rendu par l'employé).
export function retirerAvance(db, u, avance, motif, profile) {
  const dep = depenseDeLAvance(db.depenses, u, avance);
  const users = (db.users || []).map((x) => (x.id === u.id ? { ...x, avances: sansUnMouvement(x.avances, avance) } : x));
  const depenses = dep ? (db.depenses || []).filter((d) => d.id !== dep.id) : (db.depenses || []);
  return {
    users, depenses, depense: dep,
    journal: `Avance sur salaire RETIRÉE à ${u.nom} : ${fmt(avance.montant)} (${libelleMoisFR(avance.mois)})${dep ? ` — sortie de caisse retirée (${libelleCaisse(dep.boutique)})` : " — aucune sortie de caisse retrouvée"} — motif du retrait : ${String(motif).trim()} — par ${profile?.nom || ""}`,
  };
}

// 🧾 Les cumuls de l'année d'un bulletin (05/10/2026, « NIVEAU 2 ») : du
// premier mois de l'année — ou du premier mois SUIVI s'il est plus tard
// (`premierMoisPaie` : un mois d'avant l'application n'est pas compté) — au
// mois du bulletin compris. Le brut est la RÉMUNÉRATION (sans les
// remboursements de frais avancés, qui ne sont pas un salaire).
export function cumulsPaieAnnee(u, mois, aujourdhui = today()) {
  const m = String(mois).slice(0, 7);
  const premier = premierMoisPaie(u, aujourdhui);
  let debut = `${m.slice(0, 4)}-01`;
  if (premier > debut) debut = premier;
  if (debut > m) debut = m;
  const [a, mm] = debut.split("-").map(Number);
  const out = { du: debut, au: m, nbMois: 0, moisPayes: 0, brut: 0, retenueCNSS: 0, retenues: 0, net: 0, verse: 0 };
  for (let i = mm; i <= Number(m.slice(5, 7)); i++) {
    const cle = `${a}-${String(i).padStart(2, "0")}`;
    const p = paieMois(u, cle);
    out.nbMois += 1;
    out.brut += p.remunerationCNSS;
    out.retenueCNSS += p.retenueCNSS;
    out.retenues += p.avances + p.retenueCredit + p.retenueCNSS;
    out.net += p.net;
    out.verse += p.verse;
    if (p.verse > 0) out.moisPayes += 1;
  }
  return out;
}

export const libelleMoisFR = (m) => {
  const noms = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const i = Number(String(m).slice(5, 7)) - 1;
  return noms[i] ? `${noms[i]} ${String(m).slice(0, 4)}` : String(m);
};

export function periodes() {
  const now = maintenant();
  const iso = (d) => d.toISOString().slice(0, 10);
  const t = iso(now);
  const lundi = new Date(now); lundi.setUTCDate(now.getUTCDate() - ((now.getUTCDay() + 6) % 7));
  return [
    ["Aujourd'hui", t, t],
    ["Cette semaine", iso(lundi), t],
    ["Ce mois", `${t.slice(0, 7)}-01`, t],
    ["Cette année", `${t.slice(0, 4)}-01-01`, t],
    ["Depuis le début", "0000-01-01", "9999-12-31"]
  ];
}

// ---------------------------------------------------------------
// ✏️ UNE PÉRIODE À SOI
// ---------------------------------------------------------------
// Timo, 19/09/2026, devant le filtre de 💰 Ventes : « pour filtrer les ventes
// ou proforma, il n'y a pas personnaliser… ajouter ». Les cinq périodes
// toutes faites ne répondent pas à « du 3 au 12 » — qui est pourtant la
// question qu'on se pose devant un client, ou quand on cherche une vente
// dont on ne se rappelle que la semaine.
export const PERIODE_PERSO = "perso";

// Les deux bornes à donner à `inP`. ⚠ Une borne laissée VIDE reste OUVERTE :
// on ne force personne à saisir deux dates quand il n'en cherche qu'une
// (« depuis le 3 », « jusqu'au 12 »).
// ⚠ Et deux dates à l'envers ne refusent rien : on les remet dans l'ordre.
// Un filtre n'est pas un geste d'argent ; « du 18 au 12 » veut visiblement
// dire « entre le 12 et le 18 », et un refus ici n'apprendrait rien.
export function bornesPersonnalisees(du, au) {
  const a = String(du || "").slice(0, 10);
  const b = String(au || "").slice(0, 10);
  if (a && b) return a <= b ? [a, b] : [b, a];
  return [a || "0000-01-01", b || "9999-12-31"];
}

// ⚠ Ce que l'écran ÉCRIT à côté des deux cases. Il le faut : sans lui, deux
// dates remises dans l'ordre le seraient en SILENCE, et on ne saurait pas
// quelle période est réellement appliquée.
export function libellePeriodePersonnalisee(du, au) {
  const [a, b] = bornesPersonnalisees(du, au);
  if (!String(du || "") && !String(au || "")) return "Toute période";
  if (a === "0000-01-01") return `Jusqu'au ${dFR(b)}`;
  if (b === "9999-12-31") return `Depuis le ${dFR(a)}`;
  return `Du ${dFR(a)} au ${dFR(b)}`;
}

// ---------------------------------------------------------------
// 💰 LA RECETTE DE CE QUI EST AFFICHÉ
// ---------------------------------------------------------------
// Timo, 19/09/2026, juste après la période à soi : « à côté des dates,
// ajouter recette : total des ventes sur la période choisie ».
//
// ⚠ ELLE SE CALCULE SUR LA LISTE AFFICHÉE, jamais sur autre chose. Un total
// qui ne serait pas la somme de ce qu'on a sous les yeux serait invérifiable,
// et donc incroyable : il suffirait d'une ligne pour qu'on cesse de s'y fier.
// Elle suit donc TOUS les filtres — période, moyen de paiement, recherche —
// et c'est ce qui la rend utile (« recette espèces du 3 au 12 »).
//
// ⚠ ET ELLE SE LIT EN DEUX TEMPS QUAND IL Y A EU UNE REPRISE. `totalVente`
// est ce que le client a payé — la colonne TOTAL de la liste, celle qu'on
// additionne des yeux. Mais un article repris a été REMBOURSÉ : l'argent
// n'est plus dans la caisse. On donne donc les deux, jamais un seul :
// le brut (qui correspond à la colonne) ET le net. Afficher le net tout seul
// ferait mentir l'addition ; afficher le brut tout seul ferait mentir la
// caisse.
//
// ⚠ 🔄 UN ÉCHANGE N'EST PAS UNE VENTE DU JOUR (Timo, 14/10/2026 : « si le
// client ajoute l'argent, c'est en ce moment ça rentre dans les ventes du
// jour… sinon on ne peut pas restituer l'argent au client et on va nous dire
// qu'on a vendu ») : la vente née d'un échange ne compte que ce que le client
// a payé EN PLUS (son total moins l'avoir, `avoir_echange`) — l'avoir est dit
// à part (`avoirs`) pour que l'addition des lignes reste vérifiable. L'argent
// RENDU au client (`echange_de.rendu`) sort du net le jour de l'échange, et la
// ligne `echange` de l'ancienne vente n'est plus soustraite (sinon l'article
// rendu le serait deux fois). Ce que dit la caisse ne change pas.
export const totalVenteDuJour = (v) => Math.max(0, totalVente(v) - Number(v?.avoir_echange || 0));
export function recetteDesVentes(ventes) {
  const l = Array.isArray(ventes) ? ventes : [];
  const avoirs = l.reduce((s, v) => s + Math.min(totalVente(v), Number(v?.avoir_echange || 0)), 0);
  const brut = l.reduce((s, v) => s + totalVenteDuJour(v), 0);
  const repris = l.reduce((s, v) => s + (Array.isArray(v?.reprises) ? v.reprises : [])
    .filter((r) => !r?.echange).reduce((t, r) => t + Number(r.montant || 0), 0), 0);
  const rendus = l.reduce((s, v) => s + Number(v?.echange_de?.rendu || 0), 0);
  return { nb: l.length, brut, avoirs, repris, rendus, net: Math.max(0, brut - repris - rendus) };
}

// ⚠ UNE PROFORMA N'EST PAS UNE RECETTE — c'est une offre de prix, que
// personne n'a encaissée. L'écran le dit déjà en haut de la liste
// (« non comptabilisées dans le chiffre d'affaires ») ; le total porte donc
// un AUTRE mot, et cette fonction séparée est là pour qu'on ne puisse pas
// les confondre en réutilisant l'autre par distraction.
export function totalDesProformas(liste) {
  const l = Array.isArray(liste) ? liste : [];
  return { nb: l.length, total: l.reduce((s, pf) => s + Number(pf.total || 0), 0) };
}

// ============ REÇU CLIENT ============
// ============ NOTE DU DIMENSIONNEMENT (texte modifiable) ============
// Le texte affiché sous le tableau des équipements proposés. Modifiable par
// l'administrateur (⚙ Paramètres). Rangé dans la fiche boutique — comme le
// message du reçu — donc AUCUNE migration de base.
export const NOTE_DIM_DEFAUT = "Calcul indicatif basé sur des marges de sécurité usuelles (pertes système 20 %, convertisseur dimensionné à 2 fois la puissance totale des appareils). Les équipements « hors stock » saisis manuellement ne modifient aucun stock lors de la vente — pensez à les commander séparément si besoin. Un article contenant le mot « hybride » est considéré comme intégrant déjà le chargeur MPPT.";
export const noteDimensionnement = (db) => {
  const b = (db.boutiques || []).find((x) => typeof x.note_dim === "string");
  return b ? b.note_dim : NOTE_DIM_DEFAUT;
};

// ---- PRIX DU RAIL DE FIXATION, AU MÈTRE ----
// ⚠ Ce prix était écrit EN DUR dans le code du Dimensionnement (5 500 F) :
// le jour où il changeait, Timo ne pouvait pas le modifier lui-même. C'est un
// prix d'achat au mètre — ça bouge. Il se règle maintenant dans ⚙ Paramètres,
// rangé comme les autres réglages généraux (sur les boutiques, pour ne créer
// aucune nouvelle table Supabase).
// Le repli sur 5 500 F garantit qu'une base qui n'a jamais eu ce réglage
// continue de calculer exactement comme avant.
// ============ DOMAINES DE PRODUITS ET LEURS FAMILLES ============
// ⚠ Demande Timo (18/08/2026) : « dès qu'un domaine est créé dans les
// paramètres, il apparaît dans le dimensionnement — c'est mieux que d'écrire
// en dur solaire, garage, autre ».
//
// Un DOMAINE = un métier (Solaire, Garage, Caméra…). Chaque domaine porte ses
// FAMILLES de produits (Panneaux, Batteries…), qui remplacent la catégorie
// tapée à la main dans le stock — c'est elle qui laissait passer « BATERIE »
// et empêchait l'application de retrouver les articles.
//
// `calcul` dit ce que le domaine sait faire :
//   • "solaire" / "garage" — les calculs métier existants, écrits ligne à
//     ligne avec Timo. On ne peut pas en inventer pour un domaine nouveau.
//   • "libre" — aucun calcul : les familles du domaine, les articles, le
//     devis. C'est ce que fait déjà le volet « Autre » aujourd'hui.
//
// Les familles de Solaire et Garage ci-dessous ne sont PAS inventées : ce
// sont exactement celles que les écrans de dimensionnement cherchent déjà
// (ROLES_EQUIPEMENT dans Solaire.jsx et Garage.jsx).
export const DOMAINES_DEFAUT = [
  { id: "solaire", nom: "Solaire", icone: "☀️", calcul: "solaire",
    familles: ["Panneaux solaires", "Batteries", "Convertisseur", "Régulateur MPPT",
               "Rails de fixation", "Câbles", "Protections / Disjoncteurs", "Accessoires"] },
  { id: "garage", nom: "Garage", icone: "🚪", calcul: "garage",
    familles: ["Moteur / motorisation", "Crémaillère", "Télécommande",
               "Photocellules", "Lampe clignotante", "Déverrouillage manuel",
               "Câbles", "Accessoires"] },
  { id: "autre", nom: "Autre", icone: "📦", calcul: "libre", familles: [] },
];

// Les domaines réglés par l'administrateur, ou ceux d'origine tant qu'il n'y
// a pas touché. Rangés sur les boutiques comme les autres réglages généraux :
// aucune nouvelle table Supabase à créer.
export const domainesDefinis = (db) => {
  const b = (db?.boutiques || []).find((x) => Array.isArray(x.domaines) && x.domaines.length);
  return b ? b.domaines : DOMAINES_DEFAUT;
};

export const domaineParId = (db, id) => domainesDefinis(db).find((d) => d.id === id) || null;

// Les familles d'un domaine — pour remplir les menus du stock.
export const famillesDuDomaine = (db, id) => (domaineParId(db, id)?.familles) || [];

// Toutes les familles, tous domaines confondus (menu de repli).
export const toutesLesFamilles = (db) =>
  [...new Set(domainesDefinis(db).flatMap((d) => d.familles || []))].sort();

// Fabrique un identifiant stable à partir d'un nom saisi : c'est lui qui
// reliera un article à son domaine, même si le nom affiché change ensuite.
export const idDepuisNom = (nom) => String(nom || "")
  .toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 24);

// ⚠ La règle vit dans lib/choixSolaire.js depuis le 24/09/2026 (le serveur
// la lit aussi, pour l'estimation de l'assistant WhatsApp) : importée ET
// réexportée — `export { x } from` ne crée pas de nom local.
export { PRIX_RAIL_DEFAUT, LONGUEUR_RAIL_DEFAUT };
export const prixRailMetre = (db) => prixRailDesBoutiques(db?.boutiques);
// ---- LONGUEUR D'UNE BARRE DE RAIL (14/09/2026) ----
// Timo : « le rail est vendu à l'unité de 4,2 m dans le stock ; dans le
// dimensionnement c'est au mètre ». Le stock compte des BARRES, le devis des
// MÈTRES : la longueur d'une barre fait le pont (règle `barresDeRail`,
// lib/solaire.js). Réglable dans ⚙ Paramètres à côté du prix du mètre, rangé
// pareil (sur les boutiques, aucune table nouvelle).
export const longueurRailBarre = (db) => longueurRailDesBoutiques(db?.boutiques);

// ⚠ LES FROTTEMENTS DANS LE TUYAU D'UN FORAGE — une ESTIMATION, jamais un
// chiffre exact : ils dépendent du diamètre du tuyau, que nous ne demandons
// pas. Réglable comme la longueur d'une barre de rail (sur les boutiques,
// aucune table nouvelle). La règle du calcul vit dans lib/pompes.js.
export const pertesTuyauPct = (db) => {
  const b = (db?.boutiques || []).find((x) => Number(x.pertes_tuyau_pct) > 0);
  return b ? Number(b.pertes_tuyau_pct) : PERTES_PCT_DEFAUT;
};

// Statut d'un chantier (par défaut : en cours)
export const statutChantier = (c) => c.statut || "en_cours";

// 🏗 LES CHANTIERS AUXQUELS ON PEUT AFFECTER UN OUTIL (Timo, 18/09/2026 :
// « dès que le chantier est déclaré terminé, plus possible d'assigner un
// chantier à un outil SAUF pour les chantiers saisie libre »). Deux sources,
// les deux de l'espace REGARDÉ : les chantiers de devis encore EN COURS
// (terminé et réceptionné sont fermés) et les 🛠 travaux à crédit non soldés.
// Un nom TAPÉ à la main reste toujours possible : c'est la porte de sortie.
export const chantiersOuvertsPourOutil = (db, profile) =>
  chantiersDeLEspaceRegarde(db, profile)
    .filter((c) => (c.travaux ? !travauxSolde(db, c) : statutChantier(c) === "en_cours"))
    .map((c) => ({
      id: c.id,
      nom: `${c.prenom ? `${c.prenom} ` : ""}${c.nom || ""}`.trim() || "Chantier sans nom",
      type: c.travaux ? "travaux" : "chantier",
    }))
    .filter((c) => c.nom)
    .sort((a, b) => String(a.nom).localeCompare(String(b.nom), "fr"));

// ============ VALIDATION DES TÂCHES ============
// Cycle : à faire → terminée (déclarée par l'exécutant, plus modifiable par
// lui) → validée OU rouverte avec motif par l'assignateur. L'admin voit
// toutes les tâches en attente ; un responsable ne voit que les siennes
// (champ « par » rempli à l'assignation).
export function tachesAValider(db, profile) {
  const isAdmin = profile.role === "admin";
  const out = [];
  for (const u of db.users || []) {
    for (const t of u.taches || []) {
      if (t.statut !== "terminee") continue;
      if (isAdmin || t.par === profile.nom) out.push({ ...t, membre: u });
    }
  }
  return out.sort((a, b) => String(a.date_fin || "").localeCompare(String(b.date_fin || "")));
}
export const compterTachesAValider = (db, profile) => tachesAValider(db, profile).length;

// ============ RÉINITIALISATION : QUI, ET DEPUIS OÙ ============
// La réinitialisation efface TOUT. Elle est donc réservée :
//   1. au LOGICIEL WINDOWS (le .exe) — jamais depuis le site web,
//   2. à l'ADMINISTRATEUR PRINCIPAL — jamais à un autre administrateur.
// Un administrateur qui se connecte depuis Vercel, même légitime, ne peut rien
// effacer : il faut être physiquement sur la machine de direction.
export const estAppWindows = () => typeof navigator !== "undefined" && /electron/i.test(navigator.userAgent || "");

// L'administrateur principal est celui qui porte le drapeau. À défaut, c'est le
// PREMIER administrateur créé (les comptes sont ajoutés en fin de liste).
export const adminPrincipal = (db) =>
  (db.users || []).find((u) => u.admin_principal && u.role === "admin" && u.actif !== false) ||
  (db.users || []).find((u) => u.role === "admin" && u.actif !== false) || null;

export const estAdminPrincipal = (db, profile) => {
  const p = adminPrincipal(db);
  return !!p && p.id === profile.id;
};

// Code aléatoire à recopier : impossible à taper machinalement, contrairement
// à un mot toujours identique.
export const codeConfirmation = () => {
  const L = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sans I, O, 0, 1 : illisibles
  let c = "";
  for (let i = 0; i < 3; i++) c += L[Math.floor(Math.random() * L.length)];
  c += "-";
  for (let i = 0; i < 3; i++) c += L[Math.floor(Math.random() * L.length)];
  return c;
};
