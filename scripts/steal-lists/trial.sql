-- 맵 뺏기 lists trial (20280101000900_steal_lists_longest_first.sql): run on a throwaway copy after the migration, never on
-- the live database. One transaction, rolled back. Every check raises on failure; the last line prints 'steal lists trial ok'.
--   docker exec -i supabase-db psql -U postgres -d ms_test -v ON_ERROR_STOP=1 -q < scripts/steal-lists/trial.sql
begin;
do $$ begin if current_database() = 'postgres' then raise exception 'not on the live database'; end if; end $$;

insert into auth.users (id, email, aud, role)
  select ('00000000-0000-4000-8000-00000000a00' || i)::uuid, 'steal' || i || '@test.invalid', 'authenticated', 'authenticated' from generate_series(1, 3) i;
insert into public.profiles (id, nickname, show_in_hall)
  select ('00000000-0000-4000-8000-00000000a00' || i)::uuid, '도전' || i, true from generate_series(1, 3) i
  on conflict (id) do update set nickname = excluded.nickname, show_in_hall = true;
create function pg_temp.u(i int) returns uuid language sql immutable as $$ select ('00000000-0000-4000-8000-00000000a00' || i)::uuid $$;
create function pg_temp.as_user(i int) returns void language sql as $$
  select set_config('request.jwt.claim.sub', coalesce(pg_temp.u(i)::text, ''), true),
         set_config('request.jwt.claims', case when i is null then '{"role":"anon"}' else json_build_object('sub', pg_temp.u(i), 'role', 'authenticated')::text end, true);
$$;
create function pg_temp.ok(good boolean, what text) returns void language plpgsql as $$ begin if good is not true then raise exception 'FAILED: %', what; end if; end $$;

-- 45 maps a game. Player 1 holds #1–#5 (the longest five), player 2 the rest; #6 and #7 share a record (the older map first).
-- Times fall with the number; #45 is the newest, so newest-first would show the wrong end.
insert into public.logic_boards (id, game, seed, size, published_at, first_user, first_ms, holder, holder_ms)
  select 'l' || lpad(i::text, 9, '0'), 'masyu', 900000 + i, 10, now() - interval '100 days' + i * interval '1 day', pg_temp.u(case when i <= 5 then 1 else 2 end), 1,
         pg_temp.u(case when i <= 5 then 1 else 2 end), (1000 - case when i = 7 then 6 else i end) * 1000 from generate_series(1, 45) i;
insert into public.logic_boards (id, game, seed, size) values ('unpublishd', 'masyu', 999999, 10);
insert into public.logic_boards (id, game, seed, size, published_at, holder, holder_ms) values ('othergame0', 'binairo', 1, 10, now(), pg_temp.u(2), 9000000);
insert into public.slither_challenges (id, seed, published_at, first_user, first_ms, holder, holder_ms)
  select 's' || lpad(i::text, 9, '0'), 900000 + i, now() - interval '100 days' + i * interval '1 day', pg_temp.u(2), 1,
         pg_temp.u(case when i <= 5 then 1 else 2 end), (1000 - case when i = 7 then 6 else i end) * 1000 from generate_series(1, 45) i;
insert into public.fog_boards (id, n, level, purpose, clues, start, answer, used)
  select 900000 + i, 4, 'easy', 'map', repeat('0', 16), repeat('1', 16), repeat('0', 40), true from generate_series(1, 45) i;
insert into public.fog_maps (id, board_id, n, level, published_at, first_user, first_ms, holder, holder_ms)
  select 'f' || lpad(i::text, 9, '0'), 900000 + i, 4, 'easy', now() - interval '100 days' + i * interval '1 day', pg_temp.u(2), 1,
         pg_temp.u(case when i <= 5 then 1 else 2 end), (1000 - case when i = 7 then 6 else i end) * 1000 from generate_series(1, 45) i;
insert into public.snug_boards (id, n, shape, level, purpose, board, pieces, answer, loose)
  values (900000, 9, 'square', 'normal', 'map', repeat('.', 81), 'a', repeat('a', 81), 1);
delete from public.snug_maps; -- today's 30 slots are filled below, so snug_ensure_day adds nothing
insert into public.snug_maps (id, day, slot, board_id, n, shape, board, pieces, level, points, holder, holder_ms, holder_at)
  select 900000 + i, public.kst_today() - (i - 1) / 30, 1 + (i - 1) % 30, 900000, 9, 'square', repeat('.', 81), 'a', 'normal', 1,
         pg_temp.u(case when i <= 5 then 1 else 2 end), (1000 - case when i = 7 then 6 else i end) * 1000, now() from generate_series(1, 45) i;
insert into public.snug_maps (id, day, slot, board_id, n, shape, board, pieces, level, points)
  select 900100 + i, public.kst_today() - 5, i, 900000, 9, 'square', repeat('.', 81), 'a', 'normal', 1 from generate_series(1, 3) i;
-- the runs that made the holders own their maps
insert into public.logic_runs (board_id, game, user_id, kind, started_at, finished_at, ms, result) select id, game, holder, 'new', published_at, published_at, holder_ms, 'clear' from public.logic_boards where holder is not null;
insert into public.slither_runs (challenge_id, user_id, kind, started_at, finished_at, ms, result) select id, holder, 'new', published_at, published_at, holder_ms, 'clear' from public.slither_challenges where holder is not null;

-- the numbers (1–45) of a list, in its order
create function pg_temp.nums(what text, lim int default null) returns int[] language plpgsql as $$
declare a int[];
begin
  if what = 'logic' then select array_agg(right(x.id, 3)::int order by x.n) into a from (select l.id, row_number() over () n from public.logic_boards_list('masyu', coalesce(lim, 40)) l) x;
  elsif what = 'slither' then select array_agg(right(x.id, 3)::int order by x.n) into a from (select l.id, row_number() over () n from public.slither_challenges_list(coalesce(lim, 40)) l) x;
  elsif what = 'fog' then select array_agg(right(x.id, 3)::int order by x.n) into a from (select l.id, row_number() over () n from public.fog_maps_list(coalesce(lim, 60), null) l) x;
  else select array_agg((m ->> 'id')::int - 900000 order by n) into a from jsonb_array_elements(public.snug_maps_list('steal', coalesce(lim, 30), 0) -> 'maps') with ordinality x(m, n);
  end if;
  return a;
end $$;
create function pg_temp.seq(a int, b int) returns int[] language sql as $$ select array_agg(i order by i) from generate_series(a, b) i $$;
create function pg_temp.beat(what text, i int) returns void language plpgsql as $$
begin
  if what = 'logic' then perform public.logic_start_beat('l' || lpad(i::text, 9, '0'));
  elsif what = 'slither' then perform public.slither_start_beat('s' || lpad(i::text, 9, '0'));
  elsif what = 'fog' then perform public.fog_map_beat('f' || lpad(i::text, 9, '0'));
  else perform public.snug_start(900000 + i); end if;
end $$;
-- what a win does to the map (the *_finish functions: the new holder and a shorter record)
create function pg_temp.take(what text, i int, who int, ms int) returns void language plpgsql as $$
begin
  if what = 'logic' then update public.logic_boards set holder = pg_temp.u(who), holder_ms = ms where id = 'l' || lpad(i::text, 9, '0');
  elsif what = 'slither' then update public.slither_challenges set holder = pg_temp.u(who), holder_ms = ms where id = 's' || lpad(i::text, 9, '0');
  elsif what = 'fog' then update public.fog_maps set holder = pg_temp.u(who), holder_ms = ms where id = 'f' || lpad(i::text, 9, '0');
  else update public.snug_maps set holder = pg_temp.u(who), holder_ms = ms where id = 900000 + i; end if;
end $$;

do $$
declare w text; a int[]; i int;
begin
  foreach w in array array['logic', 'slither', 'fog', 'snug'] loop
    perform pg_temp.as_user(null);
    perform pg_temp.ok(pg_temp.nums(w) = pg_temp.seq(1, 30), w || ': a guest sees the 30 longest, in order');
    perform pg_temp.ok(pg_temp.nums(w, 5) = pg_temp.seq(1, 5), w || ': a smaller limit');
    perform pg_temp.ok(cardinality(pg_temp.nums(w, 100)) = 30, w || ': never more than 30');
    perform pg_temp.as_user(1);
    perform pg_temp.ok(pg_temp.nums(w) = pg_temp.seq(6, 35), w || ': my own maps are left out and the list is still 30');
    -- a try that is only started, or lost: the map leaves, the next one comes up
    perform pg_temp.beat(w, 6);
    perform pg_temp.ok(pg_temp.nums(w) = pg_temp.seq(7, 36), w || ': the next map moves up after a try');
    -- a win: out as well, now mine
    perform pg_temp.beat(w, 8); perform pg_temp.take(w, 8, 1, 500);
    perform pg_temp.ok(pg_temp.nums(w) = array[7] || pg_temp.seq(9, 37), w || ': a map I took is out');
    -- someone else takes #7 with a short record: it moves down by itself
    perform pg_temp.take(w, 7, 3, 962500);
    perform pg_temp.ok(pg_temp.nums(w) = pg_temp.seq(9, 37) || array[7], w || ': a map taken by another player moves down');
    -- every map in the list can really be started, down to the last one; then the list is empty
    for i in 1 .. 40 loop
      a := pg_temp.nums(w); exit when a is null;
      perform pg_temp.beat(w, a[1]);
    end loop;
    perform pg_temp.ok(pg_temp.nums(w) is null, w || ': empty once everything is tried');
    -- a map of mine that someone took back was tried already: it stays out
    perform pg_temp.take(w, 8, 3, 400);
    perform pg_temp.ok(pg_temp.nums(w) is null, w || ': a map taken back from me stays out');
    -- the other player's list does not move because of my tries: player 3 holds #7 and #8, has tried nothing
    perform pg_temp.as_user(3);
    perform pg_temp.ok(pg_temp.nums(w) = pg_temp.seq(1, 6) || pg_temp.seq(9, 32), w || ': another player has their own list');
  end loop;
end $$;

-- 논리 퍼즐: another board with a seed I played cannot be started (logic_start_beat), so it is not listed either
insert into public.logic_boards (id, game, seed, size, published_at, holder, holder_ms) values ('sameseed00', 'masyu', 900001, 10, now(), pg_temp.u(2), 5000000);
do $$
declare r record; s record; f record; j jsonb;
begin
  perform pg_temp.as_user(1);
  perform pg_temp.ok(not exists (select 1 from public.logic_boards_list('masyu')), 'a seed I played is not listed');
  begin perform public.logic_start_beat('sameseed00'); raise exception 'started'; exception when raise_exception then perform pg_temp.ok(sqlerrm = 'tried', 'same seed refused'); end;
  perform pg_temp.as_user(3);
  perform pg_temp.ok((select id from public.logic_boards_list('masyu') limit 1) = 'sameseed00', 'others still see it, first');
  -- old signatures: the arguments left out, by name and by place
  perform pg_temp.ok((select count(*) from public.logic_boards_list('masyu')) = 30 and (select count(*) from public.logic_boards_list(p_game => 'masyu', p_limit => 40)) = 30
    and (select count(*) from public.slither_challenges_list()) = 30 and (select count(*) from public.slither_challenges_list(p_limit => 40)) = 30
    and (select count(*) from public.fog_maps_list()) = 30 and (select count(*) from public.fog_maps_list(p_limit => 60, p_map => null)) = 30, 'old signatures');
  -- one map by id: mine, tried, and not published
  perform pg_temp.as_user(1);
  select * into r from public.logic_boards_list('masyu', 1, 'l000000001');
  perform pg_temp.ok(r.mine and r.tried and r.holder = '도전1' and r.first_name = '도전1' and r.holder_ms = 999000, 'logic: my map by id');
  select * into r from public.logic_boards_list('masyu', 1, 'l000000040');
  perform pg_temp.ok(r.tried and not r.mine, 'logic: a tried map by id');
  perform pg_temp.ok(not exists (select 1 from public.logic_boards_list('masyu', 1, 'unpublishd')) and not exists (select 1 from public.logic_boards_list('masyu', 1, 'othergame0')), 'logic: no unpublished or other-game map');
  select * into f from public.fog_maps_list(1, 'f000000001');
  perform pg_temp.ok(f.mine and f.holder = '도전1', 'fog: my map by id');
  select * into f from public.fog_maps_list(1, 'f000000040');
  perform pg_temp.ok(f.tried and not f.mine, 'fog: a tried map by id');
  select * into s from public.slither_board('s000000040');
  perform pg_temp.ok(s.tried, 'slither_board untouched');
  -- my maps and the maps I tried
  perform pg_temp.ok((select count(*) from public.my_maps_list('masyu', 'mine')) = 5 and (select bool_and(mine) from public.my_maps_list('masyu', 'mine')), 'logic: my maps');
  perform pg_temp.ok((select count(*) from public.my_maps_list('masyu', 'tried', 100)) = 40 and (select not bool_or(mine) and bool_and(tried) from public.my_maps_list('masyu', 'tried', 100)), 'logic: tried maps');
  perform pg_temp.ok((select count(*) from public.my_maps_list('slitherlink')) = 5 and (select count(*) from public.my_maps_list('slitherlink', 'tried')) = 30, 'slither: my maps, 30 by default');
  -- (the fog holders were set without runs: only the maps tried through fog_map_beat are known here)
  perform pg_temp.ok((select count(*) from public.my_maps_list('fog_slither', 'tried', 100)) = 40, 'fog: tried maps');
  -- 스너그: the other filters keep their order and pages
  j := public.snug_maps_list('mine', 30, 0);
  perform pg_temp.ok((j ->> 'total')::int = 5 and (j -> 'maps' -> 0 ->> 'day')::date >= (j -> 'maps' -> 4 ->> 'day')::date, 'snug: mine');
  j := public.snug_maps_list('free', 30, 0);
  perform pg_temp.ok((j ->> 'total')::int = 3 and (select array_agg((m ->> 'slot')::int order by n) from jsonb_array_elements(j -> 'maps') with ordinality x(m, n)) = array[1, 2, 3], 'snug: free');
  perform pg_temp.as_user(null);
  j := public.snug_maps_list('all', 20, 30);
  perform pg_temp.ok((j ->> 'total')::int = 48 and jsonb_array_length(j -> 'maps') = 18, 'snug: all, second page');
  j := public.snug_maps_list('steal', 30, 0);
  perform pg_temp.ok((j ->> 'total')::int = 30, 'snug: the steal total stops at 30');
  perform pg_temp.ok(jsonb_array_length(public.snug_maps_list('steal', 30, 30) -> 'maps') = 0 and jsonb_array_length(public.snug_maps_list('steal', 20, 20) -> 'maps') = 10, 'snug: pages stop at 30');
  perform pg_temp.ok(not exists (select 1 from public.my_maps_list('masyu')), 'a guest has no maps');
end $$;
-- the browser's roles may call them
set local role anon;
select count(*) from public.logic_boards_list('masyu') having count(*) <> 30;
select count(*) from public.fog_maps_list() having count(*) <> 30;
select count(*) from public.slither_challenges_list() having count(*) <> 30;
reset role;
do $$ begin
  perform pg_temp.ok(has_function_privilege('authenticated', 'public.my_maps_list(text, text, integer)', 'execute')
    and not has_function_privilege('anon', 'public.my_maps_list(text, text, integer)', 'execute'), 'my_maps_list is for members');
end $$;
select 'steal lists trial ok';
rollback;
