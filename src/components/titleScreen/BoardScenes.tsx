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
      <circle className="ka-pop" style={at(hit)} cx={P(4)} cy={P(4)} r={22} fill="#ffd1d6" opacity={0.7} filter="blur(6px)" />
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
