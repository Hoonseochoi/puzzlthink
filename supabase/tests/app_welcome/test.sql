-- app-welcome gift and the "already reviewed" memory (20280101001100_app_welcome.sql). ms_test ONLY: see run.sh.
\set QUIET on
\pset tuples_only on
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000a9001', null), ('00000000-0000-0000-0000-0000000a9002', null),
  ('00000000-0000-0000-0000-0000000a9003', null), ('00000000-0000-0000-0000-0000000a9004', null),
  ('00000000-0000-0000-0000-0000000a9005', null);
create function pg_temp.act(p uuid) returns void language sql as $$
  select set_config('request.jwt.claim.sub', coalesce(p::text, ''), true),
         set_config('request.jwt.claims', case when p is null then '' else jsonb_build_object('sub', p, 'role', 'authenticated')::text end, true) $$;
create function pg_temp.u(n int) returns uuid language sql as $$ select ('00000000-0000-0000-0000-0000000a900' || n)::uuid $$;
create function pg_temp.ok(p text, b boolean) returns void language plpgsql as $$
  begin if b is not true then raise exception 'FAIL %', p; end if; raise notice 'PASS %', p; end $$;

-- signed out: refused, both by the grant and by the function itself
select pg_temp.ok('anon has no execute', not has_function_privilege('anon', 'public.app_welcome_claim()', 'execute')
  and not has_function_privilege('anon', 'public.app_review_state()', 'execute') and not has_function_privilege('anon', 'public.app_review_mark()', 'execute'));
select pg_temp.ok('members have execute', has_function_privilege('authenticated', 'public.app_welcome_claim()', 'execute')
  and has_function_privilege('authenticated', 'public.app_review_state()', 'execute') and has_function_privilege('authenticated', 'public.app_review_mark()', 'execute'));
select pg_temp.act(null);
do $$ begin
  begin perform public.app_welcome_claim(); raise exception 'FAIL signed-out claim went through';
  exception when others then if sqlerrm <> 'not signed in' then raise; end if; end;
  begin perform public.app_review_mark(); raise exception 'FAIL signed-out mark went through';
  exception when others then if sqlerrm <> 'not signed in' then raise; end if; end;
  raise notice 'PASS signed out refused';
end $$;
set local role anon;
do $$ begin
  begin perform public.app_welcome_claim(); raise exception 'FAIL anon role claim went through';
  exception when insufficient_privilege then raise notice 'PASS anon role refused'; end;
end $$;
reset role;

-- member 1: nothing yet → granted once, worn, shown once by the unlock popup
select pg_temp.act(pg_temp.u(1));
set local role authenticated;
do $$ begin
  if not public.app_welcome_claim() then raise exception 'FAIL first claim'; end if;
  if public.app_welcome_claim() or public.app_welcome_claim() then raise exception 'FAIL repeated claim granted again'; end if;
  raise notice 'PASS granted once, then false';
  if (select count(*) from public.my_new_icons() where icon = 'app-welcome') <> 1 then raise exception 'FAIL not in my_new_icons'; end if;
  perform public.mark_icons_seen(array['app-welcome']);
  perform public.app_welcome_claim();
  if exists (select 1 from public.my_new_icons()) then raise exception 'FAIL popup would come back'; end if;
  raise notice 'PASS unlock popup once';
end $$;
reset role;
select pg_temp.ok('one row, worn', (select count(*) from public.profile_icons where user_id = pg_temp.u(1)) = 1 and public.effective_stone(pg_temp.u(1)) = 'app-welcome');

-- member 2: wears a ranking icon they never picked → it stays on
insert into public.profile_icons (user_id, icon, granted_at) values (pg_temp.u(2), 'w3-1', now() - interval '9 days');
select pg_temp.act(pg_temp.u(2)); select public.app_welcome_claim() \g /dev/null
select pg_temp.ok('rarer icon stays on', public.effective_stone(pg_temp.u(2)) = 'w3-1' and exists (select 1 from public.profile_icons where user_id = pg_temp.u(2) and icon = 'app-welcome'));
-- member 3: a picked 어려움 badge (rare) stays; member 4: a play-time badge gives way
insert into public.profile_icons (user_id, icon) values (pg_temp.u(3), 'hc'), (pg_temp.u(4), 't10');
insert into public.stone_choices (user_id, stone) values (pg_temp.u(3), 'hc'), (pg_temp.u(4), 't10');
select pg_temp.act(pg_temp.u(3)); select public.app_welcome_claim() \g /dev/null
select pg_temp.act(pg_temp.u(4)); select public.app_welcome_claim() \g /dev/null
select pg_temp.ok('rare badge stays on', public.effective_stone(pg_temp.u(3)) = 'hc');
select pg_temp.ok('first-step badge gives way', public.effective_stone(pg_temp.u(4)) = 'app-welcome');
-- taking it off later is the member's choice: another claim does not put it back
update public.stone_choices set stone = 'red' where user_id = pg_temp.u(4);
select public.app_welcome_claim() \g /dev/null
select pg_temp.ok('a later visit does not re-equip it', public.effective_stone(pg_temp.u(4)) = 'red');

-- reviews: per member, remembered, no icon for it
select pg_temp.act(pg_temp.u(5));
set local role authenticated;
do $$ begin
  if public.app_review_state() then raise exception 'FAIL done before'; end if;
  perform public.app_review_mark(); perform public.app_review_mark();
  if not public.app_review_state() then raise exception 'FAIL not remembered'; end if;
  begin perform 1 from public.app_review_done; raise exception 'FAIL table readable'; exception when insufficient_privilege then null; end;
  raise notice 'PASS review remembered, table closed';
end $$;
reset role;
select pg_temp.ok('no icon for a review', not exists (select 1 from public.profile_icons where user_id = pg_temp.u(5)));
select pg_temp.act(pg_temp.u(1));
select pg_temp.ok('another member is still asked', not public.app_review_state());
select pg_temp.ok('ids still accepted', (select bool_and(pg_get_constraintdef(oid) like '%|ev-share-a|%') from pg_constraint where conname in ('profile_icons_icon_check', 'stone_choices_stone_check')));
delete from auth.users where id = pg_temp.u(5);
select pg_temp.ok('goes with the account', not exists (select 1 from public.app_review_done where user_id = pg_temp.u(5)));
