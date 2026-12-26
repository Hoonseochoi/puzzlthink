/**
 * 슬리더링크 「대항전」 profile icons (rw-*), granted on the server (20271217500000_slither_region_war.sql).
 * The site's stone family, like the #1 crowns (CrownIcons) and the 퍼즐 크라임 sets: a round glossy stone with its eyes,
 * the trait planted in its body or in front of it, and for the top tiers a metal bezel and a small crown. The war's
 * identity is in the traits: the dotted 슬리더링크 grid with its loop, a pennant planted on taken land, the nine regions'
 * colours as a patchwork map, and the throne at the centre.
 *
 * rw-join    「대항전 참가」 a slate-blue stone with the dotted grid in it, a small piece of the neon board (four tiles) in front
 * rw-badge   「대항전 깃발」 a violet stone with the dotted grid and a gold loop in it, a coral pennant planted in front
 * rw-win     「우승 지역」 a night-violet stone with the nine regions' neon mosaic in it, framed below by a gold laurel (two
 *            branches, no ribbon, no disc), and a big neon victory banner with a gold star planted on top, gold glow
 * rw-champ-1/2/3 「우승 지역 1·2·3위」 the winning region's stone raised a rank, like the #1 crowns (CrownIcons): a gold /
 *            silver / bronze bezel with a small crown, the place on a plaque, a neon halo round it all, the laurel outside
 *            the bezel and the victory banner (and a sweep of light on 1)
 * rw-king    「지역왕」 a gold stone in a gold bezel with a small crown, a violet banner with a gold tile
 * rw-throne  「왕좌의 주인」 a royal violet stone, the map's centre tile glowing gold in it, gold bezel, crown, a sweep of
 *            light and a small gold throne in front
 * rw-pt1     「퍼즐띵크 지역대전 1위 지역」 (20271230100000_pt_region_war.sql, in place of rw-win from the PUZZLTHINK
 *            seasons) a night stone split in three, the three games' colours with their marks (fog's mist, the
 *            슬리더링크 loop, the 3개의 문 door), in a gold bezel with a small crown, and five tiles in a row planted in
 *            front, lit by the line bonus's white stroke
 * rw-ny27    「2027 새해 지역대전」 (20280101003700_rw_newyear.sql, the season opened 2026-12-27) a crimson stone with the year's
 *            first sun rising in it, a gold firework over its shoulder, 「2027」 in gold across its foot
 * rw-ny27-1  「2027 새해 지역대전 1위 지역」 the same sunrise in a gold bezel with a small crown, the sun's rays standing out all
 *            round it, two fireworks, a sweep of light
 * PtRegionMark, the 「퍼즐띵크 지역대전」 event mark, is a stone cut in eight, the eight games' colours, five tiles under it.
 * Drawn in the 100×100 box shared by every stone icon (body centre 57, radius 34: PieceStone's ICON_BODY).
 */
import type { ReactNode } from 'react';

export type RegionTier = 'join' | 'badge' | 'win' | 'champ-1' | 'champ-2' | 'champ-3' | 'king' | 'throne' | 'pt1' | 'ny27' | 'ny27-1';
export const REGION_TIERS: RegionTier[] = ['join', 'badge', 'win', 'champ-1', 'champ-2', 'champ-3', 'king', 'throne', 'pt1', 'ny27', 'ny27-1'];
export const isRegionTier = (s: string): s is RegionTier => (REGION_TIERS as string[]).includes(s);
/** A tier as message keys spell it ('champ-1' → 'champ1'). */
export const regionKey = (tier: RegionTier) => tier.replace('-', '');
/** The Icons message key of a tier's name. */
export const regionNameKey = (tier: RegionTier) => `region_${regionKey(tier)}`;

const CX = 50, CY = 57, R = 34, RI = 37;
const f1 = (n: number) => Math.round(n * 10) / 10;
const pol = (deg: number, r: number) => { const a = (deg * Math.PI) / 180; return [f1(CX + r * Math.cos(a)), f1(CY + r * Math.sin(a))] as const; };
const spark = (x: number, y: number, s: number) => `M${x} ${y - s}L${f1(x + s * 0.28)} ${f1(y - s * 0.28)}L${x + s} ${y}L${f1(x + s * 0.28)} ${f1(y + s * 0.28)}L${x} ${y + s}L${f1(x - s * 0.28)} ${f1(y + s * 0.28)}L${x - s} ${y}L${f1(x - s * 0.28)} ${f1(y - s * 0.28)}Z`;
const star5 = (cx: number, cy: number, r: number) => {
  let d = '';
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; d += `${i ? 'L' : 'M'}${f1(cx + rr * Math.cos(a))} ${f1(cy + rr * Math.sin(a))}`; }
  return `${d}Z`;
};

/** The nine regions' colours (regionWar.ts TEAMS order), for the patchwork. */
const NINE = ['#ff1f6b', '#2482ff', '#00cdfd', '#ff7a1f', '#e228ff', '#e6bf00', '#95ff0a', '#05e6c3', '#e8edff'];
const GOLD = '#f6cd45', GOLD_LINE = '#5e3d04';

type MetalKey = 'gold' | 'silver' | 'bronze';
const METALS: Record<MetalKey, { c: [string, string, string, string]; line: string }> = {
  gold: { c: ['#fffbe0', '#f6cd45', '#a8740c', '#ffe58a'], line: '#5e3d04' },
  silver: { c: ['#ffffff', '#d5dce8', '#6d788b', '#f1f5fb'], line: '#353d4c' },
  bronze: { c: ['#ffe6cf', '#d9925a', '#7a3e16', '#f6c49a'], line: '#4a2208' },
};

type Look = { body: [string, string, string]; glow?: string; metal?: MetalKey; crown?: boolean; sweep?: boolean; pat?: (id: string) => ReactNode; prop?: (id: string) => ReactNode; /** behind the stone */ back?: (id: string) => ReactNode;
  /** the place on a plaque under the bezel (rw-champ-*) */ plaque?: string; /** a neon halo round the stone (rw-champ-*) */ halo?: boolean };

/** A pennant planted in the ground: pole, a swallow-tail flag, a ball on top. */
function Pennant({ x, y, h = 30, fill, line, mark }: { x: number; y: number; h?: number; fill: string; line: string; mark?: ReactNode }) {
  const top = y - h;
  return <g>
    <ellipse cx={x} cy={y + 0.6} rx="6.5" ry="2" fill="rgba(0,0,0,.28)" />
    <rect x={x - 1.3} y={top} width="2.6" height={h} rx="1.1" fill="#f1e6cf" stroke={line} strokeWidth="1" />
    <path d={`M${x + 1.3} ${top + 1.5} L${x + 20} ${top + 4} L${x + 14.5} ${top + 9} L${x + 20} ${top + 14} L${x + 1.3} ${top + 16.5}Z`} fill={fill} stroke={line} strokeWidth="1.3" strokeLinejoin="round" />
    <path d={`M${x + 2.6} ${top + 4.2} L${x + 15} ${top + 5.6}`} stroke="#ffffff" strokeOpacity=".55" strokeWidth="1.2" strokeLinecap="round" />
    <circle cx={x} cy={top - 1} r="2.4" fill={GOLD} stroke={line} strokeWidth=".9" />
    {mark}
  </g>;
}

/** The 슬리더링크 grid: its dots, and a closed loop along them. */
const DOTS = () => <g fill="#ffffff" opacity=".55">{Array.from({ length: 64 }, (_, i) => <circle key={i} cx={17 + (i % 8) * 9.5} cy={24 + Math.floor(i / 8) * 9.5} r="1.1" />)}</g>;

/** Two laurel branches round the lower body (the winners' frame: leaves only, never a ribbon or a disc). */
function Laurel({ r = 40, from = 26, n = 7 }: { r?: number; from?: number; n?: number }) {
  const leaves: ReactNode[] = [];
  for (const side of [-1, 1]) {
    for (let k = 0; k < n; k++) {
      const deg = 90 + side * (from + k * 15); // from the bottom up each side
      const [x, y] = pol(deg, r);
      const rot = deg + side * 62;
      leaves.push(<ellipse key={`${side}-${k}`} cx={x} cy={y} rx="4.2" ry="1.9" transform={`rotate(${f1(rot)} ${x} ${y})`} fill={k % 2 ? '#ffe58a' : GOLD} stroke={GOLD_LINE} strokeWidth=".8" />);
    }
    const [sx, sy] = pol(90 + side * (from - 8), r), [ex, ey] = pol(90 + side * (from + (n - 1) * 15 + 6), r);
    leaves.unshift(<path key={`stem${side}`} d={`M${sx} ${sy}A${r} ${r} 0 0 ${side > 0 ? 1 : 0} ${ex} ${ey}`} fill="none" stroke={GOLD_LINE} strokeWidth="1.3" />);
  }
  return <g>{leaves}</g>;
}

/** The victory banner: a gold pole planted on the stone, a neon flag with a gold star. */
function Banner({ id, dx = 0, dy = 0 }: { id: string; dx?: number; dy?: number }) {
  return <g transform={`translate(${dx} ${dy})`}>
    <rect x="66" y="6" width="2.6" height="30" rx="1.1" fill={GOLD} stroke={GOLD_LINE} strokeWidth=".9" />
    <circle cx="67.3" cy="5.2" r="2.6" fill="#fff6d6" stroke={GOLD_LINE} strokeWidth=".9" />
    <defs><linearGradient id={`rwf-${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#ff1f6b" /><stop offset=".5" stopColor="#e228ff" /><stop offset="1" stopColor="#00cdfd" /></linearGradient></defs>
    <path d="M68.6 8 Q78 5 86 9 Q92 12 96 10 L92 18 L96 26 Q90 28 84 25 Q76 21 68.6 24Z" fill={`url(#rwf-${id})`} stroke="#2a0d3d" strokeWidth="1.1" strokeLinejoin="round" />
    <path d={star5(80, 16.4, 4.6)} fill={GOLD} stroke={GOLD_LINE} strokeWidth=".7" />
  </g>;
}
const MOSAIC = () => <g opacity=".55">{NINE.map((c, i) => <rect key={i} x={24 + (i % 3) * 17.5} y={30 + Math.floor(i / 3) * 17.5} width="16" height="16" rx="2.6" fill={c} />)}</g>;
/** The winning region's top three: its stone a rank up, in their place's metal. */
const champ = (metal: MetalKey, place: string, glow: string): Look => ({
  body: ['#dccfff', '#4b2fa8', '#150a3a'], glow, metal, crown: true, plaque: place, halo: true, sweep: place === '1',
  pat: MOSAIC,
  prop: (id) => <g><Laurel r={45} from={40} n={6} /><Banner id={id} dx={5} dy={4} /></g>,
});

/** The three games of 「퍼즐띵크 지역대전」, as the board colours them (RegionBoard GAME_COLOR): fog, 슬리더링크, 3개의 문. */
const PT3 = ['#ffb547', '#a99bff', '#ff6b86'];
const wedge = (a0: number, a1: number) => `M${CX} ${CY}L${pol(a0, R + 2).join(' ')}A${R + 2} ${R + 2} 0 0 1 ${pol(a1, R + 2).join(' ')}Z`;
/** The stone split in three, each game's mark in its part. */
const PT_PAT = () => <g>
  {PT3.map((c, i) => <path key={i} d={wedge(-90 + i * 120, 30 + i * 120)} fill={c} opacity=".82" />)}
  <path d={`M${CX} ${CY}L${pol(-90, R + 2).join(' ')}M${CX} ${CY}L${pol(30, R + 2).join(' ')}M${CX} ${CY}L${pol(150, R + 2).join(' ')}`} stroke="#0d0b1c" strokeOpacity=".7" strokeWidth="2" />
  {/* fog: mist drifting */}
  <g fill="none" stroke="#fffaf0" strokeWidth="2.2" strokeLinecap="round">
    <path d="M63 39q3 -2.4 6 0t6 0" /><path d="M66 45q3 -2.4 6 0t6 0" /><path d="M63 51q3 -2.4 6 0t6 0" />
  </g>
  {/* 슬리더링크: dots and a loop round them */}
  <g fill="#ffffff" opacity=".8">{[0, 1, 2, 3].map((i) => <circle key={i} cx={44 + (i % 2) * 12} cy={67 + Math.floor(i / 2) * 9} r="1.2" />)}</g>
  <path d="M44 67 H56 V76 H44Z" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinejoin="round" />
  {/* 3개의 문: an arched door */}
  <path d="M25 53 V42 Q25 36 30.5 36 Q36 36 36 42 V53Z" fill="#3a0d1c" fillOpacity=".7" stroke="#fff0f3" strokeWidth="1.9" strokeLinejoin="round" />
  <circle cx="33.4" cy="46" r="1" fill="#ffe3ea" />
</g>;
/** Five tiles in a row, the line bonus's white stroke through them. */
function FiveRow({ x, y, s = 7.4, rot = -18 }: { x: number; y: number; s?: number; rot?: number }) {
  return <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <rect x={-2.2} y={-2.2} width={s * 5 + 4.4 - 1.2} height={s + 3.2} rx="2.6" fill="#0d0b1c" stroke={GOLD_LINE} strokeWidth="1" />
    {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={i * s} y={-0.6} width={s - 1.2} height={s - 1.2} rx="1.5" fill={PT3[i % 3]} />)}
    <path d={`M${s * 0.3} ${s / 2 - 0.6} H${s * 4.6}`} stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" />
    <path d={spark(s * 5 + 1.6, -1.6, 3.4)} fill="#ffffff" />
  </g>;
}

/** The eight games' colours (region/GameMark GAME_COLOR), in the order they are named. */
const PT8 = ['#a99bff', '#ffb547', '#fff07a', '#7de38b', '#6fd6ff', '#ff8fd2', '#ff6b86', '#4ff0d0'];
const EIGHT_PAT = () => <g>
  {PT8.map((c, i) => <path key={i} d={wedge(-112.5 + i * 45, -67.5 + i * 45)} fill={c} opacity=".88" />)}
  {PT8.map((_, i) => <path key={`l${i}`} d={`M${CX} ${CY}L${pol(-112.5 + i * 45, R + 2).join(' ')}`} stroke="#0d0b1c" strokeOpacity=".65" strokeWidth="1.8" />)}
  <circle cx={CX} cy={CY} r="13" fill="#17123a" opacity=".55" />
</g>;

// ── 2027 New Year ──
/** The first sun coming up behind a dark ridge, its rays fanned over a crimson sky. */
const SUNRISE = (id: string) => <g>
  <defs><radialGradient id={`rwsun-${id}`} cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#fffbe0" /><stop offset=".55" stopColor="#ffd84a" /><stop offset="1" stopColor="#ff9a1f" /></radialGradient></defs>
  {Array.from({ length: 11 }, (_, i) => { const a = -180 + i * 18, w = 4.2, p = (d: number) => { const q = (d * Math.PI) / 180; return `${f1(50 + 60 * Math.cos(q))} ${f1(72 + 60 * Math.sin(q))}`; }; return <path key={i} d={`M50 72L${p(a - w)}L${p(a + w)}Z`} fill="#ffcf4a" opacity={i % 2 ? 0.55 : 0.32} />; })}
  <circle cx="50" cy="72" r="19" fill={`url(#rwsun-${id})`} stroke="#fff3b0" strokeWidth="1.2" />
  <path d="M10 78 Q24 70 36 77 Q50 84 63 76 Q76 69 92 78 V100 H10Z" fill="#3a0612" />
</g>;
/** A firework: rays with a bright bead at each end. */
function Burst({ x, y, r, n = 10, c = ['#ffb21f', '#ff4d6d'], w = 2 }: { x: number; y: number; r: number; n?: number; c?: string[]; w?: number }) {
  return <g strokeLinecap="round">
    {Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2, k = i % 2 ? 0.72 : 1, col = c[i % c.length]; const at = (d: number) => [f1(x + d * Math.cos(a)), f1(y + d * Math.sin(a))]; const [x1, y1] = at(r * 0.3), [x2, y2] = at(r * k * 0.82), [x3, y3] = at(r * k); return <g key={i}><path d={`M${x1} ${y1}L${x2} ${y2}`} stroke={col} strokeWidth={w} /><circle cx={x3} cy={y3} r={w * 0.72} fill={col} /></g>; })}
    <circle cx={x} cy={y} r={w * 1.1} fill="#ffffff" />
  </g>;
}
/** 「2027」 across the foot of the stone: gold numerals with a dark rim, no plate and no disc. */
const YEAR = (id: string, y = 93, size = 27) => <g fontFamily="ui-rounded, 'Arial Rounded MT Bold', 'Arial Black', system-ui, sans-serif" fontWeight="900" fontSize={size} textAnchor="middle" letterSpacing="-1">
  <defs><linearGradient id={`rwyr-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffce8" /><stop offset=".5" stopColor="#ffd84a" /><stop offset="1" stopColor="#f09a12" /></linearGradient></defs>
  <text x="50" y={y} fill="none" stroke="#4a0512" strokeWidth="7" strokeLinejoin="round">2027</text>
  <text x="50" y={y} fill={`url(#rwyr-${id})`}>2027</text>
</g>;

const LOOKS: Record<RegionTier, Look> = {
  join: {
    body: ['#d6deff', '#5a68b8', '#1b2150'],
    pat: () => <DOTS />,
    prop: () => <g transform="translate(64 68) rotate(-10)">
      <rect x="-1.5" y="-1.5" width="25" height="25" rx="3.5" fill="#0d0b1c" stroke="#8f7cff" strokeWidth="1.2" />
      {['#ff1f6b', '#00cdfd', '#95ff0a', '#e6bf00'].map((c, i) => <rect key={i} x={1 + (i % 2) * 10.5} y={1 + Math.floor(i / 2) * 10.5} width="9" height="9" rx="1.8" fill={c} />)}
    </g>,
  },
  badge: {
    body: ['#d2c9ff', '#6a56d8', '#211862'], glow: '#9a8cff',
    pat: () => <g>
      <DOTS />
      <path d="M26.5 81.5 V62.5 H36 V53 H55 V62.5 H64.5 V81.5 Z" fill="none" stroke={GOLD} strokeWidth="2.4" strokeLinejoin="round" opacity=".9" />
    </g>,
    prop: () => <Pennant x={72} y={92} h={30} fill="#ff6b5a" line="#5a1810" />,
  },
  win: {
    body: ['#dccfff', '#4b2fa8', '#150a3a'], glow: '#ffd36b',
    pat: MOSAIC,
    prop: (id) => <g><Laurel /><Banner id={id} /></g>,
  },
  'champ-1': champ('gold', '1', '#ffd36b'),
  'champ-2': champ('silver', '2', '#dfe8ff'),
  'champ-3': champ('bronze', '3', '#ffb27a'),
  king: {
    body: ['#fff3c0', '#f2c53d', '#9c6a08'], glow: '#ffd36b', metal: 'gold', crown: true,
    pat: () => <g fill="#fffbe0" opacity=".26">{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={20 + i * 13} y={70 - (i % 2) * 6} width="11" height="11" rx="2" />)}</g>,
    prop: () => <Pennant x={73} y={93} h={31} fill="#6a56d8" line="#1e1458" mark={<rect x="78.2" y="66.5" width="7" height="7" rx="1.4" fill={GOLD} stroke={GOLD_LINE} strokeWidth=".7" />} />,
  },
  throne: {
    body: ['#e9dcff', '#6b3fd6', '#1c0c4e'], glow: '#ffd36b', metal: 'gold', crown: true, sweep: true,
    pat: () => <g>
      {Array.from({ length: 9 }, (_, i) => i === 4 ? null : <rect key={i} x={23 + (i % 3) * 18} y={29 + Math.floor(i / 3) * 18} width="16" height="16" rx="2.6" fill="#ffffff" opacity=".1" />)}
      <rect x="39" y="45" width="22" height="22" rx="3.4" fill="#ffd36b" opacity=".35" />
      <rect x="41" y="47" width="18" height="18" rx="2.8" fill="none" stroke="#ffe58a" strokeWidth="1.4" opacity=".8" />
    </g>,
    prop: () => <g transform="translate(74 78)">
      <ellipse cx="0" cy="15" rx="12" ry="2.4" fill="rgba(0,0,0,.3)" />
      <path d="M-8 -14 Q-8 -20 -4 -17 L0 -21 L4 -17 Q8 -20 8 -14 V2 H-8Z" fill={GOLD} stroke={GOLD_LINE} strokeWidth="1.2" strokeLinejoin="round" />
      <rect x="-5" y="-12" width="10" height="12" rx="1.6" fill="#b8292c" stroke={GOLD_LINE} strokeWidth=".8" />
      <rect x="-11" y="1" width="22" height="5.5" rx="1.8" fill="#ffe58a" stroke={GOLD_LINE} strokeWidth="1.2" />
      <path d="M-10 6.5 V14 M10 6.5 V14 M-10 -2 H-12.5 V5 M10 -2 H12.5 V5" stroke={GOLD_LINE} strokeWidth="2" strokeLinecap="round" fill="none" />
      <circle cx="0" cy="-21.5" r="1.8" fill="#9fe6ff" stroke="#ffffff" strokeWidth=".6" />
    </g>,
  },
  pt1: {
    body: ['#e6ecff', '#4a4fb8', '#12133d'], glow: '#ffd36b', metal: 'gold', crown: true, sweep: true,
    pat: PT_PAT,
    prop: () => <FiveRow x={26} y={88} s={9.2} rot={-10} />,
  },
  ny27: {
    body: ['#ff8a7a', '#d31735', '#4d0416'], glow: '#ff9a3c',
    pat: SUNRISE,
    prop: (id) => <g><Burst x={80} y={21} r={17} n={10} w={2.3} />{YEAR(id)}</g>,
  },
  'ny27-1': {
    body: ['#ff9a86', '#c8102e', '#3d0214'], glow: '#ffd36b', metal: 'gold', crown: true, sweep: true,
    back: () => <g>{Array.from({ length: 24 }, (_, i) => { const a = i * 15 - 90, o = i % 2 ? 46 : 52, t = 2.6; if (a > 40 && a < 140) return null; /* the year stands there */ return <path key={i} d={`M${pol(a - t, 36).join(' ')}L${pol(a, o).join(' ')}L${pol(a + t, 36).join(' ')}Z`} fill={i % 2 ? '#ffb52e' : '#ffe58a'} stroke="#7a3d02" strokeWidth=".5" strokeLinejoin="round" />; })}</g>,
    pat: SUNRISE,
    prop: (id) => <g><Burst x={86} y={17} r={13} n={8} w={2} /><Burst x={13} y={20} r={10.5} n={8} w={1.7} c={['#ff4d6d', '#ffb21f']} />{YEAR(id, 97, 27)}</g>,
  },
};
/** The event mark: the eight-part stone, no setting, the five tiles under it. */
const MARK: Look = { body: ['#e6ecff', '#4a4fb8', '#12133d'], glow: '#a99bff', pat: EIGHT_PAT, prop: () => <FiveRow x={27} y={88} s={9} rot={-10} /> };

const SHINE_CSS = `.rw-sweep{animation:rw-sweep 4.8s cubic-bezier(.5,0,.3,1) infinite}
@keyframes rw-sweep{0%{transform:translateX(-80px)}36%,100%{transform:translateX(130px)}}
@media (prefers-reduced-motion:reduce){.rw-sweep{animation:none;opacity:0}}`;

/** A small crown on the bezel's crest (지역왕, 왕좌). */
const CROWN = `M${pol(-112, RI).join(' ')}L${pol(-114, 47).join(' ')}L${pol(-102, 44).join(' ')}L${pol(-90, 50).join(' ')}L${pol(-78, 44).join(' ')}L${pol(-66, 47).join(' ')}L${pol(-68, RI).join(' ')}A${RI} ${RI} 0 0 0 ${pol(-112, RI).join(' ')}Z`;

export function RegionStone({ id, name, size, tier }: { id: string; name: string; size: number; tier: RegionTier }) {
  return <StoneSvg id={id} name={name} size={size} k={LOOKS[tier]} tier={tier} />;
}

/** 「퍼즐띵크 지역대전」's mark, for the page title, hubs and cards. */
export function PtRegionMark({ size = 40, id = 'ptm', label }: { size?: number; id?: string; label?: string }) {
  return <StoneSvg id={id} name={label ?? ''} size={size} k={MARK} hidden={!label} />;
}

function StoneSvg({ id, name, size, k, tier, hidden }: { id: string; name: string; size: number; k: Look; tier?: RegionTier; hidden?: boolean }) {
  const metal = k.metal ? METALS[k.metal] : null;
  const m = `url(#rwm-${id})`;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role={hidden ? undefined : 'img'} aria-label={hidden ? undefined : name} aria-hidden={hidden || undefined}>
      <defs>
        <radialGradient id={`rwb-${id}`} cx="36%" cy="28%" r="80%">
          <stop offset="0%" stopColor={k.body[0]} /><stop offset="50%" stopColor={k.body[1]} /><stop offset="100%" stopColor={k.body[2]} />
        </radialGradient>
        <radialGradient id={`rwv-${id}`} cx="42%" cy="36%" r="66%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity=".22" /><stop offset="55%" stopColor="#ffffff" stopOpacity="0" /><stop offset="85%" stopColor="#000000" stopOpacity=".12" /><stop offset="100%" stopColor="#000000" stopOpacity=".45" />
        </radialGradient>
        {k.glow && <radialGradient id={`rwg-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="40%" stopColor={k.glow} stopOpacity=".5" /><stop offset="100%" stopColor={k.glow} stopOpacity="0" />
        </radialGradient>}
        {metal && <linearGradient id={`rwm-${id}`} gradientUnits="userSpaceOnUse" x1="22" y1="0" x2="78" y2="100">
          {metal.c.map((c, i) => <stop key={i} offset={[0, 0.35, 0.7, 1][i]} stopColor={c} />)}
        </linearGradient>}
        {k.sweep && <linearGradient id={`rws-${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".7" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>}
        <clipPath id={`rwc-${id}`}><circle cx={CX} cy={CY} r={R} /></clipPath>
      </defs>
      {k.sweep && <style>{SHINE_CSS}</style>}
      {k.glow && <circle cx="50" cy="52" r="50" fill={`url(#rwg-${id})`} />}
      {k.back?.(id)}
      {/* the champions' neon halo */}
      {k.halo && <>
        <linearGradient id={`rwh-${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff1f6b" /><stop offset=".35" stopColor="#e228ff" /><stop offset=".65" stopColor="#00cdfd" /><stop offset="1" stopColor="#95ff0a" /></linearGradient>
        <circle cx={CX} cy={CY} r="47" fill="none" stroke={`url(#rwh-${id})`} strokeWidth="5" opacity=".28" />
        <circle cx={CX} cy={CY} r="47" fill="none" stroke={`url(#rwh-${id})`} strokeWidth="1.4" opacity=".95" />
      </>}
      <ellipse cx={CX} cy={CY + R + (metal ? 3 : 1)} rx={R * 0.8} ry="4" fill="rgba(0,0,0,.24)" />
      {/* the stone, the map in its body */}
      <circle cx={CX} cy={CY} r={R} fill={`url(#rwb-${id})`} />
      {k.pat && <g clipPath={`url(#rwc-${id})`}>{k.pat(id)}</g>}
      <circle cx={CX} cy={CY} r={R} fill={`url(#rwv-${id})`} />
      {!metal && <circle cx={CX} cy={CY} r={R} fill="none" stroke="rgba(0,0,0,.35)" strokeWidth="1.2" />}
      <ellipse cx="37" cy={CY - 21} rx="10.5" ry="4.2" fill="#ffffff" opacity=".42" transform={`rotate(-30 37 ${CY - 21})`} />
      {/* the eyes */}
      <g fill="rgba(0,0,0,.4)"><rect x="37.6" y={CY - 13.5} width="9.4" height="16" rx="4.7" /><rect x="53" y={CY - 13.5} width="9.4" height="16" rx="4.7" /></g>
      <g fill="#ffffff"><rect x="38.8" y={CY - 13} width="7" height="13.5" rx="3.5" /><rect x="54.2" y={CY - 13} width="7" height="13.5" rx="3.5" /></g>
      {k.sweep && <g clipPath={`url(#rwc-${id})`} style={{ mixBlendMode: 'screen' }}><rect className="rw-sweep" x="0" y="-10" width="20" height="130" fill={`url(#rws-${id})`} transform="skewX(-20)" /></g>}
      {/* the setting: bezel, a small crown */}
      {metal && <>
        <circle cx={CX} cy={CY} r={RI} fill="none" stroke={m} strokeWidth="4.6" />
        <circle cx={CX} cy={CY} r={RI + 2.4} fill="none" stroke={metal.line} strokeWidth="1" />
        <circle cx={CX} cy={CY} r={RI - 2.4} fill="none" stroke={metal.line} strokeOpacity=".7" strokeWidth=".8" />
        <path d={`M${pol(-150, RI + 4).join(' ')}A${RI + 4} ${RI + 4} 0 0 1 ${pol(-30, RI + 4).join(' ')}`} fill="none" stroke="#ffffff" strokeOpacity=".5" strokeWidth="1.1" />
      </>}
      {k.crown && metal && <>
        <path d={CROWN} fill={m} stroke={metal.line} strokeWidth="1.4" strokeLinejoin="round" />
        {[pol(-114, 47), pol(-90, 50), pol(-66, 47)].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === 1 ? 2.4 : 1.8} fill={i === 1 ? (tier === 'throne' ? '#9fe6ff' : '#b8292c') : m} stroke={metal.line} strokeWidth=".9" />)}
      </>}
      {k.prop?.(id)}
      {/* the place plaque, as on the #1 crowns */}
      {k.plaque && metal && <g>
        <path d={`M40 ${CY + 31}h20l3 5 -3 5h-20l-3 -5z`} fill={m} stroke={metal.line} strokeWidth="1.4" strokeLinejoin="round" />
        <text x="50" y={CY + 39.6} textAnchor="middle" fontSize="9.4" fontWeight="900" fontFamily="ui-rounded, system-ui, sans-serif" fill={metal.line}>{k.plaque}</text>
      </g>}
      {(tier === 'throne' || tier === 'king' || tier === 'champ-1' || tier === 'pt1') && <><path d={spark(88, 24, 5)} fill="#ffffff" /><path d={spark(12, 36, 3.4)} fill="#ffffff" opacity=".9" /></>}
      {tier === 'win' && <><path d={spark(14, 30, 4.2)} fill="#ffffff" /><path d={spark(24, 14, 2.8)} fill="#ffffff" opacity=".85" /></>}
    </svg>
  );
}
