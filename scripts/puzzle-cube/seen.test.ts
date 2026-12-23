// What the player sees is what turns. The expected answer never comes from the zone or view code: the blocks are put
// through the camera that draws them, and the layer and its direction are read off the picture.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TILT, camera, gridOf, lookMatrix, rowBend } from '../../src/lib/cube/camera';
import { HOME, applied, faceInView, faceletText, mv, randomMoves, solvedCube, type Cube, type Move } from '../../src/lib/cube/engine';
import { KEY_FACE } from '../../src/lib/cube/gesture';
import { Hands } from '../../src/lib/cube/hands';
import { CUT, Motion, ROT_Q, type Quat } from '../../src/lib/cube/motion';

const W = 375, H = 812, FREE = { top: 132, bottom: 76 }, CAM = camera(W, H, FREE), LOOK = lookMatrix(TILT.yaw, TILT.pitch), G = gridOf(W, H, FREE, 34);
const rng = (a: number) => () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
type P3 = [number, number, number];
const rot = (q: Quat, v: P3): P3 => { const [x, y, z, w] = q, tx = 2 * (y * v[2] - z * v[1]), ty = 2 * (z * v[0] - x * v[2]), tz = 2 * (x * v[1] - y * v[0]); return [v[0] + w * tx + y * tz - z * ty, v[1] + w * ty + z * tx - x * tz, v[2] + w * tz + x * ty - y * tx]; };
/** Every block's middle as drawn: px on the screen, and how near it is. */
function picture(m: Motion) {
  const q = new Float32Array(104); m.pose(q); const view = m.drawnView();
  return HOME.map((h, c) => {
    const p = rot(view, rot([q[c * 4], q[c * 4 + 1], q[c * 4 + 2], q[c * 4 + 3]], [h[0], h[1], h[2]]));
    const e = [0, 1, 2].map((r) => LOOK[r] * p[0] + LOOK[3 + r] * p[1] + LOOK[6 + r] * p[2]), far = CAM.z - e[2];
    return { x: W / 2 + (e[0] * CAM.dist / CAM.aspect / far) * W / 2, y: H / 2 - ((e[1] * CAM.dist - CAM.shift * far) / far) * H / 2, near: e[2], at: p };
  });
}
type Pic = ReturnType<typeof picture>;
/** The nine blocks that look like the top / bottom / left / right one. */
function layerSeen(pic: Pic, side: 'top' | 'bottom' | 'left' | 'right') {
  const up = side === 'top' || side === 'bottom', k = up ? 1 : 0, sign = side === 'top' || side === 'right' ? 1 : -1;
  const set = pic.flatMap((p, c) => (p.at[k] * sign > 0.5 ? [c] : []));
  assert.equal(set.length, 9);
  // and on the screen it lies on that side of the rest, block by block of the same depth and row
  const mid = (cs: number[]) => cs.reduce((sum, c) => sum + pic[c][up ? 'y' : 'x'], 0) / cs.length, rest = pic.map((_, c) => c).filter((c) => !set.includes(c));
  assert.ok((mid(set) - mid(rest)) * (up ? -sign : sign) > 30, `the ${side} is seen at the ${side}`);
  return set;
}

type Rig = { m: Motion; h: Hands; log: Move[]; t: number; held: number[]; off: number[] };
const angle = (a: Quat, b: Quat) => (2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]))) * 180) / Math.PI;
function rig(cube: Cube = solvedCube(), view = 0): Rig {
  const m = new Motion(cube, view), log: Move[] = [], h = new Hands(m);
  h.resize(W, H, G, CAM.unit); m.onCommit = (c) => log.push(c.move);
  const held: number[] = [], off: number[] = [];
  // off: degrees between the cube as drawn when the layer is taken and the upright way it was read from
  h.onGrip = (k) => { if (k === 'layer') { held.push(m.view); off.push(angle(m.viewQ, ROT_Q[m.view])); } };
  return { m, h, log, t: 0, held, off };
}
/** No two crossing layers are ever open at once: blocks would pass through each other. */
function solid(m: Motion) {
  const open = m.turns.filter((t) => Math.abs(t.a - Math.round(t.a)) > CUT + 0.05 && Math.abs(t.a - t.target) > 0.05).map((t) => t.face % 3);
  assert.ok(new Set(open).size <= 1, 'blocks pass through each other');
}
type Go = { id: number; from: [number, number]; to: [number, number]; at: number; ms: number; via?: [number, number] };
function run(r: Rig, go: Go[], tail = 900, each?: (t: number) => void) {
  const ev: { t: number; k: number; f: () => void }[] = []; let k = 0;
  for (const s of go) {
    const pts = s.via ? [s.from, s.via, s.to] : [s.from, s.to], at = (u: number): [number, number] => { const n = pts.length - 1, i = Math.min(n - 1, Math.floor(u * n)), w = u * n - i; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * w, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * w]; };
    const T = r.t + s.at;
    ev.push({ t: T, k: k++, f: () => r.h.down(s.id, ...s.from, T) });
    for (let d = 1000 / 90; d < s.ms; d += 1000 / 90) ev.push({ t: T + d, k: k++, f: () => r.h.move(s.id, ...at(d / s.ms), T + d) });
    ev.push({ t: T + s.ms, k: k++, f: () => r.h.up(s.id, ...s.to, T + s.ms) });
  }
  const end = Math.max(...ev.map((e) => e.t)) + tail;
  for (let t = r.t; t < end; t += 1000 / 60) ev.push({ t, k: k++, f: () => { r.m.step(1 / 60); solid(r.m); each?.(t); } });
  ev.sort((a, b) => a.t - b.t || a.k - b.k).forEach((e) => e.f());
  r.t = end;
}
const cx = [G.x1 / 2, (G.x1 + G.x2) / 2, (G.x2 + W) / 2], cy = [G.y1 * 0.6, (G.y1 + G.y2) / 2, (G.y2 + G.end) / 2];
type Swipe = { col: number; row: number; axis: 'x' | 'y'; dir: 1 | -1 };
const SWIPES: Swipe[] = [0, 1, 2].flatMap((col) => [0, 1, 2].flatMap((row) => (['x', 'y'] as const).flatMap((axis) => ([1, -1] as const).map((dir) => ({ col, row, axis, dir })))));
const isLayer = (s: Swipe) => (s.axis === 'x' ? s.row !== 1 : s.col !== 1);
const sideOf = (s: Swipe) => (s.axis === 'x' ? (s.row === 0 ? 'top' : 'bottom') : s.col === 0 ? 'left' : 'right');
const LAYERS = SWIPES.filter(isLayer), ROUND = SWIPES.filter((s) => !isLayer(s));
const goOf = (s: Swipe, id: number, at: number, ms: number, len = 118): Go => { const d = (len / 2) * s.dir, x = cx[s.col], y = cy[s.row] + rowBend(s.axis === 'x' ? x - d : x, G); return s.axis === 'x' ? { id, at, ms, from: [x - d, y], to: [x + d, y] } : { id, at, ms, from: [x, y - d], to: [x, y + d] }; };
const same = (a: Quat, b: Quat) => Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]) > 0.99999;
const poseOf = (m: Motion) => { const o = new Float32Array(104); m.pose(o); return o; };
/** What is drawn is the cube, upright, at the usual tilt. */
function atRest(r: Rig) {
  assert.equal(r.m.turns.length, 0);
  for (const p of picture(r.m)) for (const v of p.at) assert.ok(Math.abs(v - Math.round(v)) < 0.002, 'upright');
  const a = poseOf(r.m), b = poseOf(new Motion(r.m.cube));
  for (let c = 0; c < 26; c++) assert.ok(same([...a.slice(c * 4, c * 4 + 4)] as Quat, [...b.slice(c * 4, c * 4 + 4)] as Quat), 'the picture is the cube');
}
/** Makes a swipe on a cube at rest and checks it against the picture before, during and after. */
function check(r: Rig, s: Swipe, ms = 90) {
  const before = picture(r.m), n = r.log.length; let during: Pic | null = null;
  run(r, [goOf(s, 1, 0, ms)], 700, () => { if (!during && r.m.turns.length && Math.abs(r.m.turns[0].a) > 0.25 && Math.abs(r.m.turns[0].a) < 0.7) during = picture(r.m); });
  assert.ok(during, 'seen on the way'); assert.equal(r.log.length, n + 1);
  const moved = before.map((p, c) => ({ c, d: Math.hypot(...p.at.map((v, i) => v - during![c].at[i])) }));
  const want = layerSeen(before, sideOf(s));
  assert.ok(moved.every((x) => x.d <= 0.02 || want.includes(x.c)), 'only blocks of the layer seen there move');
  assert.equal(moved.filter((x) => x.d > 0.02).length, 8, 'eight blocks go round, the middle one turns on the spot');
  // the near side of the layer goes the way the finger went, on the screen
  const front = want.filter((c) => before[c].at[2] > 0.5), k = s.axis;
  const go = front.reduce((a, c) => a + during![c][k] - before[c][k], 0) / 3;
  assert.ok(go * s.dir > 8, `goes with the finger (${go.toFixed(1)} px)`);
  atRest(r);
}
const viewKey = (m: Motion) => picture(m).map((p) => p.at.map(Math.round).join()).join(' ');

test('all 24 ways of holding, reached by dragging the whole cube: every zone turns the layer seen there, with the finger', () => {
  // walk through the ways with real centre drags and edge flicks
  const seen = new Map<string, number>(), todo = [0]; let checks = 0;
  for (let i = 0; i < todo.length; i++) {
    const start = todo[i], r0 = rig(solvedCube(), start), key = viewKey(r0.m);
    if (seen.has(key)) continue;
    seen.set(key, start);
    for (const s of LAYERS) for (const ms of [70, 320]) { check(rig(applied(solvedCube(), randomMoves(12, rng(checks))), start), s, ms); checks++; }
    for (const s of ROUND) {
      const r = rig(solvedCube(), start), before = picture(r.m);
      run(r, [goOf(s, 1, 0, 100)]); atRest(r); assert.deepEqual(r.log, []);
      // the middle of the front has gone a quarter the finger's way: up, down, left or right
      const front = before.findIndex((p) => p.at[2] > 0.9 && Math.abs(p.at[0]) + Math.abs(p.at[1]) < 0.1), to = picture(r.m)[front].at;
      assert.ok((s.axis === 'x' ? to[0] * s.dir : -to[1] * s.dir) > 0.99, 'the front goes with the finger');
      todo.push(r.m.view);
    }
  }
  assert.equal(seen.size, 24); assert.equal(checks, 24 * 24 * 2);
  console.log(`   ${checks} layer swipes in ${seen.size} ways of holding`);
});

test('a flick up from the bottom middle brings the bottom to the front, down from the top middle the top', () => {
  for (const [row, dir, side] of [[2, -1, 'bottom'], [0, 1, 'top']] as const) for (let v = 0; v < 24; v++) {
    const r = rig(solvedCube(), v), set = layerSeen(picture(r.m), side);
    run(r, [goOf({ col: 1, row, axis: 'y', dir }, 1, 0, 90)]);
    const now = picture(r.m); assert.deepEqual(set.filter((c) => now[c].at[2] > 0.9), set); atRest(r); assert.deepEqual(r.log, []);
  }
  // and the corners beside it still turn the left and the right
  for (const col of [0, 2]) { const r = rig(); check(r, { col, row: 2, axis: 'y', dir: -1 }); }
});

test('any drag of the whole cube, however crooked, ends upright, a quarter this way or that', () => {
  const rnd = rng(5); let stayed = 0;
  for (let i = 0; i < 1500; i++) {
    const v = Math.floor(rnd() * 24), r = rig(solvedCube(), v), p = (): [number, number] => [30 + rnd() * 315, 60 + rnd() * 680];
    const from: [number, number] = [cx[1] + (rnd() - 0.5) * 50, cy[1] + (rnd() - 0.5) * 50], before = picture(r.m);
    run(r, [{ id: 1, from, via: p(), to: p(), at: 0, ms: 60 + rnd() * 900 }], 700);
    atRest(r); assert.deepEqual(r.log, [], 'crossing other zones never turns a layer');
    const now = picture(r.m), turnedX = now.every((q, c) => Math.abs(q.at[0] - before[c].at[0]) < 0.01), turnedY = now.every((q, c) => Math.abs(q.at[1] - before[c].at[1]) < 0.01);
    assert.ok(turnedX || turnedY, 'never rolled'); if (turnedX && turnedY) stayed++;
  }
  console.log(`   1500 crooked drags: ${stayed} came back to where they were`);
});

test('a swipe while the cube is still settling, or with a finger still on it, turns what will be seen there', () => {
  const rnd = rng(11); let n = 0, far = 0;
  for (let i = 0; i < 6000; i++) {
    const v = Math.floor(rnd() * 24), look = ROUND[Math.floor(rnd() * ROUND.length)], s = LAYERS[Math.floor(rnd() * LAYERS.length)];
    const ms = 60 + rnd() * 500, gap = rnd() * 260 - 60; // from 60 ms before the finger is up to 200 ms after
    const r = rig(solvedCube(), v), go = goOf(look, 1, 0, ms, 60 + rnd() * 200), at = Math.max(5, ms + gap);
    run(r, [go, goOf(s, 2, at, 50 + rnd() * 200)], 900); atRest(r);
    assert.equal(r.log.length, 1, 'neither dropped nor doubled'); n++;
    // read from the way the cube was let go to, or, under a finger, from the nearest one: never from the one it has left
    if (gap < 0) { assert.ok(r.off[0] < 88, `${r.off[0]}`); if (r.held[0] === v) assert.ok(r.off[0] < 52, `still read from ${r.off[0].toFixed(0)}° ago`); else far++; }
    // one at a time, on a cube that has come to rest: the same layer. (A finger still on the cube when the layer goes
    // has either turned it already, or waits and goes on after the layer.)
    const slow = rig(solvedCube(), v); if (gap >= 0) { run(slow, [go]); } else { slow.m.setView(r.held[0]); run(slow, [goOf(ROUND[0], 9, 0, 1, 0)]); }
    check(slow, s);
    assert.equal(slow.log[0], r.log[0], 'the layer that is seen there');
  }
  console.log(`   ${n} swipes from 60 ms before to 200 ms after the cube was let go (${far} with it already turned under the finger)`);
});

test('mixed at speed: centre drags, edge flicks and layer swipes on each other\'s heels give the same cube as one at a time', () => {
  const rnd = rng(23); let turns = 0;
  for (let round = 0; round < 250; round++) {
    const fast = rig(), slow = rig(), go: Go[] = []; let at = 5;
    for (let i = 0; i < 40; i++) {
      const s = rnd() < 0.35 ? ROUND[Math.floor(rnd() * ROUND.length)] : LAYERS[Math.floor(rnd() * LAYERS.length)], ms = 45 + rnd() * 60, g = goOf(s, i, at, ms, 70 + rnd() * 90);
      go.push(g); at += ms + rnd() * 60; // the next finger lands up to 60 ms after this one has left
      if (isLayer(s)) { const want = layerSeen(picture(slow.m), sideOf(s)), n = slow.log.length; run(slow, [{ ...g, at: 0 }]); assert.equal(slow.log.length, n + 1); assert.equal(want.length, 9); turns++; } else run(slow, [{ ...g, at: 0 }]);
    }
    run(fast, go); atRest(fast);
    assert.deepEqual(fast.log, slow.log); assert.equal(faceletText(fast.m.cube), faceletText(slow.m.cube)); assert.equal(viewKey(fast.m), viewKey(slow.m));
  }
  console.log(`   ${turns} layer swipes among ${250 * 40} gestures`);
});

test('two fingers: every pair of layer swipes, together and 20, 50, 100 ms apart, quick and slow', () => {
  const alone = new Map(LAYERS.map((s) => { const r = rig(); check(r, s); return [s, r.log[0]]; }));
  let n = 0, together = 0;
  for (const a of LAYERS) for (const b of LAYERS) for (const gap of [0, 20, 50, 100]) for (const [ma, mb] of [[80, 80], [200, 200], [420, 420], [420, 80], [80, 420]]) {
    const r = rig(), want = [alone.get(a)!, alone.get(b)!], cross = Math.floor(want[0] / 3) % 3 !== Math.floor(want[1] / 3) % 3; let both = false;
    run(r, [goOf(a, 1, 5, ma), goOf(b, 2, 5 + gap, mb)], 900, () => { if (r.m.turns.filter((t) => Math.abs(t.a) > CUT + 0.03 && Math.abs(t.a) < 0.97 - CUT).length === 2) both = true; });
    atRest(r); n++;
    // both count, once each; opposite and equal layers come to the same cube in any order, crossing ones go in the order they began to move
    assert.deepEqual([...r.log].sort(), [...want].sort(), JSON.stringify({ a, b, gap, ma, mb, log: r.log }));
    if (cross && (gap > 0 && ma <= mb)) assert.deepEqual(r.log, want, 'first come, first served');
    assert.equal(faceletText(r.m.cube), faceletText(applied(solvedCube(), r.log)));
    const opposite = !cross && Math.floor(want[0] / 3) !== Math.floor(want[1] / 3);
    if (opposite && gap <= 20 && ma === mb) { assert.ok(both, 'opposite layers move at the same time'); together++; }
    if (cross) assert.ok(!both, 'crossing layers do not');
  }
  console.log(`   ${n} pairs, ${together} of them opposite layers seen moving together`);
});

test('two thumbs each hold their own layer, and each layer follows its own finger', () => {
  const r = rig(), [xl, xr, y] = [cx[0], cx[2], cy[1]];
  r.h.down(1, xl, y, 0); r.h.down(2, xr, y, 4);
  for (let k = 1; k <= 40; k++) { const t = k * 12; r.h.move(1, xl, y + k, t); r.h.move(2, xr, y + k * 1.5, t + 2); r.m.step(0.012); }
  const [l, rr] = ['left', 'right'].map((s) => r.m.turns.find((t) => t.face === (s === 'left' ? 4 : 1))!);
  assert.ok(l.held && rr.held && l.a > 0.2 && l.a < 0.4 && rr.a < -0.35, `${l.a} ${rr.a}`);
  // the left one is taken back, the right one goes on
  for (let k = 1; k <= 30; k++) { r.h.move(1, xl, y + 40 - k, 480 + k * 12); r.h.move(2, xr, y + 60 + k, 482 + k * 12); r.m.step(0.012); }
  r.h.up(1, xl, y + 10, 900); r.h.up(2, xr, y + 90, 905);
  assert.deepEqual(r.log, [mv(1, -1)]); r.t = 905; run(r, [goOf(ROUND[0], 9, 0, 1, 0)]); atRest(r);
});

test('a layer starts exactly with the finger, is pulled home near a quarter, comes back when dragged back, and goes on to a half turn', () => {
  // px the sticker under the finger moves on the screen for the finger's own px, over the first 20 px
  const r = rig(), x = cx[2], y = cy[1]; r.h.down(1, x, y, 0); r.h.move(1, x, y - 10, 100); r.m.step(1 / 60); const p0 = picture(r.m); r.h.move(1, x, y - 30, 300); r.m.step(1 / 60); const p1 = picture(r.m);
  const front = p0.findIndex((p) => p.at[0] > 0.5 && Math.abs(p.at[1]) < 0.4 && p.at[2] > 0.5), k = 1.5 / Math.hypot(p0[front].at[1], p0[front].at[2]);
  const ratio = ((p0[front].y - p1[front].y) * k) / 20; assert.ok(ratio > 0.8 && ratio < 1.25, `with the finger: ${ratio.toFixed(2)}`);
  let q = 0; for (let d = 30; d < 135; d++) { r.h.move(1, x, y - d, 300 + d * 12); r.m.step(0.012); if (r.m.turns[0].a > 0.999) { q = d; break; } }
  assert.ok(q > 100 && q < 125, `home at ${q} px`);
  for (let d = q; d >= 12; d--) { r.h.move(1, x, y - d, 3000 + (q - d) * 12); r.m.step(0.012); }
  r.h.up(1, x, y - 12, 4400); assert.deepEqual(r.log, [], 'dragged back: nothing happened');
  const long = rig(); run(long, [{ id: 1, from: [x, y + 130], to: [x, y - 110], at: 0, ms: 900 }]); assert.deepEqual(long.log, [mv(1, 2)]); atRest(long);
  console.log(`   the layer goes ${ratio.toFixed(2)} px for 1 px of the finger, snaps home at ${q} px`);
});

test('taken away by the phone, or begun on its edge: no turn', () => {
  const r = rig(); r.h.down(1, cx[1] - 40, cy[2], 0); for (let k = 1; k < 8; k++) r.h.move(1, cx[1] - 40 + k * 7, cy[2], k * 25); r.h.cancel(1); r.t = 200;
  run(r, [{ id: 2, from: [100, H - 10], to: [280, H - 12], at: 10, ms: 90 }]); assert.deepEqual(r.log, []); atRest(r);
});

test('keys: the letter is the layer seen there, both of a pair at once count, and one the cube is turned under', () => {
  for (let v = 0; v < 24; v++) for (const [code, side] of [['KeyU', 'top'], ['KeyD', 'bottom'], ['KeyL', 'left'], ['KeyR', 'right'], ['KeyF', 'front'], ['KeyB', 'back']] as const) {
    const r = rig(solvedCube(), v), before = picture(r.m), key = (c: string, q = 1) => { const f = faceInView(r.m.view, KEY_FACE[c]); r.h.makeWay(f); r.m.play(mv(f, q)); };
    key(code); for (let i = 0; i < 3; i++) { r.m.step(1 / 60); solid(r.m); }
    const now = picture(r.m), moved = before.flatMap((p, c) => (Math.hypot(...p.at.map((x, i) => x - now[c].at[i])) > 0.02 ? [c] : []));
    const want = side === 'front' || side === 'back' ? before.flatMap((p, c) => (p.at[2] * (side === 'front' ? 1 : -1) > 0.5 ? [c] : [])) : layerSeen(before, side);
    assert.equal(moved.length, 8); assert.ok(moved.every((c) => want.includes(c)));
  }
  for (const [a, b] of [['KeyL', 'KeyR'], ['KeyU', 'KeyD'], ['KeyF', 'KeyB'], ['KeyR', 'KeyU']] as const) for (const [qa, qb] of [[1, 1], [1, -1], [-1, 1]]) {
    const r = rig(); for (const [c, q] of [[a, qa], [b, qb]] as const) { const f = faceInView(r.m.view, KEY_FACE[c]); r.h.makeWay(f); r.m.play(mv(f, q)); }
    r.m.step(1 / 60); const going = r.m.turns.filter((t) => t.a !== 0).length; assert.equal(going, a === 'KeyR' ? 1 : 2);
    assert.equal(r.log.length, 2); for (let i = 0; i < 60; i++) { r.m.step(1 / 60); solid(r.m); } atRest(r);
  }
  // an arrow, then a letter in the same breath
  const r = rig(); r.h.look(0, 1); const f = faceInView(r.m.view, KEY_FACE.KeyR); r.h.makeWay(f); r.m.play(mv(f, 1));
  for (let i = 0; i < 60; i++) r.m.step(1 / 60); const s = rig(solvedCube(), r.m.view); check(s, { col: 2, row: 1, axis: 'y', dir: -1 }); assert.equal(r.log[0], s.log[0]);
});
