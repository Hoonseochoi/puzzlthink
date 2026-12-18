import { ImageResponse } from 'next/og';
import { GameOgCard, OG_SIZE, fontsFor, ogLocale, ogText, cachedOg, THUMB_SIZE, overText, type CardOver, type ThumbRatio } from '@/lib/og';
import { TdOgDoors } from '@/lib/threeDoorsOg';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Three Doors';

const COPY = {
  ko: { kicker: 'PUZZLTHINK ORIGINAL', title: '3개의 문', sub: '2개는 퍼띵 바둑알, 1개는 헬 바둑알. 몇 번째 방까지 갈까?', modes: ['운 테스트', '확률 자랑', '오늘·전체 랭킹'] },
  en: { kicker: 'PUZZLTHINK ORIGINAL', title: 'Three Doors', sub: 'Two lucky stones, one hell stone. How many rooms can you pass?', modes: ['Luck test', 'Brag your odds', 'Daily & all-time'] },
};

export async function render({ params }: { params: Promise<{ locale: string }> }, ratio: ThumbRatio = 'og', over?: CardOver) {
  const c = COPY[ogLocale((await params).locale)];
  const fonts = await fontsFor(overText(over) + ogText(c, '0123456789/'));
  return new ImageResponse(
    <GameOgCard ratio={ratio} over={over} {...c} accent="#ffcf7a" glow="rgba(255,207,122,0.28)" art={
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', width: 392, height: 392, paddingBottom: 30, borderRadius: 18, background: 'radial-gradient(ellipse at 50% 45%, #4a2e18, #140c07 72%)', border: '3px solid #6a4a2a' }}>
        <div style={{ display: 'flex', padding: '6px 18px', marginBottom: 26, borderRadius: 999, background: 'rgba(0,0,0,0.5)', border: '2px solid rgba(255,226,122,0.6)', color: '#ffe27a', fontSize: 30, fontWeight: 900 }}>1/130</div>
        <TdOgDoors scale={1.05} />
      </div>
    } />,
    { ...THUMB_SIZE[ratio], fonts },
  );
}

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('three-doors', props, render);
}
