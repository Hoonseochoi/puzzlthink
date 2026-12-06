// One sudoku diagram for 스도쿠 연구소, drawn as SVG on light "paper" so the usual conventions read naturally
// (black and white dots, grey even cells, thermometers, arrows, killer cages). Server component, no state.
import type { GridFig } from '@/content/sudoku-lab/types';

const S = 40; // cell size in viewBox units
const INK = '#1d1f27';
const PAPER = '#fbfaf6';
const THIN = '#c9c6bd';
const BLUE = '#2f5fe0';

type Props = { fig: GridFig; showSolution?: boolean; label: string; className?: string };

export default function SudokuGrid({ fig, showSolution = false, label, className }: Props) {
  const { rows, cols, regions } = fig;
  // Margins for sandwich clues, only on the sides that have any.
  const MT = fig.sandwich?.cols.some((v) => v !== null) ? S * 0.85 : 0;
  const ML = fig.sandwich?.rows.some((v) => v !== null) ? S * 0.85 : 0;
  const P = 2; // outer padding so thick borders are not clipped
  const W = cols * S + ML + 2 * P, H = rows * S + MT + 2 * P;
  const x0 = ML + P, y0 = MT + P;
  const at = (i: number) => ({ r: Math.floor(i / cols), c: i % cols });
  const cx = (i: number) => x0 + (i % cols) * S + S / 2;
  const cy = (i: number) => y0 + Math.floor(i / cols) * S + S / 2;
  const isVoid = (r: number, c: number) => r < 0 || c < 0 || r >= rows || c >= cols || regions[r * cols + c] < 0;
  const cells = Array.from({ length: rows * cols }, (_, i) => i).filter((i) => regions[i] >= 0);
  const set = (xs?: number[]) => new Set(xs ?? []);
  const evenSet = set(fig.even), winSet = set(fig.windows), hi = set(fig.highlight), hi2 = set(fig.highlight2);
  const placed = new Map((fig.placed ?? []).map((p) => [p.cell, p.digit]));

  // Borders: thin between cells of the same region, thick between different regions or at the edge of the puzzle.
  const thin: string[] = [], thick: string[] = [];
  for (const i of cells) {
    const { r, c } = at(i);
    const x = x0 + c * S, y = y0 + r * S;
    const edges: [boolean, string][] = [
      [isVoid(r - 1, c) || regions[(r - 1) * cols + c] !== regions[i], `M${x} ${y}H${x + S}`],
      [isVoid(r, c - 1) || regions[r * cols + c - 1] !== regions[i], `M${x} ${y}V${y + S}`],
    ];
    if (isVoid(r + 1, c)) edges.push([true, `M${x} ${y + S}H${x + S}`]);
    if (isVoid(r, c + 1)) edges.push([true, `M${x + S} ${y}V${y + S}`]);
    for (const [isThick, d] of edges) (isThick ? thick : thin).push(d);
  }

  // Killer cages: a dashed outline inset into each cage.
  const cageId = new Map<number, number>();
  (fig.cages ?? []).forEach((cg, k) => cg.cells.forEach((c) => cageId.set(c, k)));
  const cagePaths: string[] = [];
  const IN = 4;
  for (const [i, k] of cageId) {
    const { r, c } = at(i);
    const x = x0 + c * S, y = y0 + r * S;
    const same = (rr: number, cc: number) => !isVoid(rr, cc) && cageId.get(rr * cols + cc) === k;
    const L = same(r, c - 1), R = same(r, c + 1), T = same(r - 1, c), B = same(r + 1, c);
    if (!T) cagePaths.push(`M${x + (L ? 0 : IN)} ${y + IN}H${x + S - (R ? 0 : IN)}`);
    if (!B) cagePaths.push(`M${x + (L ? 0 : IN)} ${y + S - IN}H${x + S - (R ? 0 : IN)}`);
    if (!L) cagePaths.push(`M${x + IN} ${y + (T ? 0 : IN)}V${y + S - (B ? 0 : IN)}`);
    if (!R) cagePaths.push(`M${x + S - IN} ${y + (T ? 0 : IN)}V${y + S - (B ? 0 : IN)}`);
  }

  const mid = (a: number, b: number) => ({ x: (cx(a) + cx(b)) / 2, y: (cy(a) + cy(b)) / 2, horizontal: Math.floor(a / cols) === Math.floor(b / cols) });

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className={className ?? 'block h-auto w-full'} style={{ fontFamily: 'ui-sans-serif, system-ui, sans-serif' }}>
      {/* paper */}
      {cells.map((i) => <rect key={`bg${i}`} x={x0 + (i % cols) * S} y={y0 + Math.floor(i / cols) * S} width={S} height={S} fill={PAPER} />)}
      {cells.filter((i) => winSet.has(i)).map((i) => <rect key={`w${i}`} x={x0 + (i % cols) * S} y={y0 + Math.floor(i / cols) * S} width={S} height={S} fill="rgba(75,123,255,0.16)" />)}
      {cells.filter((i) => evenSet.has(i)).map((i) => <rect key={`e${i}`} x={x0 + (i % cols) * S + 5} y={y0 + Math.floor(i / cols) * S + 5} width={S - 10} height={S - 10} rx={4} fill="#d9d5ca" />)}
      {cells.filter((i) => hi.has(i)).map((i) => <rect key={`h${i}`} x={x0 + (i % cols) * S} y={y0 + Math.floor(i / cols) * S} width={S} height={S} fill="rgba(255,196,61,0.5)" />)}
      {cells.filter((i) => hi2.has(i)).map((i) => <rect key={`h2${i}`} x={x0 + (i % cols) * S} y={y0 + Math.floor(i / cols) * S} width={S} height={S} fill="rgba(255,93,108,0.28)" />)}

      {fig.diagonals && (
        <g stroke="rgba(47,95,224,0.4)" strokeWidth={2}>
          <line x1={x0} y1={y0} x2={x0 + cols * S} y2={y0 + rows * S} />
          <line x1={x0 + cols * S} y1={y0} x2={x0} y2={y0 + rows * S} />
        </g>
      )}

      {(fig.thermos ?? []).map((th, k) => (
        <g key={`t${k}`} fill="#cdc9bf" stroke="#cdc9bf">
          <circle cx={cx(th[0])} cy={cy(th[0])} r={S * 0.36} stroke="none" />
          <polyline points={th.map((c) => `${cx(c)},${cy(c)}`).join(' ')} fill="none" strokeWidth={S * 0.26} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}

      {(fig.arrows ?? []).map((ar, k) => {
        const pts = [ar.circle, ...ar.path].map((c) => ({ x: cx(c), y: cy(c) }));
        const R = S * 0.38;
        const d0 = { x: pts[1].x - pts[0].x, y: pts[1].y - pts[0].y };
        const len0 = Math.hypot(d0.x, d0.y);
        const start = { x: pts[0].x + (d0.x / len0) * R, y: pts[0].y + (d0.y / len0) * R };
        const last = pts[pts.length - 1], prev = pts[pts.length - 2];
        const dl = { x: last.x - prev.x, y: last.y - prev.y };
        const ll = Math.hypot(dl.x, dl.y);
        const ux = dl.x / ll, uy = dl.y / ll, hx = last.x - ux * 2, hy = last.y - uy * 2, A = S * 0.2;
        return (
          <g key={`a${k}`} fill="none" stroke="#8d8a82" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
            <circle cx={pts[0].x} cy={pts[0].y} r={R} fill={PAPER} />
            <polyline points={[start, ...pts.slice(1)].map((p) => `${p.x},${p.y}`).join(' ')} />
            <polyline points={`${hx - ux * A - uy * A},${hy - uy * A + ux * A} ${hx},${hy} ${hx - ux * A + uy * A},${hy - uy * A - ux * A}`} />
          </g>
        );
      })}

      <path d={thin.join('')} stroke={THIN} strokeWidth={1} fill="none" />
      {cagePaths.length > 0 && <path d={cagePaths.join('')} stroke="#5a5c66" strokeWidth={1.1} strokeDasharray="3 3" fill="none" />}
      {(fig.cages ?? []).map((cg, k) => {
        const first = Math.min(...cg.cells);
        const x = x0 + (first % cols) * S, y = y0 + Math.floor(first / cols) * S;
        const w = String(cg.sum).length * 6.4 + 3;
        return (
          <g key={`cs${k}`}>
            <rect x={x + 2} y={y + 2} width={w} height={11} fill={hi.has(first) ? '#fde1a0' : evenSet.has(first) ? '#d9d5ca' : PAPER} />
            <text x={x + 3} y={y + 11} fontSize={10.5} fontWeight={700} fill={INK}>{cg.sum}</text>
          </g>
        );
      })}
      <path d={thick.join('')} stroke={INK} strokeWidth={2.6} strokeLinecap="square" fill="none" />

      {(fig.dots ?? []).map((d, k) => {
        const m = mid(d.a, d.b);
        return <circle key={`d${k}`} cx={m.x} cy={m.y} r={S * 0.12} fill={d.color === 'b' ? INK : '#ffffff'} stroke={INK} strokeWidth={1.4} />;
      })}
      {(fig.bars ?? []).map((b, k) => {
        const m = mid(b.a, b.b);
        const w = S * 0.42, h = S * 0.14;
        return m.horizontal
          ? <rect key={`b${k}`} x={m.x - h / 2} y={m.y - w / 2} width={h} height={w} rx={2} fill={INK} />
          : <rect key={`b${k}`} x={m.x - w / 2} y={m.y - h / 2} width={w} height={h} rx={2} fill={INK} />;
      })}
      {(fig.ineq ?? []).map((q, k) => {
        const m = mid(q.a, q.b);
        const w = S * 0.1, h = S * 0.15;
        // The narrow end of the chevron points at the smaller digit.
        const pts = m.horizontal
          ? (q.lt ? `${m.x + w},${m.y - h} ${m.x - w},${m.y} ${m.x + w},${m.y + h}` : `${m.x - w},${m.y - h} ${m.x + w},${m.y} ${m.x - w},${m.y + h}`)
          : (q.lt ? `${m.x - h},${m.y + w} ${m.x},${m.y - w} ${m.x + h},${m.y + w}` : `${m.x - h},${m.y - w} ${m.x},${m.y + w} ${m.x + h},${m.y - w}`);
        return <polyline key={`q${k}`} points={pts} fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />;
      })}

      {fig.sandwich && (
        <g fontSize={15} fontWeight={800} fill="#eceff4" textAnchor="middle">
          {fig.sandwich.cols.map((v, c) => (v === null ? null : <text key={`sc${c}`} x={x0 + c * S + S / 2} y={y0 - 9}>{v}</text>))}
          {fig.sandwich.rows.map((v, r) => (v === null ? null : <text key={`sr${r}`} x={x0 - ML / 2} y={y0 + r * S + S / 2 + 5}>{v}</text>))}
        </g>
      )}

      <g textAnchor="middle" dominantBaseline="central">
        {cells.map((i) => {
          const g = fig.givens[i];
          const p = placed.get(i);
          const s = showSolution ? fig.solution?.[i] : undefined;
          const digit = g && g !== '.' && g !== '#' ? g : p ? String(p) : s && s !== '.' && s !== '#' ? s : null;
          if (!digit) return null;
          const given = g && g !== '.' && g !== '#';
          return <text key={`n${i}`} x={cx(i)} y={cy(i) + 1} fontSize={S * 0.56} fontWeight={given ? 800 : 600} fill={given ? INK : BLUE}>{digit}</text>;
        })}
        {(fig.notes ?? []).map((n) => <text key={`p${n.cell}`} x={cx(n.cell)} y={cy(n.cell) + (fig.givens[n.cell] === '.' && !placed.has(n.cell) ? 0 : S * 0.32)} fontSize={S * 0.3} fontWeight={800} fill="#5b5e68">{n.text}</text>)}
      </g>
    </svg>
  );
}
