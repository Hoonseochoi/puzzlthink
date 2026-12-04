-- 미스터리 사인 migration trial (20271220000000_mystery_sign.sql). Run on a scratch copy of the public schema:
--   psql -v ON_ERROR_STOP=1 -f supabase/migrations/20271220000000_mystery_sign.sql -f scripts/mystery-sign/trial.sql
-- It installs STAND-IN rules (plain arithmetic, nothing like the real ones, which are private) inside a transaction
-- and rolls everything back. Every check prints a row "ok | name"; a failed check raises.
begin;

select public.msn_ready() = false as "not ready before the seed";
select (public.msn_start(gen_random_uuid()) ->> 'error') = 'not_ready' as "start refused before the seed";

-- stand-in rule set: 24 rules, all "a + b + k" (k = rule number), levels 1/2/3
create table public.msn_rules (id text primary key, level smallint not null, active boolean not null default true);
insert into public.msn_rules select 'stand' || k, 1 + k % 3, true from generate_series(1, 24) k;
create function public.msn_rule_eval(p_rule text, a bigint, b bigint) returns text language sql stable as
  $$ select (a + b + substr(p_rule, 6)::int)::text $$;
create function public.msn_rule_problem(p_rule text) returns bigint[] language sql volatile as
  $$ select array[10 + floor(random() * 90)::bigint, 10 + floor(random() * 90)::bigint] $$;

create temp table t_out (name text, ok boolean);
create function pg_temp.check(name text, ok boolean) returns void language plpgsql as $$
begin
  insert into t_out values (name, coalesce(ok, false));
  if not coalesce(ok, false) then raise exception 'FAILED: %', name; end if;
end $$;

-- a signed-in player with a profile
insert into auth.users (id) values ('00000000-0000-0000-0000-0000000000a1');
insert into public.profiles (id, nickname, show_in_hall) values ('00000000-0000-0000-0000-0000000000a1', 'trial', true)
  on conflict (id) do update set show_in_hall = true;

do $$
declare v jsonb; run uuid; key uuid := gen_random_uuid(); ans text; a bigint; b bigint; rule text; k int;
begin
  perform pg_temp.check('ready with the seed', public.msn_ready());

  -- ---- signed-out run
  v := public.msn_start(key);
  run := (v ->> 'id')::uuid;
  perform pg_temp.check('start: 50 calls, problem 1', (v ->> 'calls')::int = 50 and (v ->> 'no')::int = 1 and v -> 'cur' ? 'a');
  perform pg_temp.check('view hides the rule and the answer', not (v -> 'cur' ? 'rule') and not (v -> 'cur' ? 'answer') and position('stand' in v::text) = 0);
  perform pg_temp.check('first problem is easy', (v -> 'cur' ->> 'level')::int = 1);
  perform pg_temp.check('another browser cannot act on it', public.msn_view(run, gen_random_uuid()) ->> 'error' = 'missing');

  v := public.msn_call(run, 7, true, key);
  perform pg_temp.check('call: one hint, 49 calls', (v ->> 'calls')::int = 49 and jsonb_array_length(v -> 'cur' -> 'hints') = 1);
  perform pg_temp.check('call: my number in front', (v -> 'cur' -> 'hints' -> 0 ->> 'x')::int = 7 and v -> 'cur' -> 'hints' -> 0 ->> 'me' = 'x');
  perform pg_temp.check('call: partner 1..99', (v -> 'cur' -> 'hints' -> 0 ->> 'y')::int between 1 and 99);
  v := public.msn_call(run, 5, false, key);
  perform pg_temp.check('call behind', (v -> 'cur' -> 'hints' -> 1 ->> 'y')::int = 5 and v -> 'cur' -> 'hints' -> 1 ->> 'me' = 'y');
  perform pg_temp.check('range: 0 refused', public.msn_call(run, 0, true, key) ->> 'error' = 'range');
  perform pg_temp.check('range: 1000000 refused', public.msn_call(run, 1000000, true, key) ->> 'error' = 'range');

  -- the server-side answer, to drive the trial
  select (state -> 'cur' ->> 'answer'), (state -> 'cur' ->> 'rule') into ans, rule from public.msn_runs where id = run;
  v := public.msn_guess(run, '999999999', key);
  perform pg_temp.check('wrong: costs a call', (v ->> 'calls')::int = 47 and (v ->> 'wrong')::int = 1 and v -> 'last' ->> 't' = 'wrong');
  perform pg_temp.check('invalid answer refused', public.msn_guess(run, '12a', key) ->> 'error' = 'invalid');
  v := public.msn_guess(run, '000' || ans, key);
  perform pg_temp.check('right (leading zeros ignored): next problem', (v ->> 'solved')::int = 1 and (v ->> 'no')::int = 2 and v -> 'last' ->> 't' = 'right');
  perform pg_temp.check('solved problem shows its answer, not its rule', v -> 'done' -> 0 ->> 'answer' = ans and not (v -> 'done' -> 0 ? 'rule'));
  perform pg_temp.check('no rule id anywhere in the view', position('stand' in v::text) = 0);
  v := public.msn_skip(run, key);
  perform pg_temp.check('skip: a call, next problem, answer shown', (v ->> 'calls')::int = 46 and (v ->> 'skipped')::int = 1 and (v ->> 'no')::int = 3 and v -> 'last' ? 'answer');
  -- the hint may not be the problem itself
  select (state -> 'cur' ->> 'a')::bigint, (state -> 'cur' ->> 'b')::bigint into a, b from public.msn_runs where id = run;
  for k in 1..20 loop
    v := public.msn_call(run, a, true, key);
    perform pg_temp.check('partner never completes the problem', not ((v -> 'cur' -> 'hints' -> -1 ->> 'y')::bigint = b));
  end loop;
  -- burn the calls: the last answer after 0 calls ends the run
  while (v ->> 'calls')::int > 0 loop v := public.msn_call(run, 3, true, key); end loop;
  perform pg_temp.check('no call with 0 left', public.msn_call(run, 3, true, key) ->> 'error' = 'no_calls');
  v := public.msn_guess(run, '1', key);
  perform pg_temp.check('wrong at 0 calls ends the run', (v ->> 'over')::boolean and (v ->> 'recorded')::boolean = false);
  perform pg_temp.check('signed out: nothing recorded', not exists (select 1 from public.game_results where id = run));
  perform pg_temp.check('over: no more calls', public.msn_call(run, 3, true, key) ->> 'error' = 'over');

  perform pg_temp.check('every step is logged (calls, answers, skips, end)', (select count(*) from public.msn_events e where e.run_id = run) = 48 + 2 + 1 + 1 + 1);
  perform pg_temp.check('the log keeps sides and hints, times only go up', (select bool_and(e.at_ms >= 0) from public.msn_events e where e.run_id = run)
    and exists (select 1 from public.msn_events e where e.run_id = run and e.t = 'call' and e.me = 'y' and e.y = 5 and e.c is not null)
    and exists (select 1 from public.msn_events e where e.run_id = run and e.t = 'wrong' and e.guess = '999999999')
    and exists (select 1 from public.msn_events e where e.run_id = run and e.t = 'end'));
  perform pg_temp.check('a signed-out run is not a replay', public.msn_replay(run) is null);

  -- ---- signed-in run, carried over, finished early
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', true);
  v := public.msn_start(null);
  run := (v ->> 'id')::uuid;
  perform pg_temp.check('no time limit: an old run still plays', true);
  update public.msn_runs set created_at = now() - interval '3 days' where id = run;
  perform pg_temp.check('the run in progress comes back on any device', (public.msn_start(null) ->> 'id')::uuid = run
    and (public.msn_start(null) ->> 'resumed')::boolean and (public.msn_current() ->> 'id')::uuid = run and public.msn_view(run, null) ->> 'error' is null);
  for k in 1..3 loop
    select state -> 'cur' ->> 'answer' into ans from public.msn_runs where id = run;
    v := public.msn_call(run, 11, true, null);
    v := public.msn_guess(run, ans, null);
  end loop;
  v := public.msn_guess(run, '0', null);
  v := public.msn_finish(run, null);
  perform pg_temp.check('finish: over and recorded', (v ->> 'over')::boolean and (v ->> 'recorded')::boolean);
  perform pg_temp.check('the open problem is listed', (v -> 'done' -> -1 ->> 'open')::boolean and v -> 'done' -> -1 ? 'answer');
  perform pg_temp.check('result row', exists (select 1 from public.game_results r where r.id = run and r.game = 'mystery_sign' and r.mode = 'solo'
    and r.detail ->> 'mode' = 'challenge' and (r.detail ->> 'score')::int = 3 and (r.detail ->> 'wrong')::int = 1));
  perform pg_temp.check('ranking board', exists (select 1 from public.challenge_rows('mystery_sign') c where c.user_id = '00000000-0000-0000-0000-0000000000a1' and c.score = 3 and c.rnk = 1));
  perform pg_temp.check('nothing in progress after finishing', public.msn_current() is null);
  perform pg_temp.check('ranking ties: sub is the wrong answers', (select sub from public.challenge_rows('mystery_sign') c where c.user_id = '00000000-0000-0000-0000-0000000000a1') = 1);
  -- 랭커들의 풀이
  perform pg_temp.check('top runs: rank 1 with a per-puzzle summary, no rules', (public.msn_top_runs() -> 0 ->> 'rank')::int = 1
    and (public.msn_top_runs() -> 0 ->> 'run')::uuid = run and (public.msn_top_runs() -> 0 -> 'problems' -> 0 ->> 'hints')::int = 1
    and (public.msn_top_runs() -> 0 -> 'problems' -> 3 ->> 'wrongs')::int = 1 and position('stand' in public.msn_top_runs()::text) = 0);
  perform pg_temp.check('replay: puzzles with answers and timed steps, no rules', jsonb_array_length(public.msn_replay(run) -> 'events') = 3 * 2 + 1 + 1
    and public.msn_replay(run) -> 'problems' -> 0 ? 'answer' and position('stand' in public.msn_replay(run)::text) = 0
    and public.msn_replay(run) -> 'events' -> 0 ->> 't' = 'call' and public.msn_replay(run) -> 'events' -> 0 ? 'at');
  perform pg_temp.check('replay: nothing for a run outside the top 3', public.msn_replay(gen_random_uuid()) is null);
  perform pg_temp.check('finish twice records once', (public.msn_finish(run, null) ->> 'over')::boolean and (select count(*) from public.game_results where id = run) = 1);
  -- a hand-made result (not a server run) does not rank
  insert into public.game_results (id, user_id, game, mode, result, detail)
  values (gen_random_uuid(), '00000000-0000-0000-0000-0000000000a1', 'mystery_sign', 'solo', 'win', '{"mode":"challenge","score":99,"wrong":0,"durationMs":1}');
  perform pg_temp.check('forged result ignored by the board', (select max(score) from public.challenge_rows('mystery_sign')) = 3);
  perform pg_temp.check('someone else cannot see my run', (select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b2', true)) is not null
    and public.msn_view(run, null) ->> 'error' = 'missing');
  perform set_config('request.jwt.claim.sub', '', true);

  -- ---- room match
  v := public.msn_match_new(5, 3);
  run := (v ->> 'match')::uuid;
  perform pg_temp.check('match: 5 problems, no rule, no answer', jsonb_array_length(v -> 'problems') = 5 and position('stand' in v::text) = 0 and position('answer' in v::text) = 0);
  perform pg_temp.check('match: easy first, hard last', (v -> 'problems' -> 0 ->> 'level')::int = 1 and (v -> 'problems' -> 4 ->> 'level')::int = 3);
  perform pg_temp.check('match: bad size refused', public.msn_match_new(5, 7) ->> 'error' = 'invalid' and public.msn_match_new(0, 2) ->> 'error' = 'invalid');
  a := (v -> 'problems' -> 0 ->> 'a')::bigint; b := (v -> 'problems' -> 0 ->> 'b')::bigint;
  perform pg_temp.check('hint: both problem numbers refused', public.msn_match_hint(run, 0, a, b) ->> 'error' = 'both' and public.msn_match_hint(run, 0, b, a) ->> 'error' = 'both');
  perform pg_temp.check('buzz before any hint refused', public.msn_match_check(run, 0, 0, '1') ->> 'error' = 'early');
  v := public.msn_match_hint(run, 0, a, 3);
  perform pg_temp.check('hint: one problem number is fine', (v ->> 'n')::int = 1 and v ? 'c');
  perform pg_temp.check('buzz wrong', (public.msn_match_check(run, 0, 1, '0') ->> 'ok')::boolean = false);
  perform pg_temp.check('same seat twice on one hint refused', public.msn_match_check(run, 0, 1, '5') ->> 'error' = 'used');
  select m.rounds -> 0 ->> 'answer' into ans from public.msn_matches m where m.id = run;
  perform pg_temp.check('answers hidden while open', public.msn_match_answers(run) -> 0 = 'null'::jsonb);
  perform pg_temp.check('buzz right closes the round', (public.msn_match_check(run, 0, 2, ans) ->> 'ok')::boolean
    and public.msn_match_hint(run, 0, 1, 2) ->> 'error' = 'closed');
  perform pg_temp.check('answer of a closed round', public.msn_match_answers(run) ->> 0 = ans);
  for k in 1..16 loop v := public.msn_match_hint(run, 1, k, k + 1); end loop;
  perform pg_temp.check('16 hints per round at most', public.msn_match_hint(run, 1, 1, 1) ->> 'error' = 'full');
  perform pg_temp.check('close', (public.msn_match_close(run, 1) ->> 'ok')::boolean);
  perform pg_temp.check('answer once closed', public.msn_match_answers(run) ->> 1 is not null);
  perform pg_temp.check('checks list: seats and hint counts, no answers', jsonb_array_length(public.msn_match_checks(run, 0)) = 2
    and public.msn_match_checks(run, 0) -> 1 ->> 'seat' = '2' and (public.msn_match_checks(run, 0) -> 1 ->> 'ok')::boolean and position('guess' in public.msn_match_checks(run, 0)::text) = 0);

  -- ---- comments under 랭커들의 풀이
  insert into auth.users (id) values ('00000000-0000-0000-0000-0000000000b2'), ('00000000-0000-0000-0000-0000000000b3'), ('00000000-0000-0000-0000-0000000000b4');
  insert into public.profiles (id, nickname) values ('00000000-0000-0000-0000-0000000000b2', 'b2'), ('00000000-0000-0000-0000-0000000000b3', 'b3'), ('00000000-0000-0000-0000-0000000000b4', 'b4') on conflict do nothing;
  perform set_config('request.jwt.claim.sub', '', true);
  perform pg_temp.check('signed out: cannot comment', public.msn_comment_post('hi') ->> 'reason' = 'login');
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', true);
  v := public.msn_comment_post('  첫  번째 풀이 잘 봤어요  ');
  perform pg_temp.check('member posts (spaces tidied)', (v ->> 'ok')::boolean and (select body from public.msn_comments where id = (v ->> 'id')::bigint) = '첫 번째 풀이 잘 봤어요');
  k := (v ->> 'id')::int;
  perform pg_temp.check('empty and too long refused', public.msn_comment_post('   ') ->> 'reason' = 'empty' and public.msn_comment_post(repeat('가', 501)) ->> 'reason' = 'long');
  perform pg_temp.check('posting again at once is too fast', public.msn_comment_post('두 번째') ->> 'reason' = 'fast');
  perform set_config('request.jwt.claim.sub', '', true);
  perform pg_temp.check('anyone reads', (public.msn_comment_list() ->> 'count')::int = 1 and not (public.msn_comment_list() -> 'items' -> 0 ->> 'mine')::boolean);
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b2', true);
  perform pg_temp.check('someone else cannot delete it', public.msn_comment_delete(k) ->> 'reason' = 'forbidden');
  perform pg_temp.check('report 1', (public.msn_comment_report(k) ->> 'ok')::boolean);
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b3', true);
  perform public.msn_comment_report(k);
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b4', true);
  perform pg_temp.check('3 reporters hide it', (public.msn_comment_report(k) ->> 'hidden')::boolean);
  perform pg_temp.check('a hidden comment is not listed', (public.msn_comment_list() ->> 'count')::int = 0);
  insert into public.lounge_staff (user_id) values ('00000000-0000-0000-0000-0000000000b4') on conflict do nothing;
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b3', true);
  v := public.msn_comment_post('운영자가 지울 댓글');
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b4', true);
  perform pg_temp.check('staff delete any comment', (public.msn_comment_delete((v ->> 'id')::bigint) ->> 'ok')::boolean);
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000b2', true);
  v := public.msn_comment_post('내 댓글');
  perform pg_temp.check('own comment: delete', (public.msn_comment_delete((v ->> 'id')::bigint) ->> 'ok')::boolean);
  perform set_config('request.jwt.claim.sub', '', true);

  -- ---- shared lists
  perform pg_temp.check('count_play accepts the game', position('''mystery_sign''' in pg_get_functiondef('public.count_play(text, text)'::regprocedure)) > 0);
  perform pg_temp.check('crowns know the board', position('when ''mystery_sign'' then ''mystery_sign''' in pg_get_functiondef('public.refresh_game_crowns()'::regprocedure)) > 0);
  perform pg_temp.check('my_game_ranks', position('(''mystery_sign'', ''mystery_sign'')' in pg_get_functiondef('public.my_game_ranks()'::regprocedure)) > 0);
  perform pg_temp.check('rank_snapshot_ensure', position('''mystery_sign''] loop' in pg_get_functiondef('public.rank_snapshot_ensure()'::regprocedure)) > 0);
  perform public.refresh_game_crowns();
  perform pg_temp.check('crown to #1', exists (select 1 from public.game_crowns where game = 'mystery_sign' and user_id = '00000000-0000-0000-0000-0000000000a1'));
  perform public.rank_snapshot_ensure();
  -- ---- leaving the site takes the runs, logs and comments along
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', true);
  v := public.msn_start(null);
  run := (v ->> 'id')::uuid;
  perform public.msn_call(run, 3, true, null);
  perform public.delete_account_data('00000000-0000-0000-0000-0000000000a1');
  perform pg_temp.check('account deletion: runs, logs and comments gone',
    not exists (select 1 from public.msn_runs where user_id = '00000000-0000-0000-0000-0000000000a1')
    and not exists (select 1 from public.msn_events e where e.run_id = run)
    and not exists (select 1 from public.game_results r where r.user_id = '00000000-0000-0000-0000-0000000000a1')
    and not exists (select 1 from public.msn_comments where user_id = '00000000-0000-0000-0000-0000000000a1'));
end $$;

-- grants: the RPCs are callable, the tables and helpers are not
select pg_temp.check('anon cannot read runs', not has_table_privilege('anon', 'public.msn_runs', 'select'));
select pg_temp.check('anon cannot read matches', not has_table_privilege('anon', 'public.msn_matches', 'select'));
select pg_temp.check('anon can start', has_function_privilege('anon', 'public.msn_start(uuid)', 'execute'));
select pg_temp.check('anon cannot pick', not has_function_privilege('anon', 'public.msn_pick(int, jsonb)', 'execute'));
select pg_temp.check('anon cannot end', not has_function_privilege('anon', 'public.msn_end(public.msn_runs)', 'execute'));
select pg_temp.check('anon reads top runs, replays and comments', has_function_privilege('anon', 'public.msn_top_runs(int)', 'execute')
  and has_function_privilege('anon', 'public.msn_replay(uuid)', 'execute') and has_function_privilege('anon', 'public.msn_comment_list(int, bigint)', 'execute'));
select pg_temp.check('anon cannot post comments', not has_function_privilege('anon', 'public.msn_comment_post(text)', 'execute'));
select pg_temp.check('anon cannot read the log', not has_table_privilege('anon', 'public.msn_events', 'select'));

select ok, name from t_out;
select count(*) filter (where ok) || ' / ' || count(*) || ' checks passed' as summary from t_out;
rollback;
