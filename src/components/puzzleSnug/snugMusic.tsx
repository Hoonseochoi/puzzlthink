"use client";

// 퍼즐 스너그 background music: "Glass Horizon" (AI-made with Google Gemini), looped by the shared player (loopMusic.ts).
// Low by default, softer still during a 대결.
import { useMemo, useState } from 'react';
import { Music, Music2 } from 'lucide-react';
import { makeLoopMusic } from '@/components/loopMusic';

const VOLUME = 0.34;
const BATTLE_VOLUME = 0.2;
const useTrack = makeLoopMusic('/audio/puzzle-snug/glass-horizon.m4a', 'puzzlthink_snug_music');

export type SnugMusic = { on: boolean; toggle: () => void; setIntense: (v: boolean) => void };

/** The music for one 퍼즐 스너그 screen: 'calm' (lobby, solo play) or 'battle' (quieter under a race). */
export function useSnugMusic(mode: 'calm' | 'battle' = 'calm'): SnugMusic {
  const [intense, setIntense] = useState(false);
  const { on, toggle } = useTrack(mode === 'battle' || intense ? BATTLE_VOLUME : VOLUME);
  return useMemo(() => ({ on, toggle, setIntense }), [on, toggle]);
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
