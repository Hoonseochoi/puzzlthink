"use client";

// Home-card pictures for the board and table games, drawn in the shared tile style (see TileFrame).
// Every position here is made up for the picture: no real game or daily puzzle is shown.
import JanggiPiece from '../janggi/JanggiPiece';
import type { PieceType, Side } from '@/lib/janggi';
import { FacePiece, INK, PieceShadow, SvgTile, useTileIds } from './TileFrame';

const SERIF = "Georgia, 'Times New Roman', serif";
const ROUND = 'ui-rounded, system-ui, sans-serif';

/** 벽바둑: mid-game on the 7×7 board — red has walled off a corner, blue is one wall away from closing its own. */
export function WallGoTile() {
  const O = 8, C = 12, at = (k: number) => O + C * k + C / 2;
  const R = '#ff6b4a', B = '#4b7bff';
  return (
    <SvgTile background="radial-gradient(ellipse at 30% 20%, #ffffff, #f4f0e6 70%)">
      <rect x={O} y={O} width={C * 7} height={C * 7} rx={1.5} fill="#fbfaf5" stroke={INK} strokeOpacity={0.22} strokeWidth={0.7} />
      <rect x={O} y={O} width={C * 3} height={C * 2} fill={R} opacity={0.16} />
      <rect x={O + C * 4} y={O + C * 5} width={C * 3} height={C * 2} fill={B} opacity={0.11} />
      <g stroke={INK} strokeOpacity={0.1} strokeWidth={0.5}>
        {Array.from({ length: 6 }, (_, i) => <g key={i}><line x1={O + C * (i + 1)} y1={O} x2={O + C * (i + 1)} y2={O + C * 7} /><line x1={O} y1={O + C * (i + 1)} x2={O + C * 7} y2={O + C * (i + 1)} /></g>)}
      </g>
      <g fill="none" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
        <path d={`M${O} ${O + C * 2}H${O + C * 3}V${O}`} stroke="#e4532f" />
        <path d={`M${O + C * 3} ${O + C * 4}V${O + C * 5}`} stroke="#e4532f" />
        <path d={`M${O + C * 6} ${O + C * 5}H${O + C * 4}V${O + C * 7}`} stroke="#3a64e0" />
        <path d={`M${O + C * 4} ${O + C * 3}H${O + C * 5}`} stroke="#3a64e0" />
        {/* the wall blue is about to place */}
        <path d={`M${O + C * 6} ${O + C * 5}H${O + C * 7}`} stroke="#3a64e0" strokeOpacity={0.45} strokeDasharray="2.2 2.4" />
      </g>
      <FacePiece x={at(1)} y={at(1)} r={5.1} color={R} />
      <FacePiece x={at(2)} y={at(4)} r={5.1} color={R} look={0.5} />
      <FacePiece x={at(4)} y={at(2)} r={5.1} color={B} shape="square" look={-0.5} />
      <FacePiece x={at(6)} y={at(6)} r={5.1} color={B} shape="square" />
    </SvgTile>
  );
}

/** 벽바둑 II: the broadcast's coral board in its grey frame, three players, a round piece turning its corner. */
export function WallGo2Tile() {
  const O = 9, C = 82 / 7, at = (k: number) => O + C * k + C / 2, ln = (k: number) => O + C * k;
  const RED = '#e2474f', BLUE = '#2b9fd8', YEL = '#e0ab2c';
  const piece = (c: number, r: number, color: string, square: boolean) => {
    const x = at(c), y = at(r), s = 3.9;
    return <g key={`${c}${r}`}>
      <PieceShadow x={x} y={y} r={s} />
      {square ? <rect x={x - s} y={y - s} width={s * 2} height={s * 2} rx={1.6} fill={color} stroke="#fff" strokeOpacity={0.85} strokeWidth={0.7} />
        : <circle cx={x} cy={y} r={s} fill={color} stroke="#fff" strokeOpacity={0.85} strokeWidth={0.7} />}
      <ellipse cx={x - 1.3} cy={y - 1.6} rx={1.5} ry={0.8} fill="#fff" opacity={0.35} transform={`rotate(-28 ${x - 1.3} ${y - 1.6})`} />
    </g>;
  };
  return (
    <SvgTile background="linear-gradient(145deg, #7b7e87, #5c5f67)">
      <rect x={O - 1.2} y={O - 1.2} width={84.4} height={84.4} rx={2.4} fill="#f3c6ba" />
      <rect x={O} y={O} width={82} height={82} rx={1.4} fill="#e79b8a" />
      <rect x={O} y={O} width={C * 2} height={C * 3} fill={RED} opacity={0.26} />
      <rect x={ln(5)} y={ln(4)} width={C * 2} height={C * 3} fill={BLUE} opacity={0.24} />
      <g stroke="#c97b6b" strokeWidth={0.5}>
        {Array.from({ length: 6 }, (_, i) => <g key={i}><line x1={ln(i + 1)} y1={O} x2={ln(i + 1)} y2={O + 82} /><line x1={O} y1={ln(i + 1)} x2={O + 82} y2={ln(i + 1)} /></g>)}
      </g>
      <g fill="none" stroke="#2f3136" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <path d={`M${O} ${ln(3)}H${ln(2)}V${O}`} />
        <path d={`M${O + 82} ${ln(4)}H${ln(5)}V${O + 82}`} />
        <path d={`M${ln(5)} ${ln(2)}H${ln(6)}`} />
        <path d={`M${ln(2)} ${ln(4)}V${ln(5)}`} />
      </g>
      {/* the round piece's bent move: one step right, one step down */}
      <path d={`M${at(3)} ${at(2)}H${at(4)}V${at(3) - 4.4}`} fill="none" stroke="#fff" strokeWidth={1} strokeDasharray="1.6 1.6" strokeLinecap="round" opacity={0.95} />
      <circle cx={at(4)} cy={at(3)} r={3.9} fill="none" stroke="#fff" strokeWidth={0.8} strokeDasharray="1.4 1.2" />
      {piece(0, 1, RED, true)}{piece(4, 5, RED, false)}
      {piece(6, 5, BLUE, true)}{piece(1, 4, BLUE, false)}
      {piece(5, 1, YEL, true)}{piece(3, 2, YEL, false)}
    </SvgTile>
  );
}

/** 십이장기: red's 子 has just taken green's 子 (now in red's hand), and green's 相 eyes the square. */
const JG: [number, number, PieceType, Side][] = [[0, 0, 'jang', 1], [0, 1, 'wang', 1], [0, 2, 'sang', 1], [1, 1, 'ja', 0], [3, 0, 'sang', 0], [3, 1, 'wang', 0], [3, 2, 'jang', 0]];
export function JanggiTile() {
  const C = 19, X = 21.5, Y = 12, cell = (r: number, c: number) => [X + c * C, Y + r * C] as const;
  const VER = '#ff5b3a', JADE = '#17c39a';
  const [fx, fy] = cell(2, 1), [tx, ty] = cell(1, 1);
  return (
    <SvgTile background="radial-gradient(ellipse at 50% 35%, #2b303b, #12141a 75%)">
      {Array.from({ length: 12 }, (_, i) => {
        const r = Math.floor(i / 3), c = i % 3, [x, y] = cell(r, c);
        return <rect key={i} x={x + 0.8} y={y + 0.8} width={C - 1.6} height={C - 1.6} rx={3} fill={r === 0 ? JADE : r === 3 ? VER : '#fff'} opacity={r === 0 || r === 3 ? 0.15 : 0.05} />;
      })}
      {/* last move: from the dashed square up onto green's piece */}
      <rect x={fx + 1.6} y={fy + 1.6} width={C - 3.2} height={C - 3.2} rx={2.6} fill="none" stroke={VER} strokeOpacity={0.55} strokeWidth={0.7} strokeDasharray="1.6 1.4" />
      <path d={`M${fx + C / 2 - 3} ${fy + C / 2 + 1.4}L${fx + C / 2} ${fy + C / 2 - 1.8}L${fx + C / 2 + 3} ${fy + C / 2 + 1.4}`} fill="none" stroke={VER} strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />
      <rect x={tx - 0.4} y={ty - 0.4} width={C + 0.8} height={C + 0.8} rx={3.6} fill="none" stroke={VER} strokeOpacity={0.35} strokeWidth={2.4} />
      {JG.map(([r, c, type, owner]) => { const [x, y] = cell(r, c); return <JanggiPiece key={`${r}${c}`} type={type} owner={owner} flipped={owner === 1} showReading={false} x={x + 1.2} y={y + 1.2} size={C - 2.4} />; })}
      {/* the hands: green's is empty, red holds the captured 子 */}
      <rect x={4} y={Y} width={14.5} height={C} rx={3} fill="none" stroke={JADE} strokeOpacity={0.4} strokeWidth={0.6} strokeDasharray="1.5 1.3" />
      <rect x={81.5} y={Y + 3 * C} width={14.5} height={C} rx={3} fill={VER} fillOpacity={0.12} stroke={VER} strokeOpacity={0.45} strokeWidth={0.6} />
      <JanggiPiece type="ja" owner={0} showReading={false} x={82.6} y={Y + 3 * C + 2.8} size={12.3} />
    </SvgTile>
  );
}

/** 스도쿠: the top-left of a 9×9 board (six cells and the edge of the seventh), one cell picked (its row, column and box lit) and a few pencil marks. */
const SU = [
  [8, 7, 4, 1, 2, 9, 3], [9, 2, 1, 6, 5, 3, 8], [3, 5, 6, 4, 7, 8, 9], [2, 1, 8, 9, 6, 5, 7],
  [5, 6, 9, 3, 4, 7, 2], [7, 4, 3, 8, 1, 2, 5], [1, 8, 7, 2, 9, 6, 4],
];
// g = given, u = the player's digit, . = empty
const SU_MASK = ['g.g.g.g', '.g.u.g.', 'g..gu.g', '.gu.g..', 'g..g.g.', '..g.u.g', 'g...g..'];
const SU_PENCIL: Record<string, number[]> = { '1,0': [4, 9], '3,0': [2, 7] };
export function SudokuTile() {
  const O = 6, C = 14.6, sel = [2, 4] as const, v = SU[sel[0]][sel[1]];
  const lit = (r: number, c: number) => r === sel[0] || c === sel[1] || (Math.floor(r / 3) === 0 && Math.floor(c / 3) === 1);
  return (
    <SvgTile background="#ffffff">
      {SU.flatMap((row, r) => row.map((_, c) => {
        const on = r === sel[0] && c === sel[1], same = SU_MASK[r][c] !== '.' && SU[r][c] === v;
        return <rect key={`b${r}${c}`} x={O + c * C} y={O + r * C} width={C} height={C} fill={on ? '#bcd0ff' : same ? '#d7e2ff' : lit(r, c) ? '#edf2ff' : '#fff'} />;
      }))}
      <g stroke={INK} strokeOpacity={0.14} strokeWidth={0.45}>
        {Array.from({ length: 7 }, (_, i) => <g key={i}><line x1={O + C * i} y1={O} x2={O + C * i} y2={100} /><line x1={O} y1={O + C * i} x2={100} y2={O + C * i} /></g>)}
      </g>
      <g stroke={INK} strokeWidth={1.3} strokeLinecap="square">
        <line x1={O} y1={O} x2={100} y2={O} /><line x1={O} y1={O} x2={O} y2={100} />
        <line x1={O + 3 * C} y1={O} x2={O + 3 * C} y2={100} /><line x1={O + 6 * C} y1={O} x2={O + 6 * C} y2={100} />
        <line x1={O} y1={O + 3 * C} x2={100} y2={O + 3 * C} /><line x1={O} y1={O + 6 * C} x2={100} y2={O + 6 * C} />
      </g>
      <rect x={O + sel[1] * C + 0.7} y={O + sel[0] * C + 0.7} width={C - 1.4} height={C - 1.4} rx={1.2} fill="none" stroke="#3c6cf0" strokeWidth={1.1} />
      {SU.flatMap((row, r) => row.map((n, c) => {
        const m = SU_MASK[r][c], x = O + c * C + C / 2, y = O + r * C + C / 2;
        if (r > 5 || c > 5) return null; // the 7th row and column only peek in at the edge
        if (m === '.') return (SU_PENCIL[`${r},${c}`] ?? []).map((p) => <text key={`p${r}${c}${p}`} x={O + c * C + 2.6 + ((p - 1) % 3) * 4.7} y={O + r * C + 4.3 + Math.floor((p - 1) / 3) * 4.6} textAnchor="middle" fontSize={3.8} fontWeight={700} fill="#7d89a1" fontFamily={ROUND}>{p}</text>);
        return <text key={`n${r}${c}`} x={x} y={y + 3.4} textAnchor="middle" fontSize={9.4} fontWeight={m === 'g' ? 800 : 700} fill={m === 'g' ? '#293634' : '#3c6cf0'} fontFamily={ROUND}>{n}</text>;
      }))}
    </SvgTile>
  );
}

/** 네모 세기: a 5×5 number board; one rectangle adds up to the target, another already counted. */
const NM = [[3, 7, 1, 9, 4], [6, 2, 5, 8, 1], [4, 3, 1, 2, 7], [8, 6, 3, 9, 5], [1, 5, 7, 9, 4]];
export function NemoCountTile() {
  const id = useTileIds();
  const O = 12.5, Y = 19, C = 15, GOLD = '#ffcf3f';
  return (
    <SvgTile background="radial-gradient(ellipse at 50% 30%, #474c74, #23253d 75%)">
      <defs><linearGradient id={id('t')} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f4f3f8" /><stop offset="1" stopColor="#d3d2de" /></linearGradient></defs>
      {/* target: rings and the number */}
      <g transform="translate(70 10.5)">
        <rect x={-8} y={-6} width={28} height={12} rx={6} fill="#14152a" stroke={GOLD} strokeOpacity={0.7} strokeWidth={0.7} />
        <circle cx={-1.6} cy={0} r={3.6} fill="none" stroke={GOLD} strokeWidth={0.9} /><circle cx={-1.6} cy={0} r={1.4} fill={GOLD} />
        <text x={10.5} y={3.5} textAnchor="middle" fontSize={9.5} fontWeight={800} fill={GOLD} fontFamily={SERIF}>20</text>
      </g>
      {/* found so far: two of three */}
      {[0, 1, 2].map((k) => <rect key={k} x={O + k * 6.5} y={7.5} width={5} height={5} rx={1.2} fill={k < 2 ? GOLD : 'none'} stroke={GOLD} strokeOpacity={0.7} strokeWidth={0.7} />)}
      <rect x={O - 1.2} y={Y - 1.2} width={C * 5 + 2.4} height={C * 5 + 2.4} rx={2.6} fill="#14152a" />
      {NM.flatMap((row, r) => row.map((v, c) => (
        <g key={`${r}${c}`}>
          <rect x={O + c * C + 0.6} y={Y + r * C + 0.6} width={C - 1.2} height={C - 1.2} rx={2} fill={`url(#${id('t')})`} />
          <text x={O + c * C + C / 2} y={Y + r * C + C / 2 + 3.6} textAnchor="middle" fontSize={10} fontWeight={800} fill="#15161d" fontFamily={SERIF}>{v}</text>
        </g>
      )))}
      <rect x={O + 2 * C + 0.2} y={Y + 4 * C + 0.2} width={3 * C - 0.4} height={C - 0.4} rx={2.4} fill={GOLD} fillOpacity={0.12} stroke={GOLD} strokeOpacity={0.6} strokeWidth={1} strokeDasharray="2 1.6" />
      <rect x={O + C + 0.2} y={Y + C + 0.2} width={2 * C - 0.4} height={3 * C - 0.4} rx={2.4} fill={GOLD} fillOpacity={0.22} stroke={GOLD} strokeWidth={1.8} />
    </SvgTile>
  );
}

/** 러시안 룰렛: the six-chamber cylinder seen end-on, two rounds loaded, the top chamber under the firing mark. */
export function RouletteTile() {
  const id = useTileIds();
  const cx = 50, cy = 55, CYAN = '#65e5ff';
  const ch = (k: number) => { const a = ((k * 60 - 90) * Math.PI) / 180; return [cx + Math.cos(a) * 19, cy + Math.sin(a) * 19] as const; };
  const notch = (k: number) => { const a = ((k * 60 - 60) * Math.PI) / 180; return [cx + Math.cos(a) * 31.5, cy + Math.sin(a) * 31.5] as const; };
  return (
    <SvgTile background="radial-gradient(ellipse at 50% 40%, #1f2a38, #0b1018 75%)">
      <defs>
        <radialGradient id={id('s')} cx="0.38" cy="0.32" r="0.8"><stop offset="0" stopColor="#8a98a8" /><stop offset="0.45" stopColor="#4a5666" /><stop offset="1" stopColor="#1d242e" /></radialGradient>
        <radialGradient id={id('b')} cx="0.38" cy="0.32" r="0.75"><stop offset="0" stopColor="#ffe08a" /><stop offset="0.6" stopColor="#d79a35" /><stop offset="1" stopColor="#8a5a1a" /></radialGradient>
      </defs>
      {/* spin arc */}
      <path d={`M${cx + 40 * Math.cos(2.6)} ${cy + 40 * Math.sin(2.6)}A40 40 0 0 1 ${cx + 40 * Math.cos(3.75)} ${cy + 40 * Math.sin(3.75)}`} fill="none" stroke={CYAN} strokeOpacity={0.45} strokeWidth={1.6} strokeLinecap="round" />
      <path d={`M${cx + 40 * Math.cos(3.75) - 3.2} ${cy + 40 * Math.sin(3.75) + 0.6}L${cx + 40 * Math.cos(3.75)} ${cy + 40 * Math.sin(3.75)}L${cx + 40 * Math.cos(3.75) + 0.4} ${cy + 40 * Math.sin(3.75) + 3.3}`} fill="none" stroke={CYAN} strokeOpacity={0.45} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx={cx} cy={cy + 33} rx={28} ry={4} fill="#000" opacity={0.35} />
      <circle cx={cx} cy={cy} r={33} fill={`url(#${id('s')})`} stroke="#0a0e13" strokeWidth={1} />
      {Array.from({ length: 6 }, (_, k) => { const [x, y] = notch(k); return <circle key={`n${k}`} cx={x} cy={y} r={4.2} fill="#0b1018" />; })}
      <circle cx={cx} cy={cy} r={29} fill="none" stroke="#fff" strokeOpacity={0.08} strokeWidth={0.8} />
      {Array.from({ length: 6 }, (_, k) => {
        const [x, y] = ch(k), loaded = k === 2 || k === 4;
        return <g key={k}>
          <circle cx={x} cy={y} r={7.6} fill="#05080c" stroke="#2c3642" strokeWidth={1} />
          {loaded && <><circle cx={x} cy={y} r={6.2} fill={`url(#${id('b')})`} /><circle cx={x} cy={y} r={2.5} fill="#f1cf7a" stroke="#8a5a1a" strokeWidth={0.5} /></>}
        </g>;
      })}
      <circle cx={cx} cy={cy} r={5} fill="#0e131a" stroke="#56636f" strokeWidth={0.9} />
      {/* firing mark */}
      <circle cx={ch(0)[0]} cy={ch(0)[1]} r={9.3} fill="none" stroke={CYAN} strokeWidth={1.2} />
      <circle cx={ch(0)[0]} cy={ch(0)[1]} r={11} fill="none" stroke={CYAN} strokeOpacity={0.25} strokeWidth={2.4} />
      <path d={`M${cx - 4} 7L${cx + 4} 7L${cx} 13Z`} fill={CYAN} />
    </SvgTile>
  );
}

/** 흑과 백 II: my white tile (its points face up) against the other side's black one, each with its five-step light. */
export function BlackWhite2Tile() {
  const id = useTileIds();
  const RED = '#ef3340';
  const lights = (x: number, on: number) => Array.from({ length: 5 }, (_, k) => {
    const cx = x + (k - 2) * 5.6;
    return <rect key={k} x={cx - 1.7} y={80.3} width={3.4} height={3.4} rx={0.6} transform={`rotate(45 ${cx} 82)`} fill={k < on ? RED : '#fff'} fillOpacity={k < on ? 1 : 0.12} />;
  });
  const tile = (x: number, black: boolean, tilt: number, label: string) => (
    <g transform={`rotate(${tilt} ${x} 46)`}>
      <rect x={x - 14} y={26} width={28} height={40} rx={4.5} fill="#000" opacity={0.35} transform="translate(1.2 2.4)" />
      <rect x={x - 14} y={26} width={28} height={40} rx={4.5} fill={`url(#${id(black ? 'k' : 'w')})`} stroke={black ? '#5a5a64' : '#ffffff'} strokeWidth={1} />
      <rect x={x - 11} y={29} width={22} height={9} rx={3} fill="#fff" opacity={black ? 0.06 : 0.5} />
      <text x={x} y={black ? 53.5 : 52} textAnchor="middle" fontSize={black ? 20 : 15} fontWeight={900} fill={black ? '#f4efe4' : '#0d0d10'} fontFamily={ROUND}>{label}</text>
    </g>
  );
  return (
    <SvgTile background="radial-gradient(ellipse at 50% 45%, #3a1418, #121217 70%)">
      <defs>
        <linearGradient id={id('w')} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffdf8" /><stop offset="1" stopColor="#cfc8ba" /></linearGradient>
        <linearGradient id={id('k')} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a3a42" /><stop offset="1" stopColor="#060607" /></linearGradient>
      </defs>
      <circle cx={50} cy={46} r={7} fill={RED} opacity={0.18} />
      <path d="M47.5 41.5L52.5 50.5M52.5 41.5L47.5 50.5" stroke={RED} strokeWidth={1.6} strokeLinecap="round" />
      {tile(29, false, -7, '27')}{tile(71, true, 7, '?')}
      {lights(29, 3)}{lights(71, 4)}
    </SvgTile>
  );
}
