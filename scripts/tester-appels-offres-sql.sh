#!/usr/bin/env bash
# ============================================================
# Rejoue supabase/appels-offres-1-table.sql sur un PostgreSQL local jetable,
# dans un environnement qui reproduit celui de Supabase.
#
#   bash scripts/tester-rendez-vous-sql.sh
#
# N'a AUCUN contact avec la base Supabase de BMI. On regarde si la base a
# levé une objection, jamais ce que psql affiche (leçon du 29/08/2026).
# ============================================================
set -euo pipefail
cd "$(dirname "$0")/.."

BIN=$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | tail -1 || true)
[ -n "$BIN" ] || { echo "PostgreSQL introuvable (apt-get install postgresql)"; exit 1; }
export PATH="$PATH:$BIN"

D=$(mktemp -d /tmp/bmi-ao-XXXXXX); PORT=55471
nettoyer() { su postgres -c "$BIN/pg_ctl -D $D stop -m immediate" >/dev/null 2>&1 || true; rm -rf "$D"; }
trap nettoyer EXIT
chown postgres:postgres "$D"
su postgres -c "$BIN/initdb -D $D -U postgres -A trust" >/dev/null
su postgres -c "$BIN/pg_ctl -D $D -o '-p $PORT -k /tmp' -l $D/log start" >/dev/null
sleep 2
P="psql -h /tmp -p $PORT -U postgres -d bmi -v ON_ERROR_STOP=1 -tA"
psql -h /tmp -p $PORT -U postgres -q -c "create database bmi;" >/dev/null

echo "▸ Environnement Supabase simulé"
psql -h /tmp -p $PORT -U postgres -d bmi -q -f supabase/test/fixture.sql
$P -c "
create table if not exists public.tombstones (id text primary key, table_name text, record_id text, deleted_at timestamptz);
grant select, insert, update, delete on public.tombstones to authenticated;
" >/dev/null
# ⚠ Supabase accorde AUTOMATIQUEMENT les droits sur toute nouvelle table, au
# visiteur anonyme compris : on reproduit ce réglage, sinon le banc validerait
# une table restée ouverte (défaut relevé par Timo le 19/08/2026).
$P -c "alter default privileges in schema public grant all on tables to anon, authenticated, service_role;" >/dev/null

echo "▸ Application de appels-offres-1-table.sql"
psql -h /tmp -p $PORT -U postgres -d bmi -v ON_ERROR_STOP=1 -q -f supabase/appels-offres-1-table.sql >/dev/null

$P -c "
insert into public.appels_offres (id, data) values
  ('A1', '{\"id\":\"A1\",\"reference\":\"DAO 002/2026\",\"par_id\":\"TIMO\",\"statut\":\"preparation\"}'),
  ('F1', '{\"id\":\"F1\",\"reference\":\"Essai\",\"par_id\":\"FORM\",\"formation\":true,\"statut\":\"preparation\"}');
" >/dev/null

ok=0; ko=0
essai() {   # essai <description> <PASSE|REFUSE> <revendications json> <requete>
  local desc="$1" attendu="$2" claims="$3" sql="$4" res
  if res=$($P -c "set role authenticated; select set_config('request.jwt.claims', '$claims', true); $sql" 2>&1); then
    if [ "$attendu" = "PASSE" ]; then ok=$((ok+1)); echo "  ✓ $desc"
    else ko=$((ko+1)); echo "  ✗ $desc — PASSÉ alors qu'on attendait un refus"; fi
  else
    if [ "$attendu" = "REFUSE" ]; then ok=$((ok+1)); echo "  ✓ $desc"
    else ko=$((ko+1)); echo "  ✗ $desc — REFUSÉ alors qu'on attendait un succès"; echo "      ${res##*ERROR:  }"; fi
  fi
}
verite() {  # verite <description> <requete renvoyant t/f>
  local desc="$1" sql="$2" res
  res=$(psql -h /tmp -p $PORT -U postgres -d bmi -tA -c "$sql" 2>&1 || true)
  if [ "$res" = "t" ]; then ok=$((ok+1)); echo "  ✓ $desc"
  else ko=$((ko+1)); echo "  ✗ $desc — obtenu : $res"; fi
}
# Une requête de LECTURE qui doit renvoyer une ligne : on la fait échouer
# par une division par zéro si la condition est fausse.
compte() { echo "select 1/(case when ($1) then 1 else 0 end);"; }

PRINC='{"email":"TIMO@bmi.internal","app_metadata":{"role":"admin","espace":"tous","ecriture":true}}'
ADM2='{"email":"ADM2@bmi.internal","app_metadata":{"role":"admin","espace":"reel","ecriture":true}}'
KOSSI='{"email":"KOSSI@bmi.internal","app_metadata":{"role":"vendeur","espace":"reel","ecriture":true}}'
AMA='{"email":"AMA@bmi.internal","app_metadata":{"role":"technicien","espace":"reel","ecriture":true}}'
YAO='{"email":"YAO@bmi.internal","app_metadata":{"role":"technicien","espace":"reel","ecriture":true}}'
COMPTA='{"email":"COMPTA@bmi.internal","app_metadata":{"role":"comptable","espace":"reel","ecriture":false}}'
CLIENT='{"email":"CLI1@bmi.internal","app_metadata":{"role":"client","espace":"reel","ecriture":true}}'
ADMF='{"email":"ADMF@bmi.internal","app_metadata":{"role":"admin","espace":"formation","ecriture":true}}'

PRINC='{"email":"TIMO@bmi.internal","app_metadata":{"role":"admin","espace":"tous","ecriture":true}}'
ADM2='{"email":"ADM2@bmi.internal","app_metadata":{"role":"admin","espace":"reel","ecriture":true}}'
KOSSI='{"email":"KOSSI@bmi.internal","app_metadata":{"role":"vendeur","espace":"reel","ecriture":true}}'
AMA='{"email":"AMA@bmi.internal","app_metadata":{"role":"technicien","espace":"reel","ecriture":true}}'
YAO='{"email":"YAO@bmi.internal","app_metadata":{"role":"technicien","espace":"reel","ecriture":true}}'
COMPTA='{"email":"COMPTA@bmi.internal","app_metadata":{"role":"comptable","espace":"reel","ecriture":false}}'
CLIENT='{"email":"CLI1@bmi.internal","app_metadata":{"role":"client","espace":"reel","ecriture":true}}'
ADMF='{"email":"ADMF@bmi.internal","app_metadata":{"role":"admin","espace":"formation","ecriture":true}}'


echo
echo "▸ 1. Qui voit quoi"
verite "le visiteur anonyme n'a AUCUN droit sur la table" "select not has_table_privilege('anon','public.appels_offres','select');"
essai "★ l'administrateur principal voit les DEUX espaces (2)" PASSE "$PRINC" "$(compte "(select count(*) from public.appels_offres) = 2")"
essai "un autre administrateur : le réel seulement"           PASSE "$ADM2"  "$(compte "(select count(*) from public.appels_offres) = 1 and exists (select 1 from public.appels_offres where id='A1')")"
essai "★ un vendeur ne voit RIEN"                             PASSE "$KOSSI" "$(compte "(select count(*) from public.appels_offres) = 0")"
essai "★ un technicien ne voit RIEN"                          PASSE "$AMA"   "$(compte "(select count(*) from public.appels_offres) = 0")"
essai "★ le comptable ne voit RIEN"                           PASSE "$COMPTA" "$(compte "(select count(*) from public.appels_offres) = 0")"
essai "★ un compte client ne voit RIEN"                       PASSE "$CLIENT" "$(compte "(select count(*) from public.appels_offres) = 0")"
essai "★ un compte de formation ne voit RIEN (même administrateur)" PASSE "$ADMF" "$(compte "(select count(*) from public.appels_offres where id='A1') = 0")"

echo
echo "▸ 2. Créer"
essai "un administrateur crée un dossier"        PASSE  "$ADM2"  "insert into public.appels_offres (id, data) values ('A2','{\"par_id\":\"ADM2\",\"reference\":\"DAO 003\"}');"
essai "★ un vendeur n'en crée pas"               REFUSE "$KOSSI" "insert into public.appels_offres (id, data) values ('A3','{\"par_id\":\"KOSSI\"}');"
essai "★ le comptable n'en crée pas"             REFUSE "$COMPTA" "insert into public.appels_offres (id, data) values ('A4','{\"par_id\":\"COMPTA\"}');"
essai "★ un compte client n'en crée pas"         REFUSE "$CLIENT" "insert into public.appels_offres (id, data) values ('A5','{\"par_id\":\"CLI1\"}');"
essai "★ un administrateur réel ne crée pas un dossier de formation" REFUSE "$ADM2" "insert into public.appels_offres (id, data) values ('A6','{\"par_id\":\"ADM2\",\"formation\":true}');"

echo
echo "▸ 3. Modifier"
essai "un administrateur modifie un dossier par UPSERT, comme l'application" PASSE "$ADM2" \
  "insert into public.appels_offres (id, data) values ('A1', (select data || '{\"reference\":\"DAO 002/2026 bis\"}'::jsonb from public.appels_offres where id='A1')) on conflict (id) do update set data = excluded.data;"
essai "★ un vendeur ne modifie rien (rien ne bouge)" PASSE "$KOSSI" "update public.appels_offres set data = jsonb_set(data,'{reference}','\"pirate\"') where id='A1';"
verite "…le dossier n'a pas bougé" "select data->>'reference' = 'DAO 002/2026 bis' from public.appels_offres where id='A1';"
essai "★ l'auteur ne change pas" REFUSE "$ADM2" "update public.appels_offres set data = jsonb_set(data,'{par_id}','\"ADM2\"') where id='A1';"
essai "★ ni par UPSERT" REFUSE "$ADM2" \
  "insert into public.appels_offres (id, data) values ('A1','{\"par_id\":\"ADM2\"}') on conflict (id) do update set data = excluded.data;"
essai "★ l'espace d'un dossier ne bascule pas" REFUSE "$PRINC" "update public.appels_offres set data = data || '{\"formation\":true}'::jsonb where id='A1';"

echo
echo "▸ 4. Supprimer"
essai "★ un vendeur ne supprime pas (rien ne part)" PASSE "$KOSSI" "delete from public.appels_offres where id='A1';"
verite "…le dossier est toujours là" "select count(*) = 1 from public.appels_offres where id='A1';"
essai "un administrateur supprime son dossier" PASSE "$ADM2" "delete from public.appels_offres where id='A2';"
verite "…il est parti" "select count(*) = 0 from public.appels_offres where id='A2';"

echo
echo "▸ 5. L'écriture groupée et le contrôle des modifications"
essai "appliquer_lot accepte la table pour un administrateur" PASSE "$ADM2" \
  "select public.appliquer_lot('[{\"table\":\"appels_offres\",\"id\":\"A9\",\"data\":{\"par_id\":\"ADM2\",\"reference\":\"X\"}}]'::jsonb);"
essai "★ …et un vendeur y est refusé" REFUSE "$KOSSI" \
  "select public.appliquer_lot('[{\"table\":\"appels_offres\",\"id\":\"A8\",\"data\":{\"par_id\":\"KOSSI\"}}]'::jsonb);"
essai "les autres tables passent toujours" PASSE "$KOSSI" \
  "select public.appliquer_lot('[{\"table\":\"audits\",\"id\":\"a1\",\"data\":{\"action\":\"test\"}}]'::jsonb);"
verite "dernieres_modifs connaît la table" "select (public.dernieres_modifs()) ? 'appels_offres';"

echo
echo "▸ 6. La phrase de vérification et le second passage"
verite "★ la phrase de vérification répond true | true | true | true | true" \
  "select bool_and(v) from (select unnest(array[table_protegee, anonyme_refuse, regles_en_place, ecriture_groupee_ok, modifs_ok]) as v from ($(sed -n '/^-- VÉRIFICATION/,$p' supabase/appels-offres-1-table.sql | grep -v '^--' | tr '\n' ' ' | sed 's/;[[:space:]]*$//')) q) z;"
if psql -h /tmp -p $PORT -U postgres -d bmi -v ON_ERROR_STOP=1 -q -f supabase/appels-offres-1-table.sql >/dev/null 2>&1; then
  ok=$((ok+1)); echo "  ✓ relancer le script est sans danger"
else ko=$((ko+1)); echo "  ✗ le second passage du script a échoué"; fi
verite "…et n'a rien effacé" "select count(*) = 1 from public.appels_offres where id='A1';"

echo
echo "Résultat : $ok ✓, $ko ✗"
[ "$ko" -eq 0 ]
