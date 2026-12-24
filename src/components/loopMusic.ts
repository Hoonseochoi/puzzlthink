"use client";

// Background music for a game: one AI-made track, looped with a crossfade. Nothing is fetched until the player's first tap
// or key (browsers block sound before that, and the page should not wait on a 2 MB file); silent while the tab is hidden;
// on/off is kept in localStorage under the game's own key, apart from its sound effects toggle.
// Used by 퍼즐 스너그 (puzzleSnug/snugMusic.tsx) and 퍼즐띵크 큐브 (puzzleCube/cubeMusic.tsx).
import { useEffect, useMemo, useRef, useState } from 'react';

const FADE = 2.5; // seconds of crossfade at the loop point
const FADE_IN = 1.8;

type Engine = { ctx: AudioContext; master: GainNode; buffer: AudioBuffer | null; timer: number; next: number };
export type LoopMusic = { on: boolean; toggle: () => void };

/** One track's player and the hook that runs it. Call at module level: the track goes on across screens of the game. */
export function makeLoopMusic(SRC: string, KEY: string) {
  const readOn = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };
  const writeOn = (on: boolean) => { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* optional */ } };
  let engine: Engine | null = null;
  let loading: Promise<void> | null = null;
  let armed = false; // the player has tapped: a track held at 0 (another one is playing) may now boot when raised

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

  /** The music for one screen of the game, at `level` (0–1). */
  return function useLoopMusic(level: number): LoopMusic {
    const [on, setOn] = useState(true);
    const onRef = useRef(true);
    const levelRef = useRef(level);

    useEffect(() => { const v = readOn(); onRef.current = v; setOn(v); }, []);
    useEffect(() => {
      levelRef.current = level;
      if (!onRef.current) return;
      if (engine) setLevel(level, 1.2);
      else if (armed && level > 0) void boot().then(() => { if (engine && onRef.current) { void engine.ctx.resume(); setLevel(levelRef.current, FADE_IN); } });
    }, [level]);

    // start on the first tap or key, if music is on
    useEffect(() => {
      const first = () => {
        armed = true;
        // a track held at 0 is not fetched until it is wanted (산타의 빙판 배달 keeps two, one per look)
        if (!onRef.current || levelRef.current <= 0) return;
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
      toggle: () => {
        const v = !onRef.current;
        onRef.current = v;
        setOn(v);
        writeOn(v);
        if (v && (engine || levelRef.current > 0)) void boot().then(() => { if (engine) { void engine.ctx.resume(); setLevel(levelRef.current, FADE_IN); } });
        else if (engine) { const e = engine; setLevel(0, 0.5); window.setTimeout(() => { if (!onRef.current) void e.ctx.suspend(); }, 600); }
      },
    }), [on]);
  }
}
