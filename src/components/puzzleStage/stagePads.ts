// 노트패드 디자인: 판정선, 치는 자리, 그 아래 누르는 칸, 누를 때의 빛이에요. 칸의 크기와 받는 자리는 어느 디자인이든 똑같아요 (laneAt).
// 칸 안의 그림은 어둡게 둬요. 노트는 판정선에서 끝나지만, 칸이 밝으면 내려오는 노트에서 눈이 떠나요.
import { type Field, fade, lens, star, widthAt } from './stageSheet';

type G = CanvasRenderingContext2D;
/** neon 칸의 색 · line 판정선의 색 · hit 눌렀을 때 */
export type PadInk = { neon: string; line: string; hit: string; fever: boolean };
export type PadMoment = { pulse: number; beats: number; pressed: readonly number[] };
export type PadDesign = {
  /** 미리 그려 두는 칸 네 개 */
  cells: (g: G, f: Field, k: PadInk) => void;
  /** 판정선. 없으면 가운데가 하얗게 타는 네온 선 */
  bar?: (g: G, f: Field, k: PadInk, dpr: number) => void;
  /** 치는 자리 (줄마다, 가운데가 0,0). 없으면 렌즈 테두리 */
  spot?: (g: G, laneW: number, on: boolean) => void;
  /** 누른 칸 */
  press: (g: G, f: Field, lane: number, k: PadInk) => void;
  /** 매 프레임 움직이는 것 */
  live?: (g: G, f: Field, k: PadInk, m: PadMoment) => void;
};

const GAP = 3;
/** 칸 하나의 자리: 위는 판정선 바로 아래, 아래는 바닥까지. `in`만큼 안으로 줄여요. */
export function cell(g: G, f: Field, lane: number, inset = 0, top = 6, bottom = 0) {
  const cx = f.w / 2, y0 = f.line + top + inset, y1 = f.h - bottom - inset, a = widthAt(f, y0), b = widthAt(f, y1), i = lane - 2, d = GAP + inset;
  g.beginPath(); g.moveTo(cx + i * f.laneW * a + d, y0); g.lineTo(cx + (i + 1) * f.laneW * a - d, y0); g.lineTo(cx + (i + 1) * f.laneW * b - d, y1); g.lineTo(cx + i * f.laneW * b + d, y1); g.closePath();
}
const mid = (f: Field, lane: number, at: number) => { const y = f.line + 6 + (f.h - f.line - 6) * at; return { x: f.w / 2 + (lane - 1.5) * f.laneW * widthAt(f, y), y, k: widthAt(f, y) }; };
const each = (fn: (lane: number) => void) => { for (let i = 0; i < 4; i += 1) fn(i); };

/** 가운데가 하얗게 타고 양옆이 색으로 번지는 선. */
export function neonBar(g: G, f: Field, k: PadInk, dpr: number) {
  const cx = f.w / 2, half = f.laneW * 2, c = g.createLinearGradient(cx - half, 0, cx + half, 0); c.addColorStop(0, k.line); c.addColorStop(0.5, '#ffffff'); c.addColorStop(1, k.line);
  g.shadowColor = k.line; g.shadowBlur = 20 * dpr; g.fillStyle = c; for (let i = 0; i < 2; i += 1) g.fillRect(cx - half, f.line - 2, half * 2, 4); g.shadowBlur = 0;
}
/** 색을 입힌 선: 나무, 금처럼 재질이 있는 것. */
function solidBar(g: G, f: Field, colors: readonly [string, string, string], glow: string, dpr: number, thick = 6) {
  const cx = f.w / 2, half = f.laneW * 2; g.shadowColor = glow; g.shadowBlur = 14 * dpr; g.fillStyle = fade(g, f.line - thick / 2, f.line + thick / 2, [[0, colors[0]], [0.5, colors[1]], [1, colors[2]]]); g.fillRect(cx - half, f.line - thick / 2, half * 2, thick); g.shadowBlur = 0;
}

const glass: PadDesign = {
  cells: (g, f, k) => each((i) => { cell(g, f, i); g.fillStyle = fade(g, f.line, f.h, [[0, `${k.neon}${k.fever ? '6b' : '4d'}`], [1, `${k.neon}${k.fever ? '2b' : '14'}`]]); g.fill(); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1; g.stroke(); }),
  press: (g, f, i, k) => { cell(g, f, i); g.fillStyle = fade(g, f.line, f.h, [[0, `${k.hit}cc`], [1, `${k.neon}40`]]); g.fill(); },
};

/** 바둑판: 나무 칸에 줄과 화점. 누르면 돌이 놓여요. */
const goban: PadDesign = {
  cells: (g, f, k) => {
    each((i) => {
      cell(g, f, i); g.fillStyle = fade(g, f.line, f.h, k.fever ? [[0, '#a86a1c'], [1, '#4a2708']] : [[0, '#8f6228'], [1, '#3a2409']]); g.fill();
      g.save(); g.clip(); g.strokeStyle = 'rgba(30,14,0,.6)'; g.lineWidth = 1.4; g.beginPath();
      for (const at of [0.3, 0.72]) { const p = mid(f, i, at); g.moveTo(0, p.y); g.lineTo(f.w, p.y); }
      const a = mid(f, i, 0), b = mid(f, i, 1); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
      const p = mid(f, i, 0.3); g.fillStyle = 'rgba(30,14,0,.75)'; g.beginPath(); g.ellipse(p.x, p.y, 4, 2.8, 0, 0, 7); g.fill(); g.restore();
      cell(g, f, i); g.strokeStyle = 'rgba(255,214,140,.45)'; g.lineWidth = 1.2; g.stroke();
    });
  },
  bar: (g, f, k, dpr) => solidBar(g, f, ['#fff0c8', '#ffcf7a', '#a4640f'], k.fever ? '#ffd45e' : '#ffb347', dpr, 5),
  spot: (g, w, on) => { lens(g, w * 0.47, w * 0.21); g.fillStyle = 'rgba(20,10,2,.62)'; g.fill(); g.strokeStyle = on ? '#ffffff' : '#e8b768'; g.stroke(); g.globalAlpha = on ? 1 : 0.55; g.beginPath(); g.moveTo(-w * 0.47, 0); g.lineTo(w * 0.47, 0); g.moveTo(0, -w * 0.2); g.lineTo(0, w * 0.2); g.stroke(); g.globalAlpha = 1; },
  press: (g, f, i) => {
    cell(g, f, i); g.fillStyle = fade(g, f.line, f.h, [[0, 'rgba(255,216,140,.62)'], [1, 'rgba(255,190,90,.12)']]); g.fill();
    const p = mid(f, i, 0.3), rx = f.laneW * 0.34 * p.k, ry = Math.min(rx * 0.62, (f.h - f.line) * 0.22), white = i % 2 === 1, c = g.createRadialGradient(p.x - rx * 0.3, p.y - ry * 0.4, 0, p.x, p.y, rx); c.addColorStop(0, white ? '#ffffff' : '#6a6a78'); c.addColorStop(1, white ? '#c9c4b8' : '#0c0c12');
    g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(p.x, p.y + 3, rx, ry, 0, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.ellipse(p.x, p.y, rx, ry, 0, 0, 7); g.fill();
  },
};

/** 건반: 흰 건반 넷과 사이의 검은 건반. 누르면 건반이 내려가요. */
const piano: PadDesign = {
  cells: (g, f, k) => {
    each((i) => { cell(g, f, i, 0, 6, 0); g.fillStyle = fade(g, f.line, f.h, k.fever ? [[0, '#3d4258'], [0.2, '#8087a6'], [0.86, '#6a7090'], [1, '#3d4258']] : [[0, '#4d536c'], [0.2, '#969dba'], [0.86, '#7f86a6'], [1, '#4d536c']]); g.fill(); g.strokeStyle = '#1a1d2c'; g.lineWidth = 2; g.stroke(); });
    const y0 = f.line + 6, y1 = f.line + (f.h - f.line) * 0.52;
    for (const i of [-1, 0, 1]) { const a = widthAt(f, y0), b = widthAt(f, y1), x0 = f.w / 2 + i * f.laneW * a, x1 = f.w / 2 + i * f.laneW * b, r = f.laneW * 0.17; g.beginPath(); g.moveTo(x0 - r, y0); g.lineTo(x0 + r, y0); g.lineTo(x1 + r * b, y1); g.lineTo(x1 - r * b, y1); g.closePath(); g.fillStyle = fade(g, y0, y1, [[0, '#0a0b14'], [0.8, '#2c3046'], [0.82, '#0f1120'], [1, '#07080f']]); g.fill(); g.strokeStyle = `${k.neon}99`; g.lineWidth = 1.2; g.stroke(); }
  },
  press: (g, f, i, k) => { cell(g, f, i, 1); g.fillStyle = fade(g, f.line, f.h, [[0, `${k.neon}ee`], [0.5, `${k.neon}99`], [1, `${k.neon}66`]]); g.fill(); g.fillStyle = 'rgba(8,10,24,.55)'; const p = mid(f, i, 0); g.fillRect(p.x - f.laneW / 2 + 4, f.line + 7, f.laneW - 8, 5); },
};

/** 드럼 패드: 고무 패드 네 개. 줄마다 불빛 색이 달라요. */
const DRUM = ['#ff5a6e', '#ffc63f', '#3fd8ff', '#b06bff'];
const drumPad = (g: G, f: Field, i: number, inset: number) => { const p = mid(f, i, 0.46), w = f.laneW * p.k - 12 - inset * 2, h = (f.h - f.line) * 0.72 - inset * 2; g.beginPath(); g.roundRect(p.x - w / 2, p.y - h / 2, w, h, Math.min(16, w * 0.18)); };
const drum: PadDesign = {
  cells: (g, f) => each((i) => {
    cell(g, f, i); g.fillStyle = 'rgba(16,18,28,.92)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; g.stroke();
    g.shadowColor = DRUM[i]; g.shadowBlur = 16; drumPad(g, f, i, 0); g.fillStyle = DRUM[i]; g.fill(); g.shadowBlur = 0;
    drumPad(g, f, i, 2.5); g.fillStyle = fade(g, f.line, f.h, [[0, '#4b5068'], [0.5, '#2b2e40'], [1, '#191b27']]); g.fill();
    drumPad(g, f, i, 9); g.strokeStyle = `${DRUM[i]}66`; g.lineWidth = 1.4; g.stroke();
  }),
  spot: (g, w, on) => { g.beginPath(); g.roundRect(-w * 0.45, -w * 0.18, w * 0.9, w * 0.36, w * 0.09); g.fillStyle = 'rgba(4,6,14,.6)'; g.fill(); g.strokeStyle = on ? '#ffffff' : 'rgba(255,255,255,.55)'; g.stroke(); },
  press: (g, f, i) => { drumPad(g, f, i, 2.5); const p = mid(f, i, 0.46), c = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, f.laneW * 0.75); c.addColorStop(0, '#ffffff'); c.addColorStop(0.3, DRUM[i]); c.addColorStop(1, `${DRUM[i]}55`); g.fillStyle = c; g.fill(); },
};

/** 소리 물결: 박자에 맞춰 막대가 뛰고, 누른 줄은 끝까지 솟아요. */
const wave: PadDesign = {
  cells: (g, f, k) => each((i) => { cell(g, f, i); g.fillStyle = fade(g, f.line, f.h, [[0, 'rgba(6,10,28,.9)'], [1, 'rgba(6,10,28,.75)']]); g.fill(); g.strokeStyle = `${k.neon}77`; g.lineWidth = 1.4; g.stroke(); }),
  bar: (g, f, k, dpr) => { neonBar(g, f, k, dpr); g.fillStyle = '#ffffff'; for (const s of [-1, 1]) { g.beginPath(); star(g, f.w / 2 + s * f.laneW * 2, f.line, 13, 0.22); g.fill(); } },
  press: (g, f, i, k) => { cell(g, f, i); g.fillStyle = fade(g, f.line, f.h, [[0, `${k.neon}70`], [1, `${k.neon}10`]]); g.fill(); },
  live: (g, f, k, m) => {
    const foot = f.h - 5, room = f.h - f.line - 22, n = 6;
    for (const on of [false, true]) {
      g.fillStyle = fade(g, f.line, f.h, on ? [[0, '#ffffff'], [0.4, k.line], [1, k.neon]] : [[0, k.line], [0.55, `${k.neon}dd`], [1, `${k.neon}88`]]); g.beginPath();
      for (let i = 0; i < 4; i += 1) { if (m.pressed.includes(i) !== on) continue; for (let b = 0; b < n; b += 1) { const v = on ? 0.72 + 0.28 * Math.abs(Math.sin(b * 2.1 + m.beats * 9)) : 0.16 + 0.34 * Math.abs(Math.sin(b * 1.7 + i * 2.3 + m.beats * 1.6)) + m.pulse * 0.26 * Math.abs(Math.cos(b * 2.9 + i)), h = room * v, at = (b + 0.5) / n, y0 = foot - h, w0 = widthAt(f, y0), w1 = widthAt(f, foot), u = i - 2 + 0.08 + at * 0.84, r = f.laneW * 0.048; g.moveTo(f.w / 2 + u * f.laneW * w0 - r, y0); g.lineTo(f.w / 2 + u * f.laneW * w0 + r, y0); g.lineTo(f.w / 2 + u * f.laneW * w1 + r, foot); g.lineTo(f.w / 2 + u * f.laneW * w1 - r, foot); } }
      g.fill();
    }
  },
};

/** 왕의 단상 (돌 5개 S): 붉은 융단 칸에 금 테, 판정선은 보석이 박힌 금띠. */
const GOLD: readonly [string, string, string] = ['#fffbe0', '#ffd45e', '#a86506'];
const crownAt = (g: G, x: number, y: number, w: number, h: number) => { g.beginPath(); g.moveTo(x - w * 0.42, y + h * 0.5); g.lineTo(x - w * 0.5, y - h * 0.28); g.lineTo(x - w * 0.22, y + h * 0.06); g.lineTo(x, y - h * 0.5); g.lineTo(x + w * 0.22, y + h * 0.06); g.lineTo(x + w * 0.5, y - h * 0.28); g.lineTo(x + w * 0.42, y + h * 0.5); g.closePath(); };
const royal: PadDesign = {
  cells: (g, f, k) => each((i) => {
    cell(g, f, i); g.fillStyle = fade(g, f.line, f.h, GOLD.map((c, n) => [n / 2, c] as const)); g.fill();
    cell(g, f, i, 3); g.fillStyle = '#3a0410'; g.fill();
    cell(g, f, i, 4.5); g.fillStyle = fade(g, f.line, f.h, k.fever ? [[0, '#b3143a'], [1, '#3f0416']] : [[0, '#8f1230'], [1, '#33040f']]); g.fill();
    cell(g, f, i, 9); g.strokeStyle = 'rgba(255,212,94,.55)'; g.lineWidth = 1.2; g.stroke();
    const p = mid(f, i, 0.46), w = f.laneW * 0.5; crownAt(g, p.x, p.y, w, w * 0.66); g.fillStyle = fade(g, p.y - w * 0.33, p.y + w * 0.33, GOLD.map((c, n) => [n / 2, c] as const)); g.globalAlpha = 0.9; g.fill(); g.globalAlpha = 1;
  }),
  bar: (g, f, k, dpr) => {
    solidBar(g, f, GOLD, k.fever ? '#fff0a8' : '#ffb52e', dpr, 8);
    for (const x of [-2, -1, 0, 1, 2]) { const r = Math.abs(x) === 2 ? 9 : 7, px = f.w / 2 + x * f.laneW; g.fillStyle = '#7a4300'; g.beginPath(); g.arc(px, f.line, r + 1.2, 0, 7); g.fill(); g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(px, f.line, r, 0, 7); g.fill(); g.fillStyle = x % 2 ? '#2f6bff' : '#e0202f'; g.beginPath(); g.arc(px, f.line, r * 0.66, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(px - 1.6, f.line - 1.8, r * 0.2, 0, 7); g.fill(); }
  },
  spot: (g, w, on) => { lens(g, w * 0.47, w * 0.21); g.fillStyle = 'rgba(24,2,8,.7)'; g.fill(); g.lineWidth = 2.6; g.strokeStyle = on ? '#ffffff' : '#ffd45e'; g.stroke(); g.lineWidth = 1.5; },
  press: (g, f, i) => { cell(g, f, i, 4.5); g.fillStyle = fade(g, f.line, f.h, [[0, '#fff6c8f2'], [0.45, '#ffc93cc0'], [1, '#ff8a2a30']]); g.fill(); const p = mid(f, i, 0.46), w = f.laneW * 0.62; crownAt(g, p.x, p.y, w, w * 0.66); g.fillStyle = '#ffffff'; g.fill(); },
};

export const PADS = { glass, goban, piano, drum, wave, royal } satisfies Record<string, PadDesign>;
export type PadId = keyof typeof PADS;
export const isPadId = (v: string): v is PadId => Object.hasOwn(PADS, v);
