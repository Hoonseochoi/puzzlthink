// 주차장 뺏기: the vehicles, seen from above, and the lot's two looks (밤 night / 낮 day). Drawn by hand for this game.
// Each vehicle is drawn facing right in a (len × 100) by 100 box; ParkingBoard turns it to its lane and heading.
import type { Vehicle } from '@/lib/parking';

export type ParkLook = 'night' | 'day';

export const PARK_ACCENT = '#ffc83d';
export const PARK_RED = '#ff4d5e';

export type LookTokens = {
  floor: string; grain: string; line: string; lineOp: number; wall: string; wallEdge: string; curb: string;
  accent: string; glass: string; outline: string | null; shadow: string; cars: string[]; cargo: string; pillar: string; pillarEdge: string;
};

export const LOOKS: Record<ParkLook, LookTokens> = {
  night: {
    floor: '#1d2129', grain: '#262b35', line: '#f2c94c', lineOp: 0.5, wall: '#101318', wallEdge: '#353c4a', curb: '#2b313d',
    accent: PARK_ACCENT, glass: '#1a2331', outline: null, shadow: 'rgba(0,0,0,0.55)',
    cars: ['#4fd1c5', '#60a5fa', '#fbbf24', '#a78bfa', '#f9a8d4', '#34d399', '#e5e7eb', '#fb923c', '#93c5fd', '#c4b5fd', '#5eead4', '#fde68a'],
    cargo: '#d7dbe3', pillar: '#59606e', pillarEdge: '#3c424d',
  },
  day: {
    floor: '#ebe6dc', grain: '#e1dbce', line: '#ffffff', lineOp: 1, wall: '#d3cbbb', wallEdge: '#b9ae9a', curb: '#c8bfae',
    accent: '#ff5a5f', glass: '#3a4a63', outline: '#2b2b35', shadow: 'rgba(70,52,22,0.24)',
    cars: ['#7dd3c0', '#8ec5ff', '#ffd66b', '#c3a6ff', '#ffb3c7', '#9be08f', '#ffffff', '#ffb27a', '#a8d8ff', '#d8c8ff', '#8fe3d6', '#fff0a6'],
    cargo: '#f6f3ec', pillar: '#a7a093', pillarEdge: '#8a8376',
  },
};

const code = (id: string) => id.charCodeAt(0);
/** A vehicle's paint (the red car is always red). */
export const paintOf = (id: string, look: ParkLook) => (id === 'a' ? (look === 'day' ? '#ff5a5f' : PARK_RED) : LOOKS[look].cars[(code(id) * 7) % LOOKS[look].cars.length]);
/** Which way it faces: the red car looks at the exit; the others by their letter. +1 = right/down. */
export const headingOf = (v: Vehicle) => (v.id === 'a' ? 1 : code(v.id) % 2 ? 1 : -1);
/** 3-cell vehicles: a bus or a truck, by their letter. */
const isBus = (id: string) => code(id) % 3 !== 1;

function tint(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k))));
  return `#${((1 << 24) | (f(n >> 16) << 16) | (f((n >> 8) & 255) << 8) | f(n & 255)).toString(16).slice(1)}`;
}

/** The vehicle's body, facing right, in its own box (no shadow). */
export function VehicleBody({ v, look }: { v: Vehicle; look: ParkLook }) {
  const L = LOOKS[look];
  const color = paintOf(v.id, look);
  const light = tint(color, 0.38), dark = tint(color, -0.28), g = L.glass;
  const st = L.outline ? { stroke: L.outline, strokeWidth: 3.2 } : {};
  const W = v.len * 100;
  const lamp = look === 'night' ? '#fff3b0' : '#fff8d6';
  if (v.len === 1) {
    // a scooter and its rider (helmet)
    return <g>
      <rect x="18" y="37" width="66" height="26" rx="13" fill={color} {...st} />
      <rect x="74" y="24" width="6" height="52" rx="3" fill={L.outline ?? '#2b2b35'} />
      <circle cx="82" cy="50" r="5" fill={lamp} />
      <rect x="16" y="44" width="6" height="12" rx="3" fill="#ff3b4a" />
      <circle cx="47" cy="50" r="17" fill={light} {...st} />
      <path d="M52 37 a14 14 0 0 1 0 26" fill="none" stroke={g} strokeWidth="6" strokeLinecap="round" />
    </g>;
  }
  if (v.len === 3 && isBus(v.id)) {
    return <g>
      <rect x="9" y="12" width={W - 18} height="76" rx="16" fill={color} {...st} />
      <rect x="22" y="18" width={W - 62} height="8" rx="4" fill={g} opacity="0.85" />
      <rect x="22" y="74" width={W - 62} height="8" rx="4" fill={g} opacity="0.85" />
      <rect x={W - 34} y="18" width="12" height="64" rx="6" fill={g} />
      <rect x={W * 0.36} y="34" width={W * 0.26} height="32" rx="6" fill={light} {...st} />
      <rect x="44" y="40" width="22" height="20" rx="4" fill={dark} opacity="0.55" />
      <rect x={W * 0.7} y="40" width="22" height="20" rx="4" fill={dark} opacity="0.55" />
      <ellipse cx={W - 14} cy="22" rx="4" ry="6" fill={lamp} />
      <ellipse cx={W - 14} cy="78" rx="4" ry="6" fill={lamp} />
      <rect x="11" y="20" width="5" height="12" rx="2" fill="#ff3b4a" />
      <rect x="11" y="68" width="5" height="12" rx="2" fill="#ff3b4a" />
    </g>;
  }
  if (v.len === 3) {
    // a truck: the cargo box behind, the cab in front
    return <g>
      <rect x="9" y="12" width="196" height="76" rx="10" fill={L.cargo} {...st} />
      {[50, 90, 130, 170].map((x) => <rect key={x} x={x} y="16" width="3" height="68" fill="rgba(0,0,0,0.09)" />)}
      <rect x="198" y="40" width="16" height="20" fill={L.outline ?? '#4a4f59'} />
      <rect x="212" y="14" width="79" height="72" rx="16" fill={color} {...st} />
      <rect x="252" y="22" width="16" height="56" rx="7" fill={g} />
      <rect x="220" y="24" width="30" height="52" rx="8" fill={light} />
      <ellipse cx="284" cy="24" rx="4" ry="6" fill={lamp} />
      <ellipse cx="284" cy="76" rx="4" ry="6" fill={lamp} />
    </g>;
  }
  const hero = v.id === 'a';
  return <g>
    <rect x="9" y="14" width="182" height="72" rx="22" fill={color} {...st} />
    <ellipse cx="124" cy="13" rx="6" ry="4" fill={dark} />
    <ellipse cx="124" cy="87" rx="6" ry="4" fill={dark} />
    <path d="M118 22 h16 q8 0 8 10 v36 q0 10 -8 10 h-16 z" fill={g} />
    <path d="M122 27 h8 v14" stroke="#fff" strokeOpacity="0.35" strokeWidth="4" fill="none" strokeLinecap="round" />
    <rect x="64" y="24" width="54" height="52" rx="12" fill={light} />
    <path d="M64 24 h-10 q-6 0 -6 8 v36 q0 8 6 8 h10 z" fill={g} />
    {hero && <>
      <rect x="18" y="43" width="168" height="4.5" rx="2" fill="#fff" opacity="0.92" />
      <rect x="18" y="52.5" width="168" height="4.5" rx="2" fill="#fff" opacity="0.92" />
    </>}
    <ellipse cx="183" cy="24" rx="4" ry="7" fill={lamp} />
    <ellipse cx="183" cy="76" rx="4" ry="7" fill={lamp} />
    <rect x="11" y="20" width="5" height="12" rx="2" fill="#ff3b4a" />
    <rect x="11" y="68" width="5" height="12" rx="2" fill="#ff3b4a" />
  </g>;
}

/** The transform that turns a right-facing body to the vehicle's lane and heading, in its own box. */
function turn(v: Vehicle) {
  const W = v.len * 100;
  const face = headingOf(v);
  return v.horiz
    ? (face > 0 ? undefined : `translate(${W} 0) scale(-1 1)`)
    : (face > 0 ? `translate(100 0) rotate(90)` : `translate(0 ${W}) rotate(-90)`);
}

/** A whole vehicle (soft shadow, then the body turned to its heading) in its own box: 100 units per cell. */
export function VehicleGroup({ v, look, beams = false }: { v: Vehicle; look: ParkLook; beams?: boolean }) {
  const W = v.len * 100;
  const w = v.horiz ? W : 100, h = v.horiz ? 100 : W;
  return <>
    {beams && <path d={`M${w - 14} 22 L${w + 60} 4 L${w + 60} 96 L${w - 14} 78 Z`} fill="url(#pk-beam)" />}
    <rect x="14" y="17" width={w - 28} height={h - 30} rx="24" fill={LOOKS[look].shadow} filter="url(#pk-soft)" />
    <g transform={turn(v)}><VehicleBody v={v} look={look} /></g>
  </>;
}

/** A vehicle as its own picture, sized to its box (len × 1 cells across, or 1 × len down); the shadow and the night
 *  beams spill outside the box. The picture takes no pointer events: what spills out (a beam over the next bay) must
 *  not grab a drag meant for the vehicle there; the box around it (ParkingBoard's vehicle div) is what you touch. */
export function VehicleArt({ v, look, beams = false }: { v: Vehicle; look: ParkLook; beams?: boolean }) {
  const W = v.len * 100;
  const w = v.horiz ? W : 100, h = v.horiz ? 100 : W;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="100%" overflow="visible" aria-hidden className="pointer-events-none block">
      <VehicleGroup v={v} look={look} beams={beams} />
    </svg>
  );
}

/** The shared SVG defs the vehicles use (soft shadow, headlight beam). Put once in any SVG on the page. */
export function ParkDefs() {
  return <defs>
    <filter id="pk-soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5" /></filter>
    <linearGradient id="pk-beam" x1="0" x2="1"><stop offset="0" stopColor="#fff3b0" stopOpacity="0.42" /><stop offset="1" stopColor="#fff3b0" stopOpacity="0" /></linearGradient>
  </defs>;
}

/** A concrete pillar with hazard stripes. */
export function PillarArt({ look }: { look: ParkLook }) {
  const L = LOOKS[look];
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden className="block">
      <rect x="16" y="20" width="72" height="72" rx="10" fill={L.shadow} filter="url(#pk-soft)" />
      <rect x="14" y="14" width="72" height="72" rx="10" fill={L.pillarEdge} />
      <rect x="20" y="20" width="60" height="60" rx="7" fill={L.pillar} />
      <path d="M20 34 L34 20 M20 52 L52 20 M20 70 L70 20 M28 80 L80 28 M46 80 L80 46 M64 80 L80 64" stroke={L.accent} strokeWidth="6" opacity="0.75" />
      <rect x="20" y="20" width="60" height="60" rx="7" fill="none" stroke={L.pillarEdge} strokeWidth="3" />
    </svg>
  );
}
