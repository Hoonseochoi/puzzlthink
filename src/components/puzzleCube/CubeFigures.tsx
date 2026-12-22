// Pictures for the cube columns (server components). Every cube is a real state from the engine: a formula's picture is
// the cube that the formula finishes, so a picture and its formula cannot drift apart.
import type { ReactNode } from 'react';
import { FACELET, HOME, IN_LAYER, applied, cubieKind, faceletText, parseMoves, slotOf, solvedCube, viewWith, type View } from '@/lib/cube/engine';
import { GOAL } from '@/lib/cube/goals';
import type { StageId } from '@/lib/cube/guide';
import { ALGS, YELLOW_UP, beforeAlg, patternOf, type AlgId } from '@/lib/cube/formulas';
import { CubePicture, TopPicture, seenCube, seenFrom } from './CubeArt';

const block = 'mx-auto block h-auto w-full';
/** The formula as bold text for a guide string, in wide spaces so that each turn stands apart. */
export const alg = (id: AlgId) => `**${ALGS[id].replaceAll(' ', '\u2002')}**`;

/** What a guide stage ends with. */
export const StageFigure = ({ stage, gid }: { stage: StageId; gid: string }) => <CubePicture seen={seenFrom(GOAL[stage].stickers, GOAL[stage].view)} gid={gid} className={block} />;

/** The cube just before a formula as stickers, with the pieces that do not matter for it greyed out. */
function before(id: AlgId, matters: (piece: number, colour: string) => boolean) {
  const cube = beforeAlg(id), at = new Map(HOME.map((_, c) => [slotOf(cube, c), c])), text = faceletText(cube);
  return FACELET.map(({ slot }, i) => (matters(at.get(slot)!, text[i]) ? text[i] : '.')).join('');
}

/**
 * The top from above just before the formula. `yellow` colours only the yellow stickers (which way the pieces are
 * turned): of all pieces, or of the edges alone for the cross.
 */
export function TopFigure({ id, yellow = false }: { id: AlgId; yellow?: boolean | 'edges' }) {
  const seen = seenFrom(before(id, (c, colour) => !yellow || (colour === 'D' && (yellow !== 'edges' || cubieKind(c) !== 3))), YELLOW_UP);
  return <TopPicture seen={seen} gid={`cf${id}`} className={`${block} max-w-[132px]`} />;
}
const FROM_LEFT = viewWith(3, 1); // the left-hand formulas' place, seen from the front left corner
/** The first two layers just before the formula: the piece to put in and what is already done, the rest grey. */
export function BeforeFigure({ id }: { id: 'cornerRight' | 'cornerLeft' | 'middleRight' | 'middleLeft' }) {
  const corner = id.startsWith('corner');
  return <CubePicture seen={seenFrom(before(id, (c) => cubieKind(c) === 1 || (corner ? IN_LAYER[0][c] : !IN_LAYER[3][c])), id.endsWith('Left') ? FROM_LEFT : YELLOW_UP)} gid={`cb${id}`} className={block} />;
}
export const PatternFigure = ({ id }: { id: AlgId }) => <CubePicture seen={seenCube(patternOf(id))} gid={`cp${id}`} className={`${block} max-w-[150px]`} />;
/** One turn: the solved cube with its arrow. */
export const TurnFigure = ({ turn, view = 0 }: { turn: string; view?: View }) => <CubePicture seen={seenCube(applied(solvedCube(), parseMoves(turn)), view)} arrow={turn} gid={`ct${turn.replace("'", 'i')}`} className={`${block} max-w-[120px]`} />;

export function TurnGrid({ turns, names }: { turns: string[]; names: Record<string, string> }) {
  return (
    <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
      {turns.map((s) => <div key={s} className="rounded-[16px] border border-white/10 bg-white/[0.035] p-3 text-center"><TurnFigure turn={s} /><p className="mt-1 font-mono text-lg font-black text-(--accent)">{s}</p><p className="break-keep text-[11.5px] leading-4 text-white/55">{names[s]}</p></div>)}
    </div>
  );
}

const S = ['#fbf8f0', '#e03040', '#22a55b', '#ffd21a', '#ff8a24', '#2467d8'];
/** A cube of n×n stickers a face, drawn in the house look (not a playable state: only the size matters). */
export function SizeFigure({ n }: { n: number }) {
  const K = Math.sqrt(3) / 2, u = 3 / n;
  const face = (m: string, o: string, c: string, k: string) => <g key={k} transform={`matrix(${m} ${o})`}>{Array.from({ length: n * n }, (_, i) => <circle key={i} cx={((i % n) + 0.5) * u} cy={(Math.floor(i / n) + 0.5) * u} r={u * 0.42} fill={c} />)}</g>;
  return (
    <svg viewBox="-3.1 -3.3 6.2 6.6" className={`${block} max-w-[140px]`} aria-hidden focusable="false">
      <path d={`M0 -3 L${3 * K} -1.5 V1.5 L0 3 L${-3 * K} 1.5 V-1.5 Z`} fill="#1b2436" stroke="#1b2436" strokeWidth=".34" strokeLinejoin="round" />
      {face(`${K} .5 ${-K} .5`, '0 -3', S[0], 'u')}{face(`${K} -.5 0 1`, '0 0', S[1], 'r')}{face(`${K} .5 0 1`, `${-3 * K} -1.5`, S[2], 'f')}
    </svg>
  );
}

const poly = (n: number, r: number, turn = -90): [number, number][] => Array.from({ length: n }, (_, i) => { const a = ((turn + (360 / n) * i) * Math.PI) / 180; return [r * Math.cos(a), r * Math.sin(a)]; });
const pts = (p: [number, number][]) => p.map((q) => q.map((v) => v.toFixed(3)).join(',')).join(' ');
const mix = (a: [number, number], b: [number, number], t: number): [number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** One face of a puzzle that is not made of square layers, with its cuts. */
export function FaceFigure({ kind }: { kind: 'pyraminx' | 'megaminx' | 'skewb' | 'square1' }) {
  let shape: ReactNode, cuts: [[number, number], [number, number]][] = [], fill = S[0];
  if (kind === 'pyraminx') {
    const p = poly(3, 1.45); fill = S[3]; shape = <polygon points={pts(p)} />;
    for (const t of [1 / 3, 2 / 3]) for (let i = 0; i < 3; i++) cuts.push([mix(p[i], p[(i + 1) % 3], t), mix(p[i], p[(i + 2) % 3], t)]);
  } else if (kind === 'megaminx') {
    const p = poly(5, 1.4); fill = S[2]; shape = <polygon points={pts(p)} />;
    for (let i = 0; i < 5; i++) cuts.push([mix(p[i], p[(i + 4) % 5], 0.36), mix(p[(i + 1) % 5], p[(i + 2) % 5], 0.36)]);
  } else if (kind === 'skewb') {
    fill = S[4]; shape = <rect x="-1.15" y="-1.15" width="2.3" height="2.3" rx=".08" />;
    cuts = [[[0, -1.15], [1.15, 0]], [[1.15, 0], [0, 1.15]], [[0, 1.15], [-1.15, 0]], [[-1.15, 0], [0, -1.15]]];
  } else {
    // seen from above: four corners of 60° and four edges of 30°, meeting in the middle
    shape = <rect x="-1.15" y="-1.15" width="2.3" height="2.3" rx=".08" />;
    const a = 1.15 * Math.tan(Math.PI / 12);
    cuts = ([[a, -1.15], [1.15, -a], [1.15, a], [a, 1.15], [-a, 1.15], [-1.15, a], [-1.15, -a], [-a, -1.15]] as [number, number][]).map((q) => [[0, 0], q]);
  }
  return (
    <svg viewBox="-1.6 -1.6 3.2 3.2" className={`${block} max-w-[140px]`} aria-hidden focusable="false">
      <g fill={fill} stroke="#1b2436" strokeWidth=".17" strokeLinejoin="round">{shape}</g>
      {cuts.map(([a, b], i) => <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#1b2436" strokeWidth=".1" strokeLinecap="round" />)}
    </svg>
  );
}
/** 미러 블록: one colour, layers of different thickness. */
export function MirrorFigure() {
  const K = Math.sqrt(3) / 2, c = [0, 0.55, 1.55, 3], face = (m: string, o: string, f: string, k: string) => <g key={k} transform={`matrix(${m} ${o})`}>{[0, 1, 2].flatMap((x) => [0, 1, 2].map((y) => <rect key={`${x}${y}`} x={c[x] + 0.05} y={c[y] + 0.05} width={c[x + 1] - c[x] - 0.1} height={c[y + 1] - c[y] - 0.1} rx=".08" fill={f} />))}</g>;
  return (
    <svg viewBox="-3.1 -3.3 6.2 6.6" className={`${block} max-w-[140px]`} aria-hidden focusable="false">
      <path d={`M0 -3 L${3 * K} -1.5 V1.5 L0 3 L${-3 * K} 1.5 V-1.5 Z`} fill="#1b2436" stroke="#1b2436" strokeWidth=".34" strokeLinejoin="round" />
      {face(`${K} .5 ${-K} .5`, '0 -3', '#ffe08a', 'u')}{face(`${K} -.5 0 1`, '0 0', '#c98a1c', 'r')}{face(`${K} .5 0 1`, `${-3 * K} -1.5`, '#eab63e', 'f')}
    </svg>
  );
}
