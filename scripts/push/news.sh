#!/bin/bash
# New-game news and word of the next 퍼즐 크라임 episode. Both are advertising, so every step is by hand, and nothing goes
# out without the owner's word.
#   add <file.json>   {"ko":["제목","내용"],"en":["Title","Body"],"path":"/puzzle-cube"}: a draft, and how it will look
#                     with "episode":"ep3" it goes to those who asked for 다음 편 소식 instead, and only once that episode is
#                     open to every member (no story clue and no unreleased title in the text)
#   list | show <id>  drafts and sent texts | one text exactly as members will see it
#   approve <id>      after the owner approved this very text
#   send <id>         to the members who agreed to that kind (refused at night, over the monthly number, without a contact)
#   drop <id>         a draft that is not needed
# Do not write (광고), the sender or the refusal line: they are added (src/lib/push/text.ts). PUSH_DB=ms_test for a rehearsal.
set -euo pipefail
cd "$(dirname "$0")/../.."
DB="${PUSH_DB:-postgres}"
q() { docker exec -i supabase-db psql -U postgres -d "$DB" -v ON_ERROR_STOP=1 -q "$@"; }
id() { [[ "${1:-}" =~ ^[0-9]+$ ]] || { echo "which one? $0 list" >&2; exit 1; }; echo "$1"; }
show() {
  q -At -v id="$1" <<<"select jsonb_build_object('t','news','kind',kind,'ko',jsonb_build_array(title_ko,body_ko),'en',jsonb_build_array(title_en,body_en),'path',path,'contact',public.push_cfg('news_contact')) from public.push_news where id = :'id'::bigint;" \
  | node --input-type=module -e '
    import { compose } from "./src/lib/push/text.ts"; import fs from "node:fs";
    const raw = fs.readFileSync(0, "utf8").trim(); if (!raw) { console.error("no such news"); process.exit(1); }
    const item = JSON.parse(raw);
    for (const l of ["ko", "en"]) { const m = compose("00000000-0000-0000-0000-000000000000", [item], l); console.log(`── ${l} ──\n${m.t}\n${m.b}\n[ ${m.a.map((a) => a.title).join(" ] [ ")} ]   → ${m.u}\n`); }
    if (!item.contact) console.log("! news_contact is empty: scripts/push/push.sh set news_contact \"<phone or address>\"");'
}
case "${1:-}" in
add)
  [ -s "${2:-}" ] || { echo "usage: $0 add <file.json>" >&2; exit 1; }
  J="$(node -e '
    const j = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")); const bad = (m) => { console.error(m); process.exit(1); };
    for (const l of ["ko", "en"]) { if (!Array.isArray(j[l]) || j[l].length !== 2 || j[l].some((s) => typeof s !== "string" || !s.trim())) bad(`${l}: [title, body]`); if (/광고/.test(j[l].join())) bad("(광고) is added by itself"); if (j[l][0].length > 50 || j[l][1].length > 140) bad(`${l}: too long (title 50, body 140)`); }
    if (!/^\/[a-z0-9/_?=&-]*$/.test(j.path ?? "")) bad("path: /page, without /ko or /en");
    if (/^\/(ko|en)(\/|$)/.test(j.path)) bad("path: without /ko or /en");
    if (j.episode !== undefined && !/^ep[0-9]{1,3}$/.test(j.episode)) bad("episode: ep3");
    process.stdout.write(JSON.stringify(j));' "$2")"
  N="$(q -At -v j="$J" <<<"insert into public.push_news (kind, episode, title_ko, body_ko, title_en, body_en, path) select case when j->>'episode' is null then 'news' else 'episode' end, j->>'episode', j->'ko'->>0, j->'ko'->>1, j->'en'->>0, j->'en'->>1, j->>'path' from (select :'j'::jsonb as j) x returning id;")"
  echo "draft $N"; show "$N" ;;
list) q <<<"select id, coalesce(episode, 'new game') as about, title_ko, path, approved_at at time zone 'Asia/Seoul' as approved, sent_at at time zone 'Asia/Seoul' as sent, queued from public.push_news order by id desc limit 20;" ;;
show) show "$(id "${2:-}")" ;;
approve)
  N="$(id "${2:-}")"; show "$N"; read -r -p "Did the owner approve exactly this text? (yes) " A; [ "$A" = yes ] || { echo "left as a draft"; exit 1; }
  q -At -v id="$N" <<<"update public.push_news set approved_at = now() where id = :'id'::bigint and sent_at is null returning 'approved ' || id;" ;;
send)
  N="$(id "${2:-}")"; show "$N"
  q -At -v id="$N" <<<"do \$\$ begin if not public.push_awake(now()) then raise exception 'quiet hours (21:00 to 08:00 KST)'; end if; end \$\$; select 'waiting for ' || public.push_news_send(:'id'::bigint) || ' member(s)';" ;;
drop) q -At -v id="$(id "${2:-}")" <<<"delete from public.push_news where id = :'id'::bigint and sent_at is null returning 'dropped ' || id;" ;;
*) sed -n '2,12p' "$0" | sed 's/^# \{0,1\}//'; exit 1 ;;
esac
