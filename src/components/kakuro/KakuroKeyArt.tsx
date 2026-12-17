import { runs } from '@/lib/kakuro';
import { StoneDefs } from '@/components/logic/StoneFace';
import { NumberStone } from '@/components/logic/NuriStone';
import { Svg, at } from '@/components/titleScreen/LogicScenes';
import { KAKURO_ACCENT, KAKURO_INK, demoBoard } from './KakuroArt';

// The scene, worked out once per server: the demo board fills run by run (white stones pop in, then the clue lights up).
const SCENE = (() => {
  const { puzzle, answer } = demoBoard(), n = puzzle.size;
  const order: { cell: number; s: number }[] = [], lit = new Map<string, number>(), placed = new Set<number>();
  let s = 0.5;
  for (const run of runs(puzzle).filter((r) => r.dir === 'across')) {
    for (const cell of run.cells) if (!placed.has(cell)) { placed.add(cell); order.push({ cell, s }); s += 0.17; }
    lit.set(`a${run.clue}`, s);
  }
  // Down clues light once their last stone is in.
  for (const run of runs(puzzle).filter((r) => r.dir === 'down')) lit.set(`d${run.clue}`, Math.max(...run.cells.map((c) => order.find((o) => o.cell === c)!.s)) + 0.2);
  return { puzzle, answer, n, order, lit };
})();

/** Title-screen key art: the 6×6 demo board solving itself with PUZZLTHINK's number stones. */
export function KakuroKeyArt() {
  const { puzzle, answer, n, order, lit } = SCENE;
  const step = 260 / n, x0 = 20;
  return (
    <Svg>
      <rect x={x0 - 8} y={x0 - 8} width={n * step + 16} height={n * step + 16} rx={18} fill="#0a090c" stroke={`${KAKURO_ACCENT}55`} strokeWidth={2} />
      <g transform={`translate(${x0} ${x0}) scale(${step})`}>
        <StoneDefs prefix="kka" />
        {answer.map((_, i) => {
          const r = Math.floor(i / n), c = i % n;
          if (!puzzle.black[i]) return <rect key={`c${i}`} x={c} y={r} width={1} height={1} fill={(r + c) % 2 ? '#231f27' : '#26222a'} />;
          const a = puzzle.across[i], d = puzzle.down[i];
          return (
            <g key={`c${i}`}>
              <rect x={c + 0.03} y={r + 0.03} width={0.94} height={0.94} rx={0.08} fill="#0f0d12" />
              {(a > 0 || d > 0) && <line x1={c + 0.1} y1={r + 0.1} x2={c + 0.9} y2={r + 0.9} stroke="rgba(255,255,255,.22)" strokeWidth={0.025} />}
              {a > 0 && <text x={c + 0.69} y={r + 0.4} textAnchor="middle" fontSize={0.32} fontWeight={900} fill="rgba(255,255,255,.8)" fontFamily="ui-rounded, system-ui, sans-serif">{a}</text>}
              {a > 0 && <text className="ka-fade" style={at(lit.get(`a${i}`) ?? 0)} x={c + 0.69} y={r + 0.4} textAnchor="middle" fontSize={0.32} fontWeight={900} fill={KAKURO_ACCENT} fontFamily="ui-rounded, system-ui, sans-serif">{a}</text>}
              {d > 0 && <text x={c + 0.31} y={r + 0.86} textAnchor="middle" fontSize={0.32} fontWeight={900} fill="rgba(255,255,255,.8)" fontFamily="ui-rounded, system-ui, sans-serif">{d}</text>}
              {d > 0 && <text className="ka-fade" style={at(lit.get(`d${i}`) ?? 0)} x={c + 0.31} y={r + 0.86} textAnchor="middle" fontSize={0.32} fontWeight={900} fill={KAKURO_ACCENT} fontFamily="ui-rounded, system-ui, sans-serif">{d}</text>}
            </g>
          );
        })}
        {order.map(({ cell, s }) => (
          <g key={`n${cell}`} className="ka-pop" style={at(s)}>
            <NumberStone prefix="kka" cx={(cell % n) + 0.5} cy={Math.floor(cell / n) + 0.52} r={0.36} value={answer[cell]} ring={KAKURO_ACCENT} ink={KAKURO_INK} mood="happy" />
          </g>
        ))}
      </g>
    </Svg>
  );
}
