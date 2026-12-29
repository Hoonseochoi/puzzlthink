// Weight for 벽바둑's moves: low thuds made from filtered noise and a falling sine (no bright notes), and a short buzz on
// phones that can. Each has its own switch, apart from the background music's.
import { useSyncExternalStore } from 'react';
import type { LookId } from './types';

const KEYS = { sound: 'puzzlthink_wallgo_sfx', buzz: 'puzzlthink_wallgo_buzz' } as const;
type Switch = keyof typeof KEYS;
const listeners = new Set<() => void>();
const read = (k: Switch) => { try { return localStorage.getItem(KEYS[k]) !== '0'; } catch { return true; } };
const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const useFeel = (k: Switch) => useSyncExternalStore(subscribe, () => read(k), () => true);
export function setFeel(k: Switch, on: boolean) { try { localStorage.setItem(KEYS[k], on ? '1' : '0'); } catch { /* this tab only */ } listeners.forEach((f) => f()); }
const canBuzz = () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function' && window.matchMedia?.('(pointer: coarse)').matches === true;
/** Whether this device can buzz at all (iPhones cannot from a web page): the switch is hidden where it does nothing. */
export const useCanBuzz = () => useSyncExternalStore(() => () => {}, canBuzz, () => false);

let ctx: AudioContext | null = null, hiss: AudioBuffer | null = null;
function audio() {
  if (typeof window === 'undefined' || !read('sound') || !window.AudioContext) return null;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  if (!hiss) {
    hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
  }
  return ctx;
}
/** A knock: a sine falling from `f` to `to`, under a puff of noise below `cut` Hz. */
function knock(c: AudioContext, o: { f: number; to: number; len: number; vol: number; cut: number; air: number; airLen: number; delay?: number }) {
  const t = c.currentTime + (o.delay ?? 0);
  const osc = c.createOscillator(), g = c.createGain();
  osc.frequency.setValueAtTime(o.f, t); osc.frequency.exponentialRampToValueAtTime(o.to, t + o.len * 0.7);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(o.vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + o.len);
  osc.connect(g).connect(c.destination); osc.start(t); osc.stop(t + o.len + 0.02);
  const n = c.createBufferSource(), lp = c.createBiquadFilter(), ng = c.createGain();
  n.buffer = hiss; lp.type = 'lowpass'; lp.frequency.setValueAtTime(o.cut, t); lp.frequency.exponentialRampToValueAtTime(Math.max(60, o.cut * 0.3), t + o.airLen);
  ng.gain.setValueAtTime(o.air, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + o.airLen);
  n.connect(lp).connect(ng).connect(c.destination); n.start(t, Math.random() * 0.5, o.airLen + 0.02);
}
const WALL: Record<LookId, Parameters<typeof knock>[1]> = {
  rise: { f: 132, to: 48, len: 0.26, vol: 0.42, cut: 1300, air: 0.26, airLen: 0.08 }, // a slab in its groove
  print: { f: 104, to: 58, len: 0.16, vol: 0.34, cut: 2100, air: 0.3, airLen: 0.055 }, // a stamp on paper
  lamp: { f: 92, to: 36, len: 0.42, vol: 0.46, cut: 700, air: 0.24, airLen: 0.2 }, // a heavy door
};
export const LAND_AT = 260, LAND_STEP = 62; // ms: when new land starts to fill after its wall lands, and the gap per step

export function playWall(look: LookId, mine: boolean) {
  const c = audio();
  if (c) { const w = WALL[look]; knock(c, mine ? w : { ...w, vol: w.vol * 0.62, air: w.air * 0.6 }); }
  if (mine) buzz(18);
}
export function playStep() { const c = audio(); if (c) knock(c, { f: 180, to: 92, len: 0.08, vol: 0.14, cut: 900, air: 0.09, airLen: 0.05 }); }
export function playBreak() {
  const c = audio();
  if (c) [0, 0.05, 0.12, 0.2].forEach((delay, i) => knock(c, { f: 120 - i * 14, to: 44, len: 0.18, vol: 0.3 - i * 0.06, cut: 1700 - i * 300, air: 0.3 - i * 0.05, airLen: 0.12, delay }));
  buzz([24, 40, 12]);
}
/** New land: one soft low knock per step of the wave, sinking as it spreads. */
export function playLand(steps: number, final: boolean) {
  const c = audio();
  if (c) {
    const n = Math.min(steps, 9);
    for (let i = 0; i <= n; i += 1) knock(c, { f: 116 - i * 4, to: 62 - i * 2, len: 0.13, vol: 0.13, cut: 520, air: 0.06, airLen: 0.07, delay: (LAND_AT + i * LAND_STEP) / 1000 });
    if (final) knock(c, { f: 88, to: 31, len: 0.9, vol: 0.44, cut: 420, air: 0.16, airLen: 0.5, delay: (LAND_AT + (n + 2) * LAND_STEP) / 1000 });
  }
  if (final) window.setTimeout(() => buzz([14, 60, 34]), LAND_AT);
}
function buzz(pattern: number | number[]) { if (read('buzz') && canBuzz()) try { navigator.vibrate(pattern); } catch { /* optional */ } }
