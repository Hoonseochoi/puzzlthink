import { StarBattleArt } from '@/lib/ogGameArt';
import { OG_SIZE, cachedOg, cardRender } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Star Battle';

export const render = cardRender({
  ko: { kicker: 'STAR BATTLE · 배치 퍼즐', title: '스타배틀', sub: '줄마다, 구역마다 바둑알 하나. 서로 붙으면 안 돼요', modes: ['새로운 맵', '맵 뺏기', '친구 2~4명'] },
  en: { kicker: 'STAR BATTLE', title: 'Star Battle', sub: 'One stone per row, column and region, never touching', modes: ['New maps', 'Steal maps', 'Friends 2–4'] },
}, { accent: '#ffc23d', glow: 'rgba(255,194,61,0.3)', art: () => <StarBattleArt />, glyphs: '0123456789×' });

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('star-battle', props, render);
}
