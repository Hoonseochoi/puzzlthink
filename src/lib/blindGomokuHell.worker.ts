// Web Worker for the Blind Gomoku engine: the search runs here so the page never freezes.
// It is sent only the stone positions in the order they were played (no owners).
import { type HellPoint, type Level, chooseMove, positionKeys } from './blindGomokuHell';

type Request = { id: number; moves: HellPoint[]; level: Level; timeMs: number; avoid: number[]; keysOnly?: boolean };
const ctx = self as unknown as { onmessage: ((event: MessageEvent<Request>) => void) | null; postMessage: (message: unknown) => void };

ctx.onmessage = (event) => {
  const { id, moves, level, timeMs, avoid, keysOnly } = event.data;
  ctx.postMessage(keysOnly ? { id, keys: positionKeys(moves) } : { id, ...chooseMove(moves, level, timeMs, avoid) });
};
