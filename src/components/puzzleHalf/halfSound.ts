// 퍼즐하프 sounds, all made here (no files): the slice (a blade through the air and the snap of the piece), the numbers
// ticking up, the word after them, the bells of an exact half, the end of the ten.
import type { Grade } from '@/lib/half/geometry';

const KEY = 'puzzlthink_half_sound';
let ctx: AudioContext | null = null, out: GainNode | null = null, slices: AudioBuffer[] = [], on: boolean | null = null;
export const halfSoundOn = () => (on ??= (() => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } })());
export const setHalfSound = (v: boolean) => { on = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* optional */ } };

/** Call on a tap: browsers let sound start only then. */
export function wakeHalfSound() {
  if (typeof window === 'undefined') return;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!ctx) { ctx = new AC({ latencyHint: 'interactive' }); out = ctx.createGain(); out.gain.value = 0.8; out.connect(ctx.destination); slices = [0, 1, 2].map((k) => bake(ctx!, k)); }
    if (ctx.state !== 'running') void ctx.resume();
  } catch { /* optional */ }
}
/** A swish that rises and falls, then the piece giving way: a low knock with a bright edge. */
function bake(c: AudioContext, k: number): AudioBuffer {
  const sr = c.sampleRate, b = c.createBuffer(1, Math.ceil(sr * 0.42), sr), d = b.getChannelData(0), snap = 0.105 + k * 0.012, low = 150 + k * 22;
  let a = 0, z = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / sr, n = Math.random() * 2 - 1, w = 0.12 + 0.55 * Math.min(1, t / snap);
    a += (n - a) * w; z += (a - z) * w * 0.35;
    const swish = (a - z) * Math.sin(Math.PI * Math.min(1, t / (snap * 1.7))) ** 2 * 1.1, u = t - snap;
    const hit = u < 0 ? 0 : Math.sin(2 * Math.PI * low * u * (1 - u * 0.9)) * Math.exp(-u * 26) * 0.95 + (n - a) * Math.exp(-u * 130) * 0.7 + Math.sin(2 * Math.PI * (2900 + k * 260) * u) * Math.exp(-u * 60) * 0.12;
    d[i] = Math.max(-1, Math.min(1, swish + hit));
  }
  return b;
}
const ready = () => halfSoundOn() && ctx && out && ctx.state === 'running';
export function sliceSound() { if (!ready()) return; const s = ctx!.createBufferSource(), g = ctx!.createGain(); s.buffer = slices[Math.floor(Math.random() * slices.length)]; s.playbackRate.value = 0.95 + Math.random() * 0.12; g.gain.value = 0.75; s.connect(g).connect(out!); s.start(); }

function note(f: number, at: number, len: number, g: number, type: OscillatorType = 'sine', to?: number) {
  const o = ctx!.createOscillator(), a = ctx!.createGain(), t = ctx!.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.006); a.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(a).connect(out!); o.start(t); o.stop(t + len + 0.03);
}
const bell = (f: number, at: number, len: number, g: number) => { note(f, at, len, g); note(f * 2.76, at, len / 2.4, g * 0.22); };

/** The numbers going up: `k` 0 … 1. */
export const tickSound = (k: number) => { if (ready()) note(620 + k * 760, 0, 0.045, 0.05, 'triangle'); };
export const dropSound = () => { if (ready()) { note(210, 0.12, 0.12, 0.14, 'sine', 120); note(900, 0.12, 0.03, 0.03, 'triangle'); } };
export const tapSound = () => { if (ready()) note(1100, 0, 0.035, 0.04, 'triangle'); };
export const missSound = () => { if (ready()) note(300, 0, 0.18, 0.06, 'triangle', 210); };
export function gradeSound(g: Grade) {
  if (!ready()) return;
  if (g === 'perfect') [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => bell(f, i * 0.075, 1.1, 0.1));
  else if (g === 'superb' || g === 'great') [659, 880, 1319].forEach((f, i) => bell(f, i * 0.07, 0.6, 0.09));
  else if (g === 'good' || g === 'near') [587, 784].forEach((f, i) => bell(f, i * 0.08, 0.4, 0.08));
  else if (g === 'meh') [494, 440].forEach((f, i) => note(f, i * 0.12, 0.22, 0.07, 'triangle'));
  else { [392, 370, 349].forEach((f, i) => note(f, i * 0.15, 0.17, 0.08, 'triangle')); note(330, 0.45, 0.6, 0.09, 'triangle', 240); } // the sad trombone, politely
}
/** Past somebody: up the stairs and a bright chord. */
export function passSound() { if (ready()) { [523, 659, 784].forEach((f, i) => note(f, i * 0.07, 0.12, 0.08, 'triangle')); [1047, 1319, 1568].forEach((f) => bell(f, 0.22, 1, 0.07)); } }
export function endSound() { if (ready()) [392, 523, 659, 784, 1047].forEach((f, i) => { bell(f, i * 0.09, 0.9, 0.09); bell(f * 1.5, 0.5 + i * 0.02, 1.2, 0.03); }); }
export function buzz(p: number | number[]) { if (!halfSoundOn()) return; try { navigator.vibrate?.(p); } catch { /* optional */ } }
