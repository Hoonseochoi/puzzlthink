// Paint it pictures outside the game (server-safe): the title screen's key art, the home tile and the entry screen's
// tutorial cards.
import type { CSSProperties, ReactNode } from 'react';
import InlineSteps from '@/components/ui/InlineSteps';
import { board } from '@/lib/paint/engine';
import { LESSONS } from '@/lib/paint/lessons';
import { galaxySvg } from './art';
import { PaintPicture } from './PaintPicture';
import { PALETTES, SPACE, painterSvg, toDataUrl } from './look';

const at = (s: number): CSSProperties => ({ animationDelay: `${s.toFixed(2)}s` });
// fewest pushes 7 (RULDULD)
const DEMO = board(['...##', '.#...', '.#.#.', 'S....', '##.##']);

/** Title-screen key art: four slides paint a ring of cells; then the galaxy in the middle of it wakes up. */
export function PaintKeyArt() {
  const C = 50, P = 14, N = 5, side = N * C, off = (300 - side - P * 2) / 2, [a, b, c] = PALETTES[0].paint;
  const X = (x: number) => P + x * C;
  const ring: [number, number][] = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (x === 0 || y === 0 || x === N - 1 || y === N - 1) ring.push([x, y]);
  const len = (N - 1) * C + C;
  // one stroke per slide, as wide as a cell, from the middle of its first cell
  const strokes: [number, number, number, number][] = [[0, 0, 4, 0], [4, 0, 4, 4], [4, 4, 0, 4], [0, 4, 0, 0]];
  return (
    <svg viewBox="0 0 300 300" className="h-full w-full overflow-visible" aria-hidden>
      <defs>
        <linearGradient id="paka" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={side} y2={side}><stop offset="0" stopColor={a} /><stop offset=".5" stopColor={b} /><stop offset="1" stopColor={c} /></linearGradient>
        <radialGradient id="pakag"><stop offset="0" stopColor="#b99bff" stopOpacity=".5" /><stop offset="1" stopColor="#b99bff" stopOpacity="0" /></radialGradient>
        <clipPath id="pakac"><rect x={P} y={P} width={side} height={side} rx="13" /></clipPath>
      </defs>
      <circle cx="150" cy="150" r="172" fill="url(#pakag)" className="pa-ka-glow" />
      <g transform={`translate(${off} ${off})`}>
        <rect y="7" width={side + P * 2} height={side + P * 2} rx="26" fill="#2b2d52" />
        <rect width={side + P * 2} height={side + P * 2} rx="26" fill="#8c92c8" /><rect y="2" width={side + P * 2} height={side + P * 2 - 2} rx="26" fill="#5d6190" />
        <rect x={P} y={P} width={side} height={side} rx="13" fill={SPACE.bare} />
        {ring.map(([x, y], i) => <g key={i}><rect x={X(x) + 2} y={X(y) + 2} width={C - 4} height={C - 4} rx="8" fill="none" stroke={SPACE.bareEdge} /><path d={`M${X(x) + 25} ${X(y) + 17}q0 8 8 8q-8 0 -8 8q0 -8 -8 -8q8 0 8 -8z`} fill={SPACE.star} opacity=".7" /></g>)}
        <g clipPath="url(#pakac)" stroke="url(#paka)" strokeWidth={C + 1} fill="none">
          {strokes.map(([x1, y1, x2, y2], i) => {
            const dx = Math.sign(x2 - x1) * 25, dy = Math.sign(y2 - y1) * 25;
            return <path key={i} d={`M${X(x1) + 25 - dx} ${X(y1) + 25 - dy}L${X(x2) + 25 + dx} ${X(y2) + 25 + dy}`} className="pa-ka-stroke" style={{ ...at(0.5 + i * 0.62), strokeDasharray: len + 2, strokeDashoffset: len + 2 }} />;
          })}
        </g>
        <rect x={X(1)} y={X(1)} width={C * 3} height={C * 3} rx="4" fill="#8c92c8" /><rect x={X(1)} y={X(1) + 2} width={C * 3} height={C * 3 - 2} rx="4" fill="#5d6190" /><path d={`M${X(1) + 6} ${X(4) + 1}h${C * 3 - 12}a6 6 0 0 1 -6 6h-${C * 3 - 24}a6 6 0 0 1 -6 -6z`} fill="#2b2d52" />
        <g className="pa-ka-bloom" style={at(3.05)}><rect x={X(1) + 5} y={X(1) + 5} width={C * 3 - 10} height={C * 3 - 10} rx="10" fill={PALETTES[0].deep} /><image href={toDataUrl(galaxySvg(1, true, 'kag', false))} x={X(1) - 6} y={X(1) - 6} width={C * 3 + 12} height={C * 3 + 12} /></g>
        <g className="pa-ka-painter"><image href={toDataUrl(painterSvg({ eyes: 'happy', color: a, p: 'kap' }))} x={X(0) - 3} y={X(0) - 24} width="56" height="71.7" /></g>
        {[[30, -16], [258, 26], [-12, 176], [276, 226], [150, 284]].map(([x, y], i) => <path key={i} d={`M${x} ${y - 11}q0 11 11 11q-11 0 -11 11q0 -11 -11 -11q11 0 11 -11z`} fill={[a, '#ffffff', b, c, '#ffe7a0'][i]} className="pa-ka-pop" style={at(3.15 + i * 0.07)} />)}
      </g>
    </svg>
  );
}

/** The home card's picture: a board half way, tilted a little. */
export function PaintPreview() {
  return <div className="w-full -rotate-[2deg] sm:w-[74%]"><PaintPicture board={DEMO} path="RULD" gid="paprev" tone={0} className="block h-auto w-full drop-shadow-[0_14px_22px_rgba(5,5,30,.5)]" /></div>;
}

const STEPS = {
  ko: [
    ['한 번 밀면 쭉 칠해져요', '판 어디서든 쓸거나 방향키를 눌러요. 벽에 닿을 때까지 미끄러지고, 지나간 칸은 모두 물들어요.'],
    ['빈 칸을 다 칠하면 완성', '칠한 칸은 다시 지나가도 괜찮아요. 남은 칸이 0이 되면 판 전체가 은하로 피어나요.'],
    ['못 돌아오는 길을 조심해요', '한 번 들어가면 나올 수 없는 길이 있어요. 순서를 먼저 그려 보고, 막히면 되돌리기.'],
    ['은하 판은 색이 두 가지', '색별을 지나면 붓 색이 바뀌어요. 칸에 보이는 기호의 색으로, 마지막에 칠한 색이 남아요.'],
  ],
  en: [
    ['One push paints the lane', 'Swipe anywhere or press an arrow key. You slide until a wall stops you, and every cell on the way takes the paint.'],
    ['Paint every cell to finish', 'Crossing painted cells again is fine. When none are left, the whole board blooms into a galaxy.'],
    ['Mind the one-way lanes', 'Some lanes let you in but not back out. Plan the order first, and undo when you get stuck.'],
    ['Galaxy boards use two colors', 'Passing a color star changes your brush. Match the sign in each cell: the last color painted stays.'],
  ],
} as const;

/** The entry screen's tutorial cards (server component). */
export function PaintTutorialSteps({ locale }: { locale: string }) {
  const steps = STEPS[locale === 'en' ? 'en' : 'ko'];
  const pic = (node: ReactNode) => <div className="w-[190px]">{node}</div>;
  const visuals = [
    pic(<PaintPicture board={DEMO} path="R" gid="patut1" className="block h-auto w-full" />),
    pic(<PaintPicture board={LESSONS[2].board} path="DRDU" gid="patut2" tone={1} className="block h-auto w-full" />),
    pic(<PaintPicture board={LESSONS[3].board} path="D" gid="patut3" tone={2} className="block h-auto w-full" />),
    pic(<PaintPicture board={LESSONS[4].board} path="RU" gid="patut4" tone={1} className="block h-auto w-full" />),
  ];
  return <InlineSteps steps={steps.map(([title, desc], i) => ({ title, desc, visual: visuals[i] }))} />;
}
