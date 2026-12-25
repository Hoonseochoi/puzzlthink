// The 슬리더링크 share card: a 1200×675 PNG (16:9, fits X, Instagram, KakaoTalk) of the solved board in the
// player's theme, with the size, mode, time and the PUZZLTHINK name and link. Drawn on a canvas in the browser.
import { type Puzzle, edgeAt, geometry } from './slitherlink';
import type { SlitherTheme } from './slitherTheme';
import { CUTE_DIGITS, DIGIT_PEN, DIGIT_STRIPE, bulbIndex, starPath, starSpot } from './slitherGlyphs';
import { rng } from './slitherlink';
import { GEMS } from './galaxyTheme';
import { glintPath } from '@/components/galaxy/GalaxyPieces';

export const SHARE_W = 1200;
export const SHARE_H = 675;

export type ShareCardText = {
  title: string;    // 슬리더링크
  cleared: string;  // 클리어!
  kicker: string;   // MERRY CHRISTMAS / PUZZLTHINK
  detail: string;   // 11×11 · 연습
  timeLabel: string; time: string;
  extra?: string;   // 힌트 0개
  url: string;      // puzzlthink.com/slitherlink
};

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
}

/** Shrinks the font until `text` fits `max` pixels wide. */
function fit(ctx: CanvasRenderingContext2D, text: string, weight: number, size: number, family: string, max: number) {
  let s = size;
  do { ctx.font = `${weight} ${s}px ${family}`; } while (ctx.measureText(text).width > max && (s -= 2) > 12);
  return s;
}

/** A round cloud of light (canvas), `color` as #rrggbb. */
function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, alpha: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r), hex = (a: number) => Math.round(a * 255).toString(16).padStart(2, '0');
  g.addColorStop(0, `${color}${hex(alpha)}`); g.addColorStop(0.5, `${color}${hex(alpha * 0.4)}`); g.addColorStop(1, `${color}00`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

/** The Galaxy card's planet, `r` px (0, 0 = its middle): the same one that tops the loop on the page. */
function planet(ctx: CanvasRenderingContext2D, r: number) {
  const ring = (front: boolean) => {
    ctx.save(); ctx.translate(0, r * 0.12); ctx.rotate(-0.245); ctx.scale(r, r); ctx.lineCap = 'round';
    for (const [w, c] of [[0.27, 'rgba(27,10,64,.7)'], [0.17, '#ff9bee'], [0.045, 'rgba(255,255,255,.75)']] as const) {
      ctx.beginPath(); ctx.ellipse(0, 0.1, 1.42, 0.42, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke();
    }
    ctx.restore();
  };
  cloud(ctx, 0, 0, r * 1.9, '#ff9bee', 0.8);
  ring(false);
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.4, 0, -r * 0.1, -r * 0.1, r * 1.2);
  g.addColorStop(0, '#fff6cf'); g.addColorStop(0.5, '#ffc23d'); g.addColorStop(1, '#c2560a');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3a1600'; ctx.lineWidth = r * 0.13; ctx.lineCap = 'round';
  for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(k * r * 0.48, -r * 0.1); ctx.quadraticCurveTo(k * r * 0.3, -r * 0.4, k * r * 0.12, -r * 0.1); ctx.stroke(); }
  ring(true);
}

/** Draws the solved board (the answer loop) at (x, y), `size` px square. */
export function drawBoard(ctx: CanvasRenderingContext2D, puzzle: Puzzle, theme: SlitherTheme, x: number, y: number, size: number) {
  const b = theme.board, n = puzzle.dots, u = size / n, g = geometry(puzzle.rows, puzzle.cols);
  const festive = theme.id !== 'classic';
  const P = (v: number) => v * u;
  ctx.save();
  ctx.translate(x, y);
  roundRect(ctx, 0, 0, size, size, Math.max(10, u * 0.3));
  if (b.bg2) { const gr = ctx.createLinearGradient(0, 0, size, size); gr.addColorStop(0, b.bg); gr.addColorStop(0.45, b.bg); gr.addColorStop(1, b.bg2); ctx.fillStyle = gr; } else ctx.fillStyle = b.bg;
  ctx.fill();
  ctx.save(); ctx.clip();
  const space = theme.effects.sky === 'space';
  if (space) { cloud(ctx, size * 0.92, size * 0.04, size * 0.62, '#ec3ace', 0.4); cloud(ctx, size * 0.04, size * 0.98, size * 0.58, '#18bed6', 0.32); cloud(ctx, size * 0.22, size * 0.2, size * 0.55, '#7442ff', 0.3); }
  // Clues.
  puzzle.clues.forEach((v, cell) => {
    if (v < 0) return;
    const r = Math.floor(cell / puzzle.cols), c = cell % puzzle.cols;
    if (theme.numerals === 'cute') {
      ctx.save(); ctx.translate(P(c + 1), P(r + 1)); ctx.scale(u, u);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const path = new Path2D(CUTE_DIGITS[v]);
      ctx.strokeStyle = b.num; ctx.lineWidth = DIGIT_PEN; ctx.stroke(path);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = DIGIT_STRIPE; if (theme.digits !== 'neon') ctx.setLineDash([0.05, 0.075]); ctx.stroke(path);
      ctx.restore();
    } else {
      ctx.fillStyle = b.num; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `600 ${P(0.56)}px Georgia, 'Times New Roman', serif`;
      ctx.fillText(String(v), P(c + 1), P(r + 1.03));
    }
  });
  // The loop.
  const edges = puzzle.solution.flatMap((on, e) => (on ? [e] : []));
  ctx.lineCap = 'round';
  const loop = new Path2D();
  for (const e of edges) {
    const { horizontal, r, c } = edgeAt(g, e);
    loop.moveTo(P(c + 0.5), P(r + 0.5)); loop.lineTo(P(horizontal ? c + 1.5 : c + 0.5), P(horizontal ? r + 0.5 : r + 1.5));
  }
  if (space) { ctx.strokeStyle = `${b.glow}55`; ctx.lineWidth = P(0.28); ctx.stroke(loop); }
  ctx.strokeStyle = b.line; ctx.lineWidth = P(0.1); ctx.stroke(loop);
  // Lit fairy lights.
  if (theme.line === 'garland' && b.bulbs) {
    for (const e of edges) {
      const { horizontal, r, c } = edgeAt(g, e);
      const cx = P(horizontal ? c + 1 : c + 0.5), cy = P(horizontal ? r + 0.5 : r + 1);
      const color = b.bulbs[bulbIndex(horizontal, r, c, b.bulbs.length)];
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, P(0.3));
      glow.addColorStop(0, `${color}bf`); glow.addColorStop(0.45, `${color}48`); glow.addColorStop(1, `${color}00`);
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(cx, cy, P(0.3), 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = color; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = P(0.018);
      ctx.beginPath(); ctx.arc(cx, cy, P(0.08), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(cx - P(0.024), cy - P(0.026), P(0.022), 0, Math.PI * 2); ctx.fill();
    }
  }
  // Lit stars.
  if (theme.line === 'stars') {
    const star = new Path2D(glintPath(0.18, 0.9));
    for (const e of edges) {
      const { horizontal, r, c } = edgeAt(g, e);
      const cx = P(horizontal ? c + 1 : c + 0.5), cy = P(horizontal ? r + 0.5 : r + 1), color = GEMS[bulbIndex(horizontal, r, c, GEMS.length)];
      cloud(ctx, cx, cy, P(0.34), color, 0.7);
      ctx.save(); ctx.translate(cx, cy); ctx.scale(u, u); ctx.fillStyle = '#ffffff'; ctx.fill(star); ctx.strokeStyle = color; ctx.lineWidth = 0.022; ctx.lineJoin = 'round'; ctx.stroke(star); ctx.restore();
    }
  }
  // Dots.
  ctx.fillStyle = b.dot;
  for (let i = 0; i < n * n; i++) { ctx.beginPath(); ctx.arc(P((i % n) + 0.5), P(Math.floor(i / n) + 0.5), P(festive ? 0.07 : 0.075), 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  // The star on top of the loop.
  if (theme.effects.celebrate) {
    const spot = starSpot(g, puzzle.solution);
    if (spot && theme.effects.celebrate === 'planet') { ctx.save(); ctx.translate(P(spot.x), P(spot.y)); planet(ctx, P(0.36)); ctx.restore(); } else if (spot) {
      const sx = P(spot.x), sy = P(spot.y);
      const halo = ctx.createRadialGradient(sx, sy, 0, sx, sy, P(0.6));
      halo.addColorStop(0, 'rgba(255,226,122,0.85)'); halo.addColorStop(1, 'rgba(255,226,122,0)');
      ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(sx, sy, P(0.6), 0, Math.PI * 2); ctx.fill();
      ctx.save(); ctx.translate(sx, sy); ctx.scale(u, u);
      const star = new Path2D(starPath(0.36, 0.46));
      ctx.fillStyle = '#ffd34d'; ctx.fill(star); ctx.strokeStyle = '#c98a00'; ctx.lineWidth = 0.03; ctx.lineJoin = 'round'; ctx.stroke(star);
      ctx.restore();
    }
  }
  ctx.restore();
}

/** Renders the whole card and returns it as a PNG. */
export async function renderShareCard(puzzle: Puzzle, theme: SlitherTheme, text: ShareCardText, fontFamily: string): Promise<Blob> {
  try { await document.fonts?.ready; } catch { /* no font API */ }
  const canvas = document.createElement('canvas');
  canvas.width = SHARE_W; canvas.height = SHARE_H;
  const ctx = canvas.getContext('2d')!;
  const k = theme.card;
  const bg = ctx.createLinearGradient(0, 0, SHARE_W * 0.4, SHARE_H);
  bg.addColorStop(0, k.bg[0]); bg.addColorStop(1, k.bg[1]);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, SHARE_W, SHARE_H);
  const boardSize = 555, bx = 60, by = (SHARE_H - boardSize) / 2;
  const glow = ctx.createRadialGradient(bx + boardSize / 2, SHARE_H / 2, 40, bx + boardSize / 2, SHARE_H / 2, 470);
  glow.addColorStop(0, k.glow); glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow; ctx.fillRect(0, 0, SHARE_W, SHARE_H);
  // Nebulae and stars on the Galaxy card.
  if (theme.effects.sky === 'space') {
    cloud(ctx, SHARE_W * 0.96, 30, 430, '#de36c8', 0.42); cloud(ctx, SHARE_W * 0.62, SHARE_H, 380, '#16aacc', 0.34); cloud(ctx, 40, 20, 420, '#6a35f0', 0.4);
    const rand = rng(puzzle.seed ^ 0x5eed), near = new Path2D(glintPath(1, 0.5));
    for (let i = 0; i < 150; i++) {
      const x = rand() * SHARE_W, y = rand() * SHARE_H, r = 0.6 + rand() * 1.3;
      ctx.globalAlpha = 0.35 + rand() * 0.6; ctx.fillStyle = i % 5 ? '#ffffff' : GEMS[(i / 5) % GEMS.length];
      if (i % 11 === 0) { ctx.save(); ctx.translate(x, y); ctx.scale(r * 5, r * 5); ctx.fill(near); ctx.restore(); } else { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }
  // Snow on the Christmas card (the same flakes for the same board).
  if (theme.effects.sky === 'snow') {
    const rand = rng(puzzle.seed ^ 0x5eed);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i++) {
      ctx.globalAlpha = 0.18 + rand() * 0.5;
      ctx.beginPath(); ctx.arc(rand() * SHARE_W, rand() * SHARE_H, 1 + rand() * 3.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // Board with a soft shadow.
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
  ctx.fillStyle = theme.board.bg; roundRect(ctx, bx, by, boardSize, boardSize, 18); ctx.fill(); ctx.restore();
  drawBoard(ctx, puzzle, theme, bx, by, boardSize);

  // Right column.
  const tx = 676, tw = SHARE_W - tx - 60;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  // Kicker pill.
  const ks = fit(ctx, text.kicker, 900, 22, fontFamily, tw);
  const kw = ctx.measureText(text.kicker).width + 34;
  ctx.fillStyle = k.accent; roundRect(ctx, tx, 78, kw, 42, 21); ctx.fill();
  ctx.fillStyle = theme.id === 'classic' ? '#ffffff' : '#2a1a00'; ctx.font = `900 ${ks}px ${fontFamily}`; ctx.fillText(text.kicker, tx + 17, 107);
  // Title.
  ctx.fillStyle = k.text; fit(ctx, text.title, 900, 84, fontFamily, tw); ctx.fillText(text.title, tx - 3, 208);
  ctx.fillStyle = k.accent; fit(ctx, text.cleared, 900, 64, fontFamily, tw); ctx.fillText(text.cleared, tx - 2, 282);
  // Detail.
  ctx.fillStyle = k.sub; fit(ctx, text.detail, 800, 30, fontFamily, tw); ctx.fillText(text.detail, tx, 336);
  // Time box.
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; roundRect(ctx, tx, 368, tw, 132, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = k.sub; ctx.font = `800 22px ${fontFamily}`; ctx.fillText(text.timeLabel, tx + 24, 406);
  ctx.fillStyle = k.text; ctx.font = `900 72px ui-monospace, 'SF Mono', Menlo, Consolas, monospace`; ctx.fillText(text.time, tx + 22, 478);
  if (text.extra) { ctx.fillStyle = k.sub; ctx.textAlign = 'right'; fit(ctx, text.extra, 800, 22, fontFamily, tw / 2); ctx.fillText(text.extra, tx + tw - 24, 406); ctx.textAlign = 'left'; }
  // Brand + link.
  ctx.fillStyle = k.text; ctx.font = `900 34px ${fontFamily}`; ctx.fillText('PUZZLTHINK', tx, 568);
  ctx.fillStyle = k.sub; fit(ctx, text.url, 700, 24, fontFamily, tw); ctx.fillText(text.url, tx, 604);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('canvas'))), 'image/png'));
}
