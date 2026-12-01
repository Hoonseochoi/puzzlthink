"use client";

import { useId, useMemo } from 'react';
import { type Cell, type TeamId, SIZE, THRONE, MARK, cellLabel, isPicture, rowCol, teamName, teamOf } from '@/lib/regionWar';

const U = 10; // one cell, in board units
const M = 3; // the margin round the cells
const W = SIZE * U + M * 2;
const IN = 0.85; // territory lines sit this far inside a cell, so two regions' lines on one border both show
const at = (i: number) => M + i * U;
/** The PUZZLTHINK mark in board units, drawn smoothly over the finished board (MARK is in cell units). */
const MX = M + MARK.cx * U, MY = M + MARK.cy * U, MR = MARK.r * U;
/** The circle as one path from its top, clockwise, so its stroke can be drawn round. */
const RING = `M${MX} ${MY - MR}A${MR} ${MR} 0 1 1 ${MX} ${MY + MR}A${MR} ${MR} 0 1 1 ${MX} ${MY - MR}`;
const ANIM = `.rb-draw{stroke-dasharray:1;stroke-dashoffset:1;animation:rb-draw 2.2s cubic-bezier(.45,0,.25,1) forwards}
@keyframes rb-draw{to{stroke-dashoffset:0}}
.rb-eye{opacity:0;transform-box:fill-box;transform-origin:center;transform:scale(.4);animation:rb-eye .55s cubic-bezier(.3,1.5,.5,1) forwards}
@keyframes rb-eye{to{opacity:1;transform:none}}
.rb-fade{opacity:0;animation:rb-fade .8s ease-out 1.9s forwards}
@keyframes rb-fade{to{opacity:1}}
.rb-rise{opacity:0;transform:translateY(8px);animation:rb-rise .7s ease-out 2.6s forwards}
@keyframes rb-rise{to{opacity:1;transform:none}}
.rb-glow{animation:rb-pulse 2.6s ease-in-out 2.8s infinite alternate}
@keyframes rb-pulse{from{opacity:.8}to{opacity:1}}
@media (prefers-reduced-motion:reduce){.rb-draw{animation:none;stroke-dashoffset:0}.rb-eye,.rb-fade,.rb-rise{animation:none;opacity:1;transform:none}.rb-glow{animation:none}}`;

/** The crown on the throne, centred on (x, y). */
const crown = (x: number, y: number, s: number) =>
  `M${x - 2.6 * s} ${y + 1.4 * s}L${x - 3 * s} ${y - 1.8 * s}L${x - 1.3 * s} ${y - 0.2 * s}L${x} ${y - 2.4 * s}L${x + 1.3 * s} ${y - 0.2 * s}L${x + 3 * s} ${y - 1.8 * s}L${x + 2.6 * s} ${y + 1.4 * s}Z`;

/**
 * The 대항전 map drawn as one giant 슬리더링크 board: a dot at every cell corner, and empty cells are just the dark board.
 * A taken cell fills with its region's neon colour (colour only, no letters on the board); each region's land is ringed by a glowing line, like a
 * 슬리더링크 loop, wherever it meets another region or the empty board. The throne in the middle has its own gold frame.
 * A hidden picture runs under it all (PICTURE: the PUZZLTHINK mark sampled at the cell centres): its cells fill bright and
 * the others dark, whoever takes them, so the face shows through as the board fills; no outline is drawn before it is
 * finished. When all 121 cells are taken, the board's markers step aside, the real mark is drawn over the mosaic (its
 * circle glowing round from the top, then its two eyes) and the PUZZLTHINK wordmark rises under the board (no motion
 * with reduced motion).
 * Taps land on a grid of buttons laid over the drawing (one per cell, with its name for screen readers).
 */
export default function RegionBoard({ cells, myTeam, open, sel, onPick, locale, label, emptyLabel, completeTitle, completeLine }: {
  cells: Cell[]; myTeam: TeamId | null; open: Set<number>; sel: number | null; onPick: (idx: number) => void; locale: string; label: string; emptyLabel: string;
  completeTitle: string; completeLine: string;
}) {
  const complete = cells.length === SIZE * SIZE && cells.every((c) => c.owner);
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
    <>
    {complete && <style>{ANIM}</style>}
    <div className="relative aspect-square w-full select-none" data-complete={complete ? '' : undefined}>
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

        {/* the throne: a gold frame and its crown, glowing faintly even when empty (stepping aside on the finished board) */}
        {!complete && <rect x={at(tc) + 0.4} y={at(tr) + 0.4} width={U - 0.8} height={U - 0.8} rx="1" fill="#ffd36b" fillOpacity={throneTeam ? 0 : 0.07} stroke="#ffd36b" strokeOpacity=".55" strokeWidth=".45" strokeDasharray="1.2 .8" />}

        {/* taken cells, colour only: a picture cell bright with a soft glow under it, any other cell dark (darker still
            on the finished board), so the hidden mark reads whatever the colours */}
        <g filter={`url(#rb-soft-${id})`} opacity=".7">
          {cells.map((cell) => { const t = teamOf(cell.owner); if (!t || !isPicture(cell.idx)) return null; const [r, c] = rowCol(cell.idx); return <rect key={cell.idx} x={at(c) + 1.5} y={at(r) + 1.5} width={U - 3} height={U - 3} fill={t.color} />; })}
        </g>
        {cells.map((cell) => {
          const t = teamOf(cell.owner);
          if (!t) return null;
          const [r, c] = rowCol(cell.idx);
          return <rect key={cell.idx} x={at(c)} y={at(r)} width={U} height={U} fill={t.color} fillOpacity={isPicture(cell.idx) ? 0.8 : complete ? 0.05 : 0.11} />;
        })}
        {!complete && <path d={crown(at(tc) + U / 2, at(tr) + U / 2, 0.95)} fill={throneTeam ? '#ffd36b' : 'none'} stroke="#ffd36b" strokeWidth=".55" strokeLinejoin="round" opacity=".95" />}

        {/* the dots, at every corner of the board */}
        <g fill="#ffffff" fillOpacity=".34">
          {Array.from({ length: (SIZE + 1) * (SIZE + 1) }, (_, i) => <circle key={i} cx={at(i % (SIZE + 1))} cy={at(Math.floor(i / (SIZE + 1)))} r=".5" />)}
        </g>

        {/* each region's land, ringed like a 슬리더링크 loop; my region's ring brighter */}
        <g filter={`url(#rb-glow-${id})`} strokeLinecap="round" fill="none" opacity={complete ? 0.12 : 1}>
          {loops.map(([team, d]) => <path key={team} d={d.join('')} stroke={teamOf(team)?.color} strokeWidth={team === myTeam ? 1.25 : 0.9} />)}
        </g>
        {myTeam && !complete && loops.filter(([team]) => team === myTeam).map(([team, d]) => <path key={`core-${team}`} d={d.join('')} stroke="#ffffff" strokeOpacity=".85" strokeWidth=".38" strokeLinecap="round" fill="none" />)}

        {/* other regions' cells I may attack now, my records, my tries (none on the finished board) */}
        {!complete && cells.map((cell) => {
          const [r, c] = rowCol(cell.idx);
          const x = at(c), y = at(r);
          return <g key={`m-${cell.idx}`}>
            {open.has(cell.idx) && cell.owner && cell.owner !== myTeam && !cell.tried && <rect x={x + 1.9} y={y + 1.9} width={U - 3.8} height={U - 3.8} rx=".6" fill="none" stroke="#ffffff" strokeOpacity=".75" strokeWidth=".4" strokeDasharray="1 .7" />}
            {cell.mine && <path d={`M${x + U - 2} ${y + 1}l.45 1 1 .45 -1 .45 -.45 1 -.45 -1 -1 -.45 1 -.45z`} fill="#ffffff" />}
            {cell.tried && !cell.mine && <path d={`M${x + U - 2.6} ${y + U - 2.6}l1.2 1.2m0 -1.2l-1.2 1.2`} stroke="#ffffff" strokeOpacity=".55" strokeWidth=".35" strokeLinecap="round" />}
          </g>;
        })}

        {sel !== null && (() => { const [r, c] = rowCol(sel); return <rect x={at(c) - 0.3} y={at(r) - 0.3} width={U + 0.6} height={U + 0.6} rx=".8" fill="none" stroke="#ffffff" strokeWidth=".7" filter={`url(#rb-glow-${id})`} />; })()}
        {/* the finished board: the real mark over the mosaic — a gloss on the face, its circle drawn round, then its eyes */}
        {complete && <>
          <clipPath id={`rb-face-${id}`}><circle cx={MX} cy={MY} r={MR} /></clipPath>
          <g clipPath={`url(#rb-face-${id})`} className="rb-fade">
            <ellipse cx={MX - MR * 0.32} cy={MY - MR * 0.52} rx={MR * 0.42} ry={MR * 0.17} fill="#ffffff" opacity=".16" transform={`rotate(-30 ${MX - MR * 0.32} ${MY - MR * 0.52})`} />
          </g>
          <g className="rb-glow" filter={`url(#rb-glow-${id})`}>
            <path d={RING} pathLength={1} className="rb-draw" fill="none" stroke="#fff6d6" strokeWidth="1.6" strokeLinecap="round" />
            {MARK.eyes.map((e, i) => {
              const ex = M + e.x * U, ey = M + e.y * U, w = e.w * U, h = e.h * U;
              return <g key={i} transform={`rotate(${MARK.turn} ${ex} ${ey})`}>
                <rect x={ex - w / 2} y={ey - h / 2} width={w} height={h} rx={w / 2} className="rb-eye" style={{ animationDelay: `${2.05 + i * 0.15}s` }}
                  fill="#120a24" stroke="#fff6d6" strokeWidth="1.2" />
              </g>;
            })}
          </g>
        </>}
        {complete && <rect x="0.4" y="0.4" width={W - 0.8} height={W - 0.8} rx="2.9" fill="none" stroke="#ffd36b" strokeWidth=".7" className="rb-rise" filter={`url(#rb-glow-${id})`} />}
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
    {complete && (
      <div className="rb-rise mt-3 flex items-center justify-center gap-3 rounded-xl border border-[#ffd36b]/40 bg-[radial-gradient(ellipse_at_50%_0%,rgba(255,211,107,.18),transparent_70%)] px-4 py-3" data-testid="rw-complete">
        <svg viewBox="0 0 30 30" width={40} height={40} aria-hidden>
          <defs><radialGradient id={`rb-mk-${id}`} cx="35%" cy="30%" r="80%"><stop offset="0%" stopColor="#ff6b6b" /><stop offset="100%" stopColor="#d9232e" /></radialGradient></defs>
          <circle cx="15" cy="15" r="13.5" fill={`url(#rb-mk-${id})`} />
          <rect x="14.4" y="7.8" width="3.4" height="7" rx="1.7" transform="rotate(-24 16.1 11.3)" fill="#ffffff" />
          <rect x="20.2" y="7.1" width="3.4" height="7" rx="1.7" transform="rotate(-24 21.9 10.6)" fill="#ffffff" />
        </svg>
        <div className="min-w-0">
          <p className="text-[10px] font-black tracking-[0.2em] text-[#ffd36b]">{completeTitle}</p>
          <p className="text-[22px] font-black leading-none tracking-[0.08em] text-white [text-shadow:0_0_14px_rgba(255,211,107,.55)]">PUZZLTHINK</p>
          <p className="mt-1 break-keep text-[11px] font-bold text-white/60">{completeLine}</p>
        </div>
      </div>
    )}
    </>
  );
}
