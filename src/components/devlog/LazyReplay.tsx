"use client";

// Loads the 복기 player only when it comes near the screen, holding its space meanwhile so nothing moves.
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import type { Loc, Moment, ReplaySpec } from './ColumnReplay';

const ColumnReplay = lazy(() => import('./ColumnReplay'));

export default function LazyReplay(props: { spec: ReplaySpec; moments: Moment[]; locale?: Loc; legend?: string; title: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') return; // every browser we support has it
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setNear(true); io.disconnect(); } }, { rootMargin: '300px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const hold = <div className="not-prose flex aspect-[4/5] max-h-[640px] w-full items-center justify-center rounded-2xl border border-white/10 bg-white/[0.035] text-[13px] font-bold text-white/40">{props.title}</div>;
  return (
    <div ref={ref} data-replay="" className="min-h-[420px]">
      {near ? <Suspense fallback={hold}><ColumnReplay spec={props.spec} moments={props.moments} locale={props.locale} legend={props.legend} /></Suspense> : hold}
    </div>
  );
}
