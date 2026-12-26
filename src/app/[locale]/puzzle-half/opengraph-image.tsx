import { OG_SIZE, cachedOg, cardRender } from '@/lib/og';
import { HEART, HEART_CUT, LOOKS, pathOf, sideClip } from '@/components/puzzleHalf/HalfArt';
import { pct, split, tenths } from '@/lib/half/geometry';
import { toDataUrl } from '@/components/iceDelivery/art';

export const size = OG_SIZE;
export const contentType = 'image/png';
export const dynamic = 'force-static';
export const generateStaticParams = () => [{ locale: 'ko' }, { locale: 'en' }];
export const alt = 'PUZZLTHINK Puzzle Half';

const COPY = {
  ko: { kicker: 'PUZZLTHINK ORIGINAL', title: '퍼즐하프', sub: '도형을 딱 한 번 잘라 50 : 50으로', modes: ['매일 도형 10개', '정확도 랭킹', '솔로 500개+'] },
  en: { kicker: 'PUZZLTHINK ORIGINAL', title: 'Puzzle Half', sub: 'One cut to split any shape 50 : 50', modes: ['10 shapes a day', 'Accuracy ranking', '500+ in solo'] },
};
const [L, R] = tenths(split(HEART, HEART_CUT).share);
const half = (left: boolean) => {
  const k = left ? LOOKS.coral : LOOKS.blue, d = pathOf(HEART), s = left ? -1 : 1;
  return `<g transform="translate(${330 * s} ${-170 * s})"><defs><radialGradient id="g${s}" cx="34%" cy="26%" r="82%"><stop offset="0%" stop-color="${k.hi}"/><stop offset="42%" stop-color="${k.mid}"/><stop offset="100%" stop-color="${k.lo}"/></radialGradient><clipPath id="c${s}"><path d="${sideClip(HEART_CUT, left)}"/></clipPath></defs><g clip-path="url(#c${s})" transform="translate(0 320)"><path d="${d}" fill="${k.rim}"/></g><path clip-path="url(#c${s})" d="${d}" fill="url(#g${s})" stroke="${k.rim}" stroke-width="120" stroke-linejoin="round"/></g>`;
};
const PICTURE = toDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-500 -200 11000 10600" width="460" height="443">${half(true)}${half(false)}</svg>`);
const number = (v: number, left: number) => <div style={{ display: 'flex', position: 'absolute', left, top: 158, width: 170, justifyContent: 'center', fontSize: 62, fontWeight: 900, color: '#fff', letterSpacing: -2, textShadow: '0 0 14px #140c1d, 0 3px 8px #140c1d' }}>{pct(v)}</div>;

export const render = cardRender(COPY, { accent: '#7a5cf0', glow: 'rgba(122,92,240,0.34)', art: () => <div style={{ display: 'flex', position: 'relative', width: 460, height: 443 }}><img alt="" src={PICTURE} width={460} height={443} />{number(L, 58)}{number(R, 246)}</div> });

export default async function Image(props: { params: Promise<{ locale: string }> }) {
  return cachedOg('puzzle-half', props, render);
}
