// 퍼즐띵크 큐브 sounds, all made here (no files). A turn is two sounds, like a real cube: the brush of the layer as it
// starts and the click as it lands — a stone put down on wood. Eight clicks are baked ahead of time, so playing one is
// a buffer start (no work on the way), and no two in a row are the same.
let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let clicks: AudioBuffer[] = [], brushes: AudioBuffer[] = [];
let last = -1;
const KEY = 'puzzlthink_cube_sound', BUZZ = 'puzzlthink_cube_buzz';
let on: boolean | null = null, buzzOn: boolean | null = null;
const read = (k: string) => { try { return localStorage.getItem(k) !== '0'; } catch { return true; } };
const write = (k: string, v: boolean) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch { /* optional */ } };
export const cubeSoundOn = () => (on ??= read(KEY));
export const setCubeSound = (v: boolean) => { on = v; write(KEY, v); };
export const cubeBuzzOn = () => (buzzOn ??= read(BUZZ));
export const setCubeBuzz = (v: boolean) => { buzzOn = v; write(BUZZ, v); };
export const canBuzz = () => typeof navigator !== 'undefined' && 'vibrate' in navigator;

function bake(c: AudioContext) {
  const sr = c.sampleRate;
  const make = (secs: number, f: (t: number, i: number) => number) => { const b = c.createBuffer(1, Math.ceil(sr * secs), sr), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = f(i / sr, i); return b; };
  clicks = Array.from({ length: 8 }, (_, k) => {
    // two tiny knocks a few ms apart (the magnet, then the stop): a woody body, a glassy edge and a grain of noise
    const body = 330 + k * 17 + Math.random() * 24, edge = 2350 + Math.random() * 700, gap = 0.006 + Math.random() * 0.005;
    let lp = 0;
    return make(0.09, (t) => {
      const knock = (u: number, g: number) => (u < 0 ? 0 : g * (Math.sin(2 * Math.PI * body * u * (1 - u * 1.6)) * Math.exp(-u * 85) * 0.75 + Math.sin(2 * Math.PI * edge * u) * Math.exp(-u * 330) * 0.34));
      const n = Math.random() * 2 - 1; lp += (n - lp) * 0.42;
      return knock(t, 0.55) + knock(t - gap, 1) + (n - lp) * Math.exp(-t * 420) * 0.5;
    });
  });
  brushes = Array.from({ length: 4 }, () => {
    let a = 0, b = 0; const w = 0.10 + Math.random() * 0.05;
    return make(0.1, (t) => { const n = Math.random() * 2 - 1; a += (n - a) * w * 3; b += (a - b) * w; return (a - b) * Math.sin(Math.PI * Math.min(1, t / 0.1)) ** 1.5 * 0.8; });
  });
}

/** Call on the first touch or key: browsers let sound start only then. */
export function wakeCubeSound() {
  if (typeof window === 'undefined') return;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    if (!ctx) { ctx = new AC({ latencyHint: 'interactive' }); out = ctx.createGain(); out.gain.value = 0.85; out.connect(ctx.destination); bake(ctx); }
    if (ctx.state !== 'running') void ctx.resume();
  } catch { /* optional */ }
}
function shot(b: AudioBuffer | undefined, rate: number, gain: number) {
  if (!b || !ctx || !out || ctx.state !== 'running') return;
  const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = b; s.playbackRate.value = rate; g.gain.value = gain;
  s.connect(g).connect(out); s.start();
}
/** A layer starts: `speed` in quarters a second. */
export function brushSound(speed: number) { if (cubeSoundOn()) shot(brushes[Math.floor(Math.random() * brushes.length)], 0.9 + Math.min(1, speed / 24) * 0.7 + Math.random() * 0.1, 0.25 + Math.min(1, speed / 24) * 0.4); }
/** A layer lands. */
export function clickSound(hard: number) {
  if (!cubeSoundOn() || !clicks.length) return;
  let k = Math.floor(Math.random() * clicks.length); if (k === last) k = (k + 1) % clicks.length; last = k;
  shot(clicks[k], 0.94 + Math.random() * 0.13, 0.42 + Math.min(1, hard) * 0.4);
}
export function buzz(p: number | number[]) { if (!cubeBuzzOn()) return; try { navigator.vibrate?.(p); } catch { /* optional */ } }

type Note = [f: number, at: number, len: number, g: number];
const TUNES: Record<'solved' | 'step' | 'tick' | 'go' | 'fail', Note[]> = {
  solved: [[523, 0, 0.5, 0.1], [659, 0.08, 0.5, 0.1], [784, 0.16, 0.5, 0.1], [1047, 0.26, 0.9, 0.12], [1568, 0.34, 1.2, 0.05]],
  step: [[784, 0, 0.18, 0.07], [1175, 0.07, 0.3, 0.07]],
  tick: [[1320, 0, 0.05, 0.05]],
  go: [[880, 0, 0.12, 0.08], [1320, 0.06, 0.25, 0.08]],
  fail: [[392, 0, 0.2, 0.06], [294, 0.12, 0.35, 0.06]],
};
export function tune(k: keyof typeof TUNES) {
  if (!cubeSoundOn() || !ctx || !out || ctx.state !== 'running') return;
  const t0 = ctx.currentTime;
  for (const [f, at, len, g] of TUNES[k]) for (const [m, w] of [[1, 1], [2.76, 0.22]] as const) { // a small bell: a partial above the note
    const o = ctx.createOscillator(), a = ctx.createGain();
    o.frequency.value = f * m; a.gain.setValueAtTime(0.0001, t0 + at); a.gain.exponentialRampToValueAtTime(g * w, t0 + at + 0.006); a.gain.exponentialRampToValueAtTime(0.0001, t0 + at + len / m);
    o.connect(a).connect(out); o.start(t0 + at); o.stop(t0 + at + len + 0.05);
  }
}
