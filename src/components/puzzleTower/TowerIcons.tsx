/**
 * 퍼즐의 탑 profile icons (tw-10 … tw-100), one per ten floors cleared. The site's stone family, like the #1 crowns
 * (CrownIcons) and the 퍼즐 크라임 / 초이스 홀덤 sets: a round glossy stone with its two eyes, and the set's trait in
 * it — here the night sky the tower climbs into. Every stone is a patch of night (navy → indigo → violet) with a small
 * tower silhouette standing in its lower right; the sky above it grows from a few stars to a whole galaxy:
 *
 * tw-10   「첫 별빛」   a slate-navy night stone, three stars glinting in it
 * tw-20   「별자리」     a blue night stone with the Big Dipper drawn across it in silver
 * tw-30   「초승달」     an indigo stone, a silver crescent moon rising behind its top right
 * tw-40   「반달」       a deep teal night, a large half moon (gold lit half, dark half) behind it
 * tw-50   「보름달」     a royal-blue stone, a cratered full moon with a halo and a soft moonlit glow
 * tw-60   「고리 행성」  a banded violet planet stone wrapped in a gold-and-silver ring with a small moon on it
 * tw-70   「성운」       a nebula stone: magenta, blue and violet clouds in the body, a violet glow, sparks
 * tw-80   「별똥별」     a midnight stone with gold stars, a gold shooting star streaking in from the top left and a
 *          gold crescent behind
 * tw-90   「나선 은하」  a deep violet stone holding a silver spiral galaxy, a silver halo and soft rays
 * tw-100  「은하의 정상」 a galaxy-core stone (gold heart, violet rim) with gold-and-silver spiral arms, a full moon with
 *          a halo, an orbit ring with a planet, slowly turning gold rays and twinkling sparks (the only motion)
 * Never a medal, seal or emblem. Drawn in the 100×100 box shared by every stone icon (body centre 56, radius 34, so
 * the moon and the comet have room round it); gradient ids are suffixed with the instance `id`.
 */
import type { ReactNode } from 'react';

export const TOWER_ICON_FLOORS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100] as const;
export type TowerIconFloor = (typeof TOWER_ICON_FLOORS)[number];
export const isTowerIconFloor = (n: number): n is TowerIconFloor => (TOWER_ICON_FLOORS as readonly number[]).includes(n);
/** The Icons message key of a tier's name ('ptower_10'). */
export const towerIconNameKey = (floor: TowerIconFloor) => `ptower_${floor}`;

const CX = 50, CY = 56, R = 34;
const f1 = (n: number) => Math.round(n * 10) / 10;
const rad = (deg: number) => (deg * Math.PI) / 180;
const spark = (x: number, y: number, s: number) => `M${x} ${f1(y - s)}L${f1(x + s * 0.26)} ${f1(y - s * 0.26)}L${f1(x + s)} ${y}L${f1(x + s * 0.26)} ${f1(y + s * 0.26)}L${x} ${f1(y + s)}L${f1(x - s * 0.26)} ${f1(y + s * 0.26)}L${f1(x - s)} ${y}L${f1(x - s * 0.26)} ${f1(y - s * 0.26)}Z`;
/** Light rays round the stone: `n` thin wedges from r0 to r1. */
const rays = (n: number, r0: number, r1: number, half: number) => {
  let d = '';
  const p = (deg: number, r: number) => `${f1(CX + r * Math.cos(rad(deg)))} ${f1(CY + r * Math.sin(rad(deg)))}`;
  for (let i = 0; i < n; i++) { const a = (i / n) * 360 - 90 + 180 / n; d += `M${p(a - half, r0)}L${p(a, r1)}L${p(a + half, r0)}Z`; }
  return d;
};
const RAYS_16 = rays(16, R + 3, R + 15, 2.6);
/** One arm of a spiral galaxy round (CX, gy), squashed and tilted, starting at angle `phase`. */
const GY = 63;
const arm = (phase: number, turns: number, rMax: number) => {
  const n = 32, tilt = rad(-22);
  let d = '';
  for (let i = 0; i <= n; i++) {
    const th = (i / n) * turns * Math.PI * 2, r = 2.5 + (rMax - 2.5) * (i / n);
    const x = r * Math.cos(th + phase), y = r * Math.sin(th + phase) * 0.56;
    d += `${i ? 'L' : 'M'}${f1(CX + x * Math.cos(tilt) - y * Math.sin(tilt))} ${f1(GY + x * Math.sin(tilt) + y * Math.cos(tilt))}`;
  }
  return d;
};
const ARMS_2 = [arm(0, 1.15, 30), arm(Math.PI, 1.15, 30)];
const ARMS_4 = [arm(0, 1.15, 31), arm(Math.PI, 1.15, 31), arm(Math.PI / 2, 0.7, 20), arm(-Math.PI / 2, 0.7, 20)];

// The comet of tw-80: head just off the stone's top left, its tail running out to the corner.
const COMET = (() => {
  const hx = 27, hy = 31, tx = 2, ty = 4, w = 3.6;
  const len = Math.hypot(hx - tx, hy - ty), nx = -(hy - ty) / len, ny = (hx - tx) / len;
  return `M${f1(hx + nx * w)} ${f1(hy + ny * w)}L${tx} ${ty}L${f1(hx - nx * w)} ${f1(hy - ny * w)}Z`;
})();

/** A crescent: the moon's disc less a shadow disc shifted to its lower left, as one outlined path. */
const crescent = (x: number, y: number, r: number) => {
  const x2 = x - r * 0.42, y2 = y + r * 0.3, r2 = r * 0.9;
  const d = Math.hypot(x2 - x, y2 - y), a = (r * r - r2 * r2 + d * d) / (2 * d), h = Math.sqrt(r * r - a * a);
  const ux = (x2 - x) / d, uy = (y2 - y) / d, px = x + a * ux, py = y + a * uy;
  const p1 = `${f1(px - h * uy)} ${f1(py + h * ux)}`, p2 = `${f1(px + h * uy)} ${f1(py - h * ux)}`;
  return `M${p1}A${r} ${r} 0 1 1 ${p2}A${f1(r2)} ${f1(r2)} 0 0 0 ${p1}Z`;
};

type Moon = { kind: 'crescent' | 'half' | 'full'; x: number; y: number; r: number; c: [string, string]; line: string; halo?: boolean };
type Look = {
  body: [string, string, string]; // stone highlight · mid · shadow
  rim: string;
  stars: number; // stars inside the stone
  starC: string;
  glow?: string; // a soft light round the stone
  cons?: boolean; // the Big Dipper
  moon?: Moon;
  ring?: boolean; // a planet ring
  bands?: boolean; // a planet's cloud bands
  nebula?: boolean;
  comet?: boolean;
  galaxy?: [string, string]; // spiral arms: glow · core
  rays?: string;
  halo?: string;
  sparks?: number; // sparkles outside the stone
  sparkC?: string;
};

const SILVER = { c: ['#ffffff', '#c3cde6'] as [string, string], line: '#6f7ea8' };
const GOLD = { c: ['#fffbe6', '#f2c14a'] as [string, string], line: '#a8740c' };
const LOOKS: Record<TowerIconFloor, Look> = {
  10: { body: ['#9aa6c0', '#3b4766', '#121829'], rim: '#0b0f1c', stars: 3, starC: '#ffffff', sparks: 1, sparkC: '#e8eeff' },
  20: { body: ['#9cc0ff', '#2d4f98', '#0b1738'], rim: '#06102a', stars: 3, starC: '#ffffff', cons: true, sparks: 1, sparkC: '#e8eeff' },
  30: { body: ['#b4b2ff', '#3c399f', '#12103d'], rim: '#0b0a2a', stars: 4, starC: '#ffffff', moon: { kind: 'crescent', x: 77, y: 22, r: 15, ...SILVER }, sparks: 1, sparkC: '#e8eeff' },
  40: { body: ['#9fe6f0', '#1d6a88', '#06233a'], rim: '#031726', stars: 4, starC: '#fff6d6', moon: { kind: 'half', x: 77, y: 22, r: 15.5, ...GOLD }, sparks: 2, sparkC: '#fff3c4' },
  50: { body: ['#bcd6ff', '#2a5ad0', '#0a1d5c'], rim: '#06123c', stars: 5, starC: '#ffffff', glow: '#9cc8ff', moon: { kind: 'full', x: 76, y: 22, r: 16, c: ['#fffbe8', '#f0cf6e'], line: '#b8901f', halo: true }, sparks: 2, sparkC: '#ffffff' },
  60: { body: ['#e2ccff', '#7a4ad6', '#28105e'], rim: '#1a0a40', stars: 3, starC: '#ffffff', glow: '#b99cff', ring: true, bands: true, sparks: 3, sparkC: '#fff3c4' },
  70: { body: ['#d9b8ff', '#5a2aa0', '#160830'], rim: '#0e0520', stars: 6, starC: '#ffffff', glow: '#d07cff', nebula: true, sparks: 3, sparkC: '#ffd9fb' },
  80: { body: ['#8f9cff', '#262a86', '#080a26'], rim: '#04051a', stars: 6, starC: '#ffe9a6', glow: '#ffd76a', comet: true, moon: { kind: 'crescent', x: 80, y: 20, r: 13, ...GOLD }, sparks: 3, sparkC: '#fff3c4' },
  90: { body: ['#c9bdff', '#38257a', '#0b061f'], rim: '#060313', stars: 6, starC: '#ffffff', glow: '#a9c8ff', galaxy: ['#b7b0ff', '#ffffff'], halo: '#dce6ff', sparks: 4, sparkC: '#ffffff' },
  100: { body: ['#fff6d2', '#8b4fd0', '#120934'], rim: '#0c0624', stars: 6, starC: '#fff3c4', glow: '#ffd76a', galaxy: ['#ffd76a', '#fffbe6'], rays: '#ffc93c', halo: 'gs', moon: { kind: 'full', x: 80, y: 19, r: 12, c: ['#ffffff', '#ecd78f'], line: '#b8901f', halo: true }, sparks: 5, sparkC: '#ffffff' },
};

// Stars inside the stone (clear of the eyes and the gloss): x, y, size; the first `stars` are drawn.
const STARS: [number, number, number][] = [[67, 33, 3.4], [27, 64, 2.8], [44, 80, 2.2], [76, 56, 1.6], [23, 46, 1.5], [57, 87, 1.3]];
// Sparkles outside the stone.
const SPARKS: [number, number, number][] = [[12, 22, 4.4], [91, 52, 3.6], [10, 80, 3.4], [88, 88, 3], [30, 8, 2.8]];
// The Big Dipper: handle → bowl, across the lower half of the stone.
const DIPPER: [number, number][] = [[22, 58], [31, 66], [41, 70], [51, 71], [55, 82], [69, 83], [72, 71]];

function MoonArt({ m, id, crown }: { m: Moon; id: string; crown: boolean }) {
  const fill = `url(#twq${id})`;
  return (
    <g>
      {m.halo && (
        <>
          <circle cx={m.x} cy={m.y} r={m.r + 7} fill={`url(#twh${id})`} />
          <circle cx={m.x} cy={m.y} r={m.r + 3.6} fill="none" stroke={m.c[0]} strokeOpacity=".55" strokeWidth="1.2">
            {crown && <animate attributeName="stroke-opacity" values=".7;.2;.7" dur="3s" repeatCount="indefinite" />}
          </circle>
        </>
      )}
      {m.kind === 'crescent' ? (
        <path d={crescent(m.x, m.y, m.r)} fill={fill} stroke={m.line} strokeWidth="1" strokeLinejoin="round" />
      ) : (
        <>
          {m.kind === 'half' && <circle cx={m.x} cy={m.y} r={m.r} fill="#1d2a44" stroke="#3a4a6a" strokeWidth=".8" />}
          {m.kind === 'half'
            ? <path d={`M${m.x} ${m.y - m.r}A${m.r} ${m.r} 0 0 1 ${m.x} ${m.y + m.r}Z`} fill={fill} stroke={m.line} strokeWidth="1" strokeLinejoin="round" />
            : <circle cx={m.x} cy={m.y} r={m.r} fill={fill} stroke={m.line} strokeWidth="1" />}
          {/* craters */}
          <g fill="#b08a3a" opacity=".28">
            <circle cx={f1(m.x + m.r * 0.38)} cy={f1(m.y - m.r * 0.2)} r={f1(m.r * 0.2)} />
            <circle cx={f1(m.x + m.r * 0.5)} cy={f1(m.y + m.r * 0.38)} r={f1(m.r * 0.13)} />
            {m.kind === 'full' && <circle cx={f1(m.x - m.r * 0.32)} cy={f1(m.y - m.r * 0.42)} r={f1(m.r * 0.14)} />}
          </g>
        </>
      )}
    </g>
  );
}

/** The planet ring of tw-60; `front` draws only the half that passes in front of the stone. */
function Ring({ id, front }: { id: string; front: boolean }) {
  const rx = 47, ry = 11.5, y = 59;
  const d = `M${CX - rx} ${y}A${rx} ${ry} 0 0 ${front ? 0 : 1} ${CX + rx} ${y}`;
  return (
    <g transform={`rotate(-16 ${CX} ${y})`} fill="none">
      <path d={d} stroke="#2a1660" strokeOpacity=".55" strokeWidth="7" />
      <path d={d} stroke={`url(#twr${id})`} strokeWidth="5" />
      <path d={d} stroke="#ffffff" strokeOpacity=".7" strokeWidth=".8" />
      {front && <circle cx={f1(CX + rx * 0.82)} cy={f1(y + ry * 0.57)} r="3.4" fill="#f6f0ff" stroke="#4a2a8a" strokeWidth=".9" />}
    </g>
  );
}

export function TowerIconStone({ id, name, size, floor }: { id: string; name: string; size: number; floor: TowerIconFloor }) {
  const k = LOOKS[floor];
  const crown = floor === 100;
  const [hi, mid, lo] = k.body;
  const eyeY = f1(CY - R * 0.38), eyeW = f1(R * 0.2), eyeH = f1(R * 0.37);
  const eyes = [f1(CX - R * 0.33), f1(CX + R * 0.13)];
  const sparkEls: ReactNode[] = SPARKS.slice(0, k.sparks ?? 0).map(([x, y, s], i) => (
    <path key={i} d={spark(x, y, s)} fill={k.sparkC} stroke={k.rim} strokeOpacity=".45" strokeWidth=".6" opacity=".95">
      {crown && <animate attributeName="opacity" values=".95;.15;.95" dur="2.6s" begin={`${f1(i * 0.55)}s`} repeatCount="indefinite" />}
    </path>
  ));
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <radialGradient id={`twb${id}`} cx={crown ? '50%' : '35%'} cy={crown ? '60%' : '30%'} r={crown ? '60%' : '78%'}>
          <stop offset="0%" stopColor={hi} /><stop offset={crown ? '30%' : '50%'} stopColor={mid} /><stop offset="100%" stopColor={lo} />
        </radialGradient>
        <radialGradient id={`twv${id}`} cx="42%" cy="36%" r="66%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity=".18" /><stop offset="55%" stopColor="#ffffff" stopOpacity="0" /><stop offset="88%" stopColor="#000000" stopOpacity=".15" /><stop offset="100%" stopColor="#000000" stopOpacity=".45" />
        </radialGradient>
        <clipPath id={`twc${id}`}><circle cx={CX} cy={CY} r={R} /></clipPath>
        {k.glow && (
          <radialGradient id={`twg${id}`}><stop offset="45%" stopColor={k.glow} stopOpacity=".5" /><stop offset="100%" stopColor={k.glow} stopOpacity="0" /></radialGradient>
        )}
        {k.moon && (
          <>
            <linearGradient id={`twq${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor={k.moon.c[0]} /><stop offset="100%" stopColor={k.moon.c[1]} /></linearGradient>
            <radialGradient id={`twh${id}`}><stop offset="50%" stopColor={k.moon.c[0]} stopOpacity=".6" /><stop offset="100%" stopColor={k.moon.c[0]} stopOpacity="0" /></radialGradient>
          </>
        )}
        {k.ring && (
          <linearGradient id={`twr${id}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#e3e9f7" /><stop offset="35%" stopColor="#ffe08a" /><stop offset="65%" stopColor="#ffffff" /><stop offset="100%" stopColor="#d9a520" />
          </linearGradient>
        )}
        {k.halo === 'gs' && (
          <linearGradient id={`tws${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#fff3b0" /><stop offset="50%" stopColor="#e6ecf8" /><stop offset="100%" stopColor="#ffc93c" /></linearGradient>
        )}
        {k.nebula && (
          <>
            <radialGradient id={`twn1${id}`}><stop offset="0%" stopColor="#ff6fd0" stopOpacity=".85" /><stop offset="100%" stopColor="#ff6fd0" stopOpacity="0" /></radialGradient>
            <radialGradient id={`twn2${id}`}><stop offset="0%" stopColor="#56c8ff" stopOpacity=".75" /><stop offset="100%" stopColor="#56c8ff" stopOpacity="0" /></radialGradient>
          </>
        )}
        {k.galaxy && (
          <radialGradient id={`twy${id}`}><stop offset="0%" stopColor={k.galaxy[1]} stopOpacity=".95" /><stop offset="35%" stopColor={k.galaxy[0]} stopOpacity=".55" /><stop offset="100%" stopColor={k.galaxy[0]} stopOpacity="0" /></radialGradient>
        )}
        {k.comet && (
          <linearGradient id={`twt${id}`} gradientUnits="userSpaceOnUse" x1="27" y1="31" x2="2" y2="4"><stop offset="0%" stopColor="#fff3b8" /><stop offset="45%" stopColor="#ffc93c" stopOpacity=".7" /><stop offset="100%" stopColor="#ffc93c" stopOpacity="0" /></linearGradient>
        )}
      </defs>

      {/* the sky round the stone: glow, rays, halo, the moon and the far half of a ring */}
      {k.glow && <circle cx={CX} cy={CY} r={R + 14} fill={`url(#twg${id})`} />}
      {k.rays && (
        <path d={RAYS_16} fill={k.rays} opacity=".6">
          {crown && <animateTransform attributeName="transform" type="rotate" from={`0 ${CX} ${CY}`} to={`360 ${CX} ${CY}`} dur="40s" repeatCount="indefinite" />}
        </path>
      )}
      {k.halo && <circle cx={CX} cy={CY} r={R + 4.5} fill="none" stroke={k.halo === 'gs' ? `url(#tws${id})` : k.halo} strokeWidth={crown ? 2.4 : 1.8} strokeOpacity=".85" />}
      {k.moon && <MoonArt m={k.moon} id={id} crown={crown} />}
      {k.ring && <Ring id={id} front={false} />}

      <circle cx={CX} cy={CY + 3} r={R} fill="rgba(0,0,0,.28)" />
      <circle cx={CX} cy={CY} r={R} fill={`url(#twb${id})`} stroke={k.rim} strokeWidth="2" />
      <g clipPath={`url(#twc${id})`}>
        {k.bands && (
          <g transform={`rotate(-16 ${CX} ${CY})`} fill="#ffffff">
            <rect x="10" y="36" width="80" height="5" opacity=".13" /><rect x="10" y="66" width="80" height="7" opacity=".16" /><rect x="10" y="80" width="80" height="4" opacity=".12" />
            <rect x="10" y="60" width="80" height="2.4" fill="#1a0a40" opacity=".3" />
          </g>
        )}
        {k.nebula && (
          <>
            <ellipse cx="34" cy="70" rx="22" ry="15" fill={`url(#twn1${id})`} transform="rotate(-25 34 70)" />
            <ellipse cx="68" cy="44" rx="20" ry="13" fill={`url(#twn2${id})`} transform="rotate(-30 68 44)" />
            <ellipse cx="64" cy="80" rx="16" ry="9" fill={`url(#twn1${id})`} opacity=".6" />
          </>
        )}
        {k.galaxy && (
          <g>
            <ellipse cx={CX} cy={GY} rx={crown ? 34 : 30} ry={crown ? 21 : 17} fill={`url(#twy${id})`} transform={`rotate(-22 ${CX} ${GY})`} />
            {(crown ? ARMS_4 : ARMS_2).map((d, i) => (
              <g key={i} fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d={d} stroke={crown && i % 2 ? '#dfe6f5' : k.galaxy![0]} strokeOpacity=".4" strokeWidth={i < 2 ? 5.5 : 4} />
                <path d={d} stroke={crown && i % 2 ? '#ffffff' : k.galaxy![1]} strokeOpacity=".85" strokeWidth={i < 2 ? 1.5 : 1.1} />
              </g>
            ))}
          </g>
        )}
        {k.cons && (
          <>
            <path d={DIPPER.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('') + `L${DIPPER[3][0]} ${DIPPER[3][1]}`} fill="none" stroke="#dfe8ff" strokeOpacity=".75" strokeWidth="1.2" strokeLinejoin="round" />
            {DIPPER.map(([x, y], i) => <path key={i} d={spark(x, y, i === 3 || i === 6 ? 3.4 : 2.6)} fill="#ffffff" />)}
          </>
        )}
        {STARS.slice(0, k.stars).map(([x, y, s], i) => (s >= 2 ? <path key={i} d={spark(x, y, s)} fill={k.starC} /> : <circle key={i} cx={x} cy={y} r={f1(s * 0.6)} fill={k.starC} opacity=".9" />))}
        {/* the tower: a small silhouette standing in the lower right, one window lit */}
        <path d="M63 92V74L64.5 72.5V68H66V64.5L68 58.5L70 64.5H71.5V68H73V72.5L74.5 74V92Z" fill={k.rim} opacity=".55" />
        <rect x="67.3" y="66.2" width="1.6" height="2.6" rx=".8" fill="#ffe7a0" />
      </g>
      <circle cx={CX} cy={CY} r={R} fill={`url(#twv${id})`} />
      <ellipse cx="38" cy={CY - 20} rx="10" ry="4.4" fill="#ffffff" opacity=".4" transform={`rotate(-30 38 ${CY - 20})`} />
      {eyes.map((x) => <rect key={x} x={x} y={eyeY} width={eyeW} height={eyeH} rx={f1(eyeW / 2)} fill="#ffffff" />)}

      {k.ring && <Ring id={id} front />}
      {crown && (
        // a small planet riding the halo, its orbit
        <g transform={`rotate(-130 ${CX} ${CY})`}>
          <circle cx={CX + R + 4.5} cy={CY} r="4" fill="#9fe0ff" stroke="#1b4f86" strokeWidth="1" />
          <path d={`M${CX + R + 1.5} ${CY - 1.4}a3 3 0 0 1 4 -1.6`} fill="none" stroke="#ffffff" strokeOpacity=".8" strokeWidth=".9" strokeLinecap="round" />
          <animateTransform attributeName="transform" type="rotate" from={`-130 ${CX} ${CY}`} to={`230 ${CX} ${CY}`} dur="24s" repeatCount="indefinite" />
        </g>
      )}
      {k.comet && (
        <g>
          <path d={COMET} fill={`url(#twt${id})`} />
          <circle cx="27" cy="31" r="6" fill="#ffd76a" opacity=".35" />
          <path d={spark(27, 31, 6.4)} fill="#fff6c8" stroke="#d9901c" strokeWidth=".6" />
        </g>
      )}
      {sparkEls}
    </svg>
  );
}
