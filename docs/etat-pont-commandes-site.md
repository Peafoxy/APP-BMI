# Le pont « commande du site → 🧾 Commandes reçues » (noté le 08/12/2026)

**Ce n'est PAS du code de ce dépôt.** Il vit dans la base Supabase, écrit par la
session du site bmitogo.com (autre dépôt, `site-bmitogo`), vers le 07/12/2026.
Timo l'a découvert en demandant si le site pouvait écrire dans les commandes
reçues ; la fonction a été lue en entier le 08/12/2026 (il a collé
`pg_get_functiondef`). Rien n'a été changé dans l'application.

## Ce que ça fait

La fonction `public.creer_commande_en_ligne(p_lignes jsonb, p_client_nom text,
p_client_telephone text, p_client_adresse text)` (SECURITY DEFINER, search_path
= public) est appelée par le site quand un client valide son panier. Elle écrit :

1. une ligne dans `commandes_en_ligne` (la liste du site, vue dans
   bmitogo.com/admin) — comme avant ;
2. **une ligne dans `commandes`** (la liste de l'application) — **nouveau**, dans
   un bloc `begin … exception when others then null; end` : si cette seconde
   écriture échoue, la commande du site aboutit quand même, **sans rien dire**.

## Forme de la ligne posée dans `commandes`

- `id` = `site` + 12 caractères au hasard ; `data.id` identique.
- `client` = nom tapé, `prenom` = "", `tel`, `adresse`.
- `date` (AAAA-MM-JJ), `heure` (HH:MM, **heure UTC du serveur** = Lomé), `cree_le`.
- `statut` = `en_attente`, `boutique` = **`BMI DEMAKPOE` écrit en dur**,
  `paiement` = null, `remise` / `rabais` / `remise_pct` = 0.
- `commercial`, `responsable`, `valide_par`, `vendeur_cible` = null ;
  `suivi_vente` = false ; `origine_devis` = null.
- `articles` = liste de `{ article, qte, pu, produit_id }` — exactement ce que lit
  `screens/Commandes.jsx` (`l.article`, `l.qte`, `l.pu`).
- Deux champs de liaison : **`origine_site: true`** et
  **`commande_en_ligne_id`** (l'identifiant de la ligne de `commandes_en_ligne`).
  La session du site dit qu'un déclencheur `commandes_en_ligne_traitee_trg`
  attend ce champ — **non vérifié ici**.

## Pourquoi un visiteur ne peut quand même rien écrire lui-même

- Contrôlé le 08/12/2026 : `has_table_privilege('anon', …)` répond `false`
  (insérer, modifier, effacer) sur `commandes`, `ventes`, `users`. `demandes_devis`
  est ouverte en insertion (le formulaire de devis du site, voulu).
- `dettes`, `proformas`, `messages` répondent `true` pour le visiteur : ce n'est
  que le DROIT de table. Leurs règles `acces_authentifie_*` (rôle affiché
  « public ») portent `auth.role() = 'authenticated'` dans le dépôt
  (`supabase/archives/durcir_securite.sql`) : elles refusent le visiteur.
  **La condition réellement posée dans la base n'a pas été relue** (requête sur
  `pg_policies` donnée à Timo, résultat pas encore reçu). Retirer ces droits au
  visiteur est possible sans gêner l'application ni le site — proposé, pas fait.
- Le visiteur n'envoie que des numéros d'article et des quantités : noms et prix
  sont relus dans `catalogue_public` ; quantité 1 à 1 000, 50 lignes au plus,
  nom ≤ 120, adresse ≤ 300 caractères.

## Ce qui reste à surveiller (dit à Timo)

1. **Panne silencieuse** : une écriture refusée dans `commandes` ne laisse aucune
   trace. Notre déclencheur `commandes_regles_prix` (securite-53) compare les
   prix au stock de la boutique pour un non-administrateur ; les prix du site
   viennent du catalogue donc devraient passer — **non éprouvé**. Contrôle de
   lecture donné à Timo : `commandes_en_ligne` contre `commandes` où
   `data->>'origine_site' = 'true'` (les deux nombres doivent être égaux).
2. **Anti-spam** : 4 commandes par heure et par numéro de téléphone seulement ;
   un autre numéro à chaque fois contourne. Une limite globale est à demander à
   la session du site.
3. **Aucune notification** : la ligne n'arrive pas par le `save()` de
   l'application, donc `envoisDepuisSave` ne la voit pas. Personne n'est prévenu
   sur son téléphone (à décider avec Timo, comme l'arrivée d'un message WhatsApp
   qui, elle, est notifiée par le serveur).
4. **Boutique en dur** : `BMI DEMAKPOE`. Si elle est renommée, la commande
   arrive dans une boutique qui n'existe plus.
5. **À la validation** (`Commandes.jsx`) : `commercial` est null, donc le
   message dit « Commande de null validée par … » (cosmétique) et la vente n'a
   pas de commercial, donc **pas de commission**. Un essai de bout en bout (une
   petite commande de test, vue, validée) n'a pas encore été fait.
6. **Le mur** : la ligne naît dans le réel (boutique réelle) ; l'espace est posé
   par la base d'après la boutique — non revérifié pour cette insertion.

## Constat du 08/12/2026 (lecture donnée à Timo)

Sur le site : 5 commandes ; dans l'application : 2 lignes `origine_site`.
- 3 commandes d'août (payée, payée, échec_stock) : avant le pont, normal.
- 07/12 22:32, « TIM », 150 F, annulée : pas dans l'application — très
  probablement un essai fait avant le branchement du pont (**non prouvé**).
- 07/12 23:05, « essozimna togo », 12 000 F, annulée : arrivée dans
  l'application — le pont a marché au moins une fois.
- Une des deux lignes `origine_site` de l'application n'est reliée à aucune
  commande du site (essai manuel, ou commande du site supprimée).
**Aucune panne silencieuse prouvée, mais un seul succès réel** : un essai de
bout en bout reste à faire.

## Règle pour la suite

Tout changement de cette fonction, ou de la forme d'une commande, se fait des
DEUX côtés : si l'écran 🧾 Commandes change ce qu'il lit (`articles`, `statut`,
`boutique`…), la fonction du site doit suivre — et le banc de l'application ne
la voit pas. Ne pas retirer `origine_site` ni `commande_en_ligne_id`.
