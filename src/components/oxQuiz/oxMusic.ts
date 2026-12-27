"use client";

// OX:실력과운 background music (AI-made with Google Gemini). Two parts:
//  - the bed: a quiet loop for the lobby and the cards between questions, by the shared player (loopMusic.ts)
//  - the ten seconds (cue): a piece that climbs to its end exactly when the clock does. It starts with a question at the place
//    that fits the time left, so a reload lands in the middle of it, and stops with the lock.
// One switch with the other games' music (gameMusic.tsx), apart from the sound effects. Nothing is fetched before a tap.
import { makeLoopMusic, type LoopMusic } from '@/components/loopMusic';
import { GROUP, KEY } from '@/components/gameMusic';
import { ANSWER_MS } from '@/lib/ox/rules';

/** false takes the music out: no button, no credit, nothing fetched. The sound effects do not depend on it. */
export const MUSIC_READY: boolean = true;
export const TRACK = { bed: '/audio/ox-quiz/bed.m4a', ten: '/audio/ox-quiz/ten.m4a', name: 'Briefcase Puzzles', tenName: 'Seconds Before the Buzzer' };
/** The piece stops on its last beat this long after it starts: 0.6 s for the question to fly in, then a beat on every second. */
const ZERO_AT = 0.6 + ANSWER_MS / 1000, LEVEL = 0.5;
export type OxMusic = LoopMusic;
const SILENT: LoopMusic = { on: false, toggle: () => {} };
const useTrack: (level: number) => LoopMusic = MUSIC_READY ? makeLoopMusic(TRACK.bed, KEY, GROUP) : () => SILENT;
/** live: a question is running, the ten seconds play instead of the bed. */
export const useOxMusic = (where: 'lobby' | 'between' | 'live') => useTrack(where === 'lobby' ? 0.3 : where === 'between' ? 0.24 : 0.0001);

let ctx: AudioContext | null = null, buf: AudioBuffer | null = null, asked = false, now: { src: AudioBufferSourceNode; g: GainNode } | null = null;
const wanted = () => { if (!MUSIC_READY) return false; try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };
/** Call on a tap (browsers let sound start only then): fetches the ten seconds once, if music is on. */
export function wakeCue() {
  if (typeof window === 'undefined' || !wanted()) return;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    if (ctx.state !== 'running') void ctx.resume();
    if (asked) return;
    asked = true;
    const c = ctx;
    void fetch(TRACK.ten).then((r) => r.arrayBuffer()).then((d) => c.decodeAudioData(d)).then((b) => { buf = b; }).catch(() => { asked = false; });
  } catch { /* no music then */ }
}
/** Plays the ten seconds from the place where `left` ms remain to the deadline, so that they end with it; null stops them. */
export function cue(left: number | null) {
  if (now && ctx) { const { src, g } = now; now = null; try { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); src.stop(ctx.currentTime + 0.4); } catch { /* it had ended */ } }
  if (left === null || !ctx || !buf || !wanted() || ctx.state !== 'running') return;
  const src = ctx.createBufferSource(), g = ctx.createGain(), into = Math.max(0, ZERO_AT - left / 1000);
  src.buffer = buf; src.connect(g).connect(ctx.destination);
  g.gain.setValueAtTime(0, ctx.currentTime); g.gain.linearRampToValueAtTime(LEVEL, ctx.currentTime + (into > 1 ? 0.25 : 0.03));
  src.start(0, into); now = { src, g };
}
/** The music switch turned off in the middle of a question. */
export const hushCue = () => cue(null);
