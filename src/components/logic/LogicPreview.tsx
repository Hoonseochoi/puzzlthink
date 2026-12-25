import { buildBoard } from '@/lib/logicPuzzles';
import { cluesOf } from '@/lib/nonogram';
import { STAR_TINTS } from '@/lib/starbattle';
import { ColorStone, LINK_COLORS } from './ColorStone';
import { edgeCells } from './edgeGeometry';
import { StoneDefs, StoneFace } from './StoneFace';
import { GLASS, viewsOf } from '@/lib/blockstack';
import { cubeColor } from '@/lib/blockstackIso';
import BlockStackPicture from './BlockStackPicture';
import { NumberStone } from './NuriStone';
import { cageIndex, cageLabel } from '@/lib/kenken';
import { geometry as hexGeometry } from '@/lib/hexslither';
import { WHITE as LU_WHITE, litCells } from '@/lib/lightup';

/** Home card art: a solved 6×6 마슈 with the loop in coral and our stones smiling on it. */
export function MasyuPreview() {
  const b = buildBoard('masyu', 6, 20270109);
  if (b.kind !== 'masyu') return null;
  const n = 6, H = n * (n - 1);
  return <div className="w-full -rotate-2 rounded-xl bg-gradient-to-br from-[#ff6b78] to-[#d92f45] p-1.5 shadow-xl sm:w-[66%] sm:rounded-[22px] sm:p-3 sm:shadow-2xl">
    <svg viewBox={`0 0 ${n} ${n}`} className="block w-full rounded-[6px] bg-[#f7f2e8] sm:rounded-[14px]">
      <StoneDefs prefix="mpv" />
      {Array.from({ length: n * n }, (_, i) => <circle key={i} cx={(i % n) + 0.5} cy={Math.floor(i / n) + 0.5} r={0.05} fill="#cfc3ae" />)}
      {b.answer.map((v, e) => {
        if (!v) return null;
        const h = e < H, r = h ? Math.floor(e / (n - 1)) : Math.floor((e - H) / n), c = h ? e % (n - 1) : (e - H) % n;
        return <line key={e} x1={c + 0.5} y1={r + 0.5} x2={h ? c + 1.5 : c + 0.5} y2={h ? r + 0.5 : r + 1.5} stroke="#ff4d5e" strokeWidth={0.17} strokeLinecap="round" />;
      })}
      {b.pearls.map((p, cell) => (p ? <StoneFace key={cell} prefix="mpv" kind={p === 2 ? 'black' : 'white'} cx={(cell % n) + 0.5} cy={Math.floor(cell / n) + 0.5} r={0.34} mood="happy" /> : null))}
    </svg>
  </div>;
}

// The red stone character as a 10×10 picture: the top half already painted, the rest still in progress.
const PICTURE = [
  '...####...',
  '.########.',
  '.########.',
  '#####.#.##',
  '#####.#.##',
  '##########',
  '##########',
  '.########.',
  '.########.',
  '...####...',
];
const GRID = PICTURE.join('').split('').map((ch) => (ch === '#' ? 1 : 0));

/** Home card art: a 노노그램 halfway done, the picture (our red stone) lighting up row by row. */
export function NonogramPreview() {
  const n = 10;
  const { rows, cols } = cluesOf(n, GRID);
  const left = 2.2, top = 2.2, W = left + n;
  return <div className="w-full rotate-2 rounded-xl bg-gradient-to-br from-[#5fe08a] to-[#23a453] p-1.5 shadow-xl sm:w-[66%] sm:rounded-[22px] sm:p-3 sm:shadow-2xl">
    <svg viewBox={`0 0 ${W} ${W}`} className="block w-full rounded-[6px] bg-[#f7f2e8] sm:rounded-[14px]">
      {cols.map((clue, c) => clue.slice(-3).map((v, k, list) => <text key={`c${c}${k}`} x={left + c + 0.5} y={top - 0.25 - (list.length - 1 - k) * 0.62} textAnchor="middle" fontSize={0.46} fontWeight={800} fill="#2a2620">{v}</text>))}
      {rows.map((clue, r) => clue.slice(-3).map((v, k, list) => <text key={`r${r}${k}`} x={left - 0.35 - (list.length - 1 - k) * 0.62} y={top + r + 0.66} textAnchor="middle" fontSize={0.46} fontWeight={800} fill="#2a2620">{v}</text>))}
      {Array.from({ length: n + 1 }, (_, i) => <g key={i} stroke={i % 5 === 0 ? '#b9ab93' : '#ded3c1'} strokeWidth={i % 5 === 0 ? 0.05 : 0.025}><line x1={left + i} y1={top} x2={left + i} y2={top + n} /><line x1={left} y1={top + i} x2={left + n} y2={top + i} /></g>)}
      {GRID.map((v, i) => {
        const r = Math.floor(i / n), c = i % n, x = left + c, y = top + r;
        if (r >= 7 && c >= 5) return v ? null : <path key={i} d={`M${x + 0.32} ${y + 0.32}L${x + 0.68} ${y + 0.68}M${x + 0.68} ${y + 0.32}L${x + 0.32} ${y + 0.68}`} stroke="#b0a48f" strokeWidth={0.07} strokeLinecap="round" />;
        if (!v) return null;
        return <rect key={i} x={x + 0.07} y={y + 0.07} width={0.86} height={0.86} rx={0.2} fill={r < 7 ? '#ff4d5e' : '#22242b'} />;
      })}
    </svg>
  </div>;
}

/** Home card art: a solved 6×6 스타배틀 in a gold frame, the regions in our stone colours and a smiling stone in each. */
export function StarBattlePreview() {
  const b = buildBoard('starbattle', 6, 20270109);
  if (b.kind !== 'starbattle') return null;
  const n = 6;
  const borders: string[] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const g = b.regions[r * n + c];
    if (c < n - 1 && b.regions[r * n + c + 1] !== g) borders.push(`M${c + 1} ${r}V${r + 1}`);
    if (r < n - 1 && b.regions[(r + 1) * n + c] !== g) borders.push(`M${c} ${r + 1}H${c + 1}`);
  }
  return <div className="w-full rotate-[-3deg] rounded-xl bg-gradient-to-br from-[#ffd76a] to-[#e89a12] p-1.5 shadow-xl sm:w-[66%] sm:rounded-[22px] sm:p-3 sm:shadow-2xl">
    <svg viewBox={`-0.06 -0.06 ${n + 0.12} ${n + 0.12}`} className="block w-full rounded-[6px] bg-[#2a2620] sm:rounded-[14px]">
      <StoneDefs prefix="spv" />
      {b.regions.map((g, i) => <rect key={i} x={i % n} y={Math.floor(i / n)} width={1} height={1} fill={STAR_TINTS[g % STAR_TINTS.length]} />)}
      <path d={borders.join('')} stroke="#2a2620" strokeWidth={0.08} fill="none" strokeLinecap="square" />
      {b.answer.map((v, i) => (v ? <StoneFace key={`s${i}`} prefix="spv" kind="black" cx={(i % n) + 0.5} cy={Math.floor(i / n) + 0.5} r={0.34} mood="happy" /> : null))}
    </svg>
  </div>;
}

/** Home card art: a solved 6×6 누리카베 in a green frame: white number stones on sand islands, a sea of smiling black stones. */
export function NurikabePreview() {
  const b = buildBoard('nurikabe', 6, 20271211);
  if (b.kind !== 'nurikabe') return null;
  const n = 6;
  return <div className="w-full rotate-[2deg] rounded-xl bg-gradient-to-br from-[#b4f07c] to-[#4f9e22] p-1.5 shadow-xl sm:w-[66%] sm:rounded-[22px] sm:p-3 sm:shadow-2xl">
    <svg viewBox={`-0.05 -0.05 ${n + 0.1} ${n + 0.1}`} className="block w-full rounded-[6px] bg-[#22301c] sm:rounded-[14px]">
      <StoneDefs prefix="npv" />
      {b.answer.map((v, i) => <rect key={`c${i}`} x={(i % n) + 0.03} y={Math.floor(i / n) + 0.03} width={0.94} height={0.94} rx={0.12} fill={v ? '#2f3f27' : (i + Math.floor(i / n)) % 2 ? '#e6eed6' : '#eef3e2'} />)}
      {b.answer.map((v, i) => (v ? <StoneFace key={`s${i}`} prefix="npv" kind="black" cx={(i % n) + 0.5} cy={Math.floor(i / n) + 0.5} r={0.36} mood="happy" />
        : b.clues[i] ? <NumberStone key={`n${i}`} prefix="npv" cx={(i % n) + 0.5} cy={Math.floor(i / n) + 0.5} value={b.clues[i]} mood="happy" />
          : <circle key={`d${i}`} cx={(i % n) + 0.5} cy={Math.floor(i / n) + 0.5} r={0.09} fill="#6fae3a" />))}
    </svg>
  </div>;
}

/** Home card art: a solved 7×7 라이트업 in a lamp-gold frame: lamp stones smiling, every white cell lit. */
export function LightUpPreview() {
  const b = buildBoard('lightup', 7, 20271217);
  if (b.kind !== 'lightup') return null;
  const n = 7, lit = litCells({ size: n, cells: b.cells }, b.answer);
  return <div className="w-full rotate-[2deg] rounded-xl bg-gradient-to-br from-[#ffe9a8] to-[#e0a419] p-1.5 shadow-xl sm:w-[66%] sm:rounded-[22px] sm:p-3 sm:shadow-2xl">
    <svg viewBox={`-0.05 -0.05 ${n + 0.1} ${n + 0.1}`} className="block w-full rounded-[6px] bg-[#0b0c12] sm:rounded-[14px]">
      <StoneDefs prefix="lpv" />
      {b.cells.map((v, i) => {
        const x = (i % n) + 0.04, y = Math.floor(i / n) + 0.04;
        if (v !== LU_WHITE) return <g key={`c${i}`}><rect x={x} y={y} width={0.92} height={0.92} rx={0.12} fill="#14161e" />{v >= 0 && <text x={x + 0.46} y={y + 0.62} textAnchor="middle" fontSize={0.44} fontWeight={900} fill="#ffd45e" fontFamily="ui-rounded, system-ui, sans-serif">{v}</text>}</g>;
        return <rect key={`c${i}`} x={x} y={y} width={0.92} height={0.92} rx={0.12} fill={lit[i] ? '#6b5a2a' : '#1f2335'} />;
      })}
      {b.answer.map((v, i) => (v ? <g key={`b${i}`}><circle cx={(i % n) + 0.5} cy={Math.floor(i / n) + 0.5} r={0.5} fill="#ffd45e" opacity={0.28} /><StoneFace prefix="lpv" kind="white" cx={(i % n) + 0.5} cy={Math.floor(i / n) + 0.5} r={0.33} mood="happy" /></g> : null))}
    </svg>
  </div>;
}

/** Home card art: a solved 6×6 히토리 in an orchid frame: white number stones ringed, repeats covered by smiling black stones. */
export function HitoriPreview() {
  const b = buildBoard('hitori', 6, 20271216);
  if (b.kind !== 'hitori') return null;
  const n = 6;
  return <div className="w-full rotate-[-2deg] rounded-xl bg-gradient-to-br from-[#efc2ff] to-[#8a35c4] p-1.5 shadow-xl sm:w-[66%] sm:rounded-[22px] sm:p-3 sm:shadow-2xl">
    <svg viewBox={`-0.05 -0.05 ${n + 0.1} ${n + 0.1}`} className="block w-full rounded-[6px] bg-[#150f1b] sm:rounded-[14px]">
      <StoneDefs prefix="hpv" />
      {b.grid.map((_, i) => <rect key={`c${i}`} x={(i % n) + 0.03} y={Math.floor(i / n) + 0.03} width={0.94} height={0.94} rx={0.12} fill={(i + Math.floor(i / n)) % 2 ? '#261e2f' : '#2b2234'} />)}
      {b.grid.map((v, i) => (b.answer[i] ? <StoneFace key={`s${i}`} prefix="hpv" kind="black" cx={(i % n) + 0.5} cy={Math.floor(i / n) + 0.5} r={0.38} mood="happy" />
        : <NumberStone key={`n${i}`} prefix="hpv" cx={(i % n) + 0.5} cy={Math.floor(i / n) + 0.5} value={v} ring="#d977ff" ink="#241a2c" mood="idle" />))}
    </svg>
  </div>;
}

/** Home card art: a solved 4×4 켄켄 in a lemon frame: cages with their targets, a smiling number stone in every cell. */
export function KenKenPreview() {
  const b = buildBoard('kenken', 4, 20271221);
  if (b.kind !== 'kenken') return null;
  const n = 4, of = cageIndex({ size: n, cages: b.cages });
  const walls: [number, number, number, number][] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    const i = r * n + c;
    if (c < n - 1 && of[i] !== of[i + 1]) walls.push([c + 1, r, c + 1, r + 1]);
    if (r < n - 1 && of[i] !== of[i + n]) walls.push([c, r + 1, c + 1, r + 1]);
  }
  return <div className="w-full rotate-[2deg] rounded-xl bg-gradient-to-br from-[#fff3a6] to-[#b8a118] p-1.5 shadow-xl sm:w-[66%] sm:rounded-[22px] sm:p-3 sm:shadow-2xl">
    <svg viewBox={`-0.05 -0.05 ${n + 0.1} ${n + 0.1}`} className="block w-full rounded-[6px] bg-[#14130c] sm:rounded-[14px]">
      <StoneDefs prefix="kpv" />
      {b.answer.map((_, i) => <rect key={`c${i}`} x={i % n} y={Math.floor(i / n)} width={1} height={1} fill={(i + Math.floor(i / n)) % 2 ? '#26241a' : '#2a2819'} />)}
      <g stroke="#d9cd62" strokeWidth={0.06} strokeLinecap="round">{walls.map(([x1, y1, x2, y2], k) => <line key={`w${k}`} x1={x1} y1={y1} x2={x2} y2={y2} />)}</g>
      {b.cages.map((cage, k) => <text key={`l${k}`} x={(cage.cells[0] % n) + 0.07} y={Math.floor(cage.cells[0] / n) + 0.26} fontSize={0.22} fontWeight={900} fill="#f2e14a" fontFamily="ui-rounded, system-ui, sans-serif">{cageLabel(cage)}</text>)}
      {b.answer.map((v, i) => <NumberStone key={`n${i}`} prefix="kpv" cx={(i % n) + 0.5} cy={Math.floor(i / n) + 0.58} r={0.31} value={v} ring="#f2e14a" ink="#2a2400" mood="happy" />)}
    </svg>
  </div>;
}

/**
 * Home card art: a solved ⬡4 육각 슬리더링크. Its colours are the season's (Christmas, Galaxy, the everyday ice): CSS
 * variables set by <SeasonHexArt card>, which is also its frame, so the drawing itself can stay on the server.
 */
export function HexSlitherPreview() {
  const b = buildBoard('hexslither', 4, 20271212);
  if (b.kind !== 'hexslither') return null;
  const g = hexGeometry(4), pad = 0.55;
  const hex = (x: number, y: number) => Array.from({ length: 6 }, (_, i) => { const a = (Math.PI / 3) * i; return `${i ? 'L' : 'M'}${(x + Math.sin(a)).toFixed(3)} ${(y - Math.cos(a)).toFixed(3)}`; }).join('') + 'Z';
  const end = (e: number) => [g.verts[g.edges[e].u], g.verts[g.edges[e].v]];
  const loop = b.answer.map((v, e) => { if (!v) return ''; const [a, z] = end(e); return `M${a.x.toFixed(3)} ${a.y.toFixed(3)}L${z.x.toFixed(3)} ${z.y.toFixed(3)}`; }).join('');
  return (
    <svg viewBox={`${g.box.x0 - pad} ${g.box.y0 - pad} ${g.box.x1 - g.box.x0 + pad * 2} ${g.box.y1 - g.box.y0 + pad * 2}`} className="block w-full rounded-[6px] sm:rounded-[14px]" style={{ background: 'var(--hx-bg)' }}>
      {g.cells.map((c, i) => <path key={`c${i}`} d={hex(c.x, c.y)} style={{ fill: `var(--hx-c${(((c.q - c.r) % 3) + 3) % 3})`, stroke: 'var(--hx-grid)' }} strokeWidth={0.05} />)}
      <path d={loop} fill="none" style={{ stroke: 'var(--hx-halo)' }} strokeWidth={0.5} strokeLinecap="round" />
      <path d={loop} fill="none" style={{ stroke: 'var(--hx-line)' }} strokeWidth={0.2} strokeLinecap="round" />
      <g style={{ display: 'var(--hx-bulbs)' }}>{b.answer.map((v, e) => { if (!v) return null; const [a, z] = end(e); return <circle key={`b${e}`} cx={(a.x + z.x) / 2} cy={(a.y + z.y) / 2} r={0.13} style={{ fill: `var(--hx-b${(e * 3) % 5})` }} stroke="#ffffff" strokeWidth={0.04} />; })}</g>
      {b.clues.map((v, i) => (v < 0 ? null : <text key={`n${i}`} x={g.cells[i].x} y={g.cells[i].y + 0.3} textAnchor="middle" fontSize={0.86} fontWeight={900} style={{ fill: 'var(--hx-num)' }} fontFamily="ui-rounded, system-ui, sans-serif">{v}</text>))}
    </svg>
  );
}

/** Home card art: a solved 6×6 비나이로, black and white stones smiling in a blue frame. */
export function BinairoPreview() {
  const b = buildBoard('binairo', 6, 20270109);
  if (b.kind !== 'binairo') return null;
  const n = 6;
  return <div className="w-full rotate-2 rounded-xl bg-gradient-to-br from-[#6aa8ff] to-[#2563d8] p-1.5 shadow-xl sm:w-[66%] sm:rounded-[22px] sm:p-3 sm:shadow-2xl">
    <svg viewBox={`-0.05 -0.05 ${n + 0.1} ${n + 0.1}`} className="block w-full rounded-[6px] bg-[#dfe8f5] sm:rounded-[14px]">
      <StoneDefs prefix="bpv" />
      {b.answer.map((v, i) => <rect key={`c${i}`} x={(i % n) + 0.04} y={Math.floor(i / n) + 0.04} width={0.92} height={0.92} rx={0.16} fill={b.givens[i] ? '#c3d2e8' : '#f3f7fc'} />)}
      {b.answer.map((v, i) => <StoneFace key={`s${i}`} prefix="bpv" kind={v === 1 ? 'black' : 'white'} cx={(i % n) + 0.5} cy={Math.floor(i / n) + 0.5} r={0.35} mood="happy" />)}
    </svg>
  </div>;
}

/** Home card art: a 6×6 한붓길 half drawn: the orange line has run from 1 past 3, the finger is on its head, the rest waits. */
export function OneStrokePreview() {
  const b = buildBoard('onestroke', 6, 20270109);
  if (b.kind !== 'onestroke') return null;
  const n = 6;
  // Walk the answer from the 1 to get the visiting order, then draw only the first part of it.
  const adj: number[][] = Array.from({ length: n * n }, () => []);
  b.answer.forEach((v, e) => { if (v) { const [x, y] = edgeCells(n, e); adj[x].push(y); adj[y].push(x); } });
  const order = [b.numbers.indexOf(1)];
  while (order.length < n * n) { const next = adj[order[order.length - 1]].find((x) => !order.includes(x)); if (next === undefined) break; order.push(next); }
  const drawn = order.slice(0, Math.round(order.length * 0.55)), head = drawn[drawn.length - 1];
  const xy = (i: number) => [(i % n) + 0.5, Math.floor(i / n) + 0.5] as const;
  const seen = new Set(drawn);
  return <div className="w-full -rotate-2 rounded-xl bg-gradient-to-br from-[#ffb36b] to-[#e8660f] p-1.5 shadow-xl sm:w-[66%] sm:rounded-[22px] sm:p-3 sm:shadow-2xl">
    <svg viewBox={`0 0 ${n} ${n}`} className="block w-full rounded-[6px] bg-[#f7f2e8] sm:rounded-[14px]">
      {Array.from({ length: n * n }, (_, i) => <rect key={`c${i}`} x={(i % n) + 0.04} y={Math.floor(i / n) + 0.04} width={0.92} height={0.92} rx={0.16} fill={seen.has(i) ? '#ffe2c4' : '#efe6d6'} />)}
      <path d={`M${drawn.map((i) => xy(i).join(' ')).join('L')}`} fill="none" stroke="#ff8a2b" strokeWidth={0.26} strokeLinecap="round" strokeLinejoin="round" />
      {b.numbers.map((k, i) => (k ? <g key={`n${i}`}><circle cx={xy(i)[0]} cy={xy(i)[1]} r={0.33} fill={seen.has(i) ? '#c2560c' : '#22242b'} /><text x={xy(i)[0]} y={xy(i)[1] + 0.12} textAnchor="middle" fontSize={0.34} fontWeight={900} fill="#ffffff">{k}</text></g> : null))}
      <circle cx={xy(head)[0]} cy={xy(head)[1]} r={0.36} fill="#ff8a2b" opacity={0.25} />
      <circle cx={xy(head)[0]} cy={xy(head)[1]} r={0.2} fill="#ffffff" stroke="#ff8a2b" strokeWidth={0.08} />
    </svg>
  </div>;
}

/** Home card art: a solved 6×6 컬러 잇기, colour lines joining smiling stone pairs. */
export function ColorLinkPreview() {
  const b = buildBoard('colorlink', 6, 20270109);
  if (b.kind !== 'colorlink') return null;
  const n = 6;
  // Colour each cell by walking the answer lines from each stone.
  const adj: number[][] = Array.from({ length: n * n }, () => []);
  b.answer.forEach((v, e) => { if (v) { const [x, y] = edgeCells(n, e); adj[x].push(y); adj[y].push(x); } });
  const col = new Array<number>(n * n).fill(0);
  b.ends.forEach((k, s) => { if (!k || col[s]) return; let prev = -1, cur = s; col[s] = k; for (;;) { const nx = adj[cur].find((x) => x !== prev); if (nx === undefined || col[nx]) break; col[nx] = k; prev = cur; cur = nx; } });
  return <div className="w-full rotate-2 rounded-xl bg-gradient-to-br from-[#5fe0d4] to-[#139488] p-1.5 shadow-xl sm:w-[66%] sm:rounded-[22px] sm:p-3 sm:shadow-2xl">
    <svg viewBox={`0 0 ${n} ${n}`} className="block w-full rounded-[6px] bg-[#f7f2e8] sm:rounded-[14px]">
      {col.map((k, i) => (k ? <rect key={`t${i}`} x={i % n} y={Math.floor(i / n)} width={1} height={1} fill={LINK_COLORS[(k - 1) % LINK_COLORS.length].fill} opacity={0.22} /> : null))}
      {b.answer.map((v, e) => {
        if (!v) return null;
        const [x, y] = edgeCells(n, e);
        return <line key={e} x1={(x % n) + 0.5} y1={Math.floor(x / n) + 0.5} x2={(y % n) + 0.5} y2={Math.floor(y / n) + 0.5} stroke={LINK_COLORS[(col[x] - 1 + LINK_COLORS.length) % LINK_COLORS.length].fill} strokeWidth={0.3} strokeLinecap="round" />;
      })}
      {b.ends.map((k, i) => (k ? <ColorStone key={`s${i}`} id="clp" k={k} cx={(i % n) + 0.5} cy={Math.floor(i / n) + 0.5} r={0.35} mood="happy" /> : null))}
    </svg>
  </div>;
}

/** Home card art: a 5×5 마방진 one swap from done, the two culprit tiles lit and every other line ✓ at 65. */
export function MagicSwapPreview() {
  const b = buildBoard('magicswap', 5, 20271123);
  if (b.kind !== 'magicswap') return null;
  const n = 5;
  const [a, c] = b.swaps[0];
  const cells = b.answer.slice();
  [cells[a], cells[c]] = [cells[c], cells[a]];
  const W = n + 0.9;
  const rowOk = (r: number) => cells.slice(r * n, r * n + n).reduce((x, y) => x + y, 0) === 65;
  const colOk = (k: number) => Array.from({ length: n }, (_, r) => cells[r * n + k]).reduce((x, y) => x + y, 0) === 65;
  return <div className="w-full rotate-[-2deg] rounded-xl bg-gradient-to-br from-[#f59ae8] to-[#a8279c] p-1.5 shadow-xl sm:w-[66%] sm:rounded-[22px] sm:p-3 sm:shadow-2xl">
    <svg viewBox={`-0.1 -0.1 ${W + 0.1} ${W + 0.1}`} className="block w-full rounded-[6px] bg-[#1c1420] sm:rounded-[14px]">
      {cells.map((v, i) => {
        const x = i % n, y = Math.floor(i / n), hot = i === a || i === c;
        return <g key={i}>
          <rect x={x + 0.06} y={y + 0.06} width={0.88} height={0.88} rx={0.14} fill={hot ? '#e45bd6' : '#ffffff'} opacity={hot ? 1 : 0.1} />
          <text x={x + 0.5} y={y + 0.64} textAnchor="middle" fontSize={0.42} fontWeight={900} fill="#ffffff">{v}</text>
        </g>;
      })}
      {Array.from({ length: n }, (_, r) => <text key={`r${r}`} x={n + 0.45} y={r + 0.62} textAnchor="middle" fontSize={0.3} fontWeight={900} fill={rowOk(r) ? '#7ee2ae' : '#ff9a9a'}>{rowOk(r) ? '✓' : '±'}</text>)}
      {Array.from({ length: n }, (_, k) => <text key={`c${k}`} x={k + 0.5} y={n + 0.55} textAnchor="middle" fontSize={0.3} fontWeight={900} fill={colOk(k) ? '#7ee2ae' : '#ff9a9a'}>{colOk(k) ? '✓' : '±'}</text>)}
      <text x={n + 0.45} y={n + 0.55} textAnchor="middle" fontSize={0.26} fontWeight={900} fill="#f59ae8">65</text>
    </svg>
  </div>;
}

/** 블록쌓기's home art: a stepped rainbow tower (one glass cube in it) and three of its views, all ✓. */
const VS_TILE = (() => {
  const n = 4, H = 4, nn = n * n;
  const heights = [4, 3, 2, 1, 3, 2, 1, 0, 2, 1, 0, 1, 1, 0, 1, 2];
  const layer = [6, 5, 4, 3]; // indigo, sky, green, yellow from the ground up; red caps the tall corner
  const build = new Array<number>(nn * H).fill(0);
  heights.forEach((h, i) => { for (let z = 0; z < h; z++) build[z * nn + i] = z === 3 ? 1 : layer[z]; });
  build[1 * nn + 4] = GLASS; // glass in the second tower, under its top
  return { n, H, build, views: viewsOf(n, H, build) };
})();
export function BlockStackPreview() {
  const { n, H, build, views } = VS_TILE;
  const mini = (cells: number[], w: number, h: number, top: boolean) => (
    <svg viewBox={`0 0 ${w} ${h}`} className="block w-full">
      {cells.map((v, k) => {
        const x = k % w, y = top ? Math.floor(k / w) : h - 1 - Math.floor(k / w);
        return v ? <rect key={k} x={x + 0.07} y={y + 0.07} width={0.86} height={0.86} rx={0.16} fill={cubeColor(v)} /> : <circle key={k} cx={x + 0.5} cy={y + 0.5} r={0.09} fill="#ffffff" opacity={0.18} />;
      })}
    </svg>
  );
  return <div className="w-full rotate-[-2deg] rounded-xl bg-gradient-to-br from-[#b9a6ff] to-[#5b3fd6] p-1.5 shadow-xl sm:w-[66%] sm:rounded-[22px] sm:p-3 sm:shadow-2xl">
    <div className="rounded-[6px] bg-[radial-gradient(ellipse_at_50%_30%,#2a2550,#110f1f_75%)] p-1 sm:rounded-[14px] sm:p-2">
      <BlockStackPicture n={n} height={H} build={build} theta={38} phi={30} className="block w-full" />
      <div className="mt-0.5 grid grid-cols-3 gap-1 sm:gap-1.5">
        {([['top', n], ['front', H], ['right', H]] as const).map(([f, h]) => (
          <div key={f} className="relative rounded-[4px] bg-black/45 p-0.5 ring-1 ring-[#3fd47e]/50 sm:rounded-md sm:p-1">
            {mini(views[f], n, h, f === 'top')}
            <span className="absolute -right-1 -top-1 flex h-3 w-3 items-center justify-center rounded-full bg-[#3fd47e] text-[7px] font-black text-[#062012] sm:h-4 sm:w-4 sm:text-[9px]">✓</span>
          </div>
        ))}
      </div>
    </div>
  </div>;
}
