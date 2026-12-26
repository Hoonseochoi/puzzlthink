-- 취업띵크 mock ranking (20280101002800_job_mock.sql). Run by run.sh inside one transaction on ms_test, rolled back.
create temp table t_out(ok boolean, what text);
create function pg_temp.t(p boolean, w text) returns void language sql as $$ insert into t_out values (coalesce(p, false), w) $$;
create function pg_temp.act(u uuid) returns void language sql as $$ select set_config('request.jwt.claims', case when u is null then '' else json_build_object('sub', u, 'role', 'authenticated')::text end, true), set_config('request.jwt.claim.sub', coalesce(u::text, ''), true) $$;
insert into auth.users(id, email) select ('00000000-0000-4000-8000-00000000000' || i)::uuid, 'job' || i || '@test.invalid' from generate_series(1, 5) i;
insert into public.profiles(id, nickname, show_in_hall) select ('00000000-0000-4000-8000-00000000000' || i)::uuid, '시험' || i, i <> 4 from generate_series(1, 5) i
  on conflict (id) do update set nickname = excluded.nickname, show_in_hall = excluded.show_in_hall;

-- sits a mock: the first p_right answers right, the rest blank, taking p_sec seconds
create function pg_temp.sit(u int, p_mock text, p_right int, p_sec int) returns jsonb language plpgsql as $$
declare rid uuid; a int[];
begin
  perform pg_temp.act(('00000000-0000-4000-8000-00000000000' || u)::uuid);
  rid := public.job_mock_start(p_mock);
  update public.job_mock_runs set started_at = now() - make_interval(secs => p_sec) where id = rid;
  select array_agg(case when o <= p_right then x::int else -1 end order by o) into a from public.job_mock_keys k, unnest(k.answers) with ordinality y(x, o) where k.mock = p_mock;
  return public.job_mock_finish(rid, a) || jsonb_build_object('run', rid);
end $$;

do $$
declare r jsonb; b jsonb; rid uuid;
begin
  perform pg_temp.t((select cardinality(answers) = 50 and sizes = array[20, 30]::smallint[] and minutes = array[30, 30]::smallint[] from public.job_mock_keys where mock = 'gsat-1'), 'gsat key 50');
  perform pg_temp.t((select cardinality(answers) = 30 from public.job_mock_keys where mock = 'ncs-1'), 'ncs key 30');
  r := pg_temp.sit(1, 'gsat-1', 31, 3000);
  perform pg_temp.t((r->>'score')::int = 31 and (r->>'total')::int = 50 and (r->>'rank')::int = 1 and (r->>'counted')::boolean and (r->>'sec')::int between 3000 and 3001, 'first exam ranked 1: ' || r::text);
  perform pg_temp.t((select sections = array[20, 11]::smallint[] from public.job_mock_runs where id = (r->>'run')::uuid), 'score per section');
  perform pg_temp.t(public.job_mock_finish((r->>'run')::uuid, array_fill(-1, array[50])) = r - 'run', 'finishing again changes nothing');
  r := pg_temp.sit(2, 'gsat-1', 31, 2400);
  perform pg_temp.t((r->>'rank')::int = 1, 'same score, less time goes first');
  r := pg_temp.sit(3, 'gsat-1', 40, 90000);
  perform pg_temp.t((r->>'rank')::int = 1 and (r->>'sec')::int = 3600, 'time never passes the exam: ' || r::text);
  r := pg_temp.sit(1, 'gsat-1', 50, 3000);
  perform pg_temp.t((r->>'score')::int = 50 and not (r->>'counted')::boolean and (r->>'rank')::int = 3, 'a second sitting is kept but not ranked: ' || r::text);
  r := pg_temp.sit(4, 'gsat-1', 49, 3000);
  perform pg_temp.t(r->'rank' = 'null'::jsonb, 'hidden member is not ranked');
  r := pg_temp.sit(5, 'gsat-1', 50, 60);
  perform pg_temp.t(r->>'flag' = 'fast' and r->'rank' = 'null'::jsonb, 'too fast is not ranked');
  perform pg_temp.act('00000000-0000-4000-8000-000000000001');
  b := public.job_mock_board('gsat-1', 2);
  perform pg_temp.t((b->>'players')::int = 3 and jsonb_array_length(b->'rows') = 2 and b->'rows'->0->>'nickname' = '시험3' and (b->'me'->>'rank')::int = 3 and (b->'me'->>'me')::boolean and (b->>'average')::numeric = 34, 'board: ' || b::text);
  b := public.job_mock_mine();
  perform pg_temp.t(jsonb_array_length(b) = 2 and (select count(*) = 1 from jsonb_array_elements(b) x where (x->>'counted')::boolean and (x->>'score')::int = 31), 'my records: ' || b::text);
  -- someone else's run, wrong answers, not signed in
  rid := (select id from public.job_mock_runs where user_id = '00000000-0000-4000-8000-000000000002' limit 1);
  begin perform public.job_mock_finish(rid, array_fill(0, array[50])); perform pg_temp.t(false, 'another member''s run'); exception when others then perform pg_temp.t(sqlerrm = 'not_found', 'another member''s run'); end;
  rid := public.job_mock_start('gsat-1');
  begin perform public.job_mock_finish(rid, array_fill(0, array[49])); perform pg_temp.t(false, 'wrong length'); exception when others then perform pg_temp.t(sqlerrm = 'answers', 'wrong length'); end;
  begin perform public.job_mock_finish(rid, array_fill(9, array[50])); perform pg_temp.t(false, 'bad answer'); exception when others then perform pg_temp.t(sqlerrm = 'answers', 'bad answer'); end;
  begin perform public.job_mock_start('nope-1'); perform pg_temp.t(false, 'unknown mock'); exception when others then perform pg_temp.t(sqlerrm = 'not_found', 'unknown mock'); end;
  perform pg_temp.act(null);
  begin perform public.job_mock_start('gsat-1'); perform pg_temp.t(false, 'guest'); exception when others then perform pg_temp.t(sqlerrm = 'sign_in', 'guest'); end;
  b := public.job_mock_board('gsat-1');
  perform pg_temp.t((b->>'players')::int = 3 and b->'me' = 'null'::jsonb and not (b->'rows'->0->>'me')::boolean and b::text !~ '00000000-0000', 'a guest reads the board, no ids in it');
  perform pg_temp.t(public.job_mock_board('ncs-1')->'rows' = '[]'::jsonb, 'empty board');
  delete from auth.users where id = '00000000-0000-4000-8000-000000000003';
  perform pg_temp.t(not exists (select 1 from public.job_mock_runs where user_id = '00000000-0000-4000-8000-000000000003'), 'rows go with the account');
end $$;
select pg_temp.t(not has_table_privilege('anon', 'public.job_mock_runs', 'select') and not has_table_privilege('authenticated', 'public.job_mock_runs', 'insert') and not has_table_privilege('authenticated', 'public.job_mock_keys', 'select'), 'tables closed');
select pg_temp.t(not has_function_privilege('anon', 'public.job_mock_start(text)', 'execute') and not has_function_privilege('authenticated', 'public.job_mock_rows(text)', 'execute') and has_function_privilege('anon', 'public.job_mock_board(text, integer)', 'execute') and has_function_privilege('authenticated', 'public.job_mock_finish(uuid, integer[])', 'execute'), 'grants');
select case when ok then 'ok   ' else 'FAIL ' end || what from t_out;
select count(*) filter (where ok) || ' ok, ' || count(*) filter (where not ok) || ' failed' from t_out;
