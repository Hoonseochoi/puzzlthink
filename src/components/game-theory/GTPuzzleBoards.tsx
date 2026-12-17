// Small static boards for the logic-puzzle half of 퍼즐의 게임이론 (라이트업, 카쿠로, 켄켄, 히토리·누리카베, 육각·안개
// 슬리더, 3층 오목). Server components with no state, drawn on the same light "paper" as the devlog pattern boards
// (src/components/devlog/figures.tsx PatternBoard) so a board reads the same wherever it appears. Every example board is
// drawn by hand for its article; none comes from a puzzle pool.
import type { ReactNode } from 'react';
import { geometry as hexGeometry } from '@/lib/hexslither';
import { CELLS as TSO_CELLS, LINES as TSO_LINES } from '@/lib/threeStoryOmok';

const PAPER = '#f7f6f1', GRID = '#d6d3c8', INK = '#2b2d35', SOFT = '#8b8f9a';
const BLUE = '#2a78d6', RED = '#e0533f', GOLD = '#f2b705', LIT = '#fff1b8', GREEN = '#cfe9c4';

// ── square grids ───────────────────────────────────────────────────────────────────────────────────────────────

/**
 * One cell of a square board.
 * k: 'white' (empty), 'black' (a wall, with optional number t), 'sea' (a 누리카베 stone cell), 'island' (a marked island cell).
 * g: a glyph on top — 'bulb' (라이트업), 'dot' (no bulb / island dot), 'stone' (히토리 cover), 'ring' (히토리 kept), 'x' (ruled out).
 * tone: 'lit' (lit by a bulb), 'hl' (the cell the text is about), 'new' (what the rule decides), 'bad' (a contradiction).
 * t: a number or short text; sub: small text in the corner (candidates).
 */
export type GridCell = {
  k?: 'white' | 'black' | 'sea' | 'island';
  t?: string | number;
  g?: 'bulb' | 'dot' | 'stone' | 'ring' | 'x';
  tone?: 'lit' | 'hl' | 'new' | 'bad';
  sub?: string;
};

const C = 40;

export function GridFigure({ cols, cells, label, max = 320, cages }: {
  cols: number;
  cells: GridCell[];
  label: string;
  /** Max width in px. */
  max?: number;
  /** 켄켄 cages: cell lists with a label drawn in the first cell's corner. Thick lines separate cages. */
  cages?: { cells: number[]; label: string }[];
}) {
  const rows = Math.ceil(cells.length / cols), P = 6;
  const W = cols * C + P * 2, H = rows * C + P * 2;
  const x = (i: number) => P + (i % cols) * C, y = (i: number) => P + Math.floor(i / cols) * C;
  const cageOf = new Map<number, number>();
  cages?.forEach((cg, k) => cg.cells.forEach((c) => cageOf.set(c, k)));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block h-auto w-full rounded-xl" style={{ maxWidth: max }} role="img" aria-label={label}>
      <rect width={W} height={H} fill={PAPER} />
      {cells.map((cell, i) => {
        const X = x(i), Y = y(i), black = cell.k === 'black', sea = cell.k === 'sea';
        const fill = black ? INK : sea ? '#5d6472' : cell.tone === 'lit' ? LIT : cell.tone === 'new' ? '#dbe9fb' : cell.tone === 'bad' ? '#fbd9d4' : cell.k === 'island' ? GREEN : '#ffffff';
        return (
          <g key={i}>
            <rect x={X} y={Y} width={C} height={C} fill={fill} stroke={GRID} strokeWidth={1} />
            {cell.tone === 'hl' && <rect x={X + 2.5} y={Y + 2.5} width={C - 5} height={C - 5} fill="none" stroke={GOLD} strokeWidth={3} rx={3} />}
            {cell.g === 'bulb' && (
              <g>
                <circle cx={X + C / 2} cy={Y + C / 2} r={11} fill={GOLD} stroke="#b88500" strokeWidth={1.5} />
                <circle cx={X + C / 2 - 3.5} cy={Y + C / 2 - 3.5} r={3} fill="#fff6cc" />
              </g>
            )}
            {cell.g === 'dot' && <circle cx={X + C / 2} cy={Y + C / 2} r={3.6} fill={cell.tone === 'new' ? BLUE : SOFT} />}
            {cell.g === 'stone' && <circle cx={X + C / 2} cy={Y + C / 2} r={15} fill={INK} opacity={0.88} />}
            {cell.g === 'ring' && <circle cx={X + C / 2} cy={Y + C / 2} r={15} fill="none" stroke={cell.tone === 'new' ? BLUE : '#4d8f3a'} strokeWidth={2.6} />}
            {cell.g === 'x' && <path d={`M${X + 13} ${Y + 13}L${X + C - 13} ${Y + C - 13}M${X + C - 13} ${Y + 13}L${X + 13} ${Y + C - 13}`} stroke={RED} strokeWidth={2.6} strokeLinecap="round" />}
            {cell.t !== undefined && cell.t !== '' && (
              <text x={X + C / 2} y={Y + C / 2 + 6.5} textAnchor="middle" fontSize={18} fontWeight={800} fontFamily="system-ui, sans-serif"
                fill={black || sea || cell.g === 'stone' ? '#ffffff' : INK}>{cell.t}</text>
            )}
            {cell.sub && <text x={X + C - 4} y={Y + C - 5} textAnchor="end" fontSize={9.5} fontWeight={700} fontFamily="system-ui, sans-serif" fill={BLUE}>{cell.sub}</text>}
          </g>
        );
      })}
      {cages && (
        <g>
          {cells.map((_, i) => {
            const k = cageOf.get(i);
            const X = x(i), Y = y(i), r = Math.floor(i / cols), c = i % cols, out: ReactNode[] = [];
            const diff = (j: number, inside: boolean) => !inside || cageOf.get(j) !== k;
            if (diff(i - cols, r > 0)) out.push(<line key="t" x1={X} y1={Y} x2={X + C} y2={Y} />);
            if (diff(i + cols, r < rows - 1)) out.push(<line key="b" x1={X} y1={Y + C} x2={X + C} y2={Y + C} />);
            if (diff(i - 1, c > 0)) out.push(<line key="l" x1={X} y1={Y} x2={X} y2={Y + C} />);
            if (diff(i + 1, c < cols - 1)) out.push(<line key="r" x1={X + C} y1={Y} x2={X + C} y2={Y + C} />);
            return <g key={i} stroke={INK} strokeWidth={2.6} strokeLinecap="square">{out}</g>;
          })}
          {cages.map((cg) => {
            const first = Math.min(...cg.cells);
            return <text key={first} x={x(first) + 4} y={y(first) + 12} fontSize={10.5} fontWeight={900} fontFamily="system-ui, sans-serif" fill={INK}>{cg.label}</text>;
          })}
        </g>
      )}
    </svg>
  );
}

// ── 카쿠로 ──────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * A 카쿠로 board. `cells[i]`: null = a plain black cell; { a?, d? } = a black clue cell (across sum to the right, down
 * sum below); a number or string = a white cell's digit or candidates ('' = empty). `hl`: white cells ringed in gold.
 */
export function KakuroFigure({ cols, cells, hl = [], label, max = 300 }: {
  cols: number;
  cells: (null | { a?: number; d?: number } | string | number)[];
  hl?: number[];
  label: string;
  max?: number;
}) {
  const rows = Math.ceil(cells.length / cols), P = 6;
  const W = cols * C + P * 2, H = rows * C + P * 2;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block h-auto w-full rounded-xl" style={{ maxWidth: max }} role="img" aria-label={label}>
      <rect width={W} height={H} fill={PAPER} />
      {cells.map((cell, i) => {
        const X = P + (i % cols) * C, Y = P + Math.floor(i / cols) * C;
        if (cell === null || typeof cell === 'object') {
          return (
            <g key={i}>
              <rect x={X} y={Y} width={C} height={C} fill={INK} stroke={GRID} strokeWidth={1} />
              {cell && <line x1={X} y1={Y} x2={X + C} y2={Y + C} stroke="#6b6f7a" strokeWidth={1} />}
              {cell?.a !== undefined && <text x={X + C - 4} y={Y + 15} textAnchor="end" fontSize={12} fontWeight={800} fill="#ffffff" fontFamily="system-ui, sans-serif">{cell.a}</text>}
              {cell?.d !== undefined && <text x={X + 4} y={Y + C - 5} fontSize={12} fontWeight={800} fill="#ffffff" fontFamily="system-ui, sans-serif">{cell.d}</text>}
            </g>
          );
        }
        const s = String(cell), small = s.length > 1;
        return (
          <g key={i}>
            <rect x={X} y={Y} width={C} height={C} fill="#ffffff" stroke={GRID} strokeWidth={1} />
            {hl.includes(i) && <rect x={X + 2.5} y={Y + 2.5} width={C - 5} height={C - 5} fill="none" stroke={GOLD} strokeWidth={3} rx={3} />}
            <text x={X + C / 2} y={Y + C / 2 + (small ? 4 : 6.5)} textAnchor="middle" fontSize={small ? 11 : 18} fontWeight={small ? 700 : 800} fill={small ? BLUE : INK} fontFamily="system-ui, sans-serif">{s}</text>
          </g>
        );
      })}
    </svg>
  );
}

// ── 육각 슬리더링크 ─────────────────────────────────────────────────────────────────────────────────────────────

/**
 * A 육각 슬리더링크 board of side `size` (2 → 7 cells, 3 → 19). `colors[i]`: 1 inside, 2 outside, 0 unknown. The loop is
 * drawn on every side between an inside cell and an outside one (the rim counts as outside) when `loop` is set.
 * `hl`: cells ringed in gold.
 */
export function HexFigure({ size, clues, colors, loop = false, hl = [], label, max = 300 }: {
  size: number;
  clues: (number | null)[];
  colors?: number[];
  loop?: boolean;
  hl?: number[];
  label: string;
  max?: number;
}) {
  const g = hexGeometry(size), S = 26, P = 10;
  const X = (x: number) => P + (x - g.box.x0) * S, Y = (y: number) => P + (y - g.box.y0) * S;
  const W = (g.box.x1 - g.box.x0) * S + P * 2, H = (g.box.y1 - g.box.y0) * S + P * 2;
  const col = (c: number) => (c < 0 ? 2 : colors?.[c] ?? 0);
  return (
    <svg viewBox={`0 0 ${W.toFixed(1)} ${H.toFixed(1)}`} className="mx-auto block h-auto w-full rounded-xl" style={{ maxWidth: max }} role="img" aria-label={label}>
      <rect width={W} height={H} fill={PAPER} />
      {g.cells.map((cell, i) => {
        const pts = g.cellEdges[i].map((e) => g.verts[g.edges[e].u]).concat(g.cellEdges[i].map((e) => g.verts[g.edges[e].v]));
        const uniq = [...new Map(pts.map((p) => [`${p.x.toFixed(2)},${p.y.toFixed(2)}`, p])).values()]
          .sort((a, b) => Math.atan2(a.y - cell.y, a.x - cell.x) - Math.atan2(b.y - cell.y, b.x - cell.x));
        const c = col(i);
        return (
          <g key={i}>
            <polygon points={uniq.map((p) => `${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join(' ')} fill={c === 1 ? '#ffe9a8' : c === 2 ? '#e4e7ee' : '#ffffff'} stroke={GRID} strokeWidth={1} />
            {hl.includes(i) && <circle cx={X(cell.x)} cy={Y(cell.y)} r={S * 0.62} fill="none" stroke={GOLD} strokeWidth={2.6} />}
            {clues[i] !== null && clues[i] !== undefined && <text x={X(cell.x)} y={Y(cell.y) + 6} textAnchor="middle" fontSize={17} fontWeight={800} fill={INK} fontFamily="system-ui, sans-serif">{clues[i]}</text>}
          </g>
        );
      })}
      {loop && g.edges.map((e, k) => (col(e.a) !== col(e.b) && col(e.a) && col(e.b)
        ? <line key={k} x1={X(g.verts[e.u].x)} y1={Y(g.verts[e.u].y)} x2={X(g.verts[e.v].x)} y2={Y(g.verts[e.v].y)} stroke={BLUE} strokeWidth={4} strokeLinecap="round" />
        : null))}
    </svg>
  );
}

// ── 3층 오목 ────────────────────────────────────────────────────────────────────────────────────────────────────

const TSO_W = 5;
/** Five-in-a-row windows through each point of the 3층 오목 board. */
const tsoThrough = (() => {
  const t = new Array<number>(TSO_CELLS.length).fill(0);
  for (const line of TSO_LINES) for (let i = 0; i + TSO_W <= line.length; i++) for (const c of line.slice(i, i + TSO_W)) t[c]++;
  return t;
})();

/**
 * The 91-point 3층 오목 board (a hexagon of side 6 on a triangular lattice, as in the game), each point shaded and
 * numbered by how many five-in-a-row windows pass through it. `line`: points to ring (one example window).
 */
export function TsoWindowsFigure({ label, line = [], max = 360 }: { label: string; line?: number[]; max?: number }) {
  const S = 30, P = 18, R3 = Math.sqrt(3) / 2;
  const px = TSO_CELLS.map(({ q, r }) => q + r / 2), py = TSO_CELLS.map(({ r }) => r * R3);
  const x0 = Math.min(...px), y0 = Math.min(...py);
  const X = (i: number) => P + (px[i] - x0) * S, Y = (i: number) => P + (py[i] - y0) * S;
  const W = (Math.max(...px) - x0) * S + P * 2, H = (Math.max(...py) - y0) * S + P * 2;
  const top = Math.max(...tsoThrough);
  return (
    <svg viewBox={`0 0 ${W.toFixed(1)} ${H.toFixed(1)}`} className="mx-auto block h-auto w-full rounded-xl" style={{ maxWidth: max }} role="img" aria-label={label}>
      <rect width={W} height={H} fill={PAPER} />
      {TSO_LINES.map((l, k) => <line key={k} x1={X(l[0])} y1={Y(l[0])} x2={X(l[l.length - 1])} y2={Y(l[l.length - 1])} stroke={GRID} strokeWidth={1} />)}
      {TSO_CELLS.map((_, i) => {
        const t = tsoThrough[i] / top;
        return (
          <g key={i}>
            <circle cx={X(i)} cy={Y(i)} r={12} fill={`rgba(201,133,0,${(0.12 + 0.78 * t).toFixed(2)})`} stroke={line.includes(i) ? BLUE : 'none'} strokeWidth={3} />
            <text x={X(i)} y={Y(i) + 4} textAnchor="middle" fontSize={11} fontWeight={800} fill={t > 0.55 ? '#ffffff' : INK} fontFamily="system-ui, sans-serif">{tsoThrough[i]}</text>
          </g>
        );
      })}
    </svg>
  );
}

// ── 슬리더링크 / 안개 슬리더 (square) ───────────────────────────────────────────────────────────────────────────

export type LoopSeg = { h?: [number, number]; v?: [number, number]; s: 'line' | 'x' | 'newline' | 'newx' };

/**
 * A square slitherlink board. `cells[i]`: a number, null (blank), or 'fog' (hidden under fog, drawn as a grey veil).
 * `segs`: settled sides — h: [row of the dots, column] (the side under row r−1 / above row r), v: [row, column of the dots].
 * 'new…' segments are what the text's step decides (blue line / red ✕); the others are drawn in ink.
 * `reveal`: cells that just came out of the fog (ringed in gold).
 */
export function LoopFigure({ rows, cols, cells, segs, reveal = [], label, max = 280 }: {
  rows: number; cols: number; cells: (number | null | 'fog')[]; segs: LoopSeg[]; reveal?: number[]; label: string; max?: number;
}) {
  const S = 40, P = 12;
  const W = cols * S + P * 2, H = rows * S + P * 2;
  const x = (c: number) => P + c * S, y = (r: number) => P + r * S;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block h-auto w-full rounded-xl" style={{ maxWidth: max }} role="img" aria-label={label}>
      <rect width={W} height={H} fill={PAPER} />
      {cells.map((v, i) => {
        const r = Math.floor(i / cols), c = i % cols;
        return (
          <g key={i}>
            {v === 'fog' && <rect x={x(c) + 2} y={y(r) + 2} width={S - 4} height={S - 4} rx={6} fill="#b9bfcc" opacity={0.75} />}
            {v === 'fog' && <text x={x(c) + S / 2} y={y(r) + S / 2 + 5} textAnchor="middle" fontSize={13} fontWeight={800} fill="#ffffff" fontFamily="system-ui, sans-serif">?</text>}
            {typeof v === 'number' && <text x={x(c) + S / 2} y={y(r) + S / 2 + 7} textAnchor="middle" fontSize={19} fontWeight={800} fill={INK} fontFamily="system-ui, sans-serif">{v}</text>}
            {reveal.includes(i) && <rect x={x(c) + 3} y={y(r) + 3} width={S - 6} height={S - 6} rx={5} fill="none" stroke={GOLD} strokeWidth={2.6} />}
          </g>
        );
      })}
      {Array.from({ length: (rows + 1) * (cols + 1) }, (_, d) => <circle key={`d${d}`} cx={x(d % (cols + 1))} cy={y(Math.floor(d / (cols + 1)))} r={2.6} fill={SOFT} />)}
      {segs.map((s, i) => {
        const [x1, y1, x2, y2] = s.h ? [x(s.h[1]), y(s.h[0]), x(s.h[1] + 1), y(s.h[0])] : [x(s.v![1]), y(s.v![0]), x(s.v![1]), y(s.v![0] + 1)];
        if (s.s === 'line' || s.s === 'newline') return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={s.s === 'newline' ? BLUE : INK} strokeWidth={5} strokeLinecap="round" />;
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, z = 4.5;
        return <path key={i} d={`M${mx - z} ${my - z}L${mx + z} ${my + z}M${mx + z} ${my - z}L${mx - z} ${my + z}`} stroke={s.s === 'newx' ? RED : INK} strokeWidth={2.4} strokeLinecap="round" />;
      })}
    </svg>
  );
}
