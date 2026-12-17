import { ImageResponse } from 'next/og';
import { generate } from '@/lib/hitori';
import { GameOgCard, OG_SIZE, fontsFor, ogLocale, ogText, cachedOg, THUMB_SIZE, overText, type CardOver, type ThumbRatio } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Hitori';

const COPY = {
  ko: { kicker: 'HITORI · 숫자 혼자 남기기', title: '히토리', sub: '겹치는 숫자는 바둑알로 덮고, 남은 칸은 하나로', modes: ['새로운 맵', '맵 뺏기', '친구 2~4명'] },
  en: { kicker: 'HITORI', title: 'Hitori', sub: 'Cover the repeats; keep the rest in one piece', modes: ['New maps', 'Steal maps', 'Friends 2–4'] },
};

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  // The home card's board (6×6, fixed seed), solved: covered numbers under black stones, the rest ringed.
  const n = 6, { grid, answer } = generate(n, 20271216);
  const fonts = await fontsFor(overText(over) + ogText(c, grid.join('')));
  const cell = 58;
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...c} accent="#d977ff" glow="rgba(217,119,255,0.28)" art={
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: 12, borderRadius: 22, background: '#150f1b', border: '4px solid #d977ff' }}>
        {Array.from({ length: n }, (_, r) => (
          <div key={r} style={{ display: 'flex', gap: 4 }}>
            {Array.from({ length: n }, (_, c) => {
              const i = r * n + c;
              return (
                <div key={c} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: cell, height: cell, borderRadius: 9, background: (r + c) % 2 ? '#261e2f' : '#2b2234' }}>
                  {answer[i] === 1
                    ? <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: cell - 8, height: cell - 8, borderRadius: 999, backgroundImage: 'radial-gradient(circle at 35% 30%, #5a6260, #1d2321 62%, #090c0b)', border: '2px solid #000', color: 'rgba(255,255,255,0.35)', fontSize: 20, fontWeight: 900 }}>{String(grid[i])}</div>
                    : <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: cell - 10, height: cell - 10, borderRadius: 999, backgroundImage: 'radial-gradient(circle at 35% 30%, #ffffff, #eeebe4 62%, #bdb8ad)', border: '3px solid #d977ff', color: '#241a2c', fontSize: 28, fontWeight: 900 }}>{String(grid[i])}</div>}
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
  return cachedOg('hitori', props, render);
}
