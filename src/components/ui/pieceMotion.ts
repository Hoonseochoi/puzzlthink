import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';

/**
 * How pieces move on a board, shared by 벽바둑 and 십이장기: a moved piece slides over from the cell it left, a new one
 * drops in. Runs once per move on the piece's own element with the browser's animation API (transform and opacity
 * only), so nothing re-renders and the game never waits for it. Still under prefers-reduced-motion.
 * The board marks its cells with `data-cell` and the piece inside with `data-piece`.
 */
const still = () => typeof window.matchMedia !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const cellOf = (root: HTMLElement, cell: number) => root.querySelector<HTMLElement>(`[data-cell="${cell}"]`);
const pieceOf = (root: HTMLElement, cell: number) => cellOf(root, cell)?.querySelector<HTMLElement>('[data-piece]');

export function slidePiece(root: HTMLElement, from: number, to: number) {
  const el = pieceOf(root, to), a = cellOf(root, from)?.getBoundingClientRect(), b = cellOf(root, to)?.getBoundingClientRect();
  if (!el?.animate || !a || !b || still()) return;
  const dx = a.left - b.left, dy = a.top - b.top;
  el.animate(
    [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: `translate(${dx * 0.4}px, ${dy * 0.4}px) scale(1.1)`, offset: 0.5 }, { transform: 'none' }],
    { duration: 240, easing: 'cubic-bezier(.3,.7,.3,1)' },
  );
}

export function dropPiece(root: HTMLElement, to: number) {
  const el = pieceOf(root, to);
  if (!el?.animate || still()) return;
  el.animate([{ transform: 'translateY(-26%) scale(1.22)', opacity: 0 }, { transform: 'scale(.95)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.3,.7,.4,1)' });
}

/** A short ring of `color` on a cell: something was taken there. */
export function ringCell(root: HTMLElement, cell: number, color: string) {
  const el = cellOf(root, cell);
  if (!el?.animate || still()) return;
  el.animate([{ boxShadow: `0 0 0 0 ${color}` }, { boxShadow: `0 0 0 5px ${color}`, offset: 0.35 }, { boxShadow: '0 0 0 12px transparent' }], { duration: 460, easing: 'ease-out' });
}

/** Slides and drops for pieces that keep an id (벽바둑): what changed cell since the last render. Nothing moves when the board first shows. */
export function usePieceMotion(root: RefObject<HTMLElement | null>, pieces: { id: string; cell: number }[]) {
  const before = useRef<Map<string, number> | null>(null);
  const key = pieces.map((p) => `${p.id}@${p.cell}`).join(' ');
  useIsoLayoutEffect(() => {
    const now = new Map(pieces.map((p) => [p.id, p.cell]));
    const was = before.current;
    before.current = now;
    if (!was || !root.current) return;
    for (const [id, cell] of now) {
      const from = was.get(id);
      if (from === undefined) dropPiece(root.current, cell);
      else if (from !== cell) slidePiece(root.current, from, cell);
    }
  }, [key]);
}

export { useIsoLayoutEffect };
