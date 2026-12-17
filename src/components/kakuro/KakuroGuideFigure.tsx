// 카쿠로 guide pictures: the worked example of src/lib/logicGuideExamples.ts drawn like the game board
// (clue cells with their diagonal, number stones), one picture per step. Server-rendered SVG, no state.
import { KAKURO_EXAMPLE, kakuroPuzzleOf } from '@/lib/logicGuideExamples';
import { StoneDefs } from '@/components/logic/StoneFace';
import { NumberStone } from '@/components/logic/NuriStone';
import { KAKURO_ACCENT, KAKURO_INK } from './KakuroArt';

const FONT = 'ui-rounded, system-ui, sans-serif';

/** Step 0 is the bare puzzle; step i shows every digit and note up to KAKURO_EXAMPLE.steps[i - 1], that step's own cells ringed. */
export default function KakuroGuideFigure({ step }: { step: number }) {
  const puzzle = kakuroPuzzleOf(KAKURO_EXAMPLE.rows), n = puzzle.size;
  const done = new Map<number, number>(), notes = new Map<number, string>();
  const seen = KAKURO_EXAMPLE.steps.slice(0, step);
  seen.forEach((s) => {
    s.notes?.forEach(([r, c, d]) => notes.set(r * n + c, d));
    s.marks.forEach(([r, c, v]) => done.set(r * n + c, v));
  });
  const fresh = new Set(step > 0 ? [...KAKURO_EXAMPLE.steps[step - 1].marks.map(([r, c]) => r * n + c), ...(KAKURO_EXAMPLE.steps[step - 1].notes ?? []).map(([r, c]) => r * n + c)] : []);
  const prefix = `kkg${step}`;
  return (
    <svg viewBox={`-0.06 -0.06 ${n + 0.12} ${n + 0.12}`} className="block w-full rounded-[14px] bg-[#0a090c]" role="img" aria-label="Kakuro">
      <StoneDefs prefix={prefix} />
      {puzzle.black.map((black, i) => {
        const r = Math.floor(i / n), c = i % n;
        if (!black) return <rect key={`c${i}`} x={c} y={r} width={1} height={1} fill={(r + c) % 2 ? '#231f27' : '#26222a'} stroke="rgba(255,255,255,.07)" strokeWidth={0.02} />;
        const a = puzzle.across[i], d = puzzle.down[i];
        return (
          <g key={`c${i}`}>
            <rect x={c + 0.03} y={r + 0.03} width={0.94} height={0.94} rx={0.08} fill="#0f0d12" />
            {(a > 0 || d > 0) && <line x1={c + 0.1} y1={r + 0.1} x2={c + 0.9} y2={r + 0.9} stroke="rgba(255,255,255,.22)" strokeWidth={0.025} />}
            {a > 0 && <text x={c + 0.69} y={r + 0.4} textAnchor="middle" fontSize={0.32} fontWeight={900} fill="rgba(255,255,255,.86)" fontFamily={FONT}>{a}</text>}
            {d > 0 && <text x={c + 0.31} y={r + 0.86} textAnchor="middle" fontSize={0.32} fontWeight={900} fill="rgba(255,255,255,.86)" fontFamily={FONT}>{d}</text>}
          </g>
        );
      })}
      {[...notes].filter(([cell]) => !done.has(cell)).map(([cell, digits]) => {
        const r0 = Math.floor(cell / n), c0 = cell % n;
        return [...digits].map(Number).map((v) => (
          <text key={`m${cell}-${v}`} x={c0 + 0.22 + ((v - 1) % 3) * 0.28} y={r0 + 0.3 + Math.floor((v - 1) / 3) * 0.28} textAnchor="middle"
            fontSize={0.22} fontWeight={800} fill={fresh.has(cell) ? KAKURO_ACCENT : 'rgba(255,255,255,.62)'} fontFamily={FONT}>{v}</text>
        ));
      })}
      {[...done].map(([cell, v]) => (
        <NumberStone key={`v${cell}`} prefix={prefix} cx={(cell % n) + 0.5} cy={Math.floor(cell / n) + 0.52} r={0.36} value={v} ring={KAKURO_ACCENT} ink={KAKURO_INK}
          mood={step === KAKURO_EXAMPLE.steps.length ? 'happy' : 'idle'} />
      ))}
      {[...fresh].map((cell) => (
        <rect key={`f${cell}`} x={(cell % n) + 0.05} y={Math.floor(cell / n) + 0.05} width={0.9} height={0.9} rx={0.12} fill="none" stroke={KAKURO_ACCENT} strokeWidth={0.06} />
      ))}
    </svg>
  );
}
