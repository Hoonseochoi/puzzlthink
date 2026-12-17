import { NonogramArt } from '@/lib/ogGameArt';
import { OG_SIZE, cachedOg, cardRender } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Nonogram';

export const render = cardRender({
  ko: { kicker: 'NONOGRAM · 네모로직', title: '노노그램', sub: '숫자만 보고 칠하면 숨은 그림이 나와요', modes: ['새로운 맵', '맵 뺏기', '친구 2~4명'] },
  en: { kicker: 'NONOGRAM', title: 'Nonogram', sub: 'Shade by the numbers and a picture appears', modes: ['New maps', 'Steal maps', 'Friends 2–4'] },
}, { accent: '#3fcf6a', glow: 'rgba(63,207,106,0.3)', art: () => <NonogramArt />, glyphs: '0123456789×' });

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('nonogram', props, render);
}
