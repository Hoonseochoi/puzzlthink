/**
 * 퍼즐 크라임 profile icons, granted on the server when a run finishes (20271215500000_missing_study_rewards.sql):
 * - pc-true  명탐정: reached TRUE END in 퍼즐 크라임 EP.1 (any run). An amber stone in a fedora with a puzzle-piece
 *            pin, one eye seen through a magnifier.
 * - pc-s     명탐정 · S: an S grade on the first finished run. The same detective in gold, with a laurel and an S medal.
 * Drawn in the 100×100 box shared by every stone icon (body centre 58, radius 34: see PieceStone's ICON_BODY).
 */
export type DetectiveTier = 'true' | 's';
export const DETECTIVE_TIERS: DetectiveTier[] = ['true', 's'];

type Look = { body: [string, string, string]; rim: string; hat: [string, string]; band: string; pin: string; lens: string; handle: string; ink: string };
const LOOKS: Record<DetectiveTier, Look> = {
  true: { body: ['#fff1d6', '#e8b055', '#9a6220'], rim: '#6b4216', hat: ['#6a4a32', '#3a2618'], band: '#b8292c', pin: '#ffd98a', lens: '#7a5530', handle: '#8a5a2a', ink: '#2b1a0c' },
  s: { body: ['#fffbe6', '#f5cf4a', '#a8740c'], rim: '#7a520a', hat: ['#2c3550', '#151a2c'], band: '#f2c53d', pin: '#fff3b8', lens: '#c8931a', handle: '#6a4a10', ink: '#2a1d05' },
};

export function DetectiveStone({ id, name, size, tier }: { id: string; name: string; size: number; tier: DetectiveTier }) {
  const k = LOOKS[tier];
  const gold = tier === 's';
  const cy = 58, r = 34;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <radialGradient id={`db-${id}`} cx="36%" cy="30%" r="80%">
          <stop offset="0%" stopColor={k.body[0]} /><stop offset="55%" stopColor={k.body[1]} /><stop offset="100%" stopColor={k.body[2]} />
        </radialGradient>
        <linearGradient id={`dh-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={k.hat[0]} /><stop offset="100%" stopColor={k.hat[1]} />
        </linearGradient>
        <radialGradient id={`dg-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={gold ? '#ffe680' : '#ffd98a'} stopOpacity={gold ? '.8' : '.5'} /><stop offset="100%" stopColor="#ffd98a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`dl-${id}`} cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity=".55" /><stop offset="100%" stopColor="#bfe6ff" stopOpacity=".18" />
        </radialGradient>
      </defs>
      <circle cx="50" cy={cy} r="48" fill={`url(#dg-${id})`} />
      {/* laurel (gold only) */}
      {gold && <g>
        {/* two laurel branches up the sides: a stem on a ring round the stone, pointed leaves along it */}
        <path d={`M44 ${cy + 41} A41 41 0 0 1 9.6 ${cy - 6}`} fill="none" stroke="#7a520a" strokeWidth="1.4" strokeLinecap="round" />
        <path d={`M56 ${cy + 41} A41 41 0 0 0 90.4 ${cy - 6}`} fill="none" stroke="#7a520a" strokeWidth="1.4" strokeLinecap="round" />
        {[100, 118, 136, 154, 172, 80, 62, 44, 26, 8].map((deg) => {
          const left = deg > 90, a = (deg * Math.PI) / 180;
          const x = (50 + Math.cos(a) * 41).toFixed(2), y = (cy + Math.sin(a) * 41).toFixed(2);
          // along the ring, pointing up the branch and tipped outward
          const rot = left ? deg + 90 + 35 : deg - 90 - 35;
          return <path key={deg} d="M0 0 Q4.5 -3.4 9 0 Q4.5 3.4 0 0 Z" fill="#e0b02a" stroke="#7a520a" strokeWidth=".7" transform={`translate(${x} ${y}) rotate(${rot})`} />;
        })}
      </g>}
      <ellipse cx="50" cy={cy + r - 1} rx={r * 0.78} ry="4" fill="rgba(0,0,0,.22)" />
      <circle cx="50" cy={cy} r={r} fill={`url(#db-${id})`} stroke={k.rim} strokeWidth="2" />
      <ellipse cx="36" cy={cy - 17} rx="8" ry="3.6" fill="#ffffff" opacity=".55" transform={`rotate(-30 36 ${cy - 17})`} />

      {/* fedora: brim, crown with a dent, band and a puzzle-piece pin */}
      <ellipse cx="50" cy="31" rx="36" ry="6.4" fill={`url(#dh-${id})`} stroke={k.ink} strokeWidth="1.6" />
      <path d="M29 30 C29 18 33 11 42 10 C46 9.6 48 12.4 50 12.4 C52 12.4 54 9.6 58 10 C67 11 71 18 71 30 Z" fill={`url(#dh-${id})`} stroke={k.ink} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M29.6 24 C40 26.4 60 26.4 70.4 24 L71 30 C60 32.4 40 32.4 29 30 Z" fill={k.band} stroke={k.ink} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M38 14 C40 12.4 43 12 45 12.6" fill="none" stroke="#ffffff" strokeOpacity=".35" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M58.5 23.6 h2.4 a1.6 1.6 0 1 1 3.2 0 h2.4 v2.4 a1.6 1.6 0 1 0 0 3.2 v2.2 h-8 z" fill={k.pin} stroke={k.ink} strokeWidth=".9" strokeLinejoin="round" />

      {/* left eye */}
      <ellipse cx="38" cy={cy - 1} rx="5.6" ry="6.6" fill="#ffffff" />
      <ellipse cx="39" cy={cy} rx="3.4" ry="4.2" fill={k.ink} />
      <circle cx="40.2" cy={cy - 1.8} r="1.4" fill="#ffffff" />
      <path d={`M32 ${cy - 10} Q38 ${cy - 13} 43.5 ${cy - 10.4}`} fill="none" stroke={k.ink} strokeWidth="2" strokeLinecap="round" />
      {/* the magnifier, the right eye big behind its lens */}
      <path d={`M69.5 ${cy + 7.5} L83 ${cy + 22}`} stroke={k.ink} strokeWidth="7.4" strokeLinecap="round" />
      <path d={`M69.5 ${cy + 7.5} L83 ${cy + 22}`} stroke={k.handle} strokeWidth="4.6" strokeLinecap="round" />
      <circle cx="62" cy={cy - 1} r="12.4" fill="#ffffff" />
      <ellipse cx="62" cy={cy - 1} rx="8" ry="9" fill="#ffffff" />
      <ellipse cx="63.2" cy={cy + 0.4} rx="5.2" ry="6.2" fill={k.ink} />
      <circle cx="65.2" cy={cy - 2.4} r="2.2" fill="#ffffff" /><circle cx="61.4" cy={cy + 3} r="1" fill="#ffffff" />
      <circle cx="62" cy={cy - 1} r="12.4" fill={`url(#dl-${id})`} stroke={k.lens} strokeWidth="3.4" />
      <path d={`M54.6 ${cy - 7} A9 9 0 0 1 60 ${cy - 11}`} fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity=".9" />

      {/* blush and a sure little smile */}
      <ellipse cx="29" cy={cy + 10} rx="4.6" ry="2.6" fill="#ff8f6b" opacity=".55" />
      <path d={`M40 ${cy + 15} Q47 ${cy + 19.5} 53 ${cy + 14}`} fill="none" stroke={k.ink} strokeWidth="2.2" strokeLinecap="round" />

      {gold ? <>
        {/* S medal on a ribbon */}
        <path d="M14 70 L10 86 L15 83.4 L18 88 L21 73 Z" fill="#b8292c" stroke="#5a1010" strokeWidth=".9" strokeLinejoin="round" />
        <circle cx="18" cy="70" r="8.6" fill="#f5cf4a" stroke="#7a520a" strokeWidth="1.6" />
        <circle cx="18" cy="70" r="6" fill="none" stroke="#fff3b8" strokeWidth=".9" />
        <text x="18" y="73.6" fontSize="10" fontWeight="900" fill="#5a3a06" textAnchor="middle" fontFamily="system-ui, sans-serif">S</text>
        <path d="M86 12 l1.8 4.2 4.2 1.8 -4.2 1.8 -1.8 4.2 -1.8 -4.2 -4.2 -1.8 4.2 -1.8z" fill="#fff3b8" />
        <path d="M12 30 l1.3 3 3 1.3 -3 1.3 -1.3 3 -1.3 -3 -3 -1.3 3 -1.3z" fill="#ffe680" />
        <path d="M90 50 l1 2.3 2.3 1 -2.3 1 -1 2.3 -1 -2.3 -2.3 -1 2.3 -1z" fill="#ffffff" />
      </> : <>
        <path d="M13 40 l1.4 3.2 3.2 1.4 -3.2 1.4 -1.4 3.2 -1.4 -3.2 -3.2 -1.4 3.2 -1.4z" fill="#ffd98a" />
        <path d="M88 16 l1 2.3 2.3 1 -2.3 1 -1 2.3 -1 -2.3 -2.3 -1 2.3 -1z" fill="#ffffff" />
      </>}
    </svg>
  );
}
