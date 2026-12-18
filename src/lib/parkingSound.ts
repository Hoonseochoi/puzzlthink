// 오늘의 주차장: small sounds, made on the spot with Web Audio (no files), and a buzz on phones that have one.
// Off when the player switches them off (kept in this browser). The audio starts on the first touch of the page.

const KEY = 'puzzlthink_parking_sound';
let ctx: AudioContext | null = null;
let on: boolean | null = null;

export function soundOn(): boolean {
  if (on === null) { try { on = localStorage.getItem(KEY) !== 'off'; } catch { on = true; } }
  return on;
}
export function setSoundOn(v: boolean) {
  on = v;
  try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch { /* optional */ }
}

function audio(): AudioContext | null {
  if (!soundOn() || typeof window === 'undefined') return null;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx ??= new AC();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch { return null; }
}

type Tone = { f: number; to?: number; t?: number; d: number; type?: OscillatorType; g?: number };
function play(tones: Tone[]) {
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + 0.005;
  for (const s of tones) {
    const o = a.createOscillator(), g = a.createGain();
    o.type = s.type ?? 'sine';
    const at = t0 + (s.t ?? 0);
    o.frequency.setValueAtTime(s.f, at);
    if (s.to) o.frequency.exponentialRampToValueAtTime(s.to, at + s.d);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(s.g ?? 0.08, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + s.d);
    o.connect(g).connect(a.destination);
    o.start(at);
    o.stop(at + s.d + 0.02);
  }
}

function buzz(p: number | number[]) { try { navigator.vibrate?.(p); } catch { /* optional */ } }

export type Sfx = 'grab' | 'drop' | 'bump' | 'undo' | 'exit' | 'claim' | 'steal' | 'lock' | 'hell' | 'lost' | 'badge' | 'tick' | 'expire';

/** One moment's sound and buzz. */
export function sfx(kind: Sfx) {
  switch (kind) {
    case 'grab': play([{ f: 880, to: 1320, d: 0.05, type: 'triangle', g: 0.035 }]); buzz(4); break;
    case 'drop': play([{ f: 300, to: 180, d: 0.08, type: 'triangle', g: 0.07 }, { f: 1600, d: 0.03, t: 0.01, g: 0.015 }]); buzz(6); break;
    case 'bump': play([{ f: 140, to: 90, d: 0.09, type: 'square', g: 0.03 }]); buzz(10); break;
    case 'undo': play([{ f: 700, to: 460, d: 0.07, type: 'triangle', g: 0.04 }]); break;
    case 'exit':                           // an electric engine spinning up
      play([{ f: 120, to: 900, d: 0.8, type: 'sawtooth', g: 0.025 }, { f: 240, to: 1800, d: 0.8, type: 'sine', g: 0.03 }, { f: 2400, to: 4200, d: 0.35, t: 0.45, g: 0.012 }]);
      buzz([10, 40, 18]); break;
    case 'claim': play([523, 659, 784].map((f, i) => ({ f, d: 0.22, t: i * 0.09, type: 'triangle' as const, g: 0.06 }))); buzz([14, 40, 24]); break;
    case 'steal': play([392, 523, 659, 1047].map((f, i) => ({ f, d: 0.26, t: i * 0.08, type: 'square' as const, g: 0.035 }))); buzz([20, 50, 20, 50, 40]); break;
    case 'lock': play([{ f: 196, d: 0.9, type: 'sine', g: 0.09 }, { f: 392, d: 0.9, t: 0.02, g: 0.05 }, { f: 1175, d: 0.6, t: 0.12, g: 0.025 }]); buzz([40, 60, 80]); break;
    case 'hell':                           // the hidden stage switching on: a siren sweep over a low drone, then a hit
      play([{ f: 55, to: 82, d: 1.4, type: 'sawtooth', g: 0.05 }, { f: 110, d: 1.4, type: 'sine', g: 0.05 },
            { f: 440, to: 880, d: 0.45, t: 0.05, type: 'square', g: 0.022 }, { f: 880, to: 440, d: 0.45, t: 0.5, type: 'square', g: 0.022 },
            { f: 196, to: 98, d: 0.6, t: 1.0, type: 'square', g: 0.04 }, { f: 1568, d: 0.4, t: 1.02, type: 'triangle', g: 0.02 }]);
      buzz([60, 40, 60, 40, 140]); break;
    case 'badge': play([{ f: 1047, d: 0.25, g: 0.05 }, { f: 1319, d: 0.35, t: 0.1, g: 0.05 }, { f: 1568, d: 0.5, t: 0.2, g: 0.05 }]); buzz([16, 40, 30]); break;
    case 'lost': play([{ f: 440, to: 330, d: 0.25, type: 'triangle', g: 0.05 }, { f: 330, to: 220, d: 0.35, t: 0.18, type: 'triangle', g: 0.05 }]); buzz([30, 40, 30]); break;
    case 'tick': play([{ f: 1400, d: 0.03, g: 0.02 }]); break;
    case 'expire': play([{ f: 300, to: 150, d: 0.5, type: 'sawtooth', g: 0.03 }]); buzz([60, 40, 60]); break;
  }
}
