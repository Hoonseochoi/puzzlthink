"use client";

// 산타의 빙판 배달 background music, two AI-made tracks (Google Gemini) looped by the shared player (loopMusic.ts):
// the snowy village theme and its night version under 우주산타. Only the track of the look on screen plays; the other is
// held at 0 and not even fetched until it is wanted. One switch for both, apart from the sound effects.
import { useMemo } from 'react';
import { Music, Music2 } from 'lucide-react';
import { makeLoopMusic } from '@/components/loopMusic';
import { THEME, type Look } from './theme';

const KEY = 'puzzlthink_ice_music';
const LOBBY = 0.32, PLAY = 0.24;
const useSnow = makeLoopMusic(THEME.music.snow, KEY);
const useSpace = makeLoopMusic(THEME.music.space, KEY);

export type IceMusic = { on: boolean; toggle: () => void };

export function useIceMusic(look: Look, playing: boolean): IceMusic {
  const v = playing ? PLAY : LOBBY;
  const snow = useSnow(look === 'snow' ? v : 0);
  const space = useSpace(look === 'space' ? v : 0);
  const { on } = snow;
  const a = snow.toggle, b = space.toggle;
  return useMemo(() => ({ on, toggle: () => { a(); b(); } }), [on, a, b]);
}

export function IceMusicToggle({ music, labels }: { music: IceMusic; labels: { on: string; off: string } }) {
  return (
    <button type="button" onClick={music.toggle} aria-pressed={music.on} aria-label={music.on ? labels.off : labels.on} title={music.on ? labels.off : labels.on}
      className={`relative flex h-8 w-8 items-center justify-center rounded-lg border border-white/12 bg-white/[0.06] ${music.on ? 'text-[#ffd6d6]' : 'text-white/35'}`}>
      {music.on ? <Music2 size={15} /> : <Music size={15} />}
      {!music.on && <span aria-hidden className="absolute h-[1.5px] w-5 rotate-45 rounded bg-white/45" />}
    </button>
  );
}
