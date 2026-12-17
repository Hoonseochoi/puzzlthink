/**
 * 퍼즐의 탑 profile icons (tw-10 … tw-100), one per ten floors cleared. The site's stone family, like the #1 crowns
 * (CrownIcons) and the 퍼즐 크라임 / 초이스 홀덤 sets: a round glossy stone with its two eyes, and the set's trait planted
 * in it — here a tower. A faint tower is inlaid in the stone's body with its floors as bands, and its spire rises out
 * of the top of the stone (drawn behind the body, so the stone is the tower's heart). The ten tiers grow from plain
 * to brilliant: the spire gets taller, the stone and metal richer, and ornaments are added on the way up.
 *
 * tw-10   「첫 계단」     a slate stone, a short grey stone spire with a dark window
 * tw-20   「청동 회랑」   a bronze stone, a bronze spire
 * tw-30   「은빛 망루」   a silver stone, a silver spire with a small white light at the tip
 * tw-40   「비취 첨탑」   a jade stone, a jade spire with a lit window and a green beacon
 * tw-50   「청옥의 층계」 a sapphire stone, a silver spire flanked by two pinnacles, a blue beacon, a spark
 * tw-60   「자수정 누각」 an amethyst stone, a violet spire and pinnacles, a soft violet glow, two sparks
 * tw-70   「황금 첨탑」   a gold stone, a gold spire with a ruby in its turret, gold glow
 * tw-80   「빛나는 탑」   a ruby stone, a gold spire with gems on every pinnacle, gold light rays behind
 * tw-90   「하늘에 닿은 탑」 a diamond-white stone, a platinum spire, light rays, a halo ring, gems
 * tw-100  「정상의 등불」 a luminous crystal-gold stone with a prism sheen, a two-stage ornate gold spire with a
 *          glowing star beacon (pulsing), jewelled pinnacles, a prism halo, slowly turning rays and twinkling sparks
 * Never a medal, seal or emblem. Drawn in the 100×100 box shared by every stone icon (body centre 64, radius 31, so
 * the spire has room above it); gradient ids are suffixed with the instance `id`.
 */
import type { ReactNode } from 'react';

export const TOWER_ICON_FLOORS = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100] as const;
export type TowerIconFloor = (typeof TOWER_ICON_FLOORS)[number];
export const isTowerIconFloor = (n: number): n is TowerIconFloor => (TOWER_ICON_FLOORS as readonly number[]).includes(n);
/** The Icons message key of a tier's name ('ptower_10'). */
export const towerIconNameKey = (floor: TowerIconFloor) => `ptower_${floor}`;

const CX = 50, CY = 64, R = 31, TOP = CY - R;
const f1 = (n: number) => Math.round(n * 10) / 10;
const spark = (x: number, y: number, s: number) => `M${x} ${y - s}L${f1(x + s * 0.28)} ${f1(y - s * 0.28)}L${x + s} ${y}L${f1(x + s * 0.28)} ${f1(y + s * 0.28)}L${x} ${y + s}L${f1(x - s * 0.28)} ${f1(y + s * 0.28)}L${x - s} ${y}L${f1(x - s * 0.28)} ${f1(y - s * 0.28)}Z`;
const gem = (x: number, y: number, s: number) => `M${x} ${f1(y - s)}L${f1(x + s * 0.72)} ${y}L${x} ${f1(y + s)}L${f1(x - s * 0.72)} ${y}Z`;
/** Light rays round the stone: `n` thin wedges from r0 to r1. */
const rays = (n: number, r0: number, r1: number, half = 3.2) => {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 360 - 90, p = (deg: number, r: number) => `${f1(CX + r * Math.cos((deg * Math.PI) / 180))} ${f1(CY + r * Math.sin((deg * Math.PI) / 180))}`;
    d += `M${p(a - half, r0)}L${p(a, r1)}L${p(a + half, r0)}Z`;
  }
  return d;
};
const RAYS_12 = rays(12, R + 3, R + 14);
const RAYS_16 = rays(16, R + 3, R + 16, 2.8);

type Look = {
  body: [string, string, string]; // stone highlight · mid · shadow
  rim: string;
  eye: string;
  metal: [string, string, string]; // the spire's metal
  line: string; // the spire's outline
  h: number; // spire height above the stone's top
  w: number; // turret width
  bands: number; // floors inlaid in the stone
  inlay: string; // the inlaid tower's colour
  window?: 'dark' | 'lit';
  beacon?: string;
  pinnacles?: boolean;
  gem?: string; // a jewel in the turret (and on the pinnacles from 80F)
  glow?: string;
  rays?: string;
  halo?: string;
  sparks?: number;
};

const SPARKS: [number, number, number][] = [[85, 30, 5], [15, 40, 4], [88, 80, 3.4], [12, 86, 3]];

const LOOKS: Record<TowerIconFloor, Look> = {
  10: { body: ['#dfe4ea', '#8a95a6', '#434b58'], rim: '#2c333d', eye: '#ffffff', metal: ['#eef0f3', '#a7adb7', '#5d636d'], line: '#2c333d', h: 15, w: 14, bands: 3, inlay: '#ffffff', window: 'dark' },
  20: { body: ['#ffdcbe', '#c98448', '#6e3b14'], rim: '#4a250a', eye: '#ffffff', metal: ['#ffe6cc', '#d38a4c', '#7a4418'], line: '#4a250a', h: 17, w: 14, bands: 4, inlay: '#ffe6cc', window: 'dark' },
  30: { body: ['#ffffff', '#c7cfdb', '#6f7a8c'], rim: '#3d4656', eye: '#1e2430', metal: ['#ffffff', '#d5dce8', '#6d788b'], line: '#353d4c', h: 19, w: 14.5, bands: 4, inlay: '#ffffff', window: 'dark', beacon: '#ffffff' },
  40: { body: ['#d6ffea', '#36c48a', '#0d5e3e'], rim: '#073a26', eye: '#ffffff', metal: ['#eafff4', '#5fdca4', '#0f6b45'], line: '#083d27', h: 21, w: 15, bands: 5, inlay: '#eafff4', window: 'lit', beacon: '#b6ffd9' },
  50: { body: ['#d2e2ff', '#3f6fe0', '#122a70'], rim: '#0b1c4c', eye: '#ffffff', metal: ['#ffffff', '#d5dce8', '#6d788b'], line: '#1b2a52', h: 22, w: 15, bands: 5, inlay: '#d2e2ff', window: 'lit', beacon: '#9fd0ff', pinnacles: true, sparks: 1 },
  60: { body: ['#f0e4ff', '#9a5cf0', '#3a1782'], rim: '#271058', eye: '#ffffff', metal: ['#f6eeff', '#c2a2ff', '#53309e'], line: '#2a1460', h: 23, w: 15.5, bands: 6, inlay: '#f0e4ff', window: 'lit', beacon: '#efe4ff', pinnacles: true, glow: '#b48cff', sparks: 2 },
  70: { body: ['#fff6c4', '#f2c53d', '#9c6c0a'], rim: '#6a4705', eye: '#3b2604', metal: ['#fffbe0', '#f6cd45', '#a8740c'], line: '#5e3d04', h: 24, w: 16, bands: 6, inlay: '#fffbe0', window: 'lit', beacon: '#fff3b8', pinnacles: true, gem: '#ff4d6d', glow: '#ffd76a', sparks: 2 },
  80: { body: ['#ffd6dc', '#e0263f', '#5e0513'], rim: '#3e030c', eye: '#ffffff', metal: ['#fffbe0', '#f6cd45', '#a8740c'], line: '#5e3d04', h: 25, w: 16, bands: 7, inlay: '#ffe08a', window: 'lit', beacon: '#fff3b8', pinnacles: true, gem: '#7fe8ff', glow: '#ff6b7f', rays: '#ffb43a', sparks: 3 },
  90: { body: ['#ffffff', '#cdeeff', '#4f7cc0'], rim: '#1f3c66', eye: '#13243a', metal: ['#ffffff', '#e2ebf6', '#7d8aa0'], line: '#2a3a55', h: 26, w: 16.5, bands: 7, inlay: '#ffffff', window: 'lit', beacon: '#ffffff', pinnacles: true, gem: '#ff9ad5', glow: '#9fe6ff', rays: '#bfefff', halo: '#8fdcff', sparks: 3 },
  100: { body: ['#fffdf0', '#ffd860', '#b57a0c'], rim: '#6a4705', eye: '#3b2604', metal: ['#fffbe0', '#ffd64a', '#a8740c'], line: '#5e3d04', h: 27, w: 20, bands: 8, inlay: '#ffffff', window: 'lit', beacon: '#fffbe6', pinnacles: true, gem: '#7cf3ff', glow: '#ffd76a', rays: '#ffc21f', halo: 'prism', sparks: 4 },
};

/** A small pinnacle on the stone's shoulder at x (behind the body). */
function Pinnacle({ x, metal, line, tip, s = 1 }: { x: number; metal: string; line: string; tip?: string; s?: number }) {
  const y = f1(CY - Math.sqrt(R * R - (x - CX) ** 2));
  return (
    <g transform={s === 1 ? undefined : `translate(${f1(x * (1 - s))} ${f1(y * (1 - s))}) scale(${s})`}>
      <rect x={x - 2.6} y={y - 6} width="5.2" height="9" fill={metal} stroke={line} strokeWidth="1.2" />
      <path d={`M${x - 3.6} ${y - 5.6}L${x} ${y - 14}L${x + 3.6} ${y - 5.6}Z`} fill={metal} stroke={line} strokeWidth="1.2" strokeLinejoin="round" />
      {tip && <path d={gem(x, y - 15.4, 2.2)} fill={tip} stroke="#ffffff" strokeWidth=".7" />}
    </g>
  );
}

/** The spire: turret, cornice, roof and the beacon at its tip; 100F has two turret stages. */
function Spire({ k, metal, crown }: { k: Look; metal: string; crown: boolean }) {
  const yB = TOP + 6, tip = TOP - k.h;
  // 100F: a wide lower stage, a narrower upper one.
  const stages: [number, number, number][] = crown ? [[k.w, yB, TOP - 8], [k.w - 7, TOP - 8, TOP - 17]] : [[k.w, yB, f1(TOP - k.h * 0.42)]];
  const [topW, , yT] = stages[stages.length - 1];
  const half = topW / 2 + 1.4;
  return (
    <g>
      {stages.map(([w, y0, y1], i) => (
        <g key={i}>
          <rect x={CX - w / 2} y={y1} width={w} height={y0 - y1} fill={metal} stroke={k.line} strokeWidth="1.5" />
          <rect x={CX - w / 2 - 1.8} y={y1 - 1.6} width={w + 3.6} height="3.2" rx="1" fill={metal} stroke={k.line} strokeWidth="1.3" />
        </g>
      ))}
      {crown && <path d={gem(CX, TOP - 1.4, 2.8)} fill={k.gem} stroke="#ffffff" strokeWidth=".8" />}
      {/* the window (or the jewel) just under the top cornice */}
      {k.gem && !crown ? (
        <path d={gem(CX, yT + 4.4, 2.6)} fill={k.gem} stroke="#ffffff" strokeWidth=".8" />
      ) : (
        <rect x={CX - 1.5} y={yT + 2.4} width="3" height={crown ? 4 : Math.min(5, k.h * 0.42 - 0.6)} rx="1.5" fill={k.window === 'lit' ? '#fff3b0' : '#1a1d24'} fillOpacity={k.window === 'lit' ? 1 : 0.75} />
      )}
      <path d={`M${CX - half} ${yT - 1.6}L${CX} ${tip}L${CX + half} ${yT - 1.6}Z`} fill={metal} stroke={k.line} strokeWidth="1.5" strokeLinejoin="round" />
      <path d={`M${CX - 1} ${tip + 3}L${CX - half + 2.6} ${yT - 2.6}`} stroke="#ffffff" strokeOpacity=".7" strokeWidth="1" strokeLinecap="round" />
      {!k.beacon && <circle cx={CX} cy={tip} r="1.7" fill={metal} stroke={k.line} strokeWidth="1.1" />}
    </g>
  );
}

function Beacon({ k, crown }: { k: Look; crown: boolean }) {
  const y = TOP - k.h - (crown ? 3 : 1.6);
  const big = k.rays || crown;
  return (
    <g>
      <circle cx={CX} cy={y} r={big ? 7 : 5} fill={k.beacon} opacity=".35">
        {crown && <animate attributeName="r" values="6;9;6" dur="2.4s" repeatCount="indefinite" />}
        {crown && <animate attributeName="opacity" values=".55;.2;.55" dur="2.4s" repeatCount="indefinite" />}
      </circle>
      {crown
        ? <path d={spark(CX, y, 5.2)} fill={k.beacon} stroke="#d9901c" strokeWidth=".8" />
        : <circle cx={CX} cy={y} r={big ? 2.8 : 2.2} fill={k.beacon} stroke={k.line} strokeWidth=".8" />}
    </g>
  );
}

export function TowerIconStone({ id, name, size, floor }: { id: string; name: string; size: number; floor: TowerIconFloor }) {
  const k = LOOKS[floor];
  const crown = floor === 100;
  const [hi, mid, lo] = k.body;
  const metal = `url(#twm${id})`;
  const bot = CY + R, ws = k.w + 4;
  const gap = (bot - TOP) / (k.bands + 1);
  let bands = '';
  for (let i = 1; i <= k.bands; i++) { const y = f1(TOP + gap * i); bands += `M${CX - ws / 2 - 4} ${y}H${CX + ws / 2 + 4}`; }
  const halo = k.halo === 'prism' ? `url(#twp${id})` : k.halo;
  const sparkEls: ReactNode[] = SPARKS.slice(0, k.sparks ?? 0).map(([x, y, s], i) => (
    <path key={i} d={spark(x, y, s)} fill="#ffffff" stroke={k.line} strokeWidth=".6" opacity=".95">
      {crown && <animate attributeName="opacity" values=".95;.25;.95" dur="2.6s" begin={`${i * 0.65}s`} repeatCount="indefinite" />}
    </path>
  ));
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <radialGradient id={`twb${id}`} cx="35%" cy="30%" r="78%"><stop offset="0%" stopColor={hi} /><stop offset="50%" stopColor={mid} /><stop offset="100%" stopColor={lo} /></radialGradient>
        <linearGradient id={`twm${id}`} x1="0" y1="0" x2="1" y2=".4"><stop offset="0%" stopColor={k.metal[0]} /><stop offset="45%" stopColor={k.metal[1]} /><stop offset="100%" stopColor={k.metal[2]} /></linearGradient>
        <clipPath id={`twc${id}`}><circle cx={CX} cy={CY} r={R} /></clipPath>
        {crown && (
          <linearGradient id={`twp${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff9ad5" /><stop offset="28%" stopColor="#ffe680" /><stop offset="52%" stopColor="#8ff5d2" /><stop offset="76%" stopColor="#8ec5ff" /><stop offset="100%" stopColor="#c9a2ff" />
          </linearGradient>
        )}
      </defs>
      {k.glow && <circle cx={CX} cy={CY - 4} r={R + 10} fill={k.glow} opacity={k.rays ? 0.22 : 0.16} />}
      {k.rays && (
        <path d={crown ? RAYS_16 : RAYS_12} fill={k.rays} opacity={crown ? 0.6 : 0.5}>
          {crown && <animateTransform attributeName="transform" type="rotate" from={`0 ${CX} ${CY}`} to={`360 ${CX} ${CY}`} dur="40s" repeatCount="indefinite" />}
        </path>
      )}
      {halo && <circle cx={CX} cy={CY} r={R + 6} fill="none" stroke={halo} strokeWidth={crown ? 3.2 : 2.4} strokeOpacity={crown ? 0.9 : 0.7} />}

      {/* the spire and pinnacles rise from behind the stone */}
      {crown && <><Pinnacle x={CX - 26} metal={metal} line={k.line} tip={k.gem} s={0.8} /><Pinnacle x={CX + 26} metal={metal} line={k.line} tip={k.gem} s={0.8} /></>}
      {k.pinnacles && <><Pinnacle x={CX - 18} metal={metal} line={k.line} tip={floor >= 80 ? k.gem : undefined} /><Pinnacle x={CX + 18} metal={metal} line={k.line} tip={floor >= 80 ? k.gem : undefined} /></>}
      <Spire k={k} metal={metal} crown={crown} />
      {k.beacon && <Beacon k={k} crown={crown} />}

      <circle cx={CX} cy={CY + 3} r={R} fill="rgba(0,0,0,.24)" />
      <circle cx={CX} cy={CY} r={R} fill={`url(#twb${id})`} stroke={k.rim} strokeWidth="2.2" />
      <g clipPath={`url(#twc${id})`}>
        {/* the tower inlaid in the body, its floors as bands */}
        <path d={`M${CX - ws / 2 - 4} ${bot}L${CX - ws / 2} ${TOP}H${CX + ws / 2}L${CX + ws / 2 + 4} ${bot}Z`} fill={k.inlay} opacity=".16" />
        <path d={bands} stroke={k.inlay} strokeOpacity=".38" strokeWidth="1.1" />
        {crown && <path d={`M${CX - 30} ${bot}L${CX + 6} ${TOP}H${CX + 22}L${CX - 14} ${bot}Z`} fill={`url(#twp${id})`} opacity=".2" />}
      </g>
      <ellipse cx="38" cy={CY - 19} rx="10" ry="4.6" fill="#ffffff" opacity=".55" transform={`rotate(-28 38 ${CY - 19})`} />
      <rect x={CX - R * 0.33} y={CY - R * 0.38} width={R * 0.2} height={R * 0.37} rx={R * 0.1} fill={k.eye} />
      <rect x={CX + R * 0.13} y={CY - R * 0.38} width={R * 0.2} height={R * 0.37} rx={R * 0.1} fill={k.eye} />
      {sparkEls}
    </svg>
  );
}
