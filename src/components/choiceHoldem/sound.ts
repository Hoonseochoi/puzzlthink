// Small synthesized sounds for 초이스 홀덤 (chips, a card turning, the split, an all-in heartbeat, a won pot).
// Off with the table's toggle; silent until the player has touched the page.
type WebkitWindow = Window & typeof globalThis & { webkitAudioContext?: typeof AudioContext };
let ctx: AudioContext | null = null;
const KEY = 'puzzlthink_choice_holdem_mute';

export function chSoundOn() { try { return localStorage.getItem(KEY) !== '1'; } catch { return true; } }
export function setChSound(on: boolean) { try { localStorage.setItem(KEY, on ? '0' : '1'); } catch { /* optional */ } }

function context() {
  if (typeof window === 'undefined' || !chSoundOn()) return null;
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

export function playChips() { const c = context(); if (!c) return; [0, 0.05, 0.1].forEach((d, i) => tone(c, 2300 - i * 280, 0.05, 0.035, 'triangle', d)); }
export function playCard() { const c = context(); if (!c) return; tone(c, 880, 0.06, 0.04, 'triangle'); tone(c, 520, 0.08, 0.03, 'sine', 0.03); }
export function playSplit() { const c = context(); if (!c) return; tone(c, 660, 0.09, 0.045, 'triangle'); tone(c, 990, 0.12, 0.04, 'triangle', 0.09); }
export function playAllIn() { const c = context(); if (!c) return; [0, 0.32].forEach((d) => { tone(c, 70, 0.18, 0.16, 'sine', d, 45); tone(c, 70, 0.16, 0.11, 'sine', d + 0.14, 45); }); }
export function playWin() { const c = context(); if (!c) return; [523, 659, 784, 1046].forEach((f, i) => tone(c, f, 0.22, 0.05, 'triangle', i * 0.08)); }
export function playLose() { const c = context(); if (!c) return; tone(c, 392, 0.25, 0.05, 'triangle'); tone(c, 311, 0.35, 0.05, 'triangle', 0.18); }
