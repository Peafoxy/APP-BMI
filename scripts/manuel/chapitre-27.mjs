// ============================================================
// MANUEL DE FORMATION — CHAPITRE 27 : Appels d'offres (📑 AO)
//
// Des MOTS, rien d'autre. Chaque bouton vient du code :
// screens/AppelsOffres.jsx (« ➕ Nouvel appel d'offres », « Partir d'un devis
// solaire déjà fait », Référence, Intitulé, Maître d'ouvrage, Lieu du projet,
// 🔎 Visite du site, ❓ Questions au maître d'ouvrage, 📤 Dépôt de l'offre,
// « ✔ Fiche de contrôle » Rédigé / Vérifié / Validé, « 📎 Pièces
// administratives », « ➕ Ajouter une pièce », Statut, Notes internes,
// « ▸ Ouvrir le dossier », « 💾 Enregistrer », « 🗑 Supprimer le dossier »),
// lib/appelsOffres.js (statuts, dates clés, pièces de départ, compte à
// rebours, devis solaires proposés), supabase/appels-offres-1-table.sql (qui
// voit quoi), App.jsx (l'onglet « 📑 AO »).
// ============================================================
export const CHAPITRE = {
  numero: 27,
  titre: "Appels d'offres",
  sousTitre: "Ouvrir un dossier d'appel d'offres, suivre ses dates clés, sa fiche de contrôle et ses pièces administratives",
  public: "Les administrateurs",
  duree: "20 min, puis l'exercice en espace formation",
  prerequis: "Le chapitre 11 (Dimensionnement solaire) : un dossier peut partir d'un devis solaire déjà fait.",

  sections: [
    { titre: "Objectif du module", blocs: [
      ["p", "À la fin de ce chapitre, l'administrateur sait :"],
      ["ul", [
        "ouvrir un **dossier d'appel d'offres** (référence, maître d'ouvrage, lieu) ;",
        "le créer **à partir d'un devis solaire** déjà fait ;",
        "suivre les **trois dates clés** — visite du site, questions, dépôt — avec leur compte à rebours ;",
        "tenir la **fiche de contrôle** (rédigé, vérifié, validé) et cocher les **pièces administratives** obtenues ;",
        "changer le **statut** (en préparation, déposé, gagné, perdu).",
      ]],
      ["regle", "**Les dossiers ne se lisent que chez les administrateurs.** Ce n'est pas l'écran qui les cache : la base ne les envoie pas aux autres appareils."],
      ["note", "Le dossier tient la **fiche**, les **dates**, le **contrôle**, les **pièces**, l'**offre technique**, l'**offre financière** et le **PDF à déposer** (en un seul fichier, ou en trois)."],
      ["p", "L'**offre financière** : une ou plusieurs **propositions** (par exemple « Ultra-prioritaires » et « Prioritaires »), chacune avec ses lignes, son transport, son installation, sa remise, et son total **HT, TVA, TTC écrit aussi en lettres**."],
    ]},

    { titre: "Qui peut l'utiliser", blocs: [
      ["table", { entetes: ["Le geste", "Qui"], largeurs: [4300, 5000], lignes: [
        ["Voir l'onglet 📑 AO, créer, modifier, supprimer un dossier", "**Les administrateurs**, et eux seuls."],
        ["Voir les dossiers des deux espaces", "L'**administrateur principal**, comme partout (il choisit l'espace regardé avec « 👁 Je regarde »)."],
      ]}],
      ["note", "Donner l'onglet à une autre personne n'est pas encore possible : il n'existe pas encore de droit « onglet accordé »."],
    ]},

    { titre: "Accès dans APP-BMI", blocs: [
      ["table", { entetes: ["Où", "Ce qu'on y trouve"], largeurs: [3100, 6200], lignes: [
        ["📑 AO", "La liste des dossiers du plus récent au plus ancien : référence, intitulé, statut, prochaine date clé avec son compte à rebours, nombre de pièces obtenues."],
        ["▸ Ouvrir le dossier", "La fiche complète, modifiable."],
      ]}],
    ]},

    { titre: "Procédure pas à pas", blocs: [
      ["etapes", [
        { titre: "➕ Nouvel appel d'offres", texte: "Ouvre le formulaire. Indiquez au moins la **référence** ou l'**intitulé**." },
        { titre: "Partir d'un devis solaire (si besoin)", texte: "La liste « Partir d'un devis solaire déjà fait » propose les devis solaires de l'espace. Choisir l'un d'eux remplit l'intitulé et le maître d'ouvrage et garde le lien avec le devis (client, date, total). Rien du devis n'est recopié : l'offre technique le relira à l'étape suivante." },
        { titre: "Les dates clés", texte: "Visite du site, dernière date pour les questions, dépôt de l'offre. Une date vide n'est pas comptée." },
        { titre: "Créer le dossier", texte: "Les **pièces administratives** de départ sont proposées (RCCM, NIF, attestations…) : on les corrige à l'ouverture." },
        { titre: "▸ Ouvrir le dossier, puis 💾 Enregistrer", texte: "Changer le statut, les dates, la fiche de contrôle, cocher les pièces obtenues, ajouter ou retirer une pièce, écrire des notes internes." },
        { titre: "💰 Offre financière", texte: "Dans le dossier ouvert : **➕ Ajouter une proposition**, puis ses lignes. Un article se **cherche dans le stock** d'une boutique (son prix de vente est repris, **modifiable**) ou se tape en **ligne libre**. Si le dossier vient d'un devis solaire, **↧ Reprendre le matériel du devis** remplit les lignes (les articles seulement, au prix du devis, jamais ses frais). Le **transport**, l'**installation** (10 % d'office) et la **remise** se donnent en % ou en montant libre. Les totaux se mettent à jour tout seuls. Une proposition se **duplique** ou se **retire**." },
        { titre: "🏗 Offre technique", texte: "Deux cases à taper : la **présentation du site** et le **descriptif de la solution proposée**. Si le dossier vient d'un devis solaire, le PDF y ajoute tout seul les **appareils**, le **dimensionnement**, le **matériel retenu** et le **plan d'entretien** de ce devis. À la fin, la **présentation de BMI** et les **références** (tapées une fois dans ⚙ Paramètres)." },
        { titre: "📄 Le PDF à déposer", texte: "**Enregistrez d'abord** (💾), puis choisissez : **📄 Dossier complet (un seul PDF)** — page de garde, fiche de contrôle, sommaire avec les pages, puis toutes les parties, « Page X / N » en bas de chaque page — ou **📄 Trois fichiers** : offre technique, offre financière, pièces administratives, chacun dans son propre PDF. Le PDF est fait d'après le dossier **enregistré**, jamais d'un dossier à moitié tapé." },
        { titre: "🗑 Supprimer le dossier", texte: "**Motif obligatoire**, puis une confirmation. La suppression est définitive ; le motif reste dans le journal." },
      ]],
    ]},

    { titre: "Boutons et fonctions", blocs: [
      ["table", { entetes: ["Bouton", "Quand il apparaît", "Ce qu'il fait"], largeurs: [2600, 2400, 4300], lignes: [
        ["➕ Nouvel appel d'offres", "En haut de l'onglet", "Ouvre le formulaire de création."],
        ["Créer le dossier", "Dans le formulaire", "Vérifie (référence ou intitulé, dates valides) et enregistre."],
        ["▸ Ouvrir le dossier", "Sur chaque dossier", "Déplie la fiche modifiable."],
        ["💾 Enregistrer", "Dans la fiche ouverte", "Enregistre les changements."],
        ["➕ Ajouter une pièce / Retirer", "Dans les pièces", "Allonge ou raccourcit la liste de ce dossier seulement."],
        ["🗑 Supprimer le dossier", "Dans la fiche ouverte", "Retire le dossier, avec son motif."],
      ]}],
    ]},

    { titre: "Ce qui se passe automatiquement derrière", blocs: [
      ["ul", [
        "**Le compte à rebours** (« demain », « dans 5 j », « passée depuis 2 j ») se calcule sur l'**heure du serveur**, jamais celle de l'appareil ; il passe au rouge à 3 jours ou moins.",
        "**Seule la prochaine date à venir** s'affiche sur la liste, et seulement tant que le dossier est « en préparation ».",
        "**Le total** : articles + transport + installation − remise = **HT** ; la **TVA** se calcule sur le HT ; le **TTC** s'écrit aussi en lettres. La remise ne dépasse jamais les articles.",
        "**Rien n'est envoyé** à personne : ni message, ni notification (un rappel la veille de la date de dépôt pourra venir plus tard).",
        "Les dossiers ont **leur propre table** : si elle n'existe pas encore sur le serveur, l'écran le dit en haut et rien ne s'enregistre.",
      ]],
    ]},

    { titre: "Interdépendances avec les autres modules", blocs: [
      ["table", { entetes: ["Module", "Le lien"], largeurs: [3100, 6200], lignes: [
        ["☀️ Dimensionnement (ch. 11)", "Le devis solaire dont on part : client, date, total."],
        ["📋 Tous les devis (ch. 13)", "Le devis d'origine y reste intact."],
        ["⚙ Paramètres (ch. 23)", "Le **taux de TVA** de l'offre financière (carte « 📑 TVA des appels d'offres ») et la **présentation de BMI** avec les **références** (carte « 📑 Présentation de BMI et références »)."],
      ]}],
    ]},

    { titre: "Contrôles à effectuer", blocs: [
      ["cases", [
        "La **référence** est celle écrite sur le dossier de l'appel d'offres.",
        "Les **trois dates clés** sont saisies dès l'ouverture du dossier.",
        "Chaque pièce obtenue est **cochée** ; les pièces inutiles sont retirées.",
        "La **fiche de contrôle** est remplie avant le dépôt.",
        "Le **statut** est mis à jour au dépôt, puis au résultat.",
      ]],
    ]},

    { titre: "Erreurs fréquentes", blocs: [
      ["table", { entetes: ["L'erreur", "La bonne façon"], largeurs: [4300, 5000], lignes: [
        ["Laisser une date clé vide, puis découvrir qu'elle est passée.", "Saisir les trois dates à l'ouverture : c'est le compte à rebours qui les surveille."],
        ["Supprimer un dossier perdu.", "Le passer en « Perdu » : il reste consultable ; la suppression est définitive."],
        ["Attendre que l'écran enregistre tout seul.", "Les changements d'un dossier ouvert ne partent qu'avec « 💾 Enregistrer »."],
      ]}],
    ]},

    { titre: "Cas pratiques de formation", blocs: [
      ["cas", [
        { situation: "Un appel d'offres « DAO 002/2026 » arrive, visite le vendredi, dépôt mercredi.", reponse: "➕ Nouvel appel d'offres ; référence, intitulé, maître d'ouvrage ; les trois dates ; Créer. La liste annonce « Visite du site … (dans N j) »." },
        { situation: "Le client demande le même type d'installation que le devis solaire d'une école.", reponse: "Choisir ce devis dans « Partir d'un devis solaire » : le dossier garde le lien, le devis n'est pas touché." },
        { situation: "L'attestation de régularité fiscale est obtenue.", reponse: "▸ Ouvrir le dossier, cocher la pièce, 💾 Enregistrer : « Pièces : 4 / 7 »." },
      ]],
    ]},

    { titre: "Exercice à faire par l'employé", blocs: [
      ["p", "En **espace formation**, avec le formateur :"],
      ["ol", [
        "Ouvrir un dossier sans devis, avec les trois dates.",
        "En ouvrir un second à partir d'un devis solaire.",
        "Cocher deux pièces, remplir la fiche de contrôle, enregistrer.",
        "Créer une proposition avec deux articles du stock et une ligne libre ; lire le HT, la TVA, le TTC et le total en lettres.",
        "Écrire la présentation du site, enregistrer, puis fabriquer le dossier complet et les trois fichiers : lire le sommaire et les totaux.",
        "Passer un dossier en « Déposé », puis le supprimer avec un motif.",
      ]],
      ["h3", "Questions de contrôle"],
      ["questions", [
        "Qui voit l'onglet 📑 AO ?",
        "D'où vient la date utilisée pour le compte à rebours ?",
        "Que garde un dossier créé depuis un devis ?",
        "Que se passe-t-il si on ferme un dossier sans cliquer « 💾 Enregistrer » ?",
        "Pourquoi passer un dossier en « Perdu » plutôt que le supprimer ?",
        "Un vendeur peut-il lire un dossier ? Pourquoi ?",
      ]],
    ]},
  ],

  fiche: {
    criteres: [
      "Ouvre un dossier et saisit les trois dates clés",
      "Crée un dossier depuis un devis solaire",
      "Coche les pièces obtenues et remplit la fiche de contrôle",
      "Change le statut et enregistre",
      "Compose une proposition et lit ses totaux",
      "Fabrique le PDF complet et les trois fichiers",
      "Supprime avec un motif",
      "Répond juste aux six questions de la rubrique 11",
    ],
  },
};
