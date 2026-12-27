import { OG_SIZE, cachedOg, cardRender } from '@/lib/og';
import { toDataUrl } from '@/components/iceDelivery/art';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK OX: Skill & Luck';

const COPY = {
  ko: { kicker: 'PUZZLTHINK', title: 'OX:실력과운', sub: '한 문제에 10초, 틀리면 거기서 끝', modes: ['매일 20문제', '실시간 순위', '솔로 정답률'] },
  en: { kicker: 'PUZZLTHINK', title: 'OX: Skill & Luck', sub: 'Ten seconds each. One miss and it is over', modes: ['20 a day', 'Daily ranking', 'Solo accuracy'] },
};
const PICTURE = toDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="430" height="430"><defs><linearGradient id="o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff7a5c"/><stop offset="1" stop-color="#e4203a"/></linearGradient><linearGradient id="x" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7cc4ff"/><stop offset="1" stop-color="#2f57ff"/></linearGradient></defs><circle cx="128" cy="180" r="78" fill="none" stroke="url(#o)" stroke-width="46"/><path d="M238 122 L354 238 M354 122 L238 238" stroke="url(#x)" stroke-width="48" stroke-linecap="round"/><path transform="translate(128 58) rotate(-7) scale(1.25)" d="M-34 14 L-40 -20 L-19 -5 L0 -30 L19 -5 L40 -20 L34 14 Z" fill="#ffd45e" stroke="#0f0c17" stroke-width="5" stroke-linejoin="round"/><circle cx="212" cy="330" r="42" fill="#0f0c17" stroke="#3a3350" stroke-width="10"/><path d="M212 288 A42 42 0 1 1 170 330" fill="none" stroke="#ffd45e" stroke-width="10"/></svg>`);

export const render = cardRender(COPY, { accent: '#ffd45e', glow: 'rgba(228,32,58,0.34)', art: () => (
  <div style={{ display: 'flex', position: 'relative', width: 430, height: 430 }}><img alt="" src={PICTURE} width={430} height={430} /><div style={{ display: 'flex', position: 'absolute', left: 178, top: 325, width: 100, justifyContent: 'center', fontSize: 46, fontWeight: 900, color: '#fff' }}>10</div></div>) });

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('ox-quiz', props, render);
}
