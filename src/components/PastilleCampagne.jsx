import React, { useSyncExternalStore } from "react";
import { lireCampagne, suivreCampagne, ouvrirFenetreCampagne } from "../campagneFond";

// 📣 La pastille de la campagne qui tourne en arrière-plan (25/12/2026) : elle
// n'existe que pendant l'envoi (« 📣 57/200 »), puis jusqu'à ce qu'on ait vu le
// bilan (« ✅ 200 envoyés »). Un clic rouvre la fenêtre, où l'on arrête ou lit
// le bilan. Elle lit l'état de src/campagneFond.js : rien n'est calculé ici.
export function PastilleCampagne() {
  const c = useSyncExternalStore(suivreCampagne, lireCampagne, lireCampagne);
  if (!c.actif && (!c.bilan || c.bilanVu)) return null;
  const fini = !c.actif;
  return (
    <button onClick={ouvrirFenetreCampagne} data-pastille-campagne
      className={`shrink-0 inline-flex items-center gap-0.5 text-[10px] font-bold text-white rounded-full px-1.5 py-0.5 ${fini ? "bg-green-700" : "bg-emerald-600 animate-pulse"}`}
      title={fini ? "La campagne est terminée : cliquez pour lire le bilan" : `Campagne « ${c.nom} » en cours : ${c.fait} sur ${c.total} — cliquez pour arrêter ou voir`}>
      {fini ? `✅ ${c.bilan.envoyes} envoyé${c.bilan.envoyes > 1 ? "s" : ""}` : `📣 ${c.fait}/${c.total}`}
    </button>
  );
}
