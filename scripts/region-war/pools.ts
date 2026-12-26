// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- run by node itself, whose imports carry .ts
// @ts-nocheck
// 지역대전 board pool (public.rw_boards): 라이트업 · 노노그램 · 컬러 잇기 · 육각 슬리더링크 · 퍼즐 스너그.
// The boards and answers are secret: write them OUTSIDE this repository (reports/pt-region-war/…).
//   node scripts/region-war/pools.ts gen <out.jsonl> <game> <normal|hard> <count> [seconds]   several at once is fine
//   node scripts/region-war/pools.ts check <in.jsonl>…       every board again: one solution, the answer solves it
//   node scripts/region-war/pools.ts sql <out.sql> <in.jsonl>…   checks, drops duplicates, writes the INSERTs
// Sizes come from scripts/region-war/layout.ts (SIZE). Boards are made by the games' own generators (컬러 잇기 above 7×7:
// colorlink-big.ts) from seeds of node:crypto that are not written anywhere. What the browser will get is `puzzle` only.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { randomInt } from 'node:crypto';
import * as lightup from '../../src/lib/lightup.ts';
import * as nonogram from '../../src/lib/nonogram.ts';
import * as colorlink from '../../src/lib/colorlink.ts';
import * as hexslither from '../../src/lib/hexslither.ts';
import { answers, makeBig } from './colorlink-big.ts';
import { makeBoard, check as checkSnug, canonKey, type Made } from '../puzzle-snug/pool.ts';
import { OUTLINES, type Outline } from '../puzzle-snug/outlines.ts';
import { SIZE, type Game } from './layout.ts';

type PoolGame = Extract<Game, 'lightup' | 'nonogram' | 'colorlink' | 'hexslither' | 'snug'>;
type Row = { game: PoolGame; n: number; tier: 'normal' | 'hard'; puzzle: Record<string, unknown>; answer: string };

const bits = (a: ArrayLike<number>) => Array.from(a, (v) => (v === 1 ? '1' : '0')).join('');
const seed = () => randomInt(1, 2 ** 31 - 1);
function rng(s: number) {
  let a = s >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// 스너그 10×10 outlines (its own pool stops at 9×9): at most 89 cells, what the 21 pieces cover.
const ten = (key: string, rows: string[]): Outline => ({ key, n: 10, rows }) as Outline;
const TEN: Outline[] = [
  ten('ten-round', ['##XXXXXX##', '#XXXXXXXX#', 'XXXXXXXXXX', 'XXXXXXXXXX', 'XXXXXXXXXX', 'XXXXXXXXXX', 'XXXXXXXXXX', 'XXXXXXXXXX', '#XXXXXXXX#', '##XXXXXX##']),
  ten('ten-ring', ['#XXXXXXXX#', 'XXXXXXXXXX', 'XXXXXXXXXX', 'XXXXXXXXXX', 'XXXX##XXXX', 'XXXX##XXXX', 'XXXXXXXXXX', 'XXXXXXXXXX', 'XXXXXXXXXX', '##XXXXXX##']),
  ten('ten-notch', ['XXXX##XXXX', 'XXXX##XXXX', 'XXXXXXXXXX', 'XXXXXXXXXX', '#XXXXXXXX#', '#XXXXXXXX#', 'XXXXXXXXXX', 'XXXXXXXXXX', 'XXXX##XXXX', 'XXXX##XXXX']),
  ten('ten-step', ['###XXXXXXX', '##XXXXXXXX', '#XXXXXXXXX', 'XXXXXXXXXX', 'XXXXXXXXXX', 'XXXXXXXXXX', 'XXXXXXXXXX', 'XXXXXXXXX#', 'XXXXXXXX##', 'XXXXXXX###']),
];
// how many pieces are left to the player: 9×9 as the 블랙홀 boards of 퍼즐 스너그, 10×10 more
const LOOSE = { normal: 11, hard: 13 } as const;

function make(game: PoolGame, tier: 'normal' | 'hard'): Row | null {
  const n = SIZE[game][tier === 'hard' ? 1 : 0];
  if (game === 'lightup') { const { cells, answer } = lightup.generate(n, seed()); return { game, n, tier, puzzle: { cells }, answer: bits(answer) }; }
  if (game === 'nonogram') { const { clues, grid } = nonogram.generate(n, seed()); return { game, n, tier, puzzle: { clues }, answer: bits(grid) }; }
  if (game === 'hexslither') { const { clues, answer } = hexslither.generate(n, seed()); return { game, n, tier, puzzle: { clues }, answer: bits(answer) }; }
  if (game === 'colorlink') { const m = makeBig(n, n === 10 ? 11 : 14, n === 10 ? 17 : 22, rng(seed())); return m && { game, n, tier, puzzle: { ends: m.ends }, answer: bits(m.answer) }; }
  const list = n === 10 ? TEN : OUTLINES.filter((o) => o.n === n), rand = rng(seed());
  const m = makeBoard(list[Math.floor(rand() * list.length)], rand, 3_000_000);
  return m && m.loose >= LOOSE[tier] ? { game, n, tier, puzzle: { board: m.board, pieces: m.pieces }, answer: m.answer } : null;
}

/** Throws unless the board has exactly one solution, the stored answer, by the game's own rules. */
export function prove(row: Row) {
  const { game, n, answer } = row, marks = [...answer].map(Number), fail = (why: string) => { throw new Error(`${game} ${n}: ${why}`); };
  if (game === 'lightup') {
    const cells = row.puzzle.cells as number[];
    if (cells.length !== n * n || !lightup.isSolved({ size: n, cells }, marks)) fail('answer');
    const c = lightup.countSolutions(n, cells, 2, 5_000_000);
    if (c.count !== 1) fail(`solutions ${c.count}`);
  } else if (game === 'nonogram') {
    const clues = row.puzzle.clues as nonogram.Clues;
    if (!nonogram.isSolved({ id: 0, size: n, clues }, marks)) fail('answer');
    // every cell follows from the lines: no other solution
    const s = nonogram.solveByLines(n, clues);
    if (!s || bits(s) !== answer || !cellsKnown(s)) fail('not solved by lines');
  } else if (game === 'hexslither') {
    const clues = row.puzzle.clues as number[];
    if (!hexslither.isSolved({ size: n, clues }, marks)) fail('answer');
    if (!hexslither.solveSteps({ size: n, clues }).solved) { const c = hexslither.countSolutions({ size: n, clues }, 2, 5_000_000) as unknown as { count: number }; if (c.count !== 1) fail(`solutions ${c.count}`); }
  } else if (game === 'colorlink') {
    const ends = row.puzzle.ends as number[];
    if (!colorlink.isSolved({ size: n, ends }, marks)) fail('answer');
    const a = answers(n, ends, 400_000);
    if (!a || a.length !== 1 || bits(a[0]) !== answer) fail(`solutions ${a?.length}`);
  } else {
    const { board, pieces } = row.puzzle as { board: string; pieces: string };
    checkSnug({ n, shape: '', board, pieces, answer, loose: pieces.length, nodes: 0 } as Made);
  }
}
const cellsKnown = (s: ArrayLike<number>) => Array.prototype.every.call(s, (v: number) => v === 0 || v === 1);

const outside = (f: string | undefined) => !!f && !f.includes('/worktrees/') && !/^(src|scripts|supabase|public)\//.test(f);
const lines = (files: string[]) => files.flatMap((f) => readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as Row));

if (process.argv[1]?.endsWith('region-war/pools.ts')) {
  const [cmd, file, ...rest] = process.argv.slice(2);
  if (!outside(file)) throw new Error('keep the pool outside the repository');
  if (cmd === 'gen') {
    const [game, tier, count, seconds] = rest as [PoolGame, 'normal' | 'hard', string, string?];
    const t0 = Date.now();
    let made = 0, tries = 0;
    while (made < Number(count) && Date.now() - t0 < Number(seconds ?? 600) * 1000) {
      tries++;
      const row = make(game, tier);
      if (row) { appendFileSync(file, JSON.stringify(row) + '\n'); made++; }
    }
    console.log(`${game} ${tier}: ${made} boards, ${tries} tries, ${Math.round((Date.now() - t0) / 1000)} s`);
  } else if (cmd === 'check') {
    const all = lines([file, ...rest]);
    all.forEach(prove);
    console.log(`ok: ${all.length} boards, one solution each`);
  } else if (cmd === 'sql') {
    const seen = new Set<string>(), out: string[] = [], tally: Record<string, number> = {};
    for (const r of lines(rest)) {
      const key = r.game + (r.game === 'snug' ? canonKey(r.puzzle as { board: string; pieces: string }) : JSON.stringify(r.puzzle));
      if (seen.has(key)) continue;
      seen.add(key); prove(r);
      const k = `${r.game} ${r.n} ${r.tier}`; tally[k] = (tally[k] ?? 0) + 1;
      out.push(`('${r.game}', ${r.n}, '${r.tier}', '${JSON.stringify(r.puzzle)}', '${r.answer}')`);
    }
    const chunks: string[] = [];
    for (let i = 0; i < out.length; i += 200) chunks.push(`insert into public.rw_boards (game, n, tier, puzzle, answer) values\n${out.slice(i, i + 200).join(',\n')}\non conflict do nothing;`);
    writeFileSync(file, `-- 지역대전 board pool (private: never commit)\n-- ${JSON.stringify(tally)}\nbegin;\n${chunks.join('\n')}\ncommit;\n`);
    console.log(tally);
  } else console.error('gen | check | sql');
}
