-- 오늘의 주차장 (parking): from 12/22 KST the daily 30 lots deal only hard boards, chosen by their fewest moves (the
-- board's min_moves), not by the pool's level label.
--
--   * The 27 normal slots (1 point) deal an unused board of 20–29 fewest moves. Boards labelled 'hell' with 26–29
--     moves now serve here too.
--   * The 3 hidden slots (「히든 스테이지 : 헬모드」, 3 points, pk-hell) deal an unused board of 30 or more.
--   * Boards of 19 or fewer are no longer dealt as lots (they are kept for 솔로 챌린지).
--   * An empty range never stops the game:
--       hidden: no unused 30+ board left → the hardest unused board of 20+ (so 29, then 28, …);
--       then the least used 30+ board is dealt again; then the least used 20+ board.
--       normal: no unused 20–29 board left → the least used 20–29 board is dealt again; then the least used 20+.
--     A normal slot never takes a 30+ board (they are scarce: about 3 a day for the hidden stages).
--   * Lots already made keep their boards; nothing in parking_lots changes. The level column of parking_boards is no
--     longer read by the deal (scripts/parking/pool.ts still writes it).
--   * parking_pool_status() reports by range: 'lot 20–29' (27 a day), 'hidden 30+' (3 a day) and 'below 20' (not dealt).
--
-- Run by hand on supabase-db (one transaction). Each function is replaced only if its live definition is the one this
-- file was written against (it stops with an error otherwise), and is left alone if this file already ran: running it
-- twice changes nothing.
-- Rollback: re-create parking_deal(text) and parking_pool_status() from 20271228100000_parking.sql, drop index
-- parking_boards_free_moves.

begin;
set local lock_timeout = '4s';

create index if not exists parking_boards_free_moves on public.parking_boards (min_moves) where used_at is null;

do $$
declare def text;
begin
  def := pg_get_functiondef('public.parking_deal(text)'::regprocedure);
  if position('-- parking 20plus' in def) = 0 then
    if position('where used_at is null and level = p_level order by random() limit 1 for update skip locked' in def) = 0
       or position('where level = ''hard'' order by min_moves desc, uses, random() limit 1' in def) = 0 then
      raise exception 'parking 20plus: parking_deal has changed since 20271228100000_parking.sql: %', def;
    end if;
    execute $fn$
create or replace function public.parking_deal(p_level text) returns public.parking_boards
 language plpgsql security definer set search_path = public, pg_temp
as $body$
-- parking 20plus: hidden ('hell') = 30+ fewest moves, normal ('hard') = 20–29, by min_moves (the level label is not read)
declare b public.parking_boards; lo int := case p_level when 'hell' then 30 else 20 end; hi int := case p_level when 'hell' then 99 else 29 end;
begin
  select * into b from public.parking_boards
   where used_at is null and min_moves between lo and hi order by random() limit 1 for update skip locked;
  if b.id is null and p_level = 'hell' then   -- no 30+ left: the hardest board left
    select * into b from public.parking_boards
     where used_at is null and min_moves >= 20 order by min_moves desc, random() limit 1 for update skip locked;
  end if;
  if b.id is null then                        -- nothing unused: deal the least used board of the range again
    select * into b from public.parking_boards where min_moves between lo and hi order by uses, used_at, random() limit 1;
  end if;
  if b.id is null then
    select * into b from public.parking_boards where min_moves >= 20 order by uses, min_moves desc, random() limit 1;
  end if;
  if b.id is null then raise exception 'pool_empty'; end if;
  update public.parking_boards set used_at = coalesce(used_at, now()), uses = uses + 1 where id = b.id;
  return b;
end $body$;
$fn$;
  end if;

  def := pg_get_functiondef('public.parking_pool_status()'::regprocedure);
  if position('-- parking 20plus' in def) = 0 then
    if position('case b.level when ''hard'' then 27 else 3 end' in def) = 0 then
      raise exception 'parking 20plus: parking_pool_status has changed since 20271228100000_parking.sql: %', def;
    end if;
    execute $fn$
create or replace function public.parking_pool_status()
returns table(level text, unused integer, used integer, min_moves text, days_left integer)
 language sql stable security definer set search_path = public
as $body$
  -- parking 20plus: by fewest moves, as parking_deal deals them (days_left at 27 normal + 3 hidden lots a day)
  with g as (
    select case when b.min_moves >= 30 then 'hidden 30+' when b.min_moves >= 20 then 'lot 20–29' else 'below 20' end as grp,
           b.min_moves, b.used_at
      from public.parking_boards b)
  select g.grp, (count(*) filter (where g.used_at is null))::int, (count(*) filter (where g.used_at is not null))::int,
         min(g.min_moves) || '–' || max(g.min_moves),
         case g.grp when 'lot 20–29' then ((count(*) filter (where g.used_at is null)) / 27)::int
                    when 'hidden 30+' then ((count(*) filter (where g.used_at is null)) / 3)::int end
    from g group by g.grp
   order by array_position(array['lot 20–29', 'hidden 30+', 'below 20'], g.grp);
$body$;
$fn$;
  end if;
end $$;

-- create or replace keeps the grants; restate that clients can call neither.
revoke all on function public.parking_deal(text), public.parking_pool_status() from public, anon, authenticated;

commit;
