import { FlipOmokArt } from '@/lib/ogGameArt';
import { OG_SIZE, cachedOg, cardRender } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Flip Omok';

export const render = cardRender({
  ko: { kicker: 'PUZZLTHINK ORIGINAL', title: '뒤집기 오목', sub: '끼운 돌은 내 색으로 뒤집혀요. 오목 + 오델로', modes: ['AI 1:1', '친구 1:1'] },
  en: { kicker: 'PUZZLTHINK ORIGINAL', title: 'Flip Omok', sub: 'Stones you sandwich flip to your colour. Gomoku meets Othello', modes: ['vs AI', '1:1 friend'] },
}, { accent: '#3fb8ff', glow: 'rgba(63,184,255,0.3)', art: () => <FlipOmokArt />, glyphs: '0123456789×' });

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('flip-omok', props, render);
}
