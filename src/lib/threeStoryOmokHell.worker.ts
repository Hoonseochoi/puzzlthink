// Web Worker for the 3층 오목 '매우 어려움' AI: the search runs here so the board never freezes.
// It is sent only the round, which hides nothing.
import type { TsoRound } from './threeStoryOmok';
import { chooseTsoHell } from './threeStoryOmokHell';

const ctx = self as unknown as { onmessage: ((event: MessageEvent<{ id: number; round: TsoRound }>) => void) | null; postMessage: (message: unknown) => void };

ctx.onmessage = (event) => {
  const { id, round } = event.data;
  ctx.postMessage({ id, action: chooseTsoHell(round) });
};
