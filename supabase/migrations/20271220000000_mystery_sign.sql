-- 미스터리 사인 (mystery_sign, page /mystery-sign): a hidden-rule number game.
--
-- The rules are NOT in this repository. They live in a private seed applied by hand, which creates
--   public.msn_rules (id, level 1–3, active, ...)   and   public.msn_rule_eval(rule text, a bigint, b bigint) -> text,
--   public.msn_rule_problem(rule text) -> bigint[] (a fresh {a, b}).
-- Everything below only calls them by name, at run time (plpgsql), so this file applies without them; until the seed is
-- in, msn_ready() is false and the page says the game is being prepared. Rule ids never leave the server: the views
-- below strip them, and the result screens show problems, hints and answers only.
--
-- 1. Challenge (solo): msn_runs + msn_start / msn_current / msn_call / msn_guess / msn_skip / msn_finish / msn_view.
--    50 calls per run (msn_max_calls). A call = one hint: the player's number (front or back, their choice) and a random
--    1–99 partner. A wrong answer or a skip also costs one call. With no calls left the player may still answer once; a
--    wrong answer, a skip or msn_finish then ends the run. No time limit and no anti-cheat watching: a run waits on the
--    server, and a signed-in player has one run in progress at a time, carried to any device (msn_start gives it back).
--    Score = problems solved; ties: fewer wrong answers, then whoever finished first (the time taken is kept for
--    reference only). Finished runs of signed-in players go to game_results (id = run id, mode 'solo', detail.mode
--    'challenge'); the board 'mystery_sign' (challenge_rows, all time like the other challenge boards) only counts
--    results whose id is a finished msn_runs row. Every call, answer and skip is logged in msn_events (run id only).
-- 2. Rooms (2–6 friends): the room's host browser runs the flow over Realtime like every other room; the server only
--    holds the problems (msn_matches): msn_match_new deals them, msn_match_hint computes a hint (16 per round at most,
--    never the problem itself), msn_match_check checks one buzz, sent by the buzzing player's own browser (one per
--    seat per hint count, so nobody can sweep answers; the answer never passes through the host), msn_match_checks
--    lets the host confirm it, msn_match_answers gives the answers of closed rounds, for the end screen.
-- 3. 랭커들의 풀이: msn_top_runs (top 3 with a per-puzzle summary) and msn_replay (one top-3 run step by step), open to
--    everyone, finished runs only, no rules. Comments below them (msn_comment_*) follow the 개발 노트 comments.
--    delete_account_data removes the account's runs, logs and comments (and the foreign keys cascade from auth.users).
-- 4. Shared lists (order-independent, like 20271218500000_choice_holdem.sql): the game CHECKs, count_play,
--    challenge_rows, my_game_ranks, rank_mission_tick, rank_snapshot_ensure, refresh_game_crowns, delete_account_data.
--    Running it twice changes nothing.
--
-- Trial: scripts/mystery-sign/trial.sql (begin … rollback, with a stand-in rule set so no real rule is needed).

-- ------------------------------------------------------------------ 1. challenge runs
create table if not exists public.msn_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  client_key uuid,
  state jsonb not null,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists msn_runs_user_idx on public.msn_runs (user_id, created_at desc);
-- one run in progress per signed-in player (it carries over to any device)
create unique index if not exists msn_runs_one_open on public.msn_runs (user_id) where finished_at is null and user_id is not null;
alter table public.msn_runs enable row level security;
revoke all on table public.msn_runs from public, anon, authenticated;

-- What a player did, in order, for the 「랭커들의 풀이」 replay. Linked to the run only (the run holds the user id);
-- no names, e-mails or addresses. at_ms = ms since the run began.
create table if not exists public.msn_events (
  run_id uuid not null references public.msn_runs(id) on delete cascade,
  seq int not null,
  at_ms bigint not null,
  no int not null,                    -- puzzle number in the run
  t text not null check (t in ('call', 'right', 'wrong', 'skip', 'end')),
  x bigint, y bigint, me text,        -- a call: x ★ y, `me` = the side the player chose ('x' or 'y')
  c text,                             -- a call: the hint
  guess text,                         -- right / wrong: the answer given; skip: the answer shown
  primary key (run_id, seq)
);
alter table public.msn_events enable row level security;
revoke all on table public.msn_events from public, anon, authenticated;

-- Calls per run.
create or replace function public.msn_max_calls() returns int language sql immutable as $$ select 50 $$;

-- Whether the private rule seed is in (and has enough active rules for a run).
create or replace function public.msn_ready() returns boolean
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare n int;
begin
  if to_regclass('public.msn_rules') is null or to_regprocedure('public.msn_rule_eval(text, bigint, bigint)') is null
     or to_regprocedure('public.msn_rule_problem(text)') is null then
    return false;
  end if;
  execute 'select count(*) from public.msn_rules where active' into n;
  return n >= 20;
end $$;

-- The level of the k-th problem of a run: easy first, then mostly normal, then mostly hard.
create or replace function public.msn_level_for(k int) returns int
language sql volatile set search_path = public, pg_temp as $$
  select case
    when k <= 2 then 1
    when k <= 4 then case when random() < 0.4 then 1 else 2 end
    when k <= 7 then case when random() < 0.75 then 2 else 3 end
    when k <= 10 then case when random() < 0.5 then 2 else 3 end
    else case when random() < 0.3 then 2 else 3 end
  end $$;

-- A new problem: a rule of the wanted level not in p_seen (else any unseen, else any), its numbers and answer.
-- Returns {rule, level, a, b, answer} (rule and answer stay on the server).
create or replace function public.msn_pick(p_level int, p_seen jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r text; lv int; ab bigint[]; ans text;
begin
  execute 'select id, level from public.msn_rules where active and level = $1 and not ($2 ? id) order by random() limit 1'
    into r, lv using p_level, coalesce(p_seen, '[]'::jsonb);
  if r is null then
    execute 'select id, level from public.msn_rules where active and not ($1 ? id) order by abs(level - $2), random() limit 1'
      into r, lv using coalesce(p_seen, '[]'::jsonb), p_level;
  end if;
  if r is null then
    execute 'select id, level from public.msn_rules where active order by random() limit 1' into r, lv;
  end if;
  if r is null then return null; end if;
  execute 'select public.msn_rule_problem($1)' into ab using r;
  execute 'select public.msn_rule_eval($1, $2, $3)' into ans using r, ab[1], ab[2];
  return jsonb_build_object('rule', r, 'level', lv, 'a', ab[1], 'b', ab[2], 'answer', ans);
end $$;

-- What the browser may see: no rule ids anywhere, no answer of the problem being played.
create or replace function public.msn_run_view(p_id uuid, s jsonb) returns jsonb
language sql stable set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'id', p_id, 'over', coalesce((s ->> 'over')::boolean, false), 'calls', (s ->> 'calls')::int, 'maxCalls', public.msn_max_calls(),
    'solved', (s ->> 'solved')::int, 'wrong', (s ->> 'wrong')::int, 'skipped', (s ->> 'skipped')::int,
    'no', (s ->> 'no')::int, 'startedAt', (s ->> 'startedAt')::bigint, 'endedAt', (s ->> 'endedAt')::bigint,
    'cur', case when s -> 'cur' is null or jsonb_typeof(s -> 'cur') = 'null' then null
                else (s -> 'cur') - 'rule' - 'answer' end,
    'done', coalesce((select jsonb_agg(d - 'rule' order by i) from jsonb_array_elements(s -> 'done') with ordinality x(d, i)), '[]'::jsonb),
    'last', s -> 'last', 'recorded', coalesce((s ->> 'recorded')::boolean, false))
$$;

-- Appends one step to the run's log.
create or replace function public.msn_log(p_run uuid, s jsonb, p_t text, p_x bigint default null, p_y bigint default null,
  p_me text default null, p_c text default null, p_guess text default null) returns void
language sql volatile security definer set search_path = public, pg_temp as $$
  insert into public.msn_events (run_id, seq, at_ms, no, t, x, y, me, c, guess)
  select p_run, coalesce(max(e.seq), 0) + 1,
         greatest(0, (extract(epoch from clock_timestamp()) * 1000)::bigint - (s ->> 'startedAt')::bigint),
         (s ->> 'no')::int, p_t, p_x, p_y, p_me, p_c, p_guess
    from public.msn_events e where e.run_id = p_run
$$;

-- Ends a run (idempotent) and records it for a signed-in player. The time it took is kept for reference only.
create or replace function public.msn_end(p_run public.msn_runs) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare s jsonb := p_run.state; now_ms bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
        uid uuid := coalesce(p_run.user_id, auth.uid()); dur bigint; recorded boolean := false;
begin
  if coalesce((s ->> 'over')::boolean, false) then return s; end if;
  if s -> 'cur' is not null and jsonb_typeof(s -> 'cur') <> 'null' then   -- the problem left open is shown with its answer
    s := s || jsonb_build_object('done', (s -> 'done') || ((s -> 'cur') || jsonb_build_object('solved', false, 'open', true)));
  end if;
  perform public.msn_log(p_run.id, s, 'end');
  dur := now_ms - (s ->> 'startedAt')::bigint;
  s := (s - 'cur') || jsonb_build_object('over', true, 'endedAt', now_ms, 'cur', null);
  if uid is not null and exists (select 1 from public.profiles p where p.id = uid) then
    -- a signed-out run finished signed in counts for that player, unless they already have one in progress
    if p_run.user_id is null and exists (select 1 from public.msn_runs r where r.user_id = uid and r.finished_at is null and r.id <> p_run.id) then
      uid := null;
    else
      insert into public.game_results (id, user_id, game, mode, result, detail)
      values (p_run.id, uid, 'mystery_sign', 'solo', case when (s ->> 'solved')::int > 0 then 'win' else 'loss' end,
              jsonb_build_object('mode', 'challenge', 'score', (s ->> 'solved')::int, 'wrong', (s ->> 'wrong')::int,
                                 'skipped', (s ->> 'skipped')::int, 'calls', public.msn_max_calls(), 'durationMs', dur))
      on conflict (id) do nothing;
      recorded := found;
    end if;
  end if;
  s := s || jsonb_build_object('recorded', recorded);
  update public.msn_runs set state = s, finished_at = now(), user_id = coalesce(user_id, uid) where id = p_run.id;
  return s;
end $$;

-- Starts a run, or gives back the one in progress (a signed-in player has at most one, on any device).
-- p_key: this browser's key (signed-out players act on their run with it).
create or replace function public.msn_start(p_key uuid default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare id uuid := gen_random_uuid(); s jsonb; cur jsonb; now_ms bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
        open_run public.msn_runs;
begin
  if not public.msn_ready() then return jsonb_build_object('error', 'not_ready'); end if;
  if auth.uid() is null and p_key is null then return jsonb_build_object('error', 'key'); end if;
  if auth.uid() is not null then
    select * into open_run from public.msn_runs where user_id = auth.uid() and finished_at is null limit 1;
    if found then return public.msn_run_view(open_run.id, open_run.state) || jsonb_build_object('resumed', true); end if;
  end if;
  -- signed-out runs nobody came back to for a month are dropped (they were never going to count)
  delete from public.msn_runs where user_id is null and finished_at is null and created_at < now() - interval '30 days';
  cur := public.msn_pick(public.msn_level_for(1), '[]'::jsonb);
  if cur is null then return jsonb_build_object('error', 'not_ready'); end if;
  s := jsonb_build_object('calls', public.msn_max_calls(), 'solved', 0, 'wrong', 0, 'skipped', 0, 'no', 1, 'startedAt', now_ms, 'endedAt', null,
    'cur', cur || jsonb_build_object('hints', '[]'::jsonb, 'wrongs', '[]'::jsonb), 'done', '[]'::jsonb,
    'seen', jsonb_build_array(cur ->> 'rule'), 'over', false, 'last', null);
  insert into public.msn_runs (id, user_id, client_key, state) values (id, auth.uid(), case when auth.uid() is null then p_key end, s);
  perform public.count_play('mystery_sign', 'solo');
  return public.msn_run_view(id, s);
end $$;

-- The signed-in player's run in progress (any device), or null.
create or replace function public.msn_current() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select public.msn_run_view(r.id, r.state) from public.msn_runs r
   where auth.uid() is not null and r.user_id = auth.uid() and r.finished_at is null limit 1
$$;

-- Loads a run the caller may act on (locked), or null.
create or replace function public.msn_own(p_run uuid, p_key uuid) returns public.msn_runs
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.msn_runs;
begin
  select * into r from public.msn_runs where id = p_run for update;
  if not found then return null; end if;
  if r.user_id is not null and r.user_id is distinct from auth.uid() then return null; end if;
  if r.user_id is null and r.client_key is distinct from p_key and auth.uid() is null then return null; end if;
  return r;
end $$;

-- The next problem after the current one is done (solved or skipped).
create or replace function public.msn_advance(s jsonb, p_solved boolean) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare nxt jsonb; k int := (s ->> 'no')::int + 1;
begin
  s := s || jsonb_build_object('done', (s -> 'done') || ((s -> 'cur') || jsonb_build_object('solved', p_solved)));
  nxt := public.msn_pick(public.msn_level_for(k), s -> 'seen');
  return s || jsonb_build_object('no', k, 'seen', (s -> 'seen') || to_jsonb(nxt ->> 'rule'),
    'cur', nxt || jsonb_build_object('hints', '[]'::jsonb, 'wrongs', '[]'::jsonb));
end $$;

-- A run never times out: it waits for its player.
create or replace function public.msn_view(p_run uuid, p_key uuid default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.msn_runs;
begin
  r := public.msn_own(p_run, p_key);
  if r.id is null then return jsonb_build_object('error', 'missing'); end if;
  return public.msn_run_view(r.id, r.state);
end $$;

-- One hint: the player's number p_n in front (p_front) or behind, a random 1–99 partner on the other side.
create or replace function public.msn_call(p_run uuid, p_n bigint, p_front boolean, p_key uuid default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.msn_runs; s jsonb; cur jsonb; partner bigint; x bigint; y bigint; c text; a bigint; b bigint;
begin
  r := public.msn_own(p_run, p_key);
  if r.id is null then return jsonb_build_object('error', 'missing'); end if;
  s := r.state;
  if coalesce((s ->> 'over')::boolean, false) then return public.msn_run_view(r.id, s) || jsonb_build_object('error', 'over'); end if;
  if (s ->> 'calls')::int <= 0 then return public.msn_run_view(r.id, s) || jsonb_build_object('error', 'no_calls'); end if;
  if p_n is null or p_n < 1 or p_n > 999999 then return public.msn_run_view(r.id, s) || jsonb_build_object('error', 'range'); end if;
  cur := s -> 'cur'; a := (cur ->> 'a')::bigint; b := (cur ->> 'b')::bigint;
  -- the partner never makes the hint the problem itself (both problem numbers in one hint)
  loop
    partner := 1 + floor(random() * 99)::bigint;
    exit when not ((p_n = a and partner = b) or (p_n = b and partner = a));
  end loop;
  if p_front then x := p_n; y := partner; else x := partner; y := p_n; end if;
  execute 'select public.msn_rule_eval($1, $2, $3)' into c using cur ->> 'rule', x, y;
  cur := jsonb_set(cur, '{hints}', (cur -> 'hints') || jsonb_build_object('x', x, 'y', y, 'c', c, 'me', case when p_front then 'x' else 'y' end));
  perform public.msn_log(r.id, s, 'call', x, y, case when p_front then 'x' else 'y' end, c);
  s := s || jsonb_build_object('cur', cur, 'calls', (s ->> 'calls')::int - 1, 'last', jsonb_build_object('t', 'hint', 'x', x, 'y', y, 'c', c));
  update public.msn_runs set state = s where id = r.id;
  return public.msn_run_view(r.id, s);
end $$;

-- Answers the current problem. Wrong: one call (with none left, the run ends).
create or replace function public.msn_guess(p_run uuid, p_answer text, p_key uuid default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.msn_runs; s jsonb; cur jsonb; g text := btrim(coalesce(p_answer, ''));
begin
  r := public.msn_own(p_run, p_key);
  if r.id is null then return jsonb_build_object('error', 'missing'); end if;
  s := r.state;
  if coalesce((s ->> 'over')::boolean, false) then return public.msn_run_view(r.id, s) || jsonb_build_object('error', 'over'); end if;
  if g !~ '^[0-9]{1,24}$' then return public.msn_run_view(r.id, s) || jsonb_build_object('error', 'invalid'); end if;
  g := coalesce(nullif(ltrim(g, '0'), ''), '0');
  cur := s -> 'cur';
  if g = cur ->> 'answer' then
    perform public.msn_log(r.id, s, 'right', p_guess => g);
    s := public.msn_advance(s || jsonb_build_object('solved', (s ->> 'solved')::int + 1), true);
    s := s || jsonb_build_object('last', jsonb_build_object('t', 'right', 'answer', g));
  else
    perform public.msn_log(r.id, s, 'wrong', p_guess => g);
    cur := jsonb_set(cur, '{wrongs}', (cur -> 'wrongs') || to_jsonb(g));
    s := s || jsonb_build_object('cur', cur, 'wrong', (s ->> 'wrong')::int + 1, 'last', jsonb_build_object('t', 'wrong', 'guess', g));
    if (s ->> 'calls')::int <= 0 then
      update public.msn_runs set state = s where id = r.id;
      r.state := s;
      return public.msn_run_view(r.id, public.msn_end(r));
    end if;
    s := s || jsonb_build_object('calls', (s ->> 'calls')::int - 1);
  end if;
  update public.msn_runs set state = s where id = r.id;
  return public.msn_run_view(r.id, s);
end $$;

-- Moves on without solving: one call (with none left, the run ends).
create or replace function public.msn_skip(p_run uuid, p_key uuid default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.msn_runs; s jsonb;
begin
  r := public.msn_own(p_run, p_key);
  if r.id is null then return jsonb_build_object('error', 'missing'); end if;
  s := r.state;
  if coalesce((s ->> 'over')::boolean, false) then return public.msn_run_view(r.id, s) || jsonb_build_object('error', 'over'); end if;
  if (s ->> 'calls')::int <= 0 then return public.msn_run_view(r.id, public.msn_end(r)); end if;
  perform public.msn_log(r.id, s, 'skip', p_guess => s -> 'cur' ->> 'answer');
  s := public.msn_advance(s || jsonb_build_object('skipped', (s ->> 'skipped')::int + 1, 'calls', (s ->> 'calls')::int - 1), false);
  s := s || jsonb_build_object('last', jsonb_build_object('t', 'skip', 'answer', (s -> 'done' -> -1) ->> 'answer'));
  update public.msn_runs set state = s where id = r.id;
  return public.msn_run_view(r.id, s);
end $$;

create or replace function public.msn_finish(p_run uuid, p_key uuid default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.msn_runs;
begin
  r := public.msn_own(p_run, p_key);
  if r.id is null then return jsonb_build_object('error', 'missing'); end if;
  return public.msn_run_view(r.id, public.msn_end(r));
end $$;

-- ------------------------------------------------------------------ 2. room matches
create table if not exists public.msn_matches (
  id uuid primary key default gen_random_uuid(),
  players int not null check (players between 2 and 6),
  rounds jsonb not null,   -- [{rule, level, a, b, answer, hints: [{x, y, c}], checks: [{seat, at, ok}], closed}]
  created_at timestamptz not null default now()
);
alter table public.msn_matches enable row level security;
revoke all on table public.msn_matches from public, anon, authenticated;

-- Deals p_rounds problems (easy first, hard last). Returns {match, problems: [{a, b, level}]}.
create or replace function public.msn_match_new(p_rounds int, p_players int) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare id uuid := gen_random_uuid(); rounds jsonb := '[]'::jsonb; seen jsonb := '[]'::jsonb; p jsonb; lv int; pos numeric;
begin
  if not public.msn_ready() then return jsonb_build_object('error', 'not_ready'); end if;
  if p_rounds is null or p_rounds < 1 or p_rounds > 15 or p_players is null or p_players < 2 or p_players > 6 then
    return jsonb_build_object('error', 'invalid');
  end if;
  delete from public.msn_matches where created_at < now() - interval '2 days';
  for i in 0..p_rounds - 1 loop
    pos := case when p_rounds = 1 then 0.5 else i::numeric / (p_rounds - 1) end;
    lv := case when pos < 0.25 then 1 when pos > 0.75 then 3 else 2 end;
    p := public.msn_pick(lv, seen);
    if p is null then return jsonb_build_object('error', 'not_ready'); end if;
    seen := seen || to_jsonb(p ->> 'rule');
    rounds := rounds || (p || jsonb_build_object('hints', '[]'::jsonb, 'checks', '[]'::jsonb, 'closed', false));
  end loop;
  insert into public.msn_matches (id, players, rounds) values (id, p_players, rounds);
  return jsonb_build_object('match', id, 'problems',
    (select jsonb_agg(jsonb_build_object('a', r -> 'a', 'b', r -> 'b', 'level', r -> 'level') order by i) from jsonb_array_elements(rounds) with ordinality x(r, i)));
end $$;

-- One hint for round p_round (0-based): {c, n} where n is the hint count after it, or {error}.
create or replace function public.msn_match_hint(p_match uuid, p_round int, p_x bigint, p_y bigint) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare m public.msn_matches; r jsonb; c text; a bigint; b bigint;
begin
  select * into m from public.msn_matches where id = p_match for update;
  if not found then return jsonb_build_object('error', 'missing'); end if;
  r := m.rounds -> p_round;
  if r is null then return jsonb_build_object('error', 'round'); end if;
  if (r ->> 'closed')::boolean then return jsonb_build_object('error', 'closed'); end if;
  if jsonb_array_length(r -> 'hints') >= 16 then return jsonb_build_object('error', 'full'); end if;
  if p_x is null or p_y is null or least(p_x, p_y) < 1 or greatest(p_x, p_y) > 999999 then return jsonb_build_object('error', 'range'); end if;
  a := (r ->> 'a')::bigint; b := (r ->> 'b')::bigint;
  if (p_x = a and p_y = b) or (p_x = b and p_y = a) then return jsonb_build_object('error', 'both'); end if;
  execute 'select public.msn_rule_eval($1, $2, $3)' into c using r ->> 'rule', p_x, p_y;
  r := jsonb_set(r, '{hints}', (r -> 'hints') || jsonb_build_object('x', p_x, 'y', p_y, 'c', c));
  update public.msn_matches set rounds = jsonb_set(rounds, array[p_round::text], r) where id = m.id;
  return jsonb_build_object('c', c, 'n', jsonb_array_length(r -> 'hints'));
end $$;

-- One buzz: seat p_seat answers round p_round. Each seat gets one answer per hint count (after the first hint).
-- A right answer closes the round. Returns {ok} or {error}.
create or replace function public.msn_match_check(p_match uuid, p_round int, p_seat int, p_guess text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare m public.msn_matches; r jsonb; n int; g text := btrim(coalesce(p_guess, '')); ok boolean;
begin
  select * into m from public.msn_matches where id = p_match for update;
  if not found then return jsonb_build_object('error', 'missing'); end if;
  r := m.rounds -> p_round;
  if r is null then return jsonb_build_object('error', 'round'); end if;
  if (r ->> 'closed')::boolean then return jsonb_build_object('error', 'closed'); end if;
  if p_seat is null or p_seat < 0 or p_seat >= 6 then return jsonb_build_object('error', 'seat'); end if;
  n := jsonb_array_length(r -> 'hints');
  if n < 1 then return jsonb_build_object('error', 'early'); end if;
  if exists (select 1 from jsonb_array_elements(r -> 'checks') k where (k ->> 'seat')::int = p_seat and (k ->> 'at')::int = n) then
    return jsonb_build_object('error', 'used');
  end if;
  if (select count(*) from jsonb_array_elements(r -> 'checks') k where (k ->> 'at')::int = n) >= m.players then
    return jsonb_build_object('error', 'used');
  end if;
  if g !~ '^[0-9]{1,24}$' then return jsonb_build_object('error', 'invalid'); end if;
  g := coalesce(nullif(ltrim(g, '0'), ''), '0');
  ok := g = r ->> 'answer';
  r := jsonb_set(r, '{checks}', (r -> 'checks') || jsonb_build_object('seat', p_seat, 'at', n, 'ok', ok));
  if ok then r := r || jsonb_build_object('closed', true); end if;
  update public.msn_matches set rounds = jsonb_set(rounds, array[p_round::text], r) where id = m.id;
  return jsonb_build_object('ok', ok);
end $$;

-- Closes a round nobody solved (out of hints, or the game ended).
create or replace function public.msn_match_close(p_match uuid, p_round int) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare m public.msn_matches;
begin
  select * into m from public.msn_matches where id = p_match for update;
  if not found or m.rounds -> p_round is null then return jsonb_build_object('error', 'missing'); end if;
  update public.msn_matches set rounds = jsonb_set(rounds, array[p_round::text, 'closed'], 'true'::jsonb) where id = m.id;
  return jsonb_build_object('ok', true);
end $$;

-- The buzzes of a round so far ({seat, at, ok}, no answers): the room's host checks a player's "I answered" against it.
create or replace function public.msn_match_checks(p_match uuid, p_round int) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((select m.rounds -> p_round -> 'checks' from public.msn_matches m where m.id = p_match), '[]'::jsonb)
$$;

-- The answers of the closed rounds (null for a round still open): for the end screen.
create or replace function public.msn_match_answers(p_match uuid) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(case when (r ->> 'closed')::boolean then r -> 'answer' else 'null'::jsonb end order by i), '[]'::jsonb)
    from public.msn_matches m, jsonb_array_elements(m.rounds) with ordinality x(r, i) where m.id = p_match
$$;

-- ------------------------------------------------------------------ 3. 랭커들의 풀이 (top runs, replays) and comments
-- The best finished run of each player on the board, ranked like challenge_rows('mystery_sign'): solved desc, wrong
-- answers asc, then whoever finished first. Players hidden from the hall are left out.
create or replace function public.msn_best_runs() returns table (user_id uuid, run_id uuid, score int, wrong int, played_at timestamptz, rnk int)
language sql stable security definer set search_path = public, pg_temp as $$
  with best as (
    select distinct on (r.user_id) r.user_id, r.id, (r.detail ->> 'score')::int as score, (r.detail ->> 'wrong')::int as wrong, r.played_at
      from public.game_results r join public.msn_runs m on m.id = r.id and m.finished_at is not null
     where r.game = 'mystery_sign' and r.mode = 'solo' and r.detail ->> 'mode' = 'challenge' and not (r.detail ? 'voided')
       and (r.detail ->> 'score') ~ '^[0-9]{1,3}$' and (r.detail ->> 'wrong') ~ '^[0-9]{1,4}$' and (r.detail ->> 'score')::int > 0
     order by r.user_id, (r.detail ->> 'score')::int desc, (r.detail ->> 'wrong')::int asc, r.played_at
  )
  select b.user_id, b.id, b.score, b.wrong, b.played_at, (row_number() over (order by b.score desc, b.wrong asc, b.played_at))::int
    from best b join public.profiles p on p.id = b.user_id where p.show_in_hall
$$;

-- The top runs (1–3 by default) with a per-puzzle summary: no rules, just puzzles, answers, hints used and wrong answers.
create or replace function public.msn_top_runs(p_limit int default 3) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'rank', b.rnk, 'run', b.run_id, 'score', b.score, 'wrong', b.wrong, 'at', (extract(epoch from b.played_at) * 1000)::bigint,
      'nickname', case when n.nick is null or public.name_problem(n.nick, b.user_id) is not null then null else n.nick end,
      'problems', (select coalesce(jsonb_agg(jsonb_build_object(
          'no', i, 'a', d -> 'a', 'b', d -> 'b', 'level', d -> 'level', 'answer', d -> 'answer',
          'solved', coalesce((d ->> 'solved')::boolean, false), 'open', coalesce((d ->> 'open')::boolean, false),
          'hints', jsonb_array_length(coalesce(d -> 'hints', '[]'::jsonb)), 'wrongs', jsonb_array_length(coalesce(d -> 'wrongs', '[]'::jsonb))) order by i), '[]'::jsonb)
        from jsonb_array_elements(m.state -> 'done') with ordinality x(d, i))) order by b.rnk), '[]'::jsonb)
    from public.msn_best_runs() b
    join public.msn_runs m on m.id = b.run_id
    cross join lateral (select public.member_nick(b.user_id) as nick) n
   where b.rnk <= least(greatest(coalesce(p_limit, 3), 1), 10)
$$;

-- One top-3 run, step by step, for the replay: the puzzles (with answers) and every call, answer and skip with its time.
-- Only finished runs among the current top 3; nothing else is served.
create or replace function public.msn_replay(p_run uuid) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select jsonb_build_object(
      'run', m.id, 'rank', b.rnk, 'score', b.score, 'wrong', b.wrong,
      'nickname', case when n.nick is null or public.name_problem(n.nick, b.user_id) is not null then null else n.nick end,
      'problems', (select coalesce(jsonb_agg(jsonb_build_object('no', i, 'a', d -> 'a', 'b', d -> 'b', 'level', d -> 'level', 'answer', d -> 'answer',
          'solved', coalesce((d ->> 'solved')::boolean, false), 'open', coalesce((d ->> 'open')::boolean, false)) order by i), '[]'::jsonb)
        from jsonb_array_elements(m.state -> 'done') with ordinality x(d, i)),
      'events', (select coalesce(jsonb_agg(jsonb_build_object('seq', e.seq, 'at', e.at_ms, 'no', e.no, 't', e.t, 'x', e.x, 'y', e.y, 'me', e.me,
          'c', e.c, 'guess', e.guess) order by e.seq), '[]'::jsonb) from public.msn_events e where e.run_id = m.id))
    from public.msn_best_runs() b
    join public.msn_runs m on m.id = b.run_id and m.finished_at is not null
    cross join lateral (select public.member_nick(b.user_id) as nick) n
   where b.run_id = p_run and b.rnk <= 3
$$;

-- Comments under 「랭커들의 풀이」: the 개발 노트 comments' rules (20271219600000_devlog_comments.sql) on their own table.
-- Anyone reads; members write (500 characters, the 라운지 word and personal-info filter, chat bans, rate limits, no
-- repeats), delete their own, report others (3 reporters hide a comment; 3 against one member in an hour = 10-minute
-- chat ban); 라운지 staff delete any.
create table if not exists public.msn_comments (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  norm text not null default '',
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists msn_comments_live_idx on public.msn_comments (id desc) where not hidden;
create index if not exists msn_comments_user_idx on public.msn_comments (user_id, created_at desc);
create table if not exists public.msn_comment_reports (
  comment_id bigint not null references public.msn_comments(id) on delete cascade,
  reporter uuid not null references auth.users(id) on delete cascade,
  reported_user uuid references auth.users(id) on delete set null,
  counted boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (comment_id, reporter)
);
create index if not exists msn_comment_reports_user on public.msn_comment_reports (reported_user, created_at desc);
alter table public.msn_comments enable row level security;
alter table public.msn_comment_reports enable row level security;
revoke all on table public.msn_comments, public.msn_comment_reports from public, anon, authenticated;

create or replace function public.msn_comment_list(p_limit int default 50, p_after bigint default 0) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  with live as (
    select c.* from public.msn_comments c where not c.hidden
  ), page as (
    select l.id, l.user_id, l.body, l.created_at, public.member_nick(l.user_id) as nick
      from live l
     where l.id > coalesce(p_after, 0)
     order by l.id
     limit least(greatest(coalesce(p_limit, 50), 1), 100)
  )
  select jsonb_build_object(
    'count', (select count(*) from live),
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'id', p.id,
        'nickname', case when p.nick is null or public.name_problem(p.nick, p.user_id) is not null then null else p.nick end,
        'staff', exists (select 1 from public.lounge_staff s where s.user_id = p.user_id),
        'body', p.body,
        'at', (extract(epoch from p.created_at) * 1000)::bigint,
        'mine', coalesce(p.user_id = auth.uid(), false)) order by p.id) from page p), '[]'::jsonb),
    'me', jsonb_build_object(
        'member', auth.uid() is not null,
        'staff', exists (select 1 from public.lounge_staff s where s.user_id = auth.uid()),
        'banned_until', (select b.until from public.lounge_bans b where b.user_id = auth.uid() and b.until > now())));
$$;

create or replace function public.msn_comment_post(p_body text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  v_body text := btrim(regexp_replace(coalesce(p_body, ''), '[\s​‌‍﻿]+', ' ', 'g'));
  v_norm text;
  v_staff boolean;
  ban timestamptz;
  last_at timestamptz;
  bad text;
  new_id bigint;
begin
  if me is null then return jsonb_build_object('ok', false, 'reason', 'login'); end if;
  if v_body = '' then return jsonb_build_object('ok', false, 'reason', 'empty'); end if;
  if char_length(v_body) > 500 then return jsonb_build_object('ok', false, 'reason', 'long'); end if;

  perform pg_advisory_xact_lock(hashtext('msn-comment:' || me::text)); -- one post at a time per member

  select until into ban from public.lounge_bans where user_id = me and until > now();
  if ban is not null then return jsonb_build_object('ok', false, 'reason', 'banned', 'until', ban); end if;

  v_staff := exists (select 1 from public.lounge_staff where user_id = me);
  if not v_staff then
    if not public.rate_ok('msn_c_try:' || me::text, 60, interval '1 hour') then
      return jsonb_build_object('ok', false, 'reason', 'rate');
    end if;
    select max(created_at) into last_at from public.msn_comments where user_id = me;
    if last_at is not null and now() - last_at < interval '15 seconds' then
      return jsonb_build_object('ok', false, 'reason', 'fast', 'wait_ms', ceil(extract(epoch from (last_at + interval '15 seconds' - now())) * 1000)::int);
    end if;
  end if;

  bad := public.lounge_check(v_body, v_staff);
  if bad is not null then return jsonb_build_object('ok', false, 'reason', bad); end if;

  v_norm := regexp_replace(public.lounge_norm(v_body), '(.)\1+', '\1', 'g');
  if not v_staff then
    if exists (select 1 from public.msn_comments c where c.user_id = me and c.created_at > now() - interval '1 day' and c.norm = v_norm) then
      return jsonb_build_object('ok', false, 'reason', 'repeat');
    end if;
    if not public.rate_ok('msn_c:' || me::text, 5, interval '10 minutes') or not public.rate_ok('msn_c_day:' || me::text, 30, interval '1 day') then
      return jsonb_build_object('ok', false, 'reason', 'rate');
    end if;
  end if;

  insert into public.msn_comments (user_id, body, norm) values (me, v_body, v_norm) returning id into new_id;
  return jsonb_build_object('ok', true, 'id', new_id);
end; $$;

create or replace function public.msn_comment_delete(p_id bigint) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare me uuid := auth.uid(); owner uuid;
begin
  if me is null then return jsonb_build_object('ok', false, 'reason', 'login'); end if;
  select user_id into owner from public.msn_comments where id = p_id;
  if owner is null then return jsonb_build_object('ok', false, 'reason', 'gone'); end if;
  if owner <> me and not exists (select 1 from public.lounge_staff where user_id = me) then
    return jsonb_build_object('ok', false, 'reason', 'forbidden');
  end if;
  delete from public.msn_comments where id = p_id;
  return jsonb_build_object('ok', true);
end; $$;

create or replace function public.msn_comment_report(p_id bigint) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me uuid := auth.uid();
  c public.msn_comments;
  n_comment int;
  n_user int;
  did_hide boolean := false;
begin
  if me is null then return jsonb_build_object('ok', false, 'reason', 'login'); end if;
  select * into c from public.msn_comments where id = p_id and not hidden;
  if c.id is null then return jsonb_build_object('ok', false, 'reason', 'gone'); end if;
  if c.user_id = me then return jsonb_build_object('ok', false, 'reason', 'self'); end if;
  if exists (select 1 from public.lounge_staff where user_id = c.user_id) then return jsonb_build_object('ok', true); end if;
  if not public.rate_ok('msn_report:' || me::text, 20, interval '1 hour') then return jsonb_build_object('ok', false, 'reason', 'rate'); end if;
  perform pg_advisory_xact_lock(hashtext('msn-report:' || c.user_id::text));
  insert into public.msn_comment_reports (comment_id, reporter, reported_user) values (c.id, me, c.user_id)
    on conflict (comment_id, reporter) do nothing;

  select count(*) into n_comment from public.msn_comment_reports where comment_id = c.id;
  if n_comment >= 3 then
    update public.msn_comments set hidden = true where id = c.id;
    did_hide := true;
  end if;

  -- The lounge rule: 3 different reporters against one member within an hour → 10-minute chat ban, their reported comments hidden.
  select count(distinct reporter) into n_user from public.msn_comment_reports
   where reported_user = c.user_id and not counted and created_at > now() - interval '1 hour';
  if n_user >= 3 then
    insert into public.lounge_bans (user_id, until, reason) values (c.user_id, now() + interval '10 minutes', 'reports')
      on conflict (user_id) do update set until = greatest(public.lounge_bans.until, excluded.until),
                                          reason = case when public.lounge_bans.until > excluded.until then public.lounge_bans.reason else 'reports' end,
                                          created_at = now();
    update public.msn_comments set hidden = true
     where id in (select comment_id from public.msn_comment_reports where reported_user = c.user_id and not counted);
    update public.msn_comment_reports set counted = true where reported_user = c.user_id and not counted;
    return jsonb_build_object('ok', true, 'hidden', true, 'banned', true);
  end if;
  return jsonb_build_object('ok', true, 'hidden', did_hide);
end; $$;

-- Access: the RPCs above are public; the helpers are not. Writing comments needs a signed-in member.
revoke all on function public.msn_level_for(int), public.msn_pick(int, jsonb), public.msn_run_view(uuid, jsonb),
  public.msn_end(public.msn_runs), public.msn_own(uuid, uuid), public.msn_advance(jsonb, boolean), public.msn_best_runs(),
  public.msn_log(uuid, jsonb, text, bigint, bigint, text, text, text) from public, anon, authenticated;
revoke all on function public.msn_ready(), public.msn_start(uuid), public.msn_view(uuid, uuid), public.msn_call(uuid, bigint, boolean, uuid),
  public.msn_guess(uuid, text, uuid), public.msn_skip(uuid, uuid), public.msn_finish(uuid, uuid), public.msn_match_new(int, int),
  public.msn_match_hint(uuid, int, bigint, bigint), public.msn_match_check(uuid, int, int, text), public.msn_match_checks(uuid, int), public.msn_match_close(uuid, int),
  public.msn_match_answers(uuid), public.msn_current(), public.msn_top_runs(int), public.msn_replay(uuid), public.msn_comment_list(int, bigint) from public;
grant execute on function public.msn_ready(), public.msn_start(uuid), public.msn_view(uuid, uuid), public.msn_call(uuid, bigint, boolean, uuid),
  public.msn_guess(uuid, text, uuid), public.msn_skip(uuid, uuid), public.msn_finish(uuid, uuid), public.msn_match_new(int, int),
  public.msn_match_hint(uuid, int, bigint, bigint), public.msn_match_check(uuid, int, int, text), public.msn_match_checks(uuid, int), public.msn_match_close(uuid, int),
  public.msn_match_answers(uuid), public.msn_current(), public.msn_top_runs(int), public.msn_replay(uuid), public.msn_comment_list(int, bigint) to anon, authenticated;
revoke all on function public.msn_comment_post(text), public.msn_comment_delete(bigint), public.msn_comment_report(bigint) from public, anon;
grant execute on function public.msn_comment_post(text), public.msn_comment_delete(bigint), public.msn_comment_report(bigint) to authenticated;

-- ------------------------------------------------------------------ 4. shared lists
do $$
declare
  def text;
  c record;
  fn text;
begin
  -- game CHECKs on game_results and game_plays_daily
  for c in select conrelid::regclass as tbl, conname from pg_constraint
            where conname in ('game_results_game_check', 'game_plays_daily_game_check') loop
    def := pg_get_constraintdef((select oid from pg_constraint where conname = c.conname and conrelid = c.tbl));
    if position('''mystery_sign''' in def) = 0 then
      if position('''hit_stay''::text' in def) = 0 then raise exception 'unexpected % definition: %', c.conname, def; end if;
      def := replace(def, '''hit_stay''::text', '''hit_stay''::text, ''mystery_sign''::text');
      execute format('alter table %s drop constraint %I', c.tbl, c.conname);
      execute format('alter table %s add constraint %I %s', c.tbl, c.conname, def);
    end if;
  end loop;

  -- count_play: accepted game ids
  def := pg_get_functiondef('public.count_play(text, text)'::regprocedure);
  if position('''mystery_sign''' in def) = 0 then
    if position('''hit_stay''' in def) = 0 then raise exception 'count_play: hit_stay not found'; end if;
    execute replace(def, '''hit_stay''', '''hit_stay'', ''mystery_sign''');
  end if;

  -- challenge_rows: the 'mystery_sign' board (best run: solved desc, then sub = wrong answers, then played_at)
  def := pg_get_functiondef('public.challenge_rows(text)'::regprocedure);
  if position('''mystery_sign''' in def) = 0 then
    if position(E'\n  ),\n  best as (' in def) = 0 then raise exception 'challenge_rows: anchor not found'; end if;
    def := replace(def, E'\n  ),\n  best as (', E'
    union all
    -- 미스터리 사인 챌린지: problems solved; on a tie fewer wrong answers (sub), then who finished first. No time limit and
    -- no time in the ranking. Only runs the server finished.
    select r.user_id, (r.detail ->> ''score'')::int, (r.detail ->> ''wrong'')::int, r.played_at
      from public.game_results r
     where p_board = ''mystery_sign'' and r.game = ''mystery_sign'' and r.mode = ''solo'' and r.detail ->> ''mode'' = ''challenge''
       and (r.detail ->> ''score'') ~ ''^[0-9]{1,3}$'' and (r.detail ->> ''wrong'') ~ ''^[0-9]{1,4}$''
       and not (r.detail ? ''voided'')
       and exists (select 1 from public.msn_runs m where m.id = r.id and m.finished_at is not null)
  ),
  best as (');
    execute def;
  end if;

  -- my_game_ranks and rank_mission_tick: the (game, board) list
  foreach fn in array array['public.my_game_ranks()', 'public.rank_mission_tick()'] loop
    def := pg_get_functiondef(fn::regprocedure);
    if position('''mystery_sign''' in def) = 0 then
      if position('(''hidden_word_plus'', ''hidden_word_plus'')' in def) = 0 then raise exception '%: anchor not found', fn; end if;
      execute replace(def, '(''hidden_word_plus'', ''hidden_word_plus'')', '(''hidden_word_plus'', ''hidden_word_plus''), (''mystery_sign'', ''mystery_sign'')');
    end if;
  end loop;

  -- rank_snapshot_ensure: daily snapshots of the board
  def := pg_get_functiondef('public.rank_snapshot_ensure()'::regprocedure);
  if position('''mystery_sign''' in def) = 0 then
    if position('''hidden_word_plus''] loop' in def) = 0 then raise exception 'rank_snapshot_ensure: anchor not found'; end if;
    execute replace(def, '''hidden_word_plus''] loop', '''hidden_word_plus'', ''mystery_sign''] loop');
  end if;

  -- delete_account_data: the account's runs (and their logs) and comments go with it (the foreign keys cascade from
  -- auth.users too; this deletes them first, like the other per-player rows)
  def := pg_get_functiondef('public.delete_account_data(uuid)'::regprocedure);
  if position('msn_runs' in def) = 0 then
    if position('  delete from public.hw_games where user_id = p_user;' in def) = 0 then raise exception 'delete_account_data: anchor not found'; end if;
    execute replace(def, '  delete from public.hw_games where user_id = p_user;',
      E'  delete from public.hw_games where user_id = p_user;\n  delete from public.msn_comments where user_id = p_user;\n  delete from public.msn_comment_reports where reporter = p_user;\n  delete from public.msn_runs where user_id = p_user;');
  end if;

  -- refresh_game_crowns: #1 of the board holds the crown icon c-mystery_sign
  def := pg_get_functiondef('public.refresh_game_crowns()'::regprocedure);
  if position('''mystery_sign''' in def) = 0 then
    if position('games text[] := array[''' in def) = 0 or position('no_hall text[] := array[''' in def) = 0
       or position('when ''equation_tower'' then ''eqtower'' end;' in def) = 0 then
      raise exception 'refresh_game_crowns: anchor not found';
    end if;
    def := replace(def, 'games text[] := array[''', 'games text[] := array[''mystery_sign'', ''');
    def := replace(def, 'no_hall text[] := array[''', 'no_hall text[] := array[''mystery_sign'', ''');
    def := replace(def, 'when ''equation_tower'' then ''eqtower'' end;', 'when ''equation_tower'' then ''eqtower'' when ''mystery_sign'' then ''mystery_sign'' end;');
    execute def;
  end if;
end $$;

revoke all on function public.refresh_game_crowns() from public, anon, authenticated;

notify pgrst, 'reload schema';

-- Rollback: drop the msn_* functions and tables above, then run the DO block with the replacements reversed
-- (delete game_results rows with game = 'mystery_sign' first, or the CHECK cannot be narrowed).
