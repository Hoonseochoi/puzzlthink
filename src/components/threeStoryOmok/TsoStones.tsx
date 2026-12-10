import { N_CELLS, cellAt, type TsoSeat } from '@/lib/threeStoryOmok';
import TsoBoard from './TsoBoard';

const FACE = { 0: ['#6b6f7a', '#24262c', '#0b0c0f'], 1: ['#ffffff', '#eceae4', '#c9c5bb'] } as const;
const SIDE = { 0: '#15161a', 1: '#b3aea1' } as const;

/** A small stone (a disc seen at a tilt), for seat cards and legends. `levels` draws a little tower. */
export function StoneIcon({ seat, size = 24, glow = false, levels = 1 }: { seat: TsoSeat; size?: number; glow?: boolean; levels?: 1 | 2 | 3 }) {
  const id = `tsoi${seat}`;
  const h = 6 * levels;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="shrink-0">
      <defs>
        <radialGradient id={id} cx="38%" cy="30%" r="75%"><stop offset="0%" stopColor={FACE[seat][0]} /><stop offset="55%" stopColor={FACE[seat][1]} /><stop offset="100%" stopColor={FACE[seat][2]} /></radialGradient>
      </defs>
      {glow && <ellipse cx="16" cy={22 - h / 2} rx="15" ry="11" fill="#f5b83d" opacity=".35" />}
      {Array.from({ length: levels }, (_, k) => {
        const y = 24 - (k + 1) * 6;
        return (
          <g key={k}>
            <path d={`M3 ${y}A13 8.5 0 0 0 29 ${y}L29 ${y + 5}A13 8.5 0 0 1 3 ${y + 5}Z`} fill={SIDE[seat]} stroke="#000" strokeOpacity=".35" strokeWidth=".6" />
            <ellipse cx="16" cy={y} rx="13" ry="8.5" fill={`url(#${id})`} stroke={levels === 3 && k === 2 ? '#f5b83d' : '#000'} strokeOpacity={levels === 3 && k === 2 ? 1 : 0.35} strokeWidth={levels === 3 && k === 2 ? 2 : 0.6} />
          </g>
        );
      })}
      <ellipse cx="12" cy={24 - levels * 6 - 2.6} rx="4.4" ry="2.2" fill="#fff" opacity={seat === 0 ? 0.18 : 0.55} />
    </svg>
  );
}

/** A position for the entry screen and the home card: a black line ready to climb, a white tower, covered stones. */
export function sampleStacks(): TsoSeat[][] {
  const s: TsoSeat[][] = Array.from({ length: N_CELLS }, () => []);
  const put = (q: number, r: number, st: TsoSeat[]) => { const c = cellAt(q, r); if (c >= 0) s[c] = st; };
  put(-2, 0, [0]); put(-1, 0, [1, 0]); put(0, 0, [0]); put(1, 0, [1, 1, 0]); // a black line with a cover and a tower
  put(0, -1, [1, 1]); put(1, -1, [0, 1, 1]); put(2, -1, [1]); put(-1, 1, [1]); put(0, 1, [0, 1]); put(2, 1, [0]);
  put(-3, 2, [1]); put(3, -3, [0]); put(-2, -2, [1]); put(1, 2, [0, 0]); put(-1, -1, [0]); put(3, 0, [1]);
  return s;
}

export function TsoBoardArt({ className = '' }: { className?: string }) {
  return <TsoBoard view={{ stacks: sampleStacks(), win: [] }} className={className} label="3층 오목" />;
}
