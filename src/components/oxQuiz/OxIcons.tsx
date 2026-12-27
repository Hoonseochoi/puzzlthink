// OX:실력과운 profile icons (ox-*), same 100×100 stone box as the crowns: go stones with a trait of the game, never medals.
//   ox-skill  1–12 passed, all that is knowledge: a paper-white stone in round spectacles, a red pencil behind its ear
//   ox-fate   16 passed, where knowing ends: a night stone with a third eye open, stars going round it
//   ox-king   all twenty: a gold stone crowned with O and X, on an open book of light
//   ox-first  first of a day: a black stone in the winged hat and paper flowers of the top scholar (장원급제)
//   ox-solo   the solo mode's walking encyclopedia: a green stone under a mortarboard whose tassel is an O and an X
export const OX_TIERS = ['skill', 'fate', 'king', 'first', 'solo'] as const;
export type OxTier = (typeof OX_TIERS)[number];
export const isOxTier = (s: string): s is OxTier => (OX_TIERS as readonly string[]).includes(s);
export const oxNameKey = (tier: OxTier) => `ox_${tier}`;

const K = '#120f1c', CX = 50, CY = 57, R = 34, RED = '#e4203a', BLUE = '#2f57ff', GOLD = '#ffd45e';
type Ramp = readonly [string, string, string];
const RAMPS: Record<OxTier, Ramp> = { skill: ['#ffffff', '#f4efe2', '#a99c86'], fate: ['#9a6cf0', '#3a1d78', '#0e0524'], king: ['#fff6c8', '#ffc93c', '#a85e00'], first: ['#7d7a90', '#262334', '#07060d'], solo: ['#c9f7d9', '#2f9c6a', '#0b4530'] };
const n = (v: number) => Math.round(v * 10) / 10;
const star = (x: number, y: number, r: number) => `M${x} ${n(y - r)} L${n(x + r * 0.22)} ${n(y - r * 0.22)} L${n(x + r)} ${y} L${n(x + r * 0.22)} ${n(y + r * 0.22)} L${x} ${n(y + r)} L${n(x - r * 0.22)} ${n(y + r * 0.22)} L${n(x - r)} ${y} L${n(x - r * 0.22)} ${n(y - r * 0.22)} Z`;
const Eyes = ({ c = K, y = 53, gap = 11 }: { c?: string; y?: number; gap?: number }) => <>{[-1, 1].map((s) => <g key={s}><rect x={CX + s * gap - 3.4} y={y} width="6.8" height="12.5" rx="3.4" fill={c} /><circle cx={CX + s * gap - 1} cy={y + 3.6} r="1.5" fill={c === K ? '#fff' : K} /></g>)}</>;
const Smile = ({ c = K, y = 72, w = 7 }: { c?: string; y?: number; w?: number }) => <path d={`M${CX - w} ${y} Q${CX} ${y + 6} ${CX + w} ${y}`} fill="none" stroke={c} strokeWidth="2.9" strokeLinecap="round" />;
const O = ({ x, y, r, c = RED, w = 3.4 }: { x: number; y: number; r: number; c?: string; w?: number }) => <><circle cx={x} cy={y} r={r} fill="none" stroke={K} strokeWidth={w + 2.4} /><circle cx={x} cy={y} r={r} fill="none" stroke={c} strokeWidth={w} /></>;
const X = ({ x, y, r, c = BLUE, w = 3.8 }: { x: number; y: number; r: number; c?: string; w?: number }) => { const d = `M${x - r} ${y - r} L${x + r} ${y + r} M${x + r} ${y - r} L${x - r} ${y + r}`; return <><path d={d} stroke={K} strokeWidth={w + 2.6} strokeLinecap="round" /><path d={d} stroke={c} strokeWidth={w} strokeLinecap="round" /></>; };

export function OxIconStone({ id, name, size, tier }: { id: string; name: string; size: number; tier: OxTier }) {
  const u = `oxi${id}`, ramp = RAMPS[tier];
  const stone = (
    <>
      <circle cx={CX} cy={CY + 3} r={R} fill={ramp[2]} stroke={K} strokeWidth="2.2" />
      <circle cx={CX} cy={CY} r={R} fill={`url(#${u}s)`} stroke={K} strokeWidth="2.2" />
    </>);
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs><radialGradient id={`${u}s`} gradientUnits="userSpaceOnUse" cx="38" cy="40" r="54"><stop offset="0%" stopColor={ramp[0]} /><stop offset="44%" stopColor={ramp[1]} /><stop offset="100%" stopColor={ramp[2]} /></radialGradient></defs>
      {tier === 'skill' ? (
        <>
          <g transform="rotate(38 80 34)"><path d="M75 6 h10 v36 l-5 10 l-5 -10 Z" fill={RED} stroke={K} strokeWidth="2" strokeLinejoin="round" /><path d="M75 42 h10 l-5 10 Z" fill="#ffe2b8" stroke={K} strokeWidth="1.6" strokeLinejoin="round" /><rect x="75" y="1" width="10" height="7" rx="3" fill="#ffb3bd" stroke={K} strokeWidth="1.8" /></g>
          {stone}
          <ellipse cx="33" cy="36" rx="9" ry="4.4" fill="#fff" opacity=".95" transform="rotate(-36 33 36)" />
          <Eyes gap={13} y={51.5} />
          {[-1, 1].map((s) => <circle key={s} cx={CX + s * 13} cy="57.6" r="11" fill="#bfe3ff" fillOpacity=".28" stroke={K} strokeWidth="3" />)}
          <path d="M47.6 56 Q50 53.6 52.4 56 M26 55 L17.4 51 M74 55 L82.6 51" fill="none" stroke={K} strokeWidth="2.8" strokeLinecap="round" />
          <Smile y={75} w={6} />
          <O x={50} y={33.5} r={5.4} w={3} />
        </>
      ) : tier === 'fate' ? (
        <>
          <circle cx={CX} cy={CY} r={R + 11} fill="#8b5cff" opacity=".2" />
          <ellipse cx={CX} cy={CY} rx="49" ry="15" fill="none" stroke={GOLD} strokeWidth="2.4" strokeDasharray="60 200" strokeDashoffset="-150" transform={`rotate(-18 ${CX} ${CY})`} opacity=".9" />
          {stone}
          <ellipse cx="32" cy="38" rx="8" ry="3.8" fill="#fff" opacity=".5" transform="rotate(-38 32 38)" />
          <path d="M36 40 Q50 25.6 64 40 Q50 54.4 36 40 Z" fill="#fff6dc" stroke={GOLD} strokeWidth="2.6" strokeLinejoin="round" /><circle cx={CX} cy="40" r="6" fill="#7a2bd6" /><circle cx={CX} cy="40" r="2.8" fill={K} /><circle cx="48.2" cy="38" r="1.5" fill="#fff" />
          {[-1, 1].map((s) => <path key={s} d={`M${CX + s * 18} 62 Q${CX + s * 12.4} 67 ${CX + s * 7} 62`} fill="none" stroke={GOLD} strokeWidth="3" strokeLinecap="round" />)}
          <Smile c={GOLD} y={75} w={6} />
          <path d="M6.5 71 A49 15 -18 0 0 94 40" fill="none" stroke={GOLD} strokeWidth="2.6" />
          <path d={star(13, 24, 8)} fill={GOLD} /><path d={star(88, 20, 5.4)} fill="#fff" /><path d={star(91, 78, 6)} fill={GOLD} /><circle cx="22" cy="75.4" r="4.6" fill={RED} stroke={K} strokeWidth="1.8" /><circle cx="80" cy="54.6" r="4.6" fill={BLUE} stroke={K} strokeWidth="1.8" />
        </>
      ) : tier === 'king' ? (
        <>
          <defs>
            <radialGradient id={`${u}h`}><stop offset="45%" stopColor="#ffe07a" stopOpacity=".85" /><stop offset="100%" stopColor="#ffb01f" stopOpacity="0" /></radialGradient>
            <linearGradient id={`${u}c`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#fff3b0" /><stop offset="100%" stopColor="#f0a000" /></linearGradient>
          </defs>
          <g transform="translate(50 99) scale(.93) translate(-50 -99)">
          <circle cx={CX} cy="54" r="54" fill={`url(#${u}h)`} />
          {[...Array(16)].map((_, i) => { const a = (i * Math.PI) / 8, r1 = i % 2 ? 50 : 56; return <path key={i} d={`M${n(50 + Math.cos(a) * 40)} ${n(54 + Math.sin(a) * 40)} L${n(50 + Math.cos(a) * r1)} ${n(54 + Math.sin(a) * r1)}`} stroke="#ffcf3f" strokeWidth="2.8" strokeLinecap="round" />; })}
          {/* the book it stands on */}
          <path d="M50 97 Q32 85 7 91 L7 78 Q32 72 50 84 Q68 72 93 78 L93 91 Q68 85 50 97 Z" fill="#fffaf0" stroke={K} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M50 84 V97 M14 83.4 Q28 80.6 41 86 M86 83.4 Q72 80.6 59 86" fill="none" stroke="#b9a67c" strokeWidth="1.6" strokeLinecap="round" />
          <g transform="translate(0 -4)">
            {stone}
            <ellipse cx="32" cy="44" rx="7.4" ry="3.8" fill="#fff" opacity=".95" transform="rotate(-42 32 44)" />
            <Eyes gap={12} y={54} />
            {[-1, 1].map((s) => <circle key={s} cx={CX + s * 12} cy="60" r="10.4" fill="#fff" fillOpacity=".22" stroke={K} strokeWidth="2.8" />)}
            <path d="M47.9 59 Q50 57 52.1 59" fill="none" stroke={K} strokeWidth="2.6" strokeLinecap="round" />
            <Smile y={75} w={7} />
            <path d="M24 38 L19 8 L35 21 L50 0 L65 21 L81 8 L76 38 Q50 29 24 38 Z" fill={`url(#${u}c)`} stroke={K} strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M24.6 33.6 Q50 24.4 75.4 33.6" fill="none" stroke="#fff6c8" strokeWidth="2" opacity=".9" />
            <circle cx="19" cy="7" r="4" fill={RED} stroke={K} strokeWidth="1.8" /><circle cx="81" cy="7" r="4" fill={BLUE} stroke={K} strokeWidth="1.8" /><circle cx={CX} cy="0" r="5" fill="#fff" stroke={K} strokeWidth="2" />
            <O x={40.5} y={23.4} r={4.4} w={2.8} /><X x={59.5} y={23.4} r={3.8} w={3} />
          </g>
          <path d={star(8, 34, 7)} fill="#fff" /><path d={star(93, 40, 5.4)} fill="#fff" />
          </g>
        </>
      ) : tier === 'first' ? (
        <g transform="translate(0 4)">
          <circle cx={CX} cy={CY} r={R + 9} fill={RED} opacity=".2" />
          {stone}
          <ellipse cx="31" cy="46" rx="6.6" ry="3.4" fill="#fff" opacity=".45" transform="rotate(-46 31 46)" />
          <Eyes c="#fff6e0" y={54} /><Smile c="#fff6e0" />
          <circle cx="30" cy="69" r="4.4" fill={RED} opacity=".5" /><circle cx="70" cy="69" r="4.4" fill={RED} opacity=".5" />
          {/* the winged hat */}
          <ellipse cx="13" cy="37" rx="15" ry="5.4" fill="#5a5080" stroke={K} strokeWidth="2.2" transform="rotate(-9 13 37)" /><ellipse cx="87" cy="37" rx="15" ry="5.4" fill="#5a5080" stroke={K} strokeWidth="2.2" transform="rotate(9 87 37)" />
          <path d="M21 45 Q20 30 32 28 Q34 9 50 9 Q66 9 68 28 Q80 30 79 45 Q50 33 21 45 Z" fill="#453c66" stroke={K} strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M32 29 Q50 21 68 29" fill="none" stroke="#a79cd0" strokeWidth="2" />
          {/* paper flowers on two long sprigs */}
          <path d="M44 24 Q34 -4 14 1 M56 24 Q66 -8 88 -1" fill="none" stroke={K} strokeWidth="3.6" strokeLinecap="round" /><path d="M44 24 Q34 -4 14 1 M56 24 Q66 -8 88 -1" fill="none" stroke="#54c07a" strokeWidth="1.9" strokeLinecap="round" />
          {([[14, 1, RED], [27, 0, GOLD], [38, 10, '#5aa2ff'], [88, -1, RED], [74, -2, GOLD], [62, 9, '#5aa2ff']] as const).map(([x, y, c]) => <g key={`${x}`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={n(x + Math.cos((a * Math.PI) / 180) * 3.5)} cy={n(y + Math.sin((a * Math.PI) / 180) * 3.5)} r="2.9" fill={c} stroke={K} strokeWidth=".9" />)}<circle cx={x} cy={y} r="2.1" fill="#fff" /></g>)}
          <O x={50} y={20.6} r={4.6} c={GOLD} w={2.6} />
        </g>
      ) : (
        <>
          {stone}
          <ellipse cx="31" cy="46" rx="6.6" ry="3.4" fill="#fff" opacity=".65" transform="rotate(-46 31 46)" />
          <Eyes y={54} /><path d="M35 48.6 L43 50.4 M65 48.6 L57 50.4" stroke={K} strokeWidth="2.4" strokeLinecap="round" /><Smile y={72} w={7.5} />
          <path d="M27 34 V44 Q50 54 73 44 V34 Z" fill="#1b2440" stroke={K} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M50 10 L97 27 L50 44 L3 27 Z" fill="#27335a" stroke={K} strokeWidth="2.4" strokeLinejoin="round" /><path d="M12 27 L50 13.6 L88 27" fill="none" stroke="#6f80bd" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M50 27 Q76 28 85 34 V50" fill="none" stroke={K} strokeWidth="4" strokeLinecap="round" /><path d="M50 27 Q76 28 85 34 V50" fill="none" stroke={GOLD} strokeWidth="2.2" strokeLinecap="round" /><circle cx={CX} cy="27" r="3" fill={GOLD} stroke={K} strokeWidth="1.4" />
          <O x={85} y={58} r={6} w={3.2} /><X x={85} y={76} r={4.6} w={3.4} />
        </>
      )}
    </svg>
  );
}
