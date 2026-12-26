// 지역대전's picture: the war map as a lit floor of tiles, the eight games as go stones standing on it, the 3-point cells
// as gold tiles with a beam of light, and for the 2027 New Year season the year's first sun and fireworks over it all.
// One drawing in two crops (`wide` for the war's own page and the share picture, `square` for the home card). No hooks and
// nothing random: it may be drawn on the server. Motion is CSS only and stops under reduced motion (RegionArtStyle).
import type { ReactNode } from 'react';
import type { CellGame } from '@/lib/regionWar';
import { GAME_COLOR, gameGlyph } from './GameMark';

const f = (n: number) => Math.round(n * 100) / 100;
const RED = '#ff1f6b', BLUE = '#2482ff', CYAN = '#00cdfd', ORANGE = '#ff7a1f', PINK = '#e228ff', GREEN = '#95ff0a', MINT = '#05e6c3';

/** The floor: rows of tiles from back to front. '.' empty, letters a region's colour, '*' a gold 3-point cell, 'T' the throne. */
const FLOOR = ['..r.b..', '.*rb.*c', 'orr.cc.', 'o.pTp.g', '.opp.gg', 'm*.o*g.', '.mm.o..'];
const PAINT: Record<string, string> = { r: RED, b: BLUE, c: CYAN, o: ORANGE, p: PINK, g: GREEN, m: MINT };
const N = 7, TW = 58, TH = 27; // a tile's width and height on the slanted floor
const top = (c: number, r: number): [number, number] => [f((c - r) * (TW / 2)), f((c + r) * (TH / 2))];

/** Where the stones stand (column, row on the floor) and how big, back to front. */
const STAND: { game: CellGame; c: number; r: number; s: number }[] = [
  { game: 'nonogram', c: 1.0, r: 0.9, s: 21 }, { game: 'slither', c: 3.9, r: 0.1, s: 22 }, { game: 'fog', c: 0.1, r: 3.9, s: 22 },
  { game: 'colorlink', c: 5.9, r: 1.6, s: 24 }, { game: 'lightup', c: 1.6, r: 5.9, s: 24 },
  { game: 'snug', c: 6.0, r: 4.0, s: 26 }, { game: 'hexslither', c: 4.0, r: 6.0, s: 26 }, { game: 'td', c: 5.6, r: 5.6, s: 25 },
];

const shade = (hex: string, k: number) => { const n = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return `rgb(${n.map((v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)).join(' ')})`; };

function Tile({ c, r, kind, id }: { c: number; r: number; kind: string; id: string }) {
  const [x, y] = top(c, r), hw = TW / 2 - 2, hh = TH / 2 - 1, deep = kind === '.' ? 5 : 8;
  const gold = kind === '*' || kind === 'T', col = gold ? '#ffc83a' : PAINT[kind] ?? '#241b46';
  const lift = kind === '.' ? 0 : gold ? 6 : 3;
  const cy = y + TH / 2 - lift;
  return <g>
    <path d={`M${f(x - hw)} ${f(cy)}L${x} ${f(cy + hh)}V${f(cy + hh + deep)}L${f(x - hw)} ${f(cy + deep)}Z`} fill={shade(col, -0.6)} />
    <path d={`M${f(x + hw)} ${f(cy)}L${x} ${f(cy + hh)}V${f(cy + hh + deep)}L${f(x + hw)} ${f(cy + deep)}Z`} fill={shade(col, -0.42)} />
    <path d={`M${x} ${f(cy - hh)}L${f(x + hw)} ${f(cy)}L${x} ${f(cy + hh)}L${f(x - hw)} ${f(cy)}Z`} fill={gold ? `url(#ra-gold-${id})` : col} stroke={kind === '.' ? '#7a66d8' : '#ffffff'} strokeOpacity={kind === '.' ? 0.35 : 0.4} strokeWidth={gold ? 1.6 : 1} />
    {kind === '*' && <>
      <path className="ra-beam" d={`M${f(x - hw * 0.8)} ${f(cy)}L${f(x - hw * 0.45)} ${f(cy - 74)}H${f(x + hw * 0.45)}L${f(x + hw * 0.8)} ${f(cy)}L${x} ${f(cy + hh * 0.8)}Z`} fill={`url(#ra-beam-${id})`} />
      <text x={x} y={f(cy + 5.4)} textAnchor="middle" fontSize="16" fontWeight="900" fontFamily="ui-rounded, 'Arial Black', system-ui, sans-serif" fill="#5a2a00">3</text>
    </>}
    {kind === 'T' && <path d={`M${x - 13} ${f(cy + 4)}L${x - 16} ${f(cy - 15)}L${x - 7} ${f(cy - 7)}L${x} ${f(cy - 21)}L${x + 7} ${f(cy - 7)}L${x + 16} ${f(cy - 15)}L${x + 13} ${f(cy + 4)}Q${x} ${f(cy + 9)} ${x - 13} ${f(cy + 4)}Z`} fill={`url(#ra-gold-${id})`} stroke="#6a3500" strokeWidth="1.6" strokeLinejoin="round" />}
  </g>;
}

/** One game as a go stone: its colour, its eyes and its mark on a dark belly. */
function GameStone({ game, x, y, s, id, i }: { game: CellGame; x: number; y: number; s: number; id: string; i: number }) {
  const col = GAME_COLOR[game];
  return <g transform={`translate(${f(x)} ${f(y - s * 0.86)})`}>
    <ellipse cx="0" cy={f(s * 0.92)} rx={f(s * 0.86)} ry={f(s * 0.24)} fill="#000" opacity=".45" />
    <g className="ra-bob" style={{ animationDelay: `${-i * 0.37}s` }}>
      <circle r={s} fill={`url(#ra-st-${game}-${id})`} stroke="#0d0618" strokeOpacity=".55" strokeWidth="1.2" />
      <circle cx="0" cy={f(s * 0.32)} r={f(s * 0.57)} fill="#130c2a" opacity=".88" />
      {gameGlyph(game, 0, s * 0.32, s * 0.38, col)}
      <ellipse cx={f(-s * 0.4)} cy={f(-s * 0.66)} rx={f(s * 0.3)} ry={f(s * 0.12)} fill="#fff" opacity=".6" transform={`rotate(-28 ${f(-s * 0.4)} ${f(-s * 0.66)})`} />
      {[-1, 1].map((d) => <rect key={d} x={f(d * s * 0.24 - s * 0.085)} y={f(-s * 0.62)} width={f(s * 0.17)} height={f(s * 0.32)} rx={f(s * 0.085)} fill="#17102c" />)}
    </g>
  </g>;
}

/** A firework: beads and trails in two rings. */
function Firework({ x, y, r, c, n = 14, d = 0 }: { x: number; y: number; r: number; c: [string, string]; n?: number; d?: number }) {
  const ray = (i: number, a: number, b: number) => { const q = (i / n) * Math.PI * 2 + 0.2; return `M${f(x + r * a * Math.cos(q))} ${f(y + r * a * Math.sin(q))}L${f(x + r * b * Math.cos(q))} ${f(y + r * b * Math.sin(q))}`; };
  const all = Array.from({ length: n }, (_, i) => i);
  return <g className="ra-burst" style={{ animationDelay: `${-d}s` }} strokeLinecap="round" fill="none">
    <circle cx={x} cy={y} r={f(r * 0.8)} fill={c[0]} opacity=".13" />
    <path d={all.map((i) => ray(i, 0.3, i % 2 ? 0.66 : 0.84)).join('')} stroke={c[0]} strokeWidth={f(r * 0.035 + 0.6)} opacity=".85" />
    <path d={all.map((i) => ray(i + 0.5, 0.16, 0.4)).join('')} stroke={c[1]} strokeWidth={f(r * 0.03 + 0.5)} />
    {all.map((i) => { const q = (i / n) * Math.PI * 2 + 0.2, k = i % 2 ? 0.76 : 0.97; return <circle key={i} cx={f(x + r * k * Math.cos(q))} cy={f(y + r * k * Math.sin(q))} r={f(r * 0.045 + 0.7)} fill={i % 2 ? c[1] : c[0]} />; })}
  </g>;
}

/** The numerals over the sun. */
const Year = ({ x, y, size, id }: { x: number; y: number; size: number; id: string }) => (
  <g fontFamily="ui-rounded, 'Arial Rounded MT Bold', 'Arial Black', system-ui, sans-serif" fontWeight="900" fontSize={size} textAnchor="middle" letterSpacing={f(-size * 0.04)}>
    <text x={x} y={y} fill="none" stroke="#6a0a18" strokeWidth={f(size * 0.16)} strokeLinejoin="round">2027</text>
    <text x={x} y={y} fill={`url(#ra-year-${id})`} stroke="#fff6cf" strokeWidth={f(size * 0.016)}>2027</text>
  </g>
);

const STARS = [[38, 30], [92, 78], [150, 22], [212, 58], [268, 18], [330, 44], [402, 16], [470, 60], [536, 26], [598, 70], [662, 30], [704, 88], [24, 118], [120, 130], [612, 128], [688, 146]] as const;

/**
 * `shape`: 'wide' 720×330 (the floor in the middle, the title drawn by the page over its upper left), or 'square' 340×340.
 * `newYear`: the 2027 season's sky; without it the war's own violet night.
 */
export default function RegionArt({ id, shape, newYear, year = newYear, className, label }: { id: string; shape: 'wide' | 'square'; newYear: boolean; year?: boolean; className?: string; label?: string }) {
  const wide = shape === 'wide', W = wide ? 720 : 340, H = wide ? 330 : 340;
  const fx = wide ? 505 : 170, fy = wide ? 118 : 134, k = wide ? 1 : 0.8; // the floor's back corner and scale
  const sx = fx, sy = wide ? 150 : 168; // the sun
  const sky: ReactNode = newYear ? <>
    <g className="ra-rays" style={{ transformOrigin: `${sx}px ${sy}px` }}>
      {Array.from({ length: 24 }, (_, i) => { const a = (i * 15 * Math.PI) / 180, w = 0.052, L = 620; return <path key={i} d={`M${sx} ${sy}L${f(sx + L * Math.cos(a - w))} ${f(sy + L * Math.sin(a - w))}L${f(sx + L * Math.cos(a + w))} ${f(sy + L * Math.sin(a + w))}Z`} fill="#ffc04a" opacity={i % 2 ? 0.07 : 0.13} />; })}
    </g>
    <circle cx={sx} cy={sy} r={wide ? 170 : 150} fill={`url(#ra-halo-${id})`} />
    <circle cx={sx} cy={sy} r={wide ? 82 : 76} fill={`url(#ra-sun-${id})`} />
  </> : <circle cx={sx} cy={sy + 20} r={wide ? 200 : 160} fill={`url(#ra-halo-${id})`} />;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} preserveAspectRatio={wide ? 'xMaxYMin slice' : 'xMidYMid meet'}>
      <defs>
        {newYear
          ? <linearGradient id={`ra-sky-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0d0626" /><stop offset=".42" stopColor="#3a0a34" /><stop offset=".78" stopColor="#8f1424" /><stop offset="1" stopColor="#3b0713" /></linearGradient>
          : <linearGradient id={`ra-sky-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0c0a22" /><stop offset="1" stopColor="#2c1a6b" /></linearGradient>}
        <radialGradient id={`ra-halo-${id}`}><stop offset="0" stopColor={newYear ? '#ffb33c' : '#8f7cff'} stopOpacity={newYear ? 0.85 : 0.5} /><stop offset="1" stopColor={newYear ? '#ff5a2a' : '#8f7cff'} stopOpacity="0" /></radialGradient>
        <radialGradient id={`ra-sun-${id}`} cx="50%" cy="38%" r="65%"><stop offset="0" stopColor="#fffde6" /><stop offset=".5" stopColor="#ffd84a" /><stop offset="1" stopColor="#ff8a1c" /></radialGradient>
        <linearGradient id={`ra-gold-${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fffbd6" /><stop offset=".5" stopColor="#ffce3d" /><stop offset="1" stopColor="#f0920e" /></linearGradient>
        <linearGradient id={`ra-year-${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffdf0" /><stop offset=".48" stopColor="#ffdf63" /><stop offset=".52" stopColor="#ffb91f" /><stop offset="1" stopColor="#f08a0c" /></linearGradient>
        <linearGradient id={`ra-beam-${id}`} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ffe27a" stopOpacity=".85" /><stop offset="1" stopColor="#ffd34a" stopOpacity="0" /></linearGradient>
        {STAND.map(({ game }) => <radialGradient key={game} id={`ra-st-${game}-${id}`} cx="35%" cy="25%" r="85%"><stop offset="0" stopColor={shade(GAME_COLOR[game], 0.65)} /><stop offset=".45" stopColor={GAME_COLOR[game]} /><stop offset="1" stopColor={shade(GAME_COLOR[game], -0.55)} /></radialGradient>)}
      </defs>
      {wide && <rect width={W} height={H} fill={`url(#ra-sky-${id})`} />}
      {wide && STARS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 1 : 1.6} fill="#fff" opacity={i % 3 ? 0.45 : 0.85} />)}
      {sky}
      {newYear && (wide ? <>
        <Firework x={322} y={72} r={50} c={['#ffd34a', '#fff6cf']} n={16} d={0.4} /><Firework x={662} y={62} r={46} c={['#5fe3ff', '#ffffff']} d={1.5} />
        <Firework x={404} y={36} r={25} c={['#ff8fd2', '#ffe58a']} n={12} d={2.4} /><Firework x={604} y={24} r={20} c={['#95ff7a', '#fff6cf']} n={10} d={3.1} />
      </> : <>
        <Firework x={56} y={66} r={44} c={['#ffd34a', '#fff6cf']} d={0.4} /><Firework x={286} y={58} r={40} c={['#5fe3ff', '#ffffff']} d={1.5} /><Firework x={122} y={26} r={20} c={['#ff8fd2', '#ffe58a']} n={10} d={2.4} />
      </>)}
      {year && <Year x={fx} y={wide ? 92 : 104} size={wide ? 74 : 72} id={id} />}
      <g transform={`translate(${fx} ${fy}) scale(${k})`}>
        <path d={`M0 -8L${(N * TW) / 2 + 10} ${(N * TH) / 2}L0 ${N * TH + 26}L${-(N * TW) / 2 - 10} ${(N * TH) / 2}Z`} fill="#0a0618" opacity=".72" />
        {FLOOR.flatMap((row, r) => [...row].map((kind, c) => ({ r, c, kind }))).sort((a, b) => a.r + a.c - b.r - b.c).map(({ r, c, kind }) => <Tile key={`${r}${c}`} c={c} r={r} kind={kind} id={id} />)}
        {STAND.map(({ game, c, r, s }, i) => { const [x, y] = top(c, r); return <GameStone key={game} game={game} x={x} y={y + TH / 2} s={s} id={id} i={i} />; })}
      </g>
    </svg>
  );
}

/** The drawing's motion: fireworks opening, rays turning, beams and stones breathing. One per page is enough. */
export function RegionArtStyle() {
  return <style href="region-art" precedence="low">{`.ra-burst{transform-box:fill-box;transform-origin:center;animation:ra-burst 4.4s ease-out infinite}@keyframes ra-burst{0%{transform:scale(.12);opacity:0}10%{opacity:1}42%{transform:scale(1);opacity:1}78%,100%{transform:scale(1.08);opacity:0}}
.ra-rays{animation:ra-rays 90s linear infinite}@keyframes ra-rays{to{transform:rotate(360deg)}}
.ra-beam{animation:ra-beam 2.6s ease-in-out infinite}@keyframes ra-beam{50%{opacity:.45}}
.ra-bob{animation:ra-bob 2.9s ease-in-out infinite}@keyframes ra-bob{50%{transform:translateY(-3.5px)}}
@media (prefers-reduced-motion:reduce){.ra-burst,.ra-rays,.ra-beam,.ra-bob{animation:none}}`}</style>;
}
