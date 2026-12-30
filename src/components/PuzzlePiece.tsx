import { useId } from 'react';

// a flat jigsaw piece: knobs up and right, sockets below and left
const SHAPE = 'M4 10H10C10.9 10 11.1 9.1 10.4 8.3A3.7 3.7 0 1 1 15.6 8.3C14.9 9.1 15.1 10 16 10H22V16C22 16.9 22.9 17.1 23.7 16.4A3.7 3.7 0 1 1 23.7 21.6C22.9 20.9 22 21.1 22 22V28H16C15.1 28 14.9 27.1 15.6 26.3A3.7 3.7 0 1 0 10.4 26.3C11.1 27.1 10.9 28 10 28H4V22C4 21.1 4.9 20.9 5.7 21.6A3.7 3.7 0 1 0 5.7 16.4C4.9 17.1 4 16.9 4 16Z';

/** One 퍼즐피스 = one puzzle cleared: the violet cousin of the gold Piece, cut like a jigsaw piece from the same brushed metal. */
export function PuzzlePiece({ size = 18 }: { size?: number }) {
  const id = `pz${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg viewBox="2.4 1 29 29" width={size * 1.12} height={size * 1.12} className="inline-block shrink-0 drop-shadow-[0_1.5px_1px_rgba(50,20,110,.4)]" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e3ccff" /><stop offset="42%" stopColor="#a06bff" /><stop offset="100%" stopColor="#5a24c9" />
        </linearGradient>
      </defs>
      <path d={SHAPE} fill="#3d1391" transform="translate(.7 1)" />
      <path d={SHAPE} fill={`url(#${id})`} stroke="#7a42e6" strokeWidth=".7" strokeLinejoin="round" />
      <path d="M5.1 15.6V11.1H10.2C11.9 11 12.3 9.3 11.2 7.9A2.6 2.6 0 0 1 12.6 3.3" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** "[puzzle piece] ×42". */
export function PuzzlePieceCount({ n, size = 14, className = '' }: { n: number; size?: number; className?: string }) {
  return <span className={`inline-flex shrink-0 items-center gap-1 font-mono font-black ${className}`}><PuzzlePiece size={size} /><span className="opacity-35">×</span>{n}</span>;
}
