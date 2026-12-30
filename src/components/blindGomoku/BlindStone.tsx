import type { StoneOwner } from '@/lib/blindGomoku';
import PieceStone, { usePieceOwner } from '../PieceStone';
import './blind.css';

/** Face up, a stone is its player's own 바둑알 (recoloured when both sides would look alike), else the black or white one. */
function Truth({ owner }: { owner: StoneOwner }) {
  const seat = owner === 'black' ? 0 : 1;
  const mine = usePieceOwner(seat);
  return mine ? <PieceStone seat={seat} colors={['#22252d', '#e9ecf2']}>{null}</PieceStone> : <span className="bg-face" data-face={owner} />;
}

/**
 * One stone, filling its parent. Without `owner` it wears its blindfold: every stone is then exactly the same, and nothing
 * here (class, label, style) says whose it is. The parent page sets STONE_VARS.
 */
export default function BlindStone({ owner, tie = false }: { owner?: StoneOwner; tie?: boolean }) {
  if (owner) return <span className="relative block h-full w-full"><Truth owner={owner} /></span>;
  return <span className="relative block h-full w-full">{tie && <span className="bg-face" data-face="bare" />}<span className={`bg-face ${tie ? 'bg-tie' : ''}`} data-face="covered" /></span>;
}
