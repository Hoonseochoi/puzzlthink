#!/bin/sh
# Trial of hold-old-season.sql: ms_test only, one transaction that rolls back. A season still running past its week
# must stay the season (no new weekly season), run on to :until, survive a second hold, and then hand over cleanly to
# the PUZZLTHINK migration and an immediate cut-over (rw_pt_cutover(now())). Prints 'hold trial ok'.
#   sh scripts/region-war/trial-hold.sh
set -e
cd "$(dirname "$0")/../.."
strip() { sed -e '/^begin;$/d' -e '/^commit;$/d' -e '/^set local lock_timeout/d' "$1"; }
{ echo '\set QUIET on'; echo 'begin;'; echo "do \$\$ begin if current_database() <> 'ms_test' then raise exception 'ms_test only'; end if; end \$\$;"
  cat <<'SQL'
insert into public.rw_teams (id, sort, name_ko, name_en) values ('seoul', 1, '서울', 'Seoul'), ('busan', 4, '부산·울산·경남', 'Busan·Ulsan·Gyeongnam') on conflict (id) do nothing;
insert into public.rw_settings (id) values (true) on conflict (id) do nothing;
delete from public.rw_seasons;
-- last week's season, still running past this week's Monday (as 20261214 would be after 12/21 00:00 under the hold)
insert into public.rw_seasons (id, starts_at, ends_at) values (20200106, '2020-01-06 00:00+09', now() + interval '20 minutes');
SQL
  echo "\\set until '$(date -u -v+3d '+%Y-%m-%d %H:%M')+00'"
  strip scripts/region-war/hold-old-season.sql
  cat <<'SQL'
do $$
declare v int; s public.rw_seasons;
begin
  v := public.rw_ensure_season();
  if v <> 20200106 then raise exception 'hold: ensure gave %', v; end if;
  if (select count(*) from public.rw_seasons) <> 1 then raise exception 'hold: a new season was created'; end if;
  select * into s from public.rw_seasons where id = 20200106;
  if s.ends_at < now() + interval '2 days' then raise exception 'hold: ends_at not moved: %', s.ends_at; end if;
  if position('pt_region_war_hold' in pg_get_functiondef('public.rw_ensure_season()'::regprocedure)) = 0 then raise exception 'hold: function not replaced'; end if;
  raise notice 'hold ok: ends %', s.ends_at;
end $$;
SQL
  strip scripts/region-war/hold-old-season.sql
  echo "do \$\$ begin if public.rw_ensure_season() <> 20200106 or (select count(*) from public.rw_seasons) <> 1 then raise exception 'second hold'; end if; raise notice 'second hold ok'; end \$\$;"
  strip supabase/migrations/20271230100000_pt_region_war.sql
  cat <<'SQL'
do $$
declare v int; r jsonb; o public.rw_seasons; n public.rw_seasons;
begin
  v := public.rw_ensure_season();
  if v <> 20200106 then raise exception 'after migration: ensure gave %', v; end if;
  r := public.rw_pt_cutover('now'::timestamptz);
  select * into o from public.rw_seasons where id = 20200106;
  if o.finalized_at is null or o.ends_at > now() then raise exception 'cutover: old season not ended: % %', r, row_to_json(o); end if;
  select * into n from public.rw_seasons where id = (r ->> 'new')::int;
  if n.mode <> 'pt' or n.starts_at > now() then raise exception 'cutover: new season %', row_to_json(n); end if;
  if public.rw_ensure_season() <> n.id then raise exception 'cutover: ensure gave %', public.rw_ensure_season(); end if;
  if (public.rw_pt_cutover('now'::timestamptz)) ->> 'already' is null then raise exception 'cutover: not idempotent'; end if;
  raise notice 'cutover ok: % -> % (ends %)', o.id, n.id, n.ends_at;
end $$;
select 'hold trial ok';
rollback;
SQL
} | docker exec -i supabase-db psql -U postgres -d ms_test -v ON_ERROR_STOP=1
