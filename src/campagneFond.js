// ============================================================
// src/campagneFond.js — 📣 LA CAMPAGNE QUI TOURNE EN ARRIÈRE-PLAN (25/12/2026)
//
// Timo : « l'envoi en arrière-plan avec la pastille ». La boucle d'envoi ne vit
// plus DANS la fenêtre de campagne : elle vit ici, hors de React, donc fermer
// la fenêtre ou changer d'écran ne l'arrête pas. La pastille de l'en-tête
// (components/PastilleCampagne.jsx) lit cet état, montre l'avancement, arrête,
// et rouvre la fenêtre.
// ⚠ Ça vit dans CET APPAREIL : fermer l'application ou l'éteindre arrête
// l'envoi (ce qui est parti reste compté, on reprend avec le même nom).
// ⚠ Un seul envoi à la fois. La déconnexion l'arrête. Fermer l'onglet pendant
// l'envoi demande une confirmation au navigateur.
// ⚠ `save` et `profile` se relisent à chaque tour (App.jsx les repose à
// chaque rendu : `poserPorteCampagne`) — jamais un `save` d'il y a dix minutes.
// ============================================================
import { envoyerLotCampagne } from "./whatsapp";

let etat = { actif: false, nom: "", fait: 0, total: 0, envoyes: 0, refus: 0, bilan: null, bilanVu: true, fenetre: false };
const abonnes = new Set();
let arret = false;
let porte = { save: null, profile: null };

export const lireCampagne = () => etat;
export const suivreCampagne = (f) => { abonnes.add(f); return () => { abonnes.delete(f); }; };
const maj = (p) => { etat = { ...etat, ...p }; abonnes.forEach((f) => f()); };

export const poserPorteCampagne = (p) => { porte = p || { save: null, profile: null }; };
export const ouvrirFenetreCampagne = () => maj({ fenetre: true, bilanVu: true });
export const fermerFenetreCampagne = () => maj({ fenetre: false });
export const arreterCampagne = () => { arret = true; };
export const campagneActive = () => etat.actif;

// Lance UN envoi en arrière-plan : rend tout de suite (la fenêtre n'attend pas).
export function lancerCampagne({ lot, construire, mediaId, campagne, nom, nomCampagne = "" }) {
  if (etat.actif) return false;
  arret = false;
  maj({ actif: true, nom, fait: 0, total: lot.length, envoyes: 0, refus: 0, bilan: null, bilanVu: true });
  envoyerLotCampagne({
    lot, construire, mediaId, campagne, nomCampagne, profile: porte.profile,
    save: (f) => (porte.save ? porte.save(f) : undefined),
    progression: (p) => maj(p), doitArreter: () => arret,
  }).then((res) => maj({ actif: false, bilan: res, bilanVu: etat.fenetre }))
    .catch(() => maj({ actif: false, bilan: { envoyes: etat.envoyes, refus: [], arret: "erreur" }, bilanVu: etat.fenetre }));
  return true;
}

// Fermer l'onglet en plein envoi : le navigateur demande confirmation.
if (typeof window !== "undefined" && window.addEventListener) {
  window.addEventListener("beforeunload", (e) => {
    if (!etat.actif) return undefined;
    e.preventDefault();
    e.returnValue = "";
    return "";
  });
}
