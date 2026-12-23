// ============================================================
// MANUEL DE FORMATION — CHAPITRE 18 : Salaires
//
// Des MOTS, rien d'autre. Chaque bouton, chaque chiffre vient du code :
// screens/Salaires.jsx (💵 Salaires de l'administrateur : 💵 Salaires /
// 🏦 CNSS, Masse salariale, Détail par employé, 💸 Payer le salaire, 🖨 Bulletin,
// 📄 Exporter ; PanneauCNSS : 💾 Enregistrer, 📥 Générer le fichier DRC
// (Excel), 💸 Enregistrer le paiement CNSS du mois ; Salaire : 💵 Mon salaire,
// 🖨 Imprimer mon bulletin de paie, ✅ confirmer un virement, Mes avances de
// frais, 🏦 Crédit BMI, 📈 Mon avancement, Mes informations CNSS),
// lib/calculs.js (paieMois, envoyerVirementG, libelleMoisFR,
// choisirBoutiqueDebitG, retenueCreditMois), lib/cnss.js (TAUX_CNSS_SALARIE,
// cotisationsCNSS, repartitionCNSS, genererFichierDRC), lib/paie.js (la fiche
// de paie à part), screens/Utilisateurs.jsx (⋯ Gérer → Paie : 💵 Salaire,
// 📈 Taux %, + Prime, − Avance, 🏦 Banque, 💸 Payer le salaire, Annuler le paiement ;
// 🏦 Crédits BMI : Approuver, Refuser, + Remboursement), lib/impression.js
// (imprimerBulletin), lib/comptesClients.js (LIBELLE_ROLE_EMPLOYE),
// lib/validationDepenses.js (avancesDe), App.jsx (onglets),
// lib/certificatTravail.js et imprimerDocumentEmploye (⋯ Gérer → Documents :
// 📄 Attestation de travail, 📄 Document de fin de contrat) ; lib/civilite.js
// (le sexe : « M. » / « Mme », les accords) ; lib/attestationSortie.js,
// screens/MonAttestation.jsx et api/_attestationSortie.js (📤 Mettre à
// disposition, l'accès fermé 24 h après, 14/10/2026).
// Les avances de frais (dépenses de poche) sont au chapitre 17 ; la retenue
// d'un outil perdu au chapitre 19.
// ============================================================
export const CHAPITRE = {
  numero: 18,
  titre: "Salaires",
  sousTitre: "Fixer un salaire, poser une prime ou une avance, verser le mois, faire confirmer la réception, accorder un crédit BMI, déclarer et payer la CNSS",
  public: "Administrateur ; vendeur, gérant, magasinier, technicien BMI, responsable commercial, comptable (leur propre salaire)",
  duree: "1 h, puis l'exercice en espace formation",
  prerequis: "Le chapitre 2 (Utilisateurs) : la fiche d'un employé et son menu ⋯ Gérer. Le chapitre 17 (Dépenses) : chaque versement est une dépense de la caisse choisie.",

  sections: [
    // ── 1
    { titre: "Objectif du module", blocs: [
      ["p", "À la fin de ce chapitre, l'employé sait :"],
      ["ul", [
        "dire **qui est sur la paie** chez BMI, et qui ne l'est pas ;",
        "lire **le calcul du net** : salaire de base + primes − avances − retenue crédit − retenue CNSS ;",
        "(administrateur) **fixer un salaire**, poser une **prime** ou une **avance**, envoyer un **virement**, accorder un **crédit BMI** ;",
        "(employé) **lire sa paie**, **confirmer** qu'il a reçu son argent, demander un **crédit** ;",
        "(administrateur) préparer la **déclaration CNSS** du mois et enregistrer son **paiement**.",
      ]],
      ["regle", "**La fiche de paie est protégée** : salaire, primes, avances, virements, crédits, pièce d'identité et informations CNSS vivent dans une partie à part que **seuls l'administrateur, le comptable et l'employé lui-même** peuvent lire. Un collègue ne la reçoit pas du tout sur son téléphone."],
    ]},

    // ── 2
    { titre: "Qui peut l'utiliser", blocs: [
      ["table", { entetes: ["Le geste", "Qui"], largeurs: [4300, 5000], lignes: [
        ["Être sur la paie", "**Vendeur, gérant, magasinier, technicien BMI, responsable commercial, comptable.** Le technicien **à commission** et le commercial n'y sont pas : ils sont payés à la commission (chapitre 16)."],
        ["Onglet 💵 Salaires (tout le personnel)", "**L'administrateur.**"],
        ["Onglet 💵 Salaire (sa propre paie)", "Chaque salarié."],
        ["Fixer le salaire, le taux d'avancement, une prime, une avance", "**L'administrateur** (👥 Utilisateurs → ⋯ Gérer → Paie)."],
        ["Payer un salaire (💸 Payer le salaire), annuler un paiement non confirmé", "**L'administrateur.**"],
        ["Confirmer la réception d'un virement", "**L'employé lui-même.**"],
        ["Demander un crédit BMI / l'annuler tant qu'il est en attente", "L'employé."],
        ["Approuver, refuser un crédit, noter un remboursement", "**L'administrateur** (👥 Utilisateurs → 🏦 Crédits BMI)."],
        ["La CNSS (informations, fichier DRC, paiement)", "**L'administrateur** (💵 Salaires → 🏦 CNSS)."],
      ]}],
      ["note", "**Le mur formation / réel s'applique** : 💵 Salaires ne liste que les employés de l'espace regardé."],
    ]},

    // ── 3
    { titre: "Accès dans APP-BMI", blocs: [
      ["table", { entetes: ["Où", "Ce qu'on y trouve"], largeurs: [3100, 6200], lignes: [
        ["💵 Salaires → 💵 Salaires", "Le mois ; les cinq cases (masse salariale, déjà versé, reste à verser, à confirmer par l'employé, encours crédits BMI) ; le **Détail par employé** avec 💸 Payer le salaire et 🖨 Bulletin ; 📄 Exporter."],
        ["💵 Salaires → 🏦 CNSS", "Une ligne par employé : assujetti, matricule, n° d'assurance, type, date d'embauche, jours travaillés, nature de rémunération, et les cotisations ; les trois boutons de la déclaration."],
        ["👥 Utilisateurs → ⋯ Gérer → Paie", "💵 Salaire, 📈 Taux %, 📅 Paie suivie depuis, 📅 Embauche et contrat, 🔁 Renouveler (15 jours avant la fin), + Prime, − Avance, 🏦 Banque, 💸 Payer le salaire, Annuler le paiement, et en bout de ligne 🚪 Sortie."],
        ["👥 Utilisateurs → ⋯ Gérer → Documents", "📄 Attestation de travail (en poste) ou 📄 Document de fin de contrat (une fois sorti) — administrateur principal seul."],
        ["👥 Utilisateurs → 🏦 Crédits BMI", "Toutes les demandes et tous les crédits en cours."],
        ["💵 Salaire (l'employé)", "« 💵 Mon salaire — nom » : le mois, les cases, les virements à confirmer, le détail, ses avances de frais, 🏦 Crédit BMI, 📈 Mon avancement, ses informations CNSS."],
      ]}],
      ["note", "Le nom de l'onglet affiche un nombre quand quelque chose attend l'employé — un virement à confirmer, une décision de crédit — : « 💵 Salaire (1) »."],
      ["p", "**Présentation (18/11/2026).** Dans 💵 Salaires, le **mois se choisit sur la ligne du titre** « Masse salariale » (son explication est derrière le « i ») et les cinq cases restent côte à côte ; « Détail par employé » se replie d'un clic, avec 📄 Exporter dans son en-tête. **Sur téléphone**, le tableau devient **une carte par employé** (nom, net, versé, reste, statut) : un clic l'ouvre sur ses gestes (💸, 🖨) et ses primes, avances et paiements, et une ligne TOTAL clôt la liste. Dans **💵 Mon salaire**, une seule en-tête porte le titre, le mois, « 🖨 Bulletin » (ou, tant qu'il est fermé, un petit bouton qui montre le message de l'administration) et les cases. Le cadre ambre « 💸 Salaire payé par l'administration » reste en haut : c'est le seul qui demande un geste. **Paiements** et **Primes et avances** du mois sont côte à côte ; **Mes avances de frais, 🏦 Crédit BMI** (le formulaire de demande ne s'ouvre qu'au clic), **📈 Mon avancement** et **🏦 Mes informations CNSS** sont repliés, leur titre seul sur la ligne ; un mois sans rien le dit en une ligne. Les chiffres et les droits n'ont pas changé."],
      ["note", "**La règle des lignes de toute l'application** (Timo, 15/10/2026 : « en faire une règle générale pour l'application ») : dans 💵 Salaires, l'**employé reste figé à gauche**, le statut est une **pastille** (🔴 Non payé · 🟠 Partiel · ⏳ À confirmer · ✅ Payé & confirmé), et **un clic sur la ligne la déplie** : les primes, les avances et les paiements du mois. Depuis le 19/11/2026 (charte des listes), la colonne **À faire** porte **💸 Payer le salaire** (tant qu'il reste quelque chose à payer) et **▸ Détail** ; le détail ajoute **🖨 Bulletin de paie**. Dans 💵 Mon salaire, « ✕ Annuler la demande » d'un crédit est un bouton écrit en mots."],
    ]},

    // ── 4
    { titre: "Procédure pas à pas", blocs: [
      ["h3", "A. Le calcul du net du mois"],
      ["table", { entetes: ["Ligne", "D'où elle vient", "Effet"], largeurs: [2600, 3900, 2800], lignes: [
        ["Salaire de base", "La fiche (💵 Salaire)", "+"],
        ["Primes du mois", "« + Prime » posé pour ce mois", "+"],
        ["Avances perçues", "« − Avance » posé pour ce mois", "−"],
        ["Retenue crédit BMI", "L'échéance du mois d'un crédit remboursé sur salaire", "−"],
        ["Retenue CNSS (9 %)", "Seulement si l'employé est coché « Assujetti CNSS »", "−"],
        ["**Net à percevoir**", "Le résultat", "="],
      ]}],
      ["note", "La retenue CNSS se calcule sur **la base plus les primes**. Un remboursement d'avance de frais porté sur la paie (chapitre 17) s'ajoute au net **sans entrer dans la CNSS** : ce n'est pas une rémunération."],

      ["h3", "B. Fixer le salaire (administrateur)"],
      ["etapes", [
        { titre: "👥 Utilisateurs → ⋯ Gérer → 💵 Salaire", texte: "Le nouveau salaire de base mensuel. Si un **taux d'avancement** est fixé (📈 Taux %), l'application propose le salaire augmenté de ce taux." },
        { titre: "Le motif", texte: "Quand un salaire déjà fixé change, l'application demande le motif (ancienneté, promotion, mérite…). Chaque changement est **archivé** avec l'ancien et le nouveau montant : l'employé le lit dans « 📈 Mon avancement »." },
        { titre: "L'avis d'avancement, du numéro WhatsApp BMI", texte: "Quand le salaire **augmente**, l'administrateur **choisit** : « 📲 Par le WhatsApp BMI » ou « 📱 Sur mon téléphone / ordinateur » (son WhatsApp avec le texte prêt, rien dans 📲 WhatsApp). Par le numéro BMI, l'employé reçoit l'ancien et le nouveau salaire, le mois et le motif (sans motif : « décision de la Direction »). **Annuler** n'envoie aucun avis (utile si ce n'était qu'une correction de saisie). Une baisse ou une première saisie n'envoie rien ; une fiche sans numéro non plus (l'écran le dit). Dans 📲 WhatsApp, la ligne est cachée : seuls celui qui l'a envoyé et l'administrateur principal en lisent le détail." },
        { titre: "📅 Paie suivie depuis", texte: "Le **premier mois de paie suivi dans l'application**. Les mois d'avant ne sont plus proposés, ni dans 💵 Mon salaire de l'employé ni dans 💵 Salaires : ils ont été payés **hors de l'application**, et un bulletin de ces mois-là aurait affiché « reste à percevoir » à tort. Laissée vide, la case prend le premier versement, la première prime ou la première avance enregistrés ; sans rien d'enregistré, seul le mois en cours est proposé. Un mois à venir est refusé, et un argent déjà enregistré avant ce mois n'est jamais caché (la liste commence alors à lui)." },
        { titre: "📅 Embauche et contrat", texte: "**Un seul bouton, trois questions** : la **date d'embauche** (pour **tout** salarié, déclaré ou non à la CNSS), puis le **type de contrat** en quatre boutons — CDI, CDD, apprentissage, stage —, puis, **hors CDI**, la **durée** qu'on TAPE : « 6 mois », « 1 an », « 45 jours », « 3 semaines » ; un chiffre seul compte en mois. **L'application calcule la fin : la veille de la même date**, 6 mois dès le 05/10/2026 → **04/04/2027** (quand le jour n'existe pas, le dernier du mois : 6 mois dès le 31/08 → 28/02). Pour un CDD la durée est obligatoire ; pour un apprentissage ou un stage, vide si elle n'est pas fixée. Une fenêtre résume tout (« embauché le …, CDD, 6 mois — Fin du contrat : 04/04/2027 ») avant d'enregistrer. Le bouton ne porte que son nom ; un appui **montre d'abord** la date d'embauche et le contrat (avec la fin et les jours restants), puis **✏️ Modifier** lance les trois questions. Il en va de même pour 💵 Salaire, 📈 Taux %, 📅 Paie suivie depuis, 🏦 Banque et 🚪 Sortie : l'information d'abord, la modification sur demande. La date d'embauche et le type sont les **mêmes** que les colonnes « Date d'embauche » et « Type » de 💵 Salaires → 🏦 CNSS : les changer d'un côté les change de l'autre. Ils s'impriment sur le bulletin (« Contrat : CDD jusqu'au 04/04/2027 ») ; un type jamais saisi ne s'imprime pas. Sous le nom de l'employé, la fin se lit : « 📄 CDD — fin le 04/04/2027 (dans 15 j) », en ambre à 15 jours ou moins, en rouge une fois dépassée. **15 jours avant la fin, puis la veille**, l'administrateur principal reçoit une notification à 7 h (« 📄 Fin de contrat… Renouveler, ou saisir la date de sortie »)." },
        { titre: "🔁 Renouveler", texte: "Sur un contrat qui a une fin (CDD, apprentissage, stage), tant que l'employé n'est pas sorti. **Le bouton apparaît 15 jours avant la fin**, le jour du premier rappel — avant, il n'est pas là (pour changer la durée plus tôt : 📅 Embauche et contrat). Une seule question : **pour combien de temps** (« 6 mois »…) ; la durée court **à partir du lendemain de la fin actuelle** — un CDD qui finit le 04/04/2027, renouvelé 6 mois, finit le **04/10/2027**. La fenêtre montre l'ancienne et la nouvelle fin avant d'enregistrer ; le journal garde le renouvellement. ⚠ **Le bouton disparaît un mois après la fin** : passé ce délai, sous le nom on lit « nouveau contrat ou date de sortie à saisir », et un nouveau contrat se fait par 📅 Embauche et contrat, avec sa nouvelle date de début." },
        { titre: "🚪 Sortie", texte: "La **date de sortie** et son **motif** (fin de contrat, démission, licenciement…), ceux de la déclaration CNSS. Vide : l'employé fait toujours partie du personnel. Une fois la sortie saisie, plus aucun rappel de fin de contrat ; « 🚪 Sorti le … » se lit sous son nom. La sortie seule ne bloque pas le compte : c'est la **mise à disposition de son document de fin** (📤, ligne Documents) qui le ferme **24 heures après** ; pour l'empêcher de se connecter tout de suite, ⛔ Bloquer." },
        { titre: "📄 Documents", texte: "Une ligne à part dans ⋯ Gérer, pour l'**administrateur principal seul** (le Directeur Général), avec **un seul bouton** selon la situation. **En poste** : « 📄 Attestation de travail » — c'est **BMI TOGO qui parle** : « Nous soussignés, BMI TOGO (Les Bâtiments Modernes et Intelligents), NIF …, RCCM …, dont le siège est à Lomé, représentée par …, Directeur Général, attestons que Monsieur … est employé au sein de notre entreprise depuis le …, en qualité de …, sous contrat … », délivrée **à sa demande** (banque, visa, logement). **Une fois la date de sortie arrivée** (🚪 Sortie) : « 📄 Document de fin de contrat », qui choisit lui-même selon le contrat — **certificat de travail** pour un CDI, un CDD ou un contrat jamais saisi, **attestation de fin d'apprentissage**, **attestation de stage**. Le certificat de travail reste **neutre** : les dates, le poste, « Il nous quitte à la date du …, libre de tout engagement », **jamais le motif du départ ni une appréciation**. Si la fiche porte une **pièce d'identité** (🆔 Identité), elle s'écrit (« titulaire de la pièce d'identité CNI n° … »), comme le matricule CNSS. Si le **rôle a changé pendant le contrat** (🎭 Rôle), le document dit le parcours : « d'abord en qualité de Vendeur jusqu'au …, puis en qualité de Gérant de boutique à partir du … » — seul le **dernier** changement de rôle est connu de la fiche. Le texte s'accorde au **sexe** saisi sur la fiche (👥 Utilisateurs → bouton rond 🆔 Identité, chapitre 2) : « Monsieur … a été employé », « Madame … a été employée », « Il / Elle nous quitte » — et le vôtre aussi (« représentée par Monsieur / Madame … », « Directeur Général » / « Directrice Générale ») ; non précisé, « M./Mme » et « employé(e) ». Pour le stage et l'apprentissage, une **appréciation facultative** (une phrase, 300 caractères au plus) est demandée ; vide, rien n'est écrit. Il faut la **date d'embauche** (📅 Embauche et contrat) : sans elle, le bouton le dit. Mise en page : le titre souligné en bleu BMI, le texte justifié, « Fait à Lomé, le … » à droite, puis « Pour BMI TOGO, Le Directeur Général ». Le document est **signé à votre nom**, avec votre signature **posée sur le cachet de BMI** si votre fiche en porte une (sinon le cachet seul, et on signe à la main) ; il s'imprime (sur téléphone : 📤 Partager en PDF). Rien n'est écrit sur la fiche : le journal dit qui a reçu quel document, et quand." },
        { titre: "📤 Mettre à disposition (et l'accès fermé 24 h après)", texte: "À côté du document de fin, une fois la date de sortie arrivée : le document part **dans l'espace de l'employé**, qui le télécharge lui-même en PDF, **signé à votre nom avec le cachet**. **Pour un CDI** (ou un contrat jamais saisi), c'est **vous qui cliquez**. **Pour un CDD, un stage ou un apprentissage**, la **tournée de 7 h** le fait **toute seule** le matin où la date de sortie arrive (à votre nom), et une notification vous le dit — le bouton reste possible avant. Une question rappelle ce qui va se passer, puis : **pendant 24 heures, l'employé ne voit plus QUE « 📄 Mon attestation »** (avec l'heure de fermeture) ; **à la 24e heure, à l'heure du serveur, son accès se ferme** : la session se ferme, la connexion est refusée (« Votre accès à l'application BMI a été fermé le … »), et la tournée de 7 h suivante marque le compte bloqué. Un **message WhatsApp du numéro BMI** (modèle `attestation_disponible`) le prévient avec l'heure de fermeture ; **sans numéro sur sa fiche, rien ne part, mais les 24 heures courent quand même** — l'écran vous le dit, prévenez-le autrement. Dans ⋯ Gérer, la ligne Documents lit ensuite « 📤 À sa disposition — accès fermé le … » puis « 🔒 Accès fermé le … ». **✅ Réactiver** le compte le rouvre vraiment (la marque passe dans l'historique). Il faut la date d'embauche, comme pour le document." },
      ]],
      ["note", "Dans 💵 Salaires, un employé pas encore suivi le mois regardé n'apparaît pas : il n'est ni « 🔴 Non payé » ni compté dans la masse salariale, et une ligne le dit au-dessus du tableau."],

      ["h3", "C. Une prime ou une avance (administrateur)"],
      ["etapes", [
        { titre: "+ Prime", texte: "Une question d'abord : **« 💵 Prime sur salaire »** — le mois, le montant, un motif ; **rien ne sort de la caisse**, la prime est payée avec le salaire du mois — ou **« 🏠 Prime sur chantier »** : un chantier de sa boutique partagé depuis moins de 3 mois, un montant pris sur la part de BMI, payé comme une part de technicien (chapitre 16)." },
        { titre: "− Avance", texte: "Le mois, le montant, un motif, puis le **moyen de paiement** (la banque de la fiche est rappelée) et **« D'où sort l'argent ? »** : la caisse d'une boutique de l'espace (en espèces, pas plus que ce qu'elle contient), et en réel 👤 Chez le DG ou 🧾 Chez le comptable ; un **virement bancaire** demande aussi d'où il part — 🏦 BANQUE, et en réel 👤 Chez le DG ou 🧾 Chez le comptable. **C'est la seule question** : payée chez le DG, par la BANQUE ou chez le comptable, la dépense reste dans CETTE caisse — elle ne sort du tiroir d'aucune boutique et ne pèse sur le résultat d'aucune ; elle se lit dans 📤 Dépenses (cadres « 👤 Payées chez le DG » et « 🏦 Payées par la BANQUE », ou l'onglet 🧾 Chez le comptable) et dans le relevé de la caisse. En formation, un virement part de la BANQUE et demande à quelle boutique compter la charge. L'argent part **tout de suite** : une dépense « Salaires » est écrite, et l'avance sera retirée du net de ce mois." },
        { titre: "🗑 Retirer une prime ou une avance saisie par erreur", texte: "Dans 💵 Salaires, **un clic sur la ligne de l'employé** la déplie : chaque prime et chaque avance du mois porte un bouton **🗑 Retirer**. Une confirmation rappelle le montant, le mois et le motif d'origine, puis un **motif du retrait est obligatoire** (par exemple « saisie en double ») ; une ligne reste dans 🕘 Historique. **Une prime** ne compte plus dans le salaire ni sur le bulletin — mais si le salaire du mois est **déjà versé avec elle**, le retrait est refusé : annulez d'abord le paiement (s'il n'est pas confirmé), puis retirez la prime. Un remboursement d'avance de frais n'a pas de 🗑 (il est lié à la dépense avancée). **Une avance** n'est plus déduite du salaire, et **sa sortie de caisse part avec elle** : l'argent est compté de nouveau dans la caisse qui l'avait payée — il doit y être (jamais sorti, ou rendu par l'employé). Si la journée a déjà été clôturée, 🔒 Caisse le signale. L'administrateur seul." },
      ]],

      ["h3", "D. Verser le salaire (administrateur)"],
      ["etapes", [
        { titre: "💸 Payer le salaire", texte: "Depuis la ligne de l'employé dans 💵 Salaires (le mois est celui de l'écran) ou depuis ⋯ Gérer (« Mois du salaire payé »). **Du 1er au 15, l'application propose le mois PRÉCÉDENT** — on paie début octobre le salaire de septembre —, **à partir du 16 le mois en cours** ; 💵 Salaires s'ouvre de même sur ce mois. Ce n'est qu'une proposition : **vérifiez le mois avant de valider**, il se change à la main." },
        { titre: "Le montant", texte: "La fenêtre détaille le calcul — base, primes, avances, retenue crédit, **retenue CNSS**, net — puis ce qui a déjà été envoyé ce mois et le **reste à verser**, proposé d'office. On peut verser en plusieurs fois. ⚠ Si la retenue crédit du mois est **déjà marquée comme prise** sans qu'aucun paiement de ce mois l'ait faite (une retenue rangée sous le mauvais mois), un **avertissement** l'écrit en tête de la fenêtre et dans la confirmation : ce paiement ne notera rien de plus sur le crédit — on fait corriger le crédit avant de payer." },
        { titre: "Moyen, référence, d'où sort l'argent", texte: "Le moyen (« Virement bancaire » d'office), une référence facultative, puis **« D'où sort l'argent ? »** : la caisse d'une boutique de l'espace (en espèces, pas plus que ce qu'elle contient), et en réel 👤 Chez le DG ou 🧾 Chez le comptable ; un **virement bancaire** demande aussi d'où il part — 🏦 BANQUE, et en réel 👤 Chez le DG ou 🧾 Chez le comptable. **C'est la seule question** : payée chez le DG, par la BANQUE ou chez le comptable, la dépense reste dans CETTE caisse — elle ne sort du tiroir d'aucune boutique et ne pèse sur le résultat d'aucune ; elle se lit dans 📤 Dépenses (cadres « 👤 Payées chez le DG » et « 🏦 Payées par la BANQUE », ou l'onglet 🧾 Chez le comptable) et dans le relevé de la caisse. En formation, un virement part de la BANQUE et demande à quelle boutique compter la charge. La confirmation dit d'où l'argent sort." },
        { titre: "Ce qui s'écrit", texte: "Une dépense **« Salaires »**, et si une échéance de crédit tombe ce mois-là, son remboursement est noté. Le virement reste **⏳ En attente** jusqu'à ce que l'employé confirme." },
        { titre: "📲 L'avis de salaire : vous choisissez par où il part", texte: "**L'administrateur choisit** (22/12/2026) : une question à deux choix, « 📲 Par le WhatsApp BMI » ou « 📱 Sur mon téléphone / ordinateur » (votre WhatsApp s'ouvre avec le texte prêt, à envoyer vous-même ; rien n'entre alors dans 📲 WhatsApp) ; **Annuler** n'envoie aucun avis (le salaire reste payé). Les autres rôles gardent l'envoi automatique. Par le numéro BMI, l'employé reçoit un message WhatsApp : son salaire du mois, la date, le montant et le moyen, la référence (celle tapée, sinon le N° du bulletin), le rôle et le numéro de celui qui a payé — et, un mois où une échéance de crédit BMI est retenue, le salaire, la retenue, le versé et ce qui reste à rembourser sur le crédit, et l'invitation à confirmer dans l'onglet « Salaire ». Sans numéro sur sa fiche, rien ne part et la confirmation le dit (👥 Utilisateurs → ⋯ Gérer → 📞). Dans 📲 WhatsApp, la ligne ne montre pas le salaire : seuls celui qui a payé et l'administrateur principal en lisent le détail." },
      ]],
      ["note", "**Payé « Chez le DG »** : l'argent sort de la caisse de BMI chez le DG ; s'il n'y en a pas assez, le reste devient un apport de l'exploitant (📊 Tableau de bord → 👤 DG). Une retenue de crédit BMI s'y lit en entrée. **Payé depuis une boutique** : seul le vendeur ou le gérant de CETTE boutique est prévenu."],
      ["attention", "**Annuler le paiement** ne vaut que pour un paiement **pas encore confirmé** par l'employé ; ses écritures de caisse sont retirées avec lui."],

      ["h3", "E. L'employé confirme qu'il a reçu son argent"],
      ["etapes", [
        { titre: "Le cadre 💸 Salaire payé par l'administration", texte: "En haut de 💵 Mon salaire : montant, mois, moyen, date d'envoi, qui l'a envoyé. « Vérifiez que l'argent est bien arrivé, puis confirmez la réception. »" },
        { titre: "✅ Confirmer la réception", texte: "Le bouton vert **✅ Confirmer la réception** (les mêmes mots que le message WhatsApp de relance). Une question : « Confirmez-vous avoir bien reçu … ? ». La confirmation est enregistrée et **visible par l'administration** : dans 💵 Salaires, le statut passe de ⏳ À confirmer à ✅ Payé & confirmé." },
      ]],
      ["h3", "E bis. Relancer un employé qui n'a pas confirmé"],
      ["etapes", [
        { titre: "📲 Relancer (administrateur)", texte: "💵 Salaires → un clic sur la ligne de l'employé → **Paiements** : sous un paiement « ⏳ à confirmer », le bouton **📲 Relancer**. Une question nomme l'employé, le mois, le montant et la date, et **vous choisissez** : « 📲 Par le WhatsApp BMI » ou « 📱 Sur mon téléphone / ordinateur » (votre WhatsApp, texte prêt, rien d'écrit sur le paiement) ; **Annuler** n'envoie rien. Par le numéro BMI, un WhatsApp part : « Votre salaire du mois de … a été enregistré dans le système de gestion BMI… » avec le montant en FCFA, la date et le mode de paiement, et l'invitation à confirmer la réception dans son espace (gestion.bmitogo.com). Si le numéro BMI ne peut pas l'envoyer, WhatsApp s'ouvre avec le même texte. Un paiement déjà confirmé ne se relance pas." },
        { titre: "La relance automatique", texte: "Chaque matin à 7 h, un paiement toujours « ⏳ à confirmer » **3 jours** après son envoi est relancé **une seule fois** : une notification sur le téléphone de l'employé (« 💵 Confirmez la réception de votre salaire ») et le même WhatsApp. Elle ne vaut que du 3e au 10e jour : un paiement plus ancien se relance au bouton 📲. Jamais un compte de formation, inactif ou bloqué ; sans numéro, la notification part seule." },
        { titre: "Ce qui se lit", texte: "Sous le paiement : « 📲 relancé automatiquement le … » et « relancé le … par … ». Dans 📲 WhatsApp, la ligne ne montre pas le salaire : seuls celui qui a relancé et l'administrateur principal en lisent le détail." },
      ]],

      ["h3", "F. Le crédit BMI"],
      ["etapes", [
        { titre: "La demande (l'employé)", texte: "💵 Mon salaire → 🏦 Crédit BMI : montant souhaité, **motif** obligatoire, et le remboursement — **par retenue sur salaire** (1 à 36 mensualités) ou **libre**. Une seule demande en examen à la fois ; elle s'annule tant qu'elle attend." },
        { titre: "La décision (administrateur)", texte: "👥 Utilisateurs → 🏦 Crédits BMI → **Approuver** : le montant accordé, le nombre de mensualités, un commentaire, le moyen de remise et « D'où sort l'argent ? » (la même question que le salaire). Une dépense « Prêt au personnel » est écrite. **Refuser** demande un motif, que l'employé lit." },
        { titre: "Le remboursement", texte: "Sur salaire : chaque mois, l'échéance est retirée du net et notée payée au virement. Libre : **+ Remboursement** enregistre ce que l'employé rend (jamais plus que le reste dû)." },
        { titre: "📥 Crédit d'avant l'application (administrateur)", texte: "Pour un prêt remis AVANT l'application : bouton **📥 Crédit d'avant l'application** en tête de 🏦 Crédits BMI. L'employé, ce qui **reste dû aujourd'hui** (pas le montant d'origine), le remboursement (mensualités et premier mois, ou libre), un motif. **Aucune caisse ne bouge** : l'argent est sorti avant. La ligne porte « 📥 D'avant l'application »." },
        { titre: "↩ Date d'avant l'application", texte: "Un ancien prêt saisi par erreur avec **Approuver** a écrit une sortie de caisse datée du jour. Sur sa ligne, tant qu'il n'a **aucun remboursement versé en caisse** (une retenue sur salaire ne compte pas) : **↩ Date d'avant l'application** retire cette sortie et garde le crédit, ce qui reste dû et les retenues." },
        { titre: "🗑 Retirer (administrateur principal)", texte: "Un crédit saisi par erreur — un doublon, un faux « + Remboursement » pour annuler une sortie qui n'a pas eu lieu. Motif obligatoire. Le crédit part **avec ses lignes d'argent** : la sortie du prêt et ses remboursements versés en caisse, quelle que soit la caisse ; la confirmation les liste. **Une retenue déjà prise sur un salaire ne disparaît pas** : l'application demande à quel autre crédit la rattacher (son reste dû ne change pas, le bulletin du mois la compte toujours). Une ligne reste dans 🕘 Historique." },
        { titre: "↪ Rattacher la retenue", texte: "S'affiche sur un crédit accordé quand une retenue sur salaire n'est plus portée par aucun crédit (un crédit retiré avant la version 2.101.417). Un clic la rattache : le reste dû ne bouge pas, le bulletin du mois recompte la retenue et son « reste à percevoir » redevient juste." },
      ]],
      ["note", "**Un prêt au personnel n'est pas une charge** : l'argent doit revenir (compte 421, une créance sur l'employé). Il sort bien de la caisse, mais il ne baisse ni le résultat ni les dépenses du tableau de bord ; dans 📤 Dépenses il se lit avec la mention « n'est pas une charge ». Le journal comptable l'écrit en 421 ; un **crédit d'avant l'application** y reçoit une ligne d'ouverture (journal AN : débit 421 / crédit 471, compte d'attente) que le comptable rapproche de ses livres."],
      ["note", "**Un salaire avec une retenue de crédit** garde son montant entier dans 📤 Dépenses (c'est la charge réelle : 60 000 F), avec dessous « sorti de la caisse : 35 000 F — 25 000 F retenus sur le crédit ». La caisse ne perd que ce qui a été remis à l'employé."],

      ["h3", "G. La CNSS du mois (administrateur)"],
      ["etapes", [
        { titre: "💵 Salaires → 🏦 CNSS", texte: "Cocher **Assujetti CNSS** pour chaque employé déclaré. Le n° d'assurance, la date d'embauche et le type se renseignent **une fois** (la date d'embauche et le type restent modifiables même case décochée, et se règlent aussi dans 👥 Utilisateurs → ⋯ Gérer → Paie → 📅 Embauche et contrat) ; les **jours travaillés** et la nature de rémunération, **chaque mois**." },
        { titre: "💾 Enregistrer", texte: "Tant que ce n'est pas enregistré, un bandeau rouge le dit, et le fichier comme le paiement sont **bloqués**." },
        { titre: "📥 Générer le fichier DRC (Excel)", texte: "La Déclaration des Rémunérations et des Cotisations, mensuelle, à déposer sur le portail de la CNSS. Un employé incomplet (n° d'assurance, date d'embauche, jours) est **exclu** et l'écran le dit." },
        { titre: "💸 Enregistrer le paiement CNSS du mois", texte: "Les trois cases : part patronale (22,5 %), part salariale déjà retenue (9 %), total à reverser. Moyen (« Virement bancaire » d'office), caisse, confirmation : une dépense **« Cotisations CNSS »**. Un second paiement du même mois demande confirmation." },
      ]],
      ["attention", "**Si un assujetti est incomplet, le paiement ne le couvre pas** : l'application le dit avant de valider (« vous déclarerez et paierez donc moins que ce que vous devez »). On complète d'abord."],
    ]},

    // ── 5
    { titre: "Boutons et fonctions", blocs: [
      ["table", { entetes: ["Bouton", "Où", "Ce qu'il fait"], largeurs: [2800, 2300, 4200], lignes: [
        ["💵 Salaire", "⋯ Gérer → Paie", "Fixe le salaire de base ; un changement est archivé dans l'avancement, avec son motif."],
        ["📈 Taux %", "⋯ Gérer → Paie", "Taux d'avancement annuel, proposé au prochain changement de salaire."],
        ["📅 Paie suivie depuis", "⋯ Gérer → Paie", "Premier mois de paie suivi dans l'application : les mois d'avant ne sont plus proposés (payés hors de l'application)."],
        ["📅 Embauche et contrat", "⋯ Gérer → Paie", "La date d'embauche, le type (CDI, CDD, apprentissage, stage) et la durée tapée — la fin se calcule (la veille) ; les mêmes que les colonnes de 🏦 CNSS ; imprimés sur le bulletin ; rappel 15 jours avant la fin et la veille."],
        ["🔁 Renouveler", "⋯ Gérer → Paie", "Prolonge un contrat à partir du lendemain de sa fin ; le bouton apparaît 15 jours avant la fin et disparaît un mois après (alors : nouveau contrat)."],
        ["🚪 Sortie", "⋯ Gérer → Paie", "Date et motif de sortie (déclaration CNSS) ; arrête le rappel de fin de contrat."],
        ["📄 Attestation de travail / Document de fin de contrat", "⋯ Gérer → Documents (principal)", "Attestation de travail en poste ; à la sortie, certificat de travail, attestation de stage ou de fin d'apprentissage — signée à votre nom, avec le cachet."],
        ["📤 Mettre à disposition", "⋯ Gérer → Documents (principal)", "Le document de fin dans l'espace de l'employé ; il ne voit plus que lui pendant 24 h, puis son accès se ferme. CDD, stage, apprentissage : fait tout seul à 7 h le jour de la sortie."],
        ["+ Prime / − Avance", "⋯ Gérer → Paie", "Ajoute une prime (payée avec le salaire) ou une avance (sortie de caisse immédiate)."],
        ["🗑 (sur une prime ou une avance)", "💵 Salaires, ligne dépliée", "Retire une prime ou une avance saisie par erreur, motif obligatoire ; l'avance emporte sa sortie de caisse ; refusé pour une prime si le salaire est déjà versé avec elle."],
        ["🏦 Banque", "⋯ Gérer → Paie", "Nom de la banque et numéro de compte (jamais affiché en entier)."],
        ["💸 Payer le salaire", "⋯ Gérer → Paie ; aussi la ligne de 💵 Salaires", "Verse tout ou partie du net du mois."],
        ["Annuler le paiement", "⋯ Gérer → Paie", "Retire le dernier paiement de salaire non confirmé."],
        ["🖨 Bulletin", "💵 Salaires", "Pour le moment, **seule l'administration imprime le bulletin** : dans 💵 Mon salaire, l'employé lit « Votre bulletin de paie s'obtient auprès de l'administration » au lieu du bouton. Le bulletin du mois choisi : nom, fonction, affectation (sa boutique ; pour un employé sans boutique, le **📍 lieu d'affectation** écrit par l'administrateur dans 👥 Utilisateurs, sinon rien), et ce que la fiche porte — matricule, n° d'assuré CNSS, date d'embauche, type de contrat (et la fin d'un CDD), banque avec le numéro de compte réduit à ses quatre derniers chiffres (« …9379 ») ; une ligne non renseignée n'est pas imprimée. Puis les éléments de paie en **deux colonnes, Gains et Retenues** (un remboursement de frais avancés est écrit « hors brut », une avance « déjà versée »), la ligne **TOTAUX**, le **net à percevoir** ; sous le tableau : **salaire brut**, **base CNSS** (« Non assujetti » pour un employé non coché), total des gains et des retenues. Puis les **cumuls de l'année** — du 1er janvier, ou du premier mois de paie suivi s'il est plus tard, au mois du bulletin : brut, CNSS retenue, net, versé, mois avec versement. Enfin les versements et le crédit BMI en cours. L'impôt sur le salaire (IRPP) n'y figure pas."],
        ["📄 Exporter", "💵 Salaires", "Le détail du mois (CSV)."],
        ["Approuver / Refuser / + Remboursement", "🏦 Crédits BMI", "La vie d'un crédit BMI."],
        ["💾 Enregistrer / 📥 Générer le fichier DRC (Excel) / 💸 Enregistrer le paiement CNSS du mois", "🏦 CNSS", "La déclaration et le paiement du mois."],
        ["Envoyer ma demande / Annuler", "🏦 Crédit BMI (employé)", "Demande ou retire une demande de crédit. **Une demande envoyée prévient tous les administrateurs par une notification** (qui, combien, le motif, le mode de remboursement) ; un clic ouvre 👥 Utilisateurs sur la ligne de la demande, dans 🏦 Crédits BMI, où elle se décide. **Quand l'administrateur approuve ou refuse, l'employé reçoit à son tour une notification** : crédit accordé (montant accordé, nombre de mois de retenue) ou refusé (avec le motif donné) ; un clic ouvre 💵 Salaire sur sa ligne."],
      ]}],
    ]},

    // ── 6
    { titre: "Ce qui se passe automatiquement derrière", blocs: [
      ["ul", [
        "**Le net se recalcule** à chaque prime, avance, échéance de crédit ou case CNSS changée.",
        "**Chaque sortie d'argent s'écrit** : « Salaires » (virement, avance), « Prêt au personnel » (crédit accordé), « Cotisations CNSS ». Ce sont des écritures automatiques : elles ne passent pas par la validation du DG et ne se modifient pas dans 📤 Dépenses. Le prêt au personnel, lui, n'est pas une charge : il ne compte pas dans le résultat.",
        "**La personne qui tient la caisse est prévenue** quand l'argent en sort pour un salaire, une avance ou un crédit.",
        "**Le numéro de compte bancaire ne descend jamais en entier** sur une dépense : seuls les quatre derniers chiffres y figurent.",
        "**Un outil perdu** par un salarié peut être retenu sous forme d'avance du mois (chapitre 19) : il apparaît dans les avances.",
      ]],
    ]},

    // ── 7
    { titre: "Interdépendances avec les autres modules", blocs: [
      ["table", { entetes: ["Module", "Le lien"], largeurs: [3100, 6200], lignes: [
        ["👥 Utilisateurs (ch. 2)", "La fiche, le rôle (qui est salarié), l'identité (nom complet sur le bulletin et la CNSS), la banque."],
        ["Commissions (ch. 16)", "Le commercial et le technicien à commission ne sont pas sur la paie ; un technicien BMI touche sa commission à part."],
        ["📤 Dépenses (ch. 17)", "Chaque versement est une dépense ; une avance de frais peut être remboursée avec le salaire."],
        ["🧰 Outillage (ch. 19)", "La retenue d'un outil perdu passe par une avance du mois."],
        ["⚙ Paramètres → 🔒 Données personnelles (ch. 23)", "Le dossier d'accès d'un employé reprend sa paie."],
      ]}],
    ]},

    // ── 8
    { titre: "Contrôles à effectuer", blocs: [
      ["cases", [
        "Chaque salarié a son **salaire de base** et son **identité** (nom complet).",
        "Les primes et avances sont posées sur **le bon mois**.",
        "Les employés déclarés sont cochés **Assujetti CNSS**, avec leur n° d'assurance.",
        "Chaque virement est **confirmé** par l'employé (aucun ⏳ qui traîne).",
        "Les **jours travaillés** du mois sont saisis avant le fichier DRC.",
        "Le paiement CNSS est enregistré **une fois** par mois.",
      ]],
    ]},

    // ── 9
    { titre: "Erreurs fréquentes", blocs: [
      ["table", { entetes: ["L'erreur", "La bonne façon"], largeurs: [4300, 5000], lignes: [
        ["Poser une avance sur le mauvais mois.", "Le mois est demandé en premier : c'est lui qui décide de quel net elle sort."],
        ["Chercher un commercial dans 💵 Salaires.", "Il n'est pas salarié : sa rémunération est dans 👑 Équipe et 💵 Ma commission."],
        ["Oublier de confirmer un virement reçu.", "L'administration le voit « ⏳ À confirmer » : l'employé confirme dans 💵 Mon salaire."],
        ["Générer le fichier DRC avant d'avoir enregistré.", "Bloqué : 💾 Enregistrer d'abord."],
        ["Payer la CNSS avec un assujetti incomplet.", "L'application prévient qu'il est exclu : compléter ses informations."],
        ["Annuler un paiement de salaire déjà confirmé.", "Impossible : seul un paiement non confirmé s'annule."],
      ]}],
    ]},

    // ── 10
    { titre: "Cas pratiques de formation", blocs: [
      ["cas", [
        { situation: "AMA, vendeuse, salaire de base 100 000 F, reçoit une prime de 10 000 F et une avance de 20 000 F en septembre. Elle est assujettie à la CNSS.", reponse: "Retenue CNSS : 9 % de 110 000 = 9 900 F. Net : 100 000 + 10 000 − 20 000 − 9 900 = **80 100 F**. Les 20 000 F sont déjà sortis de la caisse le jour de l'avance." },
        { situation: "L'administrateur verse 50 000 F à AMA le 30, puis le reste le 5.", reponse: "Deux virements du même mois ; « Reste à verser » tombe à 30 100 F puis à 0. Chacun attend sa confirmation." },
        { situation: "KOFFI, magasinier, demande un crédit de 60 000 F remboursé en 3 mensualités.", reponse: "Une fois approuvé, 20 000 F sont retirés de son net pendant 3 mois ; la caisse a sorti 60 000 F en « Prêt au personnel » — sans toucher au résultat, puisque l'argent revient." },
        { situation: "ANGELE devait encore 400 000 F d'un prêt reçu avant l'application.", reponse: "📥 Crédit d'avant l'application : 400 000 F restants, ses mensualités, son premier mois. Aucune caisse ne bouge. Si on l'avait approuvé par erreur avec « Approuver », ↩ Date d'avant l'application retire la sortie de caisse." },
        { situation: "Pour septembre, la base CNSS d'AMA est 110 000 F.", reponse: "Part salariale 9 900 F (déjà retenue), part patronale 22,5 % = 24 750 F : environ **34 650 F** à reverser pour elle." },
        { situation: "Un employé est coché assujetti mais sans n° d'assurance.", reponse: "Il est exclu du fichier et du paiement, et l'écran le dit en ambre : on complète avant de déclarer." },
      ]],
    ]},

    // ── 11
    { titre: "Exercice à faire par l'employé", blocs: [
      ["p", "En **espace formation**, avec le formateur :"],
      ["ol", [
        "(Administrateur) Fixer le salaire d'un employé d'entraînement, avec un motif.",
        "Poser une prime et une avance sur le mois en cours ; lire le net dans 💵 Salaires.",
        "Payer une partie du salaire ; (l'employé) le confirmer dans 💵 Mon salaire.",
        "(L'employé) Demander un crédit sur 3 mois ; (administrateur) l'approuver ; constater la retenue.",
        "(Administrateur) Cocher l'employé assujetti CNSS, saisir ses informations, enregistrer, générer le fichier DRC.",
        "Imprimer le bulletin du mois.",
      ]],
    ]},

    // ── 12
    { titre: "Critères de validation de la formation", blocs: [
      ["p", "La formation est validée quand l'employé, sans aide :"],
      ["cases", [
        "nomme les six rôles salariés ;",
        "calcule un net avec prime, avance, crédit et CNSS ;",
        "distingue une prime (payée avec le salaire) d'une avance (sortie tout de suite) ;",
        "verse et fait confirmer un virement ;",
        "suit un crédit BMI de la demande au remboursement ;",
        "prépare la CNSS du mois.",
      ]],
      ["h3", "Questions de contrôle"],
      ["questions", [
        "Qui est sur la paie chez BMI, et qui ne l'est pas ?",
        "De quoi se compose le net à percevoir ?",
        "Sur quelle somme se calcule la retenue CNSS de 9 % ?",
        "Pourquoi une avance sort-elle de la caisse tout de suite, et pas une prime ?",
        "Que faut-il pour qu'un virement passe « ✅ Payé & confirmé » ?",
        "Qui peut lire la fiche de paie d'un employé ?",
        "Qu'est-ce qui bloque le fichier DRC ?",
        "Quelle dépense écrit un crédit BMI accordé ?",
      ]],
    ]},
  ],

  fiche: {
    criteres: [
      "Nomme les rôles salariés",
      "Calcule un net (prime, avance, crédit, CNSS)",
      "Distingue prime et avance",
      "Verse un virement et le fait confirmer",
      "Suit un crédit BMI",
      "Prépare et paie la CNSS du mois",
      "Imprime un bulletin",
      "Répond juste aux huit questions de la rubrique 12",
    ],
  },
};
