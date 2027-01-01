import { cardImage } from '@/lib/cardImage';
import { GameOgCard, OG_SIZE, fontsFor, ogLocale, ogText, cachedOg, THUMB_SIZE, overText, type CardOver, type ThumbRatio } from '@/lib/og';
import { PALETTES, SPACE, painterSvg, toDataUrl } from '@/components/paintIt/look';
import { galaxySvg } from '@/components/paintIt/art';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Paint it';

const COPY = {
  ko: { kicker: 'PUZZLTHINK ORIGINAL · 은하 색칠 퍼즐', title: 'Paint it', sub: '한 번 밀어 쭉 칠하고, 빈 칸을 모두 은하로 물들여요', modes: ['매일 새 별 33개', '두 색 은하 판', '연습 · 튜토리얼'] },
  en: { kicker: 'PUZZLTHINK ORIGINAL · GALAXY PAINT PUZZLE', title: 'Paint it', sub: 'One push paints the whole lane. Color every cell into a galaxy', modes: ['33 new stars a day', 'Two-color Galaxy', 'Practice · Tutorial'] },
};
const ACCENT = '#b06bff';
// a ring of cells around a galaxy: three sides painted, the last one still bare
const N = 5, C = 72, P = 20, S = N * C + P * 2;
const X = (i: number) => P + i * C;
function boardSvg() {
  const [a, b, c] = PALETTES[0].paint, star = (x: number, y: number) => `<path d="M${X(x) + 36} ${X(y) + 25}q0 11 11 11q-11 0 -11 11q0 -11 -11 -11q11 0 11 -11z" fill="${SPACE.star}" opacity=".8"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S + 10}"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${S}" y2="${S}"><stop offset="0" stop-color="${a}"/><stop offset=".5" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>`
    + `<rect y="10" width="${S}" height="${S}" rx="34" fill="#2b2d52"/><rect width="${S}" height="${S}" rx="34" fill="#8c92c8"/><rect y="3" width="${S}" height="${S - 3}" rx="34" fill="#5d6190"/>`
    + `<rect x="${P}" y="${P}" width="${N * C}" height="${N * C}" rx="18" fill="${SPACE.bare}"/>`
    + `<path d="M${X(0) + 36} ${X(0) + 36}H${X(4) + 36}V${X(4) + 36}H${X(0) + 36}" fill="none" stroke="url(#g)" stroke-width="${C}" stroke-linejoin="round" stroke-linecap="round"/>`
    + star(0, 1) + star(0, 2) + star(0, 3)
    + `<rect x="${X(1)}" y="${X(1)}" width="${C * 3}" height="${C * 3}" rx="6" fill="#8c92c8"/><rect x="${X(1)}" y="${X(1) + 3}" width="${C * 3}" height="${C * 3 - 3}" rx="6" fill="#5d6190"/><rect x="${X(1) + 7}" y="${X(1) + 7}" width="${C * 3 - 14}" height="${C * 3 - 14}" rx="14" fill="${PALETTES[0].deep}"/></svg>`;
}

/** What each card size scales a drawing to (CardArt in src/lib/og.tsx). Drawn at that size: an SVG inside a scaled box is cut to its unscaled place. */
const BOX: Record<ThumbRatio, number> = { tile: 420, og: 470.4, '16x9': 504, '1x1': 760, '4x3': 580 };

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  const fonts = await fontsFor(overText(over) + ogText(c, ''));
  const k = BOX[ratio] / 440, px = (n: number) => Math.round(n * k);
  const img = (svg: string, x: number, y: number, w: number, h = w) => <img alt="" src={toDataUrl(svg)} width={px(w)} height={px(h)} style={{ position: 'absolute', left: px(x), top: px(y) }} />;
  return cardImage(
    <GameOgCard ratio={ratio} over={over} {...c} accent={ACCENT} glow="rgba(176,107,255,0.38)" artBox={BOX[ratio]} art={
      <div style={{ display: 'flex', position: 'relative', width: px(S), height: px(S + 10) }}>
        {img(boardSvg(), 0, 0, S, S + 10)}
        {img(galaxySvg(1, true, 'og', false), X(1) - 8, X(1) - 8, C * 3 + 16)}
        {img(painterSvg({ eyes: 'happy', color: PALETTES[0].paint[0], p: 'ogp' }), X(0) - 16, X(4) - 54, 104, 133)}
      </div>
    } />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('paint-it', props, render);
}
