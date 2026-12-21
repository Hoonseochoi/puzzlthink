// 오늘의 주차장 boards.
//   Lot pool (새로운 맵, secret until dealt): boards as JSON lines, written to a file OUTSIDE this repository (seeds come
//   from crypto and are not written anywhere). Each random lot gives one board, to the level that is furthest from its
//   count (hell first), so the scarce hell boards come as fast as the lots allow. Run several at once for speed, then
//   merge:
//     node scripts/parking/pool.ts gen <out.jsonl> [hard=1000] [hell=110] [hellmin=26]
//       hellmin raises the fewest moves a hell board needs (hellmin=30: only boards the hidden stages deal since 12/22).
//     node scripts/parking/pool.ts sql <out.sql> <in.jsonl>…      (INSERTs for public.parking_boards, duplicates dropped;
//                                                                 only hard and hell rows: the challenge has no others)
//   What is left on the server: scripts/parking/status.sh. Since 12/22 the server deals by fewest moves, not by level:
//   27 boards of 20–29 and 3 of 30+ (「히든 스테이지 : 헬모드」) a day; boards under 20 are not dealt as lots.
//   Practice boards (shipped with the page, src/lib/parkingPractice.json; not secret):
//     node scripts/parking/pool.ts practice [easy=60] [normal=60] [hard=60]
//   Distribution of fewest moves over random lots (the deepest board of each, for the report):
//     node scripts/parking/pool.ts stats [seconds=60]
// Every board's fewest moves comes from a breadth-first search over every state its lot can reach
// (src/lib/parking.ts explore), and is checked again with solve() and replay() before it is written.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { randomInt } from 'node:crypto';
import { buildFrom, explore, generate, levelOf, pickFrom, replay, rng, solve, LEVELS, LEVEL_MOVES, POOL_LEVELS, type Level, type PoolLevel, type Step } from '../../src/lib/parking.ts';

const PRACTICE = new URL('../../src/lib/parkingPractice.json', import.meta.url);
const [cmd, ...rest] = process.argv.slice(2);
const kv = (args: string[]) => Object.fromEntries(args.filter((a) => a.includes('=')).map((a) => { const [k, v] = a.split('='); return [k, Number(v)]; }));
const outside = (f: string | undefined) => !!f && !/\/(src|scripts|supabase|public)\//.test(f) && !f.includes('/worktrees/') && !f.startsWith('src/');

/** Solves again and replays the solution the way the server does; throws if anything disagrees. */
function check(board: string, min: number) {
  const s = solve(board, 2_000_000);
  if (!s || s.moves.length !== min) throw new Error(`solve disagrees on ${board}: ${s?.moves.length} vs ${min}`);
  let b = board;
  const steps: Step[] = s.moves.map((m, i) => { const st: Step = [b.indexOf(m.id), m.d, (i + 1) * 400]; b = replay(b, [st])!.board; return st; });
  const r = replay(board, steps);
  if (!r || r.moves !== min || b.slice(16, 18) !== 'aa') throw new Error(`replay disagrees on ${board}`);
}

function practiceBoards(): Set<string> {
  try { return new Set(Object.values(JSON.parse(readFileSync(PRACTICE, 'utf8')) as Record<string, { board: string }[]>).flat().map((p) => p.board)); }
  catch { return new Set(); }
}

if (cmd === 'gen') {
  const out = rest[0];
  if (!outside(out)) { console.error('usage: node scripts/parking/pool.ts gen <file outside the repository> [hard=…] [hell=…] [easy=0] [normal=0]'); process.exit(1); }
  const { hellmin, ...counts } = kv(rest);
  const want = { easy: 0, normal: 0, hard: 1000, hell: 110, ...counts } as Record<PoolLevel, number>;
  const range = (level: PoolLevel): [number, number] => level === 'hell' && hellmin ? [Math.max(hellmin, LEVEL_MOVES.hell[0]), LEVEL_MOVES.hell[1]] : LEVEL_MOVES[level];
  const have: Record<PoolLevel, number> = { easy: 0, normal: 0, hard: 0, hell: 0 };
  const avoid = practiceBoards();
  const t0 = Date.now();
  let lots = 0;
  while (POOL_LEVELS.some((l) => have[l] < want[l])) {
    const rand = rng(randomInt(2 ** 31));
    const e = explore(rand);
    lots++;
    if (!e) continue;
    for (const level of ['hell', 'hard', 'normal', 'easy'] as PoolLevel[]) {
      if (have[level] >= want[level]) continue;
      const b = pickFrom(e, rand, ...range(level));
      if (!b) continue;
      if (avoid.has(b.board)) break;
      check(b.board, b.min);
      avoid.add(b.board);
      have[level]++;
      appendFileSync(out, JSON.stringify({ board: b.board, min: b.min, level }) + '\n');
      break;
    }
    if (lots % 500 === 0) console.error(`${((Date.now() - t0) / 1000).toFixed(0)} s, ${lots} lots:`, JSON.stringify(have));
  }
  console.error('done', JSON.stringify(have));
} else if (cmd === 'sql') {
  const [out, ...ins] = rest;
  if (!outside(out) || !ins.length) { console.error('usage: node scripts/parking/pool.ts sql <out.sql outside the repository> <in.jsonl>…'); process.exit(1); }
  const avoid = practiceBoards();
  const rows = new Map<string, { board: string; min: number; level: PoolLevel }>();
  for (const f of ins) for (const line of readFileSync(f, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const r = JSON.parse(line);
    if (r.level === 'special') r.level = 'hell';            // files from before the rename
    if (r.level !== 'hard' && r.level !== 'hell') continue;  // the challenge deals only these
    if (avoid.has(r.board) || rows.has(r.board)) continue;
    if (levelOf(r.min) !== r.level) throw new Error(`level of ${r.board}: ${r.min} is not ${r.level}`);
    rows.set(r.board, r);
  }
  const count: Record<string, number> = {};
  for (const r of rows.values()) count[r.level] = (count[r.level] ?? 0) + 1;
  const sql = ['-- 오늘의 주차장 lot pool (secret: do not commit). Load into supabase-db; boards already there are kept.', 'begin;',
    ...[...rows.values()].map((r) => `insert into public.parking_boards (board, min_moves, level) values ('${r.board}', ${r.min}, '${r.level}') on conflict (board) do nothing;`),
    'commit;', ''].join('\n');
  writeFileSync(out, sql);
  console.error(`wrote ${rows.size} boards to ${out}`, JSON.stringify(count));
} else if (cmd === 'practice') {
  const want = { easy: 60, normal: 60, hard: 60, ...kv(rest) } as Record<Level, number>;
  let s = 20271228;
  const avoid = new Set<string>();
  const out: Record<string, { board: string; min: number }[]> = {};
  for (const level of LEVELS) {
    const list: { board: string; min: number }[] = [];
    while (list.length < want[level]) {
      const b = generate(level, s++);
      if (!b || avoid.has(b.board)) continue;
      check(b.board, b.min);
      avoid.add(b.board);
      list.push({ board: b.board, min: b.min });
    }
    out[level] = list.sort((a, b) => a.min - b.min);
  }
  writeFileSync(PRACTICE, JSON.stringify(out) + '\n');
  console.error('wrote', PRACTICE.pathname);
} else if (cmd === 'stats') {
  const { seconds = 60 } = kv(rest);
  const rand = rng(7);
  const hist: Record<number, number> = {};
  let tries = 0, ok = 0;
  const t0 = Date.now();
  while (Date.now() - t0 < seconds * 1000) {
    tries++;
    const b = buildFrom(rand, 1, 99, 120_000, true);
    if (!b) continue;
    ok++; hist[b.min] = (hist[b.min] ?? 0) + 1;
  }
  const byLevel: Record<string, number> = {};
  for (const [k, v] of Object.entries(hist)) byLevel[levelOf(Number(k))] = (byLevel[levelOf(Number(k))] ?? 0) + v;
  console.log(JSON.stringify({ seconds, tries, solvable: ok, hist, byLevel }));
} else {
  console.error('usage: node scripts/parking/pool.ts gen|sql|practice|stats …');
  process.exit(1);
}
