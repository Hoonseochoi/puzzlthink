// node --import ./scripts/puzzle-cube/ts.mjs --test scripts/ox-quiz/rules.test.ts — the fixed rules of OX:실력과운 (src/lib/ox/rules.ts). No question is in here.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ANSWER_MS, AWAY_GRACE_MS, HERE, STAGES, awayMs, beatLine, comeBack, crowdLine, goAway, isVoid, leftOf, opensWorld, percents, picksOf, pointsOf, reachOf, secondsOf, squares, stageOf } from '../../src/lib/ox/rules';

test('twenty questions in stages of 3, 4, 5, 4, 4', () => {
  assert.deepEqual(STAGES.map((s) => s.to - s.from + 1), [3, 4, 5, 4, 4]);
  assert.deepEqual([1, 3, 4, 7, 8, 12, 13, 16, 17, 20].map(stageOf), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  assert.deepEqual(Array.from({ length: 20 }, (_, i) => i + 1).filter(opensWorld), [1, 4, 8, 13, 17, 20]);
});
test('the clock never shows more than ten or less than nought', () => {
  assert.equal(leftOf(20_000, 0), ANSWER_MS); assert.equal(leftOf(5_000, 6_000), 0);
  assert.deepEqual([10_000, 9_001, 9_000, 1, 0].map(secondsOf), [10, 10, 9, 1, 0]);
});
test('short looks away add up; one within the grace is let go', () => {
  let a = comeBack(goAway(HERE, 0), AWAY_GRACE_MS); assert.equal(isVoid(a, 9_000), false);
  a = goAway(a, 5_000); assert.equal(isVoid(a, 5_000), false); assert.equal(isVoid(a, 5_001), true);
  assert.equal(awayMs(goAway(goAway(HERE, 0), 500), 700), 700); assert.equal(comeBack(HERE, 5), HERE);
});
test('shares add up to 100, and stay hidden while few have answered', () => {
  assert.equal(percents([5, 4]), null); assert.deepEqual(percents([5, 5]), [50, 50]); assert.deepEqual(percents([1, 1, 1, 1, 7]), [9, 9, 9, 9, 64]);
  for (const c of [[33, 33, 34], [1, 2, 3, 4, 5], [999, 1]]) assert.equal(percents(c)!.reduce((a, b) => a + b), 100);
});
test('only true things are said about the others', () => {
  assert.deepEqual(beatLine({ beaten: 0, players: 0, past: 0 }, null), { kind: 'first' }); assert.deepEqual(beatLine({ beaten: 0, players: 3, past: 3 }, null), { kind: 'none', players: 3 });
  assert.deepEqual(beatLine({ beaten: 12, players: 80, past: 60 }, { beaten: 7, players: 90, past: 70 }), { kind: 'beaten', beaten: 12, up: 5 }); assert.deepEqual(beatLine({ beaten: 6, players: 80, past: 9 }, { beaten: 7, players: 90, past: 9 }), { kind: 'beaten', beaten: 6, up: 0 });
});
test('how far a run got', () => assert.deepEqual([0, 2, 3, 6, 7, 11, 12, 15, 16, 19, 20].map(reachOf), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5]));
test('the shared squares show twenty places, blanks after the fall, and no words', () => {
  const s = squares([true, true, true, true, false]), flat = s.replace(/\n/g, ''); assert.equal(s.split('\n').length, 5); assert.equal(flat.split('⭕').length - 1, 4); assert.equal(flat.split('❌').length - 1, 1); assert.equal(flat.split('▫️').length - 1, 15); assert.doesNotMatch(s, /[A-Za-z가-힣]/);
  assert.match(squares(Array(20).fill(true)), /👑$/);
});
test('the crowd line: with few, with most, against most, out of time', () => {
  assert.deepEqual(crowdLine([4, 5], 0, 0), { kind: 'few', n: 9 });
  assert.deepEqual(crowdLine([23, 77], 0, 0), { kind: 'rare', pct: 23 });
  assert.deepEqual(crowdLine([77, 23], 0, 0), { kind: 'right', pct: 77 });
  assert.deepEqual(crowdLine([23, 77], 0, 1), { kind: 'many', pct: 77 });
  assert.deepEqual(crowdLine([77, 23], 0, 1), { kind: 'missed', pct: 77 });
  assert.deepEqual(crowdLine([10, 20, 30, 25, 15], 1, -1), { kind: 'missed', pct: 20 });
});
test('O or X, and five to choose from on the last one', () => { assert.deepEqual(picksOf(false), ['O', 'X']); assert.deepEqual(picksOf(true), [1, 2, 3, 4, 5]); });
test('1st to 10th of a day bring 10 to 1 points, and nothing without a question passed', () => {
  assert.deepEqual([1, 2, 10, 11, 40].map((n) => pointsOf(n, 5)), [10, 9, 1, 0, 0]); assert.equal(pointsOf(1, 0), 0);
});
