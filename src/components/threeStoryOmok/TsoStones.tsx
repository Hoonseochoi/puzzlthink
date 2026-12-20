import { N_CELLS, cellAt, type TsoSeat } from '@/lib/threeStoryOmok';
import TsoBoard from './TsoBoard';
import { TSO_GOLD, TSO_SEAT } from './palette';

/** A small glossy character stone (a disc seen at a tilt, eyes on top), for seat cards and legends. `levels` draws a little tower. */
export function StoneIcon({ seat, size = 24, glow = false, levels = 1 }: { seat: TsoSeat; size?: number; glow?: boolean; levels?: 1 | 2 | 3 }) {
  const c = TSO_SEAT[seat];
  const id = `tsoi${seat}`;
  const h = 6 * levels;
  const top = 24 - levels * 6;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="shrink-0 overflow-visible">
      <defs>
        <radialGradient id={id} cx="36%" cy="28%" r="78%"><stop offset="0%" stopColor={c.light} /><stop offset="45%" stopColor={c.base} /><stop offset="100%" stopColor={c.dark} /></radialGradient>
      </defs>
      {glow && <ellipse cx="16" cy={22 - h / 2} rx="16" ry="12" fill={c.base} opacity=".35" />}
      {Array.from({ length: levels }, (_, k) => {
        const y = 24 - (k + 1) * 6;
        const gold = levels === 3 && k === 2;
        return (
          <g key={k}>
            <path d={`M3 ${y}A13 8.5 0 0 0 29 ${y}L29 ${y + 5}A13 8.5 0 0 1 3 ${y + 5}Z`} fill={c.side} stroke="#000" strokeOpacity=".35" strokeWidth=".6" />
            <ellipse cx="16" cy={y} rx="13" ry="8.5" fill={`url(#${id})`} stroke={gold ? TSO_GOLD : '#fff'} strokeOpacity={gold ? 1 : 0.65} strokeWidth={gold ? 2 : 1} />
          </g>
        );
      })}
      <ellipse cx="12" cy={top - 3.4} rx="4.6" ry="1.9" fill="#fff" opacity=".4" />
      <ellipse cx="12.4" cy={top + 0.4} rx="1.5" ry="2.4" fill="#fff" /><ellipse cx="19.6" cy={top + 0.4} rx="1.5" ry="2.4" fill="#fff" />
    </svg>
  );
}

/** A position for the entry screen and the home card: a rose line with a cover and a tower, two linked third-level stones, covered stones. */
export function sampleStacks(): TsoSeat[][] {
  const s: TsoSeat[][] = Array.from({ length: N_CELLS }, () => []);
  const put = (q: number, r: number, st: TsoSeat[]) => { const c = cellAt(q, r); if (c >= 0) s[c] = st; };
  put(-2, 0, [0]); put(-1, 0, [1, 0]); put(0, 0, [0]); put(1, 0, [1, 1, 0]); // a rose line with a cover and a tower
  put(0, -1, [1, 1]); put(1, -1, [0, 1, 1]); put(2, -1, [1]); put(-1, 1, [1]); put(0, 1, [0, 1]); put(2, 1, [0]);
  put(2, 0, [1, 0, 0]); put(-3, 2, [1]); put(3, -3, [0]); // (1,0)+(2,0): two linked rose third levels put(-2, -2, [1]); put(1, 2, [0, 0]); put(-1, -1, [0]); put(3, 0, [1]);
  return s;
}

export function TsoBoardArt({ className = '' }: { className?: string }) {
  return <TsoBoard view={{ stacks: sampleStacks(), win: [] }} className={className} label="3층 오목" />;
}
