import type { CSSProperties } from 'react';
import { at, draw, range, Svg, trace, pathD, type Pt } from './LogicScenes';

/**
 * Animated key art for the board games, built like LogicScenes.tsx: a 300×300 SVG whose elements run one-shot
 * classes from globals.css (.ka-pop, .ka-fade, .ka-draw, .ka-out, .ka-move, .ka-drop) at their own delay.
 */

const move = (dx: number, dy: number, s: number, dur = 0.6): CSSProperties => ({ '--dx': `${dx}px`, '--dy': `${dy}px`, '--dur': `${dur}s`, animationDelay: `${s}s` } as CSSProperties);

// Omok family: 9×9 lines, stones one by one, then the five lights up ------------------------------------------------------
const OM = { step: 30, x0: 30 };
const omP = (v: number) => OM.x0 + v * OM.step;
// A makes five along row 4 (2..6); B answers around it.
const OM_MOVES: [number, number, 0 | 1][] = [[3, 4, 0], [4, 5, 1], [5, 4, 0], [3, 3, 1], [4, 4, 0], [5, 3, 1], [2, 4, 0], [2, 5, 1], [6, 4, 0]];
// 뒤집기 오목: blue holds the middle until red flips it.
const FLIP_MOVES: [number, number, 0 | 1][] = [[3, 4, 0], [4, 4, 1], [5, 4, 0], [3, 3, 1], [2, 4, 0], [5, 3, 1], [6, 4, 0]];
const OM_T = (i: number) => 0.4 + i * 0.38;
const OM_DONE = OM_T(OM_MOVES.length);

function OmokBoard({ bg, line, rim }: { bg: string; line: string; rim?: string }) {
  return <>
    <rect x={12} y={12} width={276} height={276} rx={20} fill={bg} stroke={rim ?? 'none'} strokeWidth={2} />
    {range(9).map((i) => <g key={i} stroke={line} strokeWidth={1.2}><line x1={omP(i)} y1={omP(0)} x2={omP(i)} y2={omP(8)} /><line x1={omP(0)} y1={omP(i)} x2={omP(8)} y2={omP(i)} /></g>)}
  </>;
}
const FiveLine = ({ color, s }: { color: string; s: number }) => <>
  <path className="ka-draw" style={draw(4 * OM.step, s, 0.5)} d={`M${omP(2)} ${omP(4)}L${omP(6)} ${omP(4)}`} stroke={color} strokeWidth={22} strokeLinecap="round" opacity={0.35} filter="blur(4px)" />
  <path className="ka-draw" style={draw(4 * OM.step, s, 0.5)} d={`M${omP(2)} ${omP(4)}L${omP(6)} ${omP(4)}`} stroke={color} strokeWidth={4} strokeLinecap="round" />
</>;
function Face({ x, y, color, r = 12.5 }: { x: number; y: number; color: string; r?: number }) {
  return <>
    <circle cx={x} cy={y} r={r} fill={color} stroke="#fff" strokeWidth={2.2} />
    <circle cx={x - r * 0.32} cy={y - r * 0.12} r={r * 0.17} fill="#fff" /><circle cx={x + r * 0.32} cy={y - r * 0.12} r={r * 0.17} fill="#fff" />
  </>;
}

/** 뒤집기 오목: red and blue characters; the last move flips a blue stone red and makes five. */
export function FlipOmokArt() {
  const R = '#ff4d6d', B = '#3fb8ff';
  const moves = FLIP_MOVES;
  const flipAt = OM_T(moves.length) + 0.2;
  return (
    <Svg>
      <OmokBoard bg="#080c12" line="rgba(103,232,255,.3)" rim="rgba(103,232,255,.35)" />
      {moves.map(([x, y, p], i) => (x === 4 && y === 4
        ? <g key={i}><g className="ka-pop" style={at(OM_T(i))}><g className="ka-out" style={at(flipAt)}><Face x={omP(x)} y={omP(y)} color={B} /></g></g><g className="ka-pop" style={at(flipAt + 0.15)}><Face x={omP(x)} y={omP(y)} color={R} /></g></g>
        : <g key={i} className="ka-pop" style={at(OM_T(i))}><Face x={omP(x)} y={omP(y)} color={p ? B : R} /></g>))}
      <g className="ka-pop" style={at(flipAt)}><rect x={omP(4) - 26} y={omP(4) + 22} width={52} height={20} rx={10} fill="#17201e" /><text x={omP(4)} y={omP(4) + 36.5} textAnchor="middle" fontSize={12} fontWeight={900} fill="#67e8ff">FLIP!</text></g>
      <FiveLine color={R} s={flipAt + 0.5} />
    </Svg>
  );
}

/** 블라인드 오목: four colours hide black and white; at the end they show, and black has five. */
export function BlindGomokuArt() {
  const hue = ['#ef4957', '#4e87ed', '#f4cf4b', '#49bf83'];
  return (
    <Svg>
      <OmokBoard bg="#0c1016" line="rgba(255,209,102,.25)" rim="rgba(255,209,102,.3)" />
      {OM_MOVES.map(([x, y], i) => <g key={i} className="ka-pop" style={at(OM_T(i))}><Face x={omP(x)} y={omP(y)} color={hue[(i * 3 + x) % 4]} /></g>)}
      {OM_MOVES.map(([x, y, p], i) => <g key={`r${i}`} className="ka-fade" style={at(OM_DONE + 0.3 + i * 0.06)}>
        <circle cx={omP(x)} cy={omP(y)} r={12.5} fill={p ? '#f4efe4' : '#121317'} stroke={p ? '#fff' : '#555a66'} strokeWidth={2} />
      </g>)}
      <g className="ka-pop" style={at(OM_DONE + 0.2)}><rect x={198} y={18} width={74} height={20} rx={10} fill="#17201e" /><text x={235} y={32.5} textAnchor="middle" fontSize={11} fontWeight={900} fill="#ffd166">REVEAL</text></g>
      <FiveLine color="#ffd166" s={OM_DONE + 1} />
    </Svg>
  );
}

/** 포인트 오목: every stone is bought; the price floats up and the five closes the game. */
export function PointOmokArt() {
  const price = [3, 5, 2, 4, 6, 1, 7, 2, 8];
  return (
    <Svg>
      <defs>
        <radialGradient id="ka-po-b" cx="35%" cy="30%"><stop offset="0" stopColor="#5b5f6b" /><stop offset="1" stopColor="#0c0d10" /></radialGradient>
        <radialGradient id="ka-po-w" cx="35%" cy="30%"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#c9c4b6" /></radialGradient>
      </defs>
      <OmokBoard bg="#d9a35b" line="rgba(74,46,12,.55)" />
      {OM_MOVES.map(([x, y, p], i) => <g key={i}>
        <g className="ka-pop" style={at(OM_T(i))}><circle cx={omP(x)} cy={omP(y)} r={13} fill={p ? 'url(#ka-po-w)' : 'url(#ka-po-b)'} /></g>
        <g className="ka-pop" style={at(OM_T(i))}><g className="ka-out" style={at(OM_T(i) + 0.55)}>
          <rect x={omP(x) - 14} y={omP(y) - 34} width={28} height={17} rx={8.5} fill="#ffcc33" stroke="#8a5a00" strokeWidth={1.5} />
          <text x={omP(x)} y={omP(y) - 21.5} textAnchor="middle" fontSize={11} fontWeight={900} fill="#4a2e00">{price[i]}P</text>
        </g></g>
      </g>)}
      <FiveLine color="#ff4d5e" s={OM_DONE + 0.2} />
    </Svg>
  );
}

// 나인 멘스 모리스: three in a row makes a mill, and an orange piece leaves the board ---------------------------------------------
const MM = (() => {
  const sq = [110, 72, 34], c = 150;
  const pts: Pt[] = sq.flatMap((h) => [[c - h, c - h], [c, c - h], [c + h, c - h], [c + h, c], [c + h, c + h], [c, c + h], [c - h, c + h], [c - h, c]] as Pt[]);
  const moves: [number, 0 | 1][] = [[0, 0], [9, 1], [1, 0], [11, 1], [2, 0]];
  return { sq, c, pts, moves };
})();

export function MorrisArt() {
  const { sq, c, pts } = MM;
  const A = '#3ec9d6', B = '#ff9f43';
  const mill = 0.5 + MM.moves.length * 0.45;
  return (
    <Svg>
      <rect x={14} y={14} width={272} height={272} rx={22} fill="#0d2a2e" />
      <g fill="none" stroke="#7fe6ee" strokeOpacity={0.5} strokeWidth={3}>
        {sq.map((h) => <rect key={h} x={c - h} y={c - h} width={2 * h} height={2 * h} />)}
        <path d={`M${c} ${c - sq[0]}V${c - sq[2]}M${c} ${c + sq[2]}V${c + sq[0]}M${c - sq[0]} ${c}H${c - sq[2]}M${c + sq[2]} ${c}H${c + sq[0]}`} />
      </g>
      {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={5} fill="#7fe6ee" opacity={0.6} />)}
      {MM.moves.map(([p, who], i) => {
        const [x, y] = pts[p];
        const piece = <g className="ka-pop" style={at(0.5 + i * 0.45)}><Face x={x} y={y} color={who ? B : A} r={14} /></g>;
        return who && p === 9 ? <g key={i} className="ka-out" style={at(mill + 0.9)}>{piece}</g> : <g key={i}>{piece}</g>;
      })}
      <path className="ka-draw" style={draw(2 * sq[0], mill, 0.5)} d={`M${c - sq[0]} ${c - sq[0]}H${c + sq[0]}`} stroke={A} strokeWidth={20} strokeLinecap="round" opacity={0.35} filter="blur(4px)" />
      <g className="ka-pop" style={at(mill + 0.5)}><rect x={c - 28} y={c - 12} width={56} height={24} rx={12} fill="#17201e" /><text x={c} y={c + 5} textAnchor="middle" fontSize={13} fontWeight={900} fill={A}>MILL!</text></g>
    </Svg>
  );
}

// 레이저 장기: the beam leaves the base, bounces off two mirrors and hits the blue king ---------------------------------------------
export function LaserJanggiArt() {
  const n = 6, step = 42, x0 = 24, P = (v: number) => x0 + v * step + step / 2;
  const beam: Pt[] = [[0, 5], [0, 1], [4, 1], [4, 4]];
  const len = beam.slice(1).reduce((a, p, i) => a + (Math.abs(p[0] - beam[i][0]) + Math.abs(p[1] - beam[i][1])) * step, 0) - step / 2;
  const hit = 0.8 + 1.6;
  const d = `M${P(0)} ${P(5)}L${P(0)} ${P(1)}L${P(4)} ${P(1)}L${P(4)} ${P(4) - 14}`;
  return (
    <Svg>
      <rect x={x0 - 8} y={x0 - 8} width={n * step + 16} height={n * step + 16} rx={18} fill="#041015" stroke="#59e6ff" strokeOpacity={0.3} strokeWidth={2} />
      {range(n * n).map((i) => <rect key={i} x={x0 + (i % n) * step + 2} y={x0 + Math.floor(i / n) * step + 2} width={step - 4} height={step - 4} rx={6} fill="#59e6ff" opacity={(i + Math.floor(i / n)) % 2 ? 0.05 : 0.1} />)}
      {/* mirrors: / at (0,1), \ at (4,1) */}
      <line x1={P(0) - 14} y1={P(1) + 14} x2={P(0) + 14} y2={P(1) - 14} stroke="#dff9ff" strokeWidth={5} strokeLinecap="round" />
      <line x1={P(4) - 14} y1={P(1) - 14} x2={P(4) + 14} y2={P(1) + 14} stroke="#dff9ff" strokeWidth={5} strokeLinecap="round" />
      <rect x={P(0) - 15} y={P(5) - 15} width={30} height={30} rx={8} fill="#ff4d5e" />
      <path className="ka-draw" style={draw(len, 0.8, 1.6)} d={d} fill="none" stroke="#ff4d5e" strokeWidth={14} strokeLinejoin="round" opacity={0.45} filter="blur(4px)" />
      <path className="ka-draw" style={draw(len, 0.8, 1.6)} d={d} fill="none" stroke="#ffd1d6" strokeWidth={4} strokeLinejoin="round" />
      <g className="ka-out" style={at(hit + 0.35)}>
        <circle cx={P(4)} cy={P(4)} r={15} fill="#3f8cff" stroke="#fff" strokeWidth={2.5} />
        <path d={`M${P(4) - 8} ${P(4) + 4}l2-9 4 5 2-7 2 7 4-5 2 9z`} fill="#fff" />
      </g>
      <circle className="ka-pop" style={at(hit)} cx={P(4)} cy={P(4)} r={22} fill="#ffd1d6" fillOpacity={0.7} filter="blur(6px)" />
      <g className="ka-pop" style={at(hit + 0.4)}><rect x={P(4) - 26} y={P(4) + 16} width={52} height={20} rx={10} fill="#17201e" /><text x={P(4)} y={P(4) + 30.5} textAnchor="middle" fontSize={12} fontWeight={900} fill="#59e6ff">HIT!</text></g>
    </Svg>
  );
}

// 모노레일: rail tiles snap down one by one until the loop through both stations closes ------------------------------------------
const MR = trace([[0, 1], [3, 1], [3, 0], [5, 0], [5, 4], [2, 4], [2, 5], [0, 5], [0, 1]]);

export function MonorailArt() {
  const n = 6, step = 42, x0 = 24, P = (v: number) => x0 + v * step;
  const tiles = MR.slice(0, -1);
  const done = 0.4 + tiles.length * 0.14;
  return (
    <Svg>
      <rect x={x0 - 8} y={x0 - 8} width={n * step + 16} height={n * step + 16} rx={18} fill="#241607" />
      {range(n * n).map((i) => <rect key={i} x={P(i % n) + 2} y={P(Math.floor(i / n)) + 2} width={step - 4} height={step - 4} rx={6} fill="#f3b64a" opacity={0.07} />)}
      {tiles.map(([x, y], i) => <rect key={`${x},${y}`} className="ka-pop" style={at(0.4 + i * 0.14)} x={P(x) + 2} y={P(y) + 2} width={step - 4} height={step - 4} rx={7} fill="#6b4a2f" stroke="#f3b64a" strokeOpacity={0.5} />)}
      <path className="ka-draw" style={draw((MR.length - 1) * step, done, 1.2)} d={`${pathD(MR, P)}Z`} fill="none" stroke="#2a1d14" strokeWidth={14} strokeLinejoin="round" />
      <path className="ka-draw" style={draw((MR.length - 1) * step, done, 1.2)} d={`${pathD(MR, P)}Z`} fill="none" stroke="#e8eef5" strokeWidth={3} strokeLinejoin="round" />
      {[[0, 3], [5, 2]].map(([x, y], i) => <g key={i}>
        <rect x={P(x) + 8} y={P(y) + 8} width={step - 16} height={step - 16} rx={6} fill={i ? '#3fb8ff' : '#ff6b78'} stroke="#fff" strokeWidth={2} />
        <path d={`M${P(x) + step / 2 - 4} ${P(y) + 13}v14M${P(x) + step / 2 - 4} ${P(y) + 13}h9l-3 4 3 4h-9`} stroke="#fff" strokeWidth={2} fill="#fff" />
      </g>)}
      <g className="ka-pop" style={at(done + 1.3)}><rect x={113} y={135} width={74} height={24} rx={12} fill="#17201e" /><text x={150} y={151.5} textAnchor="middle" fontSize={12} fontWeight={900} fill="#f3b64a">LOOP ✓</text></g>
    </Svg>
  );
}

// 벽바둑: red moves two squares, puts up a wall and closes its land ---------------------------------------------------------------
export function WallGoArt() {
  const n = 7, step = 36, x0 = 24, P = (v: number) => x0 + v * step;
  const RED = '#e0283a', BLUE = '#2f6bff';
  const walls: [Pt, Pt, string][] = [[[3, 0], [3, 2], RED], [[0, 3], [2, 3], RED], [[4, 4], [7, 4], BLUE], [[4, 4], [4, 7], BLUE]];
  const s = 1.4;
  return (
    <Svg>
      <rect x={x0 - 8} y={x0 - 8} width={n * step + 16} height={n * step + 16} rx={18} fill="#f6efe2" stroke="#17201e" strokeWidth={3} />
      {range(n + 1).map((i) => <g key={i} stroke="#17201e" strokeOpacity={0.12}><line x1={P(i)} y1={P(0)} x2={P(i)} y2={P(n)} /><line x1={P(0)} y1={P(i)} x2={P(n)} y2={P(i)} /></g>)}
      {range(9).map((i) => <rect key={`r${i}`} className="ka-fade" style={at(s + 1.2 + i * 0.04)} x={P(i % 3) + 1} y={P(Math.floor(i / 3)) + 1} width={step - 2} height={step - 2} fill={RED} fillOpacity={0.16} />)}
      {range(9).map((i) => <rect key={`b${i}`} x={P(4 + (i % 3)) + 1} y={P(4 + Math.floor(i / 3)) + 1} width={step - 2} height={step - 2} fill={BLUE} fillOpacity={0.14} />)}
      {walls.map(([a, b, c], i) => <line key={i} x1={P(a[0])} y1={P(a[1])} x2={P(b[0])} y2={P(b[1])} stroke={c} strokeWidth={6} strokeLinecap="round" />)}
      <path className="ka-draw" style={draw(step, s + 0.7, 0.4)} d={`M${P(3)} ${P(2)}V${P(3)}`} stroke={RED} strokeWidth={6} strokeLinecap="round" />
      <path className="ka-draw" style={draw(step, s + 0.9, 0.4)} d={`M${P(2)} ${P(3)}H${P(3)}`} stroke={RED} strokeWidth={6} strokeLinecap="round" />
      <g className="ka-move" style={move(2 * step, 0, s, 0.55)}><Face x={P(0.5)} y={P(2.5)} color={RED} r={13} /></g>
      <Face x={P(5.5)} y={P(5.5)} color={BLUE} r={13} />
    </Svg>
  );
}

// 십이장기: the red 子 steps forward, takes the green 子 and the 王 walks into the enemy camp ----------------------------------------
function JgPiece({ x, y, ch, red }: { x: number; y: number; ch: string; red: boolean }) {
  return <g>
    <rect x={x - 26} y={y - 26} width={52} height={52} rx={12} fill={red ? '#fff1ea' : '#eef8ea'} stroke={red ? '#e0283a' : '#2f9e5a'} strokeWidth={3.5} />
    <text x={x} y={y + 11} textAnchor="middle" fontSize={30} fontWeight={900} fill={red ? '#c81e2f' : '#23804a'} fontFamily="'Noto Serif KR', serif">{ch}</text>
  </g>;
}
export function JanggiArt() {
  const step = 66, x0 = 51, y0 = 18, P = (v: number) => x0 + v * step + step / 2, Q = (v: number) => y0 + v * step + step / 2;
  return (
    <Svg>
      <rect x={x0 - 8} y={y0 - 8} width={3 * step + 16} height={4 * step + 16} rx={18} fill="#2a2008" stroke="#d4af37" strokeWidth={2} />
      {range(12).map((i) => <rect key={i} x={x0 + (i % 3) * step + 2} y={y0 + Math.floor(i / 3) * step + 2} width={step - 4} height={step - 4} rx={8} fill={Math.floor(i / 3) === 0 ? '#3d5a2a' : Math.floor(i / 3) === 3 ? '#5a2a2a' : '#3a3012'} />)}
      <JgPiece x={P(0)} y={Q(0)} ch="相" red={false} /><JgPiece x={P(2)} y={Q(0)} ch="將" red={false} />
      <g className="ka-out" style={at(1.45)}><JgPiece x={P(0)} y={Q(1)} ch="子" red={false} /></g>
      <JgPiece x={P(0)} y={Q(3)} ch="將" red /><JgPiece x={P(2)} y={Q(3)} ch="相" red />
      <g className="ka-move" style={move(0, -step, 0.9, 0.55)}><JgPiece x={P(0)} y={Q(2)} ch="子" red /></g>
      <g className="ka-move" style={move(0, -step, 2.2, 0.6)}><JgPiece x={P(1)} y={Q(1)} ch="王" red /></g>
      <g className="ka-pop" style={at(3)}><rect x={P(1) - 34} y={Q(2) - 11} width={68} height={22} rx={11} fill="#17201e" /><text x={P(1)} y={Q(2) + 4} textAnchor="middle" fontSize={12} fontWeight={900} fill="#d4af37">입성!</text></g>
    </Svg>
  );
}

// 러시아장기: a big cup swallows a small one and finishes the line --------------------------------------------------------------------
function Cup({ x, y, size, red }: { x: number; y: number; size: 0 | 1 | 2; red: boolean }) {
  const w = [30, 42, 54][size], h = w * 0.95;
  const c = red ? ['#ff6b6b', '#c81e2f'] : ['#5ba8ff', '#1f5fc8'];
  return <g>
    <ellipse cx={x} cy={y + h / 2} rx={w / 2} ry={5} fill="#000" opacity={0.3} />
    <path d={`M${x - w / 2} ${y + h / 2}L${x - w * 0.32} ${y - h / 2}H${x + w * 0.32}L${x + w / 2} ${y + h / 2}Z`} fill={c[0]} stroke={c[1]} strokeWidth={2.5} strokeLinejoin="round" />
    <path d={`M${x - w * 0.24} ${y - h * 0.3}L${x - w * 0.3} ${y + h * 0.35}`} stroke="#fff" strokeOpacity={0.55} strokeWidth={3} strokeLinecap="round" />
  </g>;
}
export function RussianJanggiArt() {
  const step = 82, x0 = 27, P = (v: number) => x0 + v * step + step / 2;
  return (
    <Svg>
      <rect x={x0 - 8} y={x0 - 8} width={3 * step + 16} height={3 * step + 16} rx={20} fill="#2a1d14" />
      {range(9).map((i) => <rect key={i} x={x0 + (i % 3) * step + 3} y={x0 + Math.floor(i / 3) * step + 3} width={step - 6} height={step - 6} rx={12} fill="#6b4a2f" />)}
      <Cup x={P(0)} y={P(0)} size={1} red /><Cup x={P(1)} y={P(1)} size={2} red />
      <Cup x={P(2)} y={P(0)} size={1} red={false} /><Cup x={P(0)} y={P(2)} size={0} red={false} />
      <g className="ka-out" style={at(1.6)}><Cup x={P(2)} y={P(2)} size={0} red={false} /></g>
      <g className="ka-move" style={move(step, 0, 0.9, 0.7)}><Cup x={P(1)} y={P(2)} size={2} red /></g>
      <path className="ka-draw" style={draw(2 * Math.SQRT2 * step, 1.9, 0.5)} d={`M${P(0)} ${P(0)}L${P(2)} ${P(2)}`} stroke="#ffcc33" strokeWidth={16} strokeLinecap="round" opacity={0.55} />
    </Svg>
  );
}

// 카드 장기: the next card lights up, its move shows, and the piece jumps onto the king --------------------------------------------------
export function CardJanggiArt() {
  const n = 5, step = 42, x0 = 16, y0 = 45, P = (v: number) => x0 + v * step + step / 2, Q = (v: number) => y0 + v * step + step / 2;
  const cardX = 262;
  return (
    <Svg>
      <rect x={x0 - 6} y={y0 - 6} width={n * step + 12} height={n * step + 12} rx={16} fill="#1a1338" stroke="#8b6cff" strokeOpacity={0.5} strokeWidth={2} />
      {range(n * n).map((i) => <rect key={i} x={x0 + (i % n) * step + 2} y={y0 + Math.floor(i / n) * step + 2} width={step - 4} height={step - 4} rx={6} fill="#2b2160" />)}
      {range(4).map((i) => <rect key={`c${i}`} className="ka-drop" style={at(0.2 + i * 0.12)} x={cardX - 20} y={y0 - 4 + i * 56} width={40} height={52} rx={8} fill={i === 0 ? '#ff5d6c' : '#3a2f6e'} stroke={i === 0 ? '#fff' : '#8b6cff'} strokeWidth={i === 0 ? 2.5 : 1.5} />)}
      <g className="ka-pop" style={at(0.9)}><circle cx={cardX} cy={y0 + 26} r={30} fill="#ff5d6c" opacity={0.45} filter="blur(8px)" /></g>
      {/* the card's move: from the centre, one right and two up */}
      {range(9).map((i) => <rect key={`m${i}`} x={cardX - 15 + (i % 3) * 10} y={y0 + 11 + Math.floor(i / 3) * 10} width={9} height={9} rx={2} fill="#fff" opacity={i === 4 ? 0.9 : 0.25} />)}
      <rect x={cardX + 5} y={y0 + 1} width={9} height={9} rx={2} fill="#ffd166" />
      {[[3, 1], [1, 1], [2, 0]].map(([x, y], i) => <circle key={i} className="ka-pop" style={at(1.2 + i * 0.1)} cx={P(x)} cy={Q(y)} r={8} fill="#ff5d6c" fillOpacity={0.7} />)}
      <g className="ka-out" style={at(2.15)}><rect x={P(3) - 17} y={Q(1) - 17} width={34} height={34} rx={8} fill="#3f8cff" stroke="#fff" strokeWidth={2} /><path d={`M${P(3) - 8} ${Q(1) + 4}l2-9 4 5 2-7 2 7 4-5 2 9z`} fill="#fff" /></g>
      <g className="ka-move" style={move(step, -2 * step, 1.6, 0.6)}><rect x={P(2) - 17} y={Q(3) - 17} width={34} height={34} rx={8} fill="#ff5d6c" stroke="#fff" strokeWidth={2} /></g>
      <rect x={P(0) - 17} y={Q(4) - 17} width={34} height={34} rx={8} fill="#ff5d6c" stroke="#fff" strokeWidth={2} />
      <rect x={P(1) - 17} y={Q(0) - 17} width={34} height={34} rx={8} fill="#3f8cff" stroke="#fff" strokeWidth={2} />
    </Svg>
  );
}

// 컬러 링크: stones go down by turns until a pair can no longer be joined — "불가능!" ----------------------------------------------------
export function ColorLinkDuelArt() {
  const n = 5, step = 52, x0 = 20, P = (v: number) => x0 + v * step + step / 2;
  const C = { r: '#ff5d6c', b: '#4aa3ff', g: '#3ddc84', y: '#ffc83d' };
  const stones: [number, number, string][] = [[0, 0, C.r], [4, 4, C.r], [4, 0, C.b], [0, 4, C.b], [2, 1, C.g], [2, 4, C.g], [1, 2, C.y], [3, 2, C.y]];
  const done = 0.4 + stones.length * 0.3;
  return (
    <Svg>
      <rect x={x0 - 8} y={x0 - 8} width={n * step + 16} height={n * step + 16} rx={20} fill="#15122b" stroke="#7c6cff" strokeOpacity={0.4} strokeWidth={2} />
      {range(n * n).map((i) => <rect key={i} x={x0 + (i % n) * step + 2} y={x0 + Math.floor(i / n) * step + 2} width={step - 4} height={step - 4} rx={9} fill="#ffffff" opacity={0.06} />)}
      <path className="ka-draw" style={draw(4 * step, done, 0.8)} d={`M${P(0)} ${P(0)}L${P(0)} ${P(2)}`} stroke={C.r} strokeWidth={12} strokeLinecap="round" fill="none" />
      <path className="ka-draw" style={draw(4 * step, done + 0.3, 0.8)} d={`M${P(4)} ${P(0)}L${P(4)} ${P(2)}`} stroke={C.b} strokeWidth={12} strokeLinecap="round" fill="none" />
      {stones.map(([x, y, c], i) => <g key={i} className="ka-pop" style={at(0.4 + i * 0.3)}><Face x={P(x)} y={P(y)} color={c} r={17} /></g>)}
      <g className="ka-pop" style={at(done + 1.3)}>
        <circle cx={150} cy={P(3)} r={30} fill="#ff4d5e" opacity={0.3} filter="blur(8px)" />
        <rect x={96} y={P(3) - 14} width={108} height={28} rx={14} fill="#17201e" stroke="#ff4d5e" strokeWidth={2} />
        <text x={150} y={P(3) + 5} textAnchor="middle" fontSize={14} fontWeight={900} fill="#ff6b78">불가능 선언!</text>
      </g>
    </Svg>
  );
}

// 3층 오목: rose and sky characters stack into towers on a dark hex lattice; three rose third levels in a row link up and win -------
const TSO_R = '#ff5470', TSO_B = '#3fb8ff', TSO_GD = '#ffcf4a';
const tsoX = (q: number, r: number) => 150 + (q + r / 2) * 40;
const tsoY = (q: number, r: number) => 156 + r * 40 * 0.866;
/** A stack seen from above at a slight tilt: lower stones peek out under the top one; a floor chip on 2F / 3F. */
function TsoTower({ q, r, cols }: { q: number; r: number; cols: string[] }) {
  const x = tsoX(q, r), y = tsoY(q, r), h = cols.length;
  return <g>
    <ellipse cx={x} cy={y + 5} rx={15} ry={7} fill="#000" opacity={0.45} />
    {cols.map((c, k) => k < h - 1 && <circle key={k} cx={x} cy={y - k * 5} r={13} fill={c} stroke="#fff" strokeOpacity={0.45} strokeWidth={1.4} />)}
    {h === 3 && <circle cx={x} cy={y - (h - 1) * 5} r={18} fill={TSO_GD} opacity={0.35} filter="blur(4px)" />}
    <g transform={`translate(0 ${-(h - 1) * 5})`}><Face x={x} y={y} color={cols[h - 1]} r={13} /></g>
    {h === 3 && <circle cx={x} cy={y - 10} r={13} fill="none" stroke={TSO_GD} strokeWidth={2.4} />}
    {h > 1 && <g><rect x={x + 7} y={y - (h - 1) * 5 - 22} width={19} height={12} rx={6} fill={h === 3 ? TSO_GD : '#14111f'} stroke={h === 3 ? '#7a4d00' : 'rgba(255,255,255,.5)'} strokeWidth={1} />
      <text x={x + 16.5} y={y - (h - 1) * 5 - 13} textAnchor="middle" fontSize={8.5} fontWeight={900} fill={h === 3 ? '#1a1206' : '#fff'}>{h}F</text></g>}
  </g>;
}
export function ThreeStoryOmokArt() {
  const R = 3;
  const pts: [number, number][] = [];
  for (let q = -R; q <= R; q++) for (let r = -R; r <= R; r++) if (Math.abs(q + r) <= R) pts.push([q, r]);
  const hex = [[R, 0], [0, R], [-R, R], [-R, 0], [0, -R], [R, -R]].map(([q, r]) => `${tsoX(q * 1.28, r * 1.28).toFixed(1)},${tsoY(q * 1.28, r * 1.28).toFixed(1)}`).join(' ');
  const lines: [number, number, number, number][] = [];
  for (let k = -R; k <= R; k++) {
    const a = Math.max(-R, -R - k), b = Math.min(R, R - k);
    lines.push([tsoX(a, k), tsoY(a, k), tsoX(b, k), tsoY(b, k)]); // along q
    lines.push([tsoX(k, a), tsoY(k, a), tsoX(k, b), tsoY(k, b)]); // along r
    lines.push([tsoX(a, -k - a), tsoY(a, -k - a), tsoX(b, -k - b), tsoY(b, -k - b)]); // along q = -r - k
  }
  const towers: { q: number; r: number; cols: string[] }[] = [
    { q: -2, r: 1, cols: [TSO_B] }, { q: 1, r: -2, cols: [TSO_R, TSO_B] }, { q: 2, r: 0, cols: [TSO_B, TSO_R, TSO_B] }, { q: -1, r: 2, cols: [TSO_R] },
    { q: 0, r: 1, cols: [TSO_B, TSO_B] }, { q: -2, r: -1, cols: [TSO_R, TSO_B, TSO_R] }, { q: -1, r: -1, cols: [TSO_B, TSO_R, TSO_R] },
  ];
  return (
    <Svg>
      <polygon points={hex} fill="#130f22" stroke={TSO_GD} strokeOpacity={0.6} strokeWidth={2} />
      {lines.map(([x1, y1, x2, y2], i) => <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={TSO_GD} strokeOpacity={0.22} strokeWidth={1.2} />)}
      {pts.map(([q, r]) => <circle key={`${q},${r}`} cx={tsoX(q, r)} cy={tsoY(q, r)} r={2} fill={TSO_GD} opacity={0.4} />)}
      <path className="ka-draw" style={draw(80, 3.0, 0.6)} d={`M${tsoX(-2, -1)} ${tsoY(-2, -1) - 10}L${tsoX(0, -1)} ${tsoY(0, -1) - 10}`} stroke={TSO_GD} strokeWidth={14} strokeLinecap="round" opacity={0.35} filter="blur(4px)" />
      <path className="ka-draw" style={draw(80, 3.0, 0.6)} d={`M${tsoX(-2, -1)} ${tsoY(-2, -1) - 10}L${tsoX(0, -1)} ${tsoY(0, -1) - 10}`} stroke="#fff6d6" strokeWidth={3.5} strokeLinecap="round" />
      {towers.map((t, i) => <g key={i} className="ka-pop" style={at(0.3 + i * 0.28)}><TsoTower {...t} /></g>)}
      <g className="ka-drop" style={at(2.4)}><TsoTower q={0} r={-1} cols={[TSO_B, TSO_B, TSO_R]} /></g>
    </Svg>
  );
}

// 4인 3목: four colours stack on a 4×4 board; seen from above, green makes three --------------------------------------------------------
export function FourThreeArt() {
  const step = 62, x0 = 26, P = (v: number) => x0 + v * step + step / 2;
  const col = ['#ff5d6c', '#4aa3ff', '#3ddc84', '#ffc83d'];
  const tops: [number, number, number, number][] = [[0, 0, 1, 1], [2, 0, 3, 1], [1, 1, 0, 2], [3, 1, 2, 1], [0, 2, 3, 1], [2, 2, 1, 2], [1, 3, 0, 1], [3, 3, 3, 2], [1, 2, 2, 1]];
  return (
    <Svg>
      <rect x={x0 - 8} y={x0 - 8} width={4 * step + 16} height={4 * step + 16} rx={20} fill="#3a2a18" />
      {range(16).map((i) => <rect key={i} x={x0 + (i % 4) * step + 3} y={x0 + Math.floor(i / 4) * step + 3} width={step - 6} height={step - 6} rx={10} fill="#5a4128" />)}
      {tops.map(([x, y, c, h], i) => <g key={i} className="ka-pop" style={at(0.3 + i * 0.15)}>
        {h > 1 && <circle cx={P(x)} cy={P(y) + 4} r={21} fill="#000" opacity={0.35} />}
        <Face x={P(x)} y={P(y)} color={col[c]} r={19} />
        {h > 1 && <text x={P(x) + 18} y={P(y) - 15} fontSize={10} fontWeight={900} fill="#ffcc33">{h}F</text>}
      </g>)}
      {[[0, 3], [2, 1]].map(([x, y], i) => <g key={`d${i}`} className="ka-drop" style={at(1.8 + i * 0.5)}><Face x={P(x)} y={P(y)} color={col[2]} r={19} /></g>)}
      <path className="ka-draw" style={draw(2 * Math.SQRT2 * step, 3.1, 0.5)} d={`M${P(0)} ${P(3)}L${P(2)} ${P(1)}`} stroke="#3ddc84" strokeWidth={8} strokeLinecap="round" opacity={0.9} />
    </Svg>
  );
}

// 망각의 지뢰: numbers flash and fade as the walker steps; the third treasure turns up --------------------------------------------------
export function MineOblivionArt() {
  const n = 6, step = 42, x0 = 24, P = (v: number) => x0 + v * step + step / 2;
  const walk: [number, number, number][] = [[0, 5, 1], [1, 5, 2], [1, 4, 1], [2, 4, 3], [2, 3, 2], [3, 3, 1], [3, 2, 0], [4, 2, 2]];
  const t = (i: number) => 0.5 + i * 0.42;
  const end = walk[walk.length - 1];
  return (
    <Svg>
      <rect x={x0 - 8} y={x0 - 8} width={n * step + 16} height={n * step + 16} rx={18} fill="#14120c" stroke="#ffcc33" strokeOpacity={0.4} strokeWidth={2} />
      {range(n * n).map((i) => <rect key={i} x={x0 + (i % n) * step + 2} y={x0 + Math.floor(i / n) * step + 2} width={step - 4} height={step - 4} rx={6} fill="#2a2618" />)}
      {walk.map(([x, y, v], i) => <g key={i}>
        <rect className="ka-fade" style={at(t(i))} x={x0 + x * step + 2} y={x0 + y * step + 2} width={step - 4} height={step - 4} rx={6} fill="#5a4a1a" />
        <g className="ka-pop" style={at(t(i))}><g className="ka-out" style={at(t(i) + 0.9)}><text x={P(x)} y={P(y) + 8} textAnchor="middle" fontSize={22} fontWeight={900} fill="#ffcc33">{v}</text></g></g>
      </g>)}
      {walk.map(([x, y], i) => <g key={`w${i}`} className="ka-pop" style={at(t(i))}><g className="ka-out" style={at(t(i + 1))}><Face x={P(x)} y={P(y)} color="#ffcc33" r={14} /></g></g>)}
      <g className="ka-pop" style={at(t(walk.length))}><Face x={P(end[0])} y={P(end[1])} color="#ffcc33" r={14} /></g>
      <g className="ka-pop" style={at(t(walk.length) + 0.2)}>
        <circle cx={P(5)} cy={P(1)} r={22} fill="#ffcc33" opacity={0.4} filter="blur(6px)" />
        <rect x={P(5) - 14} y={P(1) - 10} width={28} height={20} rx={4} fill="#c88a1a" stroke="#fff3c4" strokeWidth={2} /><rect x={P(5) - 14} y={P(1) - 3} width={28} height={3} fill="#fff3c4" />
      </g>
      <circle cx={P(1)} cy={P(1)} r={9} fill="#3a1414" stroke="#ff4d5e" strokeWidth={2} opacity={0.6} />
    </Svg>
  );
}
