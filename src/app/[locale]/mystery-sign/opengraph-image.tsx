import { ImageResponse } from 'next/og';
import { GameOgCard, OG_SIZE, fontsFor, ogLocale, ogText, cachedOg, THUMB_SIZE, overText, type CardOver, type ThumbRatio } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Mystery Sign';

const COPY = {
  ko: { kicker: '더 지니어스 그랜드 파이널 결승', title: '미스터리 사인', sub: '가운데 기호의 숨은 규칙을 찾아라', modes: ['챌린지 랭킹', '친구 2~6명', '버저 대결'] },
  en: { kicker: 'The Genius: Grand Final', title: 'Mystery Sign', sub: 'Crack the hidden rule of the sign', modes: ['Ranked challenge', '2–6 friends', 'Buzzer match'] },
};

const HOOK = 'M27 33 C27 15 41 6 51 6 C66 6 76 16 76 29 C76 42 66 47 59 51 C54 54 51 58 51 65 L51 69';

/** The neon sign (MysterySignMark without filters: the glow is wide translucent strokes). */
function Sign({ h }: { h: number }) {
  const w = Math.round((h * 100) / 124);
  return (
    <svg width={w} height={h} viewBox="0 0 100 124">
      <path d={HOOK} fill="none" stroke="#ff5bd6" strokeOpacity="0.18" strokeWidth="26" strokeLinecap="round" />
      <path d={HOOK} fill="none" stroke="#ff5bd6" strokeOpacity="0.35" strokeWidth="16" strokeLinecap="round" />
      <path d={HOOK} fill="none" stroke="#ff5bd6" strokeWidth="7.5" strokeLinecap="round" />
      <path d={HOOK} fill="none" stroke="#ffffff" strokeOpacity="0.75" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="23" y="74" width="56" height="52" rx="16" fill="#62f3ff" fillOpacity="0.16" />
      <rect x="29" y="80" width="44" height="40" rx="11" fill="#1a0f24" stroke="#62f3ff" strokeWidth="4" />
      <rect x="42" y="90" width="6.5" height="13" rx="3.25" fill="#ffffff" transform="rotate(-18 45.25 96.5)" />
      <rect x="56" y="88" width="6" height="12.5" rx="3" fill="#ffffff" transform="rotate(-18 59 94.25)" />
    </svg>
  );
}

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  const fonts = await fontsFor(overText(over) + ogText(c, '0123456789=?✦'));
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...c} accent="#ff5bd6" glow="rgba(255,91,214,0.28)" art={
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: 392, height: 392, borderRadius: 18, background: 'radial-gradient(circle at 50% 30%, #3b1740, #0e0811 74%)', border: '3px solid #5a1f55' }}>
        <Sign h={200} />
        <div style={{ display: 'flex', alignItems: 'center', marginTop: 18, fontSize: 52, fontWeight: 900, color: '#ffffff' }}>
          <span>54</span><span style={{ color: '#ff5bd6', margin: '0 14px' }}>✦</span><span>76</span><span style={{ color: 'rgba(255,255,255,.5)', margin: '0 14px' }}>=</span><span style={{ color: '#ff5bd6' }}>?</span>
        </div>
      </div>
    } />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('mystery-sign', props, render);
}
