// ============================================================
// MANUEL DE FORMATION — CHAPITRE 16 : Commissions et primes
//
// Des MOTS, rien d'autre. Chaque bouton, chaque chiffre vient du code :
// lib/calculs.js (commissionBloquee — réception ET solde de la dette ;
// commissionBrute — CA × taux, moins le rabais ; motifBlocageCommission ;
// repartirCommissions ; repartirCommissionEquipe ; SEUIL_CHEF_EQUIPE = 5,
// TAUX_EQUIPE_DEFAUT = 10 ; filleulsDe ; estChefEquipe ; partParrainBloquee ;
// posesAvecApporteur ; moyenDuClientPourApporteur ; poserMoyenApporteur ;
// debloquerCommissionsReception ; SEUIL_COMMERCIAL = 5 ;
// TAUX_PARRAINAGE_CLIENT = 3, tauxParrainageDefaut ; ACTIONS_POUVOIR —
// act_commission ; choisirBoutiqueDebitG ; construirePaiementPrime,
// primeDejaPayee, primesEnAttente, primesDeTechnicien, retenueOutilPourPrime),
// screens/MonEquipe.jsx (👑 Équipe / 👑 Mon équipe — Performances par
// commercial, ✓ Marquer payé, ↩ Annuler paiement ; ⭐ Chefs d'équipe, ✓ Payer ;
// 🤝 Apporteurs externes, ✓ Payer, ✏️ Moyen, 🎖 Promouvoir commercial),
// screens/MaCommission.jsx (💵 Ma commission), screens/Commerciaux.jsx
// (🎯 Commerciaux), screens/PrimesRemises.jsx (💰 Primes remises),
// screens/PrimesRecues.jsx (💰 Primes reçues), screens/Ventes.jsx (Commercial,
// Rabais offert, 🤝 apporteur externe, parrain du client),
// screens/Utilisateurs.jsx (💰 Commission, ⭐ Équipe, Nommer chef, 🤝 Parrain),
// screens/Parametres.jsx (🤝 Taux de parrainage par défaut),
// screens/EspaceClient.jsx (🤝 Parrainez vos proches), App.jsx (onglets),
// lib/commissionsDues.js (le message « commission due » ; et, depuis le
// 13/11/2026, la commission PAYÉE : envoiDeCommissionPayee,
// envoyerAvisCommissionPayee), lib/whatsappModeles.js (commission_due,
// commission_payee), lib/lignesPrivees.js (le détail dans 📲 WhatsApp),
// lib/historiqueCommissions.js et components/HistoriquePaiements.jsx (🧾
// l'historique des paiements, 13/11/2026 : paiementsDeCommission — relu dans
// les dépenses « Commissions » et « Prime d'installation » —,
// voitTousLesPaiements, clesDuChef, telechargerHistorique), src/pdf.js
// (genererHistoriqueCommissions — le PDF).
// Les frais d'installation se répartissent au chapitre 15 ; l'apporteur
// nommé dans un devis au chapitre 13 ; la retenue d'un outil perdu au 19.
// ============================================================
export const CHAPITRE = {
  numero: 16,
  titre: "Commissions et primes",
  sousTitre: "Qui touche quoi, quand l'argent devient dû, et comment il sort de la caisse — commerciaux, chefs d'équipe, apporteurs, parrains, primes d'installation",
  public: "Administrateur, responsable commercial, gérant, chefs d'équipe ; commercial, technicien, technicien BMI (leur propre commission) ; vendeur (les primes à payer par sa boutique)",
  duree: "1 h 15, puis l'exercice en espace formation",
  prerequis: "Le chapitre 5 (Ventes) : c'est la vente qui porte le commercial, le rabais et l'apporteur. Le chapitre 7 (Dettes) : une commission attend le solde du client. Le chapitre 15 (Chantiers) : la réception et les parts d'installation.",

  sections: [
    // ── 1
    { titre: "Objectif du module", blocs: [
      ["p", "À la fin de ce chapitre, l'employé sait :"],
      ["ul", [
        "dire **qui peut toucher de l'argent** sur une vente : le commercial, son responsable, le chef d'équipe, l'apporteur externe, le client parrain, le technicien de chantier ;",
        "calculer une **commission** : chiffre d'affaires × taux, **moins le rabais** que le commercial a offert ;",
        "expliquer **pourquoi une commission attend** : la réception des travaux, **et** le solde du client ;",
        "**payer** une commission, une commission d'équipe, un apporteur externe, depuis 👑 Équipe ;",
        "suivre **sa propre commission** dans 💵 Ma commission ;",
        "faire payer une **prime d'installation** par la bonne boutique (💰 Primes remises) et la suivre (💰 Primes reçues).",
      ]],
      ["regle", "**Un franc ne sort pas de la caisse avant d'y être entré** (Timo, 29/08/2026). Une commission, une part de parrain ou d'apporteur ne devient due qu'après **deux** choses : la **réception** des travaux (quand il y a un chantier) **et** le **solde** de la dette du client."],
    ]},

    // ── 2
    { titre: "Qui peut l'utiliser", blocs: [
      ["table", { entetes: ["Le geste", "Qui"], largeurs: [4300, 5000], lignes: [
        ["Voir 👑 Équipe (tout)", "**L'administrateur** (onglet « 👑 Équipe »)."],
        ["Voir 👑 Mon équipe", "**Le responsable commercial** ; **le gérant** (depuis le 05/11/2026 : il paie ce que l'application a calculé — commerciaux, chefs d'équipe, apporteurs externes ; il n'assigne pas de tâches d'ici) ; le **commercial, le technicien, le technicien BMI** seulement s'il est **chef d'équipe ⭐**."],
        ["✓ Marquer payé / ✓ Payer / ✏️ Moyen", "Ceux qui ont l'écran **et** le pouvoir « 💰 Valider / payer les commissions » (retirable dans 🔐 Pouvoirs)."],
        ["↩ Annuler paiement", "**L'administrateur.**"],
        ["🎖 Promouvoir commercial (un apporteur externe)", "**L'administrateur.**"],
        ["🧾 Historique des paiements (👑 Mon équipe) : lire, PDF, Excel, 📄 relevé d'une personne", "**L'administrateur, le responsable commercial, le gérant** : les paiements de tout le monde. **Un chef d'équipe ⭐** : les siens et ceux de **ses recrues**, rien d'autre."],
        ["💵 Ma commission", "Commercial, technicien, technicien BMI, responsable commercial — et **tout employé qui a un taux ou des ventes à son nom**."],
        ["🎯 Commerciaux (agents, performance)", "**L'administrateur.**"],
        ["Fixer un taux de commission, un taux d'équipe, nommer un chef, donner un parrain", "**L'administrateur** (👥 Utilisateurs → ⋯ Gérer)."],
        ["Taux de parrainage par défaut", "**L'administrateur** (⚙ Paramètres)."],
        ["💰 Primes remises (payer une prime d'installation)", "**Le vendeur ou le gérant** de la boutique désignée ; l'administrateur paie aussi depuis 🏠 Clients installés."],
        ["💰 Primes reçues", "**Toute personne qui peut recevoir une prime** (10/10/2026) : le technicien à commission et tous les salariés (vendeur, gérant, magasinier, technicien BMI, responsable commercial, comptable). Pas le commercial : il n'est ni sur la paie ni dans une équipe de chantier."],
      ]}],
      ["note", "**Le mur formation / réel s'applique** : 👑 Équipe et 💵 Ma commission ne montrent que les personnes et les ventes de l'espace regardé ; la caisse qui paie est choisie dans cet espace."],
    ]},

    // ── 3
    { titre: "Accès dans APP-BMI", blocs: [
      ["table", { entetes: ["Où", "Ce qu'on y trouve"], largeurs: [3100, 6200], lignes: [
        ["👑 Équipe / 👑 Mon équipe", "Période (Ce mois / Cette année / Depuis le début) ; les tâches à valider ; **Performances par commercial** (un bloc repliable, avec le nombre de commerciaux) ; la période se règle sur la ligne du titre, ses explications sont derrière **ⓘ « Que règle la période ? »** ; **⭐ Chefs d'équipe**, **🤝 Apporteurs externes** et **🧾 Historique** sont repliés à l'ouverture (le titre dit ce qui est « À payer ») ; **🧲 Prospection** (par personne, sur la période : prospects enregistrés, contacts notés, visites faites, devis établis, clients gagnés ; et la situation d'aujourd'hui : prospects actifs, 🔔 à relancer, 💤 dormants — une lecture, rien à saisir ; la colonne **« Objectif du mois »** dit « 12 / 20 » : les prospects enregistrés ce mois-ci contre l'objectif. **L'administrateur seul** fixe l'objectif commun (« ✏️ Changer », au-dessus du tableau) et, par le bouton 🎯 d'une ligne, un objectif propre à une personne — 0 ou vide = aucun). **Chaque matin à 7 h**, le responsable commercial, les administrateurs et le chef d'équipe ⭐ du commercial reçoivent une notification le jour où un commercial atteint **4 jours** sans prospect enregistré ni contact noté, et le jour où une relance est en retard de **2 jours** (une fois, pas tous les matins ; **⭐ Chefs d'équipe** ; **🤝 Apporteurs externes** ; en bas, **🧾 Historique des paiements de commission** (PDF, Excel, et le relevé d'une personne)."],
        ["💵 Ma commission", "Les boutons de période sont sur la ligne du titre (la phrase qui explique la période est derrière « ⓘ »). **Une rangée de cinq cartes** : chiffre d'affaires, taux, commission à payer (tout ce qui reste dû, quelle que soit la période), ⏳ en attente de réception, 💰 en attente du paiement du client — leurs explications se lisent derrière « ⓘ » sous les cartes. Puis mon équipe ; **« Répartition par boutique » et « 🔧 Mes primes d'installation » côte à côte** ; et deux blocs **repliés** qui s'ouvrent au clic sur leur titre : **🧾 Historique de mes paiements** (commissions et primes d'installation, avec **📄 Télécharger mon relevé (PDF)**) et « Détail de mes ventes en attente »."],
        ["🎯 Commerciaux", "Les agents, leur zone, leur objectif mensuel, et un classement par chiffre d'affaires."],
        ["💰 Primes remises", "Les demandes de prime adressées à la caisse de SA boutique, **en tableau** (Technicien, Chantier, Demandé, Montant, et le geste écrit « ✓ Valider et payer »). L'explication est derrière « ⓘ ». L'historique des primes payées est **replié** : on l'ouvre au clic sur son titre, et il se lit en tableau."],
        ["💰 Primes reçues", "Toutes mes primes : parts d'installation, 🎁 primes sur chantier et primes sur salaire. Deux petites cartes de totaux (⏳ en attente, ✅ déjà payé) sur la ligne du titre, puis **« Mes primes de chantier » et « Mes primes sur salaire » côte à côte, en tableaux** (sur téléphone : une carte par prime). 💵 Ma commission et 💵 Mon salaire gardent aussi les leurs."],
        ["💰 Ventes (formulaire)", "Le **Commercial** de la vente, le **Rabais offert**, la case **🤝 apporteur externe**."],
        ["🏠 Mon espace (client)", "Le cadre **🤝 Parrainez vos proches** et ses gains."],
      ]}],
      ["note", "**La règle des lignes de toute l'application** (Timo, 15/10/2026 : « en faire une règle générale pour l'application ») : dans 🎯 Commerciaux et 👑 Mon équipe, le **nom reste figé à gauche** (la médaille du classement devant) ; **depuis le 18/11/2026, dans 👑 Mon équipe, les gestes sont écrits en toutes lettres** (boutons « 🗂 Ses tâches », « ✅ Assigner une tâche », « 💵 Payer la commission », « 📄 Relevé », « ↩ Annuler un paiement », alignés en petits boutons (Suivi puis Argent, sans titres) ; sur téléphone, une carte par commercial), **depuis le 19/11/2026, 🎯 Commerciaux suit la même charte** : la colonne « À faire » porte **✏️ Modifier (zone, objectif)** et « ▸ Détail » ; le détail range **Statut** (⏸ Désactiver / ▶ Réactiver) et **Classer** (🗑 Supprimer) ; sur téléphone, une carte par commercial. Les **boutons ronds** restent ailleurs, le nom au survol : 🗂 voir les tâches (la ligne se marque en bleu), ✅ assigner une tâche, 💵 marquer payé / payer, ↩ annuler un paiement, 💳 changer le moyen d'un apporteur, 🎖 promouvoir commercial, 📄 le relevé de ses paiements (PDF). Le statut d'un agent est une pastille (Actif / Inactif). Dans le partage des frais, 📤 demander le paiement et ✓ valider et payer sont aussi des boutons ronds."],
    ]},

    // ── 4
    { titre: "Procédure pas à pas", blocs: [
      ["h3", "A. Les six façons de toucher de l'argent"],
      ["table", { entetes: ["Qui", "Sur quoi", "Combien"], largeurs: [2600, 3400, 3300], lignes: [
        ["Le **commercial** d'une vente", "La vente où il est nommé « Commercial »", "Chiffre d'affaires × **son taux** (👥 Utilisateurs), **moins le rabais** qu'il a offert."],
        ["Le **responsable** associé", "Une vente où il est nommé responsable", "Chiffre d'affaires × son taux (il ne paie pas le rabais du commercial)."],
        ["Le **chef d'équipe ⭐**", "Les ventes de ses **recrues**", "**10 %** de la commission de chaque recrue d'office (« ⭐ Équipe », réglable)."],
        ["L'**apporteur externe** 🤝", "La vente (ou la pose seule) qu'il a amenée", "**3 %** du total d'office ; jamais un montant fixe, sauf l'administrateur principal (chapitre 5)."],
        ["Le **client parrain**", "L'installation de son filleul", "**3 %** du total d'office (⚙ Paramètres → 🤝 Taux de parrainage par défaut, ou un taux personnel)."],
        ["Le **technicien de chantier**", "Les frais d'installation", "Sa **part** de la répartition (chapitre 15, rubrique 4 G)."],
      ]}],
      ["h3", "B. Quand une commission devient due"],
      ["etapes", [
        { titre: "Vente au comptoir, payée comptant", texte: "Due **tout de suite** : pas de chantier, pas de dette." },
        { titre: "Vente à crédit", texte: "Due quand la **dette est soldée**. Tant que le client doit, la ligne dit « 💰 + … — client doit … »." },
        { titre: "Vente née d'un devis d'installation", texte: "Gelée jusqu'à la **réception** du chantier (PV signé, forcé, ou réception automatique à 7 jours) — **puis** jusqu'au solde de la dette. La ligne dit « ⏳ + … à la réception »." },
        { titre: "Le jour venu", texte: "Rien à faire : la commission **s'ajoute d'elle-même** à la colonne « Commission due ». Le parrain reçoit un message dans son espace." },
      ]],
      ["h3", "C. Payer la commission d'un commercial (👑 Équipe)"],
      ["etapes", [
        { titre: "Choisir la période", texte: "Ce mois, Cette année, ou Depuis le début : elle règle le **chiffre d'affaires**, le **nombre de ventes** et le **« déjà payé »**. La **commission due**, elle, montre **toujours tout ce qui reste à payer**, quelle que soit la date de la vente : une vente d'octobre devenue due en novembre apparaît sur « Ce mois ». Elle ne compte que les ventes **pas encore réglées** et **exigibles**." },
        { titre: "✓ Marquer payé", texte: "Sur la ligne du commercial. Choisir le **moyen de paiement** (la banque de sa fiche est rappelée), puis **« D'où sort l'argent ? »** : la caisse d'une boutique de l'espace (en espèces, pas plus que ce qu'elle contient), et en réel 👤 Chez le DG ou 🧾 Chez le comptable ; un **virement bancaire** demande aussi d'où il part — 🏦 BANQUE, et en réel 👤 Chez le DG ou 🧾 Chez le comptable. **C'est la seule question** : payée chez le DG, par la BANQUE ou chez le comptable, la dépense reste dans CETTE caisse — elle ne sort du tiroir d'aucune boutique et ne pèse sur le résultat d'aucune ; elle se lit dans 📤 Dépenses (cadres « 👤 Payées chez le DG » et « 🏦 Payées par la BANQUE », ou l'onglet 🧾 Chez le comptable) et dans le relevé de la caisse. En formation, un virement part de la BANQUE et demande à quelle boutique compter la charge." },
        { titre: "Lire la confirmation", texte: "Montant, nombre de ventes, taux ; et ce qui **n'est pas** payé aujourd'hui (⏳ réception, 💰 client qui doit encore). **Action définitive** pour ces ventes." },
        { titre: "Ce qui s'écrit", texte: "Une dépense **« Commissions »** dans la caisse choisie ; le montant exact est inscrit sur chaque vente ; le commercial reçoit un message dans 💬 Messages **et un WhatsApp du numéro BMI** (« commission payée », plus bas) ; le vendeur (ou le comptable) de la caisse est prévenu." },
      ]],
      ["attention", "**Seules les ventes exigibles sont marquées payées.** Une vente gelée reste en attente : le jour de la réception, sa commission revient d'elle-même dans « Commission due ». Si un paiement a été fait par erreur, **↩ Annuler paiement** (administrateur) remet les ventes « à payer » et retire la dépense — **depuis la même période** que celle du paiement, sinon l'application refuse (« Depuis le début » pour tout annuler)."],
      ["h3", "D. Le chef d'équipe ⭐"],
      ["etapes", [
        { titre: "Devenir chef", texte: "**Automatiquement à 5 recrues** (commerciaux ou techniciens dont il est le parrain — 👥 Utilisateurs → 🤝 Parrain), ou **nommé** par l'administrateur (« Nommer chef »). Un technicien BMI peut être nommé chef." },
        { titre: "Sa part", texte: "Un pourcentage de la commission de chaque recrue (**10 %** d'office, « ⭐ Équipe … % »). Même règle de gel : rien tant que la vente de la recrue est gelée." },
        { titre: "✓ Payer (cadre ⭐ Chefs d'équipe)", texte: "Moyen, « D'où sort l'argent ? », confirmation : une dépense « Commissions » (commission d'équipe), un message au chef dans 💬 Messages et un WhatsApp du numéro BMI." },
      ]],
      ["h3", "E. L'apporteur externe 🤝"],
      ["etapes", [
        { titre: "Il se déclare sur la vente ou dans le devis", texte: "Nom, téléphone, **3 %** grisé (chapitres 5 et 13). Il n'a **pas de compte** : il n'existe que sur ses ventes." },
        { titre: "✓ Payer (cadre 🤝 Apporteurs externes)", texte: "**Aucune question sur le moyen** : il est payé **par le moyen avec lequel le client a payé** (« 💳 Mobile Money (Flooz) — comme le client a payé »). La confirmation le nomme. Puis « D'où sort l'argent ? », comme pour les autres paiements. Il n'a pas de compte, donc pas de 💬 Messages : c'est **le WhatsApp du numéro BMI** qui lui dit qu'il a été payé (plus bas), avec le numéro noté sur ses ventes." },
        { titre: "✏️ Moyen", texte: "Pour le payer autrement : on choisit une fois, c'est retenu (« choisi »)." },
        { titre: "🎖 Promouvoir commercial (administrateur)", texte: "À partir de **5 clients apportés** (« 🎖 Éligible commercial ») : un compte commercial est créé, avec identifiant, mot de passe provisoire et taux." },
      ]],
      ["h3", "F. Le client parrain"],
      ["etapes", [
        { titre: "Le client parraine", texte: "🏠 Mon espace → **🤝 Parrainez vos proches** : nom et numéro du proche ; un compte est créé pour lui, et WhatsApp s'ouvre pour le prévenir." },
        { titre: "Le filleul achète une installation", texte: "À l'encaissement du devis, le parrain est posé comme **apporteur** de la vente, à son taux (3 % d'office)." },
        { titre: "Il voit ses gains", texte: "« À vous verser », « En attente », « Déjà reçu » dans son espace. Il est payé comme un apporteur externe, depuis 👑 Équipe, et reçoit le même WhatsApp « commission payée », qui le renvoie à son espace." },
      ]],
      ["h3", "Le message « commission due »"],
      ["etapes", [
        { titre: "Il part tout seul, du numéro WhatsApp BMI", texte: "Le jour où une commission devient **due** (réception **et** solde du client), le message « Commission BMI TOGO » part au commercial ou au technicien de la vente, au responsable, au parrain ou à l'apporteur externe — le jour où l'administrateur principal ouvre l'application." },
        { titre: "Ce qu'il dit", texte: "Le montant et le client. Un employé ou un parrain qui a un compte est renvoyé à son espace ; **un apporteur externe est invité à passer à la boutique de la vente**, avec son numéro." },
        { titre: "Le technicien, pour sa part des frais d'installation", texte: "Une fois la répartition faite (🏠 Clients installés → 🔧 Frais), le chantier **réceptionné** et le client **soldé**, chaque technicien de l'équipe dont la part n'est pas encore payée reçoit le même message avec **sa part** et le nom du client. Une part de 0 F n'envoie rien ; refaire la répartition sans changer sa part ne le renvoie pas." },
        { titre: "Il ne promet pas le paiement du jour", texte: "« Elle vous sera réglée prochainement » : le paiement reste le geste ✓ Payer ci-dessus. Une commission annoncée ne l'est jamais deux fois ; en formation, rien ne part." },
      ]],
      ["h3", "Le message « commission payée »"],
      ["etapes", [
        { titre: "Il part tout seul, juste après le paiement", texte: "Dès que ✓ Marquer payé ou ✓ Payer est confirmé, le message « Commission BMI TOGO » part **du numéro WhatsApp BMI**, **sans question**, au commercial ou au technicien, au chef d'équipe, à l'apporteur externe ou au parrain — vers le numéro de sa fiche (pour un employé) ou celui noté sur ses ventes (apporteur, parrain). La confirmation du paiement dit « 📲 Avis de paiement envoyé du numéro BMI à … »." },
        { titre: "Ce qu'il dit", texte: "Le montant, **pour quoi** (« pour la vente de MR ERIC », « pour 3 ventes », « d'équipe sur vos recrues » pour un chef, « pour le chantier de … » pour une pose seule), la date et le moyen (« en espèces », « par Mobile Money (Flooz) », « par virement bancaire »). Qui a un compte (employé, parrain) est renvoyé à **son espace** ; un apporteur externe est **remercié** de nous avoir recommandé ce client (ou ces clients)." },
        { titre: "Quand il ne part pas", texte: "Sans numéro, rien ne part et la confirmation le dit ; le numéro d'un employé se saisit dans 👥 Utilisateurs → ⋯ Gérer → 📞 Téléphone. **En formation, rien ne part.** Tant que Meta n'a pas approuvé le modèle, rien ne part non plus, et la confirmation le dit. Le message dans 💬 Messages, lui, part comme avant." },
        { titre: "Dans 📲 WhatsApp", texte: "La ligne est **privée** : seuls celui qui a payé et l'administrateur principal lisent le montant ; les autres lisent « 🔒 Avis de commission payée envoyé ». Un paiement annulé (↩ Annuler paiement) laisse la ligne sans détail." },
      ]],
      ["h3", "G. Les primes d'installation"],
      ["etapes", [
        { titre: "La répartition (administrateur)", texte: "🏠 Clients installés → 🔧 Frais (chapitre 15)." },
        { titre: "📤 Demander le paiement", texte: "L'administrateur choisit **la caisse qui paiera** — la caisse où le client a payé est proposée en premier (pour un devis encaissé, le **🏗 DÉPÔT CHANTIER**), il peut en prendre une autre : la demande apparaît dans **💰 Primes remises** de cette boutique. Une part qui sort du **🏗 DÉPÔT CHANTIER** n'a ni vendeur ni gérant : **l'administrateur seul** la valide, dans 🏠 Clients installés." },
        { titre: "✓ Valider et payer (le vendeur ou le gérant de la boutique)", texte: "Moyen de paiement, confirmation, sortie de caisse. La personne payée est prévenue de deux façons : un message dans 💬 Messages (qui la renvoie vers « 💰 Primes reçues » si elle est technicien à commission, vers « 💵 Ma commission » sinon), et **un WhatsApp qui part tout seul du numéro BMI** vers le numéro de sa fiche : chantier, montant reçu, moyen, et la retenue pour outil perdu s'il y en a une. Sans numéro sur sa fiche, rien ne part et la confirmation le dit ; en formation, rien ne part. Dans 📲 WhatsApp, le détail de cet avis ne se lit que par celui qui a payé et l'administrateur principal. Une part **déjà payée** (par l'administrateur, ou sur un autre appareil) est refusée : la caisse n'est jamais débitée deux fois." },
        { titre: "Outil perdu", texte: "Un technicien **à commission** qui doit un outil perdu voit la retenue **annoncée** et prise sur sa part ; « Il reçoit : … » (chapitre 19)." },
        { titre: "💰 Primes reçues (toute personne qui peut recevoir une prime)", texte: "« En attente de paiement », « Déjà payé » ; puis **🔧 Mes primes de chantier** — pour chaque chantier : répartition enregistrée, demandée au paiement, ou payée le … (une 🎁 prime sur chantier est dite « prise sur la part de BMI ») ; puis **💵 Mes primes sur salaire** — le mois, le motif, qui l'a accordée, « versée avec le salaire du mois » ou « sera versée ». Un remboursement de frais avancés n'y figure pas : ce n'est pas une prime (il reste dans 💵 Mon salaire)." },
        { titre: "🎁 La prime de chantier d'un employé de boutique (administrateur)", texte: "Un gérant, un vendeur ou un magasinier qui a suivi un chantier : 👥 Utilisateurs → ⋯ Gérer → Paie → **+ Prime → « 🏠 Prime sur chantier »**. La liste montre les chantiers liés à **sa boutique**, dont le partage des frais est validé depuis **moins de 3 mois**, et sans prime déjà posée pour lui. Le montant est **pris sur la part de BMI** — jamais au-delà, les parts des techniciens ne bougent pas. Elle se paie ensuite **comme une part de technicien** (📤 Demander le paiement, puis ✓ Valider et payer) ; **personne ne valide le paiement de sa propre prime**. L'employé la voit dans **💵 Ma commission** (« 🎁 prime de chantier »), rien à valider de son côté. Refaire le partage garde les primes posées." },
      ]],
      ["h3", "H. 🧾 L'historique des paiements, et le relevé d'une personne"],
      ["etapes", [
        { titre: "Où", texte: "**👑 Mon équipe**, tout en bas : « 🧾 Historique des paiements de commission ». **💵 Ma commission** : « 🧾 Historique de mes paiements » — chacun y lit les siens." },
        { titre: "Ce qu'il montre", texte: "Chaque paiement **réellement fait** : les commissions (sur ventes, d'équipe, apporteurs externes, parrains) **et** les primes d'installation (parts des frais, 🎁 primes de chantier). Pour chacun : la date et l'heure, qui a été payé, le type, **pour quoi** (« 1 vente : MR ERIC », « Chantier KOFFIVI MASSA (chef de chantier) - 30 % »), le **montant versé**, le moyen et la caisse, et qui a payé. Une part réduite pour un outil perdu le dit sous le montant (« part … − … retenus (outil perdu) ») ; une part entièrement retenue apparaît à 0 F." },
        { titre: "La période", texte: "Il suit la période de l'écran (Ce mois, Cette année, Depuis le début ; dans 💵 Ma commission aussi « Personnalisée »). Le total versé et le nombre de paiements sont écrits dans son titre. Pour tout voir : « Depuis le début »." },
        { titre: "Une personne", texte: "La liste « Toutes les personnes » ne garde que la personne choisie ; le bouton devient « 📄 Relevé de cette personne (PDF) ». C'est le chemin pour quelqu'un qui n'a pas de ligne dans les tableaux du dessus — un technicien payé seulement de parts d'installation, par exemple." },
        { titre: "📄 Le PDF et l'Excel", texte: "« 📄 Télécharger en PDF » : le logo, la période, quatre cases (total versé, nombre de paiements, commissions, primes d'installation), le tableau dans l'ordre des dates et le total. « Excel » : le même tableau. Les deux reprennent exactement ce que l'écran montre." },
        { titre: "Le bouton rond 📄 sur la ligne d'une personne", texte: "Dans Performances, ⭐ Chefs d'équipe et 🤝 Apporteurs externes : il télécharge **le relevé de cette personne seule** sur la période. **Un apporteur externe n'a pas de compte** : c'est ce papier qu'on lui remet s'il demande ce qu'il a reçu. Le bouton n'apparaît que si la personne a un paiement sur la période." },
      ]],
      ["note", "**Qui voit quoi** : l'administrateur, le responsable commercial et le gérant voient les paiements de tout le monde ; **un chef d'équipe ⭐ voit les siens et ceux de ses recrues**, rien d'autre. Le mur formation / réel s'applique. **Un paiement annulé (↩ Annuler paiement) n'y figure plus.** Rien n'est écrit : l'historique est relu dans les paiements déjà enregistrés (les dépenses « Commissions » et « Prime d'installation »). Au-delà des 20 plus récents, les paiements de plus de 3 mois passent dans « 📁 Paiements archivés »."],
    ]},

    // ── 5
    { titre: "Boutons et fonctions", blocs: [
      ["table", { entetes: ["Bouton", "Où", "Ce qu'il fait"], largeurs: [2800, 2300, 4200], lignes: [
        ["Ce mois / Cette année / Depuis le début", "👑 Équipe, 💵 Ma commission", "Choisit la période du chiffre d'affaires, des ventes et du « déjà payé ». La commission à payer montre toujours tout ce qui reste dû."],
        ["✓ Marquer payé", "👑 Équipe → Performances", "Paie la commission due d'un commercial ; dépense « Commissions » ; le WhatsApp « commission payée » part tout seul."],
        ["↩ Annuler paiement", "👑 Équipe → Performances", "Remet les ventes réglées de la période « à payer » et retire la dépense (administrateur)."],
        ["✅ / 🗂 (boutons ronds)", "👑 Équipe → Performances", "Assigne une tâche ; montre les tâches d'un membre. À l'assignation puis à la validation, le membre reçoit un WhatsApp du numéro BMI (« tache_assignee », « tache_validee ») ; rouvrir une tâche n'envoie rien. Sans numéro sur sa fiche, l'écran le dit."],
        ["✓ Payer", "⭐ Chefs d'équipe", "Paie la commission d'équipe d'un chef ; le WhatsApp « commission payée » part tout seul."],
        ["✓ Payer", "🤝 Apporteurs externes", "Paie l'apporteur par le moyen du client (ou son moyen choisi) ; le WhatsApp « commission payée » part tout seul."],
        ["✏️ Moyen", "🤝 Apporteurs externes", "Change le moyen de paiement d'un apporteur ; retenu ensuite."],
        ["🎖 Promouvoir commercial", "🤝 Apporteurs externes", "Crée un compte commercial à un apporteur de 5 clients ou plus."],
        ["📄 (bouton rond)", "👑 Mon équipe → Performances, ⭐ Chefs d'équipe, 🤝 Apporteurs externes", "Télécharge le relevé d'UNE personne sur la période (PDF) — celui qu'on remet à un apporteur externe."],
        ["📄 Télécharger en PDF / Excel", "👑 Mon équipe → 🧾 Historique des paiements de commission", "L'historique de la période : toutes les personnes, ou celle choisie dans la liste (« 📄 Relevé de cette personne (PDF) »)."],
        ["📄 Télécharger mon relevé (PDF) / Excel", "💵 Ma commission → 🧾 Historique de mes paiements", "Mes commissions et mes primes d'installation versées sur la période."],
        ["📄 Exporter les commissions", "🎯 Commerciaux", "Exporte le classement de la période (CSV)."],
        ["✏️ Modifier · ⏸ Désactiver · 🗑 Supprimer (« À faire » et « ▸ Détail »)", "🎯 Commerciaux", "Objectif mensuel d'un agent ; activer ou retirer. Le taux ne s'y change pas."],
        ["✓ Valider et payer", "💰 Primes remises", "Paie une prime d'installation depuis la caisse de la boutique."],
        ["💰 Commission … % / ⭐ Équipe … % / Nommer chef / 🤝 Parrain", "👥 Utilisateurs → ⋯ Gérer", "Taux de commission, taux d'équipe, chef, recruteur."],
      ]}],
      ["attention", "**Un seul taux, celui de la fiche d'employé** (👥 Utilisateurs → ⋯ Gérer → 💰 Commission). C'est lui qui paie, et 🎯 Commerciaux l'**affiche** sans pouvoir le changer (colonne « Taux », et l'estimation « Commissions estimées (CA × taux) »). Un agent de 🎯 Commerciaux **sans compte** affiche « — sans compte » : personne ne le paie."],
    ]},

    // ── 6
    { titre: "Ce qui se passe automatiquement derrière", blocs: [
      ["ul", [
        "**À la réception** d'un chantier (PV signé, forcé, ou automatique à 7 jours), la commission du commercial et la part du parrain ou de l'apporteur sont **débloquées**. Le parrain reçoit un message : « maintenant due » si son filleul a fini de payer, sinon « deviendra due dès que votre filleul aura fini de payer ».",
        "**Au solde de la dette**, la commission gelée « 💰 » passe d'elle-même dans « Commission due ».",
        "**Un rattrapage**, à l'ouverture de l'application par un compte de BMI, débloque les chantiers déjà réceptionnés dont la vente était restée gelée. C'est lui qui débloque un PV **signé par le client** (dans son espace ou sur bmitogo.com) : l'appareil d'un client ne touche jamais une vente.",
        "**🏦 Le gérant (ou le comptable) est prévenu par WhatsApp** quand une caisse doit remettre de l'argent à un technicien ou un commercial. Deux avis, du numéro BMI, sans question : **« à valider et à payer »** quand une prime d'installation est demandée (le gérant la valide et la paie dans l'application, puis remet l'argent) ; **« sortie validée, à remettre »** quand l'administrateur a déjà tout fait dans l'application (commission, commission d'équipe, apporteur externe, prime) — il ne reste qu'à remettre l'argent à la personne. Chaque avis dit la caisse, le montant, le bénéficiaire et **le motif**. Seuls les gérants actifs de la boutique le reçoivent (jamais les vendeurs), ou le comptable pour « Chez le comptable » ; jamais celui qui fait le geste ni en formation.",
        "**Chaque paiement** crée une dépense (« Commissions », « Prime d'installation »), prévient le bénéficiaire et le vendeur ou le comptable de la caisse qui paie. Le bénéficiaire reçoit aussi **un WhatsApp du numéro BMI** (commission payée, ou part d'installation payée) — en réel seulement.",
        "**Un paiement relit la base** juste avant d'écrire : si quelqu'un a payé la même chose sur un autre appareil, rien n'est enregistré.",
        "**Le montant versé est inscrit sur la vente** : changer un taux plus tard ne change pas ce qui a déjà été payé.",
      ]],
    ]},

    // ── 7
    { titre: "Interdépendances avec les autres modules", blocs: [
      ["table", { entetes: ["Module", "Le lien"], largeurs: [3100, 6200], lignes: [
        ["💰 Ventes (ch. 5)", "La vente porte le commercial, le rabais (pris sur sa commission, plafonné à elle) et l'apporteur externe."],
        ["📋 Dettes (ch. 7)", "Une commission attend le solde de la dette de sa vente."],
        ["Devis (ch. 13)", "L'apporteur externe nommé dans le devis suit jusqu'à la vente ou à la pose seule."],
        ["🏠 Chantiers (ch. 15)", "La réception débloque ; les frais d'installation deviennent des primes."],
        ["📤 Dépenses (ch. 17)", "Chaque paiement est une dépense de la caisse choisie."],
        ["💵 Salaires (ch. 18)", "Le technicien BMI est salarié : sa commission sur une vente s'ajoute à part."],
        ["🧰 Outillage (ch. 19)", "Une retenue d'outil perdu se prend sur la part d'un technicien à commission."],
      ]}],
    ]},

    // ── 8
    { titre: "Contrôles à effectuer", blocs: [
      ["cases", [
        "La vente porte le bon **Commercial** (ou l'apporteur) avant l'encaissement.",
        "Le **taux** de chaque commercial est à jour dans 👥 Utilisateurs.",
        "Avant de payer, lire les lignes ⏳ et 💰 : elles ne sont pas payées aujourd'hui.",
        "La **caisse débitée** est la bonne, et elle contient l'argent.",
        "Le moyen de l'apporteur externe convient (sinon ✏️ Moyen).",
        "Après le paiement, la confirmation dit « 📲 Avis de paiement envoyé » ; sinon, elle dit pourquoi (souvent : pas de numéro).",
        "Une prime d'installation est demandée à la bonne boutique.",
        "Avant de remettre un relevé, la **période** est la bonne (« Depuis le début » pour tout ce qu'une personne a reçu).",
      ]],
    ]},

    // ── 9
    { titre: "Erreurs fréquentes", blocs: [
      ["table", { entetes: ["L'erreur", "La bonne façon"], largeurs: [4300, 5000], lignes: [
        ["Promettre sa commission à un commercial dès la signature du devis.", "Elle attend la réception **et** le solde du client."],
        ["Chercher à changer le taux dans 🎯 Commerciaux.", "Il ne s'y change plus : 👥 Utilisateurs → ⋯ Gérer → 💰 Commission. 🎯 Commerciaux suit tout seul."],
        ["Accorder un gros rabais « au nom de BMI ».", "Le rabais est pris sur **la commission du commercial**, plafonné à elle : ce n'est pas une remise."],
        ["Annuler un paiement depuis « Ce mois » alors qu'il couvrait plusieurs mois.", "Refusé : se mettre sur « Depuis le début », puis annuler."],
        ["Payer deux fois une prime (administrateur et vendeur).", "L'application refuse la seconde : la part est déjà payée."],
        ["Chercher un apporteur externe dans 👥 Utilisateurs.", "Il n'a pas de compte : il est dans 👑 Équipe → 🤝 Apporteurs externes."],
      ]}],
    ]},

    // ── 10
    { titre: "Cas pratiques de formation", blocs: [
      ["cas", [
        { situation: "KOFFI (taux 5 %) vend 1 000 000 F d'articles au comptoir, comptant, et offre 10 000 F de rabais au client.", reponse: "Le client paie 990 000 F. Commission : 1 000 000 × 5 % = 50 000 F, moins les 10 000 F de rabais = **40 000 F**, due tout de suite." },
        { situation: "La même vente est née d'un devis d'installation, et le client a payé 300 000 F.", reponse: "Gelée : « ⏳ à la réception ». Après le PV, toujours gelée : « 💰 — client doit 690 000 F ». Due le jour où la dette est soldée." },
        { situation: "KOFFI a été recruté par AMA, chef d'équipe à 10 %.", reponse: "AMA touche 10 % des 40 000 F = **4 000 F**, dans le cadre ⭐ Chefs d'équipe, aux mêmes conditions de gel." },
        { situation: "Un apporteur externe amène une vente comptant de 600 000 F payée par Flooz.", reponse: "3 % = **18 000 F**, payés par Flooz sans question (✏️ Moyen pour changer). Il reçoit tout seul le WhatsApp : « Votre commission de 18 000 F pour la vente de … vous a été payée le … (par Mobile Money (Flooz)). Merci de nous avoir recommandé ce client. »" },
        { situation: "Le technicien KOSSI a une part de 26 532 F et doit 10 000 F pour un outil perdu.", reponse: "Au paiement dans 💰 Primes remises, la retenue est annoncée : il reçoit **16 532 F**, la caisse sort 16 532 F." },
        { situation: "Un commercial dit : « ma commission est en attente de réception, mais le client a signé le PV hier ».", reponse: "Regarder 💵 Ma commission : si le cadre dit « 💰 en attente du paiement du client », c'est la dette qui n'est pas soldée." },
        { situation: "Une vente du 30 octobre, avec un apporteur externe, est réceptionnée le 12 novembre ; l'apporteur reçoit « votre commission est due ».", reponse: "👑 Équipe, sur **« Ce mois »** : il a sa ligne avec sa commission à payer, même si sa vente est d'octobre (0 vente et 0 F de CA apporté ce mois-ci). La commission due ne dépend jamais de la période." },
        { situation: "Un apporteur externe passe à la boutique : « combien m'avez-vous payé cette année ? »", reponse: "👑 Mon équipe → **« Cette année »** → le bouton rond **📄** sur sa ligne dans 🤝 Apporteurs externes (ou le choisir dans la liste de l'historique, en bas). Son relevé PDF donne chaque paiement — la date, la vente, le montant, le moyen — et le total. On le lui remet." },
      ]],
    ]},

    // ── 11
    { titre: "Exercice à faire par l'employé", blocs: [
      ["p", "En **espace formation**, avec le formateur :"],
      ["ol", [
        "(Administrateur) Fixer à 5 % le taux d'un commercial d'entraînement dans 👥 Utilisateurs.",
        "Encaisser une vente comptant à son nom avec un rabais ; calculer la commission à la main, puis la lire dans 👑 Équipe.",
        "Encaisser une vente à crédit à son nom ; constater « 💰 client doit … » ; solder la dette ; constater que la commission est due.",
        "Payer la commission (✓ Marquer payé) ; retrouver le paiement dans l'historique en bas de 👑 Mon équipe, puis dans « 🧾 Historique de mes paiements » de 💵 Ma commission du commercial ; télécharger son relevé (PDF).",
        "Encaisser une vente avec un apporteur externe par Mobile Money ; le payer ; lire le moyen repris.",
        "(Administrateur) Demander le paiement d'une prime d'installation à une boutique ; (vendeur ou gérant) la valider dans 💰 Primes remises.",
      ]],
    ]},

    // ── 12
    { titre: "Critères de validation de la formation", blocs: [
      ["p", "La formation est validée quand l'employé, sans aide :"],
      ["cases", [
        "nomme les six façons de toucher de l'argent ;",
        "calcule une commission avec rabais ;",
        "explique les deux conditions (réception, solde) et lit ⏳ et 💰 ;",
        "paie une commission, une commission d'équipe, un apporteur, en choisissant la bonne caisse ;",
        "sait où se change le taux qui paie ;",
        "fait payer et suit une prime d'installation ;",
        "télécharge l'historique des paiements et le relevé d'une personne.",
      ]],
      ["h3", "Questions de contrôle"],
      ["questions", [
        "Sur quelle base se calcule une commission, et que retire-t-on ?",
        "Quelles sont les deux conditions pour qu'une commission de devis soit due ?",
        "À combien de recrues devient-on chef d'équipe automatiquement ?",
        "Par quel moyen un apporteur externe est-il payé, sans question ?",
        "Où change-t-on le taux qui sert au paiement ?",
        "Qui paie une prime d'installation demandée à une boutique ?",
        "Que fait ↩ Annuler paiement, et pourquoi faut-il la même période ?",
        "Que voit un client parrain dans son espace ?",
        "Qui reçoit un WhatsApp quand une commission est payée, et quand rien ne part ?",
        "Où télécharge-t-on le relevé de ce qu'un apporteur externe a reçu, et qu'y lit-on ?",
      ]],
    ]},
  ],

  fiche: {
    criteres: [
      "Nomme qui peut toucher de l'argent sur une vente",
      "Calcule une commission avec rabais",
      "Explique réception ET solde, lit ⏳ et 💰",
      "Paie commission, commission d'équipe, apporteur",
      "Choisit la bonne caisse et le bon moyen",
      "Sait où se règle le taux qui paie",
      "Fait payer et suit une prime d'installation",
      "Télécharge l'historique et le relevé d'une personne",
      "Répond juste aux dix questions de la rubrique 12",
    ],
  },
};
