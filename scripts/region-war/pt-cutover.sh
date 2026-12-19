#!/bin/sh
# 퍼즐띵크 지역대전 cut-over: ends the region season running at <at> early (finalized as usual: winner, throne, icons)
# and opens the first PUZZLTHINK season from <at> (public.rw_pt_cutover, 20271230100000_pt_region_war.sql).
#
#   sh scripts/region-war/pt-cutover.sh --db <db> --check                 read-only: seasons, pools, what would happen
#   sh scripts/region-war/pt-cutover.sh --db <db> --apply [--at '<time>'] [--end '<time>']
#
#   <time>: anything postgres reads as timestamptz, with its zone, e.g. '2026-12-20 21:00+09'. <at> defaults to now:
#           the running season ends at once (finalized as usual) and the PUZZLTHINK season opens at once. <at> may also be
#           up to an hour ago or in the future (the old season then runs until <at>, and the new one opens by itself at
#           <at>). <end> defaults to the first Monday 00:00 KST at least 3 days after <at>.
#   <db>:   postgres (live; owner's go-ahead only) or ms_test.
#
# Before --apply on live: the migration is applied, and the pools are loaded (reports/pt-region-war/, not in git):
#   pool-fog-pt1.sql (8×8, 9×9 fog boards), pool-seeds-pt1.sql (private 11/12/13×13 slitherlink seeds).
# Running --apply again for the same <at> changes nothing (it reports the season already open).
set -e
DB=""; AT="now"; END=""; MODE=""
while [ $# -gt 0 ]; do
  case "$1" in
    --db) DB="$2"; shift 2 ;;
    --at) AT="$2"; shift 2 ;;
    --end) END="$2"; shift 2 ;;
    --check) MODE=check; shift ;;
    --apply) MODE=apply; shift ;;
    *) echo "unknown argument: $1" >&2; exit 2 ;;
  esac
done
[ -n "$DB" ] && [ -n "$MODE" ] || { sed -n '2,16p' "$0" >&2; exit 2; }
PSQL="docker exec -i supabase-db psql -U postgres -d $DB -v ON_ERROR_STOP=1 -X"

if ! $PSQL -Atc "select 1 from pg_proc where proname = 'rw_pt_cutover'" | grep -q 1; then
  echo "rw_pt_cutover is missing in $DB: apply supabase/migrations/20271230100000_pt_region_war.sql first" >&2; exit 1
fi

echo "── seasons (latest 3)"
$PSQL -c "select id, mode, fog, starts_at at time zone 'Asia/Seoul' as starts_kst, ends_at at time zone 'Asia/Seoul' as ends_kst, finalized_at is not null as finalized, winner
            from public.rw_seasons order by starts_at desc limit 3"
echo "── pools a PUZZLTHINK season needs (per season: fog 8×8 44, 9×9 11, 10×10 7, 11×11 4; seeds 12d 18, 13d 8, 14d 5)"
$PSQL -c "select 'fog ' || n || '×' || n as pool, count(*) filter (where purpose = 'region') as region, count(*) filter (where purpose = 'map') as map
            from public.fog_boards where not used and n between 8 and 13 and purpose in ('region', 'map') group by n order by n"
$PSQL -c "select 'seeds ' || dots || ' dots' as pool, count(*) as private_unused from public.rw_seed_pool where private and used_season is null group by dots order by dots"
$PSQL -Atc "select 'pt_from=' || pt_from || ' fog_from=' || fog_from || ' mix=' || pt_mix::text from public.rw_settings where id"

if [ "$MODE" = check ]; then
  echo "(check only: nothing changed)"; exit 0
fi
if [ "$DB" = postgres ]; then
  WHEN="$AT"; [ "$AT" = now ] && WHEN="now ($(TZ=Asia/Seoul date '+%m/%d %H:%M KST'): the running season ends and is finalized at once)"
  printf "Cut over the LIVE region war at %s%s? type yes: " "$WHEN" "${END:+ (end $END)}"
  read -r ok; [ "$ok" = yes ] || { echo "not applied"; exit 1; }
fi
ENDSQL="null"; [ -n "$END" ] && ENDSQL="'$END'::timestamptz"
$PSQL -v at="$AT" <<SQL
begin;
set local lock_timeout = '8s';
select jsonb_pretty(public.rw_pt_cutover(:'at'::timestamptz, $ENDSQL)) as cutover;
commit;
SQL
echo "── after"
$PSQL -c "select id, mode, starts_at at time zone 'Asia/Seoul' as starts_kst, ends_at at time zone 'Asia/Seoul' as ends_kst, finalized_at is not null as finalized, winner
            from public.rw_seasons order by starts_at desc limit 3"
