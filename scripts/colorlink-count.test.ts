// 컬러 잇기: the solver's count must match the clear check exactly.
// Run: node --test scripts/colorlink-count.test.ts
//
// An independent brute force decides every edge on or off (only the degree rule prunes it: 1 line at a stone,
// 2 elsewhere) and hands each finished filling to `isSolved`. Its count is the truth; `countSolutions` must agree.
// Boards are random stone layouts (not only ones the generator kept), so multi-answer boards are covered too.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLORLINK_UNIQUE_FROM, countSolutions, edgeBetween, generate, geometry, isSolved, rng } from '../src/lib/colorlink.ts';

/** Every edge marking `isSolved` accepts, counted by brute force (stops at `stop`). */
function bruteCount(n: number, ends: number[], stop = 10_000): number {
  const { ends: edges, edgeCount } = geometry(n);
  const N = n * n;
  const want = Array.from({ length: N }, (_, i) => (ends[i] ? 1 : 2));
  // How many undecided edges each cell still has, so a cell that can no longer reach its degree prunes.
  const left = new Array<number>(N).fill(0);
  for (const [a, b] of edges) { left[a]++; left[b]++; }
  const deg = new Array<number>(N).fill(0);
  const marks = new Array<number>(edgeCount).fill(0);
  let count = 0;
  const p = { size: n, ends };
  const rec = (e: number) => {
    if (count >= stop) return;
    if (e === edgeCount) { if (isSolved(p, marks)) count++; return; }
    const [a, b] = edges[e];
    left[a]--; left[b]--;
    // Off.
    if (deg[a] + left[a] >= want[a] && deg[b] + left[b] >= want[b]) rec(e + 1);
    // On.
    if (deg[a] < want[a] && deg[b] < want[b]) {
      marks[e] = 1; deg[a]++; deg[b]++;
      rec(e + 1);
      marks[e] = 0; deg[a]--; deg[b]--;
    }
    left[a]++; left[b]++;
  };
  rec(0);
  return count;
}

/** A random layout: a random Hamiltonian path (serpentine + backbites) cut into K segments of 2+ cells. */
function randomLayout(n: number, k: number, rand: () => number): number[] {
  const { nbr } = geometry(n);
  let path: number[] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) path.push(r * n + (r % 2 ? n - 1 - c : c));
  const pos = new Int32Array(n * n);
  for (let step = 0; step < n * n * 30; step++) {
    if (rand() < 0.5) path.reverse();
    path.forEach((cell, i) => { pos[cell] = i; });
    const head = path[path.length - 1];
    const options = nbr[head].filter((j) => j !== path[path.length - 2]);
    const j = options[Math.floor(rand() * options.length)];
    path = path.slice(0, pos[j] + 1).concat(path.slice(pos[j] + 1).reverse());
  }
  const lens = Array.from({ length: k }, () => 2);
  for (let room = n * n - 2 * k; room > 0; room--) lens[Math.floor(rand() * k)]++;
  const ends = new Array<number>(n * n).fill(0);
  let at = 0;
  lens.forEach((len, c) => { ends[path[at]] = c + 1; ends[path[at + len - 1]] = c + 1; at += len; });
  return ends;
}

test('the clear check accepts the path the layout came from (sanity)', () => {
  const ends = [1, 0, 1, 2, 0, 2, 3, 0, 3];
  const marks = new Array<number>(geometry(3).edgeCount).fill(0);
  for (const [a, b] of [[0, 1], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8]]) marks[edgeBetween(3, a, b)] = 1;
  assert.ok(isSolved({ size: 3, ends }, marks));
  assert.equal(bruteCount(3, ends), 1);
});

for (const [n, boards] of [[4, 400], [5, 300], [6, 20]] as const) {
  test(`countSolutions matches the brute force on ${boards} random ${n}×${n} layouts`, () => {
    const rand = rng(20261220 + n);
    let multi = 0;
    for (let b = 0; b < boards; b++) {
      const k = Math.min(2 + Math.floor(rand() * (n + 1)), Math.floor((n * n) / 2));
      const ends = randomLayout(n, k, rand);
      const truth = bruteCount(n, ends);
      const got = countSolutions(n, ends, 10_000, 50_000_000).count;
      assert.equal(got, truth, `${n}×${n} layout ${JSON.stringify(ends)}: solver ${got}, clear check ${truth}`);
      if (truth > 1) multi++;
    }
    assert.ok(multi > 0, 'the sample should include boards with more than one answer');
  });
}

test('limit stops the count early and still reports at least `limit`', () => {
  const rand = rng(7);
  for (let b = 0; b < 200; b++) {
    const ends = randomLayout(5, 3, rand);
    const truth = bruteCount(5, ends);
    assert.equal(countSolutions(5, ends, 2).count, Math.min(truth, 2));
  }
});

test('the generator keeps only boards with exactly one answer (unique seed range)', () => {
  for (const [n, boards] of [[5, 30], [6, 8]]) {
    for (let s = 0; s < boards; s++) {
      const seed = COLORLINK_UNIQUE_FROM + s * 104_729;
      const { ends, answer } = generate(n, seed);
      assert.ok(isSolved({ size: n, ends }, answer), `seed ${seed}: stored answer must clear`);
      assert.equal(bruteCount(n, ends), 1, `${n}×${n} seed ${seed} must have one answer`);
    }
  }
});
