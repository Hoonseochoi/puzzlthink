import type { CSSProperties, ReactNode } from 'react';

/**
 * Animated key art for the logic puzzles: each scene is a 300×300 SVG of the board solving itself, built from the
 * one-shot classes in globals.css (.ka-pop, .ka-fade, .ka-draw) with a delay per element. KeyArtStage remounts a
 * scene every loop (src/lib/gameTheme.ts); with reduced motion every element shows its end state at once.
 * Positions are worked out once per server, not per request.
 */

export type Pt = [number, number];
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const at = (s: number, extra?: CSSProperties): CSSProperties => ({ animationDelay: `${s.toFixed(2)}s`, ...extra });
export const draw = (len: number, s: number, dur: number): CSSProperties => ({ '--len': `${Math.ceil(len)}`, '--dur': `${dur}s`, animationDelay: `${s}s` } as CSSProperties);

export function Svg({ children }: { children: ReactNode }) {
  return <svg viewBox="0 0 300 300" className="h-full w-full overflow-visible" aria-hidden>{children}</svg>;
}

/** Corner points → every unit point along the polyline. */
export function trace(corners: Pt[]): Pt[] {
  const out: Pt[] = [corners[0]];
  for (let i = 1; i < corners.length; i++) {
    let [x, y] = corners[i - 1];
    const [tx, ty] = corners[i];
    while (x !== tx || y !== ty) { x += Math.sign(tx - x); y += Math.sign(ty - y); out.push([x, y]); }
  }
  return out;
}
export const pathD = (pts: Pt[], P: (v: number) => number) => `M${pts.map(([x, y]) => `${P(x + 0.5).toFixed(1)} ${P(y + 0.5).toFixed(1)}`).join('L')}`;

// 노노그램: a heart fills in row by row, then glows ---------------------------------------------------------------------
const NG = (() => {
  const pic = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
  const n = 7, x0 = 82, step = 29;
  const runs = (line: string) => (line.match(/X+/g) ?? []).map((r) => r.length);
  const cols = range(n).map((c) => pic.map((r) => r[c]).join(''));
  const filled = range(n * n).map((i) => [i % n, Math.floor(i / n)] as Pt).filter(([x, y]) => pic[y][x] === 'X');
  return { n, x0, step, rowClues: pic.map(runs), colClues: cols.map(runs), filled };
})();

export function NonogramArt() {
  const { n, x0, step } = NG;
  const P = (v: number) => x0 + v * step;
  return (
    <Svg>
      <rect x={6} y={6} width={288} height={288} rx={22} fill="#0f2418" stroke="#2f6b45" strokeWidth={2} />
      {NG.rowClues.map((r, y) => <text key={y} x={x0 - 8} y={P(y + 0.5) + 4.5} textAnchor="end" fontSize={12.5} fontWeight={800} fill="#bdf5d0">{r.join(' ')}</text>)}
      {NG.colClues.map((c, x) => c.map((v, k) => <text key={`${x}-${k}`} x={P(x + 0.5)} y={x0 - 8 - (c.length - 1 - k) * 15} textAnchor="middle" fontSize={12.5} fontWeight={800} fill="#bdf5d0">{v}</text>))}
      {range(n + 1).map((i) => <g key={i} stroke="#ffffff" strokeOpacity={i % n === 0 ? 0.35 : 0.12}><line x1={P(i)} y1={P(0)} x2={P(i)} y2={P(n)} /><line x1={P(0)} y1={P(i)} x2={P(n)} y2={P(i)} /></g>)}
      <g className="ka-fade" style={at(3.4)}><rect x={P(0)} y={P(0)} width={n * step} height={n * step} fill="#3ddc84" opacity={0.14} filter="blur(16px)" /></g>
      {NG.filled.map(([x, y], k) => <rect key={`${x},${y}`} className="ka-pop" style={at(0.5 + k * 0.075)} x={P(x) + 2.5} y={P(y) + 2.5} width={step - 5} height={step - 5} rx={6} fill="#3ddc84" />)}
      {NG.filled.map(([x, y], k) => <circle key={`s${x},${y}`} className="ka-fade" style={at(3.5 + k * 0.02)} cx={P(x + 0.5)} cy={P(y + 0.5)} r={3.2} fill="#eafff2" fillOpacity={0.8} />)}
    </Svg>
  );
}

// 스타배틀: stones land one by one; each crosses out what it rules out --------------------------------------------------
const SB = (() => {
  const n = 6, stars: Pt[] = [[1, 0], [3, 1], [5, 2], [0, 3], [2, 4], [4, 5]];
  const region = (x: number, y: number) => {
    let best = 0, d = 99;
    stars.forEach(([sx, sy], i) => { const dd = Math.abs(sx - x) + Math.abs(sy - y) + i * 0.01; if (dd < d) { d = dd; best = i; } });
    return best;
  };
  const cells = range(n * n).map((i) => ({ x: i % n, y: Math.floor(i / n), r: region(i % n, Math.floor(i / n)) }));
  const t0 = 0.6, dt = 0.6;
  const cross = new Map<string, number>();
  stars.forEach(([sx, sy], i) => {
    for (const c of cells) {
      const k = `${c.x},${c.y}`;
      if (stars.some(([a, b]) => a === c.x && b === c.y) || cross.has(k)) continue;
      if (c.x === sx || c.y === sy || c.r === i || (Math.abs(c.x - sx) <= 1 && Math.abs(c.y - sy) <= 1)) cross.set(k, t0 + i * dt + 0.2);
    }
  });
  return { n, stars, cells, t0, dt, cross: [...cross].map(([k, s]) => ({ x: +k.split(',')[0], y: +k.split(',')[1], s })) };
})();
const SB_TINT = ['#5a3b14', '#1f4a5a', '#4a2a5a', '#2e5a2a', '#5a2a35', '#4a4a1a'];

export function StarBattleArt() {
  const step = 42, x0 = 24, P = (v: number) => x0 + v * step;
  const edge = (x: number, y: number, dx: number, dy: number) => {
    const a = SB.cells.find((c) => c.x === x && c.y === y)!, b = SB.cells.find((c) => c.x === x + dx && c.y === y + dy);
    return !b || a.r !== b.r;
  };
  return (
    <Svg>
      <defs><radialGradient id="ka-sb-stone" cx="35%" cy="30%"><stop offset="0" stopColor="#fff3c4" /><stop offset=".55" stopColor="#ffc93d" /><stop offset="1" stopColor="#b57a06" /></radialGradient></defs>
      <rect x={x0 - 8} y={x0 - 8} width={SB.n * step + 16} height={SB.n * step + 16} rx={18} fill="#17130a" />
      {SB.cells.map((c) => <rect key={`${c.x},${c.y}`} x={P(c.x) + 1} y={P(c.y) + 1} width={step - 2} height={step - 2} rx={4} fill={SB_TINT[c.r]} />)}
      {SB.cells.map((c) => <g key={`b${c.x},${c.y}`} stroke="#ffd76a" strokeWidth={3} strokeLinecap="round">
        {edge(c.x, c.y, 1, 0) && <line x1={P(c.x + 1)} y1={P(c.y)} x2={P(c.x + 1)} y2={P(c.y + 1)} />}
        {edge(c.x, c.y, 0, 1) && <line x1={P(c.x)} y1={P(c.y + 1)} x2={P(c.x + 1)} y2={P(c.y + 1)} />}
        {c.x === 0 && <line x1={P(0)} y1={P(c.y)} x2={P(0)} y2={P(c.y + 1)} />}
        {c.y === 0 && <line x1={P(c.x)} y1={P(0)} x2={P(c.x + 1)} y2={P(0)} />}
      </g>)}
      {SB.cross.map((c) => <g key={`x${c.x},${c.y}`} className="ka-fade" style={at(c.s)} stroke="#ffffff" strokeOpacity={0.35} strokeWidth={2.5} strokeLinecap="round">
        <line x1={P(c.x + 0.4)} y1={P(c.y + 0.4)} x2={P(c.x + 0.6)} y2={P(c.y + 0.6)} /><line x1={P(c.x + 0.6)} y1={P(c.y + 0.4)} x2={P(c.x + 0.4)} y2={P(c.y + 0.6)} />
      </g>)}
      {SB.stars.map(([x, y], i) => <g key={i} className="ka-pop" style={at(SB.t0 + i * SB.dt)}>
        <circle cx={P(x + 0.5)} cy={P(y + 0.5) + 2} r={15} fill="#000" opacity={0.35} />
        <circle cx={P(x + 0.5)} cy={P(y + 0.5)} r={15} fill="url(#ka-sb-stone)" />
      </g>)}
    </Svg>
  );
}

// 비나이로: the givens are there, the rest of the stones settle in ---------------------------------------------------
const BN = (() => {
  const v = [[0, 1, 0, 1, 0, 1], [1, 0, 1, 1, 0, 0], [1, 1, 0, 0, 1, 0], [0, 0, 1, 1, 0, 1], [1, 0, 1, 0, 1, 0], [0, 1, 0, 0, 1, 1]];
  const cells = range(36).map((i) => ({ x: i % 6, y: Math.floor(i / 6), v: v[Math.floor(i / 6)][i % 6], g: ((Math.floor(i / 6)) * 5 + (i % 6) * 3) % 4 === 0 }));
  let k = 0;
  return cells.map((c) => ({ ...c, s: c.g ? 0 : 0.5 + (k++) * 0.12 }));
})();

export function BinairoArt() {
  const n = 6, step = 42, x0 = 24, P = (v: number) => x0 + v * step;
  const cells = BN;
  return (
    <Svg>
      <defs>
        <radialGradient id="ka-bn-b" cx="35%" cy="30%"><stop offset="0" stopColor="#5b5f6b" /><stop offset="1" stopColor="#0c0d10" /></radialGradient>
        <radialGradient id="ka-bn-w" cx="35%" cy="30%"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#c9c4b6" /></radialGradient>
      </defs>
      <rect x={x0 - 8} y={x0 - 8} width={n * step + 16} height={n * step + 16} rx={18} fill="#173a7a" />
      {cells.map((c) => <rect key={`${c.x},${c.y}`} x={P(c.x) + 1.5} y={P(c.y) + 1.5} width={step - 3} height={step - 3} rx={6} fill="#2563d8" opacity={0.55} />)}
      {cells.map((c) => {
        const g = c.g;
        const stone = <><circle cx={P(c.x + 0.5)} cy={P(c.y + 0.5) + 2} r={15} fill="#000" opacity={0.3} /><circle cx={P(c.x + 0.5)} cy={P(c.y + 0.5)} r={15} fill={c.v ? 'url(#ka-bn-b)' : 'url(#ka-bn-w)'} />{g && <circle cx={P(c.x + 0.5)} cy={P(c.y + 0.5)} r={4} fill={c.v ? '#8fb4ff' : '#2563d8'} />}</>;
        return g ? <g key={`${c.x},${c.y}`}>{stone}</g> : <g key={`${c.x},${c.y}`} className="ka-pop" style={at(c.s)}>{stone}</g>;
      })}
    </Svg>
  );
}

// 컬러 잇기: four colours join their pairs until no cell is empty ---------------------------------------------------
const CL = [
  { color: '#ff5d6c', pts: trace([[0, 0], [4, 0]]) },
  { color: '#4aa3ff', pts: trace([[0, 1], [4, 1], [4, 4]]) },
  { color: '#3ddc84', pts: trace([[0, 2], [3, 2], [3, 4]]) },
  { color: '#ffc83d', pts: trace([[0, 3], [2, 3], [2, 4], [0, 4]]) },
].reduce<{ color: string; pts: Pt[]; s: number; dur: number }[]>((out, l) => {
  const prev = out[out.length - 1];
  const s = prev ? prev.s + prev.dur + 0.15 : 0.5;
  return [...out, { ...l, s, dur: 0.18 * (l.pts.length - 1) + 0.2 }];
}, []);
const CL_DONE = CL[CL.length - 1].s + CL[CL.length - 1].dur;

export function ColorLinkArt() {
  const n = 5, step = 52, x0 = 20, P = (v: number) => x0 + v * step;
  return (
    <Svg>
      <rect x={x0 - 8} y={x0 - 8} width={n * step + 16} height={n * step + 16} rx={20} fill="#0f2a28" />
      {range(n * n).map((i) => <rect key={i} x={P(i % n) + 2} y={P(Math.floor(i / n)) + 2} width={step - 4} height={step - 4} rx={9} fill="#ffffff" opacity={0.06} />)}
      {CL.map((l) => l.pts.map(([x, y]) => <rect key={`${l.color}${x},${y}`} className="ka-fade" style={at(CL_DONE + 0.1)} x={P(x) + 2} y={P(y) + 2} width={step - 4} height={step - 4} rx={9} fill={l.color} fillOpacity={0.2} />))}
      {CL.map((l) => <path key={l.color} className="ka-draw" style={draw((l.pts.length - 1) * step, l.s, l.dur)} d={pathD(l.pts, P)} fill="none" stroke={l.color} strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" />)}
      {CL.map((l) => [l.pts[0], l.pts[l.pts.length - 1]].map(([x, y]) => <g key={`${l.color}${x},${y}`}>
        <circle cx={P(x + 0.5)} cy={P(y + 0.5)} r={18} fill={l.color} stroke="#ffffff" strokeWidth={3} />
        <circle cx={P(x + 0.5) - 5} cy={P(y + 0.5) - 2} r={2.6} fill="#fff" /><circle cx={P(x + 0.5) + 5} cy={P(y + 0.5) - 2} r={2.6} fill="#fff" />
      </g>))}
    </Svg>
  );
}

// 한붓길: one line from 1 through every cell, passing the numbers in order ------------------------------------------
const OS = trace([[0, 0], [4, 0], [4, 4], [0, 4], [0, 1], [3, 1], [3, 3], [1, 3], [1, 2], [2, 2]]);

export function OneStrokeArt() {
  const n = 5, step = 52, x0 = 20, P = (v: number) => x0 + v * step;
  const marks = [0, 6, 12, 18, 24];
  return (
    <Svg>
      <rect x={x0 - 8} y={x0 - 8} width={n * step + 16} height={n * step + 16} rx={20} fill="#2a1606" />
      {range(n * n).map((i) => <rect key={i} x={P(i % n) + 2} y={P(Math.floor(i / n)) + 2} width={step - 4} height={step - 4} rx={9} fill="#ffffff" opacity={0.07} />)}
      {OS.map(([x, y], i) => <rect key={`v${x},${y}`} className="ka-fade" style={at(0.5 + i * 0.16)} x={P(x) + 2} y={P(y) + 2} width={step - 4} height={step - 4} rx={9} fill="#ff8a2b" fillOpacity={0.18} />)}
      <path className="ka-draw" style={draw((OS.length - 1) * step, 0.5, (OS.length - 1) * 0.16)} d={pathD(OS, P)} fill="none" stroke="#ffb36b" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
      {marks.map((m, i) => { const [x, y] = OS[m]; return <g key={m}>
        <circle cx={P(x + 0.5)} cy={P(y + 0.5)} r={17} fill="#ff8a2b" stroke="#fff1e0" strokeWidth={3} />
        <text x={P(x + 0.5)} y={P(y + 0.5) + 6.5} textAnchor="middle" fontSize={18} fontWeight={900} fill="#fff">{i + 1}</text>
      </g>; })}
    </Svg>
  );
}

// 마슈: a loop through every pearl, straight through white and turning on black -----------------------------------------
const MS = { loop: trace([[0, 0], [3, 0], [3, 1], [5, 1], [5, 5], [2, 5], [2, 3], [0, 3], [0, 0]]), black: [[0, 0], [5, 5], [2, 3]] as Pt[], white: [[1, 0], [4, 1], [0, 2], [3, 5]] as Pt[] };

export function MasyuArt() {
  const n = 6, step = 42, x0 = 24, P = (v: number) => x0 + v * step;
  return (
    <Svg>
      <rect x={x0 - 8} y={x0 - 8} width={n * step + 16} height={n * step + 16} rx={18} fill="#2a0d12" />
      {range(n + 1).map((i) => <g key={i} stroke="#ff8a96" strokeOpacity={0.16}><line x1={P(i)} y1={P(0)} x2={P(i)} y2={P(n)} /><line x1={P(0)} y1={P(i)} x2={P(n)} y2={P(i)} /></g>)}
      <path className="ka-draw" style={draw((MS.loop.length - 1) * step, 0.6, 4)} d={`${pathD(MS.loop, P)}Z`} fill="none" stroke="#ff6b78" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" opacity={0.35} filter="blur(4px)" />
      <path className="ka-draw" style={draw((MS.loop.length - 1) * step, 0.6, 4)} d={`${pathD(MS.loop, P)}Z`} fill="none" stroke="#ffc2c8" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
      {MS.black.map(([x, y]) => <circle key={`b${x},${y}`} cx={P(x + 0.5)} cy={P(y + 0.5)} r={13} fill="#121215" stroke="#ff8a96" strokeWidth={2.5} />)}
      {MS.white.map(([x, y]) => <circle key={`w${x},${y}`} cx={P(x + 0.5)} cy={P(y + 0.5)} r={13} fill="#fbf7f2" stroke="#d92f45" strokeWidth={2.5} />)}
    </Svg>
  );
}

// 스도쿠 (light): the blanks fill in box by box -----------------------------------------------------------------------
const SD = (() => {
  const v = (r: number, c: number) => ((r * 3 + Math.floor(r / 3) + c) % 9) + 1;
  const given = (r: number, c: number) => (r * 7 + c * 5 + (r % 3)) % 3 === 0;
  const box = (r: number, c: number) => Math.floor(r / 3) * 3 + Math.floor(c / 3);
  const cells = range(81).map((i) => ({ r: Math.floor(i / 9), c: i % 9, v: v(Math.floor(i / 9), i % 9), g: given(Math.floor(i / 9), i % 9) }));
  const blanks = cells.filter((x) => !x.g).sort((a, b) => box(a.r, a.c) - box(b.r, b.c) || a.r - b.r || a.c - b.c);
  return { givens: cells.filter((x) => x.g), blanks };
})();

export function SudokuArt() {
  const step = 30, x0 = 15, P = (v: number) => x0 + v * step;
  return (
    <Svg>
      <rect x={x0 - 6} y={x0 - 6} width={9 * step + 12} height={9 * step + 12} rx={14} fill="#ffffff" stroke="#17201e" strokeWidth={3} />
      {range(10).map((i) => <g key={i} stroke="#17201e" strokeWidth={i % 3 === 0 ? 2.6 : 0.8} strokeOpacity={i % 3 === 0 ? 1 : 0.35}><line x1={P(i)} y1={P(0)} x2={P(i)} y2={P(9)} /><line x1={P(0)} y1={P(i)} x2={P(9)} y2={P(i)} /></g>)}
      {SD.givens.map((x) => <text key={`${x.r},${x.c}`} x={P(x.c + 0.5)} y={P(x.r + 0.5) + 6} textAnchor="middle" fontSize={17} fontWeight={800} fill="#17201e">{x.v}</text>)}
      {SD.blanks.map((x, k) => <g key={`${x.r},${x.c}`} className="ka-pop" style={at(0.4 + k * 0.055)}>
        <rect x={P(x.c) + 1.5} y={P(x.r) + 1.5} width={step - 3} height={step - 3} rx={4} fill="#4b7bff" opacity={0.1} />
        <text x={P(x.c + 0.5)} y={P(x.r + 0.5) + 6} textAnchor="middle" fontSize={17} fontWeight={800} fill="#4b7bff">{x.v}</text>
      </g>)}
    </Svg>
  );
}

// 켄켄: numbers settle cage by cage until every cage adds up -------------------------------------------------------------
const KK = (() => {
  const v = [[1, 2, 3, 4], [3, 4, 1, 2], [2, 1, 4, 3], [4, 3, 2, 1]];
  const cages: { cells: Pt[]; label: string }[] = [
    { cells: [[0, 0], [0, 1]], label: '4+' }, { cells: [[1, 0], [2, 0]], label: '6×' }, { cells: [[3, 0], [3, 1]], label: '2÷' },
    { cells: [[1, 1], [2, 1], [2, 2]], label: '16×' }, { cells: [[0, 2], [1, 2]], label: '1−' }, { cells: [[0, 3], [1, 3]], label: '7+' },
    { cells: [[3, 2], [3, 3], [2, 3]], label: '6+' },
  ];
  const cage = (x: number, y: number) => cages.findIndex((c) => c.cells.some(([a, b]) => a === x && b === y));
  const numbers = cages.flatMap((c) => c.cells).map(([x, y], k) => ({ x, y, v: v[y][x], s: 0.5 + k * 0.22 }));
  return { cages, cage, numbers };
})();

export function KenKenArt() {
  const n = 4, step = 64, x0 = 22, P = (v: number) => x0 + v * step;
  return (
    <Svg>
      <rect x={x0 - 6} y={x0 - 6} width={n * step + 12} height={n * step + 12} rx={16} fill="#2a2408" />
      {range(n * n).map((i) => <rect key={i} x={P(i % n)} y={P(Math.floor(i / n))} width={step} height={step} fill="#fdf6d3" stroke="#c9bb7a" strokeWidth={1} />)}
      {range(n * n).map((i) => {
        const x = i % n, y = Math.floor(i / n), c = KK.cage(x, y);
        return <g key={`e${i}`} stroke="#2a2408" strokeWidth={4} strokeLinecap="square">
          {(x === n - 1 || KK.cage(x + 1, y) !== c) && <line x1={P(x + 1)} y1={P(y)} x2={P(x + 1)} y2={P(y + 1)} />}
          {(y === n - 1 || KK.cage(x, y + 1) !== c) && <line x1={P(x)} y1={P(y + 1)} x2={P(x + 1)} y2={P(y + 1)} />}
          {x === 0 && <line x1={P(0)} y1={P(y)} x2={P(0)} y2={P(y + 1)} />}
          {y === 0 && <line x1={P(x)} y1={P(0)} x2={P(x + 1)} y2={P(0)} />}
        </g>;
      })}
      {KK.cages.map((c) => { const [x, y] = c.cells[0]; return <text key={c.label + x + y} x={P(x) + 6} y={P(y) + 16} fontSize={13} fontWeight={900} fill="#7a6a14">{c.label}</text>; })}
      {KK.numbers.map((m) => <text key={`n${m.x},${m.y}`} className="ka-pop" style={at(m.s)} x={P(m.x + 0.5)} y={P(m.y + 0.5) + 13} textAnchor="middle" fontSize={34} fontWeight={900} fill="#2a2408">{m.v}</text>)}
    </Svg>
  );
}

// 누리카베: sea stones flow in around the numbered islands --------------------------------------------------------------
const NK = (() => {
  const map = ['AASBSS', 'ASSSSC', 'SSDSCC', 'ESDSSS', 'ESSSFS', 'SSGSFF'];
  const nums: Record<string, number> = { '0,0': 3, '3,0': 1, '5,1': 3, '2,2': 2, '0,3': 2, '5,5': 3, '2,5': 1 };
  const cells = range(36).map((i) => ({ x: i % 6, y: Math.floor(i / 6), sea: map[Math.floor(i / 6)][i % 6] === 'S', n: nums[`${i % 6},${Math.floor(i / 6)}`] }));
  const sea = cells.filter((c) => c.sea).map((c, k) => ({ ...c, s: 0.5 + k * 0.12 }));
  const dots = cells.filter((c) => !c.sea && !c.n);
  return { cells, sea, dots, done: 0.5 + sea.length * 0.12 };
})();

export function NurikabeArt() {
  const step = 42, x0 = 24, P = (v: number) => x0 + v * step;
  return (
    <Svg>
      <defs><radialGradient id="ka-nk-sea" cx="35%" cy="30%"><stop offset="0" stopColor="#5f6670" /><stop offset="1" stopColor="#0f1114" /></radialGradient></defs>
      <rect x={x0 - 8} y={x0 - 8} width={6 * step + 16} height={6 * step + 16} rx={18} fill="#24420f" />
      {NK.cells.map((c) => <rect key={`${c.x},${c.y}`} x={P(c.x) + 1.5} y={P(c.y) + 1.5} width={step - 3} height={step - 3} rx={6} fill="#e9f7d6" opacity={0.92} />)}
      {NK.cells.filter((c) => c.n).map((c) => <text key={`n${c.x},${c.y}`} x={P(c.x + 0.5)} y={P(c.y + 0.5) + 7.5} textAnchor="middle" fontSize={22} fontWeight={900} fill="#2f6b12">{c.n}</text>)}
      {NK.sea.map((c) => <g key={`s${c.x},${c.y}`} className="ka-pop" style={at(c.s)}><circle cx={P(c.x + 0.5)} cy={P(c.y + 0.5) + 2} r={16} fill="#000" opacity={0.25} /><circle cx={P(c.x + 0.5)} cy={P(c.y + 0.5)} r={16} fill="url(#ka-nk-sea)" /></g>)}
      {NK.dots.map((c) => <circle key={`d${c.x},${c.y}`} className="ka-pop" style={at(NK.done + 0.1)} cx={P(c.x + 0.5)} cy={P(c.y + 0.5)} r={4} fill="#4f9e22" />)}
    </Svg>
  );
}

// 라이트업: lamp stones land one by one, each lighting its row and column up to the black cells ---------------------------
const LU = (() => {
  const map = ['O2O.#.', '.....O', '.O#O.1', '#.O4O.', '...O..', 'O1..1O'];
  const n = 6, at0 = 0.5, dt = 0.42;
  const cell = (x: number, y: number) => map[y][x];
  const white = (x: number, y: number) => x >= 0 && y >= 0 && x < n && y < n && !/[#0-4]/.test(cell(x, y));
  const bulbs = range(n * n).map((i) => [i % n, Math.floor(i / n)] as Pt).filter(([x, y]) => cell(x, y) === 'O');
  // Each cell lights up once, when the first bulb that sees it lands.
  const first = new Map<string, { x: number; y: number; s: number }>();
  bulbs.forEach(([bx, by], k) => {
    const s = at0 + k * dt;
    if (!first.has(`${bx},${by}`)) first.set(`${bx},${by}`, { x: bx, y: by, s });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let x = bx + dx, y = by + dy; white(x, y); x += dx, y += dy) if (!first.has(`${x},${y}`)) first.set(`${x},${y}`, { x, y, s: s + 0.05 });
  });
  const beams = [...first.values()];
  const walls = range(n * n).map((i) => ({ x: i % n, y: Math.floor(i / n), v: cell(i % n, Math.floor(i / n)) })).filter((c) => /[#0-4]/.test(c.v));
  return { n, bulbs, beams, walls, at0, dt, done: at0 + bulbs.length * dt };
})();

export function LightUpArt() {
  const step = 44, x0 = 18, P = (v: number) => x0 + v * step;
  return (
    <Svg>
      <defs>
        <radialGradient id="ka-lu-st" cx="35%" cy="30%"><stop offset="0" stopColor="#ffffff" /><stop offset=".6" stopColor="#f3eee2" /><stop offset="1" stopColor="#bdb4a0" /></radialGradient>
        <radialGradient id="ka-lu-glow"><stop offset="0" stopColor="#ffd45e" stopOpacity=".85" /><stop offset=".6" stopColor="#ffd45e" stopOpacity=".2" /><stop offset="1" stopColor="#ffd45e" stopOpacity="0" /></radialGradient>
      </defs>
      <rect x={x0 - 8} y={x0 - 8} width={LU.n * step + 16} height={LU.n * step + 16} rx={18} fill="#0b0c12" />
      {range(LU.n * LU.n).map((i) => <rect key={`t${i}`} x={P(i % LU.n) + 1.5} y={P(Math.floor(i / LU.n)) + 1.5} width={step - 3} height={step - 3} rx={6} fill="#1f2335" />)}
      {LU.beams.map((b, k) => <rect key={`l${k}`} className="ka-fade" style={at(b.s)} x={P(b.x) + 1.5} y={P(b.y) + 1.5} width={step - 3} height={step - 3} rx={6} fill="#ffd45e" fillOpacity={0.4} />)}
      {LU.walls.map((w) => <g key={`w${w.x},${w.y}`}>
        <rect x={P(w.x) + 1.5} y={P(w.y) + 1.5} width={step - 3} height={step - 3} rx={6} fill="#07080c" stroke="#ffffff" strokeOpacity={0.08} />
        {w.v !== '#' && <text x={P(w.x + 0.5)} y={P(w.y + 0.5) + 8} textAnchor="middle" fontSize={23} fontWeight={900} fill="#f2f3f7">{w.v}</text>}
        {w.v !== '#' && <circle className="ka-fade" style={at(LU.done + 0.1)} cx={P(w.x + 0.5)} cy={P(w.y + 0.5)} r={15} fill="none" stroke="#ffd45e" strokeWidth={2.5} />}
      </g>)}
      {LU.bulbs.map(([x, y], k) => <g key={`b${x},${y}`} className="ka-pop" style={at(LU.at0 + k * LU.dt)}>
        <circle cx={P(x + 0.5)} cy={P(y + 0.5)} r={24} fill="url(#ka-lu-glow)" />
        <circle cx={P(x + 0.5)} cy={P(y + 0.5) + 2} r={14} fill="#000" opacity={0.3} />
        <circle cx={P(x + 0.5)} cy={P(y + 0.5)} r={14} fill="url(#ka-lu-st)" stroke="#9b978c" strokeWidth={0.8} />
        <rect x={P(x + 0.5) - 6} y={P(y + 0.5) - 6.5} width={3.2} height={6} rx={1.6} fill="#17201e" />
        <rect x={P(x + 0.5) + 2.8} y={P(y + 0.5) - 6.5} width={3.2} height={6} rx={1.6} fill="#17201e" />
      </g>)}
    </Svg>
  );
}

// 히토리: the repeated numbers light up, then a stone covers each ----------------------------------------------------------
const HT = (() => {
  const shade: Pt[] = [[1, 0], [4, 1], [2, 2], [0, 3], [3, 4]];
  const dup = [4, 3, 1, 2, 5];
  const cells = range(25).map((i) => {
    const x = i % 5, y = Math.floor(i / 5), k = shade.findIndex(([a, b]) => a === x && b === y);
    return { x, y, v: k >= 0 ? dup[k] : ((x + y) % 5) + 1, k };
  });
  return { cells, t0: 0.7, dt: 0.6 };
})();

export function HitoriArt() {
  const step = 52, x0 = 20, P = (v: number) => x0 + v * step;
  return (
    <Svg>
      <defs><radialGradient id="ka-ht-st" cx="35%" cy="30%"><stop offset="0" stopColor="#c58aff" /><stop offset="1" stopColor="#3a1457" /></radialGradient></defs>
      <rect x={x0 - 8} y={x0 - 8} width={5 * step + 16} height={5 * step + 16} rx={20} fill="#2a0f3d" />
      {HT.cells.map((c) => <rect key={`${c.x},${c.y}`} x={P(c.x) + 2} y={P(c.y) + 2} width={step - 4} height={step - 4} rx={9} fill="#f6ecff" />)}
      {HT.cells.filter((c) => c.k >= 0).map((c) => <rect key={`h${c.x},${c.y}`} className="ka-fade" style={at(HT.t0 + c.k * HT.dt - 0.35)} x={P(c.x) + 2} y={P(c.y) + 2} width={step - 4} height={step - 4} rx={9} fill="#ff6b8a" fillOpacity={0.45} />)}
      {HT.cells.map((c) => <text key={`t${c.x},${c.y}`} x={P(c.x + 0.5)} y={P(c.y + 0.5) + 9} textAnchor="middle" fontSize={26} fontWeight={900} fill="#3a1457">{c.v}</text>)}
      {HT.cells.filter((c) => c.k >= 0).map((c) => <g key={`s${c.x},${c.y}`} className="ka-pop" style={at(HT.t0 + c.k * HT.dt)}><circle cx={P(c.x + 0.5)} cy={P(c.y + 0.5) + 2} r={21} fill="#000" opacity={0.3} /><circle cx={P(c.x + 0.5)} cy={P(c.y + 0.5)} r={21} fill="url(#ka-ht-st)" stroke="#efc2ff" strokeWidth={2} /></g>)}
    </Svg>
  );
}

// 마방진 스왑: two rows are off by 4; the culprits trade places and every line makes 15 --------------------------------------
const MG = { grid: [[2, 3, 6], [9, 5, 1], [4, 7, 8]], off: ['−4', '', '+4'], swap: [[1, 0], [1, 2]] as Pt[], t: 1.6 };

export function MagicSwapArt() {
  const step = 74, x0 = 30, y0 = 40, P = (v: number) => x0 + v * step, Q = (v: number) => y0 + v * step;
  const isSwap = (x: number, y: number) => MG.swap.some(([a, b]) => a === x && b === y);
  return (
    <Svg>
      <rect x={x0 - 10} y={y0 - 10} width={3 * step + 20} height={3 * step + 20} rx={20} fill="#3a0f36" />
      {MG.grid.map((row, y) => row.map((v, x) => {
        const tile = <><rect x={P(x) + 4} y={Q(y) + 4} width={step - 8} height={step - 8} rx={14} fill={isSwap(x, y) ? '#ffd1f6' : '#fbe9f8'} stroke={isSwap(x, y) ? '#ff5bd6' : 'none'} strokeWidth={3} /><text x={P(x + 0.5)} y={Q(y + 0.5) + 12} textAnchor="middle" fontSize={34} fontWeight={900} fill="#5a1450">{v}</text></>;
        if (!isSwap(x, y)) return <g key={`${x},${y}`}>{tile}</g>;
        const dy = (y === 0 ? 2 : -2) * step;
        return <g key={`${x},${y}`} className="ka-move" style={{ '--dx': '0px', '--dy': `${dy}px`, '--dur': '.8s', animationDelay: `${MG.t}s` } as CSSProperties}>{tile}</g>;
      }))}
      {MG.off.map((o, y) => <g key={y}>
        {o && <text className="ka-out" style={at(MG.t + 0.8)} x={P(3) + 26} y={Q(y + 0.5) + 7} textAnchor="middle" fontSize={20} fontWeight={900} fill="#ff6b8a">{o}</text>}
        <text className={o ? 'ka-pop' : undefined} style={o ? at(MG.t + 0.9) : undefined} x={P(3) + 26} y={Q(y + 0.5) + 7} textAnchor="middle" fontSize={20} fontWeight={900} fill="#7cf0a8">15</text>
      </g>)}
      {range(3).map((x) => <text key={`c${x}`} x={P(x + 0.5)} y={Q(3) + 32} textAnchor="middle" fontSize={18} fontWeight={900} fill="#7cf0a8">15</text>)}
    </Svg>
  );
}

// 2048: the bottom row slides left, two 1024s merge into 2048 --------------------------------------------------------------------------------
const M2_COLOR: Record<number, [string, string]> = { 2: ['#f6efe2', '#5a4a3a'], 4: ['#f3e3c3', '#5a4a3a'], 8: ['#f8b27a', '#fff'], 16: ['#f79466', '#fff'], 32: ['#f6765e', '#fff'], 64: ['#f5583b', '#fff'], 128: ['#7aa8ff', '#fff'], 256: ['#5b8cff', '#fff'], 512: ['#3f6dff', '#fff'], 1024: ['#c58aff', '#fff'], 2048: ['#ffcc33', '#3a2a00'] };
const M2 = { board: [[2, 0, 4, 2], [8, 16, 0, 4], [32, 64, 128, 512], [0, 0, 0, 0]], a: [0, 3] as Pt, b: [2, 3] as Pt, t: 1.2 };

const M2_STEP = 64, M2_X0 = 22, m2P = (v: number) => M2_X0 + v * M2_STEP;
function M2Tile({ v, x, y }: { v: number; x: number; y: number }) {
  return <>
    <rect x={m2P(x) + 4} y={m2P(y) + 4} width={M2_STEP - 8} height={M2_STEP - 8} rx={12} fill={M2_COLOR[v][0]} />
    <text x={m2P(x + 0.5)} y={m2P(y + 0.5) + (v >= 1000 ? 7 : 9)} textAnchor="middle" fontSize={v >= 1000 ? 19 : v >= 100 ? 22 : 26} fontWeight={900} fill={M2_COLOR[v][1]}>{v}</text>
  </>;
}

export function Merge2048Art() {
  const step = M2_STEP, x0 = M2_X0, P = m2P;
  return (
    <Svg>
      <rect x={x0 - 6} y={x0 - 6} width={4 * step + 12} height={4 * step + 12} rx={18} fill="#3a3128" />
      {range(16).map((i) => <rect key={i} x={P(i % 4) + 4} y={P(Math.floor(i / 4)) + 4} width={step - 8} height={step - 8} rx={12} fill="#5a4e42" />)}
      {M2.board.map((row, y) => row.map((v, x) => (v ? <M2Tile key={`${x},${y}`} v={v} x={x} y={y} /> : null)))}
      <g className="ka-move" style={{ '--dx': `${-2 * step}px`, '--dy': '0px', '--dur': '.35s', animationDelay: `${M2.t + 0.45}s` } as CSSProperties}><M2Tile v={256} x={3} y={3} /></g>
      <g className="ka-out" style={at(M2.t + 0.9)}><M2Tile v={1024} x={M2.a[0]} y={M2.a[1]} /></g>
      <g className="ka-out" style={at(M2.t + 0.9)}><g className="ka-move" style={{ '--dx': `${-2 * step}px`, '--dy': '0px', '--dur': '.35s', animationDelay: `${M2.t + 0.45}s` } as CSSProperties}><M2Tile v={1024} x={M2.b[0]} y={M2.b[1]} /></g></g>
      <g className="ka-fade" style={at(M2.t + 0.95)}><rect x={P(0) - 6} y={P(3) - 6} width={step + 12} height={step + 12} rx={18} fill="#ffcc33" opacity={0.45} filter="blur(10px)" /></g>
      <g className="ka-pop" style={at(M2.t + 0.9)}><M2Tile v={2048} x={0} y={3} /></g>
    </Svg>
  );
}

// 육각 슬리더링크: the loop around a blob of hexagons draws itself; each number counts its own sides on the loop ---------------
const HX = (() => {
  const size = 30, cx = 150, cy = 150, R = 2;
  const cells: { q: number; r: number }[] = [];
  for (let q = -R; q <= R; q++) for (let r = Math.max(-R, -q - R); r <= Math.min(R, -q + R); r++) cells.push({ q, r });
  const center = (q: number, r: number): Pt => [cx + size * Math.sqrt(3) * (q + r / 2), cy + size * 1.5 * r];
  const corner = ([x, y]: Pt, i: number): Pt => { const a = (Math.PI / 180) * (60 * i - 30); return [+(x + size * Math.cos(a)).toFixed(2), +(y + size * Math.sin(a)).toFixed(2)]; };
  const region = new Set(['0,0', '1,0', '1,-1', '0,-1', '-1,0', '-1,1', '2,-1']);
  const key = (p: Pt) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
  // side i of a pointy hexagon (corners i → i+1, from −30°) faces E, SE, SW, W, NW, NE
  const SIDE_NB = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
  const loop = new Map<string, string[]>();
  const link = (a: Pt, b: Pt) => { loop.set(key(a), [...(loop.get(key(a)) ?? []), key(b)]); loop.set(key(b), [...(loop.get(key(b)) ?? []), key(a)]); };
  const pts = new Map<string, Pt>();
  const sides = (q: number, r: number) => range(6).map((i) => ({ a: corner(center(q, r), i), b: corner(center(q, r), (i + 1) % 6), nb: `${q + SIDE_NB[i][0]},${r + SIDE_NB[i][1]}` }));
  for (const c of cells) if (region.has(`${c.q},${c.r}`)) for (const s of sides(c.q, c.r)) if (!region.has(s.nb)) { link(s.a, s.b); pts.set(key(s.a), s.a); pts.set(key(s.b), s.b); }
  const start = [...loop.keys()][0];
  const order = [start];
  let prev = '', cur = start;
  for (;;) { const next = loop.get(cur)!.find((k) => k !== prev)!; if (next === start) break; order.push(next); prev = cur; cur = next; }
  const onLoop = (a: Pt, b: Pt) => loop.get(key(a))?.includes(key(b)) ?? false;
  const hidden = new Set(['-2,2', '2,0', '0,2', '-1,-1', '1,1']);
  return {
    hexes: cells.map((c) => {
      const ct = center(c.q, c.r);
      return { k: `${c.q},${c.r}`, ct, poly: range(6).map((i) => corner(ct, i).join(',')).join(' '), clue: hidden.has(`${c.q},${c.r}`) ? null : sides(c.q, c.r).filter((s) => onLoop(s.a, s.b)).length };
    }),
    d: `M${order.map((k) => pts.get(k)!.join(' ')).join('L')}Z`,
    len: order.length * size,
  };
})();

export function HexSlitherArt() {
  return (
    <Svg>
      {/* the season's colours come from SeasonHexArt */}
      {HX.hexes.map((h) => <polygon key={h.k} points={h.poly} style={{ fill: 'var(--hx-cell)', stroke: 'var(--hx-edge)' }} strokeWidth={2} strokeOpacity={0.5} />)}
      {HX.hexes.map((h) => h.clue !== null && <text key={`t${h.k}`} x={h.ct[0]} y={h.ct[1] + 8} textAnchor="middle" fontSize={22} fontWeight={900} style={{ fill: 'var(--hx-num)' }}>{h.clue}</text>)}
      <path className="ka-draw" style={{ ...draw(HX.len, 0.6, 3.6), stroke: 'var(--hx-glow)' }} d={HX.d} fill="none" strokeWidth={14} strokeLinejoin="round" opacity={0.45} filter="blur(5px)" />
      <path className="ka-draw" style={{ ...draw(HX.len, 0.6, 3.6), stroke: 'var(--hx-line)' }} d={HX.d} fill="none" strokeWidth={6} strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}

// 블록쌓기: a pile of block characters drops in, back to front, bottom to top ----------------------------------------------------
const BS = (() => {
  const a = 34, b = 19.6, h = 38, cx = 150, cy = 168;
  const cubes: [number, number, number][] = [];
  for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) cubes.push([x, y, 0]);
  cubes.push([0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1], [0, 0, 2]);
  const COLORS = ['#7d6bff', '#3fc7ff', '#3ddc84', '#ff5d6c'];
  const p = (v: Pt) => v.map((n) => n.toFixed(1)).join(',');
  return cubes.sort((u, v) => u[0] + u[1] + u[2] - (v[0] + v[1] + v[2]) || u[2] - v[2]).map(([x, y, z], i) => {
    const T: Pt = [cx + (x - y) * a, cy + (x + y) * b - (z + 1) * h];
    const at2 = (dx: number, dy: number): Pt => [T[0] + dx, T[1] + dy];
    const c = COLORS[Math.min(z + (x + y === 0 && z === 1 ? 1 : 0), 3)];
    return {
      k: `${x},${y},${z}`, c, s: 0.4 + i * 0.2, T,
      top: [at2(0, -b), at2(a, 0), at2(0, b), at2(-a, 0)].map(p).join(' '),
      left: [at2(-a, 0), at2(0, b), at2(0, b + h), at2(-a, h)].map(p).join(' '),
      right: [at2(0, b), at2(a, 0), at2(a, h), at2(0, b + h)].map(p).join(' '),
    };
  });
})();

export function BlockStackArt() {
  return (
    <Svg>
      <ellipse cx={150} cy={262} rx={110} ry={20} fill="#000" opacity={0.35} />
      {BS.map((c) => <g key={c.k} className="ka-drop" style={at(c.s)} stroke="#1b1440" strokeOpacity={0.45} strokeWidth={1.4} strokeLinejoin="round">
        <polygon points={c.top} fill={c.c} />
        <polygon points={c.top} fill="#fff" opacity={0.3} stroke="none" />
        <polygon points={c.left} fill={c.c} />
        <polygon points={c.right} fill={c.c} />
        <polygon points={c.right} fill="#000" opacity={0.22} stroke="none" />
        <circle cx={c.T[0] - 21} cy={c.T[1] + 25} r={2.6} fill="#fff" stroke="none" /><circle cx={c.T[0] - 11} cy={c.T[1] + 30.5} r={2.6} fill="#fff" stroke="none" />
        <path d={`M${c.T[0] - 19} ${c.T[1] + 34} q4 3 7 1`} stroke="#fff" strokeWidth={1.8} fill="none" strokeLinecap="round" />
      </g>)}
    </Svg>
  );
}

// 명제 바둑: five stone characters take their places, then the day's three propositions are checked: two true, one a lie -------------
const PG_STONES = [
  { mid: '#ff4d5e', hi: '#ffb3ba', lo: '#a3122a', eye: '#2a0509' }, { mid: '#3f8cff', hi: '#b8d6ff', lo: '#123c9c', eye: '#04122e' },
  { mid: '#34c463', hi: '#bff5cd', lo: '#0f6a32', eye: '#03200e' }, { mid: '#ffc23d', hi: '#fff2bf', lo: '#b07a07', eye: '#2a1d00' },
  { mid: '#a874ff', hi: '#e6d4ff', lo: '#4d1fa3', eye: '#14052e' },
];
// [colour, x, y]: the home-card board
const PG_PLACED: [number, number, number][] = [[0, 0, 0], [1, 2, 1], [2, 1, 3], [3, 3, 2], [4, 3, 0]];
function PgFace({ c, x, y, r }: { c: number; x: number; y: number; r: number }) {
  const s = PG_STONES[c];
  return <g>
    <circle cx={x} cy={y} r={r} fill={s.mid} stroke={s.lo} strokeWidth={2} />
    <ellipse cx={x - r * 0.35} cy={y - r * 0.5} rx={r * 0.28} ry={r * 0.15} fill={s.hi} opacity={0.8} transform={`rotate(-32 ${x - r * 0.35} ${y - r * 0.5})`} />
    <circle cx={x - r * 0.3} cy={y - r * 0.05} r={r * 0.11} fill={s.eye} /><circle cx={x + r * 0.3} cy={y - r * 0.05} r={r * 0.11} fill={s.eye} />
    <path d={`M${x - r * 0.22} ${y + r * 0.3}q${r * 0.22} ${r * 0.18} ${r * 0.44} 0`} stroke={s.eye} strokeWidth={2.2} fill="none" strokeLinecap="round" />
  </g>;
}
export function PropositionGoArt() {
  const B = 180, x0 = 60, y0 = 20, step = B / 4, P = (v: number) => x0 + step / 2 + v * step, Q = (v: number) => y0 + step / 2 + v * step;
  const cards: [number, boolean][] = [[0, true], [2, true], [3, false]];
  const check = (i: number) => 2.2 + i * 0.45;
  return (
    <Svg>
      <rect x={x0} y={y0} width={B} height={B} rx={16} fill="#0d0a1c" stroke="#9b7bff" strokeOpacity={0.5} strokeWidth={1.5} />
      <rect x={x0} y={y0} width={B} height={B} rx={16} fill="none" stroke="#8b5cff" strokeWidth={8} opacity={0.18} filter="blur(6px)" />
      <g stroke="#c9b6ff" strokeOpacity={0.45} strokeWidth={1.5}>{range(4).map((i) => <g key={i}><line x1={P(0)} y1={Q(i)} x2={P(3)} y2={Q(i)} /><line x1={P(i)} y1={Q(0)} x2={P(i)} y2={Q(3)} /></g>)}</g>
      {range(16).map((i) => <circle key={`n${i}`} cx={P(i % 4)} cy={Q(Math.floor(i / 4))} r={2.5} fill="#5ff0ff" opacity={0.7} />)}
      {PG_PLACED.map(([c, x, y], i) => <g key={c} className="ka-drop" style={at(0.3 + i * 0.25)}><PgFace c={c} x={P(x)} y={Q(y)} r={18} /></g>)}
      {cards.map(([c, ok], i) => {
        const cx = 60 + i * 90, cy = 240, col = ok ? '#3fd67a' : '#ff4d5e';
        return <g key={i}>
          <g className="ka-pop" style={at(1.7 + i * 0.12)}>
            <rect x={cx - 38} y={cy - 22} width={76} height={44} rx={10} fill="#1b1436" stroke="#ffffff" strokeOpacity={0.2} />
            <PgFace c={c} x={cx - 22} y={cy} r={10} />
            <rect x={cx - 6} y={cy - 8} width={36} height={5} rx={2.5} fill="#fff" opacity={0.45} /><rect x={cx - 6} y={cy + 3} width={24} height={5} rx={2.5} fill="#fff" opacity={0.25} />
          </g>
          <g className="ka-fade" style={at(check(i))}><rect x={cx - 38} y={cy - 22} width={76} height={44} rx={10} fill={col} fillOpacity={0.14} stroke={col} strokeOpacity={0.7} strokeWidth={1.5} /></g>
          <g className="ka-pop" style={at(check(i))}>
            <circle cx={cx + 36} cy={cy - 20} r={10} fill={col} />
            <path d={ok ? `M${cx + 31} ${cy - 20}l3.5 3.5 6-7` : `M${cx + 32} ${cy - 24}l8 8M${cx + 40} ${cy - 24}l-8 8`} stroke={ok ? '#06231a' : '#fff'} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>;
      })}
    </Svg>
  );
}

// 수식의 탑: the 5 moves onto the left stack, and the tower reads 5 × 2 + 3 = 13 ---------------------------------------------------
type TwBlock = { n: number; op: string };
const TW_STACKS: TwBlock[][] = [[{ n: 3, op: '+' }, { n: 2, op: '×' }], [{ n: 8, op: '' }, { n: 4, op: '−' }, { n: 2, op: '÷' }], [{ n: 6, op: '' }, { n: 7, op: '+' }], [{ n: 1, op: '−' }]];
function TwChip({ b, x, y, w, win }: { b: TwBlock; x: number; y: number; w: number; win?: boolean }) {
  const plain = b.op === '';
  return <g>
    <rect x={x} y={y} width={w} height={34} rx={8} fill={plain ? '#f08c5a' : '#30344a'} stroke={win ? '#7ee2ae' : '#000'} strokeOpacity={win ? 1 : 0.3} strokeWidth={win ? 2 : 1} />
    <rect x={x} y={y + 28} width={w} height={6} rx={3} fill="#000" opacity={0.25} />
    <text x={x + w / 2} y={y + 23} textAnchor="middle" fontSize={18} fontWeight={900} fill={plain ? '#200d03' : '#fff'} fontFamily="ui-monospace, Menlo, monospace">{b.op}{b.n}</text>
  </g>;
}
export function EquationTowerArt() {
  const w = 54, gap = 10, x0 = (300 - 4 * w - 3 * gap) / 2, base = 236, X = (s: number) => x0 + s * (w + gap), Y = (k: number) => base - (k + 1) * 38;
  const lift = 1, land = 2;
  return (
    <Svg>
      <rect x={16} y={16} width={268} height={268} rx={22} fill="#170d09" />
      <circle cx={150} cy={110} r={110} fill="#5a3322" opacity={0.7} filter="blur(24px)" />
      <rect x={x0 - 8} y={base + 4} width={4 * w + 3 * gap + 16} height={8} rx={4} fill="#3a2418" />
      {TW_STACKS.map((st, s) => st.map((b, k) => <g key={`${s}-${k}`} className="ka-pop" style={at(0.2 + (s + k) * 0.08)}><TwChip b={b} x={X(s)} y={Y(k)} w={w} /></g>))}
      {/* the 5 sits on the last stack, rises, slides across and lands on the left tower */}
      <g className="ka-pop" style={at(0.6)}><g className="ka-move" style={{ '--dx': `${X(0) - X(3)}px`, '--dy': `${Y(2) - Y(1)}px`, '--dur': '0.9s', animationDelay: `${lift}s` } as CSSProperties}><TwChip b={{ n: 5, op: '' }} x={X(3)} y={Y(1)} w={w} /></g></g>
      <rect className="ka-pop" style={at(land + 0.1)} x={X(0) - 5} y={Y(2) - 5} width={w + 10} height={3 * 38 + 6} rx={10} fill="#2fbf71" fillOpacity={0.15} stroke="#7ee2ae" strokeWidth={2.5} />
      <g className="ka-pop" style={at(land + 0.4)}><rect x={96} y={36} width={108} height={28} rx={14} fill="#f08c5a" /><text x={150} y={56} textAnchor="middle" fontSize={15} fontWeight={900} fill="#200d03" fontFamily="ui-monospace, Menlo, monospace">5×2+3 = 13</text></g>
    </Svg>
  );
}
