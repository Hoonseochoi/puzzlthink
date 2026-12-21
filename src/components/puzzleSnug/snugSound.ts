// 퍼즐 스너그 sounds: tiny synthesized clicks and chimes (Web Audio, no files). Silent until the page has been touched.
let ctx: AudioContext | null = null;
const KEY = 'puzzlthink_snug_sound';
export const snugSoundOn = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };
export const setSnugSound = (on: boolean) => { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* optional */ } };

export type SnugSfx = 'grab' | 'snap' | 'back' | 'turn' | 'flip' | 'tick' | 'win' | 'steal';
const NOTES: Record<SnugSfx, [number, number, number, OscillatorType][]> = {
  // [frequency, start s, length s, wave]
  grab: [[660, 0, 0.05, 'sine']],
  snap: [[520, 0, 0.06, 'triangle'], [880, 0.03, 0.08, 'sine']],
  back: [[330, 0, 0.09, 'sine']],
  turn: [[740, 0, 0.05, 'triangle'], [990, 0.035, 0.05, 'sine']],
  flip: [[600, 0, 0.05, 'sine'], [450, 0.04, 0.06, 'sine']],
  tick: [[1200, 0, 0.025, 'square']],
  win: [[523, 0, 0.16, 'triangle'], [659, 0.1, 0.16, 'triangle'], [784, 0.2, 0.2, 'triangle'], [1047, 0.32, 0.36, 'sine']],
  steal: [[392, 0, 0.12, 'sawtooth'], [523, 0.1, 0.12, 'triangle'], [784, 0.22, 0.3, 'sine']],
};

export function sfx(k: SnugSfx) {
  if (typeof window === 'undefined') return;
  try {
    if (!(navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive) return;
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    const t0 = ctx.currentTime;
    for (const [f, at, len, wave] of NOTES[k]) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = wave; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + at);
      g.gain.exponentialRampToValueAtTime(k === 'tick' ? 0.03 : 0.08, t0 + at + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len);
      o.connect(g).connect(ctx.destination);
      o.start(t0 + at); o.stop(t0 + at + len + 0.02);
    }
  } catch { /* optional */ }
}
