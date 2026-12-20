"use client";

import { useId } from 'react';
import { CELLS, CENTER, LINES, N_CELLS, NEIGHBOURS, TSO_SIDE, type TsoSeat } from '@/lib/threeStoryOmok';
import { TSO_BOARD, TSO_GOLD, TSO_SEAT } from './palette';

/**
 * The 3층 오목 board, drawn at a tilt so stacks read as towers: a dark hexagon with a gold triangular lattice, and
 * glossy character stones (rose and sky, with eyes on the top stone) that stack upward. The top stone's face is the
 * colour that counts; the stones under it show as bands on the side. A floor chip (2F / 3F) sits on taller stacks,
 * third-level stones glow gold, and neighbouring third-level stones of one colour are linked by a gold line (two
 * linked = one more joined third-level stone wins; the winning three light up).
 */
const S = 40; // cell spacing
const TILT = 0.72; // vertical squash of the board plane
const RX = S * 0.41;
const RY = RX * TILT;
const DZ = S * 0.24; // height of one stone
const R = TSO_SIDE - 1;
const MARGIN_X = 30;
const TOP = 3 * DZ + RY + 24;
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

function Disc({ x, y, seat, gid, top = false, gold = false, ring, ghost = false }: {
  x: number; y: number; seat: TsoSeat; gid: string; top?: boolean; gold?: boolean; ring?: string; ghost?: boolean;
}) {
  // y = the centre of the top face.
  const side = `M${x - RX} ${y}A${RX} ${RY} 0 0 0 ${x + RX} ${y}L${x + RX} ${y + DZ}A${RX} ${RY} 0 0 1 ${x - RX} ${y + DZ}Z`;
  return (
    <g opacity={ghost ? 0.55 : 1}>
      <path d={side} fill={`url(#${gid}-side${seat})`} stroke="#000" strokeOpacity={0.35} strokeWidth={0.6} />
      <ellipse cx={x} cy={y} rx={RX} ry={RY} fill={`url(#${gid}-face${seat})`} stroke={gold ? TSO_GOLD : '#ffffff'} strokeWidth={gold ? 2.6 : 1.1} strokeOpacity={gold ? 1 : 0.6} />
      <ellipse cx={x - RX * 0.3} cy={y - RY * 0.42} rx={RX * 0.34} ry={RY * 0.2} fill="#ffffff" opacity={0.38} />
      {top && !ghost && <>
        <ellipse cx={x - RX * 0.27} cy={y + RY * 0.02} rx={RX * 0.1} ry={RY * 0.27} fill="#ffffff" />
        <ellipse cx={x + RX * 0.27} cy={y + RY * 0.02} rx={RX * 0.1} ry={RY * 0.27} fill="#ffffff" />
      </>}
      {ring && <ellipse cx={x} cy={y} rx={RX + 3.5} ry={RY + 3} fill="none" stroke={ring} strokeWidth={2.4} strokeDasharray={ghost ? '4 3' : undefined} />}
    </g>
  );
}

/** Pairs of neighbouring third-level stones with the same colour on top (the links toward a joined three). */
function thirdLinks(stacks: TsoSeat[][]): [number, number][] {
  const out: [number, number][] = [];
  for (let c = 0; c < N_CELLS; c++) {
    const s = stacks[c];
    if (s.length !== 3) continue;
    for (const n of NEIGHBOURS[c]) if (n > c && stacks[n].length === 3 && stacks[n][2] === s[2]) out.push([c, n]);
  }
  return out;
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
  const links = thirdLinks(stacks);
  const lift = (c: number) => (selected === c ? 5 : 0);
  const topOf = (c: number) => cellY(c) - stacks[c].length * DZ - lift(c);
  return (
    <svg viewBox={crop?.length ? cropBox(crop) : `0 0 ${BOARD_W} ${BOARD_H}`} className={`block h-auto w-full select-none ${className}`} role="img" aria-label={label} style={{ touchAction: 'manipulation' }}>
      <defs>
        {([0, 1] as TsoSeat[]).map((s) => (
          <g key={s}>
            <radialGradient id={`${gid}-face${s}`} cx="36%" cy="30%" r="78%">
              <stop offset="0%" stopColor={TSO_SEAT[s].light} /><stop offset="45%" stopColor={TSO_SEAT[s].base} /><stop offset="100%" stopColor={TSO_SEAT[s].dark} />
            </radialGradient>
            <linearGradient id={`${gid}-side${s}`} x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor={TSO_SEAT[s].sideDark} /><stop offset="40%" stopColor={TSO_SEAT[s].side} /><stop offset="100%" stopColor={TSO_SEAT[s].sideDark} />
            </linearGradient>
          </g>
        ))}
        <linearGradient id={`${gid}-board`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor={TSO_BOARD.top[0]} /><stop offset="100%" stopColor={TSO_BOARD.top[1]} />
        </linearGradient>
        <radialGradient id={`${gid}-sheen`} cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor={TSO_GOLD} stopOpacity={0.13} /><stop offset="100%" stopColor={TSO_GOLD} stopOpacity={0} />
        </radialGradient>
        <filter id={`${gid}-glow`} x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3.2" /></filter>
      </defs>
      {/* board: a dark slab with a gold edge, the lattice in gold */}
      <path d={hexPath(18)} fill={TSO_BOARD.base} />
      <path d={hexPath(9)} fill={TSO_BOARD.edge} stroke={TSO_GOLD} strokeOpacity={0.22} strokeWidth={1} />
      <path d={hexPath()} fill={`url(#${gid}-board)`} stroke={TSO_GOLD} strokeOpacity={0.6} strokeWidth={1.6} />
      <path d={hexPath()} fill={`url(#${gid}-sheen)`} />
      {LINES.map((line, i) => (
        <line key={i} x1={cellX(line[0])} y1={cellY(line[0])} x2={cellX(line[line.length - 1])} y2={cellY(line[line.length - 1])} stroke={TSO_BOARD.line} strokeOpacity={0.24} strokeWidth={1} />
      ))}
      {/* the centre (no opening stone there) */}
      <ellipse cx={cellX(CENTER)} cy={cellY(CENTER)} rx={RX * 0.55} ry={RY * 0.55} fill="none" stroke={TSO_GOLD} strokeOpacity={0.7} strokeWidth={1.6} />
      {Array.from({ length: N_CELLS }, (_, c) => (
        <g key={c} pointerEvents="none">
          {!stacks[c].length && <ellipse cx={cellX(c)} cy={cellY(c)} rx={RX * 0.15} ry={RY * 0.15} fill={TSO_GOLD} opacity={0.45} />}
          {stacks[c].length > 0 && <ellipse cx={cellX(c)} cy={cellY(c) + 3} rx={RX + 2} ry={RY + 2} fill="#000" opacity={0.5} />}
          {pset.has(c) && !stacks[c].length && <ellipse cx={cellX(c)} cy={cellY(c)} rx={RX * 0.42} ry={RY * 0.42} fill={TSO_GOLD} opacity={0.5} />}
          {fset.has(c) && !stacks[c].length && <path d={`M${cellX(c) - 5} ${cellY(c) - 3.6}L${cellX(c) + 5} ${cellY(c) + 3.6}M${cellX(c) + 5} ${cellY(c) - 3.6}L${cellX(c) - 5} ${cellY(c) + 3.6}`} stroke="#ff6b6b" strokeWidth={1.8} strokeLinecap="round" opacity={0.75} />}
        </g>
      ))}
      {last?.from !== undefined && <ellipse cx={cellX(last.from)} cy={cellY(last.from) - stacks[last.from].length * DZ} rx={RX * 0.72} ry={RY * 0.72} fill="none" stroke="#ffffff" strokeWidth={1.5} strokeDasharray="3 3" opacity={0.75} pointerEvents="none" />}
      {ORDER.map((c) => {
        const st = stacks[c];
        const x = cellX(c), base = cellY(c);
        const h = st.length;
        const topY = topOf(c);
        const won = wset.has(c);
        return (
          <g key={c} onClick={onCell ? () => onCell(c) : undefined} style={onCell ? { cursor: 'pointer' } : undefined} data-cell={c} data-h={h} data-top={h ? st[h - 1] : undefined} data-target={tset.has(c) ? 1 : undefined}>
            <path d={cellHit(c)} fill="transparent" />
            {h === 3 && !won && <ellipse cx={x} cy={topY} rx={RX + 4} ry={RY + 3.5} fill={TSO_GOLD} opacity={0.32} filter={`url(#${gid}-glow)`} />}
            {won && h > 0 && <ellipse cx={x} cy={topY} rx={RX + 8} ry={RY + 6.5} fill={TSO_GOLD} opacity={0.95} filter={`url(#${gid}-glow)`} className="animate-pulse" />}
            {st.map((seat, k) => {
              const isTop = k === h - 1;
              return <Disc key={k} x={x} y={base - (k + 1) * DZ - (isTop ? lift(c) : 0)} seat={seat} gid={gid} top={isTop} gold={isTop && (k === 2 || won)}
                ring={isTop && selected === c ? TSO_GOLD : isTop && last?.to === c ? '#ffffff' : undefined} />;
            })}
            {tset.has(c) && (ghost?.cell === c
              ? <Disc x={x} y={base - (h + 1) * DZ} seat={ghost.seat} gid={gid} ghost ring={TSO_GOLD} gold={h === 2} />
              : <ellipse cx={x} cy={base - h * DZ} rx={RX * 0.8} ry={RY * 0.8} fill={TSO_GOLD} fillOpacity={0.25} stroke={TSO_GOLD} strokeWidth={2} className="animate-pulse" />)}
            {!tset.has(c) && ghost?.cell === c && <Disc x={x} y={base - (h + 1) * DZ} seat={ghost.seat} gid={gid} ghost ring={TSO_GOLD} />}
            {heights && h >= 2 && (
              <g pointerEvents="none">
                <rect x={x + RX * 0.5} y={topY - RY - 10} width={20} height={13} rx={6.5} fill={h === 3 ? TSO_GOLD : '#14111f'} stroke={h === 3 ? '#7a4d00' : '#ffffff66'} strokeWidth={1} />
                <text x={x + RX * 0.5 + 10} y={topY - RY} textAnchor="middle" fontSize={9.5} fontWeight={900} fill={h === 3 ? '#1a1206' : '#ffffff'} fontFamily="ui-monospace, monospace">{h}F</text>
              </g>
            )}
          </g>
        );
      })}
      {/* links between neighbouring third-level stones of one colour, edge to edge over the faces */}
      {links.map(([a, b]) => {
        const won = wset.has(a) && wset.has(b);
        const ax = cellX(a), ay = topOf(a), bx = cellX(b), by = topOf(b);
        const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
        const k = Math.min(0.4, (RX * 0.55) / len); // start past the eyes
        const x1 = ax + dx * k, y1 = ay + dy * k, x2 = bx - dx * k, y2 = by - dy * k;
        return (
          <g key={`${a}-${b}`} pointerEvents="none" data-link={`${a}-${b}`}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={TSO_GOLD} strokeWidth={won ? 11 : 8} strokeLinecap="round" opacity={won ? 0.7 : 0.45} filter={`url(#${gid}-glow)`} />
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#1a1206" strokeWidth={won ? 5.6 : 5} strokeLinecap="round" opacity={0.8} />
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={won ? '#fff6d6' : TSO_GOLD} strokeWidth={won ? 3.6 : 3} strokeLinecap="round" />
          </g>
        );
      })}
    </svg>
  );
}
