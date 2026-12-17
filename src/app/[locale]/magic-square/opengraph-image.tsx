import { MagicSwapArt } from '@/lib/ogGameArt';
import { OG_SIZE, cachedOg, cardRender } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Magic Square Swap';

export const render = cardRender({
  ko: { kicker: 'MAGIC SQUARE · 마방진', title: '마방진 스왑', sub: '두 칸만 바꿔서 모든 줄의 합을 65로', modes: ['새로운 맵', '맵 뺏기', '친구 2~6명'] },
  en: { kicker: 'MAGIC SQUARE', title: 'Magic Square Swap', sub: 'Swap two tiles so every line adds up to 65', modes: ['New maps', 'Steal maps', 'Friends 2–6'] },
}, { accent: '#e45bd6', glow: 'rgba(228,91,214,0.3)', art: () => <MagicSwapArt />, glyphs: '0123456789×' });

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('magic-square', props, render);
}
