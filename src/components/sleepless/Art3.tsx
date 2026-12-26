"use client";

// EP.3's pictures, with a hole where one is not drawn yet. The episode is built while the art is still being made, so
// every picture has to be allowed to be missing: a broken image would break the screen it sits in, while a quiet
// panel of the same shape keeps the room readable and tells a draft player what is coming.
import { useState } from 'react';

/** A picture under public/, or a data URL the server sent. While it is not there, `fallback` is drawn in its place. */
export function Art3({ src, className, fallback, draggable, style, onSize }: {
  src: string; className?: string; fallback?: React.ReactNode; draggable?: boolean;
  /** Where to put it and how big, for a close-up: the picture is blown up and slid behind a smaller frame. */
  style?: React.CSSProperties;
  /** The picture's own shape once it is in, for anything that has to reason about what a percentage is worth. */
  onSize?: (w: number, h: number) => void;
}) {
  const [gone, setGone] = useState(false);
  if (gone) return <>{fallback ?? <ArtGap className={className} />}</>;
  // eslint-disable-next-line @next/next/no-img-element -- a fixed webp under public/ (or a data URL), no text in it
  return <img src={src} alt="" className={className} style={style} draggable={draggable} onError={() => setGone(true)}
    onLoad={onSize ? (e) => onSize(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight) : undefined} />;
}

/** The hole itself: the box the picture would fill, in the room's own colours. */
export function ArtGap({ className, label = '그림 준비 중' }: { className?: string; label?: string }) {
  return <div className={`grid place-items-center bg-[#12161f] ${className ?? 'aspect-[4/3] w-full'}`}
    style={{ backgroundImage: 'repeating-linear-gradient(135deg, rgba(255,255,255,.028) 0 10px, transparent 10px 20px)' }}>
    <span className="text-[11px] font-black tracking-wide text-white/30">{label}</span>
  </div>;
}
