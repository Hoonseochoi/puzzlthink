"use client";

import { type ReactNode, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReviewPoint } from '@/lib/replay/review/types';

const GREEN = '#46d38b';
type Find = (root: HTMLElement) => Element | null;
export type Marks = {
  /** Where the better move goes, and where it comes from. */
  to?: Find; from?: Find;
  /** A wall to build: the two squares it stands between. */
  wall?: [Find, Find];
};
type Box = { x: number; y: number; w: number; h: number };
type Drawn = { marks: Marks; to?: Box; from?: Box; wall?: { x1: number; y1: number; x2: number; y2: number } };

/** The move the advice prefers, drawn over a game's own board: its squares are found and measured, so the board needs no change. */
export default function BoardMarks({ hint, marksOf, children }: { hint: ReviewPoint | null; marksOf: (p: ReviewPoint) => Marks | null; children: ReactNode }) {
  const marks = useMemo(() => (hint ? marksOf(hint) : null), [hint, marksOf]);
  const ref = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState<Drawn | null>(null);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || !marks) return;
    const measure = () => {
      const o = root.getBoundingClientRect();
      const box = (find?: Find): Box | undefined => { const r = find?.(root)?.getBoundingClientRect(); return r && r.width ? { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height } : undefined; };
      const [a, b] = marks.wall ? marks.wall.map(box) : [];
      let wall: Drawn['wall'];
      if (a && b) {
        const mx = (a.x + a.w / 2 + b.x + b.w / 2) / 2, my = (a.y + a.h / 2 + b.y + b.h / 2) / 2, side = Math.abs(a.x - b.x) > Math.abs(a.y - b.y);
        wall = side ? { x1: mx, x2: mx, y1: my - a.h / 2, y2: my + a.h / 2 } : { x1: mx - a.w / 2, x2: mx + a.w / 2, y1: my, y2: my };
      }
      setDrawn({ marks, to: box(marks.to), from: box(marks.from), wall });
    };
    measure();
    // Again once a sliding piece or a turning board has come to rest, and whenever the board changes size.
    const later = window.setTimeout(measure, 450), size = new ResizeObserver(measure);
    size.observe(root);
    root.addEventListener('transitionend', measure);
    return () => { window.clearTimeout(later); size.disconnect(); root.removeEventListener('transitionend', measure); };
  }, [marks]);

  const d = marks && drawn?.marks === marks ? drawn : null;
  const mid = (b: Box) => [b.x + b.w / 2, b.y + b.h / 2];
  let line: { x1: number; y1: number; x2: number; y2: number } | null = null;
  if (d?.from && d.to && (d.from.x !== d.to.x || d.from.y !== d.to.y)) {
    const [x1, y1] = mid(d.from), [x2, y2] = mid(d.to), len = Math.hypot(x2 - x1, y2 - y1), stop = Math.min(d.to.w * 0.3, len / 2);
    line = { x1, y1, x2: x2 - ((x2 - x1) / len) * stop, y2: y2 - ((y2 - y1) / len) * stop };
  }
  return (
    <div ref={ref} className="relative">
      {children}
      {d && (
        <svg className="pointer-events-none absolute inset-0 z-40 h-full w-full overflow-visible" aria-hidden data-testid="better-move">
          <defs><marker id="better-head" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="3.4" markerHeight="3.4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill={GREEN} /></marker></defs>
          {line && <><line {...line} stroke="#04140c" strokeOpacity=".7" strokeWidth="9" strokeLinecap="round" /><line {...line} stroke={GREEN} strokeWidth="5" strokeLinecap="round" markerEnd="url(#better-head)" /></>}
          {d.to && <><circle cx={mid(d.to)[0]} cy={mid(d.to)[1]} r={Math.max(9, d.to.w * 0.44)} fill={GREEN} fillOpacity=".16" stroke="#04140c" strokeOpacity=".7" strokeWidth="6" /><circle cx={mid(d.to)[0]} cy={mid(d.to)[1]} r={Math.max(9, d.to.w * 0.44)} fill="none" stroke={GREEN} strokeWidth="3" strokeDasharray="7 5" /></>}
          {d.wall && <><line {...d.wall} stroke="#04140c" strokeWidth="13" strokeLinecap="round" /><line {...d.wall} stroke={GREEN} strokeWidth="8" strokeLinecap="round" /></>}
        </svg>
      )}
    </div>
  );
}
