// 3개의 문: the stones behind the doors and the ten door themes (one per stretch of rooms, rarer the deeper you go).
// Doors are three layers: the opening's light (behind), the leaf or leaves (they open), the frame (on top). Every
// moving part moves by transform/opacity only (src/app/globals.css, .td-*), so a phone keeps 60 fps.
import { useId, type ReactNode } from 'react';

// ─── stones ──────────────────────────────────────────────────────────────────────────────────────────────────────

/** 퍼띵 바둑알: the site's glossy stone with its two rounded eyes, pearl white with a gold glint. */
export function PutStone({ size = 56, className = '' }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={`block overflow-visible ${className}`} aria-hidden>
      <defs>
        <radialGradient id={`tp-${id}`} cx="35%" cy="28%" r="78%"><stop offset="0" stopColor="#ffffff" /><stop offset=".55" stopColor="#e8ebf1" /><stop offset="1" stopColor="#9aa3b4" /></radialGradient>
      </defs>
      <ellipse cx="50" cy="93" rx="30" ry="5" fill="#000" opacity=".28" />
      <circle cx="50" cy="52" r="40" fill={`url(#tp-${id})`} stroke="#6b7385" strokeWidth="2" />
      <ellipse cx="36" cy="31" rx="12" ry="6" fill="#fff" opacity=".9" transform="rotate(-28 36 31)" />
      <rect x="35" y="39" width="8.5" height="16" rx="4.25" fill="#1c2130" />
      <rect x="56.5" y="39" width="8.5" height="16" rx="4.25" fill="#1c2130" />
      <circle cx="40.5" cy="43" r="1.6" fill="#fff" /><circle cx="62" cy="43" r="1.6" fill="#fff" />
      <path d="M43 66 q7 6 14 0" fill="none" stroke="#1c2130" strokeWidth="3" strokeLinecap="round" />
      <path d="M84 14 l2.4 6 6 2.4 -6 2.4 -2.4 6 -2.4 -6 -6 -2.4 6 -2.4z" fill="#ffe27a" />
    </svg>
  );
}

/** 헬 바둑알: the hell-mode stone (horns, slanted burning eyes, crimson body), as on the 헬모드 icons. */
export function HellStoneArt({ size = 56, className = '' }: { size?: number; className?: string }) {
  const id = useId().replace(/:/g, '');
  const cy = 58, r = 37;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={`block overflow-visible ${className}`} aria-hidden>
      <defs>
        <radialGradient id={`th-${id}`} cx="38%" cy="30%" r="80%"><stop offset="0" stopColor="#6a1424" /><stop offset=".55" stopColor="#1c0409" /><stop offset="1" stopColor="#050102" /></radialGradient>
        <linearGradient id={`thh-${id}`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ff2448" /><stop offset="1" stopColor="#fff1c2" /></linearGradient>
        <filter id={`thg-${id}`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2" /></filter>
      </defs>
      <ellipse cx="50" cy="97" rx="30" ry="4.5" fill="#000" opacity=".35" />
      <circle cx="50" cy={cy} r={r + 7} fill="none" stroke="#ff2448" strokeOpacity=".55" strokeWidth="4" strokeDasharray="7 4" />
      <path d="M33 32 C24 28 17 18 19 4 C25 14 33 18 44 23 Z" fill={`url(#thh-${id})`} stroke="#3a0610" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M67 32 C76 28 83 18 81 4 C75 14 67 18 56 23 Z" fill={`url(#thh-${id})`} stroke="#3a0610" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="50" cy={cy} r={r} fill={`url(#th-${id})`} stroke="#ff2448" strokeWidth="2.4" />
      <g filter={`url(#thg-${id})`}><path d={`M34 ${cy - 12} L46 ${cy - 7} L46 ${cy + 3} L34 ${cy} Z`} fill="#ff3355" /><path d={`M66 ${cy - 12} L54 ${cy - 7} L54 ${cy + 3} L66 ${cy} Z`} fill="#ff3355" /></g>
      <path d={`M35 ${cy - 10} L45 ${cy - 6} L45 ${cy + 1} L35 ${cy - 1.5} Z`} fill="#fff4f6" />
      <path d={`M65 ${cy - 10} L55 ${cy - 6} L55 ${cy + 1} L65 ${cy - 1.5} Z`} fill="#fff4f6" />
      <path d={`M40 ${cy + 16} l4 -4 4 4 4 -4 4 4 4 -4`} fill="none" stroke="#ff6b80" strokeWidth="2.4" strokeLinejoin="round" />
    </svg>
  );
}

// ─── door themes ─────────────────────────────────────────────────────────────────────────────────────────────────

/** How a theme's door opens. swing: one leaf on its hinge · double: two leaves · split: two halves slide apart ·
 *  splitv: top and bottom halves · lift: the slab rises · shatter: the leaf bursts into light · iris: it spirals shut. */
export type OpenKind = 'swing' | 'double' | 'split' | 'splitv' | 'lift' | 'shatter' | 'iris';
type Side = 'f' | 'l' | 'r' | 't' | 'b';
export type DoorTheme = {
  id: string;
  /** First room count (rooms passed) this theme shows at. */
  from: number;
  name: { ko: string; en: string };
  tier: 'COMMON' | 'UNCOMMON' | 'RARE' | 'EPIC' | 'LEGENDARY' | 'MYTHIC';
  open: OpenKind;
  /** Arched opening (top corners rounded off). */
  arch: boolean;
  /** Light inside the opening and the room's key colour. */
  light: string;
  /** The room around the doors: wall and floor. */
  wall: string;
  floor: string;
  /** The frame, in a 100×160 box (the opening is x 14–86, y 16–156). */
  frame: (v: number) => ReactNode;
  /** A leaf, in its own box: full 72×140, halves 36×140 (l, r) or 72×70 (t, b). */
  leaf: (side: Side, v: number) => ReactNode;
};

const rivets = (xs: number[], y: number, r = 1.4, fill = '#1b1b1f') => xs.map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill={fill} />);
const spark = (x: number, y: number, s: number, fill: string) => <path d={`M${x} ${y - s}l${s * .3} ${s * .7} ${s * .7} ${s * .3} -${s * .7} ${s * .3} -${s * .3} ${s * .7} -${s * .3} -${s * .7} -${s * .7} -${s * .3} ${s * .7} -${s * .3}z`} fill={fill} />;

const WOOD = ['#8a5a33', '#7a4a2a', '#94643a'];
/** The door opening, cut out of a filled frame with fillRule="evenodd" (the frame is drawn over the leaves). */
const HOLE = 'M14 16 V160 H86 V16 Z';
const PAL = ['#ffd25e', '#7cf2ff', '#ff8be0'];

export const THEMES: readonly DoorTheme[] = [
  {
    id: 'wood', from: 0, name: { ko: '나무 대문', en: 'Wooden Gate' }, tier: 'COMMON', open: 'swing', arch: true, light: '#ffcf7a',
    wall: 'linear-gradient(180deg, #2a1a10 0%, #3d2617 55%, #24160d 100%)', floor: 'linear-gradient(180deg, #4a2e1a, #1c120a)',
    frame: () => <>
      <path d="M4 160 V40 Q4 4 50 4 Q96 4 96 40 V160 H86 V44 Q86 16 50 16 Q14 16 14 44 V160 Z" fill="#4a3020" stroke="#22150c" strokeWidth="1.5" />
      <path d="M9 160 V42 Q9 9 50 9 Q91 9 91 42 V160" fill="none" stroke="#6b4a30" strokeWidth="1.2" />
      {[30, 70, 110, 145].map((y) => <rect key={y} x="5" y={y} width="8" height="3" rx="1" fill="#2a1a10" opacity=".6" />)}
    </>,
    leaf: (_s, v) => <>
      <rect width="72" height="140" fill={WOOD[v]} />
      {[12, 24, 36, 48, 60].map((x) => <path key={x} d={`M${x} 0 V140`} stroke="#3a2212" strokeWidth="1.4" opacity=".7" />)}
      {[18, 52, 96, 128].map((y, i) => <path key={y} d={`M${(i * 13) % 60} ${y} q6 -2 12 0`} stroke="#5a3a20" strokeWidth=".8" fill="none" />)}
      <rect y="24" width="72" height="7" fill="#2b2b30" /><rect y="106" width="72" height="7" fill="#2b2b30" />
      {rivets([6, 22, 38, 54, 66], 27.5, 1.4, '#8d8d96')}{rivets([6, 22, 38, 54, 66], 109.5, 1.4, '#8d8d96')}
      <circle cx="58" cy="72" r="7" fill="none" stroke="#d9a640" strokeWidth="2.6" /><circle cx="58" cy="65" r="2.4" fill="#d9a640" />
    </>,
  },
  {
    id: 'cave', from: 3, name: { ko: '동굴 석문', en: 'Cave Stone' }, tier: 'COMMON', open: 'lift', arch: true, light: '#7ff0d0',
    wall: 'radial-gradient(ellipse 80% 60% at 50% 30%, #3a3833 0%, #1d1c19 70%, #100f0d 100%)', floor: 'linear-gradient(180deg, #2b2925, #0d0c0a)',
    frame: () => <>
      <path d="M0 160 L2 70 L8 30 L22 10 L40 2 L62 3 L80 12 L94 34 L99 80 L100 160 H86 V46 Q86 16 50 16 Q14 16 14 46 V160 Z" fill="#5b5248" stroke="#2a2520" strokeWidth="1.5" />
      <path d="M10 40 l6 4 M88 60 l-5 6 M30 8 l4 5 M70 7 l-3 6 M94 110 l-6 3 M6 120 l6 -2" stroke="#2a2520" strokeWidth="1.4" />
      <circle cx="12" cy="90" r="2" fill="#7ff0d0" opacity=".7" /><circle cx="90" cy="40" r="1.6" fill="#7ff0d0" opacity=".6" />
    </>,
    leaf: (_s, v) => <>
      <rect width="72" height="140" fill="#8d8577" />
      <path d="M0 40 L20 46 L36 38 L72 48 M0 96 L28 90 L46 100 L72 92" stroke="#5f584d" strokeWidth="1.6" fill="none" />
      <path d="M14 10 l6 18 -4 10 M58 112 l-8 14 3 10" stroke="#5f584d" strokeWidth="1.2" fill="none" />
      <circle cx="36" cy="70" r="15" fill="none" stroke="#7ff0d0" strokeWidth="2" opacity=".75" />
      <path d={['M36 58 V82 M26 64 L46 76 M46 64 L26 76', 'M28 62 L44 78 M36 56 V84 M24 70 H48', 'M36 57 L47 77 H25 Z'][v]} stroke="#7ff0d0" strokeWidth="2" fill="none" opacity=".8" />
    </>,
  },
  {
    id: 'vault', from: 6, name: { ko: '은행 금고', en: 'Bank Vault' }, tier: 'UNCOMMON', open: 'swing', arch: false, light: '#ffe8a0',
    wall: 'linear-gradient(180deg, #1c2128 0%, #2b323c 60%, #151a20 100%)', floor: 'repeating-linear-gradient(90deg, #232a33 0 22px, #1c222a 22px 44px)',
    frame: (v) => <>
      <defs><linearGradient id="td-steelf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#3f4751" /><stop offset=".5" stopColor="#8b95a2" /><stop offset="1" stopColor="#3f4751" /></linearGradient></defs>
      <path fillRule="evenodd" d={`M0 0 H100 V160 H0 Z ${HOLE}`} fill="url(#td-steelf)" stroke="#20252c" strokeWidth="1.5" />
      <path fillRule="evenodd" d="M8 9 H92 V160 H86 V16 H14 V160 H8 Z" fill="#59626e" />
      {[24, 52, 80, 108, 136].map((y) => <g key={y}><circle cx="5" cy={y} r="2.4" fill="#d5dbe3" stroke="#2a3038" strokeWidth=".8" /><circle cx="95" cy={y} r="2.4" fill="#d5dbe3" stroke="#2a3038" strokeWidth=".8" /></g>)}
      {/* hinge drums on the left, the bolt keeper on the right */}
      <rect x="9" y="30" width="6" height="22" rx="2" fill="#2f353d" /><rect x="9" y="108" width="6" height="22" rx="2" fill="#2f353d" />
      {[44, 70, 96].map((y) => <rect key={y} x="85" y={y} width="7" height="6" rx="1" fill="#1f242a" />)}
      <rect x="32" y="2" width="36" height="9" rx="2" fill="#1f242a" stroke="#c9a640" strokeWidth=".8" />
      <text x="50" y="9" textAnchor="middle" fontSize="6" fontWeight="900" fill="#e8c35a" letterSpacing="1">{['VAULT', 'SAFE', 'GOLD'][v]}</text>
    </>,
    leaf: (_s, v) => <>
      <defs>
        <linearGradient id="td-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e3e8ee" /><stop offset=".45" stopColor="#a3adb9" /><stop offset="1" stopColor="#5f6874" /></linearGradient>
        <radialGradient id="td-dial" cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#f3f5f8" /><stop offset="1" stopColor="#7d8692" /></radialGradient>
      </defs>
      <rect width="72" height="140" rx="3" fill="url(#td-steel)" stroke="#3e454e" strokeWidth="1.5" />
      <rect x="4" y="4" width="64" height="132" rx="3" fill="none" stroke="#6d7682" strokeWidth="1.2" />
      <rect x="8" y="8" width="56" height="124" rx="2" fill="none" stroke="#c2c9d2" strokeWidth=".6" opacity=".8" />
      {/* the locking bolts on the open edge */}
      {[34, 70, 106].map((y) => <rect key={y} x="64" y={y - 3} width="8" height="6" rx="1.5" fill="#c9d0d9" stroke="#3e454e" strokeWidth=".8" />)}
      {/* combination dial */}
      <circle cx="36" cy="36" r="13" fill="#2f353d" />
      <circle cx="36" cy="36" r="11" fill="url(#td-dial)" stroke="#3e454e" strokeWidth="1" />
      {Array.from({ length: 20 }, (_, i) => <path key={i} d="M36 26 V28.6" stroke="#2f353d" strokeWidth={i % 5 ? .6 : 1.2} transform={`rotate(${i * 18 + v * 40} 36 36)`} />)}
      <circle cx="36" cy="36" r="3.2" fill="#2f353d" /><path d="M36 22 l-2 -3 h4 z" fill="#d23b3b" />
      {/* the spoked wheel */}
      <g className="td-wheel" style={{ transformOrigin: '36px 86px' }}>
        <circle cx="36" cy="86" r="19" fill="none" stroke="#2f353d" strokeWidth="4" />
        <circle cx="36" cy="86" r="19" fill="none" stroke="#c2c9d2" strokeWidth="1" opacity=".6" />
        {[0, 60, 120].map((a) => <path key={a} d="M36 63 V109" stroke="#2f353d" strokeWidth="3.6" strokeLinecap="round" transform={`rotate(${a} 36 86)`} />)}
        {[0, 60, 120, 180, 240, 300].map((a) => <circle key={a} cx="36" cy="64" r="3" fill="#e8c35a" stroke="#6a4c10" strokeWidth=".8" transform={`rotate(${a} 36 86)`} />)}
        <circle cx="36" cy="86" r="6" fill="#e8c35a" stroke="#7a5a12" strokeWidth="1.2" />
      </g>
      <rect x="22" y="118" width="28" height="8" rx="1.5" fill="#2f353d" /><text x="36" y="124.5" textAnchor="middle" fontSize="5.4" fontWeight="900" fill="#e8c35a">{['NO.001', 'NO.007', 'NO.777'][v]}</text>
    </>,
  },
  {
    id: 'neon', from: 9, name: { ko: '네온 골목', en: 'Neon Alley' }, tier: 'UNCOMMON', open: 'split', arch: false, light: '#ff4fd8',
    wall: 'linear-gradient(180deg, #0b0614 0%, #170b2a 60%, #07030d 100%)', floor: 'linear-gradient(180deg, #1a0d2e, #05020a)',
    frame: (v) => {
      const glow = ['#ff3ea5', '#36e6ff', '#b6ff3a'][v], tube = ['#ffb3dd', '#c4f8ff', '#ecffbf'][v], sign = ['#ffd23e', '#ff3ea5', '#36e6ff'][v];
      return <>
        {/* brick wall around the opening */}
        <path fillRule="evenodd" d={`M0 0 H100 V160 H0 Z ${HOLE}`} fill="#1b1028" />
        {[24, 40, 56, 72, 88, 104, 120, 136, 152].map((y, i) => <g key={y} stroke="#2c1a40" strokeWidth=".9"><path d={`M0 ${y} H14 M86 ${y} H100`} /><path d={`M${i % 2 ? 7 : 3} ${y - 16} V${y} M${i % 2 ? 93 : 97} ${y - 16} V${y}`} /></g>)}
        {/* the door's neon outline: a wide blurred glow under a bright tube */}
        <rect x="11" y="13" width="78" height="147" fill="none" stroke={glow} strokeWidth="7" opacity=".55" filter="url(#td-blur)" />
        <rect x="11" y="13" width="78" height="147" fill="none" stroke={tube} strokeWidth="2.2" />
        {/* the sign over the door */}
        <rect x="22" y="0" width="56" height="11" rx="3" fill="#0a0612" stroke={sign} strokeWidth="1.2" />
        <text x="50" y="8.6" textAnchor="middle" fontSize="7.4" fontWeight="900" fill={sign} letterSpacing="1.6" filter="url(#td-blur)" opacity=".9">{['OPEN', 'EXIT', 'LUCK'][v]}</text>
        <text x="50" y="8.6" textAnchor="middle" fontSize="7.4" fontWeight="900" fill="#fff" letterSpacing="1.6">{['OPEN', 'EXIT', 'LUCK'][v]}</text>
        {/* side tubes and a small arrow */}
        <path d="M5 30 V130" stroke={glow} strokeWidth="5" opacity=".5" filter="url(#td-blur)" /><path d="M5 30 V130" stroke={tube} strokeWidth="1.6" />
        <path d="M95 30 V130" stroke={sign} strokeWidth="5" opacity=".5" filter="url(#td-blur)" /><path d="M95 30 V130" stroke="#fff" strokeWidth="1.6" opacity=".85" />
        <path d="M92 146 l4 4 -4 4" fill="none" stroke={sign} strokeWidth="1.6" />
      </>;
    },
    leaf: (s, v) => {
      const c = ['#36e6ff', '#ff3ea5', '#ffd23e'][v];
      const edge = s === 'l' ? 33 : 0;
      return <>
        <defs><linearGradient id={`td-glass${s}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2a1648" /><stop offset=".55" stopColor="#140a24" /><stop offset="1" stopColor="#0a0514" /></linearGradient></defs>
        <rect width="36" height="140" fill={`url(#td-glass${s})`} />
        {/* glass panel with a streak of reflected neon */}
        <rect x="5" y="8" width="26" height="84" rx="2" fill="#1d1036" stroke={c} strokeWidth=".8" opacity=".9" />
        <path d={s === 'l' ? 'M8 80 L28 14' : 'M8 14 L28 80'} stroke="#fff" strokeWidth="2.4" opacity=".14" />
        <path d={s === 'l' ? 'M14 84 L30 30' : 'M6 30 L22 84'} stroke={c} strokeWidth="1" opacity=".55" />
        {[0, 1, 2].map((i) => <rect key={i} x="5" y={102 + i * 10} width="26" height="5" rx="1.5" fill="#2a1848" />)}
        {/* push bar */}
        <rect x={s === 'l' ? 20 : 4} y="94" width="12" height="3.4" rx="1.7" fill={c} />
        <rect x={edge} width="3" height="140" fill={c} opacity=".95" />
      </>;
    },
  },
  {
    id: 'scifi', from: 12, name: { ko: '우주정거장 자동문', en: 'Station Airlock' }, tier: 'RARE', open: 'splitv', arch: false, light: '#2ee6d6',
    wall: 'linear-gradient(180deg, #16212b 0%, #23323f 50%, #0e161d 100%)', floor: 'repeating-linear-gradient(90deg, #1d2a35 0 18px, #172129 18px 36px)',
    frame: (v) => <>
      <defs><linearGradient id="td-hull" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#aab8c3" /><stop offset=".5" stopColor="#eef3f6" /><stop offset="1" stopColor="#aab8c3" /></linearGradient></defs>
      <path fillRule="evenodd" d={`M0 4 Q0 0 4 0 H96 Q100 0 100 4 V160 H0 Z ${HOLE}`} fill="url(#td-hull)" stroke="#5f707d" strokeWidth="1.5" />
      <path fillRule="evenodd" d="M8 9 H92 V160 H86 V16 H14 V160 H8 Z" fill="#4a5965" />
      {/* light strips and panel seams */}
      <rect x="2.5" y="26" width="3" height="110" rx="1.5" fill="#2ee6d6" /><rect x="94.5" y="26" width="3" height="110" rx="1.5" fill="#2ee6d6" />
      <rect x="1" y="26" width="6" height="110" rx="3" fill="#2ee6d6" opacity=".35" filter="url(#td-blur)" /><rect x="93" y="26" width="6" height="110" rx="3" fill="#2ee6d6" opacity=".35" filter="url(#td-blur)" />
      {[60, 100].map((y) => <path key={y} d={`M0 ${y} H8 M92 ${y} H100`} stroke="#5f707d" strokeWidth="1" />)}
      {/* hazard stripes over the door and a hologram plate */}
      <g clipPath="url(#td-hz)"><defs><clipPath id="td-hz"><rect x="14" y="10" width="72" height="5" /></clipPath></defs>
        {Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${10 + i * 7} 15 l5 -5 h3.5 l-5 5 z`} fill="#ffcf3a" />)}<rect x="14" y="10" width="72" height="5" fill="none" stroke="#1f2a33" strokeWidth=".6" /></g>
      <rect x="34" y="1.5" width="32" height="7" rx="2" fill="#0d2a30" stroke="#2ee6d6" strokeWidth=".8" />
      <text x="50" y="7" textAnchor="middle" fontSize="5.2" fontWeight="900" fill="#9ffaf0" letterSpacing=".8">{['DOCK A-01', 'DOCK B-07', 'DOCK C-13'][v]}</text>
      <circle cx="11" cy="148" r="2" fill={['#3aff8a', '#ffcf3a', '#3aff8a'][v]} /><circle cx="89" cy="148" r="2" fill="#2ee6d6" />
    </>,
    leaf: (s, v) => <>
      <defs><linearGradient id={`td-pan${s}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={s === 't' ? '#e9eff3' : '#cfd9e0'} /><stop offset="1" stopColor={s === 't' ? '#c7d3db' : '#aebdc8'} /></linearGradient></defs>
      <rect width="72" height="70" fill={`url(#td-pan${s})`} />
      <rect x="4" y={s === 't' ? 4 : 6} width="64" height="60" rx="3" fill="none" stroke="#93a4b0" strokeWidth="1" />
      {s === 't'
        ? <>
            {/* round window onto the stars */}
            <circle cx="36" cy="28" r="15" fill="#5f707d" />
            <circle cx="36" cy="28" r="12.5" fill="#0a1424" stroke="#2ee6d6" strokeWidth="1" />
            {[[30, 22], [41, 25], [34, 34], [44, 33], [28, 30]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r=".9" fill="#fff" />)}
            <circle cx={[40, 31, 38][v]} cy={[31, 26, 23][v]} r="3.2" fill={['#ffb36b', '#7cc8ff', '#c48cff'][v]} />
            <path d="M28 20 a12 12 0 0 1 10 -4" stroke="#fff" strokeWidth="1.4" fill="none" opacity=".5" />
            <path d="M14 56 L36 64 L58 56" stroke="#2ee6d6" strokeWidth="3" fill="none" />
          </>
        : <>
            <path d="M14 14 L36 6 L58 14" stroke="#2ee6d6" strokeWidth="3" fill="none" />
            {[26, 34, 42].map((y) => <rect key={y} x="14" y={y} width="44" height="3" rx="1.5" fill="#93a4b0" />)}
            <rect x="26" y="50" width="20" height="10" rx="2" fill="#0d2a30" stroke="#2ee6d6" strokeWidth=".8" />
            {[0, 1, 2].map((i) => <circle key={i} cx={30 + i * 6} cy="55" r="1.4" fill={i === v ? '#3aff8a' : '#2ee6d6'} opacity={i === v ? 1 : .45} />)}
          </>}
      <rect y={s === 't' ? 66 : 0} width="72" height="4" fill="#2ee6d6" />
    </>,
  },
  {
    id: 'temple', from: 15, name: { ko: '태양 신전', en: 'Sun Temple' }, tier: 'RARE', open: 'double', arch: false, light: '#ffd75a',
    wall: 'linear-gradient(180deg, #5a3a12 0%, #8a5c22 55%, #3a240a 100%)', floor: 'linear-gradient(180deg, #a77a3a, #4a3010)',
    frame: () => <>
      <path d="M0 18 L50 0 L100 18 Z" fill="#e6cf95" stroke="#8a6a2a" strokeWidth="1.5" />
      <rect x="0" y="16" width="100" height="6" fill="#d9bd78" />
      {[2, 86].map((x) => <g key={x}><rect x={x} y="22" width="12" height="138" fill="#e6cf95" stroke="#8a6a2a" strokeWidth="1" />{[5, 8.5].map((d) => <path key={d} d={`M${x + d - 1} 26 V156`} stroke="#b89a5a" strokeWidth="1" />)}<rect x={x - 1} y="22" width="14" height="5" fill="#d9bd78" /></g>)}
      {spark(50, 10, 4, '#ffd75a')}
    </>,
    leaf: (s) => {
      const x = s === 'l' ? 36 : 0;
      return <>
        <defs><linearGradient id="td-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe9a0" /><stop offset=".5" stopColor="#d4a73a" /><stop offset="1" stopColor="#8a6414" /></linearGradient></defs>
        <rect width="36" height="140" fill="url(#td-gold)" stroke="#7a5410" strokeWidth="1" />
        <rect x="5" y="8" width="26" height="54" fill="none" stroke="#8a6414" strokeWidth="1.4" /><rect x="5" y="78" width="26" height="54" fill="none" stroke="#8a6414" strokeWidth="1.4" />
        <circle cx={x} cy="70" r="14" fill="#ffe27a" stroke="#8a6414" strokeWidth="1.5" />
        {Array.from({ length: 6 }, (_, i) => { const a = (s === 'l' ? 90 : -90) + (i - 2.5) * 30; const rad = (a * Math.PI) / 180; return <path key={i} d={`M${x + Math.cos(rad) * 16} ${70 + Math.sin(rad) * 16} L${x + Math.cos(rad) * 24} ${70 + Math.sin(rad) * 24}`} stroke="#ffe27a" strokeWidth="2.4" strokeLinecap="round" />; })}
      </>;
    },
  },
  {
    id: 'ice', from: 19, name: { ko: '얼음 성', en: 'Ice Castle' }, tier: 'EPIC', open: 'shatter', arch: true, light: '#bff3ff',
    wall: 'linear-gradient(180deg, #0a2340 0%, #164a78 55%, #071a30 100%)', floor: 'linear-gradient(180deg, #5fa6d6, #123a5e)',
    frame: () => <>
      <path d="M2 160 V46 L8 26 L4 14 L16 18 L22 4 L32 12 L42 0 L50 10 L58 0 L68 12 L78 4 L84 18 L96 14 L92 26 L98 46 V160 H86 V44 Q86 16 50 16 Q14 16 14 44 V160 Z" fill="#cfefff" stroke="#6fb6e0" strokeWidth="1.5" />
      <path d="M8 60 L14 70 M92 60 L86 72 M6 110 L14 116 M94 112 L86 118" stroke="#6fb6e0" strokeWidth="1.4" />
    </>,
    leaf: (_s, v) => <>
      <defs><linearGradient id="td-ice" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e8fbff" /><stop offset=".5" stopColor="#8fd3ff" /><stop offset="1" stopColor="#3f8fd0" /></linearGradient></defs>
      <rect width="72" height="140" fill="url(#td-ice)" />
      <path d="M0 30 L72 70 M0 90 L72 40 M20 0 L50 140" stroke="#ffffff" strokeWidth="1" opacity=".45" />
      <g stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" transform={`rotate(${v * 15} 36 70)`}>
        {[0, 60, 120].map((a) => <path key={a} d="M36 54 V86 M30 58 L36 62 L42 58 M30 82 L36 78 L42 82" fill="none" transform={`rotate(${a} 36 70)`} />)}
      </g>
    </>,
  },
  {
    id: 'palace', from: 23, name: { ko: '붉은 궁전', en: 'Crimson Palace' }, tier: 'EPIC', open: 'double', arch: true, light: '#ffb86b',
    wall: 'linear-gradient(180deg, #2a0710 0%, #4a0d1c 55%, #1a0408 100%)', floor: 'repeating-linear-gradient(45deg, #3a0a14 0 14px, #2a060e 14px 28px)',
    frame: () => <>
      <path d="M2 160 V40 Q2 2 50 2 Q98 2 98 40 V160 H86 V44 Q86 16 50 16 Q14 16 14 44 V160 Z" fill="#c9962e" stroke="#6a4a0e" strokeWidth="1.5" />
      <path d="M8 160 V42 Q8 8 50 8 Q92 8 92 42 V160" fill="none" stroke="#ffe08a" strokeWidth="1.2" />
      <path d="M44 6 L47 0 L50 4 L53 0 L56 6 Z" fill="#ffe08a" stroke="#6a4a0e" strokeWidth=".8" />
    </>,
    leaf: (s) => <>
      <rect width="36" height="140" fill="#8e1530" />
      {Array.from({ length: 6 }, (_, r) => Array.from({ length: 2 }, (_, c) => <path key={`${r}${c}`} d={`M${9 + c * 18} ${14 + r * 22} l5 6 -5 6 -5 -6z`} fill="#d9a640" opacity=".8" />))}
      <rect x="2" y="2" width="32" height="136" fill="none" stroke="#d9a640" strokeWidth="1.4" />
      <circle cx={s === 'l' ? 28 : 8} cy="74" r="5.5" fill="none" stroke="#ffd36b" strokeWidth="2.2" /><circle cx={s === 'l' ? 28 : 8} cy="66" r="3.4" fill="#ffd36b" />
    </>,
  },
  {
    id: 'cosmic', from: 28, name: { ko: '우주 포털', en: 'Cosmic Portal' }, tier: 'LEGENDARY', open: 'iris', arch: true, light: '#b98cff',
    wall: 'radial-gradient(ellipse 90% 70% at 50% 35%, #2a1260 0%, #0e0628 60%, #04020c 100%)', floor: 'linear-gradient(180deg, #1c0e44, #04020c)',
    frame: () => <>
      <path d="M2 160 V44 Q2 2 50 2 Q98 2 98 44 V160 H86 V46 Q86 16 50 16 Q14 16 14 46 V160 Z" fill="#2a1a4e" stroke="#7a5cff" strokeWidth="1.5" />
      {[[10, 50], [90, 70], [20, 14], [80, 18], [8, 120], [92, 130], [50, 6]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.3" fill="#fff" />)}
      <path d="M8 160 V46 Q8 8 50 8 Q92 8 92 46 V160" fill="none" stroke="#b98cff" strokeWidth="1.6" opacity=".8" />
    </>,
    leaf: (_s, v) => <>
      <defs><radialGradient id={`td-gal${v}`} cx="50%" cy="50%" r="60%"><stop offset="0" stopColor="#fff" /><stop offset=".15" stopColor={PAL[v]} /><stop offset=".5" stopColor="#5a2ad0" /><stop offset="1" stopColor="#12063a" /></radialGradient></defs>
      <rect width="72" height="140" fill={`url(#td-gal${v})`} />
      <path d="M36 70 C36 50 60 48 60 68 C60 94 22 96 18 66 C14 34 62 26 68 60" fill="none" stroke="#ffffff" strokeWidth="1.6" opacity=".55" />
      {[[12, 20], [60, 30], [20, 110], [56, 120], [30, 40]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1" fill="#fff" />)}
    </>,
  },
  {
    id: 'legend', from: 35, name: { ko: '전설의 문', en: 'Legendary Door' }, tier: 'MYTHIC', open: 'double', arch: true, light: '#fff3b0',
    wall: 'radial-gradient(ellipse 80% 70% at 50% 35%, #2a2210 0%, #0d0b06 70%, #000 100%)', floor: 'linear-gradient(180deg, #2a2210, #000)',
    frame: () => <>
      <defs><linearGradient id="td-rainbow" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff5e7a" /><stop offset=".25" stopColor="#ffd25e" /><stop offset=".5" stopColor="#5effa8" /><stop offset=".75" stopColor="#5ec8ff" /><stop offset="1" stopColor="#c45eff" /></linearGradient></defs>
      <path d="M2 160 V40 Q2 2 50 2 Q98 2 98 40 V160 H86 V44 Q86 16 50 16 Q14 16 14 44 V160 Z" fill="#14110a" stroke="url(#td-rainbow)" strokeWidth="2.4" />
      <path d="M8 160 V42 Q8 8 50 8 Q92 8 92 42 V160" fill="none" stroke="#d9b24a" strokeWidth="1.2" />
      {[30, 60, 90, 120, 150].map((y) => <g key={y}>{spark(8, y, 2.4, '#ffe9a0')}{spark(92, y, 2.4, '#ffe9a0')}</g>)}
      <path d="M38 7 L42 -2 L46 4 L50 -4 L54 4 L58 -2 L62 7 Z" fill="#ffd25e" stroke="#7a5a12" strokeWidth=".8" />
    </>,
    leaf: (s) => {
      const x = s === 'l' ? 36 : 0;
      return <>
        <rect width="36" height="140" fill="#0d0b07" />
        <path d={s === 'l' ? 'M36 10 Q8 20 8 70 Q8 120 36 130' : 'M0 10 Q28 20 28 70 Q28 120 0 130'} fill="none" stroke="#d9b24a" strokeWidth="1.4" />
        <path d={s === 'l' ? 'M36 24 Q16 34 16 70 Q16 106 36 116' : 'M0 24 Q20 34 20 70 Q20 106 0 116'} fill="none" stroke="#d9b24a" strokeWidth=".8" opacity=".7" />
        <circle cx={x} cy="70" r="13" fill="#111" stroke="url(#td-rainbow)" strokeWidth="2" />
        <rect x={x - 5} y="64" width="3.4" height="7" rx="1.7" fill="#fff" /><rect x={x + 1.6} y="64" width="3.4" height="7" rx="1.7" fill="#fff" />
        {spark(s === 'l' ? 12 : 24, 30, 3, '#ffe9a0')}{spark(s === 'l' ? 14 : 22, 112, 2.4, '#ffe9a0')}
      </>;
    },
  },
];

/** The theme of the room the player stands in after `rooms` rooms passed. */
export const themeFor = (rooms: number): DoorTheme => [...THEMES].reverse().find((t) => rooms >= t.from) ?? THEMES[0];
export const themeIndex = (rooms: number) => THEMES.indexOf(themeFor(rooms));

export const TIER_COLOR: Record<DoorTheme['tier'], string> = {
  COMMON: '#c9c3b6', UNCOMMON: '#7be08a', RARE: '#5ec8ff', EPIC: '#c88cff', LEGENDARY: '#ffb547', MYTHIC: '#ff5e9a',
};

const leafSides = (k: OpenKind): Side[] => (k === 'double' || k === 'split' ? ['l', 'r'] : k === 'splitv' ? ['t', 'b'] : ['f']);
const leafBox = (s: Side) => (s === 'l' || s === 'r' ? '0 0 36 140' : s === 't' || s === 'b' ? '0 0 72 70' : '0 0 72 140');

/**
 * One door: the light behind it (with `inside`, what stands there), its leaves and its frame. `state` drives the
 * CSS: idle → pick (it trembles, light leaks from the seams) → open (the leaves open the theme's way).
 */
export function Door({ theme, v, state, inside, dim = false, reveal = false, delay = 0 }: {
  theme: DoorTheme; v: number; state: 'idle' | 'pick' | 'open'; inside?: ReactNode; dim?: boolean;
  /** The stone inside pops out. */
  reveal?: boolean;
  /** Wait this many ms before opening / revealing (the other doors after a 헬 pick). */
  delay?: number;
}) {
  return (
    <div className={`td-door td-open-${theme.open}`} data-state={state} data-dim={dim || undefined} data-reveal={reveal || undefined}
      style={{ '--td-light': theme.light, '--td-d': `${delay}ms` } as React.CSSProperties}>
      <div className={`td-hole ${theme.arch ? 'td-arch' : ''}`}>
        <div className="td-glow" />
        <div className="td-inside">{inside}</div>
        {leafSides(theme.open).map((s) => (
          <svg key={s} className={`td-leaf td-leaf-${s}`} viewBox={leafBox(s)} preserveAspectRatio="none" aria-hidden>{theme.leaf(s, v)}</svg>
        ))}
        <div className="td-seam" />
      </div>
      <svg className="td-frame" viewBox="0 0 100 160" preserveAspectRatio="none" aria-hidden>
        <defs><filter id="td-blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2" /></filter></defs>
        {theme.frame(v)}
      </svg>
    </div>
  );
}

const DUST = [[8, 70, 0], [22, 82, 1.4], [37, 64, 3.1], [52, 88, 0.6], [64, 72, 2.2], [78, 80, 4], [90, 66, 1.1], [45, 76, 4.8]];

/** The room around the doors: wall, perspective floor, drifting dust in the theme's light, vignette. */
export function TdRoom({ theme }: { theme: DoorTheme }) {
  return (
    <div className="pointer-events-none absolute inset-0" style={{ '--td-light': theme.light } as React.CSSProperties} aria-hidden>
      <div className="td-wall" style={{ background: theme.wall }} />
      <div className="absolute left-1/2 top-[8%] h-[70%] w-[120%] -translate-x-1/2" style={{ background: `radial-gradient(ellipse 50% 45% at 50% 55%, ${theme.light}33, transparent 70%)` }} />
      <div className="td-floor" style={{ background: theme.floor }} />
      {DUST.map(([x, y, d], i) => <span key={i} className="td-dust" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }} />)}
      <div className="td-vignette" />
    </div>
  );
}

