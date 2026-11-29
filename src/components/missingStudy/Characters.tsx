// The cast of 「사라진 퍼즐 작가의 서재」, drawn in code so they ship in the repo: one flat, soft-outlined style
// (round heads, dot eyes with a light, rosy cheeks, one signature colour each). Every character has a face
// portrait (<Portrait>) and a half body (<HalfBody>), and seven expressions for the accusation scene.
import type { ReactNode } from 'react';
import type { CharId, Expr } from '@/lib/missingStudy/types';

const INK = '#2b2118';

type Look = {
  skin: string;
  /** Behind the head (long hair, ponytail). */
  back?: ReactNode;
  /** Over the forehead. */
  front: ReactNode;
  /** Glasses, cap, stubble, headset… drawn over the face. */
  over?: (e: Expr) => ReactNode;
  /** Clothes from the shoulders down, in the 0–100 portrait box (y 78–100). */
  shoulders: ReactNode;
  /** The torso for the half body, in a 0–100 × 0–170 box (y 78–170). */
  torso: ReactNode;
  brow?: string;
  /** Eyes a little narrower (the caretaker's crinkled, kind eyes). */
  squint?: boolean;
};

const LOOKS: Record<CharId, (young?: boolean) => Look> = {
  doha: (young) => ({
    skin: '#f2c9a0',
    brow: young ? '#3a2a20' : '#e9ecef',
    front: <>
      <path d="M25 46 C24 28 36 20 50 20 C64 20 76 28 75 46 C71 36 66 31 58 30 C52 33 44 33 38 30 C31 32 27 38 25 46Z" fill={young ? '#3a2a20' : '#dfe3e8'} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M40 27 C46 24 56 24 62 28" fill="none" stroke={young ? '#5a4535' : '#b9c0c8'} strokeWidth="1.2" strokeLinecap="round" />
      {/* pencil behind the ear */}
      <path d="M76 40 L84 22" stroke="#f0b93b" strokeWidth="3.2" strokeLinecap="round" /><path d="M84 22 L85.6 18.8" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
    </>,
    over: () => <>
      {/* round tortoiseshell glasses + white mustache (none when young) */}
      <circle cx="40" cy="52" r="7.2" fill="#ffffff" fillOpacity=".16" stroke="#7a4a22" strokeWidth="2" />
      <circle cx="60" cy="52" r="7.2" fill="#ffffff" fillOpacity=".16" stroke="#7a4a22" strokeWidth="2" />
      <path d="M47.2 51.5 Q50 49.6 52.8 51.5" fill="none" stroke="#7a4a22" strokeWidth="1.8" />
      {!young && <path d="M40 66 Q45 61.5 50 64.5 Q55 61.5 60 66 Q55 68 50 66.6 Q45 68 40 66Z" fill="#eef0f2" stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />}
    </>,
    shoulders: <>
      <path d="M14 100 C16 86 30 79 50 79 C70 79 84 86 86 100Z" fill="#e0a43a" stroke={INK} strokeWidth="1.4" />
      <path d="M42 79 L50 92 L58 79" fill="#cfe0f2" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M44.5 82.5 L55.5 82.5 M46 86 L54 86" stroke="#7aa3cf" strokeWidth="1" />
      <circle cx="50" cy="95" r="1.3" fill={INK} />
    </>,
    torso: <>
      <path d="M10 170 L14 108 C16 90 30 80 50 80 C70 80 84 90 86 108 L90 170Z" fill="#e0a43a" stroke={INK} strokeWidth="1.4" />
      <path d="M41 80 L50 104 L59 80" fill="#cfe0f2" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M50 104 L50 170" stroke="#b9822a" strokeWidth="1.4" />
      {[112, 126, 140, 154].map((y) => <circle key={y} cx="50" cy={y} r="1.6" fill={INK} />)}
      <rect x="62" y="116" width="14" height="12" rx="2" fill="#c98f2c" stroke={INK} strokeWidth="1" />
      <path d="M66 112 L66 122" stroke="#3d6fb3" strokeWidth="2" strokeLinecap="round" />
    </>,
  }),
  yunhee: (young) => ({
    skin: '#f5d1b1',
    brow: young ? '#4a3426' : '#9a9590',
    back: <path d="M22 60 C16 34 30 18 50 18 C70 18 84 34 78 60 C80 70 74 76 70 76 L30 76 C26 76 20 70 22 60Z" fill={young ? '#4a3426' : '#c9c5c0'} stroke={INK} strokeWidth="1.4" />,
    front: <>
      <path d="M26 48 C27 30 38 22 50 22 C63 22 74 30 74 48 C68 38 60 34 52 36 C46 32 34 36 26 48Z" fill={young ? '#5a4030' : '#d8d4cf'} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M33 40 C38 34 44 33 48 35" fill="none" stroke={young ? '#7a5a44' : '#eeebe7'} strokeWidth="1.3" strokeLinecap="round" />
    </>,
    shoulders: <>
      <path d="M14 100 C16 86 30 79 50 79 C70 79 84 86 86 100Z" fill="#f3ead8" stroke={INK} strokeWidth="1.4" />
      <path d="M30 82 C40 90 60 90 70 82 C72 88 66 94 58 95 L56 100 L48 100 L46 95 C36 94 28 88 30 82Z" fill="#4aa3c8" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
    </>,
    torso: <>
      <path d="M10 170 L14 108 C16 90 30 80 50 80 C70 80 84 90 86 108 L90 170Z" fill="#f3ead8" stroke={INK} strokeWidth="1.4" />
      <path d="M28 84 C40 94 60 94 72 84 C74 92 66 100 58 101 L60 128 L52 128 L50 101 C38 100 26 92 28 84Z" fill="#4aa3c8" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
    </>,
  }),
  jaemin: () => ({
    skin: '#e9b98f',
    brow: '#1c1a1a',
    front: <path d="M24 48 C20 30 34 18 50 19 C66 18 80 30 76 48 L72 40 L68 46 L64 37 L58 44 L54 35 L48 43 L44 35 L38 44 L35 37 L30 46 L28 40Z" fill="#26221f" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />,
    over: (e) => <>
      {/* stubble and tired shadows */}
      {[[42, 72], [46, 74], [50, 75], [54, 74], [58, 72], [44, 70], [56, 70]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r=".7" fill="#6b5546" />)}
      {e !== 'smile' && <><path d="M35 58 Q40 60.5 45 58" fill="none" stroke="#b98a6a" strokeWidth="1.1" /><path d="M55 58 Q60 60.5 65 58" fill="none" stroke="#b98a6a" strokeWidth="1.1" /></>}
    </>,
    shoulders: <>
      <path d="M12 100 C14 85 30 78 50 78 C70 78 86 85 88 100Z" fill="#7d8c3c" stroke={INK} strokeWidth="1.4" />
      <path d="M32 80 C38 88 62 88 68 80" fill="none" stroke={INK} strokeWidth="1.3" />
      <path d="M44 86 L43 97 M56 86 L57 97" stroke="#e8e2cf" strokeWidth="1.6" strokeLinecap="round" />
    </>,
    torso: <>
      <path d="M8 170 L12 106 C14 89 30 79 50 79 C70 79 86 89 88 106 L92 170Z" fill="#7d8c3c" stroke={INK} strokeWidth="1.4" />
      <path d="M30 81 C38 92 62 92 70 81" fill="none" stroke={INK} strokeWidth="1.3" />
      <path d="M44 88 L42 112 M56 88 L58 112" stroke="#e8e2cf" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M30 140 L70 140 L66 160 L34 160Z" fill="#6d7a33" stroke={INK} strokeWidth="1.2" />
      {/* phone always in hand */}
      <rect x="72" y="128" width="11" height="19" rx="2.5" fill="#1d1d22" stroke={INK} strokeWidth="1" transform="rotate(-12 77 137)" />
    </>,
  }),
  mikyung: () => ({
    skin: '#f3cdb0',
    brow: '#1c1a1a',
    back: <path d="M22 66 C18 36 30 19 50 19 C70 19 82 36 78 66 C76 72 70 72 68 66 L32 66 C30 72 24 72 22 66Z" fill="#17161a" stroke={INK} strokeWidth="1.4" />,
    front: <>
      <path d="M25 52 C24 30 36 21 50 21 C64 21 76 30 75 52 C70 40 62 32 50 32 L44 32 C36 36 29 42 25 52Z" fill="#1e1d22" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M60 24 C66 28 70 34 72 42" fill="none" stroke="#c9ccd4" strokeWidth="3" strokeLinecap="round" />
    </>,
    over: () => <>
      <rect x="32" y="46" width="15" height="11" rx="3" fill="#fff" fillOpacity=".14" stroke="#d0473f" strokeWidth="2.2" />
      <rect x="53" y="46" width="15" height="11" rx="3" fill="#fff" fillOpacity=".14" stroke="#d0473f" strokeWidth="2.2" />
      <path d="M47 50 L53 50" stroke="#d0473f" strokeWidth="2" />
    </>,
    shoulders: <>
      <path d="M14 100 C16 86 30 79 50 79 C70 79 84 86 86 100Z" fill="#26252c" stroke={INK} strokeWidth="1.4" />
      <path d="M40 79 L50 96 L60 79" fill="#f7f4ee" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M40 79 L46 100 M60 79 L54 100" stroke="#3a3942" strokeWidth="1.4" />
      <path d="M70 86 L76 96" stroke="#d0473f" strokeWidth="2.2" strokeLinecap="round" />
    </>,
    torso: <>
      <path d="M10 170 L14 108 C16 90 30 80 50 80 C70 80 84 90 86 108 L90 170Z" fill="#26252c" stroke={INK} strokeWidth="1.4" />
      <path d="M40 80 L50 110 L60 80" fill="#f7f4ee" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M38 80 L47 128 M62 80 L53 128" stroke="#3a3942" strokeWidth="1.6" />
      <rect x="18" y="122" width="22" height="30" rx="3" fill="#3b3b46" stroke={INK} strokeWidth="1.2" />
      <rect x="21" y="125" width="16" height="24" rx="1.5" fill="#9fc4ff" fillOpacity=".55" />
      <path d="M70 104 L78 120" stroke="#d0473f" strokeWidth="2.4" strokeLinecap="round" />
    </>,
  }),
  haneul: () => ({
    skin: '#f6d3b3',
    brow: '#3b2a20',
    back: <><path d="M68 28 C84 22 92 36 86 56 C84 66 78 72 74 76 C80 62 80 46 68 38Z" fill="#3b2a20" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" /><circle cx="70" cy="30" r="4" fill="#ff7aa8" stroke={INK} strokeWidth="1.1" /></>,
    front: <>
      <path d="M25 50 C23 30 36 20 50 20 C64 20 77 30 75 50 C72 38 64 30 54 30 C46 34 36 38 25 50Z" fill="#4a3426" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M30 38 L33 33 L36 38 L41 39 L37 42 L38 47 L33 44.5 L28.6 47 L29.6 42 L26 39Z" fill="#ffd34d" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
    </>,
    shoulders: <>
      <path d="M14 100 C16 86 30 79 50 79 C70 79 84 86 86 100Z" fill="#5b9bf0" stroke={INK} strokeWidth="1.4" />
      <path d="M36 80 C40 86 60 86 64 80" fill="none" stroke={INK} strokeWidth="1.2" />
      {/* headset around the neck */}
      <path d="M30 80 C30 92 70 92 70 80" fill="none" stroke="#22252e" strokeWidth="3" />
      <rect x="25" y="76" width="9" height="11" rx="3.5" fill="#22252e" /><rect x="66" y="76" width="9" height="11" rx="3.5" fill="#22252e" />
      <rect x="27" y="78" width="5" height="7" rx="2" fill="#9fd0ff" /><rect x="68" y="78" width="5" height="7" rx="2" fill="#9fd0ff" />
    </>,
    torso: <>
      <path d="M10 170 L14 108 C16 90 30 80 50 80 C70 80 84 90 86 108 L90 170Z" fill="#5b9bf0" stroke={INK} strokeWidth="1.4" />
      {[120, 132, 144, 156].map((y) => <path key={y} d={`M14 ${y} L86 ${y}`} stroke="#4a86d6" strokeWidth="1.2" />)}
      <path d="M30 81 C30 94 70 94 70 81" fill="none" stroke="#22252e" strokeWidth="3" />
      <rect x="25" y="77" width="9" height="11" rx="3.5" fill="#22252e" /><rect x="66" y="77" width="9" height="11" rx="3.5" fill="#22252e" />
      <path d="M66 140 L80 118" stroke="#f0b93b" strokeWidth="3" strokeLinecap="round" />
    </>,
  }),
  no: () => ({
    skin: '#e2b48c',
    brow: '#7d776e',
    squint: true,
    front: <>
      <path d="M25 46 C25 34 34 28 50 28 C66 28 75 34 75 46 C70 40 60 38 50 38 C40 38 30 40 25 46Z" fill="#a39d94" stroke={INK} strokeWidth="1.3" />
      {/* flat cap */}
      <path d="M22 40 C22 22 36 15 52 15 C68 15 78 24 78 36 C78 40 74 41 70 40 L24 42Z" fill="#6d6457" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M20 41 C34 36 62 34 82 38 C84 42 80 45 74 44 C58 41 36 42 22 46Z" fill="#5b5348" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M34 24 C42 20 56 20 64 24" fill="none" stroke="#857b6c" strokeWidth="1.2" />
    </>,
    over: () => <>
      {/* laugh lines */}
      <path d="M29 52 L26 50 M29 55 L26 56" stroke="#a87c5a" strokeWidth="1" strokeLinecap="round" />
      <path d="M71 52 L74 50 M71 55 L74 56" stroke="#a87c5a" strokeWidth="1" strokeLinecap="round" />
      <path d="M38 67 Q40 70 38 72 M62 67 Q60 70 62 72" fill="none" stroke="#a87c5a" strokeWidth=".9" />
    </>,
    shoulders: <>
      <path d="M14 100 C16 86 30 79 50 79 C70 79 84 86 86 100Z" fill="#e9dcc4" stroke={INK} strokeWidth="1.4" />
      <path d="M14 100 C16 88 26 81 38 80 L44 100Z M86 100 C84 88 74 81 62 80 L56 100Z" fill="#8a8070" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M44 80 L50 87 L56 80" fill="none" stroke={INK} strokeWidth="1.2" />
    </>,
    torso: <>
      <path d="M10 170 L14 108 C16 90 30 80 50 80 C70 80 84 90 86 108 L90 170Z" fill="#e9dcc4" stroke={INK} strokeWidth="1.4" />
      <path d="M10 170 L14 108 C16 92 26 83 38 81 L44 170Z M90 170 L86 108 C84 92 74 83 62 81 L56 170Z" fill="#8a8070" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M44 81 L50 90 L56 81" fill="none" stroke={INK} strokeWidth="1.2" />
      <rect x="22" y="120" width="13" height="9" rx="1.5" fill="#7a7062" stroke={INK} strokeWidth="1" />
      {/* the key ring on his belt, with the wooden whale */}
      <path d="M44 150 L56 150" stroke="#5b5348" strokeWidth="4" />
      <circle cx="60" cy="154" r="3.4" fill="none" stroke="#c8c2b6" strokeWidth="1.6" />
      <path d="M60 157 C56 162 58 167 64 166 C70 166 73 162 72 159 C70 160 68 160 66 158 C64 160 62 159 60 157Z" fill="#b07a45" stroke={INK} strokeWidth="1" />
    </>,
  }),
};

function Eyes({ e, squint, brow }: { e: Expr; squint?: boolean; brow: string }) {
  const L = 40, R = 60, Y = 52;
  const browPath: Record<Expr, [string, string]> = {
    neutral: [`M33 43 Q40 40.5 46 43`, `M54 43 Q60 40.5 67 43`],
    smile: [`M33 42 Q40 38.5 46 42`, `M54 42 Q60 38.5 67 42`],
    nervous: [`M33 42 Q40 42 46 38.5`, `M54 38.5 Q60 42 67 42`],
    shock: [`M33 38 Q40 34 46 38`, `M54 38 Q60 34 67 38`],
    sad: [`M33 44 Q40 42 46 39.5`, `M54 39.5 Q60 42 67 44`],
    angry: [`M33 39 Q40 41 46 45`, `M54 45 Q60 41 67 39`],
    think: [`M33 43 Q40 41 46 43`, `M54 40 Q60 36.5 67 39`],
  };
  const [bl, br] = browPath[e];
  const eye = (cx: number) => {
    if (e === 'smile') return <path d={`M${cx - 4.5} ${Y + 1} Q${cx} ${Y - 4.5} ${cx + 4.5} ${Y + 1}`} fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />;
    if (e === 'shock') return <><circle cx={cx} cy={Y} r="4.6" fill="#fff" stroke={INK} strokeWidth="1.4" /><circle cx={cx} cy={Y} r="1.6" fill={INK} /></>;
    if (e === 'sad') return <><path d={`M${cx - 4} ${Y - 1} L${cx + 4} ${Y - 1}`} stroke={INK} strokeWidth="1.4" strokeLinecap="round" /><ellipse cx={cx} cy={Y + 1.2} rx="2.4" ry="2" fill={INK} /></>;
    const dx = e === 'think' ? 1.6 : 0;
    const ry = squint ? 2.1 : e === 'nervous' ? 2.5 : 3;
    return <><ellipse cx={cx + dx} cy={Y} rx={squint ? 2.6 : 2.8} ry={ry} fill={INK} /><circle cx={cx + dx + 1} cy={Y - 1} r=".9" fill="#fff" /></>;
  };
  return <>
    <path d={bl} fill="none" stroke={brow} strokeWidth="2.6" strokeLinecap="round" />
    <path d={br} fill="none" stroke={brow} strokeWidth="2.6" strokeLinecap="round" />
    {eye(L)}{eye(R)}
  </>;
}

function Mouth({ e }: { e: Expr }) {
  switch (e) {
    case 'smile': return <path d="M42 64 Q50 73 58 64 Q50 67 42 64Z" fill="#a83a32" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />;
    case 'nervous': return <path d="M42 67 Q45 64.5 48 67 Q51 69.5 54 67 Q57 64.5 59 67" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />;
    case 'shock': return <ellipse cx="50" cy="67" rx="4.2" ry="5.2" fill="#7c2a24" stroke={INK} strokeWidth="1.4" />;
    case 'sad': return <path d="M43 69 Q50 63.5 57 69" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />;
    case 'angry': return <path d="M43 67 L57 67" stroke={INK} strokeWidth="2" strokeLinecap="round" />;
    case 'think': return <path d="M45 67 Q51 65 56 66.4" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />;
    default: return <path d="M44 65.5 Q50 69.5 56 65.5" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />;
  }
}

function Head({ id, expr, young }: { id: CharId; expr: Expr; young?: boolean }) {
  const L = LOOKS[id](young);
  return <g>
    {L.back}
    {/* ears + face */}
    <ellipse cx="24.5" cy="55" rx="4.2" ry="6" fill={L.skin} stroke={INK} strokeWidth="1.3" />
    <ellipse cx="75.5" cy="55" rx="4.2" ry="6" fill={L.skin} stroke={INK} strokeWidth="1.3" />
    <path d="M50 22 C66 22 76 34 76 52 C76 70 64 82 50 82 C36 82 24 70 24 52 C24 34 34 22 50 22Z" fill={L.skin} stroke={INK} strokeWidth="1.4" />
    <path d="M48 56 Q46.5 61 50 61.6" fill="none" stroke="#b07a58" strokeWidth="1.2" strokeLinecap="round" />
    <ellipse cx="34" cy="62" rx="4.6" ry="2.6" fill="#ff8b7a" opacity={expr === 'shock' || expr === 'sad' ? 0.18 : 0.4} />
    <ellipse cx="66" cy="62" rx="4.6" ry="2.6" fill="#ff8b7a" opacity={expr === 'shock' || expr === 'sad' ? 0.18 : 0.4} />
    <Eyes e={expr} squint={L.squint} brow={L.brow ?? INK} />
    <Mouth e={expr} />
    {L.front}
    {L.over?.(expr)}
    {expr === 'nervous' && <path d="M77 36 C80 41 81 44 78.5 46 C76 47.5 73.5 45 75 41Z" fill="#8fd3ff" stroke={INK} strokeWidth="1" />}
    {expr === 'angry' && <path d="M72 24 L76 28 M78 22 L77 27 M80 28 L76 29" stroke="#d0473f" strokeWidth="1.8" strokeLinecap="round" />}
    {expr === 'shock' && <path d="M20 28 L24 32 M16 36 L22 37 M80 28 L76 32 M84 36 L78 37" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />}
  </g>;
}

/** A face portrait (head and shoulders), square. */
export function Portrait({ id, expr = 'neutral', size = 64, young, className, title }: { id: CharId; expr?: Expr; size?: number; young?: boolean; className?: string; title?: string }) {
  const L = LOOKS[id](young);
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} role="img" aria-label={title}>
      <rect x="0" y="80" width="100" height="20" fill="none" />
      {L.shoulders}
      <path d="M43 76 L43 82 Q50 86 57 82 L57 76Z" fill={L.skin} stroke={INK} strokeWidth="1.2" />
      <Head id={id} expr={expr} young={young} />
    </svg>
  );
}

/** A half body for scenes (head, torso, the character's props). 100 × 170. */
export function HalfBody({ id, expr = 'neutral', height = 220, young, className }: { id: CharId; expr?: Expr; height?: number; young?: boolean; className?: string }) {
  const L = LOOKS[id](young);
  return (
    <svg viewBox="0 0 100 170" height={height} width={(height * 100) / 170} className={className} aria-hidden>
      {L.torso}
      {/* hands: up in shock, one at the chin in thought, else at the sides */}
      {expr === 'shock' ? <>
        <circle cx="20" cy="96" r="7" fill={L.skin} stroke={INK} strokeWidth="1.3" /><circle cx="80" cy="96" r="7" fill={L.skin} stroke={INK} strokeWidth="1.3" />
      </> : expr === 'think' ? <circle cx="62" cy="86" r="6.5" fill={L.skin} stroke={INK} strokeWidth="1.3" /> : null}
      <path d="M43 76 L43 84 Q50 88 57 84 L57 76Z" fill={L.skin} stroke={INK} strokeWidth="1.2" />
      <Head id={id} expr={expr} young={young} />
    </svg>
  );
}

/** A half body as an SVG group, for scenes and photos drawn in a bigger SVG: (x, y) = top-left, s = scale of 100 × 170. */
export function Figure({ id, expr = 'neutral', x, y, s, young, flip }: { id: CharId; expr?: Expr; x: number; y: number; s: number; young?: boolean; flip?: boolean }) {
  const L = LOOKS[id](young);
  const t = flip ? `translate(${x + 100 * s} ${y}) scale(${-s} ${s})` : `translate(${x} ${y}) scale(${s})`;
  return (
    <g transform={t}>
      {L.torso}
      <path d="M43 76 L43 84 Q50 88 57 84 L57 76Z" fill={L.skin} stroke={INK} strokeWidth="1.2" />
      <Head id={id} expr={expr} young={young} />
    </g>
  );
}
