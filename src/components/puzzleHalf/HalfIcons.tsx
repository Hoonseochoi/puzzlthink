// 퍼즐하프 profile icons (hf-*), same 100×100 stone box as the crowns: go stones with a trait of the game, never medals.
//   hf-clear  the ten cuts of a day made: a stone cut in two, one half coral and one half blue, an eye on each
//   hf-first  1st place of a day: a night stone cut open on gold light, a pair of scales standing level on its head
//   hf-exact  exactly 50.0 : 50.0 on a hard shape: half a white stone and half a black one, met on a line of light
export const HF_TIERS = ['clear', 'first', 'exact'] as const;
export type HfTier = (typeof HF_TIERS)[number];
export const isHfTier = (s: string): s is HfTier => (HF_TIERS as readonly string[]).includes(s);
export const hfNameKey = (tier: HfTier) => `hf_${tier}`;

const K = '#120f1c', CX = 50, CY = 57, R = 34;
type Ramp = readonly [string, string, string];
const CORAL: Ramp = ['#ffd9cf', '#ff6b57', '#a3241b'], BLUE: Ramp = ['#d3e5ff', '#3f8cff', '#123f9c'];

/** Half a stone: the circle on one side of the vertical line x = 50, moved and turned as a whole. */
function Half({ id, left, ramp, dx, dy, turn, rim = K, eye }: { id: string; left: boolean; ramp: Ramp; dx: number; dy: number; turn: number; rim?: string; eye: React.ReactNode }) {
  const g = `${id}${left ? 'l' : 'r'}`, d = left ? `M50 ${CY - R} A${R} ${R} 0 0 0 50 ${CY + R} Z` : `M50 ${CY - R} A${R} ${R} 0 0 1 50 ${CY + R} Z`;
  return (
    <g transform={`translate(${dx} ${dy}) rotate(${turn} 50 ${CY})`}>
      <defs><radialGradient id={g} gradientUnits="userSpaceOnUse" cx={left ? 38 : 59} cy="42" r="50"><stop offset="0%" stopColor={ramp[0]} /><stop offset="42%" stopColor={ramp[1]} /><stop offset="100%" stopColor={ramp[2]} /></radialGradient></defs>
      <path d={d} fill={ramp[2]} stroke={rim} strokeWidth="2.2" strokeLinejoin="round" transform="translate(0 3)" />
      <path d={d} fill={`url(#${g})`} stroke={rim} strokeWidth="2.2" strokeLinejoin="round" />
      {eye}
    </g>
  );
}
const star = (x: number, y: number, r: number) => `M${x} ${y - r} L${x + r * 0.2} ${y - r * 0.2} L${x + r} ${y} L${x + r * 0.2} ${y + r * 0.2} L${x} ${y + r} L${x - r * 0.2} ${y + r * 0.2} L${x - r} ${y} L${x - r * 0.2} ${y - r * 0.2} Z`;

export function HfIconStone({ id, name, size, tier }: { id: string; name: string; size: number; tier: HfTier }) {
  const u = `hfi${id}`;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      {tier === 'clear' ? (
        <g transform="rotate(14 50 57)">
          <Half id={u} left ramp={CORAL} dx={-3.4} dy={2} turn={-5} eye={<><ellipse cx="33" cy="38" rx="8" ry="4" fill="#fff" opacity=".8" transform="rotate(-38 33 38)" /><rect x="35.4" y="49" width="7" height="13" rx="3.5" fill={K} /><circle cx="37.8" cy="52.6" r="1.5" fill="#fff" /><path d="M42 69 Q45.5 72.6 50 72.6" fill="none" stroke={K} strokeWidth="2.8" strokeLinecap="round" /></>} />
          <Half id={u} left={false} ramp={BLUE} dx={3.4} dy={-2} turn={5} eye={<><ellipse cx="62" cy="34.5" rx="6" ry="3" fill="#fff" opacity=".6" transform="rotate(26 62 34.5)" /><rect x="57.6" y="49" width="7" height="13" rx="3.5" fill={K} /><circle cx="60" cy="52.6" r="1.5" fill="#fff" /><path d="M50 72.6 Q54.5 72.6 58 69" fill="none" stroke={K} strokeWidth="2.8" strokeLinecap="round" /></>} />
          <path d="M50 12 V19 M50 95 V101" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity=".85" />
        </g>
      ) : tier === 'first' ? (
        <>
          <defs><linearGradient id={`${u}g`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ffb01f" /><stop offset="50%" stopColor="#fff8d2" /><stop offset="100%" stopColor="#ffb01f" /></linearGradient></defs>
          <circle cx={CX} cy={CY} r={R + 9} fill="#ffd84a" opacity=".2" />
          <path d={`M43 ${CY - R + 1} L57 ${CY - R + 1} L56 ${CY + R - 1} L44 ${CY + R - 1} Z`} fill={`url(#${u}g)`} />
          <Half id={u} left ramp={['#ff9e8c', '#7c1f38', '#1f0713']} dx={-4.4} dy={0} turn={-2} eye={<><ellipse cx="33" cy="38" rx="8" ry="3.8" fill="#fff" opacity=".6" transform="rotate(-38 33 38)" /><rect x="36" y="50" width="7" height="13" rx="3.5" fill="#fff6c8" /></>} />
          <Half id={u} left={false} ramp={['#9cc4ff', '#1f3f8f', '#070d2a']} dx={4.4} dy={0} turn={2} eye={<rect x="57" y="50" width="7" height="13" rx="3.5" fill="#fff6c8" />} />
          <path d={star(50, 57, 9)} fill="#fff" />
          {/* the scales, dead level */}
          <g stroke={K} strokeLinejoin="round">
            <path d="M47.4 25 L50 7 L52.6 25 Z" fill="#ffd84a" strokeWidth="1.8" />
            <rect x="24" y="6.4" width="52" height="4.6" rx="2.3" fill="#ffd84a" strokeWidth="1.8" />
            <circle cx="50" cy="8.6" r="4" fill="#fff6c8" strokeWidth="1.8" />
            <circle cx="26" cy="2.4" r="6.4" fill="#ff6b57" strokeWidth="1.8" /><circle cx="74" cy="2.4" r="6.4" fill="#3f8cff" strokeWidth="1.8" />
          </g>
          <ellipse cx="24" cy=".4" rx="2.2" ry="1.4" fill="#fff" opacity=".85" /><ellipse cx="72" cy=".4" rx="2.2" ry="1.4" fill="#fff" opacity=".85" />
        </>
      ) : (
        <>
          <defs>
            <radialGradient id={`${u}h`}><stop offset="55%" stopColor="#ffd84a" stopOpacity=".6" /><stop offset="100%" stopColor="#ffd84a" stopOpacity="0" /></radialGradient>
            <linearGradient id={`${u}v`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#fff" /><stop offset="50%" stopColor="#ffe98f" /><stop offset="100%" stopColor="#ffb01f" /></linearGradient>
          </defs>
          <circle cx={CX} cy={CY} r={R + 15} fill={`url(#${u}h)`} />
          {[...Array(12)].map((_, i) => { const a = (i * Math.PI) / 6 + Math.PI / 12, r0 = R + 5, r1 = R + (i % 2 ? 9 : 12), n = (v: number) => Math.round(v * 10) / 10; return <path key={i} d={`M${n(CX + Math.cos(a) * r0)} ${n(CY + Math.sin(a) * r0)} L${n(CX + Math.cos(a) * r1)} ${n(CY + Math.sin(a) * r1)}`} stroke="#ffd84a" strokeWidth="2.6" strokeLinecap="round" />; })}
          <Half id={u} left ramp={['#ffffff', '#f1ecdf', '#a99c86']} dx={-1.6} dy={0} turn={0} eye={<><rect x="35.6" y="49" width="7.4" height="14" rx="3.7" fill={K} /><circle cx="38.2" cy="53" r="1.6" fill="#fff" /><path d="M42 70 Q45 74 50 74" fill="none" stroke={K} strokeWidth="2.8" strokeLinecap="round" /></>} />
          <Half id={u} left={false} ramp={['#8b86a4', '#2a2638', '#07060d']} dx={1.6} dy={0} turn={0} eye={<><ellipse cx="63" cy="36" rx="6.4" ry="3.2" fill="#fff" opacity=".45" transform="rotate(28 63 36)" /><rect x="57" y="49" width="7.4" height="14" rx="3.7" fill="#fff6e0" /><path d="M50 74 Q55 74 58 70" fill="none" stroke="#fff6e0" strokeWidth="2.8" strokeLinecap="round" /></>} />
          <path d="M50 8 L52.2 57 L50 104 L47.8 57 Z" fill={`url(#${u}v)`} stroke="#b36b00" strokeWidth=".7" />
          <path d={star(50, 13, 12)} fill="#fff" stroke="#ffb01f" strokeWidth="1.5" strokeLinejoin="round" />
          <path d={star(84, 27, 5)} fill="#ffe98f" /><path d={star(15, 33, 4)} fill="#ffe98f" />
        </>
      )}
    </svg>
  );
}
