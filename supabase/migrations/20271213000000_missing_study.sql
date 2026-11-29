-- 「사라진 퍼즐 작가의 서재」 (missing_study): a single-player mystery / escape episode, PUZZLTHINK ORIGINAL.
--
-- The browser ships the study, the puzzle boards and the lock prompts (src/lib/missingStudy/episode1.ts) but no answer.
-- Everything behind a lock lives here: the answers, what each lock reveals (the phone's apps, the hidden album, the
-- secure folder, the parking and map records), the three hint tiers, the report's key and the endings.
--
--   ms_episodes   one row per episode: start tokens, report key, endings, bonus clue ids
--   ms_locks      one row per lock: kind, accepted answers (normalised), locks it needs first, reveal, hints ①②③
--   ms_runs       one row per playthrough, guests included (user_id null). The run id is the guest's key (kept in
--                 localStorage); a member's run belongs to auth.uid(). Tokens, hints, wrong codes, active time,
--                 the report and the score are all kept here. No nickname / email / IP (house rule).
--
--   ms_start(episode, fresh)              a member resumes their unfinished run unless fresh; otherwise a new run
--   ms_state(run)                         the run, every reveal it has earned and every hint it bought (resume)
--   ms_try(run, lock, code)               checks a code: ok → +1 token and the reveal; wrong → +30 s penalty
--   ms_found(run, clue)                   a hidden bonus clue: +1 token, once
--   ms_hint(run, target, tier, pay)       tier ① 1 · ② 2 · ③ 3 tokens, in order; pay 'piece' covers a shortfall with
--                                         피스 (1 piece = 1 token, members only) through the live spend_currency()
--   ms_ping(run)                          adds active time (each gap counts at most 2 minutes)
--   ms_combine(run, a, b)                two held cards that belong together → a deduction card (else +10 s)
--   ms_report(run, nature, culprit, motive, place, drawer, evidence)
--                                         the 신고: every answer comes with evidence the run actually holds
--                                         (a study card, a found bonus card, a card behind a solved lock, or a
--                                         deduction it made); the server judges answers and evidence → one of five
--                                         endings, score, time; once per run
--   ms_ranking(episode, limit)            members' first finished run each: score ↓, time ↑
--   puzzle_crime_open()                   may the caller play? (open_to_all flag, a supporter, or the maker); every
--                                         run RPC above raises 'puzzle_crime_locked' when it is false
--
-- Endings: nature 'lost' → lost · 'suicide' → suicide · wrong culprit → bad · nature 'plan' + culprit + motive +
-- place all proven → true · otherwise normal.
-- Score = ending (TRUE 1000 · NORMAL 600 · others 200) + 200 for the proven bonus (who forced the drawer) + 30 per
-- proven answer (nature counts twice) + 50 per unused token. Time = active time + penalties. Only a member's first
-- finished run is ranked.
--
-- Order: after 20271202000000_item_spends.sql (spend_currency), 20271126090000_supporter_cover.sql (supporter_covers)
-- and 20271125060000_profile_icons.sql (profile_icons, for dev-founder). Idempotent: re-running re-seeds the episode rows and
-- keeps every run. Rollback at the end.

-- 1. Tables ─────────────────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.ms_episodes (
  id text primary key,
  start_tokens integer not null default 2 check (start_tokens >= 0),
  key jsonb not null,
  endings jsonb not null,
  bonus_clues text[] not null default '{}',
  public_clues text[] not null default '{}',       -- study cards anyone in the study can see (not the bonus ones)
  evidence jsonb not null default '{}'::jsonb,     -- which cards prove each right answer
  combos jsonb not null default '[]'::jsonb        -- [{ a, b, out: card }]
);
alter table public.ms_episodes add column if not exists public_clues text[] not null default '{}';
alter table public.ms_episodes add column if not exists evidence jsonb not null default '{}'::jsonb;
alter table public.ms_episodes add column if not exists combos jsonb not null default '[]'::jsonb;
alter table public.ms_episodes enable row level security;   -- definer functions only

create table if not exists public.ms_locks (
  episode text not null references public.ms_episodes (id) on delete cascade,
  id text not null,
  kind text not null check (kind in ('digits', 'word', 'colors', 'slither', 'report')),
  answers text[] not null default '{}',
  requires text[] not null default '{}',
  reveal jsonb not null default '{}'::jsonb,
  hints jsonb not null default '[]'::jsonb,
  primary key (episode, id)
);
alter table public.ms_locks enable row level security;

create table if not exists public.ms_runs (
  id uuid primary key default gen_random_uuid(),
  episode text not null references public.ms_episodes (id),
  user_id uuid references auth.users (id) on delete cascade,
  started_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  active_ms bigint not null default 0,
  penalty_ms bigint not null default 0,
  tokens integer not null default 0 check (tokens >= 0),
  bought integer not null default 0,          -- tokens paid with 피스 (spent at once, never counted in the score)
  solved text[] not null default '{}',
  found_clues text[] not null default '{}',  -- bonus clues found
  deductions text[] not null default '{}',   -- deduction cards made (ms_combine)
  hints jsonb not null default '{}'::jsonb,   -- { target: highest tier bought }
  wrongs jsonb not null default '{}'::jsonb,  -- { lock: wrong codes }
  wrong_at timestamptz,
  finished_at timestamptz,
  ending text check (ending in ('true', 'normal', 'bad', 'suicide', 'lost')),
  bonus boolean,
  answers jsonb,
  score integer,
  ranked boolean not null default false
);
alter table public.ms_runs add column if not exists deductions text[] not null default '{}';
create index if not exists ms_runs_user_idx on public.ms_runs (user_id, episode, started_at desc);
create index if not exists ms_runs_rank_idx on public.ms_runs (episode, score desc, (active_ms + penalty_ms)) where ranked;
alter table public.ms_runs enable row level security;

-- 1b. 퍼즐 크라임: supporters first ─────────────────────────────────────────────────────────────────────────────────
-- Until the owner opens the series to everyone, only supporters (a row in supporter_covers) and the site's maker
-- (the dev-founder profile icon) can play. The entry page stays public; every run RPC refuses everyone else with
-- the error 'puzzle_crime_locked' (ms_ranking stays public). Open it to all later with one statement:
--   update public.puzzle_crime_cfg set open_to_all = true, updated_at = now();
create table if not exists public.puzzle_crime_cfg (
  id boolean primary key default true check (id),
  open_to_all boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into public.puzzle_crime_cfg (id) values (true) on conflict (id) do nothing;
alter table public.puzzle_crime_cfg enable row level security;
revoke all on public.puzzle_crime_cfg from public, anon, authenticated;

-- May the caller play 퍼즐 크라임? Also called by the /originals and /puzzle-crime pages: keep the name and signature.
create or replace function public.puzzle_crime_open()
returns boolean language sql stable security definer set search_path to 'public'
as $$
  select coalesce((select c.open_to_all from public.puzzle_crime_cfg c where c.id), false)
      or (auth.uid() is not null and (
            exists (select 1 from public.supporter_covers s where s.user_id = auth.uid())
         or exists (select 1 from public.profile_icons i where i.user_id = auth.uid() and i.icon = 'dev-founder' and i.revoked_at is null)));
$$;
revoke all on function public.puzzle_crime_open() from public;
grant execute on function public.puzzle_crime_open() to anon, authenticated;

-- 2. Helpers (internal) ─────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.ms_norm(p_kind text, p_code text)
returns text language sql immutable as $$
  select case p_kind
    when 'digits' then regexp_replace(coalesce(p_code, ''), '[^0-9]', '', 'g')
    when 'colors' then regexp_replace(coalesce(p_code, ''), '[^0-9]', '', 'g')
    when 'slither' then regexp_replace(coalesce(p_code, ''), '[^01]', '', 'g')
    else lower(regexp_replace(coalesce(p_code, ''), '[[:space:][:punct:]·~]', '', 'g'))
  end;
$$;

-- The run, locked for this call. A member's run answers only to that member; a guest run to whoever holds its id.
-- A guest who signs in mid-game takes the run over (it can then be ranked).
create or replace function public.ms_get(p_run uuid)
returns public.ms_runs language plpgsql security definer set search_path to 'public'
as $$
declare r public.ms_runs; uid uuid := auth.uid();
begin
  if not public.puzzle_crime_open() then raise exception 'puzzle_crime_locked' using errcode = 'P0001'; end if;
  select * into r from public.ms_runs where id = p_run for update;
  if not found then return null; end if;
  if r.user_id is not null and r.user_id is distinct from uid then return null; end if;
  if r.user_id is null and uid is not null and r.finished_at is null then
    update public.ms_runs set user_id = uid where id = p_run returning * into r;
  end if;
  -- Active time: the gap since the last call, at most 2 minutes (a phone left on the table does not count).
  if r.finished_at is null then
    update public.ms_runs
       set active_ms = active_ms + least(greatest(extract(epoch from now() - last_at) * 1000, 0), 120000)::bigint, last_at = now()
     where id = p_run returning * into r;
  end if;
  return r;
end $$;
revoke all on function public.ms_get(uuid) from public, anon, authenticated;

-- Whether the run holds a card: a study card (study open), a bonus card it found, a card behind a lock it solved,
-- or a deduction it made. The report accepts only cards held.
create or replace function public.ms_held(r public.ms_runs, p_clue text)
returns boolean language sql stable security definer set search_path to 'public'
as $$
  select p_clue is not null and (
    p_clue = any (r.found_clues) or p_clue = any (r.deductions)
    or ('door' = any (r.solved) and exists (select 1 from public.ms_episodes e where e.id = r.episode and p_clue = any (e.public_clues)))
    or exists (select 1 from public.ms_locks l where l.episode = r.episode and l.id = any (r.solved)
                and (coalesce(l.reveal -> 'grant', '[]'::jsonb) ? p_clue
                     or exists (select 1 from jsonb_array_elements(coalesce(l.reveal -> 'clues', '[]'::jsonb)) c where c ->> 'id' = p_clue))));
$$;
revoke all on function public.ms_held(public.ms_runs, text) from public, anon, authenticated;

create or replace function public.ms_in(p_list jsonb, p_id text)
returns boolean language sql immutable as $$ select p_id is not null and coalesce(p_list ? p_id, false) $$;

-- Hint texts bought so far, per target: { target: [tier1, tier2, …] }.
create or replace function public.ms_hint_texts(r public.ms_runs)
returns jsonb language sql stable security definer set search_path to 'public'
as $$
  select coalesce(jsonb_object_agg(h.key, (select jsonb_agg(l.hints -> (i - 1)) from generate_series(1, least((h.value)::int, 3)) i)), '{}'::jsonb)
    from jsonb_each_text(r.hints) h join public.ms_locks l on l.episode = r.episode and l.id = h.key;
$$;
revoke all on function public.ms_hint_texts(public.ms_runs) from public, anon, authenticated;

create or replace function public.ms_result(r public.ms_runs)
returns jsonb language sql stable security definer set search_path to 'public'
as $$
  select jsonb_build_object(
    'ending', r.ending, 'bonus', r.bonus, 'score', r.score, 'time_ms', r.active_ms + r.penalty_ms,
    'tokens', r.tokens, 'ranked', r.ranked, 'answers', r.answers, 'checks', r.answers -> 'checks',
    'script', e.endings -> r.ending,
    'bonus_script', case when r.bonus and r.ending = 'true' then e.endings -> 'true' -> 'bonus' else null end,
    'rank', case when r.ranked then (select count(*) + 1 from public.ms_runs x where x.episode = r.episode and x.ranked and
      (x.score > r.score or (x.score = r.score and x.active_ms + x.penalty_ms < r.active_ms + r.penalty_ms))) else null end)
    from public.ms_episodes e where e.id = r.episode;
$$;
revoke all on function public.ms_result(public.ms_runs) from public, anon, authenticated;

create or replace function public.ms_view(r public.ms_runs)
returns jsonb language sql stable security definer set search_path to 'public'
as $$
  select jsonb_build_object(
    'run', r.id, 'episode', r.episode, 'member', r.user_id is not null,
    'deductions', coalesce((select jsonb_agg(x -> 'out') from public.ms_episodes e, jsonb_array_elements(e.combos) x
                             where e.id = r.episode and x -> 'out' ->> 'id' = any (r.deductions)), '[]'::jsonb),
    'tokens', r.tokens, 'solved', to_jsonb(r.solved), 'found', to_jsonb(r.found_clues),
    'hints', public.ms_hint_texts(r), 'tiers', r.hints, 'wrongs', r.wrongs,
    'active_ms', r.active_ms, 'penalty_ms', r.penalty_ms,
    'reveals', coalesce((select jsonb_object_agg(l.id, l.reveal) from public.ms_locks l where l.episode = r.episode and l.id = any (r.solved)), '{}'::jsonb),
    'finished', r.finished_at is not null,
    'result', case when r.finished_at is null then null else public.ms_result(r) end);
$$;
revoke all on function public.ms_view(public.ms_runs) from public, anon, authenticated;

-- 3. Play ──────────────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.ms_start(p_episode text default 'ep1', p_fresh boolean default false)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare uid uuid := auth.uid(); r public.ms_runs; e public.ms_episodes;
begin
  if not public.puzzle_crime_open() then raise exception 'puzzle_crime_locked' using errcode = 'P0001'; end if;
  select * into e from public.ms_episodes where id = p_episode;
  if not found then return jsonb_build_object('error', 'episode'); end if;
  if uid is not null and not p_fresh then
    select * into r from public.ms_runs where user_id = uid and episode = p_episode and finished_at is null order by started_at desc limit 1;
    if found then return public.ms_view(public.ms_get(r.id)); end if;
  end if;
  insert into public.ms_runs (episode, user_id, tokens) values (p_episode, uid, e.start_tokens) returning * into r;
  return public.ms_view(r);
end $$;

create or replace function public.ms_state(p_run uuid)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare r public.ms_runs := public.ms_get(p_run);
begin
  if r.id is null then return jsonb_build_object('error', 'run'); end if;
  return public.ms_view(r);
end $$;

create or replace function public.ms_ping(p_run uuid)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare r public.ms_runs := public.ms_get(p_run);
begin
  if r.id is null then return jsonb_build_object('error', 'run'); end if;
  return jsonb_build_object('active_ms', r.active_ms, 'penalty_ms', r.penalty_ms);
end $$;

-- Answers { ok, error?, reveal?, tokens, penalty_ms, wrongs }. error: run | lock | locked | done | slow.
create or replace function public.ms_try(p_run uuid, p_lock text, p_code text)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare r public.ms_runs := public.ms_get(p_run); l public.ms_locks; code text; n integer;
begin
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'run'); end if;
  if r.finished_at is not null then return jsonb_build_object('ok', false, 'error', 'done'); end if;
  select * into l from public.ms_locks where episode = r.episode and id = p_lock and kind <> 'report';
  if not found then return jsonb_build_object('ok', false, 'error', 'lock'); end if;
  if p_lock = any (r.solved) then
    return jsonb_build_object('ok', true, 'again', true, 'reveal', l.reveal, 'tokens', r.tokens, 'penalty_ms', r.penalty_ms, 'wrongs', r.wrongs);
  end if;
  if not (l.requires <@ r.solved) then return jsonb_build_object('ok', false, 'error', 'locked'); end if;
  -- One wrong code at a time (no machine-gun guessing): a second within 1.5 s is refused, uncounted.
  if r.wrong_at is not null and now() - r.wrong_at < interval '1.5 seconds' then return jsonb_build_object('ok', false, 'error', 'slow'); end if;
  code := public.ms_norm(l.kind, p_code);
  if code <> '' and exists (select 1 from unnest(l.answers) a where public.ms_norm(l.kind, a) = code) then
    update public.ms_runs set solved = array_append(solved, p_lock), tokens = tokens + 1 where id = r.id returning * into r;
    return jsonb_build_object('ok', true, 'reveal', l.reveal, 'tokens', r.tokens, 'penalty_ms', r.penalty_ms, 'wrongs', r.wrongs);
  end if;
  n := coalesce((r.wrongs ->> p_lock)::int, 0) + 1;
  update public.ms_runs set penalty_ms = penalty_ms + 30000, wrong_at = now(), wrongs = wrongs || jsonb_build_object(p_lock, n)
   where id = r.id returning * into r;
  return jsonb_build_object('ok', false, 'tokens', r.tokens, 'penalty_ms', r.penalty_ms, 'wrongs', r.wrongs);
end $$;

-- A hidden bonus clue (episode.bonus_clues): +1 token the first time. Needs the study open.
create or replace function public.ms_found(p_run uuid, p_clue text)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare r public.ms_runs := public.ms_get(p_run); e public.ms_episodes;
begin
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'run'); end if;
  select * into e from public.ms_episodes where id = r.episode;
  if r.finished_at is not null or not (p_clue = any (e.bonus_clues)) or not ('door' = any (r.solved)) then
    return jsonb_build_object('ok', false, 'tokens', r.tokens);
  end if;
  if p_clue = any (r.found_clues) then return jsonb_build_object('ok', true, 'again', true, 'tokens', r.tokens); end if;
  update public.ms_runs set found_clues = array_append(found_clues, p_clue), tokens = tokens + 1 where id = r.id returning * into r;
  return jsonb_build_object('ok', true, 'tokens', r.tokens);
end $$;

-- Buys hint tier p_tier (1–3) for a lock or 'report'. Tiers go in order; a tier already bought is free.
-- p_pay 'piece': when tokens fall short, the rest is paid in 피스 (members), 1 piece per token.
-- Answers { ok, error?, texts: [..], tokens, pieces? }. error: run | target | order | tokens | signin | funds | done.
create or replace function public.ms_hint(p_run uuid, p_target text, p_tier integer, p_pay text default 'token')
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare
  r public.ms_runs := public.ms_get(p_run); l public.ms_locks;
  have integer; cost integer; short integer; left_n integer := null;
begin
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'run'); end if;
  if r.finished_at is not null then return jsonb_build_object('ok', false, 'error', 'done'); end if;
  select * into l from public.ms_locks where episode = r.episode and id = p_target;
  if not found or p_tier is null or p_tier < 1 or p_tier > 3 then return jsonb_build_object('ok', false, 'error', 'target'); end if;
  have := coalesce((r.hints ->> p_target)::int, 0);
  if p_tier <= have then
    return jsonb_build_object('ok', true, 'texts', (select jsonb_agg(l.hints -> (i - 1)) from generate_series(1, have) i), 'tokens', r.tokens);
  end if;
  if p_tier <> have + 1 then return jsonb_build_object('ok', false, 'error', 'order'); end if;
  cost := p_tier;
  if r.tokens >= cost then
    update public.ms_runs set tokens = tokens - cost, hints = hints || jsonb_build_object(p_target, p_tier) where id = r.id returning * into r;
  else
    if coalesce(p_pay, 'token') <> 'piece' then return jsonb_build_object('ok', false, 'error', 'tokens', 'tokens', r.tokens); end if;
    if r.user_id is null or auth.uid() is null then return jsonb_build_object('ok', false, 'error', 'signin', 'tokens', r.tokens); end if;
    short := cost - r.tokens;
    left_n := public.spend_currency(r.user_id, 'piece', short, 'missing_study', 'hint:' || p_target || ':' || p_tier, r.id);
    if left_n < 0 then return jsonb_build_object('ok', false, 'error', 'funds', 'tokens', r.tokens); end if;
    update public.ms_runs set tokens = 0, bought = bought + short, hints = hints || jsonb_build_object(p_target, p_tier) where id = r.id returning * into r;
  end if;
  return jsonb_build_object('ok', true, 'texts', (select jsonb_agg(l.hints -> (i - 1)) from generate_series(1, p_tier) i), 'tokens', r.tokens, 'pieces', left_n);
end $$;

-- Combines two held cards. A pair that belongs together gives its deduction card (kept in the run); any other pair
-- costs 10 s. One try at a time (the same 1.5 s gap as wrong codes).
create or replace function public.ms_combine(p_run uuid, p_a text, p_b text)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare r public.ms_runs := public.ms_get(p_run); e public.ms_episodes; x jsonb;
begin
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'run'); end if;
  if r.finished_at is not null then return jsonb_build_object('ok', false, 'error', 'done'); end if;
  if p_a is null or p_b is null or p_a = p_b or not public.ms_held(r, p_a) or not public.ms_held(r, p_b) then
    return jsonb_build_object('ok', false, 'error', 'held');
  end if;
  if r.wrong_at is not null and now() - r.wrong_at < interval '1.5 seconds' then return jsonb_build_object('ok', false, 'error', 'slow'); end if;
  select * into e from public.ms_episodes where id = r.episode;
  select c into x from jsonb_array_elements(e.combos) c
   where (c ->> 'a' = p_a and c ->> 'b' = p_b) or (c ->> 'a' = p_b and c ->> 'b' = p_a) limit 1;
  if x is null then
    update public.ms_runs set penalty_ms = penalty_ms + 10000, wrong_at = now() where id = r.id returning * into r;
    return jsonb_build_object('ok', false, 'penalty_ms', r.penalty_ms);
  end if;
  if (x -> 'out' ->> 'id') = any (r.deductions) then return jsonb_build_object('ok', true, 'again', true, 'card', x -> 'out'); end if;
  update public.ms_runs set deductions = array_append(deductions, x -> 'out' ->> 'id') where id = r.id;
  return jsonb_build_object('ok', true, 'card', x -> 'out');
end $$;

-- The 신고. Needs the phone open. Once per run: a second call returns the first result.
-- p_evidence = { nature: [id, id], culprit: id, motive: id, place: id, drawer: id }.
create or replace function public.ms_report(p_run uuid, p_nature text, p_culprit text, p_motive text, p_place text, p_drawer text, p_evidence jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path to 'public'
as $$
declare
  r public.ms_runs := public.ms_get(p_run); e public.ms_episodes;
  n1 text := p_evidence -> 'nature' ->> 0; n2 text := p_evidence -> 'nature' ->> 1;
  ok_nature boolean; ok_culprit boolean; ok_motive boolean; ok_place boolean; ok_drawer boolean;
  v_ending text; v_bonus boolean; v_score integer; v_first boolean; v_proven integer;
begin
  if r.id is null then return jsonb_build_object('error', 'run'); end if;
  if r.finished_at is not null then return public.ms_result(r); end if;
  if not ('phone' = any (r.solved)) then return jsonb_build_object('error', 'locked'); end if;
  select * into e from public.ms_episodes where id = r.episode;
  ok_nature := p_nature = e.key ->> 'nature' and n1 is distinct from n2 and public.ms_held(r, n1) and public.ms_held(r, n2)
    and ((public.ms_in(e.evidence -> 'nature' -> 'notSuicide', n1) and public.ms_in(e.evidence -> 'nature' -> 'plan', n2))
      or (public.ms_in(e.evidence -> 'nature' -> 'notSuicide', n2) and public.ms_in(e.evidence -> 'nature' -> 'plan', n1)));
  ok_culprit := p_culprit = e.key ->> 'culprit' and public.ms_in(e.evidence -> 'culprit', p_evidence ->> 'culprit') and public.ms_held(r, p_evidence ->> 'culprit');
  ok_motive := p_motive = e.key ->> 'motive' and public.ms_in(e.evidence -> 'motive', p_evidence ->> 'motive') and public.ms_held(r, p_evidence ->> 'motive');
  ok_place := p_place = e.key ->> 'place' and public.ms_in(e.evidence -> 'place', p_evidence ->> 'place') and public.ms_held(r, p_evidence ->> 'place');
  ok_drawer := p_drawer = e.key ->> 'drawer' and public.ms_in(e.evidence -> 'drawer', p_evidence ->> 'drawer') and public.ms_held(r, p_evidence ->> 'drawer');
  v_ending := case
    when p_nature = 'lost' then 'lost'
    when p_nature = 'suicide' then 'suicide'
    when p_culprit is distinct from e.key ->> 'culprit' then 'bad'
    when ok_nature and ok_culprit and ok_motive and ok_place then 'true'
    else 'normal' end;
  v_bonus := ok_drawer;
  v_proven := case when ok_nature then 2 else 0 end + ok_culprit::int + ok_motive::int + ok_place::int + ok_drawer::int;
  v_score := case v_ending when 'true' then 1000 when 'normal' then 600 else 200 end + case when v_bonus then 200 else 0 end + 30 * v_proven + 50 * r.tokens;
  v_first := r.user_id is not null and not exists (select 1 from public.ms_runs x where x.user_id = r.user_id and x.episode = r.episode and x.ranked);
  update public.ms_runs set finished_at = now(), ending = v_ending, bonus = v_bonus, score = v_score, ranked = v_first,
         answers = jsonb_build_object('nature', p_nature, 'culprit', p_culprit, 'motive', p_motive, 'place', p_place, 'drawer', p_drawer, 'evidence', p_evidence,
           'checks', jsonb_build_object('nature', ok_nature, 'culprit', ok_culprit, 'motive', ok_motive, 'place', ok_place, 'drawer', ok_drawer))
   where id = r.id returning * into r;
  return public.ms_result(r);
end $$;

create or replace function public.ms_ranking(p_episode text default 'ep1', p_limit integer default 20)
returns table (rank integer, nickname text, avatar_url text, score integer, time_ms bigint, ending text, is_me boolean)
language sql stable security definer set search_path to 'public'
as $$
  with ranked as (
    select r.user_id, r.score, r.active_ms + r.penalty_ms as t, r.ending,
           row_number() over (order by r.score desc, r.active_ms + r.penalty_ms asc, r.finished_at asc)::int as rn
      from public.ms_runs r join public.profiles p on p.id = r.user_id
     where r.episode = p_episode and r.ranked and coalesce(p.show_in_hall, true)
  )
  select k.rn, coalesce(nullif(btrim(p.nickname), ''), 'Player'), p.avatar_url, k.score, k.t, k.ending, k.user_id = auth.uid()
    from ranked k join public.profiles p on p.id = k.user_id
   where k.rn <= least(greatest(p_limit, 1), 100) or k.user_id = auth.uid()
   order by k.rn;
$$;

revoke all on function public.ms_start(text, boolean) from public;
revoke all on function public.ms_state(uuid) from public;
revoke all on function public.ms_ping(uuid) from public;
revoke all on function public.ms_try(uuid, text, text) from public;
revoke all on function public.ms_found(uuid, text) from public;
revoke all on function public.ms_hint(uuid, text, integer, text) from public;
revoke all on function public.ms_report(uuid, text, text, text, text, text, jsonb) from public;
revoke all on function public.ms_combine(uuid, text, text) from public;
revoke all on function public.ms_ranking(text, integer) from public;
grant execute on function public.ms_start(text, boolean) to anon, authenticated;
grant execute on function public.ms_state(uuid) to anon, authenticated;
grant execute on function public.ms_ping(uuid) to anon, authenticated;
grant execute on function public.ms_try(uuid, text, text) to anon, authenticated;
grant execute on function public.ms_found(uuid, text) to anon, authenticated;
grant execute on function public.ms_hint(uuid, text, integer, text) to anon, authenticated;
grant execute on function public.ms_report(uuid, text, text, text, text, text, jsonb) to anon, authenticated;
grant execute on function public.ms_combine(uuid, text, text) to anon, authenticated;
grant execute on function public.ms_ranking(text, integer) to anon, authenticated;

-- 4. Seed: not in git (it holds the answers). build-sql.ts writes it to the maker's private folder (scripts/missing-study/secret.ts).
-- BEGIN SEED
insert into public.ms_episodes (id, start_tokens, key, endings, bonus_clues, public_clues, evidence, combos) values
  ('ep1', 2, $ms${"nature":"plan","culprit":"no","motive":"royalty","place":"seaside","drawer":"jaemin"}$ms$::jsonb, $ms${"true":{"id":"true","title":"마지막 퍼즐","sub":"TRUE END","scenes":[{"bg":"night","cast":[{"id":"no","expr":"shock"}],"lines":[{"text":"11월 16일 밤 23시 40분. 당신의 신고를 받은 경찰차가 해송리로 달렸다. 만조까지 다섯 시간 반."},{"text":"바다 집 앞. 손전등을 든 관리인이 돌아섰다."},{"who":"no","text":"…여기까지, 어떻게."},{"text":"그의 주머니에서 고래 모양 나무 열쇠고리가 떨어졌다."}]},{"bg":"seaside","cast":[{"id":"doha","expr":"smile"}],"lines":[{"text":"안방 문은 밖에서 잠겨 있었다. 작가는 담요를 두르고 창가에 앉아 있었다."},{"who":"doha","text":"역시. 당신이라면 열 거라고 했잖아요."},{"who":"doha","text":"노 씨… 아니, 만석 씨. 6년 동안 이름 한 번 제대로 불러 준 적이 없었군요."},{"text":"코트 속 유서는 노만석이 여섯 달 동안 연습한 필체였다. 그는 횡령과 감금, 살인 미수 혐의로 체포되었다."}]},{"bg":"dawn","cast":[{"id":"doha","expr":"smile"}],"lines":[{"text":"11월 17일 새벽 5시 12분. 해송리에 만조가 찾아왔다. 바다는 아무것도 가져가지 않았다."},{"text":"『마지막 퍼즐』은 예정대로 그날 나왔다."},{"who":"doha","text":"100번 문제는 비워 두었어요. 이 퍼즐집의 마지막 문제는 당신이 푼 이 사건이에요."},{"text":"책날개에는 새 이름이 하나 더 실렸다. 공동 출제 강하늘."}]}],"bonus":{"bg":"study","cast":[{"id":"jaemin","expr":"sad"},{"id":"doha","expr":"smile"}],"lines":[{"who":"jaemin","text":"삼촌… 서랍, 제가 그랬어요. 돈이 급해서. 죄송해요."},{"who":"doha","text":"알고 있었다. 문자 아직 안 읽었지? 그날 아침에 오라고 했잖니."},{"text":"재민은 그제야 \"1\"이 떠 있던 메시지를 읽었다. 둘은 서재에서 오래 이야기했다."}]}},"normal":{"id":"normal","title":"늦은 구조","sub":"NORMAL END","scenes":[{"bg":"police","cast":[{"id":"no","expr":"nervous"}],"lines":[{"text":"노 씨는 붙잡혔다. 하지만 당신의 추리에는 빈칸이 있었고, 그는 끝내 입을 열지 않았다."},{"text":"경찰은 이틀 밤을 엉뚱한 곳에서 보냈다."}]},{"bg":"seaside","cast":[{"id":"doha","expr":"sad"}],"lines":[{"text":"11월 17일 새벽 5시. 해송리 바닷가에 경찰이 닿았을 때, 물은 이미 무릎까지 차 있었다."},{"who":"doha","text":"조금 늦었지만… 와 줘서 고마워요."},{"text":"작가는 가까스로 구조되었다. 『마지막 퍼즐』의 출간은 한 달 미뤄졌다."},{"text":"빈칸을 채울 증거는 서재와 휴대폰 어딘가에 있었다. 다시 맞춰 보세요."}]}]},"bad":{"id":"bad","title":"닫힌 서재","sub":"BAD END","scenes":[{"bg":"police","cast":[{"id":"jaemin","expr":"shock"}],"lines":[{"text":"당신의 신고로 경찰은 엉뚱한 사람을 불러 앉혔다."},{"who":"jaemin","text":"서랍은 제가 그랬어요! 근데 삼촌은… 정말 몰라요!"},{"text":"모두의 눈이 그쪽을 향한 사이, 아무도 보지 않던 사람이 있었다."}]},{"bg":"night","cast":[],"lines":[{"text":"11월 17일 새벽 5시 12분. 해송리에 만조가 찾아왔다."},{"text":"그날 아침, 관리인 노 씨가 경찰서를 찾았다. 작가의 코트에서 나온 봉투 한 장을 들고."},{"text":"서재 문은 다시 닫혔다. 아무도 눈여겨보지 않은 사람을 떠올려 보세요."}]}]},"suicide":{"id":"suicide","title":"종결된 유서","sub":"BAD END","scenes":[{"bg":"police","cast":[{"id":"no","expr":"sad"}],"lines":[{"text":"당신은 유서를 믿었다. 경찰은 바닷가를 수색했다."},{"who":"no","text":"선생님은… 사모님 곁으로 가신 겁니다. 요즘 많이 힘들어하셨어요."}]},{"bg":"night","cast":[],"lines":[{"text":"11월 17일 새벽 5시 12분. 해송리에 만조가 찾아왔다."},{"text":"사건은 \"유서를 남긴 실종\"으로 정리되었다."},{"text":"관리인이 고개를 숙인 채 웃고 있었다는 것을, 아무도 보지 못했다. 언제나처럼."},{"text":"유서를 쓴 사람이 정말 작가였을까. 다시 서재로."}]}]},"lost":{"id":"lost","title":"끝나지 않는 수색","sub":"BAD END","scenes":[{"bg":"police","cast":[{"id":"no","expr":"neutral"}],"lines":[{"text":"당신은 산책 중 길을 잃은 것이라 결론지었다. 수색대는 뒷산을 사흘 동안 훑었다."},{"who":"no","text":"아침 6시에 나가시는 걸 분명히 봤습니다."}]},{"bg":"night","cast":[],"lines":[{"text":"같은 시각, 해송리의 바다는 조용히 차오르고 있었다."},{"text":"수색은 끝나지 않았다."},{"text":"11월의 빗속에, 코트를 두고 산책을 나가는 사람이 있을까. 다시 서재로."}]}]}}$ms$::jsonb, array['torn-page', 'receipt', 'c-log-rubbing']::text[], array['letter', 'wedding-photo', 'calendar', 'coat-left', 'fake-note', 'calendar-june', 'key-hook', 'caretaker-log', 'proof', 'forced-drawer', 'garage-empty', 'pattern-note']::text[], $ms${"nature":{"notSuicide":["d-note-error","d-future","d-bank","d-warned"],"plan":["d-tide","d-searcher","d-prewritten","d-warned","c-search-history","c-log-rubbing","c-warning"]},"culprit":["d-driver","d-awake","d-no-walk","d-prewritten","d-searcher","d-deleted","d-warned","c-warning","c-log-rubbing","torn-page","key-hook","c-feed-key"],"motive":["d-skim","d-deleted","c-bank-sms","c-vault-bank","c-memo-check","c-vault-capture"],"place":["d-tide","c-parking","c-map-last","c-album-house","c-search-history","c-warning"],"drawer":["d-drawer","receipt","torn-page"]}$ms$::jsonb, $ms$[{"a":"fake-note","b":"calendar-june","out":{"id":"d-note-error","kind":"deduction","title":"유서의 오류","about":["doha"],"from":["fake-note","calendar-june"],"summary":"유서는 \"결혼 40년\". 달력은 \"결혼 45주년\".","lines":["숫자로 먹고산 퍼즐 작가가 결혼한 햇수를 5년이나 틀렸다.","이 유서는 작가가 쓴 것이 아니다."]}},{"a":"fake-note","b":"c-unread-jaemin","out":{"id":"d-future","kind":"deduction","title":"내일을 약속한 사람","about":["doha","jaemin"],"from":["fake-note","c-unread-jaemin"],"summary":"유서의 날 밤 22:30, 그는 \"내일 아침에 들러라\"라고 보냈다.","lines":["떠날 사람은 내일 아침의 약속을 잡지 않는다."]}},{"a":"fake-note","b":"c-bank-appointment","out":{"id":"d-bank","kind":"deduction","title":"은행 상담 예약","about":["doha","no"],"from":["fake-note","c-bank-appointment"],"summary":"11/14 10:00 은행 상담을 직접 예약해 둔 사람의 \"11/14 새벽\" 유서.","lines":["그는 그날 아침 은행에 갈 생각이었다."]}},{"a":"c-warning","b":"fake-note","out":{"id":"d-warned","kind":"deduction","title":"예고된 유서","about":["doha","no"],"from":["c-warning","fake-note"],"summary":"작가는 자신이 \"스스로 떠난 사람\"으로 꾸며질 것을 미리 적어 두었다.","lines":["유서도, 산책도 믿지 마라 — 11/12의 작가.","그리고 유서는 정말로 나타났다."]}},{"a":"caretaker-log","b":"c-health-zero","out":{"id":"d-no-walk","kind":"deduction","title":"없었던 산책","about":["no","doha"],"from":["caretaker-log","c-health-zero"],"summary":"\"06:00 산책 나가심\" — 그 시각 걸음 수 0.","lines":["밴드를 찬 채 걸음 0. 노 씨가 본 산책은 없었다."]}},{"a":"c-log-rubbing","b":"caretaker-log","out":{"id":"d-prewritten","kind":"deduction","title":"미리 쓴 산책","about":["no"],"from":["c-log-rubbing","caretaker-log"],"summary":"11/14의 산책은 11/12에 이미 적혀 있었다.","lines":["일어날 일을 이틀 전에 적어 둔 사람."],"moment":"그는 처음부터… 이 산책을 계획했다."}},{"a":"torn-page","b":"caretaker-log","out":{"id":"d-awake","kind":"deduction","title":"잠들지 않은 관리인","about":["no"],"from":["torn-page","caretaker-log"],"summary":"\"22:00 저도 일찍 잠\" — 뜯긴 장에는 00:20, 01:30의 기록.","lines":["그 밤 노 씨는 깨어 있었고, 그 장을 뜯어냈다."]}},{"a":"key-hook","b":"c-parking","out":{"id":"d-driver","kind":"deduction","title":"새벽 2시의 운전자","about":["no"],"from":["key-hook","c-parking"],"summary":"차 키는 \"노 씨 보관\". 차는 02:03에 나갔다.","lines":["키를 가진 사람이 차를 몰았다."]}},{"a":"c-search-history","b":"c-parking","out":{"id":"d-tide","kind":"deduction","title":"만조의 시각","about":["doha","no"],"from":["c-search-history","c-parking"],"summary":"차는 해송리에. 검색은 \"해송리 11/17 만조 05:12\".","lines":["계획된 시각은 11월 17일 새벽 5시 12분.","출간일 새벽 — 아직 시간이 있다."],"moment":"아직 살아 있다. 만조까지 남은 건 오늘 밤뿐."}},{"a":"c-search-history","b":"c-sleep-1112","out":{"id":"d-searcher","kind":"deduction","title":"노트북 앞의 사람","about":["no","doha"],"from":["c-search-history","c-sleep-1112"],"summary":"검색 시각 23:41 ~ 23:59, 작가는 잠들어 있었다.","lines":["그 밤 집에 있던 사람은 작가와 노 씨뿐."]}},{"a":"c-taxi","b":"c-jaemin-license","out":{"id":"d-jaemin-clear","kind":"deduction","title":"택시를 탄 이유","about":["jaemin"],"from":["c-taxi","c-jaemin-license"],"summary":"재민은 면허 정지. 00:24 택시로 집에 갔다.","lines":["새벽 2시에 차를 몬 사람은 재민이 아니다."]}},{"a":"c-haneul-live","b":"c-first-snow","out":{"id":"d-haneul-clear","kind":"deduction","title":"진짜 라이브","about":["haneul"],"from":["c-haneul-live","c-first-snow"],"summary":"라이브 02:28 \"지금 첫눈!\" — 솔밭동 첫눈 관측 02:28.","lines":["녹화가 아니었다. 그 시각 하늘은 집에 있었다."]}},{"a":"c-mikyung-airport","b":"c-parking","out":{"id":"d-mikyung-clear","kind":"deduction","title":"하늘 위의 편집장","about":["mikyung"],"from":["c-mikyung-airport","c-parking"],"summary":"01:30 출발편. 차는 02:03에 나갔다.","lines":["그 시각 편집장은 비행기 안이었다."]}},{"a":"c-bank-sms","b":"c-vault-bank","out":{"id":"d-skim","kind":"deduction","title":"6년의 이체","about":["no","doha"],"from":["c-bank-sms","c-vault-bank"],"summary":"\"노○○\" = 노만석. 72회, 8,640만 원.","lines":["인세 통장에서 6년 동안 빠져나간 돈."]}},{"a":"c-deleted","b":"c-vault-capture","out":{"id":"d-deleted","kind":"deduction","title":"지워진 은행 약속","about":["no","doha"],"from":["c-deleted","c-vault-capture"],"summary":"지워진 메시지: \"내일 같이 은행에 가세.\"","lines":["노 씨는 은행 약속을 알았고, 그 메시지는 사라졌다."]}},{"a":"receipt","b":"forced-drawer","out":{"id":"d-drawer","kind":"deduction","title":"서랍을 연 손님","about":["jaemin"],"from":["receipt","forced-drawer"],"summary":"22:52 집 앞 편의점 영수증(회원 윤재*)이 서랍 근처에.","lines":["돈만 사라진 서랍. 그 밤 온 손님은 재민."]}}]$ms$::jsonb)
on conflict (id) do update set start_tokens = excluded.start_tokens, key = excluded.key, endings = excluded.endings, bonus_clues = excluded.bonus_clues, public_clues = excluded.public_clues, evidence = excluded.evidence, combos = excluded.combos;
insert into public.ms_locks (episode, id, kind, answers, requires, reveal, hints) values
  ('ep1', 'door', 'digits', array['1112']::text[], array[]::text[], $ms${"toast":"딸깍. 서재 문이 열렸다."}$ms$::jsonb, $ms$["손에 든 편지를 다시 보세요. 글보다 봉투 쪽.","우체국 소인의 날짜. 월과 일, 네 자리.","1112"]$ms$::jsonb),
  ('ep1', 'lockbox', 'digits', array['0611']::text[], array['door']::text[], $ms${"toast":"금고 안에 휴대폰과 쪽지가 있다.","grant":["pattern-note"]}$ms$::jsonb, $ms$["금고 뚜껑의 각인과 같은 표시가 서재 어딘가에 있어요.","벽걸이 달력을 넘겨 ♥ 표시가 있는 날을 찾으세요. 월일 네 자리.","0611"]$ms$::jsonb),
  ('ep1', 'phone', 'slither', array['001110110110100010100101101000010101000010001001010010000101110100000101110010000110']::text[], array['lockbox']::text[], $ms${"toast":"잠금 해제. 작가의 휴대폰이다.","clues":[{"id":"c-bank-sms","kind":"sms","title":"솔빛은행 출금 알림","about":["no","doha"],"meta":"문자 · 매달 25일","summary":"매달 25일 자동이체 알림.","rows":[["09/25","노○○ 1,200,000원 이체"],["10/25","노○○ 1,200,000원 이체"],["11/11","[솔빛은행] 2020~2026 거래내역 발급 완료"]],"lines":["인세가 들어오는 통장에서 빠져나간 돈."]},{"id":"c-memo-check","kind":"memo","title":"\"통장 확인할 것\"","about":["doha"],"meta":"메모 · 11/02, 11/06, 11/10","summary":"같은 메모가 세 번.","lines":["11/02 통장 확인할 것","11/06 통장 확인할 것!!","11/10 통장 확인할 것. 이번엔 꼭. 은행 가서 직접."]},{"id":"c-deleted","kind":"chat","title":"노 씨와의 대화: 삭제된 메시지","about":["no","doha"],"meta":"톡톡 · 11/13 20:30","summary":"11/13 20:30 작가가 보낸 메시지가 지워져 있다.","chat":[{"from":"me","t":"20:30","deleted":true},{"from":"no","t":"20:41","text":"네 선생님. 푹 주무세요."}]},{"id":"c-unread-jaemin","kind":"chat","title":"읽지 않은 \"1\"","about":["jaemin","doha"],"meta":"톡톡 · 11/13 22:30","summary":"11/13 22:30 작가 → 재민. 아직 읽지 않음.","chat":[{"from":"me","t":"22:30","text":"재민아, 내일 아침에 들러라. 네 빚 이야기, 같이 방법을 찾아보자.","unread":true}]},{"id":"c-jaemin-debt","kind":"chat","title":"재민의 부탁","about":["jaemin"],"meta":"톡톡 · 11/09","summary":"11/09 재민의 부탁.","chat":[{"from":"jaemin","t":"11/09","text":"삼촌 이번 달만 좀… 진짜 마지막이에요."},{"from":"me","t":"11/09","text":"돈보다 네 얘기를 먼저 듣고 싶구나."}]},{"id":"c-jaemin-story","kind":"feed","title":"재민의 스토리","about":["jaemin"],"art":"convenience","meta":"피드 · 11/14 00:05","summary":"11/14 00:05 스토리.","lines":["삼촌네 앞 편의점. 오늘 최악. 택시 기다리는 중 🥲"]},{"id":"c-taxi","kind":"taxi","title":"택시 가족 결제 기록","about":["jaemin"],"meta":"택시 앱","summary":"가족 결제 이용 기록.","rows":[["11/13 22:31 → 22:58","솔밭역 → 윤도하 작가 댁 · 윤재민"],["11/14 00:24 → 00:51","하루편의점 솔밭점 → 재민 집 · 윤재민"]]},{"id":"c-mikyung-contract","kind":"chat","title":"편집장과의 계약 다툼","about":["mikyung"],"meta":"톡톡 · 11/10","summary":"11/10 원고 마감과 계약 이야기.","chat":[{"from":"mikyung","t":"11/10","text":"선생님, 마지막 문제 원고 이번 주까지예요. 안 주시면 계약 다시 봐야 해요."},{"from":"me","t":"11/10","text":"마지막 문제는 내가 정할 때 정하겠네."}]},{"id":"c-mikyung-airport","kind":"feed","title":"편집장의 공항 라운지","about":["mikyung"],"art":"lounge","meta":"톡톡 00:35 · 피드 00:40","summary":"11/14 00:35 톡톡 · 00:40 피드.","lines":["톡톡 00:35 \"공항이에요. 도서전 다녀와서 계약 얘기 마저 해요.\"","피드 00:40 \"새벽 비행기 ✈️ 교정지는 기내에서.\"","도서전 출장 · 01:30 출발편"]},{"id":"c-haneul-credit","kind":"chat","title":"제자의 부탁","about":["haneul"],"meta":"톡톡 · 11/08","summary":"11/08 공동 출제 이름 이야기.","chat":[{"from":"haneul","t":"11/08","text":"선생님, 이번 책엔 제 이름도 공동 출제로 넣어 주시면 안 될까요?"},{"from":"me","t":"11/08","text":"출간 전에 꼭 이야기하자. 약속하마."}]},{"id":"c-haneul-live","kind":"feed","title":"제자의 새벽 라이브","about":["haneul"],"art":"live","meta":"피드 · 01:00~03:10","summary":"11/14 새벽 라이브 다시보기.","lines":["다시보기 01:00 ~ 03:10 · 시청 312명","\"새벽 출제 라이브 — 선생님 몰래 만드는 퍼즐 ㅎㅎ\"","02:28 \"와 지금 첫눈 와요!!\" 창밖을 비춘다."]},{"id":"c-group-walk","kind":"chat","title":"\"산책 나가시는 걸 봤습니다\"","about":["no"],"meta":"톡톡 출간팀 · 11/14 09:12","summary":"11/14 09:12 출간팀 단톡방.","chat":[{"from":"no","t":"09:12","text":"아침 6시에 산책 나가시는 걸 제가 봤습니다. 요즘 깜빡깜빡하셨으니… 걱정입니다."},{"from":"mikyung","t":"09:15","text":"네? 선생님이요?"}]},{"id":"c-health-zero","kind":"health","title":"11/14 아침 걸음 수 0","about":["doha","no"],"meta":"헬스 · 손목 밴드","summary":"11/14 06:00 ~ 09:00 걸음 0 (밴드 착용 중).","bars":[0,0,6,4,0,0,0,0,0,0,0,0],"barLabels":["0시","","2시","","4시","","6시","","8시","","10시",""],"mark":6,"lines":["밴드 착용 중 · 01:52 깨어남 · 06:00~09:00 걸음 0","평소: 매일 06:30 전후 3천 보 안팎"]},{"id":"c-health-checkup","kind":"health","title":"인지 검사 결과: 정상","about":["doha"],"meta":"헬스 · 11/05 병원","summary":"11/05 정기 검진 결과.","lines":["11/05 정기 검진 · 기억력 검사 정상 범위","작가 메모: \"까먹을까 봐 적는 게 아니라, 적으니까 안 까먹는 거다.\""]},{"id":"c-feed-background","kind":"feed","title":"언제나 뒤에 서 있던 사람","about":["no"],"art":"contest-2024","meta":"피드 · 2019, 2024 행사 사진","summary":"2019 · 2024 행사 사진.","lines":["2019 출간 기념회, 2024 퍼즐 대회 시상식."]},{"id":"c-bank-appointment","kind":"sms","title":"11/14 10:00 은행 상담 예약","about":["doha"],"meta":"문자 · 11/13 17:00","summary":"11/14(금) 10:00 창구 상담 예약 확인.","rows":[["11/13 17:00","[솔빛은행] 11/14(금) 10:00 창구 상담 예약 확인 · 예약자 윤도하"]]},{"id":"c-first-snow","kind":"sms","title":"솔밭동 첫눈","about":[],"meta":"문자 · 기상 알림","summary":"11/14 02:28 솔밭동 첫눈 관측.","rows":[["11/14 02:28","[기상알림] 솔밭동 첫눈 관측. 새벽 기온 -1℃"]]},{"id":"c-sleep-1112","kind":"health","title":"11/12 밤 수면 기록","about":["doha"],"meta":"헬스 · 손목 밴드","summary":"11/12 22:40 ~ 11/13 06:20 수면.","lines":["11/12 22:40 잠듦 · 11/13 06:20 깨어남","중간에 깬 기록 없음"]},{"id":"c-jaemin-license","kind":"chat","title":"재민의 면허","about":["jaemin"],"meta":"톡톡 · 11/02","summary":"11/02 \"면허 정지라 차는 못 빌려요.\"","chat":[{"from":"jaemin","t":"11/02","text":"삼촌 차 좀 빌리려 했는데 저 면허 정지라 안 되겠어요 ㅎㅎ"}]},{"id":"c-contract","kind":"chat","title":"계약서 제12조","about":["mikyung"],"meta":"톡톡 · 11/13 19:02","summary":"\"저자 사망 시 미발표 원고의 권리는 출판사에 귀속.\"","chat":[{"from":"mikyung","t":"19:02","text":"선생님, 계약서 12조 다시 보세요. 선생님이 안 계셔도 책은 나옵니다."}],"lines":["첨부: 계약서.pdf — 제12조 저자 사망 시 미발표 원고(100번 문제 포함)의 권리는 출판사에 귀속한다."]},{"id":"c-haneul-key","kind":"chat","title":"하늘의 여벌 열쇠","about":["haneul"],"meta":"톡톡 출간팀 · 11/12","summary":"\"서재 여벌 열쇠 저한테 있으니까요.\"","chat":[{"from":"haneul","t":"11/12 10:07","text":"자료는 제가 가져갈게요! 서재 여벌 열쇠 저한테 있으니까요 ㅎㅎ"}]},{"id":"c-feed-key","kind":"feed","title":"차 키를 든 노 씨","about":["no"],"art":"signing-2022","meta":"피드 · 2022 사인회","summary":"2022 사인회. 작가의 차 앞에서.","lines":["\"사인회 끝! 우리 고래(차)도 수고했어\"","차 번호판: 37가 3478","노 씨 손에 고래 모양 나무 열쇠고리."]}],"phone":{"owner":"윤도하","chats":[{"id":"team","title":"『마지막 퍼즐』 출간팀","faces":["mikyung","haneul"],"group":true,"last":"선생님 연락 되시는 분…","lastT":"11/15","badge":23,"msgs":[{"from":"mikyung","t":"11/12 10:02","text":"표지 시안 최종이에요. 고래 그림 좋다고 하셨던 걸로."},{"from":"haneul","t":"11/12 10:05","text":"와 예뻐요! 선생님 사모님 생각나요."},{"from":"haneul","t":"11/12 10:07","text":"자료는 제가 가져갈게요! 서재 여벌 열쇠 저한테 있으니까요 ㅎㅎ","clue":"c-haneul-key"},{"from":"me","t":"11/12 10:40","text":"좋군. 윤희가 봤으면 좋아했겠어."},{"from":"no","t":"11/12 11:00","text":"선생님 내일 저녁은 생선으로 준비하겠습니다."},{"from":"sys","t":"11/14","text":"11월 14일 금요일"},{"from":"no","t":"09:12","text":"아침 6시에 산책 나가시는 걸 제가 봤습니다. 요즘 깜빡깜빡하셨으니… 걱정입니다.","clue":"c-group-walk"},{"from":"mikyung","t":"09:15","text":"네? 선생님이요? 저 지금 도서전이라 바로 못 가요 ㅠ"},{"from":"haneul","t":"09:20","text":"선생님 산책은 늘 밴드 차고 7시 전에 돌아오시는데…"},{"from":"no","t":"09:24","text":"경찰에 신고했습니다. 너무 걱정 마세요."},{"from":"mikyung","t":"11/15 08:01","text":"선생님 연락 되시는 분…"}]},{"id":"no","title":"노 씨","faces":["no"],"last":"네 선생님. 푹 주무세요.","lastT":"11/13","msgs":[{"from":"no","t":"11/11 18:10","text":"선생님 저녁 드셨어요? 은행 일은 제가 보고 오겠습니다."},{"from":"me","t":"11/11 18:30","text":"아니, 이번엔 내가 직접 보겠네."},{"from":"sys","t":"11/13","text":"11월 13일 목요일"},{"from":"me","t":"20:30","deleted":true,"clue":"c-deleted"},{"from":"no","t":"20:41","text":"네 선생님. 푹 주무세요."}]},{"id":"jaemin","title":"재민이","faces":["jaemin"],"last":"재민아, 내일 아침에 들러라…","lastT":"11/13","msgs":[{"from":"jaemin","t":"11/02 14:20","text":"삼촌 차 좀 빌리려 했는데 저 면허 정지라 안 되겠어요 ㅎㅎ","clue":"c-jaemin-license"},{"from":"jaemin","t":"11/09 23:11","text":"삼촌 이번 달만 좀… 진짜 마지막이에요.","clue":"c-jaemin-debt"},{"from":"me","t":"11/09 23:40","text":"돈보다 네 얘기를 먼저 듣고 싶구나."},{"from":"sys","t":"11/13","text":"11월 13일 목요일"},{"from":"me","t":"22:30","text":"재민아, 내일 아침에 들러라. 네 빚 이야기, 같이 방법을 찾아보자.","unread":true,"clue":"c-unread-jaemin"}]},{"id":"mikyung","title":"서미경 편집장","faces":["mikyung"],"last":"공항이에요. 도서전 다녀와서…","lastT":"11/14","msgs":[{"from":"mikyung","t":"11/10 15:00","text":"선생님, 마지막 문제 원고 이번 주까지예요. 안 주시면 계약 다시 봐야 해요.","clue":"c-mikyung-contract"},{"from":"me","t":"11/10 15:30","text":"마지막 문제는 내가 정할 때 정하겠네."},{"from":"mikyung","t":"11/10 15:31","text":"선생님!!"},{"from":"mikyung","t":"11/13 19:02","text":"선생님, 계약서 12조 다시 보세요. 선생님이 안 계셔도 책은 나옵니다.","clue":"c-contract"},{"from":"mikyung","t":"11/14 00:35","text":"공항이에요. 도서전 다녀와서 계약 얘기 마저 해요. 화내서 죄송해요.","clue":"c-mikyung-airport"}]},{"id":"haneul","title":"하늘이","faces":["haneul"],"last":"라이브 다시보기 보내드려요!","lastT":"11/14","msgs":[{"from":"haneul","t":"11/08 20:00","text":"선생님, 이번 책엔 제 이름도 공동 출제로 넣어 주시면 안 될까요?","clue":"c-haneul-credit"},{"from":"me","t":"11/08 20:30","text":"출간 전에 꼭 이야기하자. 약속하마."},{"from":"haneul","t":"11/14 03:15","text":"라이브 다시보기 보내드려요! 선생님 퍼즐 따라 만들어 봤어요 ㅎㅎ"}]}],"feed":{"me":{"name":"doha.puzzle","bio":"퍼즐 만드는 할아버지 · 『도하의 퍼즐』 1~11권"},"stories":[{"id":"s-jaemin","who":"jaemin","t":"11/14 00:05","art":"convenience","text":"삼촌네 앞 편의점. 오늘 최악. 택시 기다리는 중 🥲","clue":"c-jaemin-story"},{"id":"s-mikyung","who":"mikyung","t":"11/14 00:40","art":"lounge","text":"새벽 비행기 ✈️ 교정지는 기내에서.","clue":"c-mikyung-airport"},{"id":"s-haneul","who":"haneul","t":"11/14 01:00","art":"live","text":"LIVE 다시보기 · 새벽 출제 라이브","clue":"c-haneul-live"}],"posts":[{"id":"p-live","who":"haneul","t":"11/14 01:00","art":"live","kind":"live","live":{"from":"01:00","to":"03:10","viewers":312},"caption":"새벽 출제 라이브 — 선생님 몰래 만드는 퍼즐 ㅎㅎ (집에서) · 02:28 \"와 지금 첫눈 와요!!\"","likes":88,"clue":"c-haneul-live"},{"id":"p-lounge","who":"mikyung","t":"11/14 00:40","art":"lounge","caption":"새벽 비행기 ✈️ 교정지는 기내에서. #도서전","likes":41,"place":"공항 라운지","clue":"c-mikyung-airport"},{"id":"p-2024","who":"doha","t":"2024.05","art":"contest-2024","caption":"전국 퍼즐 대회 시상식. 올해도 아이들이 나보다 빠르다.","likes":214,"clue":"c-feed-background"},{"id":"p-2022","who":"doha","t":"2022.09","art":"signing-2022","caption":"사인회 끝! 우리 고래(차)도 수고했어 🐋","likes":187,"clue":"c-feed-key"},{"id":"p-2019","who":"doha","t":"2019.03","art":"launch-2019","caption":"『도하의 퍼즐 8』 출간 기념회. 와 주신 분들 고맙습니다.","likes":302,"clue":"c-feed-background"}]},"sms":[{"id":"bank","from":"솔빛은행","preview":"[솔빛은행] 거래내역 발급 완료","t":"11/11","msgs":[{"t":"09/25 10:00","text":"[솔빛은행] 윤도하님 인세통장 → 노○○ 1,200,000원 자동이체 완료","clue":"c-bank-sms"},{"t":"10/25 10:00","text":"[솔빛은행] 윤도하님 인세통장 → 노○○ 1,200,000원 자동이체 완료","clue":"c-bank-sms"},{"t":"11/11 14:20","text":"[솔빛은행] 요청하신 2020~2026 거래내역서 발급이 완료되었습니다.","clue":"c-bank-sms"},{"t":"11/13 17:00","text":"[솔빛은행] 11/14(금) 10:00 창구 상담 예약이 확인되었습니다. 예약자 윤도하","clue":"c-bank-appointment"}]},{"id":"hospital","from":"솔밭내과","preview":"검진 결과 안내","t":"11/05","msgs":[{"t":"11/05 16:00","text":"[솔밭내과] 윤도하님 정기 검진 결과: 기억력 검사 정상 범위입니다. 다음 검진 5월.","clue":"c-health-checkup"}]},{"id":"weather","from":"기상알림","preview":"[기상알림] 솔밭동 첫눈 관측","t":"11/14","msgs":[{"t":"11/13 21:00","text":"[기상알림] 내일 새벽 솔밭동 비 또는 눈. 기온 영하."},{"t":"11/14 02:28","text":"[기상알림] 솔밭동 첫눈 관측. 새벽 기온 -1℃","clue":"c-first-snow"}]},{"id":"parking","from":"바로주차","preview":"[바로주차] 입차 알림","t":"11/14","msgs":[{"t":"11/14 03:21","text":"[바로주차] 37가 34** 입차가 확인되었습니다. 자세한 내용은 앱에서 확인하세요."}]}],"photos":[{"id":"ph-cover","art":"puzzle-cover","caption":"『마지막 퍼즐』 표지 시안","t":"11/12"},{"id":"ph-manu","art":"manuscript","caption":"99번까지 완성. 100번은 아직.","t":"11/10"},{"id":"ph-cat","art":"cat","caption":"옆집 고양이가 또 왔다","t":"10/30"},{"id":"ph-note","art":"desk-note","caption":"중요한 건 캡처해서 보안 폴더에","t":"10/02"}],"memos":[{"id":"m-check","title":"통장 확인할 것","t":"11/10","pinned":true,"clue":"c-memo-check","body":["11/02 통장 확인할 것","11/06 통장 확인할 것!!","11/10 통장 확인할 것. 이번엔 꼭. 은행 가서 직접."]},{"id":"m-album","title":"잊지 말 것","t":"11/03","puzzle":"nonogram","body":["그림으로 그려 두면 안 잊는다."]},{"id":"m-vault","title":"캡처","t":"10/02","body":["중요한 대화는 캡처해서 보안 폴더에. (요즘 다들 내가 깜빡한다고 하니)","색은 짧은 것부터."]},{"id":"m-warning","title":"독자에게","t":"11/12","body":["그 편지, 첫 글자부터."],"pinned":true},{"id":"m-walk","title":"아침 산책","t":"09/01","body":["매일 06:30 뒷산 한 바퀴, 밴드 차고. 3천 보.","비 오면 서재에서 스트레칭."]},{"id":"m-last","title":"마지막 문제","t":"11/12","body":["100번 문제는 독자에게 맡길까.","내가 사라지면 — 그것이 마지막 퍼즐이 되겠지."]}],"health":{"days":[{"d":"11/10","steps":3210},{"d":"11/11","steps":2980},{"d":"11/12","steps":3405},{"d":"11/13","steps":3122},{"d":"11/14","steps":10}],"hours":[0,0,6,4,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],"notes":[{"t":"11/12 22:40 ~ 11/13 06:20","text":"수면 · 중간에 깬 기록 없음","clue":"c-sleep-1112"},{"t":"11/13 23:10","text":"수면 시작"},{"t":"11/14 01:52","text":"깨어남 · 심박수 상승"},{"t":"11/14 02:00~03:20","text":"걸음 10 · 대부분 앉아 있음"},{"t":"11/14 06:00~09:00","text":"걸음 0 · 밴드 착용 중","clue":"c-health-zero"}]},"taxi":[{"t":"11/13 22:31 → 22:58","rider":"윤재민 (가족 결제)","from":"솔밭역","to":"윤도하 작가 댁","fare":"14,200원","clue":"c-taxi"},{"t":"11/14 00:24 → 00:51","rider":"윤재민 (가족 결제)","from":"하루편의점 솔밭점","to":"재민 집 (은하동)","fare":"17,900원","clue":"c-taxi"},{"t":"11/05 15:10 → 15:22","rider":"윤도하","from":"작가 댁","to":"솔밭내과","fare":"6,300원"}]}}$ms$::jsonb, $ms$["금고 속 쪽지가 이 패턴의 규칙이에요.","0이 있는 칸 둘레에는 선이 없고, 3은 세 변에 선이 있어요. 모서리 근처의 3부터 그어 보세요.","맨 위 줄 가운데 두 칸(2, 2) 위를 지나 오른쪽 위 3을 감싸고, 왼쪽 위 3은 왼쪽과 위를 감싸요. 하나로 이어진 고리 하나가 되면 열려요."]$ms$::jsonb),
  ('ep1', 'map', 'word', array['윤희', '한윤희', '윤희씨', '아내', '한윤희씨']::text[], array['phone']::text[], $ms${"toast":"위치 기록이 열렸다.","clues":[{"id":"c-map-last","kind":"map","title":"위치 기록의 마지막 점","about":["doha"],"meta":"지도 · 11/03","summary":"위치 기록의 마지막 점.","rows":[["11/03","해송리 바다 집 — \"윤희 기일. 올해도 왔어.\""],["11/05","솔밭내과"],["11/11","솔빛은행 솔밭지점"]],"lines":[]}],"map":{"clue":"c-map-last","points":[{"t":"10/20","place":"나무출판사","note":"『마지막 퍼즐』 표지 회의","x":34,"y":30},{"t":"11/03","place":"해송리 바다 집","note":"윤희 기일. 올해도 왔어.","x":82,"y":70,"last":true},{"t":"11/05","place":"솔밭내과","note":"정기 검진","x":30,"y":52},{"t":"11/11","place":"솔빛은행 솔밭지점","note":"거래내역서 발급","x":26,"y":44}]}}$ms$::jsonb, $ms$["서재의 액자 사진을 떠올려 보세요. 바다가 배경이에요.","그 사진 속 바다에서 함께 있던 사람. 액자 아래 이름 두 글자.","윤희"]$ms$::jsonb),
  ('ep1', 'parking', 'digits', array['3478']::text[], array['phone']::text[], $ms${"toast":"바로주차 로그인 완료.","clues":[{"id":"c-parking","kind":"parking","title":"새벽 2시에 나간 차","about":["doha","no"],"meta":"바로주차 · 37가 3478","summary":"등록 차량 37가 3478 입출차 기록.","rows":[["11/14 02:03","출차 · 윤도하 작가 댁 차고"],["11/14 03:21","입차 · 해송리 해변 공영주차장"],["지금","주차 중 · 61시간째"]],"stamp":"02:03"}],"parking":{"car":"37가 3478 · 회색 왜건 \"고래\"","clue":"c-parking","events":[{"t":"11/14 02:03","kind":"out","lot":"윤도하 작가 댁 차고","note":"등록 차량 출차"},{"t":"11/14 03:21","kind":"in","lot":"해송리 해변 공영주차장","note":"자동 결제 등록"},{"t":"지금","kind":"now","lot":"해송리 해변 공영주차장","note":"주차 중 · 61시간째"}]}}$ms$::jsonb, $ms$["피드의 옛 행사 사진 중 차가 나온 사진이 있어요.","2022 사인회 사진 속 번호판, 뒤 네 자리.","3478"]$ms$::jsonb),
  ('ep1', 'album', 'digits', array['1103']::text[], array['phone']::text[], $ms${"toast":"숨긴 앨범이 열렸다.","clues":[{"id":"c-album-house","kind":"photo","title":"해송리 바다 집","about":["doha","yunhee"],"art":"seaside-couple","meta":"숨긴 앨범","summary":"숨긴 앨범 속 바닷가 집.","lines":["\"해송리 바다 집. 윤희와 처음 산 우리 집.\"","\"집 열쇠는 노 씨에게 맡겨 두었다. 가끔 환기해 달라고.\""]}],"album":[{"id":"a-house","art":"seaside-house","caption":"해송리 바다 집. 윤희와 처음 산 우리 집.","t":"1987","clue":"c-album-house"},{"id":"a-couple","art":"seaside-couple","caption":"바다 집 마루에서. 윤희가 고래 노래를 흥얼거렸다.","t":"2019","clue":"c-album-house"},{"id":"a-memorial","art":"seaside-memorial","caption":"11/03 윤희 기일. 집 열쇠는 노 씨에게 맡겨 두었다. 가끔 환기해 달라고.","t":"11/03","clue":"c-album-house"}]}$ms$::jsonb, $ms$["메모 앱에 그림 퍼즐이 있어요.","노노그램을 다 칠하면 숫자 네 개가 보여요. 위 두 개, 아래 두 개 순서로.","1103"]$ms$::jsonb),
  ('ep1', 'vault', 'colors', array['15234']::text[], array['phone']::text[], $ms${"toast":"보안 폴더가 열렸다.","clues":[{"id":"c-vault-capture","kind":"chat","title":"캡처: 지워진 메시지","about":["no","doha"],"meta":"보안 폴더 · 11/13 20:31 캡처","summary":"보안 폴더 속 캡처 한 장.","chat":[{"from":"me","t":"20:30","text":"노 씨, 내일 같이 은행에 가세. 할 이야기가 있네."}],"lines":[]},{"id":"c-vault-bank","kind":"sms","title":"거래내역서 스캔","about":["no","doha"],"meta":"보안 폴더 · 11/11","summary":"2020 ~ 2026 거래내역서.","rows":[["2020.12 ~ 2026.10","매달 25일 1,200,000원"],["받는 사람","노만석 (솔빛은행)"],["합계","72회 · 86,400,000원"]],"lines":["작가의 연필 글씨: \"11/11. 믿었는데. 내일 같이 은행에 가서, 스스로 말할 기회를 주자.\""]}],"vault":[{"id":"v-capture","art":"chat-capture","title":"캡처 11/13 20:31","t":"11/13","clue":"c-vault-capture","text":["노 씨, 내일 같이 은행에 가세. 할 이야기가 있네."]},{"id":"v-bank","art":"bank-scan","title":"거래내역서 2020~2026","t":"11/11","clue":"c-vault-bank","text":["받는 사람: 노만석","72회 · 86,400,000원","\"믿었는데. 스스로 말할 기회를 주자.\""]}]}$ms$::jsonb, $ms$["메모 앱의 「캡처」 메모를 보세요.","선 퍼즐을 다 이은 뒤, 선마다 지나는 칸 수를 세어 짧은 선의 색부터 차례로.","빨강 → 보라 → 파랑 → 노랑 → 초록"]$ms$::jsonb),
  ('ep1', 'laptop', 'digits', array['4115']::text[], array['door']::text[], $ms${"toast":"노트북이 열렸다. 검색 기록이 남아 있다.","clues":[{"id":"c-search-history","kind":"web","title":"11/12 밤의 검색 기록","about":["doha","no"],"meta":"작가의 노트북 · 브라우저","summary":"11/12 23:41 ~ 23:59의 검색 다섯 건.","rows":[["23:41","해송리 물때표 11월"],["23:44","해송리 11월 17일 만조 시각 → 05:12"],["23:50","해안 실족 사고 처리 절차"],["23:55","실종 신고 후 수색 기간"],["23:59","필체 감정 어떻게 하나"]],"moment":"누군가 이 노트북으로… 바다의 시간을 재고 있었다."}]}$ms$::jsonb, $ms$["노트북에 붙은 쪽지의 식 세 개에서 ☆의 규칙을 찾으세요.","☆ = 두 수를 곱한 값에서 두 수의 합을 뺀다. (7☆8)(3☆9)를 이어 쓰세요.","4115"]$ms$::jsonb),
  ('ep1', 'proof99', 'digits', array['0203']::text[], array['door']::text[], $ms${"toast":"정답. 시계는 12에서 돌아온다.","clues":[{"id":"c-clock","kind":"object","title":"02:03","about":["doha"],"meta":"교정지 99번 · 시계 셈","summary":"99번 문제의 답 02:03. 서재 벽시계도 2시 3분에 멈춰 있다.","lines":["\"시계는 12에서 돌아온다. 사람도 그렇다.\" — 작가의 풀이 메모"]}]}$ms$::jsonb, $ms$["◇는 시계처럼 셉니다.","두 수를 더하고 12로 나눈 나머지. 두 자리씩 이어 쓰세요.","0203"]$ms$::jsonb),
  ('ep1', 'warning', 'word', array['노씨조심해', '노씨 조심해', '노 씨 조심해']::text[], array['phone']::text[], $ms${"toast":"잠긴 메모가 열렸다.","clues":[{"id":"c-warning","kind":"memo","title":"「독자에게」","about":["doha","no"],"meta":"메모 · 11/12 03:10 작성","summary":"편지를 보낸 날 새벽, 작가가 숨겨 둔 메모.","lines":["이 메모를 연 사람이 당신이길.","노 씨는 내가 통장을 본 걸 안다.","그는 나를 \"스스로 떠난 사람\"으로 만들 거다. 윤희의 바다에서.","내가 사라지면 — 산책도, 유서도 믿지 마라."],"moment":"편지의 첫 글자들은… 처음부터 경고였다."}]}$ms$::jsonb, $ms$["메모가 가리키는 \"그 편지\"는 당신이 받은 편지예요.","편지 다섯 줄의 첫 글자만 이어 읽으세요.","노씨조심해"]$ms$::jsonb),
  ('ep1', 'report', 'report', array[]::text[], array['phone']::text[], '{}'::jsonb, $ms$["유서를 다른 단서와 조합해 보세요. 숫자 하나가 틀렸어요.","노트북 · 일지의 지운 자리 · 잠긴 메모 중 하나에 \"계획\"의 증거가 있어요. 알리바이는 조합으로 하나씩 지우세요.","자살로 꾸민 살해 계획(아직 생존) · 노 씨 · 인세 횡령 · 해송리 바다 집 (보너스: 윤재민)"]$ms$::jsonb)
on conflict (episode, id) do update set kind = excluded.kind, answers = excluded.answers, requires = excluded.requires, reveal = excluded.reveal, hints = excluded.hints;
-- END SEED

revoke all on function public.ms_norm(text, text) from public, anon, authenticated;
revoke all on function public.ms_in(jsonb, text) from public, anon, authenticated;

notify pgrst, 'reload schema';

-- Rollback:
--   drop function if exists public.ms_ranking(text, integer), public.ms_report(uuid, text, text, text, text, text, jsonb), public.ms_combine(uuid, text, text),
--     public.ms_held(public.ms_runs, text), public.ms_in(jsonb, text),
--     public.ms_hint(uuid, text, integer, text), public.ms_found(uuid, text), public.ms_try(uuid, text, text),
--     public.ms_ping(uuid), public.ms_state(uuid), public.ms_start(text, boolean), public.ms_result(public.ms_runs),
--     public.ms_view(public.ms_runs), public.ms_hint_texts(public.ms_runs), public.ms_get(uuid), public.ms_norm(text, text),
--     public.puzzle_crime_open();   -- only if /originals and /puzzle-crime no longer call it
--   drop table if exists public.ms_runs, public.ms_locks, public.ms_episodes, public.puzzle_crime_cfg;
--   (piece_spends rows with reason 'missing_study:hint:%' stay: they are real spends.)
