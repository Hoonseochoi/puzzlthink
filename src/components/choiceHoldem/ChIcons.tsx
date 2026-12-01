/**
 * 초이스 홀덤 profile icons (ch-*), granted on the server (20271218600000_choice_holdem_icons.sql) from the game's
 * results. The site's stone family, like the #1 crowns (CrownIcons) and the 금은동 / 퍼즐 크라임 sets: a round glossy
 * stone with its eyes, the game's trait in its body or in front of it. The game's identity is the split — one card
 * face up, one face down — and the stone-pip cards; never a medal, ribbon or seal.
 *
 * ch-win   「첫 초이스」 a cheerful jade stone holding out its two cards: one face up (an amber stone pip), one face down
 * ch-open  「오픈 대전 초이스」 a midnight felt stone with the split stone (half white, half black) in its body, chips around
 * ch-five  「단골 정복」 a beaming jade stone, the five 어려움 regulars as little stones in an arc in front, eyes shut
 * Drawn in the 100×100 box shared by every stone icon (body centre 57, radius 34: PieceStone's ICON_BODY).
 * The #1 crown (c-choice_holdem) is a CrownIcons look and the 어려움 clear (x-choice_holdem) the shared clear stone with
 * this game's emblem (ProfileIcons EMBLEMS).
 */
import type { ReactNode } from 'react';

export type ChTier = 'win' | 'open' | 'five';
export const CH_TIERS: ChTier[] = ['win', 'open', 'five'];
export const isChTier = (s: string): s is ChTier => (CH_TIERS as string[]).includes(s);
/** The Icons message key of a tier's name. */
export const chNameKey = (tier: ChTier) => `ch_${tier}`;

const CX = 50, CY = 57, R = 34;
const K = '#17201e';
const W = '#ffffff';

/** A small card: face up with one stone pip, or the split-stone back. */
function Card({ x, y, rot, up, pip = '#ffbe3d', s = 1 }: { x: number; y: number; rot: number; up: boolean; pip?: string; s?: number }) {
  const w = 17 * s, h = 24 * s;
  return (
    <g transform={`rotate(${rot} ${x} ${y + h / 2})`}>
      <rect x={x - w / 2} y={y} width={w} height={h} rx={2.6 * s} fill={up ? '#fffdf7' : '#1d2a4a'} stroke={K} strokeWidth={1.4} />
      {up ? (
        <g>
          <circle cx={x} cy={y + h / 2} r={4.6 * s} fill={pip} stroke="#7a5210" strokeWidth={0.9} />
          <rect x={x - 2 * s} y={y + h / 2 - 1.8 * s} width={1.2 * s} height={2.6 * s} rx={0.6} fill={W} />
          <rect x={x + 0.8 * s} y={y + h / 2 - 1.8 * s} width={1.2 * s} height={2.6 * s} rx={0.6} fill={W} />
          <text x={x - w / 2 + 3.4 * s} y={y + 6.4 * s} fontSize={5.6 * s} fontWeight="900" fill="#b97c00" fontFamily="ui-rounded, system-ui">4</text>
        </g>
      ) : (
        <g>
          <rect x={x - w / 2 + 2 * s} y={y + 2 * s} width={w - 4 * s} height={h - 4 * s} rx={1.6 * s} fill="none" stroke="#4fe3c1" strokeOpacity=".55" strokeWidth={0.8} />
          <path d={`M${x - 0.6 * s} ${y + h / 2 - 5 * s} a5 5 0 0 0 0 ${10 * s}z`} fill="#f4f0e6" />
          <path d={`M${x + 0.6 * s} ${y + h / 2 - 5 * s} a5 5 0 0 1 0 ${10 * s}z`} fill="#121318" stroke="#4fe3c1" strokeWidth={0.4} />
        </g>
      )}
    </g>
  );
}

function Chip({ x, y, r = 4.4, tone = '#ffd36b' }: { x: number; y: number; r?: number; tone?: string }) {
  return <g><circle cx={x} cy={y} r={r} fill={tone} stroke={K} strokeWidth={1.1} /><circle cx={x} cy={y} r={r * 0.6} fill="none" stroke={W} strokeOpacity=".8" strokeWidth={0.8} strokeDasharray="1.6 1.4" /></g>;
}

/** A little regular: a glossy stone in its colour with shut (defeated) eyes. */
function Regular({ x, y, c, r = 6.4 }: { x: number; y: number; c: string; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y + 0.9} r={r} fill="rgba(0,0,0,.25)" />
      <circle cx={x} cy={y} r={r} fill={c} stroke={K} strokeWidth={1.1} />
      <ellipse cx={x - r * 0.35} cy={y - r * 0.45} rx={r * 0.35} ry={r * 0.18} fill={W} opacity=".55" />
      <path d={`M${x - r * 0.5} ${y + r * 0.05} h${r * 0.32} M${x + r * 0.18} ${y + r * 0.05} h${r * 0.32}`} stroke={K} strokeWidth={1.1} strokeLinecap="round" />
    </g>
  );
}

type Look = { body: [string, string, string]; eye: string; face?: 'open' | 'happy'; pat?: () => ReactNode; prop?: () => ReactNode; glow?: string };

const LOOKS: Record<ChTier, Look> = {
  // A cheerful jade stone holding its two cards out in front: one face up, one face down.
  win: {
    body: ['#d4fff2', '#4fe3c1', '#0b5a47'], eye: '#06291f', face: 'happy',
    prop: () => <g><Card x={64} y={66} rot={-12} up /><Card x={82} y={64} rot={12} up={false} /><Chip x={30} y={92} /></g>,
  },
  // Midnight felt: the split stone (half white, half black) in the body, chips stacked at its foot, a spark.
  open: {
    body: ['#6fd3bf', '#145248', '#04140f'], eye: '#ffffff', glow: '#4fe3c1',
    pat: () => (
      <g>
        <path d="M14 76 Q50 64 86 76" fill="none" stroke="#ffffff" strokeOpacity=".18" strokeWidth="1.4" />
        <path d="M48.6 66 a11 11 0 0 0 0 22z" fill="#f4f0e6" stroke={K} strokeWidth="1" />
        <path d="M51.4 66 a11 11 0 0 1 0 22z" fill="#121318" stroke="#4fe3c1" strokeWidth="1" />
      </g>
    ),
    prop: () => <g><Chip x={22} y={88} /><Chip x={22} y={83} /><Chip x={79} y={90} tone="#4fe3c1" /><g fill="#e8fffa" stroke="#2a9686" strokeWidth="1"><path d="M84 22 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" /></g></g>,
  },
  // The table conquered: a beaming jade stone, the five 어려움 regulars in a row in front of it, eyes shut; sparks.
  five: {
    body: ['#e8fff8', '#36d6a8', '#0a4f3e'], eye: '#06291f', face: 'happy', glow: '#ffd76a',
    prop: () => (
      <g>
        {[['#7fb4ff', 18, 86], ['#a3acbd', 33, 92], ['#ff7a45', 50, 94], ['#ffb347', 67, 92], ['#b48cff', 82, 86]].map(([c, x, y]) => <Regular key={String(c)} x={Number(x)} y={Number(y)} c={String(c)} />)}
        <g fill="#fff8d6" stroke="#c08b14" strokeWidth="1">
          <path d="M84 14 l2.6 6.4 6.4 2.6 -6.4 2.6 -2.6 6.4 -2.6 -6.4 -6.4 -2.6 6.4 -2.6z" />
          <path d="M15 22 l1.8 4.4 4.4 1.8 -4.4 1.8 -1.8 4.4 -1.8 -4.4 -4.4 -1.8 4.4 -1.8z" />
        </g>
      </g>
    ),
  },
};

export function ChIconStone({ id, name, size, tier }: { id: string; name: string; size: number; tier: ChTier }) {
  const look = LOOKS[tier];
  const [hi, mid, lo] = look.body;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <radialGradient id={`chi${id}`} cx="35%" cy="30%" r="78%"><stop offset="0%" stopColor={hi} /><stop offset="50%" stopColor={mid} /><stop offset="100%" stopColor={lo} /></radialGradient>
        <clipPath id={`chc${id}`}><circle cx={CX} cy={CY} r={R} /></clipPath>
      </defs>
      {look.glow && <circle cx={CX} cy={CY} r={R + 9} fill={look.glow} opacity=".16" />}
      <circle cx={CX} cy={CY + 3} r={R} fill="rgba(0,0,0,.24)" />
      <circle cx={CX} cy={CY} r={R} fill={`url(#chi${id})`} stroke={K} strokeWidth="2.2" />
      {look.pat && <g clipPath={`url(#chc${id})`}>{look.pat()}</g>}
      <ellipse cx="37" cy="36" rx="11" ry="5" fill="#ffffff" opacity=".55" transform="rotate(-28 37 36)" />
      {look.face === 'happy' ? (
        <g stroke={look.eye} strokeWidth="3.6" strokeLinecap="round" fill="none"><path d="M36.5 50 q4.4 -5.6 8.8 0" /><path d="M54.7 50 q4.4 -5.6 8.8 0" /></g>
      ) : (
        <g>
          <rect x={CX - R * 0.33} y={CY - R * 0.42} width={R * 0.2} height={R * 0.37} rx={R * 0.1} fill={look.eye} />
          <rect x={CX + R * 0.13} y={CY - R * 0.42} width={R * 0.2} height={R * 0.37} rx={R * 0.1} fill={look.eye} />
        </g>
      )}
      {look.prop?.()}
    </svg>
  );
}
