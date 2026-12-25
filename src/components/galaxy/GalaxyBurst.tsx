import type { CSSProperties } from 'react';
import { GEMS } from '@/lib/galaxyTheme';
import { Spiral } from './GalaxySky';

const WORLDS = Array.from({ length: 12 }, (_, i) => {
  const side = i % 2 ? 1 : -1, k = Math.floor(i / 2) / 5;
  return { x: side * (6 + k * 40), up: 72 - k * 30, spin: side * (80 + i * 18), size: 13 + ((i * 7) % 12), delay: 120 + ((i * 47) % 260), c: GEMS[i % GEMS.length], ring: i % 3 === 0 };
});
const SHOTS = [{ x: 62, y: -6, d: 80 }, { x: 96, y: 8, d: 320 }, { x: 40, y: -10, d: 560 }];

/**
 * A board solved in the Galaxy look: a spiral galaxy opens behind the board's marks and fades, shooting stars cross
 * and little worlds hop out, once (about 1.9 s, transform and opacity only, no state). The same box as WinBurst: put it
 * in the `relative` box round the board; it is clipped to it, so it never reaches an ad, takes no taps and is not drawn
 * under reduced motion.
 */
export default function GalaxyBurst() {
  return (
    <div aria-hidden data-testid="galaxy-burst" className="bd-burst pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-[18px]">
      <span className="gx-bloom"><Spiral className="h-full w-full" /></span>
      {SHOTS.map((s, i) => <span key={i} className="gx-shot" style={{ left: `${s.x}%`, top: `${s.y}%`, animationDelay: `${s.d}ms` }} />)}
      {WORLDS.map((s, i) => (
        <span key={i} className="bd-hop" style={{ '--bx': `${s.x}cqw`, '--by': `${-s.up}cqh`, '--br': `${s.spin}deg`, '--bd': `${s.delay}ms`, width: s.size, height: s.size } as CSSProperties}>
          <i style={{ background: `radial-gradient(circle at 35% 30%, #fff, ${s.c} 48%, #2a0f5c)` }}>{s.ring && <b className="absolute left-[-32%] top-[36%] h-[34%] w-[164%] -rotate-12 rounded-[50%] border-2 border-[#ffe3f9]" />}</i>
        </span>
      ))}
    </div>
  );
}
