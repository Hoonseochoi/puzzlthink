// Web Worker for the advice in 복기: judges my moves of one finished game with that game's AI.
// It is sent only a game the player already has on screen. It says `ready` once its code has loaded, then answers with
// progress and the review, or `failed`.
import type { GameId } from '../../stats';
import { turnsOf } from './games';
import { PACE, PHONE_PACE, reviewTurns } from './judge';
import type { Review } from './types';

export type ReviewMessage = { ready: true } | { progress: number } | { review: Review | null } | { failed: string };
type Request = { game: GameId; moves: unknown; legacy: unknown; phone: boolean };
const ctx = self as unknown as { onmessage: ((event: MessageEvent<Request>) => void) | null; postMessage: (message: ReviewMessage) => void };

ctx.onmessage = ({ data }) => {
  try {
    const turns = turnsOf(data);
    if (!turns?.length) { ctx.postMessage({ review: null }); return; }
    const run = reviewTurns(turns, data.phone ? PHONE_PACE : PACE);
    let step = run.next();
    while (!step.done) { ctx.postMessage({ progress: step.value }); step = run.next(); }
    ctx.postMessage({ review: step.value });
  } catch (error) { ctx.postMessage({ failed: String(error) }); }
};
ctx.postMessage({ ready: true });
