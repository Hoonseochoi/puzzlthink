// Tries 오늘의 큐브 (20280101001200_daily_cube.sql) on a throwaway database, all in one transaction that is rolled back:
// one cube a day for everybody, the tries of a day, midnight, the day's ranking, the 3-day period and its rewards, the
// days before the daily cube, an old page, the fallback when the list runs out. Limits, cubes and days here are made
// up for the trial; the real ones are private. Never point it at the live database.
//   node --import ./scripts/puzzle-cube/ts.mjs scripts/puzzle-cube/daily.trial.ts | docker exec -i supabase-db psql -U postgres -d ms_test -v ON_ERROR_STOP=1
import { readFileSync } from 'node:fs';
import { applied, faceletText, fromFacelets, randomMoves, solvedCube, type Cube, type Move } from '../../src/lib/cube/engine';
import { guideSolve } from '../../src/lib/cube/guide';

let seed = 4242;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const out: string[] = [];
const say = (s: string) => out.push(s);
const q = (s: string) => `'${s.replaceAll("'", "''")}'`;
const mig = (f: string) => readFileSync(new URL(`../../supabase/migrations/${f}`, import.meta.url), 'utf8').replace(/^begin;$/m, '').replace(/^commit;$/m, '').replace(/^notify .*$/m, '');

say('\\set ON_ERROR_STOP on\n\\set QUIET on');
say(`do $$ begin if current_database() <> 'ms_test' then raise exception 'only in ms_test'; end if; end $$;`);
say('begin;');
say(mig('20280101000800_puzzle_cube.sql'));
const daily = mig('20280101001200_daily_cube.sql');
say(daily); say(daily); // twice: the second run changes nothing

say(`create function pg_temp.ok(p boolean, what text) returns void language plpgsql as $$ begin if p is not true then raise exception 'FAIL: %', what; end if; raise notice 'ok  %', what; end $$;`);
say(`delete from public.cube_config; delete from public.cube_awards; delete from public.cube_periods; delete from public.cube_runs; delete from public.cube_daily; delete from public.cube_scrambles;
insert into public.cube_config values ('look_grace_ms', 3000), ('slack_ms', 2000), ('early_ms', 2000), ('max_run_ms', 1800000), ('max_turns', 800), ('min_ms', 3000), ('min_turns', 25),
  ('max_tps', 20), ('burst_n', 8), ('burst_ms', 200), ('even_n', 20), ('even_cv', 0.05), ('day_starts', 90), ('quit_free', 2), ('quit_wait_s', 45);`);

// numbered cubes (the old challenge, and the fallback), and the cubes of 01-03 … 01-08, each with its way of holding
const numbered: Cube[] = Array.from({ length: 3 }, () => applied(solvedCube(), randomMoves(25, rnd)));
say(`insert into public.cube_scrambles (no, state, turns) values ${numbered.map((c, i) => `(${i + 1}, ${q(faceletText(c))}, 25)`).join(', ')};`);
const DAYS = ['2027-01-03', '2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08'];
const dayCube = DAYS.map(() => applied(solvedCube(), randomMoves(25, rnd))), dayHeld = DAYS.map((_, i) => (i * 7 + 5) % 24);
say(`insert into public.cube_daily (day, state, sym) values ${DAYS.map((d, i) => `(${q(d)}, ${q(faceletText(dayCube[i]))}, ${dayHeld[i]})`).join(', ')};`);
// what everybody must get that day: the server's cube_orient(state, sym), spelt the same way here
const IDX = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz01';
const tr = (s: string, from: string, to: string) => [...s].map((ch) => { const i = from.indexOf(ch); return i < 0 ? ch : to[i]; }).join('');
function orient(state: string, sym: number) {
  let s = state;
  for (const c of ['', 'x', 'xx', 'xxx', 'yx', 'yxxx'][Math.floor(sym / 4)] + 'y'.repeat(sym % 4)) {
    s = c === 'x' ? tr(tr('STUVWXYZaPMJQNKROLbcdefghij10zyxwvutmpslorknqIHGFEDCBA', IDX, s), 'URFDLB', 'BRUFLD') : tr(tr('GDAHEBIFCtuvwxyz01JKLMNOPQRdgjcfibehSTUVWXYZaklmnopqrs', IDX, s), 'URFDLB', 'UFLDBR');
  }
  return s;
}
const dealt = DAYS.map((_, i) => fromFacelets(orient(faceletText(dayCube[i]), dayHeld[i]))!);
const solve = dealt.map((c) => guideSolve(c).moves);
const legacySolve = numbered.map((c) => guideSolve(c).moves);
// a hand's rhythm: uneven gaps
const steps = (ms: readonly Move[], gap: number) => { let t = 0; return JSON.stringify(ms.flatMap((m, i) => { if (i) t += Math.round(gap * (0.35 + 1.3 * rnd())); return [m, t]; })); };
const lastOf = (s: string) => { const a = JSON.parse(s) as number[]; return a[a.length - 1]; };

say(`create function pg_temp.kid(n int) returns uuid language sql as $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
insert into auth.users (id, email, aud, role) select pg_temp.kid(n), 'kid' || n || '@trial.invalid', 'authenticated', 'authenticated' from generate_series(1, 14) n on conflict (id) do nothing;
insert into public.profiles (id, nickname) select pg_temp.kid(n), 'kid' || n from generate_series(1, 14) n on conflict (id) do update set nickname = excluded.nickname, show_in_hall = true;
create function pg_temp.be(n int) returns void language sql as $$ select set_config('request.jwt.claims', case when n is null then '' else json_build_object('sub', pg_temp.kid(n), 'role', 'authenticated')::text end, true), set_config('request.jwt.claim.sub', case when n is null then '' else pg_temp.kid(n)::text end, true) $$;
create or replace function public.kst_today() returns date language sql stable as $$ select coalesce(nullif(current_setting('trial.day', true), '')::date, (now() at time zone 'Asia/Seoul')::date) $$;
create function pg_temp.start(n int) returns jsonb language plpgsql as $$ begin perform pg_temp.be(n); return public.cube_start(); end $$;
-- the run's clock began p_took + 300 ms ago (the look before it): its steps of p_took ms are then the player's own time
create function pg_temp.clock(p_run uuid, p_took int) returns void language sql as $$
  update public.cube_runs set go_at = clock_timestamp() - make_interval(secs => (p_took + 300) / 1000.0), shown_at = clock_timestamp() - make_interval(secs => (p_took + 300) / 1000.0 + 6) where id = p_run $$;
create table pg_temp.r (k text primary key, j jsonb, f jsonb);
-- starts as member n, sets the clock, sends the steps: r.j = the start, r.f = the finish
create function pg_temp.play(k text, n int, p_steps text, p_took int) returns jsonb language plpgsql as $$ declare j jsonb; f jsonb; begin
  j := pg_temp.start(n); if j ? 'error' then raise exception 'FAIL: start % %', k, j; end if;
  perform pg_temp.clock((j ->> 'id')::uuid, p_took); f := public.cube_finish((j ->> 'id')::uuid, p_steps::jsonb);
  insert into pg_temp.r values (k, j, f); return f; end $$;
create function pg_temp.ms(k text) returns int language sql as $$ select (f ->> 'ms')::int from pg_temp.r where r.k = $1 $$;`);

// ── 1. before daily_from: the numbered cubes, exactly as before ──
say(`select set_config('trial.day', '2027-01-02', true);`);
say(`do $$ declare j jsonb; begin
  j := pg_temp.start(1);
  perform pg_temp.ok((j ->> 'no')::int between 1 and 3 and not j ? 'day' and (select count(*) from jsonb_object_keys(j)) = 4, 'no daily_from: a numbered cube, the start as before');
  perform pg_temp.ok(public.cube_lobby() -> 'daily' = '{"on": false, "from": null}', 'no daily_from: the lobby says the daily cube is off');
  perform public.cube_giveup((j ->> 'id')::uuid);
end $$;`);
say(`insert into public.cube_config values ('daily_from', 20270103), ('daily_tries', 3);`);
say(`select pg_temp.ok(public.cube_lobby() -> 'daily' = '{"on": false, "from": "2027-01-03"}' and public.cube_today() is null, 'the day before daily_from: still off, and the lobby knows the first day');`);
// a numbered cube solved on 01-02 (period 5 = 01-02 … 01-04) by kid7: it must keep counting for the period
{
  const st = steps(legacySolve[0], 200), took = lastOf(st);
  say(`do $$ declare j jsonb; f jsonb; begin
    j := pg_temp.start(7); update public.cube_runs set no = 1, sym = 0, state = (select state from public.cube_scrambles where no = 1) where id = (j ->> 'id')::uuid;
    perform pg_temp.clock((j ->> 'id')::uuid, ${took}); f := public.cube_finish((j ->> 'id')::uuid, ${q(st)}::jsonb);
    perform pg_temp.ok((f ->> 'ok')::boolean and (f ->> 'period')::int = 5 and (f ->> 'no')::int = 1 and not f ? 'day', 'before the daily cube a numbered solve counts as before');
  end $$;`);
  say(`select pg_temp.start(8) \\gset x_`); // kid8 leaves a numbered cube open over the switch
}

// ── 2. the first daily day: the same cube for everybody, three tries ──
say(`select set_config('trial.day', '2027-01-03', true);`);
say(`do $$ declare a jsonb; b jsonb; begin
  a := pg_temp.start(1); b := pg_temp.start(2);
  perform pg_temp.ok(a ->> 'state' = ${q(faceletText(dealt[0]))} and b ->> 'state' = a ->> 'state', 'two members get the same stickers held the same way');
  perform pg_temp.ok(a ->> 'day' = '2027-01-03' and a -> 'no' = 'null' and (a ->> 'tries')::int = 3 and (a ->> 'left')::int = 2 and (a ->> 'lookMs')::int = 15000 and a ? 'id', 'the start gives the day, the tries left after this one, and what an old page needs');
  perform pg_temp.ok(not exists (select 1 from jsonb_object_keys(a) k where k in ('sym', 'turns')) and position(${q(faceletText(dayCube[1]))} in public.cube_lobby()::text) = 0, 'nothing else about the cube, and never tomorrow''s');
  perform public.cube_giveup((b ->> 'id')::uuid); perform pg_temp.be(1); perform public.cube_giveup((a ->> 'id')::uuid);
  delete from public.cube_runs where id in ((a ->> 'id')::uuid, (b ->> 'id')::uuid); delete from public.game_results where id in ((a ->> 'id')::uuid, (b ->> 'id')::uuid);
end $$;`);
say(`select pg_temp.be(8); select pg_temp.ok(public.cube_lobby() -> 'daily' ->> 'left' = '3', 'a numbered cube left open does not use a try of the day');
select pg_temp.start(8) \\gset x_
select pg_temp.ok((select count(*) = 1 from public.cube_runs where user_id = pg_temp.kid(8) and finished_at is null and day = '2027-01-03')
  and exists (select 1 from public.cube_runs where user_id = pg_temp.kid(8) and day is null and ended = 'left'), 'the numbered cube left open ends as left when today''s is dealt');
select public.cube_giveup(id) from public.cube_runs where user_id = pg_temp.kid(8) and finished_at is null \\gset x_`);

// kid1: three solves, the best counts; the 4th start is refused
const k1a = steps(solve[0], 520), k1b = steps(solve[0], 300), k1c = steps(solve[0], 420), k2 = steps(solve[0], 380);
say(`select pg_temp.play('k1a', 1, ${q(k1a)}, ${lastOf(k1a)}) \\gset x_
select pg_temp.ok((select (f ->> 'ok')::boolean and (f ->> 'ms')::int = ${lastOf(k1a)} and f ->> 'day' = '2027-01-03' and (f ->> 'today')::boolean and (f ->> 'dayRank')::int = 1 and (f ->> 'dayPlayers')::int = 1
  and (f ->> 'dayBest')::boolean and (f ->> 'left')::int = 2 and (f ->> 'tries')::int = 3 and (f ->> 'period')::int = 5 and (f ->> 'rank')::int = 2 and f -> 'badges' = '["cb-clear"]' and not (f ->> 'record')::boolean and f -> 'no' = 'null' from pg_temp.r where k = 'k1a'),
  'try 1: solved, 1st of the day, 2nd of the period (behind the numbered solve), 2 tries left');
select pg_temp.play('k1b', 1, ${q(k1b)}, ${lastOf(k1b)}) \\gset x_
select pg_temp.ok((select (f ->> 'dayBest')::boolean and (f ->> 'dayPrevMs')::int = ${lastOf(k1a)} and (f ->> 'left')::int = 1 and (f ->> 'best')::boolean from pg_temp.r where k = 'k1b'), 'try 2: faster, a new best of the day and of the period');
select pg_temp.play('k1c', 1, ${q(k1c)}, ${lastOf(k1c)}) \\gset x_
select pg_temp.ok((select not (f ->> 'dayBest')::boolean and (f ->> 'left')::int = 0 and (f ->> 'dayRank')::int = 1 from pg_temp.r where k = 'k1c'), 'try 3: slower, the best stays, no tries left');
select pg_temp.ok(pg_temp.start(1) = '{"day": "2027-01-03", "error": "day_limit", "tries": 3}' and (select count(*) = 3 from public.cube_runs where user_id = pg_temp.kid(1) and day = '2027-01-03'), 'the 4th start is refused (day_limit, as an old page knows it) and deals nothing');
select pg_temp.ok((select ms = ${Math.min(lastOf(k1a), lastOf(k1b), lastOf(k1c))} from public.cube_day_rows('2027-01-03') where user_id = pg_temp.kid(1))
  and (select ms = ${Math.min(lastOf(k1a), lastOf(k1b), lastOf(k1c))} and day = '2027-01-03' from public.cube_rows(5) where user_id = pg_temp.kid(1)), 'the best of the three tries is in 오늘 순위 and in the 3-day ranking');
select pg_temp.play('k2', 2, ${q(k2)}, ${lastOf(k2)}) \\gset x_
select pg_temp.ok((select (f ->> 'dayRank')::int = ${lastOf(k2) < Math.min(lastOf(k1a), lastOf(k1b), lastOf(k1c)) ? 1 : 2} and (f ->> 'dayPlayers')::int = 2 and (f ->> 'left')::int = 2 from pg_temp.r where k = 'k2'), 'a second member on the same cube ranks against the first');`);

// kid3: the look counts as a try; an open try is handed back, not dealt again
say(`do $$ declare a jsonb; b jsonb; c jsonb; begin
  a := pg_temp.start(3); perform public.cube_giveup((a ->> 'id')::uuid);
  b := pg_temp.start(3);
  perform pg_temp.ok((a ->> 'left')::int = 2 and (b ->> 'left')::int = 1 and b ->> 'id' <> a ->> 'id', 'leaving during the look used a try');
  update public.cube_runs set shown_at = clock_timestamp() - interval '6 s' where id = (b ->> 'id')::uuid;
  c := pg_temp.start(3);
  perform pg_temp.ok(c ->> 'id' = b ->> 'id' and (c ->> 'resume')::boolean and (c ->> 'left')::int = 1 and (c ->> 'lookMs')::int between 8500 and 9100 and c ->> 'state' = b ->> 'state', 'a try still open is handed back with the look that is left, and costs nothing more');
  perform pg_temp.ok((select count(*) = 2 from public.cube_runs where user_id = pg_temp.kid(3)), 'two tries used, two runs');
  perform pg_temp.ok(public.cube_lobby() -> 'daily' ->> 'open' = 'true', 'the lobby knows a try is open');
  perform public.cube_giveup((c ->> 'id')::uuid);
  perform pg_temp.ok(public.cube_lobby() -> 'daily' ->> 'open' = 'false' and public.cube_lobby() -> 'daily' ->> 'left' = '1', 'given up: closed, one try left');
end $$;`);

// the lobby, practice, old pages
say(`select pg_temp.be(1);
select pg_temp.ok((select (l -> 'daily' ->> 'on')::boolean and l -> 'daily' ->> 'day' = '2027-01-03' and (l -> 'daily' ->> 'left')::int = 0 and (l -> 'daily' ->> 'tries')::int = 3
  and (l -> 'daily' -> 'best' ->> 'ms')::int = ${Math.min(lastOf(k1a), lastOf(k1b), lastOf(k1c))} and (l -> 'daily' ->> 'players')::int = 2 and jsonb_array_length(l -> 'daily' -> 'ranking') = 2
  and (l -> 'daily' ->> 'nextAt')::bigint = extract(epoch from timestamptz '2027-01-04 00:00+09') * 1000 and l -> 'daily' -> 'yesterday' = '[]' from (select public.cube_lobby() l) x), 'lobby: today''s cube, my best, 오늘 순위, the next cube at midnight KST');
select pg_temp.ok((select (select count(*) from jsonb_object_keys(l) k where k in ('period', 'starts', 'ends', 'closesAt', 'now', 'ready', 'cubes', 'ranking', 'players', 'me', 'last', 'designs', 'best', 'solved', 'runs')) = 15
  and l -> 'ranking' -> 0 ? 'no' and l -> 'runs' -> 0 ? 'no' and (l -> 'me' ->> 'ms')::int > 0 from (select public.cube_lobby() l) x), 'an old page finds every key it reads');
select pg_temp.ok((select j ->> 'state' = ${q(faceletText(dealt[0]))} and j ->> 'day' = '2027-01-03' from (select public.cube_daily_practice() j) x), 'tries used up: today''s cube again for practice, held the same way');
select pg_temp.be(2); select pg_temp.ok(public.cube_daily_practice() = '{"error": "tries"}', 'with tries left, no peeking at the cube');
select pg_temp.be(null);
do $$ begin perform public.cube_daily_practice(); raise exception 'FAIL: guest practice'; exception when others then if sqlerrm <> 'sign_in' then raise; end if; raise notice 'ok  guests get no cube'; end $$;
select pg_temp.ok((public.cube_lobby() -> 'daily' ->> 'players')::int = 2 and public.cube_lobby() -> 'daily' -> 'left' = 'null', 'a guest sees 오늘 순위');
select pg_temp.ok(not has_function_privilege('authenticated', 'public.cube_day_cube(date)', 'execute') and not has_table_privilege('authenticated', 'public.cube_daily', 'select') and not has_table_privilege('anon', 'public.cube_daily', 'select')
  and has_function_privilege('authenticated', 'public.cube_daily_practice()', 'execute') and not has_function_privilege('anon', 'public.cube_daily_practice()', 'execute'), 'the days'' cubes are closed to clients');`);

// fairness stays: a too fast solve is kept with its flag and never ranks; a voided run leaves 오늘 순위
const fast = steps(solve[0], 12), s10 = steps(solve[1], 400);
say(`select pg_temp.play('fast', 9, ${q(fast)}, ${lastOf(fast)}) \\gset x_
select pg_temp.ok((select (f ->> 'flag')::boolean and f ->> 'dayRank' is null and f -> 'badges' = '[]' from pg_temp.r where k = 'fast') and not exists (select 1 from public.cube_day_rows('2027-01-03') where user_id = pg_temp.kid(9)), 'a flagged solve never enters 오늘 순위');
do $$ declare j jsonb; begin j := pg_temp.start(10); perform pg_temp.clock((j ->> 'id')::uuid, ${lastOf(s10)});
  perform pg_temp.ok(public.cube_finish((j ->> 'id')::uuid, ${q(s10)}::jsonb) ->> 'why' = 'unsolved', 'another day''s solve does not solve today''s cube'); perform public.cube_giveup((j ->> 'id')::uuid); end $$;
select pg_temp.play('k11', 11, ${q(steps(solve[0], 350))}, ${lastOf(steps(solve[0], 350))}) \\gset x_
select public.cube_void((select id from public.cube_runs where user_id = pg_temp.kid(11) and ended = 'solved')) \\gset x_
select pg_temp.ok(not exists (select 1 from public.cube_day_rows('2027-01-03') where user_id = pg_temp.kid(11)) and not exists (select 1 from public.cube_rows(5) where user_id = pg_temp.kid(11)), 'a voided run leaves 오늘 순위 and the 3-day ranking');`);

// ── 3. midnight: a run belongs to the day of its cube ──
{
  const st = steps(solve[0], 450), took = lastOf(st);
  say(`do $$ declare a jsonb; f jsonb; o jsonb; n jsonb; begin
    a := pg_temp.start(4); o := pg_temp.start(5);     -- both dealt on 01-03, "at 23:59"
    perform set_config('trial.day', '2027-01-04', true);
    perform pg_temp.be(4); perform pg_temp.clock((a ->> 'id')::uuid, ${took}); f := public.cube_finish((a ->> 'id')::uuid, ${q(st)}::jsonb);
    perform pg_temp.ok((f ->> 'ok')::boolean and f ->> 'day' = '2027-01-03' and not (f ->> 'today')::boolean and (f ->> 'period')::int = 5 and (f ->> 'dayRank')::int between 1 and 4 and (f ->> 'left')::int = 2,
      'dealt before midnight, solved after: it counts for yesterday''s cube and its period');
    perform pg_temp.ok(exists (select 1 from public.cube_day_rows('2027-01-03') where user_id = pg_temp.kid(4)) and not exists (select 1 from public.cube_day_rows('2027-01-04') where user_id = pg_temp.kid(4))
      and public.cube_lobby() -> 'daily' ->> 'left' = '3' and public.cube_lobby() -> 'daily' ->> 'day' = '2027-01-04', '… not for today''s ranking, and today''s three tries are all there');
    perform pg_temp.ok(jsonb_array_length(public.cube_lobby() -> 'daily' -> 'yesterday') = 3 and public.cube_lobby() -> 'daily' -> 'yesterday' -> 0 ->> 'rank' = '1' and public.cube_lobby() -> 'daily' -> 'ranking' = '[]', 'the next day: yesterday''s top three, an empty 오늘 순위');
    n := pg_temp.start(4);
    perform pg_temp.ok(n ->> 'state' = ${q(faceletText(dealt[1]))} and n ->> 'state' <> a ->> 'state' and (n ->> 'left')::int = 2, 'after midnight a new cube is dealt');
    perform public.cube_giveup((n ->> 'id')::uuid);
    n := pg_temp.start(5);
    perform pg_temp.ok(n ->> 'day' = '2027-01-04' and not n ? 'resume' and (n ->> 'left')::int = 2 and (select ended = 'left' from public.cube_runs where id = (o ->> 'id')::uuid), 'yesterday''s open try is not handed back: it ends, today''s cube is dealt');
    perform public.cube_giveup((n ->> 'id')::uuid);
  end $$;`);
}

// ── 4. the 3-day period closes; a try dealt before its midnight is waited for ──
{
  const st = steps(solve[1], 280), took = lastOf(st);
  say(`select pg_temp.start(6) as k6 \\gset`);   // dealt on 01-04, the period's last day
  say(`select set_config('trial.day', '2027-01-05', true);
select pg_temp.be(1);
select pg_temp.ok(public.cube_lobby() -> 'last' = '[]' and not exists (select 1 from public.cube_periods where period = 5), 'a try of the closed period is still open: the period waits');
select pg_temp.be(6); select pg_temp.clock((select id from public.cube_runs where user_id = pg_temp.kid(6) and finished_at is null), ${took});
select public.cube_finish((select id from public.cube_runs where user_id = pg_temp.kid(6) and finished_at is null), ${q(st)}::jsonb) as f6 \\gset
select pg_temp.ok((:'f6'::jsonb ->> 'period')::int = 5 and :'f6'::jsonb ->> 'day' = '2027-01-04' and not exists (select 1 from public.cube_periods where period = 5), 'it is solved into period 5');
select pg_temp.be(1); select public.cube_lobby() \\gset x_
select pg_temp.ok(exists (select 1 from public.cube_periods where period = 5) and (select count(*) from public.cube_awards where period = 5) = (select least(10, count(*)) from public.cube_rows(5)), 'then the period closes, top ten awarded');
select pg_temp.ok((select user_id = pg_temp.kid(7) and no = 1 and day is null from public.cube_awards where period = 5 and rank = 1)
  and (select day = '2027-01-03' and no is null from public.cube_awards where period = 5 and user_id = pg_temp.kid(1))
  and exists (select 1 from public.cube_awards where period = 5 and user_id = pg_temp.kid(6) and day = '2027-01-04'), 'the numbered solve of 01-02 still won period 5; daily winners carry their day');
select pg_temp.ok((select array_agg(user_id) = array[pg_temp.kid(7)] from public.profile_icons where icon = 'cb-king' and revoked_at is null) and public.cube_designs(pg_temp.kid(7)) = '{basic,starlight,celadon}'
  and public.cube_designs(pg_temp.kid(1)) = '{basic,starlight,celadon}' and public.cube_designs(pg_temp.kid(13)) = '{basic}', 'rewards unchanged: 1st holds cb-king, top 5 / top 10 their designs');
select pg_temp.ok((select count(*) = (select least(10, count(*)) from public.cube_rows(5)) from public.cube_awards where period = 5) and public.cube_lobby() -> 'last' -> 0 ->> 'name' = 'kid7' and public.cube_lobby() -> 'last' -> 1 ->> 'day' is not null, 'last period''s list for the lobby');
select pg_temp.ok((public.cube_ranking(5) -> 'ranking' -> 0 ->> 'name') = 'kid7' and (public.cube_ranking(5) -> 'ranking' -> 1 ->> 'day') in ('2027-01-03', '2027-01-04'), 'cube_ranking of the past period, with days');
select set_config('trial.day', '2027-01-04', true);
select pg_temp.ok((select count(*) = 5 and min(rnk) = 1 from public.challenge_rows('puzzle_cube')) and (select count(*) = 5 from public.cube_rows(5)), 'challenge_rows still reads the period (daily and numbered solves)');
select set_config('trial.day', '2027-01-05', true);`);
}

// ── 5. the list runs out: a numbered cube picked by the date, the same for everybody ──
say(`delete from public.cube_daily where day = '2027-01-06';
select set_config('trial.day', '2027-01-06', true);
do $$ declare a jsonb; b jsonb; c jsonb; begin
  a := pg_temp.start(1); b := pg_temp.start(2);
  perform pg_temp.ok(a ->> 'state' = b ->> 'state' and a -> 'no' = 'null' and exists (select 1 from public.cube_scrambles s cross join generate_series(0, 23) g where public.cube_orient(s.state, g) = a ->> 'state')
    and (select no is not null and day = '2027-01-06' from public.cube_runs where id = (a ->> 'id')::uuid), 'no cube for the day: a numbered one by the date, still the same for everybody');
  perform public.cube_giveup((b ->> 'id')::uuid); perform pg_temp.be(1); perform public.cube_giveup((a ->> 'id')::uuid);
  perform set_config('trial.day', '2027-01-07', true);
  c := pg_temp.start(1); perform pg_temp.ok(c ->> 'state' = ${q(faceletText(dealt[4]))}, 'the next day with a row is its own cube again'); perform public.cube_giveup((c ->> 'id')::uuid);
end $$;`);

// ── 6. the owner's switches ──
say(`select pg_temp.start(2) \\gset x_
select pg_temp.be(1);
update public.cube_config set value = 5 where key = 'daily_tries';
select pg_temp.ok(public.cube_lobby() -> 'daily' ->> 'left' = '4' and public.cube_lobby() -> 'daily' ->> 'tries' = '5', 'daily_tries changes without a deploy');
delete from public.cube_config where key = 'daily_from';
select pg_temp.ok(public.cube_lobby() -> 'daily' ->> 'on' = 'false', 'daily_from removed: the daily cube is off');
select pg_temp.ok((pg_temp.start(1) ->> 'no')::int in (1, 2, 3), '… and the numbered cubes come back');
select pg_temp.ok((select count(*) = 1 from public.cube_runs where finished_at is null and day = '2027-01-07' and user_id = pg_temp.kid(2)), 'kid2 has today''s try open');
select pg_temp.start(2) as j2 \\gset
select pg_temp.ok((:'j2'::jsonb ->> 'no')::int in (1, 2, 3) and (select count(*) = 0 from public.cube_runs where finished_at is null and day is not null), 'an old open daily try ends when a numbered cube is dealt');`);
say('rollback;\n\\echo all ok');
console.log(out.join('\n'));
