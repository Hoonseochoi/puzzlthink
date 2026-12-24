// Tries the server of 산타의 빙판 배달 (20280101001300_ice_delivery.sql) on a throwaway database, all in one transaction
// that is rolled back: the SQL replay against the page's own engine, forged finishes, the first-run-only record, maps
// changing owner, the days closing and their badges, midnight, the days before daily_from, a day without a plan, what
// the views show and who may call what. The limits, boards and days here are made up for the trial; the real ones are
// private. The server's clock is moved by replacing public.ice_now() inside the transaction. Never point it at the
// live database.
//   node --import ./scripts/puzzle-cube/ts.mjs scripts/ice-delivery/server.trial.ts | docker exec -i supabase-db psql -U postgres -d ms_test -v ON_ERROR_STOP=1
import { readFileSync } from 'node:fs';
import { DIRS, allDone, prepare, replay, slide, solve, startState, type Board, type Dir } from '../../src/lib/ice/engine';

let seed = 1225;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const ri = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
const out: string[] = [];
const say = (s: string) => out.push(s);
const q = (s: string) => `'${s.replaceAll("'", "''")}'`;
const arr = (a: readonly number[]) => `'{${a.join(',')}}'::int[]`;
const mig = readFileSync(new URL('../../supabase/migrations/20280101001300_ice_delivery.sql', import.meta.url), 'utf8')
  .replace(/^begin;$/m, '').replace(/^commit;$/m, '').replace(/^notify .*$/m, '');

function randomBoard(w: number, h: number, trees: number, houses: number, thins: number): Board {
  const n = w * h, g = new Array<string>(n).fill('.');
  const pick = () => { let i; do i = Math.floor(rnd() * n); while (g[i] !== '.'); return i; };
  for (let k = 0; k < trees; k++) g[pick()] = 'T';
  for (let k = 0; k < houses; k++) g[pick()] = 'H';
  for (let k = 0; k < thins; k++) g[pick()] = 'X';
  let start = pick();
  if (thins > 0 && rnd() < 0.2) { const xs = g.flatMap((c, i) => (c === 'X' ? [i] : [])); start = xs[Math.floor(rnd() * xs.length)]; }
  return { w, h, cells: g.join(''), start };
}

// A push list that is mostly real pushes, sometimes a dead one (and more after it), sometimes past the end.
function walk(b: Board): Dir[] {
  const m = prepare(b), dirs: Dir[] = [], len = ri(0, 35);
  let s = startState(b);
  for (let k = 0; k < len; k++) {
    const oks = DIRS.filter((d) => slide(m, s, d).ok);
    const d = oks.length && rnd() < 0.88 ? oks[Math.floor(rnd() * oks.length)] : DIRS[ri(0, 3)];
    dirs.push(d);
    const r = slide(m, s, d);
    if (r.ok) s = r.state;
    if (allDone(m, s) && rnd() < 0.6) break;
  }
  return dirs;
}

// A longer answer than the shortest: a few pushes first, then the shortest answer from there (delivered houses and
// broken ice stop Santa exactly like trees, so the state after the first pushes is a board of its own).
function longer(b: Board, min: number): Dir[] | null {
  for (let tries = 0; tries < 30; tries++) {
    const m = prepare(b), pre: Dir[] = [];
    let s = startState(b);
    for (let i = ri(1, 3); i > 0; i--) {
      const oks = DIRS.filter((d) => slide(m, s, d).ok);
      if (!oks.length) break;
      const d = oks[Math.floor(rnd() * oks.length)];
      s = slide(m, s, d).state; pre.push(d);
      if (allDone(m, s)) break;
    }
    if (!pre.length || allDone(m, s)) continue;
    const cells = [...b.cells];
    m.houses.forEach((c, k) => { if ((s.done >> k) & 1) cells[c] = 'T'; });
    m.thins.forEach((c, k) => { if ((s.broken >> k) & 1) cells[c] = 'T'; });
    const sub = solve({ w: b.w, h: b.h, cells: cells.join(''), start: s.p }, 50_000);
    if (!sub) continue;
    const all = [...pre, ...sub.moves], e = replay(b, all);
    if (e.solved && e.bad === -1 && all.length > min && all.length <= 18) return all;
  }
  return null;
}

say('\\set ON_ERROR_STOP on\n\\set QUIET on');
say(`do $$ begin if current_database() <> 'ms_test' then raise exception 'only in ms_test'; end if; end $$;`);
say('begin;');
say(mig); say(mig); // twice: the second run changes nothing
say(`create function pg_temp.ok(p boolean, what text) returns void language plpgsql as $$ begin if p is not true then raise exception 'FAIL: %', what; end if; raise notice 'ok  %', what; end $$;`);

// ── 1. the SQL replay = the page's engine ──
{
  const rows: string[] = [];
  let solved = 0, bad = 0, open = 0, thinStart = 0;
  for (let i = 0; i < 360; i++) {
    const w = ri(3, 10), h = ri(3, 10), n = w * h;
    const houses = ri(1, Math.min(6, n - 2)), thins = ri(0, Math.min(8, n - houses - 1)), trees = ri(0, Math.min(12, n - houses - thins - 1));
    const b = randomBoard(w, h, trees, houses, thins);
    let dirs: Dir[] = walk(b);
    if (i % 4 === 0) {
      const s = solve(b, 30_000);
      if (s) { dirs = [...s.moves]; if (rnd() < 0.5) dirs.push(DIRS[ri(0, 3)]); }
    }
    const e = replay(b, dirs);
    if (e.solved) solved++; else if (e.bad >= 0) bad++; else open++;
    if (b.cells[b.start] === 'X') thinStart++;
    rows.push(`(${w}, ${h}, ${q(b.cells)}, ${b.start}, ${arr(dirs)}, ${e.state.p}, ${e.state.done}, ${e.state.broken}, ${e.pushes}, ${e.solved}, ${e.bad})`);
  }
  if (solved < 40 || bad < 40 || open < 40 || thinStart < 10) throw new Error(`trial boards not varied enough: ${solved} ${bad} ${open} ${thinStart}`);
  say(`create temp table rp as select v.*, public.ice_replay(v.w, v.h, v.cells, v.start, v.dirs) as j
  from (values ${rows.join(',\n    ')}) v(w, h, cells, start, dirs, p, done, broken, pushes, solved, bad);`);
  say(`select pg_temp.ok(not exists (select 1 from rp where (j ->> 'p')::int <> p or (j ->> 'done')::int <> done or (j ->> 'broken')::int <> broken
  or (j ->> 'pushes')::int <> pushes or (j ->> 'solved')::boolean <> solved or (j ->> 'bad')::int <> bad),
  'SQL replay = engine.ts on 360 random boards (${solved} solved, ${bad} with a refused push, ${open} unfinished, ${thinStart} starting on thin ice)');`);
}

// ── the trial's own pool: small boards with known answers ──
type Made = { b: Board; min: number; ways: number; short: Dir[]; long: Dir[] | null };
const made: Made[] = [];
const seen = new Set<string>();
while (made.length < 86) {
  const w = ri(5, 7), h = ri(5, 7);
  const b = randomBoard(w, h, ri(3, 6), ri(2, 3), ri(0, 3));
  const k = `${w}:${b.cells}:${b.start}`;
  if (seen.has(k)) continue;
  const s = solve(b, 50_000);
  if (!s || s.min < 3 || s.min > 14) continue;
  seen.add(k);
  made.push({ b, min: s.min, ways: s.ways, short: s.moves, long: longer(b, s.min) });
}
// hard 0…69, space 70…77, practice 78…85 (two of each level). Map 1 of the first day needs a dead push at its start
// (the forged finishes), map 3 a longer answer (the push penalty).
const deadAtStart = (x: Made) => { const m = prepare(x.b); return DIRS.some((d) => !slide(m, startState(x.b), d).ok); };
const swapTo = (i: number, ok: (x: Made) => boolean) => { const j = made.findIndex((x, k) => k >= i && k < 70 && ok(x)); if (j < 0) throw new Error('no board for slot ' + i); [made[i], made[j]] = [made[j], made[i]]; };
swapTo(0, deadAtStart);
swapTo(2, (x) => x.long !== null);
const purposeOf = (i: number) => (i < 78 ? 'map' : 'practice');
const levelOf = (i: number) => (i < 70 ? 'hard' : i < 78 ? 'space' : (['easy', 'normal', 'hard', 'space'] as const)[Math.floor((i - 78) / 2)]);
const count = (s: string, c: string) => [...s].filter((x) => x === c).length;
say(`insert into public.ice_boards (id, purpose, level, w, h, cells, start, target, ways, houses, thins, plain) values
  ${made.map((x, i) => `(${i + 1}, ${q(purposeOf(i))}, ${q(levelOf(i))}, ${x.b.w}, ${x.b.h}, ${q(x.b.cells)}, ${x.b.start}, ${x.min}, ${x.ways}, ${count(x.b.cells, 'H')}, ${count(x.b.cells, 'X')}, null)`).join(',\n  ')};`);
say(`create temp table sol (board_id int primary key, short int[], long int[]);
insert into sol values ${made.map((x, i) => `(${i + 1}, ${arr(x.short)}, ${x.long ? arr(x.long) : 'null'})`).join(', ')};`);
// plans: 12-25 = hard 1…30 + space 71…73; 12-26 = hard 31…60 + space 74…76; 12-27 none; 12-28 = hard 61…70, 21…40,
// space 77, 78 and (slot 33) a hard board by mistake. Board ids = index + 1.
const plan: [string, number, number][] = [];
for (let s = 1; s <= 30; s++) plan.push(['2026-12-25', s, s], ['2026-12-26', s, 30 + s], ['2026-12-28', s, s <= 10 ? 60 + s : 10 + s]);
for (let s = 31; s <= 33; s++) plan.push(['2026-12-25', s, 40 + s], ['2026-12-26', s, 43 + s]);
plan.push(['2026-12-28', 31, 77], ['2026-12-28', 32, 78], ['2026-12-28', 33, 46]);
say(`insert into public.ice_plan (day, slot, board_id) values ${plan.map(([d, s, b]) => `(${q(d)}, ${s}, ${b})`).join(', ')};`);

say(`create function pg_temp.kid(n int) returns uuid language sql as $$ select ('00000000-0000-4000-9000-' || lpad(n::text, 12, '0'))::uuid $$;
insert into auth.users (id, email, aud, role) select pg_temp.kid(n), 'icekid' || n || '@trial.invalid', 'authenticated', 'authenticated' from generate_series(1, 20) n on conflict (id) do nothing;
insert into public.profiles (id, nickname) select pg_temp.kid(n), 'icekid' || n from generate_series(1, 20) n on conflict (id) do update set nickname = excluded.nickname, show_in_hall = true;
update public.profiles set show_in_hall = false where id = pg_temp.kid(9);
create function pg_temp.be(n int) returns void language sql as $$ select set_config('request.jwt.claims', case when n is null then '' else json_build_object('sub', pg_temp.kid(n), 'role', 'authenticated')::text end, true), set_config('request.jwt.claim.sub', case when n is null then '' else pg_temp.kid(n)::text end, true) $$;
-- the trial's clock: trial.now when set
create or replace function public.ice_now() returns timestamptz language sql volatile as $$ select coalesce(nullif(current_setting('trial.now', true), '')::timestamptz, clock_timestamp()) $$;
create or replace function public.kst_today() returns date language sql stable as $$ select (public.ice_now() at time zone 'Asia/Seoul')::date $$;
create function pg_temp.at(p text) returns void language sql as $$ select set_config('trial.now', p, true) $$;
create function pg_temp.map(d date, s int) returns int language sql as $$ select id from public.ice_maps where day = d and slot = s $$;
create function pg_temp.dirs(p_map int, p_long boolean default false) returns int[] language sql as $$ select case when p_long then s.long else s.short end from sol s join public.ice_maps m on m.board_id = s.board_id where m.id = p_map $$;
-- the pushes spread evenly over p_span ms (the last one before p_span)
create function pg_temp.steps(p_dirs int[], p_span int) returns jsonb language sql as $$
  select coalesce(jsonb_agg(jsonb_build_array(u.d, (p_span::bigint * u.o / (cardinality(p_dirs) + 1))::int) order by u.o), '[]'::jsonb) from unnest(p_dirs) with ordinality u(d, o) $$;
create function pg_temp.start(n int, p_map int) returns jsonb language plpgsql as $$ begin perform pg_temp.be(n); return public.ice_start(p_map); end $$;
create function pg_temp.run(n int, p_map int) returns uuid language sql as $$ select id from public.ice_runs where user_id = pg_temp.kid(n) and map_id = p_map $$;
create function pg_temp.finish(n int, p_map int, p_steps jsonb) returns jsonb language plpgsql as $$ begin perform pg_temp.be(n); return public.ice_finish(pg_temp.run(n, p_map), p_steps); end $$;
-- a whole play ending now: shown p_took ms ago, the answer's pushes spread over that time
create function pg_temp.play(n int, p_map int, p_took int, p_long boolean default false) returns jsonb language plpgsql as $$ declare j jsonb; begin
  j := pg_temp.start(n, p_map);
  update public.ice_runs set started_at = public.ice_now() - make_interval(secs => p_took / 1000.0) where id = (j ->> 'id')::uuid and finished_at is null;
  return public.ice_finish((j ->> 'id')::uuid, pg_temp.steps(pg_temp.dirs(p_map, p_long), p_took)); end $$;
create function pg_temp.lobby(n int, p_day date default null) returns jsonb language plpgsql as $$ begin perform pg_temp.be(n); return public.ice_lobby(p_day); end $$;
create table pg_temp.o (k text primary key, j jsonb);
create function pg_temp.keep(k text, j jsonb) returns jsonb language sql as $$ insert into pg_temp.o values (k, j) on conflict (k) do update set j = excluded.j returning j $$;
create function pg_temp.get(k text) returns jsonb language sql as $$ select j from pg_temp.o where o.k = $1 $$;
-- made-up limits for the trial (the real ones are private)
insert into public.ice_config (key, value) values ('grace_min', '5'), ('min_ms', '1500'), ('min_push_ms', '250'), ('min_gap_ms', '120'), ('quick_n', '1'), ('slack_ms', '1500');`);

// ── 7. before daily_from ──
say(`select pg_temp.at('2026-12-24 12:00+09');
select pg_temp.ok((select (l ->> 'open')::boolean = false and l -> 'opensOn' = 'null' and l -> 'maps' = '[]' and l ->> 'day' = '2026-12-24' from (select pg_temp.lobby(1) l) x)
  and public.ice_days() = '[]', 'no daily_from: not open, no first day, no maps, no days');
insert into public.ice_config (key, value) values ('daily_from', '20261225');
select pg_temp.ok((select (l ->> 'open')::boolean = false and l ->> 'opensOn' = '2026-12-25' and l -> 'maps' = '[]' and not (l ->> 'closed')::boolean from (select pg_temp.lobby(1) l) x)
  and public.ice_days() = '[]', 'the day before daily_from: not open, the lobby says when it opens');
select public.ice_ensure_day('2026-12-25') \\gset x_
select pg_temp.ok(pg_temp.lobby(1, '2026-12-25') -> 'maps' = '[]' and public.ice_map(pg_temp.map('2026-12-25', 1)) is null, 'tomorrow''s maps (made early) are shown to nobody');
do $$ begin perform pg_temp.start(1, pg_temp.map('2026-12-25', 1)); raise exception 'FAIL: started tomorrow''s map'; exception when others then if sqlerrm <> 'not_found' then raise; end if; raise notice 'ok  ice_start refuses a map of a day not open yet'; end $$;
select pg_temp.ok(not exists (select 1 from public.ice_runs), 'nothing was started');`);

// ── the first day: 33 maps from the plan, nothing of a board in the views ──
say(`select pg_temp.at('2026-12-25 15:00+09');
delete from public.ice_config where key = 'min_ms';
select pg_temp.ok((pg_temp.lobby(1) ->> 'open')::boolean = false, 'a limit missing: not open');
do $$ begin perform pg_temp.start(1, pg_temp.map('2026-12-25', 1)); raise exception 'FAIL: started without limits'; exception when others then if sqlerrm <> 'not_ready' then raise; end if; raise notice 'ok  a limit missing: ice_start says not_ready'; end $$;
insert into public.ice_config (key, value) values ('min_ms', '1500');
select pg_temp.keep('lobby1', pg_temp.lobby(1)) \\gset x_
select pg_temp.ok((select (l ->> 'open')::boolean and l ->> 'day' = '2026-12-25' and l ->> 'today' = '2026-12-25' and not (l ->> 'closed')::boolean and jsonb_array_length(l -> 'maps') = 33
    and (l ->> 'closesAt')::bigint = extract(epoch from timestamptz '2026-12-26 00:00+09') * 1000 and (l ->> 'now')::bigint = extract(epoch from timestamptz '2026-12-25 15:00+09') * 1000
    and (l ->> 'graceMin')::int = 5 and l -> 'me' = '{"maps": 0, "rank": null, "space": 0, "points": 0}' and (l ->> 'players')::int = 0 and l -> 'ranking' = '[]' and l -> 'winner' = 'null' and (l ->> 'cleared')::int = 0
  from (select pg_temp.get('lobby1') l) x), 'daily_from reached: open, 33 maps, closes at the next KST midnight');
select pg_temp.ok((select array_agg(m.board_id order by m.slot) = (select array_agg(p.board_id order by p.slot) from public.ice_plan p where p.day = '2026-12-25')
    and count(*) filter (where m.level = 'hard' and m.points = 1 and m.slot <= 30) = 30 and count(*) filter (where m.level = 'space' and m.points = 3 and m.slot > 30) = 3
  from public.ice_maps m where m.day = '2026-12-25'), 'the day''s maps follow the plan: 30 hard (1 point), 3 space (3 points)');
select pg_temp.ok((select bool_and((select array_agg(k order by k) from jsonb_object_keys(v) k) = array['attempts', 'clears', 'day', 'h', 'holder', 'holderAt', 'holderMs', 'holderPushes', 'holderScore', 'id', 'level', 'mine', 'my', 'points', 'slot', 'stone', 'takeovers', 'target', 'w'])
  from jsonb_array_elements(pg_temp.get('lobby1') -> 'maps') v), 'a map view has exactly its keys (no cells, board or start)');
select pg_temp.ok(not exists (select 1 from public.ice_maps m where position(m.cells in pg_temp.get('lobby1')::text) > 0), 'the lobby holds no board');`);

// ── 2. forged finishes on map 1 (kid1) ──
say(`select pg_temp.start(1, pg_temp.map('2026-12-25', 1)) as s1 \\gset
select pg_temp.ok((:'s1'::jsonb -> 'board' ->> 'cells') = (select cells from public.ice_maps where id = pg_temp.map('2026-12-25', 1)) and (:'s1'::jsonb ->> 'over')::boolean = false
  and (:'s1'::jsonb ->> 'startedAt')::bigint = (:'s1'::jsonb ->> 'now')::bigint and :'s1'::jsonb -> 'map' -> 'my' ->> 'state' = 'open' and (:'s1'::jsonb -> 'map' ->> 'attempts')::int = 1
  and :'s1'::jsonb -> 'outcome' = 'null', 'the start hands the member the board, the start stamp and the server''s clock');
select pg_temp.at('2026-12-25 15:01+09');
select pg_temp.ok(pg_temp.finish(1, pg_temp.map('2026-12-25', 1), '[]') ->> 'why' = 'steps' and pg_temp.finish(1, pg_temp.map('2026-12-25', 1), '"x"') ->> 'why' = 'steps', 'no pushes, or not a list: refused');
select pg_temp.ok(pg_temp.finish(1, pg_temp.map('2026-12-25', 1), '[[7, 100]]') ->> 'why' = 'shape', 'a direction that does not exist: refused');
select pg_temp.ok(pg_temp.finish(1, pg_temp.map('2026-12-25', 1), '[[0]]') ->> 'why' = 'shape' and pg_temp.finish(1, pg_temp.map('2026-12-25', 1), '[[0, 100, 1]]') ->> 'why' = 'shape', 'a step of the wrong length: refused');
select pg_temp.ok(pg_temp.finish(1, pg_temp.map('2026-12-25', 1), '[["0", 100]]') ->> 'why' = 'shape' and pg_temp.finish(1, pg_temp.map('2026-12-25', 1), '[[0, -5]]') ->> 'why' = 'shape', 'text or a negative time: refused');
select pg_temp.ok(pg_temp.finish(1, m.id, jsonb_build_array(jsonb_build_array((select d from generate_series(0, 3) d where (public.ice_replay(m.w, m.h, m.cells, m.start, array[d]) ->> 'bad')::int = 0 limit 1), 500))) ->> 'why' = 'bad', 'a push that neither moves nor delivers: refused')
  from public.ice_maps m where m.id = pg_temp.map('2026-12-25', 1);
select pg_temp.ok(pg_temp.finish(1, pg_temp.map('2026-12-25', 1), pg_temp.steps(pg_temp.dirs(pg_temp.map('2026-12-25', 1)) || 0, 50000)) ->> 'why' = 'bad', 'a push after the last house: refused');
select pg_temp.ok(pg_temp.finish(1, pg_temp.map('2026-12-25', 1), (select jsonb_agg(jsonb_build_array(u.d, 50000 - u.o * 1000) order by u.o) from unnest(pg_temp.dirs(pg_temp.map('2026-12-25', 1))) with ordinality u(d, o))) ->> 'why' = 'time', 'times that run backwards: refused');
select pg_temp.ok(pg_temp.finish(1, pg_temp.map('2026-12-25', 1), pg_temp.steps((pg_temp.dirs(pg_temp.map('2026-12-25', 1)))[1:cardinality(pg_temp.dirs(pg_temp.map('2026-12-25', 1))) - 1], 50000)) ->> 'why' = 'unsolved', 'a log that does not deliver every present: unsolved');
select pg_temp.ok((select finished_at is null and ms is null from public.ice_runs where id = pg_temp.run(1, pg_temp.map('2026-12-25', 1))) and not exists (select 1 from public.game_results where game = 'ice_delivery'), 'after all that the run is still open, nothing recorded');
select pg_temp.keep('k1', pg_temp.finish(1, pg_temp.map('2026-12-25', 1), pg_temp.steps(pg_temp.dirs(pg_temp.map('2026-12-25', 1)), 60000))) \\gset x_
select pg_temp.ok((select (j ->> 'ok')::boolean and (j ->> 'ms')::int = 60000 and (j ->> 'score')::int = 60000 and (j ->> 'pushes')::int = (j ->> 'target')::int and (j ->> 'counted')::boolean
    and (j ->> 'won')::boolean and not (j ->> 'stolen')::boolean and j -> 'flag' = 'null' and j -> 'badges' = '["sd-clear"]' and (j ->> 'rank')::int = 1 and j -> 'prevRank' = 'null'
    and (j ->> 'myPoints')::int = 1 and (j ->> 'players')::int = 1 and (j ->> 'points')::int = 1 and j -> 'map' ->> 'holder' = 'icekid1' and (j -> 'map' ->> 'mine')::boolean
    and j -> 'map' -> 'my' ->> 'state' = 'done' and position((select cells from public.ice_maps where id = pg_temp.map('2026-12-25', 1)) in j::text) = 0
  from (select pg_temp.get('k1') j) x), 'the real answer: the server''s minute, owner of the map, 1st of the day, sd-clear');
select pg_temp.ok((select g.detail ->> 'mode' = 'map' and g.detail ->> 'level' = 'hard' and (g.detail ->> 'durationMs')::int = 60000 and (g.detail ->> 'counted')::boolean and (g.detail ->> 'took')::boolean
    and g.result = 'win' and g.mode = 'solo' from public.game_results g where g.id = pg_temp.run(1, pg_temp.map('2026-12-25', 1)) and g.game = 'ice_delivery'), 'the clear is in game_results');`);

// ── 3. the first run is the record ──
say(`select pg_temp.ok(pg_temp.finish(1, pg_temp.map('2026-12-25', 1), pg_temp.steps(pg_temp.dirs(pg_temp.map('2026-12-25', 1)), 5000)) = pg_temp.get('k1'), 'sent again (even better): the stored answer');
select pg_temp.at('2026-12-25 15:02+09');
select pg_temp.ok((select (j ->> 'over')::boolean and j -> 'board' ->> 'cells' = (select cells from public.ice_maps where id = pg_temp.map('2026-12-25', 1)) and j -> 'outcome' = pg_temp.get('k1') and j ->> 'id' = pg_temp.run(1, pg_temp.map('2026-12-25', 1))::text
  from (select pg_temp.start(1, pg_temp.map('2026-12-25', 1)) j) x) and (select count(*) = 1 from public.ice_runs where user_id = pg_temp.kid(1)) and (select attempts = 1 from public.ice_maps where id = pg_temp.map('2026-12-25', 1)),
  'after the finish: the board again to play for fun, the same run, no new attempt');`);

// ── 2b. clears that do not look played by hand (map 2) ──
say(`select pg_temp.keep('fast', pg_temp.play(2, pg_temp.map('2026-12-25', 2), 600)) \\gset x_
select pg_temp.ok((select (j ->> 'ok')::boolean and j ->> 'flag' = 'fast' and not (j ->> 'won')::boolean and j -> 'badges' = '[]' and j -> 'rank' = 'null' and j -> 'map' -> 'holder' = 'null' and j -> 'map' -> 'my' ->> 'flag' = 'fast' and (j -> 'map' ->> 'clears')::int = 0 from (select pg_temp.get('fast') j) x), 'too fast: kept with its flag, takes nothing, no icon');
select pg_temp.start(3, pg_temp.map('2026-12-25', 2)) \\gset x_
update public.ice_runs set started_at = public.ice_now() - interval '20 s' where id = pg_temp.run(3, pg_temp.map('2026-12-25', 2));
select pg_temp.ok(pg_temp.finish(3, pg_temp.map('2026-12-25', 2), (select jsonb_agg(jsonb_build_array(u.d, 1000 + 30 * u.o) order by u.o) from unnest(pg_temp.dirs(pg_temp.map('2026-12-25', 2))) with ordinality u(d, o))) ->> 'flag' = 'rate', 'pushes 30 ms apart: flagged');
select pg_temp.start(4, pg_temp.map('2026-12-25', 2)) \\gset x_
update public.ice_runs set started_at = public.ice_now() - interval '9 s' where id = pg_temp.run(4, pg_temp.map('2026-12-25', 2));
select pg_temp.ok(pg_temp.finish(4, pg_temp.map('2026-12-25', 2), pg_temp.steps(pg_temp.dirs(pg_temp.map('2026-12-25', 2)), 27000)) ->> 'flag' = 'clock', 'pushes later than the server''s clock: flagged');
select pg_temp.ok(not exists (select 1 from public.profile_icons where icon = 'sd-clear' and user_id in (pg_temp.kid(2), pg_temp.kid(3), pg_temp.kid(4))) and (select holder is null and clears = 0 from public.ice_maps where id = pg_temp.map('2026-12-25', 2)), 'flagged clears own nothing and earn nothing');
select pg_temp.ok((pg_temp.start(2, pg_temp.map('2026-12-25', 2)) ->> 'over')::boolean and (select count(*) = 1 from public.ice_runs where user_id = pg_temp.kid(2)), 'a flagged clear is still the member''s one record');
select pg_temp.at('2026-12-25 15:03+09');
select pg_temp.ok((pg_temp.play(5, pg_temp.map('2026-12-25', 2), 20000) ->> 'won')::boolean, 'map 2 claimed by a clean clear');`);

// ── 4. a map changing owner (map 3) ──
say(`select pg_temp.at('2026-12-25 15:05+09'); select pg_temp.ok((pg_temp.play(12, pg_temp.map('2026-12-25', 5), 15000) ->> 'won')::boolean, 'map 5 claimed');
select pg_temp.at('2026-12-25 15:10+09'); select pg_temp.keep('a', pg_temp.play(6, pg_temp.map('2026-12-25', 3), 9000)) \\gset x_
select pg_temp.at('2026-12-25 15:11+09'); select pg_temp.keep('b', pg_temp.play(7, pg_temp.map('2026-12-25', 3), 7000)) \\gset x_
select pg_temp.at('2026-12-25 15:12+09'); select pg_temp.keep('c', pg_temp.play(8, pg_temp.map('2026-12-25', 3), 7000)) \\gset x_
select pg_temp.at('2026-12-25 15:13+09'); select pg_temp.keep('d', pg_temp.play(10, pg_temp.map('2026-12-25', 3), 5000, true)) \\gset x_
select pg_temp.ok((select (j ->> 'won')::boolean and not (j ->> 'stolen')::boolean and (j ->> 'score')::int = 9000 and j -> 'prevScore' = 'null' from (select pg_temp.get('a') j) x), 'A claims the free map (score 9000)');
select pg_temp.ok((select (j ->> 'won')::boolean and (j ->> 'stolen')::boolean and j ->> 'rival' = 'icekid6' and (j ->> 'prevScore')::int = 9000 and (j ->> 'score')::int = 7000 from (select pg_temp.get('b') j) x), 'B with a lower score takes it from A');
select pg_temp.ok((select not (j ->> 'won')::boolean and (j ->> 'score')::int = 7000 and (j ->> 'counted')::boolean and j -> 'flag' = 'null' from (select pg_temp.get('c') j) x), 'C with the same score does not (a tie keeps it)');
select pg_temp.ok((select not (j ->> 'won')::boolean and (j ->> 'pushes')::int > (j ->> 'target')::int and (j ->> 'score')::int = 5000 + 5000 * ((j ->> 'pushes')::int - (j ->> 'target')::int) from (select pg_temp.get('d') j) x), 'D, faster but with extra pushes: 5 s per push over the target, not enough');
select pg_temp.ok((select holder = pg_temp.kid(7) and holder_score = 7000 and holder_ms = 7000 and takeovers = 1 and attempts = 4 and clears = 4 and holder_at = timestamptz '2026-12-25 15:11+09' from public.ice_maps where id = pg_temp.map('2026-12-25', 3))
  and (select array_agg(kind || ':' || replace(user_id::text, '00000000-0000-4000-9000-', '') || ':' || coalesce(replace(rival::text, '00000000-0000-4000-9000-', ''), '-') || ':' || score order by at) = array['claim:000000000006:-:9000', 'steal:000000000007:000000000006:7000'] from public.ice_events where map_id = pg_temp.map('2026-12-25', 3)),
  'the map and its events: claim by A, steal by B from A');
select pg_temp.be(null);
select pg_temp.ok((select jsonb_array_length(j -> 'events') = 2 and j -> 'events' -> 0 ->> 'kind' = 'steal' and j -> 'events' -> 0 ->> 'who' = 'icekid7' and j -> 'events' -> 0 ->> 'rival' = 'icekid6' and (j -> 'events' -> 0 ->> 'score')::int = 7000
    and j -> 'map' ->> 'holder' = 'icekid7' and j -> 'map' -> 'my' = 'null' and position((select cells from public.ice_maps where id = pg_temp.map('2026-12-25', 3)) in j::text) = 0
  from (select public.ice_map(pg_temp.map('2026-12-25', 3)) j) x), 'ice_map: the story newest first, never the board');
select pg_temp.at('2026-12-25 15:20+09'); select pg_temp.ok((select (j ->> 'won')::boolean and (j ->> 'points')::int = 3 and (j ->> 'myPoints')::int = 3 and (j ->> 'rank')::int = 1 from (select pg_temp.play(11, pg_temp.map('2026-12-25', 31), 30000) j) x), 'a space map is worth 3 points');
select pg_temp.at('2026-12-25 15:25+09'); select pg_temp.ok((select (j ->> 'won')::boolean and j -> 'rank' = 'null' and (j ->> 'myPoints')::int = 1 from (select pg_temp.play(9, pg_temp.map('2026-12-25', 4), 15000) j) x), 'a member hidden from the hall owns a map, without a rank');`);

// ── the day's ranking ──
say(`select pg_temp.keep('lobby7', pg_temp.lobby(7)) \\gset x_
select pg_temp.ok((select (select array_agg(r ->> 'nickname' order by (r ->> 'rank')::int) from jsonb_array_elements(l -> 'ranking') r) = array['icekid11', 'icekid1', 'icekid5', 'icekid12', 'icekid7']
    and (l ->> 'players')::int = 5 and (l ->> 'cleared')::int = 6
    and (select bool_and((r ->> 'me')::boolean = (r ->> 'nickname' = 'icekid7')) from jsonb_array_elements(l -> 'ranking') r)
    and l -> 'me' = '{"maps": 1, "rank": 5, "space": 0, "points": 1}' and l -> 'ranking' -> 0 ->> 'space' = '1' and (l -> 'ranking' -> 0 ->> 'points')::int = 3
  from (select pg_temp.get('lobby7') l) x), 'the day''s ranking: points, then who reached them first; hidden members left out');
select pg_temp.ok(pg_temp.lobby(9) -> 'me' = '{"maps": 1, "rank": null, "space": 0, "points": 1}', 'a hidden member still sees their own points');
select pg_temp.ok((select count(*) = 5 and min(rnk) = 1 from public.challenge_rows('ice_delivery')) and (select user_id = pg_temp.kid(11) and score = 3 from public.challenge_rows('ice_delivery') where rnk = 1), 'challenge_rows reads today''s ranking');
select pg_temp.be(7); select pg_temp.ok(exists (select 1 from public.my_game_ranks() where game = 'ice_delivery' and rank = 5), 'my_game_ranks knows the game');
select pg_temp.be(13); do $$ begin perform public.ice_finish(pg_temp.run(1, pg_temp.map('2026-12-25', 1)), '[[0, 1]]'); raise exception 'FAIL: finished another''s run'; exception when others then if sqlerrm <> 'not_found' then raise; end if; raise notice 'ok  another member''s run cannot be finished'; end $$;
select pg_temp.be(null); do $$ begin perform public.ice_start(pg_temp.map('2026-12-25', 7)); raise exception 'FAIL: guest start'; exception when others then if sqlerrm <> 'sign_in' then raise; end if; raise notice 'ok  guests cannot start a map'; end $$;
select pg_temp.ok(public.ice_lobby() -> 'me' = 'null' and jsonb_array_length(public.ice_lobby() -> 'ranking') = 5, 'a guest sees the lobby and the ranking, no me');`);

// ── 10. who may call what ──
say(`select pg_temp.ok(has_function_privilege('anon', 'public.ice_lobby(date)', 'execute') and has_function_privilege('anon', 'public.ice_days(integer)', 'execute') and has_function_privilege('anon', 'public.ice_practice(text)', 'execute') and has_function_privilege('anon', 'public.ice_map(integer)', 'execute')
  and not has_function_privilege('anon', 'public.ice_start(integer)', 'execute') and not has_function_privilege('anon', 'public.ice_finish(uuid, jsonb)', 'execute')
  and has_function_privilege('authenticated', 'public.ice_start(integer)', 'execute') and has_function_privilege('authenticated', 'public.ice_finish(uuid, jsonb)', 'execute')
  and not has_function_privilege('authenticated', 'public.ice_pool_status()', 'execute') and not has_function_privilege('anon', 'public.ice_pool_status()', 'execute')
  and not exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'ice\\_%' and p.proname not in ('ice_lobby', 'ice_days', 'ice_practice', 'ice_map', 'ice_start', 'ice_finish')
                    and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute') or has_function_privilege('public', p.oid, 'execute')))
  and not exists (select 1 from pg_class c where c.relnamespace = 'public'::regnamespace and c.relname like 'ice\\_%' and c.relkind = 'r' and (has_table_privilege('anon', c.oid, 'select') or has_table_privilege('authenticated', c.oid, 'select'))),
  'anon: lobby, days, practice, map; members also start and finish; helpers, pool status and tables closed');
set local role anon;
select public.ice_lobby() is not null and public.ice_days() is not null and public.ice_map(1) is not null and (public.ice_practice('easy') ->> 'level') = 'easy' as anon_calls \\gset
do $$ begin perform public.ice_start(1); raise exception 'FAIL: anon start'; exception when insufficient_privilege then raise notice 'ok  anon cannot call ice_start'; end $$;
do $$ begin perform public.ice_pool_status(); raise exception 'FAIL: anon pool'; exception when insufficient_privilege then raise notice 'ok  anon cannot call ice_pool_status'; end $$;
reset role;
select pg_temp.ok(:'anon_calls'::boolean, 'anon really calls lobby, days, map and practice');
select pg_temp.ok((select (j ->> 'level') = 'space' and j ? 'cells' and (j ->> 'id')::int in (select id from public.ice_boards where purpose = 'practice' and level = 'space') from (select public.ice_practice('space') j) x)
  and (select count(*) = 4 from (select distinct level from public.ice_boards where purpose = 'practice') x), 'practice: a practice board of the level, with its cells');
do $$ begin perform public.ice_practice('x'); raise exception 'FAIL: level'; exception when others then if sqlerrm <> 'level' then raise; end if; raise notice 'ok  practice refuses an unknown level'; end $$;
select pg_temp.ok((select count(*) = 6 and sum(unused + used) = 86 from public.ice_pool_status()) and (select days_left = 3 and used = 30 and planned = 70 from public.ice_pool_status() where purpose = 'map' and level = 'hard'),
  'pool status: counts per level; 3 complete plan days from today (12-25, 12-26, 12-28)');`);

// ── 5. the day closes ──
say(`select pg_temp.at('2026-12-26 00:04+09'); select pg_temp.lobby(1) \\gset x_
select pg_temp.ok(not exists (select 1 from public.ice_settled), 'four minutes after midnight (grace 5): the day is not closed yet');
select pg_temp.at('2026-12-26 00:06+09'); select pg_temp.keep('lobby26', pg_temp.lobby(1)) \\gset x_
select pg_temp.ok((select array_agg(replace(user_id::text, '00000000-0000-4000-9000-', '') order by rank) = array['000000000011', '000000000001', '000000000005', '000000000012', '000000000007'] from public.ice_day_awards where day = '2026-12-25')
  and (select players = 5 from public.ice_settled where day = '2026-12-25'), 'after the grace: the day closes, its ranking is kept');
select pg_temp.ok((select array_agg(user_id) = array[pg_temp.kid(11)] from public.profile_icons where icon = 'sd-first') and public.effective_stone(pg_temp.kid(11)) = 'sd-first', 'its 1st place gets sd-first (and wears it)');
select pg_temp.ok((select l ->> 'day' = '2026-12-26' and l -> 'winner' = '{"day": "2026-12-25", "stone": "sd-first", "points": 3, "nickname": "icekid11"}' and jsonb_array_length(l -> 'maps') = 33 and l -> 'ranking' = '[]' from (select pg_temp.get('lobby26') l) x), 'the next day: yesterday''s winner in the lobby, a fresh ranking');
select public.ice_settle() \\gset x_
select public.icon_tick() \\gset x_
select pg_temp.ok((select count(*) = 5 from public.ice_day_awards) and (select count(*) = 1 from public.ice_settled) and (select count(*) = 1 from public.profile_icons where icon = 'sd-first'), 'settling again (also from icon_tick) changes nothing');
select pg_temp.ok((select (l ->> 'closed')::boolean and jsonb_array_length(l -> 'ranking') = 5 and jsonb_array_length(l -> 'maps') = 33 from (select pg_temp.lobby(1, '2026-12-25') l) x), 'yesterday''s lobby: closed, its ranking as it ended');`);

// an old day's map: the clear is the member's, never the map's
say(`select pg_temp.at('2026-12-26 10:00+09');
select pg_temp.keep('old', pg_temp.play(13, pg_temp.map('2026-12-25', 6), 9000)) \\gset x_
select pg_temp.keep('old3', pg_temp.play(14, pg_temp.map('2026-12-25', 3), 4000)) \\gset x_
select pg_temp.ok((select (j ->> 'ok')::boolean and not (j ->> 'counted')::boolean and not (j ->> 'won')::boolean and j -> 'badges' = '["sd-clear"]' and j -> 'map' -> 'holder' = 'null' and j -> 'map' -> 'my' ->> 'state' = 'done' and (j -> 'map' ->> 'clears')::int = 1 from (select pg_temp.get('old') j) x),
  'a closed day''s free map: the clear and sd-clear are the member''s, the map stays free');
select pg_temp.ok((select not (j ->> 'counted')::boolean and not (j ->> 'won')::boolean and (j ->> 'score')::int = 4000 from (select pg_temp.get('old3') j) x) and (select holder = pg_temp.kid(7) and holder_score = 7000 from public.ice_maps where id = pg_temp.map('2026-12-25', 3))
  and (select count(*) = 5 from public.ice_day_awards where day = '2026-12-25'), 'a better score on a closed day takes nothing');`);

// ── 6. midnight ──
say(`select pg_temp.at('2026-12-26 23:58:00+09'); select pg_temp.start(16, pg_temp.map('2026-12-26', 6)) \\gset x_
select pg_temp.at('2026-12-26 23:59:00+09'); select pg_temp.start(15, pg_temp.map('2026-12-26', 5)) \\gset x_
select pg_temp.at('2026-12-27 00:01:00+09'); select pg_temp.start(17, pg_temp.map('2026-12-26', 7)) \\gset x_
select pg_temp.at('2026-12-27 00:02:00+09');
select pg_temp.keep('m15', pg_temp.finish(15, pg_temp.map('2026-12-26', 5), pg_temp.steps(pg_temp.dirs(pg_temp.map('2026-12-26', 5)), 180000))) \\gset x_
select pg_temp.keep('m17', pg_temp.finish(17, pg_temp.map('2026-12-26', 7), pg_temp.steps(pg_temp.dirs(pg_temp.map('2026-12-26', 7)), 60000))) \\gset x_
select pg_temp.ok((select (j ->> 'counted')::boolean and (j ->> 'won')::boolean and (j ->> 'ms')::int = 180000 and j ->> 'day' = '2026-12-26' and (j ->> 'rank')::int = 1 from (select pg_temp.get('m15') j) x)
  and exists (select 1 from public.ice_day_rows('2026-12-26') where user_id = pg_temp.kid(15)) and not exists (select 1 from public.ice_day_rows('2026-12-27') where user_id = pg_temp.kid(15)),
  'shown at 23:59, finished at 00:02 (inside the grace): counts for yesterday and owns the map');
select pg_temp.ok((select not (j ->> 'counted')::boolean and not (j ->> 'won')::boolean and (j ->> 'ok')::boolean from (select pg_temp.get('m17') j) x) and (select holder is null from public.ice_maps where id = pg_temp.map('2026-12-26', 7)),
  'yesterday''s map first shown after midnight never counts');
select pg_temp.at('2026-12-27 00:04+09'); select pg_temp.lobby(1) \\gset x_
select pg_temp.ok(not exists (select 1 from public.ice_settled where day = '2026-12-26'), 'the day waits for its grace');
select pg_temp.at('2026-12-27 00:06+09');
select pg_temp.keep('m16', pg_temp.finish(16, pg_temp.map('2026-12-26', 6), pg_temp.steps(pg_temp.dirs(pg_temp.map('2026-12-26', 6)), 480000))) \\gset x_
select pg_temp.ok((select not (j ->> 'counted')::boolean and not (j ->> 'won')::boolean and (j ->> 'ms')::int = 480000 and j -> 'map' -> 'my' ->> 'state' = 'done' and (j -> 'map' ->> 'clears')::int = 1 from (select pg_temp.get('m16') j) x)
  and (select holder is null from public.ice_maps where id = pg_temp.map('2026-12-26', 6)), 'shown at 23:58, finished after the grace: the clear is recorded, the map stays free');
select pg_temp.keep('lobby27', pg_temp.lobby(1)) \\gset x_
select pg_temp.ok((select array_agg(user_id) = array[pg_temp.kid(15)] from public.ice_day_awards where day = '2026-12-26') and exists (select 1 from public.profile_icons where icon = 'sd-first' and user_id = pg_temp.kid(15)),
  'then 12-26 closes: its 1st (the midnight finisher) gets sd-first');`);

// ── 8. a day without a plan ──
say(`select pg_temp.ok((select count(*) = 33 and count(distinct m.board_id) = 33 and count(*) filter (where m.level = 'hard' and m.slot <= 30) = 30 and count(*) filter (where m.level = 'space' and m.slot > 30) = 3
    and bool_and(b.purpose = 'map' and b.level = m.level) from public.ice_maps m join public.ice_boards b on b.id = m.board_id where m.day = '2026-12-27') and jsonb_array_length(pg_temp.get('lobby27') -> 'maps') = 33,
  'no plan for 12-27: its 33 maps are dealt anyway (30 hard, 3 space, all different)');
select pg_temp.ok(not exists (select 1 from public.ice_maps m join public.ice_plan p on p.board_id = m.board_id and p.day = '2026-12-28' where m.day = '2026-12-27'), '… never a board planned for a later day while others are left');
select pg_temp.at('2026-12-28 12:00+09'); select pg_temp.lobby(1) \\gset x_
select pg_temp.ok((select bool_and(m.board_id = p.board_id) from public.ice_maps m join public.ice_plan p on p.day = m.day and p.slot = m.slot where m.day = '2026-12-28' and m.slot <= 32)
  and (select m.level = 'space' and b.level = 'space' and m.board_id <> 46 from public.ice_maps m join public.ice_boards b on b.id = m.board_id where m.day = '2026-12-28' and m.slot = 33),
  '12-28 follows its plan; a planned board of the wrong level is replaced by one of the right level');
select pg_temp.ok((select (select count(*) from public.ice_plan pl where pl.day >= '2026-12-28' group by pl.day) = 33 and days_left = 1 from public.ice_pool_status() where purpose = 'map' and level = 'hard'), 'pool status: planned days left from today');
select pg_temp.be(1);
select pg_temp.ok((select array_agg(d ->> 'day' order by ord) = array['2026-12-28', '2026-12-27', '2026-12-26', '2026-12-25'] from jsonb_array_elements(public.ice_days()) with ordinality e(d, ord))
  and (select d = '{"day": "2026-12-25", "done": 1, "held": 6, "maps": 33, "mine": 1}' from jsonb_array_elements(public.ice_days()) d where d ->> 'day' = '2026-12-25')
  and position((select cells from public.ice_maps where day = '2026-12-25' and slot = 1) in public.ice_days()::text) = 0, 'ice_days: every day from daily_from to today, newest first, with my counts');`);

// ── 5b. after 12-31: no more badges ──
say(`select pg_temp.at('2027-01-01 12:00+09'); select pg_temp.lobby(1) \\gset x_
select pg_temp.keep('ny', pg_temp.play(18, pg_temp.map('2027-01-01', 1), 20000)) \\gset x_
select pg_temp.ok((select (j ->> 'won')::boolean and j -> 'badges' = '[]' from (select pg_temp.get('ny') j) x) and not exists (select 1 from public.profile_icons where user_id = pg_temp.kid(18)), '2027: a clear owns the map but gives no sd-clear');
select pg_temp.at('2027-01-02 00:10+09'); select pg_temp.lobby(1) \\gset x_
select pg_temp.ok((select user_id = pg_temp.kid(18) from public.ice_day_awards where day = '2027-01-01' and rank = 1) and not exists (select 1 from public.profile_icons where user_id = pg_temp.kid(18))
  and (select array_agg(day order by day) = array['2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2027-01-01']::date[] from public.ice_settled), 'a day after 12-31 closes without sd-first');
select pg_temp.ok((select count(*) = 2 from public.profile_icons where icon = 'sd-first') and (select count(*) from public.profile_icons where icon = 'sd-clear') = (select count(distinct user_id) from public.ice_runs where flag is null and finished_at < timestamptz '2027-01-01 00:00+09')
  and (select count(*) from public.profile_icons where icon = 'sd-clear') >= 12, 'sd-first twice (12-25, 12-26); sd-clear for every member with a clean clear in December, nobody else');`);

// ── leaving the site ──
say(`select public.delete_account_data(pg_temp.kid(7)) \\gset x_
select pg_temp.ok((select holder is null and holder_score is null and holder_run is null from public.ice_maps where id = pg_temp.map('2026-12-25', 3)) and not exists (select 1 from public.ice_runs where user_id = pg_temp.kid(7))
  and not exists (select 1 from public.ice_day_awards where user_id = pg_temp.kid(7)) and (select user_id is null and rival = pg_temp.kid(6) from public.ice_events where kind = 'steal' and map_id = pg_temp.map('2026-12-25', 3)),
  'a deleted account leaves no holder, run, award or name behind');`);
say('rollback;\n\\echo all ok');
console.log(out.join('\n'));
