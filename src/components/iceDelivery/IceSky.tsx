"use client";

// The page behind 산타의 빙판 배달: a snowy winter night for the normal look, the Milky Way for 우주산타. Plain CSS layers
// (tiled star and snow gradients drifting at different speeds, so the near ones move faster: parallax), fixed behind
// everything; both looks are mounted and cross-fade. Still under prefers-reduced-motion (globals.css).
import type { Look } from './theme';

export function IceSky({ look }: { look: Look }) {
  const space = look === 'space';
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className={`absolute inset-0 transition-opacity duration-700 ${space ? 'opacity-0' : 'opacity-100'}`}>
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#0a1636_0%,#13285a_46%,#22407a_78%,#3b5c94_100%)]" />
        <div className="absolute -top-24 left-1/2 h-72 w-[140%] -translate-x-1/2 rounded-[50%] bg-[radial-gradient(closest-side,rgba(150,200,255,.18),transparent)]" />
        <div className="ice-sky-stars-far absolute inset-0 opacity-60" />
        <div className="ice-snow-far absolute inset-0" />
        <div className="ice-snow-near absolute inset-0" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-[radial-gradient(120%_100%_at_30%_100%,rgba(230,242,255,.16),transparent_70%)]" />
      </div>
      <div className={`absolute inset-0 transition-opacity duration-700 ${space ? 'opacity-100' : 'opacity-0'}`}>
        <div className="absolute inset-0 bg-[linear-gradient(180deg,#03040f_0%,#070b24_40%,#0d0f33_70%,#14092b_100%)]" />
        {/* the Milky Way: a soft diagonal band of dust and glow */}
        <div className="ice-milky absolute -inset-[20%]" />
        <div className="ice-stars-1 absolute inset-0" />
        <div className="ice-stars-2 absolute inset-0" />
        <div className="ice-stars-3 absolute inset-0" />
        <div className="absolute right-[8%] top-[14%] h-16 w-16 rounded-full bg-[radial-gradient(circle_at_35%_30%,#ffe7b8,#d98a4a_55%,#5a2412)] opacity-70 shadow-[0_0_40px_rgba(255,190,120,.35)]" />
      </div>
    </div>
  );
}
