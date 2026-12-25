// Runs the advice for one game in a Web Worker. On the page itself, in short steps, only where a worker cannot be made or
// its code does not load: some judges take long on one move, so an error inside a running worker is not tried again here.
import type { MatchReplay } from '../../matchRecords';
import type { ReviewMessage } from './review.worker';
import type { Review } from './types';

/** Resolves with null when nothing in the game could be judged, rejects when the advice failed; `signal` stops the work at once. */
export function requestReview(match: MatchReplay, onProgress: (share: number) => void, signal: AbortSignal): Promise<Review | null> {
  if (signal.aborted) return Promise.resolve(null); // gone before this file had loaded
  const { game, moves, legacy } = match;
  const onPage = async () => {
    const [{ turnsOf }, { PHONE_PACE, reviewTurns }] = await Promise.all([import('./games'), import('./judge')]);
    if (signal.aborted) return null;
    const turns = turnsOf({ game, moves, legacy });
    if (!turns?.length) return null;
    const run = reviewTurns(turns, { ...PHONE_PACE, quickMs: 30, deepMs: 60 });
    for (;;) {
      await new Promise((r) => setTimeout(r, 16));
      if (signal.aborted) return null;
      const step = run.next();
      if (step.done) return step.value;
      onProgress(step.value);
    }
  };
  let worker: Worker;
  try {
    worker = new Worker(new URL('./review.worker.ts', import.meta.url), { type: 'module' });
  } catch { return onPage(); }
  return new Promise((resolve, reject) => {
    const stop = () => worker.terminate();
    let loaded = false;
    signal.addEventListener('abort', () => { stop(); resolve(null); }, { once: true });
    worker.onmessage = ({ data }: MessageEvent<ReviewMessage>) => {
      if ('ready' in data) loaded = true;
      else if ('progress' in data) onProgress(data.progress);
      else if ('failed' in data) { stop(); reject(new Error(data.failed)); }
      else { stop(); resolve(data.review); }
    };
    worker.onerror = (event) => { stop(); if (loaded) reject(new Error(event.message)); else onPage().then(resolve, reject); };
    worker.postMessage({ game, moves, legacy, phone: window.matchMedia('(pointer: coarse)').matches });
  });
}
