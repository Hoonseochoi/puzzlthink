"use client";

import { useId, useMemo } from 'react';
import { type Cell, type TeamId, SIZE, THRONE, cellLabel, rowCol, teamMark, teamName, teamOf } from '@/lib/regionWar';

const U = 10; // one cell, in board units
const M = 3; // the margin round the cells
const W = SIZE * U + M * 2;
const IN = 0.85; // territory lines sit this far inside a cell, so two regions' lines on one border both show
const at = (i: number) => M + i * U;

/** The crown on the throne, centred on (x, y). */
const crown = (x: number, y: number, s: number) =>
  `M${x - 2.6 * s} ${y + 1.4 * s}L${x - 3 * s} ${y - 1.8 * s}L${x - 1.3 * s} ${y - 0.2 * s}L${x} ${y - 2.4 * s}L${x + 1.3 * s} ${y - 0.2 * s}L${x + 3 * s} ${y - 1.8 * s}L${x + 2.6 * s} ${y + 1.4 * s}Z`;

/**
 * The 대항전 map drawn as one giant 슬리더링크 board: a dot at every cell corner, and empty cells are just the dark board.
 * A taken cell fills with its region's neon colour and mark; each region's land is ringed by a glowing line, like a
 * 슬리더링크 loop, wherever it meets another region or the empty board. The throne in the middle has its own gold frame.
 * Taps land on a grid of buttons laid over the drawing (one per cell, with its name for screen readers).
 */
export default function RegionBoard({ cells, myTeam, open, sel, onPick, locale, label, emptyLabel }: {
  cells: Cell[]; myTeam: TeamId | null; open: Set<number>; sel: number | null; onPick: (idx: number) => void; locale: string; label: string; emptyLabel: string;
}) {
  const id = useId().replace(/:/g, '');
  const owner = (r: number, c: number) => (r >= 0 && r < SIZE && c >= 0 && c < SIZE ? cells[r * SIZE + c]?.owner ?? null : null);

  // Each region's outline: per cell, the sides where the next cell is not the same region, with ends that meet the
  // neighbouring segments (straight on, round a convex corner, or into a concave one), so the lines close into loops.
  const loops = useMemo(() => {
    const byTeam = new Map<TeamId, string[]>();
    for (const cell of cells) {
      const t = cell.owner;
      if (!t) continue;
      const [r, c] = rowCol(cell.idx);
      const same = (dr: number, dc: number) => owner(r + dr, c + dc) === t;
      const x0 = at(c), x1 = at(c + 1), y0 = at(r), y1 = at(r + 1);
      const d: string[] = [];
      // the end of a side: inset at a convex corner, flush when the line runs on, past the edge into a concave corner
      const end = (sideOpen: boolean, diag: boolean, flush: number, sign: number) => (sideOpen ? flush + sign * IN : diag ? flush - sign * IN : flush);
      if (!same(-1, 0)) d.push(`M${end(!same(0, -1), same(-1, -1), x0, 1)} ${y0 + IN}H${end(!same(0, 1), same(-1, 1), x1, -1)}`);
      if (!same(1, 0)) d.push(`M${end(!same(0, -1), same(1, -1), x0, 1)} ${y1 - IN}H${end(!same(0, 1), same(1, 1), x1, -1)}`);
      if (!same(0, -1)) d.push(`M${x0 + IN} ${end(!same(-1, 0), same(-1, -1), y0, 1)}V${end(!same(1, 0), same(1, -1), y1, -1)}`);
      if (!same(0, 1)) d.push(`M${x1 - IN} ${end(!same(-1, 0), same(-1, 1), y0, 1)}V${end(!same(1, 0), same(1, 1), y1, -1)}`);
      byTeam.set(t, [...(byTeam.get(t) ?? []), ...d]);
    }
    return [...byTeam.entries()];
  }, [cells]); // eslint-disable-line react-hooks/exhaustive-deps -- owner() reads cells

  const [tr, tc] = rowCol(THRONE);
  const throne = cells[THRONE];
  const throneTeam = teamOf(throne?.owner);

  return (
    <div className="relative aspect-square w-full select-none">
      <svg viewBox={`0 0 ${W} ${W}`} className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <radialGradient id={`rb-bg-${id}`} cx="50%" cy="45%" r="70%"><stop offset="0%" stopColor="#15132a" /><stop offset="100%" stopColor="#07070e" /></radialGradient>
          <filter id={`rb-glow-${id}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="1.1" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id={`rb-soft-${id}`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2" /></filter>
        </defs>
        <rect x="0" y="0" width={W} height={W} rx="3.2" fill={`url(#rb-bg-${id})`} />
        <rect x="0.4" y="0.4" width={W - 0.8} height={W - 0.8} rx="2.9" fill="none" stroke="#8f7cff" strokeOpacity=".25" strokeWidth=".5" />

        {/* the throne: a gold frame and its crown, glowing faintly even when empty */}
        <rect x={at(tc) + 0.4} y={at(tr) + 0.4} width={U - 0.8} height={U - 0.8} rx="1" fill="#ffd36b" fillOpacity={throneTeam ? 0 : 0.07} stroke="#ffd36b" strokeOpacity=".55" strokeWidth=".45" strokeDasharray="1.2 .8" />

        {/* taken cells: the region's colour, a soft glow under it, and its mark */}
        <g filter={`url(#rb-soft-${id})`} opacity=".55">
          {cells.map((cell) => { const t = teamOf(cell.owner); if (!t) return null; const [r, c] = rowCol(cell.idx); return <rect key={cell.idx} x={at(c) + 1.5} y={at(r) + 1.5} width={U - 3} height={U - 3} fill={t.color} />; })}
        </g>
        {cells.map((cell) => {
          const t = teamOf(cell.owner);
          if (!t) return null;
          const [r, c] = rowCol(cell.idx);
          return <g key={cell.idx}>
            <rect x={at(c)} y={at(r)} width={U} height={U} fill={t.color} fillOpacity=".3" />
            <text x={at(c) + U / 2} y={at(r) + U / 2 + (cell.idx === THRONE ? 2.4 : 1.25)} textAnchor="middle" fontSize={locale === 'en' ? 3 : 3.6} fontWeight="900" fill="#ffffff" fillOpacity=".92"
              style={{ fontFamily: 'ui-rounded, system-ui, sans-serif' }}>{teamMark(t.id, locale)}</text>
          </g>;
        })}
        <path d={crown(at(tc) + U / 2, at(tr) + (throneTeam ? 2.9 : U / 2), throneTeam ? 0.62 : 0.95)} fill={throneTeam ? '#ffd36b' : 'none'} stroke="#ffd36b" strokeWidth=".55" strokeLinejoin="round" opacity=".95" />

        {/* the dots, at every corner of the board */}
        <g fill="#ffffff" fillOpacity=".34">
          {Array.from({ length: (SIZE + 1) * (SIZE + 1) }, (_, i) => <circle key={i} cx={at(i % (SIZE + 1))} cy={at(Math.floor(i / (SIZE + 1)))} r=".5" />)}
        </g>

        {/* each region's land, ringed like a 슬리더링크 loop; my region's ring brighter */}
        <g filter={`url(#rb-glow-${id})`} strokeLinecap="round" fill="none">
          {loops.map(([team, d]) => <path key={team} d={d.join('')} stroke={teamOf(team)?.color} strokeWidth={team === myTeam ? 1.25 : 0.9} />)}
        </g>
        {myTeam && loops.filter(([team]) => team === myTeam).map(([team, d]) => <path key={`core-${team}`} d={d.join('')} stroke="#ffffff" strokeOpacity=".85" strokeWidth=".38" strokeLinecap="round" fill="none" />)}

        {/* other regions' cells I may attack now, my records, my tries */}
        {cells.map((cell) => {
          const [r, c] = rowCol(cell.idx);
          const x = at(c), y = at(r);
          return <g key={`m-${cell.idx}`}>
            {open.has(cell.idx) && cell.owner && cell.owner !== myTeam && !cell.tried && <rect x={x + 1.9} y={y + 1.9} width={U - 3.8} height={U - 3.8} rx=".6" fill="none" stroke="#ffffff" strokeOpacity=".75" strokeWidth=".4" strokeDasharray="1 .7" />}
            {cell.mine && <path d={`M${x + U - 2} ${y + 1}l.45 1 1 .45 -1 .45 -.45 1 -.45 -1 -1 -.45 1 -.45z`} fill="#ffffff" />}
            {cell.tried && !cell.mine && <path d={`M${x + U - 2.6} ${y + U - 2.6}l1.2 1.2m0 -1.2l-1.2 1.2`} stroke="#ffffff" strokeOpacity=".55" strokeWidth=".35" strokeLinecap="round" />}
          </g>;
        })}

        {sel !== null && (() => { const [r, c] = rowCol(sel); return <rect x={at(c) - 0.3} y={at(r) - 0.3} width={U + 0.6} height={U + 0.6} rx=".8" fill="none" stroke="#ffffff" strokeWidth=".7" filter={`url(#rb-glow-${id})`} />; })()}
      </svg>

      <div role="grid" aria-label={label} className="absolute grid" style={{ inset: `${(M / W) * 100}%`, gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))` }}>
        {cells.map((cell) => {
          const t = teamOf(cell.owner);
          return <button key={cell.idx} type="button" onClick={() => onPick(cell.idx)} aria-pressed={sel === cell.idx}
            data-open={open.has(cell.idx) && !cell.tried ? '' : undefined}
            aria-label={`${cellLabel(cell.idx)} ${t ? teamName(t.id, locale) : emptyLabel}`}
            className="aspect-square rounded-[2px] outline-none focus-visible:ring-2 focus-visible:ring-white/80" />;
        })}
      </div>
    </div>
  );
}
