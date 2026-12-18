"use client";

import { memo, useId, useMemo } from 'react';
import { Stone, useStoneChoiceMap } from '@/components/StoneAvatar';
import { type Cell, type TeamId, SIZE, THRONE, cellLabel, rowCol, teamName, teamOf } from '@/lib/regionWar';

const U = 10; // one cell, in board units
const M = 3; // the margin round the cells
const W = SIZE * U + M * 2;
const GAP = 0.85; // each taken cell is a tile this far inside its cell, so the dark board between two tiles marks every border
const at = (i: number) => M + i * U;

/** The crown on the throne, centred on (x, y). */
const crown = (x: number, y: number, s: number) =>
  `M${x - 2.6 * s} ${y + 1.4 * s}L${x - 3 * s} ${y - 1.8 * s}L${x - 1.3 * s} ${y - 0.2 * s}L${x} ${y - 2.4 * s}L${x + 1.3 * s} ${y - 0.2 * s}L${x + 3 * s} ${y - 1.8 * s}L${x + 2.6 * s} ${y + 1.4 * s}Z`;

/**
 * One holder's stone on a tile (their profile icon, as everywhere on the site). Drawn from the shared stone map with no
 * lookups of its own (`stone` given, no supporter cover), and memoised, so 121 of them cost nothing on a map refresh.
 * A hidden holder (or none known) gets a plain grey stone.
 */
const TileStone = memo(function TileStone({ name, stone }: { name: string | null; stone: string | null }) {
  return <span className="block aspect-square w-[60%] drop-shadow-[0_1px_1.5px_rgba(0,0,0,.6)] [&_svg]:h-full [&_svg]:w-full">
    <Stone name={name ?? '·'} size={24} stone={name ? stone : 'white'} cover={false} border={0} />
  </span>;
});

/**
 * The 대항전 map drawn as one giant 슬리더링크 board: a dot at every cell corner, and empty cells are just the dark board.
 * Regions take cells anywhere, so a real board is a mosaic: each taken cell is a tile in its region's neon colour (colour
 * only, no letters), with a dark gap round it, so two neighbouring regions always meet at a clear line and the dots sit in
 * the gaps. Only my region's land is ringed, by a glowing line along the dots like a 슬리더링크 loop. The throne in the
 * middle keeps its gold frame and crown. With `icons`, each taken tile carries its holder's stone, a little smaller than the
 * tile so the region's colour rings it and still reads first ("neon board, go stones"). When all 121 cells are taken a
 * small 「판 완성!」 note shows under the board. A cell I lost and may retake on a new board has a gold dashed rim.
 * Taps land on a grid of buttons laid over the drawing (one per cell, with its name for screen readers).
 */
export default function RegionBoard({ cells, myTeam, open, sel, onPick, locale, label, emptyLabel, completeTitle, completeLine, icons }: {
  cells: Cell[]; myTeam: TeamId | null; open: Set<number>; sel: number | null; onPick: (idx: number) => void; locale: string; label: string; emptyLabel: string;
  completeTitle: string; completeLine: string; icons: boolean;
}) {
  const stones = useStoneChoiceMap();
  const complete = cells.length === SIZE * SIZE && cells.every((c) => c.owner);
  const id = useId().replace(/:/g, '');

  // My region's outline: every side of my cells that faces another region or the empty board, along the dots.
  const myLine = useMemo(() => {
    if (!myTeam) return '';
    const mine = (r: number, c: number) => r >= 0 && r < SIZE && c >= 0 && c < SIZE && cells[r * SIZE + c]?.owner === myTeam;
    let d = '';
    for (const cell of cells) {
      if (cell.owner !== myTeam) continue;
      const [r, c] = rowCol(cell.idx);
      if (!mine(r - 1, c)) d += `M${at(c)} ${at(r)}H${at(c + 1)}`;
      if (!mine(r + 1, c)) d += `M${at(c)} ${at(r + 1)}H${at(c + 1)}`;
      if (!mine(r, c - 1)) d += `M${at(c)} ${at(r)}V${at(r + 1)}`;
      if (!mine(r, c + 1)) d += `M${at(c + 1)} ${at(r)}V${at(r + 1)}`;
    }
    return d;
  }, [cells, myTeam]);
  const myColor = teamOf(myTeam)?.color ?? '#ffffff';

  const [tr, tc] = rowCol(THRONE);
  const throneTeam = teamOf(cells[THRONE]?.owner);

  return (
    <>
    <div className="relative aspect-square w-full select-none" data-complete={complete ? '' : undefined}>
      <svg viewBox={`0 0 ${W} ${W}`} className="absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <radialGradient id={`rb-bg-${id}`} cx="50%" cy="45%" r="70%"><stop offset="0%" stopColor="#15132a" /><stop offset="100%" stopColor="#07070e" /></radialGradient>
          <linearGradient id={`rb-sheen-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffffff" stopOpacity=".28" /><stop offset=".5" stopColor="#ffffff" stopOpacity="0" /></linearGradient>
          <filter id={`rb-glow-${id}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="1.1" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
          <filter id={`rb-soft-${id}`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6" /></filter>
        </defs>
        <rect x="0" y="0" width={W} height={W} rx="3.2" fill={`url(#rb-bg-${id})`} />
        <rect x="0.4" y="0.4" width={W - 0.8} height={W - 0.8} rx="2.9" fill="none" stroke={complete ? '#ffd36b' : '#8f7cff'} strokeOpacity={complete ? 0.7 : 0.25} strokeWidth=".5" />

        {/* taken cells: a neon tile each, a soft glow under it, and a sheen on top */}
        <g filter={`url(#rb-soft-${id})`} opacity=".45">
          {cells.map((cell) => { const t = teamOf(cell.owner); if (!t) return null; const [r, c] = rowCol(cell.idx); return <rect key={cell.idx} x={at(c) + 2} y={at(r) + 2} width={U - 4} height={U - 4} fill={t.color} />; })}
        </g>
        {cells.map((cell) => {
          const t = teamOf(cell.owner);
          if (!t) return null;
          const [r, c] = rowCol(cell.idx);
          const x = at(c) + GAP, y = at(r) + GAP, s = U - GAP * 2;
          return <g key={cell.idx}>
            <rect x={x} y={y} width={s} height={s} rx="1.4" fill={t.color} fillOpacity=".86" />
            <rect x={x} y={y} width={s} height={s} rx="1.4" fill={`url(#rb-sheen-${id})`} />
          </g>;
        })}

        {/* the throne: a gold frame and its crown */}
        <rect x={at(tc) + 0.4} y={at(tr) + 0.4} width={U - 0.8} height={U - 0.8} rx="1.6" fill="#ffd36b" fillOpacity={throneTeam ? 0 : 0.07} stroke="#ffd36b" strokeOpacity={throneTeam ? 0.95 : 0.55} strokeWidth={throneTeam ? 0.7 : 0.45} strokeDasharray={throneTeam ? undefined : '1.2 .8'} />
        {/* with a stone on the throne, its crown sits on the tile's top edge */}
        {icons && throneTeam
          ? <path d={crown(at(tc) + U / 2, at(tr) + 1.7, 0.42)} fill="#ffd36b" stroke="#3a2600" strokeWidth=".35" strokeLinejoin="round" />
          : <path d={crown(at(tc) + U / 2, at(tr) + U / 2, 0.95)} fill={throneTeam ? '#ffd36b' : 'none'} stroke={throneTeam ? '#3a2600' : '#ffd36b'} strokeWidth=".55" strokeLinejoin="round" />}

        {/* the dots, at every corner of the board, in the gaps between the tiles */}
        <g fill="#ffffff" fillOpacity=".34">
          {Array.from({ length: (SIZE + 1) * (SIZE + 1) }, (_, i) => <circle key={i} cx={at(i % (SIZE + 1))} cy={at(Math.floor(i / (SIZE + 1)))} r=".5" />)}
        </g>

        {/* my region's land, ringed along the dots like a 슬리더링크 loop */}
        {myLine && <g strokeLinecap="round" fill="none">
          <path d={myLine} stroke={myColor} strokeWidth="1.3" filter={`url(#rb-glow-${id})`} />
          <path d={myLine} stroke="#ffffff" strokeOpacity=".9" strokeWidth=".45" />
        </g>}

        {/* other regions' cells I may attack now, my records, my tries */}
        {cells.map((cell) => {
          const [r, c] = rowCol(cell.idx);
          const x = at(c), y = at(r);
          return <g key={`m-${cell.idx}`}>
            {cell.retry && <rect x={x + 1.2} y={y + 1.2} width={U - 2.4} height={U - 2.4} rx="1.2" fill="none" stroke="#ffd36b" strokeWidth=".75" strokeDasharray="1.3 .6" filter={`url(#rb-glow-${id})`} />}
            {open.has(cell.idx) && cell.owner && cell.owner !== myTeam && !cell.tried && <rect x={x + 1.45} y={y + 1.45} width={U - 2.9} height={U - 2.9} rx="1" fill="none" stroke="#0b0b12" strokeOpacity=".75" strokeWidth=".55" strokeDasharray="1 .7" />}
            {cell.mine && <path d={`M${x + U - 2.4} ${y + 1.5}l.45 1 1 .45 -1 .45 -.45 1 -.45 -1 -1 -.45 1 -.45z`} fill="#ffffff" stroke="#0b0b12" strokeWidth=".25" />}
            {cell.tried && !cell.mine && !cell.retry && <path d={`M${x + U - 3} ${y + U - 3}l1.2 1.2m0 -1.2l-1.2 1.2`} stroke="#0b0b12" strokeOpacity=".65" strokeWidth=".45" strokeLinecap="round" />}
          </g>;
        })}

        {sel !== null && (() => { const [r, c] = rowCol(sel); return <rect x={at(c) - 0.3} y={at(r) - 0.3} width={U + 0.6} height={U + 0.6} rx="1.6" fill="none" stroke="#ffffff" strokeWidth=".7" filter={`url(#rb-glow-${id})`} />; })()}
      </svg>

      {/* the holders' stones (not tappable: the grid of buttons below takes the taps) */}
      {icons && <div className="pointer-events-none absolute grid" style={{ inset: `${(M / W) * 100}%`, gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))` }} aria-hidden>
        {cells.map((cell) => <span key={cell.idx} className="flex aspect-square items-center justify-center">
          {cell.owner ? <TileStone name={cell.holder} stone={cell.holder ? stones.get(cell.holder) ?? null : null} /> : null}
        </span>)}
      </div>}

      <div role="grid" aria-label={label} className="absolute grid" style={{ inset: `${(M / W) * 100}%`, gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))` }}>
        {cells.map((cell) => {
          const t = teamOf(cell.owner);
          return <button key={cell.idx} type="button" onClick={() => onPick(cell.idx)} aria-pressed={sel === cell.idx}
            data-open={open.has(cell.idx) && (!cell.tried || cell.retry) ? '' : undefined}
            aria-label={`${cellLabel(cell.idx)} ${t ? teamName(t.id, locale) : emptyLabel}`}
            className="aspect-square rounded-[2px] outline-none focus-visible:ring-2 focus-visible:ring-white/80" />;
        })}
      </div>
    </div>
    {complete && (
      <p className="mt-2 flex items-center justify-center gap-2 text-center text-[11.5px] font-bold text-white/60" data-testid="rw-complete">
        <span className="rounded-full bg-[#ffd36b] px-2 py-0.5 text-[10.5px] font-black text-[#2a1d00]">{completeTitle}</span>{completeLine}
      </p>
    )}
    </>
  );
}
