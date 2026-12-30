"use client";

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { type AnswerCheck, drawRanks } from '@/lib/answerCheck';
import { geometry, paint, unfilledAfterLinking } from '@/lib/colorlink';
import type { ColorLinkBoard as Board } from '@/lib/logicPuzzles';
import { Bulb, OrnamentCap } from '@/components/xmas/XmasPieces';
import { PlanetRing, StarBead } from '@/components/galaxy/GalaxyPieces';
import { XMAS, XMAS_FRAME } from '@/lib/xmasTheme';
import type { BoardSkin } from '@/lib/boardSkin';
import { AnswerTrack, WrongCross, WrongLine } from './AnswerMarks';
import { ColorStone, LINK_COLORS, WIDE_COLORS, pairLetter } from './ColorStone';
import { edgeCells } from './edgeGeometry';
import { useEdgeInput } from './useEdgeInput';

/**
 * The 컬러 잇기 board: coloured stone pairs on cream paper. A line takes the colour of the stone it leaves from,
 * and the cells it fills are tinted. Stones whose line branches or meets the wrong colour frown; all smile when solved.
 * Drag from cell to cell to draw (starting on a line erases), or tap between two cells to cycle line → ✕ → empty.
 * `festive` draws the Christmas look, `skin` a picked one (looks only); `motion` lets the season's lights move.
 * `check`: a room match is over: the answer over my marks, with the wrong ones and the ones left (looks only).
 */
export default function ColorLinkBoard({ board, marks, onMarks, readOnly = false, solved = false, festive = false, motion = false, skin = null, check = null }: {
  board: Board; marks: number[]; onMarks?: (changes: [number, number][], gesture: number) => void;
  readOnly?: boolean; solved?: boolean; festive?: boolean; motion?: boolean; skin?: BoardSkin | null; check?: AnswerCheck | null;
}) {
  const n = board.size;
  const { svgRef, handlers } = useEdgeInput(n, marks, onMarks, readOnly);
  const t = useTranslations('Logic');
  const galaxy = skin?.id === 'galaxy';
  // seven colours tell seven pairs apart; a board with more takes the wide palette and a letter on every stone
  const wide = Math.max(...board.ends) > LINK_COLORS.length;
  const colorOf = (k: number) => (wide ? WIDE_COLORS[(k - 1) % WIDE_COLORS.length] : LINK_COLORS[(k - 1) % LINK_COLORS.length]);
  const { color, broken } = useMemo(() => paint({ size: n, ends: board.ends }, check ? board.answer : marks), [board, marks, n, check]);
  const ranks = useMemo(() => (check ? drawRanks(geometry(n).ends, board.answer, board.ends.flatMap((k, i) => (k && board.ends.indexOf(k) === i ? [i] : []))) : null), [check, board, n]);
  const lineOf = (e: number) => {
    const [a, b] = edgeCells(n, e);
    return [(a % n) + 0.5, Math.floor(a / n) + 0.5, (b % n) + 0.5, Math.floor(b / n) + 0.5] as const;
  };
  // Every pair joined but cells left over: the puzzle isn't done until every cell is filled, so say so.
  const unfilled = useMemo(() => (readOnly || solved ? null : unfilledAfterLinking({ size: n, ends: board.ends }, marks)), [board, marks, n, readOnly, solved]);

  return (
    <div className="relative">
    {unfilled && (
      <p role="status" className="pointer-events-none absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-[#ff6b4a] px-3 py-1.5 text-[11px] font-black text-white shadow-lg">
        {t('colorlinkFillAll', { count: unfilled.length })}
      </p>
    )}
    <svg
      ref={svgRef} viewBox={`0 0 ${n} ${n}`} role="img" aria-label="board"
      className={`mx-auto block aspect-square w-full max-w-[min(100%,calc(100svh-300px))] touch-none select-none rounded-[18px] shadow-[0_18px_50px_rgba(0,0,0,.45),inset_0_0_0_1px_rgba(255,255,255,.6)] lg:max-w-[min(100%,calc(100svh-250px))] ${readOnly ? '' : 'cursor-pointer'}`}
      style={festive ? { background: XMAS.paper, boxShadow: XMAS_FRAME } : skin ? { background: skin.paper, boxShadow: skin.frame } : { background: '#f7f2e8' }} {...handlers}
    >
      {/* Filled cells take a light tint of their line's colour. */}
      {color.map((k, i) => (k && !board.ends[i] ? <rect key={`t${i}`} x={i % n} y={Math.floor(i / n)} width={1} height={1} fill={colorOf(k).fill} opacity={skin ? skin.tint + (solved ? 0.14 : 0) : solved ? 0.28 : 0.16} style={{ transition: 'opacity .3s' }} /> : null))}
      {unfilled?.map((i) => (
        <rect key={`u${i}`} x={(i % n) + 0.08} y={Math.floor(i / n) + 0.08} width={0.84} height={0.84} rx={0.12} fill="#ff6b4a" opacity={0.18} stroke="#ff6b4a" strokeWidth={0.03} strokeDasharray="0.08 0.06">
          <animate attributeName="opacity" values="0.1;0.3;0.1" dur="1.4s" repeatCount="indefinite" />
        </rect>
      ))}
      {Array.from({ length: n - 1 }, (_, i) => (
        <g key={`g${i}`} stroke={festive ? XMAS.grid : skin?.grid ?? '#e6dccb'} strokeWidth={0.02}><line x1={i + 1} y1={0} x2={i + 1} y2={n} /><line x1={0} y1={i + 1} x2={n} y2={i + 1} /></g>
      ))}
      {/* On wood the greens, oranges and yellows are close to the board's own colour: a dark casing keeps every line readable.
          In deep space the violet and blue are: a bright edge in the line's own colour. */}
      {(skin?.id === 'wood' || galaxy) && marks.map((m, e) => {
        if (m !== 1 || check?.wrong.has(e)) return null;
        const [a, b] = edgeCells(n, e);
        const k = color[a] && color[a] === color[b] ? color[a] : 0;
        return <line key={`c${e}`} x1={(a % n) + 0.5} y1={Math.floor(a / n) + 0.5} x2={(b % n) + 0.5} y2={Math.floor(b / n) + 0.5} stroke={!galaxy ? '#3a1d0c' : k ? colorOf(k).hi : '#d9d0f5'} strokeOpacity={galaxy ? 1 : 0.6} strokeWidth={galaxy ? 0.37 : 0.38} strokeLinecap="round" />;
      })}
      {/* Each line of the answer in its pair's colour; my right ones over it, solid. */}
      {ranks && <AnswerTrack ranks={ranks} line={lineOf} color={(e) => colorOf(color[edgeCells(n, e)[0]]).fill} width={check!.touched ? 0.42 : 0.3} solid={!check!.touched} />}
      {marks.map((m, e) => {
        if (check?.wrong.has(e)) return null;
        const [a, b] = edgeCells(n, e);
        const x1 = (a % n) + 0.5, y1 = Math.floor(a / n) + 0.5, x2 = (b % n) + 0.5, y2 = Math.floor(b / n) + 0.5;
        if (m === 2) {
          const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, s = 0.08;
          return <path key={`x${e}`} className={readOnly ? undefined : 'bd-x'} d={`M${cx - s} ${cy - s}L${cx + s} ${cy + s}M${cx + s} ${cy - s}L${cx - s} ${cy + s}`} stroke={festive ? XMAS.cross : skin?.cross ?? '#a89d8a'} strokeWidth={0.04} strokeLinecap="round" />;
        }
        if (m !== 1) return null;
        const k = color[a] && color[a] === color[b] ? color[a] : 0;
        return <line key={`l${e}`} className={readOnly ? undefined : 'bd-line'} x1={x1} y1={y1} x2={x2} y2={y2} stroke={k ? colorOf(k).fill : skin?.loose ?? '#9a8f7c'} strokeWidth={0.3} strokeLinecap="round" />;
      })}
      {check && [...check.wrong].map((e) => {
        const [x1, y1, x2, y2] = lineOf(e);
        return marks[e] === 1 ? <WrongLine key={`w${e}`} line={[x1, y1, x2, y2]} width={0.16} /> : <WrongCross key={`w${e}`} x={(x1 + x2) / 2} y={(y1 + y2) / 2} />;
      })}
      {/* Warm white bulbs only: other colours could be read as a line's own. */}
      {festive && !check && marks.map((m, e) => {
        if (m !== 1) return null;
        const [a, b] = edgeCells(n, e);
        const r = Math.floor(a / n), c = a % n;
        return <Bulb key={`b${e}`} x={(c + (b % n)) / 2 + 0.5} y={(r + Math.floor(b / n)) / 2 + 0.5} color="#fff0c2" lit={solved} motion={motion} delay={(r + c) * 70} />;
      })}
      {galaxy && !check && marks.map((m, e) => {
        if (m !== 1) return null;
        const [a, b] = edgeCells(n, e);
        const r = Math.floor(a / n), c = a % n;
        return <StarBead key={`b${e}`} x={(c + (b % n)) / 2 + 0.5} y={(r + Math.floor(b / n)) / 2 + 0.5} color="#ffffff" r={0.1} lit={solved} motion={motion} delay={(r + c) * 70} />;
      })}
      {board.ends.map((k, cell) => {
        if (!k) return null;
        const cx = (cell % n) + 0.5, cy = Math.floor(cell / n) + 0.5;
        return (
          <g key={`s${cell}`}>
            {galaxy && <PlanetRing cx={cx} cy={cy} r={0.32} color={colorOf(k).hi} part="back" slim={!solved} />}
            <ColorStone id="cl" k={k} cx={cx} cy={cy} r={galaxy ? 0.32 : wide ? 0.38 : 0.34} mood={broken.has(cell) ? 'worried' : solved ? 'happy' : 'idle'} color={wide ? colorOf(k) : undefined} label={wide ? pairLetter(k) : undefined} />
            {festive && <OrnamentCap cx={cx} cy={cy} r={0.34} />}
            {galaxy && <PlanetRing cx={cx} cy={cy} r={0.32} color={colorOf(k).hi} part="front" slim={!solved} />}
          </g>
        );
      })}
    </svg>
    </div>
  );
}
