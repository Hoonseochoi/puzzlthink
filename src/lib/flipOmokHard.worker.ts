// Web Worker for the 뒤집기 오목 '어려움' AI: the search runs here so the board never freezes. It is sent only the open board.
import { type Board, type Charges, type FlipMove, type Player } from './flipOmok';
import { chooseFlipHard } from './flipOmokHard';

const ctx = self as unknown as { onmessage: ((event: MessageEvent<{ id: number; board: Board; me: Player; charges: Charges }>) => void) | null; postMessage: (message: { id: number; move: FlipMove | null }) => void };

ctx.onmessage = (event) => {
  const { id, board, me, charges } = event.data;
  ctx.postMessage({ id, move: chooseFlipHard(board, me, charges) });
};
