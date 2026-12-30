-- 누적 종합 랭킹 (owner 12/30): every 피스 and 블랙피스 earned since week 1 on one board, a 블랙피스 counting 1.5.
-- Earned, not held: spending never lowers it. Adding up every week takes a quarter of a second, so the sums are kept in a
-- table and made again every ten minutes; the home (home_board's `total`: the top three) and 기록실 read only that table.

create table if not exists public.piece_totals (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  pieces integer not null default 0 check (pieces >= 0),
  black_pieces integer not null default 0 check (black_pieces >= 0),
  score numeric(12,1) generated always as (pieces + black_pieces * 1.5) stored,
  last_win timestamptz
);
create index if not exists piece_totals_score on public.piece_totals (score desc, last_win, user_id);
alter table public.piece_totals enable row level security;
revoke all on table public.piece_totals from public, anon, authenticated;

create or replace function public.piece_totals_refresh() returns integer
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare n integer;
begin
  lock table public.piece_totals in share row exclusive mode; -- readers go on with the last sums
  create temp table piece_totals_next on commit drop as
    select user_id, coalesce(a.total, 0)::int as pieces, coalesce(b.total, 0)::int as black_pieces, greatest(a.last_win, b.last_win) as last_win
      from public.piece_alltime_rows() a full join public.black_piece_alltime_rows() b using (user_id)
      join public.profiles p on p.id = user_id
     where coalesce(a.total, 0) + coalesce(b.total, 0) > 0;
  delete from public.piece_totals t where not exists (select 1 from piece_totals_next x where x.user_id = t.user_id);
  insert into public.piece_totals (user_id, pieces, black_pieces, last_win) select x.user_id, x.pieces, x.black_pieces, x.last_win from piece_totals_next x
  on conflict (user_id) do update set pieces = excluded.pieces, black_pieces = excluded.black_pieces, last_win = excluded.last_win
   where (piece_totals.pieces, piece_totals.black_pieces, piece_totals.last_win) is distinct from (excluded.pieces, excluded.black_pieces, excluded.last_win);
  get diagnostics n = row_count;
  drop table piece_totals_next;
  return n;
end $$;
revoke all on function public.piece_totals_refresh() from public, anon, authenticated;

-- The top p_limit, and my own row when I am further down. Same score: whoever got there first.
create or replace function public.total_piece_ranking(p_limit integer default 50)
returns table(rank integer, nickname text, pieces integer, black_pieces integer, score numeric, is_me boolean)
language sql stable security definer set search_path = public, pg_temp as $$
  with ranked as (
    select t.*, coalesce(nullif(p.nickname, ''), 'Player') as name,
           row_number() over (order by t.score desc, t.last_win, t.user_id)::int as rn
      from public.piece_totals t join public.profiles p on p.id = t.user_id
     where p.show_in_hall
  )
  select r.rn, r.name, r.pieces, r.black_pieces, r.score, coalesce(r.user_id = auth.uid(), false)
    from ranked r
   where r.rn <= least(greatest(coalesce(p_limit, 50), 1), 100) or r.user_id = auth.uid()
   order by r.rn;
$$;
revoke all on function public.total_piece_ranking(integer) from public;
grant execute on function public.total_piece_ranking(integer) to anon, authenticated;

-- home_board() as it was, with `total` added.
CREATE OR REPLACE FUNCTION public.home_board()
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
declare uid uuid := auth.uid(); today date := public.kst_today(); since timestamptz := public.kst_today()::timestamp at time zone 'Asia/Seoul';
        s public.rw_seasons; v_ice boolean := false; ice_day date; cube_day date; v_me jsonb;
begin
  select * into s from public.rw_seasons x where x.finalized_at is null and x.starts_at <= now() and x.ends_at > now() order by x.starts_at desc limit 1;
  ice_day := public.ice_today();
  v_ice := public.ice_from() is not null and ice_day >= public.ice_from() and public.ice_ready();
  if uid is not null then
    cube_day := public.cube_today();
    v_me := jsonb_build_object(
      -- a run that is hidden from the boards (flag, void) is no clear here either
      'cube', case when cube_day is not null then jsonb_build_object(
                'ms', (select min(r.ms) from public.cube_runs r where r.user_id = uid and r.day = cube_day and r.ended = 'solved' and r.flag is null and not r.void),
                'left', public.cube_left(uid, cube_day)) end,
      'prop', (select case when r.finished_at is null then 'running' else r.result end from public.prop_runs r where r.user_id = uid and r.day = today),
      'parking', (select count(distinct r.lot_id)::int from public.parking_runs r
                   where r.user_id = uid and r.finished_at >= since and r.result = 'clear' and r.flag is null),
      'ice', (select count(*)::int from public.ice_runs r join public.ice_maps m on m.id = r.map_id
               where r.user_id = uid and m.day = ice_day and r.score is not null and r.flag is null),
      'iceMaps', 33,
      'oxMe', (select jsonb_build_object('score', r.score, 'over', r.finished_at is not null, 'void', r.void is not null)
                 from public.ox_runs r where r.user_id = uid and r.day = public.ox_today()),
      'halfMe', (select jsonb_build_object('n', r.n, 'acc', case when r.finished_at is not null then public.half_acc(r.sum_err) end)
                   from public.half_runs r where r.user_id = uid and r.day = public.half_today()),
      'fog', (select count(*)::int from public.fog_runs r
               where r.user_id = uid and r.mode = 'map' and r.finished_at >= since and r.result = 'clear' and r.flag is null),
      'region', case when s.id is not null then (select count(distinct l.idx)::int from public.rw_log l
               where l.season = s.id and l.user_id = uid and l.at >= since) end);
  end if;
  return jsonb_build_object(
    'day', today,
    'chart', (select coalesce(jsonb_agg(c.game order by c.rank), '[]'::jsonb) from public.home_chart c),
    'region', case when s.id is not null then jsonb_build_object('ends', s.ends_at) end,
    'ice', v_ice,
    'oxOpen', coalesce(public.ox_today() >= public.ox_from(), false) and public.ox_ready(),
    'halfOpen', coalesce(public.half_today() >= public.half_from(), false) and public.half_ready(),
    'tops', (select coalesce(jsonb_object_agg(c.game, jsonb_build_object(
                'name', coalesce(nullif(p.nickname, ''), 'Player'), 'stone', public.effective_stone(k.user_id))), '{}'::jsonb)
               from public.home_chart c join public.game_crowns k on k.game = c.game join public.profiles p on p.id = k.user_id
              where c.rank <= 20),
    -- 누적 종합 랭킹's top three, for the small podium beside the title
    'total', (select coalesce(jsonb_agg(jsonb_build_object('name', coalesce(nullif(x.nickname, ''), 'Player'), 'stone', public.effective_stone(x.user_id))
                order by x.score desc, x.last_win, x.user_id), '[]'::jsonb)
               from (select t.user_id, t.score, t.last_win, p.nickname from public.piece_totals t join public.profiles p on p.id = t.user_id
                      where p.show_in_hall order by t.score desc, t.last_win, t.user_id limit 3) x),
    'me', v_me);
end $function$;

select public.piece_totals_refresh();
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('piece-totals', '*/10 * * * *', 'select public.piece_totals_refresh()');
  end if;
end $$;
notify pgrst, 'reload schema';
