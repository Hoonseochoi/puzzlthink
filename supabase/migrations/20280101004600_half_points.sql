-- 퍼즐하프: the ranking over all days, and the record of any day (owner 12/28: "매일 챌린지기록과, 챌린지 누적기록들로 1-10등까지
-- 10점-1점으로 누적 랭킹").
--   points   1st to 10th of a day get 10 to 1 points, once the day is settled (half_settle: 20 minutes after midnight). They come
--            from half_awards, the places as they were then, so nobody's total moves because somebody else left later.
--   ties     more points, then more 1st places, then the smaller mean error over the days with points.
--   void     half_void() on a settled day now hands that day's places out again (half_reaward); the 1st place icon stays as before.
-- A member hidden from the hall keeps the points but is not listed, as in every ranking.
-- Applied by hand after 20280101004500. Running it twice changes nothing.
begin;

create or replace function public.half_points_rows()
returns table (user_id uuid, points integer, wins integer, days integer, rnk integer)
language sql stable security definer set search_path = public as $$
  with a as (
    select w.user_id, sum(11 - w.rank)::int as points, (count(*) filter (where w.rank = 1))::int as wins, count(*)::int as days, avg(w.sum_err) as err, min(w.day) as since
      from public.half_awards w group by w.user_id
  )
  select a.user_id, a.points, a.wins, a.days, (row_number() over (order by a.points desc, a.wins desc, a.err, a.since, a.user_id))::int
    from a join public.profiles p on p.id = a.user_id where p.show_in_hall
$$;
revoke all on function public.half_points_rows() from public, anon, authenticated;

-- The first 20 of all days, and where I am.
create or replace function public.half_points() returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); v jsonb;
begin
  begin perform public.half_settle(); exception when others then raise warning 'half_settle: %', sqlerrm; end;
  with r as materialized (select * from public.half_points_rows()),
       o as (select r.rnk, r.user_id, jsonb_build_object('rank', r.rnk, 'name', public.half_nick(r.user_id), 'stone', public.effective_stone(r.user_id),
                                                         'points', r.points, 'wins', r.wins, 'days', r.days, 'me', coalesce(r.user_id = uid, false)) as j
               from r where r.rnk <= 20 or r.user_id = uid)
  select jsonb_build_object('days', (select count(*)::int from public.half_settled), 'last', (select max(s.day) from public.half_settled s),
                            'players', (select count(*)::int from r),
                            'ranking', (select coalesce(jsonb_agg(o.j order by o.rnk) filter (where o.rnk <= 20), '[]'::jsonb) from o),
                            'me', (select o.j from o where o.user_id = uid))
    into v;
  return v;
end $$;
revoke all on function public.half_points() from public;
grant execute on function public.half_points() to anon, authenticated;

-- One day that is over: its first 20, me, and the points each got. settled = false in the minutes before the points are given.
create or replace function public.half_day_board(p_day date) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); f date := public.half_from(); v jsonb;
begin
  if not public.rate_ok(public.rate_ip_key('half_day_board'), 600, interval '1 hour') then raise exception 'rate'; end if;
  if p_day is null or f is null or p_day < f or p_day >= public.half_today() then return null; end if;
  begin perform public.half_settle(); exception when others then raise warning 'half_settle: %', sqlerrm; end;
  with r as materialized (select * from public.half_day_rows(p_day)),
       o as (select r.rnk, r.user_id, public.half_rank_row(r.user_id, r.sum_err, r.ms, r.rnk, uid) || jsonb_build_object('points', 11 - a.rank) as j
               from r left join public.half_awards a on a.day = p_day and a.user_id = r.user_id where r.rnk <= 20 or r.user_id = uid)
  select jsonb_build_object('day', p_day, 'settled', exists (select 1 from public.half_settled s where s.day = p_day), 'players', (select count(*)::int from r),
                            'ranking', (select coalesce(jsonb_agg(o.j order by o.rnk) filter (where o.rnk <= 20), '[]'::jsonb) from o),
                            'me', (select o.j from o where o.user_id = uid))
    into v;
  return v;
end $$;
revoke all on function public.half_day_board(date) from public;
grant execute on function public.half_day_board(date) to anon, authenticated;

-- Hands a settled day's places out again (after a run was voided, or a void was taken back by hand).
create or replace function public.half_reaward(p_day date) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform pg_advisory_xact_lock(hashtext('half:settle'));
  update public.half_settled s set players = (select count(*)::int from public.half_day_rows(p_day)) where s.day = p_day;
  if not found then return; end if;
  delete from public.half_awards where day = p_day;
  insert into public.half_awards (day, rank, user_id, sum_err, ms)
  select p_day, r.rnk, r.user_id, r.sum_err, r.ms from public.half_day_rows(p_day) r where r.rnk <= 10;
end $$;
revoke all on function public.half_reaward(date) from public, anon, authenticated;

create or replace function public.half_void(p_run uuid) returns void
language sql security definer set search_path = public as $$
  update public.half_runs set void = true where id = p_run;
  update public.game_results set detail = detail || '{"voided": true}'::jsonb where id = p_run and game = 'puzzle_half';
  select public.half_reaward(r.day) from public.half_runs r where r.id = p_run;
$$;
revoke all on function public.half_void(uuid) from public, anon, authenticated;

commit;

notify pgrst, 'reload schema';
