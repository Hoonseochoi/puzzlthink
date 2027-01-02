// 노트패드와 바가 함께 쓰는 것: 한 벌이 갖춰야 하는 것과, 칸의 자리와 선.
import { type Field, type Tint, fade, widthAt } from './stageSheet';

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
  // 아래는 특수 세트만: 판정선 · 레일 테두리 · 누르는 칸이 한 벌이에요
  /** 바의 색. 없으면 스킨이나 음반의 색 */
  tint?: Tint; /** 피버일 때 */ hot?: Tint;
  /** 양쪽 레일 테두리. 늘 그리던 네온 줄 대신이에요 */
  rails?: (g: G, f: Field, k: PadInk, dpr: number) => void;
  /** 피버에서 테두리를 흐르는 색들 */
  flow?: readonly string[];
  /** 레일 바깥에서만 움직이는 것 (매 프레임) */
  edge?: (g: G, f: Field, k: PadInk, m: PadMoment & { t: number; dpr: number }) => void;
};

const GAP = 3;
/** 칸 하나의 자리: 위는 판정선 바로 아래, 아래는 바닥까지. `in`만큼 안으로 줄여요. */
export function cell(g: G, f: Field, lane: number, inset = 0, top = 6, bottom = 0) {
  const cx = f.w / 2, y0 = f.line + top + inset, y1 = f.h - bottom - inset, a = widthAt(f, y0), b = widthAt(f, y1), i = lane - 2, d = GAP + inset;
  g.beginPath(); g.moveTo(cx + i * f.laneW * a + d, y0); g.lineTo(cx + (i + 1) * f.laneW * a - d, y0); g.lineTo(cx + (i + 1) * f.laneW * b - d, y1); g.lineTo(cx + i * f.laneW * b + d, y1); g.closePath();
}
export const mid = (f: Field, lane: number, at: number) => { const y = f.line + 6 + (f.h - f.line - 6) * at; return { x: f.w / 2 + (lane - 1.5) * f.laneW * widthAt(f, y), y, k: widthAt(f, y) }; };
export const each = (fn: (lane: number) => void) => { for (let i = 0; i < 4; i += 1) fn(i); };

/** 가운데가 하얗게 타고 양옆이 색으로 번지는 선. */
export function neonBar(g: G, f: Field, k: PadInk, dpr: number) {
  const cx = f.w / 2, half = f.laneW * 2, c = g.createLinearGradient(cx - half, 0, cx + half, 0); c.addColorStop(0, k.line); c.addColorStop(0.5, '#ffffff'); c.addColorStop(1, k.line);
  g.shadowColor = k.line; g.shadowBlur = 20 * dpr; g.fillStyle = c; for (let i = 0; i < 2; i += 1) g.fillRect(cx - half, f.line - 2, half * 2, 4); g.shadowBlur = 0;
}
/** 색을 입힌 선: 나무, 금처럼 재질이 있는 것. */
export function solidBar(g: G, f: Field, colors: readonly [string, string, string], glow: string, dpr: number, thick = 6) {
  const cx = f.w / 2, half = f.laneW * 2; g.shadowColor = glow; g.shadowBlur = 14 * dpr; g.fillStyle = fade(g, f.line - thick / 2, f.line + thick / 2, [[0, colors[0]], [0.5, colors[1]], [1, colors[2]]]); g.fillRect(cx - half, f.line - thick / 2, half * 2, thick); g.shadowBlur = 0;
}
/** 레일의 끝 줄: `s` -1 왼쪽, 1 오른쪽. `out`만큼 바깥으로. */
export const railX = (f: Field, y: number, s: number, out = 0) => f.w / 2 + s * (f.laneW * 2 + out) * widthAt(f, y);
