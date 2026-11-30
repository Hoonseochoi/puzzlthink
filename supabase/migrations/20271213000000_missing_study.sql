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
-- (EP.1 content for public.ms_episodes removed from the public repo: it lives in the private seed, ep1-seed.sql.)
-- (EP.1 content for public.ms_locks removed from the public repo: it lives in the private seed, ep1-seed.sql.)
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
