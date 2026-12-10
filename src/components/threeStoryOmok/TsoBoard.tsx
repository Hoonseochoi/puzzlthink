"use client";

import { useId } from 'react';
import { CELLS, CENTER, LINES, N_CELLS, TSO_SIDE, type TsoSeat } from '@/lib/threeStoryOmok';

/**
 * The 3층 오목 board, drawn at a tilt so stacks read as towers: a wooden hexagon with the triangular grid, stones as
 * discs that stack upward. The top disc's face is the colour that counts; the stones under it show as bands on the
 * side. A height badge sits on stacks of two or three, and third-level stones carry a gold rim.
 */
export const STONE = {
  0: { face: ['#6b6f7a', '#24262c', '#0b0c0f'], side: ['#1b1c21', '#050506'], rim: '#000000' },
  1: { face: ['#ffffff', '#eceae4', '#c9c5bb'], side: ['#d6d2c7', '#8f8a7e'], rim: '#7d786c' },
} as const;

const S = 40; // cell spacing
const TILT = 0.72; // vertical squash of the board plane
const RX = S * 0.41;
const RY = RX * TILT;
const DZ = S * 0.24; // height of one stone
const R = TSO_SIDE - 1;
const MARGIN_X = 30;
const TOP = 3 * DZ + RY + 22;
const ROW = S * 0.866 * TILT;
export const BOARD_W = 2 * R * S + 2 * MARGIN_X;
export const BOARD_H = TOP + 2 * R * ROW + 34;

export const cellX = (c: number) => BOARD_W / 2 + (CELLS[c].q + CELLS[c].r / 2) * S;
export const cellY = (c: number) => TOP + (CELLS[c].r + R) * ROW;
const pt = (q: number, r: number) => [BOARD_W / 2 + (q + r / 2) * S, TOP + (r + R) * ROW] as const;

/** Back to front, so nearer stacks overlap farther ones. */
const ORDER = Array.from({ length: N_CELLS }, (_, i) => i).sort((a, b) => cellY(a) - cellY(b) || cellX(a) - cellX(b));

const corner = (q: number, r: number, k = (R + 0.85) / R) => pt(q * k, r * k);
const HEX = [corner(R, 0), corner(0, R), corner(-R, R), corner(-R, 0), corner(0, -R), corner(R, -R)];
const hexPath = (dy = 0) => HEX.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${(y + dy).toFixed(1)}`).join('') + 'Z';
/** One cell's tap area: the hexagon around its centre in the board plane. */
const cellHit = (c: number) => {
  const x = cellX(c), y = cellY(c);
  const w = S / 2, h = ROW * 0.68;
  return `M${x - w} ${y - h * 0.5}L${x} ${y - h}L${x + w} ${y - h * 0.5}L${x + w} ${y + h * 0.5}L${x} ${y + h}L${x - w} ${y + h * 0.5}Z`;
};

export type TsoBoardView = {
  stacks: TsoSeat[][];
  /** The stack picked to move (lifted, ringed). */
  selected?: number | null;
  /** Where the picked stone may go (ghost at the landing height). */
  targets?: number[];
  /** Empty cells where a stone can be placed now (a small dot). */
  placeable?: number[];
  /** Empty cells barred by the opening rule (a faint ✕). */
  forbidden?: number[];
  /** A stone about to be placed or moved there. */
  ghost?: { cell: number; seat: TsoSeat } | null;
  last?: { from?: number; to: number } | null;
  win?: number[];
  /** Badges with the stack height on stacks of two and three. */
  heights?: boolean;
};

function Disc({ x, y, seat, gid, dim = 1, gold = false, ring, ghost = false }: {
  x: number; y: number; seat: TsoSeat; gid: string; dim?: number; gold?: boolean; ring?: string; ghost?: boolean;
}) {
  // y = the centre of the top face.
  const side = `M${x - RX} ${y}A${RX} ${RY} 0 0 0 ${x + RX} ${y}L${x + RX} ${y + DZ}A${RX} ${RY} 0 0 1 ${x - RX} ${y + DZ}Z`;
  return (
    <g opacity={ghost ? 0.55 : dim}>
      <path d={side} fill={`url(#${gid}-side${seat})`} stroke={STONE[seat].rim} strokeWidth={0.6} strokeOpacity={0.6} />
      <ellipse cx={x} cy={y} rx={RX} ry={RY} fill={`url(#${gid}-face${seat})`} stroke={gold ? '#f5b83d' : STONE[seat].rim} strokeWidth={gold ? 2.6 : 0.7} strokeOpacity={gold ? 1 : 0.55} />
      <ellipse cx={x - RX * 0.32} cy={y - RY * 0.35} rx={RX * 0.36} ry={RY * 0.28} fill="#ffffff" opacity={seat === 0 ? 0.16 : 0.5} />
      {ring && <ellipse cx={x} cy={y} rx={RX + 3.5} ry={RY + 3} fill="none" stroke={ring} strokeWidth={2.4} strokeDasharray={ghost ? '4 3' : undefined} />}
    </g>
  );
}

/** The viewBox around a few cells (a close-up for tutorials). */
function cropBox(cells: number[]) {
  const xs = cells.map(cellX), ys = cells.map(cellY);
  const x0 = Math.min(...xs) - S * 0.75, x1 = Math.max(...xs) + S * 0.75;
  const y0 = Math.min(...ys) - 3 * DZ - RY - 14, y1 = Math.max(...ys) + RY + 10;
  return `${x0.toFixed(1)} ${y0.toFixed(1)} ${(x1 - x0).toFixed(1)} ${(y1 - y0).toFixed(1)}`;
}

export default function TsoBoard({ view, onCell, className = '', label, crop }: {
  view: TsoBoardView; onCell?: (cell: number) => void; className?: string; label?: string;
  /** Show only the area around these cells. */
  crop?: number[];
}) {
  const gid = `tso${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const { stacks, selected = null, targets = [], placeable = [], forbidden = [], ghost = null, last = null, win = [], heights = true } = view;
  const tset = new Set(targets), pset = new Set(placeable), fset = new Set(forbidden), wset = new Set(win);
  return (
    <svg viewBox={crop?.length ? cropBox(crop) : `0 0 ${BOARD_W} ${BOARD_H}`} className={`block h-auto w-full select-none ${className}`} role="img" aria-label={label} style={{ touchAction: 'manipulation' }}>
      <defs>
        {([0, 1] as TsoSeat[]).map((s) => (
          <g key={s}>
            <radialGradient id={`${gid}-face${s}`} cx="38%" cy="32%" r="75%">
              <stop offset="0%" stopColor={STONE[s].face[0]} /><stop offset="55%" stopColor={STONE[s].face[1]} /><stop offset="100%" stopColor={STONE[s].face[2]} />
            </radialGradient>
            <linearGradient id={`${gid}-side${s}`} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor={STONE[s].side[1]} /><stop offset="45%" stopColor={STONE[s].side[0]} /><stop offset="100%" stopColor={STONE[s].side[1]} />
            </linearGradient>
          </g>
        ))}
        <linearGradient id={`${gid}-wood`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e3b878" /><stop offset="55%" stopColor="#c99353" /><stop offset="100%" stopColor="#a8743c" />
        </linearGradient>
        <filter id={`${gid}-glow`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" /></filter>
      </defs>
      {/* board: thickness, then the top */}
      <path d={hexPath(16)} fill="#5a3818" />
      <path d={hexPath(8)} fill="#7a4d22" />
      <path d={hexPath()} fill={`url(#${gid}-wood)`} stroke="#f2cf96" strokeOpacity={0.5} strokeWidth={1.2} />
      {LINES.map((line, i) => (
        <line key={i} x1={cellX(line[0])} y1={cellY(line[0])} x2={cellX(line[line.length - 1])} y2={cellY(line[line.length - 1])} stroke="#4a2c10" strokeOpacity={0.55} strokeWidth={1.1} />
      ))}
      {/* the centre (no opening stone there) */}
      <ellipse cx={cellX(CENTER)} cy={cellY(CENTER)} rx={RX * 0.5} ry={RY * 0.5} fill="none" stroke="#4a2c10" strokeWidth={1.6} />
      {Array.from({ length: N_CELLS }, (_, c) => (
        <g key={c} pointerEvents="none">
          <ellipse cx={cellX(c)} cy={cellY(c)} rx={RX * 0.32} ry={RY * 0.32} fill="#3a220c" opacity={stacks[c].length ? 0 : 0.55} />
          {pset.has(c) && !stacks[c].length && <ellipse cx={cellX(c)} cy={cellY(c)} rx={RX * 0.42} ry={RY * 0.42} fill="#f5b83d" opacity={0.55} />}
          {fset.has(c) && !stacks[c].length && <path d={`M${cellX(c) - 5} ${cellY(c) - 3.6}L${cellX(c) + 5} ${cellY(c) + 3.6}M${cellX(c) + 5} ${cellY(c) - 3.6}L${cellX(c) - 5} ${cellY(c) + 3.6}`} stroke="#b3261e" strokeWidth={1.8} strokeLinecap="round" opacity={0.75} />}
        </g>
      ))}
      {last?.from !== undefined && <ellipse cx={cellX(last.from)} cy={cellY(last.from) - stacks[last.from].length * DZ} rx={RX * 0.7} ry={RY * 0.7} fill="none" stroke="#f5b83d" strokeWidth={1.6} strokeDasharray="3 3" opacity={0.8} pointerEvents="none" />}
      {ORDER.map((c) => {
        const st = stacks[c];
        const x = cellX(c), base = cellY(c);
        const lift = selected === c ? 5 : 0;
        const h = st.length;
        const topY = base - h * DZ - lift;
        const won = wset.has(c);
        return (
          <g key={c} onClick={onCell ? () => onCell(c) : undefined} style={onCell ? { cursor: 'pointer' } : undefined} data-cell={c} data-h={h} data-top={h ? st[h - 1] : undefined} data-target={tset.has(c) ? 1 : undefined}>
            <path d={cellHit(c)} fill="transparent" />
            {won && h > 0 && <ellipse cx={x} cy={topY} rx={RX + 6} ry={RY + 5} fill="#f5b83d" opacity={0.85} filter={`url(#${gid}-glow)`} />}
            {st.map((seat, k) => {
              const isTop = k === h - 1;
              return <Disc key={k} x={x} y={base - (k + 1) * DZ - (isTop ? lift : 0)} seat={seat} gid={gid} dim={isTop ? 1 : 0.92} gold={isTop && k === 2}
                ring={isTop && selected === c ? '#f5b83d' : isTop && last?.to === c ? '#ff6b5a' : undefined} />;
            })}
            {tset.has(c) && (ghost?.cell === c
              ? <Disc x={x} y={base - (h + 1) * DZ} seat={ghost.seat} gid={gid} ghost ring="#f5b83d" gold={h === 2} />
              : <ellipse cx={x} cy={base - h * DZ - (h ? 0 : 0)} rx={RX * 0.78} ry={RY * 0.78} fill="#f5b83d" fillOpacity={0.28} stroke="#f5b83d" strokeWidth={2} className="animate-pulse" />)}
            {!tset.has(c) && ghost?.cell === c && <Disc x={x} y={base - (h + 1) * DZ} seat={ghost.seat} gid={gid} ghost ring="#f5b83d" />}
            {heights && h >= 2 && (
              <g pointerEvents="none">
                <rect x={x + RX * 0.55} y={topY - RY - 9} width={15} height={13} rx={6.5} fill={h === 3 ? '#f5b83d' : '#1b1b22'} stroke={h === 3 ? '#7a4d00' : '#ffffff55'} strokeWidth={1} />
                <text x={x + RX * 0.55 + 7.5} y={topY - RY + 1} textAnchor="middle" fontSize={10} fontWeight={900} fill={h === 3 ? '#1a1206' : '#ffffff'} fontFamily="ui-monospace, monospace">{h}</text>
              </g>
            )}
          </g>
        );
      })}
    </svg>
  );
}
