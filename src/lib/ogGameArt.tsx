// Link-preview art (Satori) for the games whose cards came later: the logic puzzles, 컬러 링크, 뒤집기 오목 and 모노레일.
// Each picture is the game's home-card board redrawn for ImageResponse: one inline SVG (no <text>, which Satori does not
// draw inside an SVG) with numbers laid over it as positioned divs. Satori: every multi-child div needs display:flex.
import { buildBoard } from './logicPuzzles';
import { cluesOf } from './nonogram';
import { STAR_TINTS } from './starbattle';
import { ColorStone, LINK_COLORS } from '@/components/logic/ColorStone';
import { edgeCells } from '@/components/logic/edgeGeometry';
import { StoneDefs, StoneFace } from '@/components/logic/StoneFace';

const SIZE = 396;

/** The coloured frame every logic board sits in on its home card. */
function Frame({ from, to, children }: { from: string; to: string; children: React.ReactNode }) {
  return <div style={{ display: 'flex', padding: 12, borderRadius: 26, background: `linear-gradient(135deg, ${from}, ${to})`, boxShadow: '0 20px 40px rgba(0,0,0,0.4)' }}>{children}</div>;
}

const lineEnds = (n: number, e: number) => {
  const H = n * (n - 1), h = e < H, r = h ? Math.floor(e / (n - 1)) : Math.floor((e - H) / n), c = h ? e % (n - 1) : (e - H) % n;
  return [c + 0.5, r + 0.5, h ? c + 1.5 : c + 0.5, h ? r + 0.5 : r + 1.5];
};

/** 마슈: the solved 6×6 loop in coral, black and white pearls as smiling stones. */
export function MasyuArt() {
  const b = buildBoard('masyu', 6, 20270109);
  if (b.kind !== 'masyu') return null;
  const n = 6;
  return (
    <Frame from="#ff6b78" to="#d92f45">
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${n} ${n}`}>
        {StoneDefs({ prefix: 'm' })}
        <rect width={n} height={n} rx={0.3} fill="#f7f2e8" />
        {Array.from({ length: n * n }, (_, i) => <circle key={i} cx={(i % n) + 0.5} cy={Math.floor(i / n) + 0.5} r={0.05} fill="#cfc3ae" />)}
        {b.answer.map((v, e) => { if (!v) return null; const [x1, y1, x2, y2] = lineEnds(n, e); return <line key={e} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#ff4d5e" strokeWidth={0.17} strokeLinecap="round" />; })}
        {b.pearls.map((p, cell) => (p ? <g key={cell}>{StoneFace({ prefix: 'm', kind: p === 2 ? 'black' : 'white', cx: (cell % n) + 0.5, cy: Math.floor(cell / n) + 0.5, r: 0.34, mood: 'happy' })}</g> : null))}
      </svg>
    </Frame>
  );
}

// The red stone character as a 10×10 picture (the home card's): the top seven rows painted, the rest in progress.
const PICTURE = ['...####...', '.########.', '.########.', '#####.#.##', '#####.#.##', '##########', '##########', '.########.', '.########.', '...####...'];
const GRID = PICTURE.join('').split('').map((ch) => (ch === '#' ? 1 : 0));

/** 노노그램: the picture (our red stone) lighting up row by row, clues along the top and left. */
export function NonogramArt() {
  const n = 10, cell = 30, clueW = 84;
  const { rows, cols } = cluesOf(n, GRID);
  const ink = '#2a2620';
  return (
    <Frame from="#5fe08a" to="#23a453">
      <div style={{ display: 'flex', flexDirection: 'column', width: SIZE, height: SIZE, padding: 6, borderRadius: 16, background: '#f7f2e8' }}>
        <div style={{ display: 'flex', height: clueW, marginLeft: clueW }}>
          {cols.map((clue, c) => <div key={c} style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center', width: cell, paddingBottom: 4, fontSize: 17, fontWeight: 900, color: ink, lineHeight: 1.15 }}>{clue.slice(-3).map((v, k) => <div key={k} style={{ display: 'flex' }}>{String(v)}</div>)}</div>)}
        </div>
        {Array.from({ length: n }, (_, r) => (
          <div key={r} style={{ display: 'flex', height: cell }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 7, width: clueW, paddingRight: 6, fontSize: 17, fontWeight: 900, color: ink }}>{rows[r].slice(-3).map((v, k) => <div key={k} style={{ display: 'flex' }}>{String(v)}</div>)}</div>
            {Array.from({ length: n }, (_, c) => {
              const v = GRID[r * n + c], done = !(r >= 7 && c >= 5);
              return (
                <div key={c} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: cell, height: cell, borderRight: c === 4 ? '2px solid #b9ab93' : '1px solid #ded3c1', borderBottom: r === 4 ? '2px solid #b9ab93' : '1px solid #ded3c1' }}>
                  {v && done ? <div style={{ display: 'flex', width: cell - 4, height: cell - 4, borderRadius: 6, background: r < 7 ? '#ff4d5e' : '#22242b' }} /> : null}
                  {!v && !done ? <div style={{ display: 'flex', fontSize: 16, fontWeight: 900, color: '#b0a48f' }}>×</div> : null}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </Frame>
  );
}

/** 스타배틀: the solved 6×6 in a gold frame, regions in our stone colours and a smiling stone in each. */
export function StarBattleArt() {
  const b = buildBoard('starbattle', 6, 20270109);
  if (b.kind !== 'starbattle') return null;
  const n = 6, borders: string[] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const g = b.regions[r * n + c];
    if (c < n - 1 && b.regions[r * n + c + 1] !== g) borders.push(`M${c + 1} ${r}V${r + 1}`);
    if (r < n - 1 && b.regions[(r + 1) * n + c] !== g) borders.push(`M${c} ${r + 1}H${c + 1}`);
  }
  return (
    <Frame from="#ffd76a" to="#e89a12">
      <svg width={SIZE} height={SIZE} viewBox={`-0.06 -0.06 ${n + 0.12} ${n + 0.12}`}>
        {StoneDefs({ prefix: 's' })}
        <rect x={-0.06} y={-0.06} width={n + 0.12} height={n + 0.12} fill="#2a2620" />
        {b.regions.map((g, i) => <rect key={i} x={i % n} y={Math.floor(i / n)} width={1} height={1} fill={STAR_TINTS[g % STAR_TINTS.length]} />)}
        <path d={borders.join('')} stroke="#2a2620" strokeWidth={0.08} fill="none" strokeLinecap="square" />
        {b.answer.map((v, i) => (v ? <g key={i}>{StoneFace({ prefix: 's', kind: 'black', cx: (i % n) + 0.5, cy: Math.floor(i / n) + 0.5, r: 0.34, mood: 'happy' })}</g> : null))}
      </svg>
    </Frame>
  );
}

/** 비나이로: the solved 6×6, black and white stones smiling in a blue frame. */
export function BinairoArt() {
  const b = buildBoard('binairo', 6, 20270109);
  if (b.kind !== 'binairo') return null;
  const n = 6;
  return (
    <Frame from="#6aa8ff" to="#2563d8">
      <svg width={SIZE} height={SIZE} viewBox={`-0.05 -0.05 ${n + 0.1} ${n + 0.1}`}>
        {StoneDefs({ prefix: 'b' })}
        <rect x={-0.05} y={-0.05} width={n + 0.1} height={n + 0.1} rx={0.25} fill="#dfe8f5" />
        {b.answer.map((_, i) => <rect key={`c${i}`} x={(i % n) + 0.04} y={Math.floor(i / n) + 0.04} width={0.92} height={0.92} rx={0.16} fill={b.givens[i] ? '#c3d2e8' : '#f3f7fc'} />)}
        {b.answer.map((v, i) => <g key={`s${i}`}>{StoneFace({ prefix: 'b', kind: v === 1 ? 'black' : 'white', cx: (i % n) + 0.5, cy: Math.floor(i / n) + 0.5, r: 0.35, mood: 'happy' })}</g>)}
      </svg>
    </Frame>
  );
}

/** 한붓길: a 6×6 half drawn: the orange line has run from 1 onward, the finger on its head, the rest waiting. */
export function OneStrokeArt() {
  const b = buildBoard('onestroke', 6, 20270109);
  if (b.kind !== 'onestroke') return null;
  const n = 6, cell = SIZE / n;
  const adj: number[][] = Array.from({ length: n * n }, () => []);
  b.answer.forEach((v, e) => { if (v) { const [x, y] = edgeCells(n, e); adj[x].push(y); adj[y].push(x); } });
  const order = [b.numbers.indexOf(1)];
  while (order.length < n * n) { const next = adj[order[order.length - 1]].find((x) => !order.includes(x)); if (next === undefined) break; order.push(next); }
  const drawn = order.slice(0, Math.round(order.length * 0.55)), head = drawn[drawn.length - 1], seen = new Set(drawn);
  const xy = (i: number) => [(i % n) + 0.5, Math.floor(i / n) + 0.5] as const;
  return (
    <Frame from="#ffb36b" to="#e8660f">
      <div style={{ display: 'flex', position: 'relative', width: SIZE, height: SIZE }}>
        <svg width={SIZE} height={SIZE} viewBox={`0 0 ${n} ${n}`}>
          <rect width={n} height={n} rx={0.3} fill="#f7f2e8" />
          {Array.from({ length: n * n }, (_, i) => <rect key={`c${i}`} x={(i % n) + 0.04} y={Math.floor(i / n) + 0.04} width={0.92} height={0.92} rx={0.16} fill={seen.has(i) ? '#ffe2c4' : '#efe6d6'} />)}
          <path d={`M${drawn.map((i) => xy(i).join(' ')).join('L')}`} fill="none" stroke="#ff8a2b" strokeWidth={0.26} strokeLinecap="round" strokeLinejoin="round" />
          {b.numbers.map((k, i) => (k ? <circle key={`n${i}`} cx={xy(i)[0]} cy={xy(i)[1]} r={0.33} fill={seen.has(i) ? '#c2560c' : '#22242b'} /> : null))}
          <circle cx={xy(head)[0]} cy={xy(head)[1]} r={0.42} fill="#ff8a2b" opacity={0.3} />
          <circle cx={xy(head)[0]} cy={xy(head)[1]} r={0.2} fill="#ffffff" stroke="#ff8a2b" strokeWidth={0.08} />
        </svg>
        {b.numbers.map((k, i) => (k ? <div key={`t${i}`} style={{ display: 'flex', position: 'absolute', left: (i % n) * cell, top: Math.floor(i / n) * cell, width: cell, height: cell, alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 900, color: '#ffffff' }}>{String(k)}</div> : null))}
      </div>
    </Frame>
  );
}

/** 컬러 잇기: the solved 6×6, colour lines joining smiling stone pairs. */
export function ColorLinkArt() {
  const b = buildBoard('colorlink', 6, 20270109);
  if (b.kind !== 'colorlink') return null;
  const n = 6;
  const adj: number[][] = Array.from({ length: n * n }, () => []);
  b.answer.forEach((v, e) => { if (v) { const [x, y] = edgeCells(n, e); adj[x].push(y); adj[y].push(x); } });
  const col = new Array<number>(n * n).fill(0);
  b.ends.forEach((k, s) => { if (!k || col[s]) return; let prev = -1, cur = s; col[s] = k; for (;;) { const nx = adj[cur].find((x) => x !== prev); if (nx === undefined || col[nx]) break; col[nx] = k; prev = cur; cur = nx; } });
  const color = (k: number) => LINK_COLORS[(k - 1 + LINK_COLORS.length) % LINK_COLORS.length].fill;
  return (
    <Frame from="#5fe0d4" to="#139488">
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${n} ${n}`}>
        <rect width={n} height={n} rx={0.3} fill="#f7f2e8" />
        {col.map((k, i) => (k ? <rect key={`t${i}`} x={i % n} y={Math.floor(i / n)} width={1} height={1} fill={color(k)} opacity={0.22} /> : null))}
        {b.answer.map((v, e) => { if (!v) return null; const [x, y] = edgeCells(n, e); return <line key={e} x1={(x % n) + 0.5} y1={Math.floor(x / n) + 0.5} x2={(y % n) + 0.5} y2={Math.floor(y / n) + 0.5} stroke={color(col[x])} strokeWidth={0.3} strokeLinecap="round" />; })}
        {b.ends.map((k, i) => (k ? <g key={`s${i}`}>{ColorStone({ id: 'cl', k, cx: (i % n) + 0.5, cy: Math.floor(i / n) + 0.5, r: 0.35, mood: 'happy' })}</g> : null))}
      </svg>
    </Frame>
  );
}

/** 마방진 스왑: a 5×5 magic square one swap from done, the two culprit tiles lit, every line's sum along the edge. */
export function MagicSwapArt() {
  const b = buildBoard('magicswap', 5, 20271123);
  if (b.kind !== 'magicswap') return null;
  const n = 5, cell = 66, [a, c] = b.swaps[0];
  const cells = b.answer.slice();
  [cells[a], cells[c]] = [cells[c], cells[a]];
  const rowSum = (r: number) => cells.slice(r * n, r * n + n).reduce((x, y) => x + y, 0);
  const colSum = (k: number) => Array.from({ length: n }, (_, r) => cells[r * n + k]).reduce((x, y) => x + y, 0);
  const sum = (v: number) => <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: cell, height: 44, fontSize: 22, fontWeight: 900, color: v === 65 ? '#7ee2ae' : '#ff9a9a' }}>{String(v)}</div>;
  return (
    <Frame from="#f59ae8" to="#a8279c">
      <div style={{ display: 'flex', flexDirection: 'column', padding: 12, borderRadius: 16, background: '#1c1420' }}>
        {Array.from({ length: n }, (_, r) => (
          <div key={r} style={{ display: 'flex', alignItems: 'center' }}>
            {Array.from({ length: n }, (_, k) => {
              const i = r * n + k, hot = i === a || i === c;
              return <div key={k} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: cell - 6, height: cell - 6, margin: 3, borderRadius: 12, background: hot ? '#e45bd6' : 'rgba(255,255,255,0.1)', boxShadow: hot ? '0 0 18px rgba(228,91,214,0.8)' : 'none', fontSize: 28, fontWeight: 900, color: '#ffffff' }}>{String(cells[i])}</div>;
            })}
            <div style={{ display: 'flex', width: 56, justifyContent: 'center', fontSize: 22, fontWeight: 900, color: rowSum(r) === 65 ? '#7ee2ae' : '#ff9a9a' }}>{String(rowSum(r))}</div>
          </div>
        ))}
        <div style={{ display: 'flex' }}>{Array.from({ length: n }, (_, k) => <div key={k} style={{ display: 'flex' }}>{sum(colSum(k))}</div>)}</div>
      </div>
    </Frame>
  );
}

// 컬러 링크 (the show's 7×7 board, as on its entry screen): four colours joined, one line still dashed.
const CLD_N = 7;
const CLD_STONES: [number, number][] = [[8, 1], [11, 1], [15, 2], [36, 2], [26, 4], [46, 4], [5, 6], [25, 6], [42, 5]];
const CLD_LINES: [number, number[]][] = [[1, [8, 1, 2, 3, 4, 11]], [2, [15, 22, 23, 30, 37, 36]], [4, [26, 33, 34, 41, 48, 47, 46]], [6, [5, 12, 19, 18, 17, 24, 25]], [5, [42, 43, 44, 45, 38, 31]]];

/** 컬러 링크: two players racing lines across the show's 7×7 board. */
export function CldArt() {
  const at = (cell: number) => [(cell % CLD_N) + 0.5, Math.floor(cell / CLD_N) + 0.5];
  return (
    <div style={{ display: 'flex', padding: 14, borderRadius: 26, background: 'radial-gradient(ellipse at 50% 30%, #4b3fc4, #15123e 72%)', border: '3px solid #7c6cff' }}>
      <svg width={SIZE - 4} height={SIZE - 4} viewBox={`-0.15 -0.15 ${CLD_N + 0.3} ${CLD_N + 0.3}`}>
        <rect x={-0.15} y={-0.15} width={CLD_N + 0.3} height={CLD_N + 0.3} rx={0.35} fill="#2a2470" />
        <rect width={CLD_N} height={CLD_N} rx={0.14} fill="#f7f2e8" />
        {Array.from({ length: CLD_N - 1 }, (_, i) => <g key={i} stroke="#e1d6c2" strokeWidth={0.03}><line x1={i + 1} y1={0} x2={i + 1} y2={CLD_N} /><line x1={0} y1={i + 1} x2={CLD_N} y2={i + 1} /></g>)}
        {CLD_LINES.map(([k, cells]) => <polyline key={k} points={cells.map((c) => at(c).join(',')).join(' ')} fill="none" stroke={LINK_COLORS[k - 1].fill} strokeWidth={0.3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={k === 5 ? '0.25 0.14' : undefined} opacity={0.92} />)}
        <circle cx={at(31)[0]} cy={at(31)[1]} r={0.34} fill="#fff" stroke={LINK_COLORS[4].fill} strokeWidth={0.06} strokeDasharray="0.12 0.08" />
        {CLD_STONES.map(([cell, k]) => <g key={cell}>{ColorStone({ id: 'cld', k, cx: at(cell)[0], cy: at(cell)[1], r: 0.4, mood: 'happy' })}</g>)}
      </svg>
    </div>
  );
}

/** One 뒤집기 오목 character: a glowing stone with two eyes; `squash` < 1 draws it mid-flip, red on one half and blue on the other. */
function FlipStone({ hex, size, squash = 1, back }: { hex: string; size: number; squash?: number; back?: string }) {
  const face = (c: string) => `radial-gradient(circle at 34% 28%, #ffffff, ${c} 42%, ${c} 70%, #10131a 130%)`;
  return (
    <div style={{ display: 'flex', position: 'relative', width: size * squash, height: size, borderRadius: 999, background: back ? `linear-gradient(90deg, ${hex} 50%, ${back} 50%)` : face(hex), boxShadow: `0 0 16px ${hex}`, border: '3px solid rgba(255,255,255,0.35)' }}>
      {squash === 1 ? [0.29, 0.59].map((x) => <div key={x} style={{ position: 'absolute', left: size * x, top: size * 0.32, width: size * 0.12, height: size * 0.18, borderRadius: 99, background: '#fff' }} />) : null}
    </div>
  );
}

/** 뒤집기 오목: the neon 5×5 board, red and blue characters, one of them flipping over. */
export function FlipOmokArt() {
  const R = '#ff4d6d', B = '#3fb8ff', cell = 72;
  const stones = new Map<number, string>([[6, R], [7, B], [12, R], [13, R], [16, B], [18, B], [11, B]]);
  return (
    <div style={{ display: 'flex', position: 'relative', flexWrap: 'wrap', width: cell * 5 + 36, height: cell * 5 + 36, padding: 18, borderRadius: 26, background: '#080c12', border: '3px solid rgba(103,232,255,0.45)', boxShadow: '0 0 40px rgba(103,232,255,0.25)' }}>
      {Array.from({ length: 5 }, (_, i) => <div key={`v${i}`} style={{ position: 'absolute', left: 18 + cell * i + cell / 2 - 1, top: 18 + cell / 2, width: 2, height: cell * 4, background: 'rgba(103,232,255,0.35)' }} />)}
      {Array.from({ length: 5 }, (_, i) => <div key={`h${i}`} style={{ position: 'absolute', top: 18 + cell * i + cell / 2 - 1, left: 18 + cell / 2, height: 2, width: cell * 4, background: 'rgba(103,232,255,0.35)' }} />)}
      {Array.from({ length: 25 }, (_, i) => (
        <div key={i} style={{ display: 'flex', width: cell, height: cell, alignItems: 'center', justifyContent: 'center' }}>
          {i === 8 ? <FlipStone hex={B} back={R} size={cell * 0.8} squash={0.42} /> : stones.has(i) ? <FlipStone hex={stones.get(i)!} size={cell * 0.8} /> : null}
        </div>
      ))}
      <div style={{ display: 'flex', position: 'absolute', right: 14, top: 14, padding: '6px 14px', borderRadius: 999, background: '#17201e', color: '#67e8ff', fontSize: 22, fontWeight: 900, letterSpacing: 2 }}>FLIP!</div>
    </div>
  );
}

/** 모노레일: a rail loop one tile from closing on the station board; the last curve glows in the gap. */
export function MonorailArt() {
  const n = 6;
  // Loop cells in order (row, col); the gap is the last one.
  const loop: [number, number][] = [[1, 1], [1, 2], [1, 3], [1, 4], [2, 4], [3, 4], [4, 4], [4, 3], [4, 2], [4, 1], [3, 1], [2, 1]];
  const gap = 3; // (1, 4) still missing
  const pts = (list: [number, number][]) => list.map(([r, c]) => `${c + 0.5} ${r + 0.5}`).join(' L');
  const before = loop.slice(gap + 1).concat(loop.slice(0, gap));
  return (
    <div style={{ display: 'flex', padding: 14, borderRadius: 26, background: 'linear-gradient(135deg, #f3b64a, #c97f12)', boxShadow: '0 20px 40px rgba(0,0,0,0.4)' }}>
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${n} ${n}`}>
        <rect width={n} height={n} rx={0.3} fill="#22302a" />
        {Array.from({ length: n * n }, (_, i) => <rect key={i} x={(i % n) + 0.05} y={Math.floor(i / n) + 0.05} width={0.9} height={0.9} rx={0.14} fill={(i + Math.floor(i / n)) % 2 ? '#2b3b33' : '#304238'} />)}
        <path d={`M${pts(before)}`} fill="none" stroke="#5b4630" strokeWidth={0.46} strokeLinejoin="round" strokeLinecap="round" />
        <path d={`M${pts(before)}`} fill="none" stroke="#8a6a44" strokeWidth={0.4} strokeDasharray="0.06 0.16" strokeLinejoin="round" />
        <path d={`M${pts(before)}`} fill="none" stroke="#e8edf2" strokeWidth={0.3} strokeLinejoin="round" strokeLinecap="round" />
        <path d={`M${pts(before)}`} fill="none" stroke="#22302a" strokeWidth={0.16} strokeLinejoin="round" strokeLinecap="round" />
        <rect x={loop[gap][1] + 0.06} y={loop[gap][0] + 0.06} width={0.88} height={0.88} rx={0.16} fill="#f3b64a" opacity={0.28} stroke="#ffd27a" strokeWidth={0.05} strokeDasharray="0.12 0.08" />
        <path d={`M${loop[gap - 1][1] + 1} ${loop[gap][0] + 0.5} L${loop[gap][1] + 0.5} ${loop[gap][0] + 0.5} L${loop[gap][1] + 0.5} ${loop[gap][0] + 1}`} fill="none" stroke="#ffd27a" strokeWidth={0.3} strokeLinejoin="round" strokeLinecap="round" opacity={0.9} />
        <rect x={1.18} y={3.78} width={0.64} height={0.44} rx={0.14} fill="#ff4d5e" stroke="#ffffff" strokeWidth={0.04} />
        <circle cx={1.38} cy={3.95} r={0.05} fill="#ffffff" /><circle cx={1.6} cy={3.95} r={0.05} fill="#ffffff" />
      </svg>
    </div>
  );
}
