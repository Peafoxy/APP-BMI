// ============================================================
// lib/attenteReponse.js — « j'attends la réponse de quelqu'un ».
// 01/12/2026 (« le client attend au comptoir », Timo : « lance pour la
// remise, le transfert et la commande »). L'application relit le serveur
// toutes les 60 s ; tant que CETTE personne attend une réponse sur l'un de ces
// trois circuits, elle relit toutes les 4 s — seulement elle, seulement
// pendant l'attente. Un nouveau circuit s'ajoute ICI, une ligne.
//   1. une remise à autoriser (lib/autorisationRemise.js) ;
//   2. une demande ou un envoi de transfert de stock en attente de l'autre
//      boutique (fiches rangées dans `demandes` de la boutique sollicitée) ;
//   3. une commande envoyée à la boutique, pas encore validée ni refusée.
// Règle pure : ne lit que ce qu'on lui donne, n'écrit rien.
// ============================================================
import { attendUneReponseRemise } from "./autorisationRemise.js";

export const INTERVALLE_ATTENTE_MS = 4000;

const ATTENTE = "en_attente";

export const attendUnTransfert = (boutiques, profile) => !!profile?.id
  && (boutiques || []).some((b) => (b?.demandes || []).some((d) => d && d.par_id === profile.id && d.statut === ATTENTE
    && (d.type === "transfert" || d.type === "transfert_stock")));

export const attendUneCommande = (commandes, profile) => !!profile?.nom
  && (commandes || []).some((c) => c && c.statut === ATTENTE && c.commercial === profile.nom);

export const attendUneReponse = (db, profile) => !!db && !!profile
  && (attendUneReponseRemise(db.boutiques, profile) || attendUnTransfert(db.boutiques, profile) || attendUneCommande(db.commandes, profile));
