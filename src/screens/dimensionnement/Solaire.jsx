// ============================================================
// screens/dimensionnement/Solaire.jsx — Volet Solaire : besoins électriques, calcul panneaux/batteries/
// convertisseur avec marges de sécurité, équipements hors stock.
// ============================================================
import { useState, useEffect, useRef } from "react";
import { uid, fmt, today } from "../../lib/core";
import { Field, inputCls, Badge, Panel, uAlert, uConfirm, AucuneBoutique, Stat, ChampQuiGrandit } from "../../components/ui";
import { ENTREPRISE_VIDE } from "../../lib/clientEntreprise";
import { toucher, boutiquesVente, boutiquesVisibles, bloquerSiLecture, noteDimensionnement, estCompteFormation, espaceDuCompte, estBoutiqueFormation, boutiqueRetenue, prixRailMetre, longueurRailBarre, domainesDefinis, memoriserBoutique, estAdminPrincipal } from "../../lib/calculs";
import { besoinsSolaires, besoinsDepuisConsommationConnue, sourceWhJourConsommationConnue, supportsPourRails, etriersPourPanneaux, barresDeRail, qteAppareil } from "../../lib/solaire";
import { HEURES_SOLEIL_SEPAREES } from "../../lib/constants";
import { catalogueAppareils, suggestionsAppareils, appareilDuCatalogue } from "../../lib/appareils";
import { ChampSuggestions } from "../../components/ChampSuggestions";
import { BlocComplementTechnique } from "../../components/ComplementTechnique";
import { BlocCalepinage } from "../../components/Calepinage";
import { specDepuisNom, BlocAutresEquipements, BlocEnvoiDevisClient, quantiteNecessaire, puissanceUtileW, contientLeMot, memeFamille, lireBrouillonVolet, useEcrireBrouillonVolet, effacerBrouillonVolet, useAutresEquipements, useReglagesDevis, BlocsFinDevis, useEnvoiDevis } from "./Partages";
import { construireDevis, panierAutres, brouillonManuelDe } from "./devisCommun";
import { apporteurVide } from "../../lib/apporteurDevis";
import { ROLES_EQUIPEMENT, SOLEIL_DEFAUT, TENSION_DEFAUT, RACCORDEMENT_DEFAUT, RACCORDEMENT_TRI, LIBELLE_RACCORDEMENT, raccordementSur, estTriphase, motifRaccordement, qteConvertisseur, qtePanneaux, estHybrideTexte, empilable, tensionInfereeConvertisseur, tensionInfereeBatterie, typeBatterieInfere, idDomaineSolaireDes, candidatsSolaire, choixDuStock, supportsDuStock, etrierDuStock, metresRailPourPanneaux } from "../../lib/choixSolaire";
// Réexportés : d'autres fichiers et le banc les lisent ici depuis toujours.
export { SOLEIL_DEFAUT, TENSION_DEFAUT, supportsDuStock };



// ⚠ Le prix du rail n'est plus figé ici : il se règle dans ⚙ Paramètres
// (prixRailMetre), pour que Timo puisse le changer lui-même quand son
// fournisseur bouge. Le repli intégré vaut l'ancien 5 500 F, donc une base
// qui n'a jamais touché au réglage calcule exactement comme avant.


// Réglages par défaut du volet solaire (demande Timo, 06/09/2026).
// Reprise d'un devis : les supports de rail et les étriers reviennent avec
// LEURS quantités — y compris 0 (ligne absente alors qu'il y avait des
// rails) : le devis repris est le devis tel qu'il était.
// Les mètres d'une ligne de rail : une ligne d'après le 14/09/2026 a sa
// quantité en BARRES et ses mètres dans `metres_calcules` ; une ancienne
// ligne a ses mètres en quantité.
export const metresDeLigne = (l) => Number(l?.metres_calcules ?? l?.qte) || 0;
export const fixationDepuisLignes = (lignes) => {
  const rails = lignes.find((l) => l.categorie === "Rails de fixation");
  if (!rails) return {};
  const panneaux = lignes.find((l) => l.categorie === ROLES_EQUIPEMENT.find((r) => r.id === "panneau").label);
  const supports = lignes.find((l) => l.categorie === "Supports de rail");
  const etriers = lignes.find((l) => l.categorie === "Étriers");
  return {
    // La base des supports = les MÈTRES de rail.
    supports: { qte: supports ? Number(supports.qte) || 0 : 0, base: metresDeLigne(rails) },
    etriers: { qte: etriers ? Number(etriers.qte) || 0 : 0, base: panneaux ? Number(panneaux.qte) || 0 : 0 },
  };
};
// Le MODÈLE de support d'un devis repris (14/09/2026, Timo : « les supports
// doivent être sélectionnés dans le devis, puisqu'il y a les M8 et les
// M10 ») : retrouvé par son nom dans le stock de la boutique.
export const supportDepuisLignes = (lignes, articles) => {
  const l = (lignes || []).find((x) => x.categorie === "Supports de rail");
  if (!l) return null;
  const nom = String(l.article || "").trim().toLowerCase();
  return (articles || []).find((p) => String(p.nom || "").trim().toLowerCase() === nom) || null;
};
// Les supports d'une boutique : tout article dont le nom ou la catégorie
// porte le mot « support » (jamais un étrier). C'est LA liste proposée dans
// le devis — les supports seulement, jamais tout le stock (Timo, 14/09/2026 :
// « une liste déroulante dans laquelle seuls les supports sont
// sélectionnables, et non tous les articles »).
// UN seul lien pour revenir au calcul, partout où une ligne s'en écarte
// (Timo, 08/09/2026 : « prendre la règle existante — revenir à la sélection
// automatique ») : article ou quantité choisis à la main, rails, supports,
// étriers. Il n'apparaît que quand il y a quelque chose à annuler.
const LienAuto = ({ onClick }) => (
  <button onClick={onClick} className="text-xs text-slate-500 underline whitespace-nowrap">Annuler (revenir à la sélection automatique)</button>
);

export function DimensionnementSolaire({ db, profile, save, onConvertirEnVente, devisAReprendre, onDevisRepriseConsomme, bq, setBq }) {
  // ⚠ bq/setBq viennent du conteneur (index.jsx) : UNE seule boutique pour
  // tous les volets du dimensionnement, mémorisée sous « dimensionnement ».
  // ⚠ Voir boutiqueRetenue (lib/calculs.js) : la valeur mémorisée peut être
  // vide (écran ouvert pendant la synchronisation d'ouverture) ou désigner
  // une boutique qui n'existe plus (supprimée, ou effacée par une
  // réinitialisation). Dans les deux cas, on repart de la boutique par
  // défaut plutôt que d'afficher un écran figé ou un nom fantôme.
  const boutique = boutiqueRetenue(db, profile, bq, { ecran: "dimensionnement" });
  // Mode LIBRE (3e position à côté des boutiques, admin/commercial multi-
  // boutique uniquement) : le dimensionnement n'est associé à AUCUNE
  // boutique — pas de stock réel à proposer, seulement les caractéristiques
  // complètes des équipements nécessaires (aucun prix, puisqu'aucun article
  // réel n'est encore choisi).
  const [modeLibre, setModeLibre] = useState(false);
  // Mode Libre : puissance de panneau / capacité de batterie tapées à la
  // main, pour voir la quantité réelle recalculée en direct (demande Timo :
  // proposer des combinaisons RÉALISTES — aucun panneau n'existe à 14100W,
  // il faut dire "35 panneaux de 550W" plutôt qu'un seul chiffre abstrait).
  // Taille d'UNITÉ pour panneau/batterie/convertisseur en mode Libre —
  // TOUJOURS définie (jamais vide) : la proposition est automatique dès le
  // départ (550Wc, 314Ah, taille commerciale la plus proche pour le
  // convertisseur), modifiable à tout moment. La quantité en découle
  // TOUJOURS de cette valeur — jamais poussée une seule fois puis oubliée,
  // ce qui causait le bug « la quantité revient à 1 » : un recalcul en
  // fond de tableau régénérait la ligne avec une quantité figée à 1,
  // écrasant ce qui avait été tapé. Demande Timo, après un 2e retour.
  const [pxPanneauLibre, setPxPanneauLibre] = useState(550);
  const [ahBatterieLibre, setAhBatterieLibre] = useState(314);
  const [kwConvertisseurLibre, setKwConvertisseurLibre] = useState(null); // null = taille commerciale auto
  // Prix unitaire tapé par ligne en mode Libre (facultatif, 0 par défaut —
  // demande Timo). Même principe stable que pxPanneauLibre/ahBatterieLibre
  // ci-dessus : dérivé à chaque recalcul, jamais poussé une seule fois puis
  // écrasé (même bug que la quantité aurait pu se reproduire ici).
  const [prixLibre, setPrixLibre] = useState({});
  const produitsBoutique = modeLibre ? [] : db.produits.filter((p) => p.boutique === boutique);
  const PRIX_RAIL = prixRailMetre(db);
  const LONGUEUR_RAIL = longueurRailBarre(db);

  // ---- Besoins du client (liste d'appareils) ----
  // Si on reprend un devis (modification/rejet), on repart de ses besoins d'origine.
  const besoinsRepris = devisAReprendre?.devis?.besoins;
  const lignesReprises = devisAReprendre?.devis?.lignes || [];
  // Brouillon persistant (survit à une actualisation de page et à une
  // nouvelle version) — la règle vit dans Partages.jsx, UN SEUL endroit
  // pour les trois volets (demande Timo, 02/09/2026).
  const brouillon = lireBrouillonVolet("solaire", profile, !!besoinsRepris);
  const [appareils, setAppareils] = useState(() =>
    besoinsRepris?.appareils?.length
      ? besoinsRepris.appareils.map((a) => ({ id: uid(), nom: a.nom, puissance: String(a.puissance), heures: String(a.heures), heures_soleil: a.heures_soleil ? String(a.heures_soleil) : "", qte: String(qteAppareil(a)) }))
      : brouillon?.appareils?.length
        ? brouillon.appareils
        : [{ id: uid(), nom: "", puissance: "", heures: "", qte: "1" }]
  );
  // 🔌 Consommation connue (facture CEET), 25/10/2026 : une autre façon de
  // donner le besoin, sans détailler les appareils un par un — voir
  // lib/solaire.js (besoinsDepuisConsommationConnue) pour la règle.
  const [modeConsommation, setModeConsommation] = useState(() => !!(besoinsRepris?.conso_connue || brouillon?.modeConsommation));
  const [consommationMensuelle, setConsommationMensuelle] = useState(() => besoinsRepris?.conso_connue?.consommation_mensuelle_kwh ? String(besoinsRepris.conso_connue.consommation_mensuelle_kwh) : (brouillon?.consommationMensuelle ?? ""));
  const [puissanceCumulee, setPuissanceCumulee] = useState(() => besoinsRepris?.conso_connue?.puissance_cumulee_kw ? String(besoinsRepris.conso_connue.puissance_cumulee_kw) : (brouillon?.puissanceCumulee ?? ""));
  const [heuresUtilisation, setHeuresUtilisation] = useState(() => besoinsRepris?.conso_connue?.heures_utilisation ? String(besoinsRepris.conso_connue.heures_utilisation) : (brouillon?.heuresUtilisation ?? ""));
  const [descriptionAppareils, setDescriptionAppareils] = useState(() => besoinsRepris?.conso_connue?.description ?? (brouillon?.descriptionAppareils ?? ""));
  const [autonomie, setAutonomie] = useState(() => besoinsRepris?.autonomie ? String(besoinsRepris.autonomie) : (brouillon?.autonomie ?? "1"));
  // Valeurs par défaut demandées par Timo (06/09/2026) : 5 h de soleil, 48 V.
  const [soleil, setSoleil] = useState(() => brouillon?.soleil ?? SOLEIL_DEFAUT);
  const [tension, setTension] = useState(() => besoinsRepris?.tension ? String(besoinsRepris.tension) : (brouillon?.tension ?? TENSION_DEFAUT));
  const [typeBatterie, setTypeBatterie] = useState(() => {
    // "plomb" retiré du choix (demande Timo) — un ancien devis repris ou un
    // brouillon qui l'aurait encore enregistré ne doit jamais coincer le
    // menu sur une valeur qui n'existe plus ; "gel" est le plus proche.
    const v = besoinsRepris?.type_batterie || brouillon?.typeBatterie || "lifepo4";
    return v === "plomb" ? "gel" : v;
  });
  // ⚡ Monophasé / triphasé (Timo, 23/10/2026) : monophasé d'office ; le
  // devis repris et le brouillon le gardent.
  const [raccordement, setRaccordement] = useState(() => raccordementSur(besoinsRepris?.raccordement || brouillon?.raccordement || RACCORDEMENT_DEFAUT));

  // ☀️ Deux cases d'heures : `heures` reste le TOTAL (devis, PDF, reprises n'y changent
  // rien), `heures_soleil` en est la part en plein soleil.
  const nombreOuVide = (x) => (x === "" || x === undefined || x === null ? 0 : Number(x) || 0);
  const horsSoleilDe = (a) => Math.max(0, nombreOuVide(a.heures) - nombreOuVide(a.heures_soleil));
  const majHeuresSoleil = (id, v) => setAppareils((liste) => liste.map((a) => (a.id === id
    ? { ...a, heures_soleil: v, heures: v === "" && horsSoleilDe(a) === 0 ? "" : String(horsSoleilDe(a) + nombreOuVide(v)) } : a)));
  const majHeuresHors = (id, v) => setAppareils((liste) => liste.map((a) => (a.id === id
    ? { ...a, heures: v === "" && nombreOuVide(a.heures_soleil) === 0 ? "" : String(nombreOuVide(a.heures_soleil) + nombreOuVide(v)) } : a)));
  const majAppareil = (id, champ, val) => setAppareils(appareils.map((a) => (a.id === id ? { ...a, [champ]: val } : a)));
  // Le catalogue (lib/appareils.js) est PROPOSÉ sous le champ ; la
  // puissance ne se pré-remplit que quand la personne CLIQUE une
  // proposition (onChoisir). Ce qu'elle tape n'est jamais transformé —
  // taper « tv » ou effacer lettre à lettre ne remplit rien (Timo,
  // 09/09/2026 : « ça ne me donne pas la liberté de choisir moi-même »).
  const catalogue = catalogueAppareils(db, profile);
  const propositionsAppareils = suggestionsAppareils(catalogue);
  const choisirAppareil = (id, proposition) => {
    const e = catalogue.find((x) => x.id === proposition.cle) || appareilDuCatalogue(catalogue, proposition.valeur);
    if (!e) return;
    setAppareils((liste) => liste.map((a) => (a.id === id ? { ...a, nom: e.nom, puissance: String(e.puissance) } : a)));
  };
  const ajouterAppareil = () => setAppareils([...appareils, { id: uid(), nom: "", puissance: "", heures: "", qte: "1" }]);
  const retirerAppareil = (id) => setAppareils(appareils.filter((a) => a.id !== id));

  // ⚠ Les CALCULS sont sortis dans lib/solaire.js pour pouvoir être vérifiés
  // automatiquement (demande Timo : « ça ne va rien casser dans le solaire,
  // j'espère ? »). Les formules sont IDENTIQUES, mot pour mot — elles
  // reproduisent exactement les chiffres de son écran du 18/08/2026, et ce cas
  // est désormais verrouillé dans le harnais de vérification.
  const consoConnue = { consommationMensuelle, puissanceCumulee, heuresUtilisation };
  const besoins = modeConsommation
    ? besoinsDepuisConsommationConnue(consoConnue, { autonomie, soleil, tension, typeBatterie })
    : besoinsSolaires(appareils, { autonomie, soleil, tension, typeBatterie, heuresSeparees: HEURES_SOLEIL_SEPAREES });
  const { whParJour, whHorsSoleil, puissanceSimultanee, dod, tensionCalcul,
          wcPanneaux, ahBatterie, wConvertisseur, kwConvertisseur } = besoins;
  const aRegulateur = besoins.aRegulateur;

  const besoinParRole = { panneau: wcPanneaux, batterie: ahBatterie, convertisseur: wConvertisseur, regulateur: aRegulateur };

  // Règle usuelle des convertisseurs HYBRIDES, communiquée par Timo : à
  // défaut de tension renseignée en stock, on la devine à partir de la
  // puissance — 0 à 2,5kW généralement en 12V, 2,6 à 4,5kW en 24V,
  // 4,6 à 30kW en 48V. Reste une estimation, jamais aussi fiable qu'une
  // tension explicitement indiquée en stock — juste un meilleur filet que
  // de proposer n'importe quelle puissance sans distinction de tension.
  // ⚠ DÉFAUT TROUVÉ EN AUDIT (29/08/2026) : cette fonction recevait la valeur
  // BRUTE lue dans le nom de l'article — donc des VA quand l'article est
  // étiqueté en VA. Or la règle de Timo est en kW, et l'application sait déjà
  // que VA ≠ W (puissanceUtileW, facteur 0,8) : elle s'en sert pour le
  // dimensionnement, mais pas ici. Résultat : un « 5000VA » (4 000 W réels,
  // donc de classe 24 V) était classé 48 V. Chaque convertisseur étiqueté en
  // VA montait d'un cran et se voyait proposé sur le mauvais système.
  // On lui passe désormais des WATTS UTILES, comme partout ailleurs.

  // Batterie : la tension est presque toujours écrite en toutes lettres
  // dans le nom (ex. « BATERIE 25.6V300AH ») — on la lit directement plutôt
  // que de deviner à partir d'une règle approximative. 25,6V et 51,2V sont
  // les tensions nominales réelles d'une batterie LiFePO4 24V/48V (8S/16S) ;
  // on regroupe donc autour des tensions usuelles. Si aucune tension claire
  // n'est trouvée dans le nom, on reste permissif (on ne bloque pas sur du
  // flou) — signalé par Timo après une batterie 25,6V proposée à tort sur
  // un système 48V.

  // Type de batterie (Lithium/Gel/Plomb) lu dans le nom — un article dont
  // le nom mentionne clairement un autre type que celui choisi est exclu ;
  // sans mention claire, on considère LITHIUM par défaut (demande explicite
  // de Timo — pas de flottement entre les deux types comme pour la tension).
  // Signalé par Timo : le sélecteur "Type de batterie" ne changeait jamais
  // l'article proposé, seulement le calcul — la batterie Gel restait
  // toujours choisie même en sélectionnant Lithium. "Plomb / AGM" retiré du
  // choix (demande Timo) — un article de ce type reste malgré tout exclu de
  // partout, puisqu'il ne correspond jamais ni à "lifepo4" ni à "gel".

  // ⚠ Dire POURQUOI (relevé par Timo, 18/08/2026) — l'écran se contentait de
  // « Aucun article correspondant ». Timo avait trois batteries sous les yeux,
  // l'application affirmait le contraire, et rien ne lui permettait de
  // comprendre. Il a dû demander.
  // examiner() renvoie maintenant, pour chaque article, s'il est retenu et
  // sinon la RAISON exacte. Le vendeur corrige tout seul en dix secondes.
  // ⚠ LIVRAISON 3 (18/08/2026) — le rangement du stock fait désormais foi.
  // Jusqu'ici, retrouver une batterie voulait dire chercher le mot
  // « batterie » dans le nom de l'article : c'est ce qui avait fait
  // disparaître les trois « BATERIE » de Timo.
  // Maintenant, si l'article porte un DOMAINE et une FAMILLE, c'est le
  // rangement qui décide — l'orthographe du nom n'entre plus en jeu.
  //
  // REPLI INDISPENSABLE : un article SANS domaine continue d'être cherché
  // par son nom, exactement comme avant. Le nouveau système ne peut donc que
  // faire mieux là où il s'applique ; il ne peut jamais rendre un article
  // invisible.
  const idDomaineSolaire = idDomaineSolaireDes(db.boutiques);

  const examiner = (role) => produitsBoutique.map((p) => {
    const texte = p.nom + " " + (p.categorie || "");
    const spec = specDepuisNom(texte);

    if (p.domaine) {
      // Article rangé : le domaine et la famille décident, pas le nom.
      if (p.domaine !== idDomaineSolaire) {
        const autre = domainesDefinis(db).find((d) => d.id === p.domaine);
        return { p, spec, ok: false, proche: false,
          raison: `rangé dans le domaine ${autre ? autre.nom : p.domaine}` };
      }
      if (!memeFamille(p.categorie, role.label)) {
        return { p, spec, ok: false, proche: false,
          raison: p.categorie ? `rangé dans la famille « ${p.categorie} »` : "aucune famille renseignée" };
      }
      // Bonne famille : on saute le test du nom, mais on vérifie toujours la
      // caractéristique et la tension — une batterie 12 V reste une batterie
      // 12 V, même bien rangée.
    } else if (!contientLeMot(texte, role.mots)) {
      return { p, spec, ok: false, proche: false,
        raison: `le nom ne mentionne pas « ${role.mots[0]} » (article non rangé dans un domaine)` };
    }
    if (!spec || !role.unites.includes(spec.unite)) {
      const attendu = role.unites.map((u) => u.toUpperCase()).join(" ou ");
      return { p, spec, ok: false, proche: true,
        raison: spec ? `caractéristique lue en ${spec.unite.toUpperCase()}, or il faut des ${attendu}`
                     : `aucune caractéristique lisible dans le nom (attendu : ${attendu})` };
    }
    if (role.id === "batterie") {
      const dev = p.tension ? Number(p.tension) : tensionInfereeBatterie(p.nom);
      if (dev !== null && dev !== undefined && dev !== Number(tension)) {
        return { p, spec, ok: false, proche: true,
          raison: `${dev} V, incompatible avec un système ${tension} V` };
      }
      const t = typeBatterieInfere(p.nom);
      if (t !== typeBatterie) {
        const lib = { lifepo4: "Lithium", gel: "Gel", plomb: "Plomb / AGM" };
        return { p, spec, ok: false, proche: true,
          raison: `type ${lib[t] || t}, or vous avez choisi ${lib[typeBatterie] || typeBatterie}` };
      }
    }
    if (role.id === "convertisseur") {
      const dev = p.tension ? Number(p.tension) : (spec ? tensionInfereeConvertisseur(puissanceUtileW(spec)) : null);
      if (dev !== null && dev !== Number(tension)) {
        return { p, spec, ok: false, proche: true,
          raison: `${dev} V, incompatible avec un système ${tension} V` };
      }
      const motif = motifRaccordement(p, raccordement);
      if (motif) return { p, spec, ok: false, proche: true, raison: motif };
    }
    return { p, spec, ok: true, proche: true, raison: "" };
  });

  // Les articles écartés qui étaient VISIBLEMENT destinés à ce rôle : c'est
  // ce qui a de la valeur. On ne liste pas tout le stock.
  const ecartes = (role) => {
    const vus = examiner(role);
    const proches = vus.filter((x) => !x.ok && x.proche);
    if (proches.length) return proches;
    // Personne n'a le bon mot-clé : on signale ceux dont la caractéristique
    // correspond quand même (une batterie en Ah nommée « ACCU », par exemple).
    return vus.filter((x) => !x.ok && x.spec && role.unites.includes(x.spec.unite)).slice(0, 3);
  };
  // ⚠ Demande Timo (06/09/2026, capture DEMAKPOE en 24 V) : la liste article
  // par article prenait tout l'écran. UNE seule ligne grise : quand tous les
  // écartés le sont pour la même tension, on le dit en une phrase ; sinon
  // juste le nombre. Le détail reste dans ecartes() pour le banc.
  const ligneEcartes = (role) => {
    const liste = ecartes(role);
    if (!liste.length) return "";
    const tensions = [...new Set(liste.map((x) => (x.raison.match(/^(\d+) V, incompatible/) || [])[1]).filter(Boolean))];
    if (tensions.length === 1 && liste.every((x) => /incompatible avec un système/.test(x.raison))) {
      return `Stock en ${tensions[0]} V, système réglé en ${tension} V (${liste.length} article${liste.length > 1 ? "s" : ""}).`;
    }
    return `${liste.length} article${liste.length > 1 ? "s" : ""} en stock écarté${liste.length > 1 ? "s" : ""} (nom illisible ou caractéristiques différentes).`;
  };

  // La règle vit dans lib/choixSolaire.js (24/09/2026) : le serveur la lit
  // aussi, pour l'estimation que l'assistant WhatsApp donne au client.
  const candidats = (role) => candidatsSolaire(produitsBoutique, role, { tension, typeBatterie, idDomaineSolaire, raccordement });

  // Panneaux/batteries : le plus gros calibre dispo (on empile plusieurs unités).
  // Convertisseur/régulateur : le plus PETIT modèle qui couvre le besoin (un seul article,
  // inutile de payer un calibre surdimensionné) ; si aucun ne suffit seul, on prend le plus
  // gros dispo et on complète avec plusieurs unités.

  // Mode Libre : pas de stock à chercher, on propose directement la
  // caractéristique complète nécessaire (aucun prix — aucun article réel
  // n'est choisi, seulement ce qu'il FAUDRA chercher/acheter). Libellés
  // volontairement SOBRES (juste le total) — les combinaisons concrètes se
  // lisent désormais directement dans la colonne Quantité, remplie
  // automatiquement dès qu'on tape une puissance/capacité (demande Timo :
  // « pas besoin de tous ces commentaires, au total, au total »).
  const TAILLES_CONVERTISSEUR_W = [3000, 5000, 6000, 8000, 10000, 12000, 15000, 20000, 25000, 30000];
  const tailleConvertisseurReco = TAILLES_CONVERTISSEUR_W.find((t) => t >= wConvertisseur) || TAILLES_CONVERTISSEUR_W[TAILLES_CONVERTISSEUR_W.length - 1];

  const specLibre = (role) => {
    const besoin = besoinParRole[role.id];
    if (besoin <= 0) return null;
    const prix = Number(prixLibre[role.id]) || 0;
    if (role.id === "panneau") {
      // ⚠ Au-delà de 10, les panneaux vont par PAIRE, en mode Libre aussi (règle
      // du 08/11/2026, précisée le 15/11 devant 15 panneaux proposés ici) — LA
      // règle commune, jamais un calcul à part.
      const qte = Math.max(1, qtePanneaux(besoin, Math.max(1, Number(pxPanneauLibre) || 550)));
      return { type: "manuel", nom: `Panneaux solaires — ${pxPanneauLibre} Wc`, prix, qte, libre: true };
    }
    if (role.id === "batterie") {
      const qte = Math.max(1, Math.ceil(besoin / Math.max(1, Number(ahBatterieLibre) || 314)));
      const libelleType = typeBatterie === "lifepo4" ? "Lithium LiFePO4" : "Gel";
      return { type: "manuel", nom: `Batterie ${tension}V — ${ahBatterieLibre} Ah (${libelleType})`, prix, qte, libre: true };
    }
    if (role.id === "convertisseur") {
      // "hybride" reste dans le nom : c'est ce mot qui fait disparaître
      // automatiquement la ligne Régulateur juste en dessous (déjà intégré).
      // ⚡ Triphasé (23/10/2026) : un appareil par phase, mis en parallèle —
      // trois de la taille qui couvre le tiers du besoin.
      if (estTriphase(raccordement)) {
        const tiers = TAILLES_CONVERTISSEUR_W.find((t) => t * 3 >= wConvertisseur) || TAILLES_CONVERTISSEUR_W[TAILLES_CONVERTISSEUR_W.length - 1];
        const kw3 = kwConvertisseurLibre ? Number(kwConvertisseurLibre) : tiers / 1000;
        return { type: "manuel", nom: `Convertisseur hybride ${tension}V — ${kw3} kW (mise en parallèle, un par phase)`, prix, qte: Math.max(3, 3 * Math.ceil(wConvertisseur / (3 * kw3 * 1000))), libre: true };
      }
      const kw = kwConvertisseurLibre ? Number(kwConvertisseurLibre) : tailleConvertisseurReco / 1000;
      return { type: "manuel", nom: `Convertisseur hybride ${tension}V — ${kw} kW`, prix, qte: 1, libre: true };
    }
    return { type: "manuel", nom: `Régulateur MPPT ${tension}V — ${besoin} A`, prix, qte: 1, libre: true };
  };

  const meilleurChoix = (role) => {
    if (modeLibre) return specLibre(role);
    // Watts utiles, plus petit modèle suffisant ou empilement : la règle
    // vit dans lib/choixSolaire.js (choixDuStock), lue aussi par le serveur.
    return choixDuStock(produitsBoutique, role, besoinParRole[role.id], { tension, typeBatterie, idDomaineSolaire, raccordement });
  };

  // choix[roleId] = { type: "stock", produit_id, qte } OU { type: "manuel", nom, prix, qte }
  // Reconstruit les équipements déjà choisis depuis les lignes RÉELLES du devis
  // repris — restitue aussi ceux saisis directement à la main.
  const initialSelectionSolaire = (() => {
    if (!lignesReprises.length || !devisAReprendre) return null;
    const choix = {}, verrous = {}, hb = {};
    ROLES_EQUIPEMENT.forEach((role) => {
      const ligne = lignesReprises.find((l) => l.categorie === role.label);
      if (!ligne) return;
      if (ligne.hors_boutique) hb[role.id] = true;
      const options = candidats(role);
      const trouve = options.find((o) => o.p.nom === ligne.article);
      choix[role.id] = trouve
        ? { type: "stock", produit_id: trouve.p.id, qte: Number(ligne.qte) || 1 }
        : { type: "manuel", nom: ligne.article, prix: Number(ligne.pu) || 0, qte: Number(ligne.qte) || 1 };
      verrous[role.id] = true;
    });
    return { choix, verrous, hb };
  })();
  // Après une actualisation (F5), on repart des équipements et quantités
  // tels qu'ils étaient (demande Timo, 08/09/2026 : « quand la page est
  // actualisée, les quantités reviennent »). Un brouillon écrit en mode
  // Libre (lignes « libre ») n'est pas restitué : ce mode repart à zéro.
  const choixDuBrouillon = !initialSelectionSolaire && brouillon?.choix && !Object.values(brouillon.choix).some((c) => c?.libre) ? brouillon.choix : null;
  const [choix, setChoix] = useState(() => initialSelectionSolaire?.choix || choixDuBrouillon || {});
  const [rolesHB, setRolesHB] = useState(() => initialSelectionSolaire?.hb || (choixDuBrouillon && brouillon.rolesHB) || {});
  const [manuelOuvert, setManuelOuvert] = useState({}); // { roleId: bool } — affiche le mini-formulaire de saisie libre
  const [brouillonManuel, setBrouillonManuel] = useState({}); // { roleId: { nom, prix, qte } }
  // Rôles que le vendeur a choisi de saisir/sélectionner lui-même : la sélection
  // automatique ne doit plus jamais y toucher tant qu'il ne revient pas en arrière.
  const [rolesManuels, setRolesManuels] = useState(() => initialSelectionSolaire?.verrous || (choixDuBrouillon && brouillon.rolesManuels) || {});
  // Le premier calcul automatique (au montage) ne doit pas écraser ce qui
  // vient d'être restitué du brouillon ; les suivants (réglage changé)
  // recalculent comme avant.
  const sauterPremierCalcul = useRef(!!choixDuBrouillon);
  // Le mode Libre remplace TOUTES les lignes : les choix faits à la main
  // avant lui n'existent plus, leurs verrous non plus. Sans ça, au retour sur
  // une boutique, la ligne verrouillée gardait la spécification du mode Libre
  // (07/10/2026, convertisseur puis panneaux).
  useEffect(() => {
    if (!modeLibre) return;
    setRolesManuels({});
    setManuelOuvert({});
  }, [modeLibre]);

  // RÉACTIF à chaque NOUVELLE reprise de devis — pas seulement au tout
  // premier montage. Même piège que Ventes.jsx/Commandes.jsx (2.99.13) :
  // depuis que Dimensionnement reste en veille plutôt que d'être redémarré
  // entre deux visites (2.98.98/99), un simple useState(() => ...) ne se
  // déclenche plus qu'une fois pour toute la session — reprendre un 2e devis
  // (ou un 3e...) après le premier laissait tout le formulaire figé sur
  // l'ancien. Signalé par Timo après la découverte du même piège côté
  // Ventes/Commandes : « vérifie s'il n'y a pas autre chose de cassé ».
  useEffect(() => {
    if (!devisAReprendre) return;
    if (besoinsRepris?.conso_connue) {
      setModeConsommation(true);
      setConsommationMensuelle(besoinsRepris.conso_connue.consommation_mensuelle_kwh ? String(besoinsRepris.conso_connue.consommation_mensuelle_kwh) : "");
      setPuissanceCumulee(besoinsRepris.conso_connue.puissance_cumulee_kw ? String(besoinsRepris.conso_connue.puissance_cumulee_kw) : "");
      setHeuresUtilisation(besoinsRepris.conso_connue.heures_utilisation ? String(besoinsRepris.conso_connue.heures_utilisation) : "");
      setDescriptionAppareils(besoinsRepris.conso_connue.description || "");
    } else {
      setModeConsommation(false);
      setConsommationMensuelle(""); setPuissanceCumulee(""); setHeuresUtilisation(""); setDescriptionAppareils("");
      if (besoinsRepris?.appareils?.length) {
        setAppareils(besoinsRepris.appareils.map((a) => ({ id: uid(), nom: a.nom, puissance: String(a.puissance), heures: String(a.heures), heures_soleil: a.heures_soleil ? String(a.heures_soleil) : "", qte: String(qteAppareil(a)) })));
      }
    }
    if (besoinsRepris?.autonomie) setAutonomie(String(besoinsRepris.autonomie));
    if (besoinsRepris?.tension) setTension(String(besoinsRepris.tension));
    if (besoinsRepris?.type_batterie) setTypeBatterie(besoinsRepris.type_batterie === "plomb" ? "gel" : besoinsRepris.type_batterie);
    setRaccordement(raccordementSur(besoinsRepris?.raccordement));
    if (initialSelectionSolaire) {
      setChoix(initialSelectionSolaire.choix || {});
      setRolesManuels(initialSelectionSolaire.verrous || {});
      setRolesHB(initialSelectionSolaire.hb || {});
    }
    // Rails de fixation : même piège, raté par la recherche précédente car
    // useState(valeur) sans wrapper () => en paraît différent, mais se
    // comporte pareil (valeur figée au tout premier montage). Le garde
    // "premierRendu" doit aussi se réarmer à CHAQUE reprise — sinon le
    // recalcul automatique (déclenché juste après par le nouveau nombre de
    // panneaux) écraserait immédiatement la quantité reprise.
    const ligneRails = lignesReprises.find((l) => l.categorie === "Rails de fixation");
    setRailsQte(ligneRails ? metresDeLigne(ligneRails) : 0);
    premierRenduRails.current = true;
    setFixationManuelle(fixationDepuisLignes(lignesReprises));
    setSupportId(supportDepuisLignes(lignesReprises, produitsBoutique)?.id || null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [devisAReprendre]);

  useEffect(() => {
    if (sauterPremierCalcul.current) { sauterPremierCalcul.current = false; return; }
    setChoix((avant) => {
      const nouveauChoix = { ...avant };
      for (const role of ROLES_EQUIPEMENT) {
        // En mode Libre, on ignore volontairement tout ancien réglage manuel
        // qui traînerait (ex. si on avait cliqué le crayon "hors stock" sur
        // cette ligne AVANT de passer en Libre — possible maintenant que
        // l'écran reste en veille plutôt que redémarré entre deux visites) :
        // sinon la ligne concernée reste coincée sur l'ancien état et perd
        // l'édition du prix/quantité du mode Libre. Signalé par Timo sur le
        // convertisseur précisément.
        // ⚠ 07/10/2026 (Timo : « la ligne reste bloquée… même chose pour la
        // ligne panneaux ») : une ligne venue du mode Libre n'est JAMAIS un
        // choix à garder sur une boutique — sans prix, sans lien au stock.
        if (!modeLibre && rolesManuels[role.id] && !avant[role.id]?.libre) continue; // ne pas écraser un choix fait à la main
        if (role.id === "regulateur") {
          const convChoice = nouveauChoix.convertisseur;
          const conv = convChoice?.type === "stock" && produitsBoutique.find((p) => p.id === convChoice.produit_id);
          const hybride = convChoice?.type === "manuel" ? estHybrideTexte(convChoice.nom) : !!(conv && estHybrideTexte(conv.nom + " " + (conv.categorie || "")));
          if (hybride) { delete nouveauChoix.regulateur; continue; }
        }
        const c = meilleurChoix(role);
        if (c) nouveauChoix[role.id] = c; else delete nouveauChoix[role.id];
      }
      return nouveauChoix;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [whParJour, autonomie, soleil, tension, typeBatterie, raccordement, boutique, modeLibre, db.produits, pxPanneauLibre, ahBatterieLibre, kwConvertisseurLibre, prixLibre]);

  const produitConvertisseurChoisi = choix.convertisseur?.type === "stock" && produitsBoutique.find((p) => p.id === choix.convertisseur.produit_id);
  const convertisseurEstHybride = choix.convertisseur?.type === "manuel"
    ? estHybrideTexte(choix.convertisseur.nom)
    : !!(produitConvertisseurChoisi && estHybrideTexte(produitConvertisseurChoisi.nom + " " + (produitConvertisseurChoisi.categorie || "")));

  const ligneRole = (role) => {
    const c = choix[role.id];
    if (!c) return { role, produit: null, qte: 0, sousTotal: 0 };
    if (c.type === "manuel") return { role, produit: { nom: c.nom, prix_vente: c.prix, manuel: true, libre: !!c.libre }, qte: c.qte, sousTotal: c.prix * c.qte };
    const p = produitsBoutique.find((x) => x.id === c.produit_id);
    return p ? { role, produit: p, qte: c.qte, sousTotal: p.prix_vente * c.qte } : { role, produit: null, qte: 0, sousTotal: 0 };
  };

  const lignesDevis = ROLES_EQUIPEMENT.map(ligneRole);
  const totalRoles = lignesDevis.reduce((s, l) => s + l.sousTotal, 0);

  const changerProduit = (roleId, produitId) => {
    setRolesManuels({ ...rolesManuels, [roleId]: true }); // choix explicite : on ne le recalcule plus tout seul
    if (!produitId) { const c2 = { ...choix }; delete c2[roleId]; setChoix(c2); return; }
    const p = produitsBoutique.find((x) => x.id === produitId);
    const spec = p ? specDepuisNom(p.nom + " " + (p.categorie || "")) : null;
    const besoin = besoinParRole[roleId];
    // Même conversion VA → W que dans meilleurChoix : le vendeur qui choisit
    // lui-même un « 5000VA » doit obtenir la quantité calculée sur 4 000 W.
    const utile = roleId === "convertisseur" ? puissanceUtileW(spec) : (spec ? spec.valeur : 0);
    // ⚡ Convertisseur : la quantité suit le raccordement (un par phase en
    // triphasé ; plusieurs seulement s'il se met en parallèle). Choisi à la
    // main, il n'est jamais refusé : au pire, une seule unité.
    const qte = roleId === "convertisseur"
      ? (qteConvertisseur(p, utile, besoin, raccordement) || 1)
      : utile > 0
        ? (roleId === "panneau" ? qtePanneaux(besoin, utile) : !empilable(roleId) && utile >= besoin ? 1 : quantiteNecessaire(besoin, utile))
        : 1;
    const nouveauChoix = { ...choix, [roleId]: { type: "stock", produit_id: produitId, qte } };
    if (roleId === "convertisseur") {
      const hybride = p && estHybrideTexte(p.nom + " " + (p.categorie || ""));
      // Un régulateur ajouté volontairement n'est jamais effacé par un
      // changement de convertisseur.
      if (hybride && !rolesManuels.regulateur) delete nouveauChoix.regulateur;
      else { const c = meilleurChoix(ROLES_EQUIPEMENT.find((r) => r.id === "regulateur")); if (c) nouveauChoix.regulateur = c; else delete nouveauChoix.regulateur; }
    }
    setChoix(nouveauChoix);
  };

  const changerQte = (roleId, qte) => setChoix({ ...choix, [roleId]: { ...choix[roleId], qte: Math.max(1, Number(qte) || 1) } });

  const ouvrirManuel = (roleId) => {
    setRolesManuels({ ...rolesManuels, [roleId]: true }); // dès l'ouverture : la sélection automatique n'y touche plus
    setManuelOuvert({ ...manuelOuvert, [roleId]: true });
    setBrouillonManuel({ ...brouillonManuel, [roleId]: brouillonManuel[roleId] || { nom: "", prix: "", qte: "1" } });
  };
  // `ligne` = la ligne telle que l'écran la montre (brouillonManuelDe, 17/10/2026).
  const validerManuel = (roleId, ligne) => {
    const b = brouillonManuelDe(brouillonManuel[roleId], ligne);
    if (!String(b.nom || "").trim() || String(b.prix ?? "").trim() === "") { uAlert("Indiquez au moins le nom et le prix de l'article."); return; }
    const nouveauChoix = { ...choix, [roleId]: { type: "manuel", nom: b.nom.trim(), prix: Number(b.prix), qte: Math.max(1, Number(choix[roleId]?.qte ?? b.qte) || 1) } };
    if (roleId === "convertisseur" && !estHybrideTexte(b.nom)) {
      const c = meilleurChoix(ROLES_EQUIPEMENT.find((r) => r.id === "regulateur"));
      if (c) nouveauChoix.regulateur = c;
    }
    if (roleId === "convertisseur" && estHybrideTexte(b.nom)) delete nouveauChoix.regulateur;
    setChoix(nouveauChoix);
    setManuelOuvert({ ...manuelOuvert, [roleId]: false });
  };
  // Repasse ce rôle en sélection automatique (relâche le verrou et relance meilleurChoix)
  const annulerManuel = (roleId) => {
    setManuelOuvert({ ...manuelOuvert, [roleId]: false });
    setRolesManuels((v) => { const n = { ...v }; delete n[roleId]; return n; });
    const role = ROLES_EQUIPEMENT.find((r) => r.id === roleId);
    const c = role ? meilleurChoix(role) : null;
    const nouveauChoix = { ...choix };
    if (c) nouveauChoix[roleId] = c; else delete nouveauChoix[roleId];
    if (roleId === "convertisseur") {
      const p = c?.type === "stock" && produitsBoutique.find((x) => x.id === c.produit_id);
      const hybride = p && estHybrideTexte(p.nom + " " + (p.categorie || ""));
      if (hybride) delete nouveauChoix.regulateur;
      else if (!rolesManuels.regulateur) { const cr = meilleurChoix(ROLES_EQUIPEMENT.find((r) => r.id === "regulateur")); if (cr) nouveauChoix.regulateur = cr; else delete nouveauChoix.regulateur; }
    }
    setChoix(nouveauChoix);
  };

  // ---- Rails de fixation : quantité et prix calculés automatiquement ----
  // ⚠ Le rail se vend AU MÈTRE (confirmé par Timo, 2.100.40) : 5 500 F le
  // mètre. La quantité calculée — nombre de panneaux × 2,2 — est donc un
  // NOMBRE DE MÈTRES, et le total était juste depuis le début.
  // Ce qui était faux, c'est ce que lisaient le vendeur ET le client : la
  // ligne s'intitulait « Rails de fixation » avec une quantité de 16, qu'on ne
  // pouvait comprendre que comme 16 rails entiers. Un ancien commentaire
  // décrivait même une division par 4,2 que le code n'a jamais faite — c'est
  // ce commentaire qui était faux, pas le calcul. Tout est libellé en mètres.
  //
  // La CATÉGORIE de la ligne reste « Rails de fixation » : c'est la clé qui
  // permet de retrouver cette ligne quand on reprend un ancien devis.
  const nombrePanneaux = choix.panneau?.qte || 0;
  const railsCalcules = metresRailPourPanneaux;
  // Si un article "Rails de fixation" existe réellement en stock, on relie
  // la ligne à lui — la VRAIE quantité calculée sera alors déduite du stock
  // à la vente. Le prix, lui, reste TOUJOURS celui calculé ici (5 500 F),
  // jamais celui du stock — demande explicite de Timo. S'il n'y a pas cet
  // article en stock, tout reste exactement comme avant (aucun lien,
  // aucune vérification de stock, le calcul n'est jamais impacté).
  // (14/09/2026 : un « SUPPORT RAIL » ou un étrier porte aussi le mot rail —
  // ce n'est pas la barre.)
  const articleRailsStock = produitsBoutique.find((p) => (/rail/i.test(p.nom) || /rail/i.test(p.categorie || "")) && !/support|etrier|étrier/i.test(p.nom));
  const ligneRailsReprise = lignesReprises.find((l) => l.categorie === "Rails de fixation");
  // Reprise : une ligne d'après le 14/09/2026 porte ses mètres calculés
  // (`metres_calcules`, sa quantité étant en barres) ; une ancienne ligne a
  // ses mètres en quantité.
  const [railsQte, setRailsQte] = useState(ligneRailsReprise ? metresDeLigne(ligneRailsReprise) : (choixDuBrouillon ? Number(brouillon.railsQte || 0) : 0));
  const premierRenduRails = useRef(true);
  useEffect(() => {
    if (premierRenduRails.current) { premierRenduRails.current = false; return; } // ne pas écraser la reprise au montage
    setRailsQte(railsCalcules(nombrePanneaux));
  }, [nombrePanneaux]);
  // ⚠ Décision Timo (14/09/2026, option « b ») : le stock compte des BARRES
  // (4,2 m, réglable dans ⚙ Paramètres) et le client paie les barres
  // ENTAMÉES — 22 m → 6 barres → 25,2 m au prix du mètre. La ligne part au
  // panier en barres (c'est ce que le stock sait soustraire), au prix d'une
  // barre (longueur × prix du mètre). Règle pure `barresDeRail`.
  const rails = barresDeRail(railsQte, LONGUEUR_RAIL);
  const PRIX_BARRE = Math.round(LONGUEUR_RAIL * PRIX_RAIL);
  const sousTotalRails = rails.barres * PRIX_BARRE;
  const libelleRails = `Rails de fixation (barre de ${LONGUEUR_RAIL} m)`;
  // ⚠ Règle Timo : la sortie du rail s'accompagne de celle des SUPPORTS DE
  // RAIL (un par mètre de rail — 14/09/2026, « c'était une erreur, le nombre
  // de supports c'est le nombre de mètres de rail ») et des ÉTRIERS
  // ((panneaux × 2) + 8, 07/09/2026). Les deux lignes n'existent que s'il y a des
  // rails au devis ET que l'article est en stock (sinon rien ne pourrait
  // être soustrait) ; leur prix est celui de l'article en stock.
  // Les supports existent en plusieurs modèles (M8, M10…) : le vendeur choisit
  // dans le devis, dans UNE liste déroulante des SUPPORTS de la boutique —
  // jamais tout le stock (Timo, 14/09/2026, trois messages : « les supports
  // doivent être sélectionnés dans le devis, il y a les M8 et les M10 » ;
  // « on ne peut pas choisir, il reste choisi par défaut » — la liste ne
  // s'affichait qu'à partir de deux supports ; « une liste déroulante dans
  // laquelle seuls les supports sont sélectionnables, et non tous les
  // articles »). La liste s'affiche TOUJOURS, même avec un seul support, et
  // dit combien la boutique en a. Le premier est proposé d'office ; le choix
  // suit le brouillon (supportId) et le devis repris (par le nom).
  const articlesSupportsStock = supportsDuStock(produitsBoutique);
  const [supportId, setSupportId] = useState(() =>
    (lignesReprises.length ? supportDepuisLignes(lignesReprises, produitsBoutique)?.id : (choixDuBrouillon ? brouillon.supportId : null)) || null);
  // ⚠ MODE LIBRE (capture Timo, 15/11/2026 : « en mode libre les étriers et
  // supports ne sont pas calculés ») : il n'y a pas de stock à chercher — les
  // deux lignes sont des SPÉCIFICATIONS, comme les panneaux : la quantité de
  // la règle (un support par mètre de rail, (panneaux × 2) + 8 étriers), un
  // prix à taper (0 d'office), aucun lien au stock.
  const fixationLibre = (cle, nom) => ({ id: null, nom, prix_vente: Number(prixLibre[cle]) || 0, libre: true });
  const articleSupportsStock = modeLibre ? fixationLibre("supports", "Supports de rail") : (articlesSupportsStock.find((p) => p.id === supportId) || articlesSupportsStock[0] || null);
  const articleEtriersStock = modeLibre ? fixationLibre("etriers", "Étriers") : etrierDuStock(produitsBoutique);
  // Chaque ligne a sa case de quantité (demande Timo, 08/09/2026) : la
  // valeur calculée est proposée, on peut la corriger ou la mettre à 0 pour
  // s'en passer. Une correction est mémorisée AVEC la base qui l'a produite
  // (mètres de rails pour les supports, nombre de panneaux pour les
  // étriers) : si la base change, on revient au calcul — sans effet, sans
  // garde-fou de premier rendu, et cela survit au F5 par le brouillon.
  const [fixationManuelle, setFixationManuelle] = useState(() =>
    lignesReprises.length ? fixationDepuisLignes(lignesReprises) : (choixDuBrouillon && brouillon.fixationManuelle) || {});
  const qteFixation = (cle, base, calcul) => (fixationManuelle[cle]?.base === base ? Math.max(0, Number(fixationManuelle[cle].qte) || 0) : calcul);
  const corrigerFixation = (cle, base, qte) => setFixationManuelle({ ...fixationManuelle, [cle]: { qte: Math.max(0, Number(qte) || 0), base } });
  const annulerFixation = (cle) => setFixationManuelle((f) => { const n = { ...f }; delete n[cle]; return n; });
  const supportsQte = railsQte > 0 && articleSupportsStock ? qteFixation("supports", railsQte, supportsPourRails(railsQte)) : 0;
  const etriersQte = railsQte > 0 && articleEtriersStock ? qteFixation("etriers", nombrePanneaux, etriersPourPanneaux(nombrePanneaux)) : 0;
  const sousTotalSupports = supportsQte * Number(articleSupportsStock?.prix_vente || 0);
  const sousTotalEtriers = etriersQte * Number(articleEtriersStock?.prix_vente || 0);


  // ---- Autres équipements : câbles, protections AC/DC, accessoires (saisie libre) ----
  const { autres, ajouterAutre, ajouterAutreCfVisite, majAutre, retirerAutre, reprendreAutres, totalAutres, aCompleter } = useAutresEquipements(lignesReprises, produitsBoutique, brouillon?.autres);
  // ⚠ Les autres équipements suivent AUSSI chaque nouvelle reprise (capture
  // Timo, 20/10/2026 : « Brouillon de DJEDJE repris… mes ajouts ne viennent
  // pas chez lui »). L'écran reste en veille : sans cette ligne, un 2e devis
  // ou brouillon repris gardait les « autres » du formulaire d'avant — les
  // lignes ajoutées disparaissaient, ou celles d'un autre client restaient.
  useEffect(() => {
    if (devisAReprendre) reprendreAutres(lignesReprises);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [devisAReprendre]);

  // Écrit le brouillon à chaque changement — effacé uniquement une fois le
  // devis réellement envoyé ou converti (voir plus bas), jamais avant.
  useEcrireBrouillonVolet("solaire", profile, { appareils, autonomie, soleil, tension, typeBatterie, raccordement, choix, rolesManuels, rolesHB, railsQte, fixationManuelle, supportId, autres, modeConsommation, consommationMensuelle, puissanceCumulee, heuresUtilisation, descriptionAppareils });

  const totalArticles = totalRoles + sousTotalRails + sousTotalSupports + sousTotalEtriers + totalAutres;
  // La fin du devis (remise, installation ou pose seule, transport, acompte,
  // délai) : la même règle pour les trois volets (Partages.jsx / devisCommun.js).
  const r = useReglagesDevis(totalArticles, {}, devisAReprendre, { principal: estAdminPrincipal(db, profile) });
  const { remise, fraisInstallation, fraisTransport, totalDevis, poseSeule, montantPoseFixe, montantAcompte } = r;

  // ============ ENVOYER LE DEVIS DANS L'ESPACE DU CLIENT ============
  // Compte destinataire, envoi WhatsApp, conversion en vente : la même règle
  // pour les trois volets (useEnvoiDevis). Ici ne restent que les lignes de
  // métier de ce volet, ses besoins et la première ligne du message.
  const envoi = useEnvoiDevis({ db, save, profile, boutique, volet: "solaire", devisAReprendre, onDevisRepriseConsomme, onConvertirEnVente, r, aCompleter });

  // 🆕 Nouveau devis (demande Timo, 09/09/2026) : repartir de zéro d'un
  // geste au lieu de retirer les appareils ligne par ligne. Proposé
  // seulement au-delà de 5 appareils (en dessous, on retire à la main).
  // Une confirmation avant d'effacer, qui rappelle « Enregistrer un
  // brouillon » pour garder le devis en cours. Les réglages (autonomie,
  // ensoleillement, tension, batterie) restent : ce sont ceux de la maison.
  const nouveauDevis = async () => {
    if (!await uConfirm(
      `Commencer un NOUVEAU devis ?\n\n` +
      `${modeConsommation ? "La consommation connue" : `Les ${appareils.length} appareils`}, les équipements choisis, les rails et les autres équipements du devis en cours seront effacés, ainsi que le client choisi.\n\n` +
      `Pour garder ce devis, annulez et cliquez d'abord « 📝 Enregistrer un brouillon » en bas de la page.`)) return;
    setAppareils([{ id: uid(), nom: "", puissance: "", heures: "", qte: "1" }]);
    setModeConsommation(false); setConsommationMensuelle(""); setPuissanceCumulee(""); setHeuresUtilisation(""); setDescriptionAppareils("");
    setChoix({}); setRolesManuels({}); setRolesHB({}); setManuelOuvert({}); setBrouillonManuel({});
    setRailsQte(0); setFixationManuelle({});
    setRaccordement(RACCORDEMENT_DEFAUT);
    reprendreAutres([]);
    envoi.setClientDevis(""); envoi.setNouvClient({ nom: "", prenom: "", tel: "", entreprise: ENTREPRISE_VIDE() });
    r.setPctRemise("0"); r.setPctInstall("10"); r.setPctTransport("0"); r.setPoseSeule(false); r.setMontantPoseFixe(""); r.setPctAcompte("100"); r.setDelaiInstallation(""); r.setApporteur(apporteurVide()); r.setNb(""); r.setComplement({}); r.setTitreDevis(""); r.setAvecInstallation(null); r.setModeRemise("pct"); r.setMontantRemise(""); r.setModeInstall("pct"); r.setMontantInstall(""); r.setModeTransport("pct"); r.setMontantTransport("");
    if (devisAReprendre && onDevisRepriseConsomme) onDevisRepriseConsomme();
  };
  const { clientDevis, setClientDevis, nouvClient, setNouvClient, comptesClients } = envoi;

  // Le panier prêt à encaisser : le vendeur n'aura rien à ressaisir.
  const panierMetier = () => [
      ...lignesDevis.filter((l) => l.produit).map((l) => ({ produit_id: l.produit.manuel ? null : l.produit.id, article: l.produit.nom, qte: l.qte, pu: l.produit.prix_vente, hors_boutique: !!rolesHB[l.role.id] })),
      ...(rails.barres > 0 ? [{ produit_id: articleRailsStock ? articleRailsStock.id : null, article: libelleRails, qte: rails.barres, pu: PRIX_BARRE }] : []),
      ...(supportsQte > 0 ? [{ produit_id: articleSupportsStock.id, article: articleSupportsStock.nom, qte: supportsQte, pu: Number(articleSupportsStock.prix_vente || 0) }] : []),
      ...(etriersQte > 0 ? [{ produit_id: articleEtriersStock.id, article: articleEtriersStock.nom, qte: etriersQte, pu: Number(articleEtriersStock.prix_vente || 0) }] : []),
  
  ];
  const lignesMetier = () => [
        ...lignesDevis.filter((l) => l.produit).map((l) => ({
          categorie: l.role.label, article: l.produit.nom, qte: l.qte,
          pu: l.produit.prix_vente, total: l.sousTotal, hors_boutique: !!rolesHB[l.role.id],
        })),
        ...(rails.barres > 0 ? [{ categorie: "Rails de fixation", article: libelleRails, qte: rails.barres, pu: PRIX_BARRE, total: sousTotalRails, metres_calcules: rails.metresCalcules, metres_factures: rails.metresFactures, longueur_barre: rails.longueurBarre }] : []),
        ...(supportsQte > 0 ? [{ categorie: "Supports de rail", article: articleSupportsStock.nom, qte: supportsQte, pu: Number(articleSupportsStock.prix_vente || 0), total: sousTotalSupports }] : []),
        ...(etriersQte > 0 ? [{ categorie: "Étriers", article: articleEtriersStock.nom, qte: etriersQte, pu: Number(articleEtriersStock.prix_vente || 0), total: sousTotalEtriers }] : []),
  ];

  const argumentsEnvoi = () => ({
    totalDevis,
    messageVide: "Le devis est vide : choisissez d'abord les équipements.",
    construire: () => construireDevis({
      profile, boutique, typeDevis: undefined, complement: {},
      besoins: {
        wh_jour: whParJour,
        ...(HEURES_SOLEIL_SEPAREES && !modeConsommation && whHorsSoleil < whParJour ? { wh_hors_soleil: Math.round(whHorsSoleil) } : {}),
        puissance_simultanee: puissanceSimultanee,
        autonomie: Number(autonomie || 1),
        // ☀️ 16/11/2026 : les heures de soleil retenues partent avec le devis,
        // pour que le 📑 Document technique dise celles du calcul (un devis
        // d'avant n'en porte pas : il retombe sur la valeur d'office).
        soleil: Number(soleil) > 0 ? Number(soleil) : null,
        tension: Number(tension),
        type_batterie: typeBatterie,
        raccordement,
        appareils: modeConsommation ? [] : appareils.filter((a) => a.nom && a.puissance).map((a) => ({
          nom: a.nom, puissance: Number(a.puissance), heures: Number(a.heures || 0), qte: qteAppareil(a),
          ...(HEURES_SOLEIL_SEPAREES && Number(a.heures_soleil) > 0 ? { heures_soleil: Number(a.heures_soleil) } : {}),
        })),
        // 🔌 Consommation connue (25/10/2026) : présent seulement dans ce
        // mode — le PDF du devis le lit pour afficher le bon bloc.
        conso_connue: modeConsommation ? {
          consommation_mensuelle_kwh: Number(consommationMensuelle) > 0 ? Number(consommationMensuelle) : null,
          puissance_cumulee_kw: Number(puissanceCumulee) > 0 ? Number(puissanceCumulee) : null,
          heures_utilisation: Number(heuresUtilisation) > 0 ? Number(heuresUtilisation) : null,
          description: descriptionAppareils || "",
        } : null,
      },
      panierMetier: panierMetier(), lignesMetier: lignesMetier(), autres, reglages: r,
    }),
    ligneEntete: [`☀️ Installation solaire — *${fmt(totalDevis)}*`, `Besoin estimé : ${Math.round(whParJour)} Wh/jour`],
  });
  const envoyerDevisWhatsApp = () => envoi.envoyer(argumentsEnvoi());
  // 🖨 Imprimer sans envoyer (15/10/2026) : l'administrateur, revérifié dans le geste.
  const imprimerDevis = () => envoi.imprimer(argumentsEnvoi());
  const enregistrerBrouillon = () => envoi.enregistrerBrouillon(argumentsEnvoi());

  const convertir = () => envoi.convertir([...panierMetier(), ...panierAutres(autres)], r.pctRemiseEffectif);

  // ⚠ Cloisonnement : aucune boutique de l'espace du compte connecté. Le
  // mode LIBRE reste ouvert (il ne touche à aucun stock ni à aucune
  // boutique) — c'est tout le reste de l'écran qui écrirait à côté.
  if (!boutique && !modeLibre) return <AucuneBoutique formation={estCompteFormation(db, profile)} />;
  // 🔌 Consommation connue (26/10/2026, Timo, trois captures) : « Transformer
  // en lignes à choisir devant la boutique » → « Cette ligne est à poser là
  // où j'ai mis mon doigt » (le cadre rouge, SUR LA MÊME LIGNE que les
  // boutiques et « Libre », juste après) → « qu'elle s'adapte à la longueur
  // de ce qui est écrit à l'intérieur » (pas `inputCls` : il porte `w-full`,
  // qui étirait la liste sur toute la largeur). « Détailler les appareils »
  // reste par défaut (l'état `modeConsommation` ne change pas
  // d'initialisation). Écrite UNE fois : la rangée des boutiques (absente
  // pour un compte avec UNE boutique attitrée) n'a pas toujours cette ligne
  // à partager — le choix du besoin se retrouve alors seul sur sa rangée.
  const choixBesoin = (
    <div className="flex items-center gap-2 flex-wrap" data-mode-besoin-solaire>
      <label className="text-sm font-bold text-slate-700" htmlFor="mode-besoin-solaire">Besoin du client :</label>
      <select id="mode-besoin-solaire" data-select-mode-besoin
        className="inline-block w-auto rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold bg-white focus:outline-none focus:border-sky-700 focus:ring-2 focus:ring-sky-100"
        value={modeConsommation ? "conso" : "appareils"}
        onChange={(e) => setModeConsommation(e.target.value === "conso")}>
        <option value="appareils">📋 Détailler les appareils</option>
        <option value="conso">🔌 Je connais la consommation (facture CEET)</option>
      </select>
    </div>
  );
  return (
    <div className="space-y-4">
      <div data-rangee-boutons className="flex items-center gap-2 mb-4 flex-wrap">
        {!profile.boutique && (
          <>
            {/* Rendu ici même (plutôt que via <BoutiqueTabs>) : ce composant
                partagé s'enveloppe dans son PROPRE conteneur — Libre se
                retrouvait alors hors de cette rangée interne, mal aligné
                (signalé par Timo). Même code/style que BoutiqueTabs, pour
                rester identique visuellement. */}
            {/* ⚠ Cloisonnement : boutiquesVente(db) était utilisé brut ici —
                cette rangée montrait donc les VRAIES boutiques à un compte de
                formation (et l'inverse). Même filtre que BoutiqueTabs. */}
            {boutiquesVisibles(db, profile, boutiquesVente(db)).map((b) => (
              // ⚠ Cette rangée est écrite à la main (voir ci-dessus) : elle doit
              // donc mémoriser elle-même la boutique, comme le fait BoutiqueTabs.
              // Sans cette ligne, cet écran serait le seul à repartir de zéro
              // après un rechargement.
              <button key={b.nom} onClick={() => { memoriserBoutique(profile, "dimensionnement", b.nom); setBq(b.nom); setModeLibre(false); }}
                className={`px-4 py-1.5 rounded-full text-sm font-bold ${!modeLibre && bq === b.nom ? "text-white" : "bg-white border border-slate-300 text-slate-600"}`}
                style={!modeLibre && bq === b.nom ? { backgroundColor: b.couleur } : {}}>{b.depot ? "🏭 " : ""}{b.nom}</button>
            ))}
            <button onClick={() => setModeLibre(true)}
              className={`px-4 py-1.5 rounded-full text-sm font-bold ${modeLibre ? "bg-slate-800 text-white" : "bg-white border border-slate-300 text-slate-600"}`}>
              Libre
            </button>
          </>
        )}
        {choixBesoin}
      </div>

      <Panel boutique={boutique}>
        <div className="font-bold mb-3">☀️ Besoins électriques du client <Badge boutique={boutique} /></div>
        {modeConsommation ? (
          <div className="space-y-3" data-bloc-consommation-connue>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <Field label="Puissance cumulée (kW)"><input type="number" className={inputCls} value={puissanceCumulee} onChange={(e) => setPuissanceCumulee(e.target.value)} data-champ-puissance-cumulee /></Field>
              <Field label="Consommation mensuelle (kWh, facture CEET)"><input type="number" className={inputCls} value={consommationMensuelle} onChange={(e) => setConsommationMensuelle(e.target.value)} data-champ-consommation-mensuelle /></Field>
              <Field label="… ou heures d'utilisation / jour">
                <input type="number" className={inputCls} value={heuresUtilisation} onChange={(e) => setHeuresUtilisation(e.target.value)} disabled={Number(consommationMensuelle) > 0} data-champ-heures-utilisation />
              </Field>
            </div>
            {/* ⚠ La phrase lit `whParJour` — LE chiffre déjà calculé pour les
                panneaux et les batteries (`besoins`, plus haut) — et
                `sourceWhJourConsommationConnue` pour savoir QUEL chemin a
                été pris. Jamais un second calcul : les deux divergeraient. */}
            <div className="text-xs text-slate-500" data-phrase-consommation-connue>
              {(() => {
                const source = sourceWhJourConsommationConnue(consoConnue);
                if (source === "mensuelle") return `Consommation du jour calculée : ${Math.round(whParJour)} Wh (facture ÷ 30).`;
                if (source === "heures") return `Consommation du jour calculée : ${Math.round(whParJour)} Wh (puissance × heures).`;
                return "Donnez la consommation mensuelle (facture CEET), ou la puissance cumulée et les heures d'utilisation.";
              })()}
            </div>
            <Field label="Équipements du client (description libre, pour le devis)">
              <ChampQuiGrandit valeur={descriptionAppareils} onChange={setDescriptionAppareils} placeholder="Ex : 2 climatiseurs, un congélateur, l'éclairage…" />
            </Field>
            <button onClick={nouveauDevis} className="text-sm font-bold text-red-700 underline">🆕 Nouveau devis (tout effacer)</button>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              {appareils.map((a) => (
                <div key={a.id} className={`grid grid-cols-2 ${HEURES_SOLEIL_SEPAREES ? "sm:grid-cols-6" : "sm:grid-cols-5"} gap-2 items-end`}>
                  <Field label="Appareil"><ChampSuggestions placeholder="Ex : tv, frigo, clim…" valeur={a.nom} suggestions={propositionsAppareils} onChange={(v) => majAppareil(a.id, "nom", v)} onChoisir={(s) => choisirAppareil(a.id, s)} /></Field>
                  <Field label="Puissance (W)"><input type="number" className={inputCls} value={a.puissance} onChange={(e) => majAppareil(a.id, "puissance", e.target.value)} /></Field>
                  {HEURES_SOLEIL_SEPAREES ? (<>
                    <Field label="☀️ Heures en plein soleil"><input type="number" min="0" data-heures-soleil className={inputCls} value={a.heures_soleil ?? ""} onChange={(e) => majHeuresSoleil(a.id, e.target.value)} /></Field>
                    <Field label="🌙 Heures hors plein soleil"><input type="number" min="0" data-heures-hors className={inputCls} value={a.heures === "" || a.heures === undefined ? "" : String(horsSoleilDe(a))} onChange={(e) => majHeuresHors(a.id, e.target.value)} /></Field>
                  </>) : (
                  <Field label="Heures/jour"><input type="number" className={inputCls} value={a.heures} onChange={(e) => majAppareil(a.id, "heures", e.target.value)} /></Field>)}
                  <Field label="Quantité"><input type="number" min="0" className={inputCls} value={a.qte} onChange={(e) => majAppareil(a.id, "qte", e.target.value)} /></Field>
                  <button onClick={() => retirerAppareil(a.id)} className="text-xs text-red-600 underline pb-2">Retirer</button>
                </div>
              ))}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-4">
              <button onClick={ajouterAppareil} className="text-sm font-bold text-sky-800 underline">➕ Ajouter un appareil</button>
              {appareils.length > 5 && (
                <button onClick={nouveauDevis} className="text-sm font-bold text-red-700 underline">🆕 Nouveau devis (tout effacer)</button>
              )}
            </div>
          </>
        )}

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
          <Field label="Autonomie souhaitée (jours)"><input type="number" min="1" className={inputCls} value={autonomie} onChange={(e) => setAutonomie(e.target.value)} /></Field>
          <Field label="Ensoleillement (h/jour)"><input type="number" className={inputCls} value={soleil} onChange={(e) => setSoleil(e.target.value)} /></Field>
          <Field label="Tension du système">
            <select className={inputCls} value={tension} onChange={(e) => setTension(e.target.value)}>
              <option value="12">12 V</option><option value="24">24 V</option><option value="48">48 V</option>
            </select>
          </Field>
          <Field label="Type de batterie">
            <select className={inputCls} value={typeBatterie} onChange={(e) => setTypeBatterie(e.target.value)}>
              <option value="lifepo4">LiFePO4 (lithium)</option><option value="gel">Gel</option>
            </select>
          </Field>
        </div>
        {/* ⚡ Raccordement (Timo, 23/10/2026) : sous la ligne autonomie /
            tension / batterie, monophasé d'office. Deux boutons ronds : on
            ne peut être que l'un ou l'autre. */}
        <div className="mt-3 flex flex-wrap items-center gap-4 text-sm" data-raccordement>
          <span className="text-xs font-semibold text-slate-500 uppercase">Raccordement</span>
          {["mono", RACCORDEMENT_TRI].map((r) => (
            <label key={r} className="flex items-center gap-2">
              <input type="radio" name="raccordement-solaire" value={r} checked={raccordement === r} onChange={() => setRaccordement(r)} data-raccordement-choix={r} />
              {LIBELLE_RACCORDEMENT[r]}
            </label>
          ))}
          {estTriphase(raccordement) && (
            <span className="text-xs text-slate-500">Un convertisseur triphasé, ou des convertisseurs « mise en parallèle » par 3 (un par phase).</span>
          )}
        </div>
      </Panel>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label={<>Consommation</>} valeur={<>{Math.round(whParJour)} Wh/j{HEURES_SOLEIL_SEPAREES && !modeConsommation && whHorsSoleil < whParJour ? <span data-hors-soleil className="block text-[11px] font-normal text-slate-500">dont {Math.round(whHorsSoleil)} Wh hors plein soleil (batteries)</span> : null}</>} nature="technique" />
        <Stat label={<>Panneaux nécessaires</>} valeur={<>{wcPanneaux} Wc</>} nature="technique" />
        <Stat label={<>Batterie ({tension}V)</>} valeur={<>{ahBatterie} Ah</>} nature="technique" />
        <Stat label={<>Convertisseur{!convertisseurEstHybride ? " / MPPT" : ""}{estTriphase(raccordement) ? " (triphasé)" : ""}</>} valeur={<>{kwConvertisseur.toFixed(2)} kW{!convertisseurEstHybride ? ` · ${aRegulateur} A` : ""}</>} nature="technique" />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <div className="px-4 py-3 font-bold text-slate-800 border-b border-slate-200 bg-slate-50">{modeLibre ? "Équipements nécessaires (mode libre — sans prix, à choisir ensuite)" : `Équipements proposés (stock de ${boutique})`}</div>
        <table className="w-full text-sm min-w-[760px]">
          <thead><tr className="text-xs text-slate-500 uppercase">{["Catégorie", "Article", "Besoin calculé", "Quantité", "Prix unit.", "Sous-total", "HB"].map((h) => <th key={h} className="text-left px-3 py-2">{h}</th>)}</tr></thead>
          <tbody>
            {lignesDevis.map((l) => {
              // ⚠ La ligne était retirée SANS recours : impossible d'ajouter un
              // régulateur même en le voulant (demande Timo). Le lien ci-dessous
              // rend la main — dès qu'il est utilisé, la ligne redevient normale
              // et le recalcul automatique n'y touche plus.
              if (l.role.id === "regulateur" && convertisseurEstHybride && !rolesManuels.regulateur) {
                return (
                  <tr key={l.role.id} className="border-t border-slate-100">
                    <td className="px-3 py-2 font-semibold">{l.role.label}</td>
                    <td className="px-3 py-2 text-xs">
                      <span className="text-green-700">✓ Intégré au convertisseur — pas d'article séparé nécessaire</span>
                      <button onClick={() => setRolesManuels({ ...rolesManuels, regulateur: true })}
                              className="ml-2 font-bold text-sky-800 underline whitespace-nowrap">
                        ➕ L'ajouter quand même
                      </button>
                    </td>
                    <td className="px-3 py-2 text-slate-400">—</td><td className="px-3 py-2 text-slate-400">—</td><td className="px-3 py-2 text-slate-400">—</td>
                    <td className="px-3 py-2 tabular-nums text-slate-400">{fmt(0)}</td>
                    <td className="px-3 py-2"></td>
                  </tr>
                );
              }
              const options = candidats(l.role);
              const besoinAffiche = l.role.id === "convertisseur" ? `${(besoinParRole[l.role.id] / 1000).toFixed(2)} kW` : `${besoinParRole[l.role.id]}${l.role.id === "regulateur" ? " A" : ""}`;
              const enLibre = !!l.produit?.libre;
              const enManuel = !enLibre && (manuelOuvert[l.role.id] || l.produit?.manuel);
              // S'écarte du calcul : verrou posé (article choisi à la main), ou
              // quantité corrigée — la proposition automatique dit autre chose.
              const auto = enLibre ? null : meilleurChoix(l.role);
              const c = choix[l.role.id];
              const ecarte = !enLibre && !enManuel && (!!rolesManuels[l.role.id] || (auto ? (!c || c.type !== "stock" || c.produit_id !== auto.produit_id || c.qte !== auto.qte) : !!c));
              return (
                <tr key={l.role.id} className="border-t border-slate-100 align-top">
                  <td className="px-3 py-2 font-semibold whitespace-nowrap">{l.role.label}</td>
                  <td className="px-3 py-2">
                    {enLibre ? (
                      // Mode Libre : une SPÉCIFICATION à lire, jamais un
                      // formulaire à remplir obligatoirement — la
                      // proposition (550Wc, 314Ah, taille de convertisseur)
                      // est déjà là par défaut. Le champ ne sert qu'à
                      // corriger cette valeur si besoin ; la quantité s'en
                      // déduit TOUJOURS automatiquement, de façon stable
                      // (demande Timo, après un 2e retour sur ce point).
                      <div>
                        <div className="text-sm text-slate-700">{l.produit.nom}</div>
                        {l.role.id === "panneau" && (
                          <div className="flex items-center gap-2 mt-1.5">
                            <span className="text-xs text-slate-400">Puissance d'un panneau (W) :</span>
                            <input type="number" min="1" className={`${inputCls} w-24`} value={pxPanneauLibre} onChange={(e) => setPxPanneauLibre(e.target.value)} />
                          </div>
                        )}
                        {l.role.id === "batterie" && (
                          <div className="flex items-center gap-2 mt-1.5">
                            <span className="text-xs text-slate-400">Capacité d'une batterie (Ah) :</span>
                            <input type="number" min="1" className={`${inputCls} w-24`} value={ahBatterieLibre} onChange={(e) => setAhBatterieLibre(e.target.value)} />
                          </div>
                        )}
                        {l.role.id === "convertisseur" && (
                          <div className="flex items-center gap-2 mt-1.5">
                            <span className="text-xs text-slate-400">Puissance du convertisseur (kW) :</span>
                            <input type="number" min="1" step="0.1" className={`${inputCls} w-24`} value={kwConvertisseurLibre ?? (tailleConvertisseurReco / 1000)} onChange={(e) => setKwConvertisseurLibre(e.target.value)} />
                          </div>
                        )}
                      </div>
                    ) : enManuel ? (
                      <div className="flex flex-wrap gap-2 items-center">
                        <input className={`${inputCls} w-40`} placeholder="Nom de l'article" value={brouillonManuelDe(brouillonManuel[l.role.id], l).nom} onChange={(e) => setBrouillonManuel({ ...brouillonManuel, [l.role.id]: { ...brouillonManuelDe(brouillonManuel[l.role.id], l), nom: e.target.value } })} />
                        <input type="number" className={`${inputCls} w-24`} placeholder="Prix (F)" value={brouillonManuelDe(brouillonManuel[l.role.id], l).prix} onChange={(e) => setBrouillonManuel({ ...brouillonManuel, [l.role.id]: { ...brouillonManuelDe(brouillonManuel[l.role.id], l), prix: e.target.value } })} />
                        <button onClick={() => validerManuel(l.role.id, l)} className="text-xs font-bold text-white bg-sky-800 rounded-lg px-3 py-1.5">Valider</button>
                        <LienAuto onClick={() => annulerManuel(l.role.id)} />
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        {options.length === 0 ? (
                          <div className="text-xs">
                            <span className="text-orange-600">{l.role.id === "convertisseur" && estTriphase(raccordement)
                              ? `Aucun convertisseur triphasé ni capable de mise en parallèle dans le stock de ${boutique}`
                              : `Aucun article correspondant dans le stock de ${boutique}`}</span>
                            {/* On dit POURQUOI, en UNE ligne (demande Timo, 06/09/2026). */}
                            {ligneEcartes(l.role) && <div className="mt-1 text-slate-500 max-w-md">{ligneEcartes(l.role)}</div>}
                          </div>
                        ) : (
                          <select className={inputCls} value={l.produit && !l.produit.manuel ? l.produit.id : ""} onChange={(e) => changerProduit(l.role.id, e.target.value)}>
                            <option value="">— Aucun —</option>
                            {options.map(({ p, spec }) => {
                              const brut = `${spec.valeur >= 1000 ? (spec.valeur / 1000).toFixed(1) + "k" : spec.valeur}${spec.unite}`;
                              // Un article en VA : on montre aussi ce qu'il donne VRAIMENT en watts.
                              const utile = puissanceUtileW(spec);
                              const reel = spec.unite === "va" ? ` = ${utile >= 1000 ? (utile / 1000).toFixed(1) + "kW" : utile + "W"} utiles` : "";
                              return <option key={p.id} value={p.id}>{p.nom} ({brut}{reel}){estHybrideTexte(p.nom) ? " — hybride" : ""}{p.triphase ? " — triphasé" : ""}{p.parallele ? " — mise en parallèle" : ""}</option>;
                            })}
                          </select>
                        )}
                        {/* ⚡ Des convertisseurs en stock, mais aucun qui suffise seul
                            et aucun coché « mise en parallèle » : on le DIT (« c »). */}
                        {l.role.id === "convertisseur" && options.length > 0 && !auto && !c && (
                          <div className="w-full text-xs text-orange-600" data-convertisseur-sans-parallele>
                            Aucun convertisseur de {boutique} ne couvre {(besoinParRole.convertisseur / 1000).toFixed(2)} kW seul, et aucun n'est coché « Supporte la mise en parallèle » (fiche de l'article dans 📦 Stocks).
                          </div>
                        )}
                        <button onClick={() => ouvrirManuel(l.role.id)} className="text-xs font-bold text-sky-800 underline whitespace-nowrap">✏️ Saisir un article hors stock</button>
                        {ecarte && <LienAuto onClick={() => annulerManuel(l.role.id)} />}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2 tabular-nums text-slate-500 whitespace-nowrap">{besoinAffiche}</td>
                  <td className="px-3 py-2">
                    <input type="number" min="0" className={`${inputCls} w-20`} value={l.qte} disabled={!l.produit || enLibre} onChange={(e) => changerQte(l.role.id, e.target.value)} />
                  </td>
                  <td className="px-3 py-2 tabular-nums">
                    {enLibre ? (
                      <input type="number" min="0" className={`${inputCls} w-24`} value={prixLibre[l.role.id] ?? ""} placeholder="0" onChange={(e) => setPrixLibre({ ...prixLibre, [l.role.id]: e.target.value })} />
                    ) : l.produit ? fmt(l.produit.prix_vente) : "—"}
                  </td>
                  <td className="px-3 py-2 tabular-nums font-bold">{fmt(l.sousTotal)}</td>
                  <td className="px-3 py-2"><input type="checkbox" checked={!!rolesHB[l.role.id]} onChange={(e) => setRolesHB({ ...rolesHB, [l.role.id]: e.target.checked })} title="Hors boutique : exclu du chiffre d'affaires et des commissions" /></td>
                </tr>
              );
            })}

            {/* Rails de fixation : quantité et prix calculés automatiquement */}
            <tr className="border-t border-slate-100 bg-amber-50/40">
              <td className="px-3 py-2 font-semibold whitespace-nowrap">Rails de fixation <span className="font-normal text-slate-500">(en mètres)</span></td>
              <td className="px-3 py-2 text-xs text-slate-500">
                Calculé automatiquement : {nombrePanneaux} panneaux × 2,2 m = {railsQte} m
                {rails.barres > 0 && <div className="mt-0.5 font-semibold text-slate-700">→ {rails.barres} barre{rails.barres > 1 ? "s" : ""} de {LONGUEUR_RAIL} m = {rails.metresFactures} m facturés{rails.chute > 0 ? ` (chute ${rails.chute} m)` : ""}</div>}
              </td>
              <td className="px-3 py-2 text-slate-400">—</td>
              <td className="px-3 py-2">
                <div className="flex items-center gap-1">
                  <input type="number" min="0" className={`${inputCls} w-20`} value={railsQte} onChange={(e) => setRailsQte(Math.max(0, Number(e.target.value) || 0))} />
                  <span className="text-xs font-semibold text-slate-500">m</span>
                </div>
                {railsQte !== railsCalcules(nombrePanneaux) && <div className="mt-1"><LienAuto onClick={() => setRailsQte(railsCalcules(nombrePanneaux))} /></div>}
              </td>
              <td className="px-3 py-2 tabular-nums whitespace-nowrap">{fmt(PRIX_RAIL)} <span className="text-xs text-slate-500">/m</span><div className="text-xs text-slate-500">{fmt(PRIX_BARRE)} la barre</div></td>
              <td className="px-3 py-2 tabular-nums font-bold">{fmt(sousTotalRails)}</td>
              <td className="px-3 py-2"></td>
            </tr>
            {/* Supports de rail et étriers : suivent les rails et les panneaux (règle Timo, 07/09/2026) */}
            {railsQte > 0 && [
              ["Supports de rail", articleSupportsStock, supportsQte, sousTotalSupports, `${railsQte} m de rail → ${supportsPourRails(railsQte)} supports (un par mètre)`, "supports", railsQte, supportsPourRails(railsQte)],
              ["Étriers", articleEtriersStock, etriersQte, sousTotalEtriers, `(${nombrePanneaux} panneaux × 2) + 8 = ${etriersPourPanneaux(nombrePanneaux)}`, "etriers", nombrePanneaux, etriersPourPanneaux(nombrePanneaux)],
            ].map(([libelle, article, qte, sousTotal, calcul, cle, base, calcule]) => (
              <tr key={libelle} className="border-t border-slate-100 bg-amber-50/40">
                <td className="px-3 py-2 font-semibold whitespace-nowrap">{libelle}</td>
                <td className="px-3 py-2 text-xs text-slate-500">
                  {cle === "supports" && article && !article.libre ? (
                    <div>
                      <select className={`${inputCls} w-auto`} value={article.id} onChange={(e) => setSupportId(e.target.value)} aria-label="Modèle de support" data-choix="support">
                        {articlesSupportsStock.map((p) => <option key={p.id} value={p.id}>{p.nom} — {fmt(Number(p.prix_vente || 0))}</option>)}
                      </select>
                      <div className="mt-1">{calcul} · {articlesSupportsStock.length} support{articlesSupportsStock.length > 1 ? "s" : ""} dans le stock de {boutique}</div>
                    </div>
                  ) : article?.libre ? <span data-fixation-libre={cle}>{calcul}</span> : article ? <>{article.nom} — {calcul}</> : <span className="text-slate-400">Aucun article « {libelle.toLowerCase()} » dans le stock de {boutique} : non ajouté au devis.</span>}
                </td>
                <td className="px-3 py-2 text-slate-400">—</td>
                <td className="px-3 py-2">
                  {article ? (
                    <>
                      <input type="number" min="0" className={`${inputCls} w-20`} value={qte} onChange={(e) => corrigerFixation(cle, base, e.target.value)} />
                      {qte !== calcule && <div className="text-[11px] text-slate-500 mt-1">calculé : {calcule}{qte === 0 ? " — retiré du devis" : ""}</div>}
                      {fixationManuelle[cle]?.base === base && <div className="mt-1"><LienAuto onClick={() => annulerFixation(cle)} /></div>}
                    </>
                  ) : "—"}
                </td>
                <td className="px-3 py-2 tabular-nums whitespace-nowrap">{article?.libre
                  ? <input type="number" min="0" className={`${inputCls} w-24`} value={prixLibre[cle] ?? ""} placeholder="0" aria-label={`Prix unitaire — ${libelle}`} onChange={(e) => setPrixLibre({ ...prixLibre, [cle]: e.target.value })} />
                  : article ? fmt(Number(article.prix_vente || 0)) : "—"}</td>
                <td className="px-3 py-2 tabular-nums font-bold">{article ? fmt(sousTotal) : "—"}</td>
                <td className="px-3 py-2"></td>
              </tr>
            ))}
          </tbody>
        </table>

        <BlocAutresEquipements
          titre="Autres équipements (câbles, protections AC/DC, accessoires…)"
          autres={autres} onAjouter={ajouterAutre} onAjouterCfVisite={ajouterAutreCfVisite} onModifier={majAutre} onRetirer={retirerAutre} db={db} produits={produitsBoutique}
          placeholder="Ex : Câble 6mm² (rouleau)"
        />

        <BlocsFinDevis r={r} onConvertir={convertir} aCompleter={aCompleter} />
        <BlocComplementTechnique r={r} panneaux={nombrePanneaux} />
        <BlocCalepinage panneaux={nombrePanneaux} joint={r.complement?.calepinage || null}
          onJoindre={(k) => r.setComplement({ ...(r.complement || {}), calepinage: k })}
          onRetirer={() => { const { calepinage: _retire, ...reste } = r.complement || {}; r.setComplement(reste); }} />
      </div>

      {/* ---- ENVOYER LE DEVIS AU CLIENT ---- */}
      <BlocEnvoiDevisClient
        db={db} clientDevis={clientDevis} setClientDevis={setClientDevis}
        nouvClient={nouvClient} setNouvClient={setNouvClient}
        comptesClients={comptesClients} profile={profile} onEnvoyer={envoyerDevisWhatsApp} onBrouillon={enregistrerBrouillon} onImprimer={imprimerDevis}
        etabliPour={envoi.etabliPour}
        avecPdf={envoi.avecPdf} setAvecPdf={envoi.setAvecPdf}
      />


      {noteDimensionnement(db) && (
        <div className="text-xs text-slate-400 whitespace-pre-line">
          {noteDimensionnement(db)}
        </div>
      )}
    </div>
  );
}
