// 산타의 빙판 배달 sounds, all made here (no files): a glide on ice, and a different bump for each thing he hits.
// A few takes of each are baked when sound wakes up (the first tap or key), so playing one is a buffer start, and each
// play varies its pitch and level a little. Vibration (where the phone has it) follows the same switch.
let ctx: AudioContext | null = null;
let out: GainNode | null = null;
const bank: Record<string, AudioBuffer[]> = {};
const KEY = 'puzzlthink_ice_sound';
let on: boolean | null = null;
const read = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };
export const iceSoundOn = () => (on ??= read());
export const setIceSound = (v: boolean) => { on = v; try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* optional */ } };

type Gen = (t: number, s: { n: () => number; k: number }) => number;
function bakeAll(c: AudioContext) {
  const sr = c.sampleRate;
  const make = (secs: number, takes: number, f: Gen) => Array.from({ length: takes }, (_, k) => {
    const b = c.createBuffer(1, Math.ceil(sr * secs), sr), d = b.getChannelData(0);
    let seed = 1 + k * 7919;
    const n = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
    for (let i = 0; i < d.length; i++) d[i] = f(i / sr, { n, k });
    // soft clip and normalise to a common level
    let peak = 0; for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
    if (peak > 0) for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] / peak * 1.2) * 0.8;
    return b;
  });
  // band-limited noise helpers (one-pole filters kept per take)
  const band = (lo: number, hi: number) => { let a = 0, b = 0; const ka = 1 - Math.exp(-2 * Math.PI * hi / sr), kb = 1 - Math.exp(-2 * Math.PI * lo / sr); return (x: number) => { a += (x - a) * ka; b += (a - b) * kb; return a - b; }; };

  // the glide: an airy hiss of the blades on ice with a slow wobble; the play envelope shapes it
  bank.glide = make(1.4, 3, (() => { let f: ((x: number) => number) | null = null, g: ((x: number) => number) | null = null, last = -1; return (t, s) => {
    if (s.k !== last) { last = s.k; f = band(1800, 6500); g = band(300, 900); }
    const w = 1 + 0.25 * Math.sin(2 * Math.PI * (2.2 + s.k * 0.4) * t);
    return (f!(s.n()) * 0.9 * w + g!(s.n()) * 0.5) * Math.min(1, t / 0.03) * Math.min(1, (1.4 - t) / 0.05);
  }; })());
  // a thud on the snow bank, with ice chips ticking
  bank.wall = make(0.4, 4, (() => { let f: ((x: number) => number) | null = null, last = -1; return (t, s) => {
    if (s.k !== last) { last = s.k; f = band(80, 900); }
    const body = Math.sin(2 * Math.PI * (82 + s.k * 9) * t * (1 - t * 0.9)) * Math.exp(-t * 22);
    const thump = f!(s.n()) * Math.exp(-t * 30) * 1.6;
    const chips = [0.018, 0.041, 0.067, 0.09].reduce((a, at, i) => a + (t > at ? Math.sin(2 * Math.PI * (3200 + i * 700 + s.k * 150) * (t - at)) * Math.exp(-(t - at) * 260) * 0.25 : 0), 0);
    return body * 1.2 + thump + chips;
  }; })());
  // a bump into a fir: a soft thump, needles rustling, snow sliding off
  bank.tree = make(0.9, 4, (() => { let f: ((x: number) => number) | null = null, g: ((x: number) => number) | null = null, last = -1; return (t, s) => {
    if (s.k !== last) { last = s.k; f = band(60, 500); g = band(2500, 8000); }
    const thump = (f!(s.n()) * 1.8 + Math.sin(2 * Math.PI * 110 * t) * 0.8) * Math.exp(-t * 24);
    const rustle = g!(s.n()) * (Math.exp(-t * 7) * 0.7) * (0.6 + 0.4 * Math.sin(2 * Math.PI * 23 * t));
    const poff = t > 0.12 ? band(400, 2000)(s.n()) * Math.exp(-(t - 0.12) * 9) * 0.5 : 0;
    return thump + rustle + poff;
  }; })());
  // a knock on the door, then the present goes down the chimney: a bright jingle of small bells
  bank.house = make(1.3, 3, (t, s) => {
    const knock = (at: number) => (t > at ? Math.sin(2 * Math.PI * (190 + s.k * 12) * (t - at)) * Math.exp(-(t - at) * 40) : 0);
    let bells = 0;
    const hits = [0.16, 0.24, 0.31, 0.43, 0.52];
    for (let i = 0; i < hits.length; i++) {
      const u = t - hits[i] - s.k * 0.008 * i;
      if (u < 0) continue;
      const f0 = [2093, 2637, 2349, 3136, 2793][(i + s.k) % 5];
      bells += (Math.sin(2 * Math.PI * f0 * u) + 0.5 * Math.sin(2 * Math.PI * f0 * 2.76 * u) + 0.25 * Math.sin(2 * Math.PI * f0 * 5.4 * u)) * Math.exp(-u * (6 + i)) * 0.32;
    }
    const pop = t > 0.62 ? Math.sin(2 * Math.PI * 520 * (t - 0.62) * (1 - (t - 0.62) * 3)) * Math.exp(-(t - 0.62) * 30) * 0.5 : 0;
    return knock(0) * 0.9 + knock(0.05) * 0.6 + bells + pop;
  });
  // thin ice cracking under him: dry snaps
  bank.crack = make(0.35, 4, (t, s) => {
    let v = 0;
    for (let i = 0; i < 7; i++) { const at = (i * 0.037 + ((s.k * 13 + i * 7) % 5) * 0.006); const u = t - at; if (u > 0) v += s.n() * Math.exp(-u * 380) * (1 - i * 0.1); }
    return v + Math.sin(2 * Math.PI * (1400 + s.k * 90) * t) * Math.exp(-t * 60) * 0.3;
  });
  // it gives way: a crunch, a plunk, and bubbles
  bank.splash = make(0.9, 3, (() => { let f: ((x: number) => number) | null = null, last = -1; return (t, s) => {
    if (s.k !== last) { last = s.k; f = band(200, 3000); }
    const crunch = f!(s.n()) * Math.exp(-t * 18) * 1.2;
    const plunk = t > 0.05 ? Math.sin(2 * Math.PI * (700 - 500 * Math.min(1, (t - 0.05) * 6)) * (t - 0.05)) * Math.exp(-(t - 0.05) * 9) : 0;
    let bub = 0; for (let i = 0; i < 4; i++) { const u = t - 0.18 - i * 0.09 - s.k * 0.01; if (u > 0) bub += Math.sin(2 * Math.PI * (900 + i * 260) * u * (1 + u * 4)) * Math.exp(-u * 40) * 0.3; }
    return crunch + plunk * 0.8 + bub;
  }; })());
  // stopping at the edge of dark water: a small cold plip
  bank.water = make(0.4, 3, (t, s) => Math.sin(2 * Math.PI * (520 + s.k * 40) * t * (1 + t * 2)) * Math.exp(-t * 16) + band(300, 1800)(s.n()) * Math.exp(-t * 40) * 0.4);
  // a push into nothing: a muffled tap
  bank.nudge = make(0.15, 2, (t) => Math.sin(2 * Math.PI * 140 * t) * Math.exp(-t * 50));
  // undo: a short swish backwards
  bank.undo = make(0.3, 2, (() => { let f: ((x: number) => number) | null = null, last = -1; return (t, s) => {
    if (s.k !== last) { last = s.k; f = band(900, 5000); }
    return f!(s.n()) * Math.sin(Math.PI * t / 0.3) ** 2 * (0.4 + t * 2);
  }; })());
  // 우주산타: the wind-up hum, the boost, and a deep landing
  bank.charge = make(0.3, 2, (t, s) => Math.sin(2 * Math.PI * (120 + 500 * t * t * 10) * t) * Math.min(1, t / 0.25) * 0.6 + s.n() * 0.08 * (t / 0.3));
  bank.boom = make(1.2, 3, (() => { let f: ((x: number) => number) | null = null, last = -1; return (t, s) => {
    if (s.k !== last) { last = s.k; f = band(30, 400); }
    const sub = Math.sin(2 * Math.PI * (55 + s.k * 6) * t * (1 - t * 0.3)) * Math.exp(-t * 5);
    const hit = f!(s.n()) * Math.exp(-t * 14) * 1.4;
    const ring = Math.sin(2 * Math.PI * 880 * t) * Math.exp(-t * 8) * 0.12 + Math.sin(2 * Math.PI * 1320 * t) * Math.exp(-t * 6) * 0.08;
    return sub * 1.3 + hit + ring;
  }; })());
  bank.cosmic = make(1.6, 2, (t, s) => {
    let v = 0; const notes = [1568, 2093, 2349, 3136];
    notes.forEach((f, i) => { const u = t - i * 0.07 - s.k * 0.01; if (u > 0) v += Math.sin(2 * Math.PI * f * u) * Math.exp(-u * 3) * 0.3 + Math.sin(2 * Math.PI * f * 1.5 * u) * Math.exp(-u * 4) * 0.1; });
    return v;
  });
  // a cleared map: a little sleigh-bell flourish
  bank.win = make(2.2, 1, (t) => {
    const mel = [[0, 1047], [0.12, 1319], [0.24, 1568], [0.36, 2093], [0.62, 1760], [0.74, 2093], [0.98, 2637]];
    let v = 0;
    for (const [at, f] of mel) { const u = t - at; if (u > 0) v += (Math.sin(2 * Math.PI * f * u) + 0.35 * Math.sin(2 * Math.PI * f * 2 * u)) * Math.exp(-u * 3.2) * 0.3; }
    for (let i = 0; i < 14; i++) { const u = t - i * 0.07; if (u > 0) v += Math.sin(2 * Math.PI * (4200 + (i % 3) * 600) * u) * Math.exp(-u * 30) * 0.12; }
    return v;
  });
}

/** Call on the first touch or key: browsers let sound start only then. */
export function wakeIceSound() {
  if (typeof window === 'undefined') return;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!ctx) { ctx = new AC({ latencyHint: 'interactive' }); out = ctx.createGain(); out.gain.value = 0.7; out.connect(ctx.destination); bakeAll(ctx); }
    if (ctx.state !== 'running') void ctx.resume();
  } catch { /* optional */ }
}

export type Sfx = 'glide' | 'wall' | 'tree' | 'house' | 'crack' | 'splash' | 'water' | 'nudge' | 'undo' | 'charge' | 'boom' | 'cosmic' | 'win';
const lastTake: Record<string, number> = {};

/** Plays a sound. `dur` (s) stretches the glide's envelope to the slide; `gain` and `rate` adjust it. */
export function play(k: Sfx, o: { gain?: number; rate?: number; dur?: number; pan?: number } = {}) {
  if (!iceSoundOn() || !ctx || !out || ctx.state !== 'running') return;
  const takes = bank[k];
  if (!takes?.length) return;
  let i = Math.floor(Math.random() * takes.length);
  if (takes.length > 1 && i === lastTake[k]) i = (i + 1) % takes.length;
  lastTake[k] = i;
  try {
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = takes[i];
    s.playbackRate.value = (o.rate ?? 1) * (0.95 + Math.random() * 0.1);
    const base = (o.gain ?? 1) * (0.88 + Math.random() * 0.2) * 0.5;
    const now = ctx.currentTime;
    if (k === 'glide' && o.dur) {
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(base, now + 0.035);
      g.gain.setValueAtTime(base, now + Math.max(0.04, o.dur - 0.06));
      g.gain.exponentialRampToValueAtTime(0.0001, now + o.dur + 0.04);
    } else g.gain.value = base;
    let node: AudioNode = s.connect(g);
    if (o.pan !== undefined && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); node = node.connect(p); }
    node.connect(out);
    s.start();
    if (k === 'glide' && o.dur) s.stop(now + o.dur + 0.1);
  } catch { /* optional */ }
}

/** A short buzz where the device has one (after the first tap only: browsers warn otherwise). */
export function buzz(pattern: number | number[]) {
  if (!iceSoundOn() || typeof navigator === 'undefined' || !('vibrate' in navigator)) return;
  if (!(navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive) return;
  try { navigator.vibrate(pattern); } catch { /* optional */ }
}
