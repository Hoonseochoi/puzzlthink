// 주차장 뺏기 boards.
//   Daily pool (오늘의 주차장): INSERTs for public.parking_boards, written to a file OUTSIDE this repository (a lot is
//   secret until its day comes; seeds come from crypto and are not written anywhere).
//     node scripts/parking/pool.ts daily <out.sql> [hard=270] [expert=110]
//   Practice boards (shipped with the page, src/lib/parkingPractice.json; not secret):
//     node scripts/parking/pool.ts practice [easy=60] [normal=60] [hard=60] [expert=30]
//   Distribution of fewest moves over random lots (for the report):
//     node scripts/parking/pool.ts stats [seconds=60]
// Every board's fewest moves comes from a breadth-first search over every state its lot can reach
// (src/lib/parking.ts buildFrom), and is checked again with solve() and replay() before it is written.
import { readFileSync, writeFileSync } from 'node:fs';
import { randomInt } from 'node:crypto';
import { buildFrom, generate, levelOf, replay, rng, solve, LEVELS, type Level, type Step } from '../../src/lib/parking.ts';

const PRACTICE = new URL('../../src/lib/parkingPractice.json', import.meta.url);
const [cmd, ...rest] = process.argv.slice(2);
const kv = (args: string[]) => Object.fromEntries(args.filter((a) => a.includes('=')).map((a) => { const [k, v] = a.split('='); return [k, Number(v)]; }));

/** Solves again and replays the solution the way the server does; throws if anything disagrees. */
function check(board: string, min: number) {
  const s = solve(board);
  if (!s || s.moves.length !== min) throw new Error(`solve disagrees on ${board}: ${s?.moves.length} vs ${min}`);
  let b = board;
  const steps: Step[] = s.moves.map((m, i) => { const st: Step = [b.indexOf(m.id), m.d, (i + 1) * 400]; b = replay(b, [st])!.board; return st; });
  const r = replay(board, steps);
  if (!r || r.moves !== min || b.slice(16, 18) !== 'aa') throw new Error(`replay disagrees on ${board}`);
}

function many(level: Level, count: number, seed: () => number, avoid: Set<string>) {
  const out: { board: string; min: number }[] = [];
  const t0 = Date.now();
  while (out.length < count) {
    const b = generate(level, seed());
    if (!b || avoid.has(b.board)) continue;
    check(b.board, b.min);
    avoid.add(b.board);
    out.push({ board: b.board, min: b.min });
    if (out.length % 10 === 0) console.error(`${level}: ${out.length}/${count} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
  }
  return out;
}

if (cmd === 'daily') {
  const out = rest[0];
  if (!out || /\/(src|scripts|supabase|public)\//.test(out) || out.includes('/worktrees/')) {
    console.error('usage: node scripts/parking/pool.ts daily <file outside the repository> [hard=270] [expert=110]');
    process.exit(1);
  }
  const { hard = 270, expert = 110 } = kv(rest);
  let practice: Record<string, { board: string }[]> = {};
  try { practice = JSON.parse(readFileSync(PRACTICE, 'utf8')); } catch { /* none yet */ }
  const avoid = new Set(Object.values(practice).flat().map((p) => p.board));
  const rows = [...many('hard', hard, () => randomInt(2 ** 31), avoid).map((r) => ({ ...r, level: 'hard' })),
                ...many('expert', expert, () => randomInt(2 ** 31), avoid).map((r) => ({ ...r, level: 'expert' }))];
  const sql = ['-- 주차장 뺏기 daily pool (secret: do not commit). Load into supabase-db; existing boards are kept.', 'begin;',
    ...rows.map((r) => `insert into public.parking_boards (board, min_moves, level) values ('${r.board}', ${r.min}, '${r.level}') on conflict (board) do nothing;`),
    'commit;', ''].join('\n');
  writeFileSync(out, sql);
  console.error(`wrote ${rows.length} boards to ${out}`);
} else if (cmd === 'practice') {
  const want = { easy: 60, normal: 60, hard: 60, expert: 30, ...kv(rest) } as Record<Level, number>;
  let s = 20271228;
  const avoid = new Set<string>();
  const out: Record<string, { board: string; min: number }[]> = {};
  for (const level of LEVELS) out[level] = many(level, want[level], () => s++, avoid).sort((a, b) => a.min - b.min);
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
    const b = buildFrom(rand, 1, 99);
    if (!b) continue;
    ok++; hist[b.min] = (hist[b.min] ?? 0) + 1;
  }
  const byLevel: Record<string, number> = {};
  for (const [k, v] of Object.entries(hist)) byLevel[levelOf(Number(k))] = (byLevel[levelOf(Number(k))] ?? 0) + v;
  console.log(JSON.stringify({ seconds, tries, solvable: ok, hist, byLevel }));
} else {
  console.error('usage: node scripts/parking/pool.ts daily|practice|stats …');
  process.exit(1);
}
