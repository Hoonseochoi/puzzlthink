// Our own art for /shows: go stones with the PUZZLTHINK face, dressed for each show's mood. Nothing here copies a show's
// logo, set or poster. Plain SVG with no hooks, drawn by the server. `uid` keeps gradient ids unique on the page.
import type { WorldId } from './worlds';

type P = { uid: string; className?: string; /** Pixel size, where no stylesheet applies (the preview picture, src/lib/thumbs.tsx). */ size?: number };

/** 데블스 플랜: a black stone with small red horns, eyes that glow and a crooked grin. */
export function DevilEmblem({ uid, className, size }: P) {
  return (
    <svg viewBox="0 0 160 160" width={size} height={size} aria-hidden="true" className={className}>
      <defs>
        <radialGradient id={`${uid}-s`} cx=".36" cy=".26" r=".85"><stop offset="0" stopColor="#6a4a50" /><stop offset=".34" stopColor="#2a1519" /><stop offset="1" stopColor="#070304" /></radialGradient>
        <linearGradient id={`${uid}-h`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffb08a" /><stop offset=".35" stopColor="#ff4a38" /><stop offset="1" stopColor="#7a0a16" /></linearGradient>
        <linearGradient id={`${uid}-r`} x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#ff5a3c" /><stop offset=".45" stopColor="#ff5a3c" stopOpacity=".1" /><stop offset="1" stopColor="#ff5a3c" stopOpacity="0" /></linearGradient>
      </defs>
      <ellipse cx="80" cy="147" rx="40" ry="6" fill="#000" opacity=".55" />
      <path d="M45 63C28 52 22 33 29 13c7 15 19 24 38 30Z" fill={`url(#${uid}-h)`} />
      <path d="M115 63c17-11 23-30 16-50-7 15-19 24-38 30Z" fill={`url(#${uid}-h)`} />
      <circle cx="80" cy="92" r="51" fill={`url(#${uid}-s)`} />
      <circle cx="80" cy="92" r="49.4" fill="none" stroke={`url(#${uid}-r)`} strokeWidth="3.2" />
      <g className="sh-blink">
        <g fill="#ff3a2e" opacity=".35"><rect x="52" y="72" width="18" height="36" rx="9" transform="rotate(-17 61 90)" /><rect x="90" y="72" width="18" height="36" rx="9" transform="rotate(17 99 90)" /></g>
        <g fill="#fff1e6"><rect x="56" y="76" width="10" height="27" rx="5" transform="rotate(-17 61 90)" /><rect x="94" y="76" width="10" height="27" rx="5" transform="rotate(17 99 90)" /></g>
      </g>
      <path d="M63 118c9 7.4 24 7.8 36-2" fill="none" stroke="#ff7a5c" strokeWidth="4" strokeLinecap="round" />
      <path d="m87 121.3 3.4 7.6 4.4-9.6Z" fill="#fff1e6" />
      <path d="M46 72c5-10 13-16 24-18.6" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

/** A cut red gem, centred on (0,0), about 40 wide. Called, not mounted: the preview picture's SVG cannot hold components. */
function gem({ uid, x, y, s = 1, r = 0 }: { uid: string; x: number; y: number; s?: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${r})`}>
      <path d="M-20-6-11-17H11L20-6 0 19Z" fill={`url(#${uid}-g)`} />
      <path d="M-20-6h13L0 19Z" fill="#6d0a20" opacity=".55" /><path d="M20-6H7L0 19Z" fill="#ff8aa0" opacity=".28" />
      <path d="M-11-17-7-6 0-17 7-6 11-17Z" fill="#ffc2cd" opacity=".5" />
      <path d="M-20-6-11-17H11L20-6 0 19Z" fill="none" stroke="#ffdbe1" strokeOpacity=".65" strokeWidth="1.3" strokeLinejoin="round" />
    </g>
  );
}

/** 더 지니어스: half black, half white (흑과 백), a brass monocle and a garnet on its collar. */
export function GeniusEmblem({ uid, className, size }: P) {
  return (
    <svg viewBox="0 0 160 160" width={size} height={size} aria-hidden="true" className={className}>
      <defs>
        <radialGradient id={`${uid}-b`} cx=".4" cy=".25" r=".9"><stop offset="0" stopColor="#55605b" /><stop offset=".4" stopColor="#1b2320" /><stop offset="1" stopColor="#060908" /></radialGradient>
        <radialGradient id={`${uid}-w`} cx=".55" cy=".22" r=".95"><stop offset="0" stopColor="#fff" /><stop offset=".55" stopColor="#f3ead4" /><stop offset="1" stopColor="#c0ab80" /></radialGradient>
        <linearGradient id={`${uid}-br`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff0bd" /><stop offset=".45" stopColor="#d9ac52" /><stop offset="1" stopColor="#85601f" /></linearGradient>
        <linearGradient id={`${uid}-g`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff5c78" /><stop offset="1" stopColor="#8d0b2a" /></linearGradient>
        <clipPath id={`${uid}-l`}><path d="M20 10h60c-9 22 9 34 0 58s9 40 0 86H20Z" /></clipPath>
      </defs>
      <ellipse cx="80" cy="149" rx="42" ry="5.5" fill="#000" opacity=".45" />
      <circle cx="80" cy="78" r="53" fill={`url(#${uid}-w)`} />
      <circle cx="80" cy="78" r="53" fill={`url(#${uid}-b)`} clipPath={`url(#${uid}-l)`} />
      <circle cx="80" cy="78" r="54.4" fill="none" stroke={`url(#${uid}-br)`} strokeWidth="2.8" />
      <g className="sh-blink">
        <rect x="53" y="59" width="10.5" height="28" rx="5.25" transform="rotate(-10 58 73)" fill="#f8f0dc" />
        <rect x="98" y="59" width="10.5" height="28" rx="5.25" transform="rotate(-10 103 73)" fill="#151b18" />
      </g>
      <circle cx="103.5" cy="73" r="21" fill="#fff" fillOpacity=".16" stroke={`url(#${uid}-br)`} strokeWidth="4.4" />
      <path d="M122 84c8 14 5 30-9 42" fill="none" stroke={`url(#${uid}-br)`} strokeWidth="2" strokeDasharray="3.4 2.6" strokeLinecap="round" />
      <path d="M92 60c3-3.6 7-5.4 11-5.6" fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M80 126 47 113c-4-1.6-7 1-7 5v18c0 4 3 6.4 7 5Zm0 0 33-13c4-1.6 7 1 7 5v18c0 4-3 6.4-7 5Z" fill="#0c2a1f" stroke={`url(#${uid}-br)`} strokeWidth="2.6" strokeLinejoin="round" />
      {gem({ uid, x: 80, y: 127, s: 0.78 })}
    </svg>
  );
}

/** 소사이어티 게임: two stones, one from each village, nose to nose over their own flag. */
export function SocietyEmblem({ uid, className, size }: P) {
  const stone = (cx: number, fill: string, dir: 1 | -1) => (
    <g>
      <circle cx={cx + 4} cy="84" r="37" fill="#16130f" />
      <circle cx={cx} cy="80" r="37" fill={fill} stroke="#16130f" strokeWidth="4.5" />
      <path d={`M${cx - 24} 62c5-8 12-13 21-15`} fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="5" strokeLinecap="round" />
      <g className="sh-blink" fill="#16130f">
        <rect x={cx + dir * 8 - 4} y="68" width="8" height="21" rx="4" transform={`rotate(${dir * 9} ${cx + dir * 8} 78)`} />
        <rect x={cx + dir * 23 - 4} y="68" width="8" height="21" rx="4" transform={`rotate(${dir * 9} ${cx + dir * 23} 78)`} />
      </g>
      <path d={`M${cx + dir * 5} 98q${dir * 9} 6 ${dir * 18}-2`} fill="none" stroke="#16130f" strokeWidth="4" strokeLinecap="round" />
      <path d={`M${cx + dir * 1} 60l${dir * 13} 5M${cx + dir * 30} 60l${dir * -9} 5`} stroke="#16130f" strokeWidth="4.5" strokeLinecap="round" />
    </g>
  );
  return (
    <svg viewBox="-3 -3 168 166" width={size} height={size} aria-hidden="true" className={className} data-uid={uid}>
      <path d="m80 6 6.2 17.4 18.4-2.7-12 14.2 12 14.2-18.4-2.7L80 63.8 73.8 46.4l-18.4 2.7 12-14.2-12-14.2 18.4 2.7Z" fill="#ffc22e" stroke="#16130f" strokeWidth="4" strokeLinejoin="round" />
      {stone(41, '#f2592a', 1)}
      {stone(119, '#19a58f', -1)}
      <path d="M8 126h144v20H8Z" fill="#16130f" /><path d="M8 126h72l-12 20H8Z" fill="#f2592a" /><path d="M80 126h72v20H92Z" fill="#19a58f" />
      <path d="M8 126h144v20H8Z" fill="none" stroke="#16130f" strokeWidth="4" strokeLinejoin="round" />
    </svg>
  );
}

export function Emblem({ world, ...p }: P & { world: WorldId }) {
  return world === 'devil' ? <DevilEmblem {...p} /> : world === 'genius' ? <GeniusEmblem {...p} /> : <SocietyEmblem {...p} />;
}
