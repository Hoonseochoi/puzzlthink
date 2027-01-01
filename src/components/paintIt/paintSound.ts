// Paint it sounds, all made here (no files): a wet swish under the slide, a soft note for every cell that takes paint
// (climbing as the slide goes on), a rubbery thud with a splat at the wall, a chime at a colour star and a rising run when
// the picture is done. Each is made on its own in a spare moment after the first tap, so nothing holds up that first push.
// Vibration (where the phone has it) follows the same switch.
const KEY = 'puzzlthink_paint_sound';
let ctx: AudioContext | null = null, out: GainNode | null = null, on: boolean | null = null;
const bank: Record<string, AudioBuffer[]> = {};
const read = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };
export const paintSoundOn = () => (on ??= read());
export const setPaintSound = (v: boolean) => { on = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* optional */ } };

export type Sfx = 'thud' | 'note' | 'glide' | 'star' | 'nudge' | 'undo' | 'win' | 'stuck';
type Gen = (t: number, n: () => number) => number;
const TAU = Math.PI * 2;
const bell = (u: number, f: number, k: number) => (u < 0 ? 0 : (Math.sin(TAU * f * u) + 0.32 * Math.sin(TAU * f * 2.01 * u) + 0.12 * Math.sin(TAU * f * 3.98 * u) * Math.exp(-u * 18)) * Math.exp(-u * k));

function makers(sr: number): [Sfx, number, number, (take: number) => Gen][] {
  const band = (lo: number, hi: number) => { let a = 0, b = 0; const ka = 1 - Math.exp(-TAU * hi / sr), kb = 1 - Math.exp(-TAU * lo / sr); return (x: number) => { a += (x - a) * ka; b += (a - b) * kb; return a - b; }; };
  return [
    ['thud', 0.42, 3, (k) => { const f = band(90, 800), s = band(900, 3600); return (t, n) => Math.sin(TAU * (96 + k * 8) * t * (1 - t * 0.9)) * Math.exp(-t * 20) * 1.2 + f(n()) * Math.exp(-t * 34) * 1.3
      + s(n()) * (t > 0.02 ? Math.exp(-(t - 0.02) * 26) : 0) * 0.7 + (t > 0.05 ? Math.sin(TAU * (420 + k * 60) * (t - 0.05) * (1 + (t - 0.05) * 5)) * Math.exp(-(t - 0.05) * 42) * 0.35 : 0); }],
    ['note', 0.5, 1, () => (t) => bell(t, 523.25, 9) * Math.min(1, t / 0.004)],
    ['glide', 0.9, 2, (k) => { const f = band(500, 2600), g = band(180, 520); return (t, n) => (f(n()) * (0.7 + 0.3 * Math.sin(TAU * (9 + k * 2) * t)) + g(n()) * 0.9) * Math.min(1, t / 0.025) * Math.min(1, (0.9 - t) / 0.05); }],
    ['star', 1.1, 1, () => (t) => bell(t, 1046.5, 5) * 0.7 + bell(t - 0.06, 1568, 5) * 0.6 + bell(t - 0.12, 2093, 4.5) * 0.5],
    ['nudge', 0.14, 1, () => (t) => Math.sin(TAU * 150 * t) * Math.exp(-t * 48)],
    ['undo', 0.3, 1, () => { const f = band(700, 3600); return (t, n) => f(n()) * Math.sin(Math.PI * t / 0.3) ** 2 * (0.3 + t * 2.4); }],
    ['stuck', 0.6, 1, () => (t) => bell(t, 330, 8) * 0.8 + bell(t - 0.16, 262, 6) * 0.8],
    ['win', 2.4, 1, () => (t) => [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568, 2093].reduce((v, f, i) => v + bell(t - i * 0.075, f, 2.6) * 0.34, 0) + [1046.5, 1318.5, 1568].reduce((v, f) => v + bell(t - 0.72, f, 1.9) * 0.24, 0)],
  ];
}
function bake(c: AudioContext) {
  const jobs = makers(c.sampleRate);
  const next = () => {
    const j = jobs.shift();
    if (!j) return;
    const [name, secs, takes, make] = j;
    bank[name] = Array.from({ length: takes }, (_, k) => {
      const b = c.createBuffer(1, Math.ceil(c.sampleRate * secs), c.sampleRate), d = b.getChannelData(0), f = make(k);
      let seed = 1 + k * 7919, peak = 0;
      const n = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
      for (let i = 0; i < d.length; i++) { d[i] = f(i / c.sampleRate, n); peak = Math.max(peak, Math.abs(d[i])); }
      for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] / (peak || 1) * 1.15) * 0.8;
      return b;
    });
    window.setTimeout(next, 24);
  };
  window.setTimeout(next, 0);
}

/** Call on the first touch or key: browsers let sound start only then. */
export function wakePaintSound() {
  if (typeof window === 'undefined') return;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!ctx) { ctx = new AC({ latencyHint: 'interactive' }); out = ctx.createGain(); out.gain.value = 0.7; out.connect(ctx.destination); bake(ctx); }
    if (ctx.state !== 'running') void ctx.resume();
  } catch { /* optional */ }
}

/** Plays a sound. `semis` moves it in semitones; `dur` (s) shapes the glide to the slide. */
export function play(k: Sfx, o: { gain?: number; semis?: number; dur?: number; pan?: number; steady?: boolean } = {}) {
  if (!paintSoundOn() || !ctx || !out || ctx.state !== 'running' || !bank[k]?.length) return;
  try {
    const s = ctx.createBufferSource(), g = ctx.createGain(), now = ctx.currentTime;
    s.buffer = bank[k][Math.floor(Math.random() * bank[k].length)];
    s.playbackRate.value = 2 ** ((o.semis ?? 0) / 12) * (o.steady ? 1 : 0.96 + Math.random() * 0.08);
    const base = (o.gain ?? 1) * 0.5;
    if (k === 'glide' && o.dur) {
      g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(base, now + 0.03);
      g.gain.setValueAtTime(base, now + Math.max(0.035, o.dur - 0.05)); g.gain.exponentialRampToValueAtTime(0.0001, now + o.dur + 0.04);
    } else g.gain.value = base;
    let node: AudioNode = s.connect(g);
    if (o.pan !== undefined && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); node = node.connect(p); }
    node.connect(out); s.start();
    if (k === 'glide' && o.dur) s.stop(now + o.dur + 0.1);
  } catch { /* optional */ }
}
/** The note for the i-th fresh cell of a slide: up a pentatonic scale. */
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
export const cellNote = (i: number, pan: number) => play('note', { gain: 0.3, semis: PENTA[Math.min(i, PENTA.length - 1)], pan, steady: true });

/** A short buzz where the device has one (after the first tap only: browsers warn otherwise). */
export function buzz(pattern: number | number[]) {
  if (!paintSoundOn() || typeof navigator === 'undefined' || !('vibrate' in navigator)) return;
  if (!(navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive) return;
  try { navigator.vibrate(pattern); } catch { /* optional */ }
}
