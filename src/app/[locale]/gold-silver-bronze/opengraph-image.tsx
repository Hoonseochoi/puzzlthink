import { ImageResponse } from 'next/og';
import { GameOgCard, OG_SIZE, fontsFor, ogLocale, ogText, cachedOg, THUMB_SIZE, overText, type CardOver, type ThumbRatio } from '@/lib/og';
import { scaleArt, stoneArt } from '@/components/goldSilverBronze/GsbArt';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK 금은동 Gold Silver Bronze';

const COPY = {
  ko: { kicker: '더 타임 호텔 · 금·은·동 게임', title: '금은동', sub: '무게는 보여 주고, 색은 숨긴다 — 금·은·동 바둑알 블러핑', modes: ['AI 보통·어려움', '친구 방 2~4인', '한 기기'] },
  en: { kicker: 'The Time Hotel · Gold Silver Bronze', title: 'Gold Silver Bronze', sub: 'The weight is shown, the colours are not — a go-stone bluffing game', modes: ['Normal / Hard AI', 'Friends 2–4', 'One phone'] },
};

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  const fonts = await fontsFor(overText(over) + ogText(c, '0123456789g'));
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...c} accent="#f2c14e" glow="rgba(255,190,90,0.30)" art={
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: 18, borderRadius: 28, background: 'radial-gradient(circle at 50% 0%, #3a2a10 0%, #0f2a35 55%, #07090d 100%)' }}>
        {scaleArt('og', { width: 400, tilt: 8, left: ['gold', 'silver', 'bronze', 'bronze'], right: [], lidRight: true })}
        <div style={{ display: 'flex', gap: 22, marginTop: -6 }}>
          {stoneArt('og1', { color: 'gold', size: 92 })}
          {stoneArt('og2', { color: 'silver', size: 80 })}
          {stoneArt('og3', { color: 'bronze', size: 70 })}
        </div>
      </div>
    } />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('gold-silver-bronze', props, render);
}
