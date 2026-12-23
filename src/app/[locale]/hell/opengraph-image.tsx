import { ImageResponse } from 'next/og';
import { GameOgCard, OG_SIZE, THUMB_SIZE, fontsFor, ogLocale, ogText, overText, cachedOg, type CardOver, type ThumbRatio } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK AI Hell Mode';

const COPY = {
  ko: { kicker: 'AI HELL MODE', title: 'AI 헬모드', sub: '매우 어려움. 이길 수 있는 사람만.', games: ['벽바둑 II', '벽바둑', '십이장기', '러시아장기', '블라인드 오목'], rule: '1승 = 블랙피스 1개' },
  en: { kicker: 'AI HELL MODE', title: 'AI Hell Mode', sub: 'Very Hard. Only if you can win.', games: ['Wall Go II', 'Wall Go', '12 Janggi', 'Russian Janggi', 'Blind Gomoku'], rule: '1 win = 1 black piece' },
};

/** Link preview: the black piece you win (a black stone with glowing red eyes) on a red neon stage; the five games as chips. */
export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  const card = { kicker: c.kicker, title: c.title, sub: `${c.sub} ${c.rule}`, modes: c.games };
  const fonts = await fontsFor(overText(over) + ogText(card, 'HELL'));
  const eye = (left: number, top: number) => <div style={{ position: 'absolute', left, top, width: 40, height: 84, borderRadius: 99, background: '#ff3355', boxShadow: '0 0 18px #ff3355, 0 0 44px rgba(255,43,214,0.7)', transform: 'rotate(-28deg)' }} />;
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...card} accent="#ff3355" glow="rgba(255,43,120,0.32)" artBox={400} art={
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ display: 'flex', position: 'relative', width: 300, height: 300, borderRadius: 999, background: 'radial-gradient(circle at 34% 28%, #55555f, #16161b 46%, #050507 100%)', border: '4px solid rgba(255,51,85,0.6)', boxShadow: '0 0 70px rgba(255,51,85,0.55), 0 24px 40px rgba(0,0,0,0.6)' }}>
          {eye(128, 92)}{eye(200, 80)}
        </div>
        <div style={{ display: 'flex', marginTop: 26, fontSize: 60, fontWeight: 900, letterSpacing: 10, color: '#ff3355', textShadow: '0 0 16px rgba(255,51,85,0.9), 0 0 50px rgba(255,43,214,0.6)' }}>HELL</div>
      </div>
    } />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('hell', props, render);
}
