// ============================================================
// api/_attentesArticles.js — 🔔 « PRÉVENIR LE CLIENT QUAND L'ARTICLE ARRIVE »,
// CÔTÉ SERVEUR (Timo, 05/12/2026).
//
// La règle (disponible = la quantité demandée, le matériel réservé retiré,
// fermeture à 30 jours, un groupe par boutique) vit dans
// src/lib/attenteArticle.js. Ici : lire, réserver, envoyer, écrire.
// Le « _ » devant le nom : ce n'est PAS une fonction Vercel (douze au plus).
//
// ⚠ QUI L'APPELLE : l'adresse d'arrivée (api/whatsapp-entrant.js — à chaque
// message ou coche, au plus toutes les 15 minutes par serveur réveillé) et les
// tournées de 7 h et 17 h (api/rappels-du-matin.js, api/rappels-du-soir.js).
// Notre hébergement gratuit n'accepte pas de tournée plus fréquente : le
// message part donc dans la quart d'heure qui suit l'entrée en stock quand
// WhatsApp est actif, sinon à la tournée suivante.
// ⚠ Il ne lit les ventes et les ajustements QUE s'il existe au moins une
// attente ouverte (la base facture ce qu'elle envoie).
// ⚠ RIEN N'EST ÉCRIT TANT QUE WHATSAPP N'A PAS ACCEPTÉ. Un refus part dans le
// journal Vercel et se retente une fois par jour, trois fois en tout.
// ⚠ Deux appels en même temps n'envoient pas deux fois : la ligne est
// RÉSERVÉE d'abord (`reserve_jusqua`), par une mise à jour conditionnelle.
// ⚠ Jamais un client en STOP (modèle commercial), jamais la formation, jamais
// un compte désactivé ou bloqué.
// ============================================================
import { randomUUID } from "node:crypto";
import { estSupprime } from "../src/lib/corbeille.js";
import { numeroComparable } from "../src/lib/identiteClient.js";
import { LANGUE_MODELES, numeroWhatsApp } from "../src/lib/whatsappModeles.js";
import { cleConversation, idEntete } from "../src/lib/whatsappConversations.js";
import { stockDepuisLignes } from "../src/lib/assistantWhatsapp.js";
import { champsEnvoi } from "../src/lib/suiviEnvoi.js";
import {
  PREFIXE_ATTENTE, MODELE_ARTICLE_DISPONIBLE, attentesDe, attenteOuverte, annulerAttente, groupesAPrevenir, reserveParBoutiqueProduit,
  envoiDuGroupe, attenteApresEnvoi, attenteApresRefus, ligneAttentePrevenue, enteteApresAttente,
} from "../src/lib/attenteArticle.js";
import { configYCloud, envoyerYCloud } from "./_ycloud.js";
import { lireTable, numeroEnStopSurLaBase } from "./_tables.js";

const RESERVATION_MIN = 5;

export async function prevenirLesClientsAttente(admin, { boutiques = null, limite = 5 } = {}) {
  const { data: lignesBrutes, error } = await admin.from("messages").select("id, data").like("id", `${PREFIXE_ATTENTE}%`);
  if (error) throw error;
  const maintenant = new Date().toISOString();
  const attentes = attentesDe((lignesBrutes || []).map((l) => ({ ...(l.data || {}), id: l.id })));
  const ouvertes = attentes.filter((a) => !a.formation && attenteOuverte(a, maintenant));
  if (!ouvertes.length) return { envoyes: 0, pourquoi: "aucune attente ouverte" };

  const { cle: cleYCloud, expediteurBrut } = configYCloud();
  const expediteur = numeroWhatsApp(expediteurBrut);
  if (!cleYCloud || !expediteur) return { envoyes: 0, pourquoi: "WhatsApp non configuré sur le serveur" };

  let bqs = boutiques;
  if (!bqs) {
    const { data } = await admin.from("boutiques").select("data");
    bqs = (data || []).map((b) => b.data || {});
  }
  // ⚠ LE MUR : les boutiques RÉELLES seulement.
  const reelles = new Set((bqs || []).filter((b) => b && b.nom && !b.formation).map((b) => b.nom));

  const [produits, ventes, ajustements, chantiers] = await Promise.all([
    lireTable(admin, "produits"), lireTable(admin, "ventes"), lireTable(admin, "ajustements"), lireTable(admin, "clients_installes"),
  ]);
  const prodsVivants = produits.filter((p) => !estSupprime(p));
  const ventesVivantes = ventes.filter((v) => !estSupprime(v));
  const ctx = {
    produits: prodsVivants, reelles,
    stockDe: (p) => stockDepuisLignes(p, ventesVivantes, ajustements),
    reserve: reserveParBoutiqueProduit(chantiers.filter((c) => !estSupprime(c)), ventesVivantes),
  };
  const groupes = groupesAPrevenir(ouvertes, ctx, maintenant);
  const bilan = { a_prevenir: groupes.length, envoyes: 0, refuses: 0, ignores: 0 };
  if (!groupes.length) return bilan;

  let comptes = null;
  const stoppes = new Map();
  for (const g of groupes.slice(0, Math.max(1, limite))) {
    const a = g.attente;
    try {
      // 🔕 Un client qui a dit STOP n'est pas prévenu : l'attente se ferme.
      if (!stoppes.has(a.cle)) stoppes.set(a.cle, await numeroEnStopSurLaBase(admin, a.cle));
      if (stoppes.get(a.cle)) {
        const f = annulerAttente(a, { par: "client en STOP (messages commerciaux refusés)", maintenant });
        await admin.from("messages").update({ data: f, updated_at: maintenant }).eq("id", a.id);
        bilan.ignores++;
        continue;
      }
      if (!comptes) {
        const { data: us } = await admin.from("users").select("id, data");
        comptes = (us || []).map((l) => ({ ...(l.data || {}), id: l.id }));
      }
      const compte = comptes.find((u) => u.role === "client" && numeroComparable(u.tel) === a.cle) || null;
      if (compte && (compte.actif === false || compte.bloque || compte.formation)) { bilan.ignores++; continue; }

      // ---- RÉSERVER la ligne : fiche relue, puis mise à jour conditionnelle ----
      const { data: frais, error: errL } = await admin.from("messages").select("id, data").eq("id", a.id).maybeSingle();
      if (errL) throw errL;
      const courante = frais?.data ? { ...frais.data, id: frais.id } : null;
      if (!courante || courante.ferme_le) { bilan.ignores++; continue; }
      const encore = g.lignes.filter((x) => (courante.lignes || []).some((l) => l.id === x.ligne.id && !l.prevenu_le));
      if (!encore.length) { bilan.ignores++; continue; }
      const groupe = { ...g, attente: courante, lignes: encore };
      const jusqua = new Date(Date.now() + RESERVATION_MIN * 60000).toISOString();
      const { data: prise, error: errR } = await admin.from("messages")
        .update({ data: { ...courante, reserve_jusqua: jusqua }, updated_at: maintenant })
        .eq("id", a.id)
        .or(`data->>reserve_jusqua.is.null,data->>reserve_jusqua.lt.${maintenant}`)
        .select("id");
      if (errR) throw errR;
      if (!prise || !prise.length) { bilan.ignores++; continue; }

      const envoi = envoiDuGroupe(groupe, compte, (bqs || []).find((b) => b && b.nom === g.boutique)?.tel || "");
      const destinataire = numeroWhatsApp(courante.tel);
      if (!envoi || !destinataire) { bilan.ignores++; continue; }
      const retour = await envoyerYCloud(cleYCloud, {
        from: expediteur, to: destinataire, type: "template",
        template: { name: MODELE_ARTICLE_DISPONIBLE, language: { code: LANGUE_MODELES }, components: [{ type: "body", parameters: envoi.variables.map((text) => ({ type: "text", text })) }] },
      });
      const ts = new Date().toISOString();
      if (!retour.ok) {
        // ⚠ Rien n'est écrit dans le fil. Retenté demain (trois fois au plus).
        bilan.refuses++;
        console.error("[attentes articles] WhatsApp a refusé", retour.code_whatsapp, retour.motif);
        await admin.from("messages").update({ data: { ...attenteApresRefus(courante, ts), reserve_jusqua: "" }, updated_at: ts }).eq("id", a.id);
        continue;
      }
      bilan.envoyes++;
      await admin.from("messages").update({ data: { ...attenteApresEnvoi(courante, groupe, ts), reserve_jusqua: "" }, updated_at: ts }).eq("id", a.id);
      // La ligne du fil (la conversation remonte) et la fiche légère.
      const ligneBase = ligneAttentePrevenue({ id: randomUUID(), tel: courante.tel, nom: courante.nom, variables: envoi.variables, attenteId: a.id, ts });
      if (ligneBase) {
        const ligne = { ...ligneBase, ...champsEnvoi(retour) };
        const { error: errI } = await admin.from("messages").insert({ id: ligne.id, data: ligne, updated_at: ts });
        if (errI) console.error("[attentes articles] ligne du fil non écrite", errI.message);
        const { data: ent } = await admin.from("messages").select("id, data").eq("id", idEntete(cleConversation(courante.tel))).maybeSingle();
        const fiche = enteteApresAttente({ tel: courante.tel, nom: courante.nom, ts, entete: ent?.data || null });
        if (fiche) {
          const { error: errF } = await admin.from("messages").upsert({ id: fiche.id, data: { ...fiche, updated_at: ts }, updated_at: ts });
          if (errF) console.error("[attentes articles] fiche légère non posée", errF.message);
        }
      }
    } catch (e) {
      console.error("[attentes articles]", a.id, e?.message || e);
    }
  }
  return bilan;
}
