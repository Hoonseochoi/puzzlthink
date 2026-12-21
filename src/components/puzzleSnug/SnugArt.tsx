// 퍼즐 스너그 art: the balls (glossy go-stones, each piece its own little world: the sun, the moon, Saturn's ring, a
// comet, lava…), the board (a pane of deep space with a socket in every cell), static board pictures (title screen,
// home tile, tutorial cards, guide figures) and the night sky behind the game.
import type { ReactNode } from 'react';
import { cellsOf, isLetter, type Cell, type Letter } from '@/lib/snug';

export const K = '#120f1c';
export const SNUG_ACCENT = '#b49bff';

type Trait = 'corona' | 'craters' | 'dust' | 'frost' | 'stripe' | 'bands' | 'swirl' | 'sparkle' | 'ring' | 'streak' | 'aurora' | 'cracks' | 'glint' | 'dots';
export type Look = { hi: string; mid: string; lo: string; trait: Trait; accent: string; ko: string; en: string };

/** Each piece's world. Colours and traits are spread so no two pieces read alike, even without colour. */
export const LOOK: Record<Letter, Look> = {
  a: { hi: '#fff6c8', mid: '#ffc23d', lo: '#b04f00', trait: 'corona', accent: '#ffe27a', ko: '태양', en: 'Sun' },
  b: { hi: '#ffffff', mid: '#c4c7de', lo: '#4f5476', trait: 'craters', accent: '#8a8eab', ko: '달', en: 'Moon' },
  c: { hi: '#ffc6a8', mid: '#e0532e', lo: '#561206', trait: 'dust', accent: '#ff9a6b', ko: '화성', en: 'Mars' },
  d: { hi: '#f4fdff', mid: '#8fdcf5', lo: '#1c6597', trait: 'frost', accent: '#ffffff', ko: '얼음별', en: 'Ice world' },
  e: { hi: '#c2dbff', mid: '#3d6dff', lo: '#0a1866', trait: 'stripe', accent: '#9dbcff', ko: '해왕성', en: 'Neptune' },
  f: { hi: '#fff1d8', mid: '#e5a464', lo: '#6e320e', trait: 'bands', accent: '#a85c2a', ko: '목성', en: 'Jupiter' },
  g: { hi: '#d8ffeb', mid: '#2fd08f', lo: '#074a36', trait: 'swirl', accent: '#a8ffd8', ko: '에메랄드 성운', en: 'Emerald nebula' },
  h: { hi: '#ffe2ef', mid: '#ff7fb4', lo: '#801548', trait: 'sparkle', accent: '#ffffff', ko: '장미 성운', en: 'Rose nebula' },
  i: { hi: '#f1deff', mid: '#a46bff', lo: '#341072', trait: 'dots', accent: '#f1e4ff', ko: '자수정 별', en: 'Amethyst star' },
  j: { hi: '#fff3cf', mid: '#f0c060', lo: '#6e460c', trait: 'ring', accent: '#fff4cc', ko: '토성', en: 'Saturn' },
  k: { hi: '#e8fcff', mid: '#45d6f5', lo: '#0a4766', trait: 'streak', accent: '#ffffff', ko: '혜성', en: 'Comet' },
  l: { hi: '#f1ffd6', mid: '#9be84a', lo: '#265409', trait: 'aurora', accent: '#ecffb0', ko: '오로라', en: 'Aurora' },
  m: { hi: '#ffd8f7', mid: '#e548c8', lo: '#53094a', trait: 'swirl', accent: '#ffc6f2', ko: '마젠타 은하', en: 'Magenta galaxy' },
  n: { hi: '#d6fff8', mid: '#2ec4b6', lo: '#05443f', trait: 'bands', accent: '#9ffff0', ko: '바다 행성', en: 'Ocean world' },
  o: { hi: '#ebe3ff', mid: '#7f6bff', lo: '#211568', trait: 'sparkle', accent: '#ffffff', ko: '보랏빛 별', en: 'Violet star' },
  p: { hi: '#ffebdf', mid: '#ff9f72', lo: '#7e2e10', trait: 'bands', accent: '#ffd2bb', ko: '복숭아 가스별', en: 'Peach giant' },
  q: { hi: '#eafff5', mid: '#74e8b8', lo: '#115842', trait: 'craters', accent: '#3fae84', ko: '민트 위성', en: 'Mint moon' },
  r: { hi: '#ffd4c4', mid: '#ff3d2e', lo: '#420704', trait: 'cracks', accent: '#ffd34a', ko: '용암별', en: 'Lava world' },
  s: { hi: '#ffffff', mid: '#e6eeff', lo: '#7d88c0', trait: 'glint', accent: '#ffffff', ko: '북극성', en: 'Pole star' },
  t: { hi: '#dcdfff', mid: '#4a55d8', lo: '#0e1252', trait: 'dots', accent: '#ffffff', ko: '남색 성운', en: 'Indigo nebula' },
  u: { hi: '#fff2c8', mid: '#ffb020', lo: '#6e3600', trait: 'ring', accent: '#ffe6a0', ko: '호박별', en: 'Amber world' },
};

/** The gradients the balls use, ids `${gid}-a` … Put one inside every standalone <svg> that draws balls. */
export function SnugDefs({ gid, letters }: { gid: string; letters?: readonly Letter[] }) {
  const ls = letters ?? (Object.keys(LOOK) as Letter[]);
  return (
    <defs>
      {ls.map((p) => (
        <radialGradient key={p} id={`${gid}-${p}`} cx="34%" cy="30%" r="80%">
          <stop offset="0%" stopColor={LOOK[p].hi} /><stop offset="48%" stopColor={LOOK[p].mid} /><stop offset="100%" stopColor={LOOK[p].lo} />
        </radialGradient>
      ))}
      <radialGradient id={`${gid}-socket`} cx="50%" cy="42%" r="60%">
        <stop offset="0%" stopColor="#02030c" /><stop offset="70%" stopColor="#0a0e2c" /><stop offset="100%" stopColor="#27306a" />
      </radialGradient>
      <linearGradient id={`${gid}-pane`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#1b1f5a" /><stop offset="55%" stopColor="#120f3e" /><stop offset="100%" stopColor="#0b1640" />
      </linearGradient>
    </defs>
  );
}

/** The trait drawn on a ball of radius r centred at (x, y), inside the ball. */
function TraitMark({ t, x, y, r, a }: { t: Trait; x: number; y: number; r: number; a: string }) {
  const sw = r * 0.09;
  switch (t) {
    case 'corona': return <g><circle cx={x} cy={y} r={r * 1.16} fill="none" stroke={a} strokeWidth={r * 0.1} opacity=".55" /><circle cx={x + r * 0.1} cy={y + r * 0.12} r={r * 0.42} fill="#fff8d0" opacity=".45" /></g>;
    case 'craters': return <g fill={a} opacity=".75"><circle cx={x + r * 0.28} cy={y + r * 0.22} r={r * 0.2} /><circle cx={x - r * 0.3} cy={y + r * 0.38} r={r * 0.12} /><circle cx={x + r * 0.05} cy={y - r * 0.38} r={r * 0.1} /></g>;
    case 'dust': return <path d={`M${x - r * 0.85} ${y + r * 0.15} Q${x} ${y + r * 0.45} ${x + r * 0.85} ${y + r * 0.05}`} fill="none" stroke={a} strokeWidth={r * 0.22} strokeLinecap="round" opacity=".55" />;
    case 'frost': return <g stroke={a} strokeWidth={sw} strokeLinecap="round" opacity=".85"><path d={`M${x + r * 0.3} ${y - r * 0.05} v${r * 0.5} M${x + r * 0.05} ${y + r * 0.2} h${r * 0.5} M${x + r * 0.12} ${y + 0.02 * r} l${r * 0.36} ${r * 0.36} M${x + r * 0.48} ${y + 0.02 * r} l${-r * 0.36} ${r * 0.36}`} /></g>;
    case 'stripe': return <path d={`M${x - r * 0.9} ${y + r * 0.1} Q${x} ${y - r * 0.1} ${x + r * 0.9} ${y + r * 0.1}`} fill="none" stroke={a} strokeWidth={r * 0.16} opacity=".7" />;
    case 'bands': return <g fill="none" stroke={a} strokeWidth={r * 0.14} opacity=".7"><path d={`M${x - r * 0.92} ${y - r * 0.12} Q${x} ${y + r * 0.05} ${x + r * 0.92} ${y - r * 0.12}`} /><path d={`M${x - r * 0.82} ${y + r * 0.38} Q${x} ${y + r * 0.55} ${x + r * 0.82} ${y + r * 0.38}`} /></g>;
    case 'swirl': return <path d={`M${x} ${y} m${r * 0.08} 0 a${r * 0.1} ${r * 0.1} 0 1 1 ${-r * 0.2} 0 a${r * 0.3} ${r * 0.28} 0 1 1 ${r * 0.52} ${r * 0.05} a${r * 0.55} ${r * 0.5} 0 1 1 ${-r * 0.95} ${-r * 0.1}`} fill="none" stroke={a} strokeWidth={sw * 1.1} strokeLinecap="round" opacity=".75" />;
    case 'sparkle': return <path d={`M${x + r * 0.22} ${y - r * 0.1} l${r * 0.1} ${r * 0.24} ${r * 0.24} ${r * 0.1} ${-r * 0.24} ${r * 0.1} ${-r * 0.1} ${r * 0.24} ${-r * 0.1} ${-r * 0.24} ${-r * 0.24} ${-r * 0.1} ${r * 0.24} ${-r * 0.1}z`} fill={a} opacity=".9" />;
    case 'ring': return <ellipse cx={x} cy={y + r * 0.08} rx={r * 1.04} ry={r * 0.3} fill="none" stroke={a} strokeWidth={r * 0.13} transform={`rotate(-16 ${x} ${y})`} opacity=".85" />;
    case 'streak': return <path d={`M${x - r * 0.65} ${y + r * 0.55} L${x + r * 0.45} ${y - r * 0.35}`} stroke={a} strokeWidth={r * 0.16} strokeLinecap="round" opacity=".65" />;
    case 'aurora': return <path d={`M${x - r * 0.85} ${y + r * 0.2} q${r * 0.28} ${-r * 0.3} ${r * 0.56} 0 t${r * 0.56} 0 t${r * 0.56} 0`} fill="none" stroke={a} strokeWidth={r * 0.15} strokeLinecap="round" opacity=".7" />;
    case 'cracks': return <path d={`M${x - r * 0.5} ${y + r * 0.1} l${r * 0.3} ${r * 0.12} ${r * 0.2} ${-r * 0.28} ${r * 0.34} ${r * 0.2} M${x - r * 0.1} ${y + r * 0.5} l${r * 0.1} ${-r * 0.26}`} fill="none" stroke={a} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" opacity=".9" />;
    case 'glint': return <g><path d={`M${x} ${y - r * 0.62} V${y + r * 0.62} M${x - r * 0.62} ${y} H${x + r * 0.62}`} stroke="#ffffff" strokeWidth={sw} strokeLinecap="round" opacity=".9" /><circle cx={x} cy={y} r={r * 0.18} fill="#ffffff" /><circle cx={x} cy={y} r={r * 0.36} fill="#cfe0ff" opacity=".45" /></g>;
    case 'dots': return <g fill={a}><circle cx={x + r * 0.3} cy={y + r * 0.1} r={r * 0.07} /><circle cx={x - r * 0.25} cy={y + r * 0.35} r={r * 0.06} /><circle cx={x + r * 0.05} cy={y + r * 0.5} r={r * 0.05} /><circle cx={x - r * 0.4} cy={y - r * 0.05} r={r * 0.045} /></g>;
  }
}

/** One ball of piece p, radius r, centred at (x, y). */
export function Ball({ p, x, y, r, gid, fixed = false }: { p: Letter; x: number; y: number; r: number; gid: string; fixed?: boolean }) {
  const L = LOOK[p];
  return (
    <g>
      <circle cx={x} cy={y + r * 0.14} r={r} fill="rgba(0,0,0,.38)" />
      <circle cx={x} cy={y} r={r} fill={`url(#${gid}-${p})`} stroke={K} strokeWidth={r * 0.08} />
      <TraitMark t={L.trait} x={x} y={y} r={r} a={L.accent} />
      <ellipse cx={x - r * 0.36} cy={y - r * 0.42} rx={r * 0.34} ry={r * 0.16} fill="#ffffff" opacity=".6" transform={`rotate(-28 ${x - r * 0.36} ${y - r * 0.42})`} />
      {fixed && <circle cx={x} cy={y} r={r * 0.7} fill="none" stroke="#ffffff" strokeWidth={r * 0.06} strokeDasharray={`${r * 0.16} ${r * 0.16}`} opacity=".45" />}
    </g>
  );
}

/** A piece's balls and the necks that fuse them, cells in units of `cell` from (0, 0). */
export function PieceGlyph({ p, cells, cell, gid, fixed = false, ox = 0, oy = 0 }: { p: Letter; cells: readonly Cell[]; cell: number; gid: string; fixed?: boolean; ox?: number; oy?: number }) {
  const r = cell * 0.43, neck = cell * 0.4;
  const set = new Set(cells.map(([a, b]) => `${a},${b}`));
  const necks: ReactNode[] = [];
  for (const [a, b] of cells) {
    for (const [da, db] of [[0, 1], [1, 0]]) {
      if (!set.has(`${a + da},${b + db}`)) continue;
      const x = ox + (b + 0.5) * cell, y = oy + (a + 0.5) * cell;
      necks.push(da === 0
        ? <rect key={`${a},${b}h`} x={x} y={y - neck / 2} width={cell} height={neck} rx={neck * 0.3} fill={LOOK[p].mid} stroke={K} strokeWidth={r * 0.08} />
        : <rect key={`${a},${b}v`} x={x - neck / 2} y={y} width={neck} height={cell} rx={neck * 0.3} fill={LOOK[p].mid} stroke={K} strokeWidth={r * 0.08} />);
    }
  }
  return (
    <g>
      {necks}
      {cells.map(([a, b]) => <Ball key={`${a},${b}`} p={p} x={ox + (b + 0.5) * cell} y={oy + (a + 0.5) * cell} r={r} gid={gid} fixed={fixed} />)}
    </g>
  );
}

/** The board's pane, outline glow and sockets (no pieces). */
export function BoardPane({ board, n, cell, gid, glow = '#9d8cff' }: { board: string; n: number; cell: number; gid: string; glow?: string }) {
  const on = (r: number, c: number) => r >= 0 && c >= 0 && r < n && c < n && board[r * n + c] !== '#';
  const squares: ReactNode[] = [], edges: string[] = [], sockets: ReactNode[] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    if (!on(r, c)) continue;
    const x = c * cell, y = r * cell;
    squares.push(<rect key={`q${r},${c}`} x={x - 0.3} y={y - 0.3} width={cell + 0.6} height={cell + 0.6} />);
    if (!on(r - 1, c)) edges.push(`M${x} ${y}h${cell}`);
    if (!on(r + 1, c)) edges.push(`M${x} ${y + cell}h${cell}`);
    if (!on(r, c - 1)) edges.push(`M${x} ${y}v${cell}`);
    if (!on(r, c + 1)) edges.push(`M${x + cell} ${y}v${cell}`);
    sockets.push(<circle key={`s${r},${c}`} cx={x + cell / 2} cy={y + cell / 2} r={cell * 0.34} fill={`url(#${gid}-socket)`} />);
    if ((r * 7 + c * 3) % 11 === 0) sockets.push(<circle key={`t${r},${c}`} cx={x + cell * 0.62} cy={y + cell * 0.38} r={cell * 0.025} fill="#dfe6ff" opacity=".8" />);
  }
  return (
    <g>
      <g fill={glow} opacity=".22" stroke={glow} strokeWidth={cell * 0.28} strokeLinejoin="round">{squares}</g>
      <g fill={`url(#${gid}-pane)`}>{squares}</g>
      <path d={edges.join('')} fill="none" stroke={glow} strokeWidth={cell * 0.055} strokeLinecap="round" opacity=".9" />
      {sockets}
    </g>
  );
}

/** A still board: pane, fixed pieces from the board string, and any extra placed cells (answer letters). */
export function BoardPicture({ board, n, fill, gid, className, children, cell = 40, pad = 10 }: {
  board: string; n: number; fill?: string; gid: string; className?: string; children?: ReactNode; cell?: number; pad?: number;
}) {
  const shown = fill ?? board;
  const byPiece = new Map<Letter, Cell[]>();
  for (let i = 0; i < n * n; i++) {
    const ch = shown[i];
    if (isLetter(ch)) { const a = byPiece.get(ch) ?? []; a.push([Math.floor(i / n), i % n]); byPiece.set(ch, a); }
  }
  const side = n * cell + pad * 2;
  return (
    <svg viewBox={`0 0 ${side} ${side}`} className={className} aria-hidden>
      <SnugDefs gid={gid} />
      <g transform={`translate(${pad} ${pad})`}>
        <BoardPane board={board} n={n} cell={cell} gid={gid} />
        {[...byPiece].map(([p, cs]) => <PieceGlyph key={p} p={p} cells={cs} cell={cell} gid={gid} fixed={isLetter(board[cs[0][0] * n + cs[0][1]])} />)}
        {children}
      </g>
    </svg>
  );
}

/** A piece drawn alone (tray-style), at `cell` per ball. */
export function PieceIcon({ p, o = 0, cell = 18, gid, className }: { p: Letter; o?: number; cell?: number; gid: string; className?: string }) {
  const cs = cellsOf(p, o);
  const h = Math.max(...cs.map(([r]) => r)) + 1, w = Math.max(...cs.map(([, c]) => c)) + 1;
  return (
    <svg viewBox={`-2 -2 ${w * cell + 4} ${h * cell + 6}`} width={w * cell + 4} height={h * cell + 6} className={className} aria-hidden>
      <SnugDefs gid={gid} letters={[p]} />
      <PieceGlyph p={p} cells={cs} cell={cell} gid={gid} />
    </svg>
  );
}

// The night sky (the same family as 퍼즐의 탑's): deep navy, violet and teal nebulae, two layers of small stars.
const STARS = [
  'radial-gradient(1px 1px at 24px 36px, #ffffffcc, transparent)', 'radial-gradient(1px 1px at 110px 140px, #dfe8ffbb, transparent)',
  'radial-gradient(1.5px 1.5px at 182px 64px, #fff3c4, transparent)', 'radial-gradient(1px 1px at 236px 196px, #ffffffaa, transparent)',
  'radial-gradient(1.2px 1.2px at 290px 22px, #dfe8ff, transparent)', 'radial-gradient(1px 1px at 64px 250px, #ffffff99, transparent)',
].join(',');
const STARS2 = ['radial-gradient(1px 1px at 40px 90px, #ffffff77, transparent)', 'radial-gradient(1px 1px at 150px 20px, #fff3c488, transparent)', 'radial-gradient(1px 1px at 120px 160px, #dfe8ff77, transparent)'].join(',');
export const SNUG_SKY = 'radial-gradient(60% 34% at 8% 0%, #5b34b866 0%, transparent 70%), radial-gradient(50% 30% at 100% 22%, #1f8fb84a 0%, transparent 70%), radial-gradient(60% 40% at 60% 100%, #b8349a33 0%, transparent 70%), linear-gradient(180deg, #050822 0%, #0b0f36 40%, #080a26 100%)';
export function SnugSky() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden" style={{ background: SNUG_SKY }}>
      <div className="ps-twinkle absolute inset-0" style={{ backgroundImage: STARS, backgroundSize: '320px 300px' }} />
      <div className="absolute inset-0" style={{ backgroundImage: STARS2, backgroundSize: '190px 190px' }} />
    </div>
  );
}

// ─── demo board (title screen, home tile, tutorial cards, guide) ────────────────────────────────────────────────────────
// A 6×6 planet with a hole (made by scripts/puzzle-snug/pool.ts; one solution). Fixed: the aurora 'l' and the ice
// world 'd'; loose: the moon b, Mars c, Neptune e, the rose nebula h, the magenta galaxy m and the mint moon q.
export const DEMO_N = 6;
export const DEMO_BOARD = '#....#' + 'll....' + '.l....' + '.l#d..' + '.ldd..' + '#....#';
export const DEMO_FILL = '#qqqm#' + 'llbqmm' + 'clbqhm' + 'cl#dhm' + 'clddhh' + '#eeee#';
export const DEMO_PIECES = 'bcehmq';
