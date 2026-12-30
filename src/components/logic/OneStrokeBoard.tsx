"use client";

import { useMemo } from 'react';
import { type AnswerCheck, drawRanks } from '@/lib/answerCheck';
import { geometry, walk, wrongNumbers } from '@/lib/onestroke';
import type { OneStrokeBoard as Board } from '@/lib/logicPuzzles';
import { GoldStar, OrnamentCap, SantaHat } from '@/components/xmas/XmasPieces';
import { PlanetRing, Rocket, StarBead } from '@/components/galaxy/GalaxyPieces';
import { XMAS, XMAS_FRAME } from '@/lib/xmasTheme';
import type { BoardSkin } from '@/lib/boardSkin';
import { ANSWER_MINE, ANSWER_TRACK, AnswerTrack, WrongCross, WrongLine } from './AnswerMarks';
import { edgeCells } from './edgeGeometry';
import { useEdgeInput } from './useEdgeInput';

const BG = '#f7f2e8';
const GRID = '#e6dccb';
const DOT = '#cfc3ae';
const LINE = '#ff8a2b';
const SOLUTION = '#f2b630';
/** Galaxy: a numbered stone is a sleeping violet world and lights up rose once the line from 1 has reached it. (Two states, nothing else: a colour per number looked like it meant something. Their light side is too pale for white numbers, so those get a dark outline.) */
const WORLDS = [['#a99ae6', '#5443a6', '#1f1358'], ['#ff9fe0', '#c22a93', '#4f0a45']] as const;

/**
 * The 한붓길 board: cream paper, numbered black stones, the line in orange between cell centers.
 * The part of the line that runs unbroken from stone 1 glows; numbers passed out of order get a red ring.
 * Drag from cell to cell to draw (starting on a line erases), or tap between two cells to cycle line → ✕ → empty.
 * `festive` draws the Christmas look, `skin` a picked one (looks only); `motion` lets Galaxy's stars light up in turn.
 * `check`: a room match is over: the answer over my marks, with the wrong ones and the ones left (looks only).
 */
export default function OneStrokeBoard({ board, marks, onMarks, readOnly = false, solved = false, showAnswer = false, festive = false, motion = false, skin = null, check = null }: {
  board: Board; marks: number[]; onMarks?: (changes: [number, number][], gesture: number) => void;
  readOnly?: boolean; solved?: boolean; showAnswer?: boolean; festive?: boolean; motion?: boolean; skin?: BoardSkin | null; check?: AnswerCheck | null;
}) {
  const n = board.size;
  const look = festive ? { bg: XMAS.paper, grid: XMAS.grid, dot: XMAS.dot, line: XMAS.red, cross: XMAS.cross } : skin ? { bg: skin.paper, grid: skin.grid, dot: skin.dot, line: skin.line, cross: skin.cross } : { bg: BG, grid: GRID, dot: DOT, line: LINE, cross: '#a89d8a' };
  const { svgRef, handlers } = useEdgeInput(n, marks, onMarks, readOnly);
  const p = useMemo(() => ({ size: n, numbers: board.numbers }), [board, n]);
  const wrong = useMemo(() => wrongNumbers(p, marks), [p, marks]);
  // Edges on the unbroken run from stone 1 (drawn brighter than loose pieces).
  const { fromStart, reached } = useMemo(() => {
    const order = walk(p, marks);
    const set = new Set<string>();
    if (order) for (let i = 0; i + 1 < order.length; i++) set.add(`${Math.min(order[i], order[i + 1])}-${Math.max(order[i], order[i + 1])}`);
    return { fromStart: set, reached: new Set(order) };
  }, [p, marks]);
  const ranks = useMemo(() => (check ? drawRanks(geometry(n).ends, board.answer, [board.numbers.indexOf(1)]) : null), [check, board, n]);
  const last = Math.max(...board.numbers);
  const galaxy = skin?.id === 'galaxy';

  const lineOf = (e: number) => {
    const [a, b] = edgeCells(n, e);
    return [(a % n) + 0.5, Math.floor(a / n) + 0.5, (b % n) + 0.5, Math.floor(b / n) + 0.5] as const;
  };
  const seg = (e: number, color: string, width: number, key: string, opacity = 1) => {
    const [a, b] = edgeCells(n, e);
    return <line key={key} className={readOnly ? undefined : 'bd-line'} x1={(a % n) + 0.5} y1={Math.floor(a / n) + 0.5} x2={(b % n) + 0.5} y2={Math.floor(b / n) + 0.5} stroke={color} strokeWidth={width} strokeLinecap="round" opacity={opacity} />;
  };
  const cross = (e: number) => {
    const [a, b] = edgeCells(n, e);
    const cx = ((a % n) + (b % n)) / 2 + 0.5, cy = (Math.floor(a / n) + Math.floor(b / n)) / 2 + 0.5, s = 0.08;
    return <path key={`x${e}`} className={readOnly ? undefined : 'bd-x'} d={`M${cx - s} ${cy - s}L${cx + s} ${cy + s}M${cx + s} ${cy - s}L${cx - s} ${cy + s}`} stroke={look.cross} strokeWidth={0.04} strokeLinecap="round" />;
  };

  return (
    <svg
      ref={svgRef} viewBox={`0 0 ${n} ${n}`} role="img" aria-label="board"
      className={`mx-auto block aspect-square w-full max-w-[min(100%,calc(100svh-300px))] touch-none select-none rounded-[18px] shadow-[0_18px_50px_rgba(0,0,0,.45),inset_0_0_0_1px_rgba(255,255,255,.6)] lg:max-w-[min(100%,calc(100svh-250px))] ${readOnly ? '' : 'cursor-pointer'}`}
      style={{ background: look.bg, ...(festive ? { boxShadow: XMAS_FRAME } : skin ? { boxShadow: skin.frame } : {}) }} {...handlers}
    >
      <defs>
        <radialGradient id="os-stone" cx="35%" cy="30%" r="75%"><stop offset="0%" stopColor="#62656f" /><stop offset="55%" stopColor="#22242b" /><stop offset="100%" stopColor="#060608" /></radialGradient>
        <radialGradient id="os-gold" cx="35%" cy="30%" r="75%"><stop offset="0%" stopColor="#ffe9a3" /><stop offset="55%" stopColor="#f2b630" /><stop offset="100%" stopColor="#b77d0a" /></radialGradient>
        {galaxy && WORLDS.map(([hi, mid, lo], i) => <radialGradient key={i} id={`os-world-${i}`} cx="35%" cy="30%" r="78%"><stop offset="0%" stopColor={hi} /><stop offset="42%" stopColor={mid} /><stop offset="100%" stopColor={lo} /></radialGradient>)}
        {festive && <radialGradient id="os-pine" cx="35%" cy="30%" r="75%"><stop offset="0%" stopColor="#4fae7d" /><stop offset="55%" stopColor="#1e6b47" /><stop offset="100%" stopColor="#0c3524" /></radialGradient>}
      </defs>
      {Array.from({ length: n - 1 }, (_, i) => (
        <g key={`g${i}`} stroke={look.grid} strokeWidth={0.02}><line x1={i + 1} y1={0} x2={i + 1} y2={n} /><line x1={0} y1={i + 1} x2={n} y2={i + 1} /></g>
      ))}
      {Array.from({ length: n * n }, (_, i) => <circle key={`d${i}`} cx={(i % n) + 0.5} cy={Math.floor(i / n) + 0.5} r={0.045} fill={look.dot} />)}
      {(!showAnswer || check) && marks.map((m, e) => (m === 2 && !check?.wrong.has(e) ? cross(e) : null))}
      {ranks && <AnswerTrack ranks={ranks} line={lineOf} color={ANSWER_TRACK[festive ? 'xmas' : skin?.id ?? 'classic']} width={check!.touched ? 0.44 : 0.2} solid={!check!.touched} />}
      {skin?.glow && !showAnswer && <g opacity={0.22}>{marks.map((m, e) => (m === 1 ? seg(e, skin.glow!, 0.42, `w${e}`) : null))}</g>}
      {marks.map((m, e) => {
        if (m !== 1 || check?.wrong.has(e)) return null;
        const [a, b] = edgeCells(n, e);
        const lit = fromStart.has(`${Math.min(a, b)}-${Math.max(a, b)}`);
        const opacity = showAnswer ? 0.25 : lit ? 1 : 0.55;
        if (check) return seg(e, !skin || skin.id === 'wood' ? ANSWER_MINE : look.line, 0.15, `l${e}`);
        if (!festive) return seg(e, look.line, 0.2, `l${e}`, opacity);
        // A candy cane: white stripes along the red line.
        return (
          <g key={`l${e}`} opacity={opacity}>
            {seg(e, look.line, 0.2, 'red')}
            <line x1={(a % n) + 0.5} y1={Math.floor(a / n) + 0.5} x2={(b % n) + 0.5} y2={Math.floor(b / n) + 0.5} stroke="#ffffff" strokeWidth={0.2} strokeDasharray="0.1 0.15" strokeDashoffset={-0.075} />
          </g>
        );
      })}
      {galaxy && !showAnswer && marks.map((m, e) => {
        if (m !== 1) return null;
        const [a, b] = edgeCells(n, e);
        const r = Math.floor(a / n), c = a % n;
        return <StarBead key={`b${e}`} x={(c + (b % n)) / 2 + 0.5} y={(r + Math.floor(b / n)) / 2 + 0.5} k={r * 3 + c * 2 + (b - a === 1 ? 1 : 0)} r={0.1} lit={solved} motion={motion} delay={(r + c) * 70} />;
      })}
      {check && [...check.wrong].map((e) => {
        const [x1, y1, x2, y2] = lineOf(e);
        return marks[e] === 1 ? <WrongLine key={`r${e}`} line={[x1, y1, x2, y2]} width={0.16} /> : <WrongCross key={`r${e}`} x={(x1 + x2) / 2} y={(y1 + y2) / 2} />;
      })}
      {showAnswer && !check && board.answer.map((v, e) => (v ? seg(e, skin?.solution ?? SOLUTION, 0.2, `s${e}`) : null))}
      {board.numbers.map((k, cell) => {
        if (!k) return null;
        const cx = (cell % n) + 0.5, cy = Math.floor(cell / n) + 0.5;
        const end = k === 1 || k === last;
        return (
          <g key={`n${cell}`}>
            {wrong.has(cell) && !showAnswer && <circle cx={cx} cy={cy} r={0.42} fill="none" stroke="#ff4d5e" strokeWidth={0.06} />}
            {end && <circle cx={cx} cy={cy} r={0.4} fill="none" stroke={look.line} strokeWidth={0.05} opacity={0.8} />}
            {festive && k === last && <GoldStar cx={cx} cy={cy} r={0.5} />}
            {galaxy && k === last && <PlanetRing cx={cx} cy={cy} r={0.32} color="#ffd98a" part="back" slim={!solved} />}
            <circle cx={cx} cy={cy + 0.03} r={0.33} fill="rgba(40,24,10,.18)" />
            <circle cx={cx} cy={cy} r={0.33} fill={solved ? 'url(#os-gold)' : festive && !end ? 'url(#os-pine)' : galaxy ? `url(#os-world-${k === 1 || reached.has(cell) ? 1 : 0})` : 'url(#os-stone)'} stroke={skin?.rim ?? 'none'} strokeWidth={0.03} />
            <text x={cx} y={cy + 0.12} textAnchor="middle" fontSize={0.34} fontWeight={900} fill={solved ? '#3a2600' : '#ffffff'} {...(galaxy && !solved ? { stroke: 'rgba(14,6,44,.9)', strokeWidth: 0.07, strokeLinejoin: 'round' as const, paintOrder: 'stroke' } : {})} fontFamily="ui-rounded, 'SF Pro Rounded', system-ui, sans-serif">{k}</text>
            {galaxy && k === last && <PlanetRing cx={cx} cy={cy + 0.05} r={0.32} color="#ffd98a" part="front" slim={!solved} />}
            {galaxy && k === 1 && <Rocket cx={cx} cy={cy} r={0.33} />}
            {festive && (k === 1 ? <SantaHat cx={cx} cy={cy} r={0.33} /> : k !== last && <OrnamentCap cx={cx} cy={cy} r={0.33} />)}
          </g>
        );
      })}
    </svg>
  );
}
