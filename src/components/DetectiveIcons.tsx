/**
 * 퍼즐 크라임 EP.1 profile icons, all granted on the server (20271215500000_missing_study_rewards.sql,
 * 20271215900000_missing_study_icon_set.sql). One visual language: the detective stone (a PieceStone body with eyes)
 * in noir sepia, red string and evidence-file props, its finery and metal rising with the tier.
 *
 * 사건 (any run, replays count)
 * - pc-clear  수사 종결: finished EP.1 at all, any ending. The stone peeks over a closed manila case file tied with
 *             red string, a red CLOSED stamp and a fingerprint on it.
 * - pc-true   진실의 탐정: reached the TRUE END. An amber stone in a fedora with a puzzle-piece pin, one eye seen
 *             through a magnifier (the original 명탐정 icon of #355).
 * 탐정 등급 (the grade of the member's first, ranked run: a replay already knows the answers). One per member.
 * - pc-c      수습 탐정 · C: a tan stone in a tweed flat cap, a pencil behind the ear and a notepad, big eager eyes.
 * - pc-b      탐정 · B: a grey stone in a grey fedora and a khaki trench coat, magnifier in hand.
 * - pc-a      베테랑 탐정 · A: a slate stone, a black fedora tilted low with its shadow over narrowed eyes, the trench
 *             collar raised, a silver detective badge on the coat, a cool glow.
 * - pc-s      명탐정 · S: the amber detective cast in gold with a laurel and an S medal, and a light sweep.
 *   Each grade carries its letter on a medal in the in-game seal's colours (GRADE_LOOK in missingStudy/Records).
 * 랭킹 (EP.1 ranking; refresh_ms_tops moves them every 5 minutes, revoked when the place is lost)
 * - pc-r1 / pc-r2 / pc-r3 / pc-r10: a detective shield badge in gold / silver / bronze / gunmetal around the amber
 *             detective, the place on a banner; the podium three get a laurel, #1 rays, a ruby crest and a sweep.
 * Drawn in the 100×100 box shared by every stone icon (body centre 58, radius 34: see PieceStone's ICON_BODY).
 */
export type DetectiveTier = 'clear' | 'true' | 'c' | 'b' | 'a' | 's' | 'r1' | 'r2' | 'r3' | 'r10';
/** Every tier, in the order the collection shows them. */
export const DETECTIVE_TIERS: DetectiveTier[] = ['clear', 'true', 'c', 'b', 'a', 's', 'r1', 'r2', 'r3', 'r10'];
export const DETECTIVE_CASE: DetectiveTier[] = ['clear', 'true'];
export const DETECTIVE_GRADES: DetectiveTier[] = ['c', 'b', 'a', 's'];
export const DETECTIVE_RANKS: DetectiveTier[] = ['r1', 'r2', 'r3', 'r10'];
export const isDetectiveTier = (s: string): s is DetectiveTier => (DETECTIVE_TIERS as string[]).includes(s);

/** The Icons message key of a tier's name. */
export const detectiveNameKey = (tier: DetectiveTier) => `detective_${tier}`;

export function DetectiveStone({ id, name, size, tier }: { id: string; name: string; size: number; tier: DetectiveTier }) {
  if (tier === 'true' || tier === 's') return <ClassicDetective id={id} name={name} size={size} tier={tier} />;
  if (tier === 'clear') return <CaseFileStone id={id} name={name} size={size} />;
  if (tier === 'c' || tier === 'b' || tier === 'a') return <GradeDetective id={id} name={name} size={size} tier={tier} />;
  return <RankShield id={id} name={name} size={size} place={tier} />;
}

const CY = 58, R = 34;
const sparkle = (x: number, y: number, s: number, fill: string, opacity = 1) => (
  <path d={`M${x} ${y - s} L${x + s * 0.3} ${y - s * 0.3} L${x + s} ${y} L${x + s * 0.3} ${y + s * 0.3} L${x} ${y + s} L${x - s * 0.3} ${y + s * 0.3} L${x - s} ${y} L${x - s * 0.3} ${y - s * 0.3} Z`} fill={fill} opacity={opacity} />
);

/** The light that runs across a gold icon now and then (still under reduced motion). */
const SHINE_CSS = `.pc-sweep{animation:pc-sweep 4.6s cubic-bezier(.5,0,.3,1) infinite}
@keyframes pc-sweep{0%{transform:translateX(-80px)}36%,100%{transform:translateX(130px)}}
.pc-glint{animation:pc-glint 4.6s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
@keyframes pc-glint{0%,30%{opacity:0;transform:scale(.3) rotate(0)}40%{opacity:1;transform:scale(1) rotate(45deg)}55%,100%{opacity:0;transform:scale(.3) rotate(90deg)}}
@media (prefers-reduced-motion:reduce){.pc-sweep{animation:none;opacity:0}.pc-glint{animation:none;opacity:.85}}`;
function Sweep({ id, clip }: { id: string; clip: string }) {
  return (
    <g clipPath={`url(#${clip})`} style={{ mixBlendMode: 'screen' }}>
      <defs>
        <linearGradient id={`sw-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" /><stop offset=".5" stopColor="#ffffff" stopOpacity=".75" /><stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect className="pc-sweep" x="0" y="-10" width="22" height="120" fill={`url(#sw-${id})`} transform="skewX(-20)" />
    </g>
  );
}

// ─── the fedora, shared by every detective ───────────────────────────────────────────────────────────────────────
function Fedora({ id, hat, band, ink, pin, transform }: { id: string; hat: [string, string]; band: string; ink: string; pin?: string; transform?: string }) {
  return (
    <g transform={transform}>
      <defs>
        <linearGradient id={`fh-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={hat[0]} /><stop offset="100%" stopColor={hat[1]} /></linearGradient>
      </defs>
      <ellipse cx="50" cy="31" rx="36" ry="6.4" fill={`url(#fh-${id})`} stroke={ink} strokeWidth="1.6" />
      <path d="M29 30 C29 18 33 11 42 10 C46 9.6 48 12.4 50 12.4 C52 12.4 54 9.6 58 10 C67 11 71 18 71 30 Z" fill={`url(#fh-${id})`} stroke={ink} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M29.6 24 C40 26.4 60 26.4 70.4 24 L71 30 C60 32.4 40 32.4 29 30 Z" fill={band} stroke={ink} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M38 14 C40 12.4 43 12 45 12.6" fill="none" stroke="#ffffff" strokeOpacity=".35" strokeWidth="1.6" strokeLinecap="round" />
      {pin && <path d="M58.5 23.6 h2.4 a1.6 1.6 0 1 1 3.2 0 h2.4 v2.4 a1.6 1.6 0 1 0 0 3.2 v2.2 h-8 z" fill={pin} stroke={ink} strokeWidth=".9" strokeLinejoin="round" />}
    </g>
  );
}

/** A grade medal on a ribbon, bottom left: the letter in the in-game seal's colours. */
function GradeMedal({ letter, fill, ring, ink, ribbon, x = 18, y = 72 }: { letter: string; fill: string; ring: string; ink: string; ribbon: string; x?: number; y?: number }) {
  return (
    <g>
      <path d={`M${x - 4} ${y} L${x - 8} ${y + 16} L${x - 3} ${y + 13.4} L${x} ${y + 18} L${x + 3} ${y + 3}`} fill={ribbon} stroke="rgba(0,0,0,.45)" strokeWidth=".9" strokeLinejoin="round" />
      <circle cx={x} cy={y} r="9" fill={fill} stroke={ring} strokeWidth="1.8" />
      <circle cx={x} cy={y} r="6.3" fill="none" stroke={ring} strokeOpacity=".55" strokeWidth=".8" strokeDasharray="1.6 1.2" />
      <text x={x} y={y + 3.9} fontSize="11" fontWeight="900" fill={ink} textAnchor="middle" fontFamily="Georgia, 'Times New Roman', serif">{letter}</text>
    </g>
  );
}

// ─── 수습 탐정 C · 탐정 B · 베테랑 탐정 A ───────────────────────────────────────────────────────────────────────────
type GradeLook = {
  body: [string, string, string]; rim: string; ink: string; glow?: string;
  medal: { fill: string; ring: string; ink: string; ribbon: string };
};
const GRADE_LOOKS: Record<'c' | 'b' | 'a', GradeLook> = {
  c: { body: ['#fbf4e6', '#dcc7a4', '#8d7553'], rim: '#5e4a30', ink: '#2e2216',
    medal: { fill: '#d8c8b4', ring: '#7a6a54', ink: '#3a2c22', ribbon: '#8a5a2a' } },
  b: { body: ['#f7f8fa', '#c6ccd6', '#6d7686'], rim: '#434b5a', ink: '#1d222c', glow: '#bfe9d2',
    medal: { fill: '#8fe0b8', ring: '#2f9e6a', ink: '#0c3a24', ribbon: '#1f6e4a' } },
  a: { body: ['#e4eaf4', '#7f8ca6', '#262d3d'], rim: '#141925', ink: '#0d1018', glow: '#9fc4ff',
    medal: { fill: '#9fc4ff', ring: '#d9e2f0', ink: '#0f2456', ribbon: '#2f62d8' } },
};

function GradeDetective({ id, name, size, tier }: { id: string; name: string; size: number; tier: 'c' | 'b' | 'a' }) {
  const k = GRADE_LOOKS[tier];
  const clip = `gc-${id}`;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <radialGradient id={`gb-${id}`} cx="36%" cy="30%" r="80%">
          <stop offset="0%" stopColor={k.body[0]} /><stop offset="55%" stopColor={k.body[1]} /><stop offset="100%" stopColor={k.body[2]} />
        </radialGradient>
        {k.glow && <radialGradient id={`gg-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={k.glow} stopOpacity={tier === 'a' ? '.75' : '.45'} /><stop offset="100%" stopColor={k.glow} stopOpacity="0" />
        </radialGradient>}
        <linearGradient id={`gs-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#000000" stopOpacity=".62" /><stop offset="100%" stopColor="#000000" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`gl-${id}`} cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity=".55" /><stop offset="100%" stopColor="#bfe6ff" stopOpacity=".18" />
        </radialGradient>
        <clipPath id={clip}><circle cx="50" cy={CY} r={R} /></clipPath>
      </defs>
      {k.glow && <circle cx="50" cy={CY} r="48" fill={`url(#gg-${id})`} />}
      {/* A: the raised trench collar stands out past the body */}
      {tier === 'a' && <g fill="#3b4150" stroke={k.ink} strokeWidth="1.3" strokeLinejoin="round">
        <path d={`M17 ${CY + 2} L29 ${CY + 19} L40 ${CY + 22} L27 ${CY + 6} Z`} />
        <path d={`M83 ${CY + 2} L71 ${CY + 19} L60 ${CY + 22} L73 ${CY + 6} Z`} />
      </g>}
      <ellipse cx="50" cy={CY + R - 1} rx={R * 0.78} ry="4" fill="rgba(0,0,0,.22)" />
      <circle cx="50" cy={CY} r={R} fill={`url(#gb-${id})`} stroke={k.rim} strokeWidth="2" />
      <ellipse cx="36" cy={CY - 17} rx="8" ry="3.6" fill="#ffffff" opacity={tier === 'a' ? '.3' : '.55'} transform={`rotate(-30 36 ${CY - 17})`} />

      {/* the coat (B, A): trench over a shirt and tie, clipped to the body */}
      {tier !== 'c' && <g clipPath={`url(#${clip})`}>
        <path d={`M8 ${CY + 15} Q50 ${CY + 22} 92 ${CY + 15} L92 100 L8 100 Z`} fill={tier === 'a' ? '#3b4150' : '#c29a5e'} stroke={k.ink} strokeWidth="1.4" />
        <path d={`M42 ${CY + 18} L50 ${CY + 36} L58 ${CY + 18} Z`} fill="#f4efe6" />
        <path d={`M48.4 ${CY + 19.5} L51.6 ${CY + 19.5} L52.6 ${CY + 30} L50 ${CY + 33.5} L47.4 ${CY + 30} Z`} fill={tier === 'a' ? '#8a1c24' : '#b8292c'} />
        <g fill={tier === 'a' ? '#2c313d' : '#a8834c'} stroke={k.ink} strokeWidth="1.2" strokeLinejoin="round">
          <path d={`M42 ${CY + 18} L50 ${CY + 36} L38 ${CY + 27} L31 ${CY + 16} Z`} />
          <path d={`M58 ${CY + 18} L50 ${CY + 36} L62 ${CY + 27} L69 ${CY + 16} Z`} />
        </g>
        <circle cx="40" cy={CY + 30} r="1.3" fill={k.ink} /><circle cx="60" cy={CY + 30} r="1.3" fill={k.ink} />
      </g>}

      {tier === 'c' && <>
        {/* tweed flat cap: a soft crown and a short brim, a button on top */}
        <path d="M22 34 C20 20 34 11 52 11 C68 11 79 19 78 31 C70 28 36 28 22 34 Z" fill="#7a6a4a" stroke={k.ink} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M30 18 C40 14 58 13 70 18 M26 25 C40 20 60 19 75 24" fill="none" stroke="#a8946a" strokeWidth="1.1" strokeDasharray="2.2 1.6" />
        <path d="M18 35 C24 29 40 28 50 30 C42 34 30 37 18 35 Z" fill="#5e5034" stroke={k.ink} strokeWidth="1.5" strokeLinejoin="round" />
        <circle cx="52" cy="11.6" r="2" fill="#5e5034" stroke={k.ink} strokeWidth="1" />
        {/* a pencil behind the ear */}
        <g transform="rotate(38 80 38)">
          <rect x="72" y="35.5" width="17" height="5" rx="1" fill="#f2c53d" stroke={k.ink} strokeWidth="1" />
          <path d="M89 35.5 L94 38 L89 40.5 Z" fill="#f1d9b0" stroke={k.ink} strokeWidth="1" strokeLinejoin="round" />
          <rect x="70" y="35.5" width="3" height="5" fill="#e88a8a" stroke={k.ink} strokeWidth="1" />
        </g>
        {/* big eager eyes, eyebrows up */}
        <ellipse cx="39" cy={CY - 1} rx="6.4" ry="7.4" fill="#ffffff" stroke={k.ink} strokeOpacity=".15" />
        <ellipse cx="61" cy={CY - 1} rx="6.4" ry="7.4" fill="#ffffff" stroke={k.ink} strokeOpacity=".15" />
        <ellipse cx="40" cy={CY} rx="3.8" ry="4.7" fill={k.ink} /><ellipse cx="62" cy={CY} rx="3.8" ry="4.7" fill={k.ink} />
        <circle cx="41.4" cy={CY - 1.8} r="1.6" fill="#ffffff" /><circle cx="63.4" cy={CY - 1.8} r="1.6" fill="#ffffff" />
        <path d={`M32 ${CY - 12} Q38 ${CY - 15.5} 44 ${CY - 12.6}`} fill="none" stroke={k.ink} strokeWidth="2" strokeLinecap="round" />
        <path d={`M56 ${CY - 12.6} Q62 ${CY - 15.5} 68 ${CY - 12}`} fill="none" stroke={k.ink} strokeWidth="2" strokeLinecap="round" />
        <ellipse cx="29" cy={CY + 10} rx="4.4" ry="2.5" fill="#ff8f6b" opacity=".55" /><ellipse cx="71" cy={CY + 10} rx="4.4" ry="2.5" fill="#ff8f6b" opacity=".55" />
        <path d={`M45 ${CY + 13} Q50 ${CY + 18} 55 ${CY + 13} Z`} fill="#7a2a20" stroke={k.ink} strokeWidth="1.4" strokeLinejoin="round" />
        {/* the notepad, held up */}
        <g transform={`rotate(10 72 ${CY + 24})`}>
          <rect x="62" y={CY + 13} width="19" height="23" rx="2" fill="#fffdf6" stroke={k.ink} strokeWidth="1.4" />
          {[0, 1, 2].map((i) => <path key={i} d={`M65 ${CY + 21 + i * 4.6} h13`} stroke="#7fa6d9" strokeWidth="1.1" />)}
          {[0, 1, 2, 3].map((i) => <circle key={i} cx={65.5 + i * 4} cy={CY + 13.4} r="1.3" fill="none" stroke={k.ink} strokeWidth="1" />)}
          <path d={`M65 ${CY + 20} l3 -2 3 2`} fill="none" stroke="#b8292c" strokeWidth="1.1" strokeLinecap="round" />
        </g>
      </>}

      {tier === 'b' && <>
        <Fedora id={id} hat={['#8a909c', '#4e5460']} band="#1d222c" ink={k.ink} />
        {/* left eye, the right big behind the magnifier */}
        <ellipse cx="38" cy={CY - 1} rx="5.6" ry="6.6" fill="#ffffff" />
        <ellipse cx="39" cy={CY} rx="3.4" ry="4.2" fill={k.ink} />
        <circle cx="40.2" cy={CY - 1.8} r="1.4" fill="#ffffff" />
        <path d={`M32 ${CY - 10} Q38 ${CY - 13} 43.5 ${CY - 10.4}`} fill="none" stroke={k.ink} strokeWidth="2" strokeLinecap="round" />
        <path d={`M69.5 ${CY + 7.5} L83 ${CY + 22}`} stroke={k.ink} strokeWidth="7.4" strokeLinecap="round" />
        <path d={`M69.5 ${CY + 7.5} L83 ${CY + 22}`} stroke="#5a3a1e" strokeWidth="4.6" strokeLinecap="round" />
        <circle cx="62" cy={CY - 1} r="12.4" fill="#ffffff" />
        <ellipse cx="63.2" cy={CY + 0.4} rx="5.2" ry="6.2" fill={k.ink} />
        <circle cx="65.2" cy={CY - 2.4} r="2.2" fill="#ffffff" /><circle cx="61.4" cy={CY + 3} r="1" fill="#ffffff" />
        <circle cx="62" cy={CY - 1} r="12.4" fill={`url(#gl-${id})`} stroke="#c8931a" strokeWidth="3.4" />
        <path d={`M54.6 ${CY - 7} A9 9 0 0 1 60 ${CY - 11}`} fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity=".9" />
        <ellipse cx="29" cy={CY + 10} rx="4.4" ry="2.5" fill="#ff8f6b" opacity=".45" />
        <path d={`M40 ${CY + 14} Q46 ${CY + 18} 52 ${CY + 13.6}`} fill="none" stroke={k.ink} strokeWidth="2.2" strokeLinecap="round" />
      </>}

      {tier === 'a' && <>
        {/* the brim's shadow over the eyes */}
        <g clipPath={`url(#${clip})`}><rect x="10" y={CY - R} width="80" height="30" fill={`url(#gs-${id})`} /></g>
        <Fedora id={id} hat={['#3a3f4a', '#0c0e13']} band="#c9d1dd" ink={k.ink} transform="rotate(-9 50 34) translate(0 3)" />
        {/* narrowed eyes with a glint, brows down */}
        <path d={`M30.5 ${CY - 1} Q38 ${CY - 7.5} 45 ${CY - 2.2} Q38 ${CY + 3.2} 30.5 ${CY - 1} Z`} fill="#ffffff" />
        <path d={`M55 ${CY - 2.2} Q62 ${CY - 7.5} 69.5 ${CY - 1} Q62 ${CY + 3.2} 55 ${CY - 2.2} Z`} fill="#ffffff" />
        <circle cx="39" cy={CY - 1.6} r="3.1" fill={k.ink} /><circle cx="61" cy={CY - 1.6} r="3.1" fill={k.ink} />
        <circle cx="40" cy={CY - 2.6} r="1.1" fill="#ffffff" /><circle cx="62" cy={CY - 2.6} r="1.1" fill="#ffffff" />
        <path d={`M30 ${CY - 9.4} L45 ${CY - 6.2}`} stroke={k.ink} strokeWidth="2.6" strokeLinecap="round" />
        <path d={`M55 ${CY - 6.2} L70 ${CY - 9.4}`} stroke={k.ink} strokeWidth="2.6" strokeLinecap="round" />
        {/* a sure half smile */}
        <path d={`M44 ${CY + 12.5} Q51 ${CY + 15} 57 ${CY + 10.4}`} fill="none" stroke={k.ink} strokeWidth="2.2" strokeLinecap="round" />
        {/* the silver detective badge on the coat */}
        <g transform={`translate(66 ${CY + 24})`}>
          <path d="M0 -7.4 L5.6 -5 L5.6 0.6 Q5.6 5.4 0 8 Q-5.6 5.4 -5.6 0.6 L-5.6 -5 Z" fill="#e6ebf2" stroke="#6d7686" strokeWidth="1.1" strokeLinejoin="round" />
          <path d="M0 -3.6 l1.1 2.2 2.4 .3 -1.8 1.6 .5 2.4 -2.2 -1.2 -2.2 1.2 .5 -2.4 -1.8 -1.6 2.4 -.3z" fill="#2f62d8" />
        </g>
        {sparkle(88, 18, 4.2, '#d9e8ff')}
        {sparkle(11, 40, 3, '#9fc4ff', 0.9)}
      </>}

      <GradeMedal letter={tier.toUpperCase()} {...k.medal} />
      {tier === 'b' && sparkle(87, 16, 3, '#ffffff', 0.9)}
    </svg>
  );
}

// ─── 수사 종결 ────────────────────────────────────────────────────────────────────────────────────────────────────
function CaseFileStone({ id, name, size }: { id: string; name: string; size: number }) {
  const ink = '#2b1a0c';
  const cy = 47, r = 30;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <radialGradient id={`cb-${id}`} cx="36%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#fff6e4" /><stop offset="55%" stopColor="#e6c98f" /><stop offset="100%" stopColor="#9a7440" />
        </radialGradient>
        <linearGradient id={`cf-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f6dfa6" /><stop offset="100%" stopColor="#d6ac5e" />
        </linearGradient>
      </defs>
      {/* the folder's back cover and tab, behind the stone */}
      <g transform="rotate(-5 50 74)">
        <path d="M9 52 L9 46 Q9 43 12 43 L34 43 L38 48 L90 48 Q92 48 92 50 L92 94 L9 94 Z" fill="#c79a4e" stroke={ink} strokeWidth="1.6" strokeLinejoin="round" />
        <text x="21.5" y="47.6" fontSize="4.6" fontWeight="900" fill="#5a3a12" fontFamily="system-ui, sans-serif" textAnchor="middle">EP.1</text>
      </g>
      {/* the detective peeking over it */}
      <circle cx="50" cy={cy} r={r} fill={`url(#cb-${id})`} stroke="#6b4a1e" strokeWidth="2" />
      <ellipse cx="38" cy={cy - 15} rx="7" ry="3.2" fill="#ffffff" opacity=".55" transform={`rotate(-30 38 ${cy - 15})`} />
      <Fedora id={id} hat={['#5a4a3e', '#2a2018']} band="#b8292c" ink={ink} transform="translate(50 22) scale(.82) translate(-50 -31)" />
      <ellipse cx="40" cy={cy + 6} rx="5" ry="6" fill="#ffffff" /><ellipse cx="60" cy={cy + 6} rx="5" ry="6" fill="#ffffff" />
      <ellipse cx="41.6" cy={cy + 8} rx="3" ry="3.8" fill={ink} /><ellipse cx="61.6" cy={cy + 8} rx="3" ry="3.8" fill={ink} />
      <circle cx="42.6" cy={cy + 6.6} r="1.2" fill="#ffffff" /><circle cx="62.6" cy={cy + 6.6} r="1.2" fill="#ffffff" />
      {/* the front cover, tied with red string */}
      <g transform="rotate(-5 50 74)">
        <path d="M7 60 Q7 57 10 57 L90 57 Q93 57 93 60 L93 93 Q93 96 90 96 L10 96 Q7 96 7 93 Z" fill={`url(#cf-${id})`} stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M11 61 L89 61" stroke="#ffffff" strokeOpacity=".45" strokeWidth="1.2" />
        {/* little hands over the edge */}
        <ellipse cx="33" cy="58" rx="5" ry="3.6" fill="#e6c98f" stroke="#6b4a1e" strokeWidth="1.4" />
        <ellipse cx="67" cy="58" rx="5" ry="3.6" fill="#e6c98f" stroke="#6b4a1e" strokeWidth="1.4" />
        {/* fingerprint */}
        <g fill="none" stroke="#8a6a36" strokeOpacity=".55" strokeWidth=".9">
          {[2.4, 4.4, 6.4, 8.4].map((rr) => <path key={rr} d={`M${76 - rr} ${84} a${rr} ${rr * 1.2} 0 1 1 ${rr * 2} 0`} />)}
        </g>
        {/* CLOSED stamp */}
        <g transform="rotate(-8 40 80)">
          <rect x="18" y="72.5" width="44" height="15" rx="2.4" fill="rgba(184,41,44,.08)" stroke="#b8292c" strokeWidth="2.2" />
          <text x="40" y="83.6" fontSize="9" fontWeight="900" letterSpacing=".8" fill="#b8292c" textAnchor="middle" fontFamily="system-ui, sans-serif">CLOSED</text>
        </g>
        {/* red string between two pins */}
        <path d="M12 66 Q50 76 88 65" fill="none" stroke="#c8262c" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="12" cy="66" r="2.6" fill="#e03a3a" stroke="#5a1010" strokeWidth=".9" /><circle cx="88" cy="65" r="2.6" fill="#e03a3a" stroke="#5a1010" strokeWidth=".9" />
      </g>
      {/* paperclip */}
      <path d="M82 50 L82 64 Q82 68 85.5 68 Q89 68 89 64 L89 48 Q89 45.4 86.6 45.4 Q84.2 45.4 84.2 48 L84.2 62" fill="none" stroke="#8d96a5" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

// ─── 랭킹 1위 · 2위 · 3위 · TOP 10 ────────────────────────────────────────────────────────────────────────────────
type RankPlace = 'r1' | 'r2' | 'r3' | 'r10';
type Metal = { m: [string, string, string, string]; line: string; enamel: [string, string]; banner: string; text: string; glow: string };
const RANK_METALS: Record<RankPlace, Metal> = {
  r1: { m: ['#fff6c8', '#f5cf4a', '#b8860b', '#6e4a06'], line: '#4a3004', enamel: ['#8a1a26', '#2a0509'], banner: '#b8292c', text: '#fff3b8', glow: '#ffd76a' },
  r2: { m: ['#ffffff', '#dde2ea', '#8d96a5', '#4a5262'], line: '#2e343f', enamel: ['#24366a', '#0a1022'], banner: '#2c3e70', text: '#ffffff', glow: '#cfe0ff' },
  r3: { m: ['#ffe4c8', '#dc9c5c', '#9a5a24', '#5a2e0c'], line: '#3e1f08', enamel: ['#4a2c1a', '#150b05'], banner: '#7a3e18', text: '#ffe4c8', glow: '#ffbf8a' },
  r10: { m: ['#eef2f6', '#a3aebd', '#5a6576', '#262c36'], line: '#161a21', enamel: ['#2c3644', '#0c1016'], banner: '#3a4656', text: '#eef2f6', glow: '' },
};
const SHIELD = 'M50 5 L57 11 L79 11 Q87 11 87 19 L87 45 Q87 73 50 95 Q13 73 13 45 L13 19 Q13 11 21 11 L43 11 Z';
const LAUREL = (cx: number, cy: number, rr: number, degs: number[], fill: string, line: string, leaf = 1) => degs.map((deg) => {
  const left = deg > 90, a = (deg * Math.PI) / 180;
  const x = (cx + Math.cos(a) * rr).toFixed(2), y = (cy + Math.sin(a) * rr).toFixed(2);
  const rot = left ? deg + 90 + 35 : deg - 90 - 35;
  return <path key={deg} d={`M0 0 Q${4.8 * leaf} ${-3.6 * leaf} ${9.6 * leaf} 0 Q${4.8 * leaf} ${3.6 * leaf} 0 0 Z`} fill={fill} stroke={line} strokeWidth=".7" transform={`translate(${x} ${y}) rotate(${rot})`} />;
});

function RankShield({ id, name, size, place }: { id: string; name: string; size: number; place: RankPlace }) {
  const k = RANK_METALS[place];
  const top = place !== 'r10', first = place === 'r1';
  const metal = `url(#rm-${id})`;
  const label = place === 'r10' ? 'TOP 10' : place.slice(1);
  const by = 79;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        {first && <style>{SHINE_CSS}</style>}
        <linearGradient id={`rm-${id}`} gradientUnits="userSpaceOnUse" x1="20" y1="4" x2="80" y2="96">
          <stop offset="0" stopColor={k.m[0]} /><stop offset=".35" stopColor={k.m[1]} /><stop offset=".7" stopColor={k.m[2]} /><stop offset="1" stopColor={k.m[3]} />
        </linearGradient>
        <radialGradient id={`re-${id}`} cx="45%" cy="30%" r="75%">
          <stop offset="0" stopColor={k.enamel[0]} /><stop offset="1" stopColor={k.enamel[1]} />
        </radialGradient>
        {k.glow && <radialGradient id={`rg-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="30%" stopColor={k.glow} stopOpacity={first ? '.7' : '.4'} /><stop offset="100%" stopColor={k.glow} stopOpacity="0" />
        </radialGradient>}
        <radialGradient id={`rb-${id}`} cx="36%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#fff1d6" /><stop offset="55%" stopColor="#e8b055" /><stop offset="100%" stopColor="#9a6220" />
        </radialGradient>
        <radialGradient id={`rl-${id}`} cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity=".55" /><stop offset="100%" stopColor="#bfe6ff" stopOpacity=".18" />
        </radialGradient>
        <clipPath id={`rc-${id}`}><path d={SHIELD} /></clipPath>
      </defs>
      {k.glow && <circle cx="50" cy="50" r="50" fill={`url(#rg-${id})`} />}
      {/* #1: rays */}
      {first && <path d={Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8 + 0.2; const p = (rr: number, d: number) => `${(50 + rr * Math.cos(a + d)).toFixed(1)} ${(50 + rr * Math.sin(a + d)).toFixed(1)}`; return `M${p(30, -0.05)}L${p(52, 0)}L${p(30, 0.05)}Z`; }).join('')} fill="#ffd76a" opacity=".6" />}
      {/* the podium three: a laurel round the shield */}
      {top && <g>
        <path d="M30 92 A46 46 0 0 1 6 40" fill="none" stroke={k.line} strokeWidth="1.3" strokeLinecap="round" />
        <path d="M70 92 A46 46 0 0 0 94 40" fill="none" stroke={k.line} strokeWidth="1.3" strokeLinecap="round" />
        {LAUREL(50, 54, 44, [112, 128, 144, 160, 176, 68, 52, 36, 20, 4], k.m[1], k.line, 1.05)}
      </g>}
      {/* the shield: metal, an enamel field */}
      <path d={SHIELD} transform="translate(0 2.4)" fill="rgba(0,0,0,.3)" />
      <path d={SHIELD} fill={metal} stroke={k.line} strokeWidth="1.8" strokeLinejoin="round" />
      <path d={SHIELD} transform="translate(50 49) scale(.82) translate(-50 -49)" fill={`url(#re-${id})`} stroke={k.line} strokeWidth="1.6" strokeLinejoin="round" />
      <path d={SHIELD} transform="translate(50 49) scale(.91) translate(-50 -49)" fill="none" stroke="#ffffff" strokeOpacity=".35" strokeWidth=".8" />
      {/* the amber detective inside */}
      <g transform="translate(50 47) scale(.56) translate(-50 -58)">
        <circle cx="50" cy="58" r="34" fill={`url(#rb-${id})`} stroke="#6b4216" strokeWidth="2.4" />
        <ellipse cx="36" cy="41" rx="8" ry="3.6" fill="#ffffff" opacity=".55" transform="rotate(-30 36 41)" />
        <Fedora id={id} hat={['#2c2f3a', '#0e1016']} band={k.m[1]} ink="#14100a" />
        <ellipse cx="38" cy="57" rx="5.6" ry="6.6" fill="#ffffff" />
        <ellipse cx="39" cy="58" rx="3.4" ry="4.2" fill="#2b1a0c" />
        <circle cx="40.2" cy="56.2" r="1.4" fill="#ffffff" />
        <path d="M69.5 65.5 L81 78" stroke="#14100a" strokeWidth="8" strokeLinecap="round" />
        <path d="M69.5 65.5 L81 78" stroke="#8a5a2a" strokeWidth="5" strokeLinecap="round" />
        <circle cx="62" cy="57" r="12.4" fill="#ffffff" />
        <ellipse cx="63.2" cy="58.4" rx="5.2" ry="6.2" fill="#2b1a0c" />
        <circle cx="65.2" cy="55.6" r="2.2" fill="#ffffff" />
        <circle cx="62" cy="57" r="12.4" fill={`url(#rl-${id})`} stroke={k.m[1]} strokeWidth="3.8" />
        <path d="M40 73 Q47 77.5 53 72" fill="none" stroke="#2b1a0c" strokeWidth="2.4" strokeLinecap="round" />
      </g>
      {first && <Sweep id={id} clip={`rc-${id}`} />}
      {/* crest at the peak */}
      {first
        ? <><path d="M50 0 L55 6 L50 12 L45 6 Z" fill="#e5484d" stroke={k.line} strokeWidth="1.2" strokeLinejoin="round" /><path d="M50 1.6 L52.2 4.6 L50 6 L47.8 4.6 Z" fill="#ffffff" opacity=".75" /></>
        : <circle cx="50" cy="7" r="3.2" fill={metal} stroke={k.line} strokeWidth="1.1" />}
      {/* the banner with the place */}
      <path d={`M3 ${by + 1} L12 ${by - 4} L12 ${by + 10} L3 ${by + 14} L7 ${by + 7} Z`} fill={k.line} />
      <path d={`M97 ${by + 1} L88 ${by - 4} L88 ${by + 10} L97 ${by + 14} L93 ${by + 7} Z`} fill={k.line} />
      <path d={`M10 ${by - 5} Q50 ${by - 10} 90 ${by - 5} L90 ${by + 9} Q50 ${by + 4} 10 ${by + 9} Z`} fill={k.banner} stroke={k.line} strokeWidth="1.4" strokeLinejoin="round" />
      <text x="50" y={by + (place === 'r10' ? 4.4 : 5.4)} textAnchor="middle" fontSize={place === 'r10' ? 10 : 13} fontWeight="900" letterSpacing={place === 'r10' ? 1.2 : 0}
        fontFamily="Georgia, 'Times New Roman', serif" fill={k.text}>{label}</text>
      {first && <>
        <g className="pc-glint">{sparkle(84, 14, 5, '#ffffff')}</g>
        {sparkle(14, 24, 3.2, '#fff3b8', 0.95)}
      </>}
      {place === 'r2' && sparkle(85, 15, 3.4, '#ffffff', 0.9)}
    </svg>
  );
}

// ─── 진실의 탐정 (TRUE END) · 명탐정 · S ──────────────────────────────────────────────────────────────────────────
type Look = { body: [string, string, string]; rim: string; hat: [string, string]; band: string; pin: string; lens: string; handle: string; ink: string };
const LOOKS: Record<'true' | 's', Look> = {
  true: { body: ['#fff1d6', '#e8b055', '#9a6220'], rim: '#6b4216', hat: ['#6a4a32', '#3a2618'], band: '#b8292c', pin: '#ffd98a', lens: '#7a5530', handle: '#8a5a2a', ink: '#2b1a0c' },
  s: { body: ['#fffbe6', '#f5cf4a', '#a8740c'], rim: '#7a520a', hat: ['#2c3550', '#151a2c'], band: '#f2c53d', pin: '#fff3b8', lens: '#c8931a', handle: '#6a4a10', ink: '#2a1d05' },
};

function ClassicDetective({ id, name, size, tier }: { id: string; name: string; size: number; tier: 'true' | 's' }) {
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
        <clipPath id={`dc-${id}`}><circle cx="50" cy={cy} r={r} /></clipPath>
        {gold && <style>{SHINE_CSS}</style>}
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
      {gold && <Sweep id={id} clip={`dc-${id}`} />}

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
        <path className="pc-glint" d="M86 12 l1.8 4.2 4.2 1.8 -4.2 1.8 -1.8 4.2 -1.8 -4.2 -4.2 -1.8 4.2 -1.8z" fill="#fff3b8" />
        <path d="M12 30 l1.3 3 3 1.3 -3 1.3 -1.3 3 -1.3 -3 -3 -1.3 3 -1.3z" fill="#ffe680" />
        <path d="M90 50 l1 2.3 2.3 1 -2.3 1 -1 2.3 -1 -2.3 -2.3 -1 2.3 -1z" fill="#ffffff" />
      </> : <>
        <path d="M13 40 l1.4 3.2 3.2 1.4 -3.2 1.4 -1.4 3.2 -1.4 -3.2 -3.2 -1.4 3.2 -1.4z" fill="#ffd98a" />
        <path d="M88 16 l1 2.3 2.3 1 -2.3 1 -1 2.3 -1 -2.3 -2.3 -1 2.3 -1z" fill="#ffffff" />
      </>}
    </svg>
  );
}
