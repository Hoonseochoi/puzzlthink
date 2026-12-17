import { STAR_TINTS } from '@/lib/starbattle';
import { ColorStone, LINK_COLORS } from './ColorStone';
import { StoneDefs, StoneFace } from './StoneFace';
import { NumberStone } from './NuriStone';

/** [r1, c1, r2, c2]: a line between two neighbouring cell centers. */
export type Seg = [number, number, number, number];
export type MasyuFigure = { kind: 'masyu'; rows: number; cols: number; pearls: [number, number, 'b' | 'w'][]; lines?: Seg[]; fresh?: Seg[]; crosses?: Seg[] };
/** One nonogram line: `cells` like "..##x..", `fresh` = indices decided in this step. */
export type NonoFigure = { kind: 'nono'; clue: number[]; cells: string; fresh?: number[] };
/**
 * A small 스타배틀 board: `regions` rows of letters (a = first tint), stones and ✕ as [row, col];
 * `fresh` ✕ marks are the ones this step decides (drawn in gold). `star` draws ★ in place of stones (퍼즐 크라임's 밤하늘).
 */
export type StarFigure = { kind: 'star'; regions: string[]; stones?: [number, number][]; crosses?: [number, number][]; fresh?: [number, number][]; plain?: boolean; star?: boolean };
/** 비나이로: rows of 'b' / 'w' / '.', `fresh` = cells this step decides, signs as [[r,c],[r,c],same]. */
export type BinFigure = { kind: 'bin'; rows: string[]; fresh?: [number, number][]; signs?: [[number, number], [number, number], boolean][] };
/** 한붓길: a small board with numbered stones, the line so far and the segments this step decides (gold). */
export type PathFigure = { kind: 'path'; rows: number; cols: number; numbers: [number, number, number][]; lines?: Seg[]; fresh?: Seg[]; crosses?: Seg[] };
/** 컬러 잇기: coloured stone pairs, coloured lines, and the segments this step decides. */
export type LinkFigure = { kind: 'link'; rows: number; cols: number; ends: [number, number, number][]; lines?: [Seg, number][]; fresh?: [Seg, number][]; crosses?: Seg[] };
/**
 * 누리카베: rows of '#' (stone, sea), '.' (dot, land), '_' (open) and digits (a numbered island; 'a' = 10, 'b' = 11 …).
 * `fresh` = cells this step decides (gold), `bad` = cells that break a rule (red ring).
 */
export type NuriFigure = { kind: 'nuri'; rows: string[]; fresh?: [number, number][]; bad?: [number, number][] };
/**
 * 히토리: `nums` rows of digits; `marks` rows of '#' (stone), 'o' (ring, kept) and '.' (open), same shape.
 * `fresh` = cells this step decides (gold), `bad` = cells that break a rule (red ring), `dup` = numbers still repeated.
 */
export type HitoriFigure = { kind: 'hitori'; nums: string[]; marks: string[]; fresh?: [number, number][]; bad?: [number, number][]; dup?: [number, number][] };
/**
 * 켄켄: `cages` with their cells and label (the first cell gets the label); `values` rows of digits or '.' (empty);
 * `notes` small candidates [r, c, digits]; `fresh` = cells this step decides (gold), `bad` = cells that break a rule.
 */
export type KenFigure = { kind: 'ken'; rows: number; cols: number; cages: { cells: [number, number][]; label: string }[]; values?: string[]; notes?: [number, number, string][]; fresh?: [number, number][]; bad?: [number, number][] };
/**
 * 육각 슬리더링크: a patch of hexagons in axial coordinates [q, r, clue?] (clue -1 or missing = none). Sides are
 * [cell index, side k], side 0 = upper right, then clockwise (1 right, 2 lower right, 3 lower left, 4 left, 5 upper left).
 * `lines` / `crosses` are already drawn, `fresh` / `freshCrosses` are what this step decides (gold), `bad` lines break a
 * rule (red). `ins` / `outs` shade cells inside / outside the loop, `freshCells` ring cells this step decides, `rim` sides
 * are the board's edge (a pine frame; beyond it is always outside).
 */
export type HexSide = [number, number];
export type HexFigure = {
  kind: 'hex'; cells: [number, number, number?][]; lines?: HexSide[]; crosses?: HexSide[]; fresh?: HexSide[]; freshCrosses?: HexSide[];
  bad?: HexSide[]; ins?: number[]; outs?: number[]; freshCells?: number[]; rim?: HexSide[];
};
/**
 * 라이트업: rows of '.' (white), '#' (black, no number), '0'–'4' (numbered black), 'o' (bulb) and 'x' (dot: no bulb here).
 * Light is worked out from the bulbs (a bulb shines along its row and column until a black cell); two bulbs that see each
 * other frown in red. A number with exactly its bulbs gets a lamp ring. `fresh` = cells this step decides (gold frame).
 */
export type LightFigure = { kind: 'light'; rows: string[]; fresh?: [number, number][] };
export type Figure = LightFigure | HexFigure | MasyuFigure | NonoFigure | StarFigure | BinFigure | PathFigure | LinkFigure | NuriFigure | HitoriFigure | KenFigure;

const cross = (s: Seg, color: string, key: string) => {
  const cx = (s[1] + s[3]) / 2 + 0.5, cy = (s[0] + s[2]) / 2 + 0.5, d = 0.09;
  return <path key={key} d={`M${cx - d} ${cy - d}L${cx + d} ${cy + d}M${cx + d} ${cy - d}L${cx - d} ${cy + d}`} stroke={color} strokeWidth={0.05} strokeLinecap="round" />;
};
const segLine = (s: Seg, color: string, key: string, w: number) => <line key={key} x1={s[1] + 0.5} y1={s[0] + 0.5} x2={s[3] + 0.5} y2={s[2] + 0.5} stroke={color} strokeWidth={w} strokeLinecap="round" />;
const paper = (rows: number, cols: number) => <>
  {Array.from({ length: cols - 1 }, (_, i) => <line key={`v${i}`} x1={i + 1} y1={0} x2={i + 1} y2={rows} stroke="#e6dccb" strokeWidth={0.02} />)}
  {Array.from({ length: rows - 1 }, (_, i) => <line key={`h${i}`} x1={0} y1={i + 1} x2={cols} y2={i + 1} stroke="#e6dccb" strokeWidth={0.02} />)}
</>;

function NuriDiagram({ fig, label, id }: { fig: NuriFigure; label: string; id: string }) {
  const rows = fig.rows.length, cols = fig.rows[0].length, prefix = `lgn-${id}`;
  const fresh = new Set((fig.fresh ?? []).map(([r, c]) => `${r}-${c}`));
  const bad = new Set((fig.bad ?? []).map(([r, c]) => `${r}-${c}`));
  const num = (ch: string) => (/[1-9]/.test(ch) ? Number(ch) : /[a-z]/.test(ch) ? ch.charCodeAt(0) - 87 : 0);
  return (
    <svg viewBox={`-0.05 -0.05 ${cols + 0.1} ${rows + 0.1}`} role="img" aria-label={label} className="block w-full rounded-[12px]" style={{ background: '#22301c' }}>
      <StoneDefs prefix={prefix} />
      {fig.rows.flatMap((line, r) => [...line].map((ch, c) => {
        const k = `${r}-${c}`, cx = c + 0.5, cy = r + 0.5, v = num(ch);
        return (
          <g key={k}>
            <rect x={c + 0.03} y={r + 0.03} width={0.94} height={0.94} rx={0.12} fill={fresh.has(k) ? '#f2c75a' : ch === '#' ? '#2f3f27' : (r + c) % 2 ? '#e6eed6' : '#eef3e2'} />
            {ch === '#' && <StoneFace prefix={prefix} kind="black" cx={cx} cy={cy} r={0.34} mood={bad.has(k) ? 'worried' : fresh.has(k) ? 'happy' : 'idle'} />}
            {ch === '.' && <circle cx={cx} cy={cy} r={0.1} fill="#6fae3a" />}
            {v > 0 && <NumberStone prefix={prefix} cx={cx} cy={cy} value={v} mood={bad.has(k) ? 'worried' : 'idle'} />}
          </g>
        );
      }))}
    </svg>
  );
}

function HitoriDiagram({ fig, label, id }: { fig: HitoriFigure; label: string; id: string }) {
  const rows = fig.nums.length, cols = fig.nums[0].length, prefix = `lgh-${id}`;
  const set = (list?: [number, number][]) => new Set((list ?? []).map(([r, c]) => `${r}-${c}`));
  const fresh = set(fig.fresh), bad = set(fig.bad), dup = set(fig.dup);
  return (
    <svg viewBox={`-0.05 -0.05 ${cols + 0.1} ${rows + 0.1}`} role="img" aria-label={label} className="block w-full rounded-[12px]" style={{ background: '#150f1b' }}>
      <StoneDefs prefix={prefix} />
      {fig.nums.flatMap((line, r) => [...line].map((ch, c) => {
        const k = `${r}-${c}`, cx = c + 0.5, cy = r + 0.5, v = Number(ch), m = fig.marks[r][c];
        return (
          <g key={k}>
            <rect x={c + 0.03} y={r + 0.03} width={0.94} height={0.94} rx={0.12} fill={fresh.has(k) ? '#f2c75a' : (r + c) % 2 ? '#261e2f' : '#2b2234'} />
            {m === '#' ? (
              <>
                <StoneFace prefix={prefix} kind="black" cx={cx} cy={cy} r={0.36} mood={bad.has(k) ? 'worried' : fresh.has(k) ? 'happy' : 'idle'} />
                <text x={cx} y={cy + 0.24} textAnchor="middle" fontSize={0.22} fontWeight={800} fill="#ffffff" opacity={0.4} fontFamily="ui-rounded, system-ui, sans-serif">{v}</text>
              </>
            ) : (
              <>
                <NumberStone prefix={prefix} cx={cx} cy={cy} value={v} ring="#d977ff" ink={dup.has(k) ? '#8a2fb8' : '#241a2c'} mood={bad.has(k) ? 'worried' : m === 'o' ? 'happy' : 'idle'} />
                {dup.has(k) && !bad.has(k) && <rect x={cx - 0.16} y={cy + 0.4} width={0.32} height={0.055} rx={0.03} fill="#d977ff" />}
              </>
            )}
          </g>
        );
      }))}
    </svg>
  );
}

const LAMP = '#ffd45e';
function LightDiagram({ fig, label, id }: { fig: LightFigure; label: string; id: string }) {
  const rows = fig.rows.length, cols = fig.rows[0].length, prefix = `lgl-${id}`;
  const at = (r: number, c: number) => fig.rows[r]?.[c];
  const white = (ch?: string) => ch === '.' || ch === 'o' || ch === 'x';
  // Lit cells; bulbs that see each other (clash) and the light between them (redLight).
  const lit = new Set<string>(), clash = new Set<string>(), redLight = new Set<string>();
  fig.rows.forEach((line, r) => [...line].forEach((ch, c) => {
    if (ch !== 'o') return;
    lit.add(`${r}-${c}`);
    for (const [dr, dc] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const path: string[] = [];
      for (let y = r + dr, x = c + dc; white(at(y, x)); y += dr, x += dc) {
        const k = `${y}-${x}`;
        lit.add(k);
        path.push(k);
        if (at(y, x) === 'o') { clash.add(`${r}-${c}`); clash.add(k); path.forEach((p) => redLight.add(p)); redLight.add(`${r}-${c}`); }
      }
    }
  }));
  const fresh = new Set((fig.fresh ?? []).map(([r, c]) => `${r}-${c}`));
  const bulbsNext = (r: number, c: number) => [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([y, x]) => at(y, x) === 'o').length;
  return (
    <svg viewBox={`-0.06 -0.06 ${cols + 0.12} ${rows + 0.12}`} role="img" aria-label={label} className="block w-full rounded-[12px]" style={{ background: '#0b0c12' }}>
      <StoneDefs prefix={prefix} />
      <defs>
        <radialGradient id={`${prefix}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={LAMP} stopOpacity={0.75} />
          <stop offset="55%" stopColor={LAMP} stopOpacity={0.22} />
          <stop offset="100%" stopColor={LAMP} stopOpacity={0} />
        </radialGradient>
      </defs>
      {fig.rows.flatMap((line, r) => [...line].map((ch, c) => {
        const k = `${r}-${c}`;
        if (!white(ch)) return <rect key={`c${k}`} x={c} y={r} width={1} height={1} fill="#07080c" />;
        const red = redLight.has(k);
        return (
          <g key={`c${k}`}>
            <rect x={c} y={r} width={1} height={1} fill={(r + c) % 2 ? '#191c2b' : '#1c2030'} />
            {lit.has(k) && <rect x={c} y={r} width={1} height={1} fill={red ? '#ff4d5e' : LAMP} opacity={red ? 0.36 : 0.32} />}
          </g>
        );
      }))}
      {Array.from({ length: cols - 1 }, (_, i) => <line key={`v${i}`} x1={i + 1} y1={0} x2={i + 1} y2={rows} stroke="rgba(0,0,0,.4)" strokeWidth={0.025} />)}
      {Array.from({ length: rows - 1 }, (_, i) => <line key={`h${i}`} x1={0} y1={i + 1} x2={cols} y2={i + 1} stroke="rgba(0,0,0,.4)" strokeWidth={0.025} />)}
      {fig.rows.flatMap((line, r) => [...line].map((ch, c) => {
        const k = `${r}-${c}`, cx = c + 0.5, cy = r + 0.5;
        if (white(ch)) return null;
        const v = /[0-4]/.test(ch) ? Number(ch) : -1, full = v >= 0 && bulbsNext(r, c) === v, over = v >= 0 && bulbsNext(r, c) > v;
        return (
          <g key={`w${k}`}>
            <rect x={c + 0.06} y={r + 0.06} width={0.88} height={0.88} rx={0.12} fill="#14161e" stroke="rgba(255,255,255,.07)" strokeWidth={0.03} />
            {v >= 0 && <>
              {(full || over) && <circle cx={cx} cy={cy} r={0.34} fill="none" stroke={over ? '#ff4d5e' : LAMP} strokeWidth={0.05} opacity={0.95} />}
              <text x={cx} y={cy + 0.15} textAnchor="middle" fontSize={0.44} fontWeight={900} fill={over ? '#ff4d5e' : full ? LAMP : '#f2f3f7'} fontFamily="ui-rounded, system-ui, sans-serif">{v}</text>
            </>}
          </g>
        );
      }))}
      {fig.rows.flatMap((line, r) => [...line].map((ch, c) => {
        const k = `${r}-${c}`, cx = c + 0.5, cy = r + 0.5;
        return (
          <g key={`m${k}`}>
            {fresh.has(k) && <rect x={c + 0.07} y={r + 0.07} width={0.86} height={0.86} rx={0.14} fill="none" stroke="#f2b630" strokeWidth={0.07} />}
            {ch === 'x' && <circle cx={cx} cy={cy} r={0.08} fill={fresh.has(k) ? '#f2b630' : 'rgba(255,255,255,.55)'} />}
            {ch === 'o' && <>
              <circle cx={cx} cy={cy} r={0.56} fill={`url(#${prefix}-glow)`} />
              <StoneFace prefix={prefix} kind="white" cx={cx} cy={cy} r={0.34} mood={clash.has(k) ? 'worried' : fresh.has(k) ? 'happy' : 'idle'} />
            </>}
          </g>
        );
      }))}
    </svg>
  );
}

const SQ3 = Math.sqrt(3);
function HexDiagram({ fig, label }: { fig: HexFigure; label: string }) {
  const at = fig.cells.map(([q, r]) => ({ x: SQ3 * (q + r / 2), y: 1.5 * r }));
  const corner = (i: number, k: number) => { const a = (Math.PI / 3) * k; return { x: at[i].x + Math.sin(a), y: at[i].y - Math.cos(a) }; };
  const ends = ([i, k]: HexSide) => [corner(i, k), corner(i, (k + 1) % 6)];
  const xs = at.map((p) => p.x), ys = at.map((p) => p.y), pad = 1.25;
  const x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad, w = Math.max(...xs) - Math.min(...xs) + pad * 2, h = Math.max(...ys) - Math.min(...ys) + pad * 2;
  const ins = new Set(fig.ins), outs = new Set(fig.outs), freshCells = new Set(fig.freshCells);
  const hex = (i: number, r = 1) => Array.from({ length: 6 }, (_, k) => { const a = (Math.PI / 3) * k; return `${k ? 'L' : 'M'}${(at[i].x + Math.sin(a) * r).toFixed(3)} ${(at[i].y - Math.cos(a) * r).toFixed(3)}`; }).join('') + 'Z';
  const line = (side: HexSide, color: string, width: number, key: string) => { const [a, b] = ends(side); return <line key={key} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={width} strokeLinecap="round" />; };
  const cross = (side: HexSide, color: string, key: string) => {
    const [a, b] = ends(side), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2, d = 0.13;
    return <path key={key} d={`M${cx - d} ${cy - d}L${cx + d} ${cy + d}M${cx + d} ${cy - d}L${cx - d} ${cy + d}`} stroke={color} strokeWidth={0.07} strokeLinecap="round" />;
  };
  const dots = new Map<string, { x: number; y: number }>();
  fig.cells.forEach((_, i) => { for (let k = 0; k < 6; k++) { const c = corner(i, k); dots.set(`${Math.round(c.x * 1000)},${Math.round(c.y * 1000)}`, c); } });
  return (
    <svg viewBox={`${x0} ${y0} ${w} ${h}`} role="img" aria-label={label} className="block w-full rounded-[12px]" style={{ background: '#0f2a22' }}>
      {fig.cells.map((_, i) => <path key={`c${i}`} d={hex(i)} fill={ins.has(i) ? '#ffe2a8' : outs.has(i) ? '#d6e4ee' : '#fffaf0'} stroke="#cfdcd2" strokeWidth={0.04} />)}
      {fig.cells.map((_, i) => (freshCells.has(i) ? <path key={`fc${i}`} d={hex(i, 0.8)} fill="none" stroke="#f2b630" strokeWidth={0.1} strokeLinejoin="round" /> : null))}
      {fig.rim?.map((sd, i) => line(sd, '#3f9a68', 0.34, `r${i}`))}
      {fig.crosses?.map((sd, i) => cross(sd, '#8fa3b3', `x${i}`))}
      {fig.freshCrosses?.map((sd, i) => cross(sd, '#c98a00', `fx${i}`))}
      {fig.lines?.map((sd, i) => line(sd, '#1e6b47', 0.2, `l${i}`))}
      {fig.bad?.map((sd, i) => line(sd, '#e5484d', 0.2, `b${i}`))}
      {fig.fresh?.map((sd, i) => line(sd, '#f2b630', 0.22, `f${i}`))}
      {[...dots.values()].map((d, i) => <circle key={`d${i}`} cx={d.x} cy={d.y} r={0.08} fill="#2c5747" />)}
      {fig.cells.map(([, , k], i) => (k !== undefined && k >= 0 ? <text key={`n${i}`} x={at[i].x} y={at[i].y + 0.3} textAnchor="middle" fontSize={0.85} fontWeight={900} fill="#d7263d" fontFamily="ui-rounded, system-ui, sans-serif">{k}</text> : null))}
    </svg>
  );
}

function KenDiagram({ fig, label, id }: { fig: KenFigure; label: string; id: string }) {
  const { rows, cols } = fig, prefix = `lgk-${id}`;
  const set = (list?: [number, number][]) => new Set((list ?? []).map(([r, c]) => `${r}-${c}`));
  const fresh = set(fig.fresh), bad = set(fig.bad);
  const of = new Map<string, number>();
  fig.cages.forEach((cage, k) => cage.cells.forEach(([r, c]) => of.set(`${r}-${c}`, k)));
  const walls: [number, number, number, number][] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (c < cols - 1 && of.get(`${r}-${c}`) !== of.get(`${r}-${c + 1}`)) walls.push([c + 1, r, c + 1, r + 1]);
    if (r < rows - 1 && of.get(`${r}-${c}`) !== of.get(`${r + 1}-${c}`)) walls.push([c, r + 1, c + 1, r + 1]);
  }
  return (
    <svg viewBox={`-0.06 -0.06 ${cols + 0.12} ${rows + 0.12}`} role="img" aria-label={label} className="block w-full rounded-[12px]" style={{ background: '#14130c' }}>
      <StoneDefs prefix={prefix} />
      {Array.from({ length: rows * cols }, (_, i) => {
        const r = Math.floor(i / cols), c = i % cols, k = `${r}-${c}`;
        return <rect key={`c${k}`} x={c} y={r} width={1} height={1} fill={fresh.has(k) ? '#4d4719' : (r + c) % 2 ? '#26241a' : '#2a2819'} />;
      })}
      <g stroke="#d9cd62" strokeWidth={0.06} strokeLinecap="round" opacity={0.85}>
        {walls.map(([x1, y1, x2, y2], k) => <line key={`w${k}`} x1={x1} y1={y1} x2={x2} y2={y2} />)}
      </g>
      <rect x={0} y={0} width={cols} height={rows} fill="none" stroke="#d9cd62" strokeWidth={0.1} opacity={0.9} />
      {fig.cages.map((cage, k) => {
        const [r, c] = cage.cells.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1])[0];
        return <text key={`l${k}`} x={c + 0.07} y={r + 0.26} fontSize={0.22} fontWeight={900} fill="#f2e14a" fontFamily="ui-rounded, system-ui, sans-serif">{cage.label}</text>;
      })}
      {(fig.notes ?? []).flatMap(([r, c, digits]) => [...digits].map((d, j) => (
        <text key={`n${r}-${c}-${d}`} x={c + 0.27 + (j % 3) * 0.23} y={r + 0.5 + Math.floor(j / 3) * 0.22} textAnchor="middle" fontSize={0.18} fontWeight={800} fill="rgba(255,255,255,.6)" fontFamily="ui-rounded, system-ui, sans-serif">{d}</text>
      )))}
      {(fig.values ?? []).flatMap((line, r) => [...line].map((ch, c) => {
        if (!/[1-9]/.test(ch)) return null;
        const k = `${r}-${c}`;
        return <NumberStone key={`v${k}`} prefix={prefix} cx={c + 0.5} cy={r + 0.58} r={0.31} value={Number(ch)} ring="#f2e14a" ink="#2a2400" mood={bad.has(k) ? 'worried' : fresh.has(k) ? 'happy' : 'idle'} />;
      }))}
    </svg>
  );
}

function BinDiagram({ fig, label, id }: { fig: BinFigure; label: string; id: string }) {
  const rows = fig.rows.length, cols = fig.rows[0].length, prefix = `lgb-${id}`;
  const fresh = new Set((fig.fresh ?? []).map(([r, c]) => `${r}-${c}`));
  return (
    <svg viewBox={`-0.05 -0.05 ${cols + 0.1} ${rows + 0.1}`} role="img" aria-label={label} className="block w-full rounded-[12px]" style={{ background: '#dfe8f5' }}>
      <StoneDefs prefix={prefix} />
      {fig.rows.flatMap((line, r) => [...line].map((ch, c) => (
        <g key={`${r}-${c}`}>
          <rect x={c + 0.04} y={r + 0.04} width={0.92} height={0.92} rx={0.16} fill={fresh.has(`${r}-${c}`) ? 'rgba(242,182,48,.45)' : '#f3f7fc'} />
          {ch !== '.' && <StoneFace prefix={prefix} kind={ch === 'b' ? 'black' : 'white'} cx={c + 0.5} cy={r + 0.5} r={0.33} mood={fresh.has(`${r}-${c}`) ? 'happy' : 'idle'} />}
        </g>
      )))}
      {fig.signs?.map(([[ar, ac], [br, bc], same], i) => {
        const cx = (ac + bc) / 2 + 0.5, cy = (ar + br) / 2 + 0.5;
        return <g key={`g${i}`}><circle cx={cx} cy={cy} r={0.17} fill="#ffffff" stroke="#3f8cff" strokeWidth={0.03} /><text x={cx} y={cy + 0.09} textAnchor="middle" fontSize={0.27} fontWeight={900} fill="#1b56b8">{same ? '=' : '×'}</text></g>;
      })}
    </svg>
  );
}

function PathDiagram({ fig, label }: { fig: PathFigure; label: string }) {
  const { rows, cols } = fig;
  return (
    <svg viewBox={`0 0 ${cols} ${rows}`} role="img" aria-label={label} className="block w-full rounded-[12px]" style={{ background: '#f7f2e8' }}>
      {paper(rows, cols)}
      {fig.crosses?.map((s, i) => cross(s, '#b7790a', `x${i}`))}
      {fig.lines?.map((s, i) => segLine(s, '#ff8a2b', `l${i}`, 0.2))}
      {fig.fresh?.map((s, i) => segLine(s, '#f2b630', `f${i}`, 0.22))}
      {fig.numbers.map(([r, c, k]) => <g key={`${r}-${c}`}><circle cx={c + 0.5} cy={r + 0.5} r={0.33} fill="#22242b" /><text x={c + 0.5} y={r + 0.62} textAnchor="middle" fontSize={0.34} fontWeight={900} fill="#ffffff">{k}</text></g>)}
    </svg>
  );
}

function LinkDiagram({ fig, label, id }: { fig: LinkFigure; label: string; id: string }) {
  const { rows, cols } = fig;
  const col = (k: number) => LINK_COLORS[(k - 1) % LINK_COLORS.length].fill;
  return (
    <svg viewBox={`0 0 ${cols} ${rows}`} role="img" aria-label={label} className="block w-full rounded-[12px]" style={{ background: '#f7f2e8' }}>
      {paper(rows, cols)}
      {fig.crosses?.map((s, i) => cross(s, '#b7790a', `x${i}`))}
      {fig.lines?.map(([s, k], i) => segLine(s, col(k), `l${i}`, 0.3))}
      {fig.fresh?.map(([s, k], i) => <g key={`f${i}`}>{segLine(s, '#f2b630', `fo${i}`, 0.42)}{segLine(s, col(k), `fi${i}`, 0.26)}</g>)}
      {fig.ends.map(([r, c, k]) => <ColorStone key={`${r}-${c}`} id={`lgl-${id}`} k={k} cx={c + 0.5} cy={r + 0.5} r={0.33} mood="idle" />)}
    </svg>
  );
}

function StarDiagram({ fig, label, id }: { fig: StarFigure; label: string; id: string }) {
  const rows = fig.regions.length, cols = fig.regions[0].length;
  const at = (r: number, c: number) => fig.regions[r][c];
  const prefix = `lgs-${id}`;
  const borders: string[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (c < cols - 1 && at(r, c) !== at(r, c + 1)) borders.push(`M${c + 1} ${r}V${r + 1}`);
    if (r < rows - 1 && at(r, c) !== at(r + 1, c)) borders.push(`M${c} ${r + 1}H${c + 1}`);
  }
  const x = (r: number, c: number, color: string, key: string, w = 0.07) => {
    const cx = c + 0.5, cy = r + 0.5, s = 0.15;
    return <path key={key} d={`M${cx - s} ${cy - s}L${cx + s} ${cy + s}M${cx + s} ${cy - s}L${cx - s} ${cy + s}`} stroke={color} strokeWidth={w} strokeLinecap="round" />;
  };
  return (
    <svg viewBox={`-0.06 -0.06 ${cols + 0.12} ${rows + 0.12}`} role="img" aria-label={label} className="block w-full rounded-[12px]" style={{ background: '#2a2620' }}>
      <StoneDefs prefix={prefix} />
      {fig.regions.flatMap((line, r) => [...line].map((ch, c) => <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill={fig.plain ? '#efe7d8' : STAR_TINTS[(ch.charCodeAt(0) - 97) % STAR_TINTS.length]} />))}
      {Array.from({ length: cols - 1 }, (_, i) => <line key={`v${i}`} x1={i + 1} y1={0} x2={i + 1} y2={rows} stroke="rgba(42,38,32,.16)" strokeWidth={0.02} />)}
      {Array.from({ length: rows - 1 }, (_, i) => <line key={`h${i}`} x1={0} y1={i + 1} x2={cols} y2={i + 1} stroke="rgba(42,38,32,.16)" strokeWidth={0.02} />)}
      <path d={borders.join('')} stroke="#2a2620" strokeWidth={0.075} fill="none" strokeLinecap="square" />
      {fig.crosses?.map(([r, c], i) => x(r, c, 'rgba(42,38,32,.42)', `x${i}`))}
      {fig.fresh?.map(([r, c], i) => <g key={`f${i}`}><rect x={c + 0.06} y={r + 0.06} width={0.88} height={0.88} rx={0.14} fill="rgba(242,182,48,.35)" />{x(r, c, '#b7790a', `fx${i}`, 0.09)}</g>)}
      {fig.stones?.map(([r, c]) => fig.star
        ? <text key={`s${r}-${c}`} x={c + 0.5} y={r + 0.78} textAnchor="middle" fontSize={0.8} fill="#1d2a5a">★</text>
        : <StoneFace key={`s${r}-${c}`} prefix={prefix} kind="black" cx={c + 0.5} cy={r + 0.5} r={0.33} mood="happy" />)}
    </svg>
  );
}

/** Static pictures for the guides (server-rendered): a small 마슈 / 스타배틀 board or one 노노그램 line. */
export default function LogicDiagram({ fig, label, id }: { fig: Figure; label: string; id: string }) {
  if (fig.kind === 'light') return <LightDiagram fig={fig} label={label} id={id} />;
  if (fig.kind === 'star') return <StarDiagram fig={fig} label={label} id={id} />;
  if (fig.kind === 'bin') return <BinDiagram fig={fig} label={label} id={id} />;
  if (fig.kind === 'nuri') return <NuriDiagram fig={fig} label={label} id={id} />;
  if (fig.kind === 'hitori') return <HitoriDiagram fig={fig} label={label} id={id} />;
  if (fig.kind === 'ken') return <KenDiagram fig={fig} label={label} id={id} />;
  if (fig.kind === 'hex') return <HexDiagram fig={fig} label={label} />;
  if (fig.kind === 'path') return <PathDiagram fig={fig} label={label} />;
  if (fig.kind === 'link') return <LinkDiagram fig={fig} label={label} id={id} />;
  if (fig.kind === 'nono') {
    const n = fig.cells.length;
    const left = Math.max(1, fig.clue.length) * 0.62 + 0.3;
    const W = left + n;
    return (
      <svg viewBox={`0 0 ${W} 1.2`} role="img" aria-label={label} className="block w-full rounded-[12px]" style={{ background: '#f7f2e8' }}>
        <rect x={0} y={0.1} width={left - 0.1} height={1} rx={0.18} fill="#efe7d8" />
        {fig.clue.map((v, k) => <text key={k} x={left - 0.35 - (fig.clue.length - 1 - k) * 0.62} y={0.78} textAnchor="middle" fontSize={0.48} fontWeight={800} fill="#2a2620">{v}</text>)}
        {[...fig.cells].map((ch, i) => {
          const x = left + i, fresh = fig.fresh?.includes(i);
          return <g key={i}>
            <rect x={x} y={0.1} width={1} height={1} fill={fresh ? 'rgba(63,207,106,.22)' : 'none'} stroke={i % 5 === 0 ? '#b9ab93' : '#ded3c1'} strokeWidth={0.03} />
            {ch === '#' && <rect x={x + 0.08} y={0.18} width={0.84} height={0.84} rx={0.2} fill={fresh ? '#2fae5c' : '#22242b'} />}
            {ch === 'x' && <path d={`M${x + 0.32} 0.42L${x + 0.68} 0.78M${x + 0.68} 0.42L${x + 0.32} 0.78`} stroke={fresh ? '#2fae5c' : '#b0a48f'} strokeWidth={0.07} strokeLinecap="round" />}
          </g>;
        })}
      </svg>
    );
  }
  const { rows, cols } = fig;
  const prefix = `lgd-${id}`;
  const seg = (s: Seg, color: string, key: string, w = 0.17) => <line key={key} x1={s[1] + 0.5} y1={s[0] + 0.5} x2={s[3] + 0.5} y2={s[2] + 0.5} stroke={color} strokeWidth={w} strokeLinecap="round" />;
  return (
    <svg viewBox={`0 0 ${cols} ${rows}`} role="img" aria-label={label} className="block w-full rounded-[12px]" style={{ background: '#f7f2e8' }}>
      <StoneDefs prefix={prefix} />
      {Array.from({ length: cols - 1 }, (_, i) => <line key={`v${i}`} x1={i + 1} y1={0} x2={i + 1} y2={rows} stroke="#e6dccb" strokeWidth={0.02} />)}
      {Array.from({ length: rows - 1 }, (_, i) => <line key={`h${i}`} x1={0} y1={i + 1} x2={cols} y2={i + 1} stroke="#e6dccb" strokeWidth={0.02} />)}
      {Array.from({ length: rows * cols }, (_, i) => <circle key={`d${i}`} cx={(i % cols) + 0.5} cy={Math.floor(i / cols) + 0.5} r={0.045} fill="#cfc3ae" />)}
      {fig.crosses?.map((s, i) => {
        const cx = (s[1] + s[3]) / 2 + 0.5, cy = (s[0] + s[2]) / 2 + 0.5, d = 0.09;
        return <path key={`x${i}`} d={`M${cx - d} ${cy - d}L${cx + d} ${cy + d}M${cx + d} ${cy - d}L${cx - d} ${cy + d}`} stroke="#2fae5c" strokeWidth={0.05} strokeLinecap="round" />;
      })}
      {fig.lines?.map((s, i) => seg(s, '#ff4d5e', `l${i}`))}
      {fig.fresh?.map((s, i) => seg(s, '#f2b630', `f${i}`, 0.19))}
      {fig.pearls.map(([r, c, k]) => <StoneFace key={`${r}-${c}`} prefix={prefix} kind={k === 'b' ? 'black' : 'white'} cx={c + 0.5} cy={r + 0.5} r={0.33} />)}
    </svg>
  );
}
