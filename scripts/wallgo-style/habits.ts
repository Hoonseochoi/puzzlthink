// Plain counts of how each player plays 1:1, folded over the board's symmetries, and the same habits next to what the
// 매우 어려움 engine picks in the very same positions (ranks.jsonl). Private output (habits.json + stdout).
//   node --import ./scripts/puzzle-cube/ts.mjs scripts/wallgo-style/habits.ts [variant:no,...]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { EARLY, MOVE_FEATURES, PLACE_FEATURES, moveFeatures, placeFeatures, readBoard, styleBoard } from '../../src/lib/wallgoStyle';
import { OUT, type Turn, loadTurns } from './games';

/** The four symmetries that keep both players' fixed pieces in place (half turn, two diagonal mirrors). */
export const SYMS = [(r: number, c: number) => r * 7 + c, (r: number, c: number) => (6 - r) * 7 + 6 - c, (r: number, c: number) => c * 7 + r, (r: number, c: number) => (6 - c) * 7 + 6 - r];
export const fold = (cells: number[]) => SYMS.map((s) => cells.map((x) => s(Math.floor(x / 7), x % 7))).sort((a, b) => a.join().localeCompare(b.join(), 'en', { numeric: true }))[0];
/** The same for a pair whose order does not matter. */
const foldSet = (cells: number[]) => SYMS.map((s) => cells.map((x) => s(Math.floor(x / 7), x % 7)).sort((a, b) => a - b)).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0];
export const name = (c: number) => `${'ABCDEFG'[c % 7]}${Math.floor(c / 7) + 1}`;

const all = loadTurns();
const wanted = (process.argv[2] ?? '1:1,1:2,1:3,2:1,2:2,2:3').split(',');
const report: Record<string, unknown> = {};
const ranks = new Map<string, number[]>(existsSync(`${OUT}/ranks.jsonl`) ? readFileSync(`${OUT}/ranks.jsonl`, 'utf8').trim().split('\n').map((l) => { const r = JSON.parse(l); return [r.id, r.moves[0]]; }) : []);
const steps = (from: number, to: number) => Math.abs(Math.floor(to / 7) - Math.floor(from / 7)) + Math.abs(to % 7 - from % 7);
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const top = (list: string[], n = 6) => Object.entries(list.reduce<Record<string, number>>((m, k) => ({ ...m, [k]: (m[k] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ${v}/${list.length}`);

for (const who of wanted) {
  const [variant, no] = who.split(':').map(Number);
  const turns = all.filter((t) => t.variant === variant && t.no === no);
  const games = new Map<number, Turn[]>();
  for (const t of turns) games.set(t.game, [...(games.get(t.game) ?? []), t]);
  const first1: string[] = [], pairs: string[] = [], reply: string[] = [], lens: number[] = [], firstClose: number[] = [], regionsEnd: number[] = [], largestShare: number[] = [];
  for (const g of games.values()) {
    const p = g.filter((t) => t.cell !== undefined);
    if (p.length === 2) {
      pairs.push(`${p[0].first === 0 ? '먼저' : '나중'} ${foldSet([p[0].cell!, p[1].cell!]).map(name).join('+')}`);
      if (p[0].first === 0) first1.push(fold([p[0].cell!]).map(name).join()); else reply.push(fold([p[0].pieces.at(-1)!.row * 7 + p[0].pieces.at(-1)!.col, p[0].cell!]).map(name).join('→'));
    }
    const m = g.filter((t) => t.cell === undefined);
    lens.push(m.length);
    let closed = -1;
    m.forEach((t, i) => {
      const b = styleBoard(t.pieces, t.walls, 0), f = moveFeatures(b, readBoard(b), { from: t.from!, to: t.to!, dir: t.dir!, distance: 1 }, 0);
      if (closed < 0 && (f[MOVE_FEATURES.indexOf('closeMine')] || f[MOVE_FEATURES.indexOf('closeTheirs')])) closed = i + 1;
    });
    if (closed > 0) firstClose.push(closed);
    const last = m.at(-1);
    if (last) { const [cells, walls] = last.after.split('/'); const ps = cells.split(',').map((s) => { const [c, rest] = s.split(':'); return { row: Math.floor(+c / 7), col: +c % 7, player: +rest[0] as 0 | 1 }; });
      const keys = walls.match(/\d,\d\|\d,\d/g) ?? []; const r = readBoard(styleBoard(ps, keys, 0)); regionsEnd.push(r.regions); largestShare.push(r.largest / Math.max(1, r.mine)); }
  }
  const phase = (lo: number, hi: number) => {
    const list = turns.filter((t) => t.cell === undefined && t.walls.length >= lo && t.walls.length < hi).map((t) => {
      const b = styleBoard(t.pieces, t.walls, 0), row = Math.abs(Math.floor(t.to! / 7) - Math.floor(t.from! / 7)) + Math.abs(t.to! % 7 - t.from! % 7);
      return moveFeatures(b, readBoard(b), { from: t.from!, to: t.to!, dir: t.dir!, distance: row }, 0);
    });
    return Object.fromEntries(MOVE_FEATURES.map((f, i) => [f, +mean(list.map((x) => x[i])).toFixed(3)]));
  };
  const place = turns.filter((t) => t.cell !== undefined).map((t) => { const b = styleBoard(t.pieces, t.walls, 0); return placeFeatures(b, readBoard(b), t.cell!, 0); });
  report[who] = {
    games: games.size, wins: new Set(turns.filter((t) => t.won).map((t) => t.game)).size, turnsPerGame: +mean(lens).toFixed(1), firstClose: +mean(firstClose).toFixed(1), closedByTurn6: firstClose.filter((x) => x <= 6).length,
    regionsEnd: +mean(regionsEnd).toFixed(2), largestShare: +mean(largestShare).toFixed(2), first: top(first1), reply: top(reply), pairs: top(pairs, 8),
    place: Object.fromEntries(PLACE_FEATURES.map((f, i) => [f, +mean(place.map((x) => x[i])).toFixed(2)])), early: phase(0, 8), middle: phase(8, 20), late: phase(20, 60),
  };
}
writeFileSync(`${OUT}/habits.json`, JSON.stringify(report, null, 1));
for (const [who, r] of Object.entries(report) as [string, Record<string, unknown>][]) {
  const { early, middle, late, ...rest } = r as Record<string, Record<string, number>>;
  console.log(`== ${who}`, JSON.stringify(rest));
  const [variant, no] = who.split(':').map(Number);
  // Where the player and the engine differ in the same positions: player − engine, in standard errors (z).
  for (const part of ['place', 'early', 'later'] as const) {
    const rows = all.filter((t) => t.variant === variant && t.no === no && ranks.has(t.id) && (part === 'place' ? t.cell !== undefined : t.cell === undefined && (t.walls.length < EARLY) === (part === 'early')));
    const pairs = rows.map((t) => {
      const b = styleBoard(t.pieces, t.walls, 0), read = readBoard(b), m = ranks.get(t.id)!;
      if (part === 'place') return [placeFeatures(b, read, t.cell!, 0), placeFeatures(b, read, m[1], 0)];
      return [moveFeatures(b, read, { from: t.from!, to: t.to!, dir: t.dir!, distance: steps(t.from!, t.to!) }, 0), moveFeatures(b, read, { from: m[1], to: m[2], dir: m[3], distance: steps(m[1], m[2]) }, 0)];
    });
    if (!pairs.length) continue;
    const list = (part === 'place' ? PLACE_FEATURES : MOVE_FEATURES).map((f, i) => {
      const a = mean(pairs.map((p) => p[0][i])), e = mean(pairs.map((p) => p[1][i])), sd = Math.sqrt(mean(pairs.map((p) => (p[0][i] - p[1][i] - a + e) ** 2)) / pairs.length);
      return { f, a, e, z: sd ? (a - e) / sd : 0 };
    }).filter((x) => Math.abs(x.z) >= 2.5).sort((x, y) => Math.abs(y.z) - Math.abs(x.z));
    console.log(`  vs engine, ${part} (${pairs.length}): ${list.slice(0, 12).map((x) => `${x.f} ${x.a.toFixed(2)} vs ${x.e.toFixed(2)} (z ${x.z.toFixed(1)})`).join(', ')}`);
  }
  console.log(MOVE_FEATURES.slice(1).map((f) => `${f} ${early[f]}/${middle[f]}/${late[f]}`).join('  '));
}
