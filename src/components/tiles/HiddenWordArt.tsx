"use client";

// Home-card picture for 히든 워드 and its 확장판: the sealed word over three guesses and how close each one came.
// The guessed words are drawn as blank letter chips (no words to translate); only the scores are written.
import { SvgTile, useTileIds } from './TileFrame';

const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';
const ROUND = 'ui-rounded, system-ui, sans-serif';

const LOOK = {
  basic: { bg: 'radial-gradient(ellipse at 50% 22%, #3a6b35, #0f1a12 72%)', gold: '#ffc857', chip: '#eef4e6', rows: [[2, 96, '#ff5d73'], [3, 88, '#a8ef70'], [2, 61, '#3fd0c9']] },
  plus: { bg: 'radial-gradient(ellipse at 88% 0%, rgba(255,122,217,.45), transparent 55%), radial-gradient(ellipse at 50% 28%, #4a3590, #0c0a14 74%)', gold: '#ffd66b', chip: '#f1eaff', rows: [[2, 97, '#ff5d73'], [2, 91, '#ffc857'], [3, 85, '#b79cff']] },
} as const;

export function HiddenWordArt({ plus = false }: { plus?: boolean }) {
  const id = useTileIds();
  const L = LOOK[plus ? 'plus' : 'basic'];
  return (
    <SvgTile background={L.bg} style={plus ? { borderColor: '#1a1233' } : undefined}>
      <defs>
        <linearGradient id={id('g')} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe9a6" /><stop offset="1" stopColor="#e0a83a" /></linearGradient>
      </defs>
      {plus && <>
        <rect x={1.6} y={1.6} width={96.8} height={96.8} rx={5} fill="none" stroke={L.gold} strokeOpacity={0.45} strokeWidth={0.8} />
        {[[86, 12, 1.6], [10, 88, 1.2], [92, 72, 1]].map(([x, y, s], k) => <path key={k} d={`M${x} ${y - s * 2.2}Q${x} ${y} ${x + s * 2.2} ${y}Q${x} ${y} ${x} ${y + s * 2.2}Q${x} ${y} ${x - s * 2.2} ${y}Q${x} ${y} ${x} ${y - s * 2.2}Z`} fill={L.gold} opacity={0.8} />)}
        <circle cx={11} cy={11} r={6} fill={`url(#${id('g')})`} />
        <path d="M11 8V14M8 11H14" stroke="#2a1a04" strokeWidth={1.8} strokeLinecap="round" />
      </>}
      {/* the sealed word: a key and three hidden letters */}
      <rect x={21} y={10} width={58} height={19} rx={5} fill="#000" fillOpacity={0.32} stroke={L.gold} strokeOpacity={0.6} strokeWidth={0.8} />
      <g fill="none" stroke={L.gold} strokeWidth={1.5} strokeLinecap="round">
        <circle cx={30.5} cy={17.5} r={3} /><path d="M32.6 19.6L37 24M35 22L33.6 23.4M36.4 23.4L35.4 24.4" />
      </g>
      {[0, 1, 2].map((k) => <g key={k}>
        <rect x={42 + k * 11.5} y={13.2} width={9.6} height={12.6} rx={2.2} fill={L.gold} fillOpacity={0.14} stroke={L.gold} strokeOpacity={0.5} strokeWidth={0.6} />
        <text x={46.8 + k * 11.5} y={23.2} textAnchor="middle" fontSize={9.5} fontWeight={900} fill={L.gold} fontFamily={MONO}>?</text>
      </g>)}
      {/* three guesses: letter chips, the closeness bar, the score */}
      {L.rows.map(([n, score, color], k) => {
        const y = 37 + k * 19, hot = k === 0;
        return <g key={k}>
          <rect x={9} y={y} width={82} height={15} rx={4} fill="#000" fillOpacity={0.36} stroke={hot ? color : '#fff'} strokeOpacity={hot ? 0.75 : 0.1} strokeWidth={hot ? 1 : 0.6} />
          {hot && <rect x={7.6} y={y - 1.4} width={84.8} height={17.8} rx={5} fill="none" stroke={color} strokeOpacity={0.22} strokeWidth={1.6} />}
          {Array.from({ length: n }, (_, j) => <rect key={j} x={13 + j * 6.6} y={y + 3.6} width={5.6} height={7.8} rx={1.6} fill={L.chip} opacity={0.9} />)}
          <rect x={35} y={y + 6.4} width={36} height={2.2} rx={1.1} fill="#fff" opacity={0.12} />
          <rect x={35} y={y + 6.4} width={(36 * score) / 100} height={2.2} rx={1.1} fill={color} />
          <text x={87} y={y + 10.4} textAnchor="end" fontSize={8} fontWeight={900} fill={color} fontFamily={ROUND}>{score}</text>
        </g>;
      })}
    </SvgTile>
  );
}
