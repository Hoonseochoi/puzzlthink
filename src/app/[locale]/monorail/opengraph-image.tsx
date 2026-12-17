import { MonorailArt } from '@/lib/ogGameArt';
import { OG_SIZE, cachedOg, cardRender } from '@/lib/og';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Monorail';

export const render = cardRender({
  ko: { kicker: '더 지니어스 2', title: '모노레일', sub: '타일을 이어 선로를 닫는 사람이 이긴다. 불가능하면 외쳐라', modes: ['AI 1:1', '친구 1:1', '공개방'] },
  en: { kicker: 'The Genius 2', title: 'Monorail', sub: 'Close the track loop, or call it impossible', modes: ['vs AI', '1:1 friend', 'Open rooms'] },
}, { accent: '#f3b64a', glow: 'rgba(243,182,74,0.3)', art: () => <MonorailArt />, glyphs: '0123456789×' });

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('monorail', props, render);
}
