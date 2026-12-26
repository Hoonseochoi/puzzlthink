-- Tests of 20280101002900_job_login_funnel.sql and 20280101003000_job_pdf_bucket.sql. Only on the ms_test copy, never on
-- live. One transaction, rolled back. From the repository's root:
--   (echo 'begin;'; for f in 20280101002900_job_login_funnel 20280101003000_job_pdf_bucket; do
--      grep -vxE 'begin;|commit;' supabase/migrations/$f.sql; done; cat scripts/job-think/sql/login-funnel.test.sql; echo 'rollback;') \
--   | docker exec -i supabase-db psql -U postgres -d ms_test -v ON_ERROR_STOP=1 -q
do $$ begin if current_database() <> 'ms_test' then raise exception 'tests run in ms_test only'; end if; end $$;

create function pg_temp.eq(what text, got anyelement, want anyelement) returns void language plpgsql as $$
begin if got is distinct from want then raise exception 'FAIL %: got %, want %', what, got, want; end if; raise notice 'ok  %', what; end $$;
create function pg_temp.n(s text, e text) returns int language sql as $$ select coalesce((select count from public.job_login_daily where source = s and event = e and day = (now() at time zone 'Asia/Seoul')::date), 0) $$;
create function pg_temp.be(who uuid) returns void language sql as $$
  select set_config('request.jwt.claims', case when who is null then '{"role":"anon"}' else json_build_object('sub', who, 'role', 'authenticated')::text end, true),
         set_config('request.jwt.claim.sub', coalesce(who::text, ''), true) $$;

-- a: first sign-in just now. b: an old member coming back. c: made an hour ago in one go, still "first" by the two times.
insert into auth.users (id, aud, role, created_at, last_sign_in_at) values
  ('00000000-0000-4000-8000-00000000000a', 'authenticated', 'authenticated', now() - interval '3 seconds', now()),
  ('00000000-0000-4000-8000-00000000000b', 'authenticated', 'authenticated', now() - interval '40 days', now()),
  ('00000000-0000-4000-8000-00000000000c', 'authenticated', 'authenticated', now() - interval '60 minutes', now() - interval '59 minutes');

-- A guest
select pg_temp.be(null); set local role anon;
select public.job_login_count('shown', 'job_print'), public.job_login_count('shown', 'job_print'), public.job_login_count('tapped', 'job_print');
select public.job_login_count('signed_in', 'job_print'), public.job_login_count('printed', 'job_print'), public.job_login_count('downloaded', 'job_pdf');
select public.job_login_count('shown', 'job_member'), public.job_login_count('shown', 'nobody'), public.job_login_count('signed_in_new', 'job_pdf'), public.job_login_count(null, null);
reset role;
select pg_temp.eq('guest: shown twice', pg_temp.n('job_print', 'shown'), 2), pg_temp.eq('guest: tapped', pg_temp.n('job_print', 'tapped'), 1);
select pg_temp.eq('guest: nothing else counted', (select count(*)::int from public.job_login_daily where day = (now() at time zone 'Asia/Seoul')::date), 2);

-- A new member, one coming back, and an account that is an hour old
select pg_temp.be('00000000-0000-4000-8000-00000000000a'); set local role authenticated;
select public.job_login_count('signed_in', 'job_print'), public.job_login_count('printed', 'job_print');
reset role; select pg_temp.be('00000000-0000-4000-8000-00000000000b'); set local role authenticated;
select public.job_login_count('signed_in', 'job_pdf'), public.job_login_count('downloaded', 'job_pdf'), public.job_login_count('printed', 'job_member'), public.job_login_count('signed_in', 'job_member');
reset role; select pg_temp.be('00000000-0000-4000-8000-00000000000c'); set local role authenticated;
select public.job_login_count('signed_in', 'job_records');
reset role;
select pg_temp.eq('new member', pg_temp.n('job_print', 'signed_in_new'), 1), pg_temp.eq('new member printed', pg_temp.n('job_print', 'printed'), 1);
select pg_temp.eq('returning member', pg_temp.n('job_pdf', 'signed_in_returning'), 1), pg_temp.eq('returning, downloaded', pg_temp.n('job_pdf', 'downloaded'), 1), pg_temp.eq('returning is not new', pg_temp.n('job_pdf', 'signed_in_new'), 0);
select pg_temp.eq('signed in already: printed', pg_temp.n('job_member', 'printed'), 1), pg_temp.eq('signed in already: no sign-in', pg_temp.n('job_member', 'signed_in_returning'), 0);
select pg_temp.eq('an hour-old account is not new', pg_temp.n('job_records', 'signed_in_returning'), 1);

-- The report: days, sources, columns
insert into public.job_login_daily values ((now() at time zone 'Asia/Seoul')::date - 1, 'job_print', 'shown', 7), ((now() at time zone 'Asia/Seoul')::date - 2, 'job_print', 'shown', 9);
set local role service_role;
select pg_temp.eq('report: today only', (select count(distinct day)::int from public.job_login_funnel(1)), 1);
select pg_temp.eq('report: two days', (select array_agg(distinct shown order by shown) from public.job_login_funnel(2) where source = 'job_print'), array[2, 7]);
select pg_temp.eq('report: a row', (select row(shown, tapped, signed_in_new, signed_in_returning, printed, downloaded)::text from public.job_login_funnel(1) where source = 'job_print'), '(2,1,1,0,1,0)');
reset role;

-- Nothing is readable by clients
select pg_temp.eq('clients cannot run the report', has_function_privilege('anon', 'public.job_login_funnel(integer)', 'execute') or has_function_privilege('authenticated', 'public.job_login_funnel(integer)', 'execute'), false);
select pg_temp.eq('clients cannot read the table', has_table_privilege('anon', 'public.job_login_daily', 'select') or has_table_privilege('authenticated', 'public.job_login_daily', 'select, insert, update, delete'), false);

-- A member is limited to 40 an hour
select pg_temp.be('00000000-0000-4000-8000-00000000000b'); set local role authenticated;
select count(public.job_login_count('downloaded', 'job_member')) from generate_series(1, 60);
reset role;
select pg_temp.eq('limit per member', pg_temp.n('job_member', 'downloaded') between 30 and 40, true);

-- The bucket: private, read by members, written by nobody
insert into storage.objects (bucket_id, name) values ('job-pdf', 'gsat-mock-1.pdf');
insert into storage.buckets (id, name, public) values ('zz-other', 'zz-other', false);
insert into storage.objects (bucket_id, name) values ('zz-other', 'secret.pdf');
select pg_temp.eq('bucket is private', (select public from storage.buckets where id = 'job-pdf'), false);
select pg_temp.be(null); set local role anon;
select pg_temp.eq('guest sees no file', (select count(*)::int from storage.objects), 0);
reset role; select pg_temp.be('00000000-0000-4000-8000-00000000000b'); set local role authenticated;
select pg_temp.eq('member sees this bucket only', (select string_agg(bucket_id || '/' || name, ',') from storage.objects), 'job-pdf/gsat-mock-1.pdf');
do $$ begin insert into storage.objects (bucket_id, name) values ('job-pdf', 'x.pdf'); raise exception 'FAIL member could write';
exception when insufficient_privilege then raise notice 'ok  member cannot write'; end $$;
with d as (update storage.objects set name = 'y.pdf' where bucket_id = 'job-pdf' returning 1) select pg_temp.eq('member cannot rename', (select count(*)::int from d), 0);
reset role;
