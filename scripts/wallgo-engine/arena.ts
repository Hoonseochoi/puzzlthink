// Engine matches for 벽바둑 / 벽바둑 II 1:1 from varied openings. Every opening is played twice with the seats swapped,
// and the interval is taken over those pairs.
//
//   node --import ./scripts/puzzle-cube/ts.mjs scripts/wallgo-engine/arena.ts --variant 1 --pairs 30 --ms 50 --jobs 2
//   … --a new --b old              the players: `new` (wallgoEngine.ts), `old` (wallgoHell.ts), `top` (1위 스타일), `hard`
//   … --a new:conf.json            the new engine with other numbers: { "weights": { "1": {...} }, "tuning": {...} }
//   … --a /path/engine.ts          a kept copy of the engine (it has no imports)
//   … --opening 4                  placements chosen at random (4 = all, 0 = the engines place) and --plies random turns after them
//   … --from positions.jsonl       start from these positions instead ({ pieces, walls, toMove, firstMover, seat }); a plays `seat`
//   … --seed 1 --out games.jsonl   another set of openings; keep every game (outside the repo)
import { fork } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { type Piece, type PlayerId, type Variant, applyMove, chooseBotAction, chooseBotKind, chooseBotPlacement, getMoveOptions, getTerritory, getWallOptions, modeWinners, modesOf, noOneCanMove, placementOrder, sameMove } from '../../src/lib/wallgo';
import { type HellRequest, type HellResult, hellSearch } from '../../src/lib/wallgoHell';
import { styleSearch } from '../../src/lib/wallgoStyle';

const args = new Map<string, string>();
for (let i = 2; i < process.argv.length; i += 2) args.set(process.argv[i].replace(/^--/, ''), process.argv[i + 1]);
const num = (k: string, d: number) => Number(args.get(k) ?? d);
const variant = num('variant', 1) as Variant, ms = num('ms', 50), msB = num('msb', ms), jobs = num('jobs', 1), offset = num('offset', 0);
const opening = num('opening', 4), plies = num('plies', 0), seed = num('seed', 1);
const from: { pieces: Piece[]; walls: string[]; toMove: PlayerId; firstMover: PlayerId; seat: PlayerId }[] | null = args.has('from') ? readFileSync(args.get('from')!, 'utf8').trim().split('\n').map((l) => JSON.parse(l)) : null;
const pairs = num('pairs', from?.length ?? 10);
const names = [args.get('a') ?? 'new', args.get('b') ?? 'old'];
const mode = modesOf(variant).two;
const cell = (p: { row: number; col: number }) => p.row * 7 + p.col;

type Player = (req: HellRequest) => HellResult;
type Game = { pair: number; aSeat: PlayerId; first: PlayerId; result: number; margin: number; turns: number; depth: [number, number]; slowest: number; line: unknown[] };

async function player(name: string, slot: string): Promise<Player> {
  if (name === 'old') return hellSearch;
  if (name === 'top') return (req) => styleSearch(req);
  if (name === 'hard') return (req) => {
    if (req.placeQueue.length) return { type: 'place', position: chooseBotPlacement(req.pieces, req.toMove, 'hard', mode), kind: chooseBotKind(mode, req.pieces, req.toMove), depth: 0, score: 0, nodes: 0 };
    const a = chooseBotAction(req.pieces, new Set(req.walls), req.toMove, false, 'hard', mode);
    return a && { type: 'move', move: a.move, wall: a.wall, direction: a.direction, depth: 0, score: 0, nodes: 0 };
  };
  // Its own copy of the module, so two set-ups of the engine can meet.
  const [which, file] = name.split(':');
  const path = which === 'new' ? new URL('../../src/lib/wallgoEngine.ts', import.meta.url) : pathToFileURL(which);
  const engine: typeof import('../../src/lib/wallgoEngine') = await import(`${path.href}?${slot}`);
  if (file) {
    const conf = JSON.parse(readFileSync(file, 'utf8'));
    Object.assign(engine.ENGINE_TUNING, conf.tuning ?? {});
    for (const v of [1, 2] as Variant[]) if (conf.weights?.[v]) Object.assign(engine.ENGINE_WEIGHTS[v], conf.weights[v]);
  }
  return engine.engineSearch;
}

function randomOpening(pair: number) {
  let state = (seed * 1_000_003 + pair * 7919 + variant * 31) >>> 0;
  const rnd = (n: number) => { state ^= state << 13; state ^= state >>> 17; state ^= state << 5; return (state >>> 0) % n; };
  for (let i = 0; i < 12; i += 1) rnd(2);
  const first = rnd(2) as PlayerId;
  let pieces: Piece[] = mode.fixedPieces.map((p) => ({ ...p })), walls = new Set<string>();
  placementOrder(mode, first).slice(0, opening).forEach((who, k) => {
    // Any square off the edge, now and then on it.
    let at = 0;
    do at = rnd(49); while (pieces.some((p) => cell(p) === at) || ((at < 7 || at > 41 || at % 7 === 0 || at % 7 === 6) && rnd(4) > 0));
    pieces = [...pieces, { id: `${who}-${k + 2}`, player: who, row: Math.floor(at / 7), col: at % 7, ...(variant === 2 ? { kind: 'square' as const } : {}) }];
  });
  let turn = first;
  if (opening === 4) for (let k = 0; k < plies; k += 1) {
    const options = getMoveOptions(pieces, walls, turn, false, variant), move = options[rnd(options.length)], moved = applyMove(pieces, walls, move), w = getWallOptions(moved.pieces, moved.walls, move.pieceId);
    pieces = moved.pieces; walls = new Set(moved.walls).add(w[rnd(w.length)].key); turn = (turn ^ 1) as PlayerId;
  }
  return { first, pieces, walls, turn };
}

function play(players: Player[], pair: number, aSeat: PlayerId): Game {
  const given = from?.[pair], start = given ? { first: given.firstMover, pieces: given.pieces, walls: new Set(given.walls), turn: given.toMove } : randomOpening(pair), { first } = start, order = placementOrder(mode, first);
  let { pieces, walls } = start;
  const depth: [number, number] = [0, 0], count = [0, 0], line: unknown[] = [], sure = [0, 0];
  let slowest = 0;
  const ask = (who: PlayerId, queue: PlayerId[]) => {
    const k = who === aSeat ? 0 : 1, t = performance.now();
    const r = players[k]({ variant, pieces, walls: [...walls], toMove: who, placeQueue: queue, firstMover: first, timeMs: k ? msB : ms });
    if (k === 0) slowest = Math.max(slowest, performance.now() - t);
    if (r) { depth[k] += r.depth; count[k] += 1; sure[k] = Math.abs(r.score) < 50_000 ? 0 : r.score > 0 ? 1 : -1; }
    return r;
  };
  for (let k = pieces.length - 4; k < 4; k += 1) {
    const r = ask(order[k], order.slice(k));
    if (r?.type !== 'place' || pieces.some((p) => cell(p) === cell(r.position))) throw new Error('bad placement');
    pieces = [...pieces, { id: `${order[k]}-${k + 2}`, player: order[k], ...r.position, ...(r.kind ? { kind: r.kind } : {}) }];
  }
  line.push(pieces.map((p) => [p.player, cell(p)]));
  let who = start.turn, turns = 0;
  const end = (margin: number, result: number): Game => ({ pair, aSeat, first, result, margin, turns, depth: [depth[0] / Math.max(1, count[0]), depth[1] / Math.max(1, count[1])], slowest, line });
  for (;;) {
    const r = ask(who, []);
    const options = getMoveOptions(pieces, walls, who, false, variant);
    if (r?.type === 'move') {
      const legal = options.find((m) => sameMove(m, r.move.pieceId, r.move.to));
      const moved = legal && applyMove(pieces, walls, legal);
      if (!legal || !moved || !getWallOptions(moved.pieces, moved.walls, legal.pieceId).some((w) => w.key === r.wall)) throw new Error(`illegal turn ${JSON.stringify(r)}`);
      line.push([cell(legal.from), cell(legal.to), r.direction, Math.round(r.score * 10) / 10]);
      pieces = moved.pieces; walls = new Set(moved.walls).add(r.wall);
    } else if (options.length) throw new Error('passed with turns left');
    turns += 1;
    const land = getTerritory(pieces, walls, 8);
    if (land.separated || noOneCanMove(pieces, walls, mode, [false, false, false])) {
      const winners = modeWinners(land, mode);
      return end(land.scores[aSeat] - land.scores[aSeat ^ 1], winners.length > 1 ? 0.5 : winners[0] === aSeat ? 1 : 0);
    }
    // Both engines have read the same result: the rest is counting (--full 1 plays it out).
    if (!num('full', 0) && sure[0] && sure[0] === -sure[1]) return end(0, sure[0] > 0 ? 1 : 0);
    who = (who ^ 1) as PlayerId;
    if (turns > 300) throw new Error('the game does not end');
  }
}

function report(games: Game[]) {
  const byPair = new Map<number, number[]>();
  for (const g of games) byPair.set(g.pair, [...(byPair.get(g.pair) ?? []), g.result]);
  const scores = [...byPair.values()].map((x) => x.reduce((a, b) => a + b, 0) / x.length), n = scores.length;
  const mean = scores.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(scores.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, n - 1));
  const half = 1.96 * sd / Math.sqrt(n), pct = (x: number) => +(x * 100).toFixed(1);
  const avg = (f: (g: Game) => number) => +(games.reduce((a, g) => a + f(g), 0) / games.length).toFixed(2);
  const asFirst = games.filter((g) => g.first === g.aSeat);
  console.log(JSON.stringify({ variant, a: names[0], b: names[1], ms: ms === msB ? ms : [ms, msB], opening, plies, seed, games: games.length, win: games.filter((g) => g.result === 1).length, draw: games.filter((g) => g.result === 0.5).length, loss: games.filter((g) => g.result === 0).length,
    score: pct(mean), interval95: [pct(mean - half), pct(mean + half)], asFirst: pct(asFirst.reduce((a, g) => a + g.result, 0) / Math.max(1, asFirst.length)), depth: [avg((g) => g.depth[0]), avg((g) => g.depth[1])], turns: avg((g) => g.turns), slowestMs: Math.round(Math.max(...games.map((g) => g.slowest))) }));
  const out = args.get('out');
  if (out) appendFileSync(out, `${games.map((g) => JSON.stringify({ variant, a: names[0], b: names[1], ms, seed, ...g })).join('\n')}\n`);
}

async function run() {
  const players = [await player(names[0], 'a'), await player(names[1], 'b')], games: Game[] = [];
  for (let k = 0; k < pairs; k += 1) for (const aSeat of (from ? [from[offset + k].seat] : [0, 1]) as PlayerId[]) games.push(play(players, offset + k, aSeat));
  return games;
}
if (process.env.WALLGO_CHILD) process.send!(await run());
else if (jobs <= 1) report(await run());
else {
  const each = Math.ceil(pairs / jobs), parts = Array.from({ length: jobs }, (_, j) => ({ from: j * each, count: Math.min(each, pairs - j * each) })).filter((x) => x.count > 0);
  report((await Promise.all(parts.map((x) => new Promise<Game[]>((resolve, reject) => {
    const rest = [...args].filter(([k]) => !['jobs', 'pairs', 'offset', 'out'].includes(k)).flatMap(([k, v]) => [`--${k}`, v]);
    const child = fork(fileURLToPath(import.meta.url), [...rest, '--pairs', `${x.count}`, '--offset', `${offset + x.from}`], { env: { ...process.env, WALLGO_CHILD: '1' } });
    child.on('message', (m) => resolve(m as Game[]));
    child.on('exit', (code) => { if (code) reject(new Error(`job exited ${code}`)); });
  })))).flat());
}
