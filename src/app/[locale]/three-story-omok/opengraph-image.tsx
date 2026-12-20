import { ImageResponse } from 'next/og';
import { GameOgCard, OG_SIZE, fontsFor, ogLocale, ogText, cachedOg, THUMB_SIZE, overText, type CardOver, type ThumbRatio } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK 3층 오목 Three-Story Omok';

const COPY = {
  ko: { kicker: '피의 게임X · 3일차 데스매치', title: '3층 오목', sub: '놓거나 옮겨 쌓아라 — 위에서 본 5목, 3층을 차지하면 승리', modes: ['AI 3단계', '친구 방', '공개방'] },
  en: { kicker: 'The Bloody Game X · day 3', title: 'Three-Story Omok', sub: 'Place or stack: five from above, or own the third level', modes: ['AI · 3 levels', 'Friends', 'Open rooms'] },
};

// Glossy character stones (rose, sky) as in the game; the top stone has eyes, third-level tops a gold rim.
const FACE = ['radial-gradient(circle at 36% 30%, #ffc2cd 0%, #ff5470 45%, #a3173a 100%)', 'radial-gradient(circle at 36% 30%, #c4ebff 0%, #3fb8ff 45%, #0f5da3 100%)'];
const SIDE = ['#b8213f', '#1a7cc4'];
const GOLD = '#ffcf4a';
const W = 96, H = 58, D = 24;

/** A tower of stones (bottom → top) drawn with plain boxes, which the image renderer supports. */
function tower(stack: number[]) {
  const top = stack.length - 1;
  return (
    <div style={{ display: 'flex', position: 'relative', width: W, height: H + D * 3 + 8 }}>
      {stack.map((s, k) => (
        <div key={k} style={{ display: 'flex', position: 'absolute', left: 0, bottom: k * D, width: W, height: H + D }}>
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: D, width: W, height: H, borderRadius: '50%', background: SIDE[s] }} />
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: D / 2, width: W, height: H, background: SIDE[s] }} />
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: H, borderRadius: '50%', backgroundImage: FACE[s], border: k === 2 && k === top ? `5px solid ${GOLD}` : '2px solid rgba(255,255,255,0.6)', boxShadow: k === 2 && k === top ? '0 0 26px rgba(255,207,74,0.8)' : 'none' }} />
          {k === top && <div style={{ display: 'flex', position: 'absolute', left: W * 0.31, top: H * 0.3, width: 9, height: 17, borderRadius: 999, background: '#fff' }} />}
          {k === top && <div style={{ display: 'flex', position: 'absolute', left: W * 0.6, top: H * 0.3, width: 9, height: 17, borderRadius: 999, background: '#fff' }} />}
        </div>
      ))}
    </div>
  );
}

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  const fonts = await fontsFor(overText(over) + ogText(c, '0123456789'));
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...c} accent="#f5b83d" glow="rgba(245,184,61,0.28)" art={
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, padding: '28px 24px 36px', borderRadius: 28, background: 'linear-gradient(160deg, #241d40 0%, #120e22 100%)', border: '2px solid rgba(255,207,74,0.6)', boxShadow: '0 18px 0 #08070f' }}>
        {tower([1])}
        {tower([0, 1])}
        {tower([1, 1, 0])}
        {tower([0, 1, 0])}
      </div>
    } />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('three-story-omok', props, render);
}
