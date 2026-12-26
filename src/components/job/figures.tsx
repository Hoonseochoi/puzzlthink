// Drawings of 취업띵크 questions, all from data: 도형추리 figures, charts, 도식추리 flows. No hooks, so the practice
// player, the articles and the printed paper share them. Black on white so that they print as they look.
import type { CodeFlow, Fig, FigFamily, JobChart } from '@/content/job/types';

const INK = '#14203a';
export const JOB_BLUE = '#2f5bd3';
/** The second series of a chart (orange beside the blue; checked for colour blindness, hatched for paper). */
export const JOB_ORANGE = '#d9730d';

/** A point on the circle, `t` eighths clockwise from the top. */
const at = (t: number, r: number) => `${(50 + r * Math.sin((t * Math.PI) / 4)).toFixed(2)} ${(50 - r * Math.cos((t * Math.PI) / 4)).toFixed(2)}`;
const SQUARE = ['50 2', '98 2', '98 50', '98 98', '50 98', '2 98', '2 50', '2 2'];

/** One path per cell, in the cell order of FigFamily. */
const CELLS: Record<FigFamily, string[]> = {
  grid3: grid(3), grid4: grid(4),
  wheel8: Array.from({ length: 8 }, (_, i) => `M50 50L${at(i, 48)}A48 48 0 0 1 ${at(i + 1, 48)}Z`),
  wheel16: [
    ...Array.from({ length: 8 }, (_, i) => `M${at(i, 27)}L${at(i, 48)}A48 48 0 0 1 ${at(i + 1, 48)}L${at(i + 1, 27)}A27 27 0 0 0 ${at(i, 27)}Z`),
    ...Array.from({ length: 8 }, (_, i) => `M50 50L${at(i, 27)}A27 27 0 0 1 ${at(i + 1, 27)}Z`),
  ],
  tri8: SQUARE.map((p, i) => `M50 50L${p}L${SQUARE[(i + 1) % 8]}Z`),
  tri16: [[2, 2], [50, 2], [2, 50], [50, 50]].flatMap(([x, y]) => {
    const c = `${x + 24} ${y + 24}`, p = [`${x} ${y}`, `${x + 48} ${y}`, `${x + 48} ${y + 48}`, `${x} ${y + 48}`];
    return p.map((q, i) => `M${c}L${q}L${p[(i + 1) % 4]}Z`);
  }),
};
function grid(n: number) {
  const w = 96 / n;
  return Array.from({ length: n * n }, (_, i) => `M${(2 + (i % n) * w).toFixed(2)} ${(2 + Math.floor(i / n) * w).toFixed(2)}h${w}v${w}h${-w}Z`);
}

export function FigureView({ fig, size, className = '', label }: { fig: Fig; size?: number; className?: string; label?: string }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {/* two paths, not one per cell: a practice page draws some 280 of these figures */}
      {['0', '1'].map((v) => <path key={v} d={CELLS[fig.f].filter((_, i) => (fig.s[i] === '1' ? '1' : '0') === v).join('')} fill={v === '1' ? INK : '#fff'} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />)}
    </svg>
  );
}

/** The 3×3 of 도형추리. `put` fills the last cell (the choice being tried). */
export function MatrixView({ cells, put, className = '' }: { cells: (Fig | null)[]; put?: Fig; className?: string }) {
  return (
    <div className={`grid grid-cols-3 gap-1.5 rounded-2xl border border-black/10 bg-white p-2.5 ${className}`} role="img" aria-label="가로세로 세 칸씩 놓인 도형 아홉 개. 마지막 칸이 비어 있어요.">
      {cells.map((f, i) => {
        const show = f ?? put;
        return (
          <span key={i} className={`flex aspect-square items-center justify-center rounded-lg p-1.5 ${f ? '' : 'border-2 border-dashed border-[#2f5bd3]/60 bg-[#2f5bd3]/[0.06]'}`}>
            {show ? <FigureView fig={show} className="h-full w-full" /> : <b className="text-2xl font-black text-[#2f5bd3]">?</b>}
          </span>
        );
      })}
    </div>
  );
}

const nice = (max: number) => { const p = 10 ** Math.floor(Math.log10(max)); return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((k) => k * p).find((v) => v >= max)!; };

/** Exam charts: one or two series, every value printed (the numbers are what the question asks about), the second series hatched for black-and-white paper. */
export function ChartView({ chart, uid }: { chart: JobChart; uid: string }) {
  const all = chart.series.flatMap((s) => s.v);
  // Numbers written below a point need their own room above the row of x labels.
  const below = chart.kind === 'line' || all.some((v) => v < 0) ? 14 : 0;
  const W = 312, H = 200 + below, L = 4, R = 4, T = 24, B = 26 + below;
  const lo = Math.min(0, ...all), line = chart.kind === 'line';
  const from = line && lo === 0 ? Math.max(0, Math.min(...all) - (Math.max(...all) - Math.min(...all)) * 0.35) : lo < 0 ? -nice(-lo) : 0;
  // A line that does not start at 0 uses the whole height; T leaves room for the top number.
  const to = from > 0 ? Math.max(...all) : nice(Math.max(...all) || 1);
  const y = (v: number) => T + (H - T - B) * (1 - (v - from) / (to - from));
  const step = (W - L - R) / chart.x.length, x = (i: number) => L + step * (i + 0.5);
  const colors = [JOB_BLUE, JOB_ORANGE], n = chart.series.length, bw = Math.min(26, (step * 0.74) / n);
  // Where two lines come close, the upper one's number goes above its point and the lower one's below.
  // One line: below the point at the bottom of a dip.
  const above = (s: number, i: number) => {
    const v = chart.series[s].v;
    return n === 1 ? !(v[i - 1] > v[i] && v[i + 1] > v[i]) : v[i] >= chart.series[1 - s].v[i];
  };
  // Before a steep climb the number moves aside, out of the line's way.
  const aside = (s: number, i: number) => { const v = chart.series[s].v; return above(s, i) && i > 0 && i + 1 < v.length && y(v[i]) - y(v[i + 1]) > step * 0.8 ? -8 : 0; };
  return (
    <figure className="rounded-2xl border border-black/10 bg-white p-2 sm:p-3">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 px-1 text-[13px] font-black">
        <span>{chart.caption}</span>{chart.unit && <span className="text-[12px] font-bold text-black/60">(단위: {chart.unit})</span>}
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-1 h-auto w-full" role="img" aria-label={`${chart.caption ?? '그래프'}. ${chart.series.map((s) => `${s.name}: ${s.v.map((v, i) => `${chart.x[i]} ${v}`).join(', ')}`).join('. ')}`}>
        <defs><pattern id={`${uid}-h`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#fff" /><rect width="2.6" height="5" fill={JOB_ORANGE} /></pattern></defs>
        <line x1={L} x2={W - R} y1={y(Math.max(from, 0))} y2={y(Math.max(from, 0))} stroke={INK} strokeOpacity=".35" />
        {chart.series.map((s, k) => (
          <g key={s.name}>
            {line && <polyline points={s.v.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke={colors[k]} strokeWidth="2" strokeDasharray={k ? '5 3' : undefined} strokeLinejoin="round" />}
            {s.v.map((v, i) => {
              const bx = x(i) - (bw * n) / 2 + bw * k + 1, top = y(Math.max(v, 0)), h = Math.abs(y(v) - y(0));
              return line
                ? <circle key={i} cx={x(i)} cy={y(v)} r="4" fill={k ? '#fff' : colors[k]} stroke={colors[k]} strokeWidth="2" />
                : <g key={i}><rect x={bx} y={top} width={bw - 2} height={Math.max(h, 1)} rx="2" fill={k ? `url(#${uid}-h)` : colors[0]} stroke={colors[k]} strokeWidth={k ? 1 : 0} /><text x={bx + (bw - 2) / 2} y={v < 0 ? y(v) + 12 : top - 4} textAnchor="middle" fontSize="12.5" fontWeight="700" fill={INK}>{v}</text></g>;
            })}
          </g>
        ))}
        {line && chart.series.map((s, k) => s.v.map((v, i) => <text key={`${k}-${i}`} x={x(i) + aside(k, i)} y={y(v) + (above(k, i) ? -8 : 16)} textAnchor="middle" fontSize="13" fontWeight="700" fill={INK} stroke="#fff" strokeWidth="3" strokeLinejoin="round" paintOrder="stroke">{v}</text>))}
        {chart.x.map((t, i) => <text key={t} x={x(i)} y={H - 6} textAnchor="middle" fontSize="13" fill={INK} fillOpacity=".7">{t}</text>)}
      </svg>
      {n > 1 && (
        <p className="mt-1 flex justify-center gap-4 text-[12.5px] font-bold text-black/70">
          {chart.series.map((s, k) => (
            <span key={s.name} className="inline-flex items-center gap-1.5">
              <svg width="18" height="10" aria-hidden="true">{line ? <><line x1="0" x2="18" y1="5" y2="5" stroke={colors[k]} strokeWidth="2" strokeDasharray={k ? '5 3' : undefined} /><circle cx="9" cy="5" r="3" fill={k ? '#fff' : colors[k]} stroke={colors[k]} strokeWidth="1.5" /></> : <rect x="3" width="12" height="10" rx="2" fill={k ? `url(#${uid}-h)` : colors[0]} stroke={colors[k]} />}</svg>
              {s.name}
            </span>
          ))}
        </p>
      )}
    </figure>
  );
}

/** One line of 도식추리: letters → symbols → letters. */
export function FlowView({ flow, ask = false, answer }: { flow: CodeFlow; ask?: boolean; answer?: string }) {
  const word = (s: string) => (
    <span className={`rounded-lg border px-2 py-1 font-mono text-[14px] font-black tracking-[0.08em] ${s === '?' ? 'border-dashed border-[#2f5bd3] bg-[#2f5bd3]/[0.07] text-[#2349b3]' : 'border-black/15 bg-white'}`}>{s === '?' && answer ? answer : s}</span>
  );
  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${ask ? 'justify-center rounded-xl border-2 border-dashed border-[#2f5bd3]/50 bg-[#2f5bd3]/[0.05] px-2 py-3' : ''}`}>
      {word(flow.from)}
      {flow.ops.map((o, i) => <span key={i} className="inline-flex items-center gap-1.5"><Arrow /><span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#14203a] bg-white text-[15px] leading-none">{o}</span></span>)}
      <Arrow />{word(flow.to)}
    </div>
  );
}
const Arrow = () => <svg width="14" height="8" viewBox="0 0 14 8" aria-hidden="true"><path d="M0 4h11M8 1l4 3-4 3" fill="none" stroke={INK} strokeWidth="1.5" /></svg>;
