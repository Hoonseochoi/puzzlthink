"use client";

// Background music for a game: one AI-made track, looped with a crossfade, or a few that take turns the same way
// (슬리더링크: the next one is fetched only as the one playing nears its end, and the next visit starts with the one after). Nothing is fetched until the player's first tap
// or key (browsers block sound before that, and the page should not wait on a 2 MB file); silent while the tab is hidden;
// on/off is kept in localStorage under the game's own key, apart from its sound effects toggle.
// Used by 퍼즐 스너그 (puzzleSnug/snugMusic.tsx), 퍼즐띵크 큐브 (puzzleCube/cubeMusic.tsx), 산타의 빙판 배달
// (iceDelivery/iceMusic.tsx) and, as one group with a shared switch, the most-played games (gameMusic.tsx).
import { useEffect, useMemo, useRef, useState } from 'react';

const FADE = 2.5; // seconds of crossfade at the loop point
const FADE_IN = 1.8;
const TAP_WAIT = 1200; // ms from a tap to the fetch in a grouped game: that tap may be the one that starts a timed run (hold)
const FREE_AFTER = 20_000; // ms after leaving a grouped game before its decoded track (~60 MB) is dropped

const AHEAD = 20; // seconds before the crossfade at which the next of several tracks is fetched

type Engine = { ctx: AudioContext; master: GainNode; buffer: AudioBuffer | null; /** which of the tracks `buffer` is */ turn: number; timer: number; next: number };
export type LoopMusic = { on: boolean; toggle: () => void };
/** Tracks of which only one is kept at a time: opening one closes the one before it (decoded audio is big). */
export type LoopGroup = { free: (() => void) | null };

/** One track's (or a short playlist's) player and the hook that runs it. Call at module level: the track goes on across screens of the game. */
export function makeLoopMusic(SRC: string | readonly string[], KEY: string, group?: LoopGroup) {
  const list = typeof SRC === 'string' ? [SRC] : SRC, many = list.length > 1;
  const TURN = `${KEY}_turn:${list[0]}`;
  const readTurn = () => { if (!many) return 0; try { return (Number(localStorage.getItem(TURN)) || 0) % list.length; } catch { return 0; } };
  const writeTurn = (played: number) => { if (many) try { localStorage.setItem(TURN, String((played + 1) % list.length)); } catch { /* optional */ } };
  const readOn = () => { try { return localStorage.getItem(KEY) !== '0'; } catch { return true; } };
  const writeOn = (on: boolean) => { try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* optional */ } };
  let engine: Engine | null = null;
  let loading: Promise<void> | null = null;
  let armed = false; // the player has tapped: a track held at 0 (another one is playing) may now boot when raised
  let users = 0; // mounted hooks: going between two games that share a track, the new one takes over from the old
  let held = false; // a run's clock has just started: do not fetch or decode now
  let release: (() => void) | null = null;
  let freeTimer = 0;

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
    e.timer = window.setTimeout(() => { if (engine !== e) return; if (many) void follow(e); else schedule(e, e.next); }, Math.max(0, (e.next - e.ctx.currentTime - (many ? AHEAD : 4)) * 1000));
  }

  /** Several tracks: brings the next one in and queues it where this one fades out. If it does not come, this one plays again. */
  async function follow(e: Engine) {
    const left = e.next - e.ctx.currentTime - AHEAD;
    // the audio clock stood still meanwhile (hidden tab, music off): nothing to fetch yet
    if (e.ctx.state !== 'running' || left > 1) { e.timer = window.setTimeout(() => { if (engine === e) void follow(e); }, Math.max(3, left) * 1000); return; }
    const turn = (e.turn + 1) % list.length;
    try {
      const data = await (await fetch(list[turn])).arrayBuffer();
      await calm();
      if (engine !== e) return;
      const buffer = await e.ctx.decodeAudioData(data);
      if (engine !== e) return;
      e.buffer = buffer;
      e.turn = turn;
      writeTurn(turn);
    } catch { if (engine !== e) return; }
    schedule(e, Math.max(e.next, e.ctx.currentTime + 0.05));
  }

  /** The audio context alone, nothing fetched. Made inside a tap when it can be: iOS keeps one made elsewhere silent. */
  function open(): Engine | null {
    if (engine) return engine;
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    if (group) { group.free?.(); group.free = close; }
    const ctx = new AC();
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    engine = { ctx, master, buffer: null, turn: readTurn(), timer: 0, next: 0 };
    return engine;
  }

  /** Fades the track out and lets its audio go; the next open() starts over (the file comes from the browser's cache). */
  function close() {
    const e = engine;
    if (group && group.free === close) group.free = null;
    if (!e) return;
    setLevel(0, 0.4);
    engine = null;
    loading = null;
    window.clearTimeout(e.timer);
    window.setTimeout(() => { void e.ctx.close(); }, 500);
  }

  const calm = () => (held ? new Promise<void>((done) => { release = done; }) : Promise.resolve());

  async function boot(): Promise<void> {
    if (loading) return loading;
    const e = open();
    if (!e) return;
    loading = (async () => {
      try {
        const res = await fetch(list[e.turn]);
        const data = await res.arrayBuffer();
        await calm();
        if (engine !== e) return;
        const buffer = await e.ctx.decodeAudioData(data);
        if (engine !== e) return;
        e.buffer = buffer;
        writeTurn(e.turn);
        schedule(e, e.ctx.currentTime + 0.05);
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

  /** The music for one screen of the game, at `level` (0–1). While `hold` is true nothing is fetched or decoded; a track
   *  that is already in goes on playing. */
  return function useLoopMusic(level: number, hold = false): LoopMusic {
    const [on, setOn] = useState(true);
    const onRef = useRef(true);
    const levelRef = useRef(level);
    const mounted = useRef(false);

    /** Brings the track in if it is wanted now: loads it the first time, then fades it up. */
    const start = useRef(() => {
      if (!mounted.current || !armed || !onRef.current || levelRef.current <= 0 || (held && !loading)) return;
      void boot().then(() => {
        if (!engine || !mounted.current || !onRef.current || document.visibilityState !== 'visible') return;
        void engine.ctx.resume();
        setLevel(levelRef.current, FADE_IN);
      });
    });

    useEffect(() => { const v = readOn(); onRef.current = v; setOn(v); }, []);
    useEffect(() => {
      users++;
      mounted.current = true;
      window.clearTimeout(freeTimer);
      // in from another page of the site or the title screen's play button: that tap counts
      if (group && navigator.userActivation?.hasBeenActive) armed = true;
      return () => { users--; mounted.current = false; };
    }, []);
    useEffect(() => {
      held = hold;
      if (!hold) { release?.(); release = null; start.current(); }
      return () => { held = false; release?.(); release = null; };
    }, [hold]);
    useEffect(() => {
      levelRef.current = level;
      if (!onRef.current) return;
      if (engine?.buffer) {
        if (level > 0 && document.visibilityState === 'visible') void engine.ctx.resume();
        setLevel(level, 1.2);
      } else start.current();
    }, [level]);

    // start on the first tap or key, if music is on; later ones only wake a context the browser kept asleep
    useEffect(() => {
      const tap = (ev: Event) => {
        if ((ev.target as Element | null)?.closest?.('[data-music-toggle]')) return; // its own click decides
        armed = true;
        // a track held at 0 is not fetched until it is wanted (산타의 빙판 배달 keeps two, one per look)
        if (!onRef.current || levelRef.current <= 0) return;
        if (engine?.buffer && engine.ctx.state === 'running') return;
        const e = open();
        if (e && e.ctx.state !== 'running' && document.visibilityState === 'visible') void e.ctx.resume();
        if (group) window.setTimeout(() => start.current(), TAP_WAIT); else start.current();
      };
      window.addEventListener('pointerdown', tap);
      window.addEventListener('click', tap); // on touch screens pointerdown alone does not unlock sound
      window.addEventListener('keydown', tap);
      return () => { window.removeEventListener('pointerdown', tap); window.removeEventListener('click', tap); window.removeEventListener('keydown', tap); };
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

    // leaving the game: fade out and sleep, unless the next page plays the same track
    useEffect(() => () => {
      const e = engine;
      if (!e) return;
      setLevel(0, 0.4);
      window.setTimeout(() => { if (users === 0) void e.ctx.suspend().catch(() => { /* closed */ }); }, 500);
      if (group) freeTimer = window.setTimeout(() => { if (users === 0) close(); }, FREE_AFTER);
    }, []);

    return useMemo(() => ({
      on,
      toggle: () => {
        const v = !onRef.current;
        onRef.current = v;
        setOn(v);
        writeOn(v);
        if (v) {
          armed = true;
          if (levelRef.current > 0) { const e = open(); if (e) void e.ctx.resume(); start.current(); }
        } else if (engine) { const e = engine; setLevel(0, 0.5); window.setTimeout(() => { if (!onRef.current) void e.ctx.suspend().catch(() => { /* closed */ }); }, 600); }
      },
    }), [on]);
  };
}
