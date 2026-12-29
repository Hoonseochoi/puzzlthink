"use client";

import { type CSSProperties, type PointerEvent, type RefObject, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { Hammer } from 'lucide-react';
import { BOARD_SIZE, type Direction, type MoveOption, type Piece, type PlayerId, type Variant, DIRECTIONS, getWallOptions } from '@/lib/wallgo';
import { usePieceMotion } from '../ui/pieceMotion';
import LookPiece, { SEATS } from './LookPiece';
import { type Turn, regionsOf, wallAt } from './turns';
import type { LookId } from './types';

const N = BOARD_SIZE, CELL = 100 / N;
const pct = (n: number) => `${n * CELL}%`;
const cellName = (row: number, col: number) => `${String.fromCharCode(65 + col)}${row + 1}`;

type Play = {
  names: string[]; me: PlayerId | null; canPlace: boolean; movable: string[]; selected: string | null; moves: MoveOption[]; wallPiece: string | null;
  breakOptions: { direction: Direction; key: string }[]; pendingBreak: string | null;
  onCell: (row: number, col: number) => void; onWall: (direction: Direction) => void; onBreak: (key: string) => void;
};

/**
 * The board of every look. The layers are the same (floor, closed land, walls, pieces, what can be tapped) and look.css
 * dresses them per [data-look]; `play` is left out where the board is only shown (start screen, result, replay).
 */
export default function LookBoard({ look, variant, pieces, walls, owners, turns, turn = null, play, frameRef, numbers = true, className = '' }: {
  look: LookId; variant: Variant; pieces: Piece[]; walls: Set<string>; owners: Record<string, PlayerId | null>;
  turns: Turn[]; /** whose turn it is: the frame wears that colour */ turn?: PlayerId | null;
  play?: Play; frameRef?: RefObject<HTMLDivElement | null>; numbers?: boolean; className?: string;
}) {
  const t = useTranslations('WallGo');
  const grid = useRef<HTMLDivElement>(null);
  usePieceMotion(grid, pieces.map((p) => ({ id: p.id, cell: p.row * N + p.col })));
  const seats = SEATS[look][variant];
  const last = turns.at(-1);
  // Which step of its wave each square came up on, from the turn that closed it.
  const steps = useMemo(() => { const m = new Map<string, number>(); for (const x of turns) for (const g of x.gained) m.set(g.cell, g.step); return m; }, [turns]);
  const regions = useMemo(() => regionsOf(owners, walls, pieces, (c) => steps.get(c) ?? 0), [owners, walls, pieces, steps]);
  const standing = [...walls].map((key) => ({ key, ...wallAt(key) })).sort((a, b) => a.row - b.row || (a.dir === 'h' ? -1 : 1));
  const onBoard = new Map(pieces.map((p) => [p.row * N + p.col, p]));
  const moving = play?.wallPiece ? pieces.find((p) => p.id === play.wallPiece) : undefined;
  const fell = last?.broken ? wallAt(last.broken) : null;

  return (
    <div ref={frameRef} data-look={look} data-v={variant} data-turn={turn ?? undefined} className={`wgl-board ${className}`}
      style={{ '--p0': seats[0], '--p1': seats[1], '--p2': seats[2], '--turn': turn === null ? undefined : seats[turn] } as CSSProperties}>
      <div className="wgl-field">
        <div aria-hidden className="wgl-floor" />
        <div aria-hidden className="wgl-layer">
          {Array.from({ length: N * N }, (_, i) => {
            const row = Math.floor(i / N), col = i % N, owner = owners[`${row},${col}`];
            if (owner === null || owner === undefined) return null;
            // How far the square is from its owner's nearest piece: 불 켜진 방 dims with it.
            const far = Math.min(...pieces.filter((p) => p.player === owner).map((p) => Math.abs(p.row - row) + Math.abs(p.col - col)));
            return <i key={`${i}:${owner}`} className="wgl-land" data-p={owner} style={{ left: pct(col), top: pct(row), '--n': steps.get(`${row},${col}`) ?? 0, '--far': Math.min(far, 6) } as CSSProperties} />;
          })}
          {numbers && regions.map((r) => r.label && r.size > 1 && (
            <span key={`${r.label.row},${r.label.col}:${r.size}`} className="wgl-count" data-p={r.owner} style={{ left: pct(r.label.col), top: pct(r.label.row), '--n': r.step } as CSSProperties}>{r.size}</span>
          ))}
        </div>
        <div aria-hidden className="wgl-layer">
          {last && (last.from.row !== last.to.row || last.from.col !== last.to.col) && <span className="wgl-from" data-p={last.player} style={{ left: pct(last.from.col), top: pct(last.from.row) }} />}
          {standing.map((w) => (
            <span key={w.key} className="wgl-wall" data-dir={w.dir} data-new={w.key === last?.wall ? '' : undefined} data-p={w.key === last?.wall ? last.player : undefined}
              style={{ left: pct(w.col), top: pct(w.row) }}><b /></span>
          ))}
          {fell && <span key={`${last!.end}${last!.broken}`} className="wgl-rubble" data-dir={fell.dir} style={{ left: pct(fell.col), top: pct(fell.row) }}>{[0, 1, 2, 3, 4].map((k) => <i key={k} style={{ '--k': k } as CSSProperties} />)}</span>}
        </div>
        <div ref={grid} className="wgl-cells">
          {Array.from({ length: N * N }, (_, i) => {
            const row = Math.floor(i / N), col = i % N, piece = onBoard.get(i);
            const move = play?.moves.find((m) => m.to.row === row && m.to.col === col);
            const place = !!play?.canPlace && !piece, selected = !!piece && piece.id === play?.selected;
            const can = !!piece && !!play?.movable.includes(piece.id) && !play.selected;
            const live = place || !!move || (!!piece && !!play && piece.player === play.me);
            const name = piece && play ? `${play.names[piece.player]}${piece.kind ? ` · ${t(piece.kind === 'square' ? 'v2Square' : 'v2Circle')}` : ''}` : undefined;
            const tap = () => play?.onCell(row, col);
            return (
              <div key={i} data-cell={i} data-own={owners[`${row},${col}`] ?? undefined} className="wgl-cell" style={{ '--n': steps.get(`${row},${col}`) ?? 0 } as CSSProperties}
                {...(play ? { role: 'button', tabIndex: live ? 0 : -1, 'aria-label': cellName(row, col), onClick: tap, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } } } : {})}>
                {place && <span aria-hidden className="wgl-spot" />}
                {move && <span aria-hidden className="wgl-dest" data-stay={move.distance === 0 ? '' : undefined} data-break={move.brokenWall ? '' : undefined}>{move.brokenWall && <Hammer />}</span>}
                {piece && <LookPiece look={look} variant={variant} player={piece.player} kind={piece.kind} label={name}
                  data-can={can ? '' : undefined} data-on={selected || piece.id === play?.wallPiece ? '' : undefined} data-last={!play?.selected && last?.pieceId === piece.id ? '' : undefined} />}
                {piece && selected && play?.breakOptions.map((o) => (
                  <button key={o.key} type="button" aria-label={`${t(o.direction)} ${t('breakWallLabel')}`} aria-pressed={play.pendingBreak === o.key} data-to={o.direction} className="wgl-hammer"
                    onClick={(e) => { e.stopPropagation(); play.onBreak(o.key); }}><span><Hammer /></span></button>
                ))}
              </div>
            );
          })}
        </div>
        {moving && play && <WallPress key={`${moving.id}${moving.row}${moving.col}`} piece={moving} player={moving.player} options={getWallOptions(pieces, walls, moving.id).map((o) => o.direction)}
          label={(d) => `${t(d)} · ${t('placeWall')}`} onWall={play.onWall} onPiece={play.onCell} />}
      </div>
    </div>
  );
}

const REACH = 1.2; // squares from the piece's middle that take a press
const HOLD = 0.3; // nearer than this is the piece itself (takes the move back)
const LET_GO = 2.4; // dragged further than this: no wall

/**
 * Choosing the wall. Its places stand around the piece as outlines; pressing anywhere on that side shows the wall there,
 * sliding round the piece changes the side, and letting go sets it down. A plain tap does all of that at once.
 */
function WallPress({ piece, player, options, label, onWall, onPiece }: {
  piece: Piece; player: PlayerId; options: Direction[]; label: (d: Direction) => string; onWall: (d: Direction) => void; onPiece: (row: number, col: number) => void;
}) {
  const [aim, setAim] = useState<Direction | null>(null);
  const [down, setDown] = useState(false);
  const cx = piece.col + 0.5, cy = piece.row + 0.5;
  const x0 = Math.max(0, cx - REACH), x1 = Math.min(N, cx + REACH), y0 = Math.max(0, cy - REACH), y1 = Math.min(N, cy + REACH);
  const read = (e: PointerEvent<HTMLElement>): Direction | 'piece' | null => {
    const r = e.currentTarget.getBoundingClientRect(), size = r.width / (x1 - x0);
    const x = (e.clientX - r.left) / size + x0 - cx, y = (e.clientY - r.top) / size + y0 - cy, far = Math.hypot(x, y);
    if (far < HOLD) return 'piece';
    if (far > LET_GO) return null;
    const d: Direction = Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up';
    return options.includes(d) ? d : null;
  };
  const point = (e: PointerEvent<HTMLElement>) => { const d = read(e); setAim(d === 'piece' ? null : d); };
  return <>
    <div aria-hidden className="wgl-layer">
      {options.map((d) => {
        const v = d === 'left' || d === 'right';
        return <span key={d} className="wgl-ghost" data-dir={v ? 'v' : 'h'} data-p={player} data-aim={aim === d ? '' : undefined}
          style={{ left: pct(piece.col + (d === 'right' ? 1 : 0)), top: pct(piece.row + (d === 'down' ? 1 : 0)), '--ax': DIRECTIONS[d].col, '--ay': DIRECTIONS[d].row } as CSSProperties}><b /></span>;
      })}
    </div>
    <div className="wgl-press" style={{ left: pct(x0), top: pct(y0), width: pct(x1 - x0), height: pct(y1 - y0) }}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); setDown(true); point(e); }}
      onPointerMove={(e) => { if (down || e.pointerType === 'mouse') point(e); }}
      onPointerUp={(e) => { const d = read(e), was = down; setDown(false); setAim(null); if (!was) return; if (d === 'piece') onPiece(piece.row, piece.col); else if (d) onWall(d); }}
      onPointerCancel={() => { setDown(false); setAim(null); }} onPointerLeave={() => { if (!down) setAim(null); }}>
      {options.map((d) => <button key={d} type="button" className="sr-only" aria-label={label(d)} onFocus={() => setAim(d)} onBlur={() => setAim(null)}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onWall(d); } }} />)}
    </div>
  </>;
}
