-- 3개의 문 「지옥의 네잎클로버」 trial: run in ms_test only, as one transaction that rolls back.
--   docker exec -i supabase-db psql -U postgres -d ms_test -v ON_ERROR_STOP=1 < scripts/three-doors/trial-curse.sql
-- Applies the three_doors migration, then the curse migration twice (idempotent), and plays first-door endings.
\set QUIET on
begin;
set local lock_timeout = '5s';   -- another test holding ms_test fails this fast instead of hanging
do $$ begin if current_database() <> 'ms_test' then raise exception 'ms_test only'; end if; end $$;
\i supabase/migrations/20271228110000_three_doors.sql
\i supabase/migrations/20271229100000_three_doors_curse.sql
\i supabase/migrations/20271229100000_three_doors_curse.sql

create function pg_temp.as_user(u uuid) returns void language sql as $$
  select set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u, 'role', 'authenticated')::text end, true);
$$;
create function pg_temp.wait(p_run uuid) returns void language sql as $$
  update public.td_runs set last_at = clock_timestamp() - interval '1 second' where id = p_run;
$$;
-- td_start, with started_at moved to the real clock: inside this one transaction now() never moves, and the streak
-- reads runs newest first by started_at (in play every run starts in its own transaction)
create function pg_temp.start() returns jsonb language plpgsql as $$
declare v jsonb;
begin
  v := public.td_start(null);
  update public.td_runs set started_at = clock_timestamp() where id = (v ->> 'run')::uuid;
  return v;
end $$;
-- One ranked run that meets the 헬 바둑알 behind the first door (a run whose first door passes is deleted and retried,
-- so it leaves no trace in the streak).
create function pg_temp.first_hell() returns jsonb language plpgsql as $$
declare v jsonb; run uuid;
begin
  loop
    v := pg_temp.start(); run := (v ->> 'run')::uuid;
    perform pg_temp.wait(run);
    v := public.td_pick(run, 1, null);
    if not (v ->> 'pass')::boolean then return v; end if;
    delete from public.td_runs where id = run;
  end loop;
end $$;

do $$
declare u uuid; v jsonb; run uuid; i int;
begin
  select p.id into u from public.profiles p join auth.users a on a.id = p.id order by p.created_at limit 1;
  assert u is not null, 'ms_test needs one member';
  perform pg_temp.as_user(u);
  delete from public.td_runs where user_id = u;
  delete from public.profile_icons where user_id = u and icon like 'td-%';
  assert public.td_curse_streak() = 5;

  v := pg_temp.first_hell();
  assert (v ->> 'curse')::int = 1 and (v ->> 'curseNeed')::int = 5 and not (v ->> 'curseHave')::boolean and v ->> 'badge' is null, 'first: ' || v::text;

  -- leaving at the first door neither counts nor breaks
  v := pg_temp.start(); run := (v ->> 'run')::uuid; v := public.td_leave(run, null);
  assert v ->> 'end' = 'left' and (v ->> 'rooms')::int = 0;
  v := pg_temp.first_hell(); assert (v ->> 'curse')::int = 2, 'left skipped: ' || v::text;

  -- unranked runs are not looked at
  insert into public.td_runs (user_id, rooms, started_at, finished_at, end_reason, ranked)
  values (u, 3, clock_timestamp(), clock_timestamp(), 'hell', false);
  v := pg_temp.first_hell(); assert (v ->> 'curse')::int = 3, 'unranked ignored: ' || v::text;

  -- a run that gets through a door (even if left after) breaks the streak
  loop
    v := pg_temp.start(); run := (v ->> 'run')::uuid;
    perform pg_temp.wait(run);
    v := public.td_pick(run, 0, null);
    exit when (v ->> 'pass')::boolean;
    delete from public.td_runs where id = run;
  end loop;
  assert v ->> 'curse' is null, 'no streak on a pass';
  v := public.td_leave(run, null); assert (v ->> 'rooms')::int = 1;
  v := pg_temp.first_hell(); assert (v ->> 'curse')::int = 1, 'broken by a pass: ' || v::text;

  -- the full streak earns 지옥의 네잎클로버 once
  for i in 2..4 loop v := pg_temp.first_hell(); assert (v ->> 'curse')::int = i and v ->> 'badge' is null; end loop;
  v := pg_temp.first_hell();
  assert (v ->> 'curse')::int = 5 and v ->> 'badge' = 'td-curse', 'fifth: ' || v::text;
  assert exists (select 1 from public.profile_icons where user_id = u and icon = 'td-curse' and revoked_at is null), 'td-curse granted';
  v := pg_temp.first_hell();
  assert (v ->> 'curse')::int = 5 and (v ->> 'curseHave')::boolean and v ->> 'badge' is null, 'sixth: no second grant: ' || v::text;
  assert public.badge_rank('td-curse') > public.badge_rank('td-10') and public.badge_rank('td-curse') < public.badge_rank('td-15'), 'rank';

  -- the lucky icons are only reported when new
  loop
    v := pg_temp.start(); run := (v ->> 'run')::uuid;
    update public.td_runs set rooms = 4 where id = run;
    perform pg_temp.wait(run);
    v := public.td_pick(run, 1, null);
    exit when (v ->> 'pass')::boolean;
  end loop;
  assert v ->> 'badge' = 'td-5', 'td-5 new: ' || v::text;
  perform public.td_leave(run, null);
  loop
    v := pg_temp.start(); run := (v ->> 'run')::uuid;
    update public.td_runs set rooms = 4 where id = run;
    perform pg_temp.wait(run);
    v := public.td_pick(run, 1, null);
    exit when (v ->> 'pass')::boolean;
  end loop;
  assert v ->> 'badge' is null, 'td-5 again: not reported: ' || v::text;
  perform public.td_leave(run, null);

  -- a signed-out run carries no streak
  perform pg_temp.as_user(null);
  v := public.td_start(gen_random_uuid());
  assert v ->> 'curse' is null;
  raise notice 'OK';
end $$;
rollback;
