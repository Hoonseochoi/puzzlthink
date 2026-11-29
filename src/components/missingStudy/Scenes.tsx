// Ending backgrounds: the seaside house at dawn (해송리), the night coast road, the police desk, the study.
// Portrait 100 × 170, cropped to fill.
import { StudyArt } from './StudyArt';

const INK = '#2b2118';

export function SeasideArt({ dim, night, fit }: { dim?: boolean; night?: boolean; fit?: boolean }) {
  return (
    <svg viewBox="0 0 160 100" preserveAspectRatio={fit ? 'xMidYMax slice' : 'xMidYMid slice'} className="block h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="ms-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={night ? '#0e1a33' : dim ? '#6f86a3' : '#ffb98a'} /><stop offset="1" stopColor={night ? '#294a6e' : dim ? '#b9c6d3' : '#ffe3b8'} />
        </linearGradient>
      </defs>
      <rect width="160" height="100" fill="url(#ms-sky)" />
      <circle cx="122" cy={night ? 22 : 52} r={night ? 6 : 13} fill={night ? '#f4ecd0' : '#fff2cf'} opacity={dim ? 0.5 : 0.95} />
      <rect y="56" width="160" height="22" fill={night ? '#183450' : '#3e8fb0'} />
      {[60, 65, 70, 75].map((y) => <path key={y} d={`M0 ${y} Q10 ${y - 1.5} 20 ${y} T40 ${y} T60 ${y} T80 ${y} T100 ${y} T120 ${y} T140 ${y} T160 ${y}`} fill="none" stroke="#d8f0ff" strokeWidth=".6" opacity=".55" />)}
      <path d="M0 74 L160 70 L160 100 L0 100Z" fill={night ? '#3a3a2e' : '#e8d6aa'} />
      {/* pines (해송) */}
      {[[8, 30, 1.6], [26, 38, 1.2], [138, 34, 1.4]].map(([x, y, s]) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
        <path d="M5 30 L5 14" stroke="#5a3b26" strokeWidth="2" /><path d="M5 0 C-4 8 -2 12 5 10 C12 12 14 8 5 0Z M5 7 C-6 15 -2 19 5 17 C12 19 16 15 5 7Z" fill={night ? '#1d3a2c' : '#2f6b4a'} stroke={INK} strokeWidth=".5" />
      </g>)}
      {/* the house */}
      <g transform="translate(52 34)">
        <path d="M0 20 L24 4 L48 20Z" fill="#3a6ea8" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
        <rect x="4" y="20" width="40" height="22" fill="#f6f1e4" stroke={INK} strokeWidth="1" />
        <rect x="9" y="25" width="10" height="8" fill={night ? '#ffd98a' : '#cfe8ff'} stroke={INK} strokeWidth=".6" />
        <rect x="27" y="27" width="9" height="15" fill="#8a5a35" stroke={INK} strokeWidth=".6" />
        <path d="M14 25 L14 33 M9 29 L19 29" stroke={INK} strokeWidth=".5" />
      </g>
      {dim && <rect width="160" height="100" fill="#20304a" opacity=".25" />}
    </svg>
  );
}

export function SceneBg({ bg }: { bg: 'seaside' | 'study' | 'night' | 'police' | 'dawn' }) {
  if (bg === 'study') return <div className="h-full w-full bg-[#2a1f18]"><div className="mx-auto h-full max-w-[560px] opacity-70"><StudyArt lampOn={false} /></div></div>;
  if (bg === 'seaside' || bg === 'dawn') return (
    <div className="relative h-full w-full" style={{ background: bg === 'dawn' ? 'linear-gradient(180deg,#ffd6a8,#ffe9c8 55%,#ffe3b8)' : 'linear-gradient(180deg,#ff9f7a,#ffb98a 45%,#ffe3b8)' }}>
      {[[18, 12], [70, 8], [84, 22]].map(([x, y]) => <span key={x} className="absolute h-3 w-10 rounded-full bg-white/50" style={{ left: `${x}%`, top: `${y}%` }} />)}
      <div className="absolute inset-x-0 bottom-0 h-[62%]"><SeasideArt fit /></div>
    </div>
  );
  if (bg === 'night') return (
    <svg viewBox="0 0 100 170" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" aria-hidden>
      <rect width="100" height="170" fill="#0d1628" />
      {[[10, 14], [30, 30], [70, 18], [88, 40], [52, 8]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r=".7" fill="#fff" opacity=".7" />)}
      <rect y="70" width="100" height="30" fill="#132a44" />
      <path d="M0 120 L100 100 L100 170 L0 170Z" fill="#232a33" />
      <path d="M10 170 L50 104" stroke="#f0c86a" strokeWidth="1" strokeDasharray="4 4" />
      {/* a parked grey wagon, blue lights */}
      <g transform="translate(46 96)"><path d="M0 14 L2 6 C3 3 6 2 10 2 L24 2 C28 2 31 4 33 7 L37 8 C38 10 38 13 37 14Z" fill="#9aa1a8" stroke={INK} strokeWidth=".6" />
        <circle cx="8" cy="15" r="3.4" fill="#222" /><circle cx="30" cy="15" r="3.4" fill="#222" /></g>
      <circle cx="18" cy="100" r="10" fill="#3f8cff" opacity=".25" className="ms-blink" /><circle cx="28" cy="100" r="10" fill="#d0473f" opacity=".22" className="ms-blink" />
    </svg>
  );
  return (
    <svg viewBox="0 0 100 170" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" aria-hidden>
      <rect width="100" height="170" fill="#1d2433" />
      <rect y="0" width="100" height="90" fill="#2a3346" />
      {[10, 34, 58, 82].map((x) => <rect key={x} x={x} y="14" width="14" height="30" fill="#3b4760" />)}
      <rect x="0" y="96" width="100" height="10" fill="#4a3324" />
      <rect y="106" width="100" height="64" fill="#2e2a26" />
      <rect x="20" y="58" width="60" height="10" rx="2" fill="#f4ead6" /><text x="50" y="65" fontSize="5" fontWeight="900" textAnchor="middle" fill={INK}>솔밭경찰서</text>
    </svg>
  );
}
