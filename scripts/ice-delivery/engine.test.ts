// 산타의 빙판 배달: the rules and the map checks.
//   node --import ./scripts/puzzle-cube/ts.mjs --test scripts/ice-delivery/engine.test.ts
// With ICE_POOL=<folder of *.jsonl> (the private pool, kept out of the repository) it also proves every map in it:
// its target is the fewest pushes, its stored answer works, thin ice matters, 우주산타 targets are 20 or more, and
// no two maps are the same board turned or mirrored. Only counts are printed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { allDone, orient, prepare, replay, scoreOf, slide, solve, startState, textToDirs, type Board, type Dir } from '../../src/lib/ice/engine';
import { SPECS, canonical, randomBoard, rng } from '../../src/lib/ice/gen';
import { makePractice } from '../../src/lib/ice/practice';
import { LESSONS, board } from '../../src/lib/ice/lessons';

const U: Dir = 0, R: Dir = 1, D: Dir = 2, L: Dir = 3;

test('one push slides to the edge', () => {
  const b = board(['S....', '.....', '....H']);
  const r = slide(prepare(b), startState(b), R);
  assert.equal(r.stop, 'edge');
  assert.equal(r.state.p, 4);
  assert.deepEqual(r.path, [0, 1, 2, 3, 4]);
});

test('a tree stops him on the cell before it', () => {
  const b = board(['S..T.', '....H']);
  const r = slide(prepare(b), startState(b), R);
  assert.equal(r.stop, 'tree');
  assert.equal(r.at, 3);
  assert.equal(r.state.p, 2);
});

test('bumping a house delivers once, and a second bump is a plain stop', () => {
  const b = board(['S..H', '....']);
  const m = prepare(b);
  const a = slide(m, startState(b), R);
  assert.equal(a.stop, 'house');
  assert.equal(a.delivered, 3);
  assert.equal(a.state.p, 2);
  assert.ok(allDone(m, a.state));
  const again = slide(m, a.state, R);   // standing next to it already: no move, nothing to deliver
  assert.equal(again.ok, false);
});

test('a house right next to him is delivered without moving (a lunge), and that counts as a push', () => {
  const b = board(['SH.', '..H']);
  const m = prepare(b);
  const r = slide(m, startState(b), R);
  assert.equal(r.moved, false);
  assert.equal(r.ok, true);
  assert.equal(r.delivered, 1);
});

test('a push that neither moves nor delivers is not a push', () => {
  const b = board(['S.', '.H']);
  const r = slide(prepare(b), startState(b), U);
  assert.equal(r.ok, false);
  assert.equal(replay(b, [U, R, D]).bad, 0);
});

test('thin ice breaks once he has left it, then stops him like a tree', () => {
  const b = board(['.X..', 'S...', '...H']);
  const m = prepare(b);
  let s = startState(b);
  s = slide(m, s, U).state;                      // to (0,0)
  const over = slide(m, s, R);                   // passes over the thin ice at 1 and breaks it
  assert.deepEqual(over.broke, [1]);
  assert.equal(over.state.p, 3);
  const back = slide(m, over.state, L);          // the water at 1 stops him on 2
  assert.equal(back.stop, 'water');
  assert.equal(back.at, 1);
  assert.equal(back.state.p, 2);
});

test('standing on thin ice keeps it whole until he leaves', () => {
  const b = board(['S.X.', '....', '...H']);
  const m = prepare(b);
  const stopOn = board(['S.XT', '....', '...H']);
  const ms = prepare(stopOn);
  const a = slide(ms, startState(stopOn), R);   // stops on the thin ice (tree after it)
  assert.equal(a.state.p, 2);
  assert.equal(a.state.broken, 0);
  const leave = slide(ms, a.state, D);
  assert.deepEqual(leave.broke, [2]);
  const pass = slide(m, startState(b), R);
  assert.deepEqual(pass.broke, [2]);
});

test('starting on thin ice breaks it on the first push', () => {
  const b: Board = { w: 3, h: 2, cells: 'X..' + '..H', start: 0 };
  const r = slide(prepare(b), startState(b), R);
  assert.deepEqual(r.broke, [0]);
});

test('replay stops at pushes after the last house', () => {
  const b = board(['S..H', '....']);
  const r = replay(b, [R, D]);
  assert.equal(r.solved, true);
  assert.equal(r.bad, 1);
  assert.equal(r.pushes, 1);
});

test('score = time + 5 s for each push over the target', () => {
  assert.equal(scoreOf(30_000, 12, 12), 30_000);
  assert.equal(scoreOf(30_000, 11, 12), 30_000);
  assert.equal(scoreOf(30_000, 14, 12), 40_000);
});

test('the tutorial boards take exactly 1, 2, 3, 4 pushes and lesson 4 needs its thin ice', () => {
  LESSONS.forEach((l, i) => {
    const sol = solve(l.board);
    assert.ok(sol, l.key);
    assert.equal(sol.min, i + 1, l.key);
    assert.ok(replay(l.board, textToDirs(l.answer)!).solved, `${l.key} answer`);
  });
  const thin = LESSONS[3].board;
  const plain = solve({ ...thin, cells: thin.cells.replaceAll('X', '.') });
  assert.ok(plain && plain.min < 4);
});

test('turning or mirroring a board keeps its fewest pushes', () => {
  const r = rng(7);
  for (let k = 0; k < 40; k++) {
    const b = randomBoard(r, SPECS.normal[0]);
    const s = solve(b, 100_000);
    if (!s) continue;
    for (let sym = 1; sym < 8; sym++) assert.equal(solve(orient(b, sym), 100_000)?.min, s.min);
  }
});

test('the solver agrees with a brute-force search on small boards', () => {
  const r = rng(11);
  let checked = 0;
  const brute = (b: Board, max: number) => {
    const m = prepare(b);
    const go = (s: ReturnType<typeof startState>, depth: number): boolean => {
      if (allDone(m, s)) return true;
      if (depth === 0) return false;
      for (const d of [U, R, D, L]) { const x = slide(m, s, d); if (x.ok && go(x.state, depth - 1)) return true; }
      return false;
    };
    for (let n = 0; n <= max; n++) if (go(startState(b), n)) return n;
    return -1;
  };
  for (let k = 0; k < 120 && checked < 40; k++) {
    const b = randomBoard(r, { w: 5, h: 5, trees: [3, 5], houses: 2, thin: [0, 2], target: [1, 9], ways: 99 });
    const s = solve(b, 50_000);
    const n = brute(b, 7);
    if (!s || s.min > 7) { assert.equal(n, -1); continue; }
    assert.equal(n, s.min);
    checked++;
  }
  assert.ok(checked >= 20);
});

test('practice makes proved boards inside each level\'s spec', async () => {
  for (const lv of ['easy', 'normal'] as const) {
    for (const seed of [1, 2, 3]) {
      const p = await makePractice(lv, seed);
      assert.ok(p, `${lv} ${seed}`);
      const spec = SPECS[lv][0];
      assert.equal(p.board.w * p.board.h, spec.w * spec.h);
      assert.equal(solve(p.board)?.min, p.target);
      assert.ok(p.target >= spec.target[0] && p.target <= spec.target[1]);
    }
  }
});

// ── the private pool ──
const POOL = process.env.ICE_POOL;
test('every map in the pool is proved', { skip: !POOL || !existsSync(POOL) ? 'ICE_POOL not set' : false }, () => {
  type Row = { level: string; w: number; h: number; cells: string; start: number; target: number; thins: number; plain: number | null; answer: string };
  const files = readdirSync(POOL!).filter((f) => f.endsWith('.jsonl'));
  const seen = new Set<string>();
  const counts: Record<string, number> = {};
  for (const f of files) {
    for (const line of readFileSync(path.join(POOL!, f), 'utf8').split('\n')) {
      if (!line.trim()) continue;
      const row = JSON.parse(line) as Row;
      const b: Board = { w: row.w, h: row.h, cells: row.cells, start: row.start };
      assert.equal(b.cells.length, b.w * b.h);
      const sol = solve(b, 2_000_000);
      assert.ok(sol, `unsolved ${f}`);
      assert.equal(sol.min, row.target, `target ${f}`);
      const ans = textToDirs(row.answer)!;
      assert.equal(ans.length, row.target);
      assert.ok(replay(b, ans).solved, `answer ${f}`);
      if (row.level === 'space') assert.ok(row.target >= 20, `space target ${f}`);
      if (row.thins > 0) {
        const plain = solve({ ...b, cells: b.cells.replaceAll('X', '.') }, 2_000_000);
        assert.ok(!plain || plain.min < row.target, `thin ice does not matter ${f}`);
      }
      const key = canonical(b);
      assert.ok(!seen.has(key), `duplicate ${f}`);
      seen.add(key);
      counts[row.level] = (counts[row.level] ?? 0) + 1;
    }
  }
  console.log('pool proved:', counts);
});
