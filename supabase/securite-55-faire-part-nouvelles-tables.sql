-- ============================================================
-- SÉCURITÉ 55 — LES FAIRE-PART CONNAISSENT LES RENDEZ-VOUS ET LES
-- APPELS D'OFFRES (16/12/2026, capture Timo : « Faire-part sur une table
-- inconnue : appels_offres » en supprimant un appel d'offres)
--
-- Collez ce fichier tel quel dans l'éditeur SQL de Supabase. Il ne touche
-- à aucune donnée : il remplace UNE fonction (create or replace), la même
-- que securite-3, avec deux noms de plus dans sa liste de tables.
--
-- ⚠ POURQUOI : à chaque suppression, l'application annonce « cette ligne
-- est effacée » (un faire-part) aux autres appareils. La règle de
-- securite-3 n'accepte que les tables qu'elle connaissait ce jour-là :
-- « rendez_vous » (12/10/2026) et « appels_offres » (15/12/2026) n'y
-- étaient pas, donc supprimer un rendez-vous ou un appel d'offres était
-- refusé par le serveur. Tout le reste de la fonction est IDENTIQUE.
--
-- Relancer ce script est sans danger.
-- ============================================================

create or replace function public.faire_part_sincere()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  role_session text := coalesce(auth.jwt() ->> 'role', '');
  role_jeton   text := coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '');
  existe       boolean;
begin
  if role_session = '' or role_session = 'service_role' then
    return new;
  end if;

  if new.table_name = '*' or new.record_id = '__TRUNCATE__' or new.record_id = new.id then
    if role_jeton <> 'admin' then
      raise exception 'Faire-part global (%/%) réservé à l''administrateur', new.table_name, new.record_id
        using errcode = '42501';
    end if;
    return new;
  end if;

  if new.table_name not in ('boutiques','users','produits','ventes','depenses','dettes',
      'fournisseurs','ajustements','clotures','commerciaux','audits','prospects',
      'categories_prospects','commandes','messages','clients_installes','proformas',
      'groupes','paie','rendez_vous','appels_offres') then
    raise exception 'Faire-part sur une table inconnue : %', new.table_name
      using errcode = '42501';
  end if;

  execute format('select exists (select 1 from public.%I where id = $1)', new.table_name)
    into existe using new.record_id;
  if existe then
    raise exception 'Faire-part refusé : la ligne % de % existe encore', new.record_id, new.table_name
      using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.faire_part_sincere() from public, anon;

drop trigger if exists faire_part_sincere_trg on public.tombstones;
create trigger faire_part_sincere_trg
  before insert or update on public.tombstones
  for each row execute function public.faire_part_sincere();

-- VÉRIFICATION — doit répondre « true | true »
select
  (select prosrc like '%appels_offres%' and prosrc like '%rendez_vous%' from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'faire_part_sincere') as liste_a_jour,
  exists (select 1 from pg_trigger where tgname = 'faire_part_sincere_trg') as declencheur_pose;
