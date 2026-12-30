// Positions for fitting the evaluation: the engine plays itself quickly from random openings, and every position is kept
// with the search's score and how the game ended (both from seat 0's side).
//   node --import ./scripts/puzzle-cube/ts.mjs scripts/wallgo-engine/positions.ts <out.jsonl> <variant> <seconds> <seed> [nodes] [conf.json]
//   … scripts/wallgo-engine/positions.ts features <in.jsonl> <out.jsonl>      the evaluation's features of each kept position
// Keep the output outside the repo. scripts/wallgo-engine/fit.py turns the features into ENGINE_WEIGHTS.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { type Piece, type PlayerId, type Variant, getTerritory, modeWinners, modesOf, noOneCanMove, placementOrder } from '../../src/lib/wallgo';
import { ENGINE_TUNING, ENGINE_WEIGHTS, engineSearch, positionFeatures } from '../../src/lib/wallgoEngine';

if (process.argv[2] === 'features') {
  const [from, to] = process.argv.slice(3);
  const lines = readFileSync(from, 'utf8').trim().split('\n').map((line) => {
    const [game, run, v, turn, score, result, cells, wallCodes] = JSON.parse(line) as [number, number, Variant, number, number, number, number[], number[]];
    const pieces: Piece[] = cells.map((c, i) => ({ id: `${i}`, player: (c >= 100 ? 1 : 0) as PlayerId, row: Math.floor((c % 100) / 7), col: (c % 100) % 7, kind: v === 2 && i < 4 ? 'circle' : 'square' }));
    const walls = wallCodes.map((w) => { const c = w >> 1, d = w & 1 ? c + 7 : c + 1; return `${Math.floor(c / 7)},${c % 7}|${Math.floor(d / 7)},${d % 7}`; });
    const f = positionFeatures({ variant: v, pieces, walls, toMove: turn > 0 ? 0 : 1, placeQueue: [], firstMover: 0, timeMs: 0 })!;
    return JSON.stringify([game, run, f.open, turn, score, result, ...f.features.map((y) => Math.round(y * 1000) / 1000)]);
  });
  writeFileSync(to, `${lines.join('\n')}\n`);
  process.exit(0);
}
const [out, v, seconds, seed, nodes = '1500', conf] = process.argv.slice(2);
const variant = Number(v) as Variant, mode = modesOf(variant).two;
if (conf) { const c = JSON.parse(readFileSync(conf, 'utf8')); Object.assign(ENGINE_TUNING, c.tuning ?? {}); if (c.weights?.[variant]) Object.assign(ENGINE_WEIGHTS[variant], c.weights[variant]); }
let state = (Number(seed) * 7_654_321 + variant) >>> 0 || 1;
const rnd = (n: number) => { state ^= state << 13; state ^= state >>> 17; state ^= state << 5; return (state >>> 0) % n; };
for (let i = 0; i < 20; i += 1) rnd(2);
/** A wall as its upper or left square * 2, + 1 when it lies below that square. */
const codeOf = (key: string) => { const [a, b] = key.split('|').map((x) => { const [r, c] = x.split(',').map(Number); return r * 7 + c; }); return Math.min(a, b) * 2 + (Math.abs(a - b) === 7 ? 1 : 0); };
const until = Date.now() + Number(seconds) * 1000;
let games = 0;
while (Date.now() < until) {
  const first = rnd(2) as PlayerId, order = placementOrder(mode, first), byEngine = rnd(3) === 0, salt = rnd(1 << 30);
  let pieces: Piece[] = mode.fixedPieces.map((p) => ({ ...p })), walls: string[] = [];
  const ask = (toMove: PlayerId, placeQueue: PlayerId[]) => engineSearch({ variant, pieces, walls, toMove, placeQueue, firstMover: first, timeMs: 5000, maxNodes: Number(nodes), seed: salt });
  const rows: [number, number, number[], number[]][] = [];
  order.forEach((who, k) => {
    let at = rnd(49);
    while (pieces.some((p) => p.row * 7 + p.col === at) || ((at < 7 || at > 41 || at % 7 === 0 || at % 7 === 6) && rnd(4) > 0)) at = rnd(49);
    if (byEngine) { const r = ask(who, order.slice(k)); if (r?.type === 'place') at = r.position.row * 7 + r.position.col; }
    pieces = [...pieces, { id: `${who}-${k}`, player: who, row: Math.floor(at / 7), col: at % 7, ...(variant === 2 ? { kind: 'square' as const } : {}) }];
  });
  let who = first;
  for (let turn = 0; turn < 250; turn += 1) {
    const r = ask(who, []), t = who === 0 ? 1 : -1;
    if (r) rows.push([t, Math.round(t * r.score * 100) / 100, pieces.map((p) => p.player * 100 + p.row * 7 + p.col), walls.map(codeOf)]);
    if (r?.type === 'move') {
      const { move, wall } = r;
      pieces = pieces.map((p) => (p.id === move.pieceId ? { ...p, ...move.to } : p)); walls = [...walls, wall];
    }
    const land = getTerritory(pieces, new Set(walls), 8);
    if (land.separated || noOneCanMove(pieces, new Set(walls), mode, [false, false, false])) {
      const w = modeWinners(land, mode), result = w.length > 1 ? 0.5 : w[0] === 0 ? 1 : 0;
      appendFileSync(out, rows.map(([t, score, cells, codes]) => JSON.stringify([games, Number(seed), variant, t, score, result, cells, codes])).join('\n') + '\n');
      break;
    }
    who = (who ^ 1) as PlayerId;
  }
  games += 1;
}
console.log(JSON.stringify({ variant, seed: Number(seed), games }));
