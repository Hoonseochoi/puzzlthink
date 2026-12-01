/**
 * 금은동 profile icons (gs-*), granted on the server (20271218300000_gold_silver_bronze_icons.sql) from the game's
 * results. The site's stone family, like the #1 crowns (CrownIcons) and the 퍼즐 크라임 / 대항전 sets: a round glossy
 * stone with its eyes and the trait in its body or in front of it. The game's identity
 * is the brass balance and the gold, silver and bronze stones on it — never a medal, ribbon or seal.
 *
 * gs-win   「저울방 첫 승」 a cheerful bronze stone, a brass scale held out in front, bronze against silver
 * gs-kill  「킬 웨이트」 a silver stone with fierce brows, a brass weight (추) slamming one pan down, impact lines
 * gs-open  「오픈 대전 저울」 a midnight-teal stone with the brass scale in it, two little stones facing off on the pans
 * gs-trio  「결승의 금」 a beaming gold stone holding the scale out, gold + silver + bronze on one pan, three sparks (no bezel:
 *          a gold disc in a gold ring would read as a medal)
 * Drawn in the 100×100 box shared by every stone icon (body centre 57, radius 34: PieceStone's ICON_BODY).
 * The #1 crown (c-gold_silver_bronze) is a CrownIcons look and the 어려움 clear (x-gold_silver_bronze) the shared clear
 * stone with this game's emblem (ProfileIcons EMBLEMS).
 */
import type { ReactNode } from 'react';

export type GsbTier = 'win' | 'kill' | 'open' | 'trio';
export const GSB_TIERS: GsbTier[] = ['win', 'kill', 'open', 'trio'];
export const isGsbTier = (s: string): s is GsbTier => (GSB_TIERS as string[]).includes(s);
/** The Icons message key of a tier's name. */
export const gsbNameKey = (tier: GsbTier) => `gsb_${tier}`;

const CX = 50, CY = 57, R = 34;
const K = '#17201e';
const BRASS = ['#fff0c0', '#e9b949', '#7a5210'] as const;
const STONE: Record<'gold' | 'silver' | 'bronze', string> = { gold: '#f6cd45', silver: '#dfe6f0', bronze: '#c97a3d' };

type Look = { body: [string, string, string]; eye: string; face?: 'open' | 'happy' | 'fierce'; pat?: () => ReactNode; prop?: () => ReactNode; glow?: string };

/** A brass balance: beam from (x1,y1) to (x2,y2) on a post, pans hanging under both ends, stones on them. */
function Balance({ x1, y1, x2, y2, post, l = [], r = [], lid = false, s = 1 }: { x1: number; y1: number; x2: number; y2: number; post: number; l?: (keyof typeof STONE)[]; r?: (keyof typeof STONE)[]; lid?: boolean; s?: number }) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  const pan = (x: number, y: number, list: (keyof typeof STONE)[], cover: boolean) => (
    <g>
      <path d={`M${x} ${y} L${x - 8 * s} ${y + 9 * s} M${x} ${y} L${x + 8 * s} ${y + 9 * s}`} stroke={K} strokeWidth={0.9 * s} />
      <path d={`M${x - 10 * s} ${y + 9 * s} Q${x} ${y + 15 * s} ${x + 10 * s} ${y + 9 * s} Z`} fill={BRASS[1]} stroke={K} strokeWidth={1.2 * s} />
      {list.map((c, i) => <circle key={i} cx={x + (i - (list.length - 1) / 2) * 5.2 * s} cy={y + 6.8 * s} r={2.5 * s} fill={STONE[c]} stroke={K} strokeWidth={0.8 * s} />)}
      {cover && <path d={`M${x - 8.5 * s} ${y + 9 * s} Q${x - 8 * s} ${y + 1 * s} ${x} ${y + 0.6 * s} Q${x + 8 * s} ${y + 1 * s} ${x + 8.5 * s} ${y + 9 * s} Z`} fill="#d9a843" stroke={K} strokeWidth={1 * s} />}
    </g>
  );
  return (
    <g>
      <path d={`M${mx} ${my} V${post} M${mx - 7 * s} ${post + 0.5} H${mx + 7 * s}`} stroke={BRASS[1]} strokeWidth={2.6 * s} strokeLinecap="round" />
      <path d={`M${x1} ${y1} L${x2} ${y2}`} stroke={K} strokeWidth={4.4 * s} strokeLinecap="round" />
      <path d={`M${x1} ${y1} L${x2} ${y2}`} stroke={BRASS[1]} strokeWidth={2.4 * s} strokeLinecap="round" />
      <circle cx={mx} cy={my} r={2.6 * s} fill="#15161b" stroke={BRASS[0]} strokeWidth={0.9 * s} />
      {pan(x1, y1, l, false)}
      {pan(x2, y2, r, lid)}
    </g>
  );
}

const LOOKS: Record<GsbTier, Look> = {
  // A cheerful bronze stone, a brass scale held out in front: bronze on one pan, silver on the other.
  win: {
    body: ['#ffd8ae', '#c97a3d', '#6a3417'], eye: '#241005', face: 'happy',
    prop: () => <Balance x1={50} y1={80} x2={90} y2={75} post={99} l={['bronze']} r={['silver']} s={1.45} />,
  },
  // A silver stone with fierce brows; the brass weight slams the right pan down to its stop.
  kill: {
    body: ['#ffffff', '#c7cfda', '#5f6a7a'], eye: '#1c2129', face: 'fierce', glow: '#ffd76a',
    prop: () => (
      <g>
        <Balance x1={48} y1={72} x2={90} y2={88} post={102} l={['silver']} r={[]} s={1.4} />
        <path d="M80 70 L83.5 58 L96.5 58 L100 70 Z" fill={BRASS[1]} stroke={K} strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="78.5" y="68.5" width="23" height="5" rx="2.2" fill="#c8962f" stroke={K} strokeWidth="1.3" />
        <path d="M90 58 v-3.4 a2.6 2.6 0 1 1 2.6 2.6" fill="none" stroke={K} strokeWidth="1.5" />
        <text x="90" y="67.4" textAnchor="middle" fontSize="7.5" fontWeight="900" fill={K}>g</text>
        <g stroke="#ffd76a" strokeWidth="2.4" strokeLinecap="round"><path d="M74 62 l-5 -3" /><path d="M75 70 l-6 1" /><path d="M104 61 l4 -3" /></g>
      </g>
    ),
  },
  // A midnight-teal stone, the brass scale in its body, gold against silver under a lid: a match with a stranger.
  open: {
    body: ['#9fd2dc', '#1f5866', '#06161c'], eye: '#ffffff', glow: '#7fe3f0',
    pat: () => <Balance x1={22} y1={67} x2={78} y2={67} post={90} l={['gold']} r={['silver']} lid s={1.35} />,
    prop: () => <g fill="#e8fbff" stroke="#2a8796" strokeWidth="1"><path d="M84 22 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" /></g>,
  },
  // The final's winner: a beaming gold stone holding the scale out with gold, silver and bronze on one pan; sparks.
  trio: {
    body: ['#fff6cf', '#f2c14e', '#8a5a0c'], eye: '#2b1a02', face: 'happy', glow: '#ffd76a',
    prop: () => (
      <g>
        <Balance x1={14} y1={84} x2={86} y2={78} post={100} l={['gold', 'silver', 'bronze']} r={['gold']} s={1.35} />
        <g fill="#fff8d6" stroke="#c08b14" strokeWidth="1">
          <path d="M84 14 l2.6 6.4 6.4 2.6 -6.4 2.6 -2.6 6.4 -2.6 -6.4 -6.4 -2.6 6.4 -2.6z" />
          <path d="M14 22 l1.8 4.4 4.4 1.8 -4.4 1.8 -1.8 4.4 -1.8 -4.4 -4.4 -1.8 4.4 -1.8z" />
          <path d="M92 44 l1.2 3 3 1.2 -3 1.2 -1.2 3 -1.2 -3 -3 -1.2 3 -1.2z" />
        </g>
      </g>
    ),
  },
};

export function GsbIconStone({ id, name, size, tier }: { id: string; name: string; size: number; tier: GsbTier }) {
  const look = LOOKS[tier];
  const [hi, mid, lo] = look.body;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <radialGradient id={`gsi${id}`} cx="35%" cy="30%" r="78%"><stop offset="0%" stopColor={hi} /><stop offset="50%" stopColor={mid} /><stop offset="100%" stopColor={lo} /></radialGradient>
        <clipPath id={`gsc${id}`}><circle cx={CX} cy={CY} r={R} /></clipPath>
      </defs>
      {look.glow && <circle cx={CX} cy={CY} r={R + 9} fill={look.glow} opacity=".16" />}
      <circle cx={CX} cy={CY + 3} r={R} fill="rgba(0,0,0,.24)" />
      <circle cx={CX} cy={CY} r={R} fill={`url(#gsi${id})`} stroke={K} strokeWidth="2.2" />
      {look.pat && <g clipPath={`url(#gsc${id})`}>{look.pat()}</g>}
      <ellipse cx="37" cy="36" rx="11" ry="5" fill="#ffffff" opacity=".55" transform="rotate(-28 37 36)" />
      {look.face === 'happy' ? (
        <g stroke={look.eye} strokeWidth="3.6" strokeLinecap="round" fill="none"><path d="M36.5 50 q4.4 -5.6 8.8 0" /><path d="M54.7 50 q4.4 -5.6 8.8 0" /></g>
      ) : (
        <g>
          <rect x={CX - R * 0.33} y={CY - R * 0.42} width={R * 0.2} height={R * 0.37} rx={R * 0.1} fill={look.eye} />
          <rect x={CX + R * 0.13} y={CY - R * 0.42} width={R * 0.2} height={R * 0.37} rx={R * 0.1} fill={look.eye} />
          {look.face === 'fierce' && <g stroke={look.eye} strokeWidth="3" strokeLinecap="round"><path d="M36 38.5 l9 3.2" /><path d="M64 38.5 l-9 3.2" /></g>}
        </g>
      )}
      {look.prop?.()}
    </svg>
  );
}
