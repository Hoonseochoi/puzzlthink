// Runs the 벽바둑 "매우 어려움" engine and the "1위 스타일" AI in a Web Worker (falls back to the main thread if workers are unavailable).
import type { HellRequest } from './wallgoHell';
import type { StyleResult } from './wallgoStyle';

let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, (result: StyleResult | 'failed') => void>();

/** 매우 어려움 thinks for up to 2 s a turn in the worker. */
const ENGINE_TIME_MS = 2000;
/** 1위 스타일, and any search on the main thread: about 1.5 s on desktop, 1 s on phones and tablets. */
const styleTimeMs = () => (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches ? 1000 : 1500);

function dropWorker() {
  worker?.terminate();
  worker = null;
  for (const resolve of pending.values()) resolve('failed');
  pending.clear();
}

function getWorker(): Worker | null {
  if (worker) return worker;
  if (typeof Worker === 'undefined') return null;
  try {
    worker = new Worker(new URL('./wallgoHell.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (event: MessageEvent<{ id: number; result: StyleResult }>) => {
      const resolve = pending.get(event.data.id);
      pending.delete(event.data.id);
      resolve?.(event.data.result);
    };
    worker.onerror = () => dropWorker();
    return worker;
  } catch {
    worker = null;
    return null;
  }
}

async function onMainThread(turn: Omit<HellRequest, 'timeMs'>, style: boolean): Promise<StyleResult> {
  const request: HellRequest = { ...turn, timeMs: styleTimeMs() };
  if (style) return (await import('./wallgoStyle')).styleSearch(request);
  const { engineSearch } = await import('./wallgoEngine');
  return engineSearch(request);
}

/** `style`: the 1위 스타일 AI instead of 매우 어려움. */
export async function askHell(request: Omit<HellRequest, 'timeMs'>, style = false): Promise<StyleResult> {
  const target = getWorker();
  if (!target) return onMainThread(request, style);
  const full: HellRequest = { ...request, timeMs: style ? styleTimeMs() : ENGINE_TIME_MS };
  const id = ++seq;
  const result = await new Promise<StyleResult | 'failed'>((resolve) => { pending.set(id, resolve); target.postMessage({ id, request: full, style }); });
  return result === 'failed' ? onMainThread(request, style) : result;
}

/** Stops a search nobody is waiting for any more (new game, left the page). */
export function cancelHell() {
  if (!pending.size) return;
  const waiting = [...pending.values()];
  pending.clear();
  worker?.terminate();
  worker = null;
  for (const resolve of waiting) resolve(null);
}
