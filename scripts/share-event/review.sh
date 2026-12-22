#!/bin/sh
# 공유 이벤트 claims the database could not decide by itself (supabase/migrations/20280101000500_share_event.sql).
#   scripts/share-event/review.sh list              claims waiting for the operator (확인 중), oldest first, with the post links
#   scripts/share-event/review.sh approve <id> ...  grant ev-share 「입소문 바둑알」 (the member sees 지급 완료 and the 새 아이콘 popup)
#   scripts/share-event/review.sh reject <id> ...   the member sees 다시 확인 필요 and can send another post
#   scripts/share-event/review.sh settle            settle claims still waiting on a fetch answer (normally the page does it)
#   scripts/share-event/review.sh stats             counts by channel and status
# <id> is the short id `list` prints (the first 8 characters of the member id) or the whole id; it must match one claim.
# Open each link and check: public, tags @puzzlthink, introduces PUZZLTHINK. Approving works after the event too.
# Writes to the LIVE database (approve / reject / settle). SHARE_DB / SHARE_CONTAINER only to try it on ms_test.
set -eu
DB="${SHARE_DB:-postgres}"
CT="${SHARE_CONTAINER:-supabase-db}"
psql_run() { docker exec -i "$CT" psql -U postgres -d "$DB" -X -q -v ON_ERROR_STOP=1 "$@"; }

cmd="${1:-}"; [ $# -gt 0 ] && shift
case "$cmd" in
  list)
    psql_run <<'SQL'
\pset footer off
select left(c.user_id::text, 8) as id, c.channel, c.status, coalesce(c.reason, '') as why,
       to_char(c.claimed_at at time zone 'Asia/Seoul', 'MM-DD HH24:MI') as claimed_kst,
       coalesce(nullif(p.nickname, ''), '-') as nickname, c.post_url as link
  from public.share_event_claims c left join public.profiles p on p.id = c.user_id
 where c.status = 'pending' or (c.status = 'checking' and c.updated_at < now() - interval '2 minutes')
 order by c.claimed_at;
SQL
    ;;
  approve|reject)
    [ $# -gt 0 ] || { echo "usage: $0 $cmd <id> ..." >&2; exit 1; }
    ok=$([ "$cmd" = approve ] && echo true || echo false)
    for id in "$@"; do
      case "$id" in *[!0-9a-fA-F-]*|'') echo "$id: not an id" >&2; continue ;; esac
      psql_run -At -v id="$id" -v ok="$ok" <<'SQL'
with m as (select user_id from public.share_event_claims where user_id::text like lower(:'id') || '%')
select :'id' || ': ' || case (select count(*) from m)
         when 0 then 'no such claim'
         when 1 then public.share_event_review((select user_id from m), :'ok'::boolean)
         else 'ambiguous, give more of the id' end;
SQL
    done
    ;;
  settle)
    psql_run -At -c "select 'settled ' || public.share_event_settle_all() || ' claim(s)';"
    ;;
  stats)
    psql_run <<'SQL'
\pset footer off
select channel, status, count(*) from public.share_event_claims group by 1, 2 order by 1, 2;
select 'icons granted' as what, count(*) from public.profile_icons where icon = 'ev-share' and revoked_at is null;
SQL
    ;;
  *)
    sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'
    exit 1
    ;;
esac
