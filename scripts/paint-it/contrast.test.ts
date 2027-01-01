// Paint it: bare cell, wall and paint must be three plain steps of light in every colour set, with normal colour vision and
// with the three kinds of colour blindness (WCAG contrast of relative luminance; simulation: Viénot 1999 / Brettel-style
// matrices on linear RGB). On 은하 boards the two paints also differ by sign and grain; here they only have to stay apart.
//   node --import ./scripts/puzzle-cube/ts.mjs --test scripts/paint-it/contrast.test.ts
import assert from 'node:assert/strict';
import test from 'node:test';
import { DUOS, PALETTES, SPACE } from '../../src/components/paintIt/look';

type RGB = [number, number, number];
const lin = (hex: string): RGB => { const n = parseInt(hex.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255].map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }) as RGB; };
const lum = ([r, g, b]: RGB) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const ratio = (a: RGB, b: RGB) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const EYES: Record<string, number[][]> = {
  normal: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  protan: [[0.11238, 0.88762, 0], [0.11238, 0.88762, 0], [0.00401, -0.00401, 1]],
  deutan: [[0.29275, 0.70725, 0], [0.29275, 0.70725, 0], [-0.02234, 0.02234, 1]],
  tritan: [[1, 0.1446, -0.1446], [0, 0.8592, 0.1408], [0, 0.8592, 0.1408]],
};
const see = (m: number[][], c: RGB) => m.map((r) => Math.max(0, Math.min(1, r[0] * c[0] + r[1] * c[1] + r[2] * c[2]))) as RGB;
const sets = [...PALETTES.map((p) => ({ id: p.id, paints: p.paint as string[], wall: p.wall })), ...DUOS.map((d) => ({ id: d.id, paints: [...d.a, ...d.b], wall: d.wall }))];

for (const [eye, m] of Object.entries(EYES)) test(`bare, wall and paint stand apart (${eye})`, () => {
  let bw = 99, wp = 99, bp = 99;
  const bare = see(m, lin(SPACE.bare));
  for (const s of sets) {
    const wall = see(m, lin(s.wall[0]));
    bw = Math.min(bw, ratio(bare, wall));
    for (const c of s.paints) { const p = see(m, lin(c)); wp = Math.min(wp, ratio(wall, p)); bp = Math.min(bp, ratio(bare, p)); }
  }
  console.log(`${eye}: bare-wall ${bw.toFixed(2)}, wall-paint ${wp.toFixed(2)}, bare-paint ${bp.toFixed(2)}`);
  assert.ok(bw >= 3, `bare and wall ${bw}`); assert.ok(wp >= 2.5, `wall and paint ${wp}`); assert.ok(bp >= 8, `bare and paint ${bp}`);
});

test('the sign in a bare cell, and the two paints of a 은하 board, can be told apart', () => {
  const bare = lin(SPACE.bare);
  for (const d of DUOS) {
    for (const c of [d.a[0], d.b[0]]) assert.ok(ratio(bare, lin(c)) >= 7, d.id);
    for (const [eye, m] of Object.entries(EYES)) for (const a of d.a) for (const b of d.b) {
      const p = see(m, lin(a)), q = see(m, lin(b)), dist = Math.hypot(...p.map((v, i) => Math.sqrt(v) - Math.sqrt(q[i])));
      assert.ok(dist >= (eye === 'tritan' ? 0.02 : 0.1), `${d.id} ${eye} ${a} ${b} ${dist.toFixed(3)}`);
    }
  }
});
