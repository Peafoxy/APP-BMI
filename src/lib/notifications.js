// ============================================================
// lib/notifications.js — CE QUI PART EN NOTIFICATION À CHAQUE ENREGISTREMENT
//
// Timo (13/09/2026) : « Ce qui devrait venir comme message reste ainsi, ce
// qui est informatif reste juste informatif, rien dans Messages » — puis
// « Lance avec la liste A telle quelle comme message, et B aussi telle
// quelle, à titre informatif dans les notifications ».
//
//   Liste A — UNE règle : chaque NOUVEAU message de 💬 Messages est une
//   notification pour la personne à qui il s'adresse (envoisMessages).
//   Liste B — ce qui reste à l'écran, JAMAIS écrit dans 💬 Messages, mais
//   qui fait vibrer le téléphone « pour information » (infosDepuisDiff) :
//   une demande de ravitaillement ou de transfert, une commande à valider,
//   une prime à payer, un devis proposé au client, une tâche assignée /
//   terminée / validée / rouverte, une dépense à pointer par le comptable,
//   un article qui PASSE au seuil, une clôture dépassée. Les trois qui
//   dépendent du jour (caisse non clôturée, dette en retard, devis à
//   relancer) sont dans lib/rappels.js — tournée du matin du serveur.
//
// TOUT part d'ici, par comparaison de l'état AVANT et APRÈS un save()
// (App.jsx, un seul appel) : aucun écran n'envoie de notification
// lui-même — le banc l'interdit. L'auteur du geste n'est jamais prévenu de
// son propre geste. Rien n'est écrit dans la base : une notification
// passe par api/notifier.js, jamais par une table.
// ============================================================
import { fmt, dFR, totalVente } from "./core";
import { demandesDe, stockActuel, construireIndexDb, peutVoirFilClient } from "./calculs";
import { clotureDepassee, estCloturee } from "./cloture";
import { payeeParLeComptable } from "./validationDepenses";
import { estCompteFormation, boutiqueEstFormation, personnesDeLEspace, idsDeLaBoutique, idsParRole, idsAdmins, idsAssistants, destinatairesCommande } from "./espace";
import { fabriquerEnvoi, CAISSE_COMPTABLE } from "./rappels";
import { TYPE_TRANSFERT_STOCK, STATUT_ATTENTE, STATUT_VALIDE, STATUT_REFUSE, libelleLignes } from "./transfertsStock";
import { fiche as ficheArgent, soldeDuRetour, caissesDuRetour, nomDossier } from "./argentChantier";
import { achatsReglesParUnVersement, nomChantier as nomChantierAchat } from "./achatsChantier";
import { TYPE_PRO, personnesDuRdv } from "./rendezVous";
import { jourEnClair, heureEnClair } from "./whatsappModeles";
import { estRemiseTiroir } from "./constants";
import { convDeMessage, versDuMessage, LIGNE_A_REAPPROVISIONNER, LIGNE_CLOTURES_DEPASSEES } from "./cibleNotification";

const parId = (liste) => new Map((liste || []).map((x) => [x.id, x]));
const nomsLignes = (lignes) => (lignes || []).map((l) => `${l.qte}× ${l.nom}`).join(", ");

// ---- LISTE A : les messages ----
// À qui s'adresse un message ? Tel que l'écran 💬 Messages le montre :
//   • a_id → cette personne ;
//   • fil « support » d'un client : écrit PAR le client → ceux qui voient
//     son fil (admins de son espace, techniciens de son chantier, son
//     commercial, le chef d'équipe de ce commercial) ; écrit par BMI → le client ;
//   • groupe → ses membres.
// L'auteur n'est jamais dans la liste.
export function destinatairesMessage(db, m) {
  let ids = [];
  if (m.a_id) ids = [m.a_id];
  else if (m.canal === "support" && m.client_id) {
    const client = (db.users || []).find((u) => u.id === m.client_id);
    if (!client) return [];
    ids = m.de_id === client.id
      ? [...personnesDeLEspace(db, estCompteFormation(db, client)).filter((u) => peutVoirFilClient(u, client.id, db)).map((u) => u.id),
        ...idsAdmins(db, estCompteFormation(db, client))]
      : [client.id];
  } else if (m.canal === "groupe" && m.groupe_id) {
    const g = (db.groupes || []).find((x) => x.id === m.groupe_id);
    ids = g ? [...(g.membres || [])] : [];
  }
  return [...new Set(ids.filter((id) => id && id !== m.de_id))];
}

export function envoiPourMessage(db, m) {
  const client = m.canal === "support" ? (db.users || []).find((u) => u.id === m.client_id) : null;
  const formation = client ? estCompteFormation(db, client) : false;
  const vers = versDuMessage(m);
  return fabriquerEnvoi({
    destinataires: destinatairesMessage(db, m),
    titre: `💬 ${m.de_nom || "BMI Togo"}`, texte: m.texte, ecran: vers ? vers.ecran : "messages", tag: `message:${m.id}`, formation,
    cible: { conv: convDeMessage(m), ...(vers?.cible || {}) },
  });
}

export function envoisMessages(avant, apres) {
  const anciens = parId(avant.messages);
  return (apres.messages || []).filter((m) => !anciens.has(m.id)).map((m) => envoiPourMessage(apres, m)).filter(Boolean);
}

// ---- LISTE B : ce qui se voit à l'écran, « pour information » ----
export function infosDepuisDiff(avant, apres) {
  const envois = [];
  const pousser = (e) => { const x = fabriquerEnvoi(e); if (x) envois.push(x); };

  // 1. Demandes de ravitaillement (au magasin) et de transfert (à la boutique cible).
  if (apres.boutiques !== avant.boutiques) {
    const avantB = new Map((avant.boutiques || []).map((b) => [b.nom, b]));
    (apres.boutiques || []).forEach((b) => {
      const deja = parId(demandesDe(avantB.get(b.nom) || {}));
      demandesDe(b).forEach((d) => {
        const formation = !!b.formation;
        // Transfert de STOCK (Timo, 14/09/2026) : à valider → la boutique qui
        // reçoit ; validé ou refusé → celui qui l'a envoyé (+ gérant de sa boutique).
        if (d.type === TYPE_TRANSFERT_STOCK) {
          const d0 = deja.get(d.id);
          if (!d0 && d.statut === STATUT_ATTENTE) {
            pousser({
              destinataires: [...idsDeLaBoutique(apres, b.nom, ["gerant", "magasinier"]), ...idsAdmins(apres, formation), ...idsAssistants(apres, formation)],
              titre: `📦 Transfert de stock à valider — ${b.nom}`,
              texte: `${d.de} envoie ${libelleLignes(d)} (par ${d.par}). L'article ne bouge pas tant que vous n'avez pas validé.`,
              ecran: "stocks", tag: `transfert_stock:${d.id}`, formation,
              cible: { boutique: b.nom, ligne: d.id },
            });
          } else if (d0 && d0.statut === STATUT_ATTENTE && (d.statut === STATUT_VALIDE || d.statut === STATUT_REFUSE)) {
            pousser({
              destinataires: [d.par_id, ...idsDeLaBoutique(apres, d.de, ["gerant"])],
              titre: d.statut === STATUT_VALIDE ? `✅ Transfert reçu par ${b.nom}` : `❌ Transfert refusé par ${b.nom}`,
              texte: d.statut === STATUT_VALIDE
                ? `${libelleLignes(d)} : réception validée par ${d.traite_par}${d.numero_bon ? ` (${d.numero_bon})` : ""}. Le stock a bougé.`
                : `${libelleLignes(d)} : refusé par ${d.traite_par}${d.motif ? ` — ${d.motif}` : ""}. Rien n'a bougé, l'article est toujours chez ${d.de}.`,
              ecran: "stocks", tag: `transfert_stock:${d.id}:${d.statut}`, formation,
              cible: { boutique: d.de },
            });
          }
          return;
        }
        if (deja.has(d.id) || d.statut !== "en_attente") return;
        if (d.type === "transfert") {
          pousser({
            destinataires: [...idsDeLaBoutique(apres, b.nom, ["gerant"]), ...idsAdmins(apres, formation), ...idsAssistants(apres, formation)],
            titre: `🔁 Demande de transfert — ${b.nom}`,
            texte: `${d.demandeur || "Une boutique"} demande ${d.lignes?.length || 0} article(s) : ${nomsLignes(d.lignes)}`,
            ecran: "stocks", tag: `transfert:${d.id}`, formation,
            cible: { boutique: b.nom, ligne: d.id },
          });
        } else {
          pousser({
            destinataires: [...idsParRole(apres, formation, ["magasinier"]), ...idsAdmins(apres, formation), ...idsAssistants(apres, formation)],
            titre: `🚚 Demande de ravitaillement — ${b.nom}`,
            texte: `${d.par || b.nom} demande ${d.lignes?.length || 0} article(s) : ${nomsLignes(d.lignes)}`,
            ecran: "stocks", tag: `ravitaillement:${d.id}`, formation,
            // Les demandes se lisent depuis un MAGASIN : celui de son espace.
            cible: { boutique: (apres.boutiques || []).find((x) => x.depot && !!x.formation === formation)?.nom || "", ligne: d.id },
          });
        }
      });
    });
  }

  // 1 bis. 🏷 La remise ponctuelle demandée à un administrateur (Timo,
  // 29/10/2026, « 1 tout admin ») : la demande → tous les administrateurs de
  // l'espace ; la réponse → celui qui l'a demandée (lib/autorisationRemise.js).
  if (apres.boutiques !== avant.boutiques) {
    const avantB = new Map((avant.boutiques || []).map((b) => [b.nom, b]));
    (apres.boutiques || []).forEach((b) => {
      const deja = parId((avantB.get(b.nom) || {}).demandes_remise);
      const formation = !!b.formation;
      (b.demandes_remise || []).forEach((d) => {
        const d0 = deja.get(d.id);
        const remiseLue = d.remise_mode === "montant" ? `${Math.round(Number(d.remise_montant || 0))} F` : `${d.remise_pct} %`;
        if (!d0 && d.statut === "en_attente") {
          pousser({
            destinataires: idsAdmins(apres, formation),
            titre: `🏷 Remise à autoriser — ${b.nom}`,
            texte: `${d.par} demande une remise de ${remiseLue} pour ${d.client} : « ${d.motif} ».`,
            ecran: "ventes", tag: `remise:${d.id}`, formation,
            cible: { boutique: b.nom, ligne: d.id },
          });
        } else if (d0 && d0.statut === "en_attente" && (d.statut === "accordee" || d.statut === "refusee")) {
          pousser({
            destinataires: [d.par_id],
            titre: d.statut === "accordee" ? `✅ Remise accordée — ${d.client}` : `✖ Remise refusée — ${d.client}`,
            texte: d.statut === "accordee"
              ? `${d.decide_par} accorde ${remiseLue}. Gardez le même panier et encaissez.`
              : `${d.decide_par} refuse ${remiseLue} : ${d.motif_refus || "sans motif"}.`,
            ecran: "ventes", tag: `remise:${d.id}:${d.statut}`, formation,
            cible: { boutique: b.nom, ligne: d.id },
          });
        }
      });
    });
  }

  // 2. Une commande d'un commercial, à valider par la boutique (la personne
  //    visée s'il y en a une — vendeur, gérant ou administrateur, 15/11/2026 —,
  //    sinon tous les vendeurs ; le gérant toujours).
  if (apres.commandes !== avant.commandes) {
    const deja = parId(avant.commandes);
    (apres.commandes || []).forEach((c) => {
      if (deja.has(c.id) || c.statut !== "en_attente") return;
      const formation = boutiqueEstFormation(apres, c.boutique);
      const vendeurs = c.vendeur_cible
        ? destinatairesCommande(apres, c.boutique).filter((u) => u.id === c.vendeur_cible || u.nom === c.vendeur_cible).map((u) => u.id)
        : idsDeLaBoutique(apres, c.boutique, ["vendeur"]);
      const total = (c.articles || []).reduce((s, l) => s + Number(l.qte || 0) * Number(l.prix || l.prix_vente || 0), 0) - Number(c.remise || 0);
      pousser({
        destinataires: [...vendeurs, ...idsDeLaBoutique(apres, c.boutique, ["gerant"])],
        titre: `🛒 Commande à valider — ${c.boutique}`,
        texte: `${c.commercial || "Un commercial"} : ${(c.articles || []).length} article(s), ${fmt(total)}${c.client ? ` — client ${c.client}` : ""}.`,
        ecran: "commandes", tag: `commande:${c.id}`, formation,
        cible: { boutique: c.boutique, ligne: c.id },
      });
    });
  }

  // 3. Une prime d'installation demandée à la caisse d'une boutique.
  if (apres.clients_installes !== avant.clients_installes) {
    const deja = parId(avant.clients_installes);
    (apres.clients_installes || []).forEach((c) => {
      const c0 = deja.get(c.id);
      (c.equipe || []).forEach((e) => {
        const e0 = (c0?.equipe || []).find((x) => x.user_id === e.user_id);
        if (!e.demande_prime || e0?.demande_prime) return;
        const formation = boutiqueEstFormation(apres, e.prime_boutique);
        pousser({
          destinataires: idsDeLaBoutique(apres, e.prime_boutique, ["vendeur", "gerant"]),
          titre: `💰 Prime à payer — ${e.prime_boutique}`,
          texte: `${e.nom} : ${fmt(e.montant)} — chantier ${c.nom} ${c.prenom || ""}. Demandée par ${e.prime_demandee_par || "l'administrateur"}.`,
          ecran: "primes_remises", tag: `prime:${c.id}:${e.user_id}`, formation,
          cible: { ligne: `${c.id}:${e.user_id}` },
        });
      });
    });
  }

  // 4 et 5. Sur les fiches des personnes : un devis proposé au client, les tâches.
  if (apres.users !== avant.users) {
    const deja = parId(avant.users);
    (apres.users || []).forEach((u) => {
      const u0 = deja.get(u.id);
      if (u.role === "client") {
        const devisAvant = parId(u0?.devis);
        (u.devis || []).forEach((d) => {
          if (devisAvant.has(d.id) || (d.statut || "propose") !== "propose") return;
          pousser({
            destinataires: [u.id], titre: "📋 Nouveau devis de BMI Togo",
            texte: `Devis de ${fmt(d.total)} établi par ${d.par || "BMI Togo"}. Ouvrez votre espace pour le lire et répondre.`,
            ecran: "espace_client", tag: `devis:${d.id}`, formation: estCompteFormation(apres, u),
            cible: { ligne: d.id },
          });
        });
      }
      const tachesAvant = parId(u0?.taches);
      const formation = estCompteFormation(apres, u);
      // 💼 L'argent de chantier RENDU (Timo, 07/10/2026 : « ajoute la
      // notification au gérant ») : annoncé → le gérant de la boutique dont la
      // caisse le recevra (+ les administrateurs) ; validé ou refusé → le
      // technicien. Pour information : rien dans 💬 Messages.
      const retoursAvant = parId(ficheArgent(u0).retours);
      ficheArgent(u).retours.forEach((r) => {
        const r0 = retoursAvant.get(r.id);
        if (!r0 && r.statut === "attente") {
          const boutiques = [...new Set(caissesDuRetour(soldeDuRetour(apres.depenses, u, r)).map((c) => c.boutique))];
          pousser({
            destinataires: [...boutiques.flatMap((b) => idsDeLaBoutique(apres, b, ["gerant"])), ...idsAdmins(apres, formation)],
            titre: `↩ Argent rendu — ${u.nom}`,
            texte: `${u.nom} rend ${fmt(r.montant)} (${nomDossier(r)}). Vérifiez l'argent puis validez dans 📤 Dépenses : la caisse est créditée à ce moment-là.`,
            ecran: "depenses", tag: `retour_chantier:${r.id}`, formation,
            cible: { boutique: boutiques[0] || "", ligne: r.id },
          });
        } else if (r0 && r0.statut === "attente" && (r.statut === "validee" || r.statut === "rejetee")) {
          pousser({
            destinataires: [u.id],
            titre: r.statut === "validee" ? "✅ Argent rendu, reçu" : "❌ Argent rendu, refusé",
            texte: r.statut === "validee"
              ? `${fmt(r.montant)} (${nomDossier(r)}) : reçus par ${r.decide_par}.`
              : `${fmt(r.montant)} (${nomDossier(r)}) : refusés par ${r.decide_par} — ${r.motif || "sans motif"}. Le reste à justifier revient.`,
            ecran: "argent_recu", tag: `retour_chantier:${r.id}:${r.statut}`, formation,
            cible: { ligne: r.id },
          });
        }
      });
      (u.taches || []).forEach((t) => {
        const t0 = tachesAvant.get(t.id);
        if (!t0) {
          pousser({ destinataires: [u.id], titre: "✅ Nouvelle tâche", texte: `${t.titre}${t.echeance ? ` — pour le ${dFR(t.echeance)}` : ""} (par ${t.par || "votre responsable"}).`, ecran: "taches", tag: `tache:${t.id}`, formation, cible: { ligne: t.id, membre: u.id } });
          return;
        }
        if (t0.statut === t.statut) return;
        if (t.statut === "terminee") {
          const assignateur = personnesDeLEspace(apres, formation).filter((x) => x.nom === t.par).map((x) => x.id);
          pousser({ destinataires: assignateur, titre: "✅ Tâche terminée, à valider", texte: `${u.nom} : ${t.titre}${t.photo ? " (photo jointe)" : ""}.`, ecran: "equipe", tag: `tache:${t.id}:terminee`, formation, cible: { membre: u.id, ligne: t.id } });
        } else if (t.statut === "validee") {
          pousser({ destinataires: [u.id], titre: "✅ Tâche validée", texte: `${t.titre} — validée par ${t.valide_par || "votre responsable"}.`, ecran: "taches", tag: `tache:${t.id}:validee`, formation, cible: { ligne: t.id, membre: u.id } });
        } else if (t.statut === "a_faire" && t0.statut === "terminee") {
          pousser({ destinataires: [u.id], titre: "↩ Tâche rouverte", texte: `${t.titre}${t.commentaire_reouverture ? ` — ${t.commentaire_reouverture}` : ""}.`, ecran: "taches", tag: `tache:${t.id}:rouverte`, formation, cible: { ligne: t.id, membre: u.id } });
        }
      });
    });
  }

  // 6. Une dépense à pointer par le comptable : payée avec SA caisse, ou
  //    saisie directement « Chez le comptable ». Le versement chez lui a
  //    déjà son message (liste A) : son entrée miroir (versement_id) ne
  //    double pas. Le comptable est réel : rien ne part de la formation.
  if (apres.depenses !== avant.depenses) {
    const deja = parId(avant.depenses);
    (apres.depenses || []).forEach((d) => {
      if (deja.has(d.id) || d.versement_id || d.versement) return;
      const payee = payeeParLeComptable(d);
      if (!payee && d.boutique !== CAISSE_COMPTABLE) return;
      if (payee && boutiqueEstFormation(apres, d.boutique)) return;
      pousser({
        destinataires: idsParRole(apres, false, ["comptable"]),
        titre: "🧾 À pointer par le comptable",
        texte: `${d.description || d.categorie || "Dépense"} : ${fmt(d.montant)}${payee ? ` — dépense de ${d.boutique}, par ${d.par}, payée avec votre caisse` : ""}.`,
        ecran: "chez_comptable", tag: `pointage:${d.id}`, cible: { ligne: d.id },
      });
    });
  }

  // 7. Un article qui PASSE au seuil (il était au-dessus avant ce geste) —
  //    une notification par boutique, du plus bas au moins bas.
  if (apres.ventes !== avant.ventes || apres.ajustements !== avant.ajustements || apres.produits !== avant.produits) {
    const a0 = avecIndex(avant), a1 = avecIndex(apres);
    const produitsAvant = parId(avant.produits);
    const parBoutique = new Map();
    (apres.produits || []).forEach((p) => {
      const seuil = Number(p.seuil || 0);
      if (!(seuil > 0)) return;
      const reste = stockActuel(a1, p);
      if (reste > seuil) return;
      const p0 = produitsAvant.get(p.id);
      if (p0 && stockActuel(a0, p0) <= seuil) return; // déjà au seuil avant : rien de nouveau
      if (!parBoutique.has(p.boutique)) parBoutique.set(p.boutique, []);
      parBoutique.get(p.boutique).push({ nom: p.nom, reste });
    });
    parBoutique.forEach((liste, boutique) => {
      const b = (apres.boutiques || []).find((x) => x.nom === boutique) || {};
      const formation = !!b.formation;
      liste.sort((x, y) => x.reste - y.reste);
      pousser({
        destinataires: [
          ...(b.depot ? idsParRole(apres, formation, ["magasinier"]) : idsDeLaBoutique(apres, boutique, ["vendeur", "gerant"])),
          ...idsAdmins(apres, formation), ...idsAssistants(apres, formation),
        ],
        titre: `⚠ Stock au seuil — ${boutique}`,
        texte: liste.slice(0, 4).map((x) => `${x.nom} (reste ${x.reste})`).join(", ") + (liste.length > 4 ? ` et ${liste.length - 4} autre(s)` : "") + ". À réapprovisionner.",
        ecran: "stocks", tag: `seuil:${boutique}`, formation,
        cible: { boutique, ligne: LIGNE_A_REAPPROVISIONNER },
      });
    });
  }

  // 8. Une clôture DÉPASSÉE (la caisse a bougé après la clôture — règle du
  //    11/09/2026, bandeau orange de 🔒 Caisse) : dès que c'est le cas. On
  //    ne relit que les JOURNÉES touchées par ce geste (une vente, une
  //    dépense, un règlement de dette daté), jamais toutes les clôtures.
  if (apres.ventes !== avant.ventes || apres.depenses !== avant.depenses || apres.dettes !== avant.dettes) {
    const touchees = new Map(); // boutique → dates
    const noter = (boutique, date) => {
      if (!boutique || !date) return;
      if (!touchees.has(boutique)) touchees.set(boutique, new Set());
      touchees.get(boutique).add(String(date).slice(0, 10));
    };
    if (apres.ventes !== avant.ventes) {
      const deja = parId(avant.ventes);
      (apres.ventes || []).forEach((v) => { if (!deja.has(v.id)) noter(v.boutique, v.date); });
    }
    if (apres.depenses !== avant.depenses) {
      const deja = parId(avant.depenses);
      (apres.depenses || []).forEach((d) => { const d0 = deja.get(d.id); if (!d0 || d0.montant !== d.montant || d0.date !== d.date) noter(d.boutique, d.date); });
    }
    if (apres.dettes !== avant.dettes) {
      const deja = parId(avant.dettes);
      (apres.dettes || []).forEach((d) => {
        const p0 = parId(deja.get(d.id)?.paiements);
        (d.paiements || []).forEach((p) => { if (!p0.has(p.id)) noter(d.boutique, p.date); });
      });
    }
    touchees.forEach((dates, boutique) => {
      const b = (apres.boutiques || []).find((x) => x.nom === boutique);
      if (!b || b.depot || b.nom === CAISSE_COMPTABLE) return;
      dates.forEach((date) => {
        if (!estCloturee(apres, boutique, date)) return;
        const x = clotureDepassee(apres, boutique, date, totalVente);
        if (!x || clotureDepassee(avant, boutique, date, totalVente)) return;
        pousser({
          destinataires: [...idsDeLaBoutique(apres, boutique, ["vendeur", "gerant"]), ...idsAdmins(apres, !!b.formation), ...idsAssistants(apres, !!b.formation)],
          titre: `🔁 Clôture dépassée — ${boutique}`,
          texte: `La caisse a bougé après la clôture du ${dFR(x.date)} (${x.bouge > 0 ? "+" : ""}${fmt(x.bouge)}) : elle est à refaire dans 🔒 Caisse.`,
          ecran: "caisse", tag: `depassee:${boutique}:${x.date}`, formation: !!b.formation,
          cible: { boutique, ligne: LIGNE_CLOTURES_DEPASSEES },
        });
      });
    });
  }

  // 9. 🏗 Un versement du client règle un ACHAT POUR SON CHANTIER resté en
  //    attente (Timo, 11/10/2026, « F tout seul ») : le règlement se fait par
  //    le calcul, le gérant de la boutique qui a remis le matériel en est
  //    seulement INFORMÉ (pour information, rien dans 💬 Messages).
  if (apres.dettes !== avant.dettes) {
    const deja = parId(avant.dettes);
    (apres.dettes || []).forEach((d) => {
      const d0 = deja.get(d.id);
      if (!d.vente_id || !d0 || !(Number(d.paye || 0) > Number(d0.paye || 0))) return;
      const c = (apres.clients_installes || []).find((x) => x.vente_id === d.vente_id && x.stock_au_chantier);
      if (!c) return;
      achatsReglesParUnVersement(c, Number(d0.paye || 0), Number(d.paye || 0)).forEach(({ achat, enAttente }) => {
        const formation = boutiqueEstFormation(apres, achat.boutique);
        pousser({
          destinataires: idsDeLaBoutique(apres, achat.boutique, ["gerant"]),
          titre: `🏗 Achat du chantier ${nomChantierAchat(c)} : ${enAttente > 0 ? "réglé en partie" : "réglé"}`,
          texte: enAttente > 0
            ? `Le client vient de verser : l'achat ${achat.numero} qui attendait l'argent du chantier est réglé en partie — reste en attente : ${fmt(enAttente)}.`
            : `Le client vient de verser : l'achat ${achat.numero} qui attendait l'argent du chantier est maintenant réglé.`,
          ecran: "ventes", tag: `achat_chantier:${achat.id}:${enAttente}`, formation,
          cible: { boutique: achat.boutique, ligne: achat.id },
        });
      });
    });
  }

  // 10. 📅 Un rendez-vous PRO créé (Timo, 12/10/2026, « D a ») : les
  //    participants ont leur WhatsApp ; TOUT LE RESTE du personnel de son
  //    espace en est informé ici. Un privé ne prévient jamais personne.
  if (apres.rendez_vous !== avant.rendez_vous) {
    const deja = parId(avant.rendez_vous);
    (apres.rendez_vous || []).forEach((r) => {
      if (!r || deja.has(r.id) || r.type !== TYPE_PRO) return;
      const concernes = new Set(personnesDuRdv(r));
      pousser({
        destinataires: personnesDeLEspace(apres, !!r.formation).map((u) => u.id).filter((id) => !concernes.has(id)),
        titre: `📅 Rendez-vous${r.visite ? " (visite)" : ""} — ${jourEnClair(r.date)} à ${heureEnClair(r.heure)}`,
        texte: `${r.objet}${r.lieu ? ` · ${r.lieu}` : ""} — fixé par ${r.par || "BMI"}.`,
        ecran: "rendez_vous", tag: `rdv:${r.id}`, formation: !!r.formation,
        cible: { ligne: r.id },
      });
    });
  }

  // 11. 💵 La REMISE DU DG AU TIROIR (Timo, 10/11/2026, « D … l'administrateur
  //    aussi est informé ») : enregistrée → le gérant de la boutique (il doit
  //    confirmer) ; reçue → les administrateurs de l'espace. Le WhatsApp part
  //    en plus, de l'écran.
  if (apres.depenses !== avant.depenses) {
    const avantD = parId(avant.depenses);
    (apres.depenses || []).forEach((d) => {
      if (!estRemiseTiroir(d)) return;
      const d0 = avantD.get(d.id);
      const formation = boutiqueEstFormation(apres, d.boutique);
      const montant = fmt(-Number(d.montant || 0));
      if (!d0 && !d.remise_tiroir.recue_le && !d.remise_tiroir.annulee_le) {
        pousser({
          destinataires: d.remise_tiroir.pour_id ? idsDeLaBoutique(apres, d.boutique, ["gerant"]).filter((id) => String(id) === String(d.remise_tiroir.pour_id)) : idsDeLaBoutique(apres, d.boutique, ["gerant"]),
          titre: `💵 ${montant} remis par ${d.par} pour votre tiroir`,
          texte: `Motif : ${d.remise_tiroir.motif || "—"}. Confirmez « ✅ Reçu » dans 🔒 Caisse dès que vous avez l'argent en main.`,
          ecran: "caisse", tag: `remise_tiroir:${d.id}`, formation, cible: { boutique: d.boutique, ligne: d.id },
        });
      } else if (d0 && !d0.remise_tiroir?.recue_le && d.remise_tiroir.recue_le) {
        pousser({
          destinataires: idsAdmins(apres, formation),
          titre: `✅ Dotation de caisse reçue — ${d.boutique}`,
          texte: `${d.remise_tiroir.recue_par || "Le gérant"} a confirmé avoir reçu ${montant} (remis par ${d.par}).`,
          ecran: "caisse", tag: `remise_tiroir:${d.id}:recue`, formation, cible: { boutique: d.boutique, ligne: d.id },
        });
      }
    });
  }

  // 12. 🏦 Une DEMANDE DE CRÉDIT BMI (Timo, 21/12/2026, « ajoute l'alerte à
  //    l'administrateur ») : un employé en envoie une depuis 💵 Mon salaire →
  //    tous les administrateurs de l'espace de CE compte sont prévenus, « pour
  //    information » (rien dans 💬 Messages) ; ils décident dans 👥 Utilisateurs →
  //    🏦 Crédits BMI. Seule une demande NOUVELLE et en attente prévient (une
  //    approbation, un remboursement ne sont pas une demande). L'auteur n'est
  //    jamais prévenu de son propre geste (envoisDepuisSave).
  if (apres.users !== avant.users) {
    const avantU = parId(avant.users);
    (apres.users || []).forEach((u) => {
      const connus = new Set(((avantU.get(u.id) || {}).credits || []).map((c) => c.id));
      (u.credits || []).forEach((c) => {
        if (c.statut !== "en_attente" || connus.has(c.id)) return;
        const formation = estCompteFormation(apres, u);
        pousser({
          destinataires: idsAdmins(apres, formation),
          titre: `🏦 Demande de crédit — ${u.nom}`,
          texte: `${u.nom} demande ${fmt(c.montant_demande)}${c.motif ? ` (${c.motif})` : ""}, à rembourser ${c.mode === "salaire" ? `par retenue sur salaire${c.mensualites ? ` en ${c.mensualites} mois` : ""}` : "librement"}. À examiner dans 👥 Utilisateurs → 🏦 Crédits BMI.`,
          ecran: "users", tag: `credit:${c.id}`, formation, cible: { ligne: c.id },
        });
      });
    });
  }

  // 13. 🏦 La DÉCISION sur une demande de crédit (Timo, 21/12/2026, « ajoute
  //    aussi l'avis à l'employé quand son crédit est décidé ») : approuvée ou
  //    refusée → l'employé, « pour information ». Seul le PASSAGE de « en
  //    attente » à « approuvé » / « refusé » prévient (un remboursement, une
  //    retouche ne sont pas une décision). Il lit le détail dans 💵 Salaire.
  if (apres.users !== avant.users) {
    const avantU = parId(avant.users);
    (apres.users || []).forEach((u) => {
      const avantC = new Map(((avantU.get(u.id) || {}).credits || []).map((c) => [c.id, c]));
      (u.credits || []).forEach((c) => {
        const c0 = avantC.get(c.id);
        if (!c0 || c0.statut !== "en_attente" || (c.statut !== "approuve" && c.statut !== "refuse")) return;
        const formation = estCompteFormation(apres, u);
        if (c.statut === "approuve") {
          const premier = (c.echeances || [])[0];
          pousser({
            destinataires: [u.id],
            titre: "✅ Votre crédit BMI est accordé",
            texte: `${fmt(c.montant_accorde || c.montant_demande)} accordés${c.decide_par ? ` par ${c.decide_par}` : ""}${c.mode === "salaire" && c.mensualites ? `, retenus sur votre salaire en ${c.mensualites} mois${premier ? ` à partir de ${premier.mois}` : ""}` : ", remboursement libre"}. Détail dans 💵 Salaire → 🏦 Crédit BMI.`,
            ecran: "salaire", tag: `credit:${c.id}:approuve`, formation, cible: { ligne: c.id },
          });
        } else {
          pousser({
            destinataires: [u.id],
            titre: "❌ Votre demande de crédit BMI est refusée",
            texte: `Votre demande de ${fmt(c.montant_demande)} n'a pas été accordée${c.decide_par ? ` (${c.decide_par})` : ""}.${c.commentaire ? ` Motif : ${c.commentaire}.` : ""} Pour en parler, voyez l'administration. Détail dans 💵 Salaire → 🏦 Crédit BMI.`,
            ecran: "salaire", tag: `credit:${c.id}:refuse`, formation, cible: { ligne: c.id },
          });
        }
      });
    });
  }

  return envois;
}

// Les index de stock d'un état sont TOUJOURS recalculés ici : `apres` vient
// d'un écran (index périmé recopié par le spread) et `avant` n'est pas
// forcément indexé. O(ventes) une fois, au lieu d'une passe par article.
const avecIndex = (etat) => ({ ...etat, __index: construireIndexDb(etat) });

// ---- LE point d'entrée de App.jsx ----
export function envoisDepuisSave(avant, apres, profile) {
  if (!avant || !apres) return [];
  const moi = profile?.id || null;
  return [...envoisMessages(avant, apres), ...infosDepuisDiff(avant, apres)]
    .map((e) => ({ ...e, destinataires: e.destinataires.filter((id) => id !== moi) }))
    .filter((e) => e.destinataires.length);
}
