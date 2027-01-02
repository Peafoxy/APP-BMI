// ============================================================
// MANUEL DE FORMATION — CHAPITRE 20 : Messagerie et WhatsApp
//
// Des MOTS, rien d'autre. Chaque bouton, chaque chiffre vient du code :
// screens/Messagerie.jsx (💬 Conversations : 🔴 Nouveaux messages, Équipe,
// Groupes + Nouveau, Clients qui vous ont écrit, Mes clients (chef
// d'équipe), Support clients ; 🛟 Écrire à BMI Togo côté client ; Membres,
// Supprimer, 👥 Nouveau groupe de discussion, Créer le groupe ; Envoyer),
// lib/calculs.js (peutVoirFilClient), lib/conversations.js (separerNonLues),
// screens/Utilisateurs.jsx (Autoriser / Retirer chat libre),
// screens/Whatsapp.jsx (📲 WhatsApp : ✍️ Écrire, Rechercher une
// conversation…, Conversations, Conversations anciennes, 🔁 Confier,
// ✏️ Nommer, 🔓 Rendre à tous, la bande de la fenêtre de 24 h, ✍️ Lui écrire quand
// même, 🤖 Assistant BMI TOGO, 🤖 Rendre à l'assistant, 👨‍💼 attend un conseiller, ✓ ✓✓ ❌),
// lib/assistantWhatsapp.js (renduActif, assistantEnRetrait, clientSansReponse, ficheArticleAssistant), lib/ficheArticle.js (les cases de la fiche lues par lui), api/_rendreAssistant.js,
// lib/whatsappConversations.js (lireEchoTelephone, ligneEchoTelephone : 📱 Téléphone BMI ;
// texteDuMessageWa : ✏️ un message modifié),
// lib/relanceAssistant.js (la relance du client qui s'est tu, 20 h après),
// lib/whatsappConversations.js (aAccesWhatsapp, libelleFenetre,
// motifVerrouillee, critiqueReponse, MOTIF_WA_FORMATION), lib/cibleNotification.js
// (un clic de notification ouvre SA conversation), src/whatsapp.js
// (envoyerModele, repondreWhatsApp), lib/whatsappModeles.js (les modèles),
// components/NoteVocale.jsx (🎤 le lecteur et le micro des notes vocales),
// lib/vocauxStockes.js et api/_vocauxStockes.js (🎤 les notes envoyées gardées
// 30 jours pour toute l'équipe, dans l'espace privé de Supabase),
// src/enregistreurVocal.js, lib/oggOpus.js (la note enregistrée remise en .ogg),
// App.jsx (les onglets et leurs compteurs), lib/ecritPar.js et securite-47
// (🔒 un message interne ne descend que chez ses lecteurs).
// Les envois depuis un devis, une dette ou une vente sont décrits dans
// leurs chapitres (5, 7, 13) ; le réglage de l'assistant au chapitre 23.
// ============================================================
export const CHAPITRE = {
  numero: 20,
  titre: "Messagerie et WhatsApp",
  sousTitre: "Écrire à l'équipe dans 💬 Messages, et répondre aux clients du numéro WhatsApp BMI dans 📲 WhatsApp : la fenêtre de 24 h, les conversations confiées, l'assistant",
  public: "Tout le personnel ; l'administrateur pour les groupes, « 🔁 Confier » et « 🔓 Rendre à tous »",
  duree: "1 h, puis l'exercice en espace formation (💬 Messages) et en réel avec le formateur (📲 WhatsApp)",
  prerequis: "Le chapitre 1 (Connexion) : les onglets et le mur formation / réel. Le chapitre 3 (Clients) : un compte client.",

  sections: [
    // ── 1
    { titre: "Objectif du module", blocs: [
      ["p", "À la fin de ce chapitre, l'employé sait :"],
      ["ul", [
        "faire la différence entre **💬 Messages** (la messagerie INTERNE de l'application) et **📲 WhatsApp** (les vrais WhatsApp des clients, sur le numéro BMI **+228 99 96 84 88**) ;",
        "écrire à un collègue, à un groupe, et répondre au **support** d'un client dans 💬 Messages ;",
        "lire et répondre à une conversation dans 📲 WhatsApp, **dans la fenêtre de 24 h** ;",
        "**écrire le premier** à quelqu'un du numéro BMI (« ✍️ Écrire ») ;",
        "comprendre une conversation **confiée** (ligne grisée) et un client qui **attend un conseiller** ;",
        "lire les coches **✓ / ✓✓ / ✓✓ bleu / ❌** d'un message parti du numéro BMI.",
      ]],
      ["note", "**Un seul numéro est lu par l'application : le numéro BMI.** Si un second numéro est ajouté chez YCloud avec la même entreprise, ses messages arrivent aussi à l'adresse de l'application, mais elle les ignore (aucune ligne dans 📲 WhatsApp, aucune réponse de l'assistant, aucune alerte aux administrateurs). Elle ne peut le faire que si le message dit pour quel numéro il est : sans cette indication, il est traité comme avant."],
      ["note", "**🔑 Envoyer ses accès (texte libre).** Dans la conversation d'un client qui a un compte, le bouton **🔑 Envoyer ses accès** envoie son identifiant et son mot de passe du numéro BMI **sans modèle** (le texte est celui du message d'accueil habituel). Il sert quand Meta a refusé le modèle d'accès (« elle limite les messages commerciaux qu'une même personne reçoit »). Il ne part que **pendant les 24 h qui suivent un message du client** : sinon l'écran dit de lui demander d'écrire. Réservé à l'administrateur, à celui qui a créé le compte et à l'auteur d'un de ses devis. **Le mot de passe n'est jamais écrit dans la conversation** : la ligne du fil est masquée."],
      ["regle", "**Tout ce qui part du numéro BMI parle au nom de BMI TOGO.** On relit avant d'envoyer, on reste poli, et on ne donne jamais par WhatsApp ce qui appartient à l'espace client du client (ses codes, sa dette en détail) sans y être invité."],
    ]},

    // ── 2
    { titre: "Qui peut l'utiliser", blocs: [
      ["table", { entetes: ["Le geste", "Qui"], largeurs: [4300, 5000], lignes: [
        ["💬 Messages : écrire à un collègue", "Tout le personnel (les comptes de l'espace où l'on est)."],
        ["💬 Messages : lire et répondre au support d'un client", "**L'administrateur** ; **le technicien de l'équipe de SON chantier** ; **le commercial** qui l'a apporté (et son chef d'équipe). Un vendeur, un gérant ou un magasinier ne voient aucun fil de client."],
        ["💬 Messages : créer un groupe, changer ses membres, le supprimer", "**L'administrateur.** Un client n'entre jamais dans un groupe."],
        ["💬 Messages : un client écrit à BMI", "Le client, par « 🛟 Écrire à BMI Togo », et à **son chef d'équipe**. Écrire à toute l'équipe : seulement si l'administrateur lui a donné le **chat libre** (👥 Utilisateurs → ⋯ Gérer)."],
        ["📲 WhatsApp : l'onglet", "Tout le personnel **sauf le comptable** (et jamais un client)."],
        ["📲 WhatsApp : lire une conversation", "Une conversation **non confiée** (le support) : tout le personnel qui a l'onglet. Une conversation **confiée** : la personne à qui elle est confiée, et **l'administrateur** (qui voit tout)."],
        ["📲 WhatsApp : 🔁 Confier, 🔓 Rendre à tous, ✏️ Nommer", "**L'administrateur.**"],
        ["📲 WhatsApp : 📇 Enregistrer dans les contacts BMI", "**Tout le personnel qui a l'onglet**, sur une conversation qu'il peut ouvrir (pas une conversation confiée à un collègue)."],
        ["📲 WhatsApp : 🔕 Ne plus lui envoyer de messages commerciaux", "**Tout le personnel qui a l'onglet** coche (le client a dit STOP) ; **l'administrateur seul** rouvre."],
      ]}],
      ["attention", "**📲 WhatsApp n'existe qu'en RÉEL.** Une conversation WhatsApp est un vrai client sur le vrai numéro BMI : en formation, l'écran dit « aucune conversation » et rien ne part. On s'entraîne sur 💬 Messages ; WhatsApp se montre en réel, avec le formateur."],
    ]},

    // ── 3
    { titre: "Accès dans APP-BMI", blocs: [
      ["table", { entetes: ["Où", "Ce qu'on y trouve"], largeurs: [3100, 6200], lignes: [
        ["💬 Messages (N)", "À gauche « 💬 Conversations », à droite le fil ouvert. **N** = les messages non lus. Sur téléphone, la liste se cache quand un fil est ouvert (← pour revenir)."],
        ["📲 WhatsApp (N)", "Présenté comme WhatsApp sur un téléphone ou sur Windows. **Sur ordinateur** : à gauche « 📲 Discussions » (« ✍️ Écrire », la recherche, les filtres, la liste), à droite le fil. **Sur téléphone** : la liste prend tout l'écran ; un toucher sur une conversation l'ouvre en plein écran, la flèche **←** revient à la liste. **N** = les non lus des conversations qu'on a le droit d'ouvrir."],
        ["Les notifications du téléphone", "Un nouveau message de 💬 Messages prévient son destinataire. Un message WhatsApp entrant prévient **la personne à qui la conversation est confiée**, sinon **les administrateurs**."],
        ["Un clic sur une notification", "Il mène à **sa source** : un message tapé par une personne ouvre **SA conversation** ; un **message automatique** (« ⏳ Dépense à valider », « 💸 Versement à valider », « ❌ Devis rejeté », « 📨 Brouillon confié », « 💰 Votre commission a été payée »…) ouvre **l'écran où l'on agit**, sur la bonne boutique et la bonne ligne — le message reste dans 💬 Messages comme une trace, et si votre poste n'a pas cet écran, on retombe sur la conversation ; un message WhatsApp ouvre **la conversation du client** dans 📲 WhatsApp. Une conversation confiée à un collègue (grisée) ou qu'on n'a pas le droit de lire : on arrive sur la liste, rien ne s'ouvre."],
      ]}],
      ["table", { entetes: ["Bloc de 💬 Conversations", "Ce qu'il contient"], largeurs: [3100, 6200], lignes: [
        ["🔴 Nouveaux messages", "Toute conversation qui a un non lu, **la plus récente en tête**. Une fois lue, elle redescend dans son bloc."],
        ["👤 Équipe", "Chaque collègue, avec son rôle."],
        ["👥 Groupes", "Les groupes dont on est membre (l'administrateur les voit tous, « + Nouveau »)."],
        ["👤 Clients qui vous ont écrit", "Un client qui vous a écrit directement."],
        ["👷 Mes clients (chef d'équipe)", "Les clients des chantiers dont on est le chef ⭐."],
        ["🛟 Support clients", "Les fils de support qu'on a le droit de lire."],
      ]}],
    ]},

    // ── 4
    { titre: "Procédure pas à pas", blocs: [
      ["h3", "A. 💬 Messages — écrire à un collègue ou à un groupe"],
      ["etapes", [
        { titre: "Cliquer la conversation", texte: "Dans la liste de gauche. Ses messages non lus sont marqués **lus** à l'ouverture, et le fil s'ouvre sur **le dernier message**." },
        { titre: "Écrire puis « Envoyer »", texte: "Dans « Votre message… » (Entrée envoie aussi). Le message part avec la synchronisation : il arrive chez l'autre dès que son appareil se met à jour." },
        { titre: "Un groupe (administrateur)", texte: "« + Nouveau » à côté de 👥 Groupes : « Nom du groupe » (ex. : Chantier Agoè), puis cocher les membres, « Créer le groupe ». Dans un groupe ouvert : « Membres » pour en ajouter ou en retirer, « Supprimer » efface le groupe **et tous ses messages**, sans retour." },
      ]],
      ["note", "**🔒 Une conversation privée ne va que chez ses deux personnes.** Ce que vous écrivez à un collègue n'est envoyé que sur **son** appareil et le vôtre ; un message de groupe, chez ses membres et les administrateurs ; un message automatique (« dépense à valider »…), chez son destinataire. Les autres téléphones ne le reçoivent **pas du tout** — ce n'est pas seulement l'écran qui le cache. Seul l'administrateur principal les reçoit tous (le droit d'accès et d'effacement des données en a besoin). Le fil d'un client (support) suit sa propre règle, plus bas."],

      ["h3", "B. 💬 Messages — le support d'un client"],
      ["etapes", [
        { titre: "Le client écrit", texte: "Dans son espace, « 🛟 Écrire à BMI Togo ». L'écran lui dit que son message va « à l'administration, les techniciens de votre chantier et votre commercial »." },
        { titre: "On répond", texte: "Le fil est dans 🛟 Support clients (ou 🔴 Nouveaux messages). La réponse est lue par le client **et** par tous ceux qui voient ce fil." },
      ]],

      ["h3", "C. 📲 WhatsApp — comprendre la fenêtre de 24 h"],
      ["p", "C'est **la règle de Meta**, pas la nôtre : on peut répondre **librement** à un client pendant **24 h après SON dernier message**. Passé ce délai, seul un **message approuvé** (un modèle) peut partir."],
      ["table", { entetes: ["La bande en haut du fil", "Ce qu'elle veut dire"], largeurs: [4300, 5000], lignes: [
        ["Verte : « Il reste 6 h 20 pour répondre librement. »", "La case de réponse est ouverte."],
        ["Ambre : « Plus de 24 h depuis son dernier message : WhatsApp n'accepte plus qu'un modèle approuvé. »", "La case disparaît ; « ✍️ Lui écrire quand même » envoie un modèle."],
        ["Ambre : « Ce client ne vous a pas encore écrit… »", "Une conversation qu'on a ouverte nous-mêmes : rien ne part librement tant qu'il n'a pas répondu."],
      ]}],
      ["attention", "**Nos réponses ne rallongent pas la fenêtre d'une minute.** Elle court depuis le dernier message **du client**. Répondre dix fois ne gagne rien."],

      ["h3", "D. 📲 WhatsApp — répondre"],
      ["etapes", [
        { titre: "Ouvrir la conversation", texte: "Chaque ligne : les **initiales** du client dans un rond, son **nom** en gras et l'**heure** du dernier message à droite (« Hier », ou la date), **le numéro juste sous le nom**, puis le début du dernier message (avec ses coches ✓✓ s'il vient de BMI) et, s'il y a des non lus, une **pastille verte** avec leur nombre. Toutes les conversations sont rangées **par dernier message** — une non lue n'est jamais rangée aux archives. Trois filtres au-dessus : **Toutes**, **Non lues**, **👨‍💼 Attendent un conseiller**. À leur suite, **« ✓ Tout marquer comme lu (N) »** (24/12/2026) marque lus d'un seul clic tous les messages non lus de vos conversations (jamais celles confiées à un collègue, grisées) ; s'il y en a plus de 150, l'écran dit combien il en reste : un second appui. Les conversations sans activité depuis plus de 3 mois (au-delà des 20 plus récentes) passent dans **« 📁 Archivées (N) »**, en haut de la liste ; « ◂ Retour aux conversations » revient. « Rechercher une conversation… » cherche le nom **ou le numéro**, archives comprises. **Le nom d'une conversation** : celui donné par l'administrateur (✏️ Nommer), sinon le compte BMI du client, sinon **le nom rangé dans les contacts Google de BMI** (bmitogo.info@gmail.com), sinon **le nom que le client s'est donné dans son WhatsApp**, marqué « (nom WhatsApp) » — c'est lui qui l'a choisi, ce n'est pas un client vérifié —, sinon le numéro. **Le numéro reste toujours écrit avec le nom** (sous lui dans la liste, à côté en haut du fil). Quand un client écrit et que sa conversation n'a encore aucun nom de chez nous, **l'application cherche toute seule son numéro dans les contacts Google de BMI** (une fois par jour au plus) : s'il y est, ce nom s'affiche, et le profil dit « 📇 Trouvé tout seul ». Une conversation d'avant prend ce nom au prochain message du client. ⚠ Les noms du **répertoire du téléphone BMI** n'arrivent que s'il range ses contacts dans le compte Google de BMI : un contact gardé seulement sur le téléphone, WhatsApp ne le donne jamais. Le fil s'ouvre sur **le dernier message** ; pour relire le début, on remonte dans le fil. **En haut du fil** : le nom, le numéro, et à qui la conversation est confiée (ou « 🛟 Support »). **Un clic sur le nom ouvre « Infos du contact »** (comme dans WhatsApp) : son nom et d'où il vient, son numéro, son compte BMI s'il en a un, à qui la conversation est confiée, depuis quand il écrit, son dernier message, le nombre de messages, la fenêtre de 24 h — le bouton 📇 Enregistrer dans les contacts BMI (tout le personnel), et les gestes de l'administrateur (✏️ Nommer, 🔓 Rendre à tous, 🔁 Confier). La flèche **←** revient au fil. Les messages sont des **bulles** : celles du client à gauche (blanches), celles de BMI à droite (vertes, avec le nom du collègue qui a écrit, l'heure et les coches), celles de l'assistant marquées « 🤖 »." },
        { titre: "🤫 Quand l'assistant ne répond PAS (31/12/2026)", texte: "**Après un message de BMI**, l'assistant se tait pendant 24 h. Le serveur le sait **à l'instant de l'envoi** : il note l'heure sur la conversation au moment où WhatsApp accepte le message (devis, proforma, réponse d'un collègue…). Avant, il ne le savait qu'à l'arrivée de la ligne écrite par le navigateur, et un client qui répondait tout de suite recevait l'accueil de l'assistant. **Un simple remerciement** (« merci », « ok », 👍, 🙏, emojis seuls, un vœu retourné) ne reçoit **aucune réponse** : ni appel à l'IA, ni message payant. Un « bonjour » ou une question reçoit toujours sa réponse. **Seuls les messages écrits par une PERSONNE font taire l'assistant** (une réponse que vous tapez, un devis, une proforma, une relance de devis ou de dette, un mot écrit depuis le téléphone BMI). Un reçu, un bon, un accès, une campagne ou un rappel envoyés tout seuls ne le font pas taire : un client qui écrit ensuite une vraie question est entendu. **L'IA peut aussi choisir le silence** devant une politesse qui n'attend rien. Les campagnes écrivent leur trace **par paquets de 5** envois. **Un client déjà contacté par BMI** (campagne, devis, réponse d'un collègue…) ne reçoit **plus jamais la présentation** « je suis l'assistant de BMI TOGO » : elle n'est dite qu'à quelqu'un que BMI n'a jamais contacté. **L'assistant relit la conversation avec les dates** de chaque jour, et ne cite **jamais un prix de mémoire** (les prix viennent seulement de ses outils). **Un merci alors que le client s'était renseigné** (une demande, une photo, une estimation) n'est plus ignoré : l'assistant remercie et demande en une phrase s'il est toujours intéressé. Il ne lit pas les ventes : il ne sait donc pas si le client a acheté ailleurs, d'où cette question douce. Si un client écrit « merci » au milieu d'une vraie discussion, aucun « avec plaisir » automatique ne part : un collègue peut répondre à la main." },
        { titre: "📣 Campagne avec image (25/12/2026)", texte: "**Administrateur principal seul**, jamais en formation : le bouton **« 📣 Campagne »** sur la ligne des filtres de 📲 WhatsApp. On choisit le message dans une **liste « Quel message envoyer ? »** — **rien n'est choisi d'office** : tant qu'on n'a pas choisi, l'écran n'affiche ni nombre, ni coût, ni bouton d'envoi — **📣 Offre / nouveauté** (modèle `offre_image`) ou **🎉 Vœux** (modèle `voeux_image` : on tape l'occasion et l'année) ; si ce message a déjà une **campagne commencée et pas finie**, elle est **reprise toute seule** : son nom, ses vœux (occasion et année) et même **l'image déjà déposée chez WhatsApp** reviennent sans rien retaper (une phrase dit combien l'ont déjà reçue et combien restent ; l'image se reprend jusqu'à 28 jours, on choisit un fichier seulement pour la remplacer — si les envois sont refusés, rechoisir l'image) ; le texte exact qui partira avec l'image s'affiche sous l'image, et **chaque message est une campagne à part** (150 vœux déjà partis ne retirent personne de la liste d'une offre), on **nomme la campagne** (« Noël 2026 » : ce nom sert à ne jamais écrire deux fois à la même personne ; la case est une **liste des campagnes en cours** de ce message — on en choisit une pour la reprendre, ou on tape librement un nouveau nom pour en commencer une autre). **Une campagne se referme toute seule** : elle est prévue pour **le nombre de jours qu'il faut pour écrire à tout le monde, plus un** (253 personnes = 2 jours + 1 = 3 jours, le jour du premier envoi compris) ; passé ce délai elle passe dans **« ✅ Déjà envoyées »** (une ligne sous le nom) et ne se propose plus ; reprendre ce même nom plus tard **repart de zéro** pour tout le monde et on choisit **l'image** (JPEG ou PNG, 3 Mo au plus ; elle n'est pas gardée, on la rechoisit chaque jour). L'aperçu dit le **nombre de personnes** (clients, acheteurs, prospects et ceux qui ont déjà écrit au numéro BMI, **sans** les employés, les comptes bloqués, les 🔕 STOP ni les doublons), ce qui reste, le **coût** (environ 14 F par message) et le nombre de jours. **200 par jour au plus** (limite de Meta pour le numéro BMI) ; **le premier lot est un essai de 20 personnes**. Une confirmation avec le coût précède l'envoi ; les messages partent un par un, **en arrière-plan** : on peut fermer la fenêtre et changer d'écran, une **pastille « 📣 57/200 »** dans l'en-tête montre l'avancement (un clic rouvre la fenêtre, où l'on peut « ⏹ Arrêter » ; à la fin elle devient « ✅ N envoyés » jusqu'à ce qu'on lise le bilan). ⚠ L'envoi vit dans **cet appareil** : fermer l'application ou l'éteindre l'arrête (ce qui est parti reste compté, on reprend avec le même nom), et se déconnecter l'arrête aussi ; **cinq refus d'affilée arrêtent tout**. Chaque message laisse sa ligne dans 📲 WhatsApp (coches ✓ / ✓✓ comprises) et c'est elle qui dit « déjà envoyé » : le lendemain, même nom, même modèle, on reprend où l'on s'était arrêté. Les deux modèles se créent chez YCloud (en-tête **Image**) ; un client qui répond STOP se coche 🔕 comme d'habitude." },
        { titre: "Écrire « Votre réponse, envoyée du numéro BMI… » puis « Envoyer »", texte: "Le message part **du numéro BMI**. Il ne s'écrit dans le fil **que s'il est vraiment parti** ; sinon l'écran dit pourquoi, en français." },
        { titre: "📎 Joindre un fichier (facultatif)", texte: "Le bouton **📎** à gauche de la case : photo, PDF, Word, Excel, PowerPoint, texte, vidéo MP4 ou son, **3 Mo au plus**. Une photo de téléphone est **réduite toute seule** avant de partir. Le fichier choisi s'affiche au-dessus (✕ pour le retirer) ; la case devient « Phrase facultative… » : on peut l'envoyer **sans un mot**. Un son part sans phrase (WhatsApp n'en porte pas). Le fil garde « 📎 nom du fichier — envoyé » : **le fichier n'est pas rangé dans l'application**, sa copie reste sur le téléphone BMI." },
        { titre: "🎤 Écouter et envoyer une note vocale", texte: "**Écouter** : une note vocale du client **se charge toute seule** à l'ouverture du fil, comme sur WhatsApp. **▶** l'écoute (**⏸** pour la pause), les **barres** montrent la forme du son et se colorent au fil de l'écoute ; **toucher une barre** y amène le son ; le petit bouton **1×** passe à **1,5×** puis **2×**. Le temps s'affiche dessous. **Envoyer** : quand la case est vide, le bouton ➤ devient un **micro** (fenêtre de 24 h ouverte seulement). **Gardez le doigt (ou le clic) appuyé** : une bande rouge couvre la case avec le chrono — parlez — **relâchez pour envoyer** du numéro BMI. **Glissez vers la gauche** jusqu'à « Relâchez pour annuler » : rien ne part. Un simple toucher n'enregistre rien et rappelle comment faire. La première fois, le navigateur demande d'**autoriser le micro**. **5 minutes au plus.** La note envoyée **se réécoute dans le fil par toute l'équipe qui voit la conversation**, pendant **30 jours** : elle est rangée dans un espace de fichiers **privé**, que seul le serveur ouvre, après avoir vérifié que la personne a le droit de voir la conversation (une conversation confiée à un collègue ne s'écoute pas). L'appareil qui l'a enregistrée garde aussi sa propre copie, jouée en premier. **Au-delà de 30 jours**, la note est effacée toute seule : il ne reste que la ligne « 🎤 Message vocal · 0:12 — envoyé », avec « Effacée 30 jours après son envoi » — le son est toujours sur le **téléphone BMI**, et le client l'a bien reçu. ⚠ Seules les notes enregistrées au **micro** sont gardées : une photo, un PDF, un fichier reçu du client ne le sont pas. ⚠ Les notes envoyées **avant le 21/10/2026** ne se réécoutent que sur l'appareil qui les a enregistrées. ⚠ Depuis un **iPhone**, la note part comme un simple son (le client la reçoit, sans le rond de la note vocale)." },
        { titre: "Lire les coches", texte: "**✓** parti · **✓✓ gris** arrivé sur son téléphone · **✓✓ bleu** lu · **❌ Non reçu** avec le motif. Un client qui a coupé les confirmations de lecture reste à ✓✓ gris." },
      ]],
      ["attention", "**Un fichier est une réponse** : il ne part que **dans les 24 h** après le dernier message du client, comme un texte. Fenêtre fermée, on écrit d'abord par « ✍️ Lui écrire quand même » ; le fichier partira quand le client aura répondu. Un PDF de plus de 3 Mo est refusé : on l'enregistre en « taille réduite »."],
      ["note", "**Répondre ne s'approprie pas une conversation** : elle reste au support, visible de tous. Une photo ou une note vocale du client s'ouvre toute seule dans le fil, un document d'un clic ; si elle n'a pas pu se charger (réseau coupé, session à rétablir), **« ↻ Réessayer »** la relance sans recharger la page. WhatsApp les efface au bout de **30 jours**."],

      ["h3", "E. 📲 WhatsApp — écrire le premier (✍️ Écrire)"],
      ["etapes", [
        { titre: "« ✍️ Écrire » en haut de la liste", texte: "« À qui ? » (un client de la liste, son numéro suit, ou un nom tapé), « Numéro », « De quoi s'agit-il ? » (ex. : votre installation solaire)." },
        { titre: "Relire l'aperçu", texte: "Le cadre blanc montre **le message exact** : « Bonjour …, c'est VOTRE NOM de BMI Togo. Nous revenons vers vous concernant … »." },
        { titre: "« Envoyer du numéro BMI »", texte: "Une question de confirmation, puis le message part. **La conversation vous est confiée** : la réponse du client arrivera chez vous." },
      ]],
      ["note", "Si le numéro BMI ne peut pas envoyer, l'écran le dit d'abord. **Personne n'écrit à un client de son propre numéro, sauf l'administrateur** (07/11/2026) : chez l'administrateur, WhatsApp s'ouvre sur son téléphone (la réponse du client n'arrivera alors pas dans l'application) ; **chez un employé, rien ne s'ouvre** — sans réseau, le message est **gardé** sur l'appareil et repart **tout seul** du numéro BMI dès que la connexion revient (24 h au plus) ; s'il est refusé pour une autre raison, ou si les 24 h passent, **les administrateurs reçoivent un message** dans 💬 Messages qui mène au bon endroit, pour le renvoyer. Les liens WhatsApp d'un fournisseur, d'un agent ou d'un réparateur ne s'affichent qu'à l'administrateur. Le client, lui, écrit toujours de son numéro (parrainage, 🔒 Mes données)."],

      ["h3", "F. Confier, rendre (administrateur)"],
      ["etapes", [
        { titre: "🔁 Confier", texte: "Dans la conversation ouverte, clic sur le nom en haut (Infos du contact) : choisir la personne. Une ligne « 🔁 Conversation confiée à … par … » se pose dans le fil. Désormais **seuls cette personne et l'administrateur** peuvent l'ouvrir ; les autres voient **la ligne grisée**, avec le nom de la personne." },
        { titre: "Une ligne grisée", texte: "Un clic dit : « Cette conversation est confiée à KOSSI. Seule cette personne, ou un administrateur, peut l'ouvrir. » Aucun aperçu, aucun compteur." },
        { titre: "✏️ Nommer", texte: "Dans Infos du contact : taper le nom voulu (« PLOMBIER AGOÈ »), comme dans un répertoire. Il passe **avant** le compte BMI, le nom des contacts Google et le nom WhatsApp, **pour tout le personnel**, ligne grisée comprise. Rien ne s'ajoute au fil et la conversation ne remonte pas. **Laisser vide** retire le nom donné." },
        { titre: "📇 Enregistrer dans les contacts BMI", texte: "Dans Infos du contact, en bas : relire le nom proposé (on peut le changer), puis valider. L'application enregistre le contact **directement dans les contacts Google de BMI** (bmitogo.info@gmail.com) ; si le téléphone BMI suit ce compte, WhatsApp Business y affiche ensuite le nom. Si le numéro y est déjà, **rien n'est créé en double** et l'écran le dit. Le profil garde la trace : « 📇 Enregistré sous le nom … le … par … ». **Ce nom devient celui de la conversation** (après ✏️ Nommer et le compte BMI) — s'il était déjà chez Google, c'est le nom de Google qui s'affiche. **Tout le personnel qui a 📲 WhatsApp**, sur une conversation qu'il peut ouvrir : une conversation confiée à un collègue reste à cette personne et à l'administrateur." },
        { titre: "🔕 Le client ne veut plus de messages commerciaux", texte: "**Le mot STOP est reconnu tout seul (25/12/2026)** : quand un client répond **STOP** (ou ARRÊT, DÉSABONNER, UNSUBSCRIBE, avec ou sans « svp » ou « merci » — **le mot seul**, jamais une phrase) et qu'une **publicité** (offre, vœux, mot de fidélité, relance commerciale, relance de l'assistant) est partie vers son numéro **dans les 5 derniers jours**, même si la conversation a continué depuis, le numéro passe en 🔕 de lui-même, il reçoit **une seule confirmation sans publicité** (« C'est noté… Vos devis, reçus et rappels continuent d'arriver »), une note s'écrit dans le fil et l'assistant ne répond pas à ce message. **Sans publicité récente, ou si le client écrit une phrase, c'est une discussion normale** : à vous de décider, et de cocher 🔕 à la main si besoin. Pour rouvrir, l'administrateur seul. À la main : un client écrit **STOP**, ou dit qu'il ne veut plus recevoir nos messages de fidélité ou nos relances : dans Infos du contact, bloc **Messages commerciaux**, appuyer sur **« 🔕 Ne plus lui en envoyer (il a dit STOP) »** et confirmer. Depuis ce moment, **ne partent plus vers son numéro** : le mot de fidélité, les relances de devis et de prospect, la demande d'avis, « ✍️ Écrire », la relance de l'assistant — ni d'un écran, ni des envois automatiques du matin. **Continuent de partir** : ses devis, ses proformas, ses reçus, ses rappels de paiement, le lien de son PV, ses dates d'installation. Si quelqu'un essaie quand même, l'application répond « Ce client a demandé à ne plus recevoir de messages commerciaux… rien n'est parti ». Seul **l'administrateur** peut rouvrir (« 🔔 Rouvrir les messages commerciaux »), et seulement si le client le demande. Le même bouton 🔕 existe dans 📋 Clients, sur la ligne du client. Supprimer la conversation ne retire pas ce choix." },
        { titre: "🔓 Rendre à tous", texte: "Quand la personne est absente : la conversation repart au support, visible de tous (« 🔓 Conversation rendue à tout le personnel par … »). On peut la reconfier ensuite." },
        { titre: "🗑 Supprimer une conversation (administrateur principal seul)", texte: "Dans la liste, **garder le doigt (ou le clic) une demi-seconde** sur la conversation. Une question nomme le client et le nombre de messages. Confirmée, la conversation **disparaît de 📲 WhatsApp pour tout le monde** et part à la **corbeille pendant 30 jours** (⚙ Paramètres → 🗑 Corbeille → ♻ Restaurer). Le téléphone BMI et le client gardent leur copie : rien n'est effacé chez WhatsApp. Si le client réécrit, une **nouvelle** conversation commence, au support, et l'assistant se présente de nouveau. Chez les autres comptes, l'appui long ne fait rien." },
        { titre: "📋 Copier, 🧠 Apprendre ceci à l'IA (appui long sur un message)", texte: "Dans le fil, **garder le doigt (ou le clic) une demi-seconde sur un message** ouvre une petite fenêtre. **📋 Copier** (tout le monde) met le texte du message dans le presse-papiers ; « 📋 Copié » s'écrit sous la bulle. **🧠 Apprendre ceci à l'IA** (administrateur principal seul, sur un message écrit par une personne de BMI — jamais celui du client ni de l'assistant) : la phrase s'affiche pour être **relue et corrigée** (elle servira à TOUS les clients : ni le nom d'un client, ni un prix, ni une date), puis s'**ajoute** au mémo « 📝 Nos choix BMI » (chapitre 23). L'assistant n'apprend **rien tout seul** : c'est le seul chemin, avec ⚙ Paramètres. Un prix, une dette, un mot de passe ou un mémo trop long sont refusés." },
      ]],

      ["h3", "G. L'assistant du numéro BMI"],
      ["ul", [
        "Quand un client écrit et que personne ne s'occupe de lui, **l'assistant** lui répond. Ses lignes sont dans un cadre clair, avec « **🤖 Assistant BMI TOGO** » (« (IA) » quand c'est la conversation par intelligence artificielle).",
        "Il **se tait** dès qu'une conversation est confiée, ou qu'un employé a répondu il y a moins de 24 h. **Si vous répondez pendant qu'il prépare sa réponse**, il se tait aussi : votre message passe seul.",
        "**Il sait ce que vous avez écrit** : quand il reprend la conversation (après 24 h, ou quand le client écrit « assistant »), il lit vos messages comme les vôtres, avec votre nom — pas comme les siens. Il tient compte de ce que vous avez dit ou promis (une visite, un rappel), ne vous contredit pas et ne répète pas votre message ; un prix que vous avez donné, il y renvoie sans le recopier. Il distingue aussi les messages partis tout seuls de l'application (reçu, relance, rappel).",
        "Quand le client demande une personne, la ligne porte « **👨‍💼 Attend un conseiller depuis 12 min** » et le fil une bande ambre. **Répondez-lui** : la bande disparaît dès qu'une personne écrit.",
        "Une demande de devis prise par l'assistant arrive dans 🧲 Prospects (chapitre 4).",
        "En conversation par IA, il peut donner **un total** (« 3 panneaux 400 W ») : c'est **l'application** qui le calcule au prix du stock, boutique par boutique, **articles seuls, hors pose et transport** — jamais l'IA. Il conseille selon **« Nos choix BMI »** quand la direction les a écrits (chapitre 23), sinon en général.",
        "**Il écrit comme une personne derrière son écran** : des messages courts, une question à la fois, il répond simplement à « comment allez-vous ? », et il ne finit pas chaque message par « Comment puis-je vous aider ? ». **Il se présente une seule fois** (« Bonjour et bienvenue chez BMI TOGO… »), la toute première fois que ce client écrit à BMI : un client qui revient des jours plus tard est salué brièvement, sans la présentation. **Quand le client envoie plusieurs messages à la suite**, l'assistant attend quelques secondes et répond **une seule fois**, en lisant tout : sa réponse arrive donc environ 4 secondes après le dernier message.",
        "**Pour toute question dans nos métiers**, il renseigne le client **de manière générale**, sans prix. **Les prix viennent quand la discussion va vers un achat** : le client demande un prix, « combien », un article précis, une quantité, une estimation ou un devis — alors il **propose des articles de notre stock** (prix et « disponible / sur commande » tels que la fiche les donne) et une suite : un total, une demande de devis ou un conseiller. À « vous faites le solaire ? », il répond oui et demande le besoin, sans liste de prix. ⚠ C'est une consigne donnée à l'intelligence artificielle : elle peut encore, rarement, citer un prix trop tôt (le prix cité reste toujours celui du stock). Il connaît **nos métiers et leurs familles** réglés dans ⚙ Paramètres (« Forage : Pompe, Tuyaux… ») et **toute la fiche de chaque article** (chapitre 8), case par case, dès qu'elle est remplie — une case ajoutée un jour à la fiche lui arrive toute seule. **Jamais** ce qui reste chez BMI : le prix d'achat, le fournisseur, les notes internes, le code-barres, le seuil, le stock à atteindre, la quantité.",
        "**Un convertisseur triphasé, ou qui se met en parallèle** : l'assistant le sait **seulement si sa fiche est cochée** dans 📦 Stocks (⚡ Triphasé, « Supporte la mise en parallèle »). Une fiche non cochée, il ne le voit pas : il le dit et propose un conseiller, sans jamais affirmer que BMI n'en a pas.",
        "**Pour une pompe de forage**, il demande le **niveau de l'eau pendant le pompage** (donné par le foreur), la hauteur du réservoir, la longueur de tuyau et le besoin en litres par jour ; l'application calcule la hauteur à faire monter (avec les frottements réglés dans ⚙ Paramètres) et il propose **les pompes du stock qui montent assez haut**. Il ne promet **jamais un débit à une profondeur** : le débit maximal d'une fiche est celui en surface. Une pompe dont la profondeur maximale n'est pas renseignée n'est pas proposée.",
        "**Comment utiliser mon espace client ?** L'assistant recopie un **mode d'emploi écrit d'après les vrais écrans** : se connecter, valider ou modifier un devis, le paiement, le contrat, la fin des travaux (le PV), les messages, le parrainage, changer son mot de passe, ses données, l'avis et le cadeau. **Il ne donne jamais un code et ne renvoie jamais des accès** : codes perdus ou pas reçus, il propose un conseiller (c'est vous qui les renvoyez : 🙋 Créer un client → « ↻ Renvoyer ses accès »). Un bouton renommé dans l'application doit être corrigé dans ce mode d'emploi (`src/lib/guideEspaceClient.js`) — le banc le vérifie. (En mode 🔢 menu à chiffres, il ne le donne pas.)",
        "**Un article en rupture ? Il note l'attente (avec l'accord du client)** : si l'article est dans notre catalogue mais en rupture ou en quantité insuffisante, l'assistant propose au client de le prévenir dès son arrivée ; **seulement après un « oui » clair du client**, il le note (la quantité doit avoir été dite). Le client reçoit alors un WhatsApp du numéro BMI avec la boutique. La demande se lit dans 💰 Ventes → « 🔔 Clients en attente d'un article », marquée « 🤖 noté par l'assistant » (chapitre 5). Il ne dit jamais la quantité en stock.",
        "**Les photos d'un article** (27/12/2026) : si le client demande à voir les photos ou plus de détails, l'assistant lui envoie le **lien de la page de l'article sur bmitogo.com** (`https://www.bmitogo.com/boutique/` + l'identifiant de l'article dans l'application). **Seulement pour les articles de BMI DEMAKPOE** (la boutique que le site montre) **qui ont au moins une photo sur le site** (77 articles sur 174 au 28/12/2026) : pour un article d'une autre boutique, sans photo ou introuvable sur le site, il dit qu'il n'a pas de page photo et propose qu'un conseiller envoie des photos. Il ne compose jamais un lien lui-même. **Il retrouve aussi un article mal écrit** : « buss barre » trouve les « Busse BAR » (un mot rare de 4 lettres ou plus suffit quand le reste de la phrase ne correspond à rien).",
        "**Où sont vos boutiques ?** L'assistant donne le **nom, l'adresse et le téléphone** de chaque boutique **tels qu'ils sont écrits sur sa fiche** (⚙ Paramètres → 📍 Infos reçu), et le **lien Google Maps de l'itinéraire** quand sa **position GPS** est posée. Jamais une boutique de formation, un magasin ni la caisse 🏗 DÉPÔT CHANTIER ; **jamais d'horaires d'ouverture** (la fiche n'en porte pas). Une boutique sans adresse : il le dit et propose un conseiller — **une adresse fausse sur la fiche part telle quelle chez le client**, gardez-les à jour. (En mode 🔢 menu à chiffres, il ne les donne pas.)",
        "**Combien de panneaux pour une pompe solaire** : l'application calcule la puissance de la pompe × 1,3, divisée par le panneau le plus puissant du stock, arrondi au panneau supérieur, avec le prix de ces panneaux dans chaque boutique. C'est une estimation : le câblage peut demander un ajustement.",
        "**Il reste dans la conversation** : il ne propose un conseiller que si le client le demande ou si le sujet l'exige (panne, argent, compte), et une demande de devis une fois, au bon moment. Une réponse refusée par le contrôle est réécrite une fois ; au milieu d'une conversation, le menu à chiffres ne coupe plus la parole. **Si le service d'IA refuse de répondre** (crédit Anthropic épuisé, clé refusée), le client reçoit le menu à chiffres et l'administrateur principal reçoit une notification « ⚠ Assistant IA en panne », une fois par jour au plus (chapitre 25).",
        "**Le client peut toujours faire revenir l'assistant** : il écrit « **assistant** » — après un relais vers un conseiller, **et aussi après qu'un employé lui a répondu** — et l'assistant reprend la conversation là où elle en était, sans attendre 24 h. Tout autre message reste pour vous. Le message de relais le lui dit. ⚠ Une conversation **confiée** à quelqu'un reste muette, même sur « assistant » — sauf si elle a été **rendue à l'assistant** (bouton ci-dessous).",
        "**🤖 Rendre à l'assistant** : quand l'assistant s'est tu parce qu'une personne a pris la main (vous avez répondu — depuis l'application **ou depuis le téléphone BMI** —, le client a demandé un conseiller, ou la conversation est confiée), **ou quand le client attend une réponse** (son message est le dernier du fil, depuis au moins 2 minutes et moins de 24 h, et personne n'y a répondu), le bouton **« 🤖 Rendre à l'assistant »** apparaît en haut du fil. Une question, puis : si le **dernier message est celui du client**, resté sans réponse, l'assistant **y répond tout de suite** ; sinon il répondra à son **prochain** message. Ensuite il **continue la conversation seul**. Le fil porte la ligne « 🤖 Conversation rendue à l'assistant par … ». **Pour reprendre la main, écrivez simplement au client** : l'assistant se tait de nouveau (comme quand le client demande un conseiller, ou quand l'administrateur confie la conversation). S'il ne s'était encore jamais présenté à ce client, il dit en une phrase qu'il est l'assistant virtuel. Le bouton se voit par tout le personnel qui a 📲 WhatsApp ; sur une conversation **confiée**, seulement par celle ou celui à qui elle est confiée, et l'administrateur — elle **reste confiée** (grisée chez les autres), l'assistant y parle. Pas de bouton quand l'assistant est coupé dans ⚙ Paramètres. ⚠ La fenêtre de 24 h reste la règle : si le client n'a pas écrit depuis plus de 24 h, l'assistant ne peut rien envoyer avant son prochain message.",
        "**📱 Ce qui est écrit depuis le téléphone BMI se lit dans le fil** : quand un collègue répond au client depuis le WhatsApp du téléphone BMI, sa réponse arrive aussi dans 📲 WhatsApp de l'application, signée **« 📱 Téléphone BMI »** (avec ses coches). L'assistant la compte comme la réponse d'une personne : il **se tait 24 h**, exactement comme quand vous répondez depuis l'application. La conversation ne change pas de propriétaire. ⚠ Il faut pour cela que l'événement « messages envoyés depuis l'application WhatsApp Business » soit coché chez YCloud (réglage fait une fois par l'administrateur) ; les réponses écrites avant ce réglage ne reviennent pas.",
        "**✏️ Un message modifié** : quand le client modifie un message déjà envoyé, une ligne de plus arrive dans le fil : **« ✏️ Le client a modifié son message »**, suivie du nouveau texte quand WhatsApp le transmet. L'ancien message reste tel qu'il était (un message ne se réécrit jamais). Une modification faite depuis le téléphone BMI se lit « ✏️ Message modifié depuis le téléphone BMI ».",
        "Il cherche aussi par la **tension** : « batterie 48 V » trouve une lithium 51,2 V (c'est la même famille), et ce que la fiche dit en Tension.",
        "**Il relance une fois le client qui s'est tu** : environ **20 heures** après le dernier message du client, si c'est l'assistant (IA) qui a parlé en dernier, il lui écrit un mot court — il rappelle sa demande et lui demande où il en est. Sa ligne porte « 🤖 Assistant BMI TOGO (IA) · **relance** ». **Une seule fois** par demande : il ne revient pas tant que le client n'a pas réécrit. Il **ne relance jamais** une conversation confiée, une conversation où un employé a écrit dans les dernières 24 h, un client qui attend un conseiller, ni une **demande de devis déjà enregistrée** (un commercial s'en occupe). Pas de relance non plus quand l'assistant est réglé en menu à chiffres. **Rien à reprendre, rien ne part** : si personne — ni le client, ni BMI — n'a parlé d'une installation, d'un article, d'un prix ou d'un devis, et que le client n'a dit que « d'accord », « merci », « ok » ou 👍 (par exemple en réponse à un simple bonjour), il n'est pas relancé. Mais si un projet a été discuté et que le client a fini par « d'accord » sans se décider, il est bien relancé le lendemain. La relance part pendant les 24 h où WhatsApp permet d'écrire librement : c'est une réponse ordinaire, pas un modèle.",
      ]],
    ]},

    // ── 5
    { titre: "Boutons et fonctions", blocs: [
      ["table", { entetes: ["Bouton", "Où", "Ce qu'il fait"], largeurs: [2600, 2400, 4300], lignes: [
        ["Envoyer", "💬 Messages, 📲 WhatsApp", "Envoie le message (📲 : du numéro BMI, dans la fenêtre de 24 h)."],
        ["+ Nouveau / Créer le groupe", "💬 Groupes (admin)", "Crée un groupe et choisit ses membres."],
        ["Membres / Supprimer", "Groupe ouvert (admin)", "Change les membres / efface le groupe et ses messages."],
        ["🛟 Écrire à BMI Togo", "💬 Messages du client", "Son fil de support."],
        ["Autoriser / Retirer chat libre", "👥 Utilisateurs → ⋯ Gérer (admin)", "Laisse un client écrire à toute l'équipe."],
        ["✍️ Écrire / Envoyer du numéro BMI", "📲 WhatsApp", "Premier message du numéro BMI, par un modèle approuvé."],
        ["✍️ Lui écrire quand même", "📲, fenêtre fermée", "Ouvre « ✍️ Écrire » prérempli avec son nom et son numéro."],
        ["🔁 Confier / 🔓 Rendre à tous", "📲, Infos du contact (admin)", "Donne la conversation à quelqu'un / la rend au support."],
        ["🤖 Rendre à l'assistant", "📲, en haut du fil (quand l'assistant s'est tu à cause d'une personne, ou quand le client attend une réponse)", "L'assistant répond tout de suite au dernier message du client resté sans réponse, puis continue seul jusqu'à ce qu'une personne de BMI réécrive."],
        ["Appui long sur une conversation", "📲 WhatsApp, la liste (administrateur principal)", "La met à la corbeille 30 jours, pour tout le monde."],
        ["Appui long sur un message", "📲 WhatsApp, le fil", "📋 Copier (tout le monde) ; 🧠 Apprendre ceci à l'IA (administrateur principal, message d'une personne de BMI) : la phrase, relue, s'ajoute à « Nos choix BMI »."],
        ["✏️ Nommer", "📲, Infos du contact (admin)", "Donne un nom à la conversation, pour tout le personnel ; vide = le retire."],
        ["Clic sur le nom en haut du fil", "📲 WhatsApp", "Ouvre Infos du contact ; ← revient au fil."],
        ["📇 Enregistrer dans les contacts BMI", "📲, Infos du contact (tout le personnel)", "Enregistre le client dans les contacts Google de bmitogo.info@gmail.com, sans doublon."],
        ["🔕 Ne plus lui en envoyer (il a dit STOP)", "📲, Infos du contact ; 📋 Clients, sur la ligne", "Plus aucun message commercial ne part vers ce numéro. Les reçus, devis et rappels de paiement continuent. L'administrateur seul rouvre (🔔)."],
        ["🎤 Micro (garder appuyé)", "📲 WhatsApp, case vide, fenêtre ouverte", "Enregistre une note vocale ; relâcher l'envoie du numéro BMI, glisser à gauche l'annule."],
        ["▶ / ⏸ · barres · 1× 1,5× 2×", "📲 WhatsApp, une note vocale dans le fil", "Écoute / pause ; toucher une barre y amène le son ; change la vitesse."],
        ["Rechercher une conversation…", "📲 WhatsApp", "Nom (donné, compte, WhatsApp) ou numéro, archives comprises."],
        ["Toutes / Non lues / 👨‍💼 Attendent un conseiller", "📲 WhatsApp, au-dessus de la liste", "Ne montre que les conversations de ce filtre. **« Non lue » = le client attend une réponse** : un message auquel une personne de BMI a répondu depuis (téléphone BMI ou collègue dans l'application) n'est plus compté ; une réponse de l'assistant, un reçu ou un devis automatique ne comptent pas comme réponse ; un nouveau message du client le fait revenir."],
        ["📁 Archivées (N) / ◂ Retour", "📲 WhatsApp, en haut de la liste", "Ouvre les conversations de plus de 3 mois, rangées par mois / revient à la liste."],
        ["← (téléphone)", "📲 WhatsApp, en haut du fil", "Revient à la liste des conversations."],
      ]}],
    ]},

    // ── 6
    { titre: "Ce qui se passe automatiquement derrière", blocs: [
      ["ul", [
        "**Les messages envoyés par l'application du numéro BMI entrent dans 📲 WhatsApp** : reçu de vente, relance de devis ou de dette, accès d'un client, mot de fidélité… La conversation remonte en tête. Un reçu de vente ou un bon n'y montre son détail qu'au vendeur et à l'administrateur principal.",
        "**Les codes d'un client n'y sont jamais écrits** : le message d'accès montre « •••••• » à tout autre que son créateur et l'administrateur.",
        "**Un message ne se modifie jamais** : confier ou rendre pose une ligne de plus.",
        "**Rien ne s'écrit dans le fil tant que WhatsApp n'a pas accepté le message.**",
        "**Les coches avancent toutes seules** quand Meta prévient (envoyé, arrivé, lu, échec) ; elles ne reculent jamais.",
        "**Le mur** : 💬 Messages ne montre que les comptes de l'espace regardé ; 📲 WhatsApp ne montre rien en formation.",
      ]],
    ]},

    // ── 7
    { titre: "Interdépendances avec les autres modules", blocs: [
      ["table", { entetes: ["Module", "Le lien"], largeurs: [3100, 6200], lignes: [
        ["👥 Utilisateurs (ch. 2)", "Le rôle décide qui voit quoi ; le chat libre d'un client ; le numéro d'un compte."],
        ["🧲 Prospects (ch. 4)", "L'accueil et la relance d'un prospect partent du numéro BMI ; la réponse revient au commercial."],
        ["💰 Ventes, 🧾 Dettes, 📋 Devis (ch. 5, 7, 13)", "Les reçus, relances et devis envoyés du numéro BMI entrent dans 📲 WhatsApp, avec leurs coches."],
        ["🏠 Chantiers (ch. 15)", "Le lien du PV et l'avenant partent du numéro BMI ; le chef ⭐ d'un chantier voit le fil de ses clients."],
        ["Espace client (ch. 21)", "« 🛟 Écrire à BMI Togo » ; 🔒 Mes données écrit au numéro BMI."],
        ["⚙ Paramètres (ch. 23)", "Le réglage de l'assistant, l'alerte WhatsApp à l'administrateur."],
      ]}],
    ]},

    // ── 8
    { titre: "Contrôles à effectuer", blocs: [
      ["cases", [
        "Le bloc **🔴 Nouveaux messages** de 💬 Messages et le filtre **Non lues** de 📲 WhatsApp sont vides en fin de journée.",
        "Le filtre **👨‍💼 Attendent un conseiller** est vide : aucun client n'attend sans réponse.",
        "Les fenêtres **vertes** sont utilisées avant de se fermer.",
        "Une conversation **confiée** à quelqu'un d'absent est rendue ou reconfiée.",
        "Les **❌ Non reçu** sont lus, et le client joint autrement si besoin.",
      ]],
    ]},

    // ── 9
    { titre: "Erreurs fréquentes", blocs: [
      ["table", { entetes: ["L'erreur", "La bonne façon"], largeurs: [4300, 5000], lignes: [
        ["Chercher un client WhatsApp dans 💬 Messages.", "💬 = l'équipe et le support de l'espace client ; 📲 = les WhatsApp du numéro BMI."],
        ["Taper une réponse quand la bande est ambre.", "Elle ne partira pas : « ✍️ Lui écrire quand même » (un modèle)."],
        ["Croire qu'en répondant on prolonge la fenêtre.", "Seul un message du client la rouvre."],
        ["Répondre depuis son téléphone personnel.", "Le message partirait d'un autre numéro : on répond dans 📲 WhatsApp."],
        ["Chercher WhatsApp en formation.", "Il n'existe qu'en réel."],
        ["Laisser une conversation confiée à un collègue en congé.", "L'administrateur la rend (🔓) ou la reconfie (🔁)."],
      ]}],
    ]},

    // ── 10
    { titre: "Cas pratiques de formation", blocs: [
      ["cas", [
        { situation: "Un client écrit au numéro BMI à 9 h : « Mon onduleur sonne. »", reponse: "📲 WhatsApp : la conversation est en tête, avec sa pastille verte (ou filtre « Non lues ») ; on ouvre, la bande verte dit « Il reste 23 h 58 ». On répond. La conversation reste au support." },
        { situation: "Le même client réécrit le lendemain à 11 h, mais personne ne lui a répondu depuis la veille 10 h.", reponse: "Son message rouvre la fenêtre : 24 h à partir de 11 h." },
        { situation: "Un prospect vu au salon n'a jamais écrit à BMI.", reponse: "« ✍️ Écrire », son nom, son numéro, « votre installation solaire » : le modèle part, la conversation vous est confiée, la bande dit qu'il n'a pas encore écrit." },
        { situation: "Une conversation est grisée « confiée à KOSSI », KOSSI est en congé.", reponse: "On demande à l'administrateur : 🔓 Rendre à tous, ou 🔁 Confier à un autre." },
        { situation: "La ligne d'un client porte « 👨‍💼 Attend un conseiller depuis 25 min ».", reponse: "On ouvre et on répond : la bande disparaît, l'assistant reste muet 24 h." },
        { situation: "Vous avez répondu à un client, puis il pose une question simple sur un prix ; vous voulez laisser l'assistant continuer.", reponse: "« 🤖 Rendre à l'assistant » en haut du fil : il répond tout de suite à sa question, puis continue. Pour reprendre, vous lui écrivez." },
      ]],
    ]},

    // ── 11
    { titre: "Exercice à faire par l'employé", blocs: [
      ["p", "En **espace formation** pour 💬 Messages, puis en **réel avec le formateur** pour 📲 WhatsApp :"],
      ["ol", [
        "Écrire à un collègue dans 💬 Messages ; lui faire répondre ; constater 🔴 Nouveaux messages.",
        "(Administrateur) Créer un groupe de trois, écrire, retirer un membre.",
        "(Compte client d'entraînement) « 🛟 Écrire à BMI Togo » ; répondre depuis le support.",
        "Avec le formateur, en réel : ouvrir une conversation WhatsApp, lire la bande de la fenêtre, répondre, lire les coches.",
        "Expliquer à voix haute ce qui se passe quand la bande est ambre.",
      ]],
    ]},

    // ── 12
    { titre: "Critères de validation de la formation", blocs: [
      ["p", "La formation est validée quand l'employé, sans aide :"],
      ["cases", [
        "distingue 💬 Messages et 📲 WhatsApp ;",
        "répond dans la fenêtre de 24 h et sait quoi faire quand elle est fermée ;",
        "écrit le premier du numéro BMI ;",
        "explique une ligne grisée et qui peut l'ouvrir ;",
        "réagit à « 👨‍💼 Attend un conseiller » ;",
        "lit les coches d'un message.",
      ]],
      ["h3", "Questions de contrôle"],
      ["questions", [
        "Quelle différence entre 💬 Messages et 📲 WhatsApp ?",
        "Qui voit le fil de support d'un client dans 💬 Messages ?",
        "Depuis quand se comptent les 24 h de la fenêtre ? Nos réponses la prolongent-elles ?",
        "Que faire quand la bande est ambre ?",
        "Que veut dire une ligne grisée « confiée à … » ? Qui peut l'ouvrir ?",
        "Pourquoi 📲 WhatsApp est-il vide en formation ?",
        "Que signifient ✓, ✓✓ gris, ✓✓ bleu et ❌ ?",
        "Quand l'assistant se tait-il ?",
      ]],
    ]},
  ],

  fiche: {
    criteres: [
      "Distingue 💬 Messages et 📲 WhatsApp",
      "Écrit à un collègue, à un groupe, au support",
      "Répond dans la fenêtre de 24 h",
      "Écrit le premier du numéro BMI",
      "Explique une conversation confiée",
      "Réagit à un client qui attend un conseiller",
      "Lit les coches d'un message",
      "Répond juste aux huit questions de la rubrique 12",
    ],
  },
};
