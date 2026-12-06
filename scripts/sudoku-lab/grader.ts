// Human-style grader for classic sudoku (any size with rectangular boxes): solves with pencil marks, always using the
// simplest technique that makes progress, and reports the hardest technique the puzzle needed.
//
// Levels (simplest first):
//   1 full house / naked single   — a cell with one candidate left
//   2 hidden single               — a digit with one place left in a row, column or box
//   3 locked candidates           — pointing (box → line) and claiming (line → box)
//   4 pairs                       — naked pair / hidden pair
//   5 triples                     — naked triple / hidden triple
//   6 X-wing                      — one digit, two lines, the same two crossing lines
//   7 beyond                      — none of the above makes progress (needs swordfish, wings, chains, …)
import { classicGroups, pop, lowDigit } from './engine.ts';

export const TECHNIQUES = ['naked-single', 'hidden-single', 'locked-candidates', 'pairs', 'triples', 'x-wing', 'beyond'] as const;
export type Technique = (typeof TECHNIQUES)[number];

export type Grade = { level: number; technique: Technique; uses: Record<Technique, number>; solved: boolean };

export type TraceStep = { technique: Technique; cell?: number; digit?: number };

export function grade(givens: number[], size: number, boxR: number, boxC: number, trace?: TraceStep[]): Grade {
  const groups = classicGroups(size, boxR, boxC);
  const lines = groups.slice(0, 2 * size);
  const boxes = groups.slice(2 * size);
  const N = size * size;
  const all = (1 << (size + 1)) - 2;
  const peers: number[][] = Array.from({ length: N }, () => []);
  for (const g of groups) for (const a of g) for (const b of g) if (a !== b && !peers[a].includes(b)) peers[a].push(b);
  const val = givens.slice();
  const cand = new Array<number>(N).fill(0);
  for (let i = 0; i < N; i++) if (!val[i]) { let m = all; for (const p of peers[i]) if (val[p]) m &= ~(1 << val[p]); cand[i] = m; }
  const uses = Object.fromEntries(TECHNIQUES.map((t) => [t, 0])) as Record<Technique, number>;
  let level = 0;

  let current: Technique = 'naked-single';
  const place = (i: number, d: number) => {
    trace?.push({ technique: current, cell: i, digit: d });
    val[i] = d; cand[i] = 0;
    for (const p of peers[i]) cand[p] &= ~(1 << d);
  };
  const eliminate = (cells: number[], mask: number) => {
    let did = false;
    for (const c of cells) if (!val[c] && cand[c] & mask) { cand[c] &= ~mask; did = true; }
    return did;
  };

  const nakedSingle = () => {
    for (let i = 0; i < N; i++) if (!val[i] && pop(cand[i]) === 1) { place(i, lowDigit(cand[i])); return true; }
    return false;
  };
  const hiddenSingle = () => {
    for (const g of groups) for (let d = 1; d <= size; d++) {
      const b = 1 << d;
      let spot = -1, count = 0, placed = false;
      for (const c of g) { if (val[c] === d) { placed = true; break; } if (cand[c] & b) { spot = c; count++; } }
      if (!placed && count === 1) { place(spot, d); return true; }
    }
    return false;
  };
  const locked = () => {
    for (const box of boxes) for (const line of lines) {
      const inter = box.filter((c) => line.includes(c));
      if (!inter.length) continue;
      const boxRest = box.filter((c) => !inter.includes(c)), lineRest = line.filter((c) => !inter.includes(c));
      for (let d = 1; d <= size; d++) {
        const b = 1 << d;
        if (!inter.some((c) => cand[c] & b)) continue;
        // pointing: in this box, d only in the intersection → remove from the rest of the line
        if (!boxRest.some((c) => cand[c] & b || val[c] === d) && eliminate(lineRest, b)) return true;
        // claiming: in this line, d only in the intersection → remove from the rest of the box
        if (!lineRest.some((c) => cand[c] & b || val[c] === d) && eliminate(boxRest, b)) return true;
      }
    }
    return false;
  };
  const subsets = (k: number) => {
    for (const g of groups) {
      const empty = g.filter((c) => !val[c]);
      if (empty.length <= k) continue;
      // naked subset: k cells whose candidates together are k digits
      const combos = (arr: number[], kk: number, start = 0, acc: number[] = []): number[][] =>
        kk === 0 ? [acc] : arr.slice(start).flatMap((_, i) => combos(arr, kk - 1, start + i + 1, [...acc, arr[start + i]]));
      for (const cells of combos(empty, k)) {
        const u = cells.reduce((m, c) => m | cand[c], 0);
        if (pop(u) === k && eliminate(empty.filter((c) => !cells.includes(c)), u)) return true;
      }
      // hidden subset: k digits that fit only in the same k cells
      const missing: number[] = [];
      for (let d = 1; d <= size; d++) if (!g.some((c) => val[c] === d)) missing.push(d);
      for (const ds of combos(missing, k)) {
        const mask = ds.reduce((m, d) => m | (1 << d), 0);
        const where = empty.filter((c) => cand[c] & mask);
        if (where.length === k && ds.every((d) => where.some((c) => cand[c] & (1 << d)))) {
          let did = false;
          for (const c of where) if (cand[c] & ~mask) { cand[c] &= mask; did = true; }
          if (did) return true;
        }
      }
    }
    return false;
  };
  const xWing = () => {
    for (const [base, cover] of [[lines.slice(0, size), lines.slice(size)], [lines.slice(size), lines.slice(0, size)]]) {
      for (let d = 1; d <= size; d++) {
        const b = 1 << d;
        const spots = base.map((line) => line.map((c, idx) => (cand[c] & b ? idx : -1)).filter((x) => x >= 0));
        for (let i = 0; i < size; i++) for (let j = i + 1; j < size; j++) {
          const a = spots[i], c = spots[j];
          if (a.length !== 2 || c.length !== 2 || a[0] !== c[0] || a[1] !== c[1]) continue;
          const keep = new Set([...base[i], ...base[j]]);
          const rest = [...cover[a[0]], ...cover[a[1]]].filter((x) => !keep.has(x));
          if (eliminate(rest, b)) return true;
        }
      }
    }
    return false;
  };

  const steps: [number, Technique, () => boolean][] = [
    [1, 'naked-single', nakedSingle], [2, 'hidden-single', hiddenSingle], [3, 'locked-candidates', locked],
    [4, 'pairs', () => subsets(2)], [5, 'triples', () => subsets(3)], [6, 'x-wing', xWing],
  ];
  for (;;) {
    if (val.every((v) => v)) return { level, technique: TECHNIQUES[Math.max(0, level - 1)], uses, solved: true };
    let progressed = false;
    for (const [lv, name, fn] of steps) {
      current = name;
      if (fn()) { if (lv > 2) trace?.push({ technique: name }); uses[name]++; level = Math.max(level, lv); progressed = true; break; }
    }
    if (!progressed) { uses.beyond++; return { level: 7, technique: 'beyond', uses, solved: false }; }
  }
}
