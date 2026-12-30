-- 안개 슬리더: maps in three sizes, 8×8 (as before), 9×9 and 10×10. Every size has its own new maps, steal list, my maps
-- and ranking. p_n defaults to 8, so a page from before this change keeps working. 8×8 stays the board of the crown and
-- of the game's place in 기록실; 9×9 and 10×10 are the boards 'fog_slither_9' and 'fog_slither_10'.
begin;

create index if not exists fog_maps_size_longest on public.fog_maps (n, holder_ms desc, published_at, id) where published_at is not null;

drop function public.fog_owner_rows();
create function public.fog_owner_rows(p_n integer default 8)
returns table(user_id uuid, maps integer, best_ms integer, rnk integer)
language sql stable security definer set search_path to 'public' as $$
  with owned as (
    select m.holder as user_id, count(*)::int as maps, min(m.holder_ms)::int as best_ms
      from public.fog_maps m where m.published_at is not null and m.holder is not null and m.n = p_n group by m.holder
  )
  select o.user_id, o.maps, o.best_ms, (rank() over (order by o.maps desc))::int
    from owned o join public.profiles p on p.id = o.user_id where p.show_in_hall;
$$;
revoke all on function public.fog_owner_rows(integer) from public, anon, authenticated;

drop function public.fog_ranking(integer);
create function public.fog_ranking(p_limit integer default 10, p_n integer default 8)
returns table(rank integer, nickname text, maps integer, best_ms integer, is_me boolean, map text, map_ms integer, tried boolean, prev_rank integer)
language sql stable security definer set search_path to 'public' as $$
  select x.rnk, public.fog_nick(x.user_id), x.maps, x.best_ms, x.user_id = auth.uid(), b.id, b.holder_ms, coalesce(b.tried, false),
         public.rank_prev('chal:fog_slither' || case when p_n = 8 then '' else '_' || p_n end, x.user_id, x.rnk)
    from public.fog_owner_rows(p_n) x
    left join lateral (
      select c.id, c.holder_ms,
             auth.uid() is not null and exists (select 1 from public.fog_runs r where r.map_id = c.id and r.user_id = auth.uid()) as tried
        from public.fog_maps c
       where c.holder = x.user_id and c.published_at is not null and c.n = p_n
       order by 3, c.published_at desc limit 1
    ) b on true
   order by x.rnk, x.best_ms limit least(greatest(p_limit, 1), 50);
$$;
revoke all on function public.fog_ranking(integer, integer) from public;
grant execute on function public.fog_ranking(integer, integer) to anon, authenticated;

drop function public.fog_me();
create function public.fog_me(p_n integer default 8)
returns table(rank integer, maps integer, total integer)
language sql stable security definer set search_path to 'public' as $$
  select x.rnk, x.maps, (select count(*)::int from public.fog_owner_rows(p_n)) from public.fog_owner_rows(p_n) x where x.user_id = auth.uid();
$$;
revoke all on function public.fog_me(integer) from public, anon;
grant execute on function public.fog_me(integer) to authenticated;

drop function public.fog_map_new();
create function public.fog_map_new(p_n integer default 8)
returns jsonb
language plpgsql security definer set search_path to 'public', 'pg_temp' as $$
declare uid uuid := auth.uid(); b public.fog_boards; mid text; r public.fog_runs;
begin
  if uid is null or not exists (select 1 from public.profiles p where p.id = uid) then raise exception 'sign_in'; end if;
  if p_n is null or p_n not in (8, 9, 10) then raise exception 'bad_size'; end if;
  if not public.rate_ok(public.rate_ip_key('fog_map'), 40, interval '1 hour') then raise exception 'rate'; end if;
  perform public.fog_leave_open(uid);
  select * into b from public.fog_boards fb
   where fb.purpose = 'map' and fb.n = p_n and not fb.used
     and not exists (select 1 from public.fog_runs f where f.board_id = fb.id and f.user_id = uid)
   order by random() limit 1 for update skip locked;
  if b.id is null then raise exception 'pool_empty'; end if;
  update public.fog_boards set used = true where id = b.id;
  mid := substr(md5(random()::text || clock_timestamp()::text), 1, 10);
  insert into public.fog_maps (id, board_id, n, level) values (mid, b.id, b.n, b.level);
  r := public.fog_new_run(b.id, 'map', 'new', mid, null, uid, null);
  return public.fog_run_view(r);
end $$;
revoke all on function public.fog_map_new(integer) from public, anon;
grant execute on function public.fog_map_new(integer) to authenticated;

-- the list of one size; with p_map, that one map whatever its size (n tells which)
drop function public.fog_maps_list(integer, text);
create function public.fog_maps_list(p_limit integer default 40, p_map text default null, p_n integer default 8)
returns table(id text, holder text, holder_ms integer, first_name text, attempts integer, takeovers integer, published_at timestamptz, tried boolean, mine boolean, n integer)
language plpgsql stable security definer set search_path to 'public' as $$
#variable_conflict use_column
declare uid uuid := auth.uid();
begin
  if p_map is not null then
    return query
      select c.id, public.fog_nick(c.holder), c.holder_ms, public.fog_nick(c.first_user), c.attempts, c.takeovers, c.published_at,
             uid is not null and exists (select 1 from public.fog_runs r where r.map_id = c.id and r.user_id = uid),
             coalesce(uid is not null and c.holder = uid, false), c.n::integer
        from public.fog_maps c where c.id = p_map and c.published_at is not null;
    return;
  end if;
  return query
    with top as materialized (
      select c.* from public.fog_maps c
       where c.published_at is not null and c.n = p_n
         -- fog_map_beat refuses my own map, and any map on a board I have played as a map
         and (uid is null or (c.holder is distinct from uid
              and not exists (select 1 from public.fog_runs r where r.user_id = uid and r.board_id = c.board_id and (r.map_id = c.id or r.mode = 'map'))))
       order by c.holder_ms desc, c.published_at, c.id
       limit least(greatest(coalesce(p_limit, 30), 1), 30)
    )
    select c.id, public.fog_nick(c.holder), c.holder_ms, public.fog_nick(c.first_user), c.attempts, c.takeovers, c.published_at, false, false, c.n::integer
      from top c order by c.holder_ms desc, c.published_at, c.id;
end $$;
revoke all on function public.fog_maps_list(integer, text, integer) from public;
grant execute on function public.fog_maps_list(integer, text, integer) to anon, authenticated;

-- my maps / maps I tried: p_n keeps one size of 안개 슬리더 (null: every size; other games ignore it)
drop function public.my_maps_list(text, text, integer);
create function public.my_maps_list(p_game text, p_kind text default 'mine', p_limit integer default 30, p_n integer default null)
returns table(id text, holder text, holder_ms integer, first_name text, attempts integer, takeovers integer, published_at timestamptz, tried boolean, mine boolean)
language plpgsql stable security definer set search_path to 'public' as $$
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
         and (p_n is null or c.n = p_n)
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
revoke all on function public.my_maps_list(text, text, integer, integer) from public, anon;
grant execute on function public.my_maps_list(text, text, integer, integer) to authenticated;

-- One line each in four longer functions. The migration stops if a line is not found exactly once.
do $patch$
declare
  x record; def text; hits int;
begin
  for x in select * from (values
    -- the place and map count after a run are those of the run's size
    ('fog_end', 'from public.fog_owner_rows() x where x.user_id = r.user_id', 'from public.fog_owner_rows(r.n) x where x.user_id = r.user_id'),
    ('fog_end', 'into total from public.fog_owner_rows();', 'into total from public.fog_owner_rows(r.n);'),
    -- 기록실
    ('challenge_rows', 'select o.user_id, o.maps, o.best_ms, o.rnk from public.fog_owner_rows() o where p_board = ''fog_slither''',
     'select o.user_id, o.maps, o.best_ms, o.rnk from public.fog_owner_rows() o where p_board = ''fog_slither''
  union all
  select o.user_id, o.maps, o.best_ms, o.rnk from public.fog_owner_rows(case p_board when ''fog_slither_9'' then 9 else 10 end) o where p_board in (''fog_slither_9'', ''fog_slither_10'')'),
    ('rank_snapshot_ensure', '''three_doors'', ''fog_slither'', ''parking''', '''three_doors'', ''fog_slither'', ''fog_slither_9'', ''fog_slither_10'', ''parking'''),
    -- the average a clear is compared with: a 9×9 or 10×10 map ('normal9', 'normal10') against its own size
    ('clear_time_averages', 'select r.level, r.ms from public.fog_runs r', 'select r.level || case when r.mode = ''map'' and r.n > 8 then r.n::text else '''' end, r.ms from public.fog_runs r')
  ) v(fn, old, new) loop
    select pg_get_functiondef(p.oid) into strict def from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = x.fn;
    hits := (length(def) - length(replace(def, x.old, ''))) / length(x.old);
    if hits <> 1 then raise exception 'patch %: found % times', x.fn, hits; end if;
    execute replace(def, x.old, x.new);
  end loop;
end $patch$;

commit;
notify pgrst, 'reload schema';
