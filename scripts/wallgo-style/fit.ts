// Fits the reference player's habits and checks, on games left out of the fit, how often the style AI picks their real move.
//   node --import ./scripts/puzzle-cube/ts.mjs scripts/wallgo-style/fit.ts [--write 1] [--who 1:1,2:1] [--phase place|move] [--tell 1]
// The model is a conditional logit over the moves the engine rates close to its best (ranks.jsonl): the chance of a move
// grows with the weighted sum of its features (src/lib/wallgoStyle.ts). --write puts the weights in src/lib/wallgoStyleWeights.ts;
// a game left out by --who keeps the weights and margins it has there.
import { readFileSync, writeFileSync } from 'node:fs';
import { EARLY, MOVE_FEATURES, PLACE_FEATURES, moveFeatures, placeFeatures, readBoard, styleBoard } from '../../src/lib/wallgoStyle';
import { STYLE_WEIGHTS } from '../../src/lib/wallgoStyleWeights';
import { OUT, type Turn, afterMove, keyOf, loadTurns } from './games';

const args = new Map<string, string>();
for (let i = 2; i < process.argv.length; i += 2) args.set(process.argv[i].slice(2), process.argv[i + 1]);
/** How strongly weights are held near zero: the best on left-out games (--tell 1). */
const L2 = { place: 2, move: 20 }, FOLDS = 5, STEPS = 150;
const MARGINS = [1, 2, 3, 4, 6, 8];
/** The margins the AI ships with (chosen by self-play: wide enough to look like the player, narrow enough to stay strong). */
const [mPlace, mEarly, mLate] = (args.get('margin') ?? '6,3,2').split(',').map(Number);
type Row = { game: number; place: boolean; decided: boolean; x: number[][]; gap: number[]; pick: number; ply: number; pos: string; early: boolean };

const ranks = new Map<string, { decided: boolean; moves: number[][] }>(readFileSync(`${OUT}/ranks.jsonl`, 'utf8').trim().split('\n').map((l) => { const r = JSON.parse(l); return [r.id, r]; }));
const turns = loadTurns();
function rowOf(t: Turn): Row | null {
  const r = ranks.get(t.id);
  if (!r) return null;
  const b = styleBoard(t.pieces, t.walls, 0), before = readBoard(b), best = r.moves[0][0], place = t.cell !== undefined;
  const gap = r.moves.map((m) => best - m[0]);
  const x = r.moves.map((m, i) => {
    if (place) return placeFeatures(b, before, m[1], gap[i]);
    const [, from, to, dir] = m, d = Math.abs(Math.floor(to / 7) - Math.floor(from / 7)) + Math.abs(to % 7 - from % 7);
    return moveFeatures(b, before, { from, to, dir, distance: d }, gap[i]);
  });
  const pick = r.moves.findIndex((m) => (place ? m[1] === t.cell : afterMove(t.pieces, t.walls, m[1], m[2], m[3]) === t.after));
  return { game: t.game, place, decided: r.decided, x, gap, pick, ply: t.ply, pos: keyOf(t.pieces, t.walls), early: t.walls.length < EARLY };
}

/** `prior`: weights to stay near (other strong players'), so what is left over is this player's own. */
function fit(rows: Row[], n: number, prior: number[] | null = null, l2 = n === PLACE_FEATURES.length ? L2.place : L2.move): number[] {
  const data = rows.filter((r) => r.pick >= 0 && !r.decided && r.x.length > 1);
  const all = data.flatMap((r) => r.x), mean = Array(n).fill(0), sd = Array(n).fill(0);
  for (const x of all) for (let i = 0; i < n; i += 1) mean[i] += x[i] / all.length;
  for (const x of all) for (let i = 0; i < n; i += 1) sd[i] += (x[i] - mean[i]) ** 2 / all.length;
  const scale = sd.map((v) => (v > 1e-9 ? 1 / Math.sqrt(v) : 0));
  const xs = data.map((r) => { const flat = new Float64Array(r.x.length * n); r.x.forEach((x, j) => x.forEach((v, i) => { flat[j * n + i] = (v - mean[i]) * scale[i]; })); return flat; });
  const w0 = scale.map((v, i) => (prior && v ? prior[i] / v : 0)), w = Float64Array.from(w0), m1 = new Float64Array(n), m2 = new Float64Array(n), g = new Float64Array(n), e = new Float64Array(n), s = new Float64Array(400);
  for (let it = 1; it <= STEPS; it += 1) {
    for (let i = 0; i < n; i += 1) g[i] = -l2 * (w[i] - w0[i]);
    for (let k = 0; k < xs.length; k += 1) {
      const x = xs[k], count = x.length / n, pick = data[k].pick * n;
      let top = -Infinity, z = 0;
      for (let j = 0; j < count; j += 1) { let v = 0; for (let i = 0; i < n; i += 1) v += x[j * n + i] * w[i]; s[j] = v; if (v > top) top = v; }
      e.fill(0);
      for (let j = 0; j < count; j += 1) { const p = Math.exp(s[j] - top); if (p < 1e-6) continue; z += p; for (let i = 0; i < n; i += 1) e[i] += p * x[j * n + i]; }
      for (let i = 0; i < n; i += 1) g[i] += x[pick + i] - e[i] / z;
    }
    const rate = 0.08 * Math.min(1, 2 * (1 - it / (STEPS + 1)));
    for (let i = 0; i < n; i += 1) { m1[i] = 0.9 * m1[i] + 0.1 * g[i]; m2[i] = 0.99 * m2[i] + 0.01 * g[i] ** 2; w[i] += rate * (m1[i] / (1 - 0.9 ** it)) / (Math.sqrt(m2[i] / (1 - 0.99 ** it)) + 1e-9); }
  }
  return [...w].map((v, i) => v * scale[i]);
}
/** Rank of the human's move under the policy "best style score within `margin` of the engine's best" (margin 0: the engine). Moves outside follow in the engine's order. */
function rankOf(r: Row, w: number[] | null, margin: number) {
  if (r.pick < 0) return 99;
  const style = scores(r, w, margin);
  return style.filter((v, i) => v > style[r.pick] || (v === style[r.pick] && i < r.pick)).length + 1;
}
function scores(r: Row, w: number[] | null, margin: number) {
  return w && !r.decided ? r.x.map((x, i) => (r.gap[i] <= margin ? 1000 + x.reduce((a, v, k) => a + v * w[k], 0) : -r.gap[i])) : r.gap.map((g) => -g);
}
const chosen = (r: Row, w: number[] | null, margin: number) => { const s = scores(r, w, margin); return s.indexOf(Math.max(...s)); };
/** Share of rows with rank ≤ k and a 95 % interval from resampling whole games. */
function share(rows: { game: number; rank: number }[], k: number) {
  const by = new Map<number, [number, number]>();
  for (const r of rows) { const e = by.get(r.game) ?? [0, 0]; e[0] += r.rank <= k ? 1 : 0; e[1] += 1; by.set(r.game, e); }
  const g = [...by.values()], boots: number[] = [];
  let seed = 1; const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  for (let b = 0; b < 1000; b += 1) { let a = 0, n = 0; for (let i = 0; i < g.length; i += 1) { const e = g[Math.floor(rnd() * g.length)]; a += e[0]; n += e[1]; } boots.push(a / n); }
  boots.sort((a, b) => a - b);
  const pct = (v: number) => (v * 100).toFixed(1);
  return `${pct(g.reduce((a, e) => a + e[0], 0) / rows.length)}% (${pct(boots[25])}–${pct(boots[975])})`;
}

/** Log-chance of the real move under the weights. */
function logP(r: Row, w: number[]) { const s = r.x.map((x) => x.reduce((a, v, i) => a + v * w[i], 0)), top = Math.max(...s); return s[r.pick] - top - Math.log(s.reduce((a, v) => a + Math.exp(v - top), 0)); }

const out: Record<string, { move: number[]; place: number[] }> = {};
for (const who of (args.get('who') ?? '1:1,2:1').split(',')) {
  const [variant, no] = who.split(':').map(Number);
  const mine = turns.filter((t) => t.variant === variant && t.no === no).map(rowOf).filter((r): r is Row => !!r);
  const others = turns.filter((t) => t.variant === variant && t.no !== no).map(rowOf).filter((r): r is Row => !!r);
  const games = [...new Set(mine.map((r) => r.game))].sort((a, b) => a - b);
  console.log(`\n===== ${who}: ${games.length} games, ${mine.length} turns ranked; others ${others.length}`);
  for (const place of [true, false]) {
    if (args.get('phase') && (args.get('phase') === 'place') !== place) continue;
    const rows = mine.filter((r) => r.place === place), names = place ? PLACE_FEATURES : MOVE_FEATURES, n = names.length;
    const open = rows.filter((r) => !r.decided);
    console.log(`--- ${place ? 'placements' : 'moves'}: ${rows.length}, undecided ${open.length}, not among the engine's candidates ${open.filter((r) => r.pick < 0).length}, gap of the real move ≤1 ${open.filter((r) => r.pick >= 0 && r.gap[r.pick] <= 1).length} ≤2 ${open.filter((r) => r.pick >= 0 && r.gap[r.pick] <= 2).length} ≤3 ${open.filter((r) => r.pick >= 0 && r.gap[r.pick] <= 3).length}`);
    const foldOf = (g: number) => games.indexOf(g) % FOLDS;
    const seen = new Map<string, Set<number>>();
    for (const r of rows) seen.set(r.pos, (seen.get(r.pos) ?? new Set()).add(r.game));
    if (others.length && args.get('tell')) { // which model expects the left-out moves best, and does it tell this player's games from other players'?
      const their = others.filter((r) => r.place === place), theirGames = [...new Set(their.map((r) => r.game))];
      const folds = Array.from({ length: FOLDS }, (_, f) => fit(their.filter((r) => theirGames.indexOf(r.game) % FOLDS !== f), n, null, 5));
      const ok = (r: Row) => r.pick >= 0 && !r.decided;
      for (const l2 of [1, 5, 20, 60]) {
        const sum = { own: 0, prior: 0, generic: 0 }, d = new Map<number, number>(); let count = 0;
        for (let f = 0; f < FOLDS; f += 1) {
          const g = folds[f], train = rows.filter((r) => foldOf(r.game) !== f), a = fit(train, n, null, l2), b = fit(train, n, g, l2);
          for (const r of rows) if (foldOf(r.game) === f && ok(r)) { sum.own += logP(r, a); sum.prior += logP(r, b); sum.generic += logP(r, g); count += 1; d.set(r.game, (d.get(r.game) ?? 0) + logP(r, b) - logP(r, g)); }
          for (const r of their) if (theirGames.indexOf(r.game) % FOLDS === f && ok(r)) d.set(r.game, (d.get(r.game) ?? 0) + logP(r, b) - logP(r, g));
        }
        const yes = games.filter((g) => (d.get(g) ?? 0) > 0).length, no = theirGames.filter((g) => (d.get(g) ?? 0) > 0).length;
        console.log(`l2 ${l2}: log-chance per move own ${(sum.own / count).toFixed(3)}, own near others ${(sum.prior / count).toFixed(3)}, others only ${(sum.generic / count).toFixed(3)} | games it calls this player's: ${yes}/${games.length} of theirs, ${no}/${theirGames.length} of the others'`);
      }
    }
    const generic = others.length ? fit(others.filter((r) => r.place === place), n) : null;
    const held: { r: Row; w: number[] }[] = [];
    for (let f = 0; f < FOLDS; f += 1) { const w = fit(rows.filter((r) => foldOf(r.game) !== f), n); for (const r of open) if (foldOf(r.game) === f) held.push({ r, w }); }
    const line = (label: string, rank: (h: { r: Row; w: number[] }) => number, list = held) => { const x = list.map((h) => ({ game: h.r.game, rank: rank(h) })); console.log(`${label.padEnd(26)} top1 ${share(x, 1)}  top3 ${share(x, 3)}`); };
    line('engine', (h) => rankOf(h.r, null, 0));
    for (const m of MARGINS) { line(`style margin ${m}`, (h) => rankOf(h.r, h.w, m)); if (generic) line(`  other players' ${m}`, (h) => rankOf(h.r, generic, m)); }
    const shipped = (h: { r: Row; w: number[] }) => rankOf(h.r, h.w, place ? mPlace : h.r.early ? mEarly : mLate);
    line(`SHIPPED ${place ? mPlace : `${mEarly}/${mLate}`}`, shipped);
    if (!place) for (const early of [true, false]) { const part = held.filter((h) => h.r.early === early); console.log(`${early ? 'opening' : 'after it'}: ${part.length}`); line('  engine', (h) => rankOf(h.r, null, 0), part); line('  SHIPPED', shipped, part); if (generic) line("  other players'", (h) => rankOf(h.r, generic, early ? mEarly : mLate), part); }
    // The same positions, both AIs: how much oftener the style AI finds the real move (95 % interval, whole games resampled).
    for (const k of [1, 3]) {
      const by = new Map<number, [number, number]>();
      for (const h of held) { const e = by.get(h.r.game) ?? [0, 0]; e[0] += (shipped(h) <= k ? 1 : 0) - (rankOf(h.r, null, 0) <= k ? 1 : 0); e[1] += 1; by.set(h.r.game, e); }
      const g = [...by.values()], boots: number[] = []; let seed = 7; const rnd = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
      for (let b = 0; b < 2000; b += 1) { let a = 0, m = 0; for (let i = 0; i < g.length; i += 1) { const e = g[Math.floor(rnd() * g.length)]; a += e[0]; m += e[1]; } boots.push(a / m * 100); }
      boots.sort((a, b) => a - b);
      console.log(`SHIPPED − engine, top${k}: +${(g.reduce((a, e) => a + e[0], 0) / held.length * 100).toFixed(1)} points (${boots[50].toFixed(1)} to ${boots[1949].toFixed(1)})`);
    }
    // Does the AI show the habits? Averages of the real moves, the engine's and the style AI's in the same (left-out) positions.
    const seenIn = (list: typeof held, of: (h: (typeof held)[number]) => number) => names.map((_, i) => { const ok = list.filter((h) => h.r.pick >= 0); return ok.reduce((a, h) => a + h.r.x[of(h)][i], 0) / ok.length; });
    for (const early of place ? [true] : [true, false]) {
      const part = held.filter((h) => place || h.r.early === early), m = place ? mPlace : early ? mEarly : mLate;
      const [real, eng, ai] = [seenIn(part, (h) => h.r.pick), seenIn(part, (h) => chosen(h.r, null, 0)), seenIn(part, (h) => chosen(h.r, h.w, m))];
      console.log(`habits ${place ? 'placing' : early ? 'opening' : 'after it'} (player/engine/style AI): ${names.map((f, i) => `${f} ${real[i].toFixed(2)}/${eng[i].toFixed(2)}/${ai[i].toFixed(2)}`).slice(1).join('  ')}`);
    }
    const fresh = held.filter((h) => seen.get(h.r.pos)!.size === 1);
    if (fresh.length) { console.log(`positions seen in one game only: ${fresh.length} of ${held.length}`); line('  engine', (h) => rankOf(h.r, null, 0), fresh); line('  SHIPPED', shipped, fresh); }
    const w = fit(rows, n);
    (out[variant] ??= { move: [], place: [] })[place ? 'place' : 'move'] = w.map((v) => +v.toFixed(3));
    console.log(names.map((f, i) => [f, w[i]] as const).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).map(([f, v]) => `${f} ${v.toFixed(2)}`).join('  '));
  }
}
if (args.get('write')) {
  const all: typeof STYLE_WEIGHTS = { ...STYLE_WEIGHTS };
  for (const [v, w] of Object.entries(out)) all[Number(v) as 1 | 2] = { margin: { place: mPlace, early: mEarly, late: mLate }, move: w.move, place: w.place };
  writeFileSync(new URL('../../src/lib/wallgoStyleWeights.ts', import.meta.url), `// Written by scripts/wallgo-style/fit.ts: how much each habit counts (order: MOVE_FEATURES, PLACE_FEATURES in wallgoStyle.ts).
// Totals over many games only. \`margin\`: how far below the engine's best move a pick may be (about one square of land each).
export const STYLE_WEIGHTS: Record<1 | 2, { margin: { place: number; early: number; late: number }; move: number[]; place: number[] }> = {
${([1, 2] as const).map((v) => `  ${v}: {\n    margin: { place: ${all[v].margin.place}, early: ${all[v].margin.early}, late: ${all[v].margin.late} },\n    move: [${all[v].move.join(', ')}],\n    place: [${all[v].place.join(', ')}],\n  },`).join('\n')}
};
`);
}
