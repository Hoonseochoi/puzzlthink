# 히든 워드: 라이어 — server side

The game runs in Postgres: `supabase/migrations/20271205100000_hidden_word_liar.sql` (tables `hwl_*`, RPCs `hwl_*`,
pg_cron job `hwl-tick` every minute). Browsers only call the RPCs and listen for `realtime.send` pushes
(`hwl-<code>` for rooms, `hwlq-<ticket>` for a queued player). Nothing runs on the Cloudflare Worker.

## Apply / roll back
1. Deploy the client first (it knows the new `lw` icon id).
2. `docker exec -i supabase-db psql -U postgres -d postgres -1 -v ON_ERROR_STOP=1 < supabase/migrations/20271205100000_hidden_word_liar.sql`
   It extends five shared CHECK constraints from their live definitions (game_results, game_plays_daily, piece_grants
   source, profile_icons, stone_choices) and raises if any regexp missed.
3. Roll back: `scripts/hidden-word-liar/rollback.sql` (results already written stay; see its header).

## Test on a scratch database
```bash
docker exec supabase-db createdb -U postgres hwl_dev
docker exec supabase-db sh -c "pg_dump -U postgres -s -d postgres -N cron -N storage -N graphql -N graphql_public -N supabase_functions -N _realtime -N net -N pgsodium -N vault | psql -U postgres -d hwl_dev -q"   # role errors are expected
docker exec supabase-db sh -c "pg_dump -U postgres -a -t public.hw_targets -t public.hw_vocab -t public.hw_hints -d postgres | psql -U postgres -d hwl_dev -q"
docker exec -i supabase-db psql -U postgres -d hwl_dev -1 -v ON_ERROR_STOP=1 < supabase/migrations/20271205100000_hidden_word_liar.sql
docker exec -i supabase-db psql -U postgres -d hwl_dev -q < scripts/hidden-word-liar/test_games.sql
docker exec -i supabase-db psql -U postgres -d hwl_dev -q < scripts/hidden-word-liar/test_queue.sql
docker exec -i supabase-db psql -U postgres -d hwl_dev -q < scripts/hidden-word-liar/test_last_words.sql   # 최후의 발언, 다시 투표, chat filter
```
Leavers (20271211000000_hwl_leavers.sql): `scripts/hidden-word-liar/test_leavers.sql` applies the migration inside one
transaction and rolls back (it `\i`s the migration from `/work`, so copy both files into the throwaway container first).

## Leaving mid-game
A player who leaves is a normal 시간 초과 (owner 11/29): their clue turn runs out on its 20 s clock. Browsers call
`hwl_beat` every 5 s; a player silent for 25 s (`awaySecs`) is no longer waited for in talk / vote / runoff / decide
(`hwl_waits`: the step resolves once everyone still here chose), and a player still silent when the game ends gets no
result or 피스 (`hwl_finish` marks them gone; their next beat brings them back). Between games the limit is 45 s
(`lobbyAwaySecs`): greyed, not counted for 한 판 더. 나가기 mid-game sets `gone` as before and also stops the step in
hand from waiting. Every beat checks its own room; the minute cron checks all rooms. A page that never beat
(`seen_at` null, an older client) is always waited for.

## 오픈 테이블 (walk-in tables, 20271215100000_hwl_walk_in.sql)
「오픈방 참가」 calls `hwl_q_go`: the fullest open table with a free seat (a walk-in table in its lobby, a 공개방 between
games, a table that pressed 알리기), else a new walk-in table (`hwl_rooms.walk_in`); either way every queued player gets a
`seat` push (kind `join`, 30 s popup, at most one per waiter every 45 s). A walk-in lobby starts by itself: 4 on the
page → 20 s (`tableStart`), 10 → at once, under 4 → the clock stops (`hwl_table_sync`, run on join / leave / beat /
cron). Greyed 3 minutes (`tableGone`) frees the seat; a table nobody sits at goes after 2 minutes. Every 공개방 game end
sets `open_until` (listed, queue pinged with kind `again`); the table waits while 2+ are there for 3 minutes
(`tableAgain`), then turns back into a walk-in lobby. Over 10 new tables an hour per account → the old queue.
The queue (`hwl_q_join`) stays for 「다른 게임 하면서 기다리기」. Test: `scripts/hidden-word-liar/test_walk_in.sql`
(12 checks, run inside `begin … rollback` after the migration).

## Numbers (hwl_cfg)
🔥 cap 85 (a clue at or above shows as 85+, from the play log: players' own-word hints have median 80, and a liar's
strong decoy hints score median 68 on the real answer, so the two overlap). Turn 20 s (no clue in time = a silent "⏰ 시간 초과" row that does not count as spoken), talk 45 s (60 s for 7+), vote
20 s, runoff 15 s, last words 20 s, decide 15 s (one 다시 투표 a game, without the accused; the second time 풀어 주기 = the liar
wins), liar's guess 30 s, end-of-game show 4 s + 0.8 s a player (+2 s for a guess; no restart before it ends), rounds 3 (≤6 players) / 2. Rewards: liar win 3 피스, citizen win 1, at most 7 a KST day per player (owner 11/28), only in a valid game (4+ signed-in players; spoken clues from at least half the seats, min 4 — a game of silence pays nothing).

## Chat (anti-trolling)
Chat lines go through `hwl_chat` and live in `hwl_chat` (last 80 a room); the Realtime push 'c' carries only the new id and
every browser reads the text back with `hwl_chat_since`, so a modified client cannot get a line past the filter. While a
game runs: a line with the sender's own word is refused (`word`); a line with the other game word is stored `hidden` and
shown hidden to everyone but the sender (so the server's answer never tells the sender a word they did not know).
`hwl_chat_hits` squeezes out spaces, dots and anything not Hangul (catches 사.과 and 사과를) and, when the line has loose
jamo, compares jamo spellings (ㅅㅏㄱㅘ). Quick reactions stay browser-to-browser, but only the fixed list is shown.

## What counts where
| | 공개방 (matched, `detail.kind = 'house'`) | 친구방 (`'friend'`) |
|---|---|---|
| 피스 (liar 3 / citizen 1, max 7 a KST day per player across both) | yes | yes |
| 라이어 icon `lw` (first liar win) | yes | yes |
| Ranking "라이어로 N승 · 플레이어로 N승", #1 crown `c-hidden_word_liar` | yes | no |
| game_results row (records, fw/ow badges) | yes | yes |
