// OX:실력과운: the result as a picture (1080×1080 PNG), drawn in the browser. Only how far it got: no question, no answer.
import { STAGES, TOTAL } from './rules';

export const CARD = 1080;
export type OxCardText = { title: string; sub: string; score: string; of: string; kind: string; line: string; levels: string[]; url: string };
/** Background and ink of each stage's row: the five worlds. */
const ROWS = [['#fbfcff', '#1c2b57'], ['#10352b', '#f6ecd2'], ['#06384f', '#d8fff7'], ['#ff4a34', '#fff7e3'], ['#2a1458', '#ffe9a3']] as const;

function fit(ctx: CanvasRenderingContext2D, text: string, weight: number, size: number, family: string, max: number) {
  let s = size;
  do { ctx.font = `${weight} ${s}px ${family}`; } while (ctx.measureText(text).width > max && (s -= 2) > 14);
}
const ring = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, w: number, c: string | CanvasGradient) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); };
const cross = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, w: number, c: string | CanvasGradient) => { ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r); ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); ctx.lineCap = 'round'; ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); };
const slope = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: string, b: string) => { const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, a); g.addColorStop(1, b); return g; };

export function drawOxCard(marks: boolean[], text: OxCardText, family: string): Promise<Blob> {
  const cv = document.createElement('canvas'); cv.width = CARD; cv.height = CARD;
  const ctx = cv.getContext('2d'); if (!ctx) return Promise.reject(new Error('no canvas'));
  ctx.fillStyle = '#0f0c17'; ctx.fillRect(0, 0, CARD, CARD);
  for (const [x, y, c] of [[160, 120, '228,32,58'], [930, 170, '47,87,255']] as const) { const g = ctx.createRadialGradient(x, y, 0, x, y, 520); g.addColorStop(0, `rgba(${c},.42)`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(0, 0, CARD, 760); }
  ring(ctx, 128, 132, 44, 26, slope(ctx, 128, 132, 50, '#ff7a5c', '#e4203a')); cross(ctx, 252, 132, 38, 27, slope(ctx, 252, 132, 44, '#7cc4ff', '#2f57ff'));
  ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; fit(ctx, text.sub, 900, 62, family, 440); ctx.fillText(text.sub, 330, 153);
  ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,.6)'; fit(ctx, text.line, 800, 32, family, 250); ctx.fillText(text.line, 1010, 148);
  ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = `900 250px ${family}`; ctx.fillText(text.score, 66, 448); const w = ctx.measureText(text.score).width;
  ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.font = `800 72px ${family}`; ctx.fillText(text.of, 84 + w, 444);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffd45e'; fit(ctx, text.kind, 900, 56, family, 960 - w - 240); ctx.fillText(text.kind, 1010, 440);
  // the five stages, the marks the run left on them
  const x0 = 66, y0 = 500, h = 90, width = CARD - 132;
  ctx.save(); ctx.beginPath(); ctx.roundRect(x0, y0, width, h * 5, 34); ctx.clip();
  STAGES.forEach((s, i) => {
    const [bg, ink] = ROWS[i], y = y0 + h * i, far = marks[s.from - 1] === undefined;
    ctx.fillStyle = bg; ctx.fillRect(x0, y, width, h + 1); ctx.globalAlpha = far ? 0.45 : 1;
    ctx.fillStyle = ink; ctx.textAlign = 'left'; fit(ctx, text.levels[i], 900, 36, family, 230); ctx.fillText(text.levels[i], x0 + 34, y + 58);
    for (let n = s.from; n <= s.to; n++) {
      const m = marks[n - 1], cx = x0 + 330 + (n - s.from) * 122, cy = y + h / 2;
      if (m === undefined) { ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fillStyle = ink; ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = far ? 0.45 : 1; }
      else if (m) { if (n === TOTAL) { ctx.font = `900 60px ${family}`; ctx.fillStyle = '#ffd45e'; ctx.textAlign = 'center'; ctx.fillText('♛', cx, cy + 21); } else ring(ctx, cx, cy, 21, 11, ink); }
      else cross(ctx, cx, cy, 17, 11, ink);
    }
    ctx.globalAlpha = 1;
  });
  ctx.restore();
  ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,.72)'; ctx.font = `800 34px ${family}`; ctx.fillText(text.url, CARD / 2, 1022);
  return new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error('no picture'))), 'image/png'));
}
