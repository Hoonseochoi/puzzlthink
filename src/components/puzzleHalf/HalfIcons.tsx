// 퍼즐하프 profile icons (hf-*), same 100×100 stone box as the crowns: go stones with a trait of the game, never medals.
//   hf-clear  the ten cuts of a day made: a stone cut in two, one half coral and one half blue, an eye on each
//   hf-first  1st place of a day: a night stone cut open on gold light, a pair of scales standing level on its head
//   hf-exact  exactly 50.0 : 50.0 on a hard shape: half a white stone and half a black one, met on a line of light
//   hf-radiant 「찬란한 반반」 exactly 50.0 : 50.0 on a HELL shape, the grandest of the four: half a stone of day (sunrise, a sun on
//             it) and half a stone of night (stars, a moon), a blade of light between them, gold wing and silver wing, a crown
//             that is half sun and half moon, and a turning ring of all colours behind
export const HF_TIERS = ['clear', 'first', 'exact', 'radiant'] as const;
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

const at = (r: number, deg: number, cy = CY) => { const a = (deg * Math.PI) / 180, n = (v: number) => Math.round(v * 100) / 100; return `${n(CX + Math.cos(a) * r)} ${n(cy + Math.sin(a) * r)}`; };
const PRISM = ['#ff5a6a', '#ff9a3c', '#ffe04a', '#7ae86a', '#3fd8d0', '#4f9cff', '#8f6aff', '#ff6ad0'];
/** Seven feathers of the left wing; the right one is its mirror. */
const WING = [[-160, 53, 8.4], [-172, 55, 8.2], [176, 54, 8], [164, 51, 7.6], [152, 47, 7]] as const;
const feather = ([deg, len, w]: (typeof WING)[number]) => `M${at(R - 6, deg)} L${at(R + 2, deg - w)} Q${at(len - 3, deg - w * 0.72)} ${at(len, deg)} Q${at(len - 6, deg + w * 0.9)} ${at(R + 1, deg + w)} Z`;
const RADIANT_CSS = `.hf-rd-spin{animation:hf-rd-spin 26s linear infinite;transform-origin:50px 57px;transform-box:view-box}
@keyframes hf-rd-spin{to{transform:rotate(360deg)}}
.hf-rd-beat{animation:hf-rd-beat 3.4s ease-in-out infinite;transform-origin:50px 57px;transform-box:view-box}
@keyframes hf-rd-beat{0%,100%{opacity:.62;transform:scale(.97)}50%{opacity:1;transform:scale(1.05)}}
.hf-rd-blade{animation:hf-rd-blade 3.4s cubic-bezier(.5,0,.3,1) infinite}
@keyframes hf-rd-blade{0%{transform:translateY(-74px)}46%,100%{transform:translateY(84px)}}
.hf-rd-glint{animation:hf-rd-glint 3.4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes hf-rd-glint{0%,100%{opacity:.25;transform:scale(.5)}50%{opacity:1;transform:scale(1.1) rotate(45deg)}}
.hf-rd-top{animation:hf-rd-top 3.4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes hf-rd-top{0%,100%{transform:scale(.86)}50%{transform:scale(1.14)}}
@media (prefers-reduced-motion:reduce){.hf-rd-spin,.hf-rd-beat,.hf-rd-top{animation:none}.hf-rd-blade{animation:none;opacity:0}.hf-rd-glint{animation:none;opacity:.9}}`;

function Radiant({ u }: { u: string }) {
  const L = `M50 ${CY - R} A${R} ${R} 0 0 0 50 ${CY + R} Z`, Q = `M50 ${CY - R} A${R} ${R} 0 0 1 50 ${CY + R} Z`;
  return (
    <>
      <style>{RADIANT_CSS}</style>
      <defs>
        <radialGradient id={`${u}a`}><stop offset="52%" stopColor="#fff3b0" stopOpacity=".95" /><stop offset="76%" stopColor="#ffc24a" stopOpacity=".42" /><stop offset="100%" stopColor="#ff8a5a" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${u}d`} x1=".2" y1="0" x2=".6" y2="1"><stop offset="0%" stopColor="#fffbe0" /><stop offset="34%" stopColor="#ffd45a" /><stop offset="70%" stopColor="#ff7a4d" /><stop offset="100%" stopColor="#d02a5a" /></linearGradient>
        <linearGradient id={`${u}n`} x1=".7" y1="0" x2=".3" y2="1"><stop offset="0%" stopColor="#8fd8ff" /><stop offset="30%" stopColor="#3f6af5" /><stop offset="68%" stopColor="#3a1f9c" /><stop offset="100%" stopColor="#150a3f" /></linearGradient>
        <linearGradient id={`${u}g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#fffbe0" /><stop offset="45%" stopColor="#ffd23f" /><stop offset="100%" stopColor="#c47a08" /></linearGradient>
        <linearGradient id={`${u}s`} x1="1" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ffffff" /><stop offset="45%" stopColor="#bcd4ff" /><stop offset="100%" stopColor="#5a6ad0" /></linearGradient>
        <linearGradient id={`${u}b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#fff" stopOpacity="0" /><stop offset="50%" stopColor="#fff" /><stop offset="100%" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <clipPath id={`${u}l`}><path d={L} /></clipPath><clipPath id={`${u}r`}><path d={Q} /></clipPath>
        <clipPath id={`${u}k`}><path d={`M50 4 L54.6 ${CY} L50 106 L45.4 ${CY} Z`} /></clipPath>
      </defs>
      {/* light, and the turning ring of all colours */}
      <circle className="hf-rd-beat" cx={CX} cy={CY} r={R + 23} fill={`url(#${u}a)`} />
      <g className="hf-rd-spin">
        {[...Array(24)].map((_, i) => { const a = i * 15, long = i % 3 === 0; return <path key={i} d={`M${at(R + 3, a - 5.4)} L${at(R + (long ? 19 : 12), a)} L${at(R + 3, a + 5.4)} Z`} fill={PRISM[i % 8]} stroke="#fff" strokeWidth=".7" strokeLinejoin="round" />; })}
      </g>
      {/* a wing of gold and a wing of silver */}
      {[false, true].map((night) => (
        <g key={String(night)} transform={night ? 'translate(100 0) scale(-1 1)' : undefined}>
          {WING.map((w, i) => <path key={i} d={feather(w)} fill={`url(#${u}${night ? 's' : 'g'})`} stroke={night ? '#1c1a5a' : '#7a3a04'} strokeWidth="1.5" strokeLinejoin="round" />)}
        </g>
      ))}
      {/* the stone: day and night, a finger apart */}
      <circle cx={CX} cy={CY + 3} r={R + 1.6} fill="#120a2a" />
      <g transform="translate(-1.7 0)">
        <path d={L} fill={`url(#${u}d)`} stroke="#6a1a10" strokeWidth="2.2" strokeLinejoin="round" />
        <g clipPath={`url(#${u}l)`}>
          <circle cx="50" cy="99" r="27" fill="#ffd86a" opacity=".4" /><circle cx="50" cy="99" r="22" fill="#fff0a0" opacity=".6" /><circle cx="50" cy="99" r="16" fill="#fffbe0" opacity=".9" />
          <ellipse cx="33" cy="37" rx="10" ry="4.6" fill="#fff" opacity=".9" transform="rotate(-40 33 37)" />
        </g>
        <path d="M34.4 57.4 Q38.8 50.4 43.2 57.4" fill="none" stroke="#4a1210" strokeWidth="3.4" strokeLinecap="round" />
        <ellipse cx="32.6" cy="64.6" rx="4" ry="2.4" fill="#ff4f6a" opacity=".65" />
        <path d="M43 66.4 Q46 70.4 50 70.4" fill="none" stroke="#4a1210" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g transform="translate(1.7 0)">
        <path d={Q} fill={`url(#${u}n)`} stroke="#0a0630" strokeWidth="2.2" strokeLinejoin="round" />
        <g clipPath={`url(#${u}r)`}>
          <path d="M70 32 A9 9 0 1 0 78 45 A8 8 0 0 1 70 32 Z" fill="#fffbe0" />
          <path d={star(59, 37, 3.4)} fill="#fff" /><path d={star(76, 66, 3)} fill="#bfe8ff" /><path d={star(62, 82, 3.6)} fill="#fff" /><circle cx="70" cy="77" r="1.2" fill="#fff" /><circle cx="55" cy="45.6" r="1" fill="#fff" /><circle cx="80" cy="56" r="1.1" fill="#fff" />
        </g>
        <path d="M56.8 57.4 Q61.2 50.4 65.6 57.4" fill="none" stroke="#fff6e0" strokeWidth="3.4" strokeLinecap="round" />
        <ellipse cx="67.4" cy="64.6" rx="4" ry="2.4" fill="#ff7ad8" opacity=".6" />
        <path d="M50 70.4 Q54 70.4 57 66.4" fill="none" stroke="#fff6e0" strokeWidth="3" strokeLinecap="round" />
      </g>
      {/* the blade of light between them */}
      <path d={`M50 4 L53.4 ${CY} L50 106 L46.6 ${CY} Z`} fill="#fffef0" stroke="#ffc83a" strokeWidth=".9" strokeLinejoin="round" />
      <g clipPath={`url(#${u}k)`}><rect className="hf-rd-blade" x="42" y="44" width="16" height="26" fill={`url(#${u}b)`} /></g>
      {/* the crown: half sun, half moon */}
      <g strokeLinejoin="round">
        <path d="M50 22 L31 20 L28.6 4 L37 11 L41 -1.6 L46 8.6 L50 -8 Z" fill={`url(#${u}g)`} stroke="#7a3a04" strokeWidth="1.7" />
        <path d="M50 22 L69 20 L71.4 4 L63 11 L59 -1.6 L54 8.6 L50 -8 Z" fill={`url(#${u}s)`} stroke="#1c1a5a" strokeWidth="1.7" />
        <circle cx="28.6" cy="3.4" r="2.7" fill="#ff5a6a" stroke="#7a3a04" strokeWidth="1.2" /><circle cx="41" cy="-2" r="2.4" fill="#ffb02e" stroke="#7a3a04" strokeWidth="1.2" />
        <circle cx="71.4" cy="3.4" r="2.7" fill="#4f9cff" stroke="#1c1a5a" strokeWidth="1.2" /><circle cx="59" cy="-2" r="2.4" fill="#b88aff" stroke="#1c1a5a" strokeWidth="1.2" />
        <path d="M50 6.6 L55.6 13.6 L50 21 L44.4 13.6 Z" fill="#fff" stroke="#c47a08" strokeWidth="1.3" /><path d="M50 6.6 L50 21 L44.4 13.6 Z" fill="#ff8a6a" /><path d="M50 6.6 L55.6 13.6 L50 21 Z" fill="#5fa8ff" /><path d="M46.6 13 L50 8.8 L50 13 Z" fill="#fff" opacity=".8" />
      </g>
      <path className="hf-rd-top" d={star(50, -8, 11)} fill="#fffbe0" stroke="#7a3a04" strokeWidth="1.8" strokeLinejoin="round" />
      <path className="hf-rd-glint" style={{ animationDelay: '-1.1s' }} d={star(92, 24, 6)} fill="#fff" stroke="#c47a08" strokeWidth=".8" /><path className="hf-rd-glint" style={{ animationDelay: '-2.1s' }} d={star(9, 26, 5)} fill="#fff" stroke="#c47a08" strokeWidth=".8" /><path className="hf-rd-glint" style={{ animationDelay: '-2.7s' }} d={star(84, 94, 4.6)} fill="#fff" stroke="#c47a08" strokeWidth=".8" />
    </>
  );
}

export function HfIconStone({ id, name, size, tier }: { id: string; name: string; size: number; tier: HfTier }) {
  const u = `hfi${id}`;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      {tier === 'radiant' ? <Radiant u={u} /> : tier === 'clear' ? (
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
