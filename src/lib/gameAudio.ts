type WebkitWindow = Window & typeof globalThis & {
  webkitAudioContext?: typeof AudioContext;
};

let sharedContext: AudioContext | null = null;

function getContext() {
  if (typeof window === 'undefined') return null;
  const AudioContextClass = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
  if (!AudioContextClass) return null;
  sharedContext ??= new AudioContextClass();
  if (sharedContext.state === 'suspended') void sharedContext.resume();
  return sharedContext;
}

function tone(context: AudioContext, frequency: number, duration: number, volume: number, type: OscillatorType = 'sine', delay = 0) {
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

function noise(context: AudioContext, duration: number, volume: number, delay = 0) {
  const start = context.currentTime + delay;
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = buffer;
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1800, start);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(filter).connect(gain).connect(context.destination);
  source.start(start);
}

export function unlockGameAudio() {
  const context = getContext();
  if (context?.state === 'suspended') void context.resume();
}

export function playCylinderSpin() {
  const context = getContext();
  if (!context) return;
  [0, 0.065, 0.13, 0.195].forEach((delay, index) => tone(context, 520 - index * 42, 0.045, 0.05, 'square', delay));
}

export function playDryFire() {
  const context = getContext();
  if (!context) return;
  tone(context, 170, 0.075, 0.08, 'square');
  tone(context, 1150, 0.025, 0.025, 'triangle', 0.015);
}

export function playRevolverShot() {
  const context = getContext();
  if (!context) return;
  noise(context, 0.42, 0.42);
  tone(context, 76, 0.5, 0.38, 'sine');
  tone(context, 155, 0.18, 0.16, 'sawtooth');
  noise(context, 0.2, 0.12, 0.08);
}

const MERGE_MUTE_KEY = 'puzzlthink_2048_mute';
export function mergeSoundOn() { try { return localStorage.getItem(MERGE_MUTE_KEY) !== '1'; } catch { return true; } }
export function setMergeSound(on: boolean) { try { localStorage.setItem(MERGE_MUTE_KEY, on ? '0' : '1'); } catch { /* Optional. */ } }

/** 2048: a soft marimba-like note on a merge, a little higher for every bigger block (pentatonic, so it stays calm). */
export function playMergeNote(value: number) {
  if (!mergeSoundOn()) return;
  const context = getContext();
  if (!context) return;
  const steps = [0, 2, 4, 7, 9];
  const n = Math.max(0, Math.round(Math.log2(value)) - 2);
  const semis = steps[n % 5] + 12 * Math.floor(n / 5);
  const f = 392 * 2 ** (semis / 12);
  tone(context, f, 0.32, 0.07, 'sine');
  tone(context, f * 2, 0.16, 0.018, 'triangle');
}

const BLOCK_MUTE_KEY = 'puzzlthink_blockstack_mute';
export function blockSoundOn() { try { return localStorage.getItem(BLOCK_MUTE_KEY) !== '1'; } catch { return true; } }
export function setBlockSound(on: boolean) { try { localStorage.setItem(BLOCK_MUTE_KEY, on ? '0' : '1'); } catch { /* Optional. */ } }

/** 블록쌓기: a soft wooden "tok" when a cube lands, one step higher per floor; a lower one when a cube comes off. */
export function playBlockTok(floor: number, off = false) {
  if (!blockSoundOn()) return;
  const context = getContext();
  if (!context) return;
  const steps = [0, 3, 5, 7, 10, 12];
  const f = (off ? 262 : 330) * 2 ** (steps[Math.max(0, Math.min(steps.length - 1, floor))] / 12);
  tone(context, f, 0.09, 0.08, 'triangle');
  tone(context, f * 2.01, 0.05, 0.02, 'sine');
}

/** 블록쌓기: a little rising chime when a board is done (cheer) or a view matches (ding). */
export function playBlockChime(kind: 'ding' | 'cheer') {
  if (!blockSoundOn()) return;
  const context = getContext();
  if (!context) return;
  const notes = kind === 'ding' ? [659, 880] : [523, 659, 784, 1047];
  notes.forEach((f, i) => tone(context, f, 0.22, 0.05, 'sine', i * 0.09));
}

// 누리카베 · 히토리 · 켄켄: the same soft "tok" and chimes as 블록쌓기, with their own mute switch (one for these puzzles).
const LOGIC_MUTE_KEY = 'puzzlthink_logic_mute';
/** A screen that embeds these boards and plays its own sound (퍼즐 크라임's plates) takes them over while it is open,
 *  so one switch rules there instead of two. It is set by that screen and cleared when it closes. */
let logicHandedOver = false;
export function setLogicSoundHost(on: boolean) { logicHandedOver = on; }
export function logicSoundOn() {
  if (logicHandedOver) return false;
  try { return localStorage.getItem(LOGIC_MUTE_KEY) !== '1'; } catch { return true; }
}
export function setLogicSound(on: boolean) { try { localStorage.setItem(LOGIC_MUTE_KEY, on ? '0' : '1'); } catch { /* Optional. */ } }
/** A stone or mark lands (`step` raises the pitch a little; `off`: taken away, lower). */
export function playLogicTok(step: number, off = false) {
  if (!logicSoundOn()) return;
  const context = getContext();
  if (!context) return;
  const steps = [0, 3, 5, 7, 10, 12];
  const f = (off ? 262 : 330) * 2 ** (steps[Math.max(0, Math.min(steps.length - 1, step))] / 12);
  tone(context, f, 0.09, 0.08, 'triangle');
  tone(context, f * 2.01, 0.05, 0.02, 'sine');
}
/** A part done (ding) or the whole board solved (cheer). */
export function playLogicChime(kind: 'ding' | 'cheer') {
  if (!logicSoundOn()) return;
  const context = getContext();
  if (!context) return;
  const notes = kind === 'ding' ? [659, 880] : [523, 659, 784, 1047];
  notes.forEach((f, i) => tone(context, f, 0.22, 0.05, 'sine', i * 0.09));
}
