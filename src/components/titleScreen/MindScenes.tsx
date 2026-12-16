import type { CSSProperties, ReactNode } from 'react';
import { at, draw, range, Svg } from './LogicScenes';

/**
 * Animated key art for the mind and betting games, built like LogicScenes.tsx: a 300×300 SVG whose elements run
 * one-shot classes from globals.css at their own delay. Each follows its game's home-card picture.
 */

const move = (dx: number, dy: number, s: number, dur = 0.6): CSSProperties => ({ '--dx': `${dx}px`, '--dy': `${dy}px`, '--dur': `${dur}s`, animationDelay: `${s}s` } as CSSProperties);
const IVORY = ['#fffdf6', '#d9d0bf'];

/** A playing card centred on (x, y). `back` draws its back in that colour with a "?" or a label. */
function Card({ x, y, w = 56, v, rot = 0, back, ink = '#15151b', face = IVORY, size }: { x: number; y: number; w?: number; v?: ReactNode; rot?: number; back?: string; ink?: string; face?: string[]; size?: number }) {
  const h = w * 1.4, fs = size ?? w * 0.62;
  return <g transform={`rotate(${rot} ${x} ${y})`}>
    <rect x={x - w / 2 + 2} y={y - h / 2 + 5} width={w} height={h} rx={w * 0.14} fill="#000" opacity={0.35} />
    {back
      ? <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={w * 0.14} fill={back} stroke="#fffaf0" strokeWidth={3} />
      : <>
        <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={w * 0.14} fill={face[0]} stroke="#fff" strokeWidth={1.5} />
        <rect x={x - w / 2} y={y} width={w} height={h / 2} rx={w * 0.14} fill={face[1]} opacity={0.45} />
      </>}
    <text x={x} y={y + fs * 0.36} textAnchor="middle" fontSize={fs} fontWeight={900} fill={back ? '#ffe9a8' : ink}>{v}</text>
  </g>;
}
function Pill({ x, y, text, bg, ink = '#fff', s, w = 70 }: { x: number; y: number; text: string; bg: string; ink?: string; s: number; w?: number }) {
  return <g className="ka-pop" style={at(s)}>
    <rect x={x - w / 2} y={y - 12} width={w} height={24} rx={12} fill={bg} />
    <text x={x} y={y + 5} textAnchor="middle" fontSize={13} fontWeight={900} fill={ink} letterSpacing={0.5}>{text}</text>
  </g>;
}
function Chip({ x, y, c }: { x: number; y: number; c: string }) {
  return <g><ellipse cx={x} cy={y + 2} rx={20} ry={7} fill="#000" opacity={0.4} /><ellipse cx={x} cy={y} rx={20} ry={7} fill={c} stroke="#000" strokeOpacity={0.35} /><ellipse cx={x} cy={y - 1} rx={12} ry={3.5} fill="#fff" opacity={0.3} /></g>;
}
const Felt = ({ c, rim }: { c: string; rim?: string }) => <rect x={16} y={16} width={268} height={268} rx={22} fill={c} stroke={rim ?? 'none'} strokeOpacity={0.4} strokeWidth={2} />;

// 인디언 포커: you see their 8, not your own card; chips go in, and at the end yours turns over — a 9 --------------------------------
export function IndianPokerKeyArt() {
  return (
    <Svg>
      <defs><pattern id="ka-ip-st" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="12" height="12" fill="#8e1f2c" /><rect width="6" height="12" fill="#a8283a" /></pattern></defs>
      <Felt c="#145243" rim="#d9a441" />
      <text x={150} y={48} textAnchor="middle" fontSize={11} fontWeight={900} fill="#fff" opacity={0.5} letterSpacing={3}>POT</text>
      {[8, 12].map((n, i) => <g key={n} className="ka-pop" style={at(i ? 1.9 : 0.6)}><g className={i ? undefined : 'ka-out'} style={i ? undefined : at(1.9)}><text x={150} y={72} textAnchor="middle" fontSize={22} fontWeight={900} fill="#ffcf3f">{n}</text></g></g>)}
      <g className="ka-drop" style={at(0.3)}><g className="ka-out" style={at(3)}><Card x={118} y={146} w={78} v="?" rot={-9} back="url(#ka-ip-st)" /></g></g>
      <g className="ka-pop" style={at(3.05)}><Card x={118} y={146} w={78} v={9} rot={-9} /></g>
      <g className="ka-drop" style={at(0.45)}><Card x={184} y={138} w={78} v={8} rot={8} /></g>
      {range(5).map((i) => <g key={`y${i}`} className="ka-drop" style={at(1 + i * 0.12)}><Chip x={92} y={252 - i * 7} c="#ffcf3f" /></g>)}
      {range(4).map((i) => <g key={`r${i}`} className="ka-drop" style={at(1.3 + i * 0.12)}><Chip x={208} y={252 - i * 7} c="#ff5568" /></g>)}
      <text x={150} y={250} textAnchor="middle" fontSize={14} fontWeight={900} fill="#fff" opacity={0.55}>VS</text>
      <Pill x={118} y={190} text="WIN!" bg="#ffcf3f" ink="#1b1405" s={3.4} w={62} />
    </Svg>
  );
}

// 양면 포커: one card, its public front and its private back; both pots fill and the bonus lights up -------------------------------
export function TwoSidedPokerArt() {
  return (
    <Svg>
      <defs><pattern id="ka-tp-st" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(135)"><rect width="10" height="10" fill="#211a44" /><rect width="1.5" height="10" fill="#9b87ff" opacity={0.5} /></pattern></defs>
      <rect x={16} y={16} width={268} height={268} rx={22} fill="#100d1c" />
      <circle cx={150} cy={120} r={110} fill="#9b87ff" opacity={0.18} filter="blur(20px)" />
      <g className="ka-move" style={move(-30, 0, 0.3, 0.6)}><g className="ka-fade" style={at(0.3)}><Card x={140} y={122} w={88} v={9} rot={-7} /><text x={110} y={78} fontSize={9} fontWeight={800} fill="#000" opacity={0.35} letterSpacing={2} transform="rotate(-7 140 122)">FRONT</text></g></g>
      <rect className="ka-pop" style={at(0.9)} x={146} y={86} width={7} height={72} rx={3.5} fill="#9b87ff" />
      <g className="ka-move" style={move(30, 0, 0.3, 0.6)}><g className="ka-fade" style={at(0.3)}>
        <g transform="rotate(7 160 122)"><rect x={116} y={60} width={88} height={123} rx={12} fill="url(#ka-tp-st)" stroke="#9b87ff" strokeWidth={2.5} /><text x={126} y={76} fontSize={9} fontWeight={800} fill="#9b87ff" letterSpacing={2}>BACK</text><text x={160} y={142} textAnchor="middle" fontSize={56} fontWeight={900} fill="#9b87ff">?</text></g>
      </g></g>
      {range(4).map((i) => <g key={`g${i}`} className="ka-drop" style={at(1.2 + i * 0.12)}><Chip x={72} y={240 - i * 7} c="#f2c14e" /></g>)}
      {range(3).map((i) => <g key={`v${i}`} className="ka-drop" style={at(1.5 + i * 0.12)}><Chip x={228} y={240 - i * 7} c="#9b87ff" /></g>)}
      <Pill x={150} y={262} text="BOTH +10" bg="#9b87ff" ink="#120d26" s={2.3} w={92} />
    </Svg>
  );
}

// 스나이퍼 홀덤: four shared cards land, the crosshair settles on the hand you call: 9 스트레이트 ---------------------------------------
function Scope({ x, y, r, c }: { x: number; y: number; r: number; c: string }) {
  return <g stroke={c} strokeWidth={3} fill="none" strokeLinecap="round">
    <circle cx={x} cy={y} r={r} /><circle cx={x} cy={y} r={r * 0.35} strokeWidth={2} />
    <path d={`M${x - r - 8} ${y}h${r * 0.6}M${x + r + 8} ${y}h${-r * 0.6}M${x} ${y - r - 8}v${r * 0.6}M${x} ${y + r + 8}v${-r * 0.6}`} />
  </g>;
}
export function SniperHoldemKeyArt() {
  const SH = ['#fff8ec', '#e8dcc3'];
  return (
    <Svg>
      <Felt c="#12382a" rim="#2f6b4f" />
      <text x={34} y={42} fontSize={10} fontWeight={900} fill="#fff" opacity={0.4} letterSpacing={3}>SNIPER HOLD&apos;EM</text>
      {[9, 6, 5, 7].map((v, i) => <g key={i} className="ka-drop" style={at(0.3 + i * 0.15)}><Card x={69 + i * 54} y={112} w={48} v={v} face={SH} /></g>)}
      {[8, 7].map((v, i) => <g key={`h${i}`} className="ka-drop" style={at(1 + i * 0.15)}><Card x={70 + i * 42} y={206} w={36} v={v} face={SH} /></g>)}
      <g className="ka-move" style={move(-70, -80, 1.6, 0.9)}><g className="ka-fade" style={at(1.5)}><Scope x={280} y={286} r={34} c="#ff4f5e" /></g></g>
      <g className="ka-pop" style={at(2.6)}>
        <rect x={160} y={192} width={100} height={28} rx={8} fill="#ff4f5e" />
        <text x={210} y={211} textAnchor="middle" fontSize={14} fontWeight={900} fill="#fff">9 스트레이트</text>
      </g>
    </Svg>
  );
}

// 초이스 홀덤: three shared cards, then your two: you show one (UP) and keep one hidden (DOWN) -------------------------------------------
export function ChoiceHoldemArt() {
  return (
    <Svg>
      <defs><pattern id="ka-ch-st" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#0e4a3e" /><rect width="4" height="8" fill="#14604f" /></pattern></defs>
      <Felt c="#103231" rim="#4fe3c1" />
      <Pill x={60} y={42} text="CHOICE" bg="#4fe3c1" ink="#05241c" s={0.1} w={70} />
      {[4, 4, 2].map((v, i) => <g key={i} className="ka-drop" style={at(0.3 + i * 0.15)}><Card x={96 + i * 54} y={110} w={48} v={v} /></g>)}
      <g className="ka-drop" style={at(1)}><g className="ka-out" style={at(1.9)}><Card x={122} y={200} w={48} v="" back="url(#ka-ch-st)" /></g></g>
      <g className="ka-pop" style={at(1.95)}><Card x={122} y={200} w={48} v={1} /></g>
      <g className="ka-drop" style={at(1.15)}><Card x={180} y={200} w={48} v="" rot={6} back="url(#ka-ch-st)" /></g>
      <Pill x={122} y={256} text="UP" bg="#4fe3c1" ink="#05241c" s={2.2} w={44} />
      <Pill x={180} y={256} text="DOWN" bg="#2a3d3c" ink="#cfe" s={2.35} w={54} />
    </Svg>
  );
}

// 히트 앤 스테이: the limit die shows 9; cards come in 4, 6 (10, over!) and −1 — exactly 9 -------------------------------------------
export function HitStayArt() {
  const sums: [number, string][] = [[4, '#dfe4ff'], [10, '#ff4d6d'], [9, '#7bf08a']];
  const t = (i: number) => 1.1 + i * 0.6;
  return (
    <Svg>
      <rect x={16} y={16} width={268} height={268} rx={22} fill="#141846" />
      <circle cx={150} cy={90} r={90} fill="#3a44b8" opacity={0.5} filter="blur(24px)" />
      <Pill x={56} y={40} text="HIT?" bg="#ff4d6d" s={0.1} w={52} />
      <g className="ka-pop" style={at(0.3)}>
        <rect x={118} y={44} width={64} height={64} rx={14} fill="#f4f5ff" stroke="#fff" strokeWidth={2} />
        <rect x={118} y={78} width={64} height={30} rx={14} fill="#c9cdf0" opacity={0.5} />
        <text x={150} y={92} textAnchor="middle" fontSize={40} fontWeight={900} fill="#2a2f8a">9</text>
      </g>
      <text x={150} y={126} textAnchor="middle" fontSize={10} fontWeight={900} fill="#fff" opacity={0.5} letterSpacing={3}>LIMIT</text>
      {[4, 6, -1].map((v, i) => <g key={i} className="ka-drop" style={at(t(i))}><Card x={104 + i * 46} y={190 - (i === 1 ? 6 : 0)} w={52} v={v < 0 ? '−1' : v} rot={(i - 1) * 10} ink={v < 0 ? '#ff4d6d' : '#15151b'} /></g>)}
      {sums.map(([n, c], i) => <g key={i} className="ka-pop" style={at(t(i) + 0.3)}><g className={i < 2 ? 'ka-out' : undefined} style={i < 2 ? at(t(i + 1) + 0.3) : undefined}>
        <rect x={120} y={246} width={60} height={26} rx={13} fill="#0d1033" stroke={c} strokeWidth={2} />
        <text x={150} y={265} textAnchor="middle" fontSize={16} fontWeight={900} fill={c}>{n}</text>
      </g></g>)}
      <Pill x={226} y={259} text="STAY" bg="#7bf08a" ink="#0d2a14" s={t(2) + 0.7} w={58} />
    </Svg>
  );
}

// 헤비 13: rocks stack on three stands; blue goes over 13 and busts ---------------------------------------------------------
const H13 = [{ c: '#f0524f', cubes: [6, 5] }, { c: '#34c47c', cubes: [3, 2, 4, 3] }, { c: '#4f7cf0', cubes: [5, 6, 4] }];
const H13_T = (k: number, i: number) => 0.3 + (i * 3 + k) * 0.16;

export function Heavy13KeyArt() {
  const bust = 0.3 + 10 * 0.16;
  return (
    <Svg>
      <rect x={16} y={16} width={268} height={268} rx={22} fill="#17191f" />
      {H13.map((st, k) => {
        const x = 70 + k * 80, base = 196;
        return <g key={k}>
          <rect x={x - 26} y={base} width={52} height={8} rx={3} fill={st.c} />
          <rect x={x - 4} y={base + 8} width={8} height={10} fill={st.c} opacity={0.7} />
          {st.cubes.map((v, i) => <g key={i} className="ka-drop" style={at(H13_T(k, i))}>
            <rect x={x - 20} y={base - (i + 1) * 34} width={40} height={32} rx={6} fill="#cdb894" stroke="#8a7550" strokeWidth={1.5} />
            <text x={x} y={base - (i + 1) * 34 + 22} textAnchor="middle" fontSize={17} fontWeight={900} fill="#2a2118">{v}</text>
          </g>)}
          <g className="ka-pop" style={at(H13_T(k, st.cubes.length - 1) + 0.2)}><text x={x} y={base + 34} textAnchor="middle" fontSize={15} fontWeight={900} fill={st.c}>{st.cubes.reduce((a, b) => a + b, 0)}</text></g>
        </g>;
      })}
      <g className="ka-pop" style={at(bust + 0.3)}>
        <g transform="rotate(8 230 60)"><rect x={196} y={46} width={68} height={28} rx={6} fill="#ff4d5e" /><text x={230} y={66} textAnchor="middle" fontSize={16} fontWeight={900} fill="#fff" letterSpacing={1}>BUST</text></g>
      </g>
      {[4, 7, 2, 9].map((v, i) => <g key={`h${i}`} className="ka-drop" style={at(0.1 + i * 0.08)}><Card x={96 + i * 36} y={258} w={30} v={v} rot={(i - 1.5) * 5} face={['#efe3cc', '#a8936e']} ink="#2a2118" /></g>)}
    </Svg>
  );
}

// 타임 옥션: the clock runs while you hold the button — the lot is sold at 2:15.6 --------------------------------------------------
export function TimeAuctionArt() {
  const times = ['2:13.4', '2:14.5', '2:15.6'];
  const t = (i: number) => 0.8 + i * 0.6;
  return (
    <Svg>
      <rect x={16} y={16} width={268} height={268} rx={22} fill="#0b0b0e" />
      <circle cx={150} cy={90} r={100} fill="#5a1410" opacity={0.7} filter="blur(26px)" />
      <Pill x={52} y={40} text="HOLD" bg="#ff3b30" s={0.1} w={56} />
      <g className="ka-pop" style={at(0.3)}>
        <circle cx={150} cy={72} r={26} fill="#f2c14e" stroke="#fff3c4" strokeWidth={3} />
        <circle cx={150} cy={72} r={18} fill="none" stroke="#8a5a00" strokeWidth={1.5} opacity={0.6} />
        <text x={150} y={81} textAnchor="middle" fontSize={24} fontWeight={900} fill="#5a3a00">3</text>
      </g>
      <rect x={86} y={112} width={128} height={46} rx={8} fill="#000" stroke="#fff" strokeOpacity={0.1} />
      {times.map((tm, i) => <g key={tm} className="ka-pop" style={at(i ? t(i) : 0.5)}><g className={i < 2 ? 'ka-out' : undefined} style={i < 2 ? at(t(i + 1)) : undefined}>
        <text x={150} y={146} textAnchor="middle" fontSize={30} fontWeight={900} fill="#ff3b30" fontFamily="ui-monospace, Menlo, monospace">{tm}</text>
      </g></g>)}
      <circle cx={150} cy={214} r={40} fill="#ff3b30" opacity={0.35} filter="blur(10px)" />
      <circle cx={150} cy={214} r={36} fill="#9a140c" stroke="#ff3b30" strokeWidth={6} />
      <circle cx={150} cy={206} r={22} fill="#ff6a5f" opacity={0.5} />
      <g className="ka-out" style={at(t(2) + 0.2)}><circle cx={150} cy={214} r={48} fill="none" stroke="#ff3b30" strokeWidth={2} opacity={0.6} /></g>
      <Pill x={150} y={270} text="낙찰!" bg="#f2c14e" ink="#1b1405" s={t(2) + 0.4} w={64} />
    </Svg>
  );
}

// 금은동: three stones go on one pan, the other pan's stone stays under a lid, and the scale tips ------------------------------------
const GSB = { gold: ['#ffe08a', '#c9971e'], silver: ['#f1f3f7', '#9aa3b2'], bronze: ['#f0b07a', '#9a5a26'] } as const;
function Stone({ x, y, k, r = 13 }: { x: number; y: number; k: keyof typeof GSB; r?: number }) {
  return <g><circle cx={x} cy={y} r={r} fill={GSB[k][1]} /><circle cx={x - r * 0.25} cy={y - r * 0.3} r={r * 0.6} fill={GSB[k][0]} opacity={0.8} /></g>;
}
function ScaleTop({ tilt, stones }: { tilt: number; stones: boolean }) {
  const cx = 150, cy = 96, L = 84;
  const lx = cx - L, ly = cy + tilt, rx = cx + L, ry = cy - tilt;
  const pan = (x: number, y: number) => <g>
    <path d={`M${x} ${y}L${x - 30} ${y + 62}M${x} ${y}L${x + 30} ${y + 62}`} stroke="#c9a04a" strokeWidth={1.5} />
    <path d={`M${x - 40} ${y + 62}h80a40 14 0 0 1 -80 0z`} fill="#b58a2e" stroke="#f2c14e" strokeWidth={2} />
  </g>;
  return <g>
    <line x1={lx} y1={ly} x2={rx} y2={ry} stroke="#f2c14e" strokeWidth={7} strokeLinecap="round" />
    {pan(lx, ly)}{pan(rx, ry)}
    {stones && <><Stone x={lx - 22} y={ly + 52} k="gold" /><Stone x={lx} y={ly + 50} k="silver" /><Stone x={lx + 22} y={ly + 52} k="bronze" /></>}
    <path d={`M${rx - 26} ${ry + 60}a26 26 0 0 1 52 0z`} fill="#5a4a2a" stroke="#f2c14e" strokeWidth={2} />
    <circle cx={rx} cy={ry + 32} r={4} fill="#f2c14e" />
  </g>;
}
export function GoldSilverBronzeArt() {
  const tip = 2.1;
  return (
    <Svg>
      <rect x={16} y={16} width={268} height={268} rx={22} fill="#0a1a22" />
      <circle cx={150} cy={40} r={110} fill="#ffc878" opacity={0.18} filter="blur(26px)" />
      <Pill x={50} y={40} text="49g" bg="#f2c14e" ink="#1b1405" s={0.1} w={46} />
      <path d="M150 96V236M118 244h64" stroke="#c9a04a" strokeWidth={8} strokeLinecap="round" />
      <circle cx={150} cy={92} r={9} fill="#f2c14e" />
      <g className="ka-out" style={at(tip)}><ScaleTop tilt={0} stones={false} /></g>
      {(['gold', 'silver', 'bronze'] as const).map((k, i) => <g key={k} className="ka-drop" style={at(0.4 + i * 0.4)}><g className="ka-out" style={at(tip)}><Stone x={66 + (i - 1) * 22} y={146 + (i === 1 ? -2 : 0)} k={k} /></g></g>)}
      <g className="ka-fade" style={at(tip)}><ScaleTop tilt={12} stones /></g>
      <g className="ka-pop" style={at(0.2)}><Stone x={44} y={262} k="gold" r={15} /></g>
    </Svg>
  );
}

// 러시안 룰렛: two rounds are loaded into the cylinder, it spins, and the top chamber is empty — click -------------------------------
export function RussianRouletteArt() {
  const cx = 150, cy = 136;
  const ch = (k: number): [number, number] => { const a = ((k * 60 - 90) * Math.PI) / 180; return [cx + Math.cos(a) * 50, cy + Math.sin(a) * 50]; };
  const loaded = [2, 4];
  const spin = 1.6;
  return (
    <Svg>
      <defs><radialGradient id="ka-rr-s" cx="0.38" cy="0.32" r="0.8"><stop offset="0" stopColor="#8a98a8" /><stop offset="0.45" stopColor="#4a5666" /><stop offset="1" stopColor="#1d242e" /></radialGradient></defs>
      <rect x={16} y={16} width={268} height={268} rx={22} fill="#0b1018" />
      <ellipse cx={cx} cy={cy + 92} rx={74} ry={10} fill="#000" opacity={0.4} />
      <circle cx={cx} cy={cy} r={86} fill="url(#ka-rr-s)" stroke="#0a0e13" />
      {range(6).map((k) => { const a = ((k * 60 - 60) * Math.PI) / 180; return <circle key={`n${k}`} cx={cx + Math.cos(a) * 82} cy={cy + Math.sin(a) * 82} r={11} fill="#0b1018" />; })}
      {range(6).map((k) => { const [x, y] = ch(k); return <circle key={k} cx={x} cy={y} r={21} fill="#05080c" stroke="#2c3642" strokeWidth={2} />; })}
      {loaded.map((k, i) => { const [x, y] = ch(k); return <g key={`b${k}`} className="ka-drop" style={at(0.4 + i * 0.4)}><circle cx={x} cy={y} r={17} fill="#d79a35" /><circle cx={x - 4} cy={y - 4} r={9} fill="#ffe08a" opacity={0.7} /><circle cx={x} cy={y} r={6.5} fill="#f1cf7a" stroke="#8a5a1a" strokeWidth={1.2} /></g>; })}
      <circle cx={cx} cy={cy} r={14} fill="#2c3642" />
      <path className="ka-draw" style={draw(200, spin, 0.8)} d={`M${cx - 110} ${cy + 20}A112 112 0 0 1 ${cx + 20} ${cy - 110}`} fill="none" stroke="#65e5ff" strokeWidth={4} strokeLinecap="round" opacity={0.7} />
      <g className="ka-pop" style={at(spin + 0.9)}>
        <circle cx={ch(0)[0]} cy={ch(0)[1]} r={24} fill="none" stroke="#65e5ff" strokeWidth={4} />
        <rect x={cx - 38} y={cy + 106} width={76} height={26} rx={13} fill="#17201e" stroke="#65e5ff" strokeWidth={2} />
        <text x={cx} y={cy + 124} textAnchor="middle" fontSize={14} fontWeight={900} fill="#65e5ff">CLICK</text>
      </g>
    </Svg>
  );
}

// 흑과 백: your white 7 against their face-down tile; only its colour, black, shows ------------------------------------------------
function Tile({ x, y, black, label, rot = 0, w = 74 }: { x: number; y: number; black: boolean; label: string; rot?: number; w?: number }) {
  const h = w * 1.4;
  return <g transform={`rotate(${rot} ${x} ${y})`}>
    <rect x={x - w / 2 + 3} y={y - h / 2 + 6} width={w} height={h} rx={10} fill="#000" opacity={0.4} />
    <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={10} fill={black ? '#1b1b20' : '#f6f1e6'} stroke={black ? '#55555e' : '#fff'} strokeWidth={2} />
    <rect x={x - w / 2 + 6} y={y - h / 2 + 6} width={w - 12} height={h * 0.2} rx={6} fill="#fff" opacity={black ? 0.06 : 0.5} />
    <text x={x} y={y + w * 0.24} textAnchor="middle" fontSize={w * 0.62} fontWeight={900} fill={black ? '#f4efe4' : '#0d0d10'}>{label}</text>
  </g>;
}
export function BlackWhiteArt() {
  return (
    <Svg>
      <rect x={16} y={16} width={268} height={268} rx={22} fill="#121217" />
      <circle cx={150} cy={150} r={100} fill="#e9c46a" opacity={0.16} filter="blur(20px)" />
      <g className="ka-move" style={move(0, -170, 0.3, 0.7)}><Tile x={104} y={310} black={false} label="7" rot={-6} /></g>
      <g className="ka-move" style={move(0, 170, 0.7, 0.7)}><Tile x={196} y={-10} black label="?" rot={6} /></g>
      <Pill x={150} y={262} text="WIN?" bg="#e9c46a" ink="#17120a" s={1.8} w={62} />
    </Svg>
  );
}

// 흑과 백 2: the two tiles meet, and the round lights move along the row of five -----------------------------------------------
export function BlackWhite2Art() {
  const RED = '#ef3340';
  return (
    <Svg>
      <rect x={16} y={16} width={268} height={268} rx={22} fill="#1a1012" />
      <circle cx={150} cy={130} r={100} fill="#3a1418" opacity={0.9} filter="blur(20px)" />
      <g className="ka-move" style={move(120, 0, 0.3, 0.6)}><Tile x={-24} y={126} black={false} label="4" rot={-8} w={66} /></g>
      <g className="ka-move" style={move(-120, 0, 0.3, 0.6)}><Tile x={324} y={126} black label="?" rot={8} w={66} /></g>
      <circle className="ka-pop" style={at(1)} cx={150} cy={126} r={20} fill={RED} fillOpacity={0.18} />
      <path className="ka-draw" style={draw(20, 1.1, 0.25)} d="M140 116L160 136" stroke={RED} strokeWidth={5} strokeLinecap="round" />
      <path className="ka-draw" style={draw(20, 1.3, 0.25)} d="M160 116L140 136" stroke={RED} strokeWidth={5} strokeLinecap="round" />
      {range(5).map((k) => { const x = 150 + (k - 2) * 26; return <g key={k}>
        <rect x={x - 7} y={226} width={14} height={14} rx={2} transform={`rotate(45 ${x} 233)`} fill="#fff" opacity={0.12} />
        {k < 3 && <rect className="ka-pop" style={at(1.8 + k * 0.3)} x={x - 7} y={226} width={14} height={14} rx={2} transform={`rotate(45 ${x} 233)`} fill={RED} />}
      </g>; })}
    </Svg>
  );
}

// 그라데이션: your rack of cups from light to black; your 9 goes up against their hidden cube -----------------------------------------
const GR_ROW = [0, 1, 3, 4, 5, 8, 9];
const GR_TINT = ['#efe6ff', '#d4c2ff', '#b59cf2', '#9277d6', '#6d54b0', '#463480', '#15121c'];
function Cup({ x, y, w, tint, v, dim }: { x: number; y: number; w: number; tint: string; v?: number | string; dim?: boolean }) {
  const h = w * 1.15;
  return <g opacity={dim ? 0.35 : 1}>
    <path d={`M${x - w / 2} ${y - h}h${w}l${-w * 0.12} ${h}h${-w * 0.76}z`} fill={tint} stroke="#fff" strokeOpacity={0.25} strokeWidth={1.2} strokeLinejoin="round" />
    <rect x={x - w / 2 + 3} y={y - h + 3} width={w * 0.18} height={h * 0.55} rx={2} fill="#fff" opacity={0.25} />
    {v !== undefined && <text x={x} y={y - h * 0.32} textAnchor="middle" fontSize={w * 0.55} fontWeight={900} fill={GR_TINT.indexOf(tint) > 3 ? '#fff' : '#1d1530'}>{v}</text>}
  </g>;
}
export function GradationArt() {
  const w = 30, gap = 6, x0 = 150 - 3 * (w + gap);
  const cx = (p: number) => x0 + p * (w + gap);
  const duel = 1.8;
  return (
    <Svg>
      <rect x={16} y={16} width={268} height={268} rx={22} fill="#1b1528" />
      <circle cx={150} cy={150} r={110} fill="#5b4690" opacity={0.55} filter="blur(24px)" />
      {GR_TINT.map((c, p) => <g key={`t${p}`} className="ka-pop" style={at(0.2 + p * 0.06)}><Cup x={cx(p)} y={80} w={w} tint={c} dim={p === 0} /></g>)}
      {GR_TINT.map((c, p) => <g key={`m${p}`} className="ka-pop" style={at(0.6 + p * 0.06)}>{p === 6
        ? <g className="ka-out" style={at(duel)}><Cup x={cx(p)} y={262} w={w} tint={c} v={9} /></g>
        : <Cup x={cx(p)} y={262} w={w} tint={c} v={GR_ROW[p]} dim={p === 2} />}</g>)}
      <g className="ka-pop" style={at(duel)}><Cup x={96} y={194} w={52} tint={GR_TINT[6]} v={9} /></g>
      <g className="ka-drop" style={at(duel + 0.3)}><Cup x={204} y={194} w={52} tint={GR_TINT[6]} v="?" /></g>
      <Pill x={150} y={166} text="VS" bg="#b073ff" s={duel + 0.6} w={44} />
    </Svg>
  );
}
