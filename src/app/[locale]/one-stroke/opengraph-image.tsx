import { OneStrokeArt } from '@/lib/ogGameArt';
import { OG_SIZE, cachedOg, cardRender } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK One Stroke';

export const render = cardRender({
  ko: { kicker: 'ONE STROKE · 한붓그리기', title: '한붓길', sub: '1부터 순서대로, 모든 칸을 한 번씩 지나는 선 하나', modes: ['새로운 맵', '맵 뺏기', '친구 2~4명'] },
  en: { kicker: 'ONE STROKE', title: 'One Stroke', sub: 'From 1 in order, one line through every cell', modes: ['New maps', 'Steal maps', 'Friends 2–4'] },
}, { accent: '#ff8a2b', glow: 'rgba(255,138,43,0.3)', art: () => <OneStrokeArt />, glyphs: '0123456789×' });

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('one-stroke', props, render);
}
