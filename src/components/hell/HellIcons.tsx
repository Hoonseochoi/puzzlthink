/**
 * The 헬 모드 icon family, one look with the hell page: a glossy black go stone eclipsing a sun of flames.
 * - HellStone (h{week}-{place}), a week's top three: 1 인페르노 a white-gold sunburst of fire, golden horns and a crown;
 *   2 블러드 문 a crimson moon behind the stone, rose-silver horns; 3 잿불 a charcoal stone cracked with embers, one horn chipped.
 * - HellClearStone (hc): the first 매우 어려움 clear. AllHellArt (hm-hell): cleared every hell game, its fire in every game's colour.
 * All in the usual 100×100 box; gradients only (no blur filters), so a list of them stays light. Ids are suffixed with `id`.
 */
import type { ReactNode } from 'react';

const f1 = (n: number) => Math.round(n * 10) / 10;
const pt = (cx: number, cy: number, r: number, a: number) => `${f1(cx + r * Math.cos(a))} ${f1(cy + r * Math.sin(a))}`;
/** Flame tongues round a circle: each leans by `sweep` and curls at the tip; `lens` are the tongue lengths, repeated. */
export function flames(cx: number, cy: number, r: number, count: number, lens: number[], sweep = 0.16, width = 0.62, turn = 0) {
  const step = (Math.PI * 2) / count, half = (step * width) / 2 + step * 0.12;
  return Array.from({ length: count }, (_, i) => {
    const a = -Math.PI / 2 + turn + i * step, l = lens[i % lens.length];
    return `M${pt(cx, cy, r - 2, a - half)}Q${pt(cx, cy, r + l * 0.5, a - half * 0.95)} ${pt(cx, cy, r + l, a + sweep)}Q${pt(cx, cy, r + l * 0.42, a + sweep * 0.55 + half * 0.5)} ${pt(cx, cy, r - 2, a + half)}Z`;
  });
}
const spark = (x: number, y: number, r: number) => `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;
const stops = (c: string[]) => c.map((v, i) => <stop key={i} offset={f1((i / (c.length - 1)) * 100) / 100} stopColor={v} />);

type Look = {
  /** The stone: highlight, body, edge. */
  stone: [string, string, string]; rim: string[]; eye: [string, string, string]; horn: string[]; hornLine: string;
  /** Fire from the stone outwards. */
  fire: string[]; core: string[]; halo: string; ink: string;
};
const LOOKS: Record<1 | 2 | 3 | 'clear' | 'all', Look> = {
  1: { stone: ['#a02c3c', '#3a0612', '#0c0104'], rim: ['#fffbe0', '#ffcf3f', '#ff6a2a'], eye: ['#ffffff', '#ffe36b', '#ff9a1f'], horn: ['#fffbe0', '#ffd23f', '#c06a04'], hornLine: '#4a1602', fire: ['#fff6b8', '#ffc52e', '#ff6a1f', '#f0193f', '#b8107e'], core: ['#ffffff', '#fff3a0', '#ffb52e'], halo: '#ff9a2e', ink: '#2a0408' },
  2: { stone: ['#8a3a78', '#2c0830', '#08010c'], rim: ['#ffe3f4', '#ff5fae', '#8a3cff'], eye: ['#ffffff', '#ffb0e0', '#ff3f9a'], horn: ['#ffffff', '#ffc6e2', '#a24a86'], hornLine: '#2c0830', fire: ['#ff9ad2', '#e0349a', '#8a2bff', '#4b28d6'], core: ['#ffd9f0', '#ff5fae', '#c0249a'], halo: '#c03cff', ink: '#1a0420' },
  3: { stone: ['#7d6a66', '#2b2020', '#0a0607'], rim: ['#ffe0a8', '#ff8a2e', '#5c2a1c'], eye: ['#fff8d8', '#ffbe4a', '#ff5a1f'], horn: ['#ffb45c', '#8a4a34', '#2f1c1a'], hornLine: '#120909', fire: ['#fff0b0', '#ff9a2e', '#e8481c', '#7a2a5c'], core: ['#e8fbff', '#7fd4ff', '#ff9a2e'], halo: '#ff7a2e', ink: '#160b0a' },
  clear: { stone: ['#6e4a86', '#1f1030', '#050209'], rim: ['#ffe9b0', '#ff6a4a', '#c02aa0'], eye: ['#ffffff', '#ffd45e', '#ff4a3a'], horn: ['#fff2d8', '#ffa06b', '#d42a55'], hornLine: '#1c0a1a', fire: ['#ffe08a', '#ff7a3a', '#ff2f72', '#9a35d8'], core: ['#fff6d0', '#ffc24a', '#ff6a3a'], halo: '#ff4a72', ink: '#14060f' },
  all: { stone: ['#5d5478', '#17101f', '#000000'], rim: ['#ffffff', '#ffd45e', '#ff4d8a'], eye: ['#ffffff', '#fff0b8', '#ffb52e'], horn: ['#ffe9a6', '#7a4a2a', '#1a0c10'], hornLine: '#000000', fire: ['#ffffff', '#ffffff'], core: ['#ffffff', '#fff3c0', '#ffc64a'], halo: '#ffb060', ink: '#0a0408' },
};
/** One colour per hell flame (the same ones the hell page gives its games). */
const ALL_FIRE = [['#fff0a0', '#ffb52e', '#e0670c'], ['#ffd0b0', '#ff6a3a', '#c81f1f'], ['#ffc0dc', '#ff3f86', '#a8106a'], ['#e6d0ff', '#a066ff', '#5a1fd0'], ['#c8f4ff', '#35bfff', '#1262d0']];

const Svg = ({ name, size, children }: { name: string; size: number; children: ReactNode }) => (
  <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>{children}</svg>
);
function Defs({ u, k, cx, cy, r, reach }: { u: string; k: Look; cx: number; cy: number; r: number; reach: number }) {
  const fire = (c: string[], id: string, to: number) => (
    <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r={to}>
      {c.map((v, i) => <stop key={i} offset={f1((r / to + ((1 - r / to) * i) / (c.length - 1)) * 100) / 100} stopColor={v} />)}
    </radialGradient>
  );
  return (
    <defs>
      <radialGradient id={`${u}g`} gradientUnits="userSpaceOnUse" cx={cx} cy={cy} r="52"><stop offset=".55" stopColor={k.halo} stopOpacity=".7" /><stop offset=".8" stopColor={k.halo} stopOpacity=".22" /><stop offset="1" stopColor={k.halo} stopOpacity="0" /></radialGradient>
      {fire(k.fire, `${u}f`, reach)}{fire(k.core, `${u}c`, r + 10)}
      <radialGradient id={`${u}s`} gradientUnits="userSpaceOnUse" cx={cx - r * 0.36} cy={cy - r * 0.5} r={r * 1.62}>{stops(k.stone)}</radialGradient>
      <linearGradient id={`${u}r`} x1=".15" y1="0" x2=".8" y2="1">{stops(k.rim)}</linearGradient>
      <linearGradient id={`${u}e`} x1="0" y1="0" x2="0" y2="1">{stops(k.eye)}</linearGradient>
      <linearGradient id={`${u}h`} x1="0" y1="0" x2="0" y2="1">{stops(k.horn)}</linearGradient>
    </defs>
  );
}
/** The stone itself: dark ring, glossy body, a lit rim, the shine, and light coming up from the fire below. */
const Body = ({ u, k, cx, cy, r, children }: { u: string; k: Look; cx: number; cy: number; r: number; children?: ReactNode }) => (
  <>
    <circle cx={cx} cy={cy} r={r + 1.8} fill={k.ink} />
    <circle cx={cx} cy={cy} r={r} fill={`url(#${u}s)`} />
    {children}
    <circle cx={cx} cy={cy} r={r - 1} fill="none" stroke={`url(#${u}r)`} strokeWidth="2.4" />
    <path d={`M${pt(cx, cy, r - 4.4, 0.7)}A${r - 4.4} ${r - 4.4} 0 0 1 ${pt(cx, cy, r - 4.4, 2.2)}`} fill="none" stroke={k.rim[1]} strokeWidth="2.2" strokeLinecap="round" opacity=".55" />
    <ellipse cx={cx - r * 0.38} cy={cy - r * 0.62} rx={r * 0.29} ry={r * 0.11} fill="#fff" opacity=".78" transform={`rotate(-32 ${f1(cx - r * 0.38)} ${f1(cy - r * 0.62)})`} />
  </>
);
/** Angry eyes with a hot core. */
const Eyes = ({ u, k, cy, s = 1 }: { u: string; k: Look; cy: number; s?: number }) => (
  <g transform={`translate(50 ${cy}) scale(${s})`}>
    {[1, -1].map((m) => (
      <g key={m} transform={`scale(${m} 1)`}>
        <path d="M-21 -9.5Q-10 -9 -3.6 1.4Q-10.5 7.6 -17.6 4.6Q-22 1 -21 -9.5Z" fill={`url(#${u}e)`} stroke={k.ink} strokeWidth="2.2" strokeLinejoin="round" paintOrder="stroke" />
        <path d="M-18.4 -6.4Q-12.4 -5.6 -8.2 -1.2" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity=".95" />
      </g>
    ))}
  </g>
);
const Horns = ({ u, k, d, chipped }: { u: string; k: Look; d: string; chipped?: string }) => (
  <g fill={`url(#${u}h)`} stroke={k.hornLine} strokeWidth="2" strokeLinejoin="round"><path d={d} /><path d={chipped ?? d} transform="matrix(-1 0 0 1 100 0)" /></g>
);
const Sparks = ({ list, ink }: { list: (readonly [number, number, number, string])[]; ink: string }) => (
  <>{list.map(([x, y, r, c]) => <path key={`${x}-${y}`} d={spark(x, y, r)} fill={c} stroke={ink} strokeWidth="1.6" strokeLinejoin="round" paintOrder="stroke" />)}</>
);

const CX = 50, CY = 58, R = 34;

export function HellStone({ id, name, size, place }: { id: string; name: string; size: number; place: 1 | 2 | 3 }) {
  const u = `hx${place}${id}`, k = LOOKS[place];
  if (place === 1) return (
    <Svg name={name} size={size}>
      <Defs u={u} k={k} cx={CX} cy={CY} r={R} reach={56} />
      <circle cx={CX} cy={CY} r="52" fill={`url(#${u}g)`} />
      <path d={flames(CX, CY, R, 16, [20, 12, 17, 11]).join('')} fill={`url(#${u}f)`} />
      <path d={flames(CX, CY, R, 16, [9, 6], 0.1, 0.5, 0.2).join('')} fill={`url(#${u}c)`} />
      <Horns u={u} k={k} d="M35 31C22 27 13 15 16 -3C22 9 32 15 45 21Z" />
      <path d="M22.5 13C25 18 30 22 36 24.6" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity=".85" />
      <Body u={u} k={k} cx={CX} cy={CY} r={R}>
        <path d="M22 77Q29 67 36 75Q42 63 50 73Q58 63 64 75Q71 67 78 77Q68 92 50 92Q32 92 22 77Z" fill="#ff5a1f" opacity=".85" /><path d="M29 83Q36 76 42 82Q50 74 58 82Q64 76 71 83Q62 92 50 92Q38 92 29 83Z" fill="#ffd23f" opacity=".95" />
      </Body>
      <path d="M37 29L34 11L43 18.5L50 5L57 18.5L66 11L63 29Q50 25 37 29Z" fill={`url(#${u}h)`} stroke={k.hornLine} strokeWidth="2" strokeLinejoin="round" />
      <path d="M50 15L54 20.5L50 26L46 20.5Z" fill="#ff2f5e" stroke="#fff" strokeWidth="1" />
      <Eyes u={u} k={k} cy={55} />
      <Sparks ink={k.ink} list={[[88, 21, 8, '#fff6c4'], [9, 40, 4.6, '#ffe08a'], [92, 86, 5, '#ffb0c8']]} />
    </Svg>
  );
  if (place === 2) return (
    <Svg name={name} size={size}>
      <Defs u={u} k={k} cx={CX} cy={CY} r={R} reach={54} />
      <defs><linearGradient id={`${u}m`} x1="0" y1="0" x2=".7" y2="1">{stops(['#fff0f6', '#ff7aa8', '#f01e4e', '#8a0a3c'])}</linearGradient></defs>
      <circle cx={CX} cy={CY} r="52" fill={`url(#${u}g)`} />
      <path d={flames(CX, CY, R, 14, [15, 9, 12], -0.18).join('')} fill={`url(#${u}f)`} />
      {/* the blood moon, half hidden behind the stone */}
      <circle cx="66" cy="37" r="31" fill={`url(#${u}m)`} stroke={k.ink} strokeWidth="2" />
      <g fill="#a80f3c" opacity=".5"><circle cx="82" cy="27" r="4.4" /><circle cx="73" cy="14.5" r="3" /><circle cx="90" cy="41" r="2.8" /></g>
      <path d="M52 11A30 30 0 0 1 72 7.6" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity=".85" />
      <Horns u={u} k={k} d="M36 30C21 30 11 20 9 5C17 14 26 17 46 20Z" />
      <path d="M17 14.5C22 19 29 21.6 36 22.6" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
      <Body u={u} k={k} cx={CX} cy={CY} r={R}><path d="M22 74Q36 82 50 76T78 74Q70 92 50 92Q30 92 22 74Z" fill="#c0249a" opacity=".5" /></Body>
      <Eyes u={u} k={k} cy={56} />
      <path d="M50 30L54 37L50 44L46 37Z" fill="#ff5f9e" stroke="#fff" strokeWidth="1.2" />
      <Sparks ink={k.ink} list={[[14, 44, 6.4, '#ffe3f4'], [91, 78, 6.4, '#d9c2ff'], [20, 90, 4, '#ff9ad2']]} />
    </Svg>
  );
  return (
    <Svg name={name} size={size}>
      <Defs u={u} k={k} cx={CX} cy={CY} r={R} reach={54} />
      <circle cx={CX} cy={CY} r="52" fill={`url(#${u}g)`} />
      <path d={flames(CX, CY, R, 13, [16, 8, 12], 0.2, 0.7, 0.24).join('')} fill={`url(#${u}f)`} />
      <path d={flames(CX, CY, R, 13, [7, 5], 0.12, 0.5).join('')} fill={`url(#${u}c)`} />
      <Horns u={u} k={k} d="M35 31C22 28 13 18 14 3C21 12 31 17 45 21Z" chipped="M35 31C27 29 21 25 18 19L23 19.6L24 14.4C30 18 37 19.4 45 21Z" />
      <Body u={u} k={k} cx={CX} cy={CY} r={R}>
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {['#ff5a1a', '#ffe08a'].map((c, i) => <path key={c} d="M50 25L46 33L54 39L51 45M19 64L27 67L26 75L35 80L33 88M81 62L72 68L75 76L64 81L66 88M50 90L48 82L53 76" stroke={c} strokeWidth={i ? 1.5 : 4} />)}
        </g>
      </Body>
      <Eyes u={u} k={k} cy={57} />
      <g fill="#ffb84a" stroke={k.ink} strokeWidth="1"><circle cx="88" cy="26" r="3.6" /><circle cx="94" cy="44" r="2.2" /><circle cx="78" cy="12" r="2.4" /><circle cx="8" cy="42" r="2.8" /><circle cx="9" cy="82" r="2.4" /></g>
    </Svg>
  );
}

/** hc: beat a 매우 어려움 AI once. Curled horns, a flame on the brow, a fanged grin and a CLEAR tag. */
export function HellClearStone({ id, name, size }: { id: string; name: string; size: number }) {
  const u = `hxc${id}`, k = LOOKS.clear;
  return (
    <Svg name={name} size={size}>
      <Defs u={u} k={k} cx={CX} cy={CY} r={R} reach={52} />
      <circle cx={CX} cy={CY} r="51" fill={`url(#${u}g)`} />
      <path d={flames(CX, CY, R, 12, [13, 8], 0.18, 0.66, 0.26).join('')} fill={`url(#${u}f)`} />
      <Horns u={u} k={k} d="M36 31C20 33 11 22 17 9C20 4 28 4 30 10C24 9 22 13 26 17C31 21 38 20 46 22Z" />
      <Body u={u} k={k} cx={CX} cy={CY} r={R}><circle cx={CX} cy="79" r="12" fill="#ff3f6a" opacity=".3" /></Body>
      <path d="M50 27C57 34 58 38 55 42C53 45 47 45 45 42C42.6 38 45 36 46 33C47.4 35 48.6 35.6 49.4 35.4C50.6 33 50.6 30 50 27Z" fill={`url(#${u}e)`} />
      <Eyes u={u} k={k} cy={56} s={0.94} />
      <path d="M40 69Q50 77 60 69" fill="none" stroke="#ffe9c0" strokeWidth="2.8" strokeLinecap="round" /><path d="M53 72.6L56 78.6L58 70.6Z" fill="#fff" />
      <rect x="25" y="80" width="50" height="16" rx="8" fill={`url(#${u}r)`} stroke={k.ink} strokeWidth="2" />
      <text x="50" y="91.6" textAnchor="middle" fontSize="10.4" fontWeight="900" letterSpacing=".9" fontFamily="system-ui, sans-serif" fill="#2a0612">CLEAR</text>
      <Sparks ink={k.ink} list={[[89, 24, 7, '#fff0b8'], [9, 50, 4.4, '#ffb0c8']]} />
    </Svg>
  );
}

/** hm-hell, inside MissionStone's svg: cleared every hell game. Its fire burns in each game's colour. `ribbon` is the family's name band. */
export function AllHellArt({ id, ribbon }: { id: string; ribbon: (gradient: string) => ReactNode }) {
  const u = `hxa${id}`, k = LOOKS.all, cy = 56, r = 35, n = 20;
  const outer = flames(CX, cy, r, n, [21, 12, 17, 11], 0.15), inner = flames(CX, cy, r, n, [8, 6], 0.08, 0.5, 0.16);
  return (
    <>
      <Defs u={u} k={k} cx={CX} cy={cy} r={r} reach={58} />
      <defs>{ALL_FIRE.map((c, i) => <radialGradient key={i} id={`${u}${i}`} gradientUnits="userSpaceOnUse" cx={CX} cy={cy} r="57">{c.map((v, j) => <stop key={v} offset={[0.62, 0.8, 1][j]} stopColor={v} />)}</radialGradient>)}</defs>
      <defs><linearGradient id={`${u}b`} x1="0" y1="0" x2="1" y2="0">{stops(['#ff8a2e', '#ff3f6a', '#c22fd0', '#4a6cff'])}</linearGradient></defs>
      <circle cx={CX} cy={cy} r="52" fill={`url(#${u}g)`} />
      {ALL_FIRE.map((_, i) => <path key={i} d={outer.slice(i * (n / 5), (i + 1) * (n / 5)).join('')} fill={`url(#${u}${i})`} />)}
      <path d={inner.join('')} fill={`url(#${u}c)`} />
      <Horns u={u} k={k} d="M34 30C18 26 6 12 9 -8C17 8 30 14 46 20Z" />
      <path d="M15.5 9C19 15.6 26 20.6 33 23" fill="none" stroke="#fff3c0" strokeWidth="1.8" strokeLinecap="round" opacity=".9" />
      <Body u={u} k={k} cx={CX} cy={cy} r={r} />
      {/* a crown of five jewels, one per flame */}
      <path d="M31 28L29 7L38.5 16L43 2L50 13L57 2L61.5 16L71 7L69 28Q50 22.6 31 28Z" fill={`url(#${u}0)`} stroke="#3a1a00" strokeWidth="2" strokeLinejoin="round" />
      {[[29, 6.5], [43, 1.5], [57, 1.5], [71, 6.5]].map(([x, y], i) => <circle key={x} cx={x} cy={y} r="3" fill={ALL_FIRE[i + 1][1]} stroke="#fff" strokeWidth="1.1" />)}
      <path d="M50 13.6L54.6 19.4L50 25.2L45.4 19.4Z" fill="#fff6d0" stroke="#3a1a00" strokeWidth="1.3" />
      <Eyes u={u} k={k} cy={52} s={1.04} />
      {ribbon(`${u}b`)}
      <Sparks ink={k.ink} list={[[91, 25, 7.4, '#ffffff'], [7, 38, 5, '#c8f4ff']]} />
    </>
  );
}
