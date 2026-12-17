import { MasyuArt } from '@/lib/ogGameArt';
import { OG_SIZE, cachedOg, cardRender } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Masyu';

export const render = cardRender({
  ko: { kicker: 'MASYU · 고리 퍼즐', title: '마슈', sub: '흰 돌은 곧게, 검은 돌은 꺾어서 고리 하나', modes: ['새로운 맵', '맵 뺏기', '친구 2~4명'] },
  en: { kicker: 'MASYU', title: 'Masyu', sub: 'Straight through white, turn on black: one loop', modes: ['New maps', 'Steal maps', 'Friends 2–4'] },
}, { accent: '#ff6b78', glow: 'rgba(255,107,120,0.3)', art: () => <MasyuArt />, glyphs: '0123456789×' });

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('masyu', props, render);
}
