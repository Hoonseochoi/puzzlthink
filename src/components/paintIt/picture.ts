// Paint it: the picture under a board. One galaxy per board (its colours and shape come from the board itself) painted
// twice: `tiles`, bright all over, is what a painted cell shows its piece of (은하: one per colour); `full`, the same galaxy
// in deep space, appears over the whole board when it is done.
import { DUOS, PALETTES, pick, type Look } from './look';

export type Picture = { tiles: HTMLCanvasElement[]; full: HTMLCanvasElement; tints: string[]; wall: readonly [string, string, string]; paint: string[] };
type G = CanvasRenderingContext2D;

const mix = (r: number) => () => { r |= 0; r = r + 0x6d2b79f5 | 0; let t = Math.imul(r ^ r >>> 15, 1 | r); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const rgba = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

/** Points along the galaxy's arms: [x, y, size, which stop, along 0…1]. Shapes: two arms, three arms, a ring, a cloud. */
function arms(r: () => number, kind: number, n: number) {
  const out: [number, number, number, number, number][] = [], turn = r() * Math.PI * 2, wind = (r() < 0.5 ? 1 : -1) * (3.1 + r() * 1.5);
  for (let i = 0; i < n; i++) {
    const t = Math.pow(r(), 0.75);
    let a: number, d: number;
    if (kind === 2) { a = r() * Math.PI * 2; d = 0.58 + (r() - 0.5) * 0.24; }
    else if (kind === 3) { a = r() * Math.PI * 2; d = Math.sqrt(r()) * (0.45 + 0.4 * Math.abs(Math.sin(a * 1.5 + turn))); }
    else { const k = kind === 0 ? 2 : 3; a = turn + (Math.floor(r() * k) / k) * Math.PI * 2 + t * wind + (r() - 0.5) * 0.55; d = 0.08 + t * 0.86 + (r() - 0.5) * 0.08; }
    out.push([Math.cos(a) * d, Math.sin(a) * d * 0.86, 0.05 + r() * 0.13 * (1.2 - t * 0.5), Math.floor(r() * 3), t]);
  }
  return out;
}
function blob(g: G, x: number, y: number, r: number, color: string, a: number) {
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  q.addColorStop(0, rgba(color, a)); q.addColorStop(1, rgba(color, 0));
  g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
}

export function makePicture(W: number, H: number, scale: number, look: Look, seed: number): Picture {
  const duo = look === 'galaxy' ? pick(DUOS, seed) : null, pal = pick(PALETTES, seed), kind = (seed >>> 5) % 4;
  const sets = duo ? [duo.a, duo.b] : [pal.paint], deep = duo?.deep ?? pal.deep, core = duo?.core ?? pal.core;
  // the soft parts are painted small and stretched: a few milliseconds instead of a visible hitch on a phone
  const S = 0.5, w = W * S, h = H * S, R = Math.max(w, h) * 0.56, cx = w / 2, cy = h / 2;
  const cloud = arms(mix(seed), kind, 150);
  const r = mix(seed ^ 0x5bd1e995);
  const stars = Array.from({ length: 110 }, () => [r(), r(), r() < 0.12 ? 1.5 : 0.5 + r() * 0.5, 0.5 + r() * 0.5] as const);
  const big = (small: HTMLCanvasElement, twinkle: number) => {
    const c = canvas(W * scale, H * scale), g = c.getContext('2d')!;
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    g.drawImage(small, 0, 0, c.width, c.height); g.scale(scale, scale);
    for (const [x, y, s, a] of stars) { g.fillStyle = `rgba(255,255,255,${a * twinkle})`; g.beginPath(); g.arc(x * W, y * H, s, 0, 7); g.fill(); }
    return c;
  };
  const tiles = sets.map((st) => {
    const c = canvas(w, h), g = c.getContext('2d')!;
    const base = g.createLinearGradient(0, 0, w, h);
    st.forEach((s, i) => base.addColorStop(i / 2, s));
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (const [x, y, s, k, t] of cloud) blob(g, cx + x * R, cy + y * R, s * R * 2.1, k === 0 ? '#ffffff' : st[k], k === 0 ? 0.26 * (1 - t * 0.5) : 0.4);
    blob(g, cx, cy, R * 0.42, '#ffffff', 0.6);
    return big(c, 0.95);
  });
  return { tiles, full: big(galaxy(w, h, mix(seed ^ 0x2545f491), sets.flat().map(vivid), deep, core, kind), 1), tints: sets.map((s) => s[0]), wall: duo?.wall ?? pal.wall, paint: sets.map((s) => s[1]) };
}

/** The paint's hue, deep and strong: what glows in the finished galaxy. */
function vivid(hex: string) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn || 1;
  const h = ((mx === r ? (g - b) / d : mx === g ? 2 + (b - r) / d : 4 + (r - g) / d) * 60 + 360) % 360, s = 0.88, l = 0.5, a = s * Math.min(l, 1 - l);
  const f = (k0: number) => { const k = (k0 + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/** The finished galaxy, seen a little from the side: arms (or a ring) of glowing gas with bright knots and a hot core. */
function galaxy(w: number, h: number, r: () => number, cols: string[], deep: string, core: string, kind: number) {
  const c = canvas(w, h), g = c.getContext('2d')!, R = Math.min(w, h) * 0.56, n = cols.length;
  g.fillStyle = deep; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) blob(g, r() * w, r() * h, R * (0.5 + r() * 0.5), cols[i % n], 0.1);
  g.translate(w / 2, h / 2); g.rotate(-0.42); g.scale(1, 0.74);
  blob(g, 0, 0, R * 1.05, cols[n - 1], 0.3);
  const count = kind === 2 ? 1 : kind === 1 ? 3 : 2, turn = r() * 7, wind = (r() < 0.5 ? -1 : 1) * (kind === 3 ? 5.4 : 4.3);
  const at = (arm: number, t: number): [number, number] => { const ring = count === 1, a = turn + arm * Math.PI * 2 / count + (ring ? t * Math.PI * 2 : Math.sqrt(t) * wind), d = R * (ring ? 0.72 : 0.1 + t * 0.94); return [Math.cos(a) * d, Math.sin(a) * d]; };
  const steps = count === 1 ? 80 : 54;
  for (let arm = 0; arm < count; arm++) for (let i = 0; i < steps; i++) {
    const t = i / steps, [x, y] = at(arm, t), q = R * (count === 1 ? 0.2 : 0.1 + 0.13 * t), j = R * 0.05;
    blob(g, x + (r() - 0.5) * j, y + (r() - 0.5) * j, q * (0.8 + r() * 0.5), cols[Math.floor(t * 2.99 + arm) % n], 0.24 * (1 - t * 0.55));
    if (i % 3 === 0) blob(g, x + (r() - 0.5) * j * 2, y + (r() - 0.5) * j * 2, q * 0.3, '#ffffff', 0.5 * (1 - t * 0.5));
    for (let k = 0; k < 3; k++) { g.fillStyle = `rgba(255,255,255,${0.35 + r() * 0.5})`; g.fillRect(x + (r() - 0.5) * q * 2.4, y + (r() - 0.5) * q * 2.4, 0.7, 0.7); }
  }
  blob(g, 0, 0, R * 0.46, core, 0.5); blob(g, 0, 0, R * 0.24, core, 0.85); blob(g, 0, 0, R * 0.1, '#ffffff', 1);
  return c;
}
