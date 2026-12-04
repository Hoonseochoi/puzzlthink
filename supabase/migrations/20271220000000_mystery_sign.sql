-- 미스터리 사인 (mystery_sign, page /mystery-sign): a hidden-rule number game.
--
-- The rules are NOT in this repository. They live in a private seed applied by hand, which creates
--   public.msn_rules (id, level 1–3, active, ...)   and   public.msn_rule_eval(rule text, a bigint, b bigint) -> text,
--   public.msn_rule_problem(rule text) -> bigint[] (a fresh {a, b}).
-- Everything below only calls them by name, at run time (plpgsql), so this file applies without them; until the seed is
-- in, msn_ready() is false and the page says the game is being prepared. Rule ids never leave the server: the views
-- below strip them, and the result screens show problems, hints and answers only.
--
-- 1. Challenge (solo): msn_runs + msn_start / msn_call / msn_guess / msn_skip / msn_finish / msn_view.
--    30 calls per run. A call = one hint: the player's number (front or back, their choice) and a random 1–99 partner.
--    A wrong answer or a skip also costs one call. With no calls left the player may still answer once; a wrong answer,
--    a skip or msn_finish then ends the run. Score = problems solved; ties: fewer wrong answers, then less time.
--    Finished runs of signed-in players go to game_results (id = run id, mode 'solo', detail.mode 'challenge').
--    The ranking board 'mystery_sign' (challenge_rows) only counts results whose id is a finished msn_runs row.
-- 2. Rooms (2–6 friends): the room's host browser runs the flow over Realtime like every other room; the server only
--    holds the problems (msn_matches): msn_match_new deals them, msn_match_hint computes a hint (16 per round at most,
--    never the problem itself), msn_match_check checks one buzz, sent by the buzzing player's own browser (one per
--    seat per hint count, so nobody can sweep answers; the answer never passes through the host), msn_match_checks
--    lets the host confirm it, msn_match_answers gives the answers of closed rounds, for the end screen.
-- 3. Shared lists (order-independent, like 20271218500000_choice_holdem.sql): the game CHECKs, count_play,
--    challenge_rows, my_game_ranks, rank_mission_tick, rank_snapshot_ensure, refresh_game_crowns. Running it twice
--    changes nothing.
--
-- Trial: scripts/mystery-sign/trial.sql (begin … rollback, with a stand-in rule set so no real rule is needed).

-- ------------------------------------------------------------------ 1. challenge runs
create table if not exists public.msn_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  client_key uuid,
  state jsonb not null,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists msn_runs_user_idx on public.msn_runs (user_id, created_at desc);
alter table public.msn_runs enable row level security;
revoke all on table public.msn_runs from public, anon, authenticated;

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
    'id', p_id, 'over', coalesce((s ->> 'over')::boolean, false), 'calls', (s ->> 'calls')::int, 'maxCalls', 30,
    'solved', (s ->> 'solved')::int, 'wrong', (s ->> 'wrong')::int, 'skipped', (s ->> 'skipped')::int,
    'no', (s ->> 'no')::int, 'startedAt', (s ->> 'startedAt')::bigint, 'endedAt', (s ->> 'endedAt')::bigint,
    'cur', case when s -> 'cur' is null or jsonb_typeof(s -> 'cur') = 'null' then null
                else (s -> 'cur') - 'rule' - 'answer' end,
    'done', coalesce((select jsonb_agg(d - 'rule' order by i) from jsonb_array_elements(s -> 'done') with ordinality x(d, i)), '[]'::jsonb),
    'last', s -> 'last', 'recorded', coalesce((s ->> 'recorded')::boolean, false))
$$;

-- Ends a run (idempotent) and records it for a signed-in player.
create or replace function public.msn_end(p_run public.msn_runs) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare s jsonb := p_run.state; now_ms bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
        uid uuid := coalesce(p_run.user_id, auth.uid()); dur bigint; recorded boolean := false;
begin
  if coalesce((s ->> 'over')::boolean, false) then return s; end if;
  if s -> 'cur' is not null and jsonb_typeof(s -> 'cur') <> 'null' then   -- the problem left open is shown with its answer
    s := s || jsonb_build_object('done', (s -> 'done') || ((s -> 'cur') || jsonb_build_object('solved', false, 'open', true)));
  end if;
  dur := now_ms - (s ->> 'startedAt')::bigint;
  s := (s - 'cur') || jsonb_build_object('over', true, 'endedAt', now_ms, 'cur', null);
  if uid is not null and exists (select 1 from public.profiles p where p.id = uid) then
    insert into public.game_results (id, user_id, game, mode, result, detail)
    values (p_run.id, uid, 'mystery_sign', 'solo', case when (s ->> 'solved')::int > 0 then 'win' else 'loss' end,
            jsonb_build_object('mode', 'challenge', 'score', (s ->> 'solved')::int, 'wrong', (s ->> 'wrong')::int,
                               'skipped', (s ->> 'skipped')::int, 'durationMs', dur))
    on conflict (id) do nothing;
    recorded := found;
  end if;
  s := s || jsonb_build_object('recorded', recorded);
  update public.msn_runs set state = s, finished_at = now(), user_id = uid where id = p_run.id;
  return s;
end $$;

-- Starts a run. p_key: this browser's key (signed-out players act on their run with it).
create or replace function public.msn_start(p_key uuid default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare id uuid := gen_random_uuid(); s jsonb; cur jsonb; now_ms bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
begin
  if not public.msn_ready() then return jsonb_build_object('error', 'not_ready'); end if;
  if auth.uid() is null and p_key is null then return jsonb_build_object('error', 'key'); end if;
  -- old unfinished runs are dropped (they were never going to count)
  delete from public.msn_runs where finished_at is null and created_at < now() - interval '2 days';
  cur := public.msn_pick(public.msn_level_for(1), '[]'::jsonb);
  if cur is null then return jsonb_build_object('error', 'not_ready'); end if;
  s := jsonb_build_object('calls', 30, 'solved', 0, 'wrong', 0, 'skipped', 0, 'no', 1, 'startedAt', now_ms, 'endedAt', null,
    'cur', cur || jsonb_build_object('hints', '[]'::jsonb, 'wrongs', '[]'::jsonb), 'done', '[]'::jsonb,
    'seen', jsonb_build_array(cur ->> 'rule'), 'over', false, 'last', null);
  insert into public.msn_runs (id, user_id, client_key, state) values (id, auth.uid(), case when auth.uid() is null then p_key end, s);
  perform public.count_play('mystery_sign', 'solo');
  return public.msn_run_view(id, s);
end $$;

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

create or replace function public.msn_view(p_run uuid, p_key uuid default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.msn_runs;
begin
  r := public.msn_own(p_run, p_key);
  if r.id is null then return jsonb_build_object('error', 'missing'); end if;
  -- a run left open for two hours ends by itself
  if not coalesce((r.state ->> 'over')::boolean, false) and r.created_at < now() - interval '2 hours' then
    return public.msn_run_view(r.id, public.msn_end(r));
  end if;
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
    s := public.msn_advance(s || jsonb_build_object('solved', (s ->> 'solved')::int + 1), true);
    s := s || jsonb_build_object('last', jsonb_build_object('t', 'right', 'answer', g));
  else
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

-- Access: the RPCs above are public; the helpers are not.
revoke all on function public.msn_level_for(int), public.msn_pick(int, jsonb), public.msn_run_view(uuid, jsonb),
  public.msn_end(public.msn_runs), public.msn_own(uuid, uuid), public.msn_advance(jsonb, boolean) from public, anon, authenticated;
revoke all on function public.msn_ready(), public.msn_start(uuid), public.msn_view(uuid, uuid), public.msn_call(uuid, bigint, boolean, uuid),
  public.msn_guess(uuid, text, uuid), public.msn_skip(uuid, uuid), public.msn_finish(uuid, uuid), public.msn_match_new(int, int),
  public.msn_match_hint(uuid, int, bigint, bigint), public.msn_match_check(uuid, int, int, text), public.msn_match_checks(uuid, int), public.msn_match_close(uuid, int),
  public.msn_match_answers(uuid) from public;
grant execute on function public.msn_ready(), public.msn_start(uuid), public.msn_view(uuid, uuid), public.msn_call(uuid, bigint, boolean, uuid),
  public.msn_guess(uuid, text, uuid), public.msn_skip(uuid, uuid), public.msn_finish(uuid, uuid), public.msn_match_new(int, int),
  public.msn_match_hint(uuid, int, bigint, bigint), public.msn_match_check(uuid, int, int, text), public.msn_match_checks(uuid, int), public.msn_match_close(uuid, int),
  public.msn_match_answers(uuid) to anon, authenticated;

-- ------------------------------------------------------------------ 3. shared lists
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

  -- challenge_rows: the 'mystery_sign' board (best run: solved desc, then sub = wrong answers · 100000 + seconds)
  def := pg_get_functiondef('public.challenge_rows(text)'::regprocedure);
  if position('''mystery_sign''' in def) = 0 then
    if position(E'\n  ),\n  best as (' in def) = 0 then raise exception 'challenge_rows: anchor not found'; end if;
    def := replace(def, E'\n  ),\n  best as (', E'
    union all
    -- 미스터리 사인 챌린지: problems solved; on a tie fewer wrong answers, then less time. Only runs the server finished.
    select r.user_id, (r.detail ->> ''score'')::int,
           (least((r.detail ->> ''wrong'')::int, 9999) * 100000 + least((r.detail ->> ''durationMs'')::bigint / 1000, 99999))::int, r.played_at
      from public.game_results r
     where p_board = ''mystery_sign'' and r.game = ''mystery_sign'' and r.mode = ''solo'' and r.detail ->> ''mode'' = ''challenge''
       and (r.detail ->> ''score'') ~ ''^[0-9]{1,3}$'' and (r.detail ->> ''wrong'') ~ ''^[0-9]{1,4}$'' and (r.detail ->> ''durationMs'') ~ ''^[0-9]{1,12}$''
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
