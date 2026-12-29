// ============================================================
// screens/Dettes.jsx — Dettes clients et réservations prépayées.
//
// Extrait de App.jsx (refactorisation) — copié tel quel.
// ============================================================
import { useCible, useCibleBoutique } from "../components/cibleEcran";
import { useFiltrePeriode } from "../components/FiltrePeriode";
import { useState, useEffect, Fragment } from "react";
import { uid, fmt, today, dFR, heureCourte, telDigits, normPaiement, prochainNumeroVente, prochainNumeroDette, dateDeLaDette, ROLES_DATE_DETTE, numeroRecuDette, totalVente, lignesDette, statutDette, FILTRES_STATUT_DETTE, detteDansFiltre } from "../lib/core";
import { PAIEMENTS } from "../lib/constants";
import { critiqueAnnulation, critiqueMotif, construireAnnulation, critiqueRemboursementTardif, construireRemboursementTardif, phraseAnnulation, critiqueFicheDette, modifierFicheDette } from "../lib/annulationReservation";
import { Field, inputCls, btnDark, Badge, Panel, uAlert, uConfirm, uPrompt, usePagination, Pagination, AucuneBoutique, demanderMoyenPaiement, ListeArticles, ARTICLES_VISIBLES, boutonAction, classeLigneDepliable, IconeWhatsApp, enTeteFige, celluleFigee, fondLigneDepliable, CochesEnvoi, FormulaireRepliable, BoutonGeste, LigneGestes, CarteRepliable, NoteDepliable, CelluleActions } from "../components/ui";
import { dernierEnvoiPour } from "../lib/suiviEnvoi";
import { dettesEnCoursDuClient, groupesParClient, totalDuClient, reste as resteDette } from "../lib/dettesClient";
import { imprimerRecu, imprimerRecuVersement, fichierRecuVersement } from "../lib/impression";
import { avecInfoTravaux } from "../lib/travaux";
import { bloquerSiLecture, boutiquesVente, estReservation, resteAPayer, stockActuel, boutiquesVisibles, boutiqueParDefaut, estCompteFormation, espaceDeLaDette, boutiqueRetenue, compteClientPour, refuserSaufAdmin, estAdminPrincipal, boutiqueDuDocument, estNomCaisseChantier, libelleCaisse } from "../lib/calculs";
import { BoutiqueTabs } from "../components/SelecteurBoutique";
import { ChampSuggestions } from "../components/ChampSuggestions";
import { clientsConnus, propositionsClients, propositionsNumeros } from "../lib/clientsConnus";
import { detteEnRetard, joursDeDette, RETARD_DETTE_JOURS } from "../lib/rappels";
import { envoiRappelDettesTotal, texteRappelDettesTotal, envoiRappelDette, texteRappel, traceEnvoi, libelleTrace, envoiRecuReglement, envoiRecuReservation, envoiReservationAnnulee } from "../lib/whatsappModeles";
import { soldeApresAcompte, prochaineEcheance, PLAN_ACCEPTE } from "../lib/reglement";
import { envoyerModele, messagesAvecLigneEnvoi, envoyerRecuSansQuestion } from "../whatsapp";
import { ROLES_VERSEMENT, cleReglement, versementDeReglement, etatVersementOrigine, moyenVersable, versementGeneralQuiEmporte, mentionVersementGeneral, ORIGINE_REGLEMENT, construireVersementOrigine, messagesVersement, libelleDestination, DEST_COMPTABLE, clesReglementsVersesValides, fondsAVerser, critiqueSortieTiroir } from "../lib/versements";
import { mobileParMoyen } from "../lib/constants";
import { ListeCarnet, GestesLigne, GestesDetail, useTelephone } from "../components/ListeCarnet";
import { verserDepuisOrigine, choisirDestination } from "../components/verserOrigine";
import { critiqueSuppressionDette, mettreALaCorbeille, DUREE_CORBEILLE_JOURS } from "../lib/corbeille";

// ============ DETTES ============
export function Dettes({ db, save, profile, detteDeplieeInitiale = null, cible = null, telephoneInitial = false, blocsOuverts = false, parClientInitial = false, clientOuvertInitial = null }) {
  const premiere = boutiqueParDefaut(db, profile, { ecran: "dettes" });
  const [bq, setBq] = useState(profile.boutique || premiere);
  // ⚠ Voir boutiqueRetenue (lib/calculs.js) : la valeur mémorisée peut être
  // vide (écran ouvert pendant la synchronisation d'ouverture) ou désigner
  // une boutique qui n'existe plus (supprimée, ou effacée par une
  // réinitialisation). Dans les deux cas, on repart de la boutique par
  // défaut plutôt que d'afficher un écran figé ou un nom fantôme.
  const boutique = boutiqueRetenue(db, profile, bq, { ecran: "dettes" });
  // 🔔 Une notification cliquée (16/10/2026) : la boutique visée.
  useCibleBoutique(cible, "dettes", setBq, profile);
  const [f, setF] = useState({ client: "", tel: "", motif: "", montant: "", paye: "", moyen: PAIEMENTS[0], date: "" });
  // ➕ Le formulaire « Nouvelle dette client » est fermé d'office (règle commune
  // FormulaireRepliable, 06/10/2026) et se replie après l'enregistrement.
  const [nouvelleOuverte, setNouvelleOuverte] = useState(false);
  // 🧾 25/09/2026 : ce que le reçu WhatsApp automatique est devenu, dit
  // discrètement sous les boutiques (jamais une fenêtre).
  const [noteRecuWa, setNoteRecuWa] = useState("");
  const bqDe = (nom) => (db.boutiques || []).find((b) => b.nom === nom) || {};
  // Timo (13/09/2026) : « appliquer la même règle que dans Ventes pour
  // restructurer les dettes » — UNE dette dépliée à la fois (la suite des
  // articles au clic sur la ligne, un clic sur une autre la déplie directement).
  const [detteDepliee, setDetteDepliee] = useState(detteDeplieeInitiale);
  const [reservationDepliee, setReservationDepliee] = useState(null); // 15/10/2026 // la valeur de départ n'existe que pour le banc
  // 🩶 Les règlements versés à part ET validés (lib/versements.js) : leur ligne se grise.
  const reglementsGrises = clesReglementsVersesValides(db);
  // 📅 Le filtre de période de la liste (Timo, 05/10/2026 : « Toute période »
  // à chaque ouverture) — sur la DATE de la dette.
  const periode = useFiltrePeriode();
  // 📋 Le statut (Timo, 12/10/2026) : « Tout » d'office = en cours et partielles
  // seulement — une dette payée n'est plus une dette ; « Payée » se choisit.
  const [filtreStatut, setFiltreStatut] = useState("Tout");
  // 📱 Sur téléphone, une CARTE par dette (la charte des listes : components/ListeCarnet.jsx).
  const telephone = useTelephone(telephoneInitial);
  const [retardSeul, setRetardSeul] = useState(false);
  // 👤 20/12/2026 : la vue « Par client » (le total de toutes les dettes d'un client) et le client déplié.
  const [parClient, setParClient] = useState(parClientInitial);
  const [clientOuvert, setClientOuvert] = useState(clientOuvertInitial);
  // 🔍 Un résultat de la loupe (05/12/2026) : la dette trouvée est dépliée, sur la bonne page, avec le bon statut.
  const [detteVisee, setDetteVisee] = useState(null);
  useCible(cible, "dettes", (c) => {
    if (!c.ouvrir) return;
    const d = (db.dettes || []).find((x) => x.id === c.ouvrir);
    const reste = d ? Number(d.montant || 0) - Number(d.paye || 0) : 1;
    setRetardSeul(false);
    setFiltreStatut(reste <= 0 ? "Payée" : "Tout");
    setDetteDepliee(c.ouvrir);
    setDetteVisee(c.ouvrir);
  });

  const ajouter = () => {
    if (!f.client || !f.montant) { uAlert("Veuillez saisir le nom du client et le montant."); return; }
    const acompte = Math.max(0, Number(f.paye || 0));
    // 🔒 Timo, 19/11/2026 (deux dettes de 954 500 F « payées » 3 185 000 F, saisies par erreur) :
    // le « Déjà payé » ne dépasse jamais le montant de la dette.
    if (acompte > Number(f.montant)) { uAlert(`Le « Déjà payé » (${fmt(acompte)}) dépasse le montant de la dette (${fmt(Number(f.montant))}) : ce n'est pas cohérent. Corrigez l'un des deux chiffres.`); return; }
    // ⚠ DÉFAUT TROUVÉ EN AUDIT (20/08/2026) : le « Déjà payé » était inscrit
    // sur la dette (champ `paye`) mais SANS ligne de paiement. Or la caisse du
    // jour ne compte que les lignes de paiement (Caisse.jsx). Cet argent était
    // donc bel et bien encaissé et pourtant invisible : la clôture du soir
    // était courte d'autant, sans que rien n'explique l'écart.
    // Le circuit « réservation » du même écran, lui, créait déjà cette ligne —
    // seul ce formulaire l'oubliait.
    // 📅 La date de la dette (gérant, administrateur) : un acompte de 1 F ou plus la ramène à AUJOURD'HUI (sa caisse du jour).
    const dd = dateDeLaDette({ date: f.date, acompte, role: profile.role, jour: today() });
    if (!dd.ok) { uAlert(dd.motif); return; }
    const paiements = acompte > 0 ? [{
      id: uid(), date: today(), heure: heureCourte(),
      montant: acompte, paiement: normPaiement(f.moyen), par: profile.nom,
    }] : [];
    // ⚠ Vague 2, étape 1 : la ligne porte le COMPTE du client quand il en a
    // un (client_user_id, même nom de champ que sur les prospects) — c'est ce
    // qui permettra un jour de ne montrer à chacun que SES dettes.
    save({ ...db, dettes: [{ id: uid(), client_user_id: compteClientPour(db, f.tel, f.client), numero: prochainNumeroDette(db, boutique, dd.date), date: dd.date, boutique, client: f.client, tel: f.tel, motif: f.motif, montant: Number(f.montant), paye: acompte, paiements, par: profile.nom }, ...db.dettes] }, `Nouvelle dette ${f.client} (${fmt(Number(f.montant))}) — ${boutique}${dd.date !== today() ? ` — datée du ${dFR(dd.date)}` : ""}${acompte > 0 ? ` — acompte ${fmt(acompte)} (${normPaiement(f.moyen)})` : ""}`);
    setF({ client: "", tel: "", motif: "", montant: "", paye: "", moyen: PAIEMENTS[0], date: "" });
    setNouvelleOuverte(false);
    uAlert("Dette enregistrée avec succès !");
  };

  const encaisser = async (d) => {
    if (bloquerSiLecture(db, profile)) return;
    const reste = resteAPayer(d);
    const s = await uPrompt(`Montant reçu de ${d.client} (F) — reste dû : ${fmt(reste)}`, String(reste || ""));
    const m = Number(s);
    if (!s || isNaN(m) || m <= 0) return;
    if (m > reste) { uAlert(`Le montant dépasse le reste dû (${fmt(reste)}).`); return; }
    const moyen = await demanderMoyenPaiement();
    if (moyen === null) return;
    const moyenN = normPaiement(moyen);
    const paiement = { id: uid(), date: today(), heure: heureCourte(), montant: m, paiement: moyenN, par: profile.nom };
    const dApres = { ...d, paye: Number(d.paye) + m, paiements: [...(d.paiements || []), paiement] };
    const dbApres = { ...db, dettes: db.dettes.map((x) => (x.id === d.id ? dApres : x)) };
    // 💸 « Où va l'argent ? » (Timo, 09/10/2026, « a oui ») : la caisse de la
    // dette d'abord, sinon remis directement au DG, à la BANQUE ou au
    // comptable — le règlement ET son versement en un seul geste (le bouton 💸
    // du règlement, fait d'un coup). Gérant et administrateur seulement (verser
    // leur est réservé) ; un virement est déjà à la banque, pas de question.
    let verse = null;
    if (ROLES_VERSEMENT.includes(profile.role) && moyenVersable(moyenN)) {
      const mobile = mobileParMoyen(moyenN);
      const dest = await choisirDestination(db, {
        titre: `Où va l'argent ? — ${fmt(m)} de ${d.client}`,
        boutique: d.boutique,
        caisse: mobile ? `Reste sur le compte ${mobile.court} de ${libelleCaisse(d.boutique)}` : `Le tiroir de ${libelleCaisse(d.boutique)}`,
      });
      if (!dest) return;
      if (!dest.caisse) {
        verse = construireVersementOrigine(profile, dbApres, {
          origine: { type: ORIGINE_REGLEMENT, reglement: paiement.id, dette_id: d.id, numero: d.numero || "", client: d.client || "" },
          boutique: d.boutique, montant: m, source: moyenN, destination: dest.destination, banque: dest.banque, bordereau: dest.bordereau,
        });
        if (verse.refus) { uAlert(verse.refus); return; }
      }
    }
    const jury = verse?.versement?.destination === DEST_COMPTABLE ? "le comptable" : "le DG";
    if (!await uConfirm(`Confirmer le versement de ${fmt(m)} de ${d.client} ?${verse ? `\n\n💸 Remis directement → ${libelleDestination(verse.versement)} : il n'entre pas dans le tiroir, et attend la validation par ${jury}.` : ""}`)) return;
    save(verse ? {
      ...dbApres,
      depenses: [verse.sortie, ...(verse.entree ? [verse.entree] : []), ...(db.depenses || [])],
      messages: [...messagesVersement(db, profile, verse.sortie), ...(db.messages || [])],
    } : dbApres,
      `${estReservation(d) ? "Versement réservation" : "Paiement dette"} ${fmt(m)} de ${d.client} — ${d.boutique}${verse ? ` — remis directement → ${libelleDestination(verse.versement)} (en attente de validation)` : ""}`);
    uAlert(verse ? `Versement enregistré — remis ${libelleDestination(verse.versement)}, en attente de validation par ${jury}.` : "Versement enregistré !");
    // ⚠ Demande Timo : un reçu sort à CHAQUE versement, reprenant tout
    // l'historique cumulé (pas seulement celui du jour) — et devient
    // automatiquement le reçu DÉFINITIF si ce versement solde la dette.
    imprimerRecuVersement(avecInfoTravaux(db, dApres), bqDe(boutiqueDuDocument(d)), { produits: db.produits });
    // 🧾 Le reçu du versement part du numéro BMI (Timo, 25/09/2026), tout
    // seul. ⚠ Le mur : l'espace de la BOUTIQUE de la dette.
    // Le reçu porte la boutique de la vente ou du devis (son téléphone) ; le
    // mur, l'espace de la caisse où l'argent entre (CHANTIER suit l'espace).
    const bqD = { ...bqDe(boutiqueDuDocument(dApres)), formation: !!bqDe(dApres.boutique).formation || !!bqDe(boutiqueDuDocument(dApres)).formation };
    setNoteRecuWa(await envoyerRecuSansQuestion({
      envoi: envoiRecuReglement({ dette: dApres, versement: paiement, boutique: bqD, fmt, dFR, numeroDe: numeroRecuDette }),
      tel: dApres.tel, nom: dApres.client, espaceFormation: !!bqD.formation, save, profile, ref: { dette_id: dApres.id },
      // 📎 Le reçu du versement avec son PDF d'abord (19/10/2026, « B a ») :
      // le même reçu que celui qui vient de s'imprimer.
      pdf: { numero: numeroRecuDette(dApres), fabriquer: () => fichierRecuVersement(avecInfoTravaux(db, dApres), bqDe(boutiqueDuDocument(d)), db.produits) },
    }));
  };

  // ---- RÉSERVATION PRÉPAYÉE ----
  // Le client paie d'avance, par tranches. Rien ne sort du stock avant la livraison.
  const [res, setRes] = useState({ client: "", tel: "", produit_id: "", qte: "", avance: "", moyen: "Espèces", echeance: "" });
  const [panierRes, setPanierRes] = useState([]);
  // ➕ Le formulaire de réservation est fermé d'office (FormulaireRepliable,
  // 06/10/2026) ; la liste des réservations en cours, elle, reste visible.
  const [reservationOuverte, setReservationOuverte] = useState(false);
  const produitsBoutique = db.produits.filter((p) => p.boutique === boutique);
  const totalRes = panierRes.reduce((s, l) => s + Number(l.qte) * Number(l.pu), 0);

  const ajouterArticleRes = () => {
    const p = db.produits.find((x) => x.id === res.produit_id);
    const q = Number(res.qte);
    if (!p) { uAlert("Choisissez un article."); return; }
    if (!q || q <= 0) { uAlert("Quantité invalide."); return; }
    setPanierRes((b) => [...b, { produit_id: p.id, nom: p.nom, qte: q, pu: Number(p.prix_vente || 0) }]);
    setRes((r) => ({ ...r, produit_id: "", qte: "" }));
  };

  const creerReservation = async () => {
    if (bloquerSiLecture(db, profile)) return;
    if (!res.client.trim()) { uAlert("Indiquez le nom du client."); return; }
    if (!panierRes.length) { uAlert("Ajoutez au moins un article à la réservation."); return; }
    const avance = Number(res.avance || 0);
    if (avance > totalRes) { uAlert("L'avance dépasse le total de la réservation."); return; }
    if (!await uConfirm(`Créer la réservation de ${res.client.trim()} ?\n\nTotal : ${fmt(totalRes)}\nAvance versée : ${fmt(avance)}\nReste à payer : ${fmt(totalRes - avance)}\n\nLa marchandise ne sortira du stock qu'à la livraison.`)) return;
    const r = {
      id: uid(), client_user_id: compteClientPour(db, res.tel, res.client), numero: prochainNumeroDette(db, boutique), type: "prepaye", date: today(), boutique, client: res.client.trim(), tel: res.tel.trim(),
      motif: `Réservation — ${panierRes.length} article(s)`,
      articles: panierRes, montant: totalRes, paye: avance,
      paiements: avance > 0 ? [{ id: uid(), date: today(), heure: heureCourte(), montant: avance, paiement: normPaiement(res.moyen), par: profile.nom }] : [],
      echeance: res.echeance || null, statut: "en_cours", par: profile.nom,
    };
    save({ ...db, dettes: [r, ...db.dettes] }, `Réservation prépayée ${res.client.trim()} (${fmt(totalRes)}) — ${boutique}`);
    // 🧾 Le reçu de la réservation part du numéro BMI (25/09/2026). Son avance
    // est dedans : pas de reçu de versement en plus.
    const bqR = bqDe(r.boutique);
    envoyerRecuSansQuestion({
      envoi: envoiRecuReservation({ reservation: r, boutique: bqR, fmt, dFR, numeroDe: numeroRecuDette }),
      tel: r.tel, nom: r.client, espaceFormation: !!bqR.formation, save, profile, ref: { dette_id: r.id },
      pdf: { numero: numeroRecuDette(r), fabriquer: () => fichierRecuVersement(r, bqR, db.produits) },
    }).then(setNoteRecuWa);
    setPanierRes([]);
    setRes({ client: "", tel: "", produit_id: "", qte: "", avance: "", moyen: "Espèces", echeance: "" });
    setReservationOuverte(false);
    uAlert("✅ Réservation créée.");
  };

  // Livraison : c'est SEULEMENT ici que le stock sort et que la vente est créée.
  // ⚠ Décision Timo : une réservation, c'est le client qui paie AVANT
  // d'emporter — elle ne devrait normalement être livrée qu'une fois soldée.
  // S'il faut livrer avant que ce soit soldé (le client insiste), ce n'est
  // plus une réservation : elle BASCULE en dette classique — quitte
  // définitivement la liste des réservations, réapparaît dans "Dettes" avec
  // tout son historique de versements conservé (relançable comme une dette
  // normale). Le CA, lui, NE CHANGE PAS : une dette classique compte déjà sa
  // valeur totale au CA dès la livraison (comportement existant, partout
  // ailleurs dans l'app) — la bascule aligne juste le CLASSEMENT de la
  // fiche sur ce qui se passe réellement, elle ne touche à aucun calcul.
  const livrer = async (r) => {
    if (bloquerSiLecture(db, profile)) return;
    const reste = resteAPayer(r);
    const basculeEnDette = reste > 0;
    if (basculeEnDette && !await uConfirm(`⚠ ${r.client} n'a pas tout payé : il reste ${fmt(reste)}.\n\nCe n'est plus une réservation prépayée si elle est livrée maintenant — elle va devenir une DETTE CLASSIQUE (elle quittera la liste des réservations pour rejoindre "Dettes", avec son historique de versements conservé). Continuer ?`)) return;
    const manquants = (r.articles || []).filter((l) => {
      const p = db.produits.find((x) => x.id === l.produit_id);
      return !p || stockActuel(db, p) < Number(l.qte);
    });
    if (manquants.length) { uAlert(`Stock insuffisant pour :\n${manquants.map((m) => m.nom).join("\n")}\n\nRavitaillez la boutique avant de livrer.`); return; }
    if (!await uConfirm(`Livrer la réservation de ${r.client} ?\n\n${(r.articles || []).length} article(s), ${fmt(r.montant)}\n\nLe stock sera déduit et la vente enregistrée.`)) return;
    const vente = {
      // 2.99.44 (Lot C) : cette vente n'avait AUCUN numéro (le reçu affichait
      // un numéro de secours dérivé de l'id) — elle entre maintenant dans la
      // même numérotation séquentielle que les ventes normales.
      id: uid(), client_user_id: r.client_user_id ?? compteClientPour(db, r.tel, r.client), numero: prochainNumeroVente(db, r.boutique),
      date: today(), heure: heureCourte(), boutique: r.boutique, client: r.client, tel: r.tel,
      // ⚠ VRAI BUG trouvé par Timo (préexistant, pas introduit par les
      // réservations créées depuis Ventes.jsx) : les articles d'une
      // réservation portent un champ `nom` (voir creerReservation ci-dessus),
      // alors que tout le reste de l'app — dont le reçu imprimé — attend
      // `article`. Résultat : la description restait VIDE sur le reçu de
      // vente émis à la livraison. Corrigé en remappant ici, au seul endroit
      // où une réservation devient une vraie vente.
      articles: (r.articles || []).map((l) => ({ produit_id: l.produit_id, article: l.nom, qte: l.qte, pu: l.pu })),
      // ⚠ Demande Timo : sur le reçu d'une réservation livrée SANS être
      // soldée, il faut voir "Avance versée" et "RESTE À PAYER" — exactement
      // ce que sait déjà faire imprimerRecu() pour toute vente marquée
      // "Crédit (dette)" (voir impression.js). Il suffit donc de la marquer
      // ainsi ici, avec l'avance déjà versée reprise — sans toucher au
      // gabarit d'impression, qui gère déjà ce cas pour les ventes normales.
      remise: 0, paiement: basculeEnDette ? "Crédit (dette)" : "Prépayé", avance: basculeEnDette ? r.paye : 0,
      // ⚠ Repris de la réservation (r.commercial etc.) — pas systématiquement
      // null : sinon un commercial/apporteur choisi lors d'une vente à crédit
      // "non livrée" (Ventes.jsx) perdrait sa commission pour toujours, faute
      // d'avoir jamais été reporté sur la vraie vente créée ici.
      commercial: r.commercial || null, responsable: r.responsable || null,
      rabais: r.rabais || 0, apporteur: r.apporteur || null,
      par: profile.nom, reservation_id: r.id,
    };
    save({
      ...db,
      ventes: [vente, ...db.ventes],
      dettes: basculeEnDette
        // Bascule : la fiche RÉSERVATION disparaît (filter), remplacée par
        // une DETTE CLASSIQUE toute neuve — historique de versements et
        // montant/payé intégralement conservés, seul le classement change.
        ? [
            { id: uid(), client_user_id: r.client_user_id ?? compteClientPour(db, r.tel, r.client), numero: r.numero || prochainNumeroDette(db, r.boutique), date: today(), boutique: r.boutique, client: r.client, tel: r.tel, motif: "Vente livrée avant solde (ex-réservation)", articles: r.articles || [], montant: r.montant, paye: r.paye, paiements: r.paiements || [], par: r.par || profile.nom, vente_id: vente.id, date_livraison: today() },
            ...db.dettes.filter((x) => x.id !== r.id),
          ]
        : db.dettes.map((x) => (x.id === r.id ? { ...x, statut: "livree", date_livraison: today(), vente_id: vente.id } : x)),
    }, basculeEnDette
      ? `Réservation de ${r.client} livrée AVANT solde — basculée en dette classique (${fmt(reste)} restant) — ${r.boutique}`
      : `Livraison de la réservation de ${r.client} (${fmt(r.montant)}) — ${r.boutique}`);
    imprimerRecu(vente, db.boutiques.find((b) => b.nom === r.boutique) || {}, db.produits);
  };

  // ✕ Annuler une réservation (30/11/2026, capture Timo : « annulée, mais l'argent compte
  // toujours dans la recette, et aucune trace dans Dettes »). Cas 1 : l'argent est RENDU
  // au client — une sortie « Remboursement client » (hors charges) l'accompagne ; la
  // réservation reste lisible dans « Réservations annulées ». Réservé au principal quand
  // de l'argent a été versé (la base réserve « Remboursement client » au principal).
  const demanderRemboursement = async (fraiche, titre) => {
    const moyen = await demanderMoyenPaiement(`${titre}\nComment l'argent est-il rendu à ${fraiche.client} ?`, "Espèces", "Argent rendu par");
    if (moyen === null) return null;
    const moyenN = normPaiement(moyen);
    if (moyenN === "Espèces") {
      // On ne rend pas plus que le tiroir ne contient (la règle des reprises et des échanges).
      const p = fondsAVerser(db, fraiche.boutique, totalVente);
      const refusT = critiqueSortieTiroir({ tiroir: p.montant + p.resteFonds, fondsFixe: p.resteFonds, montant: Number(fraiche.paye || 0), geste: "L'argent à rendre", boutique: fraiche.boutique, avecAvance: false });
      if (refusT) { uAlert(`${refusT}\n\nRendez-le par un autre moyen (mobile money, virement), ou plus tard.`); return null; }
    }
    return moyenN;
  };
  const annulerReservation = async (r) => {
    if (bloquerSiLecture(db, profile)) return;
    const fraiche = (db.dettes || []).find((x) => x.id === r.id) || r;
    const refus = critiqueAnnulation(fraiche, { principal: estAdminPrincipal(db, profile) });
    if (refus) { uAlert(refus); return; }
    const paye = Number(fraiche.paye || 0);
    const motif = await uPrompt(`Annuler la réservation de ${fraiche.client} ?${paye > 0 ? `\n\n⚠ ${fmt(paye)} ont déjà été versés : ils seront RENDUS au client (une sortie « Remboursement client » est enregistrée).` : ""}\n\nMotif de l'annulation (obligatoire) :`, "");
    if (motif === null) return;
    const refusMotif = critiqueMotif(motif);
    if (refusMotif) { uAlert(refusMotif); return; }
    let moyen = null;
    if (paye > 0) {
      moyen = await demanderRemboursement(fraiche, `Rendre ${fmt(paye)}`);
      if (moyen === null) return;
      if (!await uConfirm(`Annuler la réservation de ${fraiche.client} et rendre ${fmt(paye)} (${moyen}) ?\n\n• La réservation reste lisible dans « Réservations annulées ».\n• La recette du jour garde l'encaissement ; la sortie « Remboursement client » le compense (ce n'est pas une charge).`)) return;
    }
    const r2 = construireAnnulation(fraiche, profile, { moyen, motif });
    save({ ...db, dettes: db.dettes.map((x) => (x.id === fraiche.id ? r2.dette : x)), ...(r2.depense ? { depenses: [r2.depense, ...(db.depenses || [])] } : {}) }, phraseAnnulation(r2.dette));
    // 📲 Le client est prévenu du numéro BMI (30/11/2026) : sans question ni repli, rien en formation.
    const bqA = bqDe(r2.dette.boutique);
    envoyerRecuSansQuestion({
      envoi: envoiReservationAnnulee({ reservation: r2.dette, boutique: bqA, fmt, numeroDe: numeroRecuDette }),
      tel: r2.dette.tel, nom: r2.dette.client, espaceFormation: !!bqA.formation, save, profile, ref: { dette_id: r2.dette.id },
    }).then(setNoteRecuWa);
  };
  // L'argent d'une réservation annulée AVANT cette règle : le noter comme rendu.
  const noterRemboursementTardif = async (r) => {
    if (bloquerSiLecture(db, profile)) return;
    const fraiche = (db.dettes || []).find((x) => x.id === r.id) || r;
    const refus = critiqueRemboursementTardif(fraiche, { principal: estAdminPrincipal(db, profile) });
    if (refus) { uAlert(refus); return; }
    const moyen = await demanderRemboursement(fraiche, `Noter que ${fmt(fraiche.paye)} ont été rendus`);
    if (moyen === null) return;
    if (!await uConfirm(`Noter ${fmt(fraiche.paye)} rendus à ${fraiche.client} (${moyen}) ?\n\nUne sortie « Remboursement client » est enregistrée aujourd'hui dans la caisse de ${fraiche.boutique}.`)) return;
    const r2 = construireRemboursementTardif(fraiche, profile, { moyen });
    save({ ...db, dettes: db.dettes.map((x) => (x.id === fraiche.id ? r2.dette : x)), depenses: [r2.depense, ...(db.depenses || [])] }, `Remboursement noté — réservation ${fraiche.numero || ""} de ${fraiche.client} : ${fmt(fraiche.paye)} rendus (${moyen})`);    // 📲 Le client est prévenu (30/11/2026, « envoie aussi l'avis quand je note l'argent rendu »).
    const bqT = bqDe(r2.dette.boutique);
    envoyerRecuSansQuestion({
      envoi: envoiReservationAnnulee({ reservation: r2.dette, boutique: bqT, fmt, numeroDe: numeroRecuDette }),
      tel: r2.dette.tel, nom: r2.dette.client, espaceFormation: !!bqT.formation, save, profile, ref: { dette_id: r2.dette.id },
    }).then(setNoteRecuWa);
  };
  // ✏️ Modifier la fiche d'une dette ou d'une réservation : le client, son numéro, le motif.
  // Jamais un montant ni ce qui est versé (de l'argent : la base le garde).
  const modifierFiche = async (d, { avecMotif = true } = {}) => {
    if (bloquerSiLecture(db, profile)) return;
    if (!["admin", "gerant"].includes(profile.role)) { uAlert("🔒 Modifier la fiche d'une dette est réservé au gérant et à l'administrateur."); return; }
    const fraiche = (db.dettes || []).find((x) => x.id === d.id) || d;
    const client = await uPrompt(`Nom du client :`, fraiche.client || "");
    if (client === null) return;
    const tel = await uPrompt(`Téléphone du client :`, fraiche.tel || "");
    if (tel === null) return;
    const champs = { client, tel };
    if (avecMotif) { const motif = await uPrompt(`Motif de la dette :`, fraiche.motif || ""); if (motif === null) return; champs.motif = motif; }
    const refus = critiqueFicheDette(fraiche, champs);
    if (refus) { uAlert(refus); return; }
    const m = modifierFicheDette(fraiche, champs);
    if (!m.diffs.length) { uAlert("Rien n'a été modifié."); return; }
    save({ ...db, dettes: db.dettes.map((x) => (x.id === fraiche.id ? m.dette : x)) }, `✏️ Fiche de la dette ${fraiche.numero || ""} modifiée — ${m.diffs.join(" · ")}`);
  };

  // ---- 📲 RELANCER UNE DETTE, DU NUMÉRO BMI (20/09/2026, décision « c ») ----
  // Capture Timo : « la relance de dette ouvre encore le WhatsApp sur
  // l'ordinateur ». Ce n'était pas un défaut, ça n'avait jamais été
  // construit — l'étape 1 du 19/09 ne portait que sur les devis.
  //
  // ⚠ L'ÉCHÉANCE SE CHERCHE ICI, pas dans la règle pure : la règle reçoit
  // une date et un montant, jamais la base entière (leçon du 18/09). La
  // chaîne est dette → chantier (`dette_id`) → devis (`devis_id`) → son plan.
  const echeanceDeLaDette = (d) => {
    const chantier = (db.clients_installes || []).find((c) => c.dette_id === d.id);
    if (!chantier?.devis_id) return null;
    const compte = (db.users || []).find((u) => u.id === chantier.user_id);
    const devis = (compte?.devis || []).find((x) => x.id === chantier.devis_id);
    const plan = devis?.plan_reglement;
    // ⚠ UN PLAN SEULEMENT S'IL EST ACCEPTÉ : un plan proposé mais pas encore
    // validé par l'administrateur n'engage personne, et annoncer sa date au
    // client reviendrait à lui promettre un échéancier qui n'existe pas.
    if (!plan || plan.statut !== PLAN_ACCEPTE) return null;
    return prochaineEcheance(plan, soldeApresAcompte(devis), Number(d.paye || 0));
  };

  const relancer = async (d) => {
    const compte = compteClientPour(db, d);
    const echeance = echeanceDeLaDette(d);
    const envoi = envoiRappelDette({ dette: d, compte, echeance, fmt, dFR });
    // Une dette soldée ne se relance pas — la règle le dit, l'écran le répète.
    if (!envoi) { uAlert("Cette dette est soldée : il n'y a rien à relancer."); return; }
    const texte = texteRappel({ dette: d, compte, echeance, fmt, dFR });
    // ⚠ ON CONFIRME AVANT (Timo, 25/09/2026 : « il faut qu'on confirme
    // d'abord… sinon on peut relancer une personne qu'on ne devrait pas ») :
    // le message part TOUT SEUL du numéro BMI, un clic à côté ne se rattrape
    // pas. La question nomme le client, son numéro et ce qu'on lui réclame.
    if (!await uConfirm(`Relancer ${d.client}${d.tel ? ` (${d.tel})` : ""} ?\n\nReste à payer : ${fmt(Math.max(0, Number(d.montant || 0) - Number(d.paye || 0)))} sur ${fmt(d.montant)}.\n\nLe message part du numéro WhatsApp BMI.`)) return;
    // ⚠ LE MUR : c'est l'espace de la DETTE qui décide, jamais celui de la
    // personne qui clique — l'administrateur principal est un compte RÉEL
    // même quand il regarde la formation.
    const r = await envoyerModele({
      ligne: { nom: d.client, ref: { dette_id: d.id }, ecran: "dettes", boutique: d.boutique, cible: d.id },
      tel: d.tel,
      modele: envoi.modele,
      variables: envoi.variables,
      espaceFormation: espaceDeLaDette(db, d, profile),
      texteRepli: texte,
      demanderConfirmation: uConfirm,
      prevenir: uAlert,
    });
    if (!r.auto) {
      // ⚠ UN REPLI MUET RESSEMBLE À UNE PANNE (leçon du 19/09) : on dit
      // POURQUOI le message n'est pas parti du numéro BMI, sauf quand c'est
      // la règle qui joue (formation) — là, personne n'a rien à apprendre.
      // Il a été dit AVANT l'ouverture de WhatsApp (`prevenir`, 29/09/2026).
      return;
    }
    // ⚠ LA TRACE NE S'ÉCRIT QUE SI LE MESSAGE EST PARTI DU NUMÉRO BMI : une
    // ouverture WhatsApp ne prouve rien, personne ne sait si le vendeur a
    // appuyé sur envoyer.
    const trace = traceEnvoi({ modele: envoi.modele, par: profile.nom, par_id: profile.id, quand: today(), heure: heureCourte(), id: r.id });
    // 📲 23/09/2026 : la relance s'écrit AUSSI dans la conversation du client
    // (📲 WhatsApp), sinon elle ne remonte jamais (Timo). État COURANT, et
    // le propriétaire de la conversation ne change pas.
    save((etat) => ({
      ...etat,
      dettes: etat.dettes.map((x) => (x.id === d.id ? { ...x, envoi_whatsapp: trace } : x)),
      messages: r.auto ? messagesAvecLigneEnvoi(etat.messages, { profile, tel: d.tel, nom: compte?.nom_base || compte?.nom || d.client, modele: envoi.modele, variables: envoi.variables, ref: { dette_id: d.id }, envoi: r }) : etat.messages,
    }),
      `Relance de la dette de ${d.client} (${fmt(Math.max(0, d.montant - d.paye))}) envoyée du numéro BMI — ${d.boutique}`);
    uAlert(`✅ Message envoyé du numéro BMI à ${d.client}.`);
  };

  // 👤 20/12/2026 (Timo, « un total de dette pour un même client, avec la
  // possibilité d'envoyer un message WhatsApp du total ») : UN message avec le
  // nombre de dettes en cours et le TOTAL qui reste à payer — jamais le montant
  // d'origine. Même sécurité que la relance d'une dette : une question AVANT
  // (le message part tout seul du numéro BMI), le bouton se grise, jamais le
  // même message deux fois de suite, jamais en formation. ⚠ Les dettes sont
  // RELUES sur la liste de la boutique au moment du clic (pas celles d'un écran périmé).
  const envoyerTotalClient = async (cle) => {
    const g = groupesParClient(liste).find((x) => x.cle === cle);
    if (!g) { uAlert("Ce client n'a plus aucune dette en cours : il n'y a rien à lui rappeler."); return; }
    if (g.sansNumero) { uAlert(`Aucun numéro de téléphone n'est noté pour ${g.client} : le message ne peut pas partir. Complétez sa fiche (✏️ Modifier la fiche) d'abord.`); return; }
    const d = g.dettes[g.dettes.length - 1];
    const compte = compteClientPour(db, d);
    const envoi = envoiRappelDettesTotal({ client: g.client, compte, nb: g.nb, total: g.total, fmt });
    if (!envoi) { uAlert("Ce client n'a plus rien à régler."); return; }
    if (!await uConfirm(`Envoyer à ${g.client} (${g.tel}) le total de ses dettes ?\n\n${g.nb} dette${g.nb > 1 ? "s" : ""} en cours — total restant à payer : ${fmt(g.total)}.\n\nLe message part du numéro WhatsApp BMI.`)) return;
    const r = await envoyerModele({
      ligne: { nom: g.client, ref: { dette_id: d.id }, ecran: "dettes", boutique: d.boutique, cible: d.id },
      tel: g.tel,
      modele: envoi.modele,
      variables: envoi.variables,
      espaceFormation: espaceDeLaDette(db, d, profile),
      texteRepli: texteRappelDettesTotal(envoi),
      demanderConfirmation: uConfirm,
      prevenir: uAlert,
    });
    if (!r.auto) return;
    const trace = traceEnvoi({ modele: envoi.modele, par: profile.nom, par_id: profile.id, quand: today(), heure: heureCourte(), id: r.id });
    const ids = new Set(g.dettes.map((x) => x.id));
    save((etat) => ({
      ...etat,
      dettes: etat.dettes.map((x) => (ids.has(x.id) ? { ...x, envoi_whatsapp: trace } : x)),
      messages: r.auto ? messagesAvecLigneEnvoi(etat.messages, { profile, tel: g.tel, nom: compte?.nom_base || compte?.nom || g.client, modele: envoi.modele, variables: envoi.variables, ref: { dette_id: d.id }, envoi: r }) : etat.messages,
    }), `Total des dettes de ${g.client} (${g.nb} dette(s), ${fmt(g.total)}) envoyé du numéro BMI — ${d.boutique}`);
    uAlert(`✅ Message envoyé du numéro BMI à ${g.client} : ${g.nb} dette${g.nb > 1 ? "s" : ""}, ${fmt(g.total)} restant à payer.`);
  };

  // 🗑 Supprimer une dette (12/10/2026, Timo : « a+b lance ») : « b » une
  // dette qui a déjà reçu de l'argent ne se supprime pas ; « a » sinon elle
  // part à la corbeille 30 jours (lib/corbeille.js), motif obligatoire.
  // Revérifié DANS le geste sur la fiche FRAÎCHE.
  const supprimerDette = async (d) => {
    if (refuserSaufAdmin(profile, "Supprimer une dette")) return;
    if (bloquerSiLecture(db, profile)) return;
    const fraiche = (db.dettes || []).find((x) => x.id === d.id);
    const refus = critiqueSuppressionDette(fraiche, fmt);
    if (refus) { uAlert(refus); return; }
    const motif = await uPrompt(`Supprimer la dette de ${fraiche.client} (${fmt(fraiche.montant)}) ?\n\nElle part à la corbeille ${DUREE_CORBEILLE_JOURS} jours : l'administrateur principal pourra la restaurer (⚙ Paramètres → 🗑 Corbeille). Ensuite, elle sera effacée définitivement.\n\nMotif de la suppression (obligatoire) :`, "");
    if (motif === null) return;
    if (!String(motif).trim()) { uAlert("Le motif est obligatoire : une dette supprimée sans motif ne s'explique à personne."); return; }
    const suite = mettreALaCorbeille(db, "dettes", fraiche.id, profile, undefined, motif);
    if (suite === db) return;
    save(suite, `🗑 Dette de ${fraiche.client} (${fmt(fraiche.montant)}) — ${fraiche.boutique} mise à la corbeille — motif : ${String(motif).trim()}`);
  };

  // 🏗 Une dette de chantier (pose seule, vente de devis à crédit) vit dans la
  // caisse CHANTIER mais se SUIT ici, dans la boutique de son devis (08/10/2026).
  const liste = db.dettes.filter((x) => (x.boutique === boutique || boutiqueDuDocument(x) === boutique) && !estReservation(x));
  // Ce qui est AFFICHÉ. ⚠ Une vieille dette impayée sort de la liste quand on
  // choisit une période : l'argent dû hors de la période se DIT sous le titre
  // (horsPeriode), on ne le perd jamais de vue.
  const listeAffichee = liste.filter((x) => periode.dans(x.date) && detteDansFiltre(x, filtreStatut) && (!retardSeul || detteEnRetard(x, today())));
  const horsPeriode = periode.actif ? liste.filter((x) => !periode.dans(x.date) && Math.max(0, x.montant - x.paye) > 0) : [];
  const { pageItems: listePage, page, setPage, totalPages } = usePagination(listeAffichee, 50);
  useEffect(() => {
    if (!detteVisee) return;
    const i = listeAffichee.findIndex((x) => x.id === detteVisee);
    if (i >= 0) setPage(Math.floor(i / 50) + 1);
    setDetteVisee(null);
  }, [detteVisee]);
  const mesReservations = db.dettes.filter((x) => x.boutique === boutique && estReservation(x) && x.statut !== "annulee");
  const reservationsAnnulees = db.dettes.filter((x) => x.boutique === boutique && estReservation(x) && x.statut === "annulee");
  const statut = statutDette;

  const dettesEnRetard = liste.filter(d => {
    // UNE règle (lib/rappels.js) : la tournée du matin des notifications
    // la lit aussi — jamais une copie ici.
    return detteEnRetard(d, today());
  });

  // ⚠ Cloisonnement : aucune boutique de l'espace du compte connecté —
  // on n'affiche PAS le formulaire, plutôt que de le laisser écrire dans la
  // boutique de repli (voir boutiqueParDefaut dans lib/calculs.js).
  // 🖐 Les gestes d'une dette, écrits en mots et UNE fois (18/11/2026, « Dettes façon
  // carnet »). Le geste du moment est sur la ligne ; les autres sont dans le détail.
  const gestesDe = (d) => {
    const st = statut(d);
    const estRetard = detteEnRetard(d, today());
    const g = {
      recu: <BoutonGeste icone="🖨" nom="Reçu" teinte="bleu" onClick={() => imprimerRecuVersement(avecInfoTravaux(db, d), bqDe(boutiqueDuDocument(d)), { produits: db.produits })} titre="Imprimer le reçu (avec mention 'déjà livrée' si la marchandise est déjà partie)" />,
      paiement: st !== "Payée" ? <BoutonGeste icone="💵" nom="Enregistrer un paiement" teinte="vert" onClick={() => encaisser(d)} titre="+ Paiement : enregistrer un versement du client" /> : null,
      relancer: st !== "Payée" ? <BoutonGeste icone={<IconeWhatsApp taille={16} />} nom="Relancer par WhatsApp" teinte="vert" envoi onClick={() => relancer(d)} titre="Relancer le client par WhatsApp" /> : null,
      modifier: ["admin", "gerant"].includes(profile.role) ? <BoutonGeste icone="✏️" nom="Modifier la fiche" teinte="bleu" onClick={() => modifierFiche(d)} titre="Modifier le nom du client, son numéro ou le motif (jamais le montant)" /> : null,
      supprimer: profile.role === "admin" ? <BoutonGeste icone="🗑" nom="Supprimer" teinte="rouge" onClick={() => supprimerDette(d)} titre="Supprimer cette dette" /> : null,
    };
    const moment = estRetard && g.relancer ? "relancer" : g.paiement ? "paiement" : "recu";
    return { g, moment };
  };
  const gestesDeLaLigne = (d, deplie) => {
    const { g, moment } = gestesDe(d);
    return <GestesLigne g={g} moment={moment} deplie={deplie} aDroite marque="data-detail-dette-bouton" onDetail={() => setDetteDepliee((x) => (x === d.id ? null : d.id))} />;
  };
  const gestesDuDetail = (d) => {
    const { g, moment } = gestesDe(d);
    return <GestesDetail g={g} moment={moment} marque="data-gestes-dette" lignes={[["Client", ["relancer", "modifier"]], ["Argent", ["paiement", "recu"]], ["Classer", ["supprimer"]]]} />;
  };
  const traceDe = (d) => (
    <>
      {d.envoi_whatsapp && <div className="text-xs mt-0.5 text-emerald-700">📲 {libelleTrace(d.envoi_whatsapp)}</div>}
                    <div className="mt-0.5">{(() => {
                      // ✓✓ Le dernier message parti du numéro BMI pour cette ligne,
                      // et où il en est (lib/suiviEnvoi.js, 26/09/2026).
                      const e = dernierEnvoiPour(db.messages, { dette_id: d.id });
                      return e ? <span data-suivi-envoi className="text-xs font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap bg-white text-slate-600 border-slate-200">📲 n° BMI<CochesEnvoi statut={e.wa_statut} /></span> : null;
                    })()}</div>
    </>
  );
  const blocReglements = (d, reglements) => (
    <>
      <div className="text-xs font-bold text-slate-500 uppercase mb-1">Règlements</div>
                      <div className="space-y-1">
                        {reglements.map((p, k) => {
                          const cle = cleReglement(d, p, k);
                          // 🩶 10/10/2026 (Timo, « fais pareil pour les règlements versés ») : versé
                          // à part ET validé → la ligne du règlement se grise, comme une vente versée.
                          const grise = reglementsGrises.has(cle);
                          const e = etatVersementOrigine(db, versementDeReglement(db, cle));
                          const moyen = p.paiement || "Espèces";
                          // 09/10/2026 : un règlement fait AVANT un versement général de la caisse est
                          // déjà parti avec lui (mention grise) ; fait APRÈS, il garde son bouton.
                          const peutEtreVerse = ROLES_VERSEMENT.includes(profile.role) && !e && moyenVersable(moyen) && Number(p.montant || 0) > 0;
                          const general = peutEtreVerse ? versementGeneralQuiEmporte(db, { caisse: d.boutique, source: moyen, quand: p }) : null;
                          const versable = peutEtreVerse && !general;
                          return (
                            <div key={cle} data-reglement data-reglement-grise={grise ? "" : undefined} className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-sm${grise ? " bg-slate-200 rounded px-2 py-0.5 text-slate-500! [&_*]:text-slate-500!" : ""}`}>
                              <span className="text-slate-600 whitespace-nowrap">{dFR(p.date)}{p.heure ? ` ${p.heure}` : ""}</span>
                              <span className="font-semibold tabular-nums whitespace-nowrap">{fmt(Number(p.montant || 0))}</span>
                              <span className="text-slate-500">{moyen}{p.par ? ` · par ${p.par}` : ""}</span>
                              {e && <span data-reglement-verse className={`text-xs font-semibold ${e.valide ? "text-green-700" : "text-amber-700"}`}>💸 versé {e.texte}</span>}
                              {general && <span data-reglement-dans-versement className="text-xs text-slate-400">{mentionVersementGeneral(general)}</span>}
                              {versable && (
                                <BoutonGeste icone="💸" nom="Verser ce règlement" teinte="vert" onClick={(ev) => { ev.stopPropagation(); verserDepuisOrigine({ db, save, profile, boutique: d.boutique, montant: Number(p.montant || 0), source: moyen, quand: p, origine: { type: ORIGINE_REGLEMENT, reglement: cle, dette_id: d.id, numero: d.numero || "", client: d.client || "" } }); }}
                                  titre="💸 Verser : l'argent de ce règlement est remis au DG, à la BANQUE ou au comptable (sans bande noire)" />
                              )}
                            </div>
                          );
                        })}
                      </div>
    </>
  );
  if (!boutique) return <AucuneBoutique formation={estCompteFormation(db, profile)} />;
  return (
    <div className="space-y-4">
      {!profile.boutique && <BoutiqueTabs ecran="dettes" db={db} value={bq} onChange={setBq} profile={profile} />}
      {noteRecuWa && <div data-recu-whatsapp className="text-xs text-slate-600">{noteRecuWa}</div>}

      <div className="rounded-xl p-4 bg-white border-2 border-emerald-200">
        <FormulaireRepliable ouvert={reservationOuverte} onOuvrir={() => setReservationOuverte(true)} onFermer={() => setReservationOuverte(false)}
          bouton="➕ Réservation prépayée" titre={<span className="text-emerald-800">💰 Réservation prépayée — paiement total avant d'emporter</span>}>
        <div className="text-xs text-slate-500 mb-4">Le prix est bloqué, les versements s'accumulent. La marchandise ne sort du stock qu'au moment de la livraison.</div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Field label="Client">
            {/* Timo (15/09/2026) : le client déjà connu de la boutique se
                propose — un clic remplit le nom ET le numéro. */}
            <ChampSuggestions valeur={res.client} onChange={(v) => setRes({ ...res, client: v })}
              onChoisir={(c) => setRes({ ...res, client: c.valeur, tel: c.tel || res.tel })}
              suggestions={propositionsClients(clientsConnus(db, boutique), { fmt, dFR })}
              placeholder="Nom, ou numéro du client" />
          </Field>
          <Field label="Téléphone">
            <ChampSuggestions type="tel" valeur={res.tel} onChange={(v) => setRes({ ...res, tel: v })}
              onChoisir={(c) => setRes({ ...res, tel: c.valeur, client: c.nom || res.client })}
              suggestions={propositionsNumeros(clientsConnus(db, boutique), { fmt, dFR })}
              placeholder="+228 ..." />
          </Field>
          <Field label="Article">
            <select className={inputCls} value={res.produit_id} onChange={(e) => setRes({ ...res, produit_id: e.target.value })}>
              <option value="">— Choisir —</option>
              {produitsBoutique.map((p) => <option key={p.id} value={p.id}>{p.nom} — {fmt(p.prix_vente)}</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-2 items-end">
            <Field label="Quantité"><input type="number" min="1" className={inputCls} value={res.qte} onChange={(e) => setRes({ ...res, qte: e.target.value })} /></Field>
            <button onClick={ajouterArticleRes} className="px-3 py-2 rounded-lg bg-slate-800 text-white text-sm font-bold hover:bg-slate-900">+ Ajouter</button>
          </div>
        </div>

        {panierRes.length > 0 && (
          <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
            <table className="w-full text-sm">
              <tbody>
                {panierRes.map((l, i) => (
                  <tr key={i} className="border-b border-emerald-100">
                    <td className="py-1 font-semibold">{l.qte} × {l.nom}</td>
                    <td className="py-1 text-right tabular-nums">{fmt(l.qte * l.pu)}</td>
                    <td className="py-1 text-right"><BoutonGeste icone="✕" nom="Retirer" teinte="rouge" titre="Retirer de la liste" onClick={() => setPanierRes(panierRes.filter((_, j) => j !== i))} /></td>
                  </tr>
                ))}
                <tr className="font-bold"><td className="pt-2">TOTAL RÉSERVÉ</td><td className="pt-2 text-right tabular-nums text-emerald-800">{fmt(totalRes)}</td><td></td></tr>
              </tbody>
            </table>
            <div className="grid sm:grid-cols-3 gap-3 mt-3">
              <Field label="Avance versée aujourd'hui"><input type="number" min="0" className={inputCls} value={res.avance} onChange={(e) => setRes({ ...res, avance: e.target.value })} /></Field>
              <Field label="Moyen de paiement">
                <select className={inputCls} value={res.moyen} onChange={(e) => setRes({ ...res, moyen: e.target.value })}>
                  {PAIEMENTS.filter((p) => !/Crédit/i.test(p)).map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </Field>
              <Field label="Livraison prévue"><input type="date" className={inputCls} value={res.echeance} onChange={(e) => setRes({ ...res, echeance: e.target.value })} /></Field>
            </div>
            <button onClick={creerReservation} className="mt-3 px-5 py-2 rounded-lg bg-emerald-700 text-white font-bold text-sm hover:bg-emerald-800">✅ Créer la réservation</button>
          </div>
        )}
        </FormulaireRepliable>

        {mesReservations.length > 0 && (
          <div className="mt-4" data-reservations>
          <CarteRepliable titre={`Réservations prépayées (${mesReservations.length})`} ouvertParDefaut={blocsOuverts}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[720px]">
              {/* 🧾 La règle des lignes (15/10/2026) : le client figé, les articles
                  sur deux lignes puis la suite au clic, le statut en pastille, les
                  gestes en boutons ronds. */}
              <thead><tr className="text-xs text-slate-500 uppercase">{["Client", "Articles réservés", "Total", "Versé", "Reste", "Statut", ""].map((h, i) => <th key={h || i} className={`text-left px-3 py-2${i === 0 ? ` ${enTeteFige("bg-white")}` : ""}`}>{h}</th>)}</tr></thead>
              <tbody>
                {mesReservations.map((r, i) => {
                  const ouverte = reservationDepliee === r.id;
                  const pastille = "inline-block px-2 py-0.5 rounded-full text-xs font-bold border";
                  return (
                  <tr key={r.id} data-ligne-reservation={ouverte ? "deplie" : "replie"} onClick={() => setReservationDepliee(ouverte ? null : r.id)} className={`border-t border-slate-100 cursor-pointer align-top ${classeLigneDepliable(ouverte, i)}`}>
                    <td className={`px-3 py-2 font-semibold min-w-[150px] ${celluleFigee(fondLigneDepliable(ouverte, i), ouverte)}`}>{r.client}<div className="text-xs font-normal text-slate-500">{dFR(r.date)}{r.echeance ? ` · prévu ${dFR(r.echeance)}` : ""}</div></td>
                    <td className="px-3 py-2"><ListeArticles lignes={(r.articles || []).map((l) => ({ qte: l.qte, article: l.nom }))} deplie={ouverte} /></td>
                    <td className="px-3 py-2 text-right tabular-nums font-bold whitespace-nowrap">{fmt(r.montant)}</td>
                    <td className="px-3 py-2 text-right tabular-nums text-green-700 whitespace-nowrap">{fmt(r.paye)}</td>
                    <td className={`px-3 py-2 text-right tabular-nums font-bold whitespace-nowrap ${resteAPayer(r) > 0 ? "text-orange-600" : "text-green-700"}`}>{fmt(resteAPayer(r))}</td>
                    <td className="px-3 py-2">
                      {r.statut === "livree"
                        ? <span className={`${pastille} bg-green-100 text-green-700 border-green-200`}>✅ Livrée le {dFR(r.date_livraison)}</span>
                        : resteAPayer(r) <= 0
                          ? <span className={`${pastille} bg-sky-100 text-sky-800 border-sky-200`}>💰 Soldée — à livrer</span>
                          : <span className={`${pastille} bg-amber-100 text-amber-700 border-amber-200`}>⏳ En cours</span>}
                    </td>
                    <CelluleActions>
                      <BoutonGeste icone="🖨" nom="Reçu" onClick={() => imprimerRecuVersement(r, db.boutiques.find((b) => b.nom === r.boutique) || {}, { produits: db.produits })} titre="🖨 Reçu — avec le filigrane NON LIVRÉ si pas encore livrée" />
                      {r.statut !== "livree" && <BoutonGeste icone="💵" nom="Enregistrer un versement" teinte="vert" onClick={() => encaisser(r)} titre="+ Versement" />}
                      {r.statut !== "livree" && <BoutonGeste icone="📦" nom="Livrer" teinte="vert" onClick={() => livrer(r)} titre="📦 Livrer" />}
                      {["admin", "gerant"].includes(profile.role) && <BoutonGeste icone="✏️" nom="Modifier la fiche" teinte="bleu" onClick={() => modifierFiche(r, { avecMotif: false })} titre="Modifier le nom du client ou son numéro (jamais le montant)" />}
                      {r.statut !== "livree" && <BoutonGeste icone="✕" nom="Annuler" teinte="rouge" onClick={() => annulerReservation(r)} titre="Annuler la réservation (l'argent versé est rendu au client)" />}
                    </CelluleActions>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </CarteRepliable>
          </div>
        )}

        {reservationsAnnulees.length > 0 && (
          <div className="mt-4" data-reservations-annulees>
            <CarteRepliable titre={`Réservations annulées (${reservationsAnnulees.length})`}>
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[720px]">
                  <thead><tr className="text-xs text-slate-500 uppercase">{["Client", "Annulée", "Total", "Versé", "Rendu au client", ""].map((h, i) => <th key={h || i} className="text-left px-3 py-2">{h}</th>)}</tr></thead>
                  <tbody>
                    {reservationsAnnulees.map((r) => (
                      <tr key={r.id} data-ligne={r.id} data-reservation-annulee className="border-t border-slate-100 align-top text-slate-600">
                        <td className="px-3 py-2 font-semibold">{r.client}<div className="text-xs font-normal text-slate-500">{r.numero || ""} · du {dFR(r.date)}</div></td>
                        <td className="px-3 py-2"><span className="inline-block px-2 py-0.5 rounded-full text-xs font-bold border bg-red-100 text-red-800 border-red-200">✖ Annulée le {dFR(r.date_annulation)}</span>{r.annulee_par && <div className="text-xs text-slate-500">par {r.annulee_par}</div>}{r.annulee_motif && <div className="text-xs text-slate-500">{r.annulee_motif}</div>}</td>
                        <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap line-through">{fmt(r.montant)}</td>
                        <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap">{fmt(r.paye || 0)}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{r.rembourse ? <span className="text-green-700 font-semibold">✅ {fmt(r.rembourse.montant)} rendus ({r.rembourse.moyen}) le {dFR(r.rembourse.le)}</span> : Number(r.paye || 0) > 0 ? <span className="text-orange-700 font-semibold">⚠ {fmt(r.paye)} à rendre — pas encore noté</span> : <span className="text-slate-400">— rien versé</span>}</td>
                        <CelluleActions>
                          {!r.rembourse && Number(r.paye || 0) > 0 && estAdminPrincipal(db, profile) && <BoutonGeste icone="💵" nom="Noter l'argent rendu" teinte="vert" onClick={() => noterRemboursementTardif(r)} titre="Noter que l'argent versé a été rendu au client (sortie « Remboursement client »)" />}
                        </CelluleActions>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CarteRepliable>
          </div>
        )}
      </div>

      {dettesEnRetard.length > 0 && (
        <div data-bande-retard className="bg-red-50 border border-red-200 rounded-lg p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold text-red-700">⚠ {dettesEnRetard.length} dette(s) de plus de {RETARD_DETTE_JOURS} jours à relancer</span>
            <BoutonGeste icone="🔎" nom={retardSeul ? "Voir toutes les dettes" : "Voir seulement celles-là"} teinte="rouge" onClick={() => setRetardSeul((v) => !v)} />
          </div>
          <NoteDepliable libelle="Qui est compté ?" className="mt-1">Les dettes non soldées dont l'ancienneté dépasse {RETARD_DETTE_JOURS} jours, dans la boutique regardée (même règle que la tournée de 7 h).</NoteDepliable>
        </div>
      )}

      <Panel boutique={boutique}>
        <FormulaireRepliable ouvert={nouvelleOuverte} onOuvrir={() => setNouvelleOuverte(true)} onFermer={() => setNouvelleOuverte(false)}
          bouton="➕ Nouvelle dette client" titre={<>Nouvelle dette client <Badge boutique={boutique} /></>}>
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <Field label="Client">
            {/* Timo (15/09/2026) : le client déjà connu de la boutique se
                propose — un clic remplit le nom ET le numéro. */}
            <ChampSuggestions valeur={f.client} onChange={(v) => setF({ ...f, client: v })}
              onChoisir={(c) => setF({ ...f, client: c.valeur, tel: c.tel || f.tel })}
              suggestions={propositionsClients(clientsConnus(db, boutique), { fmt, dFR })}
              placeholder="Nom, ou numéro du client" />
          </Field>
          <Field label="Téléphone">
            <ChampSuggestions type="tel" valeur={f.tel} onChange={(v) => setF({ ...f, tel: v })}
              onChoisir={(c) => setF({ ...f, tel: c.valeur, client: c.nom || f.client })}
              suggestions={propositionsNumeros(clientsConnus(db, boutique), { fmt, dFR })}
              placeholder="+228 ..." />
          </Field>
          <Field label="Article / Motif"><input className={inputCls} value={f.motif} onChange={(e) => setF({ ...f, motif: e.target.value })} /></Field>
          <Field label="Montant dette (F)"><input type="number" className={inputCls} value={f.montant} onChange={(e) => setF({ ...f, montant: e.target.value })} /></Field>
          <Field label="Déjà payé (F)"><input type="number" className={inputCls} value={f.paye} onChange={(e) => setF({ ...f, paye: e.target.value })} /></Field>
          {ROLES_DATE_DETTE.includes(profile.role) && (
            <Field label="Date de la dette">
              <input type="date" className={inputCls} max={today()} value={Number(f.paye || 0) >= 1 ? "" : f.date} disabled={Number(f.paye || 0) >= 1} data-date-dette
                onChange={(e) => setF({ ...f, date: e.target.value })} />
              <div className="text-xs text-slate-500 mt-1">{Number(f.paye || 0) >= 1 ? "Avec un acompte, la dette date d'aujourd'hui (l'argent entre dans la caisse du jour)." : "Vide = aujourd'hui. Pour une dette plus ancienne, choisissez sa date."}</div>
            </Field>
          )}
          {/* Sans ce choix, tout acompte était supposé versé en espèces — et
              un acompte Mobile Money faussait la caisse du jour dans l'autre
              sens. Affiché seulement quand il y a un acompte à qualifier. */}
          {Number(f.paye || 0) > 0 && (
            <Field label="Payé comment ?">
              <select className={inputCls} value={f.moyen} onChange={(e) => setF({ ...f, moyen: e.target.value })}>
                {PAIEMENTS.filter((x) => !/Crédit/i.test(x)).map((x) => <option key={x} value={x}>{x}</option>)}
              </select>
            </Field>
          )}
        </div>
        <button onClick={ajouter} className={`mt-3 ${btnDark}`}>Enregistrer la dette</button>
        </FormulaireRepliable>
      </Panel>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <div className="px-4 py-3 font-bold text-slate-800 border-b border-slate-200 bg-slate-50 flex items-center justify-between flex-wrap gap-2">
          <span>Dettes — {boutique} <span className="text-sm font-normal text-slate-500">· Reste total{periode.actif ? ` (${periode.libelle})` : ""} : {fmt(listeAffichee.reduce((s, d) => s + Math.max(0, d.montant - d.paye), 0))}</span></span>
          <span className="flex flex-wrap items-center gap-2">
            <button data-par-client onClick={() => { setParClient((v) => !v); setClientOuvert(null); }} title="Regrouper les dettes en cours par client : le total de chacun"
              className={`px-3 py-1.5 rounded-full text-sm font-bold border ${parClient ? "bg-sky-800 text-white border-sky-800" : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"}`}>👤 Par client</button>
            {periode.selecteur}
          </span>
        </div>
        <div data-rangee-boutons data-filtre-statut-dette className="px-4 py-2 border-b border-slate-200 flex flex-wrap gap-2">
          {FILTRES_STATUT_DETTE.map((f) => {
            const nb = liste.filter((x) => periode.dans(x.date) && detteDansFiltre(x, f)).length;
            const actif = filtreStatut === f;
            return (
              <button key={f} data-filtre-statut={f} onClick={() => setFiltreStatut(f)}
                className={`px-3 py-1.5 rounded-full text-sm font-bold border ${actif ? "bg-sky-800 text-white border-sky-800" : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"}`}>
                {f === "Tout" ? "📋 Tout" : f}<span className={`ml-1 ${actif ? "text-sky-200" : "text-slate-400"}`}>({nb})</span>
              </button>
            );
          })}
        </div>
        {horsPeriode.length > 0 && (
          <div className="px-4 py-2 text-xs font-semibold text-amber-800 bg-amber-50 border-b border-amber-200" data-dettes-hors-periode>
            Hors de cette période : {horsPeriode.length} dette{horsPeriode.length > 1 ? "s" : ""} non soldée{horsPeriode.length > 1 ? "s" : ""}, {fmt(horsPeriode.reduce((s, d) => s + Math.max(0, d.montant - d.paye), 0))} restant{horsPeriode.length > 1 ? "s" : ""}.
          </div>
        )}
        {/* Même présentation que la liste des ventes (Timo, 12 et 13/09/2026) :
            date sur une ligne, client en gras avec son téléphone dessous, un
            article par ligne (deux au plus puis « + N autres », la suite au
            CLIC sur la ligne), montants à droite, statut en pastille avec
            l'ancienneté dessous, boutons ronds. Mêmes gestes, mêmes droits :
            seule la présentation change. */}
        {parClient && (() => {
          const groupes = groupesParClient(liste);
          const gestesGroupe = (g) => ({ total: <BoutonGeste envoi icone={<IconeWhatsApp taille={16} />} nom="Envoyer le total" teinte="vert" titre="Envoyer au client le total de ses dettes, du numéro BMI" onClick={() => envoyerTotalClient(g.cle)} /> });
          return (
            <div data-vue-par-client>
              <div className="px-4 py-2 text-xs text-slate-500 border-b border-slate-100">Toutes les dettes EN COURS de {boutique}, regroupées par client (la période et le statut choisis plus haut ne jouent pas ici). Total = ce qui reste à payer.</div>
              <ListeCarnet items={groupes} cle={(g) => g.cle} telephone={telephone} ouvert={clientOuvert} onBasculer={(g) => setClientOuvert((x) => (x === g.cle ? null : g.cle))}
                marques={{ cartes: "data-clients-cartes", carte: "data-client-carte", etat: "data-ligne-client", detail: "data-detail-client" }}
                enTeteClasse="sticky top-0 z-10 bg-slate-100" enTeteFond="bg-slate-100" aucun="Aucun client ne doit d'argent."
                colonnes={[
                  { titre: "Client", figee: true, cellule: (g) => (<><div className="font-semibold text-slate-800">{g.client}</div>{g.tel ? <div className="text-xs text-slate-500">{g.tel}</div> : <div className="text-xs text-amber-700">⚠ sans numéro</div>}</>) },
                  { titre: "Dettes en cours", align: "right", classe: "tabular-nums", cellule: (g) => g.nb },
                  { titre: "Plus ancienne", classe: "whitespace-nowrap", cellule: (g) => { const j = joursDeDette(g.plusAncienne, today()); return <span className={detteEnRetard(g.plusAncienne, today()) ? "text-red-600 font-bold" : "text-slate-600"}>{dFR(g.plusAncienne.date)} · {j} j{detteEnRetard(g.plusAncienne, today()) ? " ⚠" : ""}</span>; } },
                  { titre: "Total restant à payer", align: "right", classe: "tabular-nums whitespace-nowrap font-bold text-orange-600", cellule: (g) => fmt(g.total) },
                  { titre: "À faire", align: "right", actions: true, largeur: "justify-end" },
                ]}
                carte={(g) => (<div className="flex items-start justify-between gap-2"><div><div className="font-semibold text-slate-800">{g.client}</div><div className="text-xs text-slate-500">{g.tel || "⚠ sans numéro"} · {g.nb} dette{g.nb > 1 ? "s" : ""} en cours</div></div><div className="text-sm font-bold tabular-nums text-orange-600 whitespace-nowrap">{fmt(g.total)}</div></div>)}
                gestes={(g, deplie) => <GestesLigne g={gestesGroupe(g)} moment="total" deplie={deplie} aDroite marque="data-detail-client-bouton" onDetail={() => setClientOuvert((x) => (x === g.cle ? null : g.cle))} />}
                detail={(g) => (
                  <div className="space-y-0.5 text-sm text-slate-700" data-detail-client-dettes>
                    {g.dettes.map((x) => <div key={x.id}>{dFR(x.date)}{x.numero ? ` · ${x.numero}` : ""} — reste <b>{fmt(resteDette(x))}</b> sur {fmt(x.montant)}</div>)}
                  </div>
                )} />
            </div>
          );
        })()}
        {!parClient && <ListeCarnet items={listePage} telephone={telephone} ouvert={detteDepliee} onBasculer={(d) => setDetteDepliee((x) => (x === d.id ? null : d.id))}
          marques={{ cartes: "data-dettes-cartes", carte: "data-dette-carte", detail: "data-detail-dette" }}
          enTeteClasse="sticky top-0 z-10 bg-slate-100" enTeteFond="bg-slate-100"
          aucun={`${filtreStatut === "Tout" ? "Aucune dette à régler" : `Aucune dette « ${filtreStatut} »`}${periode.actif ? " sur cette période" : ""}`}
          fond={(d) => (detteEnRetard(d, today()) ? "bg-red-50" : "")}
          carteClasse={(d) => (detteEnRetard(d, today()) ? "border-red-300 bg-red-50" : "")}
          colonnes={[
            { titre: "Client", figee: true, cellule: (d) => (<><div className="font-semibold text-slate-800">{d.client}</div>{d.tel ? <div className="text-xs text-slate-500">{d.tel}</div> : null}{estNomCaisseChantier(d.boutique) && <div data-dette-chantier className="text-[11px] font-semibold text-amber-700">caisse {libelleCaisse(d.boutique)}</div>}</>) },
            { titre: "Date", classe: "whitespace-nowrap", cellule: (d) => (<><div className="font-semibold text-slate-800">{dFR(d.date)}</div>{d.numero && <div className="text-xs text-slate-400 font-mono">{d.numero}</div>}</>) },
            { titre: "Motif", classe: "min-w-[240px]", cellule: (d, i, deplie) => { const lignes = lignesDette(d); return lignes.length ? <ListeArticles lignes={lignes} deplie={deplie} /> : <span className="text-slate-400">—</span>; } },
            { titre: "Dette", align: "right", classe: "tabular-nums whitespace-nowrap", cellule: (d) => fmt(d.montant) },
            { titre: "Payé", align: "right", classe: "tabular-nums whitespace-nowrap text-green-700", cellule: (d) => fmt(d.paye) },
            { titre: "Reste", align: "right", classe: "tabular-nums whitespace-nowrap font-bold", cellule: (d) => { const reste = Math.max(0, d.montant - d.paye); return <span className={reste > 0 ? "text-orange-600" : "text-green-700"}>{fmt(reste)}</span>; } },
            { titre: "Statut", classe: "whitespace-nowrap", cellule: (d) => { const st = statut(d); const jours = joursDeDette(d, today()); const estRetard = detteEnRetard(d, today()); return (<><span className={`inline-block px-2 py-0.5 rounded-full text-xs font-bold border ${st === "Payée" ? "bg-green-100 text-green-700 border-green-200" : st === "Partielle" ? "bg-amber-100 text-amber-700 border-amber-200" : "bg-red-100 text-red-700 border-red-200"}`}>{st}</span><div className={`text-xs mt-0.5 ${estRetard ? "text-red-600 font-bold" : "text-slate-400"}`}>{jours} jour{jours > 1 ? "s" : ""}{estRetard ? " ⚠" : ""}</div></>); } },
            { titre: "À faire", align: "right", actions: true, largeur: "justify-end" },
          ]}
          gestes={(d, deplie) => gestesDeLaLigne(d, deplie)}
          carte={(d) => {
            const st = statut(d); const jours = joursDeDette(d, today()); const estRetard = detteEnRetard(d, today()); const reste = Math.max(0, d.montant - d.paye);
            return (<>
              <div className="flex items-start justify-between gap-2">
                <div><div className="font-semibold text-slate-800">{d.client}</div>{d.tel ? <div className="text-xs text-slate-500">{d.tel}</div> : null}{estNomCaisseChantier(d.boutique) && <div data-dette-chantier className="text-[11px] font-semibold text-amber-700">caisse {libelleCaisse(d.boutique)}</div>}</div>
                <div className={`text-sm font-bold tabular-nums whitespace-nowrap ${reste > 0 ? "text-orange-600" : "text-green-700"}`}>{reste > 0 ? `${fmt(reste)} restants` : "Soldée"}</div>
              </div>
              <div className="text-xs text-slate-500 mt-0.5">{dFR(d.date)}{d.numero ? ` · ${d.numero}` : ""}</div>
              <div className="text-xs text-slate-600 mt-0.5 tabular-nums">{fmt(d.montant)} dû · {fmt(d.paye)} payé</div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-bold border ${st === "Payée" ? "bg-green-100 text-green-700 border-green-200" : st === "Partielle" ? "bg-amber-100 text-amber-700 border-amber-200" : "bg-red-100 text-red-700 border-red-200"}`}>{st}</span>
                <span className={`text-xs ${estRetard ? "text-red-600 font-bold" : "text-slate-400"}`}>{jours} jour{jours > 1 ? "s" : ""}{estRetard ? " ⚠" : ""}</span>
              </div>
            </>);
          }}
          detail={(d) => {
            const reglements = d.paiements || [];
            const lignes = lignesDette(d);
            return (<>
              {telephone && lignes.length > 0 && <ListeArticles lignes={lignes} deplie />}
              {reglements.length > 0 && <div data-reglements-dette>{blocReglements(d, reglements)}</div>}
              {(() => {
                // 👤 Ce client a PLUSIEURS dettes en cours : leur total, et le message du total.
                const soeurs = dettesEnCoursDuClient(liste, d);
                if (soeurs.length < 2) return null;
                const cle = groupesParClient(soeurs)[0]?.cle;
                return (
                  <div data-total-client className="rounded-lg border border-sky-200 bg-sky-50 p-3 my-2">
                    <div className="font-bold text-sky-900">👤 {d.client} a {soeurs.length} dettes en cours — total restant à payer : <span data-total-client-montant>{fmt(totalDuClient(soeurs))}</span></div>
                    <div className="mt-1 space-y-0.5 text-sm text-slate-700">
                      {soeurs.map((x) => <div key={x.id}>{dFR(x.date)}{x.numero ? ` · ${x.numero}` : ""} — reste {fmt(resteDette(x))}{x.id === d.id ? " (celle-ci)" : ""}</div>)}
                    </div>
                    <div className="mt-2"><BoutonGeste envoi icone={<IconeWhatsApp taille={16} />} nom={`Envoyer le total (${fmt(totalDuClient(soeurs))})`} teinte="vert" titre="Envoyer au client le total de toutes ses dettes en cours, du numéro BMI" onClick={() => envoyerTotalClient(cle)} /></div>
                  </div>
                );
              })()}
              {traceDe(d)}
              {gestesDuDetail(d)}
            </>);
          }}
        />}
        {!parClient && <Pagination page={page} setPage={setPage} totalPages={totalPages} />}
      </div>
    </div>
  );
}

