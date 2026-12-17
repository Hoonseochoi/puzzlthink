import { generate } from '@/lib/kakuro';
import { StoneDefs } from '@/components/logic/StoneFace';
import { NumberStone } from '@/components/logic/NuriStone';

/** 카쿠로's accent (apricot) and the ink on it. */
export const KAKURO_ACCENT = '#ff9a5c';
export const KAKURO_INK = '#2b1300';
/** The board on the home card, the share image and the title screen: 6×6, this seed, solved. */
export const KAKURO_DEMO = { size: 6, seed: 20271217 } as const;

let demo: ReturnType<typeof generate> | null = null;
export const demoBoard = () => (demo ??= generate(KAKURO_DEMO.size, KAKURO_DEMO.seed));

/** The solved demo board as a bare SVG: clue cells with their diagonal, white number stones smiling in every run. */
export function KakuroTile({ prefix = 'kkt', className }: { prefix?: string; className?: string }) {
  const { puzzle, answer } = demoBoard(), n = puzzle.size;
  return (
    <svg viewBox={`-0.05 -0.05 ${n + 0.1} ${n + 0.1}`} className={className} aria-hidden>
      <StoneDefs prefix={prefix} />
      {answer.map((v, i) => {
        const r = Math.floor(i / n), c = i % n;
        if (!puzzle.black[i]) return <rect key={`c${i}`} x={c} y={r} width={1} height={1} fill={(r + c) % 2 ? '#231f27' : '#26222a'} />;
        const a = puzzle.across[i], d = puzzle.down[i];
        return (
          <g key={`c${i}`}>
            <rect x={c + 0.03} y={r + 0.03} width={0.94} height={0.94} rx={0.08} fill="#0f0d12" />
            {(a > 0 || d > 0) && <line x1={c + 0.1} y1={r + 0.1} x2={c + 0.9} y2={r + 0.9} stroke="rgba(255,255,255,.22)" strokeWidth={0.025} />}
            {a > 0 && <text x={c + 0.69} y={r + 0.4} textAnchor="middle" fontSize={0.32} fontWeight={900} fill={KAKURO_ACCENT} fontFamily="ui-rounded, system-ui, sans-serif">{a}</text>}
            {d > 0 && <text x={c + 0.31} y={r + 0.86} textAnchor="middle" fontSize={0.32} fontWeight={900} fill={KAKURO_ACCENT} fontFamily="ui-rounded, system-ui, sans-serif">{d}</text>}
          </g>
        );
      })}
      {answer.map((v, i) => (v ? <NumberStone key={`n${i}`} prefix={prefix} cx={(i % n) + 0.5} cy={Math.floor(i / n) + 0.52} r={0.36} value={v} ring={KAKURO_ACCENT} ink={KAKURO_INK} mood="happy" /> : null))}
    </svg>
  );
}

/** Home card art: the solved demo board on an apricot frame. */
export function KakuroPreview() {
  return (
    <div className="w-full -rotate-[2deg] rounded-xl bg-gradient-to-br from-[#ffd0ad] to-[#d9662c] p-1.5 shadow-xl sm:w-[66%] sm:rounded-[22px] sm:p-3 sm:shadow-2xl">
      <KakuroTile prefix="kkpv" className="block w-full rounded-[6px] bg-[#0a090c] sm:rounded-[14px]" />
    </div>
  );
}
