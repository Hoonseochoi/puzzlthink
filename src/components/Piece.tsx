/**
 * One piece = one win against the hard AI. Drawn after the gold pieces from The Devil's Plan:
 * a flat brass zigzag (a meander with three prongs), brushed gold with a lighter top edge.
 */
export function Piece({ size = 18 }: { size?: number }) {
  return (
    <svg viewBox="0 0 44 28" width={size * 1.57} height={size} className="inline-block shrink-0 drop-shadow-[0_1.5px_1px_rgba(90,60,0,.35)]" aria-hidden>
      <defs>
        <linearGradient id="piece-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f7e08a" />
          <stop offset="45%" stopColor="#d9b24a" />
          <stop offset="100%" stopColor="#a87d22" />
        </linearGradient>
      </defs>
      <path d="M4 25 V4 H16 V24 H28 V4 H40 V25" fill="none" stroke="#8a6416" strokeWidth="5.4" strokeLinejoin="miter" strokeLinecap="square" transform="translate(0.6 0.9)" />
      <path d="M4 25 V4 H16 V24 H28 V4 H40 V25" fill="none" stroke="url(#piece-gold)" strokeWidth="5" strokeLinejoin="miter" strokeLinecap="square" />
      <path d="M1.9 24 V1.9 H18" fill="none" stroke="#fff6c8" strokeOpacity=".75" strokeWidth=".9" />
    </svg>
  );
}

/** "[piece] ×42", small. */
export function PieceCount({ n, size = 14, className = '' }: { n: number; size?: number; className?: string }) {
  return <span className={`inline-flex shrink-0 items-center gap-1 font-mono font-black ${className}`}><Piece size={size} /><span className="text-black/35">×</span>{n}</span>;
}
