"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

/**
 * The stage a title screen's key art plays on: a box of fixed height (nothing moves when it fills), and a loop that
 * restarts the art's one-shot animations every `loop` seconds while the stage is on screen and the tab is visible.
 * Off screen the animations pause; with reduced motion they show their last frame and never restart
 * (globals.css: .ka-stage). The art itself is server HTML: restarting only remounts it.
 */
export default function KeyArtStage({ loop, className = '', style, children }: {
  loop?: number; className?: string; style?: CSSProperties; children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [round, setRound] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setPaused(!e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!loop || paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => { if (!document.hidden) setRound((r) => r + 1); }, loop * 1000);
    return () => window.clearInterval(timer);
  }, [loop, paused]);

  return (
    <div ref={ref} className={`ka-stage relative ${className}`} style={style} data-paused={paused ? '' : undefined}>
      <div key={round} className="ka-round h-full w-full">{children}</div>
    </div>
  );
}
