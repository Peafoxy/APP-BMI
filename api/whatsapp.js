// ============================================================
// api/whatsapp.js — ENVOYER UN MESSAGE WHATSAPP DEPUIS LE NUMÉRO BMI
//
// Timo, 19/09/2026 : « lance l'étape 1 ». L'application décide QUOI envoyer
// et à QUI ; ce fichier le remet à YCloud, qui le remet à WhatsApp. Il
// n'écrit RIEN dans la base — la trace est posée par l'application, par son
// `save()` habituel, comme tout le reste.
//
// ⚠⚠ LA CLÉ YCLOUD NE VIT QUE DANS UNE VARIABLE VERCEL (`YCLOUD_API_KEY`).
// Elle n'est JAMAIS dans le code, et surtout JAMAIS préfixée « VITE_ » :
// Vite embarquerait une clé préfixée ainsi dans le paquet envoyé au
// navigateur, c'est-à-dire chez tout le monde. Même règle que
// VAPID_PRIVATE_KEY et SUPABASE_SERVICE_ROLE_KEY.
//
// ⚠⚠ LE COUPLE : la liste des modèles est IMPORTÉE de l'application
// (src/lib/whatsappModeles.js), jamais recopiée. Le serveur refuse tout nom
// absent de cette liste et compte les variables avec elle.
//
// ⚠⚠ LE MUR. Un compte de FORMATION n'écrit jamais à un vrai client, et le
// serveur le revérifie lui-même (`estCompteFormation`) : l'application peut
// se tromper, la base non. ⚠ Ce contrôle-ci ne voit que ce qu'EST le compte
// qui appelle ; l'espace de la DONNÉE (le devis regardé) est vérifié dans
// l'écran, et c'est lui qui compte pour l'administrateur principal, dont le
// compte est réel même quand il regarde la formation. Deux barrières, qui
// ne protègent pas la même chose — et on le dit plutôt que de laisser
// croire que le serveur suffit.
// ============================================================
import { createClient } from "@supabase/supabase-js";
import { poserCors } from "./_cors.js";
import { lireConversation, numeroEnStopSurLaBase } from "./_tables.js";
import { estModeleCommercial, MOTIF_STOP } from "../src/lib/stopCommercial.js";
import { estCompteFormation } from "../src/lib/espace.js";
import { MODELES, LANGUE_MODELES, critiqueModele, numeroWhatsApp, texteVariable, modeleAvecDocument, MOTIF_PDF_MANQUANT, modeleAvecImage, MOTIF_IMAGE_MANQUANTE } from "../src/lib/whatsappModeles.js";
import { CANAL_WA, cleConversation, fenetre, filDeLaConversation, libelleFenetre, critiqueFichier, typeEnvoiFichier, TAILLE_MAX_ENVOI, estNoteVocale } from "../src/lib/whatsappConversations.js";
// ⚠ La porte vers YCloud est écrite UNE fois (api/_ycloud.js) : l'assistant
// du webhook envoie par la même — la clé et la lecture du refus y vivent.
import { marquerEnvoiBmi } from "./_marqueEnvoi.js";
import { modeleSansDiscussion } from "../src/lib/assistantWhatsapp.js";
import { configYCloud, envoyerYCloud, corpsTexte, televerserYCloud, corpsMedia, composantDocument, composantImage } from "./_ycloud.js";
import { rangerVocal } from "./_vocauxStockes.js";
import { enregistrerContactGoogle } from "./_contactGoogle.js";
import { rendreAssistant } from "./_rendreAssistant.js";
import { deposerImageCampagne } from "./_mediaCampagne.js";
import { estAdminPrincipalActif } from "../src/lib/espace.js";

// Les rôles qui n'écrivent jamais au nom de BMI : un client (il a son fil
// dans 💬 Messages) et un compte bloqué.
const ROLE_INTERDIT = (compte) => !compte || compte.actif === false || compte.role === "client";

export default async function handler(req, res) {
  if (poserCors(req, res, "POST, OPTIONS")) return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Méthode non autorisée" });

  // 📇 Enregistrer un client dans les contacts Google de BMI (09/10/2026) :
  // il passe par CETTE fonction — l'offre Vercel n'en permet que douze.
  if (req.body?.action === "contact_google") return enregistrerContactGoogle(req, res);
  // 🤖 Rendre une conversation à l'assistant (21/10/2026), par la même fonction.
  if (req.body?.action === "rendre_assistant") return rendreAssistant(req, res);
  // 📣 Déposer l'image d'une campagne (25/12/2026), par la même fonction.
  if (req.body?.action === "media_campagne") return deposerImageCampagne(req, res);

  const { jeton, tel, modele, variables, texte, fichier, media_id: mediaId } = req.body || {};
  if (!jeton) return res.status(401).json({ error: "Reconnectez-vous." });

  // 📎 UN FICHIER (03/10/2026) : c'est une RÉPONSE comme une autre — même
  // fenêtre de 24 h, mêmes refus — avec une phrase FACULTATIVE. Il arrive
  // codé (base64) ; on le décode et on le REMESURE ici : la taille annoncée
  // par l'écran ne se croit pas sur parole. Il n'est rangé nulle part.
  // 📎 17/10/2026 : un MODÈLE à en-tête document (`devis_pdf`) porte lui aussi
  // un fichier — un PDF seulement, déposé de la même façon. Un autre modèle
  // n'en porte jamais (un fichier envoyé avec lui est ignoré).
  const enteteDocument = !!modele && modeleAvecDocument(modele);
  let piece = null;
  if (fichier && (!modele || enteteDocument)) {
    const octets = Buffer.from(String(fichier.donnees || ""), "base64");
    piece = { nom: String(fichier.nom || "").slice(0, 200), mime: String(fichier.mime || ""), taille: octets.length, octets, vocal: !!fichier.vocal, micro: !!fichier.micro };
    if (octets.length > TAILLE_MAX_ENVOI + 1024) return res.status(413).json({ error: critiqueFichier(piece) || "Fichier trop lourd." });
    const refusFichier = critiqueFichier(piece, enteteDocument ? "" : texte);
    if (refusFichier) return res.status(400).json({ error: refusFichier });
    if (enteteDocument && (piece.mime !== "application/pdf" || !/\.pdf$/i.test(piece.nom))) {
      return res.status(400).json({ error: "Ce modèle n'accepte qu'un PDF." });
    }
  }
  if (enteteDocument && !piece) return res.status(400).json({ error: MOTIF_PDF_MANQUANT });
  // 📣 Un modèle de CAMPAGNE (en-tête image, 25/12/2026) cite le numéro d'une
  // image déjà déposée (`action: "media_campagne"`). Ce numéro vient du dehors :
  // on n'accepte que sa forme (lettres, chiffres, tirets), jamais autre chose.
  const enteteImage = !!modele && modeleAvecImage(modele);
  if (enteteImage && !/^[A-Za-z0-9_-]{5,120}$/.test(String(mediaId || ""))) return res.status(400).json({ error: MOTIF_IMAGE_MANQUANTE });

  // ⚠ DEUX FORMES, UNE SEULE PORTE (étape 2, 20/09/2026) : un MODÈLE
  // approuvé (le seul qui parte quand on veut), ou une RÉPONSE LIBRE dans
  // la fenêtre de 24 h ouverte par le client. La réponse libre ne porte
  // aucune variable : c'est du texte, écrit par une personne.
  const reponseLibre = !modele && (typeof texte === "string" || !!piece);
  const motReponse = String(texte || "").trim();
  if (reponseLibre && !motReponse && !piece) return res.status(400).json({ error: "Écrivez d'abord votre message." });
  if (reponseLibre && motReponse.length > 4000) return res.status(400).json({ error: "Message trop long pour WhatsApp." });

  // ⚠ On borne AVANT de regarder quoi que ce soit d'autre : un corps de
  // requête vient du dehors, il ne se croit pas sur parole.
  const nom = String(modele || "");
  const valeurs = (Array.isArray(variables) ? variables : []).map(texteVariable);
  if (!reponseLibre) {
    const refus = critiqueModele(nom, valeurs);
    if (refus) return res.status(400).json({ error: refus });
  }
  const destinataire = numeroWhatsApp(tel);
  if (!destinataire) return res.status(400).json({ error: "Numéro de téléphone absent ou illisible." });

  const { cle, expediteurBrut } = configYCloud();
  const expediteur = numeroWhatsApp(expediteurBrut);
  if (!cle || !expediteur) {
    return res.status(500).json({ error: "WhatsApp n'est pas encore configuré sur le serveur (YCLOUD_API_KEY, WHATSAPP_NUMERO_BMI)." });
  }
  const url = process.env.VITE_SUPABASE_URL;
  const cleService = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !cleService) return res.status(500).json({ error: "Serveur mal configuré" });
  const admin = createClient(url, cleService, { auth: { persistSession: false } });

  try {
    const { data: auth, error: errAuth } = await admin.auth.getUser(jeton);
    if (errAuth || !auth?.user?.email) return res.status(401).json({ error: "Session expirée. Reconnectez-vous." });
    const id = auth.user.email.split("@")[0];

    const { data: fiche, error: errFiche } = await admin.from("users").select("data").eq("id", id).limit(1);
    if (errFiche) throw errFiche;
    const compte = fiche && fiche[0] ? { ...(fiche[0].data || {}), id } : null;
    if (ROLE_INTERDIT(compte)) return res.status(403).json({ error: "Ce compte ne peut pas envoyer de message au nom de BMI." });

    // 📣 Une campagne ne part que de l'administrateur PRINCIPAL (revérifié ici,
    // l'écran ne fait que prévenir).
    if (enteteImage && !estAdminPrincipalActif(compte)) return res.status(403).json({ error: "Les campagnes sont réservées à l'administrateur principal." });

    // Le mur, côté base : la boutique du compte dit son espace.
    const { data: bqs, error: errBq } = await admin.from("boutiques").select("data");
    if (errBq) throw errBq;
    const boutiques = (bqs || []).map((b) => b.data || {});
    if (estCompteFormation({ users: [compte], boutiques }, compte)) {
      return res.status(403).json({ error: "Espace formation : aucun vrai message WhatsApp ne part d'ici." });
    }

    // 🔕 LE CLIENT A DIT STOP (14/11/2026) : un modèle COMMERCIAL ne part plus
    // vers son numéro. L'écran le sait d'après ce que l'appareil a reçu ; ici
    // on le relit sur la base — c'est la vraie barrière.
    if (!reponseLibre && estModeleCommercial(nom) && await numeroEnStopSurLaBase(admin, tel)) {
      return res.status(409).json({ error: MOTIF_STOP, stop: true });
    }

    // ⚠⚠ LA FENÊTRE DE 24 H SE REVÉRIFIE SUR LA BASE, jamais sur parole.
    // L'écran la calcule pour prévenir la personne ; ici on la RECALCULE
    // sur les messages réellement reçus. Un écran resté ouvert deux heures
    // croit encore la fenêtre ouverte alors qu'elle s'est fermée — et
    // WhatsApp, lui, facturerait un refus que personne ne comprendrait.
    if (reponseLibre) {
      const cleFil = cleConversation(tel);
      // ⚠ La conversation seule, page par page (18/10/2026) : la table
      // entière était coupée à 1 000 lignes — une fenêtre ouverte pouvait
      // passer pour fermée.
      const fil = filDeLaConversation(await lireConversation(admin, cleFil), cleFil);
      const f = fenetre(fil);
      if (!f.ouverte) return res.status(403).json({ error: libelleFenetre(f) });
    }

    // 📎 Le fichier est DÉPOSÉ chez WhatsApp d'abord, puis le message le
    // cite. Un dépôt refusé arrête tout : rien ne part, et on dit pourquoi.
    // 📎 Même dépôt pour le PDF d'un modèle à en-tête document : le modèle
    // cite le numéro du fichier dans son EN-TÊTE, avec le nom que le client verra.
    let corpsFichier = null;
    let depot = null;
    if (piece) {
      depot = await televerserYCloud(cle, expediteur, piece);
      if (!depot.ok) return res.status(502).json({ error: depot.motif, statut_whatsapp: depot.statut_whatsapp, code_whatsapp: depot.code_whatsapp });
      if (reponseLibre) corpsFichier = corpsMedia(expediteur, destinataire, { type: typeEnvoiFichier(piece.mime), id: depot.id, legende: motReponse, nom: piece.nom, vocal: estNoteVocale(piece) });
    }
    const composants = [{ type: "body", parameters: valeurs.map((text) => ({ type: "text", text })) }];
    if (enteteDocument) composants.unshift(composantDocument(depot.id, piece.nom));
    if (enteteImage) composants.unshift(composantImage(String(mediaId)));
    const corps = corpsFichier || (reponseLibre
      ? corpsTexte(expediteur, destinataire, motReponse)
      : {
        from: expediteur,
        to: destinataire,
        type: "template",
        template: {
          name: nom,
          language: { code: LANGUE_MODELES },
          components: composants,
        },
      });
    let resultat = await envoyerYCloud(cle, corps);
    // 🎤 La marque « note vocale » n'a pas pu être éprouvée sur le vrai
    // service d'ici : si WhatsApp la refuse, le même son repart UNE fois
    // sans elle (le client reçoit un simple son plutôt que rien).
    if (!resultat.ok && corps?.audio?.voice) {
      console.info("[whatsapp] note vocale refusée, nouvel essai en simple son :", resultat.motif);
      const { voice, ...sansVoix } = corps.audio;
      resultat = await envoyerYCloud(cle, { ...corps, audio: sansVoix });
    }
    if (!resultat.ok) {
      // ⚠ On rend le motif de WhatsApp tel quel : « modèle non approuvé »,
      // « ce client a refusé les messages commerciaux »… L'écran a besoin de
      // le DIRE, sinon personne ne peut comprendre pourquoi rien ne part.
      // ⚠ Le CODE de Meta part avec (132001, 131050…) : c'est lui qui permet
      // de traduire le refus en français sans deviner d'après une phrase
      // anglaise que Meta peut réécrire quand elle veut.
      return res.status(502).json({ error: resultat.motif, statut_whatsapp: resultat.statut_whatsapp, code_whatsapp: resultat.code_whatsapp });
    }
    // 📍 Le serveur NOTE tout de suite que BMI vient d'écrire à ce numéro
    // (31/12/2026) : l'assistant se tait pendant 24 h, même si la ligne du fil
    // n'est écrite que plus tard par un navigateur (campagne de vœux).
    // ⚠ Seulement ce qu'une PERSONNE a écrit : un reçu, un bon, une campagne ne font pas taire l'assistant (31/12/2026).
    if (reponseLibre || !modeleSansDiscussion(nom)) await marquerEnvoiBmi(admin, cleConversation(tel), tel);
    // 🎤 LA NOTE VOCALE PARTIE SE RANGE 30 JOURS (21/10/2026, « AVEC l'espace
    // de fichiers privé de Supabase, il faut lancer pour 30 jours ») : APRÈS
    // l'accord de WhatsApp, jamais avant. Son chemin repart avec la réponse,
    // la ligne du fil le garde (`wa_media.stocke`) et toute l'équipe qui voit
    // la conversation peut la réécouter. Un rangement refusé ne change rien à
    // l'envoi : la note est partie, elle reste sur l'appareil et le téléphone BMI.
    const vocalStocke = reponseLibre && piece
      ? await rangerVocal(admin, { cle: cleConversation(tel), piece, jour: new Date().toISOString().slice(0, 10) })
      : "";
    return res.status(200).json({ ok: true, id: resultat.id, wamid: resultat.wamid || "", statut: resultat.statut, modele: reponseLibre ? "" : nom, ...(vocalStocke ? { vocal_stocke: vocalStocke } : {}) });
  } catch (e) {
    return res.status(500).json({ error: e?.message || "Erreur serveur" });
  }
}
