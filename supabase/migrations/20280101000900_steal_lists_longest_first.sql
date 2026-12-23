-- 맵 뺏기 lists: the 30 slowest records first, and only maps the player can still challenge.
--
--   logic_boards_list, slither_challenges_list, fog_maps_list, snug_maps_list('steal')
--       order: the holder's record, longest first (then the older map, then the id); at most 30 rows, whatever p_limit asks.
--       signed in: my own maps and the ones I already tried are left out before the limit, by the same test the *_start_beat
--       functions use, so the list stays full while maps remain and never offers a map the server would refuse.
--       signed out: the 30 longest.
--       One map by id (p_board, p_map) is as before: any published map, mine and tried ones too.
--   my_maps_list(game, 'mine' | 'tried', limit)
--       new: my own maps, and the maps I tried and do not hold, the latest run first. The lists above no longer show them.
--
-- Names, arguments and returned columns of the four lists are unchanged, so a page still open on the old code keeps working.
-- No data is changed. Rollback: re-run the function from its own file (logic: 20270109000000, slither: 20261228000002,
-- fog: 20271226100000, snug: 20280101000200), then drop my_maps_list and the four indexes.

create index if not exists logic_boards_longest on public.logic_boards (game, holder_ms desc, published_at, id) where published_at is not null;
create index if not exists slither_challenges_longest on public.slither_challenges (holder_ms desc, published_at, id) where published_at is not null;
create index if not exists fog_maps_longest on public.fog_maps (holder_ms desc, published_at, id) where published_at is not null;
create index if not exists slither_runs_user on public.slither_runs (user_id, started_at desc); -- my_maps_list

create or replace function public.logic_boards_list(p_game text, p_limit integer default 40, p_board text default null)
returns table (id text, holder text, holder_ms integer, first_name text, attempts integer, takeovers integer, published_at timestamptz, tried boolean, mine boolean)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare uid uuid := auth.uid();
begin
  if p_board is not null then
    return query
      select c.id, coalesce(nullif(h.nickname, ''), 'Player'), c.holder_ms, coalesce(nullif(f.nickname, ''), 'Player'), c.attempts, c.takeovers, c.published_at,
             uid is not null and exists (select 1 from public.logic_runs r where r.board_id = c.id and r.user_id = uid),
             coalesce(uid is not null and c.holder = uid, false)
        from public.logic_boards c
        left join public.profiles h on h.id = c.holder
        left join public.profiles f on f.id = c.first_user
       where c.id = p_board and c.game = p_game and c.published_at is not null;
    return;
  end if;
  return query
    with top as materialized (
      select c.* from public.logic_boards c
       where c.game = p_game and c.published_at is not null
         -- logic_start_beat refuses my own map, and any board of this game with a seed I have played
         and (uid is null or (c.holder is distinct from uid
              and not exists (select 1 from public.logic_boards x join public.logic_runs r on r.board_id = x.id and r.user_id = uid
                               where x.game = c.game and x.seed = c.seed)))
       order by c.holder_ms desc, c.published_at, c.id
       limit least(greatest(coalesce(p_limit, 30), 1), 30)
    )
    select c.id, coalesce(nullif(h.nickname, ''), 'Player'), c.holder_ms, coalesce(nullif(f.nickname, ''), 'Player'), c.attempts, c.takeovers, c.published_at, false, false
      from top c
      left join public.profiles h on h.id = c.holder
      left join public.profiles f on f.id = c.first_user
     order by c.holder_ms desc, c.published_at, c.id;
end $$;

create or replace function public.slither_challenges_list(p_limit integer default 30)
returns table (id text, holder text, holder_ms integer, first_name text, attempts integer, takeovers integer, published_at timestamptz, tried boolean)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare uid uuid := auth.uid();
begin
  return query
    with top as materialized (
      select c.* from public.slither_challenges c
       where c.published_at is not null
         and (uid is null or (c.holder is distinct from uid
              and not exists (select 1 from public.slither_runs r where r.challenge_id = c.id and r.user_id = uid)))
       order by c.holder_ms desc, c.published_at, c.id
       limit least(greatest(coalesce(p_limit, 30), 1), 30)
    )
    select c.id, coalesce(nullif(h.nickname, ''), 'Player'), c.holder_ms, coalesce(nullif(f.nickname, ''), 'Player'), c.attempts, c.takeovers, c.published_at, false
      from top c
      left join public.profiles h on h.id = c.holder
      left join public.profiles f on f.id = c.first_user
     order by c.holder_ms desc, c.published_at, c.id;
end $$;

create or replace function public.fog_maps_list(p_limit integer default 40, p_map text default null)
returns table (id text, holder text, holder_ms integer, first_name text, attempts integer, takeovers integer, published_at timestamptz, tried boolean, mine boolean)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare uid uuid := auth.uid();
begin
  if p_map is not null then
    return query
      select c.id, public.fog_nick(c.holder), c.holder_ms, public.fog_nick(c.first_user), c.attempts, c.takeovers, c.published_at,
             uid is not null and exists (select 1 from public.fog_runs r where r.map_id = c.id and r.user_id = uid),
             coalesce(uid is not null and c.holder = uid, false)
        from public.fog_maps c where c.id = p_map and c.published_at is not null;
    return;
  end if;
  return query
    with top as materialized (
      select c.* from public.fog_maps c
       where c.published_at is not null
         -- fog_map_beat refuses my own map, and any map on a board I have played as a map
         and (uid is null or (c.holder is distinct from uid
              and not exists (select 1 from public.fog_runs r where r.user_id = uid and r.board_id = c.board_id and (r.map_id = c.id or r.mode = 'map'))))
       order by c.holder_ms desc, c.published_at, c.id
       limit least(greatest(coalesce(p_limit, 30), 1), 30)
    )
    select c.id, public.fog_nick(c.holder), c.holder_ms, public.fog_nick(c.first_user), c.attempts, c.takeovers, c.published_at, false, false
      from top c order by c.holder_ms desc, c.published_at, c.id;
end $$;

-- 'steal' alone changes: longest record first, 30 at most (the total and the pages stop there too). 'free', 'mine' and 'all'
-- keep their order (newest day first) and their pages.
create or replace function public.snug_maps_list(p_filter text default 'steal', p_limit integer default 40, p_offset integer default 0)
returns jsonb language sql stable security definer set search_path = public as $$
  with me as (select auth.uid() as uid),
  pick as (
    select m from public.snug_maps m, me
     where m.day <= public.kst_today()
       and case coalesce(p_filter, 'all')
             when 'steal' then m.holder is not null and m.holder is distinct from me.uid
                               and not exists (select 1 from public.snug_runs r where r.map_id = m.id and r.user_id = me.uid)
             when 'free' then m.holder is null and not exists (select 1 from public.snug_runs r where r.map_id = m.id and r.user_id = me.uid)
             when 'mine' then m.holder = me.uid
             else true end
  ),
  ranked as (
    select p.m, row_number() over (order by case when p_filter = 'steal' then (p.m).holder_ms end desc nulls last,
                                            case when p_filter = 'steal' then (p.m).id end,
                                            (p.m).day desc, (p.m).slot) as n
      from pick p
  ),
  kept as (select k.m, k.n from ranked k where p_filter is distinct from 'steal' or k.n <= 30),
  page as (select k.m, k.n from kept k order by k.n limit least(greatest(coalesce(p_limit, 40), 1), 100) offset greatest(coalesce(p_offset, 0), 0))
  select jsonb_build_object('total', (select count(*) from kept),
    'maps', coalesce((select jsonb_agg(public.snug_map_view(p.m, (select uid from me)) order by p.n) from page p), '[]'::jsonb))
$$;

create or replace function public.my_maps_list(p_game text, p_kind text default 'mine', p_limit integer default 30)
returns table (id text, holder text, holder_ms integer, first_name text, attempts integer, takeovers integer, published_at timestamptz, tried boolean, mine boolean)
language plpgsql stable security definer set search_path = public as $$
#variable_conflict use_column
declare uid uuid := auth.uid(); cap integer := least(greatest(coalesce(p_limit, 30), 1), 100); own boolean := coalesce(p_kind, 'mine') = 'mine';
begin
  if uid is null then return; end if;
  if p_game = 'slitherlink' then
    return query
      select c.id, coalesce(nullif(h.nickname, ''), 'Player'), c.holder_ms, coalesce(nullif(f.nickname, ''), 'Player'), c.attempts, c.takeovers, c.published_at, true, own
        from public.slither_runs r join public.slither_challenges c on c.id = r.challenge_id
        left join public.profiles h on h.id = c.holder left join public.profiles f on f.id = c.first_user
       where r.user_id = uid and c.published_at is not null and (c.holder is not distinct from uid) = own
       order by r.started_at desc, c.id limit cap;
  elsif p_game = 'fog_slither' then
    return query
      select c.id, public.fog_nick(c.holder), c.holder_ms, public.fog_nick(c.first_user), c.attempts, c.takeovers, c.published_at, true, own
        from public.fog_runs r join public.fog_maps c on c.id = r.map_id
       where r.user_id = uid and r.mode = 'map' and c.published_at is not null and (c.holder is not distinct from uid) = own
       order by r.started_at desc, c.id limit cap;
  else
    return query
      select c.id, coalesce(nullif(h.nickname, ''), 'Player'), c.holder_ms, coalesce(nullif(f.nickname, ''), 'Player'), c.attempts, c.takeovers, c.published_at, true, own
        from public.logic_runs r join public.logic_boards c on c.id = r.board_id
        left join public.profiles h on h.id = c.holder left join public.profiles f on f.id = c.first_user
       where r.user_id = uid and r.game = p_game and c.published_at is not null and (c.holder is not distinct from uid) = own
       order by r.started_at desc, c.id limit cap;
  end if;
end $$;

revoke all on function public.logic_boards_list(text, integer, text), public.slither_challenges_list(integer), public.fog_maps_list(integer, text),
  public.snug_maps_list(text, integer, integer), public.my_maps_list(text, text, integer) from public;
grant execute on function public.logic_boards_list(text, integer, text), public.slither_challenges_list(integer), public.fog_maps_list(integer, text),
  public.snug_maps_list(text, integer, integer) to anon, authenticated;
grant execute on function public.my_maps_list(text, text, integer) to authenticated;
notify pgrst, 'reload schema';
