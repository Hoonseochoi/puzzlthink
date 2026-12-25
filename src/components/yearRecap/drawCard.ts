// Paints the 나의 퍼즐 결산 card (1080×1350 PNG, 4:5) in the browser: the member's numbers never leave it, and the
// Worker draws nothing per member. The scene is src/lib/recapScene.ts; the words are cardText() in src/lib/yearRecap.ts.
import { RECAP_INK, RECAP_TONE, recapScene } from '@/lib/recapScene';
import type { CardText } from '@/lib/yearRecap';

export const CARD_W = 1080;
export const CARD_H = 1350;
/** One heavy face for the whole card, cut to its own letters (scripts/fonts/recap-font.mjs, @font-face in globals.css). */
const FACE = "'PT Recap', 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif";
const CREAM = '#fff6e2';

type Ctx = CanvasRenderingContext2D;
const font = (px: number) => `400 ${px}px ${FACE}`;

/** Sets the biggest font from `size` down at which `text` fits `max` px, and returns it. */
function fit(ctx: Ctx, text: string, size: number, max: number) {
  let s = size;
  for (ctx.font = font(s); s > 16 && ctx.measureText(text).width > max; ctx.font = font(s)) s -= 2;
  return s;
}
function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient, line = 0) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill; ctx.fill();
  if (line) { ctx.strokeStyle = RECAP_INK; ctx.lineWidth = line; ctx.stroke(); }
}
/** Bold lettering: a drop of ink below, an ink outline, then the fill. */
function inked(ctx: Ctx, text: string, x: number, y: number, fill: string | CanvasGradient, outline: number, drop: number) {
  ctx.lineJoin = 'round'; ctx.strokeStyle = RECAP_INK; ctx.lineWidth = outline;
  if (drop) { ctx.strokeText(text, x, y + drop); ctx.fillStyle = RECAP_INK; ctx.fillText(text, x, y + drop); }
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill; ctx.fillText(text, x, y);
}
function load(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, no) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => ok(img); img.onerror = () => no(new Error('image'));
    img.src = src;
  });
}
/** The game's picture, or null if it does not come in time (the card is drawn without it then). */
const loadArt = (src: string) => Promise.race([load(src).catch(() => null), new Promise<null>((ok) => { window.setTimeout(() => ok(null), 9000); })]);

/** The two eyes of the site's red stone, and the name beside it. */
function mark(ctx: Ctx, cx: number, y: number) {
  ctx.font = font(34); ctx.textAlign = 'left';
  const name = 'PUZZLTHINK', site = 'puzzlthink.com', a = ctx.measureText(name).width;
  ctx.font = font(28);
  const b = ctx.measureText(site).width, x = cx - (44 + 12 + a + 22 + b) / 2;
  ctx.beginPath(); ctx.arc(x + 21, y - 12, 21, 0, Math.PI * 2); ctx.fillStyle = '#e8283a'; ctx.fill(); ctx.strokeStyle = RECAP_INK; ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = '#ffffff';
  for (const dx of [-1, 9]) { ctx.beginPath(); ctx.ellipse(x + 21 + dx, y - 16, 3.2, 6.6, -0.45, 0, Math.PI * 2); ctx.fill(); }
  ctx.font = font(34); inked(ctx, name, x + 56, y, '#ffffff', 8, 0);
  ctx.font = font(28); inked(ctx, site, x + 56 + a + 22, y, '#ffe9bd', 7, 0);
}

export async function drawRecapCard(t: CardText): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W; canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  const tone = RECAP_TONE[t.look], horizon = 742;
  const scene = recapScene({
    w: CARD_W, h: CARD_H, look: t.look, horizon, sun: { x: 540, y: 662, r: 158 },
    bursts: [[128, 262, 118], [956, 214, 132], [236, 560, 74], [872, 520, 88]],
    crowd: [[66, 770, 42, 0], [142, 792, 28, 1], [1014, 770, 42, 1], [938, 792, 28, 0]],
  });
  const words = [t.title, t.hero, t.unit, t.caption, t.ribbon, t.topLabel, t.topName, t.topCount, t.next, ...t.facts.flatMap((f) => [f.label, f.value, f.note ?? '']), 'PUZZLTHINKpuzzlthink.com?'].join('');
  const [bg, art] = await Promise.all([
    load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(scene)}`),
    t.art ? loadArt(t.art) : null,
    document.fonts.load(font(100), words).catch(() => []),
  ]);
  ctx.drawImage(bg, 0, 0, CARD_W, CARD_H);
  ctx.textBaseline = 'alphabetic';

  // The title and the one big number.
  ctx.textAlign = 'center';
  fit(ctx, t.title, 74, 900); inked(ctx, t.title, 540, 128, '#ffffff', 16, 5);
  const gold = ctx.createLinearGradient(0, 190, 0, 410);
  gold.addColorStop(0, '#ffffff'); gold.addColorStop(0.42, '#fff2b8'); gold.addColorStop(1, '#ffbf2e');
  const unitGap = t.unit ? 14 : 0;
  let size = 286, wn = 0, wu = 0;
  for (; size > 120; size -= 6) {
    ctx.font = font(size); wn = ctx.measureText(t.hero).width;
    ctx.font = font(size * 0.42); wu = t.unit ? ctx.measureText(t.unit).width : 0;
    if (wn + unitGap + wu <= 930) break;
  }
  const left = 540 - (wn + unitGap + wu) / 2;
  ctx.textAlign = 'left';
  ctx.font = font(size); inked(ctx, t.hero, left, 398, gold, 34, 12);
  if (t.unit) { ctx.font = font(size * 0.42); inked(ctx, t.unit, left + wn + unitGap, 398, '#ffffff', 24, 9); }
  ctx.textAlign = 'center';
  fit(ctx, t.caption, 42, 860); inked(ctx, t.caption, 540, 472, '#ffffff', 12, 0);

  // Who came up: a ribbon under the stone.
  const rs = fit(ctx, t.ribbon, 50, 560), rw = Math.max(330, ctx.measureText(t.ribbon).width + 96), rx = 540 - rw / 2, ry = 716;
  ctx.fillStyle = tone.ribbon; ctx.strokeStyle = RECAP_INK; ctx.lineWidth = 7; ctx.lineJoin = 'round';
  for (const s of [-1, 1]) {
    const e = 540 + s * (rw / 2 - 22);
    ctx.beginPath(); ctx.moveTo(e, ry + 18); ctx.lineTo(e + s * 74, ry + 18); ctx.lineTo(e + s * 50, ry + 52); ctx.lineTo(e + s * 74, ry + 86); ctx.lineTo(e, ry + 86); ctx.closePath();
    ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fill(); ctx.fillStyle = tone.ribbon; ctx.stroke();
  }
  box(ctx, rx, ry, rw, 76, 16, tone.ribbon, 7);
  ctx.font = font(rs); ctx.fillStyle = '#ffffff'; ctx.fillText(t.ribbon, 540, ry + 38 + rs * 0.35);

  // The game played most.
  const hasFacts = t.facts.length > 0, py = 832, ph = hasFacts ? 252 : 300;
  box(ctx, 56, py + 9, 968, ph, 44, RECAP_INK);
  box(ctx, 56, py, 968, ph, 44, CREAM, 8);
  const as = ph - 44, ax = 78, ay = py + 22;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(ax, ay, as, as, 30); ctx.fillStyle = tone.ribbon; ctx.fill(); ctx.clip();
  if (art) ctx.drawImage(art, ax, ay, as, as);
  else { ctx.fillStyle = '#ffffff'; ctx.font = font(as * 0.7); ctx.fillText('?', ax + as / 2, ay + as * 0.75); }
  ctx.restore();
  ctx.beginPath(); ctx.roundRect(ax, ay, as, as, 30); ctx.strokeStyle = RECAP_INK; ctx.lineWidth = 7; ctx.stroke();
  const tx = ax + as + 34, tw = 1024 - 34 - tx, mid = py + ph / 2;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8b6b4a'; fit(ctx, t.topLabel, 36, tw); ctx.fillText(t.topLabel, tx, mid - 62);
  ctx.fillStyle = RECAP_INK; fit(ctx, t.topName, 100, tw); ctx.fillText(t.topName, tx, mid + 32);
  ctx.fillStyle = tone.ribbon; fit(ctx, t.topCount, 52, tw); ctx.fillText(t.topCount, tx, mid + 95);

  // Up to three facts, or a word for next year when there is nothing more to count.
  ctx.textAlign = 'center';
  const fy = py + ph + 22, fh = hasFacts ? 154 : 104;
  if (!hasFacts) {
    box(ctx, 56, fy, 968, fh, 32, CREAM, 7);
    ctx.fillStyle = RECAP_INK; const s = fit(ctx, t.next, 48, 880); ctx.fillText(t.next, 540, fy + fh / 2 + s * 0.35);
  } else {
    const n = t.facts.length, gap = 16, w = (968 - gap * (n - 1)) / n;
    t.facts.forEach((fact, i) => {
      const x = 56 + i * (w + gap), cx = x + w / 2;
      box(ctx, x, fy, w, fh, 32, CREAM, 7);
      ctx.fillStyle = '#8b6b4a'; fit(ctx, fact.label, 31, w - 40); ctx.fillText(fact.label, cx, fy + 47);
      ctx.fillStyle = RECAP_INK; fit(ctx, fact.value, 62, w - 44);
      ctx.fillText(fact.value, cx, fy + (fact.note ? 105 : 116));
      if (fact.note) { ctx.fillStyle = tone.ribbon; fit(ctx, fact.note, 27, w - 40); ctx.fillText(fact.note, cx, fy + 138); }
    });
  }
  mark(ctx, 540, 1315);

  return new Promise((ok, no) => { canvas.toBlob((b) => (b ? ok(b) : no(new Error('png'))), 'image/png'); });
}
