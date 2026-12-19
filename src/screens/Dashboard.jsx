// ============================================================
// screens/Dashboard.jsx — Tableau de bord (Admin/Comptable).
//
// Extrait de App.jsx (refactorisation) — copié tel quel.
// ============================================================
import { useState, useCallback } from "react";
import { maintenant } from "../lib/horloge";
import { fmt, today, dFR, inP, col, totalVente, caVenteDuJour, lignesAuChiffre, coutDesVentes, avertissementSansPrix, qteVente, resumeArticles, lignesJournal, numeroRecu, estDepotChantier } from "../lib/core";
// Timo (12/09/2026) : « seules les dépenses validées comptent » — depensesComptees.
import { depensesComptees, CATEGORIE_VERSEMENT, horsAchatsDeStock, CATEGORIE_RENDU_ECHANGE } from "../lib/constants";
// Timo (12/09/2026) : trois pastilles DG, BANQUE, COMPTABLE, chacune sa caisse lue
// (lib/caissesCentrales.js).
import { mouvementsBanque, mouvementsComptable, releve, CAISSE_DG, CAISSE_BANQUE, CAISSE_COMPTABLE, libellePastille } from "../lib/caissesCentrales";
import { CompteExploitant } from "../components/CompteExploitant";
import { ventesAuChiffre, etatsDesDepots, LIBELLE_DEPOT } from "../lib/depotChantier";
import { DepotsChantier } from "../components/DepotsChantier";
import { mouvementsMobile, MOYENS_MOBILES } from "../lib/caissesMobiles";
import { mobileParCaisse } from "../lib/constants";
import { CarteCaisse } from "../components/CarteCaisse";
import { btnDark, Badge, Stat } from "../components/ui";
import { exportCSV } from "../lib/export";
import {
  stockVendu, stockAjuste, stockActuel, trierPourRapportStocks, commissionVente, estChefEquipe, TAUX_EQUIPE_DEFAUT,
  dettesClassiques, estReservation, periodes, reservations,
  filtreEspaceAffichage, afficheChiffresFormation, boutiqueDuChantier, voitLesDeuxEspaces, boutiquesFormation, estAdminPrincipal,
  boutiqueTerrain, NOM_CAISSE_COMPTABLE, memoriserBoutique, boutiqueMemorisee, libelleCaisse } from "../lib/calculs";

// ============ TABLEAU DE BORD ============
export function Dashboard({ db, profile, save, onVoirDevis = null }) {
  // ⚠ TERRAIN (encaissements de terrain) ET les boutiques de FORMATION
  // (demande Timo — un nouveau commercial doit pouvoir s'entraîner sans
  // jamais fausser les vrais chiffres) sont exclues du tableau de bord.
  // ⚠ Cloisonnement : cet écran excluait la formation « en dur », sans
  // regarder QUI le consulte — un compte de formation y voyait donc le
  // vrai chiffre d'affaires de l'entreprise. `dansMonEspace` renvoie les
  // chiffres de FORMATION à un compte de formation, et les vrais à tous
  // les autres (dont l'admin principal, pour qui c'est bien la vue
  // attendue). Le bandeau ci-dessous le rappelle à l'écran.
  // ⚠ Le sélecteur est désormais GLOBAL (voir setRegardeFormation dans
  // lib/calculs.js) : il vit en haut de l'application et commande TOUS les
  // écrans. Cet écran se contente de le consulter.
  const enFormation = afficheChiffresFormation(db, profile);
  const dansMonEspace = filtreEspaceAffichage(db, profile);
  const NOMS = db.boutiques.filter((b) => !b.terrain && !!b.formation === enFormation).map((b) => b.nom);
  // ---- UNE BOUTIQUE AU CHOIX (demande Timo, 09/09/2026 : « peut-on voir les
  // activités d'une seule boutique ? — lance, avec TERRAIN et Chez le
  // comptable »). « Toutes » = l'écran tel qu'il était. Une boutique choisie
  // filtre TOUT : cartes, période, graphique, top 5, paiements, synthèse,
  // exports, cartes du bas. Mémorisée par écran, jamais hors de l'espace
  // regardé (TERRAIN suit l'espace ; « Chez le comptable » est réelle,
  // sans jumelle : absente en formation).
  const terrainVu = boutiqueTerrain(db, enFormation);
  // Timo (12/09/2026) : « séparer chacun… avoir les onglets DG, BANQUE et
  // COMPTABLE » — trois pastilles, réelles seulement ; DG et BANQUE pour
  // l'administrateur PRINCIPAL seul.
  const principal = estAdminPrincipal(db, profile);
  const nomsCaisses = [...NOMS, ...(terrainVu ? [terrainVu.nom] : [])];
  // ---- 📱 FLOOZ ET MIXX/T-MONEY (Timo, 21/09/2026) ----
  // « Comment savoir que sur T-Money il reste 120 mil et non 160 mil… et que
  // l'administrateur aussi, sans sortir sa calculatrice, ait tout sous ses
  // yeux. » Deux caisses LUES de plus, sur le modèle exact de 🏦 BANQUE.
  // ⚠ Elles existent dans les DEUX espaces (au contraire de DG / BANQUE /
  // COMPTABLE, réelles seulement) : une boutique de formation encaisse par
  // Mixx comme une autre, et `nomsCaisses` cloisonne déjà.
  // ⚠ Une pastille ne s'affiche que si le compte SERT — un mouvement, ou un
  // numéro réglé sur une fiche de boutique. Un bouton qui ne commande rien
  // ne s'affiche pas.
  const bilansMobiles = MOYENS_MOBILES.map((m) => ({ ...m, bilan: mouvementsMobile(db, m.moyen, nomsCaisses),
    regle: (db.boutiques || []).some((b) => nomsCaisses.includes(b.nom) && String(b[m.champ] || "").trim()) }));
  const mobilesVus = bilansMobiles.filter((m) => m.bilan.mouvements.length > 0 || m.regle);
  const PASTILLES = [...NOMS, ...(terrainVu ? [terrainVu.nom] : []), ...mobilesVus.map((m) => m.caisse), ...(enFormation ? [] : [...(principal ? [CAISSE_DG, CAISSE_BANQUE] : []), NOM_CAISSE_COMPTABLE])];
  const TOUTES = "__toutes__";
  const [bqChoisie, setBqChoisie] = useState(() => { const m = boutiqueMemorisee(profile, "dashboard"); return m && m !== TOUTES && PASTILLES.includes(m) ? m : ""; });
  const choisirBq = (nom) => { setBqChoisie(nom); memoriserBoutique(profile, "dashboard", nom || TOUTES); };
  const dansLaBoutique = (x) => !bqChoisie || x.boutique === bqChoisie;
  // Les colonnes, barres et cartes par boutique : toutes, ou la seule choisie.
  const NOMS_VUES = bqChoisie ? [bqChoisie] : NOMS;
  // Un dépôt ne vend rien, la caisse du comptable non plus, TERRAIN n'a pas
  // de stock (Timo, 09/09/2026 : « cacher les cartes à zéro chez le
  // comptable et pour le magasin »). Le graphique et la synthèse ne
  // montrent que les boutiques qui vendent ; une pastille choisie ne
  // montre que ce qui a du sens pour elle.
  const estDepot = (nom) => !!db.boutiques.find((b) => b.nom === nom && b.depot);
  const NOMS_GRAPHE = NOMS_VUES.filter((nom) => !estDepot(nom));
  const depotChoisi = !!bqChoisie && estDepot(bqChoisie);
  const comptableChoisi = bqChoisie === NOM_CAISSE_COMPTABLE;
  const dgChoisi = bqChoisie === CAISSE_DG;
  const banqueChoisi = bqChoisie === CAISSE_BANQUE;
  // Un compte mobile n'est pas une boutique non plus : rien d'autre que son relevé.
  const mobileChoisi = bqChoisie ? mobileParCaisse(bqChoisie) : null;
  const bilanMobileChoisi = mobileChoisi ? bilansMobiles.find((m) => m.caisse === mobileChoisi.caisse) : null;
  // Chez le DG, BANQUE et les comptes mobiles ne sont pas des boutiques :
  // rien d'autre que leur caisse.
  const caisseSeule = dgChoisi || banqueChoisi || !!mobileChoisi;
  // Capture Timo (12/09/2026) : sous le relevé du comptable, « Total des
  // dépenses 0 F », un second « Période » et « Dépenses — cette semaine 0 F »
  // répétaient le relevé. Les trois caisses n'ont que leur relevé ; le
  // comptable garde ses exports (sorties, journal).
  const caisseChoisie = caisseSeule || comptableChoisi;
  const terrainChoisi = !!bqChoisie && bqChoisie === terrainVu?.nom;
  // 🏗 La caisse DÉPÔT CHANTIER ne vend pas (Timo, 12/10/2026, « C b ») : un
  // dépôt n'est pas une vente ; ce sont les achats « 🏗 Chantier » qui le
  // sont, dans la boutique d'où sort le matériel. Elle montre ses dépôts.
  const sansVentes = depotChoisi || comptableChoisi || caisseSeule || terrainChoisi;
  const sansStock = comptableChoisi || terrainChoisi || caisseSeule;
  // ⚠ Suite complémentaire de la même exclusion (Timo — audit "CA réel") :
  // NOMS_VUES protège déjà les tableaux PAR boutique ci-dessous, mais plusieurs
  // TOTAUX GLOBAUX de cette page (CA total, frais, nb clients, commissions,
  // export du journal comptable) parcouraient db.ventes BRUT, sans jamais
  // passer par NOMS_VUES — trou réel trouvé, une vente de formation aurait
  // gonflé ces chiffres. Variable UNIQUE réutilisée pour tous ces totaux.
  const ventesReellesDb = (db.ventes || []).filter(dansMonEspace).filter(dansLaBoutique);
  // 🏗 CE QUI COMPTE COMME VENTE (Timo, 12/10/2026, « C b ») : les ventes
  // ordinaires, les achats « 🏗 Chantier » et le reste de chaque dépôt
  // réceptionné — jamais le dépôt lui-même (lib/depotChantier.js). Les
  // commissions et les frais encaissés restent lus sur les vraies ventes.
  const chantiersEspace = (db.clients_installes || []).filter((c) => dansMonEspace({ boutique: boutiqueDuChantier(db, c) }));
  const chiffreTous = ventesAuChiffre((db.ventes || []).filter(dansMonEspace), chantiersEspace);
  const chiffreDb = chiffreTous.filter(dansLaBoutique);
  const depotsEnCours = etatsDesDepots((db.ventes || []).filter(dansMonEspace), chantiersEspace, (db.dettes || []).filter(dansMonEspace));
  // ⚠ Timo (10/09/2026) : « pourquoi il pense que le versement est une
  // dépense ? » — le versement de fonds n'est une sortie QUE pour la caisse.
  // Ici (cartes, graphique, synthèse par période, exports), il n'existe pas.
  const depensesReellesDb = depensesComptees(db.depenses).filter(dansMonEspace).filter(dansLaBoutique);
  const versementsReelsDb = (db.depenses || []).filter((x) => x.categorie === CATEGORIE_VERSEMENT).filter(dansMonEspace).filter(dansLaBoutique);
  const dettesReellesDb = (db.dettes || []).filter(dansMonEspace).filter(dansLaBoutique);
  const produitsReelsDb = (db.produits || []).filter(dansMonEspace).filter(dansLaBoutique);
  const chantiersReelsDb = (db.clients_installes || []).filter((c) => dansMonEspace({ boutique: boutiqueDuChantier(db, c) }) && dansLaBoutique({ boutique: boutiqueDuChantier(db, c) }));
  // ⚠ Même exclusion pour les DETTES/réservations (pas seulement les
  // ventes) : filtrée ICI, dans les totaux globaux du Tableau de bord
  // uniquement — les fonctions partagées dettesClassiques()/reservations()
  // restent volontairement INCHANGÉES, elles sont aussi utilisées par
  // l'écran Dettes lui-même, où une boutique de formation doit continuer
  // à voir SES PROPRES dettes normalement quand on la sélectionne.
  const dettesReellesDashboard = dettesClassiques(db).filter(dansMonEspace).filter(dansLaBoutique);
  const reservationsReellesDashboard = reservations(db).filter(dansMonEspace).filter(dansLaBoutique);
  // Timo (11/09/2026) : « Période doit rester sur Aujourd'hui par défaut ».
  // periodes()[0] = Aujourd'hui (c'était « Ce mois », l'index 2).
  const [periodeIndex, setPeriodeIndex] = useState(0);
  const [customDebut, setCustomDebut] = useState("");
  const [customFin, setCustomFin] = useState("");

  const getPeriod = useCallback(() => {
    if (periodeIndex === "custom") {
      return ["Personnalisée", customDebut || today(), customFin || today()];
    }
    return periodes()[periodeIndex] || periodes()[0];
  }, [periodeIndex, customDebut, customFin]);

  // 💰 Timo (07/10/2026, « c avec l'avertissement ») : le résultat retire aussi
  // le PRIX D'ACHAT des articles vendus (`coutDesVentes`, lib/core.js), et les
  // dépenses « Achat marchandises » et « Commande en Chine » en sortent (sinon la marchandise serait
  // comptée deux fois). UNE fabrique pour la carte ET la synthèse par période.
  const ligneDePeriode = (label, a, b) => {
    const v = {}, d = {}, c = {}, dr = {}, re = {};
    let sansPrix = [], caSansPrix = 0;
    NOMS_VUES.forEach((bq) => {
      // Les achats « 🏗 Chantier » y sont : leur prix de vente ET leur prix
      // d'achat comptent pour la boutique qui a remis le matériel.
      const ventesBq = chiffreTous.filter((x) => x.boutique === bq && inP(x.date, a, b));
      const depBq = depensesComptees(db.depenses).filter((x) => x.boutique === bq && inP(x.date, a, b));
      v[bq] = ventesBq.reduce((s, x) => s + caVenteDuJour(x), 0);
      d[bq] = depBq.reduce((s, x) => s + Number(x.montant), 0);
      dr[bq] = horsAchatsDeStock(depBq).reduce((s, x) => s + Number(x.montant), 0);
      // 🔄 Timo (01/11/2026, « Lance 7 » — option « b » du 14/10) : l'argent RENDU
      // au client sur un échange sort du RÉSULTAT (seulement) — il reste hors des
      // charges et hors de la carte « Dépenses ». En attente du DG : ne compte pas ;
      // rejeté : son montant est déjà 0.
      re[bq] = (db.depenses || []).filter((x) => x.boutique === bq && x.categorie === CATEGORIE_RENDU_ECHANGE
        && x?.validation?.statut !== "attente" && inP(x.date, a, b)).reduce((s, x) => s + Number(x.montant || 0), 0);
      const k = coutDesVentes(db.produits, ventesBq);
      c[bq] = k.cout; sansPrix = [...sansPrix, ...k.sansPrix]; caSansPrix += k.caSansPrix;
    });
    return { label, v, d, c, dr, re, sansPrix, caSansPrix };
  };
  const rows = periodes().map(([label, a, b]) => ligneDePeriode(label, a, b));
  const customRow = (() => { const [label, a, b] = getPeriod(); return ligneDePeriode(label, a, b); })();

  const dettes = {}, alertes = {}, valA = {}, valV = {};
  NOMS_VUES.forEach((b) => {
    // Les réservations prépayées ne sont PAS des créances : le client n'a rien reçu.
    dettes[b] = dettesClassiques(db).filter((x) => x.boutique === b).reduce((s, x) => s + Math.max(0, x.montant - x.paye), 0);
    const ps = db.produits.filter((p) => p.boutique === b);
    alertes[b] = ps.filter((p) => stockActuel(db, p) <= Number(p.seuil)).length;
    valA[b] = ps.reduce((s, p) => s + stockActuel(db, p) * Number(p.prix_achat), 0);
    valV[b] = ps.reduce((s, p) => s + stockActuel(db, p) * Number(p.prix_vente), 0);
  });

  const somme = (obj) => NOMS_VUES.reduce((s, b) => s + (obj[b] || 0), 0);
  // Résultat = ventes − prix d'achat des articles vendus − dépenses (hors achats de marchandises)
  // − l'argent rendu sur un échange (Timo, 01/11/2026). UNE formule : carte ET synthèse.
  const resultatDe = (r) => somme(r.v) - somme(r.c) - somme(r.dr) - somme(r.re);
  const avecRendu = [...rows, customRow].some((r) => somme(r.re) > 0);
  const resCustom = resultatDe(customRow);

  // 🔄 Un échange ne compte que sa différence, le jour de l'échange (Timo, 14/10/2026).
  const totalVentes = chiffreDb.reduce((s, v) => s + caVenteDuJour(v), 0); // chiffre d'affaires (exclut HB / déjà comptés)
  // ⚠ Oubli de l'exclusion 2.100.16 : ce total parcourait db.depenses BRUT
  // alors que le CA juste au-dessus, lui, excluait déjà la formation — le
  // « résultat » affiché retranchait donc des dépenses d'entraînement d'un
  // chiffre d'affaires dont l'entraînement avait été retiré.
  const totalDepenses = depensesReellesDb.reduce((s, d) => s + Number(d.montant), 0);
  const totalDettes = dettesReellesDashboard.reduce((s, d) => s + Math.max(0, d.montant - d.paye), 0);
  // Frais d'installation et transport réellement encaissés — jamais comptés
  // dans le chiffre d'affaires (ci-dessus), mais bien réels : cette carte est
  // le seul endroit où les retrouver globalement, tous devis confondus.
  const totalFraisInstallation = ventesReellesDb.reduce((s, v) => s + Number(v.frais_installation || 0), 0);
  const totalFraisTransport = ventesReellesDb.reduce((s, v) => s + Number(v.frais_transport || 0), 0);
  // Avances encaissées sur réservations non encore livrées : c'est de l'argent reçu
  // que l'entreprise DOIT en marchandise. C'est un engagement, pas une créance.
  const totalAvances = reservationsReellesDashboard.filter((r) => r.statut !== "livree" && r.statut !== "annulee")
    .reduce((s, r) => s + Number(r.paye || 0), 0);
  const nbVentes = ventesReellesDb.length;
  const nbClients = new Set(chiffreDb.filter(v => v.client).map(v => v.client)).size;
  // L'argent des dépôts pas encore devenu vente (pastille TOUTES ou la caisse).
  const depotsVus = depotsEnCours.filter((x) => !bqChoisie || terrainChoisi || x.boutique === bqChoisie);
  const totalEnDepot = depotsVus.reduce((s, x) => s + x.enDepot, 0);

  // ---- ENSEMBLE DES COMMISSIONS (rien n'était affiché ici auparavant) ----
  // On regroupe les 4 types de commission existants dans l'app : commission de
  // base (commercial/technicien), commission d'équipe (chef sur ses filleuls),
  // commission d'apporteur externe, et prime d'installation.
  const commissionsBase = (payee) => ventesReellesDb.filter((v) => Boolean(v.commission_payee) === payee)
    .reduce((s, v) => {
      const u = db.users.find((x) => x.nom === v.commercial);
      return s + commissionVente(v, Number(u?.taux_commission || 0), db);
    }, 0);
  const commissionsEquipe = (payee) => ventesReellesDb.filter((v) => Boolean(v.override_payee) === payee)
    .reduce((s, v) => {
      const vendeur = db.users.find((x) => x.nom === v.commercial);
      const chef = vendeur?.parrain_id ? db.users.find((x) => x.id === vendeur.parrain_id) : null;
      if (!chef || !estChefEquipe(db, chef)) return s;
      const tauxEq = Number(chef.taux_equipe ?? TAUX_EQUIPE_DEFAUT);
      return s + Math.round((commissionVente(v, Number(vendeur.taux_commission || 0), db) * tauxEq) / 100);
    }, 0);
  // 🤝 Une pose seule porte son apporteur sur sa DETTE (29/09/2026) : il n'y a
  // pas de vente. Les deux sont comptés, jamais l'un à la place de l'autre.
  const commissionsApporteurs = (payee) => [...ventesReellesDb, ...dettesReellesDb.filter((d) => d.pose_seule)]
    .filter((v) => v.apporteur && Boolean(v.apporteur.payee) === payee)
    .reduce((s, v) => s + Number(v.apporteur.montant || 0), 0);
  // ⚠ Même oubli que totalDepenses : les primes d'installation d'un
  // chantier d'entraînement gonflaient les commissions dues et payées.
  const commissionsInstallation = (payee) => chantiersReelsDb.flatMap((c) => c.equipe || [])
    .filter((e) => Boolean(e.paye) === payee).reduce((s, e) => s + Number(e.montant || 0), 0);
  const totalCommissionsDues = commissionsBase(false) + commissionsEquipe(false) + commissionsApporteurs(false) + commissionsInstallation(false);
  const totalCommissionsPayees = commissionsBase(true) + commissionsEquipe(true) + commissionsApporteurs(true) + commissionsInstallation(true);

  // ⚠ Le composant et son code couleur vivent dans components/ui.jsx :
  // les sept écrans le partagent, pour que « bleu » veuille dire la même
  // chose partout.
  const moisNoms = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"];
  const mois6 = [];
  // L'heure du SERVEUR (lib/horloge.js), et les mois comptés en heure de Lomé
  // (GMT) : un mois pris à minuit LOCAL glissait au mois d'avant sur un
  // appareil réglé à l'est de Lomé.
  const now = maintenant();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const key = d.toISOString().slice(0, 7);
    const vals = {};
    NOMS_VUES.forEach((b) => {
      vals[b] = chiffreTous.filter((x) => x.boutique === b && String(x.date).slice(0, 7) === key).reduce((s, x) => s + caVenteDuJour(x), 0);
    });
    mois6.push({ nom: moisNoms[d.getUTCMonth()], vals });
  }
  const maxV = Math.max(1, ...mois6.flatMap((x) => NOMS_GRAPHE.map((b) => x.vals[b])));

  // Analyses sur la période sélectionnée
  // Le sélecteur de période, écrit UNE fois : il sert aux cartes de la période
  // et au relevé des caisses DG / BANQUE / COMPTABLE (Timo, 12/09/2026 : « Relevé… lance »).
  const selecteurPeriode = (
    <>
          <div className="font-bold text-slate-800">Période :</div>
          <select
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
            value={periodeIndex}
            onChange={(e) => setPeriodeIndex(e.target.value === "custom" ? "custom" : Number(e.target.value))}
          >
            {periodes().map(([label], i) => (
              <option key={i} value={i}>{label}</option>
            ))}
            <option value="custom">Personnalisée</option>
          </select>

          {periodeIndex === "custom" && (
            <div className="flex items-center gap-2">
              <input
                type="date"
                className="rounded-lg border border-slate-300 px-2 py-1 text-sm"
                value={customDebut}
                onChange={(e) => setCustomDebut(e.target.value)}
              />
              <span className="text-slate-400">→</span>
              <input
                type="date"
                className="rounded-lg border border-slate-300 px-2 py-1 text-sm"
                value={customFin}
                onChange={(e) => setCustomFin(e.target.value)}
              />
            </div>
          )}

    </>
  );
  const [, paG, pbG] = getPeriod();
  const ventesPeriode = chiffreDb.filter((v) => inP(v.date, paG, pbG));
  const topProduits = (() => {
    const cumul = {};
    // ⚠ 01/10/2026 (chapitre 22) : le Top 5 additionnait « qte × pu − remise
    // de ligne », sans la remise générale ni les reprises — le même défaut que
    // 📈 Rentabilité avait corrigé le 29/08/2026. Les deux écrans donnaient
    // deux chiffres pour le même article. UNE règle : lignesAuChiffre (core.js).
    // 🔄 RETOURNÉ le 14/10/2026 (« même règle pour le Top 5 ») : lignesAuChiffre — l'article
    // rendu par un échange compte EN MOINS le jour de l'échange, comme les cartes.
    ventesPeriode.forEach((v) => lignesAuChiffre(v).forEach((l) => { if (l.hors_boutique || l.rendu) return; cumul[l.article] = (cumul[l.article] || 0) + l.ca; }));
    return Object.entries(cumul).map(([nom, ca]) => [nom, Math.round(ca)]).filter(([, ca]) => ca > 0).sort((x, y) => y[1] - x[1]).slice(0, 5);
  })();
  const maxTop = Math.max(1, ...topProduits.map((x) => x[1]));
  const repPaiements = (() => {
    const cumul = {};
    ventesPeriode.forEach((v) => { const k = v.paiement || "Autre"; cumul[k] = (cumul[k] || 0) + Math.max(0, totalVente(v) - Number(v.avoir_echange || 0)); });
    return Object.entries(cumul).sort((x, y) => y[1] - x[1]);
  })();
  const totalPai = Math.max(1, repPaiements.reduce((s, x) => s + x[1], 0));

  return (
    <div className="space-y-5" data-tableau-de-bord>
      {enFormation && (
        <div className="rounded-xl border-2 border-amber-400 bg-amber-50 px-4 py-3">
          <div className="font-bold text-amber-900">🎓 Chiffres de l'espace FORMATION</div>
          <div className="text-xs text-amber-800 mt-0.5">
            {voitLesDeuxEspaces(db, profile)
              ? <>Vous regardez l'espace de formation : ce tableau de bord ne montre que les boutiques d'entraînement. Pour revenir aux vrais chiffres : ⚙ Paramètres → 👁 Je regarde.</>
              : <>Votre compte travaille en formation : ce tableau de bord ne montre que les boutiques d'entraînement. Les chiffres réels de l'entreprise ne vous sont pas accessibles.</>}
          </div>
        </div>
      )}
      {/* Une boutique au choix — « Toutes » garde l'écran tel qu'il est. */}
      <div data-rangee-boutons className="flex flex-wrap gap-2 items-center">
        <button onClick={() => choisirBq("")}
          className={`px-4 py-1.5 rounded-full text-sm font-bold ${!bqChoisie ? "bg-slate-800 text-white" : "bg-white border border-slate-300 text-slate-600"}`}>TOUTES</button>
        {PASTILLES.map((nom) => (
          <button key={nom} onClick={() => choisirBq(nom)}
            className={`px-4 py-1.5 rounded-full text-sm font-bold ${bqChoisie === nom ? "text-white" : "bg-white border border-slate-300 text-slate-600"}`}
            style={bqChoisie === nom ? { backgroundColor: col(nom) } : {}}>{libellePastille(nom, terrainVu?.nom)}</button>
        ))}
        {bqChoisie && !sansVentes && <span className="text-xs text-slate-500">Tout l'écran ne compte que <b>{libelleCaisse(bqChoisie)}</b>.</span>}
        {terrainChoisi && <span className="text-xs text-slate-500" data-pastille-depot>🏗 Un dépôt n'est pas une vente : les ventes viennent quand le matériel sort pour le chantier (dans la boutique qui le remet), puis à la réception. Voici l'argent déposé et ce qui en a été puisé.</span>}
        {depotChoisi && <span className="text-xs text-slate-500">🏭 Un dépôt ne vend pas : voici ses sorties et son stock.</span>}
        {comptableChoisi && <span className="text-xs text-slate-500">🧾 La caisse du comptable ne vend pas : voici ce qui y entre, ce qui en sort, et ses sorties.</span>}
        {caisseSeule && <span className="text-xs text-slate-500">{dgChoisi ? "👤 Deux relevés : la caisse de BMI que vous gardez en main, et votre compte d'exploitant (ce que BMI vous doit, ou ce que vous avez retiré)." : `${banqueChoisi ? "🏦" : "📱"} Cette caisse ne vend pas : voici ce qui y entre, ce qui en sort, et le solde.`}</span>}
      </div>
      {/* Timo (13/11/2026, « A et C oui, lance ») : le nouvel habillage. Les cartes
          de la PÉRIODE en haut, en grand ; le graphique et, à côté, les totaux
          « Depuis le début » en lignes. Les caisses (DG, BANQUE, mobile, comptable)
          gardent leur cadre : elles sont rangées à part (`data-caisses`), hors du
          vrai mode sombre de src/index.css (`data-tableau-de-bord`). */}
      {caisseChoisie && (<div className="space-y-5" data-caisses>
      {/* Timo (12/09/2026) : « séparer chacun… avoir les onglets DG, BANQUE et
          COMPTABLE ». Trois caisses LUES (rien d'écrit, lib/caissesCentrales.js),
          une par pastille, sur les boutiques de l'espace regardé, par UNE carte
          commune. Chez le DG et BANQUE : l'administrateur PRINCIPAL seul (la
          pastille n'existe pas pour les autres, et l'écran le revérifie). */}
      {(caisseSeule || comptableChoisi) && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <div className="flex flex-wrap items-center gap-3">{selecteurPeriode}</div>
        </div>
      )}
      {/* Timo (23/09/2026) : BMI est une entreprise individuelle. La pastille
          👤 DG se lit en DEUX parties — la caisse de BMI chez lui (jamais
          négative) et le COMPTE DE L'EXPLOITANT (ce que BMI lui doit) —, avec
          ses deux gestes ➕ Apport / ➖ Prélèvement (lib/compteExploitant.js). */}
      {dgChoisi && principal && <CompteExploitant db={db} profile={profile} save={save} nomsCaisses={nomsCaisses} periode={getPeriod()} />}
      {banqueChoisi && principal && <CarteCaisse titre={`🏦 ${CAISSE_BANQUE}`} caisse={CAISSE_BANQUE} periode={getPeriod()[0]} releve={releve(mouvementsBanque(db, nomsCaisses), getPeriod()[1], getPeriod()[2])}
        note="Entre : les versements « BANQUE » validés (banque et bordereau). Sort : les dépenses payées par virement bancaire (salaires virés, fournisseurs, CNSS…). Les dépenses restent des charges de leur boutique." />}
      {bilanMobileChoisi && <CarteCaisse titre={bilanMobileChoisi.pastille} caisse={bilanMobileChoisi.caisse} periode={getPeriod()[0]} releve={releve(bilanMobileChoisi.bilan, getPeriod()[1], getPeriod()[2])}
        note={`Entre : les ventes et les règlements de dettes encaissés par ${bilanMobileChoisi.court}. Sort : les dépenses payées par ${bilanMobileChoisi.court}, et les versements partis de ce compte. Chaque boutique a son numéro (⚙ Paramètres → Boutiques → 📱 Comptes mobiles) ; la colonne Boutique dit lequel. ⚠ Ce solde découle des saisies, pas du solde lu sur le téléphone : s'ils diffèrent, c'est qu'un mouvement n'a pas été saisi.`} />}
      {comptableChoisi && (() => { const c = mouvementsComptable(db); return (
        <CarteCaisse titre={`🧾 ${CAISSE_COMPTABLE}`} caisse={CAISSE_COMPTABLE} periode={getPeriod()[0]} releve={releve(c, getPeriod()[1], getPeriod()[2])}
          note={`Entre : les versements « Chez le comptable » qu'il a pointés « Encaissé ». Sort : les sorties de sa caisse qu'il a pointées « Remis ». En attente de son pointage : à encaisser ${fmt(c.aEncaisser)}, à remettre ${fmt(c.aRemettre)} (voir 🧾 Chez le comptable).`} />
      ); })()}
      </div>)}
      {!caisseChoisie && (<>
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <div className="flex flex-wrap items-center gap-3">
          {selecteurPeriode}
          {periodeIndex === "custom" && (
            <div className="ml-auto text-sm font-semibold">
              Résultat : <span className={resCustom >= 0 ? "text-green-700" : "text-red-600"}>{fmt(resCustom)}</span>
            </div>
          )}
        </div>
      </div>

      {/* Capture Timo (10/09/2026) : « même quand je sélectionne Aujourd'hui, on
          ne voit pas les ventes d'aujourd'hui » — ces cartes affichaient toujours
          le mois. Elles suivent maintenant la période choisie, nommée dessus. */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {!sansVentes && <Stat label={`Ventes — ${customRow.label}`} value={fmt(somme(customRow.v))} grand icone="💰" teinte="vert" nature="entree" />}
        <Stat label={`Dépenses — ${customRow.label}`} value={fmt(somme(customRow.d))} grand icone="📤" teinte="rouge" nature="sortie" />
        {!sansVentes && <Stat label={`Résultat — ${customRow.label}`} value={fmt(resCustom)} grand icone="📈" teinte={resCustom >= 0 ? "vert" : "rouge"} nature={resCustom >= 0 ? "regle" : "du"} />}
        {(!sansVentes || terrainChoisi) && <Stat label="Dettes en cours" value={fmt(somme(dettes))} grand icone="📋" teinte="ambre" nature="du" />}
      </div>
      {/* Timo (14/10/2026, « a ») : « ces descriptifs… surchargent les cartes pour
          rien » — la ligne des échanges et celle du calcul du résultat sont
          RETIRÉES. Les mouvements d'un échange se lisent sur la ligne de la vente,
          à côté de « Aujourd'hui » dans 💰 Ventes et dans 📤 Dépenses. */}
      {!sansVentes && customRow.sansPrix.length > 0 && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900" data-sans-prix-achat>
          ⚠ {avertissementSansPrix(customRow.sansPrix, customRow.caSansPrix)}
        </div>
      )}

      <div className={`grid gap-3 ${sansVentes ? "" : "lg:grid-cols-[1.55fr_1fr]"}`}>
      {!sansVentes && <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <div className="font-bold text-slate-800">Ventes des 6 derniers mois</div>
          <div className="flex gap-3 text-xs font-semibold flex-wrap">
            {NOMS_GRAPHE.map((b) => (
              <span key={b} className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm inline-block" style={{ backgroundColor: col(b) }}></span>{b}</span>
            ))}
          </div>
        </div>
        <div className="flex items-end gap-2 h-40 lg:h-60">
          {mois6.map((x) => (
            <div key={x.nom} className="flex-1 flex flex-col items-center gap-1">
              <div className="w-full flex items-end justify-center gap-1 h-32 lg:h-52">
                {NOMS_GRAPHE.map((b) => (
                  <div key={b} className="rounded-t" title={`${b} : ${fmt(x.vals[b])}`}
                    style={{ width: `${Math.max(8, 30 / Math.max(1, NOMS_GRAPHE.length))}%`, backgroundColor: col(b), height: `${(Math.max(0, x.vals[b]) / maxV) * 100}%`, minHeight: x.vals[b] > 0 ? 3 : 0 }}></div>
                ))}
              </div>
              <div className="text-xs font-semibold text-slate-500">{x.nom}</div>
            </div>
          ))}
        </div>
      </div>}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4" data-depuis-le-debut>
        <div className="font-bold text-slate-800 mb-1">Depuis le début</div>
        {!sansVentes && <Stat label="Total des ventes" value={fmt(totalVentes)} ligne nature="entree" />}
        <Stat label="Total des dépenses" value={fmt(totalDepenses)} ligne nature="sortie" />
        {(!sansVentes || terrainChoisi) && <Stat label="Total des dettes" value={fmt(totalDettes)} ligne nature="du" />}
        {!sansVentes && <Stat label="Commissions dues (non payées)" value={fmt(totalCommissionsDues)} ligne nature="du" />}
        {!sansVentes && <Stat label="Commissions déjà payées" value={fmt(totalCommissionsPayees)} ligne nature="regle" />}
        {(totalFraisInstallation + totalFraisTransport) > 0 && (
          <Stat label="Frais d'installation/transport encaissés" value={fmt(totalFraisInstallation + totalFraisTransport)} ligne nature="entree" />
        )}
        {totalAvances > 0 && <Stat label="Avances clients à livrer" value={fmt(totalAvances)} ligne nature="attente" />}
        {totalEnDepot > 0 && <Stat label={`${LIBELLE_DEPOT} — pas encore des ventes`} value={fmt(totalEnDepot)} ligne nature="attente" />}
        {!sansVentes && <Stat label="Clients uniques" value={nbClients} ligne nature="neutre" />}
      </div>
      </div>

      {terrainChoisi && <DepotsChantier depots={depotsEnCours} db={db} save={save} profile={profile} onVoirDevis={onVoirDevis} />}

      {!sansVentes && <div className="grid md:grid-cols-2 gap-3">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <div className="font-bold text-slate-800 mb-3">🏆 Top 5 des produits (période sélectionnée)</div>
          {topProduits.length === 0 && <div className="text-sm text-slate-400">Aucune vente sur cette période.</div>}
          <div className="space-y-2">
            {topProduits.map(([nom, ca]) => (
              <div key={nom}>
                <div className="flex justify-between text-xs font-semibold text-slate-700"><span>{nom}</span><span className="tabular-nums">{fmt(ca)}</span></div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden mt-1">
                  <div className="h-full rounded-full bg-sky-700" style={{ width: `${Math.max(4, (ca / maxTop) * 100)}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
          <div className="font-bold text-slate-800 mb-3">💳 Répartition des paiements (période sélectionnée)</div>
          {repPaiements.length === 0 && <div className="text-sm text-slate-400">Aucune vente sur cette période.</div>}
          <div className="space-y-2">
            {repPaiements.map(([mode, ca]) => (
              <div key={mode}>
                <div className="flex justify-between text-xs font-semibold text-slate-700"><span>{mode}</span><span className="tabular-nums">{fmt(ca)} · {Math.round((ca / totalPai) * 100)} %</span></div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden mt-1">
                  <div className="h-full rounded-full bg-green-600" style={{ width: `${Math.max(4, (ca / totalPai) * 100)}%` }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>}

      {!sansVentes && <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <div className="px-4 py-3 font-bold text-slate-800 border-b border-slate-200 bg-slate-50">Synthèse par période</div>
        <table className="w-full text-sm" style={{ minWidth: 480 + NOMS_GRAPHE.length * 140 }}>
          <thead><tr className="text-xs text-slate-500 uppercase">
            <th className="text-left px-4 py-2">Période</th>
            {NOMS_GRAPHE.map((b) => <th key={b} className="text-right px-3 py-2">Ventes {b}</th>)}
            <th className="text-right px-3 py-2">Prix d'achat vendus</th>
            <th className="text-right px-3 py-2">Dépenses (hors achats)</th>
            {avecRendu && <th className="text-right px-3 py-2">Rendu sur échanges</th>}
            <th className="text-right px-4 py-2">Résultat</th>
          </tr></thead>
          <tbody>
            {rows.map((r) => {
              const res = resultatDe(r);
              return (
                <tr key={r.label} className="border-t border-slate-100 hover:bg-sky-50">
                  <td className="px-4 py-2 font-semibold">{r.label}</td>
                  {NOMS_GRAPHE.map((b) => <td key={b} className="px-3 py-2 text-right tabular-nums" style={{ color: col(b) }}>{fmt(r.v[b])}</td>)}
                  <td className="px-3 py-2 text-right tabular-nums">{fmt(somme(r.c))}{r.sansPrix.length > 0 && <span className="text-amber-600" title={avertissementSansPrix(r.sansPrix, r.caSansPrix)}> ⚠</span>}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{fmt(somme(r.dr))}</td>
                  {avecRendu && <td data-rendu-echange className="px-3 py-2 text-right tabular-nums">{fmt(somme(r.re))}</td>}
                  <td className={`px-4 py-2 text-right tabular-nums font-bold ${res >= 0 ? "text-green-700" : "text-red-600"}`}>{fmt(res)}</td>
                </tr>
              );
            })}
            {periodeIndex === "custom" && (
              <tr className="border-t-2 border-slate-300 bg-slate-50">
                <td className="px-4 py-2 font-bold">{customRow.label}</td>
                {NOMS_GRAPHE.map((b) => <td key={b} className="px-3 py-2 text-right tabular-nums font-bold" style={{ color: col(b) }}>{fmt(customRow.v[b])}</td>)}
                <td className="px-3 py-2 text-right tabular-nums font-bold">{fmt(somme(customRow.c))}</td>
                <td className="px-3 py-2 text-right tabular-nums font-bold">{fmt(somme(customRow.dr))}</td>
                {avecRendu && <td className="px-3 py-2 text-right tabular-nums font-bold">{fmt(somme(customRow.re))}</td>}
                <td className={`px-4 py-2 text-right tabular-nums font-bold ${resCustom >= 0 ? "text-green-700" : "text-red-600"}`}>{fmt(resCustom)}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>}

      </>)}
      {/* Les exports restent pour COMPTABLE (ses sorties, le journal) ; DG et BANQUE n'ont que leur relevé. */}
      {!caisseSeule && (<>
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4">
        <div className="font-bold text-slate-800 mb-2">Exporter les données (Excel / CSV)</div>
        {/* ⚠ Cloisonnement : ces exports partaient de la base BRUTE — un
            fichier remis au comptable ou à la direction contenait donc les
            ventes, dépenses, dettes et stocks d'entraînement, sans aucun
            moyen de les distinguer. Ils partent désormais des mêmes listes
            filtrées que les indicateurs affichés au-dessus. */}
        <div className="flex gap-2 flex-wrap">
          {!sansVentes && <button className={btnDark} onClick={() => exportCSV("ventes", ["Date", "N° reçu", "Nature", "Boutique", "Articles", "Client", "Téléphone", "Qté totale", "Remise (%)", "Remise (F)", "Total", "Paiement", "Commercial", "Saisi par"],
            ventesReellesDb.map((v) => [dFR(v.date), numeroRecu(v), estDepotChantier(v) ? "Dépôt chantier (pas une vente)" : "Vente", v.boutique, resumeArticles(v), v.client, v.tel, qteVente(v), v.remise_pct || "", v.remise || 0, totalVente(v), v.paiement, v.commercial, v.par]))}>Ventes</button>}
          <button className={btnDark} onClick={() => exportCSV("depenses", ["Date", "Boutique", "Catégorie", "Description", "Montant", "Paiement", "Saisi par"],
            depensesReellesDb.map((x) => [dFR(x.date), x.boutique, x.categorie, x.description, x.montant, x.paiement, x.par]))}>Dépenses</button>
          {versementsReelsDb.length > 0 && <button className={btnDark} onClick={() => exportCSV("versements", ["Date", "Boutique", "Description", "Montant", "Destination", "Saisi par", "État"],
            versementsReelsDb.map((x) => [dFR(x.date), x.boutique, x.description, x.versement ? x.versement.montant : x.montant, x.versement?.destination || "", x.par, x.versement_rejete_le ? `rejeté (${x.versement_rejet_motif || ""})` : x.versement_valide_le || x.decaisse_le ? "validé" : "en attente"]))}>Versements</button>}
          {!sansVentes && <button className={btnDark} onClick={() => exportCSV("dettes", ["Date", "Nature", "Boutique", "Client", "Téléphone", "Motif", "Montant", "Payé", "Reste", "Saisi par"],
            dettesReellesDb.map((d) => [dFR(d.date), estReservation(d) ? "Réservation prépayée" : "Dette", d.boutique, d.client, d.tel, d.motif, d.montant, d.paye, Math.max(0, d.montant - d.paye), d.par]))}>Dettes</button>}
          {!sansStock && <button className={btnDark} onClick={() => exportCSV("stocks", ["Boutique", "Article", "Catégorie", "Initial", "Entrées", "Vendus", "Ajustements", "Stock actuel", "Seuil", "Prix achat", "Prix vente"],
            trierPourRapportStocks(produitsReelsDb, (p) => stockActuel(db, p)).map((p) => [p.boutique, p.nom, p.categorie, p.initial, p.entrees, stockVendu(db, p.id), stockAjuste(db, p.id), stockActuel(db, p), p.seuil, p.prix_achat, p.prix_vente]))}>Stocks</button>}
          <button className="px-5 py-2 rounded-lg bg-emerald-700 text-white font-bold text-sm hover:bg-emerald-800"
            onClick={() => { const [lp, pa, pb] = getPeriod(); exportCSV("journal_comptable", ["Date", "Journal", "Pièce", "Compte", "Intitulé du compte", "Libellé", "Débit", "Crédit", "Boutique"], lignesJournal(db, pa, pb, dansMonEspace, chiffreTous).filter((l) => !bqChoisie || l[8] === bqChoisie), lp.replace(/\s/g, "_")); }}>📒 Journal comptable (SYSCOHADA)</button>
        </div>
        <div className="text-xs text-slate-400 mt-2">Fichiers CSV compatibles Excel (séparateur point-virgule). Le journal comptable couvre la période sélectionnée plus haut : écritures en partie double (ventes, dépenses, règlements de dettes) avec les comptes SYSCOHADA de base — à remettre à votre comptable, qui peut adapter les codes si besoin.</div>
      </div>

      {!sansStock && <div className="grid md:grid-cols-2 gap-3">
        {NOMS_VUES.map((b) => (
          <div key={b} className="bg-white rounded-xl border-2 p-4" style={{ borderColor: col(b) }}>
            <div className="mb-3"><Badge boutique={b} /></div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {!estDepot(b) && <div><div className="text-xs text-slate-500">Dettes clients</div><div className="font-bold tabular-nums">{fmt(dettes[b])}</div></div>}
              <div><div className="text-xs text-slate-500">Alertes stock</div><div className={`font-bold ${alertes[b] ? "text-red-600" : ""}`}>{alertes[b]} article(s)</div></div>
              <div><div className="text-xs text-slate-500">Stock (prix d'achat)</div><div className="font-bold tabular-nums">{fmt(valA[b])}</div></div>
              <div><div className="text-xs text-slate-500">Stock (prix de vente)</div><div className="font-bold tabular-nums">{fmt(valV[b])}</div></div>
            </div>
          </div>
        ))}
      </div>}
      </>)}
    </div>
  );
}

