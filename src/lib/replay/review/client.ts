// Runs the advice for one game in a Web Worker, or in short steps on the page where a worker is not possible.
import type { MatchReplay } from '../../matchRecords';
import type { Review } from './types';

/** Resolves with null when nothing in the game could be judged; `signal` stops the work at once. */
export function requestReview(match: MatchReplay, onProgress: (share: number) => void, signal: AbortSignal): Promise<Review | null> {
  const { game, moves, legacy } = match;
  const onPage = async () => {
    const [{ turnsOf }, { PHONE_PACE, reviewTurns }] = await Promise.all([import('./games'), import('./judge')]);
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
    signal.addEventListener('abort', () => { stop(); resolve(null); }, { once: true });
    worker.onmessage = ({ data }: MessageEvent<{ progress: number } | { review: Review | null }>) => {
      if ('progress' in data) onProgress(data.progress); else { stop(); resolve(data.review); }
    };
    worker.onerror = () => { stop(); onPage().then(resolve, reject); };
    worker.postMessage({ game, moves, legacy, phone: window.matchMedia('(pointer: coarse)').matches });
  });
}
