select pg_temp.ok('the migration ran twice, the ids are allowed once', (select count(*) = 2 and bool_and(cardinality(string_to_array(pg_get_constraintdef(oid), '|pg-(')) = 2) from pg_constraint where conname in ('profile_icons_icon_check', 'stone_choices_stone_check')));
select pg_temp.ok('backfill: a run finished earlier has its icon', pg_temp.has(1) = 'pg-clear');
create or replace function pg_temp.refused(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when check_violation then return true; end $$;
select pg_temp.ok('all 13 ids fit both tables', (select count(*) = 13 from unnest(string_to_array('clear true c b a s r1 r2 r3 r10 lock full ends', ' ')) t
  where not pg_temp.refused(format('insert into public.profile_icons (user_id, icon, revoked_at) values (%L, %L, now()) on conflict do nothing', pg_temp.uid(1), 'pg-' || t))
    and not pg_temp.refused(format('insert into public.stone_choices values (%L, %L) on conflict (user_id) do update set stone = excluded.stone', pg_temp.uid(1), 'pg-' || t))));
select pg_temp.ok('an unknown pg id is still refused', pg_temp.refused(format('insert into public.profile_icons (user_id, icon) values (%L, %L)', pg_temp.uid(1), 'pg-star')) and pg_temp.refused(format('update public.stone_choices set stone = %L where user_id = %L', 'pg-zz', pg_temp.uid(1))));
select pg_temp.ok('all 36 icons of the three sets are ranked, each step pc < pm < pg', (select bool_and(public.ms_icon_rank('pc-' || t) < public.ms_icon_rank('pm-' || t) and public.ms_icon_rank('pm-' || t) < public.ms_icon_rank('pg-' || t)) from unnest(string_to_array('clear c b true a s r10 r3 r2 r1', ' ')) t)
  and public.ms_icon_rank('pg-r1') = 36 and public.ms_icon_rank('pg-full') is not null and public.ms_icon_rank('pg-lock') is not null and public.ms_icon_rank('pg-ends') is not null);
select pg_temp.ok('EP.1''s and EP.2''s own order is unchanged', (select array_agg(i order by public.ms_icon_rank(i)) = array['pc-clear','pm-clear','pc-c','pm-c','pm-map','pm-ends','pc-b','pm-b','pm-star','pc-true','pm-true','pc-a','pm-a','pc-s','pm-s','pc-r10','pm-r10','pc-r3','pm-r3','pc-r2','pm-r2','pc-r1','pm-r1']
  from unnest(array['pc-clear','pm-clear','pc-c','pm-c','pm-map','pm-ends','pc-b','pm-b','pm-star','pc-true','pm-true','pc-a','pm-a','pc-s','pm-s','pc-r10','pm-r10','pc-r3','pm-r3','pc-r2','pm-r2','pc-r1','pm-r1']) i));

savepoint same;
select pg_temp.old_episodes(1000) as now \gset
select pg_temp.ok('EP.1 and EP.2: 181 members earn and wear exactly what they did before', :'now' = v and v like '%pm-s%' and v like '%pc-r1%' and v like '%pm-ends%' and v like '%pm-star%') from was;
rollback to savepoint same;

-- who gets what
create temp table ep3 as select jsonb_agg(id) every from public.ms_locks where episode = 'ep3' and id <> 'report';
select pg_temp.ok('ms_test holds the episode', (select jsonb_array_length(every) > 4 from ep3));
create or replace function pg_temp.case3(n int, p_ending text, o jsonb, p_want text, p_name text) returns void language plpgsql as $$ begin
  perform pg_temp.member(n), pg_temp.play(n, 'ep3', p_ending, o);
  perform pg_temp.ok(p_name || ' → ' || p_want || case when pg_temp.has(n) <> p_want then ' (got ' || pg_temp.has(n) || ')' else '' end, pg_temp.has(n) = p_want);
end $$;
select pg_temp.case3(10, 'bad', '{}', 'pg-clear', 'any ending, not ranked');
select pg_temp.case3(11, 'bad', '{"ranked":true}', 'pg-c pg-clear', 'ranked, a bad ending');
select pg_temp.case3(12, 'true', '{"ranked":true,"hints":{"x":9}}', 'pg-b pg-clear pg-true', 'ranked TRUE END with many hints');
select pg_temp.case3(13, 'true', '{"ranked":true,"hints":{"x":2}}', 'pg-a pg-clear pg-true', 'ranked TRUE END with two hints');
select pg_temp.case3(14, 'true', '{"ranked":true}', 'pg-a pg-clear pg-true', 'ranked TRUE END, no bonus (S out of reach today)');
select pg_temp.case3(15, 'true', '{"ranked":true,"bonus":true}', 'pg-clear pg-s pg-true', 'ranked TRUE END with a bonus: S');
select pg_temp.case3(16, 'true', '{"skipped":true}', 'pg-clear', 'a skipped run has no TRUE END icon');
select pg_temp.case3(17, 'bad', '{"solved":["a1-lock1","a1-lock2","a1-lock3","a1-lock4"],"hints":{"x":1}}', 'pg-clear pg-lock', 'four stages, hints only elsewhere');
select pg_temp.case3(18, 'bad', '{"solved":["a1-lock1","a1-lock2","a1-lock3","a1-lock4"],"hints":{"a1-lock3":1}}', 'pg-clear', 'four stages, a hint on one');
select pg_temp.case3(19, 'bad', '{"solved":["a1-lock1","a1-lock2","a1-lock3","a1-lock4"],"parts":["a1-lock2"]}', 'pg-clear', 'four stages, one handed over');
select pg_temp.case3(20, 'bad', '{"solved":["a1-lock1","a1-lock2","a1-lock3"]}', 'pg-clear', 'three stages');
select pg_temp.case3(21, 'bad', '{"solved":["a1-lock1","a1-lock2","a1-lock3","a1-lock4"],"skipped":true}', 'pg-clear', 'four stages in a skipped run');
select pg_temp.case3(22, 'bad', jsonb_build_object('solved', every, 'hints', '{"a1-lock1":1}'::jsonb), 'pg-clear pg-full', 'every lock, a hint on the way') from ep3;
select pg_temp.case3(23, 'bad', jsonb_build_object('solved', every), 'pg-clear pg-full pg-lock', 'every lock, no hint') from ep3;
select pg_temp.case3(24, 'bad', jsonb_build_object('solved', every - 0, 'hints', '{"a1-lock1":1}'::jsonb), 'pg-clear', 'every lock but one') from ep3;
select pg_temp.case3(25, 'bad', jsonb_build_object('solved', every, 'parts', '["x"]'::jsonb, 'hints', '{"a1-lock1":1}'::jsonb), 'pg-clear', 'every lock, one handed over') from ep3;
select pg_temp.member(26), pg_temp.member(27);
select pg_temp.play(26, 'ep3', k), pg_temp.play(27, 'ep3', k, case when k = 'true' then '{"skipped":true}' else '{}' end::jsonb) from public.ms_episodes e, jsonb_object_keys(e.endings) k where e.id = 'ep3';
select pg_temp.ok('every ending → pg-ends', pg_temp.has(26) = 'pg-clear pg-ends pg-true');
select pg_temp.ok('every ending, one skipped → no pg-ends', pg_temp.has(27) = 'pg-clear');
select pg_temp.member(28), pg_temp.play(28, 'ep3', 'bad', '{"solved":["a1-lock1","a1-lock2"]}'), pg_temp.play(28, 'ep3', 'bad', '{"solved":["a1-lock3","a1-lock4"]}');
select pg_temp.ok('two halves in two runs are not one', pg_temp.has(28) = 'pg-clear');
select pg_temp.ok('EP.3 gives no pc-* or pm-*', not exists (select 1 from public.profile_icons where user_id between pg_temp.uid(10) and pg_temp.uid(28) and icon !~ '^pg-'));

-- what is worn
create or replace function pg_temp.worn(p_from text, p_give text) returns text language plpgsql as $$ declare n int := nextval('pg_temp.worn_n'); begin
  perform pg_temp.member(n, p_from), public.ms_grant(pg_temp.uid(n), p_give); return pg_temp.wears(n); end $$;
create temp sequence worn_n start 2000;
select pg_temp.ok('a common icon never replaces an icon outside the sets', (select bool_and(pg_temp.worn(w, g) = w) from unnest(array['c-wallgo', 'dev-founder', 'hm-hard', 'm2048', 'ev-share', 'rw-throne', 'tw-100']) w, unnest(array['pg-clear', 'pg-c', 'pg-lock', 'pg-ends']) g));
select pg_temp.ok('no EP.3 icon replaces a better one of any set, and a better one is put on', (select bool_and(pg_temp.worn(w, g) = case when public.ms_icon_rank(g) > public.ms_icon_rank(w) then g else w end)
  from (select p || t w from unnest(array['pc-', 'pm-', 'pg-']) p, unnest(string_to_array('clear c b true a s r10 r3 r2 r1', ' ')) t union all select unnest(array['pm-map', 'pm-ends', 'pm-star', 'pg-lock', 'pg-ends', 'pg-full'])) w,
       (select 'pg-' || unnest(string_to_array('clear c b true a s r10 r3 r2 r1 lock full ends', ' ')) g) g where w <> g));
select pg_temp.ok('a plain stone gives way', (select bool_and(pg_temp.worn(w, 'pg-clear') = 'pg-clear') from unnest(array['black', 'white', 'red', 'blue']) w));
select pg_temp.ok('the developer''s stone stays on whatever comes', pg_temp.worn('dev-founder', 'pg-r1') = 'dev-founder');

-- the board
update public.ms_runs set ranked = false where episode = 'ep3';
select pg_temp.member(100 + i), pg_temp.play(100 + i, 'ep3', 'true', jsonb_build_object('ranked', true, 'score', 1000 - i * 10, 'hints', '{"x":9}'::jsonb)) from generate_series(1, 12) i;
select public.refresh_ms_tops();
select pg_temp.ok('places 1, 2, 3, 4–10 and no more', (select string_agg(coalesce((select substr(icon, 4) from public.profile_icons where user_id = pg_temp.uid(100 + i) and icon ~ '^pg-r' and revoked_at is null), '-'), ' ' order by i) = 'r1 r2 r3 r10 r10 r10 r10 r10 r10 r10 - -' from generate_series(1, 12) i));
select pg_temp.ok('a place is worn', pg_temp.wears(101) = 'pg-r1' and pg_temp.wears(110) = 'pg-r10' and pg_temp.wears(111) = 'pg-true');
select pg_temp.member(100), pg_temp.play(100, 'ep3', 'true', '{"ranked":true,"score":2000,"hints":{"x":9}}');
select public.refresh_ms_tops();
select pg_temp.ok('overtaken: everyone moves down one', pg_temp.wears(100) = 'pg-r1' and pg_temp.wears(101) = 'pg-r2' and pg_temp.wears(102) = 'pg-r3' and pg_temp.wears(103) = 'pg-r10');
select pg_temp.ok('out of the ten: the place is gone, the best icon left is worn', pg_temp.has(110) = 'pg-b pg-clear pg-true' and pg_temp.wears(110) = 'pg-true');
select pg_temp.ok('one holder a place', (select count(*) = 3 from public.profile_icons where icon in ('pg-r1', 'pg-r2', 'pg-r3') and revoked_at is null));

-- what the game reads
select set_config('request.jwt.claims', json_build_object('sub', pg_temp.uid(100), 'role', 'authenticated')::text, true);
set local role authenticated;
select pg_temp.ok('ms_records lists the episode''s own set', public.ms_records('ep3') -> 'icons' = '["pg-b","pg-clear","pg-r1","pg-true"]' and public.ms_records('ep2') -> 'icons' = '[]' and public.ms_records('ep1') -> 'icons' = '[]');
reset role;
select pg_temp.ok('ms_result too', (select public.ms_result(r) -> 'icons' = '["pg-b","pg-clear","pg-r1","pg-true"]' from public.ms_runs r where user_id = pg_temp.uid(100)));
select pg_temp.ok('who may call what is unchanged', not exists (select 1 from defs d join pg_proc p on p.oid = d.sig::regprocedure where p.proacl::text is distinct from d.acl));
select pg_temp.ok('ms_grade and ms_rank_rows are untouched', (select count(*) = 2 from defs d where d.sig ~ 'ms_grade|ms_rank_rows' and md5(pg_get_functiondef(d.sig::regprocedure)) = d.h));
select pg_temp.member(200, 'pm-true'), pg_temp.play(200, 'ep3', 'true', '{}');
select pg_temp.ok('(for the undo) an EP.2 icon gave way to EP.3''s', pg_temp.wears(200) = 'pg-true');
