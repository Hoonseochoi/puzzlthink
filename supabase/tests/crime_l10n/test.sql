create or replace function pg_temp.ok(p_name text, p_ok boolean) returns void language plpgsql as $$ begin raise notice '% %', case when p_ok then 'PASS' else 'FAIL' end, p_name; end $$;
create or replace function pg_temp.say(ko text, en text) returns void language sql as $$ insert into public.ms_l10n (episode, lang, k, txt) values ('zz', 'en', md5(ko), en) $$;
insert into auth.users (id, email) values ('00000000-0000-4000-8000-0000000000a1', 'l10n-a@example.test'), ('00000000-0000-4000-8000-0000000000a2', 'l10n-b@example.test');
create or replace function public.ms_episode_open(p_episode text) returns boolean language sql stable security definer set search_path to 'public' as $$ select true $$;
insert into public.ms_episodes (id, start_tokens, key, endings) values ('zz', 2, '{}', '{}');
insert into public.ms_locks (episode, id, kind, answers, reveal, hints, wrong_ms, free_wrongs, scores) values
  ('zz', 'gate', 'word', '{사과}', '{"grant":["c1"],"toast":"문이 열렸다","clues":[{"id":"c1","title":"쪽지","kind":"note","lines":["안녕","plain"],"n":3,"flag":true,"none":null}]}', '["첫 힌트","둘째 힌트"]', 30000, 0, '{"배":{"p":40,"r":2}}'),
  ('zz', 'num', 'digits', '{1234}', '{"grant":[],"toast":"딸깍"}', '["숫자"]', 30000, 0, null);
select pg_temp.say('문이 열렸다', 'The door opens'), pg_temp.say('쪽지', 'A note'), pg_temp.say('안녕', 'Hello'), pg_temp.say('첫 힌트', 'First hint');
select pg_temp.ok('missing lists what has no text yet', (select array_agg(x order by x) from public.ms_l10n_missing('zz', 'en') x) = (select array_agg(x order by x) from unnest(array['둘째 힌트','딸깍','숫자']) x));
insert into public.ms_l10n_words values ('zz', 'en', 'gate', 'apple', '사과'), ('zz', 'en', 'gate', 'pear', '배');
select pg_temp.ok('not ready before the seed says so', not public.ms_lang_ready('zz', 'en'));
insert into public.ms_l10n_ready (episode, lang) values ('zz', 'en');
select pg_temp.ok('ready after', public.ms_lang_ready('zz', 'en') and not public.ms_lang_ready('zz', 'ja') and not public.ms_lang_ready('ep1', 'en'));

create temp table t (run uuid, v jsonb); grant all on t to anon, authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
set local role authenticated;
insert into t select (v ->> 'run')::uuid, v from (select public.ms_in_lang('en', 'ms_start', '{"p_episode":"zz","p_fresh":false}') v) x;
select pg_temp.ok('start gives a run', (select run is not null from t));
select pg_temp.ok('the other language is the same run', (select public.ms_start('zz', false) ->> 'run' = run::text from t));
-- a wrong word: the same count, the same penalty, the lock's own closeness
update t set v = public.ms_in_lang('en', 'ms_try', jsonb_build_object('p_run', run, 'p_lock', 'gate', 'p_code', ' Pear! '));
select pg_temp.ok('a near word scores as its Korean word', (select v -> 'score' = '{"p":40,"r":2}' and v -> 'ok' = 'false' and (v ->> 'penalty_ms')::int = 30000 and v #>> '{wrongs,gate}' = '1' from t));
reset role; update public.ms_runs set wrong_at = null where episode = 'zz'; set local role authenticated;
update t set v = public.ms_in_lang('en', 'ms_try', jsonb_build_object('p_run', run, 'p_lock', 'gate', 'p_code', 'banana'));
select pg_temp.ok('an unknown word is a wrong word', (select v -> 'ok' = 'false' and v #>> '{wrongs,gate}' = '2' and (v #>> '{score,p}')::int < 20 from t));
update t set v = public.ms_in_lang('en', 'ms_try', jsonb_build_object('p_run', run, 'p_lock', 'gate', 'p_code', 'apple'));
select pg_temp.ok('the 1.5 s gap holds here too', (select v ->> 'error' = 'slow' from t));
reset role; update public.ms_runs set wrong_at = null where episode = 'zz'; set local role authenticated;
update t set v = public.ms_in_lang('en', 'ms_try', jsonb_build_object('p_run', run, 'p_lock', 'gate', 'p_code', 'Ap-ple'));
select pg_temp.ok('the right word opens it, in English', (select v -> 'ok' = 'true' and v #>> '{reveal,toast}' = 'The door opens' and v #> '{reveal,clues,0}' = '{"id":"c1","title":"A note","kind":"note","lines":["Hello","plain"],"n":3,"flag":true,"none":null}' from t));
select pg_temp.ok('Korean sees the same run in Korean', (select public.ms_state(run) #>> '{reveals,gate,toast}' = '문이 열렸다' and public.ms_state(run) -> 'solved' = '["gate"]' from t));
select pg_temp.ok('nothing but the words differs', (select public.ms_l10n_same from (select (public.ms_in_lang('en', 'ms_state', jsonb_build_object('p_run', run)) - 'reveals' - 'active_ms') = (public.ms_state(run) - 'reveals' - 'active_ms') as ms_l10n_same from t) public));
select pg_temp.ok('a string without a text stays Korean', (select public.ms_in_lang('en', 'ms_try', jsonb_build_object('p_run', run, 'p_lock', 'num', 'p_code', '1234')) #>> '{reveal,toast}' = '딸깍' from t));
select pg_temp.ok('the word table is not a way around the Korean lock', (select public.ms_in_lang('en', 'ms_try', jsonb_build_object('p_run', run, 'p_lock', 'nope', 'p_code', 'apple')) ->> 'error' = 'lock' from t));
-- another member cannot reach the run through this door
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a2","role":"authenticated"}', true);
select pg_temp.ok('someone else''s run stays closed', (select coalesce(public.ms_in_lang('en', 'ms_state', jsonb_build_object('p_run', run)), 'null') is not distinct from coalesce(public.ms_state(run), 'null') and public.ms_in_lang('en', 'ms_state', jsonb_build_object('p_run', run)) ->> 'solved' is null from t));
create or replace function pg_temp.refused(q text) returns boolean language plpgsql as $$ begin execute q; return false; exception when others then return true; end $$;
select pg_temp.ok('only the game''s calls', pg_temp.refused($q$select public.ms_in_lang('en', 'ms_l10n_missing', '{}')$q$) and pg_temp.refused($q$select public.ms_in_lang('en', 'pg_sleep', '{}')$q$));
select pg_temp.ok('the tables and helpers are closed to players', pg_temp.refused('select * from public.ms_l10n') and pg_temp.refused('select * from public.ms_l10n_words') and pg_temp.refused('select * from public.ms_l10n_ready') and pg_temp.refused($q$select public.ms_l10n_say('zz','en','"안녕"')$q$) and pg_temp.refused($q$select public.ms_l10n_missing('zz','en')$q$));
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select pg_temp.ok('a guest cannot skip or redo through it', (select pg_temp.refused(format($q$select public.ms_in_lang('en', 'ms_skip', '{"p_run":"%s","p_dry":true}')$q$, run)) and pg_temp.refused(format($q$select public.ms_in_lang('en', 'ms_redo', '{"p_run":"%s"}')$q$, run)) from t));
reset role;
-- turned off (or not whole yet), the door answers in Korean
delete from public.ms_l10n_ready where episode = 'zz';
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-0000000000a1","role":"authenticated"}', true);
set local role authenticated;
select pg_temp.ok('turned off, the door answers in Korean', (select public.ms_in_lang('en', 'ms_state', jsonb_build_object('p_run', run)) #>> '{reveals,gate,toast}' = '문이 열렸다' from t));
reset role;
