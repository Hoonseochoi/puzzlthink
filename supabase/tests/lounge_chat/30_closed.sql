-- 20280101001600_lounge_closed.sql, on a copy of the live schema (never the live database):
--   docker exec supabase-db mkdir -p /tmp/lt/tests/lounge_chat /tmp/lt/migrations
--   docker cp supabase/tests/lounge_chat/30_closed.sql supabase-db:/tmp/lt/tests/lounge_chat/
--   docker cp supabase/migrations/20280101001600_lounge_closed.sql supabase-db:/tmp/lt/migrations/
--   docker exec supabase-db psql -U postgres -d ms_test -v ON_ERROR_STOP=1 -f /tmp/lt/tests/lounge_chat/30_closed.sql
-- One transaction, rolled back.
begin;
insert into auth.users (id, instance_id, aud, role, email) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'lounge-a@test.invalid'),
  ('00000000-0000-4000-8000-0000000000a2', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'lounge-b@test.invalid');
insert into public.profiles (id, nickname) values ('00000000-0000-4000-8000-0000000000a1', 'loungeA'), ('00000000-0000-4000-8000-0000000000a2', 'loungeB')
  on conflict (id) do update set nickname = excluded.nickname;
create function pg_temp.act(u text) returns void language sql as $$ select set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true) $$;
create function pg_temp.ok(label text, pass boolean) returns void language plpgsql as $$ begin if pass is not true then raise exception 'FAIL %', label; end if; raise notice 'pass %', label; end $$;

-- before: a message goes through
select pg_temp.act('00000000-0000-4000-8000-0000000000a1');
select pg_temp.ok('open: message accepted', (public.lounge_send('hello there everyone', null)->>'ok')::boolean);
create temp table before as select count(*) n, max(id) id from public.lounge_messages;

\ir ../../migrations/20280101001600_lounge_closed.sql
\ir ../../migrations/20280101001600_lounge_closed.sql

-- after: refused, nothing stored, nothing logged
select pg_temp.act('00000000-0000-4000-8000-0000000000a2');
do $$ declare st text; begin
  begin perform public.lounge_send('is anyone still here', null); st := 'sent';
  exception when others then st := sqlstate || ' ' || sqlerrm; end;
  perform pg_temp.ok('closed: refused (' || st || ')', st = 'P0001 lounge closed');
end $$;
select pg_temp.ok('closed: nothing stored', (select count(*) from public.lounge_messages) = (select n from before));
select pg_temp.ok('closed: nothing logged', not exists (select 1 from public.lounge_send_log where user_id = '00000000-0000-4000-8000-0000000000a2'));
select pg_temp.ok('old tabs still read', jsonb_array_length(public.lounge_state()->'messages') = (select n from before));
select pg_temp.ok('reports still work', (public.lounge_report((select id from before))->>'ok')::boolean);
select pg_temp.ok('word filter still works', public.lounge_check('010-1234-5678', false) = 'phone');
delete from auth.users where id = '00000000-0000-4000-8000-0000000000a1';
select pg_temp.ok('account deletion takes the messages', not exists (select 1 from public.lounge_messages where user_id = '00000000-0000-4000-8000-0000000000a1'));

-- undo line
drop trigger lounge_closed on public.lounge_messages;
select pg_temp.act('00000000-0000-4000-8000-0000000000a2');
select pg_temp.ok('undo: open again', (public.lounge_send('is anyone still here', null)->>'ok')::boolean);
rollback;
