// 퍼즐의 게임이론 「2048은 자연과 두는 게임」: real 2048 challenge games next to strategies that treat the random
// spawn either as chance (expectimax) or as an enemy (minimax), played by a script.
//
//   node scripts/merge2048/nature.ts                 # JSON on stdout (≈1–2 min)
//   node scripts/merge2048/nature.ts --ts src/content/game-theory/data/merge2048-nature.ts
//
// Part 1 (aggregates only): game_results of 2048 챌린지 (detail.mode 'endless', and the older 'challenge'; no undo)
// — the biggest block, score and moves. Read-only; no id or single game leaves the database. Free play is left out
// (it has undo).
// Part 2 (no player data): a fast copy of the rules in src/lib/merge2048.ts (slide, one merge per block per move,
// score = merged values, a 2 at 90 % / a 4 at 10 % in a uniformly random empty cell after each move that changes the
// board), checked move by move against the game's own move() before use. Strategies, each on the same 200 seeds:
// random; a fixed corner order (down, left, right, up); greedy (one move ahead, by the evaluation below);
// expectimax (move → spawn as chance → move, then evaluate); minimax (the same, but the spawn picks the worst cell
// and value). The evaluation is the same for the three searching players: empty cells, merges ready, and whether the
// biggest block sits in a corner with the rows next to it in order.
import { psqlJson, pct, round, writeData, argOf } from '../game-theory/db.ts';
import { newGame, move as libMove, type Dir, type M2State } from '../../src/lib/merge2048.ts';

const TS_OUT = argOf('--ts');

// ── Part 1: real challenge games ─────────────────────────────────────────────────────────────────────────────────
type G = { max: number; score: number; moves: number };
const games = psqlJson<G[]>(`
  select coalesce(json_agg(json_build_object('max', (detail->>'max')::int, 'score', (detail->>'score')::int, 'moves', (detail->>'moves')::int)), '[]')
  from public.game_results where game = 'merge2048' and mode = 'solo' and detail->>'mode' in ('endless', 'challenge')`) ?? [];
const meta = psqlJson<{ from: string; to: string; players: number }>(`
  select json_build_object('from', (min(played_at) at time zone 'Asia/Seoul')::date, 'to', (max(played_at) at time zone 'Asia/Seoul')::date, 'players', count(distinct user_id))
  from public.game_results where game = 'merge2048' and mode = 'solo' and detail->>'mode' in ('endless', 'challenge')`);
const quant = (xs: number[], q: number) => { const s = [...xs].sort((a, b) => a - b); if (!s.length) return 0; const i = (s.length - 1) * q, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); };
const TOPS = [64, 128, 256, 512, 1024, 2048, 4096];
const bucket = (m: number) => (m <= 64 ? 64 : m >= 4096 ? 4096 : m);
const humanMax = TOPS.map((t) => { const xs = games.filter((g) => bucket(g.max) === t); return { max: t, n: xs.length, pct: pct(xs.length, games.length), medianScore: Math.round(quant(xs.map((g) => g.score), 0.5)), medianMoves: Math.round(quant(xs.map((g) => g.moves), 0.5)) }; });
const reach = (t: number, list: { max: number }[]) => pct(list.filter((g) => g.max >= t).length, list.length);
// Score check: building a 2^k block from 2s alone gives (k − 1)·2^k points; every spawned 4 saves 4 points.
const fit = humanMax.filter((h) => h.n >= 20).map((h) => { const k = Math.log2(h.max); return { max: h.max, minScore: (k - 1) * h.max, medianScore: h.medianScore, ratio: round(h.medianScore / ((k - 1) * h.max), 2) }; });

// ── Part 2: the fast engine ───────────────────────────────────────────────────────────────────────────────────────
// Board: 16 exponents (0 = empty, 1 = 2, 2 = 4, …), row-major.
type B = Int8Array;
const DIRS: Dir[] = ['up', 'down', 'left', 'right'];
const LINES: Record<Dir, number[][]> = { up: [], down: [], left: [], right: [] };
for (let i = 0; i < 4; i++) {
  LINES.left.push([0, 1, 2, 3].map((j) => i * 4 + j));
  LINES.right.push([0, 1, 2, 3].map((j) => i * 4 + 3 - j));
  LINES.up.push([0, 1, 2, 3].map((j) => j * 4 + i));
  LINES.down.push([0, 1, 2, 3].map((j) => (3 - j) * 4 + i));
}
function slide(b: B, d: Dir): { b: B; gain: number; moved: boolean } {
  const out = new Int8Array(16); let gain = 0, moved = false;
  for (const ln of LINES[d]) {
    const vals: number[] = []; for (const c of ln) if (b[c]) vals.push(b[c]);
    const res: number[] = [];
    for (let i = 0; i < vals.length; i++) { if (i + 1 < vals.length && vals[i] === vals[i + 1]) { res.push(vals[i] + 1); gain += 2 ** (vals[i] + 1); i++; } else res.push(vals[i]); }
    for (let j = 0; j < 4; j++) { const v = res[j] ?? 0; out[ln[j]] = v; if (v !== b[ln[j]]) moved = true; }
  }
  return { b: out, gain, moved };
}
const empties = (b: B) => { const e: number[] = []; for (let i = 0; i < 16; i++) if (!b[i]) e.push(i); return e; };
function evalBoard(b: B): number {
  let empty = 0, merges = 0, max = 0, maxAt = 0;
  for (let i = 0; i < 16; i++) { if (!b[i]) empty++; if (b[i] > max) { max = b[i]; maxAt = i; } }
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const v = b[r * 4 + c]; if (!v) continue; if (c < 3 && b[r * 4 + c + 1] === v) merges++; if (r < 3 && b[(r + 1) * 4 + c] === v) merges++; }
  // monotonic rows/columns towards the best corner
  let mono = -Infinity;
  for (const [rs, cs] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    let m = 0;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) { const a = b[r * 4 + (cs > 0 ? c : 3 - c)], z = b[r * 4 + (cs > 0 ? c + 1 : 2 - c)]; m -= Math.max(0, z - a); }
    for (let c = 0; c < 4; c++) for (let r = 0; r < 3; r++) { const a = b[(rs > 0 ? r : 3 - r) * 4 + c], z = b[(rs > 0 ? r + 1 : 2 - r) * 4 + c]; m -= Math.max(0, z - a); }
    mono = Math.max(mono, m);
  }
  const corner = [0, 3, 12, 15].includes(maxAt) ? max : 0;
  return 2.7 * empty + 1.0 * merges + 1.0 * mono + 1.0 * corner;
}
type Player = (b: B, rand: () => number) => Dir | null;
const legal = (b: B) => DIRS.filter((d) => slide(b, d).moved);
const random: Player = (b, rand) => { const l = legal(b); return l.length ? l[Math.floor(rand() * l.length)] : null; };
const corner: Player = (b) => (['down', 'left', 'right', 'up'] as Dir[]).find((d) => slide(b, d).moved) ?? null;
const greedy: Player = (b) => { let best: Dir | null = null, bv = -Infinity; for (const d of DIRS) { const s = slide(b, d); if (!s.moved) continue; const v = evalBoard(s.b); if (v > bv) { bv = v; best = d; } } return best; };
function bestAfter(b: B): number { let bv = -Infinity; for (const d of DIRS) { const s = slide(b, d); if (s.moved) bv = Math.max(bv, evalBoard(s.b)); } return bv === -Infinity ? -1000 : bv; }
function spawnValue(b: B, mode: 'chance' | 'enemy'): number {
  const e = empties(b); if (!e.length) return bestAfter(b);
  let acc = 0, worst = Infinity;
  for (const c of e) for (const [v, p] of [[1, 0.9], [2, 0.1]] as const) { const nb = b.slice() as B; nb[c] = v; const x = bestAfter(nb); acc += (p / e.length) * x; if (x < worst) worst = x; }
  return mode === 'chance' ? acc : worst;
}
const search = (mode: 'chance' | 'enemy'): Player => (b) => { let best: Dir | null = null, bv = -Infinity; for (const d of DIRS) { const s = slide(b, d); if (!s.moved) continue; const v = spawnValue(s.b, mode); if (v > bv) { bv = v; best = d; } } return best; };

function mulberry(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function play(player: Player, seed: number, cap = 20000) {
  const rand = mulberry(seed), pr = mulberry(seed ^ 0x9e3779b9);
  let b = new Int8Array(16) as B, score = 0, moves = 0;
  const put = () => { const e = empties(b); const c = e[Math.floor(rand() * e.length)]; b[c] = rand() < 0.9 ? 1 : 2; };
  put(); put();
  while (moves < cap) { const d = player(b, pr); if (!d) break; const s = slide(b, d); b = s.b; score += s.gain; moves++; put(); }
  let max = 0; for (const v of b) max = Math.max(max, v);
  return { max: 2 ** max, score, moves };
}

// Cross-check the fast slide against the game's own move() on random play (spawns copied from the game's state).
{
  const toB = (s: M2State) => { const b = new Int8Array(16) as B; for (const t of s.tiles) b[t.r * 4 + t.c] = Math.log2(t.v); return b; };
  let checked = 0;
  for (let seed = 1; seed <= 200; seed++) {
    let st = newGame(seed); const rand = mulberry(seed);
    for (let k = 0; k < 400; k++) {
      const d = DIRS[Math.floor(rand() * 4)];
      const mine = slide(toB(st), d), res = libMove(st, d);
      if (!res) { if (mine.moved) throw new Error('engine mismatch: lib says no move'); continue; }
      const after = toB(res.state); if (res.spawned !== null) { const t = res.state.tiles.find((x) => x.id === res.spawned)!; after[t.r * 4 + t.c] = 0; }
      if (!mine.moved || mine.gain !== res.gained || after.some((v, i) => v !== mine.b[i])) throw new Error(`engine mismatch at seed ${seed} move ${k}`);
      checked++; st = res.state; if (st.over) break;
    }
  }
  console.error(`engine check: ${checked} moves agree with src/lib/merge2048.ts`);
}

const SEEDS = 200;
const players: [string, Player][] = [['random', random], ['corner', corner], ['greedy', greedy], ['minimax', search('enemy')], ['expectimax', search('chance')]];
const sims = players.map(([id, p]) => {
  const t0 = Date.now();
  const rs = Array.from({ length: SEEDS }, (_, i) => play(p, i + 1));
  console.error(`${id}: ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  return { id, games: SEEDS, medianScore: Math.round(quant(rs.map((r) => r.score), 0.5)), medianMoves: Math.round(quant(rs.map((r) => r.moves), 0.5)),
    reach: Object.fromEntries([256, 512, 1024, 2048, 4096].map((t) => [t, reach(t, rs)])),
    maxDist: TOPS.map((t) => ({ max: t, pct: pct(rs.filter((r) => bucket(r.max) === t).length, rs.length) })) };
});

const data = {
  taken: new Date().toISOString().slice(0, 10),
  humans: { period: { from: meta.from, to: meta.to }, players: meta.players, games: games.length,
    medianScore: Math.round(quant(games.map((g) => g.score), 0.5)), medianMoves: Math.round(quant(games.map((g) => g.moves), 0.5)),
    reach: Object.fromEntries([256, 512, 1024, 2048, 4096].map((t) => [t, reach(t, games)])), maxDist: humanMax, fit },
  sims,
};
if (TS_OUT) writeData(TS_OUT, 'scripts/merge2048/nature.ts', 'M2_NATURE', data, `2048 challenge aggregates (game_results) and strategy simulations, taken ${data.taken}.`);
else console.log(JSON.stringify(data));
