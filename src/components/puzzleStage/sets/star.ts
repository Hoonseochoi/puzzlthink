// 특수 세트 「별무리」: 깊은 밤하늘의 유리와 달. 차갑고 고요해요. 빛은 점으로만 반짝이고, 맞히면 고리 하나가 조용히 퍼져요.
import type { CountDesign } from '../stageGlyphs';
import { ROUND, points, trace } from '../stageGlyphs';
import { type Ink, type NoteDesign, type NoteKey, along, band, box, dart, dirOf, glow, hex } from '../stageKinds';
import { type PadDesign, cell, each, mid, railX } from '../stageCells';
import { calm, fade, light, rnd, sheet, star as spark, widthAt } from '../stageSheet';

type G = CanvasRenderingContext2D;
const INK: Record<NoteKey, Ink> = {
  tap: { rim: '#8fb4ff', hi: '#ffffff', mid: '#eef3ff', low: '#a9bdf5', deep: '#1d2a66' },
  hold: { rim: '#a678ff', hi: '#f0e2ff', mid: '#bf98ff', low: '#7a45e8', deep: '#3a1590' },
  slide: { rim: '#35e0b0', hi: '#dcfff3', mid: '#5fe9c2', low: '#0d8f76', deep: '#023a35' },
  left: { rim: '#ff5276', hi: '#ffd0d6', mid: '#ff5c78', low: '#b3123e', deep: '#4b0420' },
  right: { rim: '#3d8cff', hi: '#cfe6ff', mid: '#4a95ff', low: '#1546c4', deep: '#051c5c' },
};
const HOT: Partial<Record<NoteKey, Ink>> = { tap: { rim: '#ffc54a', hi: '#ffffff', mid: '#fff6d8', low: '#ffd480', deep: '#5c3c00' }, hold: { rim: '#ff6fc0', hi: '#ffe4f4', mid: '#ff8fce', low: '#c42a86', deep: '#560433' } };
/** 네 갈래 별 한 알 */
const twinkle = (color: string) => sheet(`star:tw:${color}`, 40, 40, 2, (g) => { g.drawImage(light(color), 4, 4, 32, 32); g.fillStyle = '#ffffff'; g.beginPath(); spark(g, 20, 20, 18, 0.13); g.fill(); });
const dot = (g: G, x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };

const note: NoteDesign = {
  tall: 1.25, frames: 8, fps: 5, ink: (key, fever) => (fever && HOT[key]) || INK[key],
  paint: (g, key, rx, ry, k, dpr, turn) => {
    const d = dirOf(key), ring = (from: number, to: number) => { g.beginPath(); g.ellipse(0, 0, rx * 1.02, ry * 0.42, -0.13, from, to); g.stroke(); };
    if (key === 'tap') { // 고리를 두른 달
      g.strokeStyle = k.rim; g.lineWidth = 3.4; g.globalAlpha = 0.75; ring(Math.PI, Math.PI * 2); g.globalAlpha = 1;
      const a = rx * 0.76, b = ry * 1.14, moon = (c: number) => { g.beginPath(); g.ellipse(0, 0, a - c, b - c, 0, 0, 7); };
      glow(g, dpr, k.rim, () => moon(0)); const c = g.createRadialGradient(-a * 0.35, -b * 0.55, 0, 0, 0, a); c.addColorStop(0, k.hi); c.addColorStop(0.55, k.mid); c.addColorStop(1, k.low); g.fillStyle = c; moon(1.2); g.fill();
      g.fillStyle = k.low; g.globalAlpha = 0.55; for (const [x, y, r] of [[0.34, -0.38, 0.14], [-0.3, 0.5, 0.11], [0.5, 0.3, 0.08]]) { g.beginPath(); g.ellipse(x * a, y * b, r * a, r * a * 0.62, 0, 0, 7); g.fill(); } g.globalAlpha = 1;
      g.strokeStyle = k.deep; g.lineWidth = 6; g.globalAlpha = 0.5; ring(0.06, Math.PI - 0.06); g.globalAlpha = 1; g.strokeStyle = '#ffffff'; g.lineWidth = 3.6; ring(0, Math.PI); g.strokeStyle = k.rim; g.lineWidth = 1.4; ring(0, Math.PI);
    } else {
      const path = (c: number) => (key === 'hold' ? box(g, rx - c, ry * 1.04 - c, 0.95) : key === 'slide' ? hex(g, rx - c, ry * 1.06 - c) : dart(g, rx - c, ry * 1.02 - c, d));
      glow(g, dpr, k.rim, () => path(0)); g.fillStyle = k.hi; path(0.8); g.fill();
      const c = key === 'left' || key === 'right' ? g.createLinearGradient(-d * rx, 0, d * rx, 0) : g.createLinearGradient(0, -ry, 0, ry); c.addColorStop(0, key === 'hold' || key === 'slide' ? k.mid : k.deep); c.addColorStop(0.5, k.low); c.addColorStop(1, key === 'hold' || key === 'slide' ? k.deep : k.mid); g.fillStyle = c; path(3); g.fill();
      g.save(); path(3); g.clip(); g.globalCompositeOperation = 'lighter'; const z = ry * 3.4; g.globalAlpha = 0.8; g.drawImage(light(k.mid), (key === 'hold' ? -0.45 : key === 'slide' ? 0 : d * 0.62) * rx - z / 2, -ry * 0.5 - z / 2, z, z); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#ffffff'; for (let i = 0; i < 9; i += 1) { g.globalAlpha = 0.35 + rnd(i + 3) * 0.5; dot(g, (rnd(i) * 2 - 1) * rx * 0.86, (rnd(i + 40) * 2 - 1) * ry * 0.74, 0.5 + rnd(i + 80) * 0.7); } g.restore();
      g.strokeStyle = '#ffffff'; g.fillStyle = '#ffffff'; g.lineJoin = 'round'; g.lineCap = 'round';
      if (key === 'hold') { const p = [[-0.5, 0.24], [-0.16, -0.34], [0.18, 0.2], [0.52, -0.22]]; g.lineWidth = 1.6; g.globalAlpha = 0.85; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x * rx, y * ry) : g.moveTo(x * rx, y * ry))); g.stroke(); g.globalAlpha = 1; for (const [x, y] of p) dot(g, x * rx, y * ry, ry * 0.16); }
      if (key === 'slide') { g.lineWidth = Math.max(2.2, ry * 0.19); g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * rx * 0.28, -ry * 0.42); g.lineTo(s * rx * 0.52, 0); g.lineTo(s * rx * 0.28, ry * 0.42); } g.stroke(); dot(g, 0, 0, ry * 0.17); }
      g.lineCap = 'butt';
    }
    // 테두리를 따라 도는 별빛 한 점
    const q = turn * Math.PI * 2 + 2.4, x = Math.cos(q) * rx * 0.94, y = key === 'tap' ? Math.sin(q) * ry * 0.42 - x * 0.13 : Math.sin(q) * ry * 0.9, s = ry * (Math.sin(q) > 0 ? 1.15 : 0.8); g.drawImage(twinkle(k.rim), x - s / 2, y - s / 2, s, s);
  },
  // 혜성의 꼬리: 가는 빛 한 줄기
  tail: (g, key, x, y, k, laneW, ink, t) => { void t; const im = sheet(`star:tail:${ink.rim}`, 40, 96, 2, (c) => { c.fillStyle = fade(c, 0, 96, [[0, `${ink.rim}00`], [1, `${ink.rim}b0`]]); c.beginPath(); c.moveTo(20, 0); c.quadraticCurveTo(25, 60, 34, 96); c.lineTo(6, 96); c.quadraticCurveTo(15, 60, 20, 0); c.fill(); c.fillStyle = '#ffffff'; for (let i = 0; i < 6; i += 1) { c.globalAlpha = 0.25 + i * 0.1; dot(c, 20 + (rnd(i + 5) - 0.5) * (6 + i * 3), 14 + i * 14, 1.1); } }), w = laneW * 0.5 * k, h = laneW * 0.95 * k; if (key !== 'hold' && key !== 'slide') g.drawImage(im, x - w / 2, y - h, w, h); },
  strip: (g, p, s) => { // 은하수: 가운데로 별이 이어져요
    const c = g.createLinearGradient(0, p[p.length - 1].y, 0, p[0].y); c.addColorStop(0, `${s.k.low}88`); c.addColorStop(1, `${s.held ? s.k.mid : s.k.low}dd`); g.globalAlpha = s.show; g.fillStyle = c; band(g, p); g.fill();
    g.strokeStyle = s.held ? '#ffffff' : s.k.rim; g.lineWidth = 1.5; g.beginPath(); along(g, p, -1); along(g, p, 1); g.stroke();
    g.strokeStyle = s.k.hi; g.lineCap = 'round'; g.lineWidth = s.held ? 4 : 3; g.setLineDash([0.1, 13]); g.lineDashOffset = calm() ? 0 : -s.t * 30; g.beginPath(); along(g, p, 0); g.stroke(); g.setLineDash([]); g.lineCap = 'butt';
    if (s.ends) { const e = p[p.length - 1], z = e.r * 1.9; g.fillStyle = s.k.hi; g.fillRect(e.x - e.r, e.y - 1.5, e.r * 2, 3); g.drawImage(twinkle(s.k.rim), e.x - z / 2, e.y - z / 2, z, z); }
  },
  // 토성의 고리처럼 얇은 타원 하나가 퍼지고, 별 다섯이 천천히 흩어져요
  burst: (g, h) => {
    const { f: { laneW: w, line: y }, x, a, o } = h, c = h.fever ? '#ffd98a' : h.glow; g.strokeStyle = c; g.globalAlpha = (1 - a) ** 1.2;
    for (const [r, wide] of [[0.5 + o * 0.62, 2.6], [0.42 + o * 0.3, 1.2]]) { g.lineWidth = wide * (1 - a) + 0.4; g.beginPath(); g.ellipse(x, y, w * r, w * r * 0.34, -0.13, 0, 7); g.stroke(); }
    const im = twinkle(c); for (let i = 0; i < (h.best ? 6 : 3); i += 1) { const q = i * 1.05 + h.lane, d = w * (0.3 + o * (0.5 + (i % 3) * 0.16)), z = w * (0.34 - (i % 3) * 0.06) * (1 - a * 0.6); g.drawImage(im, x + Math.cos(q) * d - z / 2, y + Math.sin(q) * d * 0.55 - z / 2, z, z); }
  },
};

const orbit = (g: G, x: number, y: number, rx: number, ry: number) => { g.beginPath(); g.ellipse(x, y, rx, ry, -0.16, 0, 7); g.stroke(); };
const bar: PadDesign = {
  tint: { neon: '#6f8cff', line: '#b9caff' }, hot: { neon: '#9a7bff', line: '#ffe2a0' }, flow: ['#8fb4ff', '#ffffff', '#b58bff', '#ffe2a0'],
  cells: (g, f, k) => each((i) => {
    cell(g, f, i); g.fillStyle = fade(g, f.line, f.h, k.fever ? [[0, '#2f2570'], [1, '#0c0926']] : [[0, '#1a2358'], [1, '#070a20']]); g.fill();
    g.save(); g.clip(); const p = mid(f, i, 0.46); g.strokeStyle = `${k.line}55`; g.lineWidth = 1.2; orbit(g, p.x, p.y, f.laneW * 0.36, f.laneW * 0.15); orbit(g, p.x, p.y, f.laneW * 0.22, f.laneW * 0.09);
    for (let n = 0; n < 16; n += 1) { const q = mid(f, i, rnd(n + i * 31)); g.globalAlpha = 0.25 + rnd(n + 9) * 0.5; g.fillStyle = '#ffffff'; dot(g, q.x + (rnd(n * 3 + i) - 0.5) * f.laneW * 0.9, q.y, 0.5 + rnd(n + i) * 0.7); } g.globalAlpha = 1; g.fillStyle = k.line; dot(g, p.x, p.y, 3); dot(g, p.x + f.laneW * 0.35, p.y - f.laneW * 0.05, 2); g.restore();
    cell(g, f, i); g.strokeStyle = `${k.line}66`; g.lineWidth = 1.2; g.stroke();
  }),
  bar: (g, f, k, dpr) => { // 지평선: 가운데가 밝은 가는 선과 줄마다 떠 있는 작은 별
    const cx = f.w / 2, half = f.laneW * 2, c = g.createLinearGradient(cx - half, 0, cx + half, 0); c.addColorStop(0, k.neon); c.addColorStop(0.5, '#ffffff'); c.addColorStop(1, k.neon);
    g.shadowColor = k.neon; g.shadowBlur = 16 * dpr; g.fillStyle = c; g.fillRect(cx - half, f.line - 1.5, half * 2, 3); g.fillRect(cx - half, f.line - 1.5, half * 2, 3); g.shadowBlur = 0;
    for (const x of [-2, -1, 0, 1, 2]) { const z = Math.abs(x) === 2 ? 40 : 24; g.drawImage(twinkle(k.line), cx + x * f.laneW - z / 2, f.line - z / 2, z, z); }
  },
  spot: (g, w, on) => { g.beginPath(); g.ellipse(0, 0, w * 0.45, w * 0.19, 0, 0, 7); g.fillStyle = 'rgba(5,8,30,.24)'; g.fill(); g.strokeStyle = on ? '#ffffff' : 'rgba(185,202,255,.75)'; g.setLineDash(on ? [] : [5, 4]); g.stroke(); g.setLineDash([]); },
  rails: (g, f, k) => { // 별자리로 이은 테두리
    for (const s of [-1, 1]) {
      g.strokeStyle = fade(g, 0, f.h, [[0, `${k.neon}00`], [0.25, `${k.neon}bb`], [1, k.line]]); g.lineWidth = 1.6; g.beginPath(); g.moveTo(railX(f, 0, s), 0); g.lineTo(railX(f, f.h, s), f.h); g.stroke();
      const p = Array.from({ length: 9 }, (_, i) => { const y = f.h * (0.06 + i * 0.118); return { x: railX(f, y, s, i % 2 ? 13 : 4), y, r: (i % 3 === 0 ? 30 : 19) * widthAt(f, y) }; });
      g.strokeStyle = `${k.line}88`; g.lineWidth = 1; g.beginPath(); p.forEach((o, i) => (i ? g.lineTo(o.x, o.y) : g.moveTo(o.x, o.y))); g.stroke(); for (const o of p) g.drawImage(twinkle(k.neon), o.x - o.r / 2, o.y - o.r / 2, o.r, o.r);
    }
  },
  edge: (g, f, k, m) => { // 두 박에 한 번, 별똥별이 바깥 테두리를 타고 올라가요
    if (calm()) return; const u = (((m.beats / 2) % 1) + 1) % 1, y = f.h * (1 - u), im = sheet(`star:fall:${k.line}`, 12, 120, 2, (c) => { c.fillStyle = fade(c, 0, 120, [[0, '#ffffff'], [0.15, k.line], [1, `${k.line}00`]]); c.beginPath(); c.moveTo(6, 0); c.lineTo(9, 8); c.lineTo(6, 120); c.lineTo(3, 8); c.fill(); });
    g.globalAlpha = Math.sin(u * Math.PI); for (const s of [-1, 1]) g.drawImage(im, railX(f, y, s, 9) - 6, y, 12, 120); g.globalAlpha = 1;
  },
  press: (g, f, i, k) => { cell(g, f, i); g.fillStyle = fade(g, f.line, f.h, [[0, `${k.line}d0`], [0.5, `${k.neon}90`], [1, `${k.neon}20`]]); g.fill(); const p = mid(f, i, 0.46), z = f.laneW * 0.72; g.drawImage(twinkle(k.line), p.x - z / 2, p.y - z / 2, z, z); g.strokeStyle = '#ffffff'; g.lineWidth = 1.6; orbit(g, p.x, p.y, f.laneW * 0.36, f.laneW * 0.15); },
};

const count: CountDesign = { // 별과 별을 이은 숫자
  font: ROUND, gap: 0.2, tone: { hi: '#ffffff', low: '#a8c0ff', rim: '#5f7dff' }, fever: { hi: '#ffffff', low: '#ffd98a', rim: '#ff9f43' },
  words: { perfect: { hi: '#ffffff', low: '#ffe9a8', rim: '#8f7bff' }, great: { hi: '#ffffff', low: '#8ff5d2', rim: '#12a587' }, good: { hi: '#ffffff', low: '#9cc9ff', rim: '#2c6fe0' }, miss: { hi: '#ffd0da', low: '#ff6b88', rim: '#8a1237' } },
  paint: (g, s, h, t, small) => {
    g.lineJoin = 'round'; g.lineCap = 'round'; trace(g, s, h); g.strokeStyle = 'rgba(4,6,20,.72)'; g.lineWidth = h * (small ? 0.42 : 0.3); g.stroke();
    g.shadowColor = t.rim; g.shadowBlur = small ? 6 : 16; g.strokeStyle = t.rim; g.lineWidth = h * (small ? 0.25 : 0.2); g.stroke(); g.shadowBlur = 0;
    g.strokeStyle = fade(g, 0, h, [[0, t.hi], [1, t.low]]); g.lineWidth = h * (small ? 0.17 : 0.125); g.stroke(); if (small) return;
    for (const x of s) { const p = points(x, h), at = x.loop ? [0, 0.5] : [0, 1]; for (const u of at) { const [px, py] = p[Math.round(u * (p.length - 1))], z = h * 0.42; g.drawImage(twinkle(t.rim), px - z / 2, py - z / 2, z, z); } }
  },
  cheer: (g, x, y, w, h, a) => { const o = 1 - (1 - a) ** 3; g.globalAlpha = 1 - a; g.strokeStyle = '#cfdcff'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y - h / 2, (w / 2 + 10) * (0.8 + o * 0.6), h * (0.34 + o * 0.25), -0.13, 0, 7); g.stroke(); const im = twinkle('#b9caff'); for (let i = 0; i < 6; i += 1) { const q = i * 1.05, z = h * 0.55 * (1 - a * 0.5); g.drawImage(im, x + Math.cos(q) * (w / 2 + 18 + o * 34) - z / 2, y - h / 2 + Math.sin(q) * h * (0.4 + o * 0.5) - z / 2, z, z); } g.globalAlpha = 1; },
};
export const star = { note, bar, count };
