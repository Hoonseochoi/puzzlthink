"use client";

import { useId, type CSSProperties, type ReactNode } from 'react';

/**
 * The shared look of the redrawn home-card pictures (home cards, the open-match wall and /game-list):
 * - frame: the dark ink edge every tile has (3px, 4px from sm), rounded, a soft drop shadow;
 * - size: a square that fills the 300px layout box on phones and 62% of it from sm, like the older tiles,
 *   so FitTile scales every tile to the same footprint and the home grid does not move;
 * - drawing: one 100×100 SVG, board lines ~0.5, walls/paths ~2.4 with round caps, pieces with a white rim,
 *   a highlight on the top left and a soft shadow under them;
 * - motion: none at rest; the art leans in a little when its card is hovered (cards carry `group`).
 */
const FRAME = 'relative aspect-square w-full overflow-hidden rounded-xl border-[3px] border-[#17201e] shadow-xl sm:w-[62%] sm:rounded-2xl sm:border-4 sm:shadow-2xl';
const LEAN = 'transition-transform duration-500 ease-out group-hover:scale-[1.04]';

export const INK = '#17201e';

/** url()-safe ids for a picture's gradients: the same tile can be on the page twice (home card and open-match wall). */
export function useTileIds() {
  const base = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (name: string) => `tl${base}${name}`;
}

/** A tile drawn as one 100×100 SVG. */
export function SvgTile({ background, children, style }: { background: string; children: ReactNode; style?: CSSProperties }) {
  return (
    <div aria-hidden className={FRAME} style={{ background, ...style }}>
      <svg viewBox="0 0 100 100" className={`block h-full w-full ${LEAN}`}>{children}</svg>
    </div>
  );
}

/**
 * A tile made of HTML game parts laid out in a fixed 300×300 box (shrunk to the 62% frame from sm),
 * so parts sized in px look the same on every screen.
 */
export function HtmlTile({ background, children }: { background: string; children: ReactNode }) {
  return (
    <div aria-hidden className={FRAME} style={{ background }}>
      <div className="absolute left-1/2 top-1/2 h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 sm:scale-[0.62]">
        <div className={`h-full w-full ${LEAN}`}>{children}</div>
      </div>
    </div>
  );
}

/** A soft contact shadow under a piece centred on (x, y) with radius r. */
export function PieceShadow({ x, y, r }: { x: number; y: number; r: number }) {
  return <ellipse cx={x} cy={y + r * 0.82} rx={r * 0.92} ry={r * 0.34} fill="#000" opacity={0.22} />;
}

/** The site's piece character: a round or square body with a white rim, a top-left shine and two white eyes. */
export function FacePiece({ x, y, r, color, shape = 'circle', look = 0 }: { x: number; y: number; r: number; color: string; shape?: 'circle' | 'square'; look?: number }) {
  const body = shape === 'circle'
    ? <circle cx={x} cy={y} r={r} fill={color} stroke="#fff" strokeWidth={r * 0.18} />
    : <rect x={x - r} y={y - r} width={r * 2} height={r * 2} rx={r * 0.42} fill={color} stroke="#fff" strokeWidth={r * 0.18} />;
  return (
    <g>
      <PieceShadow x={x} y={y} r={r} />
      {body}
      <ellipse cx={x - r * 0.36} cy={y - r * 0.44} rx={r * 0.38} ry={r * 0.22} fill="#fff" opacity={0.32} transform={`rotate(-28 ${x - r * 0.36} ${y - r * 0.44})`} />
      <ellipse cx={x - r * 0.3 + look} cy={y + r * 0.05} rx={r * 0.15} ry={r * 0.24} fill="#fff" />
      <ellipse cx={x + r * 0.3 + look} cy={y + r * 0.05} rx={r * 0.15} ry={r * 0.24} fill="#fff" />
    </g>
  );
}
