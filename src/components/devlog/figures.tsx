// Figures for the data-driven 개발 노트 posts: paired bar charts, a formula box, 100% stacked phase bars and small
// 슬리더링크 pattern boards. Server components (no state); they sit inside guide 'figure' blocks.
import type { ReactNode } from 'react';

/** Two series compared bin by bin (shares within each group), with a legend. Bars scale to the largest value. */
export function PairedBars({ title, bins, a, b, labels, colors = ['#2a78d6', '#eb6834'], note, unit = '%' }: {
  title: string; bins: string[]; a: number[]; b: number[]; labels: [string, string]; colors?: [string, string]; note?: string; unit?: string;
}) {
  const max = Math.max(...a, ...b, 1);
  const fmt = (v: number) => `${v < 10 && v % 1 ? v.toFixed(1) : Math.round(v)}${unit}`;
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4 sm:p-5">
      <p className="text-[14px] font-black text-white/90">{title}</p>
      <Legend items={[[labels[0], colors[0]], [labels[1], colors[1]]]} className="mt-2" />
      <div className="mt-3 space-y-1.5">
        {bins.map((bin, i) => (
          <div key={bin} className={`grid items-center gap-2 text-[12px] ${max >= 1000 ? 'grid-cols-[44px_1fr_100px] sm:grid-cols-[60px_1fr_120px]' : 'grid-cols-[68px_1fr_74px] sm:grid-cols-[86px_1fr_86px]'}`}>
            <span className="break-keep font-bold text-white/55">{bin}</span>
            <span className="flex flex-col gap-[3px]" aria-hidden>
              <span className="h-2 min-w-px rounded-r" style={{ width: `${(a[i] / max) * 100}%`, background: colors[0] }} />
              <span className="h-2 min-w-px rounded-r" style={{ width: `${(b[i] / max) * 100}%`, background: colors[1] }} />
            </span>
            <span className="flex justify-end gap-2 font-mono font-bold tabular-nums">
              <span style={{ color: colors[0] }}>{fmt(a[i])}</span><span style={{ color: colors[1] }}>{fmt(b[i])}</span>
            </span>
          </div>
        ))}
      </div>
      {note && <p className="mt-3 break-keep text-[12.5px] leading-6 text-white/50">{note}</p>}
    </div>
  );
}

export function Legend({ items, className = '' }: { items: [string, string][]; className?: string }) {
  return (
    <p className={`flex flex-wrap gap-x-4 gap-y-1 text-[12px] font-bold text-white/65 ${className}`}>
      {items.map(([label, color]) => <span key={label} className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded-[3px]" style={{ background: color }} />{label}</span>)}
    </p>
  );
}

/** A centred formula with a small explanation under it. */
export function Formula({ children, note }: { children: ReactNode; note?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.035] px-4 py-5 text-center">
      <p className="font-serif text-[18px] leading-9 text-white sm:text-[20px]">{children}</p>
      {note && <p className="mx-auto mt-2 max-w-xl break-keep text-[12.5px] leading-6 text-white/50">{note}</p>}
    </div>
  );
}

/** Rows of 100% stacked bars (e.g. five slices of a run), one row per label. */
export function StackedRows({ title, rows, parts, note }: {
  title: string; rows: { label: string; values: number[] }[]; parts: { label: string; color: string }[]; note?: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4 sm:p-5">
      <p className="text-[14px] font-black text-white/90">{title}</p>
      <Legend items={parts.map((p) => [p.label, p.color])} className="mt-2" />
      <div className="mt-3 space-y-1.5">
        {rows.map((row) => {
          const sum = row.values.reduce((s, v) => s + v, 0) || 1;
          return (
            <div key={row.label} className="grid grid-cols-[76px_1fr] items-center gap-2 text-[12px] sm:grid-cols-[96px_1fr]">
              <span className="break-keep font-bold text-white/55">{row.label}</span>
              <span className="flex h-4 overflow-hidden rounded" role="img" aria-label={`${row.label}: ${row.values.map((v, i) => `${parts[i].label} ${Math.round(v)}%`).join(', ')}`}>
                {row.values.map((v, i) => <span key={i} style={{ width: `${(v / sum) * 100}%`, background: parts[i].color }} />)}
              </span>
            </div>
          );
        })}
      </div>
      {note && <p className="mt-3 break-keep text-[12.5px] leading-6 text-white/50">{note}</p>}
    </div>
  );
}

/** Single-series horizontal bars (shares), largest first as given. */
export function Bars({ title, items, color = '#2a78d6', note, unit = '%' }: { title: string; items: { label: string; value: number; sub?: string }[]; color?: string; note?: string; unit?: string }) {
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4 sm:p-5">
      <p className="text-[14px] font-black text-white/90">{title}</p>
      <div className="mt-3 space-y-1.5">
        {items.map((it) => (
          <div key={it.label} className="grid grid-cols-[minmax(0,150px)_1fr_44px] items-center gap-2 text-[12px] sm:grid-cols-[190px_1fr_48px]">
            <span className="truncate font-bold text-white/65" title={it.sub}>{it.label}</span>
            <span className="h-2.5 min-w-px rounded-r" style={{ width: `${(it.value / max) * 100}%`, background: color }} aria-hidden />
            <span className="text-right font-mono font-bold tabular-nums text-white/75">{it.value}{unit}</span>
          </div>
        ))}
      </div>
      {note && <p className="mt-3 break-keep text-[12.5px] leading-6 text-white/50">{note}</p>}
    </div>
  );
}

// ── Small 슬리더링크 pattern boards ──────────────────────────────────────────────────────────────────────────────
/** One edge: horizontal [row of dots, column of cells] or vertical [row of cells, column of dots]. */
export type PatternSeg = { h?: [number, number]; v?: [number, number]; s: 'given' | 'line' | 'x' | 'givenx' };
const PC = 34, PP = 12;
const INK = '#3a3d48', FORCED = '#2a78d6', CROSS = '#e0533f', DOT = '#9aa0ad';

/**
 * A few cells of a board: numbers, lines already drawn (dark), and what the pattern makes certain (blue lines, red ✕).
 * `edge` marks sides that are the edge of the board (drawn as a thick hatched border).
 */
export function PatternBoard({ rows, cols, clues, segs, edge = [], label }: {
  rows: number; cols: number; clues: (number | null)[]; segs: PatternSeg[]; edge?: ('top' | 'left' | 'right' | 'bottom')[]; label: string;
}) {
  const w = cols * PC + PP * 2, h = rows * PC + PP * 2;
  const x = (c: number) => PP + c * PC, y = (r: number) => PP + r * PC;
  const ends = (s: PatternSeg): [number, number, number, number] => s.h
    ? [x(s.h[1]), y(s.h[0]), x(s.h[1] + 1), y(s.h[0])]
    : [x(s.v![1]), y(s.v![0]), x(s.v![1]), y(s.v![0] + 1)];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="block h-auto w-full rounded-xl" role="img" aria-label={label}>
      <rect width={w} height={h} fill="#f7f6f1" />
      {edge.includes('top') && <rect x={0} y={0} width={w} height={PP} fill="#d9d6cc" />}
      {edge.includes('bottom') && <rect x={0} y={h - PP} width={w} height={PP} fill="#d9d6cc" />}
      {edge.includes('left') && <rect x={0} y={0} width={PP} height={h} fill="#d9d6cc" />}
      {edge.includes('right') && <rect x={w - PP} y={0} width={PP} height={h} fill="#d9d6cc" />}
      {clues.map((v, i) => v === null ? null : (
        <text key={i} x={x(i % cols) + PC / 2} y={y(Math.floor(i / cols)) + PC / 2 + 7} textAnchor="middle" fontSize="19" fontWeight="800" fill={INK}>{v}</text>
      ))}
      {Array.from({ length: (rows + 1) * (cols + 1) }, (_, d) => <circle key={d} cx={x(d % (cols + 1))} cy={y(Math.floor(d / (cols + 1)))} r="2.4" fill={DOT} />)}
      {segs.map((s, i) => {
        const [x1, y1, x2, y2] = ends(s);
        if (s.s === 'line' || s.s === 'given') return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={s.s === 'line' ? FORCED : INK} strokeWidth="5" strokeLinecap="round" />;
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, z = 4.5;
        return <path key={i} d={`M${mx - z} ${my - z}L${mx + z} ${my + z}M${mx + z} ${my - z}L${mx - z} ${my + z}`} stroke={s.s === 'x' ? CROSS : INK} strokeWidth="2.2" strokeLinecap="round" />;
      })}
    </svg>
  );
}

export const PATTERN_KEY = {
  ko: [['이미 그은 선·✕', INK], ['그래서 확정되는 선', FORCED], ['그래서 확정되는 ✕', CROSS]] as [string, string][],
  en: [['already drawn', INK], ['line this makes certain', FORCED], ['✕ this makes certain', CROSS]] as [string, string][],
};
