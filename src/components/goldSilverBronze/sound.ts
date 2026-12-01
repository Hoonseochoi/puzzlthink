// Small synthesized sounds for 금은동 (no files): a stone on the brass pan, chips, the scale settling, the lid, a win.
// Off with the table's toggle. Haptics ride along on phones (vibrate), only after the player has touched the page.
type WebkitWindow = Window & typeof globalThis & { webkitAudioContext?: typeof AudioContext };
let ctx: AudioContext | null = null;
const KEY = 'puzzlthink_gold_silver_bronze_mute';

export function gsbSoundOn() { try { return localStorage.getItem(KEY) !== '1'; } catch { return true; } }
export function setGsbSound(on: boolean) { try { localStorage.setItem(KEY, on ? '0' : '1'); } catch { /* optional */ } }

function context() {
  if (typeof window === 'undefined' || !gsbSoundOn()) return null;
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

/** Haptics (phones), only after a tap on the page. */
export function buzz(pattern: number | number[]) {
  try { if (gsbSoundOn() && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(pattern); } catch { /* optional */ }
}

/** A stone set on the brass pan: gold rings higher than bronze. */
export function playStone(color: 'gold' | 'silver' | 'bronze' = 'bronze') {
  const c = context(); if (!c) return;
  const f = color === 'gold' ? 1760 : color === 'silver' ? 1480 : 1120;
  tone(c, f, 0.09, 0.05, 'triangle'); tone(c, f * 2.01, 0.05, 0.02, 'sine', 0.005); tone(c, 180, 0.05, 0.04, 'sine');
  buzz(8);
}
/** Chips onto the pot. */
export function playChips() { const c = context(); if (!c) return; [0, 0.05, 0.1].forEach((d, i) => tone(c, 2300 - i * 280, 0.05, 0.035, 'triangle', d)); buzz(12); }
/** The scale settling after a weight goes up. */
export function playScale() { const c = context(); if (!c) return; tone(c, 220, 0.35, 0.04, 'sine', 0, 180); tone(c, 660, 0.18, 0.02, 'triangle', 0.08); }
/** The lids come off. */
export function playLid() { const c = context(); if (!c) return; tone(c, 320, 0.25, 0.05, 'sawtooth', 0, 900); tone(c, 1200, 0.12, 0.03, 'triangle', 0.18); buzz(20); }
/** One row of the comparison lighting up. */
export function playTick(win = false) { const c = context(); if (!c) return; tone(c, win ? 988 : 660, 0.1, 0.04, 'triangle'); }
/** Winning a pot. */
export function playWin() { const c = context(); if (!c) return; [523, 659, 784, 1046].forEach((f, i) => tone(c, f, 0.22, 0.05, 'triangle', i * 0.08)); buzz([25, 40, 25]); }
/** Losing a pot. */
export function playLose() { const c = context(); if (!c) return; tone(c, 330, 0.25, 0.04, 'sine', 0, 220); }
/** Kill weight: the pan hits the stop. */
export function playKill() { const c = context(); if (!c) return; tone(c, 90, 0.4, 0.12, 'sine', 0, 45); tone(c, 1400, 0.08, 0.04, 'square', 0.02); buzz([40, 30, 80]); }
/** My turn. */
export function playTurn() { const c = context(); if (!c) return; tone(c, 880, 0.08, 0.03, 'sine'); tone(c, 1320, 0.1, 0.03, 'sine', 0.07); buzz(15); }
