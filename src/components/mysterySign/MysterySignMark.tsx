"use client";

import { useId } from 'react';
import { MSN_ACCENT, MSN_CYAN, MSN_GREEN, MSN_RED } from './copy';

export type MarkMood = 'idle' | 'zap' | 'right' | 'wrong' | 'off';

/**
 * The mystery sign: a neon question mark whose dot is a 네모바둑 stone (the rounded square with two slanted eyes, as in
 * WallGoCharacter), glowing cyan, under a magenta tube that flickers now and then. Drawn in SVG so it is sharp both
 * inline in the puzzle line (~1em) and large on the intro. `mood` re-colours it: a zap when a hint lands, green for a
 * right answer, red for a wrong one, `off` for a dark sign. Animation stops under prefers-reduced-motion (globals.css).
 */
export default function MysterySignMark({ mood = 'idle', className = '', title, still = false }: { mood?: MarkMood; className?: string; title?: string; still?: boolean }) {
  const id = useId().replace(/:/g, '');
  const tube = mood === 'right' ? MSN_GREEN : mood === 'wrong' ? MSN_RED : mood === 'off' ? '#4a3a48' : MSN_ACCENT;
  const face = mood === 'right' ? MSN_GREEN : mood === 'wrong' ? MSN_RED : mood === 'off' ? '#3a4a4e' : MSN_CYAN;
  const lit = mood !== 'off';
  const hook = 'M27 33 C27 15 41 6 51 6 C66 6 76 16 76 29 C76 42 66 47 59 51 C54 54 51 58 51 65 L51 69';
  return (
    <svg
      viewBox="0 0 100 124" className={`msn-mark ${still ? '' : `msn-mark--${mood}`} ${className}`} role={title ? 'img' : undefined}
      aria-label={title} aria-hidden={title ? undefined : true}
    >
      {title && <title>{title}</title>}
      <defs>
        <filter id={`g${id}`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="4.2" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <linearGradient id={`s${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a1838" />
          <stop offset="1" stopColor="#120b1a" />
        </linearGradient>
      </defs>
      {/* the tube: a dark glass core with the lit gas on top */}
      <g className="msn-mark__tube">
        <path d={hook} fill="none" stroke="#1c1020" strokeWidth="13" strokeLinecap="round" />
        <path d={hook} fill="none" stroke={tube} strokeWidth="7.5" strokeLinecap="round" filter={lit ? `url(#g${id})` : undefined} opacity={lit ? 1 : 0.6} />
        {lit && <path d={hook} fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="2.2" strokeLinecap="round" />}
      </g>
      {/* the dot: a 네모 stone with its two eyes */}
      <g className="msn-mark__stone">
        <rect x="29" y="80" width="44" height="40" rx="11" fill={`url(#s${id})`} stroke={face} strokeWidth="4" filter={lit ? `url(#g${id})` : undefined} />
        <rect x="29" y="80" width="44" height="40" rx="11" fill="none" stroke="#fff" strokeOpacity={lit ? 0.5 : 0.1} strokeWidth="1.2" />
        <g className="msn-mark__eyes" fill={lit ? '#ffffff' : '#7a7a86'}>
          <rect x="42" y="90" width="6.5" height="13" rx="3.25" transform="rotate(-18 45.25 96.5)" />
          <rect x="56" y="88" width="6" height="12.5" rx="3" transform="rotate(-18 59 94.25)" />
        </g>
      </g>
    </svg>
  );
}
