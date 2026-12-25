// Web Worker for the advice in 복기: judges my moves of one finished game with that game's AI.
// It is sent only a game the player already has on screen, and answers with progress, then the review.
import type { GameId } from '../../stats';
import { turnsOf } from './games';
import { PACE, PHONE_PACE, reviewTurns } from './judge';

type Request = { game: GameId; moves: unknown; legacy: unknown; phone: boolean };
const ctx = self as unknown as { onmessage: ((event: MessageEvent<Request>) => void) | null; postMessage: (message: unknown) => void };

ctx.onmessage = ({ data }) => {
  const turns = turnsOf(data);
  if (!turns?.length) { ctx.postMessage({ review: null }); return; }
  const run = reviewTurns(turns, data.phone ? PHONE_PACE : PACE);
  let step = run.next();
  while (!step.done) { ctx.postMessage({ progress: step.value }); step = run.next(); }
  ctx.postMessage({ review: step.value });
};
