-- OX:실력과운: the ranking over all days with the record of any day, and solo ranked by accuracy plus a bonus (owner 12/28).
--   points   1st to 10th of a day get 10 to 1 points, once the day is closed. They come from ox_awards, the places as they were
--            then. ox_settle has written them since the first day (20280101004300_ox_quiz.sql), so no day has to be filled in
--            afterwards. Who passed no question gets no points, whatever the place.
--   ties     more points, then more 1st places, then more questions passed on average over the days with points (then less
--            time, as within a day), then the earlier first day.
--   void     ox_void_run() on a closed day hands that day's places out again (ox_reaward), as ox_drop() does already. The icon
--            of the 1st place stays with whoever has it.
--   solo     score = share of right answers in % + 1 for every ten questions (5 at most), 100 at most. Sorted by the exact
--            value; acc, bonus and total go to the page in hundredths of a percent, cut off and never rounded up. Who is
--            ranked at all ('solo_min') is as before.
-- A member hidden from the hall keeps the points but is not listed, as in every ranking.
-- Applied by hand BEFORE the page that asks for it is deployed. Running it twice changes nothing.
begin;
set local lock_timeout = '4s';

-- ------------------------------------------------------------------ 1. 누적 순위
create or replace function public.ox_points_rows()
returns table (user_id uuid, points integer, wins integer, days integer, rnk integer)
language sql stable security definer set search_path = public as $$
  with a as (
    select w.user_id, sum(11 - w.rank)::int as points, (count(*) filter (where w.rank = 1))::int as wins, count(*)::int as days, avg(w.score) as score, avg(w.ms) as ms, min(w.day) as since
      from public.ox_awards w group by w.user_id
  )
  select a.user_id, a.points, a.wins, a.days, (row_number() over (order by a.points desc, a.wins desc, a.score desc, a.ms, a.since, a.user_id))::int
    from a join public.profiles p on p.id = a.user_id where p.show_in_hall
$$;

-- The first 20 of all days, and where I am.
create or replace function public.ox_points() returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); v jsonb;
begin
  begin perform public.ox_settle(); exception when others then raise warning 'ox_settle: %', sqlerrm; end;
  with r as materialized (select * from public.ox_points_rows()),
       o as (select r.rnk, r.user_id, jsonb_build_object('rank', r.rnk, 'name', public.ox_nick(r.user_id), 'stone', public.effective_stone(r.user_id),
                                                         'points', r.points, 'wins', r.wins, 'days', r.days, 'me', coalesce(r.user_id = uid, false)) as j
               from r where r.rnk <= 20 or r.user_id = uid)
  select jsonb_build_object('days', (select count(*)::int from public.ox_settled), 'last', (select max(s.day) from public.ox_settled s),
                            'players', (select count(*)::int from r),
                            'ranking', (select coalesce(jsonb_agg(o.j order by o.rnk) filter (where o.rnk <= 20), '[]'::jsonb) from o),
                            'me', (select o.j from o where o.user_id = uid))
    into v;
  return v;
end $$;

-- One day that is over: its first 20, me, and the points each got. settled = false in the minutes before the points are given.
create or replace function public.ox_day_board(p_day date) returns jsonb
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); f date := public.ox_from(); v jsonb;
begin
  if not public.rate_ok(public.rate_ip_key('ox_day_board'), 600, interval '1 hour') then raise exception 'rate'; end if;
  if p_day is null or f is null or p_day < f or p_day >= public.ox_today() then return null; end if;
  begin perform public.ox_settle(); exception when others then raise warning 'ox_settle: %', sqlerrm; end;
  with r as materialized (select * from public.ox_day_rows(p_day)),
       o as (select r.rnk, r.user_id, public.ox_rank_row(r.user_id, r.score, r.ms, r.rnk, uid) || jsonb_build_object('points', 11 - a.rank) as j
               from r left join public.ox_awards a on a.day = p_day and a.user_id = r.user_id where r.rnk <= 20 or r.user_id = uid)
  select jsonb_build_object('day', p_day, 'settled', exists (select 1 from public.ox_settled s where s.day = p_day),
                            'players', (select count(*)::int from public.ox_runs x where x.day = p_day and x.n > 0 and x.void is null),   -- as the lobby counts today
                            'ranking', (select coalesce(jsonb_agg(o.j order by o.rnk) filter (where o.rnk <= 20), '[]'::jsonb) from o),
                            'me', (select o.j from o where o.user_id = uid))
    into v;
  return v;
end $$;

-- Hands a closed day's places out again (after a run was voided, or a void was taken back by hand).
create or replace function public.ox_reaward(p_day date) returns void
language plpgsql volatile security definer set search_path = public, pg_temp as $$
begin
  perform pg_advisory_xact_lock(hashtext('ox:settle'));
  update public.ox_settled s set players = (select count(*)::int from public.ox_day_rows(p_day)) where s.day = p_day;
  if not found then return; end if;
  delete from public.ox_awards where day = p_day;
  insert into public.ox_awards (day, rank, user_id, score, ms)
  select p_day, r.rnk, r.user_id, r.score, r.ms from public.ox_day_rows(p_day) r where r.rnk <= 10 and r.score > 0;
end $$;

create or replace function public.ox_void_run(p_run uuid) returns void language sql volatile security definer set search_path = public as $$
  update public.ox_runs set void = 'operator', finished_at = coalesce(finished_at, public.ox_now()) where id = p_run;
  update public.game_results set detail = detail || '{"voided": true}'::jsonb where id = p_run and game = 'ox_quiz';
  select public.ox_reaward(r.day) from public.ox_runs r where r.id = p_run;
$$;

-- ------------------------------------------------------------------ 2. 솔로
-- 37 questions → 3 (%).
create or replace function public.ox_solo_bonus(p_n integer) returns integer language sql immutable as $$ select least(5, greatest(0, p_n) / 10) $$;
-- What solo is sorted by, in %. Ten decimals: enough to tell any two shares apart, and the same share is the same number however
-- many questions it comes from.
create or replace function public.ox_solo_total(p_hits integer, p_n integer) returns numeric language sql immutable set search_path = public as $$
  select case when p_n > 0 then least(100, round(p_hits * 100::numeric / p_n, 10) + public.ox_solo_bonus(p_n)) end
$$;

drop function if exists public.ox_solo_rows();   -- it returns two more columns now; only ox_solo_state and ox_solo_board read it
create function public.ox_solo_rows()
returns table(user_id uuid, n integer, hits integer, acc integer, bonus integer, total integer, ms bigint, rnk integer)
language sql stable security definer set search_path = public as $$
  select s.user_id, s.n, s.hits, public.ox_acc(s.hits, s.n), public.ox_solo_bonus(s.n) * 100, floor(t.total * 100)::int, s.ms, (row_number() over (order by t.total desc, s.n desc, s.ms, s.at, s.user_id))::int
    from public.ox_solo s join public.profiles p on p.id = s.user_id cross join lateral (select public.ox_solo_total(s.hits, s.n) as total) t
   where s.n >= greatest(1, public.ox_cfg('solo_min', 50)) and not s.void and p.show_in_hall
$$;
create or replace function public.ox_solo_state(s public.ox_solo) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('n', s.n, 'hits', s.hits, 'acc', public.ox_acc(s.hits, s.n), 'bonus', public.ox_solo_bonus(s.n) * 100, 'total', floor(public.ox_solo_total(s.hits, s.n) * 100)::int,
    'min', public.ox_cfg('solo_min', 50)::int, 'need', greatest(0, public.ox_cfg('solo_min', 50)::int - s.n),
    'rank', (select r.rnk from public.ox_solo_rows() r where r.user_id = s.user_id), 'players', (select count(*)::int from public.ox_solo_rows()),
    'left', (select count(*)::int from public.ox_questions q where q.pool = 'solo' and not q.off and not exists (select 1 from public.ox_solo_answers a where a.user_id = s.user_id and a.question_id = q.id)))
$$;
create or replace function public.ox_solo_board() returns jsonb
language sql volatile security definer set search_path = public as $$
  with r as materialized (select * from public.ox_solo_rows())
  select jsonb_build_object('open', public.ox_solo_is_open(), 'min', public.ox_cfg('solo_min', 50)::int, 'players', (select count(*)::int from r),
    'ranking', (select coalesce(jsonb_agg(jsonb_build_object('rank', r.rnk, 'name', public.ox_nick(r.user_id), 'stone', public.effective_stone(r.user_id), 'acc', r.acc, 'bonus', r.bonus, 'total', r.total, 'n', r.n,
                                                             'me', coalesce(r.user_id = auth.uid(), false)) order by r.rnk), '[]'::jsonb) from r where r.rnk <= 20),
    'me', (select public.ox_solo_state(s) from public.ox_solo s where s.user_id = auth.uid()))
$$;

-- ------------------------------------------------------------------ 3. who may call what
revoke all on function public.ox_points_rows(), public.ox_points(), public.ox_day_board(date), public.ox_reaward(date), public.ox_void_run(uuid),
  public.ox_solo_bonus(integer), public.ox_solo_total(integer, integer), public.ox_solo_rows(), public.ox_solo_state(public.ox_solo), public.ox_solo_board() from public, anon, authenticated;
grant execute on function public.ox_points(), public.ox_day_board(date), public.ox_solo_board() to anon, authenticated;

commit;

notify pgrst, 'reload schema';
