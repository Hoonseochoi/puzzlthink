// 3개의 문 sounds, synthesized with Web Audio (no files): a click on the pick, a creak or a hiss as the door opens,
// a bright chime for a 퍼띵 바둑알 (its pitch climbs with the rooms), a rush of air as the camera dives in, a fanfare
// for a milestone, and a low boom with a choir-like chord for the 헬 바둑알. Off with the header's sound button
// (remembered in this browser). Haptics where the browser has them.
type WebkitWindow = Window & typeof globalThis & { webkitAudioContext?: typeof AudioContext };

const MUTE_KEY = 'puzzlthink_td_sound';
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;

export const tdSoundOn = () => { try { return localStorage.getItem(MUTE_KEY) !== '0'; } catch { return true; } };
export const setTdSound = (on: boolean) => { try { localStorage.setItem(MUTE_KEY, on ? '1' : '0'); } catch { /* optional */ } };

function audio() {
  if (typeof window === 'undefined' || !tdSoundOn()) return null;
  const AC = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Call from a tap so iOS lets sound play. */
export function unlockTdAudio() { audio(); }

function tone(c: AudioContext, type: OscillatorType, f0: number, f1: number, at: number, dur: number, vol: number) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, at);
  o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(master!);
  o.start(at); o.stop(at + dur + 0.05);
}

function noise(c: AudioContext, at: number, dur: number, vol: number, from: number, to: number, type: BiquadFilterType = 'bandpass') {
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    let x = 98765;
    for (let i = 0; i < d.length; i++) { x = (x * 1103515245 + 12345) & 0x7fffffff; d[i] = (x / 0x3fffffff) - 1; }
  }
  const s = c.createBufferSource();
  s.buffer = noiseBuf; s.loop = true;
  const f = c.createBiquadFilter();
  f.type = type; f.Q.value = 1.2;
  f.frequency.setValueAtTime(from, at);
  f.frequency.exponentialRampToValueAtTime(to, at + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + dur * 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  s.connect(f).connect(g).connect(master!);
  s.start(at); s.stop(at + dur + 0.05);
}

export function playPick() { const c = audio(); if (!c) return; const t = c.currentTime; tone(c, 'square', 1400, 900, t, 0.04, 0.06); tone(c, 'sine', 220, 180, t, 0.12, 0.12); }

/** The door opening: wood and stone creak, steel clanks, the modern ones hiss. */
export function playOpen(kind: 'creak' | 'hiss' | 'clank' | 'shimmer') {
  const c = audio(); if (!c) return; const t = c.currentTime;
  if (kind === 'creak') { tone(c, 'sawtooth', 150, 70, t, 0.42, 0.05); noise(c, t, 0.4, 0.08, 900, 300); }
  else if (kind === 'clank') { tone(c, 'square', 110, 60, t, 0.18, 0.09); noise(c, t, 0.12, 0.12, 3000, 1200, 'highpass'); tone(c, 'sine', 70, 40, t + 0.12, 0.4, 0.14); }
  else if (kind === 'hiss') { noise(c, t, 0.38, 0.14, 4000, 900, 'highpass'); tone(c, 'sine', 880, 1320, t, 0.18, 0.03); }
  else { [1320, 1760, 2349].forEach((f, i) => tone(c, 'sine', f, f, t + i * 0.05, 0.5, 0.05)); noise(c, t, 0.4, 0.05, 6000, 2000, 'highpass'); }
}

/** A 퍼띵 바둑알: a two-note chime, a step higher every room (pentatonic, wrapping by octave). */
export function playPass(rooms: number) {
  const c = audio(); if (!c) return; const t = c.currentTime;
  const scale = [0, 2, 4, 7, 9];
  const step = rooms - 1;
  const semi = scale[step % 5] + 12 * Math.min(2, Math.floor(step / 5) % 3);
  const f = 523.25 * Math.pow(2, semi / 12);
  tone(c, 'triangle', f, f, t, 0.3, 0.16); tone(c, 'sine', f * 1.5, f * 1.5, t + 0.07, 0.42, 0.12); tone(c, 'sine', f * 3, f * 3, t + 0.07, 0.2, 0.03);
}

export function playWhoosh() { const c = audio(); if (!c) return; noise(c, c.currentTime, 0.5, 0.16, 300, 4200); }

export function playMilestone() {
  const c = audio(); if (!c) return; const t = c.currentTime;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(c, 'triangle', f, f, t + i * 0.08, 0.45, 0.12));
}

export function playHell() {
  const c = audio(); if (!c) return; const t = c.currentTime;
  tone(c, 'sine', 90, 28, t, 1.1, 0.5);
  noise(c, t, 0.6, 0.25, 400, 60, 'lowpass');
  [110, 116.5, 164.8].forEach((f) => tone(c, 'sawtooth', f, f * 0.94, t + 0.05, 1.3, 0.05));
}

export function buzz(pattern: number | number[]) {
  try { if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(pattern); } catch { /* optional */ }
}
