// ============================================================
// lib/whatsappModeles.js — LES MODÈLES DE MESSAGES WHATSAPP
//
// Timo, 19/09/2026 : « lance l'étape 1 ». L'étape 1, c'est l'ENVOI — le
// message part du numéro BMI (+228 99 96 84 88) sans que personne n'ouvre
// WhatsApp, et la trace reste sur le devis.
//
// ⚠⚠ POURQUOI DES « MODÈLES », ET PAS UN TEXTE LIBRE. Hors de la fenêtre de
// 24 h ouverte par un message du client, Meta n'accepte QUE des textes
// écrits d'avance et APPROUVÉS par elle. Nos relances partent quand NOUS le
// décidons, jamais en réponse : elles passent donc forcément par un modèle.
// Ce fichier est la liste de ces modèles, et l'ordre EXACT de leurs trous.
//
// ⚠⚠ LE COUPLE : `api/whatsapp.js` IMPORTE CE FICHIER. Le serveur refuse
// tout nom de modèle qui n'est pas ici, et compte les variables avec la
// même liste. Deux listes finiraient par diverger, et la divergence serait
// silencieuse : le client recevrait « votre devis  réalisé par BMI TOGO »,
// un trou vide au milieu de la phrase. D'où : UNE liste, lue des deux
// côtés. Module PUR, sans aucun import (le serveur le lit tel quel).
//
// ⚠ CE QUI A ÉTÉ APPRIS EN LES FAISANT APPROUVER (19/09/2026, trois refus) :
//   1. un DEVIS est une OFFRE → catégorie **marketing**, jamais utility ;
//   2. un mot de passe ne voyage JAMAIS dans un modèle — Meta le range
//      d'office dans sa catégorie « authentication » et refuse, quelle que
//      soit la case cochée. D'où « Vos identifiants vous ont été remis par
//      votre vendeur » dans les modèles de devis.
//      ⚠ RETOURNÉ EN PARTIE le 22/09/2026 : le modèle `espace`, écrit par
//      Timo SANS les mots « mot de passe » ni « identifiant » (« votre
//      espace avec : {{2}} et {{3}} »), a été APPROUVÉ en utility. C'est
//      donc le SEUL modèle qui porte un secret, et il ne sert qu'à remettre
//      ses identifiants à un compte qu'on vient de créer — jamais à un
//      devis. Les modèles de devis restent sans aucune variable secrète ;
//   3. le nom et la catégorie se figent à la création. Renommer un modèle
//      ci-dessous ne renomme rien chez Meta : il faut en créer un nouveau.
// ============================================================

// Meta identifie la langue par un code ; nos quatre modèles sont en « fr ».
export const LANGUE_MODELES = "fr";

// ⚠ L'ORDRE DE `variables` EST L'ORDRE DES {{1}} {{2}} … DU MODÈLE CHEZ
// META. Intervertir deux lignes ici enverrait le montant à la place du nom.
// Les noms servent aux messages d'erreur et au banc, jamais à Meta.
export const MODELES = {
  // « Bonjour {{1}}, votre devis {{2}} réalisé par BMI TOGO est prêt. … »
  devis_disponible: { categorie: "marketing", variables: ["client", "domaine", "montant"] },
  // 📎 17/10/2026 (Timo, « A a, B a, C a ») : le même devis, son PDF en
  // EN-TÊTE (`entete: "document"`). Le fichier est déposé chez WhatsApp par le
  // serveur juste avant l'envoi, jamais rangé chez nous. Choisi par la case
  // « 📎 Joindre le PDF du devis » ; décochée, c'est `devis_disponible`.
  devis_pdf: { categorie: "utility", variables: ["client", "domaine", "montant"], entete: "document" },
  // 📎 19/10/2026 (Timo, « Ab, Ba, Cb, textes ok ») : le reçu et la proforma
  // avec leur PDF en EN-TÊTE. `recu_pdf` sert les trois reçus qui partent à
  // l'encaissement (vente, versement d'une dette, réservation) — le titre est
  // écrit sur le PDF ; il est essayé D'ABORD, sans case (« B a »), et le reçu
  // en texte d'aujourd'hui part s'il ne passe pas. `proforma_pdf` est essayé
  // à chaque proforma (« C b », sans case), `proforma` en relais.
  recu_pdf: { categorie: "utility", variables: ["client", "numero", "date", "detail"], entete: "document" },
  proforma_pdf: { categorie: "marketing", variables: ["client", "numero", "date", "montant", "fin"], entete: "document" },
  // ✏️ 13/11/2026 (Timo : « Proforma modifié… un modèle de message à renvoyer
  // au client avec pdf » → « A a, C oui, texte ok, lance ») : la proforma
  // MODIFIÉE renvoyée avec son PDF, qui dit qu'elle REMPLACE la précédente.
  // MARKETING (une offre, comme `proforma_pdf`). {{3}} = le jour de la
  // MODIFICATION, {{5}} = la fin de l'offre, 15 jours après lui. Essayé
  // d'abord ; refusé (pas encore approuvé…), `proforma_pdf` puis `proforma`.
  proforma_modifiee_pdf: { categorie: "marketing", variables: ["client", "numero", "date_modification", "montant", "fin"], entete: "document" },
  // « Bonjour {{1}}, nous revenons vers vous au sujet du devis {{2}} de {{3}}
  //   que nous vous avons envoyé le {{4}}. … »
  relance_devis: { categorie: "marketing", variables: ["client", "domaine", "montant", "date"] },
  // ⌛ 26/09/2026 (Timo : « après 8 jours sans validation, une relance
  // automatique avec l'information d'expiration après 15 jours » → « texte
  // ok, une seule relance, lance »). MARKETING (un devis est une offre).
  // Envoyé par le SERVEUR seul, à la tournée de 7 h (api/rappels-du-matin.js) :
  // aucun écran ne l'envoie, il n'est donc pas dans MODELES_EN_SERVICE.
  relance_devis_expiration: { categorie: "marketing", variables: ["client", "domaine", "montant", "date", "fin"] },
  // « Bonjour {{1}}, merci d'avoir validé votre devis BMI TOGO de {{2}}
  //   (contrat {{3}}). … boutique {{4}}. »
  devis_valide_paiement: { categorie: "utility", variables: ["client", "montant", "contrat", "boutique"] },
  // « Bonjour {{1}}, une échéance … arrive le {{2}}. Montant attendu : {{3}}
  //   Reste à régler : {{4}} … boutique {{5}}. »
  // ⚠ EN SERVICE DEPUIS LE 20/09/2026 (décision « c » de Timo) — il ne
  // servait à rien tant qu'on ne relançait que des dettes ORDINAIRES, qui
  // n'ont pas d'échéance (le retard se compte à 30 jours, lib/rappels.js).
  // Il ne part QUE sur une dette adossée à un PLAN DE RÈGLEMENT accepté,
  // qui a de vraies dates. Sur une dette ordinaire, c'est `rappel_dette`.
  rappel_echeance: { categorie: "utility", variables: ["client", "date", "montant", "reste", "boutique"] },
  // « Bonjour {{1}}, ici BMI Togo. Concernant votre achat du {{2}}, il reste
  //   {{3}} à régler sur un total de {{4}}. … »
  // ⚠ UTILITY, et c'est juste : un rappel de paiement porte sur une
  // transaction EN COURS — au contraire d'un devis, qui est une OFFRE et
  // que Meta range dans marketing (leçon du refus `INCORRECT_CATEGORY`).
  rappel_dette: { categorie: "utility", variables: ["client", "date", "reste", "total"] },
  // 👤 20/12/2026 (Timo : « un total de dette pour un même client, avec la possibilité d'envoyer un message WhatsApp ») :
  // le POINT du compte d'un client — combien de dettes en cours, le total qui reste à payer.
  rappel_dettes_total: { categorie: "utility", variables: ["client", "nombre", "total"] },
  // « Bonjour {{1}}, c'est {{2}} de BMI Togo. Nous revenons vers vous
  //   concernant {{3}}. Répondez simplement à ce message et nous
  //   poursuivrons notre échange ici. Merci et à bientôt. BMI Togo »
  //
  // ⚠⚠ LE SEUL MODÈLE QUI NE PARLE PAS D'UN DEVIS — c'est exactement sa
  // raison d'être (Timo, 20/09/2026 : « comment engager une 1re discussion
  // WhatsApp avec quelqu'un qui n'a jamais écrit à BMI depuis
  // l'application »). Les quatre autres citent tous un devis : sans celui-ci
  // on ne pouvait PAS écrire le premier à un client qui n'en a pas, et Meta
  // n'accepte qu'un modèle approuvé hors de la fenêtre de 24 h.
  // ⚠ CATÉGORIE MARKETING, jamais utility : un premier contact n'est lié à
  // aucune transaction en cours (leçon du refus `INCORRECT_CATEGORY`).
  // ⚠ `{{2}}` EST LE NOM DE L'UTILISATEUR qui écrit (sa précision, mot pour
  // mot le jour même), jamais le nom de la boutique ni celui de BMI.
  // ⚠ `{{3}}` est TAPÉ par le vendeur (« votre installation solaire ») : il
  // n'y a aucune donnée à aller chercher, donc rien à deviner de travers.
  prise_de_contact: { categorie: "marketing", variables: ["client", "auteur", "sujet"] },
  // « Bonjour Mr/Mme {{1}}, BIENVENUE SUR https://gestion.bmitogo.com
  //   votre espace avec : {{2}} et {{3}} À bientôt ! BMI TOGO — … »
  //
  // ⚠⚠ LES IDENTIFIANTS PARTENT DU NUMÉRO BMI (capture Timo, 22/09/2026 :
  // « la création d'un compte redirige toujours vers le WhatsApp du
  // téléphone… le message ne passe pas par le numéro BMI »). Le modèle
  // était approuvé depuis le matin et volontairement PAS branché (décision
  // du 21/09) ; sa capture le branche. Texte de Timo, mot pour mot, trois
  // trous : {{1}} le NOM, {{2}} l'IDENTIFIANT, {{3}} le MOT DE PASSE.
  // ⚠ UTILITY (sa précision) : la remise d'un accès à un compte qu'on vient
  // de créer est liée à une relation en cours, pas une offre.
  // ⚠ C'est le SEUL modèle qui porte un secret — voir le point 2 en tête.
  // ⚠ `premierContact` ne s'applique PAS à lui : c'est précisément le
  // message qui porte les identifiants. Le texte de repli (l'envoi à la
  // main, lib/comptesClients.js) reste celui d'avant — décision Timo du
  // 21/09 : « je veux que les 2 existent ».
  espace: { categorie: "utility", variables: ["client", "identifiant", "mot_de_passe"] },
  // 🔑 14/10/2026 (Timo : « je veux essayer un autre modèle pour espace…
  // si Meta valide tu branches » → « a ») — `espace_portail`, texte de Timo
  // mot pour mot (TEXTE_ESPACE_PORTAIL), les MÊMES trois trous dans le MÊME
  // ordre, les deux codes en gras (*{{2}}* et *{{3}}*). Soumis en utility,
  // RECLASSÉ MARKETING par Meta (~14 F au lieu de 4). Décision « a » : il part
  // EN PREMIER, et `espace` prend le relais s'il ne part pas (MODELES_IDENTIFIANTS).
  espace_portail: { categorie: "marketing", variables: ["client", "identifiant", "mot_de_passe"] },
  // 💙 LE MOT DE FIDÉLITÉ DEPUIS 📋 CLIENTS (23/09/2026, nouveauté 1 de Timo :
  // « lorsqu'on appuie sur WhatsApp sur la fiche client, qu'un message
  // WhatsApp soit envoyé au client depuis le numéro BMI »). Texte écrit par
  // Timo, mot pour mot (TEXTE_FIDELITE), UN trou : le nom. MARKETING (il
  // fait de la promotion : « Découvrez nos services »). Décision « 2 » :
  // DEUX modèles, le second SANS les deux lignes « Votre espace client » —
  // un client sans compte n'a pas d'espace, on ne lui en annonce pas un.
  mot_fidelite: { categorie: "marketing", variables: ["client"] },
  mot_fidelite_simple: { categorie: "marketing", variables: ["client"] },
  // 🏗 LE MOT AUX CLIENTS D'INSTALLATION (15/11/2026, « texte ok, lance ») :
  // le client, SON installation, les AUTRES métiers de BMI.
  suivi_installation: { categorie: "marketing", variables: ["client", "installation", "autres"] },
  // 🧾 LE REÇU AUTOMATIQUE À L'ENCAISSEMENT (23/09/2026, nouveauté 2 : « à
  // chaque encaissement lors d'une vente, qu'un message WhatsApp soit
  // automatiquement envoyé au client… sans validation »). UTILITY : il porte
  // sur UNE transaction (reçu, montant). Sept trous, tous remplis par
  // l'application depuis la vente ; ⚠ le {{6}} porte TOUTE la formule du
  // paiement (« payé en espèces », « à crédit : avance …, reste … »), parce
  // que « payé par Espèces » se lisait mal ; ⚠ le {{7}} est le téléphone de
  // la BOUTIQUE qui a vendu (sa décision), le numéro BMI principal si la
  // fiche n'en a pas — Meta refuse un trou vide.
  recu_vente: { categorie: "utility", variables: ["client", "date", "boutique", "recu", "montant", "paiement", "telephone"] },
  // 🧾 25/09/2026, Timo : « et si on veut le message long avec la liste des
  // articles ? » → « on implémente avec le détail des trous ». Le reçu
  // AVEC LES ARTICLES. ⚠ Meta refuse un retour à la ligne dans un trou : la
  // liste tient donc sur UNE ligne (« 16 × Panneau 370W · 12 × Panneau
  // 250W »), et s'arrête sur « + N autres articles » au-delà de
  // LONGUEUR_MAX_ARTICLES. UTILITY, huit trous.
  recu_vente_detail: { categorie: "utility", variables: ["client", "date", "boutique", "recu", "articles", "montant", "paiement", "telephone"] },
  // 🏗 13/10/2026, Timo : « on peut ajouter un modèle reçu dépôt pour les
  // dépôts chantier exclusivement ? » → « A ok, B non, C b, ajouter les
  // contacts, le mail et le site web de BMI en dessous ». L'encaissement d'un
  // devis « 🔧 Avec installation » n'est pas un achat (lib/depotChantier.js) :
  // il part par CE modèle, jamais par `recu_vente`. UTILITY, sept trous, les
  // mêmes que le reçu de vente ({{5}} = le montant du devis). Pas de liste
  // d'articles (« B non »). ⚠ « C b » : tant que Meta ne l'a pas approuvé,
  // RIEN ne part (aucun repli sur le reçu de vente, qui dit « achat »).
  // 19/12/2026 : Timo a ajouté un EN-TÊTE DOCUMENT à ce modèle chez YCloud (même nom) : il part avec le PDF du reçu de dépôt.
  recu_depot_chantier: { categorie: "utility", variables: ["client", "date", "boutique", "recu", "montant", "paiement", "telephone"], entete: "document" },
  // 👨‍💼 25/09/2026, Timo : « si un client demande d'être mis en relation, il
  // envoie un message WhatsApp automatiquement à moi l'administrateur ».
  // UTILITY : une alerte de service, rien de commercial. Il ne part pas vers
  // un CLIENT : c'est le SERVEUR (api/whatsapp-entrant.js) qui l'envoie au
  // numéro réglé dans ⚙ Paramètres — aucun écran ne l'envoie (il n'est donc
  // pas dans MODELES_EN_SERVICE).
  alerte_conseiller: { categorie: "utility", variables: ["administrateur", "client", "numero"] },
  // 🧾 25/09/2026, Timo : « les réservations et les règlements de dette
  // auront aussi les messages ? » → « Lance avec ces deux textes ».
  // UTILITY tous les deux : des transactions en cours.
  recu_reglement: { categorie: "utility", variables: ["client", "montant", "date", "paiement", "numero", "situation", "telephone"] },
  recu_reservation: { categorie: "utility", variables: ["client", "date", "boutique", "numero", "montant", "situation", "telephone"] },
  // ✏️ LA REMISE APRÈS-VENTE (29/10/2026, Timo : « 1 admin + gérant, 2 oui,
  // 3 ok, 4 oui, 5 oui, lance »). UTILITY : une correction sur une
  // transaction DÉJÀ conclue, jamais une offre. Règle : lib/remiseApresVente.js.
  remise_apres_vente: { categorie: "utility", variables: ["client", "montant", "numero", "motif", "situation", "telephone"] },
  // 📅 L'ANNULATION D'UNE RÉSERVATION (30/11/2026, Timo : « modèle Meta pour informer
  // le client que sa réservation a été annulée et l'argent lui a été rendu s'il avait
  // donné une avance ; sans avance, pas d'argent rendu »). UTILITY : une transaction
  // en cours qui se termine. Règle : lib/annulationReservation.js.
  reservation_annulee: { categorie: "utility", variables: ["client", "numero", "situation", "telephone"] },
  // 🧾 25/09/2026, Timo : « le bon de retour et de reprise n'envoie pas le
  // message WhatsApp automatiquement par le numéro de BMI », puis l'exemple
  // du bon d'EZO ENERGY → « lance les deux bons ». La FORME du bon imprimé,
  // ligne pour ligne (un modèle Meta peut avoir plusieurs lignes ; un TROU,
  // jamais). UTILITY : une transaction. Un bon = UN article (une reprise, un
  // échange), quelle que soit la quantité.
  bon_reprise: { categorie: "utility", variables: ["boutique", "adresse", "telephone", "numero", "date", "recu", "client", "article", "motif", "valeur", "reglement", "par"] },
  bon_retour: { categorie: "utility", variables: ["boutique", "adresse", "telephone", "numero", "date", "recu", "client", "article", "motif", "frais", "par"] },
  // 🔧 26/09/2026, Timo (« 5 », « 10 jours », « texte ok ») : le rappel
  // d'entretien, envoyé par la tournée de 7 h dix jours avant la date posée
  // sur le chantier. UTILITY : un service lié à une installation, rien de
  // commercial. SERVEUR SEUL (lib/rappelEntretien.js) — aucun écran ne
  // l'envoie, il n'est donc pas dans MODELES_EN_SERVICE.
  rappel_entretien: { categorie: "utility", variables: ["client", "installation", "date"] },
  // 🔧 21/12/2026 (« Lance les deux ») : le MÊME rappel, avec le NOM et le
  // NUMÉRO du technicien désigné pour l'entretien. SERVEUR SEUL. Sans
  // technicien joignable (l'administrateur par défaut, pas de numéro), le
  // rappel d'avant part tel quel.
  rappel_entretien_technicien: { categorie: "utility", variables: ["client", "installation", "date", "technicien", "telephone"] },
  // ⭐ 26/09/2026, Timo (« 6 », « 10 jours », son texte) : la demande d'avis
  // Google après la réception. MARKETING (Meta range une demande d'avis dans
  // la promotion). SERVEUR SEUL (lib/demandeAvis.js).
  demande_avis: { categorie: "marketing", variables: ["client", "installation", "lien"] },
  // 🔧 29/09/2026, Timo (son texte) : le rappel du SOLDE d'une pose seule,
  // 3 jours après la signature du PV. UTILITY (un paiement dû sur un contrat
  // signé). SERVEUR SEUL (lib/poseSeule.js, tournée de 7 h). Il remplace
  // `rappel_dette` pour ce rappel : « votre achat du … » ne disait pas une
  // pose, et la date était celle du contrat, pas de la réception.
  rappel_solde_pose: { categorie: "utility", variables: ["client", "date", "reste", "total"] },
  // 🧾 30/09/2026, Timo : « pour l'envoi des proforma, pas de modèle
  // YCloud ? » puis SON texte. MARKETING : une proforma est une OFFRE de
  // prix, comme un devis (leçon du refus INCORRECT_CATEGORY, 19/09). La
  // liste des articles tient sur UNE ligne (la règle du reçu détaillé).
  proforma: { categorie: "marketing", variables: ["client", "numero", "date", "boutique", "articles", "total", "fin", "telephone"] },
  // 📲 01/10/2026, Timo : « y a-t-il encore des messages WhatsApp sans modèle
  // Méta ? » → quatre textes, créés par lui chez YCloud, puis « Lance ». Le
  // lien de signature du PV et l'avenant : UTILITY (un contrat signé, des
  // travaux livrés). ⚠ Le DÉBUT de l'adresse est écrit dans le modèle, seul
  // le CODE du lien est un trou : le client lit la vraie adresse de BMI.
  lien_signature_pv: { categorie: "utility", variables: ["client", "installation", "code"] },
  avenant_reserves: { categorie: "utility", variables: ["client", "pv", "code"] },
  // L'accueil et la relance d'un prospect : MARKETING (de la prospection).
  // ⚠ La relance nomme le PROJET (décision « a » : une liste « Projet » sur
  // la fiche du prospect) ; l'accueil, non (« NON pour l'accueil »).
  accueil_prospect: { categorie: "marketing", variables: ["client"] },
  relance_prospect: { categorie: "marketing", variables: ["client", "auteur", "projet"] },
  // 💸 03/10/2026, Timo : « un modèle YCloud pour envoi automatique de
  // message de virement avec le numéro BMI », puis SON texte. UTILITY (un
  // paiement fait). Le trou 7 = le RÔLE et le NUMÉRO de celui qui a payé
  // (« Comptable 91123456 », sa précision).
  virement_salaire: { categorie: "utility", variables: ["employe", "mois", "date", "montant", "moyen", "reference", "initiateur"] },
  // 💸 Le même avis quand une échéance de crédit BMI est retenue ce mois-là
  // (décision « b », 03/10/2026) : le salaire, la retenue, le versé et ce qui
  // reste à rembourser se lisent dans le message.
  virement_salaire_credit: { categorie: "utility", variables: ["employe", "mois", "date", "salaire", "retenue", "montant", "moyen", "reference", "reste", "initiateur"] },
  // ⏳ 31/10/2026, Timo : « relance de confirmation salaire » → « a et b » :
  // un salaire payé que l'employé n'a pas confirmé reçu. UTILITY (un paiement
  // fait). Bouton 📲 de 💵 Salaires, et la tournée de 7 h au 3e jour.
  rappel_confirmation_salaire: { categorie: "utility", variables: ["employe", "mois", "montant", "date", "moyen"] },
  // 💰 03/10/2026, Timo (son texte) : une commission DEVENUE DUE (réception
  // ET solde), au commercial, au technicien, au parrain, à l'apporteur. Le
  // trou 4 = « Détail dans votre espace… » pour qui a un compte, « Passez à
  // la boutique … » pour un apporteur externe (sa décision du jour).
  commission_due: { categorie: "utility", variables: ["beneficiaire", "montant", "client", "suite"] },
  // 💰 13/11/2026, Timo (« A a, B texte ok, lance ») : la commission PAYÉE, juste
  // après « ✓ Payer » de 👑 Mon équipe — au commercial, au technicien à
  // commission, au chef d'équipe, à l'apporteur externe et au parrain (« A a » :
  // tout le monde). UTILITY (un paiement fait). Le trou 3 = pour QUOI (« pour la
  // vente de MR ERIC », « pour 3 ventes », « d'équipe sur vos recrues ») ; le trou
  // 6 = « Détail dans votre espace… » pour qui a un compte, un merci sinon.
  commission_payee: { categorie: "utility", variables: ["beneficiaire", "montant", "pour", "date", "moyen", "suite"] },
  // 🏦 21/12/2026 (Timo : « quand un technicien ou un commercial doit être payé par la caisse d'une boutique… le gérant
  // ou le comptable devrait recevoir un message WhatsApp ») : DEUX avis. « À valider et à payer » (une prime demandée,
  // le gérant la valide et la paie dans l'application puis remet l'argent) ; « sortie validée, à remettre »
  // (l'administrateur a déjà tout fait dans l'application, il ne reste qu'à remettre l'argent). Le bénéficiaire est
  // nommé DEUX fois (un trou ne se répète pas : ils se suivent dans l'ordre du texte).
  paiement_a_valider: { categorie: "utility", variables: ["destinataire", "caisse", "type", "montant", "beneficiaire", "motif", "demandeur", "remise"] },
  sortie_a_remettre: { categorie: "utility", variables: ["destinataire", "caisse", "type", "montant", "beneficiaire", "motif", "remise", "validateur"] },
  // 📈 03/10/2026, Timo : « un avancement d'un employé » → « 3 avec
  // montants » → « on garde le texte que tu as proposé ». UTILITY : une
  // décision sur sa rémunération. Envoyé de 👥 Utilisateurs, après question,
  // seulement quand le salaire AUGMENTE.
  avancement_employe: { categorie: "utility", variables: ["employe", "ancien", "nouveau", "mois", "motif"] },
  // 🎂 03/10/2026, Timo (« 1b », puis « on garde l'ancien texte que tu as
  // proposé ») : les vœux d'anniversaire à l'employé, le jour même, par la
  // tournée de 7 h. MARKETING (Meta range les vœux dans la promotion).
  // SERVEUR SEUL (lib/anniversaires.js) — aucun écran ne l'envoie.
  anniversaire_employe: { categorie: "marketing", variables: ["employe"] },
  // 🎂 03/10/2026, Timo « 1c » : la veille à 17 h, EN PLUS de la
  // notification, un message WhatsApp sur SON numéro (celui réglé pour
  // l'alerte conseiller, sinon celui de sa fiche). UTILITY : un rappel de
  // service, rien de commercial. Serveur seul (api/rappels-du-soir.js).
  rappel_anniversaire: { categorie: "utility", variables: ["administrateur", "employes"] },
  // 🔧 07/10/2026, Timo (« b, texte ok, lance ») : la part des frais
  // d'installation PAYÉE (technicien ou employé avec une prime de chantier),
  // juste après « ✓ Valider et payer ». UTILITY (un paiement fait). Le trou 6
  // = « Retenue pour outil perdu : X. » ou « Aucune retenue. »
  prime_installation_payee: { categorie: "utility", variables: ["employe", "client", "date", "montant", "moyen", "retenue"] },
  // 🏠 10/10/2026, Timo : « modèle Meta pour demander au bailleur de passer
  // chercher l'argent du loyer disponible chez le ou la gérante » → « A a,
  // B b après validation du paiement, C a, lance ». UTILITY (un paiement dû
  // sur un bail en cours). Le trou 4 = le NOM de celui qui envoie (« B b »).
  loyer_disponible: { categorie: "utility", variables: ["proprietaire", "montant", "mois", "aupres", "boutique", "telephone"] },
  // 🏠 31/10/2026, Timo : « pour le rappel, il faut un message différent ».
  // « 📲 Le rappeler » (le propriétaire déjà prévenu) : les MÊMES six trous,
  // dans le même ordre, avec ses propres mots.
  rappel_loyer_disponible: { categorie: "utility", variables: ["proprietaire", "montant", "mois", "aupres", "boutique", "telephone"] },
  // 📅 12/10/2026, Timo (capture des messages internes « Vous avez été
  // affecté… » → « de cette manière mais amélioré » → « Aa, Ba, Ca, texte
  // ok »). UTILITY : une affectation de travail, rien de commercial.
  // `affectation_chantier` : le technicien ajouté à l'équipe (ou nommé chef),
  // le trou 9 = le numéro du client pour le CHEF seulement (« A a »), « à
  // joindre par le chef d'équipe … » pour les autres.
  affectation_chantier: { categorie: "utility", variables: ["technicien", "role", "installation", "client", "date", "lieu", "position", "equipe", "contact"] },
  // « B a » : retiré de l'équipe, chantier déplacé, chef remplacé (sa
  // précision : « un chef d'équipe remplacé aussi devrait être notifié ») —
  // le trou 3 dit ce qui a changé.
  changement_affectation: { categorie: "utility", variables: ["technicien", "client", "changement"] },
  // « C a » : la VEILLE à 17 h, au chef d'équipe. SERVEUR SEUL
  // (api/rappels-du-soir.js) — aucun écran ne l'envoie.
  rappel_installation: { categorie: "utility", variables: ["chef", "date", "installation", "client", "lieu", "position", "contact", "equipe"] },
  // 📅 Le CLIENT prévenu de la programmation (12/10/2026, « Ab, Bb, Ca ») :
  // « A b » le numéro du chef d'équipe en {{6}} / {{7}} ; « B b » un message à
  // part quand la date est déplacée ; « C a » aucun rappel la veille.
  installation_programmee: { categorie: "utility", variables: ["client", "installation", "date", "lieu", "chef", "telephone_chef"] },
  installation_deplacee: { categorie: "utility", variables: ["client", "installation", "date", "ancienne_date", "lieu", "chef", "telephone_chef"] },
  // 📅 12/10/2026, Timo (« Aa, A2a, Ba, C 14h la veille et le jour même à
  // 7h, Da, Ea, Fb, G toutes, H a ») : l'onglet 📅 Rendez-vous. UTILITY (un
  // rendez-vous de travail, rien de commercial). Les textes sont ceux
  // proposés et acceptés ; `visite_client` porte les contacts de BMI (sa
  // demande : « ajouter les contacts BMI, l'e-mail et le site web »).
  // `rendez_vous_equipe` : un participant ajouté à un rendez-vous pro (« D a ») ;
  // `rendez_vous_modifie` : déplacé, annulé, ou le participant retiré ;
  // `visite_client` : le client prévenu d'une visite, APRÈS une question.
  rendez_vous_equipe: { categorie: "utility", variables: ["employe", "auteur", "objet", "date", "heure", "lieu", "participants"] },
  rendez_vous_modifie: { categorie: "utility", variables: ["employe", "objet", "changement"] },
  visite_client: { categorie: "utility", variables: ["client", "date", "heure", "lieu", "chef", "telephone_chef"] },
  // 12/12/2026 : le même avis au client, avec l'OBJET tapé (installation, dépannage…).
  intervention_client: { categorie: "utility", variables: ["client", "objet", "date", "heure", "lieu", "chef", "telephone_chef"] },
  // « C » : la VEILLE à 14 h et le JOUR MÊME à 7 h. SERVEUR SEUL
  // (api/_rendezVous.js) — aucun écran ne les envoie. Le rappel d'un privé
  // est NEUTRE, sans l'objet (« B a ») : la copie se lit sur le téléphone BMI.
  rappel_rendez_vous: { categorie: "utility", variables: ["employe", "objet", "date", "heure", "lieu", "participants"] },
  rappel_rendez_vous_prive: { categorie: "utility", variables: ["employe", "date", "heure"] },
  // 📅 13/10/2026, Timo (« A a, B b, C ok ») : le CHEF d'une visite reçoit le
  // numéro du client — à la création (`visite_chef`, écran) ET dans les
  // rappels (`rappel_visite_chef`, SERVEUR SEUL). L'organisateur qui ne
  // participe pas ne le reçoit pas (« B b »). Textes acceptés tels quels.
  // Tant que Meta ne les a pas approuvés, le chef reçoit les messages
  // d'avant (sans le numéro) : `rendez_vous_equipe`, `rappel_rendez_vous`.
  // 📤 13/10/2026, Timo (« Aa, Ba, Cb, texte ok ») : la décision du DG sur
  // une dépense, à celui qui l'a saisie. Le rejet (texte accepté tel quel)
  // et la validation (« Cb »). UTILITY ; lignes PRIVÉES dans 📲 WhatsApp.
  // ⚠ Le nom chez YCloud est `depense_rejetee4` (capture Timo, 29/10/2026) :
  // l'application envoyait `depense_rejetee`, introuvable — aucun rejet ne partait.
  depense_rejetee4: { categorie: "utility", variables: ["employe", "montant", "depense", "date", "boutique", "motif", "suite"] },
  depense_validee: { categorie: "utility", variables: ["employe", "montant", "depense", "date", "boutique", "suite"] },
  // 💸 22/10/2026 (« Ab, Bb, Cb, texte ok ») : « Personne — payé directement »
  // — la personne qui a reçu l'argent est prévenue (lib/payeDirectement.js).
  fonds_remis: { categorie: "utility", variables: ["beneficiaire", "montant", "date", "moyen", "pour", "remis_par"] },
  tache_assignee: { categorie: "utility", variables: ["employe", "par", "tache", "details", "echeance"] },
  // 🆕 15/11/2026 (« A a, B a, C b, texte ok ») : un prospect ou un client vient
  // d'être enregistré — au chef d'équipe du commercial, au responsable
  // commercial et aux administrateurs (lib/nouveauContact.js).
  nouveau_contact: { categorie: "utility", variables: ["destinataire", "type", "nom", "tel", "par", "detail"] },
  // 💵 10/11/2026 (« A b, B les trois, C a, D… ») : l'argent remis par le DG
  // DANS le tiroir d'une boutique — au gérant à l'enregistrement, aux
  // administrateurs principaux quand il confirme l'avoir reçu. UTILITY.
  dotation_caisse: { categorie: "utility", variables: ["gerant", "par", "montant", "boutique", "source", "motif"] },
  dotation_caisse_recue: { categorie: "utility", variables: ["admin", "gerant", "montant", "boutique", "quand", "source"] },
  tache_validee: { categorie: "utility", variables: ["employe", "par", "tache"] },
  // 📄 14/10/2026, Timo (« A a CDI, b CDD, B b, C ok, D oui ») : l'attestation de
  // fin de contrat disponible dans l'espace, et l'heure où l'accès se ferme.
  attestation_disponible: { categorie: "utility", variables: ["employe", "document", "date_fermeture", "heure_fermeture", "contact"] },
  visite_chef: { categorie: "utility", variables: ["employe", "auteur", "objet", "date", "heure", "lieu", "client", "telephone_client", "equipe"] },
  rappel_visite_chef: { categorie: "utility", variables: ["employe", "objet", "date", "heure", "lieu", "client", "telephone_client", "equipe"] },
  // ⌛ 15/11/2026 (Timo : « un seul message à relancer entre 13ème et 14ème
  // jour pour informer le client que son proforma expire »). MARKETING (une
  // offre). SERVEUR SEUL (tournée de 7 h) : pas dans MODELES_EN_SERVICE.
  // 📎 EN-TÊTE DOCUMENT (« Texte ok MAIS AUSSI LIER à nouveau le PDF du
  // proforma ») : le PDF est fabriqué et déposé par la tournée elle-même.
  rappel_proforma_expiration: { categorie: "marketing", variables: ["client", "numero", "date", "montant", "fin"], entete: "document" },
  // 🔩 17/11/2026 (Timo : « alerter le client de la panne et de sa résolution »,
  // « textes ok », « A non » : la cause probable ne part JAMAIS). UTILITY : un
  // service sur une installation existante. Deux temps : la panne prise en
  // charge, puis sa résolution (celle-ci peut partir SEULE : une intervention
  // résolue d'un coup n'envoie que « résolue »). lib/interventions.js.
  intervention_ouverte: { categorie: "utility", variables: ["client", "installation", "panne", "technicien"] },
  intervention_resolue: { categorie: "utility", variables: ["client", "installation", "date", "solution"] },
  // 🔔 05/12/2026 (Timo : « un client qui demande si les rails sont disponibles,
  // on dit non… on l'enregistre… dès que le stock reçoit une entrée, il reçoit
  // un message : l'article est disponible, avec le nom de la boutique »).
  // MARKETING (une invitation à acheter). SERVEUR SEUL (la règle de l'attente
  // vit dans lib/attenteArticle.js) : pas dans MODELES_EN_SERVICE.
  article_disponible: { categorie: "marketing", variables: ["client", "article", "boutique", "telephone"] },
  // 📣 25/12/2026 (Timo, « message de masse avec image ») : DEUX modèles à
  // EN-TÊTE IMAGE, créés par lui chez YCloud. Le texte est fixe chez Meta ;
  // l'image change à chaque campagne, et `voeux_image` porte l'occasion et
  // l'année dans ses trous (un seul modèle pour toutes les fêtes).
  offre_image: { categorie: "marketing", variables: ["client"], entete: "image" },
  voeux_image: { categorie: "marketing", variables: ["client", "occasion", "annee"], entete: "image" },
};

export const NOMS_MODELES = Object.keys(MODELES);

// Les modèles qu'un écran a le droit d'envoyer aujourd'hui.
// 22/12/2026 (« je veux file d'attente seulement ») : une RELANCE DE DETTE sans
// réseau va dans la FILE, point — l'administrateur n'a pas la question « ouvrir
// WhatsApp ou garder », et WhatsApp ne s'ouvre pas chez lui.
export const MODELES_FILE_SEULE = ["rappel_dette", "rappel_echeance", "rappel_dettes_total"];
export const MODELES_EN_SERVICE = [
  // 📣 25/12/2026 : les deux modèles de campagne (offre / vœux), en-tête image.
  "offre_image", "voeux_image",
  "devis_disponible", "relance_devis", "devis_valide_paiement", "prise_de_contact",
  // 📎 17/10/2026 : le devis avec son PDF. En service AVANT l'accord de Meta :
  // d'ici là il est refusé, et le devis part par `devis_disponible` (« B a »).
  "devis_pdf",
  // 📎 19/10/2026 : le reçu et la proforma avec leur PDF. En service AVANT
  // l'accord de Meta : d'ici là ils sont refusés, et le reçu en texte ou le
  // modèle `proforma` partent à leur place.
  "recu_pdf", "proforma_pdf",
  // ✏️ 13/11/2026 : la proforma MODIFIÉE renvoyée avec son PDF. En service
  // AVANT l'accord de Meta : d'ici là elle est refusée, et `proforma_pdf`
  // (puis `proforma`) part à sa place — le PDF dit quand même « Modifiée le ».
  "proforma_modifiee_pdf",
  // 🔩 17/11/2026 : les deux avis d'une intervention. En service AVANT l'accord de Meta : refusés d'ici là, la fenêtre le dit.
  "intervention_ouverte", "intervention_resolue",
  // 📋 Dettes, 20/09/2026 (décision « c ») : la relance d'une dette part
  // du numéro BMI. Mis en service AVANT l'accord de Meta (d'ici là, repli
  // sur l'ouverture WhatsApp, refus dit en français) pour éviter un second
  // déploiement le jour de l'accord — **approuvé par Meta le 22/09/2026**,
  // avec `prise_de_contact` et le modèle `espace`.
  "rappel_echeance", "rappel_dette", "rappel_dettes_total",
  // ⚠ `espace` était volontairement NON branché (décision du 21/09 : les
  // identifiants partent à la main). BRANCHÉ le 22/09/2026 au soir, sur sa
  // capture : « le message ne passe pas par le numéro BMI ».
  "espace",
  // 14/10/2026 : `espace_portail`, approuvé par Meta, essayé AVANT `espace`.
  "espace_portail",
  // 23/09/2026 : les deux nouveautés de Timo. En service AVANT l'accord de
  // Meta (d'ici là : repli sur l'ouverture WhatsApp pour le mot de
  // fidélité ; RIEN pour le reçu de vente, qui ne dérange jamais le vendeur).
  "mot_fidelite", "mot_fidelite_simple", "suivi_installation", "recu_vente",
  // 25/09/2026 : le reçu AVEC la liste des articles. Tenté D'ABORD ; tant
  // que Meta ne l'a pas approuvé, l'écran retombe sur `recu_vente`.
  "recu_vente_detail",
  // 13/10/2026 : le reçu d'un DÉPÔT CHANTIER. En service AVANT l'accord de
  // Meta : d'ici là rien ne part (« C b »), et l'écran le dit.
  "recu_depot_chantier",
  // 25/09/2026 : les reçus d'un versement sur une dette et d'une réservation.
  // En service AVANT l'accord de Meta : d'ici là rien ne part, et l'écran le
  // dit discrètement (même règle que le reçu de vente).
  "recu_reglement", "recu_reservation",
  // ✏️ 29/10/2026 : la remise après-vente. En service AVANT l'accord de Meta :
  // d'ici là rien ne part, et l'écran le dit (même règle que le reçu de vente).
  "remise_apres_vente",
  // 📅 30/11/2026 : l'annulation d'une réservation. En service AVANT l'accord de Meta.
  "reservation_annulee",
  // 25/09/2026 : les bons de reprise et de retour. En service AVANT l'accord
  // de Meta : d'ici là rien ne part tout seul, et l'écran le dit.
  "bon_reprise", "bon_retour",
  // 30/09/2026 : la proforma. En service AVANT l'accord de Meta : d'ici là,
  // repli sur l'ouverture WhatsApp d'aujourd'hui (texte complet, PDF à
  // joindre), et le refus se dit en français.
  "proforma",
  // 01/10/2026 : le PV, l'avenant, l'accueil et la relance d'un prospect. En
  // service AVANT l'accord de Meta : d'ici là, repli sur l'ouverture
  // WhatsApp d'aujourd'hui, avec le texte du modèle, et le refus en français.
  "lien_signature_pv", "avenant_reserves", "accueil_prospect", "relance_prospect",
  // 03/10/2026 : l'avis de paiement d'un salaire. En service AVANT l'accord
  // de Meta : d'ici là rien ne part (aucun repli), et l'écran le dit.
  "virement_salaire", "virement_salaire_credit",
  // 31/10/2026 : la relance de confirmation d'un salaire payé (💵 Salaires
  // et la tournée de 7 h). En service AVANT l'accord de Meta : d'ici là le
  // bouton ouvre WhatsApp avec le même texte, la tournée n'envoie rien.
  "rappel_confirmation_salaire",
  // 03/10/2026 : la commission devenue due (envoyée à l'ouverture de
  // l'application par l'administrateur principal, lib/commissionsDues.js).
  "commission_due",
  // 13/11/2026 : la commission PAYÉE (👑 Mon équipe → ✓ Payer). En service
  // AVANT l'accord de Meta : d'ici là rien ne part (aucun repli), et l'écran le dit.
  "commission_payee",
  "paiement_a_valider", "sortie_a_remettre",
  // 03/10/2026 : l'avis d'avancement (👥 Utilisateurs → Salaire).
  "avancement_employe",
  // 07/10/2026 : la part des frais d'installation payée. En service AVANT
  // l'accord de Meta : d'ici là rien ne part (aucun repli), et l'écran le dit.
  "prime_installation_payee",
  // 10/10/2026 : le loyer qui attend le propriétaire (📤 Dépenses → cadre du
  // loyer). En service AVANT l'accord de Meta : d'ici là, repli sur
  // l'ouverture WhatsApp avec le texte du modèle, refus dit en français.
  "loyer_disponible",
  // 31/10/2026 : le rappel au propriétaire déjà prévenu (« 📲 Le rappeler »).
  "rappel_loyer_disponible",
  // 12/10/2026 : l'affectation d'un technicien à un chantier et ses
  // changements (🏠 Clients installés → Programmer). En service AVANT
  // l'accord de Meta : d'ici là rien ne part (aucun repli), et l'écran le dit.
  "affectation_chantier", "changement_affectation",
  // 12/10/2026 : le client prévenu de la programmation et du déplacement.
  "installation_programmee", "installation_deplacee",
  // 12/10/2026 : 📅 Rendez-vous — le participant ajouté, le changement, la
  // visite annoncée au client. En service AVANT l'accord de Meta : d'ici là
  // rien ne part (aucun repli), et l'écran le dit.
  "rendez_vous_equipe", "rendez_vous_modifie", "visite_client", "intervention_client",
  // 13/10/2026 : l'avis au CHEF de la visite, avec le numéro du client. En
  // service AVANT l'accord de Meta : d'ici là, l'avis ordinaire part à sa
  // place (sans le numéro), et l'écran le dit.
  "visite_chef",
  // 13/10/2026 : la décision du DG sur une dépense (rejet, validation). En
  // service AVANT l'accord de Meta : d'ici là rien ne part (aucun repli), et
  // l'écran le dit.
  "depense_rejetee4", "depense_validee", "tache_assignee", "tache_validee",
  // 15/11/2026 : l'avis d'un nouveau prospect / client à l'encadrement. En
  // service AVANT l'accord de Meta : d'ici là rien ne part (aucun repli).
  "nouveau_contact",
  // 22/10/2026 : l'argent remis directement à quelqu'un hors du personnel.
  // Rien ne part d'ici l'accord de Meta, et l'écran le dit.
  "fonds_remis",
  // 14/10/2026 : l'attestation de fin de contrat (geste de l'administrateur
  // principal ; la tournée de 7 h l'envoie aussi pour un CDD). Rien ne part
  // d'ici l'accord de Meta, et l'écran le dit.
  "attestation_disponible",
  // 💵 10/11/2026 : la dotation de caisse. En service AVANT l'accord de
  // Meta : d'ici là rien ne part (aucun repli), et l'écran le dit.
  "dotation_caisse", "dotation_caisse_recue",
  // ⚠ `devis_premier` (un devis ET ses accès en UN message) a été REFUSÉ par
  // Meta le 25/09/2026 — trois fois, sous trois noms (INCORRECT_CATEGORY,
  // en marketing comme en utility) — et supprimé par Timo. Meta ne mélange
  // pas une offre et des accès. Le premier devis part donc en DEUX messages :
  // `espace`, puis `devis_disponible` (voir `accesDejaEnvoyes`).
];

// ---------------------------------------------------------------
// 🔑 LES IDENTIFIANTS D'UN COMPTE QU'ON VIENT DE CRÉER (22/09/2026)
// ---------------------------------------------------------------
// L'ordre des trous est celui du modèle `espace` chez Meta : le nom, puis
// l'identifiant, puis le mot de passe. Intervertir les deux derniers
// enverrait le mot de passe à la place de l'identifiant, et Meta ne s'en
// plaindrait pas — d'où UNE fabrique, lue par le seul chemin d'envoi.
// 🔑 14/10/2026, décision « a » : `espace_portail` d'abord, `espace` en relais
// s'il ne part pas — l'ORDRE d'essai, écrit UNE fois (src/whatsapp.js le lit).
export const MODELES_IDENTIFIANTS = ["espace_portail", "espace"];
export const estModeleIdentifiants = (nom) => MODELES_IDENTIFIANTS.includes(nom);
export function envoiIdentifiants({ nomAffiche, identifiant, motDePasse, modele = "espace" }) {
  return {
    modele: estModeleIdentifiants(modele) ? modele : "espace",
    variables: [String(nomAffiche || "").toUpperCase(), String(identifiant || ""), String(motDePasse || "")],
  };
}

// ---------------------------------------------------------------
// 🔑 LE MESSAGE `espace` DANS LA CONVERSATION 📲 WHATSAPP (23/09/2026)
// ---------------------------------------------------------------
// Timo : « lorsqu'un utilisateur crée un utilisateur dont les infos sont
// envoyées par le WhatsApp BMI à travers l'app, le message ne devrait pas
// être visible pour tout le monde… seuls le créateur et l'administrateur
// peuvent voir le message en clair dans les discussions WhatsApp de BMI ».
// ⚠⚠ LE MOT DE PASSE N'EST JAMAIS ÉCRIT DANS LA CONVERSATION. La ligne
// rangée dans le fil porte le texte du modèle avec ses deux trous MASQUÉS
// (`texteEspaceMasque`) et l'identifiant du compte concerné (`wa_acces`) ;
// c'est l'ÉCRAN qui remplit les trous à l'affichage, pour le créateur et
// l'administrateur seulement, en RECALCULANT le mot de passe depuis la
// fiche (motDePasseConnu, comme « ↻ Renvoyer »). Un simple masque posé sur
// un texte complet aurait laissé le mot de passe descendre sur le téléphone
// de chaque personne qui voit la conversation — masquer n'est pas protéger
// (leçon du numéro de compte, 19/09).
// Le texte est celui du modèle `espace` chez Meta, écrit par Timo.
export const MASQUE_ACCES = "••••••";
export const TEXTE_ESPACE = "Bonjour Mr/Mme {{1}},\n\nBIENVENUE SUR\nhttps://gestion.bmitogo.com\n\nvotre espace avec :\n{{2}} et\n{{3}}\n\nÀ bientôt !\nBMI TOGO — Les bâtiments modernes et intelligents";
// 🔑 14/10/2026 : le texte de `espace_portail` chez Meta, mot pour mot (les
// étoiles mettent les deux codes en GRAS chez le client).
export const TEXTE_ESPACE_PORTAIL = "Bonjour Mr/Mme {{1}},\nBIENVENUE SUR LE PORTAIL GESTION DE BMI\nClick sur 👇🏿\nhttps://gestion.bmitogo.com\n\n*{{2}}* et *{{3}}*\n\nPour tous besoins :\n📧Contact@bmitogo.com\n☎️ +228 99 96 84 88 / +228 91 13 05 11\nWeb: https://www.bmitogo.com\n\nÀ bientôt !\nBMI TOGO — Les bâtiments modernes et intelligents";
// Dans 📲 WhatsApp, la ligne se lit SANS les étoiles (l'écran ne fait pas le
// gras de WhatsApp : elles se liraient telles quelles).
const texteDuModeleAcces = (modele) => (modele === "espace_portail" ? TEXTE_ESPACE_PORTAIL.replace(/\*/g, "") : TEXTE_ESPACE);
export function texteEspace({ nomAffiche, identifiant, motDePasse, modele = "espace" }) {
  return texteDuModeleAcces(modele)
    .replace("{{1}}", String(nomAffiche || "").toUpperCase())
    .replace("{{2}}", String(identifiant || MASQUE_ACCES))
    .replace("{{3}}", String(motDePasse || MASQUE_ACCES));
}
export const texteEspaceMasque = (nomAffiche, modele = "espace") => texteEspace({ nomAffiche, identifiant: MASQUE_ACCES, motDePasse: MASQUE_ACCES, modele });
// Qui lit les codes en clair : l'administrateur, et celui qui a envoyé la
// ligne (le créateur du compte, ou celui qui a cliqué « ↻ Renvoyer »).
export const peutLireAcces = (m, lecteur) => !!(m && m.wa_acces && lecteur
  && (lecteur.role === "admin" || (lecteur.id != null && m.de_id === lecteur.id)));
// Ce que l'écran affiche pour une ligne du fil. `acces` = { identifiant,
// motDePasse } recalculés par l'écran depuis la fiche du client — la règle
// ne reçoit jamais la base. Sans droit, ou sans fiche, le texte masqué.
export function texteAccesAffiche(m, lecteur, acces) {
  if (!m || !m.wa_acces) return m ? m.texte : "";
  if (!peutLireAcces(m, lecteur) || !acces || !acces.identifiant || !acces.motDePasse) return m.texte;
  return texteEspace({ nomAffiche: m.wa_nom, identifiant: acces.identifiant, motDePasse: acces.motDePasse, modele: m.wa_acces.modele });
}

// 🔒 LES REÇUS ET LES BONS NE SE LISENT PAS PAR TOUT LE MONDE (26/09/2026)
// Timo : « les messages des reçus vente et reçu vente détaillé ne doivent pas
// être lus par tout le monde dans l'app BMI… à part celui qui a vendu et les
// administrateurs » → « b : moi seul », « c : reprise et retour aussi ».
// La ligne rangée dans la conversation ne porte PAS le détail (montant,
// articles, paiement) : elle descend chez tout le personnel qui voit la
// conversation, et masquer seulement à l'écran ne protégerait rien. Elle porte
// une phrase neutre et le LIEN vers la vente ; l'écran recompose le détail
// depuis la vente pour qui a le droit : celui qui a envoyé (le vendeur qui a
// encaissé, ou qui a fait le geste) et l'administrateur PRINCIPAL.
// ⚠ Décision « a : non » : les lignes écrites AVANT restent telles quelles.
// 💸 03/10/2026 : l'avis de salaire aussi — un salaire ne se lit pas par les
// collègues qui voient la conversation (celui qui a payé et le principal).
export const MODELES_PRIVES = ["paiement_a_valider", "sortie_a_remettre", "reservation_annulee", "recu_vente", "recu_vente_detail", "recu_depot_chantier", "bon_reprise", "bon_retour", "virement_salaire", "virement_salaire_credit", "rappel_confirmation_salaire", "commission_due", "commission_payee", "avancement_employe", "prime_installation_payee", "depense_rejetee4", "depense_validee", "tache_assignee", "tache_validee", "attestation_disponible", "fonds_remis", "remise_apres_vente", "nouveau_contact"];
const LIGNES_MASQUEES = {
  depense_rejetee4: "🔒 Avis de dépense rejetée envoyé — détail réservé à celui qui l'a envoyé et à l'administrateur principal.",
  depense_validee: "🔒 Avis de dépense validée envoyé — détail réservé à celui qui l'a envoyé et à l'administrateur principal.",
  fonds_remis: "🔒 Avis d'argent remis envoyé — détail réservé à celui qui a saisi la dépense, à celui qui l'a envoyé et à l'administrateur principal.",
  tache_assignee: "🔒 Avis de tâche assignée envoyé — détail réservé à celui qui l'a envoyé et à l'administrateur principal.",
  nouveau_contact: "🔒 Avis de nouveau prospect ou client envoyé — détail réservé à celui qui l'a envoyé et à l'administrateur principal.",
  tache_validee: "🔒 Avis de tâche validée envoyé — détail réservé à celui qui l'a envoyé et à l'administrateur principal.",
  attestation_disponible: "🔒 Avis d'attestation de fin de contrat envoyé — détail réservé à celui qui l'a envoyé et à l'administrateur principal.",
  prime_installation_payee: "🔒 Avis de paiement d'une part d'installation envoyé — détail réservé à celui qui a payé et à l'administrateur principal.",
  reservation_annulee: "🔒 Avis d'annulation de réservation envoyé — détail réservé à celui qui l'a annulée et à l'administrateur principal.",
  remise_apres_vente: "🔒 Avis de remise après-vente envoyé — détail réservé à celui qui l'a accordée et à l'administrateur principal.",
  recu_vente: "🔒 Reçu de vente envoyé au client — détail réservé au vendeur et à l'administrateur principal.",
  recu_vente_detail: "🔒 Reçu de vente envoyé au client — détail réservé au vendeur et à l'administrateur principal.",
  recu_pdf: "🔒 Reçu de vente envoyé au client, 📎 PDF joint — détail réservé au vendeur et à l'administrateur principal.",
  recu_depot_chantier: "🔒 Reçu de dépôt chantier envoyé au client — détail réservé au vendeur et à l'administrateur principal.",
  bon_reprise: "🔒 Bon de reprise envoyé au client — détail réservé à celui qui l'a établi et à l'administrateur principal.",
  bon_retour: "🔒 Bon de retour envoyé au client — détail réservé à celui qui l'a établi et à l'administrateur principal.",
  virement_salaire: "🔒 Avis de paiement de salaire envoyé — détail réservé à celui qui a payé et à l'administrateur principal.",
  virement_salaire_credit: "🔒 Avis de paiement de salaire envoyé — détail réservé à celui qui a payé et à l'administrateur principal.",
  rappel_confirmation_salaire: "🔒 Relance de confirmation de salaire envoyée — détail réservé à celui qui l'a envoyée et à l'administrateur principal.",
  commission_due: "🔒 Avis de commission due envoyé — détail réservé à l'administrateur principal.",
  paiement_a_valider: "🔒 Avis « paiement à valider et à payer » envoyé — détail réservé à celui qui l'a envoyé et à l'administrateur principal.",
  sortie_a_remettre: "🔒 Avis « sortie validée, à remettre » envoyé — détail réservé à celui qui l'a envoyé et à l'administrateur principal.",
  commission_payee: "🔒 Avis de commission payée envoyé — détail réservé à celui qui a payé et à l'administrateur principal.",
  avancement_employe: "🔒 Avis d'avancement envoyé — détail réservé à celui qui l'a envoyé et à l'administrateur principal.",
};
export const lignePrivee = (modele) => MODELES_PRIVES.includes(modele);
// 📎 `recu_pdf` sert trois reçus : celui d'une VENTE est privé (comme
// `recu_vente`), ceux d'un versement et d'une réservation ne le sont pas
// (comme `recu_reglement` / `recu_reservation`). C'est la référence de la
// ligne qui le dit : une vente porte `vente_id`.
export const lignePriveeEnvoi = (modele, ref = {}) => lignePrivee(modele) || (modele === "recu_pdf" && !!(ref && ref.vente_id));
export const ligneMasquee = (modele) => LIGNES_MASQUEES[modele] || "";
// `estPrincipal` est calculé par l'écran (cette règle n'importe rien).
// `enPlus` = d'autres lecteurs permis, calculés par l'écran
// (`lecteursEnPlus`, lib/lignesPrivees.js) : la personne qui a SAISI une
// dépense lit l'avis `fonds_remis` parti à la validation du DG (22/10/2026).
export const peutLireLignePrivee = (m, lecteur, estPrincipal, enPlus = []) => !!(m && m.wa_prive && lecteur
  && (estPrincipal === true || (lecteur.id != null && (m.de_id === lecteur.id || (Array.isArray(enPlus) && enPlus.includes(lecteur.id))))));

// Ce que l'écran dit APRÈS l'envoi des identifiants — UNE phrase pour les
// six écrans qui créent ou renvoient un compte. Un repli muet ressemble à
// une panne (leçon du 19/09) : quand le message n'est pas parti du numéro
// BMI, on dit pourquoi, sauf quand c'est la règle qui joue (formation).
export function messageIdentifiants(nom, r) {
  const qui = String(nom || "").toUpperCase();
  if (r && r.auto) return `✅ Identifiants envoyés du numéro BMI à ${qui}.`;
  const motif = r && r.motif ? String(r.motif) : "";
  if (!motif || motif === MOTIF_FORMATION) return "";
  // ⚠ 29/09/2026 : tout se dit AVANT l'ouverture (`prevenir`), jamais après —
  // la personne serait déjà dans WhatsApp, le message parti.
  return "";
}

// ---------------------------------------------------------------
// CE QU'ON A LE DROIT DE METTRE DANS UN TROU
// ---------------------------------------------------------------
// ⚠ Meta REFUSE une variable qui contient un retour à la ligne, une
// tabulation, ou quatre espaces de suite — et refuse une variable vide.
// Un nom de client copié d'un tableau peut porter tout ça sans qu'on le
// voie. On nettoie donc AVANT d'envoyer, jamais après.
export const LONGUEUR_MAX_VARIABLE = 300;

export function texteVariable(valeur) {
  return String(valeur ?? "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim()
    .slice(0, LONGUEUR_MAX_VARIABLE);
}

// Rend "" si tout va bien, sinon la phrase à montrer.
export function critiqueModele(nom, variables) {
  const m = MODELES[nom];
  if (!m) return `Modèle inconnu : ${nom || "(aucun)"}.`;
  const liste = Array.isArray(variables) ? variables : [];
  if (liste.length !== m.variables.length) {
    return `Le modèle « ${nom} » attend ${m.variables.length} information(s), il en reçoit ${liste.length}.`;
  }
  const vide = m.variables[liste.findIndex((v) => !texteVariable(v))];
  if (vide) return `Il manque « ${vide} » pour envoyer ce message.`;
  return "";
}

// ---------------------------------------------------------------
// LE MUR — un compte ou une donnée de FORMATION n'écrit jamais à un vrai
// client. Ce refus-ci n'est pas une gêne, c'est la règle du 04/09.
// ⚠ C'est l'espace de la DONNÉE qui décide, jamais celui de la personne qui
// clique : l'administrateur principal est un compte RÉEL même quand il
// regarde la formation (leçon de `retenueOutilPourPrime`, 18/09/2026).
// L'écran passe donc l'espace du DEVIS, pas le sien.
// ---------------------------------------------------------------
export const MOTIF_FORMATION = "Espace formation : aucun vrai message WhatsApp ne part d'ici.";

// ⚠ Le premier message d'un client porte ses identifiants — voir
// `clientDejaContacte` plus bas. Ce n'est pas une panne, c'est une règle :
// le motif le dit, pour qu'on ne le prenne pas pour un défaut.
export const MOTIF_PREMIER_CONTACT = "Premier message à ce client : il porte ses identifiants, il part de votre WhatsApp.";

// ⚠⚠ DEUX SORTES DE MOTIFS, ET ILS NE SE DISENT PAS PAREIL (19/09/2026,
// Timo : « quand je clique sur relancer, ça ouvre le WhatsApp sur
// l'ordinateur »). Le repli marchait — mais le motif était CALCULÉ puis JETÉ,
// donc personne ne pouvait savoir si c'était voulu ou si quelque chose
// n'allait pas. **Un repli muet ressemble à une panne.**
//   • ATTENDU (formation, premier contact) : c'est la règle qui joue, tout
//     va bien, on ne dérange personne avec une fenêtre.
//   • TOUT LE RESTE (serveur pas configuré, modèle pas encore approuvé,
//     réseau, numéro illisible) : ça SE DIT, sinon on cherche à l'aveugle.
export const MOTIFS_ATTENDUS = [MOTIF_FORMATION, MOTIF_PREMIER_CONTACT];
export const motifAttendu = (motif) => MOTIFS_ATTENDUS.includes(String(motif || ""));

export function critiqueEnvoiAuto({ modele, variables, tel, espaceFormation, premierContact = false, enLigne = true, avecDocument = false }) {
  if (espaceFormation) return MOTIF_FORMATION;
  if (premierContact) return MOTIF_PREMIER_CONTACT;
  if (!MODELES_EN_SERVICE.includes(modele)) return `Le modèle « ${modele} » n'est pas encore en service.`;
  if (!String(tel || "").replace(/\D/g, "")) return "Ce client n'a pas de numéro de téléphone enregistré.";
  if (!enLigne) return "Pas de connexion : le message ne peut pas partir du numéro BMI.";
  if (modeleAvecDocument(modele) && !avecDocument) return MOTIF_PDF_MANQUANT;
  if (modeleAvecImage(modele) && !avecDocument) return MOTIF_IMAGE_MANQUANTE;
  return critiqueModele(modele, variables);
}

// 📎 Un modèle à EN-TÊTE DOCUMENT (17/10/2026, `devis_pdf`) ne part jamais
// sans son fichier : Meta le refuserait, et le client recevrait « en pièce
// jointe » sans pièce jointe. Le serveur le revérifie lui aussi.
export const modeleAvecDocument = (nom) => (MODELES[String(nom || "")] || {}).entete === "document";
// 📣 Un modèle à EN-TÊTE IMAGE (25/12/2026, campagnes) ne part jamais sans le
// numéro de son image, déposée UNE fois chez WhatsApp pour toute la campagne.
export const modeleAvecImage = (nom) => (MODELES[String(nom || "")] || {}).entete === "image";
export const MOTIF_IMAGE_MANQUANTE = "L'image de la campagne n'a pas été préparée : choisissez-la d'abord.";
export const MOTIF_PDF_MANQUANT = "Le PDF du devis n'a pas pu être préparé sur cet appareil.";

// ---------------------------------------------------------------
// CE QUE CHAQUE MODÈLE REÇOIT
// ---------------------------------------------------------------
// Le DOMAINE en un mot, celui du CLIENT — jamais celui du code (« garage »
// est notre mot, le sien est « portail »). Il ne doit jamais être vide :
// une variable vide fait refuser l'envoi.
export function domaineDevis(devis) {
  const t = devis?.type_devis || "solaire";
  if (t === "garage") return "portail";
  if (t === "autre") return texteVariable(devis?.besoins?.categorie) || "installation";
  return "solaire";
}

// Le nom qu'on écrit au client : son nom d'état civil, pas son identifiant.
export const nomPourClient = (compte) => texteVariable(compte?.nom_base || compte?.nom);

// 📄 LE DEVIS EST PRÊT (premier envoi).
// 📋 08/10/2026 : un devis qui porte des éléments « cf. visite » n'a qu'un
// total PROVISOIRE — le trou du montant le dit (le texte du modèle chez Meta
// ne change pas). La marque `cf_visite` est lue ici sans import (ce fichier
// n'en a aucun ; la règle vit dans lib/devisCfVisite.js).
export const SUITE_MONTANT_CF_VISITE = " (hors éléments à chiffrer après la visite)";
// 📎 17/10/2026 : `avecPdf` choisit `devis_pdf` (mêmes trois trous, le PDF en
// en-tête) — la case « 📎 Joindre le PDF du devis ». UNE fabrique pour les
// deux modèles : les trous ne peuvent pas diverger.
// Son texte (`TEXTE_DEVIS_PDF`) est plus bas, après le bloc des contacts BMI.
export function envoiDevisDisponible({ devis, compte, fmt, avecPdf = false }) {
  const partiel = (Array.isArray(devis?.lignes) ? devis.lignes : []).some((l) => l && l.cf_visite);
  return {
    modele: avecPdf ? "devis_pdf" : "devis_disponible",
    variables: [nomPourClient(compte), domaineDevis(devis), texteVariable(`${fmt(devis?.total)}${partiel ? SUITE_MONTANT_CF_VISITE : ""}`)],
  };
}

// ⌛ LA RELANCE AUTOMATIQUE À 8 JOURS — le texte de Timo, mot pour mot chez
// Meta (26/09/2026). Les dates arrivent déjà en JJ/MM/AAAA.
export const TEXTE_RELANCE_EXPIRATION =
  "Bonjour {{1}}, votre devis BMI TOGO {{2}} de {{3}}, établi le {{4}}, est valable jusqu'au {{5}}. "
  + "Passé cette date, les prix devront être confirmés. Pour le valider, ouvrez votre espace sur "
  + "gestion.bmitogo.com ou répondez simplement à ce message. Merci de votre confiance. BMI TOGO";
export function envoiRelanceExpiration({ devis, compte, fin, fmt, dFR }) {
  return {
    modele: "relance_devis_expiration",
    variables: [nomPourClient(compte), domaineDevis(devis), texteVariable(fmt(devis?.total)), texteVariable(dFR(devis?.date)), texteVariable(dFR(fin))],
  };
}

// ⌛ LE RAPPEL D'EXPIRATION D'UNE PROFORMA (15/11/2026) — le texte proposé le
// 14/11 et accepté par Timo (« Texte ok »), avec le PDF de la proforma en
// EN-TÊTE DOCUMENT du modèle chez YCloud.
// Les dates arrivent déjà en JJ/MM/AAAA ; une proforma modifiée dit
// « 10/11/2026, modifiée le 13/11/2026 » dans le trou de la date.
export const TEXTE_RAPPEL_PROFORMA =
  "Bonjour {{1}}, votre proforma BMI TOGO N° {{2}} du {{3}}, d'un montant de {{4}}, est valable jusqu'au {{5}}. "
  + "Passé cette date, elle devient caduque et les prix devront être confirmés. Pour en profiter, passez en boutique "
  + "ou répondez simplement à ce message. Merci de votre confiance. BMI TOGO";
export function envoiRappelProforma({ proforma, fin, fmt, dFR }) {
  if (!proforma || !proforma.numero || !fin) return null;
  const modif = proforma.modifie_le ? dFR(String(proforma.modifie_le).slice(0, 10)) : "";
  return {
    modele: "rappel_proforma_expiration",
    variables: [texteVariable(proforma.client) || "cher client", texteVariable(proforma.numero),
      dateProformaPourMessage(dFR(proforma.date), modif), texteVariable(fmt(proforma.total)), texteVariable(dFR(fin))],
  };
}

// 🔧 LE RAPPEL D'ENTRETIEN — le texte validé par Timo (« 5d texte ok »),
// mot pour mot chez Meta (26/09/2026).
export const TEXTE_RAPPEL_ENTRETIEN =
  "Bonjour {{1}}, l'entretien de votre installation {{2}} est prévu le {{3}}. "
  + "Un technicien BMI TOGO vous contactera pour fixer l'heure. Pour changer la date, "
  + "répondez simplement à ce message. BMI TOGO";
// « Solaire résidentiel » → « solaire résidentiel » ; « Autre » ou rien →
// « BMI TOGO » (« votre installation BMI TOGO ») : Meta refuse un trou vide.
export const installationPourRappel = (type) => {
  const t = String(type || "").trim();
  if (!t || /^autre$/i.test(t)) return "BMI TOGO";
  return texteVariable(t.charAt(0).toLowerCase() + t.slice(1));
};
export const TEXTE_RAPPEL_ENTRETIEN_TECHNICIEN =
  "Bonjour {{1}}, l'entretien de votre installation {{2}} est prévu le {{3}}. "
  + "Le technicien BMI TOGO désigné est {{4}} ({{5}}) : il vous contactera pour fixer l'heure. "
  + "Pour changer la date, répondez simplement à ce message. BMI TOGO";
// Le technicien n'est nommé que s'il est joignable (un numéro lisible) : sinon,
// le message d'avant.
export function envoiRappelEntretien({ chantier, compte, dFR, technicien }) {
  const tel = technicien && String(technicien.tel || "").replace(/\D/g, "").length >= 8 ? texteVariable(technicien.tel) : "";
  const nomTech = technicien ? texteVariable(technicien.nom_complet || technicien.nom) : "";
  if (tel && nomTech) {
    const nom = compte ? nomPourClient(compte) : texteVariable(`${chantier?.prenom || ""} ${chantier?.nom || ""}`.trim());
    return { modele: "rappel_entretien_technicien", variables: [nom, installationPourRappel(chantier?.type_installation), texteVariable(dFR(chantier?.date_entretien)), nomTech, tel] };
  }
  return envoiRappelEntretienSimple({ chantier, compte, dFR });
}
export function envoiRappelEntretienSimple({ chantier, compte, dFR }) {
  const nom = compte ? nomPourClient(compte) : texteVariable(`${chantier?.prenom || ""} ${chantier?.nom || ""}`.trim());
  return {
    modele: "rappel_entretien",
    variables: [nom, installationPourRappel(chantier?.type_installation), texteVariable(dFR(chantier?.date_entretien))],
  };
}

// 🔩 LES DEUX AVIS D'UNE INTERVENTION (17/11/2026) — « textes ok » (Timo). C'est
// CE texte qui se crée chez Meta, mot pour mot. ⚠ La CAUSE probable n'y est
// jamais (décision « A non ») : seulement la panne, puis la solution.
export const TEXTE_INTERVENTION_OUVERTE =
  "Bonjour {{1}}, BMI TOGO a pris en charge l'incident signalé sur votre installation {{2}} : {{3}}. "
  + "{{4}} s'en occupe. Nous vous tenons informé.";
export const TEXTE_INTERVENTION_RESOLUE =
  "Bonjour {{1}}, l'incident sur votre installation {{2}} est résolu le {{3}} : {{4}}. "
  + "N'hésitez pas à nous contacter si besoin.";
const clientDeIntervention = (chantier, compte) => (compte ? nomPourClient(compte) : texteVariable(`${chantier?.prenom || ""} ${chantier?.nom || ""}`.trim()) || "cher client");
export function envoiInterventionOuverte({ chantier, compte, intervention }) {
  if (!intervention || !String(intervention.panne || "").trim()) return null;
  return {
    modele: "intervention_ouverte",
    variables: [clientDeIntervention(chantier, compte), installationPourRappel(chantier?.type_installation),
      texteVariable(intervention.panne), texteVariable(intervention.technicien_nom) || "Un technicien BMI TOGO"],
  };
}
export function envoiInterventionResolue({ chantier, compte, intervention, dFR }) {
  if (!intervention || !String(intervention.solution || "").trim()) return null;
  return {
    modele: "intervention_resolue",
    variables: [clientDeIntervention(chantier, compte), installationPourRappel(chantier?.type_installation),
      texteVariable(dFR(intervention.resolu_le || intervention.date)), texteVariable(intervention.solution)],
  };
}

// 🔧 LE RAPPEL DU SOLDE D'UNE POSE — le texte de Timo (29/09/2026), deux
// fautes de frappe corrigées (« Veuillez », « comme » après la virgule) et le
// lien écrit en clair. C'est CE texte qui se crée chez Meta, mot pour mot.
export const TEXTE_RAPPEL_SOLDE_POSE =
  "Bonjour {{1}},\nIci BMI Togo.\n"
  + "Les travaux de pose ont été réceptionnés le {{2}}. Il reste {{3}} à régler sur un total de {{4}}, "
  + "comme prévu au contrat (solde dans les 3 jours après la réception).\n"
  + "Vous pouvez passer en boutique ou répondre directement à ce message.\n"
  + "Pour toute préoccupation, veuillez écrire à :\n📧 contact@bmitogo.com\n\n"
  + "Ou appeler :\n📞 +228 99 96 84 88 / +228 91 13 05 11\n\n"
  + "www.bmitogo.com\n\n"
  + "BMI TOGO — Les bâtiments modernes et intelligents\n💙💚 Merci de faire partie de nos clients !";
// Trous : nom, date de RÉCEPTION (le PV), reste, total. Soldée → null.
export function envoiRappelSoldePose({ dette, compte, chantier, fmt, dFR }) {
  const total = Number(dette?.montant || 0);
  const reste = Math.max(0, total - Number(dette?.paye || 0));
  if (reste <= 0 || !chantier?.receptionne_le) return null;
  const nom = nomPourClient(compte) || texteVariable(dette?.client);
  return {
    modele: "rappel_solde_pose",
    variables: [nom, texteVariable(dFR(chantier.receptionne_le)), texteVariable(fmt(reste)), texteVariable(fmt(total))],
  };
}

// ⭐ LA DEMANDE D'AVIS — le texte de Timo, mot pour mot chez Meta (26/09/2026).
// Le mot « INSTALLATION » en capitales est le sien.
export const TEXTE_DEMANDE_AVIS =
  "Bonjour {{1}},\nMerci d'avoir confié votre INSTALLATION {{2}} à BMI TOGO.\n"
  + "Votre avis compte beaucoup pour nous et aide d'autres clients à nous faire confiance.\n"
  + "Pouvez-vous prendre une minute pour le partager ici : {{3}}\nMerci ! BMI TOGO";
export function envoiDemandeAvis({ chantier, compte, lien }) {
  const nom = compte ? nomPourClient(compte) : texteVariable(`${chantier?.prenom || ""} ${chantier?.nom || ""}`.trim());
  return {
    modele: "demande_avis",
    variables: [nom, installationPourRappel(chantier?.type_installation), texteVariable(lien)],
  };
}

// 📲 LA RELANCE — le modèle DÉPEND DU STATUT, comme le texte d'aujourd'hui
// (`texteRelanceDevis`, lib/comptesClients.js) : un devis proposé se relance,
// un devis validé se règle. Payé, rejeté, en demande de modification : rien
// ne part (c'est déjà la règle du 09/09/2026).
export function envoiRelanceDevis({ devis, compte, fmt, dFR }) {
  const statut = devis?.statut || "propose";
  if (statut === "propose") {
    return {
      modele: "relance_devis",
      variables: [nomPourClient(compte), domaineDevis(devis), texteVariable(fmt(devis?.total)), texteVariable(dFR(devis?.date))],
    };
  }
  if (statut === "valide") {
    return {
      modele: "devis_valide_paiement",
      variables: [
        nomPourClient(compte),
        texteVariable(fmt(devis?.total)),
        texteVariable(devis?.contrat_numero) || "en cours",
        texteVariable(devis?.boutique_paiement || devis?.boutique) || "BMI TOGO",
      ],
    };
  }
  return null;
}

// ---------------------------------------------------------------
// 📋 LA RELANCE D'UNE DETTE (20/09/2026, décision « c » de Timo)
// ---------------------------------------------------------------
// Capture Timo, 20/09/2026 : « la relance de dette ouvre encore le WhatsApp
// sur l'ordinateur ». Ce n'était pas un défaut — ça n'avait jamais été
// construit : l'étape 1 du 19/09 ne portait que sur les DEVIS. Il a tranché
// « c » : un modèle pour une dette ordinaire, ET `rappel_echeance` branché
// sur les plans de règlement.
//
// ⚠⚠ DEUX MODÈLES, UNE SEULE RÈGLE POUR CHOISIR — et c'est tout l'intérêt.
// Une dette ORDINAIRE n'a pas d'échéance : lui en inventer une serait
// écrire une date fausse dans un message à un client. Une dette adossée à
// un PLAN DE RÈGLEMENT accepté en a de vraies : c'est là, et seulement là,
// que `rappel_echeance` a un sens.
//
// ⚠ L'échéance est CALCULÉE PAR L'ÉCRAN (lib/reglement.js, `prochaineEcheance`)
// et passée ici. Cette fonction ne va chercher ni devis ni chantier : une
// règle pure qui reçoit une table entière et la PARCOURT est un passage de
// mur en puissance (leçon payée deux fois le 18/09).
export function envoiRappelDette({ dette, compte, echeance, fmt, dFR }) {
  const total = Number(dette?.montant || 0);
  const reste = Math.max(0, total - Number(dette?.paye || 0));
  // Une dette soldée ne se relance pas : ce serait réclamer de l'argent déjà reçu.
  if (reste <= 0) return null;
  const nom = nomPourClient(compte) || texteVariable(dette?.client);
  if (echeance && echeance.date) {
    return {
      modele: "rappel_echeance",
      variables: [
        nom,
        texteVariable(dFR(echeance.date)),
        texteVariable(fmt(echeance.montant)),
        texteVariable(fmt(reste)),
        texteVariable(dette?.boutique) || "BMI TOGO",
      ],
    };
  }
  return {
    modele: "rappel_dette",
    variables: [nom, texteVariable(dFR(dette?.date)), texteVariable(fmt(reste)), texteVariable(fmt(total))],
  };
}

// 👤 20/12/2026 : le TOTAL des dettes en cours d'un client — LE TEXTE QUE TIMO
// A CRÉÉ chez YCloud (nom `rappel_dettes_total`), recopié MOT POUR MOT (les deux fautes de
// frappe du premier jet — « regler », « trasfert mobil » — corrigées le 20/12/2026, ici ET chez YCloud) : c'est ce que le client reçoit.
// Son bouton « site web » (lien statique) n'est pas dans le texte.
export const TEXTE_RAPPEL_DETTES_TOTAL =
  "Bonjour {{1}}\nVoici le point de votre compte chez BMI TOGO :\n"
  + "{{2}} dette(s) en cours, pour un total de {{3}} restant à régler.\n"
  + "Vous pouvez passer en boutique pour régler ou payer par un transfert mobile ou bancaire\n\n"
  + "Merci de votre confiance. BMI TOGO\n"
  + "Pour toute question :\ne-mail : contact@bmitogo.com\ntél : +228 99 96 84 88 / +228 91 13 05 11\n\n"
  + "Merci de votre confiance.\nBMI TOGO — Les bâtiments modernes et intelligents";
export function envoiRappelDettesTotal({ client, compte, nb, total, fmt }) {
  if (!(Number(nb) >= 1) || !(Number(total) > 0)) return null;
  const nom = nomPourClient(compte) || texteVariable(client);
  return { modele: "rappel_dettes_total", variables: [nom, String(Math.round(Number(nb))), texteVariable(fmt(Number(total)))] };
}
export const texteRappelDettesTotal = (envoi) => (envoi ? envoi.variables.reduce((x, v, i) => x.replace(`{{${i + 1}}}`, v), TEXTE_RAPPEL_DETTES_TOTAL) : "");

// ⚠ LE TEXTE DE REPLI EST CELUI DU MODÈLE, MOT POUR MOT : quand l'envoi
// automatique ne passe pas, le client doit recevoir EXACTEMENT la même
// chose par l'ouverture WhatsApp. Deux textes qui divergent, c'est un
// client qui reçoit deux versions de la même relance selon le jour.
export function texteRappelDette({ dette, compte, fmt, dFR }) {
  const total = Number(dette?.montant || 0);
  const reste = Math.max(0, total - Number(dette?.paye || 0));
  const nom = nomPourClient(compte) || texteVariable(dette?.client);
  return [
    `Bonjour ${nom}, ici BMI Togo.`,
    `Concernant votre achat du ${dFR(dette?.date)}, il reste ${fmt(reste)} à régler sur un total de ${fmt(total)}.`,
    `Vous pouvez passer en boutique ou répondre directement à ce message.`,
    `Merci de votre confiance. BMI Togo`,
  ].join("\n");
}

export function texteRappelEcheance({ dette, compte, echeance, fmt, dFR }) {
  const reste = Math.max(0, Number(dette?.montant || 0) - Number(dette?.paye || 0));
  const nom = nomPourClient(compte) || texteVariable(dette?.client);
  return [
    `Bonjour ${nom}, une échéance de votre plan de règlement BMI TOGO arrive le ${dFR(echeance?.date)}.`,
    `Montant attendu : ${fmt(echeance?.montant)}`,
    `Reste à régler : ${fmt(reste)}`,
    `Vous pouvez régler à la boutique ${dette?.boutique || "BMI TOGO"} ou répondre à ce message.`,
    `Merci de votre confiance. BMI Togo`,
  ].join("\n");
}

// Le texte de repli qui correspond au modèle choisi — écrit UNE fois, pour
// qu'aucun écran n'ait à savoir lequel des deux part.
export const texteRappel = ({ dette, compte, echeance, fmt, dFR }) =>
  (echeance && echeance.date)
    ? texteRappelEcheance({ dette, compte, echeance, fmt, dFR })
    : texteRappelDette({ dette, compte, fmt, dFR });

// ---------------------------------------------------------------
// LE PREMIER MESSAGE PART TOUJOURS À LA MAIN
// ---------------------------------------------------------------
// ⚠ Le tout premier devis d'un client porte SES IDENTIFIANTS — et un modèle
// ne peut pas les porter (leçon 2 plus haut). Si l'envoi automatique prenait
// la main dès le premier devis, le client recevrait un lien vers un espace
// où il ne saurait pas entrer. Tant qu'il n'a pas reçu ses codes, on ouvre
// WhatsApp comme avant, et c'est le vendeur qui envoie.
//
// « Il les a déjà » se lit sur deux traces, et il suffit d'UNE : il porte un
// AUTRE devis (il en a donc déjà reçu un), ou il a déjà ouvert l'application
// (le mot d'accueil est daté sur sa fiche).
export function clientDejaContacte(compte, devisId) {
  if (!compte) return false;
  if (compte.info_donnees_le) return true;
  return (compte.devis || []).some((d) => d && d.id !== devisId);
}

// 🔑 SES ACCÈS SONT-ILS DÉJÀ PARTIS ? (25/09/2026, Timo : « un nouveau
// client… les accès s'envoient avec le modèle espace et, à une seconde
// phase, le devis avec devis disponible »). Oui si le client a déjà été
// contacté (règle ci-dessus), OU si un message `espace` lui est parti du
// numéro BMI — la ligne qu'il laisse dans 📲 WhatsApp porte
// `wa_acces.client_id` (création du compte, « ↻ Renvoyer ses accès »).
// Sans ce second signe, un client créé la veille recevrait ses accès deux
// fois — et on paierait deux fois.
// ⚠ Reçoit la LISTE des messages, jamais la base : on y cherche une marque,
// on ne parcourt rien d'autre.
export function accesDejaEnvoyes(compte, devisId, messages) {
  if (clientDejaContacte(compte, devisId)) return true;
  if (!compte || !compte.id) return false;
  return (Array.isArray(messages) ? messages : []).some((m) => m && m.wa_acces && m.wa_acces.client_id === compte.id);
}

// ---------------------------------------------------------------
// LA TRACE — ce qui se lit sous la ligne du devis
// ---------------------------------------------------------------
// ⚠ Elle dit « remis à WhatsApp », PAS « lu ». Savoir qu'un client a lu
// demande que Meta nous rappelle (une adresse de retour qui n'existe pas
// encore) : l'écrire aujourd'hui serait rassurer à tort.
// ⚠⚠ ELLE PORTE L'IDENTIFIANT DE L'ENVOYEUR, PAS SEULEMENT SON NOM
// (défaut du 20/09/2026). L'étape 2 s'en sert pour ranger la réponse du
// client « dans l'espace du personnel qui a écrit » : avec le nom seul,
// aucune conversation ne trouvait son propriétaire. Un nom est un
// affichage, un identifiant est une personne — et deux employés peuvent
// porter le même nom (l'histoire des deux ESSO, le matin même).
// ---------------------------------------------------------------
// LE MÊME TEXTE, QUAND LE NUMÉRO BMI N'A PAS PU L'ENVOYER
// ---------------------------------------------------------------
// ⚠ MOT POUR MOT celui du modèle approuvé : le client doit recevoir la
// MÊME chose, que le message parte du numéro BMI ou du téléphone du
// vendeur. Deux textes finiraient par diverger, et c'est le client qui
// verrait la différence.
export function texteContact({ client, auteur, sujet }) {
  return [
    `Bonjour ${String(client || "").trim() || "cher client"}, c'est ${String(auteur || "").trim()} de BMI Togo.`,
    `Nous revenons vers vous concernant ${String(sujet || "").trim()}.`,
    "Répondez simplement à ce message et nous poursuivrons notre échange ici.",
    "Merci et à bientôt. BMI Togo",
  ].join("\n");
}

// 👥 `pour` / `pour_id` (12/10/2026) : le devis envoyé par l'administrateur
// ou le responsable commercial POUR un commercial — la conversation du client
// revient à ce commercial (« c'est lui qui a trouvé le client »).
export function traceEnvoi({ modele, par, par_id, quand, heure, id, pour, pour_id }) {
  return {
    modele: String(modele || ""),
    le: String(quand || ""),
    heure: String(heure || ""),
    par: String(par || ""),
    par_id: String(par_id || ""),
    id: String(id || ""),
    canal: "whatsapp_bmi",
    ...(pour_id && pour_id !== par_id ? { pour: String(pour || ""), pour_id: String(pour_id) } : {}),
  };
}

export function libelleTrace(trace) {
  if (!trace || !trace.le) return "";
  const qui = `${trace.par ? ` par ${trace.par}` : ""}${trace.pour ? ` pour ${trace.pour}` : ""}`;
  const quand = trace.heure ? `${trace.le} à ${trace.heure}` : trace.le;
  return `📲 Envoyé du numéro BMI le ${quand}${qui}`;
}

// ---------------------------------------------------------------
// 📲 LA LIGNE D'UN ENVOI PAR MODÈLE DANS LA CONVERSATION (23/09/2026)
// ---------------------------------------------------------------
// Timo : « pourquoi les discussions de relance n'apparaissent pas comme
// discussion récente ?… elles ne remontent pas ». Vérifié : un devis, une
// relance de devis, un rappel de dette partaient du numéro BMI SANS écrire
// une ligne dans la conversation — seule une trace sur le devis ou la
// dette. Or 📲 WhatsApp classe une conversation par son DERNIER message :
// elle ne bougeait pas, et celui qui l'ouvrait ne voyait même pas que la
// relance était partie.
//
// Cette règle rend la phrase à écrire dans le fil, d'après le modèle et
// les mots qui ont rempli ses trous (les mêmes que Meta a reçus, déjà
// formatés). ⚠ JAMAIS UN SECRET : le modèle `espace` a SA règle (trous
// masqués, `texteEspaceMasque`) et n'entre pas ici ; `prise_de_contact`
// écrit déjà son vrai texte. Un modèle inconnu rend "" : on n'invente pas
// une phrase. ⚠ La ligne DIT ce qui est parti, jamais « livré » ni « lu ».
const LIGNES_ENVOI = {
  devis_disponible: ([client, domaine, montant]) => `Devis ${domaine} de ${montant} envoyé à ${client}.`,
  devis_pdf: ([client, domaine, montant]) => `Devis ${domaine} de ${montant} envoyé à ${client}, 📎 PDF joint.`,
  recu_pdf: ([client, numero, date, detail]) => `Reçu N° ${numero} du ${date} envoyé à ${client}, 📎 PDF joint — ${detail}`,
  proforma_pdf: ([client, numero, date, montant, fin]) => `Proforma N° ${numero} du ${date} (${montant}, valable jusqu'au ${fin}) envoyée à ${client}, 📎 PDF joint.`,
  proforma_modifiee_pdf: ([client, numero, date, montant, fin]) => `Proforma N° ${numero} modifiée le ${date} (nouveau montant ${montant}, valable jusqu'au ${fin}) renvoyée à ${client}, 📎 PDF joint.`,
  relance_devis: ([client, domaine, montant, date]) => `Relance du devis ${domaine} de ${montant} (envoyé le ${date}) à ${client}.`,
  demande_avis: ([client, installation]) => `Demande d'avis Google envoyée à ${client} (installation ${installation}).`,
  rappel_entretien: ([client, installation, date]) => `Rappel automatique de l'entretien de l'installation ${installation} de ${client}, prévu le ${date}.`,
  rappel_entretien_technicien: ([client, installation, date, technicien]) => `Rappel automatique de l'entretien de l'installation ${installation} de ${client}, prévu le ${date} (technicien : ${technicien}).`,
  intervention_ouverte: ([client, installation, panne, technicien]) => `Intervention prise en charge sur l'installation ${installation} de ${client} : ${panne} (${technicien}).`,
  intervention_resolue: ([client, installation, date, solution]) => `Intervention résolue le ${date} sur l'installation ${installation} de ${client} : ${solution}`,
  offre_image: ([client]) => `📣 Campagne : offre avec image envoyée à ${client}.`,
  voeux_image: ([client, occasion]) => `📣 Campagne : vœux avec image envoyés à ${client} (${occasion}).`,
  article_disponible: ([client, article, boutique, tel]) => `Article disponible : ${client} prévenu que ${article} est disponible à ${boutique}${tel ? ` (tél. ${tel})` : ""}.`,
  rappel_proforma_expiration: ([client, numero, date, montant, fin]) => `Rappel automatique : la proforma N° ${numero} du ${date} (${montant}) de ${client} expire le ${fin}, 📎 PDF joint.`,
  relance_devis_expiration: ([client, domaine, montant, date, fin]) => `Relance automatique du devis ${domaine} de ${montant} (établi le ${date}) à ${client} : offre valable jusqu'au ${fin}.`,
  devis_valide_paiement: ([client, montant, contrat, boutique]) => `Devis validé de ${montant} (contrat ${contrat}) : merci envoyé à ${client}, paiement en boutique ${boutique}.`,
  rappel_echeance: ([client, date, montant, reste, boutique]) => `Rappel d'échéance du ${date} à ${client} : ${montant} attendu, reste à régler ${reste} (boutique ${boutique}).`,
  rappel_dettes_total: ([client, nombre, total]) => `Total des dettes rappelé à ${client} : ${nombre} dette(s) en cours, ${total} restant à régler.`,
  rappel_dette: ([client, date, reste, total]) => `Rappel de dette à ${client} : reste ${reste} à régler sur ${total} (achat du ${date}).`,
  rappel_solde_pose: ([client, date, reste, total]) => `Rappel automatique du solde de pose à ${client} : reste ${reste} à régler sur ${total} (réception le ${date}).`,
  mot_fidelite: ([client]) => `Mot de fidélité envoyé à ${client}.`,
  mot_fidelite_simple: ([client]) => `Mot de fidélité envoyé à ${client}.`,
  suivi_installation: ([client, installation, autres]) => `Mot de suivi envoyé à ${client} : son installation ${installation} ; autres projets proposés : ${autres}.`,
  recu_vente: ([client, date, boutique, recu, montant, paiement]) => `Reçu N° ${recu} envoyé à ${client} : achat du ${date} à ${boutique}, ${montant}, ${paiement}.`,
  recu_vente_detail: ([client, date, boutique, recu, articles, montant, paiement]) => `Reçu N° ${recu} envoyé à ${client} : achat du ${date} à ${boutique} (${articles}), ${montant}, ${paiement}.`,
  recu_depot_chantier: ([client, date, boutique, recu, montant, paiement]) => `Reçu de dépôt chantier N° ${recu} envoyé à ${client} : dépôt du ${date} à ${boutique}, devis de ${montant}, ${paiement}.`,
  recu_reglement: ([client, montant, date, paiement, numero, situation]) => `Reçu de versement N° ${numero} envoyé à ${client} : ${montant} le ${date} (${paiement}), ${situation}.`,
  recu_reservation: ([client, date, boutique, numero, montant, situation]) => `Reçu de réservation N° ${numero} envoyé à ${client} : ${montant} le ${date} à ${boutique}, ${situation}.`,
  reservation_annulee: ([client, numero, situation]) => `Annulation de la réservation N° ${numero} annoncée à ${client} : ${situation}`,
  remise_apres_vente: ([client, montant, numero, motif, situation]) => `Remise après-vente de ${montant} accordée à ${client} sur le reçu N° ${numero} (${motif}) — ${situation}.`,
  bon_reprise: ([, , , numero, date, recu, client, article, motif, valeur, reglement]) => `Bon de reprise N° ${numero} envoyé à ${client} : ${article} repris le ${date} (reçu ${recu}), motif : ${motif}, valeur ${valeur}. ${reglement}.`,
  proforma: ([client, numero, date, boutique, articles, total, fin]) => `Proforma N° ${numero} envoyée à ${client} : ${articles}, total ${total}, du ${date} (${boutique}), valable jusqu'au ${fin}.`,
  // ⚠ Le CODE du lien n'est jamais écrit dans le fil : c'est une clé de
  // signature, le personnel qui lit la conversation n'en a pas besoin.
  lien_signature_pv: ([client, installation]) => `Lien de signature du PV envoyé à ${client} (installation ${installation}).`,
  avenant_reserves: ([client, pv]) => `Lien de signature de l'avenant de levée de réserves (PV N° ${pv}) envoyé à ${client}.`,
  accueil_prospect: ([client]) => `Message d'accueil envoyé au prospect ${client}.`,
  relance_prospect: ([client, auteur, projet]) => `Relance du prospect ${client} par ${auteur} : son projet ${projet}.`,
  anniversaire_employe: ([employe]) => `Vœux d'anniversaire envoyés à ${employe}.`,
  avancement_employe: ([employe, ancien, nouveau, mois]) => `Avis d'avancement envoyé à ${employe} : salaire ${ancien} → ${nouveau} à compter de ${mois}.`,
  prime_installation_payee: ([employe, client, date, montant, moyen, retenue]) => `Avis de paiement envoyé à ${employe} : part d'installation du chantier ${client}, ${montant} (${moyen}) le ${date}. ${retenue}`,
  commission_due: ([beneficiaire, montant, client]) => `Avis de commission due envoyé à ${beneficiaire} : ${montant} (client ${client}).`,
  paiement_a_valider: ([destinataire, caisse, type, montant, beneficiaire, motif, demandeur]) => `Paiement à valider rappelé à ${destinataire} : ${type} de ${montant} pour ${beneficiaire} (${motif}), caisse de ${caisse}, demandé par ${demandeur}.`,
  sortie_a_remettre: ([destinataire, caisse, type, montant, beneficiaire, motif, , validateur]) => `Sortie à remettre annoncée à ${destinataire} : ${type} de ${montant} pour ${beneficiaire} (${motif}), caisse de ${caisse}, validée par ${validateur}.`,
  commission_payee: ([beneficiaire, montant, pour, date, moyen]) => `Avis de commission payée envoyé à ${beneficiaire} : ${montant} ${pour}, payée le ${date} (${moyen}).`,
  virement_salaire_credit: ([employe, mois, date, salaire, retenue, montant, moyen, reference, reste]) => `Avis de salaire du mois de ${mois} envoyé à ${employe} : salaire ${salaire}, retenue crédit BMI ${retenue}, versé ${montant} ${moyen}, payé le ${date} (référence ${reference}) ; reste à rembourser ${reste}.`,
  rappel_confirmation_salaire: ([employe, mois, montant, date, moyen]) => `Relance de confirmation envoyée à ${employe} : salaire de ${mois}, ${montant} FCFA payé le ${date} (${moyen}), pas encore confirmé reçu.`,
  virement_salaire: ([employe, mois, date, montant, moyen, reference]) => `Avis de salaire du mois de ${mois} envoyé à ${employe} : ${montant} ${moyen}, payé le ${date} (référence ${reference}).`,
  loyer_disponible: ([proprietaire, montant, mois, aupres, boutique]) => `Loyer disponible : ${proprietaire} prévenu(e) de venir chercher ${montant} pour ${mois} auprès de ${aupres} (boutique ${boutique}).`,
  rappel_loyer_disponible: ([proprietaire, montant, mois, aupres, boutique]) => `Rappel du loyer disponible : ${proprietaire} rappelé(e) de venir chercher ${montant} pour ${mois} auprès de ${aupres} (boutique ${boutique}).`,
  // ⚠ Le numéro du client (trou 9 / 7) n'est pas recopié dans le fil.
  affectation_chantier: ([technicien, role, installation, client, date]) => `Avis d'affectation envoyé à ${technicien} : ${role} pour l'installation ${installation} de ${client}, le ${date}.`,
  changement_affectation: ([technicien, client, changement]) => `Avis de changement envoyé à ${technicien} (installation de ${client}) : ${changement}`,
  installation_programmee: ([client, installation, date, , chef]) => `Avis de programmation envoyé à ${client} : installation ${installation} le ${date}, chef d'équipe ${chef}.`,
  installation_deplacee: ([client, installation, date, ancienne, , chef]) => `Avis de changement de date envoyé à ${client} : installation ${installation} déplacée au ${date} (au lieu du ${ancienne}), chef d'équipe ${chef}.`,
  bon_retour: ([, , , numero, date, recu, client, article, motif, frais]) => `Bon de retour N° ${numero} envoyé à ${client} : ${article} échangé sous garantie le ${date} (reçu ${recu}), motif : ${motif}. ${frais}`,
  rendez_vous_equipe: ([employe, , objet, date, heure]) => `Avis de rendez-vous envoyé à ${employe} : ${objet}, le ${date} à ${heure}.`,
  rendez_vous_modifie: ([employe, objet, changement]) => `Avis de changement de rendez-vous envoyé à ${employe} (${objet}) : ${changement}`,
  // ⚠ Le numéro du chef de la visite (trou 6) n'est pas recopié dans le fil.
  intervention_client: ([client, objet, date, heure, , chef]) => `Intervention annoncée à ${client} (${objet}) : le ${date} à ${heure}, chef de l'intervention ${chef}.`,
  visite_client: ([client, date, heure, , chef]) => `Visite annoncée à ${client} : le ${date} à ${heure}, chef de la visite ${chef}.`,
  depense_rejetee4: ([employe, montant, depense, date, boutique, motif]) => `Avis de dépense REJETÉE envoyé à ${employe} : ${montant} (${depense}) du ${date}, ${boutique}. Motif : ${motif}.`,
  depense_validee: ([employe, montant, depense, date, boutique]) => `Avis de dépense validée envoyé à ${employe} : ${montant} (${depense}) du ${date}, ${boutique}.`,
  fonds_remis: ([beneficiaire, montant, date, moyen, pour, remisPar]) => `Avis d'argent remis envoyé à ${beneficiaire} : ${montant} le ${date}, en ${moyen}, pour : ${pour}. Remis par ${remisPar}.`,
  tache_assignee: ([employe, par, tache, details, echeance]) => `Avis de tâche envoyé à ${employe} (par ${par}) : ${tache}. Détails : ${details}. Échéance : ${echeance}.`,
  tache_validee: ([employe, par, tache]) => `Avis de tâche validée envoyé à ${employe} (par ${par}) : ${tache}.`,
  nouveau_contact: ([destinataire, type, nom, tel, par, detail]) => `Avis de nouveau ${type} envoyé à ${destinataire} : ${nom}, numéro ${tel}, enregistré par ${par}. Détail : ${detail}.`,
  dotation_caisse: ([gerant, par, montant, boutique, source, motif]) => `Dotation de caisse annoncée à ${gerant} : ${montant} pour ${boutique} (${source}), par ${par}. Motif : ${motif}.`,
  dotation_caisse_recue: ([admin, gerant, montant, boutique, quand]) => `Avis envoyé à ${admin} : ${gerant} a confirmé avoir reçu la dotation de caisse de ${montant} pour ${boutique} le ${quand}.`,
  attestation_disponible: ([employe, document, date, heure]) => `Avis envoyé à ${employe} : son ${document} est disponible dans son espace ; accès fermé le ${date} à ${heure}.`,
  // ⚠ Le numéro du client (trou 8) n'est pas recopié dans le fil.
  visite_chef: ([employe, , objet, date, heure, , client]) => `Avis de visite envoyé au chef de la visite ${employe} : ${objet}, le ${date} à ${heure}, client ${client}.`,
};
export const MODELES_AVEC_LIGNE = Object.keys(LIGNES_ENVOI);
export const PREFIXE_LIGNE_ENVOI = "📲 Envoyé du numéro BMI — ";
export function ligneEnvoiModele(modele, variables) {
  const fabrique = LIGNES_ENVOI[String(modele || "")];
  if (!fabrique) return "";
  const v = (Array.isArray(variables) ? variables : []).map((x) => String(x == null ? "" : x).trim());
  const attendu = (MODELES[modele] || {}).variables || [];
  if (v.length !== attendu.length || v.some((x) => !x)) return "";
  return PREFIXE_LIGNE_ENVOI + fabrique(v);
}

// ---------------------------------------------------------------
// QUAND ÇA RATE
// ---------------------------------------------------------------
// ⚠ On ne perd JAMAIS un message en silence : tout échec ramène le bouton
// WhatsApp d'aujourd'hui. Le motif se dit en français, jamais un code.
export const MOTIF_ECHEC = {
  401: "La session sécurisée n'a pas pu être rétablie. Entrez votre mot de passe dans la fenêtre de verrouillage qui s'affiche, puis réessayez.",
  403: "Ce compte n'a pas le droit d'envoyer un message au nom de BMI.",
  429: "Trop de messages d'un coup : WhatsApp demande d'attendre un moment.",
  500: "Le serveur n'est pas encore configuré pour WhatsApp.",
};

// ---------------------------------------------------------------
// ⚠⚠ ET QUAND C'EST WHATSAPP QUI REFUSE : ON TRADUIT (20/09/2026)
// ---------------------------------------------------------------
// Le refus de Meta arrive EN ANGLAIS, et tel quel : « The template is
// unavailable, status: PENDING », « User is not eligible to receive
// marketing messages »… Une vendeuse de Lomé n'a aucune raison de le
// comprendre, et un message qu'on ne comprend pas ressemble à une panne
// (même leçon que le repli muet du 19/09). On le dit donc en français.
//
// ⚠ DEUX FAÇONS DE RECONNAÎTRE UN REFUS, et la première vaut mieux :
//   • le CODE de Meta (un nombre : 132001, 131050…) — un FAIT, qui ne
//     change pas quand Meta réécrit ses phrases ;
//   • les MOTS de la phrase — un repli, pour YCloud (qui a ses propres
//     messages) et pour les refus sans code.
// Le code est essayé d'abord. Les `marques` d'une règle doivent TOUTES se
// trouver dans la phrase : un seul mot (« template ») attraperait n'importe
// quoi et on finirait par traduire de travers.
//
// ⚠⚠ CE QU'ON NE CONNAÎT PAS RESTE EN ANGLAIS, EN ENTIER. C'est la règle
// la plus importante du point : deviner la traduction d'un motif inconnu,
// ce serait inventer une explication — exactement ce qu'on ne fait pas.
// Un motif non reconnu s'affiche donc précédé de « WhatsApp a refusé le
// message : », et la phrase d'origine dessous, mot pour mot.
//
// ⚠ Cette liste n'a pas vocation à tout couvrir. Ne l'allonger qu'avec un
// motif VU pour de vrai (capture, journal) : une règle écrite « au cas où »
// est une règle qu'on n'a jamais éprouvée.
export const PREFIXE_REFUS_WHATSAPP = "WhatsApp a refusé le message :";

export const MOTIFS_WHATSAPP = [
  // — Le modèle lui-même —
  // (celui que BMI verra le plus tant que Meta n'a pas fini son examen)
  { marques: ["template", "unavailable"], dit: "Ce modèle de message n'est pas encore approuvé par WhatsApp. Il faut attendre la réponse de Meta." },
  { marques: ["template", "pending"], dit: "Ce modèle de message est encore en cours d'examen chez WhatsApp." },
  { marques: ["template", "rejected"], dit: "Ce modèle de message a été refusé par WhatsApp." },
  { code: 132001, dit: "Ce modèle de message n'existe pas chez WhatsApp, ou pas en français." },
  // Vu pour de vrai le 28/09/2026 (capture Timo, après le raccordement refait
  // sur un NOUVEAU compte WhatsApp) : YCloud répond « Template not found.
  // WABA: …, name: …, language: fr » SANS le code 132001.
  { marques: ["template", "not found"], dit: "Ce modèle de message n'existe pas sur le compte WhatsApp de BMI : il faut le créer (ou le recréer) dans la console YCloud." },
  { code: 132015, dit: "Ce modèle de message est suspendu par WhatsApp (trop de personnes l'ont signalé)." },
  { code: 132016, dit: "Ce modèle de message a été désactivé par WhatsApp." },
  { code: 132000, dit: "Le message n'a pas le bon nombre d'informations : c'est un défaut de l'application, à signaler." },

  // — Le client —
  { code: 131050, dit: "Ce client a demandé à ne plus recevoir de messages commerciaux sur WhatsApp." },
  { code: 131049, dit: "WhatsApp n'a pas remis ce message : elle limite les messages commerciaux qu'une même personne reçoit. Envoyez-le vous-même, ou réessayez plus tard." },
  // Vu pour de vrai le 22/10/2026 (capture Timo, KATAKA, `espace_portail`) :
  // « Failed to send message because this user's phone number is part of an
  // experiment ». Meta retient une partie des messages COMMERCIAUX pour
  // certains numéros ; un message de service, lui, passe.
  { code: 130472, dit: "WhatsApp n'a pas remis ce message : ce numéro fait partie d'un essai de Meta, qui retient une partie des messages commerciaux. Les identifiants repartent tout seuls par le message de service ; pour un autre message, envoyez-le vous-même." },
  { marques: ["part of an experiment"], dit: "WhatsApp n'a pas remis ce message : ce numéro fait partie d'un essai de Meta, qui retient une partie des messages commerciaux. Les identifiants repartent tout seuls par le message de service ; pour un autre message, envoyez-le vous-même." },
  { code: 131026, dit: "Ce numéro ne peut pas recevoir de message WhatsApp (pas de compte WhatsApp, ou un réglage l'en empêche)." },
  { code: 131047, dit: "Plus de 24 h se sont écoulées depuis le dernier message du client : WhatsApp n'accepte plus qu'un modèle approuvé." },
  { marques: ["invalid", "phone"], dit: "Ce numéro n'est pas un numéro WhatsApp valide." },
  // Vu pour de vrai le 30/09/2026 (capture Timo, un numéro +86) : « Sending
  // WhatsApp messages to Mainland China (+86) recipients is not supported. »
  // C'est une interdiction de Meta, définitive : rien à régler chez nous.
  { marques: ["mainland china", "not supported"], dit: "WhatsApp ne remet aucun message à un numéro de Chine continentale (+86) : c'est une interdiction de Meta, rien à régler chez nous. Joignez ce client autrement (appel, e-mail)." },

  // — Le compte BMI, et le raccordement —
  { code: 130429, dit: "Trop de messages d'un coup : WhatsApp demande d'attendre un moment." },
  { marques: ["rate limit"], dit: "Trop de messages d'un coup : WhatsApp demande d'attendre un moment." },
  { code: 131031, dit: "Le compte WhatsApp de BMI est restreint par Meta en ce moment." },
  { code: 368, dit: "Le compte WhatsApp de BMI est restreint par Meta en ce moment." },
  { code: 133010, dit: "Le numéro BMI n'est pas (ou plus) raccordé chez WhatsApp." },
  { code: 190, dit: "Le raccordement WhatsApp a expiré : il faut le refaire dans la console YCloud." },

  // — YCloud, qui facture et qui relaie —
  { marques: ["insufficient", "balance"], dit: "Le crédit YCloud est épuisé : rechargez le portefeuille (Settings → Billing → Recharge)." },
  { marques: ["balance", "not enough"], dit: "Le crédit YCloud est épuisé : rechargez le portefeuille (Settings → Billing → Recharge)." },
  { marques: ["api key"], dit: "Le serveur n'est pas reconnu par YCloud : la clé du raccordement est à revoir dans sa console." },
  { marques: ["unauthorized"], dit: "YCloud a refusé la demande du serveur : la clé n'est pas (ou plus) valable." },
];

// Sans accents, sans majuscules, espaces resserrés : « Rate  Limit » et
// « rate limit » sont le même motif.
export const normaliseMotif = (texte) =>
  String(texte || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

// Rend la phrase française, ou "" si ce motif-là n'est pas connu.
export function traduireMotifWhatsApp(texte, code) {
  const n = normaliseMotif(texte);
  const c = Number(code) || 0;
  for (const r of MOTIFS_WHATSAPP) {
    if (r.code && c && r.code === c) return r.dit;
  }
  if (!n) return "";
  for (const r of MOTIFS_WHATSAPP) {
    const marques = r.marques || [];
    if (marques.length && marques.every((m) => n.includes(m))) return r.dit;
  }
  return "";
}

// ⚠ `statut` est ce que NOTRE serveur a répondu, `code` ce que WhatsApp a
// dit. 502 = WhatsApp a répondu et a refusé — c'est le seul cas où l'on
// préfixe « WhatsApp a refusé le message », parce que c'est le seul où
// c'est vrai (une panne de réseau, elle, vient de chez nous).
export const STATUT_REFUS_WHATSAPP = 502;

export function motifEchecWhatsApp({ statut, erreur, code } = {}) {
  if (MOTIF_ECHEC[statut]) return MOTIF_ECHEC[statut];
  const traduit = traduireMotifWhatsApp(erreur, code);
  if (traduit) return traduit;
  const brut = String(erreur || "");
  if (!brut) return "L'envoi automatique n'a pas abouti.";
  return Number(statut) === STATUT_REFUS_WHATSAPP ? `${PREFIXE_REFUS_WHATSAPP}\n${brut}` : brut;
}

// La phrase exacte que l'écran montre quand l'envoi du numéro BMI n'a pas eu
// lieu pour une raison qui n'était PAS prévue. Elle dit aussi ce qui s'est
// passé à la place — sinon on croit que rien n'est parti.
// ⚠ Ce que l'écran annonce APRÈS l'envoi d'un devis. Il ne peut plus dire
// « WhatsApp s'ouvre » dans tous les cas : quand le message part du numéro
// BMI, WhatsApp ne s'ouvre PAS. Une phrase qui décrit autre chose que ce qui
// vient de se passer fait douter de tout le reste. Écrite UNE fois, pour les
// deux endroits qui envoient un devis (le volet, et Mes brouillons).
// 📎 17/10/2026 (« B a ») : la case cochée mais le PDF pas parti → le devis
// est parti par le message habituel, et la phrase le DIT avec la raison.
// 📎 La phrase du PDF qui n'est pas parti, écrite UNE fois (📐 et ✍️ Compléter).
// ⚠ 18/10/2026 (capture Timo, « Failed to fetch ») : quand la connexion tombe
// AVANT la réponse du serveur, on ne SAIT PAS si le PDF est parti — le
// serveur a pu l'envoyer quand même. On le dit, on ne l'affirme pas.
export const lignePdfNonParti = (motif, incertain = false) => (incertain
  ? "📎 Le PDF n'est peut-être pas parti : la connexion a été coupée avant la réponse du serveur (réseau faible ou interrompu).\nRegardez le WhatsApp du téléphone BMI : s'il est parti, le client a reçu les deux messages."
  : `📎 Le PDF n'est pas parti : ${motif || "WhatsApp ne l'a pas accepté."}`);
export const messageDevisEnvoye = (nomClient, auto, { pdfDemande = false, pdf = false, motifPdf = "", pdfIncertain = false } = {}) =>
  `✅ Devis envoyé dans l'espace de ${nomClient}.\n\n`
  + (auto
      ? (pdf
          ? "Le client a reçu un message WhatsApp du numéro BMI, avec le PDF du devis."
          : "Le client a reçu un message WhatsApp du numéro BMI."
            + (pdfDemande ? `\n\n${lignePdfNonParti(motifPdf, pdfIncertain)}\nLe message habituel est parti${pdfIncertain ? "" : " à la place"}, sans PDF.` : ""))
      : "");
// ⚠ 29/09/2026 : quand WhatsApp s'ouvre sur l'appareil, tout a été dit AVANT
// (`annonceRepli`) — l'écran n'affiche donc cette phrase que si le message
// est parti du numéro BMI (rien ne s'est ouvert).

// ⚠ Dite AVANT l'ouverture (29/09/2026) : « Appuyez sur OK », pas « s'est ouvert ».
export const SUITE_REPLI = "Appuyez sur OK : WhatsApp s'ouvre avec le texte complet, vous pourrez l'envoyer vous-même, comme avant.";
export const messageRepli = (motif, suite) =>
  `📲 Le message n'est pas parti du numéro BMI.\n\n${motif}\n\n${suite || SUITE_REPLI}`;

// ---------------------------------------------------------------
// LE NUMÉRO, TEL QUE WHATSAPP LE VEUT
// ---------------------------------------------------------------
// ⚠ Chez nous un numéro s'écrit « 90 11 22 33 », « +228 90112233 »,
// « 0022890112233 »… WhatsApp, lui, n'en accepte qu'une forme. La règle est
// celle que l'application applique déjà pour reconnaître un client
// (`memeNumero`, 8 derniers chiffres) : 8 chiffres = un numéro togolais, on
// pose l'indicatif ; sinon on garde ce qui est écrit.
export const INDICATIF_TOGO = "228";

export function numeroWhatsApp(tel) {
  let d = String(tel || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length === 8) d = INDICATIF_TOGO + d;
  return `+${d}`;
}

// ---------------------------------------------------------------
// 💙 LE MOT DE FIDÉLITÉ DEPUIS 📋 CLIENTS (23/09/2026)
// ---------------------------------------------------------------
// Texte de Timo, mot pour mot. Le même sert de REPLI (WhatsApp ouvert sur le
// téléphone de l'employé) : le client reçoit la même chose par les deux
// chemins. ⚠ Les numéros BMI et les sites sont écrits EN DUR, comme chez
// Meta : s'ils changent, c'est un nouveau modèle.
export const NUMEROS_BMI = "+228 99 96 84 88 / +228 91 13 05 11";
export const NUMERO_BMI_PRINCIPAL = "+228 99 96 84 88";
const LIGNES_FIDELITE_DEBUT = [
  "Bonjour {{1}},",
  "🙏 Merci pour votre confiance !",
  "Toute l'équipe de BMI TOGO vous remercie sincèrement pour la confiance que vous nous accordez.",
  "Nous sommes heureux de vous accompagner dans vos projets en énergie solaire, automatisation de garage, ventilation et domotique industrielle.",
  "🤝 Votre satisfaction est notre priorité. Nous restons à votre disposition pour vous accompagner dans vos prochains besoins.",
  "🌐 Découvrez nos services :",
  "bmitogo.com",
];
const LIGNES_FIDELITE_ESPACE = ["📋 Votre espace client :", "gestion.bmitogo.com"];
const LIGNES_FIDELITE_FIN = [
  `📞 ${NUMEROS_BMI}`,
  "BMI TOGO — Les bâtiments modernes et intelligents",
  "💙💚 Merci de faire partie de nos clients !",
];
export const TEXTE_FIDELITE = [...LIGNES_FIDELITE_DEBUT, ...LIGNES_FIDELITE_ESPACE, ...LIGNES_FIDELITE_FIN].join("\n");
export const TEXTE_FIDELITE_SIMPLE = [...LIGNES_FIDELITE_DEBUT, ...LIGNES_FIDELITE_FIN].join("\n");

// Le modèle et son trou. `avecCompte` : le numéro correspond à un compte
// client de l'espace regardé → la version qui parle de son espace.
export function envoiMotFidelite({ nom, avecCompte }) {
  return {
    modele: avecCompte ? "mot_fidelite" : "mot_fidelite_simple",
    variables: [texteVariable(nom) || "cher client"],
  };
}
// Le texte de repli, mot pour mot celui du modèle choisi.
export function texteMotFidelite({ nom, avecCompte }) {
  const t = avecCompte ? TEXTE_FIDELITE : TEXTE_FIDELITE_SIMPLE;
  return t.replace("{{1}}", texteVariable(nom) || "cher client");
}

// ---------------------------------------------------------------
// 🧾 LE REÇU AUTOMATIQUE À L'ENCAISSEMENT (23/09/2026)
// ---------------------------------------------------------------
// Texte de Timo, mot pour mot (les sept trous). Il n'a PAS de repli qui
// ouvre WhatsApp : un vendeur qui encaisse dix ventes ne doit pas voir
// WhatsApp s'ouvrir dix fois. Le bouton du reçu sur la ligne reste là.
export const TEXTE_RECU_VENTE = [
  "Bonjour {{1}},",
  "Merci pour votre achat du {{2}} à {{3}}.",
  "Reçu N° {{4}} : {{5}}, {{6}}.",
  "Pour toute question veuillez contacter : {{7}}.",
  "Merci de votre confiance. BMI TOGO — Les bâtiments modernes et intelligents",
  "www.bmitogo.com",
].join("\n");

// La FORMULE du paiement (trou 6) — « payé par Espèces » se lisait mal.
// `paiement` est le moyen normalisé de la vente ; `reste` et `avance` ne
// servent qu'à crédit.
export function formulePaiement({ paiement, avance = 0, reste = 0, fmt }) {
  const p = String(paiement || "");
  const f = typeof fmt === "function" ? fmt : (n) => `${n} F`;
  if (/cr[ée]dit/i.test(p)) {
    return Number(avance) > 0
      ? `à crédit : avance ${f(avance)}, reste ${f(reste)}`
      : `à crédit : reste ${f(reste)}`;
  }
  if (/esp[èe]ces/i.test(p)) return "payé en espèces";
  if (/flooz/i.test(p)) return "payé par Mobile Money (Flooz)";
  if (/mixx|t-?money/i.test(p)) return "payé par Mobile Money (Mixx)";
  if (/virement/i.test(p)) return "payé par virement bancaire";
  return p ? `payé par ${p}` : "payé";
}

// Le modèle et ses sept trous, depuis la vente. Rend null sans numéro de
// téléphone (rien à envoyer, et ce n'est pas une panne : la plupart des
// ventes de comptoir n'en ont pas). ⚠ `telephoneBoutique` vide → le numéro
// BMI principal, jamais un trou vide.
// ⚠⚠ LE MONTANT EST DONNÉ PAR L'ÉCRAN, jamais lu sur la vente (25/09/2026,
// capture Timo : « la facture fait 18 000 mais dans le message WhatsApp,
// 0 F »). Une vente ne porte PAS de champ `total` : son montant se CALCULE
// (articles − remises − rabais + frais, `montantEncaisseVente`). Lire
// `vente.total` envoyait « 0 F » à chaque client. Sans montant, rien ne part :
// un reçu faux au nom de BMI est pire qu'un reçu absent.
export function envoiRecuVente({ vente, boutique, montant, avance = 0, reste = 0, fmt, dFR }) {
  if (!vente || !String(vente.tel || "").replace(/\D/g, "")) return null;
  if (typeof montant !== "number" || !Number.isFinite(montant)) return null;
  const f = typeof fmt === "function" ? fmt : (n) => `${n} F`;
  const d = typeof dFR === "function" ? dFR : (x) => String(x || "");
  const nom = texteVariable(vente.client);
  return {
    modele: "recu_vente",
    variables: [
      !nom || /client non renseign/i.test(nom) ? "cher client" : nom,
      d(vente.date) || "aujourd'hui",
      texteVariable(vente.boutique) || "BMI TOGO",
      texteVariable(vente.numero) || "—",
      f(montant),
      formulePaiement({ paiement: vente.paiement, avance, reste, fmt: f }),
      texteVariable(boutique?.tel) || NUMERO_BMI_PRINCIPAL,
    ],
  };
}
// ---------------------------------------------------------------
// 🧾 LE REÇU AVEC LA LISTE DES ARTICLES (25/09/2026)
// ---------------------------------------------------------------
// Texte à créer chez YCloud sous le nom `recu_vente_detail`, mot pour mot.
export const TEXTE_RECU_VENTE_DETAIL = [
  "Bonjour {{1}},",
  "Merci pour votre achat du {{2}} à {{3}}.",
  "Reçu N° {{4}}",
  "Articles : {{5}}",
  "Total : {{6}}, {{7}}.",
  "Pour toute question veuillez contacter : {{8}}.",
  "Merci de votre confiance. BMI TOGO — Les bâtiments modernes et intelligents",
  "www.bmitogo.com",
].join("\n");

// La liste tient sur UNE ligne (Meta refuse un retour à la ligne dans un
// trou) et reste courte : le message entier est borné par Meta. On garde des
// articles ENTIERS — jamais un nom coupé au milieu — et on dit combien il en
// reste (« + 3 autres articles »). ⚠ `lignes` vient de l'écran
// (`lignesVente`, core.js) : ce fichier n'importe rien.
// ⚠ 500 depuis le 25/09/2026 (Timo : « oui 500 » — c'était 250, 5 à 8
// articles ; 500 en montre 10 à 15). Et le MESSAGE entier reste sous la
// limite de Meta (`LIMITE_MESSAGE_META`) : `envoiRecuVenteDetail` donne à la
// liste ce qui reste une fois le reste du reçu écrit, jamais plus de 500.
export const LONGUEUR_MAX_ARTICLES = 500;
export const LIMITE_MESSAGE_META = 1024;
export const SEPARATEUR_ARTICLES = " · ";
export function listeArticlesRecu(lignes, max = LONGUEUR_MAX_ARTICLES) {
  const LONGUEUR_MAX = Math.max(1, Math.min(LONGUEUR_MAX_ARTICLES, Number(max) || LONGUEUR_MAX_ARTICLES));
  const morceaux = (Array.isArray(lignes) ? lignes : [])
    .map((l) => {
      const nom = texteVariable(l?.article);
      if (!nom) return "";
      const q = Number(l?.qte);
      return Number.isFinite(q) && q > 0 ? `${q} × ${nom}` : nom;
    })
    .filter(Boolean);
  if (!morceaux.length) return "";
  const suite = (n) => `+ ${n} autre${n > 1 ? "s" : ""} article${n > 1 ? "s" : ""}`;
  let pris = [];
  for (let i = 0; i < morceaux.length; i++) {
    const essai = [...pris, morceaux[i]];
    const reste = morceaux.length - essai.length;
    const texte = essai.join(SEPARATEUR_ARTICLES) + (reste ? SEPARATEUR_ARTICLES + suite(reste) : "");
    if (texte.length > LONGUEUR_MAX && pris.length) break;
    pris = essai;
  }
  const reste = morceaux.length - pris.length;
  const t = pris.join(SEPARATEUR_ARTICLES) + (reste ? SEPARATEUR_ARTICLES + suite(reste) : "");
  // Un seul nom plus long que la limite (rare) : coupé, on le dit par « … ».
  return t.length > LONGUEUR_MAX ? t.slice(0, LONGUEUR_MAX - 1) + "…" : t;
}

// Les huit trous, depuis la vente. Les mêmes règles que `envoiRecuVente`
// (montant donné par l'écran, rien sans numéro) ; sans article lisible, rien
// non plus — l'écran retombe alors sur le reçu court.
export function envoiRecuVenteDetail({ vente, boutique, montant, lignes, avance = 0, reste = 0, fmt, dFR }) {
  const court = envoiRecuVente({ vente, boutique, montant, avance, reste, fmt, dFR });
  if (!court) return null;
  const [client, date, bq, recu, mt, paiement, telephone] = court.variables;
  // La place qui reste pour la liste une fois le reste du reçu écrit.
  const sansListe = [client, date, bq, recu, "", mt, paiement, telephone]
    .reduce((x, v, i) => x.replace(`{{${i + 1}}}`, v), TEXTE_RECU_VENTE_DETAIL);
  const articles = listeArticlesRecu(lignes, LIMITE_MESSAGE_META - sansListe.length);
  if (!articles) return null;
  return { modele: "recu_vente_detail", variables: [client, date, bq, recu, articles, mt, paiement, telephone] };
}

// ---------------------------------------------------------------
// 🏗 LE REÇU D'UN DÉPÔT CHANTIER (13/10/2026, « A ok, B non, C b »)
// ---------------------------------------------------------------
// Texte à créer chez YCloud sous le nom `recu_depot_chantier`, UTILITY, fr,
// mot pour mot (les contacts, le mail et le site en dessous : sa demande).
export const TEXTE_RECU_DEPOT_CHANTIER = [
  "Bonjour {{1}},",
  "BMI TOGO a bien reçu votre dépôt pour votre chantier, le {{2}} à {{3}}.",
  "Reçu de dépôt chantier N° {{4}}",
  "Montant du devis : {{5}}, {{6}}.",
  "Ce dépôt servira à la fourniture du matériel et à l'installation de votre chantier.",
  "Pour toute question veuillez contacter : {{7}}.",
  "Merci de votre confiance.",
  "",
  "📧 contact@bmitogo.com",
  `📞 ${NUMEROS_BMI}`,
  "🌐 www.bmitogo.com",
  "",
  "BMI TOGO — Les bâtiments modernes et intelligents",
].join("\n");
// Les sept trous : ceux du reçu de vente (mêmes règles — montant donné par
// l'écran, rien sans numéro, le téléphone de la boutique sinon le numéro BMI).
export function envoiRecuDepotChantier(args) {
  const court = envoiRecuVente(args);
  if (!court) return null;
  // 💳 Un dépôt payé en plusieurs fois se dit « par tranche », jamais « à
  // crédit » (Timo, 02/11/2026). Le mot est dans le trou {{6}}, pas dans le
  // texte figé chez Meta : rien à recréer chez YCloud.
  const variables = court.variables.map((v, i) => (i === 5 ? v.replace(/^à crédit/, "par tranche") : v));
  return { modele: "recu_depot_chantier", variables };
}

// ---------------------------------------------------------------
// 🧾 LA PROFORMA DEPUIS LE NUMÉRO BMI (30/09/2026)
// ---------------------------------------------------------------
// Le texte de Timo, à créer chez YCloud sous le nom `proforma`, catégorie
// MARKETING, langue fr. ⚠ Aucun trou en tête ni en fin de message (Meta le
// refuse) : le texte commence par « Bonjour » et finit par une phrase fixe.
export const TEXTE_PROFORMA = [
  "Bonjour {{1}},",
  "Voici votre proforma BMI TOGO N° {{2}} du {{3}} ({{4}}) :",
  "",
  "{{5}}.",
  "Total : {{6}}.",
  "Offre valable jusqu'au {{7}}, sans valeur de reçu.",
  "Pour la confirmer, passez en boutique ou appelez le {{8}}.",
  "",
  "POUR TOUTE QUESTION:",
  "tel: +228 99 96 84 88 / +228 91 13 05 11",
  "e-mail: contact@bmitogo.com",
  "site web: www.bmitogo.com",
  "",
  "merci pour votre confiance",
].join("\n");

// La date de fin de l'offre : le jour de la proforma + sa validité (15 jours,
// la mention imprimée). Pure, en heure universelle (celle de Lomé).
export function finDeValidite(isoDate, jours = 15) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(isoDate || ""));
  if (!m) return "";
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  d.setUTCDate(d.getUTCDate() + (Number(jours) || 0));
  return d.toISOString().slice(0, 10);
}

// Les huit trous, depuis la proforma. ⚠ Rien sans numéro, rien sans article
// lisible : l'écran retombe alors sur l'ouverture WhatsApp d'aujourd'hui.
// ⚠ La liste ne prend que la place qui RESTE sous la limite de Meta.
export function envoiProforma({ proforma, boutique, fin, fmt }) {
  const pf = proforma || {};
  if (String(pf.tel || "").replace(/\D/g, "").length < 8) return null;
  const f = typeof fmt === "function" ? fmt : (n) => `${Math.round(Number(n) || 0)} F`;
  const nom = texteVariable(pf.client);
  const client = !nom || /client non renseign/i.test(nom) ? "cher client" : nom;
  const numero = texteVariable(pf.numero);
  const date = texteVariable(pf.date);
  const bq = texteVariable(pf.boutique) || "BMI TOGO";
  const finTxt = texteVariable(fin);
  const telephone = texteVariable(boutique?.tel) || NUMERO_BMI_PRINCIPAL;
  const total = f(pf.total);
  if (!numero || !date || !finTxt) return null;
  const sansListe = [client, numero, date, bq, "", total, finTxt, telephone]
    .reduce((x, v, i) => x.replace(`{{${i + 1}}}`, v), TEXTE_PROFORMA);
  const articles = listeArticlesRecu(pf.lignes, LIMITE_MESSAGE_META - sansListe.length);
  if (!articles) return null;
  return { modele: "proforma", variables: [client, numero, date, bq, articles, total, finTxt, telephone] };
}

// ---------------------------------------------------------------
// 📲 LE PV, L'AVENANT, L'ACCUEIL ET LA RELANCE D'UN PROSPECT (01/10/2026)
// ---------------------------------------------------------------
// Les quatre textes, MOT POUR MOT ceux créés par Timo chez YCloud : ils
// servent aussi de REPLI (l'ouverture WhatsApp quand le numéro BMI ne peut
// pas envoyer) — le client reçoit la même chose des deux côtés.
// ⚠ `relance_prospect` est la version de Timo (capture du 01/10/2026) : un
// retour à la ligne après « {{3}} : », et « Etes » sans accent. On la garde
// telle quelle ; s'il la corrige chez YCloud, on la corrige ici.
const BLOC_CONTACT_COMPLET = [
  "Pour toute préoccupation, veuillez écrire à :",
  "📧 contact@bmitogo.com",
  "",
  "Ou appeler :",
  `📞 ${NUMEROS_BMI}`,
  "",
  "www.bmitogo.com",
  "",
  "BMI TOGO — Les bâtiments modernes et intelligents",
  "💙💚 Merci de faire partie de nos clients !",
];
const BLOC_CONTACT_COURT = [
  "📧 contact@bmitogo.com",
  `📞 ${NUMEROS_BMI}`,
  "🌐 www.bmitogo.com",
  "",
  "BMI TOGO — Les bâtiments modernes et intelligents",
];
// 🔔 L'ARTICLE ATTENDU EST DISPONIBLE (05/12/2026) — le texte PROPOSÉ à Timo,
// à créer chez YCloud mot pour mot (marketing, fr). {{2}} = le ou les articles
// (nom, avec la quantité quand elle dépasse 1), {{3}} = le nom de la boutique, {{4}} = son téléphone (sinon le numéro BMI).
export const TEXTE_ARTICLE_DISPONIBLE = [
  "Bonjour {{1}}, bonne nouvelle : ce que vous attendiez est maintenant disponible chez BMI TOGO : {{2}}, boutique {{3}}, tél. {{4}}.",
  "Passez nous voir ou répondez simplement à ce message.",
  "",
  ...BLOC_CONTACT_COURT,
].join("\n");
export function envoiArticleDisponible({ client, articles, boutique, telBoutique }) {
  const liste = (articles || []).map((a) => texteVariable(a)).filter(Boolean).join(", ");
  if (!liste || !texteVariable(boutique)) return null;
  const phrase = liste.length > 200 ? `${liste.slice(0, 197)}…` : liste;
  return { modele: "article_disponible", variables: [texteVariable(client) || "cher client", phrase, texteVariable(boutique), texteVariable(telBoutique) || NUMERO_BMI_PRINCIPAL] };
}

// 📣 LES DEUX MODÈLES DE CAMPAGNE (25/12/2026) — les textes que Timo a créés chez
// YCloud (en-tête IMAGE). {{1}} = le prénom (ou le nom, sinon « cher client »),
// {{2}} = l'occasion, {{3}} = l'année (vœux seulement). Le repli n'existe pas :
// une campagne ne s'ouvre JAMAIS sur l'appareil de quelqu'un.
export const TEXTE_OFFRE_IMAGE = [
  "Bonjour {{1}}, BMI TOGO a une nouveauté à vous présenter. 👆",
  "",
  "Pour en savoir plus ou demander un devis gratuit, répondez simplement à ce message : un conseiller vous répond.",
  "",
  "Pour ne plus recevoir nos offres, répondez STOP.",
  "",
  ...BLOC_CONTACT_COURT,
].join("\n");
export const TEXTE_VOEUX_IMAGE = [
  "Bonjour {{1}}, toute l'équipe de BMI TOGO vous souhaite {{2}}. 🎉",
  "",
  "Merci de votre confiance. Nous restons à votre disposition en {{3}} pour répondre à tous vos besoins.",
  "",
  "Pour ne plus recevoir nos messages, répondez STOP.",
  "",
  ...BLOC_CONTACT_COURT,
].join("\n");
export function envoiOffreImage({ client }) {
  return { modele: "offre_image", variables: [texteVariable(client) || "cher client"] };
}
export function envoiVoeuxImage({ client, occasion, annee }) {
  const o = texteVariable(occasion), a = texteVariable(annee);
  if (!o || !a) return null;
  return { modele: "voeux_image", variables: [texteVariable(client) || "cher client", o, a] };
}

// 📎 Le texte de `devis_pdf` (17/10/2026), à créer chez YCloud mot pour mot.
// Timo, le jour même : « pour toute question et éclaircissement : les contacts
// et le site de BMI » — le bloc court commun, jamais recopié.
export const TEXTE_DEVIS_PDF = [
  "Bonjour {{1}}, votre devis {{2}} réalisé par BMI TOGO est prêt.",
  "",
  "Montant : {{3}}",
  "",
  "Vous le trouverez en pièce jointe. Vous pouvez aussi le consulter, le valider ou demander une modification dans votre espace client : https://gestion.bmitogo.com",
  "",
  "Pour toute question ou tout éclaircissement :",
  ...BLOC_CONTACT_COURT,
].join("\n");
// 📎 19/10/2026 (Timo, « textes ok ») : `recu_pdf` et `proforma_pdf`, à créer
// chez YCloud mot pour mot, en-tête « Document ».
export const TEXTE_RECU_PDF = [
  "Bonjour {{1}}, merci pour votre confiance.",
  "Votre reçu BMI TOGO N° {{2}} du {{3}} est en pièce jointe.",
  "",
  "{{4}}",
  "",
  "Pour toute question ou tout éclaircissement :",
  ...BLOC_CONTACT_COURT,
].join("\n");
export const TEXTE_PROFORMA_PDF = [
  "Bonjour {{1}}, voici votre proforma BMI TOGO N° {{2}} du {{3}}.",
  "",
  "Montant : {{4}}",
  "",
  "Offre valable jusqu'au {{5}}, sans valeur de reçu. Vous la trouverez en pièce jointe. Pour la confirmer, passez en boutique ou répondez à ce message.",
  "",
  "Pour toute question ou tout éclaircissement :",
  ...BLOC_CONTACT_COURT,
].join("\n");
// ✏️ 13/11/2026 (Timo, « texte ok ») : la proforma MODIFIÉE, à créer chez
// YCloud sous le nom `proforma_modifiee_pdf`, catégorie MARKETING, langue fr,
// en-tête « Document », MOT POUR MOT. {{3}} = le jour de la modification.
export const TEXTE_PROFORMA_MODIFIEE_PDF = [
  "Bonjour {{1}}, votre proforma BMI TOGO N° {{2}} a été modifiée le {{3}}.",
  "",
  "Nouveau montant : {{4}}",
  "",
  "Cette nouvelle version, en pièce jointe, remplace la précédente. Offre valable jusqu'au {{5}}, sans valeur de reçu. Pour la confirmer, passez en boutique ou répondez à ce message.",
  "",
  "Pour toute question ou tout éclaircissement :",
  ...BLOC_CONTACT_COURT,
].join("\n");
// Le reçu PDF se DÉDUIT du reçu en texte qui serait parti — jamais une
// seconde fabrique : mêmes mots, même montant, même formule. `numero` = le
// numéro écrit SUR le PDF (une vente à crédit remet le reçu de SA dette).
// Un dépôt chantier n'a pas de PDF (il ne part que par son modèle, « C b »
// du 13/10/2026) : null.
export function recuPdfDepuis(envoi, { numero = "" } = {}) {
  if (!envoi || !Array.isArray(envoi.variables)) return null;
  const v = envoi.variables;
  const num = (x) => texteVariable(numero) || x;
  if (envoi.modele === "recu_vente") return { modele: "recu_pdf", variables: [v[0], num(v[3]), v[1], `Montant : ${v[4]}, ${v[5]}.`] };
  if (envoi.modele === "recu_vente_detail") return { modele: "recu_pdf", variables: [v[0], num(v[3]), v[1], `Montant : ${v[5]}, ${v[6]}.`] };
  if (envoi.modele === "recu_reglement") return { modele: "recu_pdf", variables: [v[0], num(v[4]), v[2], `Versement de ${v[1]} ${v[3]}, ${v[5]}.`] };
  if (envoi.modele === "recu_reservation") return { modele: "recu_pdf", variables: [v[0], num(v[3]), v[1], `Réservation : total ${v[4]}, ${v[5]}.`] };
  return null;
}
// La proforma PDF se déduit de l'envoi `proforma` (mêmes client, numéro,
// date, total et fin de l'offre ; la liste des articles est DANS le PDF).
export function proformaPdfDepuis(envoi) {
  if (!envoi || envoi.modele !== "proforma" || !Array.isArray(envoi.variables)) return null;
  const v = envoi.variables;
  return { modele: "proforma_pdf", variables: [v[0], v[1], v[2], v[5], v[6]] };
}
// ✏️ 13/11/2026 : la proforma MODIFIÉE se déduit, elle aussi, de l'envoi
// `proforma` (mêmes client, numéro, montant, fin de l'offre) ; seul {{3}}
// change : le jour de la MODIFICATION. Rien sans ce jour (on n'annonce pas
// « modifiée le » sans date).
export function proformaModifieePdfDepuis(envoi, dateModification) {
  const p = proformaPdfDepuis(envoi);
  const le = texteVariable(dateModification);
  if (!p || !le) return null;
  const v = p.variables;
  return { modele: "proforma_modifiee_pdf", variables: [v[0], v[1], le, v[3], v[4]] };
}
// ✏️ La date d'une proforma MODIFIÉE dans les messages qui ne disent pas
// « modifiée » (`proforma_pdf`, `proforma` — le relais tant que Meta n'a pas
// approuvé le nouveau modèle) : sa date d'origine, comme son PDF (« C oui »),
// suivie du jour de la modification — le client sait que c'est une autre
// version. « du 13/11/2026, modifiée le 14/11/2026 ». ⚠ Même modifiée le jour
// même, elle le dit (comme son PDF) : le client a reçu une première version.
export const dateProformaPourMessage = (dateOrigine, dateModification) => {
  const d = texteVariable(dateOrigine);
  const m = texteVariable(dateModification);
  return d && m ? `${d}, modifiée le ${m}` : d || m;
};
// ✏️ Ce que l'écran DIT quand le message « proforma modifiée » n'est pas parti
// (pas encore approuvé par Meta…) mais que la proforma est partie quand même,
// par le message habituel : on ne le cache pas, et le PDF le dit déjà.
export const noteProformaModifieeNonPartie = (motif, dateModification) =>
  `ℹ️ Le message « proforma modifiée » n'est pas parti (${String(motif || "WhatsApp ne l'a pas accepté").replace(/\.$/, "")}) : la proforma est partie avec le message habituel. Son PDF dit bien « Modifiée le ${dateModification} ».`;
export const ADRESSE_SIGNATURE_PV = "https://bmitogo.com/signature/";
export const ADRESSE_AVENANT = "https://bmitogo.com/avenant/";
export const TEXTE_LIEN_SIGNATURE_PV = [
  "Bonjour {{1}},",
  "Vos travaux d'installation ({{2}}) sont terminés.",
  "Merci de confirmer la réception en signant le procès-verbal :",
  "👉 depuis votre espace client sur gestion.bmitogo.com, si vous en avez un ;",
  "👉 ou directement par ce lien, sans compte :",
  `${ADRESSE_SIGNATURE_PV}{{3}}`,
  "",
  ...BLOC_CONTACT_COMPLET,
].join("\n");
export const TEXTE_AVENANT_RESERVES = [
  "Bonjour {{1}},",
  "Les réserves signalées sur votre installation ont été corrigées.",
  "Merci de confirmer en signant l'avenant de levée de réserves (procès-verbal N° {{2}}), directement depuis votre téléphone :",
  `${ADRESSE_AVENANT}{{3}}`,
  "",
  ...BLOC_CONTACT_COMPLET,
].join("\n");
export const TEXTE_ACCUEIL_PROSPECT = [
  "Bonjour {{1}},",
  "🙏 Merci pour votre intérêt pour BMI TOGO !",
  "Un conseiller BMI vous recontacte très prochainement pour donner suite à votre projet.",
  "Vous pouvez aussi répondre directement à ce message.",
  "",
  ...BLOC_CONTACT_COURT,
].join("\n");
export const TEXTE_RELANCE_PROSPECT = [
  "Bonjour {{1}},",
  "C'est {{2}} de BMI TOGO.",
  "Je me permets de revenir vers vous concernant votre projet {{3}} :",
  "Etes-vous toujours intéressé ?",
  "Répondez simplement à ce message, je reste à votre disposition pour en discuter.",
  "",
  ...BLOC_CONTACT_COURT,
].join("\n");
const TEXTES_SANS_RECU = {
  lien_signature_pv: TEXTE_LIEN_SIGNATURE_PV, avenant_reserves: TEXTE_AVENANT_RESERVES,
  accueil_prospect: TEXTE_ACCUEIL_PROSPECT, relance_prospect: TEXTE_RELANCE_PROSPECT,
};
// Le texte d'un envoi, trous remplis (le repli, le banc).
export function texteEnvoi(envoi) {
  const t = envoi && TEXTES_SANS_RECU[envoi.modele];
  return t ? envoi.variables.reduce((x, v, i) => x.replace(`{{${i + 1}}}`, v), t) : "";
}
const nomOuClient = (nom) => texteVariable(nom) || "cher client";
// L'installation en minuscules (« solaire »), la règle du rappel d'entretien :
// « Autre » ou rien → « BMI TOGO » (Meta refuse un trou vide).
const installationLisible = (type) => {
  const t = texteVariable(type);
  return !t || /^autre$/i.test(t) ? "BMI TOGO" : t.toLowerCase();
};
// ⚠ Le code est la FIN de l'adresse du lien, jamais l'adresse entière.
export function envoiLienPv({ nom, installation, jeton }) {
  const code = texteVariable(jeton);
  if (!code) return null;
  return { modele: "lien_signature_pv", variables: [nomOuClient(nom), installationLisible(installation), code] };
}
export function envoiAvenant({ nom, pv, jeton }) {
  const code = texteVariable(jeton);
  if (!code) return null;
  return { modele: "avenant_reserves", variables: [nomOuClient(nom), texteVariable(pv) || "initial", code] };
}
export function envoiAccueilProspect({ nom }) {
  return { modele: "accueil_prospect", variables: [nomOuClient(String(nom || "").toUpperCase())] };
}
// ⚠ Sans projet, rien : l'écran le DEMANDE avant (décision « a »), on
// n'envoie jamais « votre projet  : » avec un trou vide.
export function envoiRelanceProspect({ nom, auteur, projet }) {
  const p = texteVariable(projet);
  if (!p) return null;
  return { modele: "relance_prospect", variables: [nomOuClient(String(nom || "").toUpperCase()), texteVariable(auteur) || "un conseiller", p] };
}

// ---- LE PROJET D'UN PROSPECT (décision « a », 01/10/2026) ----
// La fiche porte le NOM du projet tel qu'on l'a choisi (« Solaire »,
// « Forage », ou ce qu'on a tapé) ; la relance l'ACCORDE après « votre
// projet » : « d'installation solaire », « de forage », « d'éclairage ».
// Deux métiers d'origine ont une tournure à eux ; tout le reste prend
// « de » (« d' » devant une voyelle ou un h muet), en minuscules.
const TOURNURES_PROJET = { solaire: "d'installation solaire", garage: "de portail ou de garage" };
export function projetDansLaPhrase(projet) {
  const p = texteVariable(projet);
  if (!p) return "";
  const bas = p.toLowerCase();
  const sansAccent = bas.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (TOURNURES_PROJET[sansAccent]) return TOURNURES_PROJET[sansAccent];
  if (/^(de |d'|d’)/.test(bas)) return bas;
  return /^[aeiouyh]/.test(sansAccent) ? `d'${bas}` : `de ${bas}`;
}

// ---------------------------------------------------------------
// 🏗 LE MOT AUX CLIENTS D'INSTALLATION — `suivi_installation` (15/11/2026).
// Timo : « merci de nous avoir confié votre installation {{solaire}}… ou pour
// autre projet de {{garage}} ; {{pompage}}… ajouter les contacts de BMI » →
// le texte mis au propre, accepté (« texte ok, lance »). MARKETING, fr, trois
// trous DANS L'ORDRE : 1 le client, 2 SON installation (« solaire
// résidentiel », « de portail », « de forage »), 3 les AUTRES métiers de BMI
// sur une ligne (« garage, forage, vidéosurveillance »). C'est CE texte qui
// se crée chez YCloud, mot pour mot ; les contacts sont le bloc court commun.
export const TEXTE_SUIVI_INSTALLATION = [
  "Bonjour {{1}},",
  "Merci de nous avoir confié votre installation {{2}}. Notre équipe reste à votre disposition pour l'entretien, ou pour un autre projet : {{3}}.",
  "Répondez simplement à ce message.",
  "",
  ...BLOC_CONTACT_COURT,
].join("\n");
// {{2}} : le devis dit le métier (portail, métier d'un devis sans calcul) ;
// sinon le type noté sur le chantier ; rien de connu → « BMI TOGO » (Meta
// refuse un trou vide), la règle du rappel d'entretien.
export function installationDuSuivi({ chantier, devis, nomMetier } = {}) {
  if (devis && devis.type_devis === "garage") return "de portail";
  if (devis && devis.type_devis === "autre") {
    const m = texteVariable(nomMetier);
    if (m && !/^autre$/i.test(m)) return projetDansLaPhrase(m);
  }
  return installationPourRappel(chantier && chantier.type_installation);
}
// {{3}} : les métiers réglés dans ⚙ Paramètres, sans « Autre » ni celui que le
// client a déjà (`deja` = l'identifiant de son métier : "solaire", "garage",
// ou celui d'un devis sans calcul). Aucun autre métier → une formule sûre.
export const AUTRES_PROJETS_DEFAUT = "solaire, portail, domotique";
export function autresProjets(domaines, deja) {
  const d = String(deja || "").toLowerCase();
  const noms = (Array.isArray(domaines) ? domaines : [])
    .filter((x) => x && x.id && String(x.id).toLowerCase() !== "autre" && String(x.id).toLowerCase() !== d)
    .map((x) => texteVariable(String(x.nom || x.id)).toLowerCase())
    .filter((n) => n && n !== "autre");
  return [...new Set(noms)].join(", ") || AUTRES_PROJETS_DEFAUT;
}
// Le métier DÉJÀ pris, pour ne pas le reproposer.
export const metierDuSuivi = ({ devis } = {}) =>
  !devis ? "solaire" : devis.type_devis === "garage" ? "garage" : devis.type_devis === "autre" ? String(devis.domaine || "autre") : "solaire";
export function envoiSuiviInstallation({ nom, chantier, devis, nomMetier, domaines }) {
  return {
    modele: "suivi_installation",
    variables: [
      texteVariable(nom) || "cher client",
      installationDuSuivi({ chantier, devis, nomMetier }),
      autresProjets(domaines, metierDuSuivi({ devis })),
    ],
  };
}
// Le texte de repli, mot pour mot celui du modèle.
export const texteSuiviInstallation = (envoi) =>
  TEXTE_SUIVI_INSTALLATION.replace("{{1}}", envoi.variables[0]).replace("{{2}}", envoi.variables[1]).replace("{{3}}", envoi.variables[2]);

// Le texte lisible (pour le fil, le banc, un jour un repli à la main).
export function texteRecuVente(envoi) {
  if (!envoi) return "";
  return texteRecu(envoi);
}

// ---------------------------------------------------------------
// 🧾 LE REÇU D'UN VERSEMENT, LE REÇU D'UNE RÉSERVATION (25/09/2026)
// ---------------------------------------------------------------
// Timo : « les réservations et les règlements de dette auront aussi les
// messages ? » → « Lance avec ces deux textes ». Mot pour mot chez Meta.
// Mêmes règles que le reçu de vente : ils partent tout seuls, sans question
// et SANS REPLI (WhatsApp ne s'ouvre jamais) ; rien en formation, rien sans
// numéro ; le {{7}} est le téléphone de la boutique, sinon le numéro BMI.
export const TEXTE_RECU_REGLEMENT = [
  "Bonjour {{1}},",
  "BMI TOGO a bien reçu votre versement de {{2}} le {{3}} ({{4}}).",
  "Reçu N° {{5}} : {{6}}.",
  "Pour toute question veuillez contacter : {{7}}.",
  "Merci de votre confiance. BMI TOGO — Les bâtiments modernes et intelligents",
  "www.bmitogo.com",
].join("\n");
export const TEXTE_RECU_RESERVATION = [
  "Bonjour {{1}},",
  "Votre réservation du {{2}} à {{3}} est bien enregistrée.",
  "Réservation N° {{4}} : {{5}}, {{6}}.",
  "La marchandise vous sera remise dès qu'elle sera disponible.",
  "Pour toute question veuillez contacter : {{7}}.",
  "Merci de votre confiance. BMI TOGO — Les bâtiments modernes et intelligents",
].join("\n");

// Le moyen d'un VERSEMENT, en toutes lettres (trou 4) : la formule du reçu
// de vente sans son « payé ». Un versement n'est jamais « à crédit ».
export function moyenVersement(paiement) {
  const p = String(paiement || "");
  if (!p || /cr[ée]dit/i.test(p)) return "en espèces";
  return formulePaiement({ paiement: p }).replace(/^payé /, "");
}
// Où en est la dette APRÈS ce versement (trou 6).
export function situationDette({ total, paye, fmt }) {
  const f = typeof fmt === "function" ? fmt : (n) => `${n} F`;
  const reste = Math.max(0, Number(total || 0) - Number(paye || 0));
  return reste > 0 ? `il reste ${f(reste)} sur un total de ${f(Number(total || 0))}` : "votre compte est soldé, merci";
}
const nomClientRecu = (nom) => {
  const n = texteVariable(nom);
  return !n || /client non renseign/i.test(n) ? "cher client" : n;
};
// `dette` = la dette APRÈS le versement ; `versement` = la ligne qu'on vient
// d'ajouter. Rend null sans numéro ou sans montant (rien à envoyer).
// `numeroDe` = la règle du numéro de reçu (`numeroRecuDette`, core.js — ce
// fichier n'importe rien) : une vieille dette sans numéro enregistré reçoit
// le MÊME numéro que son reçu imprimé, jamais un tiret (Timo, 25/09/2026).
const numeroDeLaDette = (d, numeroDe) =>
  texteVariable(typeof numeroDe === "function" ? numeroDe(d) : d.numero) || "—";
export function envoiRecuReglement({ dette, versement, boutique, fmt, dFR, numeroDe }) {
  if (!dette || !String(dette.tel || "").replace(/\D/g, "")) return null;
  const m = Number(versement?.montant);
  if (!Number.isFinite(m) || m <= 0) return null;
  const f = typeof fmt === "function" ? fmt : (n) => `${n} F`;
  const d = typeof dFR === "function" ? dFR : (x) => String(x || "");
  return {
    modele: "recu_reglement",
    variables: [
      nomClientRecu(dette.client),
      f(m),
      d(versement.date) || "aujourd'hui",
      moyenVersement(versement.paiement),
      numeroDeLaDette(dette, numeroDe),
      situationDette({ total: dette.montant, paye: dette.paye, fmt: f }),
      texteVariable(boutique?.tel) || NUMERO_BMI_PRINCIPAL,
    ],
  };
}
// La réservation telle qu'enregistrée (son avance est DANS `paye` : on ne
// l'annonce pas une seconde fois par un reçu de versement).
export function envoiRecuReservation({ reservation, boutique, fmt, dFR, numeroDe }) {
  const r = reservation;
  if (!r || !String(r.tel || "").replace(/\D/g, "")) return null;
  const total = Number(r.montant);
  if (!Number.isFinite(total) || total <= 0) return null;
  const f = typeof fmt === "function" ? fmt : (n) => `${n} F`;
  const d = typeof dFR === "function" ? dFR : (x) => String(x || "");
  const paye = Math.max(0, Number(r.paye || 0));
  const reste = Math.max(0, total - paye);
  const situation = reste <= 0 ? "entièrement payée"
    : paye > 0 ? `avance ${f(paye)}, reste ${f(reste)}` : `aucune avance, reste ${f(reste)}`;
  return {
    modele: "recu_reservation",
    variables: [
      nomClientRecu(r.client),
      d(r.date) || "aujourd'hui",
      texteVariable(r.boutique) || "BMI TOGO",
      numeroDeLaDette(r, numeroDe),
      f(total),
      situation,
      texteVariable(boutique?.tel) || NUMERO_BMI_PRINCIPAL,
    ],
  };
}

// ---------------------------------------------------------------
// ✏️ LA REMISE APRÈS-VENTE (29/10/2026, Timo : « Je veux que ça soit une
// fonctionnalité » → « 1 admin + gérant, 2 oui, 3 ok, 4 oui, 5 oui, lance »)
// ---------------------------------------------------------------
// UTILITY, mêmes règles que le reçu d'un versement : part tout seul, sans
// question ni repli, rien en formation, rien sans numéro. Règle de la
// remise : lib/remiseApresVente.js.
export const TEXTE_REMISE_APRES_VENTE = [
  "Bonjour {{1}},",
  "Une remise de {{2}} vous a été accordée sur votre achat (reçu N° {{3}}).",
  "Motif : {{4}}.",
  "{{5}}",
  "Pour toute question veuillez contacter : {{6}}.",
  "Merci de votre confiance. BMI TOGO — Les bâtiments modernes et intelligents",
].join("\n");
// Où en est la vente APRÈS la remise (trou 5) : la dette qui diminue (même
// phrase que `situationDette`), ou l'argent rendu (jamais les deux à la fois).
export function situationRemiseApresVente({ rembourse, moyen, dette, fmt }) {
  const f = typeof fmt === "function" ? fmt : (n) => `${n} F`;
  if (dette) return situationDette({ total: dette.montant, paye: dette.paye, fmt: f });
  return rembourse > 0 ? `${f(rembourse)} vous a été rendu (${moyenVersement(moyen)}).` : "votre compte est soldé, merci.";
}
export function envoiRemiseApresVente({ client, tel, numero, montant, motif, situation, boutique, fmt }) {
  if (!String(tel || "").replace(/\D/g, "")) return null;
  const m = Number(montant);
  if (!Number.isFinite(m) || m <= 0) return null;
  const f = typeof fmt === "function" ? fmt : (n) => `${n} F`;
  const mo = sansPointFinal(motif);
  const s = texteVariable(situation);
  const n = texteVariable(numero);
  if (!mo || !s || !n) return null;
  return {
    modele: "remise_apres_vente",
    variables: [nomClientRecu(client), f(m), n, mo, s, texteVariable(boutique?.tel) || NUMERO_BMI_PRINCIPAL],
  };
}

// ---------------------------------------------------------------
// 📅 L'ANNULATION D'UNE RÉSERVATION (30/11/2026) — à créer chez YCloud mot pour mot
// ---------------------------------------------------------------
// UTILITY. Part tout seul du numéro BMI juste après l'annulation (sans question ni
// repli), rien en formation, rien sans numéro. Le motif reste INTERNE : jamais écrit.
export const TEXTE_RESERVATION_ANNULEE = [
  "Bonjour {{1}},",
  "Nous vous informons que votre réservation N° {{2}} chez BMI TOGO a été annulée.",
  "{{3}}",
  "Pour toute question, contactez-nous au {{4}}.",
  "Merci de votre confiance.",
  ...BLOC_CONTACT_COURT,
].join("\n");
// Où en est l'argent (trou 3), sur UNE ligne : l'avance rendue — avec le moyen par
// lequel elle l'a été —, ou rien n'était versé. Une avance dont le remboursement
// n'est pas noté n'est JAMAIS annoncée comme rendue : pas d'avis (null).
export function envoiReservationAnnulee({ reservation, boutique, fmt, numeroDe, tel }) {
  const r = reservation;
  const numTel = tel || r?.tel;
  if (!r || r.statut !== "annulee" || !String(numTel || "").replace(/\D/g, "")) return null;
  const f = typeof fmt === "function" ? fmt : (n) => `${n} F`;
  const paye = Math.max(0, Number(r.paye || 0));
  let situation;
  if (paye <= 0) situation = "Aucun versement n'avait été effectué : aucun remboursement n'est dû.";
  else if (r.rembourse) situation = `Les ${f(paye)} que vous aviez versés vous ont été rendus (${moyenVersement(r.rembourse.moyen)}).`;
  else return null;
  return {
    modele: "reservation_annulee",
    variables: [nomClientRecu(r.client), numeroDeLaDette(r, numeroDe), situation, texteVariable(boutique?.tel) || NUMERO_BMI_PRINCIPAL],
  };
}

// ---------------------------------------------------------------
// 🧾 LE BON DE REPRISE, LE BON DE RETOUR (25/09/2026)
// ---------------------------------------------------------------
// Timo, avec l'exemple du bon d'EZO ENERGY : la forme du bon imprimé, ligne
// pour ligne, mot pour mot chez Meta. Deux écarts voulus : la dernière ligne
// n'est PAS le mot de la boutique (« Les articles vendus ne sont ni repris,
// ni échangés » contredirait un bon de reprise), et pas de ligne de
// formation (rien ne part du numéro BMI en formation).
const TIRETS = "------------------------";
export const TEXTE_BON_REPRISE = [
  "↩ *BON DE REPRISE — {{1}}*",
  "{{2}}",
  "Tél : {{3}}",
  TIRETS,
  "N° : {{4}}",
  "Date : {{5}}",
  "Reçu d'origine : {{6}}",
  "Client : {{7}}",
  TIRETS,
  "{{8}}",
  "Motif : {{9}}",
  "Valeur reprise : {{10}}",
  "{{11}}",
  "L'article est repris par BMI ; le reçu de vente reste valable pour le reste.",
  TIRETS,
  "Établi par : {{12}}",
  "Merci de votre confiance. BMI TOGO",
].join("\n");
export const TEXTE_BON_RETOUR = [
  "🔁 *BON DE RETOUR (garantie) — {{1}}*",
  "{{2}}",
  "Tél : {{3}}",
  TIRETS,
  "N° : {{4}}",
  "Date : {{5}}",
  "Reçu d'origine : {{6}}",
  "Client : {{7}}",
  TIRETS,
  "{{8}}",
  "Motif : {{9}}",
  "L'article défectueux est repris par BMI (SAV) et remplacé par un article neuf, même quantité.",
  "{{10}}",
  TIRETS,
  "Établi par : {{11}}",
  "Merci de votre confiance. BMI TOGO",
].join("\n");

// Ce qui a été réglé sur une reprise (trou 11) : la dette réduite, l'argent
// rendu, ou les deux — les mêmes mots que le bon imprimé.
export function reglementReprise(bon, fmt) {
  const f = typeof fmt === "function" ? fmt : (n) => `${n} F`;
  const dette = bon?.dette ? `Dette réduite de ${f(bon.dette.reduction)}${bon.dette.numero ? ` (dette ${texteVariable(bon.dette.numero)})` : ""}` : "";
  const rendu = Number(bon?.rembourse) > 0 ? `Rendu au client : ${f(bon.rembourse)}${bon.moyen ? ` (${texteVariable(bon.moyen)})` : ""}` : "";
  if (dette && rendu) return `${dette} ; ${rendu}`;
  if (dette) return `${dette} : rien à rendre`;
  return rendu || "Rien à rendre";
}
// Les frais d'un échange (trou 10).
export function fraisRetour(bon, fmt) {
  const f = typeof fmt === "function" ? fmt : (n) => `${n} F`;
  if (!bon?.frais || bon.gratuit) return "Échange GRATUIT sous garantie.";
  const detail = texteVariable(bon.frais.detail);
  const numero = texteVariable(bon.frais.numero);
  return `Frais facturés : ${f(bon.frais.montant)}${detail ? ` (${detail})` : ""}${numero ? ` — dette ${numero}` : ""}`;
}
// Le modèle et ses trous, depuis le bon (lib/bons.js : `bonReprise` /
// `bonRetour`). Rend null sans numéro de téléphone : rien à envoyer, et ce
// n'est pas une panne. ⚠ Aucun trou vide (Meta refuse) : adresse → « Lomé,
// Togo » comme le bon imprimé, téléphone → celui de BMI.
export function envoiBon({ bon, boutique, fmt, dFR }) {
  if (!bon || !String(bon.tel || "").replace(/\D/g, "")) return null;
  const reprise = bon.type === "reprise";
  const f = typeof fmt === "function" ? fmt : (n) => `${n} F`;
  const d = typeof dFR === "function" ? dFR : (x) => String(x || "");
  const client = texteVariable(bon.client);
  const tete = [
    texteVariable(bon.boutique) || "BMI TOGO",
    texteVariable(boutique?.adresse) || "Lomé, Togo",
    texteVariable(boutique?.tel) || NUMERO_BMI_PRINCIPAL,
    texteVariable(bon.numero) || "—",
    d(bon.date) || "aujourd'hui",
    `${texteVariable(bon.recu) || "—"}${bon.dateVente ? ` du ${d(bon.dateVente)}` : ""}`,
    !client || /client non renseign/i.test(client) ? "Non renseigné" : client,
    // Plusieurs articles repris d'un coup (06/10/2026) : la liste sur UNE ligne
    // (Meta refuse un retour à la ligne dans un trou), la règle du reçu détaillé.
    bon.lignes?.length > 1 ? listeArticlesRecu(bon.lignes) : `${Number(bon.qte) || 1} × ${texteVariable(bon.article) || "article"}`,
    texteVariable(bon.motif) || "Non précisé",
  ];
  const par = texteVariable(bon.par) || "BMI TOGO";
  return reprise
    ? { modele: "bon_reprise", variables: [...tete, f(bon.montant), reglementReprise(bon, f), par] }
    : { modele: "bon_retour", variables: [...tete, fraisRetour(bon, f), par] };
}

// Le texte lisible d'un envoi, quel que soit le reçu.
export function texteRecu(envoi) {
  if (!envoi) return "";
  const t = { proforma: TEXTE_PROFORMA, recu_vente: TEXTE_RECU_VENTE, recu_vente_detail: TEXTE_RECU_VENTE_DETAIL, recu_depot_chantier: TEXTE_RECU_DEPOT_CHANTIER, recu_reglement: TEXTE_RECU_REGLEMENT, recu_reservation: TEXTE_RECU_RESERVATION, bon_reprise: TEXTE_BON_REPRISE, bon_retour: TEXTE_BON_RETOUR, recu_pdf: TEXTE_RECU_PDF, proforma_pdf: TEXTE_PROFORMA_PDF, proforma_modifiee_pdf: TEXTE_PROFORMA_MODIFIEE_PDF }[envoi.modele];
  return t ? envoi.variables.reduce((x, v, i) => x.replace(`{{${i + 1}}}`, v), t) : "";
}

// ---------------------------------------------------------------
// 👨‍💼 L'ALERTE À L'ADMINISTRATEUR : UN CLIENT DEMANDE UNE PERSONNE (25/09/2026)
// ---------------------------------------------------------------
// Texte de Timo (« Lance avec ce texte »), mot pour mot chez Meta :
export const TEXTE_ALERTE_CONSEILLER = "Bonjour {{1}}, un client demande à parler à un conseiller : {{2}} ({{3}}). Répondez-lui depuis l'application BMI, onglet WhatsApp. BMI TOGO";
// Le réglage : `alerte_conseiller = { conseillers: [{ tel, nom }] }` sur les
// boutiques (une politique, comme l'assistant — rien à coller), lu sur une
// boutique RÉELLE seulement : une boutique de formation ne commande pas une
// alerte réelle.
// 👥 PLUSIEURS CONSEILLERS (07/10/2026, Timo : « on peut ajouter 2 ou 3 ou 4
// conseillers » → « A oui ») : jusqu'à 4, et TOUS reçoivent l'alerte, chacun
// avec SON nom dans « Bonjour {{1}} ». ⚠ L'ancien réglage (un seul
// `{ tel, nom }`) se lit encore : il devient une liste d'un conseiller.
export const MAX_CONSEILLERS_ALERTE = 4;
export function conseillersAlerte(boutiques) {
  const b = (boutiques || []).find((x) => x && !x.formation && x.alerte_conseiller
    && ((Array.isArray(x.alerte_conseiller.conseillers) && x.alerte_conseiller.conseillers.length) || x.alerte_conseiller.tel));
  if (!b) return [];
  const a = b.alerte_conseiller;
  const liste = Array.isArray(a.conseillers) ? a.conseillers : [{ tel: a.tel, nom: a.nom }];
  return liste.filter((c) => c && String(c.tel || "").trim())
    .map((c) => ({ tel: String(c.tel).trim(), nom: String(c.nom || "").trim() }))
    .slice(0, MAX_CONSEILLERS_ALERTE);
}
export const poserConseillersAlerte = (boutiques, liste) => {
  const propre = (liste || []).filter((c) => c && String(c.tel || "").trim())
    .map((c) => ({ tel: String(c.tel).trim(), nom: String(c.nom || "").trim() }));
  return (boutiques || []).map((b) => ({ ...b, alerte_conseiller: propre.length ? { conseillers: propre } : null }));
};
// La liste entière : 4 au plus, un nom et un vrai numéro pour chacun, jamais
// le numéro BMI, jamais deux fois le même numéro. Vide = alerte coupée.
export function critiqueConseillersAlerte(liste) {
  const pleins = (liste || []).filter((c) => c && (String(c.tel || "").trim() || String(c.nom || "").trim()));
  if (pleins.length > MAX_CONSEILLERS_ALERTE) return `${MAX_CONSEILLERS_ALERTE} conseillers au plus.`;
  const vus = new Set();
  for (const c of pleins) {
    const nom = String(c.nom || "").trim();
    const tel = String(c.tel || "").trim();
    if (!tel) return `Il manque le numéro de ${nom}.`;
    if (!nom) return `Il manque le nom du conseiller au ${tel}.`;
    const motif = critiqueNumeroAlerte(tel);
    if (motif) return `${nom} : ${motif}`;
    const huit = tel.replace(/\D/g, "").slice(-8);
    if (vus.has(huit)) return `Le numéro ${tel} est déjà dans la liste.`;
    vus.add(huit);
  }
  return "";
}
// Vide = alerte coupée (accepté). Sinon : un vrai numéro, et JAMAIS le numéro
// BMI lui-même (il ne peut pas s'écrire à lui-même).
export function critiqueNumeroAlerte(tel) {
  const d = String(tel || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.length < 8) return "Ce numéro est trop court : écrivez les 8 chiffres (ou avec l'indicatif +228).";
  if (d.slice(-8) === NUMERO_BMI_PRINCIPAL.replace(/\D/g, "").slice(-8)) return "C'est le numéro BMI lui-même : il ne peut pas s'écrire à lui-même. Mettez un numéro personnel.";
  return "";
}
// Les trois trous, dans l'ordre du modèle. Jamais un trou vide (Meta refuse).
export function variablesAlerte({ administrateur, client, numero } = {}) {
  return [texteVariable(administrateur) || "administrateur", texteVariable(client) || "client sans nom", texteVariable(numero) || "numéro inconnu"];
}

// ---------------------------------------------------------------
// 💸 L'AVIS DE PAIEMENT D'UN SALAIRE — `virement_salaire` (03/10/2026)
// ---------------------------------------------------------------
// Le texte de Timo, mot pour mot tel qu'il l'a créé chez YCloud le
// 03/10/2026 (UTILITY, fr) — titre, lignes vides et double espace compris.
export const TEXTE_VIREMENT_SALAIRE = [
  "Bonjour {{1}},",
  "",
  "Virement de salaire",
  "",
  "BMI TOGO vous informe que votre salaire du mois de  {{2}} a été payé le {{3}}.",
  "Montant : {{4}} {{5}}. Référence : {{6}}.",
  "",
  "Merci de confirmer la réception depuis votre espace sur :",
  "gestion.bmitogo.com, dans l'onglet « Salaire ».",
  "",
  "{{7}}",
  "E-mail : contact@bmitogo.com",
].join("\n");
// Le texte proposé le 03/10/2026 (décision « b ») pour un mois AVEC retenue
// de crédit. ⚠ Si Timo le crée chez YCloud autrement, on recopie le sien ici.
export const TEXTE_VIREMENT_SALAIRE_CREDIT = [
  "Bonjour {{1}},",
  "",
  "Virement de salaire",
  "",
  "BMI TOGO vous informe que votre salaire du mois de {{2}} a été payé le {{3}}.",
  "Salaire : {{4}}",
  "Retenue crédit BMI : {{5}}",
  "Montant versé : {{6}} {{7}}. Référence : {{8}}.",
  "Reste à rembourser sur votre crédit : {{9}}.",
  "",
  "Merci de confirmer la réception depuis votre espace sur :",
  "gestion.bmitogo.com, dans l'onglet « Salaire ».",
  "",
  "{{10}}",
  "E-mail : contact@bmitogo.com",
].join("\n");
// Rend null sans numéro sur la fiche de l'employé ou sans montant.
// `reference` = celle tapée au virement, sinon le N° du bulletin (Meta refuse
// un trou vide). `initiateur` = { role, tel } de celui qui paie — son numéro,
// sinon celui de BMI. Cette règle n'importe rien : l'écran passe le libellé
// du rôle, le mois en lettres, le format d'argent et de date.
// `retenue` > 0 (une échéance de crédit BMI retenue ce mois-là) → le modèle
// `virement_salaire_credit`, avec `resteCredit` (ce qui reste dû APRÈS la
// retenue) ; sinon le modèle simple.
export function envoiVirementSalaire({ employe, tel, mois, date, montant, moyen, reference, initiateur, retenue = 0, resteCredit = 0, fmt, dFR }) {
  if (!String(tel || "").replace(/\D/g, "")) return null;
  const m = Number(montant);
  if (!Number.isFinite(m) || m <= 0) return null;
  const f = typeof fmt === "function" ? fmt : (n) => `${n} F`;
  const d = typeof dFR === "function" ? dFR : (x) => String(x || "");
  const role = texteVariable(initiateur?.role) || "BMI TOGO";
  const numero = texteVariable(initiateur?.tel) || NUMERO_BMI_PRINCIPAL;
  const r = Math.max(0, Number(retenue) || 0);
  if (r > 0) {
    return {
      modele: "virement_salaire_credit",
      variables: [
        texteVariable(employe) || "cher collaborateur",
        texteVariable(mois) || "ce mois",
        d(date) || "aujourd'hui",
        f(m + r),
        f(r),
        f(m),
        moyenVersement(moyen),
        texteVariable(reference) || "—",
        f(Math.max(0, Number(resteCredit) || 0)),
        `${role} ${numero}`,
      ],
    };
  }
  return {
    modele: "virement_salaire",
    variables: [
      texteVariable(employe) || "cher collaborateur",
      texteVariable(mois) || "ce mois",
      d(date) || "aujourd'hui",
      f(m),
      moyenVersement(moyen),
      texteVariable(reference) || "—",
      `${role} ${numero}`,
    ],
  };
}

// ---------------------------------------------------------------
// ⏳ LA RELANCE DE CONFIRMATION D'UN SALAIRE — `rappel_confirmation_salaire`
// (31/10/2026, « a et b ») — LE TEXTE DE TIMO, mot pour mot. Cinq trous,
// dans SON ordre : salarié, mois / année, montant (le chiffre seul : le texte
// écrit « FCFA »), date du paiement, mode de paiement. Rend null sans numéro
// ou sans montant.
// ---------------------------------------------------------------
export const TEXTE_RAPPEL_CONFIRMATION_SALAIRE = [
  "Bonjour {{1}},",
  "",
  "Votre salaire du mois de {{2}} a été enregistré dans le système de gestion BMI.",
  "",
  "Nous vous invitons à vous connecter à votre espace personnel avec gestion.bmitogo.com afin de vérifier et de confirmer la réception de votre salaire.",
  "",
  "Montant : {{3}} FCFA",
  "Date de paiement : {{4}}",
  "Mode de paiement : {{5}}",
  "",
  "Merci de cliquer sur « Confirmer la réception » après vérification.",
  "",
  "Cordialement,",
  "Administration – BMI TOGO",
].join("\n");
export function envoiRappelConfirmationSalaire({ employe, tel, mois, date, montant, moyen, fmt, dFR }) {
  if (!String(tel || "").replace(/\D/g, "")) return null;
  const m = Number(montant);
  if (!Number.isFinite(m) || m <= 0) return null;
  const f = typeof fmt === "function" ? fmt : (n) => `${n} F`;
  const d = typeof dFR === "function" ? dFR : (x) => String(x || "");
  return {
    modele: "rappel_confirmation_salaire",
    variables: [
      texteVariable(employe) || "cher collaborateur",
      texteVariable(mois) || "ce mois",
      // le chiffre seul : « FCFA » est écrit dans le texte
      String(f(m)).replace(/\s*F\s*$/, ""),
      d(date) || "ces derniers jours",
      texteVariable(moyen) || "non précisé",
    ],
  };
}
// Le texte du repli (bouton de 💵 Salaires sans le numéro BMI) : celui du
// modèle, mot pour mot, trous remplis.
export const texteRappelConfirmationSalaire = (variables) =>
  TEXTE_RAPPEL_CONFIRMATION_SALAIRE.replace(/\{\{(\d+)\}\}/g, (_, n) => String((variables || [])[Number(n) - 1] ?? ""));

// ---------------------------------------------------------------
// 🔧 LA PART DES FRAIS D'INSTALLATION PAYÉE — `prime_installation_payee`
// (07/10/2026, « b, texte ok, lance ») — le texte proposé, accepté tel quel.
// ---------------------------------------------------------------
export const TEXTE_PRIME_INSTALLATION_PAYEE = "Bonjour {{1}}, votre part des frais d'installation du chantier {{2}} vous a été payée le {{3}} : {{4}} ({{5}}). {{6}} Détail dans votre espace sur gestion.bmitogo.com. Merci pour votre travail. BMI TOGO";
// `montant` = ce qu'il REÇOIT (net de la retenue). Tout retenu → 0 F, et le
// moyen dit « entièrement retenu ». Rend null sans numéro.
export function envoiPrimeInstallationPayee({ employe, tel, client, date, montant, moyen, retenue = 0, fmt, dFR }) {
  if (!String(tel || "").replace(/\D/g, "")) return null;
  const net = Math.max(0, Number(montant) || 0);
  const r = Math.max(0, Number(retenue) || 0);
  if (net <= 0 && r <= 0) return null;
  const f = typeof fmt === "function" ? fmt : (n) => `${n} F`;
  const d = typeof dFR === "function" ? dFR : (x) => String(x || "");
  return {
    modele: "prime_installation_payee",
    variables: [
      texteVariable(employe) || "cher collaborateur",
      texteVariable(client) || "votre client",
      d(date) || "aujourd'hui",
      f(net),
      net > 0 ? moyenVersement(moyen) : "entièrement retenu",
      r > 0 ? `Retenue pour outil perdu : ${f(r)}.` : "Aucune retenue.",
    ],
  };
}

// ---------------------------------------------------------------
// 🏠 LE LOYER QUI ATTEND LE PROPRIÉTAIRE — `loyer_disponible` (10/10/2026)
// ---------------------------------------------------------------
// Le texte proposé et accepté par Timo, mot pour mot chez Meta.
export const TEXTE_LOYER_DISPONIBLE = "Bonjour {{1}}, le loyer de {{2}} pour {{3}} est disponible. Vous pouvez passer le récupérer auprès de {{4}} à la boutique {{5}}. Contact : {{6}}. Merci de votre confiance. BMI TOGO";
// 31/10/2026 : le RAPPEL (« 📲 Le rappeler », propriétaire déjà prévenu) a
// son propre texte — le texte proposé et accepté par Timo, créé chez YCloud.
export const TEXTE_RAPPEL_LOYER_DISPONIBLE = "Bonjour {{1}}, petit rappel de BMI TOGO : le loyer de {{2}} pour {{3}} vous attend toujours. Vous pouvez passer le récupérer auprès de {{4}} à la boutique {{5}}. Contact : {{6}}. Merci de votre confiance. BMI TOGO";
// `mois` arrive DÉJÀ en clair (`moisEnClair`, lib/loyer.js — ce fichier
// n'importe rien). Rend null sans numéro du propriétaire ou sans montant.
// `rappel` : le propriétaire a déjà été prévenu → `rappel_loyer_disponible`.
export function envoiLoyerDisponible({ proprietaire, tel, montant, mois, aupres, boutique, telBoutique, fmt, rappel = false }) {
  if (!String(tel || "").replace(/\D/g, "")) return null;
  const m = Number(montant);
  if (!Number.isFinite(m) || m <= 0) return null;
  const f = typeof fmt === "function" ? fmt : (n) => `${n} F`;
  return {
    modele: rappel ? "rappel_loyer_disponible" : "loyer_disponible",
    variables: [
      texteVariable(proprietaire) || "Monsieur, Madame",
      f(m),
      texteVariable(mois) || "ce mois",
      texteVariable(aupres) || "la gérance",
      texteVariable(boutique) || "BMI TOGO",
      texteVariable(telBoutique) || NUMERO_BMI_PRINCIPAL,
    ],
  };
}
export const texteLoyerDisponible = (envoi) =>
  envoi ? envoi.variables.reduce((x, v, i) => x.split(`{{${i + 1}}}`).join(v), envoi.modele === "rappel_loyer_disponible" ? TEXTE_RAPPEL_LOYER_DISPONIBLE : TEXTE_LOYER_DISPONIBLE) : "";

// ---------------------------------------------------------------
// 💰 LA COMMISSION DEVENUE DUE — `commission_due` (03/10/2026)
// ---------------------------------------------------------------
// Le texte de Timo, sa faute de frappe « /? » corrigée et la phrase de
// l'espace devenue le trou 4 (« 1 oui, 2 … boutique rattachée avec son
// numéro et les coordonnées de BMI »).
export const TEXTE_COMMISSION_DUE = [
  "Bonjour {{1}},",
  "",
  "Commission BMI TOGO",
  "",
  "Votre commission de {{2}} pour le chantier / la vente de {{3}} est désormais due : les travaux ont été réceptionnés et le client a soldé son paiement.",
  "Elle vous sera réglée prochainement. {{4}}",
  "",
  "BMI TOGO — E-mail : contact@bmitogo.com",
  "Tel: +228 99 96 84 88 / +228 91 13 05 11",
].join("\n");
export const SUITE_ESPACE = "Détail dans votre espace sur gestion.bmitogo.com.";
// Un apporteur externe n'a pas d'espace : il passe à la boutique rattachée.
export const suiteBoutique = (boutique) =>
  `Pour la recevoir, passez à la boutique ${texteVariable(boutique?.nom) || "BMI TOGO"} (Tél : ${texteVariable(boutique?.tel) || NUMERO_BMI_PRINCIPAL}).`;
export function envoiCommissionDue({ nom, tel, montant, client, espace, boutique, fmt }) {
  if (!String(tel || "").replace(/\D/g, "")) return null;
  const m = Number(montant);
  if (!Number.isFinite(m) || m <= 0) return null;
  const f = typeof fmt === "function" ? fmt : (n) => `${n} F`;
  return {
    modele: "commission_due",
    variables: [
      texteVariable(nom) || "cher partenaire",
      f(m),
      texteVariable(client) || "votre client",
      espace ? SUITE_ESPACE : suiteBoutique(boutique),
    ],
  };
}

// ---------------------------------------------------------------
// 💰 LA COMMISSION PAYÉE — `commission_payee` (13/11/2026)
// ---------------------------------------------------------------
// Timo : « lorsque c'est payé, l'apporteur ou le commercial ne reçoit pas de
// nouveau message ? » → non (le commercial avait un message dans l'application,
// l'apporteur externe et le parrain RIEN) → « A a, B texte ok, lance ». Le texte
// proposé ce jour-là, accepté tel quel, mot pour mot chez Meta.
// 🏦 21/12/2026 : les deux avis au gérant (ou au comptable) — les textes proposés
// à Timo, « remettre l'argent à {{utilisateur}} » de lui. À créer chez YCloud :
// `paiement_a_valider` et `sortie_a_remettre` (utility, fr).
export const TEXTE_PAIEMENT_A_VALIDER =
  "Bonjour {{1}}, une demande de paiement attend votre validation sur la caisse de {{2}} : {{3}} de {{4}} pour {{5}}, motif : {{6}}. "
  + "Demandée par {{7}}. Merci de la valider et de la payer dans l'application, puis de remettre l'argent à {{8}}. BMI TOGO";
export const TEXTE_SORTIE_A_REMETTRE =
  "Bonjour {{1}}, une sortie a été validée et payée dans l'application sur la caisse de {{2}} : {{3}} de {{4}} pour {{5}}, motif : {{6}}. "
  + "Il ne reste qu'à remettre l'argent à {{7}}. Validée par {{8}}. BMI TOGO";
// Le destinataire (gérant ou comptable) reçoit le message ; le bénéficiaire est nommé deux fois.
export function envoiPaiementAValider({ destinataire, caisse, type, montant, beneficiaire, motif, demandeur, fmt }) {
  if (!(Number(montant) > 0) || !texteVariable(beneficiaire)) return null;
  return { modele: "paiement_a_valider", variables: [texteVariable(destinataire) || "Bonjour", texteVariable(caisse), texteVariable(type), texteVariable(fmt(Number(montant))), texteVariable(beneficiaire), texteVariable(motif) || "non précisé", texteVariable(demandeur) || "l'administrateur", texteVariable(beneficiaire)] };
}
export function envoiSortieARemettre({ destinataire, caisse, type, montant, beneficiaire, motif, validateur, fmt }) {
  if (!(Number(montant) > 0) || !texteVariable(beneficiaire)) return null;
  return { modele: "sortie_a_remettre", variables: [texteVariable(destinataire) || "Bonjour", texteVariable(caisse), texteVariable(type), texteVariable(fmt(Number(montant))), texteVariable(beneficiaire), texteVariable(motif) || "non précisé", texteVariable(beneficiaire), texteVariable(validateur) || "l'administrateur"] };
}

export const TEXTE_COMMISSION_PAYEE = [
  "Bonjour {{1}},",
  "",
  "Commission BMI TOGO",
  "",
  "Votre commission de {{2}} {{3}} vous a été payée le {{4}} ({{5}}).",
  "{{6}}",
  "",
  "BMI TOGO — E-mail : contact@bmitogo.com",
  "Tel: +228 99 96 84 88 / +228 91 13 05 11",
].join("\n");
// Le trou 3 : pour QUOI elle est payée. `ventes` / `poses` = le NOM du client de
// chaque vente / pose seule payée. Une seule → on la nomme (« pour la vente de
// MR ERIC », « pour le chantier de X ») ; plusieurs → on les compte. La part d'un
// chef d'équipe se prend sur les commissions de ses recrues.
export function pourCommissionPayee({ ventes = [], poses = [], equipe = false } = {}) {
  if (equipe) return "d'équipe sur vos recrues";
  const nv = ventes.length, np = poses.length;
  if (nv + np === 1) {
    const client = nomClientRecu(nv ? ventes[0] : poses[0]);
    if (client !== "cher client") return nv ? `pour la vente de ${client}` : `pour le chantier de ${client}`;
    return nv ? "pour 1 vente" : "pour 1 chantier";
  }
  const parts = [];
  if (nv) parts.push(`${nv} vente${nv > 1 ? "s" : ""}`);
  if (np) parts.push(`${np} chantier${np > 1 ? "s" : ""}`);
  return parts.length ? `pour ${parts.join(" et ")}` : "pour vos ventes";
}
// Le trou 6 : qui a un compte lit le détail dans SON espace ; un apporteur
// externe n'en a pas — on le remercie (un client, ou plusieurs).
export const merciApporteur = (clients) => (Number(clients) > 1
  ? "Merci de nous avoir recommandé ces clients."
  : "Merci de nous avoir recommandé ce client.");
// `moyen` = le moyen tel que la dépense le range (« Espèces », « Mobile Money
// (Flooz) »…). Rend null sans numéro ou sans montant.
export function envoiCommissionPayee({ beneficiaire, tel, montant, pour, date, moyen, espace, clients = 1, fmt, dFR }) {
  if (!String(tel || "").replace(/\D/g, "")) return null;
  const m = Number(montant);
  if (!Number.isFinite(m) || m <= 0) return null;
  const f = typeof fmt === "function" ? fmt : (n) => `${n} F`;
  const d = typeof dFR === "function" ? dFR : (x) => String(x || "");
  return {
    modele: "commission_payee",
    variables: [
      texteVariable(beneficiaire) || "cher partenaire",
      f(m),
      texteVariable(pour) || "pour vos ventes",
      texteVariable(d(date)) || "aujourd'hui",
      moyenVersement(moyen),
      espace ? SUITE_ESPACE : merciApporteur(clients),
    ],
  };
}

// 🎂 LES VŒUX D'ANNIVERSAIRE — le texte proposé le 03/10/2026 et gardé par
// Timo (« on garde l'ancien texte que tu as proposé »), mot pour mot chez
// Meta. Un seul trou : le nom de l'employé (son nom complet s'il est
// renseigné). L'année de naissance n'est jamais connue : aucun âge.
export const TEXTE_ANNIVERSAIRE = [
  "Bonjour {{1}},",
  "",
  "🎂 Joyeux anniversaire !",
  "",
  "Toute l'équipe de BMI TOGO vous souhaite une excellente journée et une très belle année, pleine de santé et de réussite.",
  "",
  "Merci pour votre engagement à nos côtés.",
  "La Direction — BMI TOGO",
].join("\n");
export function envoiAnniversaire({ employe }) {
  const nom = texteVariable(employe?.nom_complet || employe?.nom);
  if (!nom) return null;
  return { modele: "anniversaire_employe", variables: [nom] };
}

// 🎂 LE RAPPEL DE LA VEILLE À L'ADMINISTRATEUR (03/10/2026, « 1c ») — texte
// proposé ; s'il est corrigé chez YCloud, le recopier ici mot pour mot.
export const TEXTE_RAPPEL_ANNIVERSAIRE = [
  "Bonjour {{1}},",
  "",
  "🎂 Rappel : demain, c'est l'anniversaire de {{2}}.",
  "",
  "Les vœux partiront automatiquement demain à 7 h du numéro WhatsApp BMI.",
  "BMI TOGO",
].join("\n");
export function envoiRappelAnniversaire({ administrateur, employes }) {
  const liste = texteVariable(employes);
  if (!liste) return null;
  return { modele: "rappel_anniversaire", variables: [texteVariable(administrateur) || "administrateur", liste] };
}

// 📈 L'AVIS D'AVANCEMENT — `avancement_employe` (03/10/2026) : le texte
// proposé, gardé par Timo (« on garde le texte que tu as proposé »).
// Le texte COMPLET d'un avis qui peut aussi s'ouvrir dans le WhatsApp de
// l'administrateur (22/12/2026 : avis de salaire, avis d'avancement) — le même
// texte que chez Meta, trous remplis. "" pour un autre modèle.
export function texteAvisAdministratif(envoi) {
  if (envoi && envoi.modele === "rappel_confirmation_salaire") return texteRappelConfirmationSalaire(envoi.variables);
  const t = !envoi ? "" : envoi.modele === "virement_salaire" ? TEXTE_VIREMENT_SALAIRE : envoi.modele === "virement_salaire_credit" ? TEXTE_VIREMENT_SALAIRE_CREDIT : envoi.modele === "avancement_employe" ? TEXTE_AVANCEMENT : "";
  return t ? envoi.variables.reduce((x, v, i) => x.split(`{{${i + 1}}}`).join(v), t) : "";
}
export const TEXTE_AVANCEMENT = [
  "Bonjour {{1}},",
  "",
  "Avancement",
  "",
  "La Direction de BMI TOGO a le plaisir de vous informer que votre salaire passe de {{2}} à {{3}} à compter du mois de {{4}}.",
  "Motif : {{5}}.",
  "",
  "Félicitations et merci pour votre travail.",
  "La Direction — BMI TOGO",
].join("\n");
export const MOTIF_AVANCEMENT_DEFAUT = "décision de la Direction";
// Seulement une HAUSSE d'un salaire déjà connu : une baisse, une première
// saisie ou une correction à l'identique n'envoie rien. Un motif vide prend
// la phrase par défaut (Meta refuse un trou vide).
export function envoiAvancement({ employe, tel, ancien, nouveau, mois, motif, fmt }) {
  const nom = texteVariable(employe);
  const a = Number(ancien || 0), n = Number(nouveau || 0);
  if (!nom || !numeroWhatsApp(tel) || !(a > 0) || !(n > a) || !mois) return null;
  const f = typeof fmt === "function" ? fmt : (x) => `${x} F`;
  return { modele: "avancement_employe", variables: [nom, f(a), f(n), texteVariable(mois), texteVariable(motif).replace(/[.\s]+$/, "") || MOTIF_AVANCEMENT_DEFAUT] };
}

// ---------------------------------------------------------------
// 📅 L'AFFECTATION D'UN TECHNICIEN À UN CHANTIER (12/10/2026, « Aa, Ba, Ca,
// texte ok ») — les textes, mot pour mot chez Meta. La règle de QUI reçoit
// QUOI vit dans lib/affectationChantier.js.
// ---------------------------------------------------------------
export const TEXTE_AFFECTATION_CHANTIER = [
  "Bonjour {{1}},",
  "Vous êtes affecté comme {{2}} pour l'installation {{3}} de {{4}}, prévue le {{5}}.",
  "📍 Lieu : {{6}}",
  "🗺 Position : {{7}}",
  "👥 Équipe : {{8}}",
  "📞 Client : {{9}}",
  "Détails dans l'application BMI, onglet Clients installés. Merci et bon travail.",
  "BMI TOGO",
].join("\n");
export const TEXTE_CHANGEMENT_AFFECTATION = [
  "Bonjour {{1}},",
  "Changement sur l'installation de {{2}} :",
  "{{3}}",
  "Détails dans l'application BMI, onglet Clients installés.",
  "BMI TOGO",
].join("\n");
export const TEXTE_RAPPEL_INSTALLATION = [
  "Bonjour {{1}},",
  "⏰ Rappel : demain {{2}}, vous êtes chef d'équipe pour l'installation {{3}} de {{4}}.",
  "📍 Lieu : {{5}}",
  "🗺 Position : {{6}}",
  "📞 Client : {{7}}",
  "👥 Équipe : {{8}}",
  "Bon travail.",
  "BMI TOGO",
].join("\n");
const JOURS_SEMAINE = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
// « 2026-10-13 » → « mardi 13/10/2026 ».
export function jourEnClair(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
  if (!m) return "";
  const j = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).getUTCDay();
  return `${JOURS_SEMAINE[j]} ${m[3]}/${m[2]}/${m[1]}`;
}
// La position GPS du chantier, en lien de carte ; sans elle, on le dit
// (Meta refuse un trou vide).
export function lienPosition(c) {
  const lat = Number(c?.lat), lng = Number(c?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0) || c?.lat == null || c?.lng == null || c?.lat === "" || c?.lng === "") return "non enregistrée";
  return `https://maps.google.com/?q=${lat},${lng}`;
}
export const nomDuChantier = (c) => texteVariable([c?.prenom, c?.nom].filter(Boolean).join(" ")) || "votre client";
const lieuDuChantier = (c) => texteVariable(c?.localisation || c?.adresse_contrat) || "non renseigné";
// L'équipe sur une ligne, le chef d'abord : « AGBEKO (chef), KOSSI, ESSO ».
export function equipeEnClair(equipe) {
  const l = (equipe || []).filter((e) => e && e.nom && !e.prime_employe);
  const chef = l.filter((e) => e.chef).map((e) => `${e.nom} (chef)`);
  return texteVariable([...chef, ...l.filter((e) => !e.chef).map((e) => e.nom)].join(", ")) || "à confirmer";
}
// « A a » : le numéro du client au CHEF seulement.
export function contactPourAffectation(c, estChef, chefNom) {
  if (estChef) return texteVariable(c?.tel) || "non renseigné";
  return `à joindre par le chef d'équipe${texteVariable(chefNom) ? ` ${texteVariable(chefNom)}` : ""}`;
}
export function envoiAffectation({ technicien, estChef, chantier, date, equipe }) {
  const nom = texteVariable(technicien);
  const jour = jourEnClair(date);
  if (!nom || !jour) return null;
  const chef = (equipe || []).find((e) => e && e.chef);
  return {
    modele: "affectation_chantier",
    variables: [
      nom, estChef ? "chef d'équipe ⭐" : "membre de l'équipe",
      installationLisible(chantier?.type_installation), nomDuChantier(chantier), jour,
      lieuDuChantier(chantier), lienPosition(chantier), equipeEnClair(equipe),
      contactPourAffectation(chantier, estChef, chef?.nom),
    ],
  };
}
export function envoiChangementAffectation({ technicien, chantier, changement }) {
  const nom = texteVariable(technicien), quoi = texteVariable(changement);
  if (!nom || !quoi) return null;
  return { modele: "changement_affectation", variables: [nom, nomDuChantier(chantier), quoi] };
}
export function envoiRappelInstallation({ chef, chantier, date, equipe }) {
  const nom = texteVariable(chef), jour = jourEnClair(date);
  if (!nom || !jour) return null;
  return {
    modele: "rappel_installation",
    variables: [
      nom, jour, installationLisible(chantier?.type_installation), nomDuChantier(chantier),
      lieuDuChantier(chantier), lienPosition(chantier), texteVariable(chantier?.tel) || "non renseigné", equipeEnClair(equipe),
    ],
  };
}
// 📅 Le client (12/10/2026, « Ab, Bb, Ca »).
export const TEXTE_INSTALLATION_PROGRAMMEE = [
  "Bonjour {{1}},",
  "Votre installation {{2}} est programmée le {{3}}.",
  "📍 Lieu : {{4}}",
  "👷 Chef d'équipe : {{5}}",
  "📞 {{6}}",
  "Pour toute question, répondez simplement à ce message.",
  "BMI TOGO",
].join("\n");
export const TEXTE_INSTALLATION_DEPLACEE = [
  "Bonjour {{1}},",
  "La date de votre installation {{2}} est déplacée au {{3}} (au lieu du {{4}}).",
  "📍 Lieu : {{5}}",
  "👷 Chef d'équipe : {{6}}",
  "📞 {{7}}",
  "Pour toute question, répondez simplement à ce message.",
  "BMI TOGO",
].join("\n");
// Le numéro du chef d'équipe (« A b »), sinon le numéro BMI (Meta refuse un
// trou vide, et le client a toujours quelqu'un à appeler).
const telChef = (tel) => (String(tel || "").replace(/\D/g, "").length >= 8 ? texteVariable(tel) : NUMERO_BMI_PRINCIPAL);
// Programmée la première fois → `installation_programmee` ; date déplacée →
// `installation_deplacee` ; rien d'autre ne prévient le client (« C a »).
export function envoiInstallationClient({ chantier, date, dateAvant, chefNom, chefTel }) {
  const client = nomDuChantier(chantier), jour = jourEnClair(date);
  const chef = texteVariable(chefNom) || "à confirmer";
  if (!jour) return null;
  const avant = String(dateAvant || "").slice(0, 10);
  if (avant && avant === String(date).slice(0, 10)) return null;
  const installation = installationLisible(chantier?.type_installation);
  if (!avant) return { modele: "installation_programmee", variables: [client, installation, jour, lieuDuChantier(chantier), chef, telChef(chefTel)] };
  const ancien = jourEnClair(avant);
  if (!ancien) return null;
  return { modele: "installation_deplacee", variables: [client, installation, jour, ancien, lieuDuChantier(chantier), chef, telChef(chefTel)] };
}
const TEXTES_AFFECTATION = { affectation_chantier: TEXTE_AFFECTATION_CHANTIER, changement_affectation: TEXTE_CHANGEMENT_AFFECTATION, rappel_installation: TEXTE_RAPPEL_INSTALLATION, installation_programmee: TEXTE_INSTALLATION_PROGRAMMEE, installation_deplacee: TEXTE_INSTALLATION_DEPLACEE };
export const texteAffectation = (envoi) => {
  const t = envoi && TEXTES_AFFECTATION[envoi.modele];
  return t ? envoi.variables.reduce((x, v, i) => x.split(`{{${i + 1}}}`).join(v), t) : "";
};

// ---------------------------------------------------------------
// 📅 LES RENDEZ-VOUS (12/10/2026) — les textes, mot pour mot chez Meta. La
// règle de QUI reçoit QUOI vit dans lib/rendezVous.js.
// ---------------------------------------------------------------
export const TEXTE_RENDEZ_VOUS_EQUIPE = "Bonjour {{1}}, {{2}} vous a ajouté à un rendez-vous BMI TOGO : {{3}}, le {{4}} à {{5}}. Lieu : {{6}}. Participants : {{7}}. Détails dans l'application BMI, onglet Rendez-vous. BMI TOGO";
export const TEXTE_RENDEZ_VOUS_MODIFIE = "Bonjour {{1}}, changement pour le rendez-vous BMI TOGO {{2}} : {{3}}. BMI TOGO";
export const TEXTE_RAPPEL_RENDEZ_VOUS = "Bonjour {{1}}, rappel de votre rendez-vous BMI TOGO : {{2}}, le {{3}} à {{4}}. Lieu : {{5}}. Participants : {{6}}. BMI TOGO";
export const TEXTE_VISITE_CHEF = "Bonjour {{1}}, {{2}} vous a nommé chef de la visite BMI TOGO : {{3}}, le {{4}} à {{5}}. Lieu : {{6}}. Client : {{7}}, joignable au {{8}}. Équipe : {{9}}. Détails dans l'application BMI, onglet Rendez-vous. BMI TOGO";
export const TEXTE_RAPPEL_VISITE_CHEF = "Bonjour {{1}}, rappel de la visite BMI TOGO dont vous êtes le chef : {{2}}, le {{3}} à {{4}}. Lieu : {{5}}. Client : {{6}}, joignable au {{7}}. Équipe : {{8}}. BMI TOGO";
export const TEXTE_RAPPEL_RENDEZ_VOUS_PRIVE = "Bonjour {{1}}, rappel : vous avez un rendez-vous personnel le {{2}} à {{3}}. Le détail est dans l'application BMI, onglet Rendez-vous. BMI TOGO";
// ⚠ Timo (12/10/2026) : « ajouter les contacts BMI, l'e-mail et le site web
// BMI » — le bloc court commun (📧, 📞, 🌐), jamais recopié.
export const TEXTE_VISITE_CLIENT = [
  "Bonjour {{1}}, BMI TOGO vous confirme la visite de nos techniciens le {{2}} à {{3}}, à {{4}}.",
  "Le chef de la visite, {{5}}, est joignable au {{6}}.",
  "",
  ...BLOC_CONTACT_COURT,
  "Merci de votre confiance.",
].join("\n");

// « 14:30 » → « 14 h 30 », « 09:00 » → « 9 h ».
export function heureEnClair(hhmm) {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(hhmm || ""));
  if (!m) return "";
  const h = Number(m[1]), mn = m[2];
  return mn === "00" ? `${h} h` : `${h} h ${mn}`;
}
const lieuRdv = (lieu) => texteVariable(lieu) || "à préciser";
const participantsRdv = (noms) => texteVariable((noms || []).filter(Boolean).join(", ")) || "aucun autre participant";
// Le client d'une visite, pour son chef : son nom, et son numéro — « numéro
// non renseigné » plutôt qu'un trou vide (Meta le refuse).
const clientVisite = (rdv) => texteVariable(rdv?.client_nom) || "non renseigné";
const telClientVisite = (rdv) => (String(rdv?.client_tel || "").replace(/\D/g, "").length >= 8 ? texteVariable(rdv.client_tel) : "numéro non renseigné");

export function envoiRendezVousEquipe({ employe, auteur, rdv, participants }) {
  const nom = texteVariable(employe), jour = jourEnClair(rdv?.date), heure = heureEnClair(rdv?.heure);
  const objet = texteVariable(rdv?.objet);
  if (!nom || !jour || !heure || !objet) return null;
  return { modele: "rendez_vous_equipe", variables: [nom, texteVariable(auteur) || "BMI TOGO", objet, jour, heure, lieuRdv(rdv?.lieu), participantsRdv(participants)] };
}
export function envoiRendezVousModifie({ employe, rdv, changement }) {
  const nom = texteVariable(employe), objet = texteVariable(rdv?.objet), quoi = texteVariable(changement);
  if (!nom || !objet || !quoi) return null;
  return { modele: "rendez_vous_modifie", variables: [nom, objet, quoi] };
}
// Le numéro du chef de la visite, sinon le numéro BMI (le client a toujours
// quelqu'un à appeler, et Meta refuse un trou vide).
export function envoiVisiteClient({ client, rdv, chefNom, chefTel }) {
  const nom = texteVariable(client) || "cher client", jour = jourEnClair(rdv?.date), heure = heureEnClair(rdv?.heure);
  if (!jour || !heure) return null;
  return { modele: "visite_client", variables: [nom, jour, heure, lieuRdv(rdv?.lieu), texteVariable(chefNom) || "à confirmer", telChef(chefTel)] };
}
export function envoiInterventionClient({ client, rdv, chefNom, chefTel }) {
  const nom = texteVariable(client) || "cher client", jour = jourEnClair(rdv?.date), heure = heureEnClair(rdv?.heure);
  const objet = texteVariable(rdv?.objet);
  if (!jour || !heure || !objet) return null;
  return { modele: "intervention_client", variables: [nom, objet, jour, heure, lieuRdv(rdv?.lieu), texteVariable(chefNom) || "à confirmer", telChef(chefTel)] };
}
export function envoiRappelRendezVous({ employe, rdv, participants }) {
  const nom = texteVariable(employe), jour = jourEnClair(rdv?.date), heure = heureEnClair(rdv?.heure);
  if (!nom || !jour || !heure) return null;
  if (rdv?.type === "prive") return { modele: "rappel_rendez_vous_prive", variables: [nom, jour, heure] };
  const objet = texteVariable(rdv?.objet);
  if (!objet) return null;
  return { modele: "rappel_rendez_vous", variables: [nom, objet, jour, heure, lieuRdv(rdv?.lieu), participantsRdv(participants)] };
}
// Le CHEF d'une visite : le même avis, avec le client et son numéro.
export function envoiVisiteChef({ employe, auteur, rdv, equipe }) {
  const nom = texteVariable(employe), jour = jourEnClair(rdv?.date), heure = heureEnClair(rdv?.heure);
  const objet = texteVariable(rdv?.objet);
  if (!nom || !jour || !heure || !objet || !rdv?.visite) return null;
  return { modele: "visite_chef", variables: [nom, texteVariable(auteur) || "BMI TOGO", objet, jour, heure, lieuRdv(rdv?.lieu), clientVisite(rdv), telClientVisite(rdv), participantsRdv(equipe)] };
}
export function envoiRappelVisiteChef({ employe, rdv, equipe }) {
  const nom = texteVariable(employe), jour = jourEnClair(rdv?.date), heure = heureEnClair(rdv?.heure);
  const objet = texteVariable(rdv?.objet);
  if (!nom || !jour || !heure || !objet || !rdv?.visite) return null;
  return { modele: "rappel_visite_chef", variables: [nom, objet, jour, heure, lieuRdv(rdv?.lieu), clientVisite(rdv), telClientVisite(rdv), participantsRdv(equipe)] };
}
// 🛠 L'INTERVENTION ANNONCÉE AU CLIENT (Timo, 12/12/2026 : « au lieu de
// obligatoirement visite, mettre OBJET » → « B, lance, un seul champ objet »).
// Une sortie chez un client n'est pas toujours une visite (installation,
// dépannage, entretien) : l'OBJET tapé à la main par le vendeur remplace le mot
// « visite » du message au client. Nouveau modèle (un nom et une catégorie ne
// se changent pas chez Meta) ; `visite_client` reste en repli tant qu'il n'est
// pas approuvé.
export const TEXTE_INTERVENTION_CLIENT = [
  "Bonjour {{1}}, BMI TOGO vous confirme l'intervention de nos techniciens ({{2}}) le {{3}} à {{4}}, à {{5}}.",
  "Le chef de l'intervention, {{6}}, est joignable au {{7}}.",
  "",
  ...BLOC_CONTACT_COURT,
  "Merci de votre confiance.",
].join("\n");
const TEXTES_RENDEZ_VOUS = { intervention_client: TEXTE_INTERVENTION_CLIENT, rendez_vous_equipe: TEXTE_RENDEZ_VOUS_EQUIPE, rendez_vous_modifie: TEXTE_RENDEZ_VOUS_MODIFIE, visite_client: TEXTE_VISITE_CLIENT, rappel_rendez_vous: TEXTE_RAPPEL_RENDEZ_VOUS, rappel_rendez_vous_prive: TEXTE_RAPPEL_RENDEZ_VOUS_PRIVE, visite_chef: TEXTE_VISITE_CHEF, rappel_visite_chef: TEXTE_RAPPEL_VISITE_CHEF };
export const texteRendezVous = (envoi) => {
  const t = envoi && TEXTES_RENDEZ_VOUS[envoi.modele];
  return t ? envoi.variables.reduce((x, v, i) => x.split(`{{${i + 1}}}`).join(v), t) : "";
};

// ---------------------------------------------------------------
// 📤 LA DÉCISION DU DG SUR UNE DÉPENSE (13/10/2026, « Aa, Ba, Cb, texte ok »)
// — à celui qui l'a saisie. Le texte du rejet est celui accepté par Timo ;
// celui de la validation suit la même forme. `suite` = la phrase de
// lib/validationDepenses.js (suiteRejetDepense / suiteValidationDepense),
// jamais réécrite ici. `dep` = la dépense AVANT la décision.
// ---------------------------------------------------------------
export const TEXTE_DEPENSE_REJETEE = "Bonjour {{1}}, votre dépense BMI TOGO de {{2}} ({{3}}) du {{4}}, enregistrée à {{5}}, a été rejetée par la Direction. Motif : {{6}}. {{7}} Détails dans l'application BMI. BMI TOGO";
export const TEXTE_DEPENSE_VALIDEE = "Bonjour {{1}}, votre dépense BMI TOGO de {{2}} ({{3}}) du {{4}}, enregistrée à {{5}}, a été validée par la Direction. {{6}} Détails dans l'application BMI. BMI TOGO";
function trousDepense({ employe, tel, dep, boutique, fmt, dFR }) {
  const nom = texteVariable(employe);
  const montant = Number(dep?.montant || 0);
  if (!nom || !numeroWhatsApp(tel) || !(montant > 0)) return null;
  const f = typeof fmt === "function" ? fmt : (x) => `${x} F`;
  const d = typeof dFR === "function" ? dFR : (x) => x;
  const quoi = texteVariable([dep.categorie, dep.description].filter(Boolean).join(" — ")) || "dépense";
  return [nom, f(montant), quoi, texteVariable(d(dep.date)) || "—", texteVariable(boutique || dep.boutique) || "BMI TOGO"];
}
export function envoiDepenseRejetee({ employe, tel, dep, boutique, motif, suite, fmt, dFR }) {
  const base = trousDepense({ employe, tel, dep, boutique, fmt, dFR });
  const m = texteVariable(motif).replace(/[.\s]+$/, "");
  const s = texteVariable(suite);
  if (!base || !m || !s) return null;
  return { modele: "depense_rejetee4", variables: [...base, m, s] };
}
export function envoiDepenseValidee({ employe, tel, dep, boutique, suite, fmt, dFR }) {
  const base = trousDepense({ employe, tel, dep, boutique, fmt, dFR });
  const s = texteVariable(suite);
  if (!base || !s) return null;
  return { modele: "depense_validee", variables: [...base, s] };
}

// ---------------------------------------------------------------
// 💸 L'ARGENT REMIS DIRECTEMENT À QUELQU'UN (22/10/2026, « Ab, Bb, Cb, texte ok »)
// — « Personne — payé directement » dans 📤 Dépenses : la personne qui a
// reçu l'argent (son nom et son numéro sur la dépense, `paye_a`) est
// prévenue. Le texte est celui accepté par Timo. Trou 6 = celui qui a saisi
// la dépense, et la caisse qui a payé.
// ---------------------------------------------------------------
export const TEXTE_FONDS_REMIS = "Bonjour {{1}}, BMI TOGO vous a remis {{2}} le {{3}}, en {{4}}, pour : {{5}}. Remis par {{6}}. Si ce montant ne correspond pas à ce que vous avez reçu, répondez simplement à ce message. Merci. BMI TOGO";
// « en espèces », « en Mobile Money (Flooz) », « en virement bancaire ».
export function moyenFondsRemis(paiement) {
  const p = String(paiement || "").trim();
  if (!p || /esp[eè]ces/i.test(p)) return "espèces";
  return /^virement/i.test(p) ? p.charAt(0).toLowerCase() + p.slice(1) : p;
}
export function envoiFondsRemis({ dep, remisPar, fmt, dFR }) {
  const p = dep?.paye_a;
  const nom = texteVariable(p?.nom);
  const montant = Number(dep?.montant || 0);
  if (!nom || !numeroWhatsApp(p?.tel) || !(montant > 0)) return null;
  const f = typeof fmt === "function" ? fmt : (x) => `${x} F`;
  const d = typeof dFR === "function" ? dFR : (x) => x;
  const pour = texteVariable([dep.categorie, dep.description].filter(Boolean).join(" — ")) || "dépense";
  return { modele: "fonds_remis", variables: [nom, f(montant), texteVariable(d(dep.date)) || "—", moyenFondsRemis(dep.paiement), pour, texteVariable(remisPar) || "BMI TOGO"] };
}
export const texteFondsRemis = (envoi) => (envoi && envoi.modele === "fonds_remis"
  ? envoi.variables.reduce((x, v, i) => x.split(`{{${i + 1}}}`).join(v), TEXTE_FONDS_REMIS) : "");

// ---- ✅ L'AVIS D'UNE TÂCHE (14/10/2026, « A c, B b, C b, texte ok ») ----
// `tache_assignee` : le texte accepté par Timo, mot pour mot chez Meta ;
// `tache_validee` : le texte proposé avec (« A c » = aussi à la validation).
// UTILITY. Meta refuse un trou vide : « aucun » / « aucune date fixée ».
export const TEXTE_TACHE_ASSIGNEE = "Bonjour {{1}}, {{2}} vous a confié une nouvelle tâche BMI TOGO : {{3}}. Détails : {{4}}. Échéance : {{5}}. Retrouvez-la dans l'application BMI, onglet « Mes tâches ». BMI TOGO";
export const TEXTE_TACHE_VALIDEE = "Bonjour {{1}}, {{2}} a validé votre tâche BMI TOGO : {{3}}. Merci pour votre travail. Détails dans l'application BMI, onglet « Mes tâches ». BMI TOGO";
// Qui l'a confiée : une tâche AUTOMATIQUE (« B b », l'entretien posé par la
// tournée de 7 h) n'a pas d'auteur humain.
export const PAR_TACHE_AUTOMATIQUE = "le rappel automatique de BMI TOGO";
const sansPointFinal = (t) => texteVariable(t).replace(/[.\s]+$/, "");
export function envoiTacheAssignee({ employe, tel, tache, dFR }) {
  const nom = texteVariable(employe);
  const titre = sansPointFinal(tache?.titre);
  if (!nom || !titre || !numeroWhatsApp(tel)) return null;
  const d = typeof dFR === "function" ? dFR : (x) => x;
  const par = tache.auto ? PAR_TACHE_AUTOMATIQUE : (texteVariable(tache.par) || "BMI TOGO");
  const details = sansPointFinal(tache.detail) || "aucun";
  const echeance = tache.echeance ? (texteVariable(d(tache.echeance)) || "aucune date fixée") : "aucune date fixée";
  return { modele: "tache_assignee", variables: [nom, par, titre, details, echeance] };
}
// ---- 🆕 UN NOUVEAU PROSPECT OU CLIENT (15/11/2026, « A a, B a, C b, texte ok ») ----
// Le texte proposé et accepté par Timo, mot pour mot chez Meta. UTILITY.
// {{2}} « prospect » ou « client » ; {{6}} son projet et son lieu, ou
// « compte client créé ». Meta refuse un trou vide : « non précisé ».
export const TEXTE_NOUVEAU_CONTACT = "Bonjour {{1}}, un nouveau {{2}} vient d'être enregistré dans BMI-Gestion : {{3}}, numéro {{4}}. Enregistré par {{5}}. Détail : {{6}}. Ouvrez l'application pour le suivre. BMI TOGO";
export function envoiNouveauContact({ destinataire, tel, type, nom, telContact, par, detail }) {
  const pour = texteVariable(destinataire), n = texteVariable(nom);
  if (!pour || !n || !numeroWhatsApp(tel)) return null;
  const t = type === "client" ? "client" : "prospect";
  return { modele: "nouveau_contact", variables: [pour, t, n, texteVariable(telContact) || "non renseigné", texteVariable(par) || "BMI TOGO",
    texteVariable(detail).replace(/[.\s]+$/, "") || "non précisé"] };
}
// ---- 📄 L'ATTESTATION DE FIN DE CONTRAT DISPONIBLE (14/10/2026, « C ok ») ----
// Le texte proposé et accepté par Timo (« C ok »), mot pour mot chez Meta —
// « Téléchargez ce document » plutôt que « Téléchargez-le » (une attestation
// est féminine), corrigé avant sa création chez YCloud. UTILITY.
// {{2}} « certificat de travail », « attestation de stage »… (en minuscules :
// il suit « votre ») ; {{3}} {{4}} la fermeture, heure de Lomé ; {{5}} le numéro BMI.
export const TEXTE_ATTESTATION_DISPONIBLE = "Bonjour {{1}}, votre {{2}} BMI TOGO est disponible dans votre espace sur https://gestion.bmitogo.com. Téléchargez ce document avant le {{3}} à {{4}} : votre accès sera fermé à ce moment-là. Pour toute question : {{5}}. BMI TOGO";
export function envoiAttestationDisponible({ employe, tel, document, date, heure }) {
  const nom = texteVariable(employe);
  const doc = texteVariable(String(document || "").toLowerCase());
  const d = texteVariable(date), h = texteVariable(heure);
  if (!nom || !doc || !d || !h || !numeroWhatsApp(tel)) return null;
  return { modele: "attestation_disponible", variables: [nom, doc, d, h, NUMERO_BMI_PRINCIPAL] };
}
export function envoiTacheValidee({ employe, tel, tache, par }) {
  const nom = texteVariable(employe);
  const titre = sansPointFinal(tache?.titre);
  const qui = texteVariable(par || tache?.valide_par);
  if (!nom || !titre || !qui || !numeroWhatsApp(tel)) return null;
  return { modele: "tache_validee", variables: [nom, qui, titre] };
}

// ---- 💵 LA REMISE DU DG AU TIROIR (10/11/2026, « D ») ----
// Textes PROPOSÉS (à créer par Timo chez YCloud, utility, fr) — s'il les
// corrige chez Meta, recopier les siens ici, mot pour mot.
// ⚠ Les trous se suivent DANS L'ORDRE du texte ({{1}}, {{2}}, … — Timo, 10/11/2026).
export const TEXTE_REMISE_TIROIR = "Bonjour {{1}}, {{2}} vous remet une dotation de caisse de {{3}} en espèces pour {{4}} (argent venant de : {{5}}). Motif : {{6}}. Dès que vous avez l'argent en main, confirmez « ✅ Reçu » dans l'application BMI, onglet Caisse : la dotation ne compte dans la caisse qu'après votre confirmation. BMI TOGO";
export const TEXTE_REMISE_TIROIR_RECUE = "Bonjour {{1}}, {{2}} a confirmé avoir reçu la dotation de caisse de {{3}} pour {{4}} le {{5}} (argent venant de : {{6}}). Elle compte désormais dans la caisse de la boutique. BMI TOGO";
export function envoiRemiseTiroir({ gerant, tel, montant, boutique, source, motif, par, fmt = (x) => `${x} F` }) {
  const nom = texteVariable(gerant), qui = texteVariable(par), bq = texteVariable(boutique), src = texteVariable(source);
  const m = Number(montant), mot = texteVariable(motif).replace(/[.\s]+$/, "");
  if (!nom || !qui || !bq || !src || !mot || !(m > 0) || !numeroWhatsApp(tel)) return null;
  return { modele: "dotation_caisse", variables: [nom, qui, texteVariable(fmt(m)), bq, src, mot] };
}
export function envoiRemiseTiroirRecue({ admin, tel, gerant, montant, boutique, quand, source, fmt = (x) => `${x} F` }) {
  const nom = texteVariable(admin), g = texteVariable(gerant), bq = texteVariable(boutique), q = texteVariable(quand), src = texteVariable(source);
  const m = Number(montant);
  if (!nom || !g || !bq || !q || !src || !(m > 0) || !numeroWhatsApp(tel)) return null;
  return { modele: "dotation_caisse_recue", variables: [nom, g, texteVariable(fmt(m)), bq, q, src] };
}
export const texteRemiseTiroir = (envoi) => (envoi && (envoi.modele === "dotation_caisse" || envoi.modele === "dotation_caisse_recue")
  ? envoi.variables.reduce((x, v, i) => x.split(`{{${i + 1}}}`).join(v), envoi.modele === "dotation_caisse" ? TEXTE_REMISE_TIROIR : TEXTE_REMISE_TIROIR_RECUE) : "");
