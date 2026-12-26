// 퍼즐하프: how a shape looks. Every shape is made like the site's go stones: a thick, glossy piece lit from the top left
// with a dark rim and tall eyes, in the colour and stuff of what it is (cookie, wood, steel, fur …). The outline is the
// shape itself and nothing painted here changes it. `skin` = "stuff/tone", plus "/x" for a shape that gets no face
// (it has one, or eyes would spoil it).
import { chords, type Cut, type Rings } from '@/lib/half/geometry';
import type { Spot } from '@/lib/half/face';

type Tone = { hi: string; mid: string; lo: string; rim: string; dark?: boolean };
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
} as const;
export type ToneName = keyof typeof TONES;
export const STUFFS = ['stone', 'cookie', 'cheese', 'jelly', 'wood', 'marble', 'steel', 'candy', 'ice', 'space', 'map', 'fur', 'scale', 'leaf', 'cloth', 'dots', 'bake', 'melon', 'neon'] as const;
export type Stuff = (typeof STUFFS)[number];
export type Skin = { stuff: Stuff; tone: ToneName; face: boolean };
export function readSkin(s: string | undefined): Skin {
  const [stuff, tone, x] = (s ?? '').split('/');
  return { stuff: STUFFS.includes(stuff as Stuff) ? (stuff as Stuff) : 'stone', tone: tone in TONES ? (tone as ToneName) : 'coral', face: x !== 'x' };
}

export function shapePath(rings: Rings): Path2D {
  const p = new Path2D();
  for (const r of rings) { p.moveTo(r[0], r[1]); for (let i = 2; i < r.length; i += 2) p.lineTo(r[i], r[i + 1]); p.closePath(); }
  return p;
}

/** Seeded numbers, so that a cookie keeps its crumbs. */
function dice(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const alpha = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

type Box = { x0: number; y0: number; x1: number; y1: number };
export function boxOf(rings: Rings): Box {
  const b = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
  for (const r of rings) for (let i = 0; i < r.length; i += 2) { b.x0 = Math.min(b.x0, r[i]); b.x1 = Math.max(b.x1, r[i]); b.y0 = Math.min(b.y0, r[i + 1]); b.y1 = Math.max(b.y1, r[i + 1]); }
  return b;
}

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
function paintTop(c: CanvasRenderingContext2D, rings: Rings, p: Path2D, skin: Skin, k: number, seed: number) {
  const b = boxOf(rings), t = TONES[skin.tone], w = b.x1 - b.x0, h = b.y1 - b.y0, size = Math.max(w, h);
  c.save(); c.clip(p);
  const g = c.createRadialGradient(b.x0 + w * 0.34, b.y0 + h * 0.26, 0, b.x0 + w * 0.42, b.y0 + h * 0.4, size * 0.86);
  g.addColorStop(0, t.hi); g.addColorStop(0.42, t.mid); g.addColorStop(1, t.lo); c.fillStyle = g; c.fillRect(b.x0 - 50, b.y0 - 50, w + 100, h + 100);
  stuffOn(c, skin.stuff, t, b, dice(seed));
  // rounded edge: light on the top left, shade on the bottom right (a line drawn along the outline throws its soft shadow in)
  const edge = (dx: number, dy: number, color: string, blur: number, width: number) => { c.save(); c.lineJoin = 'round'; c.shadowColor = color; c.shadowBlur = blur * k; c.shadowOffsetX = dx * k; c.shadowOffsetY = dy * k; c.strokeStyle = color; c.lineWidth = width; c.stroke(p); c.restore(); };
  edge(-110, -130, alpha(t.rim, 0.75), 190, 40);
  edge(100, 120, 'rgba(255,255,255,.85)', 110, 30);
  // the shine of a polished stone
  const s = c.createRadialGradient(b.x0 + w * 0.27, b.y0 + h * 0.16, 0, b.x0 + w * 0.27, b.y0 + h * 0.16, size * 0.42);
  s.addColorStop(0, `rgba(255,255,255,${t.dark ? 0.34 : 0.46})`); s.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = s; c.fillRect(b.x0 - 50, b.y0 - 50, w + 100, h + 100);
  c.restore();
  c.save(); c.lineJoin = 'round'; c.strokeStyle = t.rim; c.lineWidth = 62; c.stroke(p); c.restore();
}

export type Piece = { rings: Rings; path: Path2D; skin: Skin; px: number; whole: HTMLCanvasElement; top: HTMLCanvasElement };
/** Paints a shape once, `px` pixels a stage. Everything after that is moving pictures about. */
export function makePiece(rings: Rings, skin: Skin, px: number, seed = 1): Piece {
  const path = shapePath(rings), [top, ct, k] = sheet(px), [whole, cw] = sheet(px);
  paintTop(ct, rings, path, skin, k, seed);
  paintBody(cw, path, TONES[skin.tone], k); place(cw, top);
  return { rings, path, skin, px, whole, top };
}

/** Everything on one side of a cut's line, as a path. left = the positive side (geometry.ts). */
export function sidePath([ax, ay, bx, by]: Cut, left: boolean): Path2D {
  const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy), ux = (dx / l) * 40000, uy = (dy / l) * 40000, s = left ? 1 : -1, p = new Path2D();
  p.moveTo(ax - ux, ay - uy); p.lineTo(ax + ux, ay + uy); p.lineTo(ax + ux - uy * s, ay + uy + ux * s); p.lineTo(ax - ux - uy * s, ay - uy + ux * s); p.closePath();
  return p;
}
export const SIDES = ['#ff6b57', '#3f8cff'] as const;

/** One half of a cut piece: its own thickness along the fresh edge, and the side's colour laid over it (0 … 1). */
export function makeHalf(piece: Piece, cut: Cut, left: boolean, tint: number): HTMLCanvasElement {
  const { path, skin, px, rings } = piece, [cv, c, k] = sheet(px), side = sidePath(cut, left), t = TONES[skin.tone];
  paintBody(c, path, t, k, side);
  c.save(); c.clip(side); place(c, piece.top);
  c.lineCap = 'butt';
  for (const [[x1, y1], [x2, y2]] of chords(rings, cut)) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = t.hi; c.lineWidth = 230; c.stroke(); c.strokeStyle = t.rim; c.lineWidth = 62; c.stroke(); }
  c.restore();
  if (tint > 0) {
    // the side's own hue over the piece's light and shade, so that coral stays coral on a yellow cheese and on a grey stone
    const mask = document.createElement('canvas'); mask.width = cv.width; mask.height = cv.height; mask.getContext('2d')!.drawImage(cv, 0, 0);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = SIDES[left ? 0 : 1];
    c.globalCompositeOperation = 'color'; c.globalAlpha = tint; c.fillRect(0, 0, cv.width, cv.height);
    c.globalCompositeOperation = 'multiply'; c.globalAlpha = tint * 0.42; c.fillRect(0, 0, cv.width, cv.height);
    c.globalCompositeOperation = 'destination-in'; c.globalAlpha = 1; c.drawImage(mask, 0, 0); c.restore();
  }
  return cv;
}

export type Mood = 'calm' | 'wary' | 'shut' | 'glad' | 'flat' | 'dizzy';
/** The go-stone eyes on the fattest part. look = where they look (−1 … 1), blink 0 … 1. */
export function paintFace(c: CanvasRenderingContext2D, at: Spot, tone: ToneName, mood: Mood, look: readonly [number, number] = [0, 0], blink = 0) {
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
    else { const ew = r * (mood === 'wary' ? 0.115 : 0.1), eh = r * (mood === 'wary' ? 0.24 : 0.2) * (1 - 0.92 * blink); c.roundRect(ex - ew, y - eh, ew * 2, eh * 2, Math.min(ew, eh)); c.fill(); if (blink < 0.5) { c.fillStyle = dark ? 'rgba(20,10,30,.35)' : 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(ex - ew * 0.25, y - eh * 0.5, ew * 0.36, 0, 7); c.fill(); c.fillStyle = ink; } }
  }
  if (mood === 'wary') { c.lineWidth = r * 0.07; c.beginPath(); c.ellipse(x, y + r * 0.42, r * 0.08, r * 0.1, 0, 0, 7); c.stroke(); }
  if (mood === 'glad') { c.lineWidth = r * 0.09; c.beginPath(); c.arc(x, y + r * 0.24, r * 0.15, 0.25, Math.PI - 0.25); c.stroke(); }
  c.restore();
}
