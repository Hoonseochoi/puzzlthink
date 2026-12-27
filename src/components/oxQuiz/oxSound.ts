// OX:실력과운 sounds, all made here (no files): the clock that climbs towards zero, the pads, the wait before the answer,
// right and wrong, a new stage. The music is a track of its own (stage 2).
const KEY = 'puzzlthink_ox_sound';
let ctx: AudioContext | null = null, out: GainNode | null = null, noise: AudioBuffer | null = null, on: boolean | null = null;
export const oxSoundOn = () => (on ??= (() => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } })());
export const setOxSound = (v: boolean) => { on = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* optional */ } };

/** Call on a tap: browsers let sound start only then. */
export function wakeOxSound() {
  if (typeof window === 'undefined') return;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!ctx) {
      ctx = new AC({ latencyHint: 'interactive' }); out = ctx.createGain(); out.gain.value = 0.8; out.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running') void ctx.resume();
  } catch { /* optional */ }
}
const ready = () => oxSoundOn() && ctx && out && ctx.state === 'running';
function note(f: number, at: number, len: number, g: number, type: OscillatorType = 'sine', to?: number) {
  const o = ctx!.createOscillator(), a = ctx!.createGain(), t = ctx!.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + 0.006); a.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(a).connect(out!); o.start(t); o.stop(t + len + 0.03);
}
function hiss(at: number, len: number, g: number, from: number, to: number) {
  const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), a = ctx!.createGain(), t = ctx!.currentTime + at;
  s.buffer = noise; s.loop = true; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
  a.gain.setValueAtTime(0.0001, t); a.gain.exponentialRampToValueAtTime(g, t + len * 0.25); a.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(a).connect(out!); s.start(t); s.stop(t + len + 0.03);
}
const bell = (f: number, at: number, len: number, g: number) => { note(f, at, len, g); note(f * 2.76, at, len / 2.4, g * 0.2); };

/** One second gone, `n` left: a dry tick that climbs, and a heartbeat under the last three. */
export function tickSound(n: number) {
  if (!ready()) return;
  note(n % 2 ? 1250 : 980, 0, 0.035, 0.05 + (10 - n) * 0.006, 'triangle');
  if (n <= 5) note(420 + (5 - n) * 90, 0.02, 0.1, 0.05, 'square');
  if (n <= 3) { note(78, 0, 0.16, 0.34, 'sine', 48); note(70, 0.2, 0.14, 0.24, 'sine', 44); }
}
export const pickSound = (i: number) => { if (ready()) { note(i ? 420 : 560, 0, 0.09, 0.1, 'triangle', i ? 380 : 640); note(1900, 0, 0.02, 0.03, 'square'); } };
export const lockSound = () => { if (ready()) { note(150, 0, 0.14, 0.3, 'sine', 70); hiss(0, 0.07, 0.16, 2400, 900); } };
/** The breath between the answer given and the answer known. */
export const waitSound = () => { if (ready()) for (let i = 0; i < 9; i++) note(110 + i * 7, i * 0.07, 0.07, 0.06 + i * 0.008, 'triangle'); };
/** Higher and wider with every right answer in a row. */
export function rightSound(streak: number, big = false) {
  if (!ready()) return;
  const up = 2 ** (Math.min(7, streak - 1) / 12);
  [523, 659, 784, 1047, ...(big ? [1319, 1568, 2093] : [])].forEach((f, i) => bell(f * up, i * 0.065, big ? 1.4 : 0.7, 0.11));
  note(131 * up, 0, 0.5, 0.18, 'triangle'); hiss(0, 0.5, 0.06, 3000, 9000);
}
export function wrongSound() { if (ready()) { note(196, 0, 0.3, 0.13, 'sawtooth', 146); note(185, 0.02, 0.36, 0.1, 'square', 110); note(60, 0, 0.3, 0.3, 'sine', 40); } }
export function stageSound(w: number) { if (!ready()) return; hiss(0, 0.9, 0.12, 300, 5200); const root = [392, 440, 294, 330, 277, 349][w - 1]; [1, 1.5, 2, w > 3 ? 2.378 : 2.52].forEach((k, i) => bell(root * k, 0.32 + i * 0.08, 1.3, 0.08)); }
export const countSound = (last: boolean) => { if (ready()) note(last ? 1047 : 523, 0, last ? 0.4 : 0.14, 0.13, 'triangle'); };
export const passSound = () => { if (ready()) [784, 988, 1175, 1568].forEach((f, i) => note(f, 0.1 + i * 0.05, 0.14, 0.06, 'triangle')); };
export const endSound = () => { if (ready()) [392, 523, 659, 784, 1047].forEach((f, i) => { bell(f, i * 0.1, 1, 0.09); bell(f * 1.5, 0.55 + i * 0.02, 1.3, 0.03); }); };
export function buzz(p: number | number[]) { if (!oxSoundOn()) return; try { navigator.vibrate?.(p); } catch { /* optional */ } }
