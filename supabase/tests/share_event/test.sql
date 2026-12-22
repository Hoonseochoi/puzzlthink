-- 공유 이벤트 (20280101000500_share_event.sql + 20280101000600_share_event_tiers.sql: every verified claim → ev-share-a,
-- the operator's 우수 게시글 pick → ev-share). Run on ms_test ONLY, never live postgres:
--   docker exec -i supabase-db psql -U postgres -d ms_test -v ON_ERROR_STOP=1 -f - < supabase/tests/share_event/run.sql
-- (run.sql = begin; the migration; this file; rollback — see run.sh). pg_net's worker only serves the live database, so the
-- fetch answers are written into net._http_response by hand here, in the shapes X oEmbed and Threads really return.
\set QUIET on
\pset tuples_only on
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000005e001', null), ('00000000-0000-0000-0000-00000005e002', null),
  ('00000000-0000-0000-0000-00000005e003', null), ('00000000-0000-0000-0000-00000005e004', null);
grant usage on schema public, auth to authenticated;

-- ── pure parts ──
select case when public.share_event_parse('https://x.com/someone/status/1234567890123?s=20') ->> 'key' = 'x:1234567890123' then 'PASS parse x' else 'FAIL parse x' end;
select case when public.share_event_parse('twitter.com/i/web/status/98765') ->> 'url' = 'https://x.com/i/status/98765' then 'PASS parse twitter i/web' else 'FAIL parse twitter' end;
select case when public.share_event_parse('https://www.threads.net/@Some.One/post/DA01Sd8vtm6?xmt=abc') ->> 'url' = 'https://www.threads.com/@some.one/post/DA01Sd8vtm6' then 'PASS parse threads' else 'FAIL parse threads' end;
select case when public.share_event_parse('https://x.com/someone') is null and public.share_event_parse('https://evil.com/x.com/a/status/12345') is null
             and public.share_event_parse('https://www.threads.com/@a/post/x') is null then 'PASS parse refuses others' else 'FAIL parse others' end;
select case when public.share_event_has_tag('hi @PuzzlThink !') and public.share_event_has_tag('&#064;puzzlthink') and public.share_event_has_tag('>@puzzlthink</a>')
             and not public.share_event_has_tag('@puzzlthink_fan') and not public.share_event_has_tag('contact@puzzlthink.com') and not public.share_event_has_tag(null)
        then 'PASS tag match' else 'FAIL tag match' end;
-- X: the mention is in the body; the author line after </p> does not count.
select case when public.share_event_judge('x', '1', 200, '{"html":"\u003Cblockquote class=\"twitter-tweet\"\u003E\u003Cp lang=\"ko\" dir=\"ltr\"\u003E퍼즐 추천 \u003Ca href=\"https://twitter.com/puzzlthink?ref_src=twsrc%5Etfw\"\u003E@puzzlthink\u003C\/a\u003E\u003C\/p\u003E&mdash; a (@a) \u003Ca href=\"https:\/\/x.com\/a\/status\/1\"\u003EDec 22\u003C\/a\u003E\u003C\/blockquote\u003E"}', null) = 'granted'
        then 'PASS x judge tagged' else 'FAIL x judge tagged' end;
select case when public.share_event_judge('x', '1', 200, '{"html":"\u003Cp\u003Ejust setting up\u003C\/p\u003E&mdash; puzzlthink (@puzzlthink)"}', null) = 'retry:no_tag' then 'PASS x judge author line ignored' else 'FAIL x author line' end;
select case when public.share_event_judge('x', '1', 404, '', null) = 'retry:not_found' and public.share_event_judge('x', '1', 500, '', null) = 'pending:fetch'
             and public.share_event_judge('x', '1', null, null, null) = 'pending:fetch' and public.share_event_judge('x', '1', 200, 'not json', null) = 'pending:fetch'
        then 'PASS x judge errors' else 'FAIL x judge errors' end;
-- Threads: og:description counts only when og:url names the post.
select case when public.share_event_judge('threads', 'C0de1', 200, '<meta property="og:url" content="https://www.threads.com/&#064;a/post/C0de1" /><meta property="og:description" content="퍼즐띵크 재밌어요 &#064;puzzlthink #퍼즐띵크" />', null) = 'granted' then 'PASS threads og tagged' else 'FAIL threads og tagged' end;
select case when public.share_event_judge('threads', 'C0de1', 200, '<meta property="og:url" content="https://www.threads.com/&#064;a/post/C0de1" /><meta property="og:description" content="no tag here" />', null) = 'retry:no_tag' then 'PASS threads og no tag' else 'FAIL threads og no tag' end;
select case when public.share_event_judge('threads', 'C0de1', 200, '<meta property="og:description" content="Join Threads &#064;puzzlthink" />', null) = 'pending:no_text' then 'PASS threads generic page → pending' else 'FAIL threads generic' end;
select case when public.share_event_judge('threads', 'C0de1', 200, '<meta property="og:url" content="https://www.threads.com/&#064;a/post/C0de1" /><meta name="description" content="short text..." />', null) = 'pending:no_text' then 'PASS threads media post → pending' else 'FAIL threads media' end;
select case when public.share_event_judge('threads', 'C0de1', 301, '', '{"Location":"https://www.threads.com/@b/post/C0de1"}') = 'follow:https://www.threads.com/@b/post/C0de1'
             and public.share_event_judge('threads', 'C0de1', 301, '', '{"Location":"https://evil.com/"}') = 'pending:fetch'
             and public.share_event_judge('threads', 'C0de1', 404, '', null) = 'retry:not_found' then 'PASS threads redirect / 404' else 'FAIL threads redirect' end;

-- ── member flow ──
do $$ begin
  perform set_config('request.jwt.claim.sub', '', true);
  begin perform public.share_event_claim('https://x.com/a/status/11111'); raise notice 'FAIL anonymous claim allowed';
  exception when others then raise notice 'PASS anonymous claim refused (%)', sqlerrm; end;
end $$;

set local role authenticated;
do $$ begin
  begin perform 1 from public.share_event_claims; raise notice 'FAIL authenticated can read claims';
  exception when insufficient_privilege then raise notice 'PASS no direct read'; end;
  begin perform public.share_event_review('00000000-0000-0000-0000-00000005e001', true); raise notice 'FAIL member can review';
  exception when insufficient_privilege then raise notice 'PASS review is operator-only'; end;
  begin perform public.grant_share_icon('00000000-0000-0000-0000-00000005e001'); raise notice 'FAIL member can grant';
  exception when insufficient_privilege then raise notice 'PASS grant is internal'; end;
end $$;

-- Member 1, X: claim → checking; the answer arrives with the tag → granted, icon on.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000005e001', true);
select case when public.share_event_me() ->> 'status' = 'none' and not (public.share_event_me() ->> 'seen')::boolean then 'PASS fresh state' else 'FAIL fresh ' || public.share_event_me()::text end;
select case when public.share_event_mark_seen() and (public.share_event_me() ->> 'seen')::boolean then 'PASS seen saved' else 'FAIL seen' end;
select case when public.share_event_claim('not a link') ->> 'error' = 'invalid' then 'PASS invalid link' else 'FAIL invalid' end;
select case when public.share_event_claim('https://x.com/a/status/11111') ->> 'status' = 'checking' then 'PASS x claim checking' else 'FAIL x claim' end;
select case when public.share_event_claim('https://x.com/a/status/22222') ->> 'error' = 'busy' then 'PASS second claim while checking = busy' else 'FAIL busy' end;
reset role;
select case when (select url from net.http_request_queue q join public.share_event_claims c on c.request_id = q.id where c.user_id = '00000000-0000-0000-0000-00000005e001')
             ilike 'https://publish.x.com/oembed?%url=https\%3a\%2f\%2fx.com\%2fi\%2fstatus\%2f11111%' then 'PASS oembed request queued' else 'FAIL queued url' end;
insert into net._http_response (id, status_code, content_type, headers, content, timed_out)
select request_id, 200, 'application/json', '{}', '{"html":"\u003Cp\u003E퍼즐띵크 \u003Ca href=\"https://twitter.com/puzzlthink\"\u003E@puzzlthink\u003C\/a\u003E\u003C\/p\u003E"}', false
  from public.share_event_claims where user_id = '00000000-0000-0000-0000-00000005e001';
set local role authenticated;
select case when public.share_event_me() ->> 'status' = 'granted' then 'PASS x granted' else 'FAIL x granted ' || public.share_event_me()::text end;
select case when public.share_event_claim('https://x.com/a/status/33333') ->> 'status' = 'granted' then 'PASS claim after grant just says granted' else 'FAIL after grant' end;
reset role;
select case when (select stone from public.stone_choices where user_id = '00000000-0000-0000-0000-00000005e001') = 'ev-share-a'
             and (select not seen from public.profile_icons where user_id = '00000000-0000-0000-0000-00000005e001' and icon = 'ev-share-a')
             and not exists (select 1 from public.profile_icons where user_id = '00000000-0000-0000-0000-00000005e001' and icon = 'ev-share')
        then 'PASS A icon granted, equipped, unseen (no S)' else 'FAIL icon row' end;

-- Member 2: the same post → taken. Then Threads with no tag → retry; then another post, a login wall → pending → operator approves.
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000005e002', true);
select case when public.share_event_claim('https://twitter.com/zzz/status/11111') ->> 'error' = 'taken' then 'PASS same post taken' else 'FAIL taken' end;
select case when public.share_event_claim('https://www.threads.com/@b/post/AbCdE1') ->> 'status' = 'checking' then 'PASS threads claim' else 'FAIL threads claim' end;
reset role;
insert into net._http_response (id, status_code, headers, content, timed_out)
select request_id, 200, '{}', '<meta property="og:url" content="https://www.threads.com/&#064;b/post/AbCdE1" /><meta property="og:description" content="퍼즐 재밌다" />', false
  from public.share_event_claims where user_id = '00000000-0000-0000-0000-00000005e002';
set local role authenticated;
select case when public.share_event_me() ->> 'status' = 'retry' and public.share_event_me() ->> 'reason' = 'no_tag' then 'PASS threads no tag → retry' else 'FAIL retry ' || public.share_event_me()::text end;
select case when public.share_event_claim('https://www.threads.com/@b/post/AbCdE2') ->> 'status' = 'checking' then 'PASS re-claim after retry' else 'FAIL re-claim' end;
reset role;
insert into net._http_response (id, status_code, headers, content, timed_out)
select request_id, 200, '{}', '<html><meta property="og:title" content="Threads" /><meta property="og:description" content="Join Threads to share ideas" /></html>', false
  from public.share_event_claims where user_id = '00000000-0000-0000-0000-00000005e002';
set local role authenticated;
select case when public.share_event_me() ->> 'status' = 'pending' then 'PASS no post text → pending' else 'FAIL pending ' || public.share_event_me()::text end;
select case when public.share_event_claim('https://www.threads.com/@b/post/AbCdE3') ->> 'error' = 'busy' then 'PASS busy while pending' else 'FAIL busy pending' end;
reset role;
select case when public.share_event_review('00000000-0000-0000-0000-00000005e002', true) = 'granted' then 'PASS operator approve says granted' else 'FAIL approve' end;
select case when exists (select 1 from public.profile_icons where user_id = '00000000-0000-0000-0000-00000005e002' and icon = 'ev-share-a')
             and not exists (select 1 from public.profile_icons where user_id = '00000000-0000-0000-0000-00000005e002' and icon = 'ev-share') then 'PASS operator approve grants the A icon' else 'FAIL approve icon' end;

-- Member 3: no answer for 90 s → pending (timeout); operator rejects → retry/operator. A shown #1 crown stays on when granted.
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000005e003', true);
select public.share_event_claim('https://x.com/c/status/44444') is not null;
reset role;
update public.share_event_claims set updated_at = now() - interval '2 minutes' where user_id = '00000000-0000-0000-0000-00000005e003';
select public.share_event_settle_all() >= 1;
select case when (select status || ':' || reason from public.share_event_claims where user_id = '00000000-0000-0000-0000-00000005e003') = 'pending:timeout'
        then 'PASS stale fetch → pending' else 'FAIL timeout' end;
select public.share_event_review('00000000-0000-0000-0000-00000005e003', false) = 'rejected';
select case when (select status || ':' || reason from public.share_event_claims where user_id = '00000000-0000-0000-0000-00000005e003') = 'retry:operator' then 'PASS operator reject' else 'FAIL reject' end;
insert into public.profile_icons (user_id, icon) values ('00000000-0000-0000-0000-00000005e003', 'c-wallgo');
insert into public.stone_choices (user_id, stone) values ('00000000-0000-0000-0000-00000005e003', 'c-wallgo') on conflict (user_id) do update set stone = 'c-wallgo';
select public.share_event_review('00000000-0000-0000-0000-00000005e003', true) = 'granted';
select case when (select stone from public.stone_choices where user_id = '00000000-0000-0000-0000-00000005e003') = 'c-wallgo' then 'PASS crown stays on' else 'FAIL crown replaced' end;

-- Rate limit: 8 claims an hour per member.
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000005e004', true);
do $$ declare i int; r jsonb; got text := '';
begin
  for i in 1 .. 9 loop
    r := public.share_event_claim('https://x.com/d/status/5555' || i);
    got := got || coalesce(r ->> 'error', r ->> 'status') || ' ';
    -- make it retryable again
    execute 'reset role';
    update public.share_event_claims set status = 'retry', reason = 'no_tag' where user_id = '00000000-0000-0000-0000-00000005e004';
    execute 'set local role authenticated';
  end loop;
  if got like '%rate ' then raise notice 'PASS rate limit after 8 (%)', got; else raise notice 'FAIL rate limit (%)', got; end if;
end $$;
reset role;

-- 우수 게시글: the operator grants S. A member without a granted claim cannot get it; S goes on over A; a crown stays.
select case when public.share_event_best('00000000-0000-0000-0000-00000005e004') = 'no granted claim'
             and not exists (select 1 from public.profile_icons where user_id = '00000000-0000-0000-0000-00000005e004' and icon = 'ev-share')
        then 'PASS best needs a granted claim' else 'FAIL best without claim' end;
select case when public.share_event_best('00000000-0000-0000-0000-00000005e001') = 'granted S' then 'PASS best grants S' else 'FAIL best' end;
select case when public.share_event_best('00000000-0000-0000-0000-00000005e001') = 'already S' then 'PASS best twice = already S' else 'FAIL best twice' end;
select case when (select stone from public.stone_choices where user_id = '00000000-0000-0000-0000-00000005e001') = 'ev-share'
             and (select not seen from public.profile_icons where user_id = '00000000-0000-0000-0000-00000005e001' and icon = 'ev-share')
        then 'PASS S equipped over A, unseen' else 'FAIL S equip' end;
select public.share_event_best('00000000-0000-0000-0000-00000005e003') = 'granted S';
select case when (select stone from public.stone_choices where user_id = '00000000-0000-0000-0000-00000005e003') = 'c-wallgo' then 'PASS crown stays on over S' else 'FAIL crown replaced by S' end;
set local role authenticated;
do $$ begin
  begin perform public.share_event_best('00000000-0000-0000-0000-00000005e002'); raise notice 'FAIL member can pick best';
  exception when insufficient_privilege then raise notice 'PASS best is operator-only'; end;
  begin perform public.grant_share_event_icon('00000000-0000-0000-0000-00000005e002', 'ev-share'); raise notice 'FAIL member can grant S';
  exception when insufficient_privilege then raise notice 'PASS S grant is internal'; end;
end $$;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000005e001', true);
select case when (public.share_event_me() ->> 'has_a')::boolean and (public.share_event_me() ->> 'has_s')::boolean and public.share_event_me() ->> 'status' = 'granted'
        then 'PASS state has_a + has_s' else 'FAIL state ' || public.share_event_me()::text end;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000005e002', true);
select case when (public.share_event_me() ->> 'has_a')::boolean and not (public.share_event_me() ->> 'has_s')::boolean
        then 'PASS state has_a only' else 'FAIL state A ' || public.share_event_me()::text end;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000005e004', true);
select case when not (public.share_event_me() ->> 'has_a')::boolean and not (public.share_event_me() ->> 'has_s')::boolean
        then 'PASS state neither' else 'FAIL state none ' || public.share_event_me()::text end;
reset role;
select case when (select count(*) from pg_constraint where conname in ('profile_icons_icon_check', 'stone_choices_stone_check')
                    and pg_get_constraintdef(oid) like '%|ev-share|%' and pg_get_constraintdef(oid) like '%|ev-share-a)$%') = 2
        then 'PASS both ids in both constraints' else 'FAIL constraints' end;

-- Event over: claims refused; the icons stay.
create or replace function public.share_event_end() returns timestamptz language plpgsql stable as $$ begin return timestamptz '2020-01-01 00:00:00+09'; end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000005e004', true);
select case when public.share_event_claim('https://x.com/d/status/66666') ->> 'error' = 'ended' and (public.share_event_me() ->> 'ended')::boolean then 'PASS ended refuses claims' else 'FAIL ended' end;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000005e001', true);
select case when public.share_event_me() ->> 'status' = 'granted' then 'PASS icon kept after the end' else 'FAIL icon after end' end;
reset role;
-- picks after the end still work
delete from public.profile_icons where user_id = '00000000-0000-0000-0000-00000005e002' and icon = 'ev-share';
select case when public.share_event_best('00000000-0000-0000-0000-00000005e002') = 'granted S' then 'PASS best after the end' else 'FAIL best after end' end;
