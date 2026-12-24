// A still picture of a 산타의 빙판 배달 board for the guide and the entry screen (no canvas, no script): ice tiles, trees,
// houses (lit once delivered), cracked ice, Santa, and an optional path of pushes drawn as a bright trail.
import { prepare, slide, startState, textToDirs, type Board } from '@/lib/ice/engine';
import { THEME } from './theme';
import { toDataUrl } from './art';

export function IcePicture({ board, path = '', gid, className = '' }: { board: Board; path?: string; gid: string; className?: string }) {
  const C = 40, P = 8, W = board.w * C + P * 2, H = board.h * C + P * 2;
  const m = prepare(board);
  let s = startState(board);
  const lines: { x1: number; y1: number; x2: number; y2: number; age: number }[] = [];
  const ds = textToDirs(path) ?? [];
  ds.forEach((d, i) => {
    const r = slide(m, s, d);
    if (!r.ok) return;
    const a = r.path[0], b = r.path[r.path.length - 1];
    lines.push({ x1: (a % board.w) * C + C / 2 + P, y1: Math.floor(a / board.w) * C + C / 2 + P, x2: (b % board.w) * C + C / 2 + P, y2: Math.floor(b / board.w) * C + C / 2 + P, age: ds.length - 1 - i });
    s = r.state;
  });
  const img = (svg: string, x: number, y: number, w: number) => <image href={toDataUrl(svg)} x={x} y={y} width={w} height={w} />;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} role="img" aria-label="board">
      <defs>
        <linearGradient id={`${gid}i`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#f4fbff" /><stop offset="100%" stopColor="#cfe6f7" /></linearGradient>
      </defs>
      <rect x="0" y="0" width={W} height={H} rx="16" fill="#9cc7e8" />
      <rect x={P} y={P} width={board.w * C} height={board.h * C} rx="10" fill={`url(#${gid}i)`} />
      {Array.from({ length: board.w * board.h }, (_, i) => {
        const x = (i % board.w) * C + P, y = Math.floor(i / board.w) * C + P, c = board.cells[i];
        const broken = c === 'X' && (s.broken >> m.thinIx[i]) & 1;
        return (
          <g key={i}>
            <rect x={x + 1} y={y + 1} width={C - 2} height={C - 2} rx="5" fill="none" stroke="#b6d4ec" strokeOpacity=".7" />
            {c === 'X' && (broken
              ? <rect x={x + 3} y={y + 3} width={C - 6} height={C - 6} rx="8" fill="#0f2c4c" />
              : <g><rect x={x + 3} y={y + 3} width={C - 6} height={C - 6} rx="6" fill="#8fc1e3" fillOpacity=".75" /><path d={`M${x + 8} ${y + 12} L${x + 18} ${y + 20} L${x + 14} ${y + 30} M${x + 18} ${y + 20} L${x + 31} ${y + 16} M${x + 22} ${y + 24} L${x + 30} ${y + 32}`} stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" /></g>)}
          </g>
        );
      })}
      {lines.map((l, i) => (
        <g key={i} opacity={Math.max(0.3, Math.pow(0.7, l.age))}>
          <line {...l} stroke="#9fe3ff" strokeWidth="9" strokeLinecap="round" opacity=".45" />
          <line {...l} stroke="#ffffff" strokeWidth="3.4" strokeLinecap="round" />
        </g>
      ))}
      {Array.from({ length: board.w * board.h }, (_, i) => {
        const x = (i % board.w) * C + P, y = Math.floor(i / board.w) * C + P, c = board.cells[i];
        if (c === 'T') return <g key={`o${i}`}>{img(THEME.obstacle('snow', (i * 7) % 3, `${gid}t${i}`), x - 4, y - 8, C + 8)}</g>;
        if (c === 'H') { const lit = (s.done >> m.houseIx[i]) & 1; return <g key={`o${i}`}>{img(THEME.house('snow', !!lit, i % 3, `${gid}h${i}`), x - 3, y - 6, C + 6)}</g>; }
        return null;
      })}
      {img(THEME.courier('front', s.done === (1 << m.houses.length) - 1 ? 'up' : 'down', 'open', 'snow', `${gid}s`), (s.p % board.w) * C + P - 3, Math.floor(s.p / board.w) * C + P - 7, C + 6)}
    </svg>
  );
}
