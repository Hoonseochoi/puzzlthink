// A still picture of a Paint it board for the guide, the entry screen and the home tile (no canvas, no script): the walls
// as a slab, bare cells dark with their star or sign, painted cells in one flowing colour, and the painter where a list of
// pushes leaves them.
import { isMulti, prepare, slide, startState, textToDirs, type Board } from '@/lib/paint/engine';
import { DUOS, PALETTES, SPACE, painterSvg, toDataUrl } from './look';

const spark = (x: number, y: number, r: number) => `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z`;
/** A colour's sign: a circle, b diamond. */
function Sign({ k, x, y, r, color, solid }: { k: number; x: number; y: number; r: number; color: string; solid?: boolean }) {
  const look = solid ? { fill: color } : { fill: 'none', stroke: color, strokeWidth: r * 0.45 };
  return k === 0 ? <circle cx={x} cy={y} r={r} {...look} /> : <path d={`M${x} ${y - r * 1.3}L${x + r * 1.3} ${y}L${x} ${y + r * 1.3}L${x - r * 1.3} ${y}z`} {...look} strokeLinejoin="round" />;
}

export function PaintPicture({ board, path = '', gid, tone = 0, className = '', label = 'board' }: { board: Board; path?: string; gid: string; tone?: number; className?: string; label?: string }) {
  const C = 40, P = 13, W = board.w * C + P * 2, H = board.h * C + P * 2 + 5, multi = isMulti(board), m = prepare(board);
  const pal = PALETTES[tone % PALETTES.length], duo = DUOS[tone % DUOS.length], sets = multi ? [duo.a, duo.b] : [pal.paint], [top, edge, side] = multi ? duo.wall : pal.wall;
  let s = startState(board);
  for (const d of textToDirs(path) ?? []) s = slide(m, s, d).state;
  const at = (i: number): [number, number] => [P + (i % board.w) * C, P + Math.floor(i / board.w) * C], [px, py] = at(s.p), done = s.paint === m.want;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label={label}>
      <defs>{sets.map((c, i) => <linearGradient key={i} id={`${gid}${i}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={W} y2={H}>{c.map((v, j) => <stop key={j} offset={j / 2} stopColor={v} />)}</linearGradient>)}</defs>
      <rect y="5" width={W} height={H - 5} rx="15" fill={side} /><rect width={W} height={H - 5} rx="15" fill={edge} /><rect y="1.5" width={W} height={H - 6.5} rx="15" fill={top} />
      {m.floor.map((i) => { const [x, y] = at(i); return <rect key={i} x={x - 1.5} y={y - 1.5} width={C + 3} height={C + 3} rx="5" fill={SPACE.bare} />; })}
      {m.floor.map((i) => { const [x, y] = at(i), k = 'ab'.indexOf(s.paint[i]); return k < 0 ? null : <rect key={i} x={x - 0.6} y={y - 0.6} width={C + 1.2} height={C + 1.2} fill={`url(#${gid}${k})`} />; })}
      {m.floor.map((i) => {
        const [x, y] = at(i), cx = x + C / 2, cy = y + C / 2, want = 'ab'.indexOf(m.want[i]), star = 'AB'.indexOf(board.cells[i]);
        if (star >= 0) return <g key={i}><path d={Array.from({ length: 10 }, (_, a) => { const q = a % 2 ? 9.5 : 15.5, an = -Math.PI / 2 + a * Math.PI / 5; return `${a ? 'L' : 'M'}${(cx + Math.cos(an) * q).toFixed(1)} ${(cy + Math.sin(an) * q).toFixed(1)}`; }).join('') + 'z'} fill={sets[star][0]} stroke="#fff" strokeWidth="2.4" strokeLinejoin="round" /><Sign k={star} x={cx} y={cy} r={4.6} color={SPACE.ink} solid /></g>;
        if (s.paint[i] === m.want[i]) return null;
        if (!multi) return <path key={i} d={spark(cx, cy, 6)} fill={SPACE.star} opacity=".7" />;
        return <g key={i}>{s.paint[i] !== '.' && <circle cx={cx} cy={cy} r="13" fill="#080a22" opacity=".86" />}<Sign k={want} x={cx} y={cy} r={6.5} color={sets[want][0]} /></g>;
      })}
      <ellipse cx={px + C / 2} cy={py + C * 0.9} rx="13" ry="4" fill="#06061c" opacity=".4" />
      <image href={toDataUrl(painterSvg({ eyes: done ? 'happy' : 'open', color: sets[s.brush][0], p: `${gid}p` }))} x={px + 0.5} y={py - 13.5} width={C - 1} height={(C - 1) * 1.28} />
    </svg>
  );
}
