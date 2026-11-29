-- 퍼즐 크라임 EP.1 (missing_study): replay and collection rewards.
--
--   탐정 등급 S/A/B/C   computed on the server from what the run row already records (ending, report checks, active
--                       time + penalties, hint tiers bought, timeline peeks, wrong codes). Stored in ms_runs.grade
--                       when the run finishes (trigger), so a later threshold change never rewrites an earned grade.
--   엔딩 컬렉션          which of the five endings a member has seen, across all their finished runs. Derived from
--                       ms_runs (no new table): unseen endings come back without id or title, only their END label.
--   명탐정 아이콘        pc-true: a member's first TRUE END (any run). pc-s (gold): an S grade on the member's first
--                       finished run, the ranked one, so a replay that already knows the answers cannot earn it.
--                       Granted by the same trigger through grant_icon() (equips it, "새 아이콘" popup).
--   랭킹                 ms_ranking also returns the grade (new column, so the function is dropped and recreated).
--
-- Grade rules (first that matches; "도움" = hint tiers bought + timeline conclusions uncovered; time = active + penalty):
--   S  TRUE END · 보너스(서랍) 증명 · 도움 0 · 오답 3번 이하 · 45분 이내
--   A  TRUE END · 도움 3 이하 · 75분 이내
--   B  TRUE END, or NORMAL END with 도움 5 이하
--   C  everything else (BAD-type endings, or NORMAL END with more help)
-- 오답 = wrong codes on locks (ms_runs.wrongs); wrong combinations already count through their +10 s penalty.
--
-- New functions:
--   ms_grade(run)                internal: { grade, hints, peeks, help, wrongs, time_ms, next, need[] }
--   ms_collection(user, ep, run) internal: { seen, total, slots[5] } — slots of a guest run hold only that run
--   ms_records(episode)          browser: the caller's records panel (collection, best grade, first run, icons)
--   ms_result(run)               redefined: + grade, collection, first_ending, icons
--   ms_ranking(episode, limit)   redefined: + grade
-- ms_report and every other gameplay function are unchanged.
--
-- Order: after 20271213000000_missing_study.sql, 20271214500000_missing_study_timeline_peek.sql (ms_runs.peeks) and
-- 20271205000000_dev_icon.sql (grant_icon). Deploy the browser code first or together: older pages draw pc-* as a
-- plain stone and ignore the new result keys. Idempotent. Rollback at the end.
-- Apply by hand:
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20271215500000_missing_study_rewards.sql

-- ─── 1. icon id CHECK constraints: + pc-(true|s) ──────────────────────────────────────────────────────────────────
-- Extended from their LIVE definitions (ids added by any other migration are kept), only once.
do $$
declare r record; v_new text;
begin
  for r in select c.conrelid::regclass as tbl, c.conname, pg_get_constraintdef(c.oid) as def
             from pg_constraint c
            where c.conname in ('profile_icons_icon_check', 'stone_choices_stone_check')
              and c.connamespace = 'public'::regnamespace
  loop
    if position('|pc-(true|s)' in r.def) > 0 then continue; end if;
    if position(')$''::text' in r.def) = 0 then raise exception 'unexpected definition of %: %', r.conname, r.def; end if;
    v_new := replace(r.def, ')$''::text', '|pc-(true|s))$''::text');
    execute format('alter table %s drop constraint %I', r.tbl, r.conname);
    execute format('alter table %s add constraint %I %s', r.tbl, r.conname, v_new);
  end loop;
  if (select count(*) from pg_constraint where conname in ('profile_icons_icon_check', 'stone_choices_stone_check')
        and connamespace = 'public'::regnamespace and pg_get_constraintdef(oid) like '%|pc-(true|s))$%') <> 2 then
    raise exception 'icon id constraints were not extended';
  end if;
end $$;

-- ─── 2. the stored grade ──────────────────────────────────────────────────────────────────────────────────────────
alter table public.ms_runs add column if not exists grade text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'ms_runs_grade_check' and conrelid = 'public.ms_runs'::regclass) then
    alter table public.ms_runs add constraint ms_runs_grade_check check (grade in ('S', 'A', 'B', 'C'));
  end if;
end $$;

-- ─── 3. ms_grade: the grade and its breakdown ─────────────────────────────────────────────────────────────────────
-- Uses the stored grade when there is one; otherwise works it out. 'next' is the grade above, 'need' what the run
-- lacked for it (codes the browser words): true · bonus · culprit · help0 · help3 · help5 · wrongs3 · time45 · time75.
create or replace function public.ms_grade(r public.ms_runs)
returns jsonb language plpgsql stable security definer set search_path to 'public'
as $$
declare
  v_hints integer; v_peeks integer; v_wrongs integer; v_help integer; v_t bigint; v_bonus boolean;
  v_grade text; v_next text; v_need text[] := '{}';
begin
  select coalesce(sum(case when jsonb_typeof(v) = 'number' then (v #>> '{}')::numeric::int else 0 end), 0)::int into v_hints
    from jsonb_each(coalesce(r.hints, '{}'::jsonb)) x(k, v);
  select coalesce(sum(case when jsonb_typeof(v) = 'number' then (v #>> '{}')::numeric::int else 0 end), 0)::int into v_wrongs
    from jsonb_each(coalesce(r.wrongs, '{}'::jsonb)) x(k, v);
  v_peeks := coalesce(cardinality(r.peeks), 0);
  v_help := v_hints + v_peeks;
  v_t := coalesce(r.active_ms, 0) + coalesce(r.penalty_ms, 0);
  v_bonus := coalesce(r.bonus, false);
  v_grade := coalesce(r.grade, case
    when r.ending = 'true' and v_bonus and v_help = 0 and v_wrongs <= 3 and v_t <= 45 * 60000 then 'S'
    when r.ending = 'true' and v_help <= 3 and v_t <= 75 * 60000 then 'A'
    when r.ending = 'true' or (r.ending = 'normal' and v_help <= 5) then 'B'
    else 'C' end);
  v_next := case v_grade when 'C' then 'B' when 'B' then 'A' when 'A' then 'S' end;
  if v_next = 'S' then
    if r.ending is distinct from 'true' then v_need := array_append(v_need, 'true'); end if;
    if not v_bonus then v_need := array_append(v_need, 'bonus'); end if;
    if v_help > 0 then v_need := array_append(v_need, 'help0'); end if;
    if v_wrongs > 3 then v_need := array_append(v_need, 'wrongs3'); end if;
    if v_t > 45 * 60000 then v_need := array_append(v_need, 'time45'); end if;
  elsif v_next = 'A' then
    if r.ending is distinct from 'true' then v_need := array_append(v_need, 'true'); end if;
    if v_help > 3 then v_need := array_append(v_need, 'help3'); end if;
    if v_t > 75 * 60000 then v_need := array_append(v_need, 'time75'); end if;
  elsif v_next = 'B' then
    if r.ending is distinct from 'normal' and r.ending is distinct from 'true' then v_need := array_append(v_need, 'culprit'); end if;
    if v_help > 5 then v_need := array_append(v_need, 'help5'); end if;
  end if;
  return jsonb_build_object('grade', v_grade, 'hints', v_hints, 'peeks', v_peeks, 'help', v_help, 'wrongs', v_wrongs,
    'time_ms', v_t, 'next', v_next, 'need', to_jsonb(v_need));
end $$;
revoke all on function public.ms_grade(public.ms_runs) from public, anon, authenticated;

-- ─── 4. ms_collection: the five ending slots ──────────────────────────────────────────────────────────────────────
-- A member's slots come from all their finished runs; a guest's (p_user null) from the one run p_run only.
-- An unseen slot carries only its END label ('BAD END' …): no id, no title.
create or replace function public.ms_collection(p_user uuid, p_episode text, p_run uuid default null)
returns jsonb language sql stable security definer set search_path to 'public'
as $$
  with seen as (
    select x.ending, bool_or(coalesce(x.bonus, false) and x.ending = 'true') as bonus
      from public.ms_runs x
     where x.episode = p_episode and x.finished_at is not null and x.ending is not null
       and (case when p_user is not null then x.user_id = p_user else x.id = p_run end)
     group by x.ending
  )
  select jsonb_build_object(
    'seen', (select count(*) from seen)::int,
    'total', 5,
    'slots', (select jsonb_agg(jsonb_build_object(
                'id', case when s.ending is not null then o.id end,
                'sub', coalesce(e.endings -> o.id ->> 'sub', 'END'),
                'title', case when s.ending is not null then e.endings -> o.id ->> 'title' end,
                'seen', s.ending is not null,
                'bonus', coalesce(s.bonus, false)) order by o.n)
                from unnest(array['true', 'normal', 'bad', 'suicide', 'lost']) with ordinality o(id, n)
                left join seen s on s.ending = o.id))
    from public.ms_episodes e where e.id = p_episode;
$$;
revoke all on function public.ms_collection(uuid, text, uuid) from public, anon, authenticated;

-- ─── 5. ms_result: + grade, collection, first_ending, icons ───────────────────────────────────────────────────────
create or replace function public.ms_result(r public.ms_runs)
returns jsonb language sql stable security definer set search_path to 'public'
as $$
  select jsonb_build_object(
    'ending', r.ending, 'bonus', r.bonus, 'score', r.score, 'time_ms', r.active_ms + r.penalty_ms,
    'tokens', r.tokens, 'ranked', r.ranked, 'answers', r.answers, 'checks', r.answers -> 'checks',
    'script', e.endings -> r.ending,
    'bonus_script', case when r.bonus and r.ending = 'true' then e.endings -> 'true' -> 'bonus' else null end,
    'rank', case when r.ranked then (select count(*) + 1 from public.ms_runs x where x.episode = r.episode and x.ranked and
      (x.score > r.score or (x.score = r.score and x.active_ms + x.penalty_ms < r.active_ms + r.penalty_ms))) else null end,
    'grade', public.ms_grade(r),
    'collection', public.ms_collection(r.user_id, r.episode, r.id),
    -- this run is the first time the member reached this ending (a guest run always is)
    'first_ending', r.user_id is null or not exists (select 1 from public.ms_runs x where x.user_id = r.user_id and x.episode = r.episode
      and x.id <> r.id and x.ending = r.ending and x.finished_at is not null and x.finished_at < r.finished_at),
    'icons', case when r.user_id is null then '[]'::jsonb else coalesce((select jsonb_agg(i.icon order by i.icon) from public.profile_icons i
      where i.user_id = r.user_id and i.icon in ('pc-true', 'pc-s') and i.revoked_at is null), '[]'::jsonb) end)
    from public.ms_episodes e where e.id = r.episode;
$$;
revoke all on function public.ms_result(public.ms_runs) from public, anon, authenticated;

-- ─── 6. on finish: store the grade, grant the icons ───────────────────────────────────────────────────────────────
create or replace function public.ms_runs_grade_trg()
returns trigger language plpgsql security definer set search_path to 'public'
as $$
begin
  new.grade := null;
  new.grade := public.ms_grade(new) ->> 'grade';
  return new;
end $$;
revoke all on function public.ms_runs_grade_trg() from public, anon, authenticated;

create or replace function public.ms_runs_icons_trg()
returns trigger language plpgsql security definer set search_path to 'public'
as $$
begin
  if new.user_id is not null and new.ending = 'true' then
    perform public.grant_icon(new.user_id, 'pc-true');
    if new.ranked and new.grade = 'S' then perform public.grant_icon(new.user_id, 'pc-s'); end if;
  end if;
  return null;
end $$;
revoke all on function public.ms_runs_icons_trg() from public, anon, authenticated;

drop trigger if exists ms_runs_grade on public.ms_runs;
create trigger ms_runs_grade before update of finished_at on public.ms_runs
  for each row when (old.finished_at is null and new.finished_at is not null) execute function public.ms_runs_grade_trg();
drop trigger if exists ms_runs_icons on public.ms_runs;
create trigger ms_runs_icons after update of finished_at on public.ms_runs
  for each row when (old.finished_at is null and new.finished_at is not null) execute function public.ms_runs_icons_trg();

-- Runs that finished before this file: their grade by today's rules, and the icons they earned.
update public.ms_runs r set grade = public.ms_grade(r) ->> 'grade' where r.finished_at is not null and r.grade is null;
do $$
declare u uuid;
begin
  for u in select distinct user_id from public.ms_runs where user_id is not null and ending = 'true' loop
    perform public.grant_icon(u, 'pc-true');
  end loop;
  for u in select distinct user_id from public.ms_runs where user_id is not null and ending = 'true' and ranked and grade = 'S' loop
    perform public.grant_icon(u, 'pc-s');
  end loop;
end $$;

-- ─── 7. ms_records: the 기록 panel ───────────────────────────────────────────────────────────────────────────────
-- The caller's own records only. A guest gets the empty collection (member false).
--   { member, collection, runs, best: { grade, score, time_ms, ending } | null, first: { grade, score, time_ms, rank } | null, icons }
create or replace function public.ms_records(p_episode text default 'ep1')
returns jsonb language sql stable security definer set search_path to 'public'
as $$
  select jsonb_build_object(
    'member', auth.uid() is not null,
    'collection', public.ms_collection(auth.uid(), p_episode, null),
    'runs', (select count(*) from public.ms_runs x where x.user_id = auth.uid() and x.episode = p_episode and x.finished_at is not null)::int,
    'best', (select jsonb_build_object('grade', coalesce(x.grade, public.ms_grade(x) ->> 'grade'), 'score', x.score, 'time_ms', x.active_ms + x.penalty_ms, 'ending', x.ending)
               from public.ms_runs x where x.user_id = auth.uid() and x.episode = p_episode and x.finished_at is not null
              order by position(coalesce(x.grade, public.ms_grade(x) ->> 'grade') in 'SABC'), x.score desc, x.active_ms + x.penalty_ms, x.finished_at limit 1),
    'first', (select jsonb_build_object('grade', coalesce(x.grade, public.ms_grade(x) ->> 'grade'), 'score', x.score, 'time_ms', x.active_ms + x.penalty_ms,
                'rank', (select count(*) + 1 from public.ms_runs y where y.episode = x.episode and y.ranked and
                  (y.score > x.score or (y.score = x.score and y.active_ms + y.penalty_ms < x.active_ms + x.penalty_ms))))
                from public.ms_runs x where x.user_id = auth.uid() and x.episode = p_episode and x.ranked limit 1),
    'icons', coalesce((select jsonb_agg(i.icon order by i.icon) from public.profile_icons i
                        where i.user_id = auth.uid() and i.icon in ('pc-true', 'pc-s') and i.revoked_at is null), '[]'::jsonb));
$$;
revoke all on function public.ms_records(text) from public;
grant execute on function public.ms_records(text) to anon, authenticated;

-- ─── 8. ms_ranking: + grade ───────────────────────────────────────────────────────────────────────────────────────
-- Unchanged otherwise: members' first finished run each (ranked), score ↓, time ↑; the caller's row always included.
drop function if exists public.ms_ranking(text, integer);
create function public.ms_ranking(p_episode text default 'ep1', p_limit integer default 20)
returns table (rank integer, nickname text, avatar_url text, score integer, time_ms bigint, ending text, is_me boolean, grade text)
language sql stable security definer set search_path to 'public'
as $$
  with ranked as (
    select r.user_id, r.score, r.active_ms + r.penalty_ms as t, r.ending, coalesce(r.grade, public.ms_grade(r) ->> 'grade') as grade,
           row_number() over (order by r.score desc, r.active_ms + r.penalty_ms asc, r.finished_at asc)::int as rn
      from public.ms_runs r join public.profiles p on p.id = r.user_id
     where r.episode = p_episode and r.ranked and coalesce(p.show_in_hall, true)
  )
  select k.rn, coalesce(nullif(btrim(p.nickname), ''), 'Player'), p.avatar_url, k.score, k.t, k.ending, k.user_id = auth.uid(), k.grade
    from ranked k join public.profiles p on p.id = k.user_id
   where k.rn <= least(greatest(p_limit, 1), 100) or k.user_id = auth.uid()
   order by k.rn;
$$;
revoke all on function public.ms_ranking(text, integer) from public;
grant execute on function public.ms_ranking(text, integer) to anon, authenticated;

notify pgrst, 'reload schema';

-- Rollback (icons already granted stay; drop them by hand if wanted):
--   drop trigger if exists ms_runs_grade on public.ms_runs; drop trigger if exists ms_runs_icons on public.ms_runs;
--   drop function if exists public.ms_runs_grade_trg(); drop function if exists public.ms_runs_icons_trg();
--   drop function if exists public.ms_records(text);
--   then re-run sections "ms_result" and "ms_ranking" of 20271213000000_missing_study.sql (ms_ranking: drop it first)
--   drop function if exists public.ms_collection(uuid, text, uuid); drop function if exists public.ms_grade(public.ms_runs);
--   alter table public.ms_runs drop column if exists grade;
--   (the pc-(true|s) CHECK alternatives can stay: they allow, never require)
