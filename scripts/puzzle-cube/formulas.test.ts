// The columns' formulas, run in the game's engine: each does what the text says it does.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HOME, IN_LAYER, ROT_FACE, applied, cubieKind, faceletText, isSolved, mergedLength, parseMoves, slotOf, solvedCube, viewOfFace } from '../../src/lib/cube/engine';
import { ALGS, YELLOW_UP, algMoves, beforeAlg, patternOf, type AlgId } from '../../src/lib/cube/formulas';

const all = HOME.map((_, i) => i), faces = (i: number) => [0, 1, 2, 3, 4, 5].filter((f) => IN_LAYER[f][i]);
const TOP = all.filter((i) => IN_LAYER[3][i]), EDGES = TOP.filter((i) => cubieKind(i) === 2), CORNERS = TOP.filter((i) => cubieKind(i) === 3);
const BELOW = all.filter((i) => !IN_LAYER[3][i] && cubieKind(i) !== 1);
const N = 'URFDLB', order = [5, 1, 2, 4]; // names as held: back, right, front, left
const nm = (slot: number) => { const s = faces(slot).filter((f) => f !== 3).map((f) => viewOfFace(YELLOW_UP, f)); return order.filter((f) => s.includes(f)).map((f) => N[f]).join(''); };
/** Where the yellow of each top piece looks before the formula, by place: { RF: 'U', … } */
const yellow = (id: AlgId, ids: number[]) => { const b = beforeAlg(id); return Object.fromEntries(ids.map((i) => [nm(slotOf(b, i)), N[viewOfFace(YELLOW_UP, ROT_FACE[b[i]][3])]]).sort()); };
/** place now → place it goes to */
const goes = (id: AlgId, ids: number[]) => { const b = beforeAlg(id); return Object.fromEntries(ids.filter((i) => slotOf(b, i) !== i).map((i) => [nm(slotOf(b, i)), nm(i)]).sort()); };
const LAST: AlgId[] = ['yellowCross', 'yellowEdges', 'yellowPlaces', 'crossLine', 'crossAngle', 'crossDot', 'sune', 'antisune', 'ocH', 'ocPi', 'ocLights', 'ocT', 'ocBow', 'permT', 'permY', 'permUa', 'permUb', 'permH', 'permZ'];

test('last-layer formulas leave the two lower layers alone', () => {
  for (const id of LAST) { const b = beforeAlg(id); assert.ok(BELOW.every((i) => b[i] === 0), id); assert.ok(isSolved(applied(b, algMoves(id))), id); }
});
test('the cross cases: a level line, an L at the back and left, and nothing', () => {
  assert.deepEqual(yellow('crossLine', EDGES), { B: 'B', F: 'F', L: 'U', R: 'U' });
  assert.deepEqual(yellow('crossAngle', EDGES), { B: 'U', F: 'F', L: 'U', R: 'R' });
  assert.deepEqual(Object.values(yellow('crossDot', EDGES)).filter((x) => x === 'U'), []);
});
test('the corner cases look as the column draws them, with the cross done', () => {
  const want: Partial<Record<AlgId, Record<string, string>>> = {
    sune: { BL: 'B', BR: 'R', FL: 'U', RF: 'F' }, antisune: { BL: 'L', BR: 'U', FL: 'F', RF: 'R' }, ocH: { BL: 'B', BR: 'B', FL: 'F', RF: 'F' }, ocPi: { BL: 'L', BR: 'B', FL: 'L', RF: 'F' },
    ocLights: { BL: 'U', BR: 'U', FL: 'F', RF: 'F' }, ocT: { BL: 'B', BR: 'U', FL: 'F', RF: 'U' }, ocBow: { BL: 'L', BR: 'U', FL: 'U', RF: 'F' },
  };
  for (const [id, w] of Object.entries(want)) { assert.deepEqual(yellow(id as AlgId, CORNERS), w, id); assert.ok(Object.values(yellow(id as AlgId, EDGES)).every((x) => x === 'U'), id); }
});
test('the place cases: yellow stays up and the right pieces change places', () => {
  for (const id of ['permT', 'permY', 'permUa', 'permUb', 'permH', 'permZ'] as AlgId[]) assert.ok(Object.values(yellow(id, [...EDGES, ...CORNERS])).every((x) => x === 'U'), id);
  assert.deepEqual(goes('permT', CORNERS), { BR: 'RF', RF: 'BR' }); assert.deepEqual(goes('permT', EDGES), { L: 'R', R: 'L' }); // the matching pair stays on the left
  assert.deepEqual(goes('permY', CORNERS), { BL: 'RF', RF: 'BL' }); assert.deepEqual(goes('permY', EDGES), { B: 'L', L: 'B' });
  assert.deepEqual(goes('permUa', EDGES), { F: 'R', L: 'F', R: 'L' }); assert.deepEqual(goes('permUb', EDGES), { F: 'L', L: 'R', R: 'F' });
  for (const id of ['permUa', 'permUb', 'permH'] as AlgId[]) assert.deepEqual(goes(id, CORNERS), {});
  assert.deepEqual(goes('permH', EDGES), { B: 'F', F: 'B', L: 'R', R: 'L' });
  // Z: once the top is lined up by its corners, neighbours change places two by two
  const b = beforeAlg('permZ'), fixed = [0, 1, 2, 3].map((q) => applied(b, q ? parseMoves('D'.concat(['', '2', "'"][q - 1])) : [])).find((c) => CORNERS.every((i) => slotOf(c, i) === i))!;
  const g = Object.fromEntries(EDGES.map((i) => [nm(slotOf(fixed, i)), nm(i)]));
  assert.ok(Object.entries(g).every(([a, z]) => a !== z && g[z] === a && !(a + z === 'FB' || a + z === 'BF' || a + z === 'LR' || a + z === 'RL')), JSON.stringify(g));
});
test('patterns and repeats', () => {
  const six = (id: AlgId) => faceletText(patternOf(id)).match(/.{9}/g)!;
  assert.ok(six('checker').every((f) => /^(.)(.)(\1\2)*\1$/.test(f) && f[0] !== f[1]));
  assert.ok(six('dots').every((f) => new Set(f.slice(0, 4) + f.slice(5)).size === 1 && f[4] !== f[0]));
  for (const f of six('cubeInCube')) { const n = [...f].filter((c) => c === f[4]).length; assert.equal(n, 4); assert.equal(new Set(f).size, 2); }
  const flip = patternOf('superflip'); for (const i of all) { assert.equal(slotOf(flip, i), i); if (cubieKind(i) === 3) assert.equal(flip[i], 0); if (cubieKind(i) === 2) assert.notEqual(flip[i], 0); }
  assert.equal(mergedLength(parseMoves(ALGS.superflip)), 20);
  const orderOf = (s: string) => { const ms = parseMoves(s); let c = applied(solvedCube(), ms), n = 1; while (!isSolved(c)) { c = applied(c, ms); n++; } return n; };
  assert.equal(orderOf("R U R' U'"), 6); assert.equal(orderOf("R' D' R D"), 6); assert.equal(orderOf('R U'), 105);
});
test('the columns print formulas from the table only', () => {
  const bare = (s: string) => s.replace(/[()]/g, '').replace(/\s+/g, ' ').trim(), known = new Set(Object.values(ALGS).map(bare));
  for (const f of ['src/content/guides/puzzle-cube.tsx', 'src/content/cube/formulas.tsx', 'src/content/cube/kinds.tsx'])
    for (const m of readFileSync(f, 'utf8').matchAll(/(?:\(?[URFDLB](?:2|')?\)?[ ,]+){3,}\(?[URFDLB](?:2|')?\)?/g)) assert.ok(known.has(bare(m[0])) || /^U,? D,? L,? R,? F,? B$/.test(m[0]) || ['U D L R F B', 'U, D, L, R, F, B'].includes(m[0].trim()), `${f}: ${m[0]}`);
});
