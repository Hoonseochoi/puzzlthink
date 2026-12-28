// 공략 글의 그림: 네 가지 돌과 판정선. 훅 없는 SVG 라 서버가 한 번만 그려요. 색과 뜻은 무대(stageNotes.ts)와 같아요.
const W = 200, H = 210, LINE = 160, lane = (i: number) => 25 + i * 50;
const Frame = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto w-full max-w-[200px] rounded-[14px]" aria-hidden>
    <rect width={W} height={H} rx="14" fill="#14092c" />
    {[1, 2, 3].map((i) => <path key={i} d={`M${i * 50} 0V${H}`} stroke="#fff" strokeOpacity=".14" />)}
    <rect y={LINE} width={W} height={H - LINE} fill="#8b3fe0" fillOpacity=".22" />
    <path d={`M0 ${LINE}H${W}`} stroke="#ffb7f0" strokeWidth="4" />
    {children}
  </svg>
);
const Stone = ({ x, y, fill, edge = '#fff', r = 18 }: { x: number; y: number; fill: string; edge?: string; r?: number }) => <><ellipse cx={x} cy={y} rx={r} ry={r * 0.72} fill={fill} stroke={edge} strokeWidth="2.5" /><ellipse cx={x - r * 0.3} cy={y - r * 0.28} rx={r * 0.34} ry={r * 0.16} fill="#fff" opacity=".75" /></>;
const Finger = ({ x, y = LINE + 26 }: { x: number; y?: number }) => <circle cx={x} cy={y} r="13" fill="#fff" fillOpacity=".28" stroke="#fff" strokeWidth="2.5" strokeDasharray="4 3" />;
const arrow = (x: number, y: number, dir: -1 | 1, c: string) => <path d={`M${x + dir * 4} ${y - 9}L${x + dir * 14} ${y}L${x + dir * 4} ${y + 9}M${x - dir * 8} ${y - 9}L${x + dir * 2} ${y}L${x - dir * 8} ${y + 9}`} fill="none" stroke={c} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />;

export function StoneFigure({ kind }: { kind: 'tap' | 'hold' | 'flick' | 'slide' }) {
  if (kind === 'tap') return <Frame><Stone x={lane(2)} y={52} fill="#e9edf5" /><Stone x={lane(1)} y={LINE} fill="#e9edf5" /><Finger x={lane(1)} /></Frame>;
  if (kind === 'hold') return <Frame><rect x={lane(1) - 13} y={40} width="26" height={LINE - 40} fill="#a56bff" fillOpacity=".6" /><Stone x={lane(1)} y={40} fill="#a56bff" r={15} /><Stone x={lane(1)} y={LINE} fill="#a56bff" /><Finger x={lane(1)} /></Frame>;
  if (kind === 'flick') return <Frame><Stone x={lane(0) + 6} y={LINE - 60} fill="#ff4b55" />{arrow(lane(0) + 6, LINE - 88, -1, '#ff8a90')}<Stone x={lane(2)} y={LINE} fill="#3f8cff" />{arrow(lane(2) + 34, LINE, 1, '#8cc0ff')}<Finger x={lane(2)} /><path d={`M${lane(2) + 16} ${LINE + 26}h22`} stroke="#fff" strokeWidth="2.5" strokeDasharray="4 3" /></Frame>;
  return <Frame><path d={`M${lane(1)} ${LINE}V${LINE - 50}L${lane(2)} ${LINE - 92}V40`} fill="none" stroke="#3fd67a" strokeOpacity=".6" strokeWidth="26" strokeLinejoin="round" /><Stone x={lane(2)} y={40} fill="#3fd67a" r={15} /><Stone x={lane(1)} y={LINE} fill="#3fd67a" /><Finger x={lane(1)} /><path d={`M${lane(1) + 17} ${LINE + 26}h16`} stroke="#fff" strokeWidth="2.5" strokeDasharray="4 3" /></Frame>;
}

/** 자판에서 누르는 네 자리 */
export function KeysFigure({ left, right }: { left: string; right: string }) {
  return (
    <svg viewBox="0 0 340 112" className="mx-auto w-full max-w-[340px]" aria-hidden>
      {['A', 'S', 'K', 'L'].map((k, i) => { const x = 14 + i * 66 + (i > 1 ? 56 : 0); return <g key={k}><rect x={x} y={14} width="56" height="56" rx="11" fill={i < 2 ? '#ff4b55' : '#3f8cff'} fillOpacity=".28" stroke={i < 2 ? '#ff8a90' : '#8cc0ff'} strokeWidth="2.5" /><text x={x + 28} y={51} textAnchor="middle" fontSize="26" fontWeight="900" fill="#fff">{k}</text></g>; })}
      <text x="75" y="97" textAnchor="middle" fontSize="16" fontWeight="800" fill="#ff9da3">{left}</text><text x="263" y="97" textAnchor="middle" fontSize="16" fontWeight="800" fill="#9cc8ff">{right}</text>
    </svg>
  );
}
