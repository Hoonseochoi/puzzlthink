// 퍼즐하프: how a shape looks. Every shape is made like the site's go stones: a thick, glossy piece lit from the top left
// with a dark rim and tall eyes, in the colour and stuff of what it is (cookie, wood, steel, fur …). The outline is the
// shape itself and nothing painted here changes it. `skin` = "stuff/tone", plus "/x" for a shape that gets no face
// (it has one, or eyes would spoil it) or one letter for its temper, plus "/filling" for what shows when it is cut open
// (halfInside.ts). `art` = coloured parts painted inside the outline and where the face goes; see readArt.
import { chords, type Cut, type Rings } from '@/lib/half/geometry';
import type { Spot } from '@/lib/half/face';
import { fillOf, paintInside, type Fill } from './halfInside';

/** more = a run of colours across the piece instead of one. */
type Tone = { hi: string; mid: string; lo: string; rim: string; dark?: boolean; more?: readonly string[] };
const T = (hi: string, mid: string, lo: string, rim: string, dark = false): Tone => ({ hi, mid, lo, rim, dark });
export const TONES = {
  coral: T('#ffc3a8', '#ff7a5c', '#d8402f', '#7c1c17'), red: T('#ff9d92', '#f0453f', '#b31a28', '#5e0a17', true), orange: T('#ffd9a0', '#ff9a3c', '#dd6312', '#7a3006'),
  amber: T('#fff0b8', '#ffc53d', '#e08f10', '#7d4a05'), yellow: T('#fffbd0', '#ffe14d', '#eab511', '#85600a'), lime: T('#f0ffc0', '#b7e34a', '#74ad1c', '#3a5c0c'),
  green: T('#c4f7c5', '#4fc76a', '#1d8a47', '#0b4526'), forest: T('#9fdc9a', '#3c9155', '#1a5c3a', '#0a301f', true), teal: T('#c0fff0', '#3dcfbb', '#128f8a', '#064a4d'),
  sky: T('#e2f8ff', '#76cdf8', '#2f93d6', '#114a7c'), blue: T('#b9d3ff', '#4b82f5', '#2350c4', '#0f2468', true), indigo: T('#c3bcff', '#6c5cf0', '#3f2fb8', '#1c1262', true),
  violet: T('#ecc9ff', '#b06cf2', '#7535c2', '#3a1370', true), pink: T('#ffe3f0', '#ff94c2', '#e0528f', '#7f1c4b'), rose: T('#ffc9d4', '#f56a8c', '#c2305c', '#64102f', true),
  cream: T('#fffdf3', '#f7e6c4', '#d9bb88', '#7f6137'), tan: T('#ffe9c6', '#e5b377', '#b97c3f', '#5f3a16'), brown: T('#e6b98c', '#a56a3b', '#6d3f1e', '#33190a', true), choco: T('#b88a72', '#6b4030', '#3e2119', '#1c0c08', true),
  grey: T('#eef1f6', '#a9b2c1', '#6c7689', '#323949'), steel: T('#ffffff', '#b9c6d8', '#6d7f99', '#2c394e'), slate: T('#a9b7d1', '#5b6b8c', '#333f5a', '#151b2b', true), black: T('#8a8d9e', '#3a3b4a', '#1b1b26', '#07070c', true),
  white: T('#ffffff', '#f3f4f8', '#c5cad8', '#6d7387'), gold: T('#fff6cf', '#f6c945', '#b97f10', '#5f3c04'),
  mint: T('#f0fff8', '#8ff0c8', '#36b48c', '#0f5a48'), peach: T('#fff1e0', '#ffb98f', '#f0805a', '#8a3a20'), berry: T('#ffb0dc', '#d63a92', '#8a1560', '#3f0630', true), plum: T('#d9a8f0', '#8a3fa8', '#4f1a6e', '#24083a', true),
  bronze: T('#ffe2b8', '#cf8a45', '#8a4f1c', '#40210a', true), copper: T('#ffd8c2', '#e8825a', '#a84a2c', '#521d0e'), bone: T('#fffef8', '#f2ead6', '#cfc0a0', '#6f6148'), ink: T('#8f9bd8', '#3d4690', '#20265e', '#0a0d2c', true),
  sunset: { ...T('#ffe9a8', '#ff8a5c', '#a83a8c', '#5a1650', true), more: ['#ffe27a', '#ff9a4d', '#ff5a7a', '#a43fc4'] },
  ocean: { ...T('#d8fff6', '#3fc4e8', '#2456c8', '#0e2566', true), more: ['#b8fff0', '#4fe0e0', '#3f9cf5', '#3b4fd8'] },
  aurora: { ...T('#d8ffe4', '#4fe0b0', '#5a3fd0', '#1c1460', true), more: ['#c8ffb0', '#4ff0b8', '#3fb4f0', '#8a4ff0'] },
  floss: { ...T('#fff0fa', '#ffa8d8', '#8fb8ff', '#6a3f8a'), more: ['#fff0c8', '#ffb8dc', '#d8a8ff', '#8fd0ff'] },
  rainbow: { ...T('#fff3c0', '#ff9a4d', '#7a4ff0', '#3a1a6a'), more: ['#ff5a6a', '#ffa03f', '#ffe04a', '#5fe08a', '#4fb4ff', '#a05aff'] },
  lava: { ...T('#fff0a0', '#ff7a1f', '#c81e1e', '#4a0808', true), more: ['#fff08a', '#ffb02a', '#ff5a1f', '#b81428'] },
  mango: { ...T('#fff6c0', '#ffb52e', '#f0602a', '#7a2a0c'), more: ['#fff08a', '#ffc53d', '#ff8a3c', '#f0506a'] },
  lagoon: { ...T('#f0ffd8', '#5fe0a0', '#128f8a', '#064a4d'), more: ['#f0ff9a', '#8ff08a', '#3fd8b0', '#1f9cc0'] },
  opal: { ...T('#ffffff', '#e8e0ff', '#a8c8f0', '#6a6aa8'), more: ['#fff6e0', '#ffd8ec', '#d8dcff', '#b8f4ec', '#fff0c8'] },
  royal: { ...T('#ffe0a0', '#a03fd0', '#3f1a90', '#1c0850', true), more: ['#ffc85a', '#f0508a', '#8a3fd8', '#3a2ab0'] },
} as const;
export type ToneName = keyof typeof TONES;
export const STUFFS = ['stone', 'cookie', 'cheese', 'jelly', 'wood', 'marble', 'steel', 'candy', 'ice', 'space', 'map', 'fur', 'scale', 'leaf', 'cloth', 'dots', 'bake', 'melon', 'neon',
  'crystal', 'holo', 'lava', 'slime', 'plush', 'knit', 'feather', 'tile', 'cream', 'comb', 'circuit', 'gloss', 'sugar', 'brick', 'shell', 'puff', 'glitter', 'petal'] as const;
export type Stuff = (typeof STUFFS)[number];
/** x none, c shy, s sleepy, a angry, o startled, g grinning, w winking, l aloof; '' the plain look. */
export type Temper = '' | 'c' | 's' | 'a' | 'o' | 'g' | 'w' | 'l';
export type Skin = { stuff: Stuff; tone: ToneName; face: boolean; temper: Temper; fill: Fill };
export function readSkin(s: string | undefined): Skin {
  const [a, tone, x, fill] = (s ?? '').split('/'), stuff = STUFFS.includes(a as Stuff) ? (a as Stuff) : 'stone';
  return { stuff, tone: tone in TONES ? (tone as ToneName) : 'coral', face: x !== 'x', temper: x && 'csaogwl'.includes(x) ? (x as Temper) : '', fill: fillOf(fill, stuff) };
}

/** The painted parts of a shape: "colour rings;colour rings;@x y r". A colour is # (a part with its own edge and light),
 *  ~ (flat, eight digits with the opacity) or * (glowing), then hex; rings as in geometry.ts. @ = the middle and size of the face. */
export type Art = { parts: { kind: '#' | '~' | '*'; color: string; path: Path2D }[]; face: Spot | null };
export function readArt(s: string | null | undefined): Art {
  const art: Art = { parts: [], face: null };
  for (const x of s ? s.split(';') : []) {
    if (x[0] === '@') { const [a, b, r] = x.slice(1).split(' ').map(Number); art.face = { x: a, y: b, r }; continue; }
    const k = x.indexOf(' '), kind = x[0] as '#';
    if (k > 0 && '#~*'.includes(kind)) art.parts.push({ kind, color: `#${x.slice(1, k)}`, path: shapePath(x.slice(k + 1).split('|').map((q) => q.split(' ').map(Number))) });
  }
  return art;
}

export function shapePath(rings: Rings): Path2D {
  const p = new Path2D();
  for (const r of rings) { p.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) p.lineTo(r[i], r[i + 1]); p.closePath(); }
  return p;
}

/** Seeded numbers, so that a cookie keeps its crumbs. */
function dice(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const alpha = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

/** Width of the dark rim: thinner on shapes made of thin parts, whose colour it would swallow. */
function rimOf(rings: Rings): number {
  let area = 0, len = 0;
  for (const r of rings) for (let i = 0, n = r.length, x = r[n - 2], y = r[n - 1]; i < n; i += 2) { area += x * r[i + 1] - r[i] * y; len += Math.hypot(r[i] - x, r[i + 1] - y); x = r[i]; y = r[i + 1]; }
  return Math.max(24, Math.min(62, (0.13 * area) / len));
}

type Box = { x0: number; y0: number; x1: number; y1: number };
export function boxOf(rings: Rings): Box {
  const b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
  for (const r of rings) for (let i = 0; i < r.length; i += 2) { b.x0 = Math.min(b.x0, r[i]); b.x1 = Math.max(b.x1, r[i]); b.y0 = Math.min(b.y0, r[i + 1]); b.y1 = Math.max(b.y1, r[i + 1]); }
  return b;
}

const size = (w: number, h: number) => Math.max(w, h);
/** What the piece is made of, painted inside the outline. */
function stuffOn(c: CanvasRenderingContext2D, stuff: Stuff, t: Tone, b: Box, rnd: () => number) {
  const w = b.x1 - b.x0, h = b.y1 - b.y0, at = () => [b.x0 + rnd() * w, b.y0 + rnd() * h] as const;
  const dot = (x: number, y: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const line = (pts: [number, number][], width: number, stroke: string) => { c.strokeStyle = stroke; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
  /** About n marks, spread evenly. */
  const strew = (step: number, f: (x: number, y: number) => void) => { for (let y = b.y0 - step; y < b.y1 + step; y += step) for (let x = b.x0 - step; x < b.x1 + step; x += step) f(x + rnd() * step * 0.8, y + rnd() * step * 0.8); };
  switch (stuff) {
    case 'cookie':
      strew(420, (x, y) => dot(x, y, 30 + rnd() * 50, alpha(t.lo, 0.35)));
      strew(1500, (x, y) => { const r = 190 + rnd() * 130; dot(x, y + 30, r, 'rgba(35,14,6,.45)'); dot(x, y, r, '#5a2d1a'); dot(x - r * 0.3, y - r * 0.35, r * 0.28, 'rgba(255,220,190,.5)'); });
      break;
    case 'bake': strew(520, (x, y) => dot(x, y, 40 + rnd() * 90, alpha(rnd() < 0.5 ? t.hi : t.lo, 0.28))); break;
    case 'cheese': strew(1250, (x, y) => { const r = 90 + rnd() * 170; dot(x, y, r, alpha(t.lo, 0.3)); dot(x + r * 0.12, y + r * 0.18, r * 0.8, alpha(t.mid, 0.75)); }); break;
    case 'jelly': {
      strew(1500, (x, y) => { const r = 50 + rnd() * 110; c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 26; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); dot(x - r * 0.35, y - r * 0.35, r * 0.25, 'rgba(255,255,255,.7)'); });
      const g = c.createLinearGradient(0, b.y0, 0, b.y1); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.32)'); c.fillStyle = g; c.fillRect(b.x0, b.y0, w, h); break;
    }
    case 'wood': {
      const cx = b.x0 + w * (0.2 + rnd() * 0.6), cy = b.y1 + h * 0.35;
      for (let r = 300; r < 16000; r += 330 + rnd() * 160) { c.strokeStyle = alpha(t.rim, 0.2 + rnd() * 0.16); c.lineWidth = 40 + rnd() * 60; c.beginPath(); c.ellipse(cx, cy, r * 0.62, r * 1.15, 0.12, 0, 7); c.stroke(); }
      break;
    }
    case 'marble':
      for (let k = 0; k < 9; k++) { let [x, y] = at(); const a = 0.7 + rnd() * 0.5, pts: [number, number][] = [[x, y]]; for (let i = 0; i < 14; i++) { x += Math.cos(a) * 480 + (rnd() - 0.5) * 420; y += Math.sin(a) * 480 + (rnd() - 0.5) * 420; pts.push([x, y]); } line(pts, 30 + rnd() * 60, alpha(k % 3 ? t.lo : '#ffffff', 0.35)); }
      break;
    case 'steel':
      for (let y = b.y0 - w; y < b.y1; y += 70 + rnd() * 120) line([[b.x0, y], [b.x1, y + w * 0.5]], 14 + rnd() * 26, rnd() < 0.5 ? 'rgba(255,255,255,.28)' : alpha(t.rim, 0.13));
      for (const [k, a] of [[0.22, 0.4], [0.62, 0.28]] as const) { const g = c.createLinearGradient(b.x0 + w * (k - 0.13), b.y0, b.x0 + w * (k + 0.17), b.y0 + h * 0.18); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(b.x0, b.y0, w, h); }
      break;
    case 'candy': for (let x = b.x0 - h; x < b.x1 + 400; x += 1150) { c.fillStyle = 'rgba(255,255,255,.62)'; c.beginPath(); c.moveTo(x, b.y1 + 50); c.lineTo(x + 480, b.y1 + 50); c.lineTo(x + 480 + h * 0.75, b.y0 - 50); c.lineTo(x + h * 0.75, b.y0 - 50); c.fill(); } break;
    case 'ice':
      for (let k = 0; k < 16; k++) { const [x, y] = at(), a = rnd() * 7; c.fillStyle = `rgba(255,255,255,${0.1 + rnd() * 0.22})`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 2200, y + Math.sin(a) * 2200); c.lineTo(x + Math.cos(a + 0.6) * 1700, y + Math.sin(a + 0.6) * 1700); c.fill(); }
      break;
    case 'space':
      for (let k = 0; k < 5; k++) { const [x, y] = at(), r = 1300 + rnd() * 1700, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, k % 2 ? 'rgba(255,120,205,.5)' : 'rgba(95,220,255,.42)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(b.x0, b.y0, w, h); }
      strew(560, (x, y) => dot(x, y, 12 + rnd() * rnd() * 62, `rgba(255,255,255,${0.5 + rnd() * 0.5})`));
      break;
    case 'map': {
      strew(1900, (x, y) => { const r = 480 + rnd() * 620; for (const [k, a] of [[1, 0.2], [0.68, 0.24], [0.36, 0.3]] as const) { c.fillStyle = alpha(t.lo, a); c.beginPath(); c.ellipse(x, y, r * k, r * k * 0.68, 0.5, 0, 7); c.fill(); } });
      c.strokeStyle = 'rgba(255,255,255,.24)'; c.lineWidth = 22; c.setLineDash([130, 110]);
      for (let k = 1000; k < 10000; k += 1600) { c.beginPath(); c.moveTo(k, 0); c.quadraticCurveTo(k + (k - 5000) * 0.16, 5000, k, 10000); c.stroke(); c.beginPath(); c.moveTo(0, k); c.quadraticCurveTo(5000, k + 420, 10000, k); c.stroke(); }
      c.setLineDash([]); break;
    }
    case 'fur': strew(330, (x, y) => { const a = 1.1 + (rnd() - 0.5) * 0.7, l = 150 + rnd() * 130; line([[x, y], [x + Math.cos(a) * l, y + Math.sin(a) * l]], 30, alpha(rnd() < 0.55 ? t.lo : t.hi, 0.34)); }); break;
    case 'scale': for (let j = 0, y = b.y0; y < b.y1 + 500; y += 430, j++) for (let x = b.x0 - 500 + (j % 2) * 300; x < b.x1 + 500; x += 600) { c.strokeStyle = alpha(t.rim, 0.26); c.lineWidth = 34; c.beginPath(); c.arc(x, y, 300, 0.1, Math.PI - 0.1); c.stroke(); } break;
    case 'leaf': for (let k = -9000; k < 12000; k += 950) { line([[b.x0, b.y0 + k + w * 0.55], [b.x0 + w / 2, b.y0 + k + w * 0.95], [b.x1, b.y0 + k + w * 0.55]], 32, alpha(t.rim, 0.22)); line([[b.x0, b.y0 + k + w * 0.55 + 44], [b.x0 + w / 2, b.y0 + k + w * 0.95 + 44], [b.x1, b.y0 + k + w * 0.55 + 44]], 24, alpha(t.hi, 0.24)); } break;
    case 'cloth': for (let k = b.x0 - h; k < b.x1 + h; k += 620) { line([[k, b.y0], [k + h, b.y1]], 90, alpha(t.hi, 0.22)); line([[k + h, b.y0], [k, b.y1]], 90, alpha(t.lo, 0.24)); } break;
    case 'dots': for (let j = 0, y = b.y0 + 200; y < b.y1; y += 700, j++) for (let x = b.x0 + (j % 2) * 400; x < b.x1 + 300; x += 800) dot(x, y, 150, 'rgba(255,255,255,.5)'); break;
    case 'melon': for (let x = b.x0 - 200; x < b.x1; x += 900) { const pts: [number, number][] = []; for (let y = b.y0; y <= b.y1; y += 260) pts.push([x + (rnd() - 0.5) * 330, y]); line(pts, 230, alpha(t.rim, 0.3)); } break;
    case 'neon': { const g = c.createLinearGradient(b.x0, b.y0, b.x1, b.y1); g.addColorStop(0, 'rgba(255,255,255,.3)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, alpha('#ff5ad1', 0.6)); c.fillStyle = g; c.fillRect(b.x0, b.y0, w, h); break; }
    case 'crystal':
      for (let k = 0; k < 34; k++) { const [x, y] = at(), a = rnd() * 7, l = 900 + rnd() * 1700, q = 0.5 + rnd() * 0.7; c.fillStyle = k % 3 ? `rgba(255,255,255,${0.08 + rnd() * 0.3})` : alpha(t.rim, 0.1 + rnd() * 0.16); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.lineTo(x + Math.cos(a + q) * l * 0.8, y + Math.sin(a + q) * l * 0.8); c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 16; c.stroke(); }
      break;
    case 'holo': for (let x = b.x0 - h, i = 0; x < b.x1; x += 300, i++) { c.fillStyle = `hsla(${(i * 37) % 360},95%,74%,.36)`; c.beginPath(); c.moveTo(x, b.y1); c.lineTo(x + 300, b.y1); c.lineTo(x + 300 + h * 0.6, b.y0); c.lineTo(x + h * 0.6, b.y0); c.fill(); } strew(900, (x, y) => dot(x, y, 14 + rnd() * 26, 'rgba(255,255,255,.8)')); break;
    case 'lava':
      strew(1500, (x, y) => { const n = 6 + Math.floor(rnd() * 3), r = 560 + rnd() * 260, a0 = rnd() * 7; c.fillStyle = 'rgba(58,14,18,.72)'; c.beginPath(); for (let i = 0; i < n; i++) { const a = a0 + (i / n) * 6.283, q = r * (0.72 + rnd() * 0.34); c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); c.strokeStyle = 'rgba(255,214,90,.55)'; c.lineWidth = 34; c.stroke(); });
      break;
    case 'slime':
      for (let k = 0; k < 6; k++) { const x = b.x0 + w * (k + rnd()) / 6, l = h * (0.2 + rnd() * 0.4); c.fillStyle = alpha(t.hi, 0.4); c.beginPath(); c.roundRect(x, b.y0 - 200, 330 + rnd() * 260, l, 240); c.fill(); }
      strew(1300, (x, y) => { const r = 60 + rnd() * 130; dot(x, y, r, alpha(t.hi, 0.4)); dot(x - r * 0.3, y - r * 0.35, r * 0.3, 'rgba(255,255,255,.85)'); });
      break;
    case 'plush': strew(300, (x, y) => dot(x, y, 60 + rnd() * 90, alpha(rnd() < 0.5 ? t.hi : t.lo, 0.16))); c.strokeStyle = alpha(t.hi, 0.85); c.lineWidth = 40; c.setLineDash([170, 120]); c.beginPath(); c.moveTo(b.x0 + w * 0.5, b.y0); c.quadraticCurveTo(b.x0 + w * 0.42, b.y0 + h * 0.5, b.x0 + w * 0.5, b.y1); c.stroke(); c.setLineDash([]); break;
    case 'knit': for (let y = b.y0 - 200, j = 0; y < b.y1 + 200; y += 250, j++) for (let x = b.x0; x < b.x1 + 200; x += 340) { const q = j % 6 === 2 || j % 6 === 3 ? 'rgba(255,255,255,.62)' : alpha(t.lo, 0.42); line([[x, y], [x + 170, y + 170]], 80, q); line([[x + 170, y + 170], [x + 340, y]], 80, q); } break;
    case 'feather': for (let y = b.y1 + 300, j = 0; y > b.y0 - 500; y -= 380, j++) for (let x = b.x0 - 400 + (j % 2) * 260; x < b.x1 + 400; x += 520) { c.fillStyle = alpha([t.mid, t.hi, t.lo][Math.floor(rnd() * 3)], 0.6); c.strokeStyle = alpha(t.rim, 0.24); c.lineWidth = 24; c.beginPath(); c.ellipse(x, y, 250, 400, 0, 0, 7); c.fill(); c.stroke(); line([[x, y - 200], [x, y + 380]], 20, alpha(t.rim, 0.2)); } break;
    case 'tile': for (let y = b.y0; y < b.y1; y += 560) for (let x = b.x0; x < b.x1; x += 560) { c.fillStyle = [alpha(t.hi, 0.7), alpha(t.lo, 0.42), 'rgba(255,255,255,.28)', 'rgba(0,0,0,0)'][Math.floor(rnd() * 4)]; c.fillRect(x + 24, y + 24, 512, 512); c.strokeStyle = alpha(t.rim, 0.34); c.lineWidth = 30; c.strokeRect(x, y, 560, 560); } break;
    case 'cream': for (let k = 0; k < 9; k++) { const y = b.y0 + (h * k) / 8; c.strokeStyle = k % 2 ? 'rgba(255,255,255,.42)' : alpha(t.lo, 0.22); c.lineWidth = 230; c.lineCap = 'round'; c.beginPath(); c.moveTo(b.x0 - 200, y + 340); c.bezierCurveTo(b.x0 + w * 0.3, y - 420, b.x0 + w * 0.6, y + 760, b.x1 + 200, y - 160); c.stroke(); } break;
    case 'comb': for (let y = b.y0, j = 0; y < b.y1 + 500; y += 470, j++) for (let x = b.x0 + (j % 2) * 271; x < b.x1 + 400; x += 542) { c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(x + Math.cos((i + 0.5) * 1.0472) * 262, y + Math.sin((i + 0.5) * 1.0472) * 262); c.closePath(); c.fillStyle = alpha(rnd() < 0.35 ? t.hi : t.lo, 0.34); c.fill(); c.strokeStyle = alpha(t.hi, 0.75); c.lineWidth = 46; c.stroke(); } break;
    case 'circuit': strew(1050, (x, y) => { const s = rnd() < 0.5 ? 1 : -1, l = 380 + rnd() * 700; line([[x, y], [x + l, y], [x + l + 260, y + 260 * s], [x + l + 260, y + 700 * s]], 44, alpha('#ffe28a', 0.7)); dot(x, y, 92, '#ffe28a'); dot(x, y, 42, alpha(t.rim, 0.9)); }); break;
    case 'gloss': for (const [k, q, a] of [[0.12, 0.1, 0.55], [0.27, 0.04, 0.4], [0.74, 0.07, 0.24]] as const) { c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.moveTo(b.x0 + w * k, b.y1); c.lineTo(b.x0 + w * (k + q), b.y1); c.lineTo(b.x0 + w * (k + q) + h * 0.35, b.y0); c.lineTo(b.x0 + w * k + h * 0.35, b.y0); c.fill(); } break;
    case 'sugar': { const S = ['#ffffff', '#ff5a8a', '#ffe04a', '#4fd8ff', '#8a5aff', '#5fe08a']; strew(620, (x, y) => { const a = rnd() * 3.2, l = 105; line([[x - Math.cos(a) * l, y - Math.sin(a) * l], [x + Math.cos(a) * l, y + Math.sin(a) * l]], 86, 'rgba(60,20,40,.25)'); line([[x - Math.cos(a) * l, y - Math.sin(a) * l - 20], [x + Math.cos(a) * l, y + Math.sin(a) * l - 20]], 74, S[Math.floor(rnd() * 6)]); }); break; }
    case 'brick': for (let y = b.y0, j = 0; y < b.y1; y += 440, j++) { line([[b.x0, y], [b.x1, y]], 50, alpha(t.hi, 0.6)); for (let x = b.x0 + (j % 2) * 420; x < b.x1; x += 840) { line([[x, y], [x, y + 440]], 50, alpha(t.hi, 0.6)); if (rnd() < 0.4) { c.fillStyle = alpha(rnd() < 0.5 ? t.lo : t.hi, 0.3); c.fillRect(x + 25, y + 25, 790, 390); } } } break;
    case 'shell': { const x = b.x0 + w / 2, y = b.y1 + h * 0.1; for (let k = -14; k <= 14; k++) { const a = -Math.PI / 2 + k * 0.115; line([[x, y], [x + Math.cos(a) * 14000, y + Math.sin(a) * 14000]], k % 2 ? 120 : 50, k % 2 ? 'rgba(255,255,255,.3)' : alpha(t.rim, 0.26)); } for (let q = 0.3; q < 1.3; q += 0.18) { c.strokeStyle = alpha(t.lo, 0.36); c.lineWidth = 90; c.beginPath(); c.arc(x, y, h * q, 0, 7); c.stroke(); } break; }
    case 'puff': strew(1100, (x, y) => { const r = 500 + rnd() * 420; dot(x, y + 90, r, alpha(t.lo, 0.2)); dot(x, y, r, alpha(t.hi, 0.42)); }); break;
    case 'glitter': strew(330, (x, y) => { const r = 24 + rnd() * rnd() * 95; dot(x, y, r, rnd() < 0.6 ? `rgba(255,255,255,${0.35 + rnd() * 0.6})` : alpha(t.hi, 0.9)); }); break;
    case 'petal': { const x = b.x0 + w / 2, y = b.y0 + h / 2; for (let k = 0; k < 40; k++) { const a = k * 2.39996, l = 700 + rnd() * size(w, h) * 0.5; line([[x + Math.cos(a) * 300, y + Math.sin(a) * 300], [x + Math.cos(a + 0.05) * l, y + Math.sin(a + 0.05) * l]], 44, alpha(k % 2 ? t.rim : t.hi, 0.34)); } break; }
    default: break; // stone: colour and shine only
  }
}

/** How thick the piece looks, stage units: the side seen under it. */
export const DEPTH = 170;

const PAD = 900;
/** Picture of `px` pixels a stage, with room around it for the shadow. */
function sheet(px: number): [HTMLCanvasElement, CanvasRenderingContext2D, number] {
  const cv = document.createElement('canvas'), k = px / 10000; cv.width = cv.height = Math.ceil((10000 + 2 * PAD) * k);
  const c = cv.getContext('2d')!; c.setTransform(k, 0, 0, k, PAD * k, PAD * k);
  return [cv, c, k];
}
/** Draws a picture made by `sheet` where the stage is. */
export const place = (c: CanvasRenderingContext2D, pic: CanvasImageSource) => c.drawImage(pic, -PAD, -PAD, 10000 + 2 * PAD, 10000 + 2 * PAD);

/** The side of the piece under its face, and the light it blocks. `clip` keeps to one side of a cut. */
function paintBody(c: CanvasRenderingContext2D, p: Path2D, t: Tone, k: number, clip?: Path2D) {
  const at = (d: number, f: () => void) => { c.save(); c.translate(0, d); if (clip) c.clip(clip); f(); c.restore(); };
  if (!clip) { c.save(); c.translate(0, DEPTH); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 420 * k; c.shadowOffsetY = 260 * k; c.fillStyle = t.rim; c.fill(p); c.restore(); }
  for (let d = DEPTH; d > 0; d -= 34) at(d, () => { c.fillStyle = d > DEPTH * 0.55 ? t.rim : t.lo; c.fill(p); });
}

/** The face of the piece. `c` is scaled so that the stage is 10000 wide; k = pixels a unit (shadows are measured in pixels). */
function paintTop(c: CanvasRenderingContext2D, rings: Rings, p: Path2D, skin: Skin, art: Art, k: number, seed: number) {
  const b = boxOf(rings), t: Tone = TONES[skin.tone], w = b.x1 - b.x0, h = b.y1 - b.y0, size = Math.max(w, h), rim = rimOf(rings), q0 = rim / 62;
  c.save(); c.clip(p);
  const g = t.more ? c.createLinearGradient(b.x0 + w * 0.1, b.y0, b.x0 + w * 0.9, b.y1) : c.createRadialGradient(b.x0 + w * 0.34, b.y0 + h * 0.26, 0, b.x0 + w * 0.42, b.y0 + h * 0.4, size * 0.86);
  if (t.more) t.more.forEach((q, i) => g.addColorStop(i / (t.more!.length - 1), q)); else { g.addColorStop(0, t.hi); g.addColorStop(0.42, t.mid); g.addColorStop(1, t.lo); }
  c.fillStyle = g; c.fillRect(b.x0 - 50, b.y0 - 50, w + 100, h + 100);
  stuffOn(c, skin.stuff, t, b, dice(seed));
  for (const q of art.parts) {
    c.save();
    if (q.kind === '*') { c.shadowColor = q.color; c.shadowBlur = 330 * k; c.fillStyle = q.color; c.fill(q.path); c.fill(q.path); c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,.4)'; c.fill(q.path); }
    else { c.fillStyle = q.color; c.fill(q.path); }
    if (q.kind === '#') {
      c.clip(q.path);
      const l = c.createLinearGradient(b.x0, b.y0, b.x1, b.y1); l.addColorStop(0, 'rgba(255,255,255,.34)'); l.addColorStop(0.45, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(20,0,30,.2)'); c.fillStyle = l; c.fillRect(b.x0, b.y0, w, h);
      c.lineJoin = 'round'; c.lineWidth = 50; c.strokeStyle = 'rgba(30,8,30,.4)'; c.stroke(q.path);
    }
    c.restore();
  }
  // rounded edge: light on the top left, shade on the bottom right (a line drawn along the outline throws its soft shadow in)
  const edge = (dx: number, dy: number, color: string, blur: number, width: number) => { c.save(); c.lineJoin = 'round'; c.shadowColor = color; c.shadowBlur = blur * k; c.shadowOffsetX = dx * k; c.shadowOffsetY = dy * k; c.strokeStyle = color; c.lineWidth = width; c.stroke(p); c.restore(); };
  edge(-110 * q0, -130 * q0, alpha(t.rim, 0.75), 190 * q0, 40 * q0);
  edge(100 * q0, 120 * q0, 'rgba(255,255,255,.85)', 110 * q0, 30 * q0);
  // the shine of a polished stone
  const s = c.createRadialGradient(b.x0 + w * 0.27, b.y0 + h * 0.16, 0, b.x0 + w * 0.27, b.y0 + h * 0.16, size * 0.42);
  s.addColorStop(0, `rgba(255,255,255,${t.dark ? 0.34 : 0.46})`); s.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = s; c.fillRect(b.x0 - 50, b.y0 - 50, w + 100, h + 100);
  c.restore();
  c.save(); c.lineJoin = 'round'; c.strokeStyle = t.rim; c.lineWidth = rim; c.stroke(p); c.restore();
}

export type Piece = { rings: Rings; path: Path2D; skin: Skin; art: Art; px: number; whole: HTMLCanvasElement; top: HTMLCanvasElement };
/** Paints a shape once, `px` pixels a stage. Everything after that is moving pictures about. */
export function makePiece(rings: Rings, skin: Skin, px: number, seed = 1, art: Art = readArt(null)): Piece {
  const path = shapePath(rings), [top, ct, k] = sheet(px), [whole, cw] = sheet(px);
  paintTop(ct, rings, path, skin, art, k, seed);
  paintBody(cw, path, TONES[skin.tone], k); place(cw, top);
  return { rings, path, skin, art, px, whole, top };
}

/** Everything on one side of a cut's line, as a path. left = the positive side (geometry.ts). */
export function sidePath([ax, ay, bx, by]: Cut, left: boolean): Path2D {
  const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy), ux = (dx / l) * 40000, uy = (dy / l) * 40000, s = left ? 1 : -1, p = new Path2D();
  p.moveTo(ax - ux, ay - uy); p.lineTo(ax + ux, ay + uy); p.lineTo(ax + ux - uy * s, ay + uy + ux * s); p.lineTo(ax - ux - uy * s, ay - uy + ux * s); p.closePath();
  return p;
}
export const SIDES = ['#ff6b57', '#3f8cff'] as const;

/** One half of a cut piece: the side's colour as a rim of light around it and a breath of it over the top (tint, 0 … 1), its own
 *  thickness, and along the fresh edge what it is filled with. */
export function makeHalf(piece: Piece, cut: Cut, left: boolean, tint: number): HTMLCanvasElement {
  const { path, skin, px, rings } = piece, [cv, c, k] = sheet(px), side = sidePath(cut, left), t = TONES[skin.tone];
  paintBody(c, path, t, k, side);
  c.save(); c.clip(side); place(c, piece.top); c.restore();
  if (tint > 0) {
    // the side's own hue over the piece's light and shade: enough to tell the halves apart, not so much that the piece loses its colours
    const mask = document.createElement('canvas'); mask.width = cv.width; mask.height = cv.height; mask.getContext('2d')!.drawImage(cv, 0, 0);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = SIDES[left ? 0 : 1];
    c.globalCompositeOperation = 'color'; c.globalAlpha = tint * 0.2; c.fillRect(0, 0, cv.width, cv.height);
    c.globalCompositeOperation = 'multiply'; c.globalAlpha = tint * 0.08; c.fillRect(0, 0, cv.width, cv.height);
    c.globalCompositeOperation = 'destination-in'; c.globalAlpha = 1; c.drawImage(mask, 0, 0); c.restore();
  }
  c.save(); c.clip(side); c.clip(path); paintInside(c, path, chords(rings, cut), left, skin.fill, t); c.restore();
  if (tint > 0) {
    c.save(); c.globalCompositeOperation = 'destination-over'; c.clip(side); c.lineJoin = 'round'; c.strokeStyle = SIDES[left ? 0 : 1]; c.lineWidth = rings.length > 3 ? 110 : 210; c.globalAlpha = 0.95; c.shadowColor = SIDES[left ? 0 : 1]; c.shadowBlur = (rings.length > 3 ? 90 : 260) * k;
    c.translate(0, DEPTH); c.stroke(path); c.translate(0, -DEPTH); c.stroke(path); c.restore();
  }
  return cv;
}

export type Mood = 'calm' | 'wary' | 'shut' | 'glad' | 'flat' | 'dizzy';
/** The go-stone eyes on the fattest part. look = where they look (−1 … 1), blink 0 … 1. */
export function paintFace(c: CanvasRenderingContext2D, at: Spot, tone: ToneName, mood: Mood, look: readonly [number, number] = [0, 0], blink = 0, temper: Temper = '') {
  const r = Math.min(at.r * 0.92, 1500);
  if (r < 400) return; // no room
  const dark = 'dark' in TONES[tone] && TONES[tone].dark, ink = dark ? '#fffdf6' : '#1d1620', x = at.x + look[0] * r * 0.12, y = at.y - r * 0.06 + look[1] * r * 0.1;
  c.save(); c.fillStyle = ink; c.strokeStyle = ink; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = r * 0.13;
  for (const s of [-1, 1]) {
    const ex = x + s * r * 0.27;
    c.beginPath();
    if (mood === 'shut') { c.moveTo(ex - s * r * 0.14, y - r * 0.15); c.lineTo(ex + s * -r * -0.1, y); c.lineTo(ex - s * r * 0.14, y + r * 0.15); c.stroke(); }
    else if (mood === 'glad') { c.arc(ex, y + r * 0.09, r * 0.14, Math.PI * 1.08, Math.PI * 1.92); c.stroke(); }
    else if (mood === 'flat') { c.moveTo(ex - r * 0.12, y); c.lineTo(ex + r * 0.12, y); c.stroke(); }
    else if (mood === 'dizzy') { c.moveTo(ex - r * 0.1, y - r * 0.12); c.lineTo(ex + r * 0.1, y + r * 0.12); c.moveTo(ex + r * 0.1, y - r * 0.12); c.lineTo(ex - r * 0.1, y + r * 0.12); c.stroke(); }
    else if (mood === 'calm' && (temper === 's' || (temper === 'w' && s > 0))) { c.arc(ex, y - r * 0.04, r * 0.13, 0.25, Math.PI - 0.25); c.stroke(); }
    else if (mood === 'calm' && temper === 'l') { c.moveTo(ex - r * 0.13, y - r * 0.08); c.lineTo(ex + r * 0.13, y - r * 0.08); c.stroke(); c.beginPath(); c.arc(ex, y, r * 0.085, 0, Math.PI); c.fill(); }
    else { const ew = r * (mood === 'wary' ? 0.115 : 0.1), eh = r * (mood === 'wary' ? 0.24 : 0.2) * (1 - 0.92 * blink); c.roundRect(ex - ew, y - eh, ew * 2, eh * 2, Math.min(ew, eh)); c.fill(); if (blink < 0.5) { c.fillStyle = dark ? 'rgba(20,10,30,.35)' : 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(ex - ew * 0.25, y - eh * 0.5, ew * 0.36, 0, 7); c.fill(); c.fillStyle = ink; } }
  }
  if (mood === 'calm' && temper) {
    c.lineWidth = r * 0.09; c.beginPath();
    if (temper === 'a') { for (const s of [-1, 1]) { c.moveTo(x + s * r * 0.44, y - r * 0.42); c.lineTo(x + s * r * 0.14, y - r * 0.27); } c.moveTo(x - r * 0.1, y + r * 0.34); c.quadraticCurveTo(x, y + r * 0.25, x + r * 0.1, y + r * 0.34); }
    else if (temper === 'g') { c.moveTo(x - r * 0.2, y + r * 0.26); c.quadraticCurveTo(x, y + r * 0.52, x + r * 0.2, y + r * 0.26); c.closePath(); c.fill(); }
    else if (temper === 'o') c.ellipse(x, y + r * 0.36, r * 0.07, r * 0.1, 0, 0, 7);
    else if (temper === 'l') { c.moveTo(x - r * 0.1, y + r * 0.3); c.lineTo(x + r * 0.12, y + r * 0.27); }
    else c.arc(x, y + r * 0.22, r * 0.09, 0.2, Math.PI - 0.2);
    c.stroke();
    if (temper === 'c') { c.fillStyle = 'rgba(255,90,120,.5)'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * r * 0.52, y + r * 0.2, r * 0.13, r * 0.08, 0, 0, 7); c.fill(); } }
  }
  if (mood === 'wary') { c.lineWidth = r * 0.07; c.beginPath(); c.ellipse(x, y + r * 0.42, r * 0.08, r * 0.1, 0, 0, 7); c.stroke(); }
  if (mood === 'glad') { c.lineWidth = r * 0.09; c.beginPath(); c.arc(x, y + r * 0.24, r * 0.15, 0.25, Math.PI - 0.25); c.stroke(); }
  c.restore();
}
