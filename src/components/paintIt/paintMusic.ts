"use client";

// Paint it background music: "The Velvet Palette" (AI-made with Google Gemini, picked by the owner), looped by the shared player
// (loopMusic.ts): nothing is fetched before the first tap, and it is silent in a hidden tab. It shares the switch and the one
// decoded track of the other games with music (gameMusic.tsx), apart from Paint it's own sound effects.
//  - A board's clock has just started (`playing`): a track that is not in yet waits SETTLE, so that the first pushes never
//    share the phone with a 2 MB decode.
//  - The moment a picture is finished (`finale`): it steps back, so that the rising chime is heard.
import { useEffect, useState } from 'react';
import { GROUP, KEY } from '@/components/gameMusic';
import { makeLoopMusic } from '@/components/loopMusic';

const LOBBY = 0.34, PLAY = 0.24, FINALE = 0.08; // the file is at -16 LUFS
const SETTLE = 10_000; // ms into a run
const useTrack = makeLoopMusic('/audio/paint-it/the-velvet-palette.m4a', KEY, GROUP);

export function usePaintMusic(playing: boolean, finale: boolean) {
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const id = window.setTimeout(() => setSettled(true), SETTLE);
    return () => { window.clearTimeout(id); setSettled(false); };
  }, [playing]);
  return useTrack(finale ? FINALE : playing ? PLAY : LOBBY, playing && !settled);
}
