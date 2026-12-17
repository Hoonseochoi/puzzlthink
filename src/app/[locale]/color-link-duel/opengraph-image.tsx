import { CldArt } from '@/lib/ogGameArt';
import { OG_SIZE, cachedOg, cardRender } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Color Link Duel';

export const render = cardRender({
  ko: { kicker: '데블스 플랜 3 결승', title: '컬러 링크', sub: '같은 색을 먼저 잇는 1:1 선 긋기 대결', modes: ['AI 1:1', '친구 1:1', '헬모드'] },
  en: { kicker: "The Devil's Plan 3 final", title: 'Color Link Duel', sub: 'A 1:1 race to join your colours first', modes: ['vs AI', '1:1 friend', 'Hell mode'] },
}, { accent: '#7c6cff', glow: 'rgba(124,108,255,0.32)', art: () => <CldArt />, glyphs: '0123456789×' });

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('color-link-duel', props, render);
}
