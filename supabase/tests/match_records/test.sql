-- 내 대전 기록 / 복기 (20280101002100_match_records.sql). Run on ms_test ONLY through run.sh (begin; migration; this file; rollback).
\set QUIET on
\pset tuples_only on
grant usage on schema public, auth to authenticated, anon;

-- a = plays, b = somebody else, c = never played, d = thousands of rows
insert into auth.users (id, email) select ('00000000-0000-0000-0000-0000000ec0a' || n)::uuid, null from generate_series(1, 4) n;
insert into public.profiles (id, nickname) select ('00000000-0000-0000-0000-0000000ec0a' || n)::uuid, 'mr-test-' || n from generate_series(1, 4) n on conflict (id) do nothing;
set local session_replication_role = replica; -- plain rows: no result triggers
insert into public.game_results (id, user_id, game, mode, result, detail, played_at)
select ('00000000-0000-0000-0001-' || lpad(x.n::text, 12, '0'))::uuid, '00000000-0000-0000-0000-0000000ec0a1', x.game, x.mode, x.result, x.detail::jsonb, now() - x.n * interval '1 minute' from (values
  (1, 'janggi', 'ai', 'win',  '{"difficulty": "hard", "moves": 31, "reason": "capture"}'),
  (2, 'janggi', 'ai', 'win',  '{"difficulty": "hard"}'),
  (3, 'wallgo2', 'friend', 'loss', '{"open": true, "vs": ["00000000-0000-0000-0000-0000000ec0a2"], "gid": "secretgid", "code": "ROOM"}'),
  (4, 'janggi', 'friend', 'win', '{"vs": ["00000000-0000-0000-0000-0000000ec0a2"]}'),
  (5, 'janggi', 'ai', 'draw', '{"difficulty": "easy"}'),
  (6, 'janggi', 'ai', 'win',  '{"difficulty": "hell", "replay": [[0,1]]}'),
  (7, 'janggi', 'ai', 'win',  '{"difficulty": "hell"}'),
  (8, 'janggi', 'ai', 'win',  '{"difficulty": "easy"}'),
  (9, 'janggi', 'ai', 'win',  '{"difficulty": "easy", "voided": true}'),
  (10, 'masyu', 'solo', 'win', '{}'),
  (11, 'janggi', 'ai', 'loss', '{}'),
  (60, 'janggi', 'ai', 'loss', '{"difficulty": "easy"}')) x(n, game, mode, result, detail);
insert into public.game_results (id, user_id, game, mode, result, detail, played_at) values
  ('00000000-0000-0000-0002-000000000001', '00000000-0000-0000-0000-0000000ec0a2', 'janggi', 'friend', 'loss', '{"vs": ["00000000-0000-0000-0000-0000000ec0a1"]}', now());
insert into public.game_results (id, user_id, game, mode, result, detail, played_at)
select gen_random_uuid(), '00000000-0000-0000-0000-0000000ec0a4', (array['janggi','wallgo','wallgo2','flip_omok','color_link_duel'])[1 + n % 5], (array['ai','friend'])[1 + n % 2],
       (array['win','loss','draw','win'])[1 + (n * 7) % 4], jsonb_build_object('difficulty', (array['easy','normal','hard'])[1 + n % 3]), now() - n * interval '3 seconds' from generate_series(1, 6000) n;
set local session_replication_role = origin;
analyze public.game_results;

create schema mr_test;
create function mr_test.say(ok boolean, name text, extra text default '') returns void language plpgsql as $$ begin raise notice '% % %', case when ok then 'PASS' else 'FAIL' end, name, extra; end $$;
create function mr_test.act(u text) returns void language sql as $$ select set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u, 'role', 'authenticated')::text end, true) $$;
create function mr_test.r(n int) returns uuid language sql as $$ select ('00000000-0000-0000-0001-' || lpad(n::text, 12, '0'))::uuid $$;

-- ── who may call what ──
do $$
declare f text;
begin
  foreach f in array array['my_match_save(uuid,text,jsonb)','my_match_summary()','my_match_list(text,text,timestamptz,uuid,integer)','my_match_moves(uuid)'] loop
    perform mr_test.say(has_function_privilege('authenticated', 'public.' || f, 'execute') and not has_function_privilege('anon', 'public.' || f, 'execute'), 'members only: ' || f);
  end loop;
  perform mr_test.say(not has_table_privilege('authenticated', 'public.match_moves', 'select,insert,update,delete') and not has_table_privilege('anon', 'public.match_moves', 'select,insert,update,delete'), 'the table itself is closed');
end $$;

-- ── as a, with the member's own role ──
select mr_test.act('00000000-0000-0000-0000-0000000ec0a1') \g /dev/null
grant usage on schema mr_test to authenticated;
set local role authenticated;
do $$
declare v jsonb; j jsonb; n int; r record; ids uuid[] := '{}'; pat timestamptz; pid uuid; pages int := 0;
begin
  v := public.my_match_summary(); j := v -> 'games' -> 0;
  perform mr_test.say(v ->> 'best' = '3' and v -> 'streak' = '{"result": "win", "n": 2}', 'overall streak and best', (v -> 'streak')::text || (v ->> 'best'));
  perform mr_test.say(v -> 'form' = '["win","win","loss","win","draw","win","win","win","loss","loss"]', 'last ten, newest first', (v -> 'form')::text);
  perform mr_test.say(j ->> 'game' = 'janggi' and (j ->> 'n')::int = 9 and jsonb_array_length(v -> 'games') = 2, 'per game: no solo, no voided', j ->> 'n');
  perform mr_test.say(j -> 'streak' = '{"result": "win", "n": 3}' and j ->> 'best' = '3', 'janggi streak ignores other games, a draw ends it', (j -> 'streak')::text);
  select sum((k ->> 'w')::int + (k ->> 'l')::int + (k ->> 'd')::int) into n from jsonb_array_elements(j -> 'kinds') k;
  perform mr_test.say(n = 9 and j -> 'kinds' @> '[{"kind":"ai","level":"hard","w":2,"l":0,"d":0},{"kind":"ai","level":"hell","w":2},{"kind":"ai","level":"easy","w":1,"l":1,"d":1},{"kind":"ai","level":null,"l":1},{"kind":"friend","level":null,"w":1}]', 'split by level and kind');
  perform mr_test.say(v -> 'games' -> 1 -> 'kinds' = '[{"kind":"open","level":null,"w":0,"l":1,"d":0}]', 'matched games apart from friends');

  -- pages of three, no gap and no repeat
  loop
    n := 0;
    for r in select * from public.my_match_list(null, null, pat, pid, 3) loop ids := ids || r.id; pat := r.at; pid := r.id; n := n + 1; end loop;
    pages := pages + 1; exit when n = 0 or pages > 9;
  end loop;
  perform mr_test.say(cardinality(ids) = 10 and (select count(distinct x) from unnest(ids) x) = 10, 'pages join up', cardinality(ids)::text);
  select jsonb_agg(to_jsonb(l)) into v from public.my_match_list() l;
  perform mr_test.say(v::text !~ 'ec0a|secretgid|ROOM|"vs"|"gid"', 'no account id, room or match id in the list');
  perform mr_test.say(v -> 0 -> 'detail' = '{"difficulty":"hard","moves":31,"reason":"capture"}', 'one-line detail', (v -> 0 -> 'detail')::text);
  perform mr_test.say((select array_agg(l.id) from public.my_match_list() l where l.replay) = array[mr_test.r(6)], 'an old 매우 어려움 win can be replayed, others not');
  perform mr_test.say((select count(*) from public.my_match_list('janggi', 'ai')) = 8 and (select count(*) from public.my_match_list(null, 'open')) = 1 and (select count(*) from public.my_match_list('wallgo2', 'ai')) = 0, 'filters');

  -- saving
  perform mr_test.say(public.my_match_save(mr_test.r(1), 'janggi', '{"v":1,"m":[1,2]}'), 'my fresh result takes its moves');
  perform public.my_match_save(mr_test.r(1), 'janggi', '{"v":1,"m":[9]}');
  v := public.my_match_moves(mr_test.r(1));
  perform mr_test.say(v -> 'moves' = '{"v":1,"m":[1,2]}' and v ->> 'result' = 'win' and v -> 'legacy' = 'null', 'read back; a second save changes nothing', (v -> 'moves')::text);
  perform mr_test.say(public.my_match_moves(mr_test.r(6)) -> 'legacy' = '[[0,1]]', 'old replay comes back as legacy');
  v := public.my_match_moves(mr_test.r(2));
  perform mr_test.say(v ->> 'id' = mr_test.r(2)::text and v -> 'moves' = 'null' and v -> 'legacy' = 'null', 'my game without moves: the game, no moves');
  perform mr_test.say(not public.my_match_save(mr_test.r(60), 'janggi', '{"v":1}'), 'refused: an old result');
  perform mr_test.say(not public.my_match_save(mr_test.r(2), 'wallgo', '{"v":1}'), 'refused: another game than the result');
  perform mr_test.say(not public.my_match_save(mr_test.r(10), 'masyu', '{"v":1}'), 'refused: a game without replay');
  perform mr_test.say(not public.my_match_save(mr_test.r(2), 'janggi', '[1]'), 'refused: not an object');
  perform mr_test.say(not public.my_match_save(mr_test.r(2), 'janggi', jsonb_build_object('m', repeat('x', 17000))), 'refused: too big');
  perform mr_test.say(not public.my_match_save('00000000-0000-0000-0002-000000000001', 'janggi', '{"v":1}'), 'refused: somebody else''s result');
  begin perform 1 from public.match_moves; perform mr_test.say(false, 'direct read'); exception when insufficient_privilege then perform mr_test.say(true, 'direct read refused'); end;
end $$;
reset role;

-- ── as b: nothing of a's ──
select mr_test.act('00000000-0000-0000-0000-0000000ec0a2') \g /dev/null
set local role authenticated;
do $$
begin
  perform mr_test.say(public.my_match_moves(mr_test.r(1)) is null and public.my_match_moves(mr_test.r(6)) is null, 'b cannot open a''s moves');
  perform mr_test.say((select count(*) from public.my_match_list()) = 1 and jsonb_array_length(public.my_match_summary() -> 'games') = 1, 'b sees only b''s own game');
end $$;
reset role;

-- ── c never played; nobody signed in ──
select mr_test.act('00000000-0000-0000-0000-0000000ec0a3') \g /dev/null
do $$ begin perform mr_test.say(public.my_match_summary() = '{"streak": null, "best": 0, "form": [], "games": []}', 'a member without games', public.my_match_summary()::text); end $$;
select mr_test.act(null) \g /dev/null
do $$ begin
  perform mr_test.say(public.my_match_summary() = '{"error": "login"}' and (select count(*) from public.my_match_list()) = 0 and public.my_match_moves(mr_test.r(1)) is null and not public.my_match_save(mr_test.r(2), 'janggi', '{"v":1}'), 'signed out: nothing');
end $$;

-- ── d: the newest 50 stay, and 6,000 rows are quick ──
select mr_test.act('00000000-0000-0000-0000-0000000ec0a4') \g /dev/null
do $$
declare x record; first uuid; last uuid; t timestamptz; a numeric; b numeric; c numeric; n int;
begin
  for x in select id, game from public.game_results where user_id = '00000000-0000-0000-0000-0000000ec0a4' order by played_at desc limit 53 loop
    perform public.my_match_save(x.id, x.game, '{"v":1}'); first := coalesce(first, x.id); last := x.id;
  end loop;
  perform mr_test.say((select count(*) from public.match_moves where user_id = '00000000-0000-0000-0000-0000000ec0a4') = 50 and public.my_match_moves(first) -> 'moves' = 'null' and public.my_match_moves(last) -> 'moves' <> 'null', 'only the 50 saved last are kept');
  perform mr_test.say((select count(*) from public.match_moves where user_id = '00000000-0000-0000-0000-0000000ec0a1') = 1, 'another member''s are left alone');
  t := clock_timestamp(); perform public.my_match_summary(); a := extract(epoch from clock_timestamp() - t) * 1000;
  t := clock_timestamp(); perform count(*) from public.my_match_list(); b := extract(epoch from clock_timestamp() - t) * 1000;
  t := clock_timestamp(); perform count(*) from public.my_match_list('wallgo', 'ai', now() - interval '4 hours', last); c := extract(epoch from clock_timestamp() - t) * 1000;
  perform mr_test.say(a < 250 and b < 50 and c < 50, 'speed with 6,000 games (ms)', format('summary %s, first page %s, deep filtered page %s', round(a), round(b, 1), round(c, 1)));
  select jsonb_array_length(public.my_match_summary() -> 'games') into n;
  perform mr_test.say((select sum((k ->> 'w')::int + (k ->> 'l')::int + (k ->> 'd')::int) from jsonb_array_elements(public.my_match_summary() -> 'games') g, jsonb_array_elements(g -> 'kinds') k) = 6000, 'all 6,000 counted');
end $$;

-- ── leaving the site ──
do $$ begin
  delete from public.game_results where id = mr_test.r(1);
  perform mr_test.say(not exists (select 1 from public.match_moves where result_id = mr_test.r(1)), 'moves go with their result');
  delete from public.profiles where id = '00000000-0000-0000-0000-0000000ec0a4';
  perform mr_test.say(not exists (select 1 from public.match_moves where user_id = '00000000-0000-0000-0000-0000000ec0a4'), 'and with the account');
end $$;
