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

const FACE = ['radial-gradient(circle at 38% 30%, #6b6f7a 0%, #24262c 55%, #0b0c0f 100%)', 'radial-gradient(circle at 38% 30%, #ffffff 0%, #eceae4 55%, #c9c5bb 100%)'];
const SIDE = ['#101115', '#a9a497'];
const W = 118, H = 70, D = 22;

/** A tower of stones (bottom → top) drawn with plain boxes, which the image renderer supports. */
function tower(stack: number[]) {
  return (
    <div style={{ display: 'flex', position: 'relative', width: W, height: H + D * 3 + 8 }}>
      {stack.map((s, k) => (
        <div key={k} style={{ display: 'flex', position: 'absolute', left: 0, bottom: k * D, width: W, height: H + D }}>
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: D, width: W, height: H, borderRadius: '50%', background: SIDE[s] }} />
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: D / 2, width: W, height: H, background: SIDE[s] }} />
          <div style={{ display: 'flex', position: 'absolute', left: 0, top: 0, width: W, height: H, borderRadius: '50%', backgroundImage: FACE[s], border: k === 2 && k === stack.length - 1 ? '5px solid #f5b83d' : '1px solid rgba(0,0,0,0.4)' }} />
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
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, padding: '30px 26px 40px', borderRadius: 28, background: 'linear-gradient(160deg, #e3b878 0%, #c99353 55%, #8a5a2a 100%)', boxShadow: '0 18px 0 #5a3818' }}>
        {tower([0])}
        {tower([1, 0])}
        {tower([0, 1, 0])}
        {tower([1, 1])}
      </div>
    } />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('three-story-omok', props, render);
}
