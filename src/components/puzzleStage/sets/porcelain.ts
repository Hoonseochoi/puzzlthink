// 특수 세트 「백자」: 빛나지 않아요. 도자기 유약의 무광 흰빛, 청화 붓 그림, 금으로 이은 금. 맞히면 먹이 번지듯 붓 고리가 퍼져요.
import type { CountDesign } from '../stageGlyphs';
import { ROUND, points } from '../stageGlyphs';
import { type Ink, type NoteDesign, type NoteKey, along, band, outline } from '../stageKinds';
import { type PadDesign, cell, each, mid, railX } from '../stageCells';
import { fade, mix, rnd, sheet, widthAt } from '../stageSheet';

type G = CanvasRenderingContext2D;
// 백자 · 자주 유약 · 청자 · 진사 · 청화
const INK: Record<NoteKey, Ink> = {
  tap: { rim: '#2c4fa8', hi: '#ffffff', mid: '#f6f5ef', low: '#d6dbe2', deep: '#2b4f9f' },
  hold: { rim: '#9a5cc0', hi: '#d9b0ea', mid: '#a765c9', low: '#7b3c9f', deep: '#3b1552' },
  slide: { rim: '#63bf97', hi: '#d3f3df', mid: '#8fd3b0', low: '#57a883', deep: '#12503a' },
  left: { rim: '#d8452f', hi: '#f59a80', mid: '#d94a33', low: '#ab2b1b', deep: '#550f08' },
  right: { rim: '#2f63d8', hi: '#93b6ff', mid: '#3866d2', low: '#1f439f', deep: '#0a1f5a' },
};
const HOT: Partial<Record<NoteKey, Ink>> = { tap: { rim: '#c8861a', hi: '#fffdf2', mid: '#fff1c9', low: '#efcf85', deep: '#9a5f08' }, hold: { rim: '#e0689f', hi: '#ffd3e4', mid: '#e0689f', low: '#b23e76', deep: '#58123a' } };
const GOLD = '#e9bd5a';
/** 매화 한 송이 */
function plum(g: G, x: number, y: number, r: number, color: string) { g.fillStyle = color; for (let i = 0; i < 5; i += 1) { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; g.beginPath(); g.ellipse(x + Math.cos(a) * r * 0.58, y + Math.sin(a) * r * 0.5, r * 0.42, r * 0.36, 0, 0, 7); g.fill(); } }
/** 붓으로 그은 고리: 군데군데 마른 붓 자국이 비어 있어요. */
const inkRing = (color: string) => sheet(`porcelain:ring:${color}`, 160, 160, 2, (g) => { g.translate(80, 80); g.strokeStyle = color; g.lineCap = 'round'; for (let b = 0; b < 9; b += 1) { const r = 66 + b * 1.1 - 4, from = 0.5 + rnd(b) * 0.3, to = from + 5.3 + rnd(b + 20) * 0.7; g.globalAlpha = 0.45 + rnd(b + 7) * 0.5; g.lineWidth = 1.4 + rnd(b + 3) * 1.6; g.beginPath(); for (let a = from; a < to; a += 0.06) { const w = r + Math.sin(a * 3 + b) * 1.6; g.lineTo(Math.cos(a) * w, Math.sin(a) * w); } g.stroke(); } });

const note: NoteDesign = {
  tall: 1.1, ink: (key, fever) => (fever && HOT[key]) || INK[key],
  paint: (g, key, rx, ry, k) => {
    const path = (d: number) => outline(g, key, rx - d, ry * 1.04 - d), line = key === 'tap' ? k.deep : '#fdfaf0';
    // 빛 대신 그림자와 가는 흰 테로 떼어 놓아요
    g.fillStyle = 'rgba(3,6,18,.55)'; g.save(); g.translate(0, 3); path(-2); g.fill(); g.restore();
    g.fillStyle = key === 'tap' ? k.deep : '#fdfaf0'; path(-0.6); g.fill(); const c = g.createRadialGradient(-rx * 0.35, -ry * 0.9, ry * 0.1, 0, 0, rx * 1.05); c.addColorStop(0, k.hi); c.addColorStop(0.42, k.mid); c.addColorStop(1, k.low); g.fillStyle = c; path(1.2); g.fill();
    g.strokeStyle = line; g.lineWidth = 1.3; path(4.6); g.stroke(); g.lineCap = 'round'; g.lineJoin = 'round';
    if (key === 'tap') { // 매화 가지
      g.lineWidth = 2; g.strokeStyle = k.deep; g.beginPath(); g.moveTo(-rx * 0.6, ry * 0.3); g.quadraticCurveTo(-rx * 0.2, -ry * 0.1, rx * 0.56, -ry * 0.16); g.stroke(); plum(g, 0, 0, ry * 0.58, k.deep); plum(g, rx * 0.46, -ry * 0.18, ry * 0.32, k.deep); g.fillStyle = k.hi; g.beginPath(); g.arc(0, 0, ry * 0.13, 0, 7); g.fill(); for (const [x, y] of [[-0.44, 0.06], [-0.3, 0.3]]) { g.fillStyle = k.deep; g.beginPath(); g.arc(x * rx, y * ry, ry * 0.12, 0, 7); g.fill(); }
    }
    if (key === 'hold') { g.strokeStyle = line; g.lineWidth = 2.2; for (const s of [-1, 1]) for (const x of [0.56, 0.7]) { g.beginPath(); g.moveTo(s * x * rx, -ry * 0.62); g.lineTo(s * x * rx, ry * 0.62); g.stroke(); } plum(g, 0, 0, ry * 0.6, line); g.fillStyle = k.low; g.beginPath(); g.arc(0, 0, ry * 0.14, 0, 7); g.fill(); }
    if (key === 'slide') { g.strokeStyle = k.deep; g.lineWidth = Math.max(2.2, ry * 0.2); g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * rx * 0.24, -ry * 0.4); g.quadraticCurveTo(s * rx * 0.4, -ry * 0.16, s * rx * 0.5, 0); g.quadraticCurveTo(s * rx * 0.4, ry * 0.16, s * rx * 0.24, ry * 0.4); } g.stroke(); }
    // 유약의 윤기: 가장자리에 한 번만
    g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(-rx * 0.34, -ry * 0.66, rx * 0.3, ry * 0.11, -0.06, 0, 7); g.fill(); g.lineCap = 'butt';
  },
  strip: (g, p, s) => { // 유약을 입힌 띠와 청화 두 줄. 빛나지 않아요
    g.globalAlpha = s.show * (s.held ? 1 : 0.86); g.fillStyle = s.held ? s.k.mid : s.k.low; band(g, p); g.fill(); g.strokeStyle = '#fdfaf0'; g.lineWidth = s.held ? 2.6 : 1.6; g.beginPath(); along(g, p, -0.98); along(g, p, 0.98); g.stroke(); g.lineWidth = 1; g.beginPath(); along(g, p, -0.72); along(g, p, 0.72); g.stroke();
    if (s.ends) { const e = p[p.length - 1]; g.fillStyle = '#fdfaf0'; g.beginPath(); g.roundRect(e.x - e.r * 1.06, e.y - 3, e.r * 2.12, 6, 3); g.fill(); }
  },
  burst: (g, h) => {
    const { f: { laneW: w, line: y }, x, a, o } = h; g.globalCompositeOperation = 'source-over'; const c = h.fever ? '#ffe2a0' : h.best ? '#ffffff' : mix(h.glow, '#ffffff', 0.35), im = inkRing(c);
    for (const [late, big] of [[0, 1], [0.22, 0.62]]) { const u = (o - late) / (1 - late); if (u <= 0) continue; const r = w * (0.5 + u * 0.72) * big; g.globalAlpha = (1 - a) ** 1.1 * (late ? 0.55 : 0.95); g.save(); g.translate(x, y); g.scale(1, 0.44); g.rotate(h.lane * 1.7); g.drawImage(im, -r, -r, r * 2, r * 2); g.restore(); }
    // 튀는 먹 방울
    g.fillStyle = c; g.globalAlpha = 1 - a; for (let i = 0; i < 5; i += 1) { const q = Math.PI * (1.12 + i * 0.19), d = w * (0.3 + o * (0.42 + (i % 2) * 0.2)), r = w * (0.045 - (i % 3) * 0.009) * (1 - a * 0.5); g.beginPath(); g.ellipse(x + Math.cos(q) * d, y + Math.sin(q) * d * 0.7 + a * a * w * 0.3, r, r * 1.25, q, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'lighter';
  },
};

/** 도자기 막대: 위가 밝고 아래가 그늘진 둥근 대. */
const rod = (g: G, y: number, h: number) => fade(g, y - h / 2, y + h / 2, [[0, '#ffffff'], [0.45, '#f3f2ea'], [1, '#a9b2c4']]);
const bar: PadDesign = {
  tint: { neon: '#5f86d8', line: '#f6f5ef' }, hot: { neon: '#d79a34', line: '#fff1c9' }, flow: ['#f6f5ef', '#e9bd5a', '#f6f5ef', '#5f86d8'],
  cells: (g, f, k) => each((i) => { // 청화 창살
    cell(g, f, i); g.fillStyle = fade(g, f.line, f.h, k.fever ? [[0, '#4a3413'], [1, '#1c1205']] : [[0, '#1d2f66'], [1, '#0b1330']]); g.fill();
    g.save(); g.clip(); g.strokeStyle = k.fever ? 'rgba(255,226,160,.3)' : 'rgba(214,226,255,.24)'; g.lineWidth = 1.6; const w = f.laneW;
    for (const at of [0.22, 0.4, 0.62, 0.88]) { const p = mid(f, i, at); g.beginPath(); g.moveTo(p.x - w, p.y); g.lineTo(p.x + w, p.y); g.stroke(); }
    for (const u of [-0.25, 0, 0.25]) { const a = mid(f, i, 0), b = mid(f, i, 1); g.beginPath(); g.moveTo(a.x + u * w * a.k, a.y); g.lineTo(b.x + u * w * b.k, b.y); g.stroke(); }
    const p = mid(f, i, 0.51); g.fillStyle = k.fever ? '#33230a' : '#14224e'; g.beginPath(); g.ellipse(p.x, p.y, w * 0.24, w * 0.19, 0, 0, 7); g.fill(); g.stroke(); plum(g, p.x, p.y, w * 0.13, k.fever ? 'rgba(255,226,160,.75)' : 'rgba(226,234,255,.66)'); g.restore();
    cell(g, f, i); g.strokeStyle = k.fever ? 'rgba(255,226,160,.6)' : 'rgba(236,240,250,.5)'; g.lineWidth = 1.6; g.stroke();
  }),
  bar: (g, f, k) => { // 백자 대와 금으로 이은 금
    const cx = f.w / 2, half = f.laneW * 2, y = f.line; g.fillStyle = 'rgba(3,6,18,.5)'; g.beginPath(); g.roundRect(cx - half - 7, y - 2, half * 2 + 14, 11, 6); g.fill(); g.fillStyle = rod(g, y, 9); g.beginPath(); g.roundRect(cx - half - 7, y - 4.5, half * 2 + 14, 9, 4.5); g.fill();
    g.fillStyle = k.fever ? '#c8861a' : '#2c4fa8'; for (const x of [-2, -1, 0, 1, 2]) for (const d of [-4, 4]) g.fillRect(cx + x * f.laneW + d - 1, y - 4.2, 2, 8.4);
    g.strokeStyle = GOLD; g.lineWidth = 1.7; g.lineJoin = 'round'; for (const [x, s] of [[-1.42, 1], [0.58, 2], [1.6, 3]]) { g.beginPath(); let px = cx + x * f.laneW; g.moveTo(px, y - 4.4); for (let i = 1; i < 5; i += 1) { px += (rnd(i + s * 9) - 0.25) * 9; g.lineTo(px, y - 4.4 + i * 2.2); } g.stroke(); }
  },
  spot: (g, w, on) => { g.beginPath(); g.ellipse(0, 0, w * 0.45, w * 0.19, 0, 0, 7); g.fillStyle = 'rgba(6,10,28,.22)'; g.fill(); g.lineWidth = on ? 3 : 2; g.strokeStyle = on ? '#ffffff' : 'rgba(246,245,239,.8)'; g.stroke(); g.lineWidth = 1; g.beginPath(); g.ellipse(0, 0, w * 0.37, w * 0.145, 0, 0, 7); g.stroke(); g.lineWidth = 1.5; },
  rails: (g, f, k) => { // 대나무 마디처럼 청화 띠를 두른 백자 기둥
    for (const s of [-1, 1]) {
      const edge = (o: number) => [railX(f, 0, s, o), railX(f, f.h, s, o)] as const, [a0, a1] = edge(-1), [b0, b1] = edge(6), c = g.createLinearGradient(a1, 0, b1, 0); c.addColorStop(0, '#ffffff'); c.addColorStop(0.5, '#eceae0'); c.addColorStop(1, '#8f99ae');
      g.globalAlpha = 0.82; g.fillStyle = c; g.beginPath(); g.moveTo(a0, 0); g.lineTo(b0, 0); g.lineTo(b1, f.h); g.lineTo(a1, f.h); g.closePath(); g.fill(); g.globalAlpha = 1;
      for (let i = 0; i < 12; i += 1) { const y = f.h * (0.03 + (i / 12) ** 1.25), w = widthAt(f, y); g.fillStyle = k.fever ? '#c8861a' : '#2c4fa8'; for (const d of [0, 6 * w]) { const x0 = railX(f, y + d, s, -1), x1 = railX(f, y + d, s, 6); g.fillRect(Math.min(x0, x1), y + d, Math.abs(x1 - x0), 2.2 * w); } }
    }
  },
  press: (g, f, i) => { // 백자 접시가 놓여요
    cell(g, f, i); g.fillStyle = fade(g, f.line, f.h, [[0, 'rgba(246,245,239,.72)'], [1, 'rgba(200,214,245,.14)']]); g.fill(); const p = mid(f, i, 0.51), w = f.laneW; g.fillStyle = 'rgba(3,6,18,.45)'; g.beginPath(); g.ellipse(p.x, p.y + 4, w * 0.37, w * 0.28, 0, 0, 7); g.fill(); g.fillStyle = '#f8f7f1'; g.beginPath(); g.ellipse(p.x, p.y, w * 0.37, w * 0.28, 0, 0, 7); g.fill(); g.strokeStyle = '#2c4fa8'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(p.x, p.y, w * 0.31, w * 0.23, 0, 0, 7); g.stroke(); plum(g, p.x, p.y, w * 0.17, '#2b4f9f');
  },
};

/** 붓: 누르고 시작해서 세로는 굵게, 가로는 가늘게, 끝은 뽑아요. */
function brush(g: G, s: CountDesign['font'][string]['s'], h: number, wide: number, grow: number) {
  for (const x of s) { const p = points(x, h, 12), n = p.length; for (let i = 0; i < n; i += 1) { const [px, py] = p[i], [qx, qy] = p[Math.min(n - 1, i + 1)], [ox, oy] = p[Math.max(0, i - 1)], up = Math.abs(qy - oy) / (Math.hypot(qx - ox, qy - oy) || 1), u = i / (n - 1), press = x.loop ? 1 : 0.62 + 0.5 * Math.exp(-u * 7) + 0.3 * Math.sin(u * Math.PI) - (u > 0.86 ? (u - 0.86) * 3.4 : 0), r = (h * wide * (0.56 + 0.44 * up) * Math.max(0.24, press)) / 2 + grow; g.beginPath(); g.ellipse(px, py, r, r * 0.9, -0.5, 0, 7); g.fill(); } }
}
const count: CountDesign = {
  font: ROUND, gap: 0.16, lean: 0.06, tone: { hi: '#ffffff', low: '#dfe5f2', rim: '#2b4f9f' }, fever: { hi: '#fffdf2', low: '#f2cf7d', rim: '#8a5208' },
  words: { perfect: { hi: '#ffffff', low: '#fff3d0', rim: '#2b4f9f' }, great: { hi: '#e4fbee', low: '#9bdcba', rim: '#12503a' }, good: { hi: '#dbe7ff', low: '#8fb0f2', rim: '#1f3c86' }, miss: { hi: '#ffd9cf', low: '#e8745e', rim: '#5c140b' } },
  paint: (g, s, h, t, small) => { g.fillStyle = t.rim; brush(g, s, h, small ? 0.25 : 0.24, h * (small ? 0.085 : 0.055)); g.fillStyle = fade(g, 0, h, [[0, t.hi], [0.5, t.hi], [1, t.low]]); brush(g, s, h, small ? 0.25 : 0.24, 0); },
  cheer: (g, x, y, w, h, a) => { const o = 1 - (1 - a) ** 3, im = inkRing('#f6f5ef'), r = (w / 2 + 16) * (0.85 + o * 0.45); g.globalAlpha = (1 - a) * 0.9; g.save(); g.translate(x, y - h / 2); g.scale(1, Math.min(1, (h * 0.95) / r)); g.rotate(-0.6); g.drawImage(im, -r, -r, r * 2, r * 2); g.restore(); for (const s of [-1, 1]) plum(g, x + s * (w / 2 + 20 + o * 12), y - h * (0.4 + o * 0.2), h * 0.2, '#f6f5ef'); g.globalAlpha = 1; },
};
export const porcelain = { note, bar, count };
