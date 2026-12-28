"use client";

// EP.3's sound: one room track at a time, and the recorded effects. Three rules it keeps, and they are the point of
// this file rather than loopMusic's:
//   - nothing is fetched or heard before the player has touched the page (browsers block it, and a page should not
//     spend 1 MB on sound somebody did not ask for);
//   - ONE switch covers music and effects — the game's existing mute key (sfx.ts), so the button already on screen
//     turns all of it off, and nothing is fetched while it is off;
//   - a player on a metered or saved-data connection gets no files at all (navigator.connection.saveData and
//     prefers-reduced-data). The synthesised effects in sfx.ts still play: they download nothing.
// The tracks are built as one loop period plus a 2.5 s tail, so a copy is started 2.5 s before the end and crossfaded
// (the same shape as components/loopMusic.ts). Silent while the tab is hidden.
import { useEffect, useState } from 'react';
import { isMuted, setMuted, type Sfx, setSfxOverride } from '@/lib/missingStudy/sfx';

const DIR = '/audio/crime-ep3';
const FADE = 2.5;      // seconds of crossfade at the loop point
const FADE_IN = 1.8;
const FADE_OUT = 1.0;
const MUSIC_VOL = 0.24; // the level the tracks were mastered for (audio manifest)
const SFX_VOL = 0.8;

export type MusicId = 'night-before' | 'still-room' | 'brass-and-oak' | 'after-the-toast' | 'last-order'
  | 'white-cupboard' | 'loose-threads' | 'turning-point' | 'cold-light' | 'morning-line' | 'empty-corridor';

/** Tracks that are one shot, not a loop (the audio manifest says which). */
const ONE_SHOT = new Set<MusicId>(['turning-point']);

// ── what the player allows ───────────────────────────────────────────────────────────────────────────────────────

type Conn = { saveData?: boolean };
/** True when the player has asked for less data: no sound file is fetched at all. */
export function reducedData(): boolean {
  if (typeof navigator === 'undefined') return false;
  const c = (navigator as Navigator & { connection?: Conn }).connection;
  if (c?.saveData) return true;
  try { return window.matchMedia('(prefers-reduced-data: reduce)').matches; } catch { return false; }
}

let armed = false;
/** What was asked for before the first gesture, to be started once there is one (the module loads after the click
 *  that opened the game, so without this the room's track would be refused and never retried). */
let windWanted: number | null = null;
export function armContestAudio() {
  const first = !armed;
  armed = true;
  void ctx?.resume();
  if (!first) return;
  if (wanted) setContestMusic(wanted);
  if (windWanted !== null) setContestWind(true, windWanted);
}
if (typeof window !== 'undefined') {
  // not `once`: a later gesture also wakes a context the browser suspended
  window.addEventListener('pointerdown', armContestAudio, { passive: true });
  window.addEventListener('keydown', armContestAudio);
}
/** Nothing may be fetched or heard yet. */
const quiet = () => !armed || isMuted() || reducedData();

// ── one audio context for the episode ────────────────────────────────────────────────────────────────────────────

let ctx: AudioContext | null = null;
let musicBus: GainNode | null = null;
function ac(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!C) return null;
  if (!ctx) {
    ctx = new C();
    musicBus = ctx.createGain();
    musicBus.gain.value = MUSIC_VOL;
    musicBus.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

const buffers = new Map<string, AudioBuffer | null>();   // null: asked for and not there (a file not made yet)
const pending = new Map<string, Promise<AudioBuffer | null>>();

/** Fetch and decode a file once. A missing file is remembered as missing and never asked for again, so a gap in the
 *  sound set costs one 404 and nothing else. */
function load(url: string): Promise<AudioBuffer | null> {
  const had = buffers.get(url);
  if (had !== undefined) return Promise.resolve(had);
  const already = pending.get(url);
  if (already) return already;
  const c = ac();
  if (!c) return Promise.resolve(null);
  const p = fetch(url)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((b) => c.decodeAudioData(b))
    .then((buf) => { buffers.set(url, buf); return buf as AudioBuffer | null; })
    .catch(() => { buffers.set(url, null); return null; })
    .finally(() => { pending.delete(url); });
  pending.set(url, p);
  return p;
}

// ── the room track ───────────────────────────────────────────────────────────────────────────────────────────────

type Playing = { id: MusicId; gain: GainNode; stop: () => void };
let playing: Playing | null = null;
let wanted: MusicId | null = null;

function startTrack(id: MusicId, buf: AudioBuffer) {
  const c = ac();
  if (!c || !musicBus) return;
  const gain = c.createGain();
  gain.connect(musicBus);
  gain.gain.setValueAtTime(0.0001, c.currentTime);
  gain.gain.linearRampToValueAtTime(1, c.currentTime + FADE_IN);
  let timer = 0;
  const sources: AudioBufferSourceNode[] = [];
  const schedule = (at: number) => {
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();
    src.connect(g).connect(gain);
    const end = at + buf.duration;
    if (ONE_SHOT.has(id)) {
      g.gain.setValueAtTime(1, at);
      src.start(at); src.stop(end + 0.05);
      sources.push(src);
      return;
    }
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(1, at + FADE);
    g.gain.setValueAtTime(1, end - FADE);
    g.gain.linearRampToValueAtTime(0, end);
    src.start(at); src.stop(end + 0.05);
    sources.push(src);
    const next = end - FADE;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => schedule(next), Math.max(0, (next - c.currentTime - 4) * 1000));
  };
  schedule(c.currentTime + 0.05);
  playing = {
    id,
    gain,
    stop: () => {
      window.clearTimeout(timer);
      const t = c.currentTime;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), t);
      gain.gain.linearRampToValueAtTime(0.0001, t + FADE_OUT);
      window.setTimeout(() => { for (const s of sources) { try { s.stop(); } catch { /* already done */ } } gain.disconnect(); }, (FADE_OUT + 0.2) * 1000);
    },
  };
}

/** Put a track on (or take the music off with null). Nothing happens while the player has not touched the page, has
 *  muted, or has asked for less data — the wish is kept, and honoured the moment that changes. */
export function setContestMusic(id: MusicId | null) {
  wanted = id;
  if (quiet()) { if (playing) { playing.stop(); playing = null; } return; }
  if (playing?.id === id) return;
  if (playing) { playing.stop(); playing = null; }
  if (!id) return;
  const url = `${DIR}/${id}.m4a`;
  void load(url).then((buf) => {
    // the room may have changed, or the player may have muted, while it was fetched
    if (!buf || wanted !== id || quiet() || playing?.id === id) return;
    startTrack(id, buf);
  });
}

// ── the recorded effects ─────────────────────────────────────────────────────────────────────────────────────────

export type SfxId = 'ui-tap' | 'tap-wood' | 'zoom-in' | 'paper-turn' | 'pen-write' | 'glass-down' | 'card-get'
  | 'card-key' | 'combine-ok' | 'combine-no' | 'cell-o' | 'cell-x' | 'board-done' | 'board-clear' | 'dial-click'
  | 'stage-clear' | 'wrong-lock' | 'lock-toll' | 'find-tap' | 'counter-tick' | 'card-beep' | 'tablet-tap' | 'screen-on'
  | 'phone-ring' | 'wind-gust' | 'cable-wind' | 'act-card' | 'hint-open' | 'reveal' | 'warrant-stamp'
  | 'ending-true' | 'ending-wrong';

/** One effect. A file that is not there yet simply makes no sound: the game is playable without any of them. */
export function playContestSfx(id: SfxId, vol = SFX_VOL) {
  if (quiet()) return;
  const c = ac();
  if (!c) return;
  const url = `${DIR}/sfx/${id}.m4a`;
  const had = buffers.get(url);
  const fire = (buf: AudioBuffer | null) => {
    if (!buf || quiet()) return;
    const src = c.createBufferSource(); const g = c.createGain();
    src.buffer = buf; g.gain.value = vol;
    src.connect(g).connect(c.destination);
    src.start();
  };
  if (had !== undefined) { fire(had); return; }
  void load(url).then(fire);
}

let windy: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
/** The one looped effect (wind on the cable-car glass). Off takes it away at once. */
export function setContestWind(on: boolean, vol = 0.35) {
  windWanted = on ? vol : null;
  if (!on || quiet()) {
    if (windy) { try { windy.src.stop(); } catch { /* already done */ } windy.gain.disconnect(); windy = null; }
    return;
  }
  if (windy) return;
  const c = ac();
  if (!c) return;
  void load(`${DIR}/sfx/cable-wind.m4a`).then((buf) => {
    if (!buf || windy || quiet()) return;
    const src = c.createBufferSource(); const gain = c.createGain();
    src.buffer = buf; src.loop = true; gain.gain.value = vol;
    src.connect(gain).connect(c.destination);
    src.start();
    windy = { src, gain };
  });
}

// ── standing in for the synthesised effects ──────────────────────────────────────────────────────────────────────

/** The engine's own effects → the recorded ones. An effect with no file here keeps the synthesised sound.
 *  `lock-toll` is a low piano-and-drum hit cut from a generated track (2026-12-26), replacing the synthesised
 *  `lock-open`, which ended in a hinge creak that sounded like an animal. `find-tap` (2026-12-28) is two short taps,
 *  0.77 s: the owner picked it over the longer toll a find used to make, which ran on past the card appearing. */
const FOR_SFX: Partial<Record<Sfx, SfxId>> = {
  tap: 'ui-tap', open: 'paper-turn', flip: 'paper-turn', clue: 'find-tap', unlock: 'lock-toll', wrong: 'wrong-lock',
  token: 'reveal', stamp: 'warrant-stamp', whoosh: 'act-card', notify: 'phone-ring',
};

let warmed = false;
/** Asked by sfx.play before it synthesises. A recorded effect only takes over once its file is in hand: the first
 *  time one is asked for it is fetched and the synthesised sound plays, so nothing is ever silent while waiting. */
function recorded(kind: Sfx): boolean {
  const id = FOR_SFX[kind];
  if (!id || quiet()) return false;
  // the two sounds a find is made of are fetched with the first tap (32 KB), so the first find already has them
  if (!warmed) { warmed = true; for (const w of ['find-tap', 'lock-toll'] as SfxId[]) void load(`${DIR}/sfx/${w}.m4a`); }
  const url = `${DIR}/sfx/${id}.m4a`;
  const had = buffers.get(url);
  if (had === undefined) { void load(url); return false; }   // not fetched yet: let the synth play this once
  if (had === null) return false;                            // no such file: the synth is all there is
  const c = ac();
  if (!c) return false;
  const src = c.createBufferSource(); const g = c.createGain();
  src.buffer = had; g.gain.value = SFX_VOL;
  src.connect(g).connect(c.destination);
  src.start();
  return true;
}

/** Let the recorded effects stand in while the episode is on screen. */
export function useContestSfx() {
  useEffect(() => { setSfxOverride(recorded); return () => setSfxOverride(null); }, []);
}

// ── the hook the game uses ───────────────────────────────────────────────────────────────────────────────────────

/** Puts `id` on while this is mounted, and hands back the one switch the whole episode's sound runs off. Silent while
 *  the tab is hidden, and silent for good while the player has asked for less data. */
export function useContestMusic(id: MusicId | null): { on: boolean; toggle: () => void; dataOff: boolean } {
  // read once, on the client: this screen is only ever mounted in the browser
  const [on, setOn] = useState(() => !isMuted());
  const [dataOff] = useState(() => reducedData());
  // the click that opened the game is the gesture: this is only ever mounted after it
  useEffect(() => { armContestAudio(); }, []);
  useEffect(() => {
    if (!on) return;
    setContestMusic(id);
    return () => { setContestMusic(null); };
  }, [id, on]);
  // a tab put aside should not go on playing; the context alone is enough to silence everything
  useEffect(() => {
    const vis = () => { const c = ctx; if (!c) return; if (document.hidden) void c.suspend(); else if (!isMuted()) void c.resume(); };
    document.addEventListener('visibilitychange', vis);
    return () => document.removeEventListener('visibilitychange', vis);
  }, []);
  const toggle = () => {
    const next = !on;
    setOn(next); setMuted(!next);
    if (!next) { setContestMusic(null); setContestWind(false); void ctx?.suspend(); } else { void ctx?.resume(); setContestMusic(id); }
  };
  return { on, toggle, dataOff };
}
