// Tries the server of Paint it (20280101014500_paint_it.sql) on a throw-away database, all in one transaction that is
// rolled back: the SQL replay against the page's own engine, forged finishes, the first-run-only record, maps changing
// owner, the days closing and their badges, midnight, the days before daily_from, a day without a plan, what the views
// show, who may call what, the pieces, and the shared functions it was added to (산타's rows stay as they were). The
// limits, boards and days here are made up; the real ones are private. The server's clock is moved by replacing
// public.paint_now() inside the transaction. Never point it at the live database.
//   node --import ./scripts/puzzle-cube/ts.mjs scripts/paint-it/server.trial.ts | docker exec -i supabase-db psql -U supabase_admin -d paint_test -v ON_ERROR_STOP=1
import { readFileSync } from 'node:fs';
import { DIRS, allDone, prepare, replay, slide, startState, type Board, type Dir } from '../../src/lib/paint/engine';
import { coversAll, graphOf, solve } from '../../src/lib/paint/solve';

let seed = 1225;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const ri = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
const out: string[] = [];
const say = (s: string) => out.push(s);
const q = (s: string) => `'${s.replaceAll("'", "''")}'`;
const arr = (a: readonly number[]) => `'{${a.join(',')}}'::int[]`;
const mig = readFileSync(new URL('../../supabase/migrations/20280101014500_paint_it.sql', import.meta.url), 'utf8')
  .replace(/^begin;$/m, '').replace(/^commit;$/m, '').replace(/^notify .*$/m, '');

/** A random board; `colours` > 1 puts colour stars and wanted colours on it (not always possible to finish). */
function randomBoard(w: number, h: number, walls: number, colours: number): Board {
  const n = w * h, g = new Array<string>(n).fill('.');
  const pick = () => { let i; do i = Math.floor(rnd() * n); while (g[i] === '#'); return i; };
  for (let k = 0; k < walls; k++) g[pick()] = '#';
  const start = pick();
  if (colours < 2) return { w, h, cells: g.join(''), start };
  for (let i = 0; i < n; i++) if (g[i] !== '#') g[i] = 'abc'[ri(0, colours - 1)];
  g[start] = 'ABC'[ri(0, colours - 1)];
  for (let k = ri(1, 3); k > 0; k--) { const i = pick(); if (i !== start) g[i] = 'ABC'[ri(0, colours - 1)]; }
  // half of the time the picture is one a walk really leaves behind
  if (rnd() < 0.5) {
    const b = { w, h, cells: g.join(''), start }, m = prepare(b);
    let st = startState(b);
    for (let k = ri(3, 30); k > 0; k--) { const r = slide(m, st, DIRS[ri(0, 3)]); if (r.ok) st = r.state; }
    for (let i = 0; i < n; i++) if (/[abc]/.test(g[i])) g[i] = st.paint[i] === '.' ? '#' : st.paint[i];
  }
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

// A longer answer than the shortest: a few pushes first, then the shortest way on from there (plain search).
function longer(b: Board, min: number): Dir[] | null {
  const m = prepare(b);
  for (let tries = 0; tries < 30; tries++) {
    const pre: Dir[] = [];
    let s = startState(b);
    for (let i = ri(1, 3); i > 0; i--) {
      const oks = DIRS.filter((d) => slide(m, s, d).ok);
      const d = oks[Math.floor(rnd() * oks.length)];
      s = slide(m, s, d).state; pre.push(d);
    }
    const seen = new Set([s.p + s.paint]);
    let ring: { s: typeof s; way: Dir[] }[] = [{ s, way: pre }];
    while (ring.length && seen.size < 20_000) {
      const next: typeof ring = [];
      for (const at of ring) for (const d of DIRS) {
        const r = slide(m, at.s, d);
        if (!r.ok || seen.has(r.state.p + r.state.paint)) continue;
        seen.add(r.state.p + r.state.paint);
        const way = [...at.way, d];
        if (allDone(m, r.state)) { if (way.length > min && way.length <= 18) return way; ring = []; next.length = 0; break; }
        next.push({ s: r.state, way });
      }
      ring = next;
    }
  }
  return null;
}

say('\\set ON_ERROR_STOP on\n\\set QUIET on');
say(`load 'safeupdate';
set session authorization postgres; -- the migration is applied by postgres: the same owner, the same rights as live`);
say(`do $$ begin if current_database() not in ('paint_test', 'ms_test') then raise exception 'only in a throw-away database'; end if; end $$;`);
say('begin;');
say(mig); say(mig); // twice: the second run changes nothing
say(`create function pg_temp.ok(p boolean, what text) returns void language plpgsql as $$ begin if p is not true then raise exception 'FAIL: %', what; end if; raise notice 'ok  %', what; end $$;`);

// ── 1. the SQL replay = the page's engine ──
{
  const rows: string[] = [];
  let solved = 0, bad = 0, open = 0, multi = 0;
  for (let i = 0; i < 600; i++) {
    const w = ri(3, 9), h = ri(3, 9), colours = i % 2 ? ri(2, 3) : 1;
    const b = randomBoard(w, h, ri(0, Math.floor(w * h * 0.5)), colours);
    let dirs: Dir[] = walk(b);
    if (i % 3 === 0 && coversAll(graphOf(b))) {
      const s = solve(b, 30_000);
      if (s) { dirs = [...s.moves]; if (rnd() < 0.5) dirs.push(DIRS[ri(0, 3)]); }
    }
    const e = replay(b, dirs);
    if (e.solved) solved++; else if (e.bad >= 0) bad++; else open++;
    if (colours > 1) multi++;
    rows.push(`(${w}, ${h}, ${q(b.cells)}, ${b.start}, ${arr(dirs)}, ${e.state.p}, ${e.state.brush}, ${q(e.state.paint)}, ${e.pushes}, ${e.solved}, ${e.bad})`);
  }
  if (solved < 40 || bad < 40 || open < 40) throw new Error(`trial boards not varied enough: ${solved} ${bad} ${open}`);
  say(`create temp table rp as select v.*, public.paint_replay(v.w, v.h, v.cells, v.start, v.dirs) as j
  from (values ${rows.join(',\n    ')}) v(w, h, cells, start, dirs, p, brush, paint, pushes, solved, bad);`);
  say(`select pg_temp.ok(not exists (select 1 from rp where (j ->> 'p')::int <> p or (j ->> 'brush')::int <> brush or (j ->> 'paint') <> paint
  or (j ->> 'pushes')::int <> pushes or (j ->> 'solved')::boolean <> solved or (j ->> 'bad')::int <> bad),
  'SQL replay = engine.ts on 600 random boards (${solved} solved, ${bad} with a refused push, ${open} unfinished, ${multi} with colours)');`);
}

// ── the trial's own pool: small boards with known answers ──
type Made = { b: Board; min: number; short: Dir[]; long: Dir[] | null };
const made: Made[] = [];
const seen = new Set<string>();
while (made.length < 78) {
  const galaxy = made.length >= 70, w = ri(4, 6), h = ri(4, 6);
  const b = randomBoard(w, h, ri(4, 12), galaxy ? 2 : 1);
  const k = `${w}:${b.cells}:${b.start}`;
  if (seen.has(k) || !/[^#]/.test(b.cells) || !coversAll(graphOf(b))) continue;
  const s = solve(b, 50_000);
  if (!s || s.min < 3 || s.min > 14) continue;
  seen.add(k);
  made.push({ b, min: s.min, short: s.moves, long: longer(b, s.min) });
}
// hard 0…69, galaxy 70…77. Map 1 of the first day needs a dead push at its start (the forged finishes), map 3 a longer
// answer (the push penalty).
const deadAtStart = (x: Made) => { const m = prepare(x.b); return DIRS.some((d) => !slide(m, startState(x.b), d).ok); };
const swapTo = (i: number, ok: (x: Made) => boolean) => { const j = made.findIndex((x, k) => k >= i && k < 70 && ok(x)); if (j < 0) throw new Error('no board for slot ' + i); [made[i], made[j]] = [made[j], made[i]]; };
swapTo(0, deadAtStart);
swapTo(2, (x) => x.long !== null);
say(`insert into public.paint_boards (id, level, w, h, cells, start, target, floors) values
  ${made.map((x, i) => `(${i + 1}, ${q(i < 70 ? 'hard' : 'galaxy')}, ${x.b.w}, ${x.b.h}, ${q(x.b.cells)}, ${x.b.start}, ${x.min}, ${prepare(x.b).floor.length})`).join(',\n  ')};`);
say(`create temp table sol (board_id int primary key, short int[], long int[]);
insert into sol values ${made.map((x, i) => `(${i + 1}, ${arr(x.short)}, ${x.long ? arr(x.long) : 'null'})`).join(', ')};`);
// plans: 12-25 = hard 1…30 + galaxy 71…73; 12-26 = hard 31…60 + galaxy 74…76; 12-27 none; 12-28 = hard 61…70, 21…40,
// galaxy 77, 78 and (slot 33) a hard board by mistake. Board ids = index + 1.
const plan: [string, number, number][] = [];
for (let s = 1; s <= 30; s++) plan.push(['2026-12-25', s, s], ['2026-12-26', s, 30 + s], ['2026-12-28', s, s <= 10 ? 60 + s : 10 + s]);
for (let s = 31; s <= 33; s++) plan.push(['2026-12-25', s, 40 + s], ['2026-12-26', s, 43 + s]);
plan.push(['2026-12-28', 31, 77], ['2026-12-28', 32, 78], ['2026-12-28', 33, 46]);
say(`insert into public.paint_plan (day, slot, board_id) values ${plan.map(([d, s, b]) => `(${q(d)}, ${s}, ${b})`).join(', ')};`);

say(`create function pg_temp.kid(n int) returns uuid language sql as $$ select ('00000000-0000-4000-9000-' || lpad(n::text, 12, '0'))::uuid $$;
insert into auth.users (id, email, aud, role) select pg_temp.kid(n), 'paintkid' || n || '@trial.invalid', 'authenticated', 'authenticated' from generate_series(1, 20) n on conflict (id) do nothing;
insert into public.profiles (id, nickname) select pg_temp.kid(n), 'paintkid' || n from generate_series(1, 20) n on conflict (id) do update set nickname = excluded.nickname, show_in_hall = true;
update public.profiles set show_in_hall = false where id = pg_temp.kid(9);
create function pg_temp.be(n int) returns void language sql as $$ select set_config('request.jwt.claims', case when n is null then '' else json_build_object('sub', pg_temp.kid(n), 'role', 'authenticated')::text end, true), set_config('request.jwt.claim.sub', case when n is null then '' else pg_temp.kid(n)::text end, true) $$;
-- the trial's clock: trial.now when set
create or replace function public.paint_now() returns timestamptz language sql volatile as $$ select coalesce(nullif(current_setting('trial.now', true), '')::timestamptz, clock_timestamp()) $$;
create or replace function public.kst_today() returns date language sql stable as $$ select (public.paint_now() at time zone 'Asia/Seoul')::date $$;
create function pg_temp.at(p text) returns void language sql as $$ select set_config('trial.now', p, true) $$;
create function pg_temp.map(d date, s int) returns int language sql as $$ select id from public.paint_maps where day = d and slot = s $$;
create function pg_temp.dirs(p_map int, p_long boolean default false) returns int[] language sql as $$ select case when p_long then s.long else s.short end from sol s join public.paint_maps m on m.board_id = s.board_id where m.id = p_map $$;
-- the pushes spread evenly over p_span ms (the last one before p_span)
create function pg_temp.steps(p_dirs int[], p_span int) returns jsonb language sql as $$
  select coalesce(jsonb_agg(jsonb_build_array(u.d, (p_span::bigint * u.o / (cardinality(p_dirs) + 1))::int) order by u.o), '[]'::jsonb) from unnest(p_dirs) with ordinality u(d, o) $$;
create function pg_temp.start(n int, p_map int) returns jsonb language plpgsql as $$ begin perform pg_temp.be(n); return public.paint_start(p_map); end $$;
create function pg_temp.run(n int, p_map int) returns uuid language sql as $$ select id from public.paint_runs where user_id = pg_temp.kid(n) and map_id = p_map $$;
create function pg_temp.finish(n int, p_map int, p_steps jsonb) returns jsonb language plpgsql as $$ begin perform pg_temp.be(n); return public.paint_finish(pg_temp.run(n, p_map), p_steps); end $$;
-- a whole play ending now: shown p_took ms ago, the answer's pushes spread over that time
create function pg_temp.play(n int, p_map int, p_took int, p_long boolean default false) returns jsonb language plpgsql as $$ declare j jsonb; begin
  j := pg_temp.start(n, p_map);
  update public.paint_runs set started_at = public.paint_now() - make_interval(secs => p_took / 1000.0) where id = (j ->> 'id')::uuid and finished_at is null;
  return public.paint_finish((j ->> 'id')::uuid, pg_temp.steps(pg_temp.dirs(p_map, p_long), p_took)); end $$;
create function pg_temp.lobby(n int, p_day date default null) returns jsonb language plpgsql as $$ begin perform pg_temp.be(n); return public.paint_lobby(p_day); end $$;
create table pg_temp.o (k text primary key, j jsonb);
create function pg_temp.keep(k text, j jsonb) returns jsonb language sql as $$ insert into pg_temp.o values (k, j) on conflict (k) do update set j = excluded.j returning j $$;
create function pg_temp.get(k text) returns jsonb language sql as $$ select j from pg_temp.o where o.k = $1 $$;
-- made-up limits for the trial (the real ones are private)
insert into public.paint_config (key, value) values ('grace_min', '5'), ('min_ms', '1500'), ('min_push_ms', '250'), ('min_gap_ms', '120'), ('quick_n', '1'), ('slack_ms', '1500');`);

// ── 7. before daily_from ──
say(`select pg_temp.at('2026-12-24 12:00+09');
select pg_temp.ok((select (l ->> 'open')::boolean = false and l -> 'opensOn' = 'null' and l -> 'maps' = '[]' and l ->> 'day' = '2026-12-24' from (select pg_temp.lobby(1) l) x)
  and public.paint_days() = '[]', 'no daily_from: not open, no first day, no maps, no days');
insert into public.paint_config (key, value) values ('daily_from', '20261225');
select pg_temp.ok((select (l ->> 'open')::boolean = false and l ->> 'opensOn' = '2026-12-25' and l -> 'maps' = '[]' and not (l ->> 'closed')::boolean from (select pg_temp.lobby(1) l) x)
  and public.paint_days() = '[]', 'the day before daily_from: not open, the lobby says when it opens');
select public.paint_ensure_day('2026-12-25') \\gset x_
select pg_temp.ok(pg_temp.lobby(1, '2026-12-25') -> 'maps' = '[]' and public.paint_map(pg_temp.map('2026-12-25', 1)) is null, 'tomorrow''s maps (made early) are shown to nobody');
do $$ begin perform pg_temp.start(1, pg_temp.map('2026-12-25', 1)); raise exception 'FAIL: started tomorrow''s map'; exception when others then if sqlerrm <> 'not_found' then raise; end if; raise notice 'ok  paint_start refuses a map of a day not open yet'; end $$;
select pg_temp.ok(not exists (select 1 from public.paint_runs), 'nothing was started');`);

// ── the first day: 33 maps from the plan, nothing of a board in the views ──
say(`select pg_temp.at('2026-12-25 15:00+09');
delete from public.paint_config where key = 'min_ms';
select pg_temp.ok((pg_temp.lobby(1) ->> 'open')::boolean = false, 'a limit missing: not open');
do $$ begin perform pg_temp.start(1, pg_temp.map('2026-12-25', 1)); raise exception 'FAIL: started without limits'; exception when others then if sqlerrm <> 'not_ready' then raise; end if; raise notice 'ok  a limit missing: paint_start says not_ready'; end $$;
insert into public.paint_config (key, value) values ('min_ms', '1500');
select pg_temp.keep('lobby1', pg_temp.lobby(1)) \\gset x_
select pg_temp.ok((select (l ->> 'open')::boolean and l ->> 'day' = '2026-12-25' and l ->> 'today' = '2026-12-25' and not (l ->> 'closed')::boolean and jsonb_array_length(l -> 'maps') = 33
    and (l ->> 'closesAt')::bigint = extract(epoch from timestamptz '2026-12-26 00:00+09') * 1000 and (l ->> 'now')::bigint = extract(epoch from timestamptz '2026-12-25 15:00+09') * 1000
    and (l ->> 'graceMin')::int = 5 and l -> 'me' = '{"maps": 0, "rank": null, "galaxy": 0, "points": 0}' and (l ->> 'players')::int = 0 and l -> 'ranking' = '[]' and l -> 'winner' = 'null' and (l ->> 'cleared')::int = 0
  from (select pg_temp.get('lobby1') l) x), 'daily_from reached: open, 33 maps, closes at the next KST midnight');
select pg_temp.ok((select array_agg(m.board_id order by m.slot) = (select array_agg(p.board_id order by p.slot) from public.paint_plan p where p.day = '2026-12-25')
    and count(*) filter (where m.level = 'hard' and m.points = 1 and m.slot <= 30) = 30 and count(*) filter (where m.level = 'galaxy' and m.points = 3 and m.slot > 30) = 3
  from public.paint_maps m where m.day = '2026-12-25'), 'the day''s maps follow the plan: 30 hard (1 point), 3 galaxy (3 points)');
select pg_temp.ok((select bool_and((select array_agg(k order by k) from jsonb_object_keys(v) k) = array['attempts', 'clears', 'day', 'h', 'holder', 'holderAt', 'holderMs', 'holderPushes', 'holderScore', 'id', 'level', 'mine', 'my', 'points', 'slot', 'stone', 'takeovers', 'target', 'w'])
  from jsonb_array_elements(pg_temp.get('lobby1') -> 'maps') v), 'a map view has exactly its keys (no cells, board or start)');
select pg_temp.ok(not exists (select 1 from public.paint_maps m where position(m.cells in pg_temp.get('lobby1')::text) > 0), 'the lobby holds no board');`);

// ── 2. forged finishes on map 1 (kid1) ──
say(`select pg_temp.start(1, pg_temp.map('2026-12-25', 1)) as s1 \\gset
select pg_temp.ok((:'s1'::jsonb -> 'board' ->> 'cells') = (select cells from public.paint_maps where id = pg_temp.map('2026-12-25', 1)) and (:'s1'::jsonb ->> 'over')::boolean = false
  and (:'s1'::jsonb ->> 'startedAt')::bigint = (:'s1'::jsonb ->> 'now')::bigint and :'s1'::jsonb -> 'map' -> 'my' ->> 'state' = 'open' and (:'s1'::jsonb -> 'map' ->> 'attempts')::int = 1
  and :'s1'::jsonb -> 'outcome' = 'null', 'the start hands the member the board, the start stamp and the server''s clock');
select pg_temp.at('2026-12-25 15:01+09');
select pg_temp.ok(pg_temp.finish(1, pg_temp.map('2026-12-25', 1), '[]') ->> 'why' = 'steps' and pg_temp.finish(1, pg_temp.map('2026-12-25', 1), '"x"') ->> 'why' = 'steps', 'no pushes, or not a list: refused');
select pg_temp.ok(pg_temp.finish(1, pg_temp.map('2026-12-25', 1), '[[7, 100]]') ->> 'why' = 'shape', 'a direction that does not exist: refused');
select pg_temp.ok(pg_temp.finish(1, pg_temp.map('2026-12-25', 1), '[[0]]') ->> 'why' = 'shape' and pg_temp.finish(1, pg_temp.map('2026-12-25', 1), '[[0, 100, 1]]') ->> 'why' = 'shape', 'a step of the wrong length: refused');
select pg_temp.ok(pg_temp.finish(1, pg_temp.map('2026-12-25', 1), '[["0", 100]]') ->> 'why' = 'shape' and pg_temp.finish(1, pg_temp.map('2026-12-25', 1), '[[0, -5]]') ->> 'why' = 'shape', 'text or a negative time: refused');
select pg_temp.ok(pg_temp.finish(1, m.id, jsonb_build_array(jsonb_build_array((select d from generate_series(0, 3) d where (public.paint_replay(m.w, m.h, m.cells, m.start, array[d]) ->> 'bad')::int = 0 limit 1), 500))) ->> 'why' = 'bad', 'a push that does not move: refused')
  from public.paint_maps m where m.id = pg_temp.map('2026-12-25', 1);
select pg_temp.ok(pg_temp.finish(1, pg_temp.map('2026-12-25', 1), pg_temp.steps(pg_temp.dirs(pg_temp.map('2026-12-25', 1)) || 0, 50000)) ->> 'why' = 'bad', 'a push after the picture is done: refused');
select pg_temp.ok(pg_temp.finish(1, pg_temp.map('2026-12-25', 1), (select jsonb_agg(jsonb_build_array(u.d, 50000 - u.o * 1000) order by u.o) from unnest(pg_temp.dirs(pg_temp.map('2026-12-25', 1))) with ordinality u(d, o))) ->> 'why' = 'time', 'times that run backwards: refused');
select pg_temp.ok(pg_temp.finish(1, pg_temp.map('2026-12-25', 1), pg_temp.steps((pg_temp.dirs(pg_temp.map('2026-12-25', 1)))[1:cardinality(pg_temp.dirs(pg_temp.map('2026-12-25', 1))) - 1], 50000)) ->> 'why' = 'unsolved', 'a log that does not paint every cell: unsolved');
select pg_temp.ok((select finished_at is null and ms is null from public.paint_runs where id = pg_temp.run(1, pg_temp.map('2026-12-25', 1))) and not exists (select 1 from public.game_results where game = 'paint_it'), 'after all that the run is still open, nothing recorded');
select pg_temp.keep('k1', pg_temp.finish(1, pg_temp.map('2026-12-25', 1), pg_temp.steps(pg_temp.dirs(pg_temp.map('2026-12-25', 1)), 60000))) \\gset x_
select pg_temp.ok((select (j ->> 'ok')::boolean and (j ->> 'ms')::int = 60000 and (j ->> 'score')::int = 60000 and (j ->> 'pushes')::int = (j ->> 'target')::int and (j ->> 'counted')::boolean
    and (j ->> 'won')::boolean and not (j ->> 'stolen')::boolean and j -> 'flag' = 'null' and j -> 'badges' = '["pa-clear"]' and (j ->> 'rank')::int = 1 and j -> 'prevRank' = 'null'
    and (j ->> 'myPoints')::int = 1 and (j ->> 'players')::int = 1 and (j ->> 'points')::int = 1 and j -> 'map' ->> 'holder' = 'paintkid1' and (j -> 'map' ->> 'mine')::boolean
    and j -> 'map' -> 'my' ->> 'state' = 'done' and position((select cells from public.paint_maps where id = pg_temp.map('2026-12-25', 1)) in j::text) = 0
  from (select pg_temp.get('k1') j) x), 'the real answer: the server''s minute, owner of the map, 1st of the day, pa-clear');
select pg_temp.ok((select g.detail ->> 'mode' = 'map' and g.detail ->> 'level' = 'hard' and (g.detail ->> 'durationMs')::int = 60000 and (g.detail ->> 'counted')::boolean and (g.detail ->> 'took')::boolean
    and g.result = 'win' and g.mode = 'solo' from public.game_results g where g.id = pg_temp.run(1, pg_temp.map('2026-12-25', 1)) and g.game = 'paint_it'), 'the clear is in game_results');`);

// ── 3. the first run is the record ──
say(`select pg_temp.ok(pg_temp.finish(1, pg_temp.map('2026-12-25', 1), pg_temp.steps(pg_temp.dirs(pg_temp.map('2026-12-25', 1)), 5000)) = pg_temp.get('k1'), 'sent again (even better): the stored answer');
select pg_temp.at('2026-12-25 15:02+09');
select pg_temp.ok((select (j ->> 'over')::boolean and j -> 'board' ->> 'cells' = (select cells from public.paint_maps where id = pg_temp.map('2026-12-25', 1)) and j -> 'outcome' = pg_temp.get('k1') and j ->> 'id' = pg_temp.run(1, pg_temp.map('2026-12-25', 1))::text
  from (select pg_temp.start(1, pg_temp.map('2026-12-25', 1)) j) x) and (select count(*) = 1 from public.paint_runs where user_id = pg_temp.kid(1)) and (select attempts = 1 from public.paint_maps where id = pg_temp.map('2026-12-25', 1)),
  'after the finish: the board again to play for fun, the same run, no new attempt');`);

// ── 2b. clears that do not look played by hand (map 2) ──
say(`select pg_temp.keep('fast', pg_temp.play(2, pg_temp.map('2026-12-25', 2), 600)) \\gset x_
select pg_temp.ok((select (j ->> 'ok')::boolean and j ->> 'flag' = 'fast' and not (j ->> 'won')::boolean and j -> 'badges' = '[]' and j -> 'rank' = 'null' and j -> 'map' -> 'holder' = 'null' and j -> 'map' -> 'my' ->> 'flag' = 'fast' and (j -> 'map' ->> 'clears')::int = 0 from (select pg_temp.get('fast') j) x), 'too fast: kept with its flag, takes nothing, no icon');
select pg_temp.start(3, pg_temp.map('2026-12-25', 2)) \\gset x_
update public.paint_runs set started_at = public.paint_now() - interval '20 s' where id = pg_temp.run(3, pg_temp.map('2026-12-25', 2));
select pg_temp.ok(pg_temp.finish(3, pg_temp.map('2026-12-25', 2), (select jsonb_agg(jsonb_build_array(u.d, 1000 + 30 * u.o) order by u.o) from unnest(pg_temp.dirs(pg_temp.map('2026-12-25', 2))) with ordinality u(d, o))) ->> 'flag' = 'rate', 'pushes 30 ms apart: flagged');
select pg_temp.start(4, pg_temp.map('2026-12-25', 2)) \\gset x_
update public.paint_runs set started_at = public.paint_now() - interval '9 s' where id = pg_temp.run(4, pg_temp.map('2026-12-25', 2));
select pg_temp.ok(pg_temp.finish(4, pg_temp.map('2026-12-25', 2), pg_temp.steps(pg_temp.dirs(pg_temp.map('2026-12-25', 2)), 27000)) ->> 'flag' = 'clock', 'pushes later than the server''s clock: flagged');
select pg_temp.ok(not exists (select 1 from public.profile_icons where icon = 'pa-clear' and user_id in (pg_temp.kid(2), pg_temp.kid(3), pg_temp.kid(4))) and (select holder is null and clears = 0 from public.paint_maps where id = pg_temp.map('2026-12-25', 2)), 'flagged clears own nothing and earn nothing');
select pg_temp.ok((pg_temp.start(2, pg_temp.map('2026-12-25', 2)) ->> 'over')::boolean and (select count(*) = 1 from public.paint_runs where user_id = pg_temp.kid(2)), 'a flagged clear is still the member''s one record');
select pg_temp.at('2026-12-25 15:03+09');
select pg_temp.ok((pg_temp.play(5, pg_temp.map('2026-12-25', 2), 20000) ->> 'won')::boolean, 'map 2 claimed by a clean clear');`);

// ── 4. a map changing owner (map 3) ──
say(`select pg_temp.at('2026-12-25 15:05+09'); select pg_temp.ok((pg_temp.play(12, pg_temp.map('2026-12-25', 5), 15000) ->> 'won')::boolean, 'map 5 claimed');
select pg_temp.at('2026-12-25 15:10+09'); select pg_temp.keep('a', pg_temp.play(6, pg_temp.map('2026-12-25', 3), 9000)) \\gset x_
select pg_temp.at('2026-12-25 15:11+09'); select pg_temp.keep('b', pg_temp.play(7, pg_temp.map('2026-12-25', 3), 7000)) \\gset x_
select pg_temp.at('2026-12-25 15:12+09'); select pg_temp.keep('c', pg_temp.play(8, pg_temp.map('2026-12-25', 3), 7000)) \\gset x_
select pg_temp.at('2026-12-25 15:13+09'); select pg_temp.keep('d', pg_temp.play(10, pg_temp.map('2026-12-25', 3), 5000, true)) \\gset x_
select pg_temp.ok((select (j ->> 'won')::boolean and not (j ->> 'stolen')::boolean and (j ->> 'score')::int = 9000 and j -> 'prevScore' = 'null' from (select pg_temp.get('a') j) x), 'A claims the free map (score 9000)');
select pg_temp.ok((select (j ->> 'won')::boolean and (j ->> 'stolen')::boolean and j ->> 'rival' = 'paintkid6' and (j ->> 'prevScore')::int = 9000 and (j ->> 'score')::int = 7000 from (select pg_temp.get('b') j) x), 'B with a lower score takes it from A');
select pg_temp.ok((select not (j ->> 'won')::boolean and (j ->> 'score')::int = 7000 and (j ->> 'counted')::boolean and j -> 'flag' = 'null' from (select pg_temp.get('c') j) x), 'C with the same score does not (a tie keeps it)');
select pg_temp.ok((select not (j ->> 'won')::boolean and (j ->> 'pushes')::int > (j ->> 'target')::int and (j ->> 'score')::int = 5000 + 5000 * ((j ->> 'pushes')::int - (j ->> 'target')::int) from (select pg_temp.get('d') j) x), 'D, faster but with extra pushes: 5 s per push over the target, not enough');
select pg_temp.ok((select holder = pg_temp.kid(7) and holder_score = 7000 and holder_ms = 7000 and takeovers = 1 and attempts = 4 and clears = 4 and holder_at = timestamptz '2026-12-25 15:11+09' from public.paint_maps where id = pg_temp.map('2026-12-25', 3))
  and (select array_agg(kind || ':' || replace(user_id::text, '00000000-0000-4000-9000-', '') || ':' || coalesce(replace(rival::text, '00000000-0000-4000-9000-', ''), '-') || ':' || score order by at) = array['claim:000000000006:-:9000', 'steal:000000000007:000000000006:7000'] from public.paint_events where map_id = pg_temp.map('2026-12-25', 3)),
  'the map and its events: claim by A, steal by B from A');
select pg_temp.be(null);
select pg_temp.ok((select jsonb_array_length(j -> 'events') = 2 and j -> 'events' -> 0 ->> 'kind' = 'steal' and j -> 'events' -> 0 ->> 'who' = 'paintkid7' and j -> 'events' -> 0 ->> 'rival' = 'paintkid6' and (j -> 'events' -> 0 ->> 'score')::int = 7000
    and j -> 'map' ->> 'holder' = 'paintkid7' and j -> 'map' -> 'my' = 'null' and position((select cells from public.paint_maps where id = pg_temp.map('2026-12-25', 3)) in j::text) = 0
  from (select public.paint_map(pg_temp.map('2026-12-25', 3)) j) x), 'paint_map: the story newest first, never the board');
select pg_temp.at('2026-12-25 15:20+09'); select pg_temp.ok((select (j ->> 'won')::boolean and (j ->> 'points')::int = 3 and (j ->> 'myPoints')::int = 3 and (j ->> 'rank')::int = 1 from (select pg_temp.play(11, pg_temp.map('2026-12-25', 31), 30000) j) x), 'a galaxy map is worth 3 points');
select pg_temp.at('2026-12-25 15:25+09'); select pg_temp.ok((select (j ->> 'won')::boolean and j -> 'rank' = 'null' and (j ->> 'myPoints')::int = 1 from (select pg_temp.play(9, pg_temp.map('2026-12-25', 4), 15000) j) x), 'a member hidden from the hall owns a map, without a rank');`);

// ── the day's ranking ──
say(`select pg_temp.keep('lobby7', pg_temp.lobby(7)) \\gset x_
select pg_temp.ok((select (select array_agg(r ->> 'nickname' order by (r ->> 'rank')::int) from jsonb_array_elements(l -> 'ranking') r) = array['paintkid11', 'paintkid1', 'paintkid5', 'paintkid12', 'paintkid7']
    and (l ->> 'players')::int = 5 and (l ->> 'cleared')::int = 6
    and (select bool_and((r ->> 'me')::boolean = (r ->> 'nickname' = 'paintkid7')) from jsonb_array_elements(l -> 'ranking') r)
    and l -> 'me' = '{"maps": 1, "rank": 5, "galaxy": 0, "points": 1}' and l -> 'ranking' -> 0 ->> 'galaxy' = '1' and (l -> 'ranking' -> 0 ->> 'points')::int = 3
  from (select pg_temp.get('lobby7') l) x), 'the day''s ranking: points, then who reached them first; hidden members left out');
select pg_temp.ok(pg_temp.lobby(9) -> 'me' = '{"maps": 1, "rank": null, "galaxy": 0, "points": 1}', 'a hidden member still sees their own points');
select pg_temp.ok((select count(*) = 5 and min(rnk) = 1 from public.challenge_rows('paint_it')) and (select user_id = pg_temp.kid(11) and score = 3 from public.challenge_rows('paint_it') where rnk = 1), 'challenge_rows reads today''s ranking');
select pg_temp.be(7); select pg_temp.ok(exists (select 1 from public.my_game_ranks() where game = 'paint_it' and rank = 5), 'my_game_ranks knows the game');
select pg_temp.be(13); do $$ begin perform public.paint_finish(pg_temp.run(1, pg_temp.map('2026-12-25', 1)), '[[0, 1]]'); raise exception 'FAIL: finished another''s run'; exception when others then if sqlerrm <> 'not_found' then raise; end if; raise notice 'ok  another member''s run cannot be finished'; end $$;
select pg_temp.be(null); do $$ begin perform public.paint_start(pg_temp.map('2026-12-25', 7)); raise exception 'FAIL: guest start'; exception when others then if sqlerrm <> 'sign_in' then raise; end if; raise notice 'ok  guests cannot start a map'; end $$;
select pg_temp.ok(public.paint_lobby() -> 'me' = 'null' and jsonb_array_length(public.paint_lobby() -> 'ranking') = 5, 'a guest sees the lobby and the ranking, no me');`);

// ── 10. who may call what ──
say(`select pg_temp.ok(has_function_privilege('anon', 'public.paint_lobby(date)', 'execute') and has_function_privilege('anon', 'public.paint_days(integer)', 'execute') and has_function_privilege('anon', 'public.paint_map(integer)', 'execute')
  and not has_function_privilege('anon', 'public.paint_start(integer)', 'execute') and not has_function_privilege('anon', 'public.paint_finish(uuid, jsonb)', 'execute')
  and has_function_privilege('authenticated', 'public.paint_start(integer)', 'execute') and has_function_privilege('authenticated', 'public.paint_finish(uuid, jsonb)', 'execute')
  and not has_function_privilege('authenticated', 'public.paint_pool_status()', 'execute') and not has_function_privilege('anon', 'public.paint_pool_status()', 'execute')
  and not exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'paint\\_%' and p.proname not in ('paint_lobby', 'paint_days', 'paint_map', 'paint_start', 'paint_finish')
                    and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute') or has_function_privilege('public', p.oid, 'execute')))
  and not exists (select 1 from pg_class c where c.relnamespace = 'public'::regnamespace and c.relname like 'paint\\_%' and c.relkind = 'r' and (has_table_privilege('anon', c.oid, 'select') or has_table_privilege('authenticated', c.oid, 'select'))),
  'anon: lobby, days, map; members also start and finish; helpers, pool status and tables closed');
select pg_temp.map('2026-12-25', 1) as m1 \\gset
set local role anon;
select public.paint_lobby() is not null and public.paint_days() is not null and public.paint_map(:m1) is not null as anon_calls \\gset
do $$ begin perform public.paint_start(1); raise exception 'FAIL: anon start'; exception when insufficient_privilege then raise notice 'ok  anon cannot call paint_start'; end $$;
do $$ begin perform public.paint_pool_status(); raise exception 'FAIL: anon pool'; exception when insufficient_privilege then raise notice 'ok  anon cannot call paint_pool_status'; end $$;
reset role;
select pg_temp.ok(:'anon_calls'::boolean, 'anon really calls lobby, days and map');
select pg_temp.ok((select count(*) = 2 and sum(unused + used) = 78 from public.paint_pool_status()) and (select days_left = 3 and used = 30 and planned = 70 from public.paint_pool_status() where level = 'hard'),
  'pool status: counts per level; 3 complete plan days from today (12-25, 12-26, 12-28)');`);

// ── 5. the day closes ──
say(`select pg_temp.at('2026-12-26 00:04+09'); select pg_temp.lobby(1) \\gset x_
select pg_temp.ok(not exists (select 1 from public.paint_settled), 'four minutes after midnight (grace 5): the day is not closed yet');
select pg_temp.at('2026-12-26 00:06+09'); select pg_temp.keep('lobby26', pg_temp.lobby(1)) \\gset x_
select pg_temp.ok((select array_agg(replace(user_id::text, '00000000-0000-4000-9000-', '') order by rank) = array['000000000011', '000000000001', '000000000005', '000000000012', '000000000007'] from public.paint_day_awards where day = '2026-12-25')
  and (select players = 5 from public.paint_settled where day = '2026-12-25'), 'after the grace: the day closes, its ranking is kept');
select pg_temp.ok((select array_agg(user_id) = array[pg_temp.kid(11)] from public.profile_icons where icon = 'pa-first') and public.effective_stone(pg_temp.kid(11)) = 'pa-first', 'its 1st place gets pa-first (and wears it)');
select pg_temp.ok((select l ->> 'day' = '2026-12-26' and l -> 'winner' = '{"day": "2026-12-25", "stone": "pa-first", "points": 3, "nickname": "paintkid11"}' and jsonb_array_length(l -> 'maps') = 33 and l -> 'ranking' = '[]' from (select pg_temp.get('lobby26') l) x), 'the next day: yesterday''s winner in the lobby, a fresh ranking');
select public.paint_settle() \\gset x_
select public.icon_tick() \\gset x_
select pg_temp.ok((select count(*) = 5 from public.paint_day_awards) and (select count(*) = 1 from public.paint_settled) and (select count(*) = 1 from public.profile_icons where icon = 'pa-first'), 'settling again (also from icon_tick) changes nothing');
select pg_temp.ok((select (l ->> 'closed')::boolean and jsonb_array_length(l -> 'ranking') = 5 and jsonb_array_length(l -> 'maps') = 33 from (select pg_temp.lobby(1, '2026-12-25') l) x), 'yesterday''s lobby: closed, its ranking as it ended');`);

// an old day's map: the clear is the member's, never the map's
say(`select pg_temp.at('2026-12-26 10:00+09');
select pg_temp.keep('old', pg_temp.play(13, pg_temp.map('2026-12-25', 6), 9000)) \\gset x_
select pg_temp.keep('old3', pg_temp.play(14, pg_temp.map('2026-12-25', 3), 4000)) \\gset x_
select pg_temp.ok((select (j ->> 'ok')::boolean and not (j ->> 'counted')::boolean and not (j ->> 'won')::boolean and j -> 'badges' = '["pa-clear"]' and j -> 'map' -> 'holder' = 'null' and j -> 'map' -> 'my' ->> 'state' = 'done' and (j -> 'map' ->> 'clears')::int = 1 from (select pg_temp.get('old') j) x),
  'a closed day''s free map: the clear and pa-clear are the member''s, the map stays free');
select pg_temp.ok((select not (j ->> 'counted')::boolean and not (j ->> 'won')::boolean and (j ->> 'score')::int = 4000 from (select pg_temp.get('old3') j) x) and (select holder = pg_temp.kid(7) and holder_score = 7000 from public.paint_maps where id = pg_temp.map('2026-12-25', 3))
  and (select count(*) = 5 from public.paint_day_awards where day = '2026-12-25'), 'a better score on a closed day takes nothing');`);

// ── 6. midnight ──
say(`select pg_temp.at('2026-12-26 23:58:00+09'); select pg_temp.start(16, pg_temp.map('2026-12-26', 6)) \\gset x_
select pg_temp.at('2026-12-26 23:59:00+09'); select pg_temp.start(15, pg_temp.map('2026-12-26', 5)) \\gset x_
select pg_temp.at('2026-12-27 00:01:00+09'); select pg_temp.start(17, pg_temp.map('2026-12-26', 7)) \\gset x_
select pg_temp.at('2026-12-27 00:02:00+09');
select pg_temp.keep('m15', pg_temp.finish(15, pg_temp.map('2026-12-26', 5), pg_temp.steps(pg_temp.dirs(pg_temp.map('2026-12-26', 5)), 180000))) \\gset x_
select pg_temp.keep('m17', pg_temp.finish(17, pg_temp.map('2026-12-26', 7), pg_temp.steps(pg_temp.dirs(pg_temp.map('2026-12-26', 7)), 60000))) \\gset x_
select pg_temp.ok((select (j ->> 'counted')::boolean and (j ->> 'won')::boolean and (j ->> 'ms')::int = 180000 and j ->> 'day' = '2026-12-26' and (j ->> 'rank')::int = 1 from (select pg_temp.get('m15') j) x)
  and exists (select 1 from public.paint_day_rows('2026-12-26') where user_id = pg_temp.kid(15)) and not exists (select 1 from public.paint_day_rows('2026-12-27') where user_id = pg_temp.kid(15)),
  'shown at 23:59, finished at 00:02 (inside the grace): counts for yesterday and owns the map');
select pg_temp.ok((select not (j ->> 'counted')::boolean and not (j ->> 'won')::boolean and (j ->> 'ok')::boolean from (select pg_temp.get('m17') j) x) and (select holder is null from public.paint_maps where id = pg_temp.map('2026-12-26', 7)),
  'yesterday''s map first shown after midnight never counts');
select pg_temp.at('2026-12-27 00:04+09'); select pg_temp.lobby(1) \\gset x_
select pg_temp.ok(not exists (select 1 from public.paint_settled where day = '2026-12-26'), 'the day waits for its grace');
select pg_temp.at('2026-12-27 00:06+09');
select pg_temp.keep('m16', pg_temp.finish(16, pg_temp.map('2026-12-26', 6), pg_temp.steps(pg_temp.dirs(pg_temp.map('2026-12-26', 6)), 480000))) \\gset x_
select pg_temp.ok((select not (j ->> 'counted')::boolean and not (j ->> 'won')::boolean and (j ->> 'ms')::int = 480000 and j -> 'map' -> 'my' ->> 'state' = 'done' and (j -> 'map' ->> 'clears')::int = 1 from (select pg_temp.get('m16') j) x)
  and (select holder is null from public.paint_maps where id = pg_temp.map('2026-12-26', 6)), 'shown at 23:58, finished after the grace: the clear is recorded, the map stays free');
select pg_temp.keep('lobby27', pg_temp.lobby(1)) \\gset x_
select pg_temp.ok((select array_agg(user_id) = array[pg_temp.kid(15)] from public.paint_day_awards where day = '2026-12-26') and exists (select 1 from public.profile_icons where icon = 'pa-first' and user_id = pg_temp.kid(15)),
  'then 12-26 closes: its 1st (the midnight finisher) gets pa-first');`);

// ── 8. a day without a plan ──
say(`select pg_temp.ok((select count(*) = 33 and count(distinct m.board_id) = 33 and count(*) filter (where m.level = 'hard' and m.slot <= 30) = 30 and count(*) filter (where m.level = 'galaxy' and m.slot > 30) = 3
    and bool_and(b.level = m.level) from public.paint_maps m join public.paint_boards b on b.id = m.board_id where m.day = '2026-12-27') and jsonb_array_length(pg_temp.get('lobby27') -> 'maps') = 33,
  'no plan for 12-27: its 33 maps are dealt anyway (30 hard, 3 galaxy, all different)');
select pg_temp.ok(not exists (select 1 from public.paint_maps m join public.paint_plan p on p.board_id = m.board_id and p.day = '2026-12-28' where m.day = '2026-12-27'), '… never a board planned for a later day while others are left');
select pg_temp.at('2026-12-28 12:00+09'); select pg_temp.lobby(1) \\gset x_
select pg_temp.ok((select bool_and(m.board_id = p.board_id) from public.paint_maps m join public.paint_plan p on p.day = m.day and p.slot = m.slot where m.day = '2026-12-28' and m.slot <= 32)
  and (select m.level = 'galaxy' and b.level = 'galaxy' and m.board_id <> 46 from public.paint_maps m join public.paint_boards b on b.id = m.board_id where m.day = '2026-12-28' and m.slot = 33),
  '12-28 follows its plan; a planned board of the wrong level is replaced by one of the right level');
select pg_temp.ok((select (select count(*) from public.paint_plan pl where pl.day >= '2026-12-28' group by pl.day) = 33 and days_left = 1 from public.paint_pool_status() where level = 'hard'), 'pool status: planned days left from today');
select pg_temp.be(1);
select pg_temp.ok((select array_agg(d ->> 'day' order by ord) = array['2026-12-28', '2026-12-27', '2026-12-26', '2026-12-25'] from jsonb_array_elements(public.paint_days()) with ordinality e(d, ord))
  and (select d = '{"day": "2026-12-25", "done": 1, "held": 6, "maps": 33, "mine": 1}' from jsonb_array_elements(public.paint_days()) d where d ->> 'day' = '2026-12-25')
  and position((select cells from public.paint_maps where day = '2026-12-25' and slot = 1) in public.paint_days()::text) = 0, 'paint_days: every day from daily_from to today, newest first, with my counts');`);

// ── 5b. the icons go on, and 산타's stay as they were ──
say(`select pg_temp.at('2027-01-01 12:00+09'); select pg_temp.lobby(1) \\gset x_
select pg_temp.keep('ny', pg_temp.play(18, pg_temp.map('2027-01-01', 1), 20000)) \\gset x_
select pg_temp.ok((select (j ->> 'won')::boolean and j -> 'badges' = '["pa-clear"]' from (select pg_temp.get('ny') j) x), 'a first clear gives pa-clear on any day');
select pg_temp.at('2027-01-02 00:10+09'); select pg_temp.lobby(1) \\gset x_
select pg_temp.ok(exists (select 1 from public.profile_icons where user_id = pg_temp.kid(18) and icon = 'pa-first'), 'and its day''s 1st place gets pa-first');
select pg_temp.ok((select count(*) from public.profile_icons where icon = 'pa-clear') = (select count(distinct user_id) from public.paint_runs where flag is null and finished_at is not null), 'pa-clear for every member with a clean clear, nobody else');
select public.grant_badge(pg_temp.kid(3), 'sd-clear') \\gset x_
select pg_temp.ok(public.badge_rank('sd-clear') = 67 and public.badge_rank('sd-first') = 97 and exists (select 1 from public.profile_icons where user_id = pg_temp.kid(3) and icon = 'sd-clear'), '산타''s icons are still icons');`);

// ── 9. every day together, and what the shared functions say ──
say(`select pg_temp.ok((select bool_and(o.points = x.points) and count(*) > 4 from public.paint_owner_rows() o join (select holder, sum(points)::int as points from public.paint_maps where holder is not null group by 1) x on x.holder = o.user_id)
  and (select array_agg((user_id, score) order by rnk, user_id) from public.challenge_rows('paint_it')) = (select array_agg((user_id, points) order by rnk, user_id) from public.paint_owner_rows()), 'the ranking outside the game: every day together');
select pg_temp.ok((select count(*) from public.puzzle_pieces where game = 'paint_it') = (select sum(least(n, 5)) from (select count(*) as n from public.game_results g where g.game = 'paint_it' and g.detail ->> 'flag' is null group by g.user_id) x), 'one 퍼즐피스 per clean clear (5 a day at most)');
select pg_temp.ok(public.piece_win_source('paint_it', 'solo', 'win', '{"flag": "fast"}') is null and public.piece_win_source('paint_it', 'solo', 'win', '{"mode": "practice"}') is null and public.piece_win_source('ice_delivery', 'solo', 'win', '{}') = 'puz:ice_delivery' and public.piece_grant_cap('puz:paint_it') = public.piece_grant_cap('puz:ice_delivery'), 'no piece for a flagged clear; 산타''s rule as before');
select pg_temp.ok(public.game_review_record(pg_temp.kid(18), 'paint_it') ->> 'kind' = 'clears' and (public.game_review_record(pg_temp.kid(18), 'paint_it') -> 'best' ->> 'v')::int = 20000, 'the review card knows the record');
select pg_temp.be(18);
select pg_temp.ok((select j ? 'paintOpen' and (j ->> 'paintOpen')::boolean and j -> 'me' ->> 'paintMaps' = '33' and (j -> 'me' ->> 'paint')::int = 0 from (select public.home_board() j) x), 'home_board: the day is open, none of its maps done by me');
select pg_temp.ok((select count(*) = 1 from public.live_events where kind = 'map_take' and game = 'paint_it'), 'a taken map is in the live news');
select public.year_recap_build(pg_temp.kid(18)) \\gset x_
select public.rank_mission_tick() \\gset x_
select public.clear_time_averages('paint_it') \\gset x_
select public.slower_than_average('paint_it', 'hard', 1000) \\gset x_
select pg_temp.ok((select public.push_still_lost(pg_temp.kid(6), 'paint_it', pg_temp.map('2026-12-25', 3)::text)) and not (select public.push_still_lost(pg_temp.kid(7), 'paint_it', pg_temp.map('2026-12-25', 3)::text)), 'push: who lost a map');
select public.push_plan(now()) \\gset x_`);

// ── leaving the site ──
say(`set local safeupdate.enabled = 0; -- run by the operator in psql, where safeupdate is not loaded
select public.delete_account_data(pg_temp.kid(7)) \\gset x_
select pg_temp.ok((select holder is null and holder_score is null and holder_run is null from public.paint_maps where id = pg_temp.map('2026-12-25', 3)) and not exists (select 1 from public.paint_runs where user_id = pg_temp.kid(7))
  and not exists (select 1 from public.paint_day_awards where user_id = pg_temp.kid(7)) and (select user_id is null and rival = pg_temp.kid(6) from public.paint_events where kind = 'steal' and map_id = pg_temp.map('2026-12-25', 3)),
  'a deleted account leaves no holder, run, award or name behind');`);
say('rollback;\n\\echo all ok');
console.log(out.join('\n'));
