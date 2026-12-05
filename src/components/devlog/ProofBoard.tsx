// Small 슬리더링크 boards for the pattern-proof post, in the game's Classic board colours (src/lib/slitherTheme.ts):
// lavender board, purple dots and Georgia numbers. Clue cells of the pattern get a light tint; certain lines are the
// game's line colour, certain ✕ are red, and what only the one-loop rule makes certain is drawn dashed. Server component.
import type { PatternSeg } from '@/components/devlog/figures';

const CELL = 34, PAD = 12;
const BG = '#eceeff', DOTC = '#5b45c9', NUM = '#5b45c9', LINE = '#2c1f78', CROSS = '#e0533f', LOOP = '#8f7cff', EDGE = '#c9c1f3', TINT = '#dcd6ff';
type Side = 'top' | 'left' | 'right' | 'bottom';

export function ProofBoard({ rows, cols, clues, edge = [], local = [], loop = [], label, tint = true }: {
  rows: number; cols: number; clues: (number | null)[]; edge?: Side[];
  /** Certain from numbers and dots alone (s: 'line' | 'x'), or answer lines (s: 'given'). */
  local?: PatternSeg[];
  /** Certain only with the one-loop rule: drawn dashed. */
  loop?: PatternSeg[];
  label: string;
  /** Tint the numbered cells (off for a whole puzzle). */
  tint?: boolean;
}) {
  const w = cols * CELL + PAD * 2, h = rows * CELL + PAD * 2;
  const x = (c: number) => PAD + c * CELL, y = (r: number) => PAD + r * CELL;
  const ends = (s: PatternSeg): [number, number, number, number] => s.h
    ? [x(s.h[1]), y(s.h[0]), x(s.h[1] + 1), y(s.h[0])]
    : [x(s.v![1]), y(s.v![0]), x(s.v![1]), y(s.v![0] + 1)];
  const seg = (s: PatternSeg, i: number, dashed: boolean) => {
    const [x1, y1, x2, y2] = ends(s);
    if (s.s === 'line' || s.s === 'given') {
      return <line key={`${dashed ? 'l' : 's'}${i}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={dashed ? LOOP : LINE} strokeWidth="5" strokeLinecap="round" strokeDasharray={dashed ? '6 5' : undefined} />;
    }
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, z = 4.5;
    return <path key={`${dashed ? 'l' : 's'}${i}`} d={`M${mx - z} ${my - z}L${mx + z} ${my + z}M${mx + z} ${my - z}L${mx - z} ${my + z}`} stroke={dashed ? LOOP : CROSS} strokeWidth="2.4" strokeLinecap="round" />;
  };
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="block h-auto w-full rounded-xl" role="img" aria-label={label}>
      <rect width={w} height={h} fill={BG} />
      {edge.includes('top') && <rect x={0} y={0} width={w} height={PAD} fill={EDGE} />}
      {edge.includes('bottom') && <rect x={0} y={h - PAD} width={w} height={PAD} fill={EDGE} />}
      {edge.includes('left') && <rect x={0} y={0} width={PAD} height={h} fill={EDGE} />}
      {edge.includes('right') && <rect x={w - PAD} y={0} width={PAD} height={h} fill={EDGE} />}
      {tint && clues.map((v, i) => v === null ? null : <rect key={`t${i}`} x={x(i % cols)} y={y(Math.floor(i / cols))} width={CELL} height={CELL} fill={TINT} />)}
      {clues.map((v, i) => v === null ? null : (
        <text key={i} x={x(i % cols) + CELL / 2} y={y(Math.floor(i / cols)) + CELL / 2 + 7} textAnchor="middle" fontSize="20" fontFamily="Georgia, 'Times New Roman', serif" fontWeight="600" fill={NUM}>{v}</text>
      ))}
      {Array.from({ length: (rows + 1) * (cols + 1) }, (_, d) => <circle key={`d${d}`} cx={x(d % (cols + 1))} cy={y(Math.floor(d / (cols + 1)))} r="2.4" fill={DOTC} />)}
      {loop.map((s, i) => seg(s, i, true))}
      {local.map((s, i) => seg(s, i, false))}
    </svg>
  );
}

export const PROOF_KEY = {
  ko: [['모든 경우에 선', LINE], ['모든 경우에 ✕', CROSS], ['고리는 하나라는 규칙까지 쓰면 확정 (점선)', LOOP], ['판의 가장자리', EDGE]] as [string, string][],
  en: [['line in every case', LINE], ['✕ in every case', CROSS], ['certain once you use the one-loop rule (dashed)', LOOP], ['edge of the board', EDGE]] as [string, string][],
};
