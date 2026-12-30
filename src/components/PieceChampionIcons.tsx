/**
 * w{week}-{place} from 7W on: the 피스 경쟁전 champions' second series (1W–6W keep the jewels in StoneAvatar, as they were won).
 * The house go stone with this race's own trait: the 피스, a gold zigzag, is bent round the stone as its rim and stands on it as
 * a crown, a hump for each step of the podium (1st three humps with a jewel in each and light behind, 2nd two, 3rd one).
 * Metal tells the place (gold, platinum, copper), the stone's own picture tells the edition, and the plate under it the week.
 * Four editions, one a week in turn: 은하, 불꽃, 바다, 숲. 100×100 box like every stone; gradient ids carry the instance `id`.
 */
import type { ReactNode } from 'react';

export const SERIES2_FROM = 7;
const EDITION_COUNT = 4;
/** Which edition a week of the second series wears, or null for the first series (1W–6W). */
export const series2Edition = (week: number) => (week >= SERIES2_FROM ? (week - SERIES2_FROM) % EDITION_COUNT : null);

type Place = 1 | 2 | 3;
const CX = 50, CY = 57;
const n = (v: number) => Math.round(v * 100) / 100;
const pt = (r: number, deg: number) => { const a = (deg * Math.PI) / 180; return `${n(CX + Math.cos(a) * r)} ${n(CY + Math.sin(a) * r)}`; };
const stops = (c: readonly string[]) => c.map((v, i) => <stop key={i} offset={i / (c.length - 1)} stopColor={v} />);
const spark = (x: number, y: number, r: number) => `M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`;

/** The 피스 zigzag wrapped round the stone: `teeth` humps between the radii `a` and `b`. */
function meander(teeth: number, a: number, b: number) {
  const step = 360 / teeth;
  let d = '';
  for (let i = 0; i < teeth; i++) {
    const s = -90 - step / 4 + i * step, e = s + step / 2, f = s + step;
    d += `${i ? 'L' : 'M'}${pt(a, s)} L${pt(b, s)} A${b} ${b} 0 0 1 ${pt(b, e)} L${pt(a, e)} A${a} ${a} 0 0 1 ${pt(a, f)} `;
  }
  return `${d}Z`;
}
const RIM = { 1: meander(18, 35.9, 38.9), 2: meander(16, 35.9, 38.9), 3: meander(14, 35.9, 38.9) } as const;

const METAL: Record<Place, { c: readonly string[]; line: string; hi: string; gem: readonly string[] }> = {
  1: { c: ['#fffbd9', '#ffd84a', '#e79a12', '#a55c00', '#ffd766'], line: '#472300', hi: '#fffbe6', gem: ['#ffc2cf', '#f5234c', '#7c0021'] },
  2: { c: ['#ffffff', '#dfe8f5', '#93a4bd', '#55647d', '#e8f0fb'], line: '#1c2638', hi: '#ffffff', gem: ['#d3f3ff', '#2f8cff', '#0b2f86'] },
  3: { c: ['#ffe9d2', '#f3a366', '#bf6630', '#74300f', '#f8b27c'], line: '#36130a', hi: '#fff1e2', gem: ['#d9ffe6', '#1fb871', '#075232'] },
};
/** The crowns: the same zigzag standing up. [path, jewels: x, y, size]. */
const CROWN: Record<Place, { d: string; gems: readonly (readonly [number, number, number])[]; w: number }> = {
  1: { d: 'M23.5 28.5 V9.5 H36 V22.5 H42 V1.5 H58 V22.5 H64 V9.5 H76.5 V28.5', gems: [[29.8, 18.4, 3.5], [50, 13, 5.4], [70.2, 18.4, 3.5]], w: 5.2 },
  2: { d: 'M31 27.5 V7.5 H45.4 V21 H54.6 V7.5 H69 V27.5', gems: [[38.2, 17, 3.8], [61.8, 17, 3.8]], w: 5 },
  3: { d: 'M34 27 V20 H42 V6 H58 V20 H66 V27', gems: [[50, 16.4, 4.6]], w: 4.8 },
};
const jewel = (x: number, y: number, r: number) => `M${x} ${y - r * 1.2} L${n(x + r)} ${y} L${x} ${n(y + r * 1.2)} L${n(x - r)} ${y} Z`;

type Look = { body: readonly [string, string, string, string]; eye: string; eyeLine?: string; glow: readonly [string, string]; art: (u: string) => ReactNode; shine?: number };

// Every picture is drawn over the stone's own shading and clipped to it (radius 33 round 50,57); the eyes sit at about y 45–58.
const LOOKS: Record<Place, Look>[] = [
  // ── 은하: 은하수 · 보름달 · 화성 ──
  {
    1: {
      body: ['#9a7bff', '#4322a8', '#170a52', '#050216'], eye: '#ffffff', eyeLine: '#1b0b56', glow: ['#b48cff', '#45c8ff'],
      art: (u) => <>
        <defs>
          <linearGradient id={`${u}mw`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5a8cff" stopOpacity="0" /><stop offset=".28" stopColor="#7fd4ff" stopOpacity=".6" /><stop offset=".5" stopColor="#ffd9f6" stopOpacity=".95" /><stop offset=".72" stopColor="#ff6fd0" stopOpacity=".6" /><stop offset="1" stopColor="#8a4dff" stopOpacity="0" /></linearGradient>
          <radialGradient id={`${u}core`}><stop offset="0" stopColor="#fff" /><stop offset=".3" stopColor="#ffedb8" stopOpacity=".95" /><stop offset="1" stopColor="#ff8fd6" stopOpacity="0" /></radialGradient>
        </defs>
        <g transform="rotate(-38 50 57)">
          <path d="M10 48 Q30 40 50 46 T92 44 V74 Q70 80 50 73 T10 76 Z" fill={`url(#${u}mw)`} />
          <path d="M14 62 Q26 56 36 61 T58 60 T88 63" fill="none" stroke="#2a0f6b" strokeWidth="2.6" strokeLinecap="round" opacity=".55" /><path d="M20 67 Q32 63 42 67 M60 55 Q70 52 80 56" fill="none" stroke="#2a0f6b" strokeWidth="1.8" strokeLinecap="round" opacity=".45" />
          <ellipse cx="29" cy="61" rx="15" ry="9" fill={`url(#${u}core)`} />
        </g>
        <g fill="#fff">{[[24, 45, 1.2], [38, 33, 1], [47, 37, .8], [77, 62, 1.2], [70, 72, 1], [62, 82, 1.2], [78, 52, .9], [56, 76, .8], [30, 56, .9], [66, 64, .8], [72, 40, 1]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} />)}</g>
        <path d={spark(71, 78, 4.4)} fill="#fff" /><path d={spark(76, 42, 3.4)} fill="#fff6d0" />
      </>,
    },
    2: {
      body: ['#ffffff', '#e9ecf4', '#aab3c8', '#5d6884'], eye: '#1c2540', glow: ['#dfeaff', '#8fb4ff'], shine: .75,
      art: () => <>
        <path d="M60 24 A34 34 0 0 1 60 90 A44 44 0 0 0 60 24 Z" fill="#48557a" opacity=".42" />
        {[[31, 73, 6.4], [47, 81, 4.4], [66, 71, 7.4], [71, 42, 4.6], [27, 57, 3], [56, 33, 3.4], [58, 85, 2.6], [38, 36, 2.4], [77, 57, 2.6]].map(([x, y, r]) => <g key={x}><circle cx={x} cy={y} r={r} fill="#8f9ab5" /><circle cx={x + r * .16} cy={y + r * .2} r={r * .82} fill="#c3cad9" /><path d={`M${n(x - r * .7)} ${n(y + r * .7)} A${r} ${r} 0 0 0 ${n(x + r)} ${y}`} fill="none" stroke="#fff" strokeWidth=".9" opacity=".9" /></g>)}
      </>,
    },
    3: {
      body: ['#ffc89a', '#e2703a', '#97331a', '#3d0f0a'], eye: '#ffffff', eyeLine: '#57180d', glow: ['#ff9a5c', '#ff5a3c'],
      art: () => <>
        <g fill="none" strokeLinecap="round">
          <path d="M14 38 Q36 31 54 37 T88 33" stroke="#ffd9ae" strokeWidth="3.4" opacity=".55" />
          <path d="M12 64 Q32 59 48 65 T90 61" stroke="#7a2312" strokeWidth="4.6" opacity=".55" />
          <path d="M14 72 Q34 67 54 73 T90 69" stroke="#ffbf8a" strokeWidth="3" opacity=".7" />
          <path d="M20 81 Q40 76 58 81 T86 78" stroke="#6b1c0e" strokeWidth="4" opacity=".5" />
        </g>
        <path d="M36 92 Q50 82 64 92 Z" fill="#fff3e6" /><path d="M42 24 Q50 30 58 24 Z" fill="#fff3e6" opacity=".9" />
        <circle cx="70" cy="72" r="5" fill="#6b1c0e" opacity=".75" /><circle cx="70.8" cy="72.8" r="3.8" fill="#c4562c" /><circle cx="29" cy="76" r="3.2" fill="#6b1c0e" opacity=".7" /><circle cx="29.5" cy="76.5" r="2.3" fill="#d2683a" />
      </>,
    },
  },
  // ── 불꽃: 용암 · 번개 · 유성 ──
  {
    1: {
      body: ['#7a3524', '#3a120c', '#180503', '#050000'], eye: '#fff6cf', eyeLine: '#ff5a1f', glow: ['#ffb13c', '#ff3b1f'],
      art: () => {
        const cracks = 'M50 92 L47 80 L36 74 L30 62 L18 58 M36 74 L26 80 L22 90 M47 80 L58 74 L66 78 L76 70 L86 72 M58 74 L60 65 L72 60 L78 48 L86 46 M66 78 L68 90 M30 62 L27 48 L33 38 L28 28 M33 38 L46 34 L52 24 M46 34 L58 37 L70 33 L74 24';
        return <><path d={cracks} fill="none" stroke="#ff2a00" strokeWidth="7" strokeLinejoin="round" opacity=".5" /><path d={cracks} fill="none" stroke="#ff8a1c" strokeWidth="3.6" strokeLinejoin="round" /><path d={cracks} fill="none" stroke="#fff2a8" strokeWidth="1.4" strokeLinejoin="round" /><ellipse cx="50" cy="93" rx="26" ry="9" fill="#ffb52e" opacity=".75" /><ellipse cx="50" cy="94" rx="16" ry="5.6" fill="#fff6c8" /></>;
      },
    },
    2: {
      body: ['#a9c6ff', '#3a5fc4', '#14235f', '#050a24'], eye: '#ffffff', eyeLine: '#0b1640', glow: ['#9fe4ff', '#4a7dff'],
      art: () => <>
        <path d="M12 40 Q20 30 32 35 Q40 24 54 31 Q66 24 74 34 Q86 32 90 42 L90 20 L12 20 Z" fill="#0c1743" opacity=".62" />
        <path d="M12 38 Q20 28 32 33 Q40 22 54 29 Q66 22 74 32 Q86 30 90 40" fill="none" stroke="#c4dbff" strokeWidth="1.6" opacity=".75" />
        <path d="M56 60 L40 77 H50 L43 95 L66 71 H55 L64 60 Z" fill="#6fd8ff" stroke="#6fd8ff" strokeWidth="6" strokeLinejoin="round" opacity=".45" />
        <path d="M56 60 L40 77 H50 L43 95 L66 71 H55 L64 60 Z" fill="#fff9c9" stroke="#ffd83a" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M22 60 L28 67 L24 71 L31 80 M80 58 L74 66 L79 70 L72 79" fill="none" stroke="#bfeeff" strokeWidth="1.7" strokeLinejoin="round" opacity=".9" />
      </>,
    },
    3: {
      body: ['#8d8078', '#4b3e39', '#211815', '#0a0605'], eye: '#ffe8c2', eyeLine: '#8a2f0a', glow: ['#ffb25c', '#ff6a2a'],
      art: (u) => <>
        <defs><linearGradient id={`${u}em`} x1="0" y1="1" x2=".75" y2="0"><stop offset="0" stopColor="#fff3a8" /><stop offset=".3" stopColor="#ff8f1f" /><stop offset=".62" stopColor="#d8300c" stopOpacity=".6" /><stop offset="1" stopColor="#d8300c" stopOpacity="0" /></linearGradient></defs>
        <path d="M17 57 A33 33 0 0 0 62 88 Q44 84 36 72 Q26 68 17 57 Z" fill={`url(#${u}em)`} /><path d="M16 46 A34 34 0 0 0 78 76 Q54 82 40 66 Q26 60 24 42 Z" fill={`url(#${u}em)`} opacity=".7" />
        {[[66, 70, 5.4], [73, 47, 3.8], [55, 80, 3.2], [36, 34, 3.6], [61, 32, 2.6], [77, 60, 2.2]].map(([x, y, r]) => <g key={x}><circle cx={x} cy={y} r={r} fill="#a8948a" opacity=".55" /><ellipse cx={n(x - r * .14)} cy={n(y - r * .16)} rx={n(r * .86)} ry={n(r * .82)} fill="#1a100d" /></g>)}
        <g fill="#ffe28a"><circle cx="27" cy="66" r="1.4" /><circle cx="34" cy="78" r="1.7" /><circle cx="45" cy="86" r="1.3" /></g>
      </>,
    },
  },
  // ── 바다: 진주 · 파도 · 산호 ──
  {
    1: {
      body: ['#ffffff', '#fdf0f3', '#d9c3e2', '#8c7fae'], eye: '#3a2a52', glow: ['#ffd3ec', '#8fe9ff'], shine: 1,
      art: (u) => <>
        <defs><linearGradient id={`${u}na`} x1="0" y1="0" x2="1" y2="1">{stops(['#ffc6e6', '#fff3c4', '#b9ffe4', '#a9d4ff', '#dcbcff'])}</linearGradient></defs>
        <circle cx={CX} cy={CY} r="33" fill={`url(#${u}na)`} opacity=".55" />
        <g fill="none" strokeLinecap="round"><path d="M17 66 Q34 92 66 86" stroke="#ff9fd2" strokeWidth="5" opacity=".5" /><path d="M20 60 Q36 84 72 78" stroke="#8cf0d8" strokeWidth="4" opacity=".6" /><path d="M26 73 Q46 92 78 70" stroke="#8fc2ff" strokeWidth="4" opacity=".55" /><path d="M58 26 Q80 34 82 58" stroke="#ffffff" strokeWidth="3" opacity=".9" /></g>
        <circle cx="66" cy="72" r="4.6" fill="#fff" opacity=".85" /><circle cx="57" cy="80" r="2.4" fill="#fff" opacity=".8" />
      </>,
    },
    2: {
      body: ['#d8f7ff', '#4fb6e6', '#11599f', '#062349'], eye: '#ffffff', eyeLine: '#0a3566', glow: ['#a5efff', '#3f9cff'],
      art: () => <>
        <circle cx="68" cy="37" r="7" fill="#fff8dc" opacity=".92" />
        <path d="M14 82 Q18 60 36 59 Q50 59 52 69 Q46 64 41 68 Q38 74 46 78 Q60 82 88 66 V94 H14 Z" fill="#0b4487" />
        <path d="M14 82 Q18 60 36 59 Q50 59 52 69 Q46 64 41 68" fill="none" stroke="#ffffff" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M17 90 Q22 70 36 70 M26 92 Q30 80 40 80 Q56 88 86 73 M42 90 Q64 92 84 81" fill="none" stroke="#7fd6ff" strokeWidth="2" strokeLinecap="round" />
        <g fill="#fff"><circle cx="53" cy="72.4" r="2.3" /><circle cx="56.6" cy="67.6" r="1.6" /><circle cx="49" cy="63" r="1.9" /><circle cx="60" cy="73" r="1.2" /><circle cx="44" cy="57.6" r="1.3" /></g>
      </>,
    },
    3: {
      body: ['#ffd9cf', '#ff8876', '#c43d50', '#5a1030'], eye: '#ffffff', eyeLine: '#7a1a35', glow: ['#ffb3a0', '#ff6f8a'],
      art: () => {
        const coral = 'M36 95 V82 M36 86 L27 78 V69 M27 75 L21 70 M36 82 L42 74 V67 M42 72 L48 68 M66 95 V80 M66 88 L58 81 V74 M66 82 L74 75 V65 M74 71 L80 66 M50 96 V86 L52 80';
        return <><path d={coral} fill="none" stroke="#6d1437" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" opacity=".6" /><path d={coral} fill="none" stroke="#ffe0c9" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /><path d={coral} fill="none" stroke="#fff" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" opacity=".8" /><g fill="none" stroke="#fff" strokeWidth="1.3" opacity=".9"><circle cx="72" cy="38" r="3.4" /><circle cx="64" cy="31" r="2" /><circle cx="78" cy="47" r="1.8" /></g></>;
      },
    },
  },
  // ── 숲: 세계수 · 이슬 · 나이테 ──
  {
    1: {
      body: ['#a8ffce', '#1da866', '#07532f', '#022015'], eye: '#fffbe0', eyeLine: '#04371f', glow: ['#8dffbf', '#ffe066'],
      art: () => {
        const tree = 'M50 95 C50 86 50 80 50 68 M50 84 C44 78 34 78 28 70 M50 84 C56 78 66 78 72 70 M50 76 C45 70 38 69 35 62 M50 76 C55 70 62 69 65 62 M34 74.6 C28 75 23 73 20 67 M66 74.6 C72 75 77 73 80 67 M50 95 C44 92 38 94 32 91 M50 95 C56 92 62 94 68 91';
        return <><path d={tree} fill="none" stroke="#02301b" strokeWidth="5.4" strokeLinecap="round" opacity=".7" /><path d={tree} fill="none" stroke="#ffd84a" strokeWidth="2.6" strokeLinecap="round" /><path d={tree} fill="none" stroke="#fffbe0" strokeWidth=".8" strokeLinecap="round" />
          <g fill="#d6ff8a" stroke="#07532f" strokeWidth=".6">{[[20, 65, 3], [27, 67.6, 2.6], [35, 60.4, 2.8], [50, 65.4, 3.2], [65, 60.4, 2.8], [73, 67.6, 2.6], [80, 65, 3], [41, 68.6, 2], [59, 68.6, 2]].map(([x, y, r]) => <circle key={`${x}`} cx={x} cy={y} r={r} />)}</g>
          <g fill="#fff6a8"><circle cx="27" cy="42" r="1.3" /><circle cx="73" cy="38" r="1.5" /><circle cx="64" cy="30" r="1" /><circle cx="37" cy="32" r="1.1" /></g></>;
      },
    },
    2: {
      body: ['#effff9', '#8fdcc8', '#2c8f86', '#0b413f'], eye: '#0d3a3a', glow: ['#c4fff0', '#5cd6e8'], shine: .9,
      art: (u) => <>
        <defs><radialGradient id={`${u}dw`} cx=".36" cy=".3" r=".8">{stops(['#ffffff', '#d6fff4', '#5cc4b6', '#0f6a66'])}</radialGradient></defs>
        <path d="M14 78 Q40 58 88 74 L88 94 L14 94 Z" fill="#17776a" /><path d="M14 78 Q40 58 88 74 M50 66.6 Q52 80 46 94 M32 69.4 Q32 80 25 90 M68 68.4 Q72 80 70 92" fill="none" stroke="#b7f5df" strokeWidth="1.5" opacity=".85" />
        {[[36, 76, 6], [57, 80, 7.4], [72, 72, 4], [46, 87, 3.2], [73, 40, 3.8], [27, 62, 2.8], [65, 31, 2.2]].map(([x, y, r]) => <g key={x}><circle cx={x} cy={n(y + r * .22)} r={r} fill="#083b3a" opacity=".45" /><circle cx={x} cy={y} r={r} fill={`url(#${u}dw)`} stroke="#0c4c4a" strokeWidth=".7" /><circle cx={n(x - r * .34)} cy={n(y - r * .36)} r={n(r * .26)} fill="#fff" /></g>)}
      </>,
    },
    3: {
      body: ['#ffe2b0', '#d2964f', '#875023', '#3c1d0a'], eye: '#fff7e6', eyeLine: '#4d2409', glow: ['#ffd08a', '#c98a45'],
      art: () => <>
        <g fill="none" stroke="#5d2f10" strokeWidth="1.7" opacity=".72">{[4, 8.6, 13.4, 18.6, 24, 29.4].map((r, i) => <ellipse key={r} cx={56 - i * .9} cy={74 - i * 2.7} rx={r * 1.08} ry={r} transform={`rotate(${-14 + i * 5} 54 70)`} />)}</g>
        <g fill="none" stroke="#ffe9c4" strokeWidth=".9" opacity=".7">{[6.2, 11, 16, 21.4, 26.8].map((r, i) => <ellipse key={r} cx={56 - i * .9} cy={74 - i * 2.7} rx={r * 1.08} ry={r} transform={`rotate(${-12 + i * 5} 54 70)`} />)}</g>
        <circle cx="56" cy="74" r="2" fill="#5d2f10" />
        <path d="M23 78 q-3 -9 5 -13 q5 7 -.6 13 Z" fill="#5fc45f" stroke="#1d5a26" strokeWidth="1.2" strokeLinejoin="round" /><path d="M24 78 L27.6 67.6" stroke="#1d5a26" strokeWidth="1" />
      </>,
    },
  },
];

const RAYS = Array.from({ length: 28 }, (_, i) => { const deg = i * (360 / 28), len = i % 2 ? 48 : 53, w = i % 2 ? 2.2 : 3.4; return { d: `M${pt(41, deg - w)} L${pt(len, deg)} L${pt(41, deg + w)} Z`, long: i % 2 === 0 }; });
const SPARKS: Record<Place, readonly (readonly [number, number, number])[]> = { 1: [[90, 24, 7.4], [9, 31, 5.6], [92, 84, 5]], 2: [[88, 25, 6], [11, 36, 4.2]], 3: [[86, 27, 5]] };

/** A week's 1st, 2nd or 3rd, 7W onward. */
export function PieceChampionStone({ id, name, size, week, place }: { id: string; name: string; size: number; week: number; place: Place }) {
  const u = `pc2${id}`;
  const k = LOOKS[series2Edition(week) ?? 0][place], m = METAL[place], c = CROWN[place];
  const label = String(week), plate = 13 + label.length * 5.4;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <radialGradient id={`${u}h`} gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r="52"><stop offset=".58" stopColor={k.glow[0]} stopOpacity=".95" /><stop offset=".78" stopColor={k.glow[1]} stopOpacity=".42" /><stop offset="1" stopColor={k.glow[1]} stopOpacity="0" /></radialGradient>
        <radialGradient id={`${u}b`} gradientUnits="userSpaceOnUse" cx="38" cy="38" r="58">{stops(k.body)}</radialGradient>
        <radialGradient id={`${u}d`} gradientUnits="userSpaceOnUse" cx="44" cy="46" r="42"><stop offset=".62" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".5" /></radialGradient>
        <linearGradient id={`${u}m`} gradientUnits="userSpaceOnUse" x1="22" y1="2" x2="78" y2="98">{stops(m.c)}</linearGradient>
        <linearGradient id={`${u}k`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="30">{stops(m.c.slice(0, 4))}</linearGradient>
        <linearGradient id={`${u}j`} x1="0" y1="0" x2="1" y2="1">{stops(m.gem)}</linearGradient>
        <clipPath id={`${u}c`}><circle cx={CX} cy={CY} r="33" /></clipPath>
      </defs>
      <circle cx={CX} cy={CY} r="52" fill={`url(#${u}h)`} opacity={place === 1 ? 1 : place === 2 ? .8 : .6} />
      {place === 1 && RAYS.map((r) => <path key={r.d} d={r.d} fill={r.long ? '#ffe27a' : k.glow[1]} stroke={r.long ? '#b86f00' : 'none'} strokeWidth=".5" opacity={r.long ? 1 : .85} />)}
      {/* the rim: a 피스 without an end */}
      <circle cx={CX} cy={CY} r="43.4" fill={m.line} />
      <circle cx={CX} cy={CY} r="42.2" fill={`url(#${u}m)`} />
      <circle cx={CX} cy={CY} r="40.6" fill={m.line} />
      <path d={RIM[place]} fill="none" stroke={`url(#${u}m)`} strokeWidth="2.3" strokeLinejoin="round" />
      <path d={RIM[place]} fill="none" stroke={m.hi} strokeWidth=".7" strokeLinejoin="round" opacity=".8" transform="translate(-.4 -.5)" />
      <path d={`M${pt(41.6, 150)} A41.6 41.6 0 0 1 ${pt(41.6, 236)}`} fill="none" stroke={m.hi} strokeWidth="1" strokeLinecap="round" opacity=".95" />
      {/* the stone */}
      <circle cx={CX} cy={CY} r="34" fill={m.line} />
      <circle cx={CX} cy={CY} r="33" fill={`url(#${u}b)`} />
      <g clipPath={`url(#${u}c)`}>{k.art(u)}<circle cx={CX} cy={CY} r="33" fill={`url(#${u}d)`} /></g>
      <path d="M22.5 66 A29.6 29.6 0 0 0 42 85.6" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity=".35" />
      <ellipse cx="33.6" cy="39" rx="9.6" ry="4" fill="#fff" opacity={k.shine ?? .72} transform="rotate(-36 33.6 39)" /><circle cx="24.8" cy="49" r="1.7" fill="#fff" opacity=".75" />
      {[37.6, 54.4].map((x) => <rect key={x} x={x} y="43.6" width="8" height="14.6" rx="4" fill={k.eye} stroke={k.eyeLine ?? 'none'} strokeWidth={k.eyeLine ? 1.5 : 0} paintOrder="stroke" />)}
      {/* the crown: the same zigzag, standing */}
      {c.gems.map(([x, y, r]) => <g key={x}><path d={jewel(x, y, r)} fill={`url(#${u}j)`} stroke={m.line} strokeWidth="1.5" strokeLinejoin="round" /><path d={`M${x} ${n(y - r * .9)} L${n(x - r * .7)} ${y} L${x} ${n(y - r * .1)} Z`} fill="#fff" opacity=".75" /></g>)}
      <path d={c.d} fill="none" stroke={m.line} strokeWidth={c.w + 3.4} strokeLinejoin="round" strokeLinecap="round" />
      <path d={c.d} fill="none" stroke={`url(#${u}k)`} strokeWidth={c.w} strokeLinejoin="round" strokeLinecap="round" />
      <path d={c.d} fill="none" stroke={m.hi} strokeWidth="1.1" strokeLinejoin="round" strokeLinecap="round" opacity=".95" transform="translate(-1 -1.1)" />
      <path d={place === 1 ? 'M21 30.4 Q50 21.6 79 30.4' : place === 2 ? 'M28 29.4 Q50 22.6 72 29.4' : 'M31 28.8 Q50 23 69 28.8'} fill="none" stroke={m.line} strokeWidth="8.4" strokeLinecap="round" />
      <path d={place === 1 ? 'M21 30.4 Q50 21.6 79 30.4' : place === 2 ? 'M28 29.4 Q50 22.6 72 29.4' : 'M31 28.8 Q50 23 69 28.8'} fill="none" stroke={`url(#${u}m)`} strokeWidth="5.2" strokeLinecap="round" />
      <path d={place === 1 ? 'M22 28.8 Q50 20.2 78 28.8' : place === 2 ? 'M29 27.8 Q50 21.2 71 27.8' : 'M32 27.2 Q50 21.6 68 27.2'} fill="none" stroke={m.hi} strokeWidth="1.1" strokeLinecap="round" opacity=".9" />
      {place === 2 && <><circle cx="50" cy="16.4" r="3.6" fill="#fff" stroke={m.line} strokeWidth="1.5" /><circle cx="49" cy="15.2" r="1.1" fill="#bcd3f5" /></>}
      {/* the week it was won in */}
      <rect x={n(50 - plate / 2 - 1.6)} y="86.4" width={n(plate + 3.2)} height="13.4" rx="5" fill={m.line} />
      <rect x={n(50 - plate / 2)} y="88" width={n(plate)} height="10.2" rx="3.8" fill={m.c[1]} />
      <path d={`M${n(50 - plate / 2 + 3)} 89.1 H${n(50 + plate / 2 - 3)}`} stroke={m.hi} strokeWidth="1" strokeLinecap="round" />
      <text x="50" y="96.5" textAnchor="middle" fontSize="9.8" fontWeight="900" fontFamily="ui-rounded, system-ui, sans-serif" fill={m.line} letterSpacing="-.2">{label}W</text>
      {SPARKS[place].map(([x, y, r]) => <path key={x} d={spark(x, y, r)} fill="#fff" stroke={m.line} strokeWidth="1.6" strokeLinejoin="round" paintOrder="stroke" />)}
    </svg>
  );
}
