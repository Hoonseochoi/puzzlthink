"use client";

// 퍼즐하프 background music (AI-made with Google Gemini), looped by the shared player (loopMusic.ts): nothing is fetched
// before the first tap, silent in a hidden tab. Its switch is the one the other games' music has (gameMusic.tsx), apart from the cutting sounds.
import { makeLoopMusic } from '@/components/loopMusic';
import { GROUP, KEY } from '@/components/gameMusic';

export const TRACK = { src: '/audio/puzzle-half/the-even-cut.m4a', name: 'The Even Cut' };
const LOBBY = 0.32, PLAY = 0.22;
const useTrack = makeLoopMusic(TRACK.src, KEY, GROUP);
export const useHalfMusic = (playing: boolean) => useTrack(playing ? PLAY : LOBBY);
