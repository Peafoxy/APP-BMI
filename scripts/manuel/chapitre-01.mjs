// ============================================================
// MANUEL DE FORMATION — CHAPITRE 1 : Connexion, sécurité et navigation
//
// Des MOTS, rien d'autre : la mise en page vit dans scripts/manuel-formation.mjs.
// Chaque bouton, chaque chiffre vient du code (Connexion.jsx, EcranVerrou.jsx,
// lib/verrou.js, api/_verrouillage.js, App.jsx, main.jsx, src/retour.js, lib/modeSombre.js) — jamais de mémoire.
// Le **gras** s'écrit entre deux étoiles.
// ============================================================
export const CHAPITRE = {
  numero: 1,
  titre: "Connexion, sécurité et navigation",
  sousTitre: "Entrer dans BMI-Gestion, protéger son compte, se repérer dans l'application",
  public: "Tout le monde : employés de BMI et clients",
  duree: "45 minutes, puis l'exercice",
  prerequis: "Un compte créé par l'administrateur (nom et mot de passe reçus par WhatsApp), et un téléphone ou un ordinateur avec Chrome.",

  sections: [
    // ── 1
    { titre: "Objectif du module", blocs: [
      ["p", "À la fin de ce chapitre, la personne sait :"],
      ["ul", [
        "se connecter avec **son** compte, sur un téléphone comme sur un ordinateur, la première fois et les suivantes ;",
        "reconnaître d'un coup d'œil **l'espace** dans lequel elle travaille (réel ou formation) et **la boutique** affichée ;",
        "verrouiller l'application quand elle s'éloigne, la déverrouiller au mot de passe ou à l'empreinte ;",
        "choisir son affichage (barre d'onglets, page d'icônes ou colonne d'icônes), ranger ses onglets dans son ordre, chercher un client ou un article ;",
        "se déconnecter proprement, et savoir ce qui se passe quand le réseau manque.",
      ]],
      ["note", "Ce chapitre ne parle d'aucun métier en particulier. Ce qu'on apprend ici sert à tout le monde, tous les jours."],
    ]},

    // ── 2
    { titre: "Qui peut l'utiliser", blocs: [
      ["p", "**Tout le monde.** Chaque personne a un compte à son nom, créé par l'administrateur dans 👥 Utilisateurs : vendeur, gérant, magasinier, commercial, technicien, comptable, administrateur… et chaque client qui a acheté chez BMI."],
      ["table", { entetes: ["Qui", "Ce qu'il voit après la connexion"], lignes: [
        ["Un employé", "Les onglets de son métier (le rôle décide lesquels ; l'administrateur peut en retirer dans 🔐 Pouvoirs)."],
        ["Un client", "Son espace : ses achats, ses dettes, ses devis, ses messages, ses données personnelles."],
        ["L'administrateur principal", "Tout, et en plus le choix de l'espace regardé (réel ou formation) dans ⚙ Paramètres → 👁 Je regarde."],
      ]}],
      ["regle", "Un compte, une personne. On ne se connecte jamais avec le compte d'un collègue : tout ce qui est fait dans l'application est enregistré au nom du compte connecté (ventes, dépenses, sorties de stock, messages)."],
    ]},

    // ── 3
    { titre: "Accès dans BMI-Gestion", blocs: [
      ["ul", [
        "**Adresse** : gestion.bmitogo.com, dans Chrome (téléphone ou ordinateur).",
        "**Sur le téléphone**, on l'ajoute à l'écran d'accueil comme une application : elle s'ouvre alors plein écran, avec le logo BMI.",
        "**Pas de compte de départ** dans l'application : c'est l'administrateur qui crée chaque compte et envoie l'identifiant et le mot de passe par WhatsApp.",
        "**Première fois sur un appareil** : il faut le réseau une fois, pour que l'appareil télécharge le compte. Ensuite l'application fonctionne aussi hors ligne.",
      ]],
      ["attention", "L'identifiant d'un employé, c'est son **nom** tel qu'il a été créé (par exemple « ESSO »). Celui d'un client est fabriqué à partir de son nom et, s'il le faut, des chiffres de son numéro. Les majuscules ne comptent pas."],
    ]},

    // ── 4
    { titre: "Procédure pas à pas", blocs: [
      ["h3", "A. Se connecter"],
      ["etapes", [
        { titre: "Ouvrir l'application", texte: "L'écran de connexion s'affiche, avec le logo de BMI. **Du 20 décembre au 2 janvier**, un décor de Noël l'accompagne pour tout le monde (employés et clients) : des boules suspendues, des flocons, des cadeaux, et le message au-dessus de la carte : « BMI TOGO vous souhaite **Joyeux Noël** » du 20 au 26 décembre, puis « **Bonne année 2027** » (l'année qui commence) du 27 décembre au 2 janvier. Il disparaît tout seul le 3 janvier et ne gêne jamais la saisie." },
        { titre: "Champ « Utilisateur »", texte: "Taper son nom (« Votre nom »)." },
        { titre: "Champ « Mot de passe »", texte: "Taper son mot de passe. L'œil à droite du champ l'affiche ou le masque : utile sur un téléphone, pour vérifier une faute de frappe." },
        { titre: "« Se connecter »", texte: "Le bouton affiche « Connexion… » le temps de vérifier. Sur un téléphone, à ce moment, le téléphone peut demander l'autorisation d'afficher les notifications : répondre **Autoriser** pour recevoir les messages et les rappels de BMI." },
        { titre: "L'application s'ouvre", texte: "Sur l'écran habituel de votre poste, avec la **barre d'onglets** — ou sur la **page d'icônes** si c'est l'affichage que vous avez choisi (après un simple rechargement, F5, on retrouve l'écran où l'on était). Elle s'ouvre **dès que le mot de passe est reconnu** ; la session sécurisée finit de s'ouvrir derrière, sous le bandeau « ⏳ Synchronisation avec le serveur », qui peut passer quelques secondes : les données arrivent. On peut déjà travailler : ce qu'on enregistre pendant ce temps part dès que la session est prête." },
      ]],
      ["h3", "B. La toute première ouverture"],
      ["p", "Une seule fois, un mot de bienvenue explique en quelques lignes ce que BMI garde comme informations sur la personne, et qui peut les voir. Il se ferme avec **« J'ai compris »**. Il ne revient pas."],
      ["h3", "C. Se repérer"],
      ["p", "**Trois affichages, au choix de chacun** (depuis le 06/11/2026, le troisième depuis le 08/11/2026). Le bouton **« 🧭 Affichage »**, en haut, propose : **📋 Barre d'onglets** (d'office) — sur ordinateur, la colonne sombre à gauche avec un onglet par écran ; sur téléphone, la bande d'onglets qui défile sous l'en-tête —, **🔲 Page d'icônes** ou **📌 Colonne d'icônes**. Le choix est rangé sur votre fiche : il vous suit sur tous vos appareils, sans rien changer pour les autres. Si l'administrateur a **fixé** votre affichage, le bouton 🧭 vous le dit et vous ne pouvez pas en changer."],
      ["p", "**Le mode clair ou sombre** (depuis le 12/11/2026). « 🧭 Affichage » demande d'abord ce que vous voulez régler : **« 🧭 Disposition »** (les trois affichages ci-dessus), **« 🌗 Couleurs »** ou **« ✨ Animation des écrans »** : **☀️ Mode clair** (d'office — l'application habituelle, avec les couleurs réglées dans ⚙ Paramètres), **🌙 Mode sombre** (fonds foncés, textes clairs, plus doux le soir) ou **📱 Automatique** (il suit le réglage du téléphone ou du PC). Ce choix est le vôtre : il vous suit sur vos appareils, l'administrateur ne le fixe pas. Le bleu (réel) et le violet (formation) gardent leur sens, comme le vert, le rouge et l'ambre."],
      ["p", "**L'animation des écrans** (depuis le 18/11/2026). « 🧭 Affichage » propose aussi **« ✨ Animation des écrans »** : **✨ Écrans animés** (d'office — le nouvel écran apparaît en fondu, en un dixième de seconde environ) ou **⏹ Sans animation**. Le choix est personnel et vous suit sur vos appareils. Si votre téléphone ou Windows a coupé les animations, rien ne bouge de toute façon."],
      ["note", "En mode sombre, **le bandeau du haut (logo, boutons), la barre bleue de côté, la page d'icônes, la colonne d'icônes et la fenêtre de verrou gardent leurs couleurs**, et **les reçus, devis, proformas, contrats et autres documents restent toujours clairs** (à l'écran d'aperçu, à l'impression et en PDF). Les photos ne changent pas de couleur. **Depuis le 14/11/2026, tous les écrans ont un vrai mode sombre** : fond bleu nuit, cadres un peu plus clairs, textes clairs ; les boutons pleins (bleu, vert, rouge) gardent leur couleur, et les pastilles pâles (Espèces, Crédit, En attente…) deviennent des teintes sombres à texte clair."],
      ["p", "**La barre d'onglets** : on **touche un onglet**, l'écran s'ouvre ; l'onglet ouvert est marqué, et la barre se place d'elle-même sur lui."],
      ["p", "**La page d'icônes** : chaque écran est une **icône**, avec son nom dessous et, s'il y a quelque chose à voir, un **chiffre rouge** (messages non lus, devis nouveaux, dépenses à valider…). On **touche une icône** : l'écran s'ouvre, avec son nom en haut. Sur ordinateur, les icônes sont regroupées au centre de l'écran ; sur téléphone, 5 par ligne, serrées pour que toutes tiennent sur un écran sans défiler. Elles sont posées sur un fond bleu nuit aux vagues claires (depuis le 08/11/2026, celui de l'image choisie par la direction), sauf si l'administrateur principal a choisi une **couleur de fond** (⚙ Paramètres → 🎨 Apparence, depuis le 08/11/2026) : la page d'icônes et la colonne d'icônes prennent alors cette couleur, pour tout le monde, et les noms s'écrivent en blanc sur une couleur sombre, en foncé sur une couleur claire."],
      ["p", "**Les dessins** (depuis le 08/11/2026) : chaque écran a **son dessin en couleur** (un chariot pour Ventes, une caisse enregistreuse pour Caisse, un camion pour Fournisseurs…), sans carré derrière, le même dans les trois affichages ; dans la barre d'onglets, il prend la place de l'emoji, à sa taille. Quelques écrans gardent leur emoji (✅ Tâches, 🚚 Ravitaillement, 🔁 Transfert, les primes…)."],
      ["p", "**La colonne d'icônes** : les mêmes icônes, les unes sous les autres, dans une colonne à gauche ; l'écran ouvert y est encadré. **Sur ordinateur**, la colonne reste toujours ouverte : elle commence juste sous l'en-tête et longe le nom de l'écran ouvert, posé à sa droite. **Sur téléphone**, elle est repliée pour laisser tout l'écran libre : un bouton bleu **☰** (trois tirets), en haut à gauche sous l'en-tête, l'ouvre : la colonne, étroite, sort juste sous le bandeau d'en-tête (le logo et la loupe restent visibles). Il porte un **point rouge** dès qu'un écran a quelque chose en attente (un chiffre rouge). On touche une icône : l'écran s'ouvre et la colonne se replie toute seule. Toucher à côté, la croix **✕** ou la touche retour d'Android la replient sans rien changer."],
      ["p", "**Revenir aux icônes** (affichage « page d'icônes ») : le **logo BMI en haut à gauche** (ou « ← Accueil » à côté du nom de l'écran), depuis n'importe quel écran. Sur téléphone, la touche retour d'Android ramène aussi à l'écran d'avant."],
      ["table", { entetes: ["En haut de chaque écran", "Ce qu'on y trouve"], lignes: [
        ["Première ligne", "Le **logo BMI** (retour aux icônes, dans l'affichage « page d'icônes »), « BMI-GESTION SYSTÈME », votre nom et la version ; à droite, sur ordinateur, l'**heure du serveur**, le bouton **« Verrouiller »** et la date ; sur téléphone, le cadenas **🔐**. La pastille violette **« 🎓 Formation »** apparaît quand on regarde l'espace formation. **Une seule pastille orange « 🔔 +N »** (24/12/2026) additionne les chiffres en attente de **tous vos écrans, messages non lus compris** (il n'y a plus de pastille « 💬 » à part) ; un clic ouvre la liste (« 💬 Messages 12 · 📲 WhatsApp 3 · 🧾 Commandes 2 … ») et un clic sur une ligne ouvre l'écran. **Ce qui attend une décision y figure aussi** (24/12/2026) : pour l'administrateur principal (le DG), les **dépenses à valider** (📤 Dépenses) et les **versements à valider** (🔒 Caisse) ; pour tout administrateur, les **remises à autoriser** (💰 Ventes). Le chiffre apparaît aussi sur l'icône de l'écran concerné. Elle n'apparaît que s'il y a quelque chose, et seulement pour les écrans que votre poste a le droit d'ouvrir."],
        ["Deuxième ligne", "À gauche : **« 🧭 Affichage »**, **« ⟳ Synchroniser »**, **« Se déconnecter »**, puis l'état du réseau. Sur ordinateur, **votre nom et votre boutique** sont à **droite** de cette ligne, juste sous « Verrouiller » et la date (sur téléphone, le nom reste sous le titre)."],
      ]}],
      ["ul", [
        "**« 🟢 En ligne »** ou **« 🔌 Hors ligne »** : l'état du réseau, avec le nombre d'opérations qui attendent d'être envoyées (« 3 à envoyer »).",
        "**La boutique** affichée en haut de chaque écran : l'application se souvient de la boutique choisie **écran par écran**. Vérifiez-la avant d'agir.",
        "**Un clic sur un résultat ouvre SA fiche** : la recherche cherche dans les clients, les ventes, les proformas, les **dettes**, les articles, les devis et les prospects. Un clic sur un résultat ouvre l'écran correspondant, **dans la bonne boutique**, avec la ligne trouvée **dépliée** et encadrée un instant ; la liste est réduite à ce que vous avez cherché (retirez le mot dans la case de recherche de l'écran pour tout revoir).",
        "**La barre de recherche** (sur ordinateur : une vraie case de saisie arrondie **« 🔍 Rechercher un client, un article, un devis… »**, au milieu de la deuxième ligne de l'en-tête, entre « En ligne » et votre nom : on tape directement dedans et les résultats tombent juste dessous, sur un fond flou qui suit le mode clair ou sombre ; un clic ailleurs ou la touche Échap les referme ; sur téléphone : la petite loupe **🔍** de la même ligne, qui ouvre une fenêtre) cherche un client, une vente, un article (avec son prix et son stock, rangés par boutique : la vôtre d'abord, puis les autres par ordre alphabétique, 6 au plus par boutique ; si vous avez une boutique, vos articles viennent d'abord, puis un bloc à part « 📍 Stock des autres boutiques » donne, boutique par boutique, la quantité de chaque article dans les autres boutiques de votre espace (« pas chez vous » marque ce que vous n'avez pas du tout) — des quantités, jamais un prix), un devis (par le nom du client ou par son numéro, celui du nom du PDF), un prospect, en tapant quelques lettres dans n'importe quel ordre.",
      ]],
      ["note", "En **barre d'onglets sur ordinateur**, l'état du réseau, la version, votre boutique, « ⟳ Synchroniser » et « Se déconnecter » sont en bas de la colonne de gauche ; « 🧭 Affichage », l'heure du serveur et « Verrouiller » dans la barre blanche en haut, à côté du nom de l'écran."],
      ["h3", "D. Ranger ses onglets dans son ordre"],
      ["p", "Dans la barre d'onglets comme sur la page d'icônes, on **tient** un onglet (ou une icône) une demi-seconde sans bouger : il vibre et se soulève. C'est le même ordre dans les deux affichages. On le glisse à la place voulue (les autres se poussent), on relâche. L'ordre est le vôtre seul, il vous suit sur tous vos appareils. Un doigt qui part tout de suite fait défiler la page comme d'habitude ; un toucher reste un toucher."],
      ["h3", "D bis. La touche retour du téléphone (Android)"],
      ["p", "La touche **retour** du téléphone revient en arrière **dans l'application**, comme dans WhatsApp :"],
      ["ul", [
        "d'abord elle **ferme ce qui est ouvert** par-dessus l'écran : une conversation, le profil d'un contact, « ⋯ Gérer », une fiche, un dossier, l'aperçu avant impression ;",
        "ensuite elle ramène à **l'écran d'avant**, un par un — depuis un écran ouvert depuis les icônes, elle ramène aux icônes ;",
        "une **fenêtre de question** ouverte (« Confirmer ? », « Moyen de paiement ») : retour fait comme **« Annuler »**. Rien n'est enregistré, et un geste à plusieurs questions s'arrête entièrement ;",
        "au **premier écran**, quand il n'y a plus rien derrière, retour **ferme l'application**, comme avant.",
      ]],
      ["note", "Retour ne défait jamais un geste déjà enregistré : une vente encaissée reste encaissée. Il ne choisit jamais « OK » à votre place. Verrouillée, l'application ne bouge pas : il faut le mot de passe ou l'empreinte."],
      ["h3", "E. Verrouiller"],
      ["p", "Dès qu'on s'éloigne de l'appareil : **« Verrouiller »** en haut à droite sur ordinateur, le cadenas **🔐** sur la ligne du titre sur téléphone. Une petite carte couvre l'écran ; personne ne peut lire ce qui est derrière."],
      ["h3", "F. Déverrouiller"],
      ["etapes", [
        { titre: "Au mot de passe", texte: "Taper son mot de passe dans la carte, puis **« 🔓 Déverrouiller »**. C'est le mot de passe de **votre** compte, celui qui est connecté." },
        { titre: "À l'empreinte", texte: "Si l'empreinte a été activée sur cet appareil, le téléphone la demande **tout seul** à l'ouverture de la carte. Sinon, on pose le doigt en appuyant sur le rond bleu sous le champ. Le champ du mot de passe reste toujours là : les deux portes se voient ensemble." },
        { titre: "Doigt non reconnu", texte: "Ce n'est pas une faute de mot de passe : rien n'est compté. On réessaie, ou on tape le mot de passe." },
      ]],
      ["h3", "G. Activer l'empreinte sur un téléphone"],
      ["p", "La proposition apparaît **dans la carte de verrouillage**, sous le champ, sur un appareil qui a un capteur : on tape son mot de passe, puis **« 👆 Activer l'empreinte »** ; le téléphone demande le doigt. **« Non merci »** retire la proposition pour de bon sur cet appareil. Pour l'enlever plus tard : **« Retirer l'empreinte de cet appareil »**, au même endroit."],
      ["note", "L'application ne lit jamais votre empreinte. C'est le téléphone qui compare et répond oui ou non ; BMI ne garde qu'une clé propre à cet appareil. Il n'y a aucune empreinte chez BMI, parce qu'il n'y en a aucune."],
      ["h3", "H. Se déconnecter"],
      ["p", "**« Se déconnecter »**, sur la deuxième ligne en haut de l'écran, et aussi dans la carte de verrouillage (bouton rouge pâle). À faire **en fin de journée** et **avant de prêter l'appareil** à quelqu'un d'autre. S'il reste des opérations à envoyer, l'application le dit et demande confirmation : elles restent sur l'appareil et partiront à la prochaine connexion."],
    ]},

    // ── 5
    { titre: "Explication de chaque bouton et champ", blocs: [
      ["table", { entetes: ["Bouton ou champ", "Où", "À quoi il sert"], largeurs: [2600, 2300, 4460], lignes: [
        ["« Utilisateur »", "Écran de connexion", "Votre nom, tel qu'il a été créé. Les majuscules ne comptent pas."],
        ["« Mot de passe » + œil", "Écran de connexion, carte de verrouillage", "Le mot de passe ; l'œil l'affiche pour vérifier ce qu'on tape."],
        ["« Se connecter »", "Écran de connexion", "Vérifie le compte et ouvre l'application. Affiche « Connexion… » pendant la vérification."],
        ["⚖️ Informations légales et confidentialité", "Écran de connexion, sous le numéro de version", "Ouvre une page lisible sans être connecté : qui est BMI TOGO, qui héberge l'application, ce qui est gardé sur un client, combien de temps, ses droits, comment ne plus recevoir de messages commerciaux. « Fermer » revient à la connexion."],
        ["« J'ai compris »", "Mot de bienvenue", "Ferme le mot d'information de la première ouverture."],
        ["« Verrouiller » / 🔐", "En haut (ordinateur / téléphone)", "Couvre l'écran tout de suite. La session reste ouverte derrière."],
        ["« 🔓 Déverrouiller »", "Carte de verrouillage", "Rouvre l'écran avec le mot de passe du compte connecté."],
        ["Rond bleu 👆", "Carte de verrouillage", "Déverrouille avec l'empreinte, si elle est activée sur cet appareil."],
        ["« 👆 Activer l'empreinte » / « Non merci »", "Carte de verrouillage", "Pose une clé d'empreinte sur cet appareil, ou refuse pour de bon."],
        ["« Retirer l'empreinte de cet appareil »", "Carte de verrouillage", "Enlève la clé ; le mot de passe seul rouvrira."],
        ["Logo BMI / « ← Accueil »", "En haut à gauche / à côté du nom de l'écran", "Affichage « page d'icônes » : ramène aux icônes, depuis n'importe quel écran."],
        ["Une icône", "Page d'icônes", "Ouvre son écran. Appui long : la déplacer."],
        ["Un onglet", "Barre d'onglets", "Ouvre son écran. Appui long : le déplacer."],
        ["« 🧭 Affichage »", "En haut", "Choisir la disposition (barre d'onglets, page d'icônes, colonne d'icônes — sauf si l'administrateur l'a fixée) ou les couleurs (mode clair, sombre ou automatique)."],
        ["☰ (trois tirets)", "Téléphone, en haut à gauche (colonne d'icônes)", "Ouvre la colonne d'icônes ; un point rouge s'il y a quelque chose en attente. ✕ la replie."],
        ["« Se déconnecter »", "En haut (deuxième ligne), carte de verrouillage", "Ferme la session. Prévient s'il reste des opérations à envoyer."],
        ["« ⟳ Synchroniser »", "En haut (deuxième ligne)", "Redemande les données au serveur tout de suite, sans attendre."],
        ["La barre « 🔍 Rechercher… »", "Deuxième ligne de l'en-tête, au milieu : on tape dedans (sur téléphone : la loupe 🔍, qui ouvre une fenêtre)", "Cherche clients, ventes, proformas, dettes, articles, devis, prospects ; un clic ouvre la fiche trouvée."],
        ["« 🟢 En ligne » / « 🔌 Hors ligne »", "En haut (deuxième ligne)", "L'état du réseau et le nombre d'opérations en attente."],
        ["« 🎓 Formation »", "En-tête", "Rappelle qu'on regarde l'espace formation (l'écran est violet)."],
        ["« Rétablir »", "Bande orange en haut", "Rouvre la session sécurisée avec le mot de passe, sans rien perdre."],
        ["« Mettre à jour »", "Bande « Nouvelle version prête » (en bas)", "Installe la mise à jour et recharge l'application, quand vous appuyez."],
      ]}],
    ]},

    // ── 6
    { titre: "Ce qui se passe automatiquement derrière", blocs: [
      ["table", { entetes: ["Quand", "Ce que l'application fait toute seule"], largeurs: [2900, 6460], lignes: [
        ["**20 minutes** sans aucun geste", "La carte de verrouillage couvre l'écran (téléphone et ordinateur). Elle survit à un rechargement de la page : on rouvre verrouillé."],
        ["**L'appareil redémarre** ou le navigateur / l'application est fermé complètement", "La session se ferme : au retour, on retape son identifiant et son mot de passe. Un simple F5 ou une mise à jour ne déconnecte pas. Ce qui était en attente d'envoi reste sur l'appareil et repart à la reconnexion."],
        ["**30 minutes** sans aucun geste", "La session se ferme, verrouillée ou non. Message : « Session expirée : 30 minutes sans activité. Reconnectez-vous. » Le mot de passe ne la rouvre pas : on se reconnecte."],
        ["**5 mots de passe faux** dans la carte", "La session se ferme. Chaque erreur dit combien d'essais restent."],
        ["Trop d'essais à la **connexion**", "Le serveur bloque l'appareil quelques minutes : 5 échecs → 1 minute, 10 → 15 minutes, 20 → 1 heure. Message : « Trop d'essais. Réessayez dans N minute(s). » Une heure sans échec remet le compteur à zéro."],
        ["Deux comptes portent le **même nom**", "C'est le mot de passe qui départage : chacun entre avec le sien. L'application propose un autre nom à la création d'un employé si le nom est déjà pris."],
        ["La **session sécurisée** tombe (veille, coupure)", "Une bande orange « ⚠ Votre session sécurisée a expiré » avec « Rétablir » : le mot de passe rouvre la session. Jamais de verrou par surprise, rien n'est perdu."],
        ["Connexion sur un téléphone", "L'appareil est rattaché à la personne pour les notifications ; il est **détaché à la déconnexion**. Un téléphone partagé ne vibre jamais pour l'ancien occupant."],
        ["Un clic sur une **notification**", "Il ouvre l'écran **et la chose** dont elle parle : la bonne boutique, la ligne (marquée d'un cadre orange un instant), la conversation, les tâches du membre. Un **message automatique** (« ⏳ Dépense à valider », un devis rejeté par le client, un brouillon confié…) mène là où l'on agit, pas dans 💬 Messages. Un écran que votre poste n'a pas mène au plus proche (le vendeur : « Stock au seuil » ouvre 🚚 Ravitaillement). **Application fermée** : elle s'ouvre directement au bon endroit. **Session expirée** : on se reconnecte, puis on arrive au bon endroit. **Déconnecté** (bouton « Se déconnecter » ou 30 minutes sans geste) : l'appareil ne reçoit plus rien."],
        ["Chaque ouverture", "La connexion ouvre l'écran habituel de votre poste (ou la page d'icônes, si c'est votre affichage) ; un rechargement (F5) retrouve l'écran où l'on était ; la boutique de chaque écran est celle qu'on y avait choisie. Un onglet déplacé reste à sa place sur tous vos appareils."],
        ["Une **nouvelle version** est en ligne", "Une bande « Nouvelle version prête » apparaît en bas de l'écran, sans bloquer le travail. Quand vous êtes prêt(e), appuyez sur « Mettre à jour » : l'application est à jour. Si un panier est en cours, la bande vous prévient avant de recharger. Le numéro de version se lit en haut de l'écran."],
        ["Réseau coupé", "On continue à travailler : chaque geste est gardé sur l'appareil (« N en attente ») et part **dans l'ordre** au retour du réseau. Voir le chapitre 24."],
      ]}],
      ["attention", "L'empreinte n'ouvre **que** le verrou d'inactivité. Après 30 minutes, ou quand la session sécurisée est tombée, c'est le mot de passe qu'il faut : lui seul rouvre une session. L'empreinte est une commodité, pas une sécurité."],
    ]},

    // ── 7
    { titre: "Interdépendances avec les autres modules", blocs: [
      ["ul", [
        "**Le rôle décide des onglets** (chapitre 2). Un pouvoir retiré dans 🔐 Pouvoirs fait disparaître l'onglet ou le bouton. ⚠ Tout changement de rôle, de boutique ou de pouvoir prend effet **à la prochaine connexion** de la personne : on lui demande de se déconnecter et de se reconnecter.",
        "**L'espace** (réel ou formation) est fixé sur le compte. Ce qu'on crée naît dans l'espace où l'on est. Seul l'administrateur principal change d'espace, dans ⚙ Paramètres → 👁 Je regarde (chapitre 23).",
        "**Un mot de passe changé** par l'administrateur principal (chapitre 2) : à la connexion suivante l'appareil dit « Ce compte n'existe plus, ou le mot de passe a changé. Rapprochez-vous de l'administrateur. » Il faut le réseau pour retrouver le compte.",
        "**Un compte bloqué** dans 👥 Utilisateurs : « Ce compte a été bloqué par l'administrateur. » Rien d'autre à faire que le voir.",
        "**Un employé sorti**, 24 heures après la mise à disposition de son document de fin de contrat : « Votre accès à l'application BMI a été fermé le … : votre contrat est terminé. » Pendant ces 24 heures, il ne voyait plus que « 📄 Mon attestation » (chapitre 18).",
        "**Les notifications** (chapitre 20) ne partent que vers les appareils sur lesquels la personne est connectée.",
        "**Le travail hors ligne** (chapitre 24) : les gestes en attente partent à la reconnexion, dans l'ordre. Se déconnecter n'efface rien ; vider les données du navigateur, si.",
      ]],
    ]},

    // ── 8
    { titre: "Contrôles à effectuer", blocs: [
      ["p", "À chaque ouverture, en dix secondes :"],
      ["cases", [
        "C'est bien **mon nom** en haut de l'écran, à côté du logo.",
        "La couleur : **bleu = réel**, **violet = formation** (avec la pastille « 🎓 Formation »).",
        "La **boutique** affichée en haut de l'écran est la bonne.",
        "« 🟢 En ligne » ; s'il y a « N en attente », attendre qu'ils partent avant de se déconnecter.",
        "Avant de laisser l'appareil : **verrouiller** ; en fin de journée : **se déconnecter**.",
      ]],
    ]},

    // ── 9
    { titre: "Erreurs fréquentes", blocs: [
      ["table", { entetes: ["L'erreur", "Ce qui se passe", "Ce qu'il faut faire"], largeurs: [2700, 3300, 3360], lignes: [
        ["Se connecter avec le compte d'un collègue", "Les ventes, les dépenses, les messages sont enregistrés à **son** nom. Le journal ment.", "Chacun son compte. Si le vôtre ne marche pas, voir l'administrateur."],
        ["Travailler en formation en croyant être en réel", "Rien n'est enregistré dans les vrais chiffres.", "Regarder la couleur et la pastille « 🎓 Formation » avant chaque geste d'argent."],
        ["Agir sur la mauvaise boutique", "La vente, la dépense ou l'article vont dans une autre caisse.", "Vérifier la boutique en haut de l'écran ; l'application la mémorise par écran."],
        ["Taper 5 mots de passe faux dans la carte", "La session se ferme.", "Utiliser l'œil pour relire ce qu'on tape ; au doute, réessayer avec l'empreinte."],
        ["Insister après « Trop d'essais »", "Le blocage s'allonge (1 min, puis 15, puis 60).", "Attendre le délai affiché, ou appeler l'administrateur si le mot de passe est oublié."],
        ["Laisser une session ouverte au comptoir", "N'importe qui peut vendre ou lire des chiffres sous votre nom.", "« Verrouiller » (ou 🔐) dès qu'on s'éloigne. Le verrou vient seul à 20 minutes, mais vingt minutes, c'est long."],
        ["Vider les données du navigateur", "Les opérations en attente sont perdues ; la clé d'empreinte aussi.", "Ne jamais le faire tant que « N en attente » n'est pas à zéro. Réactiver l'empreinte ensuite."],
        ["Refaire une vente parce qu'elle « n'apparaît pas » sur l'autre téléphone", "Elle est comptée deux fois.", "Regarder « N en attente » sur l'appareil qui a vendu ; « ⟳ Synchroniser » sur l'autre."],
        ["Ignorer la bande « Nouvelle version prête »", "L'appareil garde une vieille version : des boutons manquent, des règles diffèrent.", "« Mettre à jour », dès que la vente en cours est terminée."],
      ]}],
    ]},

    // ── 10
    { titre: "Cas pratiques de formation", blocs: [
      ["cas", [
        { situation: "AMA, vendeuse, reçoit son nouveau téléphone de boutique. Elle tape son nom et son mot de passe, et l'écran dit : « Première connexion sur cet appareil : connectez-vous au réseau une fois. »", reponse: "Le téléphone n'a jamais vu son compte. Elle active les données mobiles ou le Wi-Fi, recommence : le compte descend, et ensuite l'application marchera sans réseau." },
        { situation: "KOSSI quitte le comptoir cinq minutes pour aider un client au dépôt. Il ne verrouille pas.", reponse: "Pendant cinq minutes, n'importe qui peut vendre ou lire la caisse sous son nom. Le verrou automatique ne vient qu'à 20 minutes. Le bon geste : « Verrouiller » avant de partir, « 🔓 Déverrouiller » en revenant, ou l'empreinte." },
        { situation: "Sur le PC du gérant, la carte de verrouillage dit « Session expirée : 30 minutes sans activité. Reconnectez-vous. » Il tape son mot de passe, ça ne rouvre pas.", reponse: "C'est normal : à 30 minutes la session est finie, le mot de passe ne la ressuscite pas. Il se reconnecte sur l'écran de connexion. Rien n'est perdu." },
        { situation: "Deux comptes s'appellent ESSO : un technicien et un client. Le technicien tape « ESSO » et son mot de passe.", reponse: "L'application essaie les deux comptes avec ce mot de passe et ouvre celui qui correspond. Chacun entre avec le sien. Si l'écran dit que le mot de passe est incorrect, c'est qu'il l'est vraiment." },
        { situation: "Le réseau tombe en pleine journée. Trois ventes sont encaissées. L'en-tête dit « 🔌 Hors ligne · 3 ». Le soir, AMA veut se déconnecter.", reponse: "L'application prévient : « 3 opération(s) ne sont pas encore envoyées… Se déconnecter quand même ? » Elle peut : les ventes restent sur le téléphone et partiront à la prochaine connexion avec réseau. Ce qu'elle ne doit surtout pas faire : vider les données du navigateur." },
      ]],
    ]},

    // ── 11
    { titre: "Exercice à faire par l'employé", blocs: [
      ["p", "Sur son propre appareil, devant le formateur, sans aide :"],
      ["ol", [
        "Se connecter avec son compte. Dire à voix haute son rôle, sa boutique, et si l'écran est en réel ou en formation.",
        "Trouver le numéro de version en haut de l'écran, à côté du logo.",
        "Avec la barre de recherche, retrouver un article et lire son prix et son stock.",
        "Déplacer un onglet (par exemple ramener 🔒 Caisse juste après 💰 Ventes), fermer l'application, la rouvrir : l'ordre est resté.",
        "Passer en 🔲 Page d'icônes par « 🧭 Affichage », ouvrir 💰 Ventes depuis les icônes, revenir aux icônes par le logo BMI, puis remettre l'affichage de son choix.",
        "Sur téléphone Android : ouvrir 💰 Ventes, puis 🔒 Caisse, puis une fenêtre de question ; appuyer trois fois sur retour et dire ce qui se passe à chaque fois (la fenêtre se ferme sans rien enregistrer, puis retour à 💰 Ventes, puis l'application se ferme).",
        "Verrouiller, puis déverrouiller au mot de passe.",
        "Sur téléphone : activer l'empreinte, verrouiller, déverrouiller au doigt. Puis « Retirer l'empreinte de cet appareil » et vérifier que le mot de passe rouvre toujours.",
        "Taper un mot de passe faux dans la carte et lire le message : combien d'essais restent ?",
        "Se déconnecter, puis se reconnecter.",
      ]],
      ["note", "Cet exercice se fait avec le vrai compte de la personne : il n'écrit aucune vente, aucune dépense. Aucun risque pour les chiffres."],
    ]},

    // ── 12
    { titre: "Critères de validation de la formation", blocs: [
      ["p", "Le formateur coche **« Acquis »** seulement s'il a **vu** le geste. Une case « À revoir » renvoie à la rubrique 4 de ce chapitre ; on refait l'exercice le lendemain."],
      ["questions", [
        "Quelle est la différence entre l'espace réel et l'espace formation, et comment la voit-on à l'écran ?",
        "Pourquoi ne faut-il jamais se connecter avec le compte d'un collègue ?",
        "Que se passe-t-il après 20 minutes sans geste ? Et après 30 minutes ?",
        "Que faire quand l'écran dit « Trop d'essais. Réessayez dans 15 minute(s) » ?",
        "Une vente encaissée hors ligne n'apparaît pas sur le téléphone du gérant. Que vérifie-t-on avant de la refaire ?",
        "L'empreinte rouvre-t-elle une session expirée après 30 minutes ? Pourquoi ?",
      ]],
    ]},
  ],

  fiche: {
    criteres: [
      "Se connecte seul, sur téléphone et sur ordinateur",
      "Sait dire l'espace (réel / formation), la boutique et son rôle",
      "Verrouille avant de s'éloigner, déverrouille au mot de passe",
      "Active et retire l'empreinte (téléphone), sait qu'elle n'ouvre que le verrou",
      "Utilise la recherche, choisit son affichage et range ses onglets",
      "Lit l'état du réseau et les opérations en attente",
      "Se déconnecte en fin de journée et avant de prêter l'appareil",
      "Répond juste aux six questions de la rubrique 12",
    ],
  },
};
