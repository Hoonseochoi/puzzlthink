// HELL shapes: is an even cut within a finger's reach, and how often does a careful player find it?
//   node --import ./scripts/puzzle-cube/ts.mjs scripts/puzzle-half/hell.ts <raw-hell.json>
// reach   the shape is turned to 72 angles as the server would (whole numbers again), and at every one, for 24 directions of the
//         cut, a line between two points of a 1/2 px grid on a 360 px phone is looked for that reads 50.0 : 50.0. A direction counts when there is one.
// chance  a careful player: picks a line whose error is spread like a bell with the given width (points); what part reads 50.0
//         comes from how the share really moves with the line, so holes and gaps count as they are.
import { readFileSync } from 'node:fs';
import { halver, split, type Cut, type Rings } from '../../src/lib/half/geometry';
import { score, type Raw } from './grade';

const PX = 10000 / (360 * 1.06), TOL = 50;
export function turned(rings: Rings, deg: number): number[][] {
  const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180);
  return rings.map((r) => r.map((_, i) => (i % 2 ? Math.round(5000 + (r[i - 1] - 5000) * s + (r[i] - 5000) * c) : Math.round(5000 + (r[i] - 5000) * c - (r[i + 1] - 5000) * s))));
}
const cache = new Map<Raw, Map<number, number>>();
let seed = 7; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
const bell = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
const line = (ang: number, off: number): Cut => { const c = Math.cos(ang), s = Math.sin(ang), x = 5000 - s * off, y = 5000 + c * off; return [x - c * 7000, y - s * 7000, x + c * 7000, y + s * 7000].map(Math.round) as unknown as Cut; };

console.log('name\tscore\treach\twindow px\tchance (slip 6 px / 10 px / 16 px)\ttrap (centre cut, mean and worst error)');
for (const s of JSON.parse(readFileSync(process.argv[2], 'utf8')) as Raw[]) {
  let ok = 0, all = 0, least = 24, win = 0, bad = 0;
  for (let a = 0; a < 360; a += 5) {
    const was = ok;
    const r = turned(s.rings, a); for (const x of r.flat()) if (x < 100 || x > 9900) bad++;
    for (let k = 0; k < 24; k++) {
      const t = (k * Math.PI) / 24, h = halver(r, t), c = Math.cos(t), q = Math.sin(t); all++;
      // the finger goes down and up about 150 px either side of the middle, each on the half-pixel grid nearest to the fair line; try the neighbours
      const mx = (h[0] + h[2]) / 2, my = (h[1] + h[3]) / 2, g = PX / 2; let hit = false;
      for (let i = -3; i <= 3 && !hit; i++) for (let j = -3; j <= 3 && !hit; j++) {
        const p = [mx - c * 4000 - q * i * g, my - q * 4000 + c * i * g, mx + c * 4000 - q * j * g, my + q * 4000 + c * j * g].map((v) => Math.round(v / g) * g), d = Math.hypot(p[2] - p[0], p[3] - p[1]), ux = ((p[2] - p[0]) / d) * 7000, uy = ((p[3] - p[1]) / d) * 7000, ox = (p[0] + p[2]) / 2, oy = (p[1] + p[3]) / 2;
        if (split(r, [ox - ux, oy - uy, ox + ux, oy + uy].map(Math.round) as unknown as Cut).err < TOL) hit = true;
      }
      if (hit) ok++;
      if (a === 0) { let w = 0; const o = (mx - 5000) * -q + (my - 5000) * c; for (let z = -120; z <= 120; z += 1) if (split(r, line(t, o + z)).err < TOL) w++; win += w / 24 / PX; }
    }
    least = Math.min(least, ok - was);
  }
  const chance = [6, 10, 16].map((slip) => { let n = 0; const M = 60000; for (let i = 0; i < M; i++) { const t = rnd() * Math.PI, h = FAIR(s, t); if (split(s.rings, line(t + bell() * 0.02, h + bell() * slip * PX)).err < TOL) n++; } return ((100 * n) / M).toFixed(2) + '%'; });
  const mid = Array.from({ length: 48 }, (_, k) => split(s.rings, line((k * Math.PI) / 48, 0)).err / 1000);
  console.log([s.ko, score(s).score.toFixed(1), `${ok}/${all}, least ${least} of 24 at an angle${bad ? ` OUTSIDE ${bad}` : ''}`, win.toFixed(2), chance.join(' / '), `${(mid.reduce((x, y) => x + y) / 48).toFixed(1)} / ${Math.max(...mid).toFixed(1)}`].join('\t'));
}
function FAIR(s: Raw, t: number) { const m = (cache.get(s) ?? cache.set(s, new Map()).get(s)!), k = Math.round((t * 180) / Math.PI); if (!m.has(k)) { const h = halver(s.rings, t); m.set(k, ((h[0] + h[2]) / 2 - 5000) * -Math.sin(t) + ((h[1] + h[3]) / 2 - 5000) * Math.cos(t)); } return m.get(k)!; }
