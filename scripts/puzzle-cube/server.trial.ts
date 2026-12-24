// Tries the cube's server on a throwaway database, all in one transaction that is rolled back: the replay against the
// page's own engine, real and forged solves, the start limits, the 3-day periods and their rewards. The limits and cubes
// here are made up for the trial; the real ones are private. Never point it at the live database.
//   node --import ./scripts/puzzle-cube/ts.mjs scripts/puzzle-cube/server.trial.ts | docker exec -i supabase-db psql -U postgres -d ms_test -v ON_ERROR_STOP=1
import { readFileSync } from 'node:fs';
import { applied, faceletText, fromFacelets, mergedLength, randomMoves, solvedCube, type Cube, type Move } from '../../src/lib/cube/engine';
import { guideSolve } from '../../src/lib/cube/guide';
import { heldAs } from './held';

let seed = 77;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const out: string[] = [];
const say = (s: string) => out.push(s);
const q = (s: string) => `'${s.replaceAll("'", "''")}'`;

say('\\set ON_ERROR_STOP on\n\\set QUIET on');
say(`do $$ begin if current_database() <> 'ms_test' then raise exception 'only in ms_test'; end if; end $$;`);
say('begin;');
const sql = readFileSync(new URL('../../supabase/migrations/20280101000800_puzzle_cube.sql', import.meta.url), 'utf8')
  .replace(/^begin;$/m, '').replace(/^commit;$/m, '').replace(/^notify .*$/m, '');
say(sql); say(sql); // twice: the second run changes nothing
// 오늘의 큐브 on top, but not switched on (no daily_from): everything below must work as it did (daily.trial.ts tries it on)
const daily = readFileSync(new URL('../../supabase/migrations/20280101001200_daily_cube.sql', import.meta.url), 'utf8')
  .replace(/^begin;$/m, '').replace(/^commit;$/m, '').replace(/^notify .*$/m, '');
say(daily); say(daily);

say(`create function pg_temp.ok(p boolean, what text) returns void language plpgsql as $$ begin if p is not true then raise exception 'FAIL: %', what; end if; raise notice 'ok  %', what; end $$;`);
say(`insert into public.cube_config values ('look_grace_ms', 3000), ('slack_ms', 2000), ('early_ms', 2000), ('max_run_ms', 1800000), ('max_turns', 800), ('min_ms', 3000), ('min_turns', 25),
  ('max_tps', 20), ('burst_n', 8), ('burst_ms', 200), ('even_n', 20), ('even_cv', 0.05), ('day_starts', 90), ('quit_free', 2), ('quit_wait_s', 45);`);

// 1. the SQL cube and the page's cube agree: 40 random cubes, every way of holding, every turn
const states: string[] = [], turned: string[] = [];
for (let i = 0; i < 40; i++) {
  const c = applied(solvedCube(), randomMoves(25, rnd)); states.push(faceletText(c));
  for (let m = 0; m < 18; m++) turned.push(`(${q(faceletText(c))}, ${m}, ${q(faceletText(applied(c, [m])))})`);
}
say(`select pg_temp.ok(not exists (select 1 from (values ${turned.join(',')}) v(s, m, t) where public.cube_turn(v.s, v.m) <> v.t), 'SQL turns = the page''s turns (720)');`);
const held = states.map((s) => { const c = fromFacelets(s)!; return `(${q(s)}, array[${Array.from({ length: 24 }, (_, g) => q(faceletText(heldAs(c, g)))).join(',')}])`; });
say(`select pg_temp.ok(not exists (select 1 from (values ${held.join(',')}) v(s, ways) cross join generate_series(0, 23) g where not public.cube_orient(v.s, g) = any(v.ways))
  and (select count(distinct public.cube_orient(${q(states[0])}, g)) from generate_series(0, 23) g) = 24, 'cube_orient = 24 true ways of holding (960)');`);

// 2. runs. Five trial cubes; a run's cube is put in place by hand so that its solve is known.
const cubes: Cube[] = [], solves: Move[][] = [];
for (let i = 0; i < 5; i++) { const c = applied(solvedCube(), randomMoves(25, rnd)); cubes.push(c); solves.push(guideSolve(c).moves); }
say(`insert into public.cube_scrambles (no, state, turns) values ${cubes.map((c, i) => `(${i + 1}, ${q(faceletText(c))}, 25)`).join(', ')};`);
// a hand's rhythm: uneven gaps
const steps = (ms: readonly Move[], gap: number, even = false) => { let t = 0; return JSON.stringify(ms.flatMap((m, i) => { if (i) t += even ? gap : Math.round(gap * (0.35 + 1.3 * rnd())); return [m, t]; })); };
const lastOf = (s: string) => { const a = JSON.parse(s) as number[]; return a[a.length - 1]; };

say(`create function pg_temp.kid(n int) returns uuid language sql as $$ select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid $$;
insert into auth.users (id, email, aud, role) select pg_temp.kid(n), 'kid' || n || '@trial.invalid', 'authenticated', 'authenticated' from generate_series(1, 14) n;
insert into public.profiles (id, nickname) select pg_temp.kid(n), 'kid' || n from generate_series(1, 14) n on conflict (id) do update set nickname = excluded.nickname;
create function pg_temp.be(n int) returns void language sql as $$ select set_config('request.jwt.claims', case when n is null then '' else json_build_object('sub', pg_temp.kid(n), 'role', 'authenticated')::text end, true), set_config('request.jwt.claim.sub', case when n is null then '' else pg_temp.kid(n)::text end, true) $$;
create or replace function public.kst_today() returns date language sql stable as $$ select coalesce(nullif(current_setting('trial.day', true), '')::date, (now() at time zone 'Asia/Seoul')::date) $$;
-- starts a run on a known cube (as dealt: way of holding 0) whose clock began p_ago ms ago
create function pg_temp.deal(n int, p_no int, p_ago int) returns uuid language plpgsql as $$ declare j jsonb; begin
  perform pg_temp.be(n); j := public.cube_start(); if j ? 'error' then raise exception 'FAIL: start %', j; end if;
  perform public.cube_go((j ->> 'id')::uuid);
  update public.cube_runs set no = p_no, sym = 0, state = (select state from public.cube_scrambles where no = p_no), shown_at = clock_timestamp() - make_interval(secs => p_ago / 1000.0 + 5), go_at = clock_timestamp() - make_interval(secs => p_ago / 1000.0) where id = (j ->> 'id')::uuid;
  return (j ->> 'id')::uuid; end $$;
create table pg_temp.r (k text primary key, id uuid, j jsonb);`);
const tryRun = (key: string, kid: number, cube: number, ago: number, st: string, check: string, what: string) => {
  say(`insert into pg_temp.r values (${q(key)}, pg_temp.deal(${kid}, ${cube + 1}, ${ago}), null);`);
  say(`update pg_temp.r set j = public.cube_finish(id, ${q(st)}::jsonb) where k = ${q(key)};`);
  say(`select pg_temp.ok((select ${check} from pg_temp.r where k = ${q(key)}), ${q(what)}); `);
};

say(`select set_config('trial.day', '2027-01-04', true);`); // a period's second day (2027-01-02 … 04 has day 3 = 04)
const s0 = steps(solves[0], 400), t0 = lastOf(s0);
tryRun('real', 1, 0, t0 + 300, s0, `(j ->> 'ok')::boolean and (j ->> 'ms')::int = ${t0} and not (j ->> 'flag')::boolean and (j ->> 'rank')::int = 1 and (j ->> 'record')::boolean and j -> 'badges' = '["cb-clear"]' and (j ->> 'turns')::int = ${mergedLength(solves[0])}`, 'a real solve is taken, with the player\'s own time, 1st place and the clear badge');
say(`select pg_temp.ok(public.cube_finish(id, '[0, 1]') = j, 'sent twice: the same answer') from pg_temp.r where k = 'real';`);
tryRun('lag', 2, 1, lastOf(steps(solves[1], 400)) + 60000, steps(solves[1], 400), `(j ->> 'ok')::boolean and (j ->> 'ms')::int > 60000 and (j ->> 'ms')::int >= (select server_ms from public.cube_runs where id = r.id)`, 'a clock that says far less than the server\'s: the server\'s time counts');
tryRun('half', 3, 2, 90000, steps(solves[2].slice(0, -1), 400), `not (j ->> 'ok')::boolean and j ->> 'why' = 'unsolved' and (select finished_at is null from public.cube_runs where id = r.id)`, 'a cube that is not solved is refused, the run stays open');
tryRun('wrong', 3, 2, 90000, steps(solves[3], 400), `j ->> 'why' = 'unsolved'`, 'another cube\'s solve is refused');
{
  const a = JSON.parse(steps(solves[2], 400)) as number[]; a[21] = 0;
  tryRun('back', 4, 2, 120000, JSON.stringify(a), `j ->> 'why' = 'time' and (select ended = 'bad' from public.cube_runs where id = r.id)`, 'times that run back are refused');
}
tryRun('future', 4, 2, 1000, steps(solves[2], 400), `j ->> 'why' = 'time'`, 'turns later than the server\'s clock are refused');
tryRun('after', 4, 2, 200000, steps([...solves[2], 0, 2], 400), `j ->> 'why' = 'after'`, 'turning on after it was solved is refused');
tryRun('shape', 5, 2, 90000, '["x", 2]', `j ->> 'why' = 'shape'`, 'rubbish is refused');
tryRun('move', 5, 2, 90000, '[18, 2]', `j ->> 'why' = 'move'`, 'a turn that does not exist is refused');
tryRun('odd', 5, 2, 90000, '[1, 2, 3]', `j ->> 'why' = 'steps'`, 'half a step is refused');
{
  const short = randomMoves(20, rnd), c = applied(solvedCube(), [...short].reverse().map((m) => Math.floor(m / 3) * 3 + 2 - (m % 3)));
  say(`insert into public.cube_scrambles (no, state, turns) values (6, ${q(faceletText(c))}, 25);`);
  tryRun('app', 6, 5, 60000, steps(short, 2500), `(j ->> 'ok')::boolean and (j ->> 'flag')::boolean and j ->> 'rank' is null and j -> 'badges' = '[]'`, 'a solver app\'s 20-turn answer never ranks and earns nothing');
}
tryRun('fast', 7, 3, 5000 + 3000, steps(solves[3], 40), `(j ->> 'flag')::boolean and j ->> 'rank' is null`, 'far too many turns a second never rank');
tryRun('even', 8, 3, 200 * solves[3].length, steps(solves[3], 200, true), `(j ->> 'flag')::boolean`, 'a script\'s even rhythm never ranks');
{
  // two thumbs: left and right (up and down …) turned at the very same ms, again and again, inside a real solve
  const pairs: Move[][] = [[3, 12], [5, 14], [0, 11], [2, 9], [3, 14], [5, 12], [2, 11], [0, 9]]; // each pair is undone by the next
  const ms: number[] = []; let t = 0;
  for (let i = 0; i < 24; i++) { for (const m of pairs[i % 8]) ms.push(m, t); t += 85 + Math.round(rnd() * 60); }
  for (const m of solves[4]) { ms.push(m, t); t += 120 + Math.round(rnd() * 200); }
  const end = ms[ms.length - 1];
  tryRun('pairs', 12, 4, end + 300, JSON.stringify(ms), `(j ->> 'ok')::boolean and not (j ->> 'flag')::boolean and (j ->> 'ms')::int = ${end}`, 'two layers turned at the same moment: replayed to the same cube, not taken for a script');
  say(`delete from public.cube_runs where user_id = pg_temp.kid(12);`);
}
say(`select pg_temp.ok((select count(*) = 2 from public.cube_rows(public.cube_now_period())), 'only the two real solves are in the ranking');`);

// another's run, guests, no rights
say(`select pg_temp.deal(9, 1, 100000) as other \\gset`);
say(`select pg_temp.be(10);`);
say(`do $$ begin perform public.cube_finish((select id from public.cube_runs where user_id = pg_temp.kid(9) limit 1), ${q(s0)}); raise exception 'FAIL: finished another''s run'; exception when others then if sqlerrm <> 'not_found' then raise; end if; raise notice 'ok  another member''s run cannot be finished'; end $$;`);
say(`select pg_temp.be(null);`);
say(`do $$ begin perform public.cube_start(); raise exception 'FAIL: guest start'; exception when others then if sqlerrm <> 'sign_in' then raise; end if; raise notice 'ok  guests cannot start a challenge'; end $$;`);
say(`select pg_temp.ok(not has_function_privilege('anon', 'public.cube_start()', 'execute') and has_function_privilege('authenticated', 'public.cube_finish(uuid, jsonb)', 'execute')
  and not exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'cube\\_%' and p.proname not in ('cube_lobby', 'cube_ranking', 'cube_start', 'cube_go', 'cube_giveup', 'cube_finish', 'cube_daily_practice') and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute')))
  and not exists (select 1 from pg_class c where c.relname like 'cube\\_%' and c.relkind = 'r' and (has_table_privilege('anon', c.oid, 'select') or has_table_privilege('authenticated', c.oid, 'select'))), 'helpers and tables are closed to clients');`);

// the look, the limits
say(`select pg_temp.be(11);
do $$ declare j jsonb; r public.cube_runs; begin
  j := public.cube_start();
  perform pg_temp.ok(not j ? 'turns' and (select count(*) from jsonb_object_keys(j)) = 4, 'the start tells the stickers and the number only');
  update public.cube_runs set shown_at = clock_timestamp() - interval '40 s' where id = (j ->> 'id')::uuid;
  perform public.cube_go((j ->> 'id')::uuid); select * into r from public.cube_runs where id = (j ->> 'id')::uuid;
  perform pg_temp.ok(r.go_at - r.shown_at = interval '18 s', 'a late go counts from the end of the look');
  perform public.cube_go((j ->> 'id')::uuid);
  perform pg_temp.ok((select go_at = r.go_at from public.cube_runs where id = r.id), 'the clock starts once');
  j := public.cube_start();
  update public.cube_runs set shown_at = clock_timestamp() - interval '9 s' where id = (j ->> 'id')::uuid;
  perform public.cube_go((j ->> 'id')::uuid, 4000);
  perform pg_temp.ok((select go_at - shown_at between interval '4.9 s' and interval '5.1 s' from public.cube_runs where id = (j ->> 'id')::uuid), 'a go sent 4 s late still counts from the first turn');
  j := public.cube_start();
  perform pg_temp.ok((select count(*) = 1 from public.cube_runs where user_id = pg_temp.kid(11) and finished_at is null), 'one open run at a time');
  perform pg_temp.ok((select count(distinct no) = 3 from public.cube_runs where user_id = pg_temp.kid(11)), 'numbers met least come first');
  j := public.cube_start(); j := public.cube_start();
  perform pg_temp.ok(j ->> 'error' = 'cooldown' and (j ->> 'wait')::int between 1 and 60, 'leaving cube after cube makes the next start wait');
  update public.cube_runs set finished_at = finished_at - interval '2 minutes', shown_at = shown_at - interval '2 minutes' where user_id = pg_temp.kid(11);
  j := public.cube_start(); perform pg_temp.ok(j ? 'id', 'after the wait a new cube is dealt');
  update public.cube_config set value = 4 where key = 'day_starts';
  perform set_config('trial.day', ((now() at time zone 'Asia/Seoul')::date)::text, true);
  j := public.cube_start(); perform pg_temp.ok(j ->> 'error' = 'day_limit' and not exists (select 1 from public.cube_runs where user_id = pg_temp.kid(11) and finished_at is null), 'the day''s limit holds');
  update public.cube_config set value = 90 where key = 'day_starts';
end $$;`);

// 3. periods: twelve members solve in period 5 (01-02 … 01-04), it closes on 01-05
say(`select set_config('trial.day', '2027-01-04', true);`);
say(`insert into public.cube_runs (user_id, no, sym, state, shown_at, go_at, finished_at, ended, period, ms, server_ms, turns)
  select pg_temp.kid(n), 1, 0, 'x', now(), now(), now() + n * interval '1 ms', 'solved', public.cube_now_period(), 10000 + n * 1000, 0, 60 from generate_series(3, 14) n;`);
say(`select pg_temp.be(3);
select pg_temp.ok(public.cube_now_period() = 5 and public.cube_period_start(5) = '2027-01-02' and (public.cube_lobby() ->> 'closesAt')::bigint = extract(epoch from timestamptz '2027-01-05 00:00+09') * 1000, 'period 5 = 01-02 … 01-04, closes at midnight KST');
select pg_temp.ok((public.cube_lobby() -> 'me' ->> 'rank')::int = 1 and public.cube_lobby() -> 'designs' = '["basic"]' and not exists (select 1 from public.profile_icons where icon = 'cb-king' and revoked_at is null), 'no rewards while a period runs');
select set_config('trial.day', '2027-01-05', true);
select pg_temp.ok(public.cube_lobby() -> 'ranking' = '[]' and public.cube_lobby() -> 'designs' = '["basic", "starlight", "celadon"]' and public.cube_lobby() -> 'last' -> 0 ->> 'name' = 'kid3', 'next day: empty ranking, last period''s 1st has both designs');
select pg_temp.ok((select array_agg(user_id) = array[pg_temp.kid(3)] from public.profile_icons where icon = 'cb-king' and revoked_at is null) and public.effective_stone(pg_temp.kid(3)) = 'cb-king', '1st place holds (and wears) the icon');
select pg_temp.ok((select count(*) = 10 from public.cube_awards where period = 5) and public.cube_designs(pg_temp.kid(8)) = '{basic,starlight}' and public.cube_designs(pg_temp.kid(7)) = '{basic,starlight,celadon}'
  and public.cube_designs(pg_temp.kid(12)) = '{basic,starlight}' and public.cube_designs(pg_temp.kid(13)) = '{basic}', 'top 5 and top 10 get their designs, 11th does not');
select public.icon_tick() \\gset x_
select pg_temp.ok((select count(*) = 1 from public.cube_periods where period = 5), 'settling again changes nothing');
select set_config('trial.day', '2027-01-07', true); select public.cube_settle() \\gset x_
select pg_temp.ok(public.cube_designs(pg_temp.kid(3)) = '{basic,starlight,celadon}' and (select count(*) = 1 from public.profile_icons where icon = 'cb-king' and revoked_at is null), 'rewards last to the period''s third day');
insert into public.cube_runs (user_id, no, sym, state, shown_at, go_at, finished_at, ended, period, ms, server_ms, turns) select pg_temp.kid(4), 1, 0, 'x', now(), now(), now(), 'solved', 6, 9000, 0, 60;
select set_config('trial.day', '2027-01-08', true); select public.cube_settle() \\gset x_
select pg_temp.ok(public.cube_designs(pg_temp.kid(3)) = '{basic}' and (select array_agg(user_id) = array[pg_temp.kid(4)] from public.profile_icons where icon = 'cb-king' and revoked_at is null) and public.effective_stone(pg_temp.kid(3)) is distinct from 'cb-king', 'after 3 days the icon moves on and the designs end');
select set_config('trial.day', '2027-01-20', true); select public.cube_settle() \\gset x_
select pg_temp.ok(not exists (select 1 from public.profile_icons where icon = 'cb-king' and revoked_at is null), 'periods nobody played: nobody holds the icon');
select pg_temp.ok((public.cube_ranking(5) -> 'ranking' -> 0 ->> 'name') = 'kid3' and jsonb_array_length(public.cube_ranking(5) -> 'ranking') >= 12, 'past periods stay stored');
select pg_temp.ok(exists (select 1 from public.profile_icons where icon = 'cb-clear' and user_id = pg_temp.kid(1) and revoked_at is null), 'the clear badge is kept for good');`);
// voiding, shared lists, leaving the site
say(`select set_config('trial.day', '2027-01-04', true);
select pg_temp.ok((select count(*) = (select count(*) from public.cube_rows(5)) and min(rnk) = 1 from public.challenge_rows('puzzle_cube')), 'challenge_rows shows the board of the period');
select pg_temp.be(3); select pg_temp.ok(public.my_game_ranks()::text like '%puzzle_cube%', 'my_game_ranks knows the game');
select public.cube_void((select id from public.cube_runs where user_id = pg_temp.kid(3) and period = 5)) \\gset x_
select pg_temp.ok(not exists (select 1 from public.cube_rows(5) where user_id = pg_temp.kid(3)), 'a voided run leaves the ranking');
delete from auth.users where id = pg_temp.kid(4);
select pg_temp.ok(exists (select 1 from public.cube_awards where period = 6 and rank = 1 and user_id is null) and not exists (select 1 from public.cube_runs where user_id = pg_temp.kid(4)), 'a deleted account goes, its rank row stays nameless');`);
say('rollback;\n\\echo all ok');
console.log(out.join('\n'));
