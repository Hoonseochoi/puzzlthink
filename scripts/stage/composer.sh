#!/bin/sh
# 「작곡가」 아이콘을 곡이 PUZZLSTAGE에 실린 분 한 분께 드려요 (supabase/migrations/20280101004900_stage_composer.sql).
#   scripts/stage/composer.sh <닉네임>    그 닉네임의 계정 하나에 지급 (없거나 여럿이면 멈춰요)
#   scripts/stage/composer.sh --list      지금까지 받은 분
# 라이브 DB에 써요. 시험할 때만 STAGE_DB=<시험용 DB>.
set -eu
DB="${STAGE_DB:-postgres}"
run() { docker exec -i supabase-db psql -U postgres -d "$DB" -X -q -v ON_ERROR_STOP=1 "$@"; }
if [ "${1:-}" = "--list" ]; then
  run -c "select p.nickname, to_char(i.granted_at at time zone 'Asia/Seoul', 'YYYY-MM-DD HH24:MI') as granted_kst from public.profile_icons i join public.profiles p on p.id = i.user_id where i.icon = 'stage-composer' and i.revoked_at is null order by i.granted_at"
  exit 0
fi
[ -n "${1:-}" ] || { echo "usage: $0 <닉네임> | --list" >&2; exit 1; }
run -At -v nick="$1" <<'SQL'
select case when public.grant_composer(:'nick') then '드렸어요: ' else '이미 받은 분이에요: ' end || :'nick';
SQL
