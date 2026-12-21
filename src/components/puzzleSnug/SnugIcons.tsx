/**
 * 퍼즐 스너그 profile icons (ps-*), granted on the server by snug_finish (20280101000000_puzzle_snug.sql). The site's stone
 * family, like the #1 crowns (CrownIcons) and 오늘의 주차장's pk-* set: a round glossy stone with its eyes, the game's
 * traits in its body or in front of it. This game's traits are space: little planet balls joined into pieces, rings,
 * a comet's tail, constellation lines, the 블랙홀's disc. Never a medal, ribbon or seal.
 *
 * ps-1     「첫 스너그」 a sun-gold stone, happy, a three-ball piece (moon, Mars, ice world) snug against it
 * ps-10    「스너그 맵 10곳」 a violet stone wearing Saturn's ring, a tag 10
 * ps-50    「스너그 맵 50곳」 a teal aurora stone with a constellation in its body, a comet passing, tag 50
 * ps-100   「스너그 맵 100곳」 a pearl stone with a galaxy swirl, gold ring and three orbiting planet balls, tag 100
 * ps-hole  「블랙홀」 an obsidian stone with a glowing accretion disc around it, a holographic sheen, eyes set
 * ps-flash 「1분 스너그」 an electric-blue stone streaking like a comet, eyes set, a bolt star
 * Drawn in the 100×100 box shared by every stone icon (body centre 57, radius 34: PieceStone's ICON_BODY).
 * The #1 crown (c-puzzle_snug) is a CrownIcons look.
 */
import type { ReactNode } from 'react';

export type PsTier = '1' | '10' | '50' | '100' | 'hole' | 'flash';
export const PS_TIERS: PsTier[] = ['1', '10', '50', '100', 'hole', 'flash'];
export const isPsTier = (s: string): s is PsTier => (PS_TIERS as string[]).includes(s);
/** The Icons message key of a tier's name. */
export const psNameKey = (tier: PsTier) => `ps_${tier}`;

const CX = 50, CY = 57, R = 34;
const K = '#120f1c';
const W = '#ffffff';
const VIOLET = '#b49bff', GOLD = '#ffd23e', PINK = '#ff7fd0', TEAL = '#3fe0c8', ICE = '#7fd8ff';

/** A small glossy planet ball (the pieces' balls), radius r. */
function Orb({ x, y, r, c }: { x: number; y: number; r: number; c: [string, string, string] }) {
  return (
    <g>
      <circle cx={x} cy={y + r * 0.12} r={r} fill="rgba(0,0,0,.3)" />
      <circle cx={x} cy={y} r={r} fill={c[1]} stroke={K} strokeWidth="1.2" />
      <circle cx={x + r * 0.18} cy={y + r * 0.2} r={r * 0.78} fill={c[2]} opacity=".5" />
      <circle cx={x - r * 0.1} cy={y - r * 0.1} r={r * 0.62} fill={c[1]} />
      <ellipse cx={x - r * 0.35} cy={y - r * 0.4} rx={r * 0.38} ry={r * 0.2} fill={c[0]} opacity=".9" transform={`rotate(-30 ${x - r * 0.35} ${y - r * 0.4})`} />
    </g>
  );
}

/** A count tag in front of the stone: a rounded capsule with a star. */
function Tag({ x, y, text, tone = VIOLET }: { x: number; y: number; text: string; tone?: string }) {
  const w = 16 + text.length * 7.2;
  return (
    <g>
      <rect x={x - w / 2} y={y} width={w} height="14" rx="7" fill="#0d0b2a" stroke={K} strokeWidth="1.4" />
      <rect x={x - w / 2 + 1.6} y={y + 1.6} width={w - 3.2} height="10.8" rx="5.4" fill="none" stroke={tone} strokeWidth="1.1" />
      <path d={`M${x - w / 2 + 7} ${y + 3.6} l1.2 2.6 2.6 1.2 -2.6 1.2 -1.2 2.6 -1.2 -2.6 -2.6 -1.2 2.6 -1.2z`} fill={tone} />
      <text x={x + 4} y={y + 10.6} textAnchor="middle" fontSize="9.6" fontWeight="900" fill={W} fontFamily="ui-rounded, system-ui" letterSpacing=".3">{text}</text>
    </g>
  );
}

function Spark({ x, y, s = 1, fill = '#fff8d6', stroke = '#c08b14' }: { x: number; y: number; s?: number; fill?: string; stroke?: string }) {
  return <path d={`M${x} ${y - 6 * s} l${1.8 * s} ${4.2 * s} ${4.2 * s} ${1.8 * s} ${-4.2 * s} ${1.8 * s} ${-1.8 * s} ${4.2 * s} ${-1.8 * s} ${-4.2 * s} ${-4.2 * s} ${-1.8 * s} ${4.2 * s} ${-1.8 * s}z`} fill={fill} stroke={stroke} strokeWidth=".9" />;
}

const MOON: [string, string, string] = ['#ffffff', '#c4c7de', '#4f5476'];
const MARS: [string, string, string] = ['#ffc6a8', '#e0532e', '#561206'];
const ICEW: [string, string, string] = ['#f4fdff', '#8fdcf5', '#1c6597'];
const ROSE: [string, string, string] = ['#ffe2ef', '#ff7fb4', '#801548'];
const EMER: [string, string, string] = ['#d8ffeb', '#2fd08f', '#074a36'];

type Look = { body: [string, string, string]; eye: string; face?: 'open' | 'happy' | 'set'; pat?: () => ReactNode; prop?: () => ReactNode; glow?: string; holo?: number; behind?: () => ReactNode };

const LOOKS: Record<PsTier, Look> = {
  // The first snug: a sun-gold stone with a faint corona; a three-ball piece fitted snugly against its side.
  '1': {
    body: ['#fff6c8', '#ffb92e', '#8a3c00'], eye: '#3a1a00', face: 'happy', glow: GOLD,
    pat: () => <g fill="none" stroke="#fff2b0" strokeOpacity=".5" strokeWidth="1.4"><circle cx="50" cy="57" r="26" strokeDasharray="3 5" /></g>,
    prop: () => (
      <g>
        <path d="M66 74 H82 M74 74 V88" stroke={K} strokeWidth="6.5" strokeLinecap="round" />
        <path d="M66 74 H82 M74 74 V88" stroke="#d9d3ff" strokeWidth="3" strokeLinecap="round" />
        <Orb x={66} y={74} r={7.4} c={MOON} /><Orb x={81} y={74} r={7.4} c={MARS} /><Orb x={74} y={88} r={7.4} c={ICEW} />
      </g>
    ),
  },
  // Ten maps: a violet stone wearing Saturn's ring (back half behind it, front half across it); tag 10.
  '10': {
    body: ['#e6dcff', '#7a5cff', '#1d1060'], eye: '#ffffff', glow: VIOLET,
    behind: () => <ellipse cx={CX} cy={CY + 2} rx="47" ry="12" fill="none" stroke="#f0c060" strokeWidth="4" transform={`rotate(-14 ${CX} ${CY})`} opacity=".7" />,
    pat: () => <g fill="#ffffff" opacity=".5"><circle cx="30" cy="72" r="1.4" /><circle cx="66" cy="44" r="1.1" /><circle cx="72" cy="78" r="1.6" /></g>,
    prop: () => (
      <g>
        <path d={`M${CX - 47} ${CY + 2} A47 12 0 0 0 ${CX + 47} ${CY + 2}`} fill="none" stroke={K} strokeWidth="7" transform={`rotate(-14 ${CX} ${CY})`} />
        <path d={`M${CX - 47} ${CY + 2} A47 12 0 0 0 ${CX + 47} ${CY + 2}`} fill="none" stroke="#ffe08a" strokeWidth="4" transform={`rotate(-14 ${CX} ${CY})`} />
        <path d={`M${CX - 42} ${CY + 4} A42 9 0 0 0 ${CX + 42} ${CY + 4}`} fill="none" stroke="#fff6d0" strokeWidth="1" transform={`rotate(-14 ${CX} ${CY})`} opacity=".8" />
        <Tag x={50} y={82} text="10" />
      </g>
    ),
  },
  // Fifty maps: a teal stone with aurora bands and a constellation in its body; a comet passing over; tag 50.
  '50': {
    body: ['#d6fff6', '#1fb7a6', '#04373a'], eye: '#ffffff', glow: TEAL,
    pat: () => (
      <g>
        <path d="M14 78 Q34 64 50 74 T86 66" fill="none" stroke="#b7ff8a" strokeWidth="5" opacity=".25" />
        <path d="M27 66 L39 73 L52 64 L63 72 L74 62" fill="none" stroke="#e8fffb" strokeWidth="1.1" opacity=".8" />
        <g fill="#ffffff">{[[27, 66], [39, 73], [52, 64], [63, 72], [74, 62]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.9" />)}</g>
      </g>
    ),
    prop: () => (
      <g>
        <path d="M60 22 L88 8" stroke={ICE} strokeWidth="6" strokeLinecap="round" opacity=".25" />
        <path d="M64 20 L88 8" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" opacity=".8" />
        <Orb x={60} y={22} r={5.4} c={ICEW} />
        <Tag x={50} y={82} text="50" tone={TEAL} />
      </g>
    ),
  },
  // A hundred maps: a pearl stone with a pink galaxy swirl; a gold ring and three planet balls orbiting; tag 100.
  '100': {
    body: ['#ffffff', '#eae4ff', '#9a8cc8'], eye: '#2a1d48', face: 'happy', glow: GOLD,
    pat: () => (
      <g fill="none" strokeLinecap="round">
        <path d="M50 70 m-3 0 a3 3 0 1 1 6 0 a8 7 0 1 1 -15 1 a14 12 0 1 1 27 -2" stroke={PINK} strokeWidth="2.2" opacity=".75" />
        <circle cx="50" cy="70" r="2.2" fill="#fff6c8" stroke="none" />
      </g>
    ),
    behind: () => <ellipse cx={CX} cy={CY} rx="45" ry="45" fill="none" stroke={GOLD} strokeWidth="1.4" strokeDasharray="2 4" opacity=".7" />,
    prop: () => (
      <g>
        <Orb x={13} y={44} r={6} c={ROSE} /><Orb x={86} y={34} r={5.2} c={EMER} /><Orb x={84} y={82} r={6.2} c={MARS} />
        <Tag x={46} y={84} text="100" tone={GOLD} />
        <Spark x={20} y={18} s={0.8} /><Spark x={70} y={14} s={0.6} />
      </g>
    ),
  },
  // 블랙홀: an obsidian stone with a faint holographic sheen inside a glowing accretion disc; eyes set.
  hole: {
    body: ['#8a6bd8', '#2a1454', '#05010e'], eye: '#ffffff', face: 'set', glow: '#c06bff', holo: 0.22,
    behind: () => (
      <g>
        <ellipse cx={CX} cy={CY} rx="49" ry="14" fill="none" stroke="#ff9a4a" strokeWidth="6" transform={`rotate(-18 ${CX} ${CY})`} opacity=".5" />
        <ellipse cx={CX} cy={CY} rx="49" ry="14" fill="none" stroke="#ffe0a0" strokeWidth="1.6" transform={`rotate(-18 ${CX} ${CY})`} opacity=".8" />
      </g>
    ),
    pat: () => (
      <g fill="none" strokeLinecap="round">
        <path d="M50 74 m-3 0 a3 3 0 1 1 6 0 a8 7 0 1 1 -15 1 a14 12 0 1 1 27 -2" stroke="#d9b8ff" strokeWidth="1.8" opacity=".7" />
        <circle cx="50" cy="74" r="4" fill="#000" stroke="#ff7fd0" strokeWidth="1" />
      </g>
    ),
    prop: () => (
      <g>
        <path d={`M${CX - 49} ${CY} A49 14 0 0 0 ${CX + 49} ${CY}`} fill="none" stroke={K} strokeWidth="8" transform={`rotate(-18 ${CX} ${CY})`} />
        <path d={`M${CX - 49} ${CY} A49 14 0 0 0 ${CX + 49} ${CY}`} fill="none" stroke="#ff8a3d" strokeWidth="5" transform={`rotate(-18 ${CX} ${CY})`} />
        <path d={`M${CX - 46} ${CY + 1} A46 11 0 0 0 ${CX + 46} ${CY + 1}`} fill="none" stroke="#fff0b8" strokeWidth="1.4" transform={`rotate(-18 ${CX} ${CY})`} />
        <Spark x={86} y={24} s={0.9} fill="#f6e6ff" stroke="#a46bff" /><Spark x={14} y={84} s={0.7} fill="#ffe8d0" stroke="#ff8a3d" />
      </g>
    ),
  },
  // Under a minute: an electric-blue stone streaking like a comet (tail behind it), eyes set, a bolt-shaped star.
  flash: {
    body: ['#e8fcff', '#2fa8ff', '#06215e'], eye: '#ffffff', face: 'set', glow: ICE,
    behind: () => (
      <g strokeLinecap="round">
        <path d="M8 88 L34 70" stroke={ICE} strokeWidth="16" opacity=".18" />
        <path d="M4 76 L30 62 M14 96 L38 78" stroke="#ffffff" strokeWidth="2" opacity=".55" />
      </g>
    ),
    pat: () => <g stroke="#ffffff" strokeOpacity=".35" strokeWidth="1.4" strokeLinecap="round"><path d="M20 70 H40 M24 78 H44 M28 86 H46" /></g>,
    prop: () => (
      <g>
        <path d="M80 62 L70 78 H78 L72 94 L90 72 H81 L88 62 Z" fill={K} transform="translate(0 -1)" />
        <path d="M80 63 L71.5 77 H79 L74 91 L88 73 H80 L86 63 Z" fill="#fff36b" />
        <Spark x={18} y={24} s={0.8} fill="#e8fcff" stroke="#2fa8ff" />
      </g>
    ),
  },
};

export function PsIconStone({ id, name, size, tier }: { id: string; name: string; size: number; tier: PsTier }) {
  const look = LOOKS[tier];
  const [hi, mid, lo] = look.body;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <radialGradient id={`psi${id}`} cx="35%" cy="30%" r="78%"><stop offset="0%" stopColor={hi} /><stop offset="50%" stopColor={mid} /><stop offset="100%" stopColor={lo} /></radialGradient>
        {look.holo && (
          <linearGradient id={`psh${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#5ef1ff" /><stop offset="35%" stopColor="#ff6bf0" /><stop offset="65%" stopColor="#fff36b" /><stop offset="100%" stopColor="#5ef1ff" />
          </linearGradient>
        )}
        <clipPath id={`psc${id}`}><circle cx={CX} cy={CY} r={R} /></clipPath>
      </defs>
      {look.glow && <circle cx={CX} cy={CY} r={R + 9} fill={look.glow} opacity=".18" />}
      {look.behind?.()}
      <circle cx={CX} cy={CY + 3} r={R} fill="rgba(0,0,0,.26)" />
      <circle cx={CX} cy={CY} r={R} fill={`url(#psi${id})`} stroke={K} strokeWidth="2.2" />
      {look.holo && <circle cx={CX} cy={CY} r={R} fill={`url(#psh${id})`} opacity={look.holo} />}
      {look.pat && <g clipPath={`url(#psc${id})`}>{look.pat()}</g>}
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
