-- 퍼즐의 탑 pays one 퍼즐피스 for every fifth floor (owner 12/31: 「퍼즐의탑은 5층단위로 1개씩지급」): floors 5, 10, … 100, each once,
-- up to five a day like the other puzzles. Past floors are counted by the same rule.
-- And 「소급가능한건 다 소급해서 넣어줘봐」: every past clear the games' own tables know and game_results does not.

/** 퍼즐의 탑: a new best floor that is a multiple of five. */
create or replace function public.piece_on_tower()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if new.best % 5 = 0 then perform public.piece_give(new.user_id, 'puz:puzzle_tower'); end if;
  return null;
exception when others then
  raise warning 'piece_on_tower: %', sqlerrm;
  return null;
end $$;
revoke all on function public.piece_on_tower() from public, anon, authenticated;

delete from public.puzzle_pieces z where z.game = 'puzzle_tower';
insert into public.puzzle_pieces (user_id, day, game, nth, created_at, seen_at)
select f.user_id, f.day, 'puzzle_tower', f.nth, f.at, now()
  from (select w.user_id, w.at, (w.at at time zone 'Asia/Seoul')::date as day,
               row_number() over (partition by w.user_id, (w.at at time zone 'Asia/Seoul')::date order by w.at) as nth
          from (select a.user_id, a.floor, min(a.finished_at) as at from public.tower_attempts a
                 where a.result = 'clear' and a.finished_at is not null and coalesce(a.flag, '') = '' and a.floor % 5 = 0
                 group by a.user_id, a.floor) w) f
 where f.nth <= public.piece_grant_cap('puz:puzzle_tower') and exists (select 1 from auth.users u where u.id = f.user_id)
on conflict do nothing;

/** 주차장 solo lots keep their clears in their own table: the first clear of a lot pays like a map. */
create or replace function public.piece_on_parking_solo()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if not exists (select 1 from public.parking_solo_runs r where r.user_id = new.user_id and r.no = new.no and r.result = 'clear' and r.flag is null and r.id <> new.id) then
    perform public.piece_give(new.user_id, 'puz:parking');
  end if;
  return null;
exception when others then
  raise warning 'piece_on_parking_solo: %', sqlerrm;
  return null;
end $$;
revoke all on function public.piece_on_parking_solo() from public, anon, authenticated;
drop trigger if exists piece_on_parking_solo on public.parking_solo_runs;
create trigger piece_on_parking_solo after update of result on public.parking_solo_runs for each row
  when (new.result = 'clear' and old.result is distinct from 'clear' and new.flag is null) execute function public.piece_on_parking_solo();

-- Clears that never reached game_results (a closed tab, a lost request, solo lots), up to the same five a day.
with src as (
  select user_id, game, finished_at as at from public.logic_runs where result = 'clear' and flag is null
  union all select user_id, 'slitherlink', finished_at from public.slither_runs where result = 'clear' and flag is null
  union all select user_id, case game when 'snug' then 'puzzle_snug' else game end, finished_at from public.rw_runs where result = 'clear' and flag is null
  union all select user_id, 'puzzle_snug', finished_at from public.snug_runs where result = 'clear' and flag is null
  union all select user_id, 'parking', finished_at from public.parking_runs where result = 'clear' and flag is null
  union all select user_id, 'parking', min(finished_at) from public.parking_solo_runs where result = 'clear' and flag is null group by user_id, no
), ranked as (
  select s.user_id, s.game, s.at, (s.at at time zone 'Asia/Seoul')::date as day,
         row_number() over (partition by s.user_id, s.game, (s.at at time zone 'Asia/Seoul')::date order by s.at) as nth
    from src s where s.user_id is not null and s.at is not null
)
insert into public.puzzle_pieces (user_id, day, game, nth, created_at, seen_at)
select r.user_id, r.day, r.game, r.nth, r.at, now() from ranked r
 where r.nth <= public.piece_grant_cap('puz:' || r.game) and exists (select 1 from auth.users u where u.id = r.user_id)
on conflict do nothing;

-- 피스 of games that paid none before 12/30 (러시안룰렛·인디언·투사이드 포커 어려움, 힛 앤 스테이, 4인 3목): in 종합 only, as
-- finished weeks of the race never change. One row = one day's wins under today's daily cap.
create table if not exists public.piece_backfill (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  game text not null,
  amount integer not null check (amount > 0),
  last_win timestamptz not null,
  primary key (user_id, day, game)
);
alter table public.piece_backfill enable row level security;
revoke all on table public.piece_backfill from public, anon, authenticated;
insert into public.piece_backfill (user_id, day, game, amount, last_win)
select r.user_id, (r.played_at at time zone 'Asia/Seoul')::date, r.game, least(count(*), public.piece_grant_cap('win:' || r.game))::int, max(r.played_at)
  from public.game_results r
 where r.mode = 'ai' and r.result = 'win' and r.played_at < timestamptz '2026-12-30 00:00:00+09' and not (r.detail ? 'voided')
   and public.piece_win_source(r.game, r.mode, r.result, r.detail) like 'win:%' and exists (select 1 from auth.users u where u.id = r.user_id)
 group by 1, 2, 3
on conflict do nothing;

create or replace function public.piece_totals_refresh() returns integer
language plpgsql volatile security definer set search_path = public, pg_temp as $$
declare n integer;
begin
  lock table public.piece_totals in share row exclusive mode; -- readers go on with the last sums
  create temp table piece_totals_next on commit drop as
    select s.user_id, sum(s.a)::int as pieces, sum(s.z)::int as puzzle_pieces, sum(s.b)::int as black_pieces, max(s.last_win) as last_win
      from (select a.user_id, a.total as a, 0 as z, 0 as b, a.last_win from public.piece_alltime_rows() a
            union all select f.user_id, sum(f.amount), 0, 0, max(f.last_win) from public.piece_backfill f group by f.user_id
            union all select z.user_id, 0, z.pieces, 0, z.last_win from public.puzzle_piece_rows() z
            union all select b.user_id, 0, 0, b.total, b.last_win from public.black_piece_alltime_rows() b) s
      join public.profiles p on p.id = s.user_id
     group by s.user_id having sum(s.a) + sum(s.z) + sum(s.b) > 0;
  delete from public.piece_totals t where not exists (select 1 from piece_totals_next x where x.user_id = t.user_id);
  insert into public.piece_totals (user_id, pieces, puzzle_pieces, black_pieces, last_win) select x.user_id, x.pieces, x.puzzle_pieces, x.black_pieces, x.last_win from piece_totals_next x
  on conflict (user_id) do update set pieces = excluded.pieces, puzzle_pieces = excluded.puzzle_pieces, black_pieces = excluded.black_pieces, last_win = excluded.last_win
   where (piece_totals.pieces, piece_totals.puzzle_pieces, piece_totals.black_pieces, piece_totals.last_win) is distinct from (excluded.pieces, excluded.puzzle_pieces, excluded.black_pieces, excluded.last_win);
  get diagnostics n = row_count;
  drop table piece_totals_next;
  return n;
end $$;
revoke all on function public.piece_totals_refresh() from public, anon, authenticated;

select public.piece_totals_refresh();
