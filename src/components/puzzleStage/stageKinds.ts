// 노트 다섯 가지의 윤곽과, 노트 한 벌이 갖춰야 하는 것. 어느 벌이든 이 윤곽을 써서 종류가 꼴로도 갈려요.
import { type Field, fade, lens } from './stageSheet';

type G = CanvasRenderingContext2D;
export type NoteKey = 'tap' | 'hold' | 'slide' | 'left' | 'right';
/** 테두리 · 위 · 가운데 · 아래 · 진한 색 */
export type Ink = { rim: string; hi: string; mid: string; low: string; deep: string };

// ─── 윤곽 ───────────────────────────────────────────────────────────────────────
export const box = (g: G, rx: number, ry: number, r = 0.62) => { g.beginPath(); g.roundRect(-rx * 0.95, -ry * 0.92, rx * 1.9, ry * 1.84, ry * r); };
export const hex = (g: G, rx: number, ry: number) => { g.beginPath(); g.moveTo(-rx * 1.06, 0); g.lineTo(-rx * 0.6, -ry); g.lineTo(rx * 0.6, -ry); g.lineTo(rx * 1.06, 0); g.lineTo(rx * 0.6, ry); g.lineTo(-rx * 0.6, ry); g.closePath(); };
/** 튕김돌: 뒤는 뭉툭하고 앞은 뾰족해요. */
export const dart = (g: G, rx: number, ry: number, dir: number) => { const x = (v: number) => v * rx * dir; g.beginPath(); g.moveTo(x(1.06), 0); g.quadraticCurveTo(x(0.5), -ry * 1.12, x(-0.1), -ry); g.lineTo(x(-0.72), -ry); g.quadraticCurveTo(x(-1), -ry, x(-1), 0); g.quadraticCurveTo(x(-1), ry, x(-0.72), ry); g.lineTo(x(-0.1), ry); g.quadraticCurveTo(x(0.5), ry * 1.12, x(1.06), 0); g.closePath(); };
export const dirOf = (key: NoteKey) => (key === 'right' ? 1 : -1);
export const outline = (g: G, key: NoteKey, rx: number, ry: number) => (key === 'tap' ? lens(g, rx, ry) : key === 'hold' ? box(g, rx, ry) : key === 'slide' ? hex(g, rx, ry) : dart(g, rx, ry, dirOf(key)));
/** 번지는 테두리를 깔아요. */
export function glow(g: G, dpr: number, color: string, path: () => void) { g.shadowColor = color; g.shadowBlur = 13 * dpr; g.fillStyle = color; path(); g.fill(); path(); g.fill(); g.shadowBlur = 0; }
export const bodyOf = (g: G, ry: number, k: Ink) => fade(g, -ry, ry, [[0, k.hi], [0.5, k.mid], [1, k.low]]);

/** 이음돌과 흐름돌의 몸: 아래(머리)에서 위(끝)로 가며 가운데 x, 높이 y, 반 폭 r */
export type Spot = { x: number; y: number; r: number };
export type StripState = { key: NoteKey; held: boolean; show: number; k: Ink; /** 끝이 화면 안에 있어요 */ ends: boolean; t: number };
/** 노트를 맞힌 순간. `a` 0…1 지난 만큼, `o`는 처음에 빠르고 끝에 느린 것. 겹칠수록 밝아지는 그리기(lighter)로 불러요 */
export type Hit = { f: Field; x: number; lane: number; a: number; o: number; /** 판정의 색 */ glow: string; best: boolean; fever: boolean; dpr: number };
export type Paint = (g: G, key: NoteKey, rx: number, ry: number, k: Ink, dpr: number, /** 움직이는 벌만: 0…1 */ turn: number) => void;
export type NoteDesign = {
  paint: Paint; /** 위로 더 솟는 만큼 (납작한 돌 높이의 몇 배) */ tall?: number; /** 화살표를 앞의 몇 개나 비울지: 뒤쪽에 얼굴이나 딱지가 있는 벌 */ skip?: number;
  // 아래는 특수 세트만. 없으면 늘 그리던 대로예요
  /** 종류마다의 색 */
  ink?: (key: NoteKey, fever: boolean) => Ink;
  /** 움직이는 그림의 장 수와 1초에 넘기는 장 수. 미리 다 그려 두고 넘기기만 해요 */
  frames?: number; fps?: number;
  /** 지나온 자리의 꼬리. 모든 노트보다 먼저 깔아서 뒤의 노트를 가리지 않아요 */
  tail?: (g: G, key: NoteKey, x: number, y: number, k: number, laneW: number, ink: Ink, t: number) => void;
  /** 이음돌과 흐름돌의 몸 */
  strip?: (g: G, spots: readonly Spot[], s: StripState) => void;
  /** 맞힌 순간. 판정선 위로는 짧게만: 바로 뒤에 오는 노트를 가리면 안 돼요 */
  burst?: (g: G, h: Hit) => void;
};
/** 몸의 윤곽을 따라가요. `by`는 반 폭의 몇 배. */
export function band(g: G, spots: readonly Spot[], by = 1) { g.beginPath(); spots.forEach((o, i) => (i ? g.lineTo(o.x - o.r * by, o.y) : g.moveTo(o.x - o.r * by, o.y))); for (let i = spots.length - 1; i >= 0; i -= 1) g.lineTo(spots[i].x + spots[i].r * by, spots[i].y); g.closePath(); }
/** 몸을 따라 내려가는 줄 하나. `at` -1 왼쪽 끝, 1 오른쪽 끝. */
export function along(g: G, spots: readonly Spot[], at: number) { spots.forEach((o, i) => (i ? g.lineTo(o.x + o.r * at, o.y) : g.moveTo(o.x + o.r * at, o.y))); }
