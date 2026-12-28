// The NEW and puzzle groups of the game list, apart from the home so that a small module can read them (the push ask card).
import { GAMES, type GameId } from './gameCatalog';

// Games still marked NEW on the home (kept in step with the `new` flags of the classic home cards).
export const NEW: GameId[] = ['puzzleStage', 'oxQuiz', 'puzzleHalf', 'iceDelivery', 'puzzleCube', 'puzzleSnug', 'parking', 'threeDoors', 'kakuro', 'lightup', 'fogSlither', 'hexslither', 'kenken', 'hitori', 'threeStoryOmok', 'nurikabe', 'mysterySign', 'choiceHoldem', 'goldSilverBronze', 'blockstack', 'hiddenWordLiar', 'propositionGo', 'mineOblivion', 'hiddenWordPlus', 'sniperHoldem', 'hiddenWord', 'cardJanggi', 'colorLinkDuel', 'equationSignal', 'equationTower', 'hitStay', 'timeAuction', 'gradation', 'pointOmok'];
/** One-player puzzles; every other game is played against somebody (a person or an AI). */
export const PUZZLE: GameId[] = ['puzzleStage', 'oxQuiz', 'puzzleHalf', 'iceDelivery', 'puzzleCube', 'puzzleSnug', 'parking', 'threeDoors', 'fogSlither', 'hexslither', 'mysterySign', 'propositionGo', 'slitherlink', 'blockstack', 'hiddenWordPlus', 'hiddenWord', 'equationSignal', 'equationTower', 'magicswap', 'colorlink', 'merge2048', 'onestroke', 'starbattle', 'nurikabe', 'hitori', 'kenken', 'kakuro', 'lightup', 'nonogram', 'binairo', 'masyu', 'sudoku', 'nemoCount', 'gyulhap', 'hexagon'];

/** The game whose own page this is ('/kakuro', '/point-omok/room/…'), if it is still marked NEW. */
export function newGameAt(pathname: string): { id: GameId; puzzle: boolean } | null {
  const g = GAMES.find((x) => pathname === x.href || pathname.startsWith(`${x.href}/`));
  return g && NEW.includes(g.id) ? { id: g.id, puzzle: PUZZLE.includes(g.id) } : null;
}
