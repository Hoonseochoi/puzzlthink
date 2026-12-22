/**
 * ev-share 「입소문 바둑알」 / "Word of Mouth": the 공유 이벤트 icon, for members who introduced PUZZLTHINK on Threads or X
 * tagging @puzzlthink (supabase/migrations/20280101000500_share_event.sql, src/components/ShareEvent.tsx).
 * S tier (owner, 12/22: "S급 티어로 찬란하게"), drawn at the HIDDEN MISSION icons' level (MissionIcons.tsx):
 *  - the stone: a holographic sunset gem (coral → magenta → violet, an iridescent sheen and facets) in a gold rim,
 *    with the family's happy eyes; never a medal or seal;
 *  - its trait, talk that spreads: a gold speech-bubble crest with a ruby @ on top, folded paper-plane wings, and a
 *    holo sunburst turning behind it;
 *  - an S plaque, as the #1 crowns carry their 1.
 * From 48px up it moves (the sunburst turns, a light sweeps the gem, the sparks twinkle: globals.css .evs-*, off under
 * prefers-reduced-motion); smaller copies (lists, plates) stay still. Drawn in the 100×100 box every stone icon
 * shares (body centre 50,57, radius 34).
 *
 * ev-share-a 「소문 바둑알」 / "Buzz" (A tier, 20280101000600_share_event_tiers.sql): what every verified post gets; the S
 * icon is for 우수 게시글 only. The same family a clear step below: a rose-gold rim, one pair of pearl-silver paper wings,
 * eight short still rays, a softer coral-rose gem, a rose-gold @ crest and an A plaque. Only its sparks twinkle.
 */

const CX = 50, CY = 57, R = 34;
const INK = '#4a2303'; // the gold work's outline
const RAYS = 16;

function spark(x: number, y: number, r: number, fill: string, cls?: string, delay?: string) {
  const k = r * 0.28;
  return (
    <path className={cls} style={delay ? { animationDelay: delay } : undefined}
      d={`M${x} ${y - r} L${x + k} ${y - k} L${x + r} ${y} L${x + k} ${y + k} L${x} ${y + r} L${x - k} ${y + k} L${x - r} ${y} L${x - k} ${y - k} Z`} fill={fill} />
  );
}

export function EvShareStone({ id, name, size }: { id: string; name: string; size: number }) {
  const live = size >= 48;
  const g = (k: string) => `ev${k}${id}`;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <radialGradient id={g('bg')} cx="50%" cy="57%" r="50%">
          <stop offset="0%" stopColor="#ff7a59" stopOpacity=".75" /><stop offset="55%" stopColor="#c03cff" stopOpacity=".32" /><stop offset="100%" stopColor="#c03cff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={g('ray')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff6c8" /><stop offset="35%" stopColor="#ff9ad5" /><stop offset="65%" stopColor="#7cf3ff" /><stop offset="100%" stopColor="#ffd36b" />
        </linearGradient>
        <linearGradient id={g('gold')} x1="0" y1="0" x2=".35" y2="1">
          <stop offset="0%" stopColor="#fffbe0" /><stop offset="40%" stopColor="#ffcf4a" /><stop offset="75%" stopColor="#e09412" /><stop offset="100%" stopColor="#9a5a04" />
        </linearGradient>
        <linearGradient id={g('rim')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff6c8" /><stop offset="30%" stopColor="#f5b829" /><stop offset="55%" stopColor="#fff1a8" /><stop offset="80%" stopColor="#c47a08" /><stop offset="100%" stopColor="#ffe38a" />
        </linearGradient>
        <radialGradient id={g('body')} cx="34%" cy="26%" r="86%">
          <stop offset="0%" stopColor="#ffe6d6" /><stop offset="16%" stopColor="#ff9a5a" /><stop offset="46%" stopColor="#ff3d7f" /><stop offset="76%" stopColor="#7a2cff" /><stop offset="100%" stopColor="#24085e" />
        </radialGradient>
        <linearGradient id={g('holo')} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#7cf3ff" stopOpacity="0" /><stop offset="28%" stopColor="#7cf3ff" stopOpacity=".55" /><stop offset="46%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="64%" stopColor="#ffe36b" stopOpacity=".45" /><stop offset="82%" stopColor="#ff9ad5" stopOpacity=".4" /><stop offset="100%" stopColor="#ff9ad5" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={g('sweep')} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" /><stop offset="50%" stopColor="#ffffff" stopOpacity=".75" /><stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={g('wing')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fffdf0" /><stop offset="55%" stopColor="#ffe9a6" /><stop offset="100%" stopColor="#f2b84b" />
        </linearGradient>
        <linearGradient id={g('ruby')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ff5f9e" /><stop offset="100%" stopColor="#a3104d" />
        </linearGradient>
        <clipPath id={g('clip')}><circle cx={CX} cy={CY} r={R} /></clipPath>
      </defs>

      {/* holo glow and the turning sunburst */}
      <circle cx={CX} cy={CY} r="52" fill={`url(#${g('bg')})`} />
      <g className={live ? 'evs-spin' : undefined}>
        {Array.from({ length: RAYS }, (_, i) => {
          const a = (i / RAYS) * Math.PI * 2 - Math.PI / 2;
          const r1 = R + 4, r2 = R + (i % 2 === 0 ? 27 : 17), w = i % 2 === 0 ? 0.1 : 0.07;
          return <path key={i} d={`M${CX + r1 * Math.cos(a - w)} ${CY + r1 * Math.sin(a - w)} L${CX + r2 * Math.cos(a)} ${CY + r2 * Math.sin(a)} L${CX + r1 * Math.cos(a + w)} ${CY + r1 * Math.sin(a + w)} Z`} fill={`url(#${g('ray')})`} opacity=".92" />;
        })}
      </g>

      {/* folded paper-plane wings: word taking flight */}
      {[1, -1].map((s) => (
        <g key={s} transform={s === -1 ? 'translate(100 0) scale(-1 1)' : undefined} stroke={INK} strokeWidth="1.4" strokeLinejoin="round">
          <path d={`M20 ${CY - 8} L-10 ${CY - 38} L16 ${CY + 6} Z`} fill={`url(#${g('wing')})`} />
          <path d={`M20 ${CY - 8} L-10 ${CY - 38} L7 ${CY - 14} Z`} fill="#ffffff" opacity=".85" />
          <path d={`M17 ${CY + 4} L-13 ${CY - 6} L16 ${CY + 18} Z`} fill={`url(#${g('gold')})`} />
          <path d={`M17 ${CY + 4} L-13 ${CY - 6} L5 ${CY + 7} Z`} fill="#fff3c4" opacity=".7" />
        </g>
      ))}

      {/* gold rim and the gem */}
      <circle cx={CX} cy={CY + 3} r={R + 5} fill="rgba(0,0,0,.3)" />
      <circle cx={CX} cy={CY} r={R + 4.6} fill={`url(#${g('rim')})`} stroke={INK} strokeWidth="1.5" />
      <circle cx={CX} cy={CY} r={R} fill={`url(#${g('body')})`} stroke={INK} strokeWidth="1.4" />
      <g clipPath={`url(#${g('clip')})`}>
        <circle cx={CX} cy={CY} r={R} fill={`url(#${g('holo')})`} />
        {/* facets */}
        <path d={`M${CX - 34} ${CY - 6} L${CX - 12} ${CY - 34} L${CX - 4} ${CY - 10} Z`} fill="#ffffff" opacity=".16" />
        <path d={`M${CX - 4} ${CY - 10} L${CX - 12} ${CY - 34} L${CX + 22} ${CY - 30} Z`} fill="#ffffff" opacity=".1" />
        <path d={`M${CX + 22} ${CY - 30} L${CX + 36} ${CY + 2} L${CX - 4} ${CY - 10} Z`} fill="#2a0d6a" opacity=".12" />
        <path d={`M${CX - 34} ${CY + 14} L${CX + 4} ${CY + 36} L${CX - 4} ${CY + 8} Z`} fill="#ffffff" opacity=".08" />
        {/* the light sweeping across */}
        {live && (
          <g transform={`rotate(24 ${CX} ${CY})`}>
            <rect className="evs-sweep" x="-6" y="0" width="16" height="120" fill={`url(#${g('sweep')})`} />
          </g>
        )}
      </g>
      <ellipse cx="37" cy="37" rx="10" ry="4.4" fill="#ffffff" opacity=".78" transform="rotate(-30 37 37)" />
      <circle cx="61" cy="33" r="1.8" fill="#ffffff" opacity=".9" />

      {/* happy eyes and blush */}
      <g stroke="#2a0838" strokeWidth="3.6" strokeLinecap="round" fill="none"><path d="M36.5 53 q4.4 -5.6 8.8 0" /><path d="M54.7 53 q4.4 -5.6 8.8 0" /></g>
      <ellipse cx="33" cy="61" rx="4" ry="2.2" fill="#ffc2d8" opacity=".8" />
      <ellipse cx="67" cy="61" rx="4" ry="2.2" fill="#ffc2d8" opacity=".8" />

      {/* crest: a gold speech bubble carrying a ruby @ */}
      <g stroke={INK} strokeWidth="1.6" strokeLinejoin="round">
        <path d="M37 4 H63 Q70 4 70 11 V17 Q70 24 63 24 H50 L42 31 L43.5 24 H37 Q30 24 30 17 V11 Q30 4 37 4 Z" fill={`url(#${g('gold')})`} />
      </g>
      <path d="M34 8.5 Q36 6.5 40 6.5 H52" stroke="#ffffff" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity=".8" />
      <g fill="none" stroke={`url(#${g('ruby')})`} strokeWidth="2.5" strokeLinecap="round">
        <circle cx="49.4" cy="14" r="2.7" />
        <path d="M52.1 11.4 V15.2 q0 2.1 1.9 1.9 q2.4 -.3 2.4 -3.3 a6.9 6.9 0 1 0 -3 5.6" />
      </g>

      {/* S plaque */}
      <rect x="37" y={CY + 19} width="26" height="16" rx="6" fill="#1e0a4a" stroke={`url(#${g('gold')})`} strokeWidth="2.4" />
      <rect x="37" y={CY + 19} width="26" height="16" rx="6" fill="none" stroke={INK} strokeWidth=".8" />
      <text x={CX} y={CY + 31.6} textAnchor="middle" fontSize="13.5" fontWeight="900" fontFamily="system-ui, sans-serif" fill={`url(#${g('gold')})`} stroke="#fff3c4" strokeWidth=".4">S</text>

      {/* sparks */}
      {spark(88, 12, 5.2, '#ffffff', live ? 'evs-twinkle' : undefined)}
      {spark(10, 16, 4, '#7cf3ff', live ? 'evs-twinkle' : undefined, '.7s')}
      {spark(93, 90, 3.6, '#ff9ad5', live ? 'evs-twinkle' : undefined, '1.3s')}
      {spark(7, 86, 3.2, '#ffe36b', live ? 'evs-twinkle' : undefined, '1.9s')}
    </svg>
  );
}

/** The S-tier chip shown with ev-share wherever it is presented (popup, unlock reveal, collection). */
export function STierChip({ className = '', label = 'S TIER' }: { className?: string; label?: string }) {
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full border border-[#ffe38a]/80 bg-[linear-gradient(90deg,#ffe38a,#ff7a59_35%,#ff4f8b_60%,#b78bff_85%,#7cf3ff)] px-2 py-0.5 text-[10.5px] font-black leading-[14px] tracking-[0.04em] text-[#2a0838] shadow-[0_0_14px_rgba(255,140,110,.55)] ${className}`}>
      <b className="text-[12px] leading-none">S</b>{label.replace(/^S\s*/, '')}
    </span>
  );
}

const A_INK = '#5a2a2e'; // the rose-gold work's outline
const A_RAYS = 8;

export function EvShareAStone({ id, name, size }: { id: string; name: string; size: number }) {
  const live = size >= 48;
  const g = (k: string) => `eva${k}${id}`;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <radialGradient id={g('bg')} cx="50%" cy="57%" r="50%">
          <stop offset="0%" stopColor="#ff9a8a" stopOpacity=".55" /><stop offset="100%" stopColor="#ff9a8a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={g('ray')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" /><stop offset="55%" stopColor="#ffd2c8" /><stop offset="100%" stopColor="#c9d6e8" />
        </linearGradient>
        <linearGradient id={g('rose')} x1="0" y1="0" x2=".35" y2="1">
          <stop offset="0%" stopColor="#fff3ee" /><stop offset="40%" stopColor="#f6bfae" /><stop offset="75%" stopColor="#d48876" /><stop offset="100%" stopColor="#9a5446" />
        </linearGradient>
        <linearGradient id={g('rim')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff0ea" /><stop offset="30%" stopColor="#f2b5a5" /><stop offset="55%" stopColor="#fde3da" /><stop offset="80%" stopColor="#c07a6a" /><stop offset="100%" stopColor="#f6cbbd" />
        </linearGradient>
        <radialGradient id={g('body')} cx="34%" cy="26%" r="86%">
          <stop offset="0%" stopColor="#fff0e8" /><stop offset="24%" stopColor="#ffab8a" /><stop offset="55%" stopColor="#ff6a7a" /><stop offset="82%" stopColor="#b8457a" /><stop offset="100%" stopColor="#5a1f4a" />
        </radialGradient>
        <linearGradient id={g('sheen')} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0" /><stop offset="40%" stopColor="#ffe0ea" stopOpacity=".35" /><stop offset="60%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={g('wing')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" /><stop offset="55%" stopColor="#e3e9f2" /><stop offset="100%" stopColor="#9fadc2" />
        </linearGradient>
        <clipPath id={g('clip')}><circle cx={CX} cy={CY} r={R} /></clipPath>
      </defs>

      {/* soft glow and eight short rays */}
      <circle cx={CX} cy={CY} r="48" fill={`url(#${g('bg')})`} />
      {Array.from({ length: A_RAYS }, (_, i) => {
        const a = (i / A_RAYS) * Math.PI * 2 - Math.PI / 2 + Math.PI / A_RAYS;
        const r1 = R + 4, r2 = R + 15, w = 0.09;
        return <path key={i} d={`M${CX + r1 * Math.cos(a - w)} ${CY + r1 * Math.sin(a - w)} L${CX + r2 * Math.cos(a)} ${CY + r2 * Math.sin(a)} L${CX + r1 * Math.cos(a + w)} ${CY + r1 * Math.sin(a + w)} Z`} fill={`url(#${g('ray')})`} opacity=".9" />;
      })}

      {/* one pair of pearl-silver paper wings */}
      {[1, -1].map((s) => (
        <g key={s} transform={s === -1 ? 'translate(100 0) scale(-1 1)' : undefined} stroke={A_INK} strokeWidth="1.3" strokeLinejoin="round">
          <path d={`M19 ${CY - 6} L-3 ${CY - 26} L16 ${CY + 8} Z`} fill={`url(#${g('wing')})`} />
          <path d={`M19 ${CY - 6} L-3 ${CY - 26} L9 ${CY - 10} Z`} fill="#ffffff" opacity=".9" />
        </g>
      ))}

      {/* rose-gold rim and the gem */}
      <circle cx={CX} cy={CY + 3} r={R + 4.5} fill="rgba(0,0,0,.26)" />
      <circle cx={CX} cy={CY} r={R + 4} fill={`url(#${g('rim')})`} stroke={A_INK} strokeWidth="1.4" />
      <circle cx={CX} cy={CY} r={R} fill={`url(#${g('body')})`} stroke={A_INK} strokeWidth="1.3" />
      <g clipPath={`url(#${g('clip')})`}>
        <circle cx={CX} cy={CY} r={R} fill={`url(#${g('sheen')})`} />
        <path d={`M${CX - 34} ${CY - 6} L${CX - 12} ${CY - 34} L${CX - 4} ${CY - 10} Z`} fill="#ffffff" opacity=".12" />
      </g>
      <ellipse cx="37" cy="37" rx="10" ry="4.4" fill="#ffffff" opacity=".7" transform="rotate(-30 37 37)" />

      {/* happy eyes and blush */}
      <g stroke="#3a0f24" strokeWidth="3.6" strokeLinecap="round" fill="none"><path d="M36.5 53 q4.4 -5.6 8.8 0" /><path d="M54.7 53 q4.4 -5.6 8.8 0" /></g>
      <ellipse cx="33" cy="61" rx="4" ry="2.2" fill="#ffd0d8" opacity=".8" />
      <ellipse cx="67" cy="61" rx="4" ry="2.2" fill="#ffd0d8" opacity=".8" />

      {/* crest: a rose-gold speech bubble with an @ */}
      <path d="M38 6 H62 Q68.5 6 68.5 12.5 V17.5 Q68.5 24 62 24 H50 L43 30 L44.5 24 H38 Q31.5 24 31.5 17.5 V12.5 Q31.5 6 38 6 Z" fill={`url(#${g('rose')})`} stroke={A_INK} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M35 10 Q37 8.4 40.5 8.4 H51" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity=".8" />
      <g fill="none" stroke="#7a2140" strokeWidth="2.4" strokeLinecap="round">
        <circle cx="49.4" cy="15" r="2.5" />
        <path d="M51.9 12.6 V16 q0 2 1.8 1.8 q2.2 -.3 2.2 -3.1 a6.4 6.4 0 1 0 -2.8 5.2" />
      </g>

      {/* A plaque */}
      <rect x="38" y={CY + 19} width="24" height="15" rx="5.5" fill="#3a1430" stroke={`url(#${g('rose')})`} strokeWidth="2.2" />
      <rect x="38" y={CY + 19} width="24" height="15" rx="5.5" fill="none" stroke={A_INK} strokeWidth=".8" />
      <text x={CX} y={CY + 30.8} textAnchor="middle" fontSize="12.5" fontWeight="900" fontFamily="system-ui, sans-serif" fill="#ffd9cf">A</text>

      {/* sparks */}
      {spark(86, 16, 4.2, '#ffffff', live ? 'evs-twinkle' : undefined)}
      {spark(13, 20, 3.4, '#ffd2c8', live ? 'evs-twinkle' : undefined, '.9s')}
      {spark(90, 88, 3, '#c9d6e8', live ? 'evs-twinkle' : undefined, '1.6s')}
    </svg>
  );
}

/** The A-tier chip (ev-share-a). */
export function ATierChip({ className = '', label = 'A TIER' }: { className?: string; label?: string }) {
  return (
    <span className={`inline-flex items-center gap-0.5 rounded-full border border-[#ffd9cf]/80 bg-[linear-gradient(90deg,#fff0ea,#f2b5a5_45%,#d9e2ee)] px-2 py-0.5 text-[10.5px] font-black leading-[14px] tracking-[0.04em] text-[#3a1430] ${className}`}>
      <b className="text-[12px] leading-none">A</b>{label.replace(/^A\s*/, '')}
    </span>
  );
}
