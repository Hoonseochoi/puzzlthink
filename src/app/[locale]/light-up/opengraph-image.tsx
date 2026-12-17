import { ImageResponse } from 'next/og';
import { WHITE, generate, litCells } from '@/lib/lightup';
import { GameOgCard, OG_SIZE, fontsFor, ogLocale, ogText, cachedOg, THUMB_SIZE, overText, type CardOver, type ThumbRatio } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Light Up (Akari)';

const COPY = {
  ko: { kicker: 'LIGHT UP · AKARI', title: '라이트업', sub: '전구로 모든 칸을 밝혀요, 서로 비추지 않게', modes: ['쉬움 7×7', '보통 10×10', '어려움 14×14'] },
  en: { kicker: 'LIGHT UP · AKARI', title: 'Light Up', sub: 'Light every cell; no bulb may shine on another', modes: ['Easy 7×7', 'Normal 10×10', 'Hard 14×14'] },
};

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  // The home card's board (7×7, fixed seed), solved: black cells with their numbers, lamp stones, every white cell lit.
  const n = 7, { cells, answer } = generate(n, 20271217);
  const lit = litCells({ size: n, cells }, answer);
  const fonts = await fontsFor(overText(over) + ogText(c, cells.filter((v) => v >= 0).join('')));
  const cell = 54;
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...c} accent="#ffd45e" glow="rgba(255,212,94,0.26)" art={
      <div style={{ display: 'flex', flexDirection: 'column', padding: 8, borderRadius: 22, background: '#0b0c12', border: '4px solid #ffd45e' }}>
        {Array.from({ length: n }, (_, r) => (
          <div key={r} style={{ display: 'flex' }}>
            {Array.from({ length: n }, (_, col) => {
              const i = r * n + col, v = cells[i];
              const black = v !== WHITE;
              return (
                <div key={col} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: cell, height: cell, padding: 2 }}>
                  <div style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', width: cell - 4, height: cell - 4, borderRadius: 9,
                    background: black ? '#14161e' : lit[i] ? '#6b5a2a' : '#1f2335', color: '#ffd45e', fontSize: 28, fontWeight: 900,
                  }}>
                    {black && v >= 0 ? String(v) : null}
                    {answer[i] ? <div style={{ display: 'flex', width: 34, height: 34, borderRadius: 999, backgroundImage: 'radial-gradient(circle at 35% 30%, #ffffff, #eeebe4 62%, #bdb8ad)', boxShadow: '0 0 18px 6px rgba(255,212,94,0.55)' }} /> : null}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    } />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('light-up', props, render);
}
