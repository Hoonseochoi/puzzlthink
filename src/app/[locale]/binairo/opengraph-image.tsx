import { BinairoArt } from '@/lib/ogGameArt';
import { OG_SIZE, cachedOg, cardRender } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Binairo';

export const render = cardRender({
  ko: { kicker: 'BINAIRO · 흑백 채우기', title: '비나이로', sub: '같은 색 셋은 안 되고, 줄마다 흑백 반반', modes: ['새로운 맵', '맵 뺏기', '친구 2~4명'] },
  en: { kicker: 'BINAIRO', title: 'Binairo', sub: 'Never three in a row, half black and half white in every line', modes: ['New maps', 'Steal maps', 'Friends 2–4'] },
}, { accent: '#6aa8ff', glow: 'rgba(106,168,255,0.3)', art: () => <BinairoArt />, glyphs: '0123456789×' });

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('binairo', props, render);
}
