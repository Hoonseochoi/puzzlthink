// 무대 스킨: 뒤 그림, 레일의 색, 피버의 색과 터지는 모양이에요. 그 음반의 앨범아트가 맨 뒤에 연하게 깔리고(StagePlay), 뒤 그림은 비치게 그려서 앨범아트를 덮지 않아요.
// 지켜야 하는 것 (오너 12/28): 화려한 것은 레일 바깥에만. 노트가 내려오는 안쪽은 어둡게 두고, 피버에서는 더 어둡게 둬요. 안쪽 무늬는 겨우 보일 만큼만.
import type { Song } from '@/lib/stage/songs';
import { coverUrl } from '@/lib/stage/songs';
import { songOfSkin } from '@/lib/stage/rewards';
import { type Field, type Tint, TOP, fade, light, rnd, sheet, star, widthAt } from './stageSheet';

type G = CanvasRenderingContext2D;
export type SkinMoment = { t: number; /** 박을 센 수 (소수) */ beats: number; pulse: number; fever: boolean };
/** 폭죽 한 알의 모양. line 은 선으로 뻗는 기본 폭죽 */
export type Spark = 'line' | 'star' | 'shard' | 'stone' | 'note';
export type Skin = {
  /** 없으면 치는 곡의 음반 색 */
  tint?: Tint;
  /** 피버의 레일과 칸 · 양쪽 테두리 */
  party: string; edge?: readonly string[];
  spark: readonly string[]; shape: Spark;
  /** 레일 안쪽 바탕 (r,g,b): 어두운 색만 */
  floor?: string;
  /** 레일과 한 장으로 합쳐서 미리 그려요 */
  back?: (g: G, f: Field, fever: boolean) => void;
  /** 레일 안쪽의 옅은 무늬. 레일 모양으로 잘려 있어요. 가로줄은 박자 줄과 헷갈려서 안 써요 */
  inlay?: (g: G, f: Field) => void;
  /** 레일 바깥에만, 매 프레임. back 이 있는 스킨만 */
  move?: (g: G, f: Field, dpr: number, m: SkinMoment) => void;
  /** 레일 위에, 매 프레임: 양쪽 테두리에만 */
  trim?: (g: G, f: Field, dpr: number, m: SkinMoment) => void;
};
const PARTY = '#8f5bff', SPARK = ['#ffd45e', '#ff7ab8', '#7df0ff', '#b79bff', '#9dffb0'];
/** 레일의 왼쪽 끝과 오른쪽 끝. */
const edgeX = (f: Field, y: number, s: number) => f.w / 2 + s * f.laneW * 2 * widthAt(f, y);

const album: Skin = { party: PARTY, spark: SPARK, shape: 'line' };

/** 별 헤는 바둑판: 밤하늘의 별자리를 바둑돌로 이었어요. */
const SKY: readonly (readonly [number, number])[] = [[0.05, 0.2], [0.17, 0.12], [0.11, 0.34], [0.24, 0.26], [0.04, 0.5], [0.15, 0.6]];
const starry: Skin = {
  tint: { line: '#ffdc93', neon: '#7db4ff' }, party: '#3d63e0', edge: ['#ffe6a8', '#8fc0ff', '#ffffff'], spark: ['#ffe6a8', '#ffffff', '#9cc8ff', '#ffd45e', '#c8d8ff'], shape: 'star', floor: '5,9,28',
  back: (g, f) => {
    g.fillStyle = fade(g, 0, f.h, [[0, 'rgba(8,16,58,.72)'], [0.6, 'rgba(18,32,92,.55)'], [1, 'rgba(10,14,44,.8)']]); g.fillRect(0, 0, f.w, f.h);
    g.fillStyle = '#ffffff'; for (let i = 0; i < 90; i += 1) { const r = 0.4 + rnd(i) * 1.1; g.globalAlpha = 0.25 + rnd(i + 200) * 0.6; g.beginPath(); g.arc(rnd(i + 50) * f.w, rnd(i + 90) * f.h * 0.8, r, 0, 7); g.fill(); }
    g.globalAlpha = 1; const wide = Math.max(1, f.w / 700);
    for (const s of [-1, 1]) {
      const at = ([x, y]: readonly [number, number]) => [s < 0 ? x * f.w / wide + (wide - 1) * f.w * 0.06 : f.w - x * f.w / wide - (wide - 1) * f.w * 0.06, y * f.h] as const, pts = SKY.map((p) => at([p[0], s < 0 ? p[1] : 0.74 - p[1] * 0.98]));
      g.strokeStyle = 'rgba(255,226,160,.6)'; g.lineWidth = 1.2; g.beginPath(); for (const [a, b] of [[0, 1], [1, 3], [3, 2], [2, 0], [2, 4], [4, 5]]) { g.moveTo(pts[a][0], pts[a][1]); g.lineTo(pts[b][0], pts[b][1]); } g.stroke();
      pts.forEach(([x, y], i) => { const r = 6.5 + rnd(i + s) * 3.5, white = (i + (s > 0 ? 1 : 0)) % 2 === 0, c = g.createRadialGradient(x - r * 0.35, y - r * 0.4, 0, x, y, r); c.addColorStop(0, white ? '#ffffff' : '#7c86b0'); c.addColorStop(1, white ? '#b9c6e6' : '#05070f'); g.shadowColor = white ? '#cfe2ff' : '#ffdc93'; g.shadowBlur = 14; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.shadowBlur = 0; if (!white) { g.strokeStyle = 'rgba(255,226,160,.8)'; g.lineWidth = 1; g.stroke(); } });
    }
  },
  inlay: (g, f) => { g.fillStyle = 'rgba(255,220,147,.34)'; for (const y of [0.3, 0.52, 0.7]) for (const i of [-1, 1]) { const k = widthAt(f, f.h * y); g.beginPath(); g.ellipse(f.w / 2 + i * f.laneW * k, f.h * y, 3.4 * k, 2 * k, 0, 0, 7); g.fill(); } },
  move: (g, f, dpr, m) => { // 별똥별 하나가 두 마디에 한 번
    const u = ((m.beats / 8) % 1 + 1) % 1 * 5; if (u > 1) return; const s = Math.floor(m.beats / 8) % 2 ? 1 : -1, x = f.w / 2 + s * f.w * (0.2 + u * 0.32), y = f.h * (0.02 + u * 0.3); g.globalAlpha = Math.sin(u * Math.PI); const c = g.createLinearGradient(x, y, x - s * 90, y - 70); c.addColorStop(0, '#ffffff'); c.addColorStop(1, 'rgba(160,200,255,0)'); g.strokeStyle = c; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x - s * 90, y - 70); g.stroke(); g.globalAlpha = 1;
  },
};

/** 네온 시티: 줄무늬 해와 도시. */
const city: Skin = {
  tint: { line: '#ff6ad5', neon: '#22dcff' }, party: '#c2259c', edge: ['#ff6ad5', '#ffb03f', '#22dcff'], spark: ['#ff6ad5', '#22dcff', '#ffb03f', '#ffffff', '#a06bff'], shape: 'line', floor: '10,4,26',
  back: (g, f, fever) => {
    g.fillStyle = fade(g, 0, f.h, [[0, 'rgba(26,6,66,.75)'], [0.42, 'rgba(150,20,120,.5)'], [0.56, 'rgba(40,6,60,.8)'], [1, 'rgba(12,4,34,.88)']]); g.fillRect(0, 0, f.w, f.h);
    const r = Math.min(f.w * 0.42, 210), cy = f.h * 0.27; g.save(); g.shadowColor = '#ff3fae'; g.shadowBlur = 40; g.fillStyle = fade(g, cy - r, cy + r, [[0, '#ffe45e'], [0.5, '#ff7a59'], [1, '#ff2fa0']]); g.globalAlpha = fever ? 0.95 : 0.8; g.beginPath(); g.arc(f.w / 2, cy, r, 0, 7); g.fill(); g.restore();
    g.save(); g.beginPath(); g.arc(f.w / 2, cy, r + 1, 0, 7); g.clip(); g.fillStyle = 'rgba(56,8,74,.95)'; for (let i = 0; i < 6; i += 1) g.fillRect(f.w / 2 - r - 2, cy + r * (0.02 + i * 0.17), r * 2 + 4, 2 + i * 1.8); g.restore();
    const base = f.h * 0.6; for (const s of [-1, 1]) { let x = s < 0 ? 0 : f.w; for (let i = 0; Math.abs(x - (s < 0 ? 0 : f.w)) < f.w / 2 - 20 && i < 30; i += 1) { const bw = 20 + rnd(i * 3 + s) * 26, bh = f.h * (0.1 + rnd(i * 5 + s * 2) * 0.22), x0 = s < 0 ? x : x - bw; g.fillStyle = '#12062e'; g.fillRect(x0, base - bh, bw, bh + f.h * 0.4); g.strokeStyle = 'rgba(34,220,255,.65)'; g.lineWidth = 1; g.strokeRect(x0 + 0.5, base - bh, bw - 1, bh + f.h); for (let k = 0; k < 14; k += 1) if (rnd(i * 31 + k + s) > 0.45) { g.fillStyle = rnd(k + i) > 0.5 ? '#ffd45e' : '#ff6ad5'; g.globalAlpha = 0.8; g.fillRect(x0 + 5 + (k % 2) * (bw - 14), base - bh + 7 + Math.floor(k / 2) * 13, 4, 5); g.globalAlpha = 1; } x += s < 0 ? bw : -bw; } }
    g.fillStyle = fade(g, base, f.h, [[0, 'rgba(18,6,46,0)'], [0.3, 'rgba(18,6,46,.9)']]); g.fillRect(0, base, f.w, f.h - base);
  },
};

/** 오로라: 빛의 커튼이 천천히 흔들려요. */
/** 한쪽의 빛 커튼: 초록 앞, 보라 뒤. 쓰는 크기 그대로 한 장으로 만들어서 자리만 옮겨 찍어요 (늘리거나 기울이면 매 프레임 느려요). */
const curtain = (f: Field, s: number, dpr: number) => { const wide = Math.round(f.w * 0.4), tall = Math.round(f.h * 0.6); return sheet(`aurora:${s}`, wide, tall, dpr, (g) => { g.globalCompositeOperation = 'lighter'; for (const [color, dy, seed] of [['#a35bff', 0.16, 9], ['#3cffb0', 0, 0]] as const) for (let i = 0; i < 24; i += 1) { const bw = wide / 24, y1 = tall * (1 - dy), h = y1 * (0.6 + rnd(i + seed + s) * 0.4), c = g.createLinearGradient(0, y1 - h, 0, y1); c.addColorStop(0, `${color}00`); c.addColorStop(0.7, `${color}99`); c.addColorStop(1, `${color}00`); g.globalAlpha = Math.sin((i / 23) * Math.PI) ** 0.9 * (0.45 + rnd(i + 40 + seed) * 0.55); g.fillStyle = c; g.fillRect(i * bw, y1 - h, bw * 1.2, h); } }); };
const aurora: Skin = {
  tint: { line: '#bfe9ff', neon: '#63d3ff' }, party: '#1c8a9c', edge: ['#5dffc0', '#63d3ff', '#c08bff'], spark: ['#5dffc0', '#63d3ff', '#c08bff', '#ffffff', '#a8ffe0'], shape: 'star', floor: '3,12,24',
  back: (g, f) => {
    g.fillStyle = fade(g, 0, f.h, [[0, 'rgba(3,18,44,.8)'], [0.55, 'rgba(6,46,66,.62)'], [1, 'rgba(2,12,26,.86)']]); g.fillRect(0, 0, f.w, f.h);
    g.fillStyle = '#ffffff'; for (let i = 0; i < 60; i += 1) { g.globalAlpha = 0.2 + rnd(i + 7) * 0.6; g.fillRect(rnd(i + 3) * f.w, rnd(i + 21) * f.h * 0.5, 1.4, 1.4); } g.globalAlpha = 1;
    for (const [y, h, c] of [[0.6, 0.12, '#0b3044'], [0.68, 0.09, '#061d2d']] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(0, f.h); for (let i = 0; i <= 10; i += 1) g.lineTo((i / 10) * f.w, f.h * (y - (i % 2 ? h : 0) * (0.5 + rnd(i + y * 10) * 0.7))); g.lineTo(f.w, f.h); g.closePath(); g.fill(); }
  },
  move: (g, f, dpr, m) => {
    g.globalCompositeOperation = 'lighter';
    for (const s of [-1, 1]) { const im = curtain(f, s, dpr), wide = im.width / dpr, x = f.w / 2 + s * f.w * 0.35 + Math.sin(m.t * 0.7 + s) * f.w * 0.05 - wide / 2; g.globalAlpha = 0.75 + 0.25 * m.pulse; g.drawImage(im, Math.round(x * dpr) / dpr, 0, wide, im.height / dpr); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  },
};

/** 유리 궁전 (돌 5개 A): 천장에서 내려온 수정 샹들리에. 깎은 면마다 무지갯빛이 돌아요. */
function crystals(g: G, f: Field) {
  const gap = Math.max(110, f.w / 2 - f.laneW * 2 * TOP + 30), n = Math.max(5, Math.round(gap / 27));
  for (const s of [-1, 1]) for (let i = n - 1; i >= 0; i -= 1) {
    const u = (i + 0.5) / n, x = f.w / 2 + s * (f.w / 2 - u * gap), wide = (gap / n) * 0.5, len = f.h * (0.08 + 0.3 * (1 - u) ** 1.1 + rnd(i * 3 + 1) * 0.17), y = -4, tip = y + len, w = wide * (0.8 + rnd(i + 5) * 0.5);
    const c = fade(g, y, tip, [[0, 'rgba(60,110,210,.12)'], [0.6, 'rgba(140,205,255,.42)'], [1, 'rgba(255,255,255,.95)']]);
    g.fillStyle = c; g.beginPath(); g.moveTo(x - w, y); g.lineTo(x + w, y); g.lineTo(x + w, tip - w * 2.2); g.lineTo(x, tip); g.lineTo(x - w, tip - w * 2.2); g.closePath(); g.fill();
    g.fillStyle = fade(g, y, tip, [[0, 'rgba(160,146,255,.1)'], [1, ['rgba(255,150,226,.6)', 'rgba(120,255,232,.5)', 'rgba(160,146,255,.65)'][i % 3]]]); g.beginPath(); g.moveTo(x + w * 0.24, y); g.lineTo(x + w, y); g.lineTo(x + w, tip - w * 2.2); g.lineTo(x, tip); g.lineTo(x + w * 0.24, tip - w * 2.8); g.closePath(); g.fill();
    g.fillStyle = fade(g, y, tip, [[0, 'rgba(255,255,255,.06)'], [1, 'rgba(255,255,255,.7)']]); g.fillRect(x - w * 0.72, y, w * 0.26, len - w * 3);
    g.strokeStyle = fade(g, y, tip, [[0, 'rgba(255,255,255,.12)'], [1, 'rgba(255,255,255,.9)']]); g.lineWidth = 1; g.beginPath(); g.moveTo(x - w, y); g.lineTo(x - w, tip - w * 2.2); g.lineTo(x, tip); g.lineTo(x + w, tip - w * 2.2); g.lineTo(x + w, y); g.stroke();
    g.globalCompositeOperation = 'lighter'; g.drawImage(light('#bfeaff'), x - 13, tip - 14, 26, 26); g.globalCompositeOperation = 'source-over';
  }
}
const crystal: Skin = {
  tint: { line: '#e9fbff', neon: '#8fe2ff' }, party: '#3f74ff', edge: ['#ffffff', '#ff9ce6', '#8ff5ff', '#a99cff'], spark: ['#ffffff', '#a6ecff', '#ffb0ea', '#b8b0ff', '#a8ffe8'], shape: 'shard', floor: '5,12,30',
  back: (g, f) => {
    g.fillStyle = fade(g, 0, f.h, [[0, 'rgba(24,60,150,.6)'], [0.45, 'rgba(30,70,160,.55)'], [1, 'rgba(6,16,52,.85)']]); g.fillRect(0, 0, f.w, f.h);
    g.globalAlpha = 0.22; g.fillStyle = '#ffffff'; for (const a of [-0.5, -0.24, 0.02, 0.28, 0.52]) { g.beginPath(); g.moveTo(f.w / 2, -30); g.lineTo(f.w / 2 + Math.sin(a) * f.h * 1.1 - 18, f.h * 0.8); g.lineTo(f.w / 2 + Math.sin(a) * f.h * 1.1 + 34, f.h * 0.8); g.closePath(); g.fill(); } g.globalAlpha = 1;
    crystals(g, f);
  },
  inlay: (g, f) => { const c = g.createLinearGradient(0, 0, 0, f.line); c.addColorStop(0, 'rgba(190,236,255,.0)'); c.addColorStop(1, 'rgba(190,236,255,.13)'); g.fillStyle = c; for (const i of [-1.5, 0.5]) { g.beginPath(); g.moveTo(f.w / 2 + i * f.laneW * TOP, 0); g.lineTo(f.w / 2 + (i + 0.3) * f.laneW * TOP, 0); g.lineTo(f.w / 2 + (i + 1) * f.laneW, f.line); g.lineTo(f.w / 2 + (i + 0.2) * f.laneW, f.line); g.closePath(); g.fill(); } },
  trim: (g, f, dpr, m) => { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i += 1) { const u = ((m.beats * 0.25 + i / 6) % 1 + 1) % 1, y = u * f.h, s = i % 2 ? 1 : -1, z = (10 + 16 * Math.sin(u * Math.PI)) * widthAt(f, y); g.globalAlpha = Math.sin(u * Math.PI) * 0.9; const im = glint('#dff8ff'); g.drawImage(im, edgeX(f, y, s) - z / 2, y - z / 2, z, z); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; },
};
const glint = (color: string) => sheet(`glint:${color}`, 48, 48, 2, (g) => { g.drawImage(light(color), 6, 6, 36, 36); g.fillStyle = '#ffffff'; g.beginPath(); star(g, 24, 24, 23, 0.11); g.fill(); });

/** 옆 벽을 비추는 조명 한 줄기. 쓰는 크기 그대로 그려 둬요. */
const beam = (f: Field, s: number, dpr: number) => { const wide = Math.round(f.w * 0.3), len = Math.round(f.h * 0.66); return sheet(`beam:${s}`, wide, len, dpr, (g) => { if (s > 0) { g.translate(wide, 0); g.scale(-1, 1); } g.fillStyle = fade(g, 0, len, [[0, 'rgba(255,240,190,.8)'], [1, 'rgba(255,220,140,0)']]); for (let i = 0; i < 7; i += 1) { const r = 6 + i * 6; g.globalAlpha = 0.2; g.beginPath(); g.moveTo(wide * 0.86 - 2 - i * 0.6, 0); g.lineTo(wide * 0.86 + 2 + i * 0.6, 0); g.lineTo(wide * 0.34 + r, len); g.lineTo(wide * 0.34 - r, len); g.closePath(); g.fill(); } }); };
/** 왕의 무대 (돌 5개 S): 붉은 막, 금 장식, 조명. 피버에는 금빛 바둑돌이 쏟아져요. */
const goldFill = (g: G, y0: number, y1: number) => fade(g, y0, y1, [[0, '#fff6c8'], [0.4, '#ffd45e'], [1, '#9a5a04']]);
const royal: Skin = {
  tint: { line: '#fff0b0', neon: '#ffc94a' }, party: '#b3123c', edge: ['#fff6c8', '#ffc93c', '#ff7a2a', '#ffe9a0'], spark: ['#ffd45e', '#ffffff', '#ff5a6e', '#ffb01f', '#fff3b0'], shape: 'stone', floor: '18,4,10',
  back: (g, f, fever) => {
    g.fillStyle = fade(g, 0, f.h, [[0, 'rgba(70,4,22,.62)'], [0.5, 'rgba(60,4,20,.5)'], [1, 'rgba(22,2,8,.9)']]); g.fillRect(0, 0, f.w, f.h);
    // 양쪽 막: 주름이 잡힌 벨벳
    const wide = Math.max(f.w * 0.3, f.w / 2 - f.laneW * 2 * 0.9), folds = Math.max(6, Math.round(wide / 20));
    for (const s of [-1, 1]) { for (let i = 0; i < folds; i += 1) { const a = i / folds, b = (i + 1) / folds, x = (u: number, y: number) => f.w / 2 + s * (f.w / 2 + 4 - u * wide * (1 - 0.5 * Math.sin(Math.min(1, y / (f.h * 0.66)) * Math.PI * 0.5))), c = g.createLinearGradient(x(a, 0), 0, x(b, 0), 0); c.addColorStop(0, '#3a0212'); c.addColorStop(0.5, fever ? '#d81f4c' : '#b3123c'); c.addColorStop(1, '#4a0416'); g.fillStyle = c; g.globalAlpha = 0.94; g.beginPath(); g.moveTo(x(a, 0), 0); for (let y = 0; y <= 1; y += 0.1) g.lineTo(x(a, y * f.h * 0.8), y * f.h * 0.8); for (let y = 1; y >= 0; y -= 0.1) g.lineTo(x(b, y * f.h * 0.8), y * f.h * 0.8); g.closePath(); g.fill(); } g.globalAlpha = 1; g.strokeStyle = goldFill(g, 0, f.h * 0.8); g.lineWidth = 4; g.beginPath(); for (let y = 0; y <= 1.001; y += 0.05) { const px = f.w / 2 + s * (f.w / 2 + 4 - wide * (1 - 0.5 * Math.sin(Math.min(1, (y * 0.8) / 0.66) * Math.PI * 0.5))); if (y) g.lineTo(px, y * f.h * 0.8); else g.moveTo(px, 0); } g.stroke(); }
    // 위쪽 드리운 막과 술
    const n = Math.max(4, Math.round(f.w / 95)), w = f.w / n, d = f.h * 0.075; for (let i = 0; i < n; i += 1) { g.beginPath(); g.moveTo(i * w, -2); g.quadraticCurveTo((i + 0.5) * w, d * 2.1, (i + 1) * w, -2); g.closePath(); g.fillStyle = fade(g, 0, d, [[0, '#5a0620'], [1, '#c81a44']]); g.fill(); g.strokeStyle = goldFill(g, 0, d); g.lineWidth = 3.4; g.stroke(); }
    g.fillStyle = fade(g, f.h * 0.62, f.h, [[0, 'rgba(22,2,8,0)'], [0.4, 'rgba(22,2,8,.85)']]); g.fillRect(0, f.h * 0.62, f.w, f.h * 0.38);
  },
  inlay: (g, f) => { g.strokeStyle = fade(g, 0, f.line, [[0, 'rgba(255,212,94,0)'], [1, 'rgba(255,212,94,.42)']]); g.lineWidth = 1.4; g.beginPath(); for (const i of [-1.92, 1.92]) { g.moveTo(f.w / 2 + i * f.laneW * TOP, 0); g.lineTo(f.w / 2 + i * f.laneW * widthAt(f, f.h), f.h); } g.stroke(); },
  move: (g, f, dpr, m) => { // 위에서 내려오는 조명: 두 박마다 왼쪽과 오른쪽이 번갈아 밝아져요
    g.globalCompositeOperation = 'lighter'; const swing = Math.sin((m.beats * Math.PI) / 2);
    for (const s of [-1, 1]) { const im = beam(f, s, dpr), wide = im.width / dpr; g.globalAlpha = (m.fever ? 0.6 : 0.42) + 0.3 * s * swing; g.drawImage(im, s < 0 ? 0 : Math.round((f.w - wide) * dpr) / dpr, 0, wide, im.height / dpr); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  },
  trim: (g, f, dpr, m) => {
    g.globalCompositeOperation = 'lighter'; const im = glint('#ffe08a'); for (let i = 0; i < 8; i += 1) { const u = 1 - ((m.beats * 0.25 + i / 8) % 1 + 1) % 1, y = u * f.h, s = i % 2 ? 1 : -1, z = (14 + 20 * Math.sin(u * Math.PI)) * widthAt(f, y); g.globalAlpha = Math.sin(u * Math.PI); g.drawImage(im, edgeX(f, y, s) - z / 2, y - z / 2, z, z); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  },
};

// ─── 음반 스킨: 음반마다 저절로 하나씩. 그 음반의 색과, 자켓을 붙인 커다란 음반이 돌아가요 ─────────────────────
const covers = new Map<string, HTMLImageElement>();
function coverOf(song: Song) { let im = covers.get(song.id); if (!im) { im = new Image(); im.src = coverUrl(song, 'm'); covers.set(song.id, im); } return im.complete && im.naturalWidth ? im : null; }
/** 음반 스킨의 자켓이 다 받아지면. 다른 스킨은 바로 끝나요. */
export async function skinReady(id: string) { const song = songOfSkin(id); if (!song?.cover) return; coverOf(song); try { await covers.get(song.id)!.decode(); } catch { /* 못 받으면 음반 색으로 */ } }
const record = (song: Song, r: number, dpr: number) => {
  const art = song.cover ? coverOf(song) : null;
  return sheet(`record:${song.id}:${!!art}`, r * 2, r * 2, dpr, (g) => {
    g.translate(r, r); g.fillStyle = '#08080c'; g.beginPath(); g.arc(0, 0, r - 1, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 1; for (let q = 0.74; q < 0.99; q += 0.035) { g.beginPath(); g.arc(0, 0, r * q, 0, 7); g.stroke(); }
    for (const a of [0.6, 0.6 + Math.PI]) { g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r - 2, a, a + 0.42); g.closePath(); g.fill(); }
    g.save(); g.beginPath(); g.arc(0, 0, r * 0.7, 0, 7); g.clip(); if (art) g.drawImage(art, -r * 0.7, -r * 0.7, r * 1.4, r * 1.4); else { g.fillStyle = song.art.main; g.fillRect(-r, -r, r * 2, r * 2); } g.restore();
    g.strokeStyle = song.art.neon; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, r * 0.7, 0, 7); g.stroke(); g.fillStyle = '#08080c'; g.beginPath(); g.arc(0, 0, r * 0.045, 0, 7); g.fill();
  });
};
/** 음반이 도는 자리 */
const disc = (f: Field, s: number) => { const y = f.h * 0.21, gap = f.w / 2 - f.laneW * 2 * widthAt(f, y); return { x: f.w / 2 + s * (f.w / 2 - gap * 0.48), y, r: Math.round(Math.min(230, f.h * 0.24, Math.max(94, gap * 0.6))) }; };
const made = new Map<string, Skin>();
function albumOf(song: Song): Skin {
  const old = made.get(song.id); if (old) return old;
  const { line, neon, main, stage } = song.art, rgb = [1, 3, 5].map((i) => Math.round(parseInt(stage.slice(i, i + 2), 16) * 0.6)).join(',');
  const skin: Skin = {
    tint: { line, neon }, party: main, edge: [line, neon, '#ffffff'], spark: [line, neon, '#ffffff', '#ffd45e', line], shape: 'note', floor: rgb,
    back: (g, f) => { g.fillStyle = fade(g, 0, f.h, [[0, `${stage}b0`], [0.5, `${stage}80`], [1, `${stage}e0`]]); g.fillRect(0, 0, f.w, f.h); for (const s of [-1, 1]) { const { x, y, r } = disc(f, s), z = r * 1.6; g.globalAlpha = 0.8; g.drawImage(light(s < 0 ? line : neon), x - z, y - z, z * 2, z * 2); } g.globalAlpha = 1; },
    move: (g, f, dpr, m) => { // 양옆에 한 장씩. 가운데는 레일이 덮으니 옆 틈의 한가운데에 둬요
      for (const s of [-1, 1]) { const { x, y, r } = disc(f, s), z = r * (1 + m.pulse * 0.03); g.save(); g.translate(x, y); g.rotate(s * (m.t * Math.PI) / 6); g.drawImage(record(song, r, dpr), -z, -z, z * 2, z * 2); g.restore(); }
    },
  };
  made.set(song.id, skin); return skin;
}

export const SKINS: Readonly<Record<string, Skin>> = { album, starry, aurora, city, crystal, royal };
export function skinOf(id: string): Skin { if (Object.hasOwn(SKINS, id)) return SKINS[id]; const s = songOfSkin(id); return s ? albumOf(s) : album; }
export const isSkinId = (id: string) => Object.hasOwn(SKINS, id) || !!songOfSkin(id);

/** 폭죽에서 날아가는 알 하나 (선이 아닌 모양만). */
export const sparkSheet = (shape: Exclude<Spark, 'line'>, color: string) => sheet(`spark:${shape}:${color}`, 32, 32, 2, (g) => {
  g.translate(16, 16); g.shadowColor = color; g.shadowBlur = 8; g.fillStyle = color;
  if (shape === 'star') { g.beginPath(); star(g, 0, 0, 13, 0.24); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); star(g, 0, 0, 6, 0.24); g.fill(); }
  else if (shape === 'shard') { g.beginPath(); g.moveTo(0, -13); g.lineTo(6, -2); g.lineTo(2, 13); g.lineTo(-6, 1); g.closePath(); g.fill(); g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.moveTo(0, -13); g.lineTo(1, 0); g.lineTo(-6, 1); g.closePath(); g.fill(); }
  else if (shape === 'stone') { const c = g.createRadialGradient(-4, -4, 0, 0, 0, 11); c.addColorStop(0, '#ffffff'); c.addColorStop(0.4, color); c.addColorStop(1, '#7a4300'); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 11, 8.6, 0.4, 0, 7); g.fill(); }
  else { g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); g.shadowBlur = 0; g.fillStyle = '#0a0a10'; g.beginPath(); g.arc(0, 0, 8.4, 0, 7); g.fill(); g.fillStyle = color; g.beginPath(); g.arc(0, 0, 4, 0, 7); g.fill(); }
});
