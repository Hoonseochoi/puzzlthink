// 지역대전 여덟 게임판: deals the eight games onto the 11×11 map, and checks a deal.
//
//   node scripts/region-war/layout.ts make <seed-file> <out-dir>   one deal: layout.json, layout.sql (rw_layouts row), layout.svg
//   node scripts/region-war/layout.ts check <layout.json>          proves the guarantees below on a deal
//
// The seed and every deal are private (reports/); this file has neither.
//
// The guarantees (`check` fails when one is broken):
//   1. every five cells in a row — across, down and both diagonals, the lines the +5 bonus is about — hold FIVE DIFFERENT
//      games. Five is the most five cells can hold.
//   2. 3개의 문 and 육각 슬리더링크 are exactly five each, on the junction: the cells the most five-lines run through, round the
//      crossing of the middle row and the middle column, where the four 5×5 blocks meet. No two of the ten touch.
//      The centre is a 육각 cell (the throne).
//   3. the six main games fill the rest at random, as evenly as 111 cells allow (18 or 19 each).
//   4. 3-point cells: 13 (121 cells / 9: one per 3×3 area), none of them a rare cell; no 3×3 area holds two, every 5×5 area
//      holds at least one, and each main game has 2 or 3.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

export const SIDE = 11, CELLS = SIDE * SIDE, THRONE = 60;
export const MAIN = ['slither', 'fog', 'lightup', 'nonogram', 'snug', 'colorlink'] as const;
export type Game = (typeof MAIN)[number] | 'td' | 'hexslither';
/** Size per game: the ordinary cell and the 3-point cell. (slither and fog are cells a side here; the map keeps dots = n + 1) */
export const SIZE: Record<Game, [number, number]> = { slither: [12, 13], fog: [10, 11], lightup: [16, 18], nonogram: [15, 20], snug: [9, 10], colorlink: [10, 11], td: [0, 0], hexslither: [7, 7] };
export type Cell = { idx: number; game: Game; n: number; score: number; hard: boolean };
const HARD = 13, RARE = 5;

const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]];
export const WINDOWS: number[][] = [];
for (let r = 0; r < SIDE; r++) for (let c = 0; c < SIDE; c++) for (const [dr, dc] of DIRS) {
  const w = [0, 1, 2, 3, 4].map((k) => [r + dr * k, c + dc * k]);
  if (w.every(([a, b]) => a >= 0 && b >= 0 && a < SIDE && b < SIDE)) WINDOWS.push(w.map(([a, b]) => a * SIDE + b));
}
/** How many five-lines run through each cell. */
export const CROSS = Array.from({ length: CELLS }, (_, i) => WINDOWS.filter((w) => w.includes(i)).length);
const NEAR = Array.from({ length: CELLS }, (_, i) => [...new Set(WINDOWS.filter((w) => w.includes(i)).flat())].filter((j) => j !== i));
const cheb = (a: number, b: number) => Math.max(Math.abs(Math.floor(a / SIDE) - Math.floor(b / SIDE)), Math.abs((a % SIDE) - (b % SIDE)));
const seam = (i: number) => Math.floor(i / SIDE) === 5 || i % SIDE === 5;

function rng(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h |= 0; h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const shuffle = <T>(a: T[], rand: () => number) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** The ten rare cells: the two sets of five with the most five-lines through them (seam cells count a little more). */
function rares(rand: () => number): { hex: number[]; td: number[] } {
  const value = (i: number) => CROSS[i] + (seam(i) ? 3 : 0);
  let best: { hex: number[]; td: number[]; v: number } | null = null;
  for (let t = 0; t < 20000; t++) {
    const hex = [THRONE], td: number[] = [];
    const order = shuffle(Array.from({ length: CELLS }, (_, i) => i).filter((i) => i !== THRONE), rand).sort((a, b) => value(b) + rand() * 9 - value(a) - rand() * 9);
    for (const i of order) {
      if ([...hex, ...td].some((j) => cheb(i, j) < 2)) continue;
      const fits = (s: number[]) => s.length < RARE && !s.some((j) => NEAR[i].includes(j));
      if (fits(td) && (td.length <= hex.length || !fits(hex))) td.push(i); else if (fits(hex)) hex.push(i);
      if (hex.length + td.length === RARE * 2) break;
    }
    if (hex.length + td.length < RARE * 2) continue;
    const all = [...hex, ...td], v = all.reduce((s, i) => s + value(i), 0) + 6 * Math.min(...all.map((i) => CROSS[i]));
    if (!best || v > best.v) best = { hex, td, v };
  }
  if (!best) throw new Error('no rare placement');
  return best;
}

/** The six main games by annealing: no two of the same game within one five-line, counts even. */
function mains(fixed: Map<number, Game>, rand: () => number): Game[] | null {
  const free = Array.from({ length: CELLS }, (_, i) => i).filter((i) => !fixed.has(i));
  const g = new Array<number>(CELLS).fill(-1);
  shuffle(free.slice(), rand).forEach((i, k) => { g[i] = k % 6; }); // even from the start; only swaps after this
  const bad = (i: number, v: number, skip: number) => { let n = 0; for (const j of NEAR[i]) if (j !== skip && g[j] === v) n++; return n; };
  let cost = free.reduce((s, i) => s + bad(i, g[i], -1), 0) / 2, T = 0.9;
  for (let t = 0; t < 1_500_000 && cost > 0; t++) {
    T = Math.max(0.12, T * 0.999996);
    const a = free[Math.floor(rand() * free.length)], b = free[Math.floor(rand() * free.length)];
    if (g[a] === g[b]) continue;
    const d = bad(a, g[b], b) + bad(b, g[a], a) - bad(a, g[a], b) - bad(b, g[b], a);
    if (d <= 0 || rand() < Math.exp(-d / T)) { [g[a], g[b]] = [g[b], g[a]]; cost += d; }
  }
  if (cost) return null;
  const names = shuffle([...MAIN], rand);
  return g.map((v, i) => fixed.get(i) ?? names[v]);
}

const areas = (k: number) => { const out: number[][] = []; for (let r = 0; r + k <= SIDE; r++) for (let c = 0; c + k <= SIDE; c++) { const a: number[] = []; for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) a.push((r + y) * SIDE + c + x); out.push(a); } return out; };
const A5 = areas(5);

/** 3-point cells: 13, at least three apart, every 5×5 area holds one, 2–3 of each main game. */
function hards(game: Game[], rand: () => number): number[] | null {
  for (let t = 0; t < 20000; t++) {
    const out: number[] = [], per = new Map<Game, number>();
    for (const i of shuffle(Array.from({ length: CELLS }, (_, k) => k), rand)) {
      const g = game[i];
      if (g === 'td' || g === 'hexslither' || (per.get(g) ?? 0) >= 3 || out.some((j) => cheb(i, j) < 3)) continue;
      out.push(i); per.set(g, (per.get(g) ?? 0) + 1);
      if (out.length === HARD) break;
    }
    if (out.length === HARD && MAIN.every((g) => (per.get(g) ?? 0) >= 2) && A5.every((a) => a.some((i) => out.includes(i)))) return out;
  }
  return null;
}

export function deal(seed: string): Cell[] {
  const rand = rng(seed);
  for (let k = 0; k < 40; k++) {
    const { hex, td } = rares(rand);
    const game = mains(new Map<number, Game>([...hex.map((i) => [i, 'hexslither'] as const), ...td.map((i) => [i, 'td'] as const)]), rand);
    const hard = game && hards(game, rand);
    if (!game || !hard) continue;
    const cells = game.map((g, idx) => ({ idx, game: g, hard: hard.includes(idx), n: SIZE[g][hard.includes(idx) ? 1 : 0], score: idx === THRONE ? 5 : hard.includes(idx) ? 3 : g === 'hexslither' ? 2 : 1 }));
    if (check(cells).ok) return cells;
  }
  throw new Error('no deal found');
}

export function check(cells: Cell[]) {
  const lines: string[] = [], fail: string[] = [];
  const say = (ok: boolean, text: string) => { lines.push(`${ok ? 'PASS' : 'FAIL'}  ${text}`); if (!ok) fail.push(text); };
  say(cells.length === CELLS && cells.every((c, i) => c.idx === i), `${cells.length} cells, numbered 0…${CELLS - 1}`);
  const kinds = WINDOWS.map((w) => new Set(w.map((i) => cells[i].game)).size);
  const hist = [1, 2, 3, 4, 5].map((k) => `${k} games: ${kinds.filter((x) => x === k).length}`).join(', ');
  say(kinds.every((k) => k === 5), `all ${WINDOWS.length} five-cell lines hold five different games (${hist})`);
  const count = (g: Game) => cells.filter((c) => c.game === g).length;
  say(count('td') === RARE && count('hexslither') === RARE, `3개의 문 ${count('td')}, 육각 ${count('hexslither')}`);
  say(cells[THRONE].game === 'hexslither', 'the centre is a 육각 cell');
  say(MAIN.every((g) => count(g) === 18 || count(g) === 19), `main games: ${MAIN.map((g) => `${g} ${count(g)}`).join(', ')}`);
  const rare = cells.filter((c) => c.game === 'td' || c.game === 'hexslither').map((c) => c.idx);
  const avg = (a: number[]) => a.reduce((s, i) => s + CROSS[i], 0) / a.length;
  say(rare.every((i) => CROSS[i] >= 12) && rare.every((a) => rare.every((b) => a === b || cheb(a, b) >= 2)), `rare cells on the junction, none touching: five-lines through them ${rare.map((i) => CROSS[i]).join(' ')} (average ${avg(rare).toFixed(1)}, whole map ${avg(cells.map((c) => c.idx)).toFixed(1)})`);
  const hard = cells.filter((c) => c.hard).map((c) => c.idx);
  say(hard.length === HARD && hard.every((i) => !rare.includes(i) && cells[i].score === 3), `${hard.length} three-point cells, none on a rare cell`);
  say(areas(3).every((a) => a.filter((i) => hard.includes(i)).length <= 1), 'no 3×3 area holds two three-point cells');
  const a4 = areas(4).filter((a) => a.some((i) => hard.includes(i))).length;
  say(A5.every((a) => a.some((i) => hard.includes(i))), `every 5×5 area holds one (and ${a4} of the ${areas(4).length} 4×4 areas)`);
  say(MAIN.every((g) => { const n = hard.filter((i) => cells[i].game === g).length; return n >= 2 && n <= 3; }), `three-point cells per game: ${MAIN.map((g) => `${g} ${hard.filter((i) => cells[i].game === g).length}`).join(', ')}`);
  say(cells.every((c) => c.n === SIZE[c.game][c.hard ? 1 : 0] && c.score === (c.idx === THRONE ? 5 : c.hard ? 3 : c.game === 'hexslither' ? 2 : 1)), `sizes and points; map total ${cells.reduce((s, c) => s + c.score, 0)} points`);
  return { ok: !fail.length, lines };
}

const LOOK: Record<Game, [string, string, string]> = { slither: ['슬리더', '#3b82f6', '#fff'], fog: ['안개', '#94a3b8', '#0f172a'], lightup: ['라이트업', '#facc15', '#422006'], nonogram: ['노노', '#10b981', '#052e1b'], snug: ['스너그', '#fb923c', '#431407'], colorlink: ['컬러', '#ec4899', '#fff'], td: ['세 문', '#7c3aed', '#fff'], hexslither: ['육각', '#06b6d4', '#083344'] };
function picture(cells: Cell[]) {
  const s = 64, pad = 20, out: string[] = [];
  for (const c of cells) {
    const x = pad + (c.idx % SIDE) * s, y = pad + Math.floor(c.idx / SIDE) * s, [name, bg, fg] = LOOK[c.game], rare = c.game === 'td' || c.game === 'hexslither';
    out.push(`<rect x="${x + 2}" y="${y + 2}" width="${s - 4}" height="${s - 4}" rx="9" fill="${bg}"${c.hard ? ' stroke="#fbbf24" stroke-width="5"' : rare ? ' stroke="#fff" stroke-width="4"' : ''}/>`,
      `<text x="${x + s / 2}" y="${y + 29}" font-size="15" font-weight="700" fill="${fg}" text-anchor="middle">${name}</text>`,
      `<text x="${x + s / 2}" y="${y + 49}" font-size="13" fill="${fg}" text-anchor="middle">${c.n ? `${c.n} · ` : ''}${c.score}점</text>`);
  }
  const w = pad * 2 + SIDE * s;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${w + 44}" width="${w}" height="${w + 44}" font-family="Apple SD Gothic Neo, sans-serif"><rect width="100%" height="100%" fill="#0b1020"/>${out.join('')}<text x="${pad}" y="${w + 22}" font-size="16" fill="#e2e8f0">금색 테두리 = 3점 칸(더 어려운 문제) · 흰 테두리 = 희귀 칸(3개의 문·육각) · 가운데 = 왕좌 5점</text></svg>`;
}

if (process.argv[1]?.endsWith('region-war/layout.ts')) {
  const [, , cmd, a, b] = process.argv;
  if (cmd === 'make') {
    const cells = deal(readFileSync(a, 'utf8').trim()), res = check(cells);
    console.log(res.lines.join('\n'));
    if (!res.ok) process.exit(1);
    mkdirSync(b, { recursive: true });
    writeFileSync(`${b}/layout.json`, JSON.stringify(cells));
    // [idx, game, dots or size, points, hard]: slither and fog in dots (n + 1), as rw_cells keeps them
    const rows = cells.map((c) => [c.idx, c.game, c.game === 'slither' || c.game === 'fog' ? c.n + 1 : c.n, c.score, c.hard ? 1 : 0]);
    writeFileSync(`${b}/layout.sql`, `insert into public.rw_layouts (cells) select x from (values ('${JSON.stringify(rows)}'::jsonb)) v(x)\n  where not exists (select 1 from public.rw_layouts l where l.cells = x);\n`);
    writeFileSync(`${b}/layout.svg`, picture(cells));
  } else if (cmd === 'check') {
    const res = check(JSON.parse(readFileSync(a, 'utf8')) as Cell[]);
    console.log(res.lines.join('\n'));
    process.exit(res.ok ? 0 : 1);
  } else { console.error('usage: layout.ts make <seed-file> <out-dir> | check <layout.json>'); process.exit(2); }
}
