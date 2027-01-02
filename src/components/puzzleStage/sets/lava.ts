// 특수 세트 「용암」: 깨진 현무암 속의 녹은 빛. 거칠고 뜨거워요. 금이 숨 쉬듯 달아오르고, 맞히면 바닥이 갈라지며 불티가 솟아요.
import type { CountDesign } from '../stageGlyphs';
import { CUT, trace } from '../stageGlyphs';
import { type Ink, type NoteDesign, type NoteKey, along, band, dirOf, glow } from '../stageKinds';
import { type PadDesign, cell, each, mid, railX } from '../stageCells';
import { type Field, calm, fade, light, rnd, sheet, widthAt } from '../stageSheet';

type G = CanvasRenderingContext2D;
type Pt = readonly [number, number];
const ROCK = '#1a1113', CRUST = '#33211f';
const INK: Record<NoteKey, Ink> = {
  tap: { rim: '#ff9a2e', hi: '#fffef0', mid: '#ffe9a0', low: '#ffb33c', deep: '#5a2200' },
  hold: { rim: '#b24dff', hi: '#fbeeff', mid: '#dda8ff', low: '#a548f5', deep: '#33085e' },
  slide: { rim: '#2fe06a', hi: '#f0ffe8', mid: '#98f592', low: '#1fb356', deep: '#043d1c' },
  left: { rim: '#ff2f2f', hi: '#ffc4b0', mid: '#ff4f3c', low: '#d01420', deep: '#550409' },
  right: { rim: '#2f8bff', hi: '#d4eeff', mid: '#4fa4ff', low: '#1657e0', deep: '#051d60' },
};
const HOT: Partial<Record<NoteKey, Ink>> = { tap: { rim: '#ffd23c', hi: '#ffffff', mid: '#fff8cf', low: '#ffd75e', deep: '#6b4200' }, hold: { rim: '#ff4fa8', hi: '#ffeaf5', mid: '#ff9ccd', low: '#e62f8c', deep: '#5e0838' } };
/** 깨진 돌의 윤곽: 종류의 꼴은 지키고 모서리만 거칠게 */
function shard(key: NoteKey, rx: number, ry: number): Pt[] {
  const d = dirOf(key), raw: Pt[] = key === 'tap' ? Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2; return [Math.cos(a), Math.sin(a) * (1 + 0.06 * Math.cos(a * 2))] as const; })
    : key === 'hold' ? [[-0.84, -0.96], [-0.3, -0.9], [0.24, -0.98], [0.82, -0.92], [0.97, -0.5], [0.92, 0.1], [0.97, 0.62], [0.8, 0.96], [0.2, 0.9], [-0.36, 0.98], [-0.86, 0.9], [-0.97, 0.4], [-0.92, -0.2], [-0.97, -0.6]]
      : key === 'slide' ? [[-1.06, 0], [-0.8, -0.5], [-0.58, -0.98], [-0.1, -0.9], [0.3, -1], [0.62, -0.94], [0.84, -0.44], [1.06, 0], [0.8, 0.5], [0.58, 0.98], [0.1, 0.9], [-0.3, 1], [-0.62, 0.94], [-0.84, 0.44]]
        : [[1.08, 0], [0.7, -0.5], [0.3, -0.86], [-0.2, -1], [-0.72, -0.92], [-0.97, -0.44], [-0.9, 0], [-0.97, 0.46], [-0.7, 0.96], [-0.2, 0.94], [0.3, 0.9], [0.7, 0.48]].map(([x, y]) => [x * d, y] as const);
  return raw.map(([x, y], i) => { const r = key === 'tap' ? 0.95 + rnd(i + 5) * 0.09 : 1; return [x * r * rx, y * r * ry] as const; });
}
const shape = (g: G, p: readonly Pt[], s = 1) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x * s, y * s) : g.moveTo(x * s, y * s))); g.closePath(); };
/** 불티 한 알 */
const ember = (color: string) => sheet(`lava:ember:${color}`, 24, 24, 2, (g) => { g.drawImage(light(color), 0, 0, 24, 24); g.fillStyle = '#fff6d0'; g.beginPath(); g.moveTo(12, 7); g.lineTo(15, 12); g.lineTo(12, 17); g.lineTo(9, 12); g.fill(); });

const note: NoteDesign = {
  tall: 1.15, frames: 6, fps: 7, ink: (key, fever) => (fever && HOT[key]) || INK[key],
  paint: (g, key, rx, ry, k, dpr, turn) => {
    const p = shard(key, rx, ry * 1.05), heat = 0.5 + 0.5 * Math.sin(turn * Math.PI * 2), n = p.length, d = dirOf(key);
    glow(g, dpr * (0.8 + heat * 0.5), k.rim, () => shape(g, p)); g.fillStyle = ROCK; shape(g, p, 1.01); g.fill();
    // 안쪽은 녹은 빛, 둘레는 식은 껍질 조각
    const c = g.createRadialGradient(0, 0, 0, 0, 0, rx * 0.95); c.addColorStop(0, k.hi); c.addColorStop(0.35 + heat * 0.12, k.mid); c.addColorStop(0.8, k.low); c.addColorStop(1, k.rim); g.fillStyle = c; shape(g, p, 0.93); g.fill();
    for (let i = 0; i < n; i += 1) { if (i % 2) continue; const a = p[i], b = p[(i + 1) % n], e = p[(i + 2) % n], s = 0.75 + rnd(i + n) * 0.08; g.beginPath(); g.moveTo(a[0] * 0.95, a[1] * 0.95); g.lineTo(b[0] * 0.95, b[1] * 0.95); g.lineTo(e[0] * 0.92, e[1] * 0.92); g.lineTo(e[0] * s - (e[0] - b[0]) * 0.12, e[1] * s); g.lineTo(b[0] * s * 0.94, b[1] * s * 0.94); g.lineTo(a[0] * s + (b[0] - a[0]) * 0.12, a[1] * s); g.closePath(); g.fillStyle = (a[1] + b[1]) / 2 < 0 ? '#4d3532' : CRUST; g.fill(); g.strokeStyle = ROCK; g.lineWidth = 0.8; g.stroke(); }
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (key === 'hold') { g.fillStyle = ROCK; for (const x of [-0.3, 0, 0.3]) { g.beginPath(); g.moveTo((x - 0.05) * rx, -ry * 0.44); g.lineTo((x + 0.06) * rx, -ry * 0.38); g.lineTo((x + 0.05) * rx, ry * 0.42); g.lineTo((x - 0.06) * rx, ry * 0.4); g.fill(); } }
    if (key === 'slide') { g.strokeStyle = ROCK; g.lineWidth = Math.max(2.6, ry * 0.24); g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * rx * 0.2, -ry * 0.38); g.lineTo(s * rx * 0.44, 0); g.lineTo(s * rx * 0.2, ry * 0.38); } g.stroke(); }
    if (key === 'tap') { g.strokeStyle = k.low; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-rx * 0.5, ry * 0.05); g.lineTo(-rx * 0.22, -ry * 0.16); g.lineTo(rx * 0.04, ry * 0.1); g.lineTo(rx * 0.3, -ry * 0.12); g.lineTo(rx * 0.52, ry * 0.06); g.moveTo(rx * 0.04, ry * 0.1); g.lineTo(-rx * 0.04, ry * 0.42); g.stroke(); }
    if (key === 'left' || key === 'right') { g.fillStyle = k.hi; g.globalAlpha = 0.5 + heat * 0.4; g.beginPath(); g.moveTo(d * rx * 0.98, 0); g.lineTo(d * rx * 0.6, -ry * 0.34); g.lineTo(d * rx * 0.68, 0); g.lineTo(d * rx * 0.6, ry * 0.34); g.fill(); g.globalAlpha = 1; }
    g.lineCap = 'butt';
  },
  // 위로 떠오르는 불티 둘
  tail: (g, key, x, y, k, laneW, ink, t) => { if (key === 'hold' || key === 'slide') return; const im = ember(ink.rim), still = calm(); for (let i = 0; i < 2; i += 1) { const u = still ? 0.3 + i * 0.3 : (t * 1.5 + i / 2) % 1, z = laneW * k * (0.2 - u * 0.1); g.drawImage(im, x + (i - 0.5) * laneW * 0.36 * k + Math.sin(u * 5 + i) * 3 * k - z / 2, y - laneW * (0.2 + u * 0.5) * k - z / 2, z, z); } },
  strip: (g, p, s) => { // 식은 바위 사이로 흐르는 용암
    g.globalAlpha = s.show; g.fillStyle = CRUST; band(g, p); g.fill(); const c = g.createLinearGradient(0, p[p.length - 1].y, 0, p[0].y); c.addColorStop(0, s.k.low); c.addColorStop(1, s.held ? s.k.hi : s.k.mid); g.fillStyle = c; band(g, p, s.held ? 0.78 : 0.58); g.fill(); g.strokeStyle = s.k.rim; g.lineWidth = 2; g.beginPath(); along(g, p, -1); along(g, p, 1); g.stroke();
    g.strokeStyle = ROCK; g.globalAlpha = s.show * 0.55; g.lineWidth = 3; g.setLineDash([9, 17]); g.lineDashOffset = calm() ? 0 : -s.t * 46; g.beginPath(); along(g, p, -0.3); g.stroke(); g.lineDashOffset -= 13; g.beginPath(); along(g, p, 0.34); g.stroke(); g.setLineDash([]); g.globalAlpha = s.show;
    if (s.ends) { const e = p[p.length - 1]; g.fillStyle = s.k.hi; g.beginPath(); g.moveTo(e.x - e.r * 1.05, e.y + 3); g.lineTo(e.x - e.r * 0.4, e.y - 4); g.lineTo(e.x + e.r * 0.2, e.y - 1); g.lineTo(e.x + e.r * 1.05, e.y - 4); g.lineTo(e.x + e.r, e.y + 4); g.closePath(); g.fill(); }
  },
  burst: (g, h) => {
    const { f: { laneW: w, line: y }, x, a, o } = h, c = h.fever ? '#ffd23c' : h.best ? '#ffb33c' : h.glow;
    // 갈라지는 금: 바닥을 따라 지그재그로
    g.lineJoin = 'miter'; for (const [wide, color, alpha] of [[7, c, 0.5], [2.6, '#fffbe0', 1]] as const) { g.strokeStyle = color; g.lineWidth = wide * (1 - a) + 0.4; g.globalAlpha = (1 - a) * alpha; g.beginPath(); for (let i = 0; i < 7; i += 1) { const q = (i / 7) * Math.PI * 2 + h.lane, far = w * (0.34 + o * (0.36 + rnd(i + h.lane) * 0.34)); g.moveTo(x + Math.cos(q) * w * 0.2, y + Math.sin(q) * w * 0.1); for (let n = 1; n <= 3; n += 1) { const r = w * 0.2 + (far - w * 0.2) * (n / 3), b = q + (n % 2 ? 0.16 : -0.1); g.lineTo(x + Math.cos(b) * r, y + Math.sin(b) * r * 0.5); } } g.stroke(); }
    const im = ember(c); for (let i = 0; i < (h.best ? 8 : 4); i += 1) { const v = rnd(i * 3 + h.lane), dx = (rnd(i + 11 + h.lane) - 0.5) * w * 1.1 * o, up = w * (0.5 + v * 0.7) * o - w * 0.5 * a * a, z = w * (0.2 + v * 0.1) * (1 - a * 0.7); g.globalAlpha = 1 - a; g.drawImage(im, x + dx - z / 2, y - up - z / 2, z, z); }
  },
};

/** 벽을 따라 쌓인 바위의 높낮이 */
const crag = (i: number, s: number) => 5 + rnd(i * 2.3 + s * 7) * 9;
function crack(g: G, f: Field, lane: number, seed: number, from: number, to: number) { const a = mid(f, lane, from), n = 5; g.moveTo(a.x + (rnd(seed) - 0.5) * f.laneW * 0.7, a.y); for (let i = 1; i <= n; i += 1) { const p = mid(f, lane, from + ((to - from) * i) / n); g.lineTo(p.x + (rnd(seed + i * 3.1) - 0.5) * f.laneW * 0.74, p.y); } }
const bar: PadDesign = {
  tint: { neon: '#ff6a2a', line: '#ffcf6a' }, hot: { neon: '#ff3d5a', line: '#ffe58a' }, flow: ['#ff4a1f', '#ffd23c', '#ff7a2a', '#fff3b0'],
  cells: (g, f, k) => each((i) => {
    cell(g, f, i); g.fillStyle = fade(g, f.line, f.h, [[0, '#33211f'], [1, '#120a0b']]); g.fill(); g.save(); g.clip();
    g.lineJoin = 'miter'; for (const [w, c] of [[5, `${k.neon}${k.fever ? '77' : '44'}`], [1.5, `${k.line}${k.fever ? 'ee' : '99'}`]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); crack(g, f, i, i * 17 + 2, 0, 0.62); crack(g, f, i, i * 11 + 40, 0.3, 1); g.stroke(); } g.restore();
    cell(g, f, i); g.strokeStyle = '#5a3a34'; g.lineWidth = 1.6; g.stroke();
  }),
  bar: (g, f, k, dpr) => { // 흐르는 용암 한 줄, 줄 사이마다 바위
    const cx = f.w / 2, half = f.laneW * 2, y = f.line; g.shadowColor = k.neon; g.shadowBlur = 18 * dpr; g.fillStyle = fade(g, y - 4, y + 4, [[0, k.neon], [0.5, '#fffbe0'], [1, k.neon]]); g.fillRect(cx - half, y - 3.5, half * 2, 7); g.fillRect(cx - half, y - 3.5, half * 2, 7); g.shadowBlur = 0;
    for (const x of [-2, -1, 0, 1, 2]) { const r = Math.abs(x) === 2 ? 15 : 8, px = cx + x * f.laneW; g.beginPath(); for (let i = 0; i < 7; i += 1) { const a = (i / 7) * Math.PI * 2, q = r * (0.8 + rnd(i + x * 5 + 30) * 0.45); g.lineTo(px + Math.cos(a) * q, y + Math.sin(a) * q * 0.9); } g.closePath(); g.fillStyle = fade(g, y - r, y + r, [[0, '#6a4a44'], [1, ROCK]]); g.fill(); g.strokeStyle = k.line; g.lineWidth = 1.2; g.stroke(); }
  },
  spot: (g, w, on) => { shape(g, shard('tap', w * 0.46, w * 0.2)); g.fillStyle = 'rgba(18,8,8,.26)'; g.fill(); g.strokeStyle = on ? '#fff3c0' : 'rgba(255,170,90,.75)'; g.stroke(); },
  rails: (g, f, k, dpr) => {
    for (const s of [-1, 1]) {
      const N = 26, y = (i: number) => (f.h * i) / N; g.shadowColor = k.neon; g.shadowBlur = 12 * dpr; g.strokeStyle = fade(g, 0, f.h, [[0, `${k.neon}00`], [0.25, k.neon], [1, k.line]]); g.lineWidth = 3.4; g.beginPath(); g.moveTo(railX(f, 0, s), 0); g.lineTo(railX(f, f.h, s), f.h); g.stroke(); g.shadowBlur = 0;
      g.beginPath(); g.moveTo(railX(f, 0, s, 2), 0); for (let i = 0; i <= N; i += 1) g.lineTo(railX(f, y(i), s, 2 + crag(i, s)), y(i)); g.lineTo(railX(f, f.h, s, 2), f.h); g.closePath(); g.fillStyle = fade(g, 0, f.h, [[0, 'rgba(40,26,24,0)'], [0.2, '#35231f'], [1, '#4a302a']]); g.fill(); g.strokeStyle = fade(g, 0, f.h, [[0, '#7a544a00'], [0.3, '#7a544a'], [1, '#a06a58']]); g.lineWidth = 1; g.stroke();
      g.fillStyle = k.line; for (let i = 5; i < N; i += 4) { const x = railX(f, y(i), s, 2), w = widthAt(f, y(i)); g.globalAlpha = 0.8; g.beginPath(); g.moveTo(x, y(i) - 7 * w); g.lineTo(x + s * 9 * w, y(i) + 2 * w); g.lineTo(x, y(i) + 5 * w); g.fill(); } g.globalAlpha = 1;
    }
  },
  edge: (g, f, k, m) => { // 바깥으로만 떠오르는 불티
    const im = ember(k.neon), still = calm(); for (const s of [-1, 1]) for (let i = 0; i < 4; i += 1) { const u = still ? i / 4 : (m.t * (0.16 + (i % 3) * 0.05) + rnd(i + s * 5)) % 1, y = f.h * (1 - u), z = (16 + (i % 3) * 6) * (1 - u * 0.5); g.globalAlpha = Math.sin(u * Math.PI) * 0.9; g.drawImage(im, railX(f, y, s, 14 + (i % 4) * 7) + Math.sin(u * 9 + i) * 5 - z / 2, y - z / 2, z, z); } g.globalAlpha = 1;
  },
  press: (g, f, i, k) => { cell(g, f, i); g.fillStyle = fade(g, f.line, f.h, [[0, `${k.line}e6`], [0.4, `${k.neon}b0`], [1, `${k.neon}28`]]); g.fill(); g.save(); g.clip(); for (const [w, c] of [[6, k.line], [2.4, '#fffbe0']] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); crack(g, f, i, i * 17 + 2, 0, 0.62); crack(g, f, i, i * 11 + 40, 0.3, 1); g.stroke(); } g.restore(); },
};

const count: CountDesign = { // 바위에 새긴 굵은 숫자, 속이 녹아 있어요
  font: CUT, gap: 0.27, lean: 0.1, tone: { hi: '#fffbe0', low: '#ff8a1f', rim: '#ff5a1f' }, fever: { hi: '#ffffff', low: '#ffd23c', rim: '#ff3d5a' },
  words: { perfect: { hi: '#fffef0', low: '#ffc23c', rim: '#ff6a1f' }, great: { hi: '#f2ffe0', low: '#7ae86a', rim: '#1f8a3c' }, good: { hi: '#e0f4ff', low: '#5fb0ff', rim: '#1f5fd0' }, miss: { hi: '#c9b2ad', low: '#8a6a64', rim: '#4a302a' } },
  paint: (g, s, h, t, small) => {
    g.lineJoin = 'miter'; g.miterLimit = 1.9; g.lineCap = 'square'; trace(g, s, h); g.strokeStyle = ROCK; g.lineWidth = h * (small ? 0.42 : 0.36); g.stroke(); g.shadowColor = t.rim; g.shadowBlur = small ? 4 : 12; g.strokeStyle = t.rim; g.lineWidth = h * (small ? 0.27 : 0.25); g.stroke(); g.shadowBlur = 0; g.strokeStyle = fade(g, 0, h, [[0, t.hi], [0.45, t.hi], [1, t.low]]); g.lineWidth = h * (small ? 0.21 : 0.18); g.stroke(); if (small) return;
    // 식은 금: 글자를 가로지르는 가는 틈
    g.globalCompositeOperation = 'source-atop'; g.strokeStyle = ROCK; g.lineWidth = h * 0.028; g.lineCap = 'butt'; g.beginPath(); for (const [y, d] of [[0.62, -0.08]]) { g.moveTo(-h * 0.2, h * y); g.lineTo(h * 0.16, h * (y + d)); g.lineTo(h * 0.34, h * (y - d * 0.5)); g.lineTo(h * 0.84, h * (y + d)); } g.stroke(); g.globalCompositeOperation = 'source-over';
  },
  cheer: (g, x, y, w, h, a) => { const im = ember('#ff7a2a'), o = 1 - (1 - a) ** 3; for (let i = 0; i < 12; i += 1) { const s = i % 2 ? 1 : -1, z = h * (0.5 - (i % 3) * 0.1) * (1 - a * 0.6); g.globalAlpha = 1 - a; g.drawImage(im, x + s * (w / 2 + 6 + o * (16 + rnd(i) * 40)) - z / 2, y - h * (0.1 + o * (0.5 + rnd(i + 5) * 0.9)) - z / 2, z, z); } g.globalAlpha = 1; },
};
export const lava = { note, bar, count };
