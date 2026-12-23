"use client";

// A 맵 뺏기 list whose rows slide up to their new place when a map above them left it (challenged, or taken with a
// shorter record), and whose new last row fades in. Where each row last stood is kept by `name` outside the component:
// the list is not on screen during a run, so the slide shows on coming back. Nothing moves under reduced motion.
import { useLayoutEffect, useRef } from 'react';

const lastTops = new Map<string, Map<string, number>>();

/** Each child is an <li data-map={id}>. `order`: the ids in order (the rows are measured when it changes). */
export default function SlideList({ name, order, className, children }: { name: string; order: string; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    const ul = ref.current;
    if (!ul) return;
    const before = lastTops.get(name);
    const tops = new Map<string, number>();
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    for (const li of Array.from(ul.children) as HTMLElement[]) {
      const id = li.dataset.map;
      if (!id) continue;
      const top = li.offsetTop - ul.offsetTop;
      tops.set(id, top);
      if (still || !before?.size || !li.animate) continue;
      const from = before.get(id);
      if (from === undefined) li.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'ease-out' });
      else if (Math.abs(from - top) > 1) li.animate([{ transform: `translateY(${Math.max(-160, Math.min(160, from - top))}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
    lastTops.set(name, tops);
  }, [name, order]);
  return <ul ref={ref} className={className}>{children}</ul>;
}
