import { ImageResponse } from 'next/og';
import { GameOgCard, OG_SIZE, THUMB_SIZE, fontsFor, ogLocale, ogText, overText, cachedOg, type CardOver, type ThumbRatio } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Heavy 13';

const COPY = {
  ko: { title: '무거운 13', kicker: '데블스 플랜 3 감옥매치', sub: '받침대 합이 13을 넘기면 벌점! 눈치 싸움', modes: ['AI 6명과', '친구 4~7명'] },
  en: { title: 'Heavy 13', kicker: "The Devil's Plan 3 prison match", sub: 'Push a stand to 13 and take the penalty. A mind game', modes: ['vs 6 AIs', '4–7 friends'] },
};
const STANDS: [string, number[]][] = [['#f0524f', [6, 5]], ['#34c47c', [4, 3, 2]], ['#4f7cf0', [5, 6]]];

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  const fonts = await fontsFor(overText(over) + ogText(c, '0123456789/'));
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...c} accent="#e6c48a" glow="rgba(240,82,79,0.26)" art={
      <div style={{ display: 'flex', gap: 16, alignItems: 'flex-end' }}>
        {STANDS.map(([color, cubes]) => {
          const total = cubes.reduce((a, b) => a + b, 0);
          return (
            <div key={color} style={{ display: 'flex', flexDirection: 'column', width: 130, padding: 14, borderRadius: 18, border: `3px solid ${color}`, background: '#16181d' }}>
              <div style={{ display: 'flex', fontSize: 44, fontWeight: 900, color: total >= 10 ? '#ff8a7a' : '#ffffff' }}>{total}<span style={{ fontSize: 20, color: 'rgba(255,255,255,0.4)', marginTop: 20 }}>/13</span></div>
              <div style={{ display: 'flex', flexWrap: 'wrap-reverse', alignContent: 'flex-start', gap: 6, marginTop: 10, height: 190, width: 102 }}>
                {cubes.map((v, i) => <div key={i} style={{ display: 'flex', width: 48, height: 48, borderRadius: 11, justifyContent: 'center', alignItems: 'center', fontSize: 24, fontWeight: 900, color: '#2a2118', background: 'linear-gradient(160deg, #f1e6cf, #ad9671)' }}>{v}</div>)}
              </div>
            </div>
          );
        })}
      </div>
    } />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('heavy13', props, render);
}
