"use client";

// The puzzle locks, built on the site's engines with boards sized for a thumb: 슬리더링크 on the phone's lock-screen
// dots (drag dot to dot like an unlock pattern, or tap an edge), 노노그램 8×8 in a memo, 컬러 잇기 6×6 in the secure
// folder (drag from a stone), 비나이로 6×6 on the sea house's door-lock app and 스타배틀 6×6 on the scrap folder
// (tap a cell to cycle it). The last two send the filled board as their code; the server keeps the answer.
import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { geometry as sGeometry, cellCount, edgeAt } from '@/lib/slitherlink';
import { doneLines, isSolved as nonoSolved, solveByLines } from '@/lib/nonogram';
import { edgeBetween, geometry as cGeometry, isSolved as clSolved } from '@/lib/colorlink';
import { conflicts as binConflicts, isSolved as binSolved } from '@/lib/binairo';
import { STAR_TINTS, conflicts as starConflicts, doneSets as starDone, isSolved as starSolved } from '@/lib/starbattle';
import { ALBUM_NONOGRAM, PHONE_SLITHER, SCRAP_STARS, SEADOOR_BINAIRO, VAULT_COLORLINK, VAULT_COLORS } from '@/lib/missingStudy/puzzles';
import { buzz, play } from '@/lib/missingStudy/sfx';
import { TutorialButton } from './PuzzleTutorial';

// ── 휴대폰 잠금: slitherlink ─────────────────────────────────────────────────────────────────────────────────────

/** A valid loop by the rules alone (every number met, one closed loop): with a unique board that is the answer. */
function slitherValid(marks: number[], board: SlitherBoard = PHONE_SLITHER) {
  const { rows, cols, clues } = board;
  const g = sGeometry(rows, cols);
  for (let c = 0; c < clues.length; c++) if (clues[c] >= 0 && cellCount(g, marks, c) !== clues[c]) return false;
  const deg = g.dotEdges.map((es) => es.filter((e) => marks[e] === 1).length);
  if (deg.some((d) => d !== 0 && d !== 2)) return false;
  const lines = marks.reduce((s, v) => s + (v === 1 ? 1 : 0), 0);
  if (!lines) return false;
  // walk the loop from one line
  const first = marks.indexOf(1);
  let at = g.ends[first][1], prev = first, n = 1;
  while (at !== g.ends[first][0]) {
    const next = g.dotEdges[at].find((e) => e !== prev && marks[e] === 1);
    if (next === undefined) return false;
    const [a, b] = g.ends[next];
    at = a === at ? b : a; prev = next; n++;
    if (n > lines) return false;
  }
  return n === lines;
}

export type SlitherBoard = { rows: number; cols: number; clues: number[] };

/** The lock as a slitherlink. `board` is the phone's own by default; EP.3 hands it a smaller one cut to a thing in the
 *  room. `embedded` leaves out the tutorial button and the unlock sound, since that screen has its own rules and says
 *  itself when the lock gives; `onMark` takes over the sound of a line going on or off. */
export function SlitherLock({ onSolved, solved, board = PHONE_SLITHER, embedded = false, onMark }: { onSolved: (code: string) => void; solved: boolean; board?: SlitherBoard; embedded?: boolean; onMark?: (drawn: boolean) => void }) {
  const { rows, cols, clues } = board;
  const g = sGeometry(rows, cols);
  const [marks, setMarks] = useState<number[]>(() => new Array(g.edgeCount).fill(0));
  const [done, setDone] = useState(false);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ dot: number; mode: 0 | 1 | null; moved: boolean; x: number; y: number } | null>(null);
  const U = 10, M = 6, W = cols * U + M * 2, H = rows * U + M * 2;
  const dotXY = (d: number) => ({ x: M + (d % (cols + 1)) * U, y: M + Math.floor(d / (cols + 1)) * U });
  const toLocal = (e: RPointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const nearestDot = (p: { x: number; y: number }) => {
    const c = Math.round((p.x - M) / U), r = Math.round((p.y - M) / U);
    if (r < 0 || r > rows || c < 0 || c > cols) return null;
    const d = r * (cols + 1) + c, q = dotXY(d);
    return Math.hypot(q.x - p.x, q.y - p.y) < U * 0.34 ? d : null;
  };
  const nearestEdge = (p: { x: number; y: number }) => {
    let best = -1, bd = Infinity;
    for (let e = 0; e < g.edgeCount; e++) {
      const [a, b] = g.ends[e], A = dotXY(a), B = dotXY(b);
      const dd = Math.hypot((A.x + B.x) / 2 - p.x, (A.y + B.y) / 2 - p.y);
      if (dd < bd) { bd = dd; best = e; }
    }
    return bd < U * 0.55 ? best : -1;
  };
  const mark = (drawn: boolean) => { if (onMark) onMark(drawn); else play(drawn ? 'line' : 'tap'); };
  const commit = (next: number[]) => {
    setMarks(next);
    if (slitherValid(next, board)) { setDone(true); if (!embedded) play('unlock'); buzz([20, 40, 60]); window.setTimeout(() => onSolved(next.map((v) => (v === 1 ? '1' : '0')).join('')), 650); }
  };
  const down = (e: RPointerEvent<SVGSVGElement>) => {
    if (done || solved) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = toLocal(e);
    const d = nearestDot(p);
    drag.current = d === null ? null : { dot: d, mode: null, moved: false, x: p.x, y: p.y };
    if (d === null) {
      const edge = nearestEdge(p);
      if (edge < 0) return;
      const next = [...marks]; next[edge] = (next[edge] + 1) % 3;
      mark(next[edge] === 1); buzz(8);
      commit(next);
    }
  };
  const move = (e: RPointerEvent<SVGSVGElement>) => {
    const st = drag.current;
    if (!st || done) return;
    const p = toLocal(e);
    const d = nearestDot(p);
    if (d === null || d === st.dot) return;
    const W1 = cols + 1, ar = Math.floor(st.dot / W1), ac = st.dot % W1, br = Math.floor(d / W1), bc = d % W1;
    if (ar !== br && ac !== bc) return; // only straight runs along the dots
    // A fast drag can skip dots: draw every edge between the last dot and this one.
    const next = [...marks];
    let at = st.dot, changed = false;
    while (at !== d) {
      const to = ar === br ? at + Math.sign(bc - ac) : at + Math.sign(br - ar) * W1;
      const edge = g.dotEdges[at].find((x) => g.ends[x].includes(to));
      if (edge === undefined) break;
      const mode = st.mode ?? (next[edge] === 1 ? 0 : 1);
      st.mode = mode;
      if (next[edge] !== mode) { next[edge] = mode; changed = true; }
      at = to;
    }
    st.moved = true; st.dot = d;
    if (!changed) return;
    mark(!!st.mode); buzz(6);
    commit(next);
  };
  const up = (e: RPointerEvent<SVGSVGElement>) => {
    const st = drag.current;
    drag.current = null;
    // a tap on a dot without dragging: treat it as a tap on the closest edge
    if (st && !st.moved && !done) {
      const p = toLocal(e);
      const edge = nearestEdge(p);
      if (edge >= 0 && Math.hypot(p.x - st.x, p.y - st.y) < 2) {
        const next = [...marks]; next[edge] = (next[edge] + 1) % 3; if (onMark) onMark(next[edge] === 1); else play('tap'); commit(next);
      }
    }
  };
  const lit = solved || done;
  return (
    <div className="select-none">
      {!embedded && <TutorialButton kind="slither" />}
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} className={`mx-auto block w-full max-w-[340px] touch-none ${lit ? 'ms-loop-win' : ''}`}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { drag.current = null; }} role="application" aria-label="잠금 패턴 퍼즐">
        {clues.map((v, c) => {
          if (v < 0) return null;
          const r = Math.floor(c / cols), cc = c % cols, n = cellCount(g, marks, c);
          const tone = n === v ? '#8ff0c0' : n > v ? '#ff7a7a' : '#f3ead6';
          return <text key={c} x={M + cc * U + U / 2} y={M + r * U + U / 2 + 2.3} fontSize="6.2" fontWeight="800" fill={tone} opacity={n === v ? 0.75 : 0.95} textAnchor="middle">{v}</text>;
        })}
        {marks.map((m, e) => {
          if (!m) return null;
          const [a, b] = g.ends[e], A = dotXY(a), B = dotXY(b);
          if (m === 2) { const x = (A.x + B.x) / 2, y = (A.y + B.y) / 2; return <path key={e} d={`M${x - 1.2} ${y - 1.2} l2.4 2.4 M${x + 1.2} ${y - 1.2} l-2.4 2.4`} stroke="#ff9a8a" strokeWidth=".7" opacity=".8" />; }
          return <line key={e} x1={A.x} y1={A.y} x2={B.x} y2={B.y} stroke={lit ? '#ffd56a' : '#ffc24a'} strokeWidth="2.2" strokeLinecap="round" className="ms-line-in" style={{ filter: 'drop-shadow(0 0 1.6px rgba(255,190,80,.9))' }} />;
        })}
        {Array.from({ length: (rows + 1) * (cols + 1) }, (_, d) => { const q = dotXY(d); return <circle key={d} cx={q.x} cy={q.y} r="1.35" fill="#fff" opacity=".9" />; })}
        {/* fat invisible targets so edges are easy to hit */}
        {Array.from({ length: g.edgeCount }, (_, e) => { const { horizontal, r, c } = edgeAt(g, e); return <rect key={e} x={horizontal ? M + c * U + 2 : M + c * U - 3} y={horizontal ? M + r * U - 3 : M + r * U + 2} width={horizontal ? U - 4 : 6} height={horizontal ? 6 : U - 4} fill="transparent" />; })}
      </svg>
      <div className="mt-2 flex items-center justify-center gap-2 text-[11px] text-white/60">
        <span>점에서 점으로 끌어 선을 긋고, 선을 누르면 ✕ 표시</span>
        <button type="button" onClick={() => { setMarks(new Array(g.edgeCount).fill(0)); play('whoosh'); }} className="rounded-full border border-white/20 px-2.5 py-1 font-bold text-white/75 active:scale-95">지우기</button>
      </div>
    </div>
  );
}

// ── 앨범 비번: nonogram 8×8 ──────────────────────────────────────────────────────────────────────────────────────

export function NonogramMemo({ onSolved, solvedBefore }: { onSolved: () => void; solvedBefore: boolean }) {
  const { size, clues } = ALBUM_NONOGRAM;
  const KEY = 'puzzlthink:missing-study:nono';
  const [cells, setCells] = useState<number[]>(() => {
    try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (Array.isArray(s) && s.length === size * size) return s; } catch { /* fresh */ }
    return new Array(size * size).fill(0);
  });
  const [mode, setMode] = useState<1 | 2>(1);
  const paint = useRef<number | null>(null);
  const p = { id: 0, size, clues };
  const done = useMemo(() => doneLines(p, cells), [cells]); // eslint-disable-line react-hooks/exhaustive-deps
  const solved = solvedBefore || nonoSolved(p, cells);
  // Solved on an earlier visit (cells kept in localStorage): let the memo show what comes next.
  useEffect(() => { if (!solvedBefore && nonoSolved(p, cells)) onSolved(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (i: number, v: number) => {
    setCells((prev) => {
      if (prev[i] === v) return prev;
      const next = [...prev]; next[i] = v;
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
      if (nonoSolved(p, next)) { play('unlock'); buzz([20, 40, 60]); window.setTimeout(onSolved, 300); }
      return next;
    });
  };
  const start = (i: number) => {
    if (solved) return;
    const v = cells[i] === mode ? 0 : mode;
    paint.current = v; set(i, v); play(v === 1 ? 'type' : 'tap'); buzz(6);
  };
  const enter = (i: number) => { if (paint.current !== null) set(i, paint.current); };
  const fromPoint = (e: RPointerEvent) => {
    const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
    const i = el?.dataset.cell;
    if (i !== undefined) enter(Number(i));
  };
  const show = solved ? digitsGrid() : cells;
  return (
    <div className="select-none">
      <TutorialButton kind="nonogram" />
      <div className="mx-auto grid w-full max-w-[330px] touch-none" style={{ gridTemplateColumns: `52px repeat(${size}, 1fr)` }}
        onPointerMove={fromPoint} onPointerUp={() => { paint.current = null; }} onPointerCancel={() => { paint.current = null; }}>
        <div />
        {clues.cols.map((cl, c) => <div key={c} className={`flex flex-col items-center justify-end pb-1 text-[11px] font-black leading-[1.15] ${done.cols[c] ? 'text-[#3aa6a0]/50' : 'text-[#2b2118]'}`}>{cl.length ? cl.map((n, k) => <span key={k}>{n}</span>) : <span>0</span>}</div>)}
        {Array.from({ length: size }, (_, r) => <div key={`r${r}`} className="contents">
          <div className={`flex items-center justify-end gap-1 pr-1.5 text-[11px] font-black ${done.rows[r] ? 'text-[#3aa6a0]/50' : 'text-[#2b2118]'}`}>{clues.rows[r].map((n, k) => <span key={k}>{n}</span>)}</div>
          {Array.from({ length: size }, (_, c) => {
            const i = r * size + c, v = show[i];
            return <button key={i} type="button" data-cell={i} onPointerDown={(e) => { (e.target as HTMLElement).releasePointerCapture?.(e.pointerId); start(i); }}
              aria-label={`${r + 1}행 ${c + 1}열`}
              className={`aspect-square border border-[#b9a988]/70 transition-colors duration-150 ${c === 3 ? 'border-r-[#8a7a62]' : ''} ${r === 3 ? 'border-b-[#8a7a62]' : ''} ${v === 1 ? (solved ? 'bg-[#2f74b5] ms-pop' : 'bg-[#2b2118]') : 'bg-[#fbf6ec]'}`}>
              {v === 2 && !solved && <span className="text-[13px] font-black text-[#d0473f]/70">✕</span>}
            </button>;
          })}
        </div>)}
      </div>
      {!solved && <div className="mt-3 flex justify-center gap-2">
        {([1, 2] as const).map((m) => <button key={m} type="button" onClick={() => setMode(m)} className={`min-w-[88px] rounded-full px-4 py-2 text-[13px] font-black transition active:scale-95 ${mode === m ? 'bg-[#2b2118] text-[#fbf6ec]' : 'bg-[#e9dcc0] text-[#2b2118]/70'}`}>{m === 1 ? '■ 칠하기' : '✕ 표시'}</button>)}
      </div>}
    </div>
  );
}
// The solved picture, worked out from the clues (the board has one answer), so it always matches them.
function digitsGrid() {
  const { size, clues } = ALBUM_NONOGRAM;
  const g = solveByLines(size, clues);
  return Array.from({ length: size * size }, (_, i) => (g && g[i] === 1 ? 1 : 0));
}

// ── 보안 폴더: colour link 6×6 ───────────────────────────────────────────────────────────────────────────────────

export function ColorLinkVault({ onSolved, solvedBefore }: { onSolved: (lens: Record<number, number>) => void; solvedBefore: boolean }) {
  const { size: n, ends } = VAULT_COLORLINK;
  const KEY = 'puzzlthink:missing-study:vault';
  const [paths, setPaths] = useState<Record<number, number[]>>(() => {
    try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (s && typeof s === 'object') return s; } catch { /* fresh */ }
    return {};
  });
  const active = useRef<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const owner = useMemo(() => {
    const o = new Array<number>(n * n).fill(0);
    for (const [k, p] of Object.entries(paths)) for (const c of p) o[c] = Number(k);
    return o;
  }, [paths, n]);
  const toMarks = (ps: Record<number, number[]>) => {
    const m = new Array<number>(cGeometry(n).edgeCount).fill(0);
    for (const p of Object.values(ps)) for (let i = 0; i + 1 < p.length; i++) { const e = edgeBetween(n, p[i], p[i + 1]); if (e >= 0) m[e] = 1; }
    return m;
  };
  const solved = solvedBefore || clSolved({ size: n, ends }, toMarks(paths));
  const save = (ps: Record<number, number[]>) => {
    setPaths(ps);
    try { localStorage.setItem(KEY, JSON.stringify(ps)); } catch { /* ignore */ }
    if (clSolved({ size: n, ends }, toMarks(ps))) { play('unlock'); buzz([20, 40, 60]); window.setTimeout(() => onSolved(Object.fromEntries(Object.entries(ps).map(([k, p]) => [Number(k), p.length]))), 400); }
  };
  const cellAt = (e: RPointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    const c = Math.floor(((e.clientX - r.left) / r.width) * n), rr = Math.floor(((e.clientY - r.top) / r.height) * n);
    return c < 0 || c >= n || rr < 0 || rr >= n ? -1 : rr * n + c;
  };
  const down = (e: RPointerEvent<HTMLDivElement>) => {
    if (solved) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const cell = cellAt(e);
    if (cell < 0) return;
    const k = ends[cell] || owner[cell];
    if (!k) return;
    const ps = { ...paths };
    if (ends[cell]) ps[k] = [cell];                     // from a stone: start that colour again
    else ps[k] = ps[k].slice(0, ps[k].indexOf(cell) + 1); // from the middle of a line: cut it there
    active.current = k; play('tap'); buzz(6); save(ps);
  };
  /** One step of the active line into `cell` (an orthogonal neighbour of its head), or null when it cannot go there. */
  const step = (ps: Record<number, number[]>, k: number, cell: number): Record<number, number[]> | null => {
    const p = ps[k];
    if (!p?.length) return null;
    const head = p[p.length - 1];
    if (cell === head || !cGeometry(n).nbr[head].includes(cell)) return null;
    const next = { ...ps };
    if (p.length > 1 && p[p.length - 2] === cell) { next[k] = p.slice(0, -1); return next; } // step back
    if (p.length > 1 && ends[head] === k && head !== p[0]) return null;                         // already joined
    if (ends[cell] && ends[cell] !== k) return null;                                             // another colour's stone
    const mine = p.indexOf(cell);
    if (mine >= 0) { next[k] = p.slice(0, mine + 1); return next; }
    const other = Object.entries(next).find(([kk, q]) => Number(kk) !== k && q.includes(cell));
    if (other) { const q = other[1]; next[Number(other[0])] = q.slice(0, q.indexOf(cell)); }
    next[k] = [...p, cell];
    return next;
  };
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const k = active.current;
    if (!k) return;
    const target = cellAt(e);
    if (target < 0) return;
    // A fast swipe can skip cells: walk there one cell at a time (row first, then column).
    let ps: Record<number, number[]> = paths, moved = false, joined = false;
    for (let guard = 0; guard < 12; guard++) {
      const head: number | undefined = ps[k]?.[ps[k].length - 1];
      if (head === undefined || head === target) break;
      const hr: number = Math.floor(head / n), hc: number = head % n, tr: number = Math.floor(target / n), tc: number = target % n;
      const nextCell: number = hc !== tc ? head + Math.sign(tc - hc) : head + Math.sign(tr - hr) * n;
      const r = step(ps, k, nextCell);
      if (!r) break;
      ps = r; moved = true;
      if (ends[nextCell] === k) { joined = true; break; }
    }
    if (!moved) return;
    play(joined ? 'clue' : 'line'); buzz(joined ? 18 : 5);
    save(ps);
  };
  const up = () => { active.current = null; };
  const hex = (k: number) => VAULT_COLORS[k - 1]?.hex ?? '#888';
  return (
    <div className="select-none">
      <TutorialButton kind="colorlink" />
      <div ref={box} className="relative mx-auto aspect-square w-full max-w-[320px] touch-none overflow-hidden rounded-2xl bg-[#1b1f2a] ring-1 ring-white/10"
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} role="application" aria-label="컬러 잇기 퍼즐">
        <svg viewBox={`0 0 ${n * 10} ${n * 10}`} className="absolute inset-0 h-full w-full">
          {Array.from({ length: n * n }, (_, i) => <rect key={i} x={(i % n) * 10 + 0.4} y={Math.floor(i / n) * 10 + 0.4} width="9.2" height="9.2" rx="1.6" fill={owner[i] ? hex(owner[i]) : '#262b38'} opacity={owner[i] ? 0.22 : 1} />)}
          {Object.entries(paths).map(([k, p]) => p.length > 1 && <polyline key={k} points={p.map((c) => `${(c % n) * 10 + 5},${Math.floor(c / n) * 10 + 5}`).join(' ')}
            fill="none" stroke={hex(Number(k))} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" style={{ filter: solved ? `drop-shadow(0 0 2px ${hex(Number(k))})` : undefined }} />)}
          {ends.map((k, i) => k ? <g key={i}>
            <circle cx={(i % n) * 10 + 5} cy={Math.floor(i / n) * 10 + 5} r="3.8" fill={hex(k)} stroke="#fff" strokeWidth=".7" />
            <text x={(i % n) * 10 + 5} y={Math.floor(i / n) * 10 + 6.6} fontSize="4.2" fill="#fff" textAnchor="middle" fontWeight="900">{VAULT_COLORS[k - 1].shape}</text>
          </g> : null)}
        </svg>
      </div>
      <div className="mt-2 flex items-center justify-center gap-2 text-[11px] text-white/55">
        <span>{solved ? '모든 선이 이어졌다.' : '같은 색 돌을 선으로 이으세요. 모든 칸을 채워야 해요.'}</span>
        {/* Clears every line, also after the board was finished (to draw it again). */}
        {!solvedBefore && Object.values(paths).some((p) => p.length > 1) && <button type="button" onClick={() => { active.current = null; save({}); play('whoosh'); }} className="shrink-0 rounded-full border border-white/20 px-2.5 py-1 font-bold text-white/75 active:scale-95">지우기</button>}
      </div>
    </div>
  );
}

// ── 바다문: binairo 6×6 ─────────────────────────────────────────────────────────────────────────────────────────

/** Cells kept in this browser (a reload or another visit keeps the work), started from the board's givens. */
function useCells(key: string, start: number[]) {
  const [cells, setCells] = useState<number[]>(() => {
    try { const s = JSON.parse(localStorage.getItem(key) ?? 'null'); if (Array.isArray(s) && s.length === start.length) return s; } catch { /* fresh */ }
    return [...start];
  });
  const save = (next: number[]) => { setCells(next); try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* ignore */ } };
  return [cells, save] as const;
}

export function BinairoDoor({ onSolved }: { onSolved: (code: string) => void }) {
  const { size: n, givens, signs } = SEADOOR_BINAIRO;
  const p = { size: n, givens, signs };
  const [cells, save] = useCells('puzzlthink:missing-study:seadoor', givens);
  const bad = useMemo(() => binConflicts(p, cells), [cells]); // eslint-disable-line react-hooks/exhaustive-deps
  const [done, setDone] = useState(false);
  const tap = (i: number) => {
    if (done || givens[i]) return;
    const next = [...cells]; next[i] = (next[i] + 1) % 3;
    play(next[i] ? 'type' : 'tap'); buzz(6);
    save(next);
    if (binSolved(p, next)) { setDone(true); play('unlock'); buzz([20, 40, 60]); window.setTimeout(() => onSolved(next.join('')), 650); }
  };
  const filled = cells.filter(Boolean).length;
  return (
    <div className="select-none">
      <TutorialButton kind="binairo" />
      <div className="relative mx-auto aspect-square w-full max-w-[300px] rounded-2xl bg-[#3a3f52] p-1.5 shadow-[inset_0_2px_8px_rgba(0,0,0,.5)] ring-1 ring-white/15">
        <div className="relative grid h-full w-full gap-1" style={{ gridTemplateColumns: `repeat(${n}, 1fr)`, gridTemplateRows: `repeat(${n}, 1fr)` }}>
          {cells.map((v, i) => <button key={i} type="button" onClick={() => tap(i)} aria-label={`${Math.floor(i / n) + 1}행 ${(i % n) + 1}열 ${v === 1 ? '검은색' : v === 2 ? '흰색' : '빈칸'}`}
            className={`relative flex items-center justify-center rounded-lg transition active:scale-95 ${givens[i] ? '' : 'ring-1 ring-white/10'} ${done ? 'ms-pop' : ''}`}
            style={{ background: v === 1 ? 'linear-gradient(150deg,#3b3b44,#111116)' : v === 2 ? 'linear-gradient(150deg,#ffffff,#d9d6cf)' : '#2a2e3d' }}>
            {givens[i] ? <span className={`h-1.5 w-1.5 rounded-full ${v === 1 ? 'bg-white/45' : 'bg-black/30'}`} /> : null}
            {bad.has(i) && <span className="absolute inset-0 rounded-lg ring-2 ring-[#ff6b6b]" />}
          </button>)}
          {signs.map((sg, k) => {
            const r = Math.floor(sg.a / n), c = sg.a % n, across = sg.b === sg.a + 1;
            const x = across ? ((c + 1) / n) * 100 : ((c + 0.5) / n) * 100, y = across ? ((r + 0.5) / n) * 100 : ((r + 1) / n) * 100;
            return <span key={k} className="pointer-events-none absolute flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[#e0a43a] text-[12px] font-black leading-none text-[#2b2118] shadow ring-1 ring-black/30" style={{ left: `${x}%`, top: `${y}%` }}>{sg.same ? '=' : '×'}</span>;
          })}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-center gap-2 text-[11px] font-bold text-white/60">
        <span>{done ? '문이 풀렸다.' : `칸을 누를 때마다 ● → ○ → 빈칸 · ${filled}/${n * n}`}</span>
        {!done && <button type="button" onClick={() => { save([...givens]); play('whoosh'); }} className="rounded-full border border-white/20 px-2.5 py-1 font-black text-white/75 active:scale-95">지우기</button>}
      </div>
    </div>
  );
}

// ── 스크랩: star battle 6×6 ─────────────────────────────────────────────────────────────────────────────────────

export function StarScrap({ onSolved }: { onSolved: (code: string) => void }) {
  const { size: n, regions } = SCRAP_STARS;
  const p = { id: 0, size: n, regions };
  const [cells, save] = useCells('puzzlthink:missing-study:stars', new Array<number>(n * n).fill(0));
  const bad = useMemo(() => starConflicts(p, cells), [cells]); // eslint-disable-line react-hooks/exhaustive-deps
  const sets = useMemo(() => starDone(p, cells), [cells]); // eslint-disable-line react-hooks/exhaustive-deps
  const [done, setDone] = useState(false);
  const tap = (i: number) => {
    if (done) return;
    const next = [...cells]; next[i] = (next[i] + 1) % 3;
    play(next[i] === 1 ? 'clue' : 'tap'); buzz(6);
    save(next);
    if (starSolved(p, next)) { setDone(true); play('unlock'); buzz([20, 40, 60]); window.setTimeout(() => onSolved(next.map((v) => (v === 1 ? '1' : '0')).join('')), 650); }
  };
  const edge = (i: number, j: number) => j < 0 || j >= n * n || regions[i] !== regions[j];
  return (
    <div className="select-none">
      <TutorialButton kind="stars" />
      <div className="mx-auto grid aspect-square w-full max-w-[300px] overflow-hidden rounded-2xl bg-[#0d1530] p-[3px] ring-2 ring-[#0d1530]" style={{ gridTemplateColumns: `repeat(${n}, 1fr)`, gridTemplateRows: `repeat(${n}, 1fr)` }}>
        {cells.map((v, i) => {
          const r = Math.floor(i / n), c = i % n;
          const b = (side: boolean) => (side ? '2.5px solid #0d1530' : '0.5px solid rgba(13,21,48,.25)');
          return <button key={i} type="button" onClick={() => tap(i)} aria-label={`${r + 1}행 ${c + 1}열 ${v === 1 ? '별' : v === 2 ? '표시' : '빈칸'}`}
            className="relative flex items-center justify-center transition active:brightness-90"
            style={{ background: STAR_TINTS[regions[i]], filter: sets.regions[regions[i]] && v !== 1 ? 'saturate(.55) brightness(1.08)' : undefined,
              borderTop: b(r === 0 || edge(i, i - n)), borderBottom: b(r === n - 1 || edge(i, i + n)), borderLeft: b(c === 0 || edge(i, i - 1)), borderRight: b(c === n - 1 || edge(i, i + 1)) }}>
            {v === 1 && <span className={`text-[24px] leading-none drop-shadow ${bad.has(i) ? 'text-[#d0473f]' : 'text-[#1d2a5a]'} ${done ? 'ms-pop' : ''}`}>★</span>}
            {v === 2 && <span className="text-[14px] font-black text-[#1d2a5a]/45">✕</span>}
          </button>;
        })}
      </div>
      <p className="mt-2 text-center text-[11px] font-bold text-white/60">{done ? '별자리가 맞았다.' : '한 번 누르면 ★, 두 번 누르면 ✕. 줄·칸·색 구역마다 별 하나, 서로 닿지 않게.'}</p>
    </div>
  );
}
