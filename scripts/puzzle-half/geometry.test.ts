//   node --import ./scripts/puzzle-cube/ts.mjs --test scripts/puzzle-half/*.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { FULL, accText, area2, centres, chords, gradeOf, halver, isCut, packRings, pct, split, tenths, unpackRings, validCut, type Cut, type Rings } from '../../src/lib/half/geometry';

const square: Rings = [[2000, 2000, 8000, 2000, 8000, 8000, 2000, 8000]];
const holed: Rings = [...square, [2500, 2500, 2500, 4500, 4500, 4500, 4500, 2500]]; // a 2000 square out of the top left
const L: Rings = [[2000, 2000, 5000, 2000, 5000, 5000, 8000, 5000, 8000, 8000, 2000, 8000]];
const isles: Rings = [[1000, 1000, 3000, 1000, 3000, 3000, 1000, 3000], [6000, 6000, 9000, 6000, 9000, 9000, 6000, 9000]];
const V = (x: number): Cut => [x, 0, x, 10000];
const H = (y: number): Cut => [0, y, 10000, y];

test('areas of known shapes', () => {
  assert.equal(area2(square) / 2, 36e6); assert.equal(area2(holed) / 2, 32e6);
  assert.equal(area2(L) / 2, 27e6); assert.equal(area2(isles) / 2, 13e6);
});
test('a square', () => {
  assert.equal(split(square, V(5000)).err, 0);
  assert.equal(split(square, [0, 0, 10000, 10000]).err, 0); // through two corners
  assert.equal(split(square, V(3500)).share % 25000, 0);    // a quarter
  const s = split(square, [2000, 2000, 8000, 5000]);        // a corner to the middle of a side: 1 : 3
  assert.equal(Math.min(s.share, FULL - s.share), 25000);
});
test('a hole', () => {
  // right half of the square is whole (18e6), the left one lost 4e6
  const s = split(holed, V(5000)); assert.deepEqual([s.left / 2, s.right / 2].sort((a, b) => a - b), [14e6, 18e6]);
  assert.equal(tenths(s.share).reduce((a, b) => a + b), 1000);
  assert.equal(chords(holed, H(3500)).length, 2); assert.equal(chords(holed, H(6000)).length, 1);
});
test('notches and separate pieces', () => {
  const s = split(L, V(5000)); assert.deepEqual([s.left / 2, s.right / 2].sort((a, b) => a - b), [9e6, 18e6]);
  const i = split(isles, V(5000)); assert.deepEqual([i.left / 2, i.right / 2].sort((a, b) => a - b), [4e6, 9e6]);
  assert.equal(chords(isles, [0, 0, 10000, 10000]).length, 2);
});
test('along an edge, through vertices, and past the shape', () => {
  assert.equal(isCut(split(square, V(2000))), false); // on a side: nothing cut off
  assert.equal(isCut(split(square, V(1000))), false); // past it
  assert.equal(isCut(split(square, V(8000))), false);
  assert.equal(split(L, [5000, 5000, 5000, 2000]).err, split(L, V(5000)).err); // along the inner edge of the L
  const d = split([[5000, 1000, 9000, 5000, 5000, 9000, 1000, 5000]], V(5000)); // a diamond, corner to corner
  assert.equal(d.err, 0);
});
test('turning the line around swaps the sides', () => {
  let seed = 5; const r = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (const shape of [square, holed, L, isles]) for (let k = 0; k < 500; k++) {
    const c: Cut = [Math.round(r() * 10000), Math.round(r() * 10000), Math.round(r() * 10000), Math.round(r() * 10000)];
    if (!validCut(c)) continue;
    const a = split(shape, c), b = split(shape, [c[2], c[3], c[0], c[1]]);
    assert.ok(Math.abs(a.share + b.share - FULL) <= 1); assert.ok(Math.abs(a.left + a.right - area2(shape)) < 1);
  }
});
test('what may be sent as a cut', () => {
  assert.equal(validCut([0, 0, 1000, 0]), true); assert.equal(validCut([0, 0, 999, 0]), false);
  assert.equal(validCut([0.5, 0, 5000, 0]), false); assert.equal(validCut([-10001, 0, 5000, 0]), false);
  assert.equal(validCut([NaN, 0, 5000, 0]), false);
});
test('numbers as shown', () => {
  assert.deepEqual(tenths(50000), [500, 500]); assert.deepEqual(tenths(50049), [500, 500]); assert.deepEqual(tenths(49951), [500, 500]);
  assert.deepEqual(tenths(50050), [501, 499]); assert.deepEqual(tenths(49950), [499, 501]); // the same from both sides
  assert.equal(pct(508), '50.8'); assert.equal(accText(0), '100.00'); assert.equal(accText(800), '98.40'); assert.equal(accText(50000), '0.00');
  assert.equal(gradeOf(49), 'perfect'); assert.equal(gradeOf(50), 'superb'); assert.equal(gradeOf(49000), 'awful');
});
test('a halving line at any angle', () => {
  for (const shape of [square, holed, L, isles]) for (let k = 0; k < 12; k++) assert.ok(split(shape, halver(shape, (k * Math.PI) / 12)).err < 50, `${k}`);
});
test('centres and text form', () => {
  const [a, b] = centres(square, V(5000)); assert.deepEqual([a, b].map((p) => p[0]).sort((x, y) => x - y), [3500, 6500]); assert.equal(a[1], 5000);
  assert.deepEqual(unpackRings(packRings(holed)), holed.map((r) => [...r]));
});
