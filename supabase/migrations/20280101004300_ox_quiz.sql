-- OX:실력과운 (ox_quiz, page /ox-quiz): twenty questions a day, ten seconds each, O or X; the twentieth has five choices.
-- One wrong answer ends the day's run. The rules the page shares are src/lib/ox/rules.ts (scripts/ox-quiz/server.trial.sql
-- tries this file on a throwaway database).
--
-- 1. Questions (ox_questions) lie in one of three pools: 'daily' (ox_days: seq 0, 1, 2 …, twenty a day), 'solo' and
--    'practice'. ox_days takes daily questions only (foreign key on id + pool), solo draws from its own pool only, so no
--    question of a day can turn up in solo. They are loaded by hand from a private file at any time, no deploy needed; the
--    rows stay out of the repository. The day of seq n is daily_from + n; when the list has run out it starts over (a
--    warning in the log). ox_pool_status() counts what is left (operator only).
-- 2. When: ox_config 'daily_from' (yyyymmdd) is the first day. Before it, or while a private setting is missing, the lobby
--    says it is not open and ox_start raises 'not_ready'.
-- 3. A run (ox_runs): one per member per KST day. ox_open hands out question n + 1 and starts its clock: 0.6 s for it to fly
--    in, then ten seconds. ox_pick keeps the choice as it stands and answers nothing about it. ox_lock takes the answer;
--    after the deadline plus 'net_ms' only the choice kept by ox_pick counts. Right answer, explanation and what the others
--    chose leave the server only with the lock. A wrong answer or none ends the run.
-- 4. Leaving the screen while a question runs voids the run: ox_away counts the time away up to the deadline, more than
--    'away_ms' (+ net_ms) is void. A dropped line or a reload is not leaving: the same question, with the same deadline.
-- 5. Ranking: questions passed, then the shorter answering time. "Ahead of N" counts real members only: while a run goes on,
--    those who are out with fewer; once it is out, everybody behind it at that moment.
-- 6. Midnight: a run belongs to the day it was started on and may go on until 'grace_min' minutes after midnight.
--    ox_settle (from every lobby and from icon_tick) closes each day after that: top ten to ox_awards, ox-first to the first.
--    A day's questions can be played again, unranked (ox_past), only once it is closed.
-- 7. 솔로 (ox_solo, ox_solo_answers): the questions of the solo pool one at a time in random order, each once per member,
--    same clock and same confirming. A wrong answer ends nothing; leaving during a question makes that one wrong. Ranked by
--    the share of right answers from 'solo_min' answers on (50 unless set), then more answers, then less time.
-- 8. Icons: ox-skill = 1–12 passed, ox-fate = 16 passed, ox-king = all twenty, ox-first = first of a day, ox-solo =
--    'solo_badge' right answers in solo (50 unless set).
-- 9. A bad question: ox_drop(id) takes it out for everybody. It counts as passed with no time, runs that ended on it may go
--    on while the day is open, a spare takes its place for those who have not seen it, results and top ten are redone.
-- 10. Fairness: every answer is kept with its times. 'fast_n' answers quicker than 'min_ms' (private) flag a run ('fast'): it
--    keeps its result but is not ranked and earns no icon. ox_watch(day) lists a day's runs, ox_void_run(run) takes one out.
--    ox_levels() shows how often each question is answered rightly, and which do not fit their level.
-- 11. Shared lists, patched from the LIVE definitions as in 20280101003200_puzzle_half.sql (each stops the migration if its
--    anchor is missing; what already names the game is left alone).
--
-- Not applied automatically: run by hand on supabase-db AFTER the frontend with the ox-* icons is deployed, then the private
-- files (questions and days, then the settings). Running it twice changes nothing.
-- Off at once: delete from public.ox_config where key = 'daily_from';  solo alone: insert ('solo_off', '1').
-- To remove it all: drop the ox_* functions and tables, delete game_results / game_plays_daily rows with game = 'ox_quiz',
-- delete profile_icons / stone_choices rows with ox-*, then undo section 5.

begin;
set local lock_timeout = '4s';

-- ------------------------------------------------------------------ 1. tables
create table if not exists public.ox_config (
  key text primary key check (key in ('daily_from', 'grace_min', 'net_ms', 'away_ms', 'min_ms', 'fast_n', 'solo_min', 'solo_badge', 'solo_off')),
  value text not null
);

create table if not exists public.ox_questions (
  id text primary key check (id ~ '^[a-z]{1,4}[0-9]{3,4}$'),
  pool text not null check (pool in ('daily', 'solo', 'practice')),
  kind text not null check (kind in ('ox', 'five')),
  level smallint not null check (level between 1 and 5),
  topic text not null check (topic ~ '^[a-z]{2,12}$'),              -- its name is in the page's messages
  ko text not null, en text not null,
  choices jsonb,                                                    -- five: [{"ko", "en"}, …]
  answer text not null,
  note_ko text not null, note_en text not null,
  sources jsonb not null default '[]'::jsonb,                       -- never sent to a page
  off boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, pool),
  check (case kind when 'ox' then answer in ('O', 'X') and choices is null
              else answer in ('1', '2', '3', '4', '5') and jsonb_typeof(choices) = 'array' and jsonb_array_length(choices) = 5 and pool <> 'solo' end)
);

create table if not exists public.ox_days (
  seq int not null check (seq >= 0),                                -- day = daily_from + seq
  idx smallint not null check (idx between 1 and 20),
  question_id text not null unique,
  pool text not null default 'daily' check (pool = 'daily'),
  primary key (seq, idx),
  foreign key (question_id, pool) references public.ox_questions (id, pool)
);

create table if not exists public.ox_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,                                                -- KST
  started_at timestamptz not null,
  finished_at timestamptz,
  n smallint not null default 0 check (n between 0 and 20),         -- answered
  score smallint not null default 0 check (score between 0 and 20), -- passed
  ms int not null default 0,
  open_idx smallint,                                                -- the question whose clock runs
  open_q text references public.ox_questions(id),
  opened_at timestamptz,
  pick text,                                                        -- the choice as it stands
  away_since timestamptz, away_ms int not null default 0, away_seq int not null default 0,
  fast smallint not null default 0,
  flag text,                                                        -- 'fast'
  void text,                                                        -- 'away', 'left', 'operator'
  outcome jsonb,
  unique (day, user_id)
);
create index if not exists ox_runs_user on public.ox_runs (user_id, day desc);
create index if not exists ox_runs_rank on public.ox_runs (day, score desc, ms) where void is null and flag is null;

create table if not exists public.ox_answers (
  run_id uuid not null references public.ox_runs(id) on delete cascade,
  idx smallint not null check (idx between 1 and 20),
  question_id text not null references public.ox_questions(id),
  pick text,
  ok boolean not null,
  ms int not null,
  opened_at timestamptz not null,
  locked_at timestamptz not null,
  primary key (run_id, idx)
);
create index if not exists ox_answers_question on public.ox_answers (question_id, pick);

create table if not exists public.ox_solo (
  user_id uuid primary key references auth.users(id) on delete cascade,
  n int not null default 0,
  hits int not null default 0,                                      -- right answers
  ms bigint not null default 0,
  open_q text references public.ox_questions(id),
  opened_at timestamptz,
  pick text,
  away_since timestamptz, away_ms int not null default 0, away_seq int not null default 0,
  at timestamptz,                                                   -- the last answer
  void boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists public.ox_solo_answers (
  user_id uuid not null references public.ox_solo(user_id) on delete cascade,
  no int not null check (no > 0),
  question_id text not null references public.ox_questions(id),
  pick text,
  ok boolean not null,
  gone boolean not null default false,                              -- the screen was left
  ms int not null,
  locked_at timestamptz not null,
  primary key (user_id, no),
  unique (user_id, question_id)
);
create index if not exists ox_solo_answers_question on public.ox_solo_answers (question_id, pick);

create table if not exists public.ox_reports (
  id bigint generated always as identity primary key,
  question_id text not null references public.ox_questions(id),
  user_id uuid references auth.users(id) on delete set null,
  why text not null check (why in ('wrong', 'unclear', 'old', 'typo')),
  at timestamptz not null default now(),
  done boolean not null default false,
  unique (question_id, user_id)
);

create table if not exists public.ox_settled (
  day date primary key,
  players int not null default 0,
  settled_at timestamptz not null default now()
);
create table if not exists public.ox_awards (
  day date not null references public.ox_settled(day),
  rank smallint not null check (rank between 1 and 10),
  user_id uuid not null references auth.users(id) on delete cascade,
  score smallint not null,
  ms int not null,
  primary key (day, rank)
);
create index if not exists ox_awards_user on public.ox_awards (user_id, day desc);

do $$
declare t text;
begin
  foreach t in array array['ox_config', 'ox_questions', 'ox_days', 'ox_runs', 'ox_answers', 'ox_solo', 'ox_solo_answers', 'ox_reports', 'ox_settled', 'ox_awards'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
  end loop;
end $$;

-- ------------------------------------------------------------------ 2. helpers (not callable by clients)
create or replace function public.ox_now() returns timestamptz language sql volatile as $$ select clock_timestamp() $$;
create or replace function public.ox_today() returns date language sql volatile set search_path = public as $$
  select (public.ox_now() at time zone 'Asia/Seoul')::date
$$;
create or replace function public.ox_ms(p_at timestamptz) returns bigint language sql immutable as $$ select (extract(epoch from p_at) * 1000)::bigint $$;

create or replace function public.ox_cfg(p_key text, p_else numeric default null) returns numeric
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v text;
begin
  select btrim(c.value) into v from public.ox_config c where c.key = p_key;
  if v is null or v !~ '^[0-9]+(\.[0-9]+)?$' then
    if p_else is null then raise exception 'not_ready'; end if;
    return p_else;
  end if;
  return v::numeric;
end $$;

create or replace function public.ox_from() returns date
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v text;
begin
  select btrim(c.value) into v from public.ox_config c where c.key = 'daily_from';
  if v is null or v !~ '^[0-9]{8}$' then return null; end if;
  return to_date(v, 'YYYYMMDD');
exception when others then return null;
end $$;

create or replace function public.ox_ready() returns boolean
language sql stable security definer set search_path = public as $$
  select (select count(*) = 5 from public.ox_config c where c.key in ('grace_min', 'net_ms', 'away_ms', 'min_ms', 'fast_n') and btrim(c.value) ~ '^[0-9]+$')
     and exists (select 1 from public.ox_days)
$$;
create or replace function public.ox_is_open() returns boolean language sql volatile security definer set search_path = public as $$
  select coalesce(public.ox_today() >= public.ox_from(), false) and public.ox_ready()
$$;
create or replace function public.ox_solo_is_open() returns boolean language sql volatile security definer set search_path = public as $$
  select public.ox_is_open() and exists (select 1 from public.ox_questions q where q.pool = 'solo' and not q.off)
     and not exists (select 1 from public.ox_config c where c.key = 'solo_off' and btrim(c.value) = '1')
$$;

-- When a day's runs may no longer go on.
create or replace function public.ox_close(p_day date) returns timestamptz language sql stable security definer set search_path = public as $$
  select (p_day + 1)::timestamp at time zone 'Asia/Seoul' + public.ox_cfg('grace_min', 0) * interval '1 minute'
$$;
create or replace function public.ox_deadline(p_opened timestamptz) returns timestamptz language sql immutable as $$ select p_opened + interval '10.6 seconds' $$;
create or replace function public.ox_stage(p_idx integer) returns integer language sql immutable as $$
  select case when p_idx <= 3 then 1 when p_idx <= 7 then 2 when p_idx <= 12 then 3 when p_idx <= 16 then 4 else 5 end
$$;

create or replace function public.ox_member() returns uuid
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid();
begin
  if uid is null or not exists (select 1 from public.profiles p where p.id = uid) then raise exception 'sign_in'; end if;
  return uid;
end $$;
create or replace function public.ox_nick(p_user uuid) returns text language sql stable security definer set search_path = public as $$
  select coalesce(nullif(btrim(p.nickname), ''), 'Player') from public.profiles p where p.id = p_user
$$;

-- "O", "X" or 1 … 5, as the page has it.
create or replace function public.ox_j(p_pick text) returns jsonb language sql immutable as $$
  select case when p_pick ~ '^[1-5]$' then to_jsonb(p_pick::int) else to_jsonb(p_pick) end
$$;
create or replace function public.ox_takes(q public.ox_questions, p_pick text) returns boolean language sql immutable as $$
  select coalesce(case q.kind when 'ox' then p_pick in ('O', 'X') else p_pick in ('1', '2', '3', '4', '5') end, false)
$$;

-- The question of a day's place. After the last day of the list it starts over from the first.
create or replace function public.ox_question(p_day date, p_idx integer) returns public.ox_questions
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare q public.ox_questions; k int := p_day - public.ox_from(); total int;
begin
  select max(d.seq) + 1 into total from public.ox_days d;
  if k is null or k < 0 or total is null then return null; end if;
  if k >= total then raise warning 'ox: no questions left for %, starting over', p_day; k := k % total; end if;
  select x.* into q from public.ox_days d join public.ox_questions x on x.id = d.question_id where d.seq = k and d.idx = p_idx;
  return q;
end $$;

-- A question as it is asked: nothing here tells the answer, or what others chose.
create or replace function public.ox_ask(q public.ox_questions, p_idx integer, p_stage integer, p_opened timestamptz, p_pick text) returns jsonb
language sql volatile set search_path = public as $$
  select jsonb_build_object('idx', p_idx, 'stage', p_stage, 'topic', q.topic, 'text', jsonb_build_object('ko', q.ko, 'en', q.en), 'choices', q.choices,
                            'deadline', public.ox_ms(public.ox_deadline(p_opened)), 'now', public.ox_ms(public.ox_now()), 'pick', public.ox_j(p_pick))
$$;

-- How many confirmed answers each choice has, in the order O, X or 1 … 5.
create or replace function public.ox_counts(q public.ox_questions) returns jsonb language sql stable security definer set search_path = public as $$
  with a as (select x.pick from public.ox_answers x join public.ox_runs r on r.id = x.run_id where x.question_id = q.id and x.pick is not null and r.void is null
             union all select s.pick from public.ox_solo_answers s where s.question_id = q.id and s.pick is not null)
  select jsonb_agg((select count(*) from a where a.pick = c.p) order by c.o)
    from unnest(case q.kind when 'ox' then array['O', 'X'] else array['1', '2', '3', '4', '5'] end) with ordinality c(p, o)
$$;
-- What comes with the lock.
create or replace function public.ox_told(q public.ox_questions) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('q', q.id, 'answer', public.ox_j(q.answer), 'note', jsonb_build_object('ko', q.note_ko, 'en', q.note_en), 'shares', jsonb_build_object('counts', public.ox_counts(q)))
$$;

-- What an answer comes to: past the deadline and the way over the network only the choice kept in time counts.
create or replace function public.ox_judge(q public.ox_questions, p_opened timestamptz, p_kept text, p_given text, p_at timestamptz, out pick text, out ok boolean, out ms integer)
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare over_ms float8 := extract(epoch from p_at - public.ox_deadline(p_opened)) * 1000;
begin
  pick := case when p_given is null or over_ms > public.ox_cfg('net_ms') then p_kept else p_given end;
  ok := q.off or coalesce(pick = q.answer, false);
  ms := case when q.off then 0 when pick is null then 10000 else least(10000, greatest(0, 10000 + over_ms))::int end;
end $$;

-- The time away from the screen so far, counted up to the question's deadline.
create or replace function public.ox_gone(p_opened timestamptz, p_since timestamptz, p_ms integer, p_at timestamptz) returns boolean
language sql stable security definer set search_path = public as $$
  select p_ms + case when p_since is null then 0 else greatest(0, extract(epoch from least(p_at, public.ox_deadline(p_opened)) - p_since) * 1000) end
       > public.ox_cfg('away_ms') + public.ox_cfg('net_ms')
$$;

-- Everybody who counts on a day (in the ranking: members shown in the hall).
create or replace function public.ox_day_rows(p_day date)
returns table(user_id uuid, score smallint, ms integer, over boolean, rnk integer)
language sql stable security definer set search_path = public as $$
  select r.user_id, r.score, r.ms, r.finished_at is not null, (row_number() over (order by r.score desc, r.ms, r.finished_at nulls last, r.id))::int
    from public.ox_runs r join public.profiles p on p.id = r.user_id
   where r.day = p_day and r.n > 0 and r.flag is null and r.void is null and p.show_in_hall
$$;
-- Every member's best day ever.
create or replace function public.ox_best_rows()
returns table(user_id uuid, score smallint, ms integer, day date, days integer, rnk integer)
language sql stable security definer set search_path = public as $$
  with b as (
    select r.*, row_number() over (partition by r.user_id order by r.score desc, r.ms, r.day) as k, count(*) over (partition by r.user_id)::int as c
      from public.ox_runs r where r.finished_at is not null and r.n > 0 and r.flag is null and r.void is null
  )
  select b.user_id, b.score, b.ms, b.day, b.c, (row_number() over (order by b.score desc, b.ms, b.finished_at, b.id))::int
    from b join public.profiles p on p.id = b.user_id where b.k = 1 and b.score > 0 and p.show_in_hall
$$;
create or replace function public.ox_rank_row(p_user uuid, p_score integer, p_ms integer, p_rank integer, uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('rank', p_rank, 'name', public.ox_nick(p_user), 'stone', public.effective_stone(p_user), 'score', p_score, 'ms', p_ms, 'me', coalesce(p_user = uid, false))
$$;

-- Where a run stands among the others. beaten: those behind it. past: others who passed the last question it answered.
create or replace function public.ox_beat(r public.ox_runs) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('players', count(*), 'past', count(*) filter (where o.score >= r.n),
           'beaten', count(*) filter (where o.score < r.score and (r.finished_at is not null or o.finished_at is not null or o.day < public.ox_today())
                                         or (r.finished_at is not null and o.score = r.score and o.ms > r.ms)))
    from public.ox_runs o where o.day = r.day and o.id <> r.id and o.n > 0 and o.void is null and o.flag is null
$$;
-- How many got to each stage on a day, to the last question, and past it: [1st, 2nd, 3rd, 4th, 5th, No. 20, all twenty].
create or replace function public.ox_reach(p_day date) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_agg((select count(*) from public.ox_runs r where r.day = p_day and r.n > 0 and r.void is null and r.score >= s.need) order by s.o)
    from unnest(array[0, 3, 7, 12, 16, 19, 20]) with ordinality s(need, o)
$$;
create or replace function public.ox_make_outcome(r public.ox_runs) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('score', r.score, 'ms', r.ms, 'flag', r.flag, 'players', count(*) + 1,
           'rank', case when r.flag is null and r.void is null then 1 + count(*) filter (where o.score > r.score or (o.score = r.score and (o.ms < r.ms or (o.ms = r.ms and o.finished_at < r.finished_at)))) end)
    from public.ox_runs o where o.day = r.day and o.id <> r.id and o.n > 0 and o.void is null and o.flag is null
$$;

create or replace function public.ox_give(p_user uuid, p_icons text[]) returns text[]
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare b text; got text[] := '{}';
begin
  foreach b in array p_icons loop
    begin
      if public.grant_badge(p_user, b) then got := got || b; end if;
    exception when others then raise warning 'ox badge %: %', b, sqlerrm;   -- an icon never stops an answer
    end;
  end loop;
  return got;
end $$;
create or replace function public.ox_run_icons(p_score integer) returns text[] language sql immutable as $$
  select array_remove(array[case when p_score >= 12 then 'ox-skill' end, case when p_score >= 16 then 'ox-fate' end, case when p_score >= 20 then 'ox-king' end], null)
$$;

-- The end of a run: its place, and its row in the game log.
create or replace function public.ox_finish(p_run uuid) returns public.ox_runs
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.ox_runs;
begin
  update public.ox_runs set finished_at = coalesce(finished_at, public.ox_now()) where id = p_run returning * into r;
  update public.ox_runs set outcome = public.ox_make_outcome(r) where id = p_run returning * into r;
  if r.n > 0 then
    insert into public.game_results (id, user_id, game, mode, result, detail)
    values (r.id, r.user_id, 'ox_quiz', 'solo', 'win', jsonb_strip_nulls(jsonb_build_object('mode', 'daily', 'day', r.day, 'score', r.score, 'durationMs', r.ms, 'flag', r.flag)))
    on conflict (id) do update set detail = excluded.detail;
  end if;
  return r;
end $$;

-- Takes the answer of the running question (p_given null: the choice as it stands). The row is locked by the caller.
create or replace function public.ox_take(r public.ox_runs, p_given text, p_at timestamptz) returns public.ox_runs
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare q public.ox_questions; j record; quick boolean;
begin
  select * into q from public.ox_questions where id = r.open_q;
  select * into j from public.ox_judge(q, r.opened_at, r.pick, p_given, p_at);
  insert into public.ox_answers (run_id, idx, question_id, pick, ok, ms, opened_at, locked_at) values (r.id, r.open_idx, q.id, j.pick, j.ok, j.ms, r.opened_at, p_at);
  quick := j.pick is not null and not q.off and j.ms < public.ox_cfg('min_ms');
  update public.ox_runs set n = r.open_idx, score = score + j.ok::int, ms = ms + j.ms, open_idx = null, open_q = null, opened_at = null, pick = null,
         away_since = null, away_ms = 0, away_seq = 0, fast = fast + quick::int, flag = coalesce(flag, case when fast + quick::int >= public.ox_cfg('fast_n') then 'fast' end)
   where id = r.id returning * into r;
  if not j.ok or r.n = 20 then r := public.ox_finish(r.id); end if;
  return r;
end $$;

-- A question left running: void when the screen was left, taken as it stood when its time is up, else it goes on.
create or replace function public.ox_tidy(r public.ox_runs, p_at timestamptz) returns public.ox_runs
language plpgsql volatile security definer set search_path = public, pg_temp as $$
begin
  if r.open_idx is null or r.void is not null then return r; end if;
  if public.ox_gone(r.opened_at, r.away_since, r.away_ms, p_at) then
    update public.ox_runs set void = 'away', finished_at = p_at where id = r.id returning * into r;
  elsif p_at > public.ox_deadline(r.opened_at) + public.ox_cfg('net_ms') * interval '1 millisecond' then
    r := public.ox_take(r, null, p_at);
  end if;
  return r;
end $$;

create or replace function public.ox_run_view(r public.ox_runs) returns jsonb language sql volatile security definer set search_path = public as $$
  select jsonb_build_object('id', r.id, 'day', r.day, 'over', r.finished_at is not null and r.void is null, 'void', r.void is not null,
    'marks', (select coalesce(jsonb_agg(jsonb_build_object('idx', a.idx, 'pick', public.ox_j(a.pick), 'ok', a.ok, 'ms', a.ms) order by a.idx), '[]'::jsonb) from public.ox_answers a where a.run_id = r.id),
    'beat', case when r.n > 0 then public.ox_beat(r) end,
    'open', case when r.open_idx is not null and r.void is null then (select public.ox_ask(q, r.open_idx, public.ox_stage(r.open_idx), r.opened_at, r.pick) from public.ox_questions q where q.id = r.open_q) end,
    'outcome', case when r.finished_at is not null and r.void is null then public.ox_make_outcome(r) end,
    'reach', case when r.finished_at is not null then public.ox_reach(r.day) end,
    'closesAt', public.ox_ms(public.ox_close(r.day)), 'now', public.ox_ms(public.ox_now()))
$$;

-- Closes every day that may no longer be played, oldest first. Safe to call at any time and by several at once; a day closes
-- after every answer of it has been written (ox_open and ox_lock hold the same lock, shared).
create or replace function public.ox_settle() returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare last_day date; since date; d date; r public.ox_runs; champ uuid;
begin
  if not public.ox_ready() then return; end if;
  last_day := ((public.ox_now() - public.ox_cfg('grace_min') * interval '1 minute') at time zone 'Asia/Seoul')::date - 1;
  since := coalesce((select max(s.day) from public.ox_settled s), '-infinity'::date);
  if not exists (select 1 from public.ox_runs x where x.day > since and x.day <= last_day) then return; end if;
  perform pg_advisory_xact_lock(hashtext('ox:settle'));
  for d in select distinct x.day from public.ox_runs x
            where x.day <= last_day and not exists (select 1 from public.ox_settled s where s.day = x.day) order by 1 loop
    for r in select * from public.ox_runs x where x.day = d and x.finished_at is null for update loop
      r := public.ox_tidy(r, public.ox_now());
      if r.finished_at is null then perform public.ox_finish(r.id); end if;
    end loop;
    insert into public.ox_settled (day, players, settled_at) values (d, (select count(*)::int from public.ox_day_rows(d)), public.ox_now()) on conflict (day) do nothing;
    if not found then continue; end if;
    insert into public.ox_awards (day, rank, user_id, score, ms)
    select d, x.rnk, x.user_id, x.score, x.ms from public.ox_day_rows(d) x where x.rnk <= 10 and x.score > 0 on conflict do nothing;
    champ := (select a.user_id from public.ox_awards a where a.day = d and a.rank = 1);
    if champ is not null then perform public.ox_give(champ, array['ox-first']); end if;
  end loop;
end $$;

-- ------------------------------------------------------------------ 3. RPCs
create or replace function public.ox_lobby() returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); today date := public.ox_today(); f date := public.ox_from(); is_open boolean; closed_day date;
begin
  begin perform public.ox_settle(); exception when others then raise warning 'ox_settle: %', sqlerrm; end;
  is_open := public.ox_is_open();
  closed_day := case when public.ox_now() >= public.ox_close(today - 1) then today - 1 else today - 2 end;
  return jsonb_build_object(
    'day', today, 'no', case when is_open then today - f + 1 end, 'open', is_open, 'opensOn', f, 'closesAt', public.ox_ms((today + 1)::timestamp at time zone 'Asia/Seoul'), 'now', public.ox_ms(public.ox_now()),
    'me', case when uid is not null then (
       select jsonb_build_object('n', r.n, 'score', r.score, 'ms', r.ms, 'over', r.finished_at is not null, 'void', r.void is not null, 'running', r.open_idx is not null,
                                 'rank', (select x.rnk from public.ox_day_rows(today) x where x.user_id = uid))
         from public.ox_runs r where r.user_id = uid and r.day = today) end,
    -- a run of yesterday that may still go on
    'late', case when uid is not null and is_open then (
       select jsonb_build_object('n', r.n, 'day', r.day, 'until', public.ox_ms(public.ox_close(r.day)))
         from public.ox_runs r where r.user_id = uid and r.day = today - 1 and r.finished_at is null and public.ox_now() < public.ox_close(r.day)) end,
    'players', (select count(*)::int from public.ox_runs r where r.day = today and r.n > 0 and r.void is null),
    'reach', case when is_open then public.ox_reach(today) end,
    'ranking', (select coalesce(jsonb_agg(public.ox_rank_row(r.user_id, r.score, r.ms, r.rnk, uid) order by r.rnk), '[]'::jsonb) from public.ox_day_rows(today) r where r.rnk <= 20),
    'yesterday', (select coalesce(jsonb_agg(public.ox_rank_row(r.user_id, r.score, r.ms, r.rnk, uid) order by r.rnk), '[]'::jsonb) from public.ox_day_rows(today - 1) r where r.rnk <= 3),
    'best', (select coalesce(jsonb_agg(public.ox_rank_row(r.user_id, r.score, r.ms, r.rnk, uid) || jsonb_build_object('day', r.day) order by r.rnk), '[]'::jsonb) from public.ox_best_rows() r where r.rnk <= 20),
    'history', case when uid is not null then (
       select coalesce(jsonb_agg(jsonb_build_object('day', x.day, 'score', x.score) order by x.day desc), '[]'::jsonb)
         from (select r.day, r.score from public.ox_runs r where r.user_id = uid and r.finished_at is not null and r.void is null order by r.day desc limit 14) x) end,
    -- the days that can be played again: the last one, and how many there are
    'past', case when is_open and closed_day >= f then jsonb_build_object('last', closed_day, 'first', f) end,
    'practice', exists (select 1 from public.ox_questions q where q.pool = 'practice' and not q.off),
    'solo', public.ox_solo_is_open());
end $$;

-- Today's run: made by the first call, the same one after that. p_day = yesterday goes on with a run started before midnight.
create or replace function public.ox_start(p_day date default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := public.ox_member(); now_ timestamptz := public.ox_now(); today date := public.ox_today(); d date := coalesce(p_day, today); r public.ox_runs;
begin
  if not public.rate_ok(public.rate_ip_key('ox'), 600, interval '1 hour') then raise exception 'rate'; end if;
  if not public.ox_is_open() then raise exception 'not_ready'; end if;
  if d = today then insert into public.ox_runs (user_id, day, started_at) values (uid, today, now_) on conflict (day, user_id) do nothing; end if;
  select * into r from public.ox_runs where user_id = uid and day = d for update;
  if not found then raise exception 'not_found'; end if;
  if r.finished_at is null and now_ < public.ox_close(d) then r := public.ox_tidy(r, now_); end if;
  return public.ox_run_view(r);
end $$;

-- Hands out question p_idx and starts its clock (again, with the same deadline, if it is already running).
create or replace function public.ox_open(p_run uuid, p_idx integer) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.ox_runs; q public.ox_questions; now_ timestamptz;
begin
  perform pg_advisory_xact_lock_shared(hashtext('ox:settle'));
  select * into r from public.ox_runs where id = p_run and user_id = auth.uid() for update;
  if not found then raise exception 'not_found'; end if;
  if r.void is not null then raise exception 'void'; end if;
  now_ := public.ox_now();
  if r.open_idx is not null then
    if r.open_idx is distinct from p_idx then raise exception 'order'; end if;
    select * into q from public.ox_questions where id = r.open_q;
    return public.ox_ask(q, r.open_idx, public.ox_stage(r.open_idx), r.opened_at, r.pick);
  end if;
  if r.finished_at is not null or now_ >= public.ox_close(r.day) then raise exception 'closed'; end if;
  if p_idx is distinct from r.n + 1 then raise exception 'order'; end if;
  q := public.ox_question(r.day, p_idx);
  if q.id is null then raise exception 'not_ready'; end if;
  update public.ox_runs set open_idx = p_idx, open_q = q.id, opened_at = now_, pick = null, away_since = null, away_ms = 0, away_seq = 0 where id = r.id;
  return public.ox_ask(q, p_idx, public.ox_stage(p_idx), now_, null);
end $$;

-- The choice as it stands. Answers nothing about it.
create or replace function public.ox_pick(p_run uuid, p_idx integer, p_pick text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
begin
  update public.ox_runs r set pick = p_pick
   where r.id = p_run and r.user_id = auth.uid() and r.open_idx = p_idx and r.void is null
     and public.ox_now() <= public.ox_deadline(r.opened_at) + public.ox_cfg('net_ms') * interval '1 millisecond'
     and public.ox_takes((select q from public.ox_questions q where q.id = r.open_q), p_pick);
  if not found then raise exception 'closed'; end if;
  return '{"ok": true}'::jsonb;
end $$;

-- The answer, for good: what was right, the story, what the others chose, where the run stands. Sent twice: the first answer.
create or replace function public.ox_lock(p_run uuid, p_idx integer, p_pick text default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); r public.ox_runs; a public.ox_answers; q public.ox_questions; now_ timestamptz; badges text[] := '{}';
begin
  perform pg_advisory_xact_lock_shared(hashtext('ox:settle'));
  select * into r from public.ox_runs where id = p_run and user_id = uid for update;
  if not found then raise exception 'not_found'; end if;
  select * into a from public.ox_answers x where x.run_id = r.id and x.idx = p_idx;
  if not found then
    if r.void is not null then raise exception 'void'; end if;
    if r.open_idx is distinct from p_idx or p_idx is null then raise exception 'order'; end if;
    now_ := public.ox_now();
    select * into q from public.ox_questions where id = r.open_q;
    if p_pick is not null and not public.ox_takes(q, p_pick) then raise exception 'closed'; end if;
    if public.ox_gone(r.opened_at, r.away_since, r.away_ms, now_) then
      r := public.ox_tidy(r, now_);
      return jsonb_build_object('void', true);   -- no exception: the void must be written
    end if;
    r := public.ox_take(r, p_pick, now_);
    select * into a from public.ox_answers x where x.run_id = r.id and x.idx = p_idx;
    if a.ok and r.flag is null and p_idx in (12, 16, 20) then badges := public.ox_give(uid, public.ox_run_icons(r.score)); end if;
  end if;
  select * into q from public.ox_questions where id = a.question_id;
  return public.ox_told(q) || jsonb_build_object('idx', a.idx, 'pick', public.ox_j(a.pick), 'ok', a.ok, 'ms', a.ms, 'score', r.score, 'time', r.ms, 'beat', public.ox_beat(r),
    'badges', to_jsonb(badges), 'outcome', case when r.finished_at is not null and r.void is null then public.ox_make_outcome(r) end,
    'reach', case when r.finished_at is not null then public.ox_reach(r.day) end);
end $$;

-- Off the screen / back on it. p_seq grows with every call of a question, so that two calls that overtake each other do no harm.
create or replace function public.ox_away(p_run uuid, p_idx integer, p_away boolean, p_seq integer) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare r public.ox_runs; now_ timestamptz := public.ox_now();
begin
  select * into r from public.ox_runs where id = p_run and user_id = auth.uid() and open_idx = p_idx and void is null for update;
  if not found or p_seq <= r.away_seq then return; end if;
  if p_away then update public.ox_runs set away_since = coalesce(away_since, now_), away_seq = p_seq where id = r.id returning * into r;
  else update public.ox_runs set away_ms = away_ms + case when away_since is null then 0 else greatest(0, extract(epoch from least(now_, public.ox_deadline(opened_at)) - away_since) * 1000)::int end,
              away_since = null, away_seq = p_seq where id = r.id returning * into r;
  end if;
  if public.ox_gone(r.opened_at, r.away_since, r.away_ms, now_) then perform public.ox_tidy(r, now_); end if;
end $$;
-- Given up while a question runs, or the page has counted too long an absence itself.
create or replace function public.ox_void(p_run uuid) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
begin
  update public.ox_runs set void = 'left', finished_at = public.ox_now() where id = p_run and user_id = auth.uid() and open_idx is not null and void is null;
  return '{"ok": true}'::jsonb;
end $$;

-- Questions with their answers, to play for fun; nothing is recorded. A day that is over, or the practice set.
create or replace function public.ox_open_card(q public.ox_questions, p_idx integer) returns jsonb language sql stable security definer set search_path = public as $$
  select public.ox_told(q) || jsonb_build_object('idx', p_idx, 'stage', case when q.pool = 'daily' then public.ox_stage(p_idx) else q.level end, 'topic', q.topic,
                                                 'text', jsonb_build_object('ko', q.ko, 'en', q.en), 'choices', q.choices)
$$;
create or replace function public.ox_past(p_day date default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare d date := p_day;
begin
  if not public.rate_ok(public.rate_ip_key('ox_past'), 200, interval '1 hour') then raise exception 'rate'; end if;
  if not public.ox_ready() then return null; end if;
  if d is null then d := case when public.ox_now() >= public.ox_close(public.ox_today() - 1) then public.ox_today() - 1 else public.ox_today() - 2 end; end if;
  if public.ox_from() is null or d < public.ox_from() or d >= public.ox_today() or public.ox_now() < public.ox_close(d) then return null; end if;
  -- a list that has started over must not show a day that is on, or about to be
  if exists (select 1 from (select max(x.seq) + 1 as total from public.ox_days x) t, generate_series(0, 1) g
              where (d - public.ox_from()) % t.total = (public.ox_today() + g - public.ox_from()) % t.total) then return null; end if;
  return jsonb_build_object('day', d, 'questions', (select jsonb_agg(public.ox_open_card(public.ox_question(d, i), i) order by i) from generate_series(1, 20) i));
end $$;
create or replace function public.ox_practice() returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
begin
  if not public.rate_ok(public.rate_ip_key('ox_past'), 200, interval '1 hour') then raise exception 'rate'; end if;
  return (select jsonb_build_object('day', null, 'questions', jsonb_agg(public.ox_open_card(q, k.i::int) order by k.i))
            from (select x.id, row_number() over (order by x.kind = 'five', x.level, random()) as i from public.ox_questions x where x.pool = 'practice' and not x.off) k
            join public.ox_questions q on q.id = k.id where k.i <= 20);
end $$;

-- ---- 솔로
create or replace function public.ox_acc(p_hits integer, p_n integer) returns integer language sql immutable as $$ select case when p_n > 0 then floor(p_hits * 10000.0 / p_n)::int end $$;   -- 7350 for 73.5 %
create or replace function public.ox_solo_rows()
returns table(user_id uuid, n integer, hits integer, acc integer, ms bigint, rnk integer)
language sql stable security definer set search_path = public as $$
  select s.user_id, s.n, s.hits, public.ox_acc(s.hits, s.n), s.ms, (row_number() over (order by s.hits::numeric / s.n desc, s.n desc, s.ms, s.at, s.user_id))::int
    from public.ox_solo s join public.profiles p on p.id = s.user_id
   where s.n >= greatest(1, public.ox_cfg('solo_min', 50)) and not s.void and p.show_in_hall
$$;
create or replace function public.ox_solo_state(s public.ox_solo) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('n', s.n, 'hits', s.hits, 'acc', public.ox_acc(s.hits, s.n), 'min', public.ox_cfg('solo_min', 50)::int, 'need', greatest(0, public.ox_cfg('solo_min', 50)::int - s.n),
    'rank', (select r.rnk from public.ox_solo_rows() r where r.user_id = s.user_id), 'players', (select count(*)::int from public.ox_solo_rows()),
    'left', (select count(*)::int from public.ox_questions q where q.pool = 'solo' and not q.off and not exists (select 1 from public.ox_solo_answers a where a.user_id = s.user_id and a.question_id = q.id)))
$$;
-- The answer of the running solo question. The row is locked by the caller. The screen was left: wrong, whatever was chosen.
create or replace function public.ox_solo_take(s public.ox_solo, p_given text, p_at timestamptz) returns public.ox_solo
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare q public.ox_questions; j record; away boolean := public.ox_gone(s.opened_at, s.away_since, s.away_ms, p_at);
begin
  select * into q from public.ox_questions where id = s.open_q;
  if q.off then   -- taken out meanwhile: it never was asked
    update public.ox_solo set open_q = null, opened_at = null, pick = null, away_since = null, away_ms = 0, away_seq = 0 where user_id = s.user_id returning * into s;
    return s;
  end if;
  select * into j from public.ox_judge(q, s.opened_at, s.pick, p_given, p_at);
  if away then j.pick := null; j.ok := false; j.ms := 10000; end if;
  insert into public.ox_solo_answers (user_id, no, question_id, pick, ok, gone, ms, locked_at) values (s.user_id, s.n + 1, q.id, j.pick, j.ok, away, j.ms, p_at);
  update public.ox_solo set n = n + 1, hits = hits + j.ok::int, ms = ms + j.ms, at = p_at, open_q = null, opened_at = null, pick = null, away_since = null, away_ms = 0, away_seq = 0
   where user_id = s.user_id returning * into s;
  return s;
end $$;
create or replace function public.ox_solo_told(s public.ox_solo, p_no integer) returns jsonb language sql stable security definer set search_path = public as $$
  select public.ox_told(q) || jsonb_build_object('idx', a.no, 'stage', q.level, 'pick', public.ox_j(a.pick), 'ok', a.ok, 'gone', a.gone, 'ms', a.ms, 'me', public.ox_solo_state(s))
    from public.ox_solo_answers a join public.ox_questions q on q.id = a.question_id where a.user_id = s.user_id and a.no = p_no
$$;
-- The solo question to answer now: the one that is running, else a new one. missed: one that was left running and has been
-- counted since. q is null when no question is left. p_peek: only what is there already; no new question, so no clock starts.
create or replace function public.ox_solo_open(p_peek boolean default false) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := public.ox_member(); s public.ox_solo; q public.ox_questions; now_ timestamptz; was int; missed boolean := false;
begin
  if not public.rate_ok(public.rate_ip_key('ox_solo'), 2400, interval '1 hour') then raise exception 'rate'; end if;
  if not public.ox_solo_is_open() then raise exception 'not_ready'; end if;
  insert into public.ox_solo (user_id) values (uid) on conflict (user_id) do nothing;
  select * into s from public.ox_solo where user_id = uid for update;
  now_ := public.ox_now(); was := s.n;
  if s.open_q is not null and (public.ox_gone(s.opened_at, s.away_since, s.away_ms, now_) or now_ > public.ox_deadline(s.opened_at) + public.ox_cfg('net_ms') * interval '1 millisecond') then
    s := public.ox_solo_take(s, null, now_); missed := s.n > was;
  end if;
  if missed then return jsonb_build_object('me', public.ox_solo_state(s), 'q', null, 'missed', (select public.ox_solo_told(s, s.n) || jsonb_build_object('text', jsonb_build_object('ko', x.ko, 'en', x.en), 'topic', x.topic)
      from public.ox_solo_answers a join public.ox_questions x on x.id = a.question_id where a.user_id = uid and a.no = s.n)); end if;
  if s.open_q is null then
    if p_peek then return jsonb_build_object('me', public.ox_solo_state(s), 'q', null, 'missed', null); end if;
    select x.* into q from public.ox_questions x where x.pool = 'solo' and not x.off and not exists (select 1 from public.ox_solo_answers a where a.user_id = uid and a.question_id = x.id) order by random() limit 1;
    if q.id is null then return jsonb_build_object('me', public.ox_solo_state(s), 'q', null, 'missed', null); end if;
    update public.ox_solo set open_q = q.id, opened_at = now_, pick = null, away_since = null, away_ms = 0, away_seq = 0 where user_id = uid returning * into s;
  else select * into q from public.ox_questions where id = s.open_q;
  end if;
  return jsonb_build_object('me', public.ox_solo_state(s), 'q', public.ox_ask(q, s.n + 1, q.level, s.opened_at, s.pick), 'missed', null);
end $$;
create or replace function public.ox_solo_pick(p_no integer, p_pick text) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
begin
  update public.ox_solo s set pick = p_pick where s.user_id = auth.uid() and s.open_q is not null and s.n + 1 = p_no and p_pick in ('O', 'X')
     and public.ox_now() <= public.ox_deadline(s.opened_at) + public.ox_cfg('net_ms') * interval '1 millisecond';
  if not found then raise exception 'closed'; end if;
  return '{"ok": true}'::jsonb;
end $$;
create or replace function public.ox_solo_lock(p_no integer, p_pick text default null) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); s public.ox_solo; badges text[] := '{}'; was int;
begin
  select * into s from public.ox_solo where user_id = uid for update;
  if not found then raise exception 'not_found'; end if;
  if p_no is null or p_no < 1 or p_no > s.n + 1 or (p_no = s.n + 1 and s.open_q is null) then raise exception 'order'; end if;
  if p_pick is not null and p_pick not in ('O', 'X') then raise exception 'closed'; end if;
  if p_no = s.n + 1 then
    was := s.hits; s := public.ox_solo_take(s, p_pick, public.ox_now());
    if s.n < p_no then return jsonb_build_object('gone', true, 'skip', true, 'me', public.ox_solo_state(s)); end if;   -- the question was taken out
    if s.hits > was and not s.void and s.hits >= public.ox_cfg('solo_badge', 50) then badges := public.ox_give(uid, array['ox-solo']); end if;
  end if;
  return public.ox_solo_told(s, p_no) || jsonb_build_object('badges', to_jsonb(badges));
end $$;
create or replace function public.ox_solo_away(p_no integer, p_away boolean, p_seq integer) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare now_ timestamptz := public.ox_now();
begin
  update public.ox_solo set away_seq = p_seq,
         away_ms = away_ms + case when p_away or away_since is null then 0 else greatest(0, extract(epoch from least(now_, public.ox_deadline(opened_at)) - away_since) * 1000)::int end,
         away_since = case when p_away then coalesce(away_since, now_) end
   where user_id = auth.uid() and open_q is not null and n + 1 = p_no and p_seq > away_seq;
end $$;
-- Given up while a question runs: that question is wrong.
create or replace function public.ox_solo_leave(p_no integer) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare s public.ox_solo;
begin
  update public.ox_solo set away_ms = 1000000 where user_id = auth.uid() and open_q is not null and n + 1 = p_no returning * into s;
  if found then s := public.ox_solo_take(s, null, public.ox_now()); end if;
  return '{"ok": true}'::jsonb;
end $$;
create or replace function public.ox_solo_board() returns jsonb
language sql volatile security definer set search_path = public as $$
  with r as materialized (select * from public.ox_solo_rows())
  select jsonb_build_object('open', public.ox_solo_is_open(), 'min', public.ox_cfg('solo_min', 50)::int, 'players', (select count(*)::int from r),
    'ranking', (select coalesce(jsonb_agg(jsonb_build_object('rank', r.rnk, 'name', public.ox_nick(r.user_id), 'stone', public.effective_stone(r.user_id), 'acc', r.acc, 'n', r.n,
                                                             'me', coalesce(r.user_id = auth.uid(), false)) order by r.rnk), '[]'::jsonb) from r where r.rnk <= 20),
    'me', (select public.ox_solo_state(s) from public.ox_solo s where s.user_id = auth.uid()))
$$;

-- "문제가 이상해요". Question ids reach a page only with an answer. One a member and question; says nothing back.
create or replace function public.ox_report(p_q text, p_why text) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
begin
  if not public.rate_ok(public.rate_ip_key('ox_report'), 30, interval '1 hour') then return; end if;
  if p_why not in ('wrong', 'unclear', 'old', 'typo') or not exists (select 1 from public.ox_questions q where q.id = p_q) then return; end if;
  insert into public.ox_reports (question_id, user_id, why, at) values (p_q, auth.uid(), p_why, public.ox_now()) on conflict (question_id, user_id) do update set why = excluded.why, at = excluded.at, done = false;
end $$;

-- ------------------------------------------------------------------ 4. for the operator (psql only)
-- Days left from today on, unasked spares for a day, and solo questions.
create or replace function public.ox_pool_status() returns table(days_left integer, last_day date, spare_ox integer, spare_five integer, solo integer, practice integer, reports_open integer)
language sql volatile security definer set search_path = public as $$
  select greatest(0, max(d.seq) + 1 - greatest(0, coalesce(public.ox_today() - public.ox_from(), 0)))::int, (public.ox_from() + max(d.seq))::date,
         (select count(*)::int from public.ox_questions q where q.pool = 'daily' and q.kind = 'ox' and not q.off and not exists (select 1 from public.ox_days x where x.question_id = q.id)),
         (select count(*)::int from public.ox_questions q where q.pool = 'daily' and q.kind = 'five' and not q.off and not exists (select 1 from public.ox_days x where x.question_id = q.id)),
         (select count(*)::int from public.ox_questions q where q.pool = 'solo' and not q.off), (select count(*)::int from public.ox_questions q where q.pool = 'practice' and not q.off),
         (select count(*)::int from public.ox_reports r where not r.done)
    from public.ox_days d
$$;
-- A day's runs, best first, with what helps to tell a script or a second account from a quick mind.
create or replace function public.ox_watch(p_day date)
returns table(run uuid, nickname text, score smallint, ms integer, median_ms integer, fastest integer, started timestamptz, member_days integer, flag text, void text)
language sql stable security definer set search_path = public as $$
  select r.id, public.ox_nick(r.user_id), r.score, r.ms, (select (percentile_cont(0.5) within group (order by a.ms))::int from public.ox_answers a where a.run_id = r.id),
         (select min(a.ms) from public.ox_answers a where a.run_id = r.id and a.pick is not null), r.started_at, (r.day - (u.created_at at time zone 'Asia/Seoul')::date)::int, r.flag, r.void
    from public.ox_runs r join auth.users u on u.id = r.user_id where r.day = p_day order by r.score desc, r.ms
$$;
create or replace function public.ox_solo_watch()
returns table(user_id uuid, nickname text, n integer, hits integer, acc integer, median_ms integer, gone integer, void boolean)
language sql stable security definer set search_path = public as $$
  select s.user_id, public.ox_nick(s.user_id), s.n, s.hits, public.ox_acc(s.hits, s.n), (percentile_cont(0.5) within group (order by a.ms))::int, (count(*) filter (where a.gone))::int, s.void
    from public.ox_solo s join public.ox_solo_answers a on a.user_id = s.user_id group by s.user_id order by 5 desc, 3 desc
$$;
-- How often each question is answered rightly, against what its level should bring. fits: 'easier' / 'harder' than its level.
create or replace function public.ox_levels(p_min integer default 30)
returns table(question text, pool text, level smallint, ko text, answers integer, right_rate numeric, median_ms integer, fits text)
language sql stable security definer set search_path = public as $$
  with a as (select x.question_id, x.ok, x.ms from public.ox_answers x join public.ox_runs r on r.id = x.run_id where r.void is null
             union all select s.question_id, s.ok, s.ms from public.ox_solo_answers s where not s.gone),
       g as (select a.question_id, count(*)::int as n, avg(a.ok::int) as p, (percentile_cont(0.5) within group (order by a.ms))::int as m from a group by 1),
       band(kind, level, lo, hi) as (values ('ox', 1, .80, 1), ('ox', 2, .65, .92), ('ox', 3, .45, .80), ('ox', 4, .35, .70), ('ox', 5, .25, .62), ('five', 5, .08, .45))
  select q.id, q.pool, q.level, q.ko, g.n, round(g.p, 3), g.m, case when g.n < p_min or b.lo is null then null when g.p > b.hi then 'easier' when g.p < b.lo then 'harder' else 'ok' end
    from g join public.ox_questions q on q.id = g.question_id left join band b on b.kind = q.kind and b.level = q.level
   order by (g.n >= p_min) desc, q.level, g.p
$$;
create or replace function public.ox_report_list() returns table(question text, pool text, ko text, answer text, why text, times integer, last timestamptz)
language sql stable security definer set search_path = public as $$
  select q.id, q.pool, q.ko, q.answer, r.why, count(*)::int, max(r.at) from public.ox_reports r join public.ox_questions q on q.id = r.question_id where not r.done group by q.id, r.why order by 6 desc, 7 desc
$$;
create or replace function public.ox_void_run(p_run uuid) returns void language sql volatile security definer set search_path = public as $$
  update public.ox_runs set void = 'operator', finished_at = coalesce(finished_at, public.ox_now()) where id = p_run;
  update public.game_results set detail = detail || '{"voided": true}'::jsonb where id = p_run and game = 'ox_quiz';
$$;
create or replace function public.ox_solo_void(p_user uuid) returns void language sql volatile security definer set search_path = public as $$
  update public.ox_solo set void = true where user_id = p_user
$$;

-- Takes a bad question out for everybody (header, 9). p_spare: the daily question to ask instead; else one of the same kind and
-- the nearest level that no day has yet. Says what it did.
create or replace function public.ox_drop(p_q text, p_spare text default null) returns text
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare q public.ox_questions; d public.ox_days; v_spare text; v_day date; touched int := 0; again int := 0; solo_n int := 0; r public.ox_runs; keep_open boolean;
begin
  perform pg_advisory_xact_lock(hashtext('ox:settle'));
  update public.ox_questions set off = true where id = p_q returning * into q;
  if not found then raise exception 'no such question'; end if;
  select * into d from public.ox_days x where x.question_id = p_q;
  if found then
    v_spare := coalesce(p_spare, (select x.id from public.ox_questions x where x.pool = 'daily' and x.kind = q.kind and not x.off and not exists (select 1 from public.ox_days y where y.question_id = x.id)
                                   order by abs(x.level - q.level), x.id limit 1));
    if v_spare is null then raise exception 'no spare question: load one first (pool daily, kind %)', q.kind; end if;
    if not exists (select 1 from public.ox_questions x where x.id = v_spare and x.kind = q.kind and x.pool = 'daily' and not x.off) then raise exception 'the spare does not fit'; end if;
    update public.ox_days set question_id = v_spare where seq = d.seq and idx = d.idx;
  end if;
  for r in select x.* from public.ox_runs x join public.ox_answers a on a.run_id = x.id where a.question_id = p_q order by x.day for update of x loop
    update public.ox_answers set ok = true, ms = 0 where run_id = r.id and question_id = p_q;
    keep_open := r.n < 20 and r.void is null and public.ox_now() < public.ox_close(r.day) and not exists (select 1 from public.ox_answers a where a.run_id = r.id and not a.ok);
    update public.ox_runs x set score = t.s, ms = t.m, finished_at = case when keep_open then null else x.finished_at end, outcome = case when keep_open then null else x.outcome end
      from (select count(*) filter (where a.ok)::int as s, sum(a.ms)::int as m from public.ox_answers a where a.run_id = r.id) t where x.id = r.id returning x.* into r;
    touched := touched + 1; again := again + (keep_open and r.finished_at is null)::int;
    if r.void is null and r.flag is null then perform public.ox_give(r.user_id, public.ox_run_icons(r.score)); end if;
    if r.finished_at is not null and r.void is null then perform public.ox_finish(r.id); end if;
  end loop;
  for v_day in select distinct x.day from public.ox_runs x join public.ox_answers a on a.run_id = x.id join public.ox_settled s on s.day = x.day where a.question_id = p_q loop
    delete from public.ox_awards where day = v_day;
    insert into public.ox_awards (day, rank, user_id, score, ms) select v_day, x.rnk, x.user_id, x.score, x.ms from public.ox_day_rows(v_day) x where x.rnk <= 10 and x.score > 0;
    perform public.ox_give(a.user_id, array['ox-first']) from public.ox_awards a where a.day = v_day and a.rank = 1;   -- one already given is kept
  end loop;
  -- solo: as if it had never been asked (the numbers of the other answers stay)
  update public.ox_solo s set hits = s.hits - (a.ok)::int, ms = s.ms - a.ms from public.ox_solo_answers a where a.user_id = s.user_id and a.question_id = p_q;
  update public.ox_solo_answers set ok = true, ms = 0, pick = null where question_id = p_q; get diagnostics solo_n = row_count;
  update public.ox_solo s set hits = s.hits + 1 from public.ox_solo_answers a where a.user_id = s.user_id and a.question_id = p_q;
  update public.ox_reports set done = true where question_id = p_q;
  return format('%s out; asked instead: %s; runs redone: %s (%s may go on); solo answers now right: %s', p_q, coalesce(v_spare, '-'), touched, again, solo_n);
end $$;

do $$
declare f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'ox\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
  end loop;
end $$;
grant execute on function public.ox_lobby(), public.ox_past(date), public.ox_practice(), public.ox_solo_board(), public.ox_report(text, text) to anon, authenticated;
grant execute on function public.ox_start(date), public.ox_open(uuid, integer), public.ox_pick(uuid, integer, text), public.ox_lock(uuid, integer, text), public.ox_away(uuid, integer, boolean, integer), public.ox_void(uuid),
  public.ox_solo_open(boolean), public.ox_solo_pick(integer, text), public.ox_solo_lock(integer, text), public.ox_solo_away(integer, boolean, integer), public.ox_solo_leave(integer) to authenticated;

-- ------------------------------------------------------------------ 5. shared lists
do $$
declare t text; c text; def text; rec record; ids constant text := 'ox-(skill|fate|king|first|solo)';
begin
  foreach t in array array['game_results', 'game_plays_daily'] loop
    c := t || '_game_check';
    select pg_get_constraintdef(oid) into def from pg_constraint where conrelid = ('public.' || t)::regclass and conname = c;
    if def is null then raise exception 'ox_quiz: % has no %', t, c; end if;
    if position('''ox_quiz''' in def) > 0 then continue; end if;
    if position('''puzzle_half''::text' in def) = 0 then raise exception 'ox_quiz: % does not list puzzle_half', c; end if;
    def := replace(def, '''puzzle_half''::text', '''puzzle_half''::text, ''ox_quiz''::text');
    execute format('alter table public.%I drop constraint %I', t, c);
    execute format('alter table public.%I add constraint %I %s', t, c, def);
  end loop;
  for rec in select conrelid::regclass as tbl, conname from pg_constraint where conname in ('profile_icons_icon_check', 'stone_choices_stone_check') loop
    def := pg_get_constraintdef((select oid from pg_constraint where conname = rec.conname and conrelid = rec.tbl));
    if position(ids in def) = 0 then
      if position('|ch-(win' in def) = 0 then raise exception 'ox_quiz: unexpected % definition: %', rec.conname, def; end if;
      def := replace(def, '|ch-(win', '|' || ids || '|ch-(win');
      execute format('alter table %s drop constraint %I', rec.tbl, rec.conname);
      execute format('alter table %s add constraint %I %s', rec.tbl, rec.conname, def);
    end if;
  end loop;
  def := pg_get_functiondef('public.badge_rank(text)'::regprocedure);
  if position('ox-' in def) = 0 then
    if position('    else null end;' in def) = 0 then raise exception 'ox_quiz: unexpected badge_rank: %', def; end if;
    execute replace(def, '    else null end;',
      '    when p_icon = ''ox-king'' then 149' || chr(10) ||
      '    when p_icon = ''ox-fate'' then 97' || chr(10) ||
      '    when p_icon = ''ox-first'' then 94' || chr(10) ||
      '    when p_icon = ''ox-solo'' then 74' || chr(10) ||
      '    when p_icon = ''ox-skill'' then 67' || chr(10) ||
      '    else null end;');
  end if;
end $$;

create or replace function pg_temp.ox_patch(p_sig text, p_mark text, p_from text, p_to text) returns void language plpgsql as $$
declare def text := pg_get_functiondef(p_sig::regprocedure);
begin
  if position(p_mark in def) > 0 then return; end if;
  if position(p_from in def) = 0 then raise exception 'ox_quiz: % has changed (% not found)', p_sig, p_from; end if;
  execute replace(def, p_from, p_to);
end $$;
select pg_temp.ox_patch('public.count_play(text, text)', 'ox_quiz', '''puzzle_half'', ', '''puzzle_half'', ''ox_quiz'', ');
-- Board: each member's best day ever; score = questions passed, sub = that day's answering time.
select pg_temp.ox_patch('public.challenge_rows(text)', 'ox_best_rows', 'from public.half_best_rows() h where p_board = ''puzzle_half''',
  E'from public.half_best_rows() h where p_board = ''puzzle_half''\n  union all\n  select o.user_id, o.score::int, o.ms, o.rnk from public.ox_best_rows() o where p_board = ''ox_quiz''');
select pg_temp.ox_patch('public.my_game_ranks()', 'ox_quiz', '(''puzzle_half'', ''puzzle_half'')', '(''puzzle_half'', ''puzzle_half''), (''ox_quiz'', ''ox_quiz'')');
select pg_temp.ox_patch('public.rank_snapshot_ensure()', 'ox_quiz', '''puzzle_half'', ', '''puzzle_half'', ''ox_quiz'', ');
select pg_temp.ox_patch('public.icon_tick()', 'ox_settle', '  perform public.refresh_open_tops();',
  E'  perform public.refresh_open_tops();\n  begin perform public.ox_settle(); exception when others then raise warning ''ox_settle: %'', sqlerrm; end;');
select pg_temp.ox_patch('public.delete_account_data(uuid)', 'ox_runs', '  delete from public.half_solo where user_id = p_user;',
  E'  delete from public.half_solo where user_id = p_user;\n  delete from public.ox_awards where user_id = p_user;\n  delete from public.ox_runs where user_id = p_user;\n  delete from public.ox_solo where user_id = p_user;\n  update public.ox_reports set user_id = null where user_id = p_user;');
-- 리뷰 카드의 기록: days played, most questions passed.
select pg_temp.ox_patch('public.game_review_record(uuid, text)', 'ox_runs', E'  elsif p_game = ''puzzle_half'' then',
  E'  elsif p_game = ''ox_quiz'' then\n    v_kind := ''clears''; v_type := ''score'';\n    select max(r.score) into v from public.ox_runs r\n     where r.user_id = p_user and r.finished_at is not null and r.flag is null and r.void is null;\n\n  elsif p_game = ''puzzle_half'' then');
do $$
begin
  if to_regprocedure('public.home_board()') is null then raise notice 'ox_quiz: no home_board here, skipped'; return; end if;
  perform pg_temp.ox_patch('public.home_board()', '''oxMe''', E'      ''iceMaps'', 33,',
    E'      ''iceMaps'', 33,\n      ''oxMe'', (select jsonb_build_object(''score'', r.score, ''over'', r.finished_at is not null, ''void'', r.void is not null)\n'
    '                 from public.ox_runs r where r.user_id = uid and r.day = public.ox_today()),');
  perform pg_temp.ox_patch('public.home_board()', '''oxOpen''', E'    ''ice'', v_ice,', E'    ''ice'', v_ice,\n    ''oxOpen'', coalesce(public.ox_today() >= public.ox_from(), false) and public.ox_ready(),');
end $$;

-- Checks (each raises if a patch did not land).
do $$
declare k int; c text;
        sigs constant text[] := array['public.count_play(text, text)', 'public.challenge_rows(text)', 'public.my_game_ranks()', 'public.rank_snapshot_ensure()', 'public.icon_tick()', 'public.delete_account_data(uuid)', 'public.game_review_record(uuid, text)'];
        marks constant text[] := array['ox_quiz', 'ox_best_rows', 'ox_quiz', 'ox_quiz', 'ox_settle', 'ox_runs', 'ox_runs'];
begin
  for k in 1 .. array_length(sigs, 1) loop
    if position(marks[k] in pg_get_functiondef(sigs[k]::regprocedure)) = 0 then raise exception 'ox_quiz: % not patched', sigs[k]; end if;
  end loop;
  foreach c in array array['profile_icons_icon_check', 'stone_choices_stone_check'] loop
    if (select bool_and(i ~ re) is not true or 'ox-x' ~ re from unnest(array['ox-skill', 'ox-fate', 'ox-king', 'ox-first', 'ox-solo']) i,
               lateral (select substring(pg_get_constraintdef((select oid from pg_constraint where conname = c)) from '''(\^.*\$)''') as re) q group by re) then
      raise exception 'ox_quiz: % does not take the ox icons', c;
    end if;
  end loop;
  if public.badge_rank('ox-king') <> 149 or public.badge_rank('ox-x') is not null then raise exception 'ox_quiz: badge_rank'; end if;
  if (select array_agg(public.ox_stage(i) order by i) from generate_series(1, 20) i) <> array[1,1,1,2,2,2,2,3,3,3,3,3,4,4,4,4,5,5,5,5] then raise exception 'ox_quiz: stages'; end if;
end $$;

commit;

notify pgrst, 'reload schema';
