// 퍼즐띵크 큐브 pictures outside the 3D stage (server-safe SVG): the guide's goal pictures, the columns' diagrams, the
// title screen, the home tile and the share image. Drawn from real cube states, so a picture is never a wrong cube.
import type { ReactNode } from 'react';
import { FACELET, HOME, ROT_INV, faceInView, faceletAt, faceletText, rotVec, type Cube, type View } from '@/lib/cube/engine';
import { DESIGNS, DESIGN_IDS, type DesignId } from '@/lib/cube/designs';

const COLOURS = Object.fromEntries(DESIGN_IDS.map((d) => [d, Object.fromEntries([...'URFDLB'].map((c, i) => [c, DESIGNS[d].stones[i]]))])) as Record<DesignId, Record<string, string>>;
const GREY = '#8794a6';
/** '.' = a piece that does not matter yet, 'o' = in its place, turned any way. */
const colour = (c: string, design: DesignId = 'basic') => COLOURS[design][c] ?? (c === 'o' ? '#b9c4d2' : GREY);

/** The 54 stickers as they lie when the cube is held `view`: U 0–8, R 9–17, F 18–26, D, L, B, read off the screen. */
export function seenFrom(state: string, view: View): string {
  return FACELET.map(({ slot, face }) => {
    const v = rotVec(ROT_INV[view], HOME[slot]), body = HOME.findIndex((h) => h.every((x, i) => x === v[i]));
    return state[faceletAt(body, faceInView(view, face))];
  }).join('');
}
export const seenCube = (cube: Cube, view: View = 0) => seenFrom(faceletText(cube), view);

const K = Math.sqrt(3) / 2;
/** A face's own axes on the paper: column, row, and where its top-left corner is (cube of side 3, centre at 0,0). */
const FACE = {
  U: { m: [K, 0.5, -K, 0.5], o: [0, -3], at: 0 },
  R: { m: [K, -0.5, 0, 1], o: [0, 0], at: 9 },
  F: { m: [K, 0.5, 0, 1], o: [-3 * K, -1.5], at: 18 },
} as const;
type FaceKey = keyof typeof FACE;

/** Arrows for a turn, in the units of one face: straight along a row or column, or round it. */
const ARROW: Record<string, { on: FaceKey; d: string; tip: [number, number, number] }> = {
  U: { on: 'F', d: 'M2.6 .5 H.62', tip: [0.42, 0.5, 180] }, "U'": { on: 'F', d: 'M.4 .5 H2.38', tip: [2.58, 0.5, 0] },
  D: { on: 'F', d: 'M.4 2.5 H2.38', tip: [2.58, 2.5, 0] }, "D'": { on: 'F', d: 'M2.6 2.5 H.62', tip: [0.42, 2.5, 180] },
  R: { on: 'F', d: 'M2.5 2.6 V.62', tip: [2.5, 0.42, -90] }, "R'": { on: 'F', d: 'M2.5 .4 V2.38', tip: [2.5, 2.58, 90] },
  L: { on: 'F', d: 'M.5 .4 V2.38', tip: [0.5, 2.58, 90] }, "L'": { on: 'F', d: 'M.5 2.6 V.62', tip: [0.5, 0.42, -90] },
  F: { on: 'F', d: 'M.62 1.9 A.98 .98 0 1 1 2.2 2.2', tip: [2.06, 2.34, 138] }, "F'": { on: 'F', d: 'M2.38 1.9 A.98 .98 0 1 0 .8 2.2', tip: [0.94, 2.34, 42] },
  B: { on: 'U', d: 'M2.6 .5 H.62', tip: [0.42, 0.5, 180] }, "B'": { on: 'U', d: 'M.4 .5 H2.38', tip: [2.58, 0.5, 0] },
};

/** The cube from its top-front-right corner. `seen` = at least the first 27 letters of seenFrom(). */
export function CubePicture({ seen, gid, arrow, className, design = 'basic', size, children }: {
  seen: string; gid: string;
  /** a turn to show: "R", "U'", "F2" … */
  arrow?: string; className?: string; design?: DesignId;
  /** width and height in px, where CSS cannot give them (the share image) */
  size?: [number, number]; children?: ReactNode;
}) {
  const body = DESIGNS[design].body, seams = design === 'celadon' ? '#e0a52c' : null;
  const a = arrow ? ARROW[arrow.replace('2', '')] : null, twice = arrow?.endsWith('2');
  return (
    <svg viewBox="-3.1 -3.3 6.2 6.6" width={size?.[0]} height={size?.[1]} className={className} aria-hidden focusable="false">
      <defs>
        <radialGradient id={`${gid}h`} cx=".36" cy=".3" r=".75"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".45" stopColor="#fff" stopOpacity=".06" /><stop offset="1" stopColor="#001" stopOpacity=".2" /></radialGradient>
      </defs>
      <path d={`M0 -3 L${3 * K} -1.5 V1.5 L0 3 L${-3 * K} 1.5 V-1.5 Z`} fill={body} stroke={body} strokeWidth=".34" strokeLinejoin="round" />
      {(['U', 'R', 'F'] as FaceKey[]).map((k) => {
        const f = FACE[k];
        return (
          <g key={k} transform={`matrix(${f.m.join(' ')} ${f.o.join(' ')})`}>
            <rect x="0" y="0" width="3" height="3" rx=".2" fill={k === 'U' ? '#fff' : '#000'} opacity={k === 'U' ? 0.12 : k === 'R' ? 0.2 : 0.02} />
            {seams && <path d="M1 0 V3 M2 0 V3 M0 1 H3 M0 2 H3" stroke={seams} strokeWidth=".07" />}
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
              const c = seen[f.at + i], x = (i % 3) + 0.5, y = Math.floor(i / 3) + 0.5, off = c === '.' || c === 'o';
              return (
                <g key={i} opacity={off ? 0.55 : 1}>
                  <circle cx={x} cy={y} r=".43" fill={colour(c, design)} />
                  <circle cx={x} cy={y} r=".43" fill={`url(#${gid}h)`} />
                  {c === 'o' && <circle cx={x} cy={y} r=".17" fill="none" stroke="#28324a" strokeWidth=".08" />}
                </g>
              );
            })}
            {a?.on === k && (
              <g>
                <path d={a.d} fill="none" stroke="#fff" strokeWidth=".46" strokeLinecap="round" /><path d={a.d} fill="none" stroke="#e8337a" strokeWidth=".24" strokeLinecap="round" />
                <path d="M-.34 -.38 L.3 0 L-.34 .38 Z" transform={`translate(${a.tip[0]} ${a.tip[1]}) rotate(${a.tip[2]})`} fill="#e8337a" stroke="#fff" strokeWidth=".1" strokeLinejoin="round" />
              </g>
            )}
          </g>
        );
      })}
      {design === 'starlight' && [[-2.2, -1.9], [1.4, -2.55], [2.35, 0.2], [-1.3, 2.05], [0.1, -0.05]].map(([x, y]) => <path key={x} d={`M${x} ${y - 0.17} L${x + 0.05} ${y - 0.05} L${x + 0.17} ${y} L${x + 0.05} ${y + 0.05} L${x} ${y + 0.17} L${x - 0.05} ${y + 0.05} L${x - 0.17} ${y} L${x - 0.05} ${y - 0.05} Z`} fill="#fff" />)}
      {twice && <g><circle cx="2.25" cy="2.45" r=".62" fill="#e8337a" stroke="#fff" strokeWidth=".12" /><text x="2.25" y="2.71" textAnchor="middle" fontSize=".74" fontWeight="900" fill="#fff">×2</text></g>}
      {children}
    </svg>
  );
}

/** The top face from above with the stickers round its edge (last-layer cases). `seen` = all 54 letters. */
export function TopPicture({ seen, gid, className }: { seen: string; gid: string; className?: string }) {
  const cell = (c: string, x: number, y: number, w: number, h: number, key: string) => <rect key={key} x={x - w / 2} y={y - h / 2} width={w} height={h} rx={Math.min(w, h) * 0.45} fill={colour(c)} opacity={c === '.' ? 0.5 : 1} />;
  return (
    <svg viewBox="-.62 -.62 4.24 4.24" className={className} aria-hidden focusable="false">
      <defs><radialGradient id={`${gid}t`} cx=".36" cy=".3" r=".75"><stop offset="0" stopColor="#fff" stopOpacity=".55" /><stop offset=".5" stopColor="#fff" stopOpacity="0" /></radialGradient></defs>
      <rect x="-.52" y="-.52" width="4.04" height="4.04" rx=".5" fill={DESIGNS.basic.body} />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => { const x = (i % 3) + 0.5, y = Math.floor(i / 3) + 0.5; return <g key={i} opacity={seen[i] === '.' ? 0.5 : 1}><circle cx={x} cy={y} r=".42" fill={colour(seen[i])} /><circle cx={x} cy={y} r=".42" fill={`url(#${gid}t)`} /></g>; })}
      {[0, 1, 2].map((i) => cell(seen[18 + i], i + 0.5, 3.24, 0.72, 0.24, `f${i}`))}
      {[0, 1, 2].map((i) => cell(seen[9 + i], 3.24, 2.5 - i, 0.24, 0.72, `r${i}`))}
      {[0, 1, 2].map((i) => cell(seen[45 + i], 2.5 - i, -0.24, 0.72, 0.24, `b${i}`))}
      {[0, 1, 2].map((i) => cell(seen[36 + i], -0.24, i + 0.5, 0.24, 0.72, `l${i}`))}
    </svg>
  );
}

/** The 3×3 touch grid of the play area with one zone lit and an arrow in it. */
export function ZonePicture({ zone, className }: { zone: 'top' | 'bottom' | 'left' | 'right' | 'centre' | 'all'; className?: string }) {
  const on = { top: [0, 0, 3, 1], bottom: [0, 2, 3, 1], left: [0, 0, 1, 3], right: [2, 0, 1, 3], centre: [1, 1, 1, 1], all: [0, 0, 0, 0] }[zone];
  const arrow = { top: 'M2.5 .5 H.5 M.75 .28 L.48 .5 L.75 .72', bottom: 'M.5 2.5 H2.5 M2.25 2.28 L2.52 2.5 L2.25 2.72', left: 'M.5 .5 V2.5 M.28 2.25 L.5 2.52 L.72 2.25', right: 'M2.5 2.5 V.5 M2.28 .75 L2.5 .48 L2.72 .75', centre: 'M1.2 1.5 H1.8 M1.66 1.36 L1.82 1.5 L1.66 1.64 M1.5 1.2 V1.8', all: '' }[zone];
  return (
    <svg viewBox="-.1 -.1 3.2 3.2" className={className} aria-hidden focusable="false">
      <rect x="0" y="0" width="3" height="3" rx=".28" fill="#fff" fillOpacity=".75" stroke="#28324a" strokeOpacity=".35" strokeWidth=".04" />
      <rect x={on[0]} y={on[1]} width={on[2]} height={on[3]} rx=".28" fill="#1668e8" fillOpacity=".2" />
      <path d="M1 0 V3 M2 0 V3 M0 1 H3 M0 2 H3" stroke="#28324a" strokeOpacity=".35" strokeWidth=".03" strokeDasharray=".1 .08" />
      <path d={arrow} fill="none" stroke="#1668e8" strokeWidth=".13" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
