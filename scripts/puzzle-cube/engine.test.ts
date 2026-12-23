// The cube engine and the touch zones. Run: node --import ./scripts/puzzle-cube/ts.mjs --test scripts/puzzle-cube/*.test.ts
import { TILT, camera, gridOf, lookMatrix } from '../../src/lib/cube/camera';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FACELET_PERM, HOME as HOMES, NORMAL, ROT, applied, cubiesInLayer, faceletText, faceInView, fromFacelets, invMoves, isSolved, mergedLength, moveInView,
  moveOnScreen, mv, parseMoves, randomMoves, rotVec, solvedCube, turn, turnView, viewOfFace, viewWith, type Move, type Vec,
} from '../../src/lib/cube/engine';
import { gripFor, lockAxis, swipeMove, zoneAt, type Zone } from '../../src/lib/cube/gesture';

const SOLVED = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';
const order = (s: string) => { const ms = parseMoves(s), c = solvedCube(); let n = 0; do { for (const m of ms) turn(c, m); n++; } while (!isSolved(c) && n < 2000); return n; };

test('24 rotations, a solved cube, and the standard facelets after one turn of each face', () => {
  assert.equal(ROT.length, 24);
  assert.equal(faceletText(solvedCube()), SOLVED);
  // Kociemba's facelet order: known strings after single turns
  assert.equal(faceletText(applied(solvedCube(), parseMoves('U'))), 'UUUUUUUUUBBBRRRRRRRRRFFFFFFDDDDDDDDDFFFLLLLLLLLLBBBBBB');
  assert.equal(faceletText(applied(solvedCube(), parseMoves('R'))), 'UUFUUFUUFRRRRRRRRRFFDFFDFFDDDBDDBDDBLLLLLLLLLUBBUBBUBB');
  assert.equal(faceletText(applied(solvedCube(), parseMoves('F'))), 'UUUUUULLLURRURRURRFFFFFFFFFRRRDDDDDDLLDLLDLLDBBBBBBBBB');
  assert.equal(faceletText(applied(solvedCube(), parseMoves('D'))), 'UUUUUUUUURRRRRRFFFFFFFFFLLLDDDDDDDDDLLLLLLBBBBBBBBBRRR');
  assert.equal(faceletText(applied(solvedCube(), parseMoves('L'))), 'BUUBUUBUURRRRRRRRRUFFUFFUFFFDDFDDFDDLLLLLLLLLBBDBBDBBD');
  assert.equal(faceletText(applied(solvedCube(), parseMoves('B'))), 'RRRUUUUUURRDRRDRRDFFFFFFFFFDDDDDDLLLULLULLULLBBBBBBBBB');
});

test('known orders and identities', () => {
  assert.equal(order("R U R' U'"), 6);
  assert.equal(order('R U'), 105);
  assert.equal(order("R U2 D' B D'"), 1260); // the largest order there is
  assert.equal(order("R U R' U R U2 R'"), 6);
  assert.ok(isSolved(applied(solvedCube(), parseMoves("R U R' U' R' F R2 U' R' U' R U R' F' R U R' U' R' F R2 U' R' U' R U R' F'")))); // T perm twice
});

test('facelet permutations (what the server replays with) agree with the cubies', () => {
  for (let k = 0; k < 200; k++) {
    const ms = randomMoves(30);
    let s = SOLVED;
    for (const m of ms) for (let q = 0; q <= m % 3; q++) { const p = FACELET_PERM[Math.floor(m / 3)]; s = Array.from(p, (i) => s[i]).join(''); }
    const c = applied(solvedCube(), ms);
    assert.equal(faceletText(c), s);
    const back = fromFacelets(s);
    assert.ok(back);
    assert.equal(faceletText(back), s);
    assert.ok(isSolved(applied(back, invMoves(ms))));
    assert.equal(cubiesInLayer(c, k % 6).length, 9);
  }
  assert.equal(fromFacelets('U'.repeat(54)), null);
});

test('mergedLength counts the turns a person made', () => {
  const n = (s: string) => mergedLength(parseMoves(s));
  assert.equal(n("R R"), 1); assert.equal(n("R R'"), 0); assert.equal(n("R L R"), 2); assert.equal(n("R L R'"), 1); assert.equal(n("R U R'"), 3); assert.equal(n('R L U R'), 4);
});

// ── the zone → move mapping, in all 24 ways of holding the cube, against the geometry itself ──
test('a swipe moves the stickers under the finger the way the finger went, in every orientation', () => {
  const zones: [Zone, number, number][] = [];
  for (const col of [0, 1, 2] as const) for (const row of [0, 1, 2] as const) for (const [dx, dy] of [[60, 5], [-60, -5], [5, 60], [-5, -60]]) zones.push([{ col, row }, dx, dy]);
  let layers = 0;
  for (let view = 0; view < 24; view++) for (const [z, dx, dy] of zones) {
    const m = swipeMove(z, dx, dy);
    const horizontal = Math.abs(dx) > Math.abs(dy);
    const wantsLayer = horizontal ? z.row !== 1 : z.col !== 1;
    assert.equal(m !== 'cube', wantsLayer);
    if (m === 'cube') continue;
    layers++;
    const body = moveInView(view, m as Move);
    assert.equal(moveOnScreen(view, body), m);
    // take the front sticker at the edge the player swiped on; after the turn, seen on screen, it must have left the
    // front face towards the side the finger moved to
    const start: Vec = horizontal ? [0, z.row === 0 ? 1 : -1, 1] : [z.col === 2 ? 1 : -1, 0, 1];
    const inv = ROT.findIndex((_, r) => NORMAL.every((n) => { const w = rotVec(r, rotVec(view, n)); return w.every((x, i) => x === n[i]); }));
    const c0 = solvedCube();
    const bodySlot = rotVec(inv, start);
    const cubie = cubiesInLayer(c0, Math.floor(body / 3)).find((c) => HOMES[c].every((x, i) => x === bodySlot[i]));
    assert.notEqual(cubie, undefined, 'the swiped layer holds the sticker under the finger');
    const after = turn(c0, body);
    const now = rotVec(view, rotVec(after[cubie!], HOMES[cubie!]));
    if (horizontal) assert.equal(Math.sign(now[0]), Math.sign(dx)); else assert.equal(Math.sign(now[1]), -Math.sign(dy));
  }
  assert.equal(layers, 24 * 24);
});
test('zones and direction lock', () => {
  assert.deepEqual(zoneAt(10, 10, gridOf(375, 700)), { col: 0, row: 0 });
  assert.deepEqual(zoneAt(370, 690, gridOf(375, 700)), { col: 2, row: 2 });
  const g = gridOf(375, 700); assert.deepEqual(zoneAt((g.x1 + g.x2) / 2, (g.y1 + g.y2) / 2, g), { col: 1, row: 1 });
  assert.equal(lockAxis({ col: 2, row: 0 }, 3, 3), null);
  assert.equal(lockAxis({ col: 2, row: 0 }, 6, 5.5), null); // slanted: wait
  assert.equal(lockAxis({ col: 2, row: 0 }, 12, 11), 'x'); // but not for long
  assert.equal(lockAxis({ col: 1, row: 0 }, 6, 8), null); // top middle, slanted: wait
  assert.equal(lockAxis({ col: 1, row: 0 }, 11, 12), 'x'); // still slanted: the top layer, which is what that zone is for
  assert.equal(lockAxis({ col: 1, row: 0 }, 1, 12), 'y'); // straight down there turns the cube
  assert.deepEqual(gripFor({ col: 1, row: 1 }, 'x'), { kind: 'cube' });
});

test('turning the whole cube', () => {
  const v = viewWith(3, 2); // yellow (D) on top, green in front
  assert.equal(faceInView(v, 0), 3); assert.equal(faceInView(v, 2), 2); assert.equal(viewOfFace(v, 0), 3);
  assert.equal(faceInView(turnView(0, 0, 1), 4), 2); // y: the front goes to the left
  assert.equal(faceInView(turnView(0, 1, 1), 0), 2); // x: the front goes up
  assert.equal(moveInView(turnView(0, 0, 1), mv(1, 1)), mv(5, 1)); // after y the right layer is B
});

test('only the centre block of the front is the centre: every other block seen belongs to its own layer, on every screen', () => {
  for (const [w, h, free] of [[320, 568, { top: 132, bottom: 76 }], [360, 740, { top: 132, bottom: 76 }], [375, 812, { top: 132, bottom: 76 }], [430, 932, { top: 96, bottom: 96 }], [812, 375, { top: 8, bottom: 8 }], [1280, 760, { top: 132, bottom: 76 }]] as const) {
    const c = camera(w, h, free), m = lookMatrix(TILT.yaw, TILT.pitch), g = gridOf(w, h, free);
    const at = (x: number, y: number, z: number) => {
      const X = m[0] * x + m[3] * y + m[6] * z, Y = m[1] * x + m[4] * y + m[7] * z, Z = m[2] * x + m[5] * y + m[8] * z;
      const k = (c.unit * (c.z - 1.5)) / (c.z - Z); return [c.cx + X * k, c.cy - Y * k] as const;
    };
    // the middle 60% of every block on the front
    for (const col of [0, 1, 2] as const) for (const row of [0, 1, 2] as const) for (const dx of [-0.3, 0, 0.3]) for (const dy of [-0.3, 0, 0.3]) {
      const z = zoneAt(...at(col - 1 + dx, 1 - row + dy, 1.5), g), where = `${w}x${h} block ${col},${row} ${dx},${dy}: ${z.col},${z.row}`;
      // a corner may be read as the edge beside it only in the direction that turns no layer of its own
      if (col === 1 && row === 1) assert.deepEqual(z, { col, row }, where);
      else { if (col !== 1) assert.equal(z.col, col, where); if (row !== 1) assert.equal(z.row, row, where); }
    }
    for (const row of [0, 1, 2]) for (const z of [-1, 0, 1]) assert.deepEqual(zoneAt(...at(1.5, 1 - row, z), g), { col: 2, row }, `the right side, ${w}x${h} ${row},${z}`);
    for (const col of [-1, 0, 1]) assert.equal(zoneAt(...at(col, 1.5, 0), g).row, 0, 'the top side');
    // straight up from under the middle of the picture still brings the bottom to the front
    if (h > w) assert.equal(zoneAt(c.cx, c.cy + 2.3 * c.unit, g).col, 1);
    assert.ok(g.x2 - g.x1 >= 44 && g.y2 - g.y1 >= 44, `${w}x${h}: a finger fits the centre: ${(g.x2 - g.x1).toFixed(0)}x${(g.y2 - g.y1).toFixed(0)}`);
    if (w === 375) console.log(`   375 px phone: centre ${(g.x2 - g.x1).toFixed(0)}x${(g.y2 - g.y1).toFixed(0)}, left zone ${g.x1.toFixed(0)}, right zone ${(w - g.x2).toFixed(0)}; was 125x${(2 * g.twist.h).toFixed(0)}, 125, 125`);
  }
});
