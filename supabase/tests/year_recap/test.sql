-- 나의 퍼즐 결산 (20280101001800_year_recap.sql). Run on ms_test ONLY through run.sh (begin; migration; this file; rollback).
\set QUIET on
\pset tuples_only on
grant usage on schema public, auth to authenticated, anon;

-- a = plays a lot, b = plays a little (no timed game), c = never played, d = the maker, e = an ordinary member who asks for a preview
insert into auth.users (id, email) select ('00000000-0000-0000-0000-0000000eca0' || n)::uuid, null from generate_series(1, 5) n;
set local session_replication_role = replica; -- plain rows: no result triggers, no boards behind the runs
insert into public.profile_icons (user_id, icon) values ('00000000-0000-0000-0000-0000000eca04', 'dev-founder');

insert into public.game_results (id, user_id, game, mode, result, detail, played_at)
select gen_random_uuid(), '00000000-0000-0000-0000-0000000eca01', x.game, x.mode, x.result, x.detail::jsonb, x.at::timestamptz from (values
  ('masyu', 'solo', 'win',  '{}', '2026-12-01 10:00+09'),
  ('masyu', 'solo', 'win',  '{}', '2026-12-01 23:59+09'),
  ('masyu', 'solo', 'loss', '{}', '2026-12-02 00:01+09'),          -- the next day in Korea (the same day in UTC)
  ('masyu', 'solo', 'win',  '{"voided": true}', '2026-12-09 10:00+09'),
  ('slitherlink', 'solo', 'win', '{}', '2026-12-03 10:00+09'),
  ('janggi', 'ai', 'win',   '{}', '2026-12-31 23:59:59+09'),
  ('janggi', 'friend', 'loss', '{}', '2026-12-03 11:00+09'),
  ('slitherlink', 'solo', 'win', '{}', '2027-01-01 00:00+09'),     -- next year
  ('slitherlink', 'solo', 'win', '{}', '2027-01-01 00:01+09'),
  ('slitherlink', 'solo', 'win', '{}', '2027-01-01 00:02+09')) x(game, mode, result, detail, at);
insert into public.logic_runs (board_id, game, user_id, kind, started_at, finished_at, ms, result, flag)
select 'recap-' || n, 'masyu', '00000000-0000-0000-0000-0000000eca01', 'new', x.at::timestamptz, x.at::timestamptz, x.ms, x.result, x.flag from (values
  (1, 90000, 'clear', null, '2026-12-01 10:00+09'), (2, 70000, 'clear', null, '2026-12-01 23:59+09'),
  (3, 900, 'clear', 'fast', '2026-12-02 10:00+09'), (4, 800, 'fail', null, '2026-12-02 11:00+09'),
  (5, 60000, 'clear', null, '2027-01-02 10:00+09')) x(n, ms, result, flag, at);
insert into public.slither_runs (challenge_id, user_id, kind, started_at, finished_at, ms, result, flag)
values ('recap-1', '00000000-0000-0000-0000-0000000eca01', 'new', '2026-12-03 10:00+09', '2026-12-03 10:01+09', 50000, 'clear', null),
       ('recap-2', '00000000-0000-0000-0000-0000000eca01', 'region', '2026-12-03 10:00+09', '2026-12-03 10:01+09', 40000, 'clear', null);
insert into public.tower_progress (user_id, best, reached_at) values ('00000000-0000-0000-0000-0000000eca01', 40, '2027-01-02 10:00+09');
insert into public.tower_attempts (user_id, floor, game, limit_ms, finished_at, result) values
  ('00000000-0000-0000-0000-0000000eca01', 12, 'masyu', 1000, '2026-12-20 10:00+09', 'clear'),
  ('00000000-0000-0000-0000-0000000eca01', 13, 'masyu', 1000, '2026-12-20 11:00+09', 'fail'),
  ('00000000-0000-0000-0000-0000000eca01', 40, 'masyu', 1000, '2027-01-02 10:00+09', 'clear');
insert into public.game_results (id, user_id, game, mode, result, detail, played_at) values
  (gen_random_uuid(), '00000000-0000-0000-0000-0000000eca02', 'janggi', 'ai', 'loss', '{}', '2026-12-05 10:00+09');
-- b's own times: every table with a time, none of them valid
insert into public.cube_runs (user_id, no, sym, state, finished_at, ended, ms, flag, void) values
  ('00000000-0000-0000-0000-0000000eca02', 1, 0, 'x', '2026-12-24 10:00+09', 'solved', 1000, 'fast', false),
  ('00000000-0000-0000-0000-0000000eca02', 2, 0, 'x', '2026-12-24 10:00+09', 'solved', 1000, null, true),
  ('00000000-0000-0000-0000-0000000eca02', 3, 0, 'x', '2026-12-24 10:00+09', 'giveup', 1000, null, false);
set local session_replication_role = origin;

-- ── the numbers ──
do $$
declare v jsonb;
begin
  v := public.year_recap_build('00000000-0000-0000-0000-0000000eca01');
  raise notice '% plays: this year, not voided (%)', case when (v ->> 'plays')::int = 6 then 'PASS' else 'FAIL' end, v ->> 'plays';
  raise notice '% days: Korean days (%)', case when (v ->> 'days')::int = 4 then 'PASS' else 'FAIL' end, v ->> 'days';
  raise notice '% clears and wins apart (% / %)', case when (v ->> 'clears')::int = 3 and (v ->> 'wins')::int = 1 then 'PASS' else 'FAIL' end, v ->> 'clears', v ->> 'wins';
  raise notice '% games (%)', case when (v ->> 'games')::int = 3 then 'PASS' else 'FAIL' end, v ->> 'games';
  raise notice '% top game (%)', case when v -> 'top' = '{"game": "masyu", "plays": 3}' then 'PASS' else 'FAIL' end, v -> 'top';
  raise notice '% best: of the top game, no flagged, failed or next-year time (%)', case when v -> 'best' = '{"game": "masyu", "ms": 70000}' then 'PASS' else 'FAIL' end, v -> 'best';
  raise notice '% floor as the year ended (%)', case when (v ->> 'floor')::int = 12 then 'PASS' else 'FAIL' end, v ->> 'floor';
  raise notice '% no id in the answer', case when position('eca01' in v::text) = 0 then 'PASS' else 'FAIL' end;

  v := public.year_recap_build('00000000-0000-0000-0000-0000000eca02');
  raise notice '% light player: one game, no best, no floor (%)', case when v = '{"plays": 1, "days": 1, "clears": 0, "wins": 0, "games": 1, "top": {"game": "janggi", "plays": 1}}' then 'PASS' else 'FAIL' end, v;
  v := public.year_recap_build('00000000-0000-0000-0000-0000000eca03');
  raise notice '% never played: zeros, no top (%)', case when v = '{"plays": 0, "days": 0, "clears": 0, "wins": 0, "games": 0}' then 'PASS' else 'FAIL' end, v;
end $$;

-- ── the window and the preview ──
do $$
declare a uuid := '00000000-0000-0000-0000-0000000eca01'; m uuid := '00000000-0000-0000-0000-0000000eca04'; e uuid := '00000000-0000-0000-0000-0000000eca05';
begin
  raise notice '% one second before: closed', case when public.year_recap_for(a, '2026-12-29 23:59:59+09', false) = '{"status": "before"}' then 'PASS' else 'FAIL' end;
  raise notice '% at midnight 12/30: open', case when public.year_recap_for(a, '2026-12-30 00:00+09', false) ->> 'status' = 'open' then 'PASS' else 'FAIL' end;
  raise notice '% last second 1/3: open', case when public.year_recap_for(a, '2027-01-03 23:59:59+09', false) ->> 'status' = 'open' then 'PASS' else 'FAIL' end;
  raise notice '% at midnight 1/4: over', case when public.year_recap_for(a, '2027-01-04 00:00+09', false) = '{"status": "over"}' then 'PASS' else 'FAIL' end;
  raise notice '% preview: an ordinary member gets nothing', case when public.year_recap_for(e, '2026-12-26 00:00+09', true) = '{"status": "before"}' then 'PASS' else 'FAIL' end;
  raise notice '% preview: the maker sees the card', case when public.year_recap_for(m, '2026-12-26 00:00+09', true) ->> 'status' = 'open' then 'PASS' else 'FAIL' end;
  raise notice '% the maker without the flag: closed', case when public.year_recap_for(m, '2026-12-26 00:00+09', false) = '{"status": "before"}' then 'PASS' else 'FAIL' end;
end $$;

-- ── the kept row ──
do $$
declare b uuid := '00000000-0000-0000-0000-0000000eca02';
begin
  delete from public.year_recap_cache;
  raise notice '% under 50 games: counted every time', case when public.year_recap_for(b, '2026-12-31 11:00+09', false) ->> 'plays' = '1' then 'PASS' else 'FAIL' end;
  update public.year_recap_cache set data = jsonb_set(data, '{plays}', '49') where user_id = b;
  raise notice '% under 50 games: the kept row is not used', case when public.year_recap_for(b, '2026-12-31 11:01+09', false) ->> 'plays' = '1' then 'PASS' else 'FAIL' end;
  set local session_replication_role = replica; -- 49 more: 50 games
  insert into public.game_results (id, user_id, game, mode, result, detail, played_at) select gen_random_uuid(), b, 'janggi', 'ai', 'loss', '{}', '2026-12-30 12:00+09' from generate_series(1, 49);
  set local session_replication_role = origin;
  perform public.year_recap_for(b, '2026-12-31 12:00+09', false);
  set local session_replication_role = replica;
  insert into public.game_results (id, user_id, game, mode, result, detail, played_at) values (gen_random_uuid(), b, 'janggi', 'ai', 'win', '{}', '2026-12-31 12:01+09');
  set local session_replication_role = origin;
  raise notice '% kept for 10 minutes', case when public.year_recap_for(b, '2026-12-31 12:09+09', false) ->> 'plays' = '50' then 'PASS' else 'FAIL' end;
  raise notice '% counted again after them', case when public.year_recap_for(b, '2026-12-31 12:10+09', false) ->> 'plays' = '51' then 'PASS' else 'FAIL' end;
  update public.year_recap_cache set data = jsonb_set(data, '{plays}', '99'), at = '2026-12-31 23:59+09' where user_id = b;
  raise notice '% a row from before the new year is not kept past it', case when public.year_recap_for(b, '2027-01-01 00:01+09', false) ->> 'plays' = '51' then 'PASS' else 'FAIL' end;
  update public.year_recap_cache set data = jsonb_set(data, '{plays}', '99') where user_id = b;
  raise notice '% after it: kept for 6 hours', case when public.year_recap_for(b, '2027-01-01 05:59+09', false) ->> 'plays' = '99'
    and public.year_recap_for(b, '2027-01-01 06:01+09', false) ->> 'plays' = '51' then 'PASS' else 'FAIL' end;
  delete from auth.users where id = b;
  raise notice '% the kept row goes with the account', case when not exists (select 1 from public.year_recap_cache where user_id = b) then 'PASS' else 'FAIL' end;
end $$;

-- ── who may call ──
set local role anon;
do $$ begin
  begin perform public.year_recap(); raise notice 'FAIL anon can call'; exception when insufficient_privilege then raise notice 'PASS anon refused'; end;
end $$;
reset role;
set local role authenticated;
do $$ begin
  perform set_config('request.jwt.claim.sub', '', true);
  begin perform public.year_recap(); raise notice 'FAIL no user id allowed'; exception when insufficient_privilege then raise notice 'PASS no user id refused'; end;
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000eca01', true);
  raise notice '% a member can call it (%)', case when public.year_recap(true) ->> 'status' in ('before', 'open', 'over') then 'PASS' else 'FAIL' end, public.year_recap(true) ->> 'status';
  begin perform public.year_recap_build('00000000-0000-0000-0000-0000000eca01'); raise notice 'FAIL member can read others'; exception when insufficient_privilege then raise notice 'PASS build is internal'; end;
  begin perform public.year_recap_for('00000000-0000-0000-0000-0000000eca01', now(), true); raise notice 'FAIL member can pass an id'; exception when insufficient_privilege then raise notice 'PASS the id form is internal'; end;
  begin perform 1 from public.year_recap_cache; raise notice 'FAIL member can read the kept rows'; exception when insufficient_privilege then raise notice 'PASS no direct read'; end;
end $$;
reset role;
