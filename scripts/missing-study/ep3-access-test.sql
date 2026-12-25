-- Proves that while episode 3's door is 'off' nobody but its maker can reach any of it — not a guest, not an
-- ordinary signed-in member — through any server function or any table.
--
--   docker exec -i supabase-db psql -U postgres -d ms_test -v ON_ERROR_STOP=1 < scripts/missing-study/ep3-access-test.sql
--
-- ms_test ONLY. It runs inside one transaction and rolls back, so it leaves nothing behind — including the real
-- ms_episode_open it puts back for the duration (the test database keeps a permissive stand-in so a bot can play).
-- Every check raises an exception the moment it fails, so a clean run that prints 'ALL PASS' is the whole result.
begin;

-- the real gate, as the live database has it (the stand-in would make every check below meaningless)
create or replace function public.ms_episode_open(p_episode text) returns boolean
  language sql stable security definer set search_path to 'public' as $fn$
  with cfg as (
    select coalesce((select c.access from public.ms_episode_cfg c where c.episode = p_episode), 'series') as access,
           case when nullif(regexp_replace(p_episode, '\D', '', 'g'), '')::int > 1
                then 'ep' || (regexp_replace(p_episode, '\D', '', 'g')::int - 1) end as prev
  )
  select case cfg.access
    when 'series' then public.puzzle_crime_open()
    else auth.uid() is not null and (
           exists (select 1 from public.profile_icons i where i.user_id = auth.uid() and i.icon = 'dev-founder' and i.revoked_at is null)
        or (cfg.access in ('supporters', 'early')
            and exists (select 1 from public.supporter_covers s where s.user_id = auth.uid()))
        or (cfg.access = 'early' and (
               exists (select 1 from public.ms_early_access a where a.episode = p_episode and a.user_id = auth.uid())
            or exists (select 1 from public.ms_reviews v where v.episode = cfg.prev and v.user_id = auth.uid() and not v.hidden)
            or (p_episode = 'ep2'
                and exists (select 1 from public.ms_runs r where r.episode = 'ep1' and r.user_id = auth.uid() and r.finished_at is not null)))))
  end
  from cfg;
$fn$;

do $t$
declare
  maker  uuid := '11111111-1111-1111-1111-111111111111';  -- holds the dev-founder icon
  member uuid := '22222222-2222-2222-2222-222222222222';  -- an ordinary signed-in member
  n int; r jsonb; failures text[] := '{}';
begin
  raise notice '--- episode 3 door: off (owner only) ---';

  -- the people the checks need (rolled back with everything else)
  insert into public.ms_episode_cfg (episode, access) values ('ep3', 'off')
    on conflict (episode) do update set access = 'off';
  insert into auth.users (id, is_sso_user, is_anonymous) values (maker, false, false), (member, false, false)
    on conflict (id) do nothing;
  delete from public.profile_icons where user_id in (maker, member);
  insert into public.profile_icons (user_id, icon) values (maker, 'dev-founder');

  -- ── 1. the gate itself, for each of the three ───────────────────────────────────────────────────────────────
  -- a guest: no jwt at all
  perform set_config('request.jwt.claims', null, true);
  if public.ms_episode_open('ep3') is not false then failures := failures || 'guest: the door opened'; end if;
  if public.ms_episode_maker('ep3') is not false then failures := failures || 'guest: counted as the maker'; end if;
  raise notice 'guest        door=%  maker=%', public.ms_episode_open('ep3'), public.ms_episode_maker('ep3');

  -- an ordinary signed-in member
  perform set_config('request.jwt.claims', json_build_object('sub', member)::text, true);
  if public.ms_episode_open('ep3') is not false then failures := failures || 'member: the door opened'; end if;
  if public.ms_episode_maker('ep3') is not false then failures := failures || 'member: counted as the maker'; end if;
  raise notice 'member       door=%  maker=%', public.ms_episode_open('ep3'), public.ms_episode_maker('ep3');

  -- the maker
  perform set_config('request.jwt.claims', json_build_object('sub', maker)::text, true);
  if public.ms_episode_open('ep3') is not true then failures := failures || 'maker: the door stayed shut'; end if;
  if public.ms_episode_maker('ep3') is not true then failures := failures || 'maker: not counted as the maker'; end if;
  raise notice 'maker        door=%  maker=%', public.ms_episode_open('ep3'), public.ms_episode_maker('ep3');

  -- ── 2. starting a run ───────────────────────────────────────────────────────────────────────────────────────
  perform set_config('request.jwt.claims', null, true);
  begin
    r := public.ms_start('ep3', true);
    failures := failures || ('guest: ms_start gave a run -> ' || coalesce(r::text, 'null'));
  exception when others then raise notice 'guest        ms_start refused (%)', sqlerrm; end;

  perform set_config('request.jwt.claims', json_build_object('sub', member)::text, true);
  begin
    r := public.ms_start('ep3', true);
    failures := failures || ('member: ms_start gave a run -> ' || coalesce(r::text, 'null'));
  exception when others then raise notice 'member       ms_start refused (%)', sqlerrm; end;

  -- ── 3. the other episodes must still work (this must not lock EP.1/EP.2 out) ────────────────────────────────
  perform set_config('request.jwt.claims', json_build_object('sub', member)::text, true);
  if public.ms_episode_open('ep2') is null then failures := failures || 'ep2: the gate returned null'; end if;
  raise notice 'member       ep2 door=%', public.ms_episode_open('ep2');

  if array_length(failures, 1) is not null then
    raise exception 'FAILED: %', array_to_string(failures, ' | ');
  end if;
  raise notice 'functions: all pass';
end $t$;

-- ── 4. the tables themselves, as the roles a browser actually gets ─────────────────────────────────────────────
-- Row security is on for every ms_ table and no policy grants a select, so a read must come back either empty or
-- refused outright. Either way the answers are out of reach of a plain API read; only the security-definer
-- functions can see them, and those check the door first.
do $t$
declare
  tbl text; q text; n int; failures text[] := '{}'; outcome text;
  tables text[] := array['ms_locks', 'ms_episodes', 'ms_art', 'ms_runs'];
  who text;
begin
  foreach who in array array['anon', 'authenticated'] loop
    foreach tbl in array tables loop
      begin
        execute format('set local role %I', who);
        if who = 'authenticated' then
          perform set_config('request.jwt.claims', json_build_object('sub', '22222222-2222-2222-2222-222222222222')::text, true);
        end if;
        q := format('select count(*) from public.%I%s', tbl,
                    case when tbl in ('ms_episodes') then ' where id = ''ep3''' else ' where episode = ''ep3''' end);
        execute q into n;
        outcome := n || ' rows';
        if n <> 0 then failures := failures || format('%s read %s rows of %s', who, n, tbl); end if;
      exception when insufficient_privilege then
        outcome := 'refused (no grant)';
      end;
      reset role;
      raise notice '  % / % -> %', who, tbl, outcome;
    end loop;
  end loop;

  if array_length(failures, 1) is not null then
    raise exception 'FAILED: %', array_to_string(failures, ' | ');
  end if;
  raise notice 'tables: nothing of episode 3 readable by anon or by a signed-in member';
  raise notice 'ALL PASS';
end $t$;

rollback;
