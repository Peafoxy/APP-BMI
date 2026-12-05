// ============================================================
// screens/Stocks.jsx — Gestion des stocks par boutique/dépôt,
// ajustements, réception de ravitaillement.
//
// Extrait de App.jsx (refactorisation) — copié tel quel.
// ============================================================
import { useCible, useCibleBoutique } from "../components/cibleEcran";
import { useRef, useState } from "react";
import { correspond } from "../lib/suggestions";
import { uid, fmt, nombreFr, today, dFR } from "../lib/core";
import { estPompe, ficheLisible, CHAMPS_POMPE } from "../lib/pompes.js";
import { estCategorieConvertisseur } from "../lib/choixSolaire.js";
import { NOTE_ASSISTANT_MAX } from "../lib/assistantWhatsapp.js";
import { mettreALaCorbeille, DUREE_CORBEILLE_JOURS } from "../lib/corbeille";
import { ListeCarnet, useTelephone, GestesLigne, GestesDetail } from "../components/ListeCarnet";
import { Field, ChampQuiGrandit, inputCls, btnDark, Badge, Panel, uAlert, uConfirm, uPrompt, uChoix, AucuneBoutique, Stat, enTeteFige, celluleFigee, champRecherche, montrerALecran, PanneauQuiSeMontre, FormulaireRepliable, TexteDepliable, BoutonGeste, CarteRepliable, NoteDepliable } from "../components/ui";
import { ChampSuggestions } from "../components/ChampSuggestions";
import { imprimerBonRavitaillement, imprimerEtiquetteProduit, largeurBarreMm, BARRE_LA_PLUS_FINE_MM, LONGUEUR_MAX_CODE } from "../lib/impression";
import { LIGNE_A_REAPPROVISIONNER } from "../lib/cibleNotification";
import { domainesDefinis, famillesDuDomaine, toutesLesFamilles, bloquerSiLecture, boutiquesVente, stockActuel, stockAjuste, stockVendu, demandesDe, demandesEnAttente, alertesBoutiques, articlesAReapprovisionner, couvertureStockJours, critiqueStockCible, JOURS_RYTHME_VENTES, estDepot, magasinsDe, trouverArticle, boutiquesVisibles, boutiqueParDefaut, estCompteFormation, boutiqueRetenue, espaceDuCompte, articlesSimilaires, boutiquesDuMemeEspace, refusMouvementEntreEspaces, retoursEnSav, normNom, refuserSaufAdmin, refuserSaufRoles, ROLES_STOCK } from "../lib/calculs";
import { chantiersDeLEspaceRegarde } from "../lib/calculs";
import { reservations, reserveParProduit, nomChantier, avertissementReserve } from "../lib/achatsChantier";
import { BoutiqueTabs } from "../components/SelecteurBoutique";
import { exportCSV } from "../lib/export";
import { DemandeRavitaillement, DemandesTransfertRecues } from "./Ravitaillement";
import { nouveauTransfertStock, critiqueEnvoi, envoyerTransfertStock, transfertsStockEnvoyes, annulerTransfertStock, libelleLignes, nouvelleDemandeTransfert, critiqueDemande, envoyerDemandeTransfert, demandesTransfertEnvoyees, annulerDemandeTransfert } from "../lib/transfertsStock";
import { COLONNES_IMPORT, EXEMPLE_IMPORT, MODES_IMPORT, lignesDepuisTexte, enregistrementsDepuisLignes, analyserImport, resumeImport, analyserEntrees, resumeEntrees, appliquerEntrees, lireFichierTableur, telechargerModeleImport } from "../lib/importStock";

// ============ STOCKS ============
export function Stocks({ db, save, profile, cible = null, telephoneInitial = false, articleDeplieInitial = null }) {
  // ⚠ Cet écran travaille aussi dans les MAGASINS (dépôts) — son sélecteur
  // les affiche (avecDepots). La boutique retrouvée après un rechargement
  // doit donc pouvoir en être un, sinon un magasinier repartirait chaque
  // fois sur la première boutique de vente. TERRAIN reste exclu : cette
  // boutique virtuelle ne détient jamais de stock.
  const premiere = boutiqueParDefaut(db, profile, { ecran: "stocks", permises: (db.boutiques || []).filter((b) => !b.terrain) });
  // Un employé rattaché à un site (vendeur, gérant, magasinier) est VERROUILLÉ dessus :
  // il ne voit et ne modifie que le stock de sa boutique ou de son magasin.
  const [bqSel, setBqSel] = useState(profile.boutique || premiere);
  // ⚠ Voir boutiqueRetenue (lib/calculs.js) : la valeur mémorisée peut être
  // vide (écran ouvert pendant la synchronisation d'ouverture) ou désigner
  // une boutique qui n'existe plus (supprimée, ou effacée par une
  // réinitialisation). Dans les deux cas, on repart de la boutique par
  // défaut plutôt que d'afficher un écran figé ou un nom fantôme.
  const bq = boutiqueRetenue(db, profile, bqSel, { ecran: "stocks" });
  // 🔔 Une notification cliquée (16/10/2026) : la boutique ou le magasin visé.
  useCibleBoutique(cible, "stocks", setBqSel, profile);
  // 🔍 Un résultat de la loupe (05/12/2026) : l'article trouvé est déplié dans la liste de sa boutique.
  useCible(cible, "stocks", (c) => {
    if (!c.recherche) return;
    setCategorieActive("");
    setRechercheStock(c.recherche);
    if (c.ouvrir) setArticleDeplie(c.ouvrir);
  });
  const [f, setF] = useState({ nom: "", domaine: "", categorie: "", fournisseur: "", initial: "", seuil: "", stock_cible: "", prix_achat: "", prix_vente: "", code: "", tension: "", puissance_kw: "", profondeur_max_m: "", debit_max_m3h: "", hybride: false, triphase: false, parallele: false, garantie_boutique: "", garantie_fabricant: "", conditions_garantie: "", fiche_technique: "", notes: "", note_assistant: "" });
  const [autresInfosOuvert, setAutresInfosOuvert] = useState(false);
  // ⚠ DEMANDE TIMO (25/08/2026), capture « BZTTERIE LITHUIM 25,6V300AH » :
  // un article mal saisi ne se corrigeait pas. On pouvait changer son
  // fournisseur et son code-barres, rien d'autre — il fallait le supprimer
  // et tout resaisir, ce qui faisait perdre son historique de ventes et
  // d'ajustements (ceux-ci sont rattachés à l'identifiant de l'article, pas
  // à son nom). D'où ce mode « correction » : le MÊME formulaire, rempli
  // avec la fiche existante.
  const [enEdition, setEnEdition] = useState(null); // identifiant de l'article corrigé
  const formulaireRef = useRef(null);
  // ➕ « Nouvel article » est fermé d'office (règle commune FormulaireRepliable,
  // 06/10/2026). ✏️ Corriger l'ouvre tout seul (enEdition), sinon on ne
  // verrait pas la correction ; l'import Excel reste à côté du bouton.
  const [nouvelArticleOuvert, setNouvelArticleOuvert] = useState(false);
  // 🧾 La ligne d'un article se déplie au clic (15/10/2026, la règle des lignes).
  const [articleDeplie, setArticleDeplie] = useState(articleDeplieInitial);
  const telephone = useTelephone(telephoneInitial);
  // ⚠ TERRAIN (boutique virtuelle, sans stock) ne doit jamais apparaître
  // comme destination de transfert — corrigé suite au même bug que
  // BoutiqueTabs (Timo, capture Stocks).
  // ⚠ Cloisonnement : destinations de TRANSFERT limitées à l'espace du
  // compte. Sans ce filtre, un magasin réel pouvait transférer sa
  // marchandise vers une boutique d'entraînement (et l'inverse) — le stock
  // physique ne correspondait alors plus à ce qu'affiche le logiciel.
  // ⚠ MÊME ESPACE QUE LA BOUTIQUE DE DÉPART, pas seulement « visible par ce
  // compte » : voir boutiquesDuMemeEspace (lib/calculs.js). Sans ça, un
  // administrateur pouvait transférer du stock RÉEL vers une boutique
  // d'entraînement — trouvé le 25/08/2026 sur question de Timo.
  const autres = boutiquesDuMemeEspace(db, profile, db.boutiques.filter((b) => !b.terrain), bq).map((b) => b.nom).filter((n) => n !== bq);

  // ---- RAVITAILLEMENT : d'un magasin vers une boutique ----
  const estMagasin = estDepot(db, bq);
  // Même filtre que ci-dessus pour les destinations de RAVITAILLEMENT.
  const cibles = boutiquesDuMemeEspace(db, profile, boutiquesVente(db), bq).map((b) => b.nom).filter((n) => n !== bq);
  const [rav, setRav] = useState({ dest: "", categorie: "", produit_id: "", qte: "" });
  const [bon, setBon] = useState([]); // lignes du bon en préparation

  const dejaAuBon = (pid) => bon.reduce((s, l) => s + (l.produit_id === pid ? Number(l.qte) : 0), 0);

  const ajouterAuBon = () => {
    const p = db.produits.find((x) => x.id === rav.produit_id);
    const q = Number(rav.qte);
    if (!p) { uAlert("Choisissez un article."); return; }
    if (!q || q <= 0) { uAlert("Quantité invalide."); return; }
    const dispo = stockActuel(db, p) - dejaAuBon(p.id);
    if (q > dispo) { uAlert(`Stock insuffisant dans ${bq} : il reste ${dispo} « ${p.nom} ».`); return; }
    setBon((b) => [...b, { produit_id: p.id, nom: p.nom, categorie: p.categorie, qte: q }]);
    setRav((r) => ({ ...r, produit_id: "", qte: "" }));
  };

  const validerBon = async () => {
    if (refuserSaufRoles(profile, ROLES_STOCK, "Servir un bon de ravitaillement")) return;
    if (bloquerSiLecture(db, profile)) return;
    if (!rav.dest) { uAlert("Choisissez la boutique à ravitailler."); return; }
    // Deuxième verrou, comme pour le transfert : la liste des destinations
    // n'est qu'un affichage. Une demande de ravitaillement déjà enregistrée
    // avant ce correctif pourrait encore désigner l'autre espace.
    const refusRav = refusMouvementEntreEspaces(db, bq, rav.dest);
    if (refusRav) { uAlert(refusRav); return; }
    if (!bon.length) { uAlert("Ajoutez au moins un article au bon."); return; }
    const total = bon.reduce((s, l) => s + Number(l.qte), 0);
    if (!await uConfirm(`Valider le ravitaillement ?\n\n🏭 ${bq} → 🏪 ${rav.dest}\n${bon.length} article(s), ${total} unité(s) au total.\n\nLe stock sera déduit du magasin et ajouté à la boutique.`)) return;

    const ref = uid();
    const numero = `RAV-${today().replace(/-/g, "")}-${ref.slice(0, 4).toUpperCase()}`;
    let produits = db.produits;
    const ajusts = [];

    bon.forEach((l) => {
      const p = produits.find((x) => x.id === l.produit_id);
      let cible = produits.find((x) => x.boutique === rav.dest && x.nom.trim().toLowerCase() === l.nom.trim().toLowerCase());
      if (!cible) {
        // L'article n'existe pas encore dans la boutique : on le crée automatiquement
        cible = { id: uid(), boutique: rav.dest, nom: p.nom, categorie: p.categorie, initial: 0, entrees: 0, seuil: p.seuil, ...(Number(p.stock_cible) > 0 ? { stock_cible: Number(p.stock_cible) } : {}), prix_achat: p.prix_achat, prix_vente: p.prix_vente, code: p.code || "", tension: p.tension || "" };
        produits = [...produits, cible];
      }
      ajusts.push({ id: uid(), date: today(), produit_id: p.id, boutique: bq, qte: -Number(l.qte), motif: `Ravitaillement ${numero} → ${rav.dest}`, par: profile.nom, ref, type: "ravitaillement" });
      ajusts.push({ id: uid(), date: today(), produit_id: cible.id, boutique: rav.dest, qte: Number(l.qte), motif: `Ravitaillement ${numero} ← ${bq}`, par: profile.nom, ref, type: "ravitaillement" });
    });

    // Si le bon répond à une demande, on la marque comme servie
    const boutiques = demandeEnCours
      ? db.boutiques.map((b) => (b.nom === demandeEnCours.boutique
          ? { ...b, demandes: demandesDe(b).map((x) => (x.id === demandeEnCours.d.id ? { ...x, statut: "servie", numero_bon: numero, traite_par: profile.nom, date_traitement: today() } : x)) }
          : b))
      : db.boutiques;

    save({ ...db, boutiques, produits, ajustements: [...ajusts, ...db.ajustements] },
      `Ravitaillement ${numero} : ${bq} → ${rav.dest} (${bon.length} article(s), ${total} unité(s))${demandeEnCours ? " — demande servie" : ""}`);
    setDemandeEnCours(null);

    imprimerBonRavitaillement({ numero, date: today(), par: profile.nom, source: bq, destination: rav.dest, lignes: bon }, db);
    setBon([]);
    setAAssocier([]);
    setAssoc({});
    setRav({ dest: rav.dest, categorie: "", produit_id: "", qte: "" });
  };

  // ---- À RÉAPPROVISIONNER (Timo, 10/09/2026) : TOUS les articles de la
  // boutique regardée au seuil ou en dessous — règle pure lib/calculs.js.
  // « Demander ce ravitaillement » pré-remplit la demande au magasin.
  // 26/09/2026 (« 3 ») : la quantité suit aussi le RYTHME des ventes des 30
  // derniers jours, pour tenir la durée réglée dans ⚙ Paramètres ; le seuil
  // reste un plancher.
  const couverture = couvertureStockJours(db);
  // 🔒 LE MATÉRIEL RÉSERVÉ (Timo, 12/10/2026) : les devis « 🔧 Avec
  // installation » payés dont le matériel attend l'achat « 🏗 Chantier »
  // (lib/achatsChantier.js, calculé, rien d'écrit) ; « C a » : la liste à
  // réapprovisionner regarde le DISPONIBLE (stock − réservé).
  const reservesEspace = reservations({ chantiers: chantiersDeLEspaceRegarde(db, profile), ventes: db.ventes });
  const reservesIci = reservesEspace.filter((r) => r.boutique === bq);
  const reserveIci = reserveParProduit(reservesEspace, bq);
  const aReapprovisionner = articlesAReapprovisionner(db, stockActuel, bq, { jours: JOURS_RYTHME_VENTES, couverture, reserves: reserveIci });
  const [panierPreRempli, setPanierPreRempli] = useState(null);
  const demandeRef = useRef(null);
  const demanderCeRavitaillement = () => {
    setPanierPreRempli({ n: (panierPreRempli?.n || 0) + 1, lignes: aReapprovisionner.map(({ p, manque }) => ({ nom: p.nom, categorie: p.categorie || "", qte: manque })) });
    setTimeout(() => montrerALecran(demandeRef.current), 50);
  };
  const exporterAReapprovisionner = () => exportCSV("a_reapprovisionner", ["Boutique", "Article", "Catégorie", "Fournisseur", "Disponible", "Réservé chantier", "Seuil", "Stock à atteindre", `Vendu sur ${JOURS_RYTHME_VENTES} j`, "Tient encore (jours)", "À commander"],
    aReapprovisionner.map(({ p, actuel, reserve, seuil, niveau, vendu, tientJours, manque }) => [p.boutique, p.nom, p.categorie || "", p.fournisseur || "", actuel, reserve || "", seuil, niveau > seuil ? niveau : "", vendu, tientJours ?? "", manque]), bq);
  // Le cadre « 🔒 Matériel réservé » : un article par ligne (réservations qui
  // comptent), puis les chantiers réceptionnés dont du matériel n'est jamais
  // sorti du stock (en rouge, 30 jours).
  const lignesReservees = (() => {
    const parArticle = new Map();
    reservesIci.filter((r) => r.compte).forEach((r) => r.lignes.forEach((l) => {
      const x = parArticle.get(l.produit_id) || { produit_id: l.produit_id, article: l.article, reserve: 0, pour: [] };
      x.reserve += l.reste;
      x.pour.push({ chantier: r.chantier, qte: l.reste, payeLe: r.payeLe, termine: r.termine });
      parArticle.set(l.produit_id, x);
    }));
    return [...parArticle.values()].map((x) => {
      const p = db.produits.find((y) => y.id === x.produit_id);
      const enStock = p ? stockActuel(db, p) : 0;
      return { ...x, nom: p?.nom || x.article, enStock, disponible: enStock - x.reserve };
    }).sort((a, b) => a.disponible - b.disponible || a.nom.localeCompare(b.nom, "fr", { sensitivity: "base" }));
  })();
  const receptionnesNonSortis = reservesIci.filter((r) => r.receptionne);

  // ---- CÔTÉ MAGASIN : demandes reçues + alertes des boutiques ----
  const demandesRecues = estMagasin ? demandesEnAttente(db, profile) : [];
  const alertesDesBoutiques = estMagasin ? alertesBoutiques(db, stockActuel, profile) : [];

  // Charge une demande dans le bon de ravitaillement en préparation.
  // La correspondance des noms est SOUPLE (accents, pluriel, espaces, casse).
  // Ce qui ne peut pas être associé automatiquement est proposé à la main.
  const preparerDepuisDemande = (dm) => {
    const monStock = db.produits.filter((x) => x.boutique === bq);
    const lignes = [];
    const aAssocier = [];
    dm.d.lignes.forEach((l) => {
      const p = trouverArticle(monStock, l.nom);
      if (!p) { aAssocier.push({ ...l, raison: "nom inconnu dans votre magasin" }); return; }
      const dispo = stockActuel(db, p);
      if (dispo <= 0) { aAssocier.push({ ...l, raison: `« ${p.nom} » est à 0 en stock` }); return; }
      lignes.push({ produit_id: p.id, nom: p.nom, categorie: p.categorie, qte: Math.min(Number(l.qte), dispo) });
    });
    setRav((r) => ({ ...r, dest: dm.boutique, categorie: "", produit_id: "", qte: "" }));
    setBon(lignes);
    setDemandeEnCours(dm);
    setAAssocier(aAssocier);
  };

  const [demandeEnCours, setDemandeEnCours] = useState(null);
  const [aAssocier, setAAssocier] = useState([]);   // lignes demandées non reconnues
  const [assoc, setAssoc] = useState({});           // index de ligne -> id de l'article du magasin

  // Le magasinier dit lui-même : « ce qu'ils appellent X, chez moi c'est Y »
  const associerLigne = (i, l) => {
    const p = db.produits.find((x) => x.id === assoc[i]);
    if (!p) { uAlert("Choisissez l'article correspondant dans votre magasin."); return; }
    const dispo = stockActuel(db, p) - dejaAuBon(p.id);
    if (dispo <= 0) { uAlert(`« ${p.nom} » n'a plus de stock disponible.`); return; }
    const q = Math.min(Number(l.qte), dispo);
    setBon((b) => [...b, { produit_id: p.id, nom: p.nom, categorie: p.categorie, qte: q }]);
    setAAssocier((a) => a.filter((_, j) => j !== i));
    setAssoc((a) => { const c = { ...a }; delete c[i]; return c; });
    if (q < Number(l.qte)) uAlert(`Stock limité : ${q} unité(s) ajoutée(s) au lieu de ${l.qte}.`);
  };

  const refuserDemande = async (dm) => {
    if (refuserSaufRoles(profile, ROLES_STOCK, "Refuser une demande de ravitaillement")) return;
    if (bloquerSiLecture(db, profile)) return;
    const motif = await uPrompt(`Motif du refus (visible par ${dm.boutique}) :`, "Rupture de stock");
    if (motif === null) return;
    save({
      ...db,
      boutiques: db.boutiques.map((b) => (b.nom === dm.boutique
        ? { ...b, demandes: demandesDe(b).map((x) => (x.id === dm.d.id ? { ...x, statut: "refusee", motif: motif.trim(), traite_par: profile.nom, date_traitement: today() } : x)) }
        : b))
    }, `Demande de ${dm.boutique} refusée : ${motif.trim()} (par ${profile.nom})`);
  };

  // ---- INVENTAIRE PHYSIQUE ----
  // On compte réellement les articles, l'app calcule l'écart et génère les ajustements.
  const [inv, setInv] = useState(null); // null = fermé, sinon { comptes: { [id]: "12" } }

  const ouvrirInventaire = () => {
    if (refuserSaufRoles(profile, ROLES_STOCK, "Faire l'inventaire")) return;
    if (bloquerSiLecture(db, profile)) return;
    const liste0 = db.produits.filter((p) => p.boutique === bq);
    if (!liste0.length) { uAlert("Aucun article à inventorier sur ce site."); return; }
    setInv({ comptes: {} });
  };

  const ecartsInventaire = () => {
    if (!inv) return [];
    return db.produits.filter((p) => p.boutique === bq)
      .map((p) => {
        const brut = inv.comptes[p.id];
        if (brut === undefined || brut === "") return null;
        const theorique = stockActuel(db, p);
        const compte = Number(brut);
        return { p, theorique, compte, ecart: compte - theorique };
      })
      .filter(Boolean);
  };

  const validerInventaire = async () => {
    if (refuserSaufRoles(profile, ROLES_STOCK, "Valider l'inventaire")) return;
    if (bloquerSiLecture(db, profile)) return;
    const lignes = ecartsInventaire();
    if (!lignes.length) { uAlert("Saisissez au moins une quantité comptée."); return; }
    const ecarts = lignes.filter((l) => l.ecart !== 0);
    const manquants = ecarts.filter((l) => l.ecart < 0);
    const excedents = ecarts.filter((l) => l.ecart > 0);
    const valeurEcart = ecarts.reduce((s, l) => s + l.ecart * Number(l.p.prix_achat || 0), 0);

    if (!ecarts.length) {
      if (await uConfirm(`✅ Aucun écart sur les ${lignes.length} article(s) comptés.\n\nEnregistrer quand même l'inventaire dans l'historique ?`)) {
        save({ ...db }, `Inventaire ${bq} : ${lignes.length} article(s) comptés, aucun écart (par ${profile.nom})`);
      }
      setInv(null);
      return;
    }

    const resume = ecarts.slice(0, 8).map((l) => `• ${l.p.nom} : théorique ${l.theorique}, compté ${l.compte} (${l.ecart > 0 ? "+" : ""}${l.ecart})`).join("\n");
    if (!await uConfirm(
      `📋 INVENTAIRE — ${bq}\n\n${lignes.length} article(s) comptés, ${ecarts.length} écart(s) :\n${manquants.length} manquant(s), ${excedents.length} excédent(s)\nValeur de l'écart : ${fmt(valeurEcart)}\n\n${resume}${ecarts.length > 8 ? `\n… et ${ecarts.length - 8} autre(s)` : ""}\n\nValider ? Le stock sera aligné sur le comptage (ajustements définitifs).`
    )) return;

    const ref = uid();
    const ajusts = ecarts.map((l) => ({
      id: uid(), date: today(), produit_id: l.p.id, boutique: bq, qte: l.ecart,
      motif: `Inventaire du ${dFR(today())} (théorique ${l.theorique} → compté ${l.compte})`,
      par: profile.nom, ref, type: "inventaire",
    }));
    save({ ...db, ajustements: [...ajusts, ...db.ajustements] },
      `Inventaire ${bq} : ${lignes.length} comptés, ${ecarts.length} écart(s), valeur ${fmt(valeurEcart)} (par ${profile.nom})`);
    setInv(null);
    uAlert(`✅ Inventaire validé. ${ecarts.length} ajustement(s) enregistré(s).`);
  };

  // Historique des ravitaillements (reconstruit à partir des ajustements)
  const historiqueRav = (() => {
    const groupes = {};
    (db.ajustements || []).filter((a) => a.type === "ravitaillement" && a.qte < 0 && a.boutique === bq).forEach((a) => {
      const m = String(a.motif || "").match(/^Ravitaillement (\S+) → (.+)$/);
      if (!m) return;
      const cle = a.ref || m[1];
      if (!groupes[cle]) groupes[cle] = { numero: m[1], dest: m[2], date: a.date, par: a.par, articles: 0, unites: 0 };
      groupes[cle].articles += 1;
      groupes[cle].unites += Math.abs(Number(a.qte));
    });
    return Object.values(groupes).sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 15);
  })();


  // Les champs corrigeables, avec leur nom en clair pour le journal.
  // « nombre » et « texte » ne servent qu'à comparer proprement : sur une
  // vieille fiche, un champ jamais renseigné vaut tantôt vide, tantôt
  // absent — sans cette distinction, on annoncerait des changements qui
  // n'en sont pas.
  const CHAMPS_CORRIGEABLES = [
    ["nom", "Nom", "texte"],
    ["fournisseur", "Fournisseur", "texte"],
    ["domaine", "Domaine", "texte"],
    ["categorie", "Catégorie", "texte"],
    ["code", "Code-barres", "texte"],
    // ⚠ LE QUATRIÈME MOT EST L'UNITÉ, et « F » est réservé à L'ARGENT
    // (défaut trouvé par Timo, 20/09/2026 : « Débit max : 0 F → 2 F » pour
    // 1,5 m³/h saisi — fausse unité ET arrondi au franc). Une mesure passe
    // par `nombreFr`, qui garde les décimales.
    ["tension", "Tension", "nombre", "V"],
    ["initial", "Quantité initiale", "nombre", ""],
    ["seuil", "Seuil d'alerte", "nombre", ""],
    ["stock_cible", "Stock à atteindre", "nombre", ""],
    ["prix_achat", "Prix d'achat", "nombre", "F"],
    ["prix_vente", "Prix de vente", "nombre", "F"],
    ["garantie_boutique", "Garantie boutique", "texte"],
    ["garantie_fabricant", "Garantie fabricant", "texte"],
    ["conditions_garantie", "Conditions de garantie", "texte"],
    ["puissance_kw", "Puissance", "nombre", "kW"],
    ["profondeur_max_m", "Profondeur max", "nombre", "m"],
    ["debit_max_m3h", "Débit max", "nombre", "m\u00b3/h"],
    ["hybride", "Hybride (solaire + secteur)", "case"],
    ["triphase", "Triphasé", "case"],
    ["parallele", "Supporte la mise en parallèle", "case"],
    ["fiche_technique", "Fiche technique", "texte"],
    ["notes", "Notes internes", "texte"],
    ["note_assistant", "Ce que l'assistant dit aux clients", "texte"],
  ];

  // ⚠ Les prix et la quantité initiale touchent à l'argent et au stock :
  // ils restent réservés à l'administrateur, comme la suppression. Un
  // vendeur peut corriger une faute de frappe, pas rectifier un prix de
  // vente sans que personne ne le voie.
  const peutCorrigerLArgent = profile.role === "admin";
  const CHAMPS_ARGENT = ["initial", "prix_achat", "prix_vente"];
  const argentVerrouille = !!enEdition && !peutCorrigerLArgent;

  const articleCorrige = enEdition ? db.produits.find((x) => x.id === enEdition) : null;


  const corriger = (p) => {
    if (bloquerSiLecture(db, profile)) return;
    setEnEdition(p.id);
    setF({
      nom: p.nom || "", domaine: p.domaine || "", categorie: p.categorie || "",
      fournisseur: p.fournisseur || "", initial: p.initial ?? "", seuil: p.seuil ?? "", stock_cible: p.stock_cible || "",
      prix_achat: p.prix_achat ?? "", prix_vente: p.prix_vente ?? "", code: p.code || "",
      tension: p.tension ?? "", garantie_boutique: p.garantie_boutique || "",
      garantie_fabricant: p.garantie_fabricant || "", conditions_garantie: p.conditions_garantie || "",
      fiche_technique: p.fiche_technique || "", notes: p.notes || "", note_assistant: p.note_assistant || "",
      puissance_kw: p.puissance_kw || "", profondeur_max_m: p.profondeur_max_m || "",
      debit_max_m3h: p.debit_max_m3h || "", hybride: !!p.hybride,
      triphase: !!p.triphase, parallele: !!p.parallele,
    });
    // Le volet des garanties s'ouvre tout seul s'il contient déjà quelque
    // chose : sinon on corrigerait à l'aveugle un champ qu'on ne voit pas.
    if (p.garantie_boutique || p.garantie_fabricant || p.conditions_garantie || p.fiche_technique || p.notes || p.note_assistant) {
      setAutresInfosOuvert(true);
    }
    montrerALecran(formulaireRef.current, "center");
  };

  const annulerCorrection = () => {
    setEnEdition(null);
    setNouvelArticleOuvert(false);
    setF({ nom: "", domaine: f.domaine, categorie: "", fournisseur: "", initial: "", seuil: "", stock_cible: "", prix_achat: "", prix_vente: "", code: "", tension: "", puissance_kw: "", profondeur_max_m: "", debit_max_m3h: "", hybride: false, triphase: false, parallele: false, garantie_boutique: "", garantie_fabricant: "", conditions_garantie: "", fiche_technique: "", notes: "", note_assistant: "" });
  };

  const enregistrerCorrection = async () => {
    if (bloquerSiLecture(db, profile)) return;
    // ⚠ On retrouve l'article par son identifiant, jamais par son nom ni par
    // la boutique affichée : l'onglet a pu changer depuis l'ouverture du
    // formulaire, et corriger l'article d'une autre boutique serait pire que
    // le défaut qu'on répare.
    const avant = db.produits.find((x) => x.id === enEdition);
    if (!avant) { uAlert("Cet article n'existe plus."); annulerCorrection(); return; }
    if (!f.nom.trim()) { uAlert("Le nom ne peut pas être vide."); return; }
    { const refus = critiqueStockCible(f.seuil, f.stock_cible); if (refus) { uAlert(refus); return; } }

    const apres = {
      ...avant,
      nom: f.nom.trim(),
      domaine: f.domaine || "",
      categorie: (f.categorie || "").trim(),
      fournisseur: f.fournisseur || "",
      seuil: Number(f.seuil || 0),
      stock_cible: Number(f.stock_cible || 0) || "",
      code: (f.code || "").trim(),
      tension: f.tension ? Number(f.tension) : "",
      garantie_boutique: (f.garantie_boutique || "").trim(),
      garantie_fabricant: (f.garantie_fabricant || "").trim(),
      conditions_garantie: (f.conditions_garantie || "").trim(),
      fiche_technique: (f.fiche_technique || "").trim(),
      notes: (f.notes || "").trim(),
      // 🤖 Ce que l'assistant WhatsApp peut dire (25/09/2026) — recopié ici,
      // sinon la correction le perdrait (leçon des pompes, 20/09).
      note_assistant: (f.note_assistant || "").trim(),
      // ⚠ LES QUATRE RENSEIGNEMENTS DE LA POMPE (défaut trouvé par Timo,
      // 20/09/2026, capture : il saisit 0,4 kW / 95 m / 1,5 m³/h et SEULE la
      // tension s'affichait dans 📦 Stocks et dans 💰 Ventes). Ils étaient
      // bien dans le formulaire, bien relus à l'ouverture — mais la
      // correction ne les recopiait PAS ici : ils repartaient avec `avant`,
      // c'est-à-dire vides. `tension`, elle, y était depuis toujours : d'où
      // le « rien que la tension ». **Un champ qu'on saisit et qui ne
      // s'enregistre pas est pire qu'un champ absent.**
      puissance_kw: f.puissance_kw ? Number(f.puissance_kw) : "",
      profondeur_max_m: f.profondeur_max_m ? Number(f.profondeur_max_m) : "",
      debit_max_m3h: f.debit_max_m3h ? Number(f.debit_max_m3h) : "",
      hybride: !!f.hybride,
      // ⚡ Les deux cases d'un convertisseur (23/10/2026) — recopiées ici,
      // sinon la correction les perdrait (leçon des pompes).
      triphase: !!f.triphase,
      parallele: !!f.parallele,
      // ⚠ « entrees » n'est PAS dans ce formulaire : il se nourrit des
      // réceptions (+ Entrée). L'écraser ici effacerait tout le
      // ravitaillement de l'article.
    };
    if (peutCorrigerLArgent) {
      apres.initial = Number(f.initial || 0);
      apres.prix_achat = Number(f.prix_achat || 0);
      apres.prix_vente = Number(f.prix_vente || 0);
    }

    const memeValeur = (a, b, genre) => genre === "case"
      ? !!a === !!b
      : genre === "nombre"
        ? Number(a || 0) === Number(b || 0)
        : String(a ?? "").trim() === String(b ?? "").trim();
    const lisible = (v, genre, unite) => genre === "case"
      ? (v ? "Oui" : "Non")
      : genre === "nombre"
        ? (unite === "F" ? fmt(Number(v || 0)) : nombreFr(Number(v || 0), unite))
        : (String(v ?? "").trim() || "—");
    const changements = CHAMPS_CORRIGEABLES
      .filter(([cle, , genre]) => !memeValeur(avant[cle], apres[cle], genre))
      .map(([cle, libelle, genre, unite]) => ({
        cle, libelle,
        de: lisible(avant[cle], genre, unite),
        vers: lisible(apres[cle], genre, unite),
      }));
    if (!changements.length) { uAlert("Rien n'a été modifié."); return; }

    const touche = (cle) => changements.some((c) => c.cle === cle);
    const avertissements = [];
    if (touche("nom")) {
      avertissements.push("• Le stock, les ventes et les ajustements de cet article SUIVENT la fiche : rien n'est perdu.");
      avertissements.push("• En revanche les ventes déjà enregistrées gardent l'ancien nom écrit sur le reçu (un document passé ne se réécrit pas). Le classement des meilleures ventes affichera donc l'ancien et le nouveau nom séparément pendant un temps.");
    }
    if (touche("initial")) {
      const ecart = Number(apres.initial || 0) - Number(avant.initial || 0);
      avertissements.push(`• Le stock actuel passera de ${stockActuel(db, avant)} à ${stockActuel(db, avant) + ecart}.`);
    }
    if (touche("prix_achat")) {
      avertissements.push("• Les marges des ventes DÉJÀ enregistrées seront recalculées avec le nouveau prix d'achat (l'écran Rentabilité changera).");
    }

    const recap = changements.map((c) => `• ${c.libelle} : ${c.de} → ${c.vers}`).join("\n");
    const ok = await uConfirm(
      `Corriger « ${avant.nom} » (${avant.boutique}) ?\n\n${recap}` +
      (avertissements.length ? `\n\nÀ SAVOIR :\n${avertissements.join("\n")}` : "")
    );
    if (!ok) return;

    save({ ...db, produits: db.produits.map((x) => (x.id === avant.id ? apres : x)) },
      `Correction de l'article « ${avant.nom} » — ${avant.boutique} : ${changements.map((c) => `${c.libelle} ${c.de} → ${c.vers}`).join(" ; ")} (par ${profile.nom})`);
    annulerCorrection();
    uAlert("Article corrigé.");
  };

  // ⚠ DEMANDE TIMO (25/08/2026), PUIS CORRIGÉE PAR LUI LE MÊME JOUR.
  //
  // Premier essai (2.100.88) : une question à l'ajout, « cet article existe
  // déjà dans une autre boutique, est-ce bien la bonne ? ». Timo l'a rejetée,
  // et il a raison : ses boutiques VENDENT LES MÊMES ÉQUIPEMENTS. L'article
  // déjà présent ailleurs est donc le cas NORMAL, pas l'anomalie. Une alerte
  // qui se déclenche sur le cas normal n'apprend rien — pire, elle habitue à
  // cliquer OK sans lire, ce qui détruit la valeur de toutes les autres.
  //
  // Sa proposition, retenue : « lorsqu'on tape le nom de l'article, s'il est
  // déjà enregistré ailleurs, proposer la présélection de l'article ». On ne
  // pose plus de question, on RÉPOND : la fiche existante est proposée, et un
  // clic remplit tout — fournisseur, domaine, catégorie, prix, garanties.
  // Le geste devient plus rapide qu'avant, et les noms comme les prix restent
  // cohérents d'une boutique à l'autre.
  const [suggestionsMasquees, setSuggestionsMasquees] = useState(false);

  const suggestions = (enEdition || suggestionsMasquees)
    ? []
    : articlesSimilaires(db, profile, bq, f.nom);

  // ⚠ RELEVÉ PAR TIMO (02/09/2026) : « si j'ai présélectionné et j'ai
  // modifié, il devrait AJOUTER — on ne corrige que si on a cliqué
  // ✏️ Corriger sur la fiche ». Ma première version ouvrait la correction
  // quand l'article existait déjà dans la boutique en cours ; il s'en
  // servait en fait comme MODÈLE (préremplir, changer le nom, créer une
  // variante) et l'enregistrement corrigeait la fiche d'origine à son insu.
  // Le clic remplit donc TOUJOURS le formulaire d'ajout, d'où qu'il vienne.
  // La fiche en double (même nom, même boutique — le stock coupé en deux)
  // reste impossible : c'est « Ajouter » qui la refuse, en expliquant.
  const choisirSuggestion = (a) => reprendreArticle(a);

  // L'article que le nom tapé désigne DÉJÀ dans cette boutique, s'il existe.
  const dejaDansCetteBoutique = !enEdition && f.nom
    ? (db.produits || []).find((p) => p.boutique === bq && normNom(p.nom) === normNom(f.nom))
    : null;

  // Un clic = toute la fiche reprise, SAUF la quantité initiale : elle est
  // propre à chaque boutique et reste à saisir.
  const reprendreArticle = (a) => {
    setF({
      ...f,
      nom: a.nom,
      domaine: a.domaine || "",
      categorie: a.categorie || "",
      fournisseur: a.fournisseur || "",
      seuil: a.seuil ?? "",
      stock_cible: a.stock_cible || "",
      prix_achat: a.prix_achat ?? "",
      prix_vente: a.prix_vente ?? "",
      code: a.code || "",
      tension: a.tension ?? "",
      garantie_boutique: a.garantie_boutique || "",
      garantie_fabricant: a.garantie_fabricant || "",
      conditions_garantie: a.conditions_garantie || "",
      fiche_technique: a.fiche_technique || "",
      notes: a.notes || "",
      note_assistant: a.note_assistant || "",
    });
    setSuggestionsMasquees(true);
  };

  const ajouter = async () => {
    if (bloquerSiLecture(db, profile)) return;
    if (!f.nom) { uAlert("Veuillez saisir un nom d'article."); return; }
    { const refus = critiqueStockCible(f.seuil, f.stock_cible); if (refus) { uAlert(refus); return; } }
    // ⚠ Jamais deux fiches pour le même article dans la même boutique : le
    // stock serait coupé en deux et les quantités ne voudraient plus rien
    // dire. Pour modifier la fiche existante : ✏️ Corriger. Pour une
    // variante : un nom différent.
    if (dejaDansCetteBoutique) {
      uAlert(`« ${dejaDansCetteBoutique.nom} » existe déjà dans ${bq}.\n\nPour modifier sa fiche, utilisez ✏️ Corriger dans la liste ci-dessous. Pour créer un article différent, changez son nom.`);
      return;
    }
    save({ ...db, produits: [...db.produits, { id: uid(), boutique: bq, nom: f.nom, domaine: f.domaine || "", categorie: f.categorie || "Autre", fournisseur: f.fournisseur || "", initial: Number(f.initial || 0), entrees: 0, seuil: Number(f.seuil || 0), ...(Number(f.stock_cible) > 0 ? { stock_cible: Number(f.stock_cible) } : {}), prix_achat: Number(f.prix_achat || 0), prix_vente: Number(f.prix_vente || 0), code: (f.code || "").trim(), tension: f.tension ? Number(f.tension) : "",
      puissance_kw: f.puissance_kw ? Number(f.puissance_kw) : "", profondeur_max_m: f.profondeur_max_m ? Number(f.profondeur_max_m) : "",
      debit_max_m3h: f.debit_max_m3h ? Number(f.debit_max_m3h) : "", ...(f.hybride ? { hybride: true } : {}), ...(f.triphase ? { triphase: true } : {}), ...(f.parallele ? { parallele: true } : {}), garantie_boutique: (f.garantie_boutique || "").trim(), garantie_fabricant: (f.garantie_fabricant || "").trim(), conditions_garantie: (f.conditions_garantie || "").trim(), fiche_technique: (f.fiche_technique || "").trim(), notes: (f.notes || "").trim(), note_assistant: (f.note_assistant || "").trim() }] }, `Nouvel article « ${f.nom} » — ${bq}${f.fournisseur ? ` (fournisseur : ${f.fournisseur})` : ""}`);
    setF({ nom: "", domaine: f.domaine, categorie: "", fournisseur: "", initial: "", seuil: "", stock_cible: "", prix_achat: "", prix_vente: "", code: "", tension: "", puissance_kw: "", profondeur_max_m: "", debit_max_m3h: "", hybride: false, triphase: false, parallele: false, garantie_boutique: "", garantie_fabricant: "", conditions_garantie: "", fiche_technique: "", notes: "", note_assistant: "" });
    setNouvelArticleOuvert(false);
    uAlert("Article ajouté !");
  };

  // ⚠ Cloisonnement : les fournisseurs sont séparés entre formation et réel
  // (demande Timo, 19/08/2026). Les deux listes de cet écran doivent donc
  // proposer les mêmes que l'onglet Fournisseurs, pas la table brute.
  const espaceStock = espaceDuCompte(db, profile);
  const fournisseursVisibles = (db.fournisseurs || [])
    .filter((x) => espaceStock === undefined || !!x.formation === espaceStock);

  // Changer le fournisseur d'un article existant
  const changerFournisseur = async (p) => {
    if (bloquerSiLecture(db, profile)) return;
    const noms = fournisseursVisibles.map((x) => x.nom);
    if (!noms.length) { uAlert("Aucun fournisseur enregistré. Créez-le d'abord dans l'onglet 🚚 Fournisseurs."); return; }
    const v = await uPrompt(`Fournisseur de « ${p.nom} » ?\n\nFournisseurs enregistrés :\n${noms.join("\n")}\n\n(laisser vide pour retirer le fournisseur)`, p.fournisseur || "");
    if (v === null) return;
    const nom = v.trim();
    if (nom && !noms.some((n) => n.toLowerCase() === nom.toLowerCase())) { uAlert("Ce fournisseur n'existe pas. Créez-le d'abord dans 🚚 Fournisseurs."); return; }
    const exact = noms.find((n) => n.toLowerCase() === nom.toLowerCase()) || "";
    save({ ...db, produits: db.produits.map((x) => (x.id === p.id ? { ...x, fournisseur: exact } : x)) },
      exact ? `Fournisseur de « ${p.nom} » : ${exact}` : `Fournisseur retiré de « ${p.nom} »`);
  };

  // ---- IMPORTATION D'ARTICLES (fichier Excel ou texte collé) ----
  // ⚠ Demande Timo (03/09/2026) : le domaine et le fournisseur manquaient à
  // l'importation, et il voulait pouvoir importer un fichier Excel — « une
  // feuille par boutique ». Toute la règle (colonnes, garde-fous, récap) vit
  // dans lib/importStock.js, PURE, rejouée par le banc. Ici : la fenêtre, le
  // choix du fichier, la confirmation, l'enregistrement.
  const fichierImportRef = useRef(null);

  const finaliserImport = async (lignes, origine) => {
    const { enregistrements, colonnesInconnues } = enregistrementsDepuisLignes(lignes);
    if (!enregistrements.length) { uAlert(`Rien à importer : ${origine} ne contient aucune ligne d'article.`); return; }
    const resultat = analyserImport(db, bq, enregistrements);
    if (colonnesInconnues.length) resultat.avertissements.unshift(`Colonne(s) non reconnue(s), ignorée(s) : ${colonnesInconnues.join(", ")}`);
    if (resultat.nouveaux.length === 0) {
      uAlert("Aucun article valide à importer.\n\n" + resultat.erreurs.join("\n"));
      return;
    }
    // Les lignes refusées sont NOMMÉES : « 3 erreurs ignorées » ne dit pas
    // lesquelles, et on découvrait le manque des semaines plus tard, au moment
    // de vendre.
    if (!await uConfirm(resumeImport(bq, resultat))) return;
    const nouveaux = resultat.nouveaux.map((n) => ({ id: uid(), ...n }));
    save({ ...db, produits: [...db.produits, ...nouveaux] }, `Import de ${nouveaux.length} articles — ${bq}${origine ? ` (${origine})` : ""}`);
    uAlert(`✅ ${nouveaux.length} article(s) importé(s) dans ${bq}.${resultat.avertissements.length ? `\n\n${resultat.avertissements.length} réserve(s) — voir le récapitulatif précédent.` : ""}`);
  };

  const importerArticles = async () => {
    if (bloquerSiLecture(db, profile)) return;
    const texte = await uPrompt(
      `Importation dans ${bq}.\n\nCollez les articles (un par ligne), dans cet ordre :\n${COLONNES_IMPORT.join(", ")}\n\nExemple :\n${EXEMPLE_IMPORT.join(", ")}\n\n(Un copier-coller depuis Excel marche aussi. Laissez vide entre deux virgules ce que vous ne connaissez pas.)`
    );
    if (!texte) return;
    await finaliserImport(lignesDepuisTexte(texte), "le texte collé");
  };

  // ⚠ Mode « Entrées de stock » (Timo, 03/09/2026) : la marchandise reçue
  // pour des articles EXISTANTS — Nom, Quantité reçue, Prix d'achat
  // (facultatif). Même geste que le bouton « Entrée » d'une fiche, en une
  // fois pour tout le ravitaillement. Le journal garde une ligne PAR article.
  const finaliserEntrees = async (lignes, origine) => {
    const { enregistrements, colonnesInconnues } = enregistrementsDepuisLignes(lignes, MODES_IMPORT.entrees);
    if (!enregistrements.length) { uAlert(`Rien à enregistrer : ${origine} ne contient aucune ligne.`); return; }
    const resultat = analyserEntrees(db, bq, enregistrements);
    if (colonnesInconnues.length) resultat.avertissements.unshift(`Colonne(s) non reconnue(s), ignorée(s) : ${colonnesInconnues.join(", ")}`);
    // ⚠ Corriger un prix d'achat est réservé à l'administrateur (décision
    // Timo, 04/09/2026 ; le serveur le refuse aussi). Pour les autres, la
    // colonne « Prix d'achat » du fichier est ignorée — et on le dit.
    if (profile.role !== "admin" && resultat.entrees.some((x) => x.prix_achat)) {
      resultat.entrees = resultat.entrees.map((x) => ({ ...x, prix_achat: null }));
      resultat.avertissements = resultat.avertissements.filter((a) => !/prix d'achat \d/.test(a));
      resultat.avertissements.unshift("Colonne « Prix d'achat » ignorée : corriger un prix est réservé à l'administrateur.");
    }
    if (resultat.entrees.length === 0) {
      uAlert("Aucune entrée valide.\n\n" + resultat.erreurs.join("\n"));
      return;
    }
    if (!await uConfirm(resumeEntrees(bq, resultat))) return;
    const journal = resultat.entrees.map((x) => `Entrée stock +${x.qte} « ${x.nom} »${x.prix_achat ? ` (prix d'achat → ${x.prix_achat})` : ""} — ${bq} (${origine})`).join(" ; ");
    save({ ...db, produits: appliquerEntrees(db.produits, resultat.entrees) }, journal);
    uAlert(`✅ ${resultat.entrees.length} entrée(s) de stock enregistrée(s) dans ${bq}.`);
  };

  const LIBELLES_MODE = ["📦 Nouveaux articles (créer des fiches)", "➕ Entrées de stock (marchandise reçue pour des articles existants)"];
  const choisirMode = async (question) => {
    const choix = await uChoix(question, LIBELLES_MODE);
    if (!choix) return null;
    return choix === LIBELLES_MODE[1] ? MODES_IMPORT.entrees : MODES_IMPORT.articles;
  };

  const importerFichier = async (e) => {
    const fichier = e.target.files?.[0];
    e.target.value = ""; // permet de rechoisir le même fichier après correction
    if (!fichier) return;
    if (bloquerSiLecture(db, profile)) return;
    const mode = await choisirMode(`Que contient « ${fichier.name} » ?`);
    if (!mode) return;
    let lu;
    try { lu = await lireFichierTableur(fichier); }
    catch { uAlert("Ce fichier n'a pas pu être lu. Il doit être un fichier Excel (.xlsx) ou CSV."); return; }
    // ⚠ « Une feuille par boutique » : on ne lit que la première feuille, et
    // on le DIT si le fichier en a plusieurs — sinon on importerait la
    // feuille d'une autre boutique sans s'en rendre compte.
    if (lu.nbFeuilles > 1) {
      if (!await uConfirm(`Ce fichier a ${lu.nbFeuilles} feuilles. Seule la première, « ${lu.feuille} », sera lue — pour ${bq}.\n\nContinuer ?`)) return;
    }
    if (mode === MODES_IMPORT.entrees) await finaliserEntrees(lu.lignes, `fichier ${fichier.name}`);
    else await finaliserImport(lu.lignes, `fichier ${fichier.name}`);
  };

  const telechargerModele = async () => {
    const mode = await choisirMode("Quel modèle Excel voulez-vous ?");
    if (!mode) return;
    await telechargerModeleImport(bq, mode);
  };

  const reappro = async (p) => {
    if (refuserSaufRoles(profile, ROLES_STOCK, "Enregistrer une entrée de stock")) return;
    const s = await uPrompt(`Quantité reçue pour « ${p.nom} » :`);
    const q = Number(s);
    if (!s || isNaN(q) || q <= 0) return;
    save({ ...db, produits: db.produits.map((x) => (x.id === p.id ? { ...x, entrees: Number(x.entrees) + q } : x)) }, `Entrée stock +${q} « ${p.nom} » — ${bq}`);
    uAlert(`${q} ${p.nom} ajoutés au stock !`);
  };

  const ajuster = async (p) => {
    if (refuserSaufRoles(profile, ROLES_STOCK, "Ajuster le stock")) return;
    const s = await uPrompt(`Ajustement d'inventaire pour « ${p.nom} »\nQuantité (+ pour ajouter, − pour retirer, ex : -2) :`);
    const q = Number(s);
    if (!s || isNaN(q) || q === 0) return;
    const motif = await uPrompt("Motif :") || "Ajustement";
    save({ ...db, ajustements: [{ id: uid(), date: today(), produit_id: p.id, boutique: p.boutique, qte: q, motif, par: profile.nom }, ...db.ajustements] }, `Ajustement ${q > 0 ? "+" + q : q} « ${p.nom} » (${motif}) — ${p.boutique}`);
    uAlert("Ajustement enregistré !");
  };

  // ⇄ (Timo, 30/10/2026 : « sur ce bouton, d'abord demande ou envoie ») :
  // ENVOYER = ce qui existait (la boutique qui a le stock pousse, l'autre
  // valide) ; DEMANDER = cette boutique demande l'article à une autre, comme
  // depuis 💰 Ventes mais sans vente — l'autre le sert dans son 🔁 Transfert.
  const CHOIX_ENVOYER = "📤 Envoyer à une autre boutique";
  const CHOIX_DEMANDER = "📨 Demander à une autre boutique";
  const transferer = async (p) => {
    if (refuserSaufRoles(profile, ROLES_STOCK, "Transférer du stock")) return;
    const sens = await uChoix(`« ${p.nom} » — ${bq}\n\nVoulez-vous envoyer cet article à une autre boutique, ou le lui demander ?`, [CHOIX_ENVOYER, CHOIX_DEMANDER]);
    if (!sens) return;
    if (sens === CHOIX_DEMANDER) { await demanderTransfert(p); return; }
    await envoyerTransfert(p);
  };

  const demanderTransfert = async (p) => {
    if (bloquerSiLecture(db, profile)) return;
    if (!autres.length) { uAlert("Aucune autre boutique disponible."); return; }
    const memeArticle = (nomBoutique) => db.produits.find((x) => x.boutique === nomBoutique && normNom(x.nom) === normNom(p.nom));
    const options = autres.map((n) => { const x = memeArticle(n); return `${n} — en stock : ${x ? stockActuel(db, x) : 0}`; });
    const choix = await uChoix(`Demander « ${p.nom} » à quelle boutique ?\n\n(stock actuel affiché pour chacune)`, options);
    if (!choix) return;
    const aupres = autres[options.indexOf(choix)];
    const refus = refusMouvementEntreEspaces(db, bq, aupres);
    if (refus) { uAlert(refus); return; }
    const s = await uPrompt(`Combien de « ${p.nom} » demandez-vous à ${aupres} ?\n(vous en avez ${stockActuel(db, p)})`);
    if (s === null || s === "") return;
    const refusDemande = critiqueDemande({ demandeur: bq, aupres, qte: s });
    if (refusDemande) { uAlert(refusDemande); return; }
    const motif = await uPrompt("Motif (facultatif) :", "");
    if (motif === null) return;
    const q = Number(s);
    if (!await uConfirm(`Demander ${q}× ${p.nom} à ${aupres} ?\n\nRien ne bouge tant que ${aupres} n'a pas validé dans son 🔁 Transfert.`)) return;
    const demande = nouvelleDemandeTransfert({ demandeur: bq, lignes: [{ nom: p.nom, categorie: p.categorie, qte: q }], profile,
      note: `Demandé depuis 📦 Stocks par ${bq}${motif.trim() ? ` — ${motif.trim()}` : ""}.` });
    save(envoyerDemandeTransfert(db, aupres, demande), `Demande de transfert : ${q}× « ${p.nom} » demandé à ${aupres} par ${bq}`);
    uAlert(`✅ Demande envoyée à ${aupres} : ${q}× ${p.nom}.\n\nVous la suivez ici, dans « 📨 Demandes de transfert envoyées ». Le stock arrivera quand ${aupres} l'aura validée.`);
  };

  const envoyerTransfert = async (p) => {
    const dispo = stockActuel(db, p);
    let dest = autres[0];
    if (autres.length > 1) {
      // ⚠ DÉFAUT CORRIGÉ (point 14 de l'audit du 20/08/2026) : il fallait
      // TAPER le nom de la boutique, et la comparaison le passait en
      // MAJUSCULES avant de le chercher dans la liste. Une boutique nommée
      // « Agoè Nord » était donc introuvable — « AGOÈ NORD » n'existe pas.
      // Pire : la ligne suivante écrivait quand même le nom en majuscules,
      // c'est-à-dire une boutique qui n'existe nulle part.
      // On choisit désormais dans une liste : plus rien à taper, plus de
      // faute de casse ni d'accent possible, et le nom retenu est le VRAI.
      dest = await uChoix("Vers quelle boutique ?", autres);
      if (!dest) return;
    }
    if (!dest) { uAlert("Aucune autre boutique disponible."); return; }
    // Deuxième verrou : la liste ci-dessus n'est qu'un affichage.
    const refus = refusMouvementEntreEspaces(db, bq, dest);
    if (refus) { uAlert(refus); return; }
    const s = await uPrompt(`Transfert de « ${p.nom} » : ${bq} → ${dest}\nQuantité (disponible : ${dispo}) :`);
    if (s === null || s === "") return;
    // ⚠ Timo (14/09/2026) : « tant que cette validation n'est pas faite,
    // l'article ne bouge pas ». L'envoi pose une fiche chez la boutique qui
    // reçoit ; c'est SA validation (🔁 Transfert) qui écrit les mouvements.
    // Règle pure lib/transfertsStock.js.
    const refusEnvoi = critiqueEnvoi({ de: bq, vers: dest, qte: s, dispo });
    if (refusEnvoi) { uAlert(refusEnvoi); return; }
    const q = Number(s);
    // 🔒 Le matériel réservé pour une installation (Timo, 12/10/2026) : le
    // transfert empiète-t-il sur ce qu'un chantier a payé ? On avertit, on ne
    // bloque pas — la question est posée à l'ENVOI, par la boutique qui a le stock.
    { const question = avertissementReserve({ panier: [{ produit_id: p.id, qte: q }], produits: db.produits, stock: (x) => stockActuel(db, x), liste: reservesEspace, boutique: bq, geste: "ce transfert" });
      if (question && !await uConfirm(question)) return; }
    const transfert = nouveauTransfertStock({ de: bq, vers: dest, produit: p, qte: q, profile });
    save(envoyerTransfertStock(db, transfert), `Transfert de stock envoyé : ${q} « ${p.nom} » ${bq} → ${dest}, en attente de validation par ${dest}`);
    uAlert(`Transfert envoyé : ${q} ${p.nom} → ${dest}.\n\nEn attente de validation par ${dest} (🔁 Transfert). L'article reste dans le stock de ${bq} jusque-là.`);
  };

  // Les envois de CETTE boutique qui attendent la validation de l'autre.
  const envoisEnAttente = transfertsStockEnvoyes(db, bq);
  const demandesEnvoyees = demandesTransfertEnvoyees(db, bq);
  const annulerDemande = async (d) => {
    if (refuserSaufRoles(profile, ROLES_STOCK, "Annuler une demande de transfert")) return;
    if (bloquerSiLecture(db, profile)) return;
    if (!await uConfirm(`Annuler la demande ${libelleLignes(d)} faite à ${d.aupres} ?`)) return;
    const r = annulerDemandeTransfert(db, d, profile);
    if (r.erreur) { uAlert(r.erreur); return; }
    save(r.db, r.journal);
  };
  const annulerEnvoi = async (t) => {
    if (refuserSaufRoles(profile, ROLES_STOCK, "Annuler un transfert de stock")) return;
    if (bloquerSiLecture(db, profile)) return;
    if (!await uConfirm(`Annuler le transfert ${libelleLignes(t)} → ${t.vers} ?\n\nRien n'a bougé : l'article est toujours chez ${bq}.`)) return;
    const r = annulerTransfertStock(db, t, profile);
    if (r.erreur) { uAlert(r.erreur); return; }
    save(r.db, r.journal);
  };

  const supprimer = async (p) => {
    // Suppression d'un article : ADMINISTRATEUR UNIQUEMENT.
    // Le magasinier et le gérant peuvent entrer du stock et l'ajuster, jamais l'effacer.
    if (profile.role !== "admin") { uAlert("🔒 Seul l'administrateur peut supprimer un article. Vous pouvez ajuster le stock (± Ajuster) en indiquant le motif."); return; }
    if (bloquerSiLecture(db, profile)) return;
    if (stockVendu(db, p.id) > 0) { uAlert("Cet article a des ventes enregistrées : impossible de le supprimer."); return; }
    // 🗑 La corbeille (01/11/2026, « A a, B oui, C oui ») : 30 jours, motif obligatoire.
    const motif = await uPrompt(`Supprimer « ${p.nom} » ?\n\nIl part à la corbeille ${DUREE_CORBEILLE_JOURS} jours : l'administrateur principal pourra le restaurer (⚙ Paramètres → 🗑 Corbeille). Ensuite, il sera effacé définitivement.\n\nMotif de la suppression (obligatoire) :`, "");
    if (motif === null) return;
    if (!String(motif).trim()) { uAlert("Le motif est obligatoire : un article supprimé sans motif ne s'explique à personne."); return; }
    const suite = mettreALaCorbeille(db, "produits", p.id, profile, undefined, motif);
    if (suite === db) return;
    save(suite, `🗑 Article « ${p.nom} » — ${bq} mis à la corbeille — motif : ${String(motif).trim()}`);
  };

  const definirCode = async (p) => {
    const c = await uPrompt(`Code-barres de « ${p.nom} » (scannez dans le champ) :`, p.code || "");
    if (c === null) return;
    save({ ...db, produits: db.produits.map((x) => (x.id === p.id ? { ...x, code: c.trim() } : x)) }, `Code-barres « ${p.nom} » : ${c.trim() || "retiré"} — ${bq}`);
  };

  // Étiquette imprimable avec code-barres RÉEL (scannable), généré à la
  // demande — jamais automatiquement à la création de l'article. Un
  // article garde TOUJOURS le même code, quelle que soit la quantité en
  // stock : ce n'est pas un numéro de série par exemplaire, juste
  // l'identifiant du modèle (comme sur l'emballage en magasin). Si le
  // produit a déjà un code, on le réutilise tel quel sans y toucher.
  const imprimerEtiquette = async (p) => {
    let code = (p.code || "").trim();
    if (!code) {
      code = ("ART" + p.id).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
      save({ ...db, produits: db.produits.map((x) => (x.id === p.id ? { ...x, code } : x)) }, `Code-barres généré pour « ${p.nom} » : ${code} — ${bq}`);
    }
    // ⚠ GARDE-FOU AJOUTÉ AVEC LE FORMAT 60 mm (25/08/2026). La largeur de
    // l'étiquette décide de la finesse des barres : le code s'étale sur toute
    // la largeur, donc plus il a de caractères, plus chaque barre est fine.
    // Mesuré : 0,342 mm à 12 caractères (bon), 0,224 mm à 20 (le scanner
    // commence à refuser). Rien dans l'écran ne le disait — on imprimait un
    // rouleau entier avant de s'en apercevoir au premier scan.
    const barre = largeurBarreMm(code);
    if (barre < BARRE_LA_PLUS_FINE_MM) {
      const ok = await uConfirm(
        `⚠ Ce code fait ${code.length} caractères.\n\n` +
        `Sur une étiquette de 60 mm, ses barres ne feront que ${barre.toFixed(2)} mm — en dessous de ${BARRE_LA_PLUS_FINE_MM} mm, ` +
        `un lecteur ordinaire commence à refuser, surtout sur papier ordinaire.\n\n` +
        `Un code de ${LONGUEUR_MAX_CODE} caractères ou moins se lit sans difficulté. ` +
        `Vous pouvez le raccourcir avec le bouton « Code ».\n\nImprimer quand même ?`
      );
      if (!ok) return;
    }
    if (!imprimerEtiquetteProduit({ ...p, code })) uAlert("Impossible de générer ce code-barres (caractères non pris en charge).");
  };

  const liste = db.produits.filter((p) => p.boutique === bq);
  // Filtres d'affichage du tableau (catégories cliquables + recherche par
  // nom + fenêtre limitée à 7 lignes) — même mécanique déjà éprouvée que
  // l'écran Utilisateurs. N'affecte QUE l'affichage : l'inventaire et les
  // autres opérations continuent d'utiliser la liste complète de la
  // boutique, jamais ce sous-ensemble filtré/limité.
  // Capture Timo (13/09/2026) : « les catégories sont affichées en totalité,
  // ce n'est plus esthétique… sur la même ligne entre la boutique et Faire
  // l'inventaire, une liste Catégorie, classée par ordre alphabétique, mais
  // tout afficher par défaut ». Plus de mur de pastilles : UNE liste
  // déroulante, « Toutes » d'office, ordre alphabétique français (accents
  // et majuscules sans effet : « éclairage » entre « disjoncteur » et
  // « etiquetteuse », pas à la fin).
  const [categorieActive, setCategorieActive] = useState("");
  const [rechercheStock, setRechercheStock] = useState("");
  const categoriesPresentes = [...new Set(liste.map((p) => p.categorie || "Autre"))].sort((a, b) => a.localeCompare(b, "fr", { sensitivity: "base" }));
  const nbParCategorie = Object.fromEntries(categoriesPresentes.map((c) => [c, liste.filter((p) => (p.categorie || "Autre") === c).length]));
  const qStock = rechercheStock.trim().toLowerCase();
  const enRechercheStock = qStock.length > 0;
  // "" = Toutes (par défaut) ; une catégorie disparue de la boutique = Toutes.
  const categorieAffichee = categorieActive && categoriesPresentes.includes(categorieActive) ? categorieActive : "";
  const listeAffichee = enRechercheStock
    ? liste.filter((p) => correspond(`${p.nom} ${p.code || ""}`, qStock))
    : (categorieAffichee ? liste.filter((p) => (p.categorie || "Autre") === categorieAffichee) : liste);
  const mouvements = (db.ajustements || []).filter((a) => a.boutique === bq).slice(0, 20);
  const nomProduit = (pid) => db.produits.find((p) => p.id === pid)?.nom || "?";

  // ⚠ Cloisonnement : aucune boutique de l'espace du compte connecté —
  // on n'affiche PAS le formulaire, plutôt que de le laisser écrire dans la
  // boutique de repli (voir boutiqueParDefaut dans lib/calculs.js).
  if (!bq) return <AucuneBoutique formation={estCompteFormation(db, profile)} />;
  // L'import se voit formulaire fermé (à côté de « ➕ Nouvel article ») comme
  // ouvert : écrit UNE fois, posé à l'un des deux endroits.
  const boutonsImport = (
    <>
      <button onClick={() => fichierImportRef.current?.click()} className="px-5 py-2 rounded-lg bg-blue-600 text-white font-bold text-sm hover:bg-blue-700">📥 Importer un fichier Excel</button>
      <input ref={fichierImportRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={(e) => importerFichier(e)} />
      <button onClick={() => telechargerModele()} className="px-4 py-2 rounded-lg border border-blue-300 text-blue-800 text-sm font-semibold hover:bg-blue-50">📄 Modèle Excel</button>
      <button onClick={() => importerArticles()} className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-600 hover:bg-slate-50">📋 Coller du texte</button>
    </>
  );

  // 📖 Les gestes d'un article (charte « carnet »). Rien ne change dans ce qu'ils font ni dans qui y a droit.
  const gestesArticle = (p) => ({
    entree: <BoutonGeste data-geste-entree icone="➕" nom="Entrée" teinte="vert" titre="+ Entrée — ce qui arrive en stock" onClick={() => reappro(p)} />,
    ajuster: <BoutonGeste icone="±" nom="Ajuster le stock" titre="± Ajuster le stock" onClick={() => ajuster(p)} />,
    transferer: <BoutonGeste icone="⇄" nom="Transfert" titre="⇄ Transfert : envoyer à une autre boutique, ou lui demander" onClick={() => transferer(p)} />,
    corriger: <BoutonGeste icone="✏️" nom="Corriger la fiche" teinte="ambre" titre="✏️ Corriger la fiche de l'article" onClick={() => corriger(p)} />,
    code: <BoutonGeste icone="🏷" nom="Code-barres" titre="Code — le code-barres de l'article" onClick={() => definirCode(p)} />,
    fournisseur: <BoutonGeste icone="🚚" nom="Fournisseur" titre="Changer le fournisseur" onClick={() => changerFournisseur(p)} />,
    etiquette: <BoutonGeste icone="🖨" nom="Étiquette" titre="🖨 Étiquette" onClick={() => imprimerEtiquette(p)} />,
    supprimer: profile.role === "admin" ? <BoutonGeste icone="🗑" nom="Supprimer" teinte="rouge" titre="🗑 Supprimer l'article" onClick={() => supprimer(p)} /> : null,
  });
  const LIGNES_GESTES_ARTICLE = [["Stock", ["entree", "ajuster", "transferer"]], ["Fiche", ["corriger", "code", "fournisseur"]], ["Étiquette", ["etiquette"]], ["Classer", ["supprimer"]]];
  const pastilleStock = (p) => (stockActuel(db, p) <= Number(p.seuil)
    ? <span className="inline-block px-2 py-0.5 rounded-full text-xs font-bold border bg-red-100 text-red-700 border-red-200 whitespace-nowrap">⚠ Réappro.</span>
    : <span className="inline-block px-2 py-0.5 rounded-full text-xs font-bold border bg-green-100 text-green-700 border-green-200">OK</span>);
  // ⚠ CE QUI ÉTAIT ENREGISTRÉ ET NE SE LISAIT NULLE PART (20/09/2026) : les caractéristiques d'une pompe, le lien de la
  // fiche technique et les notes internes se lisent sous le nom ; deux lignes au plus, le reste au clic sur la ligne (15/10/2026).
  const nomArticle = (p, deplie) => (<div className="font-semibold">
    {p.nom}
    {ficheLisible(p) && <div className="text-xs font-normal text-sky-800">{ficheLisible(p)}</div>}
    {p.note_assistant && <div className="text-xs font-normal text-violet-700" title={p.note_assistant}><TexteDepliable texte={`🤖 ${p.note_assistant}`} deplie={deplie} largeur="max-w-[160px]" /></div>}
    {(p.fiche_technique || p.notes) && (
      <div className="text-xs font-normal text-slate-500">
        {p.fiche_technique && <a href={p.fiche_technique} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()} className="text-sky-700 underline">🔗 Fiche technique</a>}
        {p.notes && <span title={p.notes}><TexteDepliable texte={`📝 ${p.notes}`} deplie={deplie} largeur="max-w-[160px]" /></span>}
      </div>
    )}
  </div>);
  const colonnesStock = [
    { titre: "Article", figee: true, cellule: (p, i, deplie) => nomArticle(p, deplie) },
    { titre: "Fournisseur", classe: "text-xs font-semibold", cellule: (p) => <span className={p.fournisseur ? "text-slate-600" : "text-slate-400"}>{p.fournisseur || "— à définir —"}</span> },
    { titre: "Catégorie", classe: "text-slate-500", cellule: (p) => p.categorie || "Autre" },
    { titre: "Code", classe: "font-mono text-xs text-slate-500", cellule: (p) => p.code || "—" },
    { titre: "Initial", classe: "tabular-nums", cellule: (p) => p.initial },
    { titre: "Entrées", classe: "tabular-nums", cellule: (p) => p.entrees },
    { titre: "Vendus", classe: "tabular-nums", cellule: (p) => stockVendu(db, p.id) },
    { titre: "Ajust.", classe: "tabular-nums", cellule: (p) => { const aj = stockAjuste(db, p.id); return <span className={aj < 0 ? "text-red-600" : ""}>{aj > 0 ? "+" + aj : aj || 0}</span>; } },
    { titre: "Stock", classe: "tabular-nums font-bold", cellule: (p) => stockActuel(db, p) },
    { titre: "Seuil", classe: "tabular-nums", cellule: (p) => p.seuil },
    { titre: "État", cellule: (p) => pastilleStock(p) },
    { titre: "P. achat", classe: "tabular-nums", cellule: (p) => fmt(p.prix_achat) },
    { titre: "P. vente", classe: "tabular-nums", cellule: (p) => fmt(p.prix_vente) },
    { titre: "À faire", actions: true, largeur: "min-w-[170px] max-w-[230px]" },
  ];
  // 📱 La carte téléphone : le nom, le stock, l'état, le prix de vente ; le reste dans le détail.
  const carteArticle = (p, deplie) => (
    <div>
      <div className="flex items-start justify-between gap-2"><div className="min-w-0">{nomArticle(p, deplie)}</div>{pastilleStock(p)}</div>
      <div className="text-xs text-slate-500">{p.categorie || "Autre"} · seuil {p.seuil}</div>
      <div className="mt-1 text-sm"><b>{stockActuel(db, p)}</b> en stock · {fmt(p.prix_vente)}</div>
    </div>
  );
  const detailArticle = (p) => {
    const aj = stockAjuste(db, p.id);
    return (<div className="text-xs text-slate-600 grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-1">
      <span>Fournisseur : <b>{p.fournisseur || "— à définir —"}</b></span><span>Code : <b className="font-mono">{p.code || "—"}</b></span>
      <span>Initial : <b>{p.initial}</b></span><span>Entrées : <b>{p.entrees}</b></span><span>Vendus : <b>{stockVendu(db, p.id)}</b></span><span>Ajustements : <b>{aj > 0 ? "+" + aj : aj || 0}</b></span>
      <span>Prix d'achat : <b>{fmt(p.prix_achat)}</b></span><span>Prix de vente : <b>{fmt(p.prix_vente)}</b></span>
    </div>);
  };

  return (
    <div className="space-y-4">
      {!profile.boutique && <BoutiqueTabs ecran="stocks" db={db} value={bq} onChange={setBqSel} avecDepots profile={profile} />}
      {profile.boutique && (
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-600">
          <span>{estMagasin ? "🏭 Magasin" : "🏪 Boutique"} :</span> <Badge boutique={bq} />
        </div>
      )}

      {/* Espace personnel du responsable du site : l'état de SON stock, rien d'autre */}
      {(() => {
        const mesArticles = db.produits.filter((p) => p.boutique === bq);
        const unites = mesArticles.reduce((s, p) => s + stockActuel(db, p), 0);
        const valeur = mesArticles.reduce((s, p) => s + stockActuel(db, p) * Number(p.prix_achat || 0), 0);
        const alertes = mesArticles.filter((p) => stockActuel(db, p) <= Number(p.seuil || 0)).length;
        const moisCourant = today().slice(0, 7);
        const sorties = (db.ajustements || []).filter((a) => a.type === "ravitaillement" && a.boutique === bq && a.qte < 0 && String(a.date).startsWith(moisCourant))
          .reduce((s, a) => s + Math.abs(Number(a.qte)), 0);
        return (
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <Stat label="Articles référencés" valeur={mesArticles.length} nature="neutre" />
            <Stat label="Unités en stock" valeur={unites} nature="neutre" />
            <Stat label="Valeur du stock" valeur={fmt(valeur)} nature="regle" />
            <Stat label="À réapprovisionner" valeur={alertes} nature={alertes ? "du" : "regle"} />
            {estMagasin && <Stat label="Sorties ce mois" valeur={sorties} nature="sortie" />}
          </div>
        );
      })()}

      {/* Timo (10/09/2026) : « la liste de tous les articles à approvisionner » —
          TOUS, du plus urgent au moins urgent, exportable, et sur une boutique
          la demande au magasin se pré-remplit avec le manque. */}
      {/* Timo (18/11/2026) : « Stocks, lance » — les blocs du haut vont par deux (même taille), un bloc vide tient sur une ligne, un clic sur l'en-tête replie la carte, les notes sont derrière un « i ». */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-stretch lg:[&>*:only-child]:col-span-2" data-blocs-stocks>
      <div data-ligne={LIGNE_A_REAPPROVISIONNER} className={`rounded-xl p-4 bg-white border-2 h-full ${aReapprovisionner.length ? "border-red-200 lg:col-span-2" : "border-slate-200"}`}>
        <CarteRepliable vide={aReapprovisionner.length === 0} badge={<Badge boutique={bq} />} titre={`⚠ À réapprovisionner (${aReapprovisionner.length})`} resume="Aucun article au seuil"
          explication={aReapprovisionner.length === 0 ? <>Aucun article de {bq} n'est au seuil ou en dessous, ni ne manquera d'ici {couverture} jours au rythme des ventes.</> : <span data-reappro-rythme>Du plus urgent au moins urgent. <b>À commander</b> = ce qui se vendra en {couverture} jours au rythme des {JOURS_RYTHME_VENTES} derniers jours, moins ce qui reste — jamais moins que ce qu'il faut pour remonter au <b>stock à atteindre</b> de la fiche (sinon au seuil). C'est la quantité proposée dans la demande, modifiable avant l'envoi. La durée se règle dans ⚙ Paramètres (administrateur). <b>Disponible</b> = le stock moins le matériel 🔒 réservé pour un chantier.</span>}
          action={aReapprovisionner.length > 0 ? (
            <div className="flex gap-2">
              <button onClick={exporterAReapprovisionner} className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50">📤 Exporter</button>
              {!estMagasin && magasinsDe(db).length > 0 && <button onClick={demanderCeRavitaillement} className="px-3 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-bold hover:bg-blue-800">🚚 Demander ce ravitaillement</button>}
            </div>
          ) : null}>
          {aReapprovisionner.length > 0 && (
            <>
              {/* Timo (10/09/2026) : « au plus 8 ou 10 lignes, et une barre de
                  défilement pour voir le reste » — cadre à hauteur fixe, en-tête collé. */}
              <div className="overflow-x-auto overflow-y-auto max-h-[360px] rounded-lg border border-slate-100">
                <table className="w-full text-sm min-w-[920px]">
                  {/* Timo (10/09/2026) : « figer le nom de l'article quand on défile de
                      droite à gauche — sur téléphone exclusivement » : la première
                      colonne reste collée à gauche sous la largeur lg, libre au-dessus. */}
                  <thead className="sticky top-0 z-10 bg-white"><tr className="text-xs text-slate-500 uppercase">{["Article", "Catégorie", "Fournisseur", "Disponible", "Réservé", "Seuil", "À atteindre", `Vendu ${JOURS_RYTHME_VENTES} j`, "Tient encore", "À commander"].map((h, i) => <th key={h} className={`text-left px-3 py-2${i === 0 ? ` ${enTeteFige("bg-white")}` : ""}`}>{h}</th>)}</tr></thead>
                  <tbody>
                    {aReapprovisionner.map(({ p, actuel, reserve, seuil, niveau, vendu, tientJours, manque }) => (
                      <tr key={p.id} className="border-t border-slate-100">
                        <td className={`px-3 py-2 font-semibold ${celluleFigee("bg-white")}`}>{p.nom}</td>
                        <td className="px-3 py-2 text-slate-500">{p.categorie || "—"}</td>
                        <td className="px-3 py-2 text-slate-500">{p.fournisseur || "—"}</td>
                        <td className={`px-3 py-2 tabular-nums font-bold ${actuel <= 0 ? "text-red-600" : "text-orange-600"}`}>{actuel}</td>
                        <td className="px-3 py-2 tabular-nums text-violet-700 font-semibold" data-reappro-reserve>{reserve ? `🔒 ${reserve}` : "—"}</td>
                        <td className="px-3 py-2 tabular-nums text-slate-500">{seuil}</td>
                        <td className="px-3 py-2 tabular-nums text-slate-500" data-a-atteindre>{niveau > seuil ? niveau : "—"}</td>
                        <td className="px-3 py-2 tabular-nums text-slate-500">{vendu || "—"}</td>
                        <td className={`px-3 py-2 tabular-nums ${tientJours !== null && tientJours < 7 ? "font-bold text-red-600" : "text-slate-500"}`}>{tientJours === null ? "—" : `≈ ${tientJours} j`}</td>
                        <td className="px-3 py-2 tabular-nums font-bold">{manque}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CarteRepliable>
      </div>

      {/* 🔒 Timo (12/10/2026) : « une interface dans stock où voir les articles
          réservés par rapport à leur stock ». Calculé (lib/achatsChantier.js) :
          les devis « Avec installation » payés, moins les achats « 🏗 Chantier ». */}
      {(lignesReservees.length > 0 || receptionnesNonSortis.length > 0) && (
        <div className={`rounded-xl p-4 bg-white border-2 h-full ${lignesReservees.some((l) => l.disponible < 0) || receptionnesNonSortis.length || lignesReservees.some((l) => l.pour.some((x) => x.termine)) ? "border-red-200" : "border-violet-200"}`} data-materiel-reserve>
          <CarteRepliable badge={<Badge boutique={bq} />} titre={`🔒 Matériel réservé pour des installations (${lignesReservees.length})`}
            explication={<>Payé par le client d'un devis « 🔧 Avec installation », pas encore sorti du stock (il sortira par l'achat « 🏗 Chantier » de 💰 Ventes). <b>Disponible</b> = ce qu'on peut vendre au comptoir sans prendre le matériel d'un chantier.</>}>
          {lignesReservees.length > 0 && (
            <div className="overflow-x-auto overflow-y-auto max-h-[360px] rounded-lg border border-slate-100">
              <table className="w-full text-sm min-w-[720px]">
                <thead className="sticky top-0 z-10 bg-white"><tr className="text-xs text-slate-500 uppercase">{["Article", "En stock", "Réservé", "Disponible", "Pour qui"].map((h, i) => <th key={h} className={`text-left px-3 py-2${i === 0 ? ` ${enTeteFige("bg-white")}` : ""}`}>{h}</th>)}</tr></thead>
                <tbody>
                  {lignesReservees.map((l) => (
                    <tr key={l.produit_id} className="border-t border-slate-100 align-top" data-ligne-reservee={l.produit_id}>
                      <td className={`px-3 py-2 font-semibold ${celluleFigee("bg-white")}`}>{l.nom}</td>
                      <td className="px-3 py-2 tabular-nums">{l.enStock}</td>
                      <td className="px-3 py-2 tabular-nums font-bold text-violet-700">{l.reserve}</td>
                      <td className={`px-3 py-2 tabular-nums font-bold ${l.disponible < 0 ? "text-red-600" : l.disponible === 0 ? "text-orange-600" : "text-green-700"}`} data-disponible>{l.disponible}{l.disponible < 0 && <div className="text-xs font-semibold">il manque {-l.disponible} pour les chantiers</div>}</td>
                      <td className="px-3 py-2 text-xs space-y-0.5">
                        {l.pour.map((x) => (
                          <div key={x.chantier.id} className={x.termine ? "text-red-700 font-semibold" : "text-slate-600"} data-reserve-pour={x.chantier.id}>
                            {nomChantier(x.chantier)} — {x.qte} · payé le {dFR(x.payeLe)}{x.termine && " · 🏁 terminé, jamais sorti du stock : faites l'achat « 🏗 Chantier »"}
                          </div>
                        ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {receptionnesNonSortis.length > 0 && (
            <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" data-receptionnes-non-sortis>
              <div className="font-bold mb-1">⚠ Chantiers réceptionnés : du matériel n'a jamais été sorti du stock</div>
              <div className="text-xs mb-1">Il n'est plus compté comme réservé. S'il a été posé, le stock affiché est trop haut : corrigez-le (inventaire ou ajustement).</div>
              {receptionnesNonSortis.map((r) => (
                <div key={r.chantier.id} className="text-xs">• {nomChantier(r.chantier)} (réceptionné le {dFR(r.chantier.receptionne_le)}) : {r.lignes.map((l) => `${l.reste}× ${l.article}`).join(", ")}</div>
              ))}
            </div>
          )}
          </CarteRepliable>
        </div>
      )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-stretch lg:[&>*:only-child]:col-span-2" data-blocs-transferts>
      {envoisEnAttente.length > 0 && (
        <div className="rounded-xl p-4 bg-white border-2 border-amber-200 h-full" data-transferts="envoyes">
          <CarteRepliable titre={`⏳ Transferts de stock envoyés, en attente (${envoisEnAttente.length})`} explication={<>L'article reste dans le stock de {bq} tant que la boutique qui reçoit n'a pas validé dans 🔁 Transfert.</>}>
            <div className="overflow-x-auto rounded-lg border border-slate-100">
              <table className="w-full text-sm min-w-[420px]">
                <thead><tr className="text-xs text-slate-500 uppercase">{["Article", "Vers", "Date · par", ""].map((h) => <th key={h} className="text-left px-3 py-2">{h}</th>)}</tr></thead>
                <tbody>
                  {envoisEnAttente.map((t) => (
                    <tr key={t.id} className="border-t border-slate-100">
                      <td className="px-3 py-2 font-semibold">{libelleLignes(t)}</td>
                      <td className="px-3 py-2"><b>{t.vers}</b></td>
                      <td className="px-3 py-2 text-xs text-slate-500">{dFR(t.date)}, par {t.par}</td>
                      <td className="px-3 py-2 text-right"><BoutonGeste icone="✕" nom="Annuler" teinte="rouge" titre="Annuler le transfert" onClick={() => annulerEnvoi(t)} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CarteRepliable>
        </div>
      )}

      {demandesEnvoyees.length > 0 && (
        <div className="rounded-xl p-4 bg-white border-2 border-purple-200 h-full" data-demandes-transfert="envoyees">
          <CarteRepliable titre={`📨 Demandes de transfert envoyées, en attente (${demandesEnvoyees.length})`} explication={<>L'autre boutique les voit dans son 🔁 Transfert ; le stock arrive quand elle les valide.</>}>
            <div className="overflow-x-auto rounded-lg border border-slate-100">
              <table className="w-full text-sm min-w-[420px]">
                <thead><tr className="text-xs text-slate-500 uppercase">{["Article", "Auprès de", "Date · par", ""].map((h) => <th key={h} className="text-left px-3 py-2">{h}</th>)}</tr></thead>
                <tbody>
                  {demandesEnvoyees.map((d) => (
                    <tr key={d.id} className="border-t border-slate-100">
                      <td className="px-3 py-2 font-semibold">{libelleLignes(d)}</td>
                      <td className="px-3 py-2"><b>{d.aupres}</b></td>
                      <td className="px-3 py-2 text-xs text-slate-500">{dFR(d.date)}, par {d.par}</td>
                      <td className="px-3 py-2 text-right"><BoutonGeste icone="✕" nom="Annuler" teinte="rouge" titre="Annuler la demande" onClick={() => annulerDemande(d)} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CarteRepliable>
        </div>
      )}
      </div>

      <DemandesTransfertRecues db={db} save={save} profile={profile} boutique={bq} />

      {estMagasin && demandesRecues.length > 0 && (
        <div className="rounded-xl p-4 bg-white border-2 border-blue-300">
          <CarteRepliable titre={`📥 Demandes des boutiques (${demandesRecues.length})`} explication="Cliquez sur « Préparer le bon » : les articles demandés sont chargés automatiquement dans le bon de ravitaillement ci-dessous.">
          <div className="space-y-3">
            {demandesRecues.map((dm) => (
              <div key={dm.d.id} data-ligne={dm.d.id} className="rounded-lg border border-blue-200 bg-blue-50 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-slate-800">🏪 {dm.boutique} <span className="text-xs font-normal text-slate-500">— demandé par {dm.d.par} le {dFR(dm.d.date)}</span></div>
                  <div className="flex gap-2">
                    <button onClick={() => preparerDepuisDemande(dm)} className="px-3 py-1.5 rounded-lg bg-blue-700 text-white text-xs font-bold hover:bg-blue-800">📋 Préparer le bon</button>
                    <button onClick={() => refuserDemande(dm)} className="px-3 py-1.5 rounded-lg border border-red-300 text-red-700 text-xs font-bold hover:bg-red-50">Refuser</button>
                  </div>
                </div>
                <ul className="mt-2 text-sm text-slate-700 list-disc pl-5">
                  {dm.d.lignes.map((l, i) => <li key={i}><b>{l.qte}</b> × {l.nom}{l.categorie ? ` (${l.categorie})` : ""}</li>)}
                </ul>
                {dm.d.note && <div className="mt-1 text-xs italic text-slate-500">« {dm.d.note} »</div>}
              </div>
            ))}
          </div>
          </CarteRepliable>
        </div>
      )}

      {estMagasin && alertesDesBoutiques.length > 0 && (
        <div className="rounded-xl p-4 bg-white border-2 border-red-200">
          <div className="font-bold mb-1 text-red-700">⚠ Alertes de stock dans les boutiques ({alertesDesBoutiques.length})</div>
          <NoteDepliable className="mb-3">Articles passés sous leur seuil. Anticipez le ravitaillement sans attendre la demande.</NoteDepliable>
          <div className="overflow-x-auto overflow-y-auto max-h-[360px] rounded-lg border border-slate-100">
            <table className="w-full text-sm min-w-[440px]">
              <thead className="sticky top-0 z-10 bg-white"><tr className="text-xs text-slate-500 uppercase">{["Boutique", "Article", "Reste", "Seuil"].map((h) => <th key={h} className="text-left px-3 py-2">{h}</th>)}</tr></thead>
              <tbody>
                {/* Plus de limite à 20 lignes (Timo, 10/09/2026) : la liste entière. */}
                {alertesDesBoutiques.map(({ p, actuel }) => (
                  <tr key={p.id} className="border-t border-slate-100">
                    <td className="px-3 py-2"><Badge boutique={p.boutique} /></td>
                    <td className="px-3 py-2 font-semibold">{p.nom}</td>
                    <td className={`px-3 py-2 tabular-nums font-bold ${actuel <= 0 ? "text-red-600" : "text-orange-600"}`}>{actuel}</td>
                    <td className="px-3 py-2 tabular-nums text-slate-500">{p.seuil}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {estMagasin && (
        <div className="rounded-xl p-4 bg-white border-2 border-purple-200">
          <div className="font-bold mb-1 text-purple-800">🚚 Ravitailler une boutique depuis 🏭 {bq}</div>
          {demandeEnCours && (<PanneauQuiSeMontre cle={demandeEnCours.d?.id || demandeEnCours.boutique}>
            <div className="mb-2 rounded-lg bg-blue-50 border border-blue-200 px-3 py-2 text-xs font-bold text-blue-800">
              📋 Ce bon répond à la demande de {demandeEnCours.boutique} — elle sera marquée « servie » à la validation.
              <button onClick={() => { setDemandeEnCours(null); setAAssocier([]); }} className="ml-2 underline font-normal">détacher</button>
            </div>
          </PanneauQuiSeMontre>)}

          {aAssocier.length > 0 && (
            <div className="mb-3 rounded-lg bg-amber-50 border border-amber-300 p-3">
              <div className="font-bold text-sm text-amber-800 mb-1">🔎 {aAssocier.length} article(s) à associer</div>
              <div className="text-xs text-amber-700 mb-3">La boutique les a nommés autrement, ou ils sont à zéro chez vous. Indiquez à quel article de VOTRE magasin cela correspond — ou ignorez la ligne.</div>
              <div className="space-y-2">
                {aAssocier.map((l, i) => (
                  <div key={i} className="rounded-lg bg-white border border-amber-200 p-2 grid sm:grid-cols-3 gap-2 items-end">
                    <div className="text-sm">
                      <div className="font-bold text-slate-800">{l.qte} × {l.nom}</div>
                      <div className="text-xs text-slate-500">{l.raison}</div>
                    </div>
                    <select className={inputCls} value={assoc[i] || ""} onChange={(e) => setAssoc({ ...assoc, [i]: e.target.value })}>
                      <option value="">— Article correspondant dans mon magasin —</option>
                      {db.produits.filter((p) => p.boutique === bq).map((p) => {
                        const d = stockActuel(db, p) - dejaAuBon(p.id);
                        return <option key={p.id} value={p.id} disabled={d <= 0}>{p.nom} (dispo : {d})</option>;
                      })}
                    </select>
                    <div className="flex gap-2">
                      <button onClick={() => associerLigne(i, l)} className="flex-1 px-3 py-2 rounded-lg bg-amber-600 text-white text-xs font-bold hover:bg-amber-700">Associer</button>
                      <button onClick={() => setAAssocier(aAssocier.filter((_, j) => j !== i))} className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-50">Ignorer</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          <NoteDepliable className="mb-3">Préparez le bon, validez : le stock sort du magasin, entre en boutique, et le bon s'imprime.</NoteDepliable>

          {cibles.length === 0 ? (
            <div className="text-sm text-slate-400">Aucune boutique de vente disponible. Créez-en une dans ⚙ Paramètres.</div>
          ) : (
            <>
              <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <Field label="Boutique à ravitailler">
                  <select className={inputCls} value={rav.dest} onChange={(e) => setRav({ ...rav, dest: e.target.value })}>
                    <option value="">— Choisir —</option>
                    {cibles.map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </Field>
                <Field label="Catégorie">
                  <select className={inputCls} value={rav.categorie} onChange={(e) => setRav({ ...rav, categorie: e.target.value, produit_id: "" })}>
                    <option value="">— Toutes —</option>
                    {[...new Set(db.produits.filter((p) => p.boutique === bq).map((p) => p.categorie || "Autre"))].sort().map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </Field>
                <Field label="Article du magasin">
                  <select className={inputCls} value={rav.produit_id} onChange={(e) => setRav({ ...rav, produit_id: e.target.value })}>
                    <option value="">— Choisir —</option>
                    {db.produits.filter((p) => p.boutique === bq && (!rav.categorie || (p.categorie || "Autre") === rav.categorie)).map((p) => {
                      const d = stockActuel(db, p) - dejaAuBon(p.id);
                      return <option key={p.id} value={p.id} disabled={d <= 0}>{p.nom} (dispo : {d})</option>;
                    })}
                  </select>
                </Field>
                <Field label="Quantité">
                  <input type="number" min="1" className={inputCls} value={rav.qte} onChange={(e) => setRav({ ...rav, qte: e.target.value })} />
                </Field>
                <div className="flex items-end">
                  <button onClick={ajouterAuBon} className="w-full px-4 py-2 rounded-lg bg-slate-800 text-white text-sm font-bold hover:bg-slate-900">+ Ajouter au bon</button>
                </div>
              </div>

              {bon.length > 0 && (
                <div className="mt-4 rounded-lg border border-purple-200 bg-purple-50 p-3">
                  <div className="font-bold text-sm text-purple-900 mb-2">Bon en préparation — {bq} → {rav.dest || "…"}</div>
                  <table className="w-full text-sm">
                    <thead><tr className="text-xs text-slate-500 uppercase"><th className="text-left px-2 py-1">Article</th><th className="text-left px-2 py-1">Quantité</th><th></th></tr></thead>
                    <tbody>
                      {bon.map((l, i) => (
                        <tr key={i} className="border-t border-purple-100">
                          <td className="px-2 py-1 font-semibold">{l.nom}</td>
                          <td className="px-2 py-1 tabular-nums">{l.qte}</td>
                          <td className="px-2 py-1 text-right"><BoutonGeste icone="✕" nom="Retirer" teinte="rouge" titre="Retirer de la liste" onClick={() => setBon(bon.filter((_, j) => j !== i))} /></td>
                        </tr>
                      ))}
                      <tr className="border-t-2 border-purple-300 font-bold">
                        <td className="px-2 py-1">TOTAL</td>
                        <td className="px-2 py-1 tabular-nums">{bon.reduce((s, l) => s + Number(l.qte), 0)}</td>
                        <td></td>
                      </tr>
                    </tbody>
                  </table>
                  <div className="mt-3 flex gap-2 flex-wrap">
                    <button onClick={validerBon} className="px-5 py-2 rounded-lg bg-purple-700 text-white font-bold text-sm hover:bg-purple-800">✅ Valider le ravitaillement</button>
                    <button onClick={() => setBon([])} className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-600 hover:bg-slate-50">Vider le bon</button>
                  </div>
                </div>
              )}

              {historiqueRav.length > 0 && (
                <div className="mt-4">
                  <div className="text-xs font-bold text-slate-500 uppercase mb-2">Derniers ravitaillements depuis ce magasin</div>
                  <table className="w-full text-sm">
                    <thead><tr className="text-xs text-slate-500 uppercase">{["N°", "Date", "Boutique", "Articles", "Unités", "Par"].map((h) => <th key={h} className="text-left px-2 py-1">{h}</th>)}</tr></thead>
                    <tbody>
                      {historiqueRav.map((r) => (
                        <tr key={r.numero} className="border-t border-slate-100">
                          <td className="px-2 py-1 font-mono text-xs">{r.numero}</td>
                          <td className="px-2 py-1">{dFR(r.date)}</td>
                          <td className="px-2 py-1"><Badge boutique={r.dest} /></td>
                          <td className="px-2 py-1 tabular-nums">{r.articles}</td>
                          <td className="px-2 py-1 tabular-nums font-bold">{r.unites}</td>
                          <td className="px-2 py-1 text-xs text-slate-500">{r.par}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {!estMagasin && magasinsDe(db).length > 0 && <div ref={demandeRef}><DemandeRavitaillement db={db} save={save} profile={profile} boutique={bq} panierInitial={panierPreRempli} /></div>}

      <div ref={formulaireRef}>
      <Panel boutique={enEdition ? articleCorrige?.boutique || bq : bq}>
        <FormulaireRepliable ouvert={nouvelArticleOuvert || !!enEdition}
          onOuvrir={() => setNouvelArticleOuvert(true)}
          onFermer={() => (enEdition ? annulerCorrection() : setNouvelArticleOuvert(false))}
          bouton={<>➕ Nouvel article dans <span className="uppercase">{bq}</span></>}
          apresBouton={boutonsImport}
          titre={enEdition
            ? <>✏️ Correction de « {articleCorrige?.nom} » <Badge boutique={articleCorrige?.boutique || bq} /></>
            : <>Nouvel article dans <span className="uppercase">{bq}</span> <Badge boutique={bq} /></>}>
        {argentVerrouille && (
          <div className="mb-3 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-300 rounded-lg px-3 py-2">
            🔒 Quantité initiale et prix : réservés à l'administrateur. Vous pouvez corriger le reste.
          </div>
        )}
        <div className="grid sm:grid-cols-2 lg:grid-cols-8 gap-3">
          <Field label="Nom">
            {/* `relative` : c'est ce qui permet à la liste ci-dessous de se
                poser PAR-DESSUS le formulaire sans le déformer. */}
            <div className="relative">
            <input className={inputCls} value={f.nom}
              onChange={(e) => { setSuggestionsMasquees(false); setF({ ...f, nom: e.target.value }); }} />
            {/* PRÉSÉLECTION (demande Timo) : l'article existe ailleurs ? On le
                propose au lieu de poser une question. Un clic reprend toute
                la fiche — le geste est plus court qu'une saisie complète. */}
            {/* ⚠ AFFICHAGE REVU DEUX FOIS À LA DEMANDE DE TIMO (25/08/2026) :
                une simple liste de noms, UN PAR LIGNE et jamais coupé en
                plusieurs lignes, sans titre, sans nom de boutique, sans
                cadre à défiler. La colonne « Nom » est étroite : la liste
                FLOTTE donc au-dessus du formulaire et prend la largeur qu'il
                lui faut, au lieu de replier chaque nom sur trois lignes. */}
            {suggestions.length > 0 && (
              <div className="absolute z-20 left-0 top-full mt-1 min-w-full w-max max-w-[80vw] rounded-lg border border-sky-300 bg-white shadow-lg">
                {suggestions.map(({ article: a }) => (
                  <button key={a.id} type="button" onClick={() => choisirSuggestion(a)}
                    className="block w-full text-left px-2 py-1 text-xs font-semibold text-slate-700 whitespace-nowrap hover:bg-sky-100 border-b border-slate-100 last:border-b-0">
                    {a.nom}
                  </button>
                ))}
              </div>
            )}
            {/* Pas une question qui bloque : une simple ligne qui prévient
                AVANT le clic sur Ajouter (qui, lui, refusera le doublon). */}
            {dejaDansCetteBoutique && (
              <div className="mt-1 text-xs font-semibold text-amber-700">⚠ Existe déjà dans {bq} — pour le modifier : ✏️ Corriger sur sa fiche.</div>
            )}
            </div>
          </Field>
          <Field label="Fournisseur">
            <select className={inputCls} value={f.fournisseur} onChange={(e) => setF({ ...f, fournisseur: e.target.value })}>
              <option value="">— Aucun —</option>
              {fournisseursVisibles.map((x) => <option key={x.id} value={x.nom}>{x.nom}</option>)}
            </select>
          </Field>
          <Field label="Domaine">
            {/* Un domaine se crée dans ⚙ Paramètres → Domaines de produits. */}
            <select className={inputCls} value={f.domaine} onChange={(e) => setF({ ...f, domaine: e.target.value, categorie: "" })}>
              <option value="">— Aucun —</option>
              {domainesDefinis(db).map((d) => <option key={d.id} value={d.id}>{d.icone} {d.nom}</option>)}
            </select>
          </Field>
          <Field label="Catégorie">
            {/* ⚠ Le domaine décide des familles proposées. Le champ reste une
                saisie libre assistée : les articles déjà en place gardent leur
                catégorie, rien n'est perdu ni imposé de force. */}
            <ChampSuggestions valeur={f.categorie} onChange={(v) => setF({ ...f, categorie: v })} placeholder={f.domaine ? "Choisissez une famille…" : "Ex : Panneaux..."}
              suggestions={(f.domaine
                ? [...new Set([
                    ...famillesDuDomaine(db, f.domaine),
                    ...db.produits.filter((p) => p.domaine === f.domaine).map((p) => p.categorie).filter(Boolean),
                  ])]
                : [...new Set([
                    ...toutesLesFamilles(db),
                    ...db.produits.map((p) => p.categorie).filter(Boolean),
                  ])]
              ).map((c) => ({ valeur: c }))} />
            {/* ⚠ Relevé par Timo (18/08/2026) : « pourquoi les catégories des
                autres domaines apparaissent quand on choisit spécifiquement un
                domaine ? ». C'était ma faute — j'ajoutais SANS CONDITION toutes
                les catégories déjà en stock, pour ne pas perdre les anciennes
                valeurs. Résultat : en choisissant Solaire, on retrouvait aussi
                « BATTERIE », « PANNEAU », « CONVERTISSEUR » — les catégories
                libres d'articles qui n'appartiennent à aucun domaine.
                Un domaine choisi ne montre donc plus que SES familles, plus les
                catégories des articles DÉJÀ rangés dans ce domaine (sinon un
                article existant perdrait la sienne de vue). */}
          </Field>
          <Field label="Initial"><input type="number" disabled={argentVerrouille} className={inputCls} value={f.initial} onChange={(e) => setF({ ...f, initial: e.target.value })} /></Field>
          <Field label="Seuil"><input type="number" className={inputCls} value={f.seuil} onChange={(e) => setF({ ...f, seuil: e.target.value })} /></Field>
          {/* 🎯 Stock à atteindre (Timo, 29/09/2026, « b ») : sous le seuil, la
              liste « À réapprovisionner » propose de remonter jusqu'ici. */}
          <Field label="Stock à atteindre"><input type="number" data-stock-cible className={inputCls} value={f.stock_cible} onChange={(e) => setF({ ...f, stock_cible: e.target.value })} placeholder="Vide = jusqu'au seuil" /></Field>
          <Field label="Prix achat (F)"><input type="number" disabled={argentVerrouille} className={inputCls} value={f.prix_achat} onChange={(e) => setF({ ...f, prix_achat: e.target.value })} /></Field>
          <Field label="Prix vente (F)"><input type="number" disabled={argentVerrouille} className={inputCls} value={f.prix_vente} onChange={(e) => setF({ ...f, prix_vente: e.target.value })} /></Field>
          <Field label="Code-barres"><input className={inputCls} value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder="Scannez ou tapez" /></Field>
          {/* Champ Tension : uniquement utile pour une batterie ou un
              convertisseur — masqué pour toute autre catégorie d'article
              (demande Timo : « il y a beaucoup d'autres produits qui ne
              demandent pas ce champ »). Reconnaissance par mots-clés dans
              la catégorie saisie, les mêmes que ceux utilisés pour
              proposer les équipements en dimensionnement. */}
          {/(batterie|battery|lifepo4|lithium|convertisseur|onduleur|inverter|inverseur)/i.test((f.categorie || "").trim()) && (
            <Field label="Tension">
              <select className={inputCls} value={f.tension} onChange={(e) => setF({ ...f, tension: e.target.value })}>
                <option value="">— Non applicable —</option>
                <option value="12">12V</option>
                <option value="24">24V</option>
                <option value="48">48V</option>
              </select>
            </Field>
          )}
        </div>

        {/* ⚡ LES DEUX CASES D'UN CONVERTISSEUR (Timo, 23/10/2026) : elles
            n'apparaissent QUE sur un convertisseur (la catégorie décide, comme
            pour les pompes). Le devis solaire les lit pour le monophasé /
            triphasé. Rien de coché d'office. */}
        {estCategorieConvertisseur(f.categorie) && (
          <div className="flex flex-wrap items-center gap-4 mt-3 p-3 rounded-lg bg-sky-50 border border-sky-200 text-sm" data-cases-convertisseur>
            <span className="text-xs text-slate-600">⚡ <b>Convertisseur</b> — pour le devis solaire :</span>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={!!f.triphase} onChange={(e) => setF({ ...f, triphase: e.target.checked })} data-case-triphase />
              Triphasé
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={!!f.parallele} onChange={(e) => setF({ ...f, parallele: e.target.checked })} data-case-parallele />
              Supporte la mise en parallèle
            </label>
          </div>
        )}
        {/* MODULE GARANTIES — bouton "Autres informations" pour ne pas
            surcharger la fiche produit (demande Timo, après discussion avec
            ChatGPT sur la spec) : garantie boutique (affichée sur reçu/
            facture, à côté du nom de l'article, uniquement si renseignée),
            garantie fabricant (utilisée pour devis/contrat/SAV, jamais sur
            le reçu), conditions, fiche technique, notes internes. */}
        <button type="button" onClick={() => setAutresInfosOuvert(!autresInfosOuvert)} className="mt-3 text-xs font-bold text-sky-800 underline">
          {autresInfosOuvert ? "▾" : "▸"} Autres informations (garanties, notes...)
        </button>
        {/* ⚠ LES CINQ RENSEIGNEMENTS D'UNE POMPE (Timo, 20/09/2026). Ils
            n'apparaissent QUE sur une pompe — pas question de demander sa
            profondeur maximale à un tournevis. C'est la CATÉGORIE qui décide
            (« les pompes sont rangées dans domaine forage, catégorie pompe »).
            ⚠ `tension` existe depuis toujours sur une fiche article : on la
            réutilise, on n'en crée pas une deuxième. */}
        {estPompe({ categorie: f.categorie }) && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 mt-3 p-3 rounded-lg bg-sky-50 border border-sky-200">
            <div className="sm:col-span-2 lg:col-span-5 text-xs text-slate-600">
              💧 <b>Caractéristiques de la pompe</b> — elles s'afficheront sous le nom partout où on choisit l'article, et sur le devis du client.
            </div>
            <Field label="Puissance (kW)"><input type="number" step="0.01" className={inputCls} value={f.puissance_kw} onChange={(e) => setF({ ...f, puissance_kw: e.target.value })} placeholder="1.1" /></Field>
            <Field label="Profondeur max (m)"><input type="number" step="1" className={inputCls} value={f.profondeur_max_m} onChange={(e) => setF({ ...f, profondeur_max_m: e.target.value })} placeholder="60" /></Field>
            <Field label="Débit max (m³/h)"><input type="number" step="0.1" className={inputCls} value={f.debit_max_m3h} onChange={(e) => setF({ ...f, debit_max_m3h: e.target.value })} placeholder="3" /></Field>
            <Field label="Tension (V)"><input type="number" step="1" className={inputCls} value={f.tension} onChange={(e) => setF({ ...f, tension: e.target.value })} placeholder="220" /></Field>
            <Field label="Alimentation">
              <label className="flex items-center gap-2 text-sm h-10">
                <input type="checkbox" checked={!!f.hybride} onChange={(e) => setF({ ...f, hybride: e.target.checked })} />
                Hybride (solaire + secteur)
              </label>
            </Field>
            <div className="sm:col-span-2 lg:col-span-5 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded p-2">
              ⚠ Le débit maximal est celui <b>en surface</b>. Une pompe ne donne pas son débit maximal à sa profondeur maximale — le débit réel à une hauteur donnée se lit sur la fiche du fabricant.
            </div>
          </div>
        )}
        {autresInfosOuvert && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-2 p-3 rounded-lg bg-slate-50 border border-slate-200">
            <Field label="🏪 Garantie boutique — affichée sur reçu/facture">
              <input className={inputCls} value={f.garantie_boutique} onChange={(e) => setF({ ...f, garantie_boutique: e.target.value })} placeholder="Ex : 12 mois" />
            </Field>
            <Field label="🏭 Garantie fabricant — pour devis/contrat/SAV">
              <input className={inputCls} value={f.garantie_fabricant} onChange={(e) => setF({ ...f, garantie_fabricant: e.target.value })} placeholder="Ex : 10 ans" />
            </Field>
            <Field label="📄 Conditions de garantie">
              <input className={inputCls} value={f.conditions_garantie} onChange={(e) => setF({ ...f, conditions_garantie: e.target.value })} placeholder="Ex : hors casse, hors surtension..." />
            </Field>
            <Field label="🔗 Fiche technique — lien">
              <input className={inputCls} value={f.fiche_technique} onChange={(e) => setF({ ...f, fiche_technique: e.target.value })} placeholder="https://..." />
            </Field>
            <Field label="📝 Notes internes">
              <input className={inputCls} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
            </Field>
            {/* 🤖 Timo, 25/09/2026 : « dès qu'un client te parle de moteurs
                centraux, savoir que c'est de ce type de moteur qu'il parle ».
                ⚠ UN CHAMP À PART, jamais « Notes internes » : ce qui est écrit
                ici PART chez le client, mot pour mot. */}
            <div className="sm:col-span-2 lg:col-span-3">
              <Field label="🤖 Ce que l'assistant WhatsApp peut dire aux clients">
                <ChampQuiGrandit valeur={f.note_assistant} onChange={(v) => setF({ ...f, note_assistant: String(v).slice(0, NOTE_ASSISTANT_MAX) })} placeholder="Ex : moteur central pour rideau métallique, se monte au centre de l'axe, jusqu'à 600 kg." />
              </Field>
              <div className="text-[11px] text-amber-800 mt-1">⚠ Ce texte est lu par l'assistant et <b>répété aux clients</b> : jamais de prix d'achat, de fournisseur ni de remarque interne (ceux-là vont dans « Notes internes »).</div>
            </div>
          </div>
        )}
        <div className="mt-3 flex gap-2 flex-wrap">
          {enEdition ? (
            <>
              <button onClick={enregistrerCorrection} className="px-5 py-2 rounded-lg bg-emerald-700 text-white font-bold text-sm hover:bg-emerald-800">✅ Enregistrer la correction</button>
              <button onClick={annulerCorrection} className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-600 hover:bg-slate-50">Annuler</button>
            </>
          ) : (
            <>
              <button onClick={ajouter} className={btnDark}>Ajouter à {bq}</button>
              {boutonsImport}
            </>
          )}
        </div>
        </FormulaireRepliable>
      </Panel>
      </div>

      {inv && (<PanneauQuiSeMontre cle="inventaire">
        <div className="rounded-xl p-4 bg-white border-2 border-emerald-300">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
            <div className="font-bold text-emerald-800">📋 Inventaire physique — {bq}</div>
            <div className="text-xs text-slate-500">{ecartsInventaire().length} / {db.produits.filter((p) => p.boutique === bq).length} article(s) comptés</div>
          </div>
          <NoteDepliable className="mb-3">Comptez les articles un par un et saisissez la quantité réelle. Laissez vide ce que vous ne comptez pas.</NoteDepliable>
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[560px]">
              <thead><tr className="text-xs text-slate-500 uppercase">{["Article", "Stock théorique", "Quantité comptée", "Écart", "Valeur écart"].map((h) => <th key={h} className="text-left px-3 py-2">{h}</th>)}</tr></thead>
              <tbody>
                {db.produits.filter((p) => p.boutique === bq).map((p) => {
                  const th = stockActuel(db, p);
                  const brut = inv.comptes[p.id];
                  const saisi = brut !== undefined && brut !== "";
                  const ec = saisi ? Number(brut) - th : 0;
                  return (
                    <tr key={p.id} className={`border-t border-slate-100 ${saisi && ec !== 0 ? (ec < 0 ? "bg-red-50" : "bg-amber-50") : ""}`}>
                      <td className="px-3 py-2 font-semibold">{p.nom}</td>
                      <td className="px-3 py-2 tabular-nums">{th}</td>
                      <td className="px-3 py-2">
                        <input type="number" min="0" className="w-24 rounded-lg border border-slate-300 px-2 py-1 text-sm"
                          value={brut ?? ""} onChange={(e) => setInv({ comptes: { ...inv.comptes, [p.id]: e.target.value } })} />
                      </td>
                      <td className={`px-3 py-2 tabular-nums font-bold ${!saisi ? "text-slate-300" : ec === 0 ? "text-green-700" : ec < 0 ? "text-red-600" : "text-amber-600"}`}>
                        {!saisi ? "—" : ec === 0 ? "✅ 0" : (ec > 0 ? "+" : "") + ec}
                      </td>
                      <td className={`px-3 py-2 tabular-nums ${ec < 0 ? "text-red-600" : "text-slate-500"}`}>
                        {saisi && ec !== 0 ? fmt(ec * Number(p.prix_achat || 0)) : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex gap-2 flex-wrap">
            <button onClick={validerInventaire} className="px-5 py-2 rounded-lg bg-emerald-700 text-white font-bold text-sm hover:bg-emerald-800">✅ Valider l'inventaire</button>
            <button onClick={() => setInv(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-600 hover:bg-slate-50">Annuler</button>
          </div>
        </div>
      </PanneauQuiSeMontre>)}

      {/* ---- 🔧 DÉFECTUEUX / SAV (demande Timo, 31/08/2026) ----
          Les articles rendus en panne lors d'un échange sous garantie
          (🔁 Retour, écran Ventes). Ils ne sont JAMAIS dans le stock
          vendable : ils attendent ici leur sort — renvoi au fournisseur
          (garantie fabricant) ou rebut, les deux existent chez Timo. */}
      {profile.role === "admin" && retoursEnSav(db).filter((a) => a.boutique === bq).length > 0 && (
        <div className="rounded-xl p-4 bg-white border-2 border-amber-300">
          <div className="font-bold text-amber-800 mb-1">🔧 Défectueux / SAV — {bq}</div>
          <NoteDepliable className="mb-3">Articles rendus en panne (🔁 Retour sous garantie, ou 🔄 Échanger « au SAV »). Ils ne sont pas dans le stock vendable. Indiquez leur sort :</NoteDepliable>
          <div className="space-y-2">
            {retoursEnSav(db).filter((a) => a.boutique === bq).map((a) => (
              <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm">
                <div>
                  <div className="font-semibold">{a.qte_sav || 1} × {a.article || "?"} <span className="text-xs font-normal text-slate-500">({a.ref} · {dFR(a.date)})</span></div>
                  <div className="text-xs text-slate-600">{a.motif}</div>
                </div>
                <div className="flex gap-2">
                  <button onClick={async () => {
                    if (bloquerSiLecture(db, profile)) return;
                    if (refuserSaufAdmin(profile, "Statuer sur un article défectueux")) return;
                    if (!await uConfirm(`Marquer ${a.qte_sav || 1} × ${a.article} comme RENVOYÉ(S) AU FOURNISSEUR (garantie fabricant) ?`)) return;
                    save({ ...db, ajustements: db.ajustements.map((x) => (x.id === a.id ? { ...x, statut: "renvoye_fournisseur", traite_le: today(), traite_par: profile.nom } : x)) },
                      `🔧 SAV ${a.ref} : ${a.qte_sav || 1} × ${a.article} renvoyé(s) au fournisseur (garantie fabricant)`);
                  }} className="px-3 py-1.5 rounded-lg bg-sky-800 text-white text-xs font-bold hover:bg-sky-900">📦 Renvoyé au fournisseur</button>
                  <button onClick={async () => {
                    if (bloquerSiLecture(db, profile)) return;
                    if (refuserSaufAdmin(profile, "Statuer sur un article défectueux")) return;
                    if (!await uConfirm(`Mettre ${a.qte_sav || 1} × ${a.article} au REBUT (irrécupérable) ?`)) return;
                    save({ ...db, ajustements: db.ajustements.map((x) => (x.id === a.id ? { ...x, statut: "rebut", traite_le: today(), traite_par: profile.nom } : x)) },
                      `🔧 SAV ${a.ref} : ${a.qte_sav || 1} × ${a.article} mis au rebut`);
                  }} className="px-3 py-1.5 rounded-lg border border-red-300 text-red-700 text-xs font-bold hover:bg-red-50">🗑 Rebut</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="font-bold text-slate-800">Stocks — {bq}</span>
            <label className="flex items-center gap-2 text-sm"><span className="font-bold text-slate-800">Catégorie :</span>
              <select className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white" value={categorieAffichee} onChange={(e) => { setCategorieActive(e.target.value); setRechercheStock(""); }}>
                <option value="">Toutes ({liste.length})</option>
                {categoriesPresentes.map((c) => <option key={c} value={c}>{c} ({nbParCategorie[c]})</option>)}
              </select>
            </label>
            {!inv && <button onClick={ouvrirInventaire} className="px-4 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-bold hover:bg-emerald-800">📋 Faire l'inventaire</button>}
          </div>
          <input value={rechercheStock} onChange={(e) => setRechercheStock(e.target.value)}
            placeholder="🔍 Rechercher un article par son nom (toutes catégories confondues)…" className={champRecherche} />
          {enRechercheStock && <div className="mt-1 text-xs font-semibold text-slate-500">{listeAffichee.length} résultat(s) dans toutes les catégories</div>}
        </div>
        <div className="max-h-[380px] overflow-y-auto overflow-x-auto">
        {/* 📖 La charte « carnet » (21/11/2026, « Oui, lance les trois ») : « À faire » = ➕ Entrée (ce qui arrive en stock) puis « ▸ Détail » ;
            les autres gestes (ajuster, transférer, corriger la fiche, code, fournisseur, étiquette, supprimer) sont écrits en mots dans le détail.
            Une carte par article sur téléphone. Les droits ne changent pas (🗑 Supprimer : l'administrateur). */}
        <ListeCarnet items={listeAffichee} cle={(p) => p.id} colonnes={colonnesStock} ouvert={articleDeplie} onBasculer={(p) => setArticleDeplie(articleDeplie === p.id ? null : p.id)} telephone={telephone}
          marques={{ cartes: "data-stocks-cartes", carte: "data-carte-article", etat: "data-ligne-article", detail: "data-detail-article" }}
          fond={(p) => (stockActuel(db, p) <= Number(p.seuil) ? "bg-red-50" : "")} carteClasse={(p) => (stockActuel(db, p) <= Number(p.seuil) ? "border-red-200 bg-red-50" : "")}
          enTeteFond="bg-slate-100" enTeteClasse="sticky top-0 z-10 bg-slate-100" largeurMin="min-w-[960px]"
          aucun={enRechercheStock ? "Aucun article ne correspond à cette recherche." : categorieAffichee ? "Aucun article dans cette catégorie." : "Aucun article dans cette boutique."}
          carte={carteArticle}
          gestes={(p, deplie) => <GestesLigne g={gestesArticle(p)} moment="entree" deplie={deplie} onDetail={() => setArticleDeplie(deplie ? null : p.id)} marque="data-detail-article-bouton" />}
          detail={(p) => (<>{detailArticle(p)}<GestesDetail g={gestesArticle(p)} moment="entree" lignes={LIGNES_GESTES_ARTICLE} marque="data-gestes-article" /></>)} />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <div className="px-4 py-3 font-bold text-slate-800 border-b border-slate-200 bg-slate-50">Derniers mouvements — {bq}</div>
        <table className="w-full text-sm min-w-[560px]">
          <thead><tr className="text-xs text-slate-500 uppercase">{["Date", "Article", "Qté", "Motif", "Par"].map((h) => <th key={h} className="text-left px-3 py-2">{h}</th>)}</tr></thead>
          <tbody>
            {mouvements.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">Aucun mouvement.</td></tr>}
            {mouvements.map((a) => (
              <tr key={a.id} className="border-t border-slate-100 hover:bg-sky-50">
                <td className="px-3 py-2">{dFR(a.date)}</td>
                <td className="px-3 py-2 font-semibold">{nomProduit(a.produit_id)}</td>
                <td className={`px-3 py-2 tabular-nums font-bold ${a.qte < 0 ? "text-red-600" : "text-green-700"}`}>{a.qte > 0 ? "+" + a.qte : a.qte}</td>
                <td className="px-3 py-2">{a.motif}</td>
                <td className="px-3 py-2">{a.par}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

