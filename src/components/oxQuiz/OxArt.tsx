// OX:실력과운 — everything drawn: the logo, the digits of the clocks, and for each world its background, its clock, its O and
// its X. All SVG, no files. A clock reads `--p` (1 → 0, set on the screen once a frame by OxRun), so nothing re-renders for it.
import type { ReactNode } from 'react';

/** 1–5 = the stages; 6 = the last question, the stage turned inside out. */
export type World = 1 | 2 | 3 | 4 | 5 | 6;
export type Mark = 'O' | 'X';

// ── digits: one skeleton for every world, drawn with its own pen ──
const DIGIT = [
  'M30 6C10 6 8 30 8 50S10 94 30 94 52 70 52 50 50 6 30 6Z', 'M14 24 34 6V94', 'M9 28C9 14 18 6 30 6S51 14 51 27C51 44 9 66 9 94H52',
  'M10 18C16 9 23 6 30 6 42 6 50 14 50 26 50 40 40 47 27 47 42 47 52 56 52 70S43 94 30 94C19 94 12 89 8 79', 'M40 94V6L7 68H54',
  'M48 6H15L11 44C17 39 23 37 30 37 43 37 52 48 52 65S43 94 29 94C18 94 11 89 8 80', 'M46 14C41 8 36 6 31 6 14 6 8 30 8 56S16 94 30 94 52 83 52 67 43 41 31 41 9 51 8 64',
  'M8 6H52L22 94', 'M30 47C18 47 11 38 11 27S19 6 30 6 49 14 49 27 42 47 30 47C16 47 7 57 7 70S16 94 30 94 53 85 53 70 44 47 30 47Z',
  'M14 86C19 92 24 94 29 94 46 94 52 70 52 44S44 6 30 6 8 17 8 33 17 59 29 59 51 49 52 36',
];
/** A number inside a clock, centred on (x, y), `h` high. */
export function Num({ n, x = 60, y = 60, h = 44, w = 13, pen, under, className }: { n: number; x?: number; y?: number; h?: number; w?: number; pen: string; under?: { pen: string; w: number }; className?: string }) {
  const s = String(n).split('').map(Number), k = h / 100, step = 66, wide = s.length * step - 6;
  const go = (stroke: string, width: number, key: string) => <g key={key} fill="none" stroke={stroke} strokeWidth={width} strokeLinejoin="round" strokeLinecap="round">{s.map((d, i) => <path key={i} d={DIGIT[d]} transform={`translate(${i * step} 0)`} />)}</g>;
  return <g transform={`translate(${x - (wide * k) / 2} ${y - h / 2}) scale(${k})`}><g key={n} className={className}>{under && go(under.pen, under.w, 'u')}{go(pen, w, 'p')}</g></g>;
}

// ── logo ──
const HANGUL: { d: string; round?: [number, number, number] }[] = [
  { d: 'M29 6C27 24 17 37 5 43M29 6C32 24 41 36 53 43M80 2V48M16 58H80V76H18V95H86' },
  { d: 'M8 8H46V27H10V46H52M86 2V54M60 17H86M60 36H86M22 66H86V100' },
  { d: 'M10 12H56C56 28 54 38 50 50M34 50V78M4 82H66M80 0V100M80 46H99' },
  { d: 'M4 52H96M50 52V72M20 66V95H88', round: [50, 22, 17] },
];
/** OX over 실력과운: skill in white, luck in gold; the ㅇ of 운 is the O again. */
export function OxLogo({ className = '', en = false }: { className?: string; en?: boolean }) {
  return (
    <svg viewBox="0 0 420 300" className={className} role="img" aria-label={en ? 'OX: Skill & Luck' : 'OX:실력과운'}>
      <defs>
        <linearGradient id="oxl-o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ff7a5c" /><stop offset="1" stopColor="#e4203a" /></linearGradient>
        <linearGradient id="oxl-x" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7cc4ff" /><stop offset="1" stopColor="#2f57ff" /></linearGradient>
        <linearGradient id="oxl-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe9a3" /><stop offset="1" stopColor="#f0a81c" /></linearGradient>
      </defs>
      <g className="ox-logo-o"><circle cx="124" cy="88" r="62" fill="none" stroke="url(#oxl-o)" strokeWidth="36" /><path d="M80 54A58 58 0 0 1 128 26" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="6" strokeLinecap="round" /></g>
      <g className="ox-logo-x"><path d="M236 28 356 148M356 28 236 148" stroke="url(#oxl-x)" strokeWidth="38" strokeLinecap="round" /><path d="M234 36 272 74" stroke="#fff" strokeOpacity=".55" strokeWidth="6" strokeLinecap="round" /></g>
      {en ? <text x="210" y="262" textAnchor="middle" fontSize="58" fontWeight="900" letterSpacing="-2" fill="#fff">Skill <tspan fill="#ffffff88">&amp;</tspan> <tspan fill="url(#oxl-g)">Luck</tspan></text> : (
        <g fill="none" strokeWidth="13" transform="translate(20 206) scale(.82)">{HANGUL.map((c, i) => { const pen = i === 3 ? '#f7c24a' : i === 2 ? 'rgba(255,255,255,.5)' : '#fff'; return <g key={i} stroke={pen} transform={`translate(${[0, 124, 248, 370][i]} 0)`}><path d={c.d} />{c.round && <circle cx={c.round[0]} cy={c.round[1]} r={c.round[2]} />}</g>; })}</g>)}
    </svg>
  );
}

// ── O and X ──
const at = (r: number, a: number, c = 50) => [c + r * Math.cos((a * Math.PI) / 180), c + r * Math.sin((a * Math.PI) / 180)].map((v) => +v.toFixed(2));
const round = (n: number) => Array.from({ length: n }, (_, i) => (i * 360) / n);
const FEATHER = 'M0-46C7-38 9-22 7-6 6 4 3 12 0 16-3 12-6 4-7-6-9-22-7-38 0-46Z';

export function OxMark({ world, kind, className = '' }: { world: World; kind: Mark; className?: string }) {
  const o = kind === 'O';
  let art: ReactNode;
  if (world === 1) art = o // coloured pencil, gone over twice
    ? <g fill="none" stroke="#e5383b" strokeLinecap="round"><path d="M57 13C33 9 13 28 13 52 13 74 31 88 52 87 74 86 88 70 87 48 86 27 70 13 47 15" strokeWidth="7.5" /><path d="M49 17C29 18 17 34 18 52 19 71 34 83 53 82 71 81 83 67 82 49 81 32 68 19 52 19" strokeWidth="2.4" opacity=".55" /></g>
    : <g fill="none" stroke="#2b50c8" strokeLinecap="round"><path d="M17 18C38 36 62 60 84 84" strokeWidth="7.5" /><path d="M83 16C62 38 38 62 16 85" strokeWidth="7.5" /><path d="M22 17C42 34 66 58 86 78M79 21C60 42 40 60 20 81" strokeWidth="2.4" opacity=".55" /></g>;
  else if (world === 2) art = o // a laurel ring · two crossed feathers
    ? <g><circle cx="50" cy="50" r="33" fill="none" stroke="#7d5a1e" strokeWidth="2.4" />{round(18).map((a, i) => { const [x, y] = at(33, a); return <g key={a} transform={`translate(${x} ${y}) rotate(${a + 90 + (i % 2 ? 34 : -34)})`}><path d="M0-1C6-6 7-13 0-19-7-13-6-6 0-1Z" fill={i % 2 ? '#2f7a55' : '#4f9b6c'} stroke="#1d4a35" strokeWidth=".8" /></g>; })}{round(6).map((a) => { const [x, y] = at(33, a + 10); return <circle key={a} cx={x} cy={y} r="2.7" fill="#c8482f" />; })}</g>
    : <g>{[45, -45].map((a) => <g key={a} transform={`translate(50 50) rotate(${a})`}><path d={FEATHER} transform="scale(1.02)" fill={a > 0 ? '#b0492e' : '#325f86'} stroke="#3a2412" strokeWidth="1" /><path d="M0-44V46" stroke="#3a2412" strokeWidth="2.2" strokeLinecap="round" /><path d="M0-30-6-22M0-20-7-11M0-10-6-1M0-30 6-22M0-20 7-11M0-10 6-1" stroke="#f4ead2" strokeWidth="1.1" opacity=".75" /></g>)}</g>;
  else if (world === 3) art = o // light in deep water
    ? <g fill="none"><circle cx="50" cy="50" r="33" stroke="#49f2d8" strokeOpacity=".22" strokeWidth="19" /><circle cx="50" cy="50" r="33" stroke="#49f2d8" strokeWidth="7" /><circle cx="50" cy="50" r="33" stroke="#eafffb" strokeWidth="2.2" />{[[74, 21, 4], [82, 31, 2.4], [24, 80, 3]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} stroke="#b9fff2" strokeWidth="1.2" />)}</g>
    : <g fill="none" strokeLinecap="round">{[['#ff6fb1', .24, 19], ['#ff6fb1', 1, 7], ['#fff0f7', 1, 2.2]].map(([c, op, w]) => <path key={String(w)} d="M20 20 80 80M80 20 20 80" stroke={String(c)} strokeOpacity={op} strokeWidth={w} />)}</g>;
  else if (world === 4) art = o // cut out of thick card
    ? <g fill="none"><circle cx="55" cy="55" r="32" stroke="#111" strokeWidth="21" /><circle cx="50" cy="50" r="32" stroke="#111" strokeWidth="21" /><circle cx="50" cy="50" r="32" stroke="#fff7e3" strokeWidth="13" /><path d="M20 41A32 32 0 0 1 41 20" stroke="#ffd21f" strokeWidth="4" strokeLinecap="round" /></g>
    : <g fill="none"><path d="M27 27 83 83M83 27 27 83" stroke="#111" strokeWidth="25" strokeLinecap="square" transform="translate(50 50) scale(.86) translate(-50 -50)" /><path d="M22 22 78 78M78 22 22 78" stroke="#111" strokeWidth="25" strokeLinecap="square" transform="translate(50 50) scale(.86) translate(-50 -50)" /><path d="M22 22 78 78M78 22 22 78" stroke="#fff7e3" strokeWidth="16" strokeLinecap="square" transform="translate(50 50) scale(.86) translate(-50 -50)" /><path d="M24 30 40 46" stroke="#ff3b2f" strokeWidth="4.5" strokeLinecap="round" /></g>;
  else art = o // the Sun · two crossed swords
    ? <g fill="none" stroke="#f6cf6b">{round(24).map((a, i) => { const [x1, y1] = at(33, a), [x2, y2] = at(i % 2 ? 40 : 47, a); return <path key={a} d={`M${x1} ${y1}L${x2} ${y2}`} strokeWidth={i % 2 ? 1.1 : 2} strokeLinecap="round" />; })}<circle cx="50" cy="50" r="24" strokeWidth="7" /><circle cx="50" cy="50" r="30" strokeWidth="1.1" /><circle cx="50" cy="50" r="17" strokeWidth=".9" /></g>
    : <g>{[45, -45].map((a) => <g key={a} transform={`translate(50 50) rotate(${a})`}><path d="M0-47 4.6-36 3.4 20H-3.4L-4.6-36Z" fill="#cfd6ff" stroke="#f6cf6b" strokeWidth="1.1" /><path d="M0-40V18" stroke="#6b63b8" strokeWidth="1" /><path d="M-12 21H12" stroke="#f6cf6b" strokeWidth="4" strokeLinecap="round" /><path d="M0 23V38" stroke="#f6cf6b" strokeWidth="3.6" /><circle cy="41" r="3.6" fill="#f6cf6b" /></g>)}</g>;
  return <svg viewBox="0 0 100 100" aria-hidden className={className}>{art}</svg>;
}

// ── clocks ──
const ring = (r: number) => ({ r, pathLength: 1, strokeDasharray: 1, style: { strokeDashoffset: 'calc(1 - var(--p))' } as React.CSSProperties });
export function OxClock({ world, n }: { world: World; n: number }) {
  const hot = n <= 3;
  if (world === 1) return ( // a dial being coloured in
    <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="47" fill="#fff" stroke="#233a7a" strokeWidth="2" strokeDasharray="46 1.4 80 .9" />{round(10).map((a) => { const [x1, y1] = at(47, a - 90, 60), [x2, y2] = at(53, a - 90, 60); return <path key={a} d={`M${x1} ${y1}L${x2} ${y2}`} stroke="#233a7a" strokeWidth="2.2" strokeLinecap="round" />; })}
      <circle cx="60" cy="60" fill="none" stroke={hot ? '#e5383b' : '#ffcf33'} strokeWidth="11" transform="rotate(-90 60 60)" {...ring(39)} /><Num n={n} h={36} w={12} pen={hot ? '#e5383b' : '#233a7a'} className="ox-num" /></svg>);
  if (world === 2) return ( // a brass pocket watch
    <svg viewBox="0 0 120 120"><defs><linearGradient id="oxc2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fbe3a0" /><stop offset=".45" stopColor="#c08a2e" /><stop offset=".6" stopColor="#f3cf7d" /><stop offset="1" stopColor="#7a5015" /></linearGradient></defs>
      <rect x="54" y="0" width="12" height="10" rx="3" fill="url(#oxc2)" /><circle cx="60" cy="63" r="54" fill="url(#oxc2)" /><circle cx="60" cy="63" r="46" fill="#fdf6e3" stroke="#6b4513" strokeWidth="1" />
      <circle cx="60" cy="63" fill="none" stroke={hot ? '#b3301b' : '#2f7a55'} strokeOpacity=".9" strokeWidth="5" transform="rotate(-90 60 63)" {...ring(41)} />
      {round(10).map((a) => { const [x1, y1] = at(36, a - 90, 0), [x2, y2] = at(31, a - 90, 0); return <path key={a} d={`M${60 + x1} ${63 + y1}L${60 + x2} ${63 + y2}`} stroke="#3a2412" strokeWidth="1.6" />; })}
      <g style={{ transformOrigin: '60px 63px', transform: 'rotate(calc((1 - var(--p)) * 360deg))' }}><path d="M60 21 63 33H57Z" fill="#3a2412" /></g>
      <Num n={n} y={63} h={32} w={9} pen={hot ? '#b3301b' : '#3a2412'} className="ox-num" /></svg>);
  if (world === 3) return ( // sonar
    <div className="ox-sonar"><i className="ox-sweep" /><svg viewBox="0 0 120 120"><g fill="none" stroke="#49f2d8" strokeOpacity=".32"><circle cx="60" cy="60" r="54" strokeWidth="1.6" /><circle cx="60" cy="60" r="38" /><circle cx="60" cy="60" r="21" /><path d="M6 60H114M60 6V114" strokeOpacity=".18" /></g>
      {round(10).map((a, i) => { const [x, y] = at(54, a - 90 + 18, 60), on = i < n; return <circle key={a} cx={x} cy={y} r={on ? 4.2 : 2.2} fill={on ? (hot ? '#ff6fb1' : '#49f2d8') : '#1d5a6b'} />; })}
      <Num n={n} h={42} w={11} pen={hot ? '#ffb3d6' : '#eafffb'} under={{ pen: hot ? 'rgba(255,111,177,.35)' : 'rgba(73,242,216,.3)', w: 26 }} className="ox-num" /></svg></div>);
  if (world === 4) return ( // a bomb whose fuse burns down
    <svg viewBox="0 0 120 120" className="ox-bomb"><path d="M77 25C84 6 100 4 113 15" fill="none" stroke="#111" strokeWidth="6" strokeLinecap="round" /><path d="M77 25C84 6 100 4 113 15" fill="none" stroke="#fff7e3" strokeWidth="2.6" strokeLinecap="round" pathLength="1" strokeDasharray="1" style={{ strokeDashoffset: 'calc(1 - var(--p))' }} />
      <g className="ox-spark" style={{ offsetPath: "path('M77 25C84 6 100 4 113 15')", offsetDistance: 'calc(var(--p) * 100%)' } as React.CSSProperties}><path d="M0-12 3-4 11-6 5 1 10 8 2 6-2 12-4 4-12 4-6-1-10-8-3-5Z" fill="#ffd21f" stroke="#111" strokeWidth="1.6" /></g>
      <path d="M66 22 84 30 79 42 60 34Z" fill="#111" /><circle cx="56" cy="69" r="46" fill="#111" /><path d="M22 57A36 36 0 0 1 43 34" fill="none" stroke="#fff7e3" strokeWidth="5" strokeLinecap="round" />
      <Num n={n} x={56} y={71} h={46} w={16} pen={hot ? '#ffd21f' : '#fff7e3'} className="ox-num" /></svg>);
  if (world === 5) return ( // the Moon sliding over the Sun
    <svg viewBox="0 0 120 120"><defs><radialGradient id="oxc5"><stop offset="0" stopColor="#fff6d0" /><stop offset=".7" stopColor="#f6cf6b" /><stop offset="1" stopColor="#e08d1e" /></radialGradient><clipPath id="oxc5c"><circle cx="60" cy="60" r="37" /></clipPath></defs>
      <g className="ox-turn">{round(20).map((a, i) => { const [x1, y1] = at(42, a, 60), [x2, y2] = at(i % 2 ? 49 : 57, a, 60); return <path key={a} d={`M${x1} ${y1}L${x2} ${y2}`} stroke={hot ? '#ff6a4d' : '#f6cf6b'} strokeWidth={i % 2 ? 1.6 : 2.8} strokeLinecap="round" />; })}</g>
      <circle cx="60" cy="60" r="37" fill="url(#oxc5)" /><g clipPath="url(#oxc5c)"><circle cx="60" cy="60" r="37.5" fill="#170b2e" style={{ transform: 'translateX(calc(var(--p) * 76px))' }} /></g><circle cx="60" cy="60" r="37" fill="none" stroke={hot ? '#ff6a4d' : '#ffe9a3'} strokeWidth="1.6" />
      <Num n={n} h={38} w={12} pen="#fff" under={{ pen: '#170b2e', w: 34 }} className="ox-num" /></svg>);
  return ( // the last one: a wheel that loses a tenth every second
    <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="58" fill="#1a1206" /><g className="ox-wheel">{round(10).map((a, i) => { const [x1, y1] = at(54, a - 90 - 16.5, 60), [x2, y2] = at(54, a - 90 + 16.5, 60), [x3, y3] = at(33, a - 90 + 14, 60), [x4, y4] = at(33, a - 90 - 14, 60); return <path key={a} d={`M${x1} ${y1}A54 54 0 0 1 ${x2} ${y2}L${x3} ${y3}A33 33 0 0 0 ${x4} ${y4}Z`} fill={i < n ? (hot ? '#e4203a' : '#ffcf4d') : '#3a2a0d'} />; })}</g>
      <circle cx="60" cy="60" r="29" fill="#fff6dc" /><Num n={n} h={34} w={14} pen={hot ? '#e4203a' : '#1a1206'} className="ox-num" /></svg>);
}

// ── backgrounds ──
const seeded = (seed: number) => () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
const scatter = (n: number, seed: number) => { const r = seeded(seed); return Array.from({ length: n }, () => [r(), r(), r(), r()].map((v) => +v.toFixed(3))); };
const STARS = scatter(70, 11), BUBBLES = scatter(16, 5), FISH = scatter(7, 23);
const MOTH = 'M0-6C-10-20-32-22-34-8-35 4-18 8-4 4-12 10-16 20-8 22-2 22 0 12 0 6 0 12 2 22 8 22 16 20 12 10 4 4 18 8 35 4 34-8 32-22 10-20 0-6Z';

export function OxScene({ world }: { world: World }) {
  if (world === 1) return ( // an exam paper and the red pencil it will be marked with
    <div className="ox-scene ox-paper" aria-hidden><i className="ox-margin" />
      <svg viewBox="0 0 120 40" className="ox-pencil"><path d="M2 20 20 11V29Z" fill="#f3d9a8" /><path d="M2 20 9 16.5V23.5Z" fill="#e5383b" /><path d="M20 11H96V29H20Z" fill="#e5383b" /><path d="M20 17H96V23H20Z" fill="#c22329" /><path d="M96 11H106V29H96Z" fill="#c9ced8" /><rect x="106" y="11" width="12" height="18" rx="5" fill="#f7a8b0" /></svg>
      <svg viewBox="0 0 100 100" className="ox-doodle"><g fill="none" stroke="#233a7a" strokeWidth="2" strokeLinecap="round" opacity=".32"><path d="M50 14C30 14 20 28 22 42 24 54 34 56 36 68H64C66 56 76 54 78 42 80 28 70 14 50 14ZM38 76H62M41 84H59M43 46 50 54 57 46M50 54V66" /><path d="M50 2V7M16 14 20 18M84 14 80 18M6 42H12M88 42H94" /></g></svg></div>);
  if (world === 2) return ( // the wall of a cabinet of curiosities
    <div className="ox-scene ox-cabinet" aria-hidden><svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice"><g fill="none" stroke="#d9b25f" strokeOpacity=".2" strokeWidth="1.3">
      <path d="M-6 850C40 700 20 610 74 520M34 716C4 700-12 676-16 650M44 660C74 652 92 630 96 602M50 606C24 594 10 570 10 548M62 556C90 548 104 526 104 502" /><path d="M396 6C350 90 366 170 318 250M352 96C384 104 400 128 402 150M346 150C318 154 300 176 298 200M336 204C362 212 374 236 372 256" />
      <circle cx="330" cy="640" r="44" /><path d="M330 640m-4 0a4 4 0 0 1 8 0 9 9 0 0 1-18 0 15 15 0 0 1 30 0 22 22 0 0 1-44 0 30 30 0 0 1 60 0 38 38 0 0 1-76 0" /></g>
      <g fill="#d9b25f" fillOpacity=".15"><path d={MOTH} transform="translate(62 146) scale(1.35) rotate(-14)" /><path d={MOTH} transform="translate(338 420) scale(.9) rotate(18)" /></g></svg><i className="ox-lamp" /></div>);
  if (world === 3) return ( // sinking
    <div className="ox-scene ox-sea" aria-hidden><i className="ox-shaft" /><i className="ox-shaft ox-shaft2" />
      {BUBBLES.map(([x, y, s, d], i) => <i key={i} className="ox-bubble" style={{ left: `${x * 100}%`, width: 4 + s * 12, height: 4 + s * 12, animationDelay: `${-d * 14}s`, animationDuration: `${9 + y * 8}s` }} />)}
      <svg viewBox="0 0 390 160" preserveAspectRatio="none" className="ox-seabed"><path d="M0 160V96C40 70 70 112 118 92 160 74 190 30 236 58 280 86 300 112 390 74V160Z" fill="#02131f" /><path d="M0 160V128C60 104 120 140 190 118 260 96 320 140 390 112V160Z" fill="#010a12" /></svg>
      <div className="ox-shoal">{FISH.map(([x, y, s], i) => <svg key={i} viewBox="0 0 40 20" style={{ left: x * 130, top: y * 70, width: 14 + s * 14 }}><path d="M0 10C8 0 22 0 30 10L40 3V17L30 10C22 20 8 20 0 10Z" fill="#0b4a5c" /></svg>)}</div></div>);
  if (world === 4) return <div className="ox-scene ox-riso" aria-hidden><i className="ox-rays" /><i className="ox-dots" /><i className="ox-tape" /></div>; // a comic, printed two colours out of register
  if (world === 5) return ( // the sky one's fate is read from
    <div className="ox-scene ox-fate" aria-hidden><svg viewBox="0 0 400 860" preserveAspectRatio="xMidYMid slice">{STARS.map(([x, y, s, d], i) => <circle key={i} cx={x * 400} cy={y * 860} r={0.5 + s * 1.5} fill={i % 7 ? '#fff' : '#f6cf6b'} className={i % 3 ? undefined : 'ox-twinkle'} style={{ animationDelay: `${-d * 4}s` }} opacity={0.35 + s * 0.6} />)}</svg>
      <svg viewBox="-200 -200 400 400" className="ox-astro"><g fill="none" stroke="#f6cf6b" strokeWidth=".7"><circle r="196" /><circle r="188" strokeDasharray="1 5" strokeWidth="5" strokeOpacity=".7" /><circle r="150" /><circle cx="44" r="104" /><circle cx="-44" r="104" />{round(12).map((a) => { const [x1, y1] = at(150, a, 0), [x2, y2] = at(182, a, 0); return <path key={a} d={`M${x1} ${y1}L${x2} ${y2}`} />; })}<path d="M0-150 130 75H-130ZM0 150-130-75H130Z" strokeOpacity=".55" /></g></svg></div>);
  return <div className="ox-scene ox-gold" aria-hidden><i className="ox-goldrays" /><i className="ox-goldring" /></div>; // everything dark turns to gold
}
