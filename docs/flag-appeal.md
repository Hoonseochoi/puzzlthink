# 기록 미인정 이의 — review and restore runbook

When the anti-cheat checks don't count a result, the result screen shows **FlagNotice**
(`src/components/FlagNotice.tsx`): "치팅 감시 시스템에 걸렸어요", the reason, and **오류 제보하기**. That opens
BugReport already filled in. The report reaches contact@puzzlthink.com (Web3Forms), with the subject
`[PUZZLTHINK 기록 미인정 이의] <game>`, and the `bug_reports` table with `category = 'flag'`.
The player must be signed in, so `bug_reports.user_id` is the player.

This page is for the chief session. A restore changes a player's record, so do it only after review, on the
owner's word. Keep report contents, ids and nicknames out of commits: the repo is public.

## 1. The report

The message ends with a block of `key: value` lines below `---` (the mail's **기록 정보** field):

```
game: slitherlink            ← bug-report id (the game)
mode: challenge | beat | daily (명제 바둑) | the challenge mode (score games)
run: <uuid>                  ← the run row (slither_runs / logic_runs / prop_runs); none for score games
board: <id>                  ← slither_challenges.id / logic_boards.id / 명제 바둑's day
size, hints, limit_ms, splits, score, difficulty …   (whatever the game had)
time: 1:23.4 (83412 ms)
reason: away | fast | board  (the raw flag in brackets when it differs, e.g. "board (too_fast)")
at: 2026-11-29 14:03:12 KST  ← when the result came back
```

`reason`:
- `fast`: faster than the floor (logic games: `logic_floor_ms`; 명제 바둑: under 4 s for a puzzle or 15 s in all).
- `away`: left the board for 2 s or more, 3 or more times, under 20 minutes. Not for 슬리더링크 since 11/29: leaving pauses its run (slither_pause / slither_resume), so an older 슬리더링크 `left_board` run that replays clean can be restored. Not for the logic map challenges since 12/04 either (logic_pause / logic_resume): an older `away` run that replays clean can be restored the same way. A logic `pace` flag can now also come from coming back after a pause and entering most of the board at once (`signals.srv.rush`).
- `board`: the server's replay of the moves didn't reach the answer, although the browser showed a solve inside the
  time limit. This is the reason behind this week's color-link alternate solutions and records that changed mid-run.
  Logic runs since 20271219900000: a move stamped up to 2 s before the move before it is counted at that move's time
  (`signals.srv.back` = how many, and the largest step back); a larger step back still fails the run, with
  `signals.srv.bad = 'back'`. Before it, any step back failed a logic run with no `srv` signals at all.
- Logic and 슬리더링크 times since 20271219900000: the run's `ms` is the page's board clock when it is just below the
  server's own measure (a clear's trip to the server no longer counts against a 맵 뺏기). `signals.srv.paused.srvMs`
  keeps the server's measure for logic runs.

Open reports:

```sql
select id, created_at at time zone 'Asia/Seoul' as kst, game, user_id, message
  from public.bug_reports where category = 'flag' order by created_at desc limit 20;
```

Read-only sessions: `docker exec -i -e PGOPTIONS='-c default_transaction_read_only=on' supabase-db psql -U postgres -d postgres`.

## 2. Find the run and check it is the reporter's

Always check `user_id` = the report's `user_id`. A report proves nothing on its own.

| game (report) | table | look up |
|---|---|---|
| slitherlink | `slither_runs` (+ `slither_challenges`) | `where id = '<run>'` |
| binairo, onestroke, colorlink, magicswap, starbattle, masyu, nonogram | `logic_runs` (+ `logic_boards`) | `where id = '<run>'` |
| proposition_go | `prop_runs` | `where id = '<run>'` (`day` = board) |
| gyulhap, hexagon, nemo_count, equation_signal, equation_tower | `game_results` | by user, game and time, below |

```sql
-- slither / logic: the run, its board and the current holder
select r.id, r.user_id, r.kind, r.result, r.flag, r.ms, r.limit_ms, r.started_at, r.finished_at, r.signals,
       c.published_at, c.holder, c.holder_ms
  from public.slither_runs r join public.slither_challenges c on c.id = r.challenge_id where r.id = '<run>';
select r.id, r.user_id, r.game, r.kind, r.result, r.flag, r.ms, r.limit_ms, r.finished_at, r.signals,
       b.published_at, b.holder, b.holder_ms, public.logic_floor_ms(r.game) as floor_ms
  from public.logic_runs r join public.logic_boards b on b.id = r.board_id where r.id = '<run>';
-- 명제 바둑
select id, user_id, day, result, flag, ms, penalty_ms, splits, signals from public.prop_runs where id = '<run>';
-- score games voided for leaving the board: the row saved around `at`
select id, played_at at time zone 'Asia/Seoul' as kst, game, detail
  from public.game_results
 where user_id = '<report user_id>' and game = '<game>' and detail ? 'voided'
   and played_at between '<at>'::timestamptz - interval '10 minutes' and '<at>'::timestamptz + interval '2 minutes'
 order by played_at desc;
```

## 3. Verify

- **슬리더링크**: `npx tsx scripts/flag-appeal/slither-replay.ts <run>`. It replays the stored moves with the edge
  function's own code (read-only). `cleared: true, flag: null` means the run is good now; restore it. `cleared: false`
  means the moves don't solve the board; don't restore it unless you find a bug. Look at `signals.suspects` and
  `slither_review` too.
- **Logic games**: `RUNS=<nickname> scripts/logic/suspects.sh` shows the run's input trace (inputs, wrong inputs,
  fixes, gaps, untrusted events, webdriver). A person shows slips, uneven gaps and real presses. For `fast`, compare
  `ms` with `floor_ms`. For `board` on 컬러 잇기, the run was likely an alternate filling: `colorlink_ok` now accepts
  those (20271209200000).
- **명제 바둑**: `splits` (ms at each solve) and the per-puzzle `signals`. A `fast` flag means a split under 4 s or a
  run under 15 s.
- **Score games**: `detail.exits` and the score against the player's usual scores. `challenge_review` lists outliers.

## 4. Restore

With the admin function (migration `20271211000000_restore_flagged_run.sql`, applied by hand like the others), one
run per call:

```sql
select public.restore_flagged_run('slither', '<run>');
select public.restore_flagged_run('logic',   '<run>');
select public.restore_flagged_run('prop',    '<run>');
select public.restore_flagged_run('result',  '<game_results.id>');
```

What each does:
- **slither / logic**: sets `result = 'clear'` and `flag = null` on the run.
  - A **새로운 맵** run (`kind = 'new'`) owns a board nobody else has seen, so the function also publishes it with the
    player as first clear and holder (`published_at = finished_at`).
  - A **맵 뺏기** run (`kind = 'beat'`) changes only its own row. The result's `would_take` says whether it beat the
    record shown at its start (`ms <= limit_ms + 1500`).
- **prop**: sets `flag = null` (the clear was already kept) and refreshes the crown. `fast_reward_due` says whether
  the +1 piece for a clear within 5:00 is owed; the trigger that pays it only fires on `result`.
- **result**: drops `detail.voided`, so the score counts in the rankings.

The function raises `not_found`, `not_finished`, `already_clear` or `not_a_clear` instead of changing a wrong row.

Without the function, the same by hand, as in the earlier manual restores:

```sql
begin;
update public.slither_runs set result = 'clear', flag = null where id = '<run>' and user_id = '<user>' returning id, kind, ms;
-- or: update public.logic_runs …   (same columns)
-- 새로운 맵 only (the board is still unpublished):
update public.slither_challenges c set published_at = r.finished_at, first_user = r.user_id, first_ms = r.ms, holder = r.user_id, holder_ms = r.ms
  from public.slither_runs r where r.id = '<run>' and c.id = r.challenge_id and r.kind = 'new' and c.published_at is null;
commit;
```

Leave maps and holders alone, except in these cases:
- A 새로운 맵 run: the function or the SQL above publishes its board.
- A 맵 뺏기 run with `would_take = true` where the owner agrees the map should move. The current holder then loses it,
  so check that nobody took it in the meantime with a faster time. By hand:

```sql
-- only after checking: the run beat the record at its start, and the holder now is still the one it beat
insert into public.slither_takeovers (challenge_id, taker, loser) select c.id, r.user_id, c.holder
  from public.slither_runs r join public.slither_challenges c on c.id = r.challenge_id where r.id = '<run>';
update public.slither_challenges c set holder = r.user_id, holder_ms = least(r.ms, c.holder_ms), takeovers = takeovers + 1
  from public.slither_runs r where r.id = '<run>' and c.id = r.challenge_id;
-- logic: update public.logic_boards b set holder = r.user_id, holder_ms = least(r.ms, b.holder_ms), takeovers = takeovers + 1
--          from public.logic_runs r where r.id = '<run>' and b.id = r.board_id;
```

명제 바둑 fast reward, if due and the owner agrees:

```sql
insert into public.piece_grants (user_id, source, day, amount, period)
select user_id, 'prop_fast', day, 1, public.piece_period_of(finished_at) from public.prop_runs where id = '<run>'
on conflict (user_id, source, day) do nothing;
```

## 5. After

- Rankings read these tables directly, so the restored record shows at once. #1 crowns follow on the next
  `icon_tick`; to update them now, run `select public.refresh_game_crowns();`. 명제 바둑's crown is refreshed by the
  function.
- To answer the player, reply to the report mail. Its reply-to is the account email.
- If one cause hits many players (this week's color-link alternate solutions, for example), fix the check, then find
  the other runs it hit with the same query, instead of waiting for each report.
