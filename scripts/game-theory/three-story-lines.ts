// 퍼즐의 게임이론 「3층 오목의 선」 (three-story-omok-lines): the lines of our 3층 오목 board next to other
// k-in-a-row games, the Erdős–Selfridge sum for each, and same-level AI self-play on the game's own engine.
//
//   npx tsx scripts/game-theory/three-story-lines.ts               # JSON on stdout (tsx: the engine imports without extensions)
//   npx tsx scripts/game-theory/three-story-lines.ts --ts src/content/game-theory/data/three-story-lines.ts
//
// No player data.
// Part 1: winning sets of each board, counted from geometry: every run of k cells in a line ("window"). Square boards
//   use rows, columns and both diagonals; the 3층 오목 board (src/lib/threeStoryOmok.ts) its three axes; cubes all 13
//   directions. Erdős–Selfridge: in a Maker–Breaker game where Maker moves first, if Σ 2^(−|A|) over the winning sets is
//   below 1/2, Breaker can stop Maker from ever completing one. We print that sum for each board.
// Part 2: windows of five through each cell of the 3층 오목 board (centre vs. rim).
// Part 3: AI self-play (src/lib/threeStoryOmokAi.ts) at one level against itself, single rounds, the first seat
//   alternating; we count who won among decided rounds and how rounds ended.
import { CELLS, CENTER, LINES, N_CELLS, TRIANGLES, legalActions, newRound, play, turnOf, type TsoSeat } from '../../src/lib/threeStoryOmok';
import { chooseTsoAction, type TsoLevel } from '../../src/lib/threeStoryOmokAi';
import { argOf, wilson, writeData } from './db';

const TS_OUT = argOf('--ts');
const ROUNDS: Record<string, number> = { normal: Number(argOf('--normal') ?? 400), hard: Number(argOf('--hard') ?? 200) };
const r4 = (x: number) => Number(x.toFixed(4));

// ── Part 1 ──
function squareWindows(n: number, k: number) {
  let w = 0;
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) for (const [dr, dc] of dirs) {
    const er = r + dr * (k - 1), ec = c + dc * (k - 1);
    if (er >= 0 && er < n && ec >= 0 && ec < n) w++;
  }
  return w;
}
function cubeLines(n: number) { return ((n + 2) ** 3 - n ** 3) / 2; }
const tsoWindows = LINES.reduce((s, l) => s + Math.max(0, l.length - 4), 0);
const boards = [
  { id: 'ttt', cells: 9, k: 3, sets: squareWindows(3, 3) },
  { id: 'cube3', cells: 27, k: 3, sets: cubeLines(3) },
  { id: 'qubic', cells: 64, k: 4, sets: cubeLines(4) },
  { id: 'gomoku15', cells: 225, k: 5, sets: squareWindows(15, 5) },
  { id: 'tso', cells: N_CELLS, k: 5, sets: tsoWindows },
].map((b) => ({ ...b, es: r4(b.sets * 2 ** -b.k), perCell: r4((b.sets * b.k) / b.cells) }));

// ── Part 2 ──
const through = new Array<number>(N_CELLS).fill(0);
for (const line of LINES) for (let i = 0; i + 5 <= line.length; i++) for (const c of line.slice(i, i + 5)) through[c]++;
const ring = (i: number) => { const { q, r } = CELLS[i]; return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)); };
const byRing = Array.from({ length: 6 }, (_, k) => {
  const cells = through.map((t, i) => [t, i]).filter(([, i]) => ring(i) === k).map(([t]) => t);
  return { ring: k, cells: cells.length, min: Math.min(...cells), max: Math.max(...cells), mean: r4(cells.reduce((a, b) => a + b, 0) / cells.length) };
});
const lineLengths = Object.entries(LINES.reduce<Record<number, number>>((m, l) => { m[l.length] = (m[l.length] ?? 0) + 1; return m; }, {})).map(([len, count]) => ({ len: Number(len), count }));

// ── Part 3 ──
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 0x100000000; };
}
function selfPlay(level: TsoLevel, rounds: number) {
  let firstWins = 0, decided = 0, draws = 0;
  const ends: Record<string, number> = {};
  const plies: number[] = [];
  for (let i = 0; i < rounds; i++) {
    const first = (i % 2) as TsoSeat;
    const r = rng(20261217 + i);
    let g = newRound(first);
    while (!g.ending) g = play(g, chooseTsoAction(g, level, r) ?? legalActions(g, turnOf(g))[0])!;
    ends[g.ending] = (ends[g.ending] ?? 0) + 1;
    plies.push(g.ply);
    if (g.winner === null) draws++; else { decided++; if (g.winner === g.first) firstWins++; }
  }
  plies.sort((a, b) => a - b);
  return { level, rounds, decided, draws, firstWins, firstShare: r4(firstWins / decided), ci: wilson(firstWins, decided), ends, medianPly: plies[Math.floor(plies.length / 2)] };
}
const selfplay = (['normal', 'hard'] as TsoLevel[]).filter((l) => ROUNDS[l] > 0).map((l) => selfPlay(l, ROUNDS[l]));

const data = { boards, lineLengths, triangles: TRIANGLES.length, centre: through[CENTER], byRing, selfplay };
if (TS_OUT) writeData(TS_OUT, 'scripts/game-theory/three-story-lines.ts', 'TSO_GT', data, 'Geometry counts and AI self-play on src/lib/threeStoryOmok.ts; no player data.', 'npx tsx');
else console.log(JSON.stringify(data, null, 2));
