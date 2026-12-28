import type { Song } from '@/lib/stage/songs';
export const nameOf = (s: Song, ko: boolean) => (ko ? s.ko.title : s.en.title);
