// Swipes, overlapping turns and the whole-cube drag, driven the way a phone reports them (60–120 pointer events a second).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applied, faceletText, mv, moveInView, randomMoves, solvedCube, turnView, type Move } from '../../src/lib/cube/engine';
import { Motion } from '../../src/lib/cube/motion';
import { Hands } from '../../src/lib/cube/hands';
import { gridOf } from '../../src/lib/cube/camera';
import { gripFor, type Zone } from '../../src/lib/cube/gesture';

const W = 375, H = 700;
function rig() {
  const m = new Motion(), log: Move[] = [], h = new Hands(m);
  h.resize(W, H);
  m.onCommit = (c) => log.push(c.move);
  let lands = 0; m.onLand = () => { lands++; };
  return { m, h, log, lands: () => lands };
}
type Swipe = { id: number; from: [number, number]; to: [number, number]; at: number; ms: number };
/** Runs swipes on one clock, pointer events and frames mixed as in a browser. */
function run(r: ReturnType<typeof rig>, swipes: Swipe[], hz = 60, frame = 1000 / 60, tail = 900) {
  const ev: { t: number; f: () => void }[] = [];
  for (const s of swipes) {
    const at = (u: number): [number, number] => [s.from[0] + (s.to[0] - s.from[0]) * u, s.from[1] + (s.to[1] - s.from[1]) * u];
    ev.push({ t: s.at, f: () => r.h.down(s.id, ...s.from, s.at) });
    for (let t = 1000 / hz; t < s.ms; t += 1000 / hz) ev.push({ t: s.at + t, f: () => r.h.move(s.id, ...at(t / s.ms), s.at + t) });
    ev.push({ t: s.at + s.ms, f: () => r.h.up(s.id, ...s.to, s.at + s.ms) });
  }
  const end = Math.max(...ev.map((e) => e.t)) + tail;
  for (let t = 0; t < end; t += frame) ev.push({ t, f: () => r.m.step(frame / 1000) });
  ev.sort((a, b) => a.t - b.t).forEach((e) => e.f());
}
const G = gridOf(W, H), midX = (G.x1 + G.x2) / 2, midY = (G.y1 + G.y2) / 2;
const mid = (z: Zone): [number, number] => [[G.x1 / 2, midX, (G.x2 + W) / 2][z.col], [G.y1 / 2, midY, (G.y2 + H) / 2][z.row]];
/** A swipe of a random comfortable length for a screen move, from a random fitting zone. */
function swipeFor(m: Move, id: number, at: number, ms: number, rnd: () => number): Swipe {
  const f = Math.floor(m / 3), cw = m % 3 === 0;
  const zs: Zone[] = f === 0 || f === 3 ? ([0, 1, 2] as const).map((col) => ({ col, row: f === 0 ? 0 : 2 })) : ([0, 1, 2] as const).map((row) => ({ col: f === 1 ? 2 : 0, row }));
  const z = zs[Math.floor(rnd() * 3)], axis = f === 0 || f === 3 ? 'x' : 'y', g = gripFor(z, axis);
  if (g.kind !== 'layer') throw new Error('zone');
  const [x, y] = mid(z), len = (45 + rnd() * 110) * g.sign * (cw ? 1 : -1), off = (rnd() - 0.5) * Math.abs(len) * 0.8;
  const x0 = x + (rnd() - 0.5) * 60, y0 = y + (rnd() - 0.5) * 100;
  return { id, from: [x0, y0], to: axis === 'x' ? [x0 + len, y0 + off] : [x0 + off, y0 + len], at, ms };
}
const rng = (a: number) => () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** What is drawn once everything has landed. */
const drawn = (m: Motion) => { const p = new Float32Array(104); m.pose(p); return p; };
const settled = (m: Motion) => { assert.equal(m.turns.length, 0); const a = drawn(m), b = drawn(new Motion(m.cube)); for (let i = 0; i < 104; i += 4) { let d = 0; for (let k = 0; k < 4; k++) d += a[i + k] * b[i + k]; assert.ok(Math.abs(d) > 0.9999, 'the picture is the cube'); } };

for (const [name, gap, ms, hz] of [['one thumb, 6 turns a second', 165, 90, 60], ['two thumbs, 12 turns a second', 83, 80, 60], ['two thumbs, 20 turns a second, fingers overlapping', 50, 80, 120], ['very short flicks (30 ms)', 60, 30, 60]] as const) {
  test(`no turn is dropped or misread: ${name}`, () => {
    const rnd = rng(7 + gap);
    for (let round = 0; round < 40; round++) {
      const r = rig();
      const want = randomMoves(60, rnd).filter((m) => { const f = Math.floor(m / 3); return f !== 2 && f !== 5 && m % 3 !== 1; });
      run(r, want.map((m, i) => swipeFor(m, i % 5, 100 + i * gap, ms, rnd)), hz);
      assert.deepEqual(r.log, want);
      assert.equal(faceletText(r.m.cube), faceletText(applied(solvedCube(), want)));
      assert.equal(r.lands(), want.length);
      settled(r.m);
    }
  });
}

test('the layer follows a slow finger, and goes back when it is let go early', () => {
  const r = rig();
  run(r, [{ id: 1, from: [320, 400], to: [320, 365], at: 50, ms: 600 }]);
  assert.deepEqual(r.log, []); settled(r.m);
  const s = rig();
  s.h.down(1, 320, 400, 0); for (let t = 16; t <= 480; t += 16) { s.h.move(1, 320, 400 - t * 0.16, t); s.m.step(0.016); }
  assert.equal(s.m.turns.length, 1); assert.ok(s.m.turns[0].a > 0.45 && s.m.turns[0].a < 0.75, 'about 60% of the way');
  s.h.up(1, 320, 400 - 480 * 0.16, 700);
  assert.deepEqual(s.log, [mv(1, 1)]); // R
});

test('a long slow pull makes a half turn, a long fast one a quarter', () => {
  const slow = rig(); run(slow, [{ id: 1, from: [320, 620], to: [320, 330], at: 0, ms: 1100 }]); assert.deepEqual(slow.log, [mv(1, 2)]); settled(slow.m);
  const fast = rig(); run(fast, [{ id: 1, from: [320, 620], to: [320, 330], at: 0, ms: 130 }]); assert.deepEqual(fast.log, [mv(1, 1)]); settled(fast.m);
});

test('opposite layers turn together under two thumbs', () => {
  const r = rig();
  run(r, [{ id: 1, from: [320, 420], to: [320, 330], at: 0, ms: 300 }, { id: 2, from: [50, 330], to: [50, 420], at: 60, ms: 300 }]);
  assert.equal(r.log.length, 2); assert.deepEqual([...r.log].sort(), [mv(1, 1), mv(4, 1)].sort()); settled(r.m);
});

test('the centre turns the whole cube; layers then act on what is seen there', () => {
  const r = rig();
  run(r, [{ id: 1, from: [midX + 10, midY], to: [midX - 70, midY], at: 0, ms: 110 }]); // flick left: y
  assert.equal(r.m.view, turnView(0, 0, 1)); assert.deepEqual(r.log, []);
  run(r, [swipeFor(mv(1, 1), 1, 0, 80, rng(3))]);
  assert.deepEqual(r.log, [moveInView(turnView(0, 0, 1), mv(1, 1))]); settled(r.m);
  const look = rig(); // a small slow look comes back to where it was
  run(look, [{ id: 1, from: [midX, midY], to: [midX + 18, midY - 10], at: 0, ms: 500 }]); assert.equal(look.m.view, 0);
  const calm = rig(); // a calm drag that was clearly meant turns it, whatever the angle came to
  run(calm, [{ id: 1, from: [midX - 20, midY], to: [midX + 55, midY + 2], at: 0, ms: 500 }]); assert.equal(calm.m.view, turnView(0, 0, -1));
  const far = rig(); // dragged most of the way round to the back and let go: upright again, seen from there
  run(far, [{ id: 1, from: [midX - 20, midY], to: [midX + 200, midY], at: 0, ms: 900 }]); assert.equal(far.m.view, turnView(0, 0, -1));
});

test('a two-finger twist in the centre turns the front; two thumbs in the side columns never do', () => {
  const r = rig();
  r.h.down(1, 187, 280, 0); r.h.down(2, 187, 420, 20);
  for (let k = 1; k <= 20; k++) { const a = (k / 20) * 1.1; r.h.move(1, 187 + 70 * Math.sin(a), 350 - 70 * Math.cos(a), 20 + k * 10); r.h.move(2, 187 - 70 * Math.sin(a), 350 + 70 * Math.cos(a), 20 + k * 10); r.m.step(0.01); }
  r.h.up(1, 187 + 70 * Math.sin(1.1), 350 - 70 * Math.cos(1.1), 230); r.h.up(2, 187 - 70 * Math.sin(1.1), 350 + 70 * Math.cos(1.1), 235);
  assert.deepEqual(r.log, [mv(2, 1)]);
  const two = rig();
  run(two, [{ id: 1, from: [320, 400], to: [320, 300], at: 0, ms: 90 }, { id: 2, from: [50, 300], to: [50, 400], at: 5, ms: 90 }]);
  assert.deepEqual([...two.log].sort(), [mv(1, 1), mv(4, 1)].sort());
});

test('from rest a turn shows at once: how far it is after one and two frames, and when it lands', () => {
  const m = new Motion(); m.play(mv(0, 1));
  m.step(1 / 60); const one = m.turns[0].a * 90; m.step(1 / 60); const two = m.turns[0].a * 90;
  assert.ok(one > 8 && two > 25, `${one.toFixed(1)}° ${two.toFixed(1)}°`);
  let t = 2 / 60, peak = 0; while (m.turns.length && t < 1) { m.step(1 / 240); t += 1 / 240; if (m.turns[0]) { if (!peak && m.turns[0].landed) peak = t; } }
  assert.ok(peak < 0.11, `lands ${Math.round(peak * 1000)} ms`);
  console.log(`   key turn: ${one.toFixed(1)}° after 1 frame, ${two.toFixed(1)}° after 2, lands ${Math.round(peak * 1000)} ms, at rest ${Math.round(t * 1000)} ms`);
});
