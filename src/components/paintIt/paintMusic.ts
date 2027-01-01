"use client";

// Paint it background music: "The Velvet Palette" (AI-made with Google Gemini, picked by the owner), looped by the shared player
// (loopMusic.ts): nothing is fetched before the first tap, it is silent in a hidden tab, and its switch is apart from the
// sound effects. Softer while a board is open, so that the slides and bumps stay on top.
import { makeLoopMusic } from '@/components/loopMusic';

const LOBBY = 0.3, PLAY = 0.2;
const useTrack = makeLoopMusic('/audio/paint-it/the-velvet-palette.m4a', 'puzzlthink_paint_music');
export const usePaintMusic = (playing: boolean) => useTrack(playing ? PLAY : LOBBY);
