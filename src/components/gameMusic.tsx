"use client";

// Background music for the most-played games (12/25): nine tracks by mood, AI-made with Google Gemini, looped by the
// shared player (loopMusic.ts). <GameMusic /> is the whole of it: the music and its header button. Put it first among a
// game's header actions, in the solo page and in the friend/open room alike.
//  - 슬리더링크 has a second track of its own (`next`, 2027-01-01): the two take turns.
//  - One switch for all of these games (KEY), apart from each game's sound effects.
//  - Only the game on screen plays, and only one decoded track is kept (GROUP). Two games that share a track hand it over.
//  - A run against the clock (`timed`): the track is fetched and decoded in the lobby; if it is not in when the clock
//    starts, it waits SETTLE before going on, so the first moves of a run never share the phone with a 2 MB decode.
//  - 퍼즐띵크 지역대전 (<RegionWarMusic />) has two tracks of its own: the map's, and a calmer one for a cell's board, whichever
//    game the cell is. The map's goes on, quieter, for the first SETTLE of a run and then hands over.
//  - Not in 퍼즐의 탑: the floor's clock takes the header there (TowerActions), and the music goes with its button.
import { useEffect, useState, type ComponentType } from 'react';
import { useLocale } from 'next-intl';
import { Music, Music2 } from 'lucide-react';
import { makeLoopMusic, type LoopGroup } from '@/components/loopMusic';

/** The one switch, and the one decoded track; also of 퍼즐하프 and Paint it, whose music has buttons of its own (puzzleHalf/halfMusic, paintIt/paintMusic). */
export const KEY = 'puzzlthink_game_music';
export const GROUP: LoopGroup = { free: null };
const LOBBY = 0.34, PLAY = 0.24; // the files are all at -16 LUFS
const SETTLE = 10_000; // ms into a timed run

/** Gemini's own titles. */
const TRACKS = {
  mist: { dir: 'still-water-morning', name: 'Still Water Morning' },
  lines: { dir: 'patterns-at-the-desk', name: 'Patterns at the Desk' },
  loops: { dir: 'patterns-at-the-desk', name: 'Patterns at the Desk', next: { dir: 'where-the-storm-breaks', name: 'Where the Storm Breaks' } },
  stars: { dir: 'the-celestial-map', name: 'The Celestial Map' },
  doors: { dir: 'the-unopened-door', name: 'The Unopened Door' },
  colours: { dir: 'sunlit-solutions', name: 'Sunlit Solutions' },
  words: { dir: 'afternoon-by-the-window', name: 'Afternoon by the Window' },
  city: { dir: 'the-quiet-avenue', name: 'The Quiet Avenue' },
  duel: { dir: 'two-seats-one-table', name: 'Two Seats One Table' },
  lounge: { dir: 'across-the-felt', name: 'Across the Felt' },
  warMap: { dir: 'twelve-flags-at-dawn', name: 'Twelve Flags at Dawn' },
  warBoard: { dir: 'beneath-the-winter-sun', name: 'Beneath The Winter Sun' },
} as const;
type TrackId = keyof typeof TRACKS;
type Track = { dir: string; name: string; next?: { dir: string; name: string } };

/** Game (records id) → track. */
const GAME_TRACK = {
  fog_slither: 'mist',
  slitherlink: 'loops', hexslither: 'lines', onestroke: 'lines',
  starbattle: 'stars',
  three_doors: 'doors',
  colorlink: 'colours', nonogram: 'colours',
  hidden_word: 'words', hidden_word_plus: 'words',
  parking: 'city',
  wallgo: 'duel', wallgo2: 'duel', color_link_duel: 'duel', janggi: 'duel',
  hit_stay: 'lounge', heavy13: 'lounge',
} as const satisfies Record<string, TrackId>;
export type MusicGame = keyof typeof GAME_TRACK;
export const isMusicGame = (game: string): game is MusicGame => game in GAME_TRACK;

const COPY = {
  ko: { on: '배경음악 켜기', off: '배경음악 끄기', credit: (name: string) => `음악: ${name} (Google Gemini로 만든 AI 음악)` },
  en: { on: 'Music on', off: 'Music off', credit: (name: string) => `Music: ${name} (AI-generated with Google Gemini)` },
};

/** True once a run (`run`) has been going for SETTLE. */
function useSettled(run: boolean) {
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    if (!run) return;
    const id = window.setTimeout(() => setSettled(true), SETTLE);
    return () => { window.clearTimeout(id); setSettled(false); };
  }, [run]);
  return run && settled;
}

type ButtonProps = { playing: boolean; hold: boolean; dark: boolean };

function makeButton(id: TrackId): ComponentType<ButtonProps> {
  const track: Track = TRACKS[id], all = track.next ? [track, track.next] : [track];
  const { dir } = track, name = all.map((x) => x.name).join(', ');
  const useTrack = makeLoopMusic(all.map((x) => `/audio/${x.dir}/${x.dir}.m4a`), KEY, GROUP);
  return function TrackButton({ playing, hold, dark }: ButtonProps) {
    const t = useLocale() === 'en' ? COPY.en : COPY.ko;
    const { on, toggle } = useTrack(playing ? PLAY : LOBBY, hold);
    const label = on ? t.off : t.on;
    const tone = dark
      ? `border-white/15 bg-white/5 hover:bg-white/10 ${on ? 'text-white/80' : 'text-white/35'}`
      : `border-black/10 bg-white/70 hover:bg-white ${on ? 'text-black/70' : 'text-black/30'}`;
    return (
      <button type="button" onClick={toggle} aria-pressed={on} aria-label={label} title={`${label} · ${t.credit(name)}`} data-music-toggle={dir}
        className={`relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition ${tone}`}>
        {on ? <Music2 size={15} /> : <Music size={15} />}
        {!on && <span aria-hidden className="absolute h-[1.5px] w-5 rotate-45 rounded bg-current" />}
      </button>
    );
  };
}

const BUTTONS = Object.fromEntries((Object.keys(TRACKS) as TrackId[]).map((id) => [id, makeButton(id)])) as Record<TrackId, ComponentType<ButtonProps>>;

/** The game's music and its header button. `playing`: a board or a match is on (quieter). `timed`: that run is on a clock. */
export default function GameMusic({ game, playing = false, timed = false, dark = true }: { game: MusicGame; playing?: boolean; timed?: boolean; dark?: boolean }) {
  const Button = BUTTONS[GAME_TRACK[game]];
  const run = playing && timed, settled = useSettled(run);
  return <Button playing={playing} hold={run && !settled} dark={dark} />;
}

/** 퍼즐띵크 지역대전: the map's track, and the board's while a cell is played (`playing`). Every run there is on a clock. */
export function RegionWarMusic({ playing }: { playing: boolean }) {
  const settled = useSettled(playing);
  const Button = BUTTONS[settled ? 'warBoard' : 'warMap'];
  return <Button playing={playing} hold={playing && !settled} dark />;
}
