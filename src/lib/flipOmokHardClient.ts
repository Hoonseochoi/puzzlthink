// Asks the 뒤집기 오목 '어려움' AI for its move: in a Web Worker when the browser allows, else on the main thread with a much
// shorter think. Whatever comes back is checked against the rules; the rule-based AI answers if it is missing or late.
import { chooseMove, isLegal, type Board, type Charges, type FlipMove, type Player } from './flipOmok';
import { FLIP_HARD_MS, chooseFlipHard } from './flipOmokHard';

let worker: Worker | null = null;
let seq = 0;

export function requestFlipHard(board: Board, me: Player, charges: Charges): Promise<FlipMove> {
  const sound = (move: FlipMove | null) => (move && isLegal(board, move, me, charges) ? move : chooseMove(board, me, charges, 'hard'));
  const local = () => new Promise<FlipMove>((resolve) => { window.setTimeout(() => resolve(sound(chooseFlipHard(board, me, charges, 200))), 0); });
  if (typeof Worker === 'undefined') return local();
  try { worker ??= new Worker(new URL('./flipOmokHard.worker.ts', import.meta.url), { type: 'module' }); } catch { return local(); }
  const w = worker, id = ++seq;
  return new Promise((resolve) => {
    const done = () => { window.clearTimeout(late); w.removeEventListener('message', onMessage); w.removeEventListener('error', onError); };
    const onMessage = (event: MessageEvent<{ id: number; move: FlipMove | null }>) => { if (event.data.id !== id) return; done(); resolve(sound(event.data.move)); };
    const onError = () => { done(); w.terminate(); if (worker === w) worker = null; resolve(local()); };
    const late = window.setTimeout(onError, FLIP_HARD_MS * 5); // a worker that never loads must not stop the game
    w.addEventListener('message', onMessage);
    w.addEventListener('error', onError);
    w.postMessage({ id, board, me, charges });
  });
}
