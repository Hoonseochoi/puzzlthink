// The marks and colours of 지역대전's games, on the map, in the lists and on the pictures (no hooks: safe on the server).
import type { CellGame } from '@/lib/regionWar';

/** Each game's colour. Six main games and the two rare ones; the marks tell them apart without colour too. */
export const GAME_COLOR: Record<CellGame, string> = {
  slither: '#a99bff', fog: '#ffb547', lightup: '#fff07a', nonogram: '#7de38b', snug: '#6fd6ff', colorlink: '#ff8fd2', td: '#ff6b86', hexslither: '#4ff0d0',
};

/** A game's small mark, centred on (x, y), `s` = half its size, in the drawing's units. */
export function gameGlyph(game: CellGame, x: number, y: number, s: number, color: string, key?: string) {
  switch (game) {
    case 'fog': // three drifts of mist
      return <g key={key} stroke={color} strokeWidth={s * 0.26} strokeLinecap="round" fill="none">
        <path d={`M${x - s} ${y - s * 0.45}q${s * 0.5} ${-s * 0.4} ${s} 0t${s} 0`} />
        <path d={`M${x - s * 0.7} ${y + s * 0.1}q${s * 0.45} ${-s * 0.36} ${s * 0.9} 0t${s * 0.9} 0`} opacity=".8" />
        <path d={`M${x - s} ${y + s * 0.65}q${s * 0.5} ${-s * 0.4} ${s} 0t${s} 0`} opacity=".6" />
      </g>;
    case 'td': // a door with its knob
      return <g key={key}>
        <path d={`M${x - s * 0.62} ${y + s}V${y - s * 0.35}a${s * 0.62} ${s * 0.62} 0 0 1 ${s * 1.24} 0V${y + s}Z`} fill={color} fillOpacity=".22" stroke={color} strokeWidth={s * 0.2} strokeLinejoin="round" />
        <circle cx={x + s * 0.3} cy={y + s * 0.3} r={s * 0.13} fill={color} />
      </g>;
    case 'lightup': // a light bulb
      return <g key={key} stroke={color} strokeWidth={s * 0.2} strokeLinecap="round" strokeLinejoin="round">
        <path d={`M${x - s * 0.3} ${y + s * 0.42}c0 ${-s * 0.32} ${-s * 0.4} ${-s * 0.4} ${-s * 0.4} ${-s * 0.82}a${s * 0.7} ${s * 0.62} 0 0 1 ${s * 1.4} 0c0 ${s * 0.42} ${-s * 0.4} ${s * 0.5} ${-s * 0.4} ${s * 0.82}Z`} fill={color} fillOpacity=".35" />
        <path d={`M${x - s * 0.26} ${y + s * 0.72}H${x + s * 0.26}M${x - s * 0.12} ${y + s * 0.98}H${x + s * 0.12}`} fill="none" />
      </g>;
    case 'nonogram': { // a small picture of filled squares
      const u = s * 0.62;
      return <g key={key} fill={color}>
        {[[0, 0], [2, 0], [0, 1], [1, 1], [2, 1], [1, 2]].map(([c, r]) => <rect key={`${c}${r}`} x={x - u * 1.5 + c * u + u * 0.06} y={y - u * 1.5 + r * u + u * 0.06} width={u * 0.88} height={u * 0.88} rx={u * 0.16} />)}
        <rect x={x - u * 1.5} y={y - u * 1.5} width={u * 3} height={u * 3} rx={u * 0.3} fill="none" stroke={color} strokeWidth={s * 0.1} strokeOpacity=".7" />
      </g>;
    }
    case 'snug': // two pieces that fit into each other
      return <g key={key} strokeLinejoin="round">
        <path d={`M${x - s * 0.92} ${y - s * 0.92}H${x + s * 0.3}V${y - s * 0.3}H${x - s * 0.3}V${y + s * 0.92}H${x - s * 0.92}Z`} fill={color} />
        <path d={`M${x + s * 0.92} ${y + s * 0.92}H${x - s * 0.08}V${y - s * 0.06}H${x + s * 0.52}V${y - s * 0.92}H${x + s * 0.92}Z`} fill={color} fillOpacity=".3" stroke={color} strokeWidth={s * 0.14} />
      </g>;
    case 'colorlink': // two stones joined by a bent line
      return <g key={key}>
        <path d={`M${x - s * 0.62} ${y - s * 0.62}V${y + s * 0.1}H${x + s * 0.62}V${y + s * 0.62}`} fill="none" stroke={color} strokeWidth={s * 0.24} strokeLinejoin="round" />
        <circle cx={x - s * 0.62} cy={y - s * 0.62} r={s * 0.4} fill={color} /><circle cx={x + s * 0.62} cy={y + s * 0.62} r={s * 0.4} fill={color} />
      </g>;
    case 'hexslither': { // a hexagon with a dot at each corner
      const p = [0, 1, 2, 3, 4, 5].map((i) => { const a = -Math.PI / 2 + (i * Math.PI) / 3; return [Math.round((x + s * 0.88 * Math.cos(a)) * 100) / 100, Math.round((y + s * 0.88 * Math.sin(a)) * 100) / 100]; });
      return <g key={key}>
        <path d={`M${p.map((q) => q.join(' ')).join('L')}Z`} fill={color} fillOpacity=".16" stroke={color} strokeWidth={s * 0.2} strokeLinejoin="round" />
        {p.map(([px, py], i) => <circle key={i} cx={px} cy={py} r={s * 0.19} fill={color} />)}
      </g>;
    }
    default: // slitherlink: a loop through four dots
      return <g key={key}>
        <rect x={x - s * 0.72} y={y - s * 0.72} width={s * 1.44} height={s * 1.44} rx={s * 0.12} fill="none" stroke={color} strokeWidth={s * 0.22} />
        {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([dx, dy], i) => <circle key={i} cx={x + dx * s * 0.72} cy={y + dy * s * 0.72} r={s * 0.2} fill={color} />)}
      </g>;
  }
}

/** A game's mark as a small inline icon (the same marks as on the map). */
export function GameMark({ game, size = 16 }: { game: CellGame; size?: number }) {
  return <svg viewBox="0 0 10 10" width={size} height={size} aria-hidden className="inline-block shrink-0">{gameGlyph(game, 5, 5, 3.9, GAME_COLOR[game])}</svg>;
}
