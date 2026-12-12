// 📑 DUPLIQUER UN DEVIS (Timo, 12/12/2026 : « un autre devis carrément, mais
// avec un numéro différent »). La copie est un NOUVEAU devis : on ne reprend
// que son CONTENU (matériel, besoins, frais, remise, conditions) — jamais son
// identité ni son histoire (numéro, date, statut, signatures, envois,
// relances, modifications, contrat, commande, motif de rejet…). À l'envoi,
// le devis est AJOUTÉ chez le client (jamais « remplacé ») avec un numéro neuf,
// à la date du jour et au nom de celui qui l'envoie.
// ⚠ Liste BLANCHE : un champ nouveau du devis ne passe pas dans la copie sans
// qu'on l'ait voulu (sinon un statut « validé » ou une signature suivrait).
// Aucun import : lisible partout, exercée par le banc.
export const CHAMPS_COPIES = [
  "boutique", "type_devis", "domaine", "besoins", "lignes", "panier",
  "total", "pose_seule", "frais_installation", "pct_installation", "mode_installation",
  "frais_transport", "pct_transport", "mode_transport",
  "remise", "pct_remise", "mode_remise",
  "pct_acompte", "montant_acompte", "delai_installation",
  "nb", "titre_devis", "avec_installation", "apporteur_externe", "complement_technique",
];

export function devisEnCopie(d) {
  const copie = {};
  for (const k of CHAMPS_COPIES) if (d && d[k] !== undefined) copie[k] = d[k];
  return copie;
}

// Le texte du bandeau d'un devis dupliqué (dimensionnement).
export const phraseCopieDevis = (nomClient, totalOrigine) =>
  `📑 Copie du devis de ${nomClient} (${totalOrigine}) — c'est un NOUVEAU devis, avec son propre numéro : l'ancien ne change pas. Modifiez ce qu'il faut puis envoyez-le.`;
