// Charts for the solved-strategy half of 퍼즐의 게임이론 (articles solving-black-white, time-auction-equilibrium,
// indian-poker-equilibrium, russian-roulette-odds); data from scripts/game-theory/*.
// Server components with no state; they sit inside GTBlock 'figure' blocks. Vertical two-series bars use the shared
// GTBarChart (./GTCharts); these cover what it does not: 100% stacked rows, three series and long horizontal labels.
import type { ReactNode } from 'react';
import { Legend } from '@/components/devlog/figures';

export type GTSeries = { label: string; color: string };

/**
 * Grouped horizontal bars: one row per label, one bar per series. Bars scale to `max` (default: the largest value).
 * `unit` is appended to each value ('%', 's', ' chips' …); `digits` sets the decimals shown.
 */
export function GroupedBars({ title, rows, series, unit = '%', digits = 0, max, note }: {
  title: string;
  rows: { label: string; values: number[] }[];
  series: GTSeries[];
  unit?: string;
  digits?: number;
  max?: number;
  note?: string;
}) {
  const top = max ?? Math.max(1e-9, ...rows.flatMap((r) => r.values));
  const fmt = (v: number) => `${v.toFixed(digits)}${unit}`;
  return (
    <div className="text-left">
      <p className="text-[14px] font-black text-white/90">{title}</p>
      {series.length > 1 && <Legend items={series.map((s) => [s.label, s.color])} className="mt-2" />}
      <div className="mt-3 space-y-2">
        {rows.map((row) => (
          <div key={row.label} className="grid grid-cols-[72px_1fr] items-center gap-2 text-[12px] sm:grid-cols-[104px_1fr]">
            <span className="break-keep font-bold leading-4 text-white/60">{row.label}</span>
            <span className="flex flex-col gap-[3px]">
              {row.values.map((v, i) => (
                <span key={i} className="flex items-center gap-2" role="img" aria-label={`${row.label} · ${series[i]?.label ?? ''}: ${fmt(v)}`}>
                  <span className="h-2.5 min-w-px shrink-0 rounded-r" style={{ width: `${Math.max(0, Math.min(1, v / top)) * 78}%`, background: series[i]?.color ?? '#888' }} />
                  <span className="font-mono text-[11.5px] font-bold tabular-nums" style={{ color: series[i]?.color ?? '#aaa' }}>{fmt(v)}</span>
                </span>
              ))}
            </span>
          </div>
        ))}
      </div>
      {note && <p className="mt-3 break-keep text-[12.5px] leading-6 text-white/50">{note}</p>}
    </div>
  );
}

/** 100% stacked rows (e.g. win / draw / loss), with the share printed inside each segment when it fits. */
export function ShareRows({ title, rows, parts, note }: {
  title: string;
  rows: { label: string; values: number[] }[];
  parts: GTSeries[];
  note?: string;
}) {
  return (
    <div className="text-left">
      <p className="text-[14px] font-black text-white/90">{title}</p>
      <Legend items={parts.map((p) => [p.label, p.color])} className="mt-2" />
      <div className="mt-3 space-y-1.5">
        {rows.map((row) => {
          const sum = row.values.reduce((s, v) => s + v, 0) || 1;
          return (
            <div key={row.label} className="grid grid-cols-[72px_1fr] items-center gap-2 text-[12px] sm:grid-cols-[104px_1fr]">
              <span className="break-keep font-bold leading-4 text-white/60">{row.label}</span>
              <span className="flex h-5 overflow-hidden rounded" role="img" aria-label={`${row.label}: ${row.values.map((v, i) => `${parts[i].label} ${Math.round((v / sum) * 100)}%`).join(', ')}`}>
                {row.values.map((v, i) => {
                  const pct = (v / sum) * 100;
                  return (
                    <span key={i} className="flex items-center justify-center overflow-hidden font-mono text-[10.5px] font-black text-black/75" style={{ width: `${pct}%`, background: parts[i].color }}>
                      {pct >= 9 ? `${Math.round(pct)}` : ''}
                    </span>
                  );
                })}
              </span>
            </div>
          );
        })}
      </div>
      {note && <p className="mt-3 break-keep text-[12.5px] leading-6 text-white/50">{note}</p>}
    </div>
  );
}

/** A title above and a note below another chart (e.g. GTBarChart from ./GTCharts), matching the charts in this file. */
export function Titled({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <div className="text-left">
      <p className="mb-2 text-[14px] font-black text-white/90">{title}</p>
      {children}
      {note && <p className="mt-2 break-keep text-[12.5px] leading-6 text-white/50">{note}</p>}
    </div>
  );
}
