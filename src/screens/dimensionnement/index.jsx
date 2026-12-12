// ============================================================
// screens/dimensionnement/index.jsx — Conteneur du dimensionnement : un onglet
// par DOMAINE, la liste venant des Paramètres. Point d'entrée du dossier.
// ============================================================
import { phraseCopieDevis } from "../../lib/devisCopie";
import { useState, useEffect } from "react";
import { fmt } from "../../lib/core";
import { domainesDefinis, boutiqueParDefaut } from "../../lib/calculs";
import { DimensionnementSolaire } from "./Solaire";
import { DimensionnementGarage } from "./Garage";
import { DimensionnementAutre } from "./Autre";
import { MesBrouillons } from "./Brouillons";
import { remonterEnHaut } from "../../components/ui";
import { useCible } from "../../components/cibleEcran";
import { brouillonsDe } from "./devisCommun";

// ⚠ Demande Timo (18/08/2026) : « dès qu'un domaine est créé dans les
// paramètres, il apparaît dans le dimensionnement — c'est mieux que d'écrire
// en dur solaire, garage, autre ». Les onglets sont donc construits à partir
// de la liste des domaines (⚙ Paramètres → Domaines de produits).
//
// Chaque domaine dit ce qu'il sait faire :
//   • "solaire" / "garage" — les calculs métier existants, inchangés ;
//   • "libre" — aucun calcul : les familles du domaine, les articles, le
//     devis. Personne ne peut inventer les règles de dimensionnement d'un
//     métier à partir de son seul nom.
export function Dimensionnement({ db, profile, save, cible, onConvertirEnVente, devisAReprendre: devisAReprendreProp, onDevisRepriseConsomme: onDevisRepriseConsommeProp }) {
  const domaines = domainesDefinis(db);
  // 📝 Mes brouillons (demande Timo, 08/09/2026) : un brouillon repris ici
  // suit le même chemin qu'un devis repris depuis « Tous les devis ».
  const [brouillonRepris, setBrouillonRepris] = useState(null);
  const devisAReprendre = devisAReprendreProp || brouillonRepris;
  const onDevisRepriseConsomme = () => { setBrouillonRepris(null); if (onDevisRepriseConsommeProp) onDevisRepriseConsommeProp(); };
  const nbBrouillons = brouillonsDe((db.users || []).find((u) => u.id === profile.id)).length;
  // ⚠ Le VOLET choisi survit au F5 et aux nouvelles versions (relevé par
  // Timo, 02/09/2026 : les champs survivaient — mais le F5 ramenait sur
  // Solaire, donc sur une autre boutique que celle du travail en cours).
  // Mémorisé PAR COMPTE, comme le dernier onglet de l'application. Un
  // volet mémorisé qui n'existe plus (domaine supprimé) est ignoré.
  const cleVolet = `bmi_dim_volet:${profile.id}`;
  const [mode, setMode] = useState(() => {
    try {
      const memorise = localStorage.getItem(cleVolet);
      if (memorise && (memorise === "brouillons" || domaines.some((d) => d.id === memorise))) return memorise;
    } catch { /* stockage indisponible : on repart du premier volet */ }
    return domaines[0]?.id || "solaire";
  });
  useEffect(() => {
    try { localStorage.setItem(cleVolet, mode); } catch { /* sans gravité */ }
  }, [cleVolet, mode]);
  // ⚠ UNE SEULE boutique pour TOUT le dimensionnement (choix de Timo,
  // 02/09/2026 : « moi-même je change la boutique à ma guise »). Avant,
  // chaque volet gardait la sienne — passer de Garage à Vidéosurveillance
  // faisait « changer » la boutique sans qu'on ait rien touché. Le choix
  // vit donc ici, dans le conteneur, et les volets le reçoivent en props ;
  // il est mémorisé sous l'écran « dimensionnement » (par compte).
  const [bq, setBq] = useState(profile.boutique || boutiqueParDefaut(db, profile, { ecran: "dimensionnement" }));
  // Un domaine supprimé depuis les Paramètres ne doit pas laisser l'écran vide.
  const actif = domaines.find((d) => d.id === mode) || domaines[0] || null;
  // Ces volets contiennent chacun de longs formulaires : basculer de l'un à
  // l'autre ne doit pas effacer ce qui n'est pas encore enregistré.
  const [visite, setVisite] = useState(() => ({ [mode]: true }));
  useEffect(() => { setVisite((v) => (v[mode] ? v : { ...v, [mode]: true })); }, [mode]);

  // Bascule automatiquement sur le bon outil dès qu'un devis à reprendre
  // arrive. Les anciens devis ne portent que « solaire / garage / autre » :
  // on continue de les relire, et on préfère le domaine quand il est là.
  const domaineDuDevis = (d) => {
    if (!d) return null;
    const t = d.type_devis;
    if (t === "garage") return "garage";
    if (t === "autre") return domaines.some((x) => x.id === d.domaine) ? d.domaine : "autre";
    return "solaire";
  };
  useEffect(() => {
    const cible = domaineDuDevis(devisAReprendre?.devis);
    if (cible) { setMode(cible); remonterEnHaut(true); } // le devis repris se lit depuis son haut
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [devisAReprendre]);

  // 📍 Une notification de brouillon (confié, préparé pour vous, taux fixé —
  // 03/11/2026) ouvre 📝 Mes brouillons ; la ligne est marquée par App.jsx.
  useCible(cible, "dimensionnement", () => setMode("brouillons"));

  // Le devis repris n'est transmis qu'au volet qui doit le reprendre.
  const pourCeDomaine = (id) => (domaineDuDevis(devisAReprendre?.devis) === id ? devisAReprendre : null);

  const rendre = (d) => {
    const commun = { db, profile, save, onConvertirEnVente,
      devisAReprendre: pourCeDomaine(d.id), onDevisRepriseConsomme, bq, setBq };
    if (d.calcul === "solaire") return <DimensionnementSolaire {...commun} />;
    if (d.calcul === "garage") return <DimensionnementGarage {...commun} />;
    return <DimensionnementAutre {...commun} domaine={d} />;
  };

  return (
    <div className="space-y-4">
      {/* 📱 Sur téléphone, une GRILLE à 2 colonnes — chaque bouton occupe
          toute sa case, même largeur, rangées bien droites — plutôt qu'un
          empilement désordonné quand les métiers ne tiennent pas sur une
          ligne (Timo, 26/10/2026, « 2 ok » puis, après l'aperçu des deux
          options, « Oui, lance la grille »). Sur ordinateur (sm et plus), ça
          reste comme avant : la rangée revient en ligne et les boutons
          passent à la suivante s'il en faut. */}
      <div data-onglets-domaines
           className="grid grid-cols-2 sm:inline-flex sm:flex-wrap items-stretch gap-1 rounded-lg border border-slate-300 bg-white p-1 shadow-sm">
        {domaines.map((d) => (
          <button key={d.id} onClick={() => setMode(d.id)}
                  className={`px-4 py-1.5 rounded-md text-sm font-bold ${mode === d.id ? "bg-sky-800 text-white" : "text-slate-600 hover:bg-slate-50"}`}>
            {d.icone} {d.nom}
          </button>
        ))}
        <button onClick={() => setMode("brouillons")}
                className={`px-4 py-1.5 rounded-md text-sm font-bold ${mode === "brouillons" ? "bg-amber-500 text-white" : "text-slate-600 hover:bg-slate-50"}`}>
          📝 Mes brouillons{nbBrouillons ? ` (${nbBrouillons})` : ""}
        </button>
      </div>
      {mode === "brouillons" && (
        <MesBrouillons db={db} profile={profile} save={save} domaines={domaines}
          onReprendre={(b, auteur) => { setBrouillonRepris({ devis: b.devis, client: b.client, brouillon_id: b.id, brouillon_nom: b.nom || "", brouillon_confie: b.confie || null, brouillon_remplace: b.remplace || null, brouillon_auteur: auteur && auteur.id !== profile.id ? { id: auteur.id, nom: auteur.nom } : null }); }} />
      )}
      {domaines.length === 0 && (
        <div className="rounded-xl p-4 bg-amber-50 border-2 border-amber-300 text-sm text-amber-900">
          Aucun domaine n'est défini. Rendez-vous dans <b>⚙ Paramètres → Domaines de produits</b> pour en créer un.
        </div>
      )}
      {devisAReprendre && (
        <div className="rounded-xl p-3 bg-amber-50 border-2 border-amber-300 flex items-center justify-between flex-wrap gap-2">
          <div className="text-sm text-amber-900">
            {devisAReprendre.brouillon_id ? (
              <b>📝 Reprise du brouillon {devisAReprendre.client?.nom ? `de ${devisAReprendre.client.nom}` : `de ${devisAReprendre.brouillon_nom || "?"} (sans compte : choisissez ou créez son compte avant d'envoyer)`} ({fmt(devisAReprendre.devis.total)}){devisAReprendre.brouillon_auteur ? `, brouillon de ${devisAReprendre.brouillon_auteur.nom} — il partira à son nom` : ""} — modifiez, puis « Envoyer par WhatsApp » ou « Enregistrer un brouillon » pour le garder.</b>
            ) : devisAReprendre.copie ? (
              <b data-copie-devis>{phraseCopieDevis(devisAReprendre.client?.nom_base || devisAReprendre.client?.nom || "?", fmt(devisAReprendre.copie_total || 0))}</b>
            ) : devisAReprendre.depuis_vente ? (
              <b>📋 Devis créé depuis la vente {devisAReprendre.devis.vente_numero} — ajoutez ce qu'il faut, puis envoyez-le au client{devisAReprendre.client ? ` (${devisAReprendre.client.nom_base || devisAReprendre.client.nom})` : ""}.</b>
            ) : (
              <>
                <b>✏️ Reprise du devis de {devisAReprendre.client?.nom_base || devisAReprendre.client?.nom}</b> ({fmt(devisAReprendre.devis.total)})
                {devisAReprendre.devis.demande_modif && <span> — souhaite : « {devisAReprendre.devis.demande_modif} »</span>}
                {devisAReprendre.devis.motif_rejet && <span> — avait rejeté : « {devisAReprendre.devis.motif_rejet} »</span>}
              </>
            )}
          </div>
          <button onClick={onDevisRepriseConsomme} className="text-xs font-bold text-amber-700 underline whitespace-nowrap">Annuler la reprise</button>
        </div>
      )}
      {domaines.filter((d) => visite[d.id]).map((d) => (
        <div key={d.id} style={{ display: mode === d.id ? "block" : "none" }}>{rendre(d)}</div>
      ))}
    </div>
  );
}

// Réexport : TYPES_PORTAIL est consommé par TousLesDevis, EspaceClient et App.
export { TYPES_PORTAIL } from "./Garage";
