// 퍼즐 스너그 pictures outside the game (server-safe): the title screen's key art, the home tile and the entry
// screen's tutorial cards. All from the demo planet in SnugArt (one solution).
import type { CSSProperties, ReactNode } from 'react';
import InlineSteps from '@/components/ui/InlineSteps';
import { cellsOf, isLetter, turnRaw, orientOf, type Cell, type Letter } from '@/lib/snug';
import { BoardPane, BoardPicture, DEMO_BOARD, DEMO_FILL, DEMO_N, DEMO_PIECES, PieceGlyph, SnugDefs } from './SnugArt';

const at = (s: number, extra?: CSSProperties): CSSProperties => ({ animationDelay: `${s.toFixed(2)}s`, ...extra });

/** Cells of each piece in a filled board string. */
function piecesOf(fill: string, n: number) {
  const by = new Map<Letter, Cell[]>();
  for (let i = 0; i < n * n; i++) { const ch = fill[i]; if (isLetter(ch)) { const a = by.get(ch) ?? []; a.push([Math.floor(i / n), i % n]); by.set(ch, a); } }
  return by;
}

/** Title-screen key art: the demo planet fills itself, one loose piece after another dropping in and settling. */
export function SnugKeyArt() {
  const cell = 44, side = DEMO_N * cell, off = (300 - side) / 2;
  const by = piecesOf(DEMO_FILL, DEMO_N);
  const order = DEMO_PIECES.split('') as Letter[];
  return (
    <svg viewBox="0 0 300 300" className="h-full w-full overflow-visible" aria-hidden>
      <SnugDefs gid="pska" />
      <circle cx="150" cy="150" r="146" fill="#7f6bff" opacity=".12" className="ps-ka-glow" />
      <g transform={`translate(${off} ${off})`}>
        <BoardPane board={DEMO_BOARD} n={DEMO_N} cell={cell} gid="pska" />
        {[...by].filter(([p]) => !order.includes(p)).map(([p, cs]) => <PieceGlyph key={p} p={p} cells={cs} cell={cell} gid="pska" fixed />)}
        {order.map((p, i) => (
          <g key={p} className="ps-ka-in" style={at(0.5 + i * 0.42)}><PieceGlyph p={p} cells={by.get(p)!} cell={cell} gid="pska" /></g>
        ))}
        <rect x="-6" y="-6" width={side + 12} height={side + 12} rx="22" fill="none" stroke="#e6dcff" strokeWidth="2" className="ps-ka-flash" style={at(0.5 + order.length * 0.42 + 0.2)} />
      </g>
    </svg>
  );
}

/** The home card's picture: the demo planet, solved, tilted a little. */
export function SnugPreview() {
  return (
    <div className="w-full -rotate-[2deg] rounded-xl bg-gradient-to-br from-[#b49bff] via-[#5b34b8] to-[#45d6f5] p-1.5 shadow-xl sm:w-[70%] sm:rounded-[22px] sm:p-2.5 sm:shadow-2xl">
      <div className="rounded-[8px] bg-[#070a26] sm:rounded-[16px]"><BoardPicture board={DEMO_BOARD} n={DEMO_N} fill={DEMO_FILL} gid="psprev" className="block h-auto w-full" /></div>
    </div>
  );
}

// ─── tutorial (entry screen) ────────────────────────────────────────────────────────────────────────────────────

/** One piece drawn at its own place, in board-picture units (cell 40, pad 10). */
function Piece({ p, o, x, y, cell = 30 }: { p: Letter; o: number; x: number; y: number; cell?: number }) {
  return <g transform={`translate(${x} ${y})`}><PieceGlyph p={p} cells={cellsOf(p, o)} cell={cell} gid="pstut" /></g>;
}
function Arrow({ d }: { d: string }) {
  return <path d={d} fill="none" stroke="#ffd76a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />;
}

const STEPS = {
  ko: [
    ['모양에 꼭 맞게', '별자리 모양 판의 빈칸을 아래 조각으로 남김없이 채우면 클리어예요. 조각은 모두 한 번씩, 맞는 방법은 딱 하나예요.'],
    ['끌어서 놓기', '조각을 끌어 판 위에 놓으면 가까운 맞는 자리에 쏙 들어가요. 맞지 않는 곳에 놓으면 아래로 돌아가요.'],
    ['탭하면 회전, 튕기면 뒤집기', '조각을 탭하면 시계 방향으로 90° 돌고, 위나 아래로 짧게 튕기면 거울처럼 뒤집혀요. 마우스는 휠로 회전, 오른쪽 클릭으로 뒤집기.'],
    ['더 빨리 풀어 맵을 뺏어요', '챌린지 맵은 하루 30곳. 가장 빨리 푼 사람이 주인이 되고, 더 빨리 풀면 뺏어요. 맵마다 도전은 한 번! 블랙홀 맵은 3점이에요.'],
  ],
  en: [
    ['Fit the outline', 'Fill every empty cell of the star-shaped board with the pieces below. Every piece is used once, and only one way works.'],
    ['Drag and drop', 'Drag a piece onto the board and it snaps into the nearest spot where it fits. Drop it where it cannot fit and it goes back to the tray.'],
    ['Tap to turn, flick to flip', 'Tap a piece to turn it 90° clockwise; flick it up or down to mirror it. With a mouse: wheel to turn, right-click to flip.'],
    ['Faster takes the map', 'Thirty challenge maps a day. The fastest clear owns a map, and a faster one steals it. One try per map! Black hole maps are worth 3 points.'],
  ],
} as const;

/** The entry screen's tutorial cards (server component). */
export function SnugTutorialSteps({ locale }: { locale: string }) {
  const steps = STEPS[locale === 'en' ? 'en' : 'ko'];
  const pic = (node: ReactNode) => <div className="w-[190px]">{node}</div>;
  const half = DEMO_FILL.split('').map((ch, i) => ('bcq'.includes(ch) ? ch : DEMO_BOARD[i])).join('');
  const hTurn = orientOf('h', turnRaw(cellsOf('h', 0), 'cw'));
  const iFlip = orientOf('i', turnRaw(cellsOf('i', 0), 'flipV'));
  const visuals = [
    pic(<BoardPicture board={DEMO_BOARD} n={DEMO_N} gid="pstut1" className="block h-auto w-full" />),
    pic(
      <BoardPicture board={DEMO_BOARD} n={DEMO_N} fill={half} gid="pstut2" className="block h-auto w-full">
        <g opacity=".9"><Arrow d="M200 250 Q215 200 190 160 M180 172 l10 -12 6 14" /></g>
      </BoardPicture>,
    ),
    pic(
      <svg viewBox="0 0 260 200" className="block h-auto w-full" aria-hidden>
        <SnugDefs gid="pstut" letters={['h', 'i']} />
        <Piece p="h" o={0} x={18} y={6} /><Arrow d="M88 50 Q118 30 142 50 M132 40 l10 10 -13 4" /><Piece p="h" o={hTurn} x={160} y={22} />
        <Piece p="i" o={0} x={14} y={128} /><Arrow d="M118 160 H150 M118 150 v20 M150 150 v20" /><Piece p="i" o={iFlip} x={160} y={128} />
        <text x="130" y="112" textAnchor="middle" fontSize="13" fontWeight="900" fill="#cfc4ff">{locale === 'en' ? 'tap · flick' : '탭 · 튕기기'}</text>
      </svg>,
    ),
    pic(
      <BoardPicture board={DEMO_BOARD} n={DEMO_N} fill={DEMO_FILL} gid="pstut4" className="block h-auto w-full">
        <g transform="translate(205 -6)"><path d="M-22 22 l6 -16 10 10 6 -14 6 14 10 -10 6 16 z" fill="#ffd23e" stroke="#120f1c" strokeWidth="2.5" strokeLinejoin="round" /></g>
      </BoardPicture>,
    ),
  ];
  return <InlineSteps steps={steps.map(([title, desc], i) => ({ title, desc, visual: visuals[i] }))} />;
}
