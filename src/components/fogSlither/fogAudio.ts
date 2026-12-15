// 안개 슬리더 sounds, synthesized with Web Audio (no files): a glass chime for a lamp (its pitch climbs a pentatonic
// scale as the path grows), a wooden tick for ✕, a breath of wind when fog lifts, a low thud for a lamp blown out, and an
// arpeggio when the loop closes. Off with the header's sound button (remembered in this browser). Haptics on Android.
type WebkitWindow = Window & typeof globalThis & { webkitAudioContext?: typeof AudioContext };

const MUTE_KEY = 'puzzlthink_fog_sound';
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;

export const fogSoundOn = () => { try { return localStorage.getItem(MUTE_KEY) !== '0'; } catch { return true; } };
export const setFogSound = (on: boolean) => { try { localStorage.setItem(MUTE_KEY, on ? '1' : '0'); } catch { /* optional */ } };

function audio() {
  if (typeof window === 'undefined' || !fogSoundOn()) return null;
  const AC = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    // a short soft echo, like a lake at dawn
    const delay = ctx.createDelay(1);
    delay.delayTime.value = 0.19;
    const fb = ctx.createGain();
    fb.gain.value = 0.28;
    const wet = ctx.createGain();
    wet.gain.value = 0.22;
    master.connect(ctx.destination);
    master.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Call from the first tap so iOS lets sound play. */
export function unlockFogAudio() { audio(); }

function bell(c: AudioContext, freq: number, at: number, dur: number, vol: number) {
  // a sine with a quiet inharmonic partial: glass rather than beep
  for (const [mult, v] of [[1, vol], [2.76, vol * 0.22], [5.4, vol * 0.07]] as const) {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq * mult, at);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(v, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur / mult ** 0.3);
    o.connect(g).connect(master!);
    o.start(at); o.stop(at + dur + 0.05);
  }
}

function hiss(c: AudioContext, at: number, dur: number, vol: number, from: number, to: number, type: BiquadFilterType = 'bandpass') {
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let x = 12345;
    for (let i = 0; i < d.length; i++) { x = (x * 1103515245 + 12345) & 0x7fffffff; d[i] = (x / 0x3fffffff) - 1; }
  }
  const s = c.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  const f = c.createBiquadFilter();
  f.type = type;
  f.Q.value = 0.8;
  f.frequency.setValueAtTime(from, at);
  f.frequency.exponentialRampToValueAtTime(to, at + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + dur * 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  s.connect(f).connect(g).connect(master!);
  s.start(at); s.stop(at + dur + 0.05);
}

// D major pentatonic over two octaves
const SCALE = [587.3, 659.3, 740, 880, 987.8, 1174.7, 1318.5, 1480, 1760, 1975.5];

export function playLamp(step: number) {
  const c = audio(); if (!c) return;
  bell(c, SCALE[Math.min(SCALE.length - 1, Math.max(0, step))], c.currentTime, 0.9, 0.16);
}
export function playCross() {
  const c = audio(); if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(420, t);
  o.frequency.exponentialRampToValueAtTime(180, t + 0.06);
  g.gain.setValueAtTime(0.12, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  o.connect(g).connect(master!);
  o.start(t); o.stop(t + 0.1);
}
export function playReveal(count: number) {
  const c = audio(); if (!c || count <= 0) return;
  hiss(c, c.currentTime + 0.04, 0.55 + Math.min(count, 6) * 0.06, 0.05, 700, 2400);
}
export function playWrong() {
  const c = audio(); if (!c) return;
  const t = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(150, t);
  o.frequency.exponentialRampToValueAtTime(70, t + 0.35);
  g.gain.setValueAtTime(0.32, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
  o.connect(g).connect(master!);
  o.start(t); o.stop(t + 0.5);
  hiss(c, t + 0.05, 0.5, 0.07, 3000, 400, 'lowpass'); // the flame going out
}
export function playWind() {
  const c = audio(); if (!c) return;
  hiss(c, c.currentTime, 1.6, 0.09, 300, 1800);
}
export function playClear() {
  const c = audio(); if (!c) return;
  const t = c.currentTime;
  [0, 2, 4, 5, 7, 9].forEach((k, i) => bell(c, SCALE[k], t + i * 0.11, 1.8, 0.14));
  bell(c, SCALE[9] / 2, t + 0.7, 2.6, 0.1);
}
export function playFail() {
  const c = audio(); if (!c) return;
  const t = c.currentTime;
  [740, 659.3, 587.3, 440].forEach((f, i) => bell(c, f / 2, t + i * 0.22, 1.3, 0.1));
  hiss(c, t, 2.2, 0.06, 900, 200, 'lowpass');
}

/** Short vibrations where the browser allows them (not iOS). */
export function buzz(kind: 'ok' | 'wrong' | 'clear' | 'tap') {
  try {
    if (!fogSoundOn() || typeof navigator === 'undefined' || !navigator.vibrate) return;
    // Chrome warns about vibrate before the first tap; every caller runs from a tap or after one
    navigator.vibrate(kind === 'ok' ? 8 : kind === 'tap' ? 4 : kind === 'wrong' ? [20, 40, 20] : [10, 30, 10, 30, 60]);
  } catch { /* optional */ }
}
