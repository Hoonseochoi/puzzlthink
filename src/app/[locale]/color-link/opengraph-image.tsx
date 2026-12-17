import { ColorLinkArt } from '@/lib/ogGameArt';
import { OG_SIZE, cachedOg, cardRender } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Color Link';

export const render = cardRender({
  ko: { kicker: 'COLOR LINK · 선 잇기', title: '컬러 잇기', sub: '같은 색 바둑알끼리 잇고 판을 빈칸 없이 꽉', modes: ['새로운 맵', '맵 뺏기', '친구 2~4명'] },
  en: { kicker: 'NUMBERLINK', title: 'Color Link', sub: 'Join each pair of stones and fill every cell', modes: ['New maps', 'Steal maps', 'Friends 2–4'] },
}, { accent: '#21c2b5', glow: 'rgba(33,194,181,0.3)', art: () => <ColorLinkArt />, glyphs: '0123456789×' });

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('color-link', props, render);
}
