// stage-composer 「작곡가」: 곡이 PUZZLSTAGE에 실린 분께 운영자가 한 분씩 드리는 프로필 아이콘 (scripts/stage/composer.sh).
// 다른 아이콘과 같은 100×100 칸의 바둑알이에요. PUZZLSTAGE의 보라 돌이 헤드폰을 쓰고 노래하고, 뒤로 오선 한 줄기가 음표를 싣고 흘러가요. 메달이 아니에요.
const K = '#160a2c', CX = 50, CY = 58, R = 34, GOLD = '#ffd45e';
/** 오선: 같은 물결을 위아래로 조금씩 옮긴 다섯 줄 */
const wave = (dy: number) => `M5 ${74 + dy * 0.9} C14 ${80 + dy} 22 ${60 + dy * 0.9} 40 ${44 + dy * 0.8} S76 ${18 + dy * 0.8} 95 ${27 + dy * 0.9}`;
function Note({ x, y, s = 1, c, tilt = 0, beam = false }: { x: number; y: number; s?: number; c: string; tilt?: number; beam?: boolean }) {
  const d = beam ? 'M-5 3 V-15 L10 -18 V0' : 'M4.4 2 V-17 Q6 -11 12.4 -9.4 Q14 -5 10.6 -1.4', heads = beam ? [[-9, 3.6], [6, 0.6]] : [[0, 3]];
  const draw = (w: number, stroke: string, grow: number) => <><path d={d} fill="none" stroke={stroke} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />{beam && <path d="M-5 -13 L10 -16" stroke={stroke} strokeWidth={w + 2.6} strokeLinecap="round" />}{heads.map(([hx, hy]) => <ellipse key={hx} cx={hx} cy={hy} rx={5.2 + grow} ry={4 + grow} fill={stroke} transform={`rotate(-20 ${hx} ${hy})`} />)}</>;
  return <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`}>{draw(6.4, K, 1.7)}{draw(2.9, c, 0)}</g>;
}

export default function ComposerStone({ id, name, size }: { id: string; name: string; size: number }) {
  const u = `cmp${id}`;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <radialGradient id={`${u}s`} gradientUnits="userSpaceOnUse" cx="38" cy="38" r="56"><stop offset="0%" stopColor="#d9a8ff" /><stop offset="42%" stopColor="#8a34d8" /><stop offset="100%" stopColor="#3c0c74" /></radialGradient>
        <linearGradient id={`${u}l`} gradientUnits="userSpaceOnUse" x1="0" y1="80" x2="100" y2="20"><stop offset="0" stopColor="#7fe9ff" /><stop offset=".5" stopColor="#ff9be6" /><stop offset="1" stopColor={GOLD} /></linearGradient>
        <linearGradient id={`${u}h`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff8dc" /><stop offset=".5" stopColor={GOLD} /><stop offset="1" stopColor="#c98612" /></linearGradient>
      </defs>
      <path d={wave(0)} fill="none" stroke={K} strokeWidth="23" opacity=".9" />
      {[-9, -4.5, 0, 4.5, 9].map((dy) => <path key={dy} d={wave(dy)} fill="none" stroke={`url(#${u}l)`} strokeWidth="2.1" strokeLinecap="round" />)}
      <circle cx={CX} cy={CY + 3} r={R} fill="#2a0752" stroke={K} strokeWidth="2.2" />
      <circle cx={CX} cy={CY} r={R} fill={`url(#${u}s)`} stroke={K} strokeWidth="2.2" />
      <ellipse cx="36" cy="38.5" rx="8" ry="3.8" fill="#fff" opacity=".75" transform="rotate(-34 36 38.5)" />
      {/* 헤드폰 */}
      <path d="M15.6 57 A34.6 34.6 0 0 1 84.4 57" fill="none" stroke={K} strokeWidth="10.4" strokeLinecap="round" />
      <path d="M15.6 57 A34.6 34.6 0 0 1 84.4 57" fill="none" stroke={`url(#${u}h)`} strokeWidth="6" strokeLinecap="round" />
      {[-1, 1].map((s) => <g key={s}><rect x={CX + s * 36 - 7.4} y="48" width="14.8" height="25" rx="7.2" fill={`url(#${u}h)`} stroke={K} strokeWidth="2.4" /><rect x={CX + s * 30.4 - 3.2} y="50.6" width="6.4" height="19.8" rx="3.2" fill="#ff4f9a" stroke={K} strokeWidth="1.8" /></g>)}
      {/* 얼굴: 음악에 빠진 눈과 노래하는 입 */}
      {[-1, 1].map((s) => <path key={s} d={`M${CX + s * 11.6 - 5} 59 Q${CX + s * 11.6} 51.6 ${CX + s * 11.6 + 5} 59`} fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" />)}
      <path d="M44.4 67.4 Q50 65.6 55.6 67.4 Q55.6 77.4 50 77.4 Q44.4 77.4 44.4 67.4 Z" fill="#2a0440" stroke="#fff" strokeWidth="1.9" strokeLinejoin="round" /><path d="M46.8 74.2 Q50 71.4 53.2 74.2 Q52.2 76.4 50 76.4 Q47.8 76.4 46.8 74.2 Z" fill="#ff6fae" />
      <Note x={83} y={23} s={1.06} c={GOLD} tilt={8} beam />
      <Note x={9} y={88} s={0.86} c="#7fe9ff" tilt={-10} />
    </svg>
  );
}
