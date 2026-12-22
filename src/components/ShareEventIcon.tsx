/**
 * ev-share 「입소문 바둑알」 / "Word of Mouth": the 공유 이벤트 icon, for members who introduced PUZZLTHINK on Threads or X
 * tagging @puzzlthink (supabase/migrations/20280101000500_share_event.sql, src/components/ShareEvent.tsx).
 * The site's stone family (CrownIcons, pc-*, ps-*): a round glossy stone with its eyes and the set's trait planted in
 * it. Here the trait is talk: the stone speaks like a speech bubble (a tail at its lower left), an @ is etched into its
 * belly, word spreads from it in two broadcast waves, and a little paper plane carries it off. Never a medal or seal.
 * Drawn in the 100×100 box shared by every stone icon (body centre 57, radius 34).
 */

const CX = 50, CY = 57, R = 34;
const K = '#2a0c06';

export function EvShareStone({ id, name, size }: { id: string; name: string; size: number }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <radialGradient id={`evs${id}`} cx="35%" cy="30%" r="78%"><stop offset="0%" stopColor="#ffe8da" /><stop offset="48%" stopColor="#ff6b4a" /><stop offset="100%" stopColor="#7a1606" /></radialGradient>
        <linearGradient id={`evw${id}`} x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stopColor="#ffd36b" /><stop offset="100%" stopColor="#ff8fb1" /></linearGradient>
        <clipPath id={`evc${id}`}><circle cx={CX} cy={CY} r={R} /></clipPath>
      </defs>
      {/* warm glow */}
      <circle cx={CX} cy={CY} r={R + 9} fill="#ff6b4a" opacity=".16" />
      {/* broadcast waves to the upper right */}
      <g fill="none" stroke={`url(#evw${id})`} strokeLinecap="round">
        <path d="M76 22 A26 26 0 0 1 88 40" strokeWidth="4.2" />
        <path d="M80 10 A38 38 0 0 1 97 37" strokeWidth="3.4" opacity=".7" />
      </g>
      {/* shadow, speech tail and stone */}
      <circle cx={CX} cy={CY + 3} r={R} fill="rgba(0,0,0,.26)" />
      {/* the speech tail grows out of the stone: drawn with it, then its fill laid over the seam */}
      <path d="M29 78 Q26 89 15 95 Q31 95 42 87.5 Z" fill="#b8341a" stroke={K} strokeWidth="2.2" strokeLinejoin="round" />
      <circle cx={CX} cy={CY} r={R} fill={`url(#evs${id})`} stroke={K} strokeWidth="2.2" />
      <path d="M30.6 79.4 Q28.4 88.6 19.5 93.4 Q31.5 92.8 40.4 86.4 Z" fill="#b8341a" />
      <path d="M30 85 Q27.5 90 22.5 92.6" fill="none" stroke="#ff9a7a" strokeWidth="1.3" strokeLinecap="round" opacity=".75" />
      {/* the @ etched into the belly */}
      <g clipPath={`url(#evc${id})`} fill="none" strokeLinecap="round">
        <circle cx="50" cy="72" r="5.2" stroke="#fff3ea" strokeWidth="3" opacity=".9" />
        <path d="M55.2 69.5 V74.6 q0 3.6 3.4 3.4 q4.4 -.4 4.4 -6.4 a13 13 0 1 0 -5.6 10.6" stroke="#fff3ea" strokeWidth="3" opacity=".9" />
      </g>
      {/* gloss */}
      <ellipse cx="37" cy="36" rx="11" ry="5" fill="#ffffff" opacity=".55" transform="rotate(-28 37 36)" />
      {/* happy eyes and blush */}
      <g stroke="#3a0d04" strokeWidth="3.6" strokeLinecap="round" fill="none"><path d="M36.5 50 q4.4 -5.6 8.8 0" /><path d="M54.7 50 q4.4 -5.6 8.8 0" /></g>
      <ellipse cx="33" cy="58" rx="4" ry="2.2" fill="#ffb3a0" opacity=".75" />
      <ellipse cx="67" cy="58" rx="4" ry="2.2" fill="#ffb3a0" opacity=".75" />
      {/* a paper plane carrying the word off */}
      <g transform="translate(70 70) rotate(-18)">
        <path d="M0 6 L22 0 L9 11 Z" fill="#ffffff" stroke={K} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M9 11 L11 17 L14 8.2" fill="#d9e8ff" stroke={K} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M-9 13 q4 -4 8 -2 M-13 20 q5 -4 10 -3" fill="none" stroke="#ffd36b" strokeWidth="1.8" strokeLinecap="round" strokeDasharray="2.5 3" />
      </g>
      {/* sparks */}
      <path d="M17 22 l1.6 3.8 3.8 1.6 -3.8 1.6 -1.6 3.8 -1.6 -3.8 -3.8 -1.6 3.8 -1.6z" fill="#fff6d6" stroke="#e08a1e" strokeWidth=".9" />
      <path d="M64 13 l1 2.4 2.4 1 -2.4 1 -1 2.4 -1 -2.4 -2.4 -1 2.4 -1z" fill="#ffe3ef" stroke="#ff6b9a" strokeWidth=".8" />
    </svg>
  );
}
