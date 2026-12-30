// Asks the engine (in a Web Worker) for a move. Falls back to running it on the page, with less time, when workers are
// unavailable.
import type { HellPoint } from '@/lib/blindGomokuHell';
import type { GomokuDifficulty } from '@/lib/blindGomoku';

let worker: Worker | null = null;
let seq = 0;

/** 매우 어려움 thinks for up to this long a move; the other levels take a fraction of a second. */
const HELL_MS = 2400;
const LOST_KEY = 'puzzlthink_blindgomoku_lost';

const start = () => {
  worker ??= new Worker(new URL('../../lib/blindGomokuHell.worker.ts', import.meta.url), { type: 'module' });
  return worker;
};

/** Loads the engine ahead of the first move. */
export function warmUp() { try { if (typeof Worker !== 'undefined') start(); } catch { /* the first move tries again */ } }

/** Positions 매우 어려움 has lost from on this device: it looks for something else the next time it meets them. */
function lostPositions(): number[] {
  try { const kept: unknown = JSON.parse(localStorage.getItem(LOST_KEY) ?? '[]'); return Array.isArray(kept) ? kept.filter((n): n is number => typeof n === 'number') : []; } catch { return []; }
}
/** Worked out in the worker, so the winning animation on the page never stutters; without one it is skipped. */
export function rememberLoss(moves: HellPoint[]) {
  const w = worker;
  if (!w) return;
  const id = ++seq;
  const onMessage = ({ data }: MessageEvent<{ id: number; keys?: number[] }>) => {
    if (data.id !== id) return;
    w.removeEventListener('message', onMessage);
    const keys = data.keys ?? [];
    try { localStorage.setItem(LOST_KEY, JSON.stringify([...lostPositions().filter((k) => !keys.includes(k)), ...keys].slice(-1200))); } catch { /* it just forgets */ }
  };
  w.addEventListener('message', onMessage);
  w.postMessage({ id, moves: moves.map(({ row, col }) => ({ row, col })), keysOnly: true });
}

export function askAiMove(moves: HellPoint[], level: GomokuDifficulty): Promise<HellPoint> {
  // Only positions in order of play: the engine works out whose stone is whose from that, as a player would.
  const points = moves.map(({ row, col }) => ({ row, col }));
  const avoid = level === 'hell' ? lostPositions() : [];
  const fallback = () => import('@/lib/blindGomokuHell').then((m) => m.chooseMove(points, level, 500, avoid));
  if (typeof Worker === 'undefined') return fallback();
  let w: Worker;
  try { w = start(); } catch { return fallback(); }
  const id = ++seq;
  return new Promise((resolve) => {
    const done = () => { w.removeEventListener('message', onMessage); w.removeEventListener('error', onError); };
    const onMessage = (event: MessageEvent<HellPoint & { id: number }>) => {
      if (event.data.id !== id) return;
      done();
      resolve({ row: event.data.row, col: event.data.col });
    };
    const onError = () => {
      done();
      w.terminate();
      if (worker === w) worker = null;
      resolve(fallback());
    };
    w.addEventListener('message', onMessage);
    w.addEventListener('error', onError);
    w.postMessage({ id, moves: points, level, timeMs: HELL_MS, avoid });
  });
}
