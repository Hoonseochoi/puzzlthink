// 퍼즐하프 sounds, all made here (no files): the slice (a blade through the air and the snap of the piece), the numbers
// ticking up, the word after them, the bells of an exact half, the end of the ten.
import type { Grade } from '@/lib/half/geometry';
import type { Crack } from './halfInside';

const KEY = 'puzzlthink_half_sound';
const slices = new Map<Crack, AudioBuffer>();
let ctx: AudioContext | null = null, out: GainNode | null = null, on: boolean | null = null;
export const halfSoundOn = () => (on ??= (() => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } })());
export const setHalfSound = (v: boolean) => { on = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* optional */ } };

/** Call on a tap: browsers let sound start only then. */
export function wakeHalfSound() {
  if (typeof window === 'undefined') return;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!ctx) { ctx = new AC({ latencyHint: 'interactive' }); out = ctx.createGain(); out.gain.value = 0.8; out.connect(ctx.destination); }
    if (ctx.state !== 'running') void ctx.resume();
  } catch { /* optional */ }
}
/** A swish that rises and falls, then the piece giving way, each stuff in its own way. */
function bake(c: AudioContext, crack: Crack): AudioBuffer {
  const sr = c.sampleRate, b = c.createBuffer(1, Math.ceil(sr * (crack === 'clang' || crack === 'glass' || crack === 'magic' ? 0.85 : 0.5)), sr), d = b.getChannelData(0), snap = 0.108, tau = 2 * Math.PI, sin = Math.sin, exp = Math.exp;
  // moments inside the cut where something small breaks
  const pops = Array.from({ length: crack === 'crunch' ? 22 : crack === 'stone' ? 9 : crack === 'glass' ? 10 : crack === 'juicy' ? 6 : 0 }, (_, i) => ({ at: (i + Math.random()) * (crack === 'crunch' ? 0.0105 : crack === 'glass' ? 0.03 : crack === 'stone' ? 0.022 : 0.026), g: 0.4 + Math.random() * 0.6, f: Math.random() }));
  let a = 0, z = 0, lp = 0, bp = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / sr, n = Math.random() * 2 - 1, w = 0.12 + 0.55 * Math.min(1, t / snap), u = t - snap;
    a += (n - a) * w; z += (a - z) * w * 0.35;
    let v = (a - z) * sin(Math.PI * Math.min(1, t / (snap * 1.7))) ** 2 * 1.1;
    if (u >= 0) {
      lp += (n - lp) * 0.09; bp += (n - lp - bp) * 0.35;
      const thump = (f: number, k: number) => sin(tau * f * u * (1 - u * 0.9)) * exp(-u * k);
      switch (crack) {
        case 'juicy': v += thump(190, 30) * 0.6 + lp * exp(-u * 13) * 1.5; for (const p of pops) { const q = u - p.at; if (q > 0) v += sin(tau * (320 + p.f * 420) * q * (1 + q * 9)) * exp(-q * 70) * p.g * 0.3; } break;
        case 'crunch': v += thump(165, 34) * 0.5; for (const p of pops) { const q = u - p.at; if (q > 0 && q < 0.03) v += (p.f < 0.5 ? n - lp : bp) * exp(-q * 300) * p.g * 0.62; } break;
        case 'chop': v += thump(310, 46) * 0.7 + thump(118, 24) * 0.7 + sin(tau * 742 * u) * exp(-u * 80) * 0.3 + (n - a) * exp(-u * 190) * 0.5; break;
        case 'clang': v += thump(150, 36) * 0.4 + (n - a) * exp(-u * 220) * 0.4; [[1180, 9, 0.2], [1810, 11, 0.15], [2930, 15, 0.12], [4270, 22, 0.08]].forEach(([f, k, g]) => { v += sin(tau * f * u) * exp(-u * k) * g; }); break;
        case 'glass': v += (n - a) * exp(-u * 95) * 0.6 + thump(420, 60) * 0.25; for (const p of pops) { const q = u - p.at; if (q > 0) v += sin(tau * (2300 + p.f * 3900) * q) * exp(-q * 26) * p.g * 0.13; } break;
        case 'squish': v += lp * exp(-u * 10) * (1.3 + 0.9 * sin(tau * 21 * u)) + sin(tau * (210 - 230 * u) * u) * exp(-u * 15) * 0.55; break;
        case 'rip': v += bp * exp(-u * 8.5) * (0.35 + 0.65 * Math.abs(((u * 74) % 1) * 2 - 1)) * 1.15 + thump(140, 40) * 0.35; break;
        case 'stone': v += thump(96, 19) * 0.95 + (n - a) * exp(-u * 70) * 0.5; for (const p of pops) { const q = u - p.at; if (q > 0) v += (sin(tau * (240 + p.f * 500) * q) + lp) * exp(-q * 95) * p.g * 0.34; } break;
        case 'magic': v += thump(170, 34) * 0.4; [784, 988, 1175, 1568, 1976].forEach((f, k) => { const q = u - k * 0.05; if (q > 0) v += (sin(tau * f * q) + 0.25 * sin(tau * f * 2.76 * q)) * exp(-q * 9) * 0.12; }); break;
        default: v += thump(165, 26) * 0.95 + (n - a) * exp(-u * 130) * 0.7 + sin(tau * 3100 * u) * exp(-u * 60) * 0.12; // snap
      }
    }
    d[i] = Math.max(-1, Math.min(1, v)) * Math.min(1, (d.length - i) / 400);
  }
  return b;
}
const ready = () => halfSoundOn() && ctx && out && ctx.state === 'running';
/** Makes the sound of the shape on the stage beforehand, so that the cut has nothing to wait for. */
export function readyCrack(k: Crack) { try { if (ctx && !slices.has(k)) slices.set(k, bake(ctx, k)); } catch { /* optional */ } }
export function sliceSound(k: Crack = 'snap') { if (!ready()) return; readyCrack(k); const s = ctx!.createBufferSource(), g = ctx!.createGain(); s.buffer = slices.get(k) ?? null; s.playbackRate.value = 0.94 + Math.random() * 0.14; g.gain.value = 0.75; s.connect(g).connect(out!); s.start(); }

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
