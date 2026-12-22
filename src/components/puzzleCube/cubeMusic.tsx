"use client";

// 퍼즐띵크 큐브 background music, looped by the shared player (loopMusic.ts): nothing is fetched before the first tap, it is
// silent in a hidden tab, and its switch is apart from the turn sounds. TRACK null = no track yet: the switch is not drawn.
import { makeLoopMusic, type LoopMusic } from '@/components/loopMusic';

export const TRACK: { src: string; name: string } | null = null;
/** Under the clicks of a fast solve, so quieter than 퍼즐 스너그's. */
const LOBBY = 0.3, PLAY = 0.22;

const none: LoopMusic = { on: false, toggle: () => {} };
const useTrack = TRACK ? makeLoopMusic((TRACK as { src: string }).src, 'puzzlthink_cube_music') : () => none;
export const useCubeMusic = (playing: boolean) => useTrack(playing ? PLAY : LOBBY);
