// eslint-disable-next-line @typescript-eslint/ban-ts-comment -- run by node itself, whose imports carry .ts
// @ts-nocheck
// 컬러 잇기 boards bigger than the site's 5–7 (for 지역대전 cells): 9×9 and up. The game's own generator cuts a random
// path at random places and keeps the few cuts with one answer, which almost never happens on big boards. Here the
// cuts are repaired instead: an exact counter returns a second answer when there is one, and the planted line that the
// two answers disagree on is cut in two there, until the planted answer is the only one.
//
// `count` is an exact count (up to 2) by dynamic programming over the board's frontier, cell by cell: every filling
// `colorlink.isSolved` accepts (each pair joined, every cell on a line), no search budget. scripts/region-war/pools.ts
// checks each board again with colorlink.isSolved, and the small sizes against colorlink.countSolutions.
import { edgeBetween, geometry } from '../../src/lib/colorlink.ts';

type Node = { n: number; from: { p: Node; c: number }[]; plugs: Int8Array };
// what a cell did: bit 1 = a line goes on to the right, bit 2 = down
const key = (a: Int8Array) => { let s = ''; for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i] + 100); return s; };

/** Renumbers the open pairs (negative labels) by first appearance, so equal states compare equal. */
function norm(a: Int8Array) {
  const map = new Map<number, number>();
  for (let i = 0; i < a.length; i++) if (a[i] < 0) { let v = map.get(a[i]); if (v === undefined) { v = -(map.size + 1); map.set(a[i], v); } a[i] = v; }
  return a;
}

/** Up to two answers of the board (edge marks), or null when the frontier grew past `cap` states. */
export function answers(n: number, ends: ArrayLike<number>, cap = 60_000): number[][] | null {
  // plugs[0…n-1]: the line crossing down into column c (0 none, k > 0 colour k, < 0 an open pair); plugs[n]: from the left
  let layer = new Map<string, Node>();
  const start: Node = { n: 1, from: [], plugs: new Int8Array(n + 1) };
  layer.set(key(start.plugs), start);
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n), c = i % n, k = ends[i];
    const next = new Map<string, Node>();
    const put = (from: Node, plugs: Int8Array, choice: number) => {
      norm(plugs);
      const s = key(plugs), hit = next.get(s);
      if (!hit) next.set(s, { n: from.n, from: [{ p: from, c: choice }], plugs });
      else { hit.n = Math.min(2, hit.n + from.n); if (hit.from.length < 2) hit.from.push({ p: from, c: choice }); }
    };
    for (const st of layer.values()) {
      const L = st.plugs[n], U = st.plugs[c];
      const go = (label: number, right: boolean, down: boolean, edit?: (a: Int8Array) => void, label2 = label) => {
        if (right && c === n - 1) return;
        if (down && r === n - 1) return;
        const a = st.plugs.slice(); a[n] = 0; a[c] = 0;
        edit?.(a);
        if (right) a[n] = label;
        if (down) a[c] = label2;
        put(st, a, (right ? 1 : 0) | (down ? 2 : 0));
      };
      const relabel = (from: number, to: number) => (a: Int8Array) => { for (let j = 0; j <= n; j++) if (a[j] === from) a[j] = to; };
      if (k) {
        if (L && U) continue;
        const p = L || U;
        if (p) { if (p > 0) { if (p === k) go(0, false, false); } else go(0, false, false, relabel(p, k)); }
        else { go(k, true, false); go(k, false, true); }
      } else if (L && U) {
        if (L > 0 && U > 0) { if (L === U) go(0, false, false); }
        else if (L === U) continue; // a loop
        else if (L < 0) go(0, false, false, relabel(L, U));
        else go(0, false, false, relabel(U, L));
      } else if (L || U) { go(L || U, true, false); go(L || U, false, true); }
      else go(-100, true, true);
    }
    if (next.size > cap) return null;
    layer = next;
  }
  const end = layer.get(key(new Int8Array(n + 1)));
  if (!end) return [];
  const { edgeCount } = geometry(n);
  const out: number[][] = [];
  // walk the links back: at most two different answers
  const walk = (node: Node, i: number, marks: number[]) => {
    if (out.length >= 2) return;
    if (i < 0) { out.push(marks.slice()); return; }
    for (const { p, c } of node.from) {
      const set: number[] = [];
      if (c & 1) set.push(edgeBetween(n, i, i + 1));
      if (c & 2) set.push(edgeBetween(n, i, i + n));
      for (const e of set) marks[e] = 1;
      walk(p, i - 1, marks);
      for (const e of set) marks[e] = 0;
      if (out.length >= 2) return;
    }
  };
  walk(end, n * n - 1, new Array<number>(edgeCount).fill(0));
  return out;
}

/** A random path over every cell (backbite moves on a serpentine). */
function randomPath(n: number, rand: () => number): number[] {
  const { nbr } = geometry(n), N = n * n;
  let p = Array.from({ length: N }, (_, i) => { const r = Math.floor(i / n), c = i % n; return r * n + (r % 2 ? n - 1 - c : c); });
  for (let s = 0; s < N * 12; s++) {
    if (rand() < 0.5) p.reverse();
    const e = p[N - 1], opts = nbr[e].filter((x) => x !== p[N - 2]);
    const i = p.indexOf(opts[Math.floor(rand() * opts.length)]);
    p = p.slice(0, i + 1).concat(p.slice(i + 1).reverse());
  }
  return p;
}

/** One board of n×n with at most `maxPairs` pairs and exactly one answer, or null (try again). */
export function makeBig(n: number, startPairs: number, maxPairs: number, rand: () => number): { ends: number[]; answer: number[]; pairs: number } | null {
  const N = n * n, { nbr } = geometry(n);
  const path = randomPath(n, rand);
  const okLine = (a: number[]) => a.length >= 3 && !nbr[a[0]].includes(a[a.length - 1]);
  // even-ish cuts
  let lines: number[][] = [];
  {
    const extra = new Array<number>(startPairs).fill(0);
    for (let i = 0; i < N - 4 * startPairs; i++) extra[Math.floor(rand() * startPairs)]++;
    let at = 0;
    for (const x of extra) { lines.push(path.slice(at, at + 4 + x)); at += 4 + x; }
  }
  if (!lines.every(okLine)) return null;
  for (;;) {
    const ends = new Array<number>(N).fill(0), answer = new Array<number>(geometry(n).edgeCount).fill(0);
    lines.forEach((l, k) => { ends[l[0]] = k + 1; ends[l[l.length - 1]] = k + 1; for (let i = 0; i + 1 < l.length; i++) answer[edgeBetween(n, l[i], l[i + 1])] = 1; });
    const found = answers(n, ends);
    if (!found || !found.length) return null;
    const other = found.find((a) => a.some((v, e) => v !== answer[e]));
    if (!other) return found.length === 1 ? { ends, answer, pairs: lines.length } : null;
    if (lines.length >= maxPairs) return null;
    // cut a planted line where the other answer leaves it, as evenly as the disagreement allows
    const cuts: { k: number; i: number; w: number }[] = [];
    lines.forEach((l, k) => { for (let i = 2; i + 3 < l.length; i++) if (!other[edgeBetween(n, l[i], l[i + 1])] && okLine(l.slice(0, i + 1)) && okLine(l.slice(i + 1))) cuts.push({ k, i, w: Math.min(i + 1, l.length - i - 1) + rand() * 3 }); });
    if (!cuts.length) return null;
    const best = cuts.reduce((a, b) => (b.w > a.w ? b : a));
    const l = lines[best.k];
    lines = lines.flatMap((x, k) => (k === best.k ? [l.slice(0, best.i + 1), l.slice(best.i + 1)] : [x]));
  }
}
