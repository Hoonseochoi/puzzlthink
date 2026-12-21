// 퍼즐 스너그 board pool. Boards are secret until dealt: write them OUTSIDE this repository (reports/puzzle-snug/).
//   node scripts/puzzle-snug/pool.ts gen <out.jsonl> [n=9] [count=100] [seconds=0] [shape=key]
//       random boards of an n×n grid; each line {n, shape, board, pieces, answer, loose, nodes}. Run several at once.
//   node scripts/puzzle-snug/pool.ts sql <out.sql> <in.jsonl>…
//       INSERTs for public.snug_boards (duplicates dropped, also against turned copies), with level and purpose:
//       9×9 'map' (챌린지: normal 8–10 loose pieces, hole = 블랙홀 11+) and 9×9 / 7×7 / 6×6 / 5×5 'practice'.
//   node scripts/puzzle-snug/pool.ts check <in.jsonl>…   proves every board again (one solution, replay of the answer).
// How a board is made: an outline of the grid (scripts/puzzle-snug/outlines.ts), turned by a random symmetry, maybe a
// hole or two more; a random tiling of it with distinct pieces; then pieces of that tiling are fixed on the board one
// by one until the exact cover of the rest has ONE solution (dancing links, limit 2), and every fixed piece that is not
// needed for that is taken back off. Seeds come from crypto and are not written anywhere.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { randomInt } from 'node:crypto';
import { LETTERS, cellsOf, distinctOrients, orientBoard, placeCells, replay, pieceIndex, type Letter, type Step } from '../../src/lib/snug.ts';
import { OUTLINES, type Outline } from './outlines.ts';
import { countSolutions } from './solver.ts';

export type Made = { n: number; shape: string; board: string; pieces: string; answer: string; loose: number; nodes: number };

function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const shuffle = <T,>(a: T[], rand: () => number) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const SIZE = (p: Letter) => cellsOf(p, 0).length;
const WEIGHT: Record<number, number> = { 1: 0.25, 2: 0.45, 3: 0.8, 4: 1.5, 5: 3 };

/** The outline's cells after symmetry `sym`, with up to `holes` extra holes punched at random inner cells. */
function region(o: Outline, sym: number, holes: number, rand: () => number): boolean[] {
  const src = orientBoard(o.rows.join(''), sym);
  const cells = src.split('').map((ch) => ch === 'X');
  const n = o.n;
  for (let h = 0; h < holes; h++) {
    const inner = cells.map((on, i) => ({ on, i })).filter(({ on, i }) => {
      if (!on) return false;
      const r = Math.floor(i / n), c = i % n;
      return [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dr, dc]) => { const rr = r + dr, cc = c + dc; return rr >= 0 && cc >= 0 && rr < n && cc < n && cells[rr * n + cc]; });
    });
    if (!inner.length) break;
    cells[inner[Math.floor(rand() * inner.length)].i] = false;
  }
  return cells;
}

/** Sizes a set of unused pieces can sum to exactly (bounded subset sum). */
function reachable(counts: number[], max: number): Uint8Array {
  const ok = new Uint8Array(max + 1); ok[0] = 1;
  for (let s = 1; s <= 5; s++) for (let k = 0; k < counts[s]; k++) for (let v = max; v >= s; v--) if (ok[v - s]) ok[v] = 1;
  return ok;
}

/** A random tiling of the region with distinct pieces: piece → cells. */
function tiling(cells: boolean[], n: number, rand: () => number, budget = 40_000): Map<Letter, number[]> | null {
  const N = n * n;
  const grid = new Int8Array(N).map((_, i) => (cells[i] ? -1 : -2));
  const used = new Set<Letter>();
  const out = new Map<Letter, number[]>();
  let nodes = 0;
  const okComponents = () => {
    const counts = [0, 0, 0, 0, 0, 0];
    for (const p of LETTERS) if (!used.has(p)) counts[SIZE(p)]++;
    const seen = new Uint8Array(N);
    const sizes: number[] = [];
    for (let i = 0; i < N; i++) {
      if (grid[i] !== -1 || seen[i]) continue;
      let sz = 0; const st = [i]; seen[i] = 1;
      while (st.length) {
        const j = st.pop()!; sz++;
        const r = Math.floor(j / n), c = j % n;
        for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const rr = r + dr, cc = c + dc; if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
          const k = rr * n + cc; if (grid[k] === -1 && !seen[k]) { seen[k] = 1; st.push(k); }
        }
      }
      sizes.push(sz);
    }
    const total = sizes.reduce((a, b) => a + b, 0);
    const ok = reachable(counts, total);
    return ok[total] === 1 && sizes.every((s) => ok[s] === 1);
  };
  const rec = (): boolean => {
    if (++nodes > budget) return false;
    let t = -1;
    for (let i = 0; i < N; i++) if (grid[i] === -1) { t = i; break; }
    if (t < 0) return true;
    const tr = Math.floor(t / n), tc = t % n;
    const order = LETTERS.filter((p) => !used.has(p)).map((p) => ({ p, k: Math.pow(rand(), 1 / WEIGHT[SIZE(p)]) })).sort((a, b) => b.k - a.k).map((x) => x.p);
    for (const p of order) {
      for (const o of shuffle(distinctOrients(p), rand)) {
        const shape = cellsOf(p, o);
        const [fr, fc] = shape[0];
        const pc = placeCells(n, p, o, tr - fr, tc - fc);
        if (!pc || pc.some((i) => grid[i] !== -1)) continue;
        const pi = pieceIndex(p);
        for (const i of pc) grid[i] = pi;
        used.add(p); out.set(p, pc);
        if (okComponents() && rec()) return true;
        for (const i of pc) grid[i] = -1;
        used.delete(p); out.delete(p);
        if (nodes > budget) return false;
      }
    }
    return false;
  };
  return rec() ? out : null;
}

const boardWith = (cells: boolean[], tiles: Map<Letter, number[]>, fixed: Set<Letter>) => {
  const b = cells.map((on) => (on ? '.' : '#'));
  for (const p of fixed) for (const i of tiles.get(p)!) b[i] = p;
  return b.join('');
};

/** One board from outline o, or null (no tiling, or no unique fill with enough loose pieces in reach). */
export function makeBoard(o: Outline, rand: () => number, nodeCap = 20_000_000): Made | null {
  const holes = o.n === 9 ? (rand() < 0.35 ? 1 + Math.floor(rand() * 2) : 0) : rand() < 0.25 ? 1 : 0;
  const cells = region(o, Math.floor(rand() * 8), holes, rand);
  const area = cells.filter(Boolean).length;
  if (area > 89 || area < 6) return null;
  const tiles = tiling(cells, o.n, rand);
  if (!tiles) return null;
  const all = [...tiles.keys()];
  const fixed = new Set<Letter>();
  for (let guard = 0; guard < 30; guard++) {
    const loose = all.filter((p) => !fixed.has(p));
    const r = countSolutions(boardWith(cells, tiles, fixed), loose, 2, nodeCap);
    if (r.aborted) return null;
    if (r.count === 1) break;
    const other = r.solutions.find((s) => loose.some((p) => s.get(p)!.join() !== tiles.get(p)!.join()))!;
    const diff = loose.filter((p) => other.get(p)!.join() !== tiles.get(p)!.join());
    fixed.add(diff[Math.floor(rand() * diff.length)]);
  }
  // take back every fixed piece the single solution does not need
  for (const p of shuffle([...fixed], rand)) {
    fixed.delete(p);
    const r = countSolutions(boardWith(cells, tiles, fixed), all.filter((q) => !fixed.has(q)), 2, nodeCap);
    if (r.aborted || r.count !== 1) fixed.add(p);
  }
  const board = boardWith(cells, tiles, fixed);
  const loose = all.filter((p) => !fixed.has(p)).sort();
  const fin = countSolutions(board, loose, 2, nodeCap * 2);
  if (fin.aborted || fin.count !== 1) return null;
  const answer = cells.map((on) => (on ? '?' : '#'));
  for (const [p, cs] of tiles) for (const i of cs) answer[i] = p;
  return { n: o.n, shape: o.key, board, pieces: loose.join(''), answer: answer.join(''), loose: loose.length, nodes: fin.nodes };
}

/** The steps that place the answer's loose pieces (as a player would, 900 ms apart), for the replay check. */
export function answerSteps(m: { n: number; board: string; pieces: string; answer: string }): Step[] {
  const steps: Step[] = [];
  m.pieces.split('').forEach((p, k) => {
    const cells: number[] = [];
    for (let i = 0; i < m.answer.length; i++) if (m.answer[i] === p) cells.push(i);
    const L = p as Letter;
    for (let o = 0; o < 8; o++) {
      const sh = cellsOf(L, o);
      const r0 = Math.floor(cells[0] / m.n) - sh[0][0], c0 = cells[0] % m.n - sh[0][1];
      const pc = placeCells(m.n, L, o, r0, c0);
      if (pc && pc.slice().sort((a, b) => a - b).join() === cells.join()) { steps.push([1, pieceIndex(L), r0 * m.n + c0, o, 900 * (k + 1)]); return; }
    }
    throw new Error(`no orientation for ${p} in ${m.answer}`);
  });
  return steps;
}

export function check(m: Made) {
  const r = countSolutions(m.board, m.pieces.split('') as Letter[], 2, 200_000_000);
  if (r.aborted || r.count !== 1) throw new Error(`not unique: ${m.board} ${m.pieces} (${r.count})`);
  const rep = replay(m.board, m.pieces, answerSteps(m));
  if (!rep || !rep.solved) throw new Error(`replay failed: ${m.board}`);
  for (let i = 0; i < m.board.length; i++) {
    const b = m.board[i], a = m.answer[i];
    if ((b === '#') !== (a === '#') || (b !== '.' && b !== '#' && b !== a)) throw new Error(`answer does not match board at ${i}`);
  }
}

/** The same board under any of the 8 symmetries gets the same key. */
export const canonKey = (m: { board: string; pieces: string }) => [0, 1, 2, 3, 4, 5, 6, 7].map((s) => orientBoard(m.board, s)).sort()[0] + '|' + m.pieces;

export type Level = 'intro' | 'easy' | 'normal' | 'hard' | 'hole';
/** Where a board goes: 9×9 with 8–10 loose pieces → challenge normal; 11+ → 블랙홀 (hidden stage); 6–7 → practice
 *  hard; smaller grids → practice intro (5), easy (6), normal (7). null = not used. */
export function classify(m: Made): { purpose: 'map' | 'practice'; level: Level } | null {
  if (m.n === 9) {
    if (m.loose >= 11) return { purpose: 'map', level: 'hole' };
    if (m.loose >= 8) return { purpose: 'map', level: 'normal' };
    if (m.loose >= 5) return { purpose: 'practice', level: 'hard' };
    return null;
  }
  if (m.n === 7) return m.loose >= 4 ? { purpose: 'practice', level: 'normal' } : null;
  if (m.n === 6) return m.loose >= 3 ? { purpose: 'practice', level: 'easy' } : null;
  if (m.n === 5) return m.loose >= 2 ? { purpose: 'practice', level: 'intro' } : null;
  return null;
}

const outside = (f: string | undefined) => !!f && !f.includes('/worktrees/') && !/^(src|scripts|supabase|public)\//.test(f);
const kv = (args: string[]) => Object.fromEntries(args.filter((a) => a.includes('=')).map((a) => a.split('=') as [string, string]));

if (import.meta.url === `file://${process.argv[1]}`) {
  const [cmd, file, ...rest] = process.argv.slice(2);
  if (cmd === 'gen') {
    if (!outside(file)) throw new Error('write the pool outside the repository (reports/puzzle-snug/)');
    const a = kv(rest);
    const n = Number(a.n ?? 9), count = Number(a.count ?? 100), seconds = Number(a.seconds ?? 0);
    const outlines = OUTLINES.filter((o) => o.n === n && (!a.shape || o.key === a.shape));
    const t0 = Date.now();
    let made = 0, tries = 0;
    while (made < count && (!seconds || Date.now() - t0 < seconds * 1000)) {
      tries++;
      const rand = rng(randomInt(2 ** 31));
      const o = outlines[Math.floor(rand() * outlines.length)];
      const m = makeBoard(o, rand);
      if (!m || !classify(m)) continue;
      appendFileSync(file, JSON.stringify(m) + '\n');
      made++;
      if (made % 10 === 0) console.log(`${made}/${count} boards (${tries} tries, ${Math.round((Date.now() - t0) / 1000)} s)`);
    }
    console.log(`done: ${made} boards, ${tries} tries, ${Math.round((Date.now() - t0) / 1000)} s`);
  } else if (cmd === 'check') {
    let k = 0;
    for (const f of [file, ...rest]) for (const line of readFileSync(f, 'utf8').split('\n').filter(Boolean)) { check(JSON.parse(line)); k++; }
    console.log(`ok: ${k} boards`);
  } else if (cmd === 'sql') {
    if (!outside(file)) throw new Error('write the SQL outside the repository');
    const seen = new Set<string>();
    const rows: string[] = [];
    const tally: Record<string, number> = {};
    for (const f of rest) for (const line of readFileSync(f, 'utf8').split('\n').filter(Boolean)) {
      const m = JSON.parse(line) as Made;
      const cl = classify(m); if (!cl) continue;
      const key = canonKey(m); if (seen.has(key)) continue;
      seen.add(key);
      check(m);
      const k = `${cl.purpose}/${m.n}/${cl.level}`; tally[k] = (tally[k] ?? 0) + 1;
      rows.push(`(${m.n}, '${m.shape}', '${cl.level}', '${cl.purpose}', '${m.board}', '${m.pieces}', '${m.answer}', ${m.loose}, ${m.nodes})`);
    }
    const chunks: string[] = [];
    for (let i = 0; i < rows.length; i += 500) chunks.push(`insert into public.snug_boards (n, shape, level, purpose, board, pieces, answer, loose, nodes) values\n${rows.slice(i, i + 500).join(',\n')}\non conflict (board, pieces) do nothing;`);
    writeFileSync(file, `-- 퍼즐 스너그 pool (private: never commit). ${new Date().toISOString()}\n-- ${JSON.stringify(tally)}\nbegin;\n${chunks.join('\n')}\ncommit;\n`);
    console.log(tally);
  } else {
    console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(0, 12).join('\n'));
  }
}
