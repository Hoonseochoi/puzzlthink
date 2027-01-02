// 무대 그림의 바탕: 원근 레일의 자리 계산, 한 번 그려 두고 찍는 그림(sheet), 여러 곳에서 쓰는 모양.
// 번짐이 들어가는 것은 전부 sheet 로 미리 그려요. 휴대폰에서 매 프레임 번짐을 그리면 느려요.
export type Field = { w: number; h: number; x: number; laneW: number; line: number };
export type Tint = { line: string; neon: string };
type G = CanvasRenderingContext2D;

/** 원근의 세기: 맨 위 레일 폭이 판정선 폭의 1/(1+DEEP). */
export const DEEP = 1.25;
export const TOP = 1 / (1 + DEEP);
export function fieldOf(w: number, h: number): Field {
  const width = Math.min(w - 20, 480), x = (w - width) / 2;
  return { w, h, x, laneW: width / 4, line: Math.round(h * 0.78) };
}
/** 높이 y에서 레일이 판정선보다 몇 배 넓은지. */
export const widthAt = (f: Field, y: number) => ((y / f.line) * DEEP + 1) / (1 + DEEP);
/** 깊이 z (0 판정선, 1 맨 위) → 크기와 높이. */
export const scaleAt = (z: number) => 1 / (1 + DEEP * Math.max(-0.35, z));
export const heightAt = (f: Field, s: number) => f.line * (((1 + DEEP) * s - 1) / DEEP);

const sheets = new Map<string, HTMLCanvasElement>();
/** 넘치면 오래된 것부터 하나씩 비워요. 한꺼번에 비우면 그 프레임에 전부 다시 그리느라 멈칫해요. */
const KEEP = 130;
export function sheet(key: string, w: number, h: number, dpr: number, paint: (g: G) => void): HTMLCanvasElement {
  const k = `${key}:${w}:${h}:${dpr}`, old = sheets.get(k);
  if (old) return old;
  if (sheets.size >= KEEP) sheets.delete(sheets.keys().next().value!);
  const c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr);
  const g = c.getContext('2d')!; g.scale(dpr, dpr); paint(g); sheets.set(k, c);
  return c;
}
/** 작업실을 나갈 때: 견본으로 그린 것까지 들고 있지 않게. */
export const dropSheets = () => sheets.clear();

/** 둥근 불빛 한 덩이 (더하기로 겹쳐 찍어요). */
export const light = (color: string) => sheet(`light:${color}`, 128, 128, 1, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, `${color}ff`); r.addColorStop(0.3, `${color}77`); r.addColorStop(1, `${color}00`); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });

/** 위에서 아래로 물드는 색. */
export function fade(g: G, y0: number, y1: number, stops: readonly (readonly [number, string])[]) { const c = g.createLinearGradient(0, y0, 0, y1); for (const [at, color] of stops) c.addColorStop(at, color); return c; }
/** 옆에서 본 바둑돌: 납작한 렌즈. */
export function lens(g: G, rx: number, ry: number) { g.beginPath(); g.moveTo(-rx, 0); g.bezierCurveTo(-rx * 0.86, -ry * 1.32, rx * 0.86, -ry * 1.32, rx, 0); g.bezierCurveTo(rx * 0.86, ry * 1.32, -rx * 0.86, ry * 1.32, -rx, 0); g.closePath(); }
export function star(g: G, x: number, y: number, r: number, thin = 0.2) { g.moveTo(x, y - r); g.lineTo(x + r * thin, y - r * thin); g.lineTo(x + r, y); g.lineTo(x + r * thin, y + r * thin); g.lineTo(x, y + r); g.lineTo(x - r * thin, y + r * thin); g.lineTo(x - r, y); g.lineTo(x - r * thin, y - r * thin); g.closePath(); }
/** 늘 같은 자리에 흩뿌리기 (0…1). */
export const rnd = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
/** 두 색(#rrggbb)을 섞어요. */
export function mix(a: string, b: string, u: number) { const v = [1, 3, 5].map((i) => { const p = parseInt(a.slice(i, i + 2), 16); return Math.round(p + (parseInt(b.slice(i, i + 2), 16) - p) * Math.min(1, Math.max(0, u))).toString(16).padStart(2, '0'); }); return `#${v.join('')}`; }
let still: MediaQueryList | null = null;
/** 움직임을 줄인 기기인지: 반짝임과 흐름을 멈춰요. 노트가 내려오는 건 그대로예요. */
export const calm = () => (still ??= window.matchMedia('(prefers-reduced-motion: reduce)')).matches;
