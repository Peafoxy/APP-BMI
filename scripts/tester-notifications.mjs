// ============================================================
// scripts/tester-notifications.mjs — LES NOTIFICATIONS
//
//   npm run tester-notifications
//
// Timo (13/09/2026) : liste A (les messages de 💬) = notifications ; liste B
// (ce qui reste à l'écran) = notifications « pour information », jamais
// dans Messages. Ce banc :
//   • importe lib/rappels.js DIRECTEMENT dans Node, sans bundler — c'est la
//     chaîne que le serveur (api/rappels-du-matin.js) suit : si un import
//     sans extension la cassait, le banc tomberait avant le serveur ;
//   • bundle lib/notifications.js (qui lit calculs.js, donc React) et
//     rejoue chaque cas de la liste A et de la liste B ;
//   • vérifie que rien d'autre ne décide d'une notification (un seul appel
//     dans App.jsx, aucun `Notification.` hors src/push.js), que la clé
//     privée n'est nulle part, que le serveur exige le jeton et le secret.
// ============================================================
import { build } from "esbuild";
import { pathToFileURL } from "node:url";
import { unlinkSync, mkdirSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import * as R from "../src/lib/rappels.js";
import * as E from "../src/lib/espace.js";
import * as C from "../src/lib/cibleNotification.js";

const sortie = join("node_modules", ".cache", `bmi-notif-${process.pid}.mjs`);
mkdirSync(join("node_modules", ".cache"), { recursive: true });
await build({
  entryPoints: ["src/lib/notifications.js"], bundle: true, format: "esm", platform: "node",
  outfile: sortie, logLevel: "silent", loader: { ".js": "jsx" }, jsx: "automatic",
});
const N = await import(pathToFileURL(sortie).href);
unlinkSync(sortie);

let ok = 0, ko = 0;
const test = (nom, cond) => { if (cond) { ok++; console.log(`  ✓ ${nom}`); } else { ko++; console.log(`  ✗ ${nom}`); } };
const titre = (t) => console.log(`\n${t}`);
const memes = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

// ---- Une petite BMI : deux espaces, les rôles utiles ----
const users = [
  { id: "timo", nom: "TIMO", role: "admin", admin_principal: true, actif: true },
  { id: "adminR", nom: "ADMIN R", role: "admin", actif: true },
  { id: "adminF", nom: "ADMIN F", role: "admin", formation: true, actif: true },
  { id: "gerantD", nom: "GERANT D", role: "gerant", boutique: "DEMAKPOE", actif: true },
  { id: "vendD1", nom: "VEND D1", role: "vendeur", boutique: "DEMAKPOE", actif: true },
  { id: "vendD2", nom: "VEND D2", role: "vendeur", boutique: "DEMAKPOE", actif: true },
  { id: "vendA", nom: "VEND A", role: "vendeur", boutique: "APESSITO", actif: true },
  { id: "vendF", nom: "VEND F", role: "vendeur", boutique: "FORMATION", actif: true },
  { id: "magR", nom: "MAG R", role: "magasinier", boutique: "DEPOT", actif: true },
  { id: "magF", nom: "MAG F", role: "magasinier", boutique: "DEPOT F", actif: true },
  { id: "compta", nom: "COMPTA", role: "comptable", actif: true },
  { id: "respcom", nom: "RESP", role: "resp_commercial", actif: true },
  { id: "com1", nom: "COM1", role: "commercial", actif: true },
  { id: "tech1", nom: "TECH1", role: "technicien", actif: true },
  { id: "tech2", nom: "TECH2", role: "technicien", actif: true },
  { id: "bloque", nom: "BLOQUE", role: "vendeur", boutique: "DEMAKPOE", actif: false },
  { id: "cli1", nom: "CLIENT1", nom_base: "Kossi", role: "client", actif: true, devis: [] },
  { id: "cliF", nom: "CLIENTF", role: "client", formation: true, actif: true, devis: [] },
];
const boutiques = [
  { id: "b1", nom: "DEMAKPOE" }, { id: "b2", nom: "APESSITO" }, { id: "b3", nom: "DEPOT", depot: true },
  { id: "b4", nom: "FORMATION", formation: true }, { id: "b5", nom: "DEPOT F", depot: true, formation: true },
  { id: "b6", nom: "Chez le comptable" },
];
const base = () => ({
  users, boutiques, produits: [], ventes: [], depenses: [], dettes: [], clotures: [], ajustements: [],
  messages: [], groupes: [], commandes: [], clients_installes: [],
});
const avec = (etat, champs) => ({ ...etat, ...champs });
// Tous les envois produits par ce banc sont gardés : à la fin, chacun doit
// porter sa CIBLE (16/10/2026, « une notification mène à sa source »).
const tousLesEnvois = [];
const envoisDe = (avant, apres, profile = { id: "quelquun" }) => { const l = N.envoisDepuisSave(avant, apres, profile); tousLesEnvois.push(...l); return l; };
const seul = (liste, tagDebut) => liste.filter((e) => e.tag.startsWith(tagDebut));

titre("La chaîne lisible par le serveur (Node importe lib/rappels.js sans bundler)");
{
  test("★ lib/rappels.js s'importe dans Node tel quel : rappelsDuMatin, detteEnRetard, devisARelancer, fabriquerEnvoi existent",
    typeof R.rappelsDuMatin === "function" && typeof R.detteEnRetard === "function" && typeof R.devisARelancer === "function" && typeof R.fabriquerEnvoi === "function");
  const chaine = ["src/lib/rappels.js", "src/lib/cloture.js", "src/lib/versements.js", "src/lib/validationDepenses.js", "src/lib/core.js", "src/lib/comptesClients.js", "src/lib/espace.js"];
  const sansExtension = chaine.filter((f) => /from "\.\/[a-zA-Z]+";/.test(readFileSync(f, "utf8")));
  test("★ chaque import de cette chaîne porte son extension .js (sinon le serveur Vercel ne le trouve pas)", sansExtension.length === 0);
  test("★ estCompteFormation est écrite UNE fois (lib/espace.js) et réexportée par calculs.js — jamais une copie",
    /export const estCompteFormation = estCompteFormationRegle;/.test(readFileSync("src/lib/calculs.js", "utf8"))
    && /import \{ estCompteFormation as estCompteFormationRegle \} from "\.\/espace";/.test(readFileSync("src/lib/calculs.js", "utf8")));
  test("un compte suit SA boutique (vendeur de FORMATION = formation), sinon son drapeau (adminF)",
    E.estCompteFormation(base(), users.find((u) => u.id === "vendF")) === true && E.estCompteFormation(base(), users.find((u) => u.id === "adminF")) === true
    && E.estCompteFormation(base(), users.find((u) => u.id === "vendD1")) === false);
  test("idsDeLaBoutique ne rend que les rôles demandés, actifs, de cette boutique", memes(E.idsDeLaBoutique(base(), "DEMAKPOE", ["vendeur", "gerant"]), ["gerantD", "vendD1", "vendD2"]));
  test("idsAdmins(réel) = admins réels + principal ; idsAdmins(formation) = admin de formation + principal (il voit les deux)",
    memes(E.idsAdmins(base(), false), ["timo", "adminR"]) && memes(E.idsAdmins(base(), true), ["adminF", "timo"]));
}

titre("La fabrique d'un envoi");
{
  test("sans destinataire, pas d'envoi", R.fabriquerEnvoi({ destinataires: [], titre: "x", texte: "y" }) === null);
  const e = R.fabriquerEnvoi({ destinataires: ["a", "a", null, "b"], titre: "Titre", texte: "  un   texte  ", ecran: "caisse", tag: "t", formation: true });
  test("doublons et vides retirés, 🎓 devant le titre en formation, texte nettoyé", memes(e.destinataires, ["a", "b"]) && e.titre === "🎓 Titre" && e.texte === "un texte" && e.ecran === "caisse");
  test("un texte trop long est coupé avec « … » à LONGUEUR_TEXTE", R.abreger("x".repeat(400)).length === R.LONGUEUR_TEXTE && R.abreger("x".repeat(400)).endsWith("…"));
}

titre("LISTE A — chaque nouveau message de 💬 est une notification pour son destinataire");
{
  const avant = base();
  const m = { id: "m1", de_id: "gerantD", de_nom: "GERANT D", a_id: "vendD1", texte: "Bonjour, pense à la clôture." };
  const envois = envoisDe(avant, avec(avant, { messages: [m] }), { id: "gerantD" });
  test("★ message à une personne → elle seule, titre 💬 + auteur, écran messages", envois.length === 1 && memes(envois[0].destinataires, ["vendD1"]) && envois[0].titre === "💬 GERANT D" && envois[0].ecran === "messages" && envois[0].texte === m.texte);
  test("un message déjà connu ne repart pas", envoisDe(avec(avant, { messages: [m] }), avec(avant, { messages: [m] })).length === 0);
  test("★ l'auteur du geste n'est jamais prévenu (message à soi-même = rien)", envoisDe(avant, avec(avant, { messages: [{ ...m, a_id: "gerantD" }] }), { id: "gerantD" }).length === 0);
  const groupe = { id: "g1", membres: ["timo", "gerantD", "vendD1"] };
  const mg = { id: "m2", de_id: "vendD1", de_nom: "VEND D1", canal: "groupe", groupe_id: "g1", texte: "Salut le groupe" };
  test("groupe → ses membres sauf l'auteur", memes(N.destinatairesMessage(avec(avant, { groupes: [groupe] }), mg), ["timo", "gerantD"]));
  const fiche = { id: "ci1", user_id: "cli1", commercial: "COM1", equipe: [{ user_id: "tech1", nom: "TECH1" }] };
  const dbFil = avec(avant, { clients_installes: [fiche] });
  const duClient = { id: "m3", de_id: "cli1", de_nom: "CLIENT1", canal: "support", client_id: "cli1", texte: "J'ai une question" };
  test("★ fil support écrit PAR le client → admins de son espace + technicien de SON chantier + SON commercial (pas tech2, pas com d'un autre, pas les vendeurs)",
    memes(N.destinatairesMessage(dbFil, duClient), ["timo", "adminR", "tech1", "com1"]));
  const aClient = { id: "m4", de_id: "com1", de_nom: "COM1", canal: "support", client_id: "cli1", texte: "Réponse" };
  test("fil support écrit par BMI → le client seul", memes(N.destinatairesMessage(dbFil, aClient), ["cli1"]));
  const duClientF = { id: "m5", de_id: "cliF", de_nom: "CLIENTF", canal: "support", client_id: "cliF", texte: "Formation" };
  const eF = N.envoiPourMessage(avant, duClientF);
  test("★ le mur : un client de FORMATION qui écrit prévient l'admin de formation et le principal (🎓), jamais l'admin réel", memes(eF.destinataires, ["adminF", "timo"]) && eF.titre.startsWith("🎓 💬"));
  const systeme = { id: "m6", de_id: "bmi-systeme", de_nom: "BMI TOGO", canal: "support", client_id: "cli1", texte: "🎉 Bonne nouvelle" };
  test("un message du système au client (parrainage) → le client", memes(N.destinatairesMessage(dbFil, systeme), ["cli1"]));
}

titre("LISTE B — ravitaillement, transfert, commande, prime");
{
  const avant = base();
  const dem = { id: "d1", date: "2026-09-13", par: "VEND D1", lignes: [{ qte: 3, nom: "Batterie 200Ah" }], statut: "en_attente" };
  const apres = avec(avant, { boutiques: boutiques.map((b) => (b.nom === "DEMAKPOE" ? { ...b, demandes: [dem] } : b)) });
  const e = seul(envoisDe(avant, apres, { id: "vendD1" }), "ravitaillement:");
  test("★ demande de ravitaillement → magasinier réel + admins réels (pas le magasinier de formation), écran stocks", e.length === 1 && memes(e[0].destinataires, ["magR", "timo", "adminR"]) && e[0].ecran === "stocks" && /3× Batterie 200Ah/.test(e[0].texte));
  test("relire le même état ne renvoie rien", envoisDe(apres, apres).length === 0);
  const demF = { ...dem, id: "d2" };
  const apresF = avec(avant, { boutiques: boutiques.map((b) => (b.nom === "FORMATION" ? { ...b, demandes: [demF] } : b)) });
  const eF = seul(envoisDe(avant, apresF), "ravitaillement:");
  test("★ le mur : une demande de la boutique de FORMATION → magasinier de formation + admin de formation + principal (🎓)", eF.length === 1 && memes(eF[0].destinataires, ["magF", "adminF", "timo"]) && eF[0].titre.startsWith("🎓 "));
  const tr = { id: "t1", type: "transfert", demandeur: "APESSITO", lignes: [{ qte: 1, nom: "Onduleur" }], statut: "en_attente" };
  const apresT = avec(avant, { boutiques: boutiques.map((b) => (b.nom === "DEMAKPOE" ? { ...b, demandes: [tr] } : b)) });
  const eT = seul(envoisDe(avant, apresT, { id: "vendA" }), "transfert:");
  test("★ demande de transfert (posée sur la boutique CIBLE) → gérant de la cible + admins ; le demandeur (APESSITO) n'est pas prévenu", eT.length === 1 && memes(eT[0].destinataires, ["gerantD", "timo", "adminR"]) && /APESSITO demande 1 article/.test(eT[0].texte));
  const servie = { ...dem, statut: "servie" };
  test("une demande qui n'est pas « en attente » ne prévient personne", seul(envoisDe(avant, avec(avant, { boutiques: boutiques.map((b) => (b.nom === "DEMAKPOE" ? { ...b, demandes: [servie] } : b)) })), "ravitaillement:").length === 0);

  const cmd = { id: "c1", boutique: "DEMAKPOE", commercial: "COM1", client: "Ama", articles: [{ qte: 2, nom: "Panneau", prix: 100000 }], remise: 0, statut: "en_attente" };
  const eC = seul(envoisDe(avant, avec(avant, { commandes: [cmd] }), { id: "com1" }), "commande:");
  test("★ commande sans vendeur visé → tous les vendeurs actifs de la boutique + le gérant (pas le compte bloqué, pas les admins), écran commandes, montant", eC.length === 1 && memes(eC[0].destinataires, ["vendD1", "vendD2", "gerantD"]) && eC[0].ecran === "commandes" && /200 000 F/.test(eC[0].texte.replace(/ | /g, " ")));
  const eC2 = seul(envoisDe(avant, avec(avant, { commandes: [{ ...cmd, id: "c2", vendeur_cible: "VEND D2" }] }), { id: "com1" }), "commande:");
  test("commande avec un vendeur visé → lui + le gérant seulement", eC2.length === 1 && memes(eC2[0].destinataires, ["vendD2", "gerantD"]));
  const eC3 = seul(envoisDe(avant, avec(avant, { commandes: [{ ...cmd, id: "c3", vendeur_cible: "ADMIN R" }] }), { id: "com1" }), "commande:");
  test("★ commande destinée à un ADMINISTRATEUR → lui + le gérant (15/11/2026)", eC3.length === 1 && memes(eC3[0].destinataires, ["adminR", "gerantD"]));
  test("une commande validée (changement de statut) n'est pas une nouvelle commande", seul(envoisDe(avec(avant, { commandes: [cmd] }), avec(avant, { commandes: [{ ...cmd, statut: "validee" }] })), "commande:").length === 0);

  const ch = { id: "ch1", nom: "Mensah", prenom: "Yao", equipe: [{ user_id: "tech1", nom: "TECH1", montant: 15000 }] };
  const chApres = { ...ch, equipe: [{ ...ch.equipe[0], demande_prime: true, prime_boutique: "DEMAKPOE", prime_demandee_par: "TIMO" }] };
  const eP = seul(envoisDe(avec(avant, { clients_installes: [ch] }), avec(avant, { clients_installes: [chApres] }), { id: "timo" }), "prime:");
  test("★ demande de prime → vendeurs + gérant de la boutique de paiement, écran primes_remises", eP.length === 1 && memes(eP[0].destinataires, ["vendD1", "vendD2", "gerantD"]) && eP[0].ecran === "primes_remises" && /TECH1 : 15 000 F/.test(eP[0].texte.replace(/ | /g, " ")));
  test("une prime déjà demandée ne repart pas", seul(envoisDe(avec(avant, { clients_installes: [chApres] }), avec(avant, { clients_installes: [chApres] })), "prime:").length === 0);
}

titre("LISTE B — transfert de STOCK : à valider, puis reçu ou refusé (Timo, 14/09/2026)");
{
  const avant = base();
  const t = { id: "ts1", type: "transfert_stock", de: "DEMAKPOE", vers: "APESSITO", date: "2026-09-14", par: "GERANT D", par_id: "gerantD", lignes: [{ produit_id: "p1", nom: "Batterie 200Ah", qte: 2 }], statut: "en_attente" };
  const chez = (etat, fiche) => avec(etat, { boutiques: boutiques.map((b) => (b.nom === "APESSITO" ? { ...b, demandes: [fiche] } : b)) });
  const e = seul(envoisDe(avant, chez(avant, t), { id: "gerantD" }), "transfert_stock:");
  test("★ un transfert de stock envoyé → vendeur ? non : gérant + magasinier de la boutique qui reçoit (APESSITO n'a pas de gérant ici) + admins, écran stocks, « l'article ne bouge pas »",
    e.length === 1 && memes(e[0].destinataires, ["timo", "adminR"]) && e[0].ecran === "stocks" && /DEMAKPOE envoie 2× Batterie 200Ah/.test(e[0].texte) && /ne bouge pas/.test(e[0].texte));
  const eV = seul(envoisDe(chez(avant, t), chez(avant, { ...t, statut: "valide", traite_par: "VEND A", numero_bon: "TRF-1" }), { id: "vendA" }), "transfert_stock:");
  test("★ validé → celui qui a envoyé + le gérant de sa boutique, « le stock a bougé »", eV.length === 1 && memes(eV[0].destinataires, ["gerantD"]) && /reçu par APESSITO/.test(eV[0].titre) && /Le stock a bougé/.test(eV[0].texte));
  const eR = seul(envoisDe(chez(avant, t), chez(avant, { ...t, statut: "refuse", traite_par: "VEND A", motif: "Colis non reçu" }), { id: "vendA" }), "transfert_stock:");
  test("refusé → les mêmes, avec le motif, « rien n'a bougé »", eR.length === 1 && memes(eR[0].destinataires, ["gerantD"]) && /Colis non reçu/.test(eR[0].texte) && /Rien n'a bougé/.test(eR[0].texte));
  test("une fiche inchangée ne repart pas", seul(envoisDe(chez(avant, t), chez(avant, t)), "transfert_stock:").length === 0);
}

titre("LISTE B — devis proposé au client, tâches, pointage du comptable");
{
  const avant = base();
  const devis = { id: "dv1", total: 850000, par: "COM1", par_id: "com1", date: "2026-09-13", statut: "propose" };
  const apres = avec(avant, { users: users.map((u) => (u.id === "cli1" ? { ...u, devis: [devis] } : u)) });
  const eD = seul(envoisDe(avant, apres, { id: "com1" }), "devis:");
  test("★ un devis proposé → le client, écran espace_client", eD.length === 1 && memes(eD[0].destinataires, ["cli1"]) && eD[0].ecran === "espace_client" && /850 000 F/.test(eD[0].texte.replace(/ | /g, " ")));
  const apresV = avec(avant, { users: users.map((u) => (u.id === "cli1" ? { ...u, devis: [{ ...devis, statut: "valide" }] } : u)) });
  test("un devis qui arrive déjà validé (repris, fusion) n'est pas « proposé »", seul(envoisDe(avant, apresV), "devis:").length === 0);

  const t = { id: "t1", titre: "Visiter le client Mensah", echeance: "2026-09-15", statut: "a_faire", par: "RESP" };
  const avecTache = (etat, tache) => avec(etat, { users: etat.users.map((u) => (u.id === "tech1" ? { ...u, taches: [tache] } : u)) });
  const eT = seul(envoisDe(avant, avecTache(avant, t), { id: "respcom" }), "tache:");
  test("★ nouvelle tâche → la personne, écran taches, échéance et auteur cités", eT.length === 1 && memes(eT[0].destinataires, ["tech1"]) && eT[0].ecran === "taches" && /pour le 15\/09\/2026/.test(eT[0].texte) && /par RESP/.test(eT[0].texte));
  const eFin = seul(envoisDe(avecTache(avant, t), avecTache(avant, { ...t, statut: "terminee" }), { id: "tech1" }), "tache:");
  test("★ tâche terminée → l'ASSIGNATEUR (retrouvé par son nom), écran equipe", eFin.length === 1 && memes(eFin[0].destinataires, ["respcom"]) && eFin[0].ecran === "equipe");
  const eVal = seul(envoisDe(avecTache(avant, { ...t, statut: "terminee" }), avecTache(avant, { ...t, statut: "validee", valide_par: "RESP" }), { id: "respcom" }), "tache:");
  test("tâche validée → la personne", eVal.length === 1 && memes(eVal[0].destinataires, ["tech1"]) && /validée par RESP/.test(eVal[0].texte));
  const eRo = seul(envoisDe(avecTache(avant, { ...t, statut: "terminee" }), avecTache(avant, { ...t, statut: "a_faire", commentaire_reouverture: "photo floue" }), { id: "respcom" }), "tache:");
  test("tâche rouverte → la personne, avec le motif", eRo.length === 1 && memes(eRo[0].destinataires, ["tech1"]) && /photo floue/.test(eRo[0].texte));
  test("une tâche inchangée ne repart pas", seul(envoisDe(avecTache(avant, t), avecTache(avant, { ...t, detail: "précision" })), "tache:").length === 0);

  const dep = { id: "dp1", boutique: "DEMAKPOE", categorie: "Carburant", description: "Moto", montant: 4000, par: "VEND D1", paye_avec: "comptable", date: "2026-09-13" };
  const eC = seul(envoisDe(avant, avec(avant, { depenses: [dep] }), { id: "vendD1" }), "pointage:");
  test("★ une dépense payée avec la caisse du comptable → le comptable, écran chez_comptable", eC.length === 1 && memes(eC[0].destinataires, ["compta"]) && eC[0].ecran === "chez_comptable" && /payée avec votre caisse/.test(eC[0].texte));
  const miroir = { id: "dp2", boutique: "Chez le comptable", montant: -50000, versement_id: "v1", description: "Versement du 13/09/2026" };
  test("★ l'entrée miroir d'un versement chez le comptable ne double pas son message (liste A)", seul(envoisDe(avant, avec(avant, { depenses: [miroir] })), "pointage:").length === 0);
  const ordinaire = { id: "dp3", boutique: "DEMAKPOE", montant: 4000, paye_avec: "caisse", par: "VEND D1", date: "2026-09-13" };
  test("une dépense ordinaire de boutique ne concerne pas le comptable", seul(envoisDe(avant, avec(avant, { depenses: [ordinaire] })), "pointage:").length === 0);
}

titre("LISTE B — un article qui PASSE au seuil, une clôture dépassée");
{
  const produits = [
    { id: "p1", nom: "Batterie 200Ah", boutique: "DEMAKPOE", initial: 5, entrees: 0, seuil: 3, prix_vente: 100 },
    { id: "p2", nom: "Onduleur", boutique: "DEMAKPOE", initial: 2, entrees: 0, seuil: 3, prix_vente: 100 },
    { id: "p3", nom: "Câble", boutique: "DEPOT", initial: 10, entrees: 0, seuil: 2, prix_vente: 10 },
    { id: "p4", nom: "Sans seuil", boutique: "DEMAKPOE", initial: 1, entrees: 0, seuil: 0, prix_vente: 10 },
  ];
  const avant = avec(base(), { produits });
  const vente = { id: "v1", boutique: "DEMAKPOE", date: "2026-09-13", paiement: "Espèces", articles: [{ produit_id: "p1", article: "Batterie 200Ah", qte: 2, pu: 100 }, { produit_id: "p2", article: "Onduleur", qte: 1, pu: 100 }, { produit_id: "p4", article: "Sans seuil", qte: 1, pu: 10 }], par: "VEND D1" };
  const e = seul(envoisDe(avant, avec(avant, { ventes: [vente] }), { id: "vendD1" }), "seuil:");
  test("★ la batterie PASSE au seuil (5 → 3) : une notification ; l'onduleur était DÉJÀ sous le seuil : pas cité ; sans seuil : jamais",
    e.length === 1 && /Batterie 200Ah \(reste 3\)/.test(e[0].texte) && !/Onduleur/.test(e[0].texte) && !/Sans seuil/.test(e[0].texte));
  test("→ vendeurs + gérant de la boutique + admins réels, écran stocks (pas le vendeur qui a vendu)", memes(e[0].destinataires, ["vendD2", "gerantD", "timo", "adminR"]) && e[0].ecran === "stocks");
  const ajust = { id: "a1", produit_id: "p3", boutique: "DEPOT", qte: -9, date: "2026-09-13" };
  const eD = seul(envoisDe(avant, avec(avant, { ajustements: [ajust] }), { id: "magR" }), "seuil:");
  test("★ au dépôt, c'est le magasinier (+ admins) — et l'auteur du geste est exclu, donc admins seuls ici", eD.length === 1 && memes(eD[0].destinataires, ["timo", "adminR"]) && /Câble \(reste 1\)/.test(eD[0].texte));
  test("sans changement de ventes / ajustements / produits, le stock n'est même pas relu", seul(envoisDe(avant, avec(avant, { messages: [] })), "seuil:").length === 0);

  const cloture = { id: "c1", boutique: "DEMAKPOE", date: "2026-09-12", theorique: 200, compte: 200 };
  const venteHier = { id: "v2", boutique: "DEMAKPOE", date: "2026-09-12", paiement: "Espèces", articles: [{ produit_id: "p1", article: "Batterie 200Ah", qte: 2, pu: 100 }], par: "VEND D1" };
  const etatClos = avec(base(), { produits, clotures: [cloture], ventes: [venteHier] });
  const venteApres = { id: "v3", boutique: "DEMAKPOE", date: "2026-09-12", paiement: "Espèces", articles: [{ produit_id: "p1", article: "Batterie 200Ah", qte: 1, pu: 100 }], par: "VEND D1" };
  const eCl = seul(envoisDe(etatClos, avec(etatClos, { ventes: [venteHier, venteApres] }), { id: "vendD1" }), "depassee:");
  test("★ une vente espèces sur une journée déjà clôturée = clôture dépassée → gérant + autres vendeurs + admins, écran caisse, écart cité",
    eCl.length === 1 && memes(eCl[0].destinataires, ["vendD2", "gerantD", "timo", "adminR"]) && eCl[0].ecran === "caisse" && /12\/09\/2026/.test(eCl[0].texte) && /\+100 F/.test(eCl[0].texte.replace(/ | /g, " ")));
  test("une clôture déjà dépassée ne se signale pas deux fois", seul(envoisDe(avec(etatClos, { ventes: [venteHier, venteApres] }), avec(etatClos, { ventes: [venteHier, venteApres], messages: [] })), "depassee:").length === 0);
}

titre("La tournée du matin (lib/rappels.js) — ce qui dépend du jour");
{
  const aujourdhui = "2026-09-13";
  test("joursEntre compte des jours entiers ; hier = la veille", R.joursEntre("2026-09-01", "2026-09-13") === 12 && R.hier("2026-09-13") === "2026-09-12" && R.hier("2026-10-01") === "2026-09-30");
  const dette = (date, montant, paye) => ({ id: `d${date}`, boutique: "DEMAKPOE", client: "Ama", date, montant, paye });
  test("★ dette en retard = plus de 30 jours ET il reste à payer (la règle de l'écran Dettes)",
    R.detteEnRetard(dette("2026-08-13", 100, 0), aujourdhui) && !R.detteEnRetard(dette("2026-08-14", 100, 0), aujourdhui) && !R.detteEnRetard(dette("2026-08-01", 100, 100), aujourdhui));
  test("★ elle PASSE en retard le 31e jour, une seule fois", R.dettePasseEnRetard(dette("2026-08-13", 100, 0), aujourdhui) && !R.dettePasseEnRetard(dette("2026-08-12", 100, 0), aujourdhui) && !R.dettePasseEnRetard(dette("2026-08-14", 100, 0), aujourdhui));
  const devis = (date, relance_le) => ({ id: "dv", date, relance_le, statut: "propose", total: 100000, par_id: "com1" });
  test("★ devis à relancer = 15 jours sans réponse, comptés depuis la dernière relance (la règle de Tous les devis)",
    R.devisARelancer(devis("2026-08-29"), aujourdhui) && !R.devisARelancer(devis("2026-08-30"), aujourdhui) && !R.devisARelancer(devis("2026-08-01", "2026-09-01"), aujourdhui) && !R.devisARelancer({ ...devis("2026-08-01"), statut: "paye" }, aujourdhui));
  test("il ATTEINT le seuil le 15e jour exactement", R.devisAtteintLeSeuil(devis("2026-08-29"), aujourdhui) && !R.devisAtteintLeSeuil(devis("2026-08-28"), aujourdhui));

  const db = avec(base(), {
    ventes: [{ id: "v1", boutique: "DEMAKPOE", date: "2026-09-12", paiement: "Espèces", articles: [{ produit_id: "p1", article: "Batterie", qte: 1, pu: 1000 }] }],
    dettes: [dette("2026-08-13", 50000, 10000), dette("2026-08-13", 20000, 0), { ...dette("2026-08-13", 300, 0), boutique: "FORMATION" }],
    users: users.map((u) => (u.id === "cli1" ? { ...u, devis: [devis("2026-08-29")] } : u.id === "cliF" ? { ...u, devis: [{ ...devis("2026-08-29"), id: "dvF" }] } : u)),
  });
  const envois = R.rappelsDuMatin(db, aujourdhui);
  const cl = envois.filter((e) => e.tag.startsWith("cloture:"));
  test("★ la caisse d'hier (une vente, pas de clôture) → vendeurs + gérant + admins réels, écran caisse", cl.length === 1 && memes(cl[0].destinataires, ["vendD1", "vendD2", "gerantD", "timo", "adminR"]) && cl[0].ecran === "caisse" && /12\/09\/2026/.test(cl[0].texte));
  const dt = envois.filter((e) => e.tag.startsWith("dettes:"));
  test("★ les dettes qui passent en retard, groupées par boutique : DEMAKPOE (2) et FORMATION (1, 🎓, à l'admin de formation + principal + vendeur F)",
    dt.length === 2 && dt.some((e) => e.titre === "📋 Dettes en retard — DEMAKPOE" && /2 dettes passent/.test(e.texte) && /reste 40 000 F/.test(e.texte.replace(/ | /g, " ")) && memes(e.destinataires, ["vendD1", "vendD2", "gerantD", "timo", "adminR"]))
    && dt.some((e) => e.titre === "🎓 📋 Dette en retard — FORMATION" && memes(e.destinataires, ["vendF", "adminF", "timo"])));
  const dv = envois.filter((e) => e.tag.startsWith("devis:"));
  test("★ le devis qui atteint 15 jours → son auteur + resp. commercial + admins de l'espace du client ; celui du client de formation → 🎓, admin de formation + principal + auteur",
    dv.length === 2 && dv.some((e) => memes(e.destinataires, ["com1", "respcom", "timo", "adminR"]) && e.ecran === "tous_devis" && /Kossi/.test(e.titre))
    && dv.some((e) => e.titre.startsWith("🎓 ") && memes(e.destinataires, ["com1", "adminF", "timo"])));
  test("un matin sans rien : aucune notification", R.rappelsDuMatin(base(), aujourdhui).length === 0);
  test("une caisse clôturée hier ne rappelle rien", R.rappelsDuMatin(avec(db, { clotures: [{ id: "c", boutique: "DEMAKPOE", date: "2026-09-12", theorique: 1000, compte: 1000 }], dettes: [], users }), aujourdhui).length === 0);
}

titre("Un seul chemin, et rien de secret dans l'application");
{
  const lire = (f) => readFileSync(f, "utf8");
  const app = lire("src/App.jsx");
  test("★ App.jsx décide des envois UNE fois, dans save(), par envoisDepuisSave(prev, final, profile) — jamais un écran",
    (app.match(/envoyerPush\(envoisDepuisSave\(prev, final, profile\)\)/g) || []).length === 1 && (app.match(/envoyerPush\(/g) || []).length === 1);
  const fichiers = [];
  const parcourir = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); if (statSync(p).isDirectory()) parcourir(p); else if (/\.(js|jsx)$/.test(f)) fichiers.push(p); });
  parcourir("src");
  const horsPush = fichiers.filter((f) => f !== join("src", "push.js") && /\bNotification\.(requestPermission|permission)\b|pushManager|showNotification/.test(lire(f)));
  test("★ aucun écran ni module ne parle de Notification / pushManager : seulement src/push.js (et le service worker public/push-sw.js)", horsPush.length === 0);
  const importeurs = fichiers.filter((f) => /from "\.\.?\/(lib\/)?notifications"|from "\.\/notifications"/.test(lire(f)));
  test("★ lib/notifications.js n'est lu que par App.jsx", importeurs.length === 1 && importeurs[0] === join("src", "App.jsx"));
  const ecrans = fichiers.filter((f) => f.startsWith(join("src", "screens")) && /envoyerPush|notifierEnLigne|abonnerPushEnLigne/.test(lire(f)));
  test("aucun écran n'envoie de notification lui-même", ecrans.length === 0);
  const tout = fichiers.map(lire).join("\n") + lire("public/push-sw.js") + lire("vite.config.js");
  test("★ la clé PRIVÉE n'est nulle part dans l'application (aucune valeur affectée à VAPID_PRIVATE_KEY / privateKey, aucun VITE_VAPID)", !/VAPID_PRIVATE_KEY\s*[:=]\s*["'`]|privateKey\s*[:=]|VITE_VAPID/.test(tout) && !/VAPID_PRIVATE_KEY/.test(readFileSync(".env.example", "utf8").replace(/^#.*$/gm, "")));
  test("la clé publique est dans constants.js, et src/push.js la lit", /export const CLE_PUBLIQUE_PUSH = "B[A-Za-z0-9_-]{80,}";/.test(lire("src/lib/constants.js")) && /CLE_PUBLIQUE_PUSH/.test(lire("src/push.js")));
  const sw = lire("public/push-sw.js");
  test("★ le service worker affiche (push → showNotification) et ouvre l'écran au clic (notificationclick → ?ecran=)", /addEventListener\("push"/.test(sw) && /showNotification\(/.test(sw) && /addEventListener\("notificationclick"/.test(sw) && /p\.set\("ecran", ecran\)/.test(sw) && /clients\.openWindow\(`\.\/\?\$\{p\.toString\(\)\}`\)/.test(sw) && /ouvrir-ecran/.test(sw)); // RETOURNÉ 16/10/2026 : l'adresse porte aussi la cible et la personne visée
  test("vite.config charge push-sw.js dans le service worker généré", /importScripts: \["push-sw\.js"\]/.test(lire("vite.config.js")));
  test("★ App.jsx ouvre l'écran demandé (?ecran= et message du service worker) SEULEMENT s'il est un onglet du rôle", /lireAdresseCible\(window\.location\.search\)/.test(app) && /const e = ecranOuConversation\(permis, ecran, c\);/.test(app) && /ongletsAffichesRef\.current = tabsAutorises/.test(app) && /"ouvrir-ecran"/.test(app)); // RETOURNÉ 16/10/2026 : les onglets AFFICHÉS (pouvoirs compris), le repli d'un écran absent, la cible
  test("★ la permission est demandée AU CLIC de connexion (Connexion.jsx), et l'appareil est détaché à la déconnexion avant la fin de session",
    /const go = async \(\) => \{\n[^\n]*\n[^\n]*\n[^\n]*\n\s*demanderPermissionPush\(\);/.test(lire("src/screens/Connexion.jsx")) && /try \{ await oublierAppareil\(\); \} catch \{\}\n(?:\s*\/\/[^\n]*\n)*\s*try \{ await oublierSession\(\); \} catch \{\}\n\s*setProfile\(null\);/.test(app));
  test("l'appareil est rattaché à la personne à la connexion ET au retour (F5)", (app.match(/enregistrerAppareil\(u\)/g) || []).length === 2);

  const notifier = lire("api/notifier.js"), abonner = lire("api/abonner-push.js"), matin = lire("api/rappels-du-matin.js"), push = lire("api/_push.js");
  test("★ api/notifier et api/abonner-push exigent le jeton de session (admin.auth.getUser) et prennent l'identité DU JETON", /admin\.auth\.getUser\(jeton\)/.test(notifier) && /admin\.auth\.getUser\(jeton\)/.test(abonner) && /auth\.user\.email\.split\("@"\)\[0\]/.test(notifier) && /auth\.user\.email\.split\("@"\)\[0\]/.test(abonner));
  test("api/notifier refuse un compte bloqué et retire l'appelant de ses propres destinataires", /compte\.actif === false/.test(notifier) && /destinataires\.filter\(\(d\) => d !== id\)/.test(notifier));
  test("★ la tournée du matin exige le secret de Vercel (CRON_SECRET) et importe la règle pure src/lib/rappels.js", /Bearer \$\{secret\}/.test(matin) && /from "\.\.\/src\/lib\/rappels\.js"/.test(matin) && /process\.env\.CRON_SECRET/.test(matin));
  // RETOURNÉ le 12/10/2026 au soir : + la tournée de 14 h (les rendez-vous de
  // demain), la même fonction appelée avec ?tournee=rendez-vous.
  test("vercel.json lance la tournée chaque matin à 07:00, le soir à 17:00 et à 14:00 pour les rendez-vous de demain (Lomé = UTC)", /"crons": \[\{ "path": "\/api\/rappels-du-matin", "schedule": "0 7 \* \* \*" \}, \{ "path": "\/api\/rappels-du-soir", "schedule": "0 17 \* \* \*" \}, \{ "path": "\/api\/rappels-du-soir\?tournee=rendez-vous", "schedule": "0 14 \* \* \*" \}\]/.test(lire("vercel.json")));
  // RETOURNÉ le 03/10/2026 : une seconde tournée, à 17 h (rappel des anniversaires de demain).
  test("la tournée du soir exige CRON_SECRET et n'écrit rien", /authorization !== `Bearer \$\{secret\}`/.test(lire("api/rappels-du-soir.js")) && !/\.(insert|upsert|update)\(/.test(lire("api/rappels-du-soir.js")));
  test("les envois reçus sont bornés (destinataires, longueur du texte, nombre) et un appareil mort (404/410) est retiré", /MAX_DESTINATAIRES/.test(push) && /MAX_TEXTE/.test(push) && /code === 404 \|\| code === 410/.test(push) && /\.slice\(0, MAX_ENVOIS\)/.test(notifier));
  test("la clé privée ne vient que de la variable serveur VAPID_PRIVATE_KEY", /process\.env\.VAPID_PRIVATE_KEY/.test(push) && !/VITE_VAPID/.test(push));
  const dettes = lire("src/screens/Dettes.jsx"), devisEcran = lire("src/screens/TousLesDevis.jsx");
  test("★ l'écran Dettes lit detteEnRetard / joursDeDette de lib/rappels.js — plus de « > 30 » maison", /detteEnRetard\(d, today\(\)\)/.test(dettes) && !/jours > 30/.test(dettes));
  test("★ l'écran Tous les devis lit devisARelancer / joursSansReponse de lib/rappels.js — plus de seuil maison", /devisARelancer\(d, today\(\)\)/.test(devisEcran) && !/const SEUIL_RELANCE_JOURS = 15/.test(devisEcran) && !/function joursDepuis/.test(devisEcran));
  test("web-push est une dépendance du projet (le serveur l'importe)", /"web-push":/.test(lire("package.json")));
}

titre("💼 L'argent de chantier rendu : le gérant prévenu, puis le technicien (07/10/2026)");
{
  // Timo : « ajoute la notification au gérant ».
  const remise = { id: "rm1", date: "2026-10-01", boutique: "DEMAKPOE", categorie: "Carburant", montant: 20000, paiement: "Espèces", par: "GERANT D", chantier_id: "c1", chantier_nom: "NIMAN", remis_a: { id: "tech1", nom: "TECH1" } };
  const avant = avec(base(), { depenses: [remise] });
  const retour = { id: "x1", chantier_id: "c1", chantier_nom: "NIMAN", montant: 5000, le: "2026-10-06", statut: "attente" };
  const usersAvec = (r) => users.map((u) => (u.id === "tech1" ? { ...u, argent_chantier: { justifs: [], retours: [r] } } : u));
  const annonce = avec(avant, { users: usersAvec(retour) });
  // RETOURNÉ le 10/10/2026 : le titre ne parle plus de chantier (l'argent se remet aussi hors chantier).
  const e1 = envoisDe(avant, annonce, { id: "tech1" }).filter((e) => /↩ Argent rendu — /.test(e.titre));
  test("★ rendu annoncé → le gérant de la boutique dont la caisse le recevra + les administrateurs (jamais un vendeur, jamais l'auteur), écran Dépenses",
    e1.length === 1 && memes(e1[0].destinataires, ["gerantD", "timo", "adminR"]) && e1[0].ecran === "depenses" && /5\s000 F/.test(e1[0].texte));
  test("la même demande ne repart pas", envoisDe(annonce, annonce, { id: "tech1" }).filter((e) => /↩ Argent rendu — /.test(e.titre)).length === 0);
  const valide = avec(annonce, { users: usersAvec({ ...retour, statut: "validee", decide_par: "GERANT D" }) });
  const e2 = envoisDe(annonce, valide, { id: "gerantD" }).filter((e) => /Argent rendu/.test(e.titre));
  test("★ validé → le technicien seul (« ✅ Argent rendu, reçu »), écran « 💼 Argent reçu » (10/10/2026) ; refusé → le motif", e2.length === 1 && memes(e2[0].destinataires, ["tech1"]) && /reçu/.test(e2[0].titre) && e2[0].ecran === "argent_recu"
    && /pas reçu/.test((envoisDe(annonce, avec(annonce, { users: usersAvec({ ...retour, statut: "rejetee", decide_par: "GERANT D", motif: "pas reçu" }) }), { id: "gerantD" }).find((e) => /refusé/.test(e.titre)) || {}).texte || ""));
  // 💸 Hors chantier (Timo, 10/10/2026, « A b, D a ») : la remise est comptée à part ;
  // le gérant de la boutique qui a payé est prévenu de la même façon.
  const remiseLibre = { id: "rm2", date: "2026-10-09", boutique: "DEMAKPOE", categorie: "Carburant", description: "groupe", montant: 8000, paiement: "Espèces", par: "GERANT D", remis_a: { id: "tech1", nom: "TECH1" } };
  const avantL = avec(base(), { depenses: [remiseLibre] });
  const retourL = { id: "x2", remise_id: "rm2", remise_libelle: "Carburant — groupe", montant: 3000, le: "2026-10-10", statut: "attente" };
  const e3 = envoisDe(avantL, avec(avantL, { users: usersAvec(retourL) }), { id: "tech1" }).filter((e) => /↩ Argent rendu — /.test(e.titre));
  test("★ rendu d'une somme remise HORS chantier → le gérant de la boutique qui a payé + les administrateurs ; le texte nomme la somme (« Carburant — groupe »)",
    e3.length === 1 && memes(e3[0].destinataires, ["gerantD", "timo", "adminR"]) && /Carburant — groupe/.test(e3[0].texte));
}

titre("🏗 Un versement du client règle un achat pour son chantier : le gérant informé (11/10/2026, « F tout seul »)");
{
  const venteDevis = { id: "vD", numero: "BMID-2026-0050", date: "2026-10-01", boutique: "DEMAKPOE", caisse: "TERRAIN", paiement: "Crédit (dette)", articles: [{ produit_id: "p1", article: "Panneau", qte: 4, pu: 50000, au_chantier: true }] };
  const achat = { id: "ac1", numero: "BMID-ACH-2026-0001", date: "2026-10-03", heure: "09:00", boutique: "DEMAKPOE", lignes: [{ produit_id: "p1", article: "Panneau", qte: 4, pu: 50000 }], remise: 0, par: "GERANT D" };
  const chantier = { id: "c9", nom: "MENSAH", vente_id: "vD", stock_au_chantier: true, statut: "en_cours", achats_chantier: [achat] };
  const dette0 = { id: "dD", vente_id: "vD", boutique: "TERRAIN", montant: 220000, paye: 120000, paiements: [{ id: "q1", date: "2026-10-01", montant: 120000 }] };
  const avant = avec(base(), { ventes: [venteDevis], clients_installes: [chantier], dettes: [dette0] });
  const verse = (montant) => avec(avant, { dettes: [{ ...dette0, paye: 120000 + montant, paiements: [...dette0.paiements, { id: "q2", date: "2026-10-05", montant }] }] });
  const e1 = seul(envoisDe(avant, verse(50000), { id: "vendD1" }), "achat_chantier:");
  test("★ un versement qui règle EN PARTIE l'achat en attente (200 000 achetés, 120 000 → 170 000 payés) → le GÉRANT de la boutique de l'achat seul, « réglé en partie », reste 30 000",
    e1.length === 1 && memes(e1[0].destinataires, ["gerantD"]) && /réglé en partie/.test(e1[0].titre) && /30\s000 F/.test(e1[0].texte) && e1[0].ecran === "ventes");
  const e2 = seul(envoisDe(avant, verse(100000), { id: "vendD1" }), "achat_chantier:");
  test("★ un versement qui le règle EN ENTIER → « réglé », sans reste", e2.length === 1 && /: réglé$/.test(e2[0].titre) && !/reste/.test(e2[0].texte));
  const dejaCouvert = avec(avant, { dettes: [{ ...dette0, paye: 200000 }] });
  test("rien quand l'achat était déjà couvert, ni pour un chantier sans achat, ni sans versement",
    seul(envoisDe(dejaCouvert, avec(dejaCouvert, { dettes: [{ ...dette0, paye: 210000 }] }), { id: "vendD1" }), "achat_chantier:").length === 0
    && seul(envoisDe(avec(avant, { clients_installes: [{ ...chantier, achats_chantier: [] }] }), avec(verse(50000), { clients_installes: [{ ...chantier, achats_chantier: [] }] }), { id: "vendD1" }), "achat_chantier:").length === 0
    && seul(envoisDe(avant, avant, { id: "vendD1" }), "achat_chantier:").length === 0);
}

// ---- 🔔 UNE NOTIFICATION MÈNE À SA SOURCE (Timo, 16/10/2026, « les deux, lance ») ----
// « a » : un écran que le rôle n'a pas se replie sur le plus proche ;
// « b » : chaque notification emporte SA chose (boutique, ligne, conversation).
titre("🔔 Une notification mène à sa source");
{
  test("★ « a » : le vendeur sur « Stock au seuil » (📦 Stocks qu'il n'a pas) arrive dans 🚚 Ravitaillement ; l'administrateur sur une tâche (✅ Mes tâches qu'il n'a pas) dans 👑 Mon équipe ; un écran sans repli → rien",
    C.ecranPour(["ventes", "ravitaillement", "caisse"], "stocks") === "ravitaillement" && C.ecranPour(["dashboard", "equipe"], "taches") === "equipe"
    && C.ecranPour(["ventes", "stocks"], "stocks") === "stocks" && C.ecranPour(["ventes"], "stocks") === null && C.ecranPour(["ventes"], "salaires") === null
    && C.ecranPour(["ventes"], "argent_recu", ["argent_recu"]) === "argent_recu" && C.ecranPour(["ventes"], "") === null);
  test("★ la cible reste petite et sans secret : quatre champs, des textes de 80 caractères au plus ; vide → rien",
    JSON.stringify(C.nettoyerCible({ boutique: "BMI DEMAKPOE", ligne: 12, conv: "user:u1", membre: "m", pwd: "secret", autre: "x" })) === JSON.stringify({ boutique: "BMI DEMAKPOE", ligne: "12", conv: "user:u1", membre: "m" })
    && C.nettoyerCible({ ligne: "x".repeat(200) }).ligne.length === 80 && C.nettoyerCible({}) === null && C.nettoyerCible(null) === null && C.nettoyerCible({ ligne: "" }) === null);
  test("★ un téléphone partagé : une cible écrite pour QUELQU'UN D'AUTRE ne mène nulle part (seul l'onglet reste) ; pour moi, ou sans destinataire, elle sert",
    C.ciblePourMoi({ ligne: "d1" }, "kossi", "angele") === null && C.ciblePourMoi({ ligne: "d1" }, "angele", "angele")?.ligne === "d1" && C.ciblePourMoi({ ligne: "d1" }, "", "angele")?.ligne === "d1");
  const adr = C.adresseDeCible("stocks", { boutique: "BMI DEMAKPOE", ligne: "t1" }, "angele");
  const relu = C.lireAdresseCible(adr.slice(adr.indexOf("?")));
  test("★ application FERMÉE : l'adresse d'ouverture porte l'écran, la cible et la personne, et se relit à l'identique ; une adresse sans écran n'est pas une notification (le lien de signature du PV n'est pas touché)",
    relu?.ecran === "stocks" && relu.cible.boutique === "BMI DEMAKPOE" && relu.cible.ligne === "t1" && relu.pour === "angele"
    && C.lireAdresseCible("?pv=abc") === null && C.lireAdresseCible("?ecran=caisse&cible=%7Bcass%C3%A9")?.cible === null);
  test("★ la conversation d'un message : un message direct → celle avec son auteur ; le support → le fil du client ; un groupe → le groupe",
    C.convDeMessage({ de_id: "u1", a_id: "u2" }) === "user:u1" && C.convDeMessage({ canal: "support", client_id: "c1", de_id: "x" }) === "client:c1"
    && C.convDeMessage({ canal: "groupe", groupe_id: "g1" }) === "groupe:g1" && JSON.stringify(C.lireConv("groupe:g1")) === JSON.stringify({ type: "groupe", id: "g1" }) && C.lireConv("autre") === null);
  test("★ la boutique visée : l'administrateur (aucune boutique) y va ; un employé rattaché n'est JAMAIS déplacé hors de SA boutique",
    C.boutiqueDeLaCible({ boutique: "APESSITO" }, { role: "admin" }) === "APESSITO" && C.boutiqueDeLaCible({ boutique: "APESSITO" }, { role: "gerant", boutique: "APESSITO" }) === "APESSITO"
    && C.boutiqueDeLaCible({ boutique: "APESSITO" }, { role: "gerant", boutique: "DEMAKPOE" }) === "" && C.boutiqueDeLaCible({}, { role: "admin" }) === "");
  test("★★ CHAQUE notification produite par ce banc porte sa cible (aucune n'ouvre plus seulement l'onglet)",
    tousLesEnvois.length > 20 && tousLesEnvois.every((e) => e.cible && Object.keys(e.cible).length > 0), tousLesEnvois.filter((e) => !e.cible).map((e) => e.tag).join(", "));
  const nj = readFileSync("src/lib/notifications.js", "utf8");
  test("★★ dans lib/notifications.js, chaque notification (ecran: …) dit ce qu'elle ouvre (cible: …)",
    (nj.match(/ecran: (?:"|vers \?)/g) || []).length === (nj.match(/cible: \{/g) || []).length && (nj.match(/ecran: (?:"|vers \?)/g) || []).length >= 19);
  test("★ la tournée du matin : la caisse non clôturée vise sa boutique, la dette en retard sa boutique et sa ligne, le devis à relancer sa ligne ; fabriquerEnvoi la garde",
    /cible: \{ boutique: b\.nom \}/.test(readFileSync("src/lib/rappels.js", "utf8")) && /cible: \{ boutique, ligne: liste\[0\]\?\.id \}/.test(readFileSync("src/lib/rappels.js", "utf8"))
    && /cible: \{ ligne: d\.id \}/.test(readFileSync("src/lib/rappels.js", "utf8"))
    && JSON.stringify(R.fabriquerEnvoi({ destinataires: ["a"], titre: "t", texte: "x", ecran: "caisse", cible: { boutique: "B" } }).cible) === JSON.stringify({ boutique: "B" })
    && !("cible" in R.fabriquerEnvoi({ destinataires: ["a"], titre: "t", texte: "x", ecran: "caisse" })));
  const pushSrv = readFileSync("api/_push.js", "utf8"), swC = readFileSync("public/push-sw.js", "utf8"), appC = readFileSync("src/App.jsx", "utf8");
  test("★ le serveur envoie la cible ET la personne visée, une notification par destinataire ; le service worker les fait suivre (message et adresse)",
    /cible: nettoyerCible\(e\.cible\),/.test(pushSrv) && /cible: nettoyerCible\(e\.cible\), pour: id \}\);/.test(pushSrv)
    && /data: \{ ecran: d\.ecran \|\| "", cible: d\.cible \|\| null, pour: d\.pour \|\| "" \}/.test(swC) && /postMessage\(\{ type: "ouvrir-ecran", ecran, cible, pour \}\)/.test(swC) && /p\.set\("cible", JSON\.stringify\(cible\)\)/.test(swC));
  test("★ l'application lit l'adresse UNE fois et la NETTOIE, garde la demande jusqu'à la connexion, ne suit une cible que pour SON destinataire, et passe la cible aux écrans",
    /const c = lireAdresseCible\(window\.location\.search\);\n\s*if \(c\) \{ try \{ window\.history\.replaceState/.test(appC)
    && /if \(cibleEnAttente\) \{ ouvrirDepuisNotification\(cibleEnAttente\); setCibleEnAttente\(null\); \}/.test(appC)
    && /const mienne = ciblePourMoi\(c, pour, profile\.id\);/.test(appC) && /return allerALaLigne\(cible\.ligne\);/.test(appC)
    && ["Ventes", "CommandesRecues", "Depenses", "Dettes", "Caisse", "Stocks", "MonEquipe", "Messagerie", "Whatsapp"].every((m) => new RegExp(`<M\\.${m} db=\\{db\\} save=\\{save\\} profile=\\{profile\\} cible=\\{cible\\}`).test(appC)));
  const lireE = (f) => readFileSync(f, "utf8");
  test("★ chaque écran fait SA part : la boutique (📦 🔒 📋 📤 💰 🧾, sa mémoire), la conversation (💬 dans MES listes, 📲 jamais une grisée), les tâches d'un membre DE MON équipe",
    /useCibleBoutique\(cible, "stocks", setBqSel, profile\);/.test(lireE("src/screens/Stocks.jsx"))
    && /useCibleBoutique\(cible, "caisse", setBq, profile, "caisse", \(\) => setResume\(false\)\);/.test(lireE("src/screens/Caisse.jsx"))
    && /useCibleBoutique\(cible, "dettes", setBq, profile\);/.test(lireE("src/screens/Dettes.jsx"))
    && /useCibleBoutique\(cible, "depenses", setBq, profile\);/.test(lireE("src/screens/Depenses.jsx"))
    && /useCibleBoutique\(cible, "commandes", setBq, profile, "commandes-recues"\);/.test(lireE("src/screens/Commandes.jsx"))
    && /useCibleBoutique\(cible, "ventes", setBq, profile, "ventes", \(\) => \{ setOngletVentes\("vendre"\); setVueListe\("achats"\); \}\);/.test(lireE("src/screens/Ventes.jsx"))
    && /const permise = sectionsBrutes\.some/.test(lireE("src/screens/Messagerie.jsx")) && /if \(conv && !conv\.verrouillee\) ouvrir\(conv\);/.test(lireE("src/screens/Whatsapp.jsx"))
    && /if \(c\.membre && equipe\.some\(\(u\) => u\.id === c\.membre\)\) setMembreTaches\(c\.membre\);/.test(lireE("src/screens/MonEquipe.jsx")));
  test("★ les lignes visées existent à l'écran (data-ligne) : transferts et demandes, demandes des boutiques, « À réapprovisionner », clôtures dépassées, dettes, commandes, devis, tâches, primes, devis du client, argent rendu, achats chantier",
    /<(div|tr) key=\{t\.id\} data-ligne=\{t\.id\}/.test(lireE("src/screens/Ravitaillement.jsx")) && /<(div|tr) key=\{d\.id\} data-ligne=\{d\.id\}/.test(lireE("src/screens/Ravitaillement.jsx")) /* RETOURNÉ le 18/11/2026 : une ligne de tableau (ordinateur) et une carte (téléphone) */
    && /data-ligne=\{dm\.d\.id\}/.test(lireE("src/screens/Stocks.jsx")) && /data-ligne=\{LIGNE_A_REAPPROVISIONNER\}/.test(lireE("src/screens/Stocks.jsx"))
    && /data-ligne=\{LIGNE_CLOTURES_DEPASSEES\}/.test(lireE("src/screens/Caisse.jsx")) && /data-ligne=\{cle\(x\)\}/.test(lireE("src/components/ListeCarnet.jsx")) && /<ListeCarnet /.test(lireE("src/screens/Dettes.jsx")) /* RETOURNÉ 18/11/2026 : la ligne porte data-ligne dans ListeCarnet */
    && (/data-commande-attente/.test(lireE("src/screens/Commandes.jsx")) && /<ListeCarnet\b/.test(lireE("src/screens/Commandes.jsx")) /* RETOURNÉ 19/11/2026 : la ligne des commandes porte data-ligne dans ListeCarnet */) && /<ListeCarnet\b/.test(lireE("src/screens/TousLesDevis.jsx")) && /onBasculer=\{ouvrirDevis\}/.test(lireE("src/screens/TousLesDevis.jsx")) /* RETOURNÉ 19/11/2026 : la ligne des devis porte data-ligne dans ListeCarnet */
    && /data-ligne=\{t\.id\}/.test(lireE("src/screens/MesTaches.jsx")) && /data-ligne=\{t\.id\}/.test(lireE("src/screens/MonEquipe.jsx"))
    && // RETOURNÉ le 18/11/2026 (façon carnet) : 3 = demande (tableau + carte téléphone) + historique ; un seul des deux premiers est visible à la fois.
    (lireE("src/screens/PrimesRemises.jsx").match(/data-ligne=\{`\$\{c\.id\}:\$\{e\.user_id\}`\}/g) || []).length === 3
    && /data-ligne=\{d\.id\}/.test(lireE("src/screens/EspaceClient.jsx")) && /data-ligne=\{x\.retour\.id\}/.test(lireE("src/components/ArgentChantier.jsx")) && /data-ligne=\{r\.id\}/.test(lireE("src/components/ArgentChantier.jsx"))
    && /data-ligne=\{a\.id\}/.test(lireE("src/components/AchatsChantier.jsx")));
  test("★ le serveur aussi : 📲 la conversation du client qui écrit, 🔧 le chantier du solde de pose, 🔧 la tâche d'entretien",
    /cible: \{ conv: cle \}/.test(lireE("api/whatsapp-entrant.js")) && /cible: \{ ligne: r\.chantier\?\.id \}/.test(lireE("api/rappels-du-matin.js"))
    && /notificationTache\(\{ pour: r\.pour, chantier: r\.chantier, tache \}\)/.test(lireE("api/rappels-du-matin.js")) && /cible: \{ ligne: tache\?\.id \|\| "", membre: pour\.id \}/.test(lireE("src/lib/rappelEntretien.js")));
}

// ---- 📍 UN MESSAGE AUTOMATIQUE MÈNE OÙ L'ON AGIT (Timo, 03/11/2026, « a+b ») ----
// « ⏳ Dépense à valider » ouvrait 💬 Messages : le DG devait changer
// d'onglet, de boutique, et chercher la ligne. Le message porte `vers`.
titre("📍 Un message automatique mène où l'on agit");
{
  const V = await import("../src/lib/versements.js");
  const db0 = { users: [{ id: "dg", nom: "TIMO", role: "admin", admin_principal: true, actif: true }, { id: "gD", nom: "ANGELE", role: "gerant", boutique: "BMI DEMAKPOE", actif: true }, { id: "cpt", nom: "AMA", role: "comptable", actif: true }], boutiques: [{ nom: "BMI DEMAKPOE" }], messages: [] };
  const avecVers = { id: "m1", de_id: "gD", de_nom: "ANGELE", a_id: "dg", texte: "⏳ Dépense à valider : 57 000 F", vers: C.versEcran("depenses", "BMI DEMAKPOE", "dep9") };
  const e1 = N.envoiPourMessage(db0, avecVers);
  test("★ la dépense à valider : la notification ouvre 📤 Dépenses, sur BMI DEMAKPOE et la ligne de la dépense — la conversation reste en repli",
    e1?.ecran === "depenses" && e1?.cible?.boutique === "BMI DEMAKPOE" && e1?.cible?.ligne === "dep9" && e1?.cible?.conv === "user:gD");
  const e2 = N.envoiPourMessage(db0, { id: "m2", de_id: "gD", de_nom: "ANGELE", a_id: "dg", texte: "Bonjour" });
  test("★ un message TAPÉ par une personne (sans `vers`) ouvre toujours sa conversation, comme avant",
    e2?.ecran === "messages" && e2?.cible?.conv === "user:gD" && !e2?.cible?.ligne);
  test("★ l'écran où l'on agit n'est pas un onglet de la personne : un MESSAGE retombe sur 💬 Messages ; une notification qui n'est pas un message ne retombe sur rien",
    C.ecranOuConversation(["messages", "ventes"], "depenses", { conv: "user:gD" }) === "messages"
    && C.ecranOuConversation(["messages", "depenses"], "depenses", { conv: "user:gD" }) === "depenses"
    && C.ecranOuConversation(["messages"], "depenses", { ligne: "x" }) === null
    && C.ecranOuConversation(["ventes", "ravitaillement"], "stocks", {}) === "ravitaillement");
  test("★ `vers` reste petit : un écran et deux textes courts, jamais autre chose (un champ inconnu est jeté)",
    JSON.stringify(C.versDuMessage({ vers: { ecran: "caisse", boutique: "B", ligne: "l", pwd: "x" } })) === JSON.stringify({ ecran: "caisse", cible: { boutique: "B", ligne: "l" } })
    && C.versDuMessage({}) === null && C.versDuMessage({ vers: {} }) === null && C.versEcran("") === null);
  const sortieDG = { id: "v1", montant: 100000, boutique: "BMI DEMAKPOE", versement: { destination: V.DEST_DG } };
  const sortieCpt = { id: "v2", montant: 100000, boutique: "BMI DEMAKPOE", versement: { destination: V.DEST_COMPTABLE } };
  const mDG = V.messagesVersement(db0, { id: "gD", nom: "ANGELE" }, sortieDG);
  const mCpt = V.messagesVersement(db0, { id: "gD", nom: "ANGELE" }, sortieCpt);
  test("★ le versement à valider : le DG arrive dans 🔒 Caisse sur sa boutique et sa ligne, le comptable dans 🧾 Chez le comptable",
    mDG.length === 1 && mDG[0].vers?.ecran === "caisse" && mDG[0].vers?.boutique === "BMI DEMAKPOE" && mDG[0].vers?.ligne === "v1"
    && mCpt.length === 1 && mCpt[0].vers?.ecran === "chez_comptable");
  const src = (f) => readFileSync(f, "utf8");
  const sites = [
    ["src/lib/validationDepenses.js", /versEcran\("depenses", boutique, depense\.id\)/, "⏳ Dépense à valider"],
    ["src/lib/validationDepenses.js", /versEcran\("depenses", dep\.boutique, dep\.id\), texte: `✅ Dépense validée/, "✅ Dépense validée"],
    ["src/lib/validationDepenses.js", /versEcran\("depenses", dep\.boutique, dep\.id\), texte: `✖ Dépense REJETÉE/, "✖ Dépense rejetée"],
    ["src/lib/validationDepenses.js", /versEcran\("salaire"\), texte: `💵 Avance remboursée/, "💵 Avance remboursée"],
    ["src/lib/versements.js", /versEcran\("caisse", dep\.boutique, dep\.id\), texte \}/, "✖ Versement rejeté"],
    ["src/lib/calculs.js", /versEcran\(ongletDetail === "💰 Primes reçues" \? "primes_recues" : "commission"\)/, "💰 Prime d'installation payée"],
    ["src/lib/calculs.js", /destination === "Chez le comptable" \? versEcran\("chez_comptable"\) : versEcran\("caisse", destination\)/, "💰 Sortie de caisse signalée"],
    ["src/lib/calculs.js", /client_id: app\.parrain_user_id, vers: versEcran\("espace_client"\)/, "🎉 Commission de parrainage"],
    ["src/lib/modifDevis.js", /a_id: client\.id, devis_id: devis\.id, vers: versEcran\("espace_client", "", devis\.id\)/, "✏️ BMI demande de modifier (client)"],
    ["src/screens/EspaceClient.jsx", /vers: versEcran\("tous_devis", "", d\.id\), texte: `❌ DEVIS REJETÉ/, "❌ Devis rejeté"],
    ["src/screens/EspaceClient.jsx", /vers: versEcran\("tous_devis", "", d\.id\), texte: `✏️ MODIFICATION DEMANDÉE/, "✏️ Modification demandée"],
    ["src/lib/comptesClients.js", /a_id: admin\.id, vers: versEcran\("users", "", user\.id\)/, "🙋 Nouveau client"],
    ["src/screens/dimensionnement/Brouillons.jsx", /vers: versEcran\("dimensionnement", "", b\.id\),\n\s*texte: `📨/, "📨 Brouillon confié"],
    ["src/screens/dimensionnement/Brouillons.jsx", /vers: versEcran\("dimensionnement", "", b\.id\),\n\s*texte: `🤝/, "🤝 Taux fixé"],
    ["src/screens/dimensionnement/Partages.jsx", /vers: versEcran\("dimensionnement", "", brouillon\.id\)/, "📝 Brouillon préparé pour vous"],
    ["src/screens/ClientsInstalles.jsx", /vers: versEcran\("parc", "", c\.id\), texte \}/, "📅 Affecté à une installation"],
    ["src/screens/ClientsInstalles.jsx", /vers: versEcran\("primes_remises"\),\n\s*texte: `↩ La demande de prime/, "↩ Demande de prime annulée"],
    ["src/screens/Outillage.jsx", /vers: versEcran\("outillage"\), texte: `🧰 Vous répondez/, "🧰 Outil sorti à votre nom"],
    ["src/screens/Outillage.jsx", /vers: versEcran\("outillage"\), texte: texteResp/, "🧰 Outil déclaré perdu"],
    ["src/screens/Outillage.jsx", /vers: versEcran\("salaire"\), texte: `💵/, "💵 Retenue pour un outil perdu"],
  ];
  const manquants = sites.filter(([f, re]) => !re.test(src(f))).map(([, , nom]) => nom);
  test(`★ chaque message automatique porte SA destination (${sites.length} messages relus)${manquants.length ? ` — manque : ${manquants.join(", ")}` : ""}`, manquants.length === 0);
  test("★ les trois de 👑 Mon équipe (commission payée, d'équipe payée, règlement annulé) mènent à 💵 Ma commission ; les trois réponses du client sur un devis corrigé, à 📋 Tous les devis",
    (src("src/screens/MonEquipe.jsx").match(/vers: versEcran\("commission"\)/g) || []).length === 3
    && (src("src/lib/modifDevis.js").match(/vers: versEcran\("tous_devis", "", devis\.id\)/g) || []).length === 3);
  test("★ App.jsx passe par la règle (jamais `ecranPour` seul), et 📐 Dimensionnement ouvre 📝 Mes brouillons sur une notification ; les brouillons et les deux cadres « à valider par le DG » portent leur ligne",
    /ecranOuConversation\(permis, ecran, c\)/.test(src("src/App.jsx")) && !/ecranPour\(permis/.test(src("src/App.jsx"))
    && /useCible\(cible, "dimensionnement", \(\) => setMode\("brouillons"\)\)/.test(src("src/screens/dimensionnement/index.jsx")) && /<M\.Dimensionnement db=\{db\} profile=\{profile\} save=\{save\} cible=\{cible\}/.test(src("src/App.jsx"))
    && (src("src/screens/dimensionnement/Brouillons.jsx").match(/data-ligne=\{b\.id\}/g) || []).length === 2
    && /aValiderDG\.map\(\(d\) => \(\n\s*<tr key=\{d\.id\} data-ligne=\{d\.id\}/.test(src("src/screens/Depenses.jsx")) /* 18/11/2026 : en tableau */
    && /aValiderDG\.map\(\(d\) => \(\n\s*<div key=\{d\.id\} data-ligne=\{d\.id\}/.test(src("src/screens/Caisse.jsx")));
}

titre("🔒 Un compte CLIENT ne notifie que ce qu'il a le droit de notifier (16/11/2026)");
{
  const NC = await import(pathToFileURL("src/lib/notifClient.js").href);
  const Serveur = await import(pathToFileURL("api/notifier.js").href);
  const client = { id: "cli1", nom: "KOFFI", role: "client", actif: true };
  const fichesBase = [
    { id: "timo", data: { id: "timo", nom: "TIMO", role: "admin", actif: true } },
    { id: "com1", data: { id: "com1", nom: "COM1", role: "commercial", actif: true } },
    { id: "cli2", data: { id: "cli2", nom: "AMA", role: "client", actif: true } },
    { id: "parti", data: { id: "parti", nom: "PARTI", role: "vendeur", actif: false } },
  ];
  // Un faux serveur de base : il ne rend que les fiches demandées.
  let demandes = null;
  const admin = { from: () => ({ select: () => ({ in: async (_c, ids) => { demandes = ids; return { data: fichesBase.filter((l) => ids.includes(l.id)), error: null }; } }) }) };
  const borner = (envois, compte = client) => Serveur.bornerPourUnClient(admin, envois, compte);

  const message = { destinataires: ["timo", "com1"], titre: "💬 KOFFI", texte: "J'ai une question", ecran: "messages", tag: "message:m1", cible: null };
  const r1 = await borner([message]);
  test("★ le client écrit dans 💬 Messages : la notification part au personnel, comme avant",
    r1.length === 1 && memes(r1[0].destinataires, ["timo", "com1"]) && r1[0].titre === "💬 KOFFI" && r1[0].texte === "J'ai une question" && r1[0].ecran === "messages");
  const r2 = await borner([{ ...message, titre: "⚠ BMI TOGO : votre compte est bloqué, tapez votre mot de passe" }]);
  test("★ un titre fabriqué est REFAIT par le serveur avec le vrai nom du compte", r2.length === 1 && r2[0].titre === "💬 KOFFI");
  const r3 = await borner([{ ...message, destinataires: ["cli2", "timo", "parti", "inconnu"] }]);
  test("★ jamais vers un autre client, un compte désactivé ou un inconnu : le personnel actif seulement — et c'est la BASE qui le dit",
    r3.length === 1 && memes(r3[0].destinataires, ["timo"]) && memes(demandes, ["cli2", "timo", "parti", "inconnu"]));
  const r4 = await borner([{ ...message, destinataires: ["cli2"] }]);
  test("★ un envoi qui ne vise que d'autres clients ne part pas du tout", r4.length === 0);
  const r5 = await borner([
    { ...message, tag: "remise_tiroir:x", titre: "💵 Dotation de caisse", ecran: "caisse" },
    { ...message, tag: "transfert_stock:y" }, { ...message, tag: "" },
  ]);
  test("★ toute autre sorte d'envoi (dotation, transfert, sans étiquette) est refusée à un client", r5.length === 0);
  const r6 = await borner([{ ...message, tag: "commande:c1", titre: "n'importe quoi", ecran: "parametres" }]);
  test("★ il valide un devis : la commande à préparer part, titre et écran refaits",
    r6.length === 1 && r6[0].titre === "🛒 Commande à valider — KOFFI" && r6[0].ecran === "commandes");
  const r7 = await borner([{ ...message, ecran: "tous_devis" }, { ...message, ecran: "salaires" }]);
  test("un écran prévu reste (📋 Tous les devis), un autre retombe sur 💬 Messages", r7.length === 2 && r7[0].ecran === "tous_devis" && r7[1].ecran === "messages");
  const r8 = await borner([message], { ...client, formation: true });
  test("un client de formation garde sa marque 🎓", r8.length === 1 && r8[0].titre === "🎓 💬 KOFFI");
  test("la règle ne s'applique qu'à un compte client (un employé n'y passe pas)", NC.envoiPermisAuClient(message, { id: "timo", role: "admin" }, new Map()) === null && !NC.estCompteClient({ role: "vendeur" }));
  // La vraie chaîne : ce que l'application fabrique pour un message du client passe tel quel.
  const avant = base();
  const fiche = { id: "ci9", user_id: "cli1", commercial: "COM1", equipe: [{ user_id: "tech1", nom: "TECH1" }] };
  const avantC = avec(avant, { clients_installes: [fiche] });
  const m = { id: "m77", de_id: "cli1", de_nom: "CLIENT1", canal: "support", client_id: "cli1", texte: "Bonjour" };
  const fabrique = N.envoisDepuisSave(avantC, avec(avantC, { messages: [m] }), { id: "cli1" });
  const fichesReelles = new Map(avant.users.map((u) => [u.id, u]));
  const passe = NC.envoisPermisAuClient(fabrique, avant.users.find((u) => u.id === "cli1"), fichesReelles);
  test("★ la vraie notification d'un message de client (fabriquée par l'application) passe la règle sans rien perdre",
    fabrique.length === 1 && passe.length === 1 && memes(passe[0].destinataires, ["timo", "adminR", "tech1", "com1"]) && passe[0].titre === "💬 CLIENT1" && passe[0].tag === "message:m77" && passe[0].texte === "Bonjour");
  const src = (f) => readFileSync(f, "utf8");
  const srv = src("api/notifier.js");
  test("★ le serveur applique la règle à tout compte client, APRÈS avoir relu sa fiche, et lit la règle (jamais une copie)",
    /if \(estCompteClient\(compte\)\) sansMoi = await bornerPourUnClient\(admin, sansMoi, compte\);/.test(srv)
    && /from "\.\.\/src\/lib\/notifClient\.js"/.test(srv) && !/^import /m.test(src("src/lib/notifClient.js")));
}

titre("Une demande de crédit BMI prévient les administrateurs (21/12/2026)");
{
  const demande = { id: "cr1", date_demande: "2026-12-21", montant_demande: 150000, motif: "frais de scolarité", mode: "salaire", mensualites: 5, statut: "en_attente", remboursements: [], echeances: [] };
  const avant = base();
  const apresDemande = avec(avant, { users: users.map((u) => (u.id === "vendD1" ? { ...u, credits: [demande] } : u)) });
  const l = seul(envoisDe(avant, apresDemande, { id: "vendD1" }), "credit:");
  test("★★ une demande de crédit prévient LES administrateurs de l'espace réel (TIMO, ADMIN R), jamais l'auteur, jamais l'administrateur de formation, jamais un collègue",
    l.length === 1 && memes(l[0].destinataires, ["timo", "adminR"]) && l[0].ecran === "users" && l[0].cible && l[0].cible.ligne === "cr1");
  test("★ le message dit qui, combien, pourquoi et comment, et où décider",
    /VEND D1/.test(l[0].titre) && /150.000 F/.test(l[0].texte.replace(/[\u202f\u00a0]/g, " ")) && /frais de scolarité/.test(l[0].texte) && /retenue sur salaire en 5 mois/.test(l[0].texte) && /Crédits BMI/.test(l[0].texte));
  const apresApprouve = avec(apresDemande, { users: apresDemande.users.map((u) => (u.id === "vendD1" ? { ...u, credits: [{ ...demande, statut: "approuve", montant_accorde: 150000 }] } : u)) });
  test("★ une demande déjà connue (approuvée, refusée, remboursée) ne prévient plus personne ; une demande qui reste en attente non plus",
    seul(envoisDe(apresDemande, apresApprouve, { id: "timo" }), "credit:").filter((e) => e.tag === "credit:cr1").length === 0 /* RETOURNÉ le 21/12/2026 : l'approbation prévient maintenant l'EMPLOYÉ (tag credit:…:approuve), jamais les administrateurs */ && seul(envoisDe(apresDemande, apresDemande, { id: "timo" }), "credit:").length === 0);
  const apresF = avec(avant, { users: users.map((u) => (u.id === "vendF" ? { ...u, credits: [{ ...demande, id: "crF" }] } : u)) });
  const lF = seul(envoisDe(avant, apresF, { id: "vendF" }), "credit:");
  test("★ le MUR : la demande d'un compte de FORMATION ne prévient que l'administrateur de formation ET le principal (qui voit les deux espaces), marquée 🎓", lF.length === 1 && memes(lF[0].destinataires, ["timo", "adminF"]) && /^🎓/.test(lF[0].titre));
  test("★ un crédit d'avant l'application (déjà approuvé) saisi par l'administrateur ne déclenche aucune alerte",
    seul(envoisDe(avant, avec(avant, { users: users.map((u) => (u.id === "vendD1" ? { ...u, credits: [{ ...demande, id: "crA", statut: "approuve", anterieur: true }] } : u)) }), { id: "timo" }), "credit:").length === 0);
}

titre("La décision sur une demande de crédit prévient l'employé (21/12/2026)");
{
  const demande = { id: "cr2", date_demande: "2026-12-21", montant_demande: 150000, motif: "scolarité", mode: "salaire", mensualites: 5, statut: "en_attente", remboursements: [], echeances: [] };
  const attente = avec(base(), { users: users.map((u) => (u.id === "vendD1" ? { ...u, credits: [demande] } : u)) });
  const decide = (c) => avec(attente, { users: attente.users.map((u) => (u.id === "vendD1" ? { ...u, credits: [c] } : u)) });
  const ok1 = seul(envoisDe(attente, decide({ ...demande, statut: "approuve", montant_accorde: 120000, echeances: [{ mois: "2027-01", montant: 24000, paye: false }], decide_par: "TIMO" }), { id: "timo" }), "credit:");
  test("★★ un crédit APPROUVÉ prévient l'employé et lui seul : le montant ACCORDÉ (pas celui demandé), qui l'a accordé, la retenue, et où lire le détail ; il mène à sa ligne",
    ok1.length === 1 && memes(ok1[0].destinataires, ["vendD1"]) && /accordé/.test(ok1[0].titre) && /120.000 F/.test(ok1[0].texte.replace(/[\u202f\u00a0]/g, " ")) && /TIMO/.test(ok1[0].texte) && /en 5 mois/.test(ok1[0].texte)
    && ok1[0].ecran === "salaire" && ok1[0].cible && ok1[0].cible.ligne === "cr2" && /approuve$/.test(ok1[0].tag));
  const ko1 = seul(envoisDe(attente, decide({ ...demande, statut: "refuse", commentaire: "budget épuisé", decide_par: "TIMO" }), { id: "timo" }), "credit:");
  test("★★ un crédit REFUSÉ prévient l'employé avec le motif donné par l'administrateur", ko1.length === 1 && memes(ko1[0].destinataires, ["vendD1"]) && /refus/.test(ko1[0].titre) && /budget épuisé/.test(ko1[0].texte) && /refuse$/.test(ko1[0].tag));
  const approuve = decide({ ...demande, statut: "approuve", montant_accorde: 120000 });
  test("★ seul le PASSAGE d'« en attente » à une décision prévient : un remboursement, une retouche d'un crédit déjà approuvé, ou une demande qui reste en attente ne disent rien",
    seul(envoisDe(approuve, avec(approuve, { users: approuve.users.map((u) => (u.id === "vendD1" ? { ...u, credits: [{ ...u.credits[0], remboursements: [{ montant: 24000 }] }] } : u)) }), { id: "timo" }), "credit:").length === 0
    && seul(envoisDe(attente, attente, { id: "timo" }), "credit:").length === 0);
  test("★ l'administrateur n'est jamais prévenu de sa propre décision (et l'employé qui annulerait lui-même sa demande n'a rien à lire) ; un compte de formation garde le sceau 🎓",
    envoisDe(attente, decide({ ...demande, statut: "approuve", montant_accorde: 1 }), { id: "vendD1" }).filter((e) => e.tag.startsWith("credit:")).length === 0
    && (() => { const f = avec(base(), { users: users.map((u) => (u.id === "vendF" ? { ...u, credits: [{ ...demande, id: "crF2" }] } : u)) }); const g = avec(f, { users: f.users.map((u) => (u.id === "vendF" ? { ...u, credits: [{ ...u.credits[0], statut: "refuse" }] } : u)) }); const l = seul(envoisDe(f, g, { id: "timo" }), "credit:"); return l.length === 1 && /^🎓/.test(l[0].titre) && memes(l[0].destinataires, ["vendF"]); })());
}

console.log(`\n${ko === 0 ? "✅" : "❌"}  ${ok} vérification(s) passée(s), ${ko} en échec.\n`);
process.exit(ko === 0 ? 0 : 1);
