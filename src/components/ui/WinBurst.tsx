import type { CSSProperties } from 'react';

const STONES = Array.from({ length: 14 }, (_, i) => {
  const side = i % 2 ? 1 : -1, k = Math.floor(i / 2) / 6; // 0 … 1 from the middle outwards
  return { x: side * (5 + k * 40), up: 74 - k * 34, spin: side * (120 + i * 22), size: 12 + ((i * 7) % 10), delay: (i * 47) % 260, tone: i % 3 };
});

/**
 * The moment a board is solved: go stones hop out of it and a light runs across, once (about 1.5 s, transform and
 * opacity only, no state). Put it inside a `relative` box round the board: it is clipped to that box, so it can never
 * reach an ad, and it takes no taps. Not drawn under reduced motion. `sheen` off: a board that is not a rectangle.
 */
export default function WinBurst({ sheen = true }: { sheen?: boolean }) {
  return (
    <div aria-hidden data-testid="win-burst" className="bd-burst pointer-events-none absolute inset-0 z-10 overflow-hidden rounded-[18px]">
      {sheen && <span className="bd-sheen" />}
      {STONES.map((s, i) => (
        <span key={i} className="bd-hop" style={{ '--bx': `${s.x}cqw`, '--by': `${-s.up}cqh`, '--br': `${s.spin}deg`, '--bd': `${s.delay}ms`, width: s.size, height: s.size } as CSSProperties}>
          <i className={s.tone === 0 ? 'bg-[radial-gradient(circle_at_35%_30%,#fff,#e8e4da_55%,#aaa498)]' : s.tone === 1 ? 'bg-[radial-gradient(circle_at_35%_30%,#74777f,#22242b_55%,#060608)] ring-1 ring-white/30' : 'bg-(--accent) shadow-[inset_-2px_-3px_5px_rgba(0,0,0,.35),inset_2px_2px_4px_rgba(255,255,255,.55)]'} />
        </span>
      ))}
    </div>
  );
}
