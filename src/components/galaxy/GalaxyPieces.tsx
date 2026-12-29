// Galaxy (January) pieces drawn inside a board's SVG (looks only). Sizes follow the stone they sit on (r = its radius).
// Plain module: no state, safe in server pages. Animations are the .slx-* and .gx-* classes in globals.css.
import type { CSSProperties } from 'react';
import { GALAXY, GEMS } from '@/lib/galaxyTheme';

/** A four-point glint centred on (0, 0). */
export const glintPath = (r: number, waist = 0.2) => {
  const w = r * waist;
  return `M0 ${-r}Q${w * 0.35} ${-w * 0.35} ${r} 0Q${w * 0.35} ${w * 0.35} 0 ${r}Q${-w * 0.35} ${w * 0.35} ${-r} 0Q${-w * 0.35} ${-w * 0.35} 0 ${-r}Z`;
};

/** The soft light round an eclipsed (black) stone or a star. Needs <GalaxyDefs>. */
export function GalaxyDefs({ prefix }: { prefix: string }) {
  return (
    <defs>
      <radialGradient id={`${prefix}-corona`}><stop offset="0.6" stopColor="#ffe6ff" stopOpacity={0.6} /><stop offset="0.74" stopColor="#d58cff" stopOpacity={0.28} /><stop offset="1" stopColor="#7a3df0" stopOpacity={0} /></radialGradient>
      <radialGradient id={`${prefix}-moon`}><stop offset="0.6" stopColor="#ffffff" stopOpacity={0.2} /><stop offset="1" stopColor="#bcd4ff" stopOpacity={0} /></radialGradient>
      <radialGradient id={`${prefix}-sun`}><stop offset="0" stopColor="#ffe9a0" stopOpacity={0.9} /><stop offset="0.5" stopColor="#ffb52e" stopOpacity={0.45} /><stop offset="1" stopColor="#ff7ad9" stopOpacity={0} /></radialGradient>
    </defs>
  );
}

/** The ring of light of an eclipse: drawn under a black stone, so black stays black on a dark board. */
export const Corona = ({ prefix, cx, cy, r, kind }: { prefix: string; cx: number; cy: number; r: number; kind: 'black' | 'white' }) => (
  <circle cx={cx} cy={cy} r={r * 1.45} fill={`url(#${prefix}-${kind === 'black' ? 'corona' : 'moon'})`} pointerEvents="none" />
);

/** Grey seas of the moon on a white stone, clear of its eyes. */
export const Craters = ({ cx, cy, r }: { cx: number; cy: number; r: number }) => (
  <g transform={`translate(${cx} ${cy}) scale(${r})`} fill="#9da4c4" opacity={0.26} pointerEvents="none">
    <circle cx={0.42} cy={0.5} r={0.17} /><circle cx={-0.36} cy={0.56} r={0.11} /><circle cx={0.02} cy={0.7} r={0.08} /><circle cx={0.68} cy={-0.32} r={0.09} />
  </g>
);

/** A planet's ring: `back` goes under the stone, `front` over its lower half (below the eyes). `slim` = the one worn while a board is being solved. */
export function PlanetRing({ cx, cy, r, color, part, slim = false }: { cx: number; cy: number; r: number; color: string; part: 'back' | 'front'; slim?: boolean }) {
  const w = slim ? 1.22 : 1.42, d = `M${-w} .1A${w} .42 0 0 ${part === 'back' ? 1 : 0} ${w} .1`; // slim: clear of the ✕ on the cell's edge
  return (
    <g transform={`translate(${cx} ${cy + r * 0.12}) rotate(-14) scale(${r})`} fill="none" pointerEvents="none">
      <path d={d} stroke="#1b0a40" strokeWidth={slim ? 0.19 : 0.27} strokeLinecap="round" opacity={0.7} />
      <path d={d} stroke={color} strokeWidth={slim ? 0.1 : 0.17} strokeLinecap="round" />
      {!slim && <path d={d} stroke="#ffffff" strokeWidth={0.045} strokeLinecap="round" opacity={0.75} />}
    </g>
  );
}

/** A little rocket at a start stone, off its shoulder. */
export const Rocket = ({ cx, cy, r }: { cx: number; cy: number; r: number }) => (
  <g transform={`translate(${cx + r * 0.86} ${cy - r * 0.86}) rotate(45) scale(${r * 0.52})`} strokeLinejoin="round" pointerEvents="none">
    <path d="M-.3 .55L0 1.35L.3 .55Z" fill={GALAXY.gold} stroke="#b8470a" strokeWidth={0.09} />
    <path d="M-.42 .1L-.82 .72L-.36 .6ZM.42 .1L.82 .72L.36 .6Z" fill="#ff4fae" stroke="#5b0f46" strokeWidth={0.09} />
    <path d="M0 -1.1C.52 -.7 .52 .1 .38 .62H-.38C-.52 .1 -.52 -.7 0 -1.1Z" fill="#ffffff" stroke="#3a1a6b" strokeWidth={0.1} />
    <circle cy={-0.28} r={0.2} fill="#58dcff" stroke="#3a1a6b" strokeWidth={0.09} />
  </g>
);

/** The rays behind a placed star (스타배틀). */
export const StarRays = ({ prefix, cx, cy, r }: { prefix: string; cx: number; cy: number; r: number }) => (
  <g transform={`translate(${cx} ${cy})`} pointerEvents="none">
    <circle r={r * 1.5} fill={`url(#${prefix}-sun)`} />
    <path d={glintPath(r * 1.46, 1.5)} fill={GALAXY.gold} />
    <path d={glintPath(r * 1.16, 1.9)} fill="#fff0b8" transform="rotate(45)" />
  </g>
);

/**
 * A small star on a drawn line: each line of the board is a piece of a constellation. While solving, a line only throws
 * a spark as it is drawn (with motion) and is then a plain line: a star left on it is one more thing to read past, and
 * its colours look like they mean something. Solved boards light up (`lit`), one star after another when motion is
 * allowed. `color` for lines that have a colour of their own.
 */
export function StarBead({ x, y, k = 0, color = GEMS[k % GEMS.length], lit, motion, delay = 0, r = 0.12 }: { x: number; y: number; k?: number; color?: string; lit: boolean; motion: boolean; delay?: number; r?: number }) {
  if (!lit) return motion ? <g transform={`translate(${x} ${y})`} pointerEvents="none"><path className="gx-spark" d={glintPath(r * 1.7, 0.7)} fill="#ffffff" /></g> : null;
  const style = motion ? ({ '--slx-d': `${delay}ms` } as CSSProperties) : undefined;
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <circle r={r * 2.3} fill={color} fillOpacity={0.34} className={motion ? 'slx-glow' : undefined} style={style} />
      <path d={glintPath(r * 1.5, 0.9)} fill="#ffffff" stroke={color} strokeWidth={r * 0.17} strokeLinejoin="round" className={motion ? 'slx-bulb' : undefined} style={style} />
    </g>
  );
}

/** Sparks of the clear: fixed directions, so nothing random runs while rendering. */
const SPARKS = Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2 + (i % 3) * 0.19, dist = 1.5 + ((i * 29) % 11) / 6;
  return { dx: Math.cos(a) * dist, dy: Math.sin(a) * dist * 0.85 + 0.4, r: 0.1 + (i % 4) * 0.035, c: GEMS[i % GEMS.length], delay: (i % 6) * 40 };
});

/** The clear: a smiling ringed planet comes down on the loop's top and (with motion) scatters stardust. */
export function PlanetTopper({ x, y, r = 0.36, motion }: { x: number; y: number; r?: number; motion: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="none">
      <defs>
        <radialGradient id="gx-top" cx="35%" cy="30%" r="80%"><stop offset="0" stopColor="#fff6cf" /><stop offset="0.5" stopColor="#ffc23d" /><stop offset="1" stopColor="#c2560a" /></radialGradient>
        <radialGradient id="gx-top-glow"><stop offset="0" stopColor="#ff9bee" stopOpacity={0.8} /><stop offset="1" stopColor="#b46bff" stopOpacity={0} /></radialGradient>
      </defs>
      {motion && SPARKS.map((s, i) => (
        <path key={i} d={glintPath(s.r, 0.7)} fill={s.c} className="slx-burst" style={{ '--slx-x': `${s.dx}px`, '--slx-y': `${s.dy}px`, animationDelay: `${1200 + s.delay}ms` } as CSSProperties} />
      ))}
      <g className={motion ? 'slx-star' : undefined}>
        <circle r={r * 1.9} fill="url(#gx-top-glow)" />
        <PlanetRing cx={0} cy={0} r={r} color="#ff9bee" part="back" />
        <circle r={r} fill="url(#gx-top)" stroke="#8a3a06" strokeWidth={r * 0.06} />
        <g fill="none" stroke="#3a1600" strokeWidth={r * 0.13} strokeLinecap="round">
          <path d={`M${-r * 0.48} ${-r * 0.1}Q${-r * 0.3} ${-r * 0.4} ${-r * 0.12} ${-r * 0.1}M${r * 0.12} ${-r * 0.1}Q${r * 0.3} ${-r * 0.4} ${r * 0.48} ${-r * 0.1}`} />
        </g>
        <PlanetRing cx={0} cy={0} r={r} color="#ff9bee" part="front" />
      </g>
    </g>
  );
}

/** The ringed planet alone, as a small picture of its own (the corner of a home card). */
export const PlanetFace = ({ className = '' }: { className?: string }) => (
  <svg viewBox="-1.5 -1.5 3 3" className={`pointer-events-none ${className}`} aria-hidden>
    <PlanetRing cx={0} cy={0} r={0.92} color="#ffe08a" part="back" />
    <circle r={0.92} fill="#a34dff" stroke="#2a0f5c" strokeWidth={0.09} />
    <path d="M-.62 .3A.92 .92 0 0 0 .8 .45A.95 .95 0 0 1 -.62 .3" fill="#5a1fc0" />
    <ellipse cx={-0.4} cy={-0.5} rx={0.22} ry={0.12} fill="#fff" opacity={0.75} transform="rotate(-32 -.4 -.5)" />
    <rect x={-0.37} y={-0.32} width={0.19} height={0.36} rx={0.095} fill="#fff" /><rect x={0.18} y={-0.32} width={0.19} height={0.36} rx={0.095} fill="#fff" />
    <PlanetRing cx={0} cy={0} r={0.92} color="#ffe08a" part="front" />
  </svg>
);
