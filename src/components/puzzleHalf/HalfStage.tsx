"use client";

// The canvas of 퍼즐하프 in React: it is told which shape to show and which cut was accepted; the drawing is scene.ts.
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import { gradeOf, split, unpackRings, type Cut, type Split } from '@/lib/half/geometry';
import { HalfScene, type Tool } from './scene';
import { crackOf } from './halfInside';
import { readArt, readSkin } from './shapeArt';
import { buzz, dropSound, gradeSound, missSound, readyCrack, sliceSound, tickSound, wakeHalfSound } from './halfSound';

export type StageCtl = { cut: () => void; nudge: (side: number, turn: number) => void; leave: () => Promise<void> };
export type StageShape = { /** a new key = a new shape, also the same one again */ key: string; rings: string; skin: string; art?: string | null; seed: number };

export default function HalfStage({ ref, shape, tool, live, tol, onCut, onMiss, onReveal, label }: {
  ref?: Ref<StageCtl>; shape: StageShape | null; tool: Tool; live: boolean; tol: number; label: string;
  onCut: (cut: Cut, s: Split) => void; onMiss: () => void; onReveal: () => void;
}) {
  const cv = useRef<HTMLCanvasElement>(null), scene = useRef<HalfScene | null>(null), now = useRef({ shape, tol, onCut, onMiss, onReveal, err: 0, tick: 0 });
  useEffect(() => { Object.assign(now.current, { shape, tol, onCut, onMiss, onReveal }); });
  useEffect(() => {
    const el = cv.current!, n = now.current;
    const s = new HalfScene(el, {
      onCut: (cut) => { const at = n.shape; if (!at) return; const r = split(unpackRings(at.rings), cut); n.err = r.err; n.tick = 0; sliceSound(crackOf(readSkin(at.skin).fill)); s.play(cut, r.err < n.tol); n.onCut(cut, r); },
      onMiss: () => { missSound(); n.onMiss(); },
      onHit: () => buzz(14),
      onTick: (l, _r, done) => { if (done) return; const k = Math.floor(l / 60); if (k !== n.tick) { n.tick = k; tickSound(l / 1000); } },
      onReveal: () => { const g = n.err < n.tol ? 'perfect' : gradeOf(Math.max(50, n.err)); gradeSound(g); if (g === 'perfect') buzz([20, 40, 20, 40, 60]); n.onReveal(); },
    });
    scene.current = s;
    const ro = new ResizeObserver(() => s.size()); ro.observe(el);
    const wake = () => wakeHalfSound(); el.addEventListener('pointerdown', wake);
    return () => { ro.disconnect(); el.removeEventListener('pointerdown', wake); s.destroy(); scene.current = null; };
  }, []);
  useEffect(() => { scene.current?.setTool(tool); }, [tool]);
  const key = shape?.key;
  useEffect(() => { const n = now.current.shape; if (!n) return; const skin = readSkin(n.skin); scene.current?.show(unpackRings(n.rings), skin, readArt(n.art), n.seed, false); dropSound(); readyCrack(crackOf(skin.fill)); }, [key]);
  useEffect(() => { scene.current?.setLive(live); }, [live, key]);
  useImperativeHandle(ref, () => ({ cut: () => { wakeHalfSound(); scene.current?.cutLine(); }, nudge: (a, b) => scene.current?.nudge(a, b), leave: () => scene.current?.leave() ?? Promise.resolve() }), []);
  return <canvas ref={cv} role="img" aria-label={label} data-half-stage className="absolute inset-0 h-full w-full touch-none select-none" />;
}
