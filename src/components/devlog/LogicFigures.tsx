// Small static boards for the logic-puzzle 개발 이야기 posts (비나이로, 노노그램), in each game's board colours
// (src/components/logic/BinairoBoard.tsx, NonogramBoard.tsx). Server components; the data comes from the scripts'
// generated files in src/content/devlog/data.

// ── 비나이로 ───────────────────────────────────────────────────────────────────────────────────────────────────
const BN_BG = '#dfe8f5', BN_CELL = ['#f6f9fd', '#eef3fa'], BN_FIXED = '#c3d2e8', BN_BLUE = '#3f8cff';
export const BINAIRO_RULE_COLORS: Record<'pair' | 'gap' | 'count' | 'sign', string> = {
  pair: '#ffd8a8', gap: '#f6b8d1', count: '#bfe3c6', sign: '#cfc6ff',
};
type BnRule = 'given' | 'pair' | 'gap' | 'count' | 'sign' | null;

/** One 비나이로 board: given stones (blue dot), "=" / "×" signs, optional filled cells and per-cell rule tint. */
export function BinairoFigure({ n, givens, signs, cells, rules, label }: {
  n: number; givens: readonly number[]; signs: readonly { a: number; b: number; same: boolean }[];
  /** Stones to draw (1 black, 2 white, 0 none); defaults to the givens. */
  cells?: readonly number[];
  /** Tint each cell by the rule that filled it. */
  rules?: readonly BnRule[];
  label: string;
}) {
  const show = cells ?? givens;
  return (
    <svg viewBox={`-0.05 -0.05 ${n + 0.1} ${n + 0.1}`} className="mx-auto block h-auto w-full max-w-[360px] rounded-[14px]" role="img" aria-label={label} style={{ background: BN_BG }}>
      {Array.from({ length: n * n }, (_, i) => {
        const r = Math.floor(i / n), c = i % n, rule = rules?.[i];
        const fill = rule && rule !== 'given' ? BINAIRO_RULE_COLORS[rule] : givens[i] ? BN_FIXED : BN_CELL[(r + c) % 2];
        return <rect key={`c${i}`} x={c + 0.04} y={r + 0.04} width={0.92} height={0.92} rx={0.16} fill={fill} />;
      })}
      {Array.from({ length: n * n }, (_, i) => {
        const v = show[i];
        if (!v) return null;
        const cx = (i % n) + 0.5, cy = Math.floor(i / n) + 0.5;
        return (
          <g key={`s${i}`}>
            <circle cx={cx} cy={cy} r={0.32} fill={v === 1 ? '#23252d' : '#ffffff'} stroke={v === 1 ? '#0b0b0e' : '#9aa6b8'} strokeWidth={0.04} />
            {givens[i] !== 0 && <circle cx={cx + 0.27} cy={cy + 0.27} r={0.08} fill={BN_BLUE} stroke="#ffffff" strokeWidth={0.025} />}
          </g>
        );
      })}
      {signs.map((s) => {
        const ar = Math.floor(s.a / n), ac = s.a % n, br = Math.floor(s.b / n), bc = s.b % n;
        const cx = (ac + bc) / 2 + 0.5, cy = (ar + br) / 2 + 0.5;
        return (
          <g key={`g${s.a}-${s.b}`}>
            <circle cx={cx} cy={cy} r={0.17} fill="#ffffff" stroke={BN_BLUE} strokeWidth={0.03} />
            <text x={cx} y={cy + 0.085} textAnchor="middle" fontSize={0.25} fontWeight={900} fill={BN_BLUE} fontFamily="system-ui, sans-serif">{s.same ? '=' : '×'}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** A row of stones (1 black, 2 white, 0 empty, -1 "?") for the line rules; `mark` rings the cells a rule decides. */
export function BinairoStrip({ cells, mark = [], label }: { cells: readonly number[]; mark?: readonly number[]; label: string }) {
  const n = cells.length;
  return (
    <svg viewBox={`-0.05 -0.05 ${n + 0.1} 1.1`} className="block h-auto w-full max-w-[300px]" role="img" aria-label={label}>
      <rect x={-0.05} y={-0.05} width={n + 0.1} height={1.1} rx={0.2} fill={BN_BG} />
      {cells.map((v, i) => (
        <g key={i}>
          <rect x={i + 0.04} y={0.04} width={0.92} height={0.92} rx={0.16} fill={mark.includes(i) ? '#ffd8a8' : BN_CELL[i % 2]} />
          {v > 0 && <circle cx={i + 0.5} cy={0.5} r={0.32} fill={v === 1 ? '#23252d' : '#ffffff'} stroke={v === 1 ? '#0b0b0e' : '#9aa6b8'} strokeWidth={0.04} strokeDasharray={mark.includes(i) ? '0.12 0.08' : undefined} />}
          {v < 0 && <text x={i + 0.5} y={0.62} textAnchor="middle" fontSize={0.36} fontWeight={800} fill="#7d8aa0" fontFamily="system-ui, sans-serif">?</text>}
        </g>
      ))}
    </svg>
  );
}

// ── 노노그램 ───────────────────────────────────────────────────────────────────────────────────────────────────
const PAPER = '#f7f2e8', CLUE_BG = '#efe7d8', INK = '#2a2620', GRID = '#ded3c1', GRID5 = '#b9ab93', NEW = '#3fcf6a';

/** A 노노그램 board with its numbers. state: -1 unknown, 0 ✕, 1 filled. `fresh` cells (just decided) are tinted. */
export function NonoFigure({ size, clues, state, fresh, label }: {
  size: number; clues: { rows: readonly (readonly number[])[]; cols: readonly (readonly number[])[] };
  state: readonly number[]; fresh?: readonly boolean[]; label: string;
}) {
  const left = Math.max(...clues.rows.map((r) => Math.max(1, r.length))) * 0.62 + 0.3;
  const top = Math.max(...clues.cols.map((c) => Math.max(1, c.length))) * 0.62 + 0.3;
  const W = left + size, H = top + size;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block h-auto w-full max-w-[380px] rounded-[12px]" role="img" aria-label={label} style={{ background: PAPER }}>
      <rect x={0} y={top} width={left} height={size} fill={CLUE_BG} />
      <rect x={left} y={0} width={size} height={top} fill={CLUE_BG} />
      {clues.cols.map((col, c) => (col.length ? col : [0]).map((v, k, all) => (
        <text key={`c${c}-${k}`} x={left + c + 0.5} y={top - 0.18 - (all.length - 1 - k) * 0.62} textAnchor="middle" fontSize={0.46} fontWeight={700} fill={INK} fontFamily="ui-rounded, system-ui, sans-serif">{v}</text>
      )))}
      {clues.rows.map((row, r) => (row.length ? row : [0]).map((v, k, all) => (
        <text key={`r${r}-${k}`} x={left - 0.24 - (all.length - 1 - k) * 0.62} y={top + r + 0.66} textAnchor="end" fontSize={0.46} fontWeight={700} fill={INK} fontFamily="ui-rounded, system-ui, sans-serif">{v}</text>
      )))}
      {state.map((v, i) => {
        const x = left + (i % size), y = top + Math.floor(i / size);
        if (v === 1) return <rect key={i} x={x + 0.06} y={y + 0.06} width={0.88} height={0.88} rx={0.12} fill={fresh?.[i] ? NEW : '#2c2f37'} />;
        if (v === 0) {
          const cx = x + 0.5, cy = y + 0.5, s = 0.17;
          return <path key={i} d={`M${cx - s} ${cy - s}L${cx + s} ${cy + s}M${cx + s} ${cy - s}L${cx - s} ${cy + s}`} stroke={fresh?.[i] ? NEW : '#b0a48f'} strokeWidth={0.08} strokeLinecap="round" />;
        }
        return null;
      })}
      {Array.from({ length: size + 1 }, (_, k) => (
        <g key={`g${k}`}>
          <line x1={left + k} y1={top} x2={left + k} y2={H} stroke={k % 5 === 0 ? GRID5 : GRID} strokeWidth={k % 5 === 0 ? 0.05 : 0.025} />
          <line x1={left} y1={top + k} x2={W} y2={top + k} stroke={k % 5 === 0 ? GRID5 : GRID} strokeWidth={k % 5 === 0 ? 0.05 : 0.025} />
        </g>
      ))}
    </svg>
  );
}

/** One line of length n: the runs pushed left, pushed right, and the cells both placements fill (the overlap). */
export function LineOverlap({ n, clue, labels, label }: { n: number; clue: readonly number[]; labels: [string, string, string]; label: string }) {
  const place = (fromLeft: boolean) => {
    const out = new Array<number>(n).fill(-1);
    if (fromLeft) { let at = 0; clue.forEach((len, k) => { for (let i = 0; i < len; i++) out[at + i] = k; at += len + 1; }); }
    else { let at = n; [...clue].reverse().forEach((len, j) => { const k = clue.length - 1 - j; at -= len; for (let i = 0; i < len; i++) out[at + i] = k; at -= 1; }); }
    return out;
  };
  const L = place(true), R = place(false);
  const both = L.map((k, i) => (k >= 0 && k === R[i] ? 1 : 0));
  const COLORS = ['#3f8cff', '#eb6834', '#8b5cf6', '#21c2b5'];
  const lw = 3.6, row = (y: number, cells: number[], title: string, solid = false) => (
    <g>
      <text x={lw - 0.25} y={y + 0.7} textAnchor="end" fontSize={0.62} fontWeight={700} fill="rgba(255,255,255,.75)" fontFamily="system-ui, sans-serif">{title}</text>
      {cells.map((k, i) => (
        <rect key={i} x={lw + i + 0.05} y={y + 0.05} width={0.9} height={0.9} rx={0.12}
          fill={solid ? (k ? '#2c2f37' : PAPER) : k >= 0 ? COLORS[k % COLORS.length] : PAPER} stroke={GRID5} strokeWidth={0.03} />
      ))}
    </g>
  );
  return (
    <svg viewBox={`0 0 ${lw + n + 0.1} 3.6`} className="block h-auto w-full" role="img" aria-label={label}>
      {row(0, L, labels[0])}
      {row(1.25, R, labels[1])}
      {row(2.5, both, labels[2], true)}
    </svg>
  );
}
