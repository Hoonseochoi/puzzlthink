"use client";

// The boards of the 고수 칼럼: 슬리더링크, 안개 슬리더, 벽바둑 I·II, 십이장기, 블라인드 오목 — used by the 복기 player
// (ColumnReplay) and the 결정적 장면 figures (KeyMoment, MomentQuiz). Each view draws one step of a log; an optional
// highlight `hl` outlines the evidence (cyan), the move (yellow) and letters for a quiz.
import { useMemo, useState } from 'react';
import { geometry } from '@/lib/slitherlink';
import { V2_PLAYER_COLORS, V2_TERRITORY_TINTS } from '@/components/wallgoTheme';
import { type Action as JanggiAction, type JanggiState, HANJA, applyAction, initialState } from '@/lib/janggi';
import { type GomokuMove, BOARD_SIZE as GOMOKU_N, findWinningLine } from '@/lib/blindGomoku';

export type Loc = 'ko' | 'en';
export type SlitherData = { rows: number; cols: number; clues: readonly number[]; steps: readonly (readonly [number, number, number])[] };
export type FogData = { n: number; clues: string; start: string; moves: readonly (readonly [number, number, number])[] };
export type WallgoData = { frames: readonly { p: readonly (readonly number[])[]; w: readonly string[] }[] };
export type JanggiData = { first: 0 | 1; moves: readonly JanggiAction[] };
/** [player (0 = the human, black), row, col] per stone. */
export type GomokuData = { moves: readonly (readonly number[])[] };
export type ReplaySpec =
  | { kind: 'slither'; data: SlitherData }
  | { kind: 'fog'; data: FogData }
  | { kind: 'wallgo'; data: WallgoData }
  | { kind: 'janggi'; data: JanggiData }
  | { kind: 'gomoku'; data: GomokuData };

/** Highlights on a board. Cells are [row, col] (janggi and slither: the cell index); walls are 'r,c|r,c' keys. */
export type Hl = {
  /** Evidence: cells, walls (벽바둑), edges (슬리더링크) the move is read from. */
  cells?: readonly (number | readonly number[])[];
  walls?: readonly string[];
  edges?: readonly number[];
  /** The move itself. */
  move?: readonly (number | readonly number[])[];
  moveWalls?: readonly string[];
  moveEdges?: readonly number[];
  /** Dots (슬리더링크): the points a line can or can't pass, as row * (cols + 1) + col. */
  dots?: readonly number[];
  /** Letters (quiz choices) or numbers (reasoning steps) on cells, walls, edges or dots. */
  labels?: readonly { cell?: number | readonly number[]; wall?: string; edge?: number; dot?: number; text: string; tone?: 'ev' | 'q'; /** dot labels: which side of the dot (default up-left) */ at?: 'nw' | 'ne' | 'sw' | 'se' }[];
  /** Hide the "last move" marks of the log (the highlight says what matters). */
  quiet?: boolean;
};
export const EV = '#38d6ff';
export const MV = '#ffcf3f';
const AX = { fontSize: 9.5, fontWeight: 800, fill: 'rgba(255,255,255,.5)', textAnchor: 'middle' as const };
const LETTERS = 'ABCDEFGHIJKLMNO';
const OFF = { nw: [-9, -9], ne: [9, -9], sw: [-9, 9], se: [9, 9] } as const;
const RAMP = ['#cde2fb', '#9ec5f4', '#86b6ef', '#5598e7', '#2a78d6', '#1c5cab', '#184f95', '#0d366b'];
const rc = (v: number | readonly number[]) => (typeof v === 'number' ? [v, -1] : v);
const hasCell = (list: Hl['cells'] | undefined, r: number, c: number) => !!list?.some((v) => { const [a, b] = rc(v); return a === r && b === c; });
const hasIdx = (list: Hl['cells'] | undefined, i: number) => !!list?.some((v) => v === i);
function Label({ x, y, text, tone = 'ev' }: { x: number; y: number; text: string; tone?: 'ev' | 'q' }) {
  return (
    <g>
      <circle cx={x} cy={y} r="9" fill={tone === 'q' ? '#ff5c8a' : '#0b2b3a'} stroke={tone === 'q' ? '#fff' : EV} strokeWidth="1.6" />
      <text x={x} y={y + 3.8} textAnchor="middle" fontSize="11" fontWeight="900" fill="#fff">{text}</text>
    </g>
  );
}

/** Column letters above and row numbers left of a grid of cells (drawn in the negative margin of the viewBox). */
function Axes({ cols, rows, pad, cell }: { cols: number; rows: number; pad: number; cell: number }) {
  return <>{Array.from({ length: Math.max(cols, rows) }, (_, i) => <g key={`ax${i}`}>{i < cols && <text x={pad + i * cell + cell / 2} y={-3} {...AX}>{LETTERS[i]}</text>}{i < rows && <text x={-6} y={pad + i * cell + cell / 2 + 3.5} {...AX}>{i + 1}</text>}</g>)}</>;
}

// ── 슬리더링크 ──────────────────────────────────────────────────────────────────────────────────────────────────────
export function SlitherView({ data, idx, hl, coords }: { data: SlitherData; idx: number; hl?: Hl; coords?: boolean }) {
  const CELL = 30, PAD = 14;
  const g = useMemo(() => geometry(data.rows, data.cols), [data.rows, data.cols]);
  const w = data.cols * CELL + PAD * 2, h = data.rows * CELL + PAD * 2;
  const at = (d: number) => [PAD + (d % (data.cols + 1)) * CELL, PAD + Math.floor(d / (data.cols + 1)) * CELL];
  const mark = new Map<number, number>(), order = new Map<number, number>();
  let k = 0;
  for (let i = 0; i <= idx && i < data.steps.length; i++) {
    const [, e, v] = data.steps[i];
    mark.set(e, v);
    if (v === 1 && !order.has(e)) order.set(e, k++);
    if (v !== 1) order.delete(e);
  }
  const last = hl?.quiet ? -1 : idx >= 0 ? data.steps[idx]?.[1] : -1;
  const cellXY = (i: number) => [PAD + (i % data.cols) * CELL, PAD + Math.floor(i / data.cols) * CELL];
  const edgeLine = (e: number, color: string, width: number, dash?: string) => { const [a, b] = g.ends[e]; const [x1, y1] = at(a), [x2, y2] = at(b); return <line key={`h${e}${color}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dash} opacity=".9" />; };
  return (
    <svg viewBox={coords ? `-14 -14 ${w + 14} ${h + 14}` : `0 0 ${w} ${h}`} className="mx-auto block h-auto w-full rounded-xl" style={data.cols <= 5 ? { maxWidth: data.cols * 60 + 60 } : undefined} role="img" aria-label="slitherlink">
      <rect width={w} height={h} fill="#f7f6f1" />
      {coords && <Axes cols={data.cols} rows={data.rows} pad={PAD} cell={CELL} />}
      {hl?.cells?.map((v) => { const [x, y] = cellXY(v as number); return <rect key={`c${v}`} x={x + 2} y={y + 2} width={CELL - 4} height={CELL - 4} rx="4" fill={EV} opacity=".28" stroke={EV} strokeWidth="1.5" />; })}
      {hl?.edges?.map((e) => edgeLine(e, EV, 9))}
      {hl?.moveEdges?.map((e) => edgeLine(e, MV, 11))}
      {data.clues.map((v, i) => (v < 0 ? null : (
        <text key={i} x={PAD + (i % data.cols) * CELL + CELL / 2} y={PAD + Math.floor(i / data.cols) * CELL + CELL / 2 + 6} textAnchor="middle" fontSize="17" fontWeight="700" fill="#3a3d48">{v}</text>
      )))}
      {Array.from({ length: (data.rows + 1) * (data.cols + 1) }, (_, d) => { const [x, y] = at(d); return <circle key={d} cx={x} cy={y} r="2.2" fill="#9aa0ad" />; })}
      {[...mark].map(([e, v]) => {
        if (!v) return null;
        const [a, b] = g.ends[e];
        const [x1, y1] = at(a), [x2, y2] = at(b);
        if (v === 1) {
          const col = RAMP[Math.min(RAMP.length - 1, Math.floor(((order.get(e) ?? 0) / Math.max(1, k)) * RAMP.length))];
          return <line key={e} x1={x1} y1={y1} x2={x2} y2={y2} stroke={e === last ? '#eb6834' : col} strokeWidth="5" strokeLinecap="round" />;
        }
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, z = 4;
        return <path key={e} d={`M${mx - z} ${my - z}L${mx + z} ${my + z}M${mx + z} ${my - z}L${mx - z} ${my + z}`} stroke={e === last ? '#eb6834' : '#b0b5c0'} strokeWidth="1.6" />;
      })}
      {hl?.dots?.map((d) => { const [x, y] = at(d); return <circle key={`d${d}`} cx={x} cy={y} r="6" fill="none" stroke={EV} strokeWidth="2.6" />; })}
      {hl?.labels?.map((l, k) => { if (l.cell !== undefined) { const [x, y] = cellXY(l.cell as number); return <Label key={k} x={x + CELL - 6} y={y + 6} text={l.text} tone={l.tone} />; } if (l.edge !== undefined) { const [a, b] = g.ends[l.edge]; const [x1, y1] = at(a), [x2, y2] = at(b); return <Label key={k} x={(x1 + x2) / 2} y={(y1 + y2) / 2} text={l.text} tone={l.tone ?? 'q'} />; } if (l.dot !== undefined) { const [x, y] = at(l.dot); const [dx, dy] = OFF[l.at ?? 'nw']; return <Label key={k} x={x + dx} y={y + dy} text={l.text} tone={l.tone} />; } return null; })}
    </svg>
  );
}

// ── 안개 슬리더 ─────────────────────────────────────────────────────────────────────────────────────────────────────
export function FogView({ data, idx, hl, coords }: { data: FogData; idx: number; hl?: Hl; coords?: boolean }) {
  const n = data.n, CELL = 30, PAD = 14, H = (n + 1) * n;
  const size = n * CELL + PAD * 2;
  const shown = data.start.split('').map((c) => c !== '0');
  const known = new Map<number, number>();
  const cellsOf = (e: number) => {
    if (e < H) { const r = Math.floor(e / n), c = e % n; return [r > 0 ? (r - 1) * n + c : -1, r < n ? r * n + c : -1].filter((x) => x >= 0); }
    const j = e - H, r = Math.floor(j / (n + 1)), c = j % (n + 1);
    return [c > 0 ? r * n + c - 1 : -1, c < n ? r * n + c : -1].filter((x) => x >= 0);
  };
  for (let i = 0; i <= idx && i < data.moves.length; i++) {
    const [, e, m] = data.moves[i];
    if (m === 2) { // a hint lights the 3×3 around a cell
      const r0 = Math.floor(e / n), c0 = e % n;
      for (let r = Math.max(0, r0 - 1); r <= Math.min(n - 1, r0 + 1); r++) for (let c = Math.max(0, c0 - 1); c <= Math.min(n - 1, c0 + 1); c++) shown[r * n + c] = true;
      continue;
    }
    known.set(e, m);
    for (const c of cellsOf(e)) shown[c] = true;
  }
  const last = idx >= 0 && !hl?.quiet ? data.moves[idx] : undefined;
  const dot = (r: number, c: number) => [PAD + c * CELL, PAD + r * CELL];
  const dotAt = (d: number) => dot(Math.floor(d / (n + 1)), d % (n + 1));
  const hlLine = (e: number, color: string, width: number) => { const [[x1, y1], [x2, y2]] = ends(e); return <line key={`h${e}${color}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth={width} strokeLinecap="round" opacity=".9" />; };
  const ends = (e: number) => (e < H ? [dot(Math.floor(e / n), e % n), dot(Math.floor(e / n), (e % n) + 1)] : (() => { const j = e - H, r = Math.floor(j / (n + 1)), c = j % (n + 1); return [dot(r, c), dot(r + 1, c)]; })());
  return (
    <svg viewBox={coords ? `-14 -14 ${size + 14} ${size + 14}` : `0 0 ${size} ${size}`} className="block h-auto w-full rounded-xl" role="img" aria-label="fog slither">
      <defs>
        <radialGradient id="cr-fog" cx="50%" cy="45%" r="70%"><stop offset="0%" stopColor="#3a4150" /><stop offset="100%" stopColor="#20242e" /></radialGradient>
      </defs>
      <rect width={size} height={size} fill="#f2f1ec" />
      {coords && <Axes cols={n} rows={n} pad={PAD} cell={CELL} />}
      {hl?.cells?.map((v) => { const i = v as number; return <rect key={`c${i}`} x={PAD + (i % n) * CELL + 2} y={PAD + Math.floor(i / n) * CELL + 2} width={CELL - 4} height={CELL - 4} rx="4" fill={EV} opacity=".28" stroke={EV} strokeWidth="1.5" />; })}
      {hl?.edges?.map((e) => hlLine(e, EV, 9))}
      {hl?.moveEdges?.map((e) => hlLine(e, MV, 11))}
      {Array.from({ length: n * n }, (_, i) => {
        const x = PAD + (i % n) * CELL, y = PAD + Math.floor(i / n) * CELL, ch = data.clues[i];
        return shown[i]
          ? (ch >= '0' && ch <= '3' ? <text key={i} x={x + CELL / 2} y={y + CELL / 2 + 6} textAnchor="middle" fontSize="16" fontWeight="700" fill="#3a3d48">{ch}</text> : null)
          : <rect key={i} x={x + 1} y={y + 1} width={CELL - 2} height={CELL - 2} rx="4" fill="url(#cr-fog)" opacity=".92" />;
      })}
      {Array.from({ length: (n + 1) * (n + 1) }, (_, d) => { const [x, y] = dot(Math.floor(d / (n + 1)), d % (n + 1)); return <circle key={d} cx={x} cy={y} r="2" fill="#9aa0ad" />; })}
      {[...known].map(([e, m]) => {
        const [[x1, y1], [x2, y2]] = ends(e);
        const isLast = last && last[1] === e && last[2] !== 2;
        if (m === 1) return <line key={e} x1={x1} y1={y1} x2={x2} y2={y2} stroke={isLast ? '#eb6834' : '#2a78d6'} strokeWidth="5" strokeLinecap="round" />;
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, z = 4;
        return <path key={e} d={`M${mx - z} ${my - z}L${mx + z} ${my + z}M${mx + z} ${my - z}L${mx - z} ${my + z}`} stroke={isLast ? '#eb6834' : '#9aa0ad'} strokeWidth="1.8" />;
      })}
      {hl?.dots?.map((d) => { const [x, y] = dotAt(d); return <circle key={`d${d}`} cx={x} cy={y} r="6" fill="none" stroke={EV} strokeWidth="2.6" />; })}
      {hl?.labels?.map((l, k) => { if (l.cell !== undefined) { const i = l.cell as number; return <Label key={k} x={PAD + (i % n) * CELL + CELL - 6} y={PAD + Math.floor(i / n) * CELL + 6} text={l.text} tone={l.tone} />; } if (l.edge !== undefined) { const [[x1, y1], [x2, y2]] = ends(l.edge); return <Label key={k} x={(x1 + x2) / 2} y={(y1 + y2) / 2} text={l.text} tone={l.tone ?? 'q'} />; } if (l.dot !== undefined) { const [x, y] = dotAt(l.dot); const [dx, dy] = OFF[l.at ?? 'nw']; return <Label key={k} x={x + dx} y={y + dy} text={l.text} tone={l.tone} />; } return null; })}
    </svg>
  );
}

// ── 벽바둑 II ───────────────────────────────────────────────────────────────────────────────────────────────────────
export function WallgoView({ data, idx, hl, coords }: { data: WallgoData; idx: number; hl?: Hl; coords?: boolean }) {
  const C = 36, PAD = 10, N = 7, size = N * C + PAD * 2;
  const f = data.frames[Math.max(0, Math.min(idx, data.frames.length - 1))];
  const prev = idx > 0 ? data.frames[idx - 1] : undefined;
  const fresh = new Set(prev && !hl?.quiet ? f.w.filter((w) => !prev.w.includes(w)) : []);
  const moved = prev && !hl?.quiet ? f.p.findIndex((x, k) => prev.p[k] && (x[2] !== prev.p[k][2] || x[3] !== prev.p[k][3])) : -1;
  const placed = prev && !hl?.quiet && f.p.length > prev.p.length ? f.p.length - 1 : -1;
  const wallXY = (w: string) => {
    const [a, b] = w.split('|').map((t) => t.split(',').map(Number));
    const horiz = a[0] !== b[0];
    const r = Math.max(a[0], b[0]), c = Math.max(a[1], b[1]);
    return horiz ? [PAD + a[1] * C + 3, PAD + r * C, PAD + (a[1] + 1) * C - 3, PAD + r * C] : [PAD + c * C, PAD + a[0] * C + 3, PAD + c * C, PAD + (a[0] + 1) * C - 3];
  };
  // rooms: cells reachable from a piece of one player only (a quick flood fill for the tint)
  const walls = new Set(f.w);
  const key = (r: number, c: number) => `${r},${c}`;
  const ek = (a: [number, number], b: [number, number]) => { const s1 = key(...a), s2 = key(...b); return s1 < s2 ? `${s1}|${s2}` : `${s2}|${s1}`; };
  const owner = new Map<string, number>();
  const seen = new Set<string>();
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (seen.has(key(r, c))) continue;
    const q: [number, number][] = [[r, c]], cells: [number, number][] = [];
    seen.add(key(r, c));
    while (q.length) {
      const cur = q.pop()!; cells.push(cur);
      for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
        const nx: [number, number] = [cur[0] + dr, cur[1] + dc];
        if (nx[0] < 0 || nx[1] < 0 || nx[0] >= N || nx[1] >= N || seen.has(key(...nx)) || walls.has(ek(cur, nx))) continue;
        seen.add(key(...nx)); q.push(nx);
      }
    }
    const inside = new Set(f.p.filter((p) => cells.some(([a, b]) => a === p[2] && b === p[3])).map((p) => p[0]));
    if (inside.size === 1) for (const cc of cells) owner.set(key(...cc), [...inside][0]);
  }
  return (
    <svg viewBox={coords ? `-14 -14 ${size + 14} ${size + 14}` : `0 0 ${size} ${size}`} className="block h-auto w-full rounded-xl" role="img" aria-label="wall go II">
      {coords && Array.from({ length: N }, (_, i) => <g key={`ax${i}`}><text x={PAD + i * C + C / 2} y={-4} {...AX}>{LETTERS[i]}</text><text x={-7} y={PAD + i * C + C / 2 + 3.5} {...AX}>{i + 1}</text></g>)}
      <rect width={size} height={size} rx="10" fill="#5d5a55" />
      {Array.from({ length: N * N }, (_, i) => {
        const r = Math.floor(i / N), c = i % N, o = owner.get(key(r, c));
        return <g key={i}><rect x={PAD + c * C + 1} y={PAD + r * C + 1} width={C - 2} height={C - 2} rx="3" fill="#efe4d6" />{o !== undefined && <rect x={PAD + c * C + 1} y={PAD + r * C + 1} width={C - 2} height={C - 2} rx="3" fill={V2_TERRITORY_TINTS[o]} />}{hasCell(hl?.cells, r, c) && <rect x={PAD + c * C + 2.5} y={PAD + r * C + 2.5} width={C - 5} height={C - 5} rx="4" fill={EV} fillOpacity=".22" stroke={EV} strokeWidth="2.4" />}{hasCell(hl?.move, r, c) && <rect x={PAD + c * C + 2.5} y={PAD + r * C + 2.5} width={C - 5} height={C - 5} rx="4" fill="none" stroke={MV} strokeWidth="2.6" strokeDasharray="5 3" />}</g>;
      })}
      {f.w.map((w) => {
        const [x1, y1, x2, y2] = wallXY(w);
        return <line key={w} x1={x1} y1={y1} x2={x2} y2={y2} stroke={fresh.has(w) || hl?.moveWalls?.includes(w) ? '#ffe27a' : '#2b2a2d'} strokeWidth="5" strokeLinecap="round" />;
      })}
      {hl?.walls?.map((w) => { const [x1, y1, x2, y2] = wallXY(w); return <line key={`e${w}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={EV} strokeWidth="6" strokeLinecap="round" />; })}
      {hl?.moveWalls?.filter((w) => !f.w.includes(w)).map((w) => { const [x1, y1, x2, y2] = wallXY(w); return <line key={`m${w}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={MV} strokeWidth="5" strokeLinecap="round" strokeDasharray="4 4" />; })}
      {f.p.map((p, k) => {
        const x = PAD + p[3] * C + C / 2, y = PAD + p[2] * C + C / 2, col = V2_PLAYER_COLORS[p[0]];
        const ring = k === moved || k === placed;
        return (
          <g key={k}>
            {ring && <circle cx={x} cy={y} r={C * 0.46} fill="none" stroke="#ffe27a" strokeWidth="2.5" />}
            {p[1] ? <rect x={x - 11} y={y - 11} width="22" height="22" rx="4" fill={col} stroke="#1d1d22" strokeWidth="1.6" /> : <circle cx={x} cy={y} r="11.5" fill={col} stroke="#1d1d22" strokeWidth="1.6" />}
          </g>
        );
      })}
      {hl?.labels?.map((l, k) => { if (l.wall) { const [x1, y1, x2, y2] = wallXY(l.wall); return <Label key={k} x={(x1 + x2) / 2} y={(y1 + y2) / 2} text={l.text} tone="q" />; } if (l.cell !== undefined) { const [r, c] = rc(l.cell); return <Label key={k} x={PAD + c * C + C - 7} y={PAD + r * C + 7} text={l.text} />; } return null; })}
    </svg>
  );
}

// ── 십이장기 ────────────────────────────────────────────────────────────────────────────────────────────────────────
const JANGGI_COLORS = ['#2f9e6f', '#d6455a'] as const; // the human (bottom), the AI (top)
function JanggiPiece({ x, y, s, type, owner }: { x: number; y: number; s: number; type: keyof typeof HANJA; owner: 0 | 1 }) {
  return (
    <g transform={`translate(${x} ${y})${owner === 1 ? ' rotate(180)' : ''}`}>
      <rect x={-s / 2} y={-s / 2} width={s} height={s} rx={s * 0.18} fill="#fbf4e4" stroke={JANGGI_COLORS[owner]} strokeWidth={s * 0.07} />
      <text y={s * 0.17} textAnchor="middle" fontSize={s * 0.48} fontWeight="800" fill={JANGGI_COLORS[owner]}>{HANJA[type]}</text>
    </g>
  );
}
export function JanggiView({ data, idx, hl, coords }: { data: JanggiData; idx: number; hl?: Hl; coords?: boolean }) {
  const states = useMemo(() => {
    const out: JanggiState[] = [initialState(data.first)];
    for (const m of data.moves) out.push(applyAction(out[out.length - 1], m as JanggiAction));
    return out;
  }, [data]);
  const st = states[Math.max(0, Math.min(idx + 1, states.length - 1))];
  const C = 64, PAD = 12, HAND = 40, W = 3 * C + PAD * 2, H = 4 * C + PAD * 2 + HAND * 2;
  const top = PAD + HAND;
  const cx = (i: number) => PAD + (i % 3) * C + C / 2, cy = (i: number) => top + Math.floor(i / 3) * C + C / 2;
  const last = hl?.quiet ? undefined : st.last;
  const lastCells = last ? (last.kind === 'move' ? [last.from, last.to] : [last.to]) : [];
  const hand = (side: 0 | 1, y: number) => st.hands[side].map((t, k) => <JanggiPiece key={`${side}-${k}`} x={PAD + 18 + k * 32} y={y} s={26} type={t} owner={side} />);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mx-auto block h-auto w-full max-w-[300px] rounded-xl" role="img" aria-label="twelve janggi">
      <rect width={W} height={H} rx="10" fill="#2a2623" />

      {Array.from({ length: 12 }, (_, i) => {
        const r = Math.floor(i / 3), camp = r === 0 || r === 3;
        const ev = hasIdx(hl?.cells, i), mv = hasIdx(hl?.move, i);
        return <g key={i}><rect x={PAD + (i % 3) * C + 1.5} y={top + r * C + 1.5} width={C - 3} height={C - 3} rx="6" fill={camp ? '#d9c39c' : '#e8d6b0'} stroke={lastCells.includes(i) ? '#ffcf3f' : 'none'} strokeWidth="3" />{ev && <rect x={PAD + (i % 3) * C + 3} y={top + r * C + 3} width={C - 6} height={C - 6} rx="6" fill={EV} fillOpacity=".25" stroke={EV} strokeWidth="3" />}{mv && <rect x={PAD + (i % 3) * C + 3} y={top + r * C + 3} width={C - 6} height={C - 6} rx="6" fill="none" stroke={MV} strokeWidth="3.5" strokeDasharray="7 4" />}</g>;
      })}
      {st.board.map((p, i) => (p ? <JanggiPiece key={i} x={cx(i)} y={cy(i)} s={C * 0.74} type={p.type} owner={p.owner} /> : null))}
      {coords && Array.from({ length: 12 }, (_, i) => <text key={`n${i}`} x={PAD + (i % 3) * C + 4} y={top + Math.floor(i / 3) * C + C - 3} fontSize="8.5" fontWeight="900" fill="#5a4326" stroke="#efe0c0" strokeWidth="2.4" paintOrder="stroke">{LETTERS[i % 3]}{4 - Math.floor(i / 3)}</text>)}
      {hand(1, PAD + HAND / 2)}
      {hand(0, H - PAD - HAND / 2)}
      {hl?.labels?.map((l, k) => (typeof l.cell === 'number' ? <Label key={k} x={cx(l.cell) + C / 2 - 10} y={cy(l.cell) - C / 2 + 10} text={l.text} tone={/^[A-D]$/.test(l.text) ? 'q' : 'ev'} /> : null))}
    </svg>
  );
}

// ── 블라인드 오목 ───────────────────────────────────────────────────────────────────────────────────────────────────
export function GomokuView({ data, idx, locale, hl, toggle = true, coords }: { data: GomokuData; idx: number; locale: Loc; hl?: Hl; toggle?: boolean; coords?: boolean }) {
  const [blind, setBlind] = useState(false);
  const N = GOMOKU_N, C = 22, PAD = 16, size = (N - 1) * C + PAD * 2;
  const shown = data.moves.slice(0, idx + 1);
  const atEnd = idx >= data.moves.length - 1;
  const win = useMemo(() => {
    if (!atEnd) return null;
    const ms: GomokuMove[] = data.moves.map((m, t) => ({ row: m[1], col: m[2], owner: m[0] === 0 ? 'black' : 'white', color: 'red', turn: t }));
    return findWinningLine(ms, ms[ms.length - 1]);
  }, [atEnd, data.moves]);
  const p = (v: number) => PAD + v * C;
  return (
    <div>
      <svg viewBox={coords ? `-14 -12 ${size + 14} ${size + 12}` : `0 0 ${size} ${size}`} className="block h-auto w-full rounded-xl" role="img" aria-label="blind gomoku">
        <rect width={size} height={size} rx="10" fill="#e2b874" />
        {coords && Array.from({ length: N }, (_, i) => <g key={`ax${i}`}><text x={p(i)} y={-3} {...AX} fontSize={8.5}>{LETTERS[i]}</text><text x={-7} y={p(i) + 3} {...AX} fontSize={8.5}>{N - i}</text></g>)}
        {Array.from({ length: N }, (_, i) => <g key={i}><line x1={p(0)} y1={p(i)} x2={p(N - 1)} y2={p(i)} stroke="#7a5a2c" strokeWidth=".8" /><line x1={p(i)} y1={p(0)} x2={p(i)} y2={p(N - 1)} stroke="#7a5a2c" strokeWidth=".8" /></g>)}
        {[[3, 3], [3, 11], [7, 7], [11, 3], [11, 11]].map(([r, c]) => <circle key={`${r}-${c}`} cx={p(c)} cy={p(r)} r="2.4" fill="#7a5a2c" />)}
        {shown.map((m, k) => {
          const last = !hl?.quiet && k === shown.length - 1;
          const fill = blind ? '#ef4957' : m[0] === 0 ? '#16161a' : '#f6f4ef';
          return (
            <g key={k}>
              <circle cx={p(m[2])} cy={p(m[1])} r={C * 0.43} fill={fill} stroke={blind ? '#a8202c' : '#2a2a2e'} strokeWidth="1" />
              {last && <circle cx={p(m[2])} cy={p(m[1])} r={C * 0.18} fill={blind ? '#fff' : m[0] === 0 ? '#ffcf3f' : '#eb6834'} />}
            </g>
          );
        })}
        {hl?.cells?.map((v, k) => { const [r, c] = rc(v); return <circle key={`e${k}`} cx={p(c)} cy={p(r)} r={C * 0.56} fill="none" stroke={EV} strokeWidth="2.6" />; })}
        {hl?.move?.map((v, k) => { const [r, c] = rc(v); return <circle key={`m${k}`} cx={p(c)} cy={p(r)} r={C * 0.56} fill="none" stroke={MV} strokeWidth="2.8" strokeDasharray="4 3" />; })}
        {hl?.labels?.map((l, k) => { if (l.cell === undefined) return null; const [r, c] = rc(l.cell); return <Label key={`l${k}`} x={p(c)} y={p(r)} text={l.text} tone={/^[A-D]$/.test(l.text) ? 'q' : 'ev'} />; })}
        {win && !blind && <line x1={p(win.start.col)} y1={p(win.start.row)} x2={p(win.end.col)} y2={p(win.end.row)} stroke="#2a78d6" strokeWidth="4" strokeLinecap="round" opacity=".85" />}
      </svg>
      {toggle && <button type="button" onClick={() => setBlind((b) => !b)} aria-pressed={blind}
        className="mt-2 rounded-full border border-white/15 px-3 py-1 text-[11.5px] font-bold text-white/70 hover:text-white">
        {blind ? (locale === 'ko' ? '흑백으로 뒤집어 보기' : 'Flip to black and white') : (locale === 'ko' ? '플레이할 때처럼 보기 (모두 같은 색)' : 'See it as played (one colour)')}
      </button>}
    </div>
  );
}

