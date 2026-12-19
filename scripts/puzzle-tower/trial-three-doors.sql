-- 퍼즐의 탑 floor 88 (3개의 문 10회 연속 통과): fed in by trial-three-doors.sh after the migration, inside one
-- transaction in ms_test. Plays real 3개의 문 runs (td_start / td_pick, the 헬 door drawn on the server) as a tower
-- attempt and checks tower_finish_client: fewer than 10 rooms in a row fails, 10 clears; runs from before the attempt
-- or reached after the floor's time do not count; the page's own claim does not decide.

create function pg_temp.as_user(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u, 'role', 'authenticated')::text end, true);
$$;
-- skip 3개의 문's speed limit (600 ms between picks) by moving the run's last action back
create function pg_temp.wait(p_run uuid) returns void language sql as $$
  update public.td_runs set last_at = clock_timestamp() - interval '1 second' where id = p_run;
$$;
-- plays runs until one passes p_goal rooms in a row (then ends it as the page does: td_leave) or, with p_stop_below,
-- plays runs that each end below p_goal (a run reaching p_goal - 1 is left there). Returns the best run's rooms.
create function pg_temp.play(p_goal int, p_stop_below boolean, p_runs int default 400) returns int language plpgsql as $$
declare v jsonb; run uuid; best int := 0; i int := 0;
begin
  loop
    i := i + 1;
    exit when i > p_runs;
    v := public.td_start(null); run := (v ->> 'run')::uuid;
    loop
      perform pg_temp.wait(run);
      v := public.td_pick(run, (random() * 2.99)::int, null);
      if not (v ->> 'pass')::boolean then exit; end if;
      if p_stop_below and (v ->> 'rooms')::int >= p_goal - 1 then v := public.td_leave(run, null); exit; end if;
      if not p_stop_below and (v ->> 'rooms')::int >= p_goal then v := public.td_leave(run, null); exit; end if;
    end loop;
    best := greatest(best, (v ->> 'rooms')::int);
    if p_stop_below and i >= 6 then return best; end if;
    if not p_stop_below and best >= p_goal then return best; end if;
  end loop;
  return best;
end $$;

do $$
declare u uuid; a jsonb; r jsonb; best int; att uuid; n_live int;
begin
  select p.id into u from public.profiles p join auth.users x on x.id = p.id order by p.created_at limit 1;
  assert u is not null, 'ms_test needs one member';
  perform pg_temp.as_user(u);
  assert (select game from public.tower_floors where floor = 88) = 'three_doors', 'floor 88 is 3개의 문';
  assert (select challenge from public.tower_floors where floor = 88) = '{"kind":"passes","count":10}'::jsonb, 'challenge';
  assert (select limit_ms from public.tower_floors where floor = 88) = 1200000, '20 min';
  insert into public.tower_progress (user_id, best) values (u, 87) on conflict (user_id) do update set best = 87;

  -- 1. fewer than 10 in a row: fails even though the page claims a win with 10
  a := public.tower_start(88); att := (a ->> 'attempt')::uuid;
  assert a ->> 'kind' = 'client' and a -> 'challenge' ->> 'kind' = 'passes', 'started as a client floor: ' || a::text;
  best := pg_temp.play(10, true);
  r := public.tower_finish_client(att, '{"result":"win","me":10}'::jsonb);
  raise notice '1. six runs, best %: %', best, r;
  assert not (r ->> 'ok')::boolean and r ->> 'why' = 'passes' and (r ->> 'rooms')::int = best and best < 10, 'under 10 fails';
  assert (select p.best from public.tower_progress p where p.user_id = u) = 87, 'progress unchanged';
  assert (select result from public.tower_attempts where id = att) = 'fail';

  -- 2. time up with fewer than 10 (the shell reports a loss): fails as 'passes'
  a := public.tower_start(88); att := (a ->> 'attempt')::uuid;
  best := pg_temp.play(10, true);
  r := public.tower_finish_client(att, '{"result":"loss","detail":{"timeUp":true}}'::jsonb, true);
  assert not (r ->> 'ok')::boolean and r ->> 'why' = 'passes', 'time up under 10: ' || r::text;

  -- 3. a run from before the attempt does not count, nor a run that reached 10 after the floor's time
  a := public.tower_start(88); att := (a ->> 'attempt')::uuid;
  best := pg_temp.play(10, false);
  assert best >= 10, 'a run reached room 10 (the loop gives up after 400 runs; p = 0.017 per run)';
  update public.tower_attempts set started_at = started_at + interval '1 second' where id = att;   -- the runs now predate it
  r := public.tower_finish_client(att, '{"result":"win","me":10}'::jsonb, true);
  assert not (r ->> 'ok')::boolean and r ->> 'why' = 'passes', 'run before the attempt: ' || r::text;
  a := public.tower_start(88); att := (a ->> 'attempt')::uuid;
  best := pg_temp.play(10, false);
  update public.tower_attempts set started_at = started_at - interval '21 minutes' where id = att;  -- reached at minute 21
  update public.td_runs set started_at = started_at - interval '21 minutes' where user_id = u and started_at >= now();
  update public.td_runs set reached_at = started_at + interval '21 minutes' where user_id = u and rooms >= 10 and started_at >= now() - interval '21 minutes';
  r := public.tower_finish_client(att, '{"result":"win","me":10}'::jsonb, true);
  assert not (r ->> 'ok')::boolean and r ->> 'why' = 'passes', 'reached after the limit: ' || r::text;

  -- 4. 10 in a row clears, judged from td_runs even when the page reports a loss (time up right after) and the run was
  --    past the daily ranking cap (unranked, no game_results row)
  delete from public.td_runs where user_id = u;
  a := public.tower_start(88); att := (a ->> 'attempt')::uuid;
  best := pg_temp.play(10, false);
  update public.td_runs set ranked = false, recorded = false where user_id = u and rooms >= 10;
  r := public.tower_finish_client(att, '{"result":"loss","detail":{"timeUp":true}}'::jsonb);
  raise notice '4. runs until 10 in a row (% runs): %', (select count(*) from public.td_runs where user_id = u), r;
  assert (r ->> 'ok')::boolean and (r ->> 'best')::int = 88 and (r ->> 'rooms')::int >= 10, '10 in a row clears';
  assert (select p.best from public.tower_progress p where p.user_id = u) = 88, 'progress moved to 88';
  assert (select result from public.tower_attempts where id = att) = 'clear';
  assert ((select outcome from public.tower_attempts where id = att) ->> 'rooms')::int >= 10, 'rooms kept with the attempt';
  begin
    r := public.tower_finish_client(att, '{"result":"win"}'::jsonb);
    raise exception 'a finished attempt was judged twice';
  exception when others then
    if sqlerrm <> 'not_found' then raise; end if;
  end;
  raise notice 'all floor 88 checks passed';
end $$;

-- the other client floors are judged as before (a win needs its saved game_results row)
do $$
declare u uuid; a jsonb; r jsonb;
begin
  select p.id into u from public.profiles p join auth.users x on x.id = p.id order by p.created_at limit 1;
  perform pg_temp.as_user(u);
  insert into public.tower_floors (floor, game, size, level, limit_ms, challenge) values (13, 'hit_stay', null, 'normal', 1800000, '{"kind":"first"}')
    on conflict (floor) do nothing;
  insert into public.tower_progress (user_id, best) values (u, 12) on conflict (user_id) do update set best = 12;
  a := public.tower_start(13);
  r := public.tower_finish_client((a ->> 'attempt')::uuid, '{"result":"win","place":1}'::jsonb, true);
  assert not (r ->> 'ok')::boolean and r ->> 'why' = 'record', 'hit_stay without a saved result: ' || r::text;
  raise notice 'other client floors unchanged';
end $$;

rollback;
