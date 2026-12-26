-- 퍼즐하프: where I stand, told with every solo cut, and today's place as it is now.
--
-- 1. 솔로: half_solo_start and half_solo_cut (through half_solo_view) also answer 'rank', 'ahead' = the member right above
--    me, and 'behind' = the one right below, only while I am first: name, stone, shapes cleared, accuracy. No call of its
--    own. A member hidden from the hall is never named and has no rank, as in the ranking, but still sees who is ahead;
--    so does one who has cleared nothing yet (ahead = the last of the ranking). A voided member sees nobody.
--    One walk of the index half_solo_place up to my own place: the higher I am, the less it reads.
-- 2. half_solo.mean_err (kept by the database) is what the ranking goes by after the shapes cleared, so that the index can
--    hold the order. The order itself is as before: shapes cleared, mean error, who got there first.
-- 3. 오늘의 하프: a finished run opened again tells the place of now, not the one of the moment it was finished.
--
-- Answers only grow, so the pages before and after this work with either version: apply it before or after the frontend.
-- By hand on supabase-db. Running it twice changes nothing. Rollback: run section "솔로" of …_puzzle_half.sql again.

begin;
set local lock_timeout = '4s';

alter table public.half_solo add column if not exists mean_err bigint
  generated always as (case when cuts > 0 then sum_err * 1000 / cuts end) stored;   -- millionths of a percent
create index if not exists half_solo_place on public.half_solo ((-cleared), mean_err, cleared_at, user_id) where cleared > 0 and not void;
drop index if exists public.half_solo_rank;

create or replace function public.half_solo_rows()
returns table(user_id uuid, cleared integer, cuts integer, acc integer, rnk integer)
language sql stable security definer set search_path = public as $$
  select s.user_id, s.cleared, s.cuts, public.half_mean_acc(s.sum_err, s.cuts),
         (row_number() over (order by -s.cleared, s.mean_err, s.cleared_at, s.user_id))::int
    from public.half_solo s join public.profiles p on p.id = s.user_id
   where s.cleared > 0 and not s.void and p.show_in_hall
$$;

create or replace function public.half_solo_who(p_user uuid, p_cleared integer, p_sum bigint, p_cuts integer) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', public.half_nick(p_user), 'stone', public.effective_stone(p_user), 'cleared', p_cleared, 'acc', public.half_mean_acc(p_sum, p_cuts))
$$;

-- My place and my neighbour in the solo ranking.
create or replace function public.half_solo_standing(me public.half_solo) returns jsonb
language sql stable security definer set search_path = public as $$
  with above as (
    select count(*)::int as n from public.half_solo s join public.profiles p on p.id = s.user_id
     where s.cleared > 0 and not s.void and p.show_in_hall
       and (-s.cleared, s.mean_err, s.cleared_at, s.user_id) < (-me.cleared, coalesce(me.mean_err, 0), coalesce(me.cleared_at, '-infinity'), me.user_id)
  )
  select case when me.void then jsonb_build_object('rank', null, 'ahead', null, 'behind', null) else jsonb_build_object(
    'rank', case when me.cleared > 0 and (select p.show_in_hall from public.profiles p where p.id = me.user_id) then above.n + 1 end,
    'ahead', case when above.n > 0 then (
       select public.half_solo_who(s.user_id, s.cleared, s.sum_err, s.cuts) from public.half_solo s join public.profiles p on p.id = s.user_id
        where s.cleared > 0 and not s.void and p.show_in_hall
          and (-s.cleared, s.mean_err, s.cleared_at, s.user_id) < (-me.cleared, coalesce(me.mean_err, 0), coalesce(me.cleared_at, '-infinity'), me.user_id)
        order by -s.cleared desc, s.mean_err desc, s.cleared_at desc, s.user_id desc limit 1) end,
    'behind', case when above.n = 0 and me.cleared > 0 then (
       select public.half_solo_who(s.user_id, s.cleared, s.sum_err, s.cuts) from public.half_solo s join public.profiles p on p.id = s.user_id
        where s.cleared > 0 and not s.void and p.show_in_hall
          and (-s.cleared, s.mean_err, s.cleared_at, s.user_id) > (-me.cleared, me.mean_err, me.cleared_at, me.user_id)
        order by -s.cleared, s.mean_err, s.cleared_at, s.user_id limit 1) end) end
    from above
$$;

create or replace function public.half_solo_view(s public.half_solo) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('total', (select count(*)::int from public.half_shapes), 'cleared', s.cleared, 'cuts', s.cuts, 'acc', public.half_mean_acc(s.sum_err, s.cuts),
    'clear', public.half_solo_clear(), 'tol', public.half_tol(),
    'next', (select public.half_shape_view(x, s.cuts + 1) from public.half_shapes x where x.id = s.shape_id)) || public.half_solo_standing(s)
$$;

-- What a member sees of their own run (as before), with today's place as it is now.
create or replace function public.half_run_view(r public.half_runs) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', r.id, 'day', r.day, 'n', r.n, 'over', r.finished_at is not null, 'tol', public.half_tol(),
    'closesAt', public.half_ms(public.half_close(r.day) + public.half_grace()), 'now', public.half_ms(public.half_now()),
    'cuts', (select coalesce(jsonb_agg(jsonb_build_object('shape', public.half_shape_view(s, c.idx), 'cut', jsonb_build_array(c.ax, c.ay, c.bx, c.by),
                                                          'share', c.share, 'err', c.err, 'ms', c.ms, 'exact', c.exact) order by c.idx), '[]'::jsonb)
               from public.half_cuts c join public.half_shapes s on s.id = c.shape_id where c.run_id = r.id),
    'next', case when r.n < 10 then public.half_shape_view(public.half_shape(r.day, r.n + 1), r.n + 1) end,
    'outcome', case when r.outcome is not null then r.outcome || (
       select jsonb_build_object('rank', max(x.rnk) filter (where x.user_id = r.user_id), 'players', count(*)::int) from public.half_day_rows(r.day) x) end)
$$;

revoke all on function public.half_solo_who(uuid, integer, bigint, integer), public.half_solo_standing(public.half_solo) from public, anon, authenticated;

-- Checks: the answers carry the new parts, and nobody can ask for a place directly.
do $$
declare j jsonb; s public.half_solo;
begin
  s.user_id := '00000000-0000-0000-0000-000000000000'; s.cleared := 0; s.cuts := 0; s.sum_err := 0; s.void := false;
  j := public.half_solo_view(s);
  if not (j ? 'rank' and j ? 'ahead' and j ? 'behind' and j ? 'cleared') or j -> 'rank' <> 'null' then raise exception 'half_rivals: half_solo_view'; end if;
  if has_function_privilege('authenticated', 'public.half_solo_standing(public.half_solo)', 'execute') or has_function_privilege('anon', 'public.half_solo_who(uuid, integer, bigint, integer)', 'execute') then
    raise exception 'half_rivals: open function'; end if;
end $$;

commit;

notify pgrst, 'reload schema';
