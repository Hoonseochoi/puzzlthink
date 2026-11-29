"use client";

import { countPromo } from '@/lib/promoEvents';

/** The trailer player: counts a start, passing half way and reaching the end (once each per page load). */
export default function TrailerVideo({ src, poster, label, source }: { src: string; poster: string; label: string; source: string }) {
  return (
    <video
      className="block aspect-[9/16] w-full bg-black object-cover"
      src={src} poster={poster}
      controls playsInline muted preload="metadata"
      aria-label={label}
      onPlay={() => countPromo('trailer_play', source)}
      onTimeUpdate={(e) => { const v = e.currentTarget; if (v.duration && v.currentTime / v.duration >= 0.5) countPromo('trailer_half', source); }}
      onEnded={() => countPromo('trailer_end', source)}
    />
  );
}
