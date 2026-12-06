// The fourteen variants of 스도쿠 연구소: how each one's rules become a `Spec`, and how a random instance is drawn
// (random solution grid first, then the variant's clues read off that grid). Used by examples.ts and stats.ts.
import {
  type Rng, type Spec, type Cage, type Arrow, type Pair,
  classicGroups, rowsCols, regionGroups, boxRegion, diagonals, windows, neighbours4, neighbours8, adjacentPairs,
  randomGrid, sandwichSum, relHolds,
} from './engine.ts';

export const VARIANT_IDS = ['classic', 'mini', 'killer', 'jigsaw', 'x', 'windoku', 'sandwich', 'thermo', 'arrow', 'kropki', 'consecutive', 'odd-even', 'samurai', 'inequality'] as const;
export type VariantId = (typeof VARIANT_IDS)[number];

/** What the page draws (src/content/sudoku-lab/types.ts `GridFig`). Cells are r * cols + c. */
export type Fig = {
  rows: number; cols: number;
  /** Region id per cell for thick borders; -1 = void. */
  regions: number[];
  givens: string; solution: string;
  cages?: Cage[]; thermos?: number[][]; arrows?: Arrow[];
  dots?: { a: number; b: number; color: 'w' | 'b' }[];
  bars?: { a: number; b: number }[];
  ineq?: { a: number; b: number; lt: boolean }[];
  even?: number[]; diagonals?: boolean; windows?: number[];
  sandwich?: { rows: (number | null)[]; cols: (number | null)[] };
};

export type Built = { spec: Spec; solution: number[]; fig: Omit<Fig, 'givens' | 'solution'> };

const base = (size: number, boxR: number, boxC: number): Spec => ({
  rows: size, cols: size, n: size, active: Array(size * size).fill(true), groups: classicGroups(size, boxR, boxC), givens: Array(size * size).fill(0),
});

export function buildClassic(r: Rng, size = 9, boxR = 3, boxC = 3): Built | null {
  const spec = base(size, boxR, boxC);
  const solution = randomGrid(spec, r);
  return solution && { spec, solution, fig: { rows: size, cols: size, regions: boxRegion(size, boxR, boxC) } };
}

export function buildX(r: Rng): Built | null {
  const spec = base(9, 3, 3);
  spec.groups.push(...diagonals(9));
  const solution = randomGrid(spec, r);
  return solution && { spec, solution, fig: { rows: 9, cols: 9, regions: boxRegion(9, 3, 3), diagonals: true } };
}

export function buildWindoku(r: Rng): Built | null {
  const spec = base(9, 3, 3);
  spec.groups.push(...windows());
  const solution = randomGrid(spec, r);
  return solution && { spec, solution, fig: { rows: 9, cols: 9, regions: boxRegion(9, 3, 3), windows: windows().flat() } };
}

/** Is the set of cells of region `id` connected (4-neighbours)? */
function connected(region: number[], id: number) {
  const cells = region.map((x, i) => (x === id ? i : -1)).filter((i) => i >= 0);
  if (!cells.length) return true;
  const seen = new Set([cells[0]]), stack = [cells[0]];
  while (stack.length) { const c = stack.pop()!; for (const nb of neighbours4(9, 9, c)) if (region[nb] === id && !seen.has(nb)) { seen.add(nb); stack.push(nb); } }
  return seen.size === cells.length;
}

/** A random jigsaw layout: start from the 3×3 boxes and swap border cells between neighbouring regions `swaps` times. */
export function randomRegions(r: Rng, swaps: number): number[] {
  const region = boxRegion(9, 3, 3);
  let done = 0, tries = 0;
  while (done < swaps && tries < swaps * 200) {
    tries++;
    const a = r.int(81);
    const nbA = neighbours4(9, 9, a).filter((x) => region[x] !== region[a]);
    if (!nbA.length) continue;
    const B = region[nbA[r.int(nbA.length)]], A = region[a];
    // a cell of B that touches A (not a itself's neighbour requirement): swap a→B and b→A
    const bs = region.map((x, i) => (x === B && neighbours4(9, 9, i).some((y) => region[y] === A) ? i : -1)).filter((i) => i >= 0 && i !== a);
    if (!bs.length) continue;
    const b = bs[r.int(bs.length)];
    region[a] = B; region[b] = A;
    if (connected(region, A) && connected(region, B)) done++;
    else { region[a] = A; region[b] = B; }
  }
  return region;
}

export function buildJigsaw(r: Rng, swaps = 40, maxNodes = 200000): Built | null {
  const regions = randomRegions(r, swaps);
  const spec: Spec = { rows: 9, cols: 9, n: 9, active: Array(81).fill(true), groups: [...rowsCols(9), ...regionGroups(regions)], givens: Array(81).fill(0) };
  const solution = randomGrid(spec, r, maxNodes);
  return solution && { spec, solution, fig: { rows: 9, cols: 9, regions } };
}

/** Partition the grid into cages of 1–5 cells with no repeated digit, then use their sums. */
export function buildKiller(r: Rng): Built | null {
  const b = buildClassic(r);
  if (!b) return null;
  const sol = b.solution;
  const id = Array(81).fill(-1);
  const cages: number[][] = [];
  for (const c of r.shuffle(Array.from({ length: 81 }, (_, i) => i))) {
    if (id[c] >= 0) continue;
    const target = [2, 2, 3, 3, 3, 4, 4, 5][r.int(8)];
    const cage = [c];
    let mask = 1 << sol[c];
    id[c] = cages.length;
    while (cage.length < target) {
      const opts = [...new Set(cage.flatMap((x) => neighbours4(9, 9, x)))].filter((x) => id[x] < 0 && !(mask & (1 << sol[x])));
      if (!opts.length) break;
      const x = opts[r.int(opts.length)];
      cage.push(x); id[x] = cages.length; mask |= 1 << sol[x];
    }
    cages.push(cage);
  }
  // fold single cells into a neighbouring cage when the digit fits
  for (let k = 0; k < cages.length; k++) {
    if (cages[k].length !== 1) continue;
    const c = cages[k][0];
    const host = neighbours4(9, 9, c).map((x) => id[x]).find((h) => h !== k && cages[h].length < 5 && cages[h].every((x) => sol[x] !== sol[c]));
    if (host === undefined) continue;
    cages[host].push(c); id[c] = host; cages[k] = [];
  }
  const list = cages.filter((cg) => cg.length).map((cells) => ({ cells: cells.sort((x, y) => x - y), sum: cells.reduce((s, x) => s + sol[x], 0) }));
  const spec: Spec = { ...b.spec, groups: [...b.spec.groups, ...list.map((cg) => cg.cells)], cages: list };
  return { spec, solution: sol, fig: { ...b.fig, cages: list } };
}

/** Thermometers: orthogonal paths of rising digits, 3–6 cells, read off the solution. */
export function buildThermo(r: Rng, count = 9): Built | null {
  const b = buildClassic(r);
  if (!b) return null;
  const sol = b.solution, used = new Set<number>(), thermos: number[][] = [];
  for (let tries = 0; tries < 400 && thermos.length < count; tries++) {
    const start = r.int(81);
    if (used.has(start) || sol[start] > 4) continue;
    const path = [start], target = 3 + r.int(4);
    while (path.length < target) {
      const last = path[path.length - 1];
      const opts = neighbours4(9, 9, last).filter((x) => !used.has(x) && !path.includes(x) && sol[x] > sol[last]);
      if (!opts.length) break;
      path.push(opts[r.int(opts.length)]);
    }
    if (path.length < 3) continue;
    path.forEach((x) => used.add(x));
    thermos.push(path);
  }
  return { spec: { ...b.spec, thermos }, solution: sol, fig: { ...b.fig, thermos } };
}

/** Arrows: a circle and a 2–3 cell path (king steps) whose digits add up to the circle's digit. */
export function buildArrow(r: Rng, count = 9): Built | null {
  const b = buildClassic(r);
  if (!b) return null;
  const sol = b.solution, used = new Set<number>(), arrows: Arrow[] = [];
  for (let tries = 0; tries < 600 && arrows.length < count; tries++) {
    const circle = r.int(81);
    if (used.has(circle) || sol[circle] < 3) continue;
    const len = 2 + r.int(2);
    let found: number[] | null = null;
    const dfs = (path: number[], s: number) => {
      if (found) return;
      if (path.length === len) { if (s === sol[circle]) found = path.slice(); return; }
      const from = path.length ? path[path.length - 1] : circle;
      for (const x of r.shuffle(neighbours8(9, 9, from))) {
        if (x === circle || used.has(x) || path.includes(x) || s + sol[x] > sol[circle]) continue;
        path.push(x); dfs(path, s + sol[x]); path.pop();
      }
    };
    dfs([], 0);
    if (!found) continue;
    const path: number[] = found;
    used.add(circle); path.forEach((x) => used.add(x));
    arrows.push({ circle, path });
  }
  return { spec: { ...b.spec, arrows }, solution: sol, fig: { ...b.fig, arrows } };
}

/** Kropki, all dots shown: white = consecutive, black = one is double the other (1–2 is drawn black), no dot = neither. */
export function buildKropki(r: Rng): Built | null {
  const b = buildClassic(r);
  if (!b) return null;
  const sol = b.solution, pairs: Pair[] = [], dots: NonNullable<Fig['dots']> = [];
  for (const [a, c] of adjacentPairs(9, 9)) {
    if (relHolds('ratio2', sol[a], sol[c])) { pairs.push({ a, b: c, rel: 'ratio2' }); dots.push({ a, b: c, color: 'b' }); }
    else if (relHolds('diff1', sol[a], sol[c])) { pairs.push({ a, b: c, rel: 'diff1' }); dots.push({ a, b: c, color: 'w' }); }
    else pairs.push({ a, b: c, rel: 'none' });
  }
  return { spec: { ...b.spec, pairs }, solution: sol, fig: { ...b.fig, dots } };
}

/** Consecutive, all bars shown: a bar = the two digits differ by 1; no bar = they do not. */
export function buildConsecutive(r: Rng): Built | null {
  const b = buildClassic(r);
  if (!b) return null;
  const sol = b.solution, pairs: Pair[] = [], bars: NonNullable<Fig['bars']> = [];
  for (const [a, c] of adjacentPairs(9, 9)) {
    if (Math.abs(sol[a] - sol[c]) === 1) { pairs.push({ a, b: c, rel: 'diff1' }); bars.push({ a, b: c }); }
    else pairs.push({ a, b: c, rel: 'notdiff1' });
  }
  return { spec: { ...b.spec, pairs }, solution: sol, fig: { ...b.fig, bars } };
}

const EVEN = 0b0101010100, ODD = 0b1010101010;
/** Odd/even: every even cell is shaded. */
export function buildOddEven(r: Rng): Built | null {
  const b = buildClassic(r);
  if (!b) return null;
  const sol = b.solution;
  return { spec: { ...b.spec, allow: sol.map((d) => (d % 2 ? ODD : EVEN)) }, solution: sol, fig: { ...b.fig, even: sol.map((d, i) => (d % 2 ? -1 : i)).filter((i) => i >= 0) } };
}

/** Greater-than sudoku: a sign between every two neighbouring cells of the same box. */
export function buildInequality(r: Rng): Built | null {
  const b = buildClassic(r);
  if (!b) return null;
  const sol = b.solution, box = b.fig.regions, pairs: Pair[] = [], ineq: NonNullable<Fig['ineq']> = [];
  for (const [a, c] of adjacentPairs(9, 9)) {
    if (box[a] !== box[c]) continue;
    const lt = sol[a] < sol[c];
    ineq.push({ a, b: c, lt });
    pairs.push(lt ? { a, b: c, rel: 'lt' } : { a: c, b: a, rel: 'lt' });
  }
  return { spec: { ...b.spec, pairs }, solution: sol, fig: { ...b.fig, ineq } };
}

/** Sandwich: for each row and column, the sum of the digits between its 1 and its 9. */
export function buildSandwich(r: Rng): Built | null {
  const b = buildClassic(r);
  if (!b) return null;
  const sol = b.solution;
  const lines = rowsCols(9);
  const sums = lines.map((l) => sandwichSum(l.map((c) => sol[c])));
  return {
    spec: { ...b.spec, sandwiches: lines.map((line, k) => ({ line, sum: sums[k] })) }, solution: sol,
    fig: { ...b.fig, sandwich: { rows: sums.slice(0, 9), cols: sums.slice(9) } },
  };
}

/** Samurai (gattai-5): five 9×9 grids in a 21×21 frame; the centre grid shares a corner box with each of the others. */
export const SAMURAI_OFFSETS: [number, number][] = [[0, 0], [0, 12], [12, 0], [12, 12], [6, 6]];
export function samuraiSpec(): Spec {
  const S = 21, active = Array(S * S).fill(false), groups: number[][] = [];
  for (const [or, oc] of SAMURAI_OFFSETS) {
    groups.push(...classicGroups(9, 3, 3, or, oc, S));
    for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) active[(or + r) * S + oc + c] = true;
  }
  return { rows: S, cols: S, n: 9, active, groups, givens: Array(S * S).fill(0) };
}
export function buildSamurai(r: Rng): Built | null {
  const spec = samuraiSpec();
  const solution = randomGrid(spec, r, 500000);
  const regions = Array.from({ length: 441 }, (_, i) => (spec.active[i] ? Math.floor(Math.floor(i / 21) / 3) * 7 + Math.floor((i % 21) / 3) : -1));
  return solution && { spec, solution, fig: { rows: 21, cols: 21, regions } };
}

export function buildMini(r: Rng, size: 4 | 6): Built | null {
  return size === 4 ? buildClassic(r, 4, 2, 2) : buildClassic(r, 6, 2, 3);
}

export const BUILDERS: Record<VariantId, (r: Rng) => Built | null> = {
  classic: (r) => buildClassic(r), mini: (r) => buildMini(r, 6), killer: buildKiller, jigsaw: (r) => buildJigsaw(r), x: buildX,
  windoku: buildWindoku, sandwich: buildSandwich, thermo: (r) => buildThermo(r), arrow: (r) => buildArrow(r), kropki: buildKropki,
  consecutive: buildConsecutive, 'odd-even': buildOddEven, samurai: buildSamurai, inequality: buildInequality,
};

export const toStr = (v: number[], active: boolean[]) => v.map((d, i) => (active[i] ? (d ? String(d) : '.') : '#')).join('');
