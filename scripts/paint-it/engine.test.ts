// Paint it: the rules, the solver and the maker.
//   node --import ./scripts/puzzle-cube/ts.mjs --test scripts/paint-it/engine.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { DIRS, allDone, board, dirsToText, leftOf, orient, prepare, replay, scoreOf, slide, startState, textToDirs, wantOf, type Board, type Dir } from '../../src/lib/paint/engine';
import { SPECS, attempt, canonical, carve, rng, trapsOf, type Level } from '../../src/lib/paint/gen';
import { Finisher, coversAll, graphOf, solve } from '../../src/lib/paint/solve';
import { LESSONS } from '../../src/lib/paint/lessons';
import { makePractice } from '../../src/lib/paint/practice';

const U: Dir = 0, R: Dir = 1, D: Dir = 2, L: Dir = 3;

test('one push slides to the edge and paints every cell on the way', () => {
  const b = board(['S....']), m = prepare(b), r = slide(m, startState(b), R);
  assert.deepEqual(r.path, [0, 1, 2, 3, 4]);
  assert.deepEqual(r.fresh, [1, 2, 3, 4]);
  assert.equal(r.at, -1);
  assert.ok(allDone(m, r.state));
});
test('a wall stops the painter on the cell before it', () => {
  const b = board(['S..#.', '.....']), r = slide(prepare(b), startState(b), R);
  assert.equal(r.at, 3); assert.equal(r.state.p, 2);
});
test('a push that does not move is not a push', () => {
  const b = board(['S..']), s = startState(b), r = slide(prepare(b), s, U);
  assert.equal(r.ok, false); assert.equal(r.state, s);
  assert.equal(replay(b, [U, R]).bad, 0);
});
test('painted cells can be crossed again and nothing is counted twice', () => {
  const b = board(['S..', '#.#']), m = prepare(b);
  const s = slide(m, startState(b), R).state, r = slide(m, s, L);
  assert.equal(r.fresh.length, 0); assert.equal(r.over.length, 0); assert.ok(r.ok); assert.equal(leftOf(m, r.state), 1);
});
test('a push after the picture is done is refused', () => {
  const b = board(['S..']), e = replay(b, [R, L]);
  assert.deepEqual([e.solved, e.bad, e.pushes], [true, 1, 1]);
});
test('a colour star turns the brush from its own cell on, and the last colour stays', () => {
  const b = board(['AbB'], 0), m = prepare(b);
  const s = slide(m, startState(b), R).state;
  assert.equal(s.paint, 'aab'); assert.equal(s.brush, 1); assert.equal(allDone(m, s), false);
  const e = slide(m, s, L).state;
  assert.equal(e.paint, 'abb'); assert.equal(e.brush, 0); assert.ok(allDone(m, e));
});
test('the score: time plus 5 seconds for every push over the target', () => {
  assert.equal(scoreOf(60_000, 12, 10), 70_000); assert.equal(scoreOf(60_000, 9, 10), 60_000);
});
test('push lists as text', () => {
  assert.equal(dirsToText([U, R, D, L]), 'URDL'); assert.deepEqual(textToDirs('LDRU'), [L, D, R, U]); assert.equal(textToDirs('UX'), null);
});

// ── the proofs, against a second search that shares nothing with solve.ts ──
/** Fewest pushes by plain breadth-first search over (position, brush, whole picture). */
function plain(b: Board, cap = 300_000): number | null {
  const m = prepare(b), s0 = startState(b), want = wantOf(b.cells);
  const seen = new Set([`${s0.p}${s0.brush}${s0.paint}`]);
  let ring = [s0];
  for (let depth = 0; ring.length; depth++) {
    const next: typeof ring = [];
    for (const s of ring) {
      if (s.paint === want) return depth;
      for (const d of DIRS) {
        const r = slide(m, s, d), k = `${r.state.p}${r.state.brush}${r.state.paint}`;
        if (!r.ok || seen.has(k)) continue;
        seen.add(k); next.push(r.state);
      }
    }
    if (seen.size > cap) return null;
    ring = next;
  }
  return -1;
}
test('the solver finds the same fewest pushes as a plain search', () => {
  const r = rng(11);
  let one = 0, two = 0;
  for (let i = 0; i < 4000 && (one < 120 || two < 120); i++) {
    const w = 3 + Math.floor(r() * 3), h = 3 + Math.floor(r() * 3), multi = i % 2 === 1;
    const g = Array.from({ length: w * h }, () => (r() < 0.35 ? '#' : multi ? 'ab'[Math.floor(r() * 2)] : '.'));
    const start = Math.floor(r() * g.length);
    g[start] = multi ? 'AB'[Math.floor(r() * 2)] : '.';
    if (multi) { const k = Math.floor(r() * g.length); if (k !== start) g[k] = 'AB'[Math.floor(r() * 2)]; }
    // boards at random are mostly impossible in two colours, so half of those are carved by a walk that can be finished
    const b: Board = (multi && i % 4 === 1 && carve(r, { w: 4, h: 4, carve: [3, 8], floor: [5, 14], target: [1, 9], stars: [1, 2], luck: 1, traps: 0 })) || { w, h, cells: g.join(''), start };
    const a = plain(b, 60_000);
    if (a === null) continue;
    const s = solve(b, 400_000);
    if (a === -1) { assert.equal(s, null, `solve found an answer for an impossible board ${b.cells}`); continue; }
    assert.ok(s); assert.equal(s.min, a, b.cells);
    const e = replay(b, s.moves); assert.ok(e.solved && e.bad === -1 && e.pushes === a);
    if (multi) two++; else one++;
  }
  assert.ok(one >= 60 && two >= 40, `${one} ${two}`);
});
test('canFinish says no exactly when a plain search finds no way', () => {
  const r = rng(77);
  let yes = 0, no = 0;
  for (let i = 0; i < 6000 && (yes < 80 || no < 80); i++) {
    const made = attempt(r, { w: 5, h: 5, carve: [5, 9], floor: [10, 18], target: [3, 9], stars: i % 3 === 0 ? [1, 2] : undefined, luck: 1, traps: 0 });
    if (!made) continue;
    const b = made.board, m = prepare(b), f = new Finisher(b);
    let s = startState(b);
    for (let k = 0; k < 4; k++) { const ok = DIRS.filter((d) => slide(m, s, d).ok); s = slide(m, s, ok[Math.floor(r() * ok.length)]).state; }
    // the same search from s
    const seen = new Set([`${s.p}${s.brush}${s.paint}`]), q = [s];
    let can = false;
    for (let at = 0; at < q.length && !can; at++) { if (allDone(m, q[at])) { can = true; break; } for (const d of DIRS) { const e = slide(m, q[at], d), key = `${e.state.p}${e.state.brush}${e.state.paint}`; if (e.ok && !seen.has(key)) { seen.add(key); q.push(e.state); } } }
    const says = f.canFinish(s);
    if (says === null) continue;
    assert.equal(says, can, `${b.cells} ${b.start}`);
    if (can) yes++; else no++;
  }
  assert.ok(yes >= 30 && no >= 30, `${yes} ${no}`);
});

test('the lessons: their answers are the shortest, and the trap is one', () => {
  for (const l of LESSONS) {
    const a = textToDirs(l.answer)!, e = replay(l.board, a);
    assert.ok(e.solved && e.bad === -1, l.key); assert.equal(solve(l.board)!.min, a.length, l.key);
  }
  const t = LESSONS[3].board, f = new Finisher(t), m = prepare(t);
  for (const d of [U, D]) assert.equal(f.canFinish(slide(m, startState(t), d).state), false);
});
test('turning a board changes nothing that matters', () => {
  const b = LESSONS[4].board;
  for (let k = 0; k < 8; k++) { const o = orient(b, k); assert.equal(solve(o)!.min, 5); assert.equal(canonical(o), canonical(b)); }
});
for (const lv of ['easy', 'normal', 'hard', 'galaxy'] as Level[]) test(`made boards keep their level's promises: ${lv}`, () => {
  const r = rng(lv.length * 31), specs = SPECS[lv];
  let n = 0;
  for (let i = 0; i < 20_000 && n < (lv === 'hard' ? 12 : 30); i++) {
    const s = specs[i % specs.length], made = attempt(r, s);
    if (!made) continue;
    const { board: b, sol } = made;
    n++;
    assert.ok(coversAll(graphOf(b))); assert.ok(sol.min >= s.target[0] && sol.min <= s.target[1]);
    const e = replay(b, sol.moves); assert.ok(e.solved && e.bad === -1 && e.pushes === sol.min);
    if (s.traps) assert.ok(trapsOf(b, sol) >= s.traps);
    if (s.stars) assert.equal(prepare(b).colors, 2);
  }
  assert.ok(n >= 12, String(n));
});
test('practice boards come quickly for every level', async () => {
  for (const lv of ['easy', 'normal', 'hard', 'galaxy'] as Level[]) { const t0 = performance.now(), p = await makePractice(lv, 5); assert.ok(p); assert.ok(performance.now() - t0 < 8000, lv); }
});
