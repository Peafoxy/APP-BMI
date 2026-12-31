// ============================================================
// screens/Caisse.jsx — La clôture du jour (Timo, 21/09/2026 : « en réalité
// on clôture les ventes… tout type de paiement confondu doit apparaître »).
//
// Extrait de App.jsx (refactorisation) — copié tel quel.
// ============================================================
import { useCible, useCibleBoutique } from "../components/cibleEcran";
import { LIGNE_CLOTURES_DEPASSEES } from "../lib/cibleNotification";
import { useState } from "react";
import { uid, fmt, today, dFR, totalVente, heureCourte } from "../lib/core";
import { Field, inputCls, ChampQuiGrandit, btnDark, Badge, Panel, uAlert, uConfirm, uPrompt, AucuneBoutique, demanderMois, FormulaireRepliable, TableauDefilant, BoutonEnvoi, enTeteFige, celluleFigee, Carre, CarteRepliable, NoteDepliable } from "../components/ui";
// Timo (12/09/2026) : la clôture est impossible tant qu'une dépense en
// espèces attend la validation du DG ; les avances de frais se remboursent ici.
import { depensesBloquantCloture, motifBlocageCloture, rejetsDuJour, avancesARembourser, MOYENS_REMBOURSEMENT, MOYEN_REMB_SALAIRE, ROLES_REMB_CAISSE, critiqueRemboursement, rembourserAvance, libelleMoyenRemb } from "../lib/validationDepenses";
import { filtreEspaceAffichage, boutiqueDuChantier, bloquerSiLecture, boutiquesVente, boutiquesVisibles, boutiqueParDefaut, estCompteFormation, boutiqueRetenue, refuserSaufRoles, refuserSaufAdminPrincipal, estAdminPrincipal, espaceDuCompte, ROLES_CAISSE, periodes, libelleCaisse, utilisateursDeLEspace } from "../lib/calculs";
import { BoutiqueTabs } from "../components/SelecteurBoutique";
import { DepotsChantier } from "../components/DepotsChantier";
import { etatsDesDepots } from "../lib/depotChantier";
import { HistoriqueArchive } from "../components/HistoriqueArchive";
import { activiteDuJour, joursAClôturer, estCloturee, alerteSaisieRecette, cloturesDepassees, messageClotureDepassee, phraseDuJour, questionClotureSansVente } from "../lib/cloture";
import { detailDuTiroir, destinationsPour, DEST_BANQUE, DEST_COMPTABLE, DEST_DG, DEST_TIROIR, SOURCE_ESPECES, ROLES_VERSEMENT, construireVersement, versementsDe, fondsAVerser, totalVerse, resumeCaisses, validationVersement, versementsAValiderParDG, versementsValidesParDG, messagesVersement, messageValidationVersement, libelleDestination, libelleVersementDu, libelleEcart, montantDifferent, messageJustification, critiqueRejet, rejeterVersement, rejetVersement, critiqueSortieTiroir } from "../lib/versements";
import { soldesMobiles, phraseNumeroMobile } from "../lib/caissesMobiles";
import { banquesReglees } from "../lib/banques";
import { remisesDe, remiseEnAttente, etatRemise, montantRemise, sourcesRemisePour, gerantsDeLaBoutique, gerantDesigne, destinatairesRemise, nomDuDesigne, critiqueRemiseTiroir, construireRemiseTiroir, critiqueConfirmation, confirmerRemise, critiqueAnnulation, annulerRemise, libelleSourceRemise } from "../lib/remiseTiroir";
import { envoiRemiseTiroir, envoiRemiseTiroirRecue } from "../lib/whatsappModeles";

// ============ CAISSE ============
export function Caisse({ db, save, profile, detailTiroirInitial = false, cible = null, onVoirDevis = null }) {
  const premiere = boutiqueParDefaut(db, profile, { ecran: "caisse" });
  const [bq, setBq] = useState(profile.boutique || premiere);
  // ⚠ Voir boutiqueRetenue (lib/calculs.js) : la valeur mémorisée peut être
  // vide (écran ouvert pendant la synchronisation d'ouverture) ou désigner
  // une boutique qui n'existe plus (supprimée, ou effacée par une
  // réinitialisation). Dans les deux cas, on repart de la boutique par
  // défaut plutôt que d'afficher un écran figé ou un nom fantôme.
  const boutique = boutiqueRetenue(db, profile, bq, { ecran: "caisse" });
  const [compte, setCompte] = useState("");
  // Timo (13/09/2026) : « un bouton RÉSUMÉ dans lequel on reprend les carrés »
  // — Fonds à verser / Total versé / Entrées / Sorties, une ligne par
  // boutique, le total en bas. Dans Caisse, pas dans le tableau de bord.
  const [resume, setResume] = useState(false);
  // 🏗 LES DÉPÔTS CHANTIER (Timo, 19/12/2026 : « je pensais que c'était dans
  // l'onglet caisse… A, lance avec le gérant aussi ») : sur la pastille
  // 🏗 DÉPÔT CHANTIER (administrateur) le tableau de TOUS les dépôts de l'espace
  // regardé ; chez un gérant (qui n'a que la caisse de sa boutique), un bloc
  // avec les dépôts des devis de SA boutique. Le MÊME composant que la pastille
  // du tableau de bord : rien n'est écrit deux fois.
  const dansMonEspaceCaisse = filtreEspaceAffichage(db, profile);
  const chantiersCaisse = (db.clients_installes || []).filter((c) => dansMonEspaceCaisse({ boutique: boutiqueDuChantier(db, c) }));
  const tousLesDepots = etatsDesDepots((db.ventes || []).filter(dansMonEspaceCaisse), chantiersCaisse, (db.dettes || []).filter(dansMonEspaceCaisse));
  // 🔔 Une notification cliquée (16/10/2026) : la boutique visée, résumé refermé.
  useCibleBoutique(cible, "caisse", setBq, profile, "caisse", () => setResume(false));
  // Timo (13/09/2026) : « ajouter période… devant RÉSUMÉ, appliquée aussi aux
  // boutiques » — la même liste que le tableau de bord (periodes()), « Depuis
  // le début » d'office : rien ne change tant qu'on ne touche pas au choix.
  const listePeriodes = periodes();
  const [periodeIndex, setPeriodeIndex] = useState(listePeriodes.length - 1);
  const periodeChoisie = listePeriodes[periodeIndex] || listePeriodes[listePeriodes.length - 1];
  const depuisLeDebut = periodeIndex === listePeriodes.length - 1;
  const periode = depuisLeDebut ? null : { du: periodeChoisie[1], au: periodeChoisie[2] };
  const libellePeriode = periodeChoisie[0];
  const [notes, setNotes] = useState("");
  const aujourdhui = today();
  // ⚠ Décision Timo (09/09/2026) : une journée avec des ventes et sans
  // clôture BLOQUE les ventes du lendemain (lib/cloture.js). L'écran doit
  // donc permettre de clôturer un jour PASSÉ : on choisit le jour, le plus
  // ancien jour en retard est proposé d'abord.
  const enRetard = joursAClôturer(db, boutique, aujourdhui, totalVente);
  // ⚠ Timo (11/09/2026, option « b ») : une journée clôturée dont la caisse a
  // bougé ensuite doit se RECLÔTURER — sinon la clôture ment en silence.
  const depassees = cloturesDepassees(db, boutique, totalVente);
  const jourReclôturable = (j) => depassees.some((d) => d.date === j);
  const [jourChoisi, setJourChoisi] = useState("");
  const t = jourChoisi && (enRetard.includes(jourChoisi) || jourReclôturable(jourChoisi) || jourChoisi === aujourdhui) ? jourChoisi : (enRetard[0] || aujourdhui);
  // Les chiffres du jour : UNE règle (activiteDuJour), la même que le blocage.
  const jour = activiteDuJour(db, boutique, t, totalVente);
  const { especesVentes, especesReglements, especesDepenses, versementsDuJour, fondsRemisDuJour, remisesDgDuJour, depensesSurFonds, rembourseAuFonds, detailReglements, theorique, recetteDuJour, sortiesJustifiees, fondsHier, recetteParPersonne, fondsPlafond, fondsReste, fondsEntame, fondsIntact, moyens } = jour;
  // Le piège de la capture du 09/09/2026 (écart 1 400) : la recette saisie à la place du tiroir.
  const alerteRecette = alerteSaisieRecette(compte, jour, fmt);
  // ⚠ Timo (15/09/2026), après avoir essayé le comptage obligatoire : « enlève
  // cette restriction de compter l'enveloppe… tant qu'elle a été entamée,
  // l'information suffit déjà. Elle est compensée automatiquement quand il y a
  // vente, et à la clôture le système informe combien a été restitué dans
  // l'enveloppe. C'est déjà suffisant. » La clôture INFORME donc, elle ne
  // demande RIEN : ni champ, ni écart, ni blocage.
  const dejaCloturee = estCloturee(db, boutique, t);
  const aReclôturer = depassees.find((d) => d.date === t) || null;
  const ancienneCloture = dejaCloturee ? (db.clotures || []).find((c) => c.boutique === boutique && String(c.date) === t) : null;
  const ecart = compte === "" ? null : Number(compte) - theorique;
  // Timo (12/09/2026) : « la clôture impossible s'il y a des dépenses liées à
  // la caisse qui ne sont pas validées » — jusqu'au jour clôturé inclus.
  const bloquantes = depensesBloquantCloture(db, boutique, t);
  const blocageCloture = motifBlocageCloture(bloquantes, fmt, dFR);
  // Les dépenses REJETÉES du jour qui étaient sorties du tiroir : le manque attendu, et qui le doit.
  const rejets = rejetsDuJour(db, boutique, t);

  const cloturer = async () => {
    if (refuserSaufRoles(profile, ROLES_CAISSE, "Faire la clôture du jour")) return;
    if (bloquerSiLecture(db, profile)) return;
    if (blocageCloture) { uAlert(blocageCloture); return; }
    if (compte === "") { uAlert("Comptez la caisse et saisissez le montant."); return; }
    // Timo (19/10/2026, « b ») : la journée EN COURS sans aucune vente se
    // clôture après une question — le lundi matin, le formulaire est prêt.
    const sansVente = questionClotureSansVente(t, aujourdhui, jour, libelleCaisse(boutique), dFR);
    if (sansVente && !await uConfirm(sansVente)) return;
    if (!await uConfirm(`Confirmer la clôture du ${dFR(t)} ?\n\n`
      + `Dans le tiroir hier soir : ${fmt(fondsHier)}\n`
      + `+ Recette du jour (ventes et encaissements) : ${fmt(recetteDuJour)}\n`
      + (remisesDgDuJour > 0 ? `+ Dotation de caisse (confirmée) : ${fmt(remisesDgDuJour)}\n` : "")
      + `− Sorties du jour (dépenses, versements) : ${fmt(sortiesJustifiees)}\n`
      + (rembourseAuFonds > 0 ? `− Rendu au fonds de caisse : ${fmt(rembourseAuFonds)}\n` : "")
      // Le fonds remis par le DG a SA ligne, sous un trait : ce n'est pas une
      // recette (Timo, 15/09/2026 — « ne pas mélanger le fonds aux ventes »).
      // 💼 L'enveloppe est GARDÉE À PART (Timo, 15/09/2026, réponse B) : elle
      // n'est pas dans le tiroir, elle n'entre dans aucun total — on la
      // rappelle seulement, pour information.
      + (fondsPlafond > 0 ? `\n💼 Fonds de caisse (gardé à part, PAS dans le tiroir) : ${fmt(fondsReste)}${fondsIntact ? " — intact" : ` — entamé de ${fmt(fondsEntame)}`}\n` : "")
      + (rembourseAuFonds > 0 ? `   Les recettes du jour lui ont restitué ${fmt(rembourseAuFonds)}.\n` : "")
      + `\n= À trouver dans le tiroir : ${fmt(theorique)}\n`
      + `Compté dans le tiroir : ${fmt(Number(compte))}\n`
      + `Écart de caisse : ${fmt(Number(compte) - theorique)}${alerteRecette ? "\n\n" + alerteRecette : ""}`)) return;
    // Une reclôture REMPLACE la clôture du jour, sans effacer son histoire :
    // l'ancienne photo reste dans `precedentes`, qui ne rétrécit jamais.
    const ancienne = db.clotures.find((c) => c.boutique === boutique && String(c.date) === t);
    const fiche = { id: ancienne?.id || uid(), date: t, boutique, theorique, compte: Number(compte), notes, par: profile.nom, cloture_le: aujourdhui,
      ...(ancienne ? { precedentes: [...(ancienne.precedentes || []), { theorique: ancienne.theorique, compte: ancienne.compte, par: ancienne.par, cloture_le: ancienne.cloture_le, notes: ancienne.notes || "" }] } : {}) };
    save({ ...db, clotures: [fiche, ...db.clotures.filter((c) => !(c.boutique === boutique && String(c.date) === t))] },
      `${ancienne ? "RECLÔTURE" : "Clôture"} du jour ${libelleCaisse(boutique)} — ${dFR(t)} : compté ${fmt(Number(compte))} (écart ${fmt(Number(compte) - theorique)})${t !== aujourdhui && !ancienne ? " — clôturée en retard" : ""}`);
    setCompte(""); setNotes(""); setJourChoisi("");
    uAlert(`Clôture du ${dFR(t)} enregistrée !`);
  };

  const liste = db.clotures.filter((c) => c.boutique === boutique);

  // ---- 💸 VERSEMENT DES FONDS (demande Timo, 09/09/2026) ----
  // Règle et écritures dans lib/versements.js. Vendeur, gérant, admin.
  // Chez le DG et BANQUE : validés par le DG (administrateur principal) ;
  // Chez le comptable : pointés « Encaissé » par le comptable.
  // ⚠ Cloisonnement : « Chez le comptable » (réelle, sans jumelle) n'est
  // proposée qu'en regardant le réel — jamais à un compte de formation.
  // Timo (10/09/2026) : « Destination de versement reste sur DG par défaut ».
  const destinationDefaut = DEST_DG;
  // ---- 📱 D'OÙ PART L'ARGENT (Timo, 21/09/2026) ----
  // « Si on a des pastilles mix/flooz, le versement se fera comment ? » — le
  // MÊME geste, avec une case de plus. Les espèces d'office : rien ne change
  // pour qui n'y touche pas.
  const [vers, setVers] = useState({ montant: "", montantTouche: false, source: SOURCE_ESPECES, destination: destinationDefaut, banque: "", bordereau: "", note: "" });
  // ➕ Le formulaire de versement est fermé d'office (FormulaireRepliable,
  // 06/10/2026) ; les carrés de la caisse et la liste des versements restent
  // visibles. Il se replie après un versement enregistré.
  const [versementOuvert, setVersementOuvert] = useState(false);
  // 🔍 Timo (10/10/2026) : « pourquoi on a dans le tiroir 115 200 ? » → le détail, ligne par ligne.
  const [detailTiroirOuvert, setDetailTiroirOuvert] = useState(detailTiroirInitial);
  const destinations = destinationsPour(espaceDuCompte(db, profile) === true, vers.source);
  // Les deux comptes mobiles de CETTE boutique (décision « 1b » : chaque
  // boutique a son numéro), lus — rien n'est écrit.
  const mobiles = soldesMobiles(db, boutique);
  const mobileChoisi = mobiles.find((m) => m.moyen === vers.source) || null;
  // ⚠ Le montant ATTENDU par le formulaire de versement est toujours le solde
  // depuis le début (un solde ne dépend pas d'une période) ; les carrés, eux,
  // suivent la période choisie.
  const aVerser = fondsAVerser(db, boutique, totalVente);
  const aVerserPeriode = fondsAVerser(db, boutique, totalVente, periode);
  const verse = totalVerse(db, boutique, aujourdhui, periode);
  // ⚠ Le montant ATTENDU dépend du compte qui se vide : le tiroir pour les
  // espèces, le solde du compte pour un versement mobile. Sans ça, la
  // justification obligatoire s'appuierait sur le mauvais chiffre.
  const attenduVersement = mobileChoisi ? Math.max(0, mobileChoisi.solde) : aVerser.aVerser;
  // Les boutiques de la rangée (vente + TERRAIN, espace regardé) : celles du RÉSUMÉ.
  const boutiquesResume = boutiquesVisibles(db, profile, [...boutiquesVente(db), ...(db.boutiques || []).filter((b) => b.terrain)]).map((b) => b.nom);
  const leResume = resume ? resumeCaisses(db, boutiquesResume, totalVente, aujourdhui, periode) : null;
  // L'historique des versements de toutes ces boutiques (Timo, 13/09/2026),
  // affiché par LE composant commun d'archivage (10 lignes, archives).
  const historiqueVersements = resume ? boutiquesResume.flatMap((b) => versementsDe(db, b)).filter((d) => !periode || (String(d.date).slice(0, 10) >= periode.du && String(d.date).slice(0, 10) <= periode.au)) : [];
  const mesVersements = versementsDe(db, boutique);
  // 💸 LE MONTANT SE PRÉ-REMPLIT (30/12/2026, Timo : « pour faire un versement, que le montant à verser se pré-remplisse
  // automatiquement ») : le montant ATTENDU (le tiroir, ou le solde du compte mobile choisi) tant qu'on n'a rien tapé ;
  // il suit la source choisie ; dès qu'on tape, c'est la saisie qui compte. Égal à l'attendu : aucune note à justifier.
  const montantAffiche = vers.montantTouche ? vers.montant : (attenduVersement > 0 ? String(attenduVersement) : "");
  const verser = async () => {
    if (refuserSaufRoles(profile, ROLES_VERSEMENT, "Verser les fonds")) return;
    if (bloquerSiLecture(db, profile)) return;
    if (!destinations.includes(vers.destination)) { uAlert("Cette destination n'est pas disponible dans l'espace regardé."); return; }
    const r = construireVersement(profile, { boutique, ...vers, montant: montantAffiche, attendu: attenduVersement });
    if (r.refus) { uAlert(r.refus); return; }
    const interne = vers.destination === DEST_TIROIR;
    const depuis = mobileChoisi ? `du compte ${mobileChoisi.court} de ${libelleCaisse(boutique)}` : `de ${libelleCaisse(boutique)}`;
    if (!await uConfirm(`Enregistrer le versement de ${fmt(Number(montantAffiche))} ${depuis} → ${libelleDestination(r.versement)} ?\n\n${interne
      ? "L'argent quitte le compte mobile et entre dans le tiroir : aucune validation n'est demandée, et la clôture du soir le verra."
      : `Il restera « en attente » jusqu'à sa validation par ${vers.destination === DEST_COMPTABLE ? "le comptable" : "le DG"}.`}`)) return;
    save({
      ...db,
      depenses: [r.sortie, ...(r.entree ? [r.entree] : []), ...(db.depenses || [])],
      messages: [...messagesVersement(db, profile, r.sortie), ...(db.messages || [])],
    }, `Versement de fonds ${fmt(Number(montantAffiche))} : ${libelleCaisse(boutique)} → ${libelleDestination(r.versement)} (par ${profile.nom})`);
    setVers({ montant: "", montantTouche: false, source: SOURCE_ESPECES, destination: destinationDefaut, banque: "", bordereau: "", note: "" });
    setVersementOuvert(false);
    uAlert(interne ? "Retrait enregistré : l'argent est passé du compte mobile au tiroir." : "Versement enregistré — en attente de validation.");
  };
  // Le DG valide les versements « Chez le DG » et « BANQUE » de toutes les
  // boutiques de l'espace regardé.
  const jeSuisDG = estAdminPrincipal(db, profile);
  // Timo (10/09/2026) : « si je suis dans Demakpoe, je vois les versements de
  // Demakpoe seul » — la boutique REGARDÉE, prise parmi celles de l'espace.
  const nomsDG = jeSuisDG ? boutiquesVisibles(db, profile, db.boutiques || []).map((b) => b.nom).filter((n) => n === boutique) : [];
  const aValiderDG = jeSuisDG ? versementsAValiderParDG(db, nomsDG) : [];
  const validesDG = jeSuisDG ? versementsValidesParDG(db, nomsDG) : [];
  const validerDG = async (d) => {
    if (refuserSaufAdminPrincipal(db, profile, "Valider un versement de fonds (DG)")) return;
    if (bloquerSiLecture(db, profile)) return;
    if (!await uConfirm(`${libelleVersementDu(d)} : valider la réception de ${fmt(d.montant)} versés par ${d.par} (${d.boutique}) → ${libelleDestination(d.versement)} ?${libelleEcart(d.versement) ? `\n\n⚠ ${libelleEcart(d.versement)}${d.versement.note ? ` — ${d.versement.note}` : ""}` : ""}`)) return;
    save({ ...db, depenses: db.depenses.map((x) => (x.id === d.id ? { ...x, versement_valide_le: today(), versement_valide_par: profile.nom } : x)), messages: [...messageValidationVersement(db, profile, d), ...(db.messages || [])] },
      `Versement de fonds VALIDÉ par le DG : ${fmt(d.montant)} de ${d.boutique} → ${libelleDestination(d.versement)}`);
  };
  // Timo (10/09/2026) : le DG peut REJETER un versement en attente, avec un
  // motif ; « l'argent doit retourner comme jamais versé » (lib/versements.js).
  const rejeterDG = async (d) => {
    if (refuserSaufAdminPrincipal(db, profile, "Rejeter un versement de fonds (DG)")) return;
    if (bloquerSiLecture(db, profile)) return;
    const motif = await uPrompt(`Rejeter ${libelleVersementDu(d).toLowerCase()} de ${fmt(d.montant)} (${d.boutique} → ${libelleDestination(d.versement)}) ?\n\nIndiquez le motif — obligatoire. L'argent sera considéré comme toujours en caisse à ${d.boutique}, et ${d.par} en sera prévenu.`, "");
    if (motif === null) return;
    const refus = critiqueRejet(db, d, motif, { estPrincipal: true, role: profile.role });
    if (refus) { uAlert(refus); return; }
    const r = rejeterVersement(db, profile, d, motif, today());
    save({ ...db, depenses: r.depenses, messages: [...r.messages, ...(db.messages || [])] }, r.journal);
  };

  // ---- 💵 LA REMISE DU DG AU TIROIR (Timo, 10/11/2026, « A b, B les trois,
  // C a, D… ») — règle : lib/remiseTiroir.js. Le principal enregistre, le
  // GÉRANT de la boutique confirme « ✅ Reçu » : rien ne compte avant.
  const enFormationRegardee = espaceDuCompte(db, profile) === true;
  const sourcesRemise = sourcesRemisePour(enFormationRegardee);
  const [remiseOuverte, setRemiseOuverte] = useState(false);
  const [rem, setRem] = useState({ montant: "", source: DEST_DG, banque: "", motif: "", date: today(), gerantId: "" });
  const personnesEspace = utilisateursDeLEspace(db, profile);
  const gerantsBq = gerantsDeLaBoutique(personnesEspace, boutique);
  const remises = remisesDe(db, boutique);
  const principaux = personnesEspace.filter((u) => u.role === "admin" && u.admin_principal === true && u.actif !== false);
  // 📲 « D » : le WhatsApp part du numéro BMI, sans question ni repli ; jamais
  // en formation (le mur = l'espace de la BOUTIQUE de la remise).
  const avisRemise = async (envois) => {
    const { envoyerRecuSansQuestion } = await import("../whatsapp.js");
    const notes = [];
    for (const { envoi, fiche, ref, noms } of envois) {
      if (!envoi) { notes.push(`📲 Aucun WhatsApp à ${fiche.nom} : sa fiche n'a pas de numéro (👥 Utilisateurs → ⋯ Gérer → 📞 Téléphone).`); continue; }
      const n = await envoyerRecuSansQuestion({ envoi, tel: fiche.tel, nom: fiche.nom, espaceFormation: enFormationRegardee, save, profile, ref, noms });
      if (n) notes.push(n);
    }
    return notes.join("\n");
  };
  const enregistrerRemise = async () => {
    if (refuserSaufAdminPrincipal(db, profile, "Faire une dotation de caisse à une boutique")) return;
    if (bloquerSiLecture(db, profile)) return;
    const refus = critiqueRemiseTiroir({ ...rem, aujourdhui: today(), gerants: gerantsBq, enFormation: enFormationRegardee, boutique: libelleCaisse(boutique) });
    if (refus) { uAlert(refus); return; }
    const source = libelleSourceRemise({ source: rem.source, banque: rem.banque });
    const pour = gerantDesigne(gerantsBq, rem.gerantId);
    if (!await uConfirm(`Dotation de caisse : ${fmt(Number(rem.montant))} en espèces pour le tiroir de ${libelleCaisse(boutique)}, remise à ${pour.nom} ?\n\nArgent venant de : ${source}\nMotif : ${rem.motif.trim()}\n\n⏳ Rien ne compte tant que ${pour.nom} n'a pas confirmé « ✅ Reçu » : ni dans le tiroir, ni dans la caisse « ${rem.source} ».\n📲 ${pour.nom} est prévenu par WhatsApp.`)) return;
    // La date est celle du jour : la remise compte de toute façon au moment
    // où le gérant confirme l'avoir reçue (pas de champ de date dans
    // 🔒 Caisse — le banc l'interdit depuis le 14/09/2026).
    const r = construireRemiseTiroir(profile, { boutique, ...rem, date: today(), pour });
    save({ ...db, depenses: [r.ligne, ...(db.depenses || [])] }, r.journal);
    setRem({ montant: "", source: DEST_DG, banque: "", motif: "", date: today(), gerantId: "" });
    setRemiseOuverte(false);
    const notes = await avisRemise(destinatairesRemise(gerantsBq, r.ligne).map((g) => ({
      fiche: g,
      envoi: envoiRemiseTiroir({ gerant: g.nom_complet || g.nom, tel: g.tel, montant: -r.ligne.montant, boutique: libelleCaisse(boutique), source, motif: r.ligne.remise_tiroir.motif, par: profile.nom, fmt }),
      ref: { remise_tiroir_id: r.ligne.id }, noms: { titre: "Avis de dotation de caisse", sujet: "L'avis de dotation de caisse" },
    })));
    uAlert(`💵 Dotation de caisse enregistrée — en attente de la confirmation du gérant.${notes ? `\n\n${notes}` : ""}`);
  };
  const confirmerReception = async (d) => {
    if (bloquerSiLecture(db, profile)) return;
    const frais = (db.depenses || []).find((x) => x.id === d.id) || d;
    const refus = critiqueConfirmation(frais, profile);
    if (refus) { uAlert(refus); return; }
    if (!await uConfirm(`Confirmez-vous avoir reçu la dotation de caisse de ${fmt(montantRemise(frais))} en espèces de ${frais.par}, pour le tiroir de ${libelleCaisse(frais.boutique)} ?\n\nL'argent comptera dans le tiroir à partir de maintenant (la clôture du jour le verra).`)) return;
    const quand = { date: today(), heure: heureCourte() };
    const r = confirmerRemise(frais, profile, quand);
    save({ ...db, depenses: (db.depenses || []).map((x) => (x.id === frais.id ? r.ligne : x)) }, r.journal);
    const source = libelleSourceRemise(frais.remise_tiroir);
    const notes = await avisRemise(principaux.filter((a) => a.id !== profile.id).map((a) => ({
      fiche: a,
      envoi: envoiRemiseTiroirRecue({ admin: a.nom_complet || a.nom, tel: a.tel, gerant: profile.nom, montant: montantRemise(frais), boutique: libelleCaisse(frais.boutique), quand: `${dFR(quand.date)} à ${quand.heure}`, source, fmt }),
      ref: { remise_tiroir_id: frais.id }, noms: { titre: "Avis de réception", sujet: "L'avis de réception" },
    })));
    uAlert(`✅ Réception confirmée : ${fmt(montantRemise(frais))} comptent maintenant dans le tiroir.${notes ? `\n\n${notes}` : ""}`);
  };
  const annulerLaRemise = async (d) => {
    if (refuserSaufAdminPrincipal(db, profile, "Annuler une dotation de caisse")) return;
    if (bloquerSiLecture(db, profile)) return;
    const frais = (db.depenses || []).find((x) => x.id === d.id) || d;
    const motif = await uPrompt(`Annuler la dotation de caisse de ${fmt(montantRemise(frais))} pour ${libelleCaisse(frais.boutique)} ?\n\nIndiquez le motif — obligatoire.`, "");
    if (motif === null) return;
    const refus = critiqueAnnulation(frais, motif);
    if (refus) { uAlert(refus); return; }
    const r = annulerRemise(frais, profile, motif, today());
    save({ ...db, depenses: (db.depenses || []).map((x) => (x.id === frais.id ? r.ligne : x)) }, r.journal);
  };
  const jeSuisGerantIci = profile.role === "gerant" && profile.boutique === boutique;
  const voitRemises = jeSuisDG || jeSuisGerantIci || remises.length > 0 && ["admin", "gerant"].includes(profile.role);

  // ---- 💼 LES AVANCES DE FRAIS À REMBOURSER (Timo, 12/09/2026) ----
  // L'employé a payé de sa poche ; une fois que la dépense compte (validée,
  // ou sous le seuil), on la lui rembourse : en espèces depuis la caisse
  // (gérant, admin), avec le salaire du mois ou par le DG (admin).
  const avances = avancesARembourser(db, boutique);
  const rembourser = async (d, moyen) => {
    if (bloquerSiLecture(db, profile)) return;
    let mois;
    if (moyen === MOYEN_REMB_SALAIRE) {
      const refusAvant = critiqueRemboursement(d, moyen, profile, { mois: today().slice(0, 7) });
      if (refusAvant) { uAlert(refusAvant); return; }
      mois = await demanderMois(`Sur quelle paie porter le remboursement de ${fmt(d.montant)} à ${d.par} ?`);
      if (mois === null) return;
    }
    const refus = critiqueRemboursement(d, moyen, profile, { mois });
    if (refus) { uAlert(refus); return; }
    // Timo (15/09/2026), sur l'employé qui a avancé de sa poche : « elle
    // attendra que le tiroir soit capable et après validation elle reprend son
    // argent ». Un remboursement en ESPÈCES vide le tiroir comme une dépense :
    // même règle (critiqueSortieTiroir). Le salaire et le DG n'y touchent pas.
    if (moyen === "caisse") {
      const refusT = critiqueSortieTiroir({
        tiroir: aVerser.montant + aVerser.resteFonds, fondsFixe: aVerser.resteFonds,
        montant: Number(d.montant), geste: "Ce remboursement", boutique, avecAvance: false,
      });
      if (refusT) { uAlert(refusT); return; }
    }
    if (!await uConfirm(`Rembourser à ${d.par} l'avance de ${fmt(d.montant)} (${d.description || d.categorie} du ${dFR(d.date)}) — ${libelleMoyenRemb(moyen).toLowerCase()}${mois ? ` (${mois})` : ""} ?${moyen === "caisse" ? `\n\nLa sortie sera enregistrée aujourd'hui dans la caisse de ${libelleCaisse(boutique)}.` : ""}`)) return;
    const r = rembourserAvance(db, profile, d, moyen, today(), { mois });
    if (r.refus) { uAlert(r.refus); return; }
    save({ ...db, depenses: r.depenses, users: r.users, messages: [...r.messages, ...(db.messages || [])] }, r.journal);
  };

  // ⚠ Cloisonnement : aucune boutique de l'espace du compte connecté —
  // on n'affiche PAS le formulaire, plutôt que de le laisser écrire dans la
  // boutique de repli (voir boutiqueParDefaut dans lib/calculs.js).
  if (!boutique) return <AucuneBoutique formation={estCompteFormation(db, profile)} />;
  return (
    <div className="space-y-4">
      {/* Timo (13/09/2026) : « dès qu'on quitte le résumé pour revenir sur les
          boutiques, l'écran ne se recouvre pas » — un clic sur une boutique
          REFERME le résumé. Le sélecteur de période est sur la même ligne,
          devant RÉSUMÉ, et vaut pour le résumé ET la boutique regardée. */}
      {/* Capture Timo (13/09/2026) : « même sur résumé, la boutique est toujours
          sélectionnée » — en mode RÉSUMÉ, aucune pastille de boutique n'est allumée
          (la boutique mémorisée reste en place pour le retour). */}
      {!profile.boutique && <BoutiqueTabs ecran="caisse" db={db} value={resume ? "" : bq} onChange={(nom) => { setBq(nom); setResume(false); }} avecTerrain profile={profile}
        extra={<>
          <button onClick={() => setResume((r) => !r)} className={`px-4 py-1.5 rounded-full text-sm font-bold border ${resume ? "bg-slate-800 text-white border-slate-800" : "bg-white border-slate-300 text-slate-600"}`}>📊 RÉSUMÉ</button>
          {/* Capture Timo (13/09/2026) : « avec mention Période, comme c'est fait dans
              le tableau de bord », puis « ramener période devant résumé » → option 1 :
              à DROITE de RÉSUMÉ, sur la même ligne. */}
          <div className="flex items-center gap-2"><div className="font-bold text-slate-800">Période :</div>
            <select className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white" value={periodeIndex} onChange={(e) => setPeriodeIndex(Number(e.target.value))} title="Période des carrés (boutique et résumé)">
              {listePeriodes.map(([label], i) => <option key={i} value={i}>{label}</option>)}
            </select>
          </div>
        </>} />}
      {resume && leResume && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
          <div className="px-4 py-3 font-bold text-slate-800 border-b border-slate-200 bg-slate-50">📊 Résumé des caisses <span className="text-sm font-normal text-slate-500">· une ligne par boutique, rejetés exclus · {libellePeriode}{!depuisLeDebut ? " (fonds à verser = solde à la fin de la période)" : ""}</span></div>
          <table className="w-full text-sm min-w-[860px]">
            <thead><tr className="text-xs text-slate-500 uppercase bg-slate-100">
              {[["Boutique", "text-left"], ["Fonds à verser", "text-right"], ["Fonds de caisse", "text-right"], ["Total versé", "text-right"], ["Entrées", "text-right"], ["Sorties (versements compris)", "text-right"]].map(([h, al]) => <th key={h} className={`${al} px-3 py-2 whitespace-nowrap`}>{h}</th>)}
            </tr></thead>
            <tbody>
              {leResume.lignes.map((l) => {
                const retard = joursAClôturer(db, l.boutique, aujourdhui, totalVente).length;
                return (
                  <tr key={l.boutique} className="border-t border-slate-100">
                    <td className="px-3 py-2"><div className="font-semibold text-slate-800">{libelleCaisse(l.boutique)}</div>{retard > 0 && <div className="text-xs font-bold text-red-600">⚠ {retard} jour{retard > 1 ? "s" : ""} sans clôture</div>}</td>
                    <td className={`px-3 py-2 tabular-nums text-right font-bold ${l.solde < 0 ? "text-red-600" : ""}`}>{fmt(l.fondsFixe > 0 ? l.aVerser : l.solde)}{l.fondsFixe > 0 && <div className="text-xs font-normal text-slate-400">solde {fmt(l.solde)}</div>}{l.dernierVersement && <div className="text-xs font-normal text-slate-400">dernier versement le {dFR(l.dernierVersement)}</div>}</td>
                    <td className={`px-3 py-2 tabular-nums text-right ${l.fondsPlafond > 0 && l.resteFonds < l.fondsPlafond ? "text-amber-700 font-bold" : ""}`}>{l.fondsPlafond > 0 ? fmt(l.resteFonds) : "—"}{l.fondsPlafond > 0 && <div className="text-xs font-normal text-slate-400">gardé à part{l.resteFonds < l.fondsPlafond ? ` · entamé de ${fmt(l.fondsPlafond - l.resteFonds)}` : " · intact"}</div>}{l.fondsPlafond === 0 && l.fondsFixe > 0 && <div className="text-xs font-normal text-red-700">réglé {fmt(l.fondsFixe)}, jamais remis</div>}{l.fondsRemis > 0 && <div className="text-xs font-normal text-slate-400">remis par le DG {fmt(l.fondsRemis)}</div>}</td>
                    <td className="px-3 py-2 tabular-nums text-right">{fmt(l.verse)}<div className="text-xs text-slate-400">ce mois {fmt(l.verseCeMois)}{l.verseEnAttente > 0 ? <span className="text-amber-700"> · en attente {fmt(l.verseEnAttente)}</span> : null}</div></td>
                    <td className="px-3 py-2 tabular-nums text-right text-emerald-700">{fmt(l.entrees)}</td>
                    <td className="px-3 py-2 tabular-nums text-right">− {fmt(l.sorties)}</td>
                  </tr>
                );
              })}
              <tr className="border-t-2 border-slate-300 bg-slate-50 font-bold">
                <td className="px-3 py-2">TOTAL</td>
                <td className={`px-3 py-2 tabular-nums text-right ${leResume.total.solde < 0 ? "text-red-600" : ""}`}>{fmt(leResume.total.fondsFixe > 0 ? leResume.total.aVerser : leResume.total.solde)}{leResume.total.fondsFixe > 0 && <div className="text-xs font-normal text-slate-400">soldes {fmt(leResume.total.solde)}</div>}</td>
                <td className="px-3 py-2 tabular-nums text-right">{leResume.total.fondsPlafond > 0 ? fmt(leResume.total.resteFonds) : "—"}{leResume.total.fondsFixe > 0 && <div className="text-xs font-normal text-slate-400">réglés {fmt(leResume.total.fondsFixe)}</div>}</td>
                <td className="px-3 py-2 tabular-nums text-right">{fmt(leResume.total.verse)}<div className="text-xs font-normal text-slate-400">ce mois {fmt(leResume.total.verseCeMois)}{leResume.total.verseEnAttente > 0 ? <span className="text-amber-700"> · en attente {fmt(leResume.total.verseEnAttente)}</span> : null}</div></td>
                <td className="px-3 py-2 tabular-nums text-right text-emerald-700">{fmt(leResume.total.entrees)}</td>
                <td className="px-3 py-2 tabular-nums text-right">− {fmt(leResume.total.sorties)}</td>
              </tr>
            </tbody>
          </table>
          <div className="px-4 py-2 font-bold text-slate-800 border-t border-b border-slate-200 bg-slate-50 text-sm">💸 Historique des versements <span className="font-normal text-slate-500">· toutes les boutiques du résumé, du plus récent au plus ancien · {libellePeriode}</span></div>
          <HistoriqueArchive lignes={historiqueVersements} dateDe={(d) => d.date} aujourdhui={aujourdhui} vide="Aucun versement." titreArchives="Versements archivés"
            entete={<thead className="sticky top-0"><tr className="text-xs text-slate-500 uppercase bg-slate-100">{[["Date", "text-left"], ["Boutique", "text-left"], ["Montant", "text-right"], ["Destination", "text-left"], ["Statut", "text-left"]].map(([h, al]) => <th key={h} className={`${al} px-3 py-2 whitespace-nowrap`}>{h}</th>)}</tr></thead>}
            rendre={(d) => {
              const v = validationVersement(db, d);
              return (
                <tr key={d.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 whitespace-nowrap">{dFR(d.date)}</td>
                  <td className="px-3 py-2 font-semibold">{d.boutique}</td>
                  <td className={`px-3 py-2 tabular-nums text-right font-bold ${rejetVersement(d) ? "line-through text-red-700" : ""}`}>{fmt(d.versement.montant)}</td>
                  <td className="px-3 py-2">{libelleDestination(d.versement)}{libelleEcart(d.versement) ? <span className="text-xs text-red-600"> · {libelleEcart(d.versement)}</span> : null}</td>
                  <td className="px-3 py-2 text-xs whitespace-nowrap">{rejetVersement(d) ? <span className="text-red-700">✖ rejeté le {dFR(d.versement_rejete_le)}</span> : v ? <span className="text-green-700">✅ validé le {dFR(v.le)} par {v.par}</span> : <span className="text-amber-700">⏳ en attente</span>}</td>
                </tr>
              );
            }} />
        </div>
      )}
      {/* Timo (13/09/2026) : « dans résumé, ne plus afficher autre chose que le
          résumé des caisses » — versements, avances, clôture disparaissent. */}
      {!resume && (<>
      {/* Timo (09/09/2026) : « sans versement, rien n'apparaît » — l'encadré
          du DG est PERMANENT : vide, il le dit, et montre les derniers validés. */}
      {/* Timo (18/11/2026) : « mettre les 2 cartes côte à côte… compacter » — sur ordinateur les petits blocs vont par deux ; un bloc VIDE se réduit à une ligne ; téléphone : l'un sous l'autre. */}
      {(() => {
        const sur = (db.boutiques || []).find((b) => b.nom === boutique);
        const caisseDepot = profile.role === "admin" && !!sur?.terrain;
        const lesMiens = profile.role === "gerant" && profile.boutique ? tousLesDepots.filter((d) => d.boutique === profile.boutique) : [];
        if (caisseDepot) return <div className="mb-3" data-depots-caisse="tous"><DepotsChantier depots={tousLesDepots} db={db} save={save} profile={profile} onVoirDevis={onVoirDevis} /></div>;
        if (profile.role === "gerant" && profile.boutique) return (
          <div className="mb-3" data-depots-caisse="boutique">
            <CarteRepliable titre={<span className="text-sky-800">{`🏗 Dépôts chantier de ma boutique (${lesMiens.length})`}</span>} vide={lesMiens.length === 0} resume="Aucun dépôt" ouvertParDefaut={false}
              explication="L'argent que les clients ont déposé pour leurs chantiers (devis avec installation) : ce qui a servi au matériel, ce qui reste, et ce que vous pouvez en verser.">
              <DepotsChantier depots={lesMiens} db={db} save={save} profile={profile} onVoirDevis={onVoirDevis} />
            </CarteRepliable>
          </div>
        );
        return null;
      })()}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-stretch lg:[&>*:only-child]:col-span-2" data-blocs-caisse>
      {jeSuisDG && (
        <Panel boutique={boutique} className="h-full lg:has-[details[open]]:col-span-2" data-bloc-dg>
          <CarteRepliable vide={aValiderDG.length === 0} tonAttente={aValiderDG.length > 0} badge={<Badge boutique={boutique} />}
            titre={`💸 Versements à valider par le DG (${aValiderDG.length})`} resume="Aucun en attente"
            explication="Aucun versement en attente de votre validation (Chez le DG, BANQUE).">
          <div className="space-y-1">
            {aValiderDG.map((d) => (
              <div key={d.id} data-ligne={d.id} className="flex items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm">
                <div><b>{libelleVersementDu(d)}</b> — <b className="text-base tabular-nums">{fmt(d.montant)}</b> — {d.boutique} → {libelleDestination(d.versement)}
                  <div className="text-xs text-slate-500">versé par {d.par}{libelleEcart(d.versement) ? <span className="text-red-600"> · {libelleEcart(d.versement)}</span> : null}{d.versement.note ? ` · ${d.versement.note}` : ""}</div>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => validerDG(d)} className="text-xs font-bold text-white bg-green-700 rounded px-2 py-1 hover:bg-green-800 whitespace-nowrap">✅ Valider</button>
                  <button onClick={() => rejeterDG(d)} className="text-xs font-bold text-white bg-red-700 rounded px-2 py-1 hover:bg-red-800 whitespace-nowrap">✖ Rejeter</button>
                </div>
              </div>
            ))}
          </div>
          {validesDG.length > 0 && (
            <details className="mt-2 group" data-versements-traites-repli>
              <summary className="text-xs font-bold text-slate-500 uppercase cursor-pointer select-none">Derniers versements traités ({Math.min(validesDG.length, 10)}) <span className="font-normal normal-case">— cliquer pour voir</span></summary>
              <div className="max-h-[260px] overflow-auto mt-1" data-versements-traites>
                <table className="w-full text-sm min-w-[680px]">
                  <thead className="sticky top-0 z-10"><tr className="text-[11px] text-slate-500 uppercase bg-slate-100">
                    <th className={`text-left px-3 py-2 whitespace-nowrap ${enTeteFige()}`}>Origine</th>
                    <th className="text-left px-3 py-2">Date</th><th className="text-left px-3 py-2 whitespace-nowrap">De → Vers</th>
                    <th className="text-right px-3 py-2">Montant</th><th className="text-left px-3 py-2">Statut</th></tr></thead>
                  <tbody>
                    {validesDG.slice(0, 10).map((d) => (
                      <tr key={d.id} className="border-t border-slate-100">
                        <td className={`px-3 py-2 font-semibold ${celluleFigee("bg-white")}`}>{libelleVersementDu(d).replace(/ du \d{2}\/\d{2}\/\d{4}$/, "")}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{dFR(d.date)}</td>
                        <td className="px-3 py-2 whitespace-nowrap">{d.boutique} <span className="text-slate-400">→</span> {libelleDestination(d.versement)}{libelleEcart(d.versement) ? <div className="text-xs text-red-600">{libelleEcart(d.versement)}</div> : null}</td>
                        <td className={`px-3 py-2 text-right tabular-nums font-bold whitespace-nowrap ${rejetVersement(d) ? "line-through text-red-700" : "text-slate-900"}`}>{fmt(d.versement.montant)}</td>
                        <td className="px-3 py-2 whitespace-nowrap">
                          {rejetVersement(d)
                            ? <><span className="inline-block px-2 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-200">✖ Rejeté</span><div className="text-xs text-slate-500">{dFR(d.versement_rejete_le)} · {d.versement_rejete_par}</div>{d.versement_rejet_motif ? <div className="text-xs text-slate-500 whitespace-normal max-w-[220px]">{d.versement_rejet_motif}</div> : null}</>
                            : <><span className="inline-block px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">✔ Validé</span><div className="text-xs text-slate-500">{dFR(d.versement_valide_le)} · {d.versement_valide_par}</div></>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}
          </CarteRepliable>
        </Panel>
      )}
      {(avances.length > 0 || ROLES_REMB_CAISSE.includes(profile.role)) && (
        <Panel boutique={boutique} className="h-full">
          <CarteRepliable vide={avances.length === 0} badge={<Badge boutique={boutique} />} titre={`💼 Avances de frais à rembourser (${avances.length})`}
            resume={`Aucune pour ${libelleCaisse(boutique)}`}
            explication="En espèces : gérant ou administrateur, la sortie compte dans le tiroir du jour (ce n'est pas une nouvelle charge). Avec le salaire ou par le DG : administrateur. L'employé est prévenu.">
          <div className="space-y-1">
            {avances.map((d) => (
              <div key={d.id} className="flex items-center justify-between gap-2 flex-wrap rounded-lg border border-sky-200 bg-white px-3 py-2 text-sm">
                <div><b>{d.par}</b> — <b className="text-base tabular-nums">{fmt(d.montant)}</b> — {d.categorie}{d.description ? ` — ${d.description}` : ""}
                  <div className="text-xs text-slate-500">dépense du {dFR(d.date)} · payée de sa poche</div>
                </div>
                <div className="flex gap-1 shrink-0 flex-wrap">
                  {MOYENS_REMBOURSEMENT.map(([code, libelle]) => (
                    <button key={code} onClick={() => rembourser(d, code)} title={libelle}
                      className={`text-xs font-bold rounded px-2 py-1 whitespace-nowrap ${code === "caisse" ? "text-white bg-green-700 hover:bg-green-800" : "text-slate-800 bg-slate-100 border border-slate-300 hover:bg-slate-200"}`}>
                      {code === "caisse" ? "💵 Rembourser en espèces" : code === "salaire" ? "🧾 Avec le salaire" : "👤 Par le DG"}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          </CarteRepliable>
        </Panel>
      )}
      </div>
      {/* 💵 LA REMISE DU DG AU TIROIR (Timo, 10/11/2026) — le principal
          enregistre, le gérant de la boutique confirme « ✅ Reçu ». */}
      {voitRemises && (
        <Panel boutique={boutique}>
          <CarteRepliable vide={remises.length === 0} badge={<Badge boutique={boutique} />} titre={`💵 Dotations de caisse (${remises.filter(remiseEnAttente).length} en attente)`} resume={`Aucune pour ${libelleCaisse(boutique)}`}>
          <span data-remises-tiroir hidden />
          {jeSuisDG && (
            <FormulaireRepliable ouvert={remiseOuverte} onOuvrir={() => setRemiseOuverte(true)} onFermer={() => setRemiseOuverte(false)}
              bouton="💵 Dotation de caisse" titre={`Dotation de caisse — ${libelleCaisse(boutique)}`}>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3" data-formulaire-remise-tiroir>
                <Field label="Montant de la dotation (F)"><input type="number" inputMode="numeric" className={inputCls} value={rem.montant} onChange={(e) => setRem({ ...rem, montant: e.target.value })} /></Field>
                <Field label="D'où vient l'argent ?">
                  <select className={inputCls} value={rem.source} data-choix="source-remise" onChange={(e) => setRem({ ...rem, source: e.target.value, banque: "" })}>
                    {sourcesRemise.map((x) => <option key={x} value={x}>{x}</option>)}
                  </select>
                </Field>
                {rem.source === DEST_BANQUE && (banquesReglees(db).length > 0 ? (
                  <Field label="Banque">
                    <select className={inputCls} value={rem.banque} onChange={(e) => setRem({ ...rem, banque: e.target.value })}>
                      <option value="">— Choisir la banque —</option>
                      {banquesReglees(db).map((b) => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </Field>
                ) : <Field label="Nom de la banque"><input className={inputCls} value={rem.banque} onChange={(e) => setRem({ ...rem, banque: e.target.value })} /></Field>)}
                {gerantsBq.length > 1 && (
                  <Field label="Remise à">
                    <select className={inputCls} value={rem.gerantId} data-choix="gerant-remise" onChange={(e) => setRem({ ...rem, gerantId: e.target.value })}>
                      <option value="">— Choisir —</option>
                      {gerantsBq.map((g) => <option key={g.id} value={g.id}>{g.nom}</option>)}
                    </select>
                  </Field>
                )}
                <div className="sm:col-span-2 lg:col-span-3"><Field label="Motif"><input className={inputCls} value={rem.motif} placeholder="Ex : monnaie pour rendre" onChange={(e) => setRem({ ...rem, motif: e.target.value })} /></Field></div>
                <div className="flex items-end"><button onClick={enregistrerRemise} className={btnDark}>💵 Enregistrer</button></div>
              </div>
              <div className="text-xs text-slate-500 mt-2">{gerantsBq.length ? `${gerantsBq.length > 1 ? "Le gérant choisi" : gerantsBq[0].nom} devra confirmer « ✅ Reçu » : rien ne compte avant (ni dans le tiroir, ni dans la caisse d'où vient l'argent). L'argent entre tout entier dans le tiroir, pas dans l'enveloppe du fonds de caisse.` : `⚠ ${libelleCaisse(boutique)} n'a aucun gérant actif : personne ne pourrait confirmer.`}</div>
            </FormulaireRepliable>
          )}
          {remises.length > 0 && (
          <div className="overflow-x-auto mt-2" data-dotations-tableau>
            <table className="w-full text-sm">
              <thead><tr className="text-[11px] text-slate-500 uppercase bg-slate-100">
                <th className={`text-left px-3 py-2 whitespace-nowrap ${enTeteFige()}`}>Source</th>
                <th className="text-left px-3 py-2">Date</th><th className="text-left px-3 py-2">Motif</th>
                <th className="text-right px-3 py-2">Montant</th><th className="text-left px-3 py-2">Statut</th></tr></thead>
              <tbody>
                {remises.slice(0, 15).map((d) => {
                  const e = etatRemise(d);
                  const r = d.remise_tiroir;
                  return (
                    <tr key={d.id} data-ligne={d.id} data-remise-tiroir={e} className={`border-t border-slate-100 ${e === "attente" ? "bg-amber-50" : e === "annulee" ? "text-slate-500" : ""}`}>
                      <td className={`px-3 py-2 font-semibold ${celluleFigee(e === "attente" ? "bg-amber-50" : "bg-white")}`}>{libelleSourceRemise(r)}<div className="text-xs font-normal text-slate-500">remis par {d.par}{nomDuDesigne(d) ? ` à ${nomDuDesigne(d)}` : ""}</div></td>
                      <td className="px-3 py-2 whitespace-nowrap">{dFR(d.date)}</td>
                      <td className="px-3 py-2">{r.motif}</td>
                      <td className={`px-3 py-2 text-right tabular-nums font-bold whitespace-nowrap ${e === "annulee" ? "line-through" : ""}`}>{fmt(montantRemise(d))}</td>
                      <td className="px-3 py-2">
                        {e === "attente" && <><span className="inline-block px-2 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">⏳ En attente</span><div className="text-xs text-amber-800">de la confirmation {nomDuDesigne(d) ? `de ${nomDuDesigne(d)}` : "du gérant"} — ne compte pas encore</div></>}
                        {e === "recue" && <><span className="inline-block px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">✔ Reçu</span><div className="text-xs text-slate-500">{dFR(r.recue_le)}{r.recue_heure ? ` ${r.recue_heure}` : ""} · {r.recue_par} · dans le tiroir</div></>}
                        {e === "annulee" && <><span className="inline-block px-2 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-200">✖ Annulée</span><div className="text-xs text-slate-500">{dFR(r.annulee_le)} · {r.annulee_par} — {r.annulee_motif}</div></>}
                        {e === "attente" && (
                          <div className="flex gap-1 mt-1">
                            {jeSuisGerantIci && (!r.pour_id || String(r.pour_id) === String(profile.id)) && <BoutonEnvoi onClick={() => confirmerReception(d)} className="text-xs font-bold text-white bg-green-700 rounded px-2 py-1 hover:bg-green-800 whitespace-nowrap" data-confirmer-remise>✅ Reçu</BoutonEnvoi>}
                            {jeSuisDG && <button onClick={() => annulerLaRemise(d)} className="text-xs font-bold text-white bg-red-700 rounded px-2 py-1 hover:bg-red-800 whitespace-nowrap">✕ Annuler</button>}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          )}
          </CarteRepliable>
        </Panel>
      )}
      <Panel boutique={boutique}>
        <CarteRepliable titre="💸 Verser les fonds" badge={<Badge boutique={boutique} />}>
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-3">
          <Carre label="Fonds à verser" valeur={fmt(aVerserPeriode.montant)} valeurClass={aVerserPeriode.montant < 0 ? "text-red-600" : ""}
            detail={`Tiroir${depuisLeDebut ? "" : ` à la fin de : ${libellePeriode}`}${aVerserPeriode.dernierVersement ? ` · depuis le ${dFR(aVerserPeriode.dernierVersement)}` : ""}`}
            explication={`Le tiroir : ce qui doit s'y trouver${depuisLeDebut ? "" : ` à la fin de : ${libellePeriode}`}${aVerserPeriode.dernierVersement ? `, depuis le dernier versement du ${dFR(aVerserPeriode.dernierVersement)}` : ""}.${aVerserPeriode.fondsPlafond > 0 ? " Le fonds de caisse est gardé à part : il n'est pas là-dedans." : ""}`} />
          {/* Timo (14/09/2026) : « il ne faut pas mélanger le fonds de caisse avec ce
              qu'on va verser » — le fonds a SON carré : ce qu'il en reste dans le tiroir. */}
          {(aVerserPeriode.fondsFixe > 0 || aVerserPeriode.fondsRemis > 0) && (
            <Carre data-carre="fonds-de-caisse" label="Fonds de caisse" valeur={aVerserPeriode.fondsFixe > 0 ? fmt(aVerserPeriode.resteFonds) : "—"}
              valeurClass={aVerserPeriode.fondsFixe > 0 && aVerserPeriode.fondsEntame > 0 ? "text-amber-700" : ""}
              detail={aVerserPeriode.fondsFixe > 0 ? `Fixe ${fmt(aVerserPeriode.fondsFixe)} · ${aVerserPeriode.fondsIntact ? "intact" : `entamé de ${fmt(aVerserPeriode.fondsEntame)}`}` : "Aucun fonds réglé"}
              explication={`Gardé à part, jamais dans le tiroir · ${aVerserPeriode.fondsFixe > 0 ? (aVerserPeriode.fondsIntact ? "intact" : `il en reste ${fmt(aVerserPeriode.resteFonds)} · entamé de ${fmt(aVerserPeriode.fondsEntame)}`) : "aucun fonds réglé (⚙ Paramètres → Boutiques → 💼 Fonds de caisse)"}${aVerserPeriode.fondsRemis > 0 ? ` · remis par le DG ${fmt(aVerserPeriode.fondsRemis)}${aVerserPeriode.derniereRemise ? ` (le ${dFR(aVerserPeriode.derniereRemise)})` : ""}` : ""}`} />
          )}
          {/* Timo (13/09/2026) : « ajouter un carré présentant le total versé » — rejetés exclus. */}
          <Carre label={`Total versé${depuisLeDebut ? "" : ` · ${libellePeriode}`}`} valeur={fmt(verse.total)}
            detail={(depuisLeDebut || verse.enAttente > 0) ? <>{depuisLeDebut ? `Ce mois : ${fmt(verse.ceMois)}` : ""}{verse.enAttente > 0 ? <span className="text-amber-700">{depuisLeDebut ? " · " : ""}en attente {fmt(verse.enAttente)}</span> : null}</> : null} />
          <Carre label={`Entrées${depuisLeDebut ? "" : ` · ${libellePeriode}`}`} valeur={fmt(aVerserPeriode.ventes + aVerserPeriode.reglements)} valeurClass="text-emerald-700"
            detail="Ventes et règlements" explication={aVerserPeriode.fondsRemis > 0 ? `Hors fonds de caisse remis ${fmt(aVerserPeriode.fondsRemis)} (il va dans l'enveloppe).` : null} />
          <Carre label={`Sorties${depuisLeDebut ? "" : ` · ${libellePeriode}`}`} valeur={`− ${fmt(aVerserPeriode.depenses)}`}
            detail="Dépenses et versements" explication={aVerserPeriode.retraits > 0 ? `Versements compris. Dont ${fmt(aVerserPeriode.retraits)} entrés depuis un compte mobile (comptés en Entrées).` : "Versements compris."} />
          {/* ---- 📱 LES COMPTES MOBILES (Timo, 21/09/2026) ----
              « Comment savoir que sur T-Money il reste 120 mil et non 160 mil…
              et que l'administrateur aussi, sans sortir sa calculatrice, ait
              tout sous ses yeux. » Le solde se LIT, rien n'est écrit. Un carré
              ne s'affiche que si le compte SERT (un mouvement, ou un numéro
              réglé) : pas de carte à zéro sur une boutique qui n'a pas Flooz. */}
          {mobiles.filter((m) => m.mouvements > 0 || m.numero).map((m) => (
            <div key={m.caisse} className="bg-white rounded-lg p-3 border border-slate-200" data-carre={`mobile-${m.champ}`}>
              <div className="text-xs text-slate-500">📱 {m.court}</div>
              <div className={`font-bold tabular-nums ${m.solde < 0 ? "text-red-600" : ""}`}>{fmt(m.solde)}</div>
              <div className="text-xs text-slate-400">{phraseNumeroMobile(m.numero)} · ce qui reste sur le compte, d'après les saisies</div>
            </div>
          ))}
        </div>
        {/* 🔍 Le détail du tiroir (Timo, 10/10/2026, « a ensuite b ») : le
            gérant et l'administrateur retrouvent, ligne par ligne, d'où vient
            le chiffre du carré « Fonds à verser ». Une lecture, rien d'écrit. */}
        {ROLES_VERSEMENT.includes(profile.role) && (
          <div className="mb-3">
            <button type="button" data-ouvrir-detail-tiroir onClick={() => setDetailTiroirOuvert((o) => !o)}
              className="rounded-lg border border-sky-300 bg-white px-3 py-1.5 text-sm font-semibold text-sky-800">
              🔍 {detailTiroirOuvert ? "Fermer le détail du tiroir" : "Détail du tiroir"}
            </button>
            {detailTiroirOuvert && <DetailTiroir detail={detailDuTiroir(db, boutique, totalVente)} boutique={boutique} />}
          </div>
        )}
        {ROLES_VERSEMENT.includes(profile.role) && (
          <FormulaireRepliable ouvert={versementOuvert} onOuvrir={() => setVersementOuvert(true)} onFermer={() => setVersementOuvert(false)}
            bouton="💸 Faire un versement" titre="Nouveau versement">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* ⚠ La case n'apparaît que si la boutique A un compte mobile qui
                sert : sur une boutique qui n'encaisse qu'en espèces, le
                formulaire reste exactement celui d'avant. */}
            {mobiles.some((m) => m.mouvements > 0 || m.numero) && (
              <Field label="D'où part l'argent ?">
                <select className={inputCls} value={vers.source} data-choix="source-versement"
                  onChange={(e) => setVers({ ...vers, source: e.target.value, destination: destinationDefaut, banque: "", bordereau: "", note: "", montant: "", montantTouche: false })}>
                  <option value={SOURCE_ESPECES}>Le tiroir (espèces) — {fmt(aVerser.aVerser)}</option>
                  {mobiles.filter((m) => m.mouvements > 0 || m.numero).map((m) => (
                    <option key={m.moyen} value={m.moyen}>📱 {m.court} — {fmt(m.solde)}</option>
                  ))}
                </select>
              </Field>
            )}
            <Field label="Montant versé (F)"><input type="number" inputMode="numeric" className={inputCls} value={montantAffiche} data-montant-verse onChange={(e) => setVers({ ...vers, montant: e.target.value, montantTouche: true })} /></Field>
            <Field label="Destination">
              <select className={inputCls} value={vers.destination} onChange={(e) => setVers({ ...vers, destination: e.target.value })}>
                {destinations.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </Field>
            {vers.destination === DEST_BANQUE && (
              <>
                {/* La banque se CHOISIT dans la liste de ⚙ Paramètres → 🏦 Banques
                    (Timo, 14/09/2026 : « une liste dans paramètres ») ; « ✏️ Autre
                    banque… » garde la saisie libre, et sans liste réglée rien ne
                    change : on tape le nom comme avant. */}
                {banquesReglees(db).length > 0 && !vers.banqueLibre ? (
                  <Field label="Banque">
                    <select className={inputCls} value={vers.banque} data-choix="banque-versement"
                      onChange={(e) => (e.target.value === "__autre__" ? setVers({ ...vers, banque: "", banqueLibre: true }) : setVers({ ...vers, banque: e.target.value }))}>
                      <option value="">— Choisir la banque —</option>
                      {banquesReglees(db).map((b) => <option key={b} value={b}>{b}</option>)}
                      <option value="__autre__">✏️ Autre banque…</option>
                    </select>
                  </Field>
                ) : (
                  <Field label="Nom de la banque"><input className={inputCls} value={vers.banque} onChange={(e) => setVers({ ...vers, banque: e.target.value })} placeholder="Ex : Ecobank" /></Field>
                )}
                <Field label="N° du bordereau de versement"><input className={inputCls} value={vers.bordereau} onChange={(e) => setVers({ ...vers, bordereau: e.target.value })} /></Field>
              </>
            )}
            {/* Timo (09/09/2026) : la Note n'apparaît que si le montant versé
                diffère du montant attendu — avec, en rouge, la raison à donner. */}
            {montantAffiche !== "" && montantDifferent(montantAffiche, attenduVersement) && (
              <div className="sm:col-span-2 lg:col-span-4">
                <div className="text-sm font-bold text-red-600 mb-1">⚠ {messageJustification(attenduVersement)}</div>
                <Field label="Note (justification)"><input className={inputCls} value={vers.note} onChange={(e) => setVers({ ...vers, note: e.target.value })} /></Field>
              </div>
            )}
            <div className="flex items-end"><button onClick={verser} className={btnDark}>💸 Verser</button></div>
          </div>
          </FormulaireRepliable>
        )}
        {!ROLES_VERSEMENT.includes(profile.role) && <div className="text-sm text-slate-500">Le versement des fonds est fait par le gérant.</div>}
        <div className="text-xs text-slate-500 mt-2">Chez le DG et BANQUE : validés par le DG. Chez le comptable : pointés « Encaissé » par le comptable. Tant que ce n'est pas validé, le versement reste en attente. Un versement rejeté compte comme jamais versé : l'argent reste dans la caisse de la boutique.{mobileChoisi ? ` « ${DEST_TIROIR} » est le retrait au guichet : l'argent quitte ${mobileChoisi.court} et devient des billets dans le tiroir — aucune validation, et la clôture du soir le verra.` : ""}</div>
        {mesVersements.length > 0 && (
          <div className="mt-3 rounded-lg border border-slate-200 bg-white overflow-x-auto">
            {/* Timo (10/09/2026) : « je n'arrive pas à défiler de droite à gauche » — le cadre défile, le tableau garde sa largeur. */}
            <div className="px-3 py-2 text-xs font-bold text-slate-600 bg-slate-50 border-b border-slate-200">Versements de {libelleCaisse(boutique)}</div>
            <TableauDefilant>
            <table className="w-full text-sm min-w-[640px]">
              <thead><tr className="text-xs text-slate-500 uppercase"><th className="text-left px-3 py-1.5">Date</th><th className="text-left px-3 py-1.5">Montant</th><th className="text-left px-3 py-1.5">Destination</th><th className="text-left px-3 py-1.5">Par</th><th className="text-left px-3 py-1.5">Validation</th></tr></thead>
              <tbody>
                {mesVersements.slice(0, 30).map((d) => { const v = validationVersement(db, d); const rj = rejetVersement(d); return (
                  <tr key={d.id} className={`border-t border-slate-100${rj ? " bg-red-50 text-red-800" : ""}`}>
                    <td className="px-3 py-1.5">{dFR(d.date)}</td>
                    <td className={`px-3 py-1.5 tabular-nums font-bold${rj ? " line-through" : ""}`}>{fmt(d.versement.montant)}</td>
                    <td className="px-3 py-1.5">{libelleDestination(d.versement)}{libelleEcart(d.versement) ? <span className="text-red-600"> · {libelleEcart(d.versement)}</span> : null}{d.versement.note ? <span className="text-slate-400"> · {d.versement.note}</span> : null}</td>
                    <td className="px-3 py-1.5">{d.par}</td>
                    <td className="px-3 py-1.5">{rj ? <span className="text-xs font-bold text-red-700">✖ rejeté le {dFR(rj.le)} par {rj.par} — {rj.motif}</span> : v ? <span className="text-xs font-bold text-green-700">✅ validé le {dFR(v.le)} par {v.par}</span> : <span className="text-xs font-bold text-amber-700">⏳ en attente</span>}</td>
                  </tr>
                ); })}
              </tbody>
            </table>
            </TableauDefilant>
          </div>
        )}
        </CarteRepliable>
      </Panel>
      <Panel boutique={boutique}>
        <CarteRepliable titre={`Clôture du jour ${t === aujourdhui ? "" : `— ${dFR(t)}`}`} badge={<Badge boutique={boutique} />}>
        {enRetard.length > 0 && (
          <div className="mb-3 rounded-lg border-2 border-red-300 bg-red-50 p-3 text-sm text-red-800">
            <div className="font-bold">🔒 {enRetard.length === 1 ? "Une journée" : `${enRetard.length} journées`} sans clôture : {enRetard.map(dFR).join(", ")}</div>
            <div className="text-xs mt-1">Les ventes de {libelleCaisse(boutique)} sont bloquées tant que ces journées ne sont pas clôturées. Choisissez le jour, comptez, clôturez.</div>
            <div className="flex flex-wrap gap-2 mt-2">
              {[...enRetard, aujourdhui].map((j) => (
                <button key={j} onClick={() => { setJourChoisi(j); setCompte(""); }}
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${t === j ? "bg-red-700 text-white border-red-700" : "bg-white text-red-800 border-red-300 hover:bg-red-100"}`}>
                  {j === aujourdhui ? "Aujourd'hui" : dFR(j)}
                </button>
              ))}
            </div>
          </div>
        )}
        {depassees.length > 0 && (
          <div data-ligne={LIGNE_CLOTURES_DEPASSEES} className="mb-3 rounded-xl border-2 border-amber-400 bg-amber-50 p-3">
            <div className="font-bold text-amber-900 text-sm mb-1">
              ⚠ {depassees.length} journée{depassees.length > 1 ? "s" : ""} clôturée{depassees.length > 1 ? "s" : ""} dont la caisse a bougé ensuite
            </div>
            <div className="text-xs text-amber-900 mb-2">
              Une vente ou une dépense a été enregistrée APRÈS la clôture : le montant compté ce jour-là ne correspond plus.
              Le solde de la caisse reste juste — c'est la clôture qu'il faut refaire. Clôturez toujours en dernier, à la fermeture.
            </div>
            <div className="flex gap-2 flex-wrap">
              {depassees.map((d) => (
                <button key={d.date} onClick={() => { setJourChoisi(d.date); setCompte(""); }}
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${t === d.date ? "bg-amber-700 text-white border-amber-700" : "bg-white text-amber-800 border-amber-400 hover:bg-amber-100"}`}>
                  {d.date === aujourdhui ? "Aujourd'hui" : dFR(d.date)} · {d.bouge > 0 ? "+" : ""}{fmt(d.bouge)}
                </button>
              ))}
            </div>
          </div>
        )}
        {dejaCloturee && !aReclôturer ? (
          <div className="text-sm font-semibold text-green-700">✓ La journée du {dFR(t)} a déjà été clôturée.</div>
        ) : (
          <>
            {aReclôturer && (
              <div className="mb-3 rounded-xl border-2 border-amber-400 bg-amber-50 p-3 text-sm text-amber-900">
                <div className="font-bold">🔁 Cette journée est à RECLÔTURER</div>
                <div className="mt-1">{messageClotureDepassee(aReclôturer, fmt, dFR)}</div>
              </div>
            )}
            {/* ---- 📊 LES VENTES DU JOUR, TOUS MOYENS (Timo, 21/09/2026) ----
                « En réalité on clôture les ventes… donc tout type de paiement
                confondu doit apparaître dans la clôture du jour. » Il a raison :
                le geste arrête une JOURNÉE DE VENTE, pas seulement un tiroir.
                ⚠ VENDU et ENCAISSÉ ne disent pas la même chose, et ne
                s'additionnent jamais : une vente à crédit ne fait rentrer aucun
                argent, un règlement de dette en fait rentrer sans être une vente.
                ⚠ L'ÉCART, lui, ne regarde que les billets (plus bas). */}
            {moyens.lignes.length > 0 && (
              <div className="mb-3 rounded-lg border border-slate-200 bg-white overflow-x-auto" data-bloc="ventes-tous-moyens">
                <div className="px-3 py-2 text-xs font-bold text-slate-600 bg-slate-50 border-b border-slate-200">📊 Ventes du {dFR(t)} — tous moyens de paiement</div>
                <table className="w-full text-sm min-w-[520px]">
                  <thead><tr className="text-xs text-slate-500 uppercase"><th className="text-left px-3 py-1.5">Moyen de paiement</th><th className="text-left px-3 py-1.5">Ventes</th><th className="text-right px-3 py-1.5">Vendu</th><th className="text-right px-3 py-1.5">Encaissé ce jour</th></tr></thead>
                  <tbody>
                    {moyens.lignes.map((l) => (
                      <tr key={l.moyen} className="border-t border-slate-100">
                        <td className="px-3 py-1.5 font-semibold">{l.moyen}</td>
                        <td className="px-3 py-1.5 tabular-nums text-slate-500">{l.nbVentes || "—"}</td>
                        <td className="px-3 py-1.5 tabular-nums text-right">{l.vendu > 0 ? fmt(l.vendu) : "—"}</td>
                        <td className={`px-3 py-1.5 tabular-nums text-right font-bold ${l.encaisse > 0 ? "text-emerald-700" : "text-slate-400"}`}>{l.encaisse > 0 ? fmt(l.encaisse) : "—"}</td>
                      </tr>
                    ))}
                    <tr className="border-t-2 border-slate-300 bg-slate-50">
                      <td className="px-3 py-1.5 font-bold" colSpan={2}>TOTAL</td>
                      <td className="px-3 py-1.5 tabular-nums text-right font-bold">{fmt(moyens.totalVendu)}</td>
                      <td className="px-3 py-1.5 tabular-nums text-right font-bold text-emerald-700">{fmt(moyens.totalEncaisse)}</td>
                    </tr>
                  </tbody>
                </table>
                <NoteDepliable libelle="Vendu / Encaissé : comment lire ce tableau">
                  <b>Vendu</b> = ce qui a été vendu ce jour-là, crédit compris. <b>Encaissé</b> = ce qui est réellement entré (ventes payées + règlements de dettes) ; une vente à crédit n'y met rien, son avance y figure sous le moyen dont elle a été payée. Les deux colonnes ne s'additionnent pas.
                </NoteDepliable>
              </div>
            )}
            {/* La phrase que le vendeur doit lire d'un coup d'œil. */}
            {moyens.encaisseHorsEspeces > 0 && (
              <div className="mb-3 rounded-lg bg-sky-50 border border-sky-200 px-3 py-2 text-sm text-sky-900" data-phrase="tiroir">
                {phraseDuJour(moyens.totalVendu, theorique, fmt)} <span className="text-xs">({fmt(moyens.encaisseHorsEspeces)} encaissés autrement qu'en billets — le solde de ces comptes se lit plus haut.)</span>
              </div>
            )}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-3">
              {/* Timo (09/09/2026) : « clôture de caisse, c'est journalier : recette du jour
                  théorique contre montant du tiroir ». La journée se lit de gauche à droite :
                  fonds d'hier soir + recette du jour − sorties justifiées = attendu dans le tiroir.
                  Les dépenses et les versements sont déjà déduits : ils ne créent JAMAIS d'écart. */}
              <Carre label="Dans le tiroir hier soir" valeur={fmt(fondsHier)} valeurClass={fondsHier < 0 ? "text-red-600" : ""} explication="La recette — le fonds de caisse n'est pas dedans." />
              {/* ⚠ Timo, 15/09/2026 : « pourquoi tu additionnes le fonds de caisse aux
                  ventes ? J'avais dit de ne pas mélanger le fonds de caisse aux ventes. »
                  Le fonds remis par le DG était additionné DANS la case « Recette du
                  jour » : la règle pure ne les a jamais mélangés (recetteDuJour =
                  ventes + encaissements), c'est l'affichage qui mentait. Le fonds a
                  maintenant SA case, à part, et seulement les jours où le DG a
                  réellement remis de l'argent. */}
              <Carre label="Recette du jour (espèces)" valeur={`+ ${fmt(recetteDuJour)}`} valeurClass="text-emerald-700" explication={`Ventes ${fmt(especesVentes)} · encaissements ${fmt(especesReglements)}.`} />
              {remisesDgDuJour > 0 && (
                <Carre data-carte="remise-dg-jour" label="💵 Dotation de caisse" valeur={`+ ${fmt(remisesDgDuJour)}`} valeurClass="text-emerald-700" explication="Confirmé par le gérant — ni une vente, ni une recette." />
              )}
              {rembourseAuFonds > 0 && (
                <Carre label="Rendu au fonds de caisse" valeur={`− ${fmt(rembourseAuFonds)}`} explication="La recette rembourse ce que le fonds avait avancé." />
              )}
              <Carre label="Sorties justifiées" valeur={`− ${fmt(sortiesJustifiees)}`} explication={`Dépenses ${fmt(especesDepenses)} · versements ${fmt(versementsDuJour)} — ne créent pas d'écart.`} />
              {/* 💼 L'ENVELOPPE, à part : elle n'entre dans aucune des quatre
                  cases ci-dessus (Timo, 15/09/2026, réponse B). */}
              {fondsPlafond > 0 && (
                <Carre data-carte="enveloppe-fonds" label="💼 Fonds de caisse" valeur={fmt(fondsReste)} valeurClass={fondsEntame > 0 ? "text-amber-700" : ""}
                  detail={fondsIntact ? "Intact" : `Entamé de ${fmt(fondsEntame)}`}
                  explication={`Gardé à part, PAS dans le tiroir${depensesSurFonds > 0 ? ` · ${fmt(depensesSurFonds)} pris dessus ce jour-là` : ""}${fondsRemisDuJour > 0 ? ` · ${fmt(fondsRemisDuJour)} remis par le DG` : ""}.`} />
              )}
              <Carre className="border-2! border-slate-300!" label="Attendu dans le tiroir" valeur={fmt(theorique)} valeurClass={theorique < 0 ? "text-red-600" : ""} explication="Le montant que le tiroir doit contenir ce soir : tiroir d'hier + recette du jour − sorties justifiées." />
              <Carre label="Écart de caisse" valeur={ecart === null ? "—" : fmt(ecart)} valeurClass={ecart === null ? "text-slate-400" : ecart === 0 ? "text-green-700" : "text-red-600"} explication="Manque ou surplus : ce que vous avez compté moins le montant attendu." />
            </div>
            {/* Timo (11/09/2026) : « 2 est bon pour le moment » — UNE caisse, UNE
                clôture, et la recette du jour lue par personne (admin, gérant ou
                vendeur : la même caisse). Règle pure : activiteDuJour.recetteParPersonne. */}
            {recetteParPersonne.length > 0 && (
              <div className="mb-3 rounded-lg border border-slate-200 bg-white overflow-x-auto">
                <div className="px-3 py-2 text-xs font-bold text-slate-600 bg-slate-50 border-b border-slate-200"><span title="Admin, gérant ou vendeur : la même caisse">Recette du {dFR(t)} par vendeur</span></div>
                <table className="w-full text-sm min-w-[520px]">
                  <thead><tr className="text-xs text-slate-500 uppercase"><th className="text-left px-3 py-1.5">Vendeur</th><th className="text-left px-3 py-1.5">Ventes</th><th className="text-left px-3 py-1.5">Espèces encaissées</th><th className="text-left px-3 py-1.5">Autres moyens</th></tr></thead>
                  <tbody>
                    {recetteParPersonne.map((r) => (
                      <tr key={r.nom} className="border-t border-slate-100">
                        <td className="px-3 py-1.5 font-semibold">{r.nom}</td>
                        <td className="px-3 py-1.5 tabular-nums">{r.nbVentes}</td>
                        <td className="px-3 py-1.5 tabular-nums font-bold">{fmt(r.especes)}{r.encaissements > 0 ? <span className="text-xs text-slate-400 font-normal"> (dont dettes {fmt(r.encaissements)})</span> : null}</td>
                        <td className="px-3 py-1.5 tabular-nums text-slate-500">{r.autresMoyens > 0 ? fmt(r.autresMoyens) : "—"}
                          {/* Timo (21/09/2026) : un seul chiffre pour Flooz + Mixx + virement
                              + crédit ne répondait pas à « combien par Mixx ? ». */}
                          {Object.keys(r.parMoyen || {}).length > 0 && (
                            <div className="text-[11px] text-slate-400 font-normal">{Object.entries(r.parMoyen).map(([m, v]) => `${m} ${fmt(v)}`).join(" · ")}</div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {detailReglements.length > 0 && (
              <div className="mb-3 rounded-lg border border-slate-200 bg-white overflow-x-auto">
                <div className="px-3 py-2 text-xs font-bold text-slate-600 bg-slate-50 border-b border-slate-200"><span title="Qui a payé quoi">Détail des encaissements du {dFR(t)}</span></div>
                <table className="w-full text-sm min-w-[560px]">
                  <thead><tr className="text-xs text-slate-500 uppercase"><th className="text-left px-3 py-1.5">Heure</th><th className="text-left px-3 py-1.5">Client</th><th className="text-left px-3 py-1.5">Motif</th><th className="text-left px-3 py-1.5">Montant</th><th className="text-left px-3 py-1.5">Encaissé par</th></tr></thead>
                  <tbody>
                    {detailReglements.map((p) => (
                      <tr key={p.id} className="border-t border-slate-100">
                        <td className="px-3 py-1.5">{p.heure || "—"}</td>
                        <td className="px-3 py-1.5 font-semibold">{p.client}</td>
                        <td className="px-3 py-1.5 text-slate-500">{p.motif}{p.numero ? ` (${p.numero})` : ""}</td>
                        <td className="px-3 py-1.5 tabular-nums font-bold">{fmt(p.montant)}</td>
                        <td className="px-3 py-1.5">{p.par}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {rejets.length > 0 && (
              <div className="mb-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                <b>✖ Dépenses rejetées par le DG ce jour-là : {fmt(rejets.reduce((s, r) => s + r.montant, 0))}</b> — {rejets.map((r) => `${fmt(r.montant)} (${r.categorie}, ${r.par} : ${r.motif})`).join(" ; ")}.
                <div className="text-xs mt-1">L'argent était sorti du tiroir : ce manque est attendu dans l'écart, et il est dû par la personne qui l'a saisi.</div>
              </div>
            )}
            {blocageCloture && (
              <div className="mb-3 rounded-lg border-2 border-red-300 bg-red-50 p-3 text-sm font-bold text-red-800">{blocageCloture}</div>
            )}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {/* Libellés COURTS (Timo, 14/09/2026 : « trop de commentaire »
                  dans le libellé du montant du tiroir, et la ligne des
                  remarques trop longue) : deux cases de même largeur, la
                  remarque grandit avec le texte. */}
              {/* Timo (31/12/2026, « A ») : la case reste VIDE (c'est un comptage,
                  jamais pré-rempli) ; dessous, en gris, ce qu'on attend, et pour
                  une reclôture ce qui avait été compté la dernière fois. */}
              <Field label="Montant du tiroir">
                <input type="number" className={inputCls} value={compte} onChange={(e) => setCompte(e.target.value)} />
                <div className="mt-1 text-xs text-slate-500" data-cloture-attendu>
                  Attendu : <b className="tabular-nums">{fmt(theorique)}</b>
                  {ancienneCloture ? <> · compté la dernière fois : <b className="tabular-nums">{fmt(Number(ancienneCloture.compte))}</b></> : null}
                </div>
              </Field>
              <Field label="Remarques"><ChampQuiGrandit valeur={notes} onChange={setNotes} placeholder="Ex : Monnaie rendue…" /></Field>
            </div>
            {alerteRecette && <div className="mt-2 text-sm font-bold text-red-600">{alerteRecette}</div>}
            {/* 💼 L'ENVELOPPE (Timo, 15/09/2026 : « tout de suite… mais on
                informe lors de la clôture de la caisse »). Elle n'est PAS dans
                le tiroir et n'entre dans aucun total ci-dessus. Intacte, on la
                rappelle ; ENTAMÉE, on la fait compter — c'est la seule fois où
                elle est vérifiée. */}
            {fondsPlafond > 0 && (
              <div className={`mt-3 rounded-lg border p-3 ${fondsIntact ? "border-slate-200 bg-slate-50" : "border-amber-300 bg-amber-50"}`} data-cloture="enveloppe">
                <div className="text-sm font-bold text-slate-800">💼 Fonds de caisse — l'enveloppe, à part du tiroir</div>
                <div className="text-xs text-slate-600 mt-0.5">
                  {fondsIntact
                    ? <>Elle est intacte : il doit y avoir <b className="tabular-nums">{fmt(fondsReste)}</b>. Elle n'entre dans aucun calcul ci-dessus.</>
                    : <>Elle a été entamée de <b className="tabular-nums">{fmt(fondsEntame)}</b> : il devrait y rester <b className="tabular-nums">{fmt(fondsReste)}</b> sur {fmt(fondsPlafond)}. Les prochaines recettes la rembourseront toutes seules.</>}
                </div>
                {(depensesSurFonds > 0 || rembourseAuFonds > 0) && (
                  <div className="text-xs text-slate-500 mt-1" data-cloture="enveloppe-jour">
                    Ce jour-là :{depensesSurFonds > 0 ? <> <b className="tabular-nums text-amber-800">− {fmt(depensesSurFonds)}</b> pris dans l'enveloppe</> : null}
                    {depensesSurFonds > 0 && rembourseAuFonds > 0 ? " ·" : null}
                    {rembourseAuFonds > 0 ? <> <b className="tabular-nums text-emerald-700">+ {fmt(rembourseAuFonds)}</b> restitués par les recettes</> : null}
                  </div>
                )}
              </div>
            )}
            <button onClick={cloturer} disabled={!!blocageCloture} className={`mt-3 ${btnDark}${blocageCloture ? " opacity-50 cursor-not-allowed" : ""}`}>Clôturer le jour</button>
          </>
        )}
        </CarteRepliable>
      </Panel>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
        <div className="px-4 py-3 font-bold text-slate-800 border-b border-slate-200 bg-slate-50">Historique des clôtures — {libelleCaisse(boutique)}</div>
        <TableauDefilant>
        <table className="w-full text-sm min-w-[640px]">
          <thead><tr className="text-xs text-slate-500 uppercase">{["Date", "Attendu dans le tiroir", "Compté", "Écart", "Remarques", "Par"].map((h) => <th key={h} className="text-left px-3 py-2">{h}</th>)}</tr></thead>
          <tbody>
            {liste.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">Aucune clôture enregistrée.</td></tr>}
            {liste.map((c) => {
              const e = Number(c.compte) - Number(c.theorique);
              return (
                <tr key={c.id} className="border-t border-slate-100 hover:bg-sky-50">
                  <td className="px-3 py-2">{dFR(c.date)}</td>
                  <td className="px-3 py-2 tabular-nums">{fmt(c.theorique)}</td>
                  <td className="px-3 py-2 tabular-nums">{fmt(c.compte)}</td>
                  <td className={`px-3 py-2 tabular-nums font-bold ${e === 0 ? "text-green-700" : "text-red-600"}`}>{fmt(e)}</td>
                  <td className="px-3 py-2">{c.notes || "—"}</td>
                  <td className="px-3 py-2">{c.par}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </TableauDefilant>
      </div>
      </>)}
    </div>
  );
}

// ============ DEMANDE DE RAVITAILLEMENT (côté boutique) ============

// ---- 🔍 LE DÉTAIL DU TIROIR (Timo, 10/10/2026) ----
// Depuis le dernier versement général, jour par jour : ce qui est entré et
// sorti en espèces, puis ce qu'il restait dans le tiroir le soir. Les chiffres
// viennent de detailDuTiroir (lib/versements.js), donc de la règle même du
// carré « Fonds à verser » : le dernier soir EST ce chiffre.
export function DetailTiroir({ detail, boutique }) {
  const { general, debut, avant, jours, maintenant } = detail;
  return (
    <div className="mt-2 rounded-lg border border-slate-200 bg-white p-3 text-sm" data-detail-tiroir>
      <div className="font-semibold text-slate-800">🔍 Le tiroir de {libelleCaisse(boutique)}, ligne par ligne</div>
      <div className="text-xs text-slate-500 mt-0.5">
        {general
          ? <>Depuis le dernier versement général, le {dFR(general.date)}{general.versement?.heure ? ` à ${general.versement.heure}` : ""}. Dans le tiroir la veille au soir : <b className="tabular-nums" data-tiroir-avant>{fmt(avant)}</b>.</>
          : <>Aucun versement général : depuis le premier mouvement en espèces{debut ? `, le ${dFR(debut)}` : ""}.</>}
        {" "}Du plus récent au plus ancien. Seul le liquide compte : une vente à crédit n'apporte que son avance, Flooz, Mixx et virement n'entrent jamais dans le tiroir.
      </div>
      <div className="mt-2 border-t border-slate-200 pt-2 text-right font-semibold">Dans le tiroir maintenant : <span className="tabular-nums" data-tiroir-maintenant>{fmt(maintenant)}</span></div>
      {jours.length === 0 && <div className="mt-2 text-slate-500">Aucun mouvement en espèces.</div>}
      <div className="mt-2 space-y-3" data-detail-tiroir-entier>
        {[...jours].reverse().map((j) => (
          <div key={j.jour} data-jour-tiroir={j.jour}>
            <div className="text-xs font-bold text-slate-600 border-b border-slate-200 pb-1">{dFR(j.jour)}</div>
            <table className="w-full text-xs mt-1">
              <tbody>
                {[...j.lignes].reverse().map((l, i) => (
                  <tr key={i} className={l.general ? "bg-slate-800 text-white" : l.aPart ? "border-b border-slate-50 text-slate-400" : "border-b border-slate-50"} {...(l.aPart ? { "data-ligne-a-part": "true" } : {})}>
                    <td className="py-1 pr-2 w-12 tabular-nums align-top">{l.heure || ""}</td>
                    <td className="py-1 pr-2 align-top">{l.libelle}</td>
                    <td className={`py-1 pr-2 text-right tabular-nums whitespace-nowrap align-top ${l.aPart ? "" : "text-emerald-700"}`}>{l.entree ? (l.aPart ? `(+ ${fmt(l.entree)})` : `+ ${fmt(l.entree)}`) : ""}</td>
                    <td className={`py-1 text-right tabular-nums whitespace-nowrap align-top ${l.general || l.aPart ? "" : "text-slate-700"}`}>{l.sortie ? (l.aPart ? `(− ${fmt(l.sortie)})` : `− ${fmt(l.sortie)}`) : ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="text-xs text-slate-600 mt-1 text-right">
              Entrées du jour : <b className="tabular-nums text-emerald-700" data-tiroir-entrees>{fmt(j.entrees)}</b>
              {" · "}Sorties du jour : <b className="tabular-nums" data-tiroir-sorties>{fmt(j.sorties)}</b>
            </div>
            {(j.aPartEntrees > 0 || j.aPartSorties > 0) && (
              <div className="text-xs text-slate-400 mt-0.5 text-right" data-tiroir-a-part>
                Hors totaux : {fmt(j.aPartEntrees)} versés à part le jour même — entrés puis ressortis, ils n'ont jamais dormi dans le tiroir.
              </div>
            )}
            {(j.renduEnveloppe > 0 || j.prisEnveloppe > 0) && (
              <div className="text-xs text-slate-500 mt-1">
                {j.renduEnveloppe > 0 && <div>↩ {fmt(j.renduEnveloppe)} des entrées sont retournés dans l'enveloppe du fonds de caisse (pas dans le tiroir).</div>}
                {j.prisEnveloppe > 0 && <div>💼 {fmt(j.prisEnveloppe)} des sorties ont été pris dans l'enveloppe (pas dans le tiroir).</div>}
              </div>
            )}
            <div className="text-xs mt-1 text-right">Dans le tiroir le soir : <b className="tabular-nums" data-tiroir-soir>{fmt(j.soir)}</b></div>
          </div>
        ))}
      </div>
    </div>
  );
}
