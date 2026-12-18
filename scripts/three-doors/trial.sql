-- 3개의 문 trial: run in ms_test only, as one transaction that rolls back.
--   docker exec -i supabase-db psql -U postgres -d ms_test -v ON_ERROR_STOP=1 < scripts/three-doors/trial.sql
-- Applies the migration (twice, to check it is idempotent) and plays runs as a signed-out browser and as a member.
\set QUIET on
begin;
do $$ begin if current_database() <> 'ms_test' then raise exception 'ms_test only'; end if; end $$;
\i supabase/migrations/20271228110000_three_doors.sql
\i supabase/migrations/20271228110000_three_doors.sql

-- helpers for the trial: act as a member / as nobody, and skip the speed limit by moving last_at back
create function pg_temp.as_user(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u, 'role', 'authenticated')::text end, true);
$$;
create function pg_temp.wait(p_run uuid) returns void language sql as $$
  update public.td_runs set last_at = clock_timestamp() - interval '1 second' where id = p_run;
$$;

do $$
declare k uuid := gen_random_uuid(); v jsonb; run uuid; u uuid; u2 uuid; n int := 0; hells int := 0; per int[] := '{0,0,0}'; i int; best int;
begin
  -- signed out
  perform pg_temp.as_user(null);
  v := public.td_start(null); assert v ->> 'error' = 'key', 'no key refused';
  v := public.td_start(k); run := (v ->> 'run')::uuid; assert (v ->> 'rooms')::int = 0 and not (v ->> 'ranked')::boolean;
  v := public.td_pick(run, 1, k); assert v ->> 'error' = 'too_fast', 'pick right after start refused: ' || v::text;
  perform pg_temp.wait(run);
  v := public.td_pick(run, 1, gen_random_uuid()); assert v ->> 'error' = 'missing', 'another key cannot pick';
  v := public.td_pick(run, 3, k); assert v ->> 'error' = 'door', 'door 3 refused';
  loop
    perform pg_temp.wait(run);
    v := public.td_pick(run, 0, k);
    exit when not (v ->> 'pass')::boolean;
  end loop;
  assert (v ->> 'over')::boolean and v ->> 'end' = 'hell' and (v ->> 'hell')::int = 0 and not (v ->> 'recorded')::boolean;
  v := public.td_pick(run, 0, k); assert v ->> 'error' = 'over';
  assert public.td_card(run) ->> 'nickname' is null and (public.td_card(run) ->> 'rooms')::int = (v ->> 'rooms')::int;
  raise notice 'signed-out run: % rooms', v ->> 'rooms';

  -- members
  select p.id into u from public.profiles p join auth.users a on a.id = p.id order by p.created_at limit 1;
  assert u is not null, 'ms_test needs one member';
  update public.profiles set show_in_hall = true where id = u;
  perform pg_temp.as_user(u);
  -- 3,000 picks over many runs: the 헬 door should be spread evenly, and about a third of picks should hit it
  while n < 3000 loop
    v := public.td_start(null); run := (v ->> 'run')::uuid;
    assert (v ->> 'ranked')::boolean, 'member run is ranked';
    loop
      perform pg_temp.wait(run);
      v := public.td_pick(run, n % 3, null); n := n + 1;
      per[(v ->> 'hell')::int + 1] := per[(v ->> 'hell')::int + 1] + 1;
      if not (v ->> 'pass')::boolean then hells := hells + 1; exit; end if;
    end loop;
    assert (v ->> 'recorded')::boolean, 'finished member run recorded';
    delete from public.td_runs where id = run;   -- ~1,000 runs would otherwise reach today's ranked-run cap
  end loop;
  raise notice 'picks %, hell hits % (% pct), hell door per position %', n, hells, round(100.0 * hells / n, 1), per;
  assert hells between n * 0.29 and n * 0.38, 'hell rate near 1/3';
  assert per[1] between 900 and 1100 and per[2] between 900 and 1100 and per[3] between 900 and 1100, 'hell door uniform';

  -- an open run with rooms ends with them when a new run starts
  v := public.td_start(null); run := (v ->> 'run')::uuid;
  update public.td_runs set rooms = 41, reached_at = clock_timestamp() where id = run;   -- stand-in for a lucky streak
  v := public.td_start(null);
  assert (select end_reason = 'left' and recorded from public.td_runs where id = run), 'left run recorded';
  assert (public.td_ranking('all', 10) -> 'me' ->> 'rooms')::int = 41, 'best is 41';
  assert (public.td_ranking('day', 10) -> 'me' ->> 'rank')::int = 1;
  assert (select c.score from public.challenge_rows('three_doors') c where c.user_id = u) = 41, 'challenge_rows board';
  assert (public.td_me() ->> 'best')::int = 41;
  -- td_leave ends the open run
  v := public.td_leave((v ->> 'run')::uuid, null); assert (v ->> 'over')::boolean and v ->> 'end' = 'left';

  -- a second member ties at 41 later: the first to reach it stays first
  select p.id into u2 from public.profiles p where p.id <> u order by p.created_at limit 1;
  if u2 is null then   -- ms_test holds one member: add a stand-in (rolled back with the rest)
    u2 := gen_random_uuid();
    insert into auth.users (id, aud, role, email) values (u2, 'authenticated', 'authenticated', 'td-trial@example.invalid');
    insert into public.profiles (id, nickname) values (u2, '문지기') on conflict (id) do nothing;
  end if;
  if u2 is not null then
    update public.profiles set show_in_hall = true where id = u2;
    perform pg_temp.as_user(u2);
    v := public.td_start(null); run := (v ->> 'run')::uuid;
    update public.td_runs set rooms = 41, reached_at = clock_timestamp() + interval '1 second' where id = run;
    v := public.td_leave(run, null);
    assert (public.td_ranking('all', 10) -> 'me' ->> 'rank')::int = 2, 'tie: later reacher is 2nd';
    v := public.td_pick(run, 0, null); assert v ->> 'error' = 'over';
    perform pg_temp.as_user(u);
    v := public.td_pick(run, 0, null); assert v ->> 'error' = 'missing', 'cannot pick on another member''s run';
  end if;

  -- lucky icon: a ranked run getting through room 5 earns td-5 (kept, CHECKs allow it)
  loop
    v := public.td_start(null); run := (v ->> 'run')::uuid;
    update public.td_runs set rooms = 4 where id = run;
    perform pg_temp.wait(run);
    v := public.td_pick(run, 1, null);
    exit when (v ->> 'pass')::boolean;
  end loop;
  assert v ->> 'badge' = 'td-5', 'td_pick reports the badge';
  assert exists (select 1 from public.profile_icons where user_id = u and icon = 'td-5'), 'td-5 granted';
  assert public.badge_rank('td-20') > public.badge_rank('td-15') and public.badge_rank('td-15') > public.badge_rank('td-10')
     and public.badge_rank('td-10') > public.badge_rank('td-5'), 'badge ranks by rarity';
  v := public.td_leave(run, null);

  -- daily cap: past td_daily_cap() runs today, runs still play but are not ranked
  insert into public.td_runs (user_id, started_at, finished_at, end_reason)
  select u, clock_timestamp(), clock_timestamp(), 'hell' from generate_series(1, public.td_daily_cap());
  v := public.td_start(null); assert not (v ->> 'ranked')::boolean, 'over the cap: unranked';
  run := (v ->> 'run')::uuid;
  delete from public.profile_icons where user_id = u and icon = 'td-10';
  loop   -- an unranked run earns no icon
    update public.td_runs set rooms = 9, finished_at = null where id = run;
    perform pg_temp.wait(run);
    v := public.td_pick(run, 2, null);
    exit when (v ->> 'pass')::boolean;
    v := public.td_start(null); run := (v ->> 'run')::uuid;
  end loop;
  assert v ->> 'badge' is null and not exists (select 1 from public.profile_icons where user_id = u and icon = 'td-10'), 'unranked: no icon';

  -- shared lists
  perform public.refresh_game_crowns();
  assert exists (select 1 from public.profile_icons where user_id = u and icon = 'c-three_doors' and revoked_at is null), 'crown granted';
  perform * from public.my_game_ranks();
  perform public.rank_snapshot_ensure();
  perform public.count_play('three_doors', 'solo');
  raise notice 'ranking: %', public.td_ranking('all', 3);
  raise notice 'OK';
end $$;
rollback;
