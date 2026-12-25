create or replace function pg_temp.ok(p_name text, p_ok boolean) returns void language plpgsql as $$ begin raise notice '% %', case when coalesce(p_ok, false) then 'PASS' else 'FAIL' end, p_name; end $$;
create or replace function pg_temp.uid(n int) returns uuid language sql as $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
create or replace function pg_temp.member(n int, p_stone text default null) returns void language plpgsql as $$ begin
  insert into auth.users (id, email) values (pg_temp.uid(n), 'icons-' || n || '@example.test');
  insert into public.profiles (id) values (pg_temp.uid(n)) on conflict do nothing;
  if p_stone is not null then
    if p_stone not in ('black', 'white', 'red', 'blue') then insert into public.profile_icons (user_id, icon) values (pg_temp.uid(n), p_stone); end if;
    insert into public.stone_choices (user_id, stone) values (pg_temp.uid(n), p_stone) on conflict (user_id) do update set stone = excluded.stone;
  end if;
end $$;
-- one run played to its end: the real triggers grade it and grant its icons
create or replace function pg_temp.play(n int, p_ep text, p_ending text, o jsonb default '{}') returns uuid language plpgsql as $$ declare r uuid; begin
  insert into public.ms_runs (episode, user_id, solved, hints, parts, skipped, ranked, score, bonus, active_ms)
  values (p_ep, pg_temp.uid(n), array(select jsonb_array_elements_text(coalesce(o -> 'solved', '[]'))), coalesce(o -> 'hints', '{}'),
          array(select jsonb_array_elements_text(coalesce(o -> 'parts', '[]'))), coalesce((o ->> 'skipped')::boolean, false),
          coalesce((o ->> 'ranked')::boolean, false), coalesce((o ->> 'score')::int, 0), coalesce((o ->> 'bonus')::boolean, false), coalesce((o ->> 'ms')::bigint, 600000)) returning id into r;
  update public.ms_runs set ending = p_ending, finished_at = now() where id = r;
  return r;
end $$;
create or replace function pg_temp.has(n int) returns text language sql as $$ select coalesce(string_agg(icon, ' ' order by icon), '') from public.profile_icons where user_id = pg_temp.uid(n) and revoked_at is null $$;
create or replace function pg_temp.wears(n int) returns text language sql as $$ select public.effective_stone(pg_temp.uid(n)) $$;
create temp table defs as select p.oid::regprocedure::text sig, md5(pg_get_functiondef(p.oid)) h, p.proacl::text acl from pg_proc p
  where p.pronamespace = 'public'::regnamespace and p.proname in ('ms_icon_rank', 'ms_grant', 'ms_grant_icons', 'refresh_ms_tops', 'ms_result', 'ms_records', 'ms_grade', 'ms_rank_rows');
create temp table cons as select conname, md5(pg_get_constraintdef(oid)) h from pg_constraint where conname in ('profile_icons_icon_check', 'stone_choices_stone_check');

-- EP.1 and EP.2, every ending × grade inputs × what is worn, for members b+1 … ; returns what each holds and wears
create or replace function pg_temp.old_episodes(b int) returns text language plpgsql as $$
declare ep text; en text; o jsonb; st text; n int := b; out text := ''; i int; begin
  foreach ep in array array['ep1', 'ep2'] loop
    foreach en in array array['true', 'normal', 'bad'] loop
      foreach o in array array['{"ranked":true,"score":900,"bonus":true}', '{"ranked":true,"score":500,"hints":{"x":3}}', '{"ranked":true,"score":100,"hints":{"x":9}}', '{"skipped":true}', '{"solved":["starbox"]}']::jsonb[] loop
        foreach st in array array[null, 'black', 'c-wallgo', 'dev-founder', 'pc-b', 'pm-true'] loop
          n := n + 1;
          perform pg_temp.member(n, st), pg_temp.play(n, ep, en, o);
        end loop;
      end loop;
    end loop;
  end loop;
  n := n + 1; perform pg_temp.member(n);
  for en in select jsonb_object_keys(endings) from public.ms_episodes where id = 'ep2' order by 1 loop perform pg_temp.play(n, 'ep2', en); end loop;
  perform public.refresh_ms_tops();
  for i in b + 1 .. n loop out := out || (i - b) || ':' || pg_temp.has(i) || '>' || coalesce(pg_temp.wears(i), '-') || E'\n'; end loop;
  return out;
end $$;
savepoint clean;
select pg_temp.old_episodes(1000) as was \gset
rollback to savepoint clean;
create temp table was as select :'was'::text v;
-- an EP.3 run finished before the migration: its backfill
select pg_temp.member(1), pg_temp.play(1, 'ep3', 'bad');
select pg_temp.ok('before: EP.3 grants nothing', pg_temp.has(1) = '');
