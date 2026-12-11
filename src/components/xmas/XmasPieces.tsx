// Christmas pieces drawn inside a logic board's SVG (looks only). Sizes follow the stone they sit on (r = its radius).
import type { CSSProperties } from 'react';
import { XMAS } from '@/lib/xmasTheme';
import { starPath } from '@/lib/slitherGlyphs';

/** A little Santa hat worn tilted, inside the stone's own cell so the lines round it stay readable. */
export function SantaHat({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g transform={`translate(${cx} ${cy}) rotate(14) scale(${r})`} pointerEvents="none">
      <path d="M-.62 -.74Q-.42 -1.4 .18 -1.4Q.72 -1.36 .96 -.92Q.7 -1.04 .56 -.98L.62 -.74Z" fill={XMAS.red} stroke="#8f1526" strokeWidth={0.05} strokeLinejoin="round" />
      <rect x={-0.76} y={-0.86} width={1.5} height={0.27} rx={0.135} fill="#ffffff" stroke="#cfd8dc" strokeWidth={0.035} />
      <circle cx={1} cy={-0.86} r={0.17} fill="#ffffff" stroke="#cfd8dc" strokeWidth={0.035} />
    </g>
  );
}

/** A snowman's carrot nose for a white stone. */
export const Carrot = ({ cx, cy, r }: { cx: number; cy: number; r: number }) => (
  <path transform={`translate(${cx} ${cy}) scale(${r})`} d="M-.06 .16Q.02 .08 .12 .14L.52 .33L.06 .38Q-.1 .3 -.06 .16Z" fill="#ff8a2b" stroke="#b9560c" strokeWidth={0.03} strokeLinejoin="round" pointerEvents="none" />
);

/** The gold cap and loop that make a round stone a tree ornament. */
export const OrnamentCap = ({ cx, cy, r }: { cx: number; cy: number; r: number }) => (
  <g transform={`translate(${cx} ${cy}) scale(${r})`} pointerEvents="none">
    <circle cy={-1.22} r={0.13} fill="none" stroke="#c98a00" strokeWidth={0.08} />
    <rect x={-0.27} y={-1.13} width={0.54} height={0.26} rx={0.07} fill={XMAS.gold} stroke="#c98a00" strokeWidth={0.05} />
  </g>
);

/** A gold tree-topper star. */
export const GoldStar = ({ cx, cy, r }: { cx: number; cy: number; r: number }) => (
  <path transform={`translate(${cx} ${cy})`} d={starPath(r, 0.52)} fill={XMAS.gold} stroke="#c98a00" strokeWidth={r * 0.07} strokeLinejoin="round" pointerEvents="none" />
);

/** A fairy-light bulb in the middle of a line. Solved boards light up (`lit`), one after another when motion is allowed. */
export function Bulb({ x, y, k = 0, color = XMAS.bulbs[k % XMAS.bulbs.length], lit, motion, delay = 0 }: { x: number; y: number; k?: number; color?: string; lit: boolean; motion: boolean; delay?: number }) {
  const style = lit && motion ? ({ '--slx-d': `${delay}ms` } as CSSProperties) : undefined;
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      {lit && <circle r={0.27} fill={color} fillOpacity={0.3} className={motion ? 'slx-glow' : undefined} style={style} />}
      <circle r={0.085} fill={color} stroke="#ffffff" strokeWidth={0.022} className={lit && motion ? 'slx-bulb' : undefined} style={style} />
      <circle cx={-0.026} cy={-0.028} r={0.022} fill="#ffffff" opacity={0.85} />
    </g>
  );
}
