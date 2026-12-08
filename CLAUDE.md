# BMI-Gestion — ce qui a déjà été tranché

Ce fichier est lu au début de chaque session. Il existe pour une raison :
**Timo ne doit pas avoir à réexpliquer ce qu'il a déjà décidé.** Tout ce qui
est ici a été tranché par lui, ou appris à la dure sur ce dépôt. Une règle
ne se contourne pas et ne se « réinterprète » pas : si elle gêne, on le dit
à Timo et on attend sa réponse.

Ce fichier ne garde que les RÈGLES et les PIÈGES. L'état des chantiers et
les histoires sont dans `docs/etat-*.md` (voir § 6) — on les lit quand le
sujet revient, pas avant.

---

## 1. À qui on parle

Timo dirige BMI Togo (matériel solaire, Lomé). Il **n'est pas développeur**,
connaît son métier mieux que quiconque et repère les défauts que les tests
ne voient pas : plusieurs corrections importantes sont parties d'une de ses
captures d'écran.

- **On lui écrit en français**, toujours, sans jargon (« la base refuse la
  ligne », pas « violation RLS »). Un mot technique inévitable s'explique
  en passant.
- **On explique AVANT de construire.** Mot pour mot : « tu veux implémenter
  quoi ? dis-moi d'abord ». On décrit, il valide, on construit.
- **On ne le rassure pas à tort.** Un test qui ne teste rien est pire qu'un
  test absent. Si quelque chose n'est pas vérifié, on le dit.
- **Seule exception accordée** : « Si je casse quelque chose, je répare
  immédiatement sans attendre votre feu vert — mais je vous le dis tout de
  suite après. » Un défaut qui viole une règle déjà tranchée par lui (par
  exemple un mélange formation / réel) se répare de même, et on le lui dit.

---

## 2. Les interdits absolus

| Interdit | Pourquoi |
|---|---|
| **Exécuter du SQL sur sa base Supabase** — même si un outil le permet | On l'écrit, on l'explique, **il le colle lui-même**. Le SQL se met **dans le message**, jamais « voir tel fichier ». |
| **Demander ou accepter un `.env`, une clé `service_role`** | Elle n'existe que comme variable Vercel, côté serveur. |
| **Préfixer une clé secrète par `VITE_`** | Vite l'embarque dans le paquet envoyé au navigateur. |
| **`npm run dist`** | Déploiement web uniquement ; Electron n'est plus utilisé. |
| **Pousser sur une autre branche** que celle demandée | — |
| **Mettre un nom de modèle d'IA** dans un commit, un commentaire, une PR | — |
| **Un compte ou un mot de passe de départ dans le code** | Retiré le 12/09/2026 (« ADMIN2026 », avis extérieur relu par Timo). Une base neuve crée son premier administrateur côté serveur : `docs/installation-premier-administrateur.md`. |

---

## 3. Avant chaque envoi

```
npm run build                    # refuse de passer si le JSX est cassé
npm run verifier-imports         # aucune variable non définie (le build ne le voit PAS — écran blanc 2.101.59)
npm run verifier-cloisonnement   # 3196 contrôles : la séparation formation / réel, et tout ce qui a été fermé
npm run tester-verrouillage      # 41  : le blocage des connexions
npm run tester-reglement         # 43  : les échéanciers client (et le paiement d'un devis à acompte, prérempli à l'encaissement)
npm run tester-parrainage        # 23  : la création de filleuls
npm run tester-notifications     # 119 : les notifications (un compte client ne notifie que « il a écrit » ou « il a validé un devis » ; liste A = messages, liste B = pour information, tournée du matin, le mur, un seul chemin, rien de secret ; un clic mène à SA source : la cible, le repli, la personne visée ; un message automatique mène où l'on agit)
npm run verifier-ecran-stocks    # 21  : l'écran Stocks (liste Catégorie, Toutes d'office, colonne Article figée sur téléphone ; 🔒 Matériel réservé rendu, le mur, la réappro sur le disponible)
npm run verifier-ecran-ventes    # 52  : l'argent dans l'écran Ventes, sa liste mesurée dans Chromium (clic, logo WhatsApp), une dette affichée pareil, l'historique qui défile et s'archive, « 💸 versée » dépliée : la ligne grandit, la colonne ne bouge pas
npm run verifier-ecran-travaux   # 23  : l'écran 🛠 Travaux à crédit monté dans Chromium (chiffres, prestation, choix de l'article en tapant, titres des cases, colonnes unité / total, la remise sur un article jouée)
npm run verifier-ecran-loyer     # 43  : « 💵 Payer le loyer » joué dans Chromium, du clic à la dépense enregistrée ; « Argent remis à » à choisir, le nom de la personne payée directement (moyen, « Payé avec », confirmation, validation du DG, caisse d'une autre boutique, annulation, tiroir vide ; « La caisse du DG » insuffisante dite sans son solde ; « 📲 Prévenir le propriétaire » après un paiement validé en espèces seulement)
npm run verifier-ecran-achat-chantier # 23 : 🏗 la case « Chantier » de 💰 Ventes jouée dans Chromium (le chantier choisi, l'argent du chantier, une écriture : stock sorti, achat rangé, aucune vente ; stock insuffisant, remise > 3 %, la vendeuse sans la case ; 🔒 la vente au comptoir qui prend du matériel réservé : la question, Annuler, OK ; 🏷 la case UNIQUE de remise, en % ou libre)
npm run verifier-ecran-echange   # 19  : 🔄 l'échange d'un article joué dans Chromium (plus cher : le client paie ; moins cher, au SAV : BMI rend ; le tiroir qui ne suffit pas ; la vendeuse sans le bouton ; la ligne « avoir » ; l'ancienne ligne dit où est partie la valeur ; 🧾 rouvre le reçu de l'échange ; la vente née de l'échange grisée)
npm run verifier-ecran-proforma  # 22  : ✏️ la proforma modifiée jouée dans Chromium (💾 enregistre PUIS une question « Renvoyer… avec son PDF ? » ; la date d'origine gardée ; `proforma_modifiee_pdf` part avec son PDF et ses cinq trous ; pas encore approuvé → `proforma_pdf` ensuite, et la fenêtre le dit ; Annuler n'envoie rien ; sans numéro, aucune question ; 🧾 pendant la modification ; une proforma neuve reste `proforma_pdf`)
npm run verifier-ecran-solaire   # 40  : le volet solaire monté dans Chromium (après le mode Libre, toutes les lignes repartent du stock de la boutique) ; et le volet Autre : une ligne hors stock d'un devis repris, nom ou prix changé, « Valider » passe et garde la quantité ; et un devis ou brouillon repris quand l'écran est DÉJÀ ouvert : ses « Autres équipements » arrivent, ceux du précédent partent (Solaire, Portail) ; un appareil à 0 repris reste à 0 ; 🔌 la consommation connue (facture CEET), en liste déroulante étroite entre la boutique et le panneau : le mode se bascule sans rien perdre, les deux chemins (consommation mensuelle ÷ 30, ou puissance × heures) donnent chacun le bon Wh/jour affiché et changent le matériel proposé, la ligne libre se tape, un F5 sur un brouillon déjà posé en localStorage retrouve le mode et ses chiffres ; 📱 la rangée des métiers en grille à 2 colonnes sur téléphone (sept métiers, 375 px, colonnes de largeur égale), reste comme avant sur ordinateur (1300 px)
npm run verifier-onglets-deplacables # 37 : l'appui long qui déplace un onglet, dans un vrai navigateur (souris et doigt), la page d'icônes et la colonne d'icônes ; et l'appui long qui DÉCLENCHE (supprimer une conversation de 📲 WhatsApp)
npm run verifier-retour-android  # 64  : la touche retour d'Android jouée dans Chromium (history.back) : le profil, puis la conversation, puis l'onglet d'avant ; une fenêtre de question = Annuler ; la marque d'une chose fermée par l'écran retirée ; verrouillée, rien ne bouge ; seul src/retour.js touche la liste du téléphone
npm run verifier-champs          # 39  : la LARGEUR des champs, mesurée dans Chromium (la ligne de recherche bridée sur PC, pleine sur téléphone ; les DEUX témoins qui prouvent qu'un max-w sur un champ et une transition sur un bouton ne commandent rien) ; les cases d'une même rangée alignées par le bas (Field, un témoin `block`) ; 📱 une rangée de boutons de choix (`data-rangee-boutons`) en grille à 2 colonnes sur téléphone, en ligne sur ordinateur (un témoin sans la marque) ; 🌗 le mode sombre (plus aucun filtre : chaque couleur a sa couleur de nuit, un cadre `data-garder-clair` reste clair, violet en formation, `fixed` à sa place, impression claire)
npm run verifier-ecran-qui-se-montre # 44 : ce qu'on ouvre se voit (Chromium : clic en bas d'une liste → le panneau est à l'écran, « Fermer » ramène sur la ligne ; un TÉMOIN sans la règle), chaque panneau relevé y passe, personne ne défile à sa façon ; un fil de messages s'ouvre sur sa FIN ; une fenêtre de question (uChoix, uAlert…) ne dépasse jamais l'écran ; une notification mène à SA ligne (la ligne visible, marquée, jamais la copie en veille) ; un tableau long montre 6 lignes puis défile (`TableauDefilant`)
npm run verifier-infobulle       # 39  : la description d'un bouton dans SA fenêtre, mesurée dans Chromium (fond pâle de la couleur du bouton, plusieurs lignes, 280 px au plus, au-dessus en bas de l'écran, jamais hors de l'écran ; le `title` mis de côté puis rendu, celui de la LIGNE aussi ; rien au doigt ; un TÉMOIN sans l'hôte)
npm run verifier-mot-information # 36  : le mot d'information de la première ouverture (les mots qui mettent mal à l'aise, la fenêtre mesurée dans Chromium : un seul bouton « J'ai compris », aucun rouge, les deux bouts atteignables)
npm run verifier-whatsapp        # 1513 : l'envoi WhatsApp du numéro BMI (l'ordre des trous d'un modèle, le mur, aucun secret, un seul chemin, rien de perdu en silence, le refus de WhatsApp dit en français ; l'étape 2 : qui voit quelle conversation, la fenêtre de 24 h, le secret de l'adresse d'arrivée, la ligne GRISÉE d'une conversation confiée, le retour au support, et RIEN en formation ; ⑳ l'assistant du numéro BMI : ses mots, quand il se tait, jamais une dette ni une quantité, rien d'écrit tant que rien n'est parti ; ㉑ sa demande de devis se prend en charge et se prépare ; ㉒ l'IA qui discute, bridée par ses outils et un juge, le faux service joué par le banc ; ㉓ l'estimation solaire en fourchette, la même règle que le vendeur ; ㉔ le client qui attend un conseiller se voit, l'article se décrit sans jamais les notes internes ; ㉕ l'alerte WhatsApp à l'administrateur ; ㉖ le conseil général dans nos métiers, jamais un fait de BMI inventé ; ㉗ 🧲 Prospects : le besoin sur sa ligne, l'estimation une fois ; ㉘ les reçus d'un versement et d'une réservation ; ㉙ les bons de reprise et de retour, la liste du reçu à 500 ; ㉚ le premier devis : ses accès (espace) puis le devis ; ㉛ l'offre expirée (option b) et la relance automatique du 8e jour ; ㉜ les coches ✓ / ✓✓ / ✓✓ bleu / ❌ d'un message parti du numéro BMI ; ㉝ le rappel d'entretien automatique ; ㉞ la demande d'avis Google après la réception ; ㉟ les reçus de vente et les bons, lisibles par le vendeur et l'administrateur principal seulement ; ㊱ la fenêtre qui accompagne une ouverture de WhatsApp : AVANT, jamais après ; ㊲ la pose seule : 70 % avant de programmer, le rappel du solde 3 jours après le PV ; ㊳ l'assistant ne dit jamais ce que BMI ne fait pas ; ㊴ la proforma part du numéro BMI ; ㊵ le PV, l'avenant, l'accueil et la relance d'un prospect ; ㊶ ce que 💬 Messages et 📲 WhatsApp disent est vrai, 🔁 Confier jamais au comptable ; ㊷ le total calculé par l'application et « Nos choix BMI » ; ㊸ nos métiers, la fiche de tous les articles et le choix d'une pompe ; ㊹ il reste dans la conversation : réécriture, retour « assistant », 48 V, panneaux d'une pompe ; ㊺ 📎 envoyer un fichier au client : 3 Mo, phrase facultative, rien rangé ; ㊻ les vœux d'anniversaire et le rappel de la veille ; ㊼ l'avis d'avancement ; ㊽ supprimer une conversation par un appui long, le principal seul, à la corbeille ; ㊾ le nom d'une conversation : nom donné, compte, nom WhatsApp ; ㊿ la recherche rendue avec un texte tapé ; le loyer qui attend le propriétaire ; 51 📅 les rendez-vous : sept messages, rappels de 14 h et 7 h, le privé neutre, le mur, l'équipe énumérée et le numéro du client au seul chef de la visite ; 52 l'avis WhatsApp de la décision du DG sur une dépense ; 53 l'avis WhatsApp d'une tâche assignée et validée ; 54 le document de fin de contrat disponible et l'accès fermé à 24 h ; 55 le devis avec son PDF, `devis_pdf` ; 56 l'assistant relance le client qui s'est tu, 20 h après, une seule fois — jamais quand personne n'a parlé d'un sujet concret (un simple « d'accord », « merci ») ; 57 il s'humanise : une réponse aux messages rapides, la présentation une seule fois, les prix quand ça va vers un achat ; 58 le même message du client reçu deux fois ne reçoit pas deux réponses ; 59 l'adresse, le téléphone et la carte des boutiques ; 60 aucune fonction serveur ne lit toute la table des messages, l'assistant ne redit pas un calcul ; 61 le mode d'emploi de l'espace client, chaque bouton cité existe à l'écran, jamais un code ; 62 le devis repart sans PDF quand Meta rejette le `devis_pdf` après l'envoi ; 63 le PDF léger (compressé) — devis ET proforma pesés — et la connexion coupée dite en français ; 64 le même message ne part pas deux fois : le bouton grisé, le filet de l'envoi ; 65 l'assistant reconnaît ce qu'un conseiller a écrit, se tait s'il répond en même temps, revient par « assistant » ; 66 le reçu et la proforma avec leur PDF, `recu_pdf` et `proforma_pdf` ; 67 le reçu et la proforma repartent en texte quand Meta rejette le PDF ; 68 🎤 les notes vocales : le lecteur, le chargement tout seul, le micro gardé appuyé, la note remise en .ogg — jouées dans Chromium ; 70 une note vocale envoyée se réécoute après un F5, par la copie gardée 30 jours sur l'appareil qui l'a enregistrée — jamais chez YCloud ni dans la base ; 71 🤖 « Rendre à l'assistant » : il répond tout de suite au client resté sans réponse, puis continue jusqu'à ce qu'une personne réécrive — joué sur une base factice ; 72 🎤 les notes vocales envoyées gardées 30 jours dans l'espace PRIVÉ de Supabase : rangées APRÈS l'envoi, le micro seulement, réécoutées par un collègue (Chromium), le mur et le chemin d'une autre conversation refusés, l'effacement à 30 jours — joués ; 73 📱 ce qui est écrit depuis le téléphone BMI entre dans le fil (l'assistant se tait 24 h), et 🙋 le client resté sans réponse se rend à l'assistant — joués ; 74 ⚠ l'assistant IA en panne (crédit épuisé, clé refusée) signalé au principal, une fois par jour — joué ; 78 ✏️ un message modifié se lit en français, ⏱ le reçu automatique ne se tait plus : une erreur se dit, un PDF pas prêt en 20 s laisse partir le texte — joués ; 79 l'assistant voit les convertisseurs triphasés et en parallèle ; 80 il lit toute la fiche d'un article, sauf l'interne, et le banc tombe sur une case non rangée ; 82 🚫 personne n'écrit de son propre numéro sauf l'administrateur : le message gardé faute de réseau repart tout seul, sinon l'administrateur est prévenu — joué ; 84 💰 la commission PAYÉE s'annonce du numéro BMI à tous — commercial, chef d'équipe, apporteur externe, parrain —, la vraie chaîne jouée, le mur, la ligne privée ; 85 ✏️ la proforma modifiée renvoyée avec son PDF (`proforma_modifiee_pdf`) : le texte mot pour mot, la vraie chaîne d'envoi jouée — approuvé, pas encore approuvé, connexion coupée, le mur)
npm run verifier-partage         # 9   : le PDF partagé, mesuré dans Chromium (A4 quelle que soit la largeur de l'écran, pages, marges rognées au contenu, étiquette ; le PDF du VRAI reçu, une page, moins de 400 Ko)
npm run tester-conversations     # 86  : qui REÇOIT quelle conversation WhatsApp, la fiche légère qui ne porte rien, RIEN pour un compte de formation, et la corbeille des conversations au principal seul (serveur, base jetable)
npm run tester-faire-part        # 14  : les faire-part de suppression (serveur)
npm run tester-argent            # 374 : les règles de rôle sur l'argent (serveur)
npm run tester-comptes           # 120 : les règles de rôle sur les comptes (serveur)
npm run tester-devis-chantiers   # 138 : devis, chantiers, prospects, boutiques, groupes, corbeille (serveur)
npm run tester-rendez-vous       # 50  : la table des rendez-vous (serveur, base jetable) : un privé ne descend que chez son auteur, l'administrateur non plus ; un pro chez tout le personnel de l'espace ; un participant ne fait que « fait » ; création à son nom seul ; le mur ; la lecture seule ; appliquer_lot accepte la table
npm run tester-connexion         # 12  : la fonction qui retrouve le compte sécurisé (connexion rapide, serveur seul, base jetable)
npm run tester-espace-travaux # 12 : les 🛠 travaux à crédit rangés dans leur espace (espace-7, base jetable) : une fiche sans vente ni dette suit sa boutique, puis sa marque ; le trou d'avant rejoué
npm run tester-heure             # 7   : l'heure de la base (heure_serveur, serveur, base jetable) : l'instant de la RÉPONSE, lisible connecté ou non, ne touche aucune table
npm run tester-catalogue         # 24  : le catalogue du site vitrine (stock_calcule, base jetable) : une quantité à virgule ne fait plus tomber la page Boutique, le stock du site = celui de l'application (comparé article par article à stockDepuisLignes), le visiteur ne lit rien de plus ; la vérification du script lit count(disponible), jamais count(*) (elle répondait true à tort)
npm run tester-vocaux            # 15  : l'espace PRIVÉ des notes vocales envoyées (`vocaux-1-espace.sql`, base jetable) : privé, 3 Mo, sons seulement ; aucun appareil n'y lit ni n'y dépose, le serveur oui ; la vérification répond false devant une règle qui l'ouvrirait
npm run tester-paie              # 77  : la fiche de paie séparée, le numéro de compte bancaire, le contrat de travail, les cases CNSS et le premier mois de paie verrouillés (serveur)
```

Puis `VERSION` dans `src/lib/constants.js` s'incrémente (une version par
envoi, sans exception : c'est ce qui déclenche la mise à jour chez lui), et
`public/version.json` **et `package.json`**, réécrits par le build (12/09/2026 :
package.json était resté à 2.101.13), partent avec le commit (`git add -A`,
puis `git status` avant de commettre — oublié deux fois).

**📖 Le manuel suit l'application** (Timo, 30/09/2026 : « oui 1 seul me
convient »). À chaque envoi qui touche un fichier de `src/` ou `api/`, on
cherche les chapitres qui le citent — l'en-tête de chaque
`scripts/manuel/chapitre-NN.mjs` nomme ses fichiers sources
(`grep -l "NomDuFichier" scripts/manuel/*.mjs`) —, on relit ce qu'ils disent
du geste changé, on les corrige, on refait le manuel, et **on le DIT à Timo
dans le message** (« chapitre 7 à jour » / « chapitres 7 et 13 mis à jour » /
« aucun chapitre concerné »). Un chapitre qui décrit un bouton disparu est
pire qu'un chapitre absent. ⚠ Un chapitre seul reste une version comme une
autre (sa décision « laisse le 2 tomber, ça reste ainsi ») : VERSION
incrémentée, tous les chapitres refaits.
⚠⚠ **LE WORD ET LE PDF DU MANUEL NE PARTENT PLUS DANS LE CODE** (Timo,
05/10/2026, « b, lance », devant un `git pull` de 4 075 objets à 7 Ko/s) :
chaque version réécrivait les 66 fichiers de `docs/manuel/` (41 Mo, même un
chapitre intact change d'octets), et git garde TOUTES les versions — près
d'1 Go d'historique. Depuis, `docs/manuel/` est dans `.gitignore` : **les
TEXTES (`scripts/manuel/`) restent dans le code, les fichiers fabriqués
non.** Quand un chapitre change, on refait le manuel et on **ENVOIE à Timo,
par `SendUserFile`, seulement le chapitre corrigé et les guides qui le
contiennent** (Word + PDF), en le disant. Il les range lui-même. Il ne peut
pas les refaire seul (Node + LibreOffice). L'historique déjà envoyé reste
lourd : le réécrire a été déconseillé. Ne jamais remettre ces fichiers dans
un commit.

**⚠ Pousser sur la branche ne déploie rien.** Vercel envoie `main`, rien
d'autre. On ne dit **jamais « déployée »** avant `git push origin HEAD:main`
(le 29/08/2026, dix versions « annoncées » n'étaient pas en ligne ; c'est
Timo qui l'a vu). **La fusion fait partie de l'envoi, on ne la demande pas** :

```
tous les bancs au vert  →  VERSION incrémentée  →  push sur la branche
                        →  git push origin HEAD:main   ← toujours
```

On ne s'arrête avant la fusion que si un banc échoue, ou si la correction
change ses habitudes et qu'il ne l'a pas encore validée — et on le DIT.

**Le banc est la mémoire du projet.** Un défaut fermé reste fermé parce qu'un
contrôle le surveille. Quand un contrôle décrit un comportement qui n'a plus
cours, **on le retourne, on ne le supprime pas**. Tout SQL serveur a son banc
sur base jetable (`scripts/tester-*-sql.sh`) : on regarde si la base a levé
une objection, jamais ce que psql affiche (leçon du 29/08/2026 : un banc qui
lit mal est pire qu'un banc absent).

---

## 4. Les règles métier qu'il a posées

### Formation / réel — le mur
- Une boutique, un compte, une donnée appartiennent à **un espace et un seul**.
- **Seul l'administrateur principal traverse le mur** (« je suis le seul
  admin principal qui peut voir les 2 espaces à la fois »). Il bascule avec
  « 👁 Je regarde » dans ⚙ Paramètres ; le basculement recharge la page,
  survit au F5, meurt à la déconnexion. Sa clé n'est écrite qu'à un endroit,
  `lib/calculs.js`.
- **« Je vois les deux espaces » ne veut jamais dire « je les affiche
  ensemble ».** C'est l'espace REGARDÉ qui décide, pour lui aussi. Toute
  condition `voitLesDeuxEspaces(...) || ...` dans un filtre d'affichage est
  un défaut (quatrième trouvé par Timo : 👑 Équipe, 09/09/2026 — le
  principal y voyait réel et formation mélangés, badge 🎓). **Cinquième
  (14/09/2026, capture du formulaire d'un nouveau chantier) : un écran qui
  lit `estCompteFormation(db, profile)` pour DÉCIDER d'une liste se trompe
  pour le principal** (son compte est réel, quel que soit l'espace regardé) :
  `espaceDuChantier` sans boutique passe par `espaceDuCompte` (l'espace
  regardé). `estCompteFormation` sert à dire ce qu'EST un compte, jamais ce
  qu'il REGARDE.
  **Et aucune mention de l'autre espace** (14/09/2026, « pourquoi
  nécessairement informer ? je suis en réel, c'est cloisonné, un technicien
  formation n'existe pas — débat clos ») : la note « N technicien(s) ne sont
  pas proposés ici : ils appartiennent à l'autre espace » a été RETIRÉE du
  formulaire de chantier ; la liste est celle de l'espace regardé, point. Ne
  pas la remettre, ni ailleurs sous une autre forme.
- ⚠⚠ **LE SIXIÈME, ET IL TOUCHAIT L'ARGENT** (capture Timo, 29/09/2026,
  encaissement d'une pose seule : « Encaissé dans quelle boutique ? »
  proposait DFORMATION et AFORMATION à côté des vraies boutiques ; puis « tu
  étais sûr et sûr que côté argent, tout était bien cloisonné… mais nous
  voici »). La question lisait `boutiquesVente(db)` BRUT — le cadeau de la
  même fiche aussi. Réparé par `boutiquesVenteDuChantier` (calculs.js :
  l'espace regardé ET celui du chantier), et **un contrôle GÉNÉRAL** du banc
  interdit désormais tout `boutiquesVente(db)` sans filtre d'espace dans un
  écran ou un composant — il nomme le fichier fautif. Le contrôle précédent
  ne surveillait que `db.users` : **une assurance donnée sans contrôle
  général n'en était pas une.**
- **Toute liste passe par un filtre d'espace** : boutiques →
  `boutiquesVisibles` ; personnes → `utilisateursDeLEspace` ; lignes
  (ventes, proformas…) → `filtreEspaceAffichage` ou la boutique regardée.
  ⚠ La table des comptes n'est PAS cloisonnée par le serveur (un appareil
  neuf doit retrouver son compte) : pour les personnes, le filtre de
  l'application est la SEULE barrière, pour tous les rôles. Le banc compte
  les lectures brutes de `db.users` fichier par fichier ; une de plus fait
  tomber le contrôle. Quatre défauts de ce genre ont été trouvés par Timo
  (Paramètres/Utilisateurs le 29/08, proformas et Salaires le 05/09, Équipe le 09/09) —
  l'impact argent du dernier a été vérifié sur la vraie base : 0 ligne.
- **L'espace du compte prime sur le réglage** : un admin placé dans la
  formation ne voit jamais les chiffres réels. **Ce qu'on crée naît dans
  l'espace qu'on regarde** (plus de case « formation » à cocher).
- La caisse **« Chez le comptable » est réelle et n'a pas de jumelle** ; la
  caisse TERRAIN, elle, a sa jumelle de formation. Seul le contrôle
  d'unicité d'un nom de boutique regarde les deux espaces.
- **🚐 La caisse TERRAIN n'est pas une boutique** (capture Timo, 03/10/2026 :
  « pourquoi la caisse terrain est venue comme boutique ? » → « oui ») : elle
  reste rangée avec les boutiques dans la base, mais ⚙ Paramètres la sort du
  tableau (`boutiquesDuTableau`) et lui donne un cadre à part (`caissesTerrain`,
  `data-caisse-terrain`) avec seulement 📍 Infos reçu, 💼 Fonds de caisse,
  📱 Comptes mobiles et le préfixe ; « En faire un magasin », Suppr., loyer et
  logo la refusent DANS le geste (`MOTIF_TERRAIN`). Couleur grise d'office.
  **Depuis le 08/10/2026 elle s'affiche « 🏗 CHANTIER », depuis le 12/10/2026 « 🏗 DÉPÔT CHANTIER »** (`libelleCaisse`) :
  voir § « 🏗 LA CAISSE CHANTIER ». Son NOM dans la base reste « TERRAIN ».
- La dérogation `'tous'` doit apparaître dans **chaque** politique
  `espace_cloisonnement` côté Supabase.
- **L'application et le serveur doivent dire la même chose.** `api/sync-auth.js`
  et `voitLesDeuxEspaces()` sont un couple : on ne touche jamais l'un sans
  l'autre (un contrôle du banc vérifie leur accord). Tout geste réservé à un
  rôle le revérifie DANS le geste (`refuserSaufAdmin`, `refuserSaufRoles`,
  `refuserSaufAdminPrincipal`, `refuserSaufProprietaire`…), et le serveur
  applique la même règle par déclencheur (`supabase/securite-3` à `-18`).
- **Formation = VIOLET, réel = BLEU** ; la couleur suit l'espace regardé, via
  les variables `--color-sky-*` / `--color-blue-*` de `src/index.css` — jamais
  classe par classe. Vert, rouge, ambre ne changent pas (payé, refusé, attente).
- **🔒 Verrou d'inactivité** (09/09/2026) : après **20 min sans geste, PC
  comme téléphone** (19/10/2026 : « augmenter le temps de verrouillage aussi de
  10 à 20 min » ; la fermeture reste à 30 min. Avant : 11/09/2026 : « augmenter le temps de verrouillage de 3 à
  10 min » — c'était 3 sur PC et 6 sur téléphone ; le téléphone était
  volontairement PLUS tolérant, le laisser à 6 l'aurait rendu plus strict),
  une fenêtre couvre l'écran et demande le mot de
  passe du compte (vérifié sur l'appareil, fiche actuelle) ; 5 erreurs ferment la
  session ; le verrou survit au F5 (la session rouvre verrouillée, jamais
  déverrouillée seule). **À 30 min sans geste, verrouillée ou non, la
  session se ferme** (`doitDeconnecter`, PC et téléphone ; Timo : « ne pas
  laisser indéfiniment la session verrouillée »), et une session plus
  vieille que ça ne se restaure pas après F5. **La fermeture des 30 min se VOIT
  tout de suite** (11/09/2026, Timo : « cette page survit toujours et dès que je
  rentre le mot de passe, c'est maintenant la page d'accueil qui revient ») : on
  n'attend pas le réseau pour retirer la fenêtre, **un mot de passe ne ressuscite
  jamais une session expirée** (message « Session expirée : 30 minutes sans
  activité »), et **un déverrouillage réussi remet le compteur à zéro**.
  Règle pure `lib/verrou.js`, fenêtre
  `components/EcranVerrou.jsx` — un FRÈRE du cadre de l'application, jamais
  un enfant ; **aucun `filter: blur` sur l'application derrière** (le
  09/09/2026 : « le mot de passe ne s'écrit pas », redessin de tout l'écran
  à chaque lettre sur un PC modeste).
  Barre du haut (ordinateur) : un bouton « Verrouiller » **sans cadenas**, à
  la place de « En ligne / version / nom » (la barre latérale les garde) ;
  téléphone : juste un 🔐 sur la ligne du titre. **La fenêtre de verrou
  garde sa petite carte** (pas le logo ni le bandeau de la connexion), posée
  sur **le fond de la connexion, avec ses bulles** : UNE règle,
  `decorAccueil` / `FondAccueil` / `Bulles` (screens/Connexion.jsx). **La
  couleur et la transparence de la carte de verrou se règlent à part**
  (⚙ Paramètres → 🔒 Fenêtre de verrouillage, `verrou_couleur_carte` /
  `verrou_opacite_carte`, règles pures dans lib/verrou.js) ; carte sombre →
  texte clair, **mais le champ garde texte et curseur sombres** (sinon blanc
  sur blanc : « le mot de passe ne s'écrit pas », 09/09/2026). **Le bouton
  « Se déconnecter » est REMPLI en rouge pâle** (capture Timo, 12/09/2026 :
  « il n'est pas pré-rempli… pour certaines couleurs de fond il devient
  invisible… rouge pâle signifiant le petit danger »), quelle que soit la
  carte. **Session sécurisée tombée = la même fenêtre de verrou**
  (« permission denied » à la lecture → `marquerSessionPerdue`, message en
  français, `sync.sessionPerdue`) : le mot de passe déverrouille ET rouvre
  la session (`synchroniserAuth`), sans réseau on déverrouille quand même.
  Plus jamais « déconnectez-vous et reconnectez-vous ». **Jamais de verrou
  par surprise** : une bande orange « Rétablir » en haut, sinon le verrou
  d'inactivité s'en charge ; la session est renouvelée au réveil de
  l'appareil et 10 min avant expiration (`expireBientot`).
- **👆 L'EMPREINTE OUVRE LE VERROU — niveau 1** (16/09/2026 : « sur téléphone,
  est-il possible d'ajouter l'authentification par empreinte digitale ? » →
  « lance le niveau 1 sur le verrou »). Règles pures `lib/empreinte.js` (sans
  import) ; **`src/empreinte.js` est le SEUL à toucher `navigator.credentials`
  / `PublicKeyCredential`**, comme `src/push.js` pour les notifications — le
  banc l'impose.
  - **L'application ne LIT JAMAIS une empreinte** : le téléphone compare tout
    seul et répond oui ou non. Ce qui est rangé sur la fiche (`empreintes`,
    une par appareil — **rien à coller**, comme `ordre_onglets`) est une CLÉ,
    jamais un doigt. `attestation: "none"` : on ne veut rien savoir de
    l'appareil. Phrase à dire à l'équipe : **il n'y a aucune empreinte à
    protéger chez nous, parce qu'il n'y en a aucune.**
  - ⚠ **NIVEAU 1 = une COMMODITÉ, pas un verrou** : la réponse du téléphone
    est crue sur parole, notre serveur ne vérifie rien. **Ne jamais écrire
    « sécurisé » à son sujet.** Le niveau 2 (signature vérifiée côté Vercel)
    garde ces deux fonctions telles quelles et ajoute la vérification.
  - **Elle n'ouvre QUE le verrou d'INACTIVITÉ** (`empreinteOuvreCeVerrou`,
    revérifié DANS le geste) : à 30 min la session est finie (le mot de passe
    non plus ne la ressuscite pas) ; une session sécurisée tombée a besoin du
    VRAI mot de passe, qui ROUVRE la session (`synchroniserAuth`).
  - **L'empreinte EST le chemin principal une fois posée** (16/09/2026, deux
    captures : « tant que la personne a activé les empreintes, on ne devrait
    plus lui poser la question de taper avant que les empreintes ne s'ouvrent…
    ça devrait venir automatiquement dès qu'on rentre ou qu'on rouvre
    l'application. Sauf s'il annule, ça revient sur mot de passe
    normalement ») : **elle est tentée TOUTE SEULE à l'ouverture de la
    fenêtre, UNE fois** (`autoTente`, jamais deux — on ne harcèle personne).
    ⚠ **MAIS LES DEUX PORTES SE VOIENT ENSEMBLE** (capture Timo d'une autre
    application, le même jour : « tu vois cet exemple… empreinte ET
    possibilité de taper le mot de passe aussi ») : une version avait CACHÉ le
    champ tant que l'empreinte menait — **retiré**. Clavier au-dessus, **rond
    de l'empreinte juste en dessous** (`IconeEmpreinte`, dessinée UNE fois
    dans ui.jsx comme le logo WhatsApp — jamais un emoji, flou et de travers
    sur un gros bouton). ⚠ **La règle du geste vaut pour
    l'ACTIVATION (`create`), pas pour l'OUVERTURE (`get`)** — mais l'essai
    automatique **n'est pas garanti** : certains navigateurs le refusent aussi.
    Refusé → **on ne dit RIEN** (la personne n'a rien demandé), le mot de passe
    se découvre, le bouton 👆 reste. **Le mot de passe ne disparaît jamais.**
    Un doigt non reconnu ne consomme **aucun** des 5 essais (un doigt mouillé
    n'est pas un mot de passe faux).
  - ⚠ **Le bouton d'ouverture n'attend PAS le téléphone** (capture Timo,
    16/09/2026, juste après le verrouillage : le bouton MANQUAIT, et
    n'apparaissait qu'après un F5) : il attendait `empreinteDisponible()`,
    la réponse à « as-tu un capteur ? », qui met parfois une seconde ou deux.
    **Une clé déjà posée sur cet appareil PROUVE que le capteur existe.**
    `dispo` ne sert plus qu'à proposer l'ACTIVATION là où il n'y a rien.
  - **L'activation vit DANS la fenêtre de verrou**, et nulle part ailleurs :
    **le vendeur n'a pas l'onglet ⚙ Paramètres**, et c'est là que la gêne est.
    Un BOUTON sous le champ ; le mot de passe tapé SERT de preuve — aucune
    question de plus. « Retirer l'empreinte de cet appareil » au même endroit.
    ⚠ **Et « Non merci » ferme la proposition POUR DE BON** (capture Timo,
    16/09/2026 : « même si la personne ne veut pas les empreintes, le message
    est toujours là tant que ce n'est pas activé ») : le refus vit dans le
    navigateur (`CLE_REFUS` = `bmi_empreinte_non`), sur CET appareil — donc
    refuser sur le téléphone ne refuse pas sur le PC, et c'est voulu (la clé
    aussi est par appareil).
    **Une proposition qu'on ne peut pas refuser n'est pas une proposition.**
    ⚠⚠ **ET ELLE DOIT SE VOIR** (capture Timo, 17/09/2026, sur son PC :
    « pourquoi le bouton est-il persistant… et on ne peut pas décliner ? ») :
    « Non merci » ÉTAIT là, mais en 11 px souligné au bout d'un paragraphe —
    il ressemblait à la fin de la phrase, pas à un choix. **DEUX VRAIS
    BOUTONS, côte à côte, même hauteur.** Un refus qu'on ne voit pas ne vaut
    pas mieux qu'un refus absent.
  - ⚠ **LE DIAGNOSTIC DU VERROU NE S'AFFICHE PLUS** (capture Timo,
    16/09/2026 : « le champ du message rouge sous la ligne du mot de passe…
    je n'aime plus voir ça ») : le texte du 09/09 (« Le champ n'a pas le
    clavier — au-dessus : input.w-full… ») était écrit pour le DÉPANNAGE et
    s'affichait chez lui. Il part dans la console (`journalDiag`). **Le FILET
    reste entier** — focus repris à tout clic et à toute touche : c'est lui
    qui soigne « le curseur ne clignote pas », pas le message.
  - ⚠⚠ **LES DEUX FAUTES DE LA PREMIÈRE VERSION** (16/09/2026, Timo : « je
    pense que le fonctionnement n'a pas réussi… il faut te documenter » — la
    2.101.240 ne marchait PAS sur son téléphone) :
    **(1) LE GESTE DOIT ÊTRE ENCORE CHAUD.** Le capteur n'obéit qu'à un clic
    RÉCENT (« transient user activation »), et **un `await` posé avant l'appel
    consomme ce droit**. La version fautive vérifiait le mot de passe (calcul
    long) PUIS touchait le capteur : refus systématique. **L'ordre est
    maintenant : capteur d'ABORD, dans le clic, sans un seul `await` devant ;
    le mot de passe — déjà tapé dans la case — est vérifié APRÈS** et reste la
    preuve (faux → la clé est jetée, rien n'est rangé). D'où un **BOUTON**
    « 👆 Activer l'empreinte sur cet appareil », jamais une case à cocher : le
    clic lui-même est ce qui donne le droit. Le banc le MESURE (découpe le
    corps du geste, vérifie l'ordre et l'absence d'`await`) — et le contrôle a
    été éprouvé en remettant la faute exprès : il tombe.
    **(2) LES ERREURS ÉTAIENT AVALÉES** (`catch { return "" }`) : rien ne se
    passait, personne ne pouvait comprendre. Le capteur dit TOUJOURS pourquoi,
    en un nom (`NotAllowedError`, `NotSupportedError`, `InvalidStateError`…) ;
    `MOTIF_EMPREINTE` / `motifEmpreinte` (lib/empreinte.js) le traduit, l'écran
    l'affiche. ⚠ Seules `idAppareil` et `empreinteDisponible` ont le droit de
    retomber en silence (navigation privée, téléphone sans capteur).
  - ⚠ **Un téléphone dit oui à TOUTES les empreintes qu'il connaît** : on ne
    peut pas savoir de quel doigt il s'agit. Règle à l'équipe, pas un défaut à
    corriger : le téléphone de travail ne porte que votre doigt. Et l'id de
    l'appareil vit dans le navigateur (`bmi_appareil`) : vider les données du
    site le perd, la personne réactive — seul dégât possible.
- L'étiquette de connexion (espace, rôle, principal, boutique, pouvoirs
  retirés) n'est réécrite **qu'à la connexion** : tout changement de règle
  prend effet à la prochaine reconnexion de chacun — à dire à Timo.

### Les rôles (décisions du 04/09/2026, appliquées côté serveur)
- Admin seul : supprimer vente / dette / dépense / article / compte ; prix
  d'achat, prix de vente, quantité initiale ; ~~retours sous garantie~~
  (**gérant + admin depuis le 14/09/2026** : « ouvre le retour sous garantie
  au gérant » — `ROLES_RETOUR_GARANTIE`, serveur `securite-17` ; statuer sur
  le défectueux, renvoyé / rebut, reste admin) ; agents commerciaux ; bloquer un compte et les champs de gestion d'un employé ;
  la fiche d'un chantier (adresse, garantie, délai, entretien, cadeau,
  photo supprimée, compte lié, frais, primes, lien PV, réception forcée,
  avenant) ; catégories de prospects, boutiques, groupes.
- Admin PRINCIPAL seul (« moi seul ») : mot de passe d'un autre compte,
  transfert du rôle, **changer le rôle d'un compte** (🎭 Rôle dans 👥
  Utilisateurs, 09/09/2026 ; jamais un client, jamais sa propre fiche ; la
  boutique suit le rôle ; effet à la prochaine connexion ; `securite-9`),
  bascule réel ↔ formation, plan de règlement, signature
  du contrat en boutique, écran de connexion, cachet, suppression d'une
  boutique avec ses données, restauration d'une sauvegarde, corbeille.
- Magasinier + gérant + admin : articles, entrées, ajustements, transferts,
  inventaire, bons. **Vendeur + gérant + admin : clôture de caisse**
  (09/09/2026, « comment la clôture peut être impossible à un vendeur ? » —
  le « gérant + admin » du 04/09 était un malentendu ; `securite-11`).
  Gérant + admin : fournisseurs.
  **Le vendeur n'a ni l'onglet 📤 Dépenses ni 🔁 Transfert.** Dépenses :
  retiré le 15/09/2026 (« le vendeur en boutique clôture juste la caisse, il
  ne fait jamais le versement ni dépense ; ici c'est le gérant aussi qui
  vend ») — il garde 🔒 Caisse, la clôture reste son geste. Transfert
  (09/09/2026 : il ne peut
  pas valider, l'onglet est parti ; le gérant le garde).
- **🗂 L'ASSISTANT(E) DE DIRECTION** (01/11/2026 ; « A a oui, B b, Cb »,
  « D a », puis « Salaire prendre B a pour le moment… on peut l'ouvrir un
  jour… Assistant de direction peut être un homme… tenir compte si c'est
  masculin ou féminin sur la fiche » → « Lance »). UN rôle dans la base,
  `assistant_direction` ; **le MOT suit le sexe de la fiche**
  (`libelleAssistantDirection`, lib/civilite.js : « Assistant de direction »
  H, « Assistante de direction » F, « Assistant(e) de direction » sans sexe) —
  tout écran qui nomme le rôle d'une PERSONNE passe par `libelleRoleEmploye(u)`
  (lib/comptesClients.js), jamais `LIBELLE_ROLE_EMPLOYE[u.role]`. Salarié(e)
  (`SALARIES`), sans boutique (toutes les boutiques de son espace, le mur
  inchangé). **Il / elle REGARDE** : 📊 Tableau de bord, 💰 Ventes (+ 📋
  Inventaire, `ROLES_INVENTAIRE`), 📥 Commandes reçues, 📋 Tous les devis (voit
  tout), 🧾 Dettes, 👤 Clients, 🔒 Caisse, 📦 Stocks, 🚚 Fournisseurs,
  📤 Dépenses, 🏠 Clients installés (voit tout) ; **« D a » : ne sort JAMAIS
  d'argent** — garde dans `save()` (App.jsx, APRÈS le report d'un état périmé) :
  `tablesInterditesAssistant` (lib/assistantDirection.js) n'accepte que
  `messages`, `rendez_vous`, `users`, `audits`, `paie` ; tout autre changement
  → « 🔒 … lecture seule ». **Il / elle AGIT** : **« A a »** ✅ Tâches →
  « 📋 Tâches confiées aux gérants » (`components/TachesConfiees.jsx` :
  donner — aux GÉRANTS actifs de l'espace seulement, `critiqueTacheAssistant` —,
  valider, rouvrir avec motif ; `par_id` posé ; avis WhatsApp `tache_assignee`
  / `tache_validee` comme partout) ; 📅 Rendez-vous ; 💬 Messages ; **« C b »**
  📲 WhatsApp comme les autres salariés (rien à coller : la base exclut
  seulement client et comptable). **« B a »** : PAS la paie des autres (pas de
  💵 Salaires) — « on peut l'ouvrir un jour », ne pas l'ouvrir sans sa demande ;
  ~~B b~~ proposé puis retiré. **Le gérant a désormais ✅ Mes tâches**
  (il n'existait pas chez lui : une tâche ne s'affichait nulle part).
  Notifications : les avis « pour information » des boutiques (transfert de
  stock, demande de transfert, ravitaillement, stock au seuil, clôture
  dépassée) et la tournée du matin (caisse non clôturée, dettes 30 j, devis à
  relancer) — `idsAssistants` (lib/espace.js) ; **jamais** ce qui attend une
  décision de l'administrateur (dépense à valider, remise à autoriser).
  « Tâche terminée, à valider » (écran 👑 Équipe) se replie sur ✅ Tâches
  (`REPLIS_ECRAN.equipe`). ⚠ LE COUPLE : **`securite-48`** — `a_pouvoir_taches()`
  + `assistant_direction` (= `ROLES_TACHES`), et un déclencheur
  `assistant_direction_lecture_seule` qui REFUSE (42501) toute écriture de ce
  rôle sur 15 tables (= `TABLES` moins les 5 permises — le banc compare les
  deux listes). Bancs : `tester-comptes` (+13, éprouvé : sans le script huit
  tombent), `verifier-cloisonnement` (+17, l'onglet RENDU ; éprouvé) ; contrôles
  RETOURNÉS : ROLES_TACHES ×2, ROLES_CHANGEABLES, 📤 Dépenses ×6, primes reçues,
  le libellé de 💵 Salaires et des attestations. Guide
  `guide-assistant-direction`, chapitres 2 et 15 à jour.
  **`securite-48` collé par Timo le 01/11/2026 (`true | true | true`).**
- **👷 LE CHEF DES TECHNICIENS = un TECHNICIEN BMI coché ⭐ chef d'équipe**
  (17/09/2026 : « ouvre le rôle technicien BMI »). Le chef des techniciens est
  un SALARIÉ : le seul rôle qui lui convienne est « technicien BMI » — le
  technicien à commission n'est pas sur la paie (`SALARIES`), et administrateur
  diminué donne un vrai admin côté base. Or ce rôle ne pouvait même PAS être
  nommé chef (le bouton n'existait que pour commercial et technicien) et
  n'avait ni 👑 Équipe ni ✅ Mes tâches : un chef qui ne peut ni suivre ses
  hommes ni leur donner du travail. Ouverts d'un coup : la case à la création,
  le bouton « Nommer chef », l'étoile ⭐ sur sa pastille, `taches` et `equipe`
  dans `ONGLETS_ROLE` (👑 Mon équipe ne s'affiche que s'il EST chef, comme pour
  le commercial et le technicien), et les trois pouvoirs d'un chef —
  `act_taches`, `act_commission`, `act_reaffecter` — LISTÉS pour ce rôle dans
  `ACTIONS_POUVOIR`. ⚠ **Un pouvoir non listé n'est pas un pouvoir absent** :
  `aDroit` dit oui par défaut à tout ce qui n'est pas dans `droits_off` — non
  listé, il s'appliquait quand même et l'administrateur ne pouvait pas le
  retirer. **Nommer un chef reste le geste de l'administrateur**
  (`refuserSaufAdmin` ; `chef_equipe` est déjà dans la liste « gestion » du
  serveur, rien de plus à coller de ce côté). ⚠ **LE COUPLE** : `ROLES_TACHES`
  (lib/calculs.js) et `a_pouvoir_taches()` (serveur, **`securite-21`**) doivent
  nommer les MÊMES rôles — sinon le geste part, la base dit non, et tout le lot
  reste coincé dans la file d'attente. Le banc mesure les deux côtés et compare.
  **`securite-21` collé par Timo le 17/09/2026 (`true | true`).**
  Admin + resp. commercial : programmer une installation. Admin ou chef de
  CE chantier : marquer terminé. Admin ou son commercial (« laisser comme
  tel ») : supprimer un chantier, gestes sur un prospect. Réassigner un
  prospect : admin / resp. com / chef d'équipe avec le pouvoir.
- **👑 LE GÉRANT OUVRE MON ÉQUIPE ET PAIE LES COMMISSIONS** (05/11/2026, « par où
  le gérant peut revoir les primes d'apporteur externe ? » → « c… il ne fabrique
  pas ce qu'il faut payer, c'est calculé par l'application et lui il ne fait que
  payer »). `equipe` dans `ONGLETS_ROLE.gerant` et son menu ; `act_commission`
  LISTÉ pour lui (retirable dans 🔐 Pouvoirs) ; les trois paiements (commercial,
  chef d'équipe, apporteur externe) revérifient `act_commission` DANS le geste.
  Il n'assigne pas de tâches d'ici (✅ réservé à `ROLES_TACHES`) ; ↩ Annuler et
  🎖 Promouvoir restent à l'administrateur. Rien à coller (aucune règle serveur
  ne garde `commission_payee` ni `apporteur.payee`). Banc (+1, un RETOURNÉ).
  Chapitre 16 et guide du gérant.
- **Remise au-delà de 3 %** : admin seul (devis, vente, proforma, commande).
  **Les remises par article suivent la même limite** (10/09/2026 : « même
  sur la remise sur un article, au-delà de 3 % ça devrait refuser ») : une
  remise de ligne > 3 % du prix de la ligne = admin seul. **Remise sur un
  article ET remise générale = refusé pour tout le monde, admin compris**
  (« si la remise est offerte même sur un article, plus possible d'offrir
  une remise générale ») : l'une ou l'autre ; dans 💰 Ventes le champ de
  l'autre se grise. Règle pure `critiqueRemises` (calculs.js) ; serveur
  `securite-14` (ventes et proformas, seulement quand lignes ou remise
  changent — upsert relu). Le rabais du commercial n'est pas une remise
  (pris sur sa commission, plafonné à elle).
- Le comptable est en lecture seule, sauf SON geste : pointer un décaissement.

### 🔔 Notifications sur les appareils (13/09/2026)
- Timo : « Notification par défaut, pas besoin d'activer quelque chose dans
  l'app ; tant que tu l'utilises, tu auras des notifications » ; sur le
  contenu : **« Lance avec la liste A telle quelle comme message, et B
  aussi telle quelle, à titre informatif dans les notifications »** — et
  avant : « ce qui est informatif reste juste informatif, rien dans
  Messages ». Détail, tableau complet et mise en service :
  `docs/etat-notifications-push.md`.
- **Liste A = UNE règle** : chaque nouveau message de 💬 Messages est une
  notification pour son destinataire (`envoisMessages`). **Liste B = « pour
  information », JAMAIS écrit dans 💬 Messages** (`infosDepuisDiff`) :
  ravitaillement, transfert, commande à valider, prime à payer, devis
  proposé au client, tâches, pointage du comptable, article qui PASSE au
  seuil, clôture dépassée ; et la **tournée du matin** (`lib/rappels.js`,
  serveur `api/rappels-du-matin.js`, Vercel cron 7 h) : caisse d'hier non
  clôturée, dette qui passe les 30 jours, devis qui atteint 15 jours.
- **UN seul chemin** : `envoisDepuisSave(prev, final, profile)` dans le
  `save()` de App.jsx — aucun écran n'envoie de notification (le banc
  l'interdit) ; `Notification.` / `pushManager` n'existent que dans
  `src/push.js` (+ `public/push-sw.js`). **L'auteur d'un geste n'est jamais
  prévenu de son propre geste.** **Le mur** : les destinataires viennent
  des briques de `lib/espace.js` (`idsDeLaBoutique`, `idsParRole`,
  `idsAdmins`, `personnesDeLEspace`) — jamais un `db.users.filter` maison ;
  l'admin principal reçoit les deux espaces, la formation marquée 🎓.
- **`estCompteFormation` vit dans `lib/espace.js`** (sans import, lu par le
  serveur) et calculs.js la réexporte ; la chaîne lisible par Node
  (`rappels → cloture → versements / validationDepenses → core → constants`,
  `comptesClients`, `espace`) écrit ses imports **avec `.js`** — le banc
  l'importe sans bundler, comme Vercel. **Les règles « dette en retard 30 j »
  et « devis à relancer 15 j » vivent dans lib/rappels.js**, les écrans
  Dettes et Tous les devis les importent.
- **La permission se demande AU CLIC de connexion** (geste utilisateur,
  exigé par iPhone et Chrome), une fois par appareil ; l'appareil est
  rattaché à la personne à la connexion et au retour (F5), **détaché à la
  déconnexion AVANT la fin de session** (téléphone partagé). Refus → rappel
  discret dans ⚙ Paramètres, rien d'autre. File d'envoi dans localStorage
  (24 h), repart au retour du réseau. Un clic ouvre l'écran visé seulement
  s'il est un onglet du rôle.
- **🔔 UNE NOTIFICATION MÈNE À SA SOURCE** (16/10/2026, Timo : « les
  notifications sont juste à titre informatif… elles ne conduisent pas à la
  source » → « les deux, lance »). Règle pure `lib/cibleNotification.js` (sans
  import, lue par le serveur) : chaque envoi porte sa **`cible`** (`boutique`,
  `ligne`, `conv`, `membre` — textes courts, rien de secret ; `fabriquerEnvoi`
  et `nettoyerEnvoi` la gardent) et le serveur ajoute **`pour`** (une
  notification par destinataire). **« a »** : un écran que le rôle n'a pas se
  replie (`REPLIS_ECRAN` : 📦 Stocks → 🚚 Ravitaillement pour le vendeur,
  ✅ Mes tâches → 👑 Mon équipe pour l'administrateur) ; le clic n'ouvre qu'un
  onglet AFFICHÉ (pouvoirs compris, `ongletsAffichesRef`, App.jsx). **« b »** :
  App.jsx passe `cible` aux écrans ; `components/cibleEcran.js`
  (`useCible`, `useCibleBoutique` — la boutique visée et retenue, **jamais un
  employé rattaché déplacé hors de SA boutique**, `boutiqueDeLaCible`) ;
  💬 ouvre la conversation si elle est dans MES listes, 📲 jamais une grisée,
  👑 les tâches d'un membre DE MON équipe ; la ligne : `allerALaLigne` (ui.jsx —
  la ligne VISIBLE `data-ligne`, attendue 4 s, cadre ambre 2,5 s, jamais la
  copie d'un écran en veille ; introuvable → rien ne bouge). ⚠ La cible ne
  fait que DEMANDER : chaque écran revérifie le mur. **Application fermée** :
  l'adresse `?ecran=…&cible=…&pour=…` est lue UNE fois au démarrage et
  NETTOYÉE, la demande attend la connexion (session expirée → on se
  reconnecte, puis on arrive sur la ligne) ; une cible écrite pour quelqu'un
  d'autre (téléphone partagé) ne mène qu'à l'onglet. **Déconnecté** (bouton ou
  30 min) : l'appareil est détaché, rien n'arrive. ⚠ Un NOUVEL envoi porte sa
  cible : le banc compte `ecran:` et `cible:` dans notifications.js, et exige
  une cible sur chaque envoi produit. Rien à coller. Bancs
  `tester-notifications` (+14), `verifier-ecran-qui-se-montre` (+6, Chromium),
  éprouvés ; deux contrôles RETOURNÉS dans chacun. Chapitres 1, 8, 9, 20.
- **📍 UN MESSAGE AUTOMATIQUE MÈNE OÙ L'ON AGIT** (03/11/2026, capture Timo :
  « ⏳ Dépense à valider » ouvrait 💬 Messages → « a+b »). Un message que
  l'application écrit toute seule porte **`vers`** = { ecran, boutique, ligne }
  (`versEcran` / `versDuMessage`, lib/cibleNotification.js) ; `envoiPourMessage`
  y mène, la conversation reste en repli (`ecranOuConversation`, App.jsx : un
  écran que la personne n'a pas → 💬 Messages). Un message TAPÉ n'en porte pas.
  Posé sur 20 messages + 6 : dépense à valider / validée / rejetée → 📤 Dépenses
  (sa ligne, `data-ligne` sur le cadre du DG) ; versement à valider → 🔒 Caisse
  (DG) ou 🧾 Chez le comptable ; versement rejeté et sortie de caisse signalée →
  🔒 Caisse ; devis rejeté / modification demandée / réponses du client sur un
  devis corrigé → 📋 Tous les devis ; BMI demande de modifier, cadeau, date
  d'installation, part du parrain → 🏠 Mon espace (client) ; brouillon confié /
  préparé pour vous / taux fixé → 📐 → 📝 Mes brouillons (`useCible` dans
  dimensionnement/index.jsx) ; brouillon envoyé → 📋 Tous les devis ; nouveau
  client → 👥 Utilisateurs ; commission payée / annulée → 💵 Ma commission ;
  prime d'installation → 💰 Primes reçues ou 💵 Ma commission ; demande de prime
  annulée → 💰 Primes remises ; affectation → 🏠 Clients installés ; outil sorti
  / perdu → 🧰 ; avance remboursée, retenue d'outil → 💵 Mon salaire. **Un
  NOUVEAU message automatique porte son `vers`.** « 🔁 Demande de transfert »
  vers 📦 Stocks était juste (le panneau y est aussi). ⚠ Les messages d'AVANT
  gardent la conversation. Rien à coller. Banc `tester-notifications` (+8, deux
  RETOURNÉS), éprouvé ; deux contrôles RETOURNÉS dans `verifier-cloisonnement`.
  Chapitres 1, 17, 20.
- **Rien de secret dans l'application** : clé publique `CLE_PUBLIQUE_PUSH`
  (constants.js) ; clé privée = variable Vercel `VAPID_PRIVATE_KEY`
  uniquement ; la tournée exige `CRON_SECRET`. Table `abonnements_push` sans
  aucune politique (service_role seul). **En service depuis le 14/09/2026**
  (réglages faits par Timo, test réel sur Android réussi, 7 h validé).

### L'ordre des onglets (12/09/2026)
- « Un système de déplacement des onglets par la préférence de chaque
  utilisateur… ramener l'onglet caisse juste après vente, librement, dans son
  espace à lui seul » — et sur le geste : **« pas de ligne "ordre des
  onglets"… appui long et on déplace, tout court »**. Pas de fenêtre, pas de
  flèches, pas de réglage : on tient l'onglet un demi-seconde sans bouger
  (il vibre et se soulève), on le glisse, on relâche. Un doigt qui part tout
  de suite fait défiler comme avant ; un clic reste un clic.
- **Le rôle décide QUELS onglets, la personne décide de l'ORDRE** : règle
  pure `lib/ordreOnglets.js` (`appliquerOrdre` : un id inconnu est ignoré,
  un onglet non cité va à la fin dans l'ordre du rôle), appliquée APRÈS le
  filtre des pouvoirs. L'ordre vit dans **la fiche de la personne**
  (`ordre_onglets`, comme ses brouillons de devis) : il suit ses appareils
  et ne change rien pour les autres ; rien à coller dans Supabase (la fiche
  accepte déjà un champ personnel). L'écriture ne part que si l'ordre change
  (`ordreApres`), sans ligne de journal.
- **L'onglet OUVERT est toujours visible dans la barre** (15/09/2026, capture
  Timo : « quand tu te reconnectes, le dernier onglet est mémorisé, l'écran
  affiche ses données, mais les onglets eux-mêmes sont restés sur les premiers
  — tableau de bord, rentabilité… » ; « j'avais déjà soulevé le problème ») :
  au montage et à chaque changement d'onglet, `OngletsDeplacables` ramène SA
  barre sur l'onglet actif s'il est hors du cadre. ⚠ **On fait défiler la
  BARRE, jamais la page** : pas de `scrollIntoView`, qui entraînerait tout
  l'écran. Rien ne bouge si l'onglet est déjà visible, ni pendant un
  déplacement. Mesuré dans Chromium (barre étroite, dernier onglet ouvert).
- Composant unique `components/OngletsDeplacables.jsx` pour la barre
  latérale (verticale) et la barre du téléphone (horizontale). Pièges
  réglés : le `touchmove` est avalé en écouteur NON passif pendant le
  déplacement seulement (React pose les siens passifs, le doigt ferait
  défiler la page) ; le clic qui suit un déplacement est avalé ; pas de menu
  contextuel sur l'appui long. **Le geste est MESURÉ dans un vrai
  navigateur** (`verifier-onglets-deplacables`, Chromium : souris ET doigt,
  l'exemple exact de Timo — Caisse juste après Ventes).

### 🔲 LA PAGE D'ICÔNES — PLUS DE BARRE D'ONGLETS (06/11/2026, « A2, B1, C1 », « 1 », « centraliser comme Odoo », « reprendre l'image de fond de session verrouillée »)
- Après des captures d'Odoo envoyées par Timo : **chaque onglet devient une
  ICÔNE** (« A2 » — pas de familles), **le logo BMI en haut à gauche ramène à la
  page d'icônes** (« B1 » — pas au tableau de bord : une vendeuse ne l'a pas),
  **téléphone ET ordinateur** (« C1 »), **l'icône seule sur un fond pâle**
  (« 1 » — pas de carré blanc), **regroupées au centre sur ordinateur** (6 par
  ligne, 640 px ; 4 par ligne sur téléphone), posées sur **le fond de la fenêtre
  de verrou** (`fondAccueil`, Connexion.jsx — la règle du décor, FondAccueil la
  lit aussi ; voile sombre dans l'image ; les étoiles ne sont pas reprises).
- `ACCUEIL` = "accueil" (lib/pageIcones.js) : l'état de départ et la CONNEXION
  ouvrent la page d'icônes ; un F5 retrouve l'écran où l'on était (`tabDeDepart`
  accepte `accueil`) ; un clic de notification ouvre l'écran directement ; la
  touche retour d'Android revient à l'écran d'avant (les icônes depuis un écran
  ouvert d'elles). En période de sortie (« 📄 Mon attestation »), pas d'icônes.
- `components/PageIcones.jsx` passe par `OngletsDeplacables sens="grille"`
  (`indexDeposeGrille`, lib/ordreOnglets.js : l'ordre de LECTURE) — le même ordre
  qu'avant (`ordre_onglets`), l'appui long déplace une icône. **Le chiffre rouge
  vient du libellé** : `decomposerLibelle` (« 💬 Messages (3) » → icône, nom,
  3) ; les libellés sont tous des TEXTES (Tous les devis, Commandes, Clients
  installés étaient des pastilles JSX). Couleur pâle par métier (`couleurIcone`,
  ni rouge ni violet). « Dimensionnement » se coupe à un trait d'union propre.
- **L'en-tête est UNIQUE** (téléphone et ordinateur) : logo (→ icônes), nom,
  version, 🎓 Formation, 💬 +N ; ordinateur : heure du serveur (`HeureServeur
  sombre`), « Verrouiller », date ; téléphone : 🔐 ; deuxième ligne : 🔍, En
  ligne, Synchroniser, boutique, Se déconnecter. Sous lui, le nom de l'écran
  ouvert et « ← Accueil ». **La barre latérale et la barre d'onglets du
  téléphone sont RETIRÉES**, `BadgeSync` aussi. Le prix, dit à Timo avant : deux
  gestes (logo puis icône) pour passer d'un écran à un autre.
- Rien à coller. Bancs : `verifier-onglets-deplacables` (+8, la grille JOUÉE
  dans Chromium avec le vrai CSS : 4 / 6 par ligne, pastille, toucher, appui
  long qui prend la place sous le doigt, centrage), éprouvé (lecture 1D, grille
  étalée) ; `verifier-cloisonnement` (+4, dont l'arrivée sur les icônes,
  éprouvé) ; six contrôles RETOURNÉS (deux barres → une grille, rappel de la
  formation, BadgeSync, cadre sans `lg:flex`, heure du serveur, le fond sorti en
  `fondAccueil`). Chapitres 1 et 25 et le guide administrateur à jour.

### 🧭 L'AFFICHAGE AU CHOIX : BARRE D'ONGLETS OU PAGE D'ICÔNES (06/11/2026, « je préfère que ça soit un choix pour les utilisateurs » → « 1b, 2b »)
- RETOURNE en partie le § précédent : la barre latérale (ordinateur) et la
  barre d'onglets du téléphone REVIENNENT, au choix de chacun. **« 1b » : la
  BARRE D'ONGLETS d'office** — la première interface, telle quelle
  (`BadgeSync`, `<aside>`, `OngletsDeplacables` vertical / horizontal) ; la
  connexion ouvre l'écran habituel du rôle (`ongletParDefaut`), pas les
  icônes, et en barre la page d'icônes n'existe pas (`tab === ACCUEIL` →
  l'écran habituel). Règle pure dans `lib/pageIcones.js` : `interfaceDe(fiche)`
  = fixé par l'administrateur, sinon le choix de la personne (`interface`, sur
  SA fiche, comme `ordre_onglets` — rien à coller), sinon « barre ».
- Bouton **« 🧭 Affichage »** dans l'en-tête des DEUX affichages (téléphone :
  deuxième ligne ; ordinateur en barre : la barre blanche du haut), pour TOUS
  les rôles (le vendeur n'a pas ⚙ Paramètres) ; revérifié sur la fiche
  FRAÎCHE (`critiqueChoixInterface`). Le même ordre d'onglets dans les deux.
- **« 2b » : l'administrateur FIXE l'affichage** d'une personne (employé OU
  client) : 👥 → ⋯ Gérer → **🧭 Affichage** (barre / icônes / « 🔓 Laisser la
  personne choisir » ; `interface_imposee`, `refuserSaufAdmin`), jamais sur sa
  propre fiche ; fixé, le 🧭 de la personne le lui dit.
- ⚠ LE COUPLE : **`securite-50`** (reprend securite-39 en entier) — changer
  `interface_imposee` = administrateur, client compris (avant « les fiches des
  clients s'arrêtent là ») ; `interface` reste libre. Banc `tester-comptes`
  (+9, éprouvé : sans la règle, quatre tombent). **Collé par Timo le 06/11/2026 (`true | true | true | true | true | true`).**
- ⚠ **Le fond de la page d'icônes = celui du VERROU, pour de bon** (Timo, le
  même jour : « fond des onglets bleu… j'avais dit de reprendre le fond
  d'écran de la page de session verrouillée ») : le verrou pose son image dès
  qu'elle existe (`pleinEcran: !!accueilImage`) ; App.jsx lisait le décor brut
  (`pleinEcran` = seulement si « image étendue » cochée) et retombait sur le
  dégradé bleu. Même ligne désormais (`decorIcones`).
- **📲 → le VRAI logo de WhatsApp** (le même jour) : tuile VERTE (#25D366),
  logo blanc (`IconeWhatsApp couleur`), et dans les deux barres d'onglets
  (`LibelleOnglet`, PageIcones.jsx, écrit une fois). Banc (+2, un RETOURNÉ).
- Bancs `verifier-cloisonnement` (+3, six RETOURNÉS : les deux barres, le
  BadgeSync, `lg:flex` au choix, la connexion, ⋯ Gérer 29 / 14). Chapitres 1,
  2 et 25 et le guide administrateur à jour.

### 🌗 LE MODE CLAIR / SOMBRE (12/11/2026, « Aa, Ba, C clair, D oui laisse comme ça », après « le clair reprend le mode paramétré »)
- 🧭 Affichage demande d'abord « 🧭 Disposition » ou « 🌗 Couleurs » ; Couleurs = ☀️ Mode clair (d'office, « C » — l'application telle qu'elle est, avec les réglages de ⚙ Paramètres), 🌙 Mode sombre, 📱 Automatique (« B a », suit le téléphone / PC, `matchMedia`). Règle pure **`lib/modeSombre.js`** (sans import) ; champ `theme` sur SA fiche (comme `interface`, rien à coller). **« A a » : chacun choisit, l'administrateur ne le fixe PAS** — ne pas ajouter de `theme_impose` sans sa demande.
- **Comment** : UNE règle CSS (`src/index.css`, `html[data-theme="sombre"]` : `invert(1) hue-rotate(180deg) contrast(0.88)`) — aucune couleur d'écran repeinte (plus de 2 000). Les photos (img, vidéo, canvas) et tout cadre **`data-garder-clair`** sont remis à l'endroit (filtre inverse, dans l'ordre inverse) : **le bandeau d'en-tête (`data-en-tete-unique` et celui du téléphone en barre) et la barre latérale bleue** (12/11/2026, capture Timo : « exclure le bandeau d'en haut… le logo est presque illisible »), la fenêtre de verrou, la colonne d'icônes (ordinateur et téléphone), l'aperçu avant impression (`portail-impression`), **la fenêtre « Nouvelle version disponible »** (`bmi-maj`, src/main.jsx — capture Timo du 12/11/2026, elle sortait à moitié retournée). **« D »** : sur la page d'icônes, la marque n'est pas posée (App.jsx, `surLaPageIcones`). À l'impression, aucun filtre ; les PDF (html2canvas, jsPDF) ne lisent pas le filtre : les documents restent clairs. ⚠ Le filtre est sur `<html>` : une fenêtre `fixed` reste à sa place (mesuré). ⚠ Un NOUVEAU cadre qui doit garder ses couleurs (fond réglé, photo de fond en CSS) porte `data-garder-clair`. ⚠ Limites dites à Timo : les boutons pleins deviennent pâles à texte foncé, les emojis s'assombrissent un peu ; quelques retouches possibles sur ses captures.
- Bancs : `verifier-champs` (+6, Chromium avec le vrai CSS : clair sans filtre, sombre retourné, photo et cadre gardés, pas de double retournement, `fixed` à sa place, impression sans filtre ; éprouvé), `verifier-cloisonnement` (+6 ; trois RETOURNÉS — la colonne d'icônes et le bandeau portent `data-garder-clair`, cinq dans App.jsx). Chapitres 1 et 2 à jour.

- ⚠⚠ **LE VRAI SOMBRE SUR TOUS LES ÉCRANS — PLUS AUCUN FILTRE** (14/11/2026, « Fais pareil pour les autres écrans en mode sombre » → « b, lance », tout d'un coup). RETOURNE le « Comment » ci-dessus : `invert + hue-rotate` est RETIRÉ. **`scripts/sombre-css.mjs`** (passe PostCSS branchée dans `vite.config.js`, `css.postcss.plugins`) réécrit chaque `var(--color-NOM)` du CSS construit en `var(--nf|nt|nl-NOM, var(--color-NOM))` selon le rôle de la propriété (**nf** fond, **nt** texte, **nl** trait) et ajoute la TABLE des couleurs de nuit sous `html[data-theme="sombre"]` (`@media screen`) : en clair la variable n'existe pas, donc RIEN ne change ; `[data-garder-clair]` remet la table à zéro (`initial`) ; en formation le bleu de nuit est violet (`EN_FORMATION`). `couleurDeNuit(role, nom)` : blanc → #111a2c, gris clairs → bleus nuit, textes foncés → clairs, pastels 50–400 → teinte sombre (mélange CALCULÉ dans le script, en hex — ni `color-mix` ni variable de famille : Tailwind ne livre que les variables employées, une pastille restait claire), textes 500+ → teinte 300 / 400 ; les boutons pleins (500+) gardent leur fond et leur texte blanc. `src/index.css` ne garde que ce que la table ne peut pas porter : fond de page #0b1220 (`.min-h-screen.bg-slate-100`), `color-scheme`, les couleurs de nuit de 📲 WhatsApp (classes à couleur entre crochets), `[data-fond-boutique]` (cadre aux couleurs d'une boutique, `--fond-bq`, ui.jsx), un chiffre écrit dans la couleur d'une boutique éclairci (`td[style*="color"]`), l'ombre remplacée par un trait, le texte d'un cadre gardé clair (`@layer base`). Le bloc du tableau de bord n'a plus de filtre ; **les caisses (DG, BANQUE…) sont sombres aussi**. ⚠ **Un fond clair écrit EN DUR** (style, `bg-[#…]`) ne suit pas la table : il porte `data-garder-clair` ou sa couleur de nuit s'écrit dans index.css. ⚠ Une classe Tailwind nouvelle en profite toute seule. ⚠ Regardé dans Chromium sur quinze écrans avec des données d'essai (Ventes, Dettes, Dépenses, Caisse, Stocks, Utilisateurs, Tous les devis, Paramètres, Tableau de bord, Clients, Mon équipe, Fournisseurs, Salaires, Messages, WhatsApp) ; PAS regardés : Dimensionnement, Clients installés, Prospects, Outillage, l'espace client, les fenêtres de question — retouches possibles sur ses captures. Rien à coller. Banc `verifier-champs` (39 ; quatre RETOURNÉS, éprouvé : sans la passe, quatre tombent). Chapitres 1 et 22.

### 📌 LA COLONNE D'ICÔNES — UN TROISIÈME AFFICHAGE (08/11/2026, « une 3e manière d'afficher… les icônes sur le côté » → quatre aperçus jetables → « oui avec le point rouge, lance »)
- `INTERFACE_COLONNE` = "colonne", « 📌 Colonne d'icônes » (`INTERFACES`, lib/pageIcones.js) : proposé par 🧭 Affichage ET par ⋯ Gérer → 🧭 Affichage (l'administrateur le fixe). Rien à coller : securite-50 ne regarde que QUI change `interface_imposee`, jamais la valeur.
- Il prend l'EN-TÊTE UNIQUE de la page d'icônes (`enTeteUnique`, App.jsx), sans page d'accueil (`tab === ACCUEIL` → l'écran habituel, comme en barre ; le logo y ramène). Les tuiles sont écrites UNE fois : `TuileIcone` (components/PageIcones.jsx, `petite` pour la colonne), `ColonneIcones` = `OngletsDeplacables sens="vertical"` (même ordre, appui long), l'écran ouvert encadré.
- **Ordinateur** : la colonne toujours ouverte à gauche (`data-colonne-icones`, w-24, `sticky top-0 h-screen`) ; ~~collée sous le nom de l'écran, `top-[49px]`~~ — **RETOURNÉ le 08/11/2026** (photo Timo : « la colonne d'icônes devrait croiser le bandeau d'en-tête juste en bas de la loupe de recherche ») : elle commence juste sous l'en-tête unique, et le nom de l'écran (`barreTitre`, écrit UNE fois dans App.jsx) est posé À SA DROITE (`data-droite-colonne`) ; en barre et en page d'icônes il reste en haut. Mesuré dans Chromium (colonne et nom à 92 px, nom à x = 96 ; collés en haut au défilement). Banc +1, éprouvé. **Téléphone** : repliée ; un bouton bleu **☰** (trois tirets — Timo a écarté la flèche au milieu, puis la flèche en haut, puis le chevron), en haut à gauche dans la ligne du nom de l'écran (`data-bouton-colonne`), avec un **point rouge** dès qu'un onglet porte un nombre (`aQuelqueChoseEnAttente`) ; ouverte, elle passe par-dessus l'écran assombri, ✕ à côté — **sous le bandeau d'en-tête, 72 px de large** (09/11/2026, photo Timo : « trop large… ne devrait pas monter sur le logo… sortir en bas du bandeau » : le bas de l'en-tête — `refEnTete`, `data-en-tete-unique` — est mesuré à l'ouverture, `ouvrirColonne` / `hautColonne` ; banc +2, dont 72 px mesurés dans Chromium sans débordement, éprouvé) ; elle se replie après le choix (`choisirDansLaColonne`), au toucher à côté, par ✕ et par la touche retour (`useRetour(colonneOuverte…)`, AVANT le `return` anticipé).
- Bancs : `verifier-onglets-deplacables` (+6, la colonne RENDUE dans Chromium avec le vrai CSS), `verifier-cloisonnement` (+2) ; éprouvés (colonne en grille, repli après le choix retiré) ; quatre contrôles RETOURNÉS (`enTeteUnique` ×2, trois `<aside>`, la taille du logo WhatsApp). Chapitres 1 et 2 à jour.

- **📌 LE BANDEAU D'EN-TÊTE RESTE EN HAUT AU DÉFILEMENT** (10/11/2026, « en affichage page d'icône ou colonne d'icône, fixer le bandeau d'en haut ») : `data-en-tete-unique` est `sticky top-0 z-30` ; sa hauteur est MESURÉE (`hautEnTete`, ResizeObserver, App.jsx — elle change avec la largeur) et le nom de l'écran (`barreTitre`, en page d'icônes et en colonne seulement) comme la colonne de l'ordinateur (`top` = hauteur, `height: calc(100vh - hauteur)`) se collent juste dessous. La barre d'onglets n'est pas touchée. Mesuré dans Chromium avec le vrai CSS (après 2000 px : bandeau à 0, nom et colonne à 92). Rien à coller. Banc `verifier-cloisonnement` (+1, deux RETOURNÉS), éprouvé (sticky retiré : il tombe).

### 🎨 LES DESSINS DES ICÔNES — CEUX DE L'IMAGE DE TIMO (08/11/2026, « reprendre exactement les icônes que je t'ai envoyées », « 1c », « 2b », puis « enlever le fond carré des icônes » → aperçus → « a »)
- Les 27 dessins sont DÉCOUPÉS au pixel dans son image « Bonjour TIMO » (fond rendu transparent, la pastille rouge du WhatsApp retirée) : `public/icones-onglets/<id>.png`. `imageIcone(id)` (lib/pageIcones.js) — un onglet absent de son image reprend un dessin voisin (`MEME_DESSIN` : mes contrats → contrats, mon salaire → salaires, nouvelle commande → ventes), sinon garde son emoji (Tâches, Ravitaillement, Transfert, primes, Ma commission, Argent reçu, Mes données, Créer un client, Mon espace). ⚠ Un dessin CHANGÉ se livre dans un NOUVEAU dossier (le navigateur garde l'ancien).
- **HD — « A » (08/11/2026, « les icônes en HD et 3D » → trois aperçus → « A »)** : les 27 dessins REDESSINÉS plus nets (agrandis, contour de transparence refait, netteté, couleurs un peu plus vives), 192 px, livrés sous **`public/icones-onglets-v2`** (l'ancien dossier retiré : le navigateur aurait gardé les petites images). Le relief « 3D » (option B) n'a PAS été retenu. ⚠ Dit à Timo : la vraie HD demande une image source plus grande (les découpes faisaient ~100 px) ; s'il l'envoie, nouveau dossier -v3.
- **« a » : AUCUN carré derrière** (ni carte blanche, ni carré pâle — `couleurIcone` ne commande plus rien à l'écran) : `DessinOnglet` (components/PageIcones.jsx, écrit UNE fois) dans la page d'icônes, la colonne et **la barre d'onglets à la taille de l'emoji, 20 px (« 1c »)** ; le nom en blanc, le chiffre rouge contre le dessin, le trait bleu sous « Bonjour ». **« 2b »** : le fond reste celui du verrou. ⚠ Dit à Timo : les dessins à traits bleu foncé (Contrats, Dettes, Historique…) se lisent moins bien sur le fond sombre — il a choisi « a » après les aperçus avec et sans cartes.
- **v3 — LES ICÔNES 3D ET LE FOND DE SA SECONDE IMAGE** (08/11/2026 au soir, image « Bonjour TIMO » bleue : « reprendre exactement ces icônes avec le fond d'écran sans rien changer ») : les 27 dessins 3D brillants découpés au pixel (fond bleu rendu transparent d'après une estimation du fond, pastilles « 96 » et « 4 » retirées en recopiant le côté opposé de l'icône), 192 px, sous **`public/icones-onglets-v3`** (v2 retiré). **Son fond** (dégradé bleu nuit, deux vagues claires), icônes, noms et titre retirés : **`public/fond-icones-v1.jpg`** (`FOND_ICONES`, lib/pageIcones.js) — il REMPLACE la photo du verrou sur la page d'icônes ET le dégradé de la colonne (App.jsx, `imageFondIcones`) tant qu'aucune couleur n'est réglée ; « ↺ Reprendre le fond bleu » dans ⚙ Paramètres. Le trait sous « Bonjour » passe en cyan. ⚠ Un fond changé se livre sous un NOUVEAU nom (-v2…). Bancs (deux RETOURNÉS, éprouvé : fond retiré, il tombe). Chapitres 1 et 23 à jour.
- Rien à coller. Bancs : `verifier-cloisonnement` (+2, éprouvés : une carte blanche remise, un dessin manquant ; un RETOURNÉ — le logo WhatsApp), `verifier-onglets-deplacables` (+1, Chromium : chaque icône porte son dessin, sans fond ; la largeur de la grille sur ordinateur RETOURNÉE à 840 px). Chapitre 1 à jour.

### 🔲 LE FOND DE LA PAGE D'ICÔNES : UNE COULEUR AU CHOIX (08/11/2026, « 1a, 2a, 3 elle aussi à modifier »)
- Timo : « remplacer le fond des icônes en couleur modifiable dans les paramètres ». RETOURNE « 2b » quand une couleur est réglée. **« 1a »** : l'administrateur PRINCIPAL seul, la même pour tous — ⚙ Paramètres → 🎨 Apparence → « 🔲 Fond de la page d'icônes » (`data-reglage-fond-icones`), par `enregistrerAccueil` (`refuserSaufAdminPrincipal`), champ `icones_couleur_fond` sur toutes les boutiques comme la carte de verrou (rien à coller). **« 2a »** : une couleur libre (`input color`). **« 3 »** : la colonne d'icônes (ordinateur ET téléphone) prend la même couleur.
- Vide = l'ancien fond (photo du verrou pour la page, dégradé bleu nuit pour la colonne) ; « ↺ Reprendre la photo du verrou » vide le champ ; le retour à l'écran de connexion par défaut le vide aussi. La fenêtre de verrou garde SA photo. Règles pures `couleurFondIcones` / `texteClairSurIcones` / `lireCouleurHex` (lib/pageIcones.js) ; App.jsx (`fondPageIcones`, `styleColonneIcones`, `texteIconesClair`) ; le salut et les noms passent en blanc sur une couleur sombre, en foncé (`text-slate-900`) sur une claire (`clair` de `PageIcones` / `ColonneIcones` / `TuileIcone` ; la tuile ouverte de la colonne reste blanche sur son bleu). La barre d'onglets n'est pas concernée.
- Bancs : `verifier-cloisonnement` (+3, un RETOURNÉ — la photo seulement sans couleur ; `<aside data-colonne-icones>` lit une classe calculée), `verifier-onglets-deplacables` (+1, Chromium : texte foncé sur fond clair), éprouvés. Chapitres 1 et 23 à jour.

### ⬅ LA TOUCHE RETOUR D'ANDROID (13/10/2026, « A a, B b, C a, lance »)
- Timo : « la touche retour de l'Android quitte l'application… pourquoi ça
  ne peut pas retourner les écrans en arrière ? » — l'application ne notait
  RIEN dans la liste des pages du téléphone : pour lui, une seule page.
- Règle pure `lib/pileRetour.js` ; **`src/retour.js` est le SEUL à écrire dans
  `window.history` et à écouter `popstate`** (le banc l'impose ; le
  `replaceState` du clic de notification dans App.jsx reste). Une chose qui
  s'ouvre pose une marque (`useRetour(ouvert, fermer)`), un onglet quitté
  aussi (`useRetourOnglets`, App.jsx).
- **A a** : retour ferme d'abord ce qui est ouvert par-dessus (profil d'un
  contact, conversation 📲 / 💬, ⋯ Gérer, 🔐 Pouvoirs, fiche client, dossier
  d'un chantier, ↩ Reprise, 🔁 Retour, signature en boutique, contrat et PV
  de l'espace client, ma signature, fonds de caisse, couleur, position GPS,
  « Rechercher un article », la recherche générale, l'aperçu avant
  impression, chaque `PanneauQuiSeMontre` qui reçoit `onFermer`), puis
  l'onglet d'avant. **B b** : pile vide → le téléphone quitte, comme avant.
  **C a** : une fenêtre de question → la valeur d'« Annuler »
  (`valeurAnnuler`, ui.jsx — les boutons Annuler / Fermer y passent aussi) ;
  jamais OK, jamais un choix ; un geste à plusieurs questions s'arrête.
- ⚠ Une chose fermée par l'écran laisse une marque MORTE : retirée 60 ms
  plus tard si rien ne s'est ouvert (`compacter`), sinon sautée au prochain
  appui (jamais un appui perdu). Verrouillée : rien ne bouge
  (`poserBlocageRetour`). Déconnexion : pile vidée. Après un F5, les marques
  d'avant sont sautées (un appui de plus pour quitter au plus).
- ⚠ **Pas branchés** (exprès) : les formulaires repliables (retour perdrait
  ce qui est tapé), l'inventaire en cours et le bon préparé de 📦 Stocks, le
  mot d'information, le verrou. Un NOUVEAU panneau ou une nouvelle fenêtre
  se branche par `useRetour` / `onFermer` — sinon retour change d'onglet en
  le laissant ouvert derrière.
- Rien à coller. Banc Chromium `verifier-retour-android` (63), éprouvé
  (compactage retiré, verrou ignoré, confirmation qui rend OK, profil non
  branché : chacun tombe).

### ⚡ LA CONNEXION RAPIDE (10/11/2026, « les 4… si un souci se passe à l'usage, on revient à la vieille méthode »)
- Timo : « la connexion dure à peine 2 secondes sans rien casser côté sécurité ». Quatre gestes, **aucune sécurité retirée** ; la réécriture du mot de passe à chaque connexion (décision du 22/10) est GARDÉE.
  - **« a »** : le téléphone ne refait pas le calcul du mot de passe (PBKDF2, plus d'une seconde sur un petit téléphone) quand la fiche vient du SERVEUR, qui vient de le vérifier ; hors réseau, il vérifie comme avant (Connexion.jsx).
  - **« b »** : le compte sécurisé est retrouvé par la base (`compte_securise_par_email`, **`supabase/connexion-rapide-1.sql`**, réservé au serveur — `service_role` seul, search_path vide, ne rend qu'un uuid) au lieu de lire la liste des comptes par paquets de 1 000. **Repli** : fonction absente, en panne, ou réponse d'une autre adresse → la vieille méthode (`parcourirLaListe`).
  - **« c »** : `api/_compteSecurise.js` (écrit UNE fois : `trouverCompteSecurise`, `revendicationsDe`, `preparerCompteSecurise`) — `chercher-compte` prépare la session dans le même appel quand l'écran le demande (`preparerSession`), APRÈS le mot de passe et tous les refus ; un échec rend `session_prete: false` et l'écran rappelle `sync-auth` comme avant. `sync-auth` passe par la même fabrique.
  - **« d »** : l'écran s'ouvre dès le mot de passe reconnu ; la session finit de s'ouvrir derrière (`poserOuvertureSession`, `ouvrirSessionPreparee` qui retombe sur `synchroniserAuth`) ; **`assurerSession` ATTEND cette ouverture** (30 s au plus), donc toute synchronisation et tout appel au serveur — jamais une seconde ouverture en même temps (la réécriture du mot de passe de l'une fermerait l'autre).
- **LE RETOUR À LA VIEILLE MÉTHODE** : `CONNEXION_RAPIDE` (constants.js) à `false` ramène « a », « c » et « d » tels qu'avant, sans rien d'autre à toucher ; « b » a son propre repli côté serveur. ⚠ Non mesuré d'ici sur son téléphone ni sur le vrai serveur ; un serveur Vercel qui se réveille peut encore coûter 1 à 2 s.
- Bancs : `tester-connexion` (12, nouveau, éprouvé : la porte rouverte aux visiteurs, trois tombent — le banc reproduit les droits d'office de Supabase sur une nouvelle fonction), `verifier-cloisonnement` (+16, le vrai module serveur joué avec un faux Supabase ; éprouvé : repli retiré, attente retirée) ; trois contrôles RETOURNÉS (les revendications lues dans `_compteSecurise.js`). Chapitre 1 à jour. **`connexion-rapide-1.sql` collé par Timo le 10/11/2026.**

### ⏱ LA DÉCONNEXION PREND 3 À 5 SECONDES — « on laisse comme ça pour le moment » (14/10/2026)
- Timo : « pourquoi la déconnexion prend assez de temps ? ». Trois échanges
  avec le serveur, l'un après l'autre (`deconnexion`, App.jsx) :
  `synchroniser()` (envoi de la file PUIS relecture de toutes les tables),
  `oublierAppareil()` (notifications), `oublierSession()` (session sécurisée).
- Proposé : ne garder que l'ENVOI (supprimer la relecture, inutile puisque la
  connexion suivante relit tout et aligne le miroir). Seule conséquence dite :
  un compte qui se connecte HORS LIGNE juste après voit la copie de la
  dernière synchronisation automatique (20 s au plus). **Décision : laisser
  comme c'est pour le moment.** Ne pas le construire sans sa demande.

### 🔐 UNE CONNEXION FERME LES AUTRES APPAREILS DU MÊME COMPTE — « on laisse comme ça, j'aime plus la sécurité que la facilité » (22/10/2026)
- Capture Timo (bande « ⚠ Votre session sécurisée a expiré… Rétablir » sur
  👥 Utilisateurs) : « devient trop fréquent… même parfois dès la 1ère
  connexion ». **La cause, vérifiée dans le code source de Supabase**
  (supabase/auth, `UpdatePassword(tx, nil)` → `Logout` : TOUTES les sessions
  du compte) : `api/sync-auth.js` redonne le mot de passe au compte sécurisé
  à CHAQUE connexion (`updateUserById({ password, app_metadata })`), même
  inchangé — donc se connecter, ou « Rétablir », sur un appareil annule le
  laissez-passer de tous les autres appareils du même compte ; ceux-ci
  continuent de tourner (rien de perdu), n'échangent plus rien, et montrent
  la bande après un F5 ou une reprise (plus d'identifiants en mémoire). Le
  renouvellement horaire, lui, ne touche pas au mot de passe. ⚠ « Expirée »
  est inexact dans ce cas (annulée), l'application ne voit pas la différence.
  Cause très probable de SA bande, non prouvée (ses sessions ne se lisent pas
  d'ici).
- **Proposé et REFUSÉ** : ne réécrire le mot de passe que s'il a changé
  (drapeau `garderMotDePasse` envoyé à sync-auth, la connexion qui suit
  refusée pour mot de passe faux → seconde demande sans le drapeau ; le mot
  de passe toujours vérifié contre la fiche). Dit à Timo : rien n'est ouvert,
  mais on perd l'effet « ma connexion met dehors celui qui utiliserait mon
  compte ailleurs » ; proposé aussi plus tard un bouton « 🔒 Déconnecter tous
  les appareils de ce compte ». **Sa décision : laisser comme c'est pour le
  moment.** Ne pas le reproposer ; s'il revient (« corrige la session qui
  expire quand j'ouvre un autre appareil »), c'est cette correction.
  Un compte reste donc ouvrable sur deux appareils, mais ils se gênent.

### Boutique de travail
- « **NE JAMAIS CHANGER DE BOUTIQUE APRÈS UNE SÉRIE D'ACTUALISATIONS.** » La
  boutique est mémorisée **par écran** (`bmi_boutique:<id>:<écran>`) ; le
  dimensionnement en a une seule pour ses trois volets.
- On aide par **présélection**, jamais par une question de confirmation (ses
  boutiques vendent le même matériel : l'alerte partirait sur le cas normal).

### Clients, devis, chantiers
- Un téléphone se compare sur ses **8 derniers chiffres** (`memeNumero`).
- **Une commission n'est due qu'après DEUX choses** : réception des travaux
  **et** solde de la dette (« un franc ne sort pas de la caisse avant d'y
  être entré »). Part du parrain et apporteur externe : même règle.
- **💰 UNE COMMISSION DUE SE VOIT QUELLE QUE SOIT LA PÉRIODE** (13/11/2026,
  capture Timo : CLAUDE, apporteur de TSEVIE CLIEN — vente du 30/10,
  réceptionnée le 12/11, message « commission due » reçu — absent de
  👑 Mon équipe, qui s'ouvre sur « Ce mois » → « a, lance »). 👑 Mon équipe
  ET 💵 Ma commission : la commission due et ce qui attend la réception ou le
  paiement du client (employés, part d'un chef, apporteur d'une vente ou d'une
  pose seule) lisent TOUTES les ventes non réglées de l'espace ; la période ne
  règle que le chiffre d'affaires, le nombre de ventes, les rabais et le
  « déjà payé ». Un apporteur sans rien dans la période ni rien de dû n'a pas
  de ligne. L'écran le dit sous les boutons de période. 🎯 Commerciaux (une
  estimation de la période) n'a pas bougé. Rien à coller. Banc (+10, les deux
  écrans RENDUS — `scripts/_rendu-equipe.jsx`, la carte remplacée par une
  coquille), éprouvé (8 tombent sur l'ancien code). Chapitre 16.
- Le plan de règlement se choisit **à la signature du contrat**, pas du PV ;
  date de première échéance **libre**.
- L'appareil d'un client ne télécharge que ses données : les politiques RLS
  sont la seule barrière, aucun filtre côté application.
- Un devis ne touche pas le stock ; l'encaissement, oui (« ça reste ainsi »).
  Solaire : le rail se vend au mètre (prix de ⚙ Paramètres, jamais celui du
  stock). **Le stock compte des BARRES de 4,2 m** (14/09/2026 : « le rail est
  vendu à l'unité de 4,2 m dans le stock ; dans le dimensionnement c'est au
  mètre… par quel mécanisme déduire le stock ? » — option « b » choisie, et
  « prix réglable dans Paramètres ») : les mètres calculés (panneaux × 2,2)
  sont arrondis aux **barres entamées**, **le client paie ces barres** au
  prix du mètre (22 m → 6 barres → 25,2 m facturés), le stock perd ce nombre
  de barres à l'encaissement (la ligne part au panier **en barres**, au prix
  d'une barre) ; la chute est dite pour information. Règle pure `barresDeRail`
  (lib/solaire.js), longueur `longueurRailBarre` / `LONGUEUR_RAIL_DEFAUT` =
  4,2 (calculs.js, champ `longueur_rail` des boutiques, ⚙ Paramètres à côté du
  prix du mètre, admin). La ligne du devis garde `metres_calcules`,
  `metres_factures`, `longueur_barre` ; une reprise relit les mètres (une
  ancienne ligne a ses mètres en quantité). L'article « rail » du stock n'est
  jamais un support ni un étrier.
  **Supports de rail = UN par mètre de rail calculé** (14/09/2026 : « c'était
  une erreur, le nombre de supports, c'est le nombre de mètres de rail » — le
  « rails × 2, pair suivant » du 07/09 est RETOURNÉ, `pairSuivant` retiré) ;
  **Les panneaux vont par PAIRE** (08/11/2026, « toujours la quantité de
  panneaux en nombre pair » → « 1 on la garde, 2 non pas, 3 rien à l'écran ») :
  le nombre CALCULÉ (aussi quand on choisit un autre panneau) monte au pair
  juste au-dessus (`nombrePair` / `qtePanneaux`, lib/choixSolaire.js, lue par
  `choixDuStock`, donc aussi l'estimation de l'assistant) ; une quantité
  TAPÉE reste telle quelle ; les panneaux d'une POMPE (`panneauxPourPompe`)
  n'y passent pas ; rien d'écrit à l'écran. Rails, supports, étriers suivent.
  ⚠ **PRÉCISÉ le 15/11/2026** (capture Timo du mode Libre : 15 panneaux ; « Mode
  paire s'applique au cas où le nombre excède 10 panneaux ») : jusqu'à 10 le
  nombre calculé reste (3 reste 3) ; AU-DELÀ de 10 il monte au pair (11 → 12,
  15 → 16) — `panneauxParPaire` / `SEUIL_PANNEAUX_PAIRS`, lue par `qtePanneaux`.
  **Le mode Libre y passe aussi** (`specLibre` faisait son propre arrondi : le
  défaut de la capture). Banc (un RETOURNÉ, +1), éprouvé. Chapitre 11.
  **Et les SUPPORTS et ÉTRIERS du mode Libre sont calculés** (seconde capture, le
  même jour : « Aucun article supports de rail dans le stock de BMI APESSITO ») :
  ils cherchaient un article dans le stock, vide en Libre. `fixationLibre`
  (Solaire.jsx) : une spécification sans lien au stock, quantité de la règle,
  prix tapé (`prixLibre.supports` / `.etriers`, 0 d'office). Banc Chromium
  `verifier-ecran-solaire` (+3, 40), éprouvé.
  **étriers = (panneaux × 2) + 8** (07/09/2026) ; lignes ajoutées seulement
  si l'article est en stock, au prix du stock, liées à lui pour la sortie.
  **Le MODÈLE de support se choisit dans le devis, dans UNE liste déroulante
  des SUPPORTS de la boutique** (14/09/2026, trois messages : « il y a les M8
  et les M10, pour l'instant c'est resté sur M8 par défaut » ; capture : « on
  ne peut pas choisir, il reste choisi par défaut » — la liste ne s'affichait
  qu'à partir de deux supports ; puis, devant un champ sur tout le stock :
  « une liste déroulante dans laquelle seuls les supports sont
  sélectionnables, et non tous les articles ») : `supportsDuStock` = les
  articles dont le nom ou la catégorie porte « support », jamais un étrier ;
  la liste s'affiche TOUJOURS, même avec un seul, et dit combien la boutique
  en a ; le premier d'office ; le choix suit le brouillon (`supportId`) et le
  devis repris (`supportDepuisLignes`, par le nom). Un support que la liste
  ne montre pas = un article sans le mot « support », ou d'une autre boutique.
  **Chaque ligne de fixation a sa case de quantité** (0 = retirée) ; une
  correction est liée à la base qui l'a produite (mètres de rails,
  panneaux) et tombe si la base change. **Le brouillon du volet solaire
  garde équipements, quantités, rails et corrections** : un F5 ne remet
  rien au calcul (Timo, 08/09/2026 : « les quantités reviennent »). Pour y
  revenir : **UN lien « Annuler (revenir à la sélection automatique) »**
  (`LienAuto`, Solaire.jsx) sur toute ligne qui s'écarte du calcul —
  article, quantité, rails, supports, étriers. Pas de bouton global
  (« prendre la règle existante »). **Portail et Autre font pareil** :
  leur brouillon garde choix, verrous, HB, options et **autres
  équipements** (les trois volets) ; un devis repris prime toujours, et le
  premier calcul au montage saute (`sauterPremierCalcul`).
- **Autres équipements** (08/09/2026) : le champ Article propose d'abord le
  stock de la boutique regardée ; un nom qui y correspond LIE la ligne
  (prix du stock pré-rempli, `produit_id`, sortie de stock à l'encaissement,
  HB décochée) ; un nom libre reste libre et **coche HB d'office** (règle
  pure `lierAutreAuStock`, devisCommun.js). Jamais `db.produits` en entier.
  **Aucune mention sous le champ** (« supprimer la mention ») : la case HB dit tout.
- **Les appareils du volet solaire** (09/09/2026) : catalogue de 60 appareils
  avec puissance typique et **autres noms / abréviations** (`lib/appareils.js`),
  proposé dans le champ Appareil ; **seul un CLIC sur une proposition
  pré-remplit** (`onChoisir`), ce qui est tapé n'est jamais transformé
  (« à peine j'écris TV, la case se remplit » — refusé) ; hors liste =
  saisie libre. **Une faute d'une lettre est tolérée** (mots de 4
  lettres et plus, `correspondApprox`). Un mot partagé (« poste »,
  « machine ») ouvre la liste, ne choisit jamais. La liste grandit dans
  ⚙ Paramètres → 🔌 Appareils (admin ; écrit `appareils_catalogue` sur les
  boutiques de l'espace regardé) ; « à classer » = les inconnus des devis,
  dérivé, jamais écrit par un vendeur.
- **⚡ MONOPHASÉ / TRIPHASÉ** (23/10/2026, capture du volet solaire : « sous
  la ligne autonomie tension et type de batterie… monophasé, triphasé…
  monophasé coché par défaut… dans stock, sur les fiches de convertisseur :
  triphasé, supporte la mise en parallèle » → « a- pas de troisième choix,
  b- celui qui couvre les besoins… 12 kW → 5 kW × 3 et non triphasé de
  24 kW, c- oui, d- ne pas mettre pour le moment »). Ligne **Raccordement**
  (deux boutons ronds, monophasé d'office, `data-raccordement`) ; le
  brouillon, le devis repris (`besoins.raccordement`) la gardent ;
  « 🆕 Nouveau devis » la remet en monophasé ; le PDF écrit « Raccordement
  triphasé » (rien en monophasé). Fiche d'un CONVERTISSEUR (📦 Stocks,
  catégorie convertisseur / onduleur — `estCategorieConvertisseur`) : cases
  `triphase` et `parallele`, création ET ✏️ Corriger, lues sous le nom
  (`ficheLisible`). Règle pure dans `lib/choixSolaire.js`
  (`meilleurConvertisseur`, `qteConvertisseur`, `convertisseurPourRaccordement`) :
  **monophasé** = le plus petit qui suffit seul, sinon plusieurs SEULEMENT
  d'un modèle « parallèle » (**« c »** : additionner des convertisseurs qui ne
  se mettent pas en parallèle n'est plus proposé — ligne vide, l'écran le dit,
  `data-convertisseur-sans-parallele`) ; un triphasé jamais proposé ;
  **triphasé** = un triphasé (plusieurs s'il est aussi « parallèle ») ou des
  « parallèle » PAR 3 (un par phase) ; **« b »** la puissance totale la plus
  proche du besoin, à égalité le moins d'appareils, puis le moins cher.
  **« d »** aucun nombre maximal en parallèle. L'assistant WhatsApp : monophasé
  d'office, `raccordement: "tri"` à `estimer_solaire` seulement si le client
  parle de triphasé (`texteConvertisseur` : « 3 convertisseurs de 5 kW en
  parallèle (raccordement triphasé) »). ⚠ Tant que les fiches ne sont pas
  cochées, le triphasé ne trouve rien et un besoin plus gros que le plus gros
  convertisseur laisse la ligne vide en monophasé. Rien à coller. Banc
  (`verifier-cloisonnement`, +15), éprouvé (24 kW préféré, parallèle non
  exigé, correction qui perd la case) ; deux contrôles RETOURNÉS (le brouillon,
  les options de `candidatsSolaire` / `choixDuStock`). Chapitres 8 et 11.
  ⚠⚠ **L'ASSISTANT NE VOYAIT PAS CES CASES** (capture Timo, 23/10/2026 :
  « Je n'ai pas trouvé de convertisseur spécifiquement marqué triphasé » ;
  réparé sans attendre, dit à Timo) : `ficheArticleAssistant` ne les
  transmettait pas. Depuis, `triphase` / `parallele` d'un convertisseur
  (`estCategorieConvertisseur`, la catégorie décide) sont dans
  `CLES_FICHE_ASSISTANT`, cherchés par `chercherArticles` (« convertisseur
  triphasé ») et écrits par `ficheEnClair` ; la consigne : triphasé SEULEMENT
  si l'outil le rend, jamais « nous n'en avons pas », jamais « j'ai vérifié »
  sans outil. Banc 79 (`verifier-whatsapp`, 4), éprouvé ; un contrôle RETOURNÉ
  (les quatre imports de l'assistant). Chapitres 8 et 20.
  **📋 ET DEPUIS, IL LIT TOUTE LA FICHE, SANS QU'ON LE PRÉVIENNE** (le même jour,
  « la règle d'or : qu'il lise les fiches produit tant qu'elles existent…
  demain si on ajoute une fiche, on n'aura plus besoin d'aller informer
  l'assistant » → « a, lance »). UN registre, **`lib/ficheArticle.js`** (sans
  import) : chaque case de la fiche est rangée **« client »** (puissance, cases
  d'une pompe / d'un convertisseur — `pour`, la catégorie décide —, garanties,
  conditions, fiche technique), **« interne »** (prix d'achat, fournisseur,
  notes, code-barres, seuil, stock à atteindre, initial, entrées) ou **« à
  part »** (nom, catégorie, domaine, prix de vente, tension, note de
  l'assistant : dits par leur propre chemin). `ficheArticleAssistant`,
  `CLES_FICHE_ASSISTANT` (= `CLES_CLIENT`), `ficheEnClair` (le menu) et
  `ficheLisible` (la ligne grise, les cases `ligne`) LISENT le registre, sans
  nommer une case. **Une case rangée nulle part ne part jamais** (on ne devine
  pas qu'elle est publique). ⚠ Le menu montre désormais toutes les cases client
  remplies (garantie fabricant et fiche technique comprises). **Le banc lit
  les huit endroits qui écrivent une fiche** (formulaire de 📦 Stocks,
  relecture et enregistrement de ✏️ Corriger, création, `CHAMPS_CORRIGEABLES`,
  import Excel, transferts, ravitaillements) **et tombe sur une case non
  rangée** ; il fait passer chaque case client et retient chaque case interne,
  et joue une case NOUVELLE rangée « client » (elle arrive sans rien toucher).
  **Une case ajoutée à la fiche se range dans ce registre, une ligne.** Rien à
  coller. Banc 80 (`verifier-whatsapp`, 10), éprouvé (case non rangée, prix
  d'achat rangé client, l'assistant qui laisse passer l'inconnu) ; deux
  contrôles RETOURNÉS (les imports de l'assistant et de pompes.js). Chapitres
  8 et 20.
- **🔌 LA CONSOMMATION CONNUE (FACTURE CEET) : LE DEVIS SOLAIRE SANS DÉTAILLER
  LES APPAREILS** (25/10/2026, Timo : « est-il possible d'entrer la
  consommation d'une personne de son compteur électrique de la CEET pour que
  le dimensionnement solaire lui soit automatiquement proposé ? » → vérifié
  dans le code : panneaux, batteries, convertisseur et régulateur ne
  dépendaient DÉJÀ que de deux chiffres, `consommationJour` et
  `puissanceSimultanee` — rien n'empêchait de les donner directement plutôt
  que de les calculer sur une liste d'appareils → **« a, lance »**, puis trois
  précisions : « on ajoute une case de puissance cumulé » ; « on peut taper le
  nombre de kW sur facture et diviser par 30 » ; « si on connaît la charge
  instantanée avec le nombre d'heures… ça peut aller aussi » ; et « garde une
  ligne libre pour décrire » les équipements, pour le devis).
  - **Le cœur du calcul est sorti en UNE fonction** (`besoinsDepuisConsommation`,
    lib/solaire.js), qui ne prend que `whParJour` et `puissanceSimultanee` —
    `besoinsSolaires(appareils, …)` ne fait plus que calculer ces deux chiffres
    à partir des appareils puis l'appeler. **Preuve que ça ne casse rien** : le
    cas de référence de Timo (18/08/2026, 8 616 Wh/j → 3 590 Wc, 187 Ah,
    2,47 kW, 88 A) rejoué en passant directement ces deux chiffres donne les
    MÊMES résultats, mesuré par le banc.
  - **Dans 📐 Dimensionnement → ☀️ Solaire**, deux boutons au-dessus des
    besoins : « 📋 Détailler les appareils » (d'office) / « 🔌 Je connais la
    consommation (facture CEET) ». En consommation connue : **Puissance
    cumulée (kW)** — toujours tapée, c'est la pointe qui dimensionne le
    **convertisseur**, qu'elle serve ou non au Wh/jour — puis **une seule des
    deux** : « Consommation mensuelle (kWh, facture CEET) » (÷ 30) **ou**
    « … ou heures d'utilisation / jour » (puissance × heures) — la case des
    heures se grise dès qu'une consommation mensuelle est tapée, et **la
    consommation mensuelle l'emporte si les deux sont données** (un chiffre
    réel de facture vaut mieux qu'une estimation d'heures). Une phrase sous
    les cases dit le Wh/jour retenu et par quel chemin — elle **lit le même
    `whParJour`** que celui qui dimensionne panneaux et batteries, jamais un
    second calcul (deux chemins auraient fini par diverger, CLAUDE.md § 5 —
    piégé puis corrigé pendant la construction, voir plus bas). Puis une
    **ligne libre** « Équipements du client » (texte, sans aucun calcul), pour
    le devis seulement. Basculer d'un mode à l'autre ne perd rien de ce qui
    est tapé dans l'autre.
  - **Le reste ne change pas** : le choix du matériel dans le stock
    (`choixDuStock`, `candidatsSolaire`), les rails, supports, étriers, les
    autres équipements, la fin du devis — tout ne dépend que de `besoins`
    (panneaux/batteries/convertisseur/régulateur), quelle que soit son
    origine.
  - **Le brouillon et la reprise d'un devis gardent le mode** (`conso_connue`
    sur `besoins`, comme `appareils`) ; « 🆕 Nouveau devis » efface aussi la
    consommation connue, et revient au mode « Détailler les appareils ».
  - **Le PDF** : quand le devis porte une consommation connue, le bloc
    « Vos appareils » est remplacé par « Votre consommation » (puissance
    cumulée OU consommation mensuelle, selon ce qui a servi) puis la ligne
    libre, par `texteSurPdf` (jamais un texte brut qui casse la police, règle
    du § 5). Rien d'autre du devis ne change.
  - ⚠⚠ **LE PIÈGE TROUVÉ EN CONSTRUISANT** : la première version recalculait
    le Wh/jour affiché dans la PHRASE à part (`whJourDepuisConsommationMensuelle`
    / `whJourDepuisPuissanceHeures` rappelées directement dans l'écran), au
    lieu de lire `whParJour` — exactement la faute que le banc, éprouvé en
    inversant la priorité des deux chemins, n'aurait PAS attrapée (les deux
    calculs auraient divergé en silence). Réparé avant livraison : une seule
    fonction, `sourceWhJourConsommationConnue`, dit QUEL chemin a été pris ;
    la phrase lit `whParJour`, jamais un second calcul.
  - Rien à coller dans Supabase. Bancs : `verifier-cloisonnement` (+18,
    dont la comparaison des deux chemins de calcul, et le couple phrase /
    `whParJour` qui ne doit JAMAIS diverger), Chromium `verifier-ecran-solaire`
    (+8, le mode basculé, les deux chemins mesurés à l'écran avec leurs
    vrais chiffres, 10 000 Wh puis 24 000 Wh, le retour au mode appareils sans
    perte), éprouvés (priorité des deux chemins inversée : le contrôle
    tombe). Chapitre 11 à jour (le mode, ses trois cases, le PDF).
  - ⚠⚠ **TROUVÉ PAR TIMO LE LENDEMAIN (26/10/2026) : LA DESCRIPTION N'APPARAISSAIT
    NULLE PART SUR LE DEVIS.** Deux captures (un devis de KOFFIVI MASSA, 2 kW ×
    4 h, description remplie) : le PDF sautait tout droit à « ÉQUIPEMENT
    PROPOSÉ », sans aucun bloc « Votre consommation ». Cause : `blocBesoin`
    (src/pdf.js) décidait quelle fonction écrit le bloc besoin en regardant
    **seulement** `b.appareils.length > 0` — et ce mode part justement avec
    `appareils: []` (décision du 25/10 : rien à détailler). `besoinSolaire`,
    qui contient tout le code du bloc « Votre consommation » et de la
    description, n'était donc **jamais appelée**. Réparé le jour même :
    `blocBesoin` regarde aussi `b.conso_connue`. ⚠⚠ **LES DEUX CONTRÔLES DU
    25/10 NE PROTÉGEAIENT PAS** : ils lisaient le TEXTE SOURCE de
    `besoinSolaire` (elle contenait bien le bon code) sans jamais vérifier
    qu'elle était APPELÉE — exactement la leçon du § 5 (« le banc mesure, il
    ne présume pas »). Un troisième contrôle a été ajouté, qui RENDU le PDF
    pour de vrai (un devis `appareils: []` + `conso_connue` rempli) et lit le
    texte réellement écrit ; éprouvé en remettant le défaut : il tombe.
    Le devis déjà envoyé à KOFFIVI MASSA n'a rien d'écrit de faux dans sa
    fiche — un nouveau téléchargement du même devis portera désormais la
    description. Rien à coller. Banc `verifier-cloisonnement` (+1, 2818).
  - **📐 LE CHOIX DU BESOIN DEVIENT UNE LISTE DÉROULANTE, SUR LA MÊME LIGNE
    QUE LES BOUTIQUES** (26/10/2026, quatre captures Timo, affinées une à une :
    « Détailler les appareil et je connais la consommation… Transformer en
    lignes à choisir devant la boutique. Garder par défaut sur détailler les
    appareil » ; « Cette ligne est à poser là où j'ai mis mon doigt » (le
    cadre rouge, à droite de « Libre », SUR LA MÊME LIGNE que les boutiques —
    pas au-dessus, pas entre elle et le panneau sur sa propre ligne) ; « Qu'elle
    ne soit pas ligne longue comme actuellement… qu'elle s'adapte à la longueur
    de ce qui est écrit à l'intérieur »). Les deux boutons-pilules dans le
    panneau « Besoins électriques du client » sont retirés ; **une liste
    déroulante** (`[data-select-mode-besoin]`) les remplace, **fondue dans LA
    MÊME rangée flex que les pastilles de boutique et « Libre »** (écrite une
    fois, `choixBesoin`, pour qu'un compte à boutique attitrée — sans cette
    rangée — la retrouve quand même, seule). **Pas `inputCls`** : il porte
    `w-full`, qui étirait la liste sur toute la largeur de l'écran — classe à
    part, sans largeur imposée : un `<select>` colle naturellement à sa PLUS
    LONGUE option (364 px mesurés avec le vrai CSS, loin du ruban de sa
    première capture). **Rien d'autre ne change** : même état
    `modeConsommation`, même valeur par défaut (« 📋 Détailler les
    appareils »), mêmes champs, même brouillon, même PDF.
    ⚠⚠ **LE BANC NE CHARGEAIT AUCUN CSS** — trouvé en construisant : un
    premier contrôle de POSITION (même ligne que les boutiques) ÉCHOUAIT alors
    que l'écran réel était juste, parce que `verifier-ecran-solaire.mjs`
    montait les composants dans une page SANS feuille de style — `flex` n'y
    commande rien, chaque `<div>` s'empile sur sa propre ligne par défaut du
    HTML. **Un contrôle de mise en page qui ne charge pas le vrai CSS mesure
    un rendu que personne ne voit jamais** (la même leçon que
    `verifier-champs`, 20/09/2026). Réparé : le banc charge désormais
    `dist/assets/*.css` (comme `verifier-champs`), et ses deux contrôles de
    position/largeur ont été éprouvés APRÈS ce correctif (ordre inversé,
    largeur `w-full` remise : les deux tombent — avant le correctif CSS, le
    second ne tombait même pas, lui non plus ne protégeait rien). Banc
    Chromium `verifier-ecran-solaire` (+2, 31). Chapitre 11 à jour (la liste
    déroulante remplace « deux boutons », sa place sur la ligne des
    boutiques). Rien à coller.
- **📱 LA RANGÉE DES MÉTIERS, EN GRILLE À 2 COLONNES SUR TÉLÉPHONE** (26/10/2026,
  capture Timo de la rangée ☀️ Solaire / 🚪 Garage / 📹 Vidéosurveillance / …
  qui s'empilait sur plusieurs lignes désordonnées : « Sur téléphone on peu
  pas mieu organiser ces bouton ? Répond d'abord » → deux options rendues :
  une grille à 2 colonnes, ou une bande qui défile comme les onglets du
  téléphone (`OngletsDeplacables sens="horizontal"`, App.jsx) → **« 2 ok »**).
  ⚠ Sa réponse « 2 ok » est d'abord passée pour un accusé de réception de la
  liste déroulante du point précédent (rien n'avait été construit) ; sa
  question « C'est déjà corrigé ? » l'a fait remarquer, réparé dans la foulée
  (la bande qui défile construite et livrée, 2.101.652). **Puis, devant la
  bande déjà en ligne, Timo : « Représente 1 je vais voir... Si sa me plaît,
  tu déploie »** : un APERÇU jetable de l'option 1 (la grille), montré SANS
  rien construire ni pousser (fichier source intact, capture d'écran envoyée
  seule) — « Oui, lance la grille » a tranché pour de bon.
  Dans `screens/dimensionnement/index.jsx`, la rangée des domaines (plus
  « 📝 Mes brouillons ») passe de `inline-flex flex-wrap` (tel quel) à
  `grid grid-cols-2` **sur téléphone**, et **`sm:inline-flex sm:flex-wrap`
  ramène EXACTEMENT le rendu d'avant sur ordinateur** — sa demande du matin
  même tenait toujours (« sur ordinateur, ça reste comme aujourd'hui »).
  Affichage seul : aucun geste, aucun droit, aucune règle pure touchés — c'est
  le MÊME bouton qui change de domaine. Rien à coller.
  **Banc Chromium `verifier-ecran-solaire`** (+6, 37) : un nouveau montage de
  l'écran ENTIER `Dimensionnement` (pas seulement `DimensionnementSolaire`,
  qui ne porte pas cette rangée) avec sept métiers réglés, mesuré à 375 px
  (la rangée NE DÉBORDE PLUS, `scrollWidth ≈ clientWidth`, et s'étale sur
  plusieurs rangées) puis à 1300 px (elle ne défile pas, comme avant).
  ⚠⚠ **LE PREMIER JEU DE CONTRÔLES NE DISCRIMINAIT PAS LA GRILLE D'UN SIMPLE
  RETOUR À LA LIGNE** : « le 1er et le 3e bouton partagent le même x » passe
  AUSSI avec `flex-wrap` ordinaire — chaque nouvelle ligne d'un flex-wrap
  commence de toute façon au bord gauche du cadre, grille ou pas. Le VRAI
  contrôle compare la LARGEUR de deux boutons de la MÊME ligne dont les noms
  n'ont pas la même longueur (« 📹 Vidéosurveillance » et « ⚡ Électricité »,
  3e et 4e domaine) : une grille leur donne EXACTEMENT la même largeur (deux
  colonnes égales), un flex-wrap leur donne la largeur de leur texte (176 px
  contre 121 px, mesuré). Éprouvé en remettant `inline-flex flex-wrap` : ce
  contrôle de largeur tombe (les deux autres, moins stricts, auraient laissé
  passer la faute — leçon à retenir : un contrôle de position seul ne prouve
  pas une grille, il faut comparer une DIMENSION que seule la grille impose).
  **Aucun chapitre à corriger** : le manuel décrit « un bouton par domaine »,
  jamais leur mise en page.
- **↩ APRÈS LE MODE LIBRE, TOUTES LES LIGNES REPARTENT DU STOCK** (captures
  Timo, 07/10/2026 : « Convertisseur hybride 48V — 3 kW » sans liste ni prix
  sur DEMAKPOE, « même chose pour la ligne panneaux » → « répare ») : une
  ligne choisie À LA MAIN avant le mode Libre restait verrouillée, et gardait
  au retour la spécification du Libre (0 F, aucun lien au stock). Passer en
  Libre lève tous les verrous (`rolesManuels`, `manuelOuvert`), et le recalcul
  ne garde jamais une ligne `libre` sur une boutique. Banc Chromium
  `verifier-ecran-solaire` (le chemin rejoué), éprouvé sans le correctif :
  deux contrôles tombent. Rien à coller. Chapitre 11 à jour.
- **✏️ UNE LIGNE HORS STOCK D'UN DEVIS REPRIS SE CORRIGE ET SE VALIDE**
  (capture Timo, 17/10/2026, devis de KLIRA repris : nom changé en « MOTEUR
  PARK-501DFC + 2RC », « Valider » → « Indiquez au moins le nom et le prix »
  alors que les deux cases étaient remplies). Les cases AFFICHAIENT le nom et
  le prix de la ligne, mais le brouillon restait vide : changer le nom
  écrivait un brouillon sans prix, et « Valider » ramenait aussi la quantité
  à 1. Défaut présent dans les TROIS volets (Solaire, Portail, Autre).
  `brouillonManuelDe` (devisCommun.js) : le brouillon part de CE QUE L'ÉCRAN
  MONTRE (nom, prix, quantité de la ligne), la frappe s'y ajoute ;
  `validerManuel(id, ligne)` garde la quantité de la ligne. Un prix à 0 reste
  accepté (comme avant). Rien à coller. Bancs : Chromium
  `verifier-ecran-solaire` (+5, le volet Autre rejoué), `verifier-cloisonnement`
  (+4) ; éprouvés (brouillon d'avant remis, quantité ramenée à 1, un volet qui
  ne passe pas la ligne). Aucun chapitre à corriger (ils décrivaient déjà le
  bon geste).
- **🔁 UN DEVIS REPRIS RAMÈNE SES « AUTRES ÉQUIPEMENTS », MÊME ÉCRAN DÉJÀ
  OUVERT** (capture Timo, 20/10/2026 : « Brouillon de DJEDJE repris… mes
  ajouts ne viennent pas chez lui » ; réparé sans attendre, dit à Timo).
  📐 Dimensionnement reste en veille : les volets Solaire et Portail relisaient
  appareils, choix, rails… à chaque nouvelle reprise, mais PAS leurs autres
  équipements (le Portail ni son kit solaire ni sa batterie de secours) — ils
  ne venaient qu'au tout premier montage. Un brouillon repris après avoir déjà
  ouvert l'écran perdait donc ses lignes ajoutées, ou gardait celles du devis
  d'avant (un autre client). Effet `[devisAReprendre]` → `reprendreAutres`
  (Solaire.jsx, Garage.jsx), comme Autre.jsx le faisait. ⚠ Un brouillon
  RÉ-ENREGISTRÉ pendant le défaut a perdu ces lignes pour de bon. Rien à
  coller. Banc Chromium `verifier-ecran-solaire` (+5), éprouvé (deux tombent).
  Aucun chapitre à corriger.
- **0️⃣ UN APPAREIL À 0 RESTE À 0** (capture Timo, 20/10/2026, le même
  brouillon de YOMEDA : « Climatiseur 1.5 CV » et « Congélateur coffre » à 0,
  repris à 1 ; réparé sans attendre, dit à Timo). `a.qte || 1` changeait le
  NOMBRE 0 rangé sur le devis en 1 — à la reprise (Solaire.jsx ×2) et sur le
  PDF (« Vos appareils », puissance totale). Règle **`qteAppareil`**
  (lib/solaire.js) : case vide = 1, un 0 reste 0 ; `consommationJour` et
  `puissanceSimultanee` la lisent aussi ; la case Quantité accepte 0 (`min="0"`).
  ⚠ Un devis ENVOYÉ avec un 0 avant le correctif a un PDF qui écrivait 1 (ses
  totaux, eux, étaient justes : calculés à l'écran). Rien à coller. Bancs :
  Chromium `verifier-ecran-solaire` (+2), `verifier-cloisonnement` (+1),
  éprouvés. Aucun chapitre à corriger.
- **🆕 Nouveau devis** (solaire, 09/09/2026) : à côté de « Ajouter un
  appareil », **seulement au-delà de 5 appareils** (en dessous on retire à
  la main) ; confirmation avant d'effacer, qui rappelle « Enregistrer un
  brouillon » ; efface appareils, choix, rails, autres équipements, client,
  conditions — garde autonomie, soleil, tension, batterie.
- **Les devis SANS CALCUL** (vidéo surveillance, électricité, forage — volet
  « Autre ») : **catégorie à gauche, ses articles à droite** (11/09/2026, après
  « besoin du client / article proposé… je ne comprends pas » puis « je propose
  que le besoin du client soit une catégorie et article proposé déroule les
  articles de la catégorie choisie… tout court. Ceci pour tous les devis sans
  calcul »). ⚠ **Les colonnes gardent les MOTS DU MÉTIER** : « Besoin du
  client » et « Article proposé », jamais « Catégorie » et « Article »
  (11/09/2026 : « besoin du client reste toujours besoin et non catégorie ») —
  la liste déroulante est notre façon de faire, le vendeur choisit un BESOIN.
  Les deux colonnes passent par **LE champ commun** `ChampSuggestions`
  (11/09/2026 : « on peut aussi, à part dérouler et sélectionner, écrire et la
  présélection est proposée ») : cliquer ouvre toute la liste, taper la filtre,
  la frappe n'est jamais transformée — un CLIC lie l'article, un nom tapé ne le
  lie que s'il correspond exactement. **Aucune recherche par ressemblance.**
  ⚠ **LE DOMAINE RANGE, IL NE CACHE PLUS** (option « a », 11/09/2026 : « dans
  forage, pas de catégorie des panneaux… alors que pour le forage aussi on
  utilise les panneaux. Comment résoudre le problème ? ») : les besoins du
  métier ouvert en tête (`categoriesDuDomaine`), **tout le reste du stock de la
  boutique en dessous** (`categoriesAutres`, détail « Autre métier ») ; les
  articles d'un besoin sont ceux du domaine d'abord, puis les autres de la
  boutique. Rien à réétiqueter, et **plus jamais un article introuvable parce
  qu'il est rangé dans un autre métier**. Une reprise retrouve l'article dans
  TOUT le stock. « ✏️ Saisir un article hors stock » reste. **Chaque ligne
  porte SA catégorie** — elle titre son groupe dans le PDF dès 2 lignes — et le
  devis **ne fabrique plus de bloc « Votre demande »** : répéter les catégories
  au-dessus de l'équipement serait la tautologie retirée le matin même. Une
  reprise récupère tout ce qui n'est pas « Autres équipements ».
  `correspondancesBesoin` et le champ à suggestions ont été RETIRÉS de ce
  volet : une règle qui ne commande plus rien ne reste pas en place.
  ⚠ **Une reprise n'y ramène JAMAIS les lignes de frais** (29/09/2026, Timo :
  « un devis de forage repris ajoute automatiquement une ligne de frais
  d'installation ») : installation, transport et remise sont RANGÉES dans
  `devis.lignes` ; le filtre « tout sauf Autres équipements » les ramenait
  comme des ARTICLES pendant que le pourcentage repris les recomptait (frais
  en double, calculés sur eux-mêmes). `estLigneFrais` (devisCommun.js, à côté
  de `lignesFrais`) les reconnaît par la catégorie ET le début du libellé. Les
  volets solaire et portail n'étaient pas touchés (ils reprennent par
  catégorie précise). Banc éprouvé en retirant le filtre : il tombe.
- **UN champ à suggestions pour toute l'application** (08/09/2026) :
  `components/ChampSuggestions.jsx` + règle pure `lib/suggestions.js`.
  Recherche sans accents ni majuscules, chaque mot tapé dans n'importe quel
  ordre (« came » → Caméra) ; **un mot court (≤ 3 lettres) doit COMMENCER un
  mot** (« tv » ne sort ni « dstv » ni « cctv », capture Timo 09/09) ; la liste s'ouvre **sous la ligne**, à sa
  largeur (320 px au moins), le **nom en entier** sur plusieurs lignes s'il
  le faut, le détail dessous — jamais coupé par « … » (« risque de choisir
  un autre câble »). Jamais un voile sur tout l'écran. La **recherche
  générale** (loupe du menu) suit la même règle et montre **prix et stock**
  de chaque article. **Plus jamais de `<datalist>`**
  natif (le banc l'interdit). **UNE règle pour TOUTE recherche tapée**
  (capture Timo, 13/09/2026, fenêtre « Rechercher un article » de Ventes :
  « la recherche d'articles est rigide… avoir une seule règle qui régit les
  recherches dans l'application ») : `correspond` (lib/suggestions.js) dans
  le sélecteur d'article (Ventes, Commandes), la loupe du menu, les listes
  Ventes / proformas, Utilisateurs, Stocks, Clients, Historique, Prospects,
  Clients installés. Le banc interdit tout filtre « maison »
  (`toLowerCase().includes`, `normNom().includes`) dans écrans et composants ;
  `trouverArticle` (calculs.js) n'est pas une recherche mais un appariement.
  **🔍 La loupe range ses articles PAR BOUTIQUE** (16/10/2026, capture Timo :
  « ranger par boutique que de mélanger tantôt DEMAKPOE, tantôt APESSITO » →
  « a, 6 par boutique ») : `grouperProduitsParBoutique` (RechercheGlobale.jsx)
  — un groupe par boutique (sa pastille en titre), **la boutique de la personne
  d'abord**, puis l'ordre alphabétique ; dans un groupe, par nom, les nombres
  lus comme des nombres (650VA avant 1200VA) ; **6 au plus PAR boutique** (plus
  6 au total). Affichage seul, le mur inchangé. Banc (+4, la fenêtre RENDUE par
  `scripts/_rendu-recherche.jsx`), éprouvé. Chapitre 1 à jour.
- **🤝 L'APPORTEUR EXTERNE SE NOMME DANS LE DEVIS** (29/09/2026, « a, tous
  ceux qui établissent un devis, lance… fixer un pourcentage de 3 % par
  défaut non modifiable… Pour modifier, l'initiateur enregistre comme
  brouillon, l'admin principal change le pourcentage et lui il reprend pour
  envoyer au client »). Avant, il ne se déclarait qu'à l'encaissement : le
  devis n'en gardait rien, et une pose seule ne pouvait pas en avoir. Règle
  pure `lib/apporteurDevis.js` (sans import).
  - Case « 🤝 Un apporteur externe » en fin de devis, trois volets
    (`BlocApporteurDevis`, Partages.jsx) ; `apporteur_externe` sur le devis
    (`champsReglages`), relu à la reprise. **3 % d'office, champ grisé** ;
    **le principal seul** le change (son devis, ou le brouillon d'un autre :
    📝 Mes brouillons → cadre « 🤝 Apporteurs externes », `fixerTauxBrouillon`,
    marque `taux_fixe_par`, l'auteur prévenu par message). Revérifié DANS
    envoyer, convertir, brouillon (`critiqueApporteur`).
  - **💰 Ventes** : l'apporteur du devis (ou du « Convertir en vente ») arrive
    rempli et **grisé** hors du principal ; une vente issue d'un devis sans
    apporteur n'en prend un qu'à 3 %, **jamais de montant fixe** ; revérifié
    dans l'encaissement avec le taux DU DEVIS. ~~Une vente au comptoir reste
    libre~~ — **RETOURNÉ le jour même** (« au comptoir ça devrait être bloqué
    d'office… la règle existait pour vente normale déjà ») : **3 % fixe, sans
    montant fixe, pour TOUTE vente**, hors administrateur principal. ⚠ **L'apporteur d'un devis attend maintenant la
    RÉCEPTION** (`a_la_reception`), comme le parrain — avant, seul le solde
    comptait pour lui (trou de la règle « réception ET solde »).
  - Base : les **articles, remise déduite** (jamais les frais) ; pour une
    **pose seule**, le montant de la pose. **La pose seule porte l'apporteur
    sur sa DETTE** (`apporteurPourDettePose`, validerDevis ; suit un devis
    corrigé sauf déjà payé) ; 👑 Mon équipe le paie après réception ET solde
    (`posesAvecApporteur`, chantiers de l'espace regardé), le tableau de bord
    le compte, supprimer la dépense le rend dû.
  - ⚠ **Une COMMANDE ne le porte pas** (« Convertir » d'un commercial) :
    l'écran le dit. ⚠ **Aucun déclencheur serveur** ne garde le 3 % : c'est
    l'application qui décide. Rien à coller.
- **💲 REMISE, FRAIS D'INSTALLATION, TRANSPORT : EN % OU EN MONTANT LIBRE**
  (12/10/2026, capture Timo : « dès qu'on décoche frais d'installation, la case
  de frais devrait disparaître… frais d'installation % ou libre… de même pour
  transport… les remises en pourcentage ou libre aussi » → « lance »). Le
  libellé de chaque ligne de fin de devis est une LISTE « … % » (d'office) /
  « … libre » (montant en francs, figé quand les articles changent ; passer en
  libre remplit le montant du moment) — `LigneReglage`, `BlocTotauxDevis({ r })`
  (Partages.jsx) ; règle `calculerTotaux` (`modeRemise` / `montantRemise`,
  `modeInstall`…, `MODE_POURCENT` / `MODE_MONTANT`, devisCommun.js). Une remise
  libre ne dépasse pas les articles ; **son pourcentage ÉQUIVALENT**
  (`pctRemiseEffectif`, 6 décimales, `pctEquivalent`) est rangé dans
  `pct_remise` : la limite des 3 % et « Convertir en vente » le lisent. Le
  devis porte `mode_remise` / `mode_installation` / `mode_transport` ; une ligne
  libre s'écrit sans pourcentage (« Frais d'installation »), et `estLigneFrais`
  la reconnaît. Reprise et brouillon rétablissent le mode et le montant ;
  « ✍️ Compléter » garde un montant libre (`reglagesDuDevis`) ; « 🆕 Nouveau
  devis » remet tout en %. **« 🔧 Avec installation » DÉCOCHÉE = la ligne des
  frais d'installation disparaît et vaut 0** (`avecInstallation === false`) ;
  recochée, le chiffre d'avant revient ; **toucher aux frais coche la case**
  (sinon vider le champ ferait disparaître la ligne). Pose seule inchangée. ⚠
  Une remise libre arrive dans 💰 Ventes en pourcentage à décimales (écrit à
  2 décimales sur les documents, `pctRemiseLisible`). Rien à coller. Banc (9
  contrôles, l'écran RENDU), éprouvé ; un contrôle RETOURNÉ (le devis porte les
  trois modes). Chapitres 11, 12, 13.
- **🏷 💰 VENTES : UNE CASE DE REMISE, EN % OU LIBRE** (12/10/2026, capture :
  « transformer les 2 cas en case unique… au-dessus on choisit soit libre ou
  en % »). `ChampRemise` (Ventes.jsx) : une liste au-dessus de la case
  (« Remise ligne (%) / Remise ligne libre (F) », « Remise (%) / Remise libre
  (F) »), UNE case dessous ; changer de mode reprend la remise déjà saisie dans
  l'autre unité. La remise d'un article garde ses deux valeurs liées
  (`remF` / `remP`) ; la générale libre (`f.remiseMode`, `f.remiseMontant`)
  porte `remise_mode: "montant"` sur la vente et la proforma, et son
  pourcentage ÉQUIVALENT dans `remise_pct` (la limite des 3 %, securite-14 /
  -33, `remiseDeProformaGardee` — inchangés). Confirmation « remise libre =
  −X », documents sans pourcentage. Une proforma libre reprise reste libre
  (`formeRemiseProforma`). La remise générale est un ÉLÉMENT JSX
  (`champRemiseGenerale`), jamais un composant défini dans l'écran (la case
  perdrait son curseur). Rien à coller. Bancs : Chromium
  `verifier-ecran-achat-chantier` (+6, éprouvé : pourcentage non équivalent,
  mode non rangé) ; `verifier-cloisonnement` (+2, un RETOURNÉ). Chapitre 5.
- **🔍 LE CLIENT D'UN DEVIS SE CHERCHE COMME DANS 💰 VENTES** (12/10/2026,
  deux captures : « que les clients apparaissent dans dimensionnement comme
  dans Vente, avec option de recherche par nom ou numéro »). La liste
  déroulante « Client destinataire » (`BlocEnvoiDevisClient`, Partages.jsx,
  trois volets) est devenue LE champ commun `ChampSuggestions` : on tape le
  nom, le prénom ou des chiffres du numéro (« 9902 »), la liste s'ouvre
  dessous, **un CLIC choisit le compte** — ce qui est tapé sans cliquer ne
  choisit personne (le bouton d'envoi reste gris). Propositions
  `propositionsComptesDevis` / `libelleCompteDevis` (lib/clientsConnus.js) :
  des COMPTES, la liste déjà filtrée par l'écran (le mur, sans les archivés —
  `proposes`) ; le texte porte « NOM — numéro » pour que deux homonymes
  restent DEUX lignes (le champ commun n'en garde qu'une par texte). « ➕
  Nouveau client » est un bouton à côté ; en nouveau client, « Choisir un
  client existant » revient. Un compte choisi par une reprise ou un brouillon
  écrit son nom et son numéro dans la case. Rien à coller. Banc (+2, l'écran
  RENDU), éprouvé (tous les comptes proposés, homonymes fusionnés) ; deux
  contrôles RETOURNÉS (les importeurs de clientsConnus, `proposes`). Joué
  dans Chromium. Chapitres 11, 13 et le guide commercial à jour.
- **👥 LE DEVIS ÉTABLI POUR UN AUTRE, ET « TOUS LES DEVIS DE … »** (12/10/2026,
  « A a, B b, C a ») : « on peut modifier pour lui, enregistrer pour lui, même
  envoyer… mais les commissions sont à lui : c'est lui qui a trouvé le client ».
  Règles pures dans `devisCommun.js` (`peutEtablirPourAutrui` =
  `ROLES_MODIFIENT_TOUT_DEVIS`, `auteursPossibles`, `devisEtabliPour`,
  `garderAuteur`, `critiqueAuteur`, `auteursDuFiltre`, `devisDeLAuteur`,
  `remplacePour` / `devisRemplace`). **« A a »** : 📋 Tous les devis s'ouvre sur
  l'affichage d'aujourd'hui, titré **« TOUS MES DEVIS »** ; devant, la liste
  **« 👥 Utilisateur »** (admin : toute personne de l'espace avec l'onglet
  Dimensionnement ou un devis ; resp. commercial : SES commerciaux = ceux dont
  il est le **parrain**) → « TOUS LES DEVIS DE KOFFI », qui filtre tout l'écran,
  rien de mémorisé. **« B b »** : le resp. commercial garde la vue de TOUS les
  devis. **« C a »** : dans le devis, **« 👥 Devis établi pour »** (`BlocEtabliPour`,
  Partages.jsx, trois volets) : « Moi » d'office ; une autre personne → le devis
  porte SON nom (par, par_id, par_role — 💰 Ventes y lit la commission),
  `prepare_par` = celui qui le fait ; **sa signature est exigée** (elle va sur
  le devis et le contrat). « 📝 Enregistrer un brouillon » établi pour lui → dans
  SES brouillons (déplacé, `confie`, message « il partira à votre nom »).
  ⚠ **DÉFAUT RÉPARÉ** : « ✏️ Modifier et renvoyer » par l'admin passait le devis
  corrigé à SON nom — la commission du commercial disparaissait. Une correction
  **garde l'auteur** (`garderAuteur`), « modifié par » à côté ; la ligne dit
  « Devis de KOFFI ». **Le brouillon d'une correction remplace** le devis
  qu'il corrige (`remplace` sur le brouillon, revérifié à l'envoi : encore
  modifiable chez CE client, sinon il part comme un nouveau après une
  question) — dans le volet ET dans 📝 Mes brouillons. **WhatsApp** : la trace
  porte `pour` / `pour_id` (`traceEnvoi`) quand l'admin ou le resp. com envoie
  ou relance pour l'auteur — `proprietaireDepuisDevis` rend la conversation à
  l'auteur, `libelleTrace` « par TIMO pour KOFFI ». Rien à coller (aucune
  règle serveur ne regarde `par` d'un devis ; brouillons_devis hors « gestion »).
  Banc (+11 contrôles, l'écran RENDU, le geste du brouillon JOUÉ), éprouvé
  (correction qui change l'auteur, resp. com qui voit tout le monde, filtre
  retiré, réponse qui ne revient pas, brouillon gardé chez soi) ; sept
  contrôles RETOURNÉS. Chapitres 11, 13 et le guide commercial à jour.
  **📝 Et LEURS BROUILLONS** (le même jour, « Normalement c'est un brouillon
  qui doit être repris » → « Aa, Bb, Ca ») : 📐 Dimensionnement → 📝 Mes
  brouillons s'ouvre sur « MES BROUILLONS » (« A a ») ; la liste « 👥
  Utilisateur » (`auteursDesBrouillons` : admin = les possibles + toute
  personne de l'espace qui garde un brouillon ; resp. com = ses commerciaux)
  ouvre « BROUILLONS DE KOFFI », rien de mémorisé. ✏️ Reprendre (le volet porte
  `brouillon_auteur`, l'auteur FIXÉ : `data-brouillon-de-autre`) et « 📲 Envoyer
  pour KOFFI » → le devis part à SON nom avec « préparé par », sort de SA fiche
  (`idProprio`), ré-enregistré il reste chez lui ; **« C a »** il est prévenu
  (`avisBrouillonEnvoye`, et `avisBrouillonSupprime`). **« B b »** supprimer le
  brouillon d'un autre = l'administrateur seul ; ni « Confier », ni « Convertir
  en vente » (la commission partirait — refusé). Tout revérifié DANS le geste
  (`critiqueBrouillonAutrui`). Rien à coller. Banc (+5, l'écran RENDU, le geste
  JOUÉ), éprouvé ; quatre contrôles RETOURNÉS. Chapitre 11 et guide commercial.
- **📄 LE CLIENT TÉLÉCHARGE SON DEVIS** (23/10/2026, Timo : « le client
  après validation arrive à télécharger le contrat, le PV, mais pas le devis »
  → « b ») : bouton « 📄 Télécharger mon devis » sous le TOTAL, dans 📋 Mes
  devis de l'espace client, **seulement ✅ Validé ou 💰 Payé**
  (`devisTelechargeableParLeClient`, lib/contrat.js, revérifié dans le geste).
  LA fabrique de « 📄 Devis PDF » (`genererPdfDuDevis`, chargée par `import()`).
  ⚠ Dit à Timo : sur le téléphone du client, **la signature personnelle du
  vendeur n'y est pas** (il ne reçoit que sa fiche) ; l'en-tête de la boutique
  peut manquer. Le banc a trouvé en passant un écran blanc : un devis validé
  ouvert sur une base sans boutiques lisait `db.boutiques.find` — protégé.
  Banc (+4, l'écran RENDU sur la base d'un téléphone de client, le PDF
  fabriqué), éprouvé ; un contrôle RETOURNÉ (l'import de contrat). Rien à
  coller. Chapitres 3 et 21.
- Signature en boutique : admin principal seul, jusqu'au mode superviseur.
- **Aucun avertissement « quantité inhabituelle »** dans le dimensionnement
  (08/09/2026, « quelle que soit la quantité ») : la quantité est juste, sans
  plafond ni message. Ne pas le remettre.
- **📝 Brouillons de devis** (08/09/2026) : bouton « Enregistrer un brouillon »
  à côté de l'envoi WhatsApp, allumé dès que le client est choisi, **sans
  aucune question** (« je ne veux pas un déroulé »). Le brouillon vit dans la
  fiche de l'employé (`brouillons_devis`, liste pour la fusion), onglet
  « Mes brouillons » dans Dimensionnement ; envoyé ou converti, il disparaît.
  Un brouillon repris s'AJOUTE chez le client à l'envoi (jamais `idAReprendre`).
- **📝 Un brouillon SANS client, et 📨 CONFIÉ à un collègue** (05/10/2026,
  « 1 déplacé, 2 celui qui envoie, lance ») : « Enregistrer un brouillon » est
  **toujours actif** ; sans client, « Brouillon sans client. Continuer ? » puis
  un **NOM obligatoire** (`nom`, `critiqueNomBrouillon`) — il ne part pas de
  📝 Mes brouillons (on le reprend pour choisir le client). **« ➡ Confier
  à… »** : le brouillon est DÉPLACÉ chez un collègue de l'espace regardé qui a
  l'onglet Dimensionnement (`destinatairesBrouillon`, `confierBrouillon`,
  devisCommun.js), client compris, avec `confie` et `devis.prepare_par` ; un
  message le prévient. **Le devis part au nom de celui qui l'envoie** ;
  📋 Tous les devis écrit « préparé par … ». Rien à coller (brouillons_devis
  n'est pas dans la liste « gestion »). Banc (12 contrôles), éprouvé.
  **Repris, un brouillon sans compte rouvre « ➕ Nouveau client » AVEC son
  nom** (08/10/2026, Timo), modifiable (`nomRepris` / `clientDeLaReprise`,
  devisCommun.js) ; un nom sans numéro se ré-enregistre comme brouillon sans
  compte (`nomSansNumero`), jamais un refus. Banc +1, éprouvé.
- **📝 LA LIGNE « NB » D'UN DEVIS** (08/10/2026, « 1a, 2b, 3a, lance », puis
  capture « le cadre rouge ») : case « 📝 NB (facultatif) » en fin de devis,
  trois volets (`BlocNbDevis`, Partages.jsx, dans `BlocsFinDevis`). **« 1a »**
  tapée à la main sur CHAQUE devis (aucun texte réglé dans ⚙ Paramètres) ;
  **« 2b »** 300 caractères au plus (`NB_DEVIS_MAX` / `nettoyerNb`,
  devisCommun.js — les retours à la ligne deviennent des espaces), compteur à
  l'écran. ~~« 3a » sous le tableau, avant le TOTAL~~ — **RETOURNÉ le jour
  même** (capture Timo : « je préfère que le NB soit logé là ») : sur le PDF,
  « NB : … » dans la place BLANCHE à GAUCHE du bandeau TOTAL, colonne de
  80 mm (14 → 94 mm : les libellés de l'acompte commencent vers 100 mm),
  ouverte au haut du bandeau (`lignesNb` / `blocNb` / `basNb` / `surplusNb`,
  src/pdf.js) ; 300 caractères = 5 lignes, ça tient à côté des montants. ⚠ Sur
  un devis à compléter (cf. visite), la phrase « Éléments à compléter… » prend
  presque toute la largeur : le NB commence SOUS elle (`debutNb`), et les
  cadres de signature descendent d'autant (`Math.max` dans
  `devisCommercial`). Champ `nb` du devis (`champsReglages`), relu à la
  reprise et du brouillon (`appliquerConditionsReprises`), effacé par
  « 🆕 Nouveau devis », lu par 📋 Tous les devis (PDF) et l'espace client
  (sous le matériel, `data-nb-devis-client`). **Pas dans le message WhatsApp**
  (texte figé chez Meta). Rien à coller. Banc (7 contrôles, le PDF mesuré),
  éprouvé (colonne trop large, reprise oubliée, borne retirée, NB après le
  total, cadres qui ne descendent pas, NB sur la phrase cf. visite) ; un
  contrôle RETOURNÉ (le devis « d'avant » porte `nb: ""`). Chapitres 11, 12,
  13, 21 à jour.
- **✏️ Corriger un devis déjà envoyé** (11/09/2026, « celui qui a proposé le
  devis peut avoir la possibilité de modifier le devis ? ») : « Modifier et
  renvoyer » s'ouvre aussi sur un devis **⏳ Proposé** (avant, il fallait que
  le client ait réagi ; une faute vue juste après l'envoi obligeait à refaire
  un devis entier). **Qui** (option « b » choisie par Timo) : **celui qui l'a
  établi, l'admin, le resp. commercial** — pas le vendeur de la boutique de
  paiement, qui le voit pourtant. **✅ Validé et 💰 Payé restent fermés à
  tous** en direct (contrat signé, argent encaissé). Le devis repris **REMPLACE** l'ancien (même id, `idAReprendre`), jamais un
  doublon chez le client. **Toute correction laisse sa TRACE** (« personne ne
  baisse un prix en silence ») : `modifie_le`, `modifie_par`,
  `nb_modifications` posés par `marquerModification`, badge sur la ligne.
  Règles pures `peutModifierDevis` / `motifRefusModification` /
  `marquerModification` (lib/comptesClients.js), revérifiées DANS le geste.
- **📋 LES ÉLÉMENTS « CF. VISITE » ET ✍️ COMPLÉTER LE DEVIS** (08/10/2026,
  capture d'un client : « mettez tout et les trucs qui manquent, mettez cf
  visite. Après c'est à compléter et non modifié » → « A a, B pas d'acompte,
  C oui, lance »). Règle pure **`lib/devisCfVisite.js`** (sans import) ;
  « ➕ Élément à compléter (cf. visite) » sous Autres équipements, trois
  volets (`ajouterAutreCfVisite`) : une ligne `cf_visite` SANS prix (pu 0),
  hors de tout total et du panier. **« A a »** : on complète tant que le
  devis est ⏳ Proposé SEUL, et **un devis qui porte un cf. visite NE SE
  VALIDE PAS** (`validerDevis` le refuse, l'espace client cache ✅ JE VALIDE,
  signature en boutique et « Convertir » refusés). **« B »** : PDF « Cf.
  visite » sur la ligne, **TOTAL PROVISOIRE**, la phrase (une ligne, mesurée),
  **aucun acompte** ; le message `devis_disponible` dit « (hors éléments à
  chiffrer après la visite) ». **« C »** : auteur, admin, resp. commercial
  (`motifRefusCompletion`, revérifié DANS le geste sur la fiche fraîche).
  **✍️ Compléter le devis** (📋 Tous les devis, `components/CompleterDevis.jsx`
  → `completerDevis`, devisCommun.js) : chaque élément chiffré (stock lié ou
  HB) ou « sans objet », lignes ajoutées ; **les lignes déjà chiffrées ne
  bougent pas**, frais et acompte recalculés au % négocié, même id, même date
  (l'offre court toujours depuis la date du devis), `complete_le/par` et
  `historique_completion` — **jamais `modifie_*`** (« complété », pas
  « modifié ») ; puis envoi proposé du numéro BMI. Rien à coller. Banc
  (`verifier-cloisonnement`, ~22), éprouvé (validation permise, TOTAL DU
  PROJET remis, lignes chiffrées touchées) ; cinq contrôles RETOURNÉS.
  Chapitres 11, 12, 13, 21. **Pastille « 📋 À compléter (N) »** dans
  📋 Tous les devis, juste après « ⏳ Proposé » (« a », le même jour) :
  `attendLaVisite` / `ONGLET_A_COMPLETER` — les Proposé qui portent un
  cf. visite ; un raccourci, ils restent AUSSI dans « ⏳ Proposé » ;
  complétés, ils en sortent. Banc +2, éprouvé. **Le nom d'un élément cf.
  visite se CHOISIT dans le stock ou se tape** (capture Timo, le même jour) :
  LE champ commun `ChampSuggestions`, la ligne reste sans prix ni lien ;
  « ✍️ Compléter » arrive déjà lié (prix rempli) si le nom est celui d'un
  article du stock (`lierAutreAuStock`). Banc +1, éprouvé.
- **✍️ COMPLÉTER UN DEVIS QUI PORTE DÉJÀ UNE REMISE > 3 % : ADMIN SEUL**
  (27/10/2026, capture Timo : bande rouge « 6 opération(s) n'arrivent pas…
  Remise supérieure à 3 % sur un devis : réservé à l'administrateur (vous :
  gerant) » ; « Oui, confirme — fais la correction »). La gérante n'avait
  PAS touché la remise — le devis la portait déjà, fixée plus tôt par
  l'administrateur (légitimement, > 3 %). Elle voulait seulement chiffrer
  des éléments « cf. visite ». **Le trou** : `completerDevis` RECALCULE le
  pourcentage ÉQUIVALENT d'une remise libre sur le nouveau total (les
  éléments cf. visite s'y ajoutent) — ce recalcul suffisait, même sans
  toucher à la remise, à faire REFUSER le geste par le serveur
  (`users_regles_remise`), **après coup**, dans la file d'attente, en
  rouge. Seul l'ENVOI d'un NOUVEAU devis (`rangerDevisChezLeClient`)
  revérifiait cette limite localement ; `completerEtEnvoyer`
  (📋 Tous les devis) ne la revérifiait PAS avant d'enregistrer.
  ⚠⚠ **LA LEÇON GÉNÉRALE** : un geste « hors ligne » qui enregistre d'abord
  et ne découvre le refus qu'au moment de la synchronisation produit une
  bande rouge confuse — même quand le geste de la personne était innocent.
  **La bonne réponse n'est pas de retirer le mode hors ligne** (une
  vendeuse sans réseau doit continuer à travailler), **c'est que CHAQUE
  écriture qui peut être refusée par une règle de rôle soit revérifiée EN
  LOCAL, avant l'enregistrement** — comme `rangerDevisChezLeClient` le fait
  déjà pour l'envoi. `completerEtEnvoyer` revérifie désormais
  `remiseExigeAdmin(res.devis.pct_remise)` AVANT le `save()`, avec le même
  message que l'envoi d'un devis : « seul l'administrateur peut le
  compléter ». Rien à coller dans Supabase (le serveur refusait déjà cette
  écriture, c'est le refus LOCAL qui manquait). Banc (`verifier-cloisonnement`,
  +2), éprouvé en retirant la garde : le contrôle tombe. Chapitre 13 à jour.
  **Pour les deux bandes rouges déjà sur son écran** (celle-ci, et celle de
  📲 WhatsApp fermée par `securite-41` le même jour) : le bouton
  « 🗑 Abandonner ce geste refusé (administrateur principal) », sous la
  bande, les retire de la file sans rien perdre d'important — la gérante
  ayant laissé tomber sa tentative, rien n'avait été fait après sur ce devis.
- **✏️ Modifier un devis DÉJÀ SIGNÉ : le client ouvre la porte** (11/09/2026,
  « s'il a déjà signé, impossible de modifier… l'utilisateur va faire une
  demande de modification auprès du client… le client valide la demande avant
  que le devis ne soit modifiable ») — **`lib/modifDevis.js`**, règles pures.
  **✅ Validé SEUL** (« Validé seul » ; 💰 payé jamais : c'est la vente qu'on
  corrige, par une reprise). Le parcours : « Demander une modification »
  (motif obligatoire, auteur / admin / resp. com) → **⏳ en attente** du
  client, le devis n'est PAS encore modifiable → le client **accepte**
  (`devisModifiable` s'ouvre) ou **refuse** (le devis reste signé tel quel,
  rien ne bouge) → le vendeur corrige et renvoie → **🔄 Corrigé**, jamais
  « proposé » (Timo) → le client **accepte et RE-SIGNE** (décision A : même
  numéro de contrat, ancienne signature archivée dans `historique_modif`,
  **plan de règlement remis à valider** — décision C) **ou refuse et le devis
  est REJETÉ** (décision B, l'affaire s'arrête). **3 aller-retour au plus**
  (`MAX_CYCLES_MODIF`, `cycles_modif`) : au-delà, « il devient caduc », on
  établit un nouveau devis. **Deux portes fermées d'office** : chantier
  **réceptionné** (travaux livrés) et **argent déjà versé** sur ce devis. Pose
  seule : la dette et les frais du chantier SUIVENT le nouveau montant, jamais
  un second chantier (`accepterDevisCorrige`, pas `validerDevis`). ⚠ Ne pas
  confondre `demande_bmi` (BMI demande au client) et `demande_modif` (le
  client demande à BMI, champ ancien).
- **📲 Relance des devis sans réponse** (09/09/2026, « Tous les devis ») :
  seuil **15 jours**, comptés depuis la dernière relance (`relance_le`)
  sinon depuis le devis. **Proposé et validé (non payé) seulement ; payé
  ne se relance plus**, ni rejeté, ni modification (là c'est au vendeur de
  répondre). Le texte dépend du statut — UNE règle pure, `texteRelanceDevis`
  (lib/comptesClients.js), exercée par le banc ; l'écran passe par
  `envoyerWhatsApp` et note date, auteur, nombre de relances sur le devis.
- **Un message, une dépense automatique : UNE fabrique** (`nouveauMessage`,
  `SYSTEME`, `nouvelleDepense`, lib/core.js, 08/09/2026). Les questions
  posées partout aussi (`demanderMoyenPaiement`, `demanderMois`,
  `demanderDate`, components/ui.jsx). Le banc interdit les copies.
- **Prospect devenu client : UNE fiche** (`prospectAcquis`, lib/prospects.js,
  08/09/2026) : encaissement et « Convertir » posent les mêmes champs, vente
  et compte dès qu'on les connaît, jamais retirés.
- **Contrat et PV : UNE règle** (`lib/contrat.js`, 08/09/2026) : numéro de
  contrat, numéro de PV, plan de règlement signé, champs du lien PV — les
  deux chemins de signature (téléphone du client, boutique) y passent.
- **WhatsApp : UNE règle** (`lienWhatsApp` / `envoyerWhatsApp`, lib/core.js,
  08/09/2026) : numéro nettoyé, texte encodé, filet anti-blocage. Aucun
  écran n'écrit `wa.me` ni n'ouvre WhatsApp lui-même — le banc l'interdit.
- **📄 Le devis a UNE présentation commerciale, pour les trois volets**
  (11/09/2026, après un avis extérieur sur le PDF « administratif » ; Timo :
  « ça me convient », puis « fais le même rendu pour portail et autre ») :
  `devisCommercial` dans `src/pdf.js`. **UNE charpente** — bloc du besoin,
  **Équipement proposé** (**la catégorie ne titre son groupe que s'il compte
  AU MOINS 2 lignes** — 11/09/2026, « trop de tautologie » : « Panneaux
  solaires » au-dessus de « Panneau 400W » se lisait deux fois ; deux modèles
  et le titre revient seul —, remise en rouge négatif ; **l'ordre** (17/10/2026,
  devis « Barrière levante », « b ») : les articles SEULS dans leur catégorie
  d'abord, puis les catégories titrées, puis les frais sous un trait bleu si
  une catégorie titrée les précède — `groupesEquipement`, `lib/lignesDevis.js`,
  où vit aussi `estLigneFrais` ; un trait et non un titre « Frais » : il ne
  prend aucune hauteur, le devis tient sur une page), **TOTAL DU PROJET**
  puis acompte et solde (`pct_acompte`,
  `montant_acompte`, `delai_installation`), **mentions + validité
  (`VALIDITE_OFFRE_JOURS` = 15) + DEUX cadres de signature**. **Le devis
  engage BMI** (11/09/2026, « un devis devrait avoir une signature ? » — il
  n'y avait que celui du client) : cadre gauche **« Pour BMI Togo »** avec le
  nom de l'élaborateur, sa `signature_personnelle` si sa fiche en porte une,
  et LE cachet de la maison (`cachet_bmi` / `CACHET_BMI_DEFAUT`, le même que
  les contrats — jamais un deuxième) ; cadre droit « Bon pour accord » avec
  **la date libre DEDANS** (« la date d'en bas n'est plus importante car en
  haut déjà il y a une date » : celle du haut est la date du devis, celle du
  bas le jour où le client dit oui). Une image illisible ne fait jamais
  tomber le PDF (`imageDansCadre`) ; **le cachet est CARRÉ, c'est la hauteur
  du cadre qui le bride** (11/09/2026, deux captures dans l'ordre : « le cachet
  est trop petit, l'agrandir davantage », puis « les cadres des signatures sont
  trop trop gros, réduire au max ») : **cadre 56 × 28, cachet dessiné à 20 mm**,
  marges intérieures réduites à presque rien ; le banc MESURE la taille
  réellement dessinée (entre 19 et 22 mm — ni rabougri, ni cadre géant).
- **Le bas du devis tient sur la page de l'équipement** (11/09/2026, « est-ce
  possible d'avoir les signatures sur la même page ? ») : **TOTAL + acompte +
  mentions + les deux cadres forment UN bloc insécable** (`hauteurBlocFinal`,
  UN seul `placePour` dans `devisCommercial`) — jamais une page 2 qui ne porte
  que la signature, jamais du matériel sans son prix. La place vient de l'AIR,
  pas du contenu : lignes de tableau resserrées (`cellPadding`), identité du
  haut à 4 mm d'écart, cases du besoin à 15 mm, blancs entre blocs. Un devis
  ordinaire (6 appareils, 7 lignes, acompte + solde + délai) tient sur UNE
  page ; le banc le mesure, et mesure aussi qu'**aucun texte n'en chevauche un
  autre** — PAGE PAR PAGE (une première version mettait les pages à plat et
  « voyait » l'entête de la page 1 sur le total de la page 2 : un contrôle qui
  crie à tort finit par ne plus être cru). Poser les mentions à gauche du TOTAL
  a été tenté et ABANDONNÉ (la première ligne, 108 mm, mordait sur « Acompte à
  la commande ») — elles sont **à gauche des CADRES DE SIGNATURE**, en colonne
  de 62 mm (`MENTIONS_LARGEUR`, `phrasesOffre` écrites une fois, cadres réduits
  à 48 mm) : 12 mm rendus, capture Timo du 11/09/2026 « le problème est
  revenu », où le bas partait seul sur une page alors qu'il ne manquait que
  **1 à 13 mm** (mesuré). ⚠ **Un devis à acompte + solde + délai porte 12 mm de
  plus** et peut encore demander une deuxième page : le banc mesure les huit
  formes à paiement intégral qui tombaient dans ce trou. ⚠ **Le
  bandeau TOTAL monte 7,5 mm AU-DESSUS de son libellé** (`bandeauTotal`
  dessine de `y-6` à `y+5`) : l'oublier en resserrant les blancs le pose SUR
  la dernière ligne du tableau (capture Timo, 11/09/2026 — « Frais
  d'installation » écrasé). `blocEquipement` rend donc `finalY + 6 + 3`, et
  le banc MESURE cet écart (≥ 3 mm) — le contrôle de chevauchement des
  TEXTES ne voyait rien, le bandeau étant un rectangle plein. ⚠ **Un titre de
  colonne ne reçoit PAS `columnStyles`** : il reste à gauche pendant que ses
  valeurs sont à droite (capture Timo, 11/09/2026 — « la puissance (W) n'est
  pas centrée sous la ligne… même souci dans équipement proposé »). Chaque
  titre porte donc son alignement (`enTete(texte, halign)`), le pied aussi, et
  le banc MESURE bord à bord que le titre d'une colonne de montants finit là
  où finissent ses montants. **Seul le bloc du
  besoin change** (`blocBesoin` choisit d'après la forme des besoins) :
  solaire → « Votre besoin » en trois cases (kWh/jour, kW simultanés,
  autonomie ; **jamais de Wh bruts**) puis « Vos appareils » ; portail → le
  **TYPE réel du projet** en titre (« VOTRE PORTAIL COULISSANT », « VOTRE
  RIDEAU MÉTALLIQUE »… — jamais le mot « ouvrant », qui est celui du code :
  Timo, « votre ouvrant ??? »), dimensions, poids RETENU, usage en un mot,
  puis le détail ; autre → « Votre demande », ce que le client a demandé
  tel qu'exprimé. **Le document parle la langue du client, pas celle du
  code.** **On n'invente jamais un bloc vide** : un ancien devis sans
  besoins commence directement à l'équipement, sans en-tête de groupe
  inventé. Aucune donnée, aucun calcul, aucune règle de rôle ne change :
  **la mise en page seulement**, et les briques communes (entête, bandeau
  de formation, bandeau total, mentions, pied de page) restent écrites UNE
  fois. Le banc MESURE le texte réellement écrit dans le PDF.
- **🛒 Une proforma se REPREND au panier** (11/09/2026, après « dans les
  grands logiciels, ça se passe comment ? » — la proforma y est une façon
  d'imprimer le devis, donc transformable ; Timo a choisi de garder la
  proforma telle quelle et de la rendre reprenable) : bouton **« 🛒 Vendre »**
  sur sa ligne dans 💰 Ventes. **« Reprise » ne désigne QUE l'article rendu
  par le client** (11/09/2026 : « reprise des proforma pour en faire une
  vente et reprise dans vente pour reprendre un article, ça porte
  confusion ») : trois gestes voisins, trois mots distincts — « 🛒 Vendre »
  sur une proforma, « ↩ Reprise » sur une vente, « 🔁 Retour » pour la
  garantie. Le clic remplit le panier, **l'encaissement reste à faire**. Règle pure `reprendreProforma`
  (lib/calculs.js) : la proforma émise garde `produit_id` sur chaque ligne,
  les anciennes sont retrouvées par le NOM dans la boutique ; une proforma
  d'une AUTRE boutique est refusée en nommant la bonne, **jamais de
  changement de boutique tout seul** ; un article introuvable est listé au
  vendeur, jamais mis au panier sans sa fiche ; le prix de la proforma est
  gardé et l'écart avec le prix du jour est signalé ; une vieille proforma
  qui cumule remise de ligne et remise générale voit **la générale écartée**
  (règle du 10/09). Rien n'est enregistré à la reprise : le vendeur vérifie
  puis encaisse. Pas de bouton direct devis → vente : la validation et le
  contrat restent le passage obligé.
  **Une proforma déjà encaissée se reprend quand même, mais on PRÉVIENT**
  (11/09/2026 : « l'avertissement, avec un nouveau numéro de reçu
  évidemment car c'est une nouvelle vente ») : la vente cite sa proforma
  (`proforma_id`, `proforma_numero`), la liste dit ce que chaque proforma
  est devenue (« ✅ Encaissée le … — reçu N° » ou « ⏳ En attente »,
  `ventesDeProforma`), et reprendre une proforma déjà encaissée demande
  confirmation en nommant la date et le reçu. **Jamais de blocage** : un
  client peut recommander le même matériel. Le numéro de reçu est de toute
  façon recalculé à chaque vente (`prochainNumeroVente`).
- **🧾 La remise d'une proforma SUIT sa vente, si le panier n'a pas bougé**
  (capture Timo, 30/09/2026 : proforma à 7 % faite par l'administrateur,
  reprise par le gérant, « 🔒 réservée à l'administrateur » à l'encaissement →
  « b, lance »). La limite des 3 % regardait QUI encaisse, jamais qui avait
  accordé la remise ; la commande avait déjà son exception, pas la proforma.
  Règle pure `remiseDeProformaGardee` / `panierNormalise` (calculs.js) : la
  vente reprend SA proforma (`proforma_id`) avec **les mêmes articles, les
  mêmes quantités, les mêmes prix, les mêmes remises de ligne et le même
  pourcentage** → la remise (générale ou de ligne) passe pour TOUT vendeur.
  Un article ajouté, une quantité ou un prix changé → la limite revient, et le
  refus DIT « ne vaut que pour son panier tel quel ». Deux lignes du même
  article au même prix comptent ensemble (le panier les fusionne). Une
  proforma sans `produit_id` sur chaque ligne (d'avant 2.101.135) n'ouvre
  rien. ⚠ La PROFORMA elle-même reste réservée à l'administrateur au-delà de
  3 % (rien d'ouvert de ce côté). ⚠ **LE COUPLE : `securite-33`**
  (`panier_normalise`, `panier_de_la_proforma`, SECURITY DEFINER) reprend
  `ventes_regles_roles` de securite-14 en entier et n'y ajoute que cette porte
  (deux lignes) — sans lui, l'écran laisse passer et la base refuse, tout le
  lot reste coincé. **Collé par Timo le 30/09/2026 (`true | true | true`).**
  Banc SQL (`tester-argent`, 219) éprouvé en retirant la comparaison du
  panier : quatre contrôles tombent ; banc de l'application
  (`verifier-cloisonnement`) éprouvé de même ; un contrôle RETOURNÉ
  (`critiqueRemises` ×2 avec le rôle, ×1 avec la proforma).
- **🧾 LA REMISE SE LIT SUR LA PROFORMA** (19/10/2026, Timo : « remise sur un
  proforma n'apparaît pas sur le fichier pdf… est-ce une bonne pratique ? » —
  non, réparé sans attendre et dit). Trois trous : le PDF (`genererProforma`)
  n'avait AUCUNE place pour la remise d'un ARTICLE (prix × qté ≠ total, sans un
  mot) → colonne **« Remise »** (verte, seulement s'il y en a une) ; **🖨️
  Réimprimer** ne passait ni sous-total, ni remise, ni mode → la proforma entière
  par `proformaPourDocument` (core.js : sous-total retrouvé dans les lignes d'une
  ancienne) ; le **mode « libre »** n'était pas RANGÉ sur la proforma (émise ni
  modifiée — `proformaModifiee` suit la nouvelle version) : la réimpression
  écrivait un pourcentage à décimales et une reprise repassait en %. Le texte
  WhatsApp lit `pctRemiseLisible` et la remise de chaque article. ⚠ Les
  proformas d'AVANT restent sans mode : leur remise libre se lit en % (à
  2 décimales). Rien à coller. Banc (+6, le PDF lu, un RETOURNÉ), éprouvé.
- **📋 LA FICHE DES ARTICLES SUR LA PROFORMA ET LE REÇU DE VENTE** (23/10/2026,
  « pour les pompes et convertisseurs, les caractéristiques peuvent apparaître
  sur les proformas et les reçus ? » → « a les 2, b lue au jour de
  l'impression, c à tous les articles »). Sous le nom, en petit gris, la ligne
  de `ficheLisible` (« 0,75 kW · 95 m · 1,5 m³/h · 220 V · hybride »,
  « 48 V · triphasé · mise en parallèle », « 51,2 V » d'une batterie) —
  `ficheDeLaLigne` / `lignesAvecFiche` (lib/pompes.js : l'article par son
  `produit_id`, sinon par son nom dans la boutique du document). **« a »** : la
  proforma (PDF `genererProforma` — `l.fiche` comme le devis — et impression,
  les TROIS chemins de 💰 Ventes passent `lignesAvecFiche`) et le reçu de vente
  (`imprimerRecu`, donc aussi son PDF `recu_pdf`), et le reçu d'une vente à
  crédit = celui de sa dette (`imprimerRecuVersement(…, { produits })`, que
  📋 Dettes et la réservation passent aussi). **« b »** : LUE dans le stock au
  moment de l'impression, **jamais rangée** sur la vente ni la proforma — une
  fiche corrigée change un document réimprimé. **« c »** : tout article
  renseigné. Une ligne sans fiche ne grandit pas. Les messages WhatsApp en
  texte n'ont pas bougé. Rien à coller. Banc (+7, le reçu et la proforma
  FABRIQUÉS), éprouvé (reçu, PDF, dette sans le stock) ; trois contrôles
  RETOURNÉS (les appels de Ventes). ⚠ Le compteur de chevauchements du banc
  ignorait « T* » (la 2e ligne d'une cellule) et criait à tort : il descend
  d'une ligne désormais. Chapitres 5, 8, 13.
- **✏️ Une proforma se MODIFIE** (Timo, 30/09/2026 : « rendre un proforma
  modifiable » → « a, 2 oui, 3 oui »). Bouton ✏️ Modifier sur sa ligne
  (💰 Ventes → 🧾 Proformas) : le panier se remplit comme 🛒 Vendre, un
  bandeau le dit, « 💾 Enregistrer la proforma modifiée » la REMPLACE (même
  id, **même numéro**) ; 🧾 et 🖨️ pendant la modification enregistrent aussi
  avant d'envoyer ou d'imprimer ; « 💳 Encaisser » est masqué pendant la
  modification ; rien ne part au client tout seul. **La trace** :
  `modifie_le`, `modifie_par`, `nb_modifications`, l'ancienne version dans
  `historique_modif` (ne rétrécit jamais), « ✏️ Modifiée le … par … » sur la
  ligne, journal « ancien total → nouveau ». Règles pures
  `critiqueModifProforma` / `proformaModifiee` / `auteurDeLaProforma` /
  `proformaAuDelaDuPlafond` (calculs.js), revérifiées DANS le geste sur la
  fiche fraîche : **a)** l'auteur (`par_id`, posé désormais à l'émission ;
  sinon le nom `par`) et l'administrateur ; **2)** une proforma ENCAISSÉE ne
  se modifie jamais (nouvelle offre = nouvelle proforma) ; **3)** au-delà de
  3 % (générale ou ligne), l'administrateur seul — sinon on changerait le
  panier en gardant la remise, puis on l'encaisserait par securite-33. Un
  article introuvable dans le stock refuse la modification (il disparaîtrait
  en silence). ⚠ **LE COUPLE : `securite-34`** reprend `proformas_regles_remise`
  de securite-14 et n'y ajoute que le point 3 ; **la base ne vérifie ni
  l'auteur ni l'encaissement** (c'est l'application). **Collé par Timo le
  30/09/2026 (`true | true`).** Bancs éprouvés (verrou retiré : trois contrôles
  SQL tombent ; encaissement ignoré : un contrôle tombe). Contrôles
  RETOURNÉS : `remiseExigeAdmin` ×4, `critiqueRemises` au rôle ×3,
  `critiqueEntreprise` ×4.
- **📤 Partager, sur TOUS les documents de l'aperçu** (14/09/2026, deux
  captures : « sur tous les fichiers générés par l'app, un bouton Partager à
  la place de "Aperçu avant impression", exclusivement sur téléphone ; sous
  Windows, en plus de ce bouton, garder toujours "Aperçu avant impression" »).
  Écrit UNE fois dans `PrintHost` (components/ui.jsx) : le document affiché
  devient un PDF (`pdfDeLApercu` : image du document par html2canvas, **rendu
  HORS ÉCRAN à la largeur d'une page, `LARGEUR_RENDU_PX` = 794, jamais à la
  largeur du téléphone** — deux captures du 14/09/2026 : le PDF partagé
  sortait étroit, tableau coupé — découpée en pages au format de l'aperçu,
  `dimensionsPage`, **la coupe cherche une ligne blanche**, `positionCoupe`,
  jamais au milieu d'une ligne ; **l'image est ROGNÉE au contenu réel**,
  `cadreContenu` — capture Timo : « les marges sont trop grandes », le reçu
  de 680 px était posé au centre du cadre de 794 px), nommé par la règle des
  documents (`nomFichierPartage`), remis à la **feuille de partage** du
  téléphone (`navigator.share`, WhatsApp / mail…) ; navigateur sans partage →
  le PDF est enregistré et on le dit. Le titre « Aperçu avant impression »
  est `hidden sm:block`. `navigator.share` et `html2canvas` n'existent que
  dans ui.jsx (le banc l'impose).
- **📞 Le devis et la proforma portent l'adresse, le TÉLÉPHONE et l'e-mail de
  la boutique** (26/09/2026, « pourquoi sur les proformas il n'y a pas le
  numéro de la boutique ? » → « b, lance » : proforma ET devis). Leur en-tête
  était écrit en dur (« Lomé, Togo », NIF, RCCM) alors que le reçu lit la
  fiche de la boutique. `enteteSociete(doc, logo, largeur, bq)` et la règle
  `coordonneesBoutique` (src/pdf.js) : avec la fiche → « BOUTIQUE — adresse »,
  « Tél · Email » (e-mail de BMI d'office, comme le reçu), « NIF · RCCM » ;
  sans fiche → l'en-tête d'avant. ⚠ **Toujours TROIS lignes** : le bandeau du
  titre est posé à 32 mm, le banc MESURE que l'en-tête reste au-dessus (le
  contrôle des textes ne voit pas un rectangle plein) et que le devis tient
  toujours sur une page. NIF et RCCM restent écrits UNE fois (`NIF_BMI`,
  `RCCM_BMI`). Les trois chemins de la proforma (PDF, impression,
  réimpression, `infoBq`) et son texte WhatsApp (ligne « BOUTIQUE — Tél »),
  et le devis de 📋 Tous les devis (la boutique du devis, sinon celle de son
  auteur). Rien à coller. Éprouvé : proforma sans fiche, en-tête qui
  descend sur le bandeau — chacune tombe.
  **« BMI TOGO » ne s'écrit plus au-dessus de la boutique** (capture Timo,
  26/09/2026 : « un peu surchargée », puis « et si on enlevait BMI TOGO… le
  logo fait déjà le job ») : avec une fiche, le TITRE est le nom de la
  boutique (`titreEntete`, src/pdf.js ; `.nom` de la proforma imprimée),
  comme sur le reçu — puis l'adresse, « Tél · Email » sur UNE ligne, « NIF ·
  RCCM » en petit gris. **Quatre lignes au lieu de sept.** Sans fiche (relevé,
  dossier personnel, PV, contrat, bon de ravitaillement), « BMI TOGO » reste.
  Éprouvé en remettant « BMI TOGO » : deux contrôles tombent.
- **Nom des documents : UNE règle** (`nomDocument` / `fichierPdf`, lib/core.js)
  → « Type - Client - Numéro ». **Zone de signature : UNE**
  (`components/ZoneSignature.jsx`, 440 × 300) pour les quatre emplacements.
- **Corbeille** : supprimer un chantier le met de côté 30 jours, restaurable
  par l'admin principal (⚙ Paramètres → 🗑), purge automatique ; aucun écran
  ne voit une fiche à la corbeille (`lib/corbeille.js`, séparée au chargement,
  refusionnée à l'écriture, comme la paie).
- **🗑 LES VENTES, LES ARTICLES ET LES PROSPECTS VONT AUSSI À LA CORBEILLE**
  (01/11/2026, « Lance 3 » → « A a, B oui, C oui »). `TABLES_CORBEILLE` porte
  `ventes`, `produits`, `prospects` ; supprimer = 30 jours, **motif
  obligatoire**, mêmes gardes qu'avant (« C oui » : vente et article =
  administrateur, prospect = administrateur ou commercial rattaché ; restaurer
  / effacer = le principal). **« B oui »** : une vente supprimée retire sa
  recette du tiroir (comme avant) ; restaurée, l'argent revient et les
  clôtures se recalent seules. **Sa dette liée sans versement la suit**
  (`mettreVenteALaCorbeille`, marque `supprime_avec_vente` : cachée dans la
  liste, restaurée et effacée AVEC la vente). **Un numéro de la corbeille reste
  réservé** (`prochainNumeroVente` / `prochainNumeroDette` lisent la corbeille) :
  une vente restaurée ne trouve jamais son numéro pris. Le serveur écarte les
  lignes marquées (tournées de 7 h et du soir, stock de l'assistant, relais du
  reçu) ; le droit à l'effacement suit `corbeille_ventes` et
  `corbeille_prospects`. ⚠ LE COUPLE : **`securite-49`** (poser la marque =
  qui pouvait supprimer ; la retirer, ou changer une fiche marquée = le
  principal) et **`site-catalogue-3-corbeille.sql`** (le site ne compte plus
  une vente à la corbeille ; un article à la corbeille vaut 0, « indisponible »).
  Bancs : `tester-argent` (+12), `tester-devis-chantiers` (+6),
  `tester-catalogue` (+8), `verifier-cloisonnement` (+12, deux RETOURNÉS :
  la dette liée, la numérotation), éprouvés. Chapitres 4, 5, 8, 23.
  **`securite-49` et `site-catalogue-3` en place sur la vraie base, confirmé
  par Timo le 09/11/2026 (lecture de vérification : `true | true`).**
- **🗑 UNE DETTE SUPPRIMÉE VA À LA CORBEILLE ; UNE DETTE QUI A REÇU DE
  L'ARGENT NE SE SUPPRIME PAS** (12/10/2026, « a+b lance »). Le matin même,
  Timo avait supprimé la dette de POUDAMA (TER-DET-2026-0001, 354 900 F,
  354 000 F versés en espèces le 07/10 à 18:20, 900 F restants) : effacée pour
  de bon AVEC son versement (les règlements vivent DANS la dette), le tiroir
  de DEMAKPOE est passé de 115 200 à −238 800 F et cinq clôtures sont devenues
  « dépassées ». **Remise par un SQL collé par Timo** (ligne tirée de sa
  sauvegarde automatique du 11/10, ticket `dettes:x82gm8a1mumv6pvz` retiré de
  `tombstones`, essayé sur base jetable). **« b »** :
  `critiqueSuppressionDette` (lib/corbeille.js) refuse dès que `paye` > 0 ou
  qu'un versement est inscrit, revérifiée DANS le geste sur la fiche fraîche
  ET par `mettreALaCorbeille` elle-même. **« a »** : `dettes` dans
  `TABLES_CORBEILLE` — 30 jours, motif obligatoire (`supprime_motif`),
  restauration et effacement définitif au principal (⚙ Paramètres → 🗑) ; la
  tournée de 7 h écarte les dettes marquées (le serveur lit les lignes
  brutes) ; le droit à l'effacement anonymise aussi `corbeille_dettes`, sans
  qu'une dette à la corbeille ferme sa porte. 💰 Ventes : une vente dont la
  dette a reçu de l'argent ne se supprime plus (le refus renvoie à ↩ Reprise).
  ⚠ **Aucun déclencheur serveur** ne garde le geste (la base ne protège une
  dette qu'à l'EFFACEMENT, administrateur) — dit à Timo, rien à coller.
  ⚠ Toujours vrai, dit à Timo : supprimer une VENTE payée comptant retire
  aussi sa recette du tiroir (pas demandé). Banc (+10), éprouvé (« b » retiré
  de la règle, effacement direct remis dans l'écran, tournée qui lit la
  corbeille). Chapitres 5, 7, 23 et le guide administrateur à jour.
- **🏷 LE TITRE DU BANDEAU D'UN DEVIS** (08/11/2026, capture Timo « DEVIS — Solaire » :
  « DEVIS solaire anti délestage, DEVIS garage coulissant… » → « b », « oui lance b »).
  Règle pure **`lib/titreDevis.js`** (sans import) : `titreAutoDevis` — le type
  réel d'un portail (« Portail coulissant », « Rideau métallique » ; avant, tout
  portail s'écrivait « Garage »), le NOM du métier d'un devis sans calcul
  (`domaineParId`, jamais « Autre » s'il y en a un vrai, sinon la catégorie),
  « Solaire » sinon. Case **« 🏷 Titre du devis »** (`BlocTitreDevis`, Partages.jsx,
  dans `BlocsFinDevis`, trois volets) : montre l'automatique tant qu'on n'y touche
  pas, 50 caractères au plus, « ↺ Titre automatique ». Le devis ne range QUE le
  titre tapé (`titre_devis`, `titreARanger` — égal à l'automatique ou vide = rien :
  il suit le type) ; relu à la reprise, remis par « 🆕 Nouveau devis » ; le PDF
  (`donneesPdfDuDevis`, 📋 Tous les devis — UNE fabrique, aussi l'espace client et
  le PDF joint) écrit `titreDuDevis`. ⚠ Sur le téléphone d'un client, un métier
  renommé dans ⚙ Paramètres se lit sous son nom d'origine (il ne reçoit pas les
  boutiques). Le message WhatsApp ne change pas. Les devis d'avant prennent
  l'automatique. Rien à coller. Banc (+5, le PDF RENDU), éprouvé ; quatre
  contrôles RETOURNÉS. Chapitres 11 et 12.
- **📑 LE DOCUMENT TECHNIQUE D'UN DEVIS SOLAIRE** (16/11/2026, Timo, après le mémo de Winners Network et sa propre offre HiKCo : « un système de téléchargement d'un document technique… ce qui se fait aujourd'hui reste inchangé… juste en additionnel » → « ta recommandation, lance » : **A a** ceux qui sortent déjà « 📄 Devis PDF », jamais le client ; **B b** l'implantation est UNE phrase libre ; **C a** ni photos ni plans (rien rangé, décision du 20/09) ; **D b** garanties lues sur les fiches + tableau d'entretien standard ; **aucun prix** ; solaire d'abord, portail / pompage ensuite). Règle pure **`lib/documentTechnique.js`** (lit le devis rangé et les articles de SA boutique, relit `lib/solaire.js` — jamais un second calcul), PDF `genererDocumentTechnique` (src/pdf.js, mêmes briques, le septième document), bouton rond **📑** sur la ligne d'un devis solaire dans 📋 Tous les devis (`genererDocumentTechniqueDuDevis`, TousLesDevis.jsx). **Rien n'est écrit** : la question d'implantation n'est pas enregistrée (vide = « à confirmer lors de la visite technique »). Le volet solaire range maintenant `soleil` dans `besoins` (un devis d'avant retombe sur 5 h et le document le dit). Le régulateur n'est dit que si le devis en porte un. ⚠ Pas de câbles ni de protections calculés (la distance toiture–local n'existe pas dans l'application : proposé, « c » non retenu). Rien à coller. Banc `verifier-cloisonnement` (+17, le PDF FABRIQUÉ lu ; éprouvé : un prix dans le PDF, un prix lu, le bouton sans garde, un `save` dans le geste, un calcul faux — chacun tombe) ; trois contrôles RETOURNÉS (huit `doc.save`, sept en-têtes et bandeaux, cinq pieds de page). Chapitres 11 et 13 à jour.
- **📑 LA SUITE DU DOCUMENT TECHNIQUE (17/11/2026, « 1, 2 et 5 », puis son idée du « 🧩 Complément de la fiche » → « A a, B après, C liste, D oui »)** — 2.101.759 : la colonne « Caractéristiques » du matériel se remplit (la fiche de l'article d'abord, sinon ce que le NOM dit : « 550 W », « 51,2 V · 300 Ah », « 6 kW · hybride » ; une fiche technique rangée s'annonce, sans son lien) ; bloc **« 7. Validation »** (« Établi par — pour BMI Togo » : nom, signature personnelle, cachet — « Lu et approuvé — le client » : nom, signature, date) ; la page 2 n'est plus vide. 2.101.760 : **le complément de la fiche** — règle pure `lib/complementTechnique.js` (sans import), formulaire `components/ComplementTechnique.jsx`. Bouton **« 🧩 Complément de la fiche »** en bas du volet ☀️ Solaire (`r.complement`, rangé par `construireDevis` dans `complement_technique` AVEC sa trace `par` / `par_id` / `le`, **seulement s'il est renseigné** : un devis d'un autre volet ou d'avant est identique ; revient à la reprise et au brouillon, effacé par « 🆕 Nouveau devis ») et bouton rond **🧩** sur la ligne d'un devis solaire de 📋 Tous les devis (`enregistrerComplement`). **« A a »** celui qui a établi le devis, l'administrateur, le responsable commercial (`peutCompleterFiche`) ; **« B après »** permis **même sur un devis validé ou payé** (il ne change ni le matériel, ni le prix, ni le statut — le banc compare lignes, total, statut) ; revérifié DANS le geste sur la fiche FRAÎCHE (`devisDans`), droit puis valeurs (`critiqueComplement` : une valeur illisible est DITE, jamais écartée en silence). **« C liste »** : sections 4, 6, 10, 16, 25, 35, 50, 70, 95 mm² (une section hors liste est écartée par `nettoyerComplement`). **« D oui »** : solaire seulement. Contenu : implantation (support, orientation, inclinaison, local technique, distance champ → local), montage (panneaux en série, lignes en parallèle — avertissement, jamais un refus, si série × parallèle ≠ panneaux du devis), trois câbles (section + longueur), sept protections (case + calibre), une précision libre. **La question posée au téléchargement du document est RETIRÉE** (`documentTechnique(devis, { produits })` lit le complément ; `implantation` n'existe plus). Section 5 du PDF « Implantation, câblage et protections » : ce qui manque s'écrit « à confirmer », la phrase « à valider par le technicien lors de l'installation » ; sans complément, le document est celui d'avant. ⚠ **L'application n'invente ni ne contrôle aucune section** (elle ne sait pas si 6 mm² suffit pour 30 m) — une règle de calcul de câble n'a PAS été construite : elle demande la règle de BMI. ⚠ Le complément n'est PAS gardé par le brouillon local du volet au F5 (comme la remise ou le NB). **Rien à coller dans Supabase** : la base ne garde sur un devis que la validation et le plan de règlement (`securite-6`) — vérifié par `tester-devis-chantiers` (+2, 138). Bancs `verifier-cloisonnement` (+14, le formulaire RENDU par `scripts/_rendu-complement.jsx`, éprouvé en remettant six fautes : droit ouvert à tous, section hors liste gardée, le complément qui touche au statut, geste sans revérification, champ écrit même vide, PDF qui ignore le complément) ; quatre contrôles RETOURNÉS (`nomCourtSurDocument` ×3, la case « Avec installation » — `setComplement` —, le geste du document sans question, l'implantation tapée). **Pas construit, proposé** : une fiche « installation RÉALISÉE » à la réception du chantier (numéros de série, mesures, date de mise en service, matériel réellement sorti) pour remettre au propriétaire — ce document-ci décrit ce qui est PRÉVU ; un titre « Document technique du devis — installation prévue » a été proposé, pas demandé. Chapitres 11 et 13 à jour.
- **🛡 FUSIBLE DC, QUANTITÉ ET PROTECTIONS LIBRES** (18/11/2026, capture Timo du complément : « ajouter fusible DC et une ligne pour la quantité, avec un bouton autre pour en ajouter librement » → « ça peut dépasser 10, pas de limite ») : `fusible_dc` après le disjoncteur DC (huit protections), `qte` (1 à 1 000) à côté du calibre de chaque protection cochée, et « ➕ Autre protection » (`protections_libres`, nom 60 caractères, calibre, quantité, ✕) SANS limite de nombre ; une ligne sans nom est écartée, un calibre ou une quantité sans nom est DIT (`critiqueComplement`). Le PDF du document technique gagne la colonne « Qté » et écrit les protections libres. Rien à coller. Banc `verifier-cloisonnement` (+4, 3196 ; un RETOURNÉ — sept → huit protections), éprouvé (limite de 10 remise : il tombe). Chapitre 11 à jour.
- **🖨 LE DEVIS IMPRIMÉ SANS COMPTE** (15/10/2026, « Ab, Ba, Ça, Da », puis
  « b ») : Timo, « imprimer un devis sans création de compte, ensuite l'envoyer
  dans client installé pour programmer l'installation avec tout ce qui suit ».
  Un devis vit dans une fiche client (`users[].devis`) : on la crée quand même,
  **FERMÉE** — `sans_acces: true` (`estSansAcces` / `MESSAGE_SANS_ACCES`,
  lib/identiteClient.js, lue par le serveur ; `ouvrirAcces`, comptesClients.js :
  pose `sans_acces: false`, jamais un champ retiré). Ses identifiants existent et
  ne lui sont JAMAIS envoyés ; la connexion est refusée (chercher-compte,
  sync-auth, Connexion.jsx, APRÈS le mot de passe) ; elle n'est ni dans
  👥 Utilisateurs ni proposée comme destinataire (sauf la sienne quand on reprend
  son devis) ; aucun message « nouveau client » aux administrateurs.
  - **« D a »** : « 🖨 Imprimer le devis (sans l'envoyer) » dans le cadre d'envoi
    des trois volets, **tout administrateur** (`imprimer`, useEnvoiDevis,
    `refuserSaufAdmin` dans le geste) : client choisi ou ➕ Nouveau client, une
    question, le devis RANGÉ par LA règle de l'envoi (`rangerDevisChezLeClient`,
    Partages.jsx — remise, signatures, cf. visite, espace, trace), marque
    `imprime`, puis le PDF par LA fabrique de « 📄 Devis PDF »
    (`genererPdfDuDevis`, TousLesDevis.jsx, chargée par `import()` — cycle
    TousLesDevis → Garage → Partages). Rien n'est envoyé.
  - **« A b »** : 📋 Tous les devis, pastille « 🖨 Sans compte » ; repris par
    « ✏️ Modifier (puis réimprimer) », classable, complétable (sans envoi) ;
    **jamais relancé** (bouton, geste, bande, ni le 8e jour — relanceAutoDevis) ;
    pas de « Demander une modification au client » (il ne peut pas accepter).
  - **« B a »** : « 🖨 Imprimer pour signature papier » puis « 📝 Signé sur
    papier » → ✅ Validé + commande dans la boutique choisie ; pour CE devis,
    ouvert à **tout administrateur** (`papierOuvertATousLesAdmins`) — la
    signature à l'écran et tout autre devis restent au principal.
  - **« C a »** : la fiche 🏠 Clients installés naît à l'encaissement, comme
    pour tout devis (dépôt chantier, achats, PV, commission : rien de changé).
  - **« b »** : « 💰 Encaisser » sur la ligne d'un devis ✅ Validé dont la
    commande attend (`commandeAEncaisser`), l'administrateur : la commande passe
    validée comme dans 🧾 Commandes, 💰 Ventes s'ouvre (`onEncaisserCommande`,
    App.jsx) — pour TOUT devis validé, pas seulement sans compte.
  - **Son espace s'ouvre** (une question, ses identifiants partent du numéro BMI)
    par « 📲 Envoyer par WhatsApp » d'un devis, « 🙋 Créer un client » ou
    « Convertir » d'un prospect sur son numéro — jamais un doublon. **Et 👥 Utilisateurs →
    ➕ Nouvel utilisateur → Client** sur son numéro (17/10/2026, « corrige
    Utilisateurs pour ouvrir la fiche existante ») : avant, un SECOND compte
    vide naissait et le devis restait dans la fiche fermée ; la fiche fermée
    est cherchée dans l'espace REGARDÉ et OUVERTE, rien n'est fabriqué. **Un
    compte OUVERT sur le même numéro est REFUSÉ** (« oui refuse aussi le
    doublon », le même jour — la règle de 🙋 Créer un client, `memeNumero`,
    espace regardé). **« a » : la fiche fermée se MONTRE dans « 🧲 Comptes
    prospects »** (le bouton la comptait sans la montrer) et dans la
    recherche, pastille « 🖨 Sans compte » (`data-fiche-sans-acces`) et la
    phrase pour lui ouvrir son espace ; elle reste hors de toute liste de
    RÔLE et des connexions (`fichesFermees`, Utilisateurs.jsx). Banc +5 (l'écran
    RENDU : onglet, recherche, liste Clients ; props `roleInitial` /
    `rechercheInitiale` pour le banc seul), éprouvé ; trois contrôles RETOURNÉS. 📋 Clients
    lui envoie le mot de fidélité SANS les lignes de l'espace.
  - Rien à coller (une fiche client n'est pas gardée par `securite-39` au-delà du
    mot de passe ; elle naît avec ses identifiants). Banc (+12, dont 📋 Tous les
    devis et le volet RENDUS, la relance du 8e jour exercée), éprouvé (relance
    remise, papier fermé, fiche née ouverte) ; onze contrôles RETOURNÉS
    (cloisonnement ×8, whatsapp ×3). Chapitres 3, 4, 11, 13, 14.
- **🗑 Supprimer un devis ⏳ Proposé** (26/09/2026, « Pourquoi un
  administrateur principal ne peut pas supprimer un devis proposé ? » → « a,
  lance ») : bouton 🗑 Supprimer dans 📋 Tous les devis, **administrateur
  PRINCIPAL seul, devis ⏳ Proposé seul** (validé, payé, corrigé, en
  modification, rejeté : jamais — `critiqueSuppressionDevis`, revérifiée DANS
  le geste sur la fiche fraîche, `critiqueSuppressionDevisDans`), **motif
  obligatoire**, ligne de journal (client, montant, date, motif, qui). Le devis
  part à la **corbeille 30 jours** : famille IMBRIQUÉE (`FAMILLE_DEVIS`,
  `corbeille_devis`) — un devis vit dans `users[].devis`, la séparation et la
  fusion vont le chercher dans chaque fiche client ; la ligne de corbeille
  porte `corbeille_client_id` / `corbeille_client_nom` (où la remettre), retirés
  à la fusion et à la restauration. Restauration refusée si le client a
  disparu (`critiqueRestauration`) ; l'effacement d'un client emporte ses
  devis de la corbeille. ⚠ **Le serveur lit les fiches BRUTES** (la tournée du
  matin) : `devisAtteintLeSeuil` / `devisARelancer` écartent un devis marqué
  (`estSupprime`). Les messages WhatsApp déjà partis restent ; la fiche d'un
  prospect garde son lien. ⚠ **Aucun déclencheur serveur ne garde ce geste**
  (`users_regles_devis` ne regarde que le passage à « validé ») : c'est
  l'application qui décide — dit à Timo. Rien à coller.

- **📁 Classer un devis sans suite** (26/09/2026, après « un devis expiré
  peut saturer la base ? » — non, mesuré chez lui : 20 Mo sur 500, 22 devis,
  456 Ko pour comptes et devis — puis « conserver quelque trace sinon le
  supprimer ? » → « a, auteur admin et resp com, lance »). Règle pure
  **`lib/devisSansSuite.js`**. Bouton « 📁 Classer sans suite » dans
  📋 Tous les devis, **devis ⏳ Proposé seul**, **celui qui l'a établi (par
  `par_id`), l'administrateur, le responsable commercial** — revérifié DANS
  le geste sur la fiche fraîche, **motif obligatoire**, ligne de journal.
  Le devis **reste ENTIER** : statut `sans_suite` + `sans_suite = { le, par,
  par_id, motif }`. Il **sort de « 📋 Tous »** (la liste active) et se range
  sous l'onglet **« 📁 Sans suite »** ; il ne compte plus dans la pastille
  rouge. Tout ce qui regarde « propose » l'exclut d'office : plus de
  validation par le client (l'espace client dit « ce devis n'est plus
  d'actualité… écrivez-nous », **jamais le motif interne**), plus de relance
  (main, 15 jours, 8e jour), plus de pastille « offre expirée », plus
  modifiable ; `validerDevis` le refuse aussi. **« ↩ Rouvrir le devis »**
  (mêmes personnes) : il redevient ⏳ Proposé tel qu'il était, le classement
  passe dans `historique_sans_suite` (ne rétrécit jamais) ; l'offre date
  toujours du jour du devis — pour de nouveaux prix, « ✏️ Modifier et
  renvoyer ». La **suppression reste** au principal, pour les vraies erreurs.
  ⚠ Aucun déclencheur serveur ne garde ce geste (comme la suppression) : c'est
  l'application qui décide. Rien à coller. Banc (`verifier-cloisonnement`,
  15 contrôles), éprouvé en remettant quatre fautes (motif facultatif, les
  classés dans « Tous », la validation qui les accepte, tout le monde qui
  classe) : chacune tombe.

### ⌛ L'OFFRE EXPIRÉE ET LA RELANCE AUTOMATIQUE DU 8e JOUR (26/09/2026)
- Timo : « après combien de temps un devis est supprimé chez le client si le
  client n'a pas validé ? » — **jamais** : la mention « Offre valable 15
  jours » du PDF ne commandait rien. Deux voies proposées (a : expiré, plus
  validable · b : validable, mais « prix à confirmer ») → **« B, lance »**.
  Puis : « après 8 jours sans validation, une relance automatique avec
  informations d'expiration après 15 jours » → **« texte ok, une seule
  relance, lance »**.
- **Option « b »** : `finOffre` / `offreExpiree` / `phraseOffreExpiree`
  (lib/rappels.js, `VALIDITE_OFFRE_JOURS` = 15). Le 15e jour est encore
  valable, l'offre expire le lendemain ; **⏳ Proposé seulement**. Rien n'est
  bloqué ni supprimé : bandeau ambre et phrase dans la confirmation de
  l'espace client (`data-offre-expiree`), pastille « ⌛ Offre expirée — prix
  à confirmer » dans 📋 Tous les devis, rappel dans la signature en boutique.
  **À la validation** (`validerDevis`), la marque `offre_expiree_a_validation`
  reste sur le devis (pastille « ⌛ Validé après expiration ») et le journal
  le dit — sinon le vendeur ne le saurait plus à l'encaissement.
- **La relance automatique** : règle pure `lib/relanceAutoDevis.js`, envoyée
  par la **tournée de 7 h** (`api/rappels-du-matin.js`), modèle
  **`relance_devis_expiration`** (MARKETING, 5 trous : client, domaine,
  montant, date, fin — `TEXTE_RELANCE_EXPIRATION`, texte validé par Timo).
  **Serveur seul** (pas dans `MODELES_EN_SERVICE`, comme l'alerte).
  - Du **8e au 15e jour** (une tournée manquée rattrape le lendemain ; après
    le 15e, on n'annonce pas une date passée). **UNE seule** : `relance_auto_le`
    sur le devis ET la ligne du fil (qui ne se réécrit jamais) l'empêchent.
    Pas si le devis a déjà été relancé à la main (`relance_le`). Elle NE
    touche PAS `relance_le` : le rappel « 15 jours sans réponse » reste.
  - ⚠ **Le mur** : jamais un devis marqué formation, un compte de formation,
    bloqué ou sans numéro.
  - ⚠ **Rien n'est écrit tant que WhatsApp n'a pas accepté** ; refusé (modèle
    pas encore approuvé…) → journal Vercel, on retente le lendemain. Après
    l'envoi : la ligne dans 📲 WhatsApp (sans propriétaire), la fiche légère,
    et la marque sur le devis (fiche RELUE juste avant, `updated_at` posé).
    La relance ne dépend pas de la clé des notifications.
  - Pastille « 🤖 Relancé automatiquement le … » dans 📋 Tous les devis.
- **↻ UNE RELANCE NON REÇUE SE RETENTE UNE FOIS, ET LE DIT** (16/10/2026,
  capture d'ONG : relance acceptée par WhatsApp puis ❌ 131049 « limite les
  messages commerciaux » ; « les deux, lance »). **« a »** : 📋 Tous les devis
  lit la DERNIÈRE ligne du fil (`etatRelanceAuto`) et écrit en rouge « 🤖 Relance
  automatique non reçue le … (limite de WhatsApp) — appelez le client »
  (`data-relance-auto-non-recue`, motif au survol), jamais « Relancé
  automatiquement ». **« b »** : la tournée de 7 h la retente **UNE fois, le
  lendemain** (`relanceAutoARetenter`, `MAX_ESSAIS_RELANCE_AUTO` = 2) — seulement
  sur un ❌ posé par WhatsApp (sans nouvelle : rien), dans la fenêtre du 8e au
  15e jour, ⏳ Proposé, jamais relancé à la main, ligne pas à la corbeille ;
  seconde ligne du fil, `relance_auto_le` à la date du nouvel essai. ⚠ Le second
  essai peut être refusé pareil (dit à Timo), ~14 F. Un « Relancer » à la main
  serait lui aussi marketing. Rien à coller. Bancs ㉛ (+6) et
  `verifier-cloisonnement` (+1, la ligne RENDUE), éprouvés. Chapitre 13.
- **À faire par Timo : créer `relance_devis_expiration` chez YCloud**
  (marketing, fr, le texte ci-dessous). ~14 F la relance. Rien à coller dans
  Supabase. Banc ㉛ (`verifier-whatsapp`, 22 contrôles), éprouvé en remettant
  quatre fautes (deux relances, le mur ouvert, relance après expiration,
  offre expirée un jour trop tôt) : chacune tombe. Trois contrôles RETOURNÉS
  (dix-sept modèles, quatorze lignes, deux modèles serveur seul).
  > Bonjour {{1}}, votre devis BMI TOGO {{2}} de {{3}}, établi le {{4}}, est
  > valable jusqu'au {{5}}. Passé cette date, les prix devront être
  > confirmés. Pour le valider, ouvrez votre espace sur gestion.bmitogo.com ou
  > répondez simplement à ce message. Merci de votre confiance. BMI TOGO

### ✓✓ LES COCHES D'UN MESSAGE PARTI DU NUMÉRO BMI (26/09/2026, « oui, lance »)
- Capture Timo du WhatsApp du téléphone BMI (le reçu de LDJEMEK SOLAR, sans
  coche) : « pourquoi ça ne coche pas ? toujours ça dépend de Meta ? » —
  **oui** : cette bulle est une COPIE que Meta dessine, l'application n'y
  écrit rien, **et ça ne changera pas**. Puis « explique-moi comment ça
  marcherait » → « et dans WhatsApp Messenger ? » (non : les coches se lisent
  dans l'application BMI, jamais sur le téléphone BMI, et le client n'en voit
  jamais sur un message reçu) → **« oui, lance »**.
- Règle pure **`lib/suiviEnvoi.js`** (lisible par le serveur). À l'envoi,
  YCloud rend un numéro de suivi (`id`, et le `wamid` de Meta) : **il se range
  sur la ligne du fil** (`wa_envoi_id`, `wa_wamid`, `wa_statut` à « envoyé »)
  par `champsEnvoi` — les deux fabriques (`messagesAvecLigneEnvoi`,
  `messagesAvecLigneAcces`, qui reçoivent `envoi: r`), la réponse libre et
  « ✍️ Écrire » de 📲 WhatsApp, l'assistant et la relance du 8e jour (serveur).
  Un envoi sans numéro (repli, formation, messages d'AVANT) n'a pas de coche.
- **Meta prévient par l'adresse d'arrivée** (`api/whatsapp-entrant.js`) :
  `lireStatut` reconnaît la nouvelle (`whatsappMessage.status` : sent,
  delivered, read, failed) **AVANT** de lire un message de client ;
  `traiterSuivi` retrouve la ligne par son numéro (filtre nettoyé par
  `valeurSure`), ne réécrit QU'ELLE, `updated_at` dans la ligne et la fiche.
  ⚠ **Les coches ne reculent jamais** (`statutApres`, rang envoyé < échec <
  reçu < lu). ⚠ **Une nouvelle arrivée avant sa ligne** (le téléphone n'a pas
  fini d'écrire) répond **503** pour que YCloud la renvoie, pendant 15 minutes
  (`ATTENTE_LIGNE_MIN`), puis 200. ⚠ Une nouvelle de suivi ne prévient
  personne et ne réveille pas l'assistant. Un téléphone qui réécrit ensuite la
  ligne (il la marque lue) passe par la fusion à trois de src/sync.js.
- **L'affichage** : `CochesEnvoi` (ui.jsx, dessinées UNE fois) — ✓ parti,
  ✓✓ gris arrivé, ✓✓ bleu lu, ❌ non reçu **avec le motif en français** (LA
  règle `traduireMotifWhatsApp`, un motif inconnu reste tel quel). Dans le
  fil de 📲 WhatsApp, et sur la ligne de 💰 Ventes, 📋 Dettes et 📋 Tous les
  devis (`dernierEnvoiPour`, le dernier message suivi de cette vente, dette,
  devis). ⚠ **Ce qu'un appareil ne reçoit pas, il ne le voit pas** : une
  conversation confiée à un collègue ne descend pas (`securite-28`), donc ses
  coches non plus sur la ligne de la vente — l'administrateur voit tout.
- ⚠ **« Lu » n'est pas garanti** : un client qui a coupé les confirmations
  de lecture reste à ✓✓ gris pour toujours. ⚠ **La forme exacte du paquet de
  YCloud n'a pas pu être vérifiée d'ici** : le premier vrai reçu dira si la
  lecture est juste (le journal Vercel montre ce qui a été ignoré, et
  pourquoi).
- **À FAIRE PAR TIMO** : dans la console YCloud, sur la MÊME adresse que les
  réponses des clients, cocher l'événement du **statut des messages**
  (« whatsapp.message.updated »). Sans ça, rien n'arrive et aucune coche ne
  bouge. Coût : rien (Meta ne fait pas payer ces nouvelles). **Rien à coller
  dans Supabase.**
  ✅ **FAIT LE 12/10/2026, ET ÇA MARCHE** (Timo : « les coches viennent en
  bleu ») : jusque-là l'adresse YCloud n'avait QU'UN événement coché (« 1
  selected », les messages entrants) — toutes les lignes restaient à ✓. Coché,
  « 2 selected ». La forme du paquet de YCloud lue par `lireStatut` est donc
  CONFIRMÉE par un vrai message. Les messages partis AVANT restent à une
  coche (Meta ne renvoie pas leurs nouvelles). **Si les coches s'arrêtent un
  jour, regarder d'abord ce réglage** (✏️ sur l'adresse → Events).
  ⚠ Une conversation de 📲 WhatsApp est rangée sous un NUMÉRO : changer le
  numéro d'une fiche ne déplace pas l'ancienne conversation (le message est
  réellement parti à l'ancien numéro) ; le suivant ouvre une nouvelle ligne.
- Banc ㉜ (`verifier-whatsapp`, 24 contrôles), dont un APPEL réel de
  l'adresse d'arrivée ; éprouvé en remettant cinq fautes (coches qui
  reculent, nouvelle ignorée, filtre non nettoyé, écran qui oublie son envoi,
  coches jamais dessinées) : chacune tombe. Cinq contrôles RETOURNÉS (les
  appels portent `envoi: r`).

### 🔧 LE RAPPEL D'ENTRETIEN AUTOMATIQUE (26/09/2026, « 5 », « 10 jours », « texte ok », « 6 mois »)
- Après la comparaison avec les autres logiciels. La case « Prochain
  entretien » d'un chantier ne prévenait personne. Règle pure
  **`lib/rappelEntretien.js`** (lisible par le serveur), envoyée par la
  **tournée de 7 h** (`api/rappels-du-matin.js`, qui lit désormais
  `clients_installes`).
- **Du 10e jour avant la date au jour même** (une tournée manquée rattrape ;
  une date passée ne s'annonce plus). DEUX gestes **indépendants** :
  - **au client**, le modèle **`rappel_entretien`** (UTILITY, 3 trous : nom,
    installation en minuscules — « Autre » ou rien → « BMI TOGO » —, date ;
    `TEXTE_RAPPEL_ENTRETIEN`, mot pour mot chez Meta). **Serveur seul**, pas
    dans `MODELES_EN_SERVICE`. Écrit (ligne du fil, fiche légère) **APRÈS**
    l'accord de WhatsApp ; refusé → on retente le lendemain ;
  - **une tâche ✅** (`auto: "entretien"`, échéance = la date) pour **le chef
    de CE chantier**, sinon le chef prévu, sinon le premier de l'équipe,
    sinon l'administrateur principal, **avec sa notification** — même sans
    numéro de client : l'entretien se fait quand même. Fiche du responsable
    RELUE avant d'écrire.
- ⚠ **UNE FOIS PAR DATE** : la marque `rappel_entretien = { date, whatsapp_le,
  tache_le, tache_pour }` sur le chantier (jamais posée si la date a changé
  entre-temps), plus deux filets qui ne se réécrivent pas (la ligne du fil :
  modèle + `chantier_id` + `entretien_date` ; la tâche déjà posée). Une
  NOUVELLE date rouvre le rappel.
- ⚠ **LE MUR** : jamais un chantier de formation (sa marque, la boutique de
  sa vente ou de sa dette, le compte du client). Compte client bloqué →
  rien au client, la tâche part. Corbeille et 🛠 travaux à crédit : jamais.
- **« ✅ Entretien fait »** dans 🏠 Clients installés (**administrateur** —
  la date d'entretien est un champ de la fiche qu'il est seul à écrire,
  `refuserSaufAdmin` dans le geste) : la date faite, la prochaine proposée à
  **+6 mois** (`dateApresMois`, 31/08 → 28/02 ; vide = aucune), l'entretien
  se garde dans `entretiens` (liste qui ne rétrécit jamais), et la tâche
  automatique de cette date passe « validée ». Sous la date : « 📲 Client
  prévenu le … », « ✅ Tâche : KOSSI », « Dernier : … ».
  ⚠ **Le chef qui fait l'entretien coche sa tâche ; c'est l'administrateur
  qui note « Entretien fait »** (à dire à Timo).
- **À faire par Timo : créer `rappel_entretien` chez YCloud** (utility, fr).
  ~4 F le message. **Rien à coller dans Supabase.** Banc ㉝ (15 contrôles),
  éprouvé en remettant quatre fautes (le mur ouvert, la marque d'une autre
  date comptée, la fenêtre à 11 jours, la tâche écrite sans relire) : chacune
  tombe. Trois contrôles RETOURNÉS (dix-huit modèles, quinze lignes, trois
  modèles serveur seul) ; `demanderDate` ×6 dans verifier-cloisonnement.

### ⭐ LA DEMANDE D'AVIS GOOGLE APRÈS LA RÉCEPTION (26/09/2026, « 6 », « 10 jours », « oui, lance le 6 »)
- Règle pure **`lib/demandeAvis.js`** (lisible par le serveur), envoyée par
  la **tournée de 7 h** (`demanderLesAvis`, api/rappels-du-matin.js). Modèle
  **`demande_avis`** (MARKETING, 3 trous : nom, installation en minuscules,
  LIEN — `TEXTE_DEMANDE_AVIS`, **le texte de Timo mot pour mot**, avec
  « INSTALLATION » en capitales et ses retours à la ligne). **Serveur seul**.
- **Du 10e au 40e jour après `receptionne_le`** (PV signé, forcé ou réception
  automatique), statut `receptionne` seulement. ⚠ **Le 40e jour est une
  fenêtre, pas un détail** : sans elle, le premier matin aurait écrit à TOUS
  les chantiers réceptionnés depuis des mois.
- ⚠ **UNE FOIS PAR CHANTIER, POUR TOUJOURS** : `avis_demande_le` sur le
  chantier (fiche RELUE avant d'écrire) et la ligne du fil (modèle +
  `chantier_id`). Rien n'est écrit tant que WhatsApp n'a pas accepté ;
  refusée → retentée le lendemain.
- ⚠ **LE MUR** : jamais un chantier de formation (`chantierDeFormation`,
  la règle du rappel d'entretien), jamais un compte bloqué, jamais sans
  numéro, jamais des 🛠 travaux à crédit, jamais la corbeille.
- **Le lien** : d'office celui donné par Timo (`LIEN_AVIS_GOOGLE_DEFAUT` =
  https://share.google/7LY5N6ctSmah0mlYY) ; ⚙ Paramètres → 🤖 Assistant →
  « ⭐ Demande d'avis Google » (administrateur PRINCIPAL, revérifié dans le
  geste) le change ou le **coupe** (`avis_google = { lien, coupe }` sur les
  boutiques RÉELLES — un réglage posé en formation ne compte pas). Rien à
  coller. Le chantier dit « ⭐ Avis demandé le … » sous sa date d'installation.
- ⚠ Dans son exemple, Timo avait écrit « BMI togo https://… » pour le trou
  3 : le trou ne porte QUE le lien (le texte dit déjà « BMI TOGO »).
- **À faire par Timo : créer `demande_avis` chez YCloud** (marketing, fr).
  ~14 F. Banc ㉞ (`verifier-whatsapp`, 10 contrôles), éprouvé en remettant
  quatre fautes (balayage sans limite de 40 jours, le mur ouvert, une seconde
  demande, le réglage lu en formation) : chacune tombe. Trois contrôles
  RETOURNÉS (dix-neuf modèles, seize lignes, quatre modèles serveur seul).

### 📦 LA QUANTITÉ À COMMANDER D'APRÈS LE RYTHME DES VENTES (26/09/2026, « 3 », « 3a »)
- « ⚠ À réapprovisionner » (📦 Stocks) ne regardait que le SEUIL. Depuis :
  `articlesAReapprovisionner(db, stock, bq, { jours, couverture })`
  (calculs.js) compte ce qui est **parti sur les 30 derniers jours**
  (`JOURS_RYTHME_VENTES`, aujourd'hui compris : lignes de vente sauf
  `deja_sorti`, sorties de 🛠 travaux nettes de leurs retours, moins les
  reprises client ; une entrée n'est pas une vente — `venduParProduitSurPeriode`,
  UN passage pour tous les articles) et propose **à commander = ce qui se
  vendra pendant la durée visée − le reste**.
- ⚠ **Le seuil reste un PLANCHER** : un article sous son seuil apparaît
  toujours ; un article qui ne se vend pas garde l'ancienne règle seule.
  Rangé par « tient encore ≈ N jours » (le plus court en tête).
- Colonnes « Vendu 30 j », « Tient encore » (rouge sous 7 j), « À commander »
  — reprises par l'export et par « 🚚 Demander ce ravitaillement »,
  **toujours modifiables** avant l'envoi. L'application propose, elle ne
  commande jamais.
- **La durée visée : 21 jours d'office**, ⚙ Paramètres → « 📦 Stock à prévoir
  (jours de ventes) », administrateur (`reappro_couverture_jours` sur les
  boutiques, comme le rail — **rien à coller**).
- ⚠ Un **magasin** ne vend pas (il ravitaille) : chez lui c'est encore le
  seuil seul. Compter ses ravitaillements n'a pas été demandé.
- **🎯 LE STOCK À ATTEINDRE** (29/09/2026, « POURQUOI les articles à
  commander correspondent au seuil ? » → « b, lance ») : le seuil dit QUAND
  commander, pas COMBIEN — un article à 0 qui ne s'était pas vendu en 30 jours
  proposait juste le seuil, et revenait sur la liste à la vente suivante. Case
  **« Stock à atteindre (facultatif) »** à côté du Seuil (`stock_cible`, même
  droit que le seuil — rien à coller) : sous le seuil, on propose de
  **remonter jusqu'à lui** (`niveauARemonter`) ; le rythme l'emporte s'il
  demande plus ; vide = le seuil comme avant. Refusé s'il n'est pas au-dessus
  du seuil (`critiqueStockCible`, création ET ✏️ Corriger). Colonne « À
  atteindre » dans la liste et l'export. Copié au ravitaillement vers une
  boutique qui n'a pas l'article. ~~⚠ L'import Excel ne le lit pas~~ —
  **RETOURNÉ le 29/09/2026** (« oui, ajoute la colonne ») : voir
  « Importation Excel » plus bas.
- Banc (`verifier-cloisonnement`, 9 contrôles), éprouvé en comptant les
  lignes `deja_sorti`, en retirant le plancher du seuil et en élargissant la
  fenêtre d'un jour : chacun tombe. Deux contrôles de `verifier-ecran-stocks`
  RETOURNÉS (les colonnes du rythme, l'appel avec la durée).

### ✏️ UNE PÉRIODE À SOI DANS 💰 VENTES (19/09/2026)
- Timo, devant le filtre : « pour filtrer les ventes ou proforma, il n'y a
  pas personnaliser… ajouter ». Les cinq périodes toutes faites ne répondent
  pas à « du 3 au 12 » — la question qu'on se pose devant un client, ou quand
  on ne se rappelle que la semaine d'une vente. Option **« ✏️ Personnaliser… »**
  après les cinq, et DEUX cases de date qui n'apparaissent **que si on les
  demande** : le filtre reste aussi simple qu'avant pour qui n'en a pas besoin.
- Règle pure `bornesPersonnalisees` / `libellePeriodePersonnalisee`
  (lib/calculs.js, à côté de `periodes()`). **Une borne vide reste OUVERTE**
  (« depuis le 3 », « jusqu'au 12 ») : on ne force personne à saisir deux
  dates pour en chercher une seule. **Deux dates à l'envers sont remises dans
  l'ordre** — un filtre n'est pas un geste d'argent, et un refus n'apprendrait
  rien — ⚠ **mais jamais en silence** : l'écran ÉCRIT à côté la période
  réellement appliquée (« Du 12/09/2026 au 18/09/2026 »).
- ⚠⚠ **LE VRAI RISQUE N'EST PAS LA RÈGLE, C'EST LA DIVERGENCE** : le filtre
  vaut pour les ventes ET les proformas. Un seul calcul (`bornesPeriode`) est
  lu par les deux listes ; le banc compte les deux usages, et le contrôle a
  été éprouvé en ne filtrant qu'une des deux : il tombe.
- Le sélecteur d'origine (index numérique dans `periodes()`) n'a pas bougé :
  **rien ne change pour qui ne touche pas à la nouvelle option.**
- Écrite dans calculs.js pour que d'autres écrans puissent la reprendre —
  **mais posée dans 💰 Ventes SEULEMENT**, parce que c'est ce qui a été
  demandé. Le tableau de bord et 🔒 Caisse gardent leur sélecteur tel quel.
- **💰 LA RECETTE À CÔTÉ DES DATES** (le jour même : « à côté des dates,
  ajouter recette : total des ventes sur la période choisie »).
  `recetteDesVentes` / `totalDesProformas` (calculs.js).
  ⚠⚠ **ELLE PORTE SUR CE QUI EST AFFICHÉ**, jamais sur autre chose : elle suit
  donc AUSSI le moyen de paiement et la recherche, pas seulement la période
  (« recette espèces du 3 au 12 »). Un total qu'on ne peut pas retrouver en
  additionnant les lignes sous ses yeux est invérifiable — donc on cesse de
  s'y fier, et on cesse de se fier au reste. Le banc l'éprouve en la faisant
  porter sur la liste entière : il tombe.
  ⚠ **UNE REPRISE DONNE DEUX CHIFFRES, jamais un seul** : le brut correspond à
  la colonne TOTAL (ce que les clients ont payé), le net à ce qui est resté
  dans la caisse. Le net seul ferait mentir l'addition ; le brut seul ferait
  mentir la caisse. Le second ne s'affiche que s'il y a eu une reprise.
  ⚠ **« Recette » ne s'écrit JAMAIS sur les proformas** — une offre de prix
  n'est pas encaissée : c'est « Total des proformas », et une fonction
  SÉPARÉE, pour qu'on ne puisse pas les confondre par distraction.
  ⚠⚠ **Le premier contrôle de ce point NE PROTÉGEAIT PAS** : il cherchait deux
  textes et les trouvait tous les deux même quand on collait « Recette »
  devant le total des proformas. Refait le jour même — on compte les
  occurrences et on regarde LA LIGNE du total, pas le fichier entier (une
  recherche trop large retombait sur le nom des fonctions importées et criait
  à tort). **Un contrôle s'éprouve en remettant la faute, sinon on ne sait pas
  s'il tient.**

### 💸 LA BANDE NOIRE D'UN VERSEMENT DANS 💰 VENTES (08/10/2026, « 1a, 2a, 3a », puis « a, garde les dettes réglées »)
- Capture Timo : « une bande noire de séparation des ventes après chaque
  versement ? », puis « un inventaire bref au niveau des bandes : vente
  espèces, à crédit… ». Règle pure **`lib/bandesVersement.js`** (rien
  d'écrit) ; la liste de 💰 Ventes intercale les bandes (`intercalerBandes`).
- **1a** : seuls les versements qui vident le TIROIR (source espèces) de la
  boutique regardée ; **2a** : aucune bande pour un versement rejeté ; **3a** :
  les bandes restent sous les filtres de paiement et la recherche ; **la
  période** seule les retire. Pas sur les proformas.
- La bande : « 💸 Versement du … à … — montant → destination », ✅ validé /
  ⏳ en attente, par qui ; puis **le résumé des ventes depuis le versement
  précédent** (« Depuis le début » pour le premier) — nombre de ventes et
  montant par moyen, ordre de Timo : Espèces, À crédit (« dont X d'avance » :
  le 1er règlement de SA dette le jour même), Flooz, Mixx/T-Money, Virement ;
  un moyen sans vente ne s'écrit pas ; puis « ➕ Dettes réglées en espèces »
  (l'avance n'y est jamais comptée deux fois). **« a » : le résumé ne suit
  PAS les filtres** (calculé sur toutes les ventes de la boutique, l'écran le
  dit). Montants = `montantEncaisseVente` (la colonne TOTAL).
- ⚠ **Un versement n'enregistrait PAS son heure** (je l'avais affirmé à tort à
  Timo, corrigé et dit) : depuis 2.101.491, `versement.heure` (heure de Lomé)
  — DANS l'objet `versement` ; ~~jamais sur la dépense~~ (RETOURNÉ le
  10/10/2026 : toute dépense porte désormais son heure). Un versement d'avant se place en haut de sa
  journée (`HEURE_INCONNUE`) : une vente faite ce jour-là après lui est
  comptée dans sa bande.
- Rien à coller. Banc (11 contrôles, dont l'écran RENDU), éprouvé en remettant
  cinq fautes (rejeté, Flooz, avance comptée deux fois, ordre, bandes cachées
  sous un filtre) : chacune tombe. Chapitres 5 et 6 à jour.

### 💸 VERSER UNE VENTE OU UN RÈGLEMENT — SANS BANDE NOIRE (09/10/2026, « 1 non pour le vendeur, 2 tout de suite, lance »)
- Capture Timo : un versement « Chez le DG » de 120 000 F (l'argent d'UNE
  vente qu'il avait pris lui-même) posait sa bande noire au milieu des ventes
  du jour. Sa proposition : « sur chaque fiche de ventes, un bouton Verser…
  pour que la bande se pose seulement entre les versements généraux » ; puis
  « souvent ce sont les ventes à crédit… il part et ensuite remet l'argent au
  DG ».
- **Bouton 💸** sur une vente PAYÉE en espèces ou par compte mobile, pas
  encore versée (💰 Ventes, colonne TOTAL − reprises, caisse =
  `caisseDeVente`), et sur **CHAQUE RÈGLEMENT** d'une dette (📋 Dettes, liste
  « Règlements » de la ligne dépliée, caisse de la dette). Ni crédit, ni
  virement (déjà à la banque). Geste écrit UNE fois :
  `components/verserOrigine.js` ; règles `construireVersementOrigine`,
  `critiqueVersementOrigine`, `versementDeVente` / `versementDeReglement`,
  `cleReglement` (id, sinon `dette#place`), `etatVersementOrigine`
  (lib/versements.js).
- **« 1 non »** : gérant + administrateur (`ROLES_VERSEMENT`, inchangé),
  revérifié DANS le geste avant toute question. **« 2 tout de suite »** :
  c'est un versement ORDINAIRE (catégorie, validation DG / comptable, rejet
  avec motif) qui quitte le tiroir dès l'enregistrement et y revient s'il est
  rejeté ; il porte `versement.origine` et `attendu: null` (aucune note).
  **Une fois** par vente / règlement (un rejet rend la main).
- **`poseUneBande` l'écarte** : seuls les versements généraux de 🔒 Caisse
  séparent les ventes. `libelleVersementDu` dit l'origine (« Versement de la
  vente BMID-… (client) du … ») — la validation du DG la lit.
- **« OÙ VA L'ARGENT ? » AU PAIEMENT D'UNE DETTE** (capture Timo, le même
  soir : « paiement dette… la caisse où ça part n'est pas demandée » → « a oui,
  b non ») : dans 📋 Dettes → 💵 Paiement (réservations comprises), après le
  moyen, **gérant et administrateur seulement, espèces ou compte mobile** : « Le
  tiroir de BOUTIQUE » (ou « Reste sur le compte Flooz de … ») EN PREMIER, puis
  « Remis directement au DG », BANQUE, Chez le comptable. Une remise = le
  règlement ET son versement (`construireVersementOrigine`, clé = l'id du
  paiement) dans le MÊME enregistrement, construit avant la confirmation ; le
  tiroir ne bouge pas. LA question est écrite UNE fois (`choisirDestination`,
  verserOrigine.js), le bouton 💸 la pose aussi. **« b non »** : on ne choisit
  pas une AUTRE boutique. ⚠ **L'encaissement d'une VENTE n'a pas cette question**
  — **« Non, laisse comme c'est pour les ventes » (09/10/2026)** : ne pas la
  reproposer. Banc (+5), éprouvé (question ouverte au vendeur).
- **L'ARGENT DÉJÀ EMPORTÉ PAR UN VERSEMENT GÉNÉRAL n'a plus de 💸** (09/10/2026,
  « oui c'est ça, avec la mention grise, lance » ; « un versement d'une dette
  fait APRÈS un versement général aura le bouton ») : `versementGeneralQuiEmporte`
  (lib/versements.js) — le premier versement de 🔒 Caisse (sans `origine`, pas
  rejeté, même caisse, même source : espèces ou CE compte mobile) daté (jour +
  heure) au plus tôt de la vente / du règlement ; un règlement sans heure compte
  pour le début de son jour. Vente ou règlement emporté : le bouton disparaît,
  mention GRISE « dans le versement du … à … → Chez le DG »
  (`mentionVersementGeneral`, `data-vente-dans-versement` /
  `data-reglement-dans-versement`), refus revérifié DANS le geste
  (`critiqueVersementOrigine` avec `caisse` + `quand`). Banc (+5), éprouvé.
- ⚠⚠ **UNE VENTE VERSÉE DIRECT PAR 💸 NE TOUCHE NI LE TIROIR NI L'ENVELOPPE —
  QUEL QUE SOIT LE JOUR DU VERSEMENT** (25/10/2026, capture Timo : fonds de
  caisse affiché à 47 500 F — l'enveloppe entamée de 2 500 F —, une vente de
  15 000 F versée EN ENTIER à la minute même à Chez le DG ; l'enveloppe est
  devenue « intacte » (50 000 F) TOUTE SEULE, et « Fonds à verser » est
  tombé à **−2 500 F**. « Mais on ne veut pas que les 2 500 soit déduit pour
  être remis au fonds de caisse… comment faire »). **Réparé le jour même,
  dit à Timo.** Ni l'un ni l'autre n'était vrai : rien n'a été physiquement
  remis dans l'enveloppe, et 15 000 F sont entrés puis ressortis d'un coup —
  net zéro pour le tiroir. La cause : la règle 1 des « DEUX POCHES » (« une
  ENTRÉE rembourse d'abord l'enveloppe si elle est entamée ») s'appliquait à
  CETTE vente avant même de savoir qu'elle repartirait en entier par 💸.
  **Règle 5** : une vente ou un règlement versé DIRECT par 💸 n'entre jamais
  dans la marche des deux poches — ni l'enveloppe ni le tiroir ne bougent.
  Un versement REJETÉ n'est plus `vivant` : la vente revient alors
  normalement dans le tiroir, à sa vraie place.
  ⚠⚠ **LE SOIR MÊME, ÉLARGIE À N'IMPORTE QUEL JOUR** (deuxième capture :
  la MÊME vente versée le LENDEMAIN faisait encore tomber le tiroir à
  −2 500 F — « impossible à compter » : un tiroir ne contient jamais moins
  que 0 F. La version du matin ne couvrait que « LE MÊME JOUR » ; versée un
  AUTRE jour, c'était encore la règle 1 ordinaire qui s'appliquait).
  **Deux façons ont été chiffrées, et c'est Timo qui a choisi** :
  **« A »** — l'enveloppe se sert sur CE versement, au moment où il part
  (« le fonds de caisse soit compensé le jour du versement et non
  automatiquement dès qu'il y a une entrée ») : réparerait bien le
  cas du lendemain, mais réparerait AUSSI l'enveloppe pour un versement fait
  LE JOUR MÊME — exactement ce que la toute première capture du matin
  refusait. **« B », choisie** : la paire ne touche JAMAIS ni le tiroir ni
  l'enveloppe, quel que soit le jour — l'enveloppe reste entamée tant
  qu'une vente ORDINAIRE (règle 1) ou une vraie remise du DG (règle 4) ne la
  renfloue pas. `mouvementsAPart` (lib/versements.js) retrouve la paire par
  référence, sans plus regarder la date.
  ⚠⚠ **UNE SEULE RÈGLE, PAS UNE COPIE** : cette paire (vente/règlement +
  son versement) était DÉJÀ détectée depuis le 10/10/2026 par « 🔍 Le détail
  du tiroir », mais UNIQUEMENT pour l'AFFICHER en gris « hors totaux » —
  jamais pour le CALCUL du carré. `mouvementsAPart` est désormais la seule
  source : `deuxPoches` (le carré « Fonds à verser » et le fonds de caisse)
  ET `detailDuTiroir` (l'affichage, qui retrouve maintenant la paire sur
  TOUTE l'histoire — une vente du 24 versée le 25 doit trouver son
  versement même si l'affichage ne porte que sur le 24) l'appellent tous
  les deux — ma première tentative du matin avait RETIRÉ la paire du
  tiroir dès `mouvementsEspeces`, ce qui aurait fait DISPARAÎTRE les lignes
  grises du détail (régression d'une fonctionnalité déjà validée par Timo) :
  corrigé avant de livrer. Rien à coller (lecture seule). Bancs (+5 le matin,
  +3 le soir, dont un qui rejoue EXACTEMENT chaque capture — même jour,
  lendemain, et le détail du tiroir sur deux jours différents), éprouvés
  (désactivé exprès à chaque fois : les contrôles qui comptent tombent).
  **Chapitre 6 corrigé** (il décrivait encore « versé un autre jour, il
  compte normalement », devenu faux) : envoyé à Timo avec les guides
  administrateur, comptable, gérant et vendeur qui le contiennent.
- **📏 DANS 💰 VENTES, UN MOT COURT, LE DÉTAIL AU CLIC** (09/10/2026, capture,
  « afficher juste versée… dès qu'on clique, le reste apparaît », « les deux ») :
  sous le paiement, « 💸 versée » (vert validé / orange en attente) ou, en gris,
  « dans un versement » ; le détail (`data-vente-versee-detail` /
  `data-vente-dans-versement-detail`) n'apparaît que sur la ligne DÉPLIÉE (le
  clic qui montre déjà tous les articles) — la colonne Paiement reste étroite
  et « Reste à payer » se lit à côté. 📋 Dettes n'a pas bougé. Prop
  `venteDeplieeInitiale` (pour le banc seul). Deux contrôles RETOURNÉS,
  éprouvés (détail toujours affiché : ils tombent). Chapitre 5 à jour.
  ⚠ **LA COLONNE NE BOUGE PAS, LA LIGNE GRANDIT** (Timo, le jour même) : le
  détail porte `whitespace-normal w-0 min-w-full` (la largeur de la cellule,
  sans la pousser). MESURÉ dans Chromium avec le CSS construit
  (`verifier-ecran-ventes`, +3) : colonne 99 px repliée ET dépliée, ligne
  56 → 119 px ; un TÉMOIN sans ces classes élargit la colonne à 263 px.
- **🩶 LA LIGNE D'UNE VENTE VERSÉE À PART SE GRISE** (10/10/2026, capture,
  « A a, B b ») : **« A a »** seulement les ventes versées par le bouton 💸
  (jamais celles emportées par un versement général, sinon tout l'historique
  serait gris) ; **« B b »** seulement une fois le versement VALIDÉ (en attente
  : normale ; rejeté : redevient normale). `idsVentesVerseesValidees`
  (lib/versements.js) ; la ligne prend `bg-slate-200` par le `fondSinon` de
  `classeLigneDepliable` / `fondLigneDepliable` (le client figé aussi), et ses
  cellules de données `text-slate-500! [&_*]:text-slate-500!` (mesuré dans
  Chromium : le gris l'emporte sur `text-slate-800`) ; la cellule des boutons
  n'est pas grisée. Affichage seul. Banc +1 (rendu en attente / validé /
  rejeté), éprouvé ; un contrôle RETOURNÉ. Chapitre 5 à jour.
  **📋 Dettes fait pareil** (le même jour, « fais pareil pour les règlements
  versés dans Dettes ») : la LIGNE DU RÈGLEMENT (liste dépliée sous la dette)
  se grise, versé à part ET validé (`clesReglementsVersesValides`, même
  marche que les ventes, `data-reglement-grise`) ; la ligne de la dette, elle,
  ne bouge pas. Dettes reçoit `detteDeplieeInitiale` (pour le banc seul) et
  `scripts/_rendu-dettes.jsx` la REND. Banc +1, éprouvé ; un contrôle
  RETOURNÉ. Chapitre 7 à jour.
- **🔍 LE DÉTAIL DU TIROIR** (10/10/2026, captures : « avec ces ventes,
  pourquoi on a dans le tiroir 115 200 ? » → « a ensuite b ») : **a)** une
  requête de LECTURE donnée à Timo (liquide entré et sorti depuis le dernier
  versement général, essayée sur base jetable) ; **b)** bouton « 🔍 Détail du
  tiroir » dans 🔒 Caisse → 💸 Verser les fonds (gérant + administrateur,
  `ROLES_VERSEMENT`), panneau `DetailTiroir` (Caisse.jsx). Règle pure
  `detailDuTiroir` / `dernierVersementGeneral` / `estVersementGeneral`
  (lib/versements.js) : départ = le dernier versement GÉNÉRAL (sans `origine`,
  pas rejeté, espèces), « Dans le tiroir la veille au soir », puis jour par
  jour les lignes (ventes et règlements en espèces, dépenses de la caisse,
  versements, retraits mobiles) et « Dans le tiroir le soir » — les chiffres
  de **`deuxPoches`**, jamais un calcul à part : « maintenant » = le carré
  « Fonds à verser » au franc près. Pas de solde ligne par ligne (une dépense
  n'a pas d'heure : un solde au milieu du jour pourrait mentir) ; ce qui
  retourne dans l'enveloppe ou en sort est dit. Rien d'écrit, rien à coller.
  Banc (6, l'écran RENDU par `scripts/_rendu-caisse.jsx`), éprouvé (versement
  d'une vente pris pour général, règlements oubliés). Chapitre 6 à jour.
  **Le carré « dernier versement le … » = le dernier versement GÉNÉRAL**
  (10/10/2026, validé : `fondsAVerser` → `dernierVersementGeneral(db, bq,
  periode)`, le résumé aussi). **« a, dans le détail »** (le même jour) : une
  vente ou un règlement versé à part (💸) LE MÊME JOUR reste écrit dans le
  détail, EN GRIS avec son versement (« hors totaux », `aPart`,
  `data-ligne-a-part`), mais sort des « Entrées du jour · Sorties du jour »
  (`aPartEntrees` / `aPartSorties`) ; le soir ne bouge pas. Les carrés
  Entrées / Sorties / Total versé de 🔒 Caisse n'ont PAS changé (« a » seul).
  Versée un autre jour : comptée normalement (limite dite à Timo). Banc +3,
  éprouvé (soustraction retirée, ancien « dernier versement »).
  **« c, lance » (10/10/2026, capture « sorties du jour 577 680… la dépense de
  3 000 ? ») : (a) le détail n'a plus de cadre qui défile** (la moitié du
  08/10 était cachée au-dessus) ; **(b) CHAQUE DÉPENSE PORTE SON HEURE**
  (`nouvelleDepense`, core.js : `heure: heureCourte()`, sauf une dépense datée
  d'un autre jour) — sans elle elle se rangeait en TÊTE de son jour dans la
  marche du tiroir. ⚠ Ça RETOURNE « versement.heure, jamais sur la dépense » :
  la ligne d'un versement porte aussi son heure et se place à son heure. Les
  dépenses d'avant restent sans heure (rien à migrer, aucune clôture passée ne
  bouge). Banc +3, un contrôle RETOURNÉ, éprouvé.
- Le versement de 120 000 F d'ANGELE (09/10, 14:18), fait par 🔒 Caisse, a été
  RATTACHÉ à la vente BMID-2026-0048 par un SQL collé par Timo le 09/10/2026
  (`versement.origine`, `attendu` à null, description refaite ; `true`) : sa
  bande a disparu. Un geste « rattacher un versement à une vente » n'existe pas
  dans l'application (pas demandé).
- Rien à coller (le serveur ne regarde que le rôle sur un
  versement). Banc (`verifier-cloisonnement`, 12, l'écran RENDU), éprouvé
  (bande posée, deux versements, vendeur autorisé). Chapitres 5, 6, 7 à jour.

### 📋 L'INVENTAIRE DE 💰 VENTES (10/10/2026, « A a, B a, C a, D a, lance »)
- Timo : « Détails du tiroir fait-il un vrai travail d'inventaire ? » (non :
  un calcul ; le comptage est la clôture du jour) → « un onglet d'inventaire
  de vente… les ventes (tout moyen), les dépenses (toutes catégories), les
  recettes, les versements de chaque période et la caisse actuelle, les
  dettes ». En haut de 💰 Ventes, **« 🛒 Vendre »** (d'office) et **« 📋
  Inventaire »** (`ongletVentes`, `screens/InventaireVentes.jsx`).
- **« A a »** : gérant et administrateur seulement (`peutVoirInventaire`,
  `ROLES_INVENTAIRE`) — jamais le vendeur (il n'a pas 📤 Dépenses). **« B a »** :
  « Aujourd'hui » à l'ouverture — `useFiltrePeriode({ initial: 0 })` ; le
  filtre commun garde « Toute période » d'office partout ailleurs. **« C a »** :
  le comptage est LU dans les clôtures, **jamais un second comptage** à saisir.
  **« D a »** : PDF (`genererInventaire`, src/pdf.js, briques communes — le
  cinquième document) et export CSV (`lignesCsvInventaire`).
- Règle pure **`lib/inventaireVentes.js`**, UNE lecture, **aucun calcul à
  part** : ventes et recettes = `ventesParMoyen` ; tiroir, enveloppe, tiroir
  pendant la période = `deuxPoches` / `fondsAVerser` ; Flooz / Mixx =
  `soldesMobiles` ; comptage = `activiteDuJour` + `clotureDe` ; dettes = la liste
  de 📋 Dettes (`boutiqueDuDocument`) et le retard de 30 jours. Sept blocs :
  **1** ventes par moyen (VENDU, crédit compris, reprises de la période
  retirées, une vente de devis dite « caisse 🏗 CHANTIER ») ; **2** recettes
  (l'argent ENTRÉ dans la caisse : ventes payées + règlements, par moyen ; la
  vente de devis n'y est pas) ; **3** dépenses par catégorie (seulement celles
  qui comptent ; en attente du DG et rejetées dites à part ; « Autres sorties —
  pas des charges ») ; **4** versements (état, total sans les rejetés) ; **5**
  la caisse maintenant + le tiroir pendant la période (veille + entrées −
  rendu − dépenses − versements = le soir du dernier jour) ; **6** dettes
  (créées, réglées dans la période, reste total, en retard avec la liste) ;
  **7** comptage (attendu, compté, écart = compté − attendu d'après ce qui est
  enregistré aujourd'hui ; journées non clôturées en rouge ; « a bougé après
  la clôture »).
- Rien d'écrit, rien à coller. Banc (`verifier-cloisonnement`, 20 contrôles,
  l'écran RENDU par `scripts/_rendu-inventaire.jsx`, le PDF lu), éprouvé
  (vente de devis comptée en recette, dépense en attente comptée, vendeur
  autorisé, écart à 0) ; trois contrôles RETOURNÉS (cinq PDF, cinq en-têtes,
  le filtre à période d'ouverture). Regardé dans Chromium (PC, téléphone).
- **📊 L'INVENTAIRE GÉNÉRAL** (le même jour, « Ajoute l'inventaire de toutes
  les boutiques ensemble » → « A a, B a, C a, D a, lance… écrire inventaire
  GÉNÉRAL ») : troisième bouton de 💰 Ventes, **« 📊 INVENTAIRE GÉNÉRAL »**.
  **« A a »** : l'administrateur seul (`peutVoirInventaireGeneral`). **« B a »** :
  la caisse 🏗 CHANTIER est comptée avec les boutiques. **« C a »** : les
  dépenses RANGÉES sous « Chez le DG », « BANQUE », « Chez le comptable » dans
  un bloc À PART (`centrales` ; ni versement, ni exploitant, ni en attente),
  **en réel seulement** (`avecCentrales={!formationRegardee}`). **« D a »** :
  les magasins ne sont pas comptés — les caisses = la rangée du RÉSUMÉ de
  🔒 Caisse (`boutiquesVisibles` sur boutiques de vente + terrain : le mur).
  `inventaireGeneral(db, noms, …)` appelle `inventaireVentes` pour chaque
  caisse et ADDITIONNE ; seules les DETTES sont relues une fois (une dette de
  devis est dans la liste de sa boutique ET de la caisse CHANTIER), chaque
  dette restante rangée dans UNE caisse (la colonne « Dettes » s'additionne
  au reste total). En tête, le tableau « Par caisse » + TOTAL (colonne Caisse
  figée sur téléphone) ; comptage par caisse. Un clic sur une boutique revient
  à son inventaire. PDF et CSV suivent. Banc (+10), éprouvé (dettes comptées
  deux fois, gérant autorisé). Chapitre 5 et guide administrateur à jour.

### 🏗 LA CAISSE CHANTIER : TOUT L'ARGENT DES CHANTIERS (08/10/2026, « lance l'étape 1, clôture facultative »)
- Captures Timo : POUDAMA, pose seule de 354 900 F, 354 000 encaissés par lui
  depuis 🏠 Clients installés. Son compte n'a pas de boutique : la question
  « Encaissé dans quelle boutique ? » a mis l'argent dans le tiroir de
  DEMAKPOE, et la gérante y lisait « une dette de 354 000 vendue par TIMO ».
  Puis : « garder les ventes des devis à part dans une autre caisse… même
  terrain devient caisse chantier ». Deux étapes : l'étape 1 ici ; **l'étape 2
  (le matériel qui part au chantier) est construite le 11/10/2026** — § suivant.
- **La caisse TERRAIN s'AFFICHE « 🏗 CHANTIER »** (`libelleCaisse`,
  constants.js — pastilles, badge, « Payé avec », résumé, ⚙ Paramètres) ; son
  nom dans la base reste « TERRAIN » / « TERRAIN (formation) »
  (`NOM_CAISSE_TERRAIN`, `estNomCaisseChantier`) — rien à migrer, rien à coller.
- **Tout l'argent d'un chantier y entre, qui que ce soit qui encaisse** :
  - **pose seule** : acompte et solde (`encaisserDettePose` n'a plus de
    `boutiqueEncaissement` ; la question « Encaissé dans quelle boutique ? »
    est RETIRÉE ; la dette ne change plus de caisse). La confirmation le dit
    (« rangez-le à part » au comptoir) ;
  - **une vente issue d'un devis** (`origineDevis`) : la vente garde sa
    `boutique` (le stock sort de là, le chiffre d'affaires y compte) et porte
    `caisse` = la caisse CHANTIER de son espace (`caisseChantierDe`) ; à
    crédit, sa dette naît dans la caisse CHANTIER avec `boutique_vente`.
    `caisseDeVente(v)` (= `v.caisse || v.boutique`) est LA règle lue par le
    tiroir (`mouvementsEspeces`), la clôture (`ventesDuJour`,
    `joursAClôturer`), les comptes mobiles et la reprise (le remboursement
    sort de la caisse qui a reçu).
- **Le tiroir d'une boutique ne garde que les ventes du comptoir.** La liste
  de 💰 Ventes montre toujours la vente de devis, avec « caisse 🏗 CHANTIER »
  sous le paiement ; la bande noire d'un versement la dit à part (« 🏗 Devis
  encaissés dans la caisse CHANTIER : … — pas dans ce tiroir »). 📋 Dettes de
  la boutique du devis liste ses dettes de chantier (`boutiqueDuDocument` :
  `boutique_vente`, `boutique_pose`, sinon `boutique`), badge « caisse 🏗
  CHANTIER » ; le reçu porte la fiche de la boutique du devis. ⚠ **📋 Clients
  aussi, depuis le 13/11/2026** (capture Timo : KOFFIVI, 799 750 F dans
  📋 Dettes, « 0 F » dans 📋 Clients) : `clientsConnus` lit la même règle —
  donc aussi le « doit encore » des propositions de Ventes, Dettes, Travaux.
- **Clôture FACULTATIVE** (sa décision) : `joursAClôturer` rend [] pour une
  caisse `terrain` — rien ne bloque, la tournée de 7 h n'en parle pas ; on
  peut la clôturer et la verser (gérant, administrateur) comme une autre.
- ⚠ **Ce qui reste comme avant** : les dossiers d'AVANT (la dette de POUDAMA
  est dans DEMAKPOE : ses 354 000 F y sont comptés, les 900 F restants y
  iront aussi) ; un paiement de devis par Flooz / Mixx compte dans le compte
  mobile de la caisse CHANTIER (régler ses numéros dans ⚙ Paramètres) ;
  🛠 Travaux à crédit n'est PAS concerné (non demandé).
- Banc (`verifier-cloisonnement`, 9 contrôles), éprouvé en remettant sept
  fautes (tiroir, clôture, mobile, bande, pose, dettes, vente) : chacune
  tombe. Contrôles RETOURNÉS : l'import de versements.js, la question de
  ClientsInstalles, `libellePastille` ; deux de `verifier-whatsapp` (le geste
  commun, 🧾 Commandes). Chapitres 5, 6, 7, 13, 15, 22, 23 à jour.


### 🏗 LE DÉPÔT CHANTIER : L'ENCAISSEMENT D'UN DEVIS AVEC INSTALLATION N'EST PAS UNE VENTE (12/10/2026, « A oui, B oui et C b, et KLOMEGAN revient dépôt »)
- Captures Timo : KLOMEGAN, devis de 1 803 200 F encaissé ; pastille 🏗 CHANTIER du
  tableau de bord à 0 F. « L'encaissement d'un devis d'installation est-il une
  vente ? » → « dépôt chantier correspond bien à la situation… le client vient
  faire un dépôt pour son chantier et ensuite les ventes viendront puiser dans ce
  dépôt ». Règle pure **`lib/depotChantier.js`** (lisible par Node) ;
  `estDepotChantier` vit dans core.js (le journal la lit).
- **A** : la caisse TERRAIN s'affiche **« 🏗 DÉPÔT CHANTIER »**
  (`LIBELLE_CAISSE_CHANTIER`) ; son nom dans la base reste TERRAIN. Les endroits qui
  écrivaient « TERRAIN » à l'écran (tableau de bord, 🔒 Caisse) passent par
  `libelleCaisse`.
- **B** : le reçu s'intitule **« REÇU DE DÉPÔT CHANTIER »** (`TITRE_RECU_DEPOT`,
  même numéro) ; à crédit, le reçu de la dette garde son titre et porte la mention ;
  le reçu WhatsApp complet aussi. ⚠ Les modèles Meta du reçu (`recu_vente`…) disent
  toujours « reçu » (texte figé chez Meta).
- **C b** : une vente est un DÉPÔT quand ses lignes sont `au_chantier` ou qu'elle
  porte `depot_chantier` (posé à l'encaissement d'un devis « 🔧 Avec installation »,
  sur la vente ET sa dette). **Ce qui compte comme vente** = `ventesAuChiffre` :
  les ventes ordinaires, **chaque achat « 🏗 Chantier » actif** (au prix de la
  boutique, dans la boutique qui remet le matériel, le jour de la sortie, avec son
  prix d'achat — `venteDeLAchat`, paiement « Puisé dans le dépôt chantier »), et à
  la **réception** le **reste du devis** (`venteDuReste`, boutique du devis, date
  `receptionne_le`) : le matériel jamais puisé, puis installation et transport moins
  ce que le matériel a pris sur eux (règle 5 du 11/10). Total = ce que le devis
  demandait. Lu par 📊 Tableau de bord (cartes, période, graphique, top 5,
  paiements, synthèse, clients), 📈 Rentabilité, 📋 Inventaire (bloc 1 ; les dépôts
  dits à part, `ventes.depots`) et le 📒 journal (dépôt en **4191**, puis 4191 → 701
  au fil des achats et à la réception). `achatsCommeVentes` est RETIRÉE.
- **Ce qui ne change pas** : l'argent (caisse, versements, clôture — la clôture de
  la caisse DÉPÔT CHANTIER montre toujours le dépôt comme une entrée du jour), la
  dette, la commission (réception ET solde, calculée sur la vente du devis), les
  frais encaissés (carte du tableau de bord), le matériel réservé.
- **La pastille 🏗 DÉPÔT CHANTIER** du tableau de bord ne montre ni ventes ni stock
  (`sansVentes` l'inclut ; elle garde ses deux cartes de dettes) : le tableau
  **`components/DepotsChantier.jsx`** (`etatsDesDepots` : devis, déposé, puisé,
  vente à la réception, reste en dépôt, au-delà du déposé). Partout ailleurs une
  carte « 🏗 Dépôt chantier — pas encore des ventes ». 💰 Ventes : la ligne dit
  « 🏗 dépôt — pas une vente », la **Recette** met les dépôts à part
  (`data-recette-depots`). Achats chantier : « 🏗 Payé par le dépôt chantier ».
- **KLOMEGAN (BMIA-2026-0003)** : dépôt automatiquement si ses lignes sont
  `au_chantier` ; sinon (devis d'avant la case « Avec installation ») un SQL collé
  par Timo pose `depot_chantier` — un dépôt « d'avant » sans achat devient vente
  entière, articles compris, le jour de la réception.
  **SQL collé par Timo le 13/10/2026 (`true | true`)** : `depot_chantier` posé,
  et ses lignes sont `au_chantier` — un dépôt COMPLET (les achats « 🏗 Chantier »
  y puisent, le reste devient vente à la réception).
- **📲 LE REÇU WHATSAPP D'UN DÉPÔT : `recu_depot_chantier`** (13/10/2026, « A ok,
  B non, C b, ajouter les contacts, le mail et le site web de BMI en dessous ») :
  UTILITY, sept trous (ceux de `recu_vente` : client, date, boutique, n° du reçu,
  montant du DEVIS, formule du paiement, téléphone de la boutique ;
  `TEXTE_RECU_DEPOT_CHANTIER` / `envoiRecuDepotChantier`), puis le bloc 📧 📞 🌐.
  **« B non »** : pas de liste d'articles. **« C b »** : un dépôt ne part QUE par
  ce modèle (`envoisRecuDeVente`, lib/lignesPrivees.js) — tant que Meta ne l'a pas
  approuvé, rien ne part (jamais le reçu de vente « merci pour votre achat » en
  repli) et la note sous le titre le dit. Ligne PRIVÉE dans 📲 WhatsApp. Les
  versements suivants gardent `recu_reglement`. **À créer par Timo chez YCloud.**
  Banc `verifier-whatsapp` (+8, éprouvé : repli sur le reçu de vente remis) ;
  trois contrôles RETOURNÉS (quarante-quatre modèles, modèles à ligne, dix privés).
- Rien à coller pour la règle. Banc (`verifier-cloisonnement`, +10 dont le tableau
  de bord RENDU et le reçu IMPRIMÉ), éprouvé (dépôt compté, frais mangés ignorés,
  dépôt en 701, total sur les vraies ventes) ; contrôles RETOURNÉS : le libellé
  (×3), `sansVentes` (×2), le journal (×2), la recette, le reçu de dette,
  `achatsCommeVentes`, « Payé par le chantier » (×3, dont
  `verifier-ecran-achat-chantier`), « Versements de », la clôture au journal.
  Chapitres 5, 6, 15, 22, 23, guides administrateur et gérant.

### 🏗 LA CAISSE CHANTIER, ÉTAPE 2 : LE MATÉRIEL QUI PART AU CHANTIER (11/10/2026, « A a, B b, C oui, D, E oui » → « 1 à 5 ok, F tout seul, G oui » → « H : la case sur le devis + oui »)
- Timo : « une case à cocher dans vente : chantier… le montant de la vente est
  déduit du montant du chantier… le reçu mentionné comme facture d'achat pour
  le chantier… si le client n'a pas assez payé… soldé prioritairement, le
  gérant reçoit une notification ». Règle pure **`lib/achatsChantier.js`**,
  écran `components/AchatsChantier.jsx` + 💰 Ventes.
- **H — la case « 🔧 Avec installation » sur le devis** (`BlocAvecInstallation`,
  Partages.jsx, dans `BlocsFinDevis`, trois volets) : **cochée d'office dès
  qu'il y a des frais d'installation**, décochable, cochable pour une
  installation OFFERTE ; aucune pour une pose seule. Le devis porte
  `avec_installation` (`avecInstallationDuDevis`, `champsReglages`), relu à la
  reprise, remis d'office par « 🆕 Nouveau devis ». **Les devis d'avant ne la
  portent pas : rien ne change pour eux (E)** ; un devis de matériel seul sort
  le stock au paiement comme avant et garde sa fiche chantier (**D, H2** — la
  fiche débloque la commission à la réception), mais n'est jamais proposé.
- **L'encaissement d'un devis coché** (`auChantier`, Ventes.jsx) : la vente
  garde CA, commission, apporteur, parrain, caisse CHANTIER ; ses lignes du
  stock portent **`au_chantier`** (le stock ne sort pas — `stockVendu`,
  l'index, le rythme, l'assistant les ignorent ; `coutDesVentes` ne compte pas
  leur prix d'achat) ; le chantier porte **`stock_au_chantier`**.
- **A a — la case « 🏗 Chantier » de 💰 Ventes** (gérant + administrateur,
  `ROLES_ACHAT_CHANTIER` ; le serveur réserve déjà les ajustements à
  magasinier / gérant / admin — rien à coller), jamais sur un devis encaissé,
  des travaux, une proforma en modification. **G** : les chantiers de l'espace
  regardé, `stock_au_chantier`, pas réceptionnés, ni travaux ni corbeille
  (`chantiersPourAchat`). **B b** : prix de la boutique, remises comme au
  comptoir (`critiqueRemises`, 3 % = admin). **1** : le stock sort par des
  ajustements `sortie_chantier` (`chantier_id`, `achat_chantier_id`), l'achat
  se range sur la fiche (`achats_chantier`) — **RIEN dans db.ventes** : ni CA,
  ni commission, ni tiroir, ni clôture (la clôture ne le bloque pas, son
  bandeau se cache) ; son **prix d'achat** compte (tableau de bord et
  Rentabilité, `achatsCommeVentes`). **2** : « 🏗 Payé par le chantier »,
  aucun argent ne change de caisse. **4** : aucun WhatsApp, aucune question
  « sans numéro » ; **« FACTURE D'ACHAT POUR LE CHANTIER … »** interne
  (`imprimerAchatChantier`, « Remis par » / « Reçu par (technicien) »).
  Numéro à part **`…-ACH-2026-0001`** (`prochainNumeroAchatChantier`).
  Stock insuffisant = refusé (on ne réserve pas). Onglet **« 🏗 Achats
  chantier (N) »** sous la liste ; **↩ Annuler** = administrateur, motif,
  avant réception (stock revient par `retour_chantier`, l'achat reste,
  marqué `annule`).
- **3 / F — l'argent du chantier** (`argentDuChantier`) : payé par le client
  (comptant : articles + frais ; crédit : ce que SA dette a reçu) − achats
  actifs ; **ce qui dépasse reste « ⏳ en attente du chantier », sans dette**,
  et se règle **tout seul** au versement suivant, les achats les plus anciens
  d'abord (`couvertureAchats`). Le gérant de la boutique de l'achat est
  **informé** (liste B, `achatsReglesParUnVersement`, notifications.js § 9).
- **5** : au-delà de la part matériel du devis (`totalVente` de sa vente), un
  **avertissement rouge, jamais un refus** (`avertissementMateriel`) — le
  surplus mange les frais d'installation.
- 🏠 Clients installés : « 🏗 Matériel acheté : X (⏳ Y en attente) » ; une
  fiche qui porte un achat actif **ne se supprime pas** (annuler d'abord).
- ⚠ Non vérifié d'ici, dit à Timo : la fonction `stock_calcule` du SITE
  VITRINE (autre dépôt) ne connaît pas `au_chantier`.
- Rien à coller. Bancs : `verifier-cloisonnement` (+25), `tester-notifications`
  (+3), **`verifier-ecran-achat-chantier`** (Chromium, 11 — la case jouée,
  stock / remise / vendeuse), éprouvés en remettant sept fautes ; huit
  contrôles RETOURNÉS. Chapitres 5, 11, 12, 13, 15, 22 et le guide du gérant.
### 🔒 LE MATÉRIEL RÉSERVÉ POUR UNE INSTALLATION (12/10/2026, « A a, B a, C a », D : « avertissement et impossible de marquer terminé… seul l'administrateur principal »)
- Timo, à la place d'un simple avertissement à « Marquer terminé » : « 1 batterie
  51,2V 200Ah dans un devis, 3 en stock ; un client vient payer 3 batteries :
  informer qu'une est réservée… continuer ? » et « une interface dans stock où
  voir les articles réservés ». Règles pures dans **`lib/achatsChantier.js`**
  (`lignesReserveesDuChantier`, `reservations`, `reserveParProduit`,
  `reservePour`, `avertissementReserve`, `critiqueTerminerChantier`). **Rien
  n'est écrit : c'est calculé.**
- **A a** : réservé = les lignes `au_chantier` de la vente d'un devis
  « 🔧 Avec installation » **payé**, dans la boutique de cette vente, moins ce
  que les achats « 🏗 Chantier » actifs de CE chantier ont sorti (par l'article,
  sinon par le NOM si l'achat a été fait ailleurs ; une sortie ne compte
  qu'une fois ; un achat annulé fait revenir la réservation). Un chantier
  **réceptionné** ne réserve plus (on ne peut plus lui acheter) : ce qui n'est
  jamais sorti est DIT en rouge 30 jours (`JOURS_RESTE_RECEPTIONNE`) dans
  📦 Stocks. Travaux, corbeille, devis d'avant : rien.
- **B a** : 💰 Ventes, tous ceux qui vendent, AVANT toute écriture (après les
  contrôles de stock) : « ⚠ Du matériel réservé… il manquera N pour ce
  chantier. Continuer quand même ? » — Annuler n'écrit rien, OK continue
  (jamais un blocage). Pas pour un devis « Avec installation » encaissé ni une
  réservation prépayée ; aussi pour un achat « 🏗 Chantier » destiné à un
  AUTRE chantier (`sauf`). Les chantiers lus = l'espace regardé (le mur).
- **📦 Stocks → « 🔒 Matériel réservé pour des installations »** (boutique
  regardée) : Article · En stock · Réservé · Disponible (rouge négatif) · Pour
  qui ; un chantier 🏁 terminé jamais sorti en rouge ; les réceptionnés à part.
- **C a** : « ⚠ À réapprovisionner » regarde le **Disponible** (stock −
  réservé) : `articlesAReapprovisionner(…, { reserves })`, colonne « Réservé »,
  export « Disponible / Réservé chantier ».
- **D** : « 🏁 Marquer terminé » d'un chantier `stock_au_chantier` **sans
  AUCUN achat actif** est REFUSÉ (chef ⭐ comme administrateur) ; **le principal
  seul** passe, après un avertissement dans la question ; avec un achat, s'il
  reste du réservé, la question le rappelle. Revérifié sur la fiche FRAÎCHE.
  **Le même jour (« ajoute l'avertissement aussi pour les transferts et
  travaux »)** : ⇄ Transfert de 📦 Stocks avertit à l'ENVOI (« Après ce
  transfert… »), 🛠 Travaux à la sortie d'un article (« Après cette sortie pour
  les travaux… ») — `geste` d'`avertissementReserve`. **Puis (« a, lance »)** :
  la demande de transfert venue de 💰 Ventes et SERVIE par l'autre boutique
  (🔁 Transfert, `servirDemandeTransfert`, Ravitaillement.jsx). ⚠ **Le
  ravitaillement magasin → boutique n'en a pas besoin** (dit à Timo) : un devis
  ne s'encaisse jamais dans un magasin, donc un magasin ne garde jamais de
  matériel réservé. Toujours non couverte : la réception FORCÉE d'un chantier.
- Rien à coller. Bancs : `verifier-cloisonnement` (+13), `verifier-ecran-stocks`
  (+3, rendu ; trois contrôles RETOURNÉS), `verifier-ecran-achat-chantier`
  (+4, Chromium), éprouvés (question retirée, réappro sans réservations, mur
  ouvert, le chef qui termine sans achat). Chapitres 5, 8, 9, 15.

### 📋 LE STATUT DES DETTES : « TOUT » NE MONTRE QUE CE QUI RESTE À RÉGLER (12/10/2026)
- Capture Timo : « classer en tout, en cours, partielle et Payée… par défaut sur
  tout, mais dans tout afficher que les dettes en cours et partielle… payé n'est
  plus une dette ». Liste à gauche de « Toute période » dans 📋 Dettes
  (`data-filtre-statut-dette`), **« Tout » d'office à chaque ouverture**, rien
  de mémorisé. Règle pure `statutDette` / `FILTRES_STATUT_DETTE` /
  `detteDansFiltre` (core.js) — la pastille lit aussi `statutDette`. « Payée »
  se choisit pour revoir une dette soldée. Le « Reste total », la bande « hors
  période » et le retard ne changent pas. Réservations non concernées. Rien à
  coller. Banc (3 contrôles, l'écran RENDU), éprouvé ; un contrôle RETOURNÉ.
  Chapitre 7 à jour.

### 📅 LE FILTRE DE PÉRIODE DANS 📤 DÉPENSES, 📋 DETTES, 📋 TOUS LES DEVIS ET 🧲 PROSPECTS (05/10/2026, « Lance, revenir à Toutes périodes »)
- Captures Timo : « pas de filtration de période dans ces écrans ». LE filtre
  de 💰 Ventes est écrit UNE fois, **`components/FiltrePeriode.jsx`**
  (`useFiltrePeriode` → `bornes`, `dans(date)`, `libelle`, `selecteur`), et les
  QUATRE écrans y passent (Ventes compris — un contrôle l'impose, aucun écran
  ne refait sa période). **« Toute période » à CHAQUE ouverture** (sa
  décision) : l'état part de null, rien n'est mémorisé.
- **📤 Dépenses** (et « Chez le comptable ») : la liste suit la période ; le
  total à droite devient « {période} : X » (« Ce mois » revient sans période) ;
  **le cadre ⏳ à valider par le DG n'est jamais filtré**.
- **📋 Dettes** : sur la date de la dette ; liste et « Reste total » suivent ;
  ⚠ une dette impayée hors période sort de la liste, donc **une bande ambre
  dit « Hors de cette période : N dettes non soldées, X restants »**
  (`data-dettes-hors-periode`). Le retard (30 jours) regarde toujours tout.
- **📋 Tous les devis** : sur la date du devis ; liste ET compteurs des
  pastilles suivent ; **la bande des devis sans réponse non** (une alerte).
- **🧲 Prospects** (le même jour, « ajoute aussi le filtre de période dans
  Prospects ») : la liste suit la date du prospect, les « Comptes avec
  devis » celle de leur dernier devis ; **le compteur « 🔔 À relancer » non**
  (une alerte). Un contrôle RETOURNÉ (la ligne des comptes avec devis).
- Rien à coller. Banc (5 contrôles), éprouvé en remettant trois fautes
  (période mémorisée, argent hors période tu, alerte filtrée) : chacune
  tombe. Six contrôles RETOURNÉS (le filtre de Ventes vit dans le composant,
  la liste de Dépenses et de « Chez le comptable »). Chapitres 7, 13 et 17
  à jour.

### 🚚 LA FICHE D'UN FOURNISSEUR SE MODIFIE, ET PORTE SON REPRÉSENTANT (23/10/2026, « a oui, b oui, c non — modifiable par l'administrateur principal seul »)
- Timo : « rendre modifiable la fiche d'un fournisseur et ajouter le nom du
  commercial ou du représentant ». Règle pure **`lib/fournisseurs.js`** (sans
  import). Bouton rond **✏️ Modifier la fiche du fournisseur** sur la ligne
  (gérant + admin, `ROLES_FOURNISSEURS`, revérifié DANS le geste sur la fiche
  FRAÎCHE) → cadre `PanneauQuiSeMontre` au-dessus du tableau (`retour` sur la
  ligne, `data-ligne`). **« a »** : `representant` + `representant_tel` (cases
  « Commercial / représentant » et « Son numéro », création ET modification),
  lus sous le nom (`data-representant-fournisseur`, logo WhatsApp par
  `lienWhatsApp`). **« b »** : un nouveau NOM suit les articles du stock des
  boutiques de l'espace REGARDÉ qui portaient l'ancien (`articlesQuiSuivent`,
  accents / majuscules ignorés ; la question dit combien) ; un nom déjà porté
  par un autre fournisseur de l'espace est refusé. **« c »** : le Dû et le
  Réglé se corrigent, **l'administrateur PRINCIPAL seul** (cases grisées sinon,
  refus dans la règle) ; ⚠ une correction ne crée ni ne retire aucune dépense.
  Journal « champ : A → B ». ⚠ La base (securite-4) laisse le gérant écrire
  tout fournisseur : le « principal seul » du dû est l'application. Rien à
  coller. Banc (+9, l'écran RENDU par `scripts/_rendu-fournisseurs.jsx`),
  éprouvé (dû ouvert à tous, mur des articles ouvert, représentant pas
  affiché). Chapitre 10 à jour.

### 🛒 LES COMMANDES À L'ÉTRANGER (ALIBABA) : PAIEMENTS EN DOLLARS, FRAIS, PRIX DE REVIENT RENDU LOMÉ (10/11/2026, « 1b, 2a, 3a, 4b », « a, lance »)
- Timo : « comment gérer les commandes que je passe sur alibaba avec les fournisseurs », puis « les 2 manières de payer » (en une fois, ou acompte puis solde) et « plusieurs » intervenants pour les frais. Règle pure **`lib/commandesImport.js`** (sans import), cadre **`components/CommandesImport.jsx`** en haut de 🚚 Fournisseurs (« 🛒 Commandes à l'étranger (Alibaba…) », `data-commandes-import`) ; bouton rond 🛒 sur la ligne d'un fournisseur.
- **La commande vit sur la fiche du FOURNISSEUR** (`commandes_import` : numéro `IMP-AAAA-NNNN` = le plus grand + 1, lieu de réception — boutique ou magasin de l'espace regardé —, lignes { produit_id, nom, qte, pu en $, mode « calcul » / « connu », prix_connu }, étape commandée → 🚢 expédiée → 🏛 en douane → ✅ reçue, paiements, frais, réception). Elle ne touche NI le Dû NI le Réglé du fournisseur. **« 1b »** : gérant + administrateur (`ROLES_FOURNISSEURS`, revérifié dans chaque geste) ; retirer un paiement ou un frais, annuler (motif, sans paiement ni frais) = administrateur, avant réception.
- **Paiements** : en dollars, au TAUX DU JOUR (plusieurs, jamais au-delà du reste) → une dépense « Commande en Chine » ; **frais** (Fret, Transitaire, Douane, Manutention / port, Transport jusqu'au magasin, ou tapé) → une dépense **« Frais d'importation »** (`CATEGORIE_FRAIS_IMPORT`, compte 6015, PAS dans `CATEGORIES` : personne ne la saisit à la main). Les deux passent par **`construireDepenseSaisie`** (**« 3a »** : validation du DG au-delà de 5 000 F) et la limite du tiroir ; un virement sort de la BANQUE. Elles portent `commande_import` : **ni modifiables ni supprimables depuis 📤 Dépenses** (`motifNonModifiable`, `refusSuppressionDepense`). « Commande en Chine » et « Frais d'importation » sont dans `CATEGORIES_ACHAT_STOCK` (hors Résultat : le prix d'achat revient au fil des ventes). « Commande en Chine » va désormais en 601 au journal (elle tombait en 658 « Autre »).
- **La réception** (« ✅ Réceptionner », quantités réellement reçues, taux du jour exigé s'il reste une part impayée ; refusée tant qu'un paiement ou un frais attend le DG) : `calculerCouts` — taux de la commande = francs vraiment payés + reste × taux du jour, ÷ total en dollars ; **« 2a »** frais au prorata de la VALEUR des lignes « à calculer » (à la quantité si tout est à 0 $) ; **« a »** un prix CONNU = rendu Lomé, gardé tel quel, sans frais. Les articles entrent (`entrees`) dans le stock du lieu ; un nom nouveau devient un article (catégorie « Autre », prix de vente 0 F — dit). **« 4b »** : `prixMoyen` (stock restant × ancien prix + reçu × prix de revient) ÷ total. ⚠ **Le prix d'achat d'un article EXISTANT reste au seul administrateur** (règle du 04/09, securite-4) : reçue par un gérant, la commande porte « 💲 prix à appliquer » et l'administrateur clique « 💲 Appliquer les prix d'achat » (le prix calculé à la réception). Un article reçu en moins est dit (« à régler avec le fournisseur »), sans plus.
- ⚠ Un frais arrivé APRÈS la réception, ou un paiement après : refusé sur la commande, il se saisit dans 📤 Dépenses (et n'entre dans aucun prix). Un fournisseur qui a une commande en cours ne se supprime pas. Rien à coller (la table des fournisseurs est déjà gérant + administrateur ; créer un article est permis au gérant). Banc `verifier-cloisonnement` (+16, l'écran RENDU), éprouvé (frais à la quantité, prix appliqué par le gérant) ; joué dans Chromium (créer, déplier, réceptionner). Chapitre 10 à jour.

- **📦 LES FRAIS D'ENVOI DU FOURNISSEUR, SOUS LES ARTICLES** (12/11/2026, « une ligne aussi tout bas des articles… » → « ces frais sont généralement versés au fournisseur avec le prix des articles », « la devise est la même que celle de la commande ») : `frais_envoi` sur la commande (`fraisEnvoiDe` / `fraisEnvoiRange`, lib/commandesImport.js), dans la monnaie de la commande, saisi sous les articles (`data-frais-envoi`, création ET ✏️ Modifier), affiché en pied du tableau (`data-frais-envoi-commande`). **Il entre dans `totalDevise`** (donc le total, le reste à payer au fournisseur, le plancher de ✏️ Modifier, le taux de la commande) et, à la réception, **se répartit dans le prix de revient** comme les frais (`calculerCouts` : `envoiF` = montant × taux, ajouté à `frais`, prorata de la valeur ; un prix connu n'y touche pas). `totalArticles` = les articles seuls. Une commande d'avant n'en a pas. Rien à coller. Banc (+4), éprouvé. Chapitre 10 à jour.

### 📨 LA DEMANDE DE PRIX AUX FOURNISSEURS (11/11/2026, « 1+2 ok, Ba, Cb, Db, lance », le document en anglais)
- Timo : « Dans fournisseur, on peut faire une demande de quotation ? » (non, avant). Règle pure **`lib/demandesPrix.js`** (sans import), cadre **`components/DemandesPrix.jsx`** en haut de 🚚 Fournisseurs (`data-demandes-prix`, au-dessus des 🛒 commandes) ; bouton rond 📨 sur la ligne d'un fournisseur.
- **Une demande = un numéro `DP-AAAA-NNNN`, COPIÉE sur la fiche de chaque fournisseur coché** (`demandes_prix` : lieu, lignes { nom, qte, précision, produit_id }, note, langue, `envois`, `reponse`, `retenue`, `close`) ; chaque copie porte la réponse de SON fournisseur. Rien à coller (la table des fournisseurs est déjà gérant + administrateur). **« B a »** : gérant + administrateur (`ROLES_FOURNISSEURS`, revérifié dans chaque geste).
- **Le document** (`genererDemandePrix`, src/pdf.js) : **anglais d'office** (« REQUEST FOR QUOTATION », `LANGUE_DEFAUT` = "en"), français au choix ; les mots dans `MOTS_PDF` ; les colonnes de prix VIDES (le fournisseur les remplit) ; en-tête BMI TOGO en anglais (il lit les mêmes `NIF_BMI` / `RCCM_BMI`, son bandeau est à lui). **« 1+2 »** : 📄 télécharge le PDF ; **WhatsApp seulement pour qui peut écrire de son numéro** (l'administrateur, règle du 07/11) : le PDF se télécharge, WhatsApp s'ouvre avec le texte (`texteWhatsappDemande`), le PDF se joint à la main. Le numéro BMI n'est PAS utilisé (premier contact = modèle Meta). La trace « 📨 envoyée le … par … ».
- **Les offres** (✍️) : un prix unitaire **en dollars** par article (vide = pas proposé), délai, validité, note, ou « pas d'offre ». **« C b »** : la comparaison (`comparaison`) — le moins cher de chaque article en vert ET le meilleur total parmi ceux qui proposent TOUT. **« D b »** : « ✅ Retenir les offres » propose d'office le moins cher par article (`choixParDefaut`), modifiable ou « Laisser de côté » ; « 🛒 Commander » crée **une 🛒 commande à l'étranger par fournisseur retenu** (`commandesARetenir`, `prochainNumeroCommande`, `ligneRangee`, « à calculer », `demande_prix` sur la commande), rien de payé. « ✖ Clore sans commander » (motif). Un fournisseur avec une demande en attente ne se supprime pas.
- Bancs : `verifier-cloisonnement` (+9, le PDF lu en anglais et en français, l'écran RENDU ; éprouvé : le moins cher inversé, WhatsApp ouvert à tous) ; deux contrôles RETOURNÉS (six PDF par `fichierPdf`, quatre `piedDePage`). Joué dans Chromium (demande à deux fournisseurs, PDF, offres, comparaison, deux commandes). Chapitre 10 à jour (partie G).

- **📨 LES FOURNISSEURS D'UNE DEMANDE SE CHOISISSENT DANS UNE LIGNE, AUCUN D'OFFICE** (11/11/2026, capture Timo : « un ligne à sélectionner.. pas à cocher.. pas de fournisseur par défaut ») : liste déroulante « — Choisir un fournisseur — » (`data-choix-fournisseur`), chaque choix s'ajoute dessous (`data-fournisseurs-choisis`, ✕ le retire), la ligne propose ensuite « — Ajouter un autre fournisseur — » (la comparaison « C b » reste possible). Le bouton 📨 d'une ligne ouvre le formulaire VIDE (`nouvelle()`). Rien à coller. Banc (+1), éprouvé. Chapitre 10 à jour.

- **✏️ UNE COMMANDE À L'ÉTRANGER SE MODIFIE, ET 🔗 DES DÉPENSES DÉJÀ PAYÉES S'Y RATTACHENT** (11/11/2026, « Une commande enregistrée ne peut plus se modifier ? » → « A a, B a, C en dollars, cfa ou yuan, D a ») : **« A a »** ✏️ Modifier (gérant + administrateur, `ouvrirModification` / `modifierCommande`) rouvre le formulaire — tout sauf le fournisseur (case grisée), tant que ni reçue ni annulée ; `critiqueModification` : le nouveau total ne descend pas sous le payé + en attente ; trace `modifications` sur la commande. **« B a »** 🔗 Dépenses déjà payées (`panneauRattachement`, `data-panneau-rattachement`) : les dépenses LIBRES « Commande en Chine » / « Achat marchandises » des caisses de l'espace regardé (+ DG, BANQUE, comptable en réel ; `depensesRattachables`), plusieurs cochées, chacune paiement ou frais ; la dépense reçoit `commande_import` (avec `rattachee`), le paiement / frais porte `rattachee: true`. **« C »** un paiement se dit en dollars, en francs (taux F / $) ou en yuans (taux ¥ / $) → `dollarsDepuis` ; jamais plus que le reste (`critiqueRattachement`). **« D a »** l'administrateur seul ⛓ détache : la dépense reste dans 📤 Dépenses, sans la marque (jamais supprimée). Rien à coller (ajouter un champ à une dépense passe les règles du serveur ; securite-15 ne regarde que la validation). Banc (+6), éprouvé (mur retiré, plancher du payé retiré). Chapitre 10 à jour.

- **💱 LA MONNAIE D'UNE COMMANDE, ET PLUS DE TAUX À TAPER** (11/11/2026, « en franc cfa… plus besoin de calculer le taux… pourquoi chercher encore le taux en dollars » → « Lance a et b ») : **« a »** une commande se passe en **Dollars** (d'office ; toute commande d'avant), **Yuans** ou **Francs CFA** (`devise`, `DEVISES_COMMANDE`, `deviseDe` / `estCfa` / `symboleDe` / `fmtCmd`, lib/commandesImport.js) — en francs, les prix sont en F, le paiement ne demande que les francs, le taux vaut 1 (`tauxDeLaCommande`), aucun taux à la réception ; la monnaie se change par ✏️ Modifier tant qu'aucun paiement n'est posé (`critiqueModification`). **« b »** : 💳 Payer le fournisseur ne demande PLUS le taux — les **francs sortis** puis, pour $ / ¥, le **montant reçu par le fournisseur** (le reçu du transfert) ; `tauxDuRecu` = francs ÷ reçu ; `critiquePaiement(c, { montant_f, montant_devise })`. 🔗 Dépenses déjà payées : commande en francs = la dépense est le paiement ; en ¥ = les yuans reçus ; en $ = le choix « C » d'avant. Le taux du jour ne reste demandé qu'à la RÉCEPTION, pour une part pas encore payée en $ ou ¥. Rien à coller. Banc (+5, deux RETOURNÉS — `critiquePaiement` lit `montant_f`), éprouvé (taux 1 retiré : il tombe). Chapitre 10 à jour.

- **📱 SUR TÉLÉPHONE, LES GESTES D'UN FOURNISSEUR PASSENT SOUS SON NOM** (11/11/2026, capture Timo : six boutons ronds empilés, une ligne = un écran → « b ») : `gestes(fo)` écrit UNE fois (Fournisseurs.jsx), rendu sous le nom (`data-gestes-telephone`, `sm:hidden`, une ligne, boutons à 32 px) et dans la colonne de droite sur ordinateur (`CelluleActions className="hidden sm:table-cell"`) ; la colonne figée passe à 250 px sur téléphone seulement (`max-sm:min-w/max-w-[250px]` — `celluleFigee` la bride à 180 px, les boutons s'y écrasaient à 24 px). Mesuré dans Chromium avec le vrai CSS : ligne de ~555 → 96 px. Rien à coller. Banc (+1, l'écran RENDU), éprouvé. Chapitre 10 à jour.

### 🏦 Les banques, et le moyen de paiement en BOUTONS (15/09/2026)
- Timo, dans l'ordre : **« et si ce mode était à sélectionner ? »** (la
  question « Moyen de paiement » se TAPAIT — un mot non reconnu retombait en
  silence sur « Espèces », taper « BTCI » enregistrait un virement comme du
  liquide) ; **« si banque, normalement dans la fiche de l'utilisateur, on
  devrait ajouter le nom de la banque ? »** ; **« une liste dans paramètres,
  lance »**.
- **Le moyen de paiement est un CHOIX** : `demanderMoyenPaiement` (ui.jsx)
  passe par `uChoix` avec `moyensProposes(defaut)` (core.js) — les quatre
  moyens de `MOYENS_ENCAISSEMENT` (constants.js, `PAIEMENTS` sans le crédit),
  **le moyen proposé en PREMIER bouton**. `LISTE_MOYENS_SAISIE` a été RETIRÉE
  (une règle qui ne commande plus rien ne reste pas). Les 13 questions de
  l'application suivent d'un coup.
- **UNE liste de banques, ⚙ Paramètres → 🏦 Banques** (admin) : règle pure
  `lib/banques.js` (sans import, lisible par Node), rangée sur les boutiques
  (champ `banques`, comme le prix du rail — **rien à coller**) ; ajout refusé
  si vide ou déjà présent (accents et majuscules ignorés), liste rangée par
  ordre alphabétique français. **Sans liste réglée, rien ne change** : le nom
  se tape comme avant.
- **Le versement vers BANQUE choisit dans cette liste** (🔒 Caisse), avec
  « ✏️ Autre banque… » pour un nom hors liste.
- **La fiche d'un employé porte sa banque** : 👥 Utilisateurs → ⋯ Gérer →
  **🏦 Banque** (admin), champs `banque` et `compte_bancaire`. Le numéro **ne
  s'affiche jamais en entier** (`compteMasque` : « …4321 »).
- **Quand on paie une personne**, la question rappelle sa banque sous le
  libellé, ou dit qu'elle manque et où la saisir ; **un paiement par virement
  GARDE la banque du jour sur la dépense** (`mentionVirement` : commission
  d'équipe, commission d'un filleul, avance sur salaire, prime d'installation
  via `construirePaiementPrime`). Espèces ou fiche sans banque n'écrivent rien.
- **Serveur : `securite-18`** — `banque` et `compte_bancaire` rejoignent la
  liste « gestion » de `users_regles_comptes` (admin seul). Sans lui, n'importe
  quel compte qui écrit pouvait changer la banque d'un collègue. `securite-9`
  (changer le rôle) vit dans une AUTRE fonction : il n'est pas touché.

### 💰 Ventes : le prix dans la fenêtre « Rechercher un article » (14/09/2026)
- Timo : « quand on clique sur l'article, à part la quantité en stock, on
  devrait aussi avoir le prix de vente » → chaque ligne du sélecteur
  (`components/SelecteurArticle.jsx`) montre « 12 000 F · dispo : 30 »
  quand l'écran passe une fonction `prix` ; Ventes passe le prix de vente,
  Commandes ne passe rien (rien ne s'affiche). **Le prix est en bleu de
  l'espace, en gras** (`text-sky-800`, violet en formation ; « pas gris »,
  option 1 choisie par Timo), le disponible reste gris. Le banc le vérifie.

### 🧾 Le reçu d'une dette (14/09/2026)
- Capture Timo (MR ERIC, 1 000 000 F dû, 0 F versé, titré « REÇU DE
  VERSEMENT ») : « si pas d'avance donné, il doit rester : reçu de dette
  jusqu'au jour où il y a un 1er versement… mais si le premier jour, il y a
  eu une avance, il peut être nommé reçu de versement en même temps ». UNE
  règle pure, `titreRecuDette` (lib/core.js, à côté du numéro de reçu),
  exercée par le banc : rien d'encaissé → **REÇU DE DETTE** (« Date : » du
  jour de la dette, « Établi par : », « Aucun versement à ce jour », pas de
  tableau vide) ; au moins un versement, l'avance du premier jour comprise →
  **REÇU DE VERSEMENT** ; tout versé → **REÇU DÉFINITIF — DETTE SOLDÉE**
  (inchangé). Le document (`imprimerRecuVersement`) lit la règle, n'écrit
  aucun titre à la main ; même fonction pour Dettes, Ventes et réservations.
  **« RESTE À PAYER » s'écrit en ROUGE** (14/09/2026), sur le reçu de dette
  et sur le reçu de vente à crédit (classe `reste`, `STYLE_RECU`).
- **Une vente à crédit remet le reçu de SA dette, jamais un « reçu de
  vente »** (14/09/2026, Timo devant le reçu sorti après un encaissement à
  crédit sans avance : « le document porte reçu de vente au lieu de reçu de
  dette, le motif a disparu » → « ta proposition ») : règle pure
  `documentDeVente` (core.js — crédit + dette liée par `vente_id` → la dette ;
  sinon le reçu de vente : comptant, ou vieille vente sans lien, on ne devine
  jamais une dette) ; UN chemin, `imprimerRecuDeVente` (impression.js), après
  l'encaissement (sur `next`, qui porte la dette neuve) et sur le bouton 🖨
  de la ligne. Le texte WhatsApp du reçu (`recuWhatsApp`) n'a pas changé.

### 💬 Messages : l'ordre des conversations (14/09/2026)
- Timo, deux captures (14 clients « Support » à défiler avant DJEDJE et ses
  2 non lus) : « je veux qu'un nouveau message apparaisse en tête, bien
  avant le support client — je l'avais déjà demandé ». Règle pure
  `lib/conversations.js` (`separerNonLues`), exercée par le banc : **UN bloc
  « 🔴 Nouveaux messages » tout en haut** avec TOUTE conversation qui porte
  un non lu, la plus récente en premier, quel que soit son bloc ; puis
  **Équipe, Groupes, Clients qui vous ont écrit, Mes clients (chef),
  Support clients** — une conversation n'apparaît qu'une fois (lue, elle
  redescend dans son bloc). UNE ligne, `LigneConversation` ; plus de tri
  maison par bloc. Le client connecté ne voit toujours que son fil.

- **🔒 UN MESSAGE INTERNE NE DESCEND QUE CHEZ SES LECTEURS** (01/11/2026,
  « Vérifie » → « A, lance » : vérifié dans les règles de la base, TOUS les
  messages de 💬 Messages descendaient sur chaque téléphone d'employé, y
  compris la conversation privée de deux AUTRES personnes ; seul l'écran
  triait). **`securite-47`** (une règle de lecture À PART, `messages_internes_prives`)
  : conversation privée = ses deux personnes ; groupe = ses membres + les
  administrateurs (l'écran leur montre tous les groupes) ; message
  automatique = son destinataire ; **l'administrateur PRINCIPAL reçoit tout**
  (droit d'effacement et dossier d'accès en ont besoin — écart avec ce que
  j'avais annoncé, dit à Timo). Le fil d'un client (Support), WhatsApp et les
  comptes clients gardent leur règle. ⚠ **LE PIÈGE** : un appareil écrit des
  messages ni « de » lui ni « pour » lui (le message automatique d'une
  vendeuse à l'administrateur) — refusé à la relecture, il coincerait tout le
  lot. D'où **`ecrit_par`** (lib/ecritPar.js) : posé par `save()` sur chaque
  message qui naît, et par sync.js sur les créations déjà dans la file
  d'envoi ; la base laisse toujours relire ce qu'on vient d'écrire. ⚠ Les
  anciens messages automatiques (sans marque) ne vont qu'à leur
  destinataire. Rien ne change à l'écran ; effet à la prochaine connexion de
  chacun. Bancs `tester-conversations` (+25, éprouvé : marque retirée,
  règle ouverte), `verifier-cloisonnement` (+11). Chapitre 20 à jour.
  **Collé par Timo le 01/11/2026 (`true | true`).**
  **Le reste du cloisonnement par boutique** (ventes, dettes, prix d'achat…
  qui descendent chez tout le personnel du réel) reste OUVERT : « B » et
  « C » proposés, pas demandés.
- ⚠ **LE RÔLE RESTE VISIBLE DANS 💬 MESSAGES — « a », c'est-à-dire « laisse
  comme c'est » (20/09/2026).** Timo, capture de la liste des conversations :
  « masquer les rôles des utilisateurs pour les autres utilisateurs… sauf pour
  les admin », **puis « ou bien ce n'est pas une bonne idée ? »**, et enfin
  **« a »** devant quatre propositions. **Ne pas le reproposer.**
  - **Ce qui a été MESURÉ avant de répondre** (à ne pas re-chercher) : 👥
    Utilisateurs est **réservé à l'administrateur** (`ONGLETS_ROLE`), et 👑 Mon
    équipe **n'écrit pas les rôles** (juste 🔧 pour les techniciens). **💬
    Messages est donc bien le SEUL écran où un employé lit le rôle de toute
    l'équipe** — sa demande tenait debout, elle n'était pas une méprise.
  - **Pourquoi on ne le masque pas, quand même** : dans la liste, le rôle est
    un **panneau indicateur** — il dit à qui on écrit. Le retirer ferait partir
    des messages (dettes, clients, argent) à la mauvaise personne, sans
    protéger quoi que ce soit : chez BMI tout le monde sait déjà qui est
    gérant. **Ce qui méritait d'être protégé l'EST** (salaire, compte
    bancaire, pièce d'identité — table `paie`, 19/09/2026). Un rôle est une
    fonction de travail, pas une donnée sensible.
  - ⚠ **Si le sujet revient un jour**, le rôle s'écrit à **TROIS endroits**
    dans `screens/Messagerie.jsx` (`libelleRole` : la liste des
    conversations, le choix des membres d'un groupe, la nouvelle
    conversation) : les trois ou aucun, sinon la règle mentirait.

### ⭐ LES FIDÈLES DANS 👤 CLIENTS (03/10/2026, « lance le filtre des fidèles dans Clients »)
- Liste « Tous les clients » (d'office) / **« ⭐ Fidèles — 2, 3, 5 ou 10
  achats ou plus »** à côté de la recherche. Règle pure `clientsFideles` /
  `SEUILS_FIDELES` (lib/clientsConnus.js) : un achat = une VENTE dans la
  boutique regardée (une dette seule ne compte pas), rangés par nombre
  d'achats puis total ; la recherche s'applique ensuite. Le mot de fidélité
  part toujours ligne par ligne (aucun envoi groupé — pas demandé). Rien à
  coller. Banc (2 contrôles, éprouvé : dette comptée, tri retiré) ; un
  contrôle RETOURNÉ (la liste passe par `clientsFideles`). Chapitre 3 à jour
  (et son étape « WhatsApp » qui décrivait encore une conversation vide).

### 🛒 / 🏗 CLIENT COMPTOIR OU CLIENT INSTALLATION (15/11/2026, « A a ; B il apparaît dans les 2 listes avec la valeur de chacune ; C b et c »)
- Timo : « peut-on séparer les 2 types de client ? client au comptoir qui paie article et celui issu d'un devis d'installation ? ». Règle pure **`lib/typeClient.js`** (sans import), **rien d'écrit** : le type se LIT sur chaque vente. **Installation** = vente née d'un devis (`caisse` ≠ boutique, dépôt chantier, ou citée par une fiche de 🏠 Clients installés — `idsVentesDeChantier`), vente de 🛠 travaux, achat « 🏗 Chantier », reste d'un dépôt réceptionné, et une POSE SEULE (sa dette, sans vente) ; **comptoir** = le reste. ⚠ Un devis de matériel SEUL encaissé compte en installation (dit à Timo).
- **« A a »** 📋 Clients seulement : la liste gagne « 🛒 Clients comptoir (N) » (−2) et « 🏗 Clients installation (N) » (−3) — `clientsDuType`, le total du type à côté du titre (`data-total-type`), la colonne renommée. **« B »** : `clientsConnus` porte `comptoir` et `installation` ({ achats, total }) ; un client qui a fait les deux est dans les DEUX listes avec SA valeur ; dans « Tous », les deux parts sous son total (`data-parts-client`). ⚠ Une pose seule entre désormais dans « Total acheté » (elle valait 0).
- **« C b »** : 📋 Inventaire (et l'inventaire général, le CSV), bloc 1 : `ventes.parType` — « 🛒 Comptoir » et « 🏗 Installation », deux parts qui font le total vendu (`data-inv-par-type`). ⚠ Le tableau de bord et le PDF de l'inventaire ne les portent PAS (proposé). **« C c »** : voir le point suivant.
- Rien à coller. Banc `verifier-cloisonnement` (+4), éprouvé (la caisse DÉPÔT CHANTIER ignorée : trois tombent). Chapitres 3 et 5.
- **🏗 LE MOT AUX CLIENTS D'INSTALLATION — `suivi_installation`** (15/11/2026, son texte à trous nommés mis au propre, « ajouter les contacts de BMI », « texte ok, lance et donne les trous ») : MARKETING, fr, 3 trous dans l'ordre — 1 le client, 2 SON installation (`installationDuSuivi` : « de portail » pour un devis de portail, le métier d'un devis sans calcul par `projetDansLaPhrase`, sinon le type du chantier par `installationPourRappel`, « BMI TOGO » si rien), 3 les AUTRES métiers de ⚙ Paramètres sur une ligne (`autresProjets` : sans « Autre » ni le sien — `metierDuSuivi` ; `AUTRES_PROJETS_DEFAUT` si rien) — `TEXTE_SUIVI_INSTALLATION` (avec `BLOC_CONTACT_COURT` : ⚠ l'e-mail est contact@bmitogo.com, celui de tous les modèles — mon aperçu disait bmitogo.info@gmail.com, dit à Timo), `envoiSuiviInstallation`, `texteSuiviInstallation` (le repli). 📋 Clients : le bouton WhatsApp l'envoie **seulement depuis la liste « 🏗 Clients installation »** (ailleurs, le mot de fidélité — les clients comptoir le gardent) ; une question qui dit les deux trous ; le chantier le plus récent de ce numéro dans l'espace REGARDÉ, son devis sur les comptes de ce numéro ; la ligne du fil donne la conversation si elle n'est à personne ; dans `MODELES_COMMERCIAUX` (🔕 STOP). **À créer par Timo chez YCloud.** ~14 F. Rien à coller. Banc `verifier-whatsapp` (+4, éprouvé ; quatre RETOURNÉS : soixante-six modèles, modèles à ligne, la question et le repli de 📋 Clients). Chapitre 3.

### 🗂 LA FICHE D'UN CLIENT DANS 📋 CLIENTS (05/10/2026, « b, lance »)
- Capture Timo : « possible d'avoir l'historique des achats du client et
  d'autres activités liées au client quand on clique sur sa fiche ? ». Un
  **clic sur la ligne** ouvre la fiche dessous (`FicheClient`,
  components/FicheClient.jsx), un second la referme, une seule à la fois ;
  le lien WhatsApp ne l'ouvre pas (`stopPropagation`). **« Client non
  renseigné » ne s'ouvre pas** (ventes de personnes différentes).
- **Décision « b » : TOUTES les boutiques de l'espace regardé** (colonne
  Boutique), pas seulement celle regardée. **UNE source** :
  `ficheClientDeLEspace` (calculs.js) → `dossierClient` (le calcul du droit
  d'accès), sur les listes déjà filtrées — jamais db.ventes en entier.
- En haut : nom, numéro, entreprise, compte client, total acheté, dette,
  premier / dernier achat. Sections : 🛒 Achats (🖨 réimprime par
  `imprimerRecuDeVente`), 📋 Dettes, réservations et versements, 🧾 Proformas
  (devenue : encaissée / en attente), 📦 Commandes, 📄 Devis, 🏠 Chantiers ;
  une section vide le DIT. **Lecture seule**, **jamais les messages ni le
  mot de passe**.
- Les mots des statuts de devis et de chantier vivent UNE fois dans
  **`lib/libellesStatuts.js`** (sortis de TousLesDevis et ClientsInstalles).
- ⚠ **Défaut trouvé et réparé au passage** : le dossier personnel (PDF et CSV
  du droit d'accès) écrivait « 0 F » sur chaque achat — il lisait `v.total`,
  qu'une vente ne porte pas (`totalAchat`, lib/dossierPersonnel.js).
- Rien à coller. Banc (12 contrôles, la fiche RENDUE avec des lignes des deux
  espaces), éprouvé en remettant trois fautes (mur ouvert, total à 0 F,
  WhatsApp qui ouvre la fiche) : chacune tombe. Deux contrôles RETOURNÉS
  (la cellule figée de 📋 Clients, le libellé « travaux »). Chapitre 3 à jour.

### 🏢 LE PRÉNOM DU CLIENT, ET L'ENTREPRISE QU'IL REPRÉSENTE (29/09/2026, « A c, B b, C a, lance »)
- Timo : « demander aussi son prénom… une case à cocher si le client paie au
  nom d'une entreprise… sur le reçu ou proforma… même mécanisme sur les
  devis… la personne mentionnée est le répondant, c'est à son numéro que les
  infos espace client sont envoyées… dans le contrat, on mentionne clairement
  l'entreprise et son répondant ». Règle pure **`lib/clientEntreprise.js`**
  (sans import), case écrite UNE fois **`components/ChampsEntreprise.jsx`**.
- **« A c »** : l'entreprise = nom, **téléphone, NIF, RCCM** (seul le nom est
  exigé quand la case est cochée — `critiqueEntreprise`). **« B b »** : elle se
  garde sur le document (vente, proforma, dette, réservation, devis) **ET sur
  la fiche du client** (`ficheAvecIdentite`), pour revenir pré-cochée ; une
  case décochée n'efface jamais celle de la fiche. **« C a »** : le prénom est
  **OBLIGATOIRE à la création d'un compte client** (🙋 Créer un client,
  👥 Utilisateurs, 🏠 Clients installés, 🧲 Convertir — demandé par une question
  s'il manque, le devis aussi), **FACULTATIF au comptoir** de 💰 Ventes.
- ⚠ **Le prénom ne touche NI l'identifiant NI le mot de passe** (on se connecte
  toujours avec son NOM) ; il remplit `prenom` et `nom_complet` (le champ que
  lisent déjà dossier et bulletin). ⚠ **La personne reste LE client** : son
  compte, son numéro, ses accès et ses messages — l'entreprise n'est jamais un
  compte de plus, jamais un numéro d'envoi.
- **Le devis** : « ➕ Nouveau client » = nom, prénom, numéro WhatsApp ; sous la
  ligne « Client destinataire », la case **« 🏢 Entreprise cliente »** (nouveau
  client OU compte existant). Revérifié dans `resoudreClientDevis` (volet ET
  📝 Mes brouillons). L'entreprise d'un devis suit jusqu'à la vente
  (`origine_devis`).
- **Les documents** : reçu de vente et reçu de dette (`lignesNomClient` :
  Entreprise, coordonnées, « Représentée par »), proforma imprimée et PDF,
  devis PDF (titre = l'entreprise, « Représentée par » sur la ligne libre — ses
  NIF / RCCM n'y tiennent pas : la mise en page est mesurée ; ils sont sur la
  proforma et le contrat), texte WhatsApp du reçu (`ligneClient`), **contrat
  imprimé ET contrat de l'espace client** (`partieClientContrat` :
  « L'entreprise X (Tél · NIF · RCCM), représentée par Mr/Mme NOM Prénom
  (tél.), son répondant, agissant au nom et pour le compte de l'entreprise »).
- **Rien à coller dans Supabase** : une fiche client n'est pas soumise à la
  liste « gestion » de `securite-18`. Les anciens documents n'ont ni prénom ni
  entreprise : ils s'impriment comme avant. Banc (`verifier-cloisonnement`,
  24 contrôles), éprouvé en remettant trois fautes (l'entreprise effacée de la
  fiche, le prénom plus exigé, les accès envoyés au téléphone de l'entreprise) :
  chacune tombe. Trois contrôles RETOURNÉS (le clic de 💰 Ventes remplit aussi
  prénom et entreprise ; « 🆕 Nouveau devis » efface aussi prénom et entreprise).

### 🔧 Le partage des frais d'installation : BMI d'abord, le chef à +7 % (29/09/2026)
- Capture Timo (🏠 Clients installés → Frais, POUDAMA) : il tapait 60 dans
  « Part du chef de chantier » et le chef recevait **70 %** (60 + sa part
  égale du reste) — le mot trompait. Décision « b, mais… PART DE BMI », puis
  « b, lance mais au lieu de 15, mets 7 % » : **l'entreprise prend d'abord
  « Part de BMI (%) »** (0 d'office), **le reste va aux techniciens présents**,
  et **la part du chef dépasse celle de CHACUN des autres de 7 %** (« Le chef
  touche en plus (%) », 7 d'office, modifiable) : chef = autre × 1,07 — pas
  7 points. Ex. 4 techniciens, BMI 60 % : les autres 9,83 %, le chef 10,51 %.
- `repartitionProposee(equipe, chef, partBmi, majorationChef)` (ClientsInstalles.jsx) :
  les non-chefs arrondis au centième, le chef prend le reste exact — la somme
  fait toujours 100 − part de BMI. La fiche garde `part_bmi` (ce qui reste
  RÉELLEMENT après les corrections à la main) et `majoration_chef` ;
  `part_chef` a disparu. Une ancienne répartition rouverte déduit sa part de
  BMI de ses parts enregistrées, qui ne bougent pas. Chaque pourcentage se
  corrige toujours à la main. Rien à coller.
- Banc : la VRAIE fonction est extraite du fichier et exercée (plus une
  recopie) ; éprouvé en ignorant la majoration : trois contrôles tombent.
- **💡 Payer une part : la caisse où le CLIENT a payé est proposée en
  premier** (07/10/2026, « ces frais font partie d'une caisse ou ils sont à
  part ? » → dans la caisse qui a encaissé ; « a ») : « 📤 Demander le
  paiement » passe `payeIci: boutiqueDuChantier(db, c)` à
  `choisirBoutiqueDebitG` (vente → sa boutique ; pose seule → la dernière
  caisse qui a encaissé la dette), placée en tête et nommée ; on peut en
  choisir une autre. ~~Hors liste (TERRAIN) : dite, jamais choisie.~~ Rien à
  coller. Banc (1 contrôle, texte — la fenêtre n'est pas montée), éprouvé.
  **RETOURNÉ le 14/10/2026** (capture Timo : « pourquoi le dépôt chantier
  n'est pas proposé pour débiter les frais d'installation ? » → « A oui, B a ») :
  la caisse proposée en premier est celle où l'argent est ENTRÉ
  (`caisseDuChantier`, calculs.js : `caisseDeVente` d'une vente de devis = le
  DÉPÔT CHANTIER depuis le 08/10 ; la dette d'une pose seule ; la boutique des
  travaux) — `boutiqueDuChantier` disait APESSITO, faux depuis le 08/10. Le
  **🏗 DÉPÔT CHANTIER** de l'espace regardé est dans la liste
  (`choisirBoutiqueDebitG(…, { avecDepotChantier })`, affiché par
  `libelleCaisse`, rendu par son nom ; les autres paiements ne le voient pas).
  **« B a »** : une part qui en sort (`primeParLeDepot`) ne se valide que par
  l'administrateur (geste et bouton). Rien à coller. Banc (+2, un RETOURNÉ —
  la caisse du comptable en formation), éprouvé. Chapitres 15 et 16 à jour.
  **📤 « Payé avec » nomme la caisse** (le même jour, capture : « pourquoi
  transport là on a juste écrit caisse ? ») : la colonne de 📤 Dépenses, le
  cadre du DG et sa question passent par `libellePayeAvecDe` (« La caisse de
  BMI DEMAKPOE », 🏗 DÉPÔT CHANTIER, du DG, du comptable, 🏦 BANQUE). Banc +1.
- **💰 Primes remises s'ouvre aussi au GÉRANT** (07/10/2026, « à quel niveau
  le gérant de Demakpoè peut valider ? » → nulle part : la notification
  « Prime à payer » le visait, l'onglet n'existait que pour le vendeur, et il
  n'a pas 🏠 Clients installés ; « oui lance ») : `primes_remises` dans
  `ONGLETS_ROLE.gerant` et son menu, les demandes de SA boutique seulement
  (même geste, mêmes contrôles). Rien à coller (le serveur ne distingue pas
  vendeur et gérant sur ces champs). Guide du gérant : chapitre 16 ajouté.
- **📲 LA PART PAYÉE S'ANNONCE PAR WHATSAPP DU NUMÉRO BMI** (07/10/2026, « le
  paiement de frais d'installation n'envoie pas de message automatiquement ? »
  → « b, texte ok, lance ») : modèle **`prime_installation_payee`** (UTILITY,
  6 trous : nom, client du chantier, date, montant REÇU, moyen, « Retenue pour
  outil perdu : X. » / « Aucune retenue. » — `TEXTE_PRIME_INSTALLATION_PAYEE`,
  `envoiPrimeInstallationPayee`). Envoyé par `envoyerAvisPrimePayee`
  (calculs.js, écrit UNE fois) APRÈS `construirePaiementPrime`, dans
  🏠 Clients installés ET 💰 Primes remises, tout seul, sans question ni
  repli ; ⚠ le mur = le compte de la personne OU la caisse qui paie en
  formation → rien. Ligne PRIVÉE dans 📲 WhatsApp (`chantier_id` +
  `prime_user_id`, détail recomposé depuis la ligne de l'équipe et SA
  dépense). **Défaut réparé au passage** : le 💬 message de paiement renvoyait
  tout le monde vers « 💰 Primes reçues », qui n'existe que pour le technicien
  à commission — les autres lisent « 💵 Ma commission ». **À créer par Timo
  chez YCloud** (utility, fr) ; d'ici l'accord, rien ne part et la
  confirmation le dit. ~4 F. Rien à coller. Banc (+2 / +1), éprouvé.
- **🎁 LA PRIME DE CHANTIER D'UN EMPLOYÉ DE BOUTIQUE** (07/10/2026, « 1b,
  2a, 3… lance ») : 👥 Utilisateurs → ⋯ Gérer → Paie → « + Prime » demande
  **« 💵 Prime sur salaire »** (l'ancienne, inchangée) ou **« 🏠 Prime sur
  chantier »** (`primeSurChantier`, administrateur, revérifié DANS le geste
  sur la fiche fraîche). Règle pure **`lib/primeChantier.js`** (sans import) :
  chantiers liés à SA boutique (`boutiqueDuChantier`), espace regardé,
  partage validé depuis **moins de 3 mois** (`limitePrimeChantier`), pas de
  travaux, pas de prime déjà posée pour lui (proposée ou payée → plus
  proposé), part de BMI restante > 0. **« 2a » : prise sur la part de BMI,
  jamais au-delà** (`partBmiRestante`), les techniciens ne bougent pas.
  ⚠ **C'est UNE LIGNE DE L'ÉQUIPE** (`prime_employe: true`, pct 0) : **« 1b »
  elle se paie comme la part d'un technicien** (📤 Demander le paiement → ✓
  Valider et payer, 💰 Primes remises), **personne ne valide sa propre
  prime** (refus dans les deux écrans), le serveur la garde déjà (montants de
  l'équipe = admin, securite-6) — rien à coller. L'employé la lit dans
  **💵 Ma commission** (« 🎁 prime de chantier », rien à valider) : l'onglet
  s'ouvre à qui en a une (`aUnePrimeDeChantier`, App.jsx, comme un apporteur).
  **Refaire le partage la garde** (`ouvrirRepartition` l'écarte, `validerRepartition`
  la remet, refuse si elle ne tient plus dans la part de BMI) ; `part_bmi` =
  100 − techniciens − primes. Banc (3 contrôles), éprouvé (dépassement de la
  part BMI, fenêtre des 3 mois, sa propre prime, primes perdues au partage) ;
  un contrôle RETOURNÉ (`pctBMI`). Chapitres 15, 16 et 18 à jour.

### Petites dépenses d'un chantier de devis (13/09/2026)
- Timo : « pour les chantiers nés d'un devis, les petites dépenses [carburant,
  nourriture] peuvent être rattachées au devis en question, et à la fin ces
  petites dépenses sont soustraites avant le partage » — précisé : **« je
  parle des frais d'installation, pas de la commission du commercial »** ;
  le geste : « au moment d'enregistrer la dépense… les chantiers en cours
  apparaissent et il rattache ». UNE règle pure, `lib/depensesChantier.js`.
- **Une dépense rattachée reste une dépense ordinaire** (seuil et validation
  du DG, avance à rembourser, versements exclus…) : elle porte seulement
  `chantier_id` / `chantier_nom`. Dans 📤 Dépenses : **la ligne « Chantier à
  rattacher », TOUJOURS présente à côté de « Payé avec »** (« — Aucun — »
  d'office ; sans chantier en cours elle le dit) — capture Timo, 13/09/2026 :
  « devant Payé avec, avoir la ligne : chantier à rattacher… pas sur la ligne
  de dépense » : **aucun lien sur les lignes du tableau**, la colonne
  « Chantier » ne fait que montrer (le rattachement après coup a été retiré).
  Rattachable = chantier de l'espace regardé, **pas réceptionné, frais pas
  déjà payés** ; revérifié DANS le geste.
- **La déduction** : dans 🏠 Clients installés, 🔧 Frais → parts des
  techniciens et part BMI calculées sur **frais facturés − dépenses
  rattachées qui COMPTENT** (ni en attente du DG, ni rejetées), jamais
  négatif (`fraisAPartager`) ; le panneau le dit, la confirmation aussi, et
  la fiche mémorise `depenses_deduites` / `frais_a_partager` (informatif : le
  serveur protège les parts de l'équipe, pas ces deux champs). La fiche du
  chantier montre « 🧾 Dépenses rattachées : X ». Aucune commission de
  commercial touchée. Rien à coller dans Supabase (une dépense se modifie
  déjà par tout compte non lecteur ; la répartition reste admin).

### 💼 L'ARGENT REMIS À UN TECHNICIEN POUR UN CHANTIER (07/10/2026, « b, a oui mais rendre le reste… b oui, c oui, lance »)
- Timo : « le gérant ou l'administrateur qui donne de l'argent lié à un
  chantier ne peut pas détailler à quoi il a servi… il faut choisir aussi le
  technicien qui reçoit… ce technicien, dans son espace, peut détailler ».
  Règle pure **`lib/argentChantier.js`**, cadres **`components/ArgentChantier.jsx`**.
- **La remise** : 📤 Dépenses, dès qu'un chantier est choisi, **« Argent remis
  à »** OBLIGATOIRE (`critiqueRemisA`, dans le geste) — l'équipe du chantier,
  sinon tous les techniciens de l'espace (`techniciensProposes`), ou
  « Personne — payé directement ». La dépense reste ordinaire (caisse, DG,
  déduction) et porte `remis_a: { id, nom }` ; sa ligne dit « 💼 remis à ».
- **« b » : UN total par chantier** (`soldeArgentChantier` : reçu = remises
  qui comptent, en attente du DG à part ; détaillé ; rendu ; reste). Le
  **détail** et les **demandes de retour** vivent sur la FICHE du technicien
  (`argent_chantier: { justifs, retours }`, champ personnel, rien à coller) —
  **un détail n'est JAMAIS une dépense de plus**. Jamais plus que le reste ;
  « c » : possible tant qu'il reste quelque chose.
- **Rendre le reste** : le technicien annonce (≤ reste) → **rien ne bouge**
  jusqu'à la validation ; **✅ Reçu** (administrateur, ou gérant de la boutique
  qui reçoit ; argent du DG = administrateur — `peutValiderRetour`, revérifié
  par `critiqueValidationRetour`) écrit une dépense NÉGATIVE
  `CATEGORIE_RETOUR_CHANTIER` sur la caisse qui avait payé (`caissesDuRetour` ;
  avance de poche, comptable ou enveloppe → le tiroir de la boutique) : la
  caisse est créditée sur-le-champ, la charge du chantier baisse
  (`depenseCompteAuChantier` : `!== 0`). **✖ Refuser** : motif obligatoire.
  Le tiroir lit la ligne comme une sortie négative ; le compte mobile comme une
  entrée ; DG / BANQUE par `compteSigne` ; le journal en « argent qui rentre ».
- Une remise ne change pas de chantier (`critiqueChangementChantier`) et ne se
  supprime pas si elle est déjà engagée (`refusSuppressionRemise`). Fiche du
  chantier (🛠 Travaux, 🏠 → 🔧 Frais) : `ArgentDuChantier`.
- ⚠ Aucun déclencheur serveur : le technicien pourrait techniquement écrire sa
  fiche autrement ; c'est l'application qui décide (dit à Timo).
  ~~Pas de notification au gérant~~ — **RETOURNÉ le jour même** (« ajoute la
  notification au gérant ») : liste B (`infosDepuisDiff`, notifications.js) —
  rendu annoncé → le gérant de la boutique dont la caisse le recevra + les
  administrateurs ; reçu / refusé → le technicien. Rien dans 💬 Messages.
  Banc `tester-notifications` (+3), éprouvé (gérant retiré : il tombe).
- **✏️ Modifier change aussi « Argent remis à »** (capture Timo, le jour même :
  « à qui l'argent a été remis ? on peut aussi modifier ») : case sous
  « Chantier rattaché » (choix exigé, « Personne » d'office pour une ancienne
  dépense rattachée), `remisA` dans `critiqueModifDepense` / `modifierDepense`
  (journal « remis à : A → B », un chantier retiré emporte la remise), revérifié
  DANS le geste (`critiqueRemisA`, et `refusSuppressionRemise` si le technicien
  d'avant a déjà justifié ou rendu). Banc (+2), éprouvé. Et le double
  « 🏠 🛠 » de la colonne Chantier est retiré (un travail à crédit garde son 🛠). Banc (14
  contrôles), éprouvé (reste dépassé, gérant d'une autre boutique, refus de
  saisie retiré). Deux contrôles RETOURNÉS. Chapitres 15 et 17.

### 💸 L'ARGENT REMIS À QUELQU'UN, POUR TOUTE DÉPENSE (10/10/2026, « A b, B b, C a, D a »)
- Timo : « pas seulement pour un chantier… pour chaque dépense côté gérant ou
  administrateur, choisir le destinataire… et le destinataire justifie ».
  Le mécanisme du 07/10 (§ précédent) s'étend, rien de neuf à coller.
- **A b** : tout le personnel de l'espace regardé (`personnesProposees`,
  lib/argentChantier.js — jamais un client, un compte désactivé ni soi-même ;
  pour un chantier, son équipe en tête, marquée 🏠 ; **les SALARIÉS d'abord** dans chaque groupe — `SALARIES`, puis technicien à commission, commercial, administrateur, chacun par nom : Timo, 23/10/2026, « afficher les salariés avant les autres »). `techniciensProposes`
  RETIRÉE. **B b** : hors chantier, ~~« Personne — payé directement » d'office~~ (RETOURNÉ le 22/10/2026 : plus de choix d'office, voir § « 💸 PERSONNE — PAYÉ DIRECTEMENT ») ;
  la case n'y est que pour le gérant et l'administrateur
  (`peutRemettreHorsChantier`, revérifié par `critiqueRemisA(…, profile)`) ;
  pour un chantier, le choix reste exigé. **C a** : l'onglet **« 💼 Argent
  reçu »** (`screens/ArgentRecu.jsx`, cadre `MonArgentRecu`) n'apparaît que
  chez qui a reçu de l'argent (App.jsx, `aDeLArgentRecu`, hors client, avec le
  nombre à expliquer, `nbAExpliquer`) ; pas dans `ONGLETS_ROLE` — un clic de
  notification l'ouvre quand même. Le cadre du technicien a QUITTÉ 📤 Dépenses.
  **D a** : hors chantier, chaque remise est un DOSSIER à part (`remise_id` /
  `remise_libelle` sur les justifs et retours, `soldeDossier`,
  `soldeArgentRemise`, `argentRecu`) ; un chantier garde son total.
- Rendu validé hors chantier : la ligne négative s'appelle **« Argent rendu »**
  (`CATEGORIE_RETOUR_ARGENT`, `CATEGORIES_RETOUR_ARGENT` lu par les comptes
  mobiles), sans chantier, `retour_chantier.remise_id`. Une remise hors chantier
  ne reçoit pas de chantier après coup (`critiqueChangementChantier`) ; ✏️
  Modifier ne l'emporte plus avec le chantier (contrôle RETOURNÉ). Notifications
  : titre « ↩ Argent rendu — », le reçu / refusé ouvre « 💼 Argent reçu ».
- ⚠ Pas de notification quand l'argent est REMIS (non demandé, proposé à
  Timo). Banc (+11, l'écran RENDU par `scripts/_rendu-argent-recu.jsx`),
  éprouvé (sommes additionnées, vendeur autorisé hors chantier, mauvaise
  catégorie, client proposé) ; quatre contrôles RETOURNÉS. Chapitres 15, 17 et
  les guides (vendeur, commercial, magasinier, gérant) à jour. Rien à coller.
- **« Laisse le remboursement dans Mon salaire » (10/10/2026)** : un
  remboursement d'avance de frais payé avec le salaire n'est pas une prime ; il
  reste hors de 💰 Primes reçues. Ne pas le reproposer.

### 💸 « PERSONNE — PAYÉ DIRECTEMENT » DIT À QUI, ET LA PERSONNE PAYÉE EST PRÉVENUE (22/10/2026, « Ab, Bb, Cb, texte ok »)
- Capture Timo (✏️ Modifier, « Personne — payé directement ») : « on peut
  demander le nom et le numéro de la personne… et la personne reçoit aussi le
  message de réception des fonds », puis « Personne payé n'est pas choisi
  d'office… la case reste à choisir… sinon impossible d'enregistrer la
  dépense ». Règle pure **`lib/payeDirectement.js`** (sans import).
- **« Argent remis à » n'a PLUS de choix d'office** (formulaire de 📤 Dépenses,
  là où la case existe : gérant + administrateur, et tout chantier) :
  « — Choisir — », refus DANS le geste (`critiqueChoixRemis`). **« A b »** :
  « Personne » exige le **NOM** de qui a reçu l'argent (le nom exigé partout,
  sa réponse à la question posée), le numéro WhatsApp est facultatif (8
  chiffres s'il est tapé ; la case s'appelle **« Son numéro »** tout court
  depuis le 23/10/2026, « Facultatif » écrit DANS la case — Timo : « Ecrire
  son numéro, tout court ») — `critiquePayeA`, `paye_a = { nom, tel }` sur la
  dépense, « 💸 payé à … » sur la ligne. ⚠ Le paiement du **loyer** garde son
  geste (`duFormulaire: false`, le propriétaire est sur la fiche du local).
- **« B b »** : modèle **`fonds_remis`** (UTILITY, 6 trous : nom, montant, date,
  moyen — « espèces » / « Mobile Money (Flooz) » / « virement bancaire » —,
  « catégorie — description », « qui a saisi, caisse » — `TEXTE_FONDS_REMIS`, le
  texte accepté par Timo). Envoyé du numéro BMI, sans question ni repli, **UNE
  fois** (`avise_le`, posé dans la même écriture que la ligne du fil par
  `apresEnvoi` d'`envoyerRecuSansQuestion`), quand la dépense **compte** : à la
  saisie sous 5 000 F, à la **validation du DG** au-dessus ; une dépense rejetée
  n'envoie rien. ⚠ Le mur : la boutique de la dépense en formation → rien.
  Ligne **PRIVÉE** dans 📲 WhatsApp (`depense_id`, recomposée par
  `texteLignePrivee`). **« C b »** : ✏️ Modifier ajoute ou corrige le nom et le
  numéro (facultatifs là : une ancienne dépense n'en a pas ; un numéro exige le
  nom) et envoie le message si la personne n'en a jamais reçu ; la marque reste
  si le NUMÉRO ne change pas.
- **À créer par Timo chez YCloud** (utility, fr). ~4 F. D'ici l'accord, rien ne
  part et l'écran le dit. Rien à coller dans Supabase. Bancs : Chromium
  `verifier-ecran-loyer` (+11, la case vide, le nom exigé, la dépense écrite),
  `verifier-whatsapp` 76 (12, la chaîne de l'avis rendue), éprouvés (choix non
  exigé, nom facultatif, compte ignoré, marque oubliée, ligne non privée) ;
  quatre contrôles RETOURNÉS (`verifier-cloisonnement` : plus de « Personne »
  d'office, ✏️ Modifier async avec `payeA`) et trois (`verifier-whatsapp` :
  cinquante-six modèles, modèles à ligne, seize privés). Chapitre 17 et guide du
  gérant à jour.
- **🔒 QUI LIT LE DÉTAIL DANS 📲 WHATSAPP** (22/10/2026, « oui ajoute-le ») : la
  ligne est privée ; le détail se lit par celui qui l'a envoyé (`de_id` — le DG
  quand l'avis part à sa validation), le principal, **et la personne qui a SAISI
  la dépense** (`lecteursEnPlus`, lib/lignesPrivees.js → 4e argument de
  `peutLireLignePrivee`) — par `par_id` SEUL, jamais par le nom (homonymes).
  Les lignes déjà écrites en profitent (calculé à l'affichage). ⚠ La personne qui
  a saisi ne reçoit PAS `fonds_remis` (il va au seul numéro de la personne
  payée) ; au-delà du seuil elle reçoit `depense_validee` et le 💬 Messages de
  la décision. Banc 76 (+2, l'écran RENDU pour AMA, TIMO, ADMIN2, KOSSI),
  éprouvé ; un contrôle RETOURNÉ (l'appel de l'écran). Chapitre 17 à jour.

### 💼 QUI SORT L'ARGENT D'UNE CAISSE (10/10/2026)
- Capture Timo (« Argent remis à… dans dépense d'un commercial ? ») : un
  TECHNICIEN voyait dans « Payé avec » toutes les caisses (celle de la boutique
  d'office) et la case « Argent remis à » — le tiroir baissait sans que
  personne n'y ait touché. Sa règle : **« il fait une dépense avec son argent
  ou il justifie l'argent reçu… techniciens, commerciaux, vendeurs. Les seules
  personnes à remettre l'argent : le gérant, les admin, les comptables et
  parfois le responsable commercial »**.
- `ROLES_REMISE_ARGENT` (admin, gérant, comptable, resp. commercial) /
  `payeDeSaPocheSeulement` / `MOTIF_DE_SA_POCHE` (lib/validationDepenses.js).
  Hors de cette liste : « Payé avec » n'offre QUE l'avance personnelle
  (`optionsPayeAvec(…, { seulementPoche })`), « Argent remis à » ne s'affiche
  pas, et `construireDepenseSaisie` refuse toute autre origine DANS le geste.
  🧰 Outillage (réparation) suit : ⚠ **le chef technicien ne paie plus une
  réparation avec une caisse** ; **le magasinier, si** (« laisse le magasinier
  payer avec la caisse », 10/10/2026 — ajouté à `ROLES_REMISE_ARGENT` ; il n'a
  pas 📤 Dépenses, ça ne vaut que pour la réparation d'un outil). L'argent REÇU
  pour un chantier se justifie (💼), jamais ressaisi en dépense.
- ⚠ Le comptable (lecture seule) et le resp. commercial (pas d'onglet
  📤 Dépenses) sont dans la liste mais n'ont aujourd'hui AUCUN écran pour
  saisir une dépense. **« Laisse le responsable commercial comme ça »
  (10/10/2026)** : on ne lui ouvre pas 📤 Dépenses pour payer ses
  commerciaux. Ne pas le reproposer.
- Banc (3 contrôles), éprouvé (refus du geste retiré, case affichée). Trois
  contrôles RETOURNÉS (la saisie « caisse » se joue avec un gérant ; la liste
  porte `seulementPoche`). Rien à coller. Chapitres 17 et 19 à jour.

### 💰 « PRIMES REÇUES » POUR TOUS CEUX QUI PEUVENT EN RECEVOIR (10/10/2026, « A b, B a, C a »)
- Timo : « tout utilisateur qui peut recevoir une prime devrait avoir
  l'onglet primes reçues ». Avant, seul le technicien à commission l'avait.
- **« B a »** : d'office pour `ROLES_PRIMES_RECUES` (calculs.js) = le
  technicien à commission + `SALARIES` (vendeur, gérant, magasinier,
  technicien BMI, resp. commercial, comptable) — dans `ONGLETS_ROLE` (donc
  retirable dans 🔐 Pouvoirs) et dans chaque menu d'App.jsx. **Pas le
  commercial** (ni paie, ni équipe de chantier), ni le client, ni l'admin.
- **« A b »** : l'écran (`screens/PrimesRecues.jsx`) réunit les parts
  d'installation et 🎁 primes sur chantier (`primesDeTechnicien`) ET les
  primes sur salaire (`primesSurSalaire` : sans les remboursements de frais
  `hors_cnss`, « versée » quand le salaire du mois est entièrement payé), la
  fiche lue par `utilisateursDeLEspace`. **« C a »** : 💵 Ma commission et
  💵 Mon salaire gardent aussi les leurs.
- Rien à coller. Banc (5 contrôles, l'écran RENDU par
  `scripts/_rendu-primes.jsx`), éprouvé (garde d'App remise au technicien,
  remboursement compté). Les guides gagnent l'onglet (et le chapitre 16 pour
  le comptable et le magasinier). Chapitres 2 et 16, guides à jour.

### 📤 Dépenses pour les techniciens (13/09/2026)
- Timo : « ouvrir l'onglet Dépenses au technicien, mais ils ne verront que
  leurs propres dépenses, pas toutes les dépenses ». Technicien ET technicien
  BMI ont l'onglet ; l'écran passe par `depensesVisibles` (validationDepenses.js :
  `par_id`, ou `par` = leur nom pour les anciennes), titre « Mes dépenses ».
  ⚠ La table des dépenses n'est pas cloisonnée par personne côté serveur :
  ce filtre est la seule barrière. Le serveur accepte déjà leur écriture
  (seul le compte en lecture seule est refusé) : rien à coller.

### Catégories de dépenses
- Timo (13/09/2026) : « ajouter Livraison, le manger, le carburant, commande
  en Chine » → `CATEGORIES` (constants.js) : Livraison, Carburant,
  Nourriture, Commande en Chine, insérées après Transport ; « Autre » reste
  en dernier. Le banc le vérifie.

- **« Chantier » et « Visite »** (14/10/2026, « A a, B a ») : juste après
  Nourriture (`CATEGORIE_CHANTIER`, `CATEGORIE_VISITE`), des charges. **Une
  dépense « Chantier » porte OBLIGATOIREMENT son chantier** (« Chantier à
  rattacher ») — sinon elle ne serait pas déduite des frais d'installation :
  `critiqueCategorieChantier` / `MOTIF_CHANTIER_OBLIGATOIRE`
  (lib/validationDepenses.js), revérifiée dans `construireDepenseSaisie` ET
  `critiqueModifDepense` (passer en « Chantier » sans chantier, ou détacher le
  chantier d'une dépense « Chantier » : refusé) ; phrase rouge à l'écran
  (`data-chantier-obligatoire`). « Visite » reste libre. Rien à coller. Banc
  (+3, un RETOURNÉ — la liste, et l'import de Depenses.jsx), éprouvé (saisie,
  modification, place, phrase). Chapitre 17 et guide du technicien à jour.

### 🛠 Travaux à crédit (13/09/2026)
- Timo : « des chantiers qu'on exécute et au fur et à mesure on fait des
  dépenses… manger, carburant font partie de la prestation… câble, tuyau et
  autres s'additionnent aux articles sortis de la boutique sauf qu'eux sont
  des articles HB… la ligne de frais de prestation, en pourcentage ou à taper
  librement [sur TOUS les articles]… les articles sortis sont facturés au prix
  de la boutique… le jour où le client finit de payer, le travail à crédit
  quitte l'onglet pour rester dans Clients installés » ; nom choisi par lui :
  **« 🛠 Travaux à crédit »** (« Chantiers » prêtait à confusion) ; **option A
  = une TRACE** dans Clients installés (pas de PV, pas de réception, pas de
  commission). UNE règle pure, `lib/travaux.js` ; écran `screens/Travaux.jsx`
  MESURÉ dans Chromium (`verifier-ecran-travaux`).
- **Une fiche de travaux = une ligne de `clients_installes`** marquée
  `travaux: true`, statut fixe « travaux », boutique portée par la fiche
  (`boutiqueDuChantier` la lit) : rien à coller dans Supabase. Onglet pour
  admin, gérant, vendeur, magasinier ; ouvrir / HB / prestation = gérant,
  admin ; sortir un article = magasinier, gérant, admin ; facturer =
  vendeur, gérant, admin — revérifié DANS le geste.
- **Articles de la boutique : le stock baisse TOUT DE SUITE** (ajustement
  négatif `sortie_travaux`, `travaux_id`), facturés au prix de vente de la
  boutique, coût = prix d'achat ; retirer une ligne = ajustement
  `retour_travaux` (jamais d'effacement), refusé une fois facturé. **Articles
  HB** : pas de stock, prix payé + prix facturé. **Frais de prestation** :
  `{mode:"pct"|"montant", valeur}`, % de TOUS les articles (boutique + HB).
  **Coût** = articles au prix d'achat + petites dépenses rattachées qui
  comptent (chantier 1, même mécanisme : ligne « Chantier à rattacher »,
  libellé préfixé 🛠).
- **Facturer** envoie le panier à 💰 Ventes (`preRempliPourFacture`) : lignes
  de stock **`deja_sorti`** (le contrôle de stock les ignore, `stockVendu` et
  l'index aussi — jamais une seconde sortie), HB `hors_boutique`, prestation
  en ligne libre « Frais de prestation » (compte dans le chiffre d'affaires).
  L'encaissement reste celui de Ventes (espèces ou crédit avec avance) ; la
  vente porte `travaux_id` et **le reçu (et la dette) reviennent sur la
  fiche** (`lierFacture` : `vente_id`, `dette_id`, `facture_le`,
  `facture_numero`). **Soldé** (`travauxSolde`, calculs.js : facturé et dette
  à 0, ou comptant) = la fiche quitte l'onglet et apparaît dans 🏠 Clients
  installés, catégorie « 🛠 Travaux soldés », trace (facturé / coût / marge),
  sans Frais, Programmer, Entretien ni PV. Une fiche non soldée n'y est jamais.
- **Supprimer des travaux** (13/09/2026 : « tant qu'il n'y a pas d'article
  rattaché… l'admin principal… les dépenses liées resteront dans Dépenses
  pour traçabilité ») : principal seul, refusé s'il reste un article (les
  retirer d'abord, ils reviennent en stock) ou si c'est facturé ; la fiche
  part à la corbeille 30 jours ; les dépenses gardent leur `chantier_nom` et
  restent dans 📤 Dépenses. **L'équipe** (« choisir un technicien comme
  responsable d'équipe, comme dans Clients installés ») : techniciens de
  l'espace regardé cochés, un responsable ⭐, parts à 0 — admin (le serveur
  réserve la structure de l'équipe à l'admin / resp. commercial).
  Aucune répartition de frais sur des travaux.
  ⚠ **Un article HB facturé ne crée PAS de dépense** (07/10/2026, « b,
  laisse comme aujourd'hui ») : son prix payé reste une information de la
  fiche. Ne pas le reproposer.
- **Les colonnes du tableau des articles disent l'UNITÉ ou le TOTAL**
  (08/10/2026, NIMAN : « les 599 700 viennent d'où ? » puis « c'est le prix
  total qui est en réalité le prix facturé » → « oui lance ») : « Prix
  unitaire facturé · Coût unitaire · Total facturé · **Total coût** » (colonne
  ajoutée, qté × prix d'achat). Additionner les deux colonnes de totaux
  redonne le titre (« … facturés, coût … ») ; le carré « Coût (articles +
  petites dépenses) » y ajoute les dépenses rattachées. Affichage seul. Banc
  (`verifier-ecran-travaux`, +2, un RETOURNÉ), éprouvé. Chapitre 15 à jour.
- **🧾 LA FACTURE DE TRAVAUX = LE REÇU DE LA VENTE, ET LE RELEVÉ AVANT**
  (10/10/2026, « la meilleure façon d'envoyer la facture au client, c'est un
  reçu de vente ? » → « a, b »). La facture reste la VENTE (un seul numéro, la
  caisse, la clôture, la dette, les relances) — **pas de document « facture »
  à part avec un second numéro**. **« a »** : une vente de travaux porte
  `travaux_id`, `travaux_lieu`, `travaux_objet` (`champsTravauxDocument`), sa
  dette aussi ; son reçu s'intitule **« FACTURE — TRAVAUX »** (« N° de facture
  (reçu) ») avec un bloc TRAVAUX (lieu, objet) ; à crédit, le reçu de la dette
  GARDE son titre (`titreRecuDette`), porte « FACTURE — TRAVAUX » dessous et le
  motif « Travaux à crédit ». `avecInfoTravaux` (lib/travaux.js) retrouve le
  chantier d'une dette d'AVANT par sa vente ; `imprimerRecuDeVente` et
  📋 Dettes y passent. **« b »** : bouton **« 🧾 Relevé des travaux »** sur la
  fiche, AVANT la facture (`ROLES_FACTURER`, revérifié DANS le geste ; disparaît
  une fois facturé) — `imprimerReleveTravaux` (impression.js, `STYLE_RECU`) :
  lieu, objet, lignes au prix FACTURÉ (`lignesReleve` : ni prix d'achat, ni
  mention HB), prestation, TOTAL À FACTURER, « ce relevé n'est pas une
  facture ». Le message WhatsApp automatique ne change pas (modèle Meta). Rien
  d'écrit par le relevé, rien à coller. Banc (+8, les documents IMPRIMÉS par un
  témoin), éprouvé (titre retiré, dette d'avant ignorée, prix d'achat sur le
  relevé) ; trois contrôles RETOURNÉS (trois `STYLE_RECU`, `vt` dans
  `imprimerRecuDeVente`, la vente qui porte le chantier). Chapitre 15 à jour.
- **🏷 LA REMISE SUR UN ARTICLE DES TRAVAUX** (10/10/2026, « on peut offrir
  des remises sur les prix des articles comme dans Ventes ? » → « A a, B a, C a,
  D a ») : colonne **Remise** sur chaque ligne (stock et HB), bouton « Remise »
  (`remiser`, Travaux.jsx), en F ou en % (`lireRemise`), vide = retirée ;
  `remise` (montant) sur la ligne, `poserRemise` / `critiqueRemiseTravaux`
  (lib/travaux.js). **Les règles de 💰 Ventes**, réutilisées
  (`remiseLigneExigeAdmin`) : > 3 % = administrateur ; jamais plus que la
  ligne ; elle part dans Ventes en `remise_ligne` (`panierPourFacture`), donc
  **la remise générale y est refusée** (`critiqueRemises`, champ grisé).
  **« A a »** gérant + administrateur (`ROLES_FICHE`), revérifié DANS le geste
  sur la fiche fraîche ; **« B a »** `totalArticles` est NET (la prestation en %
  s'y calcule) ; **« C a »** une ligne > 3 % ne se facture que par
  l'administrateur (`critiqueFacturationRemises` dans « Facturer » — la base
  refuserait sinon, securite-14) ; **« D a »** modifiable tant que ce n'est pas
  facturé. Le relevé a sa colonne Remise (seulement s'il y en a une) ; le coût
  ne bouge pas. Rien à coller. Bancs `verifier-cloisonnement` (+8) et
  `verifier-ecran-travaux` (+4, joué dans Chromium), éprouvés (prestation sur le
  brut, gérant au-delà de 3 %, facturation sans « C a ») ; trois contrôles
  RETOURNÉS (les colonnes). Chapitre 15 à jour.
- **L'article à sortir se choisit en TAPANT son nom** (capture Timo,
  13/09/2026 : « tous les articles apparaissent… un grand nombre dans lequel
  il faut chercher son article… saisie libre avec proposition à partir de la
  première lettre ») : plus de liste déroulante, LE champ commun
  `ChampSuggestions` avec `propositionsStock` (nom en entier, « N en stock ·
  prix » dessous, articles de la boutique regardée). Un CLIC lie l'article ;
  un nom tapé ne lie que s'il est EXACT (`produitSaisi`, sans accents ni
  majuscules), jamais par ressemblance ; sans article lié, « Sortir du
  stock » le dit. La ligne HB reste en saisie libre (voulu). Mesuré dans
  Chromium (« deye » → une seule proposition, clic → ✓ lié).
  **Les cases sont nommées** (captures Timo, 13/09/2026 : « les lignes ne
  sont pas nommées au-dessus… Article, Quantité. Même chose pour les
  articles HB ») : `Field` Article / Quantité pour la sortie, Article /
  Quantité / Prix payé (F) / Prix facturé (F) pour le HB ; **la ligne d'aide
  (« ✓ N en stock ») est SOUS la grille**, sinon la case Quantité s'étirait à
  sa hauteur (« la ligne de quantité s'élargit ») — le banc mesure la hauteur.

### 💧 LES POMPES : CE QU'ON EN SAIT, ET CE QU'ON NE PROMET PAS (20/09/2026)
- Timo : « j'ai mis les modèles de pompe mais **pour un commun des mortels,
  impossible de savoir la puissance, la profondeur, le débit et la tension** ».
  Puis : « il manque si la pompe est **hybride** ou non » (**case à cocher**,
  sa décision — la ligne à trois choix a été proposée et écartée), « **les 2** »
  (les deux étapes), « on part sur **A** ; avec le temps on peut implémenter le
  C, mais pas aujourd'hui », et « les pompes sont rangées dans **domaine
  forage, catégorie pompe** ». Règle pure `lib/pompes.js` (sans import).
- ⚠⚠ **CE QUI A ÉTÉ TROUVÉ EN CHERCHANT, ET QUI EST PIRE QUE LE MANQUE** : la
  fiche d'un article portait DÉJÀ **`tension`**, **`fiche_technique`** (un
  lien) et **`notes`** — **et AUCUN des trois ne s'affichait nulle part**. Ni
  dans le tableau 📦 Stocks, ni dans la fenêtre « Rechercher un article », ni
  sur un devis. On les remplissait **dans le vide** : on croit avoir noté.
  Les trois se lisent maintenant. `tension` est **RÉUTILISÉE**, jamais doublée.
- ⚠⚠ **LA DIFFICULTÉ QUI COMMANDE TOUT LE RESTE — LA COURBE.** Une pompe **ne
  donne PAS son débit maximal à sa profondeur maximale** : une « 60 m · 3 m³/h »
  fait 3 m³/h EN SURFACE, et peut-être 0,8 m³/h à 55 m. Dire au client « cette
  pompe vous donnera 3 m³/h à 56 m » serait un **mensonge**, et l'installation
  serait ratée. Donc : **l'application ne promet JAMAIS un débit à une hauteur
  donnée** — elle dit quelles pompes MONTENT assez haut et renvoie à la fiche
  du fabricant. Le banc interdit toute fonction qui prétendrait le calculer.
- **ÉTAPE 1 — les cinq renseignements** : puissance (kW), profondeur max (m),
  débit max (m³/h), tension (V), **case « hybride »**. ⚠ Ils n'apparaissent
  **QUE sur une pompe** — pas question de demander sa profondeur maximale à un
  tournevis. **C'est la CATÉGORIE qui décide**, jamais le nom : sinon un
  « tuyau de pompe » deviendrait une pompe (le banc l'éprouve). La fiche se lit
  **partout où on choisit un article** — tableau 📦 Stocks, fenêtre de 💰 Ventes,
  champ à suggestions — **et sur le devis du client**, sous la ligne.
  ⚠ Une ligne ordinaire ne porte rien et **ne grandit donc pas** dans le PDF :
  la mise en page du bas du devis est mesurée au millimètre, et elle est restée
  au vert.
- **ÉTAPE 2 — « 💧 Quelle pompe pour ce forage ? »** (option « A »), dans le
  volet du devis, **affiché seulement si le métier ouvert a des pompes en
  stock** : aucun réglage à faire, rien à l'écran là où ça n'a pas de sens.
  - Quatre questions : **niveau dynamique**, hauteur du réservoir, longueur de
    tuyau, besoin en litres/jour. ⚠⚠ **LE NIVEAU DYNAMIQUE, PAS LA PROFONDEUR
    DU FORAGE** — la profondeur à laquelle l'eau se stabilise PENDANT le
    pompage. **C'est le foreur qui le donne** ; sans lui on refuse de calculer,
    et le refus le DIT.
  - Le calcul : 45 m (l'eau) + 8 m (le réservoir) + 3 m (frottements) = **56 m**,
    et 3 000 L ÷ 6 h = **0,5 m³/h**. ⚠ Les frottements sont une **ESTIMATION**
    (ils dépendent du diamètre du tuyau, qu'on ne demande pas) : l'écran écrit
    « estimés », et le pourcentage se règle dans ⚙ Paramètres à côté du rail
    (`pertes_tuyau_pct`, admin — **rien à coller**).
  - ⚠ **Une pompe NON RENSEIGNÉE est invisible au calcul, et l'écran le DIT** —
    sinon le vendeur croit qu'aucune pompe ne convient. Celles qui sont trop
    courtes sont **écartées en le disant**, jamais escamotées.
  - **L'étude ne s'enregistre pas** : elle aide à choisir, le vendeur ajoute
    ensuite la pompe comme un article ordinaire.
- ⚠⚠ **LE DÉFAUT DU LENDEMAIN : ON SAISISSAIT DANS LE VIDE, ENCORE** (capture
  Timo, 20/09/2026 : « dans stock rien que la tension qui s'affiche… même
  chose dans vente »). Il saisit 0,4 kW / 95 m / 1,5 m³/h dans **✏️ Corriger**,
  et seule la TENSION ressortait. Les champs étaient au formulaire et relus à
  l'ouverture — mais `enregistrerCorrection` ne recopiait PAS les quatre
  nouveaux dans l'article : ils repartaient avec `avant`, donc vides.
  `tension` y était depuis toujours : **c'est exactement ce qui rendait le
  symptôme lisible**. Corrigé le jour même ; **la case « hybride » manquait
  aussi à la liste des changements** — la cocher seule répondait « Rien n'a
  été modifié » (nouveau genre `case`, raconté en Oui / Non).
  ⚠ **Une CRÉATION écrivait bien les quatre** : seule la correction les
  perdait, et c'est le chemin qu'on prend pour renseigner des pompes DÉJÀ au
  stock — donc le seul qui servait vraiment. **Le banc lit désormais le bloc
  `apres` lui-même** et exige les cinq clés ; éprouvé en retirant la
  profondeur : il tombe. La leçon du 20/09 est celle du 20/09 au matin, d'un
  cran plus loin : **un champ qu'on saisit et qui ne s'enregistre pas est pire
  qu'un champ absent.** ⚠ Les articles saisis AVANT le correctif sont restés
  vides : il faut rouvrir leur fiche et réenregistrer une fois.
- ⚠⚠ **ET LA PHRASE DE CONFIRMATION MENTAIT DEUX FOIS** (capture Timo, le
  jour même : « Puissance (kW) : 0 F → 1 F · Profondeur max (m) : 0 F → 130 F ·
  Débit max (m³/h) : 0 F → **2** F » pour 1,5 saisi). `fmt` est **LE format de
  L'ARGENT** : il colle « F » **et ARRONDIT au franc**. Le récapitulatif s'en
  servait pour tout ce qui est chiffré — donc une mesure sortait en francs, et
  1,5 m³/h devenait « 2 F ». ⚠ La valeur ENREGISTRÉE était juste : **c'est la
  phrase qui mentait**, ce qui est pire — on valide en croyant avoir lu.
  Depuis : `nombreFr(n, unite)` (lib/core.js, **à côté de `fmt`** pour qu'on
  voie les deux), deux décimales au plus, virgule française, et
  **CHAQUE champ porte SON unité** en quatrième mot de `CHAMPS_CORRIGEABLES` —
  « F » réservé aux deux PRIX, « kW », « m », « m³/h », « V », et rien pour une
  quantité (le seuil et la quantité initiale s'écrivaient eux aussi en francs).
  Le banc exerce la règle ET lit la table des champs ; éprouvé en remettant
  « F » sur le débit, et en faisant arrondir `nombreFr` : les deux tombent.
- ⚠ **L'OPTION « C » RESTE OUVERTE, et c'est sa décision** : saisir 3 à 5 points
  de la vraie courbe par MODÈLE (à 20 m → 2,1 m³/h, à 40 m → 1,4…) permettrait
  d'annoncer un débit pour de bon. « Avec le temps on peut implémenter le C.
  **Mais pas aujourd'hui.** » Ne pas le construire sans sa demande.
- ⚠ **Un contrôle a été RETOURNÉ, pas assoupli** : la colonne figée de 📦 Stocks
  exigeait le TEXTE `…celluleFigee(…)}`}>{p.nom}</td>` — la cellule porte
  maintenant la fiche, le lien et les notes. Ce qui est MESURÉ n'a pas bougé
  (la cellule reste collée à gauche avec son fond), et **un contrôle de plus**
  vérifie que la fiche est DANS la cellule figée, donc qu'elle défile avec elle.
- **Rien à coller dans Supabase** : tous ces champs vivent sur la fiche d'un
  article et sur les boutiques, que l'administrateur écrit déjà.

### 📅 L'AVIS WHATSAPP D'AFFECTATION À UN CHANTIER (12/10/2026, « Aa, Ba, Ca, texte ok »)
- Capture Timo des messages internes « 📅 Vous avez été affecté… » : « un
  message WhatsApp… de cette manière mais amélioré », puis « un chef d'équipe
  remplacé aussi devrait être notifié qu'il n'est plus le chef d'équipe ».
  Règle pure **`lib/affectationChantier.js`** (lisible par le serveur), textes
  dans lib/whatsappModeles.js (`TEXTE_AFFECTATION_CHANTIER`, `TEXTE_CHANGEMENT_AFFECTATION`,
  `TEXTE_RAPPEL_INSTALLATION`, tous UTILITY, fr).
- **`affectation_chantier`** (9 trous : technicien, rôle « chef d'équipe ⭐ » /
  « membre de l'équipe », installation, client, jour en clair, lieu, lien de la
  position GPS — « non enregistrée » sinon —, équipe le chef d'abord, contact).
  **« A a »** : le numéro du client au CHEF seulement ; les autres lisent « à
  joindre par le chef d'équipe X ». **« B a »** : **`changement_affectation`**
  (3 trous : technicien, client, la phrase) pour un RETIRÉ, un CHEF REMPLACÉ
  qui reste (« Vous n'êtes plus le chef d'équipe ; le nouveau chef est X. Vous
  restez dans l'équipe. »), toute l'équipe quand la DATE bouge — plusieurs
  changements = UNE phrase. `changementsAffectation(avant, apres)` décide
  (nouveau membre, nommé chef ou première programmation → l'affectation ;
  rien de changé → personne), pour 💬 Messages ET WhatsApp.
- 🏠 Clients installés → ✅ Programmer : après l'enregistrement, sans question
  ni repli (`envoyerRecuSansQuestion`), ligne dans 📲 WhatsApp (`chantier_id`) ;
  ⚠ le mur = l'espace du CHANTIER ou un technicien de formation → rien ; une
  fiche sans numéro est DITE dans la confirmation.
- **« C a »** : **`rappel_installation`** (8 trous), la VEILLE à 17 h au chef
  d'équipe, SERVEUR SEUL (`installationsDeDemain`, api/rappels-du-soir.js, qui
  lit maintenant clients_installes / ventes / dettes ; indépendant des
  anniversaires ; rien d'écrit) : chantier en cours, pas de formation
  (`chantierDeFormation`), ni travaux ni corbeille, chef réel, actif, non
  bloqué, avec un numéro.
- ⚠ **Les trous de `rappel_installation` vont de 1 à 8 DANS L'ORDRE du texte**
  (capture Timo : « ça devrait être 1 2 3 4… mais on a 1 4 2 3 », 2.101.538) ;
  le banc exige que les trous de ces modèles se suivent dans l'ordre.
- **📅 LE CLIENT PRÉVENU** (« Ab, Bb, Ca ») : à la première programmation
  **`installation_programmee`** (6 trous : client, installation, date, lieu,
  chef, numéro du chef — « A b », le numéro BMI si le chef n'en a pas) ; date
  déplacée → **`installation_deplacee`** (7 trous : …, nouvelle date, ancienne)
  — « B b » ; **aucun rappel la veille** (« C a »). Règle `envoiInstallationClient`
  (lib/whatsappModeles.js) ; un changement d'équipe seul n'envoie rien au client
  (un chef remplacé : son ancien numéro reste dans le message d'avant — dit à
  Timo). Écran `envoyerAvisClient` : le mur = l'espace du CHANTIER, compte
  bloqué → rien, sans numéro c'est dit. Banc +4, éprouvé.
- **À créer par Timo chez YCloud** (utility, fr). ~4 F le message. Rien à
  coller dans Supabase. Banc `verifier-whatsapp` (+16), éprouvé (numéro à tous,
  chef remplacé tu, mur ouvert côté serveur et côté écran) ; trois contrôles
  RETOURNÉS (trente-six modèles, serveur seul, modèles à ligne). Chapitre 15 et
  guide du technicien à jour.
  ✅ **Les cinq créés et approuvés le 12/10/2026.** ⚠ **`changement_affectation`
  a été RECLASSÉ MARKETING PAR META** (Timo l'avait créé en utility) : ~14 F,
  limite de Meta sur les messages marketing par personne. **Décision « a » :
  on le laisse ainsi** — ne pas proposer de le recréer sous un autre nom.
  L'application n'envoie que le nom du modèle : sa catégorie dans
  `MODELES` (utility) n'est qu'une information, elle ne commande rien.

### 🔩 LE JOURNAL DES INTERVENTIONS SUR UNE INSTALLATION (17/11/2026, « 1 oui, 2 oui, 3 séparé, 4 oui », « A non, B oui, textes ok, lance », « sans intervention ouverte, on peut envoyer le message résolu »)
- Timo : « une rubrique pour noter les interventions effectuées : panne, raison probable, solution », puis « alerter le client de la panne et de sa résolution » et « avoir les statistiques ». Règle pure **`lib/interventions.js`** (sans import, jamais `db`), composant **`components/Interventions.jsx`** (le journal dans le dossier de 🏠 Clients installés ET de 🛠 Travaux à crédit, et le panneau 📊 Pannes).
- **Rangé SUR la fiche de l'installation** (`interventions`, liste qui ne rétrécit jamais ; une erreur se corrige par une intervention de plus). Champs : date, `element` (liste : panneaux, batterie, convertisseur, régulateur, câblage et protections, pompe, portail et moteur, autre), panne, **cause probable (INTERNE, « A non »)**, technicien en charge, matériel, solution. **Deux temps** : ⏳ ouverte, puis ✅ résolue (une seule fois) — ou **résolue d'un coup** si la solution est donnée dès la saisie.
- **« 1 » qui note** : l'équipe de CE chantier (le chef en fait partie), l'administrateur, le responsable commercial. **« 2 » qui lit** : les mêmes + le gérant de la boutique de l'installation (lecture seule). **« 3 »** l'entretien (« ✅ Entretien fait ») reste un geste à part. **« 4 »** les 🛠 travaux à crédit aussi. Revérifié DANS le geste sur la fiche fraîche.
- **Deux avis WhatsApp du numéro BMI**, sans question ni repli, APRÈS l'enregistrement : **`intervention_ouverte`** (UTILITY, 4 trous : client, installation, panne, technicien) et **`intervention_resolue`** (4 trous : client, installation, date, solution) — `TEXTE_INTERVENTION_OUVERTE` / `_RESOLUE`, **les textes acceptés par Timo**, en service AVANT l'accord de Meta. **Résolue d'un coup = SEUL l'avis « résolue » part** (sa précision). ⚠ **La cause probable ne part JAMAIS** (le banc lit la fonction d'envoi). Le mur = l'espace du CHANTIER ; compte bloqué ou sans numéro : dit, rien ne part. Pas de ligne privée (rien de secret).
- **« B oui » 📊 Pannes** (en-tête de 🏠 Clients installés) : administrateur, responsable commercial, gérant (les installations de SA boutique) — `statistiquesInterventions` : total de la période (date de l'intervention, `useFiltrePeriode`), résolues / ouvertes, éléments les plus fréquents, délai moyen de résolution, par technicien, installations qui reviennent. ⚠ Ne compte que ce qui est saisi depuis ce jour.
- **Rien à coller dans Supabase** : `clients_installes_regles_roles` (securite-6/-7) ne garde pas `interventions` — un technicien de l'équipe l'écrit (vérifié dans le script). Un gérant n'écrit pas (l'écran le dit). ⚠ **À créer par Timo chez YCloud** : `intervention_ouverte` et `intervention_resolue` (utility, fr, les textes ci-dessus). ~4 F le message. D'ici l'accord de Meta, rien ne part et la confirmation le dit. Banc `verifier-cloisonnement` (+18, le journal et les statistiques RENDUS par `scripts/_rendu-interventions.jsx`, les deux gestes JOUÉS), `verifier-whatsapp` (+2) ; éprouvés (tout le monde note, cause envoyée, ouverture au lieu de « résolue », résolution multiple : chacune tombe). ⚠ L'envoi réel n'est pas joué dans le banc (fiches sans numéro) : le premier vrai message le dira. Chapitre 15 à jour.

- **📄 L'HISTORIQUE DES INTERVENTIONS SE TÉLÉCHARGE (17/11/2026, « les deux, lance… en plus du fichier qu'on peut remettre au client, un téléchargement pour l'administration, avec la cause probable »)** : lignes fabriquées UNE fois dans `lib/interventions.js` (`historiqueInstallation`, `lignesExportInterventions`), le PDF `genererHistoriqueInterventions` (src/pdf.js, le huitième document des briques communes) ne fait que les dessiner. **Deux PDF par installation**, dans le journal : « 📄 Historique (PDF) » = pour qui lit, **sans la cause probable** (celui qu'on remet au client) ; « 📄 Version administration » (rouge) = **avec la cause**, mention « DOCUMENT INTERNE… à ne pas remettre au client », réservée à ceux qui voient 📊 Pannes (`peutTelechargerAvecCause` : administrateur, resp. commercial, gérant) — l'équipe du chantier n'a que la version client, droit revérifié DANS le geste (`telechargerHistoriqueInstallation`). **Export Excel** : bouton « 📥 Excel » du panneau 📊 Pannes (`exporterInterventions`, les mêmes personnes, 13 colonnes dont cause, matériel, boutique, délai en jours, la plus récente d'abord, la période respectée). Rien d'écrit, rien à coller. ⚠ Le premier contrôle de « jamais la cause chez le client » NE PROTÉGEAIT PAS : une colonne trop étroite écrit le texte lettre par lettre dans le PDF, une recherche de mot ne le voit pas — le banc lit le PDF À PLAT (sans espaces ni barres) ET les lignes avant dessin ; éprouvé en remettant la cause dans la version client (il tombe) et en retirant le droit. Banc `verifier-cloisonnement` (+7, 3192) ; deux contrôles RETOURNÉS (neuf `doc.save`, huit en-têtes et bandeaux). Chapitre 15 à jour.

### 📅 L'ONGLET RENDEZ-VOUS (12/10/2026, « Aa, A2a, Ba, C 14h la veille et le jour même à 7h, Da, Ea, Fb, G toutes, H a »)
- Timo : « un onglet RENDEZ-VOUS… une ligne à choisir, pro et privé, accessible
  à tous les employés… pour visite, la liste des techniciens… un WhatsApp pour
  rappeler ses rendez-vous et informer toute l'équipe d'un rendez-vous pro ».
  Règle pure **`lib/rendezVous.js`** (lue par le serveur), écran
  `screens/RendezVous.jsx`, table **`rendez_vous`** (Dexie v9).
- **« A a » : une TABLE que le serveur garde** (`supabase/rendez-vous-1-table.sql`,
  banc `tester-rendez-vous`, 50) — un privé rangé sur la fiche descendrait chez
  tout le monde. **« A2 a »** : un privé ne se voit QUE par son auteur,
  administrateur principal compris (le serveur ne le fait pas descendre ;
  `rendezVousVisibles` le redit). Un pro : tout le personnel de l'espace
  REGARDÉ. Le SQL ajoute aussi `rendez_vous` à `appliquer_lot`. ⚠ **Tant qu'il
  n'est pas collé**, la synchro ignore la table sans alarme
  (`tableAbsenteDuServeur`, src/sync.js) et l'écran refuse d'enregistrer
  (`MESSAGE_TABLE_ABSENTE`) — sinon un rendez-vous coincerait tout le lot.
  **Collé par Timo le 12/10/2026 (`true | true | true | true`)** : la marque
  « table absente » s'efface d'elle-même à la synchronisation suivante.
- **« E a »** : tout employé crée, à SON nom (le serveur le revérifie) ; un pro
  se modifie / s'annule (motif obligatoire) par son auteur ou l'administrateur ;
  un participant ne fait que **✅ Fait + compte rendu** (`CHAMPS_DU_PARTICIPANT`
  = la liste du déclencheur, le banc compare) ; un privé se supprime, un pro
  s'annule. **« H a »** : le comptable lit les pro, ne crée rien.
- **« F b »** : techniciens d'abord, puis le reste du personnel. Une visite :
  au moins un participant, un **chef de la visite** (le premier coché), un
  client ou prospect choisi (`propositionsVisite`) ou tapé.
- **« D a »** : un pro créé → `rendez_vous_equipe` (WhatsApp) aux participants,
  une notification (liste B, `infosDepuisDiff` § 10) au RESTE du personnel de
  l'espace ; un changement → `rendez_vous_modifie` (déplacé, nouveau lieu,
  annulé avec motif, « vous n'en faites plus partie » — `changementsRendezVous`,
  jamais l'auteur du geste) ; un privé ne prévient personne. **Rien en
  formation**. Fiche sans numéro → dit.
- **« C »** : la VEILLE à 14 h (nouveau cron `rappels-du-soir?tournee=rendez-vous`,
  `estTourneeRendezVous` : le paramètre, sinon l'heure < 16 h) et le JOUR MÊME
  à 7 h (rappels-du-matin) — `api/_rendezVous.js` (pas une fonction : douze au
  plus), règle `rappelsRendezVous` : auteur + participants d'un pro, l'auteur
  seul d'un privé avec **`rappel_rendez_vous_prive` NEUTRE, sans l'objet**
  (« B a ») ; jamais formation, client, inactif, bloqué, sans numéro, annulé.
  Rien n'est écrit ; la table absente ne fait pas tomber la tournée.
- **« G »** : 🧲 Prospects → « 📅 Planifier une visite » (prérempli) et les
  visites + compte rendu sous la ligne ; `visite_client` APRÈS une question
  (avec les contacts BMI — sa demande), `client_prevenu_le` ; le **conflit**
  (autre rendez-vous, installation programmée le même jour) dit avant
  d'enregistrer, jamais un blocage ; Aujourd'hui / Demain / Cette semaine /
  Plus tard, passés par `HistoriqueArchive` ; la réinitialisation « formation
  seule » les emporte.
- **À créer par Timo chez YCloud** (utility, fr) : `rendez_vous_equipe`,
  `rendez_vous_modifie`, `visite_client`, `rappel_rendez_vous`,
  `rappel_rendez_vous_prive`. ~4 F le message. Bancs : `verifier-cloisonnement`
  (+21, l'écran RENDU), `verifier-whatsapp` 51 (+17), éprouvés (privé visible,
  mur du serveur ouvert, notification aux participants, envoi en formation) ;
  contrôles RETOURNÉS : quarante-trois modèles, serveur seul, modèles à ligne,
  le cron (tester-notifications). Chapitre 26 (nouveau), chapitres 2, 4, 23 et
  les sept guides à jour.
- **👥 L'ORGANISATEUR, L'ÉQUIPE ET LE CHEF D'UNE VISITE** (13/10/2026, « A a,
  B b, C ok, lance ») : Timo, « celui qui programme fait automatiquement
  partie de l'équipe… qu'il reçoive les messages même s'il ne fait pas partie
  du rendez-vous… qu'on énumère les membres de l'équipe et le chef d'équipe
  doit recevoir le numéro du client ». **L'organisateur n'est plus compté
  d'office** : il est proposé parmi les participants (« vous, l'organisateur :
  cochez-vous si vous y allez », `data-organisateur`), peut alors être le chef ;
  le refus « l'auteur n'a pas à être coché » est RETIRÉ. **Il reste prévenu et
  rappelé** (`personnesDuRdv` inchangée, son compteur aussi). **Les messages
  énumèrent l'ÉQUIPE** (`equipeDuRdv` : les participants seuls, le chef
  d'abord « (chef d'équipe) », la même liste pour tous ; la carte dit
  « Organisé par X · Équipe : … »). **« A a »** : le CHEF d'une visite
  (`estChefDeLaVisite`) reçoit le numéro du client à la création
  (**`visite_chef`**, 9 trous, écran) ET dans les rappels
  (**`rappel_visite_chef`**, 8 trous, serveur seul) ; un participant déjà
  prévenu qui DEVIENT chef le reçoit aussi (`changementsRendezVous` → `chef`).
  **« B b »** : jamais l'organisateur qui n'y va pas, ni les autres. Client sans
  numéro → « numéro non renseigné ». ⚠ **Refusé par WhatsApp** (pas encore
  approuvé) : l'écran envoie l'avis ordinaire et DIT « … n'a pas reçu le numéro
  du client » ; le serveur envoie le rappel ordinaire (`repli`). La ligne du
  fil ne recopie pas le numéro. **À créer par Timo chez YCloud** (utility, fr),
  textes acceptés (« C ok »). Rien à coller (le serveur laisse l'auteur tout
  écrire). Bancs `verifier-whatsapp` (+12) et `verifier-cloisonnement` (+1),
  éprouvés (numéro à l'organisateur, organisateur dans l'équipe, repli retiré,
  écran muet) ; cinq contrôles RETOURNÉS (quarante-six modèles, serveur seul,
  modèles à ligne, le rappel qui nommait « les autres », et trois de
  cloisonnement). Chapitre 26 à jour.

### ✅ L'AVIS WHATSAPP D'UNE TÂCHE ASSIGNÉE ET VALIDÉE (14/10/2026, « A c, B b, C b, texte ok »)
- Timo : « assigner une tâche à quelqu'un… modèle Meta ». Deux modèles UTILITY :
  **`tache_assignee`** (5 trous : personne — `nom_complet` sinon `nom` —, qui
  confie, titre, détails — « aucun » s'il n'y en a pas —, échéance — « aucune
  date fixée » —, `TEXTE_TACHE_ASSIGNEE`, **le texte accepté par Timo**) et
  **`tache_validee`** (3 trous : personne, qui valide, titre —
  `TEXTE_TACHE_VALIDEE`, **texte proposé, accepté par Timo le 14/10/2026**) —
  `envoiTacheAssignee` / `envoiTacheValidee`, lib/whatsappModeles.js.
- **« A c »** : à l'assignation ET à la validation (👑 Mon équipe) ; ⚠ **la
  RÉOUVERTURE n'envoie rien** (mon interprétation de « c », dite à Timo).
  UNE fonction, `envoyerAvisTache` (calculs.js), APRÈS l'enregistrement, sans
  question ni repli (`envoyerRecuSansQuestion`) ; jamais à soi-même ; le mur =
  le compte de la PERSONNE (formation, désactivé, bloqué → rien) ; sans numéro,
  la confirmation le dit. 🏠 « ✅ Entretien fait » valide la tâche automatique
  et prévient qui la portait.
- **« B b »** : la tâche automatique d'entretien (tournée de 7 h) part aussi,
  serveur seul (`avisTacheEntretien`, `ligneAvisTache`, `enteteApresAvisTache`,
  lib/rappelEntretien.js ; `avertirDeLaTache`, api/rappels-du-matin.js), « qui
  confie » = « le rappel automatique de BMI TOGO » (`PAR_TACHE_AUTOMATIQUE`) ;
  rien n'est écrit tant que WhatsApp n'a pas accepté, refusé → journal Vercel
  (la tâche, elle, est posée ; pas retenté).
- **« C b »** : ligne PRIVÉE dans 📲 WhatsApp (`MODELES_PRIVES`,
  `tache_user_id` + `tache_id`), détail recomposé depuis la tâche de la fiche
  (`texteLignePrivee`) pour celui qui l'a envoyée et le principal.
- **À créer par Timo chez YCloud** (utility, fr). ~4 F le message. Rien à
  coller. Banc `verifier-whatsapp` 53 (10), éprouvé (mur écran et serveur,
  avis à la réouverture, ligne serveur non privée, recomposition fausse) ;
  trois contrôles RETOURNÉS (cinquante modèles, modèles à ligne, quatorze
  privés). Chapitres 15 et 16 à jour.

### 🧰 Le matériel de travail (17/09/2026)
- Timo : « le matériel de travail… comment faire le suivi, pour éviter la
  perte des équipements de travail sur le terrain ». Puis, sur le marquage :
  « un code QR imprimé sur un outil peut s'abîmer en quelques heures
  d'utilisation… y a-t-il une alternative plus robuste ? » — **il a raison**,
  une étiquette papier ne tient pas une semaine sur un chantier. Le numéro se
  **GRAVE** sur l'outil et **se TAPE** (le champ accepte déjà un code scanné
  ou tapé) ; le NFC a été proposé et **mis de côté** (puce anti-métal
  nécessaire sur du métal, et **Web NFC n'existe que sur Chrome Android, pas
  sur iPhone** — non vérifié sur un vrai téléphone, à ne pas promettre).
  **Le registre ne dépend d'AUCUN marquage** : on choisit l'outil dans la
  liste, comme un article dans 🛠 Travaux. UNE règle pure, `lib/outillage.js`
  (sans import, comme lib/banques.js) ; écran `screens/Outillage.jsx`.
- ⚠ **CE N'EST PAS DU STOCK.** Le stock compte ce qui se VEND ; une échelle
  ne se vend pas, elle part et elle revient. Rangée dans 📦 Stocks, elle
  entrerait dans la valeur du stock et dans les alertes de
  réapprovisionnement, et une sortie ressemblerait à une vente. Le registre
  vit dans le champ **`outillage`** d'une boutique (`{ outils, appels }`),
  comme la liste des banques — **rien à coller pour créer une table**.
- ⚠⚠ **LE REGISTRE EST CELUI DE TOUTE LA MAISON, PAS D'UNE BOUTIQUE**
  (Timo, 18/09/2026, capture des pastilles : « pour l'outillage, ne pas
  classer par boutique… c'est une propriété générale de toute l'entreprise.
  C'est qui reçoit l'outil qui peut le faire classer : un gérant de boutique
  qui reçoit, c'est dans sa boutique ; un magasinier, c'est au magasin. Donc
  soit boutique, soit magasin »). Un marteau n'appartient pas à une boutique.
  - **Plus de pastille de boutique** en haut de 🧰 Outillage : UN registre,
    `registreUnifie(lieux)`, où `lieux` = les boutiques ET les magasins de
    l'espace regardé (`lieuxDuRegistre`, jamais TERRAIN). **Le mur tient** :
    « toute la maison » = tout l'espace REGARDÉ.
  - **OÙ un outil se trouve est DÉDUIT**, jamais choisi dans un menu :
    `lieuDeRangement` = le lieu posé par le dernier RETOUR, sinon celui de sa
    création, sinon (outil d'avant la règle) le nom de la fiche qui le garde ;
    `lieuOutil` dit « chez KOSSI » tant qu'il est dehors, et la colonne
    **« Où »** ajoute « revient à … ». Le retour porte donc un `lieu`.
  - **Celui qui reçoit classe** : sa boutique si c'en est une
    (`lieuDeLaPersonne`) ; **sinon on lui DEMANDE** (décision Timo — un
    administrateur « Toutes » n'a pas de boutique attitrée, et on ne range
    jamais au magasin d'office). « ➕ Ajouter un outil » a sa case
    **« Où est-il rangé ? »**.
  - ⚠ **Sous le capot, rien ne bouge de place** : chaque outil reste écrit
    dans la fiche de boutique qui le gardait — **rien à coller, rien à
    migrer**, et `securite-22` / `-23` / `-24` restent valables (ils lisent le
    RÔLE, pas la boutique). C'est l'écran qui réunit. Le registre unifié pose
    deux marques sur chaque outil (`_fiche`, `_lieu_defaut`) ; **`remplacerOutil`
    et `ajouterOutil` les retirent — le SEUL endroit à ne pas oublier**, et le
    banc le mesure.
  - **Un numéro gravé est unique dans TOUTE la maison**, plus seulement dans
    une boutique.
  - **UN FILTRE PAR LIEU** (demande Timo, 18/09/2026) : une liste déroulante
    « Tous les lieux (N) » sur la ligne du titre, qui vaut pour les CINQ vues,
    chaque lieu avec son compte. « Tous » d'office. **Sans le mot « Lieu »
    devant** (capture Timo : « supprimer le mot Lieu… Registre est déjà
    suffisant ») — le titre de la vue dit déjà ce qu'on regarde.
- **🏗 LE CHANTIER D'UN OUTIL SE CHANGE SANS LE RAMENER** (Timo, 18/09/2026 :
  « aujourd'hui il finit le chantier A, il n'a pas besoin de ramener l'outil
  avant d'aller sur le chantier B… il peut juste changer le chantier DANS SON
  ESPACE »).
  - **Un mouvement de type `chantier`**, qui s'inscrit au registre (la trace
    ne rétrécit jamais) mais qui est **TRANSPARENT** : l'outil reste sorti,
    chez la même personne, avec la même date de retour et le même lieu de
    rangement. ⚠ D'où `TYPES_ETAT` et `dernierMouvementEtat` : **l'état se lit
    sur le dernier mouvement qui le CHANGE**, plus sur le dernier tout court —
    sinon un changement de chantier ferait croire que l'outil est rentré.
    `chantierEnCours` = le dernier changement POSTÉRIEUR à la sortie en cours,
    sinon le chantier de la sortie ; une nouvelle sortie repart à zéro.
  - **QUI** : `peutChangerChantier` = celui qui DÉTIENT l'outil (bouton
    « 🏗 Changer le chantier » dans 🧰 Mes outils) **et** celui qui tient le
    registre (bouton rond 🏗 sur la ligne d'un outil sorti). Personne d'autre,
    et jamais sur un outil rangé.
  - ⚠ **« Dès que le chantier est déclaré terminé, plus possible d'assigner un
    chantier à un outil SAUF pour les chantiers saisie libre »** :
    `chantiersOuvertsPourOutil` (calculs.js) = chantiers de devis au statut
    `en_cours` (**terminé et réceptionné sont dehors**) + 🛠 travaux à crédit
    non soldés, de l'espace regardé, rangés par ordre alphabétique français.
    `critiqueChangementChantier` refuse un chantier CHOISI qui n'y est plus —
    et laisse **toujours** passer un nom TAPÉ (`libre`), la porte de sortie.
  - **La SORTIE aussi** (« saisie libre ET sélection de chantier en cours et
    chantier à crédit ») : le champ Chantier passe par LE champ commun
    `ChampSuggestions` avec la même liste — cliquer choisit, taper reste libre.
  - ⚠ **LE COUPLE : `securite-25`**. Le détenteur ne tient pas le registre :
    sans ce script son changement de chantier serait refusé et **tout le lot
    resterait coincé**. Il élargit sa porte d'UN cran — le registre débarrassé
    des justifications **et** des mouvements `chantier`
    (`outillage_sans_justifs_ni_chantiers`) doit rester IDENTIQUE : il dit où
    il travaille, il ne rend pas l'outil et ne repousse pas sa date de retour.
    Il REPREND `securite-24` (donc `-23`, `-22`) en entier : **c'est le seul à
    coller**. **Collé par Timo le 18/09/2026 (`true | true | true | true | true`).**
- **📤 PLUSIEURS OUTILS EN UNE SEULE SORTIE** (Timo, 20/09/2026, après
  « d'après le code, plusieurs outils peuvent être assignés à une personne à
  une seule sortie ? » — non, et il en voulait une : « on choisit plusieurs
  outils, ensuite qui le prend, quel chantier et retour prévu… en bas de la
  ligne outils, on ajoute une case outils assigné ; quand on choisit, l'outil
  s'ajoute dans cette case »).
  - ⚠⚠ **SEULE LA SAISIE EST GROUPÉE, JAMAIS LA TRACE** : le lot écrit **UN
    mouvement de sortie par outil, sur SA fiche**. C'est ce qui permet à la
    perceuse de rentrer pendant que l'échelle reste dehors, change de chantier
    toute seule ou part en réparation. Un lot d'un seul outil se comporte
    exactement comme avant. Un mouvement groupé aurait fait perdre, au premier
    retour, la réponse à « lequel est revenu ? ».
  - **La case « Outils assignés »** sous la ligne Outil : une pastille par
    outil (nom, numéro gravé, ✕ pour le retirer), l'avertissement rouge d'une
    boîte incomplète sur SA pastille. ⚠ **Elle ne s'affiche pas tant qu'elle
    est vide** et **n'impose aucune hauteur** — elle naît avec le premier outil
    et grandit avec eux (sa demande, le jour même). Le bouton reste éteint tant
    qu'elle est vide et compte les outils.
  - **Le refus se dit AU MOMENT où on ajoute** (`critiqueAjoutLot`) : déjà
    sorti, perdu, réformé, en réparation, ou déjà dans la case — jamais après
    avoir saisi la personne, le chantier et la date pour rien.
  - ⚠ **Revérifié DANS le geste sur l'état FRAIS de chaque outil**
    (`critiqueSortieLot`) : si un seul du lot n'est plus sortable, **rien ne
    part** et le refus le NOMME. ⚠ Le banc met l'outil fautif en **deuxième**
    position : un contrôle qui ne le regarde qu'en tête laisse passer une règle
    qui ne vérifie que le premier (éprouvé — elle tombe).
  - ⚠ **UNE seule écriture pour tout le lot**, même si les outils appartiennent
    à des fiches différentes (le registre est celui de toute la maison) ; et
    **UN seul message** à la personne, qui liste les outils — on ne fait pas
    vibrer cinq fois le même téléphone pour un geste. Le message et la ligne de
    journal les nomment au MÊME endroit (`nommerLot`).
  - ⚠ **La règle d'un outil seul N'EST PAS une copie** : `critiqueSortie`
    passe par `critiqueSortieLot`. Deux listes de refus finiraient par diverger.
  - **Rien à coller** : `securite-22` couvre déjà cette écriture.
- **LA RÈGLE QUI EMPÊCHE LA PERTE : un outil est TOUJOURS sous le nom de
  QUELQU'UN.** Pas « sur le chantier de MR ERIC » — un chantier ne perd pas
  une perceuse, une personne la perd ; le chantier est noté à côté. L'état
  (en boutique / sorti / en réparation / perdu / réformé) est **DÉRIVÉ du
  dernier mouvement**, jamais un champ écrit à la main, et **un mouvement ne
  s'efface jamais** (liste qui ne rétrécit pas, comme les reprises d'une
  vente). Deux gestes : **📤 Sortie** (qui le prend, pour quel chantier,
  quand il revient — la personne reçoit un message) et **📥 Retour** (bon
  état ou abîmé). Une sortie sans personne ou sans date de retour est refusée.
  ⚠ **À QUI L'OUTIL EST RENDU DOIT SE LIRE** (défaut trouvé par Timo,
  18/09/2026 : « à qui on rend l'outil n'est pas mentionné ») : la personne
  qui reçoit le retour était bien ENREGISTRÉE (`par`, celui qui fait le geste)
  mais ne s'affichait NULLE PART — **un registre dont la trace ne se lit pas
  ne sert à rien**. Depuis : `histoireOutil` rend chaque mouvement en une
  ligne lisible, **UN CLIC sur la ligne du registre l'ouvre** (la règle de
  dépliage de 💰 Ventes et 📋 Dettes), la colonne dit « Chez qui / **rendu
  à** », la question du retour et le journal nomment celui qui reçoit, et
  « Ce qui est dehors » dit qui a **remis** l'outil. ⚠ Les mots comptent :
  une sortie se lit « **pris par** KOSSI · remis par CHEF BMI » — une
  première version écrivait « remis par KOSSI », c'est-à-dire l'inverse.
- **QUI le tient** (décision Timo) : **le chef technicien, le magasinier,
  l'administrateur** — `peutTenirOutillage`, revérifié DANS le geste.
  ⚠ **« Chef technicien » = un technicien QUI PORTE L'ÉTOILE ⭐, à commission
  OU salarié** (Timo, 18/09/2026 : « technicien ordinaire veut dire technicien
  commission ? » — non : ce n'est pas le type de paie qui décide, c'est
  l'étoile). Un technicien SANS étoile ne s'enregistre donc pas lui-même
  (sinon la trace ne vaut rien), qu'il soit à commission ou salarié ; un chef
  d'équipe COMMERCIAL non plus (ce n'est pas son métier), et **le gérant n'a
  pas été nommé** : ne pas l'ajouter sans sa demande. Ajouter ou réformer un outil =
  administrateur (c'est du matériel acheté). ⚠ **LE COUPLE** :
  `peutTenirOutillage` (lib/outillage.js) et `a_pouvoir_outillage()`
  (serveur, **`securite-22`**) doivent dire la même chose — sans le SQL, la
  sortie enregistrée par le chef ou le magasinier serait REFUSÉE par la base
  et tout le lot resterait coincé. `securite-22` REPREND `securite-8` telle
  quelle et n'y ajoute que `outillage` à côté de `demandes` : `securite-8`
  reste entier (ravitaillement, écran de connexion et cachet au PRINCIPAL,
  piège de l'UPSERT).
- **UN OUTIL PERDU : décisions « b » ET « c »** (Timo, 17/09/2026). Motif
  obligatoire (« une perte sans motif ne s'explique à personne »), valeur
  proposée = le prix d'achat ; **la valeur entre dans les pertes** de la
  boutique (`pertesDe`, `valeurPerdue`, tableau 💸 Pertes) ; **et
  l'ADMINISTRATEUR peut poser une retenue sur le salaire** de la personne qui
  en répondait — proposée, **jamais imposée** (« la perte reste à la charge de
  BMI » si on refuse). La retenue passe par **le mécanisme qui existe déjà** :
  une **AVANCE du mois** (`u.avances`), que `paieMois` soustrait du net sans
  toucher à la base CNSS — **aucun champ neuf, rien à coller**. Une perte
  déclarée ne se défait pas ; la personne reçoit un message.
- **💵 UN OUTIL PERDU SE REMBOURSE PAR DEUX CHEMINS** (Timo, 18/09/2026 :
  « pour les salariés, c'est une retenue sur le salaire ; pour les techniciens
  commission, c'est retenu sur commission »), parce qu'il y a deux façons
  d'être payé chez BMI. `modeRetenue` (lib/outillage.js) : technicien à
  commission et commercial → **commission** ; tous les autres (technicien BMI,
  magasinier, gérant…) → **salaire**.
  - **L'ardoise vit SUR LA PERTE** : `a_rembourser` (ce qu'on demande — proposé
    = la valeur de l'outil, l'administrateur peut demander moins, **0 = à la
    charge de BMI**) et `retenues`, une liste qui ne rétrécit jamais.
    `resteARetenir = a_rembourser − dejaRetenu`. **Sans cette écriture,
    l'argent partait bien mais RIEN ne pouvait s'afficher** — c'est
    exactement ce qui manquait.
  - **SALAIRE** : le mécanisme qui existe déjà, une **AVANCE du mois**
    (`u.avances`, que `paieMois` soustrait du net sans toucher la base CNSS).
    Se pose à la déclaration, **puis mois après mois** depuis le carré
    « Perdus » (bouton 💵, administrateur seul).
  - **COMMISSION** : le technicien à commission n'a pas de salaire à amputer.
    Sa retenue se prend **sur sa PROCHAINE part d'installation**
    (`retenueOutilPourPrime` → `construirePaiementPrime`) : la dépense sort de
    la caisse **diminuée**, la fiche garde `retenue_outil` et `montant_verse`,
    **tout retenu = AUCUNE dépense** (rien ne sort de la caisse, une dépense de
    0 F ferait mentir le journal). On ne retient **jamais plus que ce qui est
    payé** — une part d'installation ne devient pas une dette — ni plus qu'il
    ne reste dû ; les pertes les plus **anciennes** se soldent en premier, dans
    **toutes** les boutiques. Elle est **ANNONCÉE** dans les deux écrans qui
    paient une part (🏠 Clients installés, 💰 Primes remises) : l'outil, le
    montant retenu, le net. Le bouton 💵 n'est **pas** proposé pour elle —
    l'écran DIT que ça se prend tout seul, il ne fait pas semblant.
  - ⚠⚠ **LE MUR (défaut trouvé le 18/09/2026 en répondant à « le cloisonnement
    comme tu le dis est bien fait ? »)** : `retenueSurPaiement` parcourait
    TOUTES les boutiques du chargement. Un vendeur réel ne télécharge que les
    siennes — mais **l'administrateur PRINCIPAL télécharge les deux espaces**,
    et c'est lui qui paie les parts depuis 🏠 Clients installés : une perte
    d'ENTRAÎNEMENT se retenait sur de l'argent RÉEL (30 000 F, **mesuré**).
    `retenueOutilPourPrime` reçoit donc la **CAISSE QUI PAIE**
    (`e.prime_boutique`) et ne regarde que les boutiques de SON espace :
    **c'est l'espace de l'ARGENT qui décide, jamais celui de la personne qui
    clique.** Leçon générale : le banc surveille les lectures brutes de
    `db.users`, **pas** celles de `db.boutiques` — une fonction pure qui reçoit
    `db.boutiques` en entier et le PARCOURT (au lieu d'y chercher un nom) est
    un passage de mur en puissance.
  - ⚠ **LE COUPLE : `securite-24`**. Le vendeur et le gérant PAIENT une part,
    et ne tiennent pas le registre : sans ce script leur écriture serait
    refusée par la base et **tout le lot resterait coincé**. Il leur ouvre
    EXACTEMENT une porte — le registre débarrassé des retenues
    (`outillage_sans_retenues`) doit rester IDENTIQUE : ils inscrivent ce qui
    a été retenu, ils ne sortent pas un outil, ne changent pas ce qui est dû.
    Il REPREND `securite-23` (donc `-22`) en entier : **c'est le seul à
    coller**. **Collé par Timo le 18/09/2026 (`true | true | true | true`).**
- **LE CARRÉ « PERDUS / HORS D'USAGE » S'OUVRE COMME LES QUATRE AUTRES**
  (18/09/2026 : « dans perdu quand on clique, la liste de tous les équipements
  perdus apparaît et qui l'a perdu, combien a déjà été retenu sur son salaire
  ou commission, combien il reste à payer etc… tout apparaît ») — il était le
  seul des cinq à ne pas être un bouton. Colonnes : **outil / qui (et sur quoi
  il est retenu) / le / pourquoi / valeur / à rembourser / déjà retenu / reste
  à payer** ; le détail de chaque retenue (montant, mois ou part, date, par
  qui) s'ouvre AU CLIC, avec l'histoire de l'outil.
  ⚠ **ET IL PORTE AUSSI LES OUTILS HORS D'USAGE — PAS DE SIXIÈME CARRÉ**
  (Timo, 18/09/2026 : « pas un 6e carré… grouper avec perdu. Donc carré
  perdu-hors d'usage. À l'intérieur on classe les perdus et les hors
  d'usage »). **Réformer** (bouton 🗑, administrateur seul, motif obligatoire)
  existait et faisait déjà son travail — l'outil sort des propositions de
  sortie, sort de l'appel, sort du carré « Outils » — mais **il ne se lisait
  NULLE PART** : il restait noyé dans le registre avec une pastille grise, et
  le carré comptait les perdus SEULS. Depuis : `outilsPerdus` /
  `outilsReformes` / `outilsHorsService` / `reformeDe` (lib/outillage.js), le
  carré compte les deux et dit la part de chacun dessous, et la vue affiche
  **DEUX blocs titrés — les perdus d'abord** (il y a de l'argent en jeu),
  **les hors d'usage ensuite** (usés ou cassés : les trois colonnes d'argent
  y valent « — », il n'y a rien à rembourser de personne ; on lit qui l'a
  décidé, quand, pourquoi, et le prix d'achat). Les deux premiers titres de
  colonne se sont élargis (« Qui / décidé par », « Le ») ; les colonnes
  d'argent n'ont pas bougé. Le banc mesure le classement, et le contrôle a
  été éprouvé en remettant la faute exprès : il tombe.
- **🧰 LES BOÎTES À OUTILS — SUIVRE CE QU'IL Y A DEDANS** (Timo, 18/09/2026 :
  « les boîtes à outils… comment suivre le matériel qui s'y trouve »). Une
  boîte ne rentre pas dans le registre comme une perceuse : **personne
  n'enregistrera quinze sorties chaque matin**, et on ne grave pas un numéro
  sur une pince à 2 000 F. Donc : **LA BOÎTE EST UN OUTIL, et elle porte SA
  LISTE** (champs `boite` et `contenu` sur la fiche de l'outil — **rien à
  coller**). ⚠ **Et ça se DIT À LA CRÉATION, par une case à cocher**
  (18/09/2026, le jour même : « c'est peu logique d'avoir cette caisse sur une
  perceuse… lors de la création d'un outil, ajouter une case à cocher si
  caisse ou boîte à outils. En ce moment-là caisse apparaît sur la fiche pour
  renseigner ce qu'elle contient. **Si pas coché, pas de caisse dans la
  fiche** ») : la première version faisait d'un outil une boîte dès qu'on lui
  posait une liste, donc le bouton 🧰 s'affichait sur TOUS les outils —
  RETOURNÉ. `estBoite` lit le drapeau `boite` ; le `|| contenuDe(...)` qui
  reste est un filet pour les boîtes nées avant la case, jamais une porte.
  ⚠ Une caisse oubliée à la création ne se rattrape pas : **on supprime la
  fiche et on la recrée** (voir le point suivant) — on ne transforme JAMAIS
  une perceuse en caisse après coup, c'est exactement ce qu'il a retiré.
  Elle
  sort et elle rentre en UN geste, comme avant ; **c'est AU RETOUR qu'on
  compte**, une fois et pas deux (elle a été comptée la fois d'avant, on sait
  donc ce qu'elle contient en partant). Règles pures dans `lib/outillage.js`
  (`contenuDe`, `estBoite`, `compterBoite`, `manquesDuComptage`…), panneau
  `PanneauComptage` écrit **UNE fois** dans `screens/Outillage.jsx` pour les
  deux interfaces.
  - **DÉCISION 1a — RIEN NE RENTRE SANS ÊTRE COMPTÉ** : `critiqueRetour`
    refuse le retour d'une boîte dont le comptage n'est pas posé APRÈS la
    sortie en cours, et le formulaire de retour s'OUVRE sur le comptage au
    lieu de crier un refus. Une perceuse, elle, rentre comme avant.
  - **DÉCISION 2b — CELUI QUI REND PEUT COMPTER** (« pour qu'il valide ce
    qu'il ramène ») : `peutCompterBoite` = celui qui tient le registre **et**
    le détenteur, personne d'autre. Le détenteur compte depuis 🧰 Mes outils ;
    **le RETOUR lui-même reste le geste de celui qui tient le registre** — un
    technicien ne s'enregistre pas lui-même, sinon la trace ne vaut rien.
  - ⚠ **Le comptage est TRANSPARENT** : `comptage` n'est PAS dans
    `TYPES_ETAT`, sinon compter une boîte ferait croire qu'elle est rentrée
    (exactement le piège du changement de chantier, réglé le matin même).
  - ⚠ **QUI en répondait ne se lit PAS sur `detenteurOutil`** : au retour la
    boîte est déjà rentrée, elle n'est plus chez personne. `responsableDuComptage`
    remonte à la SORTIE qui précède le comptage — et si la boîte était rangée,
    personne n'en répondait.
  - **CE QUI MANQUE SE VOIT** : la ligne du registre le dit, la boîte
    **repart INCOMPLÈTE et le formulaire de sortie l'annonce** tant que le
    matériel n'est pas remplacé. La liste, elle, ne baisse pas toute seule :
    le kit reste le kit (l'administrateur la corrige s'il renonce à remplacer).
  - **UN MANQUE DEVIENT UNE PERTE par le mécanisme qui EXISTE** : le matériel
    manquant naît comme **SA PROPRE fiche, déjà déclarée perdue**
    (`perteDuContenu`), sous le nom de qui détenait la boîte. Le carré
    « Perdus / Hors d'usage », l'ardoise, la retenue sur salaire et celle sur
    commission n'ont **pas une ligne de plus à apprendre** — et `outilsVivants`
    l'écarte du matériel de travail, de l'appel et des propositions de sortie.
    L'ardoise a donc été écrite **UNE fois** (`demanderCombienDu` +
    `poserArdoise`) : les deux pertes y passent. Une perte ne se déclare pas
    deux fois — le trio **boîte + ligne + comptage** (`manquesADeclarer`)
    l'empêche.
  - ⚠ **Ce que ça ne fait PAS, et Timo le sait** : le petit matériel n'a pas
    d'histoire individuelle. On saura « il manque 2 tournevis plats depuis le
    chantier de MR ERIC », jamais « c'est LE tournevis n° 7 ».
  - ⚠ **LE COUPLE : `securite-26`**. Le détenteur ne tient pas le registre :
    sans ce script son comptage serait refusé par la base et **tout le lot
    resterait coincé**. Il élargit sa porte d'UN cran — le registre débarrassé
    des justifications, des chantiers **et des comptages**
    (`outillage_sans_gestes_du_detenteur`) doit rester IDENTIQUE : il dit ce
    qu'il ramène, il ne rend pas l'outil et ne baisse pas la liste de ce que la
    boîte doit contenir. Il REPREND `securite-25` (donc `-24`, `-23`, `-22`)
    en entier : **c'est le seul à coller**.
    **Collé par Timo le 18/09/2026 (`true | true | true | true | true | true`).**

- **🗑 SUPPRIMER UN OUTIL, ✏️ CORRIGER UNE CAISSE — SEULEMENT QUAND ELLE EST
  RANGÉE** (Timo, 18/09/2026 : « pourquoi l'administrateur principal ne peut
  pas supprimer un outil ou modifier une caisse ? » puis, sur la condition :
  **« possible quand l'outil est en magasin ou boutique »**). Il manquait
  vraiment les deux : une fiche créée par erreur n'avait aucune sortie (la
  réformer aurait sali « Hors d'usage » avec un outil qui n'a jamais existé),
  et `changerLigneContenu` était écrite dans lib/outillage.js **sans qu'aucun
  écran ne l'appelle** — une règle qui ne commandait rien.
  - **LA CONDITION EST LA SIENNE, et elle est juste** : `outilRange` /
    `critiqueOutilRange` — un outil chez quelqu'un, chez un réparateur, perdu
    ou réformé ne se réécrit pas. On ne change pas ce qu'une caisse « doit
    contenir » pendant qu'elle est sur un chantier, sinon le comptage du
    retour mesurerait autre chose que ce qui est parti. Le refus NOMME l'état
    et le détenteur (« est dehors — chez KOSSI : vous pourrez le supprimer
    quand il sera rentré »).
  - **SUPPRIMER = administrateur PRINCIPAL seul**, motif obligatoire, et
    **rien n'est jeté** : la fiche passe dans `outillage.supprimes`, une liste
    qui ne rétrécit jamais (comme les reclôtures d'une caisse), avec qui,
    quand et pourquoi. Un cadre « 🗑 Fiches retirées du registre » sous le
    registre la remet d'un clic — **et la fiche revient PROPRE** (les quatre
    champs `supprime_*` et les marques du registre unifié sont retirés).
    La confirmation dit combien de mouvements partent avec elle.
  - **🔢 LE NUMÉRO GRAVÉ S'ATTRIBUE TOUT SEUL** (18/09/2026 : « je veux que
    les numéros s'attribuent d'une manière automatique… **pas à taper**.
    Déjà j'ai essayé 2 numéros identiques, c'est passé ») :
    `prochainNumeroOutil` = `BMI-` + le plus grand numéro déjà pris + 1, sur
    trois chiffres (`BMI-001`, `BMI-013`…). Le champ du formulaire l'AFFICHE
    en gras, **en lecture seule** ; c'est le geste qui l'écrit, jamais la
    frappe. Un numéro qu'on tape est un numéro qu'on peut répéter.
    ⚠⚠ **ET UNE FICHE RETIRÉE GARDE SON NUMÉRO RÉSERVÉ** : le compteur ET le
    contrôle d'unicité regardent `outils` **+ `supprimes`** (`toutesLesFiches`)
    — sinon remettre une fiche au registre ferait un doublon, trou ouvert le
    jour même par la suppression. Le compteur ne redescend jamais.
    ⚠ Le doublon vu par Timo n'a **pas** pu être reproduit sur la règle
    (elle refuse même à la casse et aux espaces près) ; la seule porte
    légitime restante est **le MUR** — le même numéro peut exister une fois
    en réel et une fois en formation, ce sont deux mondes.
  - **✏️ CORRIGER LA FICHE ELLE-MÊME = l'administrateur**, outil rangé
    (18/09/2026 : « sur la fiche elle-même aussi on doit pouvoir modifier…
    **si numéro gravé est faussé, on ne peut pas laisser comme ça** ») : nom,
    **numéro gravé** (resté corrigible : un outil mal gravé physiquement se
    rattrape), catégorie, date et prix d'achat (`corrigerOutil`,
    `critiqueCorrectionOutil`). Le numéro reste **UNIQUE dans toute la
    maison**, mais ⚠ **l'outil ne se gêne pas lui-même** (`o.id !== outil.id`
    — `critiqueNouvelOutil` l'aurait refusé, puisqu'il l'aurait trouvé).
    L'histoire, les mouvements et la liste ne bougent pas ; le journal DIT ce
    qui a changé, champ par champ (`diffFiche`). ⚠ **Le LIEU ne se corrige
    PAS ici** : il est DÉDUIT (dernier retour, sinon création) et la fiche vit
    physiquement dans la boutique qui la garde — le changer seul ferait mentir
    `lieuDeRangement`. Un retour le repose, et l'écran le dit.
  - **MODIFIER UNE CAISSE = l'administrateur**, caisse rangée : ✏️ sur chaque
    ligne (nom, quantité, valeur — `changerLigneContenu` enfin employée),
    ajout et retrait gardés par la même condition, et **« ↩ Ce n'est plus une
    caisse »**. ⚠ Décocher exige une **liste VIDE** : sinon le filet
    d'`estBoite` (« un outil qui porte une liste reste une boîte ») la
    rattraperait et la case mentirait.
  - ⚠ **La règle du 18/09 tient** : on ne transforme jamais une perceuse en
    caisse après coup. Le bouton 🧰 ne s'affiche que sur une caisse ; la porte
    de sortie d'une erreur, c'est la suppression puis une nouvelle fiche.
  - **Rien à coller** : `admin` est déjà dans `a_pouvoir_outillage`
    (`securite-22`) des deux côtés. Le banc le vérifie côté application ET
    dans le SQL.

- ⚠ **« RANGÉ », JAMAIS « EN BOUTIQUE »** (capture Timo, 18/09/2026, colonne
  État : « je ne comprends pas pourquoi on dit en boutique même si au
  magasin ») — l'étiquette MENTAIT : une échelle rangée au DÉPÔT MAISON
  s'affichait « En boutique », juste à côté d'une colonne « Où » qui disait
  DEPOT MAISON. Un outil est rangé dans un **LIEU** — boutique OU magasin —,
  et c'est « Où » qui le nomme. L'identifiant interne `en_boutique` ne bouge
  pas (l'état est DÉRIVÉ, rien n'est stocké) ; seuls les MOTS ont changé :
  l'étiquette, le refus d'un retour (« est déjà rentré : il est rangé à … »)
  et l'infobulle du 📥 (« Enregistrer le retour »). Le banc l'éprouve en
  remettant « En boutique » : il tombe.

- **📋 L'APPEL DE L'OUTILLAGE, CHAQUE SEMAINE ET PAR LIEU** (décision Timo,
  18/09/2026 : personne ne peut voir les outils de deux boutiques à la fois —
  **chaque boutique et le magasin font LEUR appel**, sur ce qui est rangé là).
  Une bande ambre nomme les lieux qui n'ont pas encore le leur, avec un bouton
  par lieu ; on coche ce qu'on a sous la main, **ce qui n'est pas coché reste
  dehors et SE VOIT** (`manquantsDuDernierAppel`, qui cherche l'outil dans TOUT
  le registre). **Un appel est une PHOTO : il ne se corrige pas**, il porte son
  `lieu` et se range dans la fiche de CE lieu. La semaine est nommée par son
  **LUNDI** (`lundiDe`) : deux personnes qui appellent le mardi et le jeudi
  parlent de la même semaine. Un outil sorti n'est pas coché d'office (il est
  chez quelqu'un), un outil perdu n'est jamais appelé. `appelAFaire` et
  `construireAppel` prennent la LISTE des outils du lieu, plus une fiche de
  boutique ; `lieuxSansAppel` rend les lieux en retard.
- **LES QUATRE CARRÉS S'OUVRENT** (Timo, 18/09/2026, capture : « dans les
  cases outils, dehors, en retard, en réparation, lorsqu'on clique dessus ») :
  chacun ouvre SA liste, avec les colonnes qui répondent à SA question —
  **Outils** = le registre entier (spécifications + l'histoire au clic),
  **Dehors** = chez qui, pour quel chantier, depuis quand, retour prévu,
  **En retard** = chez qui, la date promise, le retard en jours, **pourquoi**,
  **En réparation** = chez quel réparateur, **son numéro** (vrai logo
  WhatsApp, `envoyerWhatsApp`), la panne, le prix. `outilsDeLaVue` +
  `VUES_OUTILLAGE` ; « Dehors » d'office. Le carré regardé porte un cadre
  épais. Réparateur et panne sont EXIGÉS, le prix non (on ne le connaît pas
  toujours en déposant l'outil).
- **💸 LE PRIX D'UNE RÉPARATION EST UNE DÉPENSE** (Timo, 18/09/2026 : « oui,
  mets le prix de réparation dans les dépenses » — ~~la version du matin en
  faisait une simple information portée par l'outil~~, RETOURNÉ). Catégorie
  **`CATEGORIE_REPARATION_OUTIL`** = « Réparation d'outillage » (constants.js,
  insérée après « Achat marchandises », « Autre » reste en dernier) : c'est
  une VRAIE charge de BMI, donc **jamais** dans `CATEGORIES_HORS_CHARGES`.
  ⚠ **Elle passe par LA fabrique commune `construireDepenseSaisie`** — donc
  par TOUTES les règles de l'argent, sans qu'une seule soit recopiée dans
  l'écran : validation du DG au-delà de 5 000, « Payé avec » qui nomme chaque
  caisse, message aux principaux, blocage de clôture, et la limite du tiroir
  (`critiqueSortieTiroir`, tiroir + enveloppe) revérifiée comme à la saisie.
  **DEUX moments, jamais deux dépenses** : au dépôt si le prix est connu ;
  sinon **au retour**, où le 📥 ouvre un petit formulaire « Combien a coûté la
  réparation ? ». Le mouvement porte son `depense_id` — c'est lui qui empêche
  le doublon —, la dépense porte `outil_id`, `outil_nom`, `mouvement_id` et
  `auto: "reparation_outil"`, et sa description cite l'outil, son numéro, la
  panne et le réparateur. **0 F = rien n'est écrit** (garantie, geste du
  réparateur). Corriger un montant déjà dépensé passe par 📤 Dépenses.
- **⏱ LE RETARD SE JUSTIFIE, PAR CELUI QUI DÉTIENT L'OUTIL** (Timo,
  18/09/2026 : « celui qui a un outil et est en retard de retour doit
  justifier pourquoi l'outil n'est pas encore de retour, **dans son
  interface** »). `doitJustifier` : SON outil, en retard, pas encore
  expliqué ; `justifierRetard` empile la phrase sur la fiche
  (`justifications`), **rattachée à SA sortie** — une nouvelle sortie en
  redemandera une. Une justification vide est refusée. La vue « En retard »
  la montre, ou dit tout haut « ⏳ Pas encore justifié ».
  ⚠ **LE TECHNICIEN A DONC SON INTERFACE** : l'onglet 🧰 passe à TOUT
  technicien, mais celui qui ne tient pas le registre n'y voit QUE ce qu'il
  détient (`MesOutils`, `mesOutils` cherche dans TOUTES les boutiques de son
  espace — un technicien n'a pas de boutique) et la case pour expliquer. Son
  onglet s'appelle **« 🧰 Mes outils (N) »**, N = ses retards à justifier ;
  celui qui tient le registre lit « 🧰 Outillage ». ⚠ **C'est le DROIT
  (`peutTenirOutillage`) qui décide du libellé, jamais l'étoile seule** —
  l'administrateur et le magasinier ne sont pas chefs d'équipe.
  ⚠ **Serveur : `securite-23`** ouvre au détenteur **EXACTEMENT une porte** —
  le registre débarrassé des justifications (`outillage_sans_justifs`) doit
  rester IDENTIQUE. Il ajoute une phrase ; il ne sort pas un outil, ne le rend
  pas, ne le déclare pas perdu. `securite-22` n'est pas touché.
  **`securite-23` collé par Timo le 18/09/2026 (`true | true | true`) — il
  contient `securite-22`, qui n'a donc pas eu à être collé à part.**
  ⚠ Au premier essai, le tableau de bord Supabase a répondu **« JWT failed
  verification »** : ce n'est ni la base ni le script, c'est la SESSION de la
  page Supabase qui a expiré — la demande n'arrive jamais jusqu'à la base.
  On recharge la page (F5), on se reconnecte, on recolle : c'est passé. Tous
  nos scripts étant en `create or replace`, les relancer est sans danger.
- L'onglet **🧰 Outillage** est listé dans `ONGLETS_ROLE` pour admin,
  magasinier, technicien et technicien BMI (donc retirable dans 🔐 Pouvoirs —
  et le serveur lit ce retrait, `pouvoirs_off ? 'outillage'`). ~~Il ne
  s'affiche pour un technicien que s'il porte l'étoile ⭐~~ — **RETOURNÉ le
  18/09/2026** : tout technicien l'a, c'est l'ÉCRAN qui décide ce qu'il
  montre.

### 🔒 PROTECTION DES DONNÉES : LE DROIT À L'EFFACEMENT (18/09/2026)
- Timo : « protection des données à caractère personnel… mon app respecte
  déjà la législation togolaise sur cet aspect ? » — réponse honnête : **en
  partie**. L'article 18 de nos contrats (lib/impression.js, EspaceClient.jsx)
  promettait déjà, nommément, la **loi n° 2019-014** et « un droit d'accès, de
  rectification et, dans les conditions prévues par la loi, de suppression ».
  **L'application ne savait pas tenir la promesse de suppression** : supprimer
  le compte d'un client (👥 Utilisateurs) retirait son identifiant et son mot
  de passe, et laissait son nom et son numéro sur chaque vente, chaque dette,
  chaque chantier, chaque message et dans le journal. Rien n'était effacé,
  mais tout avait l'air fait. « Lance le point 1. » → `lib/effacementClient.js`,
  ⚙ **Paramètres → 🔒 Données personnelles** (administrateur PRINCIPAL seul,
  revérifié DANS le geste).
- ⚠ **ON NE DÉTRUIT PAS UNE FACTURE.** La loi commerciale oblige BMI à la
  garder — et le contrat le dit déjà (« dans les conditions prévues par la
  loi »). Donc **trois traitements, jamais un seul** :
  **ce qui n'appartient qu'à lui PART** (compte + ses devis, fiche de
  prospection, messages échangés) ; **ce que les livres gardent RESTE sans son
  nom** (ventes, dettes, proformas, commandes, chantiers : montants, articles,
  numéro de reçu, frais, équipe et matériel intacts) ; **son nom dans les
  textes libres est REMPLACÉ** (journal, observations de chantier, messages
  d'équipe).
- **La référence numérotée n'est pas un caprice** : `CLIENT EFFACÉ N° 3`
  (`pseudonyme`, `prochainNumeroEffacement` = le plus grand posé + 1, il ne
  redescend JAMAIS — même principe que le numéro gravé d'un outil). Sans elle,
  deux clients effacés deviendraient indiscernables et la comptabilité perdrait
  le groupement de leurs achats. Elle relie des lignes, elle ne désigne
  personne. Un client déjà effacé ne se propose plus (`clientsEffacables`).
- **DEUX PORTES FERMÉES** (`critiqueEffacement`, refus qui NOMME le montant) :
  une **dette non soldée** (sans son numéro, la dette ne se recouvre plus) et
  un **chantier non réceptionné** (on a besoin de le joindre). Garder ce qui
  sert un intérêt légitime EN COURS n'est pas refuser un droit, c'est
  l'appliquer quand il s'ouvre. **Avertissements, pas refus** : garantie encore
  en cours, client sans numéro (rapprochement sur le NOM seul — un homonyme
  partirait avec lui), devis qui partent avec le compte.
- ⚠⚠ **ON N'EFFACE JAMAIS LE NOM DE QUELQU'UN D'AUTRE.** À Lomé un prénom seul
  (KOSSI, AMA, KOFFI) est porté par plusieurs personnes : remplacer ce mot
  partout retirerait du journal le nom d'un VENDEUR — et **le journal est ce
  qui dit qui a fait quoi**. `motsSensibles(dossier, autresNoms)` écarte tout
  mot que porte encore quelqu'un d'autre (employé ou client resté), et **l'écart
  est DIT dans le rapport**, jamais nettoyé en silence. Mots d'au moins 4
  caractères, les plus LONGS d'abord (sinon « KOSSI » serait remplacé à
  l'intérieur de « KOSSI MENSAH » et le nom de famille resterait planté là).
  Un **numéro** disparaît derrière sa propre marque (`MARQUE_NUMERO`), pas
  derrière la référence : « (90112233) » ne doit pas se lire
  « (CLIENT EFFACÉ N° 1) ».
- ⚠⚠ **LE MUR (défaut trouvé AU BANC, le jour même)** : le nettoyage des textes
  libres parcourait `db.audits` et `db.messages` EN ENTIER. Un vendeur réel ne
  télécharge que son espace — mais **l'administrateur PRINCIPAL charge les
  DEUX**, et c'est lui qui efface : effacer un client d'ENTRAÎNEMENT aurait
  nettoyé des lignes de journal RÉELLES. **Même leçon que
  `retenueOutilPourPrime`** : une fonction pure qui reçoit une table entière et
  la PARCOURT est un passage de mur en puissance. Le dossier porte donc sa
  **`portee`** — les seules lignes que le geste a le droit de réécrire —, bâtie
  sur les listes déjà filtrées. L'écran, lui, passe par `utilisateursDeLEspace`
  (la table des comptes n'est PAS cloisonnée par le serveur),
  `filtreEspaceAffichage`, `chantiersDeLEspaceRegarde`, et filtre messages et
  journal par leur propre espace. Le contrôle a été éprouvé en remettant la
  faute : il tombe.
- **Ce qui part aussi, et qu'on oublierait** : le **jeton de signature** du PV
  (`contrat_jeton`) est une CLÉ d'accès à son dossier, pas une coordonnée ; la
  **position GPS** du chantier ; la **signature** du contrat et de l'avenant ;
  et **le chantier mis à la CORBEILLE**, qui porte encore son nom et
  ressortirait nommé à la restauration.
- **LA TRACE NE NOMME PERSONNE** (`journalEffacement`) : date, auteur, motif
  **obligatoire**, référence, nombre d'enregistrements — jamais le nom, ce
  serait exactement ce qu'on vient d'effacer. **La demande écrite du client se
  garde sur papier**, l'écran le dit. Un effacement ne se défait pas (ni
  corbeille, ni restauration d'une sauvegarde antérieure) : la confirmation
  l'annonce.
- **Rien à coller dans Supabase** : aucun de ces champs n'est protégé par un
  verrou, et l'administrateur principal les écrit déjà tous les jours.
- **CE QUE L'APPLICATION NE PEUT PAS FAIRE, et l'écran le DIT** : la
  **déclaration des traitements auprès de l'IPDCP** (l'autorité togolaise —
  une démarche, pas un réglage), la question de l'**hébergement hors du Togo**
  (Supabase et Vercel sont à l'étranger ; la loi encadre la sortie des
  données), et la **durée de conservation** (aujourd'hui rien ne s'efface tout
  seul). Ne jamais laisser croire que tout est réglé.

#### 📄 LE DROIT D'ACCÈS — le point 2 (18/09/2026, « lance le point 2 »)
- **Un bouton, un document** : ⚙ Paramètres → 🔒 Données personnelles, sur le
  client choisi, **« 🖨 Dossier personnel (PDF) »** et **« Exporter (CSV) »**.
  Répondre à « qu'est-ce que vous avez sur moi ? » demandait d'ouvrir cinq
  écrans et de recopier à la main : **une réponse incomplète n'est pas une
  réponse.** Règle pure `lib/dossierPersonnel.js`, PDF `genererDossierPersonnel`
  (src/pdf.js, **quatrième** document à passer par les briques communes —
  entête, bandeau de titre, pied de page).
- **UNE SEULE SOURCE** : le dossier vient du MÊME `dossierClient`
  (lib/effacementClient.js) que l'effacement — même mur, même façon de
  reconnaître le client. Deux sources finiraient par se contredire.
- **Neuf familles, aucune oubliée** : identité, achats, dettes et règlements,
  proformas, commandes, devis, chantiers, messages, prospection. **Une famille
  vide le DIT en toutes lettres** (« Aucune commande. ») au lieu de disparaître
  — sinon le client ne sait pas si on n'a rien, ou si on a oublié de regarder.
  Un message dit dans quel SENS il est parti (« vous → BMI »).
- ⚠⚠ **SON MOT DE PASSE N'Y EST JAMAIS — le point le plus important.**
  L'application sait le RECALCULER (`motDePasseConnu`) : c'est justement pour
  ça qu'il faut l'écrire. **Un dossier d'accès qui se promène ne doit pas être
  une clé.** `CHAMPS_INTERDITS` (pwd, pwd_hash2, pwd_salt, mdp_variante,
  `contrat_jeton` — le jeton de signature du PV est lui aussi une clé,
  `empreintes`). L'identifiant, lui, SE DIT : le client en a besoin pour se
  connecter. Le banc le vérifie sur la règle ET **dans le PDF fabriqué** ;
  éprouvé en remettant la faute : trois contrôles tombent.
- **Le document dit ses droits au client** (`MENTIONS_DOSSIER`, qui reprend le
  fond de l'article 18 — il change là-bas, il change ici) : loi n° 2019-014,
  accès / rectification / suppression, et **que factures et contrats se gardent
  par obligation comptable, le nom pouvant en être retiré**. Il dit aussi que
  le mot de passe ne figure nulle part en clair.
- **Le droit d'accès reste OUVERT quand l'effacement est refusé** : une dette
  non soldée n'empêche personne de demander ce qu'on a sur lui. Il est donc
  posé AVANT dans le panneau, comme dans le contrat. **Un client déjà effacé
  n'a plus de dossier** (`critiqueDossier`).
- ⚠ **Le document est un concentré de données personnelles** : l'écran et la
  confirmation disent qu'il ne se remet **qu'à lui**, en main propre ou sur SON
  numéro. **LA TRACE NOMME le client** (`journalDossier`, `save(db, …)` qui ne
  change rien d'autre) — au contraire de celle de l'effacement : on n'efface
  rien ici, il faut pouvoir dire à QUI on a remis.
- ⚠ Piège jsPDF : tout texte venu des données passe par `texteSurPdf`, le banc
  mesure qu'aucune ligne ne sort en lettres espacées.
- **Rien à coller dans Supabase** : on ne fait que lire.


#### 🔒 « VOS DONNÉES » DANS L'ESPACE CLIENT — le point 3 (18/09/2026)
- **Le client se sert LUI-MÊME.** Accorder un droit d'accès en obligeant le
  client à appeler la boutique, c'est ne l'accorder qu'à moitié. Panneau
  **🔒 Vos données personnelles** dans son espace : son résumé, le bouton
  **« 🖨 Télécharger mes données (PDF) »**, ses droits en toutes lettres, et
  deux boutons **« Demander une correction » / « Demander la suppression »**.
- **UNE SEULE SOURCE, trois écrans** : `dossierClient` → `dossierPersonnel` →
  `genererDossierPersonnel`, les mêmes que ⚙ Paramètres. **Les MÊMES
  `MENTIONS_DOSSIER` s'affichent à l'écran et s'impriment** — pas un second
  texte à maintenir. Sinon le client verrait la différence entre ce qu'il
  télécharge et ce que BMI lui remet.
- **Les familles VIDES ne s'affichent PAS à l'écran** (`resumePourLeClient`) :
  sur son écran, une liste de « aucun / aucune » n'apprend rien. **Elles
  restent dans le DOCUMENT**, où elles prouvent qu'on a regardé partout.
- **La demande part par la règle commune WhatsApp** (`texteDemandeDonnees`,
  texte qu'il RELIT avant d'envoyer — WhatsApp n'envoie jamais tout seul).
  ~~vers la boutique de son chantier, sinon de son dernier achat~~ —
  **RETOURNÉ le 01/10/2026** (Timo : « pourquoi ne pas envoyer le message sur
  le numéro de BMI ? » → « Lance ») : elle part de SON téléphone (c'est lui
  qui écrit) vers le **NUMÉRO WHATSAPP BMI** (`NUMERO_BMI_PRINCIPAL`, lu dans
  lib/whatsappModeles.js, jamais recopié), donc elle arrive dans 📲 WhatsApp
  de l'application (24 h pour répondre, « 🔁 Confier »). Le choix du 18/09
  datait d'AVANT le raccordement du numéro BMI. ⚠ Un compte de FORMATION
  n'écrit pas au vrai numéro : renvoyé vers 💬 Messages. ⚠ Un `quoi` inconnu retombe sur la
  CORRECTION, jamais sur la suppression : devant un doute, on ne propose pas
  d'effacer.
- ⚠ **L'espace client ne refiltre RIEN** : sur son appareil la base ne contient
  que ses données, les politiques du serveur sont la seule barrière (règle
  posée depuis toujours) — et le code le DIT au lieu de le laisser deviner.
  Le document porte le **bandeau de formation** si son compte est
  d'entraînement.
- ⚠ **On n'écrit AUCUNE durée en années** : elle n'est pas tranchée (point 5).
  Un chiffre inventé serait pire que le silence.
- ⚠⚠ **« MES données », ET UN ONGLET À CÔTÉ DE 💬 MESSAGES** (Timo,
  19/09/2026 : « au lieu de vos données personnelles, dire mes données
  personnelles et ramener ça en onglet à côté de message »). **Les deux
  demandes se tiennent** : un PANNEAU au bas de 🏠 Mon espace, c'est BMI qui
  montre au client ce qu'elle détient (« VOS ») ; un ONGLET à lui, c'est le
  client qui vient chercher ce qui le concerne (« MES »). **Le mot suit la
  place.** Écran `screens/MesDonnees.jsx`, onglet `mes_donnees` = « 🔒 Mes
  données », placé **juste après Messages** dans `ONGLETS_ROLE.client` — donc
  retirable dans 🔐 Pouvoirs.
  - **Rien d'autre n'a bougé** : même `dossierClient` → `dossierPersonnel` →
    `genererDossierPersonnel`, mêmes mentions, même document. Seuls le titre
    et l'emplacement changent.
  - ⚠ **Dans les MENTIONS, « vous » RESTE** : là c'est BMI qui s'adresse à lui
    (« vous disposez d'un droit d'accès… »). Le titre est à LUI, le texte de
    loi est de NOUS.
  - **Le panneau a QUITTÉ 🏠 Mon espace**, et son bloc de calcul avec lui —
    une règle qui ne commande plus rien ne reste pas ; six imports devenus
    muets sont partis dans le même geste. Le banc vérifie qu'il n'est plus là
    en double.
  - **Le banc REND le nouvel écran** (base garnie et base nue) et MESURE le
    mot : « Mes », jamais « Vos ». Éprouvé en remettant « Vos » : il tombe.

- **Rien à coller dans Supabase.**

#### 👥 ET LES EMPLOYÉS ? (question de Timo, 18/09/2026)
- Mot pour mot : « je veux savoir et les employés dans cette histoire, leurs
  données ne sont-elles pas protégées… parmi les utilisateurs, le personnel
  n'y figure pas ». **Il a raison, et c'est un vrai trou** : les trois points
  livrés ne couvrent QUE les clients, alors qu'un employé est un sujet de
  données exactement comme eux — et que l'application en sait BIEN plus sur lui.
- **Ce qui EST déjà protégé, et solidement** : la fiche de **PAIE vit dans une
  table à part** (`lib/paie.js`, `supabase/paie-1-table.sql`) que seuls
  l'admin, le comptable et l'intéressé peuvent lire — salaire, primes, avances,
  virements, crédits, pièce d'identité, matricule CNSS. Un appareil qui n'y a
  pas droit ne la reçoit **pas du tout**. Mot de passe en PBKDF2, empreinte =
  une clé jamais un doigt, **année de naissance jamais demandée** (calculs.js :
  « publier l'âge de chacun »), champs de gestion réservés à l'admin
  (`securite-18`), rôle au principal (`securite-9`).
- ⚠⚠ **LE TROU, TROUVÉ ET FERMÉ (« lance le point 1 », 18/09/2026)** —
  `compte_bancaire` n'était PAS dans `CHAMPS_PAIE` : il restait sur la fiche
  employé, que TOUS les appareils connectés téléchargent. `securite-18` n'en
  protégeait que l'ÉCRITURE ; la LECTURE était ouverte. L'écran le masquait
  (`compteMasque`) — **mais masquer n'est pas protéger** : le numéro entier
  descendait quand même sur le téléphone de chacun.
  - ⚠⚠ **ET IL Y AVAIT UNE SECONDE PORTE, pire** : `mentionVirement`
    recopiait le numéro **EN ENTIER** sur la dépense — et la table des
    dépenses descend elle aussi sur tous les appareils (son filtre par
    personne est côté application, jamais côté serveur). **Fermer la fiche
    sans fermer ça n'aurait servi à rien.** Elle ne garde plus que les quatre
    derniers chiffres (`compteMasque`), ce que l'écran affichait déjà — et
    **rien ne lisait le numéro entier sur une dépense** : ni écran, ni export,
    ni document (le banc le mesure, il ne le présume pas).
  - ⚠ **LE NOM de la banque RESTE sur la fiche employé, volontairement** : ce
    n'est pas un secret, et Timo a demandé le 14/09/2026 qu'un virement écrive
    VERS QUELLE BANQUE l'argent part. Or **un gérant et un chef d'équipe
    paient aussi** (prime d'installation, commission d'équipe) : le leur
    retirer ferait tomber sa règle pour eux. Le numéro, lui, ne leur a jamais
    servi.
  - ⚠⚠ **UN CHANGEMENT DE CODE SEUL N'AURAIT RIEN DÉPLACÉ** : `sauvegarderDiff`
    passe `prev` ET `next` par `separerPaie` avant de comparer — les deux sont
    donc allégés à l'identique, la comparaison ne voit AUCUNE différence, et
    rien ne part au serveur. Les numéros déjà écrits seraient restés en place.
    D'où **`supabase/paie-2-compte-bancaire.sql`** : il déménage les numéros
    existants vers la table `paie` et raccourcit ceux des dépenses.
    ⚠ **L'horodatage y reste ACTIF**, à l'inverse de l'habitude : une ligne
    nettoyée doit REDESCENDRE sur les téléphones, sinon leur copie locale
    garderait le numéro. Quelques dizaines de lignes : négligeable.
  - **Aucune nouvelle table, aucune nouvelle règle** : `paie` et ses politiques
    existent depuis le 19/08/2026. **`npm run tester-paie`** (77 contrôles)
    rejoue le script sur base jetable et prouve la fuite AVANT, sa fermeture
    APRÈS, et qu'un vendeur ne voit plus le numéro de son collègue — mais
    toujours le sien.
    **`paie-2-compte-bancaire.sql` collé par Timo le 19/09/2026
    (`true | true | true`)** : plus aucun numéro sur une fiche employé, plus
    aucun numéro entier sur une dépense, la fiche de paie toujours protégée.
    **Le trou est fermé pour de bon, sur les données existantes comprises.**

#### 👥 LE DOSSIER D'ACCÈS D'UN EMPLOYÉ (19/09/2026, « lance le dossier d'accès pour les employés »)
- **Deuxième bloc de ⚙ Paramètres → 🔒 Données personnelles**, sous celui des
  clients : on cherche l'employé, on lit ses rubriques renseignées, on remet
  **« 🖨 Dossier personnel (PDF) »** ou **« Exporter (CSV) »**. Administrateur
  PRINCIPAL seul, revérifié DANS le geste. Règle pure `lib/dossierEmploye.js`.
- ⚠ **UN SEUL DESSINATEUR, DEUX DOCUMENTS** : `dossierEmploye` rend la MÊME
  forme que `dossierPersonnel` (`{ identite, sections, mentions }`), donc
  `genererDossierPersonnel` (PDF) et `lignesCsvDossier` (CSV) sont réutilisés
  **sans une ligne de plus**. Seules les données changent.
- **Onze rubriques** : rémunération, primes, avances, virements, crédits,
  déclaratif CNSS, banque, évaluations reçues, ce qu'il a enregistré,
  matériel de travail détenu, messages.
- ⚠⚠ **AUCUN SECRET N'Y ENTRE** — la MÊME liste que pour un client
  (`CHAMPS_INTERDITS`, importée, pas recopiée) : mot de passe, grain de sel, et
  **les CLÉS D'EMPREINTE**. Un document qui traîne sur un bureau ne doit jamais
  être une clé.
- ⚠ **LE NUMÉRO DE COMPTE N'Y FIGURE QUE MASQUÉ**, même vers son propriétaire
  (« …9012 ») — et **le document DIT qu'il est masqué**, sinon on laisserait
  croire qu'on ne détient que quatre chiffres. Suite directe du 19/09 : le
  numéro vit désormais dans la fiche de paie, il n'a pas à ressortir en entier
  sur un papier.
- **L'ANNÉE DE NAISSANCE n'est jamais demandée** : le document le DIT
  (« jour et mois seulement ») au lieu de laisser croire à un oubli.
- ⚠ **UNE ÉVALUATION DONNE LA NOTE, JAMAIS QUI L'A DONNÉE** : ce serait la
  donnée d'un CLIENT, pas la sienne. Et une évaluation sans aucun critère
  rempli vaut **« non notée »**, jamais zéro (`noteLisible`).
- ⚠⚠ **PAS DE BOUTON « EFFACER » DE CE CÔTÉ, ET CE N'EST PAS UN OUBLI** : la
  rémunération, les déclarations sociales et les pièces comptables se
  conservent par obligation légale. **`MENTIONS_DOSSIER_EMPLOYE` le DIT** —
  ce ne sont PAS les mentions des clients, laisser croire à un employé qu'il
  peut faire effacer sa paie serait malhonnête. L'écran l'explique aussi.
- **Une fiche de paie NON REÇUE ne fabrique pas de faux zéros** : « non
  renseigné », jamais 0 F. Un compte CLIENT est refusé ici et renvoyé vers son
  propre bloc.
- ⚠ **LE MUR** : les employés viennent de `comptesEff`
  (`utilisateursDeLEspace`), son activité est filtrée par l'espace regardé —
  jamais `db.users` ni `db.ventes` en entier.
- **LA TRACE NOMME l'employé** (`journalDossierEmploye`) : on n'efface rien
  ici, il faut pouvoir dire à qui on a remis.
- **Rien à coller dans Supabase** : on ne fait que lire. Le banc mesure la
  règle ET **le PDF fabriqué** ; éprouvé en remettant la faute (numéro entier
  + clé d'empreinte) : trois contrôles tombent.
- ⚠ **LE LIBRE-SERVICE DES EMPLOYÉS : « laisse comme c'est » (19/09/2026).**
  Proposé — un écran où l'employé téléchargerait son dossier LUI-MÊME, comme
  le client depuis son espace — et **refusé**. Un employé passe donc par la
  direction (⚙ Paramètres → 🔒 Données personnelles), et c'est très bien : sa
  fiche de paie est une donnée sensible, qu'elle sorte sous le contrôle de
  l'administrateur vaut mieux qu'un bouton cliquable sur un téléphone posé au
  comptoir. **La loi demande qu'il PUISSE l'obtenir, pas que ce soit en un
  clic** — BMI est en règle. C'est d'ailleurs ce que le mot d'information dit
  à l'employé : « Demandez-le à la direction ». **Ne pas le reproposer.**

#### 👋 LE MOT D'INFORMATION DE LA PREMIÈRE OUVERTURE (19/09/2026)
- Timo : « Le mot d'information à l'embauche pour personnel et même chose pour
  les clients pour la 1ère fois qu'il accède à l'app… **mais faire en sorte que
  le message ne mette pas mal à l'aise le client ni le personnel** ». Cette
  dernière phrase n'est pas une préférence de style, **c'est la demande** —
  donc elle SE MESURE (`npm run verifier-mot-information`). Règles pures
  `lib/motInformation.js` (sans import), fenêtre `components/MotInformation.jsx`
  écrite **UNE fois pour les deux** : seuls les MOTS changent.
- ⚠ **CE N'EST PAS UNE CASE À COCHER, ET C'EST TOUT LE POINT.** Un « J'accepte »
  demanderait un consentement qu'on n'a pas besoin de demander (on tient les
  livres d'un commerce, pas un fichier publicitaire) et ferait de l'accueil un
  contrat qu'on fait signer à la sauvette. **UN seul bouton, large :
  « J'ai compris »** — jamais « J'accepte », jamais une croix, jamais
  « Refuser ». On n'attend RIEN de la personne.
- **Le ton se mesure, pas se promet** : `MOTS_A_EVITER` (jargon —
  « responsable de traitement », « finalité », « sous-traitant » —, et les mots
  qui inquiètent — « surveill… », « obligatoire », « vous devez », « nous
  collectons ») ; `motRassurant` refuse un texte qui en porte un. Le mot
  **commence par CE QU'ON NE FAIT PAS** (on ne vend rien, on ne donne rien),
  parce que c'est ça qui rassure, jamais la liste de ce qu'on garde. Un 👋, pas
  un 🔒. Moins de 200 mots. Mesuré dans Chromium : **aucun rouge, aucun ⚠**,
  un bandeau d'alerte donnerait le ton avant qu'on ait lu un mot.
- ⚠ **Mais on ne rassure pas à tort** (règle du § 1) : les DEUX disent que la
  loi peut obliger à transmettre — « sauf si la loi nous y oblige » côté
  client, « sauf ce que la loi impose de déclarer, comme la CNSS » côté
  employé. Et l'employé n'apprend PAS que ses collègues ne voient rien du
  tout : **sa rémunération et ses déclarations sociales** seules sont
  réservées à la direction et au comptable (c'est ce que fait la table `paie`,
  rien de plus).
- **Il se montre UNE fois, et la marque est DOUBLE** : d'abord dans le
  navigateur (`CLE_VU_ICI` = `bmi_mot_donnees_vu:<id>`), **puis** sur la fiche
  (`info_donnees_le`, champ personnel comme `ordre_onglets` — **rien à
  coller**). ⚠ L'un sans l'autre échoue : la fiche seule le ferait revenir à
  chaque ouverture pour un compte en **LECTURE SEULE** (le comptable, dont le
  `save` ne persiste rien) ; le navigateur seul le reposerait sur chaque
  appareil. **Sans ligne de journal** : lire un mot n'est pas un geste de
  gestion.
- ⚠ **Il ne passe JAMAIS par-dessus le verrou** (`!verrouille`) : quelqu'un qui
  doit taper son mot de passe n'a pas à lire un mot d'accueil d'abord. Et il
  lit la fiche VIVANTE (`db.users`), pas l'étiquette de connexion — celle-ci
  n'est réécrite qu'à la connexion.
- ⚠ **Le banc DÉFILE vraiment** (piège de flexbox) : une carte plus haute que
  son cadre, centrée ou collée en bas, laisse son HAUT hors d'atteinte —
  `my-auto` est ce qui l'évite. Éprouvé en le retirant : le haut tombe à
  −53 px et le contrôle tombe. Mesurer une HAUTEUR n'aurait rien prouvé.
- **Rien à coller dans Supabase.**

#### ⏳ LA DURÉE DE CONSERVATION — 6 ANS (19/09/2026, le dernier point)
- Timo : **« 6 ans après le dernier achat. On peut à tout moment changer cette
  durée. »** Jusque-là l'application se TAISAIT exprès (un chiffre inventé
  aurait été pire que le silence) ; le document disait seulement « pour la
  durée de la relation commerciale ». Désormais la durée S'ÉCRIT — et une
  durée annoncée vaut mieux qu'un silence, c'est ce que la loi attend. Règle
  pure `lib/conservation.js` (sans import).
- ⚠⚠ **RIEN NE S'EFFACE TOUT SEUL** — sa décision, entre trois propositions :
  **l'application PROPOSE, l'administrateur CONFIRME.** Un effacement ne se
  défait pas ; un balayage automatique serait le premier geste de
  l'application à détruire des données sans que personne ne regarde, et les
  avertissements existants (un client sans numéro se rapproche sur le NOM
  seul : un homonyme partirait avec lui) n'auraient plus personne à avertir.
  `lib/conservation.js` ne contient donc **AUCUNE fonction qui efface** :
  elle DIT qui dépasse. La liste ouvre un client à la fois, par le MÊME
  chemin que l'effacement ordinaire — **aucun bouton « tout effacer »**. Le
  banc le mesure, et le contrôle a été éprouvé en remettant la faute : il
  tombe.
- ⚠ **L'ARTICLE 18 DU CONTRAT N'A PAS BOUGÉ** (sa décision le même jour) : il
  garde « conservées pour la durée nécessaire à cette finalité ». Ce n'est pas
  faux, et un contrat SIGNÉ ne se met pas à jour — il garderait le chiffre du
  jour de la signature alors que la durée est réglable. **Ne pas l'y écrire
  sans qu'il le redemande.**
- **Le réglage** : ⚙ Paramètres → 🔒 Données personnelles, administrateur
  PRINCIPAL seul, champ `duree_conservation_ans` sur les boutiques comme le
  mot de fidélité — **rien à coller**. ⚠ Il n'est **PAS cloisonné**, et c'est
  voulu : ce n'est pas une donnée mais une POLITIQUE, et la lecture prend « la
  première boutique qui le porte » — si le réel disait 6 et la formation 4, le
  papier d'un client afficherait l'un ou l'autre selon l'ordre du chargement.
- **UNE phrase, trois endroits** (`phraseConservation`) : le dossier imprimé,
  l'espace du client, ⚙ Paramètres. ⚠ `MENTIONS_DOSSIER` est devenue la
  FONCTION `mentionsDossier(duree)` — une constante aurait figé le chiffre ;
  l'espace client affiche `maVue.mentions`, c'est-à-dire LITTÉRALEMENT le
  texte du document qu'il télécharge. ⚠ Elle **ne promet pas une disparition
  totale** : les factures restent (la loi commerciale l'oblige), le nom en est
  retiré.
- **Le mot d'accueil du client la dit aussi** (jeton `{duree}`, rempli par
  `motPour(role, duree)`). ⚠⚠ **L'EMPLOYÉ N'EN A PAS, et ce n'est pas un
  oubli** : sa rémunération et ses déclarations sociales se conservent par
  OBLIGATION LÉGALE, pas par ce réglage — lui annoncer la durée des clients
  serait faux.
- **« Dernier achat »** vient de `clientsEffacables` (déjà écrit) : la plus
  récente de ses ventes, dettes et chantiers — et, pour un compte créé JAMAIS
  utilisé, **la date de création**. Sans ce repli il ne serait jamais
  concerné. Un client sans aucune date n'est jamais emporté.
- ⚠ **LE MUR** : `clientsDepasses` reçoit la LISTE déjà filtrée, jamais `db` —
  une fonction pure qui reçoit une table entière et la PARCOURT est un passage
  de mur en puissance (leçon payée deux fois le 18/09).
- **Personne n'est concerné avant 2032** : l'application a commencé en 2026.
  L'écran le DIT quand la liste est vide, au lieu de laisser croire à un
  balayage.
- **Rien à coller dans Supabase.**

#### 📁 LE CLIENT SANS SUITE : ARCHIVÉ À 30 JOURS, EFFACEMENT PROPOSÉ À 1 AN (30/09/2026, « b, 30 jours, lance »)
- Timo : « un client qui n'a jamais validé un devis… est archivé… qu'il
  n'apparaisse plus parmi les clients. Après 1 an, il est supprimé
  totalement… plus de trace ». **Option « b »** : l'effacement est PROPOSÉ,
  jamais automatique — la règle du 19/09 (« rien ne s'efface tout seul »)
  tient.
- **Qui** : un COMPTE client qui a au moins un devis, aucun devis validé
  (`devisAEteValide` : validé, payé, corrigé, signé, `valide_le`,
  `historique_modif`), aucun en `modification`, et **jamais rien acheté** —
  lu PRUDEMMENT : une vente, dette, commande ou un chantier sur son numéro,
  son nom (sans numéro) ou son compte le sort de la liste ; **un homonyme qui
  a acheté le protège aussi**. Règles pures `etatSansSuite` (lib/conservation.js,
  toujours sans import ni fonction qui efface) et `clientsSansSuite`
  (lib/effacementClient.js) ; `clientsSansSuiteDeLEspace` / `idsClientsArchives`
  (calculs.js) filtrent par l'espace regardé AVANT la règle.
- **Archivé** = 30 jours (`JOURS_AVANT_ARCHIVE`) après le DERNIER devis (sa
  date ou `modifie_le`). **Rien n'est écrit** : c'est une façon d'afficher,
  recalculée à chaque ouverture — un nouveau devis ou un achat le fait
  revenir tout seul. 👥 Utilisateurs : hors de la liste des clients et du
  compteur, **trouvable par la recherche** (badge « 📁 Archivé »), bloc
  « 📁 Clients archivés ». Le devis ne le PROPOSE plus dans « Client
  destinataire », mais « ➕ Nouveau client » avec son numéro retrouve son
  compte (aucun doublon) ; un devis repris garde son client.
- **Effaçable** = 1 an d'archive (`JOURS_ARCHIVE_AVANT_EFFACEMENT`) : ⚙
  Paramètres → 🔒 Données personnelles → « 📁 Clients sans suite archivés
  depuis plus d'un an » — un client à la fois (chemin ordinaire, motif
  pré-rempli) ou **« 🗑 Effacer ces N client(s) »** (principal, revérifié et
  recalculé DANS le geste, confirmation qui nomme chacun, `effacerClient` à
  la suite, UNE ligne de journal `journalEffacementGroupe`). Le « aucun tout
  effacer » du 19/09 vaut toujours pour la liste des 6 ans.
- ⚠ **Défaut réparé au passage** : `prochainNumeroEffacement` ne lisait pas
  le journal — un client sans aucune vente n'y laissait sa référence nulle
  part, deux effacements auraient repris le même numéro. Il lit maintenant
  TOUTES les références de chaque texte (« N° 3 à N° 7 » → 8).
- **Le client le lit** : `PHRASE_SANS_SUITE` s'ajoute à `phraseConservation`
  (donc au dossier et à ⚙ Paramètres), et le mot d'accueil dit « ou un peu
  plus d'un an après votre dernier devis, si vous n'avez rien acheté ni
  accepté ». Rien à coller dans Supabase. Banc (`verifier-cloisonnement`,
  10 contrôles), éprouvé en remettant cinq fautes (archivés dans la liste,
  le journal ignoré, l'achat ignoré, le mur ouvert, la modification
  oubliée) : chacune tombe.

#### 🧲 UN COMPTE QUI N'A REÇU QU'UN DEVIS EST UN PROSPECT, PAS UN CLIENT (03/10/2026, « oui lance, et oui pour la liste dans prospects »)
- Timo : « quelqu'un à qui on envoie juste un devis est-il un client ? » puis
  « pour un message de fidélité, c'est cette liste qui est ciblée et non ceux
  qui viennent acheter ». Un « compte prospect » (rôle à part) a été ÉCARTÉ,
  dit à Timo : 22 scripts serveur nomment « client », la validation se fait
  sur SON téléphone (securite-2 / -9 interdisent le changement de rôle) et le
  rôle ne se relit qu'à la connexion. **UN compte, deux ÉTATS calculés.**
- **Prospect = compte SANS SUITE** (`clientsSansSuiteDeLEspace`, la règle de
  l'archivage, réutilisée) ; il devient client à la seconde où il valide un
  devis ou achète. Rien n'est écrit, rien à coller. `idsComptesProspects`,
  `devisDuProspect`, `prospectVisiblePour` (calculs.js).
- **👥 Utilisateurs** : tout compte sans suite (prospect OU archivé) quitte
  la liste des clients et son compteur (`idsSansSuite`) ; bloc « 🧲 Prospects —
  devis envoyé, rien acheté » (non archivés), badge « 🧲 Prospect » dans la
  recherche (qui garde tous ses gestes). **Le mot de fidélité est REFUSÉ DANS
  le geste à un prospect** (« passez par 📋 Tous les devis »). 👤 Clients
  (les acheteurs, comptoir compris) n'a pas bougé.
  ⚠ **RETOURNÉ le 04/10/2026** (capture Timo, « a, lance ») : plus de blocs
  sous la liste (ils se lisaient comme la suite de la fiche ouverte) —
  **deux BOUTONS dans la rangée des rôles**, après « Clients » :
  **« 🧲 Comptes prospects (N) »** et **« 📁 Clients archivés (N) »**
  (`ONGLETS_SANS_SUITE`), ouverts dans LE tableau avec tous les gestes ;
  sous le nom, dernier devis, date d'archive, effacement proposé
  (`data-ligne-sans-suite`). Banc +1, éprouvé sur l'ancien écran.
- **🧲 Prospects** : cadre « 📄 Comptes avec devis, rien acheté » (archivés
  compris, badge), « 📋 Voir ses devis » → 📋 Tous les devis (`onVoirDevis`).
  **Du plus NOUVEAU au plus ancien** (capture Timo, 03/10/2026) : date du
  dernier devis, décroissante.
  Le commercial n'y voit que les comptes dont il a établi un devis (`par_id`,
  sinon le nom) ; admin, resp. commercial, chef d'équipe : tous.
- Banc (`verifier-cloisonnement`, 5 contrôles), éprouvé en remettant trois
  fautes (fidélité envoyée, commercial qui voit tout, archivés comptés hors
  prospects) : chacune tombe. Un contrôle RETOURNÉ (`idsSansSuite`).

#### 🆕 LES COMPTES SANS ACTIVITÉ (05/10/2026, « a »)
- Un compte client **sans aucun devis ni achat** (créé par 🙋 Créer un client,
  👥 Utilisateurs…) n'est ni prospect ni client : troisième bouton
  **« 🆕 Comptes sans activité (N) »** dans la rangée des rôles de 👥
  Utilisateurs (`ONGLETS_SANS_SUITE`), hors de « Clients » et de son compteur
  (`idsSansSuite` les porte), badge « 🆕 Sans activité » dans la recherche,
  « Créé le … par … » sous le nom, **mot de fidélité refusé DANS le geste**.
  **« Clients » = ceux qui ont acheté ou validé un devis, et eux seuls.**
- Règle pure `clientsSansActivite` (lib/effacementClient.js, même prudence que
  les sans suite : vente, dette, commande, chantier ou HOMONYME qui a acheté le
  garde parmi les clients) ; `clientsSansActiviteDeLEspace` (calculs.js) passe
  par les MÊMES listes de l'espace regardé (`comptesEtAchatsDeLEspace`).
  Rien n'est écrit, rien n'est archivé ni effacé : un devis en fait un
  prospect, un achat un client.
- ⚠ **Le rangement reste CALCULÉ, jamais écrit dans la base** (question de
  Timo le même jour) : un téléphone ne voit pas toutes les ventes, une
  étiquette écrite par lui pourrait être fausse et rester. Ne pas le
  reproposer sans sa demande.
- Banc (3 contrôles), éprouvé (homonyme ignoré, fidélité non refusée) ; un
  contrôle RETOURNÉ (`idsSansSuite`). Chapitres 2 et 3 à jour. Rien à coller.

#### 👥 QUI A DÉJÀ OUVERT SON COMPTE (15/10/2026, « B, lance »)
- Timo : « possible de connaître les utilisateurs qui ont ouvert leur compte ?
  Et ceux qui ne l'ont jamais ouvert ? ». **La trace sûre est le compte
  sécurisé** : `api/sync-auth.js` ne le crée qu'à la première connexion
  réussie ; il porte `created_at` (= « Ouvert le », première connexion depuis
  fin août 2026) et `last_sign_in_at` (dernière fois que le mot de passe a été
  tapé pour se connecter — un F5 ne compte pas). Lisible seulement par la clé
  du serveur. ⚠ `info_donnees_le` n'est PAS la source (il manque aux comptes
  d'avant le 19/09 et au comptable).
- **« B » : l'administrateur PRINCIPAL seul.** 👥 Utilisateurs, sous chaque
  nom : « ✅ Ouvert le … · dernière connexion le … à … » / « ⏳ Jamais ouvert »
  (`data-connexion-compte`) ; au-dessus du tableau, la liste « Tous / ⏳ Jamais
  ouvert / ✅ Ouvert » avec les nombres (« Tous » d'office, rien de mémorisé).
  Règle pure **`lib/connexionsComptes.js`** (sans import, lue par le serveur).
- **Serveur : `api/etat-auth.js`, action « connexions »** (pas une 13e
  fonction) — jeton de session, fiche de l'appelant RELUE,
  `peutVoirConnexions` (la même règle que l'écran), réponse pour les seuls
  identifiants DEMANDÉS. L'écran demande ceux qu'il affiche
  (`utilisateursVisibles`, l'espace regardé), à chaque ouverture, par
  `connexionsComptesEnLigne` (supabaseClient chargé à la demande).
- ⚠ **Jamais « jamais ouvert » à tort** : hors ligne ou en attente, la ligne dit
  « Connexion : inconnue » et la liste n'apparaît pas ; un compte créé après la
  lecture est « inconnu ». Une connexion faite entièrement hors ligne n'arrive
  pas au serveur. Une fiche sans accès (devis imprimé) n'est pas dans
  l'écran (déjà le cas). Rien d'écrit, rien à coller. Requête de LECTURE
  équivalente donnée à Timo le 15/10/2026. Banc (+11, l'écran RENDU pour le
  principal, un autre administrateur et hors ligne), éprouvé (autre
  administrateur autorisé, compte non demandé dit « jamais »). Chapitre 2.

- **La protection des données est COMPLÈTE** : effacement, dossier d'accès
  (client et employé), libre-service du client, fuite du numéro de compte
  fermée, mot d'information, durée de conservation. Ne restent que les deux
  démarches HORS application, déjà dites à Timo et affichées dans l'écran :
  la déclaration à l'**IPDCP**, et l'**hébergement hors du Togo**.

### 👥 DEUX COMPTES DU MÊME NOM — L'HISTOIRE DES DEUX ESSO (20/09/2026)
- Timo, capture de l'écran de connexion (« Ce compte n'existe plus, ou le mot
  de passe a changé ») : **« je suis souvent confronté à ce problème… il y a
  un client qui s'appelle ESSO mais ce n'est pas le même mot de passe »**. Son
  technicien ESSO ne pouvait plus entrer. Ce n'était pas son mot de passe.
- ⚠⚠ **LA CAUSE : la connexion prenait LE PREMIER compte de ce nom et ne
  testait QUE son mot de passe.** L'autre ESSO ne pouvait donc **jamais**
  entrer, quel que soit son mot de passe. Et la requête du serveur n'imposant
  **aucun ordre**, ce n'était même pas toujours le même des deux qui gagnait :
  d'où le « souvent », qui ressemblait à un défaut capricieux.
- **LE TROU QUI L'A PERMIS, et il était net** : un **CLIENT** vérifiait que
  son nom était libre (`identifiantClient`, sept endroits, et fabrique
  « ESSO99 » si besoin) ; un **EMPLOYÉ** ne vérifiait **RIEN DU TOUT**. On
  créait ESSO par-dessus ESSO sans un mot.
- **LE REMÈDE, deux gestes** (« lance 1 et 2 ») :
  - **C'est le MOT DE PASSE qui départage**, des DEUX côtés : `candidats` =
    tous les comptes de cet identifiant, puis celui dont le mot de passe est
    le bon (`api/chercher-compte.js` et `screens/Connexion.jsx`). ⚠ Le nombre
    d'essais est **borné** (`MAX_HOMONYMES` = 5) : vérifier un mot de passe
    coûte 150 000 tours, une boucle sans limite serait une porte pour épuiser
    le serveur. ⚠ La réponse du serveur reste **identique que le compte
    existe ou non** — cette fonction ne doit jamais devenir un annuaire.
  - **Un identifiant d'employé ne se prend plus deux fois**
    (`critiqueIdentifiantEmploye`, revérifié DANS le geste) : le refus **NOMME
    qui le détient** et **propose un nom libre** (`propositionIdentifiant` —
    le PRÉNOM d'abord, « ESSO KOSSI », sinon les chiffres du numéro).
- ⚠⚠ **LE MUR NE PROTÈGE PAS DE ÇA, ET C'EST VOULU DES DEUX FAÇONS** : un ESSO
  de FORMATION et un ESSO réel se gêneraient pour de vrai, puisque la connexion
  cherche dans toute la maison. Donc (a) le garde-fou regarde les DEUX espaces,
  (b) la connexion, elle, ne cloisonne pas — sinon elle ne retrouverait pas le
  bon des deux. Le banc mesure les deux points.
- ⚠ **UNE RECOPIE RETIRÉE AU PASSAGE** : `String(nom).trim().toLowerCase()`
  vivait en double, dans l'écran ET dans la fonction serveur, avec un
  commentaire disant « EXACTEMENT comme l'écran de connexion » — c'est-à-dire
  l'aveu qu'une divergence était possible. `cleIdentifiant` / `memeIdentifiant`
  vivent maintenant dans **`lib/identiteClient.js`**, qui est déjà chargé des
  deux côtés (et **ne doit toujours rien importer**).
- ⚠ **Un contrôle a été RETOURNÉ, pas supprimé** : « efface la copie périmée
  gardée sur l'appareil » décrivait `if (u) await oublierCompteLocal(u.id)` —
  avec deux homonymes, ç'aurait jeté la fiche de quelqu'un d'autre. On n'oublie
  plus que la copie qui aurait **vraiment** laissé entrer.
- **🧑 LE PRÉNOM À LA CRÉATION D'UN EMPLOYÉ** (demandé le même jour) : une
  ligne « Prénom » dans 👥 Utilisateurs, employés seulement. ⚠ **Ce n'est PAS
  un champ de plus** : il remplit **`nom_complet`**, qui existe déjà et qui
  commande DÉJÀ le bulletin de paie, la déclaration CNSS (`separerNomPrenoms` :
  premier mot = nom, le reste = prénoms) et le dossier personnel. Un second
  champ serait une deuxième source pour la même chose, et les deux finiraient
  par se contredire. 🆔 Identité continue de le corriger, et la liste
  l'affichait déjà sous le nom. ⚠ **Il ne change PAS l'identifiant de
  connexion** : on tape toujours son nom — c'est le garde-fou ci-dessus qui
  règle les doublons, pas le prénom.
- **Rien à coller dans Supabase** : `nom_complet` est déjà dans la liste
  « gestion » que l'administrateur écrit tous les jours.
- ⚠ **Ce que ça ne fait PAS** : les doublons DÉJÀ créés restent en place. Ils
  fonctionnent (le mot de passe départage), mais deux ESSO dans une liste
  restent une confusion pour l'équipe. **Renommer l'un des deux touche ses
  vraies données : c'est sa décision, à sa demande explicite.**

### 📲 WHATSAPP DEPUIS LE NUMÉRO BMI — L'ENVOI (étape 1, 19/09/2026)
- Timo, après avoir raccordé le numéro **+228 99 96 84 88** chez YCloud
  (coexistence, le téléphone garde tout) et fait approuver les modèles :
  **« lance l'étape 1 »**. L'étape 1 est l'**ENVOI** — le message part du
  numéro BMI sans que personne n'ouvre WhatsApp, et la trace reste sur le
  devis. La RÉCEPTION (les réponses dans 💬 Messages, la fenêtre de 24 h) est
  l'étape 2 : **elle n'est pas construite, et ne démarre pas sans sa demande.**
- **Hors de la fenêtre de 24 h ouverte par le client, Meta n'accepte QUE des
  MODÈLES approuvés.** Nos relances partent quand NOUS le décidons : elles
  passent donc toutes par un modèle. `lib/whatsappModeles.js` (sans import)
  les liste, avec **l'ORDRE EXACT de leurs trous** — intervertir deux lignes
  enverrait le montant à la place du nom, et Meta ne s'en plaindrait pas.
  ⚠ **LE COUPLE** : `api/whatsapp.js` **IMPORTE** ce fichier ; deux listes
  finiraient par diverger en silence. Le banc mesure les deux côtés.
- **CE QUE TROIS REFUS DE META ONT APPRIS**, et qu'on ne réapprendra pas :
  **(1) un DEVIS est une OFFRE → catégorie *marketing***, jamais *utility*
  (`INCORRECT_CATEGORY`) ; un contrat SIGNÉ, lui, est de l'utility.
  **(2) UN MOT DE PASSE NE VOYAGE JAMAIS DANS UN MODÈLE** : Meta range tout
  identifiant de connexion dans sa catégorie *authentication* (format rigide,
  un code et rien d'autre) et refuse, **quelle que soit la case cochée**. Le
  soupçon du départ était bon ; c'est la façon dont Meta le DIT qui trompait.
  **(3) le nom ET la catégorie se figent à la création** — *Edit* ne rouvre
  que le contenu. Se tromper oblige à un NOUVEAU modèle sous un NOUVEAU nom,
  et **on ne supprime pas le refusé** (Meta réserve son nom ~1 mois ; un
  modèle refusé n'envoie rien et ne coûte rien). Seule exception : un modèle
  mal NOMMÉ (YCloud pré-remplit le champ) se supprime et se recrée.
- **Les modèles** : `devis_disponible` (marketing, 3 trous),
  `relance_devis` (marketing, 4), `devis_valide_paiement` (utility, 4),
  `rappel_echeance` (utility, 5), `prise_de_contact` (marketing, 3),
  `rappel_dette` (utility, 4). ⚠ **`rappel_echeance` a dormi jusqu'au
  20/09/2026** : une dette ordinaire n'a pas de date d'échéance (le retard se
  compte à 30 jours, lib/rappels.js). Il est en service depuis la relance des
  dettes, et **seulement sur un PLAN DE RÈGLEMENT accepté**, qui a de vraies
  échéances — voir le § « La relance d'une dette » plus bas.
- **UN SEUL CHEMIN : `src/whatsapp.js`** (`envoyerModele`), comme `src/push.js`
  pour les notifications — aucun écran n'appelle le serveur lui-même, le banc
  l'interdit. ⚠ Il charge `supabaseClient` **au moment de l'envoi** (import
  dynamique) : en statique, il entraînait `import.meta.env` dans la suite de
  Partages.jsx et **le banc ne pouvait plus monter l'écran** — or un écran que
  le banc ne peut pas monter est un écran blanc en puissance (19/09/2026).
- **RIEN N'EST JAMAIS PERDU EN SILENCE** : tout refus, toute panne, tout
  numéro illisible RAMÈNE l'ouverture WhatsApp d'aujourd'hui, avec son texte
  complet (`texteRepli`, celui de `texteRelanceDevis` mot pour mot). ⚠ **Pas
  de file d'attente, et c'est VOULU** — contrairement aux notifications : une
  notification en retard reste juste, une relance partie trois jours plus
  tard, alors que le client est déjà passé payer, est une faute.
- ⚠⚠ **LE MUR, DEUX BARRIÈRES QUI NE PROTÈGENT PAS LA MÊME CHOSE.** L'écran
  passe **l'espace du DEVIS** (`espaceDuDevis`, calculs.js — la marque de la
  fiche, sinon l'espace REGARDÉ), jamais celui de la personne qui clique :
  l'administrateur principal est un compte RÉEL même quand il regarde la
  formation (leçon de `retenueOutilPourPrime`, 18/09). Le serveur, lui,
  revérifie ce qu'EST le compte appelant (`estCompteFormation`) et refuse un
  compte client ou bloqué. **La barrière qui compte pour le principal est
  celle de l'écran** — on le dit plutôt que de laisser croire que le serveur
  suffit.
- ⚠ **LE PREMIER MESSAGE D'UN CLIENT PART TOUJOURS À LA MAIN**
  (`clientDejaContacte`) : il porte ses IDENTIFIANTS, qu'un modèle ne peut pas
  porter. « Il les a déjà » se lit sur deux traces, une suffit — il porte un
  AUTRE devis, ou il a déjà ouvert l'application (`info_donnees_le`). Sans
  cette règle, un nouveau client recevrait un lien vers un espace où il ne
  saurait pas entrer.
- **LA TRACE NE DIT QUE CE QU'ELLE SAIT** (`traceEnvoi`, `libelleTrace`,
  champ `envoi_whatsapp` sur le devis) : qui, quand, quel modèle — **jamais
  « livré » ni « lu »**. Le savoir demande que Meta nous rappelle (une adresse
  de retour qui n'existe pas encore) ; l'écrire serait rassurer à tort. Et
  elle ne s'écrit **que si le message est parti du numéro BMI** : une
  ouverture WhatsApp ne prouve rien (personne ne sait si le vendeur a appuyé).
  La pastille de 📋 Tous les devis passe au vert et dit « du n° BMI ».
- ⚠⚠ **UN REPLI MUET RESSEMBLE À UNE PANNE** (Timo, 19/09/2026, dès le
  premier essai : « quand je clique sur relancer, ça ouvre le WhatsApp sur
  l'ordinateur »). Le repli FAISAIT son travail — mais le motif était calculé
  **puis JETÉ** : impossible de savoir si c'était voulu ou si quelque chose
  n'allait pas. Depuis, `motifAttendu` sépare les deux : **formation et
  premier contact ne dérangent personne** (c'est la règle qui joue) ; **tout
  le reste SE DIT** (`messageRepli` : serveur pas configuré, modèle pas encore
  approuvé, réseau, numéro illisible), avec ce qui s'est passé à la place.
  ⚠ **Et l'écran ne décrit jamais autre chose que ce qui vient de se passer** :
  « WhatsApp s'ouvre avec ses identifiants » était écrit en dur à DEUX endroits
  (le volet et Mes brouillons) plus dans une ligne d'aide — faux dès que le
  message part du numéro BMI. UNE phrase, `messageDevisEnvoye(nom, auto)`, et
  `envoyerDevisEtOuvrirWhatsApp` rend `{ ok, auto }` au lieu de `true`.
- **RIEN À COLLER DANS SUPABASE.** Deux variables Vercel, côté serveur
  seulement : **`YCLOUD_API_KEY`** et **`WHATSAPP_NUMERO_BMI`**. ⚠ **Jamais
  préfixées `VITE_`** (Vite les embarquerait dans le paquet du navigateur) —
  le banc le mesure. Sans elles, l'application se replie sur l'ouverture
  WhatsApp d'aujourd'hui et ne casse rien.
- ⚠⚠ **LE REFUS DE WHATSAPP SE DIT EN FRANÇAIS** (20/09/2026, « lance la
  traduction des motifs en français »). Meta refuse EN ANGLAIS et tel quel
  (« The template is unavailable, status: PENDING ») : une vendeuse de Lomé
  n'a aucune raison de le comprendre, et **un message qu'on ne comprend pas
  ressemble à une panne** — la leçon du repli muet, d'un cran plus loin.
  `MOTIFS_WHATSAPP` / `traduireMotifWhatsApp` (lib/whatsappModeles.js).
  - **DEUX façons de reconnaître un refus, et la première vaut mieux** : le
    **CODE** de Meta (132001, 131050…), un FAIT qui ne bouge pas quand Meta
    réécrit ses phrases ; puis les **MOTS**, repli pour YCloud (qui a ses
    propres messages) et pour les refus sans code. Le code PRIME. ⚠ Une
    règle à mots exige **TOUS** ses mots : « template » seul attraperait
    n'importe quoi et on traduirait de travers.
  - ⚠⚠ **CE QU'ON NE CONNAÎT PAS RESTE EN ANGLAIS, EN ENTIER**, précédé de
    « WhatsApp a refusé le message : ». Deviner la traduction d'un motif
    inconnu, ce serait **inventer une explication**. ⚠ Et le préfixe ne ment
    pas : il n'est posé que sur un **502** (WhatsApp a répondu et a refusé) —
    une panne de réseau vient de chez nous, elle ne s'annonce pas comme un
    refus de WhatsApp.
  - **La phrase anglaise part TOUJOURS dans la console**, jamais à l'écran
    (le diagnostic affiché a déjà été retiré une fois : Timo, 16/09/2026).
  - ⚠ **LE CODE TRAVERSE TROIS FICHIERS** : `api/whatsapp.js` le rend
    (`code_whatsapp`), `appelAvecJeton` ne le jette plus (`{ ...resultat }`
    — `error` et `statut` restent les seuls champs sur lesquels on compte),
    `src/whatsapp.js` le passe à la règle. Jeté en route, la traduction
    retomberait sur les mots **sans que personne le voie** : le banc mesure
    les trois maillons, et le contrôle a été éprouvé en remettant la faute.
  - ⚠ **La liste ne s'allonge qu'avec un motif VU pour de vrai** (capture,
    journal) : une règle écrite « au cas où » est une règle jamais éprouvée.
  - ⚠ **Deux fautes de rédaction ont été trouvées PAR LE BANC** le jour même :
    « n'a pas délivré » portait le mot « livré » (on ne dit jamais livré ni
    lu — on ne le sait pas), et une phrase nommait la variable Vercel
    `YCLOUD_API_KEY` à l'écran (jargon, et le contrôle « la clé n'existe que
    dans la fonction serveur » est tombé). **Les deux contrôles existaient
    déjà** : ils n'ont pas été assouplis, les phrases ont été réécrites.
- **CE QUE ÇA COÛTE, et il faut le dire** : environ **14 F** un message
  marketing (devis, relance), **4 F** un utility. C'était gratuit avant (le
  forfait du vendeur). Quelques centaines de francs par mois au volume de BMI.
  ⚠ **LE CHANGEMENT DE TARIF DU 1er OCTOBRE 2026 NE TOUCHE PAS L'ÉTAPE 1**
  (vérifié le 20/09/2026 sur la documentation Meta et trois sources
  indépendantes, le blog YCloud étant inaccessible depuis ici) : les modèles
  *marketing* et *utility* gardent leur tarif, ils étaient déjà payants. Ce
  qui devient payant, c'est la **réponse libre dans la fenêtre de 24 h**
  (message dit « de service »), au tarif d'un *utility*, avec **1 000 par
  numéro et par mois offerts**. L'application n'envoie que des MODÈLES :
  **rien ne change pour elle.** ⚠ **Mais ça chiffre l'ÉTAPE 2** (la
  réception) : répondre à un client dans 💬 Messages ne sera plus gratuit —
  à dire à Timo le jour où il la demandera. Au volume de BMI les 1 000
  offerts couvrent large. ⚠ Et **un moyen de paiement doit être en place
  avant le 30/09/2026**, sinon Meta cesse de délivrer les messages de service
  — chez nous c'est le crédit YCloud, à recharger dans sa console.

### 📲 WHATSAPP — LES RÉPONSES DU CLIENT DANS L'APPLICATION (étape 2, 20/09/2026)
- Timo : « il faut donner la possibilité à un commercial de discuter avec ses
  clients quand eux ils répondent au message depuis WhatsApp… le personnel lui
  répond depuis l'application BMI et les réponses vont directement dans
  l'espace du personnel qui a écrit… sauf le personnel qui peut voir toutes
  les discussions… mais un technicien commission ou un commercial n'a pas
  droit de voir les conversations qu'il n'a pas engagées. » Règle pure
  `lib/whatsappConversations.js`, webhook `api/whatsapp-entrant.js`.
- **SES TROIS DÉCISIONS, mot pour mot** : **(1)** voient TOUT = **« tous les
  salariés à BMI »** (`SALARIES` + l'administrateur — donc **pas** le
  technicien à commission, **pas** le commercial) ; **(2) « c »** — un client
  qui écrit le PREMIER va au **support**, « donc visible par tout le personnel
  BMI » ; **(3) « a »** — **l'administrateur réattribue** (« 🔁 Confier »), et
  ça laisse une trace.
  ⚠ **Le comptable EST SORTI le 20/09/2026** (décision « 2a »). La règle du
  matin disait « tous les salariés » — il en est un, donc il voyait tout. Ça
  lui a été dit le jour même (« un mot et je l'en retire ») ; il l'a dit le
  soir. Il garde 💬 Messages, il n'a plus 📲 WhatsApp du tout.
  ⚠ Et la liste ne se DÉDUIT plus de `SALARIES` : elle est écrite en toutes
  lettres (`ROLES_TOUTES_CONVERSATIONS`). Faire dépendre « qui lit les
  clients » de « qui est sur le bulletin de salaire », c'était lier deux
  choses qui n'ont aucune raison de rester d'accord.
- ⚠⚠ **C'ÉTAIT un filtre d'AFFICHAGE — LA PORTE EST FERMÉE POUR DE BON**
  (`securite-27`, sa décision « 1a », **collé par Timo le 20/09/2026**
  — `true | true | true`). Avant ce
  script, la conversation ne s'AFFICHAIT pas chez qui n'y avait pas droit
  **mais sa copie locale la contenait**, la table `messages` n'étant pas
  cloisonnée par personne (comme les dépenses d'un technicien, comme la
  table des comptes). Ça lui a été dit le jour même, jamais présenté
  autrement — et c'est ce qui a permis de le lui proposer.
- **UNE CONVERSATION EST RANGÉE SOUS LE NUMÉRO**, jamais sous un compte
  (`cleConversation` = les 8 derniers chiffres, la règle de `numeroComparable`) :
  un prospect qui répond n'a pas de compte BMI, et sa conversation doit exister
  quand même.
- **LE PROPRIÉTAIRE vient de la trace de l'étape 1** (`envoi_whatsapp.par_id`
  du dernier devis parti du numéro BMI), sinon de ce que le fil porte déjà,
  sinon personne → support. ⚠ **Répondre ne s'approprie PAS une conversation** :
  sinon le premier qui répond à un client du support le ferait disparaître pour
  tous les autres. Seul « 🔁 Confier » change le propriétaire, **en POSANT une
  ligne de plus** — un message ne se réécrit jamais après coup.
- ⏳ **LA FENÊTRE DE 24 H SE VOIT, TOUJOURS** (bandeau vert / ambre, le temps
  restant en clair). ⚠ **Seul un message ENTRANT la rouvre** — nos réponses ne
  la prolongent pas d'une minute, et le banc l'éprouve. Fermée, la case de
  saisie disparaît et l'écran dit par où relancer (📋 Tous les devis, un modèle
  approuvé). **Sans ça, le vendeur tape un message qui ne partira jamais.**
- ⚠⚠ **TROIS BARRIÈRES, ET LA DERNIÈRE EST LA BASE** : l'écran calcule la
  fenêtre pour prévenir, `critiqueReponse` la revérifie DANS le geste, et
  **`api/whatsapp.js` la RECALCULE sur les messages de la base** avant
  d'envoyer. Un écran resté ouvert deux heures croit encore la fenêtre ouverte.
- ⚠ **AUCUN REPLI sur une réponse, et c'est VOULU** (au contraire d'un modèle) :
  une relance peut finir à la main, le client reçoit le même texte. Une RÉPONSE
  doit arriver **dans la conversation qu'il a ouverte, sous le numéro BMI** —
  l'ouvrir sur le téléphone du vendeur la ferait partir d'un AUTRE numéro. Donc
  ça part, ou ça ne part pas et **on dit pourquoi**.
- ⚠ **RIEN N'EST ÉCRIT DANS LA BASE TANT QUE LE MESSAGE N'EST PAS PARTI** :
  un fil qui ment est pire qu'un fil vide.
- **L'ADRESSE D'ARRIVÉE EST PUBLIQUE** : elle n'accepte que les appels qui
  portent le secret (**`WHATSAPP_WEBHOOK_SECRET`**, variable Vercel, **jamais
  préfixée VITE_**) — sans lui, n'importe qui fabriquerait un faux message d'un
  vrai client dans la base de BMI. Elle répond **200 même sur un paquet
  illisible** (sinon YCloud le renvoie sans fin) **en disant ce qu'elle n'a pas
  su lire**, et le même message reçu deux fois ne s'écrit qu'une fois (`wa_id`).
  ⚠ **`updated_at` est posé à la main sur la ligne** : sans lui le message
  existerait dans la base sans jamais descendre sur les téléphones.
- **🔔 L'ARRIVÉE PRÉVIENT SON PROPRIÉTAIRE** (`api/_push.js`, comme la tournée
  du matin) : le message n'arrive PAS par le `save()` de l'application, donc
  `envoisDepuisSave` ne le verra jamais — c'est au webhook de le faire. ⚠ Sans
  propriétaire, on prévient **les administrateurs**, pas « tout le personnel » :
  la conversation reste visible par tous, mais faire vibrer quinze téléphones
  pour un message de support rendrait les notifications inutiles en une semaine.
- ⚠ **CE QUI N'A PAS PU ÊTRE VÉRIFIÉ D'ICI** : la FORME exacte du paquet que
  YCloud envoie (leur documentation n'est pas joignable depuis ce poste). La
  lecture accepte les formes connues et **dit ce qu'elle n'a pas su lire** au
  lieu de deviner — à ajuster au premier vrai message.
- **RIEN À COLLER DANS SUPABASE.** Deux gestes pour Timo : la variable Vercel
  `WHATSAPP_WEBHOOK_SECRET`, et l'adresse d'arrivée à coller dans la console
  YCloud.
- **LE COÛT** : ~4 F la réponse libre à partir du 1er octobre 2026, **1 000
  offertes par mois et par numéro**. Au volume de BMI, largement couvert.
- ⚠⚠ **LE DÉFAUT DU PREMIER VRAI MESSAGE — LA CONVERSATION TOMBAIT TOUJOURS AU
  SUPPORT** (capture Timo, 20/09/2026, une heure après la mise en service : la
  réponse d'ESSO s'affichait « 🛟 Support — personne ne l'a engagée » alors
  qu'une relance lui était partie du numéro BMI le jour même à 18:08).
  `traceEnvoi` écrivait le NOM de l'envoyeur (`par`) et **PAS son identifiant**
  (`par_id`), pendant que la fonction serveur ne regardait QUE `par_id` : le
  filtre vidait la liste à tous les coups. **Aucune** conversation ne pouvait
  trouver son propriétaire — c'est-à-dire exactement ce qu'il avait demandé,
  mot pour mot (« les réponses vont directement dans l'espace du personnel qui
  a écrit »), qui ne marchait pour personne.
  - **Un nom est un affichage, un identifiant est une personne.** La trace
    porte les deux depuis, et les DEUX écrans qui envoient du numéro BMI
    (📋 Tous les devis, le volet du devis) passent `par_id: profile.id`.
  - **Le repli par le NOM reste**, pour les devis partis AVANT le correctif —
    sinon ces conversations-là resteraient au support pour toujours. ⚠ **Mais
    il ne devine JAMAIS entre deux homonymes** (l'histoire des deux ESSO, le
    matin même) : au support, jamais au mauvais employé.
  - **La règle vit dans `lib/whatsappConversations.js`** (`proprietaireDepuisDevis`),
    que la fonction serveur IMPORTE au lieu de refaire le tri elle-même.
  - ⚠⚠ **ET LE CONTRÔLE DU BANC NE PROTÉGEAIT PAS** : il vérifiait que le
    serveur LISAIT `par_id` — il le lisait bien. **Personne ne l'ÉCRIVAIT.**
    Même famille que le 19/09 (un contrôle qui EXIGEAIT la forme fautive) :
    **un contrôle qui ne regarde qu'un bout d'un couple rassure sans
    protéger.** Le banc exerce maintenant la règle pour de vrai, des deux
    côtés ; éprouvé en retirant `par_id`, puis en faisant deviner entre deux
    homonymes : les deux tombent.
- **📲 UN ÉCRAN À PART, PLUS UN BLOC DE 💬 MESSAGES** (Timo, 20/09/2026,
  capture de la liste des conversations : « dans conversation, on peut séparer
  WhatsApp et message interne à l'app ? » → **décision « b »**, un ÉCRAN, pas
  deux onglets dans la même liste). Sur sa capture, **ESSO le CLIENT WhatsApp
  et ESSO le TECHNICIEN se suivaient dans la même liste** — la confusion des
  deux ESSO du matin, à l'écran cette fois.
  - **`screens/Whatsapp.jsx`**, onglet `whatsapp` = « 📲 WhatsApp », placé
    **juste après 💬 Messages** dans `ONGLETS_ROLE` — donc retirable dans
    🔐 Pouvoirs. ⚠ **Jamais pour un compte CLIENT** : c'est LUI qui est au
    bout du fil.
  - ⚠⚠ **LE COMPTEUR DANS LE NOM DE L'ONGLET EST CE QUI REND LA SÉPARATION
    SANS DANGER** : une conversation WhatsApp se FERME toute seule au bout de
    24 h — derrière un onglet qu'on ne regarde pas, la fenêtre passerait sans
    que personne le sache. `compterNonLusWa` **passe par `conversationsWa`** :
    on ne met pas de pastille rouge à quelqu'un pour une conversation qu'il
    n'a pas le droit d'ouvrir.
  - ⚠ **Et ça FERMAIT un trou** : `compterNonLus` (💬 Messages) ne comptait
    AUCUN message WhatsApp — un entrant n'a ni `a_id`, ni canal support ou
    groupe. L'arrivée d'un message de client ne faisait donc bouger aucun
    chiffre dans la barre.
  - **Le classement passe par LA règle commune** (`separerNonLues`) : un bloc
    « 🔴 Nouveaux messages » en tête des deux côtés. Un second tri maison
    finirait par classer autrement d'un écran à l'autre. `ORDRE_SECTIONS` ne
    porte plus « whatsapp » — une règle qui ne commande plus rien ne reste pas.
  - **La notification vise le nouvel écran** (`ecran: "whatsapp"` dans
    `api/whatsapp-entrant.js`) : un clic qui ouvre le mauvais écran, c'est une
    notification qui ne sert à rien.
  - **Aucune règle n'a changé en déménageant** : qui voit quoi, la fenêtre de
    24 h, le refus revérifié dans le geste, les trois barrières, « 🔁 Confier »
    — tout vient toujours de `lib/whatsappConversations.js` et `src/whatsapp.js`.
    Les contrôles du banc ont été **RETOURNÉS vers le nouveau fichier, pas
    assouplis**, et trois s'y ajoutent (💬 Messages ne porte plus rien de
    WhatsApp ; l'onglet jamais chez un client ; le compteur). Éprouvés en
    remettant les trois fautes : les trois tombent.
- **✍️ ÉCRIRE LE PREMIER À QUELQU'UN — LE CINQUIÈME MODÈLE** (Timo,
  20/09/2026 : « comment engager une 1re discussion WhatsApp avec quelqu'un
  qui n'a jamais écrit à BMI depuis l'application »). **Ce n'était PAS
  possible**, et il fallait le dire : hors de la fenêtre de 24 h Meta
  n'accepte qu'un modèle approuvé, et **les quatre modèles parlaient tous
  d'un devis**. Sans devis, aucun ne convenait.
  - **`prise_de_contact`** (marketing, 3 trous), **texte écrit par Timo, mot
    pour mot** : « Bonjour {{1}}, c'est {{2}} de BMI Togo. Nous revenons vers
    vous concernant {{3}}. Répondez simplement à ce message et nous
    poursuivrons notre échange ici. Merci et à bientôt. BMI Togo ».
    ⚠ **`{{2}}` est le NOM DE L'UTILISATEUR qui écrit** (sa précision le jour
    même), jamais la boutique ni « BMI ». ⚠ **`{{3}}` est TAPÉ par le
    vendeur** (« votre installation solaire ») : aucune donnée à aller
    chercher, donc rien à deviner de travers.
  - **MARKETING, jamais utility** : un premier contact n'est lié à aucune
    transaction en cours (leçon du refus `INCORRECT_CATEGORY`, 19/09).
  - **Le bouton « ✍️ Écrire » vit dans 📲 WhatsApp** : à qui (champ commun
    `ChampSuggestions` sur les clients de l'espace regardé, le numéro suit),
    de quoi il s'agit, **l'aperçu du message lui-même** — on ne fait jamais
    partir au nom de BMI un texte que personne n'a relu.
  - ⚠⚠ **C'EST L'ENVOI QUI DONNE LA CONVERSATION À SON AUTEUR** : le message
    sortant porte `proprietaire_id`, donc la réponse du client arrive « dans
    l'espace du personnel qui a écrit » **sans attendre une trace de devis**.
    C'est le second chemin vers sa demande de l'étape 2, et le seul pour un
    client qui n'a pas de devis.
  - ⚠ **La règle « premier contact » ne s'applique PAS ici**, et c'est tout
    le point : elle existe parce que le premier message d'un client porte ses
    IDENTIFIANTS, qu'un modèle ne peut pas porter. Celui-ci n'en porte aucun.
  - ⚠ **Le fil ne s'écrit QUE si le message est parti du numéro BMI**
    (`r.auto`) : une ouverture WhatsApp part d'un AUTRE numéro — le client
    répondrait au vendeur, pas à BMI, et la conversation mentirait. L'écran
    le DIT au lieu de laisser croire.
  - ⚠ **La fenêtre de 24 h n'est PAS ouverte par notre message** : seul un
    message ENTRANT l'ouvre. La conversation apparaît « fenêtre fermée » tant
    que le client n'a pas répondu, et l'écran l'annonce avant l'envoi.
  - ⚠ **LE MUR** : c'est l'espace du DESTINATAIRE qui décide quand on le
    connaît (`estCompteFormation(db, client)`), l'espace REGARDÉ sur un
    numéro libre — jamais celui de la personne qui clique.
  - **Le texte de repli est MOT POUR MOT celui du modèle** (`texteContact`) :
    le client reçoit la même chose des deux côtés.
  - ⚠⚠ **UN CONTRÔLE A ÉTÉ AFFÛTÉ, PAS ASSOUPLI** : « répondre ne
    s'approprie pas une conversation » lisait le FICHIER entier, ce qui
    marchait tant que personne d'autre ne posait un propriétaire. Or écrire
    le premier en pose un, légitimement. Le contrôle découpe maintenant le
    corps de la RÉPONSE et ne regarde que lui — la règle protégée n'a pas
    bougé d'un mot. Éprouvé en remettant la faute : il tombe.
  - ⚠ **Un contrôle a crié à tort sur un COMMENTAIRE** (« Jamais `db.users`
    en entier », écrit juste au-dessus de la bonne ligne) : on retire les
    commentaires avant de chercher. Même famille que le 19/09 — un contrôle
    qui lit du français au lieu du code se trompe.
  - ⚠⚠ **LE DÉFAUT RÉPARÉ DANS LA FOULÉE** (sa question le jour même :
    « après 24 h, même un client à qui on a répondu, on ne peut plus lui
    écrire librement ? » — **oui**, et notre écran répondait mal) : fenêtre
    fermée, il envoyait vers **📋 Tous les devis**, où un client SANS devis
    n'est pas — c'est-à-dire précisément celui qu'on n'arrive pas à joindre.
    Depuis `prise_de_contact`, l'issue est UN BOUTON dans le même écran :
    **« ✍️ Lui écrire quand même »**, qui ouvre le formulaire pré-rempli de
    son nom et de son numéro. **Un écran qui donne une issue qui n'existe
    pas est pire qu'un écran muet.** Le renvoi vers 📋 Tous les devis reste,
    mais pour ce qu'il sait faire : relancer un DEVIS.
  - **LA FENÊTRE NE SE PROLONGE JAMAIS PAR NOS RÉPONSES** — à dire à
    l'équipe : elle court depuis le DERNIER message ENTRANT du client, pas
    depuis notre dernière réponse. Répondre dix fois ne gagne pas une minute.
- **🔍 CHERCHER ET 📁 ARCHIVER DANS 📲 WHATSAPP** (20/09/2026, « lance les 3 »,
  après sa question « si 1000 personnes nous écrivent en premier, ça ne dérange
  en rien qu'on leur réponde à tous ? »). **Côté Meta, non** : répondre n'est
  jamais limité en nombre (la limite de 250/jour porte sur ce qu'on INITIE).
  ⚠ **Le coût, lui, se compte en MESSAGES ENVOYÉS, pas en conversations** —
  1 000 offerts par numéro et par mois à partir du 1er octobre, puis ~4 F
  (vérifié le jour même : Meta, Landbot). **Le vrai souci était le NÔTRE** :
  une liste de 1000 lignes sans recherche, et tout sur chaque téléphone.
  - **UNE ligne de recherche** (`champRecherche`, la 12e de l'application),
    qui passe par **la règle commune `correspond`** et cherche le NOM comme le
    NUMÉRO (`motsDuNumero`). ⚠⚠ **Elle cherche dans TOUT, archives
    comprises** : une recherche qui ne regarde que l'affiché ment — et c'est
    justement une vieille conversation qu'on cherche.
  - **L'archivage est CELUI DE TIMO** (13/09/2026), par SON composant
    `HistoriqueArchive` : 10 lignes puis on défile, et au-delà des 20 plus
    récentes une conversation sans activité depuis 3 mois passe dans
    « 📁 Conversations anciennes ». Aucun tri, aucun `slice` maison.
  - ⚠⚠ **UNE CONVERSATION NON LUE N'EST JAMAIS ARCHIVÉE**, même vieille de
    huit mois : un client qui ATTEND une réponse ne disparaît pas derrière un
    bouton. `separerNonLues` sort les non lues d'abord, l'archivage ne voit
    que le reste. **Le banc exerce la composition des deux règles pures ET
    lit que l'écran passe bien `lues` seules** — la règle juste ne suffit pas
    si l'écran s'en sert mal.
  - ⚠ **DEUX CONTRÔLES ÉCRITS CE JOUR-LÀ NE PROTÉGEAIENT PAS**, trouvés en
    remettant la faute : l'un se contentait d'un PRÉFIXE (`? tousConvs`
    passait encore avec `? tousConvs.slice(0, 10)`), l'autre n'exerçait que
    la règle sans regarder l'écran. **La leçon du jour, deux fois de plus :
    un contrôle qui ne regarde qu'un bout ne protège pas.**
  - **La ligne de la conversation est devenue une ligne de TABLEAU** (le
    composant d'archivage en pose un) — écrite UNE fois pour les deux blocs.
  - ⚠⚠ **LE DÉFAUT DU 26/09/2026 — TOUTES LES CONVERSATIONS PASSAIENT POUR
    ANCIENNES** (capture Timo : une conversation de 5 jours dans
    « Conversations anciennes », mois « — »). L'écran donnait à l'archivage
    `it.conv` (qui ne porte que `{ type, id }`) au lieu de la conversation
    `it.wa` : la date sortait VIDE pour toutes, chacune était « ancienne », et
    tout ce qui dépassait les 20 premières partait aux archives, quel que soit
    son âge. ⚠ **Le contrôle du banc rejouait la MÊME forme** et passait avec
    la faute — la leçon du 20/09, une fois de plus. Depuis, le banc REND
    l'écran (25 conversations récentes + une de 5 mois : seule la vieille part)
    ; éprouvé en remettant `it.conv` : deux contrôles tombent. Réparé sans
    attendre (règle du § 1) et dit à Timo.
  - ⚠⚠ **LA RÉPARTITION AUTOMATIQUE : « laisser au support comme aujourd'hui »
    (20/09/2026).** La question lui a été posée devant quatre propositions —
    le vendeur de sa dernière vente, un responsable désigné par boutique,
    chacun son tour, ou rien — et il a choisi **RIEN**. Un client qui écrit le
    premier reste donc au SUPPORT : tout le personnel salarié le voit, le
    premier disponible répond, l'administrateur peut confier avec « 🔁 Confier ».
    C'est la confirmation de sa décision « c » du matin même.
    **Ne pas le reproposer** — et surtout ne pas le construire « au cas où » :
    attribuer un client à la mauvaise personne ferait partir des messages
    d'argent à côté, ce qu'il avait déjà refusé le 20/09 sur les rôles.
  - **À FAIRE PAR TIMO** : créer le modèle chez YCloud sous le nom
    `prise_de_contact`, catégorie **marketing**, langue **fr**, avec ce texte
    exact. ⚠ Le nom ET la catégorie se figent à la création. Tant que Meta ne
    l'a pas approuvé, l'envoi se replie sur l'ouverture WhatsApp **et le
    refus se dit en français** (« pas encore approuvé »).

### 🔒 UNE CONVERSATION CONFIÉE NE SE LIT PLUS QUE PAR SON PROPRIÉTAIRE — ET ELLE SE VOIT, GRISÉE (21/09/2026)
- Timo, capture de 📲 WhatsApp : **« assigné à TIMO1 mais ANGELE écrit encore
  au client »**. Puis, en toutes lettres :
  `assigned_to = null → visible à tous` · `assigned_to = TIMO1 → visible à
  TIMO1 + admin` · `l'admin voit tout et lui seul confie / réassigne`.
  ⚠ **Ce n'était PAS un défaut** : c'était sa règle du 20/09 (« tous les
  salariés voient tout »), et il l'a RETOURNÉE le lendemain. Il ne reste
  donc que l'ADMINISTRATEUR dans `ROLES_TOUTES_CONVERSATIONS` — qui **reste
  une liste**, parce que c'est elle que le banc compare au SQL.
- ⚠⚠ **« GRISÉ, PAS DISPARU »** (sa précision, et c'est elle qui commande
  tout le reste) : « on peut voir la discussion mais grisé. Impossible
  d'ouvrir par les autres. Pas juste la faire disparaître. »
  **Or une conversation n'est RIEN D'AUTRE que ses messages** — il n'existe
  pas de fiche « conversation » rangée à part. Pour qu'ANGELE VOIE une ligne
  grisée, il faut que son téléphone ait reçu quelque chose. Deux façons lui
  ont été présentées, et il a choisi **« B »** :
  - **A** — la ligne grisée, mais le contenu descend quand même. Simple, et
    « grisé » n'aurait été **qu'une politesse, pas un verrou** — c'est-à-dire
    rouvrir ce que `securite-27` venait de fermer la veille.
  - **B** — une **FICHE LÉGÈRE** par conversation (`construireEntete`, canal
    `whatsapp_entete`) : le numéro, le nom du client, à qui elle est confiée,
    la date du dernier message. **PAS UN MOT DU CONTENU.** Elle descend chez
    tout le personnel et dessine la ligne grisée ; les MESSAGES, eux, restent
    verrouillés par la base.
- ⚠ **LA FICHE EST UN PANNEAU INDICATEUR, JAMAIS UNE SOURCE DE VÉRITÉ** : le
  propriétaire se lit sur les MESSAGES (le dernier qui en porte un, posé par
  « 🔁 Confier ») ; `wa_proprietaire` (SQL) ne regarde que le canal
  `whatsapp`. Réécrire une fiche n'ouvre donc aucune porte. Son id est
  **DÉRIVÉ de la clé** (`waent_<clé>`) : un upsert la remplace, il n'en
  empile pas une par message.
- **Elle est posée aux QUATRE endroits où la conversation bouge** : répondre,
  écrire le premier, confier (écran), et le message entrant (webhook, par
  upsert, `updated_at` à la main). ⚠ Une fiche qui ne se pose pas ne fait
  **jamais** perdre le message du client : il est déjà écrit, on le dit dans
  le journal du serveur et on ne lève pas.
- ⚠⚠ **ET LES CONVERSATIONS D'AVANT ? Sans rattrapage, la règle aurait menti
  le premier jour** : elles n'ont pas de fiche, donc elles auraient
  **DISPARU** chez les autres au lieu d'apparaître grisées — exactement ce
  qu'il a refusé —, et ne seraient revenues qu'au message suivant.
  L'ADMINISTRATEUR les pose en ouvrant 📲 WhatsApp (lui seul les voit
  toutes, donc lui seul peut en poser un jeu complet), une fois par
  ouverture et seulement s'il en manque. Éprouvé en le retirant : le
  contrôle tombe.
- ⚠⚠ **LE GARDE-FOU QUI MANQUAIT D'UN CHEVEU** : « non » voulant désormais
  dire « grisée » et non plus « absente », `conversationsWa` SANS un
  `if (!aAccesWhatsapp(profile)) return []` en tête aurait montré **toute la
  liste en lignes grisées au comptable et au client**. Éprouvé en le
  retirant : le contrôle tombe.
- ⚠ **Une ligne grisée ne porte RIEN** : `fil` vide, `nonLus` à zéro, aucune
  pastille rouge, aucun compte dans l'onglet. Le banc le mesure **en mettant
  exprès les messages de la conversation confiée dans la base** — le pire
  cas : si la règle les laissait ressortir, on le verrait. Éprouvé en les
  laissant passer : il tombe.
- **Le refus NOMME la personne** (`motifVerrouillee`, revérifié DANS le
  geste) et dit la porte de sortie — ⚠ sans jamais écrire « lui » ni
  « elle » : on ne connaît pas la personne. Un bouton mort n'apprend rien ;
  le clic sur une ligne grisée EXPLIQUE.
- ⚠ **LE COUPLE : `securite-28`**, **le SEUL à coller** — il REPREND
  `securite-27` en entier et n'en change que la politique : « voit tout » se
  réduit à l'admin, et le canal `whatsapp_entete` descend chez tout le
  personnel. Sans lui, l'écran grise la ligne pendant que le contenu
  continue de descendre : exactement le trou fermé la veille. Le banc
  (`npm run tester-conversations`, **46 contrôles** sur base jetable) rejoue
  `-27` PUIS `-28`, vérifie D'ABORD que 💬 Messages n'a pas bougé, et a été
  éprouvé en remettant trois fautes (le vendeur rendu à « voit tout », la
  clause de la fiche oubliée, une fiche qui porte du texte) : les trois
  tombent.
  **Collé par Timo le 21/09/2026 (`true | true | true`).**
  ⚠ **Effet à la prochaine reconnexion de chacun** : c'est à ce moment que
  l'appareil retélécharge ce que le serveur lui accorde et SUPPRIME le reste
  (`reconcilierMiroir`, src/sync.js). Rien à lancer.
- **Les notifications NE BOUGENT PAS** (sa décision le jour même : « garder
  les notifications pour les administrateurs pour le moment comme
  aujourd'hui ») : conversation confiée → son propriétaire ; sans
  propriétaire → les administrateurs. ⚠ Sa première formulation disait
  « notifs à TIMO1 + admin » et « à tous » pour le support ; il a préféré
  laisser en l'état. **Ne pas y toucher sans un mot de lui.**
- ⚠ **LE COÛT DE LA RÈGLE, dit avant de la poser** : une conversation
  confiée à quelqu'un d'absent ne peut plus être reprise que par
  l'administrateur, et la fenêtre de 24 h court pendant ce temps. La sortie
  existe — « 🔁 Confier » — mais il faut que quelqu'un s'en aperçoive.
- ⚠⚠ **ET 💬 MESSAGES NE BOUGE PAS — « a » (21/09/2026).** Il a demandé que
  la règle vaille aussi pour la messagerie interne. **Vérifié dans le code
  avant de répondre** : 💬 Messages est DÉJÀ cloisonné, et plus sévèrement —
  employé ↔ employé privé, groupe réservé à ses membres, et le fil d'un
  client réservé à l'admin, au technicien **de l'équipe du chantier** et au
  commercial **apporteur** (`peutVoirFilClient`, posé par l'audit du
  29/08/2026). Un vendeur, un gérant, un magasinier n'y voient **aucun** fil
  de client. Y appliquer la règle de WhatsApp aurait **DESSERRÉ** le
  cloisonnement, pas resserré. Trois propositions lui ont été faites (laisser
  · griser seulement · aligner vraiment) ; il a choisi **laisser**.
  **Ne pas le reproposer.**
- **🔓 ET ELLE SE REND À TOUT LE MONDE** (demande de Timo le jour même :
  « donner la possibilité à l'administrateur de rendre la discussion déjà
  confiée à redevenir accessible à tous les utilisateurs »). Sans ça, une
  conversation confiée à quelqu'un qui part en congé n'avait **aucune porte
  de sortie** : on pouvait la donner à un autre, jamais la rouvrir.
  - Bouton **« 🔓 Rendre à tous »** à côté de « 🔁 Confier », **même droit**
    (`peutReattribuer`, l'administrateur) — deux listes pour deux gestes
    voisins finiraient par diverger, et c'est le même pouvoir : décider à qui
    appartient une conversation, ou à personne. ⚠ Il ne s'affiche **que si
    elle est confiée** (un bouton qui ne commande rien ne s'affiche pas), et
    le geste le revérifie.
  - ⚠⚠ **UNE LIGNE SANS PROPRIÉTAIRE N'EFFACE RIEN** : `proprietaireDe`
    remonte le fil jusqu'au dernier message qui en PORTE un, et retrouverait
    l'ancien. D'où une MARQUE explicite, **`MARQUE_RENDUE`**
    (`proprietaire_efface`), que la remontée regarde **au même titre** qu'un
    propriétaire : la première des deux rencontrée décide. On POSE, on ne
    réécrit jamais — l'histoire reste lisible, et **on peut reconfier après**.
  - ⚠ **LE COUPLE : `securite-29`**, **le SEUL à coller** — il reprend
    `securite-28` (donc `-27`) en entier et ne change QUE `wa_proprietaire`,
    qui s'arrête sur la même marque. **Sans lui, l'écran rendrait la
    conversation à tout le monde pendant que la base continuerait de la
    cacher** : la moitié du geste, invisible. Le banc l'éprouve en retirant
    la clause — deux contrôles tombent — et vérifie que les deux côtés
    nomment le MÊME mot.
    **Collé par Timo le 21/09/2026 (`true | true | true`).**
    ⚠ Effet à la prochaine reconnexion de chacun.
  - **La fiche légère suit, sans propriétaire** : la ligne cesse d'être
    grisée chez les autres.
- **Rien d'autre n'a changé** : la fenêtre de 24 h, le refus revérifié dans
  le geste, les trois barrières, « 🔁 Confier » réservé à l'admin, la
  recherche et l'archivage — tout vient toujours de
  `lib/whatsappConversations.js` et `src/whatsapp.js`.

### 🎓 LES CONVERSATIONS WHATSAPP N'EXISTENT QU'EN RÉEL (22/09/2026, décision « B »)
- Timo : **« les messages WhatsApp sont-ils finalement bloqués sur l'espace
  formation ? »** Réponse honnête, vérifiée dans le code : **en partie**.
  L'ENVOI par modèle l'était (les quatre écrans passent l'espace de la
  DONNÉE, et `api/whatsapp.js` refuse tout compte de formation, modèles ET
  réponses). Mais **deux trous** : la RÉPONSE libre de 📲 WhatsApp ne passait
  aucun espace — l'administrateur principal, compte RÉEL même en regardant la
  formation, pouvait répondre à un vrai client en croyant s'entraîner — et la
  LISTE n'était pas cloisonnée du tout : **la table des messages est hors du
  cloisonnement par espace depuis l'origine** (`espace-1-colonne.sql`, « pas
  de rattachement à une boutique »), donc un administrateur DE FORMATION
  recevait les vraies conversations et leur contenu. Trois propositions
  (a · fermer la réponse, b · en plus cacher la liste avec un SQL, c · laisser)
  → **« c'est B »**.
- **Une conversation WhatsApp est un VRAI client sur le VRAI numéro BMI : il
  n'existe pas de conversation « de formation ».** Donc, en regardant la
  formation, **RIEN** — pas même une ligne grisée. `MOTIF_WA_FORMATION`
  (lib/whatsappConversations.js) ; `conversationsWa(…, { espaceFormation })`
  rend `[]` ; `critiqueReponse({ …, espaceFormation })` refuse **DANS le
  geste**, avant toute autre vérification.
- ⚠⚠ **C'EST L'ESPACE REGARDÉ QUI DÉCIDE, jamais ce qu'EST le compte** :
  l'écran passe `espaceDuCompte(db, profile) === true` à la liste, au
  compteur de l'onglet et au geste — jamais `estCompteFormation(db,
  profile)`, qui se trompe pour le principal (cinquième défaut, 14/09). Et la
  règle REÇOIT ce booléen : le serveur lit ce fichier, il ne peut pas
  importer calculs.js pour le calculer.
- **L'écran le DIT** (`data-whatsapp="formation"`, avec la porte de sortie
  « 👁 Je regarde ») au lieu d'une liste vide qui ressemblerait à une panne.
  ⚠ Le retour anticipé est posé **APRÈS le dernier hook** (piège du § 5) — le
  banc mesure sa position. **Le compteur de l'onglet reste à zéro** en
  formation (`compterNonLusWa` passe par la même règle). Le banc MONTE
  l'écran avec un administrateur de formation ET les messages exprès en base
  (le pire cas) : rien ne ressort.
- ⚠⚠ **DEUX BARRIÈRES QUI NE PROTÈGENT PAS LA MÊME CHOSE.** La base ne sait
  pas ce que le principal REGARDE (son jeton dit `tous`) : **pour lui, c'est
  l'écran**. La base protège un compte de FORMATION : **`securite-30`**
  (`supabase/securite-30-whatsapp-reel-seulement.sql`) ajoute UNE clause à
  la politique de `securite-29` — `app_metadata.espace <> 'formation'`, la
  MÊME revendication que les politiques `espace_cloisonnement` — et rien
  d'autre : les trois fonctions sont identiques mot pour mot (le banc compare
  le texte de `wa_proprietaire`). Il REPREND `-29` (donc `-28`, `-27`) en
  entier : **c'est le SEUL à coller**. Le banc SQL (`tester-conversations`,
  **64 contrôles**) montre D'ABORD le trou (7 lignes et 3 fiches chez un
  admin de formation), puis 0 et 0 après, la messagerie interne intacte, le
  principal et les comptes réels inchangés, et le second passage sans danger.
  **Collé par Timo le 22/09/2026 (`true | true | true | true`).**
  ⚠ Effet à la prochaine reconnexion de chacun (`reconcilierMiroir`).
- **Ce qui n'a PAS bougé** : l'envoi par modèle en formation (repli sur
  l'ouverture WhatsApp, motif « formation » qui ne dérange personne), et le
  refus serveur d'un compte de formation, déjà là depuis le 19/09.
- Le banc a été éprouvé en remettant quatre fautes (la liste qui ignore la
  formation, le geste qui ne revérifie plus, la clause SQL retirée, l'écran
  qui lit ce qu'EST le compte) : à chaque fois des contrôles tombent.
- ⚠ **`rappel_echeance` : DEUX textes, et c'est voulu (22/09/2026).** Le texte
  approuvé chez Meta (« Bonjour {{1}}, une échéance de votre règlement BMI
  TOGO arrive le {{2}}… BMI TOGO — Les bâtiments modernes et intelligents »)
  et le repli de l'application (`texteRappelEcheance`) diffèrent par les mots
  autour, pas par les chiffres ni l'ordre des cinq trous. Timo : « 2 versions
  selon si par WhatsApp app BMI ou WhatsApp messenger, il n'y a pas de
  souci ». **Ne pas aligner sans sa demande.** Les sept modèles sont
  **approuvés par Meta le 22/09/2026** (« Active – Quality pending » =
  approuvé, la note de qualité vient après) ; `espace` reste NON branché.

### 📲 WHATSAPP — LES TROIS AVERTISSEMENTS LEVÉS (20/09/2026, « 1a · 2a · 3a »)
- Timo, capture d'écran de mon propre message du matin : **« on revient
  ici… c'était sauté »**. Les trois ⚠ que je lui avais écrits en livrant
  l'étape 2 étaient restés sans réponse. Il a tranché les trois d'un coup.
  **Une réserve qu'on écrit et qu'on n'y revient jamais ne vaut rien** : la
  poser, c'est s'engager à la reposer.

#### « 1a » — LA PORTE EST FERMÉE POUR DE BON (`securite-27`, collé)
- Le filtre de 📲 WhatsApp était un filtre d'**AFFICHAGE** : un commercial ne
  VOYAIT que ses conversations, mais **sa copie locale les contenait toutes**.
  La table `messages` n'est pas cloisonnée par personne côté serveur.
  **`supabase/securite-27-conversations-whatsapp.sql`** ajoute une règle
  `restrictive` de LECTURE : ce qui ne le regarde pas ne DESCEND plus.
- ⚠⚠ **C'EST LA TABLE DE TOUS LES MESSAGES**, 💬 Messages compris. La règle
  commence par écarter tout ce qui n'est pas du canal `whatsapp` — une ligne
  interne n'est même pas examinée. Une règle mal écrite ici et **plus
  personne ne reçoit rien** : d'où un banc sur base jetable,
  **`npm run tester-conversations`** (46 contrôles), qui vérifie D'ABORD que
  la messagerie interne n'a pas bougé d'un pouce, et qui a été éprouvé en
  remettant trois fautes (le comptable remis, le canal oublié, « sa » propre
  conversation oubliée) : les trois tombent — et la troisième fait AUSSI
  tomber l'écriture, ce qui coincerait tout le lot.
- ⚠ **SECURITY DEFINER, et il le faut** : savoir à qui est une conversation
  demande de relire la table des messages — depuis une règle POSÉE sur cette
  table. Sans ça, PostgreSQL tournerait en rond. La fonction est fermée au
  visiteur anonyme (Supabase accorde les droits par défaut à `anon` sur toute
  nouvelle FONCTION, pas seulement sur toute nouvelle table).
- ⚠ **LE COUPLE** : `ROLES_TOUTES_CONVERSATIONS` / `aAccesWhatsapp`
  (lib/whatsappConversations.js) et les deux listes de `securite-27` doivent
  dire la MÊME chose. L'application filtre ce qui s'AFFICHE, la base ce qui
  DESCEND ; si les deux divergent, un employé lit un écran vide sans
  comprendre — ou pire, l'inverse. Le banc compare les deux côtés.
- ⚠ **Ce qui est DÉJÀ sur les téléphones part tout seul** : à la première
  reconnexion, `reconcilierMiroir` (src/sync.js) supprime toute ligne locale
  que le serveur ne montre plus. Rien à lancer.
- **`securite-27` était le SEUL à coller.** Il ne reprend aucun script
  antérieur et n'en touche aucun.
  **Collé par Timo le 20/09/2026 (`true | true | true`).**
  ⚠ **Effet à la prochaine reconnexion de chacun** : c'est à ce moment que
  l'appareil retélécharge ce que le serveur lui accorde et SUPPRIME le
  reste (`reconcilierMiroir`).

#### « 2a » — LE COMPTABLE SORT DE 📲 WHATSAPP
- Il garde 💬 Messages ; l'onglet 📲 WhatsApp lui est retiré, et la base ne
  lui envoie plus aucune conversation.
  ⚠ **L'onglet était resté dans son menu d'App.jsx** (il s'ouvrait vide) —
  trouvé et retiré le 01/10/2026 en écrivant son guide. Depuis, le banc exige
  que les onglets AFFICHÉS de chaque rôle (App.jsx) soient exactement ceux de
  `ONGLETS_ROLE` (calculs.js) : la liste de 🔐 Pouvoirs et le clic d'une
  notification la lisent. Voir le § « qui voit quoi » plus haut.

#### « 3a » — UNE PHOTO, UNE NOTE VOCALE, UN DOCUMENT S'OUVRENT DANS LE FIL
- ⚠⚠ **AVANT, C'ÉTAIT PERDU EN SILENCE** : le webhook refusait tout message
  « sans texte ». Le client envoyait la photo de son compteur, **personne ne
  voyait rien et personne ne savait qu'elle avait existé**. Un fil qui perd
  des messages est pire qu'un fil vide.
- **On ne garde PAS le fichier** : on garde le LIEN que WhatsApp donne
  (`wa_media` sur la ligne du message, règle pure `lireMedia`), et
  **`api/whatsapp-media.js`** va le chercher avec la clé YCloud quand
  quelqu'un l'ouvre. Rien de secret ne descend dans le navigateur, rien n'est
  stocké chez nous. ⚠ Le jeton de session voyage dans le CORPS de la requête,
  jamais dans l'adresse (les journaux du serveur gardent les adresses) — donc
  pas de `<img src>` direct : le fichier est chargé puis affiché.
- ⚠⚠ **LE MUR Y EST REVÉRIFIÉ DANS LE GESTE** : `peutVoirConversation` est
  IMPORTÉE par la fonction serveur, jamais recopiée. Sans ça, un commercial
  aurait ouvert la photo d'une conversation qu'il n'a pas le droit de lire —
  la porte fermée d'un côté, rouverte de l'autre.
- ⚠ **CONSÉQUENCE À DIRE, PAS À CACHER : WhatsApp efface ses fichiers au bout
  de 30 JOURS.** Passé ce délai la photo n'existe plus nulle part côté
  application, et l'écran le DIT au lieu d'afficher un cadre vide.
- ⚠⚠ **ON NE RANGE PAS LES FICHIERS DANS SUPABASE — sa décision, 20/09/2026**
  (« on ne va pas ranger les photos dans notre base de données… on risque de
  la saturer rapidement et passer en mode payant. On va pas le faire »).
  Proposé — un espace de fichiers Supabase, 1 Go offert, les photos gardées
  pour toujours — et **refusé**. **Ne pas le reproposer**, et surtout ne pas
  le construire « au cas où ».
  ⚠ **EXCEPTION OUVERTE PAR TIMO LUI-MÊME (21/10/2026)** : les seules **notes
  vocales ENVOYÉES par BMI** se rangent 30 jours dans l'espace PRIVÉ
  (§ « 🎤 LES NOTES VOCALES ENVOYÉES, GARDÉES 30 JOURS »). Photos, PDF,
  fichiers reçus : la décision du 20/09 tient.
  - Ce qui reste vrai, et qu'il sait : **la photo reste sur le TÉLÉPHONE BMI**
    (coexistence — WhatsApp Business reçoit tout, sans délai de 30 jours).
    Ce sont deux choses différentes : le téléphone garde SA copie, Meta
    efface la sienne au bout de 30 jours, et c'est celle-là que
    `api/whatsapp-media.js` va chercher.
  - ⚠ **Mais un téléphone n'est pas une archive**, et ça lui a été dit :
    téléchargement automatique coupé → rien n'est descendu ; conversation
    vidée, téléphone changé ou perdu → tout part ; et il faut l'appareil en
    main, la photo n'est pas dans le dossier du client.
- **Une photo s'affiche toute seule ; une vidéo, un son, un document
  attendent un clic** — on ne fait pas payer dix mégaoctets de forfait à
  quelqu'un qui ouvre une conversation.
- ⚠ **Un type qu'on ne sait pas lire (une position, une fiche contact) n'est
  plus jeté** : la ligne s'écrit avec le nom du type. On ne comprend pas, on
  ne perd pas.
- **Rien à coller pour ce point** : `wa_media` est un champ de plus sur une
  ligne de message.

#### CE QUE LE BANC A APPRIS CE JOUR-LÀ
- ⚠⚠ **L'ÉCRAN 📲 WhatsApp EST MAINTENANT MONTÉ POUR DE BON**
  (`scripts/_rendu-whatsapp.jsx`), sur une base garnie ET sur une **base
  NUE** — la leçon du 19/09 (`boutiquesVisibles` à deux arguments : le client
  tapait son mot de passe et tombait sur du blanc). `npm run build` et
  `verifier-imports` ne voient RIEN d'une table présumée. Éprouvé en faisant
  lire `db.users` en entier à l'écran : deux contrôles tombent.
  ⚠ **Le rendu est exporté en FONCTIONS, pas en valeurs** : un rendu qui lève
  doit donner un ✗ lisible, pas arrêter le banc sur une pile d'erreurs — un
  banc illisible est un banc qu'on cesse de lire.
- ⚠ **DEUX contrôles ont crié à tort sur des COMMENTAIRES** (la phrase
  française qui EXPLIQUE la règle contient les mots de la faute : « SALARIES »,
  « whatsapp-media »). On retire les commentaires avant de chercher. **Même
  famille que le 20/09 au matin, troisième fois** : un contrôle qui lit du
  français au lieu du code se trompe.

### 📎 ENVOYER UN FICHIER AU CLIENT DEPUIS 📲 WHATSAPP (03/10/2026, « tous les documents », « la phrase facultative »)
- Timo : « dans WhatsApp de app BMI, ajouter la possibilité d'envoyer les
  fichiers ». Bouton **📎** à gauche de la case de réponse ; le fichier choisi
  s'affiche au-dessus (✕), la case devient « Phrase facultative… ».
- **C'est une RÉPONSE** : fenêtre de 24 h (un modèle ne peut pas porter un
  fichier choisi à l'envoi), mêmes personnes, conversation confiée refusée,
  jamais en formation — `critiqueReponse({ …, fichier })` revérifié DANS le
  geste ; le serveur (`api/whatsapp.js`) recalcule la fenêtre sur la base,
  **remesure** les octets reçus et revérifie `critiqueFichier`.
- Règle pure `critiqueFichier` / `typeEnvoiFichier` / `mediaEnvoye`
  (lib/whatsappConversations.js) : **tous les documents** — photos, PDF,
  Word, Excel, PowerPoint, texte, vidéo MP4, son ; un .exe est refusé en le
  disant. **3 Mo au plus** (`TAILLE_MAX_ENVOI` — Vercel refuse plus de 4,5 Mo
  et le fichier voyage codé). **Une photo est réduite dans le navigateur**
  (`preparerFichier`, src/whatsapp.js : 1600 px, JPEG 0,82, au-delà de
  400 Ko). Un son part SANS phrase (WhatsApp n'en porte pas) : le refus le
  dit au lieu de la perdre ; phrase ≤ 1024 caractères.
- ⚠⚠ **AUCUN FICHIER RANGÉ CHEZ NOUS** (sa décision du 20/09) : le fichier
  est DÉPOSÉ chez WhatsApp (`televerserYCloud`, api/_ycloud.js) puis le
  message le cite (`corpsMedia`) ; un dépôt refusé arrête tout. La ligne du
  fil ne garde que nom, type, taille, `envoye: true` — l'écran dit
  « 📎 nom · taille — envoyé » et ne va rien chercher (la copie reste sur le
  téléphone BMI). ⚠ Donc **pas d'aperçu** d'une photo envoyée dans le fil.
- ✅ **La forme de l'appel de dépôt YCloud est CONFIRMÉE par un vrai envoi**
  (Timo, 03/10/2026 : « c'est bon, le fichier est bien arrivé ») :
  `POST /v2/whatsapp/media/{numéro}/upload`, formulaire `file`, réponse `id`.
  Un refus futur part dans le journal Vercel (« dépôt du fichier refusé »).
- L'assistant sait qu'un fichier envoyé l'a été PAR BMI (`messagesPourIA`).
  Coût : celui d'une réponse (~4 F, 1 000 offertes par mois). Rien à coller
  dans Supabase. Banc ㊺ (`verifier-whatsapp`, 19), éprouvé en remettant cinq
  fautes (taille ignorée, fichier rangé dans la ligne, serveur qui ne
  revérifie pas, fichier envoyé recherché chez WhatsApp, phrase sur un son) :
  chacune tombe. Deux contrôles RETOURNÉS (le geste porte `fichier`).

### 🎤 LES NOTES VOCALES COMME SUR WHATSAPP (20/10/2026, « A avec a2, B lance »)
- Capture Timo d'un vocal dans 📲 WhatsApp : « on peut le faire comme sur
  WhatsApp Messenger exactement ? ». **A** : `LecteurVocal`
  (`components/NoteVocale.jsx`) à la place du lecteur du navigateur — ▶ / ⏸,
  36 barres qui ont la FORME du son (décodé par le navigateur, `barresDuSon`),
  toucher une barre y amène le son, vitesse 1× → 1,5× → 2×, la durée lue dans
  le son décodé (un .ogg dit parfois « infini »). **a2** : une note vocale (et
  un son) se charge TOUTE SEULE à l'ouverture du fil (`MEDIA_AUTO`), comme une
  photo. **B** : case vide et fenêtre de 24 h ouverte → ➤ devient un **micro**
  (`BoutonMicro`) : garder appuyé enregistre (bande rouge, chrono), relâcher
  ENVOIE du numéro BMI, glisser à gauche annule, un simple toucher explique
  (`AIDE_MICRO`), 5 min au plus (`DUREE_MAX_VOCAL`). La note part par LE MÊME
  `envoyer` qu'un fichier (`const piece = vocal || fichier` — critiqueReponse,
  verrou, ligne écrite APRÈS l'envoi, `mediaEnvoye` → type « voice », `duree`).
- **Le format** : Meta ne montre une NOTE VOCALE que pour un .ogg en Opus ET
  `voice: true` dans le message (documentation Meta, vérifiée le 20/10/2026).
  Chrome enregistre en WebM / Opus → **`lib/oggOpus.js`** (sans import) sort
  les paquets Opus de la boîte WebM et les range en pages Ogg (CRC, positions,
  début / fin), **sans recoder** ; un fichier illisible rend null (jamais un
  faux fichier). Safari / iPhone enregistre en MP4 → part comme un simple son.
  **`src/enregistreurVocal.js` est le SEUL à toucher `getUserMedia` /
  `MediaRecorder`** (le banc l'impose). Serveur : `estNoteVocale` (le fichier
  reçu), `corpsMedia({ vocal })` pose `voice: true` ; ⚠ **si WhatsApp refuse
  la marque, le son repart UNE fois sans elle** (non éprouvé sur le vrai
  service d'ici — le premier vrai envoi dira si le client voit une note
  vocale ou un simple son).
- ~~**Rien n'est rangé dans la base** (décision du 20/09)~~ — **RETOURNÉ le
  21/10/2026** : la note envoyée se range 30 jours dans l'espace privé (voir
  plus bas, « GARDÉES 30 JOURS »). Avant ce jour : une note ENVOYÉE se
  réécoute sur l'appareil qui l'a enregistrée (`garderVocal` : la mémoire de la
  page, et la copie du navigateur — voir plus bas) ; ailleurs, il reste
  « 🎤 Message vocal · 0:12 — envoyé ». WhatsApp efface ses fichiers à
  30 jours. Rien à coller. Banc 68 (`verifier-whatsapp`, 25, dont un VRAI
  enregistrement de Chromium remis en Ogg et décodé, le lecteur et le micro
  joués avec le faux micro), éprouvé (CRC faux, durée d'un paquet fausse,
  relâcher qui n'envoie pas, vitesse qui ne commande pas) ; trois contrôles
  RETOURNÉS (le geste lit `piece`). ⚠ iPhone non vérifié. Chapitre 20 à jour.
  **La flèche ▶ est alignée sur la LIGNE DES BARRES** (capture Timo, le jour
  même : centrée sur barres + temps, elle tombait plus bas que le son) :
  `items-start`, bouton de la hauteur des barres (h-7) ; le banc MESURE les
  deux milieux à 2 px près, éprouvé sur l'ancienne mise en page.
  ⚠⚠ **LE SON D'UN CLIENT DISAIT « Session expirée. Reconnectez-vous »**
  (capture Timo, le jour même, session en ligne) : `mediaWaEnLigne` faisait son
  propre appel, jeton pris tel quel — le défaut fermé le 25/09 pour les autres
  appels, oublié là parce qu'elle rend un fichier. UNE porte,
  **`reponseAvecJeton`** (supabaseClient.js : jeton renouvelé avant, un second
  essai sur un 401, puis la fenêtre de verrou), empruntée par `appelAvecJeton`
  ET `mediaWaEnLigne`. Un fichier qui n'a pas pu se charger porte
  **« ↻ Réessayer »** (`data-media-reessayer`). Banc 69 (7, la VRAIE fonction
  avec un faux Supabase et un faux serveur qui refuse le vieux jeton), éprouvé
  sur l'ancien code (cinq tombent) ; trois contrôles du 25/09 RETOURNÉS vers la
  porte commune. Chapitre 20 à jour. Toute NOUVELLE fonction serveur appelée
  avec le jeton passe par `reponseAvecJeton`.
  **🔁 UNE NOTE VOCALE ENVOYÉE SE RÉÉCOUTE APRÈS UN F5 — PAR LA COPIE DE
  L'APPAREIL** (Timo, le jour même : « impossible de relire nos propres
  vocaux » → « b », puis capture « les vocaux envoyés par BMI ne sont pas
  renvoyés » → « a, lance »). ⚠⚠ **YCLOUD NE REND PAS UN FICHIER DÉPOSÉ** :
  sa documentation (lue par Context7) n'offre que le dépôt et le
  téléchargement d'un fichier REÇU (lien signé `…/media/download/{id}?sig=…`
  posé par YCloud) ; les deux adresses devinées en « b » étaient refusées.
  « b » est RETOURNÉ : plus de numéro de dépôt sur la ligne (`mediaEnvoye(piece)`),
  plus de `telechargerMediaEnvoye`, `api/whatsapp-media.js` ne sert plus que
  les fichiers reçus. **« a »** : `garderVocal` garde aussi une COPIE dans le
  navigateur de l'appareil qui a enregistré (**`src/vocauxLocaux.js`**,
  IndexedDB « bmi_vocaux », **30 jours**, `copieExpiree`, purge à chaque
  dépôt ; rien ne lève) — **jamais dans Supabase**, la décision du 20/09 tient.
  `MediaWa` la relit (`useCopieVocale`, NoteVocale.jsx) : elle se joue dans LE
  lecteur ; sinon (autre appareil, données du site vidées, plus de 30 jours,
  notes d'avant 2.101.615) « 🎤 Message vocal · 0:12 — envoyé » +
  `PHRASE_VOCAL_AILLEURS` (« À réécouter sur l'appareil qui l'a envoyée, ou
  sur le téléphone BMI »), plus de « ↻ Réessayer ». Ne pas reproposer une
  récupération chez YCloud sans une adresse PROUVÉE. Rien à coller. Banc 70
  (`verifier-whatsapp`, 14, dont Chromium : le geste `garderVocal`, un VRAI F5,
  la ligne qui rejoue, un autre appareil, une copie de 31 jours), éprouvé
  (copie retirée du geste, limite des 30 jours retirée, chargement serveur
  remis) ; cinq contrôles RETOURNÉS. Chapitre 20 à jour.
  **🎤 LES NOTES VOCALES ENVOYÉES, GARDÉES 30 JOURS POUR TOUTE L'ÉQUIPE**
  (21/10/2026, « si un utilisateur envoie un vocal… le renvoyer à toute
  l'équipe ? » → « Dans supabase, sa peut être 10 jours ? » → **« AVEC
  l'espace de fichiers privé de Supabase, il faut lancer pour 30 jours »**).
  Il rouvre LUI-MÊME la décision du 20/09, pour ces notes seulement. Règle pure
  **`lib/vocauxStockes.js`** (sans import), gestes **`api/_vocauxStockes.js`**.
  - **L'espace « vocaux-wa »** (`supabase/vocaux-1-espace.sql`) : PRIVÉ, 3 Mo,
    sons seulement, AUCUNE règle pour les appareils — seul le serveur (clé de
    service) y range et y lit ; l'application ne touche jamais `storage`.
    **Collé par Timo le 21/10/2026 (`true | true | true`)** : l'espace existe,
    il est privé, aucune règle ne l'ouvre.
  - **Rangée APRÈS l'accord de WhatsApp** (`rangerVocal`, api/whatsapp.js) :
    seulement une note ENREGISTRÉE au micro (`micro: true`, posé par
    src/enregistreurVocal.js — Ogg, et le MP4 d'un iPhone ; jamais un son
    choisi) ; chemin `AAAA-MM-JJ/<clé 8 chiffres>_<hasard>.ext`, rendu à
    l'écran (`vocal_stocke`) et gardé sur la ligne (`wa_media.stocke`,
    `mediaEnvoye(piece, r.stocke)`). Un rangement refusé ne touche pas l'envoi.
  - **L'écoute** (`MediaWa`) : la copie de l'appareil d'abord ; sinon, une
    note rangée de moins de 30 jours se charge par `api/whatsapp-media.js`,
    qui revérifie LE MUR (`peutVoirConversation` : conversation confiée,
    comptable) puis `critiqueEcouteVocal` (le chemin doit porter la clé de LA
    conversation de la ligne, 30 jours) avant de lire l'espace. Au-delà :
    « Effacée 30 jours après son envoi… » (`PHRASE_VOCAL_EFFACE`).
  - **L'effacement** : la tournée de 7 h (`purgerVocauxStockes`) retire les
    dossiers-jours de plus de 30 jours ; un espace absent ne la fait pas tomber.
  - ⚠ Les notes envoyées AVANT le 21/10/2026 ne remontent pas. Place estimée :
    30 notes de 30 s par jour ≈ 50 à 70 Mo en permanence, sur le quota de
    fichiers (1 Go offert), pas sur les 500 Mo de la base.
  - Banc 72 (`verifier-whatsapp`, 23, l'envoi, l'écoute et l'effacement JOUÉS,
    un collègue dans Chromium), éprouvé (le micro ignoré, le 30e jour effacé,
    l'écoute sans contrôle du chemin, l'écran sans limite des 30 jours) ;
    quatre contrôles RETOURNÉS (sections 70, ㊺, 68). Banc SQL `tester-vocaux`
    (15). Chapitre 20 à jour.

### 🗑 SUPPRIMER UNE CONVERSATION WHATSAPP PAR UN APPUI LONG (05/10/2026, « 1 corbeille, 2 oui, lance »)
- Timo : « possibilité de supprimer les discussions dans WhatsApp de l'app BMI
  par un appui long… seul l'admin principal ». Décrit avant de construire,
  deux questions → **corbeille 30 jours** (pas un effacement direct) et **le
  SQL qui ferme la porte côté base**.
- **Le geste** : 📲 WhatsApp, garder le doigt ou le clic **½ s** sur une ligne
  de la liste — hook commun **`useAppuiLong`** (components/ui.jsx : un doigt
  qui bouge fait défiler, un clic court reste un clic, le clic qui suit
  l'appui est AVALÉ, vibration), posé sur `LigneWa` **seulement pour
  l'administrateur PRINCIPAL** (`supprimer` n'est passé qu'à lui ; chez les
  autres la ligne est inchangée). `supprimerConversation` revérifie
  `refuserSaufAdminPrincipal` EN PREMIER, relit les lignes FRAÎCHES, une
  confirmation nomme le client et le nombre de messages et dit : corbeille
  30 jours, le téléphone BMI et le client gardent leur copie, un client qui
  réécrit recommence au support. Journal : qui, quelle conversation, combien
  de messages — jamais le contenu.
- **La corbeille** (lib/corbeille.js, famille `conversation_wa`, clé
  `corbeille_conversation_wa`) : chaque ligne de la conversation (messages ET
  fiche légère, canaux écrits en toutes lettres — ce fichier n'importe rien)
  reçoit `supprime_le` / `supprime_par` (`mettreConversationALaCorbeille`) ;
  séparées au chargement, refusionnées à l'écriture ; ⚙ Paramètres → 🗑 en
  montre **une entrée par conversation** (nom, numéro, nombre de messages),
  ♻ Restaurer / Supprimer définitivement / purge à 30 jours comme les autres.
  ⚠ **Une fiche légère VIVANTE l'emporte sur sa copie marquée** à la fusion :
  quand le client réécrit, le serveur la repose sans marque.
- ⚠⚠ **LE SERVEUR LIT LA TABLE BRUTE** : `estMessageWa` / `estEnteteWa`
  écartent une ligne marquée (`estALaCorbeille`), et les trois fonctions
  (`whatsapp-entrant`, `whatsapp`, `whatsapp-media`) passent par
  `filDeLaConversation` — sinon le client qui réécrit retrouvait l'ancien
  propriétaire, la fenêtre et la mémoire de l'assistant. ⚠ Les FILETS des
  tournées (relance du 8e jour, avis, entretien, anniversaire) comptent
  TOUJOURS les lignes marquées (ils lisent le canal à la main) : une
  conversation supprimée ne fait pas repartir un message déjà envoyé.
  ⚠ Ce qui se perd, et c'est dit : les coches ✓✓ de la ligne d'une vente ou
  d'une dette (elles se lisent dans ces messages).
- ⚠ **LE COUPLE : `securite-36`** (reprend `securite-30` en entier, donc
  `-29`/`-28`/`-27` ; **le SEUL à coller**) : effacer une ligne WhatsApp, POSER
  la marque, la RETIRER d'un message = **le principal seul** (déclencheur
  `messages_regles_corbeille_wa`, upsert relu, jeton de service libre) ; la
  fiche légère peut revivre sans lui ; `wa_proprietaire` ignore les lignes
  marquées. La messagerie interne n'est jamais examinée. Avant lui, la base
  laissait tout employé effacer ou marquer (seul l'écran gardait le geste).
  Banc SQL (`tester-conversations`, 86) : le trou AVANT, les refus APRÈS
  (vendeur, autre administrateur, upsert, ligne née marquée), le principal
  qui passe, la conversation qui revient au support ; éprouvé en remettant
  deux fautes. ⚠ **Le jeton du banc porte `role: authenticated`** : sans lui
  `jeton_de_service()` le prenait pour le serveur et des « refus » passaient
  pour vrais. **Collé par Timo le 05/10/2026 (`true | true | true | true`).**
  ⚠ Effet à la prochaine reconnexion de chacun.
- Banc ㊽ (`verifier-whatsapp`, 12) et Chromium (`verifier-onglets-deplacables`,
  +5, souris et doigt), éprouvés (fiche vivante écrasée, serveur qui compte la
  corbeille, garde du principal retirée, clic non avalé). Chapitres 20 et 23.

### 🧾 UNE LIGNE AUTOMATIQUE (REÇU, BON, ACCÈS…) PART MÊME SI LA CONVERSATION EST CONFIÉE À QUELQU'UN D'AUTRE (27/10/2026)
- Capture Timo, BMI DEMAKPOE : « 11 opération(s) n'arrivent pas à partir…
  new row violates row-level security policy "wa_conversations_visibles"
  for table "messages" » → « Oui, confirme — fais la correction ».
- ⚠⚠ **LE TROU** : `securite-28` à `-30` réservent une conversation CONFIÉE
  (🔁 Confier) à son propriétaire et à l'administrateur — voulu pour une
  RÉPONSE tapée à la main. Mais la même barrière bloquait AUSSI les lignes
  AUTOMATIQUES que l'application pose toute seule après un geste d'argent
  sans rapport avec la conversation : le reçu WhatsApp d'une vente au
  comptoir, un bon de reprise, la ligne « accès envoyés »… N'IMPORTE QUEL
  employé peut légitimement vendre à un client dont la conversation est
  confiée à un collègue (un commercial, par exemple) — l'application ne fait
  qu'ANNONCER ce qui vient de se passer, elle ne répond pas à la place de
  personne. Le serveur refusait pourtant cette annonce, et **tout le lot
  restait coincé derrière** (les ventes, elles, étaient déjà enregistrées
  séparément : rien d'autre que la ligne « reçu envoyé » n'était en jeu).
- **`securite-41`** ajoute UNE clause à `wa_conversations_visibles` : une
  ligne que l'employé vient de poser LUI-MÊME (`de_id` = lui, posé par
  `nouveauMessage(profile, …)`) ET qui porte `wa_modele` (un modèle Meta
  approuvé, posé par `messagesAvecLigneEnvoi`) ou `wa_acces` (posé par
  `messagesAvecLigneAcces`) passe, même si la conversation est confiée à
  quelqu'un d'autre. ⚠ **Une RÉPONSE tapée à la main ne porte JAMAIS l'un ou
  l'autre** (`repondreWhatsApp`/`screens/Whatsapp.jsx`) : elle reste bloquée
  exactement comme avant — seule une annonce automatique, jamais du texte
  libre, profite du passage. ⚠ **`de_id = wa_moi()`** empêche qu'on se fasse
  passer pour un collègue (un `de_id` falsifié reste bloqué). ⚠ Ça n'ouvre
  AUCUNE lecture de plus sur le RESTE de la conversation confiée : l'écran
  continue de la griser, comme avant — ça laisse seulement PARTIR l'annonce.
- **Rien dans l'application n'a changé** : les fonctions `messagesAvecLigneEnvoi`
  / `messagesAvecLigneAcces` ne réclamaient déjà aucune propriété (sauf
  `donnerAuSender` sur une conversation libre) — c'est uniquement la règle du
  serveur qui était trop stricte.
- ⚠ **LE COUPLE : `securite-41`** reprend `securite-36` EN ENTIER (donc `-30`,
  `-29`, `-28`, `-27`) : c'est le SEUL à coller. `wa_role`, `wa_moi`,
  `wa_proprietaire` et le déclencheur de la corbeille sont identiques, mot
  pour mot ; la politique de lecture gagne une clause.
- ⚠⚠ **LE PIÈGE DU BANC, TROUVÉ EN LE CONSTRUISANT** : `with d as (insert …
  returning 1) select … from d` — la forme utilisée depuis `securite-36`
  pour prouver un refus — **ne déclenche pas de façon fiable** la politique
  de SELECT restrictive sur un INSERT quand rien n'est refusé QUE par elle
  (sans déclencheur qui lève une exception) : mesuré, elle laissait passer
  ce qu'un `insert … returning` DIRECT refusait bien. Pire : même en DIRECT,
  `returning 1` (une CONSTANTE) laissait aussi passer — seul `returning id`
  (une vraie COLONNE, ce que PostgREST redemande toujours en production)
  déclenche la vérification. **Le banc mesure, il ne présume pas** : un
  premier jeu de contrôles pour `securite-41` « passait » sans rien prouver,
  et ça ne se voyait qu'en reproduisant le VRAI refus de Timo avant de
  corriger — ce qui a été fait. `scripts/tester-conversations-sql.sh`
  (section 10) écrit désormais `begin; insert … returning id; rollback;` à la
  main pour ce genre de preuve, et porte la leçon en commentaire à côté de
  `$TOUCHE` pour que personne n'y retombe.
- Banc `tester-conversations`
  (98 contrôles, section 10 : le trou reproduit, la correction, la réponse
  manuelle toujours bloquée, le `de_id` falsifié toujours bloqué, la
  messagerie interne et la formation intactes, un second passage sans
  danger), éprouvé.
  **Collé par Timo le 27/10/2026 (`true | true | true | true | true`)** : les
  11 opérations de BMI DEMAKPOE partent au prochain F5.

### 📲 LA LISTE COMME WHATSAPP SUR TÉLÉPHONE ET SUR WINDOWS (09/10/2026, « a1 b1 c1 d2, lance »)
- Quatre captures de Timo (WhatsApp mobile / Windows / app BMI) : « présenter
  le WhatsApp app BMI comme WhatsApp se présente ». **Affichage seul** : qui
  voit quoi, la fenêtre de 24 h, Confier, Nommer, l'appui long, l'envoi —
  rien n'a bougé (`lib/whatsappConversations.js` intact).
- **Ligne** (`LigneWa`) : rond d'initiales (`initiales`, `Avatar` — 🔒 grisée),
  nom en gras + heure à droite (`heureListe` : HH:MM / « Hier » / date ; verte
  si non lu), **« d2 » le numéro SOUS le nom** (`NomConversation sansNumero`),
  aperçu du dernier message (`apercuDernier` : le TEXTE RANGÉ, jamais
  recomposé — une ligne privée reste neutre) avec ses coches, pastille verte
  du nombre de non lus. **« a1 » : vert WhatsApp sur CET écran seulement**
  (#008069, #25d366, fond du fil #efeae2, bulles #d9fdd3) — le reste de
  l'application garde le bleu / violet de l'espace.
- **« b1 »** : filtres **Toutes · Non lues · 👨‍💼 Attendent un conseiller**
  (`data-filtre`), une seule liste rangée par DERNIER MESSAGE ; le bloc
  « 🔴 Nouveaux messages » de 📲 WhatsApp est RETIRÉ (💬 Messages le garde).
  Les non lues passent par `toujoursVisibles` de `HistoriqueArchive` : JAMAIS
  archivées. **« 📁 Archivées (N) » en HAUT** (`archivesEnHaut`, `sansCadre` —
  nouvelles props, le comportement d'office des autres écrans ne change pas).
- **« c1 »** : « Support / confiée à … » et la fenêtre quittent la ligne pour
  l'EN-TÊTE du fil ; seule « Attend un conseiller » reste sur la ligne.
- **Ordinateur** : deux volets (`lg:grid-cols-[380px_1fr]`, hauteur de
  l'écran). **Téléphone** : la liste plein écran, la conversation plein écran
  (`fixed inset-0`, ⚠ `lg:relative` — `lg:static` est banni par le banc des
  colonnes figées), flèche ← pour revenir. Bulles : client à gauche, BMI à
  droite (nom du collègue, heure, coches), assistant 🤖, système centré.
- ⚠ Pièges du banc rencontrés : `accept="image/*"` ouvre un faux commentaire
  pour les contrôles textuels (pas de commentaire JSX `{/* */}` après) ; aucun
  `.slice(0, N)` dans Whatsapp.jsx. Banc `verifier-whatsapp` (876), trois
  contrôles RETOURNÉS (archives, « Nouveaux messages », numéro), regardé dans
  Chromium (PC, téléphone liste et fil). Rien à coller. Chapitre 20 à jour.
- ⚠⚠ **LA LISTE DÉBORDAIT SUR TÉLÉPHONE** (captures Timo, 13/10/2026 : la
  page entière rétrécie, texte minuscule) : la liste est un TABLEAU
  (`HistoriqueArchive`) et un tableau ordinaire prend la largeur de son plus
  long contenu — l'aperçu `truncate` ne se coupait jamais, la ligne courait
  sur ~1 900 px. `classeTable="w-full table-fixed"` (Whatsapp.jsx). MESURÉ
  dans Chromium à 390 px avec un très long message (`htmlListeLongue`) et un
  TÉMOIN sans `table-fixed` qui déborde (`verifier-whatsapp`, +4). ⚠ Le
  « regardé dans Chromium » du 09/10 n'avait que des aperçus COURTS : une
  donnée d'essai trop gentille ne voit pas le défaut.

### 👤 LE PROFIL D'UN CONTACT ET 📇 LES CONTACTS GOOGLE DE BMI (09/10/2026, « a1, b2, c1 plus tard »)
- Capture Timo (fil de DJEDJE) : « faire afficher le profil quand on clique
  sur le nom… permettre d'enregistrer le contact sur le mail de BMI
  bmitogo.info@gmail.com… masquer le numéro aux autres utilisateurs sauf les
  administrateurs ». Trois choix : **a1** (fiche courte), **b2** (directement
  dans le compte Google), **c1 (numéro masqué dans 📲 WhatsApp) — « laisse
  pour le moment, on le fera prochainement » : PAS CONSTRUIT.** Rappel dit à
  Timo : c1 cacherait à l'écran sans protéger (le numéro descend avec les
  messages), et le numéro reste visible dans 💰 Ventes, 📋 Clients, 📋 Dettes.
- **a1** : un clic sur le nom en haut du fil (`data-ouvrir-profil`) ouvre
  `ProfilWa` PAR-DESSUS le fil (Whatsapp.jsx, `data-profil-contact`, ← pour
  revenir, se referme au changement de conversation) : nom et son origine,
  numéro, compte BMI (`comptesAvecCeNumero`, le mur), confiée à / support,
  écrit depuis, dernier message, nombre de messages, fenêtre de 24 h. **Les
  gestes de l'administrateur y ont DÉMÉNAGÉ** (✏️ Nommer, 🔓 Rendre à tous,
  🔁 Confier) : l'en-tête du fil n'a plus de boutons.
- **b2** : « 📇 Enregistrer dans les contacts BMI » (administrateur,
  `peutEnregistrerContact`, revérifié DANS le geste et par le serveur ; nom
  relu dans une question) → `enregistrerContactGoogle` (src/whatsapp.js, UN
  chemin) → **`api/_contactGoogle.js`, appelé par `api/whatsapp.js`**
  (`action: "contact_google"`) : refuse un compte de formation et une
  conversation inconnue ou à la corbeille, échange le jeton de renouvellement
  contre un accès (oauth2.googleapis.com), **CHERCHE le numéro d'abord**
  (People API `searchContacts`, recherche à vide pour réchauffer, puis
  international puis 8 chiffres) — trouvé : « déjà là », rien de créé —,
  sinon `people:createContact` (nom, `+228…`, note « Client WhatsApp BMI —
  enregistré par … »). Règle pure **`lib/contactGoogle.js`** (sans import).
  La trace `wa_contact_google = { nom, par, le, deja }` vit sur la **fiche
  légère**, posée APRÈS le oui de Google ; `construireEntete` la GARDE à
  chaque réécriture (webhook, tournées, gestes). ⚠ Trois variables Vercel,
  **jamais VITE_** : `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
  `GOOGLE_REFRESH_TOKEN` (obtenu une fois avec la permission « contacts » en
  se connectant à bmitogo.info) ; sans elles → 503, « pas encore réglé ». ⚠
  L'application Google doit être **publiée « en production »** : en « test »,
  Google fait expirer le jeton au bout de 7 jours. ⚠ La recherche par numéro
  n'a pas pu être éprouvée sur le vrai Google d'ici : si elle échoue, on crée
  quand même (le journal Vercel le dit). Rien à coller dans Supabase.
  **EN SERVICE depuis le 09/10/2026** : projet Google « CONTACT BMI »
  (contact-bmi), application « BMI contact » publiée en production (non
  vérifiée par Google — avertissement à l'autorisation, plafond 100 comptes,
  sans gêne pour nous), jeton obtenu par l'OAuth Playground avec les
  identifiants de BMI, trois variables posées par Timo, premier contact
  enregistré (« C'est bon »). ⚠ Le code secret d'origine a été lu sur une
  capture : conseillé à Timo d'en créer un nouveau et de désactiver l'ancien
  (le jeton reste valable). Piège vu : un secret copié par double-clic
  s'arrête au tiret (« GOCSPX- ») → 401 ; un code d'autorisation réutilisé
  → 400. Si Google retire un jour l'accès, le bouton dit « Google a refusé
  l'accès » : refaire le Playground, recoller `GOOGLE_REFRESH_TOKEN`.
- **📇 OUVERT À TOUT LE PERSONNEL QUI A 📲 WHATSAPP (09/10/2026, « ouvre
  l'enregistrement pour tous les utilisateurs, vu qu'ils voient encore les
  numéros »)** — RETOURNE « l'administrateur seul » : `peutEnregistrerContact`
  = `aAccesWhatsapp` (importée de lib/whatsappConversations.js, jamais
  recopiée ; donc jamais un client ni le comptable) + compte actif. Le
  serveur refuse en plus une conversation CONFIÉE à un collègue
  (`peutVoirConversation` sur le propriétaire du fil). ✏️ Nommer, 🔁 Confier,
  🔓 Rendre à tous restent à l'administrateur. ⚠ Le jour de « c1 » (numéro
  masqué), cette règle est à reprendre. Banc 51 (+1, deux RETOURNÉS),
  éprouvé sur l'ancien code : trois contrôles tombent. Chapitre 20 à jour.
- ⚠⚠ **DOUZE FONCTIONS SERVEUR AU PLUS** : la première version
  (`api/contact-google.js`, une 13e fonction) a fait REFUSER l'envoi en
  production par Vercel (offre Hobby = 12). Tout nouveau geste serveur passe
  par une fonction EXISTANTE (module `api/_…js`, le « _ » n'en fait pas une
  fonction) ; le banc compte les fichiers de `api/` sans « _ ».
- Banc 51 (`verifier-whatsapp`, 16), éprouvé (bouton pour tous, trace perdue
  à la réécriture, vendeur autorisé) : chacun tombe. Trois contrôles
  RETOURNÉS (sept gestes posent la fiche, « Rendre à tous » et « Nommer » dans
  le profil). Regardé dans Chromium (PC, téléphone). Chapitre 20 à jour.

### 👤 LE NOM D'UNE CONVERSATION WHATSAPP (06/10/2026, « b, lance »)
- Timo : « afficher les noms des contacts de Messenger ? » — le RÉPERTOIRE du
  téléphone BMI n'arrive JAMAIS (ni Meta ni YCloud ne le donnent). Ordre
  (`nomDeConversation`, lib/whatsappConversations.js) : **le nom donné par
  l'administrateur** (« ✏️ Nommer », `wa_nom_donne`), puis **le compte BMI**,
  puis **le nom WhatsApp du client** (`wa_profil`, lu par `lireNomProfil` :
  YCloud `customerProfile.name` ou Meta `contacts[0].profile.name` — forme
  non vérifiée d'ici, le premier vrai message le dira), marqué « (nom
  WhatsApp) », puis le numéro. ⚠ **Le numéro ne disparaît JAMAIS** (Timo,
  le jour même : « afficher aussi le numéro à côté… pas remplacer ») : il suit
  le nom sur la même ligne (`data-numero-conversation`), liste, fil, grisée.
  ⚠ **RETOURNÉ pour la LISTE le 09/10/2026 (« d2 »)** : le numéro passe SOUS
  le nom, en petit ; l'en-tête du fil le garde à côté.
- ⚠ Les deux noms vivent sur la **FICHE LÉGÈRE** (la ligne grisée les montre) :
  toute réécriture de fiche les GARDE (`construireEntete({ entete })`,
  `messagesAvecEntete`, le webhook, les CINQ tournées). « ✏️ Nommer » =
  administrateur (`critiqueNomContact`, dans le geste), sans ligne au fil (la
  conversation ne remonte pas), vide = retiré, journal. La recherche les
  regarde. Rien à coller (un nom n'est qu'un affichage ; tout employé qui écrit
  la fiche pourrait techniquement le changer). Banc ㊾ (14), éprouvé. Ch. 20.
- **📇 LE NOM DES CONTACTS GOOGLE DE BMI PASSE DEVANT LE NOM WHATSAPP** (16/10/2026,
  capture : ADJI EYASSINAM affichée « Contrôle et Énergie (nom WhatsApp) » —
  « pourquoi le nom que la personne s'est donné prévaut sur celui enregistré chez
  nous ? » → « a et b, lance »). Ordre : nom donné → compte BMI → **contacts Google**
  (origine `google`, « nom des contacts Google de BMI ») → nom WhatsApp → numéro.
  **« a »** : le nom tapé dans « 📇 Enregistrer » (ou celui de Google si le numéro y
  était) devient le nom. **« b »** : l'adresse d'arrivée, APRÈS l'écriture du
  message, cherche le numéro chez Google (`chercherNomGoogle`, api/_contactGoogle.js,
  ≈ 8 s) quand la conversation n'a aucun nom de chez nous (`rechercheGoogleAFaire`,
  lib/contactGoogle.js) — **une fois par jour au plus** (`wa_google_cherche_le`, gardé
  par toute réécriture de la fiche) ; un nom trouvé tout seul (`traceContactAuto`,
  `auto`, « 📇 Trouvé tout seul ») se recherche encore, un contact enregistré depuis
  l'écran non ; Google pas réglé ou qui refuse → rien n'est marqué. L'alerte et la
  notification nomment le client par la même règle. ⚠ Le répertoire du téléphone BMI
  n'arrive QUE s'il range ses contacts dans le compte Google de BMI. Une conversation
  d'avant prend son nom au prochain message du client. Rien à coller. Banc ㊾ (+9,
  l'écran RENDU), éprouvé (ordre, date non gardée, marque sans réponse de Google,
  contact manuel recherché). Ch. 20.

### ✋ UNE RELANCE SE CONFIRME AVANT DE PARTIR (25/09/2026)
- Capture Timo, 📋 Dettes : « lorsqu'on appuie sur WhatsApp, il faut qu'on
  confirme d'abord… sinon on peut relancer une personne qu'on ne devrait
  pas ». Depuis que la relance part TOUTE SEULE du numéro BMI, un clic à côté
  ne se rattrapait pas. `relancer` (Dettes) et `relancerDevis` (Tous les
  devis — même risque, étendu le même jour et dit à Timo) posent
  « Relancer X (numéro) ? » AVANT `envoyerModele`, avec le reste à payer ou
  le montant du devis. Banc ⑰ (découpe le corps du geste, éprouvé).
- **Défaut réparé au passage (même capture)** : le NOM figé de 📋 Dettes se
  lisait mêlé au motif sur une ligne sur deux — la rayure `bg-slate-50/60`
  est transparente. `celluleFigee` (ui.jsx) retire la transparence
  (`fondOpaque`) : UNE règle, tous les tableaux à colonne figée.

### 🕓 L'HEURE ÉCRITE EST CELLE DE LOMÉ, JAMAIS CELLE DE L'APPAREIL (25/09/2026)
- Capture Timo, 💰 Ventes : BMID-2026-0025 à 18:44 AVANT 0026 (16:47) et 0027
  (17:26). Soupçon d'un numéro repris : faux (pas de suppression, et la règle
  est « plus grand + 1 »). **Le journal disait 16:44** : le téléphone d'ANGELE
  était réglé à +2 h. La DATE venait déjà de l'heure universelle (`today`),
  l'HEURE venait de l'horloge locale (`toTimeString`) — deux sources.
- Depuis : **`heureCourte()` (core.js) = l'heure de Lomé (GMT+0, sans heure
  d'été)**, même source que `today()`, et les 12 endroits qui horodataient une
  ligne (ventes, versements, réservations, commandes, devis, transferts) y
  passent. Le banc EXERCE la fonction sous un fuseau à +2 h et interdit
  `toTimeString` / `getHours` dans ces fichiers (éprouvé : il tombe).
- ⚠ Les lignes déjà écrites gardent leur heure décalée. Régler quand même
  l'appareil : le reste du téléphone (WhatsApp, rappels) garde sa fausse heure.

### 🕓 L'HEURE DU SERVEUR, JAMAIS CELLE DE L'APPAREIL (14/10/2026, « oui lance avec l'avertissement »)
- Capture Timo (ventes de SEVERIN et ERIC) : « ces ventes ont considéré
  l'horloge de l'ordinateur… l'application doit utiliser l'heure du serveur ».
  `today()` / `heureCourte()` lisaient l'horloge de l'APPAREIL (en GMT) : un PC
  réglé sur le mauvais fuseau mais qui AFFICHE la bonne heure a, pour le
  monde, une heure d'avance — vente à la mauvaise heure, voire au lendemain.
- Règle pure **`lib/horloge.js`** (SANS import, lue par le serveur où l'écart
  reste 0) : `maintenant` / `maintenantISO` / `maintenantMs` retirent l'écart ;
  `ecartDepuisReponse` (en-têtes « Date » + « Age » de la réponse, milieu de
  l'aller-retour, +0,5 s ; null si > 10 s) ; < 2 s = 0. **`src/horloge.js`** est
  le SEUL à mesurer : `version.json?horloge=…` (no-store), à l'ouverture, toutes
  les 10 min, au retour du réseau et au réveil ; le dernier écart est gardé
  (`bmi_ecart_horloge`) et RÉAPPLIQUÉ au chargement → juste hors connexion.
  Un appareil jamais mesuré écrit avec sa propre horloge (seul cas).
- `today`, `heureCourte`, `nouveauMessage.ts`, journal, contrats, coches,
  fenêtre de 24 h, périodes, six mois du tableau de bord (désormais en GMT)…
  passent par elle. **Contrôle GÉNÉRAL** : aucun `new Date()` dans src hors
  sync.js, db.js, horloge, et les règles sans import dont le défaut ne sert
  qu'à LIRE (conservation, corbeille, effacementClient, reglement, suiviEnvoi).
  `Date.now()` reste pour les DURÉES (verrou, file) : ce sont des écarts.
- ~~La bande 🕓 au-delà de 5 min~~ — **RETOURNÉ le jour même** (capture Timo :
  « cette bande devient éternelle sur les écrans… enlève-la et pose HEURE
  SERVEUR entre le nom de l'onglet et le bouton Verrouiller. Plus de bande ») :
  **`components/HeureServeur.jsx`** (« 🕓 Heure serveur 16:54 », son propre
  minuteur de 15 s, `heureCourte()`), barre du haut de l'ORDINATEUR seulement ;
  `horlogeAAvertir`, `phraseEcartHorloge`, le seuil et l'écoute de l'écart sont
  RETIRÉS. Le téléphone n'a rien (pas demandé). Ne pas remettre de bande.
- ⚠ Les lignes déjà écrites gardent leur heure (requête de LECTURE donnée à
  Timo pour comparer à l'heure d'arrivée au serveur). Rien à coller. Banc (+9),
  éprouvé (heure brute remise, `new Date()` dans un écran, âge ignoré) ; deux
  contrôles RETOURNÉS (heureCourte exercée dans le module, les imports de
  l'assistant). Mesuré dans Chromium (horloge +1 h → écart −3 599 s).
  Chapitres 24 et 25 à jour.
- ⚠⚠ **L'EN-TÊTE « Age » NE S'AJOUTE JAMAIS** (15/10/2026, deux captures :
  « nous sommes à 12h19, pourquoi les heures sur les reçus sont à 15h ? »). La
  première version faisait `Date + Age` (la règle HTTP d'un cache qui garde la
  date d'origine) ; le relais de Vercel, lui, pose la date d'AUJOURD'HUI dans
  « Date » et dans « Age » le temps qu'il garde version.json (des heures après
  un envoi) : chaque appareil avançait de l'âge du fichier (+3 h 15 ce jour-là).
  `ecartDepuisReponse` ne lit plus `age` ; l'écart gardé change de nom
  (`bmi_ecart_horloge_v2`, l'ancien effacé au chargement) pour que l'écart faux
  ne soit pas réappliqué. ⚠ Non vérifié d'ici (le proxy bloque le site) : déduit
  du sens de l'erreur — une date d'origine aurait mis l'heure en RETARD, jamais
  en avance. Banc (+3, deux RETOURNÉS), éprouvé en remettant l'âge. Chapitre 25.
  Les lignes écrites du 14/10 au 15/10 (2.101.556 → 569, depuis le 14/10 15:39) peuvent porter
  une heure en avance : requête de LECTURE donnée à Timo. **Deux ventes
  remises à leur heure d'arrivée au serveur par un SQL collé par Timo le
  15/10/2026 (`true | true`)** : LDJEMEK SOLAR 13:57 → 10:36 (−3 h 21), MR ALBERT
  15:34 → 11:22 (−4 h 12), journal et lignes WhatsApp de leurs reçus décalés
  d'autant ; payées comptant, aucune dette. Les reçus déjà reçus par les
  clients gardent l'heure fausse. Ne pas relancer ce SQL.
- **🕓 LA BASE DIT L'HEURE À CHAQUE SYNCHRONISATION** (15/10/2026, Timo :
  « pourquoi les synchronisations de chaque 20 s ne peuvent pas lire l'heure
  et attendre 10 min ? » → « oui lance »). La fonction **`heure_serveur()`**
  (`supabase/heure-serveur-1.sql`, `clock_timestamp()` = l'instant de la
  réponse, ne lit aucune table, ouverte à anon et authenticated) est appelée
  par `synchroniser()` (src/sync.js) SANS attendre (`mesurerParLaBase`,
  src/horloge.js) ; `ecartDepuisHeureServeur` (lib/horloge.js) au milieu de
  l'aller-retour. La mesure par version.json devient le SECOURS : elle se tait
  tant que la base a répondu depuis moins de 15 min (`baseRecente`). Fonction
  absente (SQL pas collé) → plus redemandée jusqu'au prochain chargement, le
  fichier prend le relais. ⚠ L'en-tête « Date » de Supabase n'est PAS lu : le
  navigateur le cache pour une autre adresse sauf autorisation, non vérifiable
  d'ici. Banc `tester-heure` (7, éprouvé avec now()), `verifier-cloisonnement`
  (+5, éprouvé). **Collé par Timo le 15/10/2026 (`true | true`).** Chapitre 24.
- **Les lignes déjà écrites (14/10/2026)** : le PC de TIMO (L530) avait
  **11 h 38 de retard** le 14/10 de 10:39 à 11:16 (écrit « 13/10 23:01 à
  23:38 »). Les deux ventes MR SEVERIN et MR ERIC (faites APRÈS la clôture)
  ont été remises au 14/10 11:05 / 11:08 par un SQL collé par Timo (reçus
  WhatsApp et journal suivent). **Décision « a » : le reste RESTE au 13** —
  le versement de BMID-2026-0053 (649 700 F → DG), la dépense KLOMEGAN de
  30 000 F et la clôture du 13 (110 200 F, écart 0) forment un ensemble juste
  (comptage fait APRÈS eux) ; les heures du journal et des messages restent
  décalées. Ne pas y revenir.

### 🏠 LE LOYER D'UN LOCAL LOUÉ (25/09/2026)
- Timo : « un onglet où on renseigne le loyer de chaque boutique, pour gérant
  et administrateur ? » → **pas d'onglet** : un cadre en haut de 📤 Dépenses
  (le gérant n'a pas ⚙ Paramètres). Ses trois décisions : **(1) la fiche =
  l'administrateur SEUL** ; **(2) une CASE « Ce local est loué » sur la fiche
  de CRÉATION** d'une boutique ou d'un magasin, qui fait apparaître montant,
  échéance, propriétaire, son numéro, début du bail, caution, autres infos
  (`ChampsLoyer`, Parametres.jsx, écrit UNE fois — aussi derrière le bouton
  « 🏠 Loyer » de chaque boutique) ; **(3) AUCUN rappel dans la tournée de
  7 h** — ne pas l'ajouter sans lui.
- Règle pure `lib/loyer.js` (sans import). La fiche vit sur la boutique
  (champ `loyer`) — **rien à coller** : le serveur réserve déjà toute
  modification d'une boutique à l'administrateur (`boutiques_regles_roles`).
  ⚠ Elle descend sur chaque appareil de la boutique (comme toute la fiche) ;
  l'écran ne l'affiche qu'au gérant et à l'administrateur.
- **L'état du mois se LIT dans les dépenses « Loyer »**, rien n'est coché à
  la main : payé / en attente du DG / à payer avant l'échéance / en retard de
  N jours. Une dépense rejetée ne paie rien ; une ancienne dépense « Loyer »
  saisie à la main compte pour le mois de sa date. Le jour 31 tombe au dernier
  jour d'un mois court.
- ~~**« 💵 Payer le loyer de … » ne fait que PRÉ-REMPLIR** le formulaire~~ —
  **RETOURNÉ le 09/10/2026** (voir « le geste va jusqu'au bout » plus bas) ;
  la dépense passe par `construireDepenseSaisie` (validation du DG, « Payé
  avec », tiroir, clôture). Elle porte `loyer_mois` et **`loyer_boutique`** —
  **c'est le LOCAL qui compte, pas la caisse qui a payé** (la caisse
  d'APESSITO peut payer le loyer de DEMAKPOE). **Jamais deux fois** :
  revérifié DANS le geste (`critiquePaiementLoyer`).
- Banc `verifier-cloisonnement` (20 contrôles), éprouvé en retirant la
  revérification, le filtre des rejetées et le cadre réservé : chacun tombe.
  Un contrôle RETOURNÉ (le rattachement au chantier part de `depenseLoyer`).
- ⚠⚠ **« POURQUOI 85 000 EN RETARD ? »** (capture Timo, le jour même : loyer
  90 000, cadre à 85 000) : une dépense de 5 000 F était tombée en « Loyer »
  parce que **le formulaire de 📤 Dépenses proposait « Loyer » d'office** (la
  première de `CATEGORIES`). Décision « les 2 » : **(1) aucune catégorie
  d'office** — « — Choisir — », refus DANS le geste tant qu'on n'a pas
  choisi (un clic de plus par dépense, dit avant) ; **(2) le cadre DIT ce
  qu'il a compté** (`data-loyer-compte` : montant, date, qui l'a saisi, en
  attente du DG) et la porte de sortie (supprimer puis ressaisir). Éprouvé en
  remettant la catégorie d'office et en retirant le refus : chacun tombe.

### 📅 LE LOYER : DERNIER MOIS PAYÉ, ARRIÉRÉS, PLUSIEURS MOIS OU D'AVANCE (25/09/2026)
- Timo : « dans la fiche loyer, ajouter une ligne de dernier mois payé, pour
  mieux suivre les arriérés » puis « ça me convient, mais aussi… payer tous les
  mois en même temps ou avec prépaiement ».
- **« Dernier mois payé »** sur la fiche (champ calendrier, `dernier_mois_paye`,
  admin via ⚙ Paramètres) : les loyers d'AVANT l'application n'étant pas des
  dépenses, c'est lui qui dit où on en est. **On compte à partir du mois
  suivant** ; sans rien de déclaré ni début de bail, rien n'est réclamé avant
  le mois en cours (l'ancienne règle). Ensuite **ça avance tout seul** : le
  dernier mois payé = le dernier mois d'une suite sans trou de mois soldés.
- **Arriérés** (`etatLoyer` : `dus`, `reste`, `moisEnRetard`, `joursRetard`
  depuis l'échéance du plus ANCIEN) ; un acompte ne solde pas un mois ; un
  mois en attente du DG n'est ni dû ni repayable ; **payé d'avance** se lit
  (`avance`) et les mois à venir déjà pris (`futursPris`) ne se repaient pas.
- **« 💵 Payer le loyer »** propose : le mois le plus ANCIEN, tous les mois
  dus, ou un nombre de mois d'avance (1 à 24). **UNE dépense par versement au
  propriétaire**, qui porte la LISTE de ses mois (`loyer_mois` : une chaîne
  pour un mois, un tableau pour plusieurs) ; son montant remplit les mois
  DANS L'ORDRE. Revérifié DANS le geste.
- ⚠⚠ **LE GESTE VA JUSQU'AU BOUT** (09/10/2026, capture Timo : « le loyer est
  ornemental… on choisit et rien ne se passe… pas de caisse à débiter, pas de
  validation » → « b, lance ») : le formulaire pré-rempli passait inaperçu.
  Après « Que payez-vous ? » : **le moyen** (`demanderMoyenPaiement`), **« Payé
  avec »** (`optionsPayeAvec`, la boutique regardée en tête, fonds de caisse
  si `fondsProposable` pour CE montant), puis la confirmation et
  l'enregistrement par **`enregistrerDepense`** — la MÊME fonction que le
  bouton « Enregistrer la dépense » (`ajouter` l'appelle), donc validation du
  DG, limite du tiroir, `critiquePaiementLoyer` revérifié. Le formulaire n'est
  plus touché ; le montant et la description ne se corrigent plus avant
  (le prix de « b », dit à Timo). Banc Chromium `verifier-ecran-loyer` (14),
  éprouvé sur l'ancien geste : il tombe. Cinq contrôles de
  `verifier-cloisonnement` RETOURNÉS. Chapitre 17 et guide du gérant à jour.
- **👤 « LA CAISSE DU DG »** (09/10/2026, capture Timo : « pourquoi on ne dit
  pas caisse du DG ? » → « oui lance… juste dire que la caisse du DG est
  insuffisante… pas montrer le solde ») : le choix « De l'argent remis par le
  DG » (nom du 12/09, d'avant la pastille 👤 DG) s'appelle **« La caisse du
  DG »** (`PAYE_AVEC`, validationDepenses.js ; code `dg` inchangé, rien à
  migrer). Dans une phrase, `libellePayeAvecDansPhrase` ne baisse que la
  première lettre (« la caisse du DG »). La confirmation de TOUTE dépense
  payée par elle (formulaire et loyer, `enregistrerDepense`) dit **« La caisse
  du DG est insuffisante »** quand elle ne couvre pas le montant
  (`caisseDgNeSuffitPas` : `compteExploitant`, boutiques réelles), **jamais
  son solde**, et que le manque sera un apport du DG ; réel seulement. Banc
  `verifier-ecran-loyer` (+4, éprouvé : toujours / jamais affichée). Chapitres
  17 et 22, guide du gérant à jour.

### ⏳ LE LOYER SE PAIE À TERME ÉCHU (01/11/2026)
- Capture Timo (cadre 🏠 Loyer, août à octobre payés, « novembre 2026 : 90 000 F
  à payer avant le 05/11/2026 ») : « c'est au plus tard en décembre que je
  devrais payer pour novembre… c'est un post-paiement pour les loyers, même
  réglé dans toute l'app ». **Le loyer d'un mois est dû le jour réglé du mois
  SUIVANT** : `echeanceDuMois` (lib/loyer.js, `LOYER_A_TERME_ECHU`) — UNE règle,
  lue par « à payer avant », « en retard », « arriérés ». Le cadre annonce le
  plus ANCIEN mois à régler (`prochain`, puis `suivant`) ; en retard, le montant
  EN RETARD seul (`resteEnRetard`), le total avec le mois en cours entre
  parenthèses. ⚙ Paramètres : « Payé le … du mois suivant (terme échu) » ; le
  cadre dit « payé à terme échu, le 5 du mois suivant ». Pour TOUS les locaux.
  Rien à coller. Banc (+3, cinq RETOURNÉS), éprouvé (règle ramenée au même
  mois : cinq tombent). Chapitre 17 à jour.

### 📲 LE LOYER QUI ATTEND LE PROPRIÉTAIRE — `loyer_disponible` (10/10/2026, « A a, B b après validation du paiement, C a »)
- Timo : « modèle Meta pour demander au bailleur de passer chercher l'argent
  du loyer disponible chez le ou la gérante ». Modèle **`loyer_disponible`**
  (UTILITY, 6 trous : propriétaire, montant, mois en clair — `moisEnClair`,
  lib/loyer.js —, **« B b » le NOM de celui qui clique**, boutique, téléphone
  de la boutique sinon le numéro BMI ; `TEXTE_LOYER_DISPONIBLE` /
  `envoiLoyerDisponible`, le texte proposé et accepté).
- **« A a »** : bouton « 📲 Prévenir le propriétaire » sous le cadre 🏠 Loyer de
  📤 Dépenses, une QUESTION, puis le numéro BMI (repli sur l'ouverture WhatsApp
  avec le texte du modèle). Rien ne bouge dans la caisse. **« après validation
  du paiement »** : `dernierLoyerARemettre` — le dernier paiement de CE local
  qui compte (ni en attente du DG, ni rejeté) **et payé en espèces** (Flooz,
  virement : l'argent est déjà chez lui — mon interprétation, dite à Timo).
  **« C a »** : gérant et administrateur, revérifié DANS le geste. Sans numéro
  du propriétaire sur la fiche → dit, rien ne part. ⚠ Le mur = la BOUTIQUE du
  local (`bqLocal.formation`). Ligne dans 📲 WhatsApp (non privée,
  `loyer_depense_id`) → « 📲 prévenu le … par … » sous le bouton.
- **À créer par Timo chez YCloud** (utility, fr). ~4 F. Rien à coller. Bancs
  `verifier-ecran-loyer` (+8, Chromium) et `verifier-whatsapp` (+10), éprouvés
  (attente / Flooz acceptés, rôle non revérifié, espace de qui clique) ; deux
  contrôles RETOURNÉS (trente-trois modèles, modèles à ligne). Chapitre 17.

- **✅ REMIS AU PROPRIÉTAIRE, ET « 📲 LE RAPPELER »** (14/10/2026, capture Timo :
  « le bouton prévenir reste toujours actif même si le propriétaire vient
  récupérer l'argent ? » → « b, lance ») : à côté de « Prévenir », **« ✅ Remis
  au propriétaire »** (gérant + administrateur, `refuserSaufRoles`, dépense
  RELUE) note `loyer_remis = { le, heure, par, par_id }` SUR la dépense de
  loyer (`marquerLoyerRemis`, lib/loyer.js) — rien ne bouge dans la caisse.
  `dernierLoyerARemettre` ne regarde que le DERNIER loyer en espèces : remis,
  plus de bouton (un paiement d'avant ne ressurgit pas) ; le cadre dit « ✅ …
  remis au propriétaire le … par … » (`dernierLoyerRemis`). **« b »** : déjà
  prévenu, le bouton s'appelle **« 📲 Le rappeler »**. Rien à coller (la base
  accepte, `tester-argent` +2). Banc Chromium `verifier-ecran-loyer` (+6),
  éprouvé (remise ignorée, libellé figé). Chapitre 17 à jour.
- **📲 LE RAPPEL A SES PROPRES MOTS — `rappel_loyer_disponible`** (31/10/2026,
  « pour le rappel, il faut un message différent ») : UTILITY, les MÊMES six
  trous dans le même ordre (`TEXTE_RAPPEL_LOYER_DISPONIBLE` : « petit rappel de
  BMI TOGO : le loyer … vous attend toujours »). `envoiLoyerDisponible({ rappel })`
  le choisit quand CE paiement a déjà une ligne `loyer_disponible` ou
  `rappel_loyer_disponible` (relu DANS le geste) ; la question dit « Rappeler à »,
  la mention « 📲 rappelé le … ». Le repli est le texte du rappel. **Créé et
  approuvé par Timo chez YCloud le 31/10/2026** (⚠ le texte n'a pas pu être relu
  d'ici : celui proposé et accepté). Rien à coller. Banc `verifier-whatsapp` (+4,
  éprouvé), deux contrôles RETOURNÉS (cinquante-neuf modèles, modèles à ligne).
  Chapitre 17 à jour.

### ✏️ MODIFIER UNE DÉPENSE (25/09/2026, « catégorie et description seulement · admin principal »)
- **La catégorie et la description, rien d'autre** : le montant, le moyen et
  « Payé avec » portent de l'argent (tiroir, clôture faite, validation du DG) —
  un montant faux se supprime et se ressaisit. **L'administrateur PRINCIPAL
  seul** (bouton ✏️ Modifier sur la ligne, `refuserSaufAdminPrincipal` DANS le
  geste, sur la fiche FRAÎCHE). Règles pures `motifNonModifiable` /
  `critiqueModifDepense` / `modifierDepense` (lib/validationDepenses.js).
- **Ne se modifient pas ici** : versements, fonds de caisse, apports et
  prélèvements du DG, remboursements (`CATEGORIES_HORS_CHARGES`), dépenses
  automatiques (`auto`), rejetées. **La trace** : `modifie_le` /
  `modifie_par` (lus sous la ligne) et le journal dit « catégorie : A → B ».
- **🧾 « Chez le comptable » aussi** (25/09/2026, « a, lance ») : le même
  bouton, par LA même règle (`useModifDepense`, Depenses.jsx, écrite UNE
  fois). **Le comptable reste en lecture seule** (son seul geste : pointer
  « Encaissé / Remis ») ; seul l'administrateur principal voit ✏️. **Décision
  « a » : les lignes automatiques (salaires, commissions, CNSS, avances,
  primes) ne se modifient pas**, ni l'entrée d'un versement (`versement_id`).
- **🏠 Et le CHANTIER rattaché** (07/10/2026, « oui lance… on peut modifier
  que pour les dépenses dont les chantiers ne sont pas réceptionnés ») : case
  « Chantier rattaché » dans ✏️ Modifier (« — Aucun — » le retire).
  `critiqueChangementChantier` (lib/depensesChantier.js), revérifiée DANS le
  geste : l'ANCIEN chantier ne doit être ni réceptionné, ni soldé, ni avoir ses
  techniciens payés ; le NOUVEAU passe par `critiqueRattachement`. Journal
  « chantier : A → B ». Banc (4 contrôles), éprouvé.
- Rien à coller : l'administrateur principal écrit déjà les dépenses.
- Banc (14 contrôles), éprouvé en remettant cinq fautes (le mois déclaré
  ignoré, un mois d'avance repayable, le montant touché, la garde du principal
  retirée, une dépense automatique modifiable) : chacune tombe. Trois
  contrôles RETOURNÉS (uChoix désormais UNE fois, dans `payerLoyer` ; le corps
  de `payerLoyer` ; le format du mois laissé au calendrier). Une condition
  morte retirée (`declare && m <= declare`, jamais atteinte).

### 🔧 LA POSE SEULE : 70 % AVANT DE PROGRAMMER, 30 % AU PV (29/09/2026, option « c »)
- Timo, devant l'article 4 du contrat de pose (« 70 % avant le début des
  travaux… 30 % à la signature du PV… ou dans les 3 jours qui suivent ») :
  « le gérant de la boutique devrait avoir un paiement en attente dans les
  commandes », puis « le gérant aussi pour les 30 %, lance », puis « on ne
  bloque pas le PV, et l'application fait respecter les 3 jours ». Règle pure
  **`lib/poseSeule.js`**, geste écrit UNE fois **`components/encaissementPose.js`**.
- **La dette de pose naît avec son acompte** (`validationDevis.js`) :
  `pose_seule`, `acompte_attendu` = 70 % du total (`acomptePose`),
  `boutique_pose` = la boutique du DEVIS. Toujours dans la caisse TERRAIN
  (🏗 CHANTIER). ~~elle suit la caisse qui encaisse~~ — **RETOURNÉ le
  08/10/2026** : la dette ne bouge plus, tout versement entre dans la caisse
  CHANTIER (§ « 🏗 LA CAISSE CHANTIER »). Un devis corrigé recalcule l'acompte.
- **Les 70 % se voient à DEUX endroits, c'est UNE dette** : 🧾 Commandes de
  la boutique du devis (bloc « 🔧 Poses à encaisser » ; ~~argent dans CETTE
  boutique~~ — depuis le 08/10/2026, dans la caisse 🏗 CHANTIER ; la pastille de l'onglet compte les acomptes attendus, sauf chez
  l'administrateur) et le chantier dans 🏠 Clients installés (le chef sur le
  terrain, caisse TERRAIN). Le premier qui encaisse ferme pour tout le monde.
  Qui : chef de CE chantier, vendeur, **gérant**, resp. commercial, admin
  (`peutEncaisserPose`, revérifié dans le geste, dette relue). Reçu WhatsApp
  du numéro BMI comme tout versement.
- **Programmer l'installation est REFUSÉ tant que les 70 % ne sont pas
  versés** (`critiqueProgrammationPose`, dans le geste, sur la dette fraîche).
- **Le PV n'est PAS bloqué.** Si le solde reste dû **plus de 3 jours après
  `receptionne_le`** (fenêtre jusqu'au 10e jour), la **tournée de 7 h**
  (`rappelerLesSoldesDePose`, api/rappels-du-matin.js) : le modèle
  **`rappel_solde_pose`** au client (UTILITY, 4 trous : nom, date du PV,
  reste, total — **le texte de Timo**, `TEXTE_RAPPEL_SOLDE_POSE`, avec
  « Veuillez » et le lien en clair corrigés ; serveur seul ; il a REMPLACÉ
  `rappel_dette` le 29/09/2026, qui disait « votre achat du » et la date du
  contrat) (rien d'écrit avant l'accord de WhatsApp,
  refusé → retenté le lendemain, marque `rappel_solde_le`) et une
  notification aux administrateurs (une fois, `rappel_solde_admin_le`), même
  si le client n'a pas de numéro ou est bloqué. Jamais la formation.
- **Chez le client, une pose seule validée a SON bloc** (05/10/2026, trouvé en
  préparant la vidéo pour les clients : il lisait « Passez à la boutique (vide)
  pour régler 300 000 F », le bloc d'une vente ordinaire) : `SuiviPoseClient`
  (EspaceClient.jsx) — « 🔧 Validé — votre chantier est créé », l'acompte de
  70 % à la boutique du devis ou au chef d'équipe, le solde de 30 % au PV, et
  « 💰 Où en est votre paiement » lu sur SA dette (`dettePoseDuDevis`,
  lib/poseSeule.js, par le chantier). Banc (5 contrôles, rendu sur la vraie
  validation), éprouvé.
- ⚠ **Les dettes de pose d'AVANT** (sans `acompte_attendu`) : jamais
  bloquées, absentes de 🧾 Commandes ; le rappel des 3 jours vaut pour elles.
  **À faire par Timo : créer `rappel_solde_pose` chez YCloud** (utility,
  fr) ; d'ici l'accord, rien ne part au client (retenté chaque matin dans la
  fenêtre), la notification aux administrateurs part quand même. Rien à
  coller dans Supabase.
- Banc ㊲ (`verifier-whatsapp`, 20 contrôles), éprouvé en remettant cinq
  fautes (le mur, le gérant retiré, le 3e jour compté en retard, le refus de
  programmer retiré, la marque posée sans envoi) : chacune tombe. Contrôles
  RETOURNÉS (le reçu de pose et `heureCourte` dans le geste commun,
  `demanderMoyenPaiement` ×14, les notifications de la tournée).

### 🪟 LA FENÊTRE QUI ACCOMPAGNE UNE OUVERTURE DE WHATSAPP : AVANT, JAMAIS APRÈS (29/09/2026)
- Capture Timo (👥 Utilisateurs, mot de fidélité) : « pourquoi elle vient
  après que le message soit déjà passé ? » — l'application ouvrait WhatsApp
  PUIS expliquait ; on ne lisait l'explication qu'en revenant, message parti.
  Puis : « cherche les autres défauts de ce genre… une seule règle qui
  régisse ces fenêtres » → « **a pour le 6, b pour le reste, lance** ».
- **UNE règle, `ouvrirWhatsAppApresAnnonce`** (lib/core.js, à côté de
  `envoyerWhatsApp`) : l'annonce (`prevenir`, l'`uAlert` de l'écran) est dite
  et ATTENDUE, **puis** WhatsApp s'ouvre, **et plus aucune fenêtre après** au
  sujet de l'ouverture. Le repli de `envoyerModele` y passe (`prevenir`, et
  `annonceRepli` pour ce qu'on veut dire même quand le motif est attendu) ;
  `messageRepli(motif, suite)` finit par « **Appuyez sur OK** : WhatsApp
  s'ouvre… ». Une fenêtre qui raconte ce qui VIENT de se faire sans rien
  ouvrir derrière (« ✅ Reçu envoyé du numéro BMI ») reste juste.
- Réparés : les 8 envois par le numéro BMI (mot de fidélité, identifiants,
  relances de devis et de dette, devis — accès ratés compris, en UNE
  fenêtre —, « ✍️ Écrire ») ; 🏠 Déclarer terminé ; 🏠 Mon espace → Parrainer ;
  👥 création d'un employé (la question d'avant EST l'annonce) ; 💰 **Proforma :
  le PDF d'ABORD** (on arrivait dans WhatsApp sans rien à joindre).
- **Décision « a »** : 🧲 **Ajouter un prospect** est annoncé (il ouvrait
  WhatsApp sans prévenir pendant l'enregistrement). **Décision « b »** :
  🧲 Relancer, 🏠 Envoyer pour signature / Avenant, 🔒 Mes données restent
  **sans fenêtre** — le bouton dit déjà ce qu'il fait. Ne pas y ajouter de
  clic sans sa demande.
- Banc ㊱ (`verifier-whatsapp`) : la VRAIE règle exercée (l'annonce avant
  l'ouverture), aucune phrase « s'est ouvert / vient de s'ouvrir / WhatsApp
  ouvert » dans toute l'application, aucune `uAlert` dans les 3 lignes qui
  suivent une ouverture dans un écran, et chaque endroit réparé. Éprouvé en
  remettant quatre fautes (ordre inversé, fenêtre après l'avenant, proforma
  sans PDF d'abord, prospect ouvert avant l'enregistrement) : chacune tombe.
  Contrôles RETOURNÉS (le repli, les identifiants, le devis, le filleul,
  l'accueil prospect). Rien à coller.

### 🔐 UN ENVOI WHATSAPP NE DIT PLUS « RECONNECTEZ-VOUS » (25/09/2026)
- Capture Timo, 📋 Clients → WhatsApp : « Le message n'est pas parti du numéro
  BMI. Votre session a expiré. Reconnectez-vous ». Les appels au serveur
  (`appelAvecJeton`, src/supabaseClient.js : WhatsApp, notifications) prenaient
  le jeton TEL QUEL — un téléphone resté en veille envoyait un jeton périmé ;
  les écritures, elles, passaient déjà par `assurerSession`. Et la phrase
  violait la règle du 09/09 (« plus jamais déconnectez-vous et reconnectez-vous »).
- Depuis : `assurerSession` AVANT l'appel ; sur un 401, `refreshSession` puis
  UN second essai ; encore refusé → `marquerSessionPerdue` (la fenêtre de
  verrou redemande le mot de passe) et `MOTIF_ECHEC[401]` le dit. Le
  parrainage renouvelle aussi. Banc `verifier-whatsapp` (5 contrôles, éprouvés).
  Rien à coller.

### 🔑 LES IDENTIFIANTS PARTENT DU NUMÉRO BMI DEPUIS LE 22/09/2026 — LE MODÈLE `espace`
- Capture Timo (22/09/2026, création d'un compte administrateur) : **« la
  création d'un compte redirige toujours vers le WhatsApp du téléphone… le
  message ne passe pas par le numéro BMI »**. Le modèle `espace` était
  **approuvé par Meta le matin même** et **volontairement pas branché**
  (décision du 21/09, § suivant) : sa capture le branche.
- **Le texte, écrit par Timo, mot pour mot chez Meta** (catégorie **utility**,
  sa précision) : « Bonjour Mr/Mme {{1}}, BIENVENUE SUR
  https://gestion.bmitogo.com votre espace avec : {{2}} et {{3}} À bientôt !
  BMI TOGO — Les bâtiments modernes et intelligents ». **Trois trous : le
  NOM, l'IDENTIFIANT, le MOT DE PASSE** — `envoiIdentifiants`
  (lib/whatsappModeles.js), le banc mesure l'ordre (éprouvé en inversant
  les deux derniers : deux contrôles tombent).
- ⚠ **C'est le SEUL modèle qui porte un secret.** Le contrôle « aucun trou ne
  s'appelle mot de passe » a été RETOURNÉ, pas supprimé : il vaut pour tous
  les modèles SAUF `espace`, et un second contrôle exige qu'`espace` ne porte
  que ces trois-là. Les modèles de devis et de relance restent sans secret.
  ⚠ Ce que Meta avait refusé le 19/09, c'était un texte qui ÉCRIVAIT
  « identifiant / mot de passe » ; le texte de Timo ne les nomme pas.
- **UN SEUL CHEMIN : `envoyerIdentifiantsDuNumeroBmi`** (src/whatsapp.js),
  pour les six endroits qui créent ou renvoient un compte (👥 Utilisateurs
  client et employé, 🙋 Créer un client et son « Renvoyer », 🧲 Prospects
  « Convertir », 🏠 Clients installés). Il passe par `envoyerModele`, donc
  par le mur, le refus en français et le repli. **Le repli est le texte
  d'avant, mot pour mot** (`texteIdentifiantsClient` /
  `texteIdentifiantsEmploye`, lib/comptesClients.js) : « je veux que les 2
  existent » (21/09) tient toujours — l'ancien texte sert quand le numéro
  BMI ne peut pas envoyer (formation, réseau, refus), et **la phrase de
  l'écran dit lequel des deux chemins a été pris** (`messageIdentifiants`,
  UNE règle pour les six écrans ; formation → rien à dire).
- ⚠ **LE MUR : l'espace du COMPTE CRÉÉ** (`!!user.formation`, `espaceCree`),
  jamais celui de qui clique. Le banc lit chaque appel des quatre écrans et
  l'a éprouvé en remettant `estCompteFormation(db, profile)` : il tombe.
- ⚠ **`premierContact` ne s'applique pas** : c'est CE message qui porte les
  identifiants. La règle `clientDejaContacte` des DEVIS n'a pas bougé : le
  premier DEVIS d'un client non contacté part toujours à la main avec ses
  codes — ⚠ l'envoi d'`espace` ne marque PAS le client comme contacté
  (`info_donnees_le` ne se pose qu'à sa première ouverture). À dire à Timo
  s'il voit un devis partir à la main juste après une création de compte.
- **Aucune trace écrite sur la fiche** (au contraire d'un devis) : écrire
  sur la fiche d'un client existant depuis « Renvoyer » (vendeur) pourrait
  être refusé par `securite-18`. La phrase de l'écran dit ce qui s'est passé.
- **Le parrainage part toujours du téléphone du PARRAIN**, c'est voulu ; le
  banc vérifie que lib/comptesClients.js n'appelle jamais le numéro BMI.
- Coût : ~4 F par compte créé (utility). **Rien à coller dans Supabase.**

### 📎 LE DEVIS PART AVEC SON PDF — `devis_pdf` (17/10/2026, « A a, B a, C a »)
- Timo : « possible d'envoyer un PDF automatiquement comme le message de devis ? »
  puis « une case : cochée → le nouveau modèle, pas cochée → l'ancien ». Le PDF
  est DÉPOSÉ chez YCloud (le chemin du 📎 du 03/10) puis cité dans l'EN-TÊTE
  DOCUMENT du modèle ; rien n'est rangé chez nous.
- Modèle **`devis_pdf`** (UTILITY — soumis en marketing, rangé en utility par Meta —, les trois trous de `devis_disponible`,
  `entete: "document"` — `modeleAvecDocument`, `TEXTE_DEVIS_PDF`,
  lib/whatsappModeles.js ; le jour même, « pour toute question et
  éclaircissement » + le bloc court des contacts — `BLOC_CONTACT_COURT`). `critiqueEnvoiAuto` refuse un modèle à en-tête sans
  fichier (`MOTIF_PDF_MANQUANT`) ; le serveur (api/whatsapp.js) exige un PDF,
  le dépose, pose `composantDocument` (api/_ycloud.js) AVANT le corps.
  ✅ **La forme de l'en-tête est CONFIRMÉE** par un vrai devis le 17/10/2026
  (« le PDF est bien arrivé ») ; un refus revient tel quel, le devis repart sans PDF.
- **« A a »** : la case **« 📎 Joindre le PDF du devis »** (`data-joindre-pdf`,
  `BlocEnvoiDevisClient`, trois volets), ~~DÉCOCHÉE pour chaque devis~~ —
  **RETOURNÉ le 23/10/2026** (capture Timo : « cocher joindre pdf par
  défaut ») : **COCHÉE d'office** pour chaque devis (`useEnvoiDevis`,
  `useState(true)`, recochée après chaque devis ; ✍️ Compléter aussi). Ne pas
  la remettre décochée sans sa demande. **« B a »** : cochée, le
  PDF est essayé APRÈS les accès, SANS repli (`envoyerPdfDuDevis`, Partages.jsx —
  le PDF de `fichierPdfDuDevis`, la fabrique de « 📄 Devis PDF », chargée par
  `import()`) ; s'il ne part pas, `devis_disponible` part avec son repli
  habituel et l'écran dit « 📎 Le PDF n'est pas parti : … »
  (`messageDevisEnvoye(nom, auto, envoye)`). Jamais en formation. **« C a »** :
  la même case dans ✍️ Compléter le devis (`CompleterDevis` → `completerEtEnvoyer`,
  le PDF du devis COMPLÉTÉ). ⚠ **📝 Mes brouillons n'a pas la case** (dit à
  Timo). La ligne du fil : « … 📎 PDF joint ».
- **Créé par Timo chez YCloud le 17/10/2026** (soumis en marketing, fr, en-tête
  Document, le texte avec les contacts), **approuvé le jour même et RECLASSÉ
  UTILITY par Meta** (~4 F au lieu de ~14 F) ; premier PDF reçu. Rien à coller. Banc 55 (`verifier-whatsapp`, 16, la case
  RENDUE), éprouvé (case cochée d'office, modèle ignoré, fichier non exigé,
  repli sur le PDF) ; six contrôles RETOURNÉS (cinquante-trois modèles,
  modèles à ligne, repli, phrase, ce que rend l'envoi, le serveur).
- **📎 META REJETTE LE PDF APRÈS L'ENVOI → LE DEVIS REPART SANS PDF** (capture Timo,
  18/10/2026, MANDA : `devis_pdf` accepté puis ❌ « header: Template does not contain
  title component » — le modèle avait perdu son en-tête Document chez YCloud ; « a »).
  L'écran avait cru le PDF parti : `devis_disponible` n'était pas envoyé, le client ne
  recevait RIEN du devis. Depuis, l'adresse d'arrivée, au ❌ d'une ligne `devis_pdf`
  (`relaisAFaire`, lib/relaisDevisPdf.js), pose la marque `wa_relais_le` AVEC la coche
  puis envoie `devis_disponible` (`api/_relaisDevisPdf.js`, fiche du client relue par
  `.contains`) — UNE fois, jamais un devis de formation / à la corbeille ; la ligne du
  fil (« … message envoyé sans PDF », au nom de l'envoyeur du PDF, sans propriétaire)
  n'est écrite qu'après l'accord de WhatsApp ; un refus n'est pas retenté. ⚠ L'écran
  dit toujours « avec le PDF » (le rejet arrive après). ⚠ Le motif en anglais n'est pas
  traduit (« b » non retenu). À faire par Timo : remettre l'en-tête « Document » du
  modèle chez YCloud. Rien à coller. Banc 62 (10, la vraie fonction sur une base
  jouée), éprouvé (marque ignorée, mur ouvert) ; un contrôle RETOURNÉ (la coche porte
  la marque). Chapitres 11 et 13.
- **📎 LE PDF EST COMPRESSÉ, ET UNE CONNEXION COUPÉE SE DIT EN FRANÇAIS**
  (capture Timo, 18/10/2026, juste après le modèle remis en service : « 📎 Le
  PDF n'est pas parti : Serveur injoignable : Failed to fetch »). Le PDF d'un
  devis pesait **780 Ko** (jsPDF rangeait le logo et le cachet en pixels bruts)
  → ~1 Mo à envoyer depuis le téléphone, coupé en route. **Tous les PDF de
  l'application portent `compress: true`** (src/pdf.js ×6, le partage de
  l'aperçu dans ui.jsx) : **185 Ko**, à l'identique à l'écran (compression sans
  perte). `api/whatsapp.js` a 60 s (vercel.json). « Failed to fetch » ne
  s'affiche plus : `motifReseau` (lib/motifReseau.js, sans import) dit « La
  connexion au serveur a été coupée… », le mot du navigateur part dans la
  console (supabaseClient.js, whatsapp.js). ⚠ **Après une coupure on ne SAIT
  PAS si le PDF est parti** (le serveur a pu l'envoyer) : `envoyerModele` rend
  `reseau`, `envoyerPdfDuDevis` `incertain`, et `lignePdfNonParti`
  (whatsappModeles.js, 📐 et ✍️ Compléter) dit « Le PDF n'est peut-être pas
  parti… regardez le WhatsApp du téléphone BMI » — jamais affirmé. ⚠ Cause
  exacte NON prouvée (journaux Vercel illisibles d'ici) : le poids est la
  piste la plus probable. Rien à coller. Banc 63 (9, le PDF RÉEL mesuré avec un
  TÉMOIN non compressé), éprouvé ; trois contrôles RETOURNÉS. Aucun chapitre
  concerné.


### 📎 LE REÇU ET LA PROFORMA PARTENT AVEC LEUR PDF — `recu_pdf`, `proforma_pdf` (19/10/2026, « Ab, Ba, Cb, textes ok »)
- Timo : « mettre en place les modèles reçu PDF et proforma PDF comme avec le
  devis ». Deux modèles à EN-TÊTE DOCUMENT (le chemin de `devis_pdf`, fichier
  déposé chez YCloud, rien rangé chez nous) : **`recu_pdf`** (UTILITY, 4 trous :
  client, numéro, date, détail — `TEXTE_RECU_PDF`) et **`proforma_pdf`**
  (MARKETING, 5 trous : client, numéro, date, montant, fin — `TEXTE_PROFORMA_PDF`),
  textes acceptés tels quels.
- **« A b »** : les reçus qui partent à l'encaissement — vente (crédit compris :
  le reçu de SA dette, son numéro, `numeroDuRecuDeVente`, core.js), versement
  d'une dette (📋 Dettes, 🏠 pose seule), réservation (📋 Dettes, 💰 Ventes) ; le
  bouton WhatsApp de la ligne d'une vente aussi. **Pas les bons** de reprise /
  retour, **pas le dépôt chantier** (il ne part que par `recu_depot_chantier`).
  **UN modèle pour les trois** : le reçu PDF se DÉDUIT du reçu en texte qui
  serait parti (`recuPdfDepuis`, mêmes mots — « Montant : 18 000 F, payé en
  espèces. », « Versement de 50 000 F en espèces, il reste… », « Réservation :
  total…, avance…, reste… »).
- **« B a »** : toujours, sans case : `envoyerRecuPdf` / `envoyerRecuSansQuestion({
  pdf })` (src/whatsapp.js) essaie `recu_pdf` SANS repli ; refusé (pas encore
  approuvé…), PDF impossible, → le reçu en texte d'aujourd'hui part juste après ;
  connexion coupée → le texte part aussi et la note le dit (`lignePdfNonParti`).
  Rien en formation, rien sans numéro (le PDF n'est même pas fabriqué). La ligne
  du fil : PRIVÉE pour une vente (`lignePriveeEnvoi`, recomposée par
  lignesPrivees.js), en clair pour un versement / une réservation.
- **Le PDF du reçu = la page IMPRIMÉE** (`imprimerRecu` / `imprimerRecuVersement` /
  `imprimerRecuDeVente` avec `{ rendre: true }` — sans duplicata, rien ne
  s'imprime), rendue comme « 📤 Partager » par **`fichierPdfDepuisHtml`**
  (ui.jsx, `QUALITE_PDF_WHATSAPP` = 0,8) ; `fichierRecuDeVente` /
  `fichierRecuVersement` (impression.js). **Mesuré dans Chromium : 156 Ko** un
  reçu de vente de 8 articles, 120 Ko un reçu de versement (`verifier-partage`).
- **« C b »** : la proforma part AVEC SON PDF à chaque fois, sans case — le MÊME
  PDF que celui téléchargé (`genererProforma(…, true)`), après la question,
  sans repli (`proformaPdfDepuis`) ; refusée, le modèle `proforma` d'aujourd'hui.
- **↩ META REJETTE LE PDF APRÈS L'ENVOI → LE TEXTE REPART** (19/10/2026, « si
  proforma pdf ou reçu pdf refuse, prendre ceux du texte ») : au ❌ d'une ligne
  `recu_pdf` / `proforma_pdf`, l'adresse d'arrivée pose `wa_relais_le` AVEC la
  coche puis envoie le message TEXTE (`relaisRecuAFaire` / `envoisDuRelais` /
  `ligneRelaisRecu`, lib/relaisRecuPdf.js ; `api/_relaisRecuPdf.js`) — UNE fois.
  Le texte : versement, réservation, proforma → rangé sur la ligne du PDF
  (`wa_relais_texte = { modele, variables }`, `champRelaisTexte`, posé par
  `messagesAvecLigneEnvoi(…, relais)`, permis : `MODELES_TEXTE_RELAIS`) ; une
  VENTE (ligne PRIVÉE, aucun détail rangé) → le serveur RELIT la vente, sa
  boutique, sa dette et recompose par LA fabrique `envoisRecuDeVente`, déplacée
  dans **`lib/recuDeVente.js`** (lisible par Node ; lignesPrivees la réexporte) :
  le détaillé, puis le court. Jamais en formation ni à la corbeille ; rien
  d'écrit avant l'accord de WhatsApp, un refus n'est pas retenté ; la ligne
  (au nom de l'envoyeur du PDF, sans propriétaire) reste privée pour une vente,
  dit « …sans PDF » sinon. ⚠ L'écran dit toujours « avec le PDF ». ⚠ Non
  vérifié sur le vrai service. Banc 67 (19, la vraie fonction sur une base
  jouée), éprouvé (mur ouvert, vente non exclue, premier refus qui abandonne,
  relais deux fois) ; trois contrôles RETOURNÉS (la fabrique dans recuDeVente,
  la coche qui porte la marque, les appels `relais: envoi`). Chapitres 5 et 7.
  **Le poids (« oui ajoute le contrôle pour la proforma », le même jour)** :
  proforma de 40 articles mesurée à 134 Ko (le logo fait le poids, pas les
  lignes) ; banc 63 exige < 300 Ko, éprouvé sans `compress` (600 Ko : il tombe).
  Les reçus : 156 Ko (vente, 8 articles) et 120 Ko (versement), < 400 Ko
  (`verifier-partage`).
  **Créés par Timo
  chez YCloud et APPROUVÉS par Meta le 19/10/2026** (« déjà accepté par
  Meta ») ; le premier vrai reçu et la première vraie proforma diront si
  l'en-tête Document est bien porté. Rien à coller. Bancs : `verifier-whatsapp` 66 (14, la
  vraie chaîne jouée), `verifier-partage` (+2), éprouvés (repli retiré, ligne
  d'une vente non privée, proforma avec repli) ; contrôles RETOURNÉS :
  cinquante-cinq modèles, modèles à ligne, modèles à en-tête document, le bloc
  des contacts, `envoi: rp`, l'impression du reçu et de la proforma
  (cloisonnement). Chapitres 5, 7, 13, 15.

### ✏️ LA PROFORMA MODIFIÉE SE RENVOIE AVEC SON PDF — `proforma_modifiee_pdf` (13/11/2026, « A a, C oui, texte ok, lance »)
- Timo : « Proforma modifié… un modèle de message à renvoyer au client avec pdf ».
  Modèle **`proforma_modifiee_pdf`** (MARKETING — une offre, comme `proforma_pdf` —,
  fr, **en-tête Document**, 5 trous : client, numéro, **jour de la modification**,
  nouveau montant, fin de l'offre = modification + 15 j — `TEXTE_PROFORMA_MODIFIEE_PDF`,
  **le texte validé par Timo, mot pour mot**, avec `BLOC_CONTACT_COURT`).
  `proformaModifieePdfDepuis(envoi, date)` le DÉDUIT du message `proforma`
  (lib/whatsappModeles.js) ; en service AVANT l'accord de Meta (repli prévu).
- **« A a »** : 💰 Ventes → 🧾 Proformas → ✏️ Modifier → **« 💾 Enregistrer la
  proforma modifiée »** (`BoutonEnvoi`, `data-enregistrer-proforma-modifiee`)
  ENREGISTRE d'abord, puis UNE question « Renvoyer la proforma modifiée à X (tel)
  du numéro WhatsApp BMI, avec son PDF ? » ; OK → `proformaWhatsApp({ pf })` (ni
  réenregistrée, ni reposée) ; Annuler → enregistrée seulement. Sans numéro ou en
  formation : aucune question, l'écran dit « 🖨️ Réimprimer ». « 🧾 Proforma
  WhatsApp » pendant la modification envoie aussi ce message (question « Renvoyer… »).
  ⚠ APRÈS l'enregistrement, la modification est finie : « 🧾 Proforma WhatsApp »
  fabriquerait une NOUVELLE proforma (autre numéro) — le chapitre 13 le dit (une
  première version y conseillait ce bouton : corrigée en 2.101.738). Aucun bouton ne
  renvoie plus tard une proforma telle quelle : un « 📲 Renvoyer » sur sa ligne a été
  proposé à Timo, pas demandé — ne pas le construire sans lui.
- **La chaîne** : `envoyerPdfsDansLOrdre` (src/whatsapp.js, UN chemin) — essaie
  `proforma_modifiee_pdf` puis `proforma_pdf`, sans repli, le même PDF ; une
  CONNEXION COUPÉE arrête les essais (on ne sait pas si le premier est parti) ;
  les refus sont rendus. Le premier refusé (pas encore approuvé…) → la fenêtre le
  DIT (`noteProformaModifieeNonPartie`) et `proforma_pdf` part ; les deux refusés →
  le message `proforma` en texte avec son repli, comme avant. La ligne de
  📲 WhatsApp (non privée) dit « Proforma N° … modifiée le … renvoyée à … » ; un ❌
  posé APRÈS l'envoi fait partir le message texte `proforma` (`MODELES_PDF_RELAYES`
  le compte, lib/relaisRecuPdf.js), une fois.
- **« C oui »** : la proforma qui part (PDF, impression, WhatsApp) est la proforma
  RANGÉE (`proformaDuDocument`, Ventes.jsx) — **sa date d'ORIGINE**, jamais celle du
  jour (avant, un PDF envoyé pendant la modification portait la date du jour, la
  réimpression celle d'origine) ; le PDF (`genererProforma`) et l'impression
  (`imprimerProforma`, donc aussi 🖨️ Réimprimer) écrivent en ambre **« Modifiée le … —
  remplace la version précédente »** au-dessus des articles
  (`mentionModificationProforma`, lib/core.js, UNE règle), et l'offre **« valable 15
  jours à compter du » jour de la modification** (`phraseValiditeProforma`). Les
  messages `proforma_pdf` / `proforma` d'une proforma modifiée portent « 10/11/2026,
  modifiée le 13/11/2026 » dans le trou de la date (`dateProformaPourMessage`). Une
  proforma jamais modifiée ne change pas.
- **À créer par Timo chez YCloud** (marketing, fr, en-tête Document, le texte).
  ~14 F. D'ici l'accord, la proforma repart avec `proforma_pdf` et la fenêtre le
  dit. Rien à coller dans Supabase. Bancs : Chromium **`verifier-ecran-proforma`**
  (20, nouveau — le vrai écran de 💰 Ventes, un faux serveur), `verifier-whatsapp` 85
  (+15, la vraie fonction d'envoi jouée), `verifier-cloisonnement` (+6, le PDF RENDU
  et l'impression par un témoin), éprouvés (mention retirée du PDF et de
  l'impression, date du jour remise, « modifiée le » retiré du message, arrêt sur
  coupure retiré, question retirée : chacun tombe) ; contrôles RETOURNÉS :
  soixante-trois modèles, modèles à ligne, en-tête document, le bouton 🧾, la chaîne
  « C b », la question du 🧾, `enregistrerProforma` ×3. Chapitres 5 et 13.

### ⏳ UN ENVOI WHATSAPP NE PART PAS DEUX FOIS (18/10/2026, « les deux, lance »)
- Timo : « lorsqu'on appuie envoi WhatsApp, il faut empêcher d'appuyer encore…
  sinon on envoie plusieurs messages simultanément ». Deux protections :
- **(1) Le bouton se grise** : `useEnvoiEnCours` / `BoutonEnvoi` /
  `BoutonRond envoi` (ui.jsx, écrits UNE fois, `LIBELLE_ENVOI_EN_COURS` =
  « ⏳ Envoi en cours… », un rond montre ⏳). ⚠ Le verrou est un `useRef` posé
  dans le même instant que l'appui (un état React seul laisse passer deux appuis
  rapprochés) ; **le geste doit RENDRE sa promesse** (`onClick={() => f(x)}`,
  sans accolades) pour que le bouton reste gris jusqu'à la fin, questions
  comprises. Posé sur : relancer une dette / un devis / un prospect, le reçu de
  la ligne, la proforma, le mot de fidélité, les créations de compte et
  « ↻ Renvoyer », Convertir, 🏁 terminé, 📤 PV / avenant, 📲 Prévenir le
  propriétaire, ✍️ Compléter, les brouillons et le devis — **le bouton du devis
  dit l'ÉTAPE** (« ⏳ Envoi des accès… / du PDF… / du devis… »,
  `ETAPES_ENVOI_DEVIS`, `poserEtapeEnvoi` / `useEtapeEnvoiDevis`, Partages.jsx,
  remise à zéro par `finally`). 📲 WhatsApp : la réponse et « ✍️ Écrire » ont le
  même verrou (`verrouEnvoi`). **Un NOUVEAU bouton qui envoie passe par
  `BoutonEnvoi` ou `BoutonRond envoi`.**
- **(2) Le filet de l'envoi** (`lib/antiDoublonEnvoi.js`, sans import, dans
  `envoyerModele` ET `repondreWhatsApp`) : le MÊME message (modèle + 8 derniers
  chiffres + mots des trous + fichier) est refusé pendant qu'il part (« déjà en
  train de partir ») et UNE minute après (« vient déjà de partir… il n'est pas
  renvoyé »), **sans repli** (ouvrir WhatsApp ferait partir la copie), dit par
  la fenêtre de l'écran (`prevenir`). Un message différent part toujours ; un
  envoi refusé ou coupé est OUBLIÉ (on réessaie tout de suite — la phrase de la
  coupure dit déjà de regarder le téléphone BMI) ; un « en cours » ne coince
  plus après 2 minutes. Le registre vit dans la page (un double appui se joue
  en une seconde). ⚠ Les envois du serveur (tournées, assistant) ne passent pas
  par lui. Rien à coller. Banc 64 (15, la VRAIE fonction d'envoi avec un faux
  serveur : deux appuis en même temps → un seul appel), éprouvé (filet retiré,
  verrou retiré, un bouton remis) ; six contrôles RETOURNÉS dans
  `verifier-cloisonnement` (les boutons devenus BoutonEnvoi / `envoi`, la
  signature de BoutonRond). Aucun chapitre à corriger.

### ⏱ LE REÇU AUTOMATIQUE NE SE TAIT PLUS, ET ✏️ UN MESSAGE MODIFIÉ SE LIT (23/10/2026, « les deux, lance »)
- Captures Timo : BMID-2026-0070 (CHEF EZO ENERGY DU TOGO, 11:52) — ni le reçu
  PDF, ni le reçu en texte, rien dans 📲 WhatsApp ; la cause n'a PAS été
  trouvée (journal Vercel refusé d'ici, gardé 1 h ; les messages de cette vente
  se refabriquent et passent toutes les règles). Deux chemins pouvaient se taire,
  fermés :
  - **le PDF a 20 secondes** (`DELAI_PDF_RECU_MS`, `avecDelai`, src/whatsapp.js) :
    au-delà il est abandonné (`lent`), le reçu en texte part tout de suite,
    `PHRASE_PDF_LENT` (« parti en texte ») ou `PHRASE_PDF_LENT_RIEN` si le texte
    non plus ne part pas ; un PDF fini trop tard n'est jamais envoyé. C'est le
    SEUL minuteur de src/whatsapp.js (le contrôle « aucune file d'attente » a
    été RETOURNÉ en ce sens) ;
  - **une erreur en route se dit** : `envoyerRecuSansQuestion` n'est plus qu'un
    filet autour de `envoyerRecuSansQuestionSur` (« … n'est pas parti du numéro
    BMI : une erreur est survenue ») ; dans 💰 Ventes, `envoyerRecuAutomatique`
    et le bouton de la ligne aussi. ⚠ **Une écriture qui échoue APRÈS l'envoi
    ne fait jamais dire « n'est pas parti »** (le client l'a reçu ; on le
    renverrait en double) : l'écriture de la ligne est sous `try`.
- **✏️ « [edit] »** : le client modifie un message, WhatsApp le prévient comme
  d'un message de type `edit`. `texteDuMessageWa` (lib/whatsappConversations.js,
  UNE règle pour l'entrée du client et l'écho du téléphone BMI) écrit « ✏️ Le
  client a modifié son message : « nouveau texte » » (ou sans le texte), et
  « ✏️ Message modifié depuis le téléphone BMI ». ⚠ La forme de l'avis n'est
  écrite nulle part chez YCloud : le texte est cherché dans le bloc `edit` —
  le premier vrai message modifié dira s'il arrive. Les autres types inconnus
  gardent « [type] ». Rien à coller. Banc 78 (`verifier-whatsapp`, 11, la vraie
  fonction avec un faux serveur), éprouvé (cinq fautes remises) ; deux
  contrôles RETOURNÉS. Chapitres 5, 20 et 25 à jour.

### 🚫 PERSONNE N'ÉCRIT DE SON PROPRE NUMÉRO, SAUF L'ADMINISTRATEUR (07/11/2026, « a + b, lance… pas seulement le lien… dans toute l'application »)
- Trouvé ce jour-là, par une lecture collée par Timo : AGBEKO (technicien, chef
  du chantier de KOFFIVI MASSA) déclare les travaux terminés à 09:58 (journal :
  « lien de signature envoyé automatiquement ») ; AUCUNE ligne « lien de
  signature » à son nom — le numéro BMI n'a pas pu envoyer depuis son téléphone
  (réseau du chantier très probablement, non prouvé : journaux Vercel 1 h), et
  l'application a ouvert WhatsApp sur SON téléphone. TIMO renvoie à 10:02 : lu.
  Rien ne bloquait un technicien dans les règles (vérifié de bout en bout).
- Règle pure **`lib/numeroPersonnel.js`** (sans import) : `peutEcrireDeSonNumero`
  = administrateur ou CLIENT (il écrit en son nom : parrainage, 🔒 Mes données) ;
  jamais un autre employé. **Deux portes, écrites UNE fois** :
  `ouvrirWhatsApp` (lib/core.js, `poserCompteOuvreur` / `ouvertureInterdite` —
  toute ouverture directe : reçu complet, bon, proforma sans numéro…) refuse et
  le DIT ; le **repli** d'`envoyerModele` (src/whatsapp.js) n'ouvre plus rien chez
  un employé : `garderOuSignaler`.
  - **« b »** pas de réseau / session tombée (`reessayable`) : le message est
    GARDÉ dans le navigateur (`bmi_file_wa:<id>`, par COMPTE), et
    `relancerEnvoisGardes` (App.jsx : ouverture, retour du réseau, chaque minute)
    le renvoie du numéro BMI et écrit sa ligne dans 📲 WhatsApp ; **24 h** au
    plus (`HEURES_FILE_ENVOI`), ensuite on renonce et l'administrateur est
    prévenu. ⚠ Une coupure APRÈS l'envoi au serveur (on ne sait pas si c'est
    parti) est aussi gardée : un doublon reste possible (dit à Timo).
  - **« a »** refus de WhatsApp, modèle pas approuvé, numéro illisible, premier
    contact : un message 💬 aux ADMINISTRATEURS de l'espace (`idsAdmins`, liste A
    → notification), avec `vers` (le chantier, la vente, la dette…) ; l'employé
    lit « l'administrateur est prévenu ».
  - `sansRepli` (essais enchaînés : PDF puis texte, espace_portail puis espace,
    reçu automatique) ne change pas ; le reçu automatique et le bon de 💰 Ventes
    passent par `signalerEnvoiImpossible` (gardé si pas de réseau). Les écrans
    passent `ligne: { nom, ref, ecran, boutique, cible }` à `envoyerModele`.
  - Liens WhatsApp d'un représentant (🚚), d'un agent (🎯), d'un réparateur (🧰) :
    affichés à qui peut écrire de son numéro seulement.
  - Formation : rien ne s'ouvre chez un employé, l'écran le dit.
- 🏁 La fiche dit à l'administrateur **« ⚠ Lien du PV pas encore parti du numéro
  BMI — renvoyez-le »** tant qu'aucune ligne `lien_signature_pv` portant CE
  chantier ne suit le lien (`lienPvPasParti`, ClientsInstalles.jsx ; la ligne
  porte désormais `chantier_id` ; liens posés depuis le 07/11 seulement).
- ⚠ RETOURNE « PAS DE FILE D'ATTENTE » de l'étape 1 (19/09) pour les employés.
  Rien à coller. Banc 82 (`verifier-whatsapp`, 11, la vraie fonction jouée :
  technicien hors ligne → gardé → reparti avec sa ligne ; refus → message aux
  administrateurs ; administrateur → WhatsApp s'ouvre ; client → s'ouvre ;
  24 h), éprouvé (règle retirée : six tombent) ; quatre contrôles RETOURNÉS.
  Chapitres 3, 4, 5, 7, 11, 13, 15, 20, 24, 25 et le guide commercial à jour.

### 🔑 `espace_portail` D'ABORD, `espace` EN RELAIS (14/10/2026, « a »)
- Timo : « je veux essayer un autre modèle pour espace… si Meta valide, tu
  branches » → « a ». **`espace_portail`** (texte de Timo, mot pour mot,
  `TEXTE_ESPACE_PORTAIL` : « BIENVENUE SUR LE PORTAIL GESTION DE BMI / Click
  sur 👇🏿 / lien / *{{2}}* et *{{3}}* », puis e-mail, deux numéros, site) —
  les MÊMES trois trous dans le même ordre, les deux codes en GRAS (une étoile
  collée de chaque côté). Soumis en utility, **RECLASSÉ MARKETING par Meta**
  (~14 F au lieu de 4 F). Approuvé le 14/10/2026.
- **L'ordre, écrit UNE fois** : `MODELES_IDENTIFIANTS = ["espace_portail",
  "espace"]` (lib/whatsappModeles.js). `envoyerIdentifiantsDuNumeroBmi`
  (src/whatsapp.js) essaie `espace_portail` SANS repli, puis `espace` AVEC le
  repli d'avant (le texte long) ; le premier devis d'un client passe par
  `envoyerAccesSansRepli` (les deux, sans repli). Le modèle parti suit la
  réponse (`modele`).
- **La ligne de 📲 WhatsApp porte SON texte** (`wa_acces.modele`, `espace`
  d'office pour les lignes d'avant), trous masqués comme avant, **sans les
  étoiles** (l'écran ne fait pas le gras de WhatsApp). `espace` et
  `espace_portail` sont les DEUX seuls modèles qui portent un secret.
- Rien à coller. Banc `verifier-whatsapp` (+6, 1002), éprouvé (ordre inversé,
  étoiles gardées dans le fil, premier envoi avec repli) ; trois contrôles
  RETOURNÉS (cinquante et un modèles, porteurs de secret, Partages) + un de
  `verifier-cloisonnement` (l'import de Partages). Chapitre 3 à jour.

### 🔑 META REJETTE `espace_portail` APRÈS L'ENVOI → `espace` PART TOUT SEUL (22/10/2026, « b+c »)
- Capture Timo (KATAKA) : `espace_portail` accepté, puis ❌ « Failed to send
  message because this user's phone number is part of an experiment » (code
  **130472** — Meta retient une partie des messages COMMERCIAUX pour certains
  numéros ; `espace_portail` a été reclassé marketing, `espace` est utility et
  passe). Le refus arrive APRÈS : `espace` n'était jamais essayé, le client
  n'avait aucun code (son `devis_pdf`, utility, était arrivé).
- **« b »** : l'ordre d'essai NE CHANGE PAS (« a », `espace` d'abord, proposé
  et écarté). Au ❌ d'une ligne d'accès `wa_acces.modele === "espace_portail"`,
  l'adresse d'arrivée pose `wa_relais_le` AVEC la coche, puis envoie `espace`
  (`relaisAccesAFaire` / `envoiRelaisAcces` / `ligneRelaisAcces`,
  **`lib/relaisAcces.js`** ; `api/_relaisAcces.js`) — UNE fois. ⚠⚠ Le mot de
  passe est RECALCULÉ depuis la fiche relue (`motDePasseConnu`) et ne va QUE
  dans le message : la seconde ligne du fil est le texte MASQUÉ de `espace`
  (`wa_acces`, au nom de celui qui avait envoyé — il la lit en clair, comme
  l'administrateur), le journal du serveur ne le porte jamais. Jamais un compte
  de formation, fermé (`sans_acces`), désactivé, bloqué, un employé, ou un mot
  de passe non recalculable. Rien d'écrit avant l'accord de WhatsApp ; un refus
  n'est pas retenté. ⚠ Une ligne DÉJÀ en ❌ avant le correctif (KATAKA) ne se
  relaie pas : « ↻ Renvoyer ses accès » ou l'envoi à la main.
- **« c »** : 130472 (et les mots « part of an experiment ») se disent en
  français dans `MOTIFS_WHATSAPP`. Rien à coller. Banc 75 (`verifier-whatsapp`,
  11, la vraie fonction sur une base jouée), éprouvé (mur retiré, mot de passe
  sur la ligne, relais débranché, 130472 retiré, deux relais) ; deux contrôles
  RETOURNÉS (la marque du suivi lit `relaisAcces`). Chapitre 3 à jour.

### 🔑 (ancien) LES IDENTIFIANTS NE PARTAIENT PAS DU NUMÉRO BMI — ET PAS DE LIEN D'ACTIVATION (21/09/2026 — RETOURNÉ le 22/09, voir ci-dessus ; ce qui suit reste vrai pour le LIEN d'activation et les deux textes)
- Timo a cherché à faire partir **les comptes clients et employés du numéro
  BMI**, en reformulant le message trois fois pour que Meta l'accepte
  (« Connectez-vous avec : AGBEKO / ADUM@S9628 », puis « Accéder à votre
  espace avec », puis « Ouvrez votre espace avec »). Il a aussi posé la vraie
  question : **« ce n'était pas refusé à cause des codes mais à cause de la
  catégorie »**.
- ⚠⚠ **IL A RAISON SUR CE QUE META A DIT, et la note du 19/09 a raison sur
  POURQUOI.** Les deux se rejoignent : un message qui porte un code de
  connexion appartient à la catégorie *authentication* ; posé en *utility* ou
  *marketing*, Meta le reclasse ou le refuse — **et le motif affiché parle de
  la CATÉGORIE**. C'est exactement ce qu'il avait vu.
- ⚠ **Et cocher « authentication » ne réglerait rien** (vérifié le 21/09/2026
  sur la documentation Meta) : ce format a un **corps imposé** — un code, et
  rien d'autre. Ni lien, ni emoji, ni « Bonjour AGBEKO », variables limitées à
  15 caractères. Avec les codes, **aucune catégorie n'accepte notre message** :
  *utility* refuse le contenu, *authentication* refuse la forme. Ce n'est pas
  une prudence, c'est un mur de format.
- ⚠⚠ **MASQUER NE SERT À RIEN, et c'est la première chose à lui dire si le
  sujet revient** : l'identifiant EST son nom (pas un secret, et il en a
  besoin), et un mot de passe masqué est inutilisable. Meta ne lit pas les
  étiquettes, il lit ce que le message FAIT.
- ⚠⚠ **LE LIEN D'ACTIVATION : « le lien je veux vraiment pas » (21/09/2026).**
  Proposé — un message sans aucun code, juste un lien personnel, le client ou
  l'employé choisissant son mot de passe à l'arrivée — et **refusé, net**.
  Les arguments avaient été donnés (usage unique, un lien mort qui se renvoie
  en un clic, et le fait qu'aujourd'hui le mot de passe reste en clair dans la
  conversation POUR TOUJOURS). **Ne pas le reproposer, et surtout ne pas le
  construire « au cas où ».**
- **📝 DEUX TEXTES, ET C'EST VOULU** (21/09/2026, sa décision : « je veux que
  les 2 existent — le nouveau chez Meta… et l'ancien reste dans l'app au cas
  où on passe par l'ancienne méthode »).
  - **L'ENVOI À LA MAIN garde le texte d'origine** : « 👤 Identifiant : *X* /
    🔑 Mot de passe : *Y* ». Il a été remplacé par une version plus courte
    pendant dix minutes (2.101.294), puis REMIS (2.101.295). Les deux
    étiquettes servent : sur téléphone, WhatsApp sélectionne **ligne par
    ligne** — on appuie longuement et on copie le mot de passe SEUL.
  - **Le texte court qu'il a écrit ce jour-là part chez META**, dans un
    modèle : « Ouvrez votre espace avec : {{3}} et {{4}} ».
  - ⚠⚠ **LA PHRASE D'UN MODÈLE VIT CHEZ META, PAS DANS NOTRE CODE.** On
    n'envoie pas un texte, on envoie le NOM du modèle et les mots qui
    remplissent ses trous. L'application n'a donc jamais deux textes à tenir
    pour le même envoi — c'est ce qui rend sa demande réalisable sans
    divergence.
  - ⚠ **Conséquence assumée, et dite** : le jour où le modèle serait approuvé,
    un client recevrait une formulation selon le chemin emprunté. C'est son
    choix, pas un oubli.
- ~~**DONC, ET C'EST STABLE** : les identifiants continuent de partir **à la
  main**~~ — **RETOURNÉ le 22/09/2026** (§ précédent) : ils partent du numéro
  BMI par le modèle `espace`, l'envoi à la main
  (`envoyerIdentifiantsWhatsApp` / `envoyerIdentifiantsEmployeWhatsApp`,
  lib/comptesClients.js) est le repli. **Le parrainage aussi, et c'est voulu** : le message
  du filleul part du téléphone du PARRAIN — c'est lui qui recommande, et c'est
  ce qui lui donne du poids. Il ne passe donc jamais par le numéro BMI.
- ⚠ **La règle `clientDejaContacte` reste donc entière** : le premier message
  d'un client part toujours à la main, puisqu'il porte ses identifiants.

### 📋 LA RELANCE D'UNE DETTE PART DU NUMÉRO BMI (20/09/2026, décision « c »)
- Capture Timo, 📋 Dettes : **« la relance de dette ouvre encore le WhatsApp
  sur l'ordinateur »**. ⚠ **Ce n'était pas un défaut — ça n'avait jamais été
  construit** : l'étape 1 du 19/09 ne portait que sur les DEVIS, et il fallait
  le dire tel quel plutôt que de chercher une panne. Devant quatre
  propositions, il a choisi **« c » : les deux**.
- **`rappel_dette`** (utility, 4 trous — client, date, reste, total), texte
  proposé et accepté sans retouche. ⚠ **UTILITY, et c'est juste** : un rappel
  de paiement porte sur une transaction EN COURS, au contraire d'un devis qui
  est une OFFRE (leçon du refus `INCORRECT_CATEGORY`, 19/09).
- ⚠⚠ **DEUX MODÈLES, UNE SEULE RÈGLE POUR CHOISIR** (`envoiRappelDette`,
  lib/whatsappModeles.js) : une dette ORDINAIRE part avec `rappel_dette` ; une
  dette adossée à un **plan de règlement ACCEPTÉ** part avec `rappel_echeance`,
  qui dormait depuis le 19/09. **Inventer une date d'échéance à une dette qui
  n'en a pas, ce serait écrire une date fausse dans un message à un client** —
  c'est exactement pourquoi ce modèle n'avait pas été branché plus tôt.
  ⚠ Un plan **proposé mais pas encore accepté** ne compte pas : il n'engage
  personne, annoncer sa date reviendrait à promettre un échéancier qui n'existe
  pas.
- ⚠ **L'échéance est cherchée par l'ÉCRAN**, pas par la règle pure : la chaîne
  est dette → chantier (`dette_id`) → devis (`devis_id`) → son plan, puis
  `prochaineEcheance` (lib/reglement.js). La règle reçoit une date et un
  montant, **jamais la base** — une fonction pure qui reçoit une table entière
  et la PARCOURT est un passage de mur en puissance (leçon payée deux fois le
  18/09). Le banc le mesure.
- **Une dette SOLDÉE ne se relance pas** (`envoiRappelDette` rend `null`) : on
  ne réclame pas un argent déjà reçu. L'écran le dit au lieu de ne rien faire.
- ⚠ **LE MUR** : l'écran passe **`espaceDeLaDette`** (calculs.js, même
  charpente qu'`espaceDuChantier` — la marque de la fiche, sinon la boutique,
  sinon l'espace regardé), **jamais** l'espace de la personne qui clique :
  l'administrateur principal est un compte RÉEL même quand il regarde la
  formation. Sans ça, une dette d'ENTRAÎNEMENT enverrait un vrai message à un
  vrai numéro.
- **LA TRACE** (`envoi_whatsapp` sur la dette, `traceEnvoi` avec **`par_id`**,
  le défaut du matin même) ne s'écrit **que si le message est parti du numéro
  BMI**, et **elle SE LIT sous la ligne** (« 📲 … ») — une trace qu'on ne voit
  nulle part ne sert à rien (leçon du registre d'outillage, 18/09). Jamais
  « livré » ni « lu ».
- **Le texte de repli est celui du modèle, mot pour mot** (`texteRappel`, qui
  suit le même aiguillage) : deux textes qui divergent, c'est un client qui
  reçoit deux versions de la même relance selon le jour. ⚠ L'ancien texte
  (« nous vous rappelons gentiment votre solde… ») est donc REMPLACÉ.
  ⚠ **Le texte approuvé de `rappel_echeance` chez Meta n'a pas pu être relu
  d'ici** : `texteRappelEcheance` en reprend la forme connue. Si le texte
  réel diffère, il faut aligner le repli — à demander à Timo.
- ⚠ **`rappel_dette` est EN SERVICE avant l'accord de Meta**, volontairement :
  d'ici là l'envoi se replie sur l'ouverture WhatsApp et **le refus se dit en
  français** (« pas encore approuvé », règle du 20/09 au matin). Le mettre en
  service tout de suite évite un second déploiement le jour de l'accord.
- ⚠ **La conversation ne change PAS de propriétaire** : la relance n'écrit
  aucune ligne dans le fil de 📲 WhatsApp. Si le client répond, les règles de
  l'étape 2 s'appliquent (trace de devis → son auteur, sinon support).
  Écrire un propriétaire ici reviendrait à s'approprier une conversation qui
  appartient peut-être déjà à quelqu'un — ce que « 🔁 Confier » est seul à
  faire.
- **À FAIRE PAR TIMO** : créer le modèle chez YCloud sous le nom
  **`rappel_dette`**, catégorie **utility**, langue **fr**, avec le texte
  ci-dessous. ⚠ Le nom ET la catégorie se figent à la création.
  > Bonjour {{1}}, ici BMI Togo. Concernant votre achat du {{2}}, il reste
  > {{3}} à régler sur un total de {{4}}. Vous pouvez passer en boutique ou
  > répondre directement à ce message. Merci de votre confiance. BMI Togo
- **Rien à coller dans Supabase** : `envoi_whatsapp` est un champ de plus sur
  une ligne de dette.

### 🔑 LES CODES D'UN CLIENT : LE CRÉATEUR ET L'ADMINISTRATEUR, PERSONNE D'AUTRE (23/09/2026)
- Timo, à propos du modèle `espace` : « celui qui crée le compte continue de
  voir le code, mais un autre utilisateur ne peut pas — à part le créateur et
  l'administrateur, personne ne verrait le message espace ».
- **Vérifié dans le code avant de répondre** : ce message n'est écrit NULLE
  PART dans l'application (ni 💬 Messages, ni 📲 WhatsApp) ; celui qui crée
  voit les codes dans la fenêtre de confirmation et la ligne verte ; « ↻
  Renvoyer ses accès » (🙋 Créer un client) n'apparaît que sur SES clients
  (`amene_par_id`) ; l'administrateur les voit dans 👥 Utilisateurs. **La
  règle était déjà en vigueur, à UNE exception** : le message du lien de
  signature du PV (🏠 Clients installés, `construireMessagePv`) portait
  l'identifiant ET le mot de passe recalculé, et il s'ouvre sur le téléphone
  du CHEF DE CHANTIER — un tiers. « Lance avec l'exception du PV » :
  **le message du PV ne porte plus aucun code** (« avec vos accès habituels »,
  puis le lien sans compte) ; `motDePasseConnu` n'est plus importée par
  l'écran ; le banc découpe le corps de la fonction et l'éprouve en remettant
  les codes : il tombe. Rien à coller dans Supabase.
- ⚠ **DEUX AUTRES ENDROITS PORTENT ENCORE LES CODES, et ils lui ont été
  DITS** — pas touchés, ce sont d'autres règles, tranchées par lui : le
  PREMIER devis d'un client non contacté (Partages.jsx, `clientDejaContacte`,
  19/09 : « il porte ses identifiants, qu'un modèle ne peut pas porter ») et
  le REPLI de la relance d'un devis (`texteRelanceDevis` avec
  `motDePasseConnu`). Celui qui envoie le devis n'est pas forcément le
  créateur du compte. Depuis le 22/09 les accès partent à la création par
  `espace`, mais cet envoi ne marque PAS le client comme contacté. Ne
  changer ni l'un ni l'autre sans sa décision.
- ⚠⚠ **CE QU'IL VOULAIT VRAIMENT, compris au troisième échange (« apparemment
  tu ne m'as pas compris… c'est dans le message WhatsApp Business dans
  l'application BMI, et non dans les interfaces ») : LE MESSAGE `espace` SE
  LIT DANS 📲 WHATSAPP, en clair pour le créateur et l'administrateur, masqué
  pour tout autre utilisateur.** Il n'y était PAS écrit du tout — c'est ce
  qui me faisait tourner en rond. « Lance » (2.101.308) :
  - **Une ligne s'écrit dans la conversation du client** après CHAQUE envoi
    d'accès d'un CLIENT parti du numéro BMI (`r.auto` — donc jamais en
    formation, jamais sur le repli) : les quatre écrans de création et
    « ↻ Renvoyer ses accès », par **`messagesAvecLigneAcces`** (src/whatsapp.js,
    UNE fonction), avec la fiche légère qui suit sans toucher au
    propriétaire.
  - ⚠⚠ **LE MOT DE PASSE N'EST JAMAIS ÉCRIT DANS LA CONVERSATION.** Le texte
    rangé est celui du modèle `espace` (écrit par Timo, `TEXTE_ESPACE`) avec
    ses trous 2 et 3 **masqués** (`texteEspaceMasque`, « •••••• »), plus
    `wa_acces: { client_id }`. C'est **l'écran qui remplit** à l'affichage
    (`texteAccesAffiche`, lib/whatsappModeles.js, sans import) pour qui a le
    droit (`peutLireAcces` : administrateur, ou `de_id` = le lecteur), en
    **RECALCULANT** le mot de passe depuis la fiche (`motDePasseConnu`, la
    fiche prise dans `utilisateursDeLEspace`, jamais `db.users`). Un masque
    sur un texte complet aurait fait descendre le mot de passe sur chaque
    téléphone — masquer n'est pas protéger (19/09).
  - ⚠ **`save()` accepte une FONCTION de l'état courant** (App.jsx,
    `typeof next === "function"`) : l'écran a DÉJÀ enregistré le compte
    avant d'envoyer ; repartir de son `db` d'avant aurait pris la création
    pour une suppression (le report `__v` ne voit pas un état local périmé).
  - **UN EMPLOYÉ NE PASSE PLUS PAR LE NUMÉRO BMI** (sa décision : « pour les
    employés, le message passe directement par le numéro WhatsApp installé
    sur le téléphone de l'administrateur ») : 👥 Utilisateurs ouvre WhatsApp
    sur le téléphone de l'administrateur (`envoyerIdentifiantsEmployeWhatsApp`,
    le texte d'avant), rien ne s'écrit dans 📲 WhatsApp. Pourquoi : son mot
    de passe est choisi à la main, l'application ne sait pas le recalculer —
    le montrer plus tard obligerait à l'écrire dans la conversation. Le
    contrôle « les six endroits passent par envoyerIdentifiantsDuNumeroBmi »
    a été RETOURNÉ (clients seulement, `role: "client"` sur chaque appel).
  - Le banc (`verifier-whatsapp`, section ⑪) exerce la VRAIE chaîne
    (`scripts/_rendu-whatsapp.jsx` : KOSSI crée KOFFI → TIMO et KOSSI lisent
    le mot de passe recalculé, COM1 lit « •••••• »), lit que la ligne ne
    porte jamais le mot de passe, que l'écran passe par `texteDuFil`, et que
    l'employé reste sur le téléphone de l'administrateur.
  - **Rien à coller dans Supabase** : `wa_acces` est un champ de plus sur une
    ligne de message, et `securite-27/-28/-29/-30` décident déjà qui reçoit
    la conversation.

### 📲 UN ENVOI PAR MODÈLE S'ÉCRIT DANS LA CONVERSATION, QUI REMONTE (23/09/2026)
- Timo : « pourquoi les discussions de relance n'apparaissent pas dans
  WhatsApp comme discussion récente ? elles sont cachées toujours dans les
  vieilles discussions, elles ne remontent pas… je ne sais pas si c'est
  relance seul ou d'autres du type WhatsApp depuis l'app BMI font la même
  chose ». **Vérifié dans le code avant de répondre** : 📲 WhatsApp classe
  une conversation par son **DERNIER message du fil** (`conversationsWa`,
  `derniere`), et un devis, une relance de devis, un rappel de dette
  partaient du numéro BMI **sans écrire une ligne** dans le fil — seule la
  trace `envoi_whatsapp` sur le devis ou la dette. **Tous les envois par
  modèle faisaient pareil**, sauf « ✍️ Écrire » et la ligne d'accès `espace`.
  Le « n'écrit aucune ligne » du 20/09 visait le PROPRIÉTAIRE (ne pas se
  l'approprier), pas le fait de se taire. « Lance ».
- **Règle pure `ligneEnvoiModele(modele, variables)`** (lib/whatsappModeles.js,
  `LIGNES_ENVOI`, `MODELES_AVEC_LIGNE`, `PREFIXE_LIGNE_ENVOI` = « 📲 Envoyé du
  numéro BMI — ») : une phrase en français par modèle, bâtie sur les MOTS qui
  ont rempli les trous (ceux que Meta a reçus). ⚠ **Jamais un secret** :
  `espace` n'y est pas (sa règle est celle des trous masqués),
  `prise_de_contact` non plus (l'écran écrit déjà son vrai texte) ; un modèle
  inconnu, un trou vide → "" (on n'invente pas une phrase). Jamais « livré »
  ni « lu ».
- **UNE fonction, `messagesAvecLigneEnvoi`** (src/whatsapp.js, même charpente
  que `messagesAvecLigneAcces`), appelée par les TROIS écrans qui envoient un
  modèle de devis ou de dette (Partages, Tous les devis, Dettes) dans le
  `save((etat) => …)` qui pose déjà la trace : `messages: r.auto ? … :
  etat.messages`. ⚠ **Seulement si le message est PARTI du numéro BMI**
  (donc jamais en formation, jamais sur le repli). ⚠ **Le propriétaire ne
  change pas** (règle du 20/09 : seul « 🔁 Confier » le fait) — la ligne ne
  porte pas de `proprietaire_id`, la fiche légère garde le sien. La fenêtre
  de 24 h ne s'ouvre pas, aucune pastille rouge (ce n'est pas un entrant).
  La ligne porte `wa_modele` et `devis_id` / `dette_id`.
- Le banc (`verifier-whatsapp`, section ⑱) exerce la règle, la VRAIE chaîne
  (la conversation d'AYOKO, confiée à COM1, remonte en tête et reste à COM1),
  et lit les trois écrans ; **éprouvé** en retirant la ligne d'un écran et en
  faisant poser un propriétaire : les deux tombent. Trois contrôles de
  `verifier-cloisonnement` ont été RETOURNÉS (l'import porte la fonction).
- ⚠ **« Voir plus » sur le téléphone n'est PAS de nous** (captures Timo, le
  jour même : un message court coupé dans WhatsApp avec « Voir plus »). C'est
  WhatsApp lui-même qui replie une bulle ; l'application n'envoie que le nom
  du modèle et les mots des trous (`api/whatsapp.js`), pas un caractère de
  plus — le texte et ses retours à la ligne vivent chez Meta. Rien à corriger
  dans l'application ; ne pas chercher une panne ici.
- **Rien à coller dans Supabase** : une ligne de plus dans la table des
  messages, que `securite-27` à `-30` savent déjà ranger.

### 💙 LE MOT DE FIDÉLITÉ DEPUIS 📋 CLIENTS, ET 🧾 LE REÇU AUTOMATIQUE À L'ENCAISSEMENT (23/09/2026)
- Timo : « 1 : dans l'onglet client, lorsqu'on appuie sur WhatsApp sur la
  fiche client, qu'un message WhatsApp soit envoyé au client depuis le numéro
  BMI ; 2 : à chaque encaissement lors d'une vente, qu'un message WhatsApp
  soit automatiquement envoyé au client à travers le numéro BMI… sans
  validation ». ⚠ « Onglet client » = **📋 Clients** (« on ne parle pas de
  Utilisateurs »), la liste de ceux qui ont acheté, avec ou sans compte.
- **La règle de Meta ne bouge pas** : hors des 24 h, un MODÈLE approuvé, trous
  remplis. Ce que Meta n'impose pas, c'est QUI remplit : ici c'est
  l'application, depuis la fiche ou la vente — **aucun trou tapé à la main**
  (sa question du jour : « sans remplir aucun trou manuellement »). Le seul
  modèle où l'on tape reste `prise_de_contact` (le sujet n'existe nulle part).
- **Trois modèles à créer chez YCloud** (nom et catégorie figés à la
  création) : **`mot_fidelite`** et **`mot_fidelite_simple`** (MARKETING —
  « Découvrez nos services » est de la promotion ; en utility Meta refuse et
  bloque le nom un mois), **`recu_vente`** (UTILITY — une transaction). Les
  textes sont ceux de Timo, mot pour mot, dans `lib/whatsappModeles.js`
  (`TEXTE_FIDELITE`, `TEXTE_FIDELITE_SIMPLE`, `TEXTE_RECU_VENTE`) ; le banc
  les lit. Décisions du jour : « Bonjour » figé (un « Bonsoir » selon
  l'heure demanderait un second modèle par message — proposé, il a dit ok
  pour Bonjour seul) ; les **numéros BMI** (+228 99 96 84 88 / +228 91 13 05
  11, `NUMEROS_BMI`) écrits en dur dans le mot de fidélité ; **décision « 2 »
  : deux mots de fidélité** — avec les deux lignes « 📋 Votre espace client :
  gestion.bmitogo.com » pour un client qui A un compte, sans elles pour un
  client sans compte (« c'est la ligne de l'app ») ; « pour votre achat et »
  retiré, « équipements » → « domotique industrielle ».
- **📋 Clients — `contacter`** : le bouton WhatsApp ouvrait une conversation
  VIDE sur le téléphone de l'employé. Depuis : **une question** (« Envoyer le
  mot de fidélité à X du numéro BMI ? » — un clic sur une ligne part vite),
  puis `envoyerModele` ; le modèle suit le compte (`comptesAvecCeNumero(db,
  profile, tel)`, jamais `db.users`) ; ⚠ **le mur = l'espace de la BOUTIQUE
  regardée** (`bqRegardee.formation`), jamais `estCompteFormation(db,
  profile)` ; repli = le texte du modèle choisi (`texteMotFidelite`), et le
  motif se dit sauf s'il est attendu. `Clients` reçoit désormais `save`
  (App.jsx). **La ligne du fil DONNE la conversation à celui qui envoie**
  (`donnerAuSender`, comme « ✍️ Écrire » — sinon la réponse tombe au
  support) ⚠ **mais seulement si elle n'est à personne** : une conversation
  confiée à un collègue ne se prend pas au passage (seul « 🔁 Confier »).
  ~~⚙ Paramètres → 💬 Mot de fidélité commande toujours le bouton de 👥
  Utilisateurs~~ — RETOURNÉ le 25/09/2026 : 👥 Utilisateurs part aussi du
  numéro BMI, et ce réglage est retiré (§ « 👥 UTILISATEURS PART AUSSI »).
- **💰 Ventes — `envoyerRecuAutomatique(vente, next)`**, appelé après
  l'impression du reçu : `envoiRecuVente` remplit les **sept trous** — nom
  (« cher client » si non renseigné), date, boutique, N° de reçu, montant,
  **la FORMULE du paiement** (`formulePaiement` : « payé en espèces », « payé
  par Mobile Money (Flooz) », « à crédit : avance …, reste … » — « payé par
  Espèces » se lisait mal, sa question), **le TÉLÉPHONE DE LA BOUTIQUE qui a
  vendu** (sa décision ; sans téléphone sur la fiche → `NUMERO_BMI_PRINCIPAL`,
  Meta refuse un trou vide, et ⚙ Paramètres le signale en ambre à côté de la
  boutique). À crédit, avance et reste se lisent sur la DETTE née de la vente
  (`vente_id`). ⚠ **SANS QUESTION et SANS REPLI** (`sansRepli: true` dans
  `envoyerModele`) : WhatsApp ne s'ouvre JAMAIS ici — dix ventes, dix
  fenêtres, non. Une vente sans numéro n'envoie rien et ne dit rien (le cas
  normal au comptoir), la formation non plus ; tout autre motif se lit **sous
  le titre, discrètement** (`noteRecuWa`, `data-recu-whatsapp`), jamais une
  fenêtre ; le bouton WhatsApp de la ligne reste là pour le reçu complet.
  ⚠ Le mur = l'espace de la BOUTIQUE qui a vendu. La ligne du fil porte
  `vente_id` et **ne donne PAS la conversation** au vendeur (une vente de
  comptoir ne fait pas d'un vendeur le propriétaire du client) : si le client
  répond, c'est le support, comme aujourd'hui.
- ⚠⚠ **LE REÇU DISAIT « 0 F » À CHAQUE CLIENT** (capture Timo, 25/09/2026 :
  EZO ENERGY, facture 18 000 F, message WhatsApp « 0 F ») : `envoiRecuVente`
  lisait `vente.total`, un champ qu'**aucune** vente ne porte (son montant se
  CALCULE). Et le contrôle du banc passait, parce que SA vente d'essai portait
  un `total` inventé — **une donnée d'essai qui n'a pas la forme du réel
  rassure sans protéger**. Depuis : l'écran passe `montant:
  montantEncaisseVente(vente, totalVente)` (la formule de la caisse et du
  reçu imprimé, frais compris), et sans montant **rien ne part**. Le banc
  rejoue la vente d'EZO avec de vrais `articles` ; éprouvé en remettant la
  faute : cinq contrôles tombent. ⚠ Les reçus DÉJÀ partis à 0 F ne se
  rattrapent pas.
- **Le message de vente part aussi à un client SANS compte** (sa question) :
  il vise le NUMÉRO tapé sur la vente, pas un compte. C'est pourquoi le texte
  ne parle pas d'espace client.
- **Coût** : ~14 F un mot de fidélité, ~4 F un reçu de vente avec numéro.
- **Le banc** (`verifier-whatsapp`, section ⑲, 336 contrôles) exerce les
  règles, la vraie chaîne (ESSO au support → donnée à KOSSI ; AYOKO confiée à
  COM1 → reste à COM1 ; le reçu ne donne rien), lit les deux écrans et
  Paramètres ; **éprouvé** en remettant trois fautes (le repli sur le reçu,
  la conversation confiée prise, l'espace du compte) : cinq contrôles
  tombent. Contrôles RETOURNÉS : « sept modèles » → dix, « cinq lignes » →
  huit, « Clients.jsx passe par envoyerWhatsApp » → par `envoyerModele`.
- **Rien à coller dans Supabase.** À faire par Timo : les trois modèles chez
  YCloud. En attendant l'accord de Meta : le mot de fidélité se replie sur
  l'ouverture WhatsApp (motif dit en français), le reçu de vente ne part pas
  et le dit sous le titre.

### 🧾 LE REÇU D'UN VERSEMENT ET D'UNE RÉSERVATION PARTENT AUSSI (25/09/2026, « Lance avec ces deux textes »)
- Timo : « les réservations et les règlements de dette auront aussi les
  messages ? si oui, sous quel format ». Deux modèles UTILITY, sept trous
  chacun, textes proposés et acceptés tels quels (`TEXTE_RECU_REGLEMENT`,
  `TEXTE_RECU_RESERVATION`, lib/whatsappModeles.js) :
  **`recu_reglement`** — nom, montant VERSÉ, date, moyen (`moyenVersement` :
  « en espèces », « par Mobile Money (Flooz) »), n° de la dette, où elle en
  est (`situationDette` : « il reste X sur un total de Y », au dernier
  versement « votre compte est soldé, merci »), téléphone de la boutique ;
  **`recu_reservation`** — nom, date, boutique, n°, TOTAL, « avance X, reste
  Y » / « aucune avance, reste Y » / « entièrement payée », téléphone.
- **Les mêmes règles que le reçu de vente** : UNE fonction
  (`envoyerRecuSansQuestion`, src/whatsapp.js), sans question, **sans repli**
  (WhatsApp ne s'ouvre jamais), rien sans numéro, rien en formation ; la ligne
  entre dans 📲 WhatsApp sans donner la conversation ; ce qui s'est passé se
  lit discrètement sous le titre (`data-recu-whatsapp`), jamais une fenêtre.
  ⚠ Le mur = l'espace de la BOUTIQUE de la dette (ou de la caisse qui
  encaisse), jamais celui de qui clique.
- **Quatre gestes** : un versement dans 📋 Dettes (`encaisser`, sur la dette
  APRÈS le versement), un versement dans 🏠 Clients installés
  (`encaisserPose`), une réservation créée dans 📋 Dettes et une vente qui
  devient réservation dans 💰 Ventes. ⚠ **Une réservation n'envoie QUE son
  reçu de réservation** : son avance est dedans, on ne l'annonce pas deux fois.
  ⚠ Une dette CRÉÉE à la main dans 📋 Dettes (avec acompte) n'envoie rien :
  pas demandé.
- **Le n° de la dette ({{5}} / {{4}}) est celui du REÇU IMPRIMÉ** (25/09/2026,
  « lance le numéro calculé pour les vieilles dettes ») : les écrans passent
  `numeroDe: numeroRecuDette` (core.js — whatsappModeles.js n'importe rien) ;
  une vieille dette sans numéro enregistré reçoit « BMI-DET-2025-AB12 » au lieu
  de « — ». Un numéro enregistré (« BMID-DET-2026-0003 ») part tel quel : aucun
  préfixe n'est ajouté — l'exemple tapé chez YCloud ne sert qu'à Meta.
- Banc ㉘ (532), éprouvé en remettant quatre fautes (le repli remis, le mur
  retiré, un reçu de versement en plus sur la réservation, « il reste 0 F ») :
  chacune tombe. Quatre contrôles RETOURNÉS (treize modèles, dix lignes,
  l'import de Dettes, deux bancs). **À faire par Timo : créer les deux modèles chez
  YCloud** (catégorie utility, langue fr). ~4 F le message. Rien à coller.

### 🧾 LE REÇU DE VENTE AVEC LA LISTE DES ARTICLES — `recu_vente_detail` (25/09/2026)
- Capture Timo, 💰 Ventes : « depuis les ventes le message ne part pas du
  numéro BMI » (le bouton WhatsApp de la LIGNE ouvrait WhatsApp sur
  l'appareil — gardé exprès le 23/09 pour le reçu complet), puis « et si on
  veut le message long avec la liste des articles ? pourquoi celui envoyé
  après encaissement n'envoie pas le long ? » → « écris-moi le texte… on
  implémente avec le détail des trous ».
- ⚠ **Pourquoi le reçu long tel quel ne peut PAS partir du numéro BMI** :
  Meta refuse un retour à la ligne dans un trou, et borne le message à
  ~1 024 caractères. Le reçu complet (un article par ligne, prix, sous-total)
  reste donc celui qui s'ouvre sur l'appareil ; le PDF depuis le numéro BMI
  voudrait un fichier sur une adresse publique (refusé le 20/09).
- **`recu_vente_detail`** (UTILITY, HUIT trous : client, date, boutique, reçu,
  **articles**, montant, paiement, téléphone — `TEXTE_RECU_VENTE_DETAIL`,
  lib/whatsappModeles.js). La liste tient sur UNE ligne
  (`listeArticlesRecu` : « 16 × Panneau 370W · 12 × Panneau 250W »), des
  articles ENTIERS, `LONGUEUR_MAX_ARTICLES` = ~~250~~ **500** (25/09/2026,
  « oui 500 » : 10 à 15 articles au lieu de 5 à 8) puis « + N autres
  articles » ; la liste ne prend que la place qui RESTE sous les 1 024
  caractères de Meta (`LIMITE_MESSAGE_META`), jamais plus de 500. Les lignes viennent de l'écran (`lignesVente`, ce fichier
  n'importe rien).
- **UNE fonction pour les deux chemins** (`envoyerRecuDuNumeroBmi`,
  Ventes.jsx) : le DÉTAILLÉ d'abord, le COURT (`recu_vente`) s'il ne part pas
  (pas encore approuvé…), UNE écriture dans 📲 WhatsApp sur celui qui est
  parti ; en formation on ne tente pas le second.
- **Le bouton de la LIGNE part désormais du numéro BMI** (`envoyerRecuLigne`),
  **après une question** (« Envoyer le reçu N° … à X (numéro) du numéro
  WhatsApp BMI ? » — la règle des relances). Sans numéro sur la vente ou en
  formation : WhatsApp s'ouvre avec le reçu COMPLET, sans question, comme
  avant. Si le numéro BMI échoue : le motif en français, puis le reçu
  complet sur l'appareil. Parti en court : l'écran dit que la liste manque.
  Le reçu complet est écrit UNE fois (`texteRecuComplet`, impression.js ;
  `recuWhatsApp` l'ouvre).
- **L'encaissement ne change pas de nature** : toujours sans question et sans
  repli, il tente simplement le détaillé d'abord.
- **À faire par Timo : créer `recu_vente_detail` chez YCloud** (utility, fr).
  D'ici l'accord de Meta, le court part à sa place. Banc ㉘ (546), éprouvé
  en remettant quatre fautes (ordre inversé, question retirée, retour à la
  ligne dans la liste, limite retirée). Trois contrôles RETOURNÉS (quatorze
  modèles, onze lignes, l'envoi de Ventes dans une fonction commune).
  Rien à coller dans Supabase.

### 🔒 LES REÇUS DE VENTE ET LES BONS NE SE LISENT PAS PAR TOUT LE MONDE DANS 📲 WHATSAPP (26/09/2026)
- Timo : « les messages des reçus vente et reçu vente détaillé ne doivent pas
  être lus par tout le monde dans l'app BMI… à part celui qui a vendu et les
  administrateurs », puis **« a non · b moi seul · c reprise et retour aussi »**.
- Avant : la ligne du fil portait tout (montant, articles, paiement) et la
  conversation (au support, le reçu ne la donne à personne) descendait chez
  tout le personnel qui a 📲 WhatsApp.
- **Modèles privés** (`MODELES_PRIVES`, lib/whatsappModeles.js) :
  `recu_vente`, `recu_vente_detail`, `bon_reprise`, `bon_retour`. ⚠ **PAS**
  `recu_reglement` ni `recu_reservation` (non demandés).
- ⚠⚠ **La ligne RANGÉE ne porte aucun détail** (`messagesAvecLigneEnvoi`) :
  une phrase neutre (`ligneMasquee` : « 🔒 Reçu de vente envoyé au client —
  détail réservé au vendeur et à l'administrateur principal »), `wa_prive`, et
  le lien (`vente_id` ; `bon_numero` + `bon_vente_id` pour un bon — pas
  `vente_id`, sinon les coches de la ligne de 💰 Ventes suivraient le bon).
  Masquer seulement à l'écran ne protégerait rien.
- **Qui lit le détail** (`peutLireLignePrivee`) : **celui qui a envoyé**
  (`de_id` — le vendeur qui a encaissé, ou celui qui a fait la reprise /
  le retour) et **l'administrateur PRINCIPAL seul** (« b : moi seul » — un
  autre administrateur lit la phrase neutre). L'écran recompose le détail
  depuis la vente (`texteLignePrivee`, **`lib/lignesPrivees.js`**) par LA
  MÊME fabrique que l'envoi (`envoisRecuDeVente`, que 💰 Ventes appelle
  désormais ; `bonsDeLaVente` + `envoiBon`) ; le reçu recomposé reprend
  l'avance posée sur la vente (l'état de l'encaissement). Vente absente de
  l'appareil → phrase neutre.
- ⚠ **« a : non »** : les lignes écrites AVANT gardent leur texte en clair
  (aucun nettoyage, aucun SQL).
- Rien à coller dans Supabase. Banc ㉟ (7 contrôles, l'écran RENDU pour le
  vendeur, le principal, un autre administrateur et une autre vendeuse),
  éprouvé en remettant trois fautes (détail rangé en clair, tous les
  administrateurs autorisés, écran qui ignore la règle) : chacune tombe.
  Trois contrôles RETOURNÉS (la fabrique des reçus vit dans lignesPrivees).

### 🧾 LE BON DE REPRISE ET LE BON DE RETOUR PARTENT DU NUMÉRO BMI (25/09/2026, « lance les deux bons »)
- Timo : « le bon de retour et de reprise n'envoie pas le message WhatsApp
  automatiquement par le numéro de BMI » — pas une panne : construits le
  14/09 pour ouvrir WhatsApp sur l'appareil, jamais repris ensuite. Avec
  l'exemple du bon d'EZO ENERGY, il a voulu **la forme du bon imprimé**.
- **`bon_reprise`** (UTILITY, 12 trous : boutique, adresse, téléphone, n°,
  date, reçu d'origine, client, article, motif, valeur, réglé, établi par) et
  **`bon_retour`** (UTILITY, 11 trous : …, article, motif, frais, établi par)
  — `TEXTE_BON_REPRISE` / `TEXTE_BON_RETOUR`, `envoiBon`, `reglementReprise`,
  `fraisRetour` (lib/whatsappModeles.js). Plusieurs lignes dans le modèle,
  jamais dans un trou. ⚠ **La dernière ligne est « Merci de votre confiance.
  BMI TOGO », JAMAIS le mot de la boutique** (« Les articles vendus ne sont
  ni repris, ni échangés » contredirait un bon de reprise). Pas de ligne de
  formation (rien ne part en formation). Adresse vide → « Lomé, Togo »,
  téléphone vide → numéro BMI, client vide → « Non renseigné ».
- ⚠ **UN bon = UN article**, quelle que soit la quantité (une reprise et un
  échange ne prennent qu'un article) : trois articles rendus = trois bons,
  trois messages. Grouper plusieurs articles dans une reprise n'a pas été
  demandé (proposé seulement si ça arrive souvent).
- **Juste après la reprise ou l'échange** : le bon part TOUT SEUL, sans
  question et sans repli (la règle des reçus), la note sous le titre le dit
  (`data-recu-whatsapp`) ; déjà parti, « Envoyer par WhatsApp » ne s'offre
  plus, il reste Imprimer / Plus tard. **Depuis le bouton 🧾 de la ligne** :
  une QUESTION, puis le numéro BMI ; échec → le motif en français, puis le
  bon complet sur l'appareil ; sans numéro ou en formation → l'appareil,
  comme avant. UNE fonction (`envoyerBonDuNumeroBmi`, Ventes.jsx) ; le mur =
  la BOUTIQUE de la vente ; la ligne du fil ne donne la conversation à
  personne.
- **À faire par Timo : créer les deux modèles chez YCloud** (utility, fr),
  avec les textes du message du 25/09. Si Meta refuse pour « trop de trous »,
  on retire l'adresse et on recrée sous un AUTRE nom. ~4 F le bon.
- Banc ㉙ (`verifier-whatsapp`, 564), éprouvé en remettant cinq fautes (le
  mur ouvert, l'envoi automatique retiré, la question retirée, la limite
  remise à 250 puis la place sous 1 024 ignorée, l'adresse vide) : chacune
  tombe. Deux contrôles RETOURNÉS (seize modèles, treize lignes) et un de
  `verifier-cloisonnement` (proposerBon avec `apresGeste`). Rien à coller.

### 📄🔑 LE PREMIER DEVIS D'UN CLIENT : SES ACCÈS PUIS LE DEVIS, EN DEUX MESSAGES DU NUMÉRO BMI (25/09/2026)
- Timo : « LES DEVIS NE PARTENT TOUJOURS PAS AVEC LE NUMÉRO DE BMI ». La
  cause était NOTRE règle du 19/09 : le **premier** devis d'un client jamais
  contacté partait à la main, parce qu'il porte les codes.
- ⚠⚠ **UN SEUL MODÈLE « DEVIS + ACCÈS » EST IMPOSSIBLE CHEZ META** : essayé
  sous trois noms le 25/09/2026 (`devis_premier` en marketing, `devis_acces`
  en utility, `acces2`) → **refusé trois fois** (INCORRECT_CATEGORY). Meta ne
  mélange pas une OFFRE et des ACCÈS. Timo a supprimé `devis_premier` ; il a
  été RETIRÉ du code (une règle qui ne commande plus rien ne reste pas).
  **Ne pas le reproposer, sous aucun nom.**
- **La règle, telle que Timo l'a reformulée** : « un nouveau client… les
  accès s'envoient automatiquement avec le modèle espace et, à une seconde
  phase, le devis avec devis disponible… l'utilisateur voit juste deux
  messages envoyés » → « lance ».
  - **Ses accès déjà partis** (`accesDejaEnvoyes`, lib/whatsappModeles.js :
    `clientDejaContacte` OU une ligne `espace` dans le fil qui porte
    `wa_acces.client_id` — création du compte, « ↻ Renvoyer ») → le devis
    part **SEUL** par `devis_disponible` (~14 F). On ne paie pas deux fois.
  - **Jamais partis** (client tapé dans le devis) → `espace` **D'ABORD**
    (`sansRepli`, sinon WhatsApp s'ouvrirait deux fois), puis
    `devis_disponible` (~28 F en tout). La ligne d'accès s'écrit dans
    📲 WhatsApp **masquée** (`messagesAvecLigneAcces`, règle du 23/09).
  - ⚠ **Si `espace` ne part pas** (formation, réseau, refus, mot de passe
    qu'on ne sait pas recalculer) → le devis ne part **PAS** non plus du
    numéro BMI : WhatsApp s'ouvre avec le texte d'avant, codes compris
    (`premierContact`), et le motif se dit en français sauf s'il est attendu.
    Sinon le client recevrait un lien vers un espace où il ne saurait pas
    entrer.
  - Le mur ne change pas : l'espace du DEVIS, calculé UNE fois pour les deux
    envois.
- `espace` est de nouveau le **SEUL** modèle qui porte un secret. Banc ㉚
  (`verifier-whatsapp`, 572), éprouvé en remettant quatre fautes (`espace`
  envoyé à un client qui a déjà ses accès, le devis parti du numéro BMI sans
  les accès, la ligne `wa_acces` ignorée, `espace` avec repli) : chacune
  tombe. Contrôles RETOURNÉS : seize modèles, treize lignes, le secret, le
  repli, l'espace, la ligne du fil, l'import de Partages. Rien à coller.

### 🧾 LA PROFORMA PART DU NUMÉRO BMI — `proforma` (30/09/2026, le texte de Timo)
- Timo : « pour l'envoi des proforma, pas de modèle YCloud ? » (non : WhatsApp
  s'ouvrait sur l'appareil, PDF à joindre), puis SON texte. Modèle
  **`proforma`** (MARKETING — une offre, comme un devis), **huit trous** :
  client, n°, date, boutique, **articles sur UNE ligne** (`listeArticlesRecu`,
  la règle du reçu détaillé, sous les 1 024 caractères), total, **fin de
  l'offre** (jour + 15, `finDeValidite`), téléphone de la boutique (sinon le
  numéro BMI) — `TEXTE_PROFORMA` / `envoiProforma` (lib/whatsappModeles.js).
  ⚠ Son lien collé en « [www.bmitogo.com](…) » est écrit `www.bmitogo.com`.
- 💰 Ventes → « 🧾 Proforma WhatsApp » : **le PDF d'abord**, puis UNE question,
  puis le numéro BMI ; la ligne entre dans 📲 WhatsApp **sans donner la
  conversation** (comme un reçu) et **n'est PAS privée** (pas demandé). ⚠ Le
  mur = la BOUTIQUE de la proforma. Sans numéro, en formation, ou refus
  (modèle pas encore approuvé…) : l'ouverture d'avant, texte complet, PDF à
  joindre, motif dit AVANT. Refus de la question = rien ne part (proforma et
  PDF déjà faits). **À faire par Timo : créer `proforma` chez YCloud**
  (marketing, fr). ~14 F. Banc ㊴ (8), éprouvé (le mur, le numéro). Deux
  contrôles RETOURNÉS (vingt et un modèles, les modèles à ligne). Rien à coller.

### 📲 LE PV, L'AVENANT, L'ACCUEIL ET LA RELANCE D'UN PROSPECT PARTENT DU NUMÉRO BMI (01/10/2026, « a, NON pour l'accueil », « Lance »)
- Timo : « y a-t-il encore des messages WhatsApp sans modèle Méta ? » →
  inventaire, puis quatre modèles **créés par lui chez YCloud** (textes dans
  lib/whatsappModeles.js, MOT POUR MOT, avec le bloc e-mail / numéros / site) :
  **`lien_signature_pv`** (UTILITY : nom, installation en minuscules, CODE du
  lien), **`avenant_reserves`** (UTILITY : nom, n° du PV, code),
  **`accueil_prospect`** (MARKETING : nom), **`relance_prospect`** (MARKETING :
  nom, employé, PROJET — **sa version** : retour à la ligne après « {{3}} : »
  et « Etes » sans accent ; s'il la corrige chez YCloud, corriger ici).
  ⚠ **Le début de l'adresse du lien est FIXE dans le modèle** ; seul le code
  est un trou. ⚠ **La ligne du fil ne porte JAMAIS le code** (une clé de
  signature).
- 🏠 Clients installés : 🏁 Marquer terminé, 📤 Envoyer pour signature,
  📤 Avenant passent par `envoyerDuNumeroBmi` (UN chemin) ; le mur = l'espace
  du CHANTIER ; la ligne ne donne la conversation à personne. Repli = le texte
  du modèle (`texteEnvoi`) ; « Déclarer terminé » garde son annonce AVANT,
  signature et avenant restent sans fenêtre de plus (décision « b » du 29/09).
- 🧲 Prospects — **décision « a »** : une liste **« Projet »** sur la fiche
  (les métiers de ⚙ Paramètres sans « Autre », plus « ✏️ Autre… » tapé ;
  `projet`, rien à coller), lue sous la catégorie (« 🎯 »), cherchée, changée
  par « 🎯 Projet ». **La relance le NOMME** (`projetDansLaPhrase` :
  « d'installation solaire », « de portail ou de garage », « de forage »,
  « d'éclairage ») ; s'il manque, il est DEMANDÉ une fois et gardé ; sans
  projet, aucune relance ne part. **UNE question avant** (la règle des
  relances). ⚠ **« Nature du chantier / besoin » ne part JAMAIS au client**
  (notes internes). **« NON pour l'accueil »** : l'accueil ne nomme pas le
  projet. L'accueil part du numéro BMI sans question (annonce AVANT gardée
  pour le repli, décision « a » du 29/09). Les deux lignes du fil donnent la
  conversation au commercial si elle n'est à personne. Le mur = la FICHE
  (`p.formation`).
- Les textes de comptesClients.js (`envoyerAccueilProspectWhatsApp`,
  `envoyerRelanceProspectWhatsApp`) sont RETIRÉS. Restent sur l'appareil, par
  décision : identifiants d'un employé, parrainage, 🔒 Mes données (le client
  écrit), conversations vides (agent, réparateur, employé). Banc ㊵
  (`verifier-whatsapp`, 13 contrôles), éprouvé en remettant cinq fautes (le mur
  ×3, le code dans la ligne, la question retirée, le projet pas cherché) ;
  contrôles RETOURNÉS (vingt-cinq modèles, les modèles à ligne, ㊱ ×3, et
  trois de `verifier-cloisonnement`). Rien à coller dans Supabase.

### 📲 UNE VENTE SANS NUMÉRO DEMANDE D'ABORD (25/09/2026, décision « 1 »)
- Timo : « une vente sans numéro devrait demander au vendeur d'ajouter le nom
  et le numéro du client… ou continuer sans les informations du client ».
  Deux choix proposés — toujours, ou seulement au-dessus d'un montant — et il
  a pris **« 1 » : TOUJOURS**, même pour un câble à 800 F.
- Dans `encaisserVente` (Ventes.jsx), après les contrôles et **avant toute
  écriture** : si `numeroManquant(f.tel)` (moins de 8 chiffres — « +228 » seul
  ne vaut pas un numéro), `uChoix(QUESTION_SANS_NUMERO, [CHOIX_AJOUTER_CLIENT,
  CHOIX_CONTINUER_SANS])`. **« Ajouter le client » n'enregistre RIEN** : retour
  au formulaire, curseur dans la case Client (la case est remontée avec
  `autoFocus`, `focusClient`). Annuler = rien non plus. « Continuer sans » =
  la vente d'avant, sans reçu WhatsApp. Un devis encaissé (`origineDevis`)
  n'est pas questionné : son client a son compte et son numéro.
- ⚠ Le prix, dit à Timo avant : **un clic de plus à chaque vente anonyme**.
  Les anciennes ventes sans numéro ne sont pas touchées (le bouton de la ligne
  ouvre toujours le reçu complet sur l'appareil) — modifier une vente
  encaissée n'a pas été demandé.
- Banc (549), éprouvé en retirant la question et en laissant « Ajouter »
  enregistrer : le contrôle tombe. Rien à coller.

### 💙 LE MOT DE FIDÉLITÉ DE 👥 UTILISATEURS PART AUSSI DU NUMÉRO BMI (25/09/2026, décision « a »)
- Timo : « il reste les messages WhatsApp dans utilisateur… ça ouvre toujours
  le WhatsApp sur l'ordinateur » (les modèles `mot_fidelite` /
  `mot_fidelite_simple` venaient d'être approuvés). Sur la fiche d'un CLIENT,
  le logo vert passe par `envoyerFidelite` (Utilisateurs.jsx) : la même chaîne
  que 📋 Clients — question, `mot_fidelite` (un client ici A un compte),
  repli sur le texte du modèle avec le motif en français, ligne dans
  📲 WhatsApp qui donne la conversation à celui qui envoie si elle n'est à
  personne. ⚠ Le mur = ce qu'EST le compte du client
  (`estCompteFormation(db, u)`), jamais celui de qui clique. Sur un EMPLOYÉ :
  conversation vide sur l'appareil, comme avant.
- ⚠⚠ **LE TEXTE RÉGLABLE (⚙ Paramètres → 💬 Mot de fidélité, 16/09) EST
  RETIRÉ** — `MESSAGE_FIDELITE_DEFAUT`, `messageFideliteRegle`, `texteFidelite`
  et le champ `message_fidelite` ne sont plus lus. La phrase d'un modèle vit
  chez Meta : pour la changer, un nouveau modèle chez YCloud. Ne pas remettre
  un réglage qui ne part pas chez le client. `roleAvecArticle` reste (refus
  d'un identifiant pris). Contrôles RETOURNÉS dans les deux bancs, éprouvés.

### 🤖 L'ASSISTANT DU NUMÉRO WHATSAPP BMI — SANS IA, BRANCHÉ SUR LA BASE (24/09/2026)
- Timo : « on peut implémenter un assistant aussi avec les API WhatsApp avec
  ce même numéro ? », puis les recommandations de ChatGPT (trois niveaux),
  puis **« Lance »** avec les trois décisions ÉCRITES PAR LUI : les **huit
  lignes du menu** (☀️ solaire · 🚪 garage · 🏠 domotique · 🌬️ VMC · 🛒
  produits · 🧾 devis · 🔧 SAV · 👨‍💼 conseiller), **ce que l'assistant a le
  droit de dire** (prix et disponibilité quand la base les connaît,
  caractéristiques de la fiche, préparer une demande de devis ; « il ne doit
  jamais inventer un prix, un stock, un délai ») et **le message d'accueil,
  mot pour mot** (`TEXTE_ACCUEIL`). Règle pure **`lib/assistantWhatsapp.js`**
  (un seul import : la règle commune de recherche `correspond`), lue par le
  serveur `api/whatsapp-entrant.js` ; porte YCloud écrite UNE fois
  (`api/_ycloud.js`, la clé n'est lue que là et dans whatsapp-media).
- **C'ÉTAIT LE NIVEAU « MENU À CHIFFRES », PAS L'IA** — on lui a proposé l'IA
  ensuite, « une fois qu'on aura vu ce que les clients écrivent vraiment ».
  ~~Rien ne sort du Togo : aucun service extérieur ne lit le message du
  client. Ne pas construire l'IA sans sa demande.~~ **RETOURNÉ le 24/09/2026
  au soir** : il l'a demandée (« il doit arriver à discuter comme un
  humain ») — voir le § « 🗣 L'ASSISTANT QUI DISCUTE » plus bas. Le menu
  reste ENTIER, comme repli et comme mode au choix.
- ⚠⚠ **DEUX RÉSERVES DITES AVANT DE CONSTRUIRE, et tenues** : (1) **la DETTE
  n'est JAMAIS communiquée** — ChatGPT voulait « une authentification
  préalable », ce qui voudrait dire faire circuler un identifiant ou un mot
  de passe dans WhatsApp ; le client a son espace, l'assistant l'y renvoie ;
  (2) **garage, domotique, VMC ne sont pas des métiers de l'application** :
  l'assistant PRÉSENTE l'activité (ses mots) et propose 5 / 6 / 8, il ne
  cherche rien dans la base pour elles. Le banc interdit les mots « dette »,
  « crédit », « solde », « mot de passe » dans TOUT ce qu'il dit.
- ⚠⚠ **QUAND IL SE TAIT** (`decisionAssistant`, la règle qui empêche un robot
  de parler à la place d'une personne) : réglage coupé ; **conversation qui A
  UN PROPRIÉTAIRE** (confiée, ou née d'un devis parti du numéro BMI — c'est à
  cette personne que le client parle, décision de l'étape 2) ; **un EMPLOYÉ
  a répondu il y a moins de 24 h** (réponse libre OU modèle parti de
  l'application) ; **conseiller / SAV / demande de devis posés il y a moins
  de 24 h**. Passé 24 h sans un mot de BMI = nouvelle conversation, il
  accueille à nouveau ; « menu » ou « 0 » le fait toujours revenir. ⚠ À
  dire à l'équipe : un client qui répond DEUX JOURS après un employé reçoit
  l'accueil du robot — c'est le prix de « il revient tout seul ».
- **Ce qu'il fait** : accueil → chiffre ; **5** : le nom d'un article →
  `articlesPourAssistant` (boutiques **RÉELLES seulement**, le mur), recherche
  par LA règle commune, au plus 6 lignes, **« disponible » ou « sur
  commande », JAMAIS la quantité** (un article cité ne porte que nom,
  catégorie, boutique, prix, oui/non, tension — le banc lit les clés) ; le
  stock se calcule comme `stockActuel` (`stockDepuisLignes`, calculs.js
  n'est pas lisible par le serveur — le banc exerce la même formule) ; **6** :
  le besoin en un message (+ le nom si le numéro est inconnu), puis **une
  fiche 🧲 Prospects** (`construireDemandeDevis`, catégorie « Assistant
  WhatsApp », commercial = l'assistant, **RÉELLE : aucune marque formation**)
  — **jamais un devis** (il engage BMI, il est signé) ; **7** et **8** : il
  passe la main. Une photo sans un mot → une personne regarde. Un texte
  incompris → « je n'ai pas compris » + le menu court, même étape.
- **Sa ligne dans le fil** (`ligneAssistant`) : SORTANTE, `de_id` =
  `assistant-bmi`, **sans propriétaire** (il ne s'approprie rien — seul
  « 🔁 Confier »), `wa_assistant.etape` = SA mémoire (c'est là que la règle
  relit où l'on en est, plus `memoire.besoin` entre le besoin et le nom) ;
  elle **n'ouvre pas la fenêtre de 24 h** et **ne compte pas comme non lue**.
  📲 WhatsApp la montre du côté de BMI mais **pas comme une personne** :
  cadre clair, étiquette « 🤖 Assistant BMI TOGO » (`data-assistant`).
- ⚠⚠ **RIEN N'EST ÉCRIT TANT QUE LE MESSAGE N'EST PAS PARTI** (`repondreParAssistant`) :
  l'envoi précède l'écriture, un refus de WhatsApp part dans le journal du
  serveur et rien ne s'écrit ; un assistant qui trébuche ne perd jamais le
  message du client (déjà écrit). Les ventes ne sont lues QUE pour chercher
  un article. **Notifications** : personne n'est prévenu tant que le robot
  garde la main (menu, prix) ; dès qu'il PASSE LA MAIN ou se tait, on
  prévient comme avant (titre « 👨‍💼 Demande un conseiller » / « 🧾 Demande
  de devis »).
- ⚠⚠ **DÉFAUT RÉPARÉ AU PASSAGE (21/09 → 24/09)** : le webhook lisait le
  propriétaire par une boucle MAISON qui ignorait la marque « rendue à
  tous » (`MARQUE_RENDUE`) — au message suivant du client, l'ANCIEN
  propriétaire était reposé, **la conversation se reconfiait toute seule**.
  Il lit maintenant LA règle (`proprietaireDe`), et le repli par le devis ne
  rejoue pas sur une conversation rendue (`filMuet`). Dit à Timo.
- ⚠⚠ **« LA RÈGLE EST TROP RIGIDE » (capture Timo, 24/09/2026, une heure
  après la mise en service — et le premier vrai échange PROUVAIT que la
  chaîne YCloud marche) : « Je veux un devis » tapé à l'étape « nom d'un
  produit » a reçu « Je ne trouve pas « Je veux un devis » dans notre base ».
  « Il devrait se référer à sa liste de sélection pour voir s'il y a un mot du
  client qui concorde avec sa liste. » Depuis, **un MOT est un choix comme un
  chiffre** (`MOTS_CLES` / `choixParMots` / `comprendreLibre`) : à l'accueil,
  au menu et à l'étape produit, on regarde d'abord si un mot du client désigne
  une ligne (conseiller, panne → SAV, devis, prix, solaire, garage…), puis on
  cherche l'article dans le stock (**après avoir retiré les mots vides**,
  `motsUtiles` : « combien coûte le panneau 400 » → « panneau 400 »), puis
  une activité — « je ne trouve pas » n'arrive qu'après, et il DIT les mots
  de sortie (« devis », « conseiller »). ⚠ **Un GESTE prime sur une
  activité** (« je veux un devis solaire » = un devis) ; **mot ENTIER**
  (« panne » ne réveille pas « panneau ») ; et **là où le client DÉCRIT**
  (son besoin, son nom) **rien n'est interprété**. Un premier message qui
  porte un mot du menu va droit à sa ligne, sans l'accueil. Le serveur
  charge le stock pour tout message LIBRE à ces trois étapes (jamais pour un
  chiffre). Éprouvé en ne lisant plus les mots : cinq contrôles tombent ;
  deux contrôles RETOURNÉS (le premier message, la phrase « je ne trouve pas »).
- **Le réglage** : ⚙ Paramètres → 🤖 Assistant du numéro WhatsApp BMI,
  administrateur PRINCIPAL seul, champ `assistant_wa` sur les boutiques (une
  politique, comme la durée de conservation — **rien à coller**), **allumé
  tant que personne ne l'a coupé**. L'écran montre son mot d'accueil tel quel.
- **Coût** : ~4 F par réponse (1 000 offertes par mois à partir du 1er
  octobre 2026) — un client qui parcourt le menu coûte trois ou quatre
  messages. **Rien à coller dans Supabase** : des lignes de plus dans
  `messages` et `prospects`, que `securite-27` à `-30` savent déjà ranger.
- **Le banc** (`verifier-whatsapp` ⑳, 388) exerce la règle, lit le serveur,
  l'écran, le réglage, et REND l'écran avec une ligne du robot ; **éprouvé**
  en remettant quatre fautes (conversation confiée ignorée, mur des boutiques
  de formation ouvert, écriture avant l'envoi, boucle maison du
  propriétaire) : à chaque fois des contrôles tombent. Trois contrôles
  RETOURNÉS (la clé et le code de refus vivent dans `_ycloud.js`). ⚠ Deux
  contrôles ont crié à tort le jour même : le mot « VITE_ » dans un
  COMMENTAIRE (on retire les commentaires avant de chercher — quatrième
  fois), et **« https:// » ressemble à un commentaire** : l'adresse se
  cherche dans le fichier BRUT.

### 🧲 LA DEMANDE DE L'ASSISTANT SE PREND EN CHARGE, ET SON DEVIS SOLAIRE SE PRÉPARE (24/09/2026, « 1 et 2 »)
- Timo, capture de la fiche de MANDA (« 2 clim de 1,5hp 8h par jour 10
  ampoule de 15w toute la nuit Un congélateur de 200w branché h24 ») :
  **« comment reprendre ce devis ? et est-ce pas possible d'utiliser l'outil
  de dimensionnement pour envoyer un devis solaire au client en même
  temps ? »** Trois niveaux proposés ; il a dit **« 1 et 2 »**. Le 3 —
  l'estimation automatique envoyée dans WhatsApp par le robot — **n'est pas
  construit** ; le devis officiel (cachet, signature « Pour BMI Togo ») ne
  part JAMAIS sans qu'une personne l'ait relu. Ne pas le construire sans lui.
- ⚠⚠ **LE DÉFAUT TROUVÉ EN RÉPONDANT** : la fiche créée par l'assistant
  porte « Assistant BMI TOGO » comme commercial — **qui n'est personne**. Un
  commercial ne voit que SES fiches (`p.commercial === profile.nom`) : il ne
  la voyait même pas ; et « Convertir » (admin ou commercial rattaché) n'était
  possible qu'à l'administrateur. Pire que ce que j'avais dit.
- **« 🙋 Prendre en charge »** (règle pure lib/prospects.js :
  `estDemandeAssistant`, `critiquePriseEnCharge`, `prendreEnCharge`) : une
  demande de l'assistant (`source` = `assistant_whatsapp`, pas de `pris_le`)
  se voit de TOUS ceux qui ont l'onglet, dans l'espace regardé ; le premier
  qui clique en devient le commercial (`pris_le`, `pris_par_id`), **une seule
  fois** — ensuite c'est une fiche ordinaire. Badge violet « 🤖 Demande de
  l'assistant WhatsApp » sous le nom.
  ⚠ **LE COUPLE : `securite-32`** — securite-6 refuse tout changement de
  commercial hors admin / resp. com / chef avec le pouvoir ; sans ce script le
  clic partait, la base disait non, **tout le lot restait coincé**. Il
  REPREND la fonction des prospects de securite-6 en entier et n'ouvre qu'UNE
  porte (`prise_pour_soi` : source assistant, pas encore prise, le nouveau
  commercial = `nom_jeton()`). **C'est le seul à coller.** Le banc SQL
  (`tester-devis-chantiers`, **123**) le rejoue, LIT sa phrase de
  vérification (`VERIF32`, sans apostrophe), et éprouve les refus (pour un
  autre, déjà prise, un prospect ordinaire) ; éprouvé en ouvrant la porte à
  tout prospect : deux essais tombent. **Collé par Timo le 01/10/2026 (`true | true`).**
- **« 🔆 Préparer le devis »** (sur sa fiche : admin ou commercial rattaché,
  `refuserSaufProprietaire` revérifié dans le geste) : les appareils sont
  **LUS dans le besoin** par la règle pure **`lib/besoinSolaire.js`**
  (`lireAppareils`, avec le VRAI catalogue `catalogueAppareils(db, profile)`),
  et le volet solaire s'ouvre **pré-rempli**, par le chemin d'un devis repris
  (`onPreparerDevis` → `setDevisAReprendre` + onglet dimensionnement, comme
  « Transformer en devis » de 💰 Ventes) ; le client = son compte s'il existe
  (**`comptesAvecCeNumero`, le mur — jamais db.users**), sinon nom + numéro,
  créé à l'envoi. La fenêtre de confirmation DIT ce qui a été lu et ce qui ne
  l'a pas été (`resumeLecture`). **C'est un pré-remplissage, jamais un
  devis** : le vendeur relit, corrige, envoie.
  - La lecture, sur la phrase de MANDA : 2 × Climatiseur 1,5 CV (variante du
    catalogue par les chevaux), 8 h · 10 × Ampoule LED **15 W (la puissance
    ÉCRITE prime sur celle du catalogue)**, « toute la nuit » = 12 h · 1 ×
    Congélateur 200 W, « h24 » = 24 h. Un nombre n'est une QUANTITÉ qu'en
    tête ou devant un mot du catalogue (« télé 55 pouces » n'ouvre pas un
    appareil « pouces ») ; « jour et nuit » / 24h / en continu = 24.
  - ⚠⚠ **RIEN D'INVENTÉ** : un segment que le catalogue ne connaît pas n'est
    un appareil que s'il porte une puissance (« 2 machines bizarres 300w »,
    marqué non reconnu) ; « électrifier une maison 4 pièces » donne une liste
    VIDE, et la phrase le dit. Heures ou puissance absentes = case vide, pas
    un chiffre deviné. Éprouvé en gardant les inconnus sans puissance : le
    contrôle tombe.
- **À l'envoi du devis**, la fiche du prospect garde le compte et le devis
  (`prospectAvecDevis`, dans `useEnvoiDevis` APRÈS que le message est parti)
  **sans être marquée client** — il n'a pas dit oui ; c'est « Convertir » ou
  l'encaissement qui le fait. ⚠ Et **« Convertir » sur un numéro qui a DÉJÀ
  un compte** (créé au devis, par exemple) **rattache la fiche** au lieu de
  s'arrêter sur « Rien n'a été recréé » — avant, le prospect restait dans la
  file pour toujours.
- **Le banc** (`verifier-whatsapp` ㉑, 403) exerce la lecture sur la phrase
  de Timo, la prise en charge, le couple (le mot `assistant_whatsapp` dans
  l'assistant, la règle et le SQL ; la porte unique du SQL), lit l'écran,
  App.jsx et Partages.jsx ; **éprouvé** en remettant trois fautes (les
  demandes invisibles, l'inconnu sans puissance gardé, la porte SQL ouverte à
  tout prospect) : à chaque fois des contrôles tombent. `lib/prospects.js`
  et `lib/appareils.js` ne sont pas lisibles par Node : `scripts/_entree-prospects.mjs`
  les réunit par esbuild.
- **Rien d'autre à coller que `securite-32` (collé le 01/10/2026)** : `source`, `pris_le`, `pris_par_id`,
  `client_user_id`, `devis_id` sont des champs de la fiche prospect.

### 🗣 L'ASSISTANT QUI DISCUTE — L'IA BRIDÉE PAR LES OUTILS ET PAR LE JUGE (niveau 3, 24/09/2026)
- Timo, une heure après la prise en charge des demandes : **« L'assistant
  doit être plus intelligent et interagir avec les clients, que de balancer
  des messages et que le client choisisse des numéros. Il doit arriver à
  discuter comme un humain. »** Trois décisions lui ont été demandées avant
  de construire, et il a répondu **« Lance avec ces trois réponses »** :
  **(1)** les messages des clients peuvent être lus par un service extérieur
  (hors du Togo), la démarche **IPDCP** est de son côté ; **(2) Claude,
  d'Anthropic** ; **(3)** vouvoiement, français simple, « je suis l'assistant
  de BMI TOGO », **jamais se faire passer pour une personne**. Règle pure
  **`lib/assistantIA.js`** (un seul import : lib/assistantWhatsapp.js — ni
  réseau, ni `db`) ; porte réseau **`api/_assistantIA.js`** ; le webhook
  `api/whatsapp-entrant.js` tente l'IA D'ABORD, le menu à chiffres reprend
  dès qu'elle échoue.
- ⚠⚠ **L'IA NE SAIT RIEN TOUTE SEULE.** Tout ce qui est un FAIT vient de
  l'application par **TROIS outils** que le SERVEUR exécute (`OUTILS_IA` /
  `executerOutil`) et rien d'autre : `chercher_article` (LA règle commune de
  recherche, prix et « disponible / sur commande », **jamais la quantité** —
  le banc lit les clés rendues), `enregistrer_demande_devis` (**la MÊME
  fabrique** de fiche 🧲 Prospects que le menu, réelle, au nom de
  l'assistant ; refusée sans besoin, refusée sans nom pour un inconnu, le nom
  du COMPTE prime pour un client connu), `passer_conseiller` (conseiller /
  sav / paiement). Un outil inconnu ne fait rien.
- ⚠⚠ **ON NE SE FIE PAS À LA CONSIGNE, ON VÉRIFIE** (`garderReponse`, le
  juge) : une réponse est **JETÉE** si elle cite **un montant en francs
  qu'aucun outil n'a donné** (`montantsCites` contre `effets.prix` — un prix
  inventé, et même un prix CALCULÉ, est une faute au nom de BMI), si elle
  porte un **sujet réservé** (dette, crédit, solde, mot de passe,
  identifiant, montant dû — `MOTS_INTERDITS_IA`, **sans `\b`** : en
  JavaScript il ne connaît que l'ASCII et « montant dû » passait au travers),
  si elle est vide ou trop longue (1 500 caractères). Puis `reponseDepuisIA`
  décide ce qui PART : jugée bonne → telle quelle ; **sujet réservé → la
  phrase fixe** `REPONSE_SUJET_RESERVE` (espace client + conseiller) et une
  personne prend le relais ; jetée MAIS un outil a **enregistré une demande**
  ou **passé la main** → **la phrase fixe du menu** (`texteDemandeEnregistree`,
  `TEXTE_RELAIS_CONSEILLER`, exportées de lib/assistantWhatsapp.js — rien de
  ce qui a été FAIT n'est perdu, rien de ce qui a été DIT de travers ne
  part) ; jetée sans effet → `null`, **le menu reprend**. Le juge s'applique
  aussi à nos phrases fixes (le banc les passe toutes).
- ⚠⚠ **LE TEXTE D'ACCUEIL EST CELUI DE TIMO, ET IL NE DIT PLUS « HORS DU TOGO »
  (24/09/2026 au soir)**. Sa capture du premier vrai échange : « dis plutôt
  👋 Bonjour et bienvenue chez BMI TOGO ! / 🤖 Je suis l'assistant virtuel… /
  👤 À tout moment, écrivez « conseiller »… / Comment puis-je vous aider
  aujourd'hui ? » — mot pour mot dans `PHRASE_PRESENTATION`. On lui a rappelé
  que la mention « lus par un service hors du Togo » venait de SA décision du
  matin ; réponse : **« je ne veux pas le texte de traité hors du Togo »**.
  Retirée partout côté client (présentation ET le menu de repli —
  `MENTION_SERVICE_EXTERIEUR` et `avecMention` sont partis) ; ⚙ Paramètres dit
  à l'administrateur que le client n'en est pas informé. **Ne pas la remettre
  sans lui.** ⚠ La question finale s'affiche aussi quand le client a déjà posé
  la sienne (la réponse suit juste dessous) : dit, laissé tel quel.
  ⚠ **Premier vrai échange (ESSO, 22:39 → 22:43) : tout a marché** — articles,
  heures demandées, estimation 18,6 kWh juste au calcul près. **Mais « Okay »
  et « Comment vous allez » (22:40) sont restés SANS réponse**, cause NON
  trouvée : les journaux Vercel (offre Hobby) ne se gardent qu'UNE heure, et
  le code lu ne montre pas de cause certaine (piste : la limite de 60 s). Au
  prochain silence, capturer **Vercel → Logs dans l'heure**.
- ⚠⚠ **LA PRÉSENTATION EST POSÉE PAR LE SERVEUR, jamais confiée à l'IA**
  (`PHRASE_PRESENTATION`, ~~avec la mention hors du Togo~~ retirée le soir même, devant la première réponse d'une conversation
  NOUVELLE — `conversationNouvelle(decision)`, l'étape null de
  `decisionAssistant`) : « un programme, pas une personne », **« vos
  messages sont lus par un service informatique situé hors du Togo »**
  (`MENTION_SERVICE_EXTERIEUR`, sa décision 1 : le client doit le savoir),
  « écrivez « conseiller » pour parler à quelqu'un ». La consigne DIT à l'IA
  de ne pas se présenter elle-même. ⚠ **Et si l'IA a LU le message puis que
  le menu reprend** (panne, réponse jetée) sur une nouvelle conversation, le
  menu part avec la mention quand même (`avecMention`, `essaiIA`) : le
  message est parti hors du Togo, on ne le cache pas.
- **UN SEUL BONJOUR, ET LA QUANTITÉ SE DEMANDE** (capture Timo, 25/09/2026 :
  « il y a 2 bonjour dans un seul message… il ne demande pas au client de
  préciser la quantité des équipements »). (1) `consignePour({ client,
  nouvelle })` dit à l'IA qu'au début d'une conversation le serveur a DÉJÀ
  salué (ne pas dire bonjour), et en cours de conversation de ne pas
  resaluer ; **filet** `sansSalutation(texte, nom)` : sur une conversation
  nouvelle, un « Bonjour 👋 » / « Bonsoir ESSO 😊 » de tête part (le mot, le
  NOM du client s'il est connu, ponctuation et emojis) — jamais la suite,
  jamais « Bonjournée » ; une réponse réduite à un salut laisse la
  présentation seule. (2) la consigne exige, pour le solaire, le NOMBRE de
  chaque appareil avant d'estimer (« ne suppose jamais qu'il y en a un
  seul »). ⚠ **C'est une consigne** : si un nombre manque quand même,
  `lireAppareils` compte 1 (règle partagée avec « 🔆 Préparer le devis », où
  le vendeur corrige) — ~~dit à Timo, pas changé sans lui~~ **RETOURNÉ le
  25/09/2026** (Timo : « une ampoule (c'est bon), 1 ampoule (c'est aussi bon),
  les ampoules (ce n'est pas bon), quelques lumières (pas bon aussi) ») :
  `lireAppareils` pose `qteDite` (vrai si un chiffre ou un nombre écrit —
  « un », « une », « dix » — ouvre la ligne), et **`estimationSolaire` REFUSE
  toute ligne à `qteDite === false`** (« Il manque le NOMBRE pour : … »,
  aucun montant permis). ⚠ Seul `false` refuse : une ligne saisie à la main
  n'a pas le drapeau. ⚠ **« 🔆 Préparer le devis » garde 1 d'office**, et
  c'est voulu : là, le vendeur relit et corrige. Éprouvé en retirant le
  refus, puis en marquant le nombre « dit » d'office : les contrôles tombent.
- **« QUE FAITES-VOUS ? » : LE TEXTE DE TIMO, MOT POUR MOT** (24/09/2026 au
  soir, « si le client demande « Que faites-vous ? », il peut répondre : … »).
  `TEXTE_QUE_FAISONS_NOUS` (lib/assistantIA.js) — 🏢 BMI TOGO, ☀️ Énergie
  solaire, 🏠 Automatisation des bâtiments, 🛒 Vente d'équipements, 📍, 👤
  « conseiller » — est DANS la consigne avec l'ordre de le recopier TEL QUEL
  (seule réponse qui peut dépasser 6 lignes). Il passe le juge (aucun
  montant, aucun sujet réservé, 860 caractères). ⚠ C'est une CONSIGNE, pas
  une phrase posée par le serveur : l'IA le recopie, le banc ne peut pas
  garantir qu'elle ne changera jamais un mot. ⚠ Il ne cite pas la VMC (son
  texte) ; la consigne la garde dans les activités. ⚠ En mode 🔢 menu à
  chiffres, « que faites-vous » n'a pas ce texte (le menu montre ses lignes).
- **LES RÈGLES DE SILENCE NE BOUGENT PAS** : c'est le MÊME `decisionAssistant`
  (conversation confiée, employé qui a répondu il y a moins de 24 h,
  conseiller demandé, réglage coupé) qui décide UNE fois, AVANT l'IA ; le
  banc compte l'appel. Une ligne de l'IA porte `wa_assistant.etape = "ia"`
  (sa mémoire est le fil lui-même, `messagesPourIA` : user / assistant en
  alternance, commence et finit par le client, une photo devient « [photo …
  non lisible] », 24 lignes au plus) et **`wa_assistant.ia: true`** — 📲
  WhatsApp l'étiquette « 🤖 Assistant BMI TOGO (IA) ». Après
  `passer_conseiller` ou une demande enregistrée, l'étape est CONSEILLER :
  silence, comme avec le menu.
- ⚠⚠ **RIEN N'EST ÉCRIT TANT QUE LE MESSAGE N'EST PAS PARTI, IA COMPRISE** :
  UN seul `envoyerYCloud` dans `repondreParAssistant`, après l'IA et le menu,
  avant toute écriture (fil, prospect, fiche légère) — éprouvé en faisant
  écrire la fiche prospect avant l'envoi : le contrôle tombe. **La boucle est
  BORNÉE** (`MAX_TOURS_OUTILS` = 4 allers-retours, 5 appels) : un service
  qui redemande un outil sans fin ne coûte pas sans fin. ⚠ Le faux service
  du banc s'arrête de lui-même au 20e appel : la borne retirée donne un ✗
  lisible, pas un banc qui pend (la première version pendait — « un banc
  illisible est un banc qu'on cesse de lire »).
- ⚠⚠ **DEUX VARIABLES VERCEL, côté serveur seulement, JAMAIS `VITE_`** :
  **`ANTHROPIC_API_KEY`** (la clé, créée par Timo sur le site du fournisseur,
  personne d'autre ne la voit) et **`ASSISTANT_IA_MODELE`** (le nom du
  modèle). **Le nom du modèle ne s'écrit PAS dans le code** (règle de la
  maison : aucun nom de modèle d'IA dans un commit, un commentaire, une PR —
  ni dans une constante) : c'est un réglage du serveur, dit à Timo dans le
  message, jamais dans le dépôt. Le banc interdit `claude-…` dans la règle,
  la porte, le webhook et les écrans. Sans l'une des deux variables,
  `configIA().pret` est faux et **le menu répond** — jamais un client sans
  réponse. `vercel.json` donne 60 s au webhook (`maxDuration`) pour attendre
  le service ; la porte coupe à 25 s (`AbortController`).
- **LE RÉGLAGE** : ⚙ Paramètres → 🤖 Assistant, **« 🗣 Conversation par IA /
  🔢 Menu à chiffres »** (`assistant_wa_mode` sur les boutiques, **« ia »
  d'office**, principal seul, revérifié DANS le geste, et la confirmation DIT
  que les messages partent hors du Togo). Le bouton « Couper l'assistant »
  coupe les deux. **Rien à coller dans Supabase.**
- ⚠ **CE QUE ÇA COÛTE** : ~4 F la réponse WhatsApp, plus **quelques francs
  par réponse pour le service d'IA**, facturés par Anthropic (carte bancaire,
  compte à créer par Timo). ⚠ **CE QUE ÇA NE FAIT PAS** : l'IA ne lit ni les
  dettes, ni les devis, ni les comptes ; elle ne calcule aucun prix (une
  multiplication de deux articles est jetée par le juge — c'est le prix de la
  règle « rien d'inventé ») ; elle ne relance jamais (fenêtre de 24 h) ; elle
  ne lit pas une photo (elle le dit et passe la main). **Le personnel voit
  chaque phrase dans 📲 WhatsApp.**
- ⚠ **LA PORTE N'A PAS PU ÊTRE ÉPROUVÉE SUR LE VRAI SERVICE D'ICI** (aucune
  clé, et il ne doit pas y en avoir ici) : le banc (`verifier-whatsapp` ㉒,
  **440**) JOUE le service — un faux `appeler` — et exerce la VRAIE boucle
  (`tool_use` → `executerOutil` → `tool_result` avec le même id, la consigne
  et les trois outils à chaque tour), le juge, la mémoire, le réglage,
  l'écran RENDU avec une ligne de l'IA (nouvelle prop `cleInitiale` de
  📲 WhatsApp, pour le banc seul). **Éprouvé** en remettant cinq fautes (le
  juge des prix retiré, la boucle sans borne, un nom de modèle dans la
  porte, la fiche prospect écrite avant l'envoi, la présentation oubliée) :
  à chaque fois des contrôles tombent. Deux contrôles de ⑳ RETOURNÉS (le
  stock chargé par `chargerArticles`, la phrase de ⚙ Paramètres). **Le
  premier vrai échange dira si la forme de l'appel est juste** : on regarde
  le journal Vercel (« IA indisponible, le menu reprend — … ») avant de
  chercher ailleurs.
- **Le niveau 3 de l'assistant est donc construit** — et le devis officiel
  ne part toujours jamais sans une personne (voir le § suivant pour
  l'estimation, construite le même soir).

- ⚠⚠ **L'ASSISTANT NE DIT JAMAIS CE QUE BMI NE FAIT PAS** (capture Timo,
  30/09/2026 : « Installation de forage » → « ne fait pas partie des services
  de BMI TOGO » — FAUX, les pompes vivent dans le métier Forage). La liste du
  menu (texte de Timo) ne nomme pas tous les métiers ; l'IA en a conclu une
  exclusion, c'est-à-dire un fait de BMI inventé. Trois gestes : la consigne
  l'interdit en toutes lettres (chercher un article, puis devis ou conseiller) ;
  **les métiers réglés dans ⚙ Paramètres** (domaines des boutiques RÉELLES,
  `metiersDesBoutiques`) entrent dans la consigne — un métier ajouté se dit
  sans toucher au code ; et **le juge JETTE** toute réponse qui nie un métier
  (`METIER_NIE`) : un conseiller prend le relais (`TEXTE_RELAIS_CONSEILLER`,
  alerte comprise). Banc ㊳ (8 contrôles), éprouvé. Le menu de Timo n'a pas
  bougé. Rien à coller.

### ☀️ L'ESTIMATION SOLAIRE DE L'ASSISTANT — EN FOURCHETTE, JAMAIS UN DEVIS (24/09/2026)
- Timo : « Devis en pdf ou même une évaluation brève ? » → **le devis PDF
  déconseillé** (il engage BMI : cachet, signature « Pour BMI Togo »,
  validité ; et WhatsApp n'envoie un PDF que depuis une adresse publique, or
  on ne range pas de fichiers dans la base, décision du 20/09) ; **une
  évaluation brève en TEXTE proposée**. Puis, à « de quel chiffre ? » : le
  prix total du matériel, pose comprise. Ses trois réponses : **« 1 valeur
  par défaut, 2 en fourchette, 3 solaire »**. Ne pas reproposer le PDF.
- ⚠⚠ **LA MÊME RÈGLE QUE LE VENDEUR, PAS UNE COPIE.** Le choix du matériel
  (quel panneau, quelle batterie, quel convertisseur, combien, tension et
  type compatibles, régulateur inutile sur un hybride) vivait DANS l'écran
  Solaire.jsx. Il a été DÉPLACÉ, à l'identique, dans **`lib/choixSolaire.js`**
  (un seul import : lib/solaire.js — lisible par le serveur) : l'écran appelle
  `candidatsSolaire` / `choixDuStock`, Partages.jsx importe PUIS réexporte
  (piège du § 5), calculs.js reprend le prix et la longueur du rail
  (`prixRailDesBoutiques`). Le catalogue des 60 appareils a quitté
  lib/appareils.js (qui dépend de calculs.js) pour **`lib/catalogueAppareils.js`**,
  sans import, repris par appareils.js. Trois contrôles de
  `verifier-cloisonnement` RETOURNÉS vers le nouveau fichier (watts utiles aux
  deux endroits, SOLEIL/TENSION d'office, rails × 2,2) ; 1865 toujours au vert.
- **Décision 1 — les valeurs par défaut** : celles de l'écran
  (`REGLAGES_ESTIMATION` : autonomie 1 jour, soleil 5 h, 48 V, lithium) —
  le client ne les voit pas, **c'est la fourchette qui les absorbe**.
- **Décision 2 — la fourchette** : ± 15 % (`MARGE_FOURCHETTE`), en chiffres
  ronds (50 000 F au-delà de 500 000), **le bas arrondi vers le bas, le haut
  vers le haut : l'arrondi ne rétrécit jamais**. Plusieurs boutiques réelles :
  chacune chiffre avec SON stock et SES prix, la fourchette va de la moins
  chère − 15 % à la plus chère + 15 % — on ne choisit pas une boutique à la
  place du client. Le chiffre = articles au prix du stock + fixation (barres
  entamées, supports, étriers) + **pose au pourcentage d'office (10 %)**.
- **Décision 3 — le solaire seulement** : la consigne interdit l'estimation
  pour le garage, la domotique, la VMC ou un produit seul.
- **Le quatrième outil, `estimer_solaire`** (lib/assistantIA.js) : l'IA passe
  les MOTS du client, **l'application les lit** (`lireAppareils`, la règle de
  « 🔆 Préparer le devis ») — l'IA ne fournit jamais une puissance. ⚠⚠ **RIEN
  D'INVENTÉ** : un appareil sans puissance ou sans heures → pas de chiffre, et
  l'outil dit quoi demander ; un panneau, une batterie ou un convertisseur
  introuvable → la boutique ne chiffre pas ; aucune boutique complète → pas
  d'estimation. **Refusé, l'outil ne rend AUCUN montant permis** : le juge
  jetterait tout chiffre. Accepté, il rend EXACTEMENT deux montants permis
  (bas, haut) et une phrase que l'IA recopie (`texteEstimation` : panneaux,
  batteries, convertisseur RETENU, « Comptez entre X et Y »,
  `PHRASE_INDICATIVE` — « estimation indicative, pose comprise ; un
  conseiller BMI TOGO vous confirme le prix exact dans un devis »).
- ⚠⚠ **UN TROU DU JUGE FERMÉ LE MÊME SOIR** : « 5,5 millions de francs » et
  « 500 mille » n'étaient PAS lus comme des montants — l'IA aurait pu écrire
  un prix inventé sous cette forme sans être arrêtée. `montantsCites` les lit
  désormais. Éprouvé en retirant la lecture : le contrôle tombe.
- **L'estimation part SANS guillemets** (Timo, 24/09/2026 au soir : « retire
  les guillemets » — au premier vrai échange l'IA l'avait écrite entre « … »,
  comme une citation). La consigne le demande, et `sansGuillemetsAutour`
  (lib/assistantIA.js) retire quand même les guillemets autour de la phrase
  de l'outil si l'IA en met — la phrase et ses chiffres ne bougent pas, les
  espaces ordinaires / insécables se valent, un autre « … » du texte reste.
- **L'estimation suit sur la fiche 🧲 Prospects** (`estimation_assistant` :
  bas, haut, texte, date — `demandeDevisIA`), même quand la demande est
  enregistrée à un tour SUIVANT (`derniereEstimation` relit la mémoire de la
  ligne de l'assistant, `wa_assistant.memoire.estimation`). La fiche l'AFFICHE
  sous le besoin (`data-estimation-assistant`) : **le vendeur doit savoir quel
  chiffre le client a en tête** — c'est le vrai prix de cette option, dit à
  Timo avant de construire. Une phrase fixe (réponse jetée) ne porte pas
  l'estimation.
- ⚠ **LE MUR** : l'estimation ne regarde que les boutiques RÉELLES
  (`reelles`, api/whatsapp-entrant.js), chacune avec son stock ; le catalogue
  est celui réglé sur une boutique réelle. Éprouvé en ouvrant le mur : le
  contrôle tombe.
- **Le banc** (`verifier-whatsapp` ㉓, **470**) exerce la phrase de MANDA sur
  un stock d'essai (lithium 48 V retenu, jamais la gel 12 V ni le
  convertisseur 24 V), la fourchette, le refus sans heures, le stock
  incomplet, l'hybride, la vraie boucle (estimer puis enregistrer), le mur,
  l'écran ; **éprouvé** par quatre fautes (mur ouvert, appareil sans heures
  accepté, marge à 0, millions non lus) : à chaque fois des contrôles
  tombent. Deux contrôles de ㉒ RETOURNÉS (quatre outils, trois imports) et
  deux de ⑳ (produits chargés une fois, mémoire de la ligne).
- **Rien à coller dans Supabase** : `estimation_assistant` est un champ de
  plus sur la fiche prospect. Coût : rien de plus qu'une réponse de l'IA.

### 👨‍💼 LA MISE EN RELATION SE VOIT, ET L'ARTICLE SE DÉCRIT (25/09/2026, « lance les deux »)
- Timo, capture : « comment se fait la mise en relation avec un conseiller ?…
  j'ai compris qu'il n'y a pas une suite ». **La suite existait** (l'assistant
  se tait, notification « 👨‍💼 Demande un conseiller » aux administrateurs ou au
  propriétaire, conversation en tête de 📲 WhatsApp) — mais dans la liste,
  rien ne distinguait ce client d'un message ordinaire.
- **`attenteConseiller(fil)` / `libelleAttente`** (lib/assistantWhatsapp.js) :
  tant que le DERNIER mot de BMI est l'assistant à l'étape « conseiller »
  (les entrants et les lignes « système » ne comptent pas), la ligne porte
  **« 👨‍💼 Attend un conseiller depuis 12 min »** (ambre, `data-attente-conseiller`)
  et le fil ouvert un bandeau. **Elle disparaît dès qu'une PERSONNE écrit**
  (réponse libre ou modèle), ou que l'assistant reprend (« menu »). Une ligne
  grisée ne calcule rien. Rien d'écrit, rien à coller.
- **🤖 « Ce que l'assistant WhatsApp peut dire aux clients »** — un champ À PART
  sur la fiche article (📦 Stocks → Autres informations, `note_assistant`,
  400 caractères, `NOTE_ASSISTANT_MAX`) : « dès qu'un client te parle de
  moteurs centraux, savoir que c'est de ce type de moteur qu'il parle ».
  ⚠⚠ **JAMAIS « Notes internes »** (`notes`) : ce champ porte des prix d'achat
  et des fournisseurs ; ce qui est écrit dans le nouveau PART chez le client,
  l'écran l'avertit en ambre. L'outil `chercher_article` et le menu rendent la
  `description`, la recherche la regarde aussi (« moteur rideau » trouve le
  moteur central) ; la consigne dit de la redire sans rien y ajouter, et sans
  elle de ne rien décrire au-delà du nom. ⚠ Création, présélection ET
  correction la portent (leçon des pompes : la correction la recopie dans
  `apres`). ⚠ Un article existe par boutique : la description se remplit sur
  chaque fiche. ⚠ Un prix écrit dedans serait jeté par le juge (il ne vient
  pas de `prix_vente`) : on n'y met pas de prix.
- Le banc (`verifier-whatsapp` ㉔, 483) exerce la règle, REND l'écran (attente,
  puis répondu), et a été éprouvé en remettant trois fautes (les notes
  internes lues, une réponse d'employé ignorée, la correction qui perd le
  champ) : à chaque fois des contrôles tombent. Un contrôle de ⑳ RETOURNÉ (les
  clés d'un article cité portent `description`).

### 📲 L'ALERTE WHATSAPP À L'ADMINISTRATEUR QUAND UN CLIENT DEMANDE UN CONSEILLER (25/09/2026)
- Timo : « si un client demande d'être mis en relation, il envoie un message
  WhatsApp automatiquement à moi l'administrateur » → « Lance avec ce texte ».
- **Modèle `alerte_conseiller`** (UTILITY, trois trous : administrateur,
  client, numéro — `TEXTE_ALERTE_CONSEILLER`, lib/whatsappModeles.js, mot pour
  mot chez Meta) : « Bonjour {{1}}, un client demande à parler à un
  conseiller : {{2}} ({{3}}). Répondez-lui depuis l'application BMI, onglet
  WhatsApp. BMI TOGO ». **À créer par Timo chez YCloud** ; tant qu'il n'est
  pas approuvé, l'envoi échoue EN SILENCE (journal du serveur) et la
  notification sur les téléphones continue.
- ⚠ **SERVEUR SEUL** : `api/whatsapp-entrant.js` (`envoyerAlerteConseiller`)
  l'envoie le tour où l'assistant PASSE LA MAIN (`repondu && conseiller &&
  !devis`) — donc **UNE fois par demande** (ensuite l'assistant se tait).
  Pas dans `MODELES_EN_SERVICE` : aucun écran ne l'envoie. ⚠ **Une demande de
  DEVIS n'envoie pas d'alerte** (elle a sa fiche 🧲 Prospects) — dit à Timo.
  Rien n'est écrit dans la base.
- **Réglage** : ⚙ Paramètres → 🤖 Assistant → « 👨‍💼 Alerte sur votre
  WhatsApp », principal seul (revérifié dans le geste), champ
  `alerte_conseiller = { tel, nom }` sur les boutiques (rien à coller), lu sur
  une boutique RÉELLE seulement ; `nom` = celui qui règle ({{1}}). Vide =
  coupée. `critiqueNumeroAlerte` refuse un numéro trop court et **le numéro
  BMI lui-même** (il ne s'écrit pas à lui-même). ~4 F l'alerte.
- **👥 JUSQU'À 4 CONSEILLERS (07/10/2026, « A oui, B oui, lance »)** : le
  réglage devient une LISTE (`alerte_conseiller = { conseillers: [{ tel, nom }] }`,
  `conseillersAlerte` / `poserConseillersAlerte` / `critiqueConseillersAlerte`,
  `MAX_CONSEILLERS_ALERTE` = 4 ; l'ancien `{ tel, nom }` se lit encore comme une
  liste d'un). **TOUS reçoivent l'alerte**, chacun avec SON nom dans {{1}} ; un
  refus n'arrête pas les autres. Refusés : nom ou numéro manquant, numéro trop
  court, le numéro BMI, deux fois le même numéro. La conversation reste au
  SUPPORT (le premier disponible répond, rien n'est confié). ⚠ Un conseiller sans
  l'onglet 📲 WhatsApp reçoit l'alerte mais ne peut pas ouvrir la conversation —
  l'écran le dit. ~4 F par alerte ET par conseiller. `alerteConseillerDe` et
  `poserAlerteConseiller` sont RETIRÉES. **« B oui » : le rappel des anniversaires
  de la veille ne lit PLUS ce réglage** — il part au numéro de la fiche du
  principal seul (`rappelWhatsAppVeille`). Banc +1 (870), quatre contrôles
  RETOURNÉS ; éprouvé (doublon accepté, anniversaire au premier conseiller,
  envoi au seul premier) : chacun tombe. Rien à coller.
- Le banc (㉕, 492) — éprouvé en remettant trois fautes (alerte sur un devis,
  réglage lu en formation, numéro BMI accepté) : chacune tombe. Deux contrôles
  de ① RETOURNÉS (onze modèles ; tous en service SAUF l'alerte).

### 🧠 L'ASSISTANT CONSEILLE DANS NOS MÉTIERS, AU-DELÀ DU CATALOGUE (25/09/2026, décision « A »)
- Timo : « l'assistant ne peut pas avoir une idée globale dans le domaine
  solaire… que d'être focalisé que sur notre catalogue ? … conseiller et
  essayer d'orienter les clients ». La consigne disait « aucune
  caractéristique technique sans outil » : il refusait même d'expliquer
  hybride / autonome. **Deux sortes de réponses** (`CONSIGNE_IA`) :
  - **Les FAITS de BMI** (prix, délai, garantie, article précis, stock, ce que
    BMI a) : **outils seuls**, inchangé — « Tu n'inventes RIEN sur BMI ».
  - **Le conseil GÉNÉRAL** (solaire, domotique, motorisation, VMC) : ouvert,
    présenté comme général (« en général »), confirmé par un conseiller, puis
    ramené vers un article, une estimation ou une demande de devis.
- ⚠ **Toujours interdits** : un prix « en général » ou une économie en francs
  (le juge JETTE tout montant non fourni par un outil — éprouvé), une
  promesse chiffrée (« vous économiserez 50 % »), un conseil hors métier ou
  dangereux (travaux sous tension).
- ⚠ **Ce que le juge ne vérifie PAS, et c'est dit à Timo** : la JUSTESSE d'un
  conseil technique. On se fie au service d'IA ; le personnel lit tout dans
  📲 WhatsApp. ⚠ Il conseille « en général », pas selon les choix de BMI
  (48 V, lithium…) : l'option **B** — un mémo « Nos choix BMI » dans
  ⚙ Paramètres — a été proposée et **NON retenue** (« A ») — ~~ne pas la
  construire sans sa demande~~ **RETOURNÉ le 01/10/2026** : il l'a demandée
  (voir § « 🧮 LE TOTAL ET 📝 NOS CHOIX BMI » ci-dessous).
- Banc ㉖ (496), éprouvé en retirant l'interdit du prix « en général ».

### 🧮 LE TOTAL CALCULÉ PAR L'APPLICATION, ET 📝 « NOS CHOIX BMI » (01/10/2026, « lance les deux »)
- Timo : « il peut réagir vraiment avec un client comme un conseiller ? » →
  réponse honnête (oui en grande partie ; deux limites qui se voient : il ne
  donne aucun total, et il conseille « en général », pas comme BMI) → « lance
  les deux ».
- **🧮 Le cinquième outil, `calculer_total`** (lib/assistantIA.js,
  `totalArticles`) : l'IA passe les NOMS EXACTS rendus par `chercher_article`
  et les quantités dites par le client ; **l'application** multiplie et
  additionne au prix du stock, **boutique par boutique, jamais un mélange**
  (une boutique qui n'a pas TOUT ne chiffre pas ; deux boutiques au même prix
  = une réponse qui les nomme ; on ne choisit pas une boutique à la place du
  client), « sur commande » dit, **articles seuls, hors pose et transport**
  (`PHRASE_TOTAL`). Le juge n'accepte QUE les montants rendus (prix unitaires,
  lignes, totaux) : un total calculé par l'IA reste JETÉ. ⚠ **Une quantité non
  dite est REFUSÉE** (0, 1,5, un mot) : on ne suppose jamais un nombre ; un
  article introuvable ou sans prix, refusé ; 20 lignes au plus. Le serveur lui
  passe le MÊME stock que la recherche (boutiques RÉELLES, le mur).
- **📝 « Nos choix BMI »** : ⚙ Paramètres → 🤖 Assistant, **administrateur
  PRINCIPAL seul** (revérifié DANS le geste), champ `assistant_memo` sur les
  boutiques (**rien à coller**), lu sur une boutique RÉELLE seulement
  (`memoAssistant`). Il entre dans la consigne (`consignePour({ memo })`) :
  l'IA conseille SELON ces choix plutôt qu'en général, en disant que c'est ce
  que BMI recommande. ⚠ **Pas de prix dedans** (`critiqueMemoAssistant` le
  refuse : le juge jetterait les réponses), ni dette / crédit / mot de passe,
  1 500 caractères au plus. ⚠ Le menu à chiffres ne le lit pas. ⚠ Le juge ne
  vérifie toujours pas la JUSTESSE d'un conseil technique.
- Banc ㊷ (`verifier-whatsapp`, 16 contrôles), éprouvé en remettant quatre
  fautes (deux boutiques mélangées, le mémo lu en formation, un prix accepté
  dans le mémo, la garde du principal retirée) : chacune tombe. Quatre
  contrôles RETOURNÉS (cinq outils ; l'appel de la consigne avec le mémo ×3).
  Chapitres 20 et 23 du manuel à jour. Rien à coller dans Supabase.

### 💧 L'ASSISTANT VOIT NOS MÉTIERS, LA FICHE DE TOUS LES ARTICLES, ET CHOISIT UNE POMPE (01/10/2026, « les 4 »)
- Captures Timo (« Il y a des limites apparemment », conversation sur des
  pompes de forage) : « pompe de forage » ne trouvait rien. Quatre causes,
  quatre corrections, puis ses deux précisions : **« il faut qu'il accède à
  nos domaines… qu'il renseigne d'une manière générale, ensuite
  particulièrement lui faire des propositions par rapport à notre stock »** et
  **« pas seulement la fiche des pompes… de tous les articles »**.
- **Le métier** : `articlesPourAssistant` porte `metier` (le NOM du domaine
  réglé, `nomsDesMetiers`, boutiques réelles), et `chercherArticles` le
  cherche — « pompe forage » trouve les pompes rangées dans Forage. Les
  métiers entrent dans la consigne **avec leurs familles**
  (`domainesPourIA` — `metiersDesBoutiques` RETIRÉE).
- **La fiche de TOUS les articles** (`ficheArticleAssistant`,
  `CLES_FICHE_ASSISTANT`) : puissance, garanties boutique / fabricant,
  conditions, lien de fiche technique ; profondeur, débit, hybride **pour une
  pompe seulement** (la catégorie décide, `estPompe` — assistantWhatsapp.js
  importe donc lib/pompes.js, sans import). Un champ vide ne part pas.
  ⚠⚠ **JAMAIS** prix d'achat, fournisseur, `notes`, code-barres, seuil, stock
  à atteindre, quantité (le banc lit les clés ET le texte rendu). Le débit part
  sous le nom `debit_max_m3h_en_surface`. Le menu à chiffres montre la même
  fiche (`ficheEnClair`).
- **Les petits mots** : l'outil `chercher_article` passe la requête par
  `motsUtiles` (la règle du menu) avant de chercher.
- **Le sixième outil, `choisir_pompe`** : LA règle du volet du devis
  (`etudePompe`, lib/pompes.js, option « A ») — niveau dynamique (exigé, le
  foreur), réservoir, tuyau (frottements `pertes_tuyau_pct` des boutiques
  réelles), litres par jour → hauteur et débit nécessaire, les pompes du stock
  qui MONTENT assez haut (6 au plus, la plus juste d'abord), les trop courtes,
  le nombre sans fiche, `AVERTISSEMENT_COURBE`. Le juge n'accepte que les prix
  des pompes proposées. ⚠ **Jamais un débit promis à une hauteur** (consigne
  + avertissement) ; le juge ne vérifie pas les m³/h, seulement les francs.
- ~~**La règle de Timo dans la consigne**~~ (RETOURNÉE le 18/10/2026, « C b » : les prix seulement quand la discussion va vers un achat — § « 🗣 L'ASSISTANT S'HUMANISE ») : toute question dans nos métiers →
  d'abord le conseil GÉNÉRAL, ENSUITE des articles précis de NOTRE stock
  (chercher_article / choisir_pompe / estimer_solaire), puis une suite (total,
  devis, conseiller).
- Banc ㊸ (`verifier-whatsapp`, 19), éprouvé en remettant quatre fautes (le
  métier non cherché, les petits mots gardés, la fiche de pompe sur tous les
  articles, les notes internes transmises, la règle « général puis stock »
  retirée) : chacune tombe. ⚠ Un refus de l'outil faisait PLANTER le banc
  (JSON.parse) au lieu d'un ✗ : corrigé. Contrôles RETOURNÉS : six outils,
  quatre imports de assistantIA, deux de assistantWhatsapp, les clés d'un
  article (+ `metier`, un champ vide ne part plus), l'appel des métiers ×3.
  Chapitres 8 et 20 à jour. Rien à coller dans Supabase.

### 🗣 L'ASSISTANT RESTE DANS LA CONVERSATION (01/10/2026, « lance tout, marge 1,3, le plus puissant du stock »)
- Vingt captures de Timo (22:48 → 23:19, « il y a beaucoup d'insuffisance »).
  ⚠ Jusqu'à ~23:11 c'était encore la 2.101.406 (envoi de la 407 à 23:09) :
  le refus du forage et les pompes « sans précision » venaient de là.
- **a) Une réponse jetée se RÉÉCRIT une fois** (`converserAvecJuge`,
  `noteDeReecriture`, `peutReecrire` — lib/assistantIA.js) : l'IA reçoit sa
  réponse refusée PUIS la raison, et réécrit. Jamais sur un sujet réservé,
  jamais quand un outil a déjà agi (demande enregistrée, main passée) ; une
  seule fois. **Au milieu d'une conversation de l'IA, le menu à chiffres ne
  coupe plus la parole** (`conversationIAEnCours`, lib/assistantWhatsapp.js) :
  `REPONSE_REPRISE_IA`, phrase neutre — le menu reste le repli d'une
  conversation nouvelle.
- **b) Les panneaux d'une pompe solaire** : septième outil
  `panneaux_pour_pompe` (`panneauxPourPompe`) — puissance × **1,3**
  (`MARGE_PANNEAUX_POMPE`, sa décision) ÷ le panneau **le plus puissant du
  stock** (sa décision ; la puissance lue sur la fiche, sinon dans le nom
  « 550W » ; jamais un support), arrondi au supérieur ; prix par boutique,
  jamais un mélange. `choisir_pompe` porte aussi les panneaux estimés de
  chaque pompe. Phrase « estimation… le câblage peut demander un ajustement ».
- **c) Le conseiller seulement si le client le demande ou si le sujet
  l'exige** (panne, argent, compte), le devis proposé UNE fois. ⚠ **Et le
  RETOUR** (sa précision : « il peut toujours proposer un conseiller, mais
  avoir la possibilité de revenir à l'assistant ») : après un relais, le client
  écrit **« assistant »** (`MOTS_RETOUR_ASSISTANT`, `decisionAssistant` →
  `retour`, étape menu : la conversation CONTINUE, pas de nouvelle
  présentation) ; le relais et la demande enregistrée le disent
  (`PHRASE_RETOUR_ASSISTANT`), passer_conseiller aussi.
- **d)** il propose lui-même un EXEMPLE d'appareils quand on le lui demande,
  l'annonce comme exemple et l'estime ; **e)** la tension se cherche
  (`motsDeTension` : 51,2 V = 48 V, 25,6 = 24, 12,8 = 12, et la Tension de la
  fiche ; « 48 V » tapé = « 48v ») ; **f)** les calculs techniques (énergie
  d'une batterie, consommation) sont permis, les francs restent aux outils ;
  **g)** BMI avec conviction, sur des faits, sans dénigrer ni inventer de
  chiffre ; **h)** mémoire 40 messages (`MAX_MESSAGES_MEMOIRE`).
- Banc ㊹ (`verifier-whatsapp`, 29), éprouvé en remettant cinq fautes
  (réécriture retirée, marge 1, tension non cherchée, retour retiré, phrase
  neutre retirée) : chacune tombe. Contrôles RETOURNÉS : sept outils, l'appel
  par `converserAvecJuge` ×2, la liste du conseil général (+ pompage et
  forage), les outils qui chargent le stock ×2. Chapitre 20 à jour. Rien à
  coller dans Supabase.

### 🧠 L'APPUI LONG SUR UN MESSAGE : « 📋 COPIER » ET « 🧠 APPRENDRE CECI À L'IA » (22/10/2026, « b, appui long, lance »)
- Timo : « notre assistant est-il toujours figé ou il apprend de nos réponses
  et de nos habitudes ? » — **figé** (dit tel quel) : à chaque message il relit
  sa consigne, « Nos choix BMI », les métiers, le stock et la conversation en
  cours ; rien d'une conversation ne lui sert pour une autre, et le service
  d'IA n'apprend pas de nos échanges. Deux voies proposées (a : relire et
  remplir le mémo à la main · b : un geste) → **« b… appui long… copier et
  apprendre ceci à l'IA apparaît »**.
- Dans le fil de 📲 WhatsApp, un **appui long (½ s, LE hook `useAppuiLong`) sur
  une bulle qui porte du texte** (`BulleAppuiLong`, Whatsapp.jsx) ouvre
  `uChoix` : **« 📋 Copier »** pour tout le monde (`copierTexte`, ui.jsx, écrit
  UNE fois — « Copier pour Excel » y passe aussi ; « 📋 Copié » 2 s sous la
  bulle ; le texte copié est celui que la personne VOIT, `texteDuFil`) ;
  **« 🧠 Apprendre ceci à l'IA »** pour l'**administrateur PRINCIPAL seul**,
  sur un message écrit par une PERSONNE de BMI (`peutApprendreDuMessage`,
  lib/assistantIA.js : jamais le client, une ligne système, l'assistant, un
  modèle, des accès, une ligne privée). Un clic reste un clic.
- **« Apprendre »** : revérifié DANS le geste (principal, ligne FRAÎCHE), la
  phrase PRÉ-REMPLIE se relit et se corrige (`uPrompt` : « elle servira à TOUS
  les clients : ni le nom d'un client, ni un prix, ni une date »), puis s'
  **AJOUTE** sur sa propre ligne au mémo « 📝 Nos choix BMI » (`memoAvecPhrase`,
  `poserMemoAssistant`) après une confirmation ; doublon reconnu
  (`phraseDejaDansMemo`) ; **les règles du mémo valent** (`critiqueMemoAssistant` :
  pas de prix, ni dette ni mot de passe, 1 500 caractères). Ligne de journal.
  L'assistant n'apprend rien d'autre tout seul — **ne pas construire
  d'apprentissage automatique sans sa demande** (il copierait les erreurs).
- ⚠ Sur téléphone, la sélection native du texte est coupée sur les bulles
  (`[@media(pointer:coarse)]:select-none`) : « 📋 Copier » la remplace ; à la
  souris, on sélectionne encore. ⚠ La case de correction est d'UNE ligne (la
  question commune `uPrompt`). Rien à coller. Banc 77 (`verifier-whatsapp`, 18,
  l'appui long JOUÉ dans Chromium : principal, autre administrateur, gérant,
  presse-papiers lu), éprouvé (ouvert à tous, client appris, mémo remplacé,
  règles sautées). Chapitres 20 et 23 à jour.

### 🗣 L'ASSISTANT S'HUMANISE (18/10/2026, « B a, C b, lance »)
- Captures Timo : « Comment puis-je vous aider aujourd'hui ? » deux fois, la
  présentation (« Bonjour et bienvenue… / Je suis l'assistant… / À tout
  moment… ») reposée sans cesse, des prix « d'une manière précipitée » — « il
  doit être sûr que la discussion évolue vers un achat d'abord ».
- **A (sans choix à faire) — plusieurs messages rapides = UNE réponse** :
  `repondreParAssistant` (api/whatsapp-entrant.js, exportée pour le banc) fait
  une première décision (s'il doit se taire, il n'attend pas), **attend 4 s**
  (`ATTENTE_GROUPEMENT_MS`), **relit la conversation**, et s'efface si un
  message ENTRANT plus récent existe (`messageDepasse`, lib/assistantWhatsapp.js ;
  même seconde : l'identifiant départage ; une ligne de BMI ne dépasse rien) —
  `groupe: true`, aucune notification ; la décision et l'IA lisent la
  conversation RELUE, le message du client en dernier (`filPourReponse`) ; il
  revérifie juste AVANT `envoyerYCloud`. ⚠ La réponse arrive ~4 s plus tard.
  ⚠ Deux lectures de la table des messages de plus par message (dit).
- **« B a » — la présentation UNE fois pour ce client** : `presentation =
  nouvelle && !dejaPresente(fil)` (lib/assistantIA.js : une ligne de BMI qui
  commence par « 👋 Bonjour et bienvenue chez BMI TOGO ! », l'IA ou le menu),
  passée à `consignePour` ET `reponseDepuisIA`. Une reprise après 24 h : la
  consigne dit de saluer une fois, brièvement, sans se présenter ; le bonjour de
  l'IA reste (pas de `sansSalutation`). La présentation du serveur n'est plus
  suivie de la question répétée (`sansQuestionAccueil`). Une conversation mise
  à la corbeille repart de zéro (présentation comprise). Le menu à chiffres
  garde son accueil.
- **D (sans choix) — le ton** : 1 à 3 lignes le plus souvent (« 2 à 6 lignes »
  RETIRÉ), une question à la fois, pas de liste à puces sauf plusieurs
  articles, réagir à « comment allez-vous ? », ne pas finir par « Comment
  puis-je vous aider ? » ni rappeler « conseiller » à chaque message.
- **« C b » — LES PRIX QUAND LA DISCUSSION VA VERS UN ACHAT, CONSIGNE SEULE** :
  la règle ⭐ du 01/10 (« d'abord général, ENSUITE des articles du stock ») est
  RETOURNÉE : une question générale → oui + UNE question sur le besoin, sans
  prix ; les articles et leurs prix seulement quand le client montre qu'il veut
  acheter (prix, « combien », article précis, quantité, estimation, devis) ;
  besoin clair sans argent → demander s'il veut une estimation ou les prix.
  ⚠ **Le juge n'a pas bougé** (pas de refus d'un prix « trop tôt ») : l'IA peut
  encore glisser, dit à Timo. Ne pas ajouter de contrôle du juge sans sa
  demande (c'était « C a », écarté).
- Rien à coller. Non vérifiable sur le vrai service d'ici. Banc 57
  (`verifier-whatsapp`, 13, dont la VRAIE chaîne du serveur sur une base jouée :
  deux messages rapides → une réponse, présentation une fois ; client revenu →
  sans présentation), éprouvé (abandon retiré, présentation toujours posée,
  question gardée, ligne de BMI qui dépasse) ; quatre contrôles RETOURNÉS
  (deux décisions, `presentation` passée ×3, la règle ⭐, la notification).
  Chapitre 20 à jour.
- **🙏 IL DIT MERCI À UN COMPLIMENT** (28/10/2026, capture Timo : un client
  écrit « Félicitations » après une annonce « Nous sommes ouverts », et
  l'assistant répond « je ne suis pas sûr de bien comprendre votre message »
  → « Dire merci au moins à la félicitations »). La consigne réagissait déjà
  à une salutation (« comment allez-vous ? ») mais pas à un compliment : un
  « Félicitations » / « Bravo » n'est PAS une question floue à faire
  clarifier, c'est une gentillesse à laquelle on répond. Une phrase de plus
  dans **D (le ton)** : « s'il te félicite, te complimente ou te souhaite
  quelque chose de bien, tu dis MERCI simplement, jamais « je ne comprends
  pas » ». ⚠ **Le juge n'a pas bougé** : aucun montant en jeu, rien à
  vérifier après coup. Rien à coller. Non vérifiable sur le vrai service
  d'ici. Banc (`verifier-whatsapp`, +1), éprouvé en remettant l'ancienne
  phrase : il tombe. Aucun chapitre à corriger : le chapitre 20 décrit déjà
  « il répond simplement à « comment allez-vous ? » » comme exemple d'un ton
  naturel — la consigne en ajoute un second, sans changer ce que le chapitre
  dit du geste.

### 📍 L'ASSISTANT DONNE L'ADRESSE DES BOUTIQUES (18/10/2026, « b, et NON pour les horaires, lance »)
- Capture Timo (René 2) : « L'adresse des boutiques, il n'a pas » — l'IA
  offrait un conseiller puis disait ne pas pouvoir se renseigner. Huitième
  outil **`adresses_boutiques`** (lib/assistantIA.js : `texteBoutiques`,
  `boutiquesPourClient`, `lienCarte`) : nom, adresse, téléphone LUS sur la
  fiche (⚙ Paramètres → 📍 Infos reçu), et **« b »** le lien Google Maps
  (`https://www.google.com/maps?q=lat,lng`) quand la position GPS est posée.
  Sans coordonnées : « non renseignées, un conseiller vous les donne ».
  ⚠ LE MUR : boutiques réelles seulement (le serveur passe `reelles`), jamais
  un magasin (`depot`) ni la caisse DÉPÔT CHANTIER (`terrain`). **« NON pour
  les horaires »** : la fiche n'en porte pas, il ne les donne pas — ne pas
  ajouter de case sans sa demande. Aucun montant permis par l'outil. ⚠ Le
  menu à chiffres ne les donne pas (dit à Timo). Rien à coller. Banc 59 (11),
  éprouvé (mur ouvert, carte retirée, serveur sur toutes les boutiques,
  consigne muette) ; un contrôle RETOURNÉ (huit outils). Chapitre 20 à jour.

### 🏠 L'ASSISTANT GUIDE LE CLIENT DANS SON ESPACE (18/10/2026, « il n'a qu'à couvrir tous les aspects et écrans d'un client »)
- Capture Timo : « tu peux aider un client à utiliser notre app ? » → « je
  n'ai pas ce niveau de détail ». Deux causes : personne ne lui avait appris
  les écrans du client, et le juge JETAIT toute réponse portant « mot de
  passe » ou « identifiant » (sujets réservés du 24/09).
- **`lib/guideEspaceClient.js`** (sans import) : le mode d'emploi, une partie
  par sujet — ensemble, connexion, valider_devis, modifier_devis, paiement,
  contrat, fin_travaux, messagerie, parrainage, mot_de_passe, mes_donnees,
  avis_cadeau. **Les mots des boutons sont ceux des écrans** ; le banc vérifie
  que CHAQUE « … » cité existe dans EspaceClient, Connexion, Messagerie,
  MesDonnees, ContratsInstallation ou App.jsx — **un bouton renommé se corrige
  aussi ici**. Jamais un code, jamais un montant ; codes perdus ou mot de passe
  oublié → conseiller (« je ne peux ni les voir ni vous les renvoyer »).
- Neuvième outil **`guide_espace_client`** (`sujet`), recopié tel quel. ⚠ **Le
  juge** : `sansTextesPermis` retire les lignes recopiées d'un texte rendu par
  l'outil AVANT de chercher un sujet réservé — « mot de passe » hors du mode
  d'emploi reste jeté ; sans l'appel de l'outil, le texte aussi. La réécriture
  garde le droit (les deux jugements de `converserAvecJuge`). ⚠ Le menu à
  chiffres ne le donne pas. Rien à coller. Banc 61 (12), éprouvé (bouton
  fantôme, juge sans l'exception) ; deux contrôles RETOURNÉS (neuf outils, cinq
  imports). Chapitre 20 à jour.

### 🗣 L'ASSISTANT NE VOYAIT QU'UNE PARTIE DE LA CONVERSATION (18/10/2026, réparé sans attendre, dit à Timo)
- Captures Timo (MANDA, 16:28 → 16:35, « ce n'est pas trop bavardé ? ») :
  plusieurs réponses à un message, le même calcul de panneaux d'une pompe redit
  cinq fois, d'anciennes questions répondues à nouveau, une réponse à 16:35
  sans message du client. ⚠ **Cause PROBABLE, non prouvée** (journaux Vercel
  illisibles d'ici, nombre de lignes de la table non mesuré) : les fonctions
  WhatsApp lisaient TOUTE la table des messages sans page — la base n'en rend
  que **1 000 au plus, dans un ordre quelconque**. Passé ce nombre, l'adresse
  d'arrivée ne voyait qu'une partie de la conversation : doublons manqués
  (`doublonEntrant`), regroupement des messages rapides manqué
  (`messageDepasse`), réponses déjà données invisibles pour l'IA ; et
  api/whatsapp.js pouvait croire FERMÉE une fenêtre de 24 h ouverte.
- **`lireConversation(admin, cle)`** (api/_tables.js) : les lignes dont
  `data->>wa_tel` = la clé (messages ET fiche légère — toutes la portent),
  page par page. Lue par whatsapp-entrant (doublons, fil, `relireFil`),
  whatsapp.js (fenêtre), whatsapp-media.js (la ligne par son id, puis SA
  conversation), _contactGoogle.js. **Contrôle GÉNÉRAL** : aucun fichier de
  api/ ne lit `from("messages").select(…)` sans filtre (il nomme le fichier).
- **La consigne** : répondre au DERNIER message, ne jamais redire en entier un
  calcul, une estimation, une liste ou un prix déjà donnés (« comme indiqué
  plus haut »), ne refaire un calcul que si une donnée change. ⚠ C'est une
  consigne : le juge ne vérifie pas la répétition.
- Rien à coller. Banc 60 (7, dont la VRAIE fonction sur une base jouée de
  3 700 lignes coupée à 1 000), éprouvé (lecture entière remise, une seule
  page). Aucun chapitre concerné.

### 👨‍💼 L'ASSISTANT RECONNAÎT CE QU'UN CONSEILLER A ÉCRIT (19/10/2026, « a et b, c oui, lance »)
- Timo : « même si un conseiller interfère dans la discussion, l'assistant ne
  reconnaît pas qu'un conseiller a écrit ». Sa mémoire (`messagesPourIA`) ne
  connaît que deux côtés : tout ce que BMI écrivait passait pour SES propres
  mots. **« a »** : chaque ligne de BMI qui n'est pas de l'assistant porte une
  marque (`marqueEquipe`, lib/assistantIA.js) — « [Message de NOM, de l'équipe
  BMI TOGO] » pour un compte, `MARQUE_AUTO` pour une tournée ou une ligne sans
  auteur (`de_id` en « -bmi », nom « automatique ») ; la consigne (§ « LES
  MESSAGES DE L'ÉQUIPE BMI TOGO ») : jamais « je » à leur place, ne pas
  contredire, ne pas répéter, ne pas recopier leurs montants (le juge les
  jetterait) ; `sansMarqueEquipe` retire une marque recopiée par l'IA (réponse
  réduite à la marque → `null`). ⚠ C'est une consigne : rien ne vérifie qu'elle
  tient compte du conseiller.
- **« b »** : `bmiAEcritApres(fil, ligne)` (lib/assistantWhatsapp.js) — une ligne
  d'une personne (ou partie de l'application), postérieure au message du client,
  fait taire l'assistant, après l'attente de 4 s ET juste avant `envoyerYCloud`
  (`filAvantEnvoi`). Ses propres lignes et les lignes système ne comptent pas.
- **« c »** : « assistant » tapé après un message d'un employé (pas seulement
  après un relais) le fait revenir sans attendre 24 h (`decisionAssistant`,
  `retour`, étape menu, pas de présentation) ; tout autre message reste au
  conseiller ; une conversation CONFIÉE reste muette. Rien à coller. Banc 65
  (`verifier-whatsapp`, 10, dont la VRAIE chaîne du serveur : retour, réponse
  pendant l'attente, réponse PENDANT l'appel de l'IA), éprouvé (marques retirées,
  vérification avant envoi neutralisée, retour retiré) ; un contrôle RETOURNÉ
  (57 : la vérification avant envoi lit `filAvantEnvoi`). Chapitre 20 à jour.

### 🤖 « RENDRE À L'ASSISTANT » : IL RÉPOND TOUT DE SUITE, PUIS CONTINUE (21/10/2026, « 1 oui, et non pour le c, lance »)
- Timo : « Nous même ne pouvons pas donner instruction à l'assistant de répondre
  à un message ? » (non : seul le client le faisait revenir, par « assistant »)
  → « il ne peut pas continuer toute la conversation ? ». **UN bouton**
  « 🤖 Rendre à l'assistant » en haut du fil de 📲 WhatsApp (`data-rendre-assistant`,
  `BoutonEnvoi`, une question avant), visible **seulement quand l'assistant s'est tu
  à cause d'une personne** (`assistantEnRetrait` : employé qui a écrit < 24 h,
  relais vers un conseiller, conversation confiée sans marque) et que l'assistant
  n'est pas coupé. **« c » (une consigne tapée, réponse relue avant envoi) : NON** —
  ne pas le construire sans sa demande.
- Règle pure `lib/assistantWhatsapp.js` : une LIGNE SYSTÈME porte la marque
  `wa_rendu_assistant` (`ligneRenduAssistant`, sans propriétaire, « 🤖 Conversation
  rendue à l'assistant par … ») ; `renduActif(fil)` = la marque en vigueur, ANNULÉE
  dès qu'une personne de BMI écrit après elle ou qu'une ligne `proprietaire_id`
  (🔁 Confier) la suit ; `decisionAssistant` la prend pour le dernier mot de BMI
  (`rendu: true`, étape menu, la conversation continue) et laisse parler une
  conversation CONFIÉE rendue ; `attenteConseiller` s'efface ; `conversationIAEnCours`
  et `relanceAFaire` (lib/relanceAssistant.js) la suivent. Une marque de plus de 24 h
  ne compte plus (nouvelle conversation, comme avant).
- **Serveur** `api/_rendreAssistant.js`, appelé par `api/whatsapp.js`
  (`action: "rendre_assistant"`, pas de 13e fonction) : revérifie DANS le geste
  `aAccesWhatsapp`, formation, assistant coupé (409), conversation existante hors
  corbeille, **`peutVoirConversation`** (confiée : son propriétaire ou
  l'administrateur) ; pose la marque, puis **si le DERNIER message est celui du
  client et la fenêtre de 24 h ouverte**, appelle `repondreParAssistant`
  (api/whatsapp-entrant.js, `attente: 0`) — sinon il répondra au prochain message.
  ⚠ L'assistant qui répond dans une conversation confiée **garde son propriétaire
  sur la fiche légère** (avant, il écrivait `proprietaire_id: ""` — sans
  conséquence tant qu'il ne parlait jamais dans une conversation confiée).
  ⚠ Consigne `CONSIGNE_RENDU` (tenir compte de la personne, ne pas redire bonjour) ;
  s'il ne s'est jamais présenté à ce client (`dejaVu` faux), une phrase « assistant
  virtuel » (`CONSIGNE_RENDU_PRESENTATION`) — une consigne, pas vérifiée par le juge.
- Application : `rendreALAssistant` (src/whatsapp.js, UN chemin) →
  `rendreAssistantEnLigne` (supabaseClient.js). La réponse descend à la
  synchronisation suivante (20 s au plus). Rien à coller. ~4 F la réponse + l'IA.
- Banc `verifier-whatsapp` 71 (19, dont l'écran RENDU et la VRAIE chaîne serveur sur
  une base factice : réponse immédiate, marque seule, confiée refusée à un autre
  et rendue par son propriétaire, formation et assistant coupé refusés), éprouvé
  (marque ignorée par la décision, confiée toujours muette, fiche sans
  propriétaire, droit non revérifié) ; quatre contrôles RETOURNÉS (la consigne
  reçoit `rendu` / `dejaVu` ×3, la fiche garde le propriétaire). Le contrôle du micro
  (68) attend désormais le bouton (il dépendait de la vitesse de la machine).
  Chapitre 20 à jour.

### 📱 CE QUI EST ÉCRIT DEPUIS LE TÉLÉPHONE BMI ENTRE DANS LE FIL, ET 🙋 LE CLIENT QUI ATTEND SE REND À L'ASSISTANT (21/10/2026, « les deux, lance »)
- Captures Timo (EDEM) : « pourquoi sur cette conversation, pas de rendre à
  l'assistant ? », puis l'assistant qui renvoie son menu à chiffres. Deux
  causes : les réponses écrites depuis le WhatsApp du TÉLÉPHONE BMI
  (coexistence) n'arrivaient pas dans l'application — le fil avait l'air sans
  réponse, l'assistant croyait à une conversation neuve et parlait par-dessus
  le collègue ; et le bouton ne connaissait pas le client resté sans réponse
  après « 🔓 Rendre à tous ».
- **« b »** : YCloud prévient de ces messages par `whatsapp.smb.message.echoes`
  / `whatsapp.smb.message.created` (documentation YCloud lue par Context7).
  `lireEchoTelephone` / `echoDejaLa` / `ligneEchoTelephone`
  (lib/whatsappConversations.js) ; `traiterEchoTelephone` (api/whatsapp-entrant.js)
  écrit UNE ligne (`wa_telephone`, `de_id` `telephone-bmi-wa`, « 📱 Téléphone
  BMI », son wamid → les coches la retrouvent), sans propriétaire, sans
  notification, et remonte la fiche légère (noms gardés). ⚠ **Lu AVANT
  `lireStatut`** : un écho porte `status: "sent"`, pris pour une coche il
  aurait attendu 15 min (503) une ligne qui n'existera jamais. Une personne
  qui écrit = l'assistant se tait 24 h, se tait pendant son attente
  (`bmiAEcritApres`), ne relance pas, et l'IA lit `MARQUE_TELEPHONE`
  (lib/assistantIA.js). Un fichier envoyé du téléphone garde son lien et
  s'ouvre comme un fichier reçu.
- **« a »** : `clientSansReponse` (lib/assistantWhatsapp.js) — le dernier
  message du fil est celui du client, personne n'y a répondu, depuis au moins
  **2 minutes** (`MINUTES_AVANT_RENDRE` : l'assistant peut être en train de
  répondre) et moins de 24 h — ouvre aussi « 🤖 Rendre à l'assistant » ;
  `assistantEnRetrait` la lit, l'écran ET le serveur (`_rendreAssistant`).
- **À FAIRE PAR TIMO** : chez YCloud, sur la MÊME adresse (✏️ → Events),
  cocher l'événement des messages envoyés depuis l'application WhatsApp
  Business (« whatsapp.smb.message.echoes »). Sans lui, rien n'arrive. ⚠ Les
  réponses écrites AVANT le réglage ne reviennent pas. ⚠ La forme exacte du
  paquet n'est vérifiée que sur la documentation : le premier vrai message le
  dira. Rien à coller dans Supabase.
- ⚠ Pourquoi le menu à chiffres est parti au lieu de l'IA ce jour-là : NON
  trouvé (journaux Vercel refusés d'ici) — le menu ne part que si l'IA échoue
  ou que sa réponse est jetée deux fois, sur une conversation qu'il croit
  neuve. Le correctif « b » l'aurait fait taire.
  ⚠ **« Non » (21/10/2026)** à la proposition d'écrire la raison du menu de
  repli sur la ligne de l'assistant (visible de l'administrateur seul, pour ne
  plus dépendre des journaux Vercel gardés 1 h). Ne pas la reproposer.
- Banc 73 (`verifier-whatsapp`, 13, la vraie fonction sur une base jouée et
  l'écran RENDU), éprouvé (bouton sans le client qui attend, écho non routé,
  marque oubliée, doublon accepté, ligne prise pour le client) ; un contrôle
  RETOURNÉ (trois appels de relance). Chapitre 20 à jour.

### 🔁 LE MÊME MESSAGE DU CLIENT REÇU DEUX FOIS (18/10/2026, réparé sans attendre, dit à Timo)
- Capture Timo (René 2, 15:45) : DEUX réponses de l'assistant à UN message,
  juste après la 2.101.589 (l'attente de 4 s rallonge la réponse de l'adresse
  d'arrivée, donc YCloud renvoie plus souvent). ⚠ **Cause NON prouvée** : les
  journaux Vercel ne se lisent pas d'ici (403). La garde d'avant ne regardait
  que l'identifiant de YCloud.
- Règle pure `doublonEntrant` (lib/whatsappConversations.js) : doublon = même
  identifiant YCloud, OU même wamid de Meta (`lireEntrant` le lit, la ligne le
  garde dans **`wa_wamid_recu`** — jamais `wa_wamid`, qui sert aux coches des
  messages partis), OU même conversation + même texte (ou fichier) à la MÊME
  seconde. Sans heure d'envoi, le texte ne suffit jamais (deux « ok » ne se
  perdent pas). Un doublon ne s'écrit pas et ne reçoit pas de réponse. Rien à
  coller. Banc 58 (12), éprouvé (wamid ignoré, heure non comparée, ancienne
  garde) ; un contrôle RETOURNÉ. Aucun chapitre concerné.

### 🤖 L'ASSISTANT RELANCE LE CLIENT QUI S'EST TU (17/10/2026, « 4 a, le reste ok, lance »)
- Timo : « 20 h après la dernière discussion avec le client, il peut relancer
  pour savoir où le client en est avec la demande faite plus haut ». **Pas un
  modèle de Meta** : tant que le client a écrit depuis moins de 24 h, BMI lui
  écrit librement — la relance part donc ENTRE la 20e heure et la fermeture de
  la fenêtre (marge 15 min), jamais après. Règle pure **`lib/relanceAssistant.js`**,
  envoi **`api/_relanceAssistant.js`**. ~4 F la relance (1 000 offertes / mois).
- **Quand** (`relanceAFaire`) : l'IA a parlé en DERNIER après le dernier
  message du client ; **UNE seule relance par demande** (la ligne porte
  `wa_assistant.relance` ; le client doit réécrire pour un nouveau cycle) ;
  il se tait comme d'habitude — conversation confiée, un EMPLOYÉ qui a écrit
  dans les dernières 24 h, un conseiller demandé ; **« 4 a » : une demande de
  devis ENREGISTRÉE ne se relance pas** (l'assistant est alors à l'étape
  conseiller) ; **jamais en mode 🔢 menu**, ni sans service d'IA, ni assistant
  coupé.
- **Le texte** : l'IA l'écrit d'après la conversation (`consigneRelance` +
  une note INTERNE en dernier, `messagesPourRelance`), sans outil ; **le juge**
  s'applique (aucun montant permis, aucune dette) — jetée ou IA en panne →
  **`TEXTE_RELANCE_FIXE`**. La ligne garde la mémoire (l'estimation) ; une
  réponse du client retrouve l'IA (`conversationIAEnCours` lit `relance`).
  📲 WhatsApp l'étiquette « · relance ».
- **Qui la déclenche** (notre hébergement n'a qu'une tournée par jour) :
  l'adresse d'arrivée à CHAQUE appel — message d'un client ET coche ✓ / ✓✓ —
  bornée (3 min entre deux essais par instance, 12 s de budget, une à la
  fois, IA à 8 s), et les tournées de **7 h, 14 h, 17 h** comme filet (cinq au
  plus, IA à 20 s). ⚠ Une nuit sans AUCUN message ni coche peut laisser
  passer une relance (dit à Timo).
- ⚠ **Rien n'est écrit dans le fil tant que WhatsApp n'a pas accepté** ; la
  fiche légère est RÉSERVÉE d'abord (`wa_relance_pour`, mise à jour
  conditionnelle `.or(…)`) — deux arrivées en même temps ne relancent pas deux
  fois ; un refus de WhatsApp n'est pas retenté pour ce message. ⚠ La forme
  `.or` de la réservation n'a pas pu être éprouvée sur la vraie base d'ici.
- Rien à coller. Banc 56 (`verifier-whatsapp`, 31, dont la VRAIE chaîne du
  serveur sur une base jouée), éprouvé (une seule relance, « 4 a », menu,
  propriétaire non relu, juge retiré). Chapitre 20 à jour.
- **RIEN À REPRENDRE, RIEN NE PART** (22/10/2026, capture Timo : BMI écrit le
  premier depuis le téléphone, le client répond « D'accord 👍 », l'assistant le
  relance le lendemain « vous m'aviez dit être partant… » — « il n'y a rien
  concrètement sur quoi il faudrait revenir » → « a, lance »). ⚠ **PRÉCISÉ le
  jour même** (Timo : « suppose qu'il n'y a pas de discussion concernant une
  installation ou un article… à la fin il dit d'accord mais n'est pas encore
  déterminé… le lendemain l'assistant devrait le relancer ») : **on ne se tait
  que si PERSONNE n'a parlé d'un sujet concret**. `sujetDiscute`
  (lib/relanceAssistant.js), sur les `MAX_MESSAGES_MEMOIRE` dernières lignes
  (ce que l'IA relit) : un message du CLIENT qui n'est pas QUE « d'accord »,
  « merci », « ok », 👍 (`messageSansBesoin` / `MOTS_SANS_BESOIN` ; photo,
  document, note vocale comptent), OU une ligne de BMI — assistant, employé,
  téléphone BMI — qui parle d'une installation, d'un article, d'un prix, d'un
  devis (`parleDUnSujet`, `RACINES_SUJET`, un montant / une puissance), OU une
  estimation dans la mémoire de l'assistant → la relance reste possible ; sinon
  rien, sans appeler l'IA. ⚠ Le tri des candidates (25 h lues) passe
  `sujet: false` : le serveur juge le sujet sur le fil ENTIER avant d'envoyer.
  Puis la consigne : AUCUNE_RELANCE seulement si personne n'a parlé d'un sujet ;
  projet discuté + « d'accord » sans décision = RELANCER
  (`MARQUE_RIEN_A_RELANCER`, `texteDeRelance` → `rien`, rien ne part, la
  réservation reste). `besoinExprime` (24 h, client seul) est RETIRÉE. ⚠ Le cas
  du 22/10 venait surtout des messages du téléphone BMI pas encore reçus (case
  YCloud cochée le 21/10 au soir) : avec eux, l'assistant se serait tu 24 h.
  Rien à coller. Banc 56 (+9, un RETOURNÉ — un besoin de deux jours compte),
  éprouvé (lignes de BMI ignorées, sujet jugé sur les 25 h).

### ⚠ L'ASSISTANT IA EN PANNE SE SIGNALE AU PRINCIPAL (22/10/2026, « b, lance »)
- Le 21/10/2026, crédit Anthropic épuisé (« Your credit balance is too low… ») :
  menu à chiffres et « Pardon, je n'ai pas réussi… », personne chez BMI ne le
  savait (trouvé dans le journal Vercel). Deux voies proposées — a : passer la
  main une fois à un conseiller avec l'alerte ; b : prévenir le principal — →
  **« b »** (le client reçoit le menu comme avant ; « a » NON construit).
- Règle pure **`lib/panneIA.js`** (sans import) : `motifPanneIA` — seulement
  « credit » (crédit épuisé) et « cle » (401 / 403, clé refusée) ; surcharge,
  délai, réseau → personne. `alerteAEnvoyer` : **une fois par jour et par
  sorte de panne**, marque `alerte_ia = { jour, motif, le }` sur la fiche du
  PRINCIPAL (`estAdminPrincipalActif`), posée AVANT l'envoi.
  **`api/_alertePanneIA.js`** (`signalerPanneIA`, ne lève jamais, mémoire de
  l'instance en plus) est appelé là où l'IA échoue : l'adresse d'arrivée
  (avant le menu) et la relance (avant la phrase fixe). Notification
  `envoiPanneIA` (titre « ⚠ Assistant IA en panne : crédit Anthropic épuisé »,
  quoi faire, écran ⚙ Paramètres, tag `panne-ia-…`). Rien à coller (le serveur
  écrit la fiche avec sa clé). ⚠ Rien sans les clés VAPID. Banc 74
  (`verifier-whatsapp`, 8, la chaîne jouée sur une base factice), éprouvé
  (branchement retiré, panne passagère prise pour un crédit, marque ignorée).
  Chapitres 20 et 25 à jour.

### 🧲 PROSPECTS : LE BESOIN SUR SA LIGNE, L'ESTIMATION UNE SEULE FOIS (25/09/2026, « lance les deux »)
- Captures Timo : « ce n'est pas agréable à regarder… tous les détails dans
  localisation ? ». Le besoin (six lignes décrites par l'assistant) et
  l'estimation s'empilaient dans la colonne étroite « Localisation », chaque
  ligne du tableau devenait immense, l'estimation se lisait DEUX fois, et les
  gestes couraient à droite jusqu'à « ArchiverSuppr. ».
- **Localisation = le lieu seul.** **Le besoin a SA ligne** sous le prospect,
  toute la largeur (`colSpan`), deux lignes au plus (`line-clamp-2`), un clic
  l'ouvre, un second le replie, un seul déplié (`besoinDeplie`). **L'estimation
  = UNE pastille violette** « bas – haut » sur cette ligne. **Les gestes passent
  à la ligne** (flex-wrap, 260–420 px). Affichage seul : rien d'enregistré ne
  change, les droits non plus.
- **Le besoin ne garde que ce que le client a dit** : l'IA y recopiait sa
  propre estimation. La consigne et la description de l'outil l'interdisent,
  et `besoinSansEstimation` (lib/assistantIA.js) retire toute phrase qui parle
  d'estimation ou porte un montant — sans jamais vider un besoin. ⚠ Les fiches
  DÉJÀ créées gardent leur texte (rien n'est réécrit).
- **Le NOM reste figé pendant le défilement horizontal** (Timo, le jour même :
  « figer le nom du client… comme dans stock ») : la colonne Nom passe en
  PREMIÈRE (avant la Date), par LA règle commune `enTeteFige` / `celluleFigee`,
  fond orange gardé sur une relance en retard, `min-w-[170px]` (sinon
  « Demande de l'assistant WhatsApp » s'écrasait sur quatre lignes au
  téléphone). Mesuré dans Chromium à 420 px : le nom reste à 17 px quand la
  date part à −413 px.
- Banc ㉗ (504), éprouvé en remettant le besoin dans Localisation et en
  retirant le filet : chacun tombe. Un contrôle de ㉓ RETOURNÉ (la pastille
  « bas – haut »). Écran regardé dans Chromium.

### Versement des fonds (09/09/2026)
- **« 💸 Verser les fonds » dans 🔒 Caisse** (**gérant et admin — pas le
  vendeur**, décision du 09/09/2026 ; serveur `securite-11`) :
  destinations **Chez le DG / BANQUE / Chez le comptable**, **« Chez le
  DG » proposé d'office** (10/09/2026) ; BANQUE exige
  nom de la banque et numéro de bordereau. **Plus de « recette du … au »**
  (deuxième idée de Timo) : l'application attend `fondsAVerser` ; **si le
  montant versé diffère, la Note apparaît avec, en rouge, « Justifiez
  pourquoi le montant n'est pas X »**, et elle est obligatoire ; montant
  égal → pas de note. Chez le DG et le comptable : **« Versement du
  <date> »**, jamais un intervalle ; écart et justification suivent. Le versement est une dépense
  espèces de la boutique (catégorie « Versement de fonds », champ
  `versement`) ; « Chez le comptable » pose en plus une entrée miroir
  (montant négatif, `versement_id`) dans la caisse du comptable.
  **Validation : Chez le DG et BANQUE → le DG = administrateur PRINCIPAL**
  (bloc **permanent** en haut de 🔒 Caisse, vide il le dit, **la boutique
  regardée seule** — « dans Demakpoe, Demakpoe seul », 10/09/2026 —
  montant en gras) ; **Chez le comptable → le comptable**, par son
  pointage « ✅ Encaissé ». UNE règle pure : `lib/versements.js`. Versement
  libre, jamais imposé à la clôture. Un compte de formation n'a jamais
  « Chez le comptable ». Serveur : `securite-10` (la validation DG = admin
  principal seul, upsert relu).
- **📊 RÉSUMÉ des caisses, dans 🔒 Caisse — PAS dans le tableau de bord**
  (13/09/2026 : « ajouter un carré présentant le total versé… dans Caisse à
  côté des boutiques, un bouton RÉSUMÉ dans lequel on reprend les carrés »,
  puis « Dans caisse (résumé)… pas dans tableau de bord ») : un carré
  **« Total versé »** à côté de « Fonds à verser » (rejetés exclus, « ce
  mois » et « en attente » dessous — `totalVerse`), et le bouton **📊 RÉSUMÉ**
  dans la rangée des boutiques (`extra` de `BoutiqueTabs`) : une ligne par
  boutique de l'espace regardé (vente + TERRAIN) avec **les quatre carrés**
  Fonds à verser / Total versé / Entrées / Sorties, le retard de clôture en
  rouge, la ligne TOTAL en bas (`resumeCaisses`, lib/versements.js, exercé
  par le banc). Une lecture, rien d'écrit ; depuis le début, comme le solde.
  **En mode RÉSUMÉ, rien d'autre ne s'affiche** (13/09/2026 : « je vois encore
  verser les fonds, avances de frais, clôture… ça devrait disparaître ») : tout
  le reste de l'écran est sous `!resume`.
  **Un clic sur une boutique REFERME le résumé** (13/09/2026, « constat
  amer » : « dès qu'on quitte le résumé pour revenir sur les boutiques,
  l'écran ne se recouvre pas… on voit toujours les données du résumé »).
  **En mode RÉSUMÉ, aucune pastille de boutique n'est allumée** (capture
  Timo, 13/09/2026 : « même sur résumé, la boutique est toujours
  sélectionnée ») : `value={resume ? "" : bq}`, la boutique mémorisée reste
  en place pour le retour.
  **Une période, sur la même ligne, À DROITE de RÉSUMÉ** (13/09/2026 :
  « ajouter période dans résumé devant résumé, appliquée aussi aux
  boutiques » ; d'abord posée à gauche, Timo : « ramener période devant
  résumé » → option 1, à droite — pour lui, « devant » = après) : la
  liste du tableau de bord (`periodes()`), **« Depuis le début » d'office**
  (rien ne change tant qu'on n'y touche pas) ; elle commande les quatre
  carrés de la boutique regardée, le tableau du résumé ET l'historique des
  versements. Avec une période : entrées, sorties, versé = ceux DE la
  période ; **« Fonds à verser » = LE TIROIR À LA FIN de la période** (la
  recette — depuis le 15/09/2026 le fonds de caisse n'y est plus, il est dans
  l'enveloppe), comme le relevé des caisses centrales, et le libellé le dit.
  ⚠ **Le montant ATTENDU par le formulaire de versement reste TOUJOURS le
  tiroir depuis le début** (`aVerser` sans période ; un solde ne dépend pas
  d'une période),
  le banc le vérifie. `fondsAVerser` / `totalVerse` / `resumeCaisses`
  acceptent `periode = { du, au }` facultative.
  **Le sélecteur porte la mention « Période : »** et la même liste déroulante
  que le tableau de bord (capture Timo, 13/09/2026 : « avec mention période
  comme c'est fait dans le tableau de bord »).
- **📁 L'ARCHIVAGE des historiques : UNE règle, `lib/archivage.js`**
  (13/09/2026 : « au plus 10 lignes, au-delà on doit défiler ; après 3 mois,
  au-delà de 20 lignes, les anciennes sont archivées automatiquement, pour
  les voir il faut remonter dans les archives… avec le temps on va
  implémenter cette règle pour d'autres écrans, mais que ça soit LA SEULE
  règle qui gère ça »). `LIGNES_VISIBLES` = 10, `MOIS_AVANT_ARCHIVE` = 3,
  `MINIMUM_RECENTES` = 20 : une ligne est archivée quand elle est ancienne
  ET au-delà des 20 plus récentes (`separerArchives`) ; archives rangées par
  mois (`parMois`). **Rien n'est effacé ni déplacé : « archivé » est une façon
  d'afficher.** UN composant, `components/HistoriqueArchive.jsx` (cadre de 10
  lignes qui défile, bouton « 📁 … (N) ▾ Remonter dans les archives »), le
  SEUL à appeler la règle — le banc l'impose (liste des importeurs) et MESURE
  le cadre dans Chromium (`verifier-ecran-ventes`). Premier usage : **l'historique
  des versements** sous le tableau du RÉSUMÉ de 🔒 Caisse (toutes les
  boutiques du résumé, statut validé / en attente / rejeté). Un autre écran
  qui veut s'archiver PASSE PAR CE COMPOSANT, jamais un `slice` à lui.
  **Deuxième usage : la liste de 📤 Dépenses** (13/09/2026, « appliquer la
  règle d'archivage aussi à l'historique des dépenses ») : `TableauDepenses`
  (écrit une fois, boutique et « Chez le comptable ») passe par le composant,
  plus de pagination ; l'en-tête reste collé en haut du cadre.
- **💼 LE FONDS DE CAISSE EST DANS UNE ENVELOPPE, PAS DANS LE TIROIR**
  (15/09/2026 — **la règle en vigueur** ; elle RETOURNE celles du 13 et du
  14/09, rappelées à la fin du point parce qu'elles expliquent le chemin).
  Timo, dans l'ordre : « pourquoi tu veux toujours impliquer le fonds de
  caisse dans les totaux ?… fais appel au fonds de caisse QUE s'il n'y a pas
  de vente et qu'il faut une dépense » ; puis, à la question « ces 50 000, ils
  sont où physiquement ? », **réponse B : à part** — une enveloppe, pas le
  tiroir. Tout ce qui suit découle de là.
  - **DEUX POCHES, jamais additionnées.** Règle pure `deuxPoches`
    (lib/versements.js) : une marche dans l'ordre du temps sur les mouvements
    d'espèces d'une boutique. **LE TIROIR** = ventes et règlements en espèces,
    moins ce qu'ils ont payé, moins les versements. **L'ENVELOPPE** = ce que
    le DG y a mis, moins ce qu'on y a pris. Dans cet ordre : (1) une ENTRÉE
    rembourse d'abord l'enveloppe si elle est entamée, le reste va au tiroir
    (« fonds de caisse entamé, les ventes viennent rembourser ») ; (2) une
    DÉPENSE se paie sur le tiroir, l'enveloppe ne complète que ce qu'il ne
    couvre pas — et jamais au-delà de ce qu'elle contient (au-delà, c'est le
    tiroir qui se creuse) ; (3) un VERSEMENT ne sort QUE du tiroir ; (4) une
    REMISE du DG va dans l'enveloppe, jamais dans le tiroir.
  - **Le « montant attendu dans le tiroir » = la recette seule.**
    `fondsAVerser` rend `montant` (le tiroir) et `aVerser` (la même chose : il
    n'y a plus rien à retrancher), plus `fondsPlafond`, `resteFonds`,
    `fondsEntame`, `depensesSurFonds`. Le carré « Fonds à verser » dit « le
    fonds de caisse est gardé à part : il n'est pas là-dedans » ; les Entrées
    n'additionnent plus le fonds remis.
  - **L'enveloppe est INFORMÉE à la clôture, jamais demandée** (15/09/2026 —
    un comptage obligatoire a été posé puis RETIRÉ le jour même : « enlève
    cette restriction de compter l'enveloppe… tant qu'elle a été entamée,
    l'information suffit déjà. Elle est compensée automatiquement quand il y a
    vente, et à la clôture le système informe combien a été restitué dans
    l'enveloppe. C'est déjà suffisant. »). La clôture dit l'état (intacte, ou
    entamée de X avec ce qu'il doit rester) **et le mouvement du jour** (ce
    qui y a été pris, ce que les recettes ont restitué). Aucun champ, aucun
    écart d'enveloppe, aucun blocage. ⚠ Conséquence assumée par Timo :
    **l'enveloppe n'est jamais comptée physiquement.**
  - **Le réglage de ⚙ Paramètres COMMANDE le fonds, à la hausse comme à la
    baisse** (15/09/2026 : « le réglage dans les paramètres doit rester utile,
    car à tout moment je peux augmenter ou diminuer le fonds de caisse et ça
    devrait passer par les paramètres »). ⚙ Paramètres → Boutiques → 💼 Fonds
    de caisse : on saisit **le NOUVEAU montant**. Règle pure
    `planFondsCaisse`, qui REMPLACE `planRemiseFonds` (retirée) : à la hausse
    le DG **apporte** la différence, à la baisse il la **reprend**. Une remise
    porte un `fonds_caisse.montant` POSITIF (ligne négative, une entrée
    d'enveloppe) ; une reprise un montant NÉGATIF (ligne positive, une
    sortie). La caisse centrale suit : **si j'augmente, la caisse du DG
    diminue ; si je diminue, c'est reversé sur la caisse du DG** (ou la
    BANQUE, au choix — « Chez le DG » d'office). Administrateur PRINCIPAL
    seul, revérifié dans le geste. **Le tiroir des ventes n'est jamais
    touché**, ni par une remise ni par une reprise, et la fenêtre le dit.
  - **Serveur** : `securite-16` (créer = le DG seul, montant forcé à
    − `fonds_caisse.montant`), puis **`securite-19`** (seule la DATE se
    corrige, par le DG) et **`securite-20`** (le montant peut être NÉGATIF :
    la reprise ; zéro reste refusé). Le -20 contient le -19 en entier : c'est
    le seul à coller. Collé par Timo le 15/09/2026 (`true | true | true`).
  - **La DATE d'un mouvement se corrige** (`corrigerDateRemise`, bouton
    « 📅 Date » sur chaque ligne de la fenêtre, principal seul) — parce que
    « Régulariser » pré-remplissait la date à AUJOURD'HUI alors qu'une
    régularisation parle d'un argent remis dans le PASSÉ : 50 000 F sont ainsi
    tombés dans la clôture du 14/09 à DEMAKPOE (capture Timo, écart −40 800).
    La date part maintenant VIDE en régularisation, avec un mot en rouge.
    Seule la date bouge ; montant, origine et fonds restent gravés.
  - **« Payé avec : Le fonds de caisse »** (15/09/2026 — RETOURNE le « laisse »
    du 14/09, qui valait quand le fonds était DANS le tiroir) : « de sorte que
    si pas d'argent et il faut effectuer une dépense, fonds de caisse apparaît
    (gérant) ». Règle pure `fondsProposable` : l'option n'apparaît **JAMAIS
    « au cas où »** — il faut le rôle (`ROLES_FONDS_CAISSE` = gérant, admin),
    une enveloppe non vide, un montant saisi, un **TIROIR QUI NE SUFFIT PAS**,
    et une enveloppe capable de couvrir ce qui manque. Mot pour mot :
    « 20 000 dans la caisse alors que la dépense doit être 30 000 : la dépense
    prend les 20 000 de la caisse et on passe avec 10 000 de fonds de caisse…
    pour des dépenses où il n'y a même pas la caisse, c'est le fonds de caisse
    qui sera utilisé ». DEUX cas, **UNE règle d'affectation** : le tiroir paie
    ce qu'il peut, l'enveloppe complète. Le choix ne change pas le partage, il
    le rend voulu et visible ; pour le reste c'est une dépense de caisse
    ordinaire (même `sortDuTiroir`, même validation du DG, même blocage de
    clôture). Un mot en ambre annonce le partage, la confirmation le répète.
  - **On ne sort pas du tiroir plus qu'il ne contient** (15/09/2026 : « si
    dépense dépasse fonds de caisse, impossible de dépenser » ; sur deux
    dépenses en attente : « si on valide la première, la seconde refuse
    jusqu'à ce que le tiroir contienne l'argent nécessaire » ; sur l'argent
    avancé de sa poche : « elle attendra que le tiroir soit capable et après
    validation elle reprend son argent »). Règle pure `critiqueSortieTiroir` :
    **la limite est le tiroir PLUS ce qu'il reste dans l'enveloppe**, pas le
    fonds seul. Posée aux TROIS moments où l'argent sort hors versement : la
    saisie (mesurée sur la caisse QUI PAIE), la validation du DG, et le
    remboursement d'une avance de frais en espèces. Le refus nomme les
    montants et la porte de sortie (« une avance personnelle »).
    ⚠ **UNE BOUTIQUE À ZÉRO VENTE PEUT TOUJOURS CHOISIR SA CAISSE** —
    vérifié à sa demande le 19/09/2026 (« vérifie voir si une boutique avec
    zéro vente peut toujours choisir la caisse de la boutique pour les
    dépenses »), en exerçant les vraies règles : `optionsPayeAvec` **ne
    regarde JAMAIS le tiroir**, « La caisse de X » est donc toujours dans la
    liste ; c'est le GESTE qui refuse. Zéro vente et aucun fonds → refus
    (« … : 0 F. Attendez une recette. Sinon, choisissez une avance
    personnelle ») ; zéro vente avec un fonds de 50 000 → une dépense de
    3 000 **passe**, prise sur l'enveloppe ; 60 000 → refus. C'est exactement
    la règle du 15/09, rien à corriger.
    **« Laisse comme c'est » (19/09/2026)** : proposé de GRISER l'option sur
    une caisse vide — refusé. Le refus explique mieux qu'une option absente,
    et il donne la porte de sortie. **Ne pas le reproposer.**
    ⚠ À savoir, et c'est voulu : le choix explicite « Le fonds de caisse »
    reste réservé au gérant et à l'admin (`fondsProposable`), mais **l'argent
    de l'enveloppe sort quand même** pour les autres rôles qui saisissent une
    dépense — « le choix ne change pas le partage, il le rend voulu et
    visible ».
  - ⚠ **Un fonds réglé sans remise enregistrée ne retient rien** :
    `manqueRemises` le mesure, le RÉSUMÉ de 🔒 Caisse le dit en rouge
    (« réglé X, jamais remis »), et « Régulariser » comble le trou de
    traçabilité SANS toucher au montant du fonds.
  - **Ce qui a été RETOURNÉ, et qu'il ne faut pas reconstruire** : le réglage
    du 13/09 (« le versement attendu = solde − fonds fixe », le fonds
    « conservé » dans le tiroir) ; et la décision du 14/09 (« chaque remise
    AUGMENTE le fonds ET entre dans son tiroir », `fondsRemisDuJour` compté
    dans la recette de la clôture). Les deux venaient d'un fonds rangé dans le
    tiroir. Leur histoire reste utile : c'est en cherchant un écart de
    −40 800 F sur la clôture du 14/09 à DEMAKPOE que Timo a tranché
    l'enveloppe. Ce qui n'a PAS bougé du 14/09 : le fonds est toujours de
    l'argent de BMI venu du DG ou de la banque, **jamais « laissé sur les
    ventes »** (« il ne doit y avoir AUCUN lien entre le fonds de caisse et
    les ventes. Le seul lien, c'est la compensation »), il n'est ni vente ni
    charge (`CATEGORIES_HORS_CHARGES`), et **on ne le verse jamais**.

- **« Payé avec : la caisse du comptable »** (13/09/2026) : quatrième origine
  (`PAYE_AVEC_COMPTABLE`), **réel seulement** (`optionsPayeAvec(…, {
  avecComptable: !afficheChiffresFormation })`, « Chez le comptable » n'a pas
  de jumelle). Charge de la boutique ; **sortie de la caisse « Chez le
  comptable » quand le comptable la pointe « Remis »** (`mouvementsComptable`
  lit aussi `payeeParLeComptable`, le panneau du comptable la liste « à
  remettre » avec « dépense de X, payée avec ma caisse ») ; ne touche pas le
  tiroir (`sortDuTiroir` faux), ne bloque pas la clôture. Le serveur accepte
  déjà le pointage du comptable sur toute dépense existante (champs
  `decaisse_le` / `decaisse_par` seulement) : rien à coller. **« De l'argent
  remis par le DG » = l'argent de BMI qui est chez le DG**, pas son argent
  personnel ; un apport personnel n'existe pas encore dans l'application.
  **« Laisse » (14/09/2026)** à trois propositions. Deux tiennent toujours, ne
  pas les reproposer : restreindre « remis par le DG » à l'admin ou le faire
  valider quel que soit le montant ; un « apport de départ » pour la caisse
  Chez le DG (elle part de zéro, et Timo le sait). ~~Un choix « fonds de
  caisse » dans « Payé avec » (le fonds EST dans le tiroir : c'est « la caisse
  de la boutique »)~~ — **RETOURNÉ le 15/09/2026** : le fonds n'est plus dans
  le tiroir mais dans une enveloppe, et Timo a DEMANDÉ ce choix (voir le point
  « Payé avec : Le fonds de caisse » plus haut). Le « laisse » du 14/09 ne
  valait que tant que le fonds vivait dans le tiroir.
- **Un versement n'est JAMAIS une dépense** (10/09/2026, capture : « pourquoi
  il pense que le versement est une dépense ? » — résultat du jour à
  −252 299). Il n'est une sortie que pour la caisse (fonds à verser,
  clôture). Tableau de bord (cartes, graphique, synthèse par période),
  export « Dépenses », journal comptable **et l'écran 💰 Dépenses lui-même —
  sa liste ET son « Ce mois »** (11/09/2026 : « pourquoi jusqu'à lors les
  versements sont considérés comme dépense ? » — cet écran avait été oublié,
  un écran oublié fait mentir la règle) passent par `horsVersements`
  (`lib/constants.js`, où vit `CATEGORIE_VERSEMENT`, réexportée par
  lib/versements.js) ; les versements ont leur export « Versements », et
  l'écran DIT où les retrouver (🔒 Caisse) plutôt que de les faire disparaître
  en silence.
- **✖ Rejet d'un versement** (10/09/2026, « l'argent doit retourner comme
  jamais versé ») : **qui valide rejette** (DG pour Chez le DG / BANQUE,
  comptable pour Chez le comptable), **en attente seulement**, motif
  obligatoire, rejet inaltérable, rejeté jamais validé. « Jamais versé » =
  la sortie ET l'entrée miroir passent à **0 F** (montant d'origine gardé
  dans `versement.montant`) : tout ce qui additionne les dépenses l'ignore
  sans exception à écrire. Le gérant reçoit un message. Règle pure
  `critiqueRejet` / `rejeterVersement` (lib/versements.js) ; serveur
  `securite-12` (montant forcé à 0 ; le comptable n'obtient que ce geste en
  plus de son pointage, porte `rejetVersement` de `save`).

### Validation des dépenses par le DG (12/09/2026)
- Timo : « ce n'est pas mieux de mettre en place un système de validation
  des dépenses par l'administrateur ? » puis « on met un seuil : **à partir
  de 5 mil, il faut valider ; moins de 5 mil, pas besoin** », « **seules les
  dépenses validées comptent** », « **la clôture impossible s'il y a des
  dépenses liées à la caisse qui ne sont pas validées** ». UNE règle pure,
  `lib/validationDepenses.js` ; serveur `securite-15`.
- **Qui valide : le DG = administrateur PRINCIPAL** (comme les versements),
  dans 📤 Dépenses, encadré permanent « ⏳ Dépenses à valider par le DG »,
  **la boutique regardée seule** (« Ailleurs, en attente : … » dit où il en
  reste). Une dépense saisie par le DG lui-même est validée d'office. Le
  rejet : motif obligatoire, **montant ramené à 0** (l'origine reste dans
  `validation.montant`, description « ✖ REJETÉE (motif) — … »), l'auteur
  reçoit un message ; si l'argent était sorti du tiroir, **le manque se voit
  à la clôture** (« Dépenses rejetées par le DG ce jour-là », dû par la
  personne qui l'a saisi). Une décision ne se défait pas.
- **En attente = ne compte nulle part** : tiroir et fonds à verser
  (`compteDansLaCaisse`), tableau de bord, journal, export, « Ce mois » de
  l'écran Dépenses (`depensesComptees`, constants.js — et non plus
  `horsVersements` seul). L'écran le dit à côté du « Ce mois ».
- **L'origine des fonds est demandée à la saisie** (« Payé avec », les trois
  propositions acceptées : « la caisse de la boutique », « une avance
  personnelle », « de l'argent remis par le DG »). **« Payé avec » nomme
  CHAQUE caisse** (capture Timo, 13/09/2026 : « il peut recevoir dans une
  boutique et valider pour une boutique… même si le haut est BMI DEMAKPOE, il
  a la possibilité de choisir BMI APESSITO comme boutique qui a sorti
  l'argent ») : « La caisse de X » pour chaque boutique visible de l'espace
  regardé, la regardée en tête (`optionsPayeAvec`) ; **la dépense est
  enregistrée sur la boutique dont la caisse a payé** (`interpreterPayeAvec`
  → origine + boutique ; sa clôture et ses fonds à verser la voient), la
  confirmation le dit et le message final dit où la retrouver. Seule la caisse de la
  boutique, en espèces, sort du tiroir ; l'avance et l'argent du DG sont des
  charges qui ne touchent jamais la clôture. Une ligne sans `paye_avec`
  (anciennes, dépenses automatiques) = caisse de la boutique.
- **Avance personnelle = somme à rembourser** dès qu'elle compte (validée, ou
  sous le seuil) : encadré « 💼 Avances de frais à rembourser » dans 🔒 Caisse,
  trois façons — **en espèces depuis la caisse (gérant, admin)** : une sortie
  « Remboursement d'avance de frais » (`CATEGORIES_HORS_CHARGES`, la charge
  est déjà comptée) qui sort du tiroir le jour du remboursement ; **avec le
  salaire (admin)** : une prime `hors_cnss` sur la paie du mois (`paieMois`
  l'ajoute au net, pas à la base CNSS, `remunerationCNSS`) ; **par le DG
  (admin)** : rien ne bouge. Jamais soi-même (sauf admin). L'employé suit
  ses avances dans 💵 Mon salaire (« Mes avances de frais »). Un
  remboursement ne se défait pas.
- **La clôture est bloquée** (`depensesBloquantCloture` / `motifBlocageCloture`,
  message en rouge, bouton grisé, refus DANS le geste) tant qu'une dépense en
  espèces payée avec la caisse de la boutique attend, **jusqu'au jour clôturé
  inclus** ; Flooz, avances et argent du DG ne bloquent pas (ils ne touchent
  pas le tiroir). À dire aux vendeuses : une grosse dépense en espèces se fait
  valider AVANT la fermeture, sinon la caisse ne se clôture pas.

### 🏦 DG, BANQUE, COMPTABLE : trois pastilles du tableau de bord (12/09/2026)
- Timo : « les dépenses de chez le DG et du comptable sont déduites d'où
  alors ? » — le comptable avait sa caisse, le DG et la banque non : l'argent
  versé chez le DG sortait du suivi. Décisions, dans l'ordre : **« DG et
  banque sur le même modèle que le comptable »** ; **« ramener cet onglet
  dans le tableau de bord, comme Chez le comptable s'y retrouve »** (l'onglet
  à part de 2.101.158 a été retiré) ; **« séparer chacun… avoir les onglets
  DG, BANQUE et COMPTABLE »**. Donc **trois pastilles** dans la rangée du
  tableau de bord (`libellePastille` : « 👤 DG », « 🏦 BANQUE », « 🧾
  COMPTABLE »), réelles seulement ; **DG et BANQUE n'existent que pour
  l'admin PRINCIPAL** (`principal` dans `PASTILLES`, revérifié à l'affichage)
  et ne montrent RIEN d'autre que leur caisse (`caisseSeule` : ni ventes, ni
  dépenses, ni stock, ni exports) ; COMPTABLE garde en plus ses sorties comme
  avant (valeur interne « Chez le comptable » inchangée).
- **Trois caisses LUES, rien d'écrit** (`lib/caissesCentrales.js`, UNE carte
  `components/CarteCaisse.jsx`, exercé par le banc) : **Chez le DG** —
  entrées = versements « Chez le DG » VALIDÉS ; sorties = dépenses « payées
  avec de l'argent remis par le DG » qui comptent + avances de frais
  remboursées par le DG. **BANQUE** — entrées = versements BANQUE validés
  (banque, bordereau) ; sorties = dépenses payées par **virement bancaire**
  qui comptent. **Chez le comptable** — entrées = versements pointés
  « Encaissé », sorties = remises pointées « Remis », ce qui attend son
  pointage est dit à part. En attente et rejeté n'y sont jamais. Boutiques
  de l'espace regardé (+ TERRAIN). **Les dépenses restent des charges de
  leur boutique** : le résultat ne change pas, on suit seulement d'où
  l'argent est parti. Pas de montant de départ (proposé, pas demandé).
- **Chaque caisse se lit en RELEVÉ** (12/09/2026 : « ce sont les totaux ou
  sur une période ? » → « Relevé… lance ») : **le sélecteur de période du
  tableau de bord** (écrit UNE fois, `selecteurPeriode`, affiché aussi pour
  les trois pastilles) commande quatre lignes — **solde au début** (tout ce
  qui précède la période), **+ entrées de la période**, **− sorties de la
  période**, **solde à la fin** — et la liste des mouvements de la période
  seulement. Règle pure `releve(bilan, du, au)` (lib/caissesCentrales.js),
  exercée par le banc (septembre : 250 000 + 300 000 − 45 000 = 505 000).
  Une période passée ignore ce qui suit ; « Depuis le début » = solde de
  début 0. Dates retenues : validation d'un versement, pointage du
  comptable, date de la dépense. **Sous le relevé, rien d'autre** (capture
  Timo, 12/09/2026 : « Total des dépenses 0 F », un second « Période » et
  « Dépenses — cette semaine 0 F » répétaient le relevé du comptable) : les
  trois pastilles n'ont que leur relevé (`caisseChoisie`), COMPTABLE garde
  ses exports (sorties, journal).
- **Le relevé s'imprime et s'exporte** (12/09/2026 : « vous avez dit que c'est
  comme un relevé… pourquoi c'est impossible d'exporter pour imprimer ? » →
  « Lance ») : sur chaque carte, **« 🖨 Imprimer le relevé (PDF) »**
  (`genererReleve`, src/pdf.js — les briques communes : entête, bandeau de
  titre « RELEVÉ — caisse », pied de page ; période en clair, les quatre
  lignes en grandes cases, les mouvements dans l'ordre des dates avec
  colonnes Entrée / Sortie et le total de la période ; fichier « Relevé -
  caisse - du au ») et **« Exporter (CSV) »** (mouvements puis les trois
  soldes). Le PDF reprend l'écran tel quel, même période, mêmes chiffres ;
  le banc MESURE le texte écrit.

### 📒 LE COMPTE DE L'EXPLOITANT : LA CAISSE DE BMI CHEZ LE DG, À PART DE CE QUE BMI LUI DOIT (23/09/2026)
- Timo : **« d'après le code, le DG peut sortir l'argent plus qu'il n'en
  dispose ? »** — oui : rien ne limitait « Chez le DG » (la seule limite de
  l'application est celle du tiroir, `critiqueSortieTiroir`), et son solde
  passait en négatif **sans que personne ne le voie**. Puis : « dans le
  business, cet apport du responsable s'appelle comment ? documente-toi » →
  **BMI est une ENTREPRISE INDIVIDUELLE** (sa réponse) : c'est le **compte de
  l'exploitant**, compte **104** du plan OHADA (1041 apports, 1048
  prélèvements…), que le comptable vide en fin d'année dans le **capital
  personnel (103)**. « Lance ». Règle pure `lib/compteExploitant.js`,
  composant `components/CompteExploitant.jsx`, serveur **`securite-31`**.
- ⚠⚠ **LA PASTILLE 👤 DG MÉLANGEAIT DEUX CHOSES QUE LA COMPTABILITÉ SÉPARE** :
  **(1) la caisse de BMI chez le DG** — ce que les boutiques lui ont versé,
  moins ce qui en est sorti ; de l'argent de BMI dans ses mains, **JAMAIS
  négative** ; **(2) le compte de l'exploitant** — ce que BMI lui doit : il
  MONTE quand il paie une dépense de BMI de sa poche (apport) ou met de
  l'argent dans BMI, il DESCEND quand il en prend pour lui (prélèvement).
  **Un solde négatif y est PERMIS** (c'est son entreprise — l'interdit du
  compte courant débiteur, art. 356 AUSCGIE, ne vaut que pour une société)
  **et se LIT** (`phraseSoldeExploitant`, en rouge). Le « solde négatif » du
  matin n'était rien d'autre qu'un apport qui n'avait pas de nom.
- **LE PARTAGE SE FAIT TOUT SEUL** (`compteExploitant`, UNE marche dans
  l'ordre du temps, le même jour ce qui ENTRE avant ce qui SORT) : une
  dépense « payée avec de l'argent remis par le DG », un fonds de caisse
  remis, une avance remboursée par lui sortent d'abord de la caisse de BMI
  chez lui ; **ce qu'elle ne couvre pas est un APPORT automatique**, écrit
  comme tel (« payé de sa poche »). **Aucune question nouvelle aux boutiques**,
  rien ne change pour elles. C'est la règle du tiroir et de l'enveloppe,
  appliquée au DG.
- **DEUX GESTES, à lui seul** (administrateur PRINCIPAL, revérifié DANS le
  geste) : **➕ Apport** et **➖ Prélèvement**, dans la pastille 👤 DG du
  tableau de bord — montant, **date libre** (un apport de départ parle du
  passé : « mise de départ » = ce qu'il avait déjà engagé avant
  l'application, le solde d'ouverture que le « laisse » du 14/09 avait
  écarté), **motif obligatoire** (une sortie sans motif ne s'explique à
  personne — et le comptable range les prélèvements selon leur nature).
  ⚠ **Un prélèvement ne dépasse JAMAIS la caisse de BMI chez lui** : on ne
  prend pas ce qui n'y est pas ; le refus nomme le solde et la porte de
  sortie (« un versement ou un apport n'a pas été saisi »). **Rien ne
  s'efface** : une erreur se corrige par le geste inverse (le serveur refuse
  toute réécriture).
- ⚠⚠ **UN PRÉLÈVEMENT N'EST JAMAIS UNE CHARGE** : les deux catégories
  (`CATEGORIE_APPORT_EXPLOITANT` / `CATEGORIE_PRELEVEMENT_EXPLOITANT`,
  constants.js) sont dans `CATEGORIES_HORS_CHARGES` — tableau de bord,
  résultat, « Ce mois » de 📤 Dépenses, exports les ignorent ; il baisse le
  capital, pas le résultat. **Le journal SYSCOHADA les écrit en 104**
  (`lignesJournal`, core.js : apport = 571 / 1041, prélèvement = 1048 / 571,
  journal OD, pièce EXP-…), jamais en compte de charge. Une ligne de la
  table des dépenses, **boutique « Chez le DG »** (réelle, sans jumelle,
  comme la caisse du comptable — le serveur la classe `reel`).
- **Deux relevés par LA carte commune** (`CarteCaisse`, qui reçoit désormais
  `mots` — APPORT / PRÉLÈVEMENT — et `phraseSolde`) et LA règle du relevé :
  imprimables, exportables, même période. **Ce que le comptable a besoin de
  lire** pour son écriture de fin d'année. ⚠ **Ce que ça ne fait PAS, et
  l'écran le dit** : le bilan, le capital personnel, l'impôt — c'est le
  comptable. L'application tient le registre.
- ⚠ **À dire à Timo** : un exploitant individuel **n'a pas de salaire** — ce
  qu'il prend pour vivre est un prélèvement (1043). S'il est sur le bulletin
  de paie de l'application, c'est faux comptablement (dit le 23/09, pas
  tranché). Et la BANQUE n'a toujours **aucune limite** (une dépense par
  virement n'est comparée à rien) : pas demandé, pas construit.
- ⚠ **LE COUPLE : `securite-31`** (nouvelle fonction et nouveau déclencheur,
  ne touche aucune règle existante) : créer un apport ou un prélèvement =
  le PRINCIPAL seul ; ligne bien formée (`exploitant.sens`, la catégorie qui
  va avec, montant > 0, motif, caisse « Chez le DG ») ; **rien ne se
  réécrit**. ⚠ La limite « pas plus que la caisse » reste à l'APPLICATION :
  la base ne connaît pas le solde (une lecture, jamais écrite). **C'est le
  seul à coller.** Le banc SQL (`tester-argent`, **209** contrôles) le
  rejoue par UPSERT — ⚠ deux de ses contrôles « rassuraient sans protéger »
  au premier jet (la ligne à modifier n'existait pas dans leur transaction :
  0 ligne touchée, pas un refus) ; refaits pour insérer PUIS modifier dans
  le même essai, et `DEBUG=1` affiche désormais QUEL déclencheur a refusé.
  ⚠ Dans ce banc, l'apostrophe de « l'exploitant » se DOUBLE dans le
  littéral SQL (`CAT_APPORT="Apport de l''exploitant"`).
  **Collé par Timo le 24/09/2026** — sa première capture disait
  `true | false | true` : la phrase de vérification, pas le déclencheur (voir
  le piège au § 5) ; la ligne corrigée a répondu `true` sur sa base.
- **Le banc** (`verifier-cloisonnement`, **1865** contrôles) exerce la
  marche (partage automatique, même jour, mise de départ, solde négatif),
  les refus, le journal 104, lit le composant, le tableau de bord, la carte,
  le SQL et la carte du code ; **éprouvé** en inversant l'ordre du même jour
  et en remettant le prélèvement dans les charges : cinq contrôles tombent.
  Cinq contrôles RETOURNÉS (la carte DG devenue composant, `nouvelleDepense`
  ×18, la liste hors charges, le mot « Entrées » qui suit `mots`, les cartes
  nommées comptées dans deux fichiers).

### 🏗 PAYER AVEC LA CAISSE DU DÉPÔT CHANTIER : AVERTI, JAMAIS BLOQUÉ (10/11/2026, « b »)
- Captures Timo de 📤 Dépenses : « Ailleurs, en attente… j'ai pas compris » — une « Achat marchandises » de 1 142 000 F par ANGELE, « à TERRAIN, payée avec la caisse de la boutique » : la caisse du DÉPÔT CHANTIER (l'argent des clients) avait payé, et rien ne permettait au principal d'aller la voir (la pastille TERRAIN n'existait pas dans 📤 Dépenses). Proposé : a) retirer le dépôt chantier de « Payé avec », b) le garder avec un avertissement → **« b »**.
- « La caisse de 🏗 DÉPÔT CHANTIER » reste proposée à tous ; choisie, **une phrase ROUGE sous la case** (`AVERTISSEMENT_DEPOT_CHANTIER`, `data-avertissement-depot-chantier`) et **la confirmation commence par** `confirmationDepotChantier(boutique)` (« … sort du 🏗 DÉPÔT CHANTIER (l'argent des clients pour leurs chantiers), pas de la caisse de X »). `paieAvecDepotChantier` (lib/validationDepenses.js). Jamais un refus ; la description n'est pas rendue obligatoire.
- **Les vrais mots** : le message au DG (`construireDepenseSaisie`) dit « à 🏗 DÉPÔT CHANTIER, payée avec la caisse de 🏗 DÉPÔT CHANTIER (l'argent des clients pour leurs chantiers) » (`libelleCaisse`, `phrasePayeAvecDepense`) ; le journal aussi ; `libelleChoixPayeAvec` passe par `libelleCaisse`. Plus jamais « TERRAIN » ni « la caisse de la boutique » dans ce message.
- **📤 Dépenses** : la pastille « 🏗 DÉPÔT CHANTIER » en haut, **l'administrateur seul** (`avecTerrain={profile.role === "admin"}` — le gérant si Timo le demande) ; « Ailleurs, en attente » est RETOURNÉ en « Une dépense attend / D'autres dépenses attendent aussi votre validation dans : » + un BOUTON par caisse qui l'ouvre (`data-ailleurs-dg`). Rien à coller. Banc (+3, l'écran RENDU pour le principal et le gérant ; éprouvé : pastille retirée, phrase rouge retirée, ancien message — chacun tombe), un contrôle RETOURNÉ (« Ailleurs, en attente »). Chapitre 17 à jour.

### 💵 LA DOTATION DE CAISSE D'UNE BOUTIQUE (10/11/2026, « A b, B les trois avec comptable, C a, D prévenu par WhatsApp à l'enregistrement et à la validation, l'administrateur aussi est informé »)
- ⚠ **Le NOM est « Dotation de caisse »** (Timo, le même jour : « Dotation de caisse au lieu de remise de DG au tiroir ») : catégorie, écran, messages, modèles WhatsApp **`dotation_caisse`** / **`dotation_caisse_recue`**, manuel. Les noms INTERNES (`remise_tiroir` sur la ligne, `lib/remiseTiroir.js`, la fonction SQL `depenses_regles_remise_tiroir`) n'ont pas bougé : ils ne se voient pas.
- Timo : « l'argent peut-il quitter physiquement la caisse du DG vers la caisse du gérant ? » — avant, seul le fonds de caisse (l'ENVELOPPE) le permettait. Règle pure **`lib/remiseTiroir.js`** ; les lectures `estRemiseTiroir` / `remiseTiroirRecue` vivent dans constants.js (versements.js et caissesCentrales.js les lisent sans tourner en rond).
- 🔒 Caisse → cadre **« 💵 Dotations de caisse »** : le **principal** enregistre (bouton « 💵 Dotation de caisse », `refuserSaufAdminPrincipal`) — montant, **« B »** source Chez le DG / BANQUE (son nom) / Chez le comptable (réel seulement, `sourcesRemisePour`), **motif obligatoire** ; refusé si la boutique n'a aucun gérant actif. ⚠ Pas de champ de date (le banc interdit `type="date"` dans 🔒 Caisse) : la date est celle du jour, et la remise compte de toute façon au moment de la confirmation.
- **« A b »** : rien ne compte tant que le **GÉRANT de CETTE boutique** n'a pas confirmé **« ✅ Reçu »** (`critiqueConfirmation`, fiche FRAÎCHE) — ni le tiroir, ni la caisse d'où vient l'argent. Le DG peut **« ✕ Annuler »** tant qu'elle attend (motif, montant à 0 comme un versement rejeté). Reçue, elle ne s'annule plus.
- **👤 LE GÉRANT DÉSIGNÉ** (10/11/2026, « choisir le gérant à qui il a donné si la boutique comporte plusieurs gérants… la dotation ira vers celui qui a réellement reçu l'argent » → « oui lance ») : deux gérants ou plus → case **« Remise à »** obligatoire (`gerantDesigne`, « — Choisir — ») ; un seul → d'office. La remise porte `pour_id` / `pour_nom` ; le WhatsApp et la notification ne vont qu'à lui (`destinatairesRemise`) ; lui seul a « ✅ Reçu » (`critiqueConfirmation` le nomme). Une dotation d'AVANT (sans `pour_id`) reste à tout gérant de la boutique. ⚠ LE COUPLE : **`securite-52`** (reprend securite-51 en entier ; la confirmation d'une remise qui porte `pour_id` = l'identifiant du jeton, `split_part(email)`, comparé en minuscules). Bancs `tester-argent` (+5, éprouvé : la clause retirée, AMA passe), `verifier-cloisonnement` (+4, un RETOURNÉ — le bouton « ✅ Reçu »). Chapitre 6. **Collé par Timo le 10/11/2026.**
- **« C a »** : confirmée, elle entre **TOUT ENTIÈRE dans le tiroir** à l'heure de la confirmation (type `apport` de `deuxPoches`, `detail.apports`) — elle ne rembourse PAS l'enveloppe. Elle sort de « Chez le DG » / BANQUE / la caisse du comptable ce jour-là (`sortiesRemiseTiroir`, caissesCentrales.js ; la confirmation tient lieu de pointage du comptable) ; chez le DG, le manque devient un apport de l'exploitant comme d'habitude. La clôture a sa case « 💵 Dotation de caisse » (`remisesDgDuJour`, dans le montant attendu, jamais dans la recette) ; 🔍 Détail du tiroir, 📋 Inventaire (« dont remis par le DG ») et son PDF la disent. Ligne de dépense NÉGATIVE, catégorie « Dotation de caisse », **hors charges** ; ni le journal (comme un versement : un mouvement interne de trésorerie), ni 📤 Dépenses.
- **« D »** : WhatsApp du numéro BMI sans question ni repli — **`dotation_caisse`** (UTILITY, 6 trous DANS L'ORDRE du texte : gérant, qui remet, montant, boutique, source, motif — Timo, « les trous ne sont pas ordonnés » ; le banc exige l'ordre 1, 2, 3… pour tout modèle sauf `remise_apres_vente`, déjà soumis) au gérant à l'enregistrement ; **`dotation_caisse_recue`** (UTILITY, 6 trous : administrateur, gérant, montant, boutique, quand, source) aux **administrateurs principaux** à la confirmation (mon interprétation de « l'administrateur aussi est informé », dite à Timo). Textes PROPOSÉS (`TEXTE_REMISE_TIROIR*`), **créés par Timo chez YCloud le 10/11/2026** (⚠ leur texte n'a pas pu être relu d'ici : celui proposé ; s'il diffère, recopier le sien). Plus les notifications (liste B § 11 : le gérant à l'enregistrement, les administrateurs à la réception). Jamais en formation (le mur = l'espace regardé).
- ⚠ LE COUPLE : **`securite-51`** (nouveau déclencheur `depenses_regles_remise_tiroir`, ne touche rien d'autre) — créer = le principal, ligne bien formée (montant négatif, source, motif, jamais déjà reçue) ; « ✅ Reçu » = rôle gérant ET boutique du jeton = boutique de la ligne, rien d'autre ne bouge ; annuler = le principal, en attente seulement, motif ; tout autre changement refusé. ⚠ Piège vu au banc : `avant ? 'x'` vaut NULL pour une création — sans `coalesce`, TOUTE dépense nouvelle était refusée. Banc `tester-argent` (+17, éprouvé : la garde du gérant retirée, il tombe) ; `verifier-cloisonnement` (+12, éprouvé : « C a » et « A b » remis faux, ils tombent) ; cinq contrôles RETOURNÉS (nouvelleDepense ×21, l'import de versements.js, la liste hors charges ×2, la carte du code) ; deux dans `verifier-whatsapp` (soixante et un modèles, modèles à ligne). Chapitres 6 et 22 à jour.

### 📲 L'AVIS WHATSAPP DE LA DÉCISION DU DG SUR UNE DÉPENSE (13/10/2026, « Aa, Ba, Cb, texte ok »)
- Timo : « modèle Meta pour une dépense rejetée ». Deux modèles UTILITY :
  **`depense_rejetee4`** (⚠ c'est son NOM chez YCloud — l'application envoyait
  `depense_rejetee`, introuvable : aucun rejet n'est parti avant le
  29/10/2026, capture Timo ; **un modèle se nomme dans le code EXACTEMENT
  comme chez YCloud**) (7 trous : auteur — `nom_complet` sinon `nom` —,
  montant, « catégorie — description », date, caisse (`libelleCaisse`), motif
  sans son point final, la SUITE) — **le texte accepté par Timo** ; et
  **`depense_validee`** (6 trous, la suite en 6e) — **« C b », texte PROPOSÉ
  par moi, à confirmer par Timo** (`TEXTE_DEPENSE_REJETEE` /
  `TEXTE_DEPENSE_VALIDEE`, `envoiDepenseRejetee` / `envoiDepenseValidee`,
  lib/whatsappModeles.js).
- **La suite est UNE règle** (`suiteRejetDepense` / `suiteValidationDepense`,
  lib/validationDepenses.js) lue par le message de 💬 Messages ET par le
  WhatsApp : caisse → « remettez X dans le tiroir », avance → « aucun
  remboursement » / « vous sera remboursée », caisse du DG → « reste dû ».
- **« A a »** : le message de 💬 Messages reste. Le WhatsApp part APRÈS
  l'enregistrement (`avisDecisionWhatsApp`, Depenses.jsx), à l'AUTEUR
  (`auteurDeLaDepense`), sans question ni repli (`envoyerRecuSansQuestion`) ;
  jamais à soi-même. ⚠ Le mur : le compte de l'auteur OU la boutique de la
  dépense en formation → rien. Sans numéro (réel) : l'écran le dit.
- **« B a »** : ligne PRIVÉE dans 📲 WhatsApp (`MODELES_PRIVES`,
  `depense_id` sur la ligne) ; le détail est recomposé par `texteLignePrivee`
  depuis la dépense APRÈS la décision (rejetée : le montant d'origine dans
  `validation.montant`, le préfixe « ✖ REJETÉE (…) — » retiré).
- **À créer par Timo chez YCloud** (utility, fr). ~4 F le message. Rien à
  coller. Banc `verifier-whatsapp` 52 (9, la vraie chaîne décision → ligne →
  détail), éprouvé (mur, validation oubliée, montant 0 recomposé, point du
  motif gardé) ; trois contrôles RETOURNÉS (quarante-huit modèles, modèles à
  ligne, douze privés) + un de `verifier-cloisonnement` (l'import de
  constants). Chapitre 17 à jour.

### 💸 PAYER UNE PERSONNE : « D'OÙ SORT L'ARGENT ? » (03/10/2026, « a, lance »)
- Capture Timo (virement de salaire) : « on peut ajouter les différentes
  caisses… boutique, DG, comptable ? ». **UNE question pour le salaire, les
  trois commissions de 👑 Mon équipe, l'avance et le crédit BMI** :
  `choisirSourcePaiementG(db, u, titre, profile, moyen, montant)` (calculs.js)
  → `{ boutique, champs, libelle, notifier }`. Le moyen est demandé AVANT.
  - **Virement bancaire** → sort de 🏦 BANQUE ; on ne demande que la boutique
    à qui IMPUTER la charge. **Espèces / mobile** → la caisse de chaque
    boutique de l'espace regardé, puis **👤 Chez le DG** (`paye_avec: "dg"` :
    sa caisse, puis apport automatique de l'exploitant) et **🧾 Chez le
    comptable** — DG et comptable en RÉEL seulement.
  - **Espèces d'une boutique = la limite du tiroir** (`critiqueSortieTiroir`,
    tiroir + enveloppe) : refusé, on choisit une autre caisse ou le DG.
  - La source va sur la dépense ET sur la retenue de crédit (`...src.champs`) ;
    on ne prévient que la caisse qui a payé (`src.notifier`, null pour DG /
    banque). ⚠ **Une ligne NÉGATIVE (retenue de crédit) se lit en ENTRÉE**
    dans les relevés 👤 DG et 🏦 BANQUE (`compteSigne`, `parSigne`,
    caissesCentrales.js) — avant, la retenue d'un salaire viré était ignorée
    et la banque sortait le salaire brut.
  - **Un VIREMENT demande aussi d'où il part** (03/10/2026, Timo : « virement
    veut dire payer… donc pas obligatoirement par banque » → « oui ») : 🏦
    BANQUE (`SOURCE_BANQUE`), 👤 Chez le DG (`paye_avec: "dg"`), 🧾 Chez le
    comptable (`paye_avec: "comptable"`, sortie de sa caisse quand il pointe
    « Remis », le comptable prévenu) — BANQUE seule en formation —, puis la
    boutique à qui IMPUTER la charge : la ligne « Salaires » se lit dans
    📤 Dépenses de CETTE boutique. Jamais compté deux fois (banc éprouvé).
  - ⚠⚠ **RETOURNÉ le 05/10/2026 — PLUS DE « À quelle boutique imputer cette
    charge ? » en réel** (Timo : « une dépense faite par le DG ne devrait plus
    chercher une boutique, car le DG a une caisse avec lui aussi »). « D'où
    sort l'argent ? » est la SEULE question : 👤 Chez le DG → dépense RANGÉE
    `boutique: "Chez le DG"` (+ `paye_avec: "dg"`), 🏦 BANQUE → `boutique:
    "BANQUE"`, 🧾 Chez le comptable → `boutique: "Chez le comptable"`. Elle
    compte dans les dépenses de BMI (📊 TOUTES), jamais dans le résultat d'une
    boutique ; `mouvementsDG` / `mouvementsBanque` (caissesCentrales.js) la
    lisent même hors de `nomsBoutiques` (les apports de l'exploitant, sans
    `paye_avec`, jamais deux fois). 📤 Dépenses a le cadre **« 👤 Payées chez
    le DG · 🏦 par la BANQUE »** (administrateur, réel ; `data-depenses-centrales`)
    — sans lui ces lignes n'appartiendraient à aucune liste et ne se
    supprimeraient plus. ⚠ **En FORMATION, l'imputation reste** : « BANQUE »
    n'y est pas une caisse, et le serveur classe RÉELLE toute dépense sous un
    nom inconnu (`espace_de_boutique`). Les paiements d'AVANT gardent leur
    boutique. Le bulletin d'un employé sans boutique n'a plus de ligne
    « Affectation » (sa fonction seule). Rien à coller. Banc (5 contrôles),
    éprouvé en remettant trois fautes ; deux contrôles RETOURNÉS (le virement,
    `TableauDepenses` ×3). Chapitres 16, 17, 18 à jour.
  - ⚠ **Pas touchés** (non demandés, à proposer) : la prime d'installation,
    la CNSS, les fournisseurs, le remboursement d'un crédit (une ENTRÉE) —
    ils gardent `choisirBoutiqueDebitG`. Rien à coller. Banc (8 contrôles),
    éprouvé en remettant trois fautes : chacune tombe.

### ⏳ LA RELANCE DE CONFIRMATION D'UN SALAIRE (31/10/2026, « a et b »)
- Timo : « Relance de confirmation salaire ». Un salaire payé restait
  « ⏳ à confirmer » pour toujours si l'employé n'ouvrait pas l'application.
  Règle pure **`lib/relanceSalaire.js`** (lisible par le serveur), modèle
  **`rappel_confirmation_salaire`** (UTILITY, 5 trous dans SON ordre :
  salarié, mois en lettres, montant — le chiffre seul, le texte écrit
  « FCFA » —, date, mode de paiement — `TEXTE_RAPPEL_CONFIRMATION_SALAIRE`,
  **le texte de Timo, mot pour mot**, 31/10/2026), ligne PRIVÉE dans
  📲 WhatsApp (recomposée depuis le virement, `texteLignePrivee`).
- **« a »** : 💵 Salaires → ligne dépliée → Paiements : bouton rond **📲** sur
  un paiement « ⏳ à confirmer » (`relancerConfirmation`, administrateur, fiche
  FRAÎCHE, une question, le mur = le compte de l'employé ; repli = le texte du
  modèle sur l'appareil) ; la trace `relances_main` sur le virement, seulement
  si parti du numéro BMI.
- **« b »** : la tournée de 7 h (`relancerLesConfirmationsSalaire`,
  api/rappels-du-matin.js), **du 3e au 10e jour** après le paiement
  (`JOURS_AVANT_RELANCE_SALAIRE` / `JOURS_FENETRE_RELANCE_SALAIRE` — sans la
  fenêtre, le premier matin aurait relancé tous les vieux paiements), **une
  fois** : notification à l'employé (écran `salaire`) et le WhatsApp ; la
  marque `relance_auto = { le, notif_le, whatsapp_le }` posée sur la fiche de
  PAIE RELUE (seul ce virement change), la ligne du fil en filet ; un WhatsApp
  refusé se retente le lendemain (sans seconde notification). Jamais un compte
  de formation, client, inactif ou bloqué. Sous le paiement : « 📲 relancé
  automatiquement le … · relancé le … par … » (`phraseRelances`).
- ⚠ Le serveur écrit la table `paie` avec sa clé : `interdire_escalade_paie`
  (paie-4) le laisse passer (rien d'ajouté ni de fixé par l'administrateur ne
  change) — déduit du script, non éprouvé sur la vraie base. Rien à coller.
  **À créer par Timo chez YCloud** (utility, fr). ~4 F. Banc 81
  (`verifier-whatsapp`, 15), éprouvé (fenêtre retirée, marque ignorée) ; cinq
  contrôles RETOURNÉS (58 modèles, modèles à ligne, 18 privés, le bilan de la
  tournée ; la lecture de la paie dans `verifier-cloisonnement`). Chapitre 18.
- **Le bouton de l'employé s'appelle « ✅ Confirmer la réception »** (31/10/2026, « a, renomme le bouton » — avant : « J'ai bien reçu ce montant ») : les mêmes mots que le texte du modèle WhatsApp.

### 📅 LE PREMIER MOIS DE PAIE SUIVI (04/10/2026, « lance la première voie »)
- Capture Timo (bulletin d'avril 2026 d'ANGELE : « Reste à percevoir
  60 000 F, aucun versement ») : les mois d'AVANT le suivi dans
  l'application s'affichaient comme impayés — payés hors de l'application.
- Règles pures `premierMoisPaie` / `moisPaieProposes` / `moisRecents` /
  `moisSuiviPour` / `critiqueDebutPaie` (calculs.js). Case **« 📅 Paie
  suivie depuis »** (👥 Utilisateurs → ⋯ Gérer → Paie, administrateur
  revérifié DANS le geste ; champ `paie_debut`, rangé dans la fiche de PAIE,
  `CHAMPS_PAIE`). Vide = le premier mois portant un virement, une prime ou
  une avance ; rien = le mois en cours seul. ⚠ **Un argent enregistré n'est
  jamais caché** : un mouvement antérieur à la case l'emporte. Jamais après
  le mois en cours (un mois à venir est refusé).
- 💵 Mon salaire ne propose que les mois suivis (12 au plus) ; 💵 Salaires
  (administrateur) s'arrête au plus ancien suivi, et un employé pas encore
  suivi le mois regardé n'est ni « 🔴 Non payé » ni compté dans la masse
  (`data-pas-encore-suivis` le dit) — le panneau CNSS suit la même liste.
- ~~Le serveur ne verrouille pas `paie_debut` côté employé~~ — RETOURNÉ le
  05/10/2026 : `paie-4-debut-paie.sql` le réserve à l'administrateur.
  Banc (10 contrôles), éprouvé (argent caché, employé non suivi compté) ;
  un contrôle RETOURNÉ (`tousEmployes`). Chapitre 18 à jour.

### ⚠ LA RETENUE DE CRÉDIT DÉJÀ COCHÉE SANS PAIEMENT DE CE MOIS (07/11/2026, « oui ajoute l'avertissement »)
- Crédit d'ANGELE : la retenue du salaire de SEPTEMBRE (payé le 03/10) avait été rattachée sous « octobre » (la ligne de retenue n'avait pas de mois, j'avais pris celui de sa date) ; au paiement d'octobre (30/10), `paieMois` déduisait 25 000 F mais `appliquerRetenuesCredit` ne trouvait rien à cocher : le crédit restait à 375 000 F au lieu de 350 000 F. **Données remises par un SQL collé par Timo le 07/11/2026 (`true | true | true`)** : accordé 400 000, remboursé 50 000 (sept + oct), reste 350 000, 14 mensualités dès novembre ; la paie d'octobre porte sa retenue ; 📤 Dépenses : salaire d'octobre à 65 000 + la retenue −25 000 ajoutée, celle du 03/10 renommée « septembre ». Ne pas relancer ce SQL.
- **L'avertissement** : `retenueSansPaiementDuMois` / `phraseRetenueSansPaiement` (calculs.js) — une échéance du mois déjà cochée qu'aucun virement de CE mois ne porte (`retenue_credit`) → « ⚠ ATTENTION… ce paiement ne notera RIEN de plus sur le crédit », en tête de la question du montant ET dans la confirmation (`envoyerVirementG`). Une deuxième paie du même mois après une première qui a retenu : rien. Jamais un refus. Rien à coller. Banc (+1), éprouvé. Chapitre 18 à jour.

### 🗑 RETIRER UNE PRIME OU UNE AVANCE SAISIE PAR ERREUR (22/10/2026, « lance, oui pour l'avance »)
- Timo : « Possible de retirer une prime sur salaire ajoutée par erreur ». Rien
  ne le permettait. 💵 Salaires → un clic déplie la ligne de l'employé → un
  bouton rond **🗑** sur chaque prime et chaque avance du mois
  (`data-prime-salaire`, `data-avance-salaire`). **L'administrateur**, la fiche
  FRAÎCHE, une confirmation, **motif obligatoire**, une ligne de journal
  (montant, mois, motif d'origine, motif du retrait). Règles pures
  `critiqueRetraitPrime` / `retirerPrime` / `critiqueRetraitAvance` /
  `retirerAvance` / `depenseDeLAvance` (calculs.js, à côté de `paieMois`).
- **Une prime** : jamais un remboursement d'avance de frais (`hors_cnss`,
  `auto: "avance_frais"` — pas de 🗑) ; **refusée si le salaire déjà versé du
  mois dépasserait le nouveau net** (l'argent est parti : on annule d'abord le
  paiement non confirmé).
- **Une avance** part AVEC sa sortie de caisse : l'argent est compté de nouveau
  dans la caisse qui l'avait payée (la confirmation le dit ; une clôture déjà
  faite devient « dépassée », le bandeau de 🔒 Caisse le signale). Elle passe
  par `refusSuppressionDepense`. Sans dépense retrouvée, seule la déduction part
  et le journal le dit.
- Une prime et une avance NOUVELLES portent un `id`, l'avance l'id de SA
  dépense (`depense_id`) ; une ancienne (sans id) se retire UNE fois (même mois,
  montant, date, motif, auteur), sa dépense retrouvée par l'employé, le jour et
  le montant — jamais celle d'un autre employé. ⚠ **Défaut réparé au passage** :
  supprimer la dépense d'une avance dans 📤 Dépenses (`annulerLiensDepense`)
  retire maintenant CETTE avance par son `depense_id` (avant : la première du
  même jour et du même montant). Rien à coller (l'administrateur écrit déjà la
  fiche de paie et supprime les dépenses). Banc (+11, l'écran RENDU par
  `scripts/_rendu-salaires.jsx`, props `moisInitial` / `employeDeplieInitial`
  pour le banc seul), éprouvé (refus du salaire versé retiré, 🗑 sur le
  remboursement, avance d'un autre prise). Chapitre 18 à jour.

### 📅 LE MOIS PROPOSÉ AU PAIEMENT D'UN SALAIRE (22/10/2026, « oui, lance le mois précédent du 1er au 15 »)
- Bulletin d'AFERIKI (embauché le 01/09) : le salaire de SEPTEMBRE payé le
  05/10 était rangé sur OCTOBRE — « Mois du salaire payé » proposait le mois en
  cours. Deux autres (AKPOSSOGNA, 03/10 ; HOWOU, 05/10) aussi rangés sur
  octobre. AFERIKI corrigé par un SQL collé par Timo (le paiement passe sur
  septembre, `paie_debut` = 2026-09, la dépense renommée).
- `moisDePaiePropose` / `JOUR_LIMITE_MOIS_PRECEDENT` = 15 (calculs.js) : du 1er
  au 15 le mois PRÉCÉDENT, à partir du 16 le mois en cours ; lu par
  `envoyerVirementG` et par l'ouverture de 💵 Salaires (s'il est dans la liste
  des mois, sinon le mois en cours). Toujours modifiable. Banc (+2), éprouvé.
  Chapitre 18 à jour.

### 🧾 LE BULLETIN DE PAIE COMPARÉ À UN BULLETIN DE SOLDE (05/10/2026, « 1 »)
- Capture d'un bulletin de l'État, « compare et fais sortir les
  différences » → trois niveaux proposés, **« 1 » choisi** : `imprimerBulletin`
  (lib/impression.js) prend le rôle dans **`LIBELLE_ROLE_EMPLOYE`** (la copie
  locale écrivait « Vendeur » pour un comptable, un resp. commercial —
  défaut oublié le 30/09) et imprime ce que la fiche de paie porte déjà :
  matricule, n° d'assuré CNSS, date d'embauche, banque avec le compte
  **masqué** (`compteMasque`) ; une ligne vide ne s'imprime pas.
- **« NIVEAU 2 » (05/10/2026, construit)** : ÉLÉMENTS DE PAIE en deux
  colonnes **Gains / Retenues** (remboursement de frais avancés = gain
  « hors brut », avance = retenue « déjà versée »), ligne **TOTAUX**, net ;
  dessous **salaire brut** = `remunerationCNSS` (sans les remboursements),
  **base CNSS** (« Non assujetti » sinon), total gains, total retenues. Puis
  **les cumuls de l'année** : règle pure `cumulsPaieAnnee(u, mois)`
  (calculs.js) — du 1er janvier OU du premier mois suivi
  (`premierMoisPaie`, donc `paie_debut`) au mois du bulletin : brut, CNSS
  retenue, net, versé, mois avec versement (un mois partiellement payé
  compte). Les chiffres sont ceux de `paieMois`, rien de recalculé.
- **📅 La date d'embauche (05/10/2026, « b »)** : elle ne se saisissait que
  dans 💵 Salaires → 🏦 CNSS, et la case y était GRISÉE pour un employé non
  assujetti. Depuis : la case de 🏦 CNSS reste modifiable, et 👥 Utilisateurs
  → ⋯ Gérer → Paie a « 📅 Embauche » (`changerEmbauche`, administrateur
  revérifié, `demanderDate` facultative — vide efface). **Le même champ**
  `cnss_date_embauche` (fiche de paie), jamais un second. Rien à coller.
- **Pas construit, à sa demande seulement** : « 3 » (l'IRPP — **avis du
  comptable d'abord** ; la loi n'a pas été vérifiée d'ici).
- Banc (8 contrôles, le bulletin IMPRIMÉ par un témoin de `printApi`),
  éprouvé (rôle d'avant, compte en entier, cumul qui ignore le mois suivi,
  brut avec le remboursement, TOTAUX retiré, versé = net). Regardé rendu
  dans Chromium. Chapitre 18 à jour. Rien à coller.

### 🖨 LE BULLETIN EST FERMÉ À L'EMPLOYÉ — TEMPORAIREMENT (05/10/2026)
- Timo, après ma réponse « oui, bonne idée, c'est déjà en place » : « temporairement
  bloquer le téléchargement du bulletin chez l'employé… lui informer de se
  référer à l'administration ». `BULLETIN_EMPLOYE_OUVERT = false`
  (constants.js) : 💵 Mon salaire n'a plus « 🖨 Imprimer mon bulletin de paie »,
  il affiche `MESSAGE_BULLETIN_FERME` (`data-bulletin-ferme`). 💵 Salaires
  (administrateur) garde son 🖨 Bulletin. **Pour rouvrir : `true`, sur sa
  demande seulement.** Le reste de 💵 Mon salaire ne bouge pas. Banc (1
  contrôle), éprouvé. Rien à coller. Chapitre 18 à jour.

### 📄 LE CONTRAT DE TRAVAIL : CDI / CDD, SA FIN, LA SORTIE (05/10/2026, « a et b »)
- Timo : « employé CDI et CDD, pas de différence de bulletin ou autre
  info ? » — le type n'existait que dans la case CNSS (grisée hors
  assujetti), rien sur le bulletin, aucune fin, et la date de sortie n'avait
  AUCUNE case. Règle pure **`lib/contratTravail.js`** (import : espace.js).
- **UNE source pour le type : `cnss_code_type`** (le code de la déclaration
  CNSS : 1 CDI, 5 CDD, 4 apprentissage, 12 stage — `TYPES_CONTRAT`). Jamais
  un second champ. ⚠ Un type jamais saisi ne s'écrit PAS « CDI »
  (`phraseContrat` rend "") ; la déclaration CNSS garde son 1 d'office.
- 👥 Utilisateurs → ⋯ Gérer → Paie : **📄 Contrat** (type, puis date de fin
  — obligatoire pour un CDD, facultative pour apprentissage / stage, aucune
  pour un CDI ; `contrat_fin`, dans `CHAMPS_PAIE`) et **🚪 Sortie** (date +
  motif `CODES_MOTIF_SORTIE`, vide = efface) — administrateur, revérifié DANS
  le geste sur la fiche fraîche (`critiqueContrat`, `critiqueSortie`). Sous le
  nom : « 📄 CDD — fin le … (dans N j) » (ambre ≤ 15 j, rouge dépassée) et
  « 🚪 Sorti le … ». La case « Type » de 🏦 CNSS n'est plus grisée.
- **📅 EMBAUCHE ET CONTRAT, UN SEUL GESTE** (05/10/2026, Timo : « on tape la
  date d'embauche, au suivant on demande le type… si autre que CDI on demande
  la durée… 6 mois et l'application calcule la fin » → « a la veille, b choix
  2 mais ce bouton disparaît après un mois si pas renouvelé et il faudra un
  nouveau contrat, lance ») : les boutons 📅 Embauche et 📄 Contrat sont
  RETOURNÉS en UN, **« 📅 Embauche et contrat »** (`changerEmbaucheContrat`) :
  date d'embauche → type (4 boutons) → hors CDI, la DURÉE tapée (`lireDuree` :
  « 6 mois », « 1 an », « 45 jours », « 3 semaines », un chiffre seul = mois).
  **La fin = LA VEILLE** (« a », `finDepuisDuree` : 05/10/2026 + 6 mois →
  04/04/2027 ; jour absent → dernier du mois). **🔁 Renouveler** (« b, choix
  2 », `renouvelerContrat`) : une durée, comptée à partir du LENDEMAIN de la
  fin (`finApresRenouvellement`), **le bouton n'existe que de 15 JOURS AVANT
  la fin** (« après le 1er rappel des 15 j », `debutRenouvellement`) **jusqu'à
  UN MOIS après la fin** (`peutRenouveler` / `limiteRenouvellement`, revérifié DANS le
  geste par `critiqueRenouvellement`, qui dit le jour d'ouverture) ; au-delà, « nouveau contrat ou date de
  sortie à saisir » sous le nom, et un nouveau contrat par 📅 Embauche et
  contrat. Aucun champ neuf (le journal garde le renouvellement) ; rien à
  coller (paie-3 couvre déjà ces cases). **🚪 Sortie en BOUT de la ligne
  Paie** (« sortie b ») : un départ n'est pas un geste de tous les jours.
  Banc (9 contrôles), éprouvé (la veille, le mois de grâce, l'ouverture à
  15 jours retirés) ; trois contrôles RETOURNÉS (le
  geste de l'embauche, les boutons, `demanderDate` ×8).
- **Bulletin** : « Contrat : CDD jusqu'au 31/12/2026 » (rien si jamais saisi) ;
  💵 Mon salaire et le dossier d'accès le disent aussi.
- **Rappel** : tournée de 7 h (`rappelFinsDeContrat`, la fiche de PAIE
  recollée par `fusionnerPaie`), notification à l'administrateur PRINCIPAL
  seul, **15 jours avant et la veille** (`JOURS_RAPPEL_FIN`) ; jamais en
  formation, jamais un compte inactif, plus rien une fois la sortie saisie.
  Une tournée manquée ne rattrape pas (le marquage sous le nom, lui, reste).
- ⚠ **LE COUPLE : `paie-3-contrat.sql`** (« écris le script pour fermer la
  porte », 05/10/2026) : il reprend `interdire_escalade_paie` de paie-1 en
  entier et y ajoute UN contrôle — hors administrateur, `cnss_code_type`,
  `contrat_fin`, `cnss_date_embauche`, `cnss_date_sortie`,
  `cnss_code_motif_sortie` ne bougent pas (upsert compris) — **et les
  cases CNSS aussi** (« oui, ferme aussi les cases CNSS », le même jour) :
  `cnss_assujetti` (décochée, la retenue CNSS sortait du net),
  `cnss_matricule`, `cnss_numero_assurance`, `cnss_mensuel`. Avant lui,
  l'employé pouvait réécrire tout ça sur SA fiche de paie. Banc
  `tester-paie` (67), éprouvé en retirant chaque groupe : il tombe.
  **Collé par Timo le 05/10/2026 (`true | true`)** — la porte est fermée.
  **`paie-4-debut-paie.sql`** (« ferme aussi le premier mois de paie », le
  même jour) reprend paie-3 en entier et y ajoute `paie_debut` : plus rien
  de la fiche de paie ne se réécrit côté employé, sauf confirmer un virement
  et demander un crédit. Banc `tester-paie` (77), éprouvé en retirant
  `paie_debut` : cinq tombent. **Collé par Timo le 05/10/2026 (`true | true`).**
- Pas construit : une indemnité de fin de CDD (loi à vérifier par le
  comptable). Banc (11 contrôles), éprouvé (sortie ignorée, rappel à tous les
  administrateurs) ; un contrôle RETOURNÉ (`demanderDate` ×9). Chapitres 2 et
  18 à jour. Rien à coller.

### 📄 LE CERTIFICAT DE TRAVAIL ET LES ATTESTATIONS (12/10/2026, « Aa, Bb, Cb, Db »)
- Timo, devant le choix du contrat de FRED : « les attestations pour les 4
  types de contrat… à chaque sortie, on puisse les délivrer ». Règle pure
  **`lib/certificatTravail.js`** (le TEXTE), mise en page
  `imprimerDocumentEmploye` (lib/impression.js), geste `delivrerDocument`
  (👥 Utilisateurs → ⋯ Gérer → ligne **Documents**, un seul bouton).
- **À la sortie** (date de sortie ARRIVÉE, `estSorti`) : CDI, CDD ou contrat
  jamais saisi → **CERTIFICAT DE TRAVAIL** ; code 4 → **ATTESTATION DE FIN
  D'APPRENTISSAGE** ; code 12 → **ATTESTATION DE STAGE** (`documentDeSortie`,
  le type vient de `cnss_code_type`). **« D b »** : en poste (ou sortie à
  venir) → **ATTESTATION DE TRAVAIL** (« depuis le …, sous contrat … », « à sa
  demande »). `documentPropose` : jamais les deux.
- **« A a »** : l'administrateur PRINCIPAL seul (`refuserSaufAdminPrincipal`
  en premier, fiche fraîche, `critiqueDocument` : date d'embauche exigée).
  **« B b »** : signé par celui qui délivre — SA `signature_personnelle` si sa
  fiche en porte une, sinon la place reste pour signer à la main — et LE
  cachet de la maison ; **le principal est le Directeur Général** (Timo :
  « actuellement l'administrateur principal est le Directeur Général »,
  `TITRE_SIGNATAIRE`). **« C b »** : une appréciation FACULTATIVE (une ligne,
  300 caractères) pour le stage et l'apprentissage seulement.
- ⚠ **Le certificat de travail reste NEUTRE** : dates, poste, « libre de tout
  engagement » — jamais le motif du départ ni une appréciation. ⚠ On ne
  connaît pas le sexe : « M./Mme », « employé(e) ». Bandeau de formation sur
  un compte de formation. Rien n'est écrit sur la fiche : une ligne de
  journal (`journalDocument`). Rien à coller. ⚠ L'article exact du Code du
  travail togolais n'a pas été vérifié d'ici (à confirmer par le comptable).
- Banc (`verifier-cloisonnement`, +9, le document IMPRIMÉ par un témoin),
  éprouvé (appréciation sur le certificat, garde du principal retirée,
  document de fin avant la sortie) ; un contrôle RETOURNÉ (⋯ Gérer : 26
  boutons). Regardé rendu dans Chromium. Chapitres 2 et 18 à jour.
- **🖋 LA MAISON PARLE** (le même jour, deux attestations montrées par Timo,
  « Les 6, A b, B b ») : « Nous soussignés, BMI TOGO (…), NIF, RCCM, dont le
  siège est à Lomé (Togo), représentée par Monsieur / Madame X, Directeur
  Général, certifions / attestons que Monsieur / Madame Y » (`IDENTITE_BMI`) —
  plus « Je soussigné » ; la **pièce d'identité** (`piece_type` / `piece_num`)
  et le matricule en incise ; le **parcours** si le rôle a changé PENDANT le
  contrat (`postesOccupes` : `role_avant` + `role_change_le` posés par
  🎭 Rôle — ⚠ seul le DERNIER changement est connu) ; « Il / Elle nous quitte
  à la date du …, libre de tout engagement » ; « En foi de quoi, nous lui
  délivrons… ». **« B b »** : le titre reste bleu BMI, souligné ; texte
  justifié, retrait de première ligne ; « Fait à Lomé » à droite ; « Pour BMI
  TOGO, Le Directeur Général », la signature POSÉE SUR le cachet. Banc (+2,
  quatre RETOURNÉS), éprouvé. Regardé dans Chromium. Chapitre 18 à jour.

### 📤 LE DOCUMENT DE FIN DE CONTRAT DANS L'ESPACE DE L'EMPLOYÉ, PUIS L'ACCÈS FERMÉ À 24 H (14/10/2026, « A a pour les CDI et b pour les CDD, B b, C ok, D oui »)
- Timo : « un modèle Meta… son attestation de travail est disponible dans son
  espace et il a 24 heures maximum avant que son compte ne soit désactivé ».
  Règle pure **`lib/attestationSortie.js`** (lisible par le serveur) ; la
  marque `attestation_sortie = { type, dispo_le, ferme_le, par, par_id,
  appreciation, auto }` sur la FICHE ; le document n'est jamais rangé, il se
  refait à la demande (`contenuDocument`, signé de `par_id`, avec le cachet).
- **« A a » CDI (et contrat jamais saisi)** : 👥 → ⋯ Gérer → Documents →
  **« 📤 Mettre à disposition »** (`mettreADisposition`, administrateur
  PRINCIPAL, fiche fraîche, `critiqueMiseADisposition` : embauche, sortie
  arrivée, pas deux fois). **« A b » CDD + stage + apprentissage**
  (`CODES_AUTOMATIQUES` — mon interprétation des « contrats à durée fixe »,
  dite à Timo) : la **tournée de 7 h** le fait seule le jour de la sortie
  (`api/_attestationSortie.js`, au nom du principal, notification « 📄 Fins de
  contrat » au principal ; sans embauche → dit, pas fait).
- **« B b »** : pendant les 24 h, l'employé n'a QUE **« 📄 Mon attestation »**
  (`screens/MonAttestation.jsx`, `enSortie` dans App.jsx, `ONGLET_ATTESTATION`).
- **La fermeture, à l'heure du SERVEUR** : l'application ferme la session à la
  minute (revérifiée chaque minute), refuse la reprise après F5 et la
  connexion locale ; **le serveur refuse** `chercher-compte` et `sync-auth`
  (`accesFerme`, `messageAccesFerme`) ; la tournée de 7 h pose `actif: false`
  (+ `ferme_apres_sortie_le`), tolérance 15 min. **✅ Réactiver** rouvre
  vraiment (la marque passe dans `attestations_passees`, `attestation_sortie:
  null`).
- **« C ok »** modèle **`attestation_disponible`** (UTILITY, 5 trous : nom,
  document en minuscules, date et heure de fermeture, numéro BMI —
  `TEXTE_ATTESTATION_DISPONIBLE`). ⚠ Mon texte disait « Téléchargez-le » : faux
  pour une attestation (féminin) → **« Téléchargez ce document »**, corrigé
  AVANT sa création chez YCloud, dit à Timo. Ligne PRIVÉE (`attestation_user_id`,
  recomposée depuis la fiche). **« D oui »** : sans numéro, la marque est posée
  et les 24 h courent ; l'écran / la notification le disent.
- ⚠ **LE COUPLE : `securite-39`** reprend securite-38 en entier et ajoute
  `attestation_sortie`, `attestations_passees`, `ferme_apres_sortie_le` à la
  liste « gestion » (admin seul) — sans lui, l'employé effacerait la marque.
  **Collé par Timo le 14/10/2026 (`true | true | true | true | true`).** Bancs : `tester-comptes` (98, éprouvé : cinq tombent
  sans les champs), `verifier-whatsapp` 54 (14, éprouvé : CDI automatique,
  fermeture en retard, onglet unique retiré, serveur qui laisse entrer, ligne
  non recomposée), trois contrôles RETOURNÉS (52 modèles, modèles à ligne, 15
  privés) + trois de `verifier-cloisonnement` (F5, onglets, 27 boutons).
  **À créer par Timo chez YCloud** (utility, fr). ~4 F. Chapitres 1, 18, 25.

### 🪪 LE NOM COMPLET SUR LES DOCUMENTS (17/10/2026, « A a, B b (pour le moment) »)
- Capture Timo du devis (« Pour BMI Togo — TIMO ») : « lorsque l'identité de
  l'utilisateur est renseignée, l'utiliser plutôt que son identifiant sur les
  documents ». Règle pure **`lib/nomSurDocument.js`** (sans import) :
  `nomSurDocumentDans(personnes, nom, id)` — par l'id d'abord, sinon par le
  nom parmi les EMPLOYÉS et seulement s'il n'y en a qu'un (entre deux
  homonymes : l'identifiant reste) ; `nom_complet` (🆔 Identité) s'il est
  renseigné, sinon ce qui est écrit. `nomSurDocument(nom, id)` lit le registre
  posé par App.jsx à chaque rendu (`poserPersonnesDesDocuments` : les
  personnes de l'espace regardé — le mur — plus le compte connecté ; aucun
  hook). Sans registre (un banc), l'identifiant reste.
- **Rien d'enregistré ne change** (la vente garde « TIMO ») : c'est
  l'impression qui lit la fiche — un ancien document réimprimé sort aussi avec
  le nom complet. **« A a »** : devis PDF (« Pour BMI Togo », « Élaboré par » ;
  📋 Tous les devis passe `par_id`), reçu de vente (« Vendeur »), reçu de dette
  / versement (« Établi par », « Reçu par », le tableau des versements), bons de
  reprise / retour, facture d'achat chantier (« Remis par »), relevé des
  travaux, bon de ravitaillement, PV (le chef, « forcé par »), contrat
  (l'initiateur), inventaire PDF (versements, comptages). **« B b »** : les
  messages WhatsApp (modèles, `texteRecuComplet`, `texteBon`) gardent
  l'identifiant **pour le moment** ; les ÉCRANS aussi. Rien à coller. Banc
  (+4, le devis et les reçus IMPRIMÉS), éprouvé (devis, reçu, registre posé
  sur `db.users` brut) ; un contrôle RETOURNÉ (le reçu de versement).
  Chapitre 2 à jour.
  ⚠⚠ **RETOURNÉ le 23/10/2026 pour les REÇUS et le DEVIS** (Timo : « le nom et
  prénom des gérants sur les reçus, est-ce professionnellement une bonne
  chose ? » → « C sur les reçus, et b sur les devis, lance ») : **les reçus**
  (vente — donc aussi la facture de travaux et le reçu de dépôt chantier —,
  dette, versement, réservation, et leurs PDF) **écrivent l'IDENTIFIANT**
  (« Vendeur : ANGELE ») : ils n'appellent plus `nomSurDocument` ; **le devis**
  (« Pour BMI Togo », « Élaboré par ») écrit **le prénom et l'initiale du nom**
  (`nomCourt` / `nomCourtSurDocument` : « AKPOSSOGNA Kossiwa » → « Kossiwa A. »,
  premier mot = le nom de famille ; sans nom complet, l'identifiant). Les
  bons, la facture d'achat chantier, le relevé des travaux, le bon de
  ravitaillement, le PV, le contrat, l'inventaire gardent le nom complet
  (non demandé). **La proforma** (« c, lance », le même jour — elle n'écrivait
  AUCUN nom, PDF ni impression) porte **« Établi par : ANGELE »**, l'identifiant
  (`par`, posé par `construireProforma` ; une modification garde l'auteur), et
  **« Apporté par » est RETIRÉ du reçu de vente** (capture Timo : « l'apporteur
  ne devrait pas apparaître sur les reçus » ; la vente le garde, seul
  « Vendeur : » reste ; le « Rabais de … » d'un commercial n'a pas bougé).
  Banc (+3, éprouvés). Raison dite à Timo : la loi ne demande pas le nom du vendeur ;
  le nom complet d'un employé, sur un reçu qui circule, l'expose. Rien à
  coller. Banc (+1, le devis et les reçus IMPRIMÉS), éprouvé ; cinq contrôles
  RETOURNÉS. Chapitre 2 à jour.
  ⚠⚠ **SUR L'APPAREIL DE LA VENDEUSE, ÇA NE MARCHAIT PAS** (capture Timo,
  22/10/2026 : BMID-2026-0066 « Vendeur : ANGELE » envoyé de son téléphone,
  BMID-2026-0063 « AKPOSSOGNA Kossiwa » ; réparé sans attendre, dit à Timo).
  Une vente ne porte que `par` (pas d'id) : la règle cherche par le NOM, et le
  registre = les fiches de l'espace PLUS le compte connecté — chez la vendeuse,
  SA fiche et SON compte, deux fois le même nom, pris pour deux homonymes.
  `unParPersonne` (lib/nomSurDocument.js) compte des PERSONNES (par id), la
  copie qui porte le nom complet l'emporte. Le banc du 17/10 n'avait jamais
  joué le registre RÉEL (fiches + compte connecté) : il le joue (+1), éprouvé.

### ⚧ LE SEXE D'UN COMPTE (12/10/2026, « Ab, Ba, Ca »)
- Timo, après les attestations : « ajouter le sexe sur la fiche pour que
  l'application l'utilise ». Règle pure **`lib/civilite.js`** (sans import) :
  champ `sexe` = "H" / "F" / vide ; `civilite(u, neutre)` → « M. » / « Mme » /
  la forme neutre ; `accorde(u, masc, fém, neutre)`. **Vide, on n'invente
  rien** : « M./Mme », « employé(e) », « Mr/Mme » comme avant.
- **« A b »** : employés ET clients. Les attestations s'accordent (« M. … a
  été employé », « Mme … employée », « L'intéressée ») et le signataire aussi
  (« Je soussignée », « La Directrice Générale », `titreSignataire`). Le
  CONTRAT d'un client écrit « M. » / « Mme » (`partieClientContrat({ civ })`
  — ⚠ lib/clientEntreprise.js n'importe RIEN : l'appelant calcule `civ`).
  Le modèle WhatsApp `espace` garde son « Mr/Mme » (texte figé chez Meta).
- **« B a »** : l'administrateur seul — case « Sexe » (facultative) du
  formulaire « ➕ Nouvel utilisateur » (client et employé) et ~~⋯ Gérer →
  ⚧ Sexe~~ — **RETOURNÉ le jour même** (« On ne pouvait pas insérer le sexe
  dans ID ? » → « a ») : la question est dans le bouton rond **🆔 Identité**
  (`changerIdentite`, juste après le nom complet, Homme / Femme / Non
  précisé), le bouton ⚧ Sexe est RETIRÉ. Revérifié DANS le geste sur la fiche
  fraîche ; « Non précisé » écrit une valeur VIDE, jamais un champ retiré (la
  fusion des appareils le rendrait).
- ⚠ **LE COUPLE (« C a ») : `securite-38`** reprend securite-37 en entier et
  n'ajoute QU'un contrôle, posé AVANT « Les fiches des CLIENTS s'arrêtent là »
  (il vaut pour un client aussi) : changer `sexe` = administrateur seul.
  **Collé par Timo le 12/10/2026 (`true | true | true | true`).** Banc `tester-comptes` (91), éprouvé en retirant le
  contrôle : quatre essais tombent. `verifier-cloisonnement` (+6, deux
  RETOURNÉS : 26 boutons dans ⋯ Gérer, « Modifier l'identité d'un compte »), éprouvé.
  Chapitres 2, 14 et 18 à jour.

### 📍 LE LIEU D'AFFECTATION D'UN EMPLOYÉ SANS BOUTIQUE (05/10/2026, « Lance, texte libre, la boutique l'emporte »)
- Champ `affectation` (texte libre, 80 caractères), **seulement sur un employé
  rattaché à AUCUNE boutique** (`peutAvoirAffectation`, lib/affectation.js,
  sans import) : 👥 Utilisateurs → ⋯ Gérer → Compte → 📍, **administrateur**,
  revérifié DANS le geste sur la fiche fraîche (`critiqueAffectation`), journal
  « ancien → nouveau ». **Aucun droit** : il se lit sous le nom, sur le bulletin
  (`affectationDe`) et dans le dossier de l'employé. **La boutique l'emporte** :
  si elle arrive, le lieu reste rangé sans s'afficher, et revient si elle part.
- ⚠ LE COUPLE : **`securite-37`** reprend securite-18 mot pour mot et ajoute
  `affectation` à la liste « gestion » (sans lui, un employé écrirait le sien).
  **Collé par Timo le 05/10/2026 (`true | true | true`).** Banc `tester-comptes` (83) éprouvé sans le script :
  quatre contrôles tombent ; `verifier-cloisonnement` éprouvé (boutique qui ne
  l'emporte plus, geste sans revérification). Chapitres 2 et 18 à jour.

### 📲 L'AVIS DE PAIEMENT D'UN SALAIRE PART DU NUMÉRO BMI — `virement_salaire` (03/10/2026, le texte de Timo)
- Timo : « un modèle YCloud pour envoi automatique de message de virement
  avec le numéro BMI », puis SON texte (`TEXTE_VIREMENT_SALAIRE`, mot pour
  mot chez Meta, UTILITY, fr) — sept trous : nom (`nom_complet` sinon
  `nom`), mois en lettres, date, montant, moyen (`moyenVersement`),
  référence (celle tapée, sinon `numeroBulletin`, core.js — UNE règle avec
  le bulletin imprimé), et **{{7}} = le rôle et le numéro de celui qui paie**
  (« Comptable 91123456 », sa précision ; sans numéro → le numéro BMI).
  `envoiVirementSalaire` (lib/whatsappModeles.js).
- ⚠ **CONFIDENTIALITÉ — « on laisse d'abord » (05/10/2026)** : Timo a vu que
  le WhatsApp du téléphone BMI est partagé entre employés, et que la COPIE de
  ces messages (salaire, retenue de crédit, avancement, commission due) s'y
  lit en entier — Meta la dessine, l'application n'y peut rien. Proposé :
  couper ces envois, puis a) message sans montant, b) notification seule,
  c) laisser. **Sa réponse : laisser tel quel pour le moment.** Ne rien
  couper sans sa demande ; s'il revient dessus, repartir de ces trois voies.
- Envoyé par `envoyerVirementG` APRÈS l'enregistrement, **tout seul, sans
  question ni repli** (`envoyerRecuSansQuestion`, chargé à la demande), vers
  le numéro de la fiche de l'employé ; sans numéro, la confirmation le dit.
  ⚠ Le mur = l'espace du COMPTE de l'employé. ⚠ **Ligne PRIVÉE** dans
  📲 WhatsApp (`MODELES_PRIVES`) : phrase neutre, détail recomposé depuis le
  virement (`texteLignePrivee`) pour celui qui a payé et le principal — le
  salaire d'un collègue ne se lit pas (décision non contredite par Timo).
  ⚠ Salaire seulement (pas les avances ni les commissions — non demandé).
  Texte corrigé par lui le jour même (« du mois de {{2}} », titre « Virement
  de salaire », lignes vides) et créé chez YCloud tel quel — recopié mot pour
  mot dans `TEXTE_VIREMENT_SALAIRE`, double espace avant {{2}} compris.
- **Décision « b » (03/10/2026, « les imputations du crédit apparaissent ? »
  → non avec ce modèle)** : un mois où une échéance de crédit BMI est
  retenue part par un SECOND modèle, **`virement_salaire_credit`** (utility,
  10 trous : nom, mois, date, SALAIRE = versé + retenue, RETENUE, VERSÉ,
  moyen, référence, RESTE À REMBOURSER après la retenue — calculé par
  `appliquerRetenuesCredit` avant le message —, initiateur ;
  `TEXTE_VIREMENT_SALAIRE_CREDIT`, le texte PROPOSÉ : si Timo le crée
  autrement chez YCloud, recopier le sien). Le virement porte
  `retenue_credit` / `reste_credit` (la ligne privée se recompose). S'il ne
  part pas (pas encore approuvé), **le modèle simple prend le relais**.
  Privé aussi. **À créer par Timo chez YCloud.**
- **Créé par Timo chez YCloud le 03/10/2026** (utility, fr).
  D'ici l'accord de Meta, rien ne part et la confirmation dit pourquoi. ~4 F.
  Banc (`verifier-whatsapp`, 4 contrôles), éprouvé. Trois contrôles
  RETOURNÉS (vingt-six modèles, les modèles à ligne, cinq privés). Rien à
  coller dans Supabase.

### 💰 LA COMMISSION DEVENUE DUE S'ANNONCE DU NUMÉRO BMI (03/10/2026, « 2 due… », « 1 oui, 2 la boutique rattachée, 3 oui »)
- Modèle **`commission_due`** (UTILITY, 4 trous : bénéficiaire, montant,
  client, SUITE — `TEXTE_COMMISSION_DUE`, le texte de Timo). {{4}} =
  `SUITE_ESPACE` (« Détail dans votre espace… ») pour un employé ou un parrain
  qui a un compte client ; **pour un apporteur externe** = « Pour la recevoir,
  passez à la boutique X (Tél : …). » (`suiteBoutique`, la boutique de la vente
  ou de la pose ; décision « 2 »).
- **Qui** : le commercial (ou technicien à commission) de la vente, le
  responsable, le parrain / l'apporteur externe d'une vente, l'apporteur d'une
  pose seule. **Quand** : dès qu'elle est DUE (réception ET solde — les règles
  `commissionBloquee`, `partParrainBloquee`, `posesAvecApporteur` RÉUTILISÉES),
  pas payée, pas déjà annoncée. Règle pure **`lib/commissionsDues.js`**
  (`commissionsAAviser`, `envoiDeCommission` écrit UNE fois — la liste ET le
  détail relu y passent, `marquerCommissionAvisee`).
- **Décision « 3 »** : envoyé **le jour où l'administrateur PRINCIPAL ouvre
  l'application** (effet dans App.jsx, une fois par jour et par appareil,
  `bmi_avis_commissions:<id>:<jour>`), sans question ni repli ; la marque
  (`commission_avisee_le`, `commission_resp_avisee_le`, `apporteur.avise_le`)
  n'est posée qu'APRÈS l'accord de WhatsApp. ⚠ Le passé ne s'annonce pas :
  date due < `DEBUT_AVIS_COMMISSION` (04/10/2026) = jamais. ⚠ Le mur : réel
  seulement. **Ligne PRIVÉE** dans 📲 WhatsApp (`commission_ref` sur la ligne,
  détail recomposé pour le principal). ~4 F. **À créer par Timo chez YCloud.**
  Banc (cloisonnement 4 contrôles, whatsapp), éprouvé. Rien à coller.
- **« 2b » : le TECHNICIEN est prévenu de SA PART DES FRAIS D'INSTALLATION**
  (même modèle) : répartition faite, chantier `receptionne`, client soldé (sa
  vente, sinon la dette de pose), part > 0 et pas payée, réel seulement
  (`chantierDeFormation`). Ref `{ type: "chantier", id, user_id }`, marque
  `avise_le` sur sa ligne de l'équipe — **gardée si on refait la répartition
  sans changer sa part** (ClientsInstalles.jsx). Date due = la plus récente de
  la répartition, la réception, le dernier versement. Banc (+2, éprouvé en
  retirant la réception, le mur, le solde, la marque).

### 💰 LA COMMISSION PAYÉE S'ANNONCE AUSSI — `commission_payee` (13/11/2026, « A a, B texte ok, lance »)
- Timo : « lorsque c'est payé, l'apporteur ou le commercial ne reçoit pas de
  nouveau message ? » — vérifié : le commercial et le chef d'équipe n'avaient
  qu'un message dans 💬 Messages, **l'apporteur externe et le parrain RIEN DU
  TOUT** (la caisse seule était prévenue). **« A a » : tout le monde** —
  commercial / technicien à commission, chef d'équipe, apporteur externe,
  parrain. Le message interne de 💬 Messages reste tel quel.
- Modèle **`commission_payee`** (UTILITY, 6 trous : bénéficiaire, montant, POUR
  QUOI, date, moyen, SUITE — `TEXTE_COMMISSION_PAYEE`, **le texte proposé et
  accepté, « B texte ok »**). {{3}} = `pourCommissionPayee` (« pour la vente de
  MR ERIC », « pour 3 ventes », « pour le chantier de X » d'une pose seule,
  « d'équipe sur vos recrues ») ; {{5}} = `moyenVersement` du moyen RANGÉ sur la
  dépense (`paiement`) ; {{6}} = `SUITE_ESPACE` pour qui a un compte (employé,
  parrain — `parrain_user_id` —, apporteur qui a un compte client sur ce
  numéro, la règle de la commission due), sinon « Merci de nous avoir
  recommandé ce client / ces clients. » (`merciApporteur`).
- **UNE règle, lue sur la DÉPENSE du paiement** : `envoiDeCommissionPayee(db,
  dep)` (lib/commissionsDues.js) — `auto` commission / commission_equipe /
  commission_ext, puis ce qu'elle a tamponné (`commission_dep`, `override_dep`,
  `apporteur.dep_id` des ventes ET des dettes de pose). L'envoi ET le détail
  relu dans 📲 WhatsApp y passent. `envoyerAvisCommissionPayee` : APRÈS
  `save(next)`, sur l'état `next`, tout seul, sans question ni repli
  (`envoyerRecuSansQuestion`) ; la confirmation du paiement dit « 📲 Avis de
  paiement envoyé… », ou pourquoi rien ne part (sans numéro : où le saisir).
  Les trois gestes de 👑 Mon équipe (`payerCommission`, `payerCommissionEquipe`,
  `payerApporteur`) ; leurs boutons « 💵 » sont `BoutonRond envoi`.
- ⚠ **LE MUR** : rien quand la caisse qui paie, une vente ou une pose payée, ou
  le compte du bénéficiaire est de formation (`formation` de la règle), ni quand
  l'espace regardé l'est (`formation: regardeFormation`). **Ligne PRIVÉE**
  (`depense_id` sur la ligne) : celui qui a payé et le principal lisent le
  détail ; un règlement annulé (dépense retirée) laisse la ligne sans détail.
- 🔧 **Défaut réparé au passage, dit à Timo** : le détail recomposé d'une part
  d'installation payée (`prime_installation_payee`, lib/lignesPrivees.js)
  lisait `dep.moyen`, qu'une dépense ne porte pas — il disait toujours « en
  espèces », même payée par Flooz. Il lit `dep.paiement`.
- **À créer par Timo chez YCloud** (utility, fr). ~4 F. D'ici l'accord, rien ne
  part et la confirmation le dit. Rien à coller dans Supabase. Banc
  `verifier-whatsapp` 84 (19, dont la VRAIE chaîne, le serveur joué), éprouvé
  (mur ignoré, apporteur renvoyé à « votre espace », avis sur l'état d'avant,
  ligne non privée, « en espèces » remis) ; trois contrôles RETOURNÉS
  (soixante-deux modèles, modèles à ligne, dix-neuf privés). Chapitre 16 et
  guide commercial à jour.

### 🧾 L'HISTORIQUE DES PAIEMENTS DE COMMISSION, TÉLÉCHARGEABLE EN PDF (13/11/2026, « A c, B b, C oui, lance »)
- Timo : « EST CE ON A UN HISTORIQUE DE PAIEMENT DE COMMISSION ? TELECHARGEABLE
  EN PDF » — non : seule une petite liste « 💰 Mes paiements de commission
  reçus » dans 💵 Ma commission, sans PDF. Règle pure
  **`lib/historiqueCommissions.js`**, affichage écrit UNE fois
  **`components/HistoriquePaiements.jsx`**, PDF `genererHistoriqueCommissions`
  (src/pdf.js — le septième document des briques communes).
- **RELU, rien d'écrit** (`paiementsDeCommission`), dans les paiements déjà
  enregistrés : les dépenses « Commissions » (`auto` commission /
  commission_equipe / commission_ext + `user_id` ; les tampons
  `commission_dep`, `override_dep`, `apporteur.dep_id` des ventes et des
  dettes de pose ; un parrain par `apporteur.parrain_user_id`) et « Prime
  d'installation » (lue d'abord sur la LIGNE DE L'ÉQUIPE : `paye`,
  `date_paiement`, `dep_id` — "" = tout retenu pour un outil perdu, 0 F
  versé ; une prime dont le chantier est à la corbeille reste par sa
  dépense). Une vieille dépense « Commissions » sans `auto` se relit dans sa
  description. ⚠ **Vérifié** : ces marques existent depuis le 25/07/2026 —
  les anciens paiements retrouvent leur bénéficiaire. **Un paiement annulé
  (↩ Annuler) n'y est plus** (sa dépense est retirée).
- **« B b »** : les commissions (sur ventes, d'équipe, apporteurs externes,
  parrains) ET les primes d'installation (parts des frais, 🎁 primes de
  chantier). Une part réduite pour un outil perdu le dit sous le montant.
- **« A c »** : **👑 Mon équipe**, en bas (« 🧾 Historique des paiements de
  commission » : la période de l'écran, « Toutes les personnes » ou une
  seule, « 📄 Télécharger en PDF » / « 📄 Relevé de cette personne (PDF) »,
  « Excel ») ET **💵 Ma commission** (« 🧾 Historique de mes paiements »,
  « 📄 Télécharger mon relevé (PDF) » — il REMPLACE « 💰 Mes paiements de
  commission reçus »). **« C oui »** : le bouton rond **📄** sur la ligne
  d'une personne (Performances, ⭐ Chefs d'équipe, 🤝 Apporteurs externes)
  télécharge SON relevé — un apporteur externe n'a pas de compte : c'est le
  papier qu'on lui remet ; il n'apparaît que si elle a un paiement sur la
  période.
- **Qui voit quoi** : `ROLES_HISTORIQUE_COMPLET` (administrateur, resp.
  commercial, gérant) → tout ; **un chef d'équipe → les siens et ceux de ses
  recrues** (`clesDuChef(moi, filleulsDe(…))`). ⚠ **Dit à Timo** : le RESTE
  de 👑 Mon équipe montre tout le monde à un chef (je lui avais annoncé
  autrement) — pas changé sans sa demande.
- **Le mur** : la règle reçoit les listes DÉJÀ filtrées
  (`filtreEspaceAffichage` pour dépenses, ventes, dettes ;
  `chantiersDeLEspaceRegarde` ; `utilisateursDeLEspace`), jamais `db` entier.
  Clés : `u:<id>` pour un compte, `a:<cleApporteur(nom, tel)>` pour un
  apporteur ou un parrain.
- **UN constructeur** pour l'écran, le PDF et l'Excel (`lignesHistorique`,
  `entetesHistorique`, `resumePaiements`) : le PDF ne calcule rien — A4
  paysage, logo, période, quatre cases (total versé, paiements, commissions,
  primes), le tableau dans l'ordre des dates, le total UNE fois en bas,
  colonnes de largeur fixe (`LARGEURS_HISTORIQUE` — sans elles « CLAUDE
  (90000001) » se coupait), aucune ligne coupée entre deux pages. L'écran
  suit la règle des lignes (première colonne figée, une ligne dépliée,
  `TexteDepliable`, `PastillePaiement`, `HistoriqueArchive`).
- Rien à coller. Banc `verifier-cloisonnement` (+24 : la règle, les deux
  écrans RENDUS par `scripts/_rendu-equipe.jsx`, le PDF LU), éprouvé (sept
  fautes : prime lue deux fois, chef qui voit tout, mur ouvert dans les deux
  écrans, lignes dans le désordre, 📄 retiré, largeurs retirées) ; trois
  contrôles RETOURNÉS (sept PDF, six `enteteSociete` / `bandeauTitre`).
  Regardé dans Chromium (1300 et 390 px). Chapitre 16 et les guides
  commercial, technicien, gérant, administrateur à jour.

### 📈 L'AVIS D'AVANCEMENT D'UN EMPLOYÉ — `avancement_employe` (03/10/2026, « 3 avec montants », « on garde le texte que tu as proposé »)
- Modèle **`avancement_employe`** (UTILITY, 5 trous : nom, ancien salaire,
  nouveau, mois en lettres, motif — `TEXTE_AVANCEMENT`, le texte proposé et
  gardé par Timo ; `envoiAvancement`, lib/whatsappModeles.js). Motif vide →
  `MOTIF_AVANCEMENT_DEFAUT` (« décision de la Direction ») ; le point final
  tapé est retiré (le texte en met un).
- **Quand** : 👥 Utilisateurs → ⋯ Gérer → 💵 Salaire (`changerSalaire`), APRÈS
  l'enregistrement, **seulement une HAUSSE d'un salaire déjà connu** ; une
  **QUESTION** d'abord (« Annuler » si ce n'était qu'une correction de
  saisie) ; puis `envoyerRecuSansQuestion` (sans repli). Mois = celui du jour.
  Fiche sans numéro → l'écran le dit, rien ne part. ⚠ Le mur = l'espace du
  COMPTE de l'employé.
- **Ligne PRIVÉE** dans 📲 WhatsApp (`MODELES_PRIVES`) : l'évolution porte
  désormais un `id`, la ligne `salaire_user_id` + `evolution_id`, et le détail
  se recompose depuis l'évolution (`texteLignePrivee`) pour celui qui l'a
  envoyé et le principal. **À créer par Timo chez YCloud** (utility, fr).
  ~4 F. Rien à coller. Banc ㊼ (`verifier-whatsapp`, 4), éprouvé (la hausse
  retirée, la question retirée). Contrôles RETOURNÉS : trente et un modèles,
  modèles à ligne, huit privés. Chapitre 18 à jour.

### 🎂 LES ANNIVERSAIRES DES EMPLOYÉS : LE RAPPEL DE LA VEILLE, LES VŒUX DU NUMÉRO BMI (03/10/2026, « 1b », « on garde l'ancien texte que tu as proposé »)
- Règle pure **`lib/anniversaires.js`** (lisible par le serveur). La date vient
  de la case 🎂 de la fiche (`anniv` = "MM-JJ", jamais l'année). ⚠ Un jour
  absent du mois (29/02 une année ordinaire, « 31/04 » saisi) se fête le
  **DERNIER jour du mois** (`estFeteLe`).
- **La VEILLE à 17 h** : nouvelle tournée **`api/rappels-du-soir.js`** (second
  cron Vercel `0 17 * * *` — Lomé = GMT+0, CRON_SECRET, n'écrit RIEN), une
  notification à l'**administrateur PRINCIPAL seul** (`rappelVeilleAnniversaires` :
  « Demain, c'est l'anniversaire de NOM, BOUTIQUE », et « pas de numéro sur sa
  fiche : aucun message ne lui partira » s'il le faut ; clic → 👥 Utilisateurs).
- **Le jour même à 7 h** (`souhaiterLesAnniversaires`, api/rappels-du-matin.js) :
  le modèle **`anniversaire_employe`** (MARKETING, 1 trou : le nom complet,
  `TEXTE_ANNIVERSAIRE`), serveur seul. Rien n'est écrit avant l'accord de
  WhatsApp ; refusé → pas retenté (on ne souhaite pas en retard). La ligne du
  fil (modèle + `anniversaire_user_id` + `anniversaire_annee`, sans
  propriétaire) l'empêche une seconde fois **la même année**.
- ⚠ **LE MUR** : employés RÉELS, actifs, non bloqués — jamais un client ni un
  compte de formation. `lireTable` est écrit UNE fois (`api/_tables.js`) pour
  les deux tournées. **À créer par Timo chez YCloud : `anniversaire_employe`**
  (marketing, fr). ~14 F. Rien à coller dans Supabase. Banc ㊻
  (`verifier-whatsapp`, 11), éprouvé en remettant quatre fautes (dernier jour
  du mois, le mur, deux fois par an, tous les administrateurs) : chacune
  tombe. Contrôles RETOURNÉS : vingt-neuf modèles, serveur seul, modèles à
  ligne, le cron (`tester-notifications`).
- **« 1c » (le jour même) : le rappel de la veille part AUSSI par WhatsApp**
  (notification ET message). Modèle **`rappel_anniversaire`** (UTILITY,
  2 trous : l'administrateur, les fêtés de demain sur une ligne —
  `TEXTE_RAPPEL_ANNIVERSAIRE`, texte PROPOSÉ : s'il le corrige chez YCloud, le
  recopier), serveur seul, du numéro BMI vers ~~le numéro réglé pour l'alerte
  conseiller~~ (RETOURNÉ le 07/10/2026, « B oui » : un anniversaire n'a rien à
  voir avec les conseillers) **le numéro de SA FICHE seul** ; jamais le numéro
  BMI (`critiqueNumeroAlerte`). `rappelWhatsAppVeille`
  (lib/anniversaires.js) ; envoyé AVANT la notification et sans dépendre
  d'elle ; rien d'écrit dans la base. ⚙ Paramètres le dit sous l'alerte.
  Banc ㊻ (+2, éprouvés), trente modèles.

### 📥 UN CRÉDIT BMI D'AVANT L'APPLICATION, ET UN PRÊT N'EST PAS UNE CHARGE (03/10/2026, « lance 1 et 2, et oui pour la charge »)
- Capture Timo (🕘 Historique) : le crédit d'ANGELE (400 000 F restants d'un
  prêt remis AVANT l'application) avait été saisi par « Approuver », qui
  écrit une dépense « Prêt au personnel » DATÉE DU JOUR : une sortie de
  caisse qui n'a jamais eu lieu. « Créditer 400 000 F la boutique » proposé
  par lui → déconseillé (deux écritures fausses, le résultat restait faux).
- **📥 Crédit d'avant l'application** (👥 Utilisateurs → 🏦 Crédits BMI,
  administrateur, revérifié DANS le geste) : l'employé (espace regardé,
  libellé nom + rôle contre les homonymes), ce qui RESTE dû, mensualités et
  premier mois ou remboursement libre. **Aucune dépense, aucune caisse** ;
  marque `anterieur` lue sur la ligne. Règle pure `construireCreditAnterieur`
  / `echeancesCredit` (calculs.js).
- **↩ Date d'avant l'application** sur un crédit accordé : retire SA dépense
  (`depenseDuCredit`, auto « credit ») et garde le crédit et ses échéances
  (`marquerCreditAnterieur`) — seulement sans AUCUN remboursement, pas déjà
  marqué (`critiqueCreditAnterieur`, sur la fiche fraîche). ⚠ Supprimer la
  dépense dans 📤 Dépenses, lui, remet le crédit « en attente » (voulu).
- **Un prêt au personnel n'est plus une charge** : `CATEGORIE_PRET_PERSONNEL`
  dans `CATEGORIES_HORS_CHARGES` (tableau de bord, « Ce mois », exports) ;
  ⚠ **mais il RESTE dans la liste de 📤 Dépenses** (Timo, le soir même :
  « remets les prêts dans Dépenses » — caché, il vidait le tiroir sans ligne
  visible), mention « n'est pas une charge » (`data-pret-personnel`, « ↩ argent
  rentré » pour un remboursement) ; retiré des catégories
  saisies à la main ; la sortie de caisse reste une sortie ; le journal
  l'écrit en **421** (pièce PRT-, `lignesJournal`). Effet : le salaire
  compte en charge pour son brut, la retenue de crédit ne le diminue plus.
- **🗑 Retirer un crédit saisi par erreur** (03/10/2026, « oui, répare » —
  ANGELE avait TROIS crédits : le bon 📥 de 375 000, le 400 000 « Approuver »
  soldé par un faux « + Remboursement » de 375 000, un 📥 en double soldé de
  même) : administrateur PRINCIPAL, motif obligatoire, fiche fraîche ; le
  crédit part avec SES lignes d'argent (`lignesDuCredit` : auto « credit » et
  « remboursement » portant son `credit_id`, toutes caisses), jamais la
  retenue du salaire (auto « retenue », elle va avec le salaire).
  ⚠⚠ **Défaut de cette première version, réparé en 2.101.417** (bulletin
  d'ANGELE : « reste à percevoir 25 000 F ») : le crédit retiré emportait
  l'ÉCHÉANCE d'octobre — or le bulletin lit la retenue du mois sur les
  échéances (`retenueCreditMois`). Depuis, « Retirer » demande à quel autre
  crédit rattacher les retenues prises (`retenuesPrises` →
  `rattacherRetenues` : montant accordé + retenue, échéance marquée retenue,
  **reste dû inchangé** — il a été saisi par l'administrateur), et
  **« ↪ Rattacher la retenue »** apparaît sur un crédit accordé tant qu'une
  ligne « retenue » n'est portée par aucun crédit (`retenuesOrphelines` ; la
  ligne porte `mois` depuis 2.101.417). Et
  **« ↩ Date d'avant l'application » n'est plus bloqué par une retenue sur
  salaire** (`source: "salaire"`) — seul un versement en caisse le ferme. Une
  retenue se lit dans 📤 Dépenses « retenu sur le salaire — pas sorti de la
  caisse ». « Prochaine : … » ne s'écrit plus sur un crédit soldé.
- **Décision « a » (03/10/2026)** : la ligne « Salaires » garde le salaire
  ENTIER (la charge réelle) et dit dessous « sorti de la caisse : 35 000 —
  25 000 retenus sur le crédit » (`retenueDuSalaire`, validationDepenses.js ;
  le salaire porte `retenue_credit` depuis 2.101.416, sinon la ligne
  « retenue » du même employé, jour et caisse). Le « b » (35 000 seulement)
  a été écarté : 25 000 de charges disparaissaient du résultat chaque mois.
  **Et le journal ouvre un crédit d'avant l'application** (« lance aussi la
  ligne d'ouverture ») : journal AN, débit 421 / crédit 471 (compte
  d'attente) du montant, à la date de la marque — sinon le 421 finissait
  négatif sous les retenues. Aucune trésorerie touchée.
- Rien à coller (`credits` est dans la liste « gestion », écrite par
  l'admin). Banc (4 contrôles), éprouvé en remettant trois fautes ; cinq
  contrôles RETOURNÉS (demanderMois ×7, les phrases de 📤 Dépenses ×2, la
  liste hors charges ×2). Chapitres 17 et 18 à jour.

### 📱 FLOOZ ET MIXX/T-MONEY : LE SOLDE D'UN COMPTE MOBILE (21/09/2026)
- Timo, après avoir encaissé 160 000 F par Mixx et payé 40 000 F de commission
  au même moyen : **« avec le moyen de paiement mix ou flooz, le fond à verser
  est 0 F… mais l'apporteur a pris son argent. Comment savoir que sur T-Money
  il reste 120 mil et non 160 mil… et que l'administrateur aussi, sans sortir
  sa calculatrice, ait tout sous ses yeux. »**
- ⚠⚠ **C'ÉTAIT UN TROU, PAS UN RÉGLAGE.** L'application suivait QUATRE endroits
  où l'argent dort — le tiroir de chaque boutique (**espèces seulement**), 👤 DG,
  🏦 BANQUE, 🧾 COMPTABLE. **Flooz et Mixx n'avaient RIEN.** Une vente encaissée
  par Mixx comptait dans la recette, le chiffre d'affaires et le résultat ; une
  commission payée par Flooz comptait comme charge ; mais **aucun écran ne
  donnait le SOLDE**. Sa question n'avait, ce jour-là, aucune réponse dans
  l'application. ⚠ Et « Fonds à verser » ne pourra JAMAIS répondre : par
  construction il ne compte que les billets (`sortDuTiroir`).
- **Sa décision « 1b » : CHAQUE BOUTIQUE A SON NUMÉRO** (« on peut ajouter les
  2 numéros dans la fiche de la boutique »). Les deux numéros vivent donc sur
  la fiche (`numero_flooz`, `numero_mixx`), comme la liste des banques et le
  prix du rail — **rien à coller dans Supabase**. ⚙ Paramètres → Boutiques →
  **📱 Comptes mobiles** (admin). Le numéro ne COMMANDE rien : il dit quel
  compte on regarde.
- **Règle pure `lib/caissesMobiles.js`, et RIEN N'EST ÉCRIT** — le solde se LIT
  dans ce qui existe déjà, exactement comme les trois caisses centrales :
  **entre** les ventes et les règlements de dettes encaissés avec ce moyen,
  **sort** les dépenses payées avec ce moyen et les versements partis de ce
  compte. Les mêmes règles d'argent que partout : une dépense en attente du DG
  ou rejetée ne descend rien, une avance personnelle non plus.
- **DEUX endroits, parce que ce sont deux questions** : 🔒 **Caisse** porte
  deux carrés (le solde de CETTE boutique, avec son numéro) — c'est là qu'est
  le gérant ; le **tableau de bord** gagne deux pastilles **📱 FLOOZ** et
  **📱 MIXX/T-MONEY** avec le relevé complet par LA carte commune
  (`CarteCaisse`) et LA règle du relevé (`releve`), imprimable et exportable —
  c'est ce qu'il demandait, « tout sous ses yeux ».
  ⚠ **Une pastille et un carré ne s'affichent que si le compte SERT** (un
  mouvement, ou un numéro réglé) : pas de carte à zéro sur une boutique qui
  n'a pas Flooz.
- ⚠ **Elles existent dans les DEUX espaces**, au contraire de DG / BANQUE /
  COMPTABLE (réelles, sans jumelle) : une boutique de formation encaisse par
  Mixx comme une autre. **Le mur tient par la liste** : `mouvementsMobile`
  reçoit les NOMS des boutiques à regarder, jamais `db` en entier — une
  fonction pure qui reçoit une table entière et la PARCOURT est un passage de
  mur en puissance (leçon payée deux fois le 18/09).
- **LE VERSEMENT : le même geste, avec une case de plus** (sa question :
  « si on a des pastilles mix/flooz, le versement se fera comment ? »).
  « 💸 Verser les fonds » gagne **« D'où part l'argent ? »** — le tiroir
  (espèces, **d'office** : rien ne change pour qui n'y touche pas) ou un compte
  mobile. ⚠⚠ **Rien n'a été inventé** : un versement est DÉJÀ écrit comme une
  dépense qui porte son moyen de paiement ; en laissant ce moyen porter
  « Mobile Money (Flooz) » au lieu d'« Espèces », la sortie **ne touche pas le
  tiroir** et **descend le solde du compte**, reste **hors des charges** (un
  versement n'est jamais une dépense) et garde sa validation, son rejet, sa
  trace.
  - ⚠ **Le montant ATTENDU suit le compte QUI SE VIDE** (`attenduVersement`) :
    le tiroir pour les espèces, le solde du compte pour un versement mobile.
    Sans ça, la justification obligatoire s'appuierait sur le mauvais chiffre.
  - **UNE destination nouvelle, et elle est indispensable : « Le tiroir de la
    boutique »** — le retrait au guichet. Elle n'existe QUE pour une source
    mobile (revérifié DANS la règle, pas seulement dans la liste de l'écran).
    Son **miroir** est une ligne d'espèces NÉGATIVE sur la MÊME boutique (la
    convention de la caisse du comptable, réemployée telle quelle) : sans elle
    l'argent quitterait le compte sans arriver nulle part. ⚠ `mouvementsEspeces`
    la lit comme un **RETRAIT**, c'est-à-dire une ENTRÉE (elle rembourse
    l'enveloppe entamée puis remplit le tiroir) — la traiter comme un
    « versement » de signe inverse ferait mentir le carré « Sorties ».
  - **Un retrait interne n'attend PERSONNE** : l'argent n'a pas quitté la
    boutique, donc aucune validation du DG et **aucun message** (la règle le
    dit, pas l'écran). Et s'il n'est pas arrivé dans le tiroir, **la clôture du
    soir le trouvera en moins** — le contrôle existe déjà.
- ⚠ **CE QUE ÇA NE FAIT PAS, et l'écran le DIT** : l'application ne parle ni à
  Flooz ni à Moov. **Le solde affiché découle des SAISIES**, pas du solde lu sur
  le téléphone. S'ils diffèrent, c'est qu'un mouvement n'a pas été saisi —
  exactement comme l'écart de la clôture pour les billets. Ne jamais laisser
  croire que le chiffre vient de l'opérateur.
- ⚠ Pour le mobile on n'écrit **jamais « Fonds à verser »** mais **« Solde du
  compte »** : les espèces doivent remonter (elles dorment dans un tiroir), le
  T-Money peut légitimement rester sur le compte pour payer un fournisseur. On
  PEUT verser, on n'y est pas obligé.
- **La fabrique de bilan est écrite UNE fois** (`bilanCaisse`,
  lib/caissesCentrales.js, exportée) et l'étiquette d'une pastille reste UNE
  règle (`libellePastille` connaît aussi les comptes mobiles). Deux fabriques
  finiraient par compter différemment.
- **Rien à coller dans Supabase.** Le banc exerce la règle, mesure le tiroir
  après un retrait, et a été éprouvé en remettant cinq fautes (la destination
  interne non revérifiée, le mur ouvert, la sortie repassée en espèces, le DG
  remis sur un retrait interne, une dépense en attente comptée) : à chaque fois
  des contrôles tombent.

### 💳 L'APPORTEUR EXTERNE EST PAYÉ PAR LE MOYEN DU CLIENT (21/09/2026)
- Timo, capture de la fenêtre « Moyen de paiement pour FIFO : » —
  **« on demande ENCORE le moyen de paiement »**. ⚠ Ma première réponse était
  à côté : j'avais compris « le moyen est mal enregistré » (il l'était bien) ;
  il disait **« ne me posez plus cette question »**. Deux lectures lui ont été
  soumises — déduire le moyen du COMPTE qui paie · le mémoriser sur la fiche
  de l'apporteur — et il a choisi **« b »**.
- ⚠ **UN APPORTEUR EXTERNE N'A PAS DE FICHE** : il n'existe que sur les ventes
  qu'il a amenées (`v.apporteur`, qui porte aussi le PARRAIN d'un filleul). Sa
  « fiche », ce sont donc ces lignes-là : le moyen s'écrit sur toutes
  (`moyen_habituel`), et se relit sur la plus récente qui en porte un.
  **Rien à coller dans Supabase.**
- ⚠⚠ **ET LA MÉMOIRE NE SUFFISAIT PAS — RETOURNÉ LE JOUR MÊME**, capture du
  bouton ✓ Payer : **« Quand on clique sur payer, les moyens de paiement
  apparaissent encore... Je ne veux pas sa. Sa devrai être automatique...
  Moyen utilisé avec le client, automatiquement utilisé pour payer l'apporteur
  externe... Au cas où on veux changer, on clique sur moyen »**. La version
  « b » demandait encore **une fois** — et une fois, c'est déjà la question
  qu'il refuse. **L'argent ressort par où il est entré.**
- **LA RÈGLE** : `moyenDuClientPourApporteur` (calculs.js) lit, sur le LOT de
  ventes qui produit la commission due, la plus RÉCENTE qui sache dire par
  quoi le client a payé. ⚠ **Une vente à CRÉDIT n'encaisse rien le jour de la
  vente** : on suit l'argent jusqu'au **dernier règlement de SA dette** (et une
  commission n'est due qu'une fois la dette soldée — `partParrainBloquee`).
  ⚠ **« Crédit (dette) » n'est JAMAIS une façon de payer quelqu'un** : seuls
  les `MOYENS_ENCAISSEMENT` sortent d'ici, donc un moyen qu'on ne sait pas
  dépenser n'est pas proposé — on ne devine pas un moyen de sortie.
- **Le geste** : 👑 Mon équipe → Apporteurs externes → ✓ Payer. **Aucune
  question** : le choix explicite d'abord, sinon le moyen du client ; on ne
  demande que si ses ventes ne savent rien dire (anciennes lignes sans moyen).
- ⚠⚠ **LE PAIEMENT N'ÉCRIT PLUS DE MÉMOIRE** (il l'écrivait le matin même) :
  il figerait le moyen du jour pour toujours, et la déduction depuis le client
  ne servirait **jamais deux fois**. **`poserMoyenApporteur` n'est appelée que
  par ✏️ Moyen**, et le banc compte ses appels — un second appel le fait
  tomber.
- ⚠ **NE PLUS DEMANDER N'EST PAS NE PLUS DIRE** : la confirmation NOMME le
  moyen **ET D'OÙ IL VIENT** (« 💳 Moyen : Mobile Money (Flooz) — le moyen par
  lequel le client a payé »). De l'argent ne part jamais sur une hypothèse tue.
- **La porte de sortie : ✏️ Moyen** sur sa ligne (même droit que payer,
  `act_commission`, revérifié DANS le geste). Sans elle, un moyen DÉDUIT
  serait devenu subi — une règle qu'on ne peut pas défaire n'est pas une
  règle, c'est un piège. Le moyen **SE LIT** sous son numéro, avec sa
  provenance (« choisi » / « comme le client a payé »).
- ⚠ **Le choix explicite est cherché sur TOUTES ses ventes de l'espace, jamais
  sur la période regardée** : sinon, au changement de mois, la question
  reviendrait — exactement ce qu'il a demandé de supprimer. Le banc le mesure.
- ⚠⚠ **LE MUR, DES DEUX CÔTÉS.** `poserMoyenApporteur` écrit sur les lignes
  **DÉSIGNÉES par leur identifiant**, jamais « toutes les ventes qui portent ce
  nom » : un FIFO de formation et un FIFO réel, même nom et même numéro, ne se
  mélangent pas. Et à la LECTURE, c'est l'écran qui passe les ventes déjà
  filtrées par l'espace (`ventesDeMonEspace`) — la règle ne reçoit jamais
  `db.ventes` en entier (leçon payée deux fois le 18/09). Le banc met exprès
  la ligne jumelle de l'autre espace dans le jeu d'essai. ⚠ **Les DETTES y
  passent aussi** (`dettesDeMonEspace`) : la règle du moyen du client ne reçoit
  jamais `db.dettes` en entier.
- ⚠ **Ce que ça coûte, et c'est assumé** : un paiement ponctuel par un autre
  moyen demande de passer par ✏️ Moyen d'abord. C'est le prix de « on ne
  demande plus ».
- ⚠ **Ce qui n'a PAS été construit** : deviner le moyen d'après le COMPTE qui
  paie la commission (première lecture, écartée par lui). Ne pas y revenir.
- **Rien à coller dans Supabase.** Le banc (25 contrôles) a été éprouvé en
  remettant cinq fautes : le moyen du client retiré de la priorité, le paiement
  qui réécrit la mémoire, `db.dettes` passé en entier, la règle qui laisse
  passer « Crédit (dette) », et la vente la plus ANCIENNE qui décide. À chaque
  fois des contrôles tombent.

### 📊 LA CLÔTURE DU JOUR : TOUS LES MOYENS APPARAISSENT (21/09/2026)
- Timo, après mon explication trop étroite (je lui avais parlé du TIROIR) :
  **« en réalité on clôture les ventes… donc tout type de paiement confondu
  doit apparaître dans la clôture de caisse du jour, qui devrait revenir
  clôture de vente du jour »**. Il a raison : le geste arrête une **journée de
  vente**, pas seulement un tiroir.
- **Ce qui manquait** : les paiements mobiles n'étaient pas absents, ils
  étaient **NOYÉS** — une colonne « Autres moyens » additionnait Flooz + Mixx
  + virement + crédit en UN chiffre. Impossible de dire « combien par Mixx ».
- **UN bloc en tête de la clôture** : « 📊 Ventes du {date} — tous moyens de
  paiement », une ligne par moyen, avec **DEUX colonnes qui ne disent pas la
  même chose et ne s'additionnent JAMAIS** (`ventesParMoyen`, lib/cloture.js) :
  - **VENDU** = ce qui a été vendu ce jour-là, **crédit compris**. L'activité.
  - **ENCAISSÉ** = ce qui est réellement ENTRÉ : ventes payées + règlements de
    dettes. ⚠ Une vente à crédit n'y met **rien** ; **son avance y figure sous
    le moyen dont elle a été payée** (elle arrive par le règlement de dette du
    même jour). Les additionner donnerait un total invérifiable.
- ⚠⚠ **L'ANCRE QUI REND LE BLOC VÉRIFIABLE** : la ligne « Espèces » de la
  colonne ENCAISSÉ est, **au franc près**, la recette de la clôture
  (`especesVentes + especesReglements`). C'est elle qui permet au vendeur de
  vérifier lui-même. Le banc la MESURE.
- ⚠⚠ **L'ÉCART NE REGARDE QUE LES BILLETS, et ça ne changera pas.** Faire
  entrer le Mixx dans le montant attendu dans le tiroir ferait réclamer chaque
  soir un argent qui n'y a jamais été, et la vendeuse serait en écart tous les
  jours. **Les autres moyens S'AFFICHENT, ils ne se comptent pas** — leur solde
  se lit dans les carrés 📱 (§ précédent). Éprouvé au banc : retirer toutes les
  ventes mobiles ne change pas d'un franc le montant attendu.
- **La phrase du vendeur** (`phraseDuJour`, formulée par ChatGPT, validée par
  Timo), affichée seulement s'il y a eu autre chose que des billets :
  « Ventes du jour : 820 000 F — mais le tiroir ne doit contenir que 155 000 F :
  le reste n'est jamais passé par les billets. »
- **Le détail par vendeur** : « Autres moyens » garde son total et écrit
  dessous le détail (« Mixx 160 000 · Flooz 20 000 »).
- **LE NOM — décision « c »** : partout **« Clôture du jour »**, jamais
  « clôture de caisse » ni « clôture des ventes » seul. ⚠ **Le geste fait les
  DEUX choses** : il arrête la journée de vente ET il compte le tiroir — ne
  garder que « ventes » aurait fait oublier le comptage des billets, la seule
  chose qui attrape un manque. Renommés : le titre, le bouton (« Clôturer le
  jour »), la garde de rôle, la ligne de journal, le message de blocage des
  ventes et la tournée du matin (« la journée du … de X n'a pas été
  clôturée »). ⚠ L'onglet reste **🔒 Caisse** : c'est le LIEU, pas le geste.
- ⚠ **UNE formule, pas trois** : le montant d'une vente (`montantEncaisseVente`,
  lib/versements.js, exportée) était recopié à **trois** endroits — le tiroir,
  le détail par vendeur, et le nouveau bloc. Trois copies finissent par donner
  trois chiffres pour la même vente.
- **L'AVIS DE ChatGPT, trié par Timo (21/09/2026)** — il confirmait la même
  structure. Ce qu'on en a **pris** : les deux blocs séparés, et sa phrase pour
  le vendeur. Ce qu'on a **écarté**, et pourquoi :
  - son tableau de clôture **oublie l'enveloppe** (fonds de caisse gardé à
    part, et ce que la recette lui rend) — il serait faux dès qu'un fonds a été
    entamé ;
  - il ajoute un moyen **« chèque »** qui n'existe pas chez BMI (une option que
    personne n'utilise finit par être choisie par erreur) ;
  - il range le mobile sous **un seul compte maison** (`TMoney_BMI`), alors que
    Timo a tranché **1b** la veille : un numéro par boutique ;
  - il veut **ÉCRIRE** dans chaque transaction où l'argent doit aller
    (`compte_destination`). L'application le **DÉDUIT** du moyen de paiement et
    de « Payé avec » : le stocker en plus créerait une **deuxième source pour
    la même chose**, exactement le doublon retiré le 08/09.
  - Et quatre de ses recommandations étaient **déjà en place** : une vente
    mobile n'augmente pas la caisse espèces, une commission mobile ne la
    diminue pas, le paiement d'une commission demande son moyen ET sa caisse,
    et la commission reste due tant que la vente n'est pas soldée.
- **Rien à coller dans Supabase.** Le banc (19 contrôles de plus) a été éprouvé
  en remettant quatre fautes : le crédit compté comme encaissé, le Mixx ajouté
  au tiroir attendu, la formule recopiée, l'ancien nom du bouton. La deuxième
  fait aussi tomber **douze** contrôles plus anciens de la clôture.

### La clôture du jour — le comptage du tiroir (09/09/2026)
- **Caisse non clôturée = ventes bloquées le lendemain** (décision Timo :
  « un blocage est mieux »). Une journée PASSÉE avec au moins une vente (tout
  moyen) ou un encaissement espèces, sans clôture, bloque l'encaissement dans
  💰 Ventes pour cette boutique, avec le motif en tête d'écran et au clic.
  L'écran 🔒 Caisse propose alors les jours en retard (le plus ancien
  d'abord) et permet de clôturer un jour passé (`cloture_le` = jour réel).
  La règle ne regarde pas avant `DEBUT_REGLE_CLOTURE` (2026-09-09). UNE règle
  pure, `lib/cloture.js` (`activiteDuJour` sert aussi à l'écran Caisse).
  **« Montant attendu dans le tiroir » = le SOLDE d'espèces à la fin du jour**
  (`soldeEspecesFinDeJour`), pas le flux du jour (capture Timo, 09/09/2026 :
  −150 900 affiché alors qu'il restait 50 000 dans le tiroir). **La clôture
  se lit en quatre lignes** (Timo : « c'est journalier : recette du jour
  théorique contre montant du tiroir ») : **ce qu'il y avait DANS LE TIROIR
  hier soir** + recette du jour − sorties justifiées (dépenses + versements,
  **qui ne créent jamais d'écart** : « une dépense n'est pas un manque »),
  − ce que la recette a rendu à l'enveloppe = attendu dans le tiroir.
  ⚠ **Le fonds de caisse n'y entre PAS** (15/09/2026, voir § « l'enveloppe »
  plus bas) : la première ligne dit « Dans le tiroir hier soir — la recette,
  le fonds de caisse n'est pas dedans ». L'ancienne formule disait « fonds de
  caisse d'hier soir » et comptait le fonds : RETOURNÉE ; le champ s'appelle **« Montant du tiroir »** (14/09/2026,
  capture : « trop de commentaire » — le libellé long du 09/09 est RETOURNÉ).
  **La remarque tient sur UNE case et GRANDIT avec le texte** (« la ligne de
  la remarque aussi trop longue, la raccourcir, et si le texte augmente, la
  case aussi augmente de taille ») : `ChampQuiGrandit` (components/ui.jsx,
  écrit UNE fois, une ligne au départ, 6 au plus, sans barre ni poignée) —
  tout champ de texte libre de l'application y passera. Saisir la recette du jour à la place du tiroir est
  signalé en rouge avec le calcul (`alerteSaisieRecette`, écart 1 400 de sa
  capture). Blocage côté application seulement (règle de travail, pas de rôle).
  **Plusieurs vendeurs, UNE caisse, UNE clôture** (11/09/2026 : « que ce soit
  l'admin, le gérant ou le vendeur qui a vendu, c'est la même caisse ») : la
  clôture montre « Recette du jour par vendeur » (ventes tout moyen, espèces
  encaissées ventes + dettes, autres moyens ; `recetteParPersonne`), une
  lecture, jamais une clôture par personne. Le tiroir par vendeur (option 3)
  n'a pas été demandé : ne pas le construire sans sa demande explicite.
- **🔁 Une clôture DÉPASSÉE se signale et se refait** (11/09/2026, trouvé en
  remontant avec Timo un « 880 000 » qu'il ne comprenait pas — clôture du
  10/09 à 410 000, puis une vente espèces de 225 000 à 17h10, APRÈS la
  clôture : le tiroir contenait 635 000, l'écart affiché disait 0, personne ne
  pouvait le savoir). **Le SOLDE reste juste** — le fonds d'hier soir est
  toujours RECALCULÉ, jamais lu dans la clôture (635 000 + 250 000 − 5 000 =
  880 000, son chiffre exact). C'est la CLÔTURE qui devient une photo périmée.
  **Décision Timo (option « b ») : on ne bloque PAS la vente** (refuser un
  client à 17h10 parce que la caisse a fermé à 16h serait pire) — 🔒 Caisse
  porte un **bandeau orange** listant les journées dont la caisse a bougé
  après coup, avec ce qui a bougé, ce qui avait été compté, ce qu'il faut
  trouver ; le formulaire ROUVRE sur ces journées et la **reclôture REMPLACE**
  la fiche du jour en gardant l'ancienne dans `precedentes` (liste qui ne
  rétrécit jamais). Règles pures `clotureDepassee` / `cloturesDepassees` /
  `messageClotureDepassee` (lib/cloture.js), le banc rejoue SON cas. À dire
  aux vendeuses : **clôturer en dernier, à la fermeture, jamais avant**.
- **❓ LA JOURNÉE EN COURS SANS VENTE SE CLÔTURE APRÈS UNE QUESTION**
  (19/10/2026, capture Timo : DEMAKPOE clôturée le lundi à 10:25 par ANGELE,
  vente de 12:24 et 40 000 F de dépenses ensuite → +338 084 F, clôture
  dépassée ; « b, lance »). Le lundi matin, sans jour en retard, le formulaire
  s'ouvre sur la date du JOUR (un dimanche sans vente ne demande jamais de
  clôture) : elle a cru clôturer le week-end. `questionClotureSansVente`
  (lib/cloture.js) : la journée EN COURS, ni vente ni encaissement espèces
  (`!jour.active`) → « ⚠ Aucune vente n'est enregistrée aujourd'hui… Clôturer
  quand même ? », posée AVANT la confirmation dans le geste (Caisse.jsx) ; un
  jour passé n'en pose aucune. Jamais un refus (« b »). Rien à coller. Banc
  (+2, le lundi rejoué), éprouvé. Chapitre 6 à jour.

### Retours / SAV
- **↩ Reprise de l'article par BMI** (10/09/2026, « un article vendu
  mais sur le champ le client ne veut plus le prendre » → « Reprise pour
  l'administrateur principal seul ») : bouton dans 💰 Ventes, principal
  seul. **La vente reste telle qu'encaissée** (reçu, numéro, date, total,
  caisse du jour intacts) ; la reprise est notée sur la vente (`reprises`,
  liste qui ne rétrécit jamais) ; **CA et commission deviennent nets**
  (`caVente` = `caVenteBrut` − `montantRepris`, `caLigneVente` idem,
  Rentabilité nette en quantité et coût) ; l'article revient au **stock
  normal** (ajustement `reprise_client`, jamais le SAV) ; l'argent :
  vente payée → dépense **« Remboursement client »** du jour, au prix
  payé net des remises au prorata, moyen au choix (jamais à crédit) ;
  vente à crédit → **la dette diminue**, seul le versé au-delà est rendu.
  Motif obligatoire ; refusée si chantier créé ou commission payée.
  « Remboursement client » n'est pas une charge (`CATEGORIES_HORS_CHARGES`,
  avec le versement). Règle pure `lib/reprises.js` ; serveur `securite-13`
  (remplace ventes securite-8, ajustements securite-4, dépenses securite-12).
  **Les mots (14/09/2026, capture : « Reprise d'un article par BMI ou par le
  client ? » → « Reprise de l'article par BMI ») : c'est BMI qui REPREND, le
  client REND — fenêtre, infobulle, journal ; jamais « par le client ».**
- **↩ PLUSIEURS ARTICLES EN UNE REPRISE** (06/10/2026, capture Timo : « pourquoi
  on ne peut pas reprendre plusieurs articles en même temps » → « 1 oui, 2 oui » :
  UN motif, UN bon). La fenêtre (« ↩ Reprise d'articles par BMI ») montre toutes
  les lignes reprenables, une case de quantité chacune (0 d'office, 1 si la vente
  n'en a qu'une), UN motif, UN moyen. `construireReprise` reçoit `lignes`
  (`lignesDuChoix` lit encore l'ancienne forme) : **UN ajustement par article**,
  **UNE sortie de caisse** (ou une baisse de dette) pour le total, et une ligne
  par article dans `reprises` sous le **MÊME `ref`** — `qteReprise`, `caVente`, la
  commission et Rentabilité n'ont pas bougé. **UN bon** (`bonsRepriseDeVente`,
  `lignes`), son rang compte les REPRISES et non les lignes (les anciens numéros
  ne changent pas) ; WhatsApp : la case article porte la liste sur une ligne
  (`listeArticlesRecu`), même modèle `bon_reprise`. Revérifié sur la vente
  fraîche. Rien à coller (securite-13 accepte plusieurs lignes). Banc (4,
  éprouvé). Chapitre 5 à jour.
- **🧾 LE BON DE REPRISE PORTE LA VENTE D'ORIGINE ET LA NOUVELLE SITUATION**
  (07/10/2026, devant un modèle de ChatGPT, « a, lance ») : `situationReprise`
  (lib/bons.js, versée dans `bonReprise`) — **1. vente d'origine** (article,
  qté, prix unitaire, montant ; remise, frais, total = `montantEncaisseVente`),
  **2. articles repris avec leur prix unitaire**, le **vendeur** (`vente.par`),
  **3. nouvelle situation** : montant d'origine − reprises PRÉCÉDENTES − ce bon
  = nouveau montant ; **déjà payé à ce jour** (crédit : `paye` de SA dette ;
  comptant : le montant d'origine) moins l'argent rendu jusqu'à ce bon ; reste
  à payer (rouge s'il y en a). Un bon réimprimé ne compte pas les reprises
  d'APRÈS lui. ⚠ « Déjà payé » se lit AU JOUR de l'impression. **Écartés** :
  les pointillés, « BR-2026-001 » (REP- depuis le 14/09), le titre « réduction
  de commande », et **la liste de motifs à cocher (b, non retenue)**. Le
  WhatsApp du bon (`bon_reprise`, trous figés chez Meta) n'a PAS bougé. Le bon
  de RETOUR non plus. Banc (6, le bon IMPRIMÉ par un témoin), éprouvé. Rien à
  coller. Chapitre 5 à jour.
- **💰 SOUS LE TOTAL D'UNE VENTE REPRISE : « ↩ repris : −X » ET « reste : Y »**
  (07/10/2026, capture Timo — SENA, 53 200 F, « 3 repris » — « oui lance ») :
  dans la liste de 💰 Ventes, le TOTAL en gras ne bouge pas (le reçu, la
  recette) ; dessous, `montantRepris(v)` (toutes les reprises du reçu) et
  `totalVente(v) − montantRepris(v)` (`data-vente-reprise`). Rien sous une vente
  sans reprise. Ventes seulement. Banc (le VRAI écran rendu par
  `scripts/_rendu-ventes.jsx`, +3), éprouvé. Rien à coller. Chapitre 5 à jour.
  ⚠ « Laisse comme ça » (le même jour) : PAS de phrase « rien à rendre » dans
  la fenêtre de reprise d'une vente à crédit — ne pas la reproposer.
  ⚠ **RETOURNÉ le 09/10/2026** (deux captures, « tout est bon ») : **le gras va
  au chiffre qui compte**. Vente reprise → le total en NORMAL, « reste : Y » en
  GRAS. **Vente à crédit → le total en normal, de la COULEUR du mot « Crédit »
  (`text-amber-800`), et « avance : X » en GRAS EN BAS** (« pas au-dessus » ;
  « avance : 0 F » sans avance ; avec une reprise, reste ET avance en gras).
  L'avance = le jour de la vente : `avanceDeVente` (core.js) lit `v.avance`,
  sinon le premier règlement de SA dette fait le même jour ; les versements
  suivants n'y sont jamais (📋 Dettes). Affichage seul (recette, reçu, caisse
  inchangés). Banc +4 (un RETOURNÉ), éprouvé. Chapitre 5 à jour.
- **👤 LE CLIENT EN PREMIÈRE COLONNE, FIGÉ, ET « RESTE À PAYER »** (09/10/2026,
  capture, « a et b oui, lance ») : la liste de 💰 Ventes commence par le
  client (numéro dessous, `data-vente-client`), figé par LA règle commune
  `enTeteFige` / `celluleFigee` ; puis Date, N° reçu, Articles, Qté, Total,
  Paiement, **Reste à payer** (`resteAPayerVente`, core.js : à crédit, ce que
  SA dette doit AUJOURD'HUI, rouge, « ✅ Soldée » à 0 ; comptant ou vieille
  vente sans dette liée → « — »), Commercial, Actions. Les bandes noires
  passent à 10 colonnes. Banc +4, éprouvé. Chapitre 5 à jour.
- **🧾 Bon de reprise et bon de retour** (14/09/2026 : « ce n'est pas
  judicieux de sortir un reçu ? comment ça se passe avec les grands
  logiciels ? » → un avoir / bon à part, **jamais le reçu de vente
  réimprimé** ; puis « bon de reprise et bon de retour, les deux ») : règle
  pure `lib/bons.js` (`bonReprise`, `retoursDeVente`, `bonRetour`,
  `texteBon`), mise en page `imprimerBon` / `bonWhatsApp` (lib/impression.js,
  **le style du reçu écrit UNE fois**, `STYLE_RECU`). **Un document de plus,
  jamais une écriture** : numéro DÉRIVÉ du reçu (`REP-<n° reçu>-<rang>`,
  `RET-<n° reçu>-<rang>` — d'abord BR / BT, changés le jour même : « tous BR,
  ça va pas porter confusion ? » ; aucun compteur, rien à coller, pas de
  collision hors ligne), reçu d'origine, article, quantité, motif ; reprise → valeur
  reprise, **rendu au client** (et comment) ou dette réduite, case « Le
  client reconnaît avoir reçu … » ; retour → remplacement remis, défectueux
  repris, frais facturés (dette `retour_ref`) ou GRATUIT, case « … reçu
  l'article de remplacement et remis le défectueux ». **Proposé juste après
  le geste** (🖨 Imprimer / WhatsApp si téléphone / Plus tard — UN chemin,
  `proposerBon`) et réimprimable depuis la ligne de la vente (bouton rond 🧾,
  choix parmi plusieurs). Bandeau de formation comme tout document. **Le
  motif a SA ligne, bien visible** (« MOTIF DE LA REPRISE » / « MOTIF DU
  RETOUR (panne constatée) » — Timo : « la raison devrait figurer sur les
  reçus là »), pas un petit texte sous l'article.
- **🔄 ÉCHANGER UN ARTICLE CONTRE UN AUTRE** (14/10/2026, Timo : « ramener un
  article et prendre un autre à sa place… le client ajoute l'argent si le
  nouvel article est plus cher, ou BMI restitue l'argent » → « A c, B c, C b,
  D non, lance »). Règle pure **`lib/echanges.js`**, bouton 🔄 sur la ligne
  d'une vente (💰 Ventes). **« A c »** : client qui change d'avis ET article
  défectueux ; **« B c »** : à chaque échange, l'article rendu va **au stock**
  (ajustement `echange_client` +n) **ou au SAV** (`retour_defectueux`, qte 0,
  en_sav — le cadre 🔧 Défectueux / SAV de 📦 Stocks) ; **« C b »** : gérant +
  administrateur (`ROLES_ECHANGE`, revérifié DANS le geste) ; **« D non »** :
  jamais à crédit. **Le modèle** : valeur rendue X = `montantReprise` (le prix
  payé, remises comprises), nouvel article N = prix du jour, sans remise.
  L'ANCIENNE vente garde reçu et total ; l'article rendu y est une ligne de
  `reprises` marquée **`echange: true`, rembourse 0** (CA et commission
  deviennent nets, comme une reprise). Une **NOUVELLE vente** (nouveau numéro,
  même client, même commercial — ni apporteur ni rabais) porte `echange_de`
  (reçu d'origine, articles rendus, valeur, rendu) et **`avoir_echange` =
  min(X, N)**. **`montantEncaisseVente` (lib/versements.js) retire l'avoir** —
  et caissesMobiles passe désormais par elle (la copie maison est RETIRÉE) :
  tiroir, clôture, comptes mobiles, bandes, inventaire ne voient QUE le
  complément. N > X : le client paie la différence (moyen choisi) ; N < X :
  BMI la rend par une dépense **`CATEGORIE_RENDU_ECHANGE` « Rendu sur
  échange »** de la caisse de la vente (HORS CHARGES), bornée par le tiroir en
  espèces (`critiqueSortieTiroir`). Ce qui ignore les lignes d'échange : 💸
  Verser (`montantReprisHorsEchange`), l'inventaire (sinon compté deux fois),
  les bons de reprise (`refsDeReprises` — le document de l'échange est le
  nouveau REÇU : « 🔄 Échange du reçu n° … », l'article rendu en moins,
  « PAYÉ PAR LE CLIENT », « RENDU AU CLIENT »). Le rythme des ventes compte
  `echange_client` comme une reprise. **Refusé** : dette non soldée (l'article
  rendu n'est pas payé), dépôt chantier, travaux, chantier créé, commission
  payée ; une vente d'échange (l'une ou l'autre) ne se SUPPRIME pas. La
  question du matériel réservé est posée. ⚠ Le reçu WhatsApp d'une vente
  d'échange annonce le complément (rien de spécial n'a été construit). ⚠ Le
  bon de reprise d'une reprise faite APRÈS un échange ne compte pas l'échange
  dans « nouvelle situation » (cas rare). ⚠ **LE COUPLE : `securite-40`**
  (reprend `ventes_regles_roles` de securite-33 en entier) : le gérant et
  l'administrateur AJOUTENT des lignes `echange` sans argent rendu
  (`reprises_ajout_echange`, les anciennes intactes) ; `avoir_echange` posé
  à la création seulement, par eux. **Collé par Timo le 14/10/2026 (`true | true | true | true`).** Banc SQL
  (`tester-argent`, +19, éprouvé : porte retirée, garde de l'avoir retirée,
  contrôle des lignes neutralisé). Bancs `verifier-cloisonnement` (+16, le
  reçu IMPRIMÉ), Chromium `verifier-ecran-echange` (13), éprouvés ; quatre
  contrôles RETOURNÉS (nouvelleDepense ×19, la liste hors charges ×2, le
  montant à verser). Chapitres 5 et 8.
  **La ligne d'origine et le 🧾** (capture Timo, le jour même : « l'échange a
  rendu 45 000 au client… pourquoi −110 000 ? En plus le bon d'échange n'est
  plus visible à télécharger ») : « 🔄 échangé : −X / reste : 0 » ne disait pas
  où était partie la valeur rendue. Sous le total de l'ancienne vente
  (`echangesDeLaVente`, lib/echanges.js, sur la liste de la boutique) :
  « 🔄 article rendu : 110 000 », « → nouveau reçu n° … : 65 000 », en gras
  « rendu au client : 45 000 » (ou « payé en plus : X ») ; « reste » ne s'écrit
  plus qu'après une reprise ordinaire. **🧾** est sur l'ancienne ligne ET la
  nouvelle, et réimprime le reçu de l'échange (`bonsDeVente`, `recu`). Rien à
  coller. Banc Chromium +3 (un RETOURNÉ), éprouvé. Chapitre 5 à jour.
  **La vente NÉE d'un échange se GRISE** (capture Timo, le même soir : « il
  faut griser cette ligne… elle est à titre informatif, elle n'est pas une
  vente du jour J ») : `ventesGrisees` (Ventes.jsx) y ajoute toute vente qui
  porte `echange_de`, quel que soit le complément payé. Affichage seul. Banc Chromium +1, éprouvé. Chapitre 5 à jour.
  **« Aujourd'hui » et la Recette ne comptent d'elle que le COMPLÉMENT**
  (« a », 14/10/2026 : « si le client ajoute l'argent, c'est en ce moment ça
  rentre dans les ventes du jour… sinon on ne peut pas restituer l'argent au
  client et on va nous dire qu'on a vendu ») : `totalVenteDuJour` (calculs.js)
  = total − avoir ; `recetteDesVentes` rend `avoirs` (dit à côté,
  `data-recette-avoirs` / `data-jour-avoirs`), ne soustrait plus la ligne
  `echange` de l'ancienne vente (sinon deux fois) et retire l'argent RENDU
  (`echange_de.rendu`, « dont X rendu sur échange ») du net le jour de
  l'échange — net = la caisse. Rien à coller. Bancs +5 (Chromium +2),
  éprouvés ; un contrôle RETOURNÉ. Chapitre 5 à jour.
  **📊 Le tableau de bord aussi** (« oui, même règle dans le tableau de bord »,
  14/10/2026) : `caVenteDuJour` (core.js) — l'ancienne vente garde l'article
  rendu par l'échange (seules les reprises ordinaires en sortent), la vente née
  de l'échange vaut nouvel article − (avoir + rendu) [RETOURNÉ le soir même, voir plus bas], NÉGATIVE quand BMI a rendu
  de l'argent ; `coutDesVentes` rend le prix d'achat de l'article rendu le jour
  de l'échange (`echange_de.rendus[].produit_id`, posé désormais, sinon le nom
  dans la boutique). Cartes, graphique (une barre négative ne se dessine pas),
  synthèse, Résultat ; la répartition par moyen retire l'avoir. ⚠ `caVente`
  (la commission, 🎯 Commerciaux, 💵 Ma commission) n'a PAS changé. Banc +4,
  éprouvé. Chapitres 5 et 22 à jour.
  **🏆 Top 5 et 📈 Rentabilité aussi** (« oui, même règle pour Rentabilité et
  le Top 5 », 14/10/2026) : `lignesAuChiffre(v)` (core.js) — les lignes nettes
  des reprises ORDINAIRES (`qteRepriseHorsEchange`, chiffre =
  `caLigneVenteBrut` − reprises ordinaires), plus une ligne NÉGATIVE (`rendu`)
  par article rendu d'une vente d'échange (qté, chiffre, prix d'achat en
  moins). **L'argent rendu se lit dans 📤 Dépenses** (même message) : la
  liste montre « Rendu sur échange » (« ↩ argent rendu au client · n'est pas
  une charge », `data-argent-rendu-echange`), hors de « Ce mois » ; sa
  description nomme la vente d'origine, le client, l'article rendu, l'article
  pris et le nouveau reçu ; **elle ne se supprime pas seule**
  (`refusSuppressionDepense`, `echange_ref`). **Et le « Remboursement client »
  d'une reprise ordinaire aussi** (« oui, même chose pour le remboursement
  client », le même jour) : dans la liste (`data-argent-rendu-reprise`, « ↩
  argent rendu au client (reprise) »), hors de « Ce mois », description
  « Argent rendu au client — reprise de la vente N° … — client : 1 × X rendu
  (REP-…) », non supprimable seul (`reprise_ref`). Rien à coller.
  Bancs +6, éprouvés ; quatre contrôles RETOURNÉS (la liste de 📤 Dépenses ×2,
  Rentabilité ×2, puis le texte de 📤 Dépenses ×2 pour la reprise). Chapitres 5, 17
  et 22 à jour.
  ⚠⚠ **RETOURNÉ le soir même — « décision A », JAMAIS UNE VENTE NÉGATIVE**
  (capture Timo : « Ventes — Aujourd'hui −23 500 F » → « les 45 000 ne sont
  pas déduits de la vente d'aujourd'hui mais de la caisse globale de la
  boutique… même au cas où la caisse ne suffit pas, il puise dans le fonds de
  caisse… les ventes doivent révéler ce qui est réellement rentré
  aujourd'hui », puis « juste que sur la ligne, on va signifier les
  mouvements ») : `caVenteDuJour` d'une vente née d'un échange =
  **max(0, nouvel article − avoir)** — ce que le client a AJOUTÉ, 0 quand BMI
  a rendu ; l'argent rendu n'est PLUS retiré des ventes : c'est une SORTIE DU
  TIROIR (« Rendu sur échange », l'enveloppe complète — `deuxPoches`), qui
  n'est pas une charge. Le jour de la vente d'origine ne bouge pas (versement
  et clôture de ce jour-là restent justes). `lignesAuChiffre` : les lignes de
  la vente d'échange au prorata de ce chiffre, la ligne `rendu` à qté −1 et
  **chiffre 0** (le prix d'achat revient, `coutDesVentes` inchangé) ; le
  🏆 Top 5 saute les lignes `rendu`. **Les mouvements s'écrivent** :
  📊 sous les cartes (`data-echanges-periode` : nombre d'échanges, avoir non
  compté, « Rendu au client : X, sorti du tiroir — pas une vente en moins »),
  💰 Ventes à côté de « Aujourd'hui » (`data-jour-rendu`). ⚠ Conséquence dite
  à Timo : sur une période, les ventes et le résultat comptent l'article
  rendu (vendu ce jour-là) ; l'argent rendu se lit dans la caisse et dans
  📤 Dépenses, jamais comme une charge. Bancs : trois contrôles RETOURNÉS
  (`caVenteDuJour`, `lignesAuChiffre`, Top 5) + un ajouté (le tableau de bord
  RENDU : 0 F, jamais −70 000) ; `verifier-ecran-echange` RETOURNÉ ; éprouvés.
  Chapitres 5 et 22 à jour.
  ⚠ **La ligne des échanges sous les cartes du 📊 est RETIRÉE le même soir**
  (« a » : « surcharge les cartes pour rien ») : les mouvements se lisent sur la
  ligne de la vente, à côté de « Aujourd'hui » dans 💰 Ventes (`data-jour-rendu`,
  gardé) et dans 📤 Dépenses. Deux contrôles RETOURNÉS (aucune ligne sous les
  cartes), éprouvés.
  ✅ **RETOURNÉ le 01/11/2026 (« Lance 7 », l'option « b ») : le RÉSULTAT
  (carte ET synthèse, `resultatDe`, une formule) retire l'argent rendu sur un
  échange** (« Rendu sur échange » qui compte — pas en attente du DG), par
  boutique et période ; la carte « Dépenses » ne le compte toujours pas ; la
  synthèse a une colonne « Rendu sur échanges » (`data-rendu-echange`) quand il
  y en a. Banc (+1, l'écran RENDU), éprouvé. Chapitre 22. Ce qui suit est
  l'histoire :
  ⚠ **LA CARTE RÉSULTAT NE RETIRAIT PAS L'ARGENT RENDU SUR UN ÉCHANGE — « pour
  le moment laisser comme ça » (14/10/2026)**. Capture Timo (« 17 100 je ne
  comprends pas ») : Résultat = ventes − prix d'achat des articles sortis (le
  prix d'achat de l'article RENDU revient ce jour-là, d'où un prix d'achat
  NÉGATIF possible, −600 F ce jour-là) − dépenses comptées. L'argent rendu
  (« Rendu sur échange », hors charges) n'y est retiré nulle part : sur les
  deux jours, le résultat est trop haut de ce montant. Proposé « b » (le
  retirer de la carte Résultat seule, −27 900 F ce jour-là) → **« a » pour le
  moment**. Ne pas le construire sans sa demande ; s'il revient, c'est « b ».
- **Un échange SOUS GARANTIE n'est JAMAIS une vente** : ajustement négatif
  (`echange_garantie`), aucun CA, aucune commission ; logique dans
  `construireRetour()`. Le défectueux entre dans un **stock SAV à part**
  (« renvoyé au fournisseur » ou « rebut »). Les frais passent par une
  **dette du montant saisi**. Geste réservé à tout admin.

### Stocks
- **📦 Transfert de STOCK : la boutique qui reçoit VALIDE, l'article ne bouge
  pas avant** (14/09/2026, Timo mot pour mot : « lorsqu'un gérant ou admin
  transfère vers une autre boutique, le gérant de la boutique de réception
  doit valider dans Transfert — bien mentionné transfert de STOCK, différent
  de transfert de vente ; tant que cette validation n'est pas faite,
  l'article ne bouge pas »). Règle pure `lib/transfertsStock.js`, exercée
  par le banc : ⇄ Transfert dans 📦 Stocks pose une fiche `transfert_stock`
  dans les `demandes` de la boutique qui REÇOIT (rien à coller : ce champ
  est libre, securite-8) et n'écrit AUCUN ajustement ; la boutique qui
  envoie voit « ⏳ Transferts envoyés, en attente » (annulable) ; dans
  🔁 Transfert (ou 📦 Stocks pour l'admin / magasinier), « 📦 Transferts de
  stock à valider » : **Valider la réception** (magasinier, gérant, admin,
  revérifié dans le geste) écrit les deux mouvements avec un numéro TRF-…
  à cet instant ; **Refuser** (motif) ne bouge rien. L'article restant
  vendable chez l'envoyeur, la validation REVÉRIFIE le stock et refuse s'il
  a été vendu entre-temps. Les badges 🔁 Transfert (gérant) et 📦 Stocks
  (admin) comptent ces fiches ; notification « pour information » à la
  boutique qui reçoit, puis à l'envoyeur (reçu / refusé). La demande de
  transfert depuis 💰 Ventes (type `transfert`) reste ce qu'elle est.
- **📨 DEMANDER UN ARTICLE À UNE AUTRE BOUTIQUE, SANS VENTE, ET SEULEMENT CE
  QUI MANQUE** (30/10/2026, capture Timo — 8 moteurs dans le panier, 6 en
  stock — puis « oui lance les deux… avoir la possibilité de demander du
  transfert sans passer toujours par la vente… sur ce bouton, d'abord demande
  ou envoie »). **⇄ de 📦 Stocks demande d'abord « 📤 Envoyer à une autre
  boutique » / « 📨 Demander à une autre boutique »** ; envoyer = le transfert
  de stock du 14/09 inchangé ; demander = LA MÊME fiche que la demande née de
  💰 Ventes (`type: "transfert"`, rangée chez la boutique sollicitée, servie
  ou refusée dans SON 🔁 Transfert par `servirDemandeTransfert`) — le stock de
  chaque boutique affiché, quantité, motif facultatif, le mur
  (`refusMouvementEntreEspaces`). Chez qui demande : « 📨 Demandes de
  transfert envoyées, en attente » (`data-demandes-transfert="envoyees"`,
  ✕ annule tant que l'autre n'a pas répondu ; « ↩ Annulée par … » dans son
  historique). Règles pures `nouvelleDemandeTransfert`, `critiqueDemande`,
  `envoyerDemandeTransfert`, `demandesTransfertEnvoyees`,
  `annulerDemandeTransfert`, `qteManquante` (lib/transfertsStock.js).
  **💰 Ventes ne demande plus toute la ligne** : transfert ET ravitaillement
  portent `qteManquante` (8 voulus, 6 en stock → 2 ; avant, l'autre boutique
  en aurait envoyé 8) ; la question dit « Il manque : 2× … ». Deux phrases
  fausses corrigées : la confirmation renvoyait à « son propre écran Stocks »
  (c'est 🔁 Transfert), et le message rouge du panier ne citait que la
  réservation. Rien à coller (`demandes` est libre, securite-8). Banc (+7),
  éprouvé (la ligne entière remise : il tombe). Chapitres 5, 8, 9 à jour.
  **📍 Et la loupe le dit avant** (« et comment un gérant saura qu'il y a du
  stock à APESSITO ? » → « a ») : pour un compte QUI A une boutique, la
  recherche générale montre le stock des autres boutiques — `stockAilleurs`
  (RechercheGlobale.jsx). ~~sous chacun de ses articles « 📍 Ailleurs : … »~~
  **RETOURNÉ le 31/10/2026** (capture Timo : « faire afficher sa boutique
  d'abord, ensuite le stock d'ailleurs ») : ses articles d'abord, PROPRES ;
  PUIS un bloc à part « 📍 Stock des autres boutiques »
  (`data-stock-autres-boutiques`), une pastille par boutique, « nom — N en
  stock », 6 au plus chacune, ce qu'il n'a pas du tout en tête et marqué « pas
  chez vous ». **Des quantités seulement** (jamais un prix), boutiques de
  l'espace regardé (`boutiquesVisibles`), jamais TERRAIN ; ses groupes de prix
  restent sa boutique seule. L'administrateur (sans boutique) n'a rien de plus.
  Banc (4, rendu ; RETOURNÉS), éprouvé (une ligne « Ailleurs » remise dans ses
  articles : il tombe). Chapitres 1 et 9.
- **⚠ À réapprovisionner** (10/09/2026, « comment avoir la liste de tous les
  articles à approvisionner ? ») : un encadré dans 📦 Stocks, pour la
  boutique ou le magasin regardé, avec **TOUS** les articles au seuil ou en
  dessous, du plus urgent au moins urgent, manque = seuil − reste (au
  moins 1) ; bouton Exporter ; sur une boutique de vente, « 🚚 Demander ce
  ravitaillement » pré-remplit la demande au magasin (`panierInitial`),
  modifiable avant l'envoi. Règle pure `articlesAReapprovisionner`
  (lib/calculs.js). L'encadré du magasin « Alertes de stock dans les
  boutiques » n'a plus de limite à 20 lignes. **Les deux listes tiennent
  dans un cadre à hauteur fixe qui défile** (« au plus 8 ou 10 lignes, et
  une barre de défilement », 10/09/2026), en-tête collé en haut, et **la
  colonne Article collée à gauche pendant le défilement horizontal**
  (« figer le nom de l'article », 10/09/2026 ; depuis le 13/09/2026 sur
  ordinateur aussi — voir la règle commune ci-dessous).
- **Les catégories de 📦 Stocks sont UNE liste déroulante** (capture Timo,
  13/09/2026 : « les catégories sont affichées en totalité, ce n'est plus
  esthétique… sur la même ligne entre la boutique et Faire l'inventaire, une
  liste Catégorie, classée par ordre alphabétique, mais tout afficher par
  défaut ») : « Catégorie : Toutes (N) » sur la ligne du titre, **« Toutes »
  d'office**, ordre alphabétique français (`localeCompare("fr", base)` :
  « éclairage » entre « disjoncteur » et « etiquetteuse », pas à la fin) ;
  plus de mur de pastilles. La recherche reste « toutes catégories
  confondues ». Le banc le rend et le lit.
  **La PREMIÈRE colonne d'un tableau reste FIGÉE pendant le défilement
  horizontal, téléphone ET ordinateur** (13/09/2026 : « figer les articles
  du stock… comme dans Réapprovisionnement », puis « faire pareil dans
  Dépenses et Dettes ; cette règle doit aussi s'appliquer sur Windows » —
  le « téléphone exclusivement » du 10/09 est levé). UNE règle, écrite une
  fois dans ui.jsx : `enTeteFige(fond)` / `celluleFigee(fond, deplie)` —
  la cellule porte le fond de sa ligne (rouge pâle en alerte ou rejetée,
  ambre en attente, bleu soutenu et barre bleue si dépliée :
  `fondLigneDepliable`). Appliquée aux quatre tableaux : Stocks (tableau
  et « À réapprovisionner », colonne Article), Dépenses et Dettes (colonne
  Date). Le banc interdit `lg:static` et tout `sticky left-0` hors ui.jsx.
  ⚠ **RETOURNÉ pour 🧲 Prospects et 📋 Dettes le 25/09/2026** (« figer le nom
  du client… comme dans stock ») : la colonne figée y est le **NOM DU CLIENT**,
  passé en première colonne, la date juste après. Dépenses garde la Date.
  **📋 Clients aussi** (le même jour) : le nom y était déjà en tête, il est
  figé.
  Mesuré dans Chromium à 420 px (le nom reste à 17 px, la date part hors
  d'écran).
- Présélectionner un article remplit le formulaire d'ajout ; la correction
  ne passe que par ✏️ Corriger. Importation Excel : une feuille par boutique,
  colonnes nom, fournisseur, domaine, catégorie, initial, seuil, prix
  d'achat, prix de vente, **puis « Stock à atteindre » (facultative, EN
  DERNIER** pour qu'un ancien fichier sans titres se lise pareil — 29/09/2026 ;
  pas au-dessus du seuil ou illisible → article importé sans lui, et c'est
  dit) ; deux modes (nouveaux articles / entrées).

### Rapports
- **Le rapport de stocks est classé par boutique, par catégorie et par
  seuil** (capture Timo, 12/09/2026) : `trierPourRapportStocks`
  (lib/calculs.js) — boutique, catégorie (sans accents ni majuscules), puis
  **le plus urgent d'abord** (reste − seuil croissant : au seuil ou en
  dessous en tête), puis le nom. L'export « Stocks » du tableau de bord (CSV
  et son PDF) y passe.

### Apparence et étiquettes
- **💬 LA DESCRIPTION D'UN BOUTON S'OUVRE DANS SA FENÊTRE, DE SA COULEUR —
  UNE règle pour tous les écrans** (21/10/2026, capture Timo de 💰 Ventes :
  « la description sur ce bouton est en une seule ligne et ce n'est pas bien
  esthétiquement… en fenêtre avec fond qui a la couleur du bouton, la
  description en plusieurs lignes… une seule règle pour tous les écrans » →
  « a, lance »). Le cadre gris d'une ligne était celui de Windows (`title`).
  **`InfobulleHost`** (components/ui.jsx), monté UNE fois dans App.jsx
  (connexion ET application) : au survol À LA SOURIS (350 ms) de TOUT
  `<button>` qui porte un `title`, une fenêtre — **« a » : fond PÂLE de la
  couleur du bouton, contour et texte de sa couleur** (un bouton plein à texte
  blanc prend la couleur de son fond ; une couleur trop claire est foncée pour
  le texte), 280 px au plus, passage à la ligne, sous le bouton, au-dessus s'il
  n'y a pas la place, jamais hors de l'écran ; partie dès que la souris s'en
  va, au clic, au défilement, à une touche. Règles pures **`lib/infobulle.js`**
  (sans import : `couleurDeReference`, `styleInfobulle`, `placerInfobulle`).
  Le `title` est mis de côté pendant le survol (sinon Windows l'afficherait
  aussi) et RENDU ensuite ; `aria-label` n'est pas touché. ⚠ **Celui de la
  LIGNE et de la cellule aussi** (capture Timo, le jour même : « Cliquer pour
  voir tous les articles » de la ligne de 💰 Ventes s'affichait par-dessus la
  fenêtre — la description du bouton retirée, Windows montrait celle du
  parent) : `taireParents`, au survol et à chaque mouvement, rendus ensuite. Les couleurs de
  Tailwind v4 (oklch) passent par une toile 1 × 1 pour être lues en rgb.
  **Aucun écran n'a rien à faire** : un nouveau bouton qui porte un `title` en
  profite tout seul ; aucun écran ne fabrique sa propre fenêtre (le banc
  l'interdit). ⚠ **Au doigt, rien** (un téléphone n'a pas de survol ; aucun
  appui long ajouté). ⚠ Un texte qui n'est pas un bouton garde le cadre de
  Windows. Un bouton éteint (gris) a aussi sa fenêtre dans Chromium. Rien à
  coller. Banc Chromium `verifier-infobulle` (39), éprouvé (title gardé, title de la ligne gardé,
  couleur ignorée, jamais au-dessus, une seule ligne, connexion sans l'hôte :
  chacun tombe). Aucun chapitre à corriger (« le nom au survol » reste vrai).
- **La liste des ventes est lisible** (capture Timo, 12/09/2026 : « cet
  affichage ne semble pas trop professionnel »… « c'est pour les ventes ») :
  date sur une ligne et l'heure dessous, N° de reçu jamais coupé, **un
  article par ligne, deux au plus puis « + N autres »** (liste complète au
  survol, `ArticlesVente`), client en gras (« Client non renseigné » → tiret),
  quantité et total à droite avec **la remise sous le total** (plus de colonne
  Remise), paiement en **pastille** (vert espèces, ambre crédit, bleu mobile
  money, gris virement — `PastillePaiement`), et **des boutons d'action ronds,
  l'icône seule, le libellé au survol** (`boutonAction`) ; les trois mots
  distincts 📋 Devis / 🔁 Retour / ↩ Reprise vivent dans les `title`. Mêmes
  colonnes de fond, mêmes gestes, mêmes droits, aucune règle pure touchée.
  **La suite des articles se voit au CLIC sur la ligne** (12/09/2026, seconde
  capture : « +1 autre ou +3 autres ne s'affiche pas… lorsqu'on clique sur la
  ligne, la suite apparaît, on clique encore, même ligne ou ailleurs, ça
  revient à 2 lignes par défaut ») : le survol (`title`) ne se voit pas
  partout, donc `venteDepliee` — UNE vente dépliée à la fois ; **un clic sur
  une AUTRE ligne la déplie directement** (12/09/2026 : « un seul clic pour
  sélectionner une autre… c'est le second clic qui sélectionne » — corrigé),
  seul un clic sur la ligne ouverte la referme ; la cellule des boutons ne
  déplie pas (`stopPropagation`). **La ligne dépliée se voit fort** (12/09/2026 : « une
  sélection forte bien visible pour la ligne sélectionnée ») : fond bleu
  soutenu et barre épaisse à gauche, couleur de l'espace (violet en formation). **Le bouton WhatsApp porte le VRAI logo**
  (`IconeWhatsApp`, components/ui.jsx, SVG vert #25D366, écrit une fois) :
  « remplacer l'icône de WhatsApp par le vrai icône WhatsApp » — plus d'emoji
  💬. Les deux sont MESURÉS dans Chromium (`verifier-ecran-ventes`).
  **📋 Dettes suit la même règle** (capture Timo, 13/09/2026 : « appliquer la
  même règle que dans Ventes pour restructurer les dettes ») : date (numéro
  dessous), client en gras (téléphone dessous), **un article par ligne, deux
  au plus puis « + N autres », la suite au CLIC** (`detteDepliee`), montants à
  droite (reste en orange), statut en pastille avec l'ancienneté dessous
  (retard ⚠ rouge), boutons ronds 🖨 / 💵 Paiement / Relancer (logo WhatsApp)
  / 🗑 admin. **Les briques sont écrites UNE fois dans ui.jsx** :
  `ListeArticles` (Ventes l'habille avec les repris), `boutonAction` (aussi
  le bouton rond des Utilisateurs), `classeLigneDepliable` ; **`lignesDette`
  (core.js)** rend les articles d'une dette, ou redécoupe un motif
  « 2× A, 2× B » (seulement si CHAQUE morceau a cette forme — une virgule dans
  un motif libre n'est pas une liste). Mêmes gestes, mêmes droits.
- **🧾 LA LIGNE D'UN TABLEAU SUIT LA RÈGLE DE 💰 VENTES ET 📋 DETTES — règle
  générale** (capture Timo de 📤 Dépenses, 15/10/2026 : « la mise en page n'est
  pas bien structurée… utilise ce qui se fait dans l'écran de dette ou de vente
  et en faire une règle générale » → « A oui, B a, lance… ramener catégorie en
  première colonne et figer »). Les briques, toutes dans ui.jsx : première
  colonne figée (`enTeteFige` / `celluleFigee`), UNE ligne dépliée à la fois
  (`classeLigneDepliable` / `fondLigneDepliable`), une liste sur deux lignes
  (`ListeArticles`), **un texte libre sur deux lignes puis entier au clic
  (`TexteDepliable`, nouveau)**, **le paiement en pastille (`PastillePaiement`,
  sortie de Ventes.jsx)**, des boutons ronds (`boutonAction`) dans une cellule
  qui ne déplie pas ; déplié, le détail prend la largeur de sa cellule
  (`w-0 min-w-full`) — la colonne ne bouge pas. **📤 Dépenses** (TableauDepenses,
  donc aussi 🧾 Chez le comptable et 👤 DG / 🏦 BANQUE) : **Catégorie (figée)** ·
  Date (heure dessous) · Description · Montant (à droite, barré si rejetée) ·
  Paiement (pastille, « payé avec » dessous) · Statut (⏳ À valider / ✅ Validée
  / ✖ Rejetée, « par » qui l'a saisie dessous ; rien sous 5 000 F) · Chantier /
  remis à · ✏️ 🗑 ronds ; dépliée : la description entière, la décision du DG
  (`BadgeValidation`), « modifiée le … par … ». Banc (+5, le tableau RENDU par
  `scripts/_rendu-depenses.jsx`), éprouvé (date remise en tête, description non
  bridée, copie de la pastille dans Ventes) ; deux contrôles RETOURNÉS. Regardé
  dans Chromium (PC replié / déplié, téléphone). Rien à coller. Chapitre 17.
  **« Tous, lance » (le même jour) : la règle passe à TOUS les tableaux de
  liste.** Deux briques de plus dans ui.jsx, écrites UNE fois : **`BoutonRond`**
  (`{ icone, titre, teinte }` — l'icône seule, `title` ET `aria-label` = le nom
  du geste ; teintes bleu, rouge, vert, orange, violet, ambre, gris, rose) et
  **`CelluleActions`** (la cellule qui ne déplie pas la ligne, `largeur` pour
  faire passer les boutons à la ligne). Revus : 🧲 Prospects (le besoin se
  déplie), 📋 Tous les devis (devenu un TABLEAU : Client · Date · Total ·
  Statut · Suivi ; un clic déplie le devis), 🏠 Clients installés (un clic
  ouvre le DOSSIER, la ligne reste marquée ; ce que le chantier attend se lit
  sous l'installation ; les parts des frais en ronds), 🧾 Commandes (envoyées,
  en attente, poses à encaisser, historique), 📦 Stocks (l'article se déplie,
  le fournisseur se change par 🚚), 🚚 Fournisseurs, 💵 Salaires (déplié :
  primes, avances, paiements du mois), 🛠 Travaux (🏷 remise, ✕ retirer),
  🎯 Commerciaux, 👑 Mon équipe (trois tableaux), et aussi les 🧾 Proformas et
  🏗 Achats chantier de 💰 Ventes, les réservations de 📋 Dettes, et « Retirer »
  des paniers (✕). **Contrôle GÉNÉRAL** : dans les tableaux de douze écrans,
  aucun geste en lien souligné ni en bouton plein (il nomme le fichier) ; et
  chaque écran revu porte la colonne figée ET la ligne qui se déplie. Éprouvé
  (un « Suppr. » souligné remis, une cellule figée sans le fond de sa ligne :
  les deux tombent). Dix-neuf contrôles RETOURNÉS (les gestes
  devenus ronds). ⚠ Pas touchés : 👥 Utilisateurs (sa règle « ⋯ Gérer »), les
  tableaux de chiffres (tableau de bord, Rentabilité, relevés, 🔒 Caisse), les
  formulaires de ⚙ Paramètres. Regardé dans Chromium (PC, téléphone). Rien à
  coller. Chapitres 4, 5, 7, 8, 10, 13, 15, 16, 18.
- **La liste des utilisateurs est lisible** (capture Timo, 12/09/2026 :
  vingt gestes soulignés par ligne ; « lance les corrections pour les 2 ») :
  rôle, boutique (« Toutes ») et statut en **pastilles** (+ 🎓 Formation),
  identité manquante en ⚠ discret ; **quatre boutons ronds** toujours
  visibles (🔐 Pouvoirs, 🆔 Identité, 🔑 Mot de passe = principal, ⛔ Bloquer /
  ✅ Réactiver hors sa fiche) et **« ⋯ Gérer »** qui ouvre un panneau SOUS la
  ligne (jamais un voile), rangé par thème — Compte, Paie, Commercial,
  Client — avec les MÊMES gardes qu'avant. **Un thème = UNE ligne** (capture
  Timo, 12/09/2026 : « classer les actions par ligne et non par colonne ») :
  son nom à gauche, ses boutons à la suite ; Timo a dit « laisse » à l'idée
  d'en faire une fenêtre — ne pas la reproposer. Les deux gestes graves (formation
  en masse, retirer Historique + Paramètres) sont en bas dans « ⚠ Actions
  groupées ». Aucune règle pure touchée ; le banc vérifie que chaque geste
  est toujours là avec sa garde.
  **Le NUMÉRO se voit sous le nom, et se cherche** (16/09/2026 : « un client
  créé par un utilisateur, l'administrateur principal n'a pas la possibilité de
  voir son numéro de téléphone ») : il était ENREGISTRÉ (il fabrique
  l'identifiant du client) mais affiché nulle part — pas de colonne ici, et
  📋 Clients ne liste que ceux qui ont DÉJÀ ACHETÉ, donc un client créé sans
  achat n'avait aucun chemin. Ligne « 📞 numéro » sous le nom pour tous les
  rôles, avec le vrai logo WhatsApp (`envoyerWhatsApp`, jamais `wa.me`) ; la
  recherche y passe par **la règle commune** `correspond` nourrie de
  `motsDuNumero` (lib/clientsConnus.js, cinquième importeur) — « 90112233 »,
  « +228 90 11 22 33 » et « 228 » trouvent le même compte. ⚠ **Corriger** un
  numéro n'est PAS fait pour un CLIENT : son identifiant et son mot de passe en
  dérivent, le changer le déconnecte (à traiter à part, avec renvoi des codes) ;
  le geste le refuse en le disant.
  **Le numéro d'un EMPLOYÉ était JETÉ** (16/09/2026, « pourquoi la règle n'est
  pas applicable à tous les utilisateurs ? ») : demandé à la création, il
  servait UNE fois à envoyer les identifiants par WhatsApp et n'était écrit
  nulle part — la règle s'appliquait donc sur du vide. Il est **gardé** sur la
  fiche, et **se saisit ou se corrige** par **📞 dans ⋯ Gérer** (admin ; sans
  risque : un employé se connecte avec SON mot de passe, pas avec son numéro).
  Serveur : `tel` est déjà dans la liste « gestion » de `securite-18` — rien à
  coller.
- ~~**💬 Le mot de fidélité au client**~~ — **RETOURNÉ le 25/09/2026** : il part du numéro BMI, le réglage est retiré (voir « 👥 UTILISATEURS PART AUSSI DU NUMÉRO BMI »). Historique : (16/09/2026, « proposer un message aussi à
  envoyer quand on clique sur l'icône WhatsApp ») : texte **écrit par Timo, mot
  pour mot** (`MESSAGE_FIDELITE_DEFAUT`, lib/comptesClients.js — 6 lignes, de
  « Bonjour {client}.. » à « Consultez aussi notre site Web bmitogo.com »).
  **EXCLUSIVEMENT pour les clients** : sur la fiche d'un employé le clic ouvre
  une conversation vide, comme avant. Trois mots se remplacent — `{client}`,
  `{auteur}`, `{role}` — et **l'article est DANS le rôle** (`roleAvecArticle` :
  « le vendeur », « l'administrateur »), donc le modèle écrit `{role}`, jamais
  « le {role} ». **Réglable dans ⚙ Paramètres → 💬 Mot de fidélité** (admin ;
  champ `message_fidelite` sur les boutiques, comme la liste des banques —
  **rien à coller**), avec l'aperçu de ce que le client recevra et « ↺ Rétablir
  le texte d'origine » ; un modèle vidé rouvre une conversation vide. Le mot
  part par `envoyerWhatsApp`, et **WhatsApp n'envoie jamais tout seul** : le
  texte arrive dans la case de saisie.
- **⋯ GÉRER : UN BOUTON PORTE SON NOM, JAMAIS LA VALEUR QU'IL RÈGLE**
  (capture Timo, 05/10/2026, 👥 Utilisateurs : « les boutons dans Gérer n'ont
  pas besoin d'afficher les détails… ça reste caché et lorsqu'on appuie
  dessus, ça s'affiche » ; « valable pour d'autres boutons… une seule
  règle »). UN composant, **`BoutonGerer`** (components/ui.jsx : `nom`,
  `onClick`, `titre`, `ton` danger / attention), pour les 24 boutons du
  panneau ; `boutonGerer` (la classe maison) est RETIRÉ. La valeur (date,
  contrat, banque, taux, numéro, lieu, anniversaire, mois suivi) se lit dans
  la QUESTION du geste, préremplie ; seuls les gestes qui basculent disent
  leur geste (« Nommer chef » / « Retirer chef »). Le banc compte les 24 et
  refuse toute valeur dans un nom (éprouvé : la banque remise dans le nom, il
  tombe). Chapitres 2 et 18 à jour.
  ⚠⚠ **ET L'APPUI MONTRE D'ABORD** (Timo, le même jour : « j'avais dit quand
  on appuie sur le bouton, il affiche les infos » → « oui lance ») : un
  bouton qui garde une information reçoit `info` (une fonction `{ titre,
  lignes }`, écrites UNE fois dans `infoGerer`, Utilisateurs.jsx) et l'appui
  ouvre une fenêtre (`uInfo`, type « info » de DialogHost) qui les AFFICHE
  avec **Fermer** et **✏️ Modifier** (« ✏️ Saisir » si vide) ; seul ce geste
  lance la modification. **13 boutons** : Boutique, Lieu d'affectation,
  Téléphone, Anniversaire, Salaire, Taux %, Paie suivie depuis, Embauche et
  contrat, Banque (compte masqué), Sortie, Commission, Parrain, Équipe. Les
  gestes (Prime, Avance, Virement, Renouveler, Supprimer, Voir le mot de
  passe, Rôle) agissent tout de suite. Un clic de plus pour modifier, dit
  avant. Regardé dans Chromium (Fermer ne modifie rien, ✏️ Modifier oui) ;
  banc (+3), éprouvé.
- **➕ UN FORMULAIRE DE CRÉATION EST UN BOUTON — UNE règle** (capture Timo,
  06/10/2026, 👥 Utilisateurs : « transformer en bouton et afficher les infos
  lorsqu'on clique dessus, pas par défaut » ; puis « a, lance » pour les
  autres). `FormulaireRepliable` (ui.jsx, écrit UNE fois) : fermé d'office =
  le bouton « ➕ … » seul (et à côté le dernier message ✅) ; ouvert = titre,
  « Fermer », formulaire ; l'écran le replie après un enregistrement réussi.
  **Dix formulaires** : Nouvel utilisateur, Nouvelle dette client, Nouveau
  fournisseur, Nouveau commercial, Nouveau prospect, Nouveau client installé,
  Nouveaux travaux, Nouvel article (📦 — **✏️ Corriger l'ouvre tout seul**,
  « Fermer » annule la correction, l'import Excel reste visible à côté du
  bouton), Ajouter une boutique, Nouveau domaine (⚙). **Puis quatre de plus
  (« b, lance », le même jour)** : 💰 Réservation prépayée (📋 Dettes — la
  liste des réservations reste visible), 💸 Verser les fonds (🔒 Caisse — bouton
  « 💸 Faire un versement », les carrés et les versements restent visibles),
  🚚 Demander un ravitaillement (« 🚚 Demander ce ravitaillement » l'OUVRE tout
  rempli ; « Mes demandes » reste visible), ➕ Nouvelle dépense (« 💵 Payer le
  loyer » l'OUVRE tout rempli). **Pas pour 💰 Ventes, 🛒 Nouvelle commande ni
  🙋 Créer un client** (le formulaire y est le travail lui-même). Les bandes d'alerte du
  principal sous le formulaire de 👥 restent visibles. Banc (4 contrôles,
  éprouvé) ; un contrôle de `verifier-ecran-stocks` RETOURNÉ (le bouton
  d'ouverture nomme la boutique). Chapitres 2, 4, 6, 7, 8, 9, 10, 15, 17, 23.
- **💰 LE « RÉSULTAT » DU TABLEAU DE BORD RETIRE LE PRIX D'ACHAT** (07/10/2026,
  capture « Résultats aujourd'hui −10 500… je n'ai pas compris » → « c avec
  l'avertissement, et non pas obligatoire, lance ») : **Résultat = ventes −
  prix d'achat des articles vendus − dépenses hors « Achat marchandises »**
  (`CATEGORIES_ACHAT_STOCK` / `horsAchatsDeStock`, constants.js — sinon la
  marchandise serait comptée deux fois ; elle reste une dépense partout
  ailleurs). Règle pure `coutDesVentes(produits, ventes)` (core.js) : le prix
  d'achat ACTUEL de la fiche × la quantité nette des reprises ; une ligne HB ou
  sans article lié (service, frais) ne coûte rien et n'est pas signalée.
  ⚠ **Un article SANS prix d'achat (ou dont la fiche a disparu) est compté à 0
  mais LISTÉ** : bande ambre `data-sans-prix-achat` (`avertissementSansPrix`,
  écrite UNE fois) dans 📊 ET 📈 Rentabilité (qui le passait à 100 % de marge
  en silence). Le calcul s'écrit sous les cartes (`data-calcul-resultat`) ; la
  synthèse par période a les colonnes « Prix d'achat vendus » et « Dépenses
  (hors achats) », même fabrique (`ligneDePeriode`, `resultatDe`). La carte
  « Dépenses — … » garde TOUTES les dépenses. **« Non pas obligatoire »** : le
  prix d'achat reste facultatif à la création d'un article — ne pas l'imposer
  sans sa demande. **« Commande en Chine » en sort aussi** (Timo, 07/10/2026 :
  « c'est l'achat de marchandise » — `CATEGORIES_ACHAT_STOCK`). Banc +6 (2282, rendu de l'écran), éprouvé
  (zéro silencieux, achats comptés deux fois, avertissement retiré, quantité
  ignorée) ; un contrôle RETOURNÉ (une fabrique, un seul `depensesComptees`).
  Rien à coller.
  ⚠ **La ligne « Résultat = ventes − … » sous les cartes est RETIRÉE**
  (14/10/2026, capture Timo : « ces descriptifs… surchargent les cartes pour
  rien » → « a ») : les cartes restent seules ; les trois chiffres se lisent
  dans la synthèse par période. L'avertissement ambre (`data-sans-prix-achat`)
  RESTE. Ne pas remettre d'explication sous les cartes sans sa demande.
- **📊 LE TABLEAU DE BORD : NOUVEL HABILLAGE, CLAIR ET VRAI SOMBRE** (13/11/2026,
  « Ce tableau de bord est-il vraiment pro ? … Moi je parle de design » → trois
  aperçus jetables → **« A et C oui, lance »**). RETOURNE « reste tel qu'il est »
  pour la disposition ; les pastels restent, les cartes blanches restent refusées.
  **L'ordre** : pastilles · « Période : » · **quatre grandes cartes de la période**
  (`Stat grand icone teinte`, ui.jsx — Ventes vert, Dépenses rouge, Résultat vert
  ou rouge selon son signe, Dettes en cours ambre ; ⚠ **toujours NOMMÉES par la
  période**, « Résultat — Aujourd'hui » : sa crainte devant l'aperçu) ·
  l'avertissement ambre · le graphique des 6 mois (une couleur par boutique) À
  CÔTÉ du cadre **« Depuis le début »** (`data-depuis-le-debut`, les totaux en
  LIGNES, `Stat ligne`) · puis tout le reste INCHANGÉ (Top 5, paiements, synthèse,
  exports, cadres par boutique). Les caisses (DG, BANQUE, mobile, comptable) sont
  rangées dans `data-caisses` et ne changent pas. **« C »** : l'écran porte
  `data-tableau-de-bord` ; en sombre, ses cadres (enfants directs `.rounded-xl`,
  ceux de ses grilles, `.tdb-kpi`) sont REMIS À L'ENDROIT et reçoivent des couleurs
  choisies pour le noir (src/index.css, variables `--tdb-*`, sous `@media screen`) ;
  les couleurs des BOUTIQUES gardent le retournement. ⚠ Un NOUVEAU cadre du
  tableau de bord est un enfant direct `rounded-xl` (ou d'une grille) : il prend
  l'habillage tout seul ; une couleur claire nouvelle DANS un cadre se remappe
  dans index.css. ⚠ Les autres écrans restent en retournement (dit à Timo). Rien
  à coller. Bancs : `verifier-champs` (+4, Chromium : clair, sombre, caisses non
  touchées, impression ; éprouvé), `verifier-cloisonnement` (+1, l'écran RENDU ;
  éprouvé). Chapitre 22 à jour. ⚠ **Les cartes de la période sont BASSES**
  (capture Timo le soir même, 2.101.741 : « les cartes sont trop grosses ») :
  l'icône À CÔTÉ du texte, chiffre à 22 px — ne pas remettre l'icône au-dessus.
  Ce qui suit est l'histoire :
- **Le tableau de bord restait tel qu'il est** (pastel, sélecteur entre les
  deux rangées) : l'habillage « cartes blanches » a été refusé. Ne pas le
  reproposer. Depuis le 09/09/2026, une rangée de pastilles en haut :
  **TOUTES** (en majuscules ; l'écran tel quel) / chaque boutique / TERRAIN / « Chez le
  comptable » (réel seul) — une boutique choisie filtre TOUT l'écran
  (`dansLaBoutique`, `NOMS_VUES`), mémorisée par écran, jamais hors de
  l'espace regardé. **Pas de carte à zéro** : un dépôt ou « Chez le
  comptable » ne montrent que dépenses (+ stock pour le dépôt) ; TERRAIN
  pas de stock ; le graphique et la synthèse ignorent les dépôts
  (`NOMS_GRAPHE`). **Les cartes Ventes / Dépenses / Résultat sous le
  sélecteur suivent la période choisie**, nommée sur la carte (capture
  Timo, 10/09/2026 : « Aujourd'hui » choisi, elles disaient encore « du
  mois ») ; « Dettes en cours » ne dépend pas de la période. **Le sélecteur
  démarre sur « Aujourd'hui »** (11/09/2026 : « Période doit rester sur
  Aujourd'hui par défaut » — c'était « Ce mois »).
- **📐 LES CASES D'UN FORMULAIRE S'ALIGNENT, ET AUCUN LIBELLÉ NE DIT
  « FACULTATIF »** (deux captures Timo de 📦 Stocks, 23/10/2026 : « corriger
  les alignements et supprimer partout il y a facultatif »). `Field` (ui.jsx)
  est `flex flex-col justify-end` : dans une rangée de grille, la case va en
  bas et le libellé au-dessus — un libellé sur deux ou trois lignes ne descend
  plus sa case. UNE règle pour tous les formulaires ; mesurée dans Chromium
  (`verifier-champs`, avec un témoin `block`). « (facultatif) », « —
  facultatif » retirés de TOUS les libellés de cases (35, quatorze écrans) ;
  « Tension — batterie/convertisseur » → « Tension » ; les cases du
  convertisseur passent AVANT « ▸ Autres informations ». ⚠ Restent, exprès :
  les QUESTIONS d'une fenêtre (« Motif (facultatif) : » — sans le mot, on
  croirait la réponse obligatoire), le « Facultatif » écrit DANS la case
  « Son numéro » de 📤 Dépenses (sa décision du 23/10), la phrase « sa
  clôture est facultative » de ⚙ Paramètres, et le modèle Excel des entrées.
  Un NOUVEAU libellé n'écrit pas « facultatif ».
- **📱 LES RANGÉES DE BOUTONS DE CHOIX : 2 COLONNES ÉGALES SUR TÉLÉPHONE —
  UNE règle** (07/11/2026, trois captures Timo : 👥 Utilisateurs, 📊 Tableau
  de bord, 🏠 Clients installés — « ranger les boutons comme c'est fait dans
  dimensionnement… une règle commune à toute l'app »). UNE règle CSS dans
  `src/index.css` (`[data-rangee-boutons]`, sous 640 px : grille à deux
  colonnes égales, une liste ou un champ sur toute la largeur), posée sur :
  `BoutiqueTabs` (donc toutes les rangées de boutiques), les pastilles du
  📊 Tableau de bord, les rôles de 👥 Utilisateurs, les statuts de
  🏠 Clients installés et de 📋 Tous les devis, Vendre / Inventaire de
  💰 Ventes, les périodes de 👑 Mon équipe et 💵 Ma commission, les
  boutiques du volet ☀️ Solaire. Sur ordinateur rien ne change. **Une
  NOUVELLE rangée de boutons de choix porte `data-rangee-boutons`.** Mesuré
  dans Chromium (`verifier-champs`, un témoin sans la marque). Rien à coller.
- **🔍 UNE SEULE RÈGLE POUR TOUTE LIGNE DE RECHERCHE** (capture Timo,
  18/09/2026, 🧰 Outillage : « réduire la ligne rechercher un outil, trop
  long… mais est-ce que ce n'est pas mieux d'avoir une seule règle qui gère ce
  côté de ligne de recherche ? Ailleurs c'est bon, mais dans les autres écrans
  cette ligne apparaît trop longue ») — il avait raison : **HUIT largeurs**
  coexistaient pour le même geste (`w-48`, `w-52`, `w-56`, `w-64`, `max-w-xs`,
  `max-w-[220px]` et trois en pleine largeur). `champRecherche`
  (components/ui.jsx, à côté d'`inputCls`) = **pleine largeur sur téléphone**
  — c'est là qu'on en a besoin — **et bridée sur ordinateur** (`sm:w-80`,
  320 px **mesurés dans Chromium**) : une ligne de recherche ne traverse pas
  l'écran. ⚠ **`sm:max-w-xs` a été essayé et NE MARCHAIT PAS** (voir le piège
  du `max-width` au § 5) : Timo l'a vu tout de suite — « la ligne de recherche
  est toujours trop longue… rien n'est fait ». Les **10** lignes de
  l'application y passent (Clients, Clients installés, Historique, Outillage,
  Prospects, Stocks, Tous les devis, Utilisateurs, Ventes, sélecteur
  d'article) ; **le banc compte les usages et interdit toute largeur écrite à
  la main** sur une ligne de recherche. ⚠ Le fichier qui l'emploie doit
  l'IMPORTER : le build ne voit pas un nom manquant (écran blanc 2.101.59).
  ⚠ **SAUF DANS UNE FENÊTRE DÉJÀ ÉTROITE**, et c'est la même règle qui le dit
  (`champRechercheFenetre`, à côté de l'autre dans ui.jsx) : le sélecteur
  d'article s'ouvre dans un panneau de 448 px — la ligne n'a rien à traverser,
  c'est le cadre qui la bride. Bridée à 320 px elle laissait **104 px de blanc
  à sa droite** pendant que la liste dessous courait sur tout le panneau
  (mesuré dans Chromium, 18/09/2026 — défaut introduit le jour même par la
  règle de largeur, réparé aussitôt). Le banc MESURE les deux cas, et le
  contrôle a été éprouvé en remettant la faute exprès : il tombe.
  ⚠ **La ligne « Rechercher un outil… » de 🧰 Outillage n'a jamais proposé de
  liste**, et c'est voulu : elle FILTRE le tableau au fur et à mesure (règle
  commune `correspond`). Les propositions d'outils enregistrés vivent sur le
  champ **« Outil » de 📤 Sortir un outil** (`ChampSuggestions` +
  `propositionsOutils`) — intactes.
- **🖥 LA LARGEUR DE L'ÉCRAN : 1600 px, PAS 1152** (capture Timo, 20/09/2026,
  💰 Ventes sur son XPS : « pourquoi ces marges des 2 côtés ? », puis « ces
  marges c'est sur ordinateur », puis **« b »** entre quatre propositions).
  **UNE ligne**, le cadre de l'application dans `App.jsx` : `max-w-6xl`
  bridait TOUT à 1152 px et `mx-auto` partageait le reste en deux marges —
  la liste des ventes se tassait pendant qu'il y avait ~300 px de blanc de
  chaque côté. ⚠ **Le TÉLÉPHONE n'a jamais été concerné**, par construction :
  son écran fait moins que la limite, elle ne l'a donc jamais rogné — c'est
  ce qui rendait le changement sans risque pour l'équipe.
  ⚠ **La limite RESTE** (elle n'est pas retirée) : sur un moniteur de
  2560 px, un formulaire à quatre colonnes ne doit pas s'étaler d'un bord à
  l'autre. Les options « plein écran » et « pleine largeur sur les écrans à
  tableaux seulement » ont été proposées et écartées.
  ⚠ **Ici `max-w-*` COMMANDE** — c'est un bloc ; le piège du § 5 ne vaut que
  pour les **champs de saisie**. Et le banc **MESURE la largeur obtenue dans
  Chromium** (`verifier-champs`, qui LIT la classe dans App.jsx au lieu de la
  recopier) : 1600 px sur un grand écran, tout l'écran sur 1400 px, **rien de
  changé sur téléphone et tablette**. Éprouvé en remettant `max-w-6xl` : deux
  contrôles tombent, et ils affichent « mesuré : 1152 px ».
- **👁 CE QU'ON OUVRE SE VOIT — UNE règle pour tous les écrans** (capture
  Timo, 29/09/2026, 🏠 Clients installés : « lorsqu'on clique sur Dossier
  l'affichage n'est pas visible… si tu es déjà en bas, rien de visible » →
  « a, lance… que ce soit une règle générale : tu cliques, l'écran
  s'affiche… investiguer et corriger tous les menus qui font comme
  Dossier »). Un panneau qui s'ouvre LOIN du bouton cliqué (au-dessus de la
  liste le plus souvent) **amène la page jusqu'à lui**, et en se fermant
  **ramène sur la ligne d'où l'on vient**. Écrit UNE fois dans ui.jsx :
  `montrerALecran`, `useMontrerALOuverture(cle)`, `PanneauQuiSeMontre
  cle retour`, `revenirSurLaLigne(id)` (la ligne porte `data-ligne`), et
  `remonterEnHaut` — **un changement d'onglet** (« 📋 → devis »,
  « Facturer », « Reprendre ») et **un devis ou brouillon repris** s'affichent
  depuis leur HAUT. Posé partout où l'inventaire du 29/09 l'a trouvé :
  🏠 Dossier et 🔧 Frais, 👑 tâches d'un membre, 🧰 réparation / retour /
  comptage / contenu / fiche, ⚙ loyer et dossier d'un client à effacer,
  📦 bon préparé depuis une demande et inventaire, 📤 ✏️ Modifier, 📲 « Lui
  écrire quand même ». ⚠ **Ne vaut pas** pour ce qui se déplie sous la ligne
  cliquée, les fenêtres par-dessus l'écran, ni la barre des onglets (elle
  défile seule, jamais la page). **Un nouveau panneau éloigné de son bouton
  passe par `PanneauQuiSeMontre`** ; le banc (`verifier-ecran-qui-se-montre`)
  MESURE dans Chromium, avec un témoin sans la règle, et interdit
  `scrollIntoView` / `window.scrollTo` hors ui.jsx. Éprouvé en neutralisant
  la règle (cinq contrôles tombent) et en retirant un panneau (il tombe).
  **Un FIL de messages s'ouvre sur sa FIN** (Timo, 02/10/2026 : « quand tu
  ouvres une discussion, elle affiche le début, jamais la fin ») :
  `useFilSurSaFin(cle, nombre)` (ui.jsx) pour 📲 WhatsApp ET 💬 Messages — la
  BOÎTE du fil descend au dernier message à l'ouverture, suit un nouveau
  message si l'on était en bas (à 80 px près), **ne tire jamais vers le bas
  quelqu'un qui relit plus haut**, et ne fait jamais défiler la page. Mesuré
  dans Chromium avec un témoin ; éprouvé en neutralisant la règle (trois
  contrôles tombent).
- **🪟 UNE FENÊTRE DE QUESTION NE DÉPASSE JAMAIS L'ÉCRAN** (capture Timo,
  05/10/2026, « ➡ Confier à… » sur un petit écran : « impossible de dérouler
  et annuler ») : `DialogHost` (ui.jsx, écrit UNE fois pour uChoix, uAlert,
  uConfirm, uPrompt) borne la carte à la hauteur de l'écran ; le texte et les
  choix DÉFILENT dans leur cadre (`data-dialogue-contenu`), les boutons du bas
  (« Annuler », « OK ») restent toujours visibles (`data-dialogue-boutons`).
  Mesuré dans Chromium AVEC le CSS construit (360 × 560, seize choix, un très
  long message) ; éprouvé en remettant l'ancienne fenêtre (de −365 à 925 px) :
  cinq contrôles tombent.
- **💾 LA SAUVEGARDE RESTE À TOUS LES ADMINISTRATEURS — « on laisse comme
  tel » (27/09/2026).** Timo : « quel utilisateur a droit à cette
  sauvegarde ? » → vérifié dans le code : ⚙ Paramètres → 💾 Données n'existe
  que pour le rôle administrateur ; **exporter**, le **dossier horaire** et le
  **fichier automatique du jour** (première ouverture de la journée) = tout
  administrateur ; **restaurer** = le principal seul. Dit à Timo : le fichier
  emporte TOUT ce que l'appareil de l'administrateur a reçu (clients, paie,
  et les deux espaces pour le principal). Deux restrictions proposées (a :
  le principal seul pour tout ; b : le fichier automatique chez le principal
  seul) → **refusées**. **Ne pas le reproposer.**
- Étiquettes **60 × 30 mm**, boutique en haut, article en bas, code-barres
  11 mm ; `LONGUEUR_MAX_CODE = 15` (barre fine jamais sous 0,25 mm, voir la
  zone de silence ci-dessous).
- **⚠⚠ LA ZONE DE SILENCE DU CODE-BARRES — « le code barre ne marche pas avec
  le lecteur » (26/10/2026)**. Timo a scanné une étiquette collée
  (« Cosse Batterie 25mm », code ARTXEDV1PDQM) et le lecteur a lu
  « QRTXEDV1PDA? » : **le MILIEU du code était juste, les DEUX BOUTS
  faux.** C'est la signature exacte d'un défaut connu des codes-barres : le
  dessin allait jusqu'au bord de l'étiquette, **sans AUCUNE marge blanche**
  — un lecteur a besoin d'un espace totalement vide avant la première barre
  et après la dernière (la « zone de silence ») pour savoir où le code
  COMMENCE et FINIT ; au milieu, encadré de barres des deux côtés, il lit
  sans ambiguïté, d'où le symptôme exact observé.
  - **Vérifié avant de toucher au code** : l'encodage Code128 lui-même
    n'était PAS en cause — recalculé à la main et comparé, barre pour
    barre, à une bibliothèque de référence indépendante (`python-barcode`) :
    identique au bit près. Le défaut était uniquement dans la MISE EN PAGE
    de l'étiquette (`lib/impression.js`), pas dans `lib/barcode.js`.
  - **`ZONE_SILENCE_MM = 3`** : une marge réservée des DEUX côtés du
    code-barres (`padding:0 ${ZONE_SILENCE_MM}mm` autour du SVG, dans
    `imprimerEtiquetteProduit`) — mesurée dans Chromium à **4,46 mm**
    réels de chaque côté (le padding de l'étiquette s'ajoute). `LARGEUR_CODE_BARRES_MM`
    est passée de 57,1 à **51,1 mm** (mesuré, pas deviné) pour tenir compte
    de cette marge perdue ; `LONGUEUR_MAX_CODE` en découle et descend
    automatiquement de 17 à **15** caractères — les codes générés par
    l'application (toujours 12 caractères) restent largement dans la
    limite.
  - ⚠ **Les étiquettes DÉJÀ IMPRIMÉES ne se corrigent pas toutes seules** :
    l'encre sur le papier ne bouge pas. Dit à Timo : pour celles qu'on
    garde, le code en CLAIR sous le code-barres (prévu depuis l'origine
    pour ce cas) se tape à la main dans la même case où le lecteur
    « écrit » (`articleParCode`, lib/panier.js, fait une correspondance
    exacte, tapé ou scanné — aucune différence). Seules les étiquettes
    **réimprimées après la correction** profitent de la marge.
  - ⚠ **3 mm est une valeur choisie, pas calculée au plus juste pour
    chaque longueur de code** : la règle courante (marge ≥ 10 × la barre
    la plus fine) donne une marge qui grandit quand le code est COURT
    (barres plus épaisses) et rétrécit quand il est LONG. Mesuré sur les
    trois longueurs testées (8, 12, 15 caractères) : la marge réelle
    (4,46 mm) couvre large même le pire cas (8 caractères, barre à
    0,415 mm, 10× = 4,15 mm). Un code très court tapé à la main (au lieu
    du code généré par l'application) pourrait en théorie demander un peu
    plus — sans commune mesure avec l'absence totale de marge d'avant.
  - **Rien à coller dans Supabase.** Banc `node scripts/apercu-etiquette.mjs`
    (mesure dans un VRAI Chromium, pas devinée), éprouvé en retirant la
    marge exprès : la marge mesurée retombe à 1,46 mm (le padding seul de
    l'étiquette) et le contrôle tombe. `scripts/verifier-imports` et
    `scripts/verifier-cloisonnement` passent sans changement (seul
    `lib/impression.js` touché, aucun nom exporté retiré).
  - ⚠⚠ **LA VRAIE CAUSE DU SOUCI DE TIMO ÉTAIT AILLEURS, ET ELLE EST FERMÉE
    (27/10/2026)** : la marge ci-dessus était un vrai défaut (corrigé, et il
    le reste), mais Timo a continué d'avoir des lectures fausses APRÈS la
    correction — toujours le MÊME dessin : un A lu Q, un Q lu A, un M lu « ? »
    (jamais un défaut aléatoire : A↔Q se retrouvait dans les DEUX sens sur
    deux codes différents). **La vraie cause : le lecteur HENEX H1100R était
    réglé en clavier AMÉRICAIN (QWERTY) alors que son PC est en FRANÇAIS
    (AZERTY)** — le lecteur se fait passer pour un clavier et « tape »
    chaque caractère ; sur les deux dispositions, la touche qui donne A en
    QWERTY donne Q en AZERTY (et réciproquement), et celle qui donne M
    majuscule en QWERTY donne « ? » en AZERTY. **C'est pour ça que les
    codes-barres de tiers (boîte du lecteur, produit du commerce — tous
    numériques) passaient toujours bien** : ils ne contiennent aucune
    lettre, seuls nos codes « ART… » en portent. **Le fournisseur a envoyé
    le code-barres de réglage du vrai manuel (absent du dépliant fourni) :
    « %%SpecCode42 / France »** — un seul scan de ce code a réglé le
    lecteur, et tout est rentré dans l'ordre. **Rien à corriger dans
    l'application : ce n'est ni l'encodage, ni l'impression, c'est un
    réglage matériel du lecteur.** À savoir pour la prochaine fois (nouveau
    lecteur, nouvel employé) : si un code-barres scanné donne un texte
    FAUX SEULEMENT SUR DES LETTRES (jamais sur les chiffres), chercher
    d'abord un code de réglage « Country / Keyboard Language : France »
    dans la notice complète du lecteur (pas toujours sur le dépliant
    fourni dans la boîte — demander au fournisseur au besoin), avant de
    chercher un défaut côté application.
- **Les icônes `public/icone-bmi-192-v2.png` / `icone-bmi-512-v2.png` ont un fond TRANSPARENT**
  (capture Timo, 12/09/2026 : « le logo de lancement est toujours dans un
  carré blanc… il devrait être sans fond ») : Android pose l'icône du
  manifeste telle quelle sur `background_color`. Une nouvelle icône se
  livre en RGBA, blanc retiré, **et sous un NOUVEAU NOM** (-v3, -v4…) : le
  téléphone garde l'image prise à l'installation tant que le manifeste ne
  change pas (12/09/2026, « rien n'a changé » après la première correction).
  Le banc lit l'en-tête PNG, le premier pixel, et le nom cité par le manifeste.

### 🧹 UNE PROFORMA ENREGISTRÉE VIDE LE PANIER (13/11/2026, « pourquoi le panier n'est pas vidé à la suite d'un proforma » → « a, lance »)
- Avant, aucun geste de proforma ne vidait le panier (jamais décidé : resté ainsi depuis l'origine) — le client suivant héritait du panier, du nom et de la remise, et un second clic fabriquait une seconde proforma. **« a »** : dès qu'une proforma est ENREGISTRÉE (`enregistrerProforma`, Ventes.jsx — 🧾 Proforma WhatsApp, 🖨️, 💾 modifiée), `viderApresProforma` vide le panier, le client, la remise, la carte de fidélité, l'apporteur, comme après une vente ; même si la question « Envoyer… ? » reçoit Annuler (la proforma est déjà rangée). Les documents et le message lisent la proforma, jamais le panier. Le client achète tout de suite → 🧾 Proformas → 🛒 Vendre ; l'envoyer ET l'imprimer → 🧾 puis 🖨️ Réimprimer. ⚠ **Jamais quand le panier vient d'un devis, d'une commande ou de travaux à encaisser** (`origineDevis`, `origineCommande`, `origineTravaux`). « b » (une question) et « c » (laisser) écartés. Rien à coller. Banc Chromium `verifier-ecran-proforma` (+2, 22), éprouvé (vidage retiré : les deux tombent). Chapitres 5 et 13.

### 🧾 LA TVA : RIEN N'EST CALCULÉ AUJOURD'HUI (31/10/2026)
- Timo : « CALCUL DE TVA… qu'est-ce que l'app fait aujourd'hui ? » → rien :
  aucun taux, aucun HT / TVA / TTC sur un document, aucun compte de TVA dans le
  journal ; « Impôts / Taxes » n'est qu'une catégorie de dépense (641).
- **Le reçu écrivait « TOTAL TTC » sans aucune TVA** : il écrit **« TOTAL HT »**
  (« C seul tout de suite », 2.101.671). Le banc (`verifier-ecran-ventes`)
  refuse « TTC » sur le reçu.
- **Décidé, PAS ENCORE CONSTRUIT** : une case « 🧾 Facture avec TVA », non
  cochée d'office — **« A a b c »** dans 💰 Ventes, les proformas ET les devis ;
  **« B a »** la TVA s'AJOUTE au prix du stock (le client paie HT + TVA). Prévu :
  taux réglable (18 % proposé, À CONFIRMER par le comptable), la TVA dans la
  caisse mais hors chiffre d'affaires / commissions / limite de remise, compte
  443 au journal, rapport de TVA collectée. ⚠ BMI doit être enregistré pour la
  TVA auprès de l'OTR (dit à Timo, à confirmer par le comptable).
- ⚠⚠ **« 1 non… laisser le volet là pour le moment » (31/10/2026)** : BMI
  n'est PAS enregistré pour la TVA. **Rien n'est construit, et on ne le
  construit pas sans sa demande** — écrire de la TVA sur une facture sans être
  enregistré serait prendre au client un argent qu'on n'a pas le droit de
  percevoir. S'il revient (BMI enregistré), le plan ci-dessus tient.

### 🏷 LA LIMITE DE REMISE SANS ADMINISTRATEUR EST RÉGLABLE (29/10/2026, « Ramener la limite de 3 % d'un gérant dans paramètres.. Ou on peu augmenter ou diminuer à tout moment »)
- Jusqu'ici, « au-delà de 3 %, l'administrateur seul » était un chiffre
  **gravé dans le code** (`PLAFOND_REMISE_PCT`, lib/calculs.js) et **gravé
  dans la base** (securite-14, repris par securite-33, -34, -40). Timo veut
  pouvoir la monter ou la baisser lui-même, à tout moment.
- **Réglage** : ⚙ Paramètres → 🗂 Catalogue & devis → **« 🏷 Limite de remise
  sans administrateur (%) »** (administrateur, revérifié DANS le geste),
  champ `plafond_remise_pct` écrit sur **TOUTES** les boutiques — exactement
  comme `reappro_couverture_jours` (📦 Stock à prévoir) : **rien à coller
  pour le réglage lui-même**, l'administrateur écrit déjà ce champ.
- **`plafondRemise(db)`** (lib/calculs.js) rend le pourcentage réglé, sinon
  `PLAFOND_REMISE_PCT_DEFAUT` = 3 (l'ancienne constante `PLAFOND_REMISE_PCT`
  est RETIRÉE, remplacée partout). `remiseExigeAdmin`, `remiseLigneExigeAdmin`,
  `critiqueRemises`, `proformaAuDelaDuPlafond`, `critiqueModifProforma`
  reçoivent désormais ce plafond (second ou dernier argument, par défaut
  3 pour un appel qui ne le donnerait pas). ⚠ **Jamais en callback nu**
  (`.find(remiseLigneExigeAdmin)` passerait l'INDEX du tableau comme plafond,
  et un index 0 écraserait la valeur par défaut) : chaque appel en tableau
  est enveloppé (`.find((l) => remiseLigneExigeAdmin(l, plafond))`).
- **Tous les écrans qui vérifiaient la remise lisent maintenant la limite
  réglée** : 💰 Ventes (panier, encaissement, proformas, commandes),
  📐 Dimensionnement (`rangerDevisChezLeClient`), 📋 Tous les devis
  (« ✍️ Compléter le devis »), 🛒 Nouvelle commande, 🛠 Travaux à crédit (la
  remise sur un article, la facturation). Chaque message de refus nomme
  la VRAIE limite réglée, jamais « 3 % » en dur.
- ⚠⚠ **LE COUPLE : `securite-42`** (reprend `securite-40`, donc `-33`, `-14`,
  pour les ventes ; `securite-34`, donc `-14`, pour les proformas — **le
  SEUL à coller**). Une nouvelle fonction, `plafond_remise_boutique(nom)`,
  lit `plafond_remise_pct` sur la boutique de la vente / de la proforma (par
  son NOM — `max()` garantit toujours une ligne, 3 % si rien n'est réglé ou
  si la boutique n'existe plus). `remise_ligne_excessive` reçoit ce plafond
  en second argument (l'ANCIENNE forme à un seul argument est retirée, pour
  ne jamais laisser deux signatures ambiguës coexister). **Sans ce script,
  l'écran laisserait passer une remise que la base refuserait encore à
  3 %, et tout le lot resterait coincé.** **En place sur la vraie base,
  confirmé par Timo le 29/10/2026** (lecture de vérification des scripts 42
  à 46 : neuf `true` — fonctions et déclencheurs tous présents).
- Rien d'autre ne change : les reprises, l'échange, la remise d'une
  proforma reprise telle quelle, la modification d'une proforma — tout le
  reste des scripts repris est MOT POUR MOT.
- Banc `tester-argent` (`scripts/tester-argent-sql.sh`, +11) : une boutique
  d'essai réglée à 5 % (ZPLAFOND) prouve qu'un vendeur passe à 4 % et reste
  refusé à 6 %, pendant qu'APESSITO (rien réglé) reste à 3 % — et que
  retirer le script fait échouer le banc tout de suite (la fonction
  `plafond_remise_boutique` n'existe plus). Banc `verifier-cloisonnement`
  (+9, dont le COUPLE JS/SQL sur le nom exact du champ), éprouvé en
  neutralisant `plafondRemise` (il tombe). Chapitres 5 et 23 à jour.

### ✏️ LA REMISE APRÈS-VENTE (gérant, administrateur) — 29/10/2026
- Timo : « Di si on peut effectuer une remise à une vente déjà encaissé ? »
  (réponse : non, rien ne le permettait — ni ↩ Reprise ni 🔄 Échange ne
  touchent au pourcentage, tous deux exigent qu'un article revienne) puis
  « Je veux que ça soit une fonctionnalité… Comment on peut la construire ? »
  Décrit avant de construire, cinq points soumis → **« 1 admin + gérant,
  2 oui, 3 ok, 4 oui, 5 oui, lance »**.
- **C'EST LA MÊME MÉCANIQUE QU'UNE REPRISE (lib/reprises.js), SANS AUCUN
  ARTICLE RENDU** : le reçu, le numéro, la date, le total encaissé et la
  caisse du jour ne bougent JAMAIS — la remise est notée sur la vente
  (`remises_apres_vente`, liste qui ne fait QUE grandir, comme les reprises),
  et le chiffre d'affaires comme la commission en deviennent NETS
  (`caVente`, `caLigneVente`, lib/core.js — `montantRemiseApresVente(v)`
  s'ajoute à la réduction prorata-temporis de `v.remise`/`v.rabais`, exactement
  comme la remise générale ; `caVenteBrut` la retire aussi, pour que la somme
  des lignes redonne toujours `caVente` au franc près). **Aucun ajustement de
  stock, aucun bon** : rien ne revient, rien ne se physique. Règle complète :
  **`lib/remiseApresVente.js`**.
- **(1) Qui : le gérant ET l'administrateur** — `ROLES_REMISE_APRES_VENTE`,
  **pas l'administrateur principal seul** comme la reprise (une remise qui
  n'exige aucun retour physique, mais c'est un geste commercial courant, pas
  une annulation de vente). **(2) Aucun plafond en %** : la seule limite est
  **`plafondRemiseApresVente(v)` = `caVente(v)`** au moment du geste — ce qui
  reste réellement net des reprises et des remises déjà accordées. Une
  remise de plus que ça est refusée en le disant. **(3)** bouton **« ✏️ »**
  sur la ligne de la vente dans 💰 Ventes (à côté de ↩ Reprise et 🔄 Échange),
  visible pour `ROLES_REMISE_APRES_VENTE` tant qu'il reste quelque chose à
  offrir. **(4) Cumul possible** : plusieurs remises après-vente sur la même
  vente, le plafond baisse à chaque fois.
- **L'ARGENT** (`construireRemiseApresVente`, même marche qu'une reprise) :
  **dette pas soldée** → elle **DIMINUE** d'autant (et ce qui avait été
  versé AU-DELÀ du nouveau montant est rendu) ; **dette soldée ou vente
  comptant** → une sortie de caisse **« Remboursement client »** (du JOUR DU
  GESTE, pas de la vente — hors charges, même catégorie que la reprise) rend
  le montant. **Motif obligatoire** ; **refusée** si la vente a créé un
  chantier ou si la commission a déjà été payée — mêmes refus qu'une
  reprise, pour la même raison (on ne retouche pas une commission versée en
  silence).
- **(5) Un message WhatsApp part AUTOMATIQUEMENT du numéro BMI**, sans
  question ni repli (`envoyerRecuSansQuestion`, la règle des reçus et des
  versements) : modèle **`remise_apres_vente`** (UTILITY, 6 trous — client,
  numéro du reçu, montant, motif, situation, téléphone de la boutique ;
  `envoiRemiseApresVente` / `situationRemiseApresVente`, lib/whatsappModeles.js).
  **Ligne PRIVÉE** dans 📲 WhatsApp (comme un reçu de vente : réservée à
  celui qui l'a accordée et à l'administrateur principal) — le détail se
  recompose depuis l'entrée de la vente (`m.remise_ref`), lib/lignesPrivees.js,
  jamais une copie en clair sur la ligne. **À créer par Timo chez YCloud**
  (utility, fr) ; d'ici l'accord de Meta, l'avis échoue en silence côté
  WhatsApp (comme tout modèle non encore approuvé) sans empêcher le geste.
- ⚠⚠ **LE COUPLE : `securite-43`** (reprend `ventes_regles_roles` de
  securite-42 EN ENTIER + une clause, et `depenses_regles_versement` de
  securite-13 EN ENTIER + une clause relâchée) : écrire ou changer
  `remises_apres_vente` sur une vente = gérant, administrateur, **jamais en
  arrière** (une entrée posée reste posée) ; une dépense « Remboursement
  client » qui porte **`remise_apres_vente_ref`** = gérant, administrateur —
  **une REPRISE (sans ce champ) reste à l'administrateur PRINCIPAL seul,
  rien n'a changé pour elle**. Sans ce script, l'écran laisserait passer un
  geste que la base refuserait encore, et tout le lot resterait coincé.
  **Collé par Timo le 29/10/2026 (`true | true | true`).** Banc
  `tester-argent` (`scripts/tester-argent-sql.sh`, +9), éprouvé en retirant
  les deux clauses (régression confirmée, `f|f|t`). Banc
  `verifier-cloisonnement` (+13, dont le COUPLE, le modèle WhatsApp, la
  ligne privée, l'écran RENDU par lecture de source), éprouvé en neutralisant
  le plafond et le câblage de `core.js` (deux régressions confirmées). Banc
  `verifier-whatsapp` (+4, trois comptages RETOURNÉS : cinquante-sept
  modèles, les modèles à ligne, les dix-sept modèles privés).

### 🏷 LA REMISE PONCTUELLE AUTORISÉE À DISTANCE (29/10/2026, « A a », « 1 tout admin »)
- Timo : « donner la possibilité ponctuelle à un gérant ou vendeur d'appliquer
  une remise à un client ». Règle pure **`lib/autorisationRemise.js`**.
- À l'encaissement (💰 Ventes), au-delà de la limite (générale OU d'un article),
  plus de refus net : « 📨 Demander l'autorisation », **motif obligatoire**. La
  demande se range sur SA boutique dans **`demandes_remise`** — ⚠ JAMAIS dans
  `demandes` (une vingtaine d'endroits y lisent des ravitaillements). **Tout
  administrateur** de l'espace est prévenu (liste B, `infosDepuisDiff` § 1 bis)
  et décide en haut de 💰 Ventes (« 🏷 Remises à autoriser », `data-remises-a-autoriser`,
  `boutiquesVisibles` — le mur) : ✅ accorde (l'accord va dans
  **`remises_autorisees`**, champ que SEUL un administrateur écrit — la base le
  garde depuis toujours) ou ✖ refuse (motif). Le demandeur est prévenu et suit
  dans « 🏷 Mes demandes de remise » (🛒 remet le panier accordé, ✕ annule).
- **L'accord vaut pour CE panier** (`panierNormalise` : articles, quantités,
  prix, remises de ligne), **CE %**, **CE client** (8 derniers chiffres), **une
  seule fois** (`autorisationPour` refuse un accord déjà cité par une vente).
  La vente porte `remise_autorisee` (qui, quand, motif), la demande passe
  « utilisée ». Ligne + générale reste refusé, même accordé. Une réservation
  prépayée consomme aussi l'accord.
- ⚠ LE COUPLE : **`securite-44`** — `remise_autorisee_par_admin` (même panier
  par `panier_normalise`, même %, même client, une vente) ouvre la limite dans
  `ventes_regles_roles` (reprend securite-43 en entier) ; `boutiques_regles_roles`
  (reprend securite-26 en entier) laisse écrire `demandes_remise` comme
  `demandes`. Bancs SQL `tester-argent` (+9) et `tester-devis-chantiers` (+6),
  éprouvés (porte retirée, une seule fois retirée, demande refusée) ;
  `verifier-cloisonnement` (+10, deux RETOURNÉS) et Chromium `verifier-ecran-achat-chantier` (+1 joué, un RETOURNÉ), éprouvés. Chapitres 5 et 23.
  **Collé par Timo le 29/10/2026 (`true | true | true | true`).**

### 💳 LA CARTE DE FIDÉLITÉ À CODE-BARRES (29/10/2026, « B code barre, C remise sur la fiche, D hors limite, E les deux, F le principal », « 2 oui », « 3 non »)
- Timo : « une carte de fidélité… on scanne et le client a une réduction ».
  Règle pure **`lib/carteFidelite.js`**, gestes **`components/carteFidelite.js`**,
  impression `imprimerCarteFidelite` (lib/impression.js : 85,6 × 54 mm, logo,
  nom + prénom, « Remise de X % », Code128 avec sa zone de silence, numéro en
  clair).
- **La carte vit sur la FICHE du client** : `fidelite = { numero, pct, le, par,
  active }` ; une carte remplacée ou retirée part dans `fidelite_passees` (morte,
  le scan le DIT). Numéro ~~FID-000001 = le plus grand + 1~~ (RETOURNÉ, tiré au hasard — voir plus bas). Remise : plus de 0, **50 % au plus**.
- **« F » et « 3 non »** : l'administrateur **PRINCIPAL seul** crée, change le %,
  remplace (carte perdue : nouveau numéro, même remise), retire, imprime —
  👥 Utilisateurs → ⋯ Gérer → **💳 Carte de fidélité** (client), et 📋 Clients
  (bouton rond 💳). **Le vendeur REMET la carte, il ne l'imprime pas.**
  **« E »** : un client de comptoir sans compte reçoit une fiche **FERMÉE**
  (`sans_acces`, `fabriquerCompteClient`) — il est enregistré, jamais connecté ;
  sans numéro, pas de carte.
  **La carte IMPRIMÉE** (le même jour, capture Timo : « écrire juste : Remise
  sur vos achats… numéro FID : le masquer… un code aléatoire… le verso… au
  recto, fond plus bleu vers la droite ») : **le pourcentage ne s'écrit PAS**
  (il peut changer), le texte en clair sous le code-barres est MASQUÉ
  (`numeroMasque` : « FID-••••••••60 », le code-barres porte le numéro entier —
  il se scanne, il ne se tape plus), le numéro d'une carte NEUVE est **tiré au
  hasard** (FID- + dix chiffres, jamais un 0 en tête, jamais un déjà donné,
  cartes passées comprises — `prochainNumeroCarte`, plus « le plus grand + 1 ») ;
  FID-000001 d'avant reste valable. Recto : dégradé blanc → bleu vers la droite ;
  **verso** : logo, « Les bâtiments modernes et intelligents », les activités
  (`ACTIVITES_CARTE`), www.bmitogo.com. Les écrans du principal et le bandeau de
  💰 Ventes gardent le numéro entier. Rien à coller (securite-45 compare le
  numéro). ⭐ Fidèles : option **« 💳 Porteurs de carte »**
  (même sans achat ici) ; sous le nom « 💳 FID-… · X % ».
- **Le scan** (💰 Ventes, la case 🔍 Code-barres, `estCodeCarte`) : cherché dans
  l'espace REGARDÉ (`utilisateursDeLEspace`, le mur) ; client, numéro, prénom
  remplis ; la remise en % posée ; bandeau `data-carte-vente` (« vérifiez que
  c'est bien le client »), ✕ la retire. **« D »** : elle passe AU-DELÀ de la
  limite, sans accord. **« 2 oui »** : FIXE — case Remise grisée, aucune remise
  d'article (`critiqueRemiseCarte`, revérifiée à l'encaissement sur la fiche
  FRAÎCHE). La vente porte `carte_fidelite` (numéro, %, compte) et le compte du
  porteur (`client_user_id`).
- ⚠ LE COUPLE : **`securite-45`** — déclencheur À PART `users_regles_fidelite`
  (avant insertion ou mise à jour : `fidelite` / `fidelite_passees` = le
  principal seul, création de fiche comprise) ; `remise_de_la_carte` (carte
  ACTIVE, SON % exact, sans remise d'article) ouvre la limite dans
  `ventes_regles_roles` (reprend securite-44 en entier). Bancs : `tester-argent`
  (+10), `verifier-cloisonnement` (+9, la carte IMPRIMÉE ; cinq RETOURNÉS),
  Chromium `verifier-ecran-achat-chantier` (+1, le scan joué), éprouvés.
  Chapitres 2, 3, 5. **Collé par Timo le 29/10/2026 (`true | true | true | true`).**
- **🏷 LA REMISE COMMUNE DE LA CARTE** (29/10/2026, « Régler dans paramètres 3 %
  pour tous les clients… et d'une manière individuelle, on peut modifier pour
  chacun » → « A a, B oui ») : ⚙ Paramètres → 🗂 Catalogue & devis → « 💳 Remise
  de la carte de fidélité (%) », **le principal seul** (revérifié DANS le geste),
  `fidelite_pct_commun` écrit sur toutes les boutiques, **3 % d'office**
  (`PCT_CARTE_DEFAUT`, `pctCommunCarte`), 50 % au plus (« B oui »). Une carte
  la SUIT, sauf `a_lui: true` qui garde SON `pct` (`pctDeLaCarte`,
  `carteEffective`, `libellePctCarte` : « 3 % (commune) » / « 7 % (à lui) »).
  **« A a »** : les cartes d'AVANT (sans `a_lui`, FID-000001 compris) suivent la
  remise commune. Une carte neuve naît commune, sans chiffre tapé ; « ✏️ Changer
  la remise » → « 🏷 Suivre la remise commune » / « ✏️ Une remise à lui » ;
  remplacer garde le mode. Le scan et l'encaissement lisent la carte EFFECTIVE ;
  la vente garde le % appliqué. ⚠ LE COUPLE : **`securite-46`** ne remplace que
  `remise_de_la_carte` (et ajoute `pct_commun_carte(nom)`, lue sur la boutique
  de la vente, 3 % d'office) — sans lui, une carte commune est refusée par la
  base. Bancs `tester-argent` (+5, éprouvé : sans le script il tombe),
  `verifier-cloisonnement` (+2, éprouvé), Chromium `verifier-ecran-achat-chantier`
  (RETOURNÉ : la carte d'avant joue la remise commune réglée à 10 %).
  Chapitres 2, 3, 5, 23. **Collé par Timo le 29/10/2026 (`true | true | true`).**
- **🖼 LES PHOTOS DE FOND DE LA CARTE** (30/10/2026, deux images de Timo : « cette
  image pour en faire le fond de la carte sur le verso » ; « celle-ci en recto mais
  la flouter un peu légèrement pour une meilleure visibilité des informations ») :
  `public/carte-fidelite-recto.jpg` (FLOUTÉE dans le fichier, voilée de blanc par un
  dégradé CSS plus clair à gauche où sont le nom et la remise) et
  `public/carte-fidelite-verso.jpg` (logo, devise et activités dans la partie
  BLANCHE, à droite de la vague) — `FOND_CARTE_RECTO` / `FOND_CARTE_VERSO`
  (impression.js), ~50 et ~80 Ko. ⚠ Le code-barres garde son cadre BLANC plein (il
  doit se scanner). Le dégradé bleu du recto est RETIRÉ. Pour changer une photo : un
  NOUVEAU fichier JPEG d'environ 1000 px de large, sous le même nom. Rien à coller.
  Banc (le contrôle de la carte imprimée RETOURNÉ : les deux photos, le cadre blanc,
  les fichiers < 150 Ko). Chapitre 3 à jour.
- **🖨 LE PDF DE LA CARTE SORTAIT SANS RECTO NI PHOTOS** (capture Timo, 01/11/2026,
  « En pdf et en aperçu… » — PDF fait depuis son téléphone Android : une A4, le
  verso seul, sans fond ; réparé sans attendre, dit à Timo). Deux défauts, deux
  chemins de `PrintHost` (ui.jsx) : **🖨 Imprimer** partait 50 ms après l'ouverture,
  avant les photos de fond (un fond CSS ne retient pas la page) — `attendreImages`
  / `adressesImages` attendent chaque image, balise ou fond, 8 s au plus ; **📤
  Partager** serrait recto ET verso sur une seule petite page — `cadreContenu`
  comptait le séparateur `.saut-page` (0 px de haut, toute la largeur) et
  `pdfDeLApercu` ignorait les sauts de page voulus (il coupe maintenant à chaque
  `.saut-page`). ⚠ Le recto absent de SON PDF n'a pas pu être reproduit hors d'un
  téléphone Android (Chrome de bureau sort bien deux pages) : sur téléphone,
  « 📤 Partager » est le chemin sûr (le PDF est fabriqué par l'application, au
  format de la carte). `imprimerCarteFidelite(compte, { rendre })` rend le HTML
  (banc). Rien à coller. Banc `verifier-partage` (+3 : deux pages 85,6 × 54, les
  photos dedans, l'impression qui attend des photos servies en 1,5 s), éprouvé
  (les deux défauts remis : deux tombent) ; un contrôle RETOURNÉ dans
  `verifier-whatsapp` (trois documents qui se rendent). Aucun chapitre concerné.

### 🆕 UN NOUVEAU PROSPECT OU CLIENT : L'ENCADREMENT EST PRÉVENU PAR WHATSAPP (15/11/2026, « A a, B a, C b, D l'assistant envoie déjà un message, texte ok »)
- Timo : « à chaque prospect créé ou nouveau client créé, envoyer un message WhatsApp au chef d'équipe, au responsable commercial et aux administrateurs ». Modèle **`nouveau_contact`** (UTILITY, fr, 6 trous dans l'ordre : destinataire, « prospect » / « client », nom, numéro, qui l'a enregistré, détail — `TEXTE_NOUVEAU_CONTACT`, **le texte accepté par Timo** ; `envoiNouveauContact`, lib/whatsappModeles.js ; un trou vide = « non renseigné » / « non précisé »).
- Règle pure **`lib/nouveauContact.js`** : **« A a »** le chef ⭐ de CELUI QUI ENREGISTRE (`idsChefDe`, son parrain) — pas tous les chefs ; le responsable commercial ; **« B a »** tous les administrateurs de l'espace. Jamais l'auteur, un compte désactivé, bloqué, sans numéro ; un même numéro une fois. `contactDepuisRef` relit les mots sur la fiche (prospect : projet + localisation ; client : « compte client créé » / « prospect converti en client ») — l'envoi ET le détail privé y passent.
- **« C b »** : envoyé par `envoyerAvisNouveauContact` (calculs.js) depuis 🧲 Prospects (➕ nouveau prospect, ✅ Convertir quand un compte est CRÉÉ) et 🙋 Créer un client (compte créé) — **nulle part ailleurs** (ni 👥 Utilisateurs, ni le devis, ni 🏠 Clients installés, ni une fiche fermée qu'on ouvre, ni un prospect rattaché à un compte existant). **« D »** : un prospect posé par l'assistant WhatsApp n'envoie rien. 🙋 Créer un client avec la case « Prospect » : UN avis (client).
- Sans question ni repli (`sansRepli`), après l'enregistrement ; **jamais en formation** (l'espace de la FICHE) ; pas de réseau → gardé 24 h et repart seul (`signalerEnvoiImpossible`, règle du 07/11) ; un refus de WhatsApp (modèle pas encore approuvé) ne dérange personne. Ligne **PRIVÉE** dans 📲 WhatsApp (`contact_type`, `contact_id`, `contact_pour_id`, recomposée par `texteLignePrivee`). ~4 F par destinataire. Le message 💬 « nouveau client » aux administrateurs reste.
- **À créer par Timo chez YCloud** (utility, fr, le texte exact). Rien à coller. Banc 88 (`verifier-whatsapp`, +10, la vraie chaîne jouée), éprouvé (tous les chefs prévenus : trois tombent ; mur de la formation retiré : un tombe — ⚠ le contrôle du mur joue une AUTRE fiche, sinon le filet anti-doublon le faisait passer sans rien prouver) ; trois contrôles RETOURNÉS (soixante-cinq modèles, modèles à ligne, vingt privés). Chapitres 3 et 4.

### 🛒 « VENDEUR DESTINATAIRE » : TOUTE PERSONNE QUI ENCAISSE AU COMPTOIR (15/11/2026)
- Capture Timo (🛒 Nouvelle commande, la liste vide) : « actuellement pour les boutiques, c'est les gérants qui vendent… afficher toute personne capable d'encaisser une vente au comptoir (vendeur, gérant, administrateur) ». UNE règle, `destinatairesCommande(db, boutique)` / `ROLES_ENCAISSENT_COMPTOIR` (lib/espace.js) : les vendeurs et gérants de CETTE boutique, puis les administrateurs de son espace ; jamais un compte désactivé ou bloqué. Lue par l'écran (chaque nom avec son rôle, « — N'importe qui à la boutique — » d'office ; plus de lecture brute de `db.users` dans Commandes.jsx) ET par la notification (la personne visée + le gérant). 📥 Commandes reçues n'a pas bougé (l'administrateur voit tout ; les autres, les commandes sans destinataire ou à leur nom). Rien à coller. Bancs `verifier-cloisonnement` (+2, un RETOURNÉ — 0 lecture brute), `tester-notifications` (+1), éprouvés. Chapitre 5.

### 🧲 SUIVRE LES COMMERCIAUX QUI PROSPECTENT (15/11/2026, « Lance 1, 2 et 3 »)
- Timo : « un responsable a-t-il tout ce qu'il faut pour suivre son équipe sur le terrain ?… je parle des commerciaux qui prospectent » → six manques dits, trois lancés. Règle pure **`lib/activiteProspection.js`** (sans import, rien d'écrit ; elle reçoit des listes DÉJÀ filtrées par l'espace regardé).
- **« 1 »** 🧲 Prospects : la colonne « Commercial » pour tous ceux qui voient toute l'équipe (`voitTout` : administrateur, resp. commercial, chef d'équipe ⭐ — avant, l'administrateur seul). **« 2 » et « 3 »** : liste **« 👥 Commercial »** à droite de « 📊 Tableau de bord commercial » (`data-filtre-commercial`, dès deux noms ; « Tous » à chaque ouverture, rien de mémorisé) — elle filtre la liste, les quatre cases, les dormants / archivés / acquis et les « comptes avec devis » (par l'auteur du devis) ; le titre nomme le commercial. Prop `commercialInitial` pour le banc seul.
- 👑 Mon équipe : tableau **« 🧲 Prospection — ce mois / cette année / depuis le début »** (`data-activite-prospection`, `activitesDeLEquipe`) : par personne, sur la période — prospects enregistrés (date de la fiche), contacts notés (« Je l'ai contacté », `contacts[].par`), visites FAITES où elle participait (📅 Rendez-vous), devis établis (`par_id`, sinon le nom), clients gagnés (`date_conversion`) — et AUJOURD'HUI : prospects actifs, 🔔 à relancer, 💤 dormants. Lignes : commerciaux et resp. commerciaux, plus toute personne qui a un prospect ou une activité.
- ⚠ Limites dites à Timo : un contact n'est compté que si le commercial appuie sur « Je l'ai contacté » (20 gardés par prospect) ; une relance WhatsApp seule n'est pas un contact noté. Les points « 4 », « 5 », « 6 » : construits le même jour (§ suivant). Rien à coller. Banc `verifier-cloisonnement` (+8, les deux écrans RENDUS), éprouvé (colonne remise à l'administrateur seul, filtre retiré : deux tombent). Chapitres 4 et 16, guide commercial.

### 🧲 LE DEVIS D'UN PROSPECT RESTE À SON COMMERCIAL (15/11/2026, « Les trois, lance »)
- Timo : « si depuis prospect, le responsable commercial envoie le devis, il reste toujours au nom du commercial qui a enregistré ? » — non : la commission d'une vente va à celui dont le DEVIS porte le nom, « 👥 Devis établi pour » restait sur « Moi », et le resp. commercial n'avait même pas 🔆 sur le prospect d'un autre. Règle pure **`lib/commercialDuProspect.js`** (sans import ; listes déjà filtrées par l'espace regardé).
- **« 1 »** 🔆 Préparer le devis (🧲 Prospects) : le commercial de la fiche, l'administrateur, et **le resp. commercial pour un commercial de SON équipe** (`peutPreparerDevisDuProspect` : le compte du commercial — `compteDuCommercial`, jamais un client, jamais entre deux homonymes — doit être dans ses `auteursPossibles`, ses filleuls) ; bouton ET geste. ✅ Convertir et les autres gestes restent au commercial rattaché et à l'administrateur.
- **« 2 »** : préparé par un autre que le commercial, le devis part avec `auteur_propose` (`auteurProposePourProspect`) → la case « Devis établi pour » du volet est posée sur lui (`useEnvoiDevis`, modifiable) ; la confirmation le dit.
- **« 3 »** : à l'ENVOI et à l'IMPRESSION d'un devis neuf (`verifierProspectDUnAutre`, Partages.jsx, AVANT la création du compte) : le numéro du client est celui d'un prospect (pas archivé, espace du devis, 8 derniers chiffres) dont le commercial n'est pas l'auteur du devis (`prospectDUnAutre`) → qui peut établir pour autrui et a ce commercial dans sa liste choisit « Envoyer au nom de KOFFI » / « Garder au nom de … » (`uChoix`, l'auteur choisi passe à `preparerLeDevis(…, auteurForce)`) ; les autres confirment ou annulent. Pas de question pour une correction (auteur fixé), le brouillon d'un autre, une demande de l'assistant non prise. ⚠ **Pas couverts, dits à Timo** : « Enregistrer un brouillon », l'envoi depuis 📝 Mes brouillons, « Convertir en vente », et une vente au comptoir faite sans devis. Jamais un blocage. Rien à coller.
- Banc `verifier-cloisonnement` (+6, 3124 ; un RETOURNÉ — la ligne `devisEtabliPour`), éprouvé (resp. ouvert à tous, question sautée, auteur non comparé : chacun tombe). Chapitres 4 et 11, guide commercial.

### 📱 LE NUMÉRO CENTRAL DES SALAIRES (06/12/2026, « 1 »)
- Timo : un numéro central pour notifier les salaires aux employés, un autre pour les boutiques → **« 1 »** : le numéro central ne sert qu'aux messages CONFIDENTIELS entre BMI et un employé (`MODELES_NUMERO_CENTRAL`, lib/whatsappModeles.js : `virement_salaire`, `virement_salaire_credit`, `avancement_employe`, `rappel_confirmation_salaire`) ; **les clients et les boutiques gardent le numéro BMI** (aucun numéro par boutique). Raison : le téléphone BMI est partagé, la copie d'un message de salaire s'y lit (05/10/2026) ; le numéro central est réservé à l'application, jamais installé sur un téléphone.
- `configYCloud(modele)` (api/_ycloud.js) choisit l'expéditeur (`expediteurPourModele`) d'après le modèle ; **variable Vercel `WHATSAPP_NUMERO_CENTRAL`** (serveur, jamais VITE_). **Pas réglée → ces messages partent du numéro BMI comme avant.** Branché : `api/whatsapp.js` (salaires envoyés par l'application) et la relance de 7 h. Un NOUVEAU modèle confidentiel RH s'ajoute à `MODELES_NUMERO_CENTRAL`.
- ⚠ Un message écrit PAR un employé AU numéro central est écarté par `api/whatsapp-entrant.js` (comparaison avec `whatsappInboundMessage.to`, forme NON vérifiée sur un vrai paquet YCloud) : si la forme est autre, l'assistant pourrait lui répondre — à regarder au premier vrai test. ⚠ Les modèles approuvés se partagent-ils entre numéros d'un même WABA ? Non vérifié (à voir chez YCloud). À faire par Timo : la SIM, le raccordement chez YCloud / Meta, puis poser la variable. Rien à coller dans Supabase. Banc `verifier-whatsapp` 87 (+7), éprouvé (nom du modèle plus passé : il tombe). Aucun chapitre concerné.

### 🔒 LE PRIX SOUS LE STOCK, LA DETTE PROTÉGÉE, LA VENTE FIGÉE (16/11/2026, « 1, 2 et 3 »)
- Image d'un prompt d'audit envoyée par Timo (« toutes les données reçues depuis le frontend sont contrôlées côté backend : prix, rôles, identifiants ») → audit : rôles et identifiants bien tenus par le serveur (mot de passe vérifié par lui, rôle posé dans le laissez-passer, les 12 fonctions exigent le jeton ou un secret) ; **cinq trous dits**, trois lancés.
- **1. Le prix unitaire** : la case « Prix unitaire (F) » de 💰 Ventes, des proformas et de 🛒 Nouvelle commande se tapait librement — la limite de remise se contournait en tapant un prix plus bas, ni l'écran ni la base ne comparaient au stock. Règle pure dans **`lib/panier.js`** (`peutVendreSousLePrix` = administrateur, `lignesSousLePrix`, `motifPrixSousLeStock`, `refusPrixSousLeStock`) : hors administrateur, une ligne LIÉE au stock (ni hors boutique, ni `deja_sorti`, article à prix > 0) ne passe pas sous `prix_vente` ; plus cher reste libre ; pour baisser → la case Remise (limite, autorisation). 💰 Ventes (`refusPrix`, six appels : ajout au panier, trois gestes de proforma, achat chantier, encaissement — jamais pour `origineDevis` / `origineCommande` / `origineTravaux` / une remise accordée ; une proforma reprise ou modifiée tolère SES lignes, `lignesDeLaProforma`) ; 🛒 Nouvelle commande (ajout et envoi).
- **2. La dette** et **3. la vente encaissée** : rien à l'écran (aucun geste ne les réécrivait — le banc l'exige : aucun `{ ...v, articles|paiement|… }` dans src).
- ⚠ LE COUPLE : **`securite-53`** — CINQ déclencheurs NOUVEAUX, à part (aucune fonction existante remplacée) : `produits_memoire_prix` (la base pose elle-même `prix_vente_avant` / `prix_change_le` quand le prix change, et les garde 7 jours — une vente faite HORS CONNEXION à l'ancien prix ne reste pas coincée ; personne ne les écrit à la main) ; `ventes_regles_prix_gel` (création : `ligne_sous_le_prix` contre `prix_plancher`, exemptions `reservation_id`, `commande_id` EXISTANTE, `travaux_id` EXISTANT, `caisse` ≠ boutique (devis), `remise_autorisee_par_admin`, lignes de la `proforma_id` ; ensuite : articles, paiement, remise, remise_pct, rabais, frais, boutique, caisse, date, par, commercial, responsable FIGÉS hors administrateur) ; `proformas_regles_prix` et `commandes_regles_prix` (une commande `origine_devis` garde les prix du devis ; une ligne déjà à ce prix avant reste permise) ; `dettes_regles_argent` (versements inscrits intacts — `ln @> la` —, « payé » ne baisse pas et ne monte qu'avec sa ligne, montant figé sauf remise après-vente du gérant et pose seule corrigée avant tout versement ; l'administrateur passe — la reprise est au principal).
- ⚠ **Un NOUVEAU geste qui réécrit un champ figé d'une vente, le montant d'une dette, ou « payé » sans ligne de versement serait refusé par la base** (lot coincé) : il passe par l'administrateur ou ajoute son exception au script. ⚠ **Coller securite-53 APRÈS que les appareils ont pris la 2.101.755** (un appareil resté sur l'ancienne version laisserait taper un prix bas que la base refuserait). **Collé par Timo le 16/11/2026 (`true | true | true | true | true`)** — le jour même de l'envoi : un appareil encore sur l'ancienne version qui vend sous le prix verrait son lot refusé (bande rouge, « 🗑 Abandonner ce geste refusé »).
- ⚠ Limites dites à Timo : les prix d'un DEVIS ne sont pas comparés au stock (non demandé) ; `caisse` et `reservation_id` ouvrent l'exception sans vérification d'existence ; les points 4 (vente au nom d'un autre — `par` n'est figé qu'APRÈS la création) et 5 (notification par un compte client) ne sont pas faits. **Défaut trouvé, PAS réparé** : un client qui accepte un devis de pose seule CORRIGÉ réécrit la dette depuis son téléphone (`accepterDevisCorrige`), ce que `client-2` refuse — son lot resterait coincé (proposé à Timo).
- **Le devis de pose seule CORRIGÉ accepté par le client — RÉPARÉ le 16/11/2026 (2.101.756, « Réparé le défaut trouvé »)** : `accepterDevisCorrige` n'écrit plus NI la dette NI les frais du chantier (le client re-signe, rien d'autre) ; `suitesDevisCorriges(db, chantiers)` (lib/modifDevis.js) les aligne sur le nouveau montant depuis l'appareil d'un ADMINISTRATEUR, à son ouverture (effet dans App.jsx, `chantiersDeMonEspace` — le mur), UNE fois (marque `devis_corrige_applique` sur le chantier = date de l'accord + total ; un frais corrigé ensuite à la main n'est pas écrasé). ⚠ Entre l'accord du client et l'ouverture d'un administrateur, la dette garde l'ancien montant (📋 Dettes, l'espace du client). La file d'un client déjà coincé est nettoyée (`suitesRefuseesAuClient`, lib/abandonLot.js, appelée par sync.js : le lot reconnu à son message « Le client ACCEPTE le devis corrigé » perd sa dette et son chantier, les deux tables sont relues). Rien à coller. Banc `verifier-cloisonnement` (+2, 3139 ; un RETOURNÉ), éprouvé (marque retirée : il tombe). Chapitre 13.
- Bancs : `tester-argent` (+40, 364 ; un RETOURNÉ — un versement vient avec sa ligne), `verifier-cloisonnement` (+13, 3137 ; deux RETOURNÉS — l'import de lib/panier) ; éprouvés (cinq fautes : tout le monde sous le prix, encaissement sans contrôle, base sans prix, sans gel, sans dette). Chapitres 5, 7, 13.

### 🔒 UNE VENTE SE CRÉE À SON NOM, ET UN CLIENT NE NOTIFIE QUE CE QU'IL A LE DROIT (16/11/2026, points 4 et 5 de l'audit, « Lance »)
- **Point 4 — `securite-54`** (`supabase/securite-54-vente-a-son-nom.sql`, déclencheur NOUVEAU `ventes_regles_vendeur_trg`, à la CRÉATION seulement ; rien d'existant n'est touché) : une vente neuve dont le vendeur (`par`) n'est pas le compte connecté est refusée. Comparaison sans majuscules ni espaces, le nom lu sur la fiche par l'identifiant du jeton (le script ne dépend d'aucun autre). **Portes ouvertes, exprès** : l'administrateur et le serveur ; une vente SANS nom de vendeur (personne n'est imité) ; **un vendeur ou gérant actif de LA MÊME boutique** — sur un poste partagé, une vente faite hors connexion par l'un part à la connexion de l'autre (le trou connu du 07/10), la refuser coincerait une vraie vente. ⚠ Donc un collègue de la même boutique peut encore être imité (dit à Timo). ⚠ Une vente d'un ADMINISTRATEUR faite hors connexion puis envoyée sous la session d'un vendeur serait refusée (rare ; « 🗑 Abandonner » la perdrait — dit à Timo). Le commercial (commission) n'est pas concerné ; le vendeur d'une vente qui existe est figé par securite-53. L'écran ne change pas (tous les gestes qui créent une vente inscrivent déjà `profile.nom` : encaissement, réservation livrée, échange). Banc `tester-argent` (+10, 374), éprouvé (règle retirée : quatre tombent). **Collé par Timo le 16/11/2026 (`true`).**
- **Point 5 — les notifications d'un compte client** : règle pure **`lib/notifClient.js`** (sans import), appliquée par `api/notifier.js` (`bornerPourUnClient`, fiches des destinataires RELUES sur la base) à tout appelant dont la fiche dit `role: client` : seuls les envois étiquetés `message:` (il a écrit — 💬 Messages ou un message automatique de son espace) et `commande:` (il a validé un devis) passent ; **le titre est REFAIT par le serveur** avec le vrai nom du compte (« 💬 NOM », « 🛒 Commande à valider — NOM », 🎓 en formation) ; l'écran reste parmi messages / tous_devis / commandes ; **destinataires = personnel actif, non bloqué — jamais un autre client**. Le texte reste le sien (c'est son message), borné à 300. ⚠ Pas vérifié : que le texte corresponde à un message réellement enregistré (la notification part avant la synchronisation), ni l'espace des destinataires (l'application le fait). ⚠ **Une NOUVELLE notification qu'un client doit pouvoir déclencher s'ajoute à `lib/notifClient.js`**, sinon le serveur la jette en silence. Rien à coller. Banc `tester-notifications` (+11, 119, la vraie fonction serveur jouée avec une fausse base), éprouvé (règle ouverte : trois tombent ; branchement retiré : un tombe). Aucun chapitre concerné.

### 📍🎯🔔 LA PROSPECTION : POSITION DU GESTE, OBJECTIF DU MOIS, ALERTE AU RESPONSABLE (15/11/2026, « Ab, Ba, Cb, Da, Ea, Fb, Gc, H 4 jours sans activité et 2 jours de retard, Ib »)
- Suite des points 4, 5, 6 du § précédent. Règles pures dans `lib/activiteProspection.js` (toujours sans import).
- **📍 Position et heure** : `src/position.js` (`positionActuelle`, ne lève jamais, 10 s au plus, rend null) ; **« A b »** à l'enregistrement d'un prospect (`p.saisie`) ET à chaque « 📞 Contacté » (`contact.lieu`, le contact porte désormais `id` et `heure`) ; le geste s'enregistre SANS attendre, la marque est complétée ensuite par `save((e) => …)` (`marqueTerrain` : `{ heure, lat, lng, precision }` ou **« B a »** `{ heure, sans_position: true }` — dit « 📍 position non donnée », jamais un refus). **« C b »** : lu par `voitTout` (administrateur, resp. commercial, chef ⭐) sous la date (`data-saisie-terrain`) et sur les contacts de la ligne dépliée (`data-contacts-prospect` — l'historique des contacts ne s'affichait nulle part avant). Le commercial est PRÉVENU (`PHRASE_POSITION_NOTEE` : formulaire et question du contact). Une seule position au moment du geste, jamais un suivi. ⚠ La position descend avec la fiche sur les appareils qui reçoivent ce prospect : c'est l'écran qui la réserve (dit à Timo). ⚠ Non essayé sur un vrai téléphone.
  **« c » (15/11/2026, Timo : « l'application savait déjà prendre la localisation des maisons des prospects… on reprend des fonctionnalités qui existent » → « c, lance »)** : le point « 📍 Choisir sur la carte » (`p.lat` / `p.lng`) existait ; sans point choisi, l'endroit du geste le REMPLIT (`positionMaisonDepuisGeste`, `position_auto: true`, « 📍 Voir sur la carte (prise à l'enregistrement) ») ; un point choisi à la main n'est jamais remplacé. **Avant de décrire une fonction à Timo, chercher dans le code si elle existe déjà et le lui dire.** Banc +1 (3112), éprouvé. Chapitre 4.
- **🎯 Objectif** : **« D a »** les prospects ENREGISTRÉS dans le mois en cours (`avancementObjectif`) ; **« F b »** commun (`objectif_prospection` sur toutes les boutiques, `objectifCommun`) ou propre à la personne (`objectif_prospection` sur SA fiche, `objectifDe`), 0 = aucun, 500 au plus ; **« E a »** l'administrateur seul (`reglerObjectifCommun`, `reglerObjectifDe`, 👑 Mon équipe, `refuserSaufAdmin` dans le geste). Colonne « Objectif du mois » du tableau 🧲 Prospection (toujours le mois en cours, quelle que soit la période) ; chez le commercial, « 🎯 Mon objectif du mois » dans 🧲 Prospects (`data-mon-objectif`). Rôles : commercial, resp. commercial. ⚠ Aucun déclencheur serveur ne garde le champ de la fiche (dit à Timo). Rien à coller.
- **🔔 Alerte** (tournée de 7 h, `rappelsDuMatin` § 4, qui lit désormais la table `prospects`, corbeille écartée) : **« G c »** un commercial (rôle `commercial`) le jour où il ATTEINT 4 jours sans prospect enregistré ni contact noté (`JOURS_SANS_PROSPECTION`, une fois), et le jour où une relance a 2 jours de retard (`JOURS_RETARD_RELANCE`) ; **« I b »** au resp. commercial, aux administrateurs et à SON chef ⭐ (`idsChefDe`, lib/espace.js — son parrain, s'il est chef) ; notification seule. Le mur : les prospects de l'espace du commercial. ⚠ Un commercial qui n'a jamais rien enregistré n'est jamais signalé (aucune date de départ).
- Banc `verifier-cloisonnement` (+11, les écrans RENDUS, la tournée jouée ; un RETOURNÉ — la ligne du tableau), éprouvé (alerte tous les matins, marques montrées au commercial : deux tombent). Chapitres 4 et 16, guide commercial.

### ⌛ LE RAPPEL D'EXPIRATION D'UNE PROFORMA, AU 13e JOUR (15/11/2026, « Je veux juste un seul message à relancer entre 13ème et 14ème jour »)
- Timo : « informer les clients qui ont demandé un proforma qu'après 15ème jour, le proforma devient caduc et que les prix sont à confirmer » → trois choix proposés → **un seul message, entre le 13e et le 14e jour**. Règle pure **`lib/rappelProforma.js`** (lisible par le serveur), envoyée par la **tournée de 7 h** (`rappelerLesProformas`, api/rappels-du-matin.js, qui lit désormais `proformas`). Modèle **`rappel_proforma_expiration`** (MARKETING, 5 trous : client, numéro, date — « 10/11/2026, modifiée le 13/11/2026 » si modifiée —, montant, fin ; `TEXTE_RAPPEL_PROFORMA`, **le texte proposé le 14/11, accepté par Timo : « Texte ok »**). **Serveur seul.**
- **📎 LE PDF DE LA PROFORMA PART AVEC** (« Texte ok MAIS AUSSI LIER à nouveau le PDF du proforma ») : le modèle a un **EN-TÊTE DOCUMENT** (`entete: "document"`) ; à 7 h personne n'est devant un écran, donc **le serveur fabrique le PDF** — `api/_pdfProforma.js` (`fichierProformaServeur` : LA fabrique `genererProforma` de src/pdf.js, les données de « 🖨️ Réimprimer », LOGO), chargé À LA DEMANDE par la tournée (`import()` : s'il ne se charge pas, seul ce rappel tombe), déposé chez YCloud (`televerserYCloud`), cité par `composantDocument`. Pour cela **src/pdf.js écrit ses imports avec `.js`** (lisible par Node ; ses huit modules n'importent rien). Sans PDF (fabrique ou dépôt en panne) rien ne part ce matin-là, retenté le lendemain. `api/rappels-du-matin.js` a 60 s (vercel.json). ⚠ **Non éprouvé sur le vrai serveur Vercel** (la fabrique tourne sous Node dans le banc, 135 Ko) : le premier vrai rappel le dira (journal Vercel « rappel proforma »). ⚠ Un rejet par Meta APRÈS l'envoi n'a pas de relais en texte (pas de modèle sans PDF).
- Les 15 jours courent depuis la date de la proforma, ou depuis sa dernière MODIFICATION (`debutValiditeProforma`). Le message part le **13e jour**, le **14e rattrape** une tournée manquée (ou un refus de WhatsApp), puis plus rien. **UNE fois par version** : marque `rappel_expiration = { le, pour }` sur la proforma (fiche RELUE avant d'écrire ; `pour` = le jour de départ — une modification rouvre le rappel) et la ligne du fil (`proforma_id` + `proforma_debut`, sans propriétaire). Rien d'écrit avant l'accord de WhatsApp.
- **Ne part pas** : proforma déjà encaissée (une vente porte son `proforma_id`), boutique de formation (`boutiqueEstFormation`), sans numéro, client en 🔕 STOP (`MODELES_COMMERCIAUX` le porte, la tournée l'écarte). Le « nom » = celui tapé sur la proforma (« cher client » sinon).
- 💰 Ventes → 🧾 Proformas : « 🤖 Client prévenu de l'expiration le … » (`phraseRappelProforma`, `data-proforma-rappel`). ⚠ Rien n'est bloqué : une proforma de plus de 15 jours se vend toujours ; aucun avertissement à l'écran à la reprise (proposé, pas demandé). ⚠ Le premier matin, seules les proformas à leur 13e ou 14e jour reçoivent le message.
- **À créer par Timo chez YCloud** (marketing, fr, **en-tête Document**). ~14 F. Rien à coller. Banc 87 (`verifier-whatsapp`, 10), éprouvé ; six contrôles RETOURNÉS (soixante-quatre modèles, serveur seul, modèles à ligne, en-tête document, la liste du STOP, la liste des tables de la tournée). Chapitre 13.

### 🔕 « NE PLUS ENVOYER DE MESSAGES COMMERCIAUX » ET ⚖️ LA PAGE LÉGALE (14/11/2026, « Les deux, lance »)
- Image envoyée par Timo (« 20 choses pour que ton app ne finisse pas au tribunal ») → passée point par point ; deux manques construits : le point 18 (désinscription) et les points 1-2-3 (mentions légales, confidentialité, conditions).
- **🔕 Le STOP** — règle pure **`lib/stopCommercial.js`** (sans import, lue par le serveur). Une LIGNE par numéro dans la table des messages : id `wastop_<8 chiffres>`, canal de la fiche légère (`whatsapp_entete` → elle descend chez tout le personnel, securite-41 la garde déjà : **rien à coller**), **SANS `wa_tel`** (elle n'appartient à aucune conversation : la corbeille d'une conversation ne l'emporte pas, un client qui réécrit ne la remet pas à zéro), sans nom, `actif`, `le`, `par`.
  - **Arrêtés** (`MODELES_COMMERCIAUX`) : `mot_fidelite`, `mot_fidelite_simple`, `relance_devis`, `relance_devis_expiration`, `prise_de_contact`, `accueil_prospect`, `relance_prospect`, `demande_avis`, et la relance de l'assistant. **Continuent** : devis, proforma, accès, reçus, rappels de dette, PV, entretien, installation… (on arrête la publicité, pas le service).
  - **Qui** (`critiqueStopGeste`) : cocher = tout employé qui a 📲 WhatsApp ; **rouvrir = l'administrateur seul**. Deux endroits : 📲 WhatsApp → Infos du contact (bloc « Messages commerciaux », `data-stop-commercial`) et 📋 Clients (bouton rond 🔕 / 🔔, « 🔕 plus de messages commerciaux » sous le numéro ; le mot de fidélité y est refusé AVANT la question).
  - **Trois barrières** : `envoyerModele` (src/whatsapp.js) lit le registre posé par App.jsx (`poserNumerosStop(numerosStop(db.messages))`) AVANT tout, **sans repli** (ouvrir WhatsApp ferait partir ce qu'il a refusé), la fenêtre de l'écran dit `MOTIF_STOP` ; **`api/whatsapp.js` relit la ligne sur la base** (`numeroEnStopSurLaBase`, api/_tables.js, par son id) et répond 409 ; la tournée de 7 h (relance du 8e jour, demande d'avis : `numerosStop(db.messages)`) et `api/_relanceAssistant.js` l'écartent.
  - ⚠ C'est un EMPLOYÉ qui coche : l'application ne reconnaît PAS toute seule un « STOP » écrit par le client (proposé à Timo, pas demandé). ⚠ Aucun déclencheur serveur ne réserve le « rouvrir » à l'administrateur : c'est l'application. ⚠ Un NOUVEAU modèle commercial s'ajoute à `MODELES_COMMERCIAUX`.
  - Banc 86 (`verifier-whatsapp`, 14, la vraie fonction d'envoi jouée), éprouvé (barrière de l'envoi retirée, serveur neutralisé, ligne confondue avec une fiche légère : sept tombent).
- **⚖️ La page « Informations légales et confidentialité »** — les mots dans **`lib/infosLegales.js`** (dix sections : qui édite, qui héberge, ce qu'on garde, pourquoi, combien de temps = LA phrase de lib/conservation.js, les droits, les messages WhatsApp et le STOP, cookies, sécurité, conditions d'utilisation de l'espace), la fenêtre dans `components/InfosLegales.jsx` (`LienInfosLegales`, posée sur la page par un portail — la carte de connexion est floutée). **Lisible sans être connecté** (écran de connexion, sous la version) **et dans 🔒 Mes données**. `api/apparence.js` publie en plus `duree_conservation_ans` (un chiffre de politique) pour qu'un appareil neuf dise la bonne durée.
  - ⚠ Elle NOMME les prestataires (Vercel, Supabase, Meta / YCloud) mais **n'écrit pas « hors du Togo »** ni que l'assistant fait lire les messages par un service d'IA (décision du 24/09) — dit à Timo, un mot de lui l'ajoute. ⚠ Une phrase qui devient fausse se corrige dans `lib/infosLegales.js`. ⚠ Je ne suis pas juriste : texte à faire relire par son conseil (dit).
  - Banc `verifier-cloisonnement` (+6, la page RENDUE), éprouvé (durée recopiée : il tombe). Regardé dans Chromium (PC, téléphone).
- Chapitres 1, 3, 20, 21 à jour.

### 🔒 L'AVIS DE SÉCURITÉ EXTÉRIEUR (11/11/2026, avis ChatGPT relu par Timo → « lance 6 et 5, donne les requêtes pour 4 et 1 »)
- **« 6 »** : `api/whatsapp-media.js` ne va chercher un fichier reçu QUE sur `api.ycloud.com` en https (`lienMediaPermis`, `HOTES_MEDIA` — la documentation YCloud, vérifiée) : notre clé YCloud ne part jamais chez un autre site. La taille (25 Mo) se mesure PENDANT la lecture (`lireAvecLimite` : annonce trop grosse refusée sans lire, lecture coupée dès le dépassement). Banc `verifier-whatsapp` 83 (3), éprouvé.
- **« 5 »** : la bibliothèque Excel passe de 0.18.5 (npm, failles connues) à **0.20.3, prise sur cdn.sheetjs.com** (l'éditeur ne publie plus sur npm ; hôte ajouté à l'environnement). ⚠ Une mise à jour future se prend AU MÊME ENDROIT, jamais `npm install xlsx` (qui remettrait la 0.18). Banc `verifier-cloisonnement` (+1), éprouvé.
- **« 4 » et « 1 »** : requêtes de LECTURE données à Timo (anciens mots de passe ; règles de la base et lignes sans espace). **« 4 » : réponse de Timo le 11/11/2026, « No rows returned » — tous les comptes ont le format fort (sel + PBKDF2), aucun mot de passe en clair ni à l'ancienne : rien à migrer.** Le reste de l'avis (en-têtes, signature du webhook, sauvegardes, Vite) : proposé, pas demandé.
- **« 1 » a trouvé un VRAI trou du mur** (requête collée par Timo : « clients_installes sans espace : 1 », la fiche ALADJI, 🛠 travaux de BMI DEMAKPOE) : `espace_de_ligne` ne rangeait un chantier que par sa VENTE ou sa DETTE — une fiche de travaux non facturée n'a ni l'une ni l'autre, restait sans espace, et une ligne sans espace se voit DES DEUX CÔTÉS. **`supabase/espace-7-travaux.sql`** : sans vente ni dette, la boutique de la fiche, puis sa marque `formation` ; les fiches sans espace sont rangées (horodatage suspendu). Le reste de la fonction recopié de securite-1. Banc `tester-espace-travaux` (12, envoyé EN UN SEUL ENVOI, éprouvé : les deux clauses retirées, sept tombent). **Collé par Timo le 11/11/2026 (`true | true | true`)** : la fiche ALADJI est rangée dans le réel ; effet à la prochaine connexion de chacun.
- Les « règles ouvertes » de la requête sont les PORTES (`connecte_acces_complet`, permissives) : la sécurité est dans les barrières restrictives (mur, client, lecture seule) et les déclencheurs — vérifiées une à une le 11/11/2026. ⚠ Supabase n'affiche que 100 lignes de résultat : une requête de contrôle plus longue se coupe en silence.
- **« 8 » les en-têtes de sécurité** (« Lance les en-têtes de sécurité », 11/11/2026, 2.101.728) : `vercel.json` → `headers` sur tout le site — nosniff, Referrer-Policy, X-Frame-Options SAMEORIGIN + `frame-ancestors 'self'` (un autre site ne peut pas encadrer l'application ; l'impression utilise un cadre de la MÊME page, permis), `base-uri 'self'`, `object-src 'none'`, HSTS 2 ans, Permissions-Policy (micro, position GPS, caméra, empreinte, presse-papiers = notre page seule ; paiement, USB… coupés). ⚠ **Pas de politique de contenu stricte** (default-src / script-src / connect-src) : elle couperait Supabase, les cartes, les polices sans essai en ligne — le banc l'interdit tant que Timo ne l'a pas demandée. Banc `verifier-cloisonnement` (+3), éprouvé (micro coupé : il tombe). Les en-têtes réels ne se lisent qu'en ligne.
- **dompurify** (tiré par jsPDF, « Lance dompurify », 11/11/2026) : 3.4.12 → **3.4.17** par le seul fichier de verrouillage ; l'application n'appelait aucune fonction qui s'en sert (`doc.html` absent). `npm audit --omit=dev` : 0 faille. ⚠ **Jamais `npm audit fix --omit=dev`** : il retire les outils de développement de la machine (bancs et build en panne) — refaire `npm install`. Restent des failles dans les outils de développement seuls (Electron, plus utilisé), rien dans ce qui part chez les utilisateurs.

### 📖 LA CHARTE DES LISTES « FAÇON CARNET » — UNE règle pour tous les écrans (18/11/2026, « au lieu de le faire écran par écran, on ne peut pas écrire une règle pour toute l'app ? » → « Oui, fais les trois couches »)
- Timo a fait refaire quatre écrans un par un (Mon équipe, Tous les devis, Prospects, Dettes) : « lisible comme un livre ». Au lieu de continuer à la main, la façon de faire est écrite UNE fois dans **`components/ListeCarnet.jsx`** (+ `BoutonGeste`, `LigneGestes`, `CarteRepliable`, `NoteDepliable` de ui.jsx). **Toute liste avec des gestes l'emploie** ; on ne la réécrit plus.
- **La charte** : ordinateur = un tableau, première colonne FIGÉE, dernière colonne **« À faire »** = LE geste du moment écrit en toutes lettres + « ▸ Détail » ; un clic déplie la ligne (une seule) : le détail de l'écran, puis TOUS les autres gestes **écrits en mots**, rangés par thème (`GestesDetail`, `LigneGestes` : Client, Argent, Classer…), sans répéter le geste du moment. Téléphone = **une carte par ligne** (`useTelephone`), jamais un tableau qui défile de côté ; UNE seule des deux mises en page est dans la page. **Jamais de bouton rond** (`BoutonRond`, `boutonAction`) dans un écran qui l'emploie. Les statuts sont des pastilles avec leurs nombres, les longues explications vont derrière un ⓘ (`NoteDepliable`), les blocs secondaires dans une `CarteRepliable`.
- **Le composant ne décide d'aucun droit** : les gestes (ce qu'ils font, qui y a droit, les gardes DANS le geste) restent écrits par l'écran ; il ne fait que les ranger. Reprendre un écran ne change ni ses droits ni ses règles — seulement sa présentation.
- **Le banc le garde tout seul** (`verifier-cloisonnement`, section « 📖 LA CHARTE DES LISTES ») : un écran qui emploie `ListeCarnet` n'a plus aucun bouton rond ; la liste **A_REPRENDRE** nomme les écrans qui en portent encore — un NOUVEL écran avec des boutons ronds fait tomber le contrôle, un écran refait doit être RETIRÉ de la liste (le contrôle tombe sinon) ; le banc imprime la liste restante à chaque passage. **Un écran nouveau ou refait se construit avec la charte, sans aperçu préalable à Timo, sauf s'il s'en écarte** (le dire alors). Écrans adoptés : Dettes, 📋 Tous les devis, 🧲 Prospects, 👥 Utilisateurs, 🧾 Commandes (19/11/2026 ; les quatre listes de Commandes — ✅ Valider sur la ligne, ❌ Refuser dans le détail), 🎯 Commerciaux, 🚚 Fournisseurs et 📋 Clients (19/11/2026, « Oui, lance les trois suivants » : « À faire » = ✏️ Modifier / 💵 Régler / WhatsApp, le reste dans « ▸ Détail », une carte par ligne sur téléphone ; chapitres 3, 10, 16 et guide du gérant à jour), puis 🛠 Travaux à crédit, 💵 Salaires et 🏠 Clients installés (19/11/2026, « Oui, lance les trois suivants » : Travaux → « À faire » = 🧾 Facturer, le reste dans « ▸ Détail » et les articles avec 🏷 Remise / ✕ Retirer écrits en mots ; Salaires → « À faire » = 💸 Payer le salaire, TOTAL en `pied` ; Clients installés → « À faire » = le geste du moment `momentDe(c)`, un clic ouvre le dossier ET les gestes dessous, titres de catégorie par `titreGroupe` ; chapitres 15 et 18 à jour) ; le reste à reprendre se lit dans le banc. `ListeCarnet` a gagné deux options : `pied` (lignes de total, ordinateur) et `titreGroupe` (titre posé avant une ligne).
- ⚠ Un test du banc qui lit le TEXTE d'un écran adopté se RETOURNE (dated), il ne se supprime pas ; un nouveau test se retourne en remettant la faute exprès.

---

## 5. Les pièges rencontrés — ne pas y retomber

- **Le build ne vérifie PAS les noms** : une fonction utilisée sans import
  passe le build et donne un ÉCRAN BLANC (2.101.59). `verifier-imports`
  fait partie de chaque envoi ; un script qui ajoute une ligne ajoute
  l'import dans le MÊME geste, et on vérifie.
- **`export { x } from "y"` ne crée PAS de variable locale** : importer ET
  réexporter. Touché deux fois.
- **Aucun hook React après un `return` anticipé** dans `App.jsx`
  (`if (!db) return …`) : écran blanc. Touché deux fois.
- **Un UPSERT n'est pas une création — et PostgreSQL déclenche AVANT INSERT
  même quand la ligne existe.** L'application n'écrit QUE par upsert : toute
  règle « créer = réservé à… » dans une branche INSERT doit d'abord relire
  la ligne (`select data into avant … where id = new.id`) et, si elle
  existe, appliquer les règles de MISE À JOUR. Touché TROIS fois : comptes
  (18/08, roles-1b), puis boutiques / dépenses / ventes / proformas (08/09,
  securite-8 — « demande de ravitaillement ne passe pas », capture Timo).
  Une politique RLS d'INSERT a le même piège (pointage du comptable). **Le
  banc SQL teste chaque règle par UPSERT (`UPS`), pas seulement par UPDATE**
  — le banc par UPDATE seul rassurait sans protéger.
- ⚠⚠ **L'APPAREIL D'UN CLIENT N'ÉCRIT JAMAIS UNE VENTE** (23/10/2026,
  capture Timo, compte KLOMEGAN : « role_client_ne_cree_pas_de_vente » ;
  réparé sans attendre, dit à Timo). La règle de CRÉATION d'une politique RLS
  s'applique aussi à un upsert (`insert … on conflict do update`) — mesuré
  sur base jetable. Or `client-2` refuse toute création de vente à un client :
  la signature du PV dans l'espace client et le rattrapage des commissions
  (App.jsx) écrivaient la vente depuis son téléphone, tout le lot restait
  coincé (PV compris). Le banc SQL ne testait que par UPDATE. Depuis : le PV
  signé n'écrit que le chantier, le rattrapage ne tourne jamais chez un client
  (un compte de BMI débloque à sa prochaine ouverture), et sync.js retire de la
  file d'une session CLIENT toute vente et le mot au parrain du même lot
  (`ventesRefuseesAuClient`, lib/abandonLot.js). Bancs `verifier-cloisonnement`
  (+5) et `tester-client-lecture` (+1, le refus par upsert). Rien à coller.
- **Supabase donne les droits par défaut à `anon` sur toute nouvelle table
  ET toute nouvelle fonction.** `revoke from public` ne suffit pas.
- ⚠⚠ **LA FICHE DES BOUTIQUES N'EST PLUS LISIBLE SANS CONNEXION**
  (05/10/2026, après un avis extérieur sur les `using (true)` ;
  **`securite-35` collé par Timo, `false | false`**). La règle
  `lecture_publique_boutiques` d'août (écran de connexion d'un appareil neuf)
  publiait, depuis, le loyer, le cachet, les numéros Flooz / Mixx et
  l'outillage. L'écran de connexion passe par `api/apparence.js` (habillage
  seul) ; `amorcerBoutiques` est RETIRÉE. **Le site vitrine n'en dépend
  pas** (vérifié dans `site-bmitogo` : vue `catalogue_public` et fonction
  `stock_calcule`). Les 7 autres lectures publiques (`contenu_site`,
  `galerie`, `kits`, `produit_details`, `produit_images`, `realisations`,
  `temoignages`) sont celles du site vitrine : VOULUES. **Les vieux scripts
  qui défont la sécurité** (`rouvrir_acces.sql`, `schema.sql`,
  `corriger-lecture-*.sql`, `durcir_securite.sql`, `reinitialiser_base.sql`…)
  sont rangés dans `supabase/archives/` avec un LISEZ-MOI « NE JAMAIS
  COLLER » ; le banc tombe si l'un revient à la racine ou si un script actif
  rouvre `boutiques` aux visiteurs (éprouvé).
- ⚠⚠ **LA LECTURE NE COMPARE JAMAIS DEUX HORLOGES** (07/10/2026, facture
  0043 de SENA : trois reprises sur le serveur, relues dans Supabase par Timo,
  absentes de son téléphone). Le serveur pose SON heure dans la colonne
  `updated_at` ; `data.updated_at` garde l'heure de l'appareil qui a écrit. La
  lecture comparait la copie locale (alignée sur l'heure du serveur) à
  `data.updated_at` : une version écrite par un appareil dont la montre
  retarde n'était JAMAIS reprise. Règle pure `lib/versionDistante.js` : pas
  de modification locale en attente → la version du serveur l'emporte dès
  qu'elle DIFFÈRE, rangée avec l'heure du serveur (`horodatee`). Une relecture
  complète, une fois par appareil (`CLE_RELECTURE_HORLOGE`), rattrape ce qui
  avait été manqué. Banc (6, éprouvé en remettant l'ancienne comparaison).
- ⚠⚠ **UNE SESSION SÉCURISÉE N'APPARTIENT QU'AU COMPTE CONNECTÉ** (07/10/2026,
  téléphone de TIMO « En ligne » avec une seule vente de 500 F et aucun
  article, pendant que son PC voyait tout). « Se déconnecter » ne fermait
  PAS la session sécurisée (`oublierSession` n'était appelée nulle part), et
  une connexion dont la session échouait laissait celle du compte d'AVANT (un
  client) : le serveur répondait avec les droits de ce client, et le miroir de
  la connexion effaçait tout le reste. Depuis : `sessionEtrangere`
  (lib/verrou.js), `fermerSessionEtrangere` avant toute ouverture et au retour
  (F5, avec une relecture complète), « Se déconnecter » ferme la session
  (sur CET appareil seulement, `scope: "local"`), et le miroir n'efface rien
  sans `sessionDuCompteConnecte`. Banc (6), éprouvé. ⚠ Reste ouvert, dit à
  Timo : des gestes laissés en attente par A partent à la connexion suivante,
  avec la session de B.
- ⚠⚠ **UNE LISTE DE MESSAGES EMPORTE TOUJOURS LES ANCIENS** (07/10/2026,
  capture Timo : ANGELE, « 538 opération(s) n'arrivent pas », « Lot trop
  grand ») : `construirePaiementPrime` écrivait `messages: [nouveaux]` sans
  `...(db.messages || [])` — le save prenait chaque message absent pour un
  EFFACEMENT. Le serveur a refusé le lot (> 200) : rien de perdu chez lui.
  Le défaut datait d'au moins 2.101.187 : un paiement fait quand il y avait
  peu de messages a pu en effacer (requête de vérification donnée à Timo).
  Réparé ; **contrôle GÉNÉRAL** du banc (toute liste `messages: [ … ]` de src
  doit étaler les anciens, il nomme le fichier) ; la file d'un appareil est
  nettoyée par `suppressionsParasitesDePrime` (lib/abandonLot.js, signature
  EXACTE : un lot qui porte le journal d'un paiement de part d'installation
  n'efface jamais un message), appelée par sync.js avant tout envoi, qui
  relit ensuite les messages en entier. ⚠ Elle reconnaît désormais aussi le
  lot par son CHANTIER (une ligne de l'équipe qui passe payée).
- ⚠⚠ **UN VENDEUR OU UN GÉRANT NE POUVAIT PLUS PAYER UNE PART D'INSTALLATION
  DEPUIS LE 18/09** (capture Timo, 07/10/2026 : ANGELE, la base refuse
  « Répartir les frais… réservé à l'administrateur (vous : gerant) ») :
  `construirePaiementPrime` écrivait `retenue_outil` / `montant_verse` sur la
  ligne de l'équipe ; `securite-6` (`equipe_argent_change`) compte toute clé
  qui n'est pas dans sa liste comme de l'ARGENT. La fiche n'écrit plus que
  les champs permis (`sansChampsArgentDuPaiement`, calculs.js) — la retenue
  reste sur la dépense, le message et le registre de l'outillage. La file
  d'un appareil est redressée avant l'envoi (`chantiersARedresserDePrime`,
  lib/abandonLot.js, jamais sur une ligne que le serveur porte déjà). Banc :
  un contrôle compare les clés changées d'un paiement à la liste de
  securite-6 ; éprouvé. **Leçon : une clé de plus sur une ligne gardée par
  une liste blanche du serveur est un refus.** Rien à coller.
- ⚠⚠ **TAPER DANS LA RECHERCHE DE 📲 WHATSAPP DONNAIT UN ÉCRAN BLANC**
  (capture Timo, 07/10/2026 ; défaut introduit le 06/10 en 2.101.462 avec le
  nom des conversations) : `motsDuNumero(c.tel).join(" ")` — `motsDuNumero`
  rend DÉJÀ un texte, `.join` levait à la première lettre. **Et le contrôle du
  banc EXIGEAIT la forme fautive** (il cherchait le texte avec `.join`) :
  RETOURNÉ, et ㊿ REND l'écran avec une recherche tapée (nom, chiffres, mot
  absent ; prop `rechercheInitiale`, pour le banc seul). Éprouvé en remettant
  la faute : quatre contrôles tombent. **Leçon, une fois de plus : un contrôle
  qui lit le TEXTE d'une ligne garantit ce texte, faute comprise — seul le
  RENDU attrape un écran blanc.**
- ⚠⚠ **LA LECTURE DE 20 S NE RETÉLÉCHARGE PLUS CE QU'ELLE A DÉJÀ** (04/11/2026,
  Supabase : « Egress Exceeded » — plus de 5 Go envoyés en octobre, offre
  gratuite, bridage annoncé au 24/11 → « lance »). La marge de prudence de 10 min
  (`MARGE_HORLOGE_MS`, src/sync.js) faisait relire EN ENTIER, toutes les 20 s et
  par chaque appareil ouvert, toute ligne changée dans les 10 dernières minutes.
  Désormais `lireEtiquettes` ne demande que `id,updated_at`, puis `lireParIds`
  télécharge seulement ce que `fautTelecharger` (lib/versionDistante.js) désigne :
  absente, ou version du serveur différente, jamais une ligne en attente d'envoi ;
  au-delà de `SEUIL_LECTURE_DIRECTE` (200) on relit d'un bloc comme avant. La
  marge reste. Rien à coller. Banc (+2), éprouvé. **Toute nouvelle lecture
  périodique passe par l'étiquette d'abord.**
- ⚡ **LA CONNEXION NE REPART PLUS DE ZÉRO** (08/11/2026, « pourquoi la synchronisation
  prend le temps… celle à l'ouverture » → « a+b+c lance »). Avant, chaque connexion
  remettait les curseurs à 1970 (toute la base redemandée et comparée ligne par
  ligne), puis le miroir relisait les identifiants table après table. **« a »** :
  `faitRepartirDeZero` / `signatureCompteSynchro` (lib/versionDistante.js : id, rôle,
  boutique, formation, principal, pouvoirs retirés, actif, bloqué, et
  **`REGLES_LECTURE_SERVEUR`**) — la note (`compteSynchroNote`, db.js) n'est posée
  qu'après un miroir RÉUSSI, effacée avant de repartir de zéro. ⚠⚠ **Un SQL qui
  ÉLARGIT ce qu'un compte peut lire → augmenter `REGLES_LECTURE_SERVEUR` d'un dans
  le même envoi**, sinon les anciennes lignes devenues visibles n'arrivent jamais.
  **« b »** : le miroir lit les listes cinq tables à la fois, TOUT avant d'effacer,
  revérifie la file. **« c »** : `bulkGet` / `bulkPut`. Le miroir reste à chaque
  connexion. Rien à coller. Banc (+5, un RETOURNÉ, le geste « a » éprouvé) ; le vrai
  miroir joué sur une base d'appareil simulée (fake-indexeddb). Chapitre 24.
- **`src/lib/identiteClient.js` ne doit rien importer** (lu par Node aussi).
- **Un banc Chromium écrit sa page AVEC `<meta charset="utf-8">`** : sans
  lui, le « × » d'une expression régulière du bundle est lu en deux
  caractères et la règle échoue dans le navigateur alors qu'elle passe en
  Node (13/09/2026, `lignesDette`). Dans le code, un caractère non ASCII
  d'une expression régulière s'écrit `\u00d7`.
- ⚠⚠ **LE SITE VITRINE LIT NOS TABLES : UNE QUANTITÉ À VIRGULE L'A FAIT
  TOMBER** (20/10/2026, bmitogo.com/boutique « catalogue temporairement
  indisponible »). Deux causes, l'une après l'autre : l'ancienne clé publique
  « anon » désactivée chez Supabase (le site est passé à la clé
  `sb_publishable_…`, autre session, dépôt site-bmitogo) ; puis
  `stock_calcule` (fonction du SITE, migration 0001) lisait chaque quantité en
  ENTIER — une vente de 2,5 et son ajustement de −2,5 faisaient lever toute la
  vue. ⚠ `select count(*) from catalogue_public` PASSAIT (il ne calcule pas
  « disponible ») : un diagnostic doit lire la colonne. Correctif
  `supabase/site-catalogue-1-quantites-decimales.sql` (`nombre_sur`, stock
  arrondi à l'entier inférieur, même signature), banc `tester-catalogue`.
  **Collé par Timo le 20/10/2026 (`true`) : la boutique s'affiche.**
  **Puis « aligne le site sur la règle de l'application »** (le même jour) :
  `supabase/site-catalogue-2-regle-application.sql` — le site ne retire plus
  deux fois une ligne `deja_sorti` (travaux) ou `au_chantier` (sa vente ET son
  ajustement), et compte une vente ancienne sans liste d'articles (`est_vrai`
  = la vérité de JavaScript) ; il garde les commandes payées en ligne. ⚠ LE
  COUPLE : `stockActuel` / `stockDepuisLignes` et `stock_calcule` du site
  disent la même chose — le banc fait calculer les deux sur les mêmes lignes.
  Une règle de stock qui change dans l'application change AUSSI ici.
  **Collé par Timo le 20/10/2026 (`true | true`), la boutique s'affiche.**
  **Toute donnée nouvelle de l'application (une quantité, un champ) passe aussi
  par cette fonction du site.**
  ⚠⚠ **UN SCRIPT À COLLER NE FINIT JAMAIS PAR « rollback; »** : l'éditeur de
  Supabase envoie TOUT le texte en UNE transaction, et le rollback final a
  défait le correctif entier — Timo a vu `true | true` et la fonction n'avait
  jamais changé. Une vérification « avec les droits d'un visiteur »
  (`set local role anon`) se donne dans un message À PART, jamais dans le
  script. Le banc envoie désormais le script EN UN SEUL ENVOI (`psql -c`),
  comme l'éditeur, et refuse tout rollback dedans.
- **La police de base du PDF ne connaît ni « → », ni « − », ni l'espace fine
  de `fmt()`** : devant un caractère inconnu, jsPDF change d'encodage pour
  toute la chaîne et le texte sort en lettres espacées (capture Timo,
  12/09/2026, « Rapport — versements » : « V e r s e m e n t … ! C h e z »,
  « 50/000 F »). Tout texte venu des données passe par `texteSurPdf`
  (src/pdf.js) avant d'être écrit : rapports génériques, relevé. Les accents
  restent.
- ⚠⚠ **`max-w-*` NE COMMANDE RIEN SUR UN CHAMP DE SAISIE** (18/09/2026, Timo,
  deux fois : « réduire la ligne rechercher un outil, trop long », puis
  **« la ligne de recherche est toujours trop longue… rien n'est fait. Ou bien
  tu as fait autre chose que ce que je demande ? »**). `src/index.css` porte,
  depuis longtemps et pour une VRAIE raison (un champ qui débordait d'une
  grille), la règle globale `input, select, textarea { max-width: 100%; }`,
  écrite **APRÈS `@import "tailwindcss"`** — donc plus forte que toute classe
  utilitaire. **DIX `max-w-*` posés sur des champs ne commandaient rien** et
  personne ne s'en était aperçu. Sur un champ, on pose une **LARGEUR**
  (`sm:w-80`, `sm:w-44`…), jamais un plafond. Ne pas retirer la règle globale :
  elle empêche un vrai débordement.
  ⚠ **Et la leçon plus large** : le premier correctif POSAIT la bonne classe,
  et un contrôle du banc vérifiait qu'elle était là. Elle était là. **Un
  contrôle qui lit une CLASSE ne mesure pas un EFFET.** Depuis,
  `npm run verifier-champs` monte le vrai CSS construit dans Chromium et LIT
  LA VALEUR OBTENUE — avec des **témoins** qui prouvent à chaque passage que
  ces pièges existent toujours.
- ⚠⚠ **`transition-*` NE COMMANDE RIEN SUR UN BOUTON** (trouvé le 18/09/2026
  en répondant à Timo : « vérifie si d'autres classes ne commandent rien comme
  celle-là » — la bonne question). Même cause : `src/index.css` donne à CHAQUE
  bouton actif son retour visuel (demande Timo, 20/08/2026) avec
  `button:not(:disabled) { transition: filter 120ms, transform 80ms; }`, une
  **propriété raccourcie écrite hors layer** — elle remet donc à zéro les trois
  longhands que pose une classe Tailwind. **DOUZE `transition-colors` /
  `transition-all` / `transition-transform`, toutes sur des boutons, toutes
  mortes** : elles ont été RETIRÉES (aucun changement à l'écran, c'est bien la
  preuve). Le banc en interdit une treizième, et son témoin le mesure.
  ⚠ **Un témoin doit être INDÉPENDANT de l'application** : le premier se
  servait de `transition-colors`, et le jour où plus personne ne l'écrivait,
  Tailwind cessait de la générer — le témoin ne prouvait plus rien. Il pose
  maintenant sa propre classe.
- **Les TROIS autres règles globales d'`index.css` ont été passées au crible le
  même jour et sont SAINES** — inutile de refaire l'audit : `.grid > * {
  min-width: 0 }` (aucun `min-w-*` n'est enfant DIRECT d'une grille : ils sont
  tous sur un `<table>` dans un cadre qui défile) ; `button:active { transform }`
  (aucun `active:scale-*` écrit) ; `:focus-visible { outline }` (les trois
  `outline-none` sont sur des `<input>`). Et **aucune** classe écrite dans le
  code ne manque du CSS construit (597 jetons vérifiés un par un).
- ⚠⚠ **UN DEVIS CORRIGÉ ET RENVOYÉ EFFAÇAIT LA LIGNE DE 📲 WHATSAPP**
  (capture Timo, 20/10/2026, compte d'un gérant : « 4 opération(s) n'arrivent
  pas… Effacer une conversation WhatsApp : réservé à l'administrateur
  principal » ; réparé sans attendre, dit à Timo). « ✏️ Modifier et
  renvoyer » retirait TOUS les messages portant `devis_id` — depuis le 23/09,
  la ligne « 📲 Envoyé du numéro BMI — Devis… » en porte un. La base
  (securite-36) refuse cet effacement hors du principal : tout le lot restait
  coincé ; chez le principal, la trace disparaissait en silence.
  `messagesApresCorrectionDevis` (lib/whatsappConversations.js) ne retire que
  les messages INTERNES ; la file d'un appareil déjà coincé est nettoyée par
  `suppressionsParasitesDeCorrection` (lib/abandonLot.js : un lot où un devis
  voit `nb_modifications` monter perd ses effacements de messages), appelée par
  sync.js avant l'envoi, qui relit ensuite les messages. **Ne pas « 🗑
  Abandonner » un tel lot** : la correction du devis serait défaite. Rien à
  coller. Banc (+3), éprouvé. **Leçon : un champ ajouté à une ligne WhatsApp
  (`devis_id`) la fait entrer dans tout filtre qui retire « les messages de ce
  devis ».**
- **Un cadre confié à une bibliothèque extérieure (Leaflet) n'a JAMAIS
  d'enfant React** : div auto-fermé, textes dans un frère (carte blanche
  du 02/09, trouvée par mesure après trois correctifs à côté).
- **Une expression régulière trop large casse le JSX en silence** : après
  toute retouche en masse, `npm run build`, et `git checkout --` sans hésiter.
- **Un pouvoir, un bouton, une alerte qui ne commande plus rien se retire**,
  jamais laissé en place.
- **Une écriture refusée par le serveur coince tout le lot** (tout ou rien)
  et doit afficher son motif ; le filet « Abandonner ce geste refusé »
  (admin principal) retire le geste de la file.
- ⚠ **UNE PHRASE DE VÉRIFICATION SQL NE CHERCHE JAMAIS UNE APOSTROPHE**
  (capture Timo, 24/09/2026, `securite-31` : `true | false | true` alors que
  le déclencheur était bien en place). Dans le corps d'une fonction (entre
  `$$`), `l''administrateur` s'écrit avec DEUX apostrophes, et c'est ainsi
  qu'il est rangé dans `pg_proc.prosrc` ; la phrase `like '%l''administrateur…%'`
  cherche, elle, UNE apostrophe — elle ne trouve jamais et répond `false` à
  tort. On cherche un morceau SANS apostrophe (`'%administrateur principal
  (le DG)%'`). **Et le banc SQL LIT désormais la réponse de cette phrase**
  (`tester-argent`, `VERIF31`) au lieu de la présumer : éprouvé en remettant
  la faute, il tombe. Un `true | false | true` qui rassure à tort aurait
  aussi bien pu cacher un vrai défaut.
- **Le banc mesure, il ne présume pas** : bundler le module (esbuild) et
  exercer la vraie fonction plutôt que lire le code ; un contrôle qui rassure
  sans protéger est pire qu'absent.
- ⚠⚠ **UN ARGUMENT OUBLIÉ = ÉCRAN BLANC, ET LE BANC PEUT EXIGER LA FAUTE**
  (capture Timo, 19/09/2026 : un client tape son mot de passe et tombe sur du
  BLANC ; ça durait depuis la 2.101.267). `boutiquesVisibles(db, profile,
  **liste**)` était appelée à DEUX arguments à deux endroits (l'espace client,
  et ⚙ Paramètres sur le dossier d'un employé — celui-là pas encore vu) :
  `undefined.filter(...)` lève au rendu, React ne dessine rien. `npm run
  verifier-imports` ne voit RIEN (le nom existe), `npm run build` non plus.
  ⚠ **Et le contrôle du banc EXIGEAIT la forme fautive** : il cherchait le
  TEXTE `/boutiquesVisibles\(db, profile\)/` et le trouvait — il garantissait
  donc le défaut. **Le pire cas possible.** Depuis : `scripts/_rendu-espace-client.jsx`
  MONTE et REND l'écran du client dans le banc, avec **deux bases** — une
  garnie, et **la vraie base d'un téléphone de client** (les politiques du
  serveur ne lui descendent QUE ses données : ni boutiques, ni produits) ;
  le banc interdit tout appel à deux arguments ; et `boutiquesVisibles` rend
  une liste vide au lieu de lever — **le banc attrape l'oubli, l'utilisateur
  ne le paie pas**. Six contrôles tombent quand on remet la faute.
  **Règle générale : un écran qui PRÉSUME une table est un écran blanc en
  puissance** ; et le seul contrôle qui attrape un écran blanc est celui qui
  REND l'écran.

---

## 6. Ce qui reste ouvert — voir `docs/`

Un fichier par sujet, à lire **quand le sujet revient**. Chacun dit où l'on
s'est arrêté, mot pour mot.

| Sujet | État | Fichier |
|---|---|---|
| Chantiers en attente du feu vert de Timo : **mots de passe clients** (3 voies proposées, pas tranché), **mode superviseur** (cadré, « pas pour le moment »), **corbeille** (faite pour les chantiers ; prospects / articles / ventes possibles) | À sa demande | `docs/etat-chantiers-en-attente.md` |
| **WhatsApp depuis le numéro BMI** — **RACCORDÉ le 19/09/2026** : numéro +228 99 96 84 88 « ● Connected » chez YCloud (coexistence, limite 250 clients/jour). ⚠ **Depuis le 28/09/2026 : WABA 2016129029105220** (raccordement refait après réinstallation de WhatsApp Business ; l'ancien 885440708797061 garde les anciens modèles, à recréer sur le nouveau — `docs/modeles-whatsapp.docx`). ⚠ **Rien n'est construit côté application**, et les **modèles de messages validés par Meta** sont le passage obligé avant tout envoi | Raccordé ; suite à sa demande | `docs/etat-whatsapp-numero-bmi.md` |
| **Doublons** : les 17 points du relevé (A1–A12, B1–B5) sont unifiés, 2.101.64 → 2.101.81 (« lance tout », 08/09/2026) ; le fichier dit où vit chaque règle | Clos | `docs/doublons-2026-09.md` |
| Vague 3 — verrous serveur entre employés | Terminée, tout collé | `docs/etat-vague-3-verrous-serveur.md` |
| Vague 2 — lecture des comptes clients (histoire ESSO close) | Terminée, tout collé | `docs/etat-vague-2-lecture-client.md` |
| Suites de l'audit du 29/08 (graves fermés, hygiène, 3 projets sur la base) | Fermé, ne pas rouvrir | `docs/etat-audit-2026-08.md` |
| Inventaire des verrous (cases cochées par Timo) | Référence | `docs/inventaire-verrous-employes-2026-09.md` |
| Audit complet du 29/08 (22 279 lignes lues) | Référence | `docs/audit-complet-2026-08.md` |
| **Carte du code** : où vit chaque règle, chaque composant, chaque écran. Une ligne par fichier — le SUJET, jamais le fonctionnement. Écrite le 15/09/2026 (« comment essayer de te donner une mémoire ») ; **le banc tombe si un fichier de `src/lib` ou `src/components` n'y figure pas** | À lire EN PREMIER quand on cherche où toucher | `docs/carte-du-code.md` |
| L'ancien CLAUDE.md complet (659 lignes), tel qu'il était avant le rangement du 06/09 — pour retrouver un détail condensé ici | Référence | `docs/CLAUDE-avant-rangement-2026-09-05.md` |
| **Répétition générale en formation** (44 lignes à cocher, deux téléphones, tiroir et dette sur montants ronds ; écrite le 12/09/2026 à la demande de Timo, PDF remis) : à rejouer avant un GO définitif, puis après tout gros chantier | À faire par Timo | `docs/scenario-test-formation.html` |
| **📘 Livret de formation** — **RETIRÉ le 01/10/2026** (décision « 4 oui » : une fois les six guides par poste remis). Sa « ma journée » vit dans chaque guide, relue dans le code ; `scripts/livret-*.mjs`, le script `livret-formation` et `docs/livret-formation.*` sont supprimés. Ne pas le refaire : deux documents sur les mêmes boutons finiraient par se contredire | Retiré | — |
| **📖 MANUEL DE FORMATION OPÉRATIONNEL, par chapitre** (22/09/2026, « Lance le chapitre 1 » — après que Timo a montré le plan de ChatGPT : 25 chapitres par THÈME, **12 rubriques** par chapitre — objectif, qui, accès, procédure, boutons, ce qui se passe derrière, interdépendances, contrôles, erreurs, cas pratiques, exercice, critères — puis un examen pratique par poste). Les MOTS d'un chapitre vivent dans `scripts/manuel/chapitre-NN.mjs`, la mise en page dans `scripts/manuel-formation.mjs` ; `npm run manuel-formation` refait **un Word + un PDF par chapitre** ET le manuel complet, dans `docs/manuel/`. Chaque chapitre se termine par une **fiche de validation** à signer (Acquis / À revoir). ⚠ **Chaque bouton, chaque chiffre vient du CODE** (la leçon du livret). ⚠ Sa liste est corrigée là où elle ne colle pas à l'application : pas de module « achats » (ch. 10 = fournisseurs et entrées), pas de « garage » (ch. 12 = portail et devis sans calcul). ⚠ **« Bien modéliser le document, pour qu'il soit joli »** (Timo, le jour même) : couverture bleue, rubriques numérotées sur bandeau, encadrés À SAVOIR / ATTENTION / RÈGLE DE LA MAISON, étapes numérotées, cas pratiques en cartes — on rend les pages en images et on les REGARDE avant d'envoyer. **Le livret « ma journée par métier » sera ABSORBÉ** (il devient l'examen pratique par poste, à la fin) : deux documents sur les mêmes boutons finiraient par se contredire. Un chapitre à la fois, remis à Timo, validé, puis le suivant. ⚠ **Écrire un chapitre, c'est aussi relire les PHRASES de l'écran** : le chapitre 3 (Clients, 22/09/2026) a trouvé DEUX phrases qui mentaient — 👥 Utilisateurs annonçait un mot de passe client « 4 derniers chiffres + 2 premières lettres » (l'algorithme d'AVANT la 2.98.68 : c'est un mélange de 6 caractères, `motDePasseClient`), et le chapitre 2 l'avait RECOPIÉE ; 🙋 Créer un client écrivait « WhatsApp s'est ouvert » en dur, faux depuis que les accès partent du numéro BMI. Les deux corrigées le jour même (2.101.305), le chapitre 2 aussi. ⚠⚠ **LA NUMÉROTATION EST CELLE DU PLAN DE ChatGPT, retenu par Timo** — 1 Connexion · 2 Utilisateurs · 3 Clients · **4 Prospects** · **5 Ventes et commandes** · 6 Caisse · 7 Dettes · 8 Stocks · 9 Ravitaillement et transferts · 10 Fournisseurs · 11 Dimensionnement solaire · 12 Portail et devis sans calcul · 13 Devis et proformas · 14 Contrats · 15 Chantiers / travaux · 16 Commissions et primes · 17 Dépenses · 18 Salaires · 19 Outillage · 20 Messagerie et WhatsApp · 21 Espace client · 22 Rentabilité / historique · 23 Paramètres · 24 Hors connexion · 25 Incidents. Les renvois « chapitre N » des chapitres écrits suivent CETTE liste. Le 22/09/2026 au soir j'ai annoncé par erreur « chapitre 4 (Ventes) » ; Timo a dit « Lance le chapitre 4 » : le chapitre Ventes et commandes a été écrit et **numéroté 5**, sa vraie place ; Timo : « J'ai dit de lancer le chapitre 4, tu me livres chapitre 5 » → le 4 (Prospects) a été écrit dans la foulée. ⚠ Il a trouvé UNE phrase d'écran fausse de plus : 🧲 Prospects disait « Demandez à l'administrateur d'en créer dans Paramètres » pour les catégories, alors qu'elles se gèrent DANS 🧲 Prospects (cadre « Catégories de prospects ») — corrigée (2.101.306). **On livre le numéro demandé, pas le suivant.** | **Les 25 chapitres sont remis** (le dernier le 01/10/2026). Chapitres 1 à 6 remis le 22/09/2026 (le 6, Caisse et encaissements, écrit d'après Caisse.jsx, lib/cloture.js, lib/versements.js, lib/validationDepenses.js, lib/caissesMobiles.js — aucune phrase d'écran fausse trouvée) ; chapitre 7 (Dettes et paiements) remis le 23/09/2026, d'après Dettes.jsx, lib/reglement.js, lib/rappels.js, lib/whatsappModeles.js, impression.js — aucune phrase fausse non plus ; chapitre 8 (Stocks) remis le 23/09/2026, d'après Stocks.jsx, lib/transfertsStock.js, lib/importStock.js, lib/pompes.js, impression.js (étiquette), notifications.js — aucune phrase fausse ; chapitre 9 (Ravitaillement et transferts) remis le 23/09/2026, d'après Ravitaillement.jsx, la partie magasin de Stocks.jsx, le choix « Stock insuffisant » de Ventes.jsx, lib/transfertsStock.js, notifications.js, impression.js (le bon) — aucune phrase fausse ; chapitre 10 (Fournisseurs et entrées de stock) remis le 23/09/2026, d'après Fournisseurs.jsx, la part fournisseur et les entrées de Stocks.jsx, lib/importStock.js, lib/calculs.js — UNE phrase fausse trouvée et corrigée (2.101.311) : le refus d'un règlement trop élevé renvoyait à un bouton « + Dette » qui s'appelle « + Commande » ; ⚠ à dire à Timo : un règlement de fournisseur crée sa dépense « Achat marchandises » SANS passer par la validation du DG (le geste est réservé au gérant et à l'administrateur, c'est là qu'est le contrôle) — le chapitre le dit tel quel ; ⚠ dans les TABLEAUX du manuel, « ⇄ » et « ⏳ » sortent en carré vide à la conversion PDF (le texte courant les rend bien) : on écrit le mot dans une cellule de tableau ; chapitre 11 (Dimensionnement solaire) remis le 25/09/2026, d'après Solaire.jsx, Partages.jsx, devisCommun.js, Brouillons.jsx, lib/solaire.js, lib/choixSolaire.js, Parametres.jsx — aucune phrase fausse ; son cas pratique chiffré (10 ampoules 15 W · 12 h, TV 100 W · 6 h, congélateur 200 W · 24 h → 7 200 Wh/j, 1 800 Wc, 157 Ah, 0,90 kW, 44 A ; 4 panneaux → 9 m → 3 barres, 9 supports, 16 étriers) a été CALCULÉ avec lib/solaire.js, pas de tête ; ⚠ la date du manuel (`DATE_MANUEL`) est commune à tous les chapitres : elle est passée au 25/09/2026 ; chapitre 12 (Portail et devis sans calcul) remis le 27/09/2026, d'après Garage.jsx, Autre.jsx, lib/pompes.js, lib/choixSolaire.js (le poids lu en « kg » dans le nom), src/pdf.js, Parametres.jsx — DEUX phrases d'écran trompeuses corrigées (2.101.358) : ⚙ Paramètres annonçait qu'un domaine créé n'apparaîtrait « qu'à la prochaine mise à jour » (il apparaît tout de suite), et le titre du tableau d'un volet sans calcul disait « stock domaine X » alors que tout le stock de la boutique y est proposé (le métier en tête) ; ⚠ à dire à Timo : le NOMBRE DE VANTAUX d'un portail battant n'entre dans aucun calcul (noté sur le devis seulement) — le chapitre le dit tel quel ; chapitre 13 (Devis et proformas) remis le 29/09/2026, d'après TousLesDevis.jsx, EspaceClient.jsx, Ventes.jsx (proformas), lib/comptesClients.js, lib/modifDevis.js, lib/devisSansSuite.js, lib/rappels.js, lib/relanceAutoDevis.js, lib/validationDevis.js — DEUX phrases d'écran fausses corrigées (2.101.376) : l'espace client annonçait pour une pose seule « le règlement se fait au technicien à la fin des travaux » (faux depuis les 70 % avant programmation, le matin même) ; ET deux trous de la veille réparés : le 📄 Devis PDF de 📋 Tous les devis et « 🖨️ Réimprimer » d'une proforma ne transmettaient ni le prénom ni l'entreprise cliente (banc éprouvé en remettant la faute) ; chapitre 14 (Contrats) remis le 30/09/2026, d'après ContratsInstallation.jsx, EspaceClient.jsx (✅ JE VALIDE, le plan de règlement), TousLesDevis.jsx (signature en boutique, ✅ Accepter / ❌ Rejeter le plan), lib/contrat.js, lib/reglement.js, lib/validationDevis.js, impression.js — TROIS phrases fausses corrigées (2.101.377) : la pastille « ⏳ En attente de paiement » d'un contrat de pose seule restait allumée POUR TOUJOURS, même soldée (elle lisait `statut !== "paye"`, qu'une pose seule n'atteint jamais — elle lit maintenant `contratRegle`, la même règle que 📄 Voir le contrat) ; le contrat imprimé d'une pose seule écrivait « Paiement prévu à la boutique — » ; la phrase du plan de règlement (`resumePlan`) écrivait ses dates « 2026-10-31 » chez le client et l'administrateur — désormais 31/10/2026 (un contrôle de tester-reglement RETOURNÉ, un ajouté) ; chacune éprouvée en remettant la faute ; chapitre 15 (Chantiers et travaux) remis le 30/09/2026, d'après ClientsInstalles.jsx, Travaux.jsx, lib/travaux.js, lib/poseSeule.js, App.jsx (réception automatique à 7 jours) — TROIS phrases fausses et UN trou du mur corrigés (2.101.378) : la légende de 🏠 Clients installés disait que « les techniciens voient tout le parc » (faux : leurs fiches et leurs chantiers) ; créer une fiche sans compte annonçait « ne pourra pas réceptionner les travaux… 👥 Utilisateurs → Client » (faux : il signe le PV par le lien, et « + Créer » est sur le formulaire) ; un technicien BMI de l'équipe (non chef) ne VOYAIT PAS le chantier où il intervient (`estTechnicien` ne comptait que le technicien à commission) ; et la liste « 🧾 Vente rattachée » lisait `db.ventes` EN ENTIER — le principal pouvait rattacher une vente d'entraînement à un vrai chantier (`filtreEspaceAffichage` désormais) ; chacun éprouvé en remettant la faute ; chapitre 16 (Commissions et primes) remis le 30/09/2026, d'après MonEquipe.jsx, MaCommission.jsx, Commerciaux.jsx, PrimesRemises.jsx, PrimesRecues.jsx, Ventes.jsx, Utilisateurs.jsx, EspaceClient.jsx, lib/calculs.js — QUATRE phrases fausses et UN trou du mur corrigés (2.101.380) : 💵 Ma commission disait « en attente de réception » aussi pour une commission retenue parce que le client n'avait pas fini de payer (deux cadres désormais, ⏳ réception / 💰 paiement) ; l'espace client promettait au parrain sa part « le jour où il l'a réceptionnée » (trois phrases : réception ET paiement) ; le message au parrain disait « maintenant due » même dette non soldée ; 🎯 Commerciaux titrait « Commissions à payer » une estimation CA × taux ; et 💵 Ma commission lisait `ventesReelles` — un commercial de FORMATION n'y voyait aucune vente (l'espace regardé décide, `filtreEspaceAffichage`) ; chacun éprouvé en remettant la faute. **Les deux taux : tranché « b » le 30/09/2026 (2.101.384)** — 🎯 Commerciaux AFFICHE le taux de la fiche d'employé (`tauxDeLAgent` / `compteDeLAgent`, calculs.js, sur `utilisateursDeLEspace`), sans pouvoir le changer ; la case « Commission (%) » et le taux de « Modifier » sont retirés (il ne reste que l'objectif) ; un agent sans compte affiche « — sans compte » et vaut 0 (aussi dans la liste des apporteurs de 💰 Ventes) ; `commerciaux[].taux` ne commande plus rien et n'est plus écrit (ni par la promotion d'un apporteur). Chapitre 16 mis à jour ; chapitre 17 (Dépenses) remis le 30/09/2026, d'après Depenses.jsx, lib/validationDepenses.js, lib/versements.js, lib/depensesChantier.js, lib/loyer.js, Caisse.jsx (avances) — UNE phrase trompeuse corrigée (2.101.387) : le refus d'une dépense plus grosse que le tiroir promettait que l'avance personnelle « sera remboursée dès que la caisse le permettra », comme si ça venait tout seul ; c'est un GESTE (🔒 Caisse → Avances de frais à rembourser), la phrase le dit, contrôle éprouvé ; ⚠ à dire à Timo : la liste « Paiement » d'une dépense propose « Crédit (dette) », qui n'a pas de sens pour une dépense — **RETIRÉ le 30/09/2026 (« oui retire-le », 2.101.388)** : la liste de 📤 Dépenses passe par `MOYENS_ENCAISSEMENT`, et `construireDepenseSaisie` refuse le crédit DANS le geste (banc éprouvé) ; chapitre 18 (Salaires) remis le 30/09/2026, d'après Salaires.jsx, lib/calculs.js (paieMois, envoyerVirementG), lib/cnss.js, Utilisateurs.jsx (Paie, 🏦 Crédits BMI) — DEUX phrases fausses corrigées (2.101.388) : 💵 Salaires écrivait « Vendeur » pour un comptable ou un responsable commercial (copie maison `roleCourt` → `LIBELLE_ROLE_EMPLOYE`), et la fenêtre du virement de salaire détaillait le net SANS la retenue CNSS (ses lignes n'aboutissaient pas au net d'un assujetti) ; chacune éprouvée ; et le chapitre 2 disait « Dépenses (lecture) » pour le vendeur (il n'a pas l'onglet) — les lignes du vendeur et du gérant réécrites d'après App.jsx ; chapitre 19 (Outillage) remis le 01/10/2026, d'après Outillage.jsx, lib/outillage.js, lib/validationDepenses.js, App.jsx — DEUX phrases fausses corrigées (2.101.391) : « ⚠ Déclarer perdu » d'un outil RANGÉ écrivait « Il était rangé à ${ou(outil)} » en toutes lettres (une phrase entre guillemets droits ne remplit pas ses trous) — d'où un **contrôle GÉNÉRAL** qui lit l'arbre de chaque fichier de src/ et api/ et refuse toute chaîne entre guillemets droits portant « ${ » (aucune autre trouvée) ; et ✏️ Corriger la fiche conseillait « enregistrez un retour » pour changer le lieu d'un outil RANGÉ (impossible : il est déjà rentré) — désormais une sortie puis son retour ; chacune éprouvée en remettant la faute ; ⚠ `DATE_MANUEL` passée au 1er octobre 2026 ; chapitre 20 (Messagerie et WhatsApp) remis le 01/10/2026, d'après Messagerie.jsx, Whatsapp.jsx, lib/whatsappConversations.js, lib/calculs.js (peutVoirFilClient), src/whatsapp.js — UN défaut et DEUX phrases corrigés (2.101.392) : « 🔁 Confier » proposait le COMPTABLE, qui n'a pas 📲 WhatsApp (confiée à lui, la conversation n'était plus lisible que par l'administrateur) — la liste passe par `aAccesWhatsapp` ; la liste vide disait qu'une conversation n'apparaît que quand un client RÉPOND (il peut aussi écrire le premier) ; 💬 Messages disait au client que son message va aux « techniciens » (ceux de SON chantier) ; banc ㊶, éprouvé ; chapitre 21 (Espace client) remis le 01/10/2026, d'après EspaceClient.jsx, MesDonnees.jsx, Messagerie.jsx, App.jsx (onglets du client), lib/reglement.js — UN défaut corrigé partout (2.101.393) : `fmt` colle DÉJÀ « F », et 31 endroits ajoutaient une unité derrière — l'espace client écrivait « Reste à payer : 120 000 F F », et **les contrats et le PV (écran ET impression) « 1 200 000 F FCFA »** ; nouvelle règle `fmtFcfa` (core.js) pour les documents qui disent FCFA, et un **contrôle GÉNÉRAL** (src et api) qui refuse tout `fmt(…)` suivi d'une unité tapée — éprouvé ; chapitre 22 (Rentabilité, tableau de bord et historique) remis le 01/10/2026, d'après Dashboard.jsx, Rentabilite.jsx, Historique.jsx, CarteCaisse.jsx, CompteExploitant.jsx, lib/core.js (lignesJournal, caLigneVente) — UN trou du mur, TROIS phrases fausses et UN chiffre divergent corrigés (2.101.394) : 🕘 Historique lisait `db.audits` BRUT — le principal y lisait les gestes d'entraînement mêlés aux vrais (filtre par l'espace REGARDÉ, comme le dossier d'un client) ; le 📒 Journal comptable excluait la formation « en dur » — le principal qui REGARDAIT la formation exportait les VRAIES écritures (`lignesJournal` reçoit le filtre d'espace de l'écran, sans lui le réel comme avant) ; les bandeaux de 📊 et 📈 disaient au principal « Votre compte travaille en formation » (il REGARDE, et le bandeau dit comment revenir) ; 📈 Rentabilité annonçait « prix de vente encaissé » (c'est le prix VENDU, crédit compris, moins le prix d'achat ACTUEL de la fiche — à dire à Timo) ; le 🏆 Top 5 du tableau de bord ne retirait ni la remise générale ni les reprises (même défaut que Rentabilité le 29/08 : `caLigneVente`) ; et un relevé de caisse coupé à 100 mouvements le DIT désormais (le PDF et l'export les portent tous). Le banc REND les trois écrans (`scripts/_rendu-rapports.jsx`), éprouvé en remettant les fautes ; un contrôle RETOURNÉ (l'appel du journal) ; chapitre 23 (Paramètres) remis le 01/10/2026, d'après Parametres.jsx et App.jsx — SIX phrases fausses et UN onglet vide corrigés (2.101.395) : le taux de parrainage était « versé à la réception » (dû à la réception ET au solde) ; une boutique de formation était « hors Tableau de bord » (elle y est, en formation) ; 🔐 Sécurité Supabase disait que la base accepte les écritures avec la seule clé publique tant que `durcir_securite.sql` n'est pas exécuté (il l'est depuis août, et securite-1 à -34 ont suivi : le panneau dit maintenant ce qu'il vérifie, la session sécurisée) ; l'administrateur principal était décrit comme « celui qui réinitialise, uniquement depuis le logiciel Windows » (la barrière Windows est levée par Timo — laissée telle quelle, à NE PAS retirer sans lui — et ses vrais gestes réservés sont listés), aussi dans la confirmation du transfert ; le journal d'une réinitialisation écrivait « depuis le logiciel Windows » même depuis le site web ; « Réinitialiser uniquement la formation » disait n'effacer que ventes, dettes, chantiers (elle efface aussi dépenses, articles, clôtures, prospects, comptes clients, devis) ; l'assistant « n'invente jamais une caractéristique » (il donne un conseil général, décision « A ») ; et l'onglet 🎨 Apparence s'affichait VIDE pour un administrateur ordinaire (ses deux blocs sont au principal) — il n'existe plus que pour le principal. Banc (8 contrôles), éprouvé sur l'ancien fichier : les huit tombent ; ⚠ le contrôle retire les seuls commentaires JSX et « // » — `accept="image/*"` ressemble à un début de commentaire ; chapitre 24 (Hors connexion) remis le 01/10/2026, d'après App.jsx, src/sync.js, src/db.js, src/supabaseClient.js, Connexion.jsx, src/push.js, src/whatsapp.js, src/main.jsx — QUATRE phrases corrigées (2.101.396) : la bande rouge « opération(s) n'arrivent pas à partir » disait encore « déconnectez-vous puis reconnectez-vous » (banni le 09/09) — et même devant un REFUS du serveur, où se reconnecter ne change rien : elle distingue maintenant le refus (prévenir le principal, 🗑 Abandonner) du simple réessai (20 secondes, rien n'est perdu) ; le motif d'une session expirée (sync.js et supabaseClient.js) dit « Rétablir » + mot de passe ; une panne de réseau s'affichait en anglais (« Failed to fetch ») — le détail part dans la console ; ⚠ les « Reconnectez-vous » des 30 minutes d'inactivité RESTENT (la session est vraiment finie) ; banc (5 contrôles), éprouvé sur les anciens fichiers : quatre tombent (le cinquième, l'intervalle de 20 s, décrit le code inchangé) ; chapitre 25 (Incidents) remis le 01/10/2026 — **LE MANUEL EST COMPLET (25 chapitres)** —, d'après Connexion.jsx, lib/verrou.js, App.jsx, lib/cloture.js, src/whatsapp.js, lib/caissesMobiles.js, Parametres.jsx, src/main.jsx : UNE phrase corrigée (2.101.397) : la bande « 🔕 notifications bloquées » de ⚙ Paramètres demandait de se RECONNECTER, alors qu'un rechargement (F5) suffit (l'appareil est rattaché au retour d'un F5) ; banc (2 contrôles), éprouvé sur l'ancien fichier | `docs/manuel/` |
| **📘 GUIDES PAR POSTE** (01/10/2026, « 1 oui, 2 oui, 3 entiers, 4 oui ») : six guides — vendeur, gérant, magasinier, commercial + responsable commercial, technicien (commission + BMI), comptable ; **pas de guide administrateur** (il a le manuel complet + son examen). Un guide = **Partie 1 « Ma journée »** (reprise du livret, RELUE dans le code) + **Partie 2 les chapitres ENTIERS** de ses onglets (repris des mêmes fichiers `scripts/manuel/chapitre-NN.mjs`, jamais recopiés) + **Partie 3 l'examen pratique** (épreuves en espace de formation, « ce qu'on doit voir », questions orales, fiche d'examen à signer). Les mots : `scripts/manuel/guides/guide-<poste>.mjs` (`onglets`, `chapitres`, `journee`, `examen`) ; la mise en page dans `scripts/manuel-formation.mjs` ; sortie `docs/manuel/guides/`. **Le banc compare chaque guide aux onglets RÉELS de son poste dans App.jsx** (`ONGLET_CHAPITRES`) : un onglet ajouté à un rôle sans son chapitre fait tomber le contrôle (éprouvé). ⚠ **Le livret sera RETIRÉ une fois les six guides remis** (décision « 4 oui »). Quand un chapitre change, les guides suivent d'eux-mêmes (même source) ; si une « journée » décrit le geste changé, la corriger | Vendeur remis le 01/10/2026 (2.101.398, 212 pages) ; gérant remis le 01/10/2026 (2.101.399, 241 pages — le livret oubliait son onglet 🔁 Transfert) ; magasinier remis le 01/10/2026 (2.101.400, 140 pages — le livret envoyait le magasinier valider un transfert reçu dans 🔁 Transfert, qu'il n'a pas : c'est dans 📦 Stocks ; la sortie d'outils se fait par lot) ; commercial et responsable commercial remis le 01/10/2026 (2.101.401, 182 pages — le livret faisait partir le premier devis du téléphone du commercial et ignorait le responsable commercial ; le contrôle ne prête plus au commercial les onglets du technicien) ; technicien (commission + BMI) remis le 01/10/2026 (2.101.402, 206 pages — le livret réservait le registre de l'outillage au chef technicien BMI : c'est tout technicien qui porte l'étoile ⭐ ; il oubliait le dossier de chantier et l'explication d'un retard d'outil ; le guide distingue le chef de CE chantier du chef d'équipe) ; comptable remis le 01/10/2026 (2.101.403, 139 pages — en vérifiant ses onglets, un défaut trouvé et réparé : App.jsx lui affichait encore 📲 WhatsApp, retiré le 20/09 ; un contrôle compare désormais, rôle par rôle, les onglets affichés à ONGLETS_ROLE, ce qui a aussi rendu retirables dans 🔐 Pouvoirs 🔁 Transfert du gérant, 💰 Ventes du resp. commercial, 🏠 Clients installés du vendeur, et retiré 📤 Dépenses de la liste du vendeur). **LES SIX GUIDES SONT REMIS.** ⚠ **« Pas de guide administrateur » est RETOURNÉ** (Timo, 01/10/2026 : « Non... Il. Faut. Le guide de l'administrateur aussi. Ensuite l'examen ») : guide administrateur remis le 01/10/2026 (2.101.404, 323 pages — les 25 chapitres, encadrés « Seulement pour l'administrateur principal », examen de 14 épreuves dont 4 au principal). **Sept guides en tout** | `docs/manuel/guides/` |
| **🔔 Notifications** (2.101.197) : en service depuis le 14/09/2026 (SQL collé, variables Vercel posées, cron visible, testé sur Android : « ça a vibré ») ; tournée du matin à 7 h validée par Timo | En service | `docs/etat-notifications-push.md` |
| Cloisonnement **par boutique** (au-delà de l'espace) | Reporté | — |
| **🌐 Le pont « commande du site → 🧾 Commandes reçues »** (08/12/2026) : la fonction `creer_commande_en_ligne` de la base (écrite par la session du site bmitogo.com, **pas dans ce dépôt**) dépose aussi une ligne `en_attente` dans `commandes` (`origine_site`, `commande_en_ligne_id`, boutique `BMI DEMAKPOE` en dur), sans rien dire si ça échoue. Lue en entier, sans trou de sécurité vu ; à surveiller : panne silencieuse, anti-spam par numéro seulement, aucune notification, pas d'essai de bout en bout. ⚠ Ne pas changer la forme d'une commande sans prévenir le site | À surveiller | `docs/etat-pont-commandes-site.md` |
| **💼 Espace investisseur** (22/11/2026, « un rôle investisseur à créer, réfléchi… tableau de bord : combien misé, combien gagné sur une période, historique des dividendes retirés… tu devrais te documenter UMOA ») : IDÉE NOTÉE, recherche faite (BMI est une entreprise INDIVIDUELLE : pas de dividendes sans société ; quatre cas — associé, prêt / compte courant, société en participation, projet précis ; chiffres d'un investisseur dans une table À PART, jamais lisible par le personnel). **Rien n'est construit** ; première étape = lui poser la question du lien réel avec l'investisseur, puis faire relire au comptable | En attente de sa décision | `docs/etat-espace-investisseur.md` |

Quand un chantier avance, on met à jour SON fichier dans `docs/`, et ce
tableau seulement si l'état change.

- **⏱ UN ACCORD DE REMISE NE VAUT QUE 10 MINUTES, ET LE ✕ SUR SA LIGNE** (18/11/2026, capture « Accordée par TIMO » restée affichée : « Validité de 10min et le × sur la ligne »). `VALIDITE_ACCORD_MIN` / `accordExpire` (lib/autorisationRemise.js, heure de Lomé, sur `decide_le` / `decide_heure`) ; `autorisationPour` ignore un accord expiré ET celui dont le vendeur a annulé la demande ; « Mes demandes de remise » (💰 Ventes) montre « ⌛ expirée » sans 🛒, et un ✕ sur chaque ligne (annuler une demande en attente ou accordée, retirer une refusée ou expirée) ; l'écran se rafraîchit seul (20 s). ⚠ L'application seule garde le délai (la base ne regarde que panier, %, client, une fois). Rien à coller. Banc `verifier-cloisonnement` (+2, 3198), éprouvé (limite retirée : il tombe). Chapitre 5 à jour.
- ✅ `intervention_ouverte` et `intervention_resolue` : créés et approuvés par Meta (17/11/2026).

- **⚡ SYNCHRONISATION : 60 s ET UN SEUL CONTRÔLE (18/11/2026, quota de journaux Supabase à 95 % : 90 % venaient des ~28 lectures par passage — « Les 2 »).** `INTERVALLE_SYNC_MS` = 60 000 (src/sync.js, était 20 s) ; `lireDernieresModifs` (la fonction `dernieres_modifs()`, **`supabase/sync-1-derniers-changements.sql`**, lecture seule, SECURITY INVOKER = les mêmes règles de lecture, fermée à anon, une table illisible omise) rend la date (µs) de la dernière modification de chaque table ; `peutSauterLaLecture` / `microsecondes` (lib/versionDistante.js) : une table sans rien de plus récent que son curseur n'est pas relue, **sauf au moins une fois toutes les 10 min** (la marge d'avant) ; SQL pas collé → lecture comme avant. Banc `tester-modifs` (16, base jetable) + `verifier-cloisonnement` (+9), éprouvés. ⚠ **Une NOUVELLE table synchronisée s'ajoute aussi à la liste du SQL** (le banc compare à `TABLES` de src/db.js). **SQL collé par Timo le 19/11/2026 (`true | true | true`). Timo : « garde les 60 secondes… au moment venu je t'instruirai à les ramener » : ne rien changer, ne pas relancer le sujet.** Chapitres 24 et 25.

- **⚙ PARAMÈTRES « FAÇON CARNET » : QUATRE ONGLETS LAISSÉS TELS QUELS** (18/11/2026, « ON LAISSE POUR LE MOMENT »). Refaits : 🏪 Boutiques (2.101.779), 🗂 Catalogue & devis (2.101.780), 🔌 Appareils (2.101.781-782), 🎨 Apparence (2.101.783). **Pas touchés, à ne pas reproposer sans sa demande** : 🔒 Données personnelles, 🗑 Corbeille, 💾 Données, 🔐 Sécurité. ⚠ Le banc REND maintenant l'écran ⚙ Paramètres entier (`scripts/_rendu-parametres.jsx`, bundle à part, Leaflet remplacé par `scripts/_leaflet-vide.mjs`) : la 2.101.781 avait donné un écran blanc (état lu avant sa déclaration) que ni le build ni `verifier-imports` ne voient. Écrans faits depuis : 💵 Salaires, 🏠 Clients installés, 🛠 Travaux (19/11/2026). **Puis 📤 Dépenses, 🧰 Outillage et 📦 Stocks (21/11/2026, « Oui, lance les trois », 2.101.807)** : Dépenses → « À faire » = ✏️ Modifier, 🗑 Supprimer dans le détail, l'archivage reste celui de `HistoriqueArchive` (nouvelle option `rendreLignes`) ; Outillage → « À faire » = 📥 Retour (ou « Combien lui demander » dans les perdus), colonnes par vue, `titreGroupe` pour les deux blocs perdus / hors d'usage ; Stocks → « À faire » = ➕ Entrée, le reste dans le détail. Il ne reste à reprendre que 💰 Ventes (écran de la caisse : seul, avec un aperçu avant) et quelques petits blocs (voir `A_REPRENDRE`). Chapitres 8, 17 et 19 à jour.

- **🔍 LA BARRE DE RECHERCHE DE L'EN-TÊTE** (21/11/2026, deux retours de Timo : « on tape directement dans la barre… sur la même ligne que Synchroniser / Se déconnecter »). Sur ordinateur, une VRAIE case de saisie (`BarreRecherche`, RechercheGlobale.jsx) AU MILIEU de la deuxième ligne de l'en-tête (« descends-la sur la ligne des boutons » = même place horizontale, une ligne plus bas — PAS en première position) ; les résultats tombent dessous sur un fond translucide FLOUTÉ posé en portail hors de l'en-tête (il suit le mode clair / sombre ; l'en-tête garde ses couleurs), `ResultatsRecherche` écrit UNE fois et lu aussi par la fenêtre de la loupe ; un clic ailleurs / Échap les referme. Téléphone : la loupe 🔍 et sa fenêtre, comme avant. **Retour à la loupe : `BARRE_RECHERCHE = false`** (constants.js), rien d'autre à toucher. Banc `verifier-cloisonnement` (+3, la barre RENDUE), éprouvé. Chapitre 1 à jour.
