// 리듬게임 글의 그림. 훅 없는 SVG 라 서버가 한 번만 그려요. 다른 게임의 화면이나 로고는 쓰지 않아요.
const INK = '#14092c', LINE = '#ffb7f0', TAP = '#e9edf5', HOLD = '#a56bff', LEFT = '#ff6b78', RIGHT = '#6aa9ff', SUB = 'rgba(255,255,255,.62)';
const Text = ({ x, y, children, fill = '#fff', size = 13, anchor = 'middle' }: { x: number; y: number; children: React.ReactNode; fill?: string; size?: number; anchor?: 'start' | 'middle' | 'end' }) => (
  <text x={x} y={y} textAnchor={anchor} fontSize={size} fontWeight="800" fill={fill}>{children}</text>
);

type OffsetText = Record<'before' | 'after' | 'out' | 'ear' | 'tap' | 'late' | 'judge' | 'ok' | 'shift', string>;
function OffsetRow({ y, fixed, t }: { y: number; fixed: boolean; t: OffsetText }) {
  const a = 70, b = 230;
  return (
    <g>
      <Text x={14} y={y - 52} anchor="start" size={14} fill={fixed ? '#7fe3a3' : '#ff9da3'}>{fixed ? t.after : t.before}</Text>
      <path d={`M20 ${y}H340`} stroke="#fff" strokeOpacity=".25" strokeWidth="2" />
      <rect x={(fixed ? b : a) - 16} y={y - 15} width="32" height="30" rx="8" fill={fixed ? '#7fe3a3' : LINE} fillOpacity=".28" stroke={fixed ? '#7fe3a3' : LINE} strokeWidth="2" />
      <circle cx={a} cy={y} r="6" fill={LINE} /><circle cx={b} cy={y} r="8" fill="#fff" />
      <path d={`M${a + 22} ${y - 24}H${b - 12}M${b - 20} ${y - 30}L${b - 12} ${y - 24}L${b - 20} ${y - 18}`} fill="none" stroke={SUB} strokeWidth="2" />
      <Text x={(a + b) / 2 + 4} y={y - 32} fill={SUB} size={12}>{fixed ? t.shift : t.late}</Text>
      <Text x={a} y={y + 34} size={12} fill={LINE}>{t.out}</Text>
      <Text x={b} y={y + 34} size={12}>{`${t.ear} · ${t.tap}`}</Text>
      <Text x={b} y={y + 52} size={12} fill={fixed ? '#7fe3a3' : '#ff9da3'}>{fixed ? t.ok : t.judge}</Text>
    </g>
  );
}

/** 소리 하나가 기기를 떠나 귀에 닿고 손이 누르기까지. 위: 맞추기 전, 아래: 오프셋을 넣은 뒤 */
export function OffsetFigure({ en = false }: { en?: boolean }) {
  const t = en
    ? { before: 'Before', after: 'After setting the offset', out: 'sound sent', ear: 'you hear it', tap: 'you tap', late: 'delay', judge: 'judged late', ok: 'judged on time', shift: 'judging moved by the same delay' }
    : { before: '맞추기 전', after: '오프셋을 넣은 뒤', out: '소리를 보냄', ear: '귀에 들림', tap: '누름', late: '늦는 만큼', judge: '늦음으로 판정', ok: '제때로 판정', shift: '판정도 같은 만큼 뒤로' };
  return <svg viewBox="0 0 360 290" className="w-full rounded-[14px]" style={{ background: INK }} aria-hidden><OffsetRow y={84} fixed={false} t={t} /><OffsetRow y={222} fixed t={t} /></svg>;
}

export type Pattern = 'jack' | 'trill' | 'stairs' | 'chord' | 'jumpstream' | 'hold';
/** 아래(먼저 치는 것)부터 위로, 줄 번호 0~3 */
const NOTES: Record<Pattern, number[][]> = {
  jack: [[1], [1], [1], [1], [1]],
  trill: [[1], [2], [1], [2], [1], [2]],
  stairs: [[0], [1], [2], [3], [2], [1]],
  chord: [[0, 3], [], [1, 2], [], [0, 2]],
  jumpstream: [[0, 2], [1], [3], [2], [0, 1], [3]],
  hold: [[1], [3], [2], [3], [2]],
};
export function PatternFigure({ kind }: { kind: Pattern }) {
  return (
    <svg viewBox="0 0 200 200" className="mx-auto w-full max-w-[180px] rounded-[14px]" aria-hidden>
      <rect width="200" height="200" rx="14" fill={INK} />
      {[1, 2, 3].map((i) => <path key={i} d={`M${i * 50} 0V200`} stroke="#fff" strokeOpacity=".14" />)}
      <path d="M0 176H200" stroke={LINE} strokeWidth="4" />
      {kind === 'hold' && <rect x="13" y="20" width="24" height="156" rx="6" fill={HOLD} fillOpacity=".6" />}
      {NOTES[kind].map((row, r) => row.map((l) => <rect key={`${r}-${l}`} x={l * 50 + 6} y={168 - r * 29} width="38" height="15" rx="6" fill={l < 2 ? LEFT : RIGHT} stroke={TAP} strokeWidth="1.5" />))}
    </svg>
  );
}

function KeySet({ y, keys, note }: { y: number; keys: string[]; note: string }) {
  return (
    <g>
      {keys.map((k, i) => { const x = 26 + i * 64 + (i > 1 ? 44 : 0); return <g key={k}><rect x={x} y={y} width="54" height="54" rx="11" fill={i < 2 ? LEFT : RIGHT} fillOpacity=".25" stroke={i < 2 ? LEFT : RIGHT} strokeWidth="2.5" /><Text x={x + 27} y={y + 35} size={22}>{k}</Text></g>; })}
      <Text x={170} y={y + 76} fill={SUB}>{note}</Text>
    </g>
  );
}

/** 4키에서 많이 쓰는 두 가지 손 배치 */
export function HandsFigure({ en = false }: { en?: boolean }) {
  return (
    <svg viewBox="0 0 340 212" className="mx-auto w-full max-w-[340px]" aria-hidden>
      <KeySet y={6} keys={['D', 'F', 'J', 'K']} note={en ? 'middle · index | index · middle' : '중지 · 검지 | 검지 · 중지'} />
      <KeySet y={112} keys={['A', 'S', 'K', 'L']} note={en ? 'ring · middle | middle · ring' : '약지 · 중지 | 중지 · 약지'} />
    </svg>
  );
}

const Label = ({ y, x, children }: { y: number; x: number; children: React.ReactNode }) => <><path d={`M${x} ${y}H222`} stroke={SUB} strokeWidth="1.5" strokeDasharray="3 3" /><Text x={228} y={y + 5} anchor="start" size={14}>{children}</Text></>;
/** 건반형 화면의 이름표 */
export function ScreenFigure({ en = false }: { en?: boolean }) {
  const t = en ? ['lane', 'note', 'hold note', 'judgement line', 'judgement', 'combo'] : ['레인', '노트', '롱노트', '판정선', '판정', '콤보'];
  return (
    <svg viewBox="0 0 350 270" className="w-full" aria-hidden>
      <rect x="10" width="200" height="270" rx="14" fill={INK} />
      {[1, 2, 3].map((i) => <path key={i} d={`M${10 + i * 50} 0V270`} stroke="#fff" strokeOpacity=".16" />)}
      <rect x="160" width="50" height="230" fill="#fff" fillOpacity=".07" />
      <rect x="123" y="82" width="24" height="70" rx="6" fill={HOLD} fillOpacity=".7" />
      <rect x="116" y="146" width="38" height="15" rx="6" fill={HOLD} stroke={TAP} strokeWidth="1.5" />
      <rect x="66" y="52" width="38" height="15" rx="6" fill={LEFT} stroke={TAP} strokeWidth="1.5" />
      <path d="M10 230H210" stroke={LINE} strokeWidth="4" />
      <Text x={62} y={176} fill="#ffe08a" size={16}>PERFECT</Text><Text x={62} y={202} size={18}>128</Text>
      <Label y={22} x={196}>{t[0]}</Label><Label y={59} x={106}>{t[1]}</Label><Label y={118} x={150}>{t[2]}</Label>
      <Label y={172} x={106}>{t[4]}</Label><Label y={197} x={86}>{t[5]}</Label><Label y={230} x={212}>{t[3]}</Label>
    </svg>
  );
}

const Cell = ({ x, y, label, children }: { x: number; y: number; label: string; children: React.ReactNode }) => <g transform={`translate(${x} ${y})`}><rect width="166" height="128" rx="14" fill={INK} />{children}<Text x={83} y={114} size={13}>{label}</Text></g>;
/** 조작 장치의 갈래: 건반 다섯 개와 턴테이블, 화살표 발판 네 개, 다섯 개, 자판 네 키 */
export function ControlsFigure({ en = false }: { en?: boolean }) {
  const t = en ? ['5 keys and a turntable', '4 arrow panels', '5 panels', '4 keys'] : ['건반 5개와 턴테이블', '화살표 발판 4개', '발판 5개', '자판 4키'];
  const pad = (x: number, y: number, c: string) => <rect key={`${x}-${y}`} x={x} y={y} width="24" height="24" rx="5" fill={c} fillOpacity=".75" />;
  return (
    <svg viewBox="0 0 344 268" className="w-full" aria-hidden>
      <Cell x={0} y={0} label={t[0]}><circle cx="38" cy="50" r="24" fill="#fff" fillOpacity=".12" stroke={LINE} strokeWidth="2.5" /><circle cx="38" cy="50" r="4" fill={LINE} />{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={74 + i * 16} y={i % 2 ? 20 : 46} width="14" height="34" rx="3" fill={i % 2 ? RIGHT : TAP} />)}</Cell>
      <Cell x={178} y={0} label={t[1]}>{pad(71, 10, LEFT)}{pad(43, 38, RIGHT)}{pad(99, 38, RIGHT)}{pad(71, 66, LEFT)}</Cell>
      <Cell x={0} y={140} label={t[2]}>{pad(43, 10, LEFT)}{pad(99, 10, LEFT)}{pad(71, 38, '#ffe08a')}{pad(43, 66, RIGHT)}{pad(99, 66, RIGHT)}</Cell>
      <Cell x={178} y={140} label={t[3]}>{[0, 1, 2, 3].map((i) => <rect key={i} x={19 + i * 30 + (i > 1 ? 10 : 0)} y="38" width="26" height="26" rx="6" fill={i < 2 ? LEFT : RIGHT} fillOpacity=".75" />)}</Cell>
    </svg>
  );
}
