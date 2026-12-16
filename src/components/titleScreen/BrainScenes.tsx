import { at, draw, range, Svg } from './LogicScenes';

/**
 * Animated key art for the brain and word games, built like LogicScenes.tsx: a 300×300 SVG whose elements run
 * one-shot classes from globals.css at their own delay. 미스터리 사인 shows no worked example: its rule stays secret.
 */

// 수식 시그널: three guesses get their colours, the fourth line is all green --------------------------------------------------
const SG = (() => {
  const answer = '5×9−15=30';
  const rows = ['12+3×6=30', '40−2×5=30', '6×8−18=30', answer];
  // green = right place, yellow = in the answer elsewhere, grey = not in it (each answer symbol used once)
  const marks = rows.map((row) => {
    const a = [...answer], r = [...row];
    const m = r.map((c, i) => (c === a[i] ? 'g' : ''));
    const left = a.filter((_, i) => m[i] !== 'g');
    return r.map((c, i) => {
      if (m[i]) return m[i];
      const k = left.indexOf(c);
      if (k < 0) return 'x';
      left.splice(k, 1);
      return 'y';
    });
  });
  return { rows: rows.map((r) => [...r]), marks };
})();
const SG_FILL = { g: '#2fb86a', y: '#e8b923', x: '#4a4f58' } as const;

export function EquationSignalArt() {
  const w = 28, gap = 3, x0 = (300 - 9 * w - 8 * gap) / 2, y0 = 70, rh = 40;
  const t = (r: number, c: number) => 0.3 + r * 0.75 + c * 0.05;
  return (
    <Svg>
      <rect x={x0 - 12} y={22} width={9 * w + 8 * gap + 24} height={248} rx={18} fill="#12160f" stroke="#7bdc6a" strokeOpacity={0.25} strokeWidth={2} />
      {['#2fb86a', '#e8b923', '#e0484f'].map((c, i) => <circle key={c} cx={x0 + 6 + i * 14} cy={44} r={5} fill={c} />)}
      <text x={x0 + 9 * w + 8 * gap - 4} y={50} textAnchor="end" fontSize={18} fontWeight={900} fill="#e8f37a">= ?</text>
      {SG.rows.map((row, r) => row.map((ch, c) => {
        const x = x0 + c * (w + gap), y = y0 + r * rh;
        return <g key={`${r}-${c}`} className="ka-pop" style={at(t(r, c))}>
          <rect x={x} y={y} width={w} height={w + 4} rx={6} fill={SG_FILL[SG.marks[r][c] as keyof typeof SG_FILL]} />
          <text x={x + w / 2} y={y + w / 2 + 8} textAnchor="middle" fontSize={18} fontWeight={900} fill="#fff">{ch}</text>
        </g>;
      }))}
      <rect className="ka-pop" style={at(t(3, 9) + 0.2)} x={x0 - 5} y={y0 + 3 * rh - 5} width={9 * w + 8 * gap + 10} height={w + 14} rx={9} fill="none" stroke="#7bf08a" strokeWidth={3} />
      <g className="ka-pop" style={at(t(3, 9) + 0.5)}><rect x={110} y={y0 + 4 * rh + 4} width={80} height={24} rx={12} fill="#17201e" /><text x={150} y={y0 + 4 * rh + 21} textAnchor="middle" fontSize={13} fontWeight={900} fill="#7bf08a">정답!</text></g>
    </Svg>
  );
}

// 미스터리 사인: the neon question mark lights up and the robot looks at the next sum ---------------------------------------------
export function MysterySignArt() {
  const q = 'M118 104c0-26 14-40 34-40s34 13 34 33c0 22-32 26-32 46v12';
  return (
    <Svg>
      <rect x={30} y={22} width={240} height={256} rx={18} fill="#150b18" stroke="#ff4fd8" strokeOpacity={0.25} strokeWidth={2} />
      {range(9).map((i) => <line key={i} x1={30 + i * 30} y1={22} x2={30 + i * 30} y2={278} stroke="#ff4fd8" strokeOpacity={0.06} />)}
      <path className="ka-draw" style={draw(190, 0.4, 1.2)} d={q} fill="none" stroke="#ff4fd8" strokeWidth={16} strokeLinecap="round" opacity={0.5} filter="blur(6px)" />
      <path className="ka-draw" style={draw(190, 0.4, 1.2)} d={q} fill="none" stroke="#ffd1f4" strokeWidth={6} strokeLinecap="round" />
      <g className="ka-pop" style={at(1.7)}>
        <rect x={124} y={170} width={56} height={48} rx={14} fill="#0b2a2e" stroke="#5ff2ff" strokeWidth={4} />
        <rect x={124} y={170} width={56} height={48} rx={14} fill="none" stroke="#5ff2ff" strokeWidth={10} opacity={0.3} filter="blur(4px)" />
      </g>
      <g className="ka-pop" style={at(2)}><rect x={140} y={186} width={7} height={13} rx={3.5} fill="#fff" /><rect x={157} y={186} width={7} height={13} rx={3.5} fill="#fff" /></g>
      <g className="ka-pop" style={at(2.4)}><text x={150} y={252} textAnchor="middle" fontSize={17} fontWeight={900} fill="#fff">54 ◆ 76 = <tspan fill="#ff7ae0">?</tspan></text></g>
    </Svg>
  );
}

// 결합: nine cards are dealt, three that make a set light up — "합!" ----------------------------------------------------------
const GY_SHAPE = ['circle', 'triangle', 'square'] as const;
const GY_COLOR = ['#1e90ff', '#e8343f', '#f4c21f'];
const GY_BG = ['#f2ece0', '#7d7f85', '#16171b'];
// [shape, colour, background] per card, row by row
const GY_CARDS: [number, number, number][] = [[0, 0, 0], [1, 1, 1], [2, 2, 2], [2, 2, 1], [0, 0, 2], [1, 1, 0], [1, 1, 2], [2, 2, 0], [0, 0, 1]];
// 0, 4, 8: same shape, same colour, three different backgrounds → a set
const GY_SET = [0, 4, 8];

function GyShape({ s, cx, cy, fill }: { s: number; cx: number; cy: number; fill: string }) {
  if (GY_SHAPE[s] === 'circle') return <circle cx={cx} cy={cy} r={20} fill={fill} />;
  if (GY_SHAPE[s] === 'triangle') return <path d={`M${cx} ${cy - 21}L${cx + 22} ${cy + 17}H${cx - 22}Z`} fill={fill} />;
  return <rect x={cx - 18} y={cy - 18} width={36} height={36} rx={3} fill={fill} />;
}

export function GyulhapArt() {
  const step = 74, x0 = 39, y0 = 24;
  const found = 0.3 + 9 * 0.12 + 0.6;
  return (
    <Svg>
      <rect x={x0 - 8} y={y0 - 8} width={3 * step + 16} height={3 * step + 16} rx={18} fill="#101114" />
      {GY_CARDS.map(([s, c, b], i) => {
        const x = x0 + (i % 3) * step, y = y0 + Math.floor(i / 3) * step;
        return <g key={i} className="ka-pop" style={at(0.3 + i * 0.12)}>
          <rect x={x + 3} y={y + 3} width={step - 6} height={step - 6} rx={6} fill={GY_BG[b]} />
          <GyShape s={s} cx={x + step / 2} cy={y + step / 2} fill={GY_COLOR[c]} />
        </g>;
      })}
      {GY_SET.map((i, k) => <rect key={`s${i}`} className="ka-pop" style={at(found + k * 0.25)} x={x0 + (i % 3) * step} y={y0 + Math.floor(i / 3) * step} width={step} height={step} rx={9} fill="none" stroke="#ffd23f" strokeWidth={5} />)}
      <g className="ka-pop" style={at(found + 1)}><rect x={118} y={y0 + 3 * step + 14} width={64} height={28} rx={14} fill="#17201e" stroke="#ffd23f" strokeWidth={2} /><text x={150} y={y0 + 3 * step + 33} textAnchor="middle" fontSize={16} fontWeight={900} fill="#ffd23f">합!</text></g>
    </Svg>
  );
}

// 네모 카운트: a box grows over the numbers until they add up to the target, 20 ----------------------------------------------------
const NC_GRID = [[3, 7, 1, 9, 4], [6, 2, 5, 8, 1], [4, 3, 1, 2, 7], [8, 6, 3, 9, 5], [1, 5, 7, 9, 4]];
const NC_BOX = { c: 1, r: 1, w: 2, h: 3 };
const NC_SUMS = range(NC_BOX.h).map((k) => range(k + 1).reduce((a, dr) => a + NC_GRID[NC_BOX.r + dr][NC_BOX.c] + NC_GRID[NC_BOX.r + dr][NC_BOX.c + 1], 0));

export function NemoCountArt() {
  const step = 46, x0 = 35, y0 = 58, P = (v: number) => x0 + v * step, Q = (v: number) => y0 + v * step;
  const grow = (k: number) => 1.2 + k * 0.55;
  return (
    <Svg>
      <rect x={x0 - 12} y={18} width={5 * step + 24} height={5 * step + 52} rx={18} fill="#1c2244" />
      {[0, 1, 2].map((i) => <rect key={i} x={x0 + i * 15} y={28} width={12} height={12} rx={3} fill={i < 2 ? '#ffd166' : 'none'} stroke="#ffd166" strokeWidth={1.5} />)}
      <rect x={x0 + 5 * step - 62} y={24} width={62} height={22} rx={11} fill="none" stroke="#ffd166" strokeWidth={2} />
      <circle cx={x0 + 5 * step - 48} cy={35} r={5} fill="none" stroke="#ffd166" strokeWidth={2} />
      <text x={x0 + 5 * step - 22} y={41} textAnchor="middle" fontSize={16} fontWeight={900} fill="#ffd166">20</text>
      {NC_GRID.flatMap((row, r) => row.map((v, c) => <g key={`${r}-${c}`}>
        <rect x={P(c) + 2} y={Q(r) + 2} width={step - 4} height={step - 4} rx={5} fill="#f3efe4" />
        <text x={P(c) + step / 2} y={Q(r) + step / 2 + 9} textAnchor="middle" fontSize={24} fontWeight={900} fill="#1c2244" fontFamily="Georgia, serif">{v}</text>
      </g>))}
      {range(NC_BOX.h).map((k) => <g key={k}>
        <rect className="ka-fade" style={at(grow(k))} x={P(NC_BOX.c) + 2} y={Q(NC_BOX.r + k) + 2} width={NC_BOX.w * step - 4} height={step - 4} rx={5} fill="#ffd166" fillOpacity={0.45} />
        <g className="ka-pop" style={at(grow(k))}><g className={k < NC_BOX.h - 1 ? 'ka-out' : undefined} style={k < NC_BOX.h - 1 ? at(grow(k + 1)) : undefined}>
          <rect x={132} y={24} width={40} height={22} rx={11} fill={k === NC_BOX.h - 1 ? '#ffd166' : '#2c3566'} />
          <text x={152} y={40} textAnchor="middle" fontSize={14} fontWeight={900} fill={k === NC_BOX.h - 1 ? '#1c2244' : '#fff'}>{NC_SUMS[k]}</text>
        </g></g>
      </g>)}
      <rect className="ka-pop" style={at(grow(NC_BOX.h - 1) + 0.3)} x={P(NC_BOX.c) - 1} y={Q(NC_BOX.r) - 1} width={NC_BOX.w * step + 2} height={NC_BOX.h * step + 2} rx={7} fill="none" stroke="#ffd166" strokeWidth={4} />
    </Svg>
  );
}

// 헥사곤: three hexagons in a row light up one by one until they make the target, 5 --------------------------------------------
const HG = (() => {
  const rows = [[1, 6, 3], [2, 4, 5, 6], [2, 5, 2, 1, 3], [4, 5, 3, 5], [1, 1, 3]];
  const r = 27, w = Math.sqrt(3) * r, cy0 = 60;
  const cells = rows.flatMap((row, ri) => row.map((v, ci) => {
    const cx = 150 + (ci - (row.length - 1) / 2) * w, cy = cy0 + ri * r * 1.5;
    const poly = range(6).map((k) => { const a = (Math.PI / 180) * (60 * k - 30); return `${(cx + (r - 1.5) * Math.cos(a)).toFixed(1)},${(cy + (r - 1.5) * Math.sin(a)).toFixed(1)}`; }).join(' ');
    return { k: `${ri}-${ci}`, v, cx, cy, poly, pick: ri === 4 };
  }));
  return { cells };
})();

export function HexagonArt() {
  const picks = HG.cells.filter((c) => c.pick);
  const t = (i: number) => 1.1 + i * 0.4;
  return (
    <Svg>
      <rect x={22} y={22} width={256} height={256} rx={18} fill="#161a33" />
      <g className="ka-pop" style={at(0.3)}><circle cx={252} cy={46} r={14} fill="#2a2f55" stroke="#ffd166" strokeWidth={2} /><text x={252} y={52} textAnchor="middle" fontSize={16} fontWeight={900} fill="#ffd166">5</text></g>
      {HG.cells.map((c, i) => <g key={c.k} className="ka-pop" style={at(0.2 + i * 0.03)}>
        <polygon points={c.poly} fill="#f3efe4" />
        <text x={c.cx} y={c.cy + 8} textAnchor="middle" fontSize={21} fontWeight={900} fill="#161a33" fontFamily="Georgia, serif">{c.v}</text>
      </g>)}
      {picks.map((c, i) => <g key={`p${c.k}`} className="ka-pop" style={at(t(i))}>
        <polygon points={c.poly} fill="#ffc83d" stroke="#fff3c4" strokeWidth={2} />
        <text x={c.cx} y={c.cy + 8} textAnchor="middle" fontSize={21} fontWeight={900} fill="#161a33" fontFamily="Georgia, serif">{c.v}</text>
      </g>)}
      <g className="ka-pop" style={at(t(3))}><rect x={102} y={254} width={96} height={20} rx={10} fill="#17201e" stroke="#ffc83d" strokeWidth={1.5} /><text x={150} y={268} textAnchor="middle" fontSize={12} fontWeight={900} fill="#ffc83d">1+1+3 = 5</text></g>
    </Svg>
  );
}

// 돼지 저금통: black and white coins drop into the pig, and the count on it goes up --------------------------------------------
export function PiggyBankKeyArt() {
  const coins = [0, 1, 0];
  const drop = (i: number) => 0.4 + i * 0.7;
  return (
    <Svg>
      <rect x={22} y={22} width={256} height={256} rx={18} fill="#171c3a" />
      {range(14).map((i) => <circle key={i} cx={40 + ((i * 53) % 220)} cy={36 + ((i * 37) % 200)} r={1.2} fill="#fff" opacity={0.3} />)}
      {/* pig */}
      <ellipse cx={150} cy={208} rx={70} ry={8} fill="#000" opacity={0.3} />
      <g>
        <ellipse cx={150} cy={160} rx={70} ry={48} fill="#f2c230" />
        <ellipse cx={150} cy={150} rx={58} ry={30} fill="#ffe27a" opacity={0.45} />
        <ellipse cx={219} cy={162} rx={15} ry={13} fill="#e8a91a" /><circle cx={215} cy={161} r={2.5} fill="#8a5a00" /><circle cx={223} cy={161} r={2.5} fill="#8a5a00" />
        <path d="M188 120l14-16 6 22z" fill="#e8a91a" />
        <circle cx={198} cy={142} r={4} fill="#3a2600" />
        {[110, 135, 165, 190].map((x) => <rect key={x} x={x - 7} y={196} width={14} height={18} rx={5} fill="#e0a91f" />)}
        <path d="M80 152c-16-6-14-22 0-18" stroke="#e8a91a" strokeWidth={5} fill="none" strokeLinecap="round" />
        <rect x={132} y={114} width={36} height={6} rx={3} fill="#8a5a00" />
      </g>
      {/* the count: 8 → 9 → 10 */}
      {[8, 9, 10].map((n, i) => <g key={n} className="ka-pop" style={at(i ? drop(i - 1) + 0.6 : 0.2)}><g className={i < 2 ? 'ka-out' : undefined} style={i < 2 ? at(drop(i) + 0.6) : undefined}>
        <text x={150} y={176} textAnchor="middle" fontSize={34} fontWeight={900} fill="#5a3a00" fontFamily="Georgia, serif">{n}</text>
      </g></g>)}
      {coins.slice(0, 2).map((b, i) => <g key={i} className="ka-drop" style={at(drop(i))}><g className="ka-out" style={at(drop(i) + 0.55)}>
        <circle cx={150} cy={96} r={12} fill={b ? '#f4f4f4' : '#22252e'} stroke={b ? '#fff' : '#555a66'} strokeWidth={2} />
      </g></g>)}
      <rect x={40} y={238} width={220} height={28} rx={14} fill="#0f1330" />
      <circle cx={60} cy={252} r={7} fill="#22252e" stroke="#555a66" strokeWidth={1.5} /><text x={74} y={258} fontSize={15} fontWeight={900} fill="#fff">6</text>
      <circle cx={226} cy={252} r={7} fill="#f4f4f4" /><text x={240} y={258} fontSize={15} fontWeight={900} fill="#fff">4</text>
    </Svg>
  );
}

// 히든 워드 플러스: guesses come in ranked by closeness; the bars fill up to their scores ----------------------------------------
export function HiddenWordPlusArt() {
  const rows: [number, number, string][] = [[2, 97, '#ff5d8f'], [2, 91, '#ffc83d'], [3, 85, '#9b7bff']];
  const bar = (s: number) => (s / 100) * 104;
  return (
    <Svg>
      <rect x={24} y={22} width={252} height={256} rx={18} fill="#1d1233" stroke="#ffc83d" strokeOpacity={0.5} strokeWidth={2} />
      <circle cx={52} cy={52} r={15} fill="#ffc83d" /><path d="M52 44v16M44 52h16" stroke="#1d1233" strokeWidth={4} strokeLinecap="round" />
      <rect x={78} y={34} width={168} height={40} rx={20} fill="none" stroke="#ffc83d" strokeOpacity={0.6} strokeWidth={2} />
      <circle cx={102} cy={52} r={8} fill="none" stroke="#ffc83d" strokeWidth={3} /><path d="M108 58l7 7" stroke="#ffc83d" strokeWidth={3} strokeLinecap="round" />
      {range(3).map((i) => <g key={i} className="ka-pop" style={at(0.3 + i * 0.15)}><rect x={128 + i * 34} y={40} width={26} height={26} rx={6} fill="none" stroke="#ffc83d" strokeWidth={2} /><text x={141 + i * 34} y={60} textAnchor="middle" fontSize={17} fontWeight={900} fill="#ffc83d">?</text></g>)}
      {rows.map(([len, score, c], i) => {
        const y = 96 + i * 58, s = 0.9 + i * 0.5;
        return <g key={i} className="ka-pop" style={at(s)}>
          <rect x={40} y={y} width={220} height={44} rx={12} fill="#2a1d48" stroke={i === 0 ? c : '#3a2d5c'} strokeWidth={i === 0 ? 2.5 : 1.5} />
          {range(len).map((k) => <rect key={k} x={52 + k * 15} y={y + 13} width={12} height={18} rx={3} fill="#e8e2f5" />)}
          <line x1={108} y1={y + 22} x2={212} y2={y + 22} stroke="#fff" strokeOpacity={0.08} strokeWidth={6} strokeLinecap="round" />
          <path className="ka-draw" style={draw(bar(score), s + 0.2, 0.7)} d={`M108 ${y + 22}H${108 + bar(score)}`} stroke={c} strokeWidth={6} strokeLinecap="round" />
          <text x={252} y={y + 29} textAnchor="end" fontSize={19} fontWeight={900} fill={c}>{score}</text>
        </g>;
      })}
    </Svg>
  );
}
