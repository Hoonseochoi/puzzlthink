/**
 * 오늘의 주차장 profile icons (pk-*), granted on the server by parking_finish (20271228100000_parking.sql). The site's stone
 * family, like the #1 crowns (CrownIcons) and the 금은동 / 초이스 홀덤 sets: a round glossy stone with its eyes, the game's
 * traits in its body or in front of it. This game's traits are the neon lot: bay lines, the P sign, the light gate, the
 * hypercar's pearl and rose-gold, a key fob and a licence plate. Never a medal, ribbon or seal.
 *
 * pk-1    「첫 주차장」 a graphite stone with a neon P in its body, a key fob with a cyan tag hanging in front
 * pk-10   「주차장 10곳」 a midnight stone with bay lines, a pearl hypercar driving out past chevrons, plate 10
 * pk-50   「주차장 50곳」 a violet chrome stone behind the open light gate, the hypercar's trail, plate 50
 * pk-100  「주차장 100곳」 a pearl stone with rose-gold lines and the diamond emblem, a ring of keys, plate 100, aura
 * pk-lock 「최소수 잠금」 a steel stone with a neon padlock whose shackle is the exit arrow, eyes set
 * pk-hell 「히든 스테이지 : 헬모드」 an obsidian stone with crimson light and a holographic sheen, little horns, eyes set,
 *         the holographic hypercar across it, a HELL plate and red sparks
 * Drawn in the 100×100 box shared by every stone icon (body centre 57, radius 34: PieceStone's ICON_BODY).
 * The #1 crown (c-parking) is a CrownIcons look and the 어려움 clear (x-parking) the shared clear stone with this game's
 * emblem (ProfileIcons EMBLEMS).
 */
import type { ReactNode } from 'react';

export type PkTier = '1' | '10' | '50' | '100' | 'lock' | 'hell';
export const PK_TIERS: PkTier[] = ['1', '10', '50', '100', 'lock', 'hell'];
export const isPkTier = (s: string): s is PkTier => (PK_TIERS as string[]).includes(s);
/** The Icons message key of a tier's name. */
export const pkNameKey = (tier: PkTier) => `pk_${tier}`;

const CX = 50, CY = 57, R = 34;
const K = '#120f1c';
const W = '#ffffff';
const CYAN = '#3ee8ff', MAGENTA = '#ff4fd8', GOLD = '#ffd23e', ROSE = '#e8a07a', HELL = '#ff2a4f';

/** A licence plate in front of the stone: the lot count. */
function Plate({ x, y, text, tone = CYAN }: { x: number; y: number; text: string; tone?: string }) {
  const w = 10 + text.length * 7.4;
  return (
    <g>
      <rect x={x - w / 2} y={y} width={w} height="13" rx="3" fill="#0c0f1a" stroke={K} strokeWidth="1.4" />
      <rect x={x - w / 2 + 1.6} y={y + 1.6} width={w - 3.2} height="9.8" rx="2" fill="none" stroke={tone} strokeWidth="1.1" />
      <text x={x} y={y + 10} textAnchor="middle" fontSize="9.6" fontWeight="900" fill={W} fontFamily="ui-rounded, system-ui" letterSpacing=".4">{text}</text>
    </g>
  );
}

/** The hypercar seen from above, nose to the right, `w` long. */
function Car({ x, y, w = 30, holo = false }: { x: number; y: number; w?: number; holo?: boolean }) {
  const h = w * 0.44;
  return (
    <g>
      <ellipse cx={x + w / 2} cy={y + h / 2} rx={w * 0.62} ry={h * 0.95} fill={holo ? MAGENTA : CYAN} opacity=".22" />
      <path d={`M${x} ${y + h * 0.2} Q${x} ${y} ${x + w * 0.2} ${y} L${x + w * 0.78} ${y + h * 0.06} Q${x + w} ${y + h * 0.2} ${x + w} ${y + h / 2} Q${x + w} ${y + h * 0.8} ${x + w * 0.78} ${y + h * 0.94} L${x + w * 0.2} ${y + h} Q${x} ${y + h} ${x} ${y + h * 0.8} Z`}
        fill={holo ? '#fff3fd' : '#f6f2ff'} stroke={K} strokeWidth="1.2" />
      <path d={`M${x + w * 0.36} ${y + h * 0.22} L${x + w * 0.66} ${y + h * 0.26} Q${x + w * 0.76} ${y + h / 2} ${x + w * 0.66} ${y + h * 0.74} L${x + w * 0.36} ${y + h * 0.78} Q${x + w * 0.3} ${y + h / 2} ${x + w * 0.36} ${y + h * 0.22} Z`}
        fill={holo ? '#5a2b7a' : '#1c2340'} />
      <path d={`M${x + w * 0.06} ${y + h / 2} H${x + w * 0.3} M${x + w * 0.72} ${y + h / 2} H${x + w * 0.96}`} stroke={holo ? MAGENTA : ROSE} strokeWidth="1.2" strokeLinecap="round" />
      <path d={`M${x + w * 0.97} ${y + h * 0.28} V${y + h * 0.72}`} stroke={CYAN} strokeWidth="1.6" strokeLinecap="round" />
    </g>
  );
}

function Spark({ x, y, s = 1, fill = '#fff8d6', stroke = '#c08b14' }: { x: number; y: number; s?: number; fill?: string; stroke?: string }) {
  return <path d={`M${x} ${y - 6 * s} l${1.8 * s} ${4.2 * s} ${4.2 * s} ${1.8 * s} ${-4.2 * s} ${1.8 * s} ${-1.8 * s} ${4.2 * s} ${-1.8 * s} ${-4.2 * s} ${-4.2 * s} ${-1.8 * s} ${4.2 * s} ${-1.8 * s}z`} fill={fill} stroke={stroke} strokeWidth=".9" />;
}

/** A car key fob with a neon tag. */
function Fob({ x, y, rot = 0, tag = CYAN }: { x: number; y: number; rot?: number; tag?: string }) {
  return (
    <g transform={`rotate(${rot} ${x} ${y})`}>
      <circle cx={x} cy={y - 7} r="3.4" fill="none" stroke="#c9cfe0" strokeWidth="1.6" />
      <rect x={x - 6} y={y - 4} width="12" height="17" rx="5" fill="#1a1d2b" stroke={K} strokeWidth="1.3" />
      <circle cx={x} cy={y + 2} r="2.4" fill={tag} />
      <rect x={x - 2.6} y={y + 7} width="5.2" height="2.2" rx="1.1" fill="#5a6078" />
    </g>
  );
}

type Look = { body: [string, string, string]; eye: string; face?: 'open' | 'happy' | 'set'; pat?: (id: string) => ReactNode; prop?: () => ReactNode; glow?: string; holo?: number; behind?: () => ReactNode };

const LOOKS: Record<PkTier, Look> = {
  // The first lot: a graphite stone with a neon P in its body; the lot's key hangs in front of it.
  '1': {
    body: ['#c3c8d8', '#454b60', '#0f111a'], eye: '#ffffff', face: 'happy', glow: CYAN,
    pat: () => (
      <g>
        <path d="M44 66 V86 M44 66 H53 Q60 66 60 72.5 Q60 79 53 79 H44" fill="none" stroke="#06202a" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M44 66 V86 M44 66 H53 Q60 66 60 72.5 Q60 79 53 79 H44" fill="none" stroke={CYAN} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    ),
    prop: () => <g transform="translate(78 74) scale(1.35) translate(-78 -74)"><Fob x={78} y={74} rot={14} /></g>,
  },
  // Ten lots: a midnight stone with bay lines, the pearl hypercar driving out past magenta chevrons; plate 10.
  '10': {
    body: ['#8fa2d8', '#1d2550', '#070a1c'], eye: '#ffffff', glow: MAGENTA,
    pat: () => (
      <g>
        <g stroke={CYAN} strokeOpacity=".55" strokeWidth="1.6" strokeLinecap="round"><path d="M28 58 V64 M40 58 V64 M52 58 V64 M28 80 V84 M40 80 V84 M52 80 V84" /></g>
        <g fill="none" stroke={MAGENTA} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M68 69.5 l4.4 4 -4.4 4" /><path d="M75 69.5 l4.4 4 -4.4 4" opacity=".6" /></g>
      </g>
    ),
    prop: () => <g><Car x={29} y={66} w={34} /><Plate x={50} y={84} text="10" /></g>,
  },
  // Fifty lots: violet chrome behind the open light gate, the hypercar's cyan trail through it; plate 50.
  '50': {
    body: ['#e0c8ff', '#6a3cc0', '#170a36'], eye: '#ffffff', glow: '#b48cff',
    pat: () => (
      <g>
        <rect x="70" y="56" width="5" height="34" rx="2.5" fill={MAGENTA} opacity=".9" />
        <rect x="68" y="56" width="9" height="34" rx="4.5" fill={MAGENTA} opacity=".25" />
        <path d="M18 76 H66" stroke={CYAN} strokeWidth="5" strokeLinecap="round" opacity=".3" />
        <path d="M24 76 H66" stroke={CYAN} strokeWidth="1.6" strokeLinecap="round" />
      </g>
    ),
    prop: () => <g><Car x={50} y={69.5} w={32} /><Spark x={86} y={24} s={0.9} fill="#f3e8ff" stroke="#8a5ad6" /><Plate x={30} y={84} text="50" tone={MAGENTA} /></g>,
  },
  // A hundred lots: the hypercar's own pearl with rose-gold lines and the diamond emblem; a ring of keys; plate 100.
  '100': {
    body: ['#ffffff', '#ece4f4', '#9c8aa8'], eye: '#2a1d36', face: 'happy', glow: GOLD,
    pat: () => (
      <g>
        <path d="M17 70 Q50 60 83 70" fill="none" stroke={ROSE} strokeWidth="1.8" />
        <path d="M20 78 Q50 70 80 78" fill="none" stroke={ROSE} strokeWidth="1" opacity=".7" />
        <path d="M50 63 l6 6 -6 6 -6 -6z" fill="#fff6ee" stroke={ROSE} strokeWidth="1.6" />
        <path d="M50 66 l3 3 -3 3 -3 -3z" fill={MAGENTA} />
      </g>
    ),
    prop: () => (
      <g>
        <circle cx="22" cy="76" r="6.5" fill="none" stroke={GOLD} strokeWidth="1.8" />
        <Fob x={16} y={86} rot={-28} tag={MAGENTA} /><Fob x={27} y={87} rot={18} tag={CYAN} />
        <Plate x={68} y={84} text="100" tone={GOLD} />
        <Spark x={84} y={20} /><Spark x={14} y={26} s={0.7} />
      </g>
    ),
  },
  // Locked at the fewest: a steel stone, a neon padlock in front whose shackle bends into the exit arrow; eyes set.
  lock: {
    body: ['#d6e6ef', '#4a6474', '#0c161d'], eye: '#ffffff', face: 'set', glow: GOLD,
    pat: () => <g stroke={GOLD} strokeOpacity=".35" strokeWidth="1.2"><path d="M18 70 H82 M22 82 H78" /></g>,
    prop: () => (
      <g>
        <path d="M58 76 V68 Q58 60 66 60 Q74 60 74 68 V71 l5 -4 M74 71 l-5 -4" fill="none" stroke={K} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M58 76 V68 Q58 60 66 60 Q74 60 74 68 V71 l5 -4 M74 71 l-5 -4" fill="none" stroke={GOLD} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="53" y="74" width="26" height="21" rx="5" fill="#1b1608" stroke={K} strokeWidth="1.6" />
        <rect x="55" y="76" width="22" height="17" rx="3.6" fill="none" stroke={GOLD} strokeWidth="1.3" />
        <text x="66" y="88.6" textAnchor="middle" fontSize="8.4" fontWeight="900" fill={GOLD} fontFamily="ui-rounded, system-ui">MIN</text>
      </g>
    ),
  },
  // 히든 스테이지 : 헬모드: an obsidian stone lit crimson from below, a faint holographic sheen (the hidden stage's stamp),
  // two little horns, eyes set; the holographic hypercar across it, a HELL plate, red sparks.
  hell: {
    body: ['#ff7a90', '#7a0b26', '#14020a'], eye: '#ffffff', face: 'set', glow: HELL, holo: 0.28,
    behind: () => (
      <g stroke={K} strokeWidth="1.8" strokeLinejoin="round">
        <path d="M30 34 Q22 24 25 13 Q31 22 40 27 Z" fill="#c4122f" />
        <path d="M70 34 Q78 24 75 13 Q69 22 60 27 Z" fill="#c4122f" />
        <path d="M27 18 Q29 24 34 27" fill="none" stroke="#ff8a9d" strokeWidth="1.2" />
        <path d="M73 18 Q71 24 66 27" fill="none" stroke="#ff8a9d" strokeWidth="1.2" />
      </g>
    ),
    pat: () => (
      <g>
        <ellipse cx="50" cy="96" rx="40" ry="22" fill={HELL} opacity=".45" />
        <path d="M22 74 l7 -3 4 5 6 -4 M78 72 l-6 -2 -3 5 -7 -3" fill="none" stroke="#ff4d6d" strokeWidth="1.3" strokeLinecap="round" opacity=".8" />
      </g>
    ),
    prop: () => (
      <g>
        <Car x={31} y={63} w={38} holo />
        <Plate x={50} y={83} text="HELL" tone={HELL} />
        <Spark x={86} y={26} s={1.05} fill="#ffe1e6" stroke={HELL} />
        <Spark x={14} y={40} s={0.75} fill="#fff" stroke={MAGENTA} />
        <Spark x={87} y={80} s={0.65} fill="#ffe1e6" stroke={HELL} />
      </g>
    ),
  },
};

export function PkIconStone({ id, name, size, tier }: { id: string; name: string; size: number; tier: PkTier }) {
  const look = LOOKS[tier];
  const [hi, mid, lo] = look.body;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <radialGradient id={`pki${id}`} cx="35%" cy="30%" r="78%"><stop offset="0%" stopColor={hi} /><stop offset="50%" stopColor={mid} /><stop offset="100%" stopColor={lo} /></radialGradient>
        {look.holo && (
          <linearGradient id={`pkh${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#5ef1ff" /><stop offset="35%" stopColor="#ff6bf0" /><stop offset="65%" stopColor="#fff36b" /><stop offset="100%" stopColor="#5ef1ff" />
          </linearGradient>
        )}
        <clipPath id={`pkc${id}`}><circle cx={CX} cy={CY} r={R} /></clipPath>
      </defs>
      {look.glow && <circle cx={CX} cy={CY} r={R + 9} fill={look.glow} opacity=".18" />}
      {look.behind?.()}
      <circle cx={CX} cy={CY + 3} r={R} fill="rgba(0,0,0,.26)" />
      <circle cx={CX} cy={CY} r={R} fill={`url(#pki${id})`} stroke={K} strokeWidth="2.2" />
      {look.holo && <circle cx={CX} cy={CY} r={R} fill={`url(#pkh${id})`} opacity={look.holo} />}
      {look.pat && <g clipPath={`url(#pkc${id})`}>{look.pat(id)}</g>}
      <ellipse cx="37" cy="36" rx="11" ry="5" fill="#ffffff" opacity=".55" transform="rotate(-28 37 36)" />
      {look.face === 'happy' ? (
        <g stroke={look.eye} strokeWidth="3.6" strokeLinecap="round" fill="none"><path d="M36.5 50 q4.4 -5.6 8.8 0" /><path d="M54.7 50 q4.4 -5.6 8.8 0" /></g>
      ) : look.face === 'set' ? (
        <g fill={look.eye}>
          <rect x={CX - R * 0.33} y={CY - R * 0.36} width={R * 0.2} height={R * 0.3} rx={R * 0.08} />
          <rect x={CX + R * 0.13} y={CY - R * 0.36} width={R * 0.2} height={R * 0.3} rx={R * 0.08} />
          <path d={`M${CX - R * 0.4} ${CY - R * 0.48} l${R * 0.3} ${R * 0.08} M${CX + R * 0.4} ${CY - R * 0.48} l${-R * 0.3} ${R * 0.08}`} stroke={look.eye} strokeWidth="2.4" strokeLinecap="round" />
        </g>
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
