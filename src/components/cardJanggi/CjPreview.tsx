"use client";

import { CjCardBack, CjCardFace, CjPiece } from './CjParts';
import { HtmlTile } from '../tiles/TileFrame';

const MINI: (number | null)[][] = [
  // 5 columns × 6 rows, seat 1 (blue) at the top: [seat, king] codes as 1 small / 2 king, negative = blue
  [null, -1, -2, -1, null],
  [null, null, -1, null, null],
  [null, null, null, null, null],
  [null, null, null, null, null],
  [null, null, 1, null, null],
  [null, 1, 2, 1, null],
];

// Mid-game for the home card: both sides have come forward and red's piece is about to take blue's on the lit square.
const MID: (number | null)[][] = [
  [null, -1, -2, null, null],
  [null, null, null, -1, null],
  [null, null, 1, null, null],
  [null, null, null, null, null],
  [null, 1, null, null, null],
  [null, null, 2, 1, null],
];

function MiniBoard({ cell, board = MINI, hot = -1, from = -1 }: { cell: number; board?: (number | null)[][]; hot?: number; from?: number }) {
  return (
    <div className="grid grid-cols-5 gap-px rounded-[8px] border border-[#6d5bd0]/60 bg-[#8f82e6]/30 p-px" style={{ width: cell * 5 + 6 }}>
      {board.flat().map((v, i) => (
        <span key={i} className={`relative flex items-center justify-center ${i === hot ? 'bg-[#ff5b6b]/35 shadow-[inset_0_0_0_2px_#ff8a96]' : i === from ? 'bg-[#4a3f8f]' : 'bg-[#3a3172]'}`} style={{ width: cell, height: cell }}>
          {v !== null && <span style={{ width: cell * 0.72, height: cell * 0.72 }}><CjPiece seat={v < 0 ? 1 : 0} king={Math.abs(v) === 2} size="100%" /></span>}
        </span>
      ))}
    </div>
  );
}

/** Entry-screen art: the board with both armies and a fan of cards (one face down). */
export default function CjPreview() {
  return (
    <div className="relative mx-auto flex h-[250px] w-[250px] items-center justify-center gap-3 overflow-hidden rounded-[18px] border border-white/10 bg-[radial-gradient(ellipse_at_50%_30%,rgba(176,124,255,.35),rgba(18,18,23,.95)_70%)] md:w-full">
      <p className="absolute left-3 top-3 font-mono text-[9px] font-black tracking-[0.25em] text-white/40">FINAL · 1</p>
      <MiniBoard cell={24} />
      <div className="flex flex-col gap-1.5">
        <CjCardFace card={1} seat={0} size={40} />
        <CjCardFace card={3} seat={0} size={40} />
        <CjCardBack seat={0} size={40} />
      </div>
    </div>
  );
}

/** Home-card picture: the board mid-game (red about to take on the lit square) and red's hand, the card just played glowing. */
export function CjTile() {
  return (
    <HtmlTile background="radial-gradient(ellipse at 50% 30%, #5b3f9e, #1a1238 72%)">
      <div className="flex h-full w-full items-center justify-center gap-2.5">
        <MiniBoard cell={38} board={MID} hot={8} from={12} />
        <div className="flex flex-col gap-2">
          <CjCardFace card={2} seat={0} size={56} glow />
          <CjCardFace card={4} seat={0} size={56} dim />
          <CjCardBack seat={0} size={56} />
        </div>
      </div>
    </HtmlTile>
  );
}
