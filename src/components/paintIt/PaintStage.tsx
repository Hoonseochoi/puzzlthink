"use client";

// Paint it: the board as a React component. All the work is in stage.ts; this only mounts it and hands over the newest
// callbacks.
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import type { Board, Dir } from '@/lib/paint/engine';
import { Stage, type Push, type StageCb, type StageStats } from './stage';

export type PaintCtl = { push: (d: Dir) => void; undo: () => void; restart: () => void; pushes: () => Push[] };
type Props = Omit<StageCb, 'keys'> & { ref?: Ref<PaintCtl>; board: Board; label: string; keys?: boolean };

export default function PaintStage({ ref, board, label, live, clock, keys = true, hint, onChange, onSolved, onDone }: Props) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const cb = useRef<StageCb>({ live, keys, clock, hint, onChange, onSolved, onDone });
  const eng = useRef<Stage | null>(null);
  useEffect(() => { cb.current = { live, keys, clock, hint, onChange, onSolved, onDone }; });
  useEffect(() => {
    const s = new Stage(box.current!, canvas.current!, board, cb);
    eng.current = s;
    // frame and input-delay numbers for local measuring (dev build only)
    if (process.env.NODE_ENV !== 'production') (window as unknown as { __paintStats?: () => StageStats }).__paintStats = () => s.statsNow();
    return () => { s.stop(); eng.current = null; };
  }, [board]);
  useImperativeHandle(ref, () => ({
    push: (d) => eng.current?.input(d),
    undo: () => eng.current?.undo(),
    restart: () => eng.current?.restart(),
    pushes: () => eng.current?.pushList() ?? [],
  }), []);
  return (
    // as wide as the column, unless the whole board would then not fit a low window
    <div ref={box} className="relative mx-auto w-full touch-none select-none" role="application" aria-label={label} data-paint-stage
      style={{ maxWidth: `max(250px, calc((100svh - 236px) * ${((board.w + 0.6) / (board.h + 0.94)).toFixed(3)}))`, WebkitTouchCallout: 'none' }}>
      <canvas ref={canvas} className="block w-full" />
    </div>
  );
}
