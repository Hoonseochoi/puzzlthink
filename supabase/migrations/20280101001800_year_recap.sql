-- 나의 퍼즐 결산 / My Puzzle Year: the numbers on a member's own year-end card (/recap).
-- Page side: src/components/yearRecap/*, src/lib/yearRecap.ts.
--
--  * year_recap(p_preview) is the only door: SECURITY DEFINER, always about auth.uid(), never about anybody else, not
--    callable by anon. No nickname, email or id is in the answer.
--  * Window: year_recap_window() is the one place the dates live here (2026-12-30 00:00 to 2027-01-04 00:00 KST; the
--    page's copy is RECAP_START / RECAP_END in src/lib/yearRecap.ts). Outside it the answer is only {"status":"before"}
--    or {"status":"over"}. p_preview => true opens it outside the window for the maker account (icon dev-founder) only.
--  * What is counted: finished games saved in game_results that were played in 2026 (KST) and not voided. The best time
--    comes from the server-timed runs with the filters of game_review_record() (which are the rankings' own): cleared,
--    not flagged, not void. Browser-timed games (sudoku) have no best time here, as in the rankings.
--  * Cost: the count reads one member's rows through game_results_user_idx. The result is kept per member in
--    year_recap_cache: 10 minutes while 2026 is running, 6 hours once it is over (the numbers no longer grow then; the
--    refresh only picks up voided games). Under 50 games the count is a handful of rows, so it is always fresh: a
--    member who comes back after a first game sees it. Rows go with the account (ON DELETE CASCADE).
--
-- Apply by hand on the live DB (safe before or after the frontend: the page shows a retry until the function is there):
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20280101001800_year_recap.sql
-- Undo, or clean up after the window:
--   drop function public.year_recap(boolean); drop function public.year_recap_for(uuid, timestamptz, boolean);
--   drop function public.year_recap_build(uuid); drop function public.year_recap_window(); drop table public.year_recap_cache;

create table if not exists public.year_recap_cache (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  at timestamptz not null
);
alter table public.year_recap_cache enable row level security;
revoke all on public.year_recap_cache from public, anon, authenticated;

create or replace function public.year_recap_window(out opens timestamptz, out closes timestamptz, out year_from timestamptz, out year_to timestamptz)
language sql immutable set search_path to 'public', 'pg_temp' as $$
  select timestamptz '2026-12-30 00:00+09', timestamptz '2027-01-04 00:00+09',
         timestamptz '2026-01-01 00:00+09', timestamptz '2027-01-01 00:00+09';
$$;
revoke all on function public.year_recap_window() from public, anon, authenticated;

-- One member's numbers, counted fresh.
create or replace function public.year_recap_build(p_user uuid)
returns jsonb language plpgsql stable security definer set search_path to 'public', 'pg_temp' as $$
declare
  w record;
  v jsonb;
  v_best jsonb;
  v_floor integer;
begin
  select * into w from public.year_recap_window();

  with r as (
    select g.game, g.mode, g.result, g.played_at from public.game_results g
     where g.user_id = p_user and g.played_at >= w.year_from and g.played_at < w.year_to and not (g.detail ? 'voided')
  ), by_game as (
    select r.game, count(*)::int as n, max(r.played_at) as last_at from r group by r.game
  )
  select jsonb_build_object(
           'plays', count(*)::int,
           'days', count(distinct (r.played_at at time zone 'Asia/Seoul')::date)::int,
           'clears', (count(*) filter (where r.mode = 'solo' and r.result = 'win'))::int, -- puzzles solved alone
           'wins', (count(*) filter (where r.mode <> 'solo' and r.result = 'win'))::int,   -- games won against someone
           'games', (select count(*)::int from by_game),
           'top', (select jsonb_build_object('game', b.game, 'plays', b.n) from by_game b order by b.n desc, b.last_at desc limit 1))
    into v from r;

  -- The best time of the game played most, or else of the timed game cleared most often.
  with t as (
    select 'slitherlink'::text as game, x.ms from public.slither_runs x
     where x.user_id = p_user and x.kind in ('new', 'beat') and x.result = 'clear' and x.flag is null
       and x.finished_at >= w.year_from and x.finished_at < w.year_to
    union all
    select x.game, x.ms from public.logic_runs x
     where x.user_id = p_user and x.result = 'clear' and x.flag is null
       and x.finished_at >= w.year_from and x.finished_at < w.year_to
    union all
    select 'fog_slither', x.score_ms from public.fog_runs x
     where x.user_id = p_user and x.mode = 'map' and x.result = 'clear' and x.flag is null
       and x.finished_at >= w.year_from and x.finished_at < w.year_to
    union all
    select 'ice_delivery', x.score from public.ice_runs x
     where x.user_id = p_user and x.flag is null
       and x.finished_at >= w.year_from and x.finished_at < w.year_to
    union all
    select 'puzzle_snug', x.ms from public.snug_runs x
     where x.user_id = p_user and x.result = 'clear' and x.flag is null
       and x.finished_at >= w.year_from and x.finished_at < w.year_to
    union all
    select 'puzzle_cube', x.ms from public.cube_runs x
     where x.user_id = p_user and x.ended = 'solved' and x.flag is null and not x.void
       and x.finished_at >= w.year_from and x.finished_at < w.year_to
    union all
    select 'proposition_go', x.ms + x.penalty_ms from public.prop_runs x
     where x.user_id = p_user and x.result = 'clear' and x.flag is null
       and x.finished_at >= w.year_from and x.finished_at < w.year_to
  )
  select jsonb_build_object('game', b.game, 'ms', b.ms) into v_best
    from (select t.game, min(t.ms) as ms, count(*) as n from t where t.ms > 0 group by t.game) b
   order by (b.game = v #>> '{top,game}') desc, b.n desc, b.ms limit 1;

  -- 퍼즐의 탑: the highest floor, as it stood when the year ended.
  select p.best into v_floor from public.tower_progress p where p.user_id = p_user and p.reached_at < w.year_to;
  if v_floor is null then
    select max(a.floor) into v_floor from public.tower_attempts a
     where a.user_id = p_user and a.result = 'clear' and a.finished_at < w.year_to;
  end if;

  return jsonb_strip_nulls(v || jsonb_build_object('best', v_best, 'floor', nullif(v_floor, 0)));
end; $$;
revoke all on function public.year_recap_build(uuid) from public, anon, authenticated;

-- The window, the maker's preview and the kept row. p_at is the clock, so the test can stand on any day.
create or replace function public.year_recap_for(p_user uuid, p_at timestamptz, p_preview boolean)
returns jsonb language plpgsql volatile security definer set search_path to 'public', 'pg_temp' as $$
declare
  w record;
  c record;
  v jsonb;
begin
  select * into w from public.year_recap_window();
  if (p_at < w.opens or p_at >= w.closes)
     and not (coalesce(p_preview, false) and exists (
       select 1 from public.profile_icons i where i.user_id = p_user and i.icon = 'dev-founder' and i.revoked_at is null)) then
    return jsonb_build_object('status', case when p_at < w.opens then 'before' else 'over' end);
  end if;

  select k.data, k.at into c from public.year_recap_cache k where k.user_id = p_user;
  if found and (c.data ->> 'plays')::int >= 50 and c.at <= p_at and (case when c.at >= w.year_to then p_at < c.at + interval '6 hours'
                                      else p_at < w.year_to and p_at < c.at + interval '10 minutes' end) then
    v := c.data;
  else
    v := public.year_recap_build(p_user);
    insert into public.year_recap_cache as k (user_id, data, at) values (p_user, v, p_at)
      on conflict (user_id) do update set data = excluded.data, at = excluded.at;
  end if;
  return jsonb_build_object('status', 'open') || v;
end; $$;
revoke all on function public.year_recap_for(uuid, timestamptz, boolean) from public, anon, authenticated;

create or replace function public.year_recap(p_preview boolean default false)
returns jsonb language plpgsql volatile security definer set search_path to 'public', 'pg_temp' as $$
begin
  if auth.uid() is null then raise exception 'not signed in' using errcode = '42501'; end if;
  return public.year_recap_for(auth.uid(), now(), p_preview);
end; $$;
revoke all on function public.year_recap(boolean) from public, anon;
grant execute on function public.year_recap(boolean) to authenticated;

notify pgrst, 'reload schema';
