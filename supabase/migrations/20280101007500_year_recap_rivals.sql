-- 나의 퍼즐 결산, the part worth bragging about: whom I beat most, who beat me most, where I stand, my longest day.
-- Page side: src/lib/yearRecap.ts, src/components/yearRecap/*. Adds to 20280101001800_year_recap.sql, whose doors, window
-- and kept rows stay as they are.
--
--  * year_recap_more(user) answers only about that member's own games. It is internal: year_recap() is still the one door.
--  * Opponents: friend rooms only (never matched strangers, detail.open), not voided, members only. A win over somebody is
--    my win with them in the room; a loss to them is their win with me in the room, so rooms of three and more count
--    right. A game both of us won (survivors of the same round) counts for neither.
--  * An opponent is a nickname and nothing else: no id, and no name at all for a member who left the public boards
--    (show_in_hall = false); the card then says "a friend".
--  * Standing: how many games I played against everybody else, overall and in each game. The counts are kept in
--    year_recap_ranks and counted again after an hour, by whoever asks first. The answer has a percent, and a place only
--    inside the first hundred; never how many members there are.
--
-- Apply by hand on the live DB (before the frontend; the old page ignores the new keys):
--   docker exec -i supabase-db psql -U postgres -d postgres -v ON_ERROR_STOP=1 < supabase/migrations/20280101007500_year_recap_rivals.sql
-- Undo: run year_recap_for() of 20280101001800 again, then
--   drop function public.year_recap_more(uuid, timestamptz); drop function public.year_recap_ranks_refresh(timestamptz); drop table public.year_recap_ranks;

create table if not exists public.year_recap_ranks (
  game text not null,          -- '' = every game together
  plays integer not null,
  members integer not null,    -- members with at least this many
  at timestamptz not null,
  primary key (game, plays)
);
alter table public.year_recap_ranks enable row level security;
revoke all on public.year_recap_ranks from public, anon, authenticated;

create or replace function public.year_recap_ranks_refresh(p_at timestamptz)
returns void language plpgsql volatile security definer set search_path to 'public', 'pg_temp' as $$
declare w record; v_at timestamptz;
begin
  select max(r.at) into v_at from public.year_recap_ranks r;
  if v_at > p_at - interval '1 hour' then return; end if;
  if not pg_try_advisory_xact_lock(hashtext('year_recap_ranks')) then return; end if; -- somebody is counting
  select * into w from public.year_recap_window();
  delete from public.year_recap_ranks;
  insert into public.year_recap_ranks (game, plays, members, at)
  with g as (
    select x.user_id, coalesce(x.game, '') as game, count(*)::int as n from public.game_results x
     where x.played_at >= w.year_from and x.played_at < w.year_to and not (x.detail ? 'voided')
     group by grouping sets ((x.user_id, x.game), (x.user_id))
  ), c as (select g.game, g.n, count(*) as m from g group by g.game, g.n)
  select c.game, c.n, (sum(c.m) over (partition by c.game order by c.n desc))::int, p_at from c;
end $$;
revoke all on function public.year_recap_ranks_refresh(timestamptz) from public, anon, authenticated;

create or replace function public.year_recap_more(p_user uuid, p_at timestamptz)
returns jsonb language plpgsql volatile security definer set search_path to 'public', 'pg_temp' as $$
declare
  w record;
  v_people jsonb;
  v_day jsonb;
  v_night integer;
  v_streak integer;
  v_rank jsonb;
begin
  select * into w from public.year_recap_window();

  with won as (
    select g.id, g.game, g.played_at, o.v as other from public.game_results g
      cross join lateral jsonb_array_elements_text(case when jsonb_typeof(g.detail -> 'vs') = 'array' then g.detail -> 'vs' else '[]'::jsonb end) o(v)
     where g.user_id = p_user and g.mode = 'friend' and g.result = 'win' and g.played_at >= w.year_from and g.played_at < w.year_to
       and not (g.detail ? 'voided') and (g.detail -> 'open') is distinct from 'true'::jsonb and o.v <> p_user::text
  ), lost as (
    select g.id, g.game, g.played_at, g.user_id::text as other from public.game_results g
     where g.detail @> jsonb_build_object('vs', jsonb_build_array(p_user::text)) and g.user_id <> p_user and g.mode = 'friend' and g.result = 'win'
       and g.played_at >= w.year_from and g.played_at < w.year_to
       and not (g.detail ? 'voided') and (g.detail -> 'open') is distinct from 'true'::jsonb
  ), both_won as (
    select a.id as mine, b.id as theirs, a.other from won a join lost b
        on b.other = a.other and b.game = a.game and b.played_at between a.played_at - interval '10 seconds' and a.played_at + interval '10 seconds'
  ), e as (
    select a.other, a.game, 1 as w, 0 as l from won a where not exists (select 1 from both_won x where x.mine = a.id and x.other = a.other)
    union all
    select b.other, b.game, 0, 1 from lost b where not exists (select 1 from both_won x where x.theirs = b.id and x.other = b.other)
  ), t as (
    select e.other, sum(e.w)::int as w, sum(e.l)::int as l from e group by e.other
  ), named as (
    select t.*, p.id is not null as here, case when p.show_in_hall then nullif(btrim(p.nickname), '') end as name
      from t join public.profiles p on p.id::text = t.other
  ), picked as (
    (select 'beat' as k, n.* from named n where n.w >= 3 and n.w > n.l order by n.w desc, n.l, n.other limit 1)
    union all
    (select 'lost', n.* from named n where n.l >= 3 and n.l > n.w order by n.l desc, n.w, n.other limit 1)
    union all
    (select 'even', n.* from named n where n.w = n.l and n.w >= 3 order by n.w desc, n.other limit 1)
  )
  select jsonb_object_agg(p.k, jsonb_strip_nulls(jsonb_build_object('name', p.name, 'w', p.w, 'l', p.l,
           'game', (select e.game from e where e.other = p.other group by e.game
                     order by sum(case p.k when 'beat' then e.w when 'lost' then e.l else 1 end) desc, count(*) desc, e.game limit 1),
           'n', (select sum(case p.k when 'beat' then e.w when 'lost' then e.l else 1 end)::int from e where e.other = p.other group by e.game order by 1 desc limit 1))))
    into v_people from picked p;

  -- The day with the most games, and the games played after midnight (0 to 5 in Korea).
  select jsonb_build_object('on', to_char(d.day, 'YYYY-MM-DD'), 'plays', d.n) into v_day from (
    select (g.played_at at time zone 'Asia/Seoul')::date as day, count(*)::int as n from public.game_results g
     where g.user_id = p_user and g.played_at >= w.year_from and g.played_at < w.year_to and not (g.detail ? 'voided') group by 1) d
   order by d.n desc, d.day desc limit 1;
  select count(*)::int into v_night from public.game_results g
   where g.user_id = p_user and g.played_at >= w.year_from and g.played_at < w.year_to and not (g.detail ? 'voided')
     and extract(hour from g.played_at at time zone 'Asia/Seoul') < 5;

  -- The longest run of wins against somebody, the AI included.
  with r as (
    select g.result, row_number() over (order by g.played_at, g.id) - row_number() over (partition by g.result order by g.played_at, g.id) as run
      from public.game_results g
     where g.user_id = p_user and g.mode <> 'solo' and g.played_at >= w.year_from and g.played_at < w.year_to and not (g.detail ? 'voided')
  )
  select max(x.n) into v_streak from (select count(*)::int as n from r where r.result = 'win' group by r.run) x;

  -- Where I stand by games played: the game (or everything together, '') in which that is highest.
  perform public.year_recap_ranks_refresh(p_at);
  with mine as (
    select coalesce(g.game, '') as game, count(*)::int as n from public.game_results g
     where g.user_id = p_user and g.played_at >= w.year_from and g.played_at < w.year_to and not (g.detail ? 'voided')
     group by grouping sets ((g.game), ())
  ), s as (
    select m.game, m.n, coalesce((select r.members from public.year_recap_ranks r where r.game = m.game and r.plays > m.n order by r.plays limit 1), 0) + 1 as place,
           (select max(r.members) from public.year_recap_ranks r where r.game = m.game) as total
      from mine m where m.n >= 10
  )
  select jsonb_strip_nulls(jsonb_build_object('game', nullif(s.game, ''), 'plays', s.n, 'pct', greatest(1, ceil(100.0 * s.place / s.total))::int,
                                              'place', case when s.place <= 100 then s.place end)) into v_rank
    from s where s.total >= 100 and s.place <= s.total * 0.3
   order by greatest(1, ceil(100.0 * s.place / s.total)), s.place, s.n desc limit 1;

  return jsonb_strip_nulls(jsonb_build_object('people', v_people, 'day', v_day, 'night', nullif(v_night, 0), 'streak', v_streak, 'rank', v_rank));
end $$;
revoke all on function public.year_recap_more(uuid, timestamptz) from public, anon, authenticated;

-- As in 20280101001800; the counted numbers now carry year_recap_more() with them.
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
    v := public.year_recap_build(p_user) || public.year_recap_more(p_user, p_at);
    insert into public.year_recap_cache as k (user_id, data, at) values (p_user, v, p_at)
      on conflict (user_id) do update set data = excluded.data, at = excluded.at;
  end if;
  return jsonb_build_object('status', 'open') || v;
end; $$;
revoke all on function public.year_recap_for(uuid, timestamptz, boolean) from public, anon, authenticated;

notify pgrst, 'reload schema';
