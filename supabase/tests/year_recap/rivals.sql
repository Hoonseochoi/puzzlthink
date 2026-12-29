-- Whom I beat, who beat me, my longest day, where I stand (20280101007500_year_recap_rivals.sql). Runs after test.sql.
insert into auth.users (id, email) select ('00000000-0000-0000-0000-0000000ecb0' || n)::uuid, null from generate_series(1, 5) n;
set local session_replication_role = replica;
insert into public.profiles (id, nickname, show_in_hall) values
  ('00000000-0000-0000-0000-0000000ecb01', 'recap-me', true), ('00000000-0000-0000-0000-0000000ecb02', 'recap-prey', true),
  ('00000000-0000-0000-0000-0000000ecb03', 'recap-boss', true), ('00000000-0000-0000-0000-0000000ecb04', 'recap-hidden', false),
  ('00000000-0000-0000-0000-0000000ecb05', 'recap-stranger', true)
  on conflict (id) do update set nickname = excluded.nickname, show_in_hall = excluded.show_in_hall;
create function pg_temp.put(who int, game text, result text, vs int[], at timestamptz, extra jsonb default '{}') returns void language sql as $$
  insert into public.game_results (id, user_id, game, mode, result, detail, played_at) values (gen_random_uuid(), ('00000000-0000-0000-0000-0000000ecb0' || who)::uuid, game, 'friend', result,
    jsonb_build_object('vs', (select jsonb_agg('00000000-0000-0000-0000-0000000ecb0' || v) from unnest(vs) v)) || extra, at) $$;
-- I beat 2 four times (three at wallgo2), lose once; 2's own row of a loss must not count again
select pg_temp.put(1, 'wallgo2', 'win', '{2}', '2026-12-01 10:00+09'::timestamptz + n * interval '1 hour') from generate_series(1, 3) n;
select pg_temp.put(2, 'wallgo2', 'loss', '{1}', '2026-12-01 10:00+09'::timestamptz + n * interval '1 hour') from generate_series(1, 3) n;
select pg_temp.put(1, 'hit_stay', 'win', '{2,3}', '2026-12-02 10:00+09');            -- a room of three: beats both
select pg_temp.put(2, 'janggi', 'win', '{1}', '2026-12-02 12:00+09'), pg_temp.put(1, 'janggi', 'loss', '{2}', '2026-12-02 12:00+09');
-- 3 wins four rooms with me in them, one of them a room of three
select pg_temp.put(3, 'gyulhap', 'win', '{1}', '2026-12-03 10:00+09'::timestamptz + n * interval '1 hour') from generate_series(1, 3) n;
select pg_temp.put(3, 'hit_stay', 'win', '{1,2}', '2026-12-04 10:00+09'), pg_temp.put(1, 'hit_stay', 'loss', '{2,3}', '2026-12-04 10:00+09');
-- both survived the same round: counts for neither
select pg_temp.put(1, 'russian_roulette', 'win', '{3}', '2026-12-05 10:00:00+09'), pg_temp.put(3, 'russian_roulette', 'win', '{1}', '2026-12-05 10:00:03+09');
-- none of these count: matched strangers, voided, next year
select pg_temp.put(1, 'wallgo2', 'win', '{5}', '2026-12-06 10:00+09'::timestamptz + n * interval '1 hour', '{"open": true}') from generate_series(1, 9) n;
select pg_temp.put(1, 'wallgo2', 'win', '{5}', '2026-12-07 10:00+09'::timestamptz + n * interval '1 minute', '{"voided": true}') from generate_series(1, 9) n;
select pg_temp.put(1, 'wallgo2', 'win', '{5}', '2027-01-01 10:00+09'::timestamptz + n * interval '1 minute') from generate_series(1, 9) n;
delete from public.year_recap_ranks; -- counted while test.sql called the door
insert into public.year_recap_ranks (game, plays, members, at) select x.g, x.p, x.m, '2026-12-31 11:00+09' from (values
  ('', 1, 1000), ('', 20, 400), ('', 500, 200), ('wallgo2', 1, 500), ('wallgo2', 12, 90), ('wallgo2', 13, 9), ('wallgo2', 40, 2)) x(g, p, m);
set local session_replication_role = origin;

do $$
declare v jsonb; me uuid := '00000000-0000-0000-0000-0000000ecb01';
begin
  v := public.year_recap_more(me, '2026-12-31 11:30+09');
  raise notice '% most beaten: 4 to 1, with the game (%)', case when v #> '{people,beat}' = '{"name": "recap-prey", "w": 4, "l": 1, "game": "wallgo2", "n": 3}' then 'PASS' else 'FAIL' end, v #> '{people,beat}';
  raise notice '% most lost to: rooms of three count, a shared win does not (%)', case when v #> '{people,lost}' = '{"name": "recap-boss", "w": 1, "l": 4, "game": "gyulhap", "n": 3}' then 'PASS' else 'FAIL' end, v #> '{people,lost}';
  raise notice '% strangers, voided and next year are left out', case when position('stranger' in v::text) = 0 then 'PASS' else 'FAIL' end;
  raise notice '% no id in the answer', case when position('ecb0' in v::text) = 0 then 'PASS' else 'FAIL' end;
  raise notice '% the longest day (%)', case when v -> 'day' = '{"on": "2026-12-06", "plays": 9}' then 'PASS' else 'FAIL' end, v -> 'day';
  raise notice '% standing: 12 games at wallgo2, 9 members have more, of 500 (%)', case when v -> 'rank' = '{"game": "wallgo2", "plays": 12, "pct": 2, "place": 10}' then 'PASS' else 'FAIL' end, v -> 'rank';
  raise notice '% the counts are kept for an hour', case when (select count(*) from public.year_recap_ranks) = 7 then 'PASS' else 'FAIL' end;
  perform public.year_recap_ranks_refresh('2026-12-31 12:01+09');
  raise notice '% and counted again after it', case when (select r.members from public.year_recap_ranks r where r.game = 'wallgo2' and r.plays = 12) >= 1 and (select min(r.at) from public.year_recap_ranks r) = '2026-12-31 12:01+09' then 'PASS' else 'FAIL' end;
  raise notice '% the door carries it', case when public.year_recap_for(me, '2026-12-31 12:01+09', false) #>> '{people,beat,w}' = '4' then 'PASS' else 'FAIL' end;
  update public.profiles set show_in_hall = false where nickname = 'recap-prey';
  v := public.year_recap_more(me, '2026-12-31 12:02+09');
  raise notice '% a member off the boards has no name on it (%)', case when v #> '{people,beat}' = '{"w": 4, "l": 1, "game": "wallgo2", "n": 3}' then 'PASS' else 'FAIL' end, v #> '{people,beat}';
  v := public.year_recap_more('00000000-0000-0000-0000-0000000eca03', '2026-12-31 12:02+09');
  raise notice '% never played: nothing (%)', case when v = '{}' then 'PASS' else 'FAIL' end, v;
end $$;
set local role authenticated;
do $$ begin
  begin perform public.year_recap_more('00000000-0000-0000-0000-0000000ecb01', now()); raise notice 'FAIL a member can ask about others'; exception when insufficient_privilege then raise notice 'PASS internal: more'; end;
  begin perform 1 from public.year_recap_ranks; raise notice 'FAIL a member can read the counts'; exception when insufficient_privilege then raise notice 'PASS internal: ranks'; end;
end $$;
reset role;
