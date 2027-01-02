// 특수 세트 「프리즘 다이아」: 가장 얻기 어려운 세트예요. 금 받침에 물린 브릴리언트 컷. 면마다 빛이 번갈아 타오르고, 맞히면 흰빛이 일곱 색으로 갈라져요.
import type { CountDesign, Stroke } from '../stageGlyphs';
import { CUT } from '../stageGlyphs';
import { type Ink, type NoteDesign, type NoteKey, along, band, dirOf, glow } from '../stageKinds';
import { type PadDesign, cell, each, mid, railX } from '../stageCells';
import { calm, fade, light, mix, sheet, star as spark, widthAt } from '../stageSheet';

type G = CanvasRenderingContext2D;
type Pt = readonly [number, number];
const RAINBOW = ['#ff6b8b', '#ffb35c', '#fff07a', '#7dffb0', '#6fdcff', '#8f9bff', '#e08bff'] as const;
const INK: Record<NoteKey, Ink> = {
  tap: { rim: '#dff4ff', hi: '#ffffff', mid: '#e6f3ff', low: '#9dbde8', deep: '#3b5a8c' },
  hold: { rim: '#b35cff', hi: '#fbeaff', mid: '#c77dff', low: '#7a1fd0', deep: '#3a0670' },
  slide: { rim: '#1fe08a', hi: '#eafff2', mid: '#4fe8a0', low: '#06985a', deep: '#02472b' },
  left: { rim: '#ff3350', hi: '#ffdfe2', mid: '#ff4f66', low: '#b80a2c', deep: '#5a0014' },
  right: { rim: '#2f7bff', hi: '#e2f0ff', mid: '#4f94ff', low: '#0f43c9', deep: '#041c66' },
};
const HOT: Partial<Record<NoteKey, Ink>> = { tap: { rim: '#ffd45e', hi: '#ffffff', mid: '#fff2c0', low: '#f2bb52', deep: '#8a5606' }, hold: { rim: '#ff4fb0', hi: '#ffeaf6', mid: '#ff7cc4', low: '#cf1f84', deep: '#62063c' } };
const gold = (g: G, y0: number, y1: number) => fade(g, y0, y1, [[0, '#fffbe6'], [0.35, '#ffe08a'], [0.6, '#d9972a'], [1, '#fff0b8']]);
const poly = (g: G, p: readonly Pt[], s = 1) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x * s, y * s) : g.moveTo(x * s, y * s))); g.closePath(); };
/** 십자로 뻗는 섬광 */
const flare = (color: string) => sheet(`prism:flare:${color}`, 64, 64, 2, (g) => { g.drawImage(light(color), 12, 12, 40, 40); g.fillStyle = '#ffffff'; g.beginPath(); spark(g, 32, 32, 31, 0.06); g.fill(); g.beginPath(); spark(g, 32, 32, 13, 0.2); g.fill(); });
/** 날아가는 보석 조각 */
const chip = (color: string) => sheet(`prism:chip:${color}`, 24, 24, 2, (g) => { g.translate(12, 12); g.fillStyle = color; g.beginPath(); g.moveTo(0, -11); g.lineTo(5, 0); g.lineTo(0, 11); g.lineTo(-5, 0); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, -11); g.lineTo(0, 11); g.lineTo(-5, 0); g.globalAlpha = 0.75; g.fill(); });

function cut(key: NoteKey, rx: number, ry: number): Pt[] {
  const d = dirOf(key), raw: Pt[] = key === 'tap' ? Array.from({ length: 16 }, (_, i) => { const a = ((i + 0.5) / 16) * Math.PI * 2; return [Math.cos(a), Math.sin(a) * 1.04] as const; })
    : key === 'hold' ? [[-0.72, -1], [-0.24, -1], [0.24, -1], [0.72, -1], [0.96, -0.5], [0.96, 0.5], [0.72, 1], [0.24, 1], [-0.24, 1], [-0.72, 1], [-0.96, 0.5], [-0.96, -0.5]]
      : key === 'slide' ? [[-1.07, 0], [-0.82, -0.52], [-0.56, -1], [0, -1.02], [0.56, -1], [0.82, -0.52], [1.07, 0], [0.82, 0.52], [0.56, 1], [0, 1.02], [-0.56, 1], [-0.82, 0.52]]
        : [[1.08, 0], [0.72, -0.52], [0.3, -0.98], [-0.24, -1], [-0.72, -1], [-0.98, -0.44], [-0.98, 0.44], [-0.72, 1], [-0.24, 1], [0.3, 0.98], [0.72, 0.52]].map(([x, y]) => [x * d, y] as const);
  return raw.map(([x, y]) => [x * rx, y * ry] as const);
}
/** 면을 두 겹으로 깎아요. 면마다 밝기가 `turn`을 따라 번갈아 타올라요. */
function brilliant(g: G, p: readonly Pt[], k: Ink, turn: number, fire: boolean, table = 0.5) {
  const n = p.length, lit = (i: number) => 0.5 + 0.5 * Math.sin(i * 2.4 + turn * Math.PI * 2), at = (i: number, s: number): Pt => [p[i % n][0] * s, p[i % n][1] * s], half = (i: number, s: number): Pt => { const a = at(i, s), b = at(i + 1, s); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
  const face = (q: readonly Pt[], u: number, hue: number) => { g.beginPath(); q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); const base = u > 0.5 ? mix(k.mid, k.hi, (u - 0.5) * 2) : mix(k.low, k.mid, u * 2); g.fillStyle = fire && u > 0.62 ? mix(base, RAINBOW[hue % 7], 0.5) : base; g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 0.6; g.stroke(); };
  for (let i = 0; i < n; i += 1) { const up = (p[i][1] + p[(i + 1) % n][1]) / 2 < 0 ? 0.16 : -0.1; face([at(i, 1), at(i + 1, 1), half(i, 0.76)], lit(i) * 0.8 + 0.1 + up, i); face([at(i, 1), half(i, 0.76), at(i, table), half(i + n - 1, 0.76)], lit(i + 0.6) * 0.8 + 0.08 + up, i + 3); face([half(i, 0.76), at(i, table), at(i + 1, table)], lit(i + 1.3) * 0.7 + 0.1, i + 5); }
}

const note: NoteDesign = {
  tall: 1.3, frames: 8, fps: 8, ink: (key, fever) => (fever && HOT[key]) || INK[key],
  paint: (g, key, rx, ry, k, dpr, turn) => {
    const p = cut(key, rx, ry * 1.08), calmish = key === 'left' || key === 'right';
    glow(g, dpr * 1.1, key === 'tap' && k.low !== HOT.tap!.low ? '#9fd8ff' : k.rim, () => poly(g, p)); g.fillStyle = gold(g, -ry, ry); poly(g, p, 1.02); g.fill(); g.fillStyle = k.deep; poly(g, p, 0.95); g.fill();
    g.save(); g.scale(0.92, 0.88); brilliant(g, p, k, turn, key === 'tap' && k.low !== HOT.tap!.low, calmish || key === 'tap' ? 0.6 : 0.5); const c = g.createLinearGradient(-rx * 0.5, -ry * 0.5, rx * 0.5, ry * 0.5); c.addColorStop(0, k.hi); c.addColorStop(0.5, calmish ? k.low : key === 'tap' ? '#ffffff' : k.mid); c.addColorStop(1, key === 'tap' ? '#e6dcff' : k.low); g.fillStyle = c; poly(g, p, calmish || key === 'tap' ? 0.6 : 0.5); g.fill(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1.1; g.stroke(); g.restore();
    // 금 받침의 물림 넷
    g.fillStyle = gold(g, -ry, ry); for (const [x, y] of key === 'tap' ? [[-0.72, -0.76], [0.72, -0.76], [-0.72, 0.76], [0.72, 0.76]] : key === 'hold' ? [[-0.8, -0.86], [0.8, -0.86], [-0.8, 0.86], [0.8, 0.86]] : key === 'slide' ? [[-0.57, -1], [0.57, -1], [-0.57, 1], [0.57, 1]] : [[-0.76 * dirOf(key), -0.96], [-0.76 * dirOf(key), 0.96]]) { g.beginPath(); g.arc(x * rx, y * ry, ry * 0.17, 0, 7); g.fill(); g.strokeStyle = '#7a4a06'; g.lineWidth = 0.7; g.stroke(); }
    g.lineCap = 'round'; g.lineJoin = 'round';
    if (key === 'hold') { g.fillStyle = '#ffffff'; for (const x of [-0.26, 0, 0.26]) { g.beginPath(); g.moveTo(x * rx, -ry * 0.42); g.lineTo((x + 0.07) * rx, 0); g.lineTo(x * rx, ry * 0.42); g.lineTo((x - 0.07) * rx, 0); g.fill(); } }
    if (key === 'slide') { for (const [c2, w] of [[k.deep, 0.34], ['#ffffff', 0.18]] as const) { g.strokeStyle = c2; g.lineWidth = Math.max(2, ry * w); g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * rx * 0.18, -ry * 0.34); g.lineTo(s * rx * 0.4, 0); g.lineTo(s * rx * 0.18, ry * 0.34); } g.stroke(); } }
    g.lineCap = 'butt';
    // 반짝임이 모서리를 옮겨 다녀요
    const spots: readonly Pt[] = [[-0.62, -0.66], [0.56, -0.6], [0.7, 0.5], [-0.5, 0.64]], i = Math.floor(turn * 4) % 4, u = Math.sin(((turn * 4) % 1) * Math.PI), z = ry * (0.9 + u * 1.3); g.globalAlpha = 0.3 + u * 0.7; g.drawImage(flare(key === 'tap' ? '#9fd8ff' : k.rim), spots[i][0] * rx - z / 2, spots[i][1] * ry - z / 2, z, z); g.globalAlpha = 1;
  },
  // 갈라진 빛 세 줄
  tail: (g, key, x, y, k, laneW) => { if (key === 'hold' || key === 'slide') return; const im = sheet('prism:tail', 60, 90, 2, (c) => { RAINBOW.forEach((color, i) => { const x0 = 30 + (i - 3) * 2.4, x1 = 30 + (i - 3) * 7; c.fillStyle = fade(c, 0, 90, [[0, `${color}00`], [1, `${color}c0`]]); c.beginPath(); c.moveTo(x0 - 1, 0); c.lineTo(x0 + 1, 0); c.lineTo(x1 + 3, 90); c.lineTo(x1 - 3, 90); c.fill(); }); }), w = laneW * 0.66 * k, h = laneW * 0.8 * k; g.drawImage(im, x - w / 2, y - h, w, h); },
  strip: (g, p, s) => { // 금 테를 두른 보석 기둥. 가운데 마루에서 빛이 갈려요
    const c = (a: string, b: string) => { const q = g.createLinearGradient(0, p[p.length - 1].y, 0, p[0].y); q.addColorStop(0, a); q.addColorStop(1, b); return q; }; g.globalAlpha = s.show * (s.held ? 1 : 0.9); g.fillStyle = c(s.k.deep, s.k.low); band(g, p); g.fill();
    g.beginPath(); p.forEach((o, i) => (i ? g.lineTo(o.x - o.r, o.y) : g.moveTo(o.x - o.r, o.y))); for (let i = p.length - 1; i >= 0; i -= 1) g.lineTo(p[i].x, p[i].y); g.closePath(); g.fillStyle = c(s.k.low, s.held ? s.k.hi : s.k.mid); g.fill();
    g.strokeStyle = '#ffffff'; g.lineWidth = s.held ? 2.4 : 1.4; g.beginPath(); along(g, p, 0); g.stroke(); g.strokeStyle = '#ffdc85'; g.lineWidth = 2; g.beginPath(); along(g, p, -1); along(g, p, 1); g.stroke();
    if (s.ends) { const e = p[p.length - 1], r = e.r; g.fillStyle = '#ffe9ad'; g.beginPath(); g.moveTo(e.x - r * 1.05, e.y); g.lineTo(e.x, e.y - r * 0.34); g.lineTo(e.x + r * 1.05, e.y); g.lineTo(e.x, e.y + r * 0.34); g.fill(); }
  },
  burst: (g, h) => {
    const { f: { laneW: w, line: y }, x, a, o } = h, n = h.best ? 7 : 4;
    // 흰빛이 일곱 색으로 갈라져 부채처럼
    const fan = sheet('prism:fan', 180, 110, 2, (c) => { RAINBOW.forEach((color, i) => { const q = Math.PI * (1.14 + i * 0.12), r = 104, d = 0.055; const k = c.createRadialGradient(90, 108, 8, 90, 108, r); k.addColorStop(0, '#ffffff'); k.addColorStop(0.3, color); k.addColorStop(1, `${color}00`); c.fillStyle = k; c.beginPath(); c.moveTo(90, 108); c.lineTo(90 + Math.cos(q - d * Math.PI) * r, 108 + Math.sin(q - d * Math.PI) * r); c.lineTo(90 + Math.cos(q + d * Math.PI) * r, 108 + Math.sin(q + d * Math.PI) * r); c.fill(); }); });
    if (h.best) { const z = w * (1 + o * 0.7); g.globalAlpha = (1 - a) ** 1.7 * (h.fever ? 0.3 : 0.5); g.drawImage(fan, x - z / 2, y - z * 0.61, z, z * 0.61); }
    const s = w * (0.95 + o * 0.45) * (1 - a * 0.3); g.globalAlpha = (1 - a) ** 1.6 * 0.8; g.drawImage(flare(h.fever ? '#ffd45e' : h.glow), x - s / 2, y - s / 2, s, s);
    for (let i = 0; i < n; i += 1) { const q = Math.PI * 2 * (i / n) + h.lane, d = w * (0.3 + o * (0.5 + (i % 3) * 0.18)), z = w * 0.24 * (1 - a * 0.6); g.globalAlpha = 1 - a; g.save(); g.translate(x + Math.cos(q) * d, y + Math.sin(q) * d * 0.62); g.rotate(q + Math.PI / 2 + a * 2); g.drawImage(chip(h.best ? RAINBOW[(i + h.lane) % 7] : h.glow), -z / 2, -z / 2, z, z); g.restore(); }
  },
};

/** 둥근 다이아 한 알 (위에서 본 모양) */
const round = (r: number, color: string) => sheet(`prism:stone:${r}:${color}`, r * 2 + 8, r * 2 + 8, 2, (g) => { g.translate(r + 4, r + 4); g.fillStyle = gold(g, -r, r); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.strokeStyle = '#7a4a06'; g.lineWidth = 0.7; g.stroke(); const p = Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2 + 0.39; return [Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8] as const; }); brilliant(g, p, { rim: color, hi: '#ffffff', mid: mix(color, '#ffffff', 0.55), low: color, deep: color }, 0.2, false); g.fillStyle = '#ffffff'; poly(g, p, 0.5); g.fill(); });
const gem = (g: G, x: number, y: number, r: number, color: string, k = 1) => { const im = round(r, color), z = (r * 2 + 8) * k; g.drawImage(im, x - z / 2, y - z / 2, z, z); };
const bar: PadDesign = {
  tint: { neon: '#9fc4ff', line: '#ffe6a8' }, hot: { neon: '#d48bff', line: '#ffe08a' }, flow: RAINBOW,
  cells: (g, f, k) => each((i) => { // 깎은 수정 판
    cell(g, f, i); g.fillStyle = gold(g, f.line, f.h); g.fill(); cell(g, f, i, 2.2); g.fillStyle = '#0a0d20'; g.fill(); g.save(); g.clip();
    const a = mid(f, i, 0), b = mid(f, i, 1), m = mid(f, i, 0.46), w = f.laneW * 0.55, c: Pt[] = [[a.x - w, a.y], [a.x, a.y], [a.x + w, a.y], [b.x + w, m.y], [b.x + w, b.y], [b.x, b.y], [b.x - w, b.y], [b.x - w, m.y]];
    const tone = k.fever ? ['#5a2f86', '#3c1f66', '#7a3f9e', '#2a164c'] : ['#31447e', '#1f2d5c', '#45609c', '#172146']; c.forEach((p, n) => { const q = c[(n + 1) % 8]; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.lineTo(m.x, m.y); g.closePath(); g.fillStyle = tone[n % 4]; g.fill(); g.strokeStyle = 'rgba(214,230,255,.28)'; g.lineWidth = 1; g.stroke(); }); g.restore();
    gem(g, m.x, m.y, 9, k.fever ? '#ffcf5e' : '#8fd4ff');
  }),
  bar: (g, f, k, dpr) => { // 금 띠 위의 흰 선, 줄마다 다이아
    const cx = f.w / 2, half = f.laneW * 2, y = f.line; g.shadowColor = k.fever ? '#ffcf5e' : '#bfe4ff'; g.shadowBlur = 16 * dpr; g.fillStyle = gold(g, y - 5, y + 5); g.fillRect(cx - half, y - 4.5, half * 2, 9); g.shadowBlur = 0; g.fillStyle = '#7a4a06'; g.fillRect(cx - half, y - 2.4, half * 2, 4.8); g.fillStyle = '#ffffff'; g.fillRect(cx - half, y - 1.5, half * 2, 3);
    for (const x of [-1, 0, 1]) gem(g, cx + x * f.laneW, y, 7, '#8fd4ff'); for (const s of [-1, 1]) { const x = cx + s * half; g.fillStyle = gold(g, y - 20, y + 20); g.beginPath(); g.moveTo(x, y - 21); g.lineTo(x + 13, y); g.lineTo(x, y + 21); g.lineTo(x - 13, y); g.fill(); g.strokeStyle = '#7a4a06'; g.lineWidth = 0.8; g.stroke(); gem(g, x, y, 10, k.fever ? '#ff8fd0' : '#8fd4ff'); }
  },
  spot: (g, w, on) => { poly(g, cut('tap', w * 0.46, w * 0.19)); g.fillStyle = 'rgba(8,10,28,.22)'; g.fill(); g.lineWidth = 2.2; g.strokeStyle = on ? '#ffffff' : '#ffdc85'; g.stroke(); g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,.35)'; poly(g, cut('tap', w * 0.35, w * 0.135)); g.stroke(); g.lineWidth = 1.5; },
  rails: (g, f, k) => {
    for (const s of [-1, 1]) {
      const edge = (o: number, c: string | CanvasGradient) => { g.fillStyle = c; g.beginPath(); g.moveTo(railX(f, 0, s, o), 0); g.lineTo(railX(f, 0, s, o + 3), 0); g.lineTo(railX(f, f.h, s, o + 3), f.h); g.lineTo(railX(f, f.h, s, o), f.h); g.fill(); }, c = fade(g, 0, f.h, [[0, '#ffe08a22'], [0.2, '#ffe08a'], [0.5, '#d9972a'], [0.75, '#fff0b8'], [1, '#c9841c']]); edge(0, c); edge(8, c); edge(3, '#2a1a06'); edge(5, '#2a1a06');
      for (let i = 0; i < 11; i += 1) { const y = f.h * (0.07 + (i / 11) ** 1.2 * 0.95), w = widthAt(f, y); if (Math.abs(y - f.line) < 30) continue; gem(g, railX(f, y, s, 5.5), y, i % 3 ? 5 : 7, i % 3 ? '#9fdcff' : k.fever ? '#ffb0e0' : '#d8b0ff', w); }
    }
  },
  edge: (g, f, k, m) => { // 레일의 다이아를 따라 섬광이 올라가고, 박마다 양 끝 보석이 번쩍여요
    const im = flare(k.neon); if (!calm()) { const u = (((m.beats / 4) % 1) + 1) % 1; for (const s of [-1, 1]) { const y = f.h * (1 - ((u + (s > 0 ? 0.5 : 0)) % 1)), z = 46 * widthAt(f, y); g.globalAlpha = 0.85; g.drawImage(im, railX(f, y, s, 5.5) - z / 2, y - z / 2, z, z); } }
    const z = 44 + m.pulse * 24; g.globalAlpha = 0.35 + (calm() ? 0 : m.pulse * 0.6); for (const s of [-1, 1]) g.drawImage(im, railX(f, f.line, s) - z / 2, f.line - z / 2, z, z); g.globalAlpha = 1;
  },
  press: (g, f, i) => { cell(g, f, i, 2.2); g.save(); g.clip(); const m = mid(f, i, 0.46), w = f.laneW; RAINBOW.forEach((c, n) => { const q = Math.PI * 2 * (n / 7) - 0.3; g.fillStyle = c; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(m.x + Math.cos(q) * w * 2, m.y + Math.sin(q) * w * 2); g.lineTo(m.x + Math.cos(q + 0.9) * w * 2, m.y + Math.sin(q + 0.9) * w * 2); g.fill(); }); g.globalAlpha = 1; g.globalCompositeOperation = 'lighter'; const z = w * 1.05; g.drawImage(flare('#ffffff'), m.x - z / 2, m.y - z / 2, z, z); g.restore(); },
};

/** 깎은 글자: 세로는 굵고 가로는 가늘어요. 획마다 왼쪽·위는 밝은 면, 오른쪽·아래는 어두운 면. */
function facet(g: G, s: readonly Stroke[], h: number, small: boolean, each2: (q: Pt[], ridge: [Pt, Pt], bright: boolean) => void) {
  for (const x of s) { const p = x.p.map(([a, b]) => [a * h, b * h] as const), n = p.length; for (let i = 0; i < (x.loop ? n : n - 1); i += 1) {
    const a = p[i], b = p[(i + 1) % n], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, wide = h * (small ? 0.15 + 0.1 * Math.abs(uy) : 0.13 + 0.16 * Math.abs(uy) ** 1.5) / 2, e = wide * 0.55, A: Pt = [a[0] - ux * e, a[1] - uy * e], B: Pt = [b[0] + ux * e, b[1] + uy * e], t = Math.min(len * 0.3, wide);
    for (const side of [1, -1]) { const nx = -uy * side * wide, ny = ux * side * wide; each2([A, [A[0] + ux * t + nx, A[1] + uy * t + ny], [B[0] - ux * t + nx, B[1] - uy * t + ny], B], [A, B], nx + ny * 1.2 < 0); }
  } }
}
const count: CountDesign = {
  font: CUT, gap: 0.26, lean: 0.13, tone: { hi: '#ffffff', low: '#4f8fe8', rim: '#ffcf5e' }, fever: { hi: '#ffffff', low: '#f0862a', rim: '#ffe79a' },
  words: { perfect: { hi: '#ffffff', low: '#ffc8f0', rim: '#ffd978' }, great: { hi: '#f0fff6', low: '#4fe0a0', rim: '#e8d08a' }, good: { hi: '#eef6ff', low: '#5f9dff', rim: '#c9d2e8' }, miss: { hi: '#ffdfe4', low: '#e04562', rim: '#8a5a62' } },
  paint: (g, s, h, t, small) => {
    const shape = (q: readonly Pt[]) => { g.beginPath(); q.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }; g.lineJoin = 'round';
    g.strokeStyle = 'rgba(6,8,24,.85)'; g.lineWidth = h * (small ? 0.2 : 0.15); facet(g, s, h, small, (q) => { shape(q); g.stroke(); }); g.shadowColor = t.rim; g.shadowBlur = small ? 2 : 6; g.strokeStyle = t.rim; g.lineWidth = h * (small ? 0.07 : 0.085); facet(g, s, h, small, (q) => { shape(q); g.stroke(); }); g.shadowBlur = 0;
    const top = fade(g, 0, h, [[0, '#ffffff'], [1, mix(t.hi, t.low, 0.35)]]), low = fade(g, 0, h, [[0, mix(t.low, '#ffffff', small ? 0.45 : 0.12)], [1, t.low]]); facet(g, s, h, small, (q, _r, bright) => { shape(q); g.fillStyle = bright ? top : low; g.fill(); }); if (small) return;
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 0.9; facet(g, s, h, small, (_q, [a, b]) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }); const z = h * 0.6; g.drawImage(flare('#ffffff'), h * 0.5 - z / 2, -z * 0.42, z, z);
  },
  cheer: (g, x, y, w, h, a) => { const o = 1 - (1 - a) ** 3; RAINBOW.forEach((c, i) => { for (const s of [-1, 1]) { const q = -0.75 + i * 0.25, d = w / 2 + 12 + o * 46, z = h * 0.42 * (1 - a * 0.5); g.globalAlpha = 1 - a; g.save(); g.translate(x + s * Math.cos(q) * d, y - h / 2 + Math.sin(q) * (h * 0.5 + o * 34)); g.rotate(s * (Math.PI / 2 + q)); g.drawImage(chip(c), -z / 2, -z / 2, z, z); g.restore(); } }); const z = h * (1.3 + o); for (const s of [-1, 1]) g.drawImage(flare('#ffe08a'), x + s * (w / 2 + 14) - z / 2, y - h / 2 - z / 2, z, z); g.globalAlpha = 1; },
};
export const prism = { note, bar, count };
