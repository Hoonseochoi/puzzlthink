// 오늘의 주차장: the art — a neon night lot of the future, seen from above. Drawn by hand for this game (SVG).
// Every vehicle is drawn facing right in a (len × 100) by 100 box and turned to its lane and heading. The vehicle you
// must get out is a pearl-and-rose-gold hypercar with a light sweeping over it; the others are matte paints, each its own
// tone and neon (deeper than the pearl, so the hypercar still leads). A 1-bay hover pod shows its axis with one faint
// rail at rest; the arrows come up only while it is grabbed or focused (globals.css .pk-pod-arrows).
import type { Vehicle } from '@/lib/parking';

export const PARK_ACCENT = '#ff4fd8';
export const NEON = { cyan: '#3ee8ff', magenta: '#ff4fd8', yellow: '#ffd23e', red: '#ff2d55' } as const;

/** The supporting cast: matte paints, each a tone of its own with a neon to match — cobalt, olive, plum, bronze, teal,
 *  oxblood, graphite. Deep enough that the pearl hypercar stays the brightest thing on the lot. */
const PAINTS = [
  { b: '#3b5688', l: '#8fb0e8', d: '#182540', n: '#3ee8ff' },
  { b: '#56663a', l: '#adc27e', d: '#252e18', n: '#c6ff3e' },
  { b: '#6a3f7a', l: '#bd8ccd', d: '#2b1834', n: '#ff4fd8' },
  { b: '#7a5a2c', l: '#d4ab69', d: '#33240e', n: '#ffcf3e' },
  { b: '#2c6a68', l: '#7fc7c2', d: '#122f2e', n: '#3effc1' },
  { b: '#77323e', l: '#d0848f', d: '#321318', n: '#ff8a6b' },
  { b: '#2b2e36', l: '#727887', d: '#111317', n: '#8aa9ff' },
] as const;

const code = (id: string) => id.charCodeAt(0);
const paintIndex = (id: string) => (code(id) * 5) % PAINTS.length;
/** Which way it faces: the hypercar looks at the exit; the others by their letter. +1 = right/down. */
export const headingOf = (v: Vehicle) => (v.id === 'a' ? 1 : code(v.id) % 2 ? 1 : -1);
/** The neon accent of a vehicle (for list previews and glows). */
export const neonOf = (id: string) => (id === 'a' ? '#ff7ab8' : PAINTS[paintIndex(id)].n);
/** A flat colour for small pictures. */
export const flatOf = (id: string) => (id === 'a' ? '#ffe9f2' : PAINTS[paintIndex(id)].b);

const LINE = 'rgba(255,255,255,0.16)';

function Wheels({ xs, w = 26, top = 6, bottom = 84, rim }: { xs: number[]; w?: number; top?: number; bottom?: number; rim?: string }) {
  return <>{xs.flatMap((x) => [top, bottom].map((y) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width={w} height="10" rx="3.5" fill="#05060a" />
      <rect x={x + 3} y={y + (y === top ? 1.5 : 6.5)} width={w - 6} height="2" rx="1" fill={rim ?? '#3a404c'} />
    </g>
  )))}</>;
}

/** A low wedge sports car (2 bays). */
function Sports({ i }: { i: number }) {
  const p = PAINTS[i];
  return <g>
    <Wheels xs={[36, 136]} w={28} />
    <path d="M16 36 C16 20 28 15 46 14 L142 12 C170 12 188 24 194 42 L196 50 L194 58 C188 76 170 88 142 88 L46 86 C28 85 16 80 16 64 Z" fill={`url(#pk-b${i})`} />
    <path d="M150 18 C172 22 186 32 192 46 L168 44 Z M150 82 C172 78 186 68 192 54 L168 56 Z" fill="#fff" opacity="0.08" />
    <rect x="18" y="22" width="9" height="56" rx="3" fill={p.d} />
    <path d="M84 28 C110 22 138 26 156 40 L158 50 L156 60 C138 74 110 78 84 72 C76 62 74 38 84 28 Z" fill="url(#pk-glass)" />
    <path d="M92 33 C112 28 132 30 147 40" fill="none" stroke="#fff" strokeOpacity="0.32" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M46 20 L80 26 M46 80 L80 74 M160 38 L186 44 M160 62 L186 56" stroke={LINE} strokeWidth="1.6" />
    <path d="M56 22 L74 26 L58 30 Z M56 78 L74 74 L58 70 Z" fill={p.d} />
    <path d="M40 16 L148 13 M40 84 L148 87" stroke={p.n} strokeWidth="2" strokeOpacity="0.75" filter="url(#pk-glow)" />
    <path d="M189 33 Q196 50 189 67" fill="none" stroke="#eafcff" strokeWidth="4" strokeLinecap="round" filter="url(#pk-glow)" />
    <rect x="13" y="28" width="4" height="44" rx="2" fill={NEON.red} filter="url(#pk-glow)" />
  </g>;
}

/** An angular plated pickup (2 bays): straight edges, triangular facets, a ribbed bed. */
function Pickup({ i }: { i: number }) {
  const p = PAINTS[i];
  return <g>
    <Wheels xs={[30, 140]} w={28} />
    <polygon points="14,18 120,12 168,14 195,30 197,70 168,86 120,88 14,82" fill={`url(#pk-b${i})`} />
    <polygon points="104,22 160,22 183,36 183,64 160,78 104,78" fill={p.l} opacity="0.28" />
    <polygon points="150,25 177,37 177,63 150,75" fill="url(#pk-glass)" />
    <polygon points="104,27 117,27 117,73 104,73" fill="url(#pk-glass)" />
    <rect x="20" y="23" width="78" height="54" rx="3" fill={p.d} />
    {[36, 52, 68, 84].map((x) => <line key={x} x1={x} y1="26" x2={x} y2="74" stroke="#fff" strokeOpacity="0.09" strokeWidth="2" />)}
    <path d="M120 12 L104 22 M120 88 L104 78 M168 14 L160 22 M168 86 L160 78 M195 30 L183 36 M197 70 L183 64" stroke="#fff" strokeOpacity="0.22" strokeWidth="1.6" />
    <path d="M20 22 L98 22 M20 78 L98 78" stroke={p.n} strokeWidth="2" strokeOpacity="0.8" filter="url(#pk-glow)" />
    <line x1="194" y1="33" x2="194" y2="67" stroke="#eafcff" strokeWidth="4" strokeLinecap="round" filter="url(#pk-glow)" />
    <path d="M15 24 V40 M15 60 V76" stroke={NEON.red} strokeWidth="4" strokeLinecap="round" filter="url(#pk-glow)" />
  </g>;
}

/** A one-seat hover pod (1 bay). A short faint rail above and below marks the one axis it glides along; while it is
 *  grabbed or focused the rails run the whole bay with arrowheads at both ends (.pk-pod-arrows). */
function Pod({ i }: { i: number }) {
  const p = PAINTS[i];
  return <g>
    <path d="M36 9 H64 M36 91 H64" stroke={p.n} strokeOpacity="0.32" strokeWidth="2.4" strokeLinecap="round" />
    <g className="pk-pod-arrows">
      <path d="M8 9 H92 M8 91 H92" stroke={p.n} strokeOpacity="0.6" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M10 4 L4 9 L10 14 M90 4 L96 9 L90 14 M10 86 L4 91 L10 96 M90 86 L96 91 L90 96" stroke={p.n} strokeOpacity="0.95" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
    <ellipse cx="17" cy="50" rx="11" ry="17" fill={p.n} opacity="0.5" filter="url(#pk-blur)" />
    <path d="M30 27 L18 22 L24 36 Z M30 73 L18 78 L24 64 Z" fill={p.d} />
    <path d="M22 50 C22 29 38 21 56 21 C76 21 89 34 91 50 C89 66 76 79 56 79 C38 79 22 71 22 50 Z" fill={`url(#pk-b${i})`} />
    <circle cx="54" cy="50" r="16" fill="url(#pk-glass)" />
    <path d="M45 41 A13 13 0 0 1 60 37" fill="none" stroke="#fff" strokeOpacity="0.4" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M74 41 L84 50 L74 59" fill="none" stroke="#eafcff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" filter="url(#pk-glow)" />
  </g>;
}

/** A long driverless cargo hauler (3 bays): two containers and a sensor nose. */
function Hauler({ i }: { i: number }) {
  const p = PAINTS[i];
  return <g>
    <Wheels xs={[30, 96, 160, 250]} w={26} />
    <rect x="12" y="14" width="196" height="72" rx="8" fill={`url(#pk-b${i})`} />
    <line x1="110" y1="16" x2="110" y2="84" stroke={p.d} strokeWidth="4" />
    {[34, 56, 78, 132, 154, 176].map((x) => <line key={x} x1={x} y1="20" x2={x} y2="80" stroke="#fff" strokeOpacity="0.07" strokeWidth="3" />)}
    <path d="M16 17 H206 M16 83 H206" stroke={p.n} strokeWidth="2" strokeOpacity="0.7" filter="url(#pk-glow)" />
    <rect x="206" y="40" width="14" height="20" fill="#0b0d12" />
    <path d="M218 16 L262 14 C284 16 295 32 296 50 C295 68 284 84 262 86 L218 84 Z" fill={`url(#pk-b${i})`} />
    <path d="M230 22 L262 20 C280 22 288 34 289 44 L230 44 Z" fill="#fff" opacity="0.07" />
    <circle cx="252" cy="50" r="12" fill="url(#pk-glass)" />
    <circle cx="252" cy="50" r="3.5" fill={p.n} filter="url(#pk-glow)" />
    <path d="M288 30 Q296 50 288 70" fill="none" stroke="#eafcff" strokeWidth="4" strokeLinecap="round" filter="url(#pk-glow)" />
    <path d="M13 22 V38 M13 62 V78" stroke={NEON.red} strokeWidth="4" strokeLinecap="round" filter="url(#pk-glow)" />
  </g>;
}

/** An armoured transit carrier (3 bays): hex vents on the roof, a window strip down each side. */
function Transit({ i }: { i: number }) {
  const p = PAINTS[i];
  const hex = (x: number, y: number) => `M${x - 7} ${y} l3.5 -6 h7 l3.5 6 l-3.5 6 h-7 Z`;
  return <g>
    <Wheels xs={[34, 116, 236]} w={28} />
    <path d="M12 26 L26 12 L270 12 C286 12 296 26 296 42 L296 58 C296 74 286 88 270 88 L26 88 L12 74 Z" fill={`url(#pk-b${i})`} />
    <rect x="40" y="18" width="214" height="9" rx="4.5" fill="url(#pk-glass)" />
    <rect x="40" y="73" width="214" height="9" rx="4.5" fill="url(#pk-glass)" />
    <rect x="48" y="35" width="196" height="30" rx="8" fill={p.l} opacity="0.2" />
    {[70, 100, 130, 160, 190, 220].map((x, k) => <path key={x} d={hex(x, 50)} fill={k % 2 ? p.d : 'none'} stroke="#fff" strokeOpacity="0.18" strokeWidth="1.5" />)}
    <path d="M262 22 C282 24 290 38 290 50 C290 62 282 76 262 78 Z" fill="url(#pk-glass)" />
    <path d="M26 12 L40 18 M26 88 L40 82" stroke={LINE} strokeWidth="1.6" />
    <line x1="30" y1="50" x2="46" y2="50" stroke={p.n} strokeWidth="3" strokeOpacity="0.85" filter="url(#pk-glow)" />
    <path d="M292 30 Q298 50 292 70" fill="none" stroke="#eafcff" strokeWidth="4" strokeLinecap="round" filter="url(#pk-glow)" />
    <path d="M13 30 V44 M13 56 V70" stroke={NEON.red} strokeWidth="4" strokeLinecap="round" filter="url(#pk-glow)" />
  </g>;
}

/** The hypercar you must get out: low, long and curved, pearl paint, rose-gold trim, a glass canopy, a glowing badge.
 *  `hell`: the holographic edition of the hell stage. `still`: no aura pulse or light sweep (static pictures). */
export function Hypercar({ hell = false, still = false }: { hell?: boolean; still?: boolean }) {
  return <g>
    <ellipse className={still ? undefined : 'pk-aura'} cx="102" cy="50" rx="108" ry="56" fill={hell ? 'url(#pk-aura-holo)' : 'url(#pk-aura)'} />
    <Wheels xs={[32, 138]} w={32} top={5} bottom={85} rim="#e9b394" />
    <path d="M8 50 C8 30 22 18 52 15 L146 13 C178 13 196 32 198 50 C196 68 178 87 146 87 L52 85 C22 82 8 70 8 50 Z" fill="url(#pk-pearl)" stroke="#6d5f82" strokeOpacity="0.8" strokeWidth="2" />
    <path d="M44 16 C90 12 150 12 176 22 L170 27 C140 19 92 19 48 22 Z M44 84 C90 88 150 88 176 78 L170 73 C140 81 92 81 48 78 Z" fill="url(#pk-skirt)" />
    {hell && <g clipPath="url(#pk-hyper-clip)"><rect className={still ? undefined : 'pk-holo'} x="-200" y="0" width="600" height="100" fill="url(#pk-holo)" opacity="0.62" /></g>}
    <path d="M22 34 C24 24 38 19 54 18 M22 66 C24 76 38 81 54 82" fill="none" stroke="#c9bdd8" strokeOpacity="0.7" strokeWidth="2" />
    <path d="M32 21 C72 15 140 15 178 27 M32 79 C72 85 140 85 178 73" fill="none" stroke="url(#pk-rose)" strokeWidth="3.2" strokeLinecap="round" />
    <rect x="10" y="22" width="9" height="56" rx="3" fill="#2a2234" stroke="url(#pk-rose)" strokeWidth="1.5" />
    <rect x="24" y="37" width="36" height="26" rx="9" fill="#1a1422" />
    {[31, 39, 47, 55].map((x) => <line key={x} x1={x} y1="40" x2={x} y2="60" stroke="url(#pk-rose)" strokeWidth="1.6" />)}
    <path d="M68 30 C104 21 140 26 160 42 L162 50 L160 58 C140 74 104 79 68 70 C56 60 56 40 68 30 Z" fill="url(#pk-glass-dark)" stroke="url(#pk-rose)" strokeWidth="1.6" />
    <path d="M76 35 C102 28 128 31 148 42" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="2.6" strokeLinecap="round" />
    <path d="M164 37 L188 44 M164 63 L188 56" stroke="#7d6f8c" strokeOpacity="0.6" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M162 50 H176" stroke="url(#pk-rose)" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M184 43.5 L190.5 50 L184 56.5 L177.5 50 Z" fill="url(#pk-rose)" filter="url(#pk-glow)" />
    <path d="M181 22 C193 32 198 42 198 50 C198 58 193 68 181 78" fill="none" stroke="#f5fbff" strokeWidth="3" strokeLinecap="round" filter="url(#pk-glow)" />
    <path d="M11 33 C8 43 8 57 11 67" fill="none" stroke="#ff2d6f" strokeWidth="4.5" strokeLinecap="round" filter="url(#pk-glow)" />
    {!still && <g clipPath="url(#pk-hyper-clip)"><rect className="pk-shimmer" x="-70" y="-10" width="44" height="120" fill="url(#pk-shine)" /></g>}
  </g>;
}

/** The vehicle's body, facing right, in its own box (no shadow). */
export function VehicleBody({ v, hell = false, still = false }: { v: Vehicle; hell?: boolean; still?: boolean }) {
  if (v.id === 'a') return <Hypercar hell={hell} still={still} />;
  const i = paintIndex(v.id);
  if (v.len === 1) return <Pod i={i} />;
  if (v.len === 3) return code(v.id) % 3 === 1 ? <Hauler i={i} /> : <Transit i={i} />;
  return code(v.id) % 2 ? <Sports i={i} /> : <Pickup i={i} />;
}

/** The transform that turns a right-facing body to the vehicle's lane and heading, in its own box. */
function turn(v: Vehicle) {
  const W = v.len * 100;
  const face = headingOf(v);
  return v.horiz
    ? (face > 0 ? undefined : `translate(${W} 0) scale(-1 1)`)
    : (face > 0 ? `translate(100 0) rotate(90)` : `translate(0 ${W}) rotate(-90)`);
}

/** A whole vehicle (shadow, then the body turned to its heading) in its own box: 100 units per bay. */
export function VehicleGroup({ v, hell = false, still = false }: { v: Vehicle; hell?: boolean; still?: boolean }) {
  const W = v.len * 100;
  const w = v.horiz ? W : 100, h = v.horiz ? 100 : W;
  return <>
    <rect x="12" y="16" width={w - 24} height={h - 28} rx="26" fill="rgba(0,0,0,0.6)" filter="url(#pk-soft)" />
    <g transform={turn(v)}><VehicleBody v={v} hell={hell} still={still} /></g>
  </>;
}

/** A vehicle as its own picture, sized to its box. What spills out (glow, shadow) takes no pointer events: the box
 *  around it (ParkingBoard's vehicle div) is what you touch. */
export function VehicleArt({ v, hell = false, still = false }: { v: Vehicle; hell?: boolean; still?: boolean }) {
  const W = v.len * 100;
  const w = v.horiz ? W : 100, h = v.horiz ? 100 : W;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" overflow="visible" aria-hidden className="pointer-events-none block">
      <VehicleGroup v={v} hell={hell} still={still} />
    </svg>
  );
}

/** The shared SVG defs (gradients, glows). Put once in any SVG on the page. */
export function ParkDefs() {
  return <defs>
    <filter id="pk-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5" /></filter>
    <filter id="pk-blur" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="6" /></filter>
    <filter id="pk-glow" x="-60%" y="-60%" width="220%" height="220%">
      <feGaussianBlur stdDeviation="2.6" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    {PAINTS.map((p, i) => (
      <linearGradient key={i} id={`pk-b${i}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={p.l} /><stop offset="0.22" stopColor={p.b} /><stop offset="0.5" stopColor={p.l} stopOpacity="0.9" />
        <stop offset="0.52" stopColor={p.b} /><stop offset="1" stopColor={p.d} />
      </linearGradient>
    ))}
    <linearGradient id="pk-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3b6f8f" /><stop offset="0.45" stopColor="#0f1a2a" /><stop offset="1" stopColor="#1e4560" /></linearGradient>
    <linearGradient id="pk-glass-dark" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4a3a5c" /><stop offset="0.5" stopColor="#0d0a14" /><stop offset="1" stopColor="#3a2a48" /></linearGradient>
    <linearGradient id="pk-pearl" x1="0" y1="0" x2="0.25" y2="1">
      <stop offset="0" stopColor="#ffffff" /><stop offset="0.25" stopColor="#f1eaff" /><stop offset="0.5" stopColor="#ffe6f1" />
      <stop offset="0.72" stopColor="#e4f6ff" /><stop offset="1" stopColor="#cfc6e0" />
    </linearGradient>
    <linearGradient id="pk-rose" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#c97b5d" /><stop offset="0.5" stopColor="#ffd9bd" /><stop offset="1" stopColor="#d58a6a" /></linearGradient>
    <linearGradient id="pk-skirt" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#2b2236" /><stop offset="0.5" stopColor="#6b5a80" /><stop offset="1" stopColor="#2b2236" /></linearGradient>
    <linearGradient id="pk-shine" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.75" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
    <linearGradient id="pk-holo" x1="0" y1="0" x2="200" y2="60" spreadMethod="repeat" gradientUnits="userSpaceOnUse">
      <stop offset="0" stopColor="#5ef1ff" /><stop offset="0.25" stopColor="#ff6bf0" /><stop offset="0.5" stopColor="#fff36b" />
      <stop offset="0.75" stopColor="#7bff9e" /><stop offset="1" stopColor="#5ef1ff" />
    </linearGradient>
    <radialGradient id="pk-aura"><stop offset="0.55" stopColor="#ff7ab8" stopOpacity="0.32" /><stop offset="1" stopColor="#ff7ab8" stopOpacity="0" /></radialGradient>
    <radialGradient id="pk-aura-holo"><stop offset="0.5" stopColor="#9b7bff" stopOpacity="0.45" /><stop offset="0.75" stopColor="#3ee8ff" stopOpacity="0.2" /><stop offset="1" stopColor="#3ee8ff" stopOpacity="0" /></radialGradient>
    <clipPath id="pk-hyper-clip"><path d="M8 50 C8 30 22 18 52 15 L146 13 C178 13 196 32 198 50 C196 68 178 87 146 87 L52 85 C22 82 8 70 8 50 Z" /></clipPath>
    <linearGradient id="pk-floor" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#121826" /><stop offset="0.55" stopColor="#0a0d15" /><stop offset="1" stopColor="#0e1220" /></linearGradient>
    <pattern id="pk-scan" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="1.2" fill="#fff" opacity="0.028" /></pattern>
    <pattern id="pk-grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0 H0 V25" fill="none" stroke="#3ee8ff" strokeOpacity="0.045" strokeWidth="1" /></pattern>
    <linearGradient id="pk-wet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3ee8ff" stopOpacity="0" /><stop offset="0.5" stopColor="#3ee8ff" stopOpacity="0.07" /><stop offset="1" stopColor="#3ee8ff" stopOpacity="0" /></linearGradient>
    <linearGradient id="pk-wet-m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff4fd8" stopOpacity="0" /><stop offset="0.5" stopColor="#ff4fd8" stopOpacity="0.06" /><stop offset="1" stopColor="#ff4fd8" stopOpacity="0" /></linearGradient>
    <linearGradient id="pk-gate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={NEON.magenta} stopOpacity="0.15" /><stop offset="0.5" stopColor={NEON.magenta} stopOpacity="0.85" /><stop offset="1" stopColor={NEON.magenta} stopOpacity="0.15" /></linearGradient>
    <linearGradient id="pk-lane" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={NEON.yellow} stopOpacity="0" /><stop offset="1" stopColor={NEON.yellow} stopOpacity="0.16" /></linearGradient>
  </defs>;
}

// ---------------------------------------------------------------- the lot

/** Lot layout in units: 100 per bay, a wall of M around the 6×6 bays, and EXT of road outside the exit on the right. */
export const LOT = { N: 6, M: 26, EXT: 48, EXIT_ROW: 2 } as const;
export const LOT_W = LOT.N * 100 + 2 * LOT.M + LOT.EXT;
export const LOT_H = LOT.N * 100 + 2 * LOT.M;

/** The floor, walls, neon bays and the light gate (no vehicles). `open` parts the gate's light curtain. */
export function LotFloor({ open = false, still = false }: { open?: boolean; still?: boolean }) {
  const { N, M, EXT, EXIT_ROW } = LOT;
  const W = LOT_W, H = LOT_H, ey = M + EXIT_ROW * 100, side = N * 100;
  return <g>
    <rect x="1.5" y="1.5" width={W - EXT - 3} height={H - 3} rx="30" fill="#05060b" stroke="#232a3d" strokeWidth="3" />
    <rect x="7" y="7" width={W - EXT - 14} height={H - 14} rx="25" fill="none" stroke={NEON.cyan} strokeOpacity="0.22" strokeWidth="1.5" />
    <rect x={W - EXT - 10} y={ey - 10} width={EXT + 10} height="120" fill="#05060b" />
    <rect x={M} y={M} width={side} height={side} rx="10" fill="url(#pk-floor)" />
    <rect x={M} y={M} width={side} height={side} rx="10" fill="url(#pk-grid)" />
    {([[120, 'pk-wet'], [330, 'pk-wet-m'], [470, 'pk-wet']] as const).map(([x, g]) => <rect key={x} x={M + x} y={M} width="34" height={side} fill={`url(#${g})`} />)}
    <rect x={M} y={ey} width={side + M + EXT} height="100" fill="url(#pk-lane)" />
    <rect x={M + side - 6} y={ey + 6} width={M + EXT + 6} height="88" fill="url(#pk-floor)" />
    <rect x={M} y={M} width={side} height={side} rx="10" fill="url(#pk-scan)" />
    {/* neon bays: cyan dividers, magenta ticks */}
    {Array.from({ length: N * (N - 1) }, (_, k) => {
      const r = Math.floor(k / (N - 1)), c = (k % (N - 1)) + 1;
      return <line key={`v${k}`} x1={M + c * 100} y1={M + r * 100 + 16} x2={M + c * 100} y2={M + r * 100 + 84} stroke={NEON.cyan} strokeOpacity="0.5" strokeWidth="3" strokeLinecap="round" filter={still ? undefined : 'url(#pk-glow)'} />;
    })}
    {Array.from({ length: N * (N - 1) }, (_, k) => {
      const r = Math.floor(k / N) + 1, c = k % N;
      return <line key={`h${k}`} x1={M + c * 100 + 38} y1={M + r * 100} x2={M + c * 100 + 62} y2={M + r * 100} stroke={NEON.magenta} strokeOpacity="0.32" strokeWidth="2.5" strokeLinecap="round" />;
    })}
    {/* the way out */}
    {[0, 1, 2].map((k) => (
      <path key={k} className={still ? undefined : 'pk-chevron'} style={still ? undefined : { animationDelay: `${k * 0.18}s` }} d={`M${M + 410 + k * 38} ${ey + 34} l17 16 l-17 16`} fill="none" stroke={NEON.yellow} strokeOpacity={0.35 + k * 0.2} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" filter="url(#pk-glow)" />
    ))}
    <path d={`M${W - EXT + 8} ${ey + 50} h${EXT - 12}`} stroke={NEON.yellow} strokeOpacity="0.45" strokeWidth="3" strokeDasharray="8 9" />
    <text x={W - EXT / 2 - 3} y={ey - 20} textAnchor="middle" fontSize="18" fontWeight="900" letterSpacing="3" fill={NEON.yellow} filter="url(#pk-glow)">EXIT</text>
    {/* the gate: two posts and a curtain of light between them that parts for the hypercar */}
    <g className={`pk-gate ${open ? 'pk-gate-up' : ''}`} style={{ transformOrigin: `${W - EXT + 2}px ${ey + 50}px` }}>
      <rect x={W - EXT - 3} y={ey + 8} width="10" height="84" rx="5" fill="url(#pk-gate)" filter="url(#pk-glow)" />
      {[24, 40, 56, 72].map((y) => <line key={y} x1={W - EXT - 1} y1={ey + y} x2={W - EXT + 5} y2={ey + y} stroke="#fff" strokeOpacity="0.8" strokeWidth="1.5" />)}
    </g>
    <rect x={W - EXT - 6} y={ey - 6} width="16" height="12" rx="3" fill="#1c2233" stroke={NEON.magenta} strokeOpacity="0.8" strokeWidth="1.5" />
    <rect x={W - EXT - 6} y={ey + 94} width="16" height="12" rx="3" fill="#1c2233" stroke={NEON.magenta} strokeOpacity="0.8" strokeWidth="1.5" />
  </g>;
}

/** A pillar: a dark metal column with a hazard band and a light on top. */
export function PillarArt() {
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden className="block">
      <rect x="16" y="20" width="72" height="72" rx="12" fill="rgba(0,0,0,0.6)" filter="url(#pk-soft)" />
      <rect x="14" y="14" width="72" height="72" rx="12" fill="#1a1f2c" stroke="#2e3548" strokeWidth="3" />
      <rect x="22" y="22" width="56" height="56" rx="8" fill="#232a3b" />
      <path d="M22 36 L36 22 M22 54 L54 22 M22 72 L72 22 M30 78 L78 30 M48 78 L78 48 M66 78 L78 66" stroke={NEON.yellow} strokeWidth="5" opacity="0.5" />
      <rect x="22" y="22" width="56" height="56" rx="8" fill="none" stroke={NEON.yellow} strokeOpacity="0.6" strokeWidth="2" />
      <circle cx="50" cy="50" r="7" fill="#0b0e15" stroke={NEON.cyan} strokeWidth="2" />
      <circle cx="50" cy="50" r="3" fill={NEON.cyan} filter="url(#pk-glow)" />
    </svg>
  );
}
