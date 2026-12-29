#!/bin/sh
# 보내 주신 곡이 공개된 뒤에 돌려요: 「작곡가」 아이콘을 드리고, 다음에 들어오실 때 「보내 주신 곡이 나왔어요!」 팝업이 한 번 뜨게 해요.
#   scripts/stage/song-out.sh <닉네임> <음반 id> <신청 때 곡 제목> <보낸 때, 예: '2026-12-29 22:03'> <알림 글 파일>
# 라이브 DB에 써요 (시험할 때만 STAGE_DB=<시험용 DB>). 같은 곡으로 다시 돌려도 두 번 들어가지 않아요.
set -eu
[ $# -eq 5 ] && [ -s "$5" ] && grep -q "id: '$2'" src/lib/stage/songs.ts || { echo "usage (저장소 맨 위에서): $0 <닉네임> <songs.ts 에 있는 음반 id> <곡 제목> <보낸 때> <알림 글 파일>" >&2; exit 1; }
docker exec -i supabase-db psql -U postgres -d "${STAGE_DB:-postgres}" -X -q -At -v ON_ERROR_STOP=1 -v nick="$1" -v album="$2" -v title="$3" -v at="$4" -v body="$(cat "$5")" <<'SQL'
begin;
select case when public.grant_composer(:'nick') then '작곡가 아이콘을 드렸어요: ' else '아이콘은 이미 있어요: ' end || :'nick';
with added as (
  insert into public.bug_reports (game, category, message, user_id, status, created_at, reply, replied_at)
  select 'puzzle-stage:' || :'album', 'song', '「' || :'title' || '」', p.id, 'fixed', :'at'::timestamp at time zone 'Asia/Seoul', :'body', now()
    from public.profiles p where p.nickname = btrim(:'nick')
     and not exists (select 1 from public.bug_reports b where b.user_id = p.id and b.category = 'song' and b.game = 'puzzle-stage:' || :'album')
  returning 1)
select case when count(*) = 1 then '팝업을 넣었어요' else '이 곡의 팝업은 이미 있어요' end from added;
commit;
SQL
