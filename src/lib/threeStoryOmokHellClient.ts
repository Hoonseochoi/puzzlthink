// Asks the 3층 오목 '매우 어려움' AI for its action: in a Web Worker when the browser allows, else on the main thread
// with a much shorter think (it still beats the 어려움 AI there).
import type { TsoAction, TsoRound } from './threeStoryOmok';
import { chooseTsoHell } from './threeStoryOmokHell';

let worker: Worker | null = null;
let seq = 0;

export function requestTsoHell(round: TsoRound): Promise<TsoAction | null> {
  const local = () => new Promise<TsoAction | null>((resolve) => { window.setTimeout(() => resolve(chooseTsoHell(round, 250)), 0); });
  if (typeof Worker === 'undefined') return local();
  try { worker ??= new Worker(new URL('./threeStoryOmokHell.worker.ts', import.meta.url), { type: 'module' }); } catch { return local(); }
  const w = worker;
  const id = ++seq;
  return new Promise((resolve) => {
    const done = () => { w.removeEventListener('message', onMessage); w.removeEventListener('error', onError); };
    const onMessage = (event: MessageEvent<{ id: number; action: TsoAction | null }>) => { if (event.data.id !== id) return; done(); resolve(event.data.action); };
    const onError = () => { done(); w.terminate(); if (worker === w) worker = null; resolve(local()); };
    w.addEventListener('message', onMessage);
    w.addEventListener('error', onError);
    w.postMessage({ id, round });
  });
}
