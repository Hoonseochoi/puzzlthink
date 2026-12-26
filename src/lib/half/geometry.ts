// 퍼즐하프 (puzzle_half): the areas of a shape cut by a straight line. Pure and deterministic; the page, the shape tools
// and the tests use this file, and the server has the same sums in SQL (half_split in the migration …_puzzle_half.sql),
// in the same order on the same doubles, so both give the same number to the last digit (scripts/puzzle-half/server.trial.ts).
//
// A shape is a list of closed rings on a stage of STAGE × STAGE units, whole numbers. Outer rings run one way (positive
// signed area), holes the other way, so nothing here needs to know which is which, or how many pieces there are.
//
// The area on one side of the line through A and B: walk every edge P→Q, keep only the part on that side, and add
// ½·cross(P′−A, Q′−A). The sides that the cut itself adds lie on the line through A, so their cross product is 0 and they
// can be left out: no intersection points to sort, and holes, notches and separate pieces need no special case.
// For an edge that crosses the line the kept part is the fraction s/(s−s′) of the edge, and its cross product is that
// fraction of the whole edge's.
//
// To allow bent or freehand cuts later: replace `split` (a cut would become a path that enters and leaves the stage);
// everything above it only uses Split and `verdict`.

export type Pt = readonly [number, number];
/** One closed ring, flat: x0, y0, x1, y1, … (the last point is not repeated). */
export type Ring = readonly number[];
export type Rings = readonly Ring[];
/** The cut: any two points of the line, whole numbers. */
export type Cut = readonly [ax: number, ay: number, bx: number, by: number];

export const STAGE = 10000;
/** Points of a cut may lie this far outside the stage. */
export const REACH = 10000;
/** The two points must be at least this far apart, so that a rounded point cannot turn the line much. */
export const MIN_SPAN = 1000;
/** Shares are counted in thousandths of a percent: FULL = 100%. */
export const FULL = 100000;
const HALF = FULL / 2;

/** Twice the signed area. */
export function area2(rings: Rings): number {
  let sum = 0;
  for (const r of rings) for (let i = 0, n = r.length, x = r[n - 2], y = r[n - 1]; i < n; i += 2) { sum += x * r[i + 1] - r[i] * y; x = r[i]; y = r[i + 1]; }
  return sum;
}

export function validCut(cut: Cut): boolean {
  if (cut.length !== 4 || !cut.every((v) => Number.isInteger(v) && v >= -REACH && v <= STAGE + REACH)) return false;
  const dx = cut[2] - cut[0], dy = cut[3] - cut[1];
  return dx * dx + dy * dy >= MIN_SPAN * MIN_SPAN;
}

/** The same line, its points in the order that makes `left` the side on the left of the screen (the upper one of a level cut). */
export function tidy([ax, ay, bx, by]: Cut): Cut { return by < ay || (by === ay && bx > ax) ? [bx, by, ax, ay] : [ax, ay, bx, by]; }

export type Split = {
  /** twice the area on the left of A→B (seen with y pointing down: on the right hand) and on the other side */
  left: number; right: number;
  /** the left side's share in thousandths of a percent, 0 … FULL */
  share: number;
  /** how far the share is from half, thousandths of a percent */
  err: number;
};

/** The two areas. Whole-number shapes and cuts only (then every cross product below is exact). */
export function split(rings: Rings, [ax, ay, bx, by]: Cut): Split {
  const dx = bx - ax, dy = by - ay;
  let left = 0, right = 0;
  for (const r of rings) {
    const n = r.length;
    let px = r[n - 2] - ax, py = r[n - 1] - ay, sp = dx * py - dy * px;
    for (let i = 0; i < n; i += 2) {
      const qx = r[i] - ax, qy = r[i + 1] - ay, sq = dx * qy - dy * qx;
      const c = px * qy - qx * py;
      if (sp >= 0 && sq >= 0) left += c;
      else if (sp <= 0 && sq <= 0) right += c;
      else { const f = sp / (sp - sq); if (sp > 0) { left += c * f; right += c * (1 - f); } else { right += c * f; left += c * (1 - f); } }
      px = qx; py = qy; sp = sq;
    }
  }
  const share = Math.floor((left / (left + right)) * FULL + 0.5);
  return { left, right, share, err: Math.abs(share - HALF) };
}

/** A line that only grazes or misses the shape is no cut: both sides must read at least 0.1%. */
export const MIN_SIDE = 50;
export const isCut = (s: Split) => s.share >= MIN_SIDE && s.share <= FULL - MIN_SIDE;

/** Both shares as shown, tenths of a percent, adding up to 1000. The bigger side is rounded, so 50.0 : 50.0 is even. */
export function tenths(share: number): [left: number, right: number] {
  const big = Math.floor((HALF + Math.abs(share - HALF) + 50) / 100);
  return share >= HALF ? [big, 1000 - big] : [1000 - big, big];
}
export const pct = (t: number) => (t / 10).toFixed(1);
/** 98.4 for an average error of 0.8: how close to half, 0 … 100, in hundredths (err = thousandths of a percent). */
export const accuracy = (err: number) => Math.max(0, Math.floor((HALF - err) / 5 + 0.5)); // hundredths of a point
export const accText = (err: number) => (accuracy(err) / 100).toFixed(2);

/** Where the line runs inside the shape: pairs of points, in order along A→B (for the drawing only). */
export function chords(rings: Rings, [ax, ay, bx, by]: Cut): [Pt, Pt][] {
  const dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy, at: number[] = [];
  for (const r of rings) {
    const n = r.length;
    let px = r[n - 2], py = r[n - 1], sp = dx * (py - ay) - dy * (px - ax);
    for (let i = 0; i < n; i += 2) {
      const qx = r[i], qy = r[i + 1], sq = dx * (qy - ay) - dy * (qx - ax);
      if (sp >= 0 !== sq >= 0) { const f = sp / (sp - sq), x = px + (qx - px) * f, y = py + (qy - py) * f; at.push(((x - ax) * dx + (y - ay) * dy) / len2); }
      px = qx; py = qy; sp = sq;
    }
  }
  at.sort((a, b) => a - b);
  const out: [Pt, Pt][] = [];
  for (let i = 0; i + 1 < at.length; i += 2) if (at[i + 1] - at[i] > 1e-9) out.push([[ax + dx * at[i], ay + dy * at[i]], [ax + dx * at[i + 1], ay + dy * at[i + 1]]]);
  return out;
}

/** The centre of area of each side (for the drawing only): left, right. */
export function centres(rings: Rings, [ax, ay, bx, by]: Cut): [Pt, Pt] {
  const dx = bx - ax, dy = by - ay, m = [0, 0, 0, 0, 0, 0];
  const add = (k: number, x1: number, y1: number, x2: number, y2: number) => { const c = x1 * y2 - x2 * y1; m[k] += c; m[k + 1] += (x1 + x2) * c; m[k + 2] += (y1 + y2) * c; };
  for (const r of rings) {
    const n = r.length;
    let px = r[n - 2] - ax, py = r[n - 1] - ay, sp = dx * py - dy * px;
    for (let i = 0; i < n; i += 2) {
      const qx = r[i] - ax, qy = r[i + 1] - ay, sq = dx * qy - dy * qx;
      if (sp >= 0 && sq >= 0) add(0, px, py, qx, qy);
      else if (sp <= 0 && sq <= 0) add(3, px, py, qx, qy);
      else { const f = sp / (sp - sq), x = px + (qx - px) * f, y = py + (qy - py) * f; add(sp > 0 ? 0 : 3, px, py, x, y); add(sp > 0 ? 3 : 0, x, y, qx, qy); }
      px = qx; py = qy; sp = sq;
    }
  }
  // the sides along the cut pass through A, so they add nothing here either
  const at = (k: number): Pt => (m[k] ? [ax + m[k + 1] / (3 * m[k]), ay + m[k + 2] / (3 * m[k])] : [ax, ay]);
  return [at(0), at(3)];
}

/** The line at `angle` (radians) that halves the shape, by bisection, as a cut on whole numbers. */
export function halver(rings: Rings, angle: number): Cut {
  const c = Math.cos(angle), s = Math.sin(angle), mid = STAGE / 2, span = STAGE * 0.7;
  const line = (d: number): Cut => { const ox = mid - s * d, oy = mid + c * d; return [Math.round(ox - c * span), Math.round(oy - s * span), Math.round(ox + c * span), Math.round(oy + s * span)]; };
  let lo = -STAGE, hi = STAGE;
  for (let k = 0; k < 40; k++) { const d = (lo + hi) / 2; if (split(rings, line(d)).share > HALF) lo = d; else hi = d; }
  const a = line(lo), b = line(hi);
  return split(rings, a).err <= split(rings, b).err ? a : b;
}

/** Text form of a shape: rings apart by '|', numbers by ' '. Small, and what the pool and the repository keep. */
export const packRings = (rings: Rings) => rings.map((r) => r.join(' ')).join('|');
export const unpackRings = (s: string): number[][] => s.split('|').map((r) => r.split(' ').map(Number));

/** How good a cut is, for the word shown after it (err = thousandths of a percent). */
export const GRADES = ['perfect', 'superb', 'great', 'good', 'near', 'meh', 'bad', 'awful'] as const;
export type Grade = (typeof GRADES)[number];
const LIMITS = [50, 501, 1501, 3001, 6001, 12001, 25001];
export function gradeOf(err: number): Grade { const i = LIMITS.findIndex((l) => err < l); return GRADES[i < 0 ? 7 : i]; }
