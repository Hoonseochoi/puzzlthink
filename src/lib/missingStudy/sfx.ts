"use client";

// Light sound effects (WebAudio, nothing to download) and haptics for the mystery game. Muted state is kept in
// localStorage. Vibration only runs after the player has touched the page (browsers warn otherwise) and is skipped
// when reduced motion is asked for.
export type Sfx = 'tap' | 'open' | 'clue' | 'unlock' | 'wrong' | 'flip' | 'token' | 'type' | 'stamp' | 'whoosh' | 'line' | 'notify';

/** An episode that ships recorded sound can take an effect over (EP.3, components/sleepless/contestAudio): the
 *  function is asked first and returns true when it played the effect itself. It is never asked while muted, so one
 *  switch still covers everything. Set back to null when that episode leaves the screen. */
let override: ((kind: Sfx) => boolean) | null = null;
export const setSfxOverride = (f: ((kind: Sfx) => boolean) | null) => { override = f; };

let ctx: AudioContext | null = null;
const MUTE_KEY = 'puzzlthink:missing-study:mute';
export const isMuted = () => { try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; } };
export const setMuted = (m: boolean) => { try { localStorage.setItem(MUTE_KEY, m ? '1' : '0'); } catch { /* ignore */ } };

function ac() {
  if (typeof window === 'undefined') return null;
  const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!C) return null;
  ctx ??= new C();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}
function tone(c: AudioContext, f: number, d: number, v: number, type: OscillatorType = 'sine', delay = 0, slide?: number) {
  const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + 0.02);
}
function hiss(c: AudioContext, d: number, v: number, delay = 0, freq = 2400) {
  const t = c.currentTime + delay, b = c.createBuffer(1, Math.ceil(c.sampleRate * d), c.sampleRate), data = b.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = v;
  s.connect(f).connect(g).connect(c.destination); s.start(t);
}

export function play(kind: Sfx) {
  if (isMuted()) return;
  if (override?.(kind)) return;
  const c = ac();
  if (!c) return;
  switch (kind) {
    case 'tap': tone(c, 660, 0.05, 0.05, 'triangle'); break;
    case 'type': tone(c, 880, 0.04, 0.04, 'square'); break;
    case 'line': tone(c, 520, 0.05, 0.035, 'triangle'); break;
    case 'open': hiss(c, 0.18, 0.08, 0, 1200); tone(c, 392, 0.12, 0.04, 'sine', 0.02, 523); break;
    case 'flip': hiss(c, 0.12, 0.09, 0, 3200); break;
    case 'whoosh': hiss(c, 0.25, 0.06, 0, 900); break;
    case 'clue': [784, 988, 1319].forEach((f, i) => tone(c, f, 0.18, 0.05, 'sine', i * 0.07)); break;
    case 'token': tone(c, 1046, 0.1, 0.05, 'triangle'); tone(c, 1568, 0.16, 0.05, 'triangle', 0.08); break;
    case 'unlock': tone(c, 220, 0.06, 0.08, 'square'); hiss(c, 0.06, 0.1, 0.05, 4000); [523, 659, 784, 1046].forEach((f, i) => tone(c, f, 0.22, 0.05, 'sine', 0.12 + i * 0.08)); break;
    case 'wrong': tone(c, 196, 0.16, 0.07, 'sawtooth'); tone(c, 164, 0.2, 0.06, 'sawtooth', 0.12); break;
    case 'notify': tone(c, 1175, 0.12, 0.05, 'sine'); tone(c, 1568, 0.2, 0.05, 'sine', 0.11); break;
    case 'stamp': tone(c, 110, 0.18, 0.12, 'sine', 0, 60); hiss(c, 0.1, 0.14, 0, 600); break;
  }
}

let touched = false;
if (typeof window !== 'undefined') {
  const mark = () => { touched = true; };
  window.addEventListener('pointerdown', mark, { once: true, capture: true });
  window.addEventListener('keydown', mark, { once: true, capture: true });
}
export const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
export function buzz(pattern: number | number[]) {
  if (!touched || reducedMotion() || isMuted()) return;
  try { navigator.vibrate?.(pattern); } catch { /* not allowed here */ }
}
