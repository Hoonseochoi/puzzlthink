// Photos inside the story (feed posts, the album, the framed photo, the secure folder), drawn as small scenes with
// the cast. 120 × 90 (4:3). The caretaker stands somewhere in the back of every event photo.
import { useId, type ReactNode } from 'react';
import type { ArtId } from '@/lib/missingStudy/types';
import { Figure } from './Characters';
import { PhotoPic } from './Art';
import { sayAll } from '@/lib/missingStudy/say';

const INK = '#2b2118';

/** A photo: the scene, then a camera's look over it (film grain, vignette, a warm grade, a light leak). */
function Frame({ children, bg, tone = 'warm', flash }: { children: ReactNode; bg: string; tone?: 'warm' | 'cool' | 'night'; flash?: boolean }) {
  const u = useId().replace(/[^a-zA-Z0-9]/g, '');
  const grade = tone === 'cool' ? '#7fb2ff' : tone === 'night' ? '#3a5a9a' : '#ffb36b';
  return (
    <svg viewBox="0 0 120 90" className="block h-full w-full" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <defs>
        <radialGradient id={`v${u}`} cx=".5" cy=".5" r=".72"><stop offset=".55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".55" /></radialGradient>
        <radialGradient id={`l${u}`} cx="1" cy="0" r=".7"><stop offset="0" stopColor="#ffcf8a" stopOpacity=".55" /><stop offset="1" stopColor="#ff8a4a" stopOpacity="0" /></radialGradient>
        <radialGradient id={`f${u}`} cx=".5" cy=".45" r=".5"><stop offset="0" stopColor="#fff" stopOpacity=".28" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
        <filter id={`g${u}`} x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.2" numOctaves="2" seed="3" /><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .55 0" /></filter>
      </defs>
      <rect width="120" height="90" fill={bg} />
      {children}
      {flash && <rect width="120" height="90" fill={`url(#f${u})`} />}
      <rect width="120" height="90" fill={grade} opacity=".14" style={{ mixBlendMode: 'soft-light' }} />
      {tone !== 'night' && <rect width="120" height="90" fill={`url(#l${u})`} />}
      <rect width="120" height="90" fill={`url(#v${u})`} />
      <rect width="120" height="90" filter={`url(#g${u})`} opacity=".22" />
    </svg>
  );
}

/** A blurred crowd of heads and shoulders in the back of an event photo. */
function Crowd({ y, n = 9, c = '#2a2530', seed = 1 }: { y: number; n?: number; c?: string; seed?: number }) {
  return <g opacity=".75">{Array.from({ length: n }, (_, i) => { const x = 4 + ((i * 37 + seed * 11) % 112), h = 3 + ((i * 7 + seed) % 3); return <g key={i}><circle cx={x} cy={y - h} r="3.4" fill={c} /><path d={`M ${x - 6} ${y + 8} C ${x - 6} ${y} ${x + 6} ${y} ${x + 6} ${y + 8} Z`} fill={c} /></g>; })}</g>;
}
function Bokeh({ n = 10, c = '#ffe2a8', seed = 1, ymax = 40 }: { n?: number; c?: string; seed?: number; ymax?: number }) {
  return <g>{Array.from({ length: n }, (_, i) => <circle key={i} cx={(i * 29 + seed * 13) % 120} cy={(i * 17 + seed * 5) % ymax} r={1.5 + (i % 3)} fill={c} opacity={0.18 + (i % 3) * 0.08} />)}</g>;
}

const Stamp = ({ text }: { text: string }) => <text x="116" y="86" fontSize="5.5" fontFamily="ui-monospace, monospace" fontWeight="700" fill="#ffb347" textAnchor="end" opacity=".9">{text}</text>;

function Whale({ x, y, s = 1, c = '#cfe8ff' }: { x: number; y: number; s?: number; c?: string }) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 6 C2 0 12 -1 16 4 C18 2 21 1 22 0 C22 3 21 5 19 6 C21 7 22 9 22 12 C20 10 18 9 16 8 C12 12 2 12 0 6Z" fill={c} />;
}

function Seaside({ dusk = true }: { dusk?: boolean }) {
  return <>
    <rect width="120" height="56" fill={dusk ? '#f6b37a' : '#9fd3ea'} />
    <rect y="0" width="120" height="30" fill={dusk ? '#e98a6a' : '#7cc0e0'} opacity=".5" />
    <circle cx="96" cy="34" r="9" fill={dusk ? '#ffe2a8' : '#fffbe6'} />
    <rect y="50" width="120" height="16" fill="#3e8fb0" />
    {[54, 58, 62].map((y) => <path key={y} d={`M0 ${y} Q10 ${y - 1.4} 20 ${y} T40 ${y} T60 ${y} T80 ${y} T100 ${y} T120 ${y}`} fill="none" stroke="#bfe6f5" strokeWidth=".7" opacity=".7" />)}
    <path d="M0 66 L120 62 L120 90 L0 90Z" fill="#e8d6aa" />
  </>;
}

function House({ x = 18, y = 30 }: { x?: number; y?: number }) {
  return <g transform={`translate(${x} ${y})`}>
    <path d="M0 18 L18 4 L36 18Z" fill="#3a6ea8" stroke={INK} strokeWidth=".9" strokeLinejoin="round" />
    <rect x="3" y="18" width="30" height="20" fill="#f6f1e4" stroke={INK} strokeWidth=".9" />
    <rect x="7" y="22" width="8" height="7" fill="#ffd98a" stroke={INK} strokeWidth=".6" />
    <rect x="20" y="24" width="7" height="14" fill="#8a5a35" stroke={INK} strokeWidth=".6" />
    <path d="M11 22 L11 29 M7 25.5 L15 25.5" stroke={INK} strokeWidth=".5" />
    <rect x="25" y="8" width="3.4" height="7" fill="#9a6a45" stroke={INK} strokeWidth=".5" />
  </g>;
}

function Pine({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M5 30 L5 14" stroke="#5a3b26" strokeWidth="2" />
    <path d="M5 0 C-4 8 -2 12 5 10 C12 12 14 8 5 0Z M5 7 C-6 15 -2 19 5 17 C12 19 16 15 5 7Z" fill="#2f6b4a" stroke={INK} strokeWidth=".6" />
  </g>;
}

function Banner({ text, y = 8 }: { text: string; y?: number }) {
  return <g><rect x="14" y={y} width="92" height="11" rx="1.5" fill="#d0473f" stroke={INK} strokeWidth=".7" /><text x="60" y={y + 7.6} fontSize="5.6" fontWeight="900" fill="#fff" textAnchor="middle">{text}</text></g>;
}

/** `text`: what the server writes onto the photo (artText on a card or a post), e.g. the plate. */
const ART: Record<ArtId, (text?: Record<string, string>) => ReactNode> = {
  wedding: () => <Frame bg="#e9dcc0">
    <Seaside dusk={false} />
    <Figure id="doha" young expr="smile" x={22} y={20} s={0.44} />
    <Figure id="yunhee" young expr="smile" x={56} y={22} s={0.42} />
    <g transform="rotate(-8 82 76)"><rect x="73" y="68" width="16" height="12" rx="1" fill="#2f74b5" stroke={INK} strokeWidth=".7" /><Whale x={75} y={71} s={0.55} /></g>
    <Stamp text="1981" />
  </Frame>,
  'seaside-house': () => <Frame bg="#9fd3ea">
    <Seaside />
    <Pine x={6} y={30} s={1.2} /><Pine x={60} y={34} s={1} />
    <House x={20} y={28} />
    <Stamp text="1987" />
  </Frame>,
  'seaside-couple': () => <Frame bg="#f6b37a">
    <Seaside />
    <House x={4} y={22} />
    <Pine x={96} y={28} s={1.1} />
    <Figure id="doha" expr="smile" x={44} y={30} s={0.36} />
    <Figure id="yunhee" expr="smile" x={70} y={32} s={0.34} />
    <Stamp text="2019" />
  </Frame>,
  'seaside-memorial': () => <Frame bg="#f4ead6">
    <rect width="120" height="90" fill="#e9dcc4" />
    <rect x="14" y="10" width="56" height="44" fill="#9fd3ea" stroke="#8a5a35" strokeWidth="3" />
    <rect x="16" y="34" width="52" height="12" fill="#3e8fb0" />
    <path d="M42 10 L42 54 M14 32 L70 32" stroke="#8a5a35" strokeWidth="2" />
    <rect x="0" y="62" width="120" height="28" fill="#c9a77a" />
    <path d="M28 62 L26 50 L34 50 L32 62Z" fill="#f6f1e4" stroke={INK} strokeWidth=".7" />
    {[[27, 46, '#ffd34d'], [31, 44, '#ff9aa8'], [33, 48, '#fff']].map(([x, y, c]) => <circle key={`${x}`} cx={x as number} cy={y as number} r="3" fill={c as string} stroke={INK} strokeWidth=".5" />)}
    {/* the house key on a nail, with a whale tag */}
    <path d="M90 20 L90 26" stroke="#5a3b26" strokeWidth="1" />
    <circle cx="90" cy="29" r="2.6" fill="none" stroke="#c8c2b6" strokeWidth="1.2" />
    <rect x="89" y="31" width="2" height="9" fill="#c8c2b6" />
    <Whale x={92} y={32} s={0.5} c="#b07a45" />
    <Stamp text="11/03" />
  </Frame>,
  'launch-2019': () => <Frame bg="#f3e9d6" flash>
    <rect width="120" height="90" fill="#e9d9b8" />
    <Bokeh n={12} seed={2} ymax={30} />
    <Crowd y={52} n={8} c="#5a4a3a" seed={3} />
    <Banner text="『도하의 퍼즐 8』 출간 기념회" />
    <rect x="0" y="70" width="120" height="20" fill="#c9a77a" />
    <rect x="96" y="26" width="18" height="48" fill="#8a5a35" stroke={INK} strokeWidth=".6" />
    <Figure id="no" expr="neutral" x={97} y={36} s={0.2} />
    <Figure id="mikyung" expr="smile" x={18} y={30} s={0.32} />
    <Figure id="doha" expr="smile" x={48} y={26} s={0.36} />
    <path d="M86 70 L86 56 C80 54 82 46 88 48 C92 44 98 50 92 54 L92 70Z" fill="#5f9a4a" stroke={INK} strokeWidth=".6" />
    <Stamp text="2019.03" />
  </Frame>,
  'signing-2022': (text) => <Frame bg="#bfe0f0" tone="cool">
    <rect width="120" height="56" fill="#bfe0f0" />
    <rect y="56" width="120" height="34" fill="#c9c2b2" />
    {/* the car "고래" with its plate */}
    <g transform="translate(64 34)">
      <path d="M0 22 L2 10 C4 6 8 4 14 4 L34 4 C40 4 44 8 48 12 L54 14 C56 16 56 20 54 22Z" fill="#9aa1a8" stroke={INK} strokeWidth=".8" />
      <path d="M10 6 L16 6 L16 12 L6 12Z M19 6 L34 6 C38 6 41 9 43 12 L19 12Z" fill="#d6ecf6" stroke={INK} strokeWidth=".5" />
      <circle cx="12" cy="23" r="5" fill="#2b2b30" stroke={INK} strokeWidth=".6" /><circle cx="44" cy="23" r="5" fill="#2b2b30" stroke={INK} strokeWidth=".6" />
      <rect x="20" y="16" width="16" height="5.4" rx=".8" fill="#fff" stroke={INK} strokeWidth=".5" />
      <text x="28" y="20.2" fontSize="3.6" fontWeight="900" fill={INK} textAnchor="middle">{text?.plate ?? ''}</text>
    </g>
    <rect x="6" y="54" width="44" height="6" fill="#d0473f" stroke={INK} strokeWidth=".6" />
    <Figure id="doha" expr="smile" x={12} y={22} s={0.3} />
    <Figure id="no" expr="neutral" x={50} y={28} s={0.24} />
    {/* key ring with the wooden whale, in his hand */}
    <circle cx="70" cy="64" r="1.8" fill="none" stroke="#c8c2b6" strokeWidth=".9" />
    <Whale x={70} y={65} s={0.4} c="#b07a45" />
    <Stamp text="2022.09" />
  </Frame>,
  'contest-2024': () => <Frame bg="#2a2d4a" tone="cool" flash>
    <rect width="120" height="90" fill="#2c3156" />
    <Bokeh n={14} c="#9fc4ff" seed={4} ymax={34} />
    <Crowd y={66} n={10} c="#14162a" seed={5} />
    <Banner text="전국 퍼즐 대회 시상식" y={6} />
    <rect x="0" y="64" width="120" height="26" fill="#7a4e2e" />
    <path d="M30 0 L20 64 M90 0 L100 64" stroke="#fff4c4" strokeWidth="8" opacity=".08" />
    <Figure id="haneul" expr="smile" x={8} y={30} s={0.28} />
    <Figure id="doha" expr="smile" x={40} y={24} s={0.33} />
    <path d="M78 52 L78 46 L86 46 L86 52Z M79 46 C76 38 88 38 85 46" fill="#ffd34d" stroke={INK} strokeWidth=".6" />
    <Figure id="no" expr="neutral" x={100} y={36} s={0.19} />
    <Stamp text="2024.05" />
  </Frame>,
  lounge: () => <Frame bg="#16233a" tone="night">
    <rect width="120" height="56" fill="#22385a" />
    {[0, 30, 60, 90].map((x) => <path key={x} d={`M${x} 0 L${x} 56`} stroke="#0f1a2c" strokeWidth="2" />)}
    <path d="M70 26 L96 22 L100 24 L88 27 L90 32 L86 32 L82 28 L70 30Z" fill="#dfe8f2" />
    {[10, 22, 40, 52, 104].map((x, i) => <circle key={x} cx={x} cy={44 + (i % 2) * 3} r=".8" fill="#ffe27a" />)}
    <rect y="56" width="120" height="34" fill="#3b3b46" />
    <rect x="16" y="60" width="40" height="22" rx="2" fill="#c9ccd4" stroke={INK} strokeWidth=".6" />
    <rect x="19" y="62" width="34" height="16" fill="#f6efe2" />
    {[65, 68, 71, 74].map((y) => <path key={y} d={`M22 ${y} L48 ${y}`} stroke="#b9ab92" strokeWidth=".6" />)}
    <path d="M30 70 L42 70" stroke="#d0473f" strokeWidth="1" />
    <path d="M70 66 L80 66 L79 78 L71 78Z" fill="#f4ead6" stroke={INK} strokeWidth=".6" />
    <path d="M74 64 C72 61 76 60 74 57" fill="none" stroke="#fff" strokeWidth=".5" opacity=".6" />
    <text x="104" y="12" fontSize="5" fontWeight="800" fill="#9fc4ff" textAnchor="middle">GATE 7</text>
    <Stamp text="00:40" />
  </Frame>,
  convenience: () => <Frame bg="#101418" tone="night" flash>
    <rect width="120" height="90" fill="#151b22" />
    <rect x="8" y="6" width="104" height="14" rx="2" fill="#1f8a6a" />
    <text x="60" y="16" fontSize="7" fontWeight="900" fill="#eafff6" textAnchor="middle">하루편의점 24</text>
    {[28, 46, 64].map((y) => <g key={y}><rect x="10" y={y} width="100" height="2" fill="#7d8895" />
      {Array.from({ length: 11 }, (_, i) => <rect key={i} x={12 + i * 9} y={y - 9} width="7" height="9" rx="1" fill={['#ff7a59', '#ffd34d', '#5bc0eb', '#ff9aa8', '#9be564'][(i + y) % 5]} />)}</g>)}
    <rect x="0" y="70" width="120" height="20" fill="#2a323c" />
    <path d="M70 70 C70 64 86 64 86 70 L84 82 L72 82Z" fill="#fff4dc" stroke={INK} strokeWidth=".6" />
    <path d="M76 64 C74 60 78 59 76 55" fill="none" stroke="#fff" strokeWidth=".6" opacity=".6" />
    <Stamp text="00:05" />
  </Frame>,
  live: () => <Frame bg="#141824" tone="cool">
    <rect width="120" height="90" fill="#1c2232" />
    <rect x="70" y="10" width="40" height="28" rx="2" fill="#2b3550" stroke="#4b5a80" strokeWidth=".6" />
    {Array.from({ length: 16 }, (_, i) => <rect key={i} x={73 + (i % 4) * 9} y={13 + Math.floor(i / 4) * 6} width="8" height="5" fill={i % 5 === 0 ? '#5b9bf0' : '#e9eefc'} opacity=".8" />)}
    <rect y="70" width="120" height="20" fill="#3a2c22" />
    <Figure id="haneul" expr="smile" x={18} y={20} s={0.34} />
    <rect x="6" y="6" width="20" height="8" rx="2" fill="#ff3b4e" /><text x="16" y="12" fontSize="5" fontWeight="900" fill="#fff" textAnchor="middle">LIVE</text>
    <text x="30" y="12" fontSize="4.6" fontWeight="700" fill="#cfd8f0">👁 312</text>
    <Stamp text="01:00" />
  </Frame>,
  manuscript: () => <Frame bg="#fbf6ec">
    <rect width="120" height="90" fill="#fbf6ec" />
    {Array.from({ length: 5 }, (_, r) => Array.from({ length: 5 }, (_, c) => <rect key={`${r}${c}`} x={30 + c * 12} y={10 + r * 12} width="12" height="12" fill={(r * 5 + c) % 7 === 0 ? '#2b2118' : 'none'} stroke="#8a7a62" strokeWidth=".6" />))}
    <rect x="18" y="74" width="84" height="10" fill="none" stroke="#d0473f" strokeWidth=".8" strokeDasharray="2 1.4" />
    <text x="60" y="81" fontSize="5" fontWeight="800" fill="#d0473f" textAnchor="middle">100번 — 아직 비워 둠</text>
  </Frame>,
  cat: () => <Frame bg="#cfe3ef">
    <rect width="120" height="90" fill="#bcd6e6" />
    <rect y="58" width="120" height="32" fill="#8a5a35" />
    <path d="M44 60 C40 44 50 36 62 38 L66 30 L70 38 C78 38 84 46 80 60Z" fill="#f2a64a" stroke={INK} strokeWidth=".8" />
    <path d="M52 38 L54 30 L58 37Z" fill="#f2a64a" stroke={INK} strokeWidth=".8" />
    <path d="M58 48 Q60 50 62 48 M68 48 Q70 50 72 48" fill="none" stroke={INK} strokeWidth=".9" />
    <path d="M80 56 C92 54 94 46 90 42" fill="none" stroke="#f2a64a" strokeWidth="3" strokeLinecap="round" />
  </Frame>,
  'desk-note': () => <Frame bg="#7a4e2e">
    <rect width="120" height="90" fill="#7a4e2e" />
    <g transform="rotate(-4 60 45)"><rect x="26" y="14" width="68" height="60" fill="#ffe27a" stroke={INK} strokeWidth=".7" />
      <text x="60" y="36" fontSize="7" fontWeight="800" fill={INK} textAnchor="middle">중요한 건</text>
      <text x="60" y="48" fontSize="7" fontWeight="800" fill={INK} textAnchor="middle">캡처해서</text>
      <text x="60" y="60" fontSize="7" fontWeight="900" fill="#d0473f" textAnchor="middle">보안 폴더에!</text></g>
  </Frame>,
  'bank-scan': () => <Frame bg="#f6f4ef">
    <rect width="120" height="90" fill="#f6f4ef" />
    <text x="10" y="12" fontSize="5.4" fontWeight="900" fill="#1f5c8a">솔빛은행 거래내역서</text>
    {Array.from({ length: 7 }, (_, i) => <g key={i}><path d={`M10 ${20 + i * 8} L110 ${20 + i * 8}`} stroke="#d6d2c8" strokeWidth=".5" />
      <text x="10" y={18 + i * 8} fontSize="4" fill="#555">{`20${20 + Math.floor(i * 0.9)}.${String((i * 2) % 12 + 1).padStart(2, '0')}.25`}</text>
      <text x="62" y={18 + i * 8} fontSize="4" fill="#555">노만석</text>
      <text x="110" y={18 + i * 8} fontSize="4" fill="#c03" textAnchor="end">-1,200,000</text></g>)}
    <path d="M58 13 C70 10 78 76 60 78" fill="none" stroke="#d0473f" strokeWidth="1" opacity=".8" />
    <text x="60" y="86" fontSize="5" fontStyle="italic" fill="#6a5a44" textAnchor="middle">믿었는데.</text>
  </Frame>,
  'chat-capture': () => <Frame bg="#f0e9dc">
    <rect width="120" height="90" fill="#efe6d6" />
    <rect x="8" y="6" width="104" height="9" fill="#2f9e8f" />
    <text x="60" y="12.6" fontSize="5" fontWeight="800" fill="#fff" textAnchor="middle">노 씨</text>
    <rect x="34" y="30" width="78" height="22" rx="6" fill="#c6f1df" stroke={INK} strokeWidth=".5" />
    <text x="38" y="39" fontSize="4.8" fontWeight="700" fill={INK}>노 씨, 내일 같이 은행에 가세.</text>
    <text x="38" y="47" fontSize="4.8" fontWeight="700" fill={INK}>할 이야기가 있네.</text>
    <text x="30" y="52" fontSize="3.6" fill="#7a6a54" textAnchor="end">20:30</text>
    <text x="60" y="80" fontSize="4.4" fill="#7a6a54" textAnchor="middle">스크린샷 · 11/13 20:31</text>
  </Frame>,
  // 윤희's ledger, last page: ruled columns, one row water-stained where the name was (a photo in the hidden album)
  ledger: () => <Frame bg="#d9c9a6">
    <rect x="16" y="6" width="88" height="80" rx="1" fill="#f4ead2" stroke="#b49a6a" strokeWidth=".6" transform="rotate(-2 60 46)" />
    <g transform="rotate(-2 60 46)">
      <rect x="16" y="6" width="88" height="9" fill="#e7d7b2" />
      <text x="60" y="12.6" fontSize="4.6" fontWeight="800" fill="#6a5434" textAnchor="middle">가계부 · 2023</text>
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M18 ${22 + i * 7} L102 ${22 + i * 7}`} stroke="#cdb88c" strokeWidth=".4" />)}
      <path d="M38 15 L38 84 M82 15 L82 84" stroke="#d08a7a" strokeWidth=".4" />
      {[['10.25', '관리비', '300,000'], ['10.30', '관리비 ?', '300,000'], ['11.01', '장보기', '42,800'], ['11.02', '— 내일 새벽', '']].map(([d, w, v], i) => <g key={d}>
        <text x="20" y={27 + i * 7} fontSize="3.8" fill="#4a3a24" fontFamily="serif">{d}</text>
        <text x="41" y={27 + i * 7} fontSize="3.8" fill="#4a3a24" fontFamily="serif">{w}</text>
        <text x="100" y={27 + i * 7} fontSize="3.8" fill="#4a3a24" fontFamily="serif" textAnchor="end">{v}</text>
      </g>)}
      <ellipse cx="62" cy="60" rx="26" ry="9" fill="#9a8a66" opacity=".28" />
      <ellipse cx="58" cy="62" rx="16" ry="6" fill="#7a6a4a" opacity=".22" />
      <path d="M40 66 C 52 62 70 70 84 64" stroke="#5a7aa0" strokeWidth=".8" fill="none" opacity=".5" />
    </g>
  </Frame>,
  // a sheet of the same signature written over and over, shaky, the lines of the note below (no readable text)
  practice: () => <Frame bg="#cfc4ae">
    <rect x="12" y="5" width="96" height="82" fill="#fbf7ee" stroke="#c9bda4" strokeWidth=".5" transform="rotate(1.5 60 46)" />
    <g transform="rotate(1.5 60 46)" stroke={INK} fill="none" strokeLinecap="round">
      {Array.from({ length: 5 }, (_, r) => Array.from({ length: 4 }, (_, k) => <path key={`${r}-${k}`} strokeWidth={0.55 + ((r + k) % 3) * 0.12} opacity={0.55 + ((r * 3 + k) % 4) * 0.1}
        d={`M${18 + k * 22} ${16 + r * 9} c 2 -4 4 4 6 0 s 3 -5 5 -1 c 1 2 3 2 5 -2 m -12 4 l 9 -1`} />))}
      <path d="M20 64 C 40 62 60 66 98 63" strokeWidth=".5" opacity=".7" />
      <path d="M20 72 C 44 70 66 74 92 71" strokeWidth=".5" opacity=".7" />
      <path d="M22 80 C 40 79 52 81 70 79" strokeWidth=".5" opacity=".7" />
      <path d="M86 18 l 6 -6 M84 30 l 8 -7" stroke="#b8292c" strokeWidth=".6" opacity=".6" />
    </g>
  </Frame>,
  'puzzle-cover': () => <Frame bg="#2f74b5">
    <rect width="120" height="90" fill="#24588e" />
    <rect x="36" y="6" width="48" height="78" rx="2" fill="#2f74b5" stroke={INK} strokeWidth=".8" />
    <Whale x={44} y={40} s={1.4} />
    <text x="60" y="22" fontSize="6.4" fontWeight="900" fill="#fff" textAnchor="middle">마지막 퍼즐</text>
    <text x="60" y="76" fontSize="4" fontWeight="700" fill="#cfe8ff" textAnchor="middle">윤도하</text>
  </Frame>,
};

/** A story photo: the illustration with its live text, or the code-drawn scene (bank scan, chat capture, or a failed load). */
export function PhotoArt({ art, className, text }: { art: ArtId; className?: string; text?: Record<string, string> }) {
  return <PhotoPic art={art} className={className} text={text} fallback={sayAll(ART)[art]?.(text) ?? null} />;
}
