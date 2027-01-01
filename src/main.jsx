import React from "react";
import ReactDOM from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import "./index.css";
import App from "./App.jsx";
import { VERSION } from "./lib/constants.js";

// ============ PERSISTANCE DU STOCKAGE LOCAL ============
// Sans cette demande, le navigateur (surtout sur téléphone) a le DROIT de
// purger la base locale (IndexedDB) s'il manque d'espace — des ventes saisies
// hors ligne pourraient disparaître avant d'avoir été synchronisées. Avec
// elle, le stockage passe en mode « persistant » : le navigateur ne l'efface
// plus de lui-même. C'est une simple demande : si elle est refusée, rien ne
// change par rapport à avant.
if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persist().catch(() => {});
}

// ============ MISE À JOUR DE L'APPLICATION ============
// L'application est une PWA : le téléphone garde une COPIE du code. Sans ce
// mécanisme, il continue de servir l'ancienne version indéfiniment — c'est ce
// qui faisait qu'un déploiement « ne prenait pas » sur les téléphones.
//
// Ici : dès qu'une nouvelle version est en ligne, l'appareil l'installe et
// affiche une bannière. Un clic, et il recharge sur la version à jour.
const majSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    afficherFenetreMaj(() => majSW(true));
  },
  onRegisteredSW(url, registration) {
    if (!registration) return;
    // AVANT : la première vérification n'avait lieu qu'après 15 minutes
    // (setInterval ne se déclenche qu'à la FIN du délai, jamais à l'ouverture)
    // — c'est ce qui donnait l'impression que « ça ne détecte jamais »
    // (signalé par Timo). Corrigé : on vérifie MAINTENANT, dès l'ouverture
    // de l'application — puis à chaque fois qu'on y revient au premier plan
    // (utile si l'app était en arrière-plan pendant le déploiement), en plus
    // du contrôle toutes les 15 minutes pour une session restée ouverte.
    registration.update();
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") registration.update();
    });
    setInterval(() => registration.update(), 15 * 60 * 1000);
  },
});

// Fenêtre bien visible au centre de l'écran (pas une simple bannière en bas,
// facile à manquer) — avec le NUMÉRO de la nouvelle version, récupéré sur le
// réseau (jamais via le cache : version.json n'est volontairement PAS mis en
// cache par le service worker, voir vite.config.js) pour être toujours juste.
// Vide la copie du CODE gardée par l'appareil (le service worker et ses caches),
// puis recharge. Les tuiles de la carte (`tuiles-carte`) et toutes les données
// (IndexedDB, localStorage) restent. Chaque étape est bornée : un appareil qui ne
// répond pas ne doit jamais empêcher le rechargement.
async function appliquerEtRecharger() {
  const borne = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise((ok) => setTimeout(ok, ms))]);
  try {
    if ("serviceWorker" in navigator) {
      const regs = await borne(navigator.serviceWorker.getRegistrations(), 1500);
      await borne(Promise.all((regs || []).map((r) => r.unregister())), 1500);
    }
    if (window.caches) {
      const noms = await borne(caches.keys(), 1500);
      await borne(Promise.all((noms || []).filter((n) => n !== "tuiles-carte").map((n) => caches.delete(n))), 2000);
    }
  } catch { /* on recharge quand même */ }
  window.location.reload();
}

async function afficherFenetreMaj(recharger) {
  if (document.getElementById("bmi-maj")) return;
  let version = "";
  try {
    const r = await fetch(`${import.meta.env.BASE_URL}version.json?t=${Date.now()}`, { cache: "no-store" });
    if (r.ok) version = (await r.json()).version || "";
  } catch { /* pas grave : on affiche la fenêtre sans le numéro */ }

  // 🔄 UNE BANDE EN BAS, JAMAIS UNE FENÊTRE QUI BLOQUE (Timo, 10/12/2026 :
  // « tout est bloqué… en pleine vente, on charge et tout le panier est
  // effacé »). On continue de travailler ; la mise à jour se fait quand la
  // personne appuie. Si un panier est en cours (`window.__bmiTravailEnCours`,
  // posé par 💰 Ventes et 🛒 Commandes), on prévient avant de recharger.
  const fond = document.createElement("div");
  fond.id = "bmi-maj";
  // 🌗 En mode sombre, la bande garde ses couleurs (comme le verrou).
  fond.setAttribute("data-garder-clair", "");
  fond.style.cssText =
    "position:fixed;left:0;right:0;bottom:0;z-index:99999;display:flex;justify-content:center;" +
    "padding:10px;pointer-events:none;font-family:system-ui,sans-serif;";
  const sousTitre = version
    ? (version === VERSION ? `Mise à jour technique (version ${version} inchangée)` : `Version ${version}`)
    : "";
  fond.innerHTML =
    '<div style="pointer-events:auto;background:#1e5a8a;color:#fff;border-radius:14px;max-width:520px;width:100%;' +
    'box-shadow:0 6px 28px rgba(0,0,0,.35);padding:12px 14px;display:flex;align-items:center;gap:12px">' +
      '<div style="font-size:24px;line-height:1">🔄</div>' +
      '<div style="flex:1;min-width:0;text-align:left">' +
        '<div style="font-weight:800;font-size:14px">Nouvelle version prête</div>' +
        '<div id="bmi-maj-texte" style="font-size:12px;opacity:.9">' + sousTitre + "</div>" +
      "</div>" +
      '<button id="bmi-maj-btn" style="background:#fff;color:#1e5a8a;border:0;border-radius:10px;' +
      'padding:10px 14px;font-weight:700;font-size:14px;cursor:pointer;white-space:nowrap">Mettre à jour</button>' +
    "</div>";
  document.body.appendChild(fond);
  const texte = document.getElementById("bmi-maj-texte");
  const etat = () => {
    if (!texte) return;
    texte.textContent = window.__bmiTravailEnCours
      ? "Un panier est en cours : terminez-le, puis appuyez."
      : sousTitre || "Appuyez quand vous êtes prêt(e).";
  };
  etat();
  setInterval(etat, 2000);
  document.getElementById("bmi-maj-btn").onclick = (e) => {
    if (window.__bmiTravailEnCours &&
        !window.confirm("Un panier est en cours : la mise à jour l'effacera.\n\nMettre à jour quand même ?")) return;
    // Le rechargement n'est jamais instantané : on grise le bouton dès le
    // premier clic (sinon on clique plusieurs fois et tout ralentit).
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.style.opacity = "0.6";
    btn.style.cursor = "wait";
    btn.textContent = "⏳ En cours…";
    // 🔄 MISE À JOUR ET RECHARGEMENT EN MÊME TEMPS (Timo, 31/12/2026 : « la mise à
    // jour inclut une fonction de recharge de la page simultanément »). Avant, le
    // bouton demandait seulement à la nouvelle version de prendre la place de
    // l'ancienne, puis rechargeait 3 s après. Quand cette demande se perdait (page
    // ouverte très longtemps, appareil en veille, autre fenêtre), le rechargement
    // était servi par l'ANCIENNE version : même version, même bandeau — reproduit
    // dans un navigateur. Désormais, EN LIGNE : on vide la copie du code gardée sur
    // l'appareil (jamais les données : elles vivent ailleurs) et on recharge tout de
    // suite, depuis Internet — la version qui revient est forcément la dernière.
    // HORS LIGNE : le chemin d'avant (on ne peut rien télécharger, la copie locale
    // reste la seule version utilisable).
    if (navigator.onLine !== false) {
      appliquerEtRecharger();
      return;
    }
    recharger();
    // FILET : sur certains Android la bascule automatique ne se produit pas
    // (« la recharge ne marche pas, il faut actualiser la page »). Si rien
    // ne s'est passé après 3 s, on force un vrai rechargement.
    setTimeout(() => window.location.reload(), 3000);
  };
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
