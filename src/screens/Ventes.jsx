// ============================================================
// screens/Ventes.jsx — Écran d'encaissement d'une vente (panier,
// proforma, impression, envoi WhatsApp).
//
// Extrait de App.jsx (refactorisation) — copié tel quel.
// ============================================================
import { phraseRappelProforma } from "../lib/rappelProforma";
import { useCible, useCibleBoutique } from "../components/cibleEcran";
import { useState, useEffect, useRef, useMemo, Fragment } from "react";
import { maintenantISO } from "../lib/horloge";
// 🔔 Prévenir le client quand l'article attendu arrive (05/12/2026).
import { AttentesArticles } from "../components/AttentesArticles";
import { peutNoterAttente } from "../lib/attenteArticle";
import { preparerAttente, rangerAttente, boutiquesDAttente } from "../components/gestesAttente";
import { TOUTES_LES_BOUTIQUES, cleTelAttente } from "../lib/attenteArticle";
import { correspond } from "../lib/suggestions";
import { genererProforma } from "../pdf";
import { lignesAvecFiche } from "../lib/pompes.js";
import { chiffresTel } from "../lib/comptesClients";
import { TYPES_INSTALLATION } from "../lib/constants";
import { LOGO, PAIEMENTS, caisseDeVente, LIBELLE_CAISSE_CHANTIER, MOYENS_ENCAISSEMENT } from "../lib/constants";
import { ROLES_VERSEMENT, versementDeVente, etatVersementOrigine, moyenVersable, montantEncaisseVente, ORIGINE_VENTE, versementGeneralQuiEmporte, mentionVersementGeneral, idsVentesVerseesValidees, fondsAVerser, critiqueSortieTiroir } from "../lib/versements";
import { verserDepuisOrigine } from "../components/verserOrigine";
import { prochainNumeroAchatChantier, estDepotChantier, numeroDuRecuDeVente } from "../lib/core";
import { uid, estVenteACredit, qteVente, resumeArticles, lignesVente, totalVente, prefixeBoutique, prochainNumeroVente, prochainNumeroDette, numeroRecu, numeroRecuDette, fmt, today, dFR, heureCourte, telDigits, col, normPaiement, inP, ouvrirWhatsAppApresAnnonce, montantRepris, montantRemiseApresVente, avanceDeVente, resteAPayerVente, montantSaisi, pctEquivalent, MODE_REMISE_MONTANT, proformaPourDocument, pctRemiseLisible, fichierPdf, dateModificationProforma, mentionModificationProforma } from "../lib/core";
import { envoisRecuDeVente } from "../lib/lignesPrivees";
import { envoyerRecuDepotPdf } from "../components/recuDepotWhatsapp";
import { prospectAcquis } from "../lib/prospects";
import { lignesReprenables, montantDuChoix, moyenParDefaut, construireReprise, appliquerReprise, MOYENS_REMBOURSEMENT } from "../lib/reprises";
import { estCodeCarte, trouverCarte, carteDe, critiqueRemiseCarte, traceCarteSurLaVente, carteEffective, pctCommunCarte } from "../lib/carteFidelite";
import { autorisationPour, demandeDeLOffre, construireDemandeRemise, critiqueDemandeRemise, poserDemandeRemise, critiqueDecisionRemise, accorderRemise, refuserRemise, annulerDemandeRemise, traceSurLaVente, marquerUtilisee, demandesAAutoriser, mesDemandesRemise, demandesRemiseDe, accordExpire, VALIDITE_ACCORD_MIN, STATUT_ATTENTE_REMISE, STATUT_REFUSEE_REMISE, STATUT_ACCORDEE, LIBELLE_STATUT_REMISE } from "../lib/autorisationRemise";
import { ROLES_REMISE_APRES_VENTE, plafondRemiseApresVente, construireRemiseApresVente, appliquerRemiseApresVente } from "../lib/remiseApresVente";
import { articleParCode, mettreAuPanier as ajouterAuPanierCommun, refusPrixSousLeStock } from "../lib/panier";
import { ChampsEntreprise } from "../components/ChampsEntreprise";
import { ENTREPRISE_VIDE, formulaireDepuisEntreprise, critiqueEntreprise, champsIdentite, ficheAvecIdentite } from "../lib/clientEntreprise";
import { mettreVenteALaCorbeille, DUREE_CORBEILLE_JOURS } from "../lib/corbeille";
import { paiementDuDevis } from "../lib/reglement";
import { Field, inputCls, btnDark, Badge, Panel, uAlert, uConfirm, uChoix, uPrompt, AucuneBoutique, IconeWhatsApp, ListeArticles, ARTICLES_VISIBLES, boutonAction, classeLigneDepliable, champRecherche, CochesEnvoi, remonterEnHaut, enTeteFige, celluleFigee, fondLigneDepliable, PastillePaiement, BoutonRond, BoutonEnvoi, CelluleActions, BoutonGeste, GrilleGestes, useBlocDeplieVisible } from "../components/ui";
import { dernierEnvoiPour } from "../lib/suiviEnvoi";
import { imprimerRecuDeVente, imprimerProforma, recuWhatsApp, imprimerRecuVersement, imprimerBon, bonWhatsApp, fichierRecuDeVente, fichierRecuVersement } from "../lib/impression";
// Timo (14/09/2026) : « bon de reprise et bon de retour, les deux » — un
// document à part, jamais le reçu réimprimé (lib/bons.js).
import { bonReprise, bonsRepriseDeVente, articlesDuBon, bonRetour, retoursDeVente } from "../lib/bons";
import { critiqueApporteur, TAUX_APPORTEUR_DEFAUT } from "../lib/apporteurDevis";
import { typeInstallationDuDevis } from "../lib/titreDevis";
import { TYPES_PORTAIL } from "./dimensionnement/Garage";
import { domaineParId, stockActuel, domainesDefinis, tauxParrain, apporteursPossibles, boutiquesVente, bloquerSiLecture, normNom, demandesDe, boutiquesVisibles, boutiqueParDefaut, estCompteFormation, boutiqueRetenue, boutiquesDuMemeEspace, marqueEspace, memeNumero , compteClientPour, construireRetour, refuserSaufAdmin, refuserSaufRoles, ROLES_RETOUR_GARANTIE, refuserSaufAdminPrincipal, estAdminPrincipal, remiseExigeAdmin, plafondRemise, critiqueRemises, aRemiseSurArticle, remiseLigneExigeAdmin, MSG_REMISE_EXCLUSIVE, reprendreProforma, ventesDeProforma, remiseDeProformaGardee, critiqueModifProforma, proformaModifiee, auteurDeLaProforma, proformaAuDelaDuPlafond, filtreEspaceAffichage, comptesAvecCeNumero, recetteDesVentes, totalVenteDuJour, totalDesProformas, caisseChantierDe, assurerBoutiqueTerrain, libelleCaisse, afficheChiffresFormation, chantiersDeLEspaceRegarde, utilisateursDeLEspace } from "../lib/calculs";
import { qteManquante } from "../lib/transfertsStock";
import { useFiltrePeriode } from "../components/FiltrePeriode";
import { bandesDeVersement, intercalerBandes, resumeBande } from "../lib/bandesVersement";
import { BoutiqueTabs } from "../components/SelecteurBoutique";
import { SelecteurArticle } from "../components/SelecteurArticle";
import { ChampSuggestions } from "../components/ChampSuggestions";
import { clientsConnus, propositionsClients, propositionsNumeros } from "../lib/clientsConnus";
import { motifBlocageVente } from "../lib/cloture";
import { envoyerModele, signalerEnvoiImpossible, messagesAvecLigneEnvoi, envoyerRecuSansQuestion, envoyerRecuPdf, envoyerPdfsDansLOrdre, PHRASE_PDF_LENT, PHRASE_PDF_LENT_RIEN } from "../whatsapp";
import { peutEcrireDeSonNumero } from "../lib/numeroPersonnel";
import { motifAttendu, envoiRecuReservation, envoiBon, envoiProforma, finDeValidite, proformaPdfDepuis, proformaModifieePdfDepuis, dateProformaPourMessage, noteProformaModifieeNonPartie, lignePdfNonParti, envoiRemiseApresVente, situationRemiseApresVente } from "../lib/whatsappModeles";
import { lierFacture, champsTravauxDocument, propositionsStock, produitSaisi } from "../lib/travaux";
import { peutEchanger, chiffresEchange, construireEchange, appliquerEchange, montantReprisHorsEchange, echangesDeLaVente, DESTINATION_STOCK, DESTINATION_SAV } from "../lib/echanges";
import { peutVoirInventaire, peutVoirInventaireGeneral } from "../lib/inventaireVentes";
import { InventaireVentes } from "./InventaireVentes";
// 🏗 Étape 2 de la caisse CHANTIER (11/10/2026) : le matériel qui part au chantier.
import { stockAuChantier, peutAcheterPourChantier, chantiersPourAchat, critiqueAchatChantier, construireAchatChantier, argentDuChantier, avertissementMateriel, venteDuChantier, detteDuChantier, nomChantier, totalAchat, critiqueAnnulationAchat, annulerAchatChantier, achatsDe, reservations, avertissementReserve } from "../lib/achatsChantier";
import { CaseAchatChantier, TableAchatsChantier } from "../components/AchatsChantier";
import { imprimerAchatChantier } from "../lib/impression";
import { useRetour } from "../retour";

// ============ VENTES ============
// Convertit les articles d'une vente (déjà nets de leur remise de ligne — voir
// le correctif 2.99.50) en lignes de devis libre, catégorie "Autres
// équipements" : c'est cette catégorie qu'Autre.jsx accepte sans devoir
// appartenir au stock d'une catégorie précise — indispensable puisqu'une
// vente peut mélanger des articles de catégories très différentes.
// ---- La liste des ventes, lisible (capture Timo, 12/09/2026) ----
// Les articles : un par ligne, deux au plus, puis « + N autres ». Timo
// (12/09/2026, seconde capture) : « +1 autre ou +3 autres ne s'affiche pas…
// lorsqu'on clique sur la ligne, la suite apparaît, on clique encore (même
// ligne ou ailleurs) ça revient à 2 lignes » — le survol (title) ne se voit
// pas partout (téléphone, souris qui passe) : c'est le CLIC sur la ligne qui
// déplie (`deplie`), et une seule vente est dépliée à la fois (Ventes.jsx).
// Timo (12/09/2026) : « avoir une sélection forte bien visible pour la ligne
// sélectionnée » — la ligne dépliée a un fond bleu soutenu et une barre
// épaisse à gauche (couleur de l'espace : bleu en réel, violet en formation).
export { ARTICLES_VISIBLES };
export function ArticlesVente({ v, deplie = false }) {
  const repris = (v.reprises || []).reduce((s, r) => s + Number(r.qte || 0), 0);
  return (
    <ListeArticles lignes={lignesVente(v)} deplie={deplie}
      enfants={repris > 0 ? <div className="text-xs font-bold text-amber-700" title={(v.reprises || []).map((r) => `↩ ${r.qte} × ${r.article} repris le ${dFR(r.date)} — ${r.motif}`).join("\n")}>↩ {repris} repris</div> : null} />
  );
}
function lignesVenteEnAutres(v) {
  return lignesVente(v).map((l) => {
    const net = Number(l.qte || 0) * Number(l.pu || 0) - Number(l.remise_ligne || 0);
    // ⚠ Cette vente a DÉJÀ été comptée dans le chiffre d'affaires et les
    // commissions le jour où elle a été encaissée — hors_boutique=true évite
    // de la recompter une seconde fois quand ce nouveau devis deviendra à son
    // tour une vente. Seuls les articles ajoutés APRÈS coup (par le vendeur,
    // dans l'écran qui s'ouvre) entreront dans le CA de cette nouvelle vente.
    return { categorie: "Autres équipements", article: l.article, qte: Number(l.qte || 0), pu: net / Math.max(1, Number(l.qte || 0)), total: net, hors_boutique: true };
  });
}

// 📲 La question d'une vente sans numéro (25/09/2026). Un numéro de moins de
// 8 chiffres (« +228 » seul) ne vaut pas un numéro : le reçu ne partirait pas.
export const QUESTION_SANS_NUMERO = "Le client n'a pas de numéro : il ne recevra pas son reçu sur WhatsApp, et une dette ne pourra pas être relancée.";
export const CHOIX_AJOUTER_CLIENT = "✏️ Ajouter le client (nom et numéro)";
export const CHOIX_CONTINUER_SANS = "Continuer sans les informations du client";
export const numeroManquant = (tel) => String(tel || "").replace(/\D/g, "").length < 8;

// Le prénom et l'entreprise d'un document (devis d'origine, proforma) remis
// dans le formulaire de 💰 Ventes.
const identiteDe = (doc) => ({ prenom: (doc && doc.prenom) || "", entreprise: formulaireDepuisEntreprise(doc && doc.entreprise) });

// Une proforma reprise (🛒 Vendre, ✏️ Modifier) garde la FORME de sa remise :
// libre si elle a été faite en francs, sinon le pourcentage.
const formeRemiseProforma = (pf, r) => (pf && pf.remise_mode === MODE_REMISE_MONTANT && Number(r.remisePct) > 0 && Number(pf.remise_montant) > 0
  ? { remise: r.remisePct ? String(r.remisePct) : "", remiseMode: MODE_REMISE_MONTANT, remiseMontant: String(Math.round(Number(pf.remise_montant))) }
  : { remise: r.remisePct ? String(r.remisePct) : "", remiseMode: "pct", remiseMontant: "" });

// 🏷 UNE case de remise (Timo, 12/10/2026 : « transformer les 2 cas en case
// unique… au-dessus on choisit soit libre ou en % ») : la liste du titre dit
// ce qu'on tape — un pourcentage, ou un montant libre en francs.
export function ChampRemise({ titre, mode, onMode, pct, onPct, montant, onMontant, disabled, title, attr }) {
  const libre = mode === "montant";
  return (
    <div className="block" {...attr}>
      <select value={libre ? "montant" : "pct"} onChange={(e) => onMode(e.target.value)} aria-label={`Type de ${titre.toLowerCase()}`} data-mode-remise
        className="text-xs font-semibold text-slate-500 uppercase tracking-wide bg-white border border-slate-300 rounded px-1 py-0.5">
        <option value="pct">{titre} (%)</option>
        <option value="montant">{titre} libre (F)</option>
      </select>
      <div className="mt-1">
        {libre
          ? <input type="number" min="0" className={inputCls} value={montant} onChange={(e) => onMontant(e.target.value)} placeholder="0" disabled={disabled} title={title} data-remise-montant />
          : <input type="number" min="0" max="100" step="0.1" className={inputCls} value={pct} onChange={(e) => onPct(e.target.value)} placeholder="0" disabled={disabled} title={title} data-remise-pct />}
      </div>
    </div>
  );
}

export function Ventes({ db, save, profile, preRempli, onPreRempliConsomme, onTransformerEnDevis, venteDeplieeInitiale = null, cible = null }) {
  const premiere = boutiqueParDefaut(db, profile, { ecran: "ventes" });
  const [bq, setBq] = useState(profile.boutique || preRempli?.boutique || premiere);
  // ⚠ Voir boutiqueRetenue (lib/calculs.js) : la valeur mémorisée peut être
  // vide (écran ouvert pendant la synchronisation d'ouverture) ou désigner
  // une boutique qui n'existe plus (supprimée, ou effacée par une
  // réinitialisation). Dans les deux cas, on repart de la boutique par
  // défaut plutôt que d'afficher un écran figé ou un nom fantôme.
  const boutique = boutiqueRetenue(db, profile, bq, { ecran: "ventes" });
  const produits = db.produits.filter((p) => p.boutique === boutique);
  // 29/10/2026, Timo : la limite de remise sans administrateur se règle
  // désormais dans ⚙ Paramètres (plafondRemise), 3 % d'office.
  const plafond = plafondRemise(db);
  // 🔒 16/11/2026 : hors administrateur, aucun article du stock sous son prix
  // (lib/panier.js ; la base redit la même chose, securite-53). `toleres` :
  // les lignes d'une proforma qui portaient déjà ce prix.
  const lignesDeLaProforma = (id) => (id ? ((db.proformas || []).find((x) => x.id === id)?.lignes || []) : []);
  const refusPrix = (lignes, toleres = []) => refusPrixSousLeStock(profile, lignes, db.produits, toleres);
  const ficheBoutique = (db.boutiques || []).find((b) => b.nom === boutique) || null;
  const commerciaux = apporteursPossibles(db, profile);
  // ⚠ Filtre par DOMAINE (demande Timo, 18/08/2026) — des familles comme
  // « Câbles » ou « Accessoires » existent dans plusieurs métiers : filtrer
  // par catégorie seule mélangeait les câbles solaires, garage et caméra.
  // Le domaine réduit d'abord au métier ; vide = exactement comme avant.
  // Filtres d'AFFICHAGE seulement : le scan de code-barres, le panier et
  // l'encaissement n'y touchent pas.
  const [dom, setDom] = useState("");
  const produitsDuDomaine = dom ? produits.filter((p) => p.domaine === dom) : produits;
  const categories = [...new Set(produitsDuDomaine.map((p) => p.categorie || "Autre"))].sort();

  const [cat, setCat] = useState("");
  const [sel, setSel] = useState({ produit_id: "", qte: "", pu: "", remF: "", remP: "" });
  const [panier, setPanier] = useState(() => preRempli?.panier || []);
  // 🔄 Dit à la bande « nouvelle version » qu'un panier est en cours (elle prévient avant de recharger).
  useEffect(() => { window.__bmiTravailEnCours = panier.length > 0; return () => { window.__bmiTravailEnCours = false; }; }, [panier.length]);
  // 💳 La carte de fidélité scannée (29/10/2026) : { compte_id, numero, pct, nom }.
  const [carteVente, setCarteVente] = useState(null);
  // 🧾 Le reçu WhatsApp automatique : ce qui s'est passé au dernier
  // encaissement, dit discrètement sous le titre (jamais une fenêtre).
  const [noteRecuWa, setNoteRecuWa] = useState("");
  // 🏗 La case « Chantier » (11/10/2026, « A a ») : le panier part pour un
  // chantier, payé par l'argent du chantier (lib/achatsChantier.js).
  const [pourChantier, setPourChantier] = useState(false);
  const [chantierAchatId, setChantierAchatId] = useState("");
  // Une seule vente dépliée à la fois. Timo (12/09/2026) : « un seul clic pour
  // sélectionner une autre » — cliquer une autre ligne la déplie directement
  // (et replie la précédente) ; seul un clic sur la ligne ouverte la referme.
  // `venteDeplieeInitiale` : pour le banc seul (lire une ligne dépliée), comme `cleInitiale` de 📲 WhatsApp.
  const [venteDepliee, setVenteDepliee] = useState(venteDeplieeInitiale);
  useBlocDeplieVisible(venteDepliee, (id) => `[data-ligne-vente="${id}"]`); // 22/11/2026 : la vente ouverte est amenée à l'écran, détail compris
  const [proformaDepliee, setProformaDepliee] = useState(null); // la ligne dépliée d'une proforma (15/10/2026)
  // ⚠ Demande Timo, après correction du parcours : une demande de transfert
  // NE VIDE PLUS le panier — le vendeur reclique sur "Encaisser la vente"
  // (même panier) une fois l'autre boutique prévenue par téléphone. Ce suivi
  // permet à encaisserVente() de retrouver la demande envoyée et vérifier
  // son statut à chaque nouvelle tentative, sans jamais la renvoyer en double.
  const [transfertEnAttente, setTransfertEnAttente] = useState(null); // { id, dest }
  // ATTENTION : preRempli est vidé dès l'affichage. On garde donc l'origine du
  // devis dans l'état local, sinon elle serait perdue avant l'encaissement.
  const [origineDevis, setOrigineDevis] = useState(() => preRempli?.origineDevis || null);
  // Id de la commande d'origine (si cette vente vient d'une commande validée
  // par un commercial) : permet de retrouver la vente depuis la commande,
  // et donc de savoir si une commande validée a bien été encaissée ou non.
  const [origineCommande, setOrigineCommande] = useState(() => preRempli?.commandeId || null);
  // 🛠 Travaux à crédit (13/09/2026) : le panier vient d'une fiche de travaux ;
  // le reçu (et la dette) reviendront sur cette fiche.
  const [origineTravaux, setOrigineTravaux] = useState(() => preRempli?.travauxId || null);
  // La proforma d'où vient ce panier (Timo, 11/09/2026) : la vente la citera,
  // ce qui permet de savoir ce qu'une proforma est devenue — et de prévenir
  // avant de la reprendre une seconde fois.
  const [origineProforma, setOrigineProforma] = useState(null);
  // ✏️ La proforma en cours de modification (30/09/2026) : { id, numero }.
  const [proformaEnModif, setProformaEnModif] = useState(null);
  // Le devis d'origine : c'est LUI qui porte les frais d'installation et de
  // transport facturés au client. Sans ça, l'écran d'encaissement ne montrait
  // que le total des articles — le vendeur n'avait alors aucune indication du
  // montant RÉEL à demander au client (articles + frais), et la caisse ne
  // comptait jamais ces frais, même quand ils étaient bel et bien encaissés.
  const devisDeLOrigine = (od) => (od
    ? ((db.users || []).find((u) => u.id === od.client_id)?.devis || []).find((d) => d.id === od.devis_id) || null
    : null);
  const devisOrigine = devisDeLOrigine(origineDevis);
  const fraisInstallDevis = Number(devisOrigine?.frais_installation || 0);
  const fraisTransportDevis = Number(devisOrigine?.frais_transport || 0);
  // RÉACTIF à chaque nouveau preRempli — pas seulement au tout premier
  // montage. Depuis que les écrans restent en veille plutôt que d'être
  // redémarrés entre deux visites (2.98.99), un simple useState(() => ...)
  // ne se déclenche plus qu'une fois pour toute la session : si Ventes a
  // déjà été visité avant qu'un devis soit converti, le panier du devis
  // n'arrivait plus jamais. Signalé par Timo : « convertir en vente un
  // devis ne ramène rien dans le panier du vendeur ».
  // ⏱ Un accord de remise ne vaut que 10 minutes : l'écran se met à jour tout seul.
  const [, setTicRemise] = useState(0);
  useEffect(() => { const t = setInterval(() => setTicRemise((n) => n + 1), 20000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (!preRempli) return;
    if (preRempli.boutique) setBq(preRempli.boutique);
    setPanier(preRempli.panier || []);
    setOrigineDevis(preRempli.origineDevis || null);
    setOrigineCommande(preRempli.commandeId || null);
    setOrigineTravaux(preRempli.travauxId || null);
    setApporteurConverti(preRempli.apporteur || null);
    setF((f0) => ({
      ...f0,
      client: preRempli.client || f0.client,
      tel: preRempli.tel || f0.tel,
      remise: preRempli.remise ? String(preRempli.remise) : f0.remise,
      ...(preRempli.remise ? { remiseMode: "pct", remiseMontant: "" } : {}),
      commercial: preRempli.commercial || f0.commercial,
      responsable: preRempli.responsable || f0.responsable,
      rabais: preRempli.rabais || f0.rabais,
      ...identiteDe(preRempli.origineDevis),
      // 💳 Un devis payé en plusieurs fois arrive en « Crédit (dette) », l'avance
      // = son acompte (02/11/2026) ; sinon le paiement repart d'office.
      ...(paiementDuDevis(devisDeLOrigine(preRempli.origineDevis)) || { paiement: PAIEMENTS[0], avance: "" }),
    }));
    if (onPreRempliConsomme) onPreRempliConsomme();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preRempli]);
  const [f, setF] = useState({ ...identiteDe(preRempli?.origineDevis), client: preRempli?.client || "", tel: preRempli?.tel || "", remise: preRempli?.remise ? String(preRempli.remise) : "", paiement: PAIEMENTS[0], avance: "", ...(paiementDuDevis(devisDeLOrigine(preRempli?.origineDevis)) || {}), commercial: preRempli?.commercial || (profile.role === "commercial" ? profile.nom : ""), responsable: preRempli?.responsable || null, rabais: preRempli?.rabais || "" });
  // 🏢 29/09/2026 (Timo) : le prénom (facultatif ici, « C a ») et
  // l'entreprise pour laquelle le client paie. Ils vont sur le reçu, la
  // proforma, la dette — et sur la fiche du client s'il a un compte (« B b »).
  const pourFiche = () => champsIdentite({ prenom: f.prenom, entreprise: f.entreprise });
  const avecFicheClient = (base, compteId) => {
    if (!compteId) return base;
    const id = pourFiche();
    if (!id.prenom && !id.entreprise) return base;
    return { ...base, users: (base.users || []).map((u) => (u.id === compteId ? ficheAvecIdentite(u, id) : u)) };
  };
  // Un client choisi qui a un compte : son prénom et son entreprise reviennent.
  const identiteDuNumero = (tel) => {
    const c = comptesAvecCeNumero(db, profile, tel, 1)[0];
    return c && (c.prenom || c.entreprise) ? { prenom: c.prenom || "", entreprise: formulaireDepuisEntreprise(c.entreprise) } : {};
  };
  // Apporteur d'affaires EXTERNE (pas un utilisateur de l'application)
  const [ext, setExt] = useState({ actif: false, nom: "", tel: "", taux: "", montant: "" });
  // 🤝 L'apporteur NOMMÉ DANS LE DEVIS (Timo, 29/09/2026) : il arrive déjà
  // rempli, avec le pourcentage que le devis a fixé (3 % d'office, ou celui
  // posé par l'administrateur principal). Hors du principal, il ne se change
  // plus ici — et une vente qui n'en portait pas n'en prend un qu'à 3 %,
  // sans montant fixe. ⚠ AU COMPTOIR AUSSI (Timo, 29/09/2026 : « au comptoir
  // ça devrait être bloqué d'office… car la règle existait pour vente normale
  // déjà ») : la même règle que les 3 % de remise, pour toutes les ventes.
  const [apporteurConverti, setApporteurConverti] = useState(() => preRempli?.apporteur || null);
  const apporteurImpose = devisOrigine?.apporteur_externe || apporteurConverti || null;
  const principalVentes = estAdminPrincipal(db, profile);
  const tauxApporteurFige = !principalVentes;
  useEffect(() => {
    if (!apporteurImpose || !apporteurImpose.nom) return;
    setExt({ actif: true, nom: apporteurImpose.nom, tel: apporteurImpose.tel || "", taux: String(apporteurImpose.taux ?? TAUX_APPORTEUR_DEFAUT), montant: "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [devisOrigine?.id, apporteurConverti]);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");

  const produitsFiltres = cat ? produitsDuDomaine.filter((p) => (p.categorie || "Autre") === cat) : produitsDuDomaine;
  const dansPanier = (pid) => panier.reduce((s, l) => s + (l.produit_id === pid ? Number(l.qte) : 0), 0);
  const dispoRestant = (p) => stockActuel(db, p) - dansPanier(p.id);

  const choisir = (id) => {
    // Recherche dans TOUS les produits de la boutique (plus robuste)
    const p = produits.find((x) => x.id === id);
    setSel({ produit_id: id, qte: "1", pu: p && p.prix_vente != null ? String(p.prix_vente) : "", remF: "", remP: "" });
    // La catégorie (et le domaine) de l'article choisi s'affichent
    // automatiquement dans les filtres — un article scanné hors filtre ne
    // doit pas laisser des filtres incohérents avec la ligne affichée.
    if (p) { setCat(p.categorie || "Autre"); if (p.domaine) setDom(p.domaine); }
  };

  // ---- REMISE LIGNE : deux champs liés. Taper des FCFA calcule le %,
  // taper un % calcule les FCFA — toujours sur la base qté × prix unitaire.
  // 12/10/2026 (Timo : « transformer les 2 cas en case unique… au-dessus on
  // choisit soit libre soit en % ») : UNE case, et la liste au-dessus dit
  // laquelle on tape ; le choix reste d'un article à l'autre. ----
  const [modeRemiseLigne, setModeRemiseLigne] = useState("pct");
  const baseLigne = () => Number(sel.qte || 0) * Number(sel.pu || 0);
  const saisirRemF = (txt) => {
    const base = baseLigne();
    const f_ = Math.max(0, Number(txt || 0));
    setSel({ ...sel, remF: txt, remP: base > 0 && txt !== "" ? String(Math.round((f_ / base) * 1000) / 10) : "" });
  };
  const saisirRemP = (txt) => {
    const base = baseLigne();
    const p_ = Math.max(0, Number(txt || 0));
    setSel({ ...sel, remP: txt, remF: base > 0 && txt !== "" ? String(Math.round((base * p_) / 100)) : "" });
  };

  const mettreAuPanier = (p, q, pu, remiseLigne = 0) => setPanier((pan) => ajouterAuPanierCommun(pan, p, q, pu, remiseLigne));

  const ajouterAuPanier = () => {
    const p = produits.find((x) => x.id === sel.produit_id);
    const q = Number(sel.qte);
    if (!p || !q || q <= 0 || !sel.pu) { setMsg("Choisissez un article, la quantité et le prix."); return; }
    { const refusP = refusPrix([{ produit_id: p.id, article: p.nom, pu: sel.pu }], lignesDeLaProforma(proformaEnModif?.id || origineProforma?.id)); if (refusP) { setMsg(refusP); uAlert(`🔒 ${refusP}`); return; } }
    // ⚠ Demande Timo (vraie insuffisance) : un article en rupture ne doit PAS
    // bloquer l'ajout au panier — un vendeur suivant un devis déjà signé par
    // le client doit pouvoir continuer la vente ; c'est SEULEMENT au moment
    // d'encaisser que l'app tranche (vente immédiate si stock dispo, sinon
    // proposition de réservation prépayée — voir encaisserVente()).
    if (q > dispoRestant(p)) { setMsg(`⚠ Stock insuffisant pour « ${p.nom} » (${dispoRestant(p)} disponible) — ajouté quand même, l'encaissement proposera une réservation, un ravitaillement ou un transfert si besoin.`); }
    else { setMsg(""); }
    const remL = Math.max(0, Number(sel.remF || 0));
    if (remL > q * Number(sel.pu)) { setMsg("La remise de la ligne ne peut pas dépasser son montant."); return; }
    // Timo (10/09/2026) : remise sur un article > 3 % → administrateur seul ;
    // remise sur un article ET remise générale → jamais (l'une ou l'autre).
    if (remL > 0 && remiseGeneraleSaisie) { uAlert(`🔒 ${MSG_REMISE_EXCLUSIVE}`); return; }
    if (remL > 0 && profile.role !== "admin" && remiseLigneExigeAdmin({ qte: q, pu: sel.pu, remise_ligne: remL }, plafond)) { uAlert(`🔒 Une remise supérieure à ${plafond} % sur un article est réservée à l'administrateur. Ramenez-la à ${plafond} % au plus.`); return; }
    mettreAuPanier(p, q, sel.pu, remL);
    setSel({ produit_id: "", qte: "", pu: "", remF: "", remP: "" });
  };

  // Lecteur de code-barres USB : il « tape » le code puis Entrée
  const scanner = (e) => {
    if (e.key !== "Enter") return;
    const c = code.trim();
    setCode("");
    if (!c) return;
    // 💳 Une CARTE DE FIDÉLITÉ se scanne dans la même case (Timo, 29/10/2026) :
    // le client se remplit, sa remise s'applique, FIXE. Cherchée dans l'espace
    // regardé seulement (le mur) ; une carte remplacée ou retirée est refusée.
    if (estCodeCarte(c)) {
      const r = trouverCarte(utilisateursDeLEspace(db, profile), c, pctCommunCarte(db.boutiques));
      if (r.refus) { setMsg(r.refus); uAlert(r.refus); return; }
      if (aRemiseSurArticle(panier)) { uAlert("💳 Le panier porte une remise sur un article : avec la carte de fidélité, c'est sa remise seule. Retirez d'abord la remise de l'article."); return; }
      const nom = r.compte.nom_base || r.compte.nom;
      setCarteVente({ compte_id: r.compte.id, numero: r.carte.numero, pct: Number(r.carte.pct), commune: r.carte.commune, nom: [nom, r.compte.prenom].filter(Boolean).join(" ") });
      setF({ ...f, client: nom, tel: r.compte.tel || "", ...(r.compte.prenom ? { prenom: r.compte.prenom } : {}), remise: String(r.carte.pct), remiseMode: "pct", remiseMontant: "" });
      setMsg(`💳 Carte ${r.carte.numero} : ${nom} — remise de ${r.carte.pct} %${r.carte.commune ? " (remise commune)" : ""}. Vérifiez que c'est bien lui.`);
      return;
    }
    const p = articleParCode(produits, c);
    if (!p) { setMsg(`Aucun article avec le code « ${c} » dans ${boutique}. Assignez les codes dans l'onglet Stocks.`); return; }
    if (dispoRestant(p) < 1) { setMsg(`⚠ Stock épuisé pour « ${p.nom} » — ajouté quand même, l'encaissement proposera une réservation, un ravitaillement ou un transfert si besoin.`); }
    else { setMsg(""); }
    mettreAuPanier(p, 1, p.prix_vente);
  };

  const retirer = (i) => setPanier(panier.filter((_, j) => j !== i));

  const brut = panier.reduce((s, l) => s + Number(l.qte) * Number(l.pu) - Number(l.remise_ligne || 0), 0);
  const totalRemisesLigne = panier.reduce((s, l) => s + Number(l.remise_ligne || 0), 0);
  // 💲 La remise générale en % (d'office) ou en MONTANT LIBRE (12/10/2026) : une
  // remise libre ne dépasse pas les articles, et son pourcentage ÉQUIVALENT est
  // ce que lisent la limite des 3 %, le serveur et les documents.
  const remiseLibre = f.remiseMode === MODE_REMISE_MONTANT;
  const remise = remiseLibre ? Math.min(montantSaisi(f.remiseMontant), Math.max(0, Math.round(brut))) : Math.round((brut * Number(f.remise || 0)) / 100);
  const remisePct = remiseLibre ? pctEquivalent(remise, brut) : Number(f.remise || 0);
  const remiseGeneraleSaisie = remiseLibre ? montantSaisi(f.remiseMontant) > 0 : Number(f.remise || 0) > 0;
  const champsModeRemise = remiseLibre ? { remise_mode: MODE_REMISE_MONTANT } : {};
  const texteRemise = remiseLibre ? `remise libre = −${fmt(remise)}` : `remise ${remisePct} % = −${fmt(remise)}`;
  // RABAIS COMMERCIAL : le commercial l'offre au client sur SA commission.
  // Il est plafonné au montant de sa commission — il ne peut pas donner ce qu'il n'a pas.
  const apporteurUser = db.users.find((u) => u.nom === f.commercial);
  const tauxCom = Number(apporteurUser?.taux_commission || 0);
  const rabaisMax = Math.round(((brut - remise) * tauxCom) / 100);
  // ⚠ Plafonné dans les DEUX sens (audit du 29/08/2026) : Math.min seul
  // laissait passer un montant NÉGATIF tapé par erreur — et comme le rabais
  // se SOUSTRAIT du total, « −50 000 » AUGMENTAIT la facture du client de
  // 50 000 F. Le champ porte min="0", mais un navigateur n'empêche pas de
  // taper la valeur.
  const rabais = Math.max(0, Math.min(Number(f.rabais || 0), rabaisMax));
  const total = brut - remise - rabais;
  // Ce que le vendeur doit RÉELLEMENT demander au client : le total des
  // articles, PLUS les frais d'installation et de transport du devis d'origine
  // (qui, eux, n'entrent jamais dans le chiffre d'affaires — voir plus haut).
  const totalAEncaisser = total + fraisInstallDevis + fraisTransportDevis;

  // 🏗 L'ACHAT POUR UN CHANTIER (Timo, 11/10/2026 — étape 2 de la caisse
  // CHANTIER) : le gérant et l'administrateur ; jamais sur un devis encaissé,
  // des travaux ou une proforma en modification. Les chantiers proposés (G) :
  // ceux de l'espace REGARDÉ, nés d'un devis « 🔧 Avec installation », pas
  // encore réceptionnés. Prix de la boutique, remises comme au comptoir (B b).
  const voitCaseChantier = peutAcheterPourChantier(profile) && !origineDevis && !origineTravaux && !proformaEnModif;
  const chantiersEspace = chantiersDeLEspaceRegarde(db, profile);
  const chantiersAchat = chantiersPourAchat(chantiersEspace);
  const enAchatChantier = voitCaseChantier && pourChantier;
  const chantierAchat = enAchatChantier ? chantiersAchat.find((c) => c.id === chantierAchatId) || null : null;
  const totalPanierAchat = Math.max(0, brut - remise);
  // 🔒 Le matériel réservé (12/10/2026, « B a ») : les devis « Avec
  // installation » payés dont le matériel attend l'achat du chantier.
  const reservesEspace = reservations({ chantiers: chantiersEspace, ventes: db.ventes });
  const questionReserve = (lignes, sauf = null) => avertissementReserve({ panier: lignes, produits, stock: (p) => stockActuel(db, p), liste: reservesEspace, boutique, sauf });

  // Commission de l'apporteur externe : soit un pourcentage du total, soit un montant fixe.
  const commissionExt = (montantVente) => {
    if (!ext.actif || !ext.nom.trim()) return 0;
    const fixe = Number(ext.montant || 0);
    if (fixe > 0) return Math.round(fixe);
    const pct = Number(ext.taux || 0);
    return pct > 0 ? Math.round((montantVente * pct) / 100) : 0;
  };
  const apporteurExterne = (montantVente) => {
    if (!ext.actif || !ext.nom.trim()) return null;
    return {
      nom: ext.nom.trim(), tel: ext.tel.trim(),
      taux: Number(ext.montant || 0) > 0 ? 0 : Number(ext.taux || 0),
      montant: commissionExt(montantVente),
      payee: false,
    };
  };

  // ---- PROFORMA ----
  // Un client demande juste un prix. Le proforma N'EST PAS une vente : aucun stock
  // déduit, rien dans le chiffre d'affaires. On l'émet, on l'envoie, on l'imprime.
  const numeroProforma = () => "PRF-" + Date.now().toString(36).toUpperCase().slice(-6);

  const construireProforma = () => ({
    // ✏️ Une proforma modifiée GARDE son numéro.
    numero: proformaEnModif?.numero || numeroProforma(),
    date: dFR(today()),
    // 🧾 23/10/2026 (« c, lance ») : « Établi par » sur la proforma = le NOM DE
    // CONNEXION de qui l'a établie, comme sur les reçus ; une proforma
    // modifiée garde son auteur (proformaModifiee ne change pas `par`).
    par: (proformaEnModif && (db.proformas || []).find((x) => x.id === proformaEnModif.id)?.par) || profile.nom,
    boutique,
    client: f.client || "",
    tel: f.tel || "",
    ...champsIdentite({ prenom: f.prenom, entreprise: f.entreprise }),
    lignes: panier.map((l) => ({
      // ⚠ Timo (11/09/2026) : `produit_id` GARDÉ à l'émission — c'est lui qui
      // permet de reprendre la proforma au panier plus tard, avec la bonne
      // sortie de stock. Les proformas émises avant ne l'ont pas : elles sont
      // retrouvées par leur nom (reprendreProforma, lib/calculs.js).
      produit_id: l.produit_id || null,
      article: l.article || (produits.find((x) => x.id === l.produit_id)?.nom) || "Article",
      qte: Number(l.qte), pu: Number(l.pu), remise_ligne: Number(l.remise_ligne || 0),
      total: Number(l.qte) * Number(l.pu) - Number(l.remise_ligne || 0),
    })),
    // La remise globale saisie dans la machine s'applique aussi à la proforma :
    // le client voit le sous-total, la remise, et le total net — comme sur le reçu.
    sous_total: brut,
    // ⚠ DÉFAUT TROUVÉ EN AUDIT (20/08/2026) : `remise` est un MONTANT en
    // francs (calculé plus haut à partir de `remisePct`), mais il était
    // enregistré comme un POURCENTAGE puis réinjecté dans un calcul de
    // pourcentage. Sur 100 000 F et 10 % de remise, la proforma annonçait
    // « 10000 % », une remise de 10 000 000 F et un total de −9 900 000 F —
    // et ce document partait tel quel en PDF, sur WhatsApp et dans
    // l'historique. Le pourcentage et le montant sont maintenant chacun à
    // leur place.
    remise_pct: remisePct,
    remise_montant: remise,
    ...champsModeRemise,
    total: brut - remise,
    validite: "15 jours",
  });

  // Rend la proforma RANGÉE, ou null si l'enregistrement est refusé
  // (modification refusée) : le PDF et le message WhatsApp ne partent alors
  // pas. ✏️ 13/11/2026 : la proforma rangée, et non plus `true` — une
  // proforma MODIFIÉE garde sa date d'origine, ses documents la lisent là.
  // 🧹 13/11/2026 (Timo : « pourquoi le panier n'est pas vidé à la suite d'un
  // proforma » → « a, lance ») : une proforma ENREGISTRÉE (émise ou modifiée,
  // WhatsApp, impression ou 💾) vide le panier, le client et la remise, comme
  // une vente — sinon le client suivant héritait du panier d'avant, et un
  // second clic fabriquait une seconde proforma. Si le client achète tout de
  // suite : 🧾 Proformas → 🛒 Vendre la remet au panier. ⚠ Jamais quand le
  // panier vient d'un devis, d'une commande ou de travaux à encaisser : il
  // attend son encaissement. Les documents lisent la proforma, jamais le panier.
  const viderApresProforma = () => {
    if (origineDevis || origineCommande || origineTravaux) return;
    setPanier([]);
    setCarteVente(null);
    setOrigineProforma(null);
    setF({ ...identiteDe(null), client: "", tel: "", remise: "", remiseMode: "pct", remiseMontant: "", paiement: PAIEMENTS[0], avance: "", statutArticle: "", commercial: profile.role === "commercial" ? profile.nom : "", rabais: "" });
    setExt({ actif: false, nom: "", tel: "", taux: "", montant: "" });
    setApporteurConverti(null);
  };

  const enregistrerProforma = (pf) => {
    // ✏️ Une modification REMPLACE la proforma (même id, même numéro) et
    // laisse sa trace — revérifiée DANS le geste, sur la fiche fraîche.
    if (proformaEnModif) {
      const avant = (db.proformas || []).find((x) => x.id === proformaEnModif.id);
      const refus = critiqueModifProforma(db, avant, profile);
      if (refus) { uAlert(`🔒 ${refus}`); return null; }
      const nouvelle = proformaModifiee(avant, { ...pf, ...champsIdentite(pf) }, profile);
      save({ ...db, proformas: (db.proformas || []).map((x) => (x.id === avant.id ? nouvelle : x)) },
        `✏️ Proforma ${avant.numero} modifiée par ${profile.nom} (${fmt(avant.total)} → ${fmt(nouvelle.total)})`);
      setProformaEnModif(null);
      viderApresProforma();
      return nouvelle;
    }
    // On garde une trace (liste visible par vendeur / resp. commercial / admin).
    const ligne = { id: uid(), date: today(), ts: maintenantISO(),
      numero: pf.numero, boutique, client: pf.client, tel: pf.tel, ...champsIdentite(pf),
      sous_total: pf.sous_total, remise_pct: pf.remise_pct, remise_montant: pf.remise_montant,
      // 🧾 19/10/2026 : le MODE de la remise se garde aussi (« libre » restait
      // écrit nulle part : la réimpression et la reprise la lisaient en %).
      ...(pf.remise_mode ? { remise_mode: pf.remise_mode } : {}),
      total: pf.total, lignes: pf.lignes, par: profile.nom, par_id: profile.id };
    save({ ...db, proformas: [ligne, ...(db.proformas || [])] }, `Proforma ${pf.numero} émis par ${profile.nom} (${fmt(pf.total)})`);
    viderApresProforma();
    return ligne;
  };

  // ✏️ La proforma telle que ses DOCUMENTS la montrent (13/11/2026, Timo,
  // « C oui ») : le panier qu'on vient d'enregistrer, à la date RANGÉE — celle
  // d'origine pour une proforma modifiée, jamais celle du jour — et avec sa
  // modification (`modifie_le`), que le PDF et l'impression écrivent
  // (« Modifiée le … — remplace la version précédente », lib/core.js).
  const proformaDuDocument = (pf, rangee) => ({
    ...pf,
    date: dFR(rangee.date) || pf.date,
    ...(rangee.modifie_le ? { modifie_le: rangee.modifie_le } : {}),
  });

  // ---- ✏️ MODIFIER UNE PROFORMA (Timo, 30/09/2026, « a, 2 oui, 3 oui ») ----
  // Règle pure : critiqueModifProforma (calculs.js). Le panier se remplit
  // comme pour 🛒 Vendre ; « 💾 Enregistrer la proforma modifiée » la
  // remplace (même numéro, trace), et 🧾 / 🖨️ l'enregistrent aussi avant de
  // l'envoyer ou de l'imprimer. Rien ne part au client tout seul.
  const modifierLaProforma = async (pf) => {
    const refus = critiqueModifProforma(db, pf, profile);
    if (refus) { uAlert(`🔒 ${refus}`); return; }
    const r = reprendreProforma(db, pf, boutique);
    if (r.refus) { uAlert(`🔒 ${r.refus}`); return; }
    // Un article introuvable ne rentre pas au panier : l'enregistrer le
    // ferait disparaître de l'offre en silence.
    if (r.introuvables.length) { uAlert(`🔒 La proforma N° ${pf.numero} porte des articles introuvables dans le stock de ${boutique} (${r.introuvables.join(", ")}) : la modifier les ferait disparaître. Établissez une nouvelle proforma.`); return; }
    if (panier.length > 0 && !await uConfirm(`Le panier contient déjà ${panier.length} article(s).\n\nLe remplacer par la proforma ${pf.numero} pour la modifier ?`)) return;
    setPanier(r.panier);
    setOrigineProforma(null);
    setProformaEnModif({ id: pf.id, numero: pf.numero });
    setF({ ...f, client: pf.client || "", tel: pf.tel || "", ...formeRemiseProforma(pf, r), ...identiteDe(pf) });
    setVueListe("ventes");
    setMsg(r.remiseEcartee ? "⚠ Remise générale écartée : une remise est déjà accordée sur un article (l'une ou l'autre)." : "");
    remonterEnHaut(true);
  };

  // ✏️ 13/11/2026 (Timo : « Proforma modifié… un modèle de message à renvoyer
  // au client avec pdf » → « A a ») : enregistrée, la proforma MODIFIÉE se
  // RENVOIE au client après UNE question — « Renvoyer… avec son PDF ? ». Oui :
  // `proformaWhatsApp` la renvoie (le PDF, puis le numéro BMI) sans la
  // réenregistrer ni reposer la question. Non : elle est seulement enregistrée.
  // Sans numéro, ou en formation, aucune question (rien ne partirait du numéro
  // BMI) : l'écran dit comment la remettre.
  const enregistrerModifProforma = async () => {
    if (panier.length === 0) { setMsg("Une proforma porte au moins un article."); return; }
    if (remiseExigeAdmin(remisePct, plafond) && profile.role !== "admin") { uAlert(`🔒 Une remise supérieure à ${plafond} % est réservée à l'administrateur.`); return; }
    { const refusR = critiqueRemises(panier, remisePct, remise, profile.role, plafond); if (refusR) { uAlert(`🔒 ${refusR}`); return; } }
    { const refusP = refusPrix(panier, lignesDeLaProforma(proformaEnModif?.id)); if (refusP) { uAlert(`🔒 ${refusP}`); return; } }
    { const refusE = critiqueEntreprise(f.entreprise); if (refusE) { uAlert(refusE); return; } }
    const brute = construireProforma();
    const rangee = enregistrerProforma(brute);
    if (!rangee) return;
    const pf = proformaDuDocument(brute, rangee);
    const bqPf = infoBq(pf.boutique);
    const surPapier = "Pour la remettre au client sur papier : 🧾 Proformas → 🖨️ Réimprimer.";
    if (!envoiDeLaProforma(pf, bqPf) || bqPf.formation) {
      setMsg(`✅ Proforma ${pf.numero} modifiée (même numéro). ${bqPf.formation ? "🎓 Espace formation : aucun message WhatsApp ne part d'ici." : "Aucun numéro sur cette proforma : rien n'est renvoyé au client."} ${surPapier}`);
      return;
    }
    setMsg(`✅ Proforma ${pf.numero} modifiée (même numéro).`);
    if (!await uConfirm(`✅ Proforma N° ${pf.numero} modifiée (même numéro).\n\nRenvoyer la proforma modifiée à ${pf.client || "ce client"} (${pf.tel}) du numéro WhatsApp BMI, avec son PDF ?\n\nAnnuler : elle reste enregistrée, rien n'est envoyé au client.`)) {
      setMsg(`✅ Proforma ${pf.numero} modifiée (même numéro). Rien n'est envoyé au client. ${surPapier}`);
      return;
    }
    await proformaWhatsApp({ pf });
  };

  // ---- 🛒 REPRENDRE UNE PROFORMA (Timo, 11/09/2026) ----
  // Le client revient avec son offre de prix : le panier se remplit tout seul.
  // Règle pure : reprendreProforma (lib/calculs.js). Rien n'est enregistré ici,
  // le vendeur vérifie puis encaisse normalement.
  // ---- 🏷 LA REMISE PONCTUELLE AUTORISÉE À DISTANCE (Timo, 29/10/2026) ----
  // Le vendeur ou le gérant DEMANDE (motif obligatoire) ; tout administrateur
  // ACCORDE ou REFUSE ; l'accord vaut pour ce panier seul (lib/autorisationRemise.js).
  const proposerDemandeRemise = async (pourquoi) => {
    const offre = { panier, remisePct, tel: f.tel };
    const enAttente = demandeDeLOffre(ficheBoutique, offre, STATUT_ATTENTE_REMISE);
    if (enAttente) {
      setMsg("⏳ Remise demandée : en attente d'un administrateur.");
      uAlert(`⏳ Votre demande de remise pour ce panier attend la réponse d'un administrateur (envoyée le ${dFR(enAttente.date)} à ${enAttente.heure}).\n\nGardez le panier tel quel : dès qu'elle est accordée, cliquez à nouveau sur « Encaisser ».`);
      return;
    }
    const refusee = demandeDeLOffre(ficheBoutique, offre, STATUT_REFUSEE_REMISE);
    const choix = await uChoix(`${pourquoi}${refusee ? `\n\n✖ Une demande pour ce même panier a été refusée par ${refusee.decide_par} : ${refusee.motif_refus}` : ""}\n\nVous pouvez demander l'accord d'un administrateur : il reçoit une notification et répond depuis 💰 Ventes. L'accord ne vaudra que pour CE panier, CETTE remise et CE client.`,
      ["📨 Demander l'autorisation"]);
    if (choix !== "📨 Demander l'autorisation") return;
    const motif = await uPrompt(`Remise de ${remiseLibre ? fmt(remise) : `${remisePct} %`} pour ${f.client || "ce client"} (${fmt(brut)} d'articles).\n\nPourquoi cette remise ? (obligatoire — l'administrateur le lira)`, "");
    if (motif === null) return;
    const demande = construireDemandeRemise({ profile, boutique, panier, remisePct, remise, remiseMode: remiseLibre ? MODE_REMISE_MONTANT : null, brut, client: f.client, tel: f.tel, motif });
    const refus = critiqueDemandeRemise(demande);
    if (refus) { uAlert(refus); return; }
    save({ ...db, boutiques: poserDemandeRemise(db.boutiques, demande) },
      `🏷 Remise de ${remiseLibre ? fmt(remise) : `${remisePct} %`} demandée par ${profile.nom} pour ${demande.client} (${fmt(brut)}) — ${boutique} — motif : ${demande.motif}`);
    setMsg("📨 Remise demandée à un administrateur. Gardez le panier : dès qu'elle est accordée, encaissez.");
    uAlert("📨 Demande envoyée à tous les administrateurs.\n\nGardez le panier tel quel. Quand la réponse arrive (« Mes demandes de remise », juste au-dessus du panier), cliquez à nouveau sur « Encaisser ».");
  };

  // L'administrateur décide, sur la fiche FRAÎCHE de la boutique.
  const deciderRemise = async (d, accorder) => {
    if (bloquerSiLecture(db, profile)) return;
    if (refuserSaufAdmin(profile, "Accorder ou refuser une remise")) return;
    const fraiche = demandesRemiseDe((db.boutiques || []).find((b) => b.nom === d.boutique)).find((x) => x.id === d.id);
    let motif = "";
    if (accorder) {
      if (!await uConfirm(`Accorder à ${d.par} une remise de ${d.remise_mode === MODE_REMISE_MONTANT ? fmt(d.remise_montant) : `${d.remise_pct} %`} (−${fmt(d.remise_montant)}) pour ${d.client} — ${d.boutique} ?\n\nArticles : ${fmt(d.sous_total)} → ${fmt(d.sous_total - d.remise_montant)}\nMotif : ${d.motif}\n\nL'accord ne vaut que pour ce panier, une seule fois.`)) return;
    } else {
      motif = await uPrompt(`Refuser la remise demandée par ${d.par} pour ${d.client} ?\n\nMotif du refus (obligatoire — ${d.par} le lira) :`, "");
      if (motif === null) return;
    }
    const refus = critiqueDecisionRemise({ profile, demande: fraiche, motif, refus: !accorder });
    if (refus) { uAlert(`🔒 ${refus}`); return; }
    save({ ...db, boutiques: accorder ? accorderRemise(db.boutiques, fraiche, profile) : refuserRemise(db.boutiques, fraiche, profile, motif) },
      accorder
        ? `✅ Remise de ${fraiche.remise_pct} % (−${fmt(fraiche.remise_montant)}) ACCORDÉE par ${profile.nom} à ${fraiche.par} pour ${fraiche.client} — ${fraiche.boutique}`
        : `✖ Remise de ${fraiche.remise_pct} % REFUSÉE par ${profile.nom} à ${fraiche.par} pour ${fraiche.client} — ${fraiche.boutique} — motif : ${String(motif).trim()}`);
  };

  // Une demande accordée remise au panier (le vendeur a servi un autre client entre-temps).
  const remettreAuPanier = async (d) => {
    const r = reprendreProforma(db, { boutique: d.boutique, lignes: d.lignes, remise_pct: d.remise_pct }, boutique);
    if (r.refus) { uAlert(`🔒 ${r.refus}`); return; }
    if (r.introuvables.length) { uAlert(`🔒 Introuvables dans le stock de ${boutique} : ${r.introuvables.join(", ")}. L'accord ne vaut que pour le panier tel quel : refaites une demande.`); return; }
    if (panier.length > 0 && !await uConfirm(`Le panier contient déjà ${panier.length} article(s).\n\nLe remplacer par le panier de la remise accordée (${d.client}) ?`)) return;
    setPanier(r.panier);
    setF({ ...f, client: d.client === "Client non renseigné" ? "" : d.client, tel: d.tel || "", ...formeRemiseProforma(d, r) });
    setMsg(`🏷 Panier de ${d.client} remis, avec la remise accordée par ${d.decide_par}. Vérifiez, puis encaissez.`);
    remonterEnHaut(true);
  };
  const annulerMaDemande = async (d) => {
    const vivante = d.statut === STATUT_ATTENTE_REMISE || (d.statut === STATUT_ACCORDEE && !accordExpire(d));
    if (vivante && !await uConfirm(`Annuler votre demande de remise pour ${d.client} ?`)) return;
    save({ ...db, boutiques: annulerDemandeRemise(db.boutiques, d) }, `🏷 Demande de remise pour ${d.client} annulée par ${profile.nom} — ${d.boutique}`);
  };

  const reprendreLaProforma = async (pf) => {
    const r = reprendreProforma(db, pf, boutique);
    if (r.refus) { uAlert(`🔒 ${r.refus}`); return; }
    if (!r.panier.length) { uAlert(`Aucun article de cette proforma n'a été retrouvé dans le stock de ${boutique}.${r.introuvables.length ? `\n\nIntrouvables : ${r.introuvables.join(", ")}` : ""}`); return; }
    // Déjà encaissée ? On PRÉVIENT, on ne bloque pas : un client peut
    // recommander le même matériel. Ce sera une vente neuve, avec son numéro.
    const dejaVendue = ventesDeProforma(db, pf);
    if (dejaVendue.length && !await uConfirm(
      `⚠ Cette proforma a déjà été encaissée le ${dFR(dejaVendue[0].date)} — reçu ${numeroRecu(dejaVendue[0])}${dejaVendue.length > 1 ? `\n(et ${dejaVendue.length - 1} autre(s) fois)` : ""}.\n\nVendre de nouveau à partir de cette proforma ?\n\nCe sera une NOUVELLE vente, avec un nouveau numéro de reçu.`
    )) return;
    if (panier.length > 0 && !await uConfirm(`Le panier contient déjà ${panier.length} article(s).\n\nLe remplacer par la proforma ${pf.numero} ?`)) return;
    setPanier(r.panier);
    setOrigineProforma({ id: pf.id, numero: pf.numero });
    setF({ ...f, client: pf.client || f.client, tel: pf.tel || f.tel, ...formeRemiseProforma(pf, r), ...(pf.prenom || pf.entreprise ? identiteDe(pf) : {}) });
    setVueListe("ventes");
    const avis = [
      `🛒 Proforma ${pf.numero} : ${r.panier.length} article(s) au panier. Vérifiez, puis encaissez.`,
      r.introuvables.length ? `⚠ Introuvable(s) dans ${boutique}, à ajouter à la main : ${r.introuvables.join(", ")}.` : "",
      r.prixChanges.length ? `⚠ Prix changés depuis : ${r.prixChanges.map((c) => `${c.article} ${fmt(c.propose)} → ${fmt(c.aujourdhui)}`).join(" ; ")}. Le prix de la proforma est gardé.` : "",
      r.remiseEcartee ? `⚠ Remise générale écartée : une remise est déjà accordée sur un article (l'une ou l'autre).` : "",
    ].filter(Boolean).join(" ");
    setMsg(avis);
    remonterEnHaut(true);
  };

  // Le message `proforma` (ses huit trous, lib/whatsappModeles.js) ; null sans
  // numéro. ✏️ 13/11/2026 : une proforma MODIFIÉE garde sa date d'origine dans
  // le message, suivie de la modification (« du 13/11/2026, modifiée le
  // 14/11/2026 ») ; son offre court 15 jours depuis la MODIFICATION — comme
  // son PDF (« à compter du ») et le message `proforma_modifiee_pdf`.
  const envoiDeLaProforma = (pf, bqPf) => envoiProforma({
    proforma: { ...pf, date: dateProformaPourMessage(pf.date, dateModificationProforma(pf)) },
    boutique: bqPf,
    fin: dFR(finDeValidite(pf.modifie_le ? String(pf.modifie_le).slice(0, 10) : today(), 15)),
    fmt,
  });

  // ✏️ 13/11/2026 (« A a ») : `renvoi` = { pf } quand « 💾 Enregistrer la
  // proforma modifiée » vient de l'enregistrer et que « Renvoyer… ? » a eu
  // « Oui » : on ne la réenregistre pas, on ne repose pas la question. Sans
  // `renvoi` (🧾), on vérifie, on enregistre, puis la question — comme avant.
  // ⚠ Le bouton 🧾 l'appelle par `() => proformaWhatsApp()` : le clic ne doit
  // jamais être pris pour un renvoi.
  const proformaWhatsApp = async (renvoi = null) => {
    let pf = renvoi ? renvoi.pf : null;
    if (!renvoi) {
      if (panier.length === 0) { setMsg("Ajoutez au moins un article avant d'émettre un proforma."); return; }
      if (remiseExigeAdmin(remisePct, plafond) && profile.role !== "admin") { uAlert(`🔒 Une remise supérieure à ${plafond} % est réservée à l'administrateur.`); return; }
      { const refusR = critiqueRemises(panier, remisePct, remise, profile.role, plafond); if (refusR) { uAlert(`🔒 ${refusR}`); return; } }
    { const refusP = refusPrix(panier, lignesDeLaProforma(proformaEnModif?.id)); if (refusP) { uAlert(`🔒 ${refusP}`); return; } }
      { const refusE = critiqueEntreprise(f.entreprise); if (refusE) { uAlert(refusE); return; } }
      const brute = construireProforma();
      // ✅ 08/12/2026 (Timo : « il n'y a pas de message de confirmation… que le
      // vendeur, gérant ou admin confirme avant que la proforma soit envoyée ») :
      // la question vient AVANT tout — rien n'est enregistré ni téléchargé tant
      // qu'on n'a pas dit oui ; Annuler laisse le panier tel quel.
      if (!proformaEnModif && !await uConfirm(`Émettre et envoyer la proforma pour ${brute.client || "ce client"}${brute.tel ? ` (${brute.tel})` : ""} ?\n\nTotal : ${fmt(brute.total)}.\n\nAnnuler : rien n'est enregistré ni envoyé.`)) return;
      const rangee = enregistrerProforma(brute);
      if (!rangee) return;
      // ✏️ « C oui » : le document d'une proforma MODIFIÉE garde sa date
      // d'origine et dit sa modification — lues sur la proforma RANGÉE.
      pf = proformaDuDocument(brute, rangee);
    }
    // ✏️ Le jour de la modification ("" pour une proforma jamais modifiée).
    const modifiee = dateModificationProforma(pf);
    const lignes = [
      `*FACTURE PROFORMA* — BMI TOGO`,
      `N° ${pf.numero} · ${pf.date}`,
      ...(modifiee ? [`✏️ ${mentionModificationProforma(pf)}`] : []),
      ``,
      // 🧾 19/10/2026 : la remise d'un article se lit sur sa ligne, et la
      // remise générale par LA règle des documents (« 4,76 % », rien en libre).
      ...pf.lignes.map((l) => `• ${l.article} ×${l.qte} : ${l.total.toLocaleString("fr-FR")} F${Number(l.remise_ligne || 0) > 0 ? ` (remise -${Number(l.remise_ligne).toLocaleString("fr-FR")} F)` : ""}`),
      ``,
      ...(pf.remise_montant > 0 ? [`Sous-total : ${pf.sous_total.toLocaleString("fr-FR")} F`, `Remise${pctRemiseLisible(pf)} : -${pf.remise_montant.toLocaleString("fr-FR")} F`] : []),
      `*TOTAL : ${pf.total.toLocaleString("fr-FR")} FCFA*`,
      ``,
      `Ceci est une offre de prix (proforma), sans valeur de reçu. Valable ${pf.validite}${modifiee ? ` à compter du ${modifiee}` : ""}.`,
      `BMI TOGO — Les bâtiments modernes et intelligents`,
      // 26/09/2026 : le numéro de la boutique, comme sur le reçu.
      ...(infoBq(pf.boutique).tel ? [`${pf.boutique} — Tél : ${infoBq(pf.boutique).tel}`] : []),
    ];
    const num = telDigits(pf.tel);
    // ⚠ 29/09/2026 : le PDF D'ABORD — sinon on arrivait dans WhatsApp sans
    // rien à joindre —, puis ce qui va se passer, AVANT l'ouverture, jamais
    // après (règle `ouvrirWhatsAppApresAnnonce`). L'ancien ordre (WhatsApp
    // en premier, sans rien attendre) protégeait l'ouverture contre le
    // blocage du navigateur ; c'est maintenant le clic sur OK qui l'ouvre,
    // un geste tout frais, et `ouvrirWhatsApp` garde son filet si besoin.
    const bqPf = infoBq(pf.boutique);
    // 📎 19/10/2026 (« C b ») : le MÊME PDF est téléchargé sur l'appareil ET
    // joint au message du numéro BMI (`proforma_pdf`) — une seule fabrique.
    const docPf = genererProforma({ ...pf, lignes: lignesAvecFiche(pf.lignes, db.produits, pf.boutique), formation: !!db.boutiques.find((b) => b.nom === pf.boutique)?.formation, bq: infoBq(pf.boutique) }, LOGO, true);
    const nomPdfPf = fichierPdf("Proforma", { client: pf.client, numero: pf.numero });
    docPf.save(nomPdfPf);
    const base64Pf = String(docPf.output("datauristring") || "").split(",")[1] || "";
    const fichierPf = base64Pf ? { nom: nomPdfPf, mime: "application/pdf", taille: Math.floor(base64Pf.length * 3 / 4), donnees: base64Pf } : null;
    const etatPf = modifiee ? "modifiée (même numéro)" : "émis";
    setMsg(`✅ Proforma ${pf.numero} ${etatPf} (non comptabilisé).`);
    const annonceAppareil = num
      ? `✅ Proforma ${pf.numero} ${etatPf} : le PDF est téléchargé sur l'appareil.\n\nAppuyez sur OK : WhatsApp s'ouvre sur le numéro du client. Joignez-y le PDF.`
      : `✅ Proforma ${pf.numero} ${etatPf} : le PDF est téléchargé sur l'appareil.\n\nAucun numéro sur cette commande. Appuyez sur OK : WhatsApp s'ouvre sans destinataire : choisissez le client, puis joignez le PDF.`;
    // 🧾 30/09/2026 (Timo, son texte) : la proforma part du NUMÉRO BMI, par le
    // modèle `proforma`, APRÈS une question (la règle des relances : un clic à
    // côté ne se rattrape pas). ⚠ LE MUR : l'espace de la BOUTIQUE de la
    // proforma, jamais celui de qui clique. Sans numéro, en formation, ou si
    // le numéro BMI ne peut pas envoyer : l'ouverture WhatsApp d'aujourd'hui,
    // texte complet et PDF à joindre — le motif dit AVANT, jamais après.
    // La ligne entre dans 📲 WhatsApp sans donner la conversation (comme un reçu).
    const envoi = envoiDeLaProforma(pf, bqPf);
    // « Envoyée » la première fois, « renvoyée » une fois modifiée.
    const partie = modifiee ? "Proforma modifiée N° " : "Proforma N° ";
    const verbe = modifiee ? "renvoyée" : "envoyée";
    if (envoi && !bqPf.formation) {
      const question = modifiee
        ? `Renvoyer la proforma modifiée N° ${pf.numero} à ${pf.client || "ce client"} (${pf.tel}) du numéro WhatsApp BMI, avec son PDF ?\n\nLe PDF est déjà téléchargé sur l'appareil.`
        : `Envoyer la proforma N° ${pf.numero} à ${pf.client || "ce client"} (${pf.tel}) du numéro WhatsApp BMI ?\n\nLe PDF est déjà téléchargé sur l'appareil.`;
      // (la confirmation a déjà été posée : avant l'enregistrement, ou par
      // « 💾 Enregistrer la proforma modifiée » pour un renvoi)
      if (!renvoi && proformaEnModif && !await uConfirm(question)) return;
      // 📎 « C b » : la proforma AVEC SON PDF d'abord, sans repli ; refusée
      // (pas encore approuvée par Meta…), le modèle `proforma` d'aujourd'hui.
      // ✏️ 13/11/2026 : une proforma MODIFIÉE essaie d'abord SON message
      // (`proforma_modifiee_pdf` : « modifiée le …, remplace la précédente »),
      // puis la proforma PDF ordinaire (sa date dit « modifiée le »), puis le
      // texte. La chaîne est écrite UNE fois (`envoyerPdfsDansLOrdre`,
      // src/whatsapp.js) : une connexion coupée y arrête les essais.
      const envoiPdf = proformaPdfDepuis(envoi);
      let notePdf = "";
      if (fichierPf) {
        const rp = await envoyerPdfsDansLOrdre({ essais: [modifiee ? proformaModifieePdfDepuis(envoi, modifiee) : null, envoiPdf], tel: pf.tel, fichier: fichierPf, espaceFormation: !!bqPf.formation });
        // Le message « proforma modifiée » pas parti (pas encore approuvé…) : on le DIT.
        const refusModifiee = rp.refus.find((x) => x.modele === "proforma_modifiee_pdf" && !x.reseau);
        const noteModifiee = refusModifiee ? noteProformaModifieeNonPartie(refusModifiee.motif, modifiee) : "";
        if (rp.auto) {
          save((e) => ({
            ...e,
            messages: messagesAvecLigneEnvoi(e.messages, { profile, tel: pf.tel, nom: pf.client, modele: rp.essai.modele, variables: rp.essai.variables, ref: { proforma_numero: pf.numero }, envoi: rp, relais: envoi }),
          }));
          await uAlert(`✅ ${partie}${pf.numero} ${verbe} du numéro BMI à ${pf.client || "ce client"}, avec son PDF.${noteModifiee ? `\n\n${noteModifiee}` : ""}`);
          return;
        }
        notePdf = rp.reseau ? lignePdfNonParti("", true) : (rp.motif && !motifAttendu(rp.motif) ? lignePdfNonParti(rp.motif) : "");
      }
      const r = await envoyerModele({ tel: pf.tel, modele: envoi.modele, variables: envoi.variables, espaceFormation: !!bqPf.formation,
        ligne: { nom: pf.client, ref: { proforma_numero: pf.numero }, ecran: "ventes", boutique: pf.boutique },
        texteRepli: lignes.join("\n"), prevenir: uAlert, demanderConfirmation: uConfirm,
        annonceRepli: "Appuyez sur OK : WhatsApp s'ouvre avec la proforma complète, depuis VOTRE numéro. Le PDF est téléchargé sur l'appareil : joignez-le au message." });
      if (r.auto) {
        save((e) => ({
          ...e,
          messages: messagesAvecLigneEnvoi(e.messages, { profile, tel: pf.tel, nom: pf.client, modele: envoi.modele, variables: envoi.variables, ref: { proforma_numero: pf.numero }, envoi: r }),
        }));
        await uAlert(`✅ ${partie}${pf.numero} ${verbe} du numéro BMI à ${pf.client || "ce client"}.\n\nLe PDF est aussi téléchargé sur l'appareil, si le client le demande.${notePdf ? `\n\n${notePdf}` : ""}`);
      }
      return;
    }
    await ouvrirWhatsAppApresAnnonce({ tel: pf.tel, texte: lignes.join("\n"), prevenir: uAlert, demanderConfirmation: uConfirm, annonce: annonceAppareil });
  };

  const proformaPDF = () => {
    if (panier.length === 0) { setMsg("Ajoutez au moins un article avant d'émettre un proforma."); return; }
    if (remiseExigeAdmin(remisePct, plafond) && profile.role !== "admin") { uAlert(`🔒 Une remise supérieure à ${plafond} % est réservée à l'administrateur.`); return; }
    { const refusR = critiqueRemises(panier, remisePct, remise, profile.role, plafond); if (refusR) { uAlert(`🔒 ${refusR}`); return; } }
    { const refusP = refusPrix(panier, lignesDeLaProforma(proformaEnModif?.id)); if (refusP) { uAlert(`🔒 ${refusP}`); return; } }
    { const refusE = critiqueEntreprise(f.entreprise); if (refusE) { uAlert(refusE); return; } }
    const brute = construireProforma();
    const rangee = enregistrerProforma(brute);
    if (!rangee) return;
    // ✏️ « C oui » : imprimée pendant une modification, elle garde sa date
    // d'origine et dit « Modifiée le … — remplace la version précédente ».
    const pf = proformaDuDocument(brute, rangee);
    imprimerProforma({ ...pf, lignes: lignesAvecFiche(pf.lignes, db.produits, pf.boutique) }, LOGO, db.boutiques.find((b) => b.nom === pf.boutique)?.formation, infoBq(pf.boutique));
    setMsg(`✅ Proforma ${pf.numero} ${dateModificationProforma(pf) ? "modifiée (même numéro) et imprimée" : "imprimé"} (non comptabilisé).`);
  };

  // ⚠ Décision Timo (09/09/2026) : une journée passée avec des ventes et
  // sans clôture de caisse BLOQUE les ventes de cette boutique (lib/cloture.js).
  const blocageCloture = motifBlocageVente(db, boutique, today(), totalVente, dFR);
  // 🧾 LE REÇU PART DU NUMÉRO BMI, TOUT SEUL (23/09/2026, nouveauté 2 de
  // Timo : « à chaque encaissement… automatiquement… sans validation »).
  // Sept trous remplis depuis la vente (envoiRecuVente) ; à crédit, la
  // formule dit l'avance et le reste, lus sur la dette qui vient de naître.
  // ⚠ SANS REPLI : WhatsApp ne s'ouvre jamais ici (`sansRepli`) — dix ventes,
  // dix fenêtres, non. Une vente sans numéro n'envoie rien et ne dit rien
  // (c'est le cas normal au comptoir) ; la formation non plus ; tout autre
  // motif se lit sous le titre, une fois. ⚠ LE MUR : l'espace de la BOUTIQUE
  // qui a vendu. La ligne s'écrit dans 📲 WhatsApp sur l'état COURANT, sans
  // donner la conversation au vendeur (une vente de comptoir ne fait pas
  // d'un vendeur le propriétaire du client).
  // 🧾 25/09/2026 (« et si on veut le message long avec la liste des
  // articles ? ») : le reçu AVEC les articles (`recu_vente_detail`) est
  // tenté D'ABORD ; s'il ne part pas (pas encore approuvé par Meta…), le
  // reçu court (`recu_vente`). UNE fonction pour l'encaissement ET le bouton
  // de la ligne. ⚠ Une seule écriture, sur le modèle qui est PARTI.
  // ⚠ Formation : on ne tente pas le second (même motif, rien à gagner).
  // Le curseur revient dans la case Client quand on choisit « Ajouter le
  // client » (la case est remontée avec autoFocus).
  const [focusClient, setFocusClient] = useState(0);
  const envoyerRecuDuNumeroBmi = async (vente, etat) => {
    const bq = infoBq(vente.boutique);
    const dette = (etat.dettes || []).find((d) => d.vente_id === vente.id) || null;
    // Le montant du reçu imprimé (articles − remises − rabais + frais) et les
    // deux reçus : UNE fabrique, celle que 📲 WhatsApp relit pour recomposer
    // le détail chez le vendeur et l'administrateur principal (lignesPrivees).
    const envois = envoisRecuDeVente(vente, { boutique: bq, dette: dette || { paye: 0, montant: 0 } });
    // 📎 19/10/2026 (« B a ») : le reçu AVEC SON PDF d'abord — le même reçu
    // que celui imprimé (le reçu de SA dette pour une vente à crédit), son
    // numéro sur le message. Un dépôt chantier n'en a pas (`recuPdfDepuis`).
    // Ne part pas : les deux reçus en texte, comme avant.
    // 🏗 19/12/2026 : le modèle du DÉPÔT CHANTIER porte un en-tête document chez
    // YCloud : il part TOUJOURS avec le PDF du reçu de dépôt (components/
    // recuDepotWhatsapp.js, écrit UNE fois avec 🏗 Dépôts chantier). Sans PDF il
    // ne peut pas partir : le motif se dit.
    if (envois[0] && envois[0].modele === "recu_depot_chantier") return envoyerRecuDepotPdf({ db, etat, vente, save, profile, envoi: envois[0] });
    const rp = await envoyerRecuPdf({
      envoi: envois[0], numero: numeroDuRecuDeVente(etat, vente),
      fabriquer: () => fichierRecuDeVente(etat, vente, bq, etat.produits || db.produits),
      tel: vente.tel, nom: vente.client, espaceFormation: !!bq.formation, save, profile, ref: { vente_id: vente.id },
    });
    if (rp.auto) return { auto: true, detail: true, pdf: true, depot: false };
    let motif = ""; let dernier = null; let reseau = false;
    for (const envoi of envois) {
      const r = await envoyerModele({
        tel: vente.tel, modele: envoi.modele, variables: envoi.variables,
        espaceFormation: !!bq.formation, sansRepli: true,
      });
      dernier = envoi; reseau = !!r.reseau;
      if (r.auto) {
        // ⚠ PARTI : une écriture qui trébuche ne le fait pas passer pour un échec.
        try {
          save((e) => ({
            ...e,
            messages: messagesAvecLigneEnvoi(e.messages, { profile, tel: vente.tel, nom: vente.client, modele: envoi.modele, variables: envoi.variables, ref: { vente_id: vente.id }, envoi: r }),
          }));
        } catch (e) { console.error("[whatsapp] ligne du reçu :", e); }
        return { auto: true, detail: envoi.modele !== "recu_vente", depot: envoi.modele === "recu_depot_chantier", pdfIncertain: !!rp.incertain, pdfLent: !!rp.lent };
      }
      motif = r.motif || motif;
      if (motifAttendu(r.motif)) break;
    }
    return { auto: false, motif, rien: !envois.length, pdfIncertain: !!rp.incertain, pdfLent: !!rp.lent, envoi: dernier, reseau };
  };

  // ⚠ 23/10/2026 (BMID-2026-0070 : rien n'est parti, rien n'a été dit) : une
  // erreur en route ne fait plus taire l'écran — la phrase sous le titre le dit.
  const envoyerRecuAutomatique = async (vente, apres) => {
    let r;
    try { r = await envoyerRecuDuNumeroBmi(vente, apres); }
    catch (e) {
      console.error("[whatsapp] reçu automatique :", e);
      setNoteRecuWa(`Le reçu ${vente.numero} n'est pas parti du numéro BMI : une erreur est survenue pendant l'envoi. Le bouton WhatsApp de la vente reste là pour l'envoyer.`);
      return;
    }
    const notePdf = r.pdfIncertain ? ` ${lignePdfNonParti("", true)}` : "";
    if (r.auto) { setNoteRecuWa(`📲 Reçu ${r.depot ? "de dépôt chantier " : ""}${vente.numero} envoyé du numéro BMI à ${vente.client}${r.pdf ? ", avec le PDF" : ""}.${notePdf}${r.pdfLent ? ` ${PHRASE_PDF_LENT}` : ""}`); return; }
    const noteLent = r.pdfLent ? ` ${PHRASE_PDF_LENT_RIEN}` : "";
    // 📶 Sans réseau (07/11/2026 pour un employé, 22/12/2026 « aligne
    // l'administrateur sur la file » : tout le monde) : le reçu est GARDÉ et
    // repart tout seul du numéro BMI au retour de la connexion (« b »).
    if (r.envoi && !infoBq(vente.boutique).formation && (r.reseau || r.reessayable || !navigator.onLine)) {
      const g = await signalerEnvoiImpossible({ tel: vente.tel, envoi: r.envoi, motif: r.motif, reessayable: true, ligne: { nom: vente.client, ref: { vente_id: vente.id }, ecran: "ventes", boutique: vente.boutique, cible: vente.id } });
      if (g.garde) { setNoteRecuWa(`📶 Le reçu ${vente.numero} n'a pas pu partir (pas de réseau) : il est gardé et repartira tout seul du numéro BMI dès que la connexion reviendra.`); return; }
    }
    setNoteRecuWa(r.motif && !motifAttendu(r.motif) ? `Le reçu ${vente.numero} n'est pas parti du numéro BMI : ${r.motif} Le bouton WhatsApp de la vente reste là pour l'envoyer.${notePdf}${noteLent}` : `${notePdf}${noteLent}`.trim());
  };

  // 🧾 LE BOUTON WHATSAPP DE LA LIGNE (25/09/2026, capture Timo : « depuis
  // les ventes le message ne part pas du numéro BMI ») : il part du numéro
  // BMI, APRÈS une question (un clic à côté ne se rattrape pas — la règle
  // des relances). Sans numéro sur la vente, en formation, ou si le numéro
  // BMI ne peut pas envoyer : WhatsApp s'ouvre sur l'appareil avec le reçu
  // COMPLET, un article par ligne, comme avant — et on dit pourquoi.
  const envoyerRecuLigne = async (v) => {
    const bq = infoBq(v.boutique);
    if (!telDigits(v.tel) || bq.formation) { recuWhatsApp(v, bq); return; }
    if (!await uConfirm(`Envoyer le reçu N° ${v.numero} à ${v.client || "ce client"} (${v.tel}) du numéro WhatsApp BMI ?`)) return;
    let r;
    try { r = await envoyerRecuDuNumeroBmi(v, db); }
    catch (e) { console.error("[whatsapp] reçu de la ligne :", e); r = { auto: false, motif: "Une erreur est survenue pendant l'envoi du numéro BMI." }; }
    if (r.auto) {
      await uAlert(`✅ Reçu ${r.depot ? "de dépôt chantier " : ""}N° ${v.numero} envoyé du numéro BMI à ${v.client || "ce client"}${r.pdf ? ", avec le PDF du reçu" : ""}.${r.detail ? "" : "\n\nSans la liste des articles : le reçu détaillé n'a pas pu partir (pas encore approuvé par Meta ?)."}${r.pdfIncertain ? `\n\n${lignePdfNonParti("", true)}` : ""}${r.pdfLent ? `\n\n${PHRASE_PDF_LENT}` : ""}`);
      return;
    }
    // 🚫 Un employé n'envoie jamais de son numéro (07/11/2026) : gardé (pas de
    // réseau) ou l'administrateur prévenu.
    if (!peutEcrireDeSonNumero(profile)) {
      await signalerEnvoiImpossible({ tel: v.tel, envoi: r.envoi, motif: r.motif, reessayable: r.reseau || r.reessayable, ligne: { nom: v.client, ref: { vente_id: v.id }, ecran: "ventes", boutique: v.boutique, cible: v.id }, prevenir: uAlert });
      return;
    }
    if (r.motif && !motifAttendu(r.motif)) await uAlert(`${r.motif}\n\nWhatsApp va s'ouvrir avec le reçu complet : le message part de VOTRE numéro.`);
    recuWhatsApp(v, bq);
  };

  // ---- 🏗 ENREGISTRER L'ACHAT POUR LE CHANTIER ----
  // Aucune question « vente sans numéro », aucun WhatsApp, aucun tiroir (4, 2) :
  // le stock sort (ajustements), l'achat se range sur la fiche du chantier,
  // et « la facture d'achat pour le chantier » s'imprime. Revérifié DANS le
  // geste, sur la fiche FRAÎCHE du chantier.
  const enregistrerAchatChantier = async () => {
    const c = chantiersPourAchat(chantiersDeLEspaceRegarde(db, profile)).find((x) => x.id === chantierAchatId) || null;
    const refus = critiqueAchatChantier({ profile, chantier: c, panier });
    if (refus) { setMsg(refus); uAlert(refus); return; }
    if (remisePct < 0 || remisePct > 100) { setMsg("La remise doit être comprise entre 0 et 100 %."); return; }
    { const refusR = critiqueRemises(panier, remisePct, remise, profile.role, plafond); if (refusR) { setMsg(refusR); uAlert(`🔒 ${refusR}`); return; } }
    { const refusP = refusPrix(panier); if (refusP) { setMsg(refusP); uAlert(`🔒 ${refusP}`); return; } }
    if (remiseExigeAdmin(remisePct, plafond) && profile.role !== "admin") { uAlert(`🔒 Une remise supérieure à ${plafond} % est réservée à l'administrateur.`); return; }
    const gratuits = panier.filter((l) => !(Number(l.pu) > 0));
    if (gratuits.length && !await uConfirm(`⚠ ${gratuits.length} article(s) sont à 0 F :\n${gratuits.map((l) => `• ${l.article}`).join("\n")}\n\nIls sortiront quand même du stock. Continuer ?`)) return;
    // Le matériel doit être LÀ : un achat pour un chantier ne se réserve pas.
    const qteParArticle = new Map();
    panier.forEach((l) => qteParArticle.set(l.produit_id, (qteParArticle.get(l.produit_id) || 0) + Number(l.qte || 0)));
    const manque = [...qteParArticle.entries()].map(([pid, q]) => ({ p: produits.find((x) => x.id === pid), q })).filter(({ p, q }) => p && q > stockActuel(db, p));
    if (manque.length) {
      const t = `Stock insuffisant pour : ${manque.map(({ p }) => `${p.nom} (${stockActuel(db, p)} disponible)`).join(", ")}. Faites d'abord venir le matériel (ravitaillement ou transfert).`;
      setMsg(t); uAlert(t); return;
    }
    // 🔒 Le matériel réservé pour un AUTRE chantier : on avertit, on ne bloque pas.
    { const q = questionReserve(panier, c.id); if (q && !await uConfirm(q)) return; }
    const argent = argentDuChantier({ chantier: c, vente: venteDuChantier(c, db.ventes), dette: detteDuChantier(c, db.dettes) });
    const apres = argent.achete + totalPanierAchat;
    const enAttente = Math.max(0, apres - argent.paye);
    const alerte = avertissementMateriel(argent, totalPanierAchat);
    if (!await uConfirm(
      `Enregistrer l'achat pour le chantier de ${nomChantier(c)} ?\n\n`
      + `Articles : ${fmt(totalPanierAchat)}${remise ? ` (${texteRemise})` : ""}\n`
      + `🏗 Payé par le dépôt chantier : rien n'entre dans le tiroir. Le matériel sort du stock et cet achat DEVIENT UNE VENTE de la boutique, puisée dans le dépôt du client.\n\n`
      + `Le client a payé ${fmt(argent.paye)} pour son devis ; déjà acheté : ${fmt(argent.achete)}.`
      + (enAttente > 0 ? `\n⏳ ${fmt(enAttente)} resteront en attente du chantier : son prochain versement les réglera d'abord.` : "")
      + (alerte ? `\n\n${alerte}` : "")
    )) return;
    const numero = prochainNumeroAchatChantier(db, boutique);
    const r = construireAchatChantier({ chantier: c, panier, remise, remisePct, remiseMode: remiseLibre ? MODE_REMISE_MONTANT : null, boutique, profile, numero, produits: db.produits });
    const next = {
      ...db,
      ajustements: [...(db.ajustements || []), ...r.ajustements],
      clients_installes: (db.clients_installes || []).map((x) => (x.id === c.id ? r.fiche : x)),
    };
    save(next, r.journal);
    const argentApres = argentDuChantier({ chantier: r.fiche, vente: venteDuChantier(r.fiche, db.ventes), dette: detteDuChantier(r.fiche, db.dettes) });
    try { imprimerAchatChantier(r.achat, r.fiche, infoBq(boutique), argentApres); } catch {}
    setPanier([]);
    setF({ ...f, remise: "", remiseMode: "pct", remiseMontant: "" });
    setPourChantier(false);
    setChantierAchatId("");
    setMsg(`✅ Achat ${numero} enregistré pour le chantier de ${nomChantier(c)} (${fmt(totalAchat(r.achat))}).`);
  };
  const imprimerUnAchat = (a, c) => {
    const argent = argentDuChantier({ chantier: c, vente: venteDuChantier(c, db.ventes), dette: detteDuChantier(c, db.dettes) });
    try { imprimerAchatChantier(a, c, infoBq(a.boutique), argent); } catch {}
  };
  // ↩ Annuler un achat saisi par erreur : l'administrateur, motif obligatoire ;
  // le stock revient, l'achat garde sa trace (marqué annulé).
  const annulerUnAchat = async (a, c0) => {
    if (bloquerSiLecture(db, profile)) return;
    const c = (db.clients_installes || []).find((x) => x.id === c0.id);
    const achat = achatsDe(c).find((x) => x.id === a.id);
    const refus0 = critiqueAnnulationAchat({ profile, chantier: c, achat, motif: "-" });
    if (refus0) { uAlert(refus0); return; }
    const motif = await uPrompt(`Annuler l'achat ${achat.numero} (${fmt(totalAchat(achat))}) pour le chantier de ${nomChantier(c)} ?\n\nLe matériel revient en stock. Motif (obligatoire) :`, "");
    if (motif === null) return;
    const refus = critiqueAnnulationAchat({ profile, chantier: c, achat, motif });
    if (refus) { uAlert(refus); return; }
    const r = annulerAchatChantier({ chantier: c, achatId: achat.id, motif, profile });
    save({ ...db, ajustements: [...(db.ajustements || []), ...r.ajustements], clients_installes: (db.clients_installes || []).map((x) => (x.id === c.id ? r.fiche : x)) }, r.journal);
  };

  const encaisserVente = async () => {
    if (bloquerSiLecture(db, profile)) return;
    // 🏗 Un achat pour un chantier n'est pas une vente : ni clôture, ni tiroir.
    if (enAchatChantier) { await enregistrerAchatChantier(); return; }
    if (blocageCloture) { uAlert(blocageCloture); return; }
    if (panier.length === 0) { setMsg("Le panier est vide : ajoutez au moins un article."); return; }
    // ⚠ DEUXIÈME BARRIÈRE (audit du 29/08/2026). L'importation refuse
    // désormais un article sans prix, mais ceux déjà en stock, eux, y sont.
    // Vendre à 0 F peut être voulu (un geste commercial) — jamais par
    // inadvertance. On le demande donc, et seulement dans ce cas-là : sur une
    // vente normale, aucune question de plus.
    const gratuits = panier.filter((l) => !(Number(l.pu) > 0));
    if (gratuits.length && !await uConfirm(
      `⚠ ${gratuits.length} article(s) sont à 0 F :\n${gratuits.map((l) => `• ${l.article}`).join("\n")}\n\n`
      + `Ils seront donnés gratuitement, et sortiront quand même du stock.\n\n`
      + `Si c'est une erreur, leur prix est probablement manquant en stock — corrigez-le dans 📦 Stocks. Continuer ?`
    )) return;
    if (remisePct < 0 || remisePct > 100) { setMsg("La remise doit être comprise entre 0 et 100 %."); return; }
    // Timo (10/09/2026) : les remises par article suivent la même limite, et
    // remise sur un article + remise générale = refusé (règle pure, calculs.js).
    // 🧾 Décision « b » (Timo, 30/09/2026) : la remise d'une proforma reprise
    // est GARDÉE par tout vendeur tant que le panier n'a pas bougé
    // (remiseDeProformaGardee, calculs.js ; le serveur compare pareil,
    // securite-33). Sinon la limite de 3 % revient, et on dit pourquoi.
    const pfReprise = origineProforma ? (db.proformas || []).find((p) => p.id === origineProforma.id) : null;
    const remiseDeLaProforma = remiseDeProformaGardee(pfReprise, panier, remisePct);
    const pourquoiPasProforma = pfReprise && !remiseDeLaProforma
      ? `\n\nLa remise de la proforma N° ${pfReprise.numero} ne vaut que pour son panier tel quel : un article, une quantité, un prix ou la remise a changé depuis la reprise.`
      : "";
    // 🏷 La remise ponctuelle accordée À DISTANCE par un administrateur (Timo,
    // 29/10/2026, « A a », « 1 tout admin ») : un accord rangé sur la boutique,
    // pour CE panier, CE % et CE client, jamais deux fois (lib/autorisationRemise.js ;
    // la base compare pareil, securite-44).
    // 💳 La carte de fidélité, revérifiée sur la fiche FRAÎCHE : toujours active,
    // même numéro, et SA remise intacte (fixe, sans remise d'article — « 2 oui »).
    let carte = null;
    if (carteVente) {
      const compteCarte = utilisateursDeLEspace(db, profile).find((u) => u.id === carteVente.compte_id);
      carte = carteEffective(carteDe(compteCarte), pctCommunCarte(db.boutiques));
      if (!carte || carte.numero !== carteVente.numero) { setCarteVente(null); uAlert(`💳 La carte ${carteVente.numero} ne vaut plus (remplacée, retirée ou changée). Rescannez la carte du client.`); return; }
      const refusC = critiqueRemiseCarte({ carte, panier, remisePct, remiseLibre });
      if (refusC) { setMsg(refusC); uAlert(refusC); return; }
    }
    const offreRemise = { panier, remisePct, tel: f.tel };
    const autorisation = profile.role !== "admin" && !carte ? autorisationPour(ficheBoutique, db.ventes, offreRemise) : null;
    // 🔒 Le prix sous le stock : jamais pour une vente née d'un devis, d'une
    // commande, de travaux ou d'une remise accordée (leurs prix viennent de là).
    if (!origineDevis && !origineCommande && !origineTravaux && !autorisation) {
      const refusP = refusPrix(panier, lignesDeLaProforma(origineProforma?.id));
      if (refusP) { setMsg(refusP); uAlert(`🔒 ${refusP}`); return; }
    }
    {
      const refusR = critiqueRemises(panier, remisePct, remise, remiseDeLaProforma || autorisation || carte ? "admin" : profile.role, plafond);
      if (refusR) {
        // L'une ou l'autre (ligne OU générale) : personne ne passe, même accordé.
        if (critiqueRemises(panier, remisePct, remise, "admin", plafond)) { setMsg(refusR); uAlert(`🔒 ${refusR}${pourquoiPasProforma}`); return; }
        await proposerDemandeRemise(`🔒 ${refusR}${pourquoiPasProforma}`);
        return;
      }
    }
    { const refusE = critiqueEntreprise(f.entreprise); if (refusE) { setMsg(refusE); uAlert(refusE); return; } }
    // ⚠ Décision Timo (04/09/2026) : au-delà de la limite de remise (réglable
    // depuis ⚙ Paramètres, 3 % d'office), l'administrateur seul — sauf si la
    // remise est CELLE de la commande encaissée (devis validé), déjà
    // contrôlée en amont, ou celle d'une proforma reprise telle quelle
    // (30/09/2026). Le serveur applique la même règle.
    if (remiseExigeAdmin(remisePct, plafond) && profile.role !== "admin" && !remiseDeLaProforma && !autorisation && !carte) {
      const cmd = origineCommande ? (db.commandes || []).find((c) => c.id === origineCommande) : null;
      if (!cmd || Number(cmd.remise_pct || 0) !== remisePct) {
        await proposerDemandeRemise(`🔒 Une remise supérieure à ${plafond} % demande l'accord d'un administrateur.${pourquoiPasProforma}`);
        return;
      }
    }
    // ⚠ Demande Timo : le statut de l'article ne doit JAMAIS être pré-rempli
    // ni deviné — le vendeur doit le choisir explicitement à chaque vente à
    // crédit, sinon l'encaissement est bloqué (évite qu'une vente parte par
    // erreur comme "livrée" alors que rien n'a encore été remis, ou l'inverse).
    if (f.paiement === "Crédit (dette)" && !origineDevis && !f.statutArticle) { setMsg("Choisissez le statut de l'article (Livré ou Non livré) avant d'encaisser."); return; }
    // 🤝 L'apporteur, revérifié DANS le geste (29/09/2026) : le champ grisé ne
    // suffit pas. Le pourcentage est celui du devis, sinon 3 % — comptoir
    // compris —, jamais un montant fixe ; le principal seul en décide autrement.
    if (tauxApporteurFige && ext.actif) {
      const refus = Number(ext.montant || 0) > 0
        ? "🔒 Un apporteur externe se paie au pourcentage, jamais au montant fixe."
        : critiqueApporteur(ext, { principal: principalVentes, tauxAttendu: apporteurImpose ? Number(apporteurImpose.taux ?? TAUX_APPORTEUR_DEFAUT) : TAUX_APPORTEUR_DEFAUT });
      if (refus) { setMsg(refus); uAlert(refus); return; }
    }
    // 📲 UNE VENTE SANS NUMÉRO DEMANDE D'ABORD (Timo, 25/09/2026 : « une
    // vente sans numéro devrait demander au vendeur d'ajouter le nom et le
    // numéro du client… ou continuer sans » → « 1 » : TOUJOURS, même pour un
    // câble à 800 F). Sans numéro, le reçu ne part pas du numéro BMI, et une
    // dette ne se relance plus. « Ajouter le client » n'enregistre RIEN : on
    // revient au formulaire, le curseur dans la case Client. Un devis encaissé
    // porte déjà son client (son compte a son numéro) : pas de question.
    if (!origineDevis && numeroManquant(f.tel)) {
      const choix = await uChoix(QUESTION_SANS_NUMERO, [CHOIX_AJOUTER_CLIENT, CHOIX_CONTINUER_SANS]);
      if (choix !== CHOIX_CONTINUER_SANS) {
        if (choix === CHOIX_AJOUTER_CLIENT) setFocusClient((n) => n + 1);
        return;
      }
    }
    const nonLivreCredit = f.paiement === "Crédit (dette)" && f.statutArticle === "non_livre" && !origineDevis;
    // 🏗 Un devis coché « 🔧 Avec installation » (11/10/2026, étape 2 de la
    // caisse CHANTIER) : le matériel ne sort PAS du stock au paiement — il
    // sortira par un ACHAT POUR LE CHANTIER (case « 🏗 Chantier »), quand les
    // techniciens viendront le chercher. Les devis d'avant, et un devis de
    // matériel seul, sortent le stock comme aujourd'hui (lib/achatsChantier.js).
    const auChantier = !!origineDevis && stockAuChantier(devisOrigine);
    // ⚠ Trouvaille Timo (vraie insuffisance) : un client qui règle COMPTANT
    // un article en rupture (devis déjà signé) n'avait AUCUNE porte de
    // sortie — le stock insuffisant bloquait tout net, sans lien avec le
    // crédit. Plutôt qu'ajouter un choix obligatoire à CHAQUE vente (même
    // les 99% déjà en stock, sans rapport avec ce problème), la réservation
    // n'est proposée qu'AU MOMENT où le stock manque réellement, quel que
    // soit le moyen de paiement — pas de friction ajoutée au cas courant.
    let manquants = [];
    if (!nonLivreCredit) {
      manquants = panier.filter((l) => {
        if (l.deja_sorti || auChantier) return false; // 🛠 travaux : déjà sorti du stock ; 🏗 devis avec installation : sortira par l'achat du chantier
        const p = produits.find((x) => x.id === l.produit_id);
        return p && Number(l.qte) > stockActuel(db, p);
      });
    }
    // ⚠ Une demande de transfert a déjà été envoyée pour CE panier — on
    // vérifie son statut ACTUEL avant toute chose, plutôt que de reproposer
    // le choix depuis zéro. Le stock étant réellement déplacé dès que
    // l'autre boutique valide (voir servirDemandeTransfert, Ravitaillement.jsx),
    // un simple nouveau calcul de "manquants" suffit à détecter que c'est bon.
    if (manquants.length > 0 && transfertEnAttente) {
      const boutiqueDest = db.boutiques.find((b) => b.nom === transfertEnAttente.dest);
      const demandeActuelle = (boutiqueDest?.demandes || []).find((d) => d.id === transfertEnAttente.id);
      if (demandeActuelle?.statut === "en_attente") {
        uAlert(`⏳ ${transfertEnAttente.dest} n'a pas encore validé ce transfert.\n\nRéessayez dans quelques instants — pas besoin de tout ressaisir, le panier reste tel quel.`);
        return;
      }
      if (demandeActuelle?.statut === "refusee") {
        uAlert(`❌ ${transfertEnAttente.dest} a refusé ce transfert${demandeActuelle.motif ? ` : ${demandeActuelle.motif}` : ""}.\n\nCliquez à nouveau sur "Encaisser la vente" pour choisir une autre solution.`);
        setTransfertEnAttente(null);
        return;
      }
      // statut === "servie" : le stock a été transféré — on efface le suivi
      // et on recalcule, ça doit désormais passer normalement.
      setTransfertEnAttente(null);
      manquants = panier.filter((l) => {
        if (l.deja_sorti || auChantier) return false; // 🛠 travaux : déjà sorti du stock ; 🏗 devis avec installation : sortira par l'achat du chantier
        const p = produits.find((x) => x.id === l.produit_id);
        return p && Number(l.qte) > stockActuel(db, p);
      });
    }
    let creerCommeReservation = nonLivreCredit;
    if (manquants.length > 0 && !origineDevis) {
      // ⚠ Timo (30/10/2026) : on ne demande que ce qui MANQUE (8 voulus, 6 en
      // stock → 2), jamais toute la ligne — sinon l'autre boutique en envoie 8.
      const manqueDe = (l) => { const p = produits.find((x) => x.id === l.produit_id); return qteManquante(l.qte, p ? stockActuel(db, p) : 0); };
      const noms = manquants.map((l) => `${l.qte}× ${l.article}`).join(", ");
      const nomsManque = manquants.map((l) => `${manqueDe(l)}× ${l.article}`).join(", ");
      // ⚠ Demande Timo : proposer TROIS chemins distincts, pas deux —
      // (1) le client paie tout de suite, réservation prépayée (2.99.80) ;
      // (2) RAVITAILLEMENT — demande au dépôt (magasin ↔ boutique, mécanisme
      // existant Ravitaillement.jsx, catalogue du magasin) ;
      // (3) TRANSFERT — demande à une AUTRE BOUTIQUE précise (ex. Apessito),
      // pas le dépôt. Ce sont deux circuits VRAIMENT différents dans l'app
      // (Timo y a tenu, après m'avoir corrigé d'avoir mélangé les deux la
      // première fois) : le ravitaillement passe par une file d'attente que
      // SEUL le dépôt peut voir ; le transfert est stocké directement sur la
      // fiche de la boutique cible, visible d'elle seule (son 🔁 Transfert,
      // section "🔁 Demandes de transfert reçues", Ravitaillement.jsx).
      // Dans les deux cas (2) et (3) : le client ne paie rien aujourd'hui,
      // l'encaissement n'a lieu qu'une fois le stock réellement arrivé.
      const choix = await uChoix(
        `Stock insuffisant pour : ${noms}.\nIl manque : ${nomsManque}.\n\nComment voulez-vous procéder ?`,
        ["Le client paie maintenant (réservation prépayée)", "Ravitaillement (demander au dépôt)", "Transfert (demander à une autre boutique)", "🔔 Prévenir le client quand l'article arrive", "Annuler"]
      );
      if (choix === "Le client paie maintenant (réservation prépayée)") {
        creerCommeReservation = true;
      } else if (choix === "Ravitaillement (demander au dépôt)") {
        const lignesDemande = manquants.map((l) => ({ nom: l.article, categorie: "", qte: manqueDe(l) }));
        if (!await uConfirm(`Envoyer une demande de ravitaillement au dépôt pour ce qui manque : ${nomsManque} ?\n\nLe client ne paie rien aujourd'hui — vous encaisserez une fois le stock arrivé (visible dans l'onglet 🚚 Ravitaillement).`)) return;
        const demandeR = { id: uid(), date: today(), par: profile.nom, lignes: lignesDemande, note: `Demandé depuis Ventes — client ${f.client || "non renseigné"}${f.tel ? ` (${f.tel})` : ""} en attente pour finaliser sa vente.`, statut: "en_attente" };
        save({ ...db, boutiques: db.boutiques.map((b) => (b.nom === boutique ? { ...b, demandes: [...demandesDe(b), demandeR] } : b)) },
          `Demande de ravitaillement de ${boutique} (depuis Ventes, ${lignesDemande.length} article(s)) — pour ${f.client || "client non renseigné"}`);
        setPanier([]);
        setMsg("");
        uAlert("✅ Demande de ravitaillement envoyée au dépôt. Revenez encaisser cette vente une fois le stock arrivé (onglet 🚚 Ravitaillement).");
        return;
      } else if (choix === "Transfert (demander à une autre boutique)") {
        // ⚠ Cloisonnement : on ne peut demander un transfert qu'à une
        // boutique de SON espace. Sans ce filtre, une boutique de formation
        // adressait sa demande à une vraie boutique, qui en la validant
        // sortait de la marchandise RÉELLE de son stock.
        const autresBoutiques = boutiquesDuMemeEspace(db, profile, boutiquesVente(db), boutique).map((b) => b.nom).filter((n) => n !== boutique);
        if (!autresBoutiques.length) { uAlert("Aucune autre boutique disponible."); return; }
        // ⚠ Demande Timo : ne pas laisser le vendeur choisir à l'aveugle —
        // montrer directement combien chaque boutique a en stock pour
        // chaque article manquant, pour qu'il sache où ça a une chance
        // d'aboutir avant même d'envoyer la demande.
        const dispoChez = (nomBoutique, article) => {
          const p = db.produits.find((x) => x.boutique === nomBoutique && x.nom.trim().toLowerCase() === article.trim().toLowerCase());
          return p ? stockActuel(db, p) : 0;
        };
        const optionsBoutiques = autresBoutiques.map((nomBoutique) => {
          const detail = manquants.map((l) => `${l.article} : ${dispoChez(nomBoutique, l.article)}`).join(", ");
          return `${nomBoutique} — ${detail}`;
        });
        const choixBoutique = await uChoix(`Demander ce transfert à quelle boutique ?\n\n(stock actuel affiché pour chacune)`, optionsBoutiques);
        if (!choixBoutique) return;
        const dest = autresBoutiques[optionsBoutiques.indexOf(choixBoutique)];
        const lignesDemande = manquants.map((l) => ({ nom: l.article, categorie: "", qte: manqueDe(l) }));
        if (!await uConfirm(`Envoyer une demande de transfert à ${dest} pour ce qui manque : ${nomsManque} ?\n\nLe client ne paie rien aujourd'hui — vous encaisserez une fois le stock arrivé (${dest} doit valider dans son onglet 🔁 Transfert).`)) return;
        const demandeT = { id: uid(), type: "transfert", demandeur: boutique, date: today(), par: profile.nom, lignes: lignesDemande, note: `Demandé depuis Ventes par ${boutique} — client ${f.client || "non renseigné"}${f.tel ? ` (${f.tel})` : ""} en attente pour finaliser sa vente.`, statut: "en_attente" };
        save({ ...db, boutiques: db.boutiques.map((b) => (b.nom === dest ? { ...b, demandes: [...demandesDe(b), demandeT] } : b)) },
          `Demande de transfert de ${boutique} vers ${dest} (depuis Ventes, ${lignesDemande.length} article(s)) — pour ${f.client || "client non renseigné"}`);
        // ⚠ Le panier reste rempli — le vendeur appelle l'autre boutique par
        // téléphone (comme dans la vraie vie) et reclique "Encaisser la
        // vente" une fois prévenu que c'est validé. Pas de réservation
        // séparée, pas de reprise ailleurs : le même geste, juste répété.
        setTransfertEnAttente({ id: demandeT.id, dest });
        setMsg("");
        uAlert(`✅ Demande envoyée à ${dest}.\n\nLe panier reste tel quel — dès qu'${dest} aura validé, recliquez sur "Encaisser la vente" pour finaliser normalement.`);
        return;
      } else if (choix === "🔔 Prévenir le client quand l'article arrive") {
        // 🔔 05/12/2026 (Timo) : le client ne veut pas attendre en boutique — on
        // l'enregistre, et il reçoit un WhatsApp du numéro BMI dès que le stock
        // a la QUANTITÉ demandée, avec le nom de la boutique. Le panier reste
        // tel quel. Rien ne part en formation (aucun message aux clients).
        let telAttente = String(f.tel || "");
        if (cleTelAttente(telAttente).length < 8) {
          const saisi = await uPrompt("Le numéro WhatsApp du client — c'est là que le message partira :", "");
          if (saisi === null) return;
          telAttente = String(saisi);
        }
        const choixBq = await uChoix("Dans quelle boutique le client veut-il l'article ?", [TOUTES_LES_BOUTIQUES, ...boutiquesDAttente(db, profile)]);
        if (!choixBq) return;
        const res = preparerAttente({
          db, profile, tel: telAttente, nom: f.client || "",
          lignes: manquants.map((l) => ({ article: l.article, qte: Number(l.qte), boutique: choixBq === TOUTES_LES_BOUTIQUES ? "" : choixBq })),
          maintenant: maintenantISO(),
        });
        if (res.refus) { uAlert(`⚠ ${res.refus}`); return; }
        if (!await uConfirm(`Prévenir ${f.client || telAttente} par WhatsApp (numéro BMI) dès que ${noms} ${manquants.length > 1 ? "seront disponibles" : "sera disponible"} ${choixBq === TOUTES_LES_BOUTIQUES ? "dans l'une de nos boutiques" : `à ${choixBq}`} ?\n\nLe panier reste tel quel.`)) return;
        rangerAttente({ save, profile, attente: res.attente });
        setMsg("");
        uAlert("🔔 C'est noté : le client recevra un WhatsApp dès que l'article sera disponible. Vous le retrouvez dans « 🔔 Clients en attente d'un article » (en haut de cet écran).");
        return;
      } else {
        setMsg(`Stock insuffisant pour : ${noms}.`);
        return;
      }
    } else if (manquants.length > 0) {
      setMsg(`Stock insuffisant pour : ${manquants.map((l) => l.article).join(", ")}.`);
      return;
    }
    // 🔒 LE MATÉRIEL RÉSERVÉ (Timo, 12/10/2026, « B a ») : si la vente empiète
    // sur ce qu'un chantier « Avec installation » a déjà payé, on le DIT et on
    // demande ; « OK », la vente part et le chantier manquera du matériel.
    // Rien à demander si rien ne sort du stock maintenant (devis avec
    // installation, réservation prépayée, non livré).
    if (!auChantier && !creerCommeReservation) {
      const q = questionReserve(panier);
      if (q && !await uConfirm(q)) return;
    }
    setMsg("");

    // ⚠ Demande Timo : une vente dont l'article n'est PAS encore livré
    // devient une RÉSERVATION PRÉPAYÉE (écran Dettes → Réservations),
    // pas une vente classique — exactement le même mécanisme que la création
    // manuelle d'une réservation dans Dettes.jsx : le stock ne sort et la
    // vente n'existe qu'à la LIVRAISON (fonction livrer(), inchangée). Sans
    // cette distinction, le stock sortirait deux fois — une fois ici, une
    // fois à la livraison. Indisponible si la vente vient d'un devis payé :
    // ce circuit-là exige la création immédiate du chantier.
    if (creerCommeReservation) {
      // Crédit(dette) : le client peut ne verser qu'une avance partielle.
      // Tout autre moyen (Espèces, Mobile Money, Virement) : par définition
      // il paie la totalité tout de suite — il n'y a pas de notion d'avance.
      // ⚠ Pas de frais à ajouter ici, contrairement au bloc crédit plus bas :
      // ce chemin est fermé aux ventes issues d'un devis (`!origineDevis` dans
      // les deux conditions qui y mènent), donc fraisInstallDevis vaut 0.
      const avanceRes = f.paiement === "Crédit (dette)" ? Math.max(0, Math.min(total, Number(f.avance) || 0)) : total;
      if (!await uConfirm(`Créer une réservation prépayée pour ${f.client || "ce client"} ?\n\nTotal : ${fmt(total)}\nAvance versée : ${fmt(avanceRes)}\nReste à payer : ${fmt(total - avanceRes)}\n\nLa marchandise ne sortira du stock qu'à la livraison (écran Dettes → Réservations prépayées).`)) return;
      const reservation = {
        id: uid(), client_user_id: compteClientPour(db, f.tel, f.client), numero: prochainNumeroDette(db, boutique), type: "prepaye", date: today(), boutique,
        client: f.client || "Client non renseigné", tel: f.tel, ...champsIdentite({ prenom: f.prenom, entreprise: f.entreprise }),
        motif: `Réservation — ${resumeArticles({ articles: panier })}`,
        articles: panier.map((l) => ({ produit_id: l.produit_id, nom: l.article, qte: l.qte, pu: l.pu })),
        montant: total, paye: avanceRes,
        paiements: avanceRes > 0 ? [{ id: uid(), date: today(), heure: heureCourte(), montant: avanceRes, paiement: normPaiement(f.paiement), par: profile.nom }] : [],
        echeance: null, statut: "en_cours", par: profile.nom,
        // ⚠ Trouvé en audit général (pas dans le scope initial de la demande
        // "non livré") : sans ceci, un commercial/apporteur choisi sur cette
        // vente perdait définitivement sa commission — la réservation, puis
        // la vente créée à la livraison, ne portaient jamais ces infos.
        commercial: f.commercial || null, responsable: f.responsable || null,
        rabais, apporteur: apporteurExterne(total),
      };
      save({ ...avecFicheClient(db, reservation.client_user_id), dettes: [reservation, ...db.dettes], ...(autorisation ? { boutiques: marquerUtilisee(db.boutiques, boutique, autorisation.id, reservation.id) } : {}) }, `Réservation prépayée ${f.client || "Client non renseigné"} (${fmt(total)}) — ${boutique} — créée depuis Ventes`);
      // Le client repart avec une preuve de ce qu'il a payé — même document
      // que celui d'un versement ultérieur (2.99.54), avec le filigrane
      // "NON LIVRÉ" (2.99.62) qui s'applique automatiquement puisque
      // reservation.type === "prepaye" et statut !== "livree".
      try { imprimerRecuVersement(reservation, infoBq(boutique), { produits: db.produits }); } catch {}
      // 🧾 Le reçu de la réservation part du numéro BMI (Timo, 25/09/2026).
      // Son avance est dedans : pas de reçu de versement en plus.
      const bqR = infoBq(reservation.boutique);
      envoyerRecuSansQuestion({
        envoi: envoiRecuReservation({ reservation, boutique: bqR, fmt, dFR, numeroDe: numeroRecuDette }),
        tel: reservation.tel, nom: reservation.client, espaceFormation: !!bqR.formation, save, profile, ref: { dette_id: reservation.id },
        // 📎 Le reçu de la réservation avec son PDF d'abord (19/10/2026, « B a »).
        pdf: { numero: numeroRecuDette(reservation), fabriquer: () => fichierRecuVersement(reservation, infoBq(boutique), db.produits) },
      }).then(setNoteRecuWa);
      setPanier([]);
      setF({ ...identiteDe(null), client: "", tel: "", remise: "", paiement: PAIEMENTS[0], avance: "", statutArticle: "", commercial: profile.role === "commercial" ? profile.nom : "", rabais: "" });
      setExt({ actif: false, nom: "", tel: "", taux: "", montant: "" });
      setApporteurConverti(null);
      setCarteVente(null);
      setCat("");
      uAlert("✅ Réservation créée — le stock ne sera déduit et la vente enregistrée qu'à la livraison, depuis Dettes → Réservations prépayées.");
      return;
    }

    // 💳 À crédit, on n'encaisse AUJOURD'HUI que l'avance (capture Timo,
    // 02/11/2026 : « pourquoi on dit encore 2 900 000 à encaisser ? ») : la
    // confirmation dit le total, ce qui entre maintenant, et ce qui reste en dette.
    const avanceConfirm = Math.max(0, Math.min(totalAEncaisser, Number(f.avance) || 0));
    const lignesCredit = f.paiement === "Crédit (dette)"
      ? `\nAvance encaissée aujourd'hui : ${fmt(avanceConfirm)}\nReste à payer (dette) : ${fmt(totalAEncaisser - avanceConfirm)}`
      : "";
    const messageConfirm = (fraisInstallDevis > 0 || fraisTransportDevis > 0)
      ? `Confirmer la vente de ${panier.length} article(s) ?\n\nArticles : ${fmt(total)}${remise ? ` (${texteRemise})` : ""}\n${fraisInstallDevis > 0 ? `Frais d'installation : ${fmt(fraisInstallDevis)}\n` : ""}${fraisTransportDevis > 0 ? `Transport : ${fmt(fraisTransportDevis)}\n` : ""}\n${lignesCredit ? `MONTANT TOTAL : ${fmt(totalAEncaisser)}${lignesCredit}` : `MONTANT TOTAL À ENCAISSER : ${fmt(totalAEncaisser)}`}`
      : `Confirmer la vente de ${panier.length} article(s) pour ${fmt(total)}${remise ? ` (${texteRemise})` : ""} ?${lignesCredit ? `\n${lignesCredit}` : ""}`;
    if (!await uConfirm(auChantier ? `${messageConfirm}\n\n🏗 Devis avec installation : c'est un DÉPÔT CHANTIER, pas encore une vente. Le client reçoit un reçu de dépôt ; le matériel ne sort PAS du stock maintenant. Il sortira quand les techniciens viendront le chercher (case « 🏗 Chantier » d'une nouvelle vente) : chaque sortie deviendra une vente, et le reste du devis à la réception.` : messageConfirm)) return;

    // 2.99.44 (Lot C) : numérotation robuste partagée — (max attribué) + 1,
    // au lieu de « nombre de ventes + 1 » qui doublonnait après une
    // suppression ou entre deux appareils hors ligne.
    const numero = prochainNumeroVente(db, boutique);
    // ⚠ Vague 2, étape 1 : le compte du client, résolu UNE fois pour la
    // vente ET la dette. Le devis d'origine fait foi quand il existe — il
    // porte déjà l'identifiant exact ; sinon, le téléphone puis le nom.
    const clientCompteId = origineDevis?.client_id || (carte ? carteVente.compte_id : null) || compteClientPour(db, f.tel, f.client);
    // 🏗 Une vente issue d'un devis (Timo, 08/10/2026, étape 1) : le stock sort
    // de CETTE boutique et le chiffre d'affaires reste le sien, mais l'ARGENT
    // entre dans la caisse CHANTIER — jamais dans le tiroir de la boutique.
    const caisseVente = origineDevis ? caisseChantierDe(db, boutique) : null;
    const vente = {
      id: uid(),
      client_user_id: clientCompteId,
      numero,
      date: today(),
      heure: heureCourte(),
      boutique,
      // 🏗 Les lignes du stock d'un devis avec installation attendent le chantier.
      articles: auChantier ? panier.map((l) => (l.produit_id && !l.hors_boutique ? { ...l, au_chantier: true } : l)) : panier,
      client: f.client || "Client non renseigné",
      tel: f.tel,
      ...champsIdentite({ prenom: f.prenom, entreprise: f.entreprise }),
      remise,
      remise_pct: remisePct,
      ...champsModeRemise,
      // Frais du devis d'origine, réellement encaissés en plus des articles —
      // jamais comptés dans le chiffre d'affaires, mais désormais tracés :
      // visibles sur le reçu, comptés en caisse, et disponibles pour la
      // répartition d'équipe sans ressaisie.
      frais_installation: fraisInstallDevis,
      frais_transport: fraisTransportDevis,
      paiement: f.paiement,
      // ⚠ Le plafond, c'est ce que le client doit RÉELLEMENT — articles ET
      // frais du devis (voir totalAEncaisser). Plafonner aux seuls articles
      // rognait l'avance dès qu'une pose était facturée.
      avance: f.paiement === "Crédit (dette)" ? Math.max(0, Math.min(totalAEncaisser, Number(f.avance) || 0)) : 0,
      commercial: f.commercial || null,
      responsable: f.responsable || null,
      rabais,                                   // rabais RÉELLEMENT appliqué (plafonné à sa commission)
      apporteur: apporteurExterne(total),
      par: profile.nom,
      commande_id: origineCommande,
      ...(caisseVente ? { caisse: caisseVente } : {}),
      // 🏗 Un devis avec installation encaissé est un DÉPÔT CHANTIER (Timo,
      // 12/10/2026, « C b ») : pas une vente — les achats « 🏗 Chantier » le
      // deviendront (lib/depotChantier.js).
      ...(auChantier ? { depot_chantier: true } : {}),
      // 🧾 Le chantier suit la vente (10/10/2026) : son reçu s'intitule « FACTURE — TRAVAUX ».
      ...(origineTravaux ? { travaux_id: origineTravaux, ...champsTravauxDocument((db.clients_installes || []).find((c) => c.id === origineTravaux)) } : {}),
      // D'où vient ce panier, quand il a été repris d'une proforma.
      ...(origineProforma ? { proforma_id: origineProforma.id, proforma_numero: origineProforma.numero } : {}),
      // 🏷 La remise accordée à distance : qui, quand, pourquoi (la trace).
      ...(autorisation ? { remise_autorisee: traceSurLaVente(autorisation) } : {}),
      // 💳 La carte scannée : son numéro, sa remise, le client (la trace ; securite-45).
      ...(carte ? { carte_fidelite: traceCarteSurLaVente({ id: carteVente.compte_id }, carte) } : {}),
    };

    let next = { ...avecFicheClient(db, clientCompteId), ventes: [vente, ...db.ventes] };
    if (autorisation) next = { ...next, boutiques: marquerUtilisee(next.boutiques, boutique, autorisation.id, vente.id) };
    if (caisseVente) next = assurerBoutiqueTerrain(next, !!(db.boutiques || []).find((b) => b.nom === boutique)?.formation);

    // ══════ LE PAIEMENT D'UN DEVIS DÉCLENCHE L'INSTALLATION ══════
    // C'est ici que le devis devient un chantier. Tant que le client n'a pas
    // payé, rien n'est programmé : c'est l'encaissement qui engage BMI.
    const od = origineDevis;
    if (od) {
      const compteClient = db.users.find((u) => u.id === od.client_id);
      const devisPaye = (compteClient?.devis || []).find((x) => x.id === od.devis_id);

      const chantier = {
        id: uid(),
        date: today(),
        // ⚠ 15/09/2026 : la fiche porte l'ESPACE où elle naît (marqueEspace),
        // pas seulement la boutique — « faire toujours confiance à l'espace ».
        ...marqueEspace(db, profile, boutique),
        nom: compteClient?.nom_base || compteClient?.nom || f.client || "Client",
        prenom: f.prenom || compteClient?.prenom || "",
        tel: compteClient?.tel || f.tel || "",
        user_id: od.client_id,                 // le client suivra son chantier depuis son espace
        // 🏗 19/12/2026 : le type vient du DEVIS (un forage n'est pas « Solaire résidentiel »).
        type_installation: typeInstallationDuDevis(devisPaye, { libellePortail: TYPES_PORTAIL.find((t) => t.id === devisPaye?.besoins?.type_ouvrant)?.label, nomMetier: domaineParId(db, devisPaye?.domaine)?.nom, parDefaut: TYPES_INSTALLATION[0] }),
        date_installation: "",                 // ← à programmer par l'admin ou le resp. commercial
        date_entretien: "",
        localisation: "",
        lat: null, lng: null,
        vente_id: vente.id,
        devis_id: od.devis_id,
        commercial: od.par_role === "commercial" || od.par_role === "technicien" ? devisPaye?.par : null,
        garantie_mois: 24,
        equipe: [],                            // ← à composer par l'admin ou le resp. commercial
        materiel: (devisPaye?.lignes || []).map((l) => ({ nom: l.article, qte: l.qte, serie: "" })),
        // Les frais d'installation facturés dans le devis sont repris ici : c'est
        // l'enveloppe qui servira à payer l'équipe (répartition dans Clients installés).
        frais_installation: Number(devisPaye?.frais_installation || 0),
        statut: "en_cours",
        a_programmer: true,                    // signale qu'il attend une date et une équipe
        // 🏗 Le matériel de ce chantier sortira par ses achats (case « 🏗 Chantier »).
        ...(auChantier ? { stock_au_chantier: true } : {}),
      };

      // La vente est reliée au chantier : la commission ne sera due qu'à la
      // réception des travaux par le client.
      vente.installation_id = chantier.id;
      vente.commission_a_la_reception = od.par_role === "commercial" || od.par_role === "technicien";
      // 🤝 L'apporteur externe d'un devis attend la RÉCEPTION des travaux, comme
      // le parrain (règle posée par Timo : réception ET solde du client).
      if (vente.apporteur) vente.apporteur = { ...vente.apporteur, a_la_reception: true };

      // ---- LE PARRAIN DU CLIENT ----
      // Si ce client a été amené par un autre client, celui-ci touche sa part.
      // Il est enregistré comme APPORTEUR : le mécanisme de paiement existe déjà
      // (👑 Équipe), on ne réinvente rien. Sa part est elle aussi bloquée
      // jusqu'à la réception des travaux.
      const parrain = compteClient?.parrain_client_id
        ? db.users.find((u) => u.id === compteClient.parrain_client_id)
        : null;
      if (parrain && !vente.apporteur) {
        const tx = tauxParrain(parrain, db);
        vente.apporteur = {
          nom: parrain.nom_base || parrain.nom,
          tel: parrain.tel || "",
          taux: tx,
          montant: Math.round((total * tx) / 100),
          payee: false,
          parrain_user_id: parrain.id,   // ← permet au parrain de suivre ses gains
          a_la_reception: true,          // ← bloqué jusqu'à la réception
        };
      }

      // Le prospect devient CLIENT : on le clôture, sinon les commerciaux
      // continueraient de relancer quelqu'un qui a déjà payé et été installé.
      // ⚠ memeNumero et non les chiffres bruts (audit du 29/08/2026) : un
      // numéro noté avec l'indicatif ne retrouvait pas son prospect, qui
      // restait donc dans la file à relancer — les commerciaux rappelaient un
      // client qui avait déjà payé et été installé.
      const telClient = chiffresTel(compteClient?.tel || f.tel || "");
      const prospectsMaj = (db.prospects || []).map((pr) => {
        const correspond = pr.client_user_id === od.client_id
          || (telClient.length >= 6 && memeNumero(pr.tel, compteClient?.tel || f.tel || ""));
        // Même fiche que « Convertir en client » (lib/prospects.js) : la
        // vente ET le compte client, quand on les connaît.
        return correspond && !pr.converti
          ? prospectAcquis(pr, { vente_id: vente.id, client_user_id: od.client_id || compteClient?.id })
          : pr;
      });

      next = {
        ...next,
        // `next.ventes` contient DÉJÀ cette vente (ajoutée plus haut). On ne la
        // rajoute donc pas : on garde next.ventes tel quel pour éviter tout doublon.
        clients_installes: [chantier, ...(db.clients_installes || [])],
        prospects: prospectsMaj,
        users: db.users.map((u) => (u.id === od.client_id
          ? { ...u, devis: (u.devis || []).map((x) => (x.id === od.devis_id
              ? { ...x, statut: "paye", paye_le: today(), vente_id: vente.id, chantier_id: chantier.id }
              : x)) }
          : u)),
      };
    }
    if (f.paiement === "Crédit (dette)") {
      // ⚠ DÉFAUT TROUVÉ EN AUDIT (29/08/2026) — CE QUE LE CLIENT DOIT.
      // La dette était créée avec le seul total des ARTICLES. Or l'écran
      // venait de demander au vendeur d'encaisser articles + installation +
      // transport (totalAEncaisser, voir plus haut), et le reçu imprimé dit
      // exactement la même chose : « TOTAL HT » puis « RESTE À PAYER ».
      // Sur un devis de 1 000 000 F de matériel et 150 000 F de pose réglé à
      // moitié, la dette enregistrée était de 500 000 F : les 150 000 F de
      // pose n'étaient réclamés nulle part. Le papier remis au client et la
      // base ne disaient pas la même chose — et c'est la base qui sert à
      // recouvrer.
      const duTotal = totalAEncaisser;
      const avance = Math.max(0, Math.min(duTotal, Number(f.avance) || 0));

      // ⚠ DÉFAUT TROUVÉ EN AUDIT (29/08/2026) — LE REFUS NE REFUSAIT RIEN.
      // Cette confirmation n'entourait QUE la création de la dette : le
      // `save(next, …)` juste en dessous s'exécutait dans tous les cas.
      // Répondre « non » enregistrait donc la vente quand même — stock sorti,
      // chiffre d'affaires augmenté — sans aucune trace de la créance, et
      // sans l'avance dans la clôture de caisse. Le vendeur, lui, croyait
      // avoir annulé. On sort maintenant sans rien écrire.
      if (!await uConfirm(`Enregistrer cette vente à crédit pour ${f.client || "ce client"} ?\n\nTotal dû : ${fmt(duTotal)}${duTotal !== total ? ` (dont ${fmt(duTotal - total)} de frais)` : ""}\nAvance versée : ${fmt(avance)}\nReste à payer : ${fmt(duTotal - avance)}`)) {
        setMsg("Vente annulée : rien n'a été enregistré. Le panier est conservé.");
        return;
      }
      // Le moyen de paiement accompagne l'avance : sans lui, la caisse la
      // comptait en espèces quoi qu'il arrive (point 15 de l'audit).
      const paiementsInitiaux = avance > 0 ? [{ id: uid(), date: today(), heure: heureCourte(), montant: avance, paiement: normPaiement(f.moyen_avance || PAIEMENTS[0]), par: profile.nom }] : [];
      // Les frais figurent AUSSI en lignes : sans elles, le reçu de versement
      // (imprimerRecuVersement) listerait des articles à 1 000 000 F sous un
      // « montant total dû » de 1 150 000 F, sans rien pour l'expliquer.
      const lignesDette = [
        ...panier,
        ...(fraisInstallDevis > 0 ? [{ produit_id: null, nom: "Frais d'installation", qte: 1, pu: fraisInstallDevis }] : []),
        ...(fraisTransportDevis > 0 ? [{ produit_id: null, nom: "Transport / livraison", qte: 1, pu: fraisTransportDevis }] : []),
      ];
      // ⚠ `vente_id` : le lien qui manquait. Sans lui, rien ne reliait ce que le
      // client a payé à la vente correspondante — et la commission du commercial
      // ne pouvait pas attendre le solde de la dette (règle posée par Timo le
      // 29/08/2026). Les dettes créées avant ne le portent pas : leurs ventes
      // gardent l'ancienne règle, payables dès la réception.
      // 🏗 La dette d'une vente de devis vit dans la caisse CHANTIER (son argent
      // y entre) ; elle se suit dans 📋 Dettes de SA boutique (`boutique_vente`).
      next = { ...next, dettes: [{ id: uid(), client_user_id: clientCompteId, vente_id: vente.id, numero: prochainNumeroDette(db, caisseVente || boutique), date: today(), boutique: caisseVente || boutique, ...(caisseVente ? { boutique_vente: boutique } : {}), ...(auChantier ? { depot_chantier: true } : {}), client: f.client || "Client non renseigné", tel: f.tel, ...champsIdentite({ prenom: f.prenom, entreprise: f.entreprise }), motif: resumeArticles(vente), articles: lignesDette, montant: duTotal, paye: avance, paiements: paiementsInitiaux, par: profile.nom, ...(vente.travaux_id ? { travaux_id: vente.travaux_id, travaux_lieu: vente.travaux_lieu || "", travaux_objet: vente.travaux_objet || "" } : {}) }, ...db.dettes] };
    }
    // 🛠 Travaux à crédit : le reçu (et la dette) reviennent sur la fiche.
    if (origineTravaux) {
      const detteTravaux = (next.dettes || []).find((d) => d.vente_id === vente.id) || null;
      next = { ...next, clients_installes: (next.clients_installes || []).map((c) => (c.id === origineTravaux ? lierFacture(c, vente, detteTravaux, today()) : c)) };
      setOrigineTravaux(null);
    }
    const noteRemLigne = totalRemisesLigne > 0 ? ` — remises ligne : −${fmt(totalRemisesLigne)}` : "";
    const noteAutorisee = autorisation ? ` — remise ${remisePct} % autorisée par ${autorisation.par} (demandée par ${profile.nom})` : carte ? ` — 💳 carte ${carte.numero} (${carte.pct} %)` : "";
    save(next, od
      ? `Vente ${numero} (${fmt(total)}) — ${boutique}${noteRemLigne}${noteAutorisee} — DEVIS PAYÉ : chantier créé, à programmer`
      : `Vente ${numero} (${fmt(total)}) — ${boutique}${noteRemLigne}${noteAutorisee}`);
    // Le reçu s'imprime immédiatement, sans clic supplémentaire : au comptoir,
    // l'encaissement et le reçu ne font qu'un geste. À crédit, c'est le reçu de
    // la dette qui vient d'être créée (elle est dans `next`) — 14/09/2026.
    try { imprimerRecuDeVente(next, vente, infoBq(boutique), db.produits); } catch {}
    envoyerRecuAutomatique(vente, next);
    if (od) {
      setOrigineDevis(null); // consommé : une seule fiche d'installation par devis
      uAlert(`✅ Devis encaissé.\n\nUne fiche d'installation a été créée automatiquement. L'administrateur ou le responsable commercial va programmer la date et l'équipe.${auChantier ? "\n\n🏗 C'est un DÉPÔT CHANTIER : le matériel est resté en stock. Il sortira par la case « 🏗 Chantier » d'une vente, quand les techniciens viendront le chercher — chaque sortie deviendra une vente." : ""}`);
    }
    setPanier([]);
    setCarteVente(null);
    setOrigineProforma(null);   // consommée : la proforma a donné sa vente
    setTransfertEnAttente(null);
    setF({ ...identiteDe(null), client: "", tel: "", remise: "", paiement: PAIEMENTS[0], avance: "", commercial: profile.role === "commercial" ? profile.nom : "", rabais: "" });
    setExt({ actif: false, nom: "", tel: "", taux: "", montant: "" });
    setApporteurConverti(null);
    setCat("");
  };

  // ⚠ AUDIT DU 29/08/2026 : supprimer une vente laissait derrière elle tout
  // ce qui s'y rattache — le chantier, la commission déjà payée, la dette et
  // ses versements. Le chantier restait « à programmer » pour une vente
  // disparue, et la commission versée ne se rattachait plus à rien.
  // La règle : on ne supprime pas une vente dont quelque chose dépend — on
  // DIT quoi, et où aller le défaire d'abord. Une dette liée SANS AUCUN
  // versement, elle, part avec la vente : elle n'est que la créance de
  // cette vente, la garder seule n'aurait pas de sens.
  const supprimerVente = async (v) => {
    if (refuserSaufAdmin(profile, "Supprimer une vente")) return;
    if (bloquerSiLecture(db, profile)) return;
    const chantier = (db.clients_installes || []).find((c) => c.vente_id === v.id);
    if (chantier) {
      uAlert(`🔒 Cette vente a créé le chantier de ${chantier.nom} ${chantier.prenom || ""}.\n\nSupprimer la vente laisserait ce chantier sans origine. Supprimez ou traitez d'abord le chantier (🔧 Clients installés), puis revenez.`);
      return;
    }
    if (v.commission_payee) {
      uAlert(`🔒 La commission de cette vente a déjà été PAYÉE${v.commercial ? ` à ${v.commercial}` : ""}.\n\nSupprimer la vente ferait disparaître ce qui justifie cette sortie de caisse. Annulez d'abord le règlement de commission (👑 Équipe), puis revenez.`);
      return;
    }
    // 🔄 Une vente qui fait partie d'un ÉCHANGE (14/10/2026) ne se supprime pas :
    // l'autre moitié perdrait son sens (l'avoir, ou l'article rendu).
    if (v.echange_de || (v.reprises || []).some((x) => x.echange)) {
      uAlert(`🔒 Cette vente fait partie d'un échange (${v.echange_de ? `avoir du reçu ${v.echange_de.numero}` : "un article y a été rendu contre un autre"}).\n\nSupprimer l'une des deux ventes rendrait l'autre fausse. Une vente d'échange ne se supprime pas.`);
      return;
    }
    const dette = (db.dettes || []).find((d) => d.vente_id === v.id);
    if (dette && Number(dette.paye || 0) > 0) {
      uAlert(`🔒 Le client a déjà versé ${fmt(dette.paye)} sur la dette de cette vente.\n\nCes versements sont entrés dans la caisse : supprimer la vente (et sa dette) les retirerait du tiroir et rendrait fausses les clôtures déjà faites. Une vente dont la dette a reçu de l'argent ne se supprime pas. Pour un article rendu, passez par ↩ Reprise.`);
      return;
    }
    const noteDette = dette ? `\n\nSa dette liée (${fmt(dette.montant)}, aucun versement) part avec elle, et reviendra avec elle.` : "";
    // 🗑 La corbeille (01/11/2026, « A a, B oui, C oui ») : 30 jours, motif obligatoire.
    const motif = await uPrompt(`Supprimer la vente ${numeroRecu(v)} (${fmt(totalVente(v))}) du ${dFR(v.date)} ?${noteDette}\n\nElle part à la corbeille ${DUREE_CORBEILLE_JOURS} jours : sa recette sort du tiroir ; l'administrateur principal pourra la restaurer (⚙ Paramètres → 🗑 Corbeille), l'argent reviendra alors dans le tiroir. Ensuite, elle sera effacée définitivement.\n\nMotif de la suppression (obligatoire) :`, "");
    if (motif === null) return;
    if (!String(motif).trim()) { uAlert("Le motif est obligatoire : une vente supprimée sans motif ne s'explique à personne."); return; }
    const suite = mettreVenteALaCorbeille(db, v.id, profile, motif);
    if (suite === db) return;
    save(suite, `🗑 Vente ${numeroRecu(v)} (${fmt(totalVente(v))}) — ${v.boutique} mise à la corbeille${dette ? " avec sa dette liée (aucun versement)" : ""} — motif : ${String(motif).trim()}`);
  };

  // ---- 🔁 RETOUR / ÉCHANGE SOUS GARANTIE ----
  // Demande Timo (31/08/2026). Réservé aux administrateurs (« tout admin »,
  // sa réponse). Toute la logique est dans construireRetour (lib/calculs.js),
  // pure et surveillée par le banc : sortie du remplacement par AJUSTEMENT
  // (jamais une vente — donc ni CA ni commission), défectueux au stock SAV,
  // frais éventuels (déplacement, main-d'œuvre, décote) par une DETTE du
  // montant saisi, jamais du prix de l'article.
  const [retour, setRetour] = useState(null); // { vente, produit_id, qte, motif, facture, montant, detail }
  // ---- ↩ REPRISE D'UN ARTICLE PAR LE CLIENT (Timo, 10/09/2026 : « Reprise
  // pour l'administrateur principal seul ») — règle pure lib/reprises.js.
  // ⚠ PLUSIEURS ARTICLES D'UN COUP (06/10/2026, « 1 oui, 2 oui ») : une case de
  // quantité par ligne de la vente (`qtes`, 0 d'office — un seul article d'office
  // à 1 si la vente n'en porte qu'un), UN motif, UN moyen, UN bon.
  const [reprise, setReprise] = useState(null); // { vente, qtes: { produit_id: "n" }, motif, moyen }
  // ⬅ La touche retour referme ces fenêtres sans rien enregistrer (Timo, 13/10/2026).
  useRetour(!!reprise, () => setReprise(null));
  useRetour(!!retour, () => setRetour(null));
  // ---- 🔄 ÉCHANGER UN ARTICLE CONTRE UN AUTRE (Timo, 14/10/2026, « A c, B c,
  // C b, D non ») — règle pure lib/echanges.js. Le gérant et l'administrateur ;
  // l'article rendu au stock OU au SAV, choisi à chaque fois ; la différence
  // payée sur-le-champ (jamais à crédit) ou rendue par la caisse de la vente.
  const [echange, setEchange] = useState(null); // { vente, qtes, destination, nouveaux: [{ saisie, produit_id, qte }], motif, moyen }
  useRetour(!!echange, () => setEchange(null));
  const ouvrirEchange = (v) => {
    if (!peutEchanger(profile)) { uAlert("🔒 L'échange d'un article est réservé au gérant et à l'administrateur."); return; }
    const lignes = lignesReprenables(v);
    if (!lignes.length) { uAlert("Cette vente ne porte aucun article de stock à échanger (ou tout a déjà été rendu)."); return; }
    setEchange({ vente: v, qtes: Object.fromEntries(lignes.map((l) => [l.produit_id, lignes.length === 1 ? "1" : "0"])), destination: "",
      nouveaux: [{ saisie: "", produit_id: "", qte: "1" }], motif: "", moyen: MOYENS_ENCAISSEMENT.includes(v.paiement) ? v.paiement : "Espèces" });
  };
  const choixEchange = (e) => ({
    rendus: Object.entries(e.qtes || {}).map(([produit_id, qte]) => ({ produit_id, qte: Number(qte || 0) })),
    nouveaux: (e.nouveaux || []).map((l) => ({ produit_id: l.produit_id, qte: Number(l.qte || 0) })),
    destination: e.destination, motif: e.motif, moyen: e.moyen,
  });
  const confirmerEchange = async () => {
    if (!peutEchanger(profile)) { uAlert("🔒 L'échange d'un article est réservé au gérant et à l'administrateur."); return; }
    if (bloquerSiLecture(db, profile)) return;
    // Revérifié DANS le geste, sur la vente FRAÎCHE et le stock du moment.
    const venteFraiche = (db.ventes || []).find((x) => x.id === echange.vente.id) || echange.vente;
    const prods = db.produits.filter((p) => p.boutique === venteFraiche.boutique);
    const r = construireEchange(db, venteFraiche, choixEchange(echange), { produits: prods, stock: (p) => stockActuel(db, p), profile, aujourdhui: today(), heure: heureCourte() });
    if (r.refus) { uAlert(r.refus); return; }
    const c = r.chiffres;
    // On ne rend pas plus que le tiroir ne contient (Timo, 15/09/2026) — en espèces.
    if (c.aRendre > 0 && r.moyen === "Espèces") {
      const caisse = caisseDeVente(venteFraiche);
      const p = fondsAVerser(db, caisse, totalVente);
      const refusT = critiqueSortieTiroir({ tiroir: p.montant + p.resteFonds, fondsFixe: p.resteFonds, montant: c.aRendre, geste: "La différence à rendre", boutique: caisse, avecAvance: false });
      if (refusT) { uAlert(`${refusT}\n\nRendez-la par un autre moyen (mobile money, virement), ou plus tard.`); return; }
    }
    // 🔒 Le matériel réservé pour une installation (12/10/2026) : la question, avant toute écriture.
    { const q = questionReserve(r.nouvelleVente.articles); if (q && !await uConfirm(q)) return; }
    const sav = echange.destination === DESTINATION_SAV;
    if (!(await uConfirm(
      `Échanger (reçu ${numeroRecu(venteFraiche)}) ?\n\n` +
      `↩ Rendu : ${c.rendus.map((l) => `${l.qte} × ${l.article}`).join(", ")} — valeur ${fmt(c.valeurRendue)} (prix payé, remises comprises)\n` +
      `   → ${sav ? "au stock SAV (défectueux, jamais revendu)" : `au stock de ${venteFraiche.boutique}`}\n` +
      `🛒 Emporté : ${c.nouveaux.map((l) => `${l.qte} × ${l.article}`).join(", ")} — ${fmt(c.valeurNouvelle)} (prix du jour)\n\n` +
      (c.aPayer > 0 ? `💵 Le client paie la différence : ${fmt(c.aPayer)} (${r.moyen})`
        : c.aRendre > 0 ? `💵 BMI rend la différence au client : ${fmt(c.aRendre)} (${r.moyen}) — sortie de la caisse de ${caisseDeVente(venteFraiche)}`
        : "Même valeur : aucun argent ne bouge.") +
      `\n\n• Un nouveau reçu (${r.nouvelleVente.numero}) est établi ; l'ancien ne change pas.\n• Seule la différence passe par la caisse ; le chiffre d'affaires et la commission suivent l'échange.`
    ))) return;
    const dbApres = appliquerEchange(db, r);
    save(dbApres, r.journal);
    setEchange(null);
    if (await uConfirm(`✅ Échange ${r.ref} enregistré. Nouveau reçu : ${r.nouvelleVente.numero}.\n\nImprimer le reçu de l'échange ?`)) {
      imprimerRecuDeVente(dbApres, r.nouvelleVente, infoBq(r.nouvelleVente.boutique), dbApres.produits);
    }
  };
  const jeSuisPrincipal = estAdminPrincipal(db, profile);
  // ---- 💸 VERSER L'ARGENT D'UNE VENTE (Timo, 09/10/2026) ----
  // Une vente PAYÉE (espèces ou compte mobile), pas encore versée : le gérant
  // ou l'administrateur la remet au DG / à la BANQUE / au comptable. Une vente
  // à crédit se verse par ses RÈGLEMENTS, dans 📋 Dettes. La règle et le geste
  // vivent dans lib/versements.js et components/verserOrigine.js.
  // 🔄 Un article rendu à l'ÉCHANGE n'a pas quitté la caisse : il a payé le
  // nouvel article (lib/echanges.js) — seules les reprises ordinaires comptent ici.
  const montantAVerser = (v) => Math.max(0, montantEncaisseVente(v, totalVente) - montantReprisHorsEchange(v));
  // 09/10/2026 : une vente faite AVANT un versement général de sa caisse est déjà
  // partie avec lui — plus de bouton, une mention grise à la place.
  const versementGeneralDe = (v) => versementGeneralQuiEmporte(db, { caisse: caisseDeVente(v), source: v.paiement, quand: v });
  const venteVersable = (v) => ROLES_VERSEMENT.includes(profile.role) && !estVenteACredit(v)
    && !estDepotChantier(v) && moyenVersable(v.paiement) && montantAVerser(v) > 0 && !versementDeVente(db, v.id);
  const peutVerserVente = (v) => venteVersable(v) && !versementGeneralDe(v);
  // 🩶 10/10/2026 (Timo, « A a, B b ») : la ligne d'une vente versée à part ET
  // validée se grise — fond gris, textes gris ; les boutons restent.
  // 🔄 14/10/2026 (Timo : « il faut griser cette ligne… elle est à titre informatif,
  // elle n'est pas une vente du jour J ») : la vente NÉE d'un échange se grise aussi.
  const ventesGrisees = new Set([...idsVentesVerseesValidees(db), ...(db.ventes || []).filter((v) => v.echange_de).map((v) => v.id)]);
  const FOND_GRISE = "bg-slate-200";
  const texteGrise = (v) => (ventesGrisees.has(v.id) ? " text-slate-500! [&_*]:text-slate-500!" : "");
  const verserVente = (v) => verserDepuisOrigine({
    db, save, profile, boutique: caisseDeVente(v), montant: montantAVerser(v), source: v.paiement, quand: v,
    origine: { type: ORIGINE_VENTE, vente_id: v.id, numero: numeroRecu(v), client: v.client || "" },
  });
  const ouvrirReprise = (v) => {
    if (refuserSaufAdminPrincipal(db, profile, "Reprendre un article vendu")) return;
    const lignes = lignesReprenables(v);
    if (!lignes.length) { uAlert("Cette vente ne porte aucun article de stock à reprendre (ou tout a déjà été repris)."); return; }
    setReprise({ vente: v, qtes: Object.fromEntries(lignes.map((l) => [l.produit_id, lignes.length === 1 ? "1" : "0"])), motif: "", moyen: moyenParDefaut(v) });
  };
  const apercuReprise = () => {
    if (!reprise) return null;
    const montant = montantDuChoix(reprise.vente, choixReprise(reprise));
    if (!(montant > 0)) return null;
    const dette = (db.dettes || []).find((d) => d.vente_id === reprise.vente.id);
    if (!dette) return { montant, rembourse: montant, dette: null };
    const nouveau = Math.max(0, Number(dette.montant || 0) - montant);
    return { montant, rembourse: Math.max(0, Number(dette.paye || 0) - nouveau), dette, nouveau };
  };
  const choixReprise = (rp) => ({
    lignes: Object.entries(rp.qtes || {}).map(([produit_id, qte]) => ({ produit_id, qte: Number(qte || 0) })),
    motif: rp.motif, moyen: rp.moyen,
  });
  const confirmerReprise = async () => {
    if (refuserSaufAdminPrincipal(db, profile, "Reprendre un article vendu")) return;
    if (bloquerSiLecture(db, profile)) return;
    // Revérifié DANS le geste, sur la vente FRAÎCHE (un autre appareil a pu reprendre entre-temps).
    const venteFraiche = (db.ventes || []).find((x) => x.id === reprise.vente.id) || reprise.vente;
    const r = construireReprise(db, venteFraiche, choixReprise(reprise), profile, today());
    if (r.refus) { uAlert(r.refus); return; }
    const plusieurs = r.reprises.length > 1;
    if (!(await uConfirm(
      (plusieurs
        ? `Reprendre ${r.reprises.length} articles (reçu ${numeroRecu(reprise.vente)}) ?\n${r.reprises.map((x) => `  – ${x.qte} × ${x.article} : ${fmt(x.montant)}`).join("\n")}\n\n`
        : `Reprendre ${r.reprise.qte} × « ${r.reprise.article} » (reçu ${numeroRecu(reprise.vente)}) ?\n\n`) +
      `• ${plusieurs ? "Les articles reviennent" : "L'article revient"} au stock de ${reprise.vente.boutique}\n` +
      `• Valeur reprise : ${fmt(r.montant)} (prix payé, remises comprises)\n` +
      (r.dette
        ? `• La dette du client passe de ${fmt(r.detteAvant.montant)} à ${fmt(r.dette.montant)}${r.rembourse > 0 ? `\n• ${fmt(r.rembourse)} versés en trop lui sont rendus (${reprise.moyen})` : ""}`
        : `• ${fmt(r.rembourse)} rendus au client (${reprise.moyen}) — sortie de caisse du jour`) +
      `\n• Le reçu et le total encaissé ne changent pas ; le chiffre d'affaires et la commission sont réduits d'autant`
    ))) return;
    const dbApres = appliquerReprise(db, r);
    save(dbApres, r.journal);
    setReprise(null);
    // Le bon de reprise, tout de suite (Timo, 14/09/2026) — le reçu de vente reste tel quel.
    await proposerBon(bonReprise(dbApres, r.vente, r.reprise), infoBq(r.vente.boutique), { apresGeste: true });
  };
  // 📞 AJOUTER LE NOM ET LE NUMÉRO D'UN CLIENT DU COMPTOIR APRÈS COUP (Timo,
  // 08/12/2026, « gérant et admin, lance ») : une vente encaissée sans numéro
  // reste « Client non renseigné » et le reçu WhatsApp ne peut pas partir.
  // On ne change QUE le nom et le numéro (sur la vente et sur sa dette liée) :
  // total, caisse, reçu, date, articles ne bougent pas. Trace au journal.
  const ajouterClientAVente = async (v) => {
    if (!["admin", "gerant"].includes(profile.role)) { uAlert("🔒 Ajouter le client d'une vente : réservé au gérant et à l'administrateur."); return; }
    if (bloquerSiLecture(db, profile)) return;
    const fraiche = (db.ventes || []).find((x) => x.id === v.id) || v;
    if (!numeroManquant(fraiche.tel)) { uAlert("Cette vente a déjà un numéro de client."); return; }
    const nom = await uPrompt(`Nom du client pour le reçu ${numeroRecu(fraiche)} :`, fraiche.client || "");
    if (nom == null) return;
    const tel = await uPrompt("Numéro de téléphone du client (au moins 8 chiffres) :", "");
    if (tel == null) return;
    if (numeroManquant(tel)) { uAlert("Entrez un numéro d'au moins 8 chiffres."); return; }
    const nomPropre = String(nom).trim() || fraiche.client || "";
    if (!(await uConfirm(`Ajouter ce client à la vente (reçu ${numeroRecu(fraiche)}) ?\n\n• Nom : ${nomPropre || "non renseigné"}\n• Numéro : ${String(tel).trim()}\n\nLe total, la caisse, le reçu et la date ne changent pas.`))) return;
    const dbApres = {
      ...db,
      ventes: (db.ventes || []).map((x) => (x.id === fraiche.id ? { ...x, client: nomPropre, tel: String(tel).trim() } : x)),
      dettes: (db.dettes || []).map((d) => (d.vente_id === fraiche.id ? { ...d, client: nomPropre || d.client, tel: String(tel).trim() } : d)),
    };
    save(dbApres, `📞 Client ajouté à la vente (reçu ${numeroRecu(fraiche)}) : ${nomPropre || "sans nom"} — ${String(tel).trim()} — par ${profile.nom}`);
    setMsg(`✅ Client ajouté au reçu ${numeroRecu(fraiche)}.`);
    if (await uConfirm("Envoyer maintenant le reçu à ce client par WhatsApp (du numéro BMI) ?")) await envoyerRecuLigne({ ...fraiche, client: nomPropre, tel: String(tel).trim() });
  };
  // ---- ✏️ REMISE APRÈS-VENTE (Timo, 29/10/2026, « 1 admin + gérant, 2 oui,
  // 3 ok, 4 oui, 5 oui, lance ») : une remise accordée APRÈS l'encaissement,
  // sans qu'aucun article ne revienne (au contraire d'une reprise). Le reçu
  // ne change pas ; le chiffre d'affaires et la commission deviennent nets ;
  // l'argent part par la dette (si elle n'est pas soldée) ou par une sortie
  // de caisse « Remboursement client » du jour (lib/remiseApresVente.js).
  const remiseApresVente = async (v) => {
    if (!ROLES_REMISE_APRES_VENTE.includes(profile.role)) { uAlert("🔒 Remise après-vente : réservée au gérant et à l'administrateur."); return; }
    if (bloquerSiLecture(db, profile)) return;
    const venteFraiche = (db.ventes || []).find((x) => x.id === v.id) || v;
    const plafond = plafondRemiseApresVente(venteFraiche);
    if (!(plafond > 0)) { uAlert("Il ne reste rien à offrir en remise sur cette vente (déjà soldée par des reprises ou des remises après-vente)."); return; }
    const saisie = await uPrompt(`Montant de la remise après-vente sur le reçu ${numeroRecu(venteFraiche)} (au plus ${fmt(plafond)}) :`, "");
    if (saisie == null) return;
    const montant = Math.round(Number(String(saisie).replace(",", ".")) || 0);
    if (!(montant >= 1) || montant > plafond) { uAlert(`Entrez un montant entre 1 F et ${fmt(plafond)}.`); return; }
    const motif = await uPrompt("Motif de cette remise (obligatoire) :", "");
    if (motif == null) return;
    if (!String(motif).trim()) { uAlert("Le motif est obligatoire."); return; }
    const moyen = await uChoix("Si un remboursement est dû, par quel moyen l'argent est-il rendu ?", MOYENS_REMBOURSEMENT);
    if (!moyen) return;
    const r = construireRemiseApresVente(db, venteFraiche, { montant, motif, moyen }, profile, today());
    if (r.refus) { uAlert(r.refus); return; }
    if (!(await uConfirm(
      `Accorder une remise de ${fmt(r.montant)} sur la vente (reçu ${numeroRecu(venteFraiche)}) ?\n\n` +
      `• Motif : ${motif}\n` +
      (r.dette
        ? `• La dette du client passe de ${fmt(r.detteAvant.montant)} à ${fmt(r.dette.montant)}${r.rembourse > 0 ? `\n• ${fmt(r.rembourse)} versés en trop lui sont rendus (${moyen})` : ""}`
        : `• ${fmt(r.rembourse)} rendus au client (${moyen}) — sortie de caisse du jour`) +
      `\n• Le reçu et le total encaissé ne changent pas ; le chiffre d'affaires et la commission sont réduits d'autant`
    ))) return;
    const dbApres = appliquerRemiseApresVente(db, r);
    save(dbApres, r.journal);
    // 📲 L'avis part TOUT SEUL du numéro BMI, sans question (Timo, « 5 oui »).
    const bq = infoBq(venteFraiche.boutique);
    const envoi = envoiRemiseApresVente({
      client: venteFraiche.client, tel: venteFraiche.tel, numero: numeroRecu(venteFraiche), montant: r.montant, motif,
      situation: situationRemiseApresVente({ rembourse: r.rembourse, moyen, dette: r.dette, fmt }), boutique: bq, fmt,
    });
    const msgWa = await envoyerRecuSansQuestion({
      envoi, tel: venteFraiche.tel, nom: venteFraiche.client, espaceFormation: !!bq.formation, save, profile,
      ref: { vente_id: venteFraiche.id, remise_ref: r.ref },
      noms: { titre: "L'avis de remise après-vente", sujet: "L'avis de remise après-vente" },
    });
    if (msgWa) uAlert(msgWa);
  };
  // 🧾 LE BON PART DU NUMÉRO BMI (Timo, 25/09/2026 : « le bon de retour et de
  // reprise n'envoie pas le message WhatsApp automatiquement par le numéro de
  // BMI »). Modèles `bon_reprise` / `bon_retour` : la forme du bon imprimé.
  // UNE écriture dans 📲 WhatsApp, sur le modèle PARTI, sans donner la
  // conversation à celui qui a fait le geste (la règle des reçus).
  const envoyerBonDuNumeroBmi = async (bon, bq) => {
    const envoi = envoiBon({ bon, boutique: bq, fmt, dFR });
    if (!envoi) return { auto: false, motif: "" };
    const r = await envoyerModele({ tel: bon.tel, modele: envoi.modele, variables: envoi.variables, espaceFormation: !!bq.formation, sansRepli: true });
    if (r.auto) {
      save((e) => ({
        ...e,
        messages: messagesAvecLigneEnvoi(e.messages, { profile, tel: bon.tel, nom: bon.client, modele: envoi.modele, variables: envoi.variables, ref: { bon_numero: bon.numero, bon_vente_id: bon.vente_id }, envoi: r }),
      }));
    }
    return { auto: !!r.auto, motif: r.motif || "", envoi, reseau: !!r.reseau };
  };
  // UN chemin pour proposer un bon (reprise ou retour). Juste APRÈS le geste
  // (`apresGeste`), il part TOUT SEUL du numéro BMI, sans question et sans
  // repli — comme le reçu d'une vente ; ce qui s'est passé se lit sous le
  // titre. Puis : imprimer, ou plus tard. Depuis la ligne de la vente,
  // « Envoyer par WhatsApp » passe par le numéro BMI APRÈS une question.
  const proposerBon = async (bon, bq, { apresGeste = false } = {}) => {
    if (!bon) return;
    const libelle = bon.type === "reprise" ? "Bon de reprise" : "Bon de retour";
    let parti = false;
    if (apresGeste && telDigits(bon.tel)) {
      const r = await envoyerBonDuNumeroBmi(bon, bq);
      parti = r.auto;
      // 📶 22/12/2026 : sans réseau, le bon est GARDÉ (employé ET administrateur)
      // et repart du numéro BMI au retour de la connexion.
      let garde = false;
      if (!r.auto && r.envoi && !bq.formation && (r.reseau || r.reessayable || !navigator.onLine)) {
        const g = await signalerEnvoiImpossible({ tel: bon.tel, envoi: r.envoi, motif: r.motif, reessayable: true, ligne: { nom: bon.client, ref: { bon_numero: bon.numero, bon_vente_id: bon.vente_id }, ecran: "ventes", boutique: bon.boutique || "" } });
        garde = !!g.garde;
      }
      if (garde) parti = true;
      setNoteRecuWa(garde ? `📶 Le ${libelle.toLowerCase()} ${bon.numero} n'a pas pu partir (pas de réseau) : il est gardé et repartira tout seul du numéro BMI dès que la connexion reviendra.` : r.auto
        ? `📲 ${libelle} ${bon.numero} envoyé du numéro BMI à ${bon.client || "ce client"}.`
        : r.motif && !motifAttendu(r.motif) ? `Le ${libelle.toLowerCase()} ${bon.numero} n'est pas parti du numéro BMI : ${r.motif} Le bouton 🧾 de la vente reste là pour l'envoyer.` : "");
    }
    const options = ["🖨 Imprimer", ...(bon.tel && !parti ? ["Envoyer par WhatsApp"] : []), "Plus tard"];
    const choix = await uChoix(`${libelle} ${bon.numero} — le client garde une trace de ce qui a été repris et rendu.${parti ? "\n\n📲 Déjà envoyé au client du numéro WhatsApp BMI." : ""}`, options);
    if (choix === "🖨 Imprimer") imprimerBon(bon, bq);
    else if (choix === "Envoyer par WhatsApp") {
      if ((apresGeste && peutEcrireDeSonNumero(profile)) || !telDigits(bon.tel) || bq.formation) { bonWhatsApp(bon, bq); return; }
      if (!await uConfirm(`Envoyer le ${libelle.toLowerCase()} N° ${bon.numero} à ${bon.client || "ce client"} (${bon.tel}) du numéro WhatsApp BMI ?`)) return;
      const r = await envoyerBonDuNumeroBmi(bon, bq);
      if (r.auto) { await uAlert(`✅ ${libelle} N° ${bon.numero} envoyé du numéro BMI à ${bon.client || "ce client"}.`); return; }
      if (!peutEcrireDeSonNumero(profile)) {
        await signalerEnvoiImpossible({ tel: bon.tel, envoi: r.envoi, motif: r.motif, reessayable: r.reseau || r.reessayable, ligne: { nom: bon.client, ref: { bon_numero: bon.numero, bon_vente_id: bon.vente_id }, ecran: "ventes", boutique: bon.boutique || "" }, prevenir: uAlert });
        return;
      }
      if (r.motif && !motifAttendu(r.motif)) await uAlert(`${r.motif}\n\nWhatsApp va s'ouvrir avec le bon : le message part de VOTRE numéro.`);
      bonWhatsApp(bon, bq);
    }
  };
  // Les bons d'une vente déjà enregistrés : réimprimables depuis sa ligne.
  const bonsDeVente = (v) => [
    ...bonsRepriseDeVente(db, v).map((b) => ({ bon: b, libelle: `↩ Bon de reprise ${dFR(b.date)} — ${articlesDuBon(b)}` })),
    ...retoursDeVente(db, v).map((r) => ({ bon: bonRetour(db, v, r), libelle: `🔁 Bon de retour ${dFR(r.date)} — ${r.qte} × ${r.article}` })),
    // 🔄 Le document d'un échange est le REÇU de la nouvelle vente (« Échange du
    // reçu n° … », l'article rendu, le rendu au client) : il se retrouve ici, sur
    // l'ancienne ligne comme sur la nouvelle (Timo, 14/10/2026 : « le bon d'échange
    // n'est plus visible à télécharger »).
    ...echangesDeLaVente(liste, v).filter((e) => e.nouvelle).map((e) => ({ recu: e.nouvelle, libelle: `🔄 Reçu de l'échange ${e.ref} — reçu ${e.numero}` })),
  ];
  const ouvrirBons = async (v) => {
    const liste = bonsDeVente(v);
    if (!liste.length) return;
    let choisi = liste[0];
    if (liste.length > 1) {
      const c = await uChoix("Quel bon ?", liste.map((x) => x.libelle));
      if (!c) return;
      choisi = liste.find((x) => x.libelle === c);
    }
    if (choisi.recu) { imprimerRecuDeVente(db, choisi.recu, infoBq(choisi.recu.boutique), db.produits); return; }
    await proposerBon(choisi.bon, infoBq(v.boutique));
  };
  const ouvrirRetour = (v) => {
    if (refuserSaufRoles(profile, ROLES_RETOUR_GARANTIE, "Enregistrer un retour sous garantie")) return;
    const lignesStock = lignesVente(v).filter((l) => !l.hors_boutique && l.produit_id);
    if (!lignesStock.length) { uAlert("Cette vente ne porte aucun article de stock à échanger."); return; }
    setRetour({ vente: v, produit_id: lignesStock[0].produit_id, qte: "1", motif: "", facture: false, montant: "", detail: "" });
  };
  const confirmerRetour = async () => {
    if (refuserSaufRoles(profile, ROLES_RETOUR_GARANTIE, "Enregistrer un retour sous garantie")) return;
    if (bloquerSiLecture(db, profile)) return;
    const r = retour;
    if (r.facture && !(Number(r.montant) > 0)) { uAlert("Indiquez le montant facturé, ou repassez sur « Gratuit »."); return; }
    const resultat = construireRetour(db, r.vente, {
      produit_id: r.produit_id, qte: Number(r.qte), motif: r.motif,
      montantFacture: r.facture ? Number(r.montant || 0) : 0, detailFacture: r.detail,
    }, profile);
    if (resultat.erreur) { uAlert(resultat.erreur); return; }
    const { ajustements, dette, ref, produit } = resultat;
    const n = Number(r.qte);
    if (!(await uConfirm(
      `Échanger ${n} × « ${produit.nom} » (reçu ${numeroRecu(r.vente)}) ?\n\n` +
      `• Le défectueux entre au SAV — jamais remis en vente\n` +
      `• ${n} remplacement(s) sortent du stock de ${r.vente.boutique}\n` +
      (dette
        ? `• Frais facturés au client : ${fmt(dette.montant)} (${(r.detail || "frais d'échange").trim()}) — une dette est créée à son nom`
        : `• GRATUIT — coût de garantie pour l'entreprise : ${fmt(n * ajustements[0].prix_achat)}`)
    ))) return;
    save({
      ...db,
      ajustements: [...ajustements, ...(db.ajustements || [])],
      ...(dette ? { dettes: [dette, ...(db.dettes || [])] } : {}),
    }, `🔁 Retour ${ref} : ${n} × ${produit.nom} échangé(s) sous garantie (reçu ${numeroRecu(r.vente)}${r.vente.client ? `, ${r.vente.client}` : ""})${dette ? ` — frais facturés ${fmt(dette.montant)}` : " — gratuit"}`);
    setRetour(null);
    uAlert(`✅ Retour ${ref} enregistré.\n\nLe défectueux attend son sort dans 📦 Stocks → 🔧 Défectueux / SAV (renvoi au fournisseur ou rebut).${dette ? `\n\nLes frais (${fmt(dette.montant)}) sont dans 💳 Dettes, au nom du client.` : ""}`);
    // Le bon de retour, tout de suite (Timo, 14/09/2026).
    const dbApres = { ...db, ajustements: [...ajustements, ...(db.ajustements || [])], ...(dette ? { dettes: [dette, ...(db.dettes || [])] } : {}) };
    const retourFait = retoursDeVente(dbApres, r.vente).find((x) => x.ref === ref);
    await proposerBon(bonRetour(dbApres, r.vente, retourFait), infoBq(r.vente.boutique), { apresGeste: true });
  };

  // ⚠ Demande Timo : reprendre une vente déjà encaissée pour en faire un devis
  // (libre, comme « Autre ») — le client peut ainsi demander d'ajouter des
  // équipements + une installation, avec le même parcours qu'un devis normal
  // (signature du contrat, programmation du chantier). Réservé à l'admin, au
  // responsable commercial, et au vendeur qui a fait CETTE vente précise.
  const peutTransformerEnDevis = (v) => profile.role === "admin" || profile.role === "resp_commercial" || v.par === profile.nom;
  const transformerEnDevis = async (v) => {
    if (!(await uConfirm(`Transformer la vente ${numeroRecu(v)} (${fmt(totalVente(v))}) en devis d'installation ?\n\nLes articles de la vente serviront de point de départ — vous pourrez en ajouter d'autres, comme pour un devis normal.`))) return;
    // Client : on tente de retrouver un compte existant par téléphone (le plus
    // fiable) pour pré-remplir le destinataire ; sinon le vendeur le choisira
    // ou en créera un, exactement comme pour un devis créé de zéro.
    // ⚠ memeNumero : un numéro noté avec l'indicatif ne retrouvait pas son
    // compte, et le devis repartait sans destinataire.
    const clientTrouve = v.tel ? db.users.find((u) => u.role === "client" && u.tel && memeNumero(u.tel, v.tel)) : null;
    onTransformerEnDevis({
      depuis_vente: true,
      client: clientTrouve || null,
      devis: {
        type_devis: "autre",
        total: totalVente(v),
        vente_numero: numeroRecu(v),
        lignes: lignesVenteEnAutres(v),
      },
    });
  };

  const liste = db.ventes.filter((v) => v.boutique === boutique);
  // 🔄 Une vente née d'un échange ne compte que ce que le client a payé en plus
  // (Timo, 14/10/2026 : « a ») — l'avoir est dit à côté, la caisse ne bouge pas.
  const ventesDuJour = liste.filter((v) => String(v.date) === today());
  const totalJour = ventesDuJour.reduce((s, v) => s + totalVenteDuJour(v), 0);
  const avoirsDuJour = ventesDuJour.reduce((s, v) => s + Math.min(totalVente(v), Number(v.avoir_echange || 0)), 0);
  // L'argent rendu sur un échange ce jour-là : une sortie du tiroir, dite à côté, jamais retirée des ventes (Timo, 14/10/2026).
  const renduDuJour = ventesDuJour.reduce((s, v) => s + Number(v.echange_de?.rendu || 0), 0);

  // ---- Listes regroupées : Ventes (par défaut) / Proformas, avec recherche ----
  const [vueListe, setVueListe] = useState("ventes");
  // 📋 L'inventaire (Timo, 10/10/2026, « A a… lance ») : 🛒 Vendre / 📋
  // Inventaire, pour le gérant et l'administrateur (`peutVoirInventaire`).
  const [ongletVentes, setOngletVentes] = useState("vendre");
  // 🔔 Une notification cliquée (16/10/2026) : un achat pour un chantier
  // réglé → la boutique qui l'a remis, la liste « 🏗 Achats chantier ».
  useCibleBoutique(cible, "ventes", setBq, profile, "ventes", () => { setOngletVentes("vendre"); setVueListe("achats"); });
  // 🔍 Un résultat de la loupe (05/12/2026) : la vente ou la proforma trouvée est dépliée dans SA liste.
  useCible(cible, "ventes", (c) => {
    if (!c.vente && !c.proforma) return;
    setOngletVentes("vendre");
    setVueListe(c.proforma ? "proformas" : "ventes");
    setRechercheListe(c.recherche || "");
    if (c.proforma) setProformaDepliee(c.proforma); else setVenteDepliee(c.vente);
  });
  const [rechercheListe, setRechercheListe] = useState("");
  // ⚠ Demande Timo (capture Ventes) : filtre par période (jour/semaine/
  // mois/année) + onglets par mode de paiement, en plus de la recherche —
  // réutilise periodes()/inP() déjà existants (Dashboard.jsx) pour rester
  // cohérent avec le reste de l'app. "Tout" = pas de filtre (comportement
  // d'origine préservé par défaut).
  // 📅 Le filtre de période est écrit UNE fois (components/FiltrePeriode.jsx,
  // 05/10/2026) — Dépenses, Dettes et Tous les devis passent par le même.
  const periode = useFiltrePeriode();
  const [filtrePaiement, setFiltrePaiement] = useState("");
  // Les deux bornes appliquées — null = aucun filtre de période. UN seul
  // calcul, lu par les deux listes (ventes ET proformas), pour qu'elles ne
  // puissent pas diverger.
  const bornesPeriode = periode.bornes;
  const voitProformas = ["vendeur", "gerant", "resp_commercial", "admin"].includes(profile.role);
  // 🏗 Les achats pour les chantiers de CETTE boutique (gérant, administrateur).
  const nbAchatsBoutique = chantiersEspace.reduce((s, c) => s + achatsDe(c).filter((a) => a.boutique === boutique).length, 0);
  const voitAchatsChantier = peutAcheterPourChantier(profile) && nbAchatsBoutique > 0;
  // ⚠ RELEVÉ LE 05/09/2026 (question de Timo : « les ventes et les proformas
  // sont-ils cloisonnés ? ») : cette liste lisait db.proformas BRUT. Le
  // serveur ne livre à un compte cloisonné que son espace — mais
  // l'administrateur principal reçoit les deux, et voyait donc les
  // proformas d'entraînement mêlées aux vraies. C'est l'espace REGARDÉ qui
  // décide, comme partout (filtreEspaceAffichage).
  const proformasListe = (db.proformas || []).filter(filtreEspaceAffichage(db, profile));
  const qListe = normNom(rechercheListe);
  // Ordre DÉCROISSANT : les ventes et proformas les plus récentes d'abord
  // (ventes : date + heure ; proformas : date + horodatage précis).
  const cleDate = (x) => `${x.date || ""} ${x.heure || ""} ${x.ts || ""}`;
  const triDesc = (a, b) => cleDate(b).localeCompare(cleDate(a));
  // ⚠ Lot C : l'ancien numéro d'une vente renumérotée après collision
  // (numero_avant_collision) reste cherchable — c'est LUI qui figure sur le
  // reçu papier déjà remis au client avant la réparation.
  const listeFiltree = (!qListe ? liste : liste.filter((x) => correspond(`${numeroRecu(x)} ${x.numero_avant_collision || ""} ${x.client || ""} ${x.tel || ""}`, qListe)))
    .filter((x) => !bornesPeriode || inP(x.date, bornesPeriode[0], bornesPeriode[1]))
    .filter((x) => !filtrePaiement || x.paiement === filtrePaiement)
    .slice().sort(triDesc);
  // 💸 Les bandes noires des versements (08/10/2026, « 1a, 2a, 3a » puis « a ») :
  // elles suivent la PÉRIODE ; la recherche et le moyen de paiement ne les
  // retirent pas, et leur résumé ne change jamais (lib/bandesVersement.js).
  const bandesAffichees = bandesDeVersement(db, boutique, totalVente)
    .filter((b) => !bornesPeriode || inP(b.date, bornesPeriode[0], bornesPeriode[1]));
  const lignesAvecBandes = intercalerBandes(listeFiltree, bandesAffichees);
  const proformasFiltres = (!qListe ? proformasListe : proformasListe.filter((pf) => correspond(`${pf.numero || ""} ${pf.client || ""} ${pf.tel || ""}`, qListe)))
    .filter((x) => !bornesPeriode || inP(x.date, bornesPeriode[0], bornesPeriode[1]))
    .slice().sort(triDesc);
  const btnVue = (actif) => `px-4 py-1.5 rounded-lg text-sm font-bold ${actif ? "bg-sky-800 text-white" : "bg-white border border-slate-300 text-slate-600 hover:bg-slate-100"}`;
  const infoBq = (nom) => db.boutiques.find((b) => b.nom === nom) || {};
  // 📊 L'inventaire GÉNÉRAL (10/10/2026, « A a, B a, C a, D a ») : l'administrateur
  // seul ; les caisses de l'espace REGARDÉ (boutiques de vente + 🏗 CHANTIER,
  // jamais un magasin — la rangée du RÉSUMÉ de 🔒 Caisse) ; les caisses
  // centrales en réel seulement.
  const voitGeneral = peutVoirInventaireGeneral(profile);
  const enGeneral = ongletVentes === "general" && voitGeneral;
  const enAttente = ongletVentes === "attente" && peutNoterAttente(profile);
  const nomsGeneral = enGeneral ? boutiquesVisibles(db, profile, [...boutiquesVente(db), ...(db.boutiques || []).filter((b) => b.terrain)]).map((b) => b.nom) : [];
  const formationRegardee = enGeneral ? afficheChiffresFormation(db, profile) : false;

  // ⚡ 31/12/2026 (Timo : « quand on saisit dans un champ, que ce qu'on saisit
  // apparaisse instantanément ») : les lignes de la liste ne se reconstruisent
  // QUE si ce qui les concerne change (la base, la boutique, la recherche, la
  // période, le moyen de paiement, la ligne dépliée) — plus à chaque chiffre
  // tapé dans le panier. Les boutons d'une ligne appellent TOUJOURS la version à
  // jour de leur fonction (`dernierGeste`), jamais celle du dernier affichage de
  // la liste : aucun état périmé possible.
  const dernierGeste = useRef({});
  dernierGeste.current = { ajouterClientAVente, envoyerRecuLigne, ouvrirBons, ouvrirEchange, ouvrirReprise, ouvrirRetour, supprimerVente, transformerEnDevis, verserVente, remiseApresVente, onTransformerEnDevis };
  const cleBornes = bornesPeriode ? `${bornesPeriode[0]}|${bornesPeriode[1]}` : "";
  const lignesTableau = useMemo(() => {
    const ajouterClientAVente = (...a) => dernierGeste.current.ajouterClientAVente(...a);
    const envoyerRecuLigne = (...a) => dernierGeste.current.envoyerRecuLigne(...a);
    const ouvrirBons = (...a) => dernierGeste.current.ouvrirBons(...a);
    const ouvrirEchange = (...a) => dernierGeste.current.ouvrirEchange(...a);
    const ouvrirReprise = (...a) => dernierGeste.current.ouvrirReprise(...a);
    const ouvrirRetour = (...a) => dernierGeste.current.ouvrirRetour(...a);
    const supprimerVente = (...a) => dernierGeste.current.supprimerVente(...a);
    const transformerEnDevis = (...a) => dernierGeste.current.transformerEnDevis(...a);
    const verserVente = (...a) => dernierGeste.current.verserVente(...a);
    const remiseApresVente = (...a) => dernierGeste.current.remiseApresVente(...a);
    const onTransformerEnDevis = dernierGeste.current.onTransformerEnDevis ? (...a) => dernierGeste.current.onTransformerEnDevis(...a) : undefined;
    return (lignesAvecBandes.map(({ vente: v, i, bande: b }) => b ? (
              /* 💸 La bande noire d'un versement, et ce qui s'est vendu depuis le précédent. */
              <tr key={`bande-${b.id}`} data-bande-versement>
                <td colSpan={10} className="px-3 py-2 bg-slate-900 text-white border-y-2 border-slate-900">
                  <div className="text-sm font-bold">
                    💸 Versement du {dFR(b.date)}{b.heure ? ` à ${b.heure}` : ""} — {fmt(b.montant)} → {b.destination}
                    <span className={`ml-2 text-xs font-semibold ${b.valide ? "text-green-300" : "text-amber-300"}`}>{b.valide ? "✅ validé" : "⏳ en attente"}</span>
                    {b.par && <span className="ml-2 text-xs font-normal text-slate-300">· par {b.par}</span>}
                  </div>
                  <div data-bande-resume className="text-xs text-slate-200 mt-0.5">
                    🛒 {b.premiere ? "Depuis le début" : "Depuis le versement précédent"} : {resumeBande(b, fmt)}
                    <span className="text-slate-400"> — toutes les ventes, quels que soient les filtres</span>
                  </div>
                  {b.reglesEspeces > 0 && <div data-bande-dettes className="text-xs text-slate-200">➕ Dettes réglées en espèces : {fmt(b.reglesEspeces)}</div>}
                  {b.chantier?.nb > 0 && <div data-bande-chantier className="text-xs text-amber-200">🏗 Devis encaissés dans la caisse {LIBELLE_CAISSE_CHANTIER} : {b.chantier.nb} vente{b.chantier.nb > 1 ? "s" : ""}, {fmt(b.chantier.montant)} — pas dans ce tiroir</div>}
                </td>
              </tr>
            ) : (
              <Fragment key={v.id}>
              <tr data-ligne={v.id} data-ligne-vente={v.id} data-vente-grisee={ventesGrisees.has(v.id) ? "" : undefined} onClick={() => setVenteDepliee((d) => (d === v.id ? null : v.id))} className={`border-t border-slate-100 align-middle cursor-pointer ${classeLigneDepliable(venteDepliee === v.id, i, ventesGrisees.has(v.id) ? FOND_GRISE : "")}`} title={lignesVente(v).length > ARTICLES_VISIBLES ? (venteDepliee === v.id ? "Cliquer pour replier" : "Cliquer pour voir tous les articles") : undefined}>
                <td data-vente-client className={`px-3 py-2 min-w-[150px] ${celluleFigee(fondLigneDepliable(venteDepliee === v.id, i, ventesGrisees.has(v.id) ? FOND_GRISE : ""), venteDepliee === v.id)}${texteGrise(v)}`}>{v.client && v.client !== "Client non renseigné" ? <div className="font-semibold text-slate-800">{v.client}</div> : <div className="text-slate-400">—</div>}{v.tel ? <div className="text-xs text-slate-500">{v.tel}</div> : null}</td>
                <td className={`px-3 py-2 whitespace-nowrap${texteGrise(v)}`}><div className="font-semibold text-slate-800">{dFR(v.date)}</div>{v.heure && <div className="text-xs text-slate-400">{v.heure}</div>}</td>
                <td className={`px-3 py-2 whitespace-nowrap font-mono text-xs text-slate-600${texteGrise(v)}`}>{numeroRecu(v)}{v.numero_avant_collision && <span title={`Renuméroté après collision hors ligne — le reçu papier remis au client porte le n° ${v.numero_avant_collision}`} className="ml-1 px-1 rounded bg-amber-100 text-amber-800 font-sans font-semibold">ex {v.numero_avant_collision}</span>}</td>
                <td className={`px-3 py-2 min-w-[260px]${texteGrise(v)}`}><ArticlesVente v={v} deplie={venteDepliee === v.id} /></td>
                <td className={`px-3 py-2 tabular-nums text-right${texteGrise(v)}`}>{qteVente(v)}</td>
                <td className={`px-3 py-2 tabular-nums text-right whitespace-nowrap${texteGrise(v)}`}>{(() => {
                  /* 09/10/2026 (Timo, « tout est bon ») : UN chiffre en gras par ce qui compte.
                     Une vente reprise → le RESTE en gras, le total en normal ; une vente à crédit →
                     le total en normal, de la couleur du mot « Crédit », et l'AVANCE en gras EN BAS
                     (« avance : 0 F » s'il n'y en a pas). Une vente ordinaire garde son total en gras. */
                  const repris = montantRepris(v);
                  const reprisOrdinaire = montantReprisHorsEchange(v);
                  // ✏️ 29/10/2026 : la remise après-vente baisse le reste à payer tout
                  // comme une reprise, sans qu'aucun article ne revienne.
                  const remiseApres = montantRemiseApresVente(v);
                  const resteNet = Math.max(0, totalVente(v) - reprisOrdinaire - remiseApres);
                  const avance = avanceDeVente(db, v);
                  const credit = avance !== null;
                  const classeTotal = credit ? "text-amber-800" : (repris > 0 || remiseApres > 0) ? "text-slate-700" : "font-bold text-slate-900";
                  return <>
                    <div data-vente-total className={classeTotal}>{fmt(totalVente(v))}</div>
                    {v.remise ? <div className="text-xs text-red-600">−{fmt(v.remise)}{v.remise_pct ? ` · ${v.remise_pct} %` : ""}</div> : null}
                    {remiseApres > 0 ? <div data-vente-remise-apres className="text-xs text-pink-700">✏️ remise après-vente : −{fmt(remiseApres)}</div> : null}
                    {repris > 0 ? (
                      /* 07/10/2026 : ce qui a été repris et la valeur restante de la facture.
                         🔄 14/10/2026 (Timo : « l'échange a rendu 45 000… pourquoi −110 000 ? ») :
                         un ÉCHANGE dit où est partie la valeur de l'article rendu — le nouveau
                         reçu, et l'argent qui a bougé (le chiffre en gras). « reste » ne se dit
                         que s'il y a eu une reprise ordinaire (ou une remise après-vente). */
                      <div data-vente-reprise>
                        {reprisOrdinaire > 0 ? <div className="text-xs text-amber-700">↩ repris : −{fmt(reprisOrdinaire)}</div> : null}
                        {echangesDeLaVente(liste, v).map((e) => (
                          <div key={e.ref} data-vente-echangee className="text-xs text-teal-700">
                            <div>🔄 article rendu : {fmt(e.valeur)}</div>
                            {e.numero ? <div>→ nouveau reçu {e.numero} : {fmt(e.total)}</div> : null}
                            {e.rendu > 0 ? <div className="font-bold text-slate-900">rendu au client : {fmt(e.rendu)}</div>
                              : e.paye > 0 ? <div className="font-bold text-slate-900">payé en plus : {fmt(e.paye)}</div>
                              : e.nouvelle ? <div>même valeur</div> : null}
                          </div>
                        ))}
                        {reprisOrdinaire > 0 ? <div className="font-bold text-slate-900">reste : {fmt(resteNet)}</div> : null}
                      </div>
                    ) : null}
                    {remiseApres > 0 && !(reprisOrdinaire > 0) ? <div className="font-bold text-slate-900">reste : {fmt(resteNet)}</div> : null}
                    {Number(v.avoir_echange || 0) > 0 ? (
                      /* 🔄 La vente née d'un échange : l'article rendu en a payé une part. */
                      <div data-vente-avoir title={`Échange du reçu ${v.echange_de?.numero || ""}`}><div className="text-xs text-teal-700">🔄 avoir {v.echange_de?.numero || ""} : −{fmt(v.avoir_echange)}</div><div className="font-bold text-slate-900">payé : {fmt(Math.max(0, totalVente(v) - Number(v.avoir_echange || 0)))}</div></div>
                    ) : null}
                    {credit ? <div data-vente-avance className="font-bold text-slate-900">avance : {fmt(avance)}</div> : null}
                  </>;
                })()}</td>
                <td className={`px-3 py-2 whitespace-nowrap${texteGrise(v)}`}><PastillePaiement paiement={v.paiement} />{v.caisse && v.caisse !== v.boutique && <div data-vente-caisse className="text-[11px] font-semibold text-amber-700 mt-0.5">caisse {libelleCaisse(v.caisse)}</div>}{estDepotChantier(v) && <div data-vente-depot className="text-[11px] font-semibold text-violet-700 mt-0.5">🏗 dépôt — pas une vente</div>}{(() => {
                  // 💸 L'argent de CETTE vente remis au DG (Timo, 09/10/2026) : la trace se lit sous le paiement.
                  const e = etatVersementOrigine(db, versementDeVente(db, v.id));
                  // 09/10/2026 (Timo, « afficher juste versée… dès qu'on clique, le reste apparaît ») :
                  // un mot court, le détail seulement sur la ligne dépliée — la colonne reste étroite
                  // et « Reste à payer » se lit juste à côté du mode de paiement.
                  // ⚠ Le détail ne doit JAMAIS élargir la colonne (Timo : « les colonnes ne doivent pas
                  // bouger, c'est la ligne qui doit s'agrandir ») : `w-0 min-w-full` lui donne la largeur
                  // de la cellule sans la pousser, `whitespace-normal` le fait passer à la ligne.
                  const deplie = venteDepliee === v.id;
                  if (e) return <div data-vente-versee title={e.texte} className={`text-[11px] font-semibold mt-0.5 ${e.valide ? "text-green-700" : "text-amber-700"}`}>💸 versée{deplie ? <div data-vente-versee-detail className="font-normal whitespace-normal w-0 min-w-full">{e.texte}</div> : null}</div>;
                  const g = venteVersable(v) ? versementGeneralDe(v) : null;
                  const mention = g ? mentionVersementGeneral(g) : "";
                  return g ? <div data-vente-dans-versement title={mention} className="text-[11px] text-slate-400 mt-0.5">dans un versement{deplie ? <div data-vente-dans-versement-detail className="whitespace-normal w-0 min-w-full">{mention.replace(/^dans le versement /, "")}</div> : null}</div> : null;
                })()}</td>
                <td data-vente-reste className={`px-3 py-2 tabular-nums text-right whitespace-nowrap${texteGrise(v)}`}>{(() => {
                  // Le reste d'AUJOURD'HUI sur SA dette (« b oui ») ; comptant → « — » (« a oui »).
                  const r = resteAPayerVente(db, v);
                  return r === null ? <span className="text-slate-300">—</span>
                    : r > 0 ? <span className="font-bold text-red-600">{fmt(r)}</span>
                    : <span className="text-xs font-semibold text-green-700">✅ Soldée</span>;
                })()}</td>
                <td className={`px-3 py-2 w-full text-slate-600${texteGrise(v)}`}>{v.commercial || <span className="text-slate-300">—</span>}</td>
                <td className="px-3 py-2 whitespace-nowrap text-right" onClick={(e) => e.stopPropagation()}>
                  {/* 22/11/2026 (Timo : « les ventes ont toujours les icônes ») : « À faire » = LE geste du moment, écrit en mots (🖨 Reçu), puis « ▸ Détail » qui ouvre TOUS les autres gestes en une grille de petits boutons. */}
                  <div className="inline-flex flex-col items-end gap-1">
                    <BoutonGeste data-geste-recu icone="🖨" nom="Reçu" teinte="bleu" onClick={() => imprimerRecuDeVente(db, v, infoBq(v.boutique), db.produits)} titre={estVenteACredit(v) ? "Imprimer le reçu de la dette (reçu de dette, de versement ou définitif)" : "Imprimer le reçu"} />
                    {(() => {
                      // ✓✓ Le dernier message parti du numéro BMI pour cette ligne,
                      // et où il en est (lib/suiviEnvoi.js, 26/09/2026).
                      const e = dernierEnvoiPour(db.messages, { vente_id: v.id });
                      return e ? <span data-suivi-envoi className="text-xs font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap bg-white text-slate-600 border-slate-200">📲 n° BMI<CochesEnvoi statut={e.wa_statut} /></span> : null;
                    })()}
                    <button type="button" data-detail-vente-bouton onClick={() => setVenteDepliee((d) => (d === v.id ? null : v.id))} className="text-[11px] font-bold text-blue-700">{venteDepliee === v.id ? "▾ Détail" : "▸ Détail"}</button>
                  </div>
                </td>
              </tr>
              {venteDepliee === v.id && (
                <tr data-detail-vente className="bg-sky-50">
                  <td colSpan={10} className="px-3 py-2 shadow-[inset_6px_0_0_0_var(--color-sky-700)] border-b-[3px] border-slate-400">
                    {/* 📱 Timo (23/11/2026) : sur téléphone le tableau défile de côté et ses boutons partaient sous la colonne figée (« erser », « primer ») : le bloc reste collé à gauche, à la largeur de l'écran. */}
                    <div data-gestes-vente-cadre className="max-w-full" style={{ position: "sticky", left: 8, width: "calc(100vw - 4rem)" }}>
                    <GrilleGestes data-gestes-vente>
                      <BoutonGeste envoi data-geste-whatsapp icone={<IconeWhatsApp />} nom="Reçu WhatsApp" teinte="vert" onClick={() => envoyerRecuLigne(v)} titre="Envoyer le reçu par WhatsApp (du numéro BMI)" />
                      {bonsDeVente(v).length > 0 && <BoutonGeste icone="🧾" nom="Bons" teinte="gris" onClick={() => ouvrirBons(v)} titre="🧾 Bon de reprise / bon de retour / reçu d'un échange : imprimer ou envoyer par WhatsApp" />}
                      {peutVerserVente(v) && <BoutonGeste icone="💸" nom="Verser" teinte="vert" onClick={() => verserVente(v)} titre="💸 Verser : l'argent de cette vente est remis au DG, à la BANQUE ou au comptable (sans bande noire)" />}
                      {peutTransformerEnDevis(v) && onTransformerEnDevis && <BoutonGeste icone="📋" nom="En devis" teinte="violet" onClick={() => transformerEnDevis(v)} titre="📋 Devis : reprendre cette vente pour en faire un devis d'installation" />}
                      {ROLES_RETOUR_GARANTIE.includes(profile.role) && <BoutonGeste icone="🔁" nom="Retour garantie" teinte="ambre" onClick={() => ouvrirRetour(v)} titre="🔁 Retour : échange sous garantie, sortie de stock SANS vente ni facturation (ou frais partiels)" />}
                      {peutEchanger(profile) && lignesReprenables(v).length > 0 && !v.depot_chantier && !v.travaux_id && <BoutonGeste data-bouton-echange icone="🔄" nom="Échanger" teinte="vert" onClick={() => ouvrirEchange(v)} titre="🔄 Échanger : le client rend un article et en prend un autre — il paie la différence, ou BMI la lui rend" />}
                      {jeSuisPrincipal && lignesReprenables(v).length > 0 && <BoutonGeste icone="↩" nom="Reprise BMI" teinte="orange" onClick={() => ouvrirReprise(v)} titre="↩ Reprise de l'article par BMI : le client ne le prend pas — retour au stock, argent rendu ou dette réduite" />}
                      {ROLES_REMISE_APRES_VENTE.includes(profile.role) && plafondRemiseApresVente(v) > 0 && <BoutonGeste data-bouton-remise-apres-vente icone="✏️" nom="Remise" teinte="rose" onClick={() => remiseApresVente(v)} titre="✏️ Remise après-vente : réduit le montant d'une vente déjà encaissée, sans article rendu — la dette diminue, ou l'argent est rendu" />}
                      {["admin", "gerant"].includes(profile.role) && numeroManquant(v.tel) && <BoutonGeste data-bouton-ajouter-client icone="📞" nom="Ajouter le client" teinte="bleu" onClick={() => ajouterClientAVente(v)} titre="📞 Ajouter le nom et le numéro du client : le reçu pourra lui être envoyé — le total et la caisse ne changent pas" />}
                      {profile.role === "admin" && <BoutonGeste icone="🗑" nom="Supprimer" teinte="rouge" onClick={() => supprimerVente(v)} titre="Supprimer cette vente" />}
                    </GrilleGestes>
                    </div>
                  </td>
                </tr>
              )}
              </Fragment>
            )));
  }, [db, profile, boutique, venteDepliee, qListe, filtrePaiement, cleBornes]);

  // ⚠ Cloisonnement : aucune boutique de l'espace du compte connecté —
  // on n'affiche PAS le formulaire, plutôt que de le laisser écrire dans la
  // boutique de repli (voir boutiqueParDefaut dans lib/calculs.js).
  if (!boutique) return <AucuneBoutique formation={estCompteFormation(db, profile)} />;
  // 🏷 Les demandes de remise : à décider (administrateur, espace regardé) ou à suivre (les miennes).
  const remisesAAutoriser = profile.role === "admin" ? demandesAAutoriser(boutiquesVisibles(db, profile, db.boutiques || [])) : [];
  const mesRemises = profile.role !== "admin" ? mesDemandesRemise(ficheBoutique, profile).filter((d) => d.statut !== "utilisee") : [];
  // La remise générale : UNE case, en % ou libre (12/10/2026). Changer de mode
  // reprend la remise déjà saisie, dans l'autre unité. Un élément JSX, jamais
  // un composant défini ici : la case garderait son curseur.
  const changerModeRemise = (m) => {
    if (m === "montant") setF({ ...f, remiseMode: MODE_REMISE_MONTANT, remiseMontant: remise > 0 ? String(remise) : (f.remiseMontant || "") });
    else setF({ ...f, remiseMode: "pct", remise: remise > 0 ? String(Math.round(remisePct * 100) / 100) : (f.remise || "") });
  };
  const champRemiseGenerale = (
    <div>
      <ChampRemise titre="Remise" mode={f.remiseMode || "pct"} onMode={changerModeRemise}
        pct={f.remise} onPct={(v) => setF({ ...f, remise: v })} montant={f.remiseMontant || ""} onMontant={(v) => setF({ ...f, remiseMontant: v })}
        disabled={aRemiseSurArticle(panier) || !!carteVente} attr={{ "data-remise-generale": "" }} />
      {aRemiseSurArticle(panier) && <div className="text-xs text-orange-600 mt-1 font-semibold">Remise déjà accordée sur un article : pas de remise générale.</div>}
      {carteVente && (
        <div data-carte-vente className="mt-1 rounded-md border border-emerald-300 bg-emerald-50 px-2 py-1 text-xs text-emerald-900 flex items-center gap-2">
          <span>💳 <b>{carteVente.numero}</b> — {carteVente.nom} · remise fixe de {String(carteVente.pct).replace(".", ",")} %{carteVente.commune ? " (commune)" : " (à lui)"}</span>
          <BoutonRond icone="✕" teinte="gris" titre="Retirer la carte de cette vente (la remise part avec elle)" onClick={() => { setCarteVente(null); setF({ ...f, remise: "", remiseMode: "pct", remiseMontant: "" }); setMsg(""); }} />
        </div>
      )}
    </div>
  );
  return (
    <div className="space-y-4">
      {!profile.boutique && <BoutiqueTabs ecran="ventes" db={db} value={enGeneral ? "" : bq} onChange={(nom) => { setBq(nom); if (ongletVentes === "general") setOngletVentes("inventaire"); }} profile={profile} />}
      {(peutVoirInventaire(profile) || peutNoterAttente(profile)) && (
        <div data-rangee-boutons className="flex gap-2 flex-wrap" data-onglets-ventes>
          <button onClick={() => setOngletVentes("vendre")} className={btnVue(ongletVentes === "vendre")} data-onglet-vendre>🛒 Vendre</button>
          {peutVoirInventaire(profile) && <button onClick={() => setOngletVentes("inventaire")} className={btnVue(ongletVentes === "inventaire")} data-onglet-inventaire>📋 Inventaire</button>}
          {voitGeneral && <button onClick={() => setOngletVentes("general")} className={btnVue(enGeneral)} data-onglet-inventaire-general>📊 INVENTAIRE GÉNÉRAL</button>}
          {/* 🔔 Un onglet à part, au bout de la ligne (05/12/2026) : la liste des attentes s'y ouvre d'office. */}
          {peutNoterAttente(profile) && <button onClick={() => setOngletVentes("attente")} className={`${btnVue(enAttente)} sm:ml-auto`} data-onglet-attente>🔔 Noter une attente</button>}
        </div>
      )}
      {enAttente && <AttentesArticles db={db} profile={profile} save={save} enOnglet />}
      {enAttente ? null : enGeneral
        ? <InventaireVentes key="general" db={db} general noms={nomsGeneral} avecCentrales={!formationRegardee} formationEspace={formationRegardee} />
        : ongletVentes === "inventaire" && peutVoirInventaire(profile) ? <InventaireVentes db={db} boutique={boutique} /> : (<>
      <Panel boutique={boutique}>
        <div className="font-bold mb-3 flex items-center gap-2">Nouvelle vente <Badge boutique={boutique} /></div>
        {/* 🏗 Un achat pour un chantier n'est pas une vente : la clôture ne le bloque pas. */}
        {blocageCloture && !enAchatChantier && <div className="mb-3 rounded-lg border-2 border-red-300 bg-red-50 p-3 text-sm font-semibold text-red-800">{blocageCloture}</div>}
        {noteRecuWa && <div data-recu-whatsapp className="mb-3 text-xs text-slate-600">{noteRecuWa}</div>}
        {/* 🏷 Les remises à autoriser (tout administrateur, 29/10/2026), dans
            les boutiques de l'espace regardé. */}
        {remisesAAutoriser.length > 0 && (
          <div data-remises-a-autoriser className="mb-3 rounded-lg border-2 border-amber-300 bg-amber-50 p-3">
            <div className="text-sm font-bold text-amber-900 mb-2">🏷 Remises à autoriser ({remisesAAutoriser.length})</div>
            <div className="space-y-2">
              {remisesAAutoriser.map((d) => (
                <div key={d.id} data-ligne={d.id} data-demande-remise className="rounded-md bg-white border border-amber-200 p-2 text-sm flex flex-wrap items-start gap-3">
                  <div className="flex-1 min-w-[220px]">
                    <div className="font-bold">{d.client}{d.tel ? <span className="font-normal text-slate-500"> · {d.tel}</span> : null} <span className="text-xs font-normal text-slate-500">— {d.boutique}</span></div>
                    <div className="text-xs text-slate-600">{(d.lignes || []).map((l) => `${l.qte} × ${l.article}`).join(" · ")}</div>
                    <div className="text-xs mt-1"><b>{d.remise_mode === MODE_REMISE_MONTANT ? `Remise libre ${fmt(d.remise_montant)}` : `Remise ${d.remise_pct} %`}</b> : {fmt(d.sous_total)} → <b>{fmt(d.sous_total - d.remise_montant)}</b></div>
                    <div className="text-xs text-slate-700 mt-1">Demandée par <b>{d.par}</b> le {dFR(d.date)} à {d.heure} — « {d.motif} »</div>
                  </div>
                  <div className="flex gap-2">
                    <BoutonRond icone="✅" teinte="vert" titre="Accorder cette remise (pour ce panier seulement)" onClick={() => deciderRemise(d, true)} />
                    <BoutonRond icone="✖" teinte="rouge" titre="Refuser (motif obligatoire)" onClick={() => deciderRemise(d, false)} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        {/* 🏷 Mes demandes de remise (vendeur, gérant) : la réponse se lit ici. */}
        {mesRemises.length > 0 && (
          <div data-mes-demandes-remise className="mb-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="text-sm font-bold text-slate-700 mb-2">🏷 Mes demandes de remise</div>
            <div className="space-y-1">
              {mesRemises.map((d) => (
                <div key={d.id} data-ligne={d.id} className="text-sm flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{d.client}</span>
                  <span className="text-xs text-slate-500">{d.remise_mode === MODE_REMISE_MONTANT ? fmt(d.remise_montant) : `${d.remise_pct} %`} sur {fmt(d.sous_total)}</span>
                  <span className={`text-xs font-bold ${d.statut === STATUT_ACCORDEE ? "text-emerald-700" : d.statut === STATUT_REFUSEE_REMISE ? "text-red-700" : "text-amber-700"}`}>
                    {d.statut === STATUT_ACCORDEE && accordExpire(d) ? `⌛ Accordée par ${d.decide_par}, expirée (${VALIDITE_ACCORD_MIN} min) — refaites une demande` : <>{LIBELLE_STATUT_REMISE[d.statut]}{d.decide_par ? ` par ${d.decide_par}` : ""}{d.motif_refus ? ` — ${d.motif_refus}` : ""}{d.statut === STATUT_ACCORDEE ? ` (valable ${VALIDITE_ACCORD_MIN} min)` : ""}</>}
                  </span>
                  {d.statut === STATUT_ACCORDEE && !accordExpire(d) && <BoutonRond icone="🛒" teinte="vert" titre="Remettre ce panier, avec sa remise accordée" onClick={() => remettreAuPanier(d)} />}
                  <BoutonRond icone="✕" teinte="gris" titre={d.statut === STATUT_ATTENTE_REMISE || (d.statut === STATUT_ACCORDEE && !accordExpire(d)) ? "Annuler ma demande" : "Retirer cette ligne"} onClick={() => annulerMaDemande(d)} />
                </div>
              ))}
            </div>
          </div>
        )}
        {produits.length === 0 ? (
          <div className="text-sm text-slate-600">Aucun article en stock. L'administrateur doit d'abord enregistrer les articles dans Stocks.</div>
        ) : (
          <>
            {/* Demande Timo (18/08/2026) : champ discret — le lecteur USB tape
                le code puis Entrée, pas besoin d'une pleine largeur. */}
            <div className="mb-3 max-w-sm">
              <Field label="🔍 Code-barres">
                <input className={inputCls} value={code} onChange={(e) => setCode(e.target.value)} onKeyDown={scanner} placeholder="Scannez ou tapez, puis Entrée…" />
              </Field>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-[0.9fr_1fr_1.6fr_0.6fr_0.9fr_0.9fr] gap-3 items-end">
              <Field label="Domaine">
                <select className={inputCls} value={dom} onChange={(e) => { setDom(e.target.value); setCat(""); setSel({ produit_id: "", qte: "", pu: "", remF: "", remP: "" }); }}>
                  <option value="">— Tous —</option>
                  {domainesDefinis(db).map((d) => <option key={d.id} value={d.id}>{d.icone} {d.nom}</option>)}
                </select>
              </Field>
              <Field label="Catégorie">
                <select className={inputCls} value={cat} onChange={(e) => { setCat(e.target.value); setSel({ produit_id: "", qte: "", pu: "", remF: "", remP: "" }); }}>
                  <option value="">— Toutes —</option>
                  {categories.map((c) => <option key={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="Article">
                <SelecteurArticle produits={dom ? produitsDuDomaine : produits} valeur={sel.produit_id} onChoisir={choisir} dispoRestant={dispoRestant} categorieFiltre={cat} prix={(p) => Number(p.prix_vente || 0)} />
              </Field>
              <Field label="Quantité"><input type="number" min="1" className={inputCls} value={sel.qte} onChange={(e) => setSel({ ...sel, qte: e.target.value })} /></Field>
              <Field label="Prix unitaire (F)"><input type="number" className={inputCls} value={sel.pu} onChange={(e) => setSel({ ...sel, pu: e.target.value, remF: "", remP: "" })} /></Field>
              <ChampRemise titre="Remise ligne" mode={modeRemiseLigne} onMode={setModeRemiseLigne}
                pct={sel.remP} onPct={saisirRemP} montant={sel.remF} onMontant={saisirRemF} disabled={remiseGeneraleSaisie}
                title={remiseGeneraleSaisie ? "Remise générale déjà saisie : pas de remise par article." : ""} attr={{ "data-remise-ligne": "" }} />
              {/* Demande Timo : le libellé ne va jamais à la ligne dans le bouton. */}
              <div className="flex items-end"><button onClick={ajouterAuPanier} className={`w-full whitespace-nowrap ${btnDark}`}>Ajouter au panier</button></div>
            </div>

            <div className="mt-4 bg-white rounded-lg border border-slate-200 overflow-x-auto">
              <div className="px-3 py-2 text-sm font-bold text-slate-700 border-b border-slate-100 bg-slate-50">🛒 Panier ({panier.length} article{panier.length > 1 ? "s" : ""})</div>
              <table className="w-full text-sm">
                <thead><tr className="text-xs text-slate-500 uppercase">{["Article", "Qté", "P.U.", "Remise", "Montant", ""].map((h) => <th key={h} className="text-left px-3 py-2">{h}</th>)}</tr></thead>
                <tbody>
                  {panier.length === 0 && <tr><td colSpan={6} className="px-3 py-4 text-center text-slate-400">Panier vide — scannez ou choisissez des articles.</td></tr>}
                  {panier.map((l, i) => (
                    <tr key={i} className="border-t border-slate-100">
                      <td className="px-3 py-2 font-semibold">{l.article}</td>
                      <td className="px-3 py-2 tabular-nums">{l.qte}</td>
                      <td className="px-3 py-2 tabular-nums">{fmt(l.pu)}</td>
                      <td className="px-3 py-2 tabular-nums text-red-600">{Number(l.remise_ligne || 0) > 0 ? `−${fmt(l.remise_ligne)}` : "—"}</td>
                      <td className="px-3 py-2 tabular-nums font-bold">{fmt(l.qte * l.pu - Number(l.remise_ligne || 0))}</td>
                      <td className="px-3 py-2"><BoutonRond icone="✕" teinte="rouge" titre="Retirer de la liste" onClick={() => retirer(i)} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {voitCaseChantier && (
              <CaseAchatChantier actif={pourChantier} onActif={(v) => { setPourChantier(v); if (!v) setChantierAchatId(""); setMsg(""); }}
                chantiers={chantiersAchat} chantierId={chantierAchatId} onChantier={setChantierAchatId} chantier={chantierAchat}
                ventes={db.ventes} dettes={db.dettes} totalPanier={totalPanierAchat} />
            )}
            {enAchatChantier && (
              <div className="mt-3 max-w-xs">
                {champRemiseGenerale}
              </div>
            )}

            {!enAchatChantier && (
            <div className="mt-4 grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <Field label={origineDevis ? "Payeur (si différent du client)" : "Client"}>
                {/* Timo (15/09/2026) : un client déjà connu de la boutique se
                    propose — un clic remplit le nom ET le numéro. Ce qui est
                    tapé n'est jamais transformé : un client de passage se saisit
                    librement, comme avant. */}
                <ChampSuggestions key={`client-${focusClient}`} autoFocus={focusClient > 0} valeur={f.client} onChange={(v) => setF({ ...f, client: v })}
                  onChoisir={(c) => setF({ ...f, client: c.valeur, tel: c.tel || f.tel, ...identiteDuNumero(c.tel || f.tel) })}
                  suggestions={propositionsClients(clientsConnus(db, boutique), { fmt, dFR })}
                  placeholder={origineDevis ? "Pré-rempli avec le nom du client — modifiez si quelqu'un d'autre paie" : "Nom, ou numéro du client"} />
              </Field>
              <Field label="Prénom">
                <input className={inputCls} value={f.prenom || ""} onChange={(e) => setF({ ...f, prenom: e.target.value })} data-prenom-client />
              </Field>
              <Field label={origineDevis ? "Son numéro" : "Numéro du client"}>
                {/* Timo (15/09/2026) : « la présélection n'est pas possible
                    avec le numéro ? » — la case du numéro propose comme celle
                    du nom, et le clic remplit les deux. */}
                <ChampSuggestions type="tel" valeur={f.tel} onChange={(v) => setF({ ...f, tel: v })}
                  onChoisir={(c) => setF({ ...f, tel: c.valeur, client: c.nom || f.client, ...identiteDuNumero(c.valeur) })}
                  suggestions={propositionsNumeros(clientsConnus(db, boutique), { fmt, dFR })}
                  placeholder="+228 ..." />
              </Field>
              {origineDevis ? (
                Number(f.remise || 0) > 0 && (
                  <Field label="Remise (déjà fixée sur le devis)">
                    <div className={`${inputCls} bg-slate-50 text-slate-600 flex items-center`}>−{fmt(remise)} ({Math.round(Number(f.remise) * 100) / 100} %)</div>
                  </Field>
                )
              ) : champRemiseGenerale}
              {f.commercial && tauxCom > 0 && (
                <Field label={`Rabais offert par ${f.commercial} (F)`}>
                  <input type="number" min="0" max={rabaisMax} className={inputCls} value={f.rabais} onChange={(e) => setF({ ...f, rabais: e.target.value })} />
                  <div className="text-xs text-orange-600 mt-1 font-semibold">
                    Maximum : {fmt(rabaisMax)} — pris sur sa commission, pas sur la marge BMI.
                  </div>
                </Field>
              )}
              {(profile.role === "commercial" || f.commercial) ? (
                <Field label="Commercial"><input className={inputCls} value={f.commercial || profile.nom} disabled /></Field>
              ) : commerciaux.length > 0 && (
                <Field label="Commercial">
                  <select className={inputCls} value={f.commercial} onChange={(e) => setF({ ...f, commercial: e.target.value })}>
                    <option value="">— Aucun —</option>
                    {commerciaux.map((c) => <option key={c.id} value={c.nom}>{c.nom}{c.taux ? ` — ${c.taux} %` : ""}</option>)}
                  </select>
                </Field>
              )}
              <Field label="Paiement">
                <select className={inputCls} value={f.paiement} onChange={(e) => setF({ ...f, paiement: e.target.value })}>
                  {PAIEMENTS.map((p) => <option key={p}>{p}</option>)}
                </select>
              </Field>
              {f.paiement === "Crédit (dette)" && !origineDevis && (
                <Field label="Statut de l'article">
                  <select className={inputCls} value={f.statutArticle || ""} onChange={(e) => setF({ ...f, statutArticle: e.target.value })}>
                    <option value="">— Choisir —</option>
                    <option value="livre">Livré</option>
                    <option value="non_livre">Non livré</option>
                  </select>
                </Field>
              )}
              {f.paiement === "Crédit (dette)" && (
                <Field label="Avance versée">
                  <input type="number" min="0" placeholder="0" className={inputCls} value={f.avance || ""} onChange={(e) => setF({ ...f, avance: e.target.value })} />
                </Field>
              )}
              {/* ⚠ Point 15 de l'audit du 20/08/2026 : l'avance d'une vente à
                  crédit était enregistrée SANS moyen de paiement, et la caisse
                  compte par défaut ce qui n'en porte pas comme des espèces.
                  Une avance réglée en Mobile Money gonflait donc la caisse
                  espèces du jour. Même défaut que sur le formulaire Dettes,
                  corrigé au lot A — celui-ci m'avait échappé. */}
              {f.paiement === "Crédit (dette)" && Number(f.avance || 0) > 0 && (
                <Field label="Avance payée comment ?">
                  <select className={inputCls} value={f.moyen_avance || PAIEMENTS[0]} onChange={(e) => setF({ ...f, moyen_avance: e.target.value })}>
                    {PAIEMENTS.filter((x) => !/Crédit/i.test(x)).map((x) => <option key={x} value={x}>{x}</option>)}
                  </select>
                </Field>
              )}
              <div className="sm:col-span-2 lg:col-span-5">
                <ChampsEntreprise valeur={f.entreprise} onChange={(e) => setF({ ...f, entreprise: e })}
                  aide="La personne saisie au-dessus est son répondant. Le reçu et la proforma portent le nom de l'entreprise et ses coordonnées." />
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <input type="checkbox" checked={ext.actif} disabled={tauxApporteurFige && !!apporteurImpose}
                         onChange={(e) => setExt(tauxApporteurFige ? { actif: e.target.checked, nom: "", tel: "", taux: String(TAUX_APPORTEUR_DEFAUT), montant: "" } : { ...ext, actif: e.target.checked })} />
                  🤝 Un <b>apporteur externe</b> (non-utilisateur) a amené ce client
                </label>
                {ext.actif && (
                  <div className="mt-2 grid sm:grid-cols-2 lg:grid-cols-4 gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3">
                    <Field label="Nom et prénom(s)"><input className={inputCls} value={ext.nom} disabled={tauxApporteurFige && !!apporteurImpose} onChange={(e) => setExt({ ...ext, nom: e.target.value })} /></Field>
                    <Field label="Téléphone"><input className={inputCls} value={ext.tel} disabled={tauxApporteurFige && !!apporteurImpose} onChange={(e) => setExt({ ...ext, tel: e.target.value })} /></Field>
                    <Field label="Commission (%)"><input type="number" min="0" max="100" step="0.5" className={inputCls} value={ext.taux} disabled={tauxApporteurFige} data-taux-apporteur-vente onChange={(e) => setExt({ ...ext, taux: e.target.value, montant: "" })} /></Field>
                    {!tauxApporteurFige && <Field label="… ou montant fixe (F)"><input type="number" min="0" className={inputCls} value={ext.montant} onChange={(e) => setExt({ ...ext, montant: e.target.value, taux: "" })} /></Field>}
                    {tauxApporteurFige && (
                      <div className="sm:col-span-2 lg:col-span-4 text-xs text-amber-900" data-apporteur-du-devis>
                        {apporteurImpose ? "🔒 Nommé dans le devis, avec son pourcentage : il ne se change pas ici." : `🔒 ${TAUX_APPORTEUR_DEFAUT} % d'office, jamais de montant fixe.`} Seul l'administrateur principal peut en décider autrement.
                      </div>
                    )}
                    <div className="sm:col-span-2 lg:col-span-4 text-sm font-bold text-amber-800">
                      Commission de {ext.nom || "l'apporteur"} : <span className="tabular-nums">{fmt(commissionExt(total))}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
            )}

            {(fraisInstallDevis > 0 || fraisTransportDevis > 0) && (
              <div className="mt-3 rounded-xl border-2 border-amber-300 bg-amber-50 p-3">
                <div className="font-bold text-amber-900 text-sm mb-1">🔧 Ce devis inclut des frais en plus des articles</div>
                <div className="text-sm text-slate-700 space-y-0.5">
                  <div>Articles : {fmt(total)}</div>
                  {fraisInstallDevis > 0 && <div>Frais d'installation : {fmt(fraisInstallDevis)}</div>}
                  {fraisTransportDevis > 0 && <div>Transport / livraison : {fmt(fraisTransportDevis)}</div>}
                </div>
                <div className="text-base font-bold text-amber-900 mt-2 pt-2 border-t border-amber-300">
                  MONTANT TOTAL À DEMANDER AU CLIENT : {fmt(totalAEncaisser)}
                </div>
                <div className="text-xs text-slate-500 mt-1">Les frais ne sont pas comptés dans le chiffre d'affaires (ils servent à payer l'équipe d'installation) — mais ils sont bien réels : demandez le montant total ci-dessus.</div>
              </div>
            )}

            {proformaEnModif && (
              <div className="mt-4 rounded-lg border-2 border-amber-400 bg-amber-50 p-3 text-sm text-amber-900" data-proforma-en-modif>
                ✏️ <b>Vous modifiez la proforma N° {proformaEnModif.numero}.</b> Corrigez le panier, le client ou la remise, puis enregistrez :
                elle garde son numéro et sa date, et la modification est notée. Enregistrée, elle peut être renvoyée au client avec son PDF (une question vous est posée). 🧾 et 🖨️ l'enregistrent aussi avant de l'envoyer ou de l'imprimer.
              </div>
            )}
            <div className="mt-4 flex items-center gap-4 flex-wrap">
              {proformaEnModif ? (
                <>
                  {/* ✏️ 13/11/2026 (« A a ») : il peut RENVOYER la proforma du numéro BMI (une question) — un bouton qui envoie passe par BoutonEnvoi. */}
                  <BoutonEnvoi onClick={enregistrerModifProforma} data-enregistrer-proforma-modifiee className="px-6 py-2.5 rounded-lg bg-amber-600 text-white font-bold text-sm hover:bg-amber-700 shadow-sm">💾 Enregistrer la proforma modifiée</BoutonEnvoi>
                  <button onClick={() => { setProformaEnModif(null); setMsg("Modification abandonnée : la proforma n'a pas changé."); }} className="text-xs font-bold text-slate-600 underline">Annuler la modification</button>
                </>
              ) : enAchatChantier ? (
              <button onClick={encaisserVente} className="px-6 py-2.5 rounded-lg bg-orange-600 text-white font-bold text-sm hover:bg-orange-700 shadow-sm" data-bouton-achat-chantier>🏗 Enregistrer l'achat pour le chantier</button>
              ) : (
              <button onClick={encaisserVente} className="px-6 py-2.5 rounded-lg bg-green-700 text-white font-bold text-sm hover:bg-green-800 shadow-sm">💳 Encaisser la vente</button>
              )}
              {!enAchatChantier && <>
              <BoutonEnvoi onClick={() => proformaWhatsApp()} title="Envoyer une offre de prix au client (non comptabilisée)" className="px-4 py-2.5 rounded-lg bg-white border-2 border-sky-400 text-sky-700 font-bold text-sm hover:bg-sky-50">🧾 Proforma WhatsApp</BoutonEnvoi>
              <button onClick={proformaPDF} title="Imprimer une offre de prix (non comptabilisée)" className="px-3 py-2.5 rounded-lg bg-white border-2 border-slate-300 text-slate-700 font-bold text-sm hover:bg-slate-50">🖨️</button>
              </>}
              <span className="text-base font-bold tabular-nums">Total{fraisInstallDevis > 0 || fraisTransportDevis > 0 ? " articles" : ""} : {fmt(enAchatChantier ? totalPanierAchat : total)}{remise > 0 && <span className="text-red-600 text-sm font-semibold"> (remise −{fmt(remise)})</span>}</span>
              {msg && <span className="text-sm text-red-600 font-semibold">{msg}</span>}
            </div>
          </>
        )}
      </Panel>

      {/* ══════ VENTES & PROFORMAS : regroupés, ventes par défaut, recherche ══════ */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50 flex items-center justify-between flex-wrap gap-2">
          <div className="flex gap-2">
            <button onClick={() => setVueListe("ventes")} className={btnVue(vueListe === "ventes")}>💰 Ventes ({liste.length})</button>
            {voitProformas && <button onClick={() => setVueListe("proformas")} className={btnVue(vueListe === "proformas")}>🧾 Proformas ({proformasListe.length})</button>}
            {voitAchatsChantier && <button onClick={() => setVueListe("achats")} className={btnVue(vueListe === "achats")} data-onglet-achats-chantier>🏗 Achats chantier ({nbAchatsBoutique})</button>}
          </div>
          {vueListe === "ventes"
            ? <span className="text-sm font-semibold text-slate-500">{boutique} — Aujourd'hui : {fmt(totalJour)}{avoirsDuJour > 0 && <span data-jour-avoirs className="text-teal-700"> (🔄 échange : {fmt(avoirsDuJour)} d'avoir non compté{renduDuJour > 0 && <span data-jour-rendu> · {fmt(renduDuJour)} rendus au client, sortis du tiroir</span>})</span>}</span>
            : vueListe === "achats"
              ? <span className="text-xs font-semibold text-slate-500">Matériel remis aux chantiers — puisé dans le dépôt du client : chaque achat est une vente (chiffre d'affaires de la boutique), hors tiroir</span>
              : <span className="text-xs font-semibold text-slate-500">Offres de prix — non comptabilisées dans le chiffre d'affaires</span>}
        </div>
        <div className="px-4 py-2 border-b border-slate-100 bg-white flex flex-wrap items-center gap-2">
          <input value={rechercheListe} onChange={(e) => setRechercheListe(e.target.value)} placeholder="🔍 Rechercher…" className={champRecherche} />
          {/* ⚠ Demande Timo : le filtre de période s'applique aux DEUX vues
              (Ventes et Proformas — une proforma a aussi une date), contrairement
              au filtre de paiement (Crédit/Espèces...) qui n'a pas de sens pour
              une proforma, simple offre de prix jamais réellement encaissée. */}
          {periode.selecteur}
          {/* 💰 LA RECETTE, à côté des dates (Timo, 19/09/2026).
              ⚠ Elle est la somme de ce qui est AFFICHÉ — elle suit donc aussi
              le moyen de paiement et la recherche, pas seulement la période.
              Un total qu'on ne peut pas retrouver en additionnant les lignes
              sous ses yeux ne serait pas vérifiable, donc pas croyable.
              ⚠ Et s'il y a eu une reprise, on donne les DEUX chiffres : le
              brut correspond à la colonne TOTAL, le net à ce qui est resté
              dans la caisse. */}
          {vueListe === "achats" ? null : vueListe === "ventes" ? (() => {
            // 🏗 Un dépôt chantier n'est pas une vente (12/10/2026, « C b ») : il
            // est sur la liste, mais à part de la recette, et dit à côté.
            const r = recetteDesVentes(listeFiltree.filter((v) => !estDepotChantier(v)));
            const depots = recetteDesVentes(listeFiltree.filter(estDepotChantier));
            return (
              <span className="text-sm font-bold text-sky-800 self-center ml-auto">
                💰 Recette : {fmt(r.brut)} <span className="font-semibold text-slate-500">· {r.nb} vente{r.nb > 1 ? "s" : ""}</span>
                {r.avoirs > 0 && (
                  <span data-recette-avoirs className="font-semibold text-teal-700"> — 🔄 échanges : {fmt(r.avoirs)} d'avoir non compté</span>
                )}
                {(r.repris > 0 || r.rendus > 0) && (
                  <span className="font-semibold text-amber-700"> — dont {r.repris > 0 ? `${fmt(r.repris)} repris` : ""}{r.repris > 0 && r.rendus > 0 ? ", " : ""}{r.rendus > 0 ? `${fmt(r.rendus)} rendu sur échange` : ""}, net {fmt(r.net)}</span>
                )}
                {depots.nb > 0 && (
                  <span data-recette-depots className="font-semibold text-violet-700"> · 🏗 Dépôts chantier : {fmt(depots.brut)} ({depots.nb}) — pas des ventes</span>
                )}
              </span>
            );
          })() : (() => {
            const t = totalDesProformas(proformasFiltres);
            return (
              <span className="text-sm font-bold text-slate-600 self-center ml-auto">
                Total des proformas : {fmt(t.total)} <span className="font-semibold text-slate-500">· {t.nb}</span>
              </span>
            );
          })()}
        </div>
        {vueListe === "ventes" && (
          <div className="px-4 py-2 border-b border-slate-100 bg-white flex gap-1.5 flex-wrap">
            <button onClick={() => setFiltrePaiement("")}
              className={`px-2.5 py-1 rounded-full text-xs font-bold border ${!filtrePaiement ? "bg-sky-800 text-white border-sky-800" : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"}`}>Tout paiement</button>
            {PAIEMENTS.map((p) => (
              <button key={p} onClick={() => setFiltrePaiement(p)}
                className={`px-2.5 py-1 rounded-full text-xs font-bold border ${filtrePaiement === p ? "bg-sky-800 text-white border-sky-800" : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"}`}>
                {/* ⚠ Demande Timo : libellé raccourci sur l'onglet (juste "Flooz" /
                    "Mixx/T-Money"), la VALEUR comparée reste la chaîne complète
                    stockée sur la vente ("Mobile Money (Flooz)"...). */}
                {p.replace(/^Mobile Money \((.+)\)$/, "$1")}
              </button>
            ))}
          </div>
        )}
        <div className="max-h-[480px] overflow-y-auto">
        {vueListe === "achats" && voitAchatsChantier ? (
          <TableAchatsChantier chantiers={chantiersEspace} boutique={boutique} ventes={db.ventes} dettes={db.dettes}
            onImprimer={imprimerUnAchat} onAnnuler={annulerUnAchat} peutAnnuler={profile.role === "admin"} />
        ) : vueListe === "proformas" && voitProformas ? (
          <table className="w-full text-sm min-w-[700px]">
            {/* 🧾 La règle des lignes (15/10/2026) : le client figé, les articles
                sur deux lignes puis la suite au clic, ce qu'elle est devenue en
                pastille, les gestes en boutons ronds. */}
            <thead className="sticky top-0 z-10"><tr className="text-xs text-slate-500 uppercase bg-slate-100">{["Client", "Date", "N°", "Articles", "Total", "Émis par", "Suite", ""].map((h, i) => <th key={h || i} className={`text-left px-3 py-2${i === 0 ? ` ${enTeteFige("bg-slate-100")}` : ""}`}>{h}</th>)}</tr></thead>
            <tbody>
              {proformasFiltres.length === 0 && <tr><td colSpan={8} className="px-4 py-6 text-center text-slate-400">{qListe ? "Aucune proforma ne correspond à la recherche." : "Aucune proforma émise pour l'instant."}</td></tr>}
              {proformasFiltres.map((pf, i) => {
                const ouverte = proformaDepliee === pf.id;
                const vs = ventesDeProforma(db, pf);
                return (
                <tr key={pf.id} data-ligne={pf.id} data-ligne-proforma={ouverte ? "deplie" : "replie"} onClick={() => setProformaDepliee(ouverte ? null : pf.id)} className={`border-t border-slate-100 cursor-pointer align-top ${classeLigneDepliable(ouverte, i)}`}>
                  <td className={`px-3 py-2 min-w-[150px] ${celluleFigee(fondLigneDepliable(ouverte, i), ouverte)}`}>
                    <div className="font-bold text-slate-800">{pf.client || <span className="text-slate-400 font-normal">—</span>}</div>
                    {pf.tel && <div className="text-xs text-slate-500">{pf.tel}</div>}
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">{dFR(pf.date)}</td>
                  <td className="px-3 py-2 font-mono text-xs whitespace-nowrap">{pf.numero}</td>
                  <td className="px-3 py-2"><ListeArticles lignes={(pf.lignes || []).map((l) => ({ qte: l.qte, article: l.article || l.nom }))} deplie={ouverte} /></td>
                  <td className="px-3 py-2 text-right font-semibold tabular-nums whitespace-nowrap">{fmt(pf.total)}</td>
                  <td className="px-3 py-2 text-slate-500">{pf.par}{pf.modifie_le && <div className="text-xs text-amber-700 font-semibold" data-proforma-modifiee>✏️ Modifiée le {dFR(String(pf.modifie_le).slice(0, 10))} par {pf.modifie_par}{Number(pf.nb_modifications || 0) > 1 ? ` (${pf.nb_modifications} fois)` : ""}</div>}{phraseRappelProforma(pf) && <div className="text-xs text-slate-500" data-proforma-rappel>{phraseRappelProforma(pf)}</div>}</td>
                  {/* Ce que la proforma est DEVENUE (Timo, 11/09/2026) : combien
                      de tes offres aboutissent, et le reçu qui en est né. */}
                  <td className="px-3 py-2">{vs.length
                      ? <span className="inline-block px-2 py-0.5 rounded-full text-xs font-bold border bg-green-100 text-green-700 border-green-200">✅ Encaissée le {dFR(vs[0].date)} — {numeroRecu(vs[0])}{vs.length > 1 ? ` (+${vs.length - 1})` : ""}</span>
                      : <span className="inline-block px-2 py-0.5 rounded-full text-xs font-bold border bg-amber-100 text-amber-700 border-amber-200 whitespace-nowrap">⏳ En attente</span>}</td>
                  <CelluleActions>
                    <BoutonRond icone="🖨" onClick={() => imprimerProforma({ ...proformaPourDocument(pf), lignes: lignesAvecFiche(proformaPourDocument(pf).lignes, db.produits, pf.boutique), date: dFR(pf.date), ...champsIdentite(pf) }, LOGO, db.boutiques.find((b) => b.nom === pf.boutique)?.formation, infoBq(pf.boutique))} titre="🖨️ Réimprimer" />
                    {/* ⚠ Timo (11/09/2026) : « reprise » disait déjà, sur une VENTE,
                        que le client rend un article — deux sens opposés dans le même
                        écran. Ici c'est « Vendre » : le panier se remplit, l'encaissement
                        reste à faire. */}
                    <BoutonRond data-vendre-proforma icone="🛒" teinte="vert" onClick={() => reprendreLaProforma(pf)} titre="🛒 Vendre — mettre les articles de cette proforma dans le panier, l'encaissement reste à faire" />
                    {/* ✏️ 30/09/2026 : l'auteur et l'administrateur, jamais sur une proforma encaissée ; au-delà de 3 % l'administrateur seul (revérifié dans le geste). */}
                    {!vs.length && (profile.role === "admin" || (auteurDeLaProforma(pf, profile) && !proformaAuDelaDuPlafond(pf, plafond))) && (
                      <BoutonRond data-modifier-proforma icone="✏️" teinte="ambre" onClick={() => modifierLaProforma(pf)} titre="✏️ Modifier — elle garde son numéro, la modification est notée" />
                    )}
                  </CelluleActions>
                </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-sm min-w-[1000px]">
          {/* Capture Timo (12/09/2026) : « cet affichage ne semble pas trop
              professionnel ». Le numéro de reçu se cassait sur trois lignes, les
              articles s'enroulaient en paragraphe, les montants étaient à gauche
              et les boutons éparpillés. Même colonnes, mêmes gestes, mêmes
              droits : seule la présentation change (règle pure : aucune). */}
          <thead className="sticky top-0 z-10"><tr className="text-xs text-slate-500 uppercase bg-slate-100">
            {/* 09/10/2026 (Timo, « a et b oui, lance ») : le CLIENT en première colonne, FIGÉ pendant le
                défilement (la règle de 📋 Dettes), son numéro dessous ; « Reste à payer » après Paiement. */}
            {[["Client", "text-left"], ["Date", "text-left"], ["N° reçu", "text-left"], ["Articles", "text-left"], ["Qté", "text-right"], ["Total", "text-right"], ["Paiement", "text-left"], ["Reste à payer", "text-right"], ["Commercial", "text-left w-full"], ["À faire", "text-right"]].map(([h, al], k) => <th key={h} className={`${al} px-3 py-2 whitespace-nowrap${k === 0 ? ` ${enTeteFige("bg-slate-100")}` : ""}`}>{h}</th>)}
          </tr></thead>
          <tbody>
            {listeFiltree.length === 0 && <tr><td colSpan={10} className="px-4 py-6 text-center text-slate-400">{qListe ? "Aucune vente ne correspond à la recherche." : "Aucune vente pour l'instant."}</td></tr>}
            {lignesTableau}
          </tbody>
        </table>
        )}
        </div>
      </div>

      {reprise && (() => { const ap = apercuReprise(); return (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-5 space-y-3 max-h-[90vh] overflow-y-auto">
            <div className="font-bold text-slate-900">↩ Reprise d'articles par BMI</div>
            <div className="text-xs text-slate-500">
              Reçu {numeroRecu(reprise.vente)} — {reprise.vente.client || "client de passage"} — {reprise.vente.boutique}.
              Les articles <b>reviennent au stock</b> ; le reçu et le total encaissé ne changent pas ; le chiffre d'affaires et la commission sont réduits.
              Mettez la quantité reprise en face de chaque article que le client rend (0 = gardé).
            </div>
            <div data-reprise-lignes className="rounded-lg border border-slate-200 divide-y divide-slate-100">
              {lignesReprenables(reprise.vente).map((l) => (
                <div key={l.produit_id} className="flex items-center gap-3 px-3 py-2">
                  <div className="flex-1 text-sm">
                    <div className="font-semibold text-slate-800">{l.article}</div>
                    <div className="text-xs text-slate-500">reste {l.restant} sur {l.qte}</div>
                  </div>
                  <input type="number" min="0" max={l.restant} aria-label={`Quantité reprise : ${l.article}`}
                    className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-sm text-right"
                    value={reprise.qtes?.[l.produit_id] ?? "0"}
                    onChange={(e) => setReprise({ ...reprise, qtes: { ...reprise.qtes, [l.produit_id]: e.target.value } })} />
                </div>
              ))}
            </div>
            <Field label="Motif (obligatoire)">
              <input className={inputCls} placeholder="Ex : le client a changé d'avis sur place" value={reprise.motif} onChange={(e) => setReprise({ ...reprise, motif: e.target.value })} />
            </Field>
            {ap && ap.rembourse > 0 && (
              <Field label="L'argent est rendu en">
                <select className={inputCls} value={reprise.moyen} onChange={(e) => setReprise({ ...reprise, moyen: e.target.value })}>
                  {MOYENS_REMBOURSEMENT.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </Field>
            )}
            {ap && (
              <div className="rounded-lg border border-orange-200 bg-orange-50 p-3 text-sm text-slate-800">
                <div>Valeur reprise (prix payé, remises comprises) : <b className="tabular-nums">{fmt(ap.montant)}</b></div>
                {ap.dette
                  ? <div>Dette du client : {fmt(ap.dette.montant)} → <b className="tabular-nums">{fmt(ap.nouveau)}</b>{ap.rembourse > 0 ? <span> · <b className="text-red-700">{fmt(ap.rembourse)}</b> versés en trop à rendre</span> : null}</div>
                  : <div>À rendre au client : <b className="tabular-nums text-red-700">{fmt(ap.rembourse)}</b> — sortie de caisse du jour</div>}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button onClick={() => setReprise(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-600 hover:bg-slate-50">Annuler</button>
              <button onClick={confirmerReprise} className={btnDark}>Enregistrer la reprise</button>
            </div>
          </div>
        </div>
      ); })()}

      {echange && (() => {
        const prods = db.produits.filter((p) => p.boutique === echange.vente.boutique);
        const c = chiffresEchange(echange.vente, choixEchange(echange), prods);
        const majNouveau = (i, champ) => setEchange({ ...echange, nouveaux: echange.nouveaux.map((l, j) => (j === i ? { ...l, ...champ } : l)) });
        return (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3">
          <div data-fenetre-echange className="bg-white rounded-xl shadow-xl w-full max-w-md p-5 space-y-3 max-h-[90vh] overflow-y-auto">
            <div className="font-bold text-slate-900">🔄 Échanger un article contre un autre</div>
            <div className="text-xs text-slate-500">
              Reçu {numeroRecu(echange.vente)} — {echange.vente.client || "client de passage"} — {echange.vente.boutique}.
              Le client rend un article et en emporte un autre : <b>il paie la différence, ou BMI la lui rend</b>. Un nouveau reçu est établi ; l'ancien ne change pas.
            </div>
            <div className="text-xs font-semibold text-slate-700">↩ Ce que le client rend (0 = gardé)</div>
            <div data-echange-rendus className="rounded-lg border border-slate-200 divide-y divide-slate-100">
              {lignesReprenables(echange.vente).map((l) => (
                <div key={l.produit_id} className="flex items-center gap-3 px-3 py-2">
                  <div className="flex-1 text-sm">
                    <div className="font-semibold text-slate-800">{l.article}</div>
                    <div className="text-xs text-slate-500">reste {l.restant} sur {l.qte}</div>
                  </div>
                  <input type="number" min="0" max={l.restant} aria-label={`Quantité rendue : ${l.article}`}
                    className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-sm text-right"
                    value={echange.qtes?.[l.produit_id] ?? "0"}
                    onChange={(e) => setEchange({ ...echange, qtes: { ...echange.qtes, [l.produit_id]: e.target.value } })} />
                </div>
              ))}
            </div>
            <Field label="L'article rendu va">
              <select data-echange-destination className={inputCls} value={echange.destination} onChange={(e) => setEchange({ ...echange, destination: e.target.value })}>
                <option value="">— Choisir —</option>
                <option value={DESTINATION_STOCK}>Au stock — en bon état, il sera revendu</option>
                <option value={DESTINATION_SAV}>Au SAV — défectueux, jamais revendu (renvoi au fournisseur ou rebut)</option>
              </select>
            </Field>
            <div className="text-xs font-semibold text-slate-700">🛒 Ce que le client emporte (prix du jour)</div>
            {echange.nouveaux.map((l, i) => (
              <div key={i} data-echange-nouveau className="grid grid-cols-3 gap-2 items-start">
                <div className="col-span-2">
                  <ChampSuggestions className={inputCls} placeholder="Article du stock : tapez son nom…"
                    valeur={l.saisie}
                    suggestions={propositionsStock(db, prods)}
                    onChange={(v) => majNouveau(i, { saisie: v, produit_id: produitSaisi(prods, v)?.id || "" })}
                    onChoisir={(x) => majNouveau(i, { saisie: x.valeur, produit_id: x.produit_id })} />
                </div>
                <input type="number" min="1" aria-label="Quantité emportée" className={inputCls} value={l.qte} onChange={(e) => majNouveau(i, { qte: e.target.value })} />
              </div>
            ))}
            <button type="button" onClick={() => setEchange({ ...echange, nouveaux: [...echange.nouveaux, { saisie: "", produit_id: "", qte: "1" }] })} className="text-xs font-semibold text-sky-700 hover:underline">➕ Un autre article</button>
            <Field label="Motif (obligatoire)">
              <input className={inputCls} placeholder="Ex : le client préfère le modèle au-dessus / l'article ne marche pas" value={echange.motif} onChange={(e) => setEchange({ ...echange, motif: e.target.value })} />
            </Field>
            {c.difference !== 0 && (
              <Field label={c.difference > 0 ? "Le client paie la différence en (jamais à crédit)" : "La différence est rendue en"}>
                <select className={inputCls} value={echange.moyen} onChange={(e) => setEchange({ ...echange, moyen: e.target.value })}>
                  {MOYENS_ENCAISSEMENT.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </Field>
            )}
            {(c.valeurRendue > 0 || c.valeurNouvelle > 0) && (
              <div data-echange-apercu className="rounded-lg border border-teal-200 bg-teal-50 p-3 text-sm text-slate-800 space-y-0.5">
                <div>Valeur rendue (prix payé, remises comprises) : <b className="tabular-nums">{fmt(c.valeurRendue)}</b></div>
                <div>Nouvel article (prix du jour) : <b className="tabular-nums">{fmt(c.valeurNouvelle)}</b></div>
                {c.aPayer > 0 ? <div data-echange-a-payer>Le client paie : <b className="tabular-nums text-green-800">{fmt(c.aPayer)}</b></div>
                  : c.aRendre > 0 ? <div data-echange-a-rendre>BMI rend au client : <b className="tabular-nums text-red-700">{fmt(c.aRendre)}</b> — sortie de la caisse de {caisseDeVente(echange.vente)}</div>
                  : <div>Même valeur : aucun argent ne bouge.</div>}
              </div>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button onClick={() => setEchange(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-600 hover:bg-slate-50">Annuler</button>
              <button onClick={confirmerEchange} className={btnDark}>Enregistrer l'échange</button>
            </div>
          </div>
        </div>
      ); })()}

      {retour && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-3">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-5 space-y-3 max-h-[90vh] overflow-y-auto">
            <div className="font-bold text-slate-900">🔁 Retour / échange sous garantie</div>
            <div className="text-xs text-slate-500">
              Reçu {numeroRecu(retour.vente)} — {retour.vente.client || "client de passage"} — {retour.vente.boutique}.
              La sortie de remplacement n'est <b>ni une vente, ni du chiffre d'affaires, ni une commission</b> :
              c'est un échange, tracé comme tel.
            </div>
            <Field label="Article concerné">
              <select className={inputCls} value={retour.produit_id} onChange={(e) => setRetour({ ...retour, produit_id: e.target.value })}>
                {lignesVente(retour.vente).filter((l) => !l.hors_boutique && l.produit_id).map((l) => (
                  <option key={l.produit_id} value={l.produit_id}>{l.article} (acheté ×{l.qte})</option>
                ))}
              </select>
            </Field>
            <Field label="Quantité à échanger">
              <input type="number" min="1" className={inputCls} value={retour.qte} onChange={(e) => setRetour({ ...retour, qte: e.target.value })} />
            </Field>
            <Field label="Panne constatée (motif)">
              <input className={inputCls} placeholder="Ex : ne charge plus au bout de 2 mois" value={retour.motif} onChange={(e) => setRetour({ ...retour, motif: e.target.value })} />
            </Field>
            <Field label="Facturation">
              <select className={inputCls} value={retour.facture ? "facture" : "gratuit"} onChange={(e) => setRetour({ ...retour, facture: e.target.value === "facture" })}>
                <option value="gratuit">Gratuit — pris sous garantie</option>
                <option value="facture">Frais facturés (déplacement, main-d'œuvre, décote…)</option>
              </select>
            </Field>
            {retour.facture && (
              <>
                <Field label="Montant facturé (F CFA) — les frais SEULEMENT, jamais le prix de l'article">
                  <input type="number" min="0" className={inputCls} value={retour.montant} onChange={(e) => setRetour({ ...retour, montant: e.target.value })} />
                </Field>
                <Field label="Détail des frais">
                  <input className={inputCls} placeholder="Ex : déplacement technicien + main-d'œuvre" value={retour.detail} onChange={(e) => setRetour({ ...retour, detail: e.target.value })} />
                </Field>
              </>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button onClick={() => setRetour(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-600 hover:bg-slate-50">Annuler</button>
              <button onClick={confirmerRetour} className={btnDark}>Enregistrer le retour</button>
            </div>
          </div>
        </div>
      )}
      </>)}
    </div>
  );
}
