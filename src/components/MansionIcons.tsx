/**
 * 퍼즐 크라임 EP.2 「퍼즐 저택」 profile icons (pm-*), all granted on the server (20271217000000_puzzle_crime_ep2_icons.sql).
 * The site's own stone family, like the #1 crowns (CrownIcons) and EP.1's detective set: a round glossy stone with its
 * eyes, the trait planted in its body or held in front of it, and for the top tiers a metal bezel, a small crown or a
 * place plaque. EP.2's identity is in the traits — the manor at night, keys, the invitation, a lamp, the chairman's
 * puzzle cube, a box with a star inlay, forking paths, red thread — never anything that points at the case (no clocks
 * or bells: those are puzzle answers; nothing near the star box's word).
 *
 * 사건   pm-clear 「저택의 하룻밤」 a night-blue stone, the manor's roofline and a moon in it
 *        pm-true  「진실의 열쇠」 an amber stone holding a great gold key, light behind
 * 등급   pm-c 「초대받은 손님」 an ivory stone with a sealed invitation · pm-b 「저택의 탐정」 a wallpaper-green stone with
 *        an oil lamp · pm-a 「회장의 맞수」 a violet stone with the puzzle cube, in a silver bezel · pm-s 「회장의
 *        후계자」 a gold stone with a star-bow key, gold bezel, small crown and a sweep; each grade has its letter medal
 *        in the in-game seal's colours (as GRADE_LOOK in missingStudy/Records)
 * 랭킹   pm-r1 / r2 / r3 a gold / silver / bronze stone in its bezel holding a key, the place on a plaque (a small crown
 *        on #1) · pm-r10 「손님방 열쇠」 a gunmetal stone holding a key with a red room tag, TOP 10
 * 보너스 pm-star 「열린 별 상자」 a navy stone with star inlay, a small box open in front, light out of it
 *        pm-ends 「모든 갈림길」 a green stone, a golden path forking to seven lamps · pm-map 「얽힌 실타래」 a cream
 *        stone wound in red thread, a ball of it in front
 * Drawn in the 100×100 box shared by every stone icon (body centre 57, radius 34: PieceStone's ICON_BODY).
 */
import type { ReactNode } from 'react';

export type MansionTier = 'clear' | 'true' | 'c' | 'b' | 'a' | 's' | 'r1' | 'r2' | 'r3' | 'r10' | 'star' | 'ends' | 'map';
export const MANSION_TIERS: MansionTier[] = ['clear', 'true', 'c', 'b', 'a', 's', 'r1', 'r2', 'r3', 'r10', 'star', 'ends', 'map'];
export const MANSION_CASE: MansionTier[] = ['clear', 'true'];
export const MANSION_GRADES: MansionTier[] = ['c', 'b', 'a', 's'];
export const MANSION_RANKS: MansionTier[] = ['r1', 'r2', 'r3', 'r10'];
export const MANSION_BADGES: MansionTier[] = ['star', 'ends', 'map'];
export const isMansionTier = (s: string): s is MansionTier => (MANSION_TIERS as string[]).includes(s);
/** The Icons message key of a tier's name. */
export const mansionNameKey = (tier: MansionTier) => `mansion_${tier}`;

const CX = 50, CY = 57, R = 34, RI = 37;
const K = '#17201e';
const f1 = (n: number) => Math.round(n * 10) / 10;
const pol = (deg: number, r: number) => { const a = (deg * Math.PI) / 180; return [f1(CX + r * Math.cos(a)), f1(CY + r * Math.sin(a))] as const; };
const spark = (x: number, y: number, s: number) => `M${x} ${y - s}L${f1(x + s * 0.28)} ${f1(y - s * 0.28)}L${x + s} ${y}L${f1(x + s * 0.28)} ${f1(y + s * 0.28)}L${x} ${y + s}L${f1(x - s * 0.28)} ${f1(y + s * 0.28)}L${x - s} ${y}L${f1(x - s * 0.28)} ${f1(y - s * 0.28)}Z`;
const star5 = (cx: number, cy: number, r: number) => {
  let d = '';
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; d += `${i ? 'L' : 'M'}${f1(cx + rr * Math.cos(a))} ${f1(cy + rr * Math.sin(a))}`; }
  return `${d}Z`;
};
const T = (x: number, y: number, s: string, size: number, fill: string) => (
  <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight="900" fontFamily="ui-rounded, system-ui, sans-serif" fill={fill}>{s}</text>
);

/** The grade medal's colours: the in-game seal's (missingStudy/Records GRADE_LOOK), copied to keep this file free of it. */
const GRADE_LOOK: Record<'C' | 'B' | 'A' | 'S', { fill: string; ring: string; ink: string }> = {
  S: { fill: '#f5cf4a', ring: '#a8740c', ink: '#3a2606' }, A: { fill: '#9fc4ff', ring: '#2f62d8', ink: '#0f2456' },
  B: { fill: '#8fe0b8', ring: '#2f9e6a', ink: '#0c3a24' }, C: { fill: '#d8c8b4', ring: '#7a6a54', ink: '#3a2c22' },
};

type MetalKey = 'gold' | 'silver' | 'bronze' | 'gunmetal';
const METALS: Record<MetalKey, { c: [string, string, string, string]; line: string }> = {
  gold: { c: ['#fffbe0', '#f6cd45', '#a8740c', '#ffe58a'], line: '#5e3d04' },
  silver: { c: ['#ffffff', '#d5dce8', '#6d788b', '#f1f5fb'], line: '#353d4c' },
  bronze: { c: ['#ffe6cf', '#d9925a', '#7a3e16', '#f6c49a'], line: '#4a2208' },
  gunmetal: { c: ['#c9ced8', '#6a7180', '#262b34', '#a7adb8'], line: '#11151b' },
};

type Look = {
  body: [string, string, string];
  glow?: string;
  /** a metal bezel round the stone (A, S, the ranking places) */
  metal?: MetalKey;
  /** inside the body, clipped to it, under the eyes */
  pat?: () => ReactNode;
  /** held in front of the body, over everything but the plaque */
  prop?: () => ReactNode;
  grade?: 'C' | 'B' | 'A' | 'S';
  crown?: boolean;
  plaque?: string;
  sweep?: boolean;
};

/** A manor key: a round bow with a star cut in it, the shaft and its bit. Drawn upright around (x, y). */
function Key({ x, y, s = 1, rot = 0, fill, line }: { x: number; y: number; s?: number; rot?: number; fill: string; line: string }) {
  return <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <circle cx="0" cy="-14" r="8.5" fill={fill} stroke={line} strokeWidth="1.6" />
    <path d={star5(0, -14, 4.6)} fill={line} opacity=".75" />
    <rect x="-2.4" y="-6" width="4.8" height="24" rx="1.6" fill={fill} stroke={line} strokeWidth="1.4" />
    <path d="M2.4 10 h6 v3.4 h-3.4 v2.6 h3.4 v3.4 h-6Z" fill={fill} stroke={line} strokeWidth="1.3" strokeLinejoin="round" />
  </g>;
}
const KEY_GOLD = '#f6cd45', KEY_LINE = '#5e3d04';

const LOOKS: Record<MansionTier, Look> = {
  clear: {
    body: ['#6d86c4', '#283a6e', '#0d1631'], glow: '#7f9dff',
    pat: () => <g>
      {[[24, 36], [33, 28], [70, 30], [78, 44], [28, 50]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 0.9 : 1.2} fill="#ffffff" opacity=".85" />)}
      <circle cx="68" cy="37" r="6.5" fill="#fff1c4" /><circle cx="71.5" cy="34.5" r="5.6" fill="#283a6e" />
      <path d="M8 96 V78 L22 70 L32 76 L42 66 L54 74 L64 68 L78 76 L92 72 V96Z" fill="#0b1020" />
      {[[27, 80], [44, 76], [58, 80], [72, 82]].map(([x, y], i) => <rect key={i} x={x} y={y} width="4" height="4.6" rx=".8" fill="#ffd86b" />)}
    </g>,
  },
  true: {
    body: ['#ffe6a8', '#e0a43a', '#7a4a10'], glow: '#ffd36b',
    pat: () => <g opacity=".22">{Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return <path key={i} d={`M50 57 L${f1(50 + 60 * Math.cos(a - 0.12))} ${f1(57 + 60 * Math.sin(a - 0.12))} L${f1(50 + 60 * Math.cos(a + 0.12))} ${f1(57 + 60 * Math.sin(a + 0.12))}Z`} fill="#fffbe0" />; })}</g>,
    prop: () => <Key x={74} y={74} s={1.08} rot={-28} fill={KEY_GOLD} line={KEY_LINE} />,
  },
  c: {
    body: ['#fffaf0', '#e8dcc4', '#a8936e'],
    pat: () => <g fill="#b9a27a" opacity=".28">{Array.from({ length: 30 }, (_, i) => <circle key={i} cx={16 + (i % 6) * 14 + ((Math.floor(i / 6) % 2) * 7)} cy={28 + Math.floor(i / 6) * 13} r="1.3" />)}</g>,
    prop: () => <g transform="rotate(-12 70 80)">
      <rect x="56" y="70" width="30" height="21" rx="2.4" fill="#fffdf6" stroke={K} strokeWidth="1.4" />
      <path d="M56 71.5 L71 82 L86 71.5" fill="none" stroke="#b9a27a" strokeWidth="1.5" />
      <circle cx="71" cy="82" r="4.6" fill="#b8292c" stroke="#6a1015" strokeWidth="1" /><path d={star5(71, 82, 2.6)} fill="#ffd86b" />
    </g>,
    grade: 'C',
  },
  b: {
    body: ['#8fd1a8', '#2c6b4a', '#0f2e1f'],
    pat: () => <g stroke="#bfe6c9" strokeOpacity=".22" strokeWidth="1" fill="none">{Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${6 + i * 14} 20 l7 9 -7 9 -7 -9z M${6 + i * 14} 56 l7 9 -7 9 -7 -9z`} />)}</g>,
    prop: () => <g>
      <circle cx="76" cy="74" r="12" fill="#ffd98a" opacity=".3" />
      <path d="M71 60 h10 l-1.6 4 h-6.8Z" fill="#e9c46a" stroke={KEY_LINE} strokeWidth="1.1" />
      <path d="M69.5 64 Q65 74 69.5 84 h13 Q87 74 82.5 64Z" fill="#fff4d6" fillOpacity=".75" stroke="#c9963a" strokeWidth="1.6" />
      <path d="M76 68 Q80.5 74.5 76 81 Q71.5 74.5 76 68Z" fill="#ffb347" /><path d="M76 73 Q78 75.5 76 79 Q74 75.5 76 73Z" fill="#fff3c0" />
      <rect x="67" y="84" width="18" height="5" rx="1.6" fill="#e9c46a" stroke={KEY_LINE} strokeWidth="1.1" />
    </g>,
    grade: 'B',
  },
  a: {
    body: ['#c9b0ff', '#5b3aa6', '#21114a'], metal: 'silver',
    pat: () => <g stroke="#e6d6ff" strokeOpacity=".18" strokeWidth="1" fill="none">{Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${10 + i * 16} 24 l8 4.5 v9 l-8 4.5 -8 -4.5 v-9z`} />)}</g>,
    prop: () => <g transform="translate(73 76)">
      <path d="M0 -12 L11 -6 L11 7 L0 13 L-11 7 L-11 -6Z" fill="#f6cd45" stroke={KEY_LINE} strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M-11 -6 L0 0 L11 -6 M0 0 V13" fill="none" stroke={KEY_LINE} strokeWidth="1.2" />
      <path d="M-5.5 -9 L5.5 -3 M-5.5 -3 V10 M5.5 -3 V10" fill="none" stroke={KEY_LINE} strokeWidth=".7" opacity=".7" />
      <path d="M-11 -6 L0 -12 L11 -6 L0 0Z" fill="#fff3c0" opacity=".45" />
    </g>,
    grade: 'A',
  },
  s: {
    body: ['#fff3c0', '#f2c53d', '#9c6a08'], glow: '#ffd36b', metal: 'gold', crown: true, sweep: true,
    pat: () => <path d={star5(50, 76, 13)} fill="#fffbe0" opacity=".28" />,
    prop: () => <Key x={75} y={74} s={1} rot={-24} fill="#fffbe0" line={KEY_LINE} />,
    grade: 'S',
  },
  r1: { body: ['#fff3c0', '#f2c53d', '#9c6a08'], glow: '#ffd36b', metal: 'gold', crown: true, plaque: '1', sweep: true,
    prop: () => <Key x={75} y={72} s={1} rot={-24} fill={KEY_GOLD} line={KEY_LINE} /> },
  r2: { body: ['#ffffff', '#cfd6e2', '#6d788b'], glow: '#dfe8ff', metal: 'silver', plaque: '2',
    prop: () => <Key x={75} y={72} s={1} rot={-24} fill="#eef2f8" line="#353d4c" /> },
  r3: { body: ['#ffe2c6', '#d08a52', '#6e3612'], glow: '#ffb27a', metal: 'bronze', plaque: '3',
    prop: () => <Key x={75} y={72} s={1} rot={-24} fill="#f0b07a" line="#4a2208" /> },
  r10: { body: ['#c9ced8', '#5a6170', '#1c2027'], metal: 'gunmetal', plaque: 'TOP 10',
    prop: () => <g>
      <Key x={73} y={72} s={0.95} rot={-24} fill={KEY_GOLD} line={KEY_LINE} />
      <path d="M66 63 L60 58" stroke="#b9a27a" strokeWidth="1.4" />
      <path d="M50 52 h11 l3 4.6 -3 4.6 h-11Z" fill="#b8292c" stroke="#5a0d14" strokeWidth="1.2" strokeLinejoin="round" transform="rotate(28 57 56.6)" />
    </g> },
  star: {
    body: ['#7d93d9', '#22336e', '#0a1230'], glow: '#9ab4ff',
    pat: () => <g fill="#ffd86b" opacity=".55">{[[24, 34], [40, 28], [62, 30], [78, 38], [20, 54], [80, 58]].map(([x, y], i) => <path key={i} d={star5(x, y, i % 2 ? 2.6 : 3.4)} />)}</g>,
    prop: () => <g>
      <path d="M58 70 L66 46 L74 52 L84 70Z" fill="#ffe9a8" opacity=".45" />
      <path d="M56 68 L66 54 L88 60 L82 70Z" fill="#a8743e" stroke="#3a1f08" strokeWidth="1.3" strokeLinejoin="round" />
      <rect x="56" y="70" width="28" height="18" rx="2" fill="#8a5a2c" stroke="#3a1f08" strokeWidth="1.3" />
      <path d={star5(70, 79, 5)} fill="#ffd86b" stroke="#8a5a08" strokeWidth=".7" />
    </g>,
  },
  ends: {
    body: ['#a6e3c0', '#2f7a55', '#0f3322'],
    pat: () => { const tips: [number, number][] = [[22, 40], [30, 30], [42, 25], [58, 25], [70, 30], [78, 40], [82, 54]];
      return <g transform="translate(0 4)">
        <path d="M50 96 V74" stroke="#f6cd45" strokeWidth="3" strokeLinecap="round" />
        {tips.map(([x, y], i) => <path key={i} d={`M50 74 Q${(50 + x) / 2} ${(74 + y) / 2 + 8} ${x} ${y}`} fill="none" stroke="#f6cd45" strokeWidth="1.8" strokeLinecap="round" opacity=".9" />)}
        {tips.map(([x, y], i) => <circle key={`l${i}`} cx={x} cy={y} r="2.6" fill="#fff3c0" stroke="#a8740c" strokeWidth=".8" />)}
      </g>; },
  },
  map: {
    body: ['#fffaf0', '#ead9c0', '#a88a64'],
    pat: () => <g fill="none" stroke="#c8303a" strokeWidth="1.5" strokeLinecap="round" opacity=".85">
      <path d="M10 40 Q40 60 92 34" /><path d="M8 66 Q50 34 90 70" /><path d="M24 92 Q40 50 74 22" /><path d="M30 22 Q60 64 86 92" />
    </g>,
    prop: () => <g>
      <path d="M62 66 Q66 72 70 74" fill="none" stroke="#c8303a" strokeWidth="1.5" />
      <circle cx="73" cy="78" r="9.5" fill="#d8394a" stroke="#6a1015" strokeWidth="1.3" />
      <path d="M65 74 Q73 70 81 76 M64.5 80 Q73 74 82.5 81 M67 86 Q74 80 80 85" fill="none" stroke="#ff9aa2" strokeWidth="1.1" />
    </g>,
  },
};

const SHINE_CSS = `.pm-sweep{animation:pm-sweep 4.8s cubic-bezier(.5,0,.3,1) infinite}
@keyframes pm-sweep{0%{transform:translateX(-80px)}36%,100%{transform:translateX(130px)}}
@media (prefers-reduced-motion:reduce){.pm-sweep{animation:none;opacity:0}}`;

/** A small crown on the bezel's crest (S, #1). */
const CROWN = `M${pol(-112, RI).join(' ')}L${pol(-114, 47).join(' ')}L${pol(-102, 44).join(' ')}L${pol(-90, 50).join(' ')}L${pol(-78, 44).join(' ')}L${pol(-66, 47).join(' ')}L${pol(-68, RI).join(' ')}A${RI} ${RI} 0 0 0 ${pol(-112, RI).join(' ')}Z`;

export function MansionStone({ id, name, size, tier }: { id: string; name: string; size: number; tier: MansionTier }) {
  const k = LOOKS[tier];
  const metal = k.metal ? METALS[k.metal] : null;
  const m = `url(#pmm-${id})`;
  const g = k.grade ? GRADE_LOOK[k.grade] : null;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <radialGradient id={`pmb-${id}`} cx="36%" cy="28%" r="80%">
          <stop offset="0%" stopColor={k.body[0]} /><stop offset="50%" stopColor={k.body[1]} /><stop offset="100%" stopColor={k.body[2]} />
        </radialGradient>
        <radialGradient id={`pmv-${id}`} cx="42%" cy="36%" r="66%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity=".22" /><stop offset="55%" stopColor="#ffffff" stopOpacity="0" /><stop offset="85%" stopColor="#000000" stopOpacity=".12" /><stop offset="100%" stopColor="#000000" stopOpacity=".45" />
        </radialGradient>
        {k.glow && <radialGradient id={`pmg-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="40%" stopColor={k.glow} stopOpacity=".5" /><stop offset="100%" stopColor={k.glow} stopOpacity="0" />
        </radialGradient>}
        {metal && <linearGradient id={`pmm-${id}`} gradientUnits="userSpaceOnUse" x1="22" y1="0" x2="78" y2="100">
          {metal.c.map((c, i) => <stop key={i} offset={[0, 0.35, 0.7, 1][i]} stopColor={c} />)}
        </linearGradient>}
        {k.sweep && <linearGradient id={`pms-${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".7" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>}
        <clipPath id={`pmc-${id}`}><circle cx={CX} cy={CY} r={R} /></clipPath>
      </defs>
      {k.sweep && <style>{SHINE_CSS}</style>}
      {k.glow && <circle cx="50" cy="52" r="50" fill={`url(#pmg-${id})`} />}
      <ellipse cx={CX} cy={CY + R + (metal ? 3 : 1)} rx={R * 0.8} ry="4" fill="rgba(0,0,0,.24)" />
      {/* the stone, the manor in its body */}
      <circle cx={CX} cy={CY} r={R} fill={`url(#pmb-${id})`} />
      {k.pat && <g clipPath={`url(#pmc-${id})`}>{k.pat()}</g>}
      <circle cx={CX} cy={CY} r={R} fill={`url(#pmv-${id})`} />
      {!metal && <circle cx={CX} cy={CY} r={R} fill="none" stroke="rgba(0,0,0,.35)" strokeWidth="1.2" />}
      <ellipse cx="37" cy={CY - 21} rx="10.5" ry="4.2" fill="#ffffff" opacity=".42" transform={`rotate(-30 37 ${CY - 21})`} />
      {/* the eyes */}
      <g fill="rgba(0,0,0,.4)"><rect x="37.6" y={CY - 13.5} width="9.4" height="16" rx="4.7" /><rect x="53" y={CY - 13.5} width="9.4" height="16" rx="4.7" /></g>
      <g fill="#ffffff"><rect x="38.8" y={CY - 13} width="7" height="13.5" rx="3.5" /><rect x="54.2" y={CY - 13} width="7" height="13.5" rx="3.5" /></g>
      {k.sweep && <g clipPath={`url(#pmc-${id})`} style={{ mixBlendMode: 'screen' }}><rect className="pm-sweep" x="0" y="-10" width="20" height="130" fill={`url(#pms-${id})`} transform="skewX(-20)" /></g>}
      {/* the setting (A, S, the places): bezel, a small crown */}
      {metal && <>
        <circle cx={CX} cy={CY} r={RI} fill="none" stroke={m} strokeWidth="4.6" />
        <circle cx={CX} cy={CY} r={RI + 2.4} fill="none" stroke={metal.line} strokeWidth="1" />
        <circle cx={CX} cy={CY} r={RI - 2.4} fill="none" stroke={metal.line} strokeOpacity=".7" strokeWidth=".8" />
        <path d={`M${pol(-150, RI + 4).join(' ')}A${RI + 4} ${RI + 4} 0 0 1 ${pol(-30, RI + 4).join(' ')}`} fill="none" stroke="#ffffff" strokeOpacity=".5" strokeWidth="1.1" />
      </>}
      {k.crown && metal && <>
        <path d={CROWN} fill={m} stroke={metal.line} strokeWidth="1.4" strokeLinejoin="round" />
        {[pol(-114, 47), pol(-90, 50), pol(-66, 47)].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === 1 ? 2.4 : 1.8} fill={i === 1 ? '#b8292c' : m} stroke={metal.line} strokeWidth=".9" />)}
      </>}
      {k.prop?.()}
      {/* the place plaque */}
      {k.plaque && metal && (() => {
        const w = k.plaque.length > 2 ? 30 : 20;
        return <g><path d={`M${50 - w / 2} ${CY + 30}h${w}l3 5 -3 5h-${w}l-3 -5z`} fill={m} stroke={metal.line} strokeWidth="1.4" strokeLinejoin="round" />
          {T(50, CY + 38.6, k.plaque, k.plaque.length > 2 ? 7.6 : 9.4, metal.line)}</g>;
      })()}
      {/* the grade medal, in the in-game seal's colours */}
      {g && k.grade && <g>
        <circle cx="25" cy="84" r="9.5" fill={g.fill} stroke={g.ring} strokeWidth="2" />
        {T(25, 88.4, k.grade, 12, g.ink)}
      </g>}
      {(tier === 's' || tier === 'r1' || tier === 'true') && <><path d={spark(88, 24, 5)} fill="#ffffff" /><path d={spark(12, 36, 3.4)} fill="#ffffff" opacity=".9" /></>}
    </svg>
  );
}
