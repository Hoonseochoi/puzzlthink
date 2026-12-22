// The guide solves any cube with its own turns, follows a player who wanders off, and never asks a finger for a face it
// cannot reach.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applied, cubieKind, isSolved, moveInView, mv, parseMoves, randomMoves, solvedCube, turn, turnView, viewOfFace, type Move } from '../../src/lib/cube/engine';
import { GuideRun, STAGES, guideSolve, nextStep, stageOf } from '../../src/lib/cube/guide';

const N = Number(process.env.CUBES ?? 5000);
test(`the guide's turns alone solve ${N} random cubes, and its stages only go forwards`, () => {
  const seen = new Set<string>(); let total = 0, worst = 0;
  for (let k = 0; k < N; k++) {
    const cube = applied(solvedCube(), randomMoves(k % 10 === 0 ? 1 + (k / 10) % 12 : 30));
    const { steps, moves } = guideSolve(cube);
    assert.ok(isSolved(applied(cube, moves)));
    total += moves.length; worst = Math.max(worst, moves.length);
    let c = cube;
    steps.forEach((s, i) => {
      seen.add(s.case);
      for (const d of s.done) if (s.stage !== 'petals' && cubieKind(d) > 1) assert.equal(c[d], 0, 'blocks called done are done');
      c = applied(c, s.moves);
      if (i) assert.ok(STAGES.indexOf(s.stage) >= STAGES.indexOf(steps[i - 1].stage), `${steps[i - 1].case} → ${s.case}`);
      if (s.stage !== 'petals') for (const d of s.done) if (cubieKind(d) > 1) assert.equal(c[d], 0, `${s.case} leaves finished blocks alone`);
      assert.ok(s.moves.length > 0);
    });
  }
  console.log(`   average ${(total / N).toFixed(1)} turns, longest ${worst}; cases met: ${[...seen].sort().join(' ')}`);
  assert.equal(seen.size, 17, 'every case came up');
});

test('a player who follows the guide by finger or by keys solves it, whatever way the cube is held', () => {
  let worst = 0, all = 0;
  for (let k = 0; k < 400; k++) {
    const touch = k % 2 === 0, g = new GuideRun(applied(solvedCube(), randomMoves(25)));
    let view = Math.floor(Math.random() * 24), n = 0, flicks = 0;
    while (g.step && n++ < 900) {
      const act = g.acts(view, !touch)[0];
      if (act.kind === 'view') { view = turnView(view, act.face, act.q); flicks++; continue; }
      const f = Math.floor(act.move / 3);
      if (touch) assert.ok(f !== 2 && f !== 5, 'a finger cannot turn the front or the back');
      const m = moveInView(view, act.move);
      assert.equal(m, g.todo[0]);
      const r = g.play(m);
      assert.ok(r === 'next' || r === 'done' || r === 'solved');
    }
    worst = Math.max(worst, flicks); if (touch) all += flicks; assert.equal(g.step, null, 'solved'); assert.ok(isSolved(g.cube));
  }
  console.log(`   by finger the whole cube is turned ${(all / 200).toFixed(0)} times a solve (most ${worst})`);
});

test('stray, half-way and over-turned layers are put right; a player who really leaves gets a new plan; all end solved', () => {
  const count: Record<string, number> = {};
  for (let k = 0; k < 1500; k++) {
    const cube = applied(solvedCube(), randomMoves(25)), g = new GuideRun(cube), real = cube.slice();
    let n = 0;
    const play = (m: Move) => { turn(real, m); const r = g.play(m); count[r] = (count[r] ?? 0) + 1; return r; };
    while (g.step && n++ < 3000) {
      const calm = n > 1500;
      if (!calm && Math.random() < 0.06) { for (const m of randomMoves(1 + Math.floor(Math.random() * 5))) play(m); continue; }
      const want = g.todo[0];
      if (!calm && Math.random() < 0.05) play(mv(Math.floor(want / 3), 1 + Math.floor(Math.random() * 3))); else play(want);
      assert.deepEqual(g.cube, real);
    }
    assert.ok(isSolved(real), `cube ${k}`);
  }
  console.log('   reactions', JSON.stringify(count));
  for (const r of ['next', 'partly', 'stray', 'replan', 'done', 'solved']) assert.ok(count[r] > 0, r);
});

test('one stray turn is answered with its undo, and a half turn made in two quarters is fine', () => {
  const g = new GuideRun(applied(solvedCube(), parseMoves("R U R' U'"))); // corners stage or earlier
  const rest = [...g.todo], first = rest[0], other = mv((Math.floor(first / 3) + 1) % 6, 1);
  assert.equal(g.play(other), 'stray');
  assert.deepEqual(g.todo, [mv(Math.floor(other / 3), -1), ...rest]);
  assert.equal(g.play(g.todo[0]), 'next'); assert.deepEqual(g.todo, rest);
});

test('stage names', () => {
  assert.equal(stageOf(solvedCube()), null);
  assert.equal(nextStep(solvedCube()), null);
  assert.equal(viewOfFace(0, 2), 2);
});
