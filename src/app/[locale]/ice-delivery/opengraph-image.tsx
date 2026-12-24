import { ImageResponse } from 'next/og';
import { GameOgCard, OG_SIZE, fontsFor, ogLocale, ogText, cachedOg, THUMB_SIZE, overText, type CardOver, type ThumbRatio } from '@/lib/og';
import { THEME } from '@/components/iceDelivery/theme';
import { toDataUrl } from '@/components/iceDelivery/art';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = "PUZZLTHINK Santa's Ice Delivery";

const COPY = {
  ko: { kicker: 'PUZZLTHINK ORIGINAL · 크리스마스', title: '산타의 빙판 배달', sub: '한 번 밀면 쭉 미끄러지는 산타로 모든 집에 선물 배달', modes: ['매일 33곳 배달길', '우주산타', '연습 · 튜토리얼'] },
  en: { kicker: 'PUZZLTHINK ORIGINAL · CHRISTMAS', title: "Santa's Ice Delivery", sub: 'One push and Santa slides all the way: get a present to every house', modes: ['33 houses a day', 'Space Santa', 'Practice · Tutorial'] },
};
const ACCENT = '#ff5a5f';
// the tutorial's thin-ice board, delivered: left, down, up, right
const W = 5, CELLS = '..X.H' + '....T' + '.....' + 'H....' + '..T..';
const TRAIL: [number, number, number, number][] = [[1, 0, 0, 0], [0, 0, 0, 2], [0, 2, 0, 0], [0, 0, 3, 0]];

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  const fonts = await fontsFor(overText(over) + ogText(c, ''));
  const cell = 74, pad = 16, side = W * cell;
  const img = (svg: string, x: number, y: number, w: number) => <img alt="" src={toDataUrl(svg)} width={w} height={w} style={{ position: 'absolute', left: x, top: y }} />;
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...c} accent={ACCENT} glow="rgba(159,227,255,0.3)" art={
      <div style={{ display: 'flex', position: 'relative', width: side + pad * 2, height: side + pad * 2 }}>
        <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: side + pad * 2, height: side + pad * 2, borderRadius: 28, background: '#8fbde0', boxShadow: '0 0 50px rgba(159,227,255,0.3)' }} />
        <div style={{ display: 'flex', position: 'absolute', left: pad, top: pad, width: side, height: side, borderRadius: 18, background: 'linear-gradient(135deg, #f4fbff 0%, #c9e2f5 100%)' }} />
        <div style={{ display: 'flex', position: 'absolute', left: pad + 2 * cell + 6, top: pad + 6, width: cell - 12, height: cell - 12, borderRadius: 14, background: '#0f2c4c' }} />
        {TRAIL.map(([x1, y1, x2, y2], i) => {
          const x = pad + Math.min(x1, x2) * cell + cell / 2 - 5, y = pad + Math.min(y1, y2) * cell + cell / 2 - 5;
          return <div key={i} style={{ display: 'flex', position: 'absolute', left: x, top: y, width: Math.abs(x2 - x1) * cell + 10, height: Math.abs(y2 - y1) * cell + 10, borderRadius: 999, background: '#ffffff', boxShadow: '0 0 14px #9fe3ff', opacity: 0.5 + i * 0.15 }} />;
        })}
        {CELLS.split('').map((ch, i) => {
          const x = pad + (i % W) * cell, y = pad + Math.floor(i / W) * cell;
          if (ch === 'T') return <div key={i} style={{ display: 'flex' }}>{img(THEME.obstacle('snow', i % 3, `og-t${i}`), x - 8, y - 14, cell + 16)}</div>;
          if (ch === 'H') return <div key={i} style={{ display: 'flex' }}>{img(THEME.house('snow', true, i % 3, `og-h${i}`), x - 6, y - 10, cell + 12)}</div>;
          return null;
        })}
        {img(THEME.courier('front', 'up', 'happy', 'snow', 'og-s'), pad + 3 * cell - 6, pad - 12, cell + 12)}
        {img(THEME.helper('cheer', 'og-r'), side - 40, side - 30, 110)}
      </div>
    } />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('ice-delivery', props, render);
}
