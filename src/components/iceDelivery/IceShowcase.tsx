// 산타의 빙판 배달 pictures outside the game (server-safe): the title screen's key art, the home tile and the entry
// screen's tutorial cards. All from the tutorial's thin-ice board (fewest 4: left, down, up, right).
import type { CSSProperties, ReactNode } from 'react';
import InlineSteps from '@/components/ui/InlineSteps';
import type { Board } from '@/lib/ice/engine';
import { IcePicture } from './IcePicture';
import { THEME } from './theme';
import { toDataUrl } from './art';

const THIN: Board = { w: 5, h: 5, cells: '..X.H' + '....T' + '.....' + 'H....' + '..T..', start: 1 };
const at = (s: number, extra?: CSSProperties): CSSProperties => ({ animationDelay: `${s.toFixed(2)}s`, ...extra });

/** Title-screen key art: Santa slides left, down into a house, back up, and over the cracked ice into the last house. */
export function IceKeyArt() {
  const C = 48, P = 12, side = 5 * C, off = (300 - side - P * 2) / 2;
  const X = (x: number) => P + x * C, Y = (y: number) => P + y * C;
  const img = (svg: string, x: number, y: number, w: number, cls?: string, style?: CSSProperties) => <image href={toDataUrl(svg)} x={x} y={y} width={w} height={w} className={cls} style={style} />;
  const trail = (x1: number, y1: number, x2: number, y2: number, d: number) => {
    const len = Math.hypot(x2 - x1, y2 - y1) * C;
    const pts = { x1: X(x1) + C / 2, y1: Y(y1) + C / 2, x2: X(x2) + C / 2, y2: Y(y2) + C / 2 };
    return (
      <g className="ice-ka-trail" style={at(d, { strokeDasharray: len, strokeDashoffset: len } as CSSProperties)}>
        <line {...pts} stroke="#9fe3ff" strokeWidth="11" strokeLinecap="round" opacity=".45" style={{ strokeDasharray: len, strokeDashoffset: 'inherit' } as CSSProperties} />
        <line {...pts} stroke="#ffffff" strokeWidth="4" strokeLinecap="round" style={{ strokeDasharray: len, strokeDashoffset: 'inherit' } as CSSProperties} />
      </g>
    );
  };
  return (
    <svg viewBox="0 0 300 300" className="h-full w-full overflow-visible" aria-hidden>
      <defs>
        <linearGradient id="icka-i" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#f4fbff" /><stop offset="100%" stopColor="#c9e2f5" /></linearGradient>
      </defs>
      <circle cx="150" cy="150" r="146" fill="#9fe3ff" opacity=".1" className="ice-ka-glow" />
      <g transform={`translate(${off} ${off})`}>
        <rect x="0" y="0" width={side + P * 2} height={side + P * 2} rx="22" fill="#8fbde0" />
        <rect x={P} y={P} width={side} height={side} rx="14" fill="url(#icka-i)" />
        {Array.from({ length: 25 }, (_, i) => <rect key={i} x={X(i % 5) + 1.5} y={Y(Math.floor(i / 5)) + 1.5} width={C - 3} height={C - 3} rx="7" fill="none" stroke="#b6d4ec" strokeOpacity=".7" />)}
        {/* the cracked ice, and the water it turns into once Santa has crossed */}
        <rect x={X(2) + 4} y={Y(0) + 4} width={C - 8} height={C - 8} rx="8" fill="#8fc1e3" fillOpacity=".75" />
        <path d={`M${X(2) + 10} ${Y(0) + 14} L${X(2) + 22} ${Y(0) + 24} L${X(2) + 17} ${Y(0) + 37} M${X(2) + 22} ${Y(0) + 24} L${X(2) + 38} ${Y(0) + 19}`} stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
        <rect x={X(2) + 4} y={Y(0) + 4} width={C - 8} height={C - 8} rx="10" fill="#0f2c4c" className="ice-ka-show" style={at(4.35)} />
        {trail(1, 0, 0, 0, 0.55)}{trail(0, 0, 0, 2, 1.35)}{trail(0, 2, 0, 0, 2.35)}{trail(0, 0, 3, 0, 3.25)}
        {img(THEME.obstacle('snow', 1, 'ka-t1'), X(4) - 5, Y(1) - 10, C + 10)}
        {img(THEME.obstacle('snow', 2, 'ka-t2'), X(2) - 5, Y(4) - 10, C + 10)}
        {img(THEME.house('snow', false, 0, 'ka-h1'), X(4) - 4, Y(0) - 8, C + 8)}
        {img(THEME.house('snow', true, 0, 'ka-h1l'), X(4) - 4, Y(0) - 8, C + 8, 'ice-ka-show', at(4.05))}
        {img(THEME.house('snow', false, 1, 'ka-h2'), X(0) - 4, Y(3) - 8, C + 8)}
        {img(THEME.house('snow', true, 1, 'ka-h2l'), X(0) - 4, Y(3) - 8, C + 8, 'ice-ka-show', at(1.85))}
        {/* presents hopping into the chimneys */}
        {img(THEME.gift(0, 'ka-g1'), X(0) + 12, Y(2) + 4, 24, 'ice-ka-gift', at(1.8))}
        {img(THEME.gift(1, 'ka-g2'), X(3) + 12, Y(0) + 4, 24, 'ice-ka-gift-r', at(4.0))}
        <g className="ice-ka-santa">{img(THEME.courier('side', 'push', 'open', 'snow', 'ka-s'), X(1) - 4, Y(0) - 8, C + 8)}</g>
      </g>
      {/* Rudolph cheering from the bank */}
      {img(THEME.helper('cheer', 'ka-r'), 236, 228, 62, 'ice-ka-hop', at(4.2))}
    </svg>
  );
}

/** The home card's picture: the example board, delivered, tilted a little. */
export function IcePreview() {
  return (
    <div className="w-full -rotate-[2deg] rounded-xl bg-gradient-to-br from-[#ff7a7e] via-[#d4202c] to-[#9fe3ff] p-1.5 shadow-xl sm:w-[70%] sm:rounded-[22px] sm:p-2.5 sm:shadow-2xl">
      <div className="overflow-hidden rounded-[8px] sm:rounded-[16px]"><IcePicture board={THIN} path="LDUR" gid="icprev" className="block h-auto w-full" /></div>
    </div>
  );
}

const STEPS = {
  ko: [
    ['한 번 밀면 쭉', '판 어디서든 쓸거나 방향키를 눌러요. 산타는 판의 끝, 나무, 집에 닿을 때까지 미끄러져요.'],
    ['집에 부딪히면 배달', '집에 부딪히면 선물이 굴뚝으로 쏙. 모든 집에 배달하면 끝이에요.'],
    ['금 간 얼음은 한 번만', '금 간 얼음은 지나가면 깨져서 길을 막아요. 돌아올 길이면 마지막에 건너요.'],
    ['더 빠른 배달이 집의 주인', '매일 33곳의 배달길. 점수는 시간 + 목표보다 더 민 횟수마다 5초. 우주산타 집은 3점이에요.'],
  ],
  en: [
    ['One push, all the way', 'Swipe anywhere or press an arrow key. Santa slides until he meets the edge, a tree or a house.'],
    ['Bump to deliver', 'Bump a house and the present drops down the chimney. Deliver to every house to finish.'],
    ['Cracked ice, once only', 'Cracked ice breaks once crossed and blocks the way. If you need the way back, cross it last.'],
    ['Faster owns the house', '33 houses a day. Score = time + 5 s for each push over the target. Space Santa houses are worth 3.'],
  ],
} as const;

/** The entry screen's tutorial cards (server component). */
export function IceTutorialSteps({ locale }: { locale: string }) {
  const steps = STEPS[locale === 'en' ? 'en' : 'ko'];
  const pic = (node: ReactNode) => <div className="w-[190px]">{node}</div>;
  const visuals = [
    pic(<IcePicture board={THIN} path="L" gid="ictut1" className="block h-auto w-full" />),
    pic(<IcePicture board={THIN} path="LD" gid="ictut2" className="block h-auto w-full" />),
    pic(<IcePicture board={{ ...THIN, start: 1 }} path="R" gid="ictut3" className="block h-auto w-full" />),
    pic(<IcePicture board={THIN} path="LDUR" gid="ictut4" className="block h-auto w-full" />),
  ];
  return <InlineSteps steps={steps.map(([title, desc], i) => ({ title, desc, visual: visuals[i] }))} />;
}
