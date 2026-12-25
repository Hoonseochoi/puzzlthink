import { glintPath } from '@/components/galaxy/GalaxyPieces';
import { GALAXY, GEMS } from './galaxyTheme';
import { seasonAt } from './season';
import { ImageResponse } from 'next/og';
import { CUTE_DIGITS, DIGIT_PEN, bulbIndex, starPath } from './slitherGlyphs';

// Shared pieces for generated link-preview (Open Graph) images.
export const OG_SIZE = { width: 1200, height: 630 };

/** Loads a Google font subset containing exactly `text`, as TTF for ImageResponse. */
export async function loadFont(family: string, weight: number, text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}&text=${encodeURIComponent(text)}`).then((r) => r.text());
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    if (!url) return null;
    return await fetch(url).then((r) => r.arrayBuffer());
  } catch {
    return null; // Fall back to the default font rather than failing the build.
  }
}

export async function fontsFor(text: string, hanja = '') {
  const fonts: { name: string; data: ArrayBuffer; weight: 400 | 900; style: 'normal' }[] = [];
  const sans = await loadFont('Noto Sans KR', 900, text);
  if (sans) fonts.push({ name: 'Noto Sans KR', data: sans, weight: 900, style: 'normal' });
  const sans4 = await loadFont('Noto Sans KR', 400, text);
  if (sans4) fonts.push({ name: 'Noto Sans KR', data: sans4, weight: 400, style: 'normal' });
  if (hanja) {
    const serif = await loadFont('Noto Serif KR', 900, hanja);
    if (serif) fonts.push({ name: 'Noto Serif KR', data: serif, weight: 900, style: 'normal' });
  }
  return fonts;
}

/**
 * Drawing a preview image costs seconds of CPU on the edge, and chat apps give up on a slow image. This keeps
 * the finished PNG in the Cloudflare cache of that location for a week; `key` must change when the picture
 * does. Where there is no edge cache (next dev, build) it just renders.
 */
export async function cachedImage(key: string, render: () => Promise<Response>): Promise<Response> {
  const cache = (globalThis as { caches?: { default?: Cache } }).caches?.default;
  const url = `https://og-cache.puzzlthink.com/${encodeURIComponent(key)}`;
  try {
    const hit = await cache?.match(url);
    if (hit) return new Response(hit.body, { headers: { 'Content-Type': 'image/png' } });
  } catch { /* render instead */ }
  const res = await render();
  if (!cache || !res.ok) return res;
  const png = await res.arrayBuffer();
  try {
    await cache.put(url, new Response(png, { headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=604800' } }));
  } catch { /* still serve it */ }
  return new Response(png, { headers: { 'Content-Type': 'image/png' } });
}

export const ogLocale = (locale: string) => (locale === 'en' ? 'en' : 'ko');

declare const __OG_BUILD__: string | undefined;
/** Stamped by vite.config.ts at build time, so every deploy draws the previews afresh (once per location). */
const OG_BUILD = typeof __OG_BUILD__ === 'string' ? __OG_BUILD__ : 'dev';

/**
 * The cache key of a picture drawn from data (a ranking, a certificate): the same data gives the same key, so the
 * picture is drawn once and again only when what it shows changes.
 */
export function dataKey(name: string, ...parts: unknown[]) {
  const text = JSON.stringify(parts);
  let h1 = 2166136261, h2 = 5381;
  for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = (Math.imul(h2, 33) + c) | 0; }
  return `${name}-${(h1 >>> 0).toString(36)}${(h2 >>> 0).toString(36)}-${OG_BUILD}`;
}

/** A cache key for a picture that changes only with the code: the same key until the next deploy. */
export const ogBuildKey = (name: string) => `${name}-${OG_BUILD}`;

/**
 * A page's opengraph-image through the edge cache: `export const dynamic = 'force-static'` is not honoured on
 * Cloudflare (every request drew the picture again, 1-5 s of CPU each), so each route goes through this.
 */
export async function cachedOg(
  name: string,
  props: { params: Promise<{ locale: string }> },
  render: (props: { params: Promise<{ locale: string }> }) => Promise<Response>,
): Promise<Response> {
  const locale = ogLocale((await props.params).locale);
  return cachedImage(`${name}-${locale}-${OG_BUILD}`, () => render(props));
}

// ---------- mini drawings (Satori: every multi-child div needs display:flex) ----------

export function WallGoMini({ size = 300 }: { size?: number }) {
  const cell = size / 7;
  const walls: [number, number, 'h' | 'v'][] = [[1, 2, 'v'], [2, 2, 'v'], [3, 4, 'h'], [3, 5, 'h'], [4, 1, 'h'], [4, 2, 'h'], [5, 5, 'v']];
  const pieces: [number, number, string][] = [[1, 3, '#e0283a'], [4, 4, '#6f86b8'], [5, 1, '#9aa1ad'], [2, 5, '#e0283a']];
  return (
    <div style={{ display: 'flex', position: 'relative', width: size, height: size, background: '#17181e', border: '3px solid #8d95a8', borderRadius: 10 }}>
      {Array.from({ length: 6 }).map((_, i) => <div key={`v${i}`} style={{ position: 'absolute', left: cell * (i + 1), top: 0, width: 1, height: size, background: '#2a2c35' }} />)}
      {Array.from({ length: 6 }).map((_, i) => <div key={`h${i}`} style={{ position: 'absolute', top: cell * (i + 1), left: 0, height: 1, width: size, background: '#2a2c35' }} />)}
      {walls.map(([r, c, d]) => <div key={`w${r}${c}${d}`} style={{ position: 'absolute', left: d === 'v' ? cell * c - 4 : cell * c, top: d === 'v' ? cell * r : cell * r - 4, width: d === 'v' ? 8 : cell, height: d === 'v' ? cell : 8, borderRadius: 3, background: '#e6e9f0' }} />)}
      {pieces.map(([r, c, color]) => (
        <div key={`p${r}${c}`} style={{ position: 'absolute', left: cell * c + cell * 0.18, top: cell * r + cell * 0.18, width: cell * 0.64, height: cell * 0.64, borderRadius: 999, background: color, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: cell * 0.1 }}>
          <div style={{ width: cell * 0.09, height: cell * 0.2, borderRadius: 99, background: '#fff', transform: 'rotate(-20deg)' }} />
          <div style={{ width: cell * 0.08, height: cell * 0.18, borderRadius: 99, background: '#fff', transform: 'rotate(-20deg)' }} />
        </div>
      ))}
    </div>
  );
}

export function JanggiTile({ glyph, color, size = 110, flipped = false }: { glyph: string; color: string; size?: number; flipped?: boolean }) {
  return (
    <div style={{ display: 'flex', width: size, height: size, borderRadius: size * 0.2, background: 'linear-gradient(#fffdf7, #efe5cf)', boxShadow: '0 8px 20px rgba(0,0,0,.45)', justifyContent: 'center', alignItems: 'center', transform: flipped ? 'rotate(180deg)' : 'rotate(0deg)' }}>
      <div style={{ display: 'flex', width: size * 0.84, height: size * 0.84, borderRadius: size * 0.15, border: `3px solid ${color}`, justifyContent: 'center', alignItems: 'center', fontFamily: 'Noto Serif KR', fontSize: size * 0.5, color }}>{glyph}</div>
    </div>
  );
}

export function SudokuMini({ size = 260 }: { size?: number }) {
  const digits = '8.4..2.1.7..6.9.3.5.....1.9..4...8.7..1.5...3..2..6.4.....9.2.1.6..8.4.5.7..3.1.6';
  const cell = (size - 1) / 9; // borders are inside each cell; -1px avoids float wrap
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', width: size + 8, height: size + 8, padding: 4, background: '#17201e', borderRadius: 14 }}>
      {Array.from({ length: 81 }).map((_, i) => {
        const r = Math.floor(i / 9), c = i % 9, d = digits[i];
        return <div key={i} style={{ display: 'flex', width: cell, height: cell, justifyContent: 'center', alignItems: 'center', background: r === 4 || c === 4 ? '#edf2ff' : '#fff', borderRight: c === 2 || c === 5 ? '2px solid #17201e' : '1px solid #e3e3e3', borderBottom: r === 2 || r === 5 ? '2px solid #17201e' : '1px solid #e3e3e3', fontSize: cell * 0.55, color: r === 4 && c === 4 ? '#4b7bff' : '#17201e' }}>{d === '.' ? '' : d}</div>;
      })}
    </div>
  );
}

// ---------- the one card layout: every page's preview (og 1200×630) and its JSON-LD 1:1 · 4:3 · 16:9 images ----------

/**
 * Sizes of the pictures a page offers. `og` is the link preview (KakaoTalk, Threads, Facebook); the other three go in
 * the JSON-LD `image` list, the ratios Google asks for (search thumbnails, Discover, image search).
 */
export type ThumbRatio = 'og' | '1x1' | '4x3' | '16x9' | 'tile';
export const THUMB_RATIOS: readonly ThumbRatio[] = ['og', '1x1', '4x3', '16x9', 'tile'];
export const THUMB_SIZE: Record<ThumbRatio, { width: number; height: number }> = {
  og: OG_SIZE, '1x1': { width: 1200, height: 1200 }, '4x3': { width: 1200, height: 900 }, '16x9': { width: 1200, height: 675 },
  // Only the game's drawing on its stage, no words: the picture of the game on a 나의 퍼즐 결산 card.
  tile: { width: 480, height: 480 },
};

/** What a guide, article or show page writes on a game's card in place of the game's own words. */
export type CardOver = { kicker?: string; title?: string; sub?: string; modes?: string[]; badge?: string; hot?: string | null; /** Another drawing and its colour. */ art?: React.ReactNode; accent?: string };
/** The text an override adds to a card, for loading those glyphs too. */
export const overText = (o?: CardOver) => (o ? [o.kicker, o.title, o.sub, o.badge, o.hot ?? '', ...(o.modes ?? [])].filter(Boolean).join('') : '');

/** Mixes two #rrggbb colours: t = 0 gives `a`, t = 1 gives `b`. */
export function mixHex(a: string, b: string, t: number) {
  const pa = /^#[0-9a-f]{6}$/i.test(a) ? a : '#808080', pb = /^#[0-9a-f]{6}$/i.test(b) ? b : '#808080';
  const ch = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(ch(pa, i) * (1 - t) + ch(pb, i) * t).toString(16).padStart(2, '0')).join('')}`;
}
/** Dark ink on a light colour, white on a dark one. */
const inkOn = (hex: string) => {
  const v = (i: number) => parseInt(mixHex(hex, hex, 0).slice(1 + i * 2, 3 + i * 2), 16) / 255;
  return 0.299 * v(0) + 0.587 * v(1) + 0.114 * v(2) > 0.62 ? '#14161c' : '#ffffff';
};

/** Rough width of a string in Hangul-syllable units (Latin letters are about half as wide). */
function textUnits(s: string) {
  let u = 0;
  for (const ch of s) u += /[ᄀ-ᇿ㄰-㆏가-힯㐀-鿿]/.test(ch) ? 1 : ch === ' ' ? 0.3 : /[A-Z0-9?!%&]/.test(ch) ? 0.66 : /[il.,'·:;|]/.test(ch) ? 0.3 : 0.56;
  return u;
}
/** Lines `text` takes at `size` px in a `width` px box, wrapping at spaces only (keep-all); Infinity if a word is too wide. */
function lineCount(text: string, width: number, size: number) {
  const cap = width / size;
  let lines = 1, used = 0;
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const w = textUnits(word);
    if (used === 0) used = w;
    else if (used + 0.3 + w <= cap) used += 0.3 + w;
    else { lines += 1; used = w; }
    if (w > cap) return Infinity; // keep-all never breaks inside a word
  }
  return lines;
}
/** The biggest font size from `max` down to `min` at which `text` fits `width` in at most `lines` lines. */
export function fitFont(text: string, width: number, max: number, min: number, lines: number) {
  for (let f = max; f > min; f -= 2) if (lineCount(text, width * 0.94, f) <= lines) return f;
  return min;
}

/** The PUZZLTHINK mark: the site's red stone with two eyes (the app icon), and the wordmark. */
export function PtMark({ size = 30, color = '#f2f4f8' }: { size?: number; color?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: size * 0.34 }}>
      <div style={{ display: 'flex', position: 'relative', width: size, height: size, borderRadius: 999, background: 'linear-gradient(160deg, #ff4b55, #d61f2e)', boxShadow: '0 2px 6px rgba(0,0,0,0.35)' }}>
        <div style={{ position: 'absolute', left: size * 0.41, top: size * 0.3, width: size * 0.14, height: size * 0.28, borderRadius: 99, background: '#fff', transform: 'rotate(-28deg)' }} />
        <div style={{ position: 'absolute', left: size * 0.66, top: size * 0.27, width: size * 0.14, height: size * 0.28, borderRadius: 99, background: '#fff', transform: 'rotate(-28deg)' }} />
      </div>
      <div style={{ display: 'flex', fontSize: size * 0.78, fontWeight: 900, letterSpacing: -0.5, color }}>PUZZLTHINK</div>
    </div>
  );
}

export type CardProps = {
  kicker: string; title: string; sub: string; modes: string[]; accent: string; glow: string; art: React.ReactNode;
  /** Yellow "요즘 인기" chip next to the kicker. */
  hot?: string | null;
  /** A short word on the art's corner ("공략", "게임 이론"), so a guide or an article reads as one even as a tiny thumbnail. */
  badge?: string;
  /** The art's natural box in px (its larger side); the card scales it to the stage. */
  artBox?: number;
  ratio?: ThumbRatio;
  over?: CardOver;
};

/** A short word on the art's corner, white pill. */
function CardBadge({ text, size }: { text?: string; size: number }) {
  if (!text) return null;
  return <div style={{ display: 'flex', position: 'absolute', left: size * 0.5, top: size * 0.5, padding: `${size * 0.16}px ${size * 0.42}px`, borderRadius: 999, background: '#ffffff', color: '#14161c', fontSize: size, fontWeight: 900, letterSpacing: -1, boxShadow: '0 6px 18px rgba(0,0,0,0.35)' }}>{text}</div>;
}

/** The art scaled from its natural box to `box` px, centred in its parent. */
function CardArt({ art, box, artBox }: { art: React.ReactNode; box: number; artBox: number }) {
  return (
    <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ display: 'flex', transform: `scale(${(box / artBox).toFixed(3)})` }}>{art}</div>
    </div>
  );
}

/**
 * The card every preview uses. The game's own drawing sits big on a stage in the game's colour, centred, so a
 * square centre crop (Google's mobile thumbnail, about 100 px) is the drawing itself. On the wide sizes the title
 * and the kicker stand on the left, the hook and the mode chips on the right; on the square and 4:3 sizes the
 * stage fills the picture and the title runs along the bottom.
 */
export function ThumbCard(props: CardProps) {
  const { kicker, title, sub, modes, accent, glow, art, hot, badge, artBox = 420, ratio = 'og' } = { ...props, ...props.over } as CardProps;
  const { width: W, height: H } = THUMB_SIZE[ratio];
  const stage = `radial-gradient(circle at 50% 32%, ${mixHex(accent, '#ffffff', 0.1)}, ${mixHex(accent, '#0b0c10', 0.3)} 52%, ${mixHex(accent, '#0b0c10', 0.72)} 100%)`;
  const chipInk = inkOn(accent);
  if (ratio === 'tile') return <div style={{ display: 'flex', position: 'relative', width: W, height: H, background: stage, fontFamily: 'Noto Sans KR', color: '#f4f6fa', overflow: 'hidden' }}><CardArt art={art} artBox={artBox} box={W * 0.88} /></div>;
  if (ratio === '1x1' || ratio === '4x3') {
    const sq = ratio === '1x1';
    const band = sq ? 250 : 210, one = fitFont(title, W - 120, sq ? 132 : 112, 60, 1);
    const tSize = one > 60 ? one : fitFont(title, W - 120, 72, 48, 2); // a long title takes two smaller lines
    return (
      <div style={{ display: 'flex', position: 'relative', width: W, height: H, background: stage, fontFamily: 'Noto Sans KR', color: '#f4f6fa', overflow: 'hidden' }}>
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: H - band + 30 }}>
          <CardArt art={art} artBox={artBox} box={sq ? 760 : 580} />
          <CardBadge text={badge} size={sq ? 56 : 46} />
        </div>
        <div style={{ display: 'flex', position: 'absolute', left: 0, bottom: 0, width: W, height: band + 90, backgroundImage: 'linear-gradient(to bottom, rgba(8,9,13,0), rgba(8,9,13,0.82) 45%, rgba(8,9,13,0.92))' }} />
        <div style={{ display: 'flex', flexDirection: 'column', position: 'absolute', left: 60, right: 60, bottom: sq ? 52 : 40 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ display: 'flex', padding: '6px 16px', borderRadius: 999, background: accent, color: chipInk, fontSize: sq ? 30 : 26, fontWeight: 900 }}>{kicker}</div>
            {hot ? <div style={{ display: 'flex', padding: '6px 14px', borderRadius: 999, background: '#ffcc33', color: '#241a00', fontSize: sq ? 30 : 26, fontWeight: 900 }}>{hot}</div> : null}
          </div>
          <div style={{ display: 'block', fontSize: tSize, fontWeight: 900, letterSpacing: -3, lineHeight: 1.1, marginTop: 10, wordBreak: 'keep-all', lineClamp: 2, maxHeight: tSize * 1.1 * 2, overflow: 'hidden' }}>{title}</div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
            <div style={{ display: 'block', width: W - 420, fontSize: fitFont(sub, W - 420, 34, 24, 1), fontWeight: 400, color: 'rgba(244,246,250,0.82)', wordBreak: 'keep-all', lineClamp: 1, maxHeight: 48, overflow: 'hidden' }}>{sub}</div>
            <PtMark size={sq ? 34 : 30} />
          </div>
        </div>
      </div>
    );
  }

  const S = ratio === '16x9' ? 600 : 560;
  const sx = (W - S) / 2, sy = (H - S) / 2;
  const col = sx - 40 - 24;
  const tLines = title.length > 16 ? 4 : title.length > 8 ? 3 : 2, tSize = fitFont(title, col, 92, 38, tLines);
  const subSize = fitFont(sub, col, 34, 22, 5);
  return (
    <div style={{ display: 'flex', position: 'relative', width: W, height: H, background: '#0b0c10', backgroundImage: `radial-gradient(ellipse 48% 70% at 50% 50%, ${glow}, rgba(11,12,16,0) 72%)`, fontFamily: 'Noto Sans KR', color: '#f2f4f8', overflow: 'hidden' }}>
      <div style={{ display: 'flex', position: 'absolute', left: sx, top: sy, width: S, height: S, borderRadius: 44, background: stage, border: `3px solid ${mixHex(accent, '#ffffff', 0.35)}`, boxShadow: `0 24px 60px rgba(0,0,0,0.55), 0 0 80px ${glow}`, overflow: 'hidden' }}>
        <CardArt art={art} artBox={artBox} box={S * 0.84} />
        <CardBadge text={badge} size={40} />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', position: 'absolute', left: 40, top: 36, width: col, height: H - 72 }}>
        <PtMark size={28} />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', padding: '5px 12px', borderRadius: 10, border: `2px solid ${accent}`, color: accent, fontSize: 19, fontWeight: 900, lineHeight: 1.25, wordBreak: 'keep-all' }}>{kicker}</div>
            {hot ? <div style={{ display: 'flex', padding: '5px 12px', borderRadius: 10, background: '#ffcc33', color: '#241a00', fontSize: 19, fontWeight: 900 }}>{hot}</div> : null}
          </div>
          <div style={{ display: 'block', fontSize: tSize, fontWeight: 900, letterSpacing: tSize > 60 ? -3 : -1.5, lineHeight: 1.08, marginTop: 14, wordBreak: 'keep-all', lineClamp: tLines, maxHeight: tSize * 1.08 * tLines, overflow: 'hidden' }}>{title}</div>
        </div>
        <div style={{ display: 'flex', fontSize: 18, color: 'rgba(242,244,248,0.42)' }}>puzzlthink.com</div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', position: 'absolute', right: 40, top: 36, width: col, height: H - 72 }}>
        <div style={{ display: 'block', fontSize: subSize, fontWeight: 900, lineHeight: 1.3, letterSpacing: -0.5, color: 'rgba(242,244,248,0.92)', wordBreak: 'keep-all', lineClamp: 6, maxHeight: subSize * 1.3 * 6, overflow: 'hidden' }}>{sub}</div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 10, marginTop: 26 }}>
          {modes.slice(0, 3).map((m, i) => <div key={m} style={{ display: 'flex', padding: '8px 16px', borderRadius: 12, fontSize: 21, fontWeight: 900, background: i === 0 ? accent : 'rgba(255,255,255,0.09)', color: i === 0 ? chipInk : '#e6e9ef', border: i === 0 ? 'none' : '1px solid rgba(255,255,255,0.14)' }}>{m}</div>)}
        </div>
      </div>
    </div>
  );
}

/** A game's card (most games): see ThumbCard. */
export function GameOgCard(props: Omit<CardProps, 'hot'>) {
  return <ThumbCard {...props} />;
}

/** Text that a card draws, for loading just those glyphs. */
export const ogText = (c: { kicker: string; title: string; sub: string; modes: string[] }, extra = '') => `PUZZLTHINK puzzlthink.com${c.kicker}${c.title}${c.sub}${c.modes.join('')}${extra}`;

type OgCopy = { kicker: string; title: string; sub: string; modes: string[] };
type OgParams = { params: Promise<{ locale: string }> };

/**
 * A game card's `render` from its copy and its art: what each opengraph-image file exports, so the page preview,
 * the JSON-LD sizes and the guide/article cards (`over`) are all drawn from it.
 */
export function cardRender(copy: { ko: OgCopy; en: OgCopy }, look: { accent: string; glow: string; art: () => React.ReactNode; artBox?: number; glyphs?: string }) {
  return async function render({ params }: OgParams, ratio: ThumbRatio = 'og', over?: CardOver) {
    const c = copy[ogLocale((await params).locale)];
    const fonts = await fontsFor(overText(over) + ogText(c, look.glyphs ?? '0123456789'));
    return new ImageResponse(<ThumbCard ratio={ratio} over={over} {...c} accent={look.accent} glow={look.glow} artBox={look.artBox} art={look.art()} />, { ...THUMB_SIZE[ratio], fonts });
  };
}

// ---------- trending cards (벽바둑 · 벽바둑 II · 슬리더링크) ----------

/** The card of a game people are coming for right now: ThumbCard with the yellow "요즘 인기" chip. */
export function TrendOgCard(props: CardProps & { hot: string }) {
  return <ThumbCard {...props} />;
}

/**
 * The Christmas-theme board: cream board, the game's own rounded numerals, the finished
 * loop as a lit fairy-light garland and a star on top. One inline SVG.
 */
export function SlitherXmasBoardArt({ size = 430 }: { size?: number }) {
  const bulbs = ['#ff4d5e', '#ffc23d', '#46b4ff', '#ff86c8', '#7be07f'];
  const mids = SL_LOOP.map(([h, r, c]) => ({ x: h ? c + 1 : c + 0.5, y: h ? r + 0.5 : r + 1, k: bulbIndex(!!h, r, c, bulbs.length) }));
  return (
    <div style={{ display: 'flex', padding: 14, borderRadius: 22, background: 'linear-gradient(135deg, #1e6b47, #123528 55%, #1e6b47)', boxShadow: '0 0 60px rgba(255,194,61,0.25)' }}>
      <svg width={size} height={size} viewBox="0 0 8 8">
        <defs>
          <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fffaf0" /><stop offset="0.5" stopColor="#fffaf0" /><stop offset="1" stopColor="#eef5f3" /></linearGradient>
          {bulbs.map((c, i) => <radialGradient key={c} id={`g${i}`}><stop offset="0" stopColor={c} stopOpacity={0.75} /><stop offset="0.45" stopColor={c} stopOpacity={0.28} /><stop offset="1" stopColor={c} stopOpacity={0} /></radialGradient>)}
          <radialGradient id="star"><stop offset="0" stopColor="#ffe27a" stopOpacity={0.85} /><stop offset="1" stopColor="#ffe27a" stopOpacity={0} /></radialGradient>
        </defs>
        <rect width={8} height={8} fill="url(#bg)" />
        {SL_CLUES.flatMap((row, r) => [...row].map((ch, c) => ch === '.' ? null : (
          <path key={`n${r}${c}`} d={CUTE_DIGITS[Number(ch)]} transform={`translate(${c + 1} ${r + 1})`} fill="none" stroke="#23935c" strokeWidth={DIGIT_PEN} strokeLinecap="round" strokeLinejoin="round" />
        )))}
        {SL_LOOP.map(([h, r, c], i) => <line key={`l${i}`} x1={c + 0.5} y1={r + 0.5} x2={h ? c + 1.5 : c + 0.5} y2={h ? r + 0.5 : r + 1.5} stroke="#1e6b47" strokeWidth={0.1} strokeLinecap="round" />)}
        {mids.map((m, i) => <circle key={`h${i}`} cx={m.x} cy={m.y} r={0.3} fill={`url(#g${m.k})`} />)}
        {mids.map((m, i) => <circle key={`b${i}`} cx={m.x} cy={m.y} r={0.08} fill={bulbs[m.k]} stroke="#ffffff" strokeWidth={0.018} />)}
        {Array.from({ length: 64 }, (_, i) => <circle key={`d${i}`} cx={(i % 8) + 0.5} cy={Math.floor(i / 8) + 0.5} r={0.07} fill="#2c5747" />)}
        <circle cx={2} cy={0.5} r={0.6} fill="url(#star)" />
        <path d={starPath(0.38, 0.46)} transform="translate(2 0.5)" fill="#ffd34d" stroke="#c98a00" strokeWidth={0.03} strokeLinejoin="round" />
      </svg>
    </div>
  );
}

/**
 * The same board in the Galaxy look: deep space with nebulae, neon numbers, a beam of light set with stars and a ringed
 * planet on top. One inline SVG.
 */
export function SlitherGalaxyBoardArt({ size = 430 }: { size?: number }) {
  const loop = SL_LOOP.map(([h, r, c]) => `M${c + 0.5} ${r + 0.5}${h ? 'h1' : 'v1'}`).join('');
  const digits = SL_CLUES.flatMap((row, r) => [...row].flatMap((ch, c) => (ch === '.' ? [] : [{ k: `${r}${c}`, d: CUTE_DIGITS[Number(ch)], at: `translate(${c + 1} ${r + 1})` }])));
  const ring = (half: 0 | 1) => [['#2a0f5c', 0.13], ['#ff9bee', 0.085]].map(([stroke, w]) => <path key={stroke} transform="translate(2 0.53) rotate(-14)" d={`M-.5 0A.5 .15 0 0 ${half} .5 0`} fill="none" stroke={stroke as string} strokeWidth={w as number} strokeLinecap="round" />);
  return (
    <div style={{ display: 'flex', padding: 12, borderRadius: 24, background: 'linear-gradient(135deg, #ff9bee, #7a3df0 45%, #4fd6ff)', boxShadow: '0 0 70px rgba(214,70,255,0.45)' }}>
      <svg width={size} height={size} viewBox="0 0 8 8">
        <defs>
          <linearGradient id="gbg" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0" stopColor="#1f0d52" /><stop offset="0.5" stopColor="#120736" /><stop offset="1" stopColor="#0a0524" /></linearGradient>
          <radialGradient id="gn1"><stop offset="0" stopColor="#ec3ace" stopOpacity={0.55} /><stop offset="1" stopColor="#ec3ace" stopOpacity={0} /></radialGradient>
          <radialGradient id="gn2"><stop offset="0" stopColor="#18bed6" stopOpacity={0.45} /><stop offset="1" stopColor="#18bed6" stopOpacity={0} /></radialGradient>
          {GEMS.map((c, i) => <radialGradient key={c} id={`gg${i}`}><stop offset="0" stopColor={c} stopOpacity={0.8} /><stop offset="1" stopColor={c} stopOpacity={0} /></radialGradient>)}
          <radialGradient id="gp" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stopColor="#fff6cf" /><stop offset="0.5" stopColor="#ffc23d" /><stop offset="1" stopColor="#c2560a" /></radialGradient>
        </defs>
        <rect width={8} height={8} rx={0.2} fill="url(#gbg)" />
        <circle cx={7.6} cy={0.3} r={4} fill="url(#gn1)" /><circle cx={0.3} cy={7.8} r={3.8} fill="url(#gn2)" />
        {digits.map((n) => <path key={`n${n.k}`} d={n.d} transform={n.at} fill="none" stroke={GALAXY.num} strokeWidth={DIGIT_PEN} strokeLinecap="round" strokeLinejoin="round" />)}
        <path d={loop} fill="none" stroke={GALAXY.glow} strokeOpacity={0.34} strokeWidth={0.28} strokeLinecap="round" />
        <path d={loop} fill="none" stroke={GALAXY.line} strokeWidth={0.1} strokeLinecap="round" />
        {SL_LOOP.map(([h, r, c], i) => {
          const x = h ? c + 1 : c + 0.5, y = h ? r + 0.5 : r + 1, k = bulbIndex(!!h, r, c, GEMS.length);
          return <g key={`s${i}`}><circle cx={x} cy={y} r={0.32} fill={`url(#gg${k})`} /><path d={glintPath(0.19, 0.9)} transform={`translate(${x} ${y})`} fill="#ffffff" stroke={GEMS[k]} strokeWidth={0.025} /></g>;
        })}
        {Array.from({ length: 64 }, (_, i) => <circle key={`d${i}`} cx={(i % 8) + 0.5} cy={Math.floor(i / 8) + 0.5} r={0.055} fill={GALAXY.dot} />)}
        <circle cx={2} cy={0.5} r={0.75} fill="url(#gg0)" />
        {ring(1)}<circle cx={2} cy={0.5} r={0.33} fill="url(#gp)" />{ring(0)}
      </svg>
    </div>
  );
}

/** The season right now, for pictures drawn on request (their cache keys carry it, so they change over with it). */
export const ogSeason = () => seasonAt(Date.now());
/** 슬리더링크's board in the season's look; the show's lilac board out of season. */
export const SlitherSeasonArt = ({ size }: { size?: number }) => {
  const season = ogSeason();
  return season === 'christmas' ? <SlitherXmasBoardArt size={size} /> : season === 'galaxy' ? <SlitherGalaxyBoardArt size={size} /> : <SlitherBoardArt size={size} />;
};

export const trendText = (c: { kicker: string; hot: string; title: string; sub: string; modes: string[] }) => `PUZZLTHINK puzzlthink.com${c.kicker}${c.hot}${c.title}${c.sub}${c.modes.join('')}`;

type WgPiece = { r: number; c: number; p: 0 | 1 | 2; shape?: 'circle' | 'square' };
const WG_COLOR = ['#e0283a', '#6f86b8', '#a3a9b5'];
const WG_TINT = ['rgba(224,40,58,0.30)', 'rgba(111,134,184,0.32)', 'rgba(163,169,181,0.22)'];

/**
 * A 벽바둑 game in progress: two corners already walled off and tinted as someone's ground, pieces with the
 * eyes, a few loose walls. `variant` 2 draws 벽바둑 II's square and round pieces.
 */
export function WallGoBoardArt({ size = 440, variant = 1 }: { size?: number; variant?: 1 | 2 }) {
  const n = 7, cell = size / n;
  const owned: [number, number, 0 | 1][] = [];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) owned.push([r, c, 0]);
  for (let r = 4; r < 7; r++) for (let c = 4; c < 7; c++) owned.push([r, c, 1]);
  // [row, col, dir]: 'v' = wall on the left edge of (row, col); 'h' = wall on the top edge.
  const walls: [number, number, 'h' | 'v'][] = [
    [0, 3, 'v'], [1, 3, 'v'], [2, 3, 'v'], [3, 0, 'h'], [3, 1, 'h'], [3, 2, 'h'],
    [4, 4, 'v'], [5, 4, 'v'], [6, 4, 'v'], [4, 4, 'h'], [4, 5, 'h'], [4, 6, 'h'],
    [2, 5, 'h'], [3, 2, 'v'], [1, 5, 'v'],
  ];
  const pieces: WgPiece[] = variant === 2
    ? [{ r: 1, c: 1, p: 0, shape: 'square' }, { r: 2, c: 0, p: 0, shape: 'circle' }, { r: 5, c: 5, p: 1, shape: 'square' }, { r: 4, c: 6, p: 1, shape: 'circle' }, { r: 3, c: 4, p: 2, shape: 'square' }, { r: 1, c: 4, p: 2, shape: 'circle' }]
    : [{ r: 1, c: 1, p: 0 }, { r: 2, c: 0, p: 0 }, { r: 5, c: 5, p: 1 }, { r: 4, c: 6, p: 1 }, { r: 3, c: 4, p: 2 }, { r: 1, c: 4, p: 2 }];
  return (
    <div style={{ display: 'flex', padding: 14, borderRadius: 18, background: 'linear-gradient(135deg, #3a3d47, #1c1e24 55%, #33363f)' }}>
      <div style={{ display: 'flex', position: 'relative', width: size, height: size, background: '#15161b' }}>
        {owned.map(([r, c, p]) => <div key={`o${r}${c}`} style={{ position: 'absolute', left: cell * c, top: cell * r, width: cell, height: cell, background: WG_TINT[p] }} />)}
        {Array.from({ length: n - 1 }).map((_, i) => <div key={`v${i}`} style={{ position: 'absolute', left: cell * (i + 1), top: 0, width: 1, height: size, background: 'rgba(255,255,255,0.09)' }} />)}
        {Array.from({ length: n - 1 }).map((_, i) => <div key={`h${i}`} style={{ position: 'absolute', top: cell * (i + 1), left: 0, height: 1, width: size, background: 'rgba(255,255,255,0.09)' }} />)}
        {walls.map(([r, c, d]) => <div key={`w${r}${c}${d}`} style={{ position: 'absolute', left: d === 'v' ? cell * c - 5 : cell * c + 2, top: d === 'v' ? cell * r + 2 : cell * r - 5, width: d === 'v' ? 10 : cell - 4, height: d === 'v' ? cell - 4 : 10, borderRadius: 4, background: '#f1f3f7' }} />)}
        {pieces.map(({ r, c, p, shape = 'circle' }) => (
          <div key={`p${r}${c}`} style={{ position: 'absolute', left: cell * c + cell * 0.15, top: cell * r + cell * 0.15, width: cell * 0.7, height: cell * 0.7, borderRadius: shape === 'square' ? cell * 0.14 : 999, background: WG_COLOR[p], display: 'flex', justifyContent: 'center', alignItems: 'center', gap: cell * 0.1 }}>
            <div style={{ width: cell * 0.1, height: cell * 0.22, borderRadius: 99, background: '#fff' }} />
            <div style={{ width: cell * 0.1, height: cell * 0.22, borderRadius: 99, background: '#fff' }} />
          </div>
        ))}
      </div>
    </div>
  );
}

// A 7×7-cell board with one answer (generatePuzzle(8, 42)); the loop is drawn most of the way round.
const SL_CLUES = ['.23..31', '2210..2', '.1..1..', '23322.1', '2......', '3..13..', '..3.310'];
// Loop edges in drawing order: [horizontal ? 1 : 0, row, col] (dot coordinates).
const SL_LOOP: [number, number, number][] = [[1,0,0],[1,0,1],[1,0,2],[0,0,3],[1,1,2],[1,1,1],[0,1,1],[0,2,1],[0,3,1],[1,4,1],[0,3,2],[1,3,2],[0,3,3],[1,4,3],[1,4,4],[0,3,5],[0,2,5],[0,1,5],[0,0,5],[1,0,5],[0,0,6],[0,1,6],[1,2,6],[0,2,7],[0,3,7],[0,4,7],[1,5,6],[1,5,5],[1,5,4],[0,5,4],[1,6,4],[0,6,5],[1,7,4],[1,7,3],[0,6,3],[1,6,2],[0,6,2],[1,7,1],[1,7,0],[0,6,0],[1,6,0],[0,5,1],[1,5,0],[0,4,0],[0,3,0],[0,2,0],[0,1,0],[0,0,0]];

/** Slitherlink board with the loop being drawn: lilac screen, violet dots and numbers, a bright pink line. */
export function SlitherBoardArt({ size = 430, drawn = 38 }: { size?: number; drawn?: number }) {
  const cells = 7, pad = size * 0.06, step = (size - pad * 2) / cells;
  const at = (v: number) => pad + v * step;
  const line = SL_LOOP.slice(0, drawn);
  const tip = (() => {
    const [h, r, c] = line[line.length - 1], [h2, r2, c2] = SL_LOOP[drawn % SL_LOOP.length];
    const a = h ? [[r, c], [r, c + 1]] : [[r, c], [r + 1, c]];
    const b = h2 ? [[r2, c2], [r2, c2 + 1]] : [[r2, c2], [r2 + 1, c2]];
    return a.find(([y, x]) => b.some(([y2, x2]) => y === y2 && x === x2)) ?? a[1];
  })();
  return (
    <div style={{ display: 'flex', padding: 14, borderRadius: 18, background: 'linear-gradient(135deg, #4a4652, #2a2731 55%, #46424e)' }}>
      <div style={{ display: 'flex', position: 'relative', width: size, height: size, background: '#ecebff' }}>
        {SL_CLUES.flatMap((row, r) => [...row].map((ch, c) => ch === '.' ? null : (
          <div key={`n${r}${c}`} style={{ display: 'flex', position: 'absolute', left: at(c), top: at(r), width: step, height: step, alignItems: 'center', justifyContent: 'center', fontSize: step * 0.56, fontWeight: 900, color: '#4b37b8' }}>{ch}</div>
        )))}
        {line.map(([h, r, c], i) => <div key={`l${i}`} style={{ position: 'absolute', left: at(c) - 4, top: at(r) - 4, width: h ? step + 8 : 8, height: h ? 8 : step + 8, borderRadius: 6, background: '#ff3d7f' }} />)}
        {Array.from({ length: (cells + 1) ** 2 }, (_, i) => <div key={`d${i}`} style={{ position: 'absolute', left: at(i % (cells + 1)) - 5, top: at(Math.floor(i / (cells + 1))) - 5, width: 10, height: 10, borderRadius: 10, background: '#4b37b8' }} />)}
        <div style={{ position: 'absolute', left: at(tip[1]) - 13, top: at(tip[0]) - 13, width: 26, height: 26, borderRadius: 26, background: '#ffffff', border: '6px solid #ff3d7f', boxShadow: '0 0 18px rgba(255,61,127,0.9)' }} />
      </div>
    </div>
  );
}
