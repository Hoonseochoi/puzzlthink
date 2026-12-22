#!/bin/sh
# 공유 이벤트 operator tools (supabase/migrations/20280101000500_share_event.sql, 20280101000600_share_event_tiers.sql).
#   scripts/share-event/review.sh list              claims waiting for the operator (확인 중), oldest first, with the post links
#   scripts/share-event/review.sh approve <id> ...  grant the A icon ev-share-a 「소문 바둑알」 (지급 완료 and the 새 아이콘 popup)
#   scripts/share-event/review.sh reject <id> ...   the member sees 다시 확인 필요 and can send another post
#   scripts/share-event/review.sh granted           verified posts (A granted), with links and S, to read and pick 우수 게시글
#   scripts/share-event/review.sh best <id> ...     우수 게시글: grant the S icon ev-share 「입소문 바둑알」 (needs a granted claim)
#   scripts/share-event/review.sh settle            settle claims still waiting on a fetch answer (normally the page does it)
#   scripts/share-event/review.sh stats             counts by channel and status, and icons granted
# <id> is the short id `list` / `granted` print (the first 8 characters of the member id) or the whole id; it must match
# one claim. Open each link and check: public, tags @puzzlthink, introduces PUZZLTHINK. approve and best work after the
# event too (the 우수 게시글 picks may come after 1/4).
# Writes to the LIVE database (approve / reject / best / settle). SHARE_DB / SHARE_CONTAINER only to try it on ms_test.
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
  granted)
    psql_run <<'SQL'
\pset footer off
select left(c.user_id::text, 8) as id, c.channel,
       case when exists (select 1 from public.profile_icons i where i.user_id = c.user_id and i.icon = 'ev-share' and i.revoked_at is null) then 'S' else '' end as s,
       to_char(c.updated_at at time zone 'Asia/Seoul', 'MM-DD HH24:MI') as granted_kst,
       coalesce(nullif(p.nickname, ''), '-') as nickname, c.post_url as link
  from public.share_event_claims c left join public.profiles p on p.id = c.user_id
 where c.status = 'granted'
 order by c.updated_at;
SQL
    ;;
  approve|reject|best)
    [ $# -gt 0 ] || { echo "usage: $0 $cmd <id> ..." >&2; exit 1; }
    ok=$([ "$cmd" = reject ] && echo false || echo true)
    for id in "$@"; do
      case "$id" in *[!0-9a-fA-F-]*|'') echo "$id: not an id" >&2; continue ;; esac
      psql_run -At -v id="$id" -v ok="$ok" -v cmd="$cmd" <<'SQL'
with m as (select user_id from public.share_event_claims where user_id::text like lower(:'id') || '%')
select :'id' || ': ' || case (select count(*) from m)
         when 0 then 'no such claim'
         when 1 then case when :'cmd' = 'best' then public.share_event_best((select user_id from m))
                          else public.share_event_review((select user_id from m), :'ok'::boolean) end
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
select icon as what, count(*) from public.profile_icons where icon in ('ev-share-a', 'ev-share') and revoked_at is null group by 1 order by 1;
SQL
    ;;
  *)
    sed -n '2,13p' "$0" | sed 's/^# \{0,1\}//'
    exit 1
    ;;
esac
