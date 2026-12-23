// ============================================================
// lib/devisSansCompte.js — OUVRIR SON ESPACE / RATTACHER UN DEVIS SANS COMPTE
// (22/12/2026, « on ne peut pas rattacher un compte ou en créer un en même
// temps sur les devis sans compte ? » → « les deux boutons, rattachement libre »,
// puis « en ouvrant l'espace, on peut changer le nom et le numéro »).
//
// Un devis imprimé sans compte vit dans une fiche client FERMÉE (`sans_acces`).
// Deux gestes, administrateur seulement, tant que le devis est ⏳ Proposé ou
// ✅ Validé (jamais payé : l'argent a déjà son client) :
//   • 🔓 Ouvrir son espace — la même fiche s'ouvre ; le NOM, le PRÉNOM et le
//     NUMÉRO peuvent être corrigés (l'identifiant et le mot de passe en
//     dérivent : ils sont recalculés — la fiche n'a jamais servi à se connecter) ;
//   • 🔗 Rattacher à un client existant — le devis passe dans le compte choisi
//     (rattachement LIBRE : le numéro n'a pas à correspondre).
// Règles pures ; les écrans posent les questions. Rien n'est écrit ici.
// ============================================================
import { fabriquerCompteClient, ouvrirAcces } from "./comptesClients.js";
import { estSansAcces } from "./identiteClient.js";
import { nettoyerPrenom, critiquePrenom, nomEtPrenom } from "./clientEntreprise.js";
import { memeNumero, chiffresTel } from "./identiteClient.js";

export const STATUTS_SANS_COMPTE = ["propose", "valide"];

// "" si permis, sinon le motif.
export function critiqueDevisSansCompte(profile, d) {
  if (!profile || profile.role !== "admin") return "Ouvrir l'espace d'un client ou rattacher son devis : réservé à l'administrateur.";
  if (!d || !estSansAcces(d.client)) return "Ce devis a déjà un compte : rien à ouvrir ni à rattacher.";
  if (!STATUTS_SANS_COMPTE.includes(d.statut || "propose")) return "Ce devis n'est plus ⏳ Proposé ni ✅ Validé : son client ne se change plus.";
  return "";
}

const nomBaseDe = (nom) => String(nom || "").trim().toUpperCase();

// Ouvre la fiche fermée `fiche`, avec un nom / prénom / numéro éventuellement
// corrigés. `comptes` = les clients de l'espace REGARDÉ (le mur). Rend
// { refus } ou { fiche } (la fiche ouverte, à ranger dans users).
export async function ouvrirEspaceDeLaFiche(db, comptes, fiche, { nom, prenom, tel }, parQui) {
  const nomN = nomBaseDe(nom), telN = String(tel || "").trim();
  if (!nomN || chiffresTel(telN).length < 4) return { refus: "Il faut le nom du client et son numéro (au moins 4 chiffres)." };
  const p = nettoyerPrenom(prenom);
  const refusPrenom = critiquePrenom(p);
  if (refusPrenom) return { refus: refusPrenom };
  const autre = (comptes || []).find((u) => u && u.id !== fiche.id && u.role === "client" && u.tel && memeNumero(u.tel, telN));
  if (autre) return { refus: `Un compte existe déjà pour ce numéro : ${autre.nom_base || autre.nom}. Utilisez « 🔗 Rattacher à un client existant » pour y mettre ce devis.` };
  const inchange = nomN === nomBaseDe(fiche.nom_base || fiche.nom) && telN === String(fiche.tel || "").trim();
  let neuve = fiche;
  if (!inchange) {
    // L'identifiant et le mot de passe se recalculent sur le NOUVEAU nom et le
    // NOUVEAU numéro, sans tenir compte de cette fiche (elle ne sert plus de modèle).
    const dbSans = { ...db, users: (db.users || []).filter((u) => u.id !== fiche.id) };
    const { user } = await fabriquerCompteClient(dbSans, nomN, telN, parQui);
    neuve = { ...fiche, nom: user.nom, nom_base: user.nom_base, tel: user.tel, pwd: user.pwd, pwd_hash2: user.pwd_hash2, pwd_salt: user.pwd_salt, mdp_auto: user.mdp_auto, mdp_variante: user.mdp_variante, mdp_longueur: user.mdp_longueur };
    for (const k of Object.keys(user)) if (/^pwd/.test(k)) neuve[k] = user[k];
  }
  if (p && p !== fiche.prenom) neuve = { ...neuve, prenom: p, nom_complet: nomEtPrenom(nomN, p) };
  return { fiche: ouvrirAcces(neuve, parQui), change: !inchange || (p && p !== fiche.prenom) };
}

// Le devis `devisId` quitte la fiche fermée `deId` pour le compte `versId`.
// Rend { refus } ou { db, journal }. Rattachement LIBRE (le numéro n'a pas à
// correspondre). Les liens suivent : commandes, ventes, chantiers du devis.
export function rattacherDevisACompte(db, comptes, { deId, devisId, versId }, parQui, quand) {
  const source = (db.users || []).find((u) => u.id === deId);
  const cible = (comptes || []).find((u) => u && u.id === versId && u.role === "client");
  const devis = (source?.devis || []).find((x) => x.id === devisId);
  if (!source || !devis) return { refus: "Devis introuvable." };
  if (!cible) return { refus: "Choisissez un client de cet espace." };
  if (cible.id === source.id) return { refus: "Ce devis est déjà dans ce compte." };
  if (estSansAcces(cible)) return { refus: "Ce client n'a pas non plus d'espace : ouvrez d'abord son espace, ou choisissez un compte ouvert." };
  const marque = { ...devis, rattache: { le: quand, par: parQui, de: source.nom_base || source.nom } };
  const resteSource = (source.devis || []).filter((x) => x.id !== devisId);
  const liens = (db.ventes || []).some((v) => v.client_user_id === source.id) || (db.dettes || []).some((x) => x.client_user_id === source.id);
  const supprimerSource = !resteSource.length && !liens;
  const users = (db.users || [])
    .map((u) => (u.id === cible.id ? { ...u, devis: [...(u.devis || []), marque] } : u.id === source.id ? { ...u, devis: resteSource } : u))
    .filter((u) => !(supprimerSource && u.id === source.id));
  const suit = (od) => (od && od.devis_id === devisId ? { ...od, client_id: cible.id } : od);
  return {
    db: {
      ...db, users,
      ventes: (db.ventes || []).map((v) => (v.origine_devis?.devis_id === devisId ? { ...v, origine_devis: suit(v.origine_devis), client_user_id: v.client_user_id === source.id ? cible.id : v.client_user_id } : v)),
      commandes: (db.commandes || []).map((c) => (c.origine_devis?.devis_id === devisId ? { ...c, origine_devis: suit(c.origine_devis) } : c)),
      clients_installes: (db.clients_installes || []).map((c) => (c.devis_id === devisId ? { ...c, user_id: cible.id } : c)),
      prospects: (db.prospects || []).map((p) => (p.client_user_id === source.id && p.devis_id === devisId ? { ...p, client_user_id: cible.id } : p)),
    },
    journal: `Devis de ${source.nom_base || source.nom} rattaché au compte de ${cible.nom_base || cible.nom} par ${parQui}`,
    supprimerSource,
  };
}
