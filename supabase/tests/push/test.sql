-- Web push (20280101001500_push.sql). Run on ms_test ONLY, through run.sh (one transaction, rolled back).
\set QUIET on
\pset tuples_only on
insert into auth.users (id, email) select ('00000000-0000-0000-0000-0000000000a' || g)::uuid, null from generate_series(1, 6) g;
\set a1 '\'00000000-0000-0000-0000-0000000000a1\''
\set a2 '\'00000000-0000-0000-0000-0000000000a2\''
\set a3 '\'00000000-0000-0000-0000-0000000000a3\''
\set a4 '\'00000000-0000-0000-0000-0000000000a4\''
\set a5 '\'00000000-0000-0000-0000-0000000000a5\''
\set a6 '\'00000000-0000-0000-0000-0000000000a6\''
grant usage on schema public, auth to authenticated, anon;
do $$ begin perform vault.create_secret(repeat('t', 40), 'push_token'); end $$;

create function pg_temp.ok(p boolean, p_name text) returns text language sql as $$ select case when p then 'PASS ' else 'FAIL ' end || p_name $$;
create function pg_temp.raises(p_sql text) returns text language plpgsql as $$ begin execute p_sql; return null; exception when others then return sqlerrm; end $$;
create function pg_temp.device(p_user uuid, p_tag text, p_actions boolean default true) returns void language sql as $$
  insert into push_devices (user_id, endpoint, p256dh, auth, actions) values (p_user, 'https://fcm.googleapis.com/fcm/send/' || p_tag || '-000000000000', repeat('B', 87), repeat('a', 22), p_actions) $$;
-- a clock for the claims: `day` days from today at `t` KST
create function pg_temp.at(p_day integer, p_t text) returns timestamptz language sql as $$ select (push_day(now()) + p_day + p_t::time) at time zone 'Asia/Seoul' $$;
create function pg_temp.done(p jsonb) returns void language sql as $$
  select push_done(repeat('t', 40), (select coalesce(jsonb_agg(jsonb_build_object('m', x ->> 'm', 'ok', true)), '[]') from jsonb_array_elements(p) x)) $$;
create function pg_temp.queue(p_user uuid, p_kind text, p_key text, p_due timestamptz) returns void language sql as $$
  select push_enqueue(p_user, p_kind, jsonb_build_object('t', p_kind, 'k', p_key), p_key, p_due, p_due + interval '30 hours') $$;
create function pg_temp.clear() returns void language sql as $$ delete from push_queue; delete from push_messages; $$;

-- the map rows below need no real boards
alter table fog_maps drop constraint fog_maps_board_id_fkey; alter table parking_lots drop constraint parking_lots_board_id_fkey;
alter table snug_maps drop constraint snug_maps_board_id_fkey; alter table ice_maps drop constraint ice_maps_board_id_fkey;
insert into logic_boards (id, game, seed, size, holder, holder_ms, takeovers) values ('aaaaaaaaa1', 'nonogram', 1, 10, :a1, 9000, 0), ('aaaaaaaaa2', 'nonogram', 2, 10, :a1, 9000, 0);
insert into slither_challenges (id, seed, holder, holder_ms, takeovers) values ('bbbbbbbbb1', 1, :a1, 9000, 0);
insert into fog_maps (id, board_id, n, level, holder, holder_ms, takeovers) values ('ccccccccc1', 1, 8, 'hard', :a1, 9000, 0);
insert into parking_lots (id, board_id, board, min_moves, level, points, day, slot, holder, takeovers) overriding system value values (990001, 1, 'x', 5, 'hard', 1, kst_today() + 900, 1, :a1, 0);
insert into snug_maps (id, day, slot, board_id, n, shape, board, pieces, level, points, holder, takeovers) overriding system value values (990001, kst_today() + 900, 3, 1, 5, 'x', 'x', 'x', 'normal', 1, :a1, 0);
insert into ice_maps (id, day, slot, board_id, level, points, w, h, cells, start, target, holder, takeovers) overriding system value values (990001, kst_today() + 900, 4, 1, 'hard', 1, 5, 5, 'x', 1, 5, :a1, 0);
update push_config set value = 'on' where key = 'sending';

-- ── a map changes hands ──
update slither_challenges set holder = :a2, takeovers = takeovers + 1 where id = 'bbbbbbbbb1';
select pg_temp.ok(not exists (select 1 from push_queue), 'takeover: nothing for a member who never turned it on');
update slither_challenges set holder = :a1 where id = 'bbbbbbbbb1';
insert into push_prefs (user_id, steal) values (:a1, true), (:a2, true);
select pg_temp.device(:a1, 'a1'), pg_temp.device(:a2, 'a2');
update slither_challenges set holder = :a2 where id = 'bbbbbbbbb1';
select pg_temp.ok(not exists (select 1 from push_queue), 'takeover: an operator moving a map (no takeovers + 1) is silent');
update slither_challenges set holder = :a1 where id = 'bbbbbbbbb1';
update slither_challenges set holder = :a2, takeovers = takeovers + 1 where id = 'bbbbbbbbb1';
update logic_boards set holder = :a2, takeovers = takeovers + 1 where id like 'aaaaaaaaa_';
update fog_maps set holder = :a2, takeovers = takeovers + 1 where id = 'ccccccccc1';
update parking_lots set holder = :a2, takeovers = takeovers + 1 where id = 990001;
update snug_maps set holder = :a2, takeovers = takeovers + 1 where id = 990001;
update ice_maps set holder = :a2, takeovers = takeovers + 1 where id = 990001;
select pg_temp.ok((select count(*) = 7 and bool_and(user_id = :a1 and kind = 'steal' and due_at > now()) from push_queue), 'takeover: all six map tables tell the loser');
select pg_temp.ok((select array_agg(distinct item ->> 'game' order by item ->> 'game') from push_queue) = array['fog_slither', 'ice_delivery', 'nonogram', 'parking', 'puzzle_snug', 'slitherlink'], 'takeover: game ids');
select pg_temp.ok(not exists (select 1 from push_queue where item::text like '%' || :a2 || '%'), 'takeover: the taker is not in the row');
select pg_temp.ok((select item ->> 'slot' = '3' from push_queue where item ->> 'game' = 'puzzle_snug'), 'takeover: the day and number of a snug map');
update push_config set value = 'off' where key = 'sending';
update slither_challenges set holder = :a1, takeovers = takeovers + 1 where id = 'bbbbbbbbb1';
select pg_temp.ok(not exists (select 1 from push_queue where user_id = :a2), 'switch off: nothing is queued');
select pg_temp.ok(push_claim_at(pg_temp.at(1, '12:00'), 40) = '[]' and not push_tick(pg_temp.at(1, '12:00')), 'switch off: nothing is claimed, no wake');
update slither_challenges set holder = :a2 where id = 'bbbbbbbbb1';
update push_config set value = 'on' where key = 'sending';
-- a broken push never stops a takeover
alter table push_queue rename to push_queue_gone;
update logic_boards set holder = :a1, takeovers = takeovers + 1 where id = 'aaaaaaaaa2';
alter table push_queue_gone rename to push_queue;
select pg_temp.ok((select holder = :a1 from logic_boards where id = 'aaaaaaaaa2'), 'takeover goes through while push is broken (and a1 has aaaaaaaaa2 back)');

-- ── quiet hours, merging, maps taken back ──
update push_queue set due_at = pg_temp.at(0, '23:30'), expires_at = pg_temp.at(3, '00:00');
select pg_temp.ok(push_claim_at(pg_temp.at(1, '07:59'), 40) = '[]' and push_claim_at(pg_temp.at(1, '21:00'), 40) = '[]' and push_claim_at(pg_temp.at(1, '02:00'), 40) = '[]', 'quiet hours: 21:00 to 08:00 KST');
create temp table c as select push_claim_at(pg_temp.at(1, '08:00'), 40) as j;
select pg_temp.ok((select jsonb_array_length(j) = 1 and jsonb_array_length(j -> 0 -> 'items') = 6 from c), 'morning: the night''s maps are one message, without the one taken back');
select pg_temp.ok((select (j -> 0 ->> 'ttl')::int = 13 * 3600 and jsonb_array_length(j -> 0 -> 'devices') = 1 from c), 'ttl ends as the quiet hours begin');
select pg_temp.ok((select j::text not like '%' || :a1 || '%' and j::text not like '%' || :a2 || '%' from c), 'the claim carries no member ids');
select pg_temp.done(j) from c;
select pg_temp.ok((select state = 'sent' and sent_at is not null from push_messages) and not exists (select 1 from push_queue), 'done: sent, and nothing left waiting');

-- ── the cap and the gap ──
select pg_temp.queue(:a1, 'steal', 'x1', pg_temp.at(1, '08:30'));
update push_queue set item = '{"t":"steal","game":"slitherlink","map":"bbbbbbbbb1"}';
select pg_temp.ok(push_claim_at(pg_temp.at(1, '10:59'), 40) = '[]', 'gap: no second message within three hours');
select pg_temp.ok(jsonb_array_length(push_claim_at(pg_temp.at(1, '11:01'), 40)) = 1, 'gap: after it, yes');
select pg_temp.queue(:a1, 'steal', 'x2', pg_temp.at(1, '12:00'));
update push_queue set item = '{"t":"steal","game":"slitherlink","map":"bbbbbbbbb1"}';
update push_prefs set daily = true, region = true where user_id = :a1;
select pg_temp.queue(:a1, 'daily', 'x3', pg_temp.at(1, '12:00')), pg_temp.queue(:a1, 'region', 'x4', pg_temp.at(1, '12:00'));
update push_messages set state = 'sent' where state = 'claimed';
select pg_temp.ok(push_claim_at(pg_temp.at(1, '20:30'), 40) = '[]', 'cap: no third message in a day, whatever the kind');
create temp table c2 as select push_claim_at(pg_temp.at(2, '08:00'), 40) as j;
select pg_temp.ok((select jsonb_array_length(j) = 1 and jsonb_array_length(j -> 0 -> 'items') = 3 and j -> 0 -> 'kinds' = '["daily", "region", "steal"]' from c2), 'next morning: three kinds in one message');

-- ── a Worker that dies, failing devices ──
select pg_temp.ok(push_claim_at(pg_temp.at(2, '08:04'), 40) = '[]', 'lease: not handed out twice');
select pg_temp.ok((select x.j -> 0 ->> 'm' = c2.j -> 0 ->> 'm' from c2, (select push_claim_at(pg_temp.at(2, '08:06'), 40) as j) x), 'lease: the same message again after five minutes');
select pg_temp.ok(push_claim_at(pg_temp.at(2, '08:12'), 40) = '[]', 'lease: not a third time');
select pg_temp.ok((select state = 'failed' from push_messages m, c2 where m.id::text = c2.j -> 0 ->> 'm'), 'lease: given up after the second try');
select push_done(repeat('t', 40), jsonb_build_array(jsonb_build_object('m', gen_random_uuid(), 'ok', false, 'gone', jsonb_build_array((select id from push_devices where user_id = :a1)))));
select pg_temp.ok(not exists (select 1 from push_devices where user_id = :a1), '404/410: the device is removed');
select pg_temp.queue(:a1, 'daily', 'x5', pg_temp.at(3, '09:00'));
select pg_temp.ok(push_claim_at(pg_temp.at(3, '09:01'), 40) = '[]', 'no device: nothing is claimed');
select pg_temp.ok(pg_temp.raises('select push_claim(''wrong'')') = 'forbidden' and pg_temp.raises('select push_claim(null)') = 'forbidden' and pg_temp.raises('select push_done(repeat(''x'', 40), ''[]'')') = 'forbidden', 'the Worker calls need the token');
select pg_temp.clear();

-- ── the day's reminder ──
insert into push_prefs (user_id, daily) values (:a3, true), (:a4, true), (:a5, true), (:a6, false);
select pg_temp.device(:a3, 'a3'), pg_temp.device(:a4, 'a4'), pg_temp.device(:a5, 'a5'), pg_temp.device(:a6, 'a6');
insert into snug_runs (user_id, map_id, kind, sym, board, started_at) values (:a3, 990001, 'steal', 0, 'x', pg_temp.at(0, '10:00'));
insert into snug_runs (user_id, map_id, kind, sym, board, started_at) values (:a4, 990001, 'steal', 0, 'x', pg_temp.at(1, '00:30'));
select push_plan(pg_temp.at(1, '07:30'));
select pg_temp.ok(not exists (select 1 from push_queue), 'daily: not before its hour');
select push_plan(pg_temp.at(1, '08:00')), push_plan(pg_temp.at(1, '08:01'));
select pg_temp.ok((select count(*) = 1 and min(item ->> 'game') = 'puzzle_snug' from push_queue where user_id = :a3), 'daily: once, for the game played last');
select pg_temp.ok(not exists (select 1 from push_queue where user_id = :a4), 'daily: not for someone who already played today');
select pg_temp.ok((select item ->> 'game' = 'puzzle_cube' from push_queue where user_id = :a5) and not exists (select 1 from push_queue where user_id = :a6), 'daily: the cube by default; nobody who turned it off');
select pg_temp.clear();

-- ── the region war ──
insert into rw_teams (id, sort, name_ko, name_en, active) values ('seoul', 1, '서울', 'Seoul', true), ('busan', 4, '부산', 'Busan', true) on conflict do nothing;
insert into rw_seasons (id, starts_at, ends_at, teams) values (99990101, pg_temp.at(-3, '00:00'), pg_temp.at(2, '00:00'), (select array_agg(id) from (select id from rw_teams order by sort limit 2) t));
insert into rw_members (season, user_id, team, tries) select 99990101, :a3, teams[1], 2 from rw_seasons where id = 99990101;
update push_prefs set region = user_id in (:a3, :a5), daily = false;
select push_plan(pg_temp.at(1, '18:59'));
select pg_temp.ok(not exists (select 1 from push_queue), 'region: not before the last evening');
select push_plan(pg_temp.at(1, '19:00')), push_plan(pg_temp.at(1, '19:01'));
select pg_temp.ok((select count(*) = 2 and bool_and(item ->> 't' = 'closing' and expires_at = pg_temp.at(1, '21:00')) from push_queue), 'region: closing soon, once, gone by 21:00');
select pg_temp.clear();
insert into rw_results (season, team, place, score, cells, captures, members) select 99990101, teams[1], 2, 10, 5, 3, 1 from rw_seasons where id = 99990101;
update rw_seasons set finalized_at = pg_temp.at(2, '00:05') where id = 99990101;
select push_plan(pg_temp.at(2, '00:10')), push_plan(pg_temp.at(2, '08:00'));
select pg_temp.ok((select count(*) = 1 and bool_and(user_id = :a3 and item ->> 'place' = '2') from push_queue where item ->> 't' = 'result'), 'region: the result, for those who joined');
select pg_temp.clear();

-- ── the member's calls ──
select set_config('request.jwt.claim.sub', :a6, true), set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a6"}', true);
set local role authenticated;
select pg_temp.ok((push_me() ->> 'steal') is null and push_me() ->> 'daily' = 'false' and push_me() -> 'waits' = '[3, 7, 14, 30]', 'push_me: my own switches and the ask numbers');
select push_on('https://fcm.googleapis.com/fcm/send/new-device-0000000', repeat('C', 87), repeat('b', 22), 'en', 'android', true);
select pg_temp.ok((push_me('https://fcm.googleapis.com/fcm/send/new-device-0000000') ->> 'here')::boolean, 'push_on: this device is known');
select pg_temp.ok(pg_temp.raises($$select push_on('https://evil.example.com/fcm/send/00000000000', repeat('C', 87), repeat('b', 22), 'ko', 'android', true)$$) = 'bad_subscription'
  and pg_temp.raises($$select push_on('https://fcm.googleapis.com.evil.com/send/0000000000', repeat('C', 87), repeat('b', 22), 'ko', 'android', true)$$) = 'bad_subscription', 'push_on: only real push services');
select pg_temp.ok(push_set('news', true, 'settings', 'ko', '광고성 정보 수신동의') ->> 'news' = 'true', 'push_set: news on');
select pg_temp.ok((select bool_and(pg_temp.raises('select 1 from ' || t) like 'permission denied%') from unnest(array['push_config', 'push_prefs', 'push_devices', 'push_news_log', 'push_messages', 'push_queue', 'push_news', 'push_stats_daily']) t), 'RLS: a member can read none of the tables');
select pg_temp.ok((select bool_and(pg_temp.raises(f) like 'permission denied%') from unnest(array['select push_claim_at(now(), 1)', 'select push_tick()', 'select push_plan(now())', 'select push_due(now(), 1)', 'select push_news_send(1)',
  'select push_set_for(auth.uid(), ''news'', true, null, null, null)', 'select push_key_user(''x'')', 'select push_cfg(''sending'')', 'select push_enqueue(auth.uid(), ''news'', ''{}'', ''x'', now(), now())']) f), 'grants: the inner functions are closed');
reset role;
set local role anon;
select pg_temp.ok(pg_temp.raises('select push_me()') like 'permission denied%' and pg_temp.raises('select 1 from push_devices') like 'permission denied%', 'signed out: no settings, no tables');
reset role;
select pg_temp.ok((select count(*) = 1 and bool_and(action = 'agree' and wording = '광고성 정보 수신동의' and place = 'settings') from push_news_log where user_id = :a6), 'news: the consent is logged with time, place and wording');

-- ── news, by hand ──
insert into push_news (title_ko, body_ko, title_en, body_en, path) values ('t', 'b', 't', 'b', '/parking'), ('t2', 'b', 't', 'b', '/parking'), ('t3', 'b', 't', 'b', '/parking');
create temp table nid as select id, row_number() over (order by id) as k from push_news;
select pg_temp.ok(pg_temp.raises((select format('select push_news_send(%s)', id) from nid where k = 1)) like 'not approved%', 'news: refused before approval');
update push_news set approved_at = now();
select pg_temp.ok(pg_temp.raises((select format('select push_news_send(%s)', id) from nid where k = 1)) like 'news_contact%', 'news: refused without the sender''s contact');
update push_config set value = '연락처' where key = 'news_contact';
update push_prefs set news = true, news_at = now(), news_checked_at = now() where user_id = :a3;
select pg_temp.ok((select push_news_send(id, pg_temp.at(1, '12:00')) from nid where k = 1) = 2, 'news: only members who agreed');
select pg_temp.queue(:a3, 'region', 'r9', pg_temp.at(1, '12:00'));
create temp table c3 as select push_claim_at(pg_temp.at(1, '12:00'), 40) as j;
select pg_temp.ok((select jsonb_array_length(j) = 2 and not exists (select 1 from jsonb_array_elements(j) x where x -> 'kinds' @> '["news"]' and x -> 'kinds' <> '["news"]') from c3), 'news: never merged with another kind');
select pg_temp.ok((select count(*) = 1 from push_queue where kind = 'news' and user_id = :a3), 'news: waits behind the player''s own messages');
select (push_news_send(id, pg_temp.at(1, '12:05'))) from nid where k = 2;
select pg_temp.ok(pg_temp.raises((select format('select push_news_send(%s)', id) from nid where k = 3)) like 'news_month_cap%', 'news: at most two in 30 days');
-- the next episode: a consent of its own
insert into ms_episode_cfg (episode, access) values ('ep91', 'off'), ('ep92', 'series') on conflict (episode) do update set access = excluded.access;
insert into puzzle_crime_cfg (id, open_to_members) values (true, true) on conflict (id) do update set open_to_members = true;
select push_set_for(:a5, 'episode', true, 'episode-done', 'ko', '다음 편 동의');
select pg_temp.ok((select episode and news is null and steal is null from push_prefs where user_id = :a5)
  and (select count(*) = 1 and bool_and(kind = 'episode' and action = 'agree' and place = 'episode-done' and wording = '다음 편 동의') from push_news_log where user_id = :a5), 'episode: its own consent, no other kind turned on');
insert into push_news (kind, episode, title_ko, body_ko, title_en, body_en, path, approved_at) values ('episode', 'ep91', 't', 'b', 't', 'b', '/puzzle-crime', now()), ('episode', 'ep92', 't', 'b', 't', 'b', '/puzzle-crime', now()), ('episode', 'ep93', 't', 'b', 't', 'b', '/puzzle-crime', now());
select pg_temp.ok((select bool_and(pg_temp.raises(format('select push_news_send(%s)', id)) like '%not open to every member yet') from push_news where episode in ('ep91', 'ep93')), 'episode: refused while its door is not open to everyone');
select pg_temp.device(:a5, 'a5b') where not exists (select 1 from push_devices where user_id = :a5);
create temp table sent as select push_news_send(id, pg_temp.at(1, '12:00')) as n from push_news where episode = 'ep92';
select pg_temp.ok((select n = 1 from sent) and (select bool_and(user_id = :a5 and kind = 'episode' and item ->> 'kind' = 'episode') from push_queue where kind = 'episode'), 'episode: only to those who agreed to it (the news cap does not count)');
set local session_replication_role = replica; insert into ms_runs (episode, user_id) values ('ep92', :a5); set local session_replication_role = origin;
update push_news set sent_at = null where episode = 'ep92'; delete from push_queue where kind = 'episode';
select pg_temp.ok((select push_news_send(id, pg_temp.at(1, '12:00')) from push_news where episode = 'ep92') = 0, 'episode: not to someone who played it early');
select pg_temp.ok(pg_temp.raises($$insert into push_news (kind, title_ko, body_ko, title_en, body_en, path) values ('episode', 't', 'b', 't', 'b', '/x')$$) like '%check constraint%', 'episode: a text has to say which one');
select set_config('request.jwt.claim.sub', :a5, true), set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a5"}', true);
set local role authenticated;
select pg_temp.ok(push_later_episode('ep90') and push_later_episode('ep91') and not push_later_episode('ep92') and not push_later_episode('ep93') and push_later_episode('x') and push_later_episode(null), 'episode: asked about only when no later one is open to me');
reset role;
-- both ads waiting: one text a message, and the button on either stops both
update push_prefs set news = true, news_at = now(), news_checked_at = now() where user_id = :a5;
select pg_temp.queue(:a5, 'news', 'n1', pg_temp.at(8, '09:00')), pg_temp.queue(:a5, 'episode', 'e1', pg_temp.at(8, '09:00'));
create temp table c5 as select x as j from jsonb_array_elements(push_claim_at(pg_temp.at(8, '09:01'), 40)) x;
select pg_temp.ok((select count(*) = 1 and bool_and(jsonb_array_length(j -> 'kinds') = 1 and jsonb_array_length(j -> 'items') = 1) from c5 where (select user_id = :a5 from push_messages where id::text = j ->> 'm')), 'episode: never in one message with news');
select push_stop(m.id::text, 'ads') from push_messages m where m.user_id = :a5 order by m.created_at desc limit 1;
select pg_temp.ok((select not news and not episode from push_prefs where user_id = :a5) and not exists (select 1 from push_queue where user_id = :a5)
  and (select count(*) = 2 from push_news_log where user_id = :a5 and action = 'withdraw'), 'ads: the refusal button stops both, each logged');
update push_prefs set episode = true, episode_at = now(), episode_checked_at = now() - interval '24 months' where user_id = :a5;
select pg_temp.device(:a5, 'a5c'), push_plan(pg_temp.at(9, '10:00'));
select pg_temp.done(push_claim_at(pg_temp.at(9, '10:01'), 40));
select pg_temp.ok((select episode_checked_at = now() from push_prefs where user_id = :a5) and exists (select 1 from push_news_log where user_id = :a5 and kind = 'episode' and action = 'renew'), 'episode: confirmed again before two years');
update push_config set value = 'x' where key = 'mark_care'; delete from push_queue where user_id = :a5; delete from push_messages where user_id = :a5; update push_prefs set episode = false where user_id = :a5;

-- turned off with the message's id alone, signed out
grant select on c3 to anon;
set local role anon;
select pg_temp.ok((select push_stop(x ->> 'm', 'news') ->> 'ok' = 'true' from c3, jsonb_array_elements(j) x where x -> 'kinds' = '["news"]'), 'news: off without signing in');
select pg_temp.ok(push_stop('nope', 'news') ->> 'ok' = 'false' and push_peek('nope') is null, 'an unknown key does nothing');
select push_opened((x ->> 'm')::uuid), push_opened((x ->> 'm')::uuid) from c3, jsonb_array_elements(j) x where x -> 'kinds' = '["news"]';
select push_count('shown', 'map-taken', 'steal'), push_count('shown', 'evil', 'steal'), push_count('drop table', 'map-taken', 'steal');
reset role;
select pg_temp.ok((select not news from push_prefs where user_id = :a6) and (select array_agg(action order by id) = array['agree', 'withdraw'] from push_news_log where user_id = :a6)
  and not exists (select 1 from push_queue where user_id = :a6 and kind = 'news'), 'news: withdrawal logged, waiting ads dropped');
select pg_temp.ok(not exists (select 1 from push_devices where user_id = :a6), 'everything off: the devices are gone');
select pg_temp.ok((select sum(count) = 1 from push_stats_daily where event = 'opened') and (select sum(count) = 1 from push_stats_daily where event = 'shown'), 'counts: opened once per message, unknown places ignored');
-- an ad only goes to devices with a 수신거부 button
delete from push_devices where user_id = :a3;
select pg_temp.device(:a3, 'a3ios', false);
update push_news set sent_at = null; delete from push_queue;
select pg_temp.ok((select push_news_send(id, pg_temp.at(1, '12:00')) from nid where k = 3) = 0, 'news: not to a device without buttons');
-- the two-year confirmation
update push_prefs set news_checked_at = now() - interval '24 months' where user_id = :a3;
select push_plan(pg_temp.at(5, '10:00')), push_plan(pg_temp.at(5, '10:01'));
create temp table c4 as select push_claim_at(pg_temp.at(5, '10:01'), 40) as j;
select pg_temp.done(j) from c4;
select pg_temp.ok((select j -> 0 -> 'kinds' = '["renew"]' from c4) and (select news_checked_at = now() from push_prefs where user_id = :a3) and exists (select 1 from push_news_log where user_id = :a3 and action = 'renew'), 'news: confirmed again before two years');

-- ── test mode ──
select pg_temp.clear();
update push_config set value = 'test' where key = 'sending';
update push_prefs set steal = true where user_id = :a3;
select pg_temp.queue(:a3, 'steal', 's', pg_temp.at(6, '09:00')), pg_temp.queue(:a3, 'test', 'test', pg_temp.at(6, '09:00'));
select pg_temp.ok((select jsonb_array_length(j) = 1 and j -> 0 -> 'kinds' = '["test"]' from (select push_claim_at(pg_temp.at(6, '09:01'), 40) as j) x) and push_claim_at(pg_temp.at(6, '09:02'), 40) = '[]', 'test mode: only the test message');

-- ── signing out, a renewed subscription, account deletion ──
select pg_temp.ok(push_swap('https://fcm.googleapis.com/fcm/send/a3ios-000000000000', 'https://web.push.apple.com/' || repeat('q', 40), repeat('D', 87), repeat('d', 22)), 'swap: accepted');
select pg_temp.ok(exists (select 1 from push_devices where user_id = :a3 and endpoint like 'https://web.push.apple.com/%'), 'swap: the renewed address keeps the member');
select push_drop('https://web.push.apple.com/' || repeat('q', 40));
select pg_temp.ok(not exists (select 1 from push_devices where user_id = :a3), 'sign-out: the device is gone');
select pg_temp.device(:a3, 'again');
insert into profiles (id, nickname) values (:a3, 'pushtest') on conflict (id) do nothing;
select delete_account_data(:a3);
select pg_temp.ok(not exists (select 1 from push_devices where user_id = :a3) and not exists (select 1 from push_prefs where user_id = :a3) and not exists (select 1 from push_messages where user_id = :a3)
  and not exists (select 1 from push_queue where user_id = :a3) and not exists (select 1 from push_news_log where user_id = :a3), 'account deletion takes everything');
