import type { CSSProperties } from 'react';
import type { Song } from '@/lib/stage/songs';

/** 밝은 화면의 색은 음반에서 와요. */
export const paintOf = (song: Song) => Object.fromEntries(Object.entries(song.art).map(([k, v]) => [`--${k}`, v])) as CSSProperties;
