"use client";

import type { PieceKind, PlayerId, Variant } from '@/lib/wallgo';
import PieceStone from '../PieceStone';
import type { LookId } from './types';

/** Seat colours per look, 벽바둑 then 벽바둑 II (the broadcast's red, blue and gold). */
export const SEATS: Record<LookId, Record<Variant, [string, string, string]>> = {
  rise: { 1: ['#f0502f', '#2f68e0', '#f0b01c'], 2: ['#cf2f3c', '#2390c8', '#e0a51f'] },
  print: { 1: ['#e5322b', '#1d4fd7', '#0b8a52'], 2: ['#cf1230', '#0a7db6', '#d69200'] },
  lamp: { 1: ['#ff9b45', '#62aef2', '#c3d06a'], 2: ['#f0574a', '#49b0df', '#f0bd45'] },
};
/** A second sign beside the colour: a solid, a dashed and a dotted rim, the same three as the land's stripes, dots and bars. */
const RIM = [undefined, '15 9', '1 11'];

/** One piece: the player's own stone (PieceStone) or the game's, on a base that says whose it is in every look. */
export default function LookPiece({ look, variant, player, kind, label, className = '', ...data }: {
  look: LookId; variant: Variant; player: PlayerId; kind?: PieceKind; label?: string; className?: string;
} & Record<`data-${string}`, string | undefined>) {
  const colors = SEATS[look][variant], square = kind === 'square', color = colors[player];
  return (
    <span {...data} data-piece="" data-square={square ? '' : undefined} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}
      className={`wgl-pc ${className}`} style={{ '--c': color } as React.CSSProperties}>
      <svg aria-hidden viewBox="0 0 100 100" className="wgl-rim">
        {square ? <rect x="5" y="5" width="90" height="90" rx="22" pathLength={RIM[player] ? 288 : undefined} strokeDasharray={RIM[player]} />
          : <circle cx="50" cy="50" r="45" pathLength={RIM[player] ? 288 : undefined} strokeDasharray={RIM[player]} />}
      </svg>
      <span className="wgl-stone">
        <PieceStone seat={player} colors={colors} square={square}>
          <svg viewBox="0 0 100 100" className="h-full w-full">
            {square ? <rect x="1" y="1" width="98" height="98" rx="20" fill={color} /> : <circle cx="50" cy="50" r="49" fill={color} />}
            <g fill="#fff"><rect x="33" y="30" width="10" height="21" rx="5" /><rect x="57" y="30" width="10" height="21" rx="5" /></g>
          </svg>
        </PieceStone>
      </span>
    </span>
  );
}
