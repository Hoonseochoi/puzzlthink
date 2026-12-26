-- Tests of 20280101003100_job_mock_rounds.sql: a member's full and half-right paper of every round is counted by the
-- server as the questions say. Only on the ms_test copy, never on live. One transaction, rolled back. From the root:
--   (echo 'begin;'; for f in 20280101002800_job_mock 20280101003100_job_mock_rounds; do
--      grep -vxE 'begin;|commit;' supabase/migrations/$f.sql; done; cat scripts/job-think/sql/mock-rounds.test.sql; echo 'rollback;') \
--   | docker exec -i supabase-db psql -U postgres -d ms_test -v ON_ERROR_STOP=1 -q
do $$ begin if current_database() <> 'ms_test' then raise exception 'tests run in ms_test only'; end if; end $$;

do $$
declare k public.job_mock_keys; uid uuid; run uuid; r jsonb; n int; odd int[];
begin
  if (select count(*) from public.job_mock_keys) <> 10 then raise exception 'FAIL: % mocks', (select count(*) from public.job_mock_keys); end if;
  select id into uid from public.profiles limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  for k in select * from public.job_mock_keys order by mock loop
    n := cardinality(k.answers);
    if n <> (select sum(s) from unnest(k.sizes) s) then raise exception 'FAIL %: sizes', k.mock; end if;
    if n <> (case when k.mock like 'gsat%' then 50 else 30 end) then raise exception 'FAIL %: % questions', k.mock, n; end if;
    run := public.job_mock_start(k.mock);
    r := public.job_mock_finish(run, k.answers::int[]);
    if (r ->> 'score')::int <> n or (r ->> 'total')::int <> n then raise exception 'FAIL % full: %', k.mock, r; end if;
    -- every second answer moved to another place
    select array_agg(case when i % 2 = 0 then (a + 1) % 5 else a end order by i) into odd from unnest(k.answers) with ordinality t(a, i);
    run := public.job_mock_start(k.mock);
    r := public.job_mock_finish(run, odd);
    if (r ->> 'score')::int <> (n + 1) / 2 then raise exception 'FAIL % half: %', k.mock, r; end if;
    raise notice 'ok  %: % questions', k.mock, n;
  end loop;
end $$;
