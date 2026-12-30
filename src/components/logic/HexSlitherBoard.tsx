"use client";

import { useEffect, useMemo, useRef } from 'react';
import { type AnswerCheck, drawRanks } from '@/lib/answerCheck';
import { feedback, geometry, isSolved, loopOrder } from '@/lib/hexslither';
import type { HexSlitherBoard as Board } from '@/lib/logicPuzzles';
import { HEX_DIGITS } from '@/lib/hexslitherDigits';
import { DIGIT_PEN, DIGIT_STRIPE, DIGIT_STRIPE_DASH, starPath } from '@/lib/slitherDigits';
import { XMAS } from '@/lib/xmasTheme';
import type { BoardSkin } from '@/lib/boardSkin';
import { Bulb, GoldStar } from '@/components/xmas/XmasPieces';
import { PlanetTopper, StarBead } from '@/components/galaxy/GalaxyPieces';
import { playLogicChime, playLogicTok } from '@/lib/gameAudio';
import { ANSWER_TRACK, AnswerTrack, WrongCross, WrongLine } from './AnswerMarks';

/** 육각 슬리더링크's accent: pale snowflake ice. */
export const HEX_ICE = '#9ad8ff';

/** Everyday look: frosted ice cells, navy numbers, a deep-blue loop. Christmas: paper and mint cells in a pine frame. */
const LOOKS = {
  ice: { cells: ['#eef6fb', '#e3eff8', '#f6fafd'], frame: '#9ad8ff', frame2: '#ffffff', dot: '#7f9bb5', num: '#21405e', line: '#1d4f91', cross: '#9fb2c4', bg: '#0f1a26' },
  xmas: { cells: [XMAS.paper, '#eef5f3', '#fdf3e3'], frame: XMAS.pine, frame2: '#ffd66b', dot: XMAS.dot, num: XMAS.red, line: XMAS.pine, cross: XMAS.cross, bg: '#0c1d19' },
} as const;
const SOLUTION = '#f2b630';
const WRONG = '#e5484d';

type Point = { x: number; y: number };
/** 펜 · 지우개 · 마커, as in 슬리더링크. */
export type HexTool = 'pen' | 'eraser' | 'marker';

/** A small six-armed snowflake (Christmas corners). */
function Snowflake({ x, y, r }: { x: number; y: number; r: number }) {
  const arms = Array.from({ length: 6 }, (_, k) => {
    const a = (Math.PI / 3) * k, cx = Math.sin(a), cy = -Math.cos(a);
    const bx = cx * 0.55, by = cy * 0.55, side = 0.28;
    const l = { x: bx + (Math.sin(a - 0.9) * side), y: by - Math.cos(a - 0.9) * side }, rr = { x: bx + Math.sin(a + 0.9) * side, y: by - Math.cos(a + 0.9) * side };
    return `M0 0L${cx} ${cy}M${bx} ${by}L${l.x} ${l.y}M${bx} ${by}L${rr.x} ${rr.y}`;
  }).join('');
  return <path transform={`translate(${x} ${y}) scale(${r})`} d={arms} stroke="#ffffff" strokeWidth={0.12} strokeLinecap="round" fill="none" opacity={0.85} pointerEvents="none" />;
}

/**
 * The 육각 슬리더링크 board: a hexagon of hexagons with dots on the corners. The tools work like 슬리더링크's: with the pen a
 * tap toggles empty ↔ line (a ✕ is cleared) and a drag from corner to corner draws a line over every empty side it
 * passes (started on a line, it erases lines); the eraser clears a side, and only the marker toggles ✕.
 * Corners with three lines and clues with too many lines turn red; a clue whose count is met fades (Christmas: a
 * little gold star).
 * `festive` = the Christmas look, `skin` = a picked one (looks only); `motion` lets the season's lights move. `onMarks` gets [side, value] pairs with a
 * gesture id (one undo step per tap or drag).
 * `check`: a room match is over: the answer over my marks, with the wrong ones and the ones left (looks only).
 */
export default function HexSlitherBoard({ board, marks, tool = 'pen', onMarks, readOnly = false, solved = false, showAnswer = false, festive = false, motion = false, skin = null, check = null }: {
  board: Board; marks: number[]; tool?: HexTool; onMarks?: (changes: [number, number][], gesture: number) => void;
  readOnly?: boolean; solved?: boolean; showAnswer?: boolean; festive?: boolean; motion?: boolean; skin?: BoardSkin | null; check?: AnswerCheck | null;
}) {
  const g = geometry(board.size);
  const galaxy = skin?.id === 'galaxy', wrong = skin?.wrong ?? WRONG;
  const look = festive ? LOOKS.xmas : skin?.hex ?? LOOKS.ice;
  const svgRef = useRef<SVGSVGElement>(null);
  const gestures = useRef(0);
  const live = useRef(marks);
  useEffect(() => { live.current = marks; }, [marks]);
  const press = useRef<{ start: Point; vert: number; value: number | null; moved: boolean; gesture: number; seen: Set<number> } | null>(null);
  const p = useMemo(() => ({ size: board.size, clues: board.clues }), [board]);
  const fb = useMemo(() => feedback(p, marks), [p, marks]);
  const happy = solved || (!readOnly && isSolved(p, marks));
  const order = useMemo(() => (happy ? loopOrder(board.size, marks) : []), [happy, board.size, marks]);
  const rank = useMemo(() => new Map(order.map((e, i) => [e, i])), [order]);

  // A chime for each clue made, a cheer for the loop (the player's own moves only).
  const doneCount = useRef(fb.doneClues.size);
  useEffect(() => {
    if (!readOnly && fb.doneClues.size > doneCount.current && fb.doneClues.size % 4 === 0) playLogicChime('ding');
    doneCount.current = fb.doneClues.size;
  }, [fb, readOnly]);
  const wasSolved = useRef(solved);
  useEffect(() => { if (solved && !wasSolved.current && !showAnswer) playLogicChime('cheer'); wasSolved.current = solved; }, [solved, showAnswer]);

  const pad = 0.55;
  const vb = { x: g.box.x0 - pad, y: g.box.y0 - pad, w: g.box.x1 - g.box.x0 + pad * 2, h: g.box.y1 - g.box.y0 + pad * 2 };

  const toBoard = (e: React.PointerEvent): Point => {
    const svg = svgRef.current!;
    const m = svg.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: pt.x, y: pt.y };
  };
  const nearEdge = (q: Point) => {
    let best = -1, dist = 0.5;
    g.edges.forEach((ed, i) => {
      const a = g.verts[ed.u], b = g.verts[ed.v];
      const dx = b.x - a.x, dy = b.y - a.y, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / (dx * dx + dy * dy)));
      const d = Math.hypot(q.x - (a.x + t * dx), q.y - (a.y + t * dy));
      if (d < dist) { dist = d; best = i; }
    });
    return best;
  };
  const nearVert = (q: Point, reach: number) => {
    let best = -1, dist = reach;
    g.verts.forEach((v, i) => { const d = Math.hypot(q.x - v.x, q.y - v.y); if (d < dist) { dist = d; best = i; } });
    return best;
  };
  const edgeBetween = (a: number, b: number) => g.vertEdges[a].find((e) => g.edges[e].u === b || g.edges[e].v === b) ?? -1;

  const onDown = (e: React.PointerEvent) => {
    if (readOnly) return;
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* not every pointer can be captured */ }
    const q = toBoard(e);
    press.current = { start: q, vert: nearVert(q, 0.42), value: null, moved: false, gesture: ++gestures.current, seen: new Set() };
  };
  const onMove = (e: React.PointerEvent) => {
    const d = press.current;
    if (!d || readOnly || tool !== 'pen') return;
    const v = nearVert(toBoard(e), 0.34);
    if (v < 0 || v === d.vert) return;
    if (d.vert < 0) { d.vert = v; return; }
    const edge = edgeBetween(d.vert, v);
    d.vert = v;
    if (edge < 0 || d.seen.has(edge)) return;
    d.seen.add(edge);
    if (d.value === null) d.value = live.current[edge] === 1 ? 0 : 1;
    d.moved = true;
    // drawing fills empty sides only (a ✕ stays), erasing takes away lines only
    if (live.current[edge] === (d.value ? 0 : 1)) { playLogicTok(d.value ? 0 : 1, !d.value); onMarks?.([[edge, d.value]], d.gesture); }
  };
  const onUp = (e: React.PointerEvent) => {
    const d = press.current;
    press.current = null;
    if (!d || readOnly || d.moved) return;
    const q = toBoard(e);
    if (Math.hypot(q.x - d.start.x, q.y - d.start.y) > 0.45) return;
    const edge = nearEdge(d.start);
    if (edge < 0) return;
    const now = live.current[edge];
    const next = tool === 'eraser' ? 0 : tool === 'marker' ? (now === 2 ? 0 : 2) : now === 0 ? 1 : 0;
    if (next === now) return;
    playLogicTok(next === 1 ? 0 : 1, next === 0);
    onMarks?.([[edge, next]], d.gesture);
  };

  const hexPath = (c: number, inset = 0) => {
    const { x, y } = g.cells[c], r = 1 - inset;
    return Array.from({ length: 6 }, (_, k) => { const a = (Math.PI / 3) * k; return `${k ? 'L' : 'M'}${(x + Math.sin(a) * r).toFixed(3)} ${(y - Math.cos(a) * r).toFixed(3)}`; }).join('') + 'Z';
  };
  const mid = (e: number) => { const a = g.verts[g.edges[e].u], b = g.verts[g.edges[e].v]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  const seg = (e: number, color: string, width: number, key: string, opacity = 1, moves = !readOnly) => {
    const a = g.verts[g.edges[e].u], b = g.verts[g.edges[e].v];
    return <line key={key} className={moves ? 'bd-line' : undefined} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={width} strokeLinecap="round" opacity={opacity} />;
  };
  const rim = useMemo(() => g.edges.flatMap((ed, i) => (ed.b < 0 ? [i] : [])), [g]);
  // The star sits on the loop's topmost side once it is solved.
  const top = useMemo(() => {
    if (!happy) return null;
    let best: Point | null = null;
    marks.forEach((m, e) => { if (m !== 1) return; const q = mid(e); if (!best || q.y < best.y - 1e-6 || (Math.abs(q.y - best.y) < 1e-6 && Math.abs(q.x) < Math.abs(best.x))) best = q; });
    return best as Point | null;
  }, [happy, marks]); // eslint-disable-line react-hooks/exhaustive-deps -- mid() reads the fixed geometry
  const step = order.length ? Math.min(45, 1500 / order.length) : 0;
  // Snowflakes on the frame at the six corners of the big hexagon (Christmas).
  const corners = useMemo(() => {
    const R = board.size - 1;
    return Array.from({ length: 6 }, (_, k) => { const a = (Math.PI / 3) * k + Math.PI / 6, d = Math.sqrt(3) * R + 1; return { x: Math.sin(a) * d, y: -Math.cos(a) * d }; });
  }, [board.size]);
  const shown = check ? marks.map((m, e) => (check.wrong.has(e) ? 0 : m)) : showAnswer ? board.answer : marks;
  const ranks = useMemo(() => (check ? drawRanks(g.edges.map((ed) => [ed.u, ed.v] as const), board.answer) : null), [check, board, g]);
  const lineOf = (e: number) => { const a = g.verts[g.edges[e].u], b = g.verts[g.edges[e].v]; return [a.x, a.y, b.x, b.y] as const; };

  return (
    <svg
      ref={svgRef} viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} role="img" aria-label="board" data-testid="hexslither-board" data-size={board.size} data-seed={board.seed}
      className={`mx-auto block w-full max-w-[min(100%,calc((100svh-300px)*1.12))] touch-none select-none lg:max-w-[min(100%,calc((100svh-250px)*1.12))] ${readOnly ? '' : 'cursor-pointer'}`}
      onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { press.current = null; }}
    >
      <defs>
        <filter id={`hx-shadow-${board.seed}`} x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="0.35" stdDeviation="0.35" floodColor="#000" floodOpacity="0.45" /></filter>
      </defs>
      {/* frame: a wide stroke along the rim, half of it hidden under the cells */}
      <g filter={`url(#hx-shadow-${board.seed})`}>
        {rim.map((e) => seg(e, look.frame, festive ? 0.62 : 0.5, `f${e}`, 1, false))}
      </g>
      {/* Galaxy: a quiet violet rim while solving (a rose one passed for the player's own line); solved, it lights up rose and ice. */}
      {galaxy && rim.map((e) => {
        const q = mid(e), cx = vb.x + vb.w / 2, cy = vb.y + vb.h / 2;
        return seg(e, q.x - cx + (q.y - cy) < 0 ? (happy ? '#ff9bee' : '#7c5ae0') : happy ? '#4fd6ff' : '#4a63cf', 0.4, `f2${e}`, 1, false);
      })}
      {galaxy && rim.map((e) => seg(e, happy ? '#5a24c9' : '#2c1568', 0.28, `f3${e}`, 1, false))}
      {festive && rim.map((e) => seg(e, LOOKS.xmas.frame2, 0.5, `f2${e}`, 0.8, false))}
      {festive && rim.map((e) => {
        const a = g.verts[g.edges[e].u], b = g.verts[g.edges[e].v];
        return <line key={`cc${e}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={XMAS.red} strokeWidth={0.42} strokeDasharray="0.16 0.16" />;
      })}
      {g.cells.map((c, i) => {
        const tone = look.cells[(((c.q - c.r) % 3) + 3) % 3];
        return <path key={`c${i}`} d={hexPath(i)} fill={tone} stroke={tone} strokeWidth={0.04} data-cell={i} />;
      })}
      {g.edges.map((ed, i) => {
        const a = g.verts[ed.u], b = g.verts[ed.v];
        return <line key={`h${i}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={festive ? '#dbe6dc' : skin?.hex.grid ?? '#cfe0ee'} strokeWidth={0.025} data-edge={i} />;
      })}
      {festive && corners.map((q, k) => <Snowflake key={`sf${k}`} x={q.x} y={q.y} r={0.3} />)}
      {/* clues */}
      {board.clues.map((k, c) => {
        if (k < 0) return null;
        const { x, y } = g.cells[c];
        const over = !showAnswer && fb.overClues.has(c), met = !showAnswer && (happy || fb.doneClues.has(c));
        if (festive) {
          const color = over ? '#3d2b2b' : met ? '#23935c' : look.num;
          return (
            <g key={`n${c}`} transform={`translate(${x} ${y}) scale(1.45)`} pointerEvents="none" data-clue={k}>
              {over && <circle r={0.3} fill="none" stroke={WRONG} strokeWidth={0.035} strokeDasharray="0.07 0.055" strokeLinecap="round" />}
              <path d={HEX_DIGITS[k]} fill="none" stroke={color} strokeWidth={DIGIT_PEN} strokeLinecap="round" strokeLinejoin="round" />
              {!met && !over && <path d={HEX_DIGITS[k]} fill="none" stroke="#ffffff" strokeWidth={DIGIT_STRIPE} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={DIGIT_STRIPE_DASH} opacity={0.75} />}
              {met && <path transform="translate(0.2 -0.2)" d={starPath(0.07)} fill={XMAS.gold} stroke="#c98a00" strokeWidth={0.012} />}
            </g>
          );
        }
        return (
          <g key={`n${c}`} pointerEvents="none" data-clue={k}>
            {over && <circle cx={x} cy={y} r={0.5} fill="none" stroke={wrong} strokeWidth={0.06} strokeDasharray="0.12 0.09" />}
            <text x={x} y={y + 0.27} textAnchor="middle" fontSize={0.78} fontWeight={900} fontFamily="ui-rounded, system-ui, sans-serif" className="bd-clue" fill={over ? wrong : look.num} opacity={met ? 0.38 : 1}>{k}</text>
          </g>
        );
      })}
      {/* ✕ marks */}
      {(!showAnswer || check) && marks.map((m, e) => {
        if (m !== 2 || check?.wrong.has(e)) return null;
        const q = mid(e), s = 0.12;
        return <path key={`x${e}`} className={readOnly ? undefined : 'bd-x'} d={`M${q.x - s} ${q.y - s}L${q.x + s} ${q.y + s}M${q.x + s} ${q.y - s}L${q.x - s} ${q.y + s}`} stroke={look.cross} strokeWidth={0.06} strokeLinecap="round" pointerEvents="none" />;
      })}
      {/* lines */}
      <g pointerEvents="none">
        {showAnswer && !check && marks.map((m, e) => (m === 1 ? seg(e, look.line, 0.2, `pl${e}`, 0.22) : null))}
        {ranks && <AnswerTrack ranks={ranks} line={lineOf} color={ANSWER_TRACK[festive ? 'xmas' : skin?.id ?? 'classic']} width={check!.touched ? 0.46 : 0.22} solid={!check!.touched} />}
        {skin?.glow && !showAnswer && <g opacity={0.24}>{marks.map((m, e) => (m === 1 ? seg(e, skin.glow!, 0.46, `w${e}`) : null))}</g>}
        {shown.map((m, e) => (m === 1 ? seg(e, showAnswer && !check ? skin?.solution ?? SOLUTION : look.line, festive ? 0.17 : check ? 0.18 : 0.22, `l${e}`) : null))}
        {check && [...check.wrong].map((e) => (marks[e] === 1 ? <WrongLine key={`r${e}`} line={lineOf(e)} width={0.18} /> : <WrongCross key={`r${e}`} x={mid(e).x} y={mid(e).y} />))}
        {galaxy && !showAnswer && marks.map((m, e) => {
          if (m !== 1) return null;
          const q = mid(e);
          return <StarBead key={`b${e}`} x={q.x} y={q.y} k={e * 3} r={0.17} lit={happy} motion={motion} delay={(rank.get(e) ?? 0) * step} />;
        })}
        {festive && !showAnswer && marks.map((m, e) => {
          if (m !== 1) return null;
          const q = mid(e);
          return <Bulb key={`b${e}`} x={q.x} y={q.y} k={e * 3} lit={happy} motion={motion} delay={(rank.get(e) ?? 0) * step} />;
        })}
      </g>
      {/* corners */}
      {g.verts.map((v, i) => (
        <circle key={`d${i}`} cx={v.x} cy={v.y} r={fb.badVerts.has(i) && !showAnswer ? 0.16 : 0.075} fill={fb.badVerts.has(i) && !showAnswer ? wrong : look.dot} stroke={galaxy && fb.badVerts.has(i) && !showAnswer ? '#ffffff' : undefined} strokeWidth={0.045} pointerEvents="none" />
      ))}
      {festive && top && <GoldStar cx={top.x} cy={top.y - 0.05} r={0.42} />}
      {galaxy && happy && top && <PlanetTopper x={top.x} y={top.y} r={0.44} motion={motion} />}
      {!festive && !galaxy && happy && top && <path transform={`translate(${top.x} ${top.y})`} d={starPath(0.32, 0.48)} fill="#ffffff" stroke={HEX_ICE} strokeWidth={0.05} pointerEvents="none" />}
    </svg>
  );
}
