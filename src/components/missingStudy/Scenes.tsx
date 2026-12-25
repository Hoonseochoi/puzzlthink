// Ending backgrounds: the seaside house at dawn (해송리), the night coast road, the police desk, the study.
// Portrait 100 × 170, cropped to fill.
import { StudyArt } from './StudyArt';
import { Pic, SCENE } from './Art';
import { say } from '@/lib/missingStudy/say';
import { Art3 } from '../sleepless/Art3';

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

type Bg = 'seaside' | 'study' | 'night' | 'police' | 'dawn';

/** An ending background: the illustration (the study dimmed), or the code-drawn scene if it fails to load. EP.2's scenes
 *  are `m-<picture>`: its room pictures under public/puzzle-mansion/bg. */
export function SceneBg({ bg }: { bg: Bg | `m-${string}` | `s-${string}` | `pc-${string}` }) {
  if (bg.startsWith('pc-')) {
    // EP.3 v8 is built while its pictures are still being drawn: a missing one leaves the dark room, not a broken image.
    return <div className="h-full w-full bg-[#0b0e16]"><Art3 src={`/puzzle-contest/${bg.slice(3)}.webp`} className="h-full w-full object-cover" fallback={null} /></div>;
  }
  if (bg.startsWith('s-')) {
    // eslint-disable-next-line @next/next/no-img-element -- a fixed webp under public/
    return <div className="h-full w-full bg-[#070b14]"><img src={`/sleepless/${bg.slice(2)}.webp`} alt="" className="h-full w-full object-cover" style={{ filter: 'brightness(.62)' }} /></div>;
  }
  if (bg.startsWith('m-')) {
    // eslint-disable-next-line @next/next/no-img-element -- a fixed webp under public/
    return <div className="h-full w-full bg-[#15110d]"><img src={`/puzzle-mansion/bg/${bg.slice(2)}.webp`} alt="" className="h-full w-full object-cover" style={{ filter: 'brightness(.62)' }} /></div>;
  }
  return <Ep1SceneBg bg={bg as Bg} />;
}

function Ep1SceneBg({ bg }: { bg: Bg }) {
  return <div className="h-full w-full bg-[#140f0b]"><Pic src={SCENE[bg]} eager fallback={<SceneBgSvg bg={bg} />} className="h-full w-full object-cover" style={bg === 'study' ? { filter: 'brightness(.55)' } : undefined} /></div>;
}

function SceneBgSvg({ bg }: { bg: Bg }) {
  if (bg === 'study') return <div className="h-full w-full bg-[#2a1f18]"><div className="mx-auto h-full max-w-[560px] opacity-70"><StudyArt lampOn={false} /></div></div>;
  if (bg === 'seaside' || bg === 'dawn') return (
    <div className="relative h-full w-full" style={{ background: bg === 'dawn' ? 'linear-gradient(180deg,#ffd6a8,#ffe9c8 55%,#ffe3b8)' : 'linear-gradient(180deg,#ff9f7a,#ffb98a 45%,#ffe3b8)' }}>
      {[[18, 12], [70, 8], [84, 22]].map(([x, y]) => <span key={x} className="absolute h-3 w-10 rounded-full bg-white/50" style={{ left: `${x}%`, top: `${y}%` }} />)}
      <div className="absolute inset-x-0 bottom-0 h-[62%]" style={{ maskImage: 'linear-gradient(180deg,transparent,#000 22%)', WebkitMaskImage: 'linear-gradient(180deg,transparent,#000 22%)' }}><SeasideArt fit /></div>
    </div>
  );
  if (bg === 'night') return (
    <svg viewBox="0 0 100 170" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="ms-nsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#060b18" /><stop offset="1" stopColor="#1a2c4a" /></linearGradient>
        <linearGradient id="ms-beam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#fff6c8" stopOpacity=".55" /><stop offset="1" stopColor="#fff6c8" stopOpacity="0" /></linearGradient>
        <radialGradient id="ms-siren" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ff4a4a" stopOpacity=".8" /><stop offset="1" stopColor="#ff4a4a" stopOpacity="0" /></radialGradient>
        <radialGradient id="ms-siren2" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#4a8aff" stopOpacity=".8" /><stop offset="1" stopColor="#4a8aff" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="100" height="170" fill="url(#ms-nsky)" />
      {Array.from({ length: 26 }, (_, i) => <circle key={i} cx={(i * 37) % 100} cy={(i * 23) % 70} r={i % 4 ? 0.35 : 0.7} fill="#fff" opacity={0.4 + (i % 3) * 0.2} />)}
      <circle cx="78" cy="22" r="6" fill="#e8eeff" opacity=".9" /><circle cx="76" cy="21" r="6" fill="#0c1426" opacity=".35" />
      <path d="M 0 78 L 100 74 L 100 98 L 0 100 Z" fill="#10203a" />
      {[80, 84, 88, 92].map((y) => <path key={y} d={`M 0 ${y} Q 25 ${y - 1} 50 ${y} T 100 ${y}`} stroke="#4a6a9a" strokeWidth=".3" opacity=".5" fill="none" />)}
      <path d="M 0 100 L 100 96 L 100 170 L 0 170 Z" fill="#1e232b" />
      <path d="M 0 118 L 100 104" stroke="#9aa4b4" strokeWidth="1.2" />{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M ${i * 12 + 2} ${118 - i * 1.7} l 0 5`} stroke="#6a7282" strokeWidth="1" />)}
      <path d="M 50 170 L 72 104 M 30 170 L 64 104" stroke="#e8c86a" strokeWidth=".8" strokeDasharray="5 5" opacity=".8" />
      {/* the grey wagon in the car park, a patrol car with its lights on */}
      <path d="M 30 128 L 100 110 L 100 150 L 40 150 Z" fill="url(#ms-beam)" transform="scale(-1 1) translate(-118 0)" />
      <g transform="translate(46 118)"><path d="M 0 16 L 2 7 C 3 4 6 2 11 2 L 27 2 C 31 2 34 4 37 8 L 42 9 C 43 11 43 14 42 16 Z" fill="#8f979f" stroke="#0a0a0a" strokeWidth=".5" />
        <path d="M 9 4 L 16 4 L 16 9 L 6 9 Z M 18 4 L 27 4 C 30 4 33 6 35 9 L 18 9 Z" fill="#2a3e58" /><circle cx="9" cy="17" r="3.6" fill="#111" /><circle cx="34" cy="17" r="3.6" fill="#111" />
        <rect x="16" y="11" width="10" height="3.4" rx=".5" fill="#f2f2f2" /></g>
      <g transform="translate(4 130)"><path d="M 0 14 L 2 6 C 3 3 6 2 10 2 L 22 2 C 26 2 28 4 30 7 L 34 8 C 35 10 35 12 34 14 Z" fill="#eef0f4" stroke="#0a0a0a" strokeWidth=".5" />
        <rect x="11" y="-1" width="8" height="2.4" rx=".6" fill="#222" /><rect x="11" y="-1" width="4" height="2.4" rx=".6" fill="#ff3a3a" /><rect x="15" y="-1" width="4" height="2.4" rx=".6" fill="#3a7aff" />
        <path d="M 3 9 L 33 9" stroke="#2a4a8a" strokeWidth="1.6" /><circle cx="8" cy="15" r="3.4" fill="#111" /><circle cx="27" cy="15" r="3.4" fill="#111" /></g>
      <circle cx="17" cy="129" r="20" fill="url(#ms-siren)" className="ms-blink" /><circle cx="21" cy="129" r="20" fill="url(#ms-siren2)" />
      <rect width="100" height="170" fill="#1a2a5a" opacity=".12" />
    </svg>
  );
  return (
    <svg viewBox="0 0 100 170" preserveAspectRatio="xMidYMid slice" className="block h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="ms-room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1c2230" /><stop offset="1" stopColor="#2a3042" /></linearGradient>
        <radialGradient id="ms-desklamp" cx=".5" cy=".2" r=".6"><stop offset="0" stopColor="#ffe2a0" stopOpacity=".6" /><stop offset="1" stopColor="#ffb44a" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="100" height="170" fill="url(#ms-room)" />
      {/* window with blinds; their light falls across the wall in stripes */}
      <rect x="60" y="12" width="34" height="40" fill="#8fb4e0" opacity=".5" />
      {Array.from({ length: 11 }, (_, i) => <rect key={i} x="60" y={13 + i * 3.6} width="34" height="1.8" fill="#2a3042" />)}
      {Array.from({ length: 9 }, (_, i) => <path key={`s${i}`} d={`M 8 ${60 + i * 6} L 60 ${44 + i * 6} L 60 ${46.4 + i * 6} L 8 ${62.4 + i * 6} Z`} fill="#bcd4f2" opacity=".07" />)}
      {/* the case board: photos, notes and red string */}
      <rect x="6" y="14" width="46" height="34" fill="#a57a48" stroke="#3a2816" strokeWidth=".8" />
      {[[10, 18, '#e8e2d4'], [24, 20, '#f2ece0'], [38, 17, '#e8e2d4'], [14, 32, '#fff6c8'], [31, 33, '#f2ece0']].map(([x, y, c], i) => <g key={i} transform={`rotate(${i % 2 ? 4 : -4} ${x} ${y})`}><rect x={x as number} y={y as number} width="10" height="11" fill={c as string} /><rect x={(x as number) + 1} y={(y as number) + 1} width="8" height="7" fill={i === 1 ? '#5d5548' : '#4a5a7a'} opacity=".7" /><circle cx={(x as number) + 5} cy={(y as number) + 0.6} r=".9" fill="#c0392b" /></g>)}
      <path d="M 15 18.6 L 29 20.6 L 43 17.6 M 29 20.6 L 19 32.6 M 29 20.6 L 36 33.6" stroke="#c0392b" strokeWidth=".5" fill="none" />
      <rect x="20" y="4" width="60" height="7" rx="1.4" fill="#f4ead6" /><text x="50" y="9.2" fontSize="4.2" fontWeight="900" textAnchor="middle" fill="#1d1d22">{say('솔밭경찰서 · 수사과')}</text>
      {/* desk with a lamp, files, a mug */}
      <rect x="0" y="104" width="100" height="66" fill="#211b18" />
      <ellipse cx="72" cy="104" rx="34" ry="22" fill="url(#ms-desklamp)" />
      <path d="M 0 104 L 100 104" stroke="#5a4636" strokeWidth="1.2" />
      <rect x="10" y="98" width="22" height="6" fill="#c9a24a" stroke="#3a2816" strokeWidth=".5" /><rect x="12" y="95" width="20" height="3.6" fill="#e8d9b0" stroke="#3a2816" strokeWidth=".4" />
      <text x="21" y="102.4" fontSize="2.4" fontWeight="900" textAnchor="middle" fill="#3a2816">{say('사건 파일 No.01')}</text>
      <path d="M 66 104 L 70 90 L 74 90 L 72 104 Z" fill="#2a2d36" /><path d="M 64 90 C 64 84 80 84 80 90 Z" fill="#2f5a46" stroke="#0a0a0a" strokeWidth=".4" />
      <rect x="84" y="97" width="6" height="7" rx="1" fill="#e6dfcf" />
      <rect width="100" height="170" fill="#0a1020" opacity=".15" />
    </svg>
  );
}
