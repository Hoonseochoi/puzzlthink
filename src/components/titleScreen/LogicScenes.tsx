import type { CSSProperties, ReactNode } from 'react';

/**
 * Animated key art for the logic puzzles: each scene is a 300×300 SVG of the board solving itself, built from the
 * one-shot classes in globals.css (.ka-pop, .ka-fade, .ka-draw) with a delay per element. KeyArtStage remounts a
 * scene every loop (src/lib/gameTheme.ts); with reduced motion every element shows its end state at once.
 * Positions are worked out once per server, not per request.
 */

type Pt = [number, number];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const at = (s: number, extra?: CSSProperties): CSSProperties => ({ animationDelay: `${s.toFixed(2)}s`, ...extra });
const draw = (len: number, s: number, dur: number): CSSProperties => ({ '--len': `${Math.ceil(len)}`, '--dur': `${dur}s`, animationDelay: `${s}s` } as CSSProperties);

function Svg({ children }: { children: ReactNode }) {
  return <svg viewBox="0 0 300 300" className="h-full w-full overflow-visible" aria-hidden>{children}</svg>;
}

/** Corner points → every unit point along the polyline. */
function trace(corners: Pt[]): Pt[] {
  const out: Pt[] = [corners[0]];
  for (let i = 1; i < corners.length; i++) {
    let [x, y] = corners[i - 1];
    const [tx, ty] = corners[i];
    while (x !== tx || y !== ty) { x += Math.sign(tx - x); y += Math.sign(ty - y); out.push([x, y]); }
  }
  return out;
}
const pathD = (pts: Pt[], P: (v: number) => number) => `M${pts.map(([x, y]) => `${P(x + 0.5).toFixed(1)} ${P(y + 0.5).toFixed(1)}`).join('L')}`;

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
