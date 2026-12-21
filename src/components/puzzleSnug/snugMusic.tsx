"use client";

// 퍼즐 스너그 background music: "Glass Horizon" (AI-made with Google Gemini), looped with a 2.5 s crossfade.
// Nothing is fetched until the player's first tap or key (browsers block sound before that, and the page should not
// wait on a 2 MB file). Low by default, softer still during a 대결, silent while the tab is hidden. On/off is kept in
// localStorage, apart from the sound effects toggle.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Music, Music2 } from 'lucide-react';

const SRC = '/audio/puzzle-snug/glass-horizon.m4a';
const KEY = 'puzzlthink_snug_music';
const VOLUME = 0.34;
const BATTLE_VOLUME = 0.2;
const FADE = 2.5; // seconds of crossfade at the loop point
const FADE_IN = 1.8;

const readOn = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };
const writeOn = (on: boolean) => { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* optional */ } };

type Engine = { ctx: AudioContext; master: GainNode; buffer: AudioBuffer | null; timer: number; next: number };
let engine: Engine | null = null;
let loading: Promise<void> | null = null;

/** Plays the buffer from `at`, fading in and, FADE before its end, out while the next copy fades in. */
function schedule(e: Engine, at: number) {
  const b = e.buffer;
  if (!b) return;
  const src = e.ctx.createBufferSource();
  src.buffer = b;
  const g = e.ctx.createGain();
  src.connect(g).connect(e.master);
  const end = at + b.duration;
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(1, at + FADE);
  g.gain.setValueAtTime(1, end - FADE);
  g.gain.linearRampToValueAtTime(0, end);
  src.start(at);
  src.stop(end + 0.05);
  e.next = end - FADE;
  // queue the next copy a little before it is due (timers sleep in hidden tabs; the context is suspended there anyway)
  window.clearTimeout(e.timer);
  e.timer = window.setTimeout(() => { if (engine === e) schedule(e, e.next); }, Math.max(0, (e.next - e.ctx.currentTime - 4) * 1000));
}

async function boot(): Promise<void> {
  if (engine) return;
  if (loading) return loading;
  loading = (async () => {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    const e: Engine = { ctx, master, buffer: null, timer: 0, next: 0 };
    engine = e;
    try {
      const res = await fetch(SRC);
      e.buffer = await ctx.decodeAudioData(await res.arrayBuffer());
      schedule(e, ctx.currentTime + 0.05);
    } catch { /* no music then */ }
  })();
  return loading;
}

function setLevel(target: number, secs: number) {
  const e = engine;
  if (!e) return;
  const now = e.ctx.currentTime;
  e.master.gain.cancelScheduledValues(now);
  e.master.gain.setValueAtTime(e.master.gain.value, now);
  e.master.gain.linearRampToValueAtTime(target, now + secs);
}

export type SnugMusic = { on: boolean; toggle: () => void; setIntense: (v: boolean) => void };

/** The music for one 퍼즐 스너그 screen: 'calm' (lobby, solo play) or 'battle' (quieter under a race). */
export function useSnugMusic(mode: 'calm' | 'battle' = 'calm'): SnugMusic {
  const [on, setOn] = useState(true);
  const [intense, setIntense] = useState(false);
  const onRef = useRef(true);
  const level = mode === 'battle' || intense ? BATTLE_VOLUME : VOLUME;
  const levelRef = useRef(level);

  useEffect(() => { const v = readOn(); onRef.current = v; setOn(v); }, []); // eslint-disable-line react-hooks/set-state-in-effect
  useEffect(() => { levelRef.current = level; if (onRef.current && engine) setLevel(level, 1.2); }, [level]);

  // start on the first tap or key, if music is on
  useEffect(() => {
    const first = () => {
      if (!onRef.current) return;
      void boot().then(() => { if (engine && onRef.current && document.visibilityState === 'visible') { void engine.ctx.resume(); setLevel(levelRef.current, FADE_IN); } });
    };
    window.addEventListener('pointerdown', first, { once: true });
    window.addEventListener('keydown', first, { once: true });
    return () => { window.removeEventListener('pointerdown', first); window.removeEventListener('keydown', first); };
  }, []);

  // hidden tab: stop; back: fade in again
  useEffect(() => {
    const vis = () => {
      if (!engine) return;
      if (document.visibilityState === 'hidden') { void engine.ctx.suspend(); return; }
      if (!onRef.current) return;
      engine.master.gain.setValueAtTime(0, engine.ctx.currentTime);
      void engine.ctx.resume().then(() => setLevel(levelRef.current, 1));
    };
    document.addEventListener('visibilitychange', vis);
    return () => document.removeEventListener('visibilitychange', vis);
  }, []);

  // leaving the game: fade out and sleep
  useEffect(() => () => {
    const e = engine;
    if (!e) return;
    setLevel(0, 0.4);
    window.setTimeout(() => { if (e.master.gain.value < 0.01) void e.ctx.suspend(); }, 500);
  }, []);

  return useMemo(() => ({
    on,
    setIntense,
    toggle: () => {
      const v = !onRef.current;
      onRef.current = v;
      setOn(v);
      writeOn(v);
      if (v) void boot().then(() => { if (engine) { void engine.ctx.resume(); setLevel(levelRef.current, FADE_IN); } });
      else if (engine) { const e = engine; setLevel(0, 0.5); window.setTimeout(() => { if (!onRef.current) void e.ctx.suspend(); }, 600); }
    },
  }), [on]);
}

/** The header's music button, next to the sound effects one. */
export function SnugMusicToggle({ music, labels }: { music: SnugMusic; labels: { on: string; off: string } }) {
  return (
    <button type="button" onClick={music.toggle} aria-pressed={music.on} aria-label={music.on ? labels.off : labels.on} title={music.on ? labels.off : labels.on} data-snug-music
      className={`relative flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.05] ${music.on ? 'text-[#cfc4ff]' : 'text-white/35'}`}>
      {music.on ? <Music2 size={15} /> : <Music size={15} />}
      {!music.on && <span aria-hidden className="absolute h-[1.5px] w-5 rotate-45 rounded bg-white/45" />}
    </button>
  );
}
