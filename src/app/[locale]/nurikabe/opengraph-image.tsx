import { ImageResponse } from 'next/og';
import { generate } from '@/lib/nurikabe';
import { GameOgCard, OG_SIZE, fontsFor, ogLocale, ogText, cachedOg, THUMB_SIZE, overText, type CardOver, type ThumbRatio } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Nurikabe';

const COPY = {
  ko: { kicker: 'NURIKABE · 섬 만들기', title: '누리카베', sub: '숫자만큼 섬을 만들고, 나머지는 한 덩어리 바다로', modes: ['새로운 맵', '맵 뺏기', '친구 2~4명'] },
  en: { kicker: 'NURIKABE', title: 'Nurikabe', sub: 'Grow each number into its island; the rest is one sea', modes: ['New maps', 'Steal maps', 'Friends 2–4'] },
};

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  // The home card's board (6×6, fixed seed), solved.
  const n = 6, { clues, answer } = generate(n, 20271211);
  const fonts = await fontsFor(overText(over) + ogText(c, clues.filter(Boolean).join('')));
  const cell = 58;
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...c} accent="#8fe05a" glow="rgba(143,224,90,0.28)" art={
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: 12, borderRadius: 22, background: '#22301c', border: '4px solid #8fe05a' }}>
        {Array.from({ length: n }, (_, r) => (
          <div key={r} style={{ display: 'flex', gap: 4 }}>
            {Array.from({ length: n }, (_, c) => {
              const i = r * n + c, v = answer[i];
              return (
                <div key={c} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: cell, height: cell, borderRadius: 9, background: v ? '#2f3f27' : (r + c) % 2 ? '#e6eed6' : '#eef3e2' }}>
                  {v === 1 && <div style={{ display: 'flex', width: cell - 12, height: cell - 12, borderRadius: 999, backgroundImage: 'radial-gradient(circle at 35% 30%, #5a6260, #1d2321 62%, #090c0b)', border: '2px solid #000' }} />}
                  {v === 0 && clues[i] > 0 && <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: cell - 10, height: cell - 10, borderRadius: 999, backgroundImage: 'radial-gradient(circle at 35% 30%, #ffffff, #eeebe4 62%, #bdb8ad)', border: '2px solid #9b978c', color: '#22301c', fontSize: 28, fontWeight: 900 }}>{String(clues[i])}</div>}
                  {v === 0 && !clues[i] && <div style={{ display: 'flex', width: 12, height: 12, borderRadius: 999, background: '#6fae3a' }} />}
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
  return cachedOg('nurikabe', props, render);
}
