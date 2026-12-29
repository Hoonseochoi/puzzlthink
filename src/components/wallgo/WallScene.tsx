import type { PieceKind, PlayerId, Variant } from '@/lib/wallgo';
import { seatsOf } from '../wallgoTheme';
import { type WallLook, useWallLook } from './look';

const S = 40; // a square
const GROUND = { 1: { base: '#8ba6ad', foot: '#5b6d72', tile: '#f3f6f3', groove: '#bccdce', wall: '#33444c', side: '#17242a' }, 2: { base: '#73757e', foot: '#4b4d53', tile: '#f9ddd2', groove: '#dc9f8c', wall: '#595d68', side: '#2b2e36' } } as const;

const OLD_GROUND = { 1: { base: '#3a3e4a', foot: '#15171c', tile: '#2b2f39', groove: '#101217', wall: '#dfe4ee', side: '#7d8597' }, 2: { base: '#7a7d85', foot: '#4b4d53', tile: '#e79b8a', groove: '#b9695a', wall: '#45484f', side: '#26282d' } } as const;

type At = [col: number, row: number];
export type SceneSpec = {
  cols: number; rows: number;
  land?: [PlayerId, At[]][]; pieces?: [PlayerId, ...At, PieceKind?][];
  /** The line above (`h`) or left (`v`) of a square; `by`: the wall that was just built; `gone`: knocked down. */
  walls?: { d: 'h' | 'v'; at: At; by?: PlayerId; gone?: boolean }[];
  /** The way a piece goes, square by square, from where it stood. */
  paths?: { by: PlayerId; via: At[] }[];
};

/** A small corner of the board drawn still, in the game's own look, for the tutorial. */
export default function WallScene({ variant, spec, width = 210 }: { variant: Variant; spec: SceneSpec; width?: number }) {
  const look = useWallLook();
  return <svg aria-hidden viewBox={`-10 -10 ${spec.cols * S + 20} ${spec.rows * S + 28}`} style={{ width, maxWidth: '100%', height: 'auto' }}><SceneArt variant={variant} spec={spec} look={look} /></svg>;
}

/** The drawing on its own, 40 units a square (the home card puts it in its own frame). */
export function SceneArt({ variant, spec, look = 'new' }: { variant: Variant; spec: SceneSpec; look?: WallLook }) {
  // how far closed land and walls stand up: the old look is flat
  const old = look === 'old', UP = old ? 0 : 5, TALL = old ? 1 : 7;
  const g = (old ? OLD_GROUND : GROUND)[variant], seats = seatsOf(variant, look), W = spec.cols * S, H = spec.rows * S;
  const raised = new Set(spec.land?.flatMap(([, cells]) => cells.map((c) => c.join())));
  return (
    <>
      <rect x={-9} y={-2} width={W + 18} height={H + 18} rx={10} fill={g.foot} />
      <rect x={-9} y={-9} width={W + 18} height={H + 18} rx={10} fill={g.base} />
      <rect width={W} height={H} rx={3} fill={g.groove} />
      {Array.from({ length: spec.cols * spec.rows }, (_, i) => <rect key={i} x={(i % spec.cols) * S + 1.5} y={Math.floor(i / spec.cols) * S + 1.5} width={S - 3} height={S - 3} rx={1.5} fill={g.tile} />)}
      {spec.land?.map(([p, cells]) => (
        <g key={p}>
          {!old && cells.map(([c, r]) => <rect key={`s${c}${r}`} x={c * S} y={r * S} width={S} height={S} fill={seats[p]} style={{ filter: 'brightness(.62)' }} />)}
          {cells.map(([c, r]) => <rect key={`t${c}${r}`} x={c * S} y={r * S - UP} width={S + 0.4} height={S + 0.4} fill={seats[p]} opacity={old ? 0.42 : undefined} />)}
        </g>
      ))}
      {spec.paths?.map(({ by, via }, i) => (
        <g key={i} fill="none" stroke={seats[by]}>
          <circle cx={(via[0][0] + 0.5) * S} cy={(via[0][1] + 0.5) * S} r={9} strokeWidth={3} strokeDasharray="5 4" />
          <polyline points={via.map(([c, r]) => `${(c + 0.5) * S},${(r + 0.5) * S}`).join(' ')} strokeWidth={4} strokeLinejoin="round" strokeDasharray="1 8" strokeLinecap="round" />
        </g>
      ))}
      {spec.walls?.map(({ d, at: [c, r], by, gone }, i) => {
        const v = d === 'v', x = c * S - 4, y = r * S - 4, w = v ? 8 : S + 8, h = v ? S + 8 : 8, top = by === undefined ? g.wall : seats[by];
        if (gone) return <rect key={i} x={x + 1} y={y} width={w - 2} height={h - 1} rx={2} fill="none" stroke={g.wall} strokeWidth={2} strokeDasharray="4 4" />;
        return <g key={i}><rect x={x} y={y - 1} width={w} height={h} rx={2} fill={by === undefined ? g.side : top} style={by === undefined ? undefined : { filter: 'brightness(.55)' }} /><rect x={x} y={y - TALL} width={w} height={h} rx={2} fill={top} /></g>;
      })}
      {spec.pieces?.map(([p, c, r, kind], i) => {
        const x = (c + 0.5) * S, y = (r + 0.5) * S - (raised.has(`${c},${r}`) ? UP : 0), sq = kind === 'square';
        return (
          <g key={i} transform={`translate(${x} ${y})`}>
            {sq ? <><rect x={-14} y={-14} width={28} height={28} rx={6} fill="#fff" /><rect x={-11.5} y={-11.5} width={23} height={23} rx={4.5} fill={seats[p]} /></> : <><circle r={14.5} fill="#fff" /><circle r={12} fill={seats[p]} /></>}
            <g fill="#fff"><rect x={-4.2} y={-5} width={2.6} height={5.6} rx={1.3} /><rect x={1.6} y={-5} width={2.6} height={5.6} rx={1.3} /></g>
          </g>
        );
      })}
    </>
  );
}
