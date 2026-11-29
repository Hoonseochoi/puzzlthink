"use client";
// A muted gameplay loop that downloads nothing until it is near the screen, and pauses when it leaves.
// Reduced-motion visitors get the poster only.
import { useEffect, useRef } from 'react';

export default function PreviewLoop({ src, poster, label }: { src: string; poster: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) { v.pause(); return; }
      if (!v.src) v.src = `${src}.${v.canPlayType('video/webm; codecs="vp8"') ? 'webm' : 'mp4'}`;
      v.play().catch(() => {});
    }, { rootMargin: '200px' });
    io.observe(v);
    return () => io.disconnect();
  }, [src]);
  return (
    <div className="overflow-hidden rounded-[26px] bg-[#16110c] p-[5px] ring-1 ring-[#e8c77a]/40 shadow-[0_18px_40px_rgba(0,0,0,.45)]">
      <video ref={ref} poster={poster} muted loop playsInline preload="none" aria-label={label} width={432} height={935} className="block h-auto w-full rounded-[21px] bg-black" />
    </div>
  );
}
