// Small synthesized sounds for 3층 오목 (a stone placed, a stone stacked, a round won). Off with the toggle.
type WebkitWindow = Window & typeof globalThis & { webkitAudioContext?: typeof AudioContext };
let ctx: AudioContext | null = null;
const KEY = 'puzzlthink_three_story_omok_mute';

export function tsoSoundOn() { try { return localStorage.getItem(KEY) !== '1'; } catch { return true; } }
export function setTsoSound(on: boolean) { try { localStorage.setItem(KEY, on ? '0' : '1'); } catch { /* optional */ } }

function context() {
  if (typeof window === 'undefined' || !tsoSoundOn()) return null;
  try { if (!navigator.userActivation?.hasBeenActive) return null; } catch { /* old browsers */ }
  const C = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
  if (!C) return null;
  ctx ??= new C();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}
function tone(c: AudioContext, f: number, d: number, v: number, type: OscillatorType = 'sine', delay = 0, to?: number) {
  const t = c.currentTime + delay;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + d);
}

/** A stone on the wood. */
export function playPlace() { const c = context(); if (c) { tone(c, 520, 0.07, 0.12, 'triangle', 0, 260); tone(c, 1400, 0.03, 0.04, 'square'); } }
/** A stone landing on a stack: higher for each level. */
export function playStack(level: number) { const c = context(); if (c) { const f = 420 + level * 160; tone(c, f, 0.08, 0.12, 'triangle', 0, f * 0.6); tone(c, f * 2.2, 0.05, 0.05, 'sine', 0.03); } }
export function playRoundWin() { const c = context(); if (c) [523, 659, 784, 1047].forEach((f, i) => tone(c, f, 0.18, 0.09, 'triangle', i * 0.09)); }
export function playRoundLose() { const c = context(); if (c) [392, 330, 262].forEach((f, i) => tone(c, f, 0.22, 0.08, 'sine', i * 0.12)); }
