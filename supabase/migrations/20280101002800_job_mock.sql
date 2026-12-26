-- 취업띵크 기록실 (/job/records): a member's mock exams (GSAT, NCS) and the ranking of each mock.
--
-- 1. job_mock_keys: the answer key, section sizes and minutes of each mock, printed from the questions by
--    scripts/job-think/keys.ts (--check compares). The keys are in the page's code too, so this is not a secret; it is
--    here so that the score is counted by the server and not sent by the page.
-- 2. job_mock_runs: one row per exam a member starts. job_mock_start writes the server's start time, job_mock_finish
--    counts the score and takes the time from that clock (never more than the exam's own length, which is what the page
--    allows). A run finished faster than 6 seconds a question is kept with flag 'fast' and is not ranked.
-- 3. Ranking (job_mock_rows): the FIRST exam a member finished, per mock, because the answers are shown afterwards.
--    Most right first, then the shorter time, then who finished earlier. Members hidden from rankings are left out.
-- 4. Guests sit the same exam; nothing of theirs is sent (the page keeps it in the browser).
-- Rows go with the account (cascade), so delete_account_data() needs no change.
--
-- Not applied automatically: run by hand on supabase-db. Before or after the page is deployed, both are fine: without
-- these functions the exam still works and 기록실 says that rankings cannot be loaded. Safe to run again.
-- Rollback: drop function job_mock_start, job_mock_finish, job_mock_board, job_mock_mine, job_mock_rows; drop table
-- job_mock_runs, job_mock_keys.

begin;
set local lock_timeout = '4s';

create table if not exists public.job_mock_keys (
  mock text primary key check (mock ~ '^[a-z]+-[0-9]+$'),
  answers smallint[] not null,
  sizes smallint[] not null,
  minutes smallint[] not null,
  check (cardinality(sizes) = cardinality(minutes))
);
alter table public.job_mock_keys enable row level security;
revoke all on table public.job_mock_keys from public, anon, authenticated;
insert into public.job_mock_keys (mock, answers, sizes, minutes) values
  ('gsat-1', array[1,0,4,0,1,1,1,1,2,4,2,0,0,2,2,2,4,2,1,0,4,2,4,2,2,4,3,4,0,0,0,4,4,3,1,0,0,4,1,1,3,1,3,0,1,0,4,1,4,3]::smallint[], array[20,30]::smallint[], array[30,30]::smallint[]),
  ('ncs-1', array[2,2,1,4,0,4,3,2,4,2,3,2,2,0,1,2,1,1,3,2,0,3,2,1,2,3,4,0,4,2]::smallint[], array[30]::smallint[], array[30]::smallint[])
on conflict (mock) do update set answers = excluded.answers, sizes = excluded.sizes, minutes = excluded.minutes;

create table if not exists public.job_mock_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mock text not null references public.job_mock_keys(mock),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  answers smallint[],          -- as sent; -1 = left blank
  score smallint,
  total smallint,
  sections smallint[],         -- right answers per section
  sec int,                     -- seconds, by the server's clock
  flag text check (flag in ('fast'))
);
create index if not exists job_mock_runs_user on public.job_mock_runs (user_id, started_at desc);
create index if not exists job_mock_runs_done on public.job_mock_runs (mock, user_id, finished_at) where finished_at is not null;
alter table public.job_mock_runs enable row level security;
revoke all on table public.job_mock_runs from public, anon, authenticated;

-- Everyone's first finished exam of a mock, ranked. Not callable by clients.
create or replace function public.job_mock_rows(p_mock text)
returns table(user_id uuid, run uuid, score smallint, total smallint, sec integer, finished_at timestamptz, rnk integer)
language sql stable security definer set search_path = public as $$
  with firsts as (
    select distinct on (r.user_id) r.* from public.job_mock_runs r
     where r.mock = p_mock and r.finished_at is not null order by r.user_id, r.finished_at
  )
  select f.user_id, f.id, f.score, f.total, f.sec, f.finished_at,
         (rank() over (order by f.score desc, f.sec, f.finished_at))::int
    from firsts f join public.profiles p on p.id = f.user_id where p.show_in_hall and f.flag is null;
$$;

create or replace function public.job_mock_start(p_mock text) returns uuid
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); rid uuid;
begin
  if uid is null or not exists (select 1 from public.profiles p where p.id = uid) then raise exception 'sign_in'; end if;
  if not public.rate_ok('job_mock:' || uid::text, 30, interval '1 hour') then raise exception 'rate'; end if;
  if not exists (select 1 from public.job_mock_keys k where k.mock = p_mock) then raise exception 'not_found'; end if;
  insert into public.job_mock_runs (user_id, mock) values (uid, p_mock) returning id into rid;
  return rid;
end $$;

-- Counts the score. p_answers: one number per question in the paper's order, -1 for a blank. A run counts once: calling
-- it again gives the same result back.
create or replace function public.job_mock_finish(p_run uuid, p_answers integer[]) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); r public.job_mock_runs; k public.job_mock_keys; n int; v_sections smallint[] := '{}'; a int := 0; i int; q int; c int; me record;
begin
  if uid is null then raise exception 'sign_in'; end if;
  select * into r from public.job_mock_runs where id = p_run and user_id = uid for update;
  if not found then raise exception 'not_found'; end if;
  if r.finished_at is null then
    select * into k from public.job_mock_keys where mock = r.mock;
    n := cardinality(k.answers);
    if p_answers is null or cardinality(p_answers) <> n or exists (select 1 from unnest(p_answers) x where x is null or x < -1 or x > 4) then raise exception 'answers'; end if;
    for i in 1 .. cardinality(k.sizes) loop
      c := 0;
      for q in a + 1 .. a + k.sizes[i] loop if p_answers[q] = k.answers[q] then c := c + 1; end if; end loop;
      v_sections := v_sections || c::smallint; a := a + k.sizes[i];
    end loop;
    update public.job_mock_runs x set finished_at = now(), answers = p_answers::smallint[], total = n, sections = v_sections,
           score = (select sum(s) from unnest(v_sections) s),
           sec = least((select sum(m) from unnest(k.minutes) m) * 60, ceil(extract(epoch from now() - r.started_at)))::int,
           flag = case when extract(epoch from now() - r.started_at) < n * 6 then 'fast' end
     where x.id = r.id returning * into r;
  end if;
  select x.rnk, x.run into me from public.job_mock_rows(r.mock) x where x.user_id = uid;
  return jsonb_build_object('score', r.score, 'total', r.total, 'sec', r.sec, 'flag', r.flag, 'counted', me.run is not distinct from r.id, 'rank', me.rnk,
    'players', (select count(*) from public.job_mock_rows(r.mock)));
end $$;

-- The ranking of a mock: its first rows, the caller's own row, how many, and the average score.
create or replace function public.job_mock_board(p_mock text, p_limit integer default 50) returns jsonb
language sql stable security definer set search_path = public as $$
  with x as materialized (select * from public.job_mock_rows(p_mock)),
  row_of as (
    select x.rnk, x.finished_at, x.user_id = auth.uid() as mine, jsonb_build_object('rank', x.rnk, 'nickname', coalesce(nullif(btrim(p.nickname), ''), 'Player'),
             'stone', public.effective_stone(x.user_id), 'score', x.score, 'total', x.total, 'sec', x.sec, 'me', coalesce(x.user_id = auth.uid(), false)) as j
      from x join public.profiles p on p.id = x.user_id
     where x.rnk <= least(greatest(p_limit, 1), 100) or x.user_id = auth.uid()
  )
  select jsonb_build_object('players', (select count(*) from x), 'average', (select round(avg(x.score), 1) from x),
    'rows', coalesce((select jsonb_agg(j order by rnk, finished_at) from row_of where rnk <= least(greatest(p_limit, 1), 100)), '[]'::jsonb),
    'me', (select j from row_of where mine));
$$;

-- The caller's finished exams, newest first. counted = the one that stands in the ranking.
create or replace function public.job_mock_mine() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('mock', r.mock, 'at', r.finished_at, 'score', r.score, 'total', r.total, 'sections', r.sections, 'sec', r.sec,
           'counted', r.flag is null and not exists (select 1 from public.job_mock_runs o where o.user_id = r.user_id and o.mock = r.mock and o.finished_at < r.finished_at)) order by r.finished_at desc), '[]'::jsonb)
    from (select * from public.job_mock_runs where user_id = auth.uid() and finished_at is not null order by finished_at desc limit 50) r;
$$;

revoke all on function public.job_mock_rows(text), public.job_mock_start(text), public.job_mock_finish(uuid, integer[]), public.job_mock_board(text, integer), public.job_mock_mine() from public, anon, authenticated;
grant execute on function public.job_mock_board(text, integer) to anon, authenticated;
grant execute on function public.job_mock_start(text), public.job_mock_finish(uuid, integer[]), public.job_mock_mine() to authenticated;

notify pgrst, 'reload schema';
commit;
