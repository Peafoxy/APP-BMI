-- ============================================================
-- 📑 APPELS D'OFFRES (AO) — LA TABLE ET SES RÈGLES (15/12/2026)
-- ============================================================
--
-- POUR TIMO — CE QUE FAIT CE SCRIPT, EN CLAIR
--
-- L'onglet 📑 AO range ses dossiers dans une table À PART,
-- « appels_offres » : les prix, les marges et les pièces d'un dossier
-- d'appel d'offres ne doivent descendre QUE chez les administrateurs.
-- Rangés sur une fiche ordinaire, ils descendraient sur le téléphone de
-- tout le personnel : l'écran les cacherait, mais ils seraient dedans.
-- Masquer n'est pas protéger.
--
-- Les règles, posées par la BASE elle-même :
--   • seul un ADMINISTRATEUR lit, crée, modifie ou supprime un dossier ;
--   • un compte client n'y touche jamais ; un compte en lecture seule
--     n'écrit pas ;
--   • le mur formation / réel : un dossier porte son espace, et un compte
--     de formation ne voit jamais un vrai dossier (l'administrateur
--     principal voit les deux espaces) ;
--   • l'auteur et l'espace d'un dossier ne changent jamais.
--
-- Le script remet aussi à jour DEUX fonctions pour qu'elles connaissent la
-- nouvelle table : l'écriture groupée (appliquer_lot) et le contrôle des
-- dernières modifications (dernieres_modifs). Sans elles, l'application ne
-- pourrait rien y enregistrer.
--
-- Relancer ce script est sans danger : tout est en « create or replace »
-- ou « if not exists ».
--
-- ⚠⚠ EN CAS DE PROBLÈME, TOUT ANNULER ⚠⚠
-- Copiez le bloc ci-dessous — SANS les tirets de début de ligne. Il retire
-- la table (et les dossiers déjà saisis) ; les deux fonctions gardent le
-- mot « appels_offres » dans leur liste, ce qui ne gêne rien.
--
--   drop trigger if exists appels_offres_regles_trg on public.appels_offres;
--   drop function if exists public.appels_offres_regles();
--   drop table if exists public.appels_offres;
--
-- ============================================================


create table if not exists public.appels_offres (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
create index if not exists appels_offres_updated_at on public.appels_offres (updated_at);

grant select, insert, update, delete on public.appels_offres to authenticated;
grant select, insert, update, delete on public.appels_offres to service_role;
-- ⚠ Supabase accorde AUTOMATIQUEMENT les droits sur toute nouvelle table au
-- visiteur anonyme : il faut les RETIRER nommément (leçon du 19/08/2026).
revoke all on public.appels_offres from anon;

do $$ begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'public' and p.proname = 'horodatage_serveur') then
    drop trigger if exists horodatage_serveur_trg on public.appels_offres;
    create trigger horodatage_serveur_trg
      before insert or update on public.appels_offres
      for each row execute function public.horodatage_serveur();
  else
    raise notice 'horodatage_serveur absent : declencheur non pose sur appels_offres.';
  end if;

  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'public' and p.proname = 'tombstone_sur_suppression') then
    drop trigger if exists tombstone_suppression_trg on public.appels_offres;
    create trigger tombstone_suppression_trg
      after delete on public.appels_offres
      for each row execute function public.tombstone_sur_suppression();
  else
    raise notice 'tombstone_sur_suppression absent : declencheur non pose sur appels_offres.';
  end if;
end $$;

alter table public.appels_offres enable row level security;

do $$
declare
  role_jeton constant text := 'coalesce(auth.jwt() -> ''app_metadata'' ->> ''role'', '''')';
  espace_jeton constant text := 'coalesce(auth.jwt() -> ''app_metadata'' ->> ''espace'', ''reel'')';
  peut_ecrire constant text := 'coalesce((auth.jwt() -> ''app_metadata'' ->> ''ecriture'')::boolean, true)';
begin
  drop policy if exists "appels_offres_admin"      on public.appels_offres;
  drop policy if exists "role_client_interdit"     on public.appels_offres;
  drop policy if exists "espace_cloisonnement"     on public.appels_offres;
  drop policy if exists "role_lecture_seule"       on public.appels_offres;
  drop policy if exists "role_lecture_seule_maj"   on public.appels_offres;
  drop policy if exists "role_lecture_seule_suppr" on public.appels_offres;

  -- LA PORTE : un administrateur, pour tout (lire, créer, modifier, supprimer).
  execute format('create policy "appels_offres_admin" on public.appels_offres '
    'for all to authenticated using (%s = ''admin'') with check (%s = ''admin'');',
    role_jeton, role_jeton);

  execute format('create policy "role_client_interdit" on public.appels_offres '
    'as restrictive for all to authenticated using (%s <> ''client'') '
    'with check (%s <> ''client'');', role_jeton, role_jeton);

  -- LE MUR formation / réel, avec la dérogation ''tous'' du principal.
  execute format('create policy "espace_cloisonnement" on public.appels_offres '
    'as restrictive for all to authenticated '
    'using (%s = ''tous'' or (coalesce((data ->> ''formation'')::boolean, false) = (%s = ''formation''))) '
    'with check (%s = ''tous'' or (coalesce((data ->> ''formation'')::boolean, false) = (%s = ''formation'')));',
    espace_jeton, espace_jeton, espace_jeton, espace_jeton);

  execute format('create policy "role_lecture_seule" on public.appels_offres '
    'as restrictive for insert to authenticated with check (%s);', peut_ecrire);
  execute format('create policy "role_lecture_seule_maj" on public.appels_offres '
    'as restrictive for update to authenticated using (true) with check (%s);', peut_ecrire);
  execute format('create policy "role_lecture_seule_suppr" on public.appels_offres '
    'as restrictive for delete to authenticated using (%s);', peut_ecrire);
end $$;

-- Ce qu'une règle de lecture ne peut pas dire : l'auteur et l'espace d'un
-- dossier existant ne changent jamais. ⚠ Un UPSERT n'est pas une création :
-- PostgreSQL déclenche la branche INSERT même quand la ligne existe, on
-- relit donc la ligne d'abord.
create or replace function public.appels_offres_regles()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  moi text := split_part(coalesce(auth.jwt() ->> 'email', ''), '@', 1);
  avant jsonb;
begin
  if auth.jwt() is null or auth.jwt() = '{}'::jsonb or moi = '' then
    return new;
  end if;
  if tg_op = 'INSERT' then
    select a.data into avant from public.appels_offres a where a.id = new.id;
    if avant is null then
      return new;
    end if;
  else
    avant := old.data;
  end if;
  if coalesce(new.data ->> 'par_id', '') is distinct from coalesce(avant ->> 'par_id', '')
     or coalesce((new.data ->> 'formation')::boolean, false)
        is distinct from coalesce((avant ->> 'formation')::boolean, false) then
    raise exception 'Modification refusee : l''auteur et l''espace d''un appel d''offres ne changent pas';
  end if;
  return new;
end $$;

revoke all on function public.appels_offres_regles() from public;
revoke all on function public.appels_offres_regles() from anon;

drop trigger if exists appels_offres_regles_trg on public.appels_offres;
create trigger appels_offres_regles_trg
  before insert or update on public.appels_offres
  for each row execute function public.appels_offres_regles();


-- ══ L'ÉCRITURE GROUPÉE ACCEPTE LA NOUVELLE TABLE ══
-- Reprise MOT POUR MOT de rendez-vous-1-table.sql : seule la liste des
-- tables permises gagne « appels_offres ».
create or replace function public.appliquer_lot(operations jsonb)
returns integer
language plpgsql
-- Volontairement SANS « security definer » : les règles de l'appelant
-- doivent s'appliquer. C'est tout l'intérêt.
set search_path = public
as $$
declare
  -- Les seules tables que cette fonction accepte de toucher.
  permises constant text[] := array[
    'boutiques', 'users', 'produits', 'ventes', 'depenses', 'dettes',
    'fournisseurs', 'ajustements', 'clotures', 'commerciaux', 'audits',
    'prospects', 'categories_prospects', 'commandes', 'messages',
    'clients_installes', 'proformas', 'groupes', 'paie', 'rendez_vous', 'appels_offres'
  ];
  op jsonb;
  nom_table text;
  faites integer := 0;
begin
  if current_user = 'anon' or session_user = 'anon' then
    raise exception 'Ecriture groupee reservee aux comptes connectes';
  end if;

  if jsonb_typeof(operations) <> 'array' then
    raise exception 'appliquer_lot attend une liste d''operations';
  end if;
  if jsonb_array_length(operations) > 200 then
    raise exception 'Lot trop grand (% operations)', jsonb_array_length(operations);
  end if;

  for op in select * from jsonb_array_elements(operations)
  loop
    nom_table := op ->> 'table';
    if nom_table is null or not (nom_table = any(permises)) then
      raise exception 'Table non autorisee : %', coalesce(nom_table, '(vide)');
    end if;
    if op ->> 'id' is null then
      raise exception 'Operation sans identifiant sur %', nom_table;
    end if;

    if coalesce(op ->> 'op', 'upsert') = 'delete' then
      execute format('delete from public.%I where id = $1', nom_table) using op ->> 'id';
      insert into public.tombstones (id, table_name, record_id, deleted_at)
      values (nom_table || ':' || (op ->> 'id'), nom_table, op ->> 'id', now())
      on conflict (id) do update set deleted_at = now();
    else
      execute format(
        'insert into public.%I (id, data, updated_at) values ($1, $2, $3) '
        'on conflict (id) do update set data = excluded.data, updated_at = excluded.updated_at',
        nom_table
      ) using op ->> 'id', op -> 'data', coalesce((op ->> 'updated_at')::timestamptz, now());
    end if;
    faites := faites + 1;
  end loop;

  return faites;
end $$;

revoke all on function public.appliquer_lot(jsonb) from public;
revoke all on function public.appliquer_lot(jsonb) from anon;
grant execute on function public.appliquer_lot(jsonb) to authenticated;


-- ══ LE CONTRÔLE DES DERNIÈRES MODIFICATIONS CONNAÎT LA TABLE ══
-- Reprise MOT POUR MOT de sync-1-derniers-changements.sql : seule la liste
-- gagne « appels_offres ».
create or replace function public.dernieres_modifs()
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
declare
  t text;
  v numeric;
  r jsonb := '{}'::jsonb;
begin
  foreach t in array array[
    'boutiques','users','produits','ventes','depenses','dettes','fournisseurs',
    'ajustements','clotures','commerciaux','audits','prospects',
    'categories_prospects','commandes','messages','clients_installes',
    'proformas','groupes','paie','rendez_vous','appels_offres'
  ] loop
    if to_regclass('public.' || t) is not null then
      begin
        execute format('select extract(epoch from max(updated_at)) * 1000000 from public.%I', t) into v;
        r := r || jsonb_build_object(t, v::bigint);
      exception when others then
        null; -- illisible pour ce compte : omise, l'application la lira comme avant
      end;
    end if;
  end loop;

  -- Les suppressions (faire-part) : leur date s'appelle deleted_at.
  if to_regclass('public.tombstones') is not null then
    begin
      select extract(epoch from max(deleted_at)) * 1000000 into v from public.tombstones;
      r := r || jsonb_build_object('tombstones', v::bigint);
    exception when others then
      null;
    end;
  end if;

  return r;
end
$$;

revoke all on function public.dernieres_modifs() from public;
revoke all on function public.dernieres_modifs() from anon;
grant execute on function public.dernieres_modifs() to authenticated, service_role;

revoke all on function public.dernieres_modifs() from public;
revoke all on function public.dernieres_modifs() from anon;
grant execute on function public.dernieres_modifs() to authenticated, service_role;


-- ══════════════════════════════════════════════════════════════════
-- VÉRIFICATION — doit répondre « true | true | true | true | true »
-- ══════════════════════════════════════════════════════════════════
-- (⚠ aucune apostrophe dans les morceaux cherchés : leçon du 24/09/2026.)
select
  (select relrowsecurity from pg_class where oid = 'public.appels_offres'::regclass) as table_protegee,
  not has_table_privilege('anon', 'public.appels_offres', 'select') as anonyme_refuse,
  exists (select 1 from pg_trigger where tgname = 'appels_offres_regles_trg') as regles_en_place,
  (select prosrc like '%appels_offres%' from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'appliquer_lot') as ecriture_groupee_ok,
  (select prosrc like '%appels_offres%' from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'dernieres_modifs') as modifs_ok;
