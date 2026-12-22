"use client";

// 퍼즐띵크 큐브 background music: "The Sorting Room" (AI-made with Google Gemini), looped by the shared player
// (loopMusic.ts): nothing is fetched before the first tap, it is silent in a hidden tab, and its switch is apart from the
// turn sounds.
import { makeLoopMusic } from '@/components/loopMusic';

export const TRACK = { src: '/audio/puzzle-cube/the-sorting-room.m4a', name: 'The Sorting Room' };
/** Under the clicks of a fast solve, so quieter than 퍼즐 스너그's. */
const LOBBY = 0.3, PLAY = 0.22;

const useTrack = makeLoopMusic(TRACK.src, 'puzzlthink_cube_music');
export const useCubeMusic = (playing: boolean) => useTrack(playing ? PLAY : LOBBY);
