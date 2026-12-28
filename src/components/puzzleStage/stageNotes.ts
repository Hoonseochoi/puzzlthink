// 노트 디자인: 네 가지 노트가 한 벌이에요. 어느 벌이든 색과 윤곽 둘 다로 갈려야 해요.
//   돌 = 흰색, 양끝이 가는 둥근 꼴 · 이음돌 = 보라, 모서리만 둥근 네모 · 흐름돌 = 초록, 양옆이 뾰족한 육각 · 튕김돌 = 왼쪽 빨강 / 오른쪽 파랑, 가는 쪽만 뾰족
// 새 벌을 더할 때: NOTES 에 그리는 함수 하나, 보상표(lib/stage/rewards.ts)에 한 줄, 메시지에 이름 하나.
import { fade, lens, sheet, star } from './stageSheet';

type G = CanvasRenderingContext2D;
export type NoteKey = 'tap' | 'hold' | 'slide' | 'left' | 'right';
/** 테두리 · 위 · 가운데 · 아래 · 진한 색 */
type Ink = { rim: string; hi: string; mid: string; low: string; deep: string };
export const HOLD = '#c26bff', HOT = '#ff3d9a', FLOW = '#2fe08a';
const INK: Record<Exclude<NoteKey, 'tap'>, Ink> = {
  hold: { rim: HOLD, hi: '#f7e4ff', mid: '#dc9bff', low: '#a13df0', deep: '#4a1080' },
  slide: { rim: FLOW, hi: '#e2fff0', mid: '#8df5bf', low: '#12b368', deep: '#05482a' },
  left: { rim: '#ff4747', hi: '#ff8a7a', mid: '#f0503f', low: '#e01f2d', deep: '#6d0813' },
  right: { rim: '#2f86ff', hi: '#7fc0ff', mid: '#3f8cf5', low: '#1257e6', deep: '#06246b' },
};
export const flickRim = (dir?: number) => INK[dir === 1 ? 'right' : 'left'].rim;
export const flickHi = (dir?: number) => INK[dir === 1 ? 'right' : 'left'].hi;
function inkOf(key: NoteKey, neon: string, fever: boolean): Ink {
  if (key === 'tap') return fever ? { rim: '#ffb01f', hi: '#ffffff', mid: '#fffbe8', low: '#ffdf85', deep: '#6b4200' } : { rim: neon, hi: '#ffffff', mid: '#ffffff', low: '#cfe6f5', deep: '#24323f' };
  if (key === 'hold' && fever) return { rim: HOT, hi: '#ffe3f0', mid: '#ff9cca', low: '#f0308a', deep: '#6d0a3c' };
  return INK[key];
}

// ─── 윤곽 ───────────────────────────────────────────────────────────────────────
const box = (g: G, rx: number, ry: number, r = 0.62) => { g.beginPath(); g.roundRect(-rx * 0.95, -ry * 0.92, rx * 1.9, ry * 1.84, ry * r); };
const hex = (g: G, rx: number, ry: number) => { g.beginPath(); g.moveTo(-rx * 1.06, 0); g.lineTo(-rx * 0.6, -ry); g.lineTo(rx * 0.6, -ry); g.lineTo(rx * 1.06, 0); g.lineTo(rx * 0.6, ry); g.lineTo(-rx * 0.6, ry); g.closePath(); };
/** 튕김돌: 뒤는 뭉툭하고 앞은 뾰족해요. */
const dart = (g: G, rx: number, ry: number, dir: number) => { const x = (v: number) => v * rx * dir; g.beginPath(); g.moveTo(x(1.06), 0); g.quadraticCurveTo(x(0.5), -ry * 1.12, x(-0.1), -ry); g.lineTo(x(-0.72), -ry); g.quadraticCurveTo(x(-1), -ry, x(-1), 0); g.quadraticCurveTo(x(-1), ry, x(-0.72), ry); g.lineTo(x(-0.1), ry); g.quadraticCurveTo(x(0.5), ry * 1.12, x(1.06), 0); g.closePath(); };
const dirOf = (key: NoteKey) => (key === 'right' ? 1 : -1);
const outline = (g: G, key: NoteKey, rx: number, ry: number) => (key === 'tap' ? lens(g, rx, ry) : key === 'hold' ? box(g, rx, ry) : key === 'slide' ? hex(g, rx, ry) : dart(g, rx, ry, dirOf(key)));
/** 번지는 테두리를 깔아요. */
function glow(g: G, dpr: number, color: string, path: () => void) { g.shadowColor = color; g.shadowBlur = 13 * dpr; g.fillStyle = color; path(); g.fill(); path(); g.fill(); g.shadowBlur = 0; }
const bodyOf = (g: G, ry: number, k: Ink) => fade(g, -ry, ry, [[0, k.hi], [0.5, k.mid], [1, k.low]]);

type Paint = (g: G, key: NoteKey, rx: number, ry: number, k: Ink, dpr: number) => void;
export type NoteDesign = { paint: Paint; /** 위로 더 솟는 만큼 (납작한 돌 높이의 몇 배) */ tall?: number; /** 화살표를 앞의 몇 개나 비울지: 뒤쪽에 얼굴이나 딱지가 있는 벌 */ skip?: number };

// ─── 바둑알 (기본) ───────────────────────────────────────────────────────────────
const stone: Paint = (g, key, rx, ry, k, dpr) => {
  glow(g, dpr, k.rim, () => outline(g, key, rx, ry));
  g.fillStyle = bodyOf(g, ry, k); outline(g, key, rx - 3.5, ry - 3); g.fill();
  if (key === 'tap') { g.globalAlpha = 0.9; g.fillStyle = k.rim; lens(g, rx * 0.4, ry * 0.16); g.fill(); }
  if (key === 'hold') { g.fillStyle = '#ffffff'; for (const x of [-0.3, 0, 0.3]) { g.beginPath(); g.roundRect(x * rx - rx * 0.05, -ry * 0.42, rx * 0.1, ry * 0.84, rx * 0.05); g.fill(); } }
  if (key === 'slide') wave(g, rx, ry, k.deep);
};
/** 흐름돌의 표시: 양쪽으로 벌어지는 꺾쇠. */
function wave(g: G, rx: number, ry: number, color: string) { g.strokeStyle = color; g.lineWidth = Math.max(2, ry * 0.2); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * rx * 0.2, -ry * 0.36); g.lineTo(s * rx * 0.42, 0); g.lineTo(s * rx * 0.2, ry * 0.36); } g.stroke(); g.lineCap = 'butt'; }

// ─── 퍼즐 조각 ───────────────────────────────────────────────────────────────────
/** 조각 하나. 위 · 오른쪽 · 아래 · 왼쪽: 1 볼록, -1 오목, 0 반듯. */
function jig(g: G, rx: number, ry: number, side: readonly [number, number, number, number]) {
  const w = rx * 0.9, h = ry * 0.88, n = ry * 0.58, r = ry * 0.22;
  const knob = (x0: number, y0: number, x1: number, y1: number, out: number) => {
    const dx = Math.sign(x1 - x0), dy = Math.sign(y1 - y0), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, ox = dy * out * n, oy = -dx * out * n;
    if (out) { g.lineTo(mx - dx * n * 0.42, my - dy * n * 0.42); g.bezierCurveTo(mx - dx * n * 1.05 + ox * 0.75, my - dy * n * 1.05 + oy * 0.75, mx - dx * n * 0.7 + ox * 1.25, my - dy * n * 0.7 + oy * 1.25, mx + ox * 1.15, my + oy * 1.15); g.bezierCurveTo(mx + dx * n * 0.7 + ox * 1.25, my + dy * n * 0.7 + oy * 1.25, mx + dx * n * 1.05 + ox * 0.75, my + dy * n * 1.05 + oy * 0.75, mx + dx * n * 0.42, my + dy * n * 0.42); }
    g.lineTo(x1 - dx * r, y1 - dy * r);
  };
  g.beginPath(); g.moveTo(-w + r, -h); knob(-w, -h, w, -h, side[0]); g.quadraticCurveTo(w, -h, w, -h + r); knob(w, -h, w, h, side[1]); g.quadraticCurveTo(w, h, w - r, h); knob(w, h, -w, h, side[2]); g.quadraticCurveTo(-w, h, -w, h - r); knob(-w, h, -w, -h, side[3]); g.quadraticCurveTo(-w, -h, -w + r, -h); g.closePath();
}
const puzzle: Paint = (g, key, rx, ry, k, dpr) => {
  const path = (d: number) => (key === 'tap' ? jig(g, rx - d, ry - d, [1, 0, -1, 0]) : key === 'hold' ? box(g, rx - d, ry - d, 0.3) : key === 'slide' ? jig(g, (rx - d) * 0.8, ry - d, [0, 1, 0, 1]) : dart(g, rx - d, ry - d, dirOf(key)));
  glow(g, dpr, k.rim, () => path(0));
  g.fillStyle = k.deep; path(1.6); g.fill();
  g.fillStyle = bodyOf(g, ry, k); path(3.4); g.fill();
  g.save(); path(3.4); g.clip(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(-rx, -ry * 0.86, rx * 2, ry * 0.2); g.restore();
  g.lineJoin = 'round'; g.lineWidth = Math.max(2, ry * 0.14);
  if (key === 'hold') { // 맞물린 두 조각
    g.strokeStyle = k.deep; g.beginPath(); g.moveTo(0, -ry * 0.8); g.lineTo(0, -ry * 0.3); g.bezierCurveTo(ry * 0.2, -ry * 0.62, ry * 0.78, -ry * 0.4, ry * 0.66, 0); g.bezierCurveTo(ry * 0.78, ry * 0.4, ry * 0.2, ry * 0.62, 0, ry * 0.3); g.lineTo(0, ry * 0.8); g.stroke();
  }
  if (key === 'tap') { g.fillStyle = k.rim; g.beginPath(); g.ellipse(0, -ry * 0.12, rx * 0.2, ry * 0.2, 0, 0, 7); g.fill(); }
  if (key === 'slide') wave(g, rx, ry, k.deep);
  if (key === 'left' || key === 'right') { const s = -dirOf(key); g.fillStyle = k.deep; g.beginPath(); g.ellipse(s * rx * 0.84, 0, ry * 0.3, ry * 0.36, 0, 0, 7); g.fill(); }
};

// ─── 퍼즐띵 얼굴 돌 ──────────────────────────────────────────────────────────────
const face: Paint = (g, key, rx, ry, k, dpr) => {
  const up = ry * 0.3, path = (d: number) => { if (key === 'tap') { g.beginPath(); g.ellipse(0, -up, (rx - d) * 0.92, ry * 1.32 - d, 0, 0, 7); } else { g.save(); g.translate(0, -up); outline(g, key, rx - d, ry * 1.26 - d); g.restore(); } };
  glow(g, dpr, k.rim, () => path(0));
  g.fillStyle = k.deep; path(1.4); g.fill();
  const c = g.createRadialGradient(-rx * 0.3, -ry * 1.1, 0, 0, -up, rx); c.addColorStop(0, k.hi); c.addColorStop(0.45, k.mid); c.addColorStop(1, k.low);
  g.fillStyle = c; path(3.2); g.fill();
  g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(-rx * 0.46, -ry * 1.02, rx * 0.17, ry * 0.13, -0.3, 0, 7); g.fill();
  const ink = key === 'tap' ? '#1a1622' : '#ffffff', eye = (x: number, tilt = 0.18) => { g.save(); g.translate(x, -up - ry * 0.12); g.rotate(tilt); g.beginPath(); g.roundRect(-rx * 0.065, -ry * 0.42, rx * 0.13, ry * 0.84, rx * 0.065); g.fill(); g.restore(); };
  g.fillStyle = ink; g.strokeStyle = ink; g.lineWidth = Math.max(2.2, ry * 0.2); g.lineCap = 'round'; g.lineJoin = 'round';
  if (key === 'tap') { eye(rx * -0.14, -0.2); eye(rx * 0.32, -0.2); }
  if (key === 'hold') { g.beginPath(); for (const x of [-0.34, 0.34]) { g.moveTo((x - 0.13) * rx, -up - ry * 0.1); g.quadraticCurveTo(x * rx, -up + ry * 0.42, (x + 0.13) * rx, -up - ry * 0.1); } g.stroke(); }
  if (key === 'slide') { g.strokeStyle = k.deep; g.fillStyle = k.deep; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * rx * 0.24, -up - ry * 0.42); g.lineTo(s * rx * 0.48, -up); g.lineTo(s * rx * 0.24, -up + ry * 0.42); } g.stroke(); g.lineWidth *= 0.8; g.beginPath(); g.moveTo(-rx * 0.1, -up + ry * 0.5); g.quadraticCurveTo(0, -up + ry * 0.82, rx * 0.1, -up + ry * 0.5); g.stroke(); }
  if (key === 'left' || key === 'right') { const s = -dirOf(key); for (const x of [0.4, 0.7]) eye(s * rx * x, -s * 0.24); }
  g.lineCap = 'butt';
};

// ─── 음반 ────────────────────────────────────────────────────────────────────────
const lp: Paint = (g, key, rx, ry, k, dpr) => {
  const disc = (y: number, a: number, b: number) => { g.beginPath(); g.ellipse(0, y, a, b, 0, 0, 7); }, label = key === 'tap' ? k.rim : k.deep;
  const grooves = (y: number, a: number, b: number) => { g.strokeStyle = key === 'tap' ? 'rgba(40,55,75,.34)' : 'rgba(255,255,255,.45)'; g.lineWidth = 1; for (const s of [0.86, 0.72, 0.58]) { disc(y, a * s, b * s); g.stroke(); } };
  const hub = (y: number, a: number, b: number) => { g.fillStyle = label; disc(y, a * 0.42, b * 0.42); g.fill(); g.fillStyle = '#ffffff'; disc(y, a * 0.09, b * 0.12); g.fill(); };
  if (key === 'tap') {
    const a = rx * 0.97, b = ry * 1.14;
    glow(g, dpr, k.rim, () => disc(0, a, b)); g.fillStyle = bodyOf(g, ry, k); disc(-1, a - 3, b - 3); g.fill(); grooves(-1, a - 3, b - 3); hub(-1, a, b);
  } else if (key === 'hold') { // 두 장을 겹쳤어요
    const a = rx * 0.92, b = ry * 0.74, d = ry * 0.46;
    glow(g, dpr, k.rim, () => { g.beginPath(); g.moveTo(-a, -d); g.ellipse(0, -d, a, b, 0, Math.PI, Math.PI * 2); g.lineTo(a, d); g.ellipse(0, d, a, b, 0, 0, Math.PI); g.closePath(); });
    for (const y of [d, 0.02 * ry, -d]) { g.fillStyle = k.deep; disc(y + 1.5, a - 2, b - 2); g.fill(); g.fillStyle = bodyOf(g, ry, k); disc(y, a - 3, b - 3); g.fill(); }
    grooves(-d, a - 3, b - 3); hub(-d, a, b);
  } else { // 흐름돌: 양쪽으로 열린 재킷 · 튕김돌: 날아가는 재킷
    glow(g, dpr, k.rim, () => outline(g, key, rx, ry * 1.06)); g.fillStyle = bodyOf(g, ry, k); outline(g, key, rx - 3.5, ry * 1.06 - 3); g.fill();
    const x = key === 'slide' ? 0 : -dirOf(key) * rx * 0.62, a = key === 'slide' ? rx * 0.42 : rx * 0.27, b = ry * 0.74;
    g.save(); g.translate(x, 0); g.fillStyle = k.deep; disc(0, a, b); g.fill(); g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1; for (const s of [0.8, 0.6]) { disc(0, a * s, b * s); g.stroke(); } g.fillStyle = k.hi; disc(0, a * 0.4, b * 0.4); g.fill(); g.restore();
    if (key === 'slide') { g.strokeStyle = k.deep; g.lineWidth = Math.max(2, ry * 0.2); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); for (const s of [-1, 1]) { g.moveTo(s * rx * 0.58, -ry * 0.34); g.lineTo(s * rx * 0.76, 0); g.lineTo(s * rx * 0.58, ry * 0.34); } g.stroke(); g.lineCap = 'butt'; }
  }
};

// ─── 보석 ────────────────────────────────────────────────────────────────────────
/** 바깥 꼭짓점들과 가운데 면(안쪽으로 줄인 같은 꼴) 사이를 깎은 면으로 채워요. */
function facets(g: G, pts: readonly (readonly [number, number])[], k: Ink, inner = 0.56, calm = false) {
  const mix = [k.hi, k.mid, k.low, k.mid, calm ? k.mid : '#ffffff', k.low], n = pts.length;
  const cut = (i: number) => { const p = pts[i % n]; return [p[0] * inner, p[1] * inner] as const; };
  for (let i = 0; i < n; i += 1) { const a = pts[i], b = pts[(i + 1) % n], c = cut(i + 1), d = cut(i); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath(); g.fillStyle = (a[1] + b[1]) / 2 < 0 ? mix[i % 2 ? 4 : 0] : mix[i % 2 ? 2 : 3]; g.fill(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 0.8; g.stroke(); }
  g.beginPath(); for (let i = 0; i < n; i += 1) { const c = cut(i); if (i) g.lineTo(c[0], c[1]); else g.moveTo(c[0], c[1]); } g.closePath(); g.fillStyle = calm ? k.low : k.mid; g.fill(); g.strokeStyle = `rgba(255,255,255,${calm ? 0.4 : 0.9})`; g.lineWidth = 1.2; g.stroke();
}
const poly = (g: G, pts: readonly (readonly [number, number])[], s = 1) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x * s, y * s) : g.moveTo(x * s, y * s))); g.closePath(); };
const gem: Paint = (g, key, rx, ry, k, dpr) => {
  const h = ry * 1.12, d = dirOf(key);
  const pts: [number, number][] = key === 'tap' ? Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2 + Math.PI / 12; return [Math.cos(a) * rx * 0.96, Math.sin(a) * h]; })
    : key === 'hold' ? [[-0.74, -1], [0.74, -1], [0.95, -0.52], [0.95, 0.52], [0.74, 1], [-0.74, 1], [-0.95, 0.52], [-0.95, -0.52]].map(([x, y]) => [x * rx, y * ry])
      : key === 'slide' ? [[-1.06, 0], [-0.5, -0.86], [0, -1.06], [0.5, -0.86], [1.06, 0], [0.5, 0.86], [0, 1.06], [-0.5, 0.86]].map(([x, y]) => [x * rx, y * ry])
        : [[1.08, 0], [0.34, -0.96], [-0.62, -1], [-0.98, -0.4], [-0.98, 0.4], [-0.62, 1], [0.34, 0.96]].map(([x, y]) => [x * rx * d, y * ry]);
  glow(g, dpr, k.rim, () => poly(g, pts));
  g.save(); g.scale(0.93, 0.88); facets(g, pts, k, key === 'hold' ? 0.62 : 0.56, key === 'left' || key === 'right'); g.restore();
  if (key === 'tap') { g.fillStyle = k.rim; g.globalAlpha = 0.85; poly(g, pts, 0.3); g.fill(); g.globalAlpha = 1; }
  if (key === 'hold') { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1; poly(g, pts, 0.32); g.stroke(); }
  if (key === 'slide') wave(g, rx, ry, k.deep);
  if (key !== 'left' && key !== 'right') { g.fillStyle = '#ffffff'; g.beginPath(); star(g, -rx * 0.6, -ry * 0.62, ry * 0.36); g.fill(); }
};

// ─── 왕관 돌 (돌 5개 S) ──────────────────────────────────────────────────────────
const goldOf = (g: G, y0: number, y1: number) => fade(g, y0, y1, [[0, '#fffbe0'], [0.45, '#ffd45e'], [1, '#b87408']]);
const royal: Paint = (g, key, rx, ry, k, dpr) => {
  const path = (d: number) => outline(g, key, rx - d, ry * 1.06 - d);
  // 금빛 날개나 깃이 윤곽을 크게 해요
  if (key === 'slide') for (const s of [-1, 1]) for (let i = 0; i < 3; i += 1) { g.fillStyle = goldOf(g, -ry * 1.3, ry * 0.4); g.strokeStyle = '#6b3a00'; g.lineWidth = 1; g.beginPath(); g.moveTo(s * rx * (0.5 - i * 0.12), -ry * 0.8); g.quadraticCurveTo(s * rx * (0.74 - i * 0.12), -ry * (1.75 - i * 0.12), s * rx * (1.02 - i * 0.2), -ry * (1.7 - i * 0.02)); g.quadraticCurveTo(s * rx * (0.98 - i * 0.16), -ry * 1.1, s * rx * (0.72 - i * 0.12), -ry * 0.74); g.closePath(); g.fill(); g.stroke(); }
  glow(g, dpr, key === 'tap' ? '#ffcf4a' : k.rim, () => path(0));
  g.fillStyle = goldOf(g, -ry, ry); path(0.6); g.fill();
  g.fillStyle = k.deep; path(3); g.fill();
  g.fillStyle = bodyOf(g, ry, k); path(4.4); g.fill();
  g.save(); path(4.4); g.clip(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(0, -ry * 0.86, rx * 0.8, ry * 0.42, 0, 0, 7); g.fill(); g.restore();
  const jewel = (x: number, y: number, r: number, c: string) => { g.fillStyle = goldOf(g, y - r, y + r); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(x, y, r * 0.68, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - r * 0.22, y - r * 0.24, r * 0.2, 0, 7); g.fill(); };
  if (key === 'tap') {
    g.fillStyle = k.rim === '#ffb01f' ? '#ffb01f' : '#e0202f'; lens(g, rx * 0.36, ry * 0.17); g.fill();
    // 왕관
    const w = rx * 0.42, y = -ry * 0.72, t = ry * 1.02; g.fillStyle = goldOf(g, y - t, y); g.strokeStyle = '#6b3a00'; g.lineWidth = 1.3; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-w, y); g.lineTo(-w * 1.16, y - t * 0.8); g.lineTo(-w * 0.5, y - t * 0.38); g.lineTo(0, y - t); g.lineTo(w * 0.5, y - t * 0.38); g.lineTo(w * 1.16, y - t * 0.8); g.lineTo(w, y); g.quadraticCurveTo(0, y - ry * 0.2, -w, y); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#e0202f'; for (const [x, yy] of [[-w * 1.16, y - t * 0.8], [0, y - t], [w * 1.16, y - t * 0.8]]) { g.beginPath(); g.arc(x, yy, ry * 0.13, 0, 7); g.fill(); }
  }
  if (key === 'hold') { for (const s of [-1, 1]) { g.fillStyle = goldOf(g, -ry, ry); g.beginPath(); g.roundRect(s * rx * 0.72 - rx * 0.11, -ry * 0.94, rx * 0.22, ry * 1.88, 2); g.fill(); } for (const x of [-0.36, 0, 0.36]) jewel(x * rx, 0, ry * (x ? 0.28 : 0.42), x ? '#ffffff' : k.low); }
  if (key === 'slide') { wave(g, rx, ry, k.deep); }
  if (key === 'left' || key === 'right') { const s = dirOf(key); g.fillStyle = goldOf(g, -ry, ry); g.beginPath(); g.moveTo(s * rx * 1.08, 0); g.lineTo(s * rx * 0.62, -ry * 0.72); g.lineTo(s * rx * 0.74, 0); g.lineTo(s * rx * 0.62, ry * 0.72); g.closePath(); g.fill(); jewel(-s * rx * 0.72, 0, ry * 0.42, k.low); }
};

export const NOTES = { stone: { paint: stone }, puzzle: { paint: puzzle, tall: 1.5 }, face: { paint: face, tall: 1.6, skip: 1 }, lp: { paint: lp, tall: 1.25, skip: 1 }, gem: { paint: gem, tall: 1.2 }, royal: { paint: royal, tall: 1.85, skip: 1 } } satisfies Record<string, NoteDesign>;
export type NoteId = keyof typeof NOTES;
export const isNoteId = (v: string): v is NoteId => Object.hasOwn(NOTES, v);

const PAD = 18;
/** 미리 그려 둔 노트 한 장. 가운데가 노트의 자리예요. */
export function noteSheet(id: NoteId, key: NoteKey, laneW: number, dpr: number, neon: string, fever: boolean) {
  const d: NoteDesign = NOTES[id], k = inkOf(key, neon, fever), rx = laneW * 0.47, ry = laneW * 0.21;
  return sheet(`note:${id}:${key}:${k.rim}`, rx * 2.12 + PAD * 2, ry * 2 * (d.tall ?? 1) + PAD * 2, dpr, (g) => { g.translate(rx * 1.06 + PAD, ry * (d.tall ?? 1) + PAD); g.lineJoin = 'round'; d.paint(g, key, rx, ry, k, dpr); });
}
/** 튕김돌의 화살표: 돌 위에 하얗게 얹혀요. 박마다 움직여서 따로 그려요. */
export function arrows(g: G, id: NoteId, x: number, y: number, k: number, laneW: number, dir: number, beat: number) {
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#ffffff'; const base = g.globalAlpha;
  for (let i = (NOTES[id] as NoteDesign).skip ?? 0; i < 3; i += 1) {
    const a = laneW * k * (-0.2 + i * 0.24 + beat * 0.05) * dir, up = laneW * k * 0.115, out = laneW * k * 0.11 * dir;
    g.globalAlpha = base * (i === 2 ? 0.75 : 1); g.lineWidth = Math.max(2, laneW * 0.06 * k); g.beginPath(); g.moveTo(x + a, y - up); g.lineTo(x + a + out, y); g.lineTo(x + a, y + up); g.stroke();
  }
  g.globalAlpha = base; g.lineCap = 'butt';
}
