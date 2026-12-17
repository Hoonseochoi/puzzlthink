import { ImageResponse } from 'next/og';
import { cageIndex, cageLabel, generate } from '@/lib/kenken';
import { GameOgCard, OG_SIZE, fontsFor, ogLocale, ogText, cachedOg, THUMB_SIZE, overText, type CardOver, type ThumbRatio } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK KenKen';

const COPY = {
  ko: { kicker: 'KENKEN · 계산 숫자 퍼즐', title: '켄켄', sub: '줄마다 한 번씩, 케이지는 적힌 계산대로', modes: ['새로운 맵', '맵 뺏기', '친구 2~4명'] },
  en: { kicker: 'KENKEN', title: 'KenKen', sub: 'Once per line, every cage makes its target', modes: ['New maps', 'Steal maps', 'Friends 2–4'] },
};

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  // The home card's board (4×4, fixed seed), solved: cage walls, targets in the corners, a number stone in every cell.
  const n = 4, { cages, answer } = generate(n, 20271221);
  const of = cageIndex({ size: n, cages });
  const labels = new Map(cages.map((cage) => [cage.cells[0], cageLabel(cage)]));
  const fonts = await fontsFor(overText(over) + ogText(c, answer.join('') + [...labels.values()].join('')));
  const cell = 92, wall = '#d9cd62', thin = 'rgba(255,255,255,0.08)';
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...c} accent="#f2e14a" glow="rgba(242,225,74,0.24)" art={
      <div style={{ display: 'flex', flexDirection: 'column', padding: 10, borderRadius: 22, background: '#14130c', border: '4px solid #f2e14a' }}>
        {Array.from({ length: n }, (_, r) => (
          <div key={r} style={{ display: 'flex' }}>
            {Array.from({ length: n }, (_, col) => {
              const i = r * n + col;
              const right = col < n - 1 && of[i] !== of[i + 1], down = r < n - 1 && of[i] !== of[i + n];
              return (
                <div key={col} style={{
                  display: 'flex', position: 'relative', alignItems: 'center', justifyContent: 'center', width: cell, height: cell,
                  background: (r + col) % 2 ? '#26241a' : '#2a2819',
                  borderRight: col < n - 1 ? `${right ? 4 : 1}px solid ${right ? wall : thin}` : '0px solid transparent',
                  borderBottom: r < n - 1 ? `${down ? 4 : 1}px solid ${down ? wall : thin}` : '0px solid transparent',
                }}>
                  {labels.has(i) && <div style={{ display: 'flex', position: 'absolute', top: 4, left: 7, color: '#f2e14a', fontSize: 19, fontWeight: 900 }}>{labels.get(i)}</div>}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 12, width: 58, height: 58, borderRadius: 999, backgroundImage: 'radial-gradient(circle at 35% 30%, #ffffff, #eeebe4 62%, #bdb8ad)', border: '3px solid #f2e14a', color: '#2a2400', fontSize: 30, fontWeight: 900 }}>{String(answer[i])}</div>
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
  return cachedOg('kenken', props, render);
}
