/**
 * 퍼즐 크라임 EP.3 「퍼즐대회 살인사건」 profile icons (pg-*, G for the Grand Puzzle Masters; pk-* was taken by the
 * parking lot), all granted on the server (20271227000000_puzzle_crime_ep3_icons.sql).
 * The site's own stone family: a round glossy stone with its eyes, and EP.3's world planted in it. The world is the
 * hotel's Art Deco: brass blades fanned into a crown, cut gems, green velvet, the cabinet's four puzzle plates, snow
 * and the mountain at night. Only what the episode's cover already shows; nothing here points at the case.
 *
 * 사건   pg-clear  a snow globe: the hotel lit on its ridge inside the stone, snow on its head, a brass foot
 *        pg-true   the cabinet as a stone: two mahogany doors opening on a blaze of light
 * 등급   pg-c  an ivory stone in a green knit hat, out in the snow · pg-b  a green velvet stone with a gold cord and
 *        tassel · pg-a  a stone of stained glass tiles in a brass bezel · pg-s  a cut emerald in a gold setting, under
 *        the deco crown. The grade's letter sits on a small square tile, in the in-game seal's colours.
 * 랭킹   pg-r1 / r2 / r3  onyx and gold / midnight and silver / mahogany and bronze: the deco fan inlaid in the stone,
 *        the four plates lit in a row, the place on a plaque; the crown shrinks with the place · pg-r10  a slate stone
 * 보너스 pg-lock  a wooden stone with the four-plate lock in front · pg-full  a jigsaw stone, its last piece gold
 *        pg-ends  a night stone with the cable car crossing it
 * Drawn in the 100×100 box shared by every stone icon (body centre 57, radius 34: PieceStone's ICON_BODY).
 */
import type { ReactNode } from 'react';

export type ContestTier = 'clear' | 'true' | 'c' | 'b' | 'a' | 's' | 'r1' | 'r2' | 'r3' | 'r10' | 'lock' | 'full' | 'ends';
export const CONTEST_TIERS: ContestTier[] = ['clear', 'true', 'c', 'b', 'a', 's', 'r1', 'r2', 'r3', 'r10', 'lock', 'full', 'ends'];
export const CONTEST_CASE: ContestTier[] = ['clear', 'true'];
export const CONTEST_GRADES: ContestTier[] = ['c', 'b', 'a', 's'];
export const CONTEST_RANKS: ContestTier[] = ['r1', 'r2', 'r3', 'r10'];
export const CONTEST_BADGES: ContestTier[] = ['lock', 'full', 'ends'];
export const isContestTier = (s: string): s is ContestTier => (CONTEST_TIERS as string[]).includes(s);
/** The Icons message key of a tier's name. */
export const contestNameKey = (tier: ContestTier) => `contest_${tier}`;

export const CX = 50, CY = 57, R = 34, RI = 37;
const f1 = (n: number) => Math.round(n * 10) / 10;
/** A point on a circle round the stone's centre, as "x y"; 0° right, -90° up. */
export const pt = (deg: number, r: number) => { const a = (deg * Math.PI) / 180; return `${f1(CX + r * Math.cos(a))} ${f1(CY + r * Math.sin(a))}`; };
const poly = (...p: string[]) => `M${p.join('L')}Z`;
export const spark = (x: number, y: number, s: number) => `M${x} ${y - s}L${f1(x + s * 0.24)} ${f1(y - s * 0.24)}L${x + s} ${y}L${f1(x + s * 0.24)} ${f1(y + s * 0.24)}L${x} ${y + s}L${f1(x - s * 0.24)} ${f1(y + s * 0.24)}L${x - s} ${y}L${f1(x - s * 0.24)} ${f1(y - s * 0.24)}Z`;
export const T = (x: number, y: number, s: string, size: number, fill: string) => (
  <text x={x} y={y} textAnchor="middle" fontSize={size} fontWeight="900" fontFamily="ui-rounded, system-ui, sans-serif" fill={fill}>{s}</text>
);

/** The grade tile's colours: the in-game seal's (missingStudy/Records GRADE_LOOK), copied to keep this file free of it. */
const GRADE_LOOK: Record<'C' | 'B' | 'A' | 'S', { fill: string; ring: string; ink: string }> = {
  S: { fill: '#f5cf4a', ring: '#a8740c', ink: '#3a2606' }, A: { fill: '#9fc4ff', ring: '#2f62d8', ink: '#0f2456' },
  B: { fill: '#8fe0b8', ring: '#2f9e6a', ink: '#0c3a24' }, C: { fill: '#d8c8b4', ring: '#7a6a54', ink: '#3a2c22' },
};

export type MetalKey = 'gold' | 'silver' | 'bronze' | 'gunmetal';
/** c: the ring's sweep, light to dark and back twice, so it reads as polished metal; hi / mid / lo: a cut blade's faces. */
export const METALS: Record<MetalKey, { c: string[]; hi: string; mid: string; lo: string; line: string }> = {
  gold: { c: ['#fff9d8', '#f9d45c', '#b27a12', '#ffeda6', '#dea42a', '#7d5008'], hi: '#fff0a8', mid: '#f3c440', lo: '#a8700e', line: '#3f2703' },
  silver: { c: ['#ffffff', '#d9e2f0', '#7c899f', '#fbfdff', '#aab6c9', '#525d72'], hi: '#ffffff', mid: '#cfd9e8', lo: '#77849a', line: '#232b3a' },
  bronze: { c: ['#ffe9d2', '#e6a066', '#8a4719', '#ffd2a6', '#c67a40', '#5c2a0c'], hi: '#ffd9b4', mid: '#dd935a', lo: '#8a4719', line: '#341604' },
  gunmetal: { c: ['#dfe5ee', '#8993a3', '#3b434f', '#bcc5d2', '#667080', '#232933'], hi: '#c5cdd9', mid: '#7d8797', lo: '#3f4855', line: '#0f1319' },
};

// ─── parts ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** One blade of the deco crown, standing on the ring at `deg`: a cut bar with a lit and a shaded face. */
export function Blade({ deg, tip, w, metal, base = RI + 1 }: { deg: number; tip: number; w: number; metal: MetalKey; base?: number }) {
  const m = METALS[metal], b = CY - base, t = CY - tip, s = w * 0.8;
  return <g transform={`rotate(${deg} ${CX} ${CY})`} strokeLinejoin="round">
    <path d={`M${f1(CX - w * 0.8)} ${b}L${f1(CX - w)} ${f1(t + s)}L${CX} ${t}L${f1(CX + w)} ${f1(t + s)}L${f1(CX + w * 0.8)} ${b}Z`} fill={m.mid} stroke={m.line} strokeWidth="1.5" />
    <path d={`M${f1(CX - w * 0.8 + 0.5)} ${b}L${f1(CX - w + 0.6)} ${f1(t + s)}L${CX} ${f1(t + 0.8)}V${b}Z`} fill={m.hi} />
    <path d={`M${CX} ${b}V${f1(t + 0.8)}L${f1(CX + w - 0.6)} ${f1(t + s)}L${f1(CX + w * 0.8 - 0.5)} ${b}Z`} fill={m.lo} opacity=".8" />
  </g>;
}

export type GemKey = 'emerald' | 'ruby' | 'sapphire' | 'ice' | 'amber';
const GEMS: Record<GemKey, [string, string, string, string]> = {
  emerald: ['#d6ffe8', '#35d98a', '#0b8a4c', '#04391f'], ruby: ['#ffd9dc', '#ff5361', '#b4132a', '#4a0410'],
  sapphire: ['#dbe9ff', '#4f8dff', '#1a46b8', '#08194f'], ice: ['#ffffff', '#c4ecff', '#6fb5e0', '#1c4a75'], amber: ['#fff4c8', '#ffc23d', '#c9760a', '#4f2703'],
};
/** A cut gem: a lozenge with four faces and a table. */
export function Gem({ x, y, w, h, gem, line }: { x: number; y: number; w: number; h: number; gem: GemKey; line?: string }) {
  const [a, b, c, d] = GEMS[gem];
  return <g strokeLinejoin="round">
    <path d={`M${x} ${y - h}L${x + w} ${y}L${x} ${y + h}L${x - w} ${y}Z`} fill={b} stroke={line ?? d} strokeWidth="1.3" />
    <path d={`M${x} ${y - h}L${x - w} ${y}H${x}Z`} fill={a} /><path d={`M${x} ${y + h}L${x + w} ${y}H${x}Z`} fill={d} opacity=".75" />
    <path d={`M${x - w} ${y}L${x} ${y + h}V${y}Z`} fill={c} />
    <path d={`M${x} ${f1(y - h * 0.45)}L${f1(x + w * 0.45)} ${y}L${x} ${f1(y + h * 0.45)}L${f1(x - w * 0.45)} ${y}Z`} fill={b} />
    <path d={`M${x} ${f1(y - h * 0.45)}L${f1(x - w * 0.45)} ${y}H${x}Z`} fill="#fff" opacity=".6" />
  </g>;
}

/** The cabinet's four plates, as enamel tiles s wide with their top left at (x, y): numbers, beads, cages, mosaic. */
function Plate({ n, x, y, s, rim, line }: { n: number; x: number; y: number; s: number; rim: string; line: string }) {
  const u = s / 10;
  const face = ['#f8e3a0', '#1fae6c', '#d8334a', '#2f6fe0'][n];
  return <g transform={`translate(${f1(x)} ${f1(y)}) scale(${f1(u * 100) / 100})`}>
    <rect x="-1" y="-1" width="12" height="12" rx="2.2" fill={rim} stroke={line} strokeWidth={f1(1 / u)} />
    <rect width="10" height="10" rx="1.2" fill={face} />
    {n === 0 && <path d="M3.3 0V10M6.7 0V10M0 3.3H10M0 6.7H10" stroke="#8a5f10" strokeWidth=".9" />}
    {n === 1 && <><path d="M2.4 2.4H7.6V7.6H2.4Z" fill="none" stroke="#ffe9a0" strokeWidth="1" />{[[2.4, 2.4], [7.6, 2.4], [2.4, 7.6], [7.6, 7.6]].map(([a, b]) => <circle key={`${a}${b}`} cx={a} cy={b} r="1.5" fill="#fff3bf" />)}</>}
    {n === 2 && <path d="M5 0V6.5H10M0 4H5M3 4V10" fill="none" stroke="#ffd6b0" strokeWidth="1.2" />}
    {n === 3 && <><path d="M0 0H5V5H0ZM5 5H10V10H5Z" fill="#f7f2e2" /><path d="M5 0H10V5H5Z" fill="#7fb2ff" opacity=".55" /></>}
    <path d="M.8 4V1.6Q.8 .8 1.6 .8H8" fill="none" stroke="#fff" strokeOpacity=".65" strokeWidth=".9" strokeLinecap="round" />
  </g>;
}

/** The hotel: a stepped deco tower with lit windows, its foot at (x, y), u units per step. */
export function Hotel({ x, y, u, wall, light, line }: { x: number; y: number; u: number; wall: string; light: string; line?: string }) {
  const p = (dx: number, dy: number) => `${f1(x + dx * u)} ${f1(y - dy * u)}`;
  return <g>
    <path d={`M${[p(-10, 0), p(-10, 4.5), p(-6, 4.5), p(-6, 7), p(-3.4, 7), p(-3.4, 11), p(-1.6, 11), p(-1.6, 13), p(0, 14.6), p(1.6, 13), p(1.6, 11), p(3.4, 11), p(3.4, 7), p(6, 7), p(6, 4.5), p(10, 4.5), p(10, 0)].join('L')}Z`} fill={wall} stroke={line} strokeWidth={line ? 1.1 : 0} strokeLinejoin="round" />
    <path d={`M${p(-1.5, 0)}V${f1(y - 8.4 * u)}Q${p(0, 11)} ${p(1.5, 8.4)}V${y}Z`} fill={light} />
    {[-8.6, -6, -3.9, 2.7, 4.8, 7.4].map((dx, i) => <rect key={dx} x={f1(x + dx * u)} y={f1(y - (i === 0 || i === 5 ? 3.4 : 5.4) * u)} width={f1(1.2 * u)} height={f1((i === 0 || i === 5 ? 2 : 4) * u)} fill={light} />)}
  </g>;
}

/** Thin wedges of light or inlay spreading from (x, y). */
export const fan = (x: number, y: number, r: number, from: number, to: number, n: number, half: number) => Array.from({ length: n }, (_, i) => {
  const a = ((from + ((to - from) * i) / (n - 1)) * Math.PI) / 180, h = (half * Math.PI) / 180;
  return `M${x} ${y}L${f1(x + r * Math.cos(a - h))} ${f1(y + r * Math.sin(a - h))}L${f1(x + r * Math.cos(a + h))} ${f1(y + r * Math.sin(a + h))}Z`;
}).join('');

/** The emerald's brilliant cut: every facet's outline and how much light it takes (-1 dark … 1 bright). */
const FACETS: { d: string; l: number }[] = (() => {
  const out: { d: string; l: number }[] = [];
  const lit = (deg: number, k: number) => Math.cos(((deg + 125) * Math.PI) / 180) * 0.75 + k;
  for (let i = 0; i < 8; i++) {
    const a = i * 45, t0 = pt(a - 22.5, 19), t1 = pt(a + 22.5, 19), m0 = pt(a, 26), m1 = pt(a + 45, 26), o0 = pt(a - 22.5, 35), o1 = pt(a + 22.5, 35), g = pt(a, 35);
    out.push({ d: poly(t0, t1, m0), l: lit(a, i % 2 ? 0.35 : 0.1) });
    out.push({ d: poly(t1, m0, o1, m1), l: lit(a + 22.5, i % 2 ? -0.2 : 0.12) });
    out.push({ d: poly(m0, o0, g), l: lit(a - 11, 0.3) });
    out.push({ d: poly(m0, g, o1), l: lit(a + 11, -0.3) });
  }
  return out;
})();
const TABLE = poly(...Array.from({ length: 8 }, (_, i) => pt(i * 45 + 22.5, 19)));
const facetFill = (l: number) => (l > 0.75 ? '#c9ffe2' : l > 0.45 ? '#74efb0' : l > 0.1 ? '#2bcb80' : l > -0.25 ? '#12a061' : l > -0.6 ? '#077444' : '#044a2b');

// ─── the thirteen ─────────────────────────────────────────────────────────────────────────────────────────────────

export type Look = {
  /** highlight · middle · shade */
  body: [string, string, string];
  glow?: string;
  /** the light that comes back on the lower right edge */
  bounce?: string;
  /** a metal bezel round the stone */
  metal?: MetalKey;
  /** behind the stone: rays, blades of the crown */
  back?: () => ReactNode;
  /** inside the body, clipped to it, under the eyes */
  pat?: (id: string) => ReactNode;
  /** over the bezel: gems, hats, snow */
  over?: () => ReactNode;
  /** held in front of the body, over everything but the plaque and the tile */
  prop?: () => ReactNode;
  /** the vignette's colour, for a light stone that must not go grey */
  shade?: string;
  eyes?: string;
  grade?: 'C' | 'B' | 'A' | 'S';
  plaque?: string;
  doors?: boolean;
  sweep?: boolean;
  sparks?: [number, number, number][];
};

/** The four plates set in a metal band across a ranking stone, as they sit on the cabinet's door. */
const FOUR = (k: MetalKey) => { const m = METALS[k]; return <g>
  <path d="M10 64.6Q50 70.6 90 64.6V79.6Q50 85.6 10 79.6Z" fill={m.mid} stroke={m.line} strokeWidth="1.6" />
  <path d="M10 66.4Q50 72.4 90 66.4" fill="none" stroke={m.hi} strokeWidth="1.5" /><path d="M10 77.9Q50 83.9 90 77.9" fill="none" stroke={m.lo} strokeWidth="1.5" />
  {[0, 1, 2, 3].map((n) => <Plate key={n} n={n} x={25.2 + n * 13.2} y={n === 1 || n === 2 ? 70.4 : 69.4} s={10} rim={m.line} line={m.line} />)}
</g>; };
/** The deco sunburst inlaid on a ranking stone's brow: cut wedges coming in from the bezel, stopping short of the eyes. */
const BROW = (hi: string, lo: string) => <g>{[-54, -36, -18, 0, 18, 36, 54].map((d) => { const a = d - 90, r = 17.5 + Math.abs(d) * 0.05; return <g key={d}>
  <path d={`M${pt(a - 5.4, 35)}L${pt(a, r)}L${pt(a, 35)}Z`} fill={hi} /><path d={`M${pt(a + 5.4, 35)}L${pt(a, r)}L${pt(a, 35)}Z`} fill={lo} />
</g>; })}</g>;
/** Rays round a top stone: long and short in turn, each tapering out to a point. */
const RAYS = (a: string, b: string, n: number) => {
  const ray = (i: number, tip: number, h: number) => { const d = (i * 360) / n - 90; return `M${pt(d - h, 36)}L${pt(d, tip)}L${pt(d + h, 36)}Z`; };
  // the box ends 43 below the stone's centre: rays on the way down stay inside it
  const len = (i: number, r: number) => { const q = Math.sin(((i * 360) / n - 90) * Math.PI / 180); return q > 0 ? Math.min(r, 42.5 / Math.max(q, 0.6)) : r; };
  const at = (odd: number) => Array.from({ length: n }, (_, i) => i).filter((i) => i % 2 === odd);
  return <g><path d={at(0).map((i) => ray(i, len(i, 55), 5)).join('')} fill={a} opacity=".9" /><path d={at(1).map((i) => ray(i, len(i, 48.5), 5)).join('')} fill={b} opacity=".75" /></g>;
};

const LOOKS: Record<ContestTier, Look> = {
  clear: {
    body: ['#7fa6ee', '#27448c', '#0a1536'], glow: '#7fa4ff', bounce: '#9cc4ff',
    pat: () => <g>
      <path d="M10 80L30 55L41 66L58 47L74 63L92 50V96H10Z" fill="#3d62ad" /><path d="M30 55L41 66L36 67L31 62L25 65L22 65Z M58 47L74 63L66 62L60 56L53 61L45.5 61Z" fill="#dcebff" />
      <Hotel x={50} y={83} u={1.75} wall="#142350" light="#ffd45c" />
      <path d="M10 84Q28 74 50 81T92 78V98H10Z" fill="#f4f9ff" /><path d="M10 90Q34 80 56 87T92 85V98H10Z" fill="#c3d8f7" />
      {[[26, 45, 1.5], [33, 37, 1.1], [50, 33, 1.5], [68, 36, 1.2], [77, 46, 1.6], [71, 54, 1.1], [28, 58, 1.2], [50, 45, 1.1]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill="#fff" />)}
    </g>,
    over: () => <g>
      <path d="M27.5 32.5Q35 22.5 50 22Q65 22.5 72.5 32.5Q74 37.6 69 36.6Q66.5 33.4 63 36.4Q60 39.4 57 35.6Q53 32.6 49.5 36.6Q46 40.2 42.4 36Q39 32.6 35.6 36.4Q31 39.6 27.5 32.5Z" fill="#fff" stroke="#2a4a86" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M30 33.4Q38 26.4 50 26" fill="none" stroke="#cfe0fa" strokeWidth="2" strokeLinecap="round" />
      <path d="M27 86.5H73L77.5 95.5Q77.5 98 75 98H25Q22.5 98 22.5 95.5Z" fill="#e2ab36" stroke="#3f2703" strokeWidth="1.4" strokeLinejoin="round" /><path d="M28 88.4H72L73.4 91H26.6Z" fill="#fff0a8" />
      <path d="M31 88V95M36 88V95M64 88V95M69 88V95" stroke="#a8700e" strokeWidth="1.5" /><Gem x={50} y={92} w={5.4} h={4} gem="emerald" line="#3f2703" />
    </g>,
  },
  true: {
    body: ['#a8552c', '#6b2712', '#260803'], glow: '#ffc85a', metal: 'gold', doors: true,
    back: () => RAYS('#ffe28a', '#fff6cf', 20),
    pat: (id) => <g strokeLinejoin="round">
      <rect x="10" y="20" width="80" height="80" fill={`url(#gpx-${id})`} />
      {/* the two doors, swung toward us: the free edges stand taller than the hinged ones */}
      <path d="M12 30L46.4 18V98L12 84Z" fill="#7d2f14" /><path d="M88 30L53.6 18V98L88 84Z" fill="#5c1f0b" />
      <path d="M12 30L46.4 18V98L12 84Z" fill={`url(#gpd-${id})`} /><path d="M88 30L53.6 18V98L88 84Z" fill={`url(#gpe-${id})`} />
      <path d="M21 36.5L41.4 31V84L21 77Z" fill="none" stroke="#f9d45c" strokeWidth="1.8" /><path d="M79 36.5L58.6 31V84L79 77Z" fill="none" stroke="#d99b2c" strokeWidth="1.8" />
      <path d="M46.4 18V98" stroke="#fff3c0" strokeWidth="1.8" /><path d="M53.6 18V98" stroke="#ffd566" strokeWidth="1.8" />
      <circle cx="41.4" cy="67" r="3" fill="#ffe28a" stroke="#3f2703" strokeWidth="1.2" /><circle cx="58.6" cy="67" r="3" fill="#ffe28a" stroke="#3f2703" strokeWidth="1.2" />
    </g>,
    over: () => <g>
      <path d="M50 8L52.8 40L51.6 57L52.8 74L50 99.6L47.2 74L48.4 57L47.2 40Z" fill="#fffdf0" /><path d={spark(50, 20, 10)} fill="#fff" stroke="#ffcf4a" strokeWidth=".8" />
      {[-158, 158, -22, 22].map((d) => { const [x, y] = pt(d, RI).split(' ').map(Number); return <Gem key={d} x={x} y={y} w={3.4} h={3.8} gem="emerald" line="#3f2703" />; })}
    </g>,
    sparks: [[89, 24, 6], [10, 36, 4], [83, 88, 3]], sweep: true,
  },
  c: {
    body: ['#fffef8', '#f6ebd4', '#cdb084'], bounce: '#fffaf0', shade: '#8a6428', eyes: '#2b2118',
    pat: () => <g>
      <path d="M22 66H78M22 78H78M34 60V92M46 60V92M58 60V92M70 60V92" stroke="#b79f74" strokeOpacity=".55" strokeWidth="1.6" />
      <ellipse cx="31.5" cy="61" rx="5" ry="3.2" fill="#ff8f86" opacity=".6" /><ellipse cx="68.5" cy="61" rx="5" ry="3.2" fill="#ff8f86" opacity=".6" />
    </g>,
    over: () => <g strokeLinejoin="round">
      <path d="M19.5 41Q21 17 50 16Q79 17 80.5 41Z" fill="#1f8a58" stroke="#06331e" strokeWidth="1.6" />
      <path d="M27 38Q29 23 40 18.6M38.6 38Q39 24 46 17M61.4 38Q61 24 54 17M73 38Q71 23 60 18.6" fill="none" stroke="#0f5a38" strokeWidth="1.8" />
      <path d="M25 33Q28 24 36 20.6" fill="none" stroke="#7fe0b0" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="16" y="34.4" width="68" height="10.4" rx="5.2" fill="#fff7e2" stroke="#06331e" strokeWidth="1.6" />
      <path d="M26 37v5.4M34 37v5.4M42 37v5.4M50 37v5.4M58 37v5.4M66 37v5.4M74 37v5.4" stroke="#d3bf95" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="50" cy="13" r="8.2" fill="#fff7e2" stroke="#06331e" strokeWidth="1.6" /><path d="M45 11.4Q46.4 7.6 50.4 7.6" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" /><path d="M54.8 15.4Q53 18.4 49.6 18.4" fill="none" stroke="#d3bf95" strokeWidth="1.8" strokeLinecap="round" />
    </g>,
    grade: 'C',
  },
  b: {
    body: ['#c6f2d6', '#58b886', '#1c5f3e'], bounce: '#d8ffe8', eyes: '#0b2c1b',
    pat: () => <g strokeLinejoin="round">
      <path d="M10 66L38 62L50 72L62 62L90 66V98H10Z" fill="#0c4a2b" />
      <path d="M36.5 62.5L50 72L63.5 62.5L58 96H42Z" fill="#fff8e6" stroke="#06331e" strokeWidth="1.4" />
      <path d="M37.6 61.6L20 66L27.6 74.6L24.4 79L45 98L42 79Z" fill="#1a7f4d" stroke="#06331e" strokeWidth="1.5" /><path d="M62.4 61.6L80 66L72.4 74.6L75.6 79L55 98L58 79Z" fill="#146a40" stroke="#06331e" strokeWidth="1.5" />
      <path d="M36.8 63.6L23.4 67" stroke="#8ff0bd" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="50" cy="84" r="1.8" fill="#f3c440" stroke="#3f2703" strokeWidth=".8" />
    </g>,
    prop: () => <g strokeLinejoin="round">
      <path d="M50 71.5L35 63.6Q33 63.4 33 65.4V78Q33 80 35 79.4Z" fill="#f9d45c" stroke="#3f2703" strokeWidth="1.6" /><path d="M50 71.5L65 63.6Q67 63.4 67 65.4V78Q67 80 65 79.4Z" fill="#d99b2c" stroke="#3f2703" strokeWidth="1.6" />
      <path d="M36 66.4L45 71M64 77L56 73" stroke="#fff6cc" strokeWidth="1.5" strokeLinecap="round" /><path d="M36 76.6L44 73.4" stroke="#a8700e" strokeWidth="1.4" strokeLinecap="round" />
      <rect x="45.6" y="66.8" width="8.8" height="9.4" rx="2.6" fill="#f3c440" stroke="#3f2703" strokeWidth="1.6" /><path d="M48 69.4h3.2" stroke="#fff6cc" strokeWidth="1.5" strokeLinecap="round" />
    </g>,
    grade: 'B',
  },
  a: {
    body: ['#e8f3ff', '#3f7be0', '#0c1f5c'], glow: '#8fc0ff', bounce: '#ffffff', metal: 'gold',
    pat: () => {
      const map = ['wrbw', 'bgsr', 'rwgb', 'wbrw'], c: Record<string, [string, string, string]> = { g: ['#0b7042', '#2cc47a', '#054a2a'], w: ['#e9dcb8', '#fffdf2', '#b7a06c'], r: ['#b81d35', '#ff6a7b', '#6a0819'], b: ['#1c50c8', '#7fb0ff', '#0c2770'], s: ['#173fa6', '#5a8cf0', '#0a1f60'] };
      return <g><rect x="12" y="19" width="76" height="76" fill="#2c1a02" />{map.flatMap((row, y) => [...row].map((k, x) => { const X = f1(14.9 + x * 18), Y = f1(21.9 + y * 18), z = 16.2; return <g key={`${x}${y}`}><rect x={X} y={Y} width={z} height={z} rx="2" fill={c[k][0]} /><path d={`M${X + z} ${Y}L${f1(X + z - 3)} ${Y + 3}V${f1(Y + z - 3)}H${X + 3}L${X} ${f1(Y + z)}H${f1(X + z)}Z`} fill={c[k][2]} opacity=".75" /><path d={`M${X} ${f1(Y + z)}L${X + 3} ${f1(Y + z - 3)}V${Y + 3}H${f1(X + z - 3)}L${f1(X + z)} ${Y}H${X}Z`} fill={c[k][1]} opacity=".85" /></g>; }))}</g>;
    },
    over: () => <g>{[-45, 45, 135, -135].map((d) => { const [x, y] = pt(d, RI).split(' ').map(Number); return <Gem key={d} x={x} y={y} w={4.2} h={4.2} gem="sapphire" line="#3f2703" />; })}</g>,
    grade: 'A', sparks: [[88, 24, 4.6]],
  },
  s: {
    body: ['#a6ffd2', '#16a765', '#033a21'], glow: '#4dffae', bounce: '#b6ffda', metal: 'gold',
    back: () => <g>{[-39, 39, -26, 26, -13, 13, 0].map((d) => <Blade key={d} deg={d} tip={56 - Math.abs(d) * 0.24} w={5.2} metal="gold" />)}</g>,
    pat: (id) => <g>{FACETS.map((q, i) => <path key={i} d={q.d} fill={facetFill(q.l)} stroke="#eafff4" strokeOpacity=".28" strokeWidth=".5" />)}<path d={TABLE} fill={`url(#gpx-${id})`} stroke="#eafff4" strokeOpacity=".6" strokeWidth=".8" /></g>,
    over: () => <g><Gem x={50} y={16.4} w={5.4} h={7.6} gem="ruby" line="#3f2703" />{[-26, 26].map((d) => { const [x, y] = pt(d - 90, 43.4).split(' ').map(Number); return <Gem key={d} x={x} y={y} w={2.9} h={3.9} gem="ice" line="#3f2703" />; })}</g>,
    grade: 'S', sweep: true, sparks: [[90, 28, 6], [9, 40, 4.4], [84, 84, 3.4]],
  },
  r1: {
    body: ['#5d5766', '#19161f', '#030204'], glow: '#ffce4a', bounce: '#ffd76a', metal: 'gold',
    back: () => <g>{RAYS('#ffd34f', '#fff0b0', 24)}{[-39, 39, -26, 26, -13, 13, 0].map((d) => <Blade key={d} deg={d} tip={56 - Math.abs(d) * 0.24} w={5.2} metal="gold" />)}</g>,
    pat: () => <>{BROW('#ffe791', '#c98f1e')}{FOUR('gold')}</>,
    over: () => <g><Gem x={50} y={16.4} w={5.6} h={8} gem="emerald" line="#3f2703" />{[-26, 26].map((d) => { const [x, y] = pt(d - 90, 43).split(' ').map(Number); return <Gem key={d} x={x} y={y} w={3} h={4} gem="ruby" line="#3f2703" />; })}</g>,
    plaque: '1', sweep: true, sparks: [[90, 26, 6], [10, 38, 4.4]],
  },
  r2: {
    body: ['#7f9be6', '#1d3274', '#060d2b'], glow: '#bcd2ff', bounce: '#dbe8ff', metal: 'silver',
    back: () => <g>{[-26, 26, -13, 13, 0].map((d) => <Blade key={d} deg={d} tip={52 - Math.abs(d) * 0.24} w={5.2} metal="silver" />)}</g>,
    pat: () => <>{BROW('#ffffff', '#9fb2d6')}{FOUR('silver')}</>,
    over: () => <Gem x={50} y={18.4} w={5} h={6.6} gem="sapphire" line="#232b3a" />,
    plaque: '2', sparks: [[88, 27, 4.6]],
  },
  r3: {
    body: ['#b9653a', '#6b2a12', '#250a02'], glow: '#ffb27a', bounce: '#ffd0a6', metal: 'bronze',
    back: () => <g>{[-13, 13, 0].map((d) => <Blade key={d} deg={d} tip={49 - Math.abs(d) * 0.24} w={5.2} metal="bronze" />)}</g>,
    pat: () => <>{BROW('#ffc797', '#b8683a')}{FOUR('bronze')}</>,
    over: () => <Gem x={50} y={20} w={4.4} h={5.4} gem="amber" line="#341604" />,
    plaque: '3',
  },
  r10: {
    body: ['#7fa396', '#2f4f46', '#0c1a16'], bounce: '#c9e6da', metal: 'gunmetal',
    pat: () => <>{BROW('#a9c2b8', '#5f7d72')}{FOUR('gunmetal')}</>,
    plaque: 'TOP 10',
  },
  lock: {
    body: ['#d58a52', '#84391a', '#2f0f04'], bounce: '#ffc79a',
    pat: () => <g fill="none" strokeLinejoin="round">
      <path d="M50 18V98" stroke="#2a0c03" strokeWidth="2.6" />
      <path d="M44.6 30.5H35Q34 36 28.6 37V80Q34 81 35 86H44.6Z M55.4 30.5H65Q66 36 71.4 37V80Q66 81 65 86H55.4Z" stroke="#f3c440" strokeWidth="1.9" />
      <path d="M12 48H22Q26 52 22 56H12Z M12 66H22Q26 70 22 74H12Z M88 48H78Q74 52 78 56H88Z" fill="#f3c440" stroke="#3f2703" strokeWidth="1.3" />
    </g>,
    prop: () => <g>
      <rect x="47.5" y="61" width="36.5" height="36.5" rx="5" fill="#f3c440" stroke="#3f2703" strokeWidth="1.8" /><path d="M50.2 92V66.4Q50.2 63.8 52.8 63.8H78" fill="none" stroke="#fff6cc" strokeWidth="1.8" strokeLinecap="round" />
      <Plate n={0} x={52.6} y={66.1} s={11.6} rim="#a8700e" line="#3f2703" /><Plate n={1} x={67.4} y={66.1} s={11.6} rim="#a8700e" line="#3f2703" />
      <Plate n={2} x={52.6} y={80.9} s={11.6} rim="#a8700e" line="#3f2703" /><Plate n={3} x={67.4} y={80.9} s={11.6} rim="#a8700e" line="#3f2703" />
    </g>,
  },
  full: {
    body: ['#d9fff0', '#4fc3a0', '#0e4d3c'], bounce: '#eafff8',
    pat: () => <g strokeLinejoin="round">
      <path d="M50 57H70.4Q67.4 51 72.9 50Q78.4 51 75.4 57H90V98H50V80Q56 83 57 77.5Q56 72 50 75Z" fill="#ffc93a" stroke="#6a4304" strokeWidth="1.8" />
      <path d="M53 61H69M77.6 60.4H81" stroke="#fff3b8" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M52 18V36.6M10 59H28.4M52 78.6V98" stroke="#d6fff0" strokeOpacity=".7" strokeWidth="1.6" fill="none" />
      <path d="M50 18V36Q44 33 43 38.5Q44 44 50 41V57M10 57H29Q26 63 31.5 64Q37 63 34 57H50V75" fill="none" stroke="#0a3b2e" strokeWidth="2" />
    </g>,
    sparks: [[84, 84, 5]],
  },
  ends: {
    body: ['#8b86e8', '#36307f', '#0f0b30'], glow: '#a79bff', bounce: '#cfc8ff',
    pat: () => <g>
      {[[25, 44], [35, 34], [62, 31], [77, 42], [50, 38]].map(([x, y], i) => <circle key={x} cx={x} cy={y} r={i % 2 ? 1 : 1.5} fill="#fff" />)}
      <path d="M8 88L30 62L42 75L52 67L74 88V98H8Z" fill="#7a72da" /><path d="M30 62L42 75L36.4 74L31 69.6L24.6 72.6L21 72.6Z M52 67L60.4 75L55 75.4L51.6 72.4L46 74L44.6 73Z" fill="#fff" />
      <path d="M8 94Q36 84 92 93V98H8Z" fill="#eef0ff" />
    </g>,
    prop: () => <g strokeLinejoin="round">
      <path d="M5 72L97 60" stroke="#160f3d" strokeWidth="3.4" strokeLinecap="round" /><path d="M5 72L97 60" stroke="#ffe08a" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M70 63V69" stroke="#3f2703" strokeWidth="4.4" /><path d="M70 63V69" stroke="#f3c440" strokeWidth="2" />
      <circle cx="66" cy="63.6" r="2.4" fill="#f3c440" stroke="#3f2703" strokeWidth="1.1" /><circle cx="74" cy="62.6" r="2.4" fill="#f3c440" stroke="#3f2703" strokeWidth="1.1" />
      <g transform="translate(0 4.6)"><path d="M55 70Q55 65.4 60 65.4H81Q86 65.4 86 70L84.4 88Q84 92 80 92H61Q57 92 56.6 88Z" fill="#13784a" stroke="#3f2703" strokeWidth="1.7" />
      <path d="M57.6 72.4H83.4L82.4 82.4H58.6Z" fill="#ffdf7c" stroke="#3f2703" strokeWidth="1.2" /><path d="M66.4 72.4V82.4M74.6 72.4V82.4" stroke="#3f2703" strokeWidth="1.6" />
      <path d="M59.6 74H64.4L62 81H60.2Z" fill="#fffbe0" /><path d="M58.4 86.4H82.6" stroke="#f3c440" strokeWidth="1.8" /><path d="M58.4 68.6Q59 67.4 61 67.4H74" fill="none" stroke="#7fe0b0" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M57 66.6Q60 62.4 66 64Q70 61.6 75 64Q81 62.2 84 66.6Q80 68.4 70 67.6Q61 68.4 57 66.6Z" fill="#fff" stroke="#2b2566" strokeWidth="1" /></g>
    </g>,
  },
};

const SHINE_CSS = `.gp-sweep{animation:gp-sweep 5s cubic-bezier(.5,0,.3,1) infinite}
@keyframes gp-sweep{0%{transform:translateX(-80px)}34%,100%{transform:translateX(130px)}}
@media (prefers-reduced-motion:reduce){.gp-sweep{animation:none;opacity:0}}`;

export function ContestStone({ id, name, size, tier }: { id: string; name: string; size: number; tier: ContestTier }) {
  return <ContestSvg id={id} name={name} size={size} k={LOOKS[tier]} x={tier === 's' ? ['#1fc27a', '#0a7f4a'] : ['#fffef0', '#ffb52e']} />;
}

/** One stone of the set. x: the spare gradient a pattern may fill with (gpx-…). */
export function ContestSvg({ id, name, size, k, x }: { id: string; name: string; size: number; k: Look; x: [string, string] }) {
  const metal = k.metal ? METALS[k.metal] : null;
  const m = `url(#gpm-${id})`;
  const g = k.grade ? GRADE_LOOK[k.grade] : null;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <radialGradient id={`gpb-${id}`} cx="36%" cy="26%" r="82%">
          <stop offset="0%" stopColor={k.body[0]} /><stop offset="48%" stopColor={k.body[1]} /><stop offset="100%" stopColor={k.body[2]} />
        </radialGradient>
        <radialGradient id={`gpv-${id}`} cx="42%" cy="36%" r="66%">
          <stop offset="0%" stopColor="#fff" stopOpacity=".2" /><stop offset="50%" stopColor="#fff" stopOpacity="0" /><stop offset="82%" stopColor={k.shade ?? '#000'} stopOpacity=".14" /><stop offset="100%" stopColor={k.shade ?? '#000'} stopOpacity=".5" />
        </radialGradient>
        <linearGradient id={`gpl-${id}`} x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset="1" stopColor="#fff" stopOpacity=".08" /></linearGradient>
        <radialGradient id={`gpx-${id}`}><stop offset="0" stopColor={x[0]} /><stop offset="1" stopColor={x[1]} /></radialGradient>
        {k.doors && <><linearGradient id={`gpd-${id}`}><stop offset="0" stopColor="#1d0601" stopOpacity=".7" /><stop offset="1" stopColor="#ff9a4a" stopOpacity=".5" /></linearGradient><linearGradient id={`gpe-${id}`}><stop offset="0" stopColor="#ff9a4a" stopOpacity=".5" /><stop offset="1" stopColor="#1d0601" stopOpacity=".75" /></linearGradient></>}
        {k.glow && <radialGradient id={`gpg-${id}`}><stop offset="55%" stopColor={k.glow} stopOpacity=".46" /><stop offset="100%" stopColor={k.glow} stopOpacity="0" /></radialGradient>}
        {metal && <linearGradient id={`gpm-${id}`} gradientUnits="userSpaceOnUse" x1="20" y1="18" x2="80" y2="96">{metal.c.map((c, i) => <stop key={i} offset={[0, 0.2, 0.42, 0.56, 0.74, 1][i]} stopColor={c} />)}</linearGradient>}
        {k.sweep && <linearGradient id={`gps-${id}`}><stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".7" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>}
        <clipPath id={`gpc-${id}`}><circle cx={CX} cy={CY} r={R} /></clipPath>
      </defs>
      {k.sweep && <style>{SHINE_CSS}</style>}
      {k.glow && <circle cx="50" cy="53" r="50" fill={`url(#gpg-${id})`} />}
      {k.back?.()}
      <ellipse cx={CX} cy={CY + R + (metal ? 3.4 : 1.4)} rx={R * 0.8} ry="4" fill="rgba(0,0,0,.26)" />
      {/* the stone, the contest in its body */}
      <circle cx={CX} cy={CY} r={R} fill={`url(#gpb-${id})`} />
      {k.pat && <g clipPath={`url(#gpc-${id})`}>{k.pat(id)}</g>}
      <circle cx={CX} cy={CY} r={R} fill={`url(#gpv-${id})`} />
      {k.bounce && <path d={`M${pt(12, 30.6)}A30.6 30.6 0 0 1 ${pt(74, 30.6)}`} fill="none" stroke={k.bounce} strokeOpacity=".42" strokeWidth="2.2" strokeLinecap="round" />}
      {!metal && <circle cx={CX} cy={CY} r={R} fill="none" stroke="rgba(0,0,0,.5)" strokeWidth="1.5" />}
      {/* the gloss */}
      <path d="M21.4 54C22 39.5 33 28 47.5 26.6C39 31.6 31.6 40 29 53.4C28 58.4 21.4 58.6 21.4 54Z" fill={`url(#gpl-${id})`} opacity=".8" />
      <circle cx="27.6" cy="63.4" r="1.7" fill="#fff" opacity=".65" />
      {/* the eyes */}
      <g fill={k.eyes ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.5)'}><rect x="37.3" y={CY - 14} width="10" height="17" rx="5" /><rect x="52.7" y={CY - 14} width="10" height="17" rx="5" /></g>
      <g fill={k.eyes ?? '#ffffff'}><rect x="38.7" y={CY - 13.2} width="7.2" height="14.2" rx="3.6" /><rect x="54.1" y={CY - 13.2} width="7.2" height="14.2" rx="3.6" /></g>
      {k.eyes && <g fill="#fff"><circle cx="43.6" cy={CY - 9.6} r="1.7" /><circle cx="59" cy={CY - 9.6} r="1.7" /></g>}
      {k.sweep && <g clipPath={`url(#gpc-${id})`} style={{ mixBlendMode: 'screen' }}><rect className="gp-sweep" x="0" y="-10" width="20" height="130" fill={`url(#gps-${id})`} transform="skewX(-20)" /></g>}
      {/* the bezel */}
      {metal && <>
        <circle cx={CX} cy={CY} r={RI} fill="none" stroke={metal.line} strokeWidth="7" />
        <circle cx={CX} cy={CY} r={RI} fill="none" stroke={m} strokeWidth="5" />
        <path d={`M${pt(-172, RI + 1.2)}A${RI + 1.2} ${RI + 1.2} 0 0 1 ${pt(-60, RI + 1.2)}`} fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="1.1" strokeLinecap="round" />
        <circle cx={CX} cy={CY} r={RI - 1.9} fill="none" stroke={metal.lo} strokeOpacity=".7" strokeWidth=".9" />
      </>}
      {k.over?.()}
      {k.prop?.()}
      {/* the place, on a plaque */}
      {k.plaque && metal && (() => {
        const w = k.plaque.length > 2 ? 34 : 19, y = CY + 29.4;
        return <g><path d={`M${50 - w / 2} ${y}h${w}l4 6 -4 6h-${w}l-4 -6z`} fill={m} stroke={metal.line} strokeWidth="1.6" strokeLinejoin="round" />
          <path d={`M${50 - w / 2 + 0.6} ${y + 1.6}h${w - 1.2}`} stroke="#fff" strokeOpacity=".8" strokeWidth="1.2" strokeLinecap="round" />
          {T(50, y + (k.plaque.length > 2 ? 9.2 : 9.9), k.plaque, k.plaque.length > 2 ? 8.6 : 11, metal.line)}</g>;
      })()}
      {/* the grade, on a puzzle tile */}
      {g && k.grade && <g transform="rotate(-8 22 84)">
        <rect x="12.4" y="74.4" width="19.2" height="19.2" rx="4.4" fill={g.fill} stroke={g.ink} strokeWidth="1.5" /><rect x="14.4" y="76.4" width="15.2" height="15.2" rx="2.8" fill="none" stroke={g.ring} strokeWidth="1.3" />
        <path d="M15.6 82V79.6Q15.6 77.6 17.6 77.6H25" fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="1.4" strokeLinecap="round" />
        {T(22, 88.9, k.grade, 13.6, g.ink)}
      </g>}
      {k.sparks?.map(([sx, sy, s], i) => <path key={i} d={spark(sx, sy, s)} fill="#ffffff" opacity={i ? 0.9 : 1} />)}
    </svg>
  );
}
