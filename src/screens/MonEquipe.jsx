// ============================================================
// screens/MonEquipe.jsx — Tableau de bord du chef d'équipe
// commercial : performance de l'équipe, réutilise l'écran
// Commerciaux en vue restreinte.
// ============================================================
import { useCible } from "../components/cibleEcran";
import { useState } from "react";
import { Ventes } from "../screens/Ventes";
import { Clients } from "../screens/Clients";
import { Prospects } from "../screens/Prospects";
import { uid, normPaiement, totalVente, definirMotDePasse, fmt, today, inP, dFR, nouveauMessage, nouvelleDepense } from "../lib/core";
import { Panel, uAlert, uConfirm, uPrompt, Stat, demanderMoyenPaiement, demanderDate, useMontrerALOuverture, revenirSurLaLigne, enTeteFige, celluleFigee, classeLigneDepliable, fondLigneDepliable, BoutonRond, BoutonGeste, LigneGestes, GrilleGestes, CarteRepliable, NoteDepliable, CelluleActions } from "../components/ui";
import { mentionVirement } from "../lib/banques";
import { choisirSourcePaiementG, messagesNotifPaiementCommission, messagesNotifSortieCaisse, toucher, SEUIL_COMMERCIAL, TAUX_EQUIPE_DEFAUT, filleulsDe, estChefEquipe, commissionVente, montantVerse, repartirCommissions, repartirCommissionEquipe, estDormant, partParrainBloquee, posesAvecApporteur, chantiersDeLEspaceRegarde, aDroit, bloquerSiLecture, refuserSaufTaches, tachesOuvertes, tachesAValider, espaceDuCompte, utilisateursDeLEspace, filtreEspaceAffichage, marqueEspace, cleApporteur, moyenHabituelApporteur, moyenDuClientPourApporteur, poserMoyenApporteur, envoyerAvisTache, ROLES_TACHES, refuserSaufAdmin} from "../lib/calculs";
import { Commerciaux } from "./Commerciaux";
import { versEcran } from "../lib/cibleNotification";
import { activitesDeLEquipe, avancementObjectif, objectifCommun, lireObjectif, critiqueObjectif, ROLES_AVEC_OBJECTIF } from "../lib/activiteProspection";
import { rendezVousVisibles } from "../lib/rendezVous";
import { envoyerAvisCommissionPayee } from "../lib/commissionsDues";
import { envoyerAvisSortieARemettre } from "../lib/avisCaisse";
import { paiementsDeCommission, filtrerPaiements, voitTousLesPaiements, clesDuChef, cleUtilisateur, cleDApporteur } from "../lib/historiqueCommissions";
import { HistoriquePaiements, telechargerHistorique, periodeHistorique } from "../components/HistoriquePaiements";

// ============ MON ÉQUIPE (chef d'équipe commercial) ============
// `periodeInitiale`, `blocsOuverts` : pour le banc seul (l'écran s'ouvre toujours sur « Ce mois »).
export function MonEquipe({ db, save, profile, cible = null, periodeInitiale = "mois", blocsOuverts = false }) {
  const estAdmin = profile.role === "admin";
  const [periode, setPeriode] = useState(periodeInitiale);
  const bornes = () => {
    if (periode === "mois") return [today().slice(0, 7) + "-01", today()];
    if (periode === "annee") return [today().slice(0, 4) + "-01-01", today()];
    return ["2000-01-01", today()];
  };
  const [debut, fin] = bornes();

  // ⚠ CLOISONNEMENT — RELEVÉ PAR TIMO (09/09/2026 : « pas de cloisonnement
  // dans équipe »). Depuis 2.100.36, un compte cloisonné ne voyait que les
  // gens de SON espace, mais l'administrateur principal, lui, gardait TOUTE
  // la liste (réel + formation mélangés, badge 🎓) et les ventes RÉELLES de
  // chacun même en regardant la formation. C'était la condition interdite
  // « voitLesDeuxEspaces || … » dans un filtre d'affichage : « je vois les
  // deux espaces » ne veut jamais dire « je les affiche ensemble ». C'est
  // l'ESPACE REGARDÉ qui décide, pour lui aussi (espaceDuCompte) :
  //   - les personnes → utilisateursDeLEspace ;
  //   - les ventes, commandes → filtreEspaceAffichage ; prospects → leur marque.
  const regardeFormation = espaceDuCompte(db, profile) === true;
  const ventesDeMonEspace = (db.ventes || []).filter(filtreEspaceAffichage(db, profile));
  const commandesDeMonEspace = (db.commandes || []).filter(filtreEspaceAffichage(db, profile));
  // ⚠ LE MUR : les dettes aussi passent par le filtre d'espace avant d'être
  // remises à une règle pure (le moyen du client d'une vente à crédit).
  const dettesDeMonEspace = (db.dettes || []).filter(filtreEspaceAffichage(db, profile));
  // 🤝 Les poses seules qui portent un apporteur externe (29/09/2026).
  const posesDeMonEspace = posesAvecApporteur(dettesDeMonEspace, chantiersDeLEspaceRegarde(db, profile));
  const prospectsDeMonEspace = (db.prospects || []).filter((p) => !!p.formation === regardeFormation);
  // Les ventes de chaque commercial, dans l'espace regardé, indexées une fois.
  const ventesParNom = new Map();
  ventesDeMonEspace.forEach((v) => { if (!ventesParNom.has(v.commercial)) ventesParNom.set(v.commercial, []); ventesParNom.get(v.commercial).push(v); });
  const ventesDe = (nom) => ventesParNom.get(nom) || [];

  // Tous ceux qui peuvent toucher une commission : commerciaux, techniciens,
  // mais aussi tout autre employé qui a un taux ou des ventes à son nom —
  // dans l'espace regardé seulement.
  const equipe = utilisateursDeLEspace(db, profile).filter((u) => u.actif !== false && u.role !== "client" && (
    ["commercial", "technicien", "technicien_bmi"].includes(u.role) ||
    Number(u.taux_commission || 0) > 0 ||
    ventesDe(u.nom).length > 0
  ));

  // 💰 CE QUI RESTE À PAYER NE DÉPEND PAS DE LA PÉRIODE (Timo, 13/11/2026,
  // « a, lance »). Capture : CLAUDE (apporteur de TSEVIE CLIEN) recevait
  // « votre commission est due », mais l'écran s'ouvrait sur « Ce mois » et la
  // vente datait du 30/10 : sa commission n'apparaissait nulle part. Une
  // commission due est de l'argent qu'on doit — elle se voit quelle que soit
  // la période. La période ne règle plus que le chiffre d'affaires, le nombre
  // de ventes et le « déjà payé ». Vaut pour les employés, les chefs d'équipe,
  // les apporteurs externes et les poses seules (ci-dessous).
  const stats = equipe.map((u) => {
    const sesVentes = ventesDe(u.nom);
    const ventes = sesVentes.filter((v) => inP(v.date, debut, fin));
    const enAttente = sesVentes.filter((v) => !v.commission_payee);
    const reglees = ventes.filter((v) => v.commission_payee);
    // ⚠ Une vente issue d'un devis ne rapporte RIEN tant que le client n'a pas
    // réceptionné l'installation (commissionBloquee). Elle ne compte donc pas
    // dans le montant payé — et surtout, elle ne doit PAS être tamponnée
    // « commission payée » : sinon, à la réception, la commission se débloque
    // sur une vente déjà close et le commercial la perd définitivement.
    // Le paiement et l'affichage partagent maintenant LA MÊME liste
    // (idsAPayer) : ils ne peuvent plus diverger.
    const taux = Number(u.taux_commission || 0);
    const part = repartirCommissions(enAttente, taux, db);
    const ca = ventes.reduce((s, v) => s + totalVente(v), 0);
    const caAttente = part.exigibles.reduce((s, v) => s + totalVente(v), 0);
    const caRegle = reglees.reduce((s, v) => s + totalVente(v), 0);
    return {
      u, nbVentes: ventes.length, ca, caAttente, caRegle, nbReglees: reglees.length,
      commissionDue: part.du,
      idsAPayer: part.idsAPayer,
      nbGelees: part.gelees.length,
      commissionGelee: part.gele,
      // Deux raisons de geler, deux lignes à l'écran : « pas encore
      // réceptionné » et « le client n'a pas fini de payer » n'appellent pas
      // la même action de la part de Timo.
      nbReception: part.enReception.length,
      geleReception: part.geleReception,
      nbPaiement: part.enPaiement.length,
      gelePaiement: part.gelePaiement,
      resteClients: part.resteClients,
      // « Déjà payé » : on RELIT le montant réellement versé (stamped à la
      // seconde du paiement) au lieu de le recalculer. L'ancien calcul
      // (CA × taux) ignorait les rabais offerts par le commercial et les
      // lignes hors boutique, et changeait rétroactivement dès qu'on
      // modifiait le taux. Les paiements antérieurs à 2.100.35 n'ont pas ce
      // montant : on retombe sur la même formule que la commission due.
      commissionReglee: reglees.reduce((s, v) => s + montantVerse(v, taux), 0),
      prospects: prospectsDeMonEspace.filter((p) => p.commercial === u.nom).length,
      commandesAttente: commandesDeMonEspace.filter((c) => c.commercial === u.nom && c.statut === "en_attente").length,
    };
  }).sort((a, b) => b.ca - a.ca);

  // 🧲 L'ACTIVITÉ DE PROSPECTION, PAR PERSONNE (Timo, 15/11/2026, « Lance 1, 2
  // et 3 ») : ce qui a été FAIT sur la période — prospects enregistrés,
  // contacts notés, visites faites, devis établis, clients gagnés — et ce qui
  // attend aujourd'hui (à relancer, dormants). Une LECTURE (règle pure
  // lib/activiteProspection.js), sur les listes de l'espace regardé.
  const personnesDeLEspace = utilisateursDeLEspace(db, profile);
  const prospection = activitesDeLEquipe({
    personnes: personnesDeLEspace,
    prospects: prospectsDeMonEspace,
    rendezVous: rendezVousVisibles(db.rendez_vous, profile, regardeFormation),
    devis: personnesDeLEspace.filter((u) => u.role === "client").flatMap((u) => u.devis || []),
    debut, fin, aujourdhui: today(), estDormant,
  });

  // 🎯 L'OBJECTIF DE PROSPECTION DU MOIS (15/11/2026, « D a, E a, F b ») : les
  // prospects enregistrés ce mois-ci, contre un objectif commun (réglé sur les
  // boutiques) ou propre à la personne (sur SA fiche). L'administrateur seul.
  const objectifCommunRegle = objectifCommun(db.boutiques);
  const objectifPour = (u) => (ROLES_AVEC_OBJECTIF.includes(u.role)
    ? avancementObjectif({ personne: u, prospects: prospectsDeMonEspace, boutiques: db.boutiques, aujourdhui: today() }) : null);
  const reglerObjectifCommun = async () => {
    if (refuserSaufAdmin(profile, "Fixer l'objectif de prospection")) return;
    const v = await uPrompt("🎯 Objectif de prospection commun\n\nCombien de prospects chaque commercial doit-il enregistrer par mois ?\n(0 ou vide = aucun objectif. Une personne peut avoir le sien : bouton 🎯 sur sa ligne.)", objectifCommunRegle ? String(objectifCommunRegle) : "");
    if (v === null) return;
    const refus = critiqueObjectif(v);
    if (refus) { uAlert(refus); return; }
    const n = lireObjectif(v);
    save({ ...db, boutiques: db.boutiques.map((b) => ({ ...b, objectif_prospection: n })) },
      `🎯 Objectif de prospection commun : ${n > 0 ? `${n} prospects par mois` : "aucun"} (avant : ${objectifCommunRegle || "aucun"})`);
  };
  const reglerObjectifDe = async (u) => {
    if (refuserSaufAdmin(profile, "Fixer l'objectif de prospection d'une personne")) return;
    const fiche = personnesDeLEspace.find((x) => x.id === u.id);
    if (!fiche) return;
    const avant = lireObjectif(fiche.objectif_prospection);
    const v = await uPrompt(`🎯 Objectif de prospection de ${fiche.nom}\n\nCombien de prospects par mois, pour cette personne ?\n(0 ou vide = suivre l'objectif commun${objectifCommunRegle ? `, ${objectifCommunRegle} par mois` : ""}.)`, avant ? String(avant) : "");
    if (v === null) return;
    const refus = critiqueObjectif(v);
    if (refus) { uAlert(refus); return; }
    const n = lireObjectif(v);
    if (n === avant) return;
    save({ ...db, users: db.users.map((x) => (x.id === fiche.id ? { ...x, objectif_prospection: n } : x)) },
      `🎯 Objectif de prospection de ${fiche.nom} : ${n > 0 ? `${n} par mois (à lui)` : "l'objectif commun"}`);
  };

  const totalCA = stats.reduce((s, x) => s + x.ca, 0);
  const totalDu = stats.reduce((s, x) => s + x.commissionDue, 0);

  // Annulation d'un règlement de commission : réservée à l'administrateur.
  // Remet les ventes réglées de la période en « commission due » (en cas
  // d'erreur de validation). Tracé dans l'historique.
  const annulerPaiement = async (st) => {
    if (!estAdmin) return;
    if (st.nbReglees === 0) { uAlert("Aucune commission réglée à annuler pour " + st.u.nom + " sur cette période."); return; }
    const ventesConcernees = ventesDe(st.u.nom).filter((v) => inP(v.date, debut, fin) && v.commission_payee);
    const ids = new Set(ventesConcernees.map((v) => v.id));
    // On retire aussi les dépenses « Commissions » générées par ces paiements
    const depsAnnulees = new Set(ventesConcernees.map((v) => v.commission_dep).filter(Boolean));

    // ⚠ ANNULATION PARTIELLE = TROU DE CAISSE (corrigé en 2.100.36).
    // Un règlement couvre les ventes de la période OÙ IL A ÉTÉ FAIT. Si on
    // annule depuis une période plus courte, la dépense entière disparaissait
    // — la caisse récupérait TOUT — alors que seules les ventes affichées
    // redevenaient « à payer ». La différence, réellement sortie de la caisse,
    // s'effaçait des livres : ni payable, ni traçable.
    // On refuse maintenant l'annulation au lieu de la faire à moitié.
    const debordement = (db.ventes || []).filter((v) =>
      v.commission_payee && v.commission_dep && depsAnnulees.has(v.commission_dep) && !ids.has(v.id));
    if (debordement.length > 0) {
      const dates = debordement.map((v) => String(v.date || "")).filter(Boolean).sort();
      uAlert(
        `Annulation impossible depuis cette période.\n\n` +
        `Ce règlement couvre aussi ${debordement.length} vente(s) en dehors de la période affichée` +
        (dates.length ? ` (du ${dFR(dates[0])} au ${dFR(dates[dates.length - 1])})` : "") + `.\n\n` +
        `L'annuler d'ici remettrait tout l'argent dans la caisse mais ne rendrait « à payer » qu'une partie des ventes : la différence disparaîtrait de vos comptes.\n\n` +
        `➡ Choisissez « Depuis le début » en haut de l'écran, puis recommencez : le règlement sera annulé en entier.`);
      return;
    }
    // Ventes réglées sans dépense rattachée (données anciennes) : les rouvrir
    // sans rien retirer de la caisse ferait payer deux fois la même commission.
    const sansDepense = ventesConcernees.filter((v) => !v.commission_dep).length;

    if (!await uConfirm(`⚠ ANNULER le règlement de commission de ${st.u.nom} sur cette période ?\n\n${st.nbReglees} vente(s) réglée(s), soit ${fmt(st.commissionReglee)} de commission, redeviendront « à payer ».\n\nLa dépense « Commissions » correspondante sera supprimée : l'argent revient dans la caisse.` +
      (sansDepense > 0 ? `\n\n⚠ ${sansDepense} vente(s) n'ont aucune dépense rattachée (règlement ancien) : elles redeviendront dues sans que rien ne soit retiré de la caisse. Vérifiez de ne pas payer deux fois.` : ""))) return;
    const depsSupprimees = db.depenses.filter((d) => depsAnnulees.has(d.id));
    // ⚠ Le bénéficiaire avait reçu « 💰 votre commission vous a été payée ».
    // Sans ce message, ce mot restait vrai à ses yeux alors que le règlement
    // venait d'être défait — et les caisses recréditées n'en savaient rien.
    const avis = [
      nouveauMessage(profile, { a_id: st.u.id, vers: versEcran("commission"),
        texte: `↩ Le règlement de votre commission a été ANNULÉ par ${profile.nom} : ${fmt(st.commissionReglee)} redeviennent « à payer ». ${st.nbReglees} vente(s) concernée(s). Rapprochez-vous de la direction si cela vous surprend.` }),
      ...depsSupprimees.flatMap((d) => messagesNotifSortieCaisse(db, profile, d.boutique, st.u.nom, Number(d.montant || 0), "Règlement de commission ANNULÉ —", "entree")),
    ];
    save({
      ...db,
      ventes: db.ventes.map((v) => (ids.has(v.id) ? { ...v, commission_payee: false, commission_dep: null, commission_montant: null } : v)),
      depenses: db.depenses.filter((d) => !depsAnnulees.has(d.id)),
      messages: [...avis, ...(db.messages || [])],
    }, `ANNULATION règlement commission de ${st.u.nom} : ${fmt(st.commissionReglee)} remis à payer (par ${profile.nom})`);
  };

  // ---- APPORTEURS EXTERNES (non-utilisateurs) ----
  // Regroupés par nom + téléphone, sur la période choisie.
  // ⚠ Boutiques de formation (Timo — "ça ne doit pas toucher notre CA
  // réelle") : ventesReelles() exclue les ventes des boutiques formation,
  // pour ne jamais gonfler la commission d'un apporteur externe.
  const apporteursExt = (() => {
    const g = {};
    const groupe = (a) => {
      const cle = `${a.nom}|${a.tel || ""}`;
      if (!g[cle]) g[cle] = { nom: a.nom, tel: a.tel || "", taux: Number(a.taux || 0), nb: 0, ca: 0, due: 0, payee: 0, ventes: [], poses: [] };
      return g[cle];
    };
    // 💰 La COMMISSION DUE se lit sur TOUTES ses ventes de l'espace, quelle que
    // soit la période (Timo, 13/11/2026, « a ») — la vente du 30/10 de TSEVIE
    // CLIEN, devenue due le 12/11, disparaissait de « Ce mois ». La période ne
    // règle que les ventes, le CA apporté et le « déjà payé ». Un apporteur
    // sans rien dans la période et sans rien de dû n'a pas de ligne.
    ventesDeMonEspace.filter((v) => v.apporteur && v.apporteur.nom).forEach((v) => {
      const dansPeriode = inP(v.date, debut, fin);
      const m = Number(v.apporteur.montant || 0);
      // Une part bloquée n'est pas encore exigible — deux raisons possibles :
      // l'installation n'est pas réceptionnée, ou le client n'a pas fini de
      // payer (règle posée par Timo le 29/08/2026 : « pour le parrain, c'est
      // lorsque le client a soldé sa dette »).
      const bloquee = !v.apporteur.payee && partParrainBloquee(v, db);
      const due = !v.apporteur.payee && !bloquee;
      if (!dansPeriode && !due) return;
      const l = groupe(v.apporteur);
      if (dansPeriode) {
        l.nb += 1;
        l.ca += totalVente(v);
        if (v.apporteur.payee) l.payee += m;
        else if (bloquee) {
          l.attente = (l.attente || 0) + m;
          if (!v.apporteur.a_la_reception) l.attentePaiement = (l.attentePaiement || 0) + m;
        }
      }
      if (due) { l.due += m; l.ventes.push(v.id); }
    });
    // 🤝 LA POSE SEULE (29/09/2026) : pas de vente, l'apporteur nommé dans son
    // devis vit sur la DETTE de pose. Même règle : dû après la réception ET le
    // solde (posesAvecApporteur). Les dettes et chantiers passent DÉJÀ filtrés.
    // Même partage que les ventes : le dû sur toutes, le reste sur la période.
    posesDeMonEspace.forEach((x) => {
      const d = x.dette;
      const dansPeriode = inP(d.date, debut, fin);
      const m = Number(d.apporteur.montant || 0);
      const due = !d.apporteur.payee && !x.bloquee;
      if (!dansPeriode && !due) return;
      const l = groupe(d.apporteur);
      if (dansPeriode) {
        l.nb += 1;
        l.ca += Number(d.montant || 0);
        if (d.apporteur.payee) l.payee += m;
        else if (x.bloquee) {
          l.attente = (l.attente || 0) + m;
          if (x.receptionne) l.attentePaiement = (l.attentePaiement || 0) + m;
        }
      }
      if (due) { l.due += m; l.poses.push(d.id); }
    });
    // ---- 💳 PAR QUOI ON LE PAIE, SANS RIEN DEMANDER (Timo, 21/09/2026) ----
    // « Moyen utilisé avec le client, automatiquement utilisé pour payer
    // l'apporteur externe... Au cas où on veux changer, on clique sur moyen ».
    // Deux valeurs, jamais mélangées : `moyenClient` est DÉDUIT des ventes qui
    // ont produit la commission due ; `moyenHabituel` est un choix explicite,
    // posé par ✏️ Moyen — et c'est lui qui prime.
    // ⚠ Le choix explicite est cherché sur TOUTES ses ventes de l'espace, pas
    // seulement celles de la période regardée : sinon, au changement de mois,
    // la question reviendrait — exactement ce qu'il a demandé de supprimer.
    Object.entries(g).forEach(([cle, l]) => {
      const siennes = ventesDeMonEspace.filter((v) => v.apporteur && cleApporteur(v.apporteur.nom, v.apporteur.tel) === cle);
      const sesPoses = posesDeMonEspace.map((x) => x.dette).filter((d) => cleApporteur(d.apporteur.nom, d.apporteur.tel) === cle);
      l.ids = siennes.map((v) => v.id);
      l.idsPoses = sesPoses.map((d) => d.id);
      l.moyenHabituel = moyenHabituelApporteur([...siennes, ...sesPoses]);
      // Le lot payé maintenant décide ; s'il n'y a rien à payer, on montre
      // quand même ce que ses ventes disent (la ligne l'affiche).
      const dues = new Set(l.ventes);
      const lot = siennes.filter((v) => dues.has(v.id));
      const posesDues = new Set(l.poses);
      const lotPoses = sesPoses.filter((d) => posesDues.has(d.id));
      l.moyenClient = moyenDuClientPourApporteur(lot.length || lotPoses.length ? lot : siennes, dettesDeMonEspace, lotPoses.length || lot.length ? lotPoses : sesPoses);
    });
    return Object.values(g).sort((a, b) => b.due - a.due);
  })();

  const totalExtDu = apporteursExt.reduce((s, a) => s + a.due, 0);

  // ---- COMMISSIONS D'ÉQUIPE (les chefs touchent un % sur leurs filleuls) ----
  const chefs = utilisateursDeLEspace(db, profile).filter((u) => u.actif !== false && estChefEquipe(db, u) && filleulsDe(db, u).length > 0)
    .map((u) => {
      const tauxEq = Number(u.taux_equipe ?? TAUX_EQUIPE_DEFAUT);
      let due = 0, versees = 0, gelee = 0, ventesDues = [];
      const partParVente = {}; // id de vente → part exacte du chef, inscrite au paiement
      filleulsDe(db, u).forEach((fu) => {
        const tu = Number(fu.taux_commission || 0);
        // ⚠ Même défaut que la commission individuelle : la part du chef sur
        // une vente encore GELÉE (installation non réceptionnée) vaut 0, mais
        // la vente partait quand même dans ventesDues — donc tamponnée
        // « payée » alors que le chef n'avait rien touché. À la réception, sa
        // part se débloquait sur une vente déjà close : perdue.
        // 💰 Ce qui reste à payer (dû, gelé) sur TOUTES ses ventes ; le « déjà
        // payé » sur celles de la période (13/11/2026, « a »).
        const r = repartirCommissionEquipe(ventesDe(fu.nom), tu, tauxEq, db);
        const rPeriode = repartirCommissionEquipe(
          ventesDe(fu.nom).filter((v) => inP(v.date, debut, fin)), tu, tauxEq, db);
        due += r.due; versees += rPeriode.versees; gelee += r.gelee;
        ventesDues.push(...r.idsAPayer);
        Object.assign(partParVente, r.partParVente);
      });
      return { u, tauxEq, nbFilleuls: filleulsDe(db, u).length, due, versees, gelee, ventesDues, partParVente };
    })
    .filter((c) => c.due > 0 || c.versees > 0 || c.gelee > 0);

  const totalEquipeDu = chefs.reduce((s, c) => s + c.due, 0);

  // ---- 🧾 L'HISTORIQUE DES PAIEMENTS (Timo, 13/11/2026, « A c, B b, C oui ») ----
  // Commissions (sur ventes, d'équipe, apporteurs, parrains) ET primes
  // d'installation, relues dans les paiements déjà enregistrés
  // (lib/historiqueCommissions.js). ⚠ LE MUR : les listes passent DÉJÀ
  // filtrées par l'espace regardé. L'administrateur, le responsable
  // commercial et le gérant voient tout ; un chef d'équipe, les siens et ceux
  // de ses recrues. Il suit la période de l'écran.
  const personnesDeMonEspace = utilisateursDeLEspace(db, profile);
  const moiDansLEspace = personnesDeMonEspace.find((u) => u.id === profile.id) || profile;
  const clesVisibles = voitTousLesPaiements(profile) ? null : clesDuChef(moiDansLEspace, filleulsDe(db, moiDansLEspace));
  const periodeH = periodeHistorique(periode, debut, fin);
  const paiementsVisibles = filtrerPaiements(paiementsDeCommission({
    depenses: (db.depenses || []).filter(filtreEspaceAffichage(db, profile)),
    ventes: ventesDeMonEspace, dettes: dettesDeMonEspace,
    chantiers: chantiersDeLEspaceRegarde(db, profile), personnes: personnesDeMonEspace,
  }), { du: debut, au: fin, cles: clesVisibles });
  // 📄 Le relevé d'UNE personne (« C oui ») : le bouton n'existe que si elle a
  // un paiement sur la période — et seulement pour qui peut le lire.
  const aDesPaiements = (cle) => paiementsVisibles.some((p) => p.cle === cle);
  const releve = (cle) => telechargerHistorique({ paiements: paiementsVisibles, cle, periode: periodeH, formation: regardeFormation });
  const boutonReleve = (cle) => aDesPaiements(cle) && (
    <BoutonGeste icone="📄" nom="Relevé" onClick={() => releve(cle)} titre={`📄 Relevé de ses paiements (PDF) — ${periodeH.libelle}`} data-releve-personne={cle} />
  );

  const payerCommissionEquipe = async (c) => {
    if (bloquerSiLecture(db, profile)) return;
    if (!aDroit(db, profile, "act_commission")) { uAlert("Payer une commission : ce pouvoir vous a été retiré (🔐 Pouvoirs)."); return; }
    if (c.due <= 0) { uAlert("Aucune commission d'équipe en attente pour " + c.u.nom + "."); return; }
    const moyen = await demanderMoyenPaiement(`pour ${c.u.nom}`, "Espèces", "Moyen de paiement", c.u);
    if (moyen === null) return;
    const src = await choisirSourcePaiementG(db, c.u, `Commission d'équipe de ${fmt(c.due)} à ${c.u.nom}`, profile, moyen, c.due);
    if (src === null) return;
    const bq = src.boutique;
    if (!await uConfirm(`Payer ${fmt(c.due)} de commission d'équipe à ${c.u.nom} ?\n\n${c.tauxEq} % sur les commissions de ses ${c.nbFilleuls} recrue(s).\nSortie : ${src.libelle} — ${fmt(c.due)}`)) return;
    if (dejaReglees(new Set(c.ventesDues), (v) => v.override_payee)) return;
    const ids = new Set(c.ventesDues);
    const dep = nouvelleDepense(profile, {
      boutique: bq, categorie: "Commissions",
      description: `Commission d'équipe — ${c.u.nom} (${c.tauxEq} % sur ${c.nbFilleuls} recrue(s))`,
      montant: c.due, moyen, auto: "commission_equipe", user_id: c.u.id,
      ...mentionVirement(c.u, moyen),
      ...src.champs,
    });
    const next = {
      ...db,
      ventes: db.ventes.map((v) => (ids.has(v.id)
        // On inscrit la part réellement versée : « Déjà payé » la relira au
        // lieu de la recalculer avec le taux du moment.
        ? { ...v, override_payee: true, override_dep: dep.id, override_montant: c.partParVente[v.id] ?? 0 }
        : v)),
      depenses: [dep, ...db.depenses],
      messages: [
        nouveauMessage(profile, { a_id: c.u.id, vers: versEcran("commission"),
          texte: `💰 Votre commission d'équipe vous a été payée : ${fmt(c.due)} (${normPaiement(moyen)}) — ${c.tauxEq} % sur les commissions de vos ${c.nbFilleuls} recrue(s). Retrouvez le détail dans « Ma commission ».` }),
        ...(src.notifier ? messagesNotifPaiementCommission(db, profile, src.notifier, c.u.nom, c.due) : []),
        ...(db.messages || []),
      ],
    };
    save(next, `Commission d'équipe payée à ${c.u.nom} : ${fmt(c.due)}`);
    // 📲 L'avis WhatsApp du numéro BMI (13/11/2026, « A a, B texte ok »), APRÈS l'enregistrement.
    const avis = [await envoyerAvisCommissionPayee({ db: next, save, profile, depense: dep, formation: regardeFormation }), await envoyerAvisSortieARemettre({ db: next, save, profile, depense: dep, formation: regardeFormation })].filter(Boolean).join("\n\n");
    uAlert(`✅ ${fmt(c.due)} payés à ${c.u.nom}. Sortie : ${src.libelle}.${avis ? `\n\n${avis}` : ""}`);
  };

  // Nombre de CLIENTS DISTINCTS apportés depuis toujours (pas seulement sur la période)
  const clientsApportes = (a) => {
    const clients = new Set();
    [...ventesDeMonEspace, ...posesDeMonEspace.map((x) => x.dette)].filter((v) => v.apporteur && v.apporteur.nom === a.nom && (v.apporteur.tel || "") === a.tel)
      .forEach((v) => clients.add(((v.client || "") + "|" + (v.tel || "")).trim().toLowerCase()));
    clients.delete("|");
    return clients.size;
  };
  // ⚠ `u.nom` est l'IDENTIFIANT de connexion (« KOFFI »), pas le nom complet
  // de l'apporteur (« KOFFI MENSAH ») : la comparaison ne trouvait donc
  // jamais rien, même juste après une promotion. Le badge « Déjà commercial »
  // ne s'affichait pas, le bouton « Promouvoir » restait, et la même personne
  // pouvait recevoir deux comptes. On compare aussi le nom complet (que la
  // promotion enregistre justement dans nom_complet) et le téléphone.
  const memeTexte = (a, b) => {
    const n = (s) => String(s || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ");
    return !!n(a) && n(a) === n(b);
  };
  const memeTel = (a, b) => {
    const n = (s) => String(s || "").replace(/\D/g, "");
    return n(a).length >= 6 && n(a) === n(b);
  };
  const dejaUtilisateur = (a) => db.users.some((u) =>
    memeTexte(u.nom, a.nom) || memeTexte(u.nom_complet, a.nom) || memeTel(u.tel, a.tel));

  // Promotion : l'apporteur externe devient un COMMERCIAL avec son propre compte
  const promouvoir = async (a) => {
    if (bloquerSiLecture(db, profile)) return;
    // Deuxième garde-fou : le bouton est déjà masqué quand la personne a un
    // compte, mais un écran resté ouvert peut être en retard sur les données.
    if (dejaUtilisateur(a)) { uAlert(`${a.nom} a déjà un compte dans l'application.\n\nInutile de le promouvoir une seconde fois : cela créerait un doublon, avec deux identifiants pour la même personne.`); return; }
    const n = clientsApportes(a);
    const identifiant = await uPrompt(
      `🎖 ${a.nom} a apporté ${n} client(s).\n\nLe promouvoir COMMERCIAL : il aura son propre compte, ses prospects, ses commandes et son onglet « Ma commission ».\n\nIdentifiant de connexion :`,
      a.nom.trim().toUpperCase().split(" ")[0]
    );
    if (identifiant === null) return;
    const nom = identifiant.trim().toUpperCase();
    if (!nom) { uAlert("Identifiant obligatoire."); return; }
    if (db.users.some((u) => u.nom.toUpperCase() === nom)) { uAlert("Cet identifiant existe déjà."); return; }
    const pwd = await uPrompt("Mot de passe provisoire (6 caractères minimum) :", "");
    if (pwd === null) return;
    if (String(pwd).length < 6) { uAlert("Mot de passe trop court (6 caractères minimum)."); return; }
    const tx = await uPrompt("Taux de commission (%) :", String(a.taux || 5));
    if (tx === null) return;
    const taux = Math.max(0, Math.min(100, Number(tx) || 0));
    if (!await uConfirm(`Créer le compte COMMERCIAL « ${nom} » pour ${a.nom} avec ${taux} % de commission ?`)) return;
    const nouvel = {
      id: uid(), nom, ...await definirMotDePasse(String(pwd)), role: "commercial", boutique: null, actif: true,
      taux_commission: taux, nom_complet: a.nom, tel: a.tel || "", promu_de: "apporteur_externe", date_promotion: today()
    };
    save({
      ...db,
      users: [...db.users, nouvel],
      commerciaux: [...(db.commerciaux || []), { id: uid(), nom, tel: a.tel || "", actif: true, ...marqueEspace(db, profile) }]
    }, `🎖 ${a.nom} promu COMMERCIAL (${n} clients apportés) — compte « ${nom} », commission ${taux} %`);
    uAlert(`🎖 ${a.nom} est désormais Commercial !\n\nIdentifiant : ${nom}\nMot de passe : ${pwd}\n\nDemandez-lui de le changer à la première connexion.`);
  };

  const payerApporteur = async (a) => {
    if (bloquerSiLecture(db, profile)) return;
    if (!aDroit(db, profile, "act_commission")) { uAlert("Payer une commission : ce pouvoir vous a été retiré (🔐 Pouvoirs)."); return; }
    if (a.due <= 0) { uAlert("Aucune commission en attente pour " + a.nom + "."); return; }
    // ⚠ Timo, 21/09/2026 : « Sa devrai être automatique... Moyen utilisé avec
    // le client, automatiquement utilisé pour payer l'apporteur externe... Au
    // cas où on veux changer, on clique sur moyen ». Donc : le choix explicite
    // (✏️ Moyen) d'abord, sinon le moyen du CLIENT, et on ne demande que si
    // les ventes ne savent rien dire (anciennes lignes sans moyen).
    const moyen = a.moyenHabituel || a.moyenClient || await demanderMoyenPaiement(`pour ${a.nom}`);
    if (moyen === null) return;
    const src = await choisirSourcePaiementG(db, {}, `Commission de ${fmt(a.due)} à l'apporteur ${a.nom}`, profile, moyen, a.due);
    if (src === null) return;
    const bq = src.boutique;
    // ⚠ On ne pose plus la question — la confirmation NOMME donc le moyen ET
    // D'OÙ IL VIENT : ne pas demander n'est pas la même chose que ne pas dire.
    // De l'argent ne part jamais sur une hypothèse tue.
    const origineMoyen = a.moyenHabituel ? " — son moyen retenu (✏️ Moyen pour en changer)"
      : a.moyenClient ? " — le moyen par lequel le client a payé (✏️ Moyen pour en changer)" : "";
    if (!await uConfirm(`Payer ${fmt(a.due)} de commission à ${a.nom}${a.tel ? ` (${a.tel})` : ""} ?\n\n💳 Moyen : ${moyen}${origineMoyen}\n\n${a.ventes.length} vente(s)${a.poses.length ? ` et ${a.poses.length} pose(s) seule(s)` : ""} concernée(s).\nSortie : ${src.libelle} — ${fmt(a.due)}.`)) return;
    if (dejaReglees(new Set(a.ventes), (v) => v.apporteur?.payee)) return;
    const idsPoses = new Set(a.poses);
    // La même garde pour les dettes de pose : réglées ailleurs entre-temps, rien ne part.
    if ((db.dettes || []).some((d) => idsPoses.has(d.id) && d.apporteur?.payee)) {
      uAlert("⚠ Une de ces poses vient d'être réglée par quelqu'un d'autre (autre appareil).\n\nRien n'a été enregistré — la caisse n'a pas été débitée deux fois. Rouvrez l'écran : les montants se sont mis à jour.");
      return;
    }
    const ids = new Set(a.ventes);
    const dep = nouvelleDepense(profile, {
      boutique: bq, categorie: "Commissions",
      description: `Commission apporteur externe — ${a.nom}${a.tel ? ` (${a.tel})` : ""}`,
      montant: a.due, moyen, auto: "commission_ext",
      ...src.champs,
    });
    const next = {
      ...db,
      // ⚠ LE PAIEMENT N'ÉCRIT PLUS DE MOYEN RETENU (21/09/2026) : il figerait
      // le moyen du jour pour toujours, et la déduction depuis le client ne
      // servirait jamais deux fois. Seul ✏️ Moyen écrit un choix explicite.
      ventes: db.ventes.map((v) => (ids.has(v.id) ? { ...v, apporteur: { ...v.apporteur, payee: true, date_paiement: today(), par: profile.nom, dep_id: dep.id } } : v)),
      dettes: (db.dettes || []).map((d) => (idsPoses.has(d.id) ? { ...d, apporteur: { ...d.apporteur, payee: true, date_paiement: today(), par: profile.nom, dep_id: dep.id } } : d)),
      depenses: [dep, ...db.depenses],
      messages: [...(src.notifier ? messagesNotifPaiementCommission(db, profile, src.notifier, a.nom, a.due) : []), ...(db.messages || [])],
    };
    save(next, `Commission de ${fmt(a.due)} payée à l'apporteur externe ${a.nom}`);
    // 📲 L'avis WhatsApp du numéro BMI (13/11/2026, « A a ») : l'apporteur
    // externe et le parrain n'avaient AUCUN message de leur paiement.
    const avis = [await envoyerAvisCommissionPayee({ db: next, save, profile, depense: dep, formation: regardeFormation }), await envoyerAvisSortieARemettre({ db: next, save, profile, depense: dep, formation: regardeFormation })].filter(Boolean).join("\n\n");
    uAlert(`✅ ${fmt(a.due)} payés à ${a.nom}. Dépense enregistrée — sortie : ${src.libelle}.${avis ? `\n\n${avis}` : ""}`);
  };

  // ✏️ Changer le moyen d'un apporteur — la SEULE porte pour sortir du moyen
  // du client, puisque le paiement ne demande rien. Même droit que payer.
  // ⚠ Sans elle, un moyen déduit serait devenu subi : une règle qu'on ne peut
  // pas défaire n'est pas une règle, c'est un piège.
  const changerMoyenApporteur = async (a) => {
    if (bloquerSiLecture(db, profile)) return;
    if (!aDroit(db, profile, "act_commission")) { uAlert("Seule une personne autorisée à payer les commissions peut changer le moyen de paiement d'un apporteur."); return; }
    const m = await demanderMoyenPaiement(`pour ${a.nom}`, a.moyenHabituel || a.moyenClient || "Espèces");
    if (m === null) return;
    save({ ...db, ventes: poserMoyenApporteur(db.ventes, a.ids, m), dettes: poserMoyenApporteur(db.dettes, a.idsPoses, m) },
      `Moyen de paiement de l'apporteur ${a.nom}${a.tel ? ` (${a.tel})` : ""} : ${m}`);
    uAlert(`${a.nom} sera payé par ${m}. La question ne sera plus posée.`);
  };

  // Assigner une tâche à un agent (stockée dans sa fiche : visible dans son onglet ✅ Mes tâches)
  const assignerTache = async (st) => {
    if (bloquerSiLecture(db, profile)) return;
    if (refuserSaufTaches(db, profile, "Assigner une tâche")) return;
    const titre = await uPrompt(`Tâche à assigner à ${st.u.nom} :`, "");
    if (titre === null) return;
    if (!titre.trim()) { uAlert("Le titre de la tâche est obligatoire."); return; }
    const detail = await uPrompt("Détails (facultatif) :", "");
    if (detail === null) return;
    const ech = await demanderDate("Échéance", "", true);
    if (ech === null) return;
    const tache = { id: uid(), titre: titre.trim(), detail: detail.trim(), echeance: ech.trim() || null, statut: "a_faire", par: profile.nom, date: today() };
    save({ ...db, users: db.users.map((x) => (x.id === st.u.id ? { ...x, taches: [...(x.taches || []), tache] } : x)) },
      `Tâche assignée à ${st.u.nom} : ${titre.trim()}`);
    // 📲 L'avis WhatsApp du numéro BMI (14/10/2026, « A c, B b, C b »).
    const avis = await envoyerAvisTache({ db, save, profile, membre: st.u, tache });
    uAlert(`✅ Tâche assignée à ${st.u.nom}.${avis ? `\n\n${avis}` : ""}`);
  };

  // ⚠ AUDIT DU 29/08/2026 — LE DOUBLE PAIEMENT SIMULTANÉ. Entre l'ouverture
  // des questions (moyen, boutique, confirmation) et la validation, une
  // synchronisation peut ramener le MÊME paiement fait par quelqu'un d'autre
  // depuis un autre appareil. Sans seconde lecture, la dépense partait une
  // deuxième fois. Même précaution que validerPaiementPrime (Clients
  // installés), qui l'avait depuis le début — elle manquait ici.
  // On refuse EN ENTIER dès qu'une seule vente est déjà réglée : payer un
  // sous-ensemble avec le montant annoncé pour le tout serait pire.
  const dejaReglees = (ids, dejaFait) => {
    const touchees = db.ventes.filter((v) => ids.has(v.id) && dejaFait(v));
    if (!touchees.length) return false;
    uAlert(`⚠ ${touchees.length} de ces vente(s) viennent d'être réglées par quelqu'un d'autre (autre appareil).\n\nRien n'a été enregistré — la caisse n'a pas été débitée deux fois. Rouvrez l'écran : les montants se sont mis à jour.`);
    return true;
  };

  const payerCommission = async (st) => {
    if (bloquerSiLecture(db, profile)) return;
    if (!aDroit(db, profile, "act_commission")) { uAlert("Payer une commission : ce pouvoir vous a été retiré (🔐 Pouvoirs)."); return; }
    if (st.commissionDue === 0) { uAlert("Aucune commission à payer pour " + st.u.nom + "."); return; }
    const moyen = await demanderMoyenPaiement(`pour ${st.u.nom}`, "Espèces", "Moyen de paiement", st.u);
    if (moyen === null) return;
    const src = await choisirSourcePaiementG(db, st.u, `Commission de ${fmt(st.commissionDue)} à ${st.u.nom}`, profile, moyen, st.commissionDue);
    if (src === null) return;
    const bq = src.boutique;
    if (!await uConfirm(`Payer la commission de ${st.u.nom} ?\n\nMontant : ${fmt(st.commissionDue)} — ${st.idsAPayer.length} vente(s) au taux de ${st.u.taux_commission ?? 0} % (rabais éventuels déduits).\n\nSortie : ${src.libelle} — ${fmt(st.commissionDue)}\nElle sera enregistrée en dépense « Commissions ».\n\nCes ventes ne seront plus comptées (action définitive).` +
      (st.nbReception > 0 ? `\n\n⏳ ${st.nbReception} vente(s) attendent la réception de l'installation (${fmt(st.geleReception)}) : elles ne sont PAS payées aujourd'hui.` : "") +
      (st.nbPaiement > 0 ? `\n\n💰 ${st.nbPaiement} vente(s) sont réceptionnées mais le client n'a pas fini de payer — il doit encore ${fmt(st.resteClients)}. Ces ${fmt(st.gelePaiement)} deviendront dus d'eux-mêmes dès que la dette sera soldée.` : ""))) return;
    if (dejaReglees(new Set(st.idsAPayer), (v) => v.commission_payee)) return;
    // ⚠ On ne tamponne QUE les ventes réellement payées (st.idsAPayer, la même
    // liste que celle qui a servi à calculer le montant). Auparavant on
    // prenait toutes les ventes non payées de la période, y compris celles
    // dont la commission était gelée jusqu'à la réception : elles étaient
    // marquées « payée » sans qu'un franc ne soit versé, et la commission
    // était perdue pour toujours une fois l'installation réceptionnée.
    const ids = new Set(st.idsAPayer);
    const tauxU = Number(st.u.taux_commission || 0);
    const dep = nouvelleDepense(profile, {
      boutique: bq, categorie: "Commissions",
      description: `Commission — ${st.u.nom} (${ids.size} vente(s))`,
      montant: st.commissionDue, moyen, auto: "commission", user_id: st.u.id,
      ...src.champs,
    });
    const next = {
      ...db,
      ventes: db.ventes.map((v) => (ids.has(v.id)
        ? { ...v, commission_payee: true, commission_dep: dep.id, commission_montant: commissionVente(v, tauxU, db) }
        : v)),
      depenses: [dep, ...db.depenses],
      messages: [
        // Le bénéficiaire est prévenu DIRECTEMENT — sans ce message, le
        // paiement n'apparaissait que dans la caisse, jamais chez lui.
        nouveauMessage(profile, { a_id: st.u.id, vers: versEcran("commission"),
          texte: `💰 Votre commission vous a été payée : ${fmt(st.commissionDue)} (${normPaiement(moyen)}) — ${ids.size} vente(s). Retrouvez le détail dans « Ma commission ».` }),
        ...(src.notifier ? messagesNotifPaiementCommission(db, profile, src.notifier, st.u.nom, st.commissionDue) : []),
        ...(db.messages || []),
      ],
    };
    save(next, `Commission payée à ${st.u.nom} : ${fmt(st.commissionDue)} (validée par ${profile.nom})`);
    // 📲 L'avis WhatsApp du numéro BMI (13/11/2026, « A a, B texte ok »), APRÈS l'enregistrement.
    const avis = [await envoyerAvisCommissionPayee({ db: next, save, profile, depense: dep, formation: regardeFormation }), await envoyerAvisSortieARemettre({ db: next, save, profile, depense: dep, formation: regardeFormation })].filter(Boolean).join("\n\n");
    uAlert(`✅ ${fmt(st.commissionDue)} payés à ${st.u.nom}. Dépense « Commissions » enregistrée — sortie : ${src.libelle}.${avis ? `\n\n${avis}` : ""}`);
  };

  // ---- VALIDATION DES TÂCHES ----
  // Les tâches déclarées terminées par les membres attendent ici : on valide,
  // ou on rouvre avec un motif (le membre le verra en rouge dans Mes tâches).
  const aValider = tachesAValider(db, profile);
  const [membreTaches, setMembreTaches] = useState(null); // fiche dont on affiche l'historique des tâches
  // Ce qu'on ouvre se voit (29/09/2026) : les tâches s'affichent en haut de l'écran.
  const refTaches = useMontrerALOuverture(membreTaches);
  // 🔔 Une notification cliquée (16/10/2026) : les tâches de CE membre — s'il
  // est de mon équipe (la liste déjà filtrée), jamais quelqu'un d'autre.
  useCible(cible, "equipe", (c) => { if (c.membre && equipe.some((u) => u.id === c.membre)) setMembreTaches(c.membre); });

  const validerTache = async (tv) => {
    if (bloquerSiLecture(db, profile)) return;
    if (refuserSaufTaches(db, profile, "Valider une tâche")) return;
    if (!await uConfirm(`Valider la tâche « ${tv.titre} » de ${tv.membre.nom} ?${tv.photo ? "" : "\n\n⚠ Aucune photo de preuve n'a été jointe."}`)) return;
    save({ ...db, users: db.users.map((x) => (x.id === tv.membre.id ? { ...x, taches: (x.taches || []).map((y) => (y.id === tv.id ? { ...y, statut: "validee", valide_par: profile.nom, date_validation: today() } : y)) } : x)) },
      `Tâche de ${tv.membre.nom} validée par ${profile.nom} : ${tv.titre}`);
    const avis = await envoyerAvisTache({ db, save, profile, membre: tv.membre, tache: { ...tv, valide_par: profile.nom }, valide: true });
    if (avis) uAlert(avis);
  };

  const rouvrirTache = async (tv) => {
    if (bloquerSiLecture(db, profile)) return;
    if (refuserSaufTaches(db, profile, "Rouvrir une tâche")) return;
    const motif = await uPrompt(`Motif de la réouverture (visible par ${tv.membre.nom}) :`, "");
    if (motif === null) return;
    if (!motif.trim()) { uAlert("Le motif est obligatoire : le membre doit savoir quoi corriger."); return; }
    save({ ...db, users: db.users.map((x) => (x.id === tv.membre.id ? { ...x, taches: (x.taches || []).map((y) => (y.id === tv.id ? { ...y, statut: "a_faire", date_fin: null, commentaire_reouverture: motif.trim() } : y)) } : x)) },
      `Tâche de ${tv.membre.nom} rouverte par ${profile.nom} : ${tv.titre} (${motif.trim()})`);
  };

  // 👑 Les gestes d'un commercial, ÉCRITS EN MOTS sur deux lignes (Suivi / Argent) :
  // le tableau (ordinateur) et la carte (téléphone) appellent la même fonction.
  const gestesCommercial = (st) => (
    <GrilleGestes>
      <LigneGestes nom="Suivi">
        {(st.u.taches || []).length > 0 && <BoutonGeste icone="🗂" nom={`Ses tâches (${(st.u.taches || []).length})`} teinte="gris" onClick={() => setMembreTaches(membreTaches === st.u.id ? null : st.u.id)} titre={`🗂 voir ses tâches (${(st.u.taches || []).length})`} />}
        {ROLES_TACHES.includes(profile.role) && aDroit(db, profile, "act_taches") && <BoutonGeste icone="✅" nom="Assigner une tâche" onClick={() => assignerTache(st)} titre="✅ Tâche — assigner une tâche" />}
      </LigneGestes>
      <LigneGestes nom="Argent">
        {st.commissionDue > 0 && aDroit(db, profile, "act_commission") && <BoutonGeste envoi icone="💵" nom="Payer la commission" teinte="vert" onClick={() => payerCommission(st)} titre="✓ Marquer payé — payer la commission due" />}
        {boutonReleve(cleUtilisateur(st.u.id))}
        {estAdmin && st.nbReglees > 0 && <BoutonGeste icone="↩" nom="Annuler un paiement" teinte="rouge" onClick={() => annulerPaiement(st)} titre="↩ Annuler paiement" />}
      </LigneGestes>
    </GrilleGestes>
  );
  // La commission due d'un commercial et ce qui l'attend (réception, paiement du client) : écrit UNE fois.
  const gelesDe = (st) => (<>
    {st.geleReception > 0 && (
      <div className="text-xs font-semibold text-amber-600 whitespace-nowrap" title="Ventes issues d'un devis : la commission n'est due qu'à la réception de l'installation par le client.">
        ⏳ + {fmt(st.geleReception)} à la réception
      </div>
    )}
    {st.gelePaiement > 0 && (
      <div className="text-xs font-semibold text-orange-700 whitespace-nowrap"
           title={`${st.nbPaiement} vente(s) réceptionnée(s), mais le client n'a pas fini de payer. La commission deviendra due d'elle-même dès que la dette sera soldée.`}>
        💰 + {fmt(st.gelePaiement)} — client doit {fmt(st.resteClients)}
      </div>
    )}
  </>);
  const dueDe = (st) => (<>{fmt(st.commissionDue)}{gelesDe(st)}</>);

  return (
    <div className="space-y-4">
      {(() => {
        const membre = membreTaches && db.users.find((u) => u.id === membreTaches);
        if (!membre) return null;
        const ORDRE = { a_faire: 0, terminee: 1, validee: 2 };
        const liste = [...(membre.taches || [])].sort((a, b) => {
          const oa = ORDRE[a.statut] ?? 0, ob = ORDRE[b.statut] ?? 0;
          if (oa !== ob) return oa - ob;
          return String(b.date || "").localeCompare(String(a.date || ""));
        });
        const BADGE = {
          terminee: <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">⏳ En validation</span>,
          validee: <span className="text-xs font-bold px-2 py-0.5 rounded bg-green-50 text-green-700 border border-green-200 whitespace-nowrap">✅ Validée</span>,
        };
        return (
          <div ref={refTaches} data-panneau="taches"><Panel>
            <div className="flex items-center justify-between mb-3">
              <div className="font-bold">🗂 Tâches de {membre.nom} ({liste.length})</div>
              <button onClick={() => { setMembreTaches(null); revenirSurLaLigne(membre.id); }} className="text-xs font-bold text-slate-500 underline">Fermer</button>
            </div>
            <div className="space-y-2">
              {liste.map((t) => (
                <div key={t.id} data-ligne={t.id} className={`rounded-xl border p-3 flex flex-wrap items-start justify-between gap-2 ${t.statut === "validee" ? "bg-slate-50 border-slate-200" : t.statut === "terminee" ? "bg-amber-50 border-amber-200" : "bg-white border-slate-200"}`}>
                  <div className="min-w-[55%]">
                    <div className={`font-bold text-sm ${t.statut === "validee" ? "text-slate-400 line-through" : "text-slate-800"}`}>{t.titre}</div>
                    {t.detail && <div className="text-xs text-slate-600 mt-0.5">{t.detail}</div>}
                    {t.commentaire_reouverture && t.statut === "a_faire" && (
                      <div className="text-xs font-semibold text-red-700 mt-1">↩ Rouverte : {t.commentaire_reouverture}</div>
                    )}
                    <div className="text-xs text-slate-400 mt-1">
                      Assignée par {t.par} le {dFR(t.date)}
                      {t.echeance ? ` · échéance ${dFR(t.echeance)}` : ""}
                      {t.date_fin ? ` · terminée le ${dFR(t.date_fin)}` : ""}
                      {t.statut === "validee" && t.valide_par ? ` · validée par ${t.valide_par} le ${dFR(t.date_validation)}` : ""}
                    </div>
                    {t.photo && <img src={t.photo} alt="Preuve" className="mt-2 rounded-lg border border-slate-200 max-h-24" />}
                  </div>
                  <div>{BADGE[t.statut] || <span className="text-xs font-bold px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 whitespace-nowrap">🔵 À faire</span>}</div>
                </div>
              ))}
            </div>
          </Panel></div>
        );
      })()}
      {aValider.length > 0 && (
        <Panel>
          <div className="font-bold mb-1 text-amber-800">⏳ Tâches à valider ({aValider.length})</div>
          <div className="text-xs text-slate-500 mb-3">Déclarées terminées par les membres — validez, ou rouvrez avec un motif.</div>
          <div className="space-y-2">
            {aValider.map((tv) => (
              <div key={tv.membre.id + tv.id} className="rounded-xl border border-amber-200 bg-amber-50 p-4 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-[55%]">
                  <div className="font-bold text-slate-800">{tv.titre}</div>
                  <div className="text-xs text-slate-500 mt-1">{tv.membre.nom} · terminée le {dFR(tv.date_fin)}{tv.echeance ? ` · échéance ${dFR(tv.echeance)}` : ""}</div>
                  {tv.detail && <div className="text-sm text-slate-600 mt-1">{tv.detail}</div>}
                  {tv.photo
                    ? <img src={tv.photo} alt="Preuve" className="mt-2 rounded-lg border border-amber-200 max-h-32" />
                    : <div className="text-xs text-amber-700 mt-2">Aucune photo de preuve jointe.</div>}
                </div>
                <div className="flex flex-col gap-2">
                  <button onClick={() => validerTache(tv)} className="px-4 py-2 rounded-lg bg-green-700 text-white text-sm font-bold hover:bg-green-800">✅ Valider</button>
                  <button onClick={() => rouvrirTache(tv)} className="px-4 py-2 rounded-lg bg-white border border-red-300 text-red-700 text-sm font-bold hover:bg-red-50">↩ Rouvrir</button>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}
      {/* 👑 FAÇON CARNET (18/11/2026, aperçu validé par Timo, « Construit, lance ») :
          titre, période et cartes sur UNE zone, la note derrière « ⓘ », les gestes
          écrits en mots, les blocs secondaires repliés. Les chiffres et les règles
          n'ont pas bougé. */}
      <Panel>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="font-bold">👑 Mon équipe — vue d'ensemble</div>
          <div data-rangee-boutons className="flex flex-wrap gap-2">
            {[["mois", "Ce mois"], ["annee", "Cette année"], ["tout", "Depuis le début"]].map(([id, label]) => (
              <button key={id} onClick={() => setPeriode(id)} className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${periode === id ? "bg-sky-800 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{label}</button>
            ))}
          </div>
        </div>
        <div data-note-periode-equipe className="mb-3">
          <NoteDepliable className="text-xs text-slate-500" libelle="Que règle la période ?">
            La période règle le chiffre d'affaires, le nombre de ventes, le « déjà payé » et l'historique des paiements. Les <b>commissions à payer</b> montrent toujours <b>tout ce qui reste dû</b>, quelle que soit la date de la vente.
          </NoteDepliable>
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          <Stat label="Commerciaux actifs" valeur={equipe.length} nature="neutre" />
          <Stat label="CA de l'équipe" valeur={fmt(totalCA)} nature="entree" />
          {/* ⚠ « à payer » : c'est de l'argent que VOUS devez, donc rouge —
              c'était vert jusqu'ici, ce qui laissait croire à un encaissement. */}
          <Stat label="Commissions à payer" valeur={fmt(totalDu)} nature="du" />
        </div>
      </Panel>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4" data-performances>
        <CarteRepliable titre={`Performances par commercial (${stats.length})`}>
        <div className="hidden sm:block overflow-x-auto" data-performances-table>
        <table className="w-full text-sm min-w-[760px]">
          <thead><tr className="text-xs text-slate-500 uppercase">{["Commercial", "Ventes", "Chiffre d'affaires", "Commission due", "Prospects", "Commandes en attente", "Tâches", "Gestes"].map((h, i) => <th key={h || i} className={`text-left px-3 py-2${i === 0 ? ` ${enTeteFige("bg-white")}` : ""}`}>{h}</th>)}</tr></thead>
          <tbody>
            {stats.length === 0 && <tr><td colSpan={8} className="px-4 py-6 text-center text-slate-400">Aucun commercial actif.</td></tr>}
            {stats.map((st, i) => (
              <tr key={st.u.id} data-ligne={st.u.id} className={`border-t border-slate-100 align-top ${classeLigneDepliable(membreTaches === st.u.id, i)}`}>
                <td className={`px-3 py-2 font-semibold min-w-[150px] ${celluleFigee(fondLigneDepliable(membreTaches === st.u.id, i), membreTaches === st.u.id)}`}>{st.u.nom}{st.u.chef_equipe ? " ⭐" : ""}{st.u.role === "technicien" ? " 🔧" : ""}{st.u.role === "technicien_bmi" ? " 🔧 (salarié)" : ""}</td>
                <td className="px-3 py-2 tabular-nums">{st.nbVentes}</td>
                <td className="px-3 py-2 tabular-nums font-bold">{fmt(st.ca)}</td>
                <td className="px-3 py-2 tabular-nums font-bold text-green-700">{dueDe(st)}</td>
                <td className="px-3 py-2 tabular-nums">{st.prospects}</td>
                <td className="px-3 py-2 tabular-nums">{st.commandesAttente}</td>
                <td className="px-3 py-2 tabular-nums whitespace-nowrap">
                  {tachesOuvertes(st.u).length > 0 ? <span className="font-bold text-amber-600">{tachesOuvertes(st.u).length} en cours</span> : <span className="text-slate-400">—</span>}
                </td>
                <CelluleActions>{gestesCommercial(st)}</CelluleActions>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
        <div className="sm:hidden space-y-2" data-performances-cartes>
          {stats.map((st) => (
            <div key={st.u.id} data-ligne={st.u.id} className="rounded-lg border border-slate-200 px-3 py-2">
              <div className="flex items-center justify-between gap-2"><span className="font-semibold text-sm">{st.u.nom}{st.u.chef_equipe ? " ⭐" : ""}{st.u.role === "technicien" ? " 🔧" : ""}{st.u.role === "technicien_bmi" ? " 🔧 (salarié)" : ""}</span><span className="font-bold tabular-nums text-green-700">{fmt(st.commissionDue)}</span></div>
              <div className="text-xs text-slate-500">{st.nbVentes} vente(s) · CA {fmt(st.ca)} · {st.prospects} prospect(s) · {tachesOuvertes(st.u).length > 0 ? `${tachesOuvertes(st.u).length} tâche(s) en cours` : "aucune tâche"}</div>
              {(st.geleReception > 0 || st.gelePaiement > 0) && <div className="mt-1">{gelesDe(st)}</div>}
              <div className="mt-2">{gestesCommercial(st)}</div>
            </div>
          ))}
        </div>
        </CarteRepliable>
      </div>
      {prospection.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto" data-activite-prospection>
          <div className="px-4 py-3 border-b border-slate-200 bg-slate-50">
            <div className="font-bold text-slate-800">🧲 Prospection — {periode === "mois" ? "ce mois" : periode === "annee" ? "cette année" : "depuis le début"}</div>
            <div className="text-xs text-slate-500 mt-0.5">Ce que chacun a fait sur la période. « Objectif du mois », « À relancer » et « Dormants » montrent la situation d'<b>aujourd'hui</b>.</div>
            <div className="text-xs text-slate-600 mt-1" data-objectif-commun>
              🎯 Objectif commun : <b>{objectifCommunRegle > 0 ? `${objectifCommunRegle} prospects enregistrés par mois` : "aucun"}</b>
              {estAdmin && <span className="ml-2"><BoutonGeste icone="✏️" nom="Changer" onClick={reglerObjectifCommun} /></span>}
            </div>
          </div>
          <table className="w-full text-sm min-w-[860px]">
            <thead><tr className="text-xs text-slate-500 uppercase">{["Commercial", "Objectif du mois", "Prospects enregistrés", "Contacts notés", "Visites faites", "Devis établis", "Clients gagnés", "Prospects actifs", "À relancer", "Dormants", ...(estAdmin ? [""] : [])].map((h, i) => <th key={h} className={`text-left px-3 py-2${i === 0 ? ` ${enTeteFige("bg-white")}` : ""}`}>{h}</th>)}</tr></thead>
            <tbody>
              {prospection.map((a, i) => (
                <tr key={a.personne.id} data-prospection-de={a.personne.nom} className={`border-t border-slate-100 ${classeLigneDepliable(false, i)}`}>
                  <td className={`px-3 py-2 font-semibold min-w-[150px] ${celluleFigee(fondLigneDepliable(false, i), false)}`}>{a.personne.nom}{a.personne.chef_equipe ? " ⭐" : ""}</td>
                  <td className="px-3 py-2 tabular-nums whitespace-nowrap" data-objectif-du-mois>
                    {(() => {
                      const o = objectifPour(a.personne);
                      if (!o || !o.objectif) return <span className="text-slate-400">—</span>;
                      return <span className={`font-bold ${o.atteint ? "text-green-700" : "text-slate-800"}`}>{o.fait} / {o.objectif}{o.atteint ? " ✅" : ""}{o.aLui ? <span className="font-normal text-xs text-slate-500"> (à lui)</span> : ""}</span>;
                    })()}
                  </td>
                  <td className="px-3 py-2 tabular-nums font-bold">{a.enregistres}</td>
                  <td className="px-3 py-2 tabular-nums">{a.contacts}</td>
                  <td className="px-3 py-2 tabular-nums">{a.visites}</td>
                  <td className="px-3 py-2 tabular-nums">{a.devis}</td>
                  <td className="px-3 py-2 tabular-nums font-bold text-green-700">{a.acquis}</td>
                  <td className="px-3 py-2 tabular-nums">{a.actifs}</td>
                  <td className={`px-3 py-2 tabular-nums ${a.aRelancer > 0 ? "font-bold text-orange-700" : "text-slate-400"}`}>{a.aRelancer > 0 ? `🔔 ${a.aRelancer}` : "—"}</td>
                  <td className={`px-3 py-2 tabular-nums ${a.dormants > 0 ? "font-bold text-slate-700" : "text-slate-400"}`}>{a.dormants > 0 ? `💤 ${a.dormants}` : "—"}</td>
                  {estAdmin && (
                    <CelluleActions>
                      {ROLES_AVEC_OBJECTIF.includes(a.personne.role) && <BoutonGeste icone="🎯" nom="Objectif" onClick={() => reglerObjectifDe(a.personne)} titre="🎯 Objectif de prospection de cette personne" />}
                    </CelluleActions>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {chefs.length > 0 && (
        <div className="bg-white rounded-xl border border-amber-200 shadow-sm p-4 overflow-x-auto" data-chefs-equipe>
          <CarteRepliable titre="⭐ Chefs d'équipe — commissions sur leurs recrues" ouvertParDefaut={blocsOuverts} tonAttente
            badge={<span className="text-xs font-semibold text-slate-600">· À payer : <b className="text-red-600 tabular-nums">{fmt(totalEquipeDu)}</b></span>}>
          <table className="w-full text-sm min-w-[620px]">
            <thead><tr className="text-xs text-slate-500 uppercase">{["Chef d'équipe", "Recrues", "Taux d'équipe", "Commission due", "Déjà payé", ""].map((h, i) => <th key={h || i} className={`text-left px-3 py-2${i === 0 ? ` ${enTeteFige("bg-white")}` : ""}`}>{h}</th>)}</tr></thead>
            <tbody>
              {chefs.map((c, i) => (
                <tr key={c.u.id} className={`border-t border-slate-100 align-top ${classeLigneDepliable(false, i)}`}>
                  <td className={`px-3 py-2 font-semibold min-w-[150px] ${celluleFigee(fondLigneDepliable(false, i))}`}>{c.u.nom_complet || c.u.nom}</td>
                  <td className="px-3 py-2 tabular-nums">{c.nbFilleuls}</td>
                  <td className="px-3 py-2 tabular-nums">{c.tauxEq} %</td>
                  <td className="px-3 py-2 tabular-nums font-bold text-red-600">{fmt(c.due)}
                    {c.gelee > 0 && (
                      <div className="text-xs font-semibold text-amber-600 whitespace-nowrap" title="Part du chef sur des ventes dont l'installation n'est pas encore réceptionnée.">
                        ⏳ + {fmt(c.gelee)} à la réception
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2 tabular-nums text-green-700">{fmt(c.versees)}</td>
                  <CelluleActions>
                    {c.due > 0 && aDroit(db, profile, "act_commission") && <BoutonGeste envoi icone="💵" nom="Payer" teinte="vert" onClick={() => payerCommissionEquipe(c)} titre="✓ Payer la commission d'équipe" />}
                    {boutonReleve(cleUtilisateur(c.u.id))}
                  </CelluleActions>
                </tr>
              ))}
            </tbody>
          </table>
          </CarteRepliable>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 overflow-x-auto" data-apporteurs-externes>
        <CarteRepliable titre="🤝 Apporteurs externes" ouvertParDefaut={blocsOuverts}
          badge={<span className="text-xs font-semibold text-slate-600">· À payer : <b className="text-red-600 tabular-nums">{fmt(totalExtDu)}</b></span>}>
        {apporteursExt.length === 0 ? (
          <div className="text-sm text-slate-400 text-center py-6">Aucun apporteur externe sur cette période, et aucune commission d'apporteur à payer. Renseignez-le au moment de la vente (💰 Ventes → 🤝 Apporteur externe).</div>
        ) : (
          <table className="w-full text-sm min-w-[620px]">
            <thead><tr className="text-xs text-slate-500 uppercase">{["Apporteur", "Téléphone", "Clients apportés", "Ventes", "CA apporté", "Commission due", "Déjà payé", ""].map((h, i) => <th key={h || i} className={`text-left px-3 py-2${i === 0 ? ` ${enTeteFige("bg-white")}` : ""}`}>{h}</th>)}</tr></thead>
            <tbody>
              {apporteursExt.map((a, i) => (
                <tr key={a.nom + a.tel} className={`border-t border-slate-100 align-top ${classeLigneDepliable(false, i)}`}>
                  <td className={`px-3 py-2 font-semibold min-w-[150px] ${celluleFigee(fondLigneDepliable(false, i))}`}>{a.nom}
                    {clientsApportes(a) >= SEUIL_COMMERCIAL && !dejaUtilisateur(a) && <div className="text-xs font-bold text-amber-600">🎖 Éligible commercial</div>}
                    {dejaUtilisateur(a) && <div className="text-xs font-bold text-green-700">✅ Déjà commercial</div>}
                  </td>
                  <td className="px-3 py-2 text-slate-600">{a.tel || "—"}
                    {/* Le moyen par lequel il sera payé se LIT : on ne le demande
                        plus, il doit donc se voir — et on dit D'OÙ il vient. */}
                    <div className="text-xs text-slate-400" data-moyen-apporteur={a.moyenHabituel || a.moyenClient || ""}>💳 {a.moyenHabituel
                      ? `${a.moyenHabituel} (choisi)`
                      : a.moyenClient
                        ? `${a.moyenClient} — comme le client a payé`
                        : "aucun moyen lisible sur ses ventes — il sera demandé au paiement"}</div>
                  </td>
                  <td className="px-3 py-2">
                    <span className={`tabular-nums font-bold ${clientsApportes(a) >= SEUIL_COMMERCIAL ? "text-amber-600" : "text-slate-700"}`}>{clientsApportes(a)}</span>
                    <span className="text-xs text-slate-400"> / {SEUIL_COMMERCIAL}</span>
                  </td>
                  <td className="px-3 py-2 tabular-nums">{a.nb}</td>
                  <td className="px-3 py-2 tabular-nums font-bold">{fmt(a.ca)}</td>
                  <td className="px-3 py-2 tabular-nums font-bold text-red-600">{fmt(a.due)}</td>
                  <td className="px-3 py-2 tabular-nums text-green-700">{fmt(a.payee)}</td>
                  <CelluleActions>
                    {a.due > 0 && aDroit(db, profile, "act_commission") && <BoutonGeste envoi icone="💵" nom="Payer" teinte="vert" onClick={() => payerApporteur(a)} titre="✓ Payer la commission de l'apporteur" />}
                    {aDroit(db, profile, "act_commission") && <BoutonGeste icone="💳" nom="Moyen" onClick={() => changerMoyenApporteur(a)} titre="✏️ Moyen — changer son moyen de paiement habituel" />}
                    {estAdmin && clientsApportes(a) >= SEUIL_COMMERCIAL && !dejaUtilisateur(a) && <BoutonGeste icone="🎖" nom="Promouvoir" teinte="ambre" onClick={() => promouvoir(a)} titre="🎖 Promouvoir commercial" />}
                    {boutonReleve(cleDApporteur(a.nom, a.tel))}
                  </CelluleActions>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        </CarteRepliable>
      </div>

      {/* 🧾 L'historique des paiements (13/11/2026, « A c, B b, C oui ») : la période de l'écran, une personne au choix, le PDF et l'Excel. */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4" data-bloc-historique>
        <CarteRepliable titre="🧾 Historique des paiements de commission" ouvertParDefaut={blocsOuverts}>
          <HistoriquePaiements paiements={paiementsVisibles} periode={periodeH} formation={regardeFormation}
        titre="Paiements de la période" note={clesVisibles ? "Vous voyez vos paiements et ceux de vos recrues." : "Le bouton 📄 sur la ligne d'une personne télécharge son relevé seul."} />
        </CarteRepliable>
      </div>

      {regardeFormation && (
        <div className="rounded-xl border border-violet-200 bg-violet-50 p-3 text-sm text-violet-900">
          🎓 <b>Espace formation.</b> Cet écran ne montre que l'équipe et les chiffres d'entraînement. Les commerciaux, les commissions et les apporteurs de l'entreprise réelle n'y figurent pas.
        </div>
      )}
      <div className="text-xs text-slate-400">Le chiffre d'affaires, les ventes et le « déjà payé » suivent la période choisie ; la commission due compte TOUTES les ventes pas encore réglées, quelle que soit leur date. ⏳ = en attente de la réception de l'installation ; 💰 = réceptionnée, mais le client n'a pas fini de payer (règle : un franc ne sort pas de la caisse avant d'y être entré). 🔧 = technicien, ⭐ = chef d'équipe. Le paiement d'un apporteur externe est enregistré en dépense.</div>
    </div>
  );
}
