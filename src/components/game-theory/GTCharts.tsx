// Small static charts for the data-backed game-theory articles (퍼즐의 게임이론). Server components, plain SVG:
// thin bars anchored to a baseline, a recessive grid, a legend when there are two series, optional 95% interval
// whiskers, and a <title> on every bar for the hover tooltip. Colours: slot 1 = the site's data yellow, slot 2 =
// blue (checked together on the dark card surface: lightness band, chroma, colour-blind and normal-vision separation).
// The viewBox is phone-sized (360 wide) so text stays readable at 375px; a category label may hold "\n" line breaks.

export const GT_SERIES = ['#c98500', '#3987e5'] as const;

export type GTBarSeries = {
  name: string;
  values: (number | null)[];
  /** Optional [low, high] per category, drawn as a whisker. */
  ci?: (readonly [number, number] | null)[];
};

/** Vertical bars, one group per category; up to two series side by side. */
export function GTBarChart({ categories, series, max, unit = '%', label, xLabel, decimals = 1 }: {
  categories: string[]; series: GTBarSeries[]; max?: number; unit?: string; label: string; xLabel?: string; decimals?: number;
}) {
  const lines = Math.max(...categories.map((c) => c.split('\n').length));
  const W = 360, L = 30, R = 6, T = series.length > 1 ? 12 + 18 * series.length : 18;
  const plotH = 150, catH = 8 + 14 * lines, B = catH + (xLabel ? 20 : 4);
  const H = T + plotH + B, plotW = W - L - R;
  const all = series.flatMap((s) => [...s.values.filter((v): v is number => v !== null), ...(s.ci ?? []).flatMap((c) => (c ? [c[1]] : []))]);
  const step = niceStep((max ?? Math.max(1, ...all)) / 4);
  const top = max ?? Math.ceil(Math.max(1, ...all) / step) * step;
  const ticks = Array.from({ length: Math.floor(top / step + 1e-9) + 1 }, (_, i) => i * step);
  const y = (v: number) => T + plotH - (v / top) * plotH;
  const groupW = plotW / categories.length;
  const gap = 2;
  const barW = Math.min(28, (groupW * 0.7 - gap * (series.length - 1)) / series.length);
  const fmt = (v: number) => `${Number(v.toFixed(decimals))}${unit}`;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={label}>
      {series.length > 1 && series.map((s, i) => (
        <g key={s.name} transform={`translate(${L}, ${4 + i * 18})`}>
          <rect width={11} height={11} rx={3} fill={GT_SERIES[i]} />
          <text x={17} y={9.5} fontSize={11.5} fill="currentColor" fillOpacity={0.75}>{s.name}</text>
        </g>
      ))}
      {ticks.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="currentColor" strokeOpacity={t === 0 ? 0.35 : 0.08} />
          <text x={L - 5} y={y(t) + 3.5} textAnchor="end" fontSize={10} fill="currentColor" fillOpacity={0.45}>{Number(t.toFixed(1))}</text>
        </g>
      ))}
      {categories.map((c, ci) => {
        const gx = L + ci * groupW + (groupW - (barW * series.length + gap * (series.length - 1))) / 2;
        return (
          <g key={c}>
            {series.map((s, si) => {
              const v = s.values[ci];
              if (v === null || v === undefined) return null;
              const x = gx + si * (barW + gap);
              const h = Math.max(0, y(0) - y(v));
              const r = Math.min(4, h / 2, barW / 2);
              const whisk = s.ci?.[ci];
              return (
                <g key={s.name}>
                  <title>{`${c.replace(/\n/g, ' ')} · ${s.name}: ${fmt(v)}${whisk ? ` (95%: ${whisk[0]}–${whisk[1]})` : ''}`}</title>
                  {/* rounded data end, square baseline */}
                  <path d={`M${x},${y(0)} V${y(v) + r} Q${x},${y(v)} ${x + r},${y(v)} H${x + barW - r} Q${x + barW},${y(v)} ${x + barW},${y(v) + r} V${y(0)} Z`} fill={GT_SERIES[si]} />
                  {whisk && (
                    <g stroke="currentColor" strokeOpacity={0.7} strokeWidth={1.5}>
                      <line x1={x + barW / 2} x2={x + barW / 2} y1={y(whisk[0])} y2={y(whisk[1])} />
                      <line x1={x + barW / 2 - 4} x2={x + barW / 2 + 4} y1={y(whisk[1])} y2={y(whisk[1])} />
                      <line x1={x + barW / 2 - 4} x2={x + barW / 2 + 4} y1={y(whisk[0])} y2={y(whisk[0])} />
                    </g>
                  )}
                  {series.length === 1 && (
                    <text x={x + barW / 2} y={(whisk ? y(whisk[1]) : y(v)) - 5} textAnchor="middle" fontSize={10.5} fontWeight={700} fill="currentColor" fillOpacity={0.85}>{fmt(v)}</text>
                  )}
                  {/* a wider invisible target for the tooltip */}
                  <rect x={x - 3} y={T} width={barW + 6} height={plotH} fill="transparent" />
                </g>
              );
            })}
            <text x={L + ci * groupW + groupW / 2} y={T + plotH + 15} textAnchor="middle" fontSize={10.5} fill="currentColor" fillOpacity={0.7}>
              {c.split('\n').map((line, li) => <tspan key={li} x={L + ci * groupW + groupW / 2} dy={li ? 13 : 0}>{line}</tspan>)}
            </text>
          </g>
        );
      })}
      {xLabel && <text x={L + plotW / 2} y={H - 5} textAnchor="middle" fontSize={10.5} fill="currentColor" fillOpacity={0.45}>{xLabel}</text>}
    </svg>
  );
}

/** A round tick step near `raw`: 1, 2, 2.5 or 5 times a power of ten. */
function niceStep(raw: number) {
  const p = 10 ** Math.floor(Math.log10(raw));
  for (const s of [1, 2, 2.5, 5, 10]) if (s * p >= raw) return s * p;
  return 10 * p;
}
