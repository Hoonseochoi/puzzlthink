"use client";

import { memo, useId, useMemo } from 'react';
import { Stone, useStoneChoiceMap } from '@/components/StoneAvatar';
import { type Cell, type CellGame, type Line, type TeamId, SIZE, THRONE, cellLabel, lineCells, rowCol, sizeText, teamName, teamOf } from '@/lib/regionWar';
import { GAME_COLOR, gameGlyph } from './GameMark';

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
 * 퍼즐띵크 지역대전 (`pt`): each cell shows its game's mark (GameMark) and one pip per point; a taken tile keeps a small
 * mark in its corner. A hard cell (3 points) glows gold with a 「3」 on its lower edge (in the corner once a stone is on it). Every region's lines of 5+ (the line bonus) are drawn through their cells.
 */
export default function RegionBoard({ cells, myTeam, open, sel, onPick, locale, label, emptyLabel, completeTitle, completeLine, icons, pt = false, lines = [], gameNames, targets = [] }: {
  cells: Cell[]; myTeam: TeamId | null; open: Set<number>; sel: number | null; onPick: (idx: number) => void; locale: string; label: string; emptyLabel: string;
  completeTitle: string; completeLine: string; icons: boolean; pt?: boolean; lines?: { team: TeamId; line: Line }[]; gameNames?: Record<CellGame, string>; /** 지금 뺏기 쉬운 땅, easiest first */ targets?: number[];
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
          <radialGradient id={`rb-hard-${id}`} cx="50%" cy="35%" r="75%"><stop offset="0" stopColor="#6b4408" /><stop offset="1" stopColor="#2a1804" /></radialGradient>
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

        {/* the 3-point cells: a gold glow under an empty one, a gold frame on a taken one */}
        {pt && cells.some((c) => c.hard) && <g data-testid="rw-hard-cells">
          {cells.filter((c) => c.hard).map((cell) => { const [r, c] = rowCol(cell.idx), x = at(c), y = at(r); return <g key={cell.idx}>
            {!cell.owner && <rect x={x + 0.6} y={y + 0.6} width={U - 1.2} height={U - 1.2} rx="1.6" fill="#ffb52e" fillOpacity=".5" filter={`url(#rb-soft-${id})`} className="rw-hard" />}
            <rect x={x + 0.75} y={y + 0.75} width={U - 1.5} height={U - 1.5} rx="1.5" fill={cell.owner ? 'none' : `url(#rb-hard-${id})`} stroke="#ffcf4a" strokeWidth=".75" />
          </g>; })}
        </g>}

        {/* the throne: a gold frame and its crown */}
        <rect x={at(tc) + 0.4} y={at(tr) + 0.4} width={U - 0.8} height={U - 0.8} rx="1.6" fill="#ffd36b" fillOpacity={throneTeam ? 0 : 0.07} stroke="#ffd36b" strokeOpacity={throneTeam ? 0.95 : 0.55} strokeWidth={throneTeam ? 0.7 : 0.45} strokeDasharray={throneTeam ? undefined : '1.2 .8'} />
        {/* with a stone on the throne, its crown sits on the tile's top edge */}
        {icons && throneTeam
          ? <path d={crown(at(tc) + U / 2, at(tr) + 1.7, 0.42)} fill="#ffd36b" stroke="#3a2600" strokeWidth=".35" strokeLinejoin="round" />
          : <path d={crown(at(tc) + U / 2, at(tr) + U / 2, 0.95)} fill={throneTeam ? '#ffd36b' : 'none'} stroke={throneTeam ? '#3a2600' : '#ffd36b'} strokeWidth=".55" strokeLinejoin="round" />}

        {/* 퍼즐띵크 지역대전: each cell's game (big on an empty cell, small in a taken tile's corner) and its points */}
        {pt && cells.map((cell) => {
          if (cell.idx === THRONE && !cell.owner) return null;
          const [r, c] = rowCol(cell.idx);
          const x = at(c), y = at(r), taken = !!cell.owner;
          const col = taken ? '#0b0b12' : GAME_COLOR[cell.game];
          return <g key={`g-${cell.idx}`} opacity={taken ? 0.62 : 0.9}>
            {taken ? gameGlyph(cell.game, x + 2.15, y + 2.15, 0.95, col) : gameGlyph(cell.game, x + U / 2, y + U / 2 - 0.55, 2.1, col)}
            {cell.score > 1 && !cell.hard && Array.from({ length: Math.min(cell.score, 5) }, (_, k) => (
              <circle key={k} cx={x + U / 2 + (k - (Math.min(cell.score, 5) - 1) / 2) * 1.15} cy={y + U - 1.45} r=".38" fill={taken ? '#0b0b12' : '#ffe9a8'} fillOpacity={taken ? 0.7 : 0.95} />
            ))}
          </g>;
        })}

        {pt && cells.filter((c) => c.hard).map((cell) => { const [r, c] = rowCol(cell.idx), x = at(c) + (cell.owner ? 1.95 : U / 2), y = at(r) + U - (cell.owner ? 1.75 : 1.35); return <g key={`h-${cell.idx}`}>
          <rect x={x - 2} y={y - 1.35} width="4" height="2.7" rx="1.35" fill="#ffd257" stroke="#3a2200" strokeWidth=".35" />
          <text x={x} y={y + 0.93} textAnchor="middle" fontSize="2.7" fontWeight="900" fill="#3a2200">{cell.score}</text>
        </g>; })}

        {/* the dots, at every corner of the board, in the gaps between the tiles */}
        <g fill="#ffffff" fillOpacity=".34">
          {Array.from({ length: (SIZE + 1) * (SIZE + 1) }, (_, i) => <circle key={i} cx={at(i % (SIZE + 1))} cy={at(Math.floor(i / (SIZE + 1)))} r=".5" />)}
        </g>

        {/* my region's land, ringed along the dots like a 슬리더링크 loop */}
        {myLine && <g strokeLinecap="round" fill="none">
          <path d={myLine} stroke={myColor} strokeWidth="1.3" filter={`url(#rb-glow-${id})`} />
          <path d={myLine} stroke="#ffffff" strokeOpacity=".9" strokeWidth=".45" />
        </g>}

        {/* the line bonus: every region's straight lines of 5+, through the centres of their cells */}
        {lines.length > 0 && <g strokeLinecap="round" strokeLinejoin="round" fill="none" data-testid="rw-lines">
          {lines.map(({ team, line }, i) => {
            const pts = lineCells(line).map((idx) => { const [r, c] = rowCol(idx); return `${at(c) + U / 2} ${at(r) + U / 2}`; });
            const col = teamOf(team)?.color ?? '#ffffff';
            return <g key={i}>
              <path d={`M${pts.join('L')}`} stroke={col} strokeWidth="2.2" strokeOpacity=".55" filter={`url(#rb-glow-${id})`} />
              <path d={`M${pts.join('L')}`} stroke="#ffffff" strokeWidth=".7" strokeDasharray="1.6 1.1" className="rw-line" />
            </g>;
          })}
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

        {/* the easiest cells to take now, numbered like the cards over the map */}
        {targets.map((idx, i) => {
          const [r, c] = rowCol(idx);
          const x = at(c), y = at(r);
          return <g key={`t-${idx}`} data-testid="rw-target-mark">
            <rect x={x + 0.2} y={y + 0.2} width={U - 0.4} height={U - 0.4} rx="1.7" fill="none" stroke="#fff36b" strokeWidth="1" filter={`url(#rb-glow-${id})`} className="rw-target" />
            <circle cx={x + U - 1.2} cy={y + 1.2} r="2.1" fill="#fff36b" stroke="#0b0b12" strokeWidth=".4" />
            <text x={x + U - 1.2} y={y + 2.35} textAnchor="middle" fontSize="3.3" fontWeight="900" fill="#0b0b12">{i + 1}</text>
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
            aria-label={`${cellLabel(cell.idx)} ${pt && gameNames ? `${gameNames[cell.game]} ${sizeText(cell)} ${cell.hard ? `★${cell.score} ` : ''}` : ''}${t ? teamName(t.id, locale) : emptyLabel}`}
            className="aspect-square rounded-[2px] outline-none focus-visible:ring-2 focus-visible:ring-white/80" />;
        })}
      </div>
    </div>
    <style>{`.rw-line{animation:rw-line 1.6s linear infinite}@keyframes rw-line{to{stroke-dashoffset:-5.4}}.rw-hard{animation:rw-hard 2.8s ease-in-out infinite}@keyframes rw-hard{50%{fill-opacity:.18}}.rw-target{animation:rw-target 1.8s ease-in-out infinite}@keyframes rw-target{50%{opacity:.35}}@media (prefers-reduced-motion:reduce){.rw-line,.rw-target,.rw-hard{animation:none}}`}</style>
    {complete && (
      <p className="mt-2 flex items-center justify-center gap-2 text-center text-[11.5px] font-bold text-white/60" data-testid="rw-complete">
        <span className="rounded-full bg-[#ffd36b] px-2 py-0.5 text-[10.5px] font-black text-[#2a1d00]">{completeTitle}</span>{completeLine}
      </p>
    )}
    </>
  );
}
