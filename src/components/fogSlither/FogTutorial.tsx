import InlineSteps from '@/components/ui/InlineSteps';
import { Lamp } from './FogParts';

// The entry screen's tutorial. Its 3×3 sample is hand-made for the tutorial (not from the pool): the loop runs
// (0,0)→(2,0)→(2,1)→(1,1)→(1,2)→(0,2)→(0,0), so the numbers are 2 3 1 / 3 2 0 / 1 0 0.
const TEXT = {
  ko: [
    ['안개 속의 숫자', '슬리더링크처럼 점을 이어 고리 하나를 만들어요. 숫자는 그 칸을 두른 선의 개수예요. 그런데 칸 대부분이 안개에 덮여 있어요.'],
    ['등불을 걸면 안개가 걷혀요', '변을 「등불(선)」로 확정하면 그 변에 닿은 칸의 안개가 걷혀요. 3 옆에서 1이 나왔어요. 드러난 숫자가 다음 수를 알려 줘요.'],
    ['✕도 확정이에요', '선이 없다고 확신하는 변엔 ✕를 놓아요. ✕를 놓아도 닿은 칸이 드러나요. 0이 보이면 둘레는 모두 ✕예요.'],
    ['틀리면 등불이 꺼져요', '확정은 서버가 바로 확인해요. 틀리면 등불이 하나 꺼지고 그 변엔 흉터가 남아요. 헷갈리면 「연필」로 먼저 그려 보거나, 한 번뿐인 「새벽바람」으로 3×3을 걷어 보세요.'],
    ['고리를 닫으면 해가 떠요', '모든 변이 정해지면 고리에 불이 돌고 안개가 걷혀요. 풀어 낸 새 맵은 내 맵이 되고, 남이 더 빨리 풀면 뺏겨요.'],
  ],
  en: [
    ['Numbers in the fog', 'As in slitherlink, join the dots into one loop; a number counts the lines around its cell. But most cells are under fog.'],
    ['A lamp lifts the fog', 'Settle an edge as a Lamp (line) and the cells it touches come out of the fog. A 1 turned up beside the 3. What you uncover tells you where to go next.'],
    ['An ✕ settles too', 'Put an ✕ on an edge you know has no line. It uncovers the cells it touches as well. A 0 means ✕ all around it.'],
    ['A wrong move puts out a lamp', 'The server checks every settled edge. A wrong one puts out a lamp and leaves a scar on the edge. Unsure? Sketch with the Pencil first, or use your one Dawn Wind to clear a 3×3.'],
    ['Close the loop, see the sunrise', "When every edge is settled, light runs around the loop and the fog lifts. A new map you solve becomes yours, until someone solves it faster."],
  ],
} as const;

const NUMS = ['2', '3', '1', '3', '2', '0', '1', '0', '0'];
type Seg = [number, number, number, number];
const LOOP: Seg[] = [[0, 0, 1, 0], [1, 0, 2, 0], [2, 0, 2, 1], [2, 1, 1, 1], [1, 1, 1, 2], [1, 2, 0, 2], [0, 2, 0, 1], [0, 1, 0, 0]];

function Mini({ open, lines = [], crosses = [], scar, fresh, done = false }: {
  open: number[]; lines?: Seg[]; crosses?: [number, number][]; scar?: Seg; fresh?: number[]; done?: boolean;
}) {
  const S = 44;
  const p = (v: number) => 14 + v * S;
  return (
    <svg viewBox="0 0 160 160" width="150" height="150" aria-hidden>
      <rect width="160" height="160" rx="14" fill={done ? '#20304a' : '#0e1b2d'} />
      {done && <path d={`M${p(0)} ${p(0)} H${p(2)} V${p(1)} H${p(1)} V${p(2)} H${p(0)} Z`} fill="#ffb547" opacity="0.16" />}
      {NUMS.map((v, i) => {
        const x = i % 3, y = Math.floor(i / 3);
        const shown = open.includes(i);
        return (
          <g key={i}>
            {shown
              ? <text x={p(x) + S / 2} y={p(y) + S / 2 + 1} textAnchor="middle" dominantBaseline="middle" fontSize="22" fontWeight="700" fontFamily="Georgia, serif" fill={fresh?.includes(i) ? '#ffe3a3' : '#eef1f7'}>{v}</text>
              : <rect x={p(x) + 3} y={p(y) + 3} width={S - 6} height={S - 6} rx="12" fill="#c9d6e6" opacity="0.5" />}
            {fresh?.includes(i) && <rect x={p(x) + 4} y={p(y) + 4} width={S - 8} height={S - 8} rx="10" fill="none" stroke="#ffb547" strokeOpacity="0.55" strokeDasharray="3 4" />}
          </g>
        );
      })}
      {scar && <line x1={p(scar[0])} y1={p(scar[1])} x2={p(scar[2])} y2={p(scar[3])} stroke="#e0605a" strokeWidth="5" strokeLinecap="round" opacity="0.85" />}
      {crosses.map(([x, y]) => <path key={`${x}${y}`} d={`M${x - 5} ${y - 5} L${x + 5} ${y + 5} M${x + 5} ${y - 5} L${x - 5} ${y + 5}`} stroke="#9fb0c8" strokeWidth="2.2" strokeLinecap="round" />)}
      {lines.map(([a, b, c, d]) => <line key={`g${a}${b}${c}${d}`} x1={p(a)} y1={p(b)} x2={p(c)} y2={p(d)} stroke="#ffb547" strokeOpacity="0.35" strokeWidth="10" strokeLinecap="round" />)}
      {lines.map(([a, b, c, d]) => <line key={`l${a}${b}${c}${d}`} x1={p(a)} y1={p(b)} x2={p(c)} y2={p(d)} stroke="#fff1c9" strokeWidth="3.4" strokeLinecap="round" />)}
      {Array.from({ length: 16 }, (_, i) => <circle key={i} cx={p(i % 4)} cy={p(Math.floor(i / 4))} r="3" fill="#7b8fae" />)}
    </svg>
  );
}

/** The entry screen's tutorial cards. Server component (no client JS). */
export function FogTutorialSteps({ locale }: { locale: string }) {
  const steps = TEXT[locale === 'en' ? 'en' : 'ko'];
  const mid = (x1: number, y1: number, x2: number, y2: number): [number, number] => [14 + ((x1 + x2) / 2) * 44, 14 + ((y1 + y2) / 2) * 44];
  const visuals = [
    <Mini key="fog" open={[1, 8]} />,
    <Mini key="lamp" open={[1, 2, 8]} fresh={[2]} lines={[[2, 0, 2, 1]]} />,
    <Mini key="cross" open={[1, 2, 4, 5, 8]} fresh={[4, 5]} lines={[[2, 0, 2, 1]]} crosses={[mid(2, 1, 2, 2)]} />,
    <div key="wrong" className="flex flex-col items-center gap-2">
      <Mini open={[1, 2, 4, 5, 7, 8]} lines={[[2, 0, 2, 1]]} crosses={[mid(2, 1, 2, 2), mid(1, 2, 2, 2)]} scar={[1, 2, 2, 2]} />
      <span className="flex gap-1.5"><Lamp size={18} /><Lamp size={18} /><Lamp size={18} out /></span>
    </div>,
    <Mini key="done" open={[0, 1, 2, 3, 4, 5, 6, 7, 8]} lines={LOOP} done />,
  ];
  return <InlineSteps steps={steps.map(([title, desc], i) => ({ title, desc, visual: visuals[i] }))} />;
}
