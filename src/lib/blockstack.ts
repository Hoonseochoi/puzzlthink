// 블록쌓기 (Block Stack): stack coloured cubes on an n×n base so the build matches the views drawn from above,
// the front, the back, the left and the right. Each view shows, per cell, the colour of the first cube seen from
// that side, or nothing.
//
// Rules on top of the plain views:
// - 블록 수: the board says how many cubes the build has (and how many of them are glass). With the views this
//   leaves exactly one build; the generator keeps a board only when the solver below finds that one and no other.
// - Two modes. 기본: coloured cubes only, and a challenge map is two boards solved back to back (one clock).
//   유리 블록: one board with 1–2 clear cubes that no view shows (you see what is behind or under them). A glass cube
//   is never the top of its stack, so it always holds something up — a cube floating in a view gives it away.
// - The solver and the views also handle a hidden side view (`hidden`), unused for now; a board with no build at all
//   (a future 「불가능」 call) fits the same model, since `countSolutions` simply returns 0.
//
// A build is a flat array: index z·n² + r·n + c (z = 0 on the ground; r = 0 the back row, r = n-1 the front row;
// c = 0 the left column). Values: 0 empty, 1…8 a colour, 9 glass.
// Self-contained (no imports) so `scripts/logic-pool.ts` and `scripts/blockstack/check.ts` can run it in Node.

/** The board size of the challenge (one line to change: 6 works too, with taller stacks). */
export const BLOCK_SIZE = 5;
export const BLOCKSTACK_SIZES = [3, 4, BLOCK_SIZE] as const;
export const BLOCKSTACK_CHALLENGE_SIZE = BLOCK_SIZE;
export type BlockMode = 'base' | 'glass';
/** Boards per map: 기본 two in a row, 유리 블록 one. */
export const PARTS: Record<BlockMode, number> = { base: 2, glass: 1 };
export const GLASS = 9;

export const SIDE_FACES = ['front', 'right', 'back', 'left'] as const;
export type SideFace = (typeof SIDE_FACES)[number];
export type Face = 'top' | SideFace;
export const FACES: Face[] = ['top', 'front', 'right', 'back', 'left'];

/** Per size: base n×n, highest stack, colours used. Glass comes from the mode (see generateSet). */
export type Preset = { n: number; height: number; colours: number };
export const presetOf = (size: number): Preset => ({ n: size, height: size >= 5 ? 4 : 3, colours: size >= 5 ? 6 : size + 1 });

/**
 * Views. `top[r·n + c]`; side views `[z·n + j]` with z = 0 at the bottom and j = 0 at the viewer's left:
 * front j = c, back j = n-1-c, left j = r, right j = n-1-r.
 */
export type Views = Record<Face, number[]>;
export type BlockStackPuzzle = { size: number; height: number; colours: number; views: Views; hidden: SideFace | null; blocks: number; glass: number };

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const solid = (v: number) => v !== 0 && v !== GLASS;

/** What each side sees of a build. Glass is never seen: the view goes on to the next cube. */
export function viewsOf(n: number, height: number, build: ArrayLike<number>): Views {
  const nn = n * n;
  const top = new Array<number>(nn).fill(0);
  const front = new Array<number>(n * height).fill(0), back = front.slice(), left = front.slice(), right = front.slice();
  for (let i = 0; i < nn; i++) for (let z = height - 1; z >= 0; z--) if (solid(build[z * nn + i])) { top[i] = build[z * nn + i]; break; }
  for (let z = 0; z < height; z++) {
    for (let c = 0; c < n; c++) {
      for (let r = n - 1; r >= 0; r--) { const v = build[z * nn + r * n + c]; if (solid(v)) { front[z * n + c] = v; break; } }
      for (let r = 0; r < n; r++) { const v = build[z * nn + r * n + c]; if (solid(v)) { back[z * n + (n - 1 - c)] = v; break; } }
    }
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) { const v = build[z * nn + r * n + c]; if (solid(v)) { left[z * n + r] = v; break; } }
      for (let c = n - 1; c >= 0; c--) { const v = build[z * nn + r * n + c]; if (solid(v)) { right[z * n + (n - 1 - r)] = v; break; } }
    }
  }
  return { top, front, back, left, right };
}

export const heightAt = (n: number, height: number, build: ArrayLike<number>, cell: number) => {
  let h = 0;
  while (h < height && build[h * n * n + cell]) h++;
  return h;
};

export const countBlocks = (build: ArrayLike<number>) => {
  let blocks = 0, glass = 0;
  for (let i = 0; i < build.length; i++) if (build[i]) { blocks++; if (build[i] === GLASS) glass++; }
  return { blocks, glass };
};

/** Problems with the build itself (not the views): a gap under a cube, or glass on top of a stack. */
export function buildFaults(n: number, height: number, build: ArrayLike<number>): { floating: number[]; glassTop: number[] } {
  const nn = n * n, floating: number[] = [], glassTop: number[] = [];
  for (let i = 0; i < nn; i++) {
    let top = -1;
    for (let z = 0; z < height; z++) if (build[z * nn + i]) { if (z > 0 && !build[(z - 1) * nn + i]) floating.push(i); top = z; }
    if (top >= 0 && build[top * nn + i] === GLASS) glassTop.push(i);
  }
  return { floating, glassTop };
}

const sameView = (a: number[], b: number[]) => a.length === b.length && a.every((v, i) => v === b[i]);

/** Which shown views the build already matches. The hidden face counts as matched. */
export function faceMatches(p: BlockStackPuzzle, build: ArrayLike<number>): Record<Face, boolean> {
  const mine = viewsOf(p.size, p.height, build);
  const out = {} as Record<Face, boolean>;
  for (const f of FACES) out[f] = f === p.hidden || sameView(mine[f], p.views[f]);
  return out;
}

/** Solved: every shown view matches, the cube and glass counts are right, nothing floats and no glass is on top. */
export function isSolved(p: BlockStackPuzzle, build: ArrayLike<number>): boolean {
  if (build.length !== p.size * p.size * p.height) return false;
  const { blocks, glass } = countBlocks(build);
  if (blocks !== p.blocks || glass !== p.glass) return false;
  const faults = buildFaults(p.size, p.height, build);
  if (faults.floating.length || faults.glassTop.length) return false;
  const m = faceMatches(p, build);
  return FACES.every((f) => m[f]);
}

/**
 * Number of builds (heights, which cubes are glass, and every cube's colour) that fit the shown views and the counts,
 * stopping at `limit`. A cube no view sees could be any colour, so such builds count many times over.
 * `budget`: most search steps before giving up, answering `limit` (= "not unique"); a step count, so the result is the
 * same on every machine. The generator uses it to skip boards that would take long to check.
 */
export function countSolutions(p: BlockStackPuzzle, limit = 2, onFound?: (build: number[]) => void, budget = Infinity): number {
  const n = p.size, H = p.height, nn = n * n, K = p.colours;
  const { top: T, front: F, back: B, left: L, right: R } = p.views;
  const showF = p.hidden !== 'front', showB = p.hidden !== 'back', showL = p.hidden !== 'left', showR = p.hidden !== 'right';
  // Where a coloured cube may stand at all: no shown side view may be empty on its line of sight.
  const allowed = new Uint8Array(nn * H);
  for (let z = 0; z < H; z++) for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    allowed[z * nn + r * n + c] = +((!showF || F[z * n + c] !== 0) && (!showB || B[z * n + n - 1 - c] !== 0) && (!showL || L[z * n + r] !== 0) && (!showR || R[z * n + n - 1 - r] !== 0));
  }
  // Cells front row first (r = n-1 … 0), left to right: front and left sight lines are settled when a cell is placed.
  const order: number[] = [];
  for (let r = n - 1; r >= 0; r--) for (let c = 0; c < n; c++) order.push(r * n + c);
  const hMax = new Array<number>(nn).fill(0), hMin = new Array<number>(nn).fill(0);
  for (let i = 0; i < nn; i++) {
    if (!T[i]) continue;
    hMin[i] = 1;
    for (let h = H; h >= 1; h--) if (allowed[(h - 1) * nn + i]) { hMax[i] = h; break; }
    if (!hMax[i]) return 0;
  }
  const sufMax = new Array<number>(nn + 1).fill(0), sufMin = new Array<number>(nn + 1).fill(0);
  for (let k = nn - 1; k >= 0; k--) { sufMax[k] = sufMax[k + 1] + hMax[order[k]]; sufMin[k] = sufMin[k + 1] + hMin[order[k]]; }

  const FREE = -1;
  const col = new Int8Array(nn * H); // 0 none, GLASS, colour, or FREE (a coloured cube no view has fixed yet)
  const frontSeen = new Uint8Array(n * H); // [c·H + z]: a coloured cube already stands in front
  const backCand = new Int32Array(n * H).fill(-1); // [c·H + z]: the last coloured cube placed (the back view's first)
  const leftSeen = new Uint8Array(H), rightCand = new Int32Array(H).fill(-1);
  let total = 0, steps = 0;

  const dfs = (k: number, blocks: number, glass: number) => {
    if (total >= limit) return;
    if (++steps > budget) { total = limit; return; }
    if (blocks + sufMin[k] > p.blocks || blocks + sufMax[k] < p.blocks) return;
    if (k === nn) {
      if (glass !== p.glass) return;
      let free = 0;
      for (let j = 0; j < nn * H; j++) if (col[j] === FREE) free++;
      if (!free && onFound) onFound(Array.from(col));
      total += free ? Math.min(limit, K ** free) : 1;
      return;
    }
    const i = order[k], r = Math.floor(i / n), c = i % n;
    const rowStart = c === 0, rowEnd = c === n - 1, colEnd = r === 0;
    if (rowStart) { leftSeen.fill(0); rightCand.fill(-1); }
    const hs: number[] = [];
    if (!T[i]) hs.push(0); else for (let h = 1; h <= hMax[i]; h++) if (allowed[(h - 1) * nn + i]) hs.push(h);
    const glassLeft = p.glass - glass;
    for (const h of hs) {
      // Glass: wherever a coloured cube is not allowed below the top it must be glass; elsewhere glass is optional.
      const forced: number[] = [], optional: number[] = [];
      for (let z = 0; z < h - 1; z++) (allowed[z * nn + i] ? optional : forced).push(z);
      if (forced.length > glassLeft) continue;
      const room = Math.min(glassLeft - forced.length, optional.length);
      const masks: number[] = [];
      for (let m = 0; m < 1 << optional.length; m++) {
        let bits = 0;
        for (let x = m; x; x &= x - 1) bits++;
        if (bits <= room) masks.push(m);
      }
      for (const m of masks) {
        const isGlass = new Uint8Array(H);
        for (const z of forced) isGlass[z] = 1;
        optional.forEach((z, b) => { if (m & (1 << b)) isGlass[z] = 1; });
        // Colours from the views that see each coloured cube: top (its top cube), front, left.
        let ok = true, g = 0;
        const want = new Int8Array(h);
        for (let z = 0; z < h && ok; z++) {
          if (isGlass[z]) { want[z] = GLASS; g++; continue; }
          let cv = z === h - 1 ? T[i] : 0;
          if (showF && !frontSeen[c * H + z]) { const f = F[z * n + c]; if (cv && cv !== f) ok = false; cv = f; }
          if (showL && !leftSeen[z]) { const l = L[z * n + r]; if (cv && cv !== l) ok = false; cv = l; }
          want[z] = cv || FREE;
        }
        if (!ok) continue;
        // Place.
        const saved = { fs: frontSeen.slice(), bc: backCand.slice(), ls: leftSeen.slice(), rc: rightCand.slice() };
        for (let z = 0; z < h; z++) {
          col[z * nn + i] = want[z];
          if (want[z] !== GLASS) { frontSeen[c * H + z] = 1; leftSeen[z] = 1; backCand[c * H + z] = z * nn + i; rightCand[z] = z * nn + i; }
        }
        const fixed: number[] = []; // FREE cubes the right / back views fixed here, undone after
        const settle = (j: number, target: number) => {
          if (j < 0) return target === 0;
          if (target === 0) return false;
          if (col[j] === FREE) { col[j] = target; fixed.push(j); return true; }
          return col[j] === target;
        };
        let good = true;
        if (rowEnd) for (let z = 0; z < H && good; z++) {
          if (showL && L[z * n + r] !== 0 && !leftSeen[z]) good = false;
          if (good && showR) good = settle(rightCand[z], R[z * n + n - 1 - r]);
        }
        if (colEnd) for (let z = 0; z < H && good; z++) {
          if (showF && F[z * n + c] !== 0 && !frontSeen[c * H + z]) good = false;
          if (good && showB) good = settle(backCand[c * H + z], B[z * n + n - 1 - c]);
        }
        if (good) dfs(k + 1, blocks + h, glass + g);
        for (const j of fixed) col[j] = FREE;
        for (let z = 0; z < h; z++) col[z * nn + i] = 0;
        frontSeen.set(saved.fs); backCand.set(saved.bc); leftSeen.set(saved.ls); rightCand.set(saved.rc);
        if (total >= limit) return;
      }
    }
  };
  dfs(0, 0, 0);
  return total;
}

/** Coloured cubes that no shown view sees (their colour could be anything). */
export function hiddenCubes(n: number, height: number, build: ArrayLike<number>, hidden: SideFace | null): number[] {
  const nn = n * n, out: number[] = [];
  for (let z = 0; z < height; z++) for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const j = z * nn + r * n + c;
    if (!solid(build[j])) continue;
    const clear = (cells: number[]) => cells.every((x) => !solid(build[z * nn + x]));
    const range = (a: number, b: number, f: (k: number) => number) => { const o: number[] = []; for (let k = a; k < b; k++) o.push(f(k)); return o; };
    const isTop = z === height - 1 || !build[(z + 1) * nn + r * n + c] || ![...Array(height - z - 1)].some((_, d) => solid(build[(z + 1 + d) * nn + r * n + c]));
    const seen = isTop
      || (hidden !== 'front' && clear(range(r + 1, n, (k) => k * n + c)))
      || (hidden !== 'back' && clear(range(0, r, (k) => k * n + c)))
      || (hidden !== 'left' && clear(range(0, c, (k) => r * n + k)))
      || (hidden !== 'right' && clear(range(c + 1, n, (k) => r * n + k)));
    if (!seen) out.push(j);
  }
  return out;
}

/** The one build of a board (null if it has none, or more than one). */
export function solveOne(p: BlockStackPuzzle): number[] | null {
  let found: number[] | null = null;
  return countSolutions(p, 2, (b) => { found = b; }) === 1 ? found : null;
}

export type Generated = { puzzle: BlockStackPuzzle; answer: number[] };
/** Search steps the generator allows for its one-answer check (boards needing more are skipped). */
const GEN_BUDGET = 60_000;

/** A board for (size, seed, glass cubes): random stacks, kept only if the views and counts allow exactly one build. */
export function generate(size: number, seed: number, glassCount = 0): Generated {
  const pre = presetOf(size);
  const n = pre.n, H = pre.height, nn = n * n;
  const rand = rng((seed ^ (size * 0x9e3779b1)) >>> 0);
  const pickInt = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1));
  let best: Generated | null = null;
  for (let attempt = 0; attempt < 4000; attempt++) {
    const heights = new Array<number>(nn).fill(0);
    for (let i = 0; i < nn; i++) {
      const x = rand();
      heights[i] = x < 0.16 ? 0 : x < 0.4 ? 1 : pickInt(1, H);
    }
    if (Math.max(...heights) < H) heights[pickInt(0, nn - 1)] = H;
    const build = new Array<number>(nn * H).fill(0);
    for (let i = 0; i < nn; i++) for (let z = 0; z < heights[i]; z++) build[z * nn + i] = pickInt(1, pre.colours);
    // Glass under something, in place of a coloured cube.
    const spots: number[] = [];
    for (let i = 0; i < nn; i++) for (let z = 0; z < heights[i] - 1; z++) spots.push(z * nn + i);
    if (spots.length < glassCount) continue;
    for (let g = 0; g < glassCount; g++) {
      const k = pickInt(0, spots.length - 1);
      build[spots[k]] = GLASS;
      spots.splice(k, 1);
    }
    const hidden: SideFace | null = null;
    if (hiddenCubes(n, H, build, hidden).length) continue;
    const used = new Set(build.filter(solid));
    if (used.size < Math.min(pre.colours, 4)) continue;
    const { blocks, glass } = countBlocks(build);
    const puzzle: BlockStackPuzzle = { size: n, height: H, colours: pre.colours, views: viewsOf(n, H, build), hidden, blocks, glass };
    if (countSolutions(puzzle, 2, undefined, GEN_BUDGET) !== 1) continue;
    best = { puzzle, answer: build };
    break;
  }
  if (!best) throw new Error(`blockstack: no board for ${size}/${seed}`);
  return best;
}

/** Glass cubes on a 유리 블록 board: 1 or 2 on 5×5 (by seed), 1 on smaller boards. */
export const glassFor = (mode: BlockMode, size: number, seed: number) => (mode === 'base' ? 0 : size >= 5 ? 1 + (rng(seed ^ 0x51a55)() < 0.5 ? 1 : 0) : 1);

/** A map: its boards, solved in order. Each part has its own seed drawn from the map's. */
export function generateSet(mode: BlockMode, size: number, seed: number): Generated[] {
  const glass = glassFor(mode, size, seed);
  return Array.from({ length: PARTS[mode] }, (_, k) => generate(size, k ? (Math.imul(seed, 0x2c1b3c6d) + k * 0x9e37) >>> 0 : seed, glass));
}

/** Pool / server form: per board the answer build as digits, `|`, the hidden face (`-` for none); boards joined by `;`. */
export const encodePool = (set: Generated[]) => set.map((g) => `${g.answer.join('')}|${g.puzzle.hidden ?? '-'}`).join(';');
export const encodeBuild = (build: ArrayLike<number>) => Array.from(build, (v) => String(v)).join('');
