// stage-composer 「작곡가」: 곡이 PUZZLSTAGE에 실린 분께 운영자가 한 분씩 드리는 프로필 아이콘 (scripts/stage/composer.sh).
// 다른 아이콘과 같은 100×100 칸의 바둑알이에요. PUZZLSTAGE의 보라 돌이 금색 헤드폰과 무지갯빛 바이저를 쓴 프로듀서고, 뒤로 음파가 빛처럼 터져요. 메달이 아니에요.
const K = '#0d0718', CX = 50, CY = 55, R = 32;
const HOLO = ['#ff5fc4', '#ffb55e', '#fff27a', '#6dffd0', '#58b8ff', '#b07bff'], VISOR = ['#ff4fb8', '#ff9d4d', '#ffe45c', '#5cf0c8', '#4aa8ff'];
const stops = (c: string[]) => c.map((v, i) => <stop key={v} offset={i / (c.length - 1)} stopColor={v} />);
/** 둘레를 한 바퀴 도는 무지갯빛 */
const hue = (deg: number) => { const x = (deg / 360) * HOLO.length, i = Math.floor(x), f = x - i, at = (h: string, k: number) => parseInt(h.slice(k, k + 2), 16), a = HOLO[i], b = HOLO[(i + 1) % HOLO.length]; return `rgb(${[1, 3, 5].map((k) => Math.round(at(a, k) * (1 - f) + at(b, k) * f)).join(',')})`; };
const LEN = [13, 5.5, 9.5, 5.5];
const RAYS = Array.from({ length: 24 }, (_, i) => { const deg = i * 15, r = ((deg - 90) * Math.PI) / 180, p = (d: number) => `${(CX + Math.cos(r) * d).toFixed(2)} ${(CY + Math.sin(r) * d).toFixed(2)}`; return { d: `M${p(37)} L${p(36.5 + LEN[i % 4])}`, c: hue(deg), w: i % 4 ? 3.4 : 4.4 }; });
const SPARKS = [[83, 18, 13, '#fff6c4'], [15.5, 23, 8.5, '#ffd9f2'], [87, 85, 7, '#d3f6ff']] as const;
const spark = (x: number, y: number, r: number) => `M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z`;
const BAND = 'M17.5 55 A32.6 33.5 0 0 1 82.5 55';

export default function ComposerStone({ id, name, size }: { id: string; name: string; size: number }) {
  const u = `cmp${id}`;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className="block shrink-0 overflow-visible" role="img" aria-label={name}>
      <defs>
        <radialGradient id={`${u}g`} gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r="50"><stop offset=".5" stopColor="#c46bff" stopOpacity=".75" /><stop offset=".78" stopColor="#ff6fc8" stopOpacity=".28" /><stop offset="1" stopColor="#ffd45e" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${u}s`} gradientUnits="userSpaceOnUse" cx="38" cy="36" r="54">{stops(['#c58bff', '#6417c4', '#1d0450'])}</radialGradient>
        <linearGradient id={`${u}c`} x1="0" y1="0" x2="0" y2="1">{stops(['#fffbe0', '#ffcf3f', '#b96a00'])}</linearGradient>
        <linearGradient id={`${u}v`} x1="0" y1="0" x2="1" y2=".35">{stops(VISOR)}</linearGradient>
        <linearGradient id={`${u}r`} gradientUnits="userSpaceOnUse" x1="20" y1="25" x2="80" y2="88">{stops(HOLO)}</linearGradient>
      </defs>
      <circle cx={CX} cy={CY} r="50" fill={`url(#${u}g)`} />
      {RAYS.map((r) => <path key={r.d} d={r.d} stroke={r.c} strokeWidth={r.w} strokeLinecap="round" />)}
      <circle cx={CX} cy={CY} r={R + 1.6} fill={K} />
      <circle cx={CX} cy={CY} r={R} fill={`url(#${u}s)`} />
      <circle cx={CX} cy={CY} r={R - 1} fill="none" stroke={`url(#${u}r)`} strokeWidth="2" />
      <ellipse cx="38" cy="33.5" rx="9" ry="3.4" fill="#fff" opacity=".7" transform="rotate(-30 38 33.5)" />
      {/* 헤드폰 */}
      <path d={BAND} fill="none" stroke={K} strokeWidth="10" strokeLinecap="round" />
      <path d={BAND} fill="none" stroke={`url(#${u}c)`} strokeWidth="6.4" strokeLinecap="round" />
      <path d="M27 35.4 A32.6 33.5 0 0 1 47 22.4" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" opacity=".9" />
      {[-1, 1].map((s) => <g key={s}><rect x={CX + s * 34.5 - 8} y="45" width="16" height="27" rx="7.6" fill={`url(#${u}c)`} stroke={K} strokeWidth="2.2" /><circle cx={CX + s * 35.6} cy="58.5" r="4.9" fill={K} /><circle cx={CX + s * 35.6} cy="58.5" r="3.1" fill="none" stroke={s < 0 ? '#ff5fc4' : '#58e6ff'} strokeWidth="1.8" /></g>)}
      {/* 바이저와 씩 웃는 입 */}
      <path d="M24.6 45.4 Q50 41 75.4 45.4 L73.6 57.6 Q71.8 65.4 63 65.2 Q55.8 65 52.8 60.6 Q50 57.4 47.2 60.6 Q44.2 65 37 65.2 Q28.2 65.4 26.4 57.6 Z" fill={`url(#${u}v)`} stroke={K} strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M30 47.8 L39.5 46.4 L33.4 60.4 L30.6 57.6 Z M43 46 L46 45.8 L39.6 61.6 L37 62 Z" fill="#fff" opacity=".6" />
      <path d="M43 73.6 Q51 78.8 59.6 71" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" />
      {SPARKS.map(([x, y, r, c]) => <path key={x} d={spark(x, y, r)} fill={c} stroke={K} strokeWidth="2.2" strokeLinejoin="round" paintOrder="stroke" />)}
    </svg>
  );
}
