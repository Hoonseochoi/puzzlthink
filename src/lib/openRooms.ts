// Public ("open") rooms: a small Supabase table lists rooms that are waiting for players.
// The room itself is an ordinary Realtime room; only the host's browser writes its row.
import { getSupabase } from './supabase';
import type { GameId as CatalogId } from './gameCatalog';
import type { GameId as StatsId } from './stats';
import { PLAY_APP_VALUE, isPlayApp } from './playApp';

/**
 * Games whose open rooms can be opened (hosted) only inside the Google Play app (the same list as the database's
 * open_room_app_only()). Anyone signed in can join them, on any device. The website and the home-screen web app show
 * "방 만들기" locked; only the app's put sends `p_app`, and the database lists no such room without it.
 * Friend rooms are not affected.
 */
export const APP_ONLY_OPEN: readonly CatalogId[] = ['hiddenWord', 'hiddenWordPlus'];
/** The records id of a catalog game, or undefined for a game outside the shared records. */
export const statsId = (game: CatalogId): StatsId | undefined => (STATS_ID as Partial<Record<CatalogId, StatsId>>)[game];
export const isAppOnlyOpen = (game: string) => (APP_ONLY_OPEN as readonly string[]).includes(game);
/** The marker the Play app's client adds (spoofable: it keeps the website out, not a hand-written client). */
const appArg = (): { p_app?: string } => (isPlayApp() ? { p_app: PLAY_APP_VALUE } : {});

/** Catalog games that keep results in game_results (「사라진 퍼즐 작가의 서재」 keeps its own runs and ranking, ms_*). */
export type RecordedGame = Exclude<CatalogId, 'missingStudy'>;
/** Records name each game differently from the catalog. */
export const STATS_ID: Record<RecordedGame, StatsId> = {
  hiddenWordLiar: 'hidden_word_liar', propositionGo: 'proposition_go', sniperHoldem: 'sniper_holdem', hiddenWord: 'hidden_word', hiddenWordPlus: 'hidden_word_plus', equationSignal: 'equation_signal', equationTower: 'equation_tower', gradation: 'gradation', cardJanggi: 'card_janggi', colorLinkDuel: 'color_link_duel', hitStay: 'hit_stay', pointOmok: 'point_omok', merge2048: 'merge2048', magicswap: 'magicswap', blockstack: 'blockstack', binairo: 'binairo', onestroke: 'onestroke', colorlink: 'colorlink', starbattle: 'starbattle', nurikabe: 'nurikabe', hitori: 'hitori', kenken: 'kenken', hexslither: 'hexslither', lightup: 'lightup', kakuro: 'kakuro', masyu: 'masyu', nonogram: 'nonogram', twoSidedPoker: 'two_sided_poker', monorail: 'monorail',
  fourThree: 'four_three', flipOmok: 'flip_omok', nineMensMorris: 'nine_mens_morris', wallgo2: 'wallgo2', slitherlink: 'slitherlink', gyulhap: 'gyulhap', indianPoker: 'indian_poker',
  hexagon: 'hexagon', piggyBank: 'piggy_bank', nemoCount: 'nemo_count', blackWhite: 'black_white', blackWhite2: 'black_white_2', laserJanggi: 'laser_janggi', blindGomoku: 'blind_gomoku',
  wallgo: 'wallgo', russianRoulette: 'russian_roulette', heavy13: 'heavy13', janggi: 'janggi', russianJanggi: 'russian_janggi', sudoku: 'sudoku',
  timeAuction: 'time_auction', mineOblivion: 'mine_oblivion', threeStoryOmok: 'three_story_omok', goldSilverBronze: 'gold_silver_bronze', choiceHoldem: 'choice_holdem', mysterySign: 'mystery_sign', fogSlither: 'fog_slither', parking: 'parking', iceDelivery: 'ice_delivery', puzzleCube: 'puzzle_cube', puzzleHalf: 'puzzle_half', oxQuiz: 'ox_quiz', puzzleStage: 'puzzle_stage', puzzleSnug: 'puzzle_snug', threeDoors: 'three_doors',
};

export type OpenRoomRow = { code: string; variant: number; host: string; players: number; capacity: number; title?: string };

const tokenKey = (game: string, code: string) => `puzzlthink_open_${game}_${code}`;

/** The host's secret for its row (kept in this browser only). */
export function hostToken(game: string, code: string, create = false) {
  try {
    let token = localStorage.getItem(tokenKey(game, code));
    if (!token && create) { token = crypto.randomUUID(); localStorage.setItem(tokenKey(game, code), token); }
    return token;
  } catch { return null; }
}

export async function listOpenRooms(game: string): Promise<OpenRoomRow[]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('open_room_list', { p_game: game });
  return error || !Array.isArray(data) ? [] : (data as OpenRoomRow[]);
}

export type OpenRoomAnyRow = OpenRoomRow & { game: string };

/** Room channel prefix → game. */
export const CHANNEL_GAME: Record<string, CatalogId> = {
  'time-auction-room': 'timeAuction', 'mine-oblivion-room': 'mineOblivion', 'three-story-omok-room': 'threeStoryOmok', 'gold-silver-bronze-room': 'goldSilverBronze', 'choice-holdem-room': 'choiceHoldem', 'mystery-sign-room': 'mysterySign', 'puzzle-snug-room': 'puzzleSnug',
  'binairo-room': 'binairo', 'onestroke-room': 'onestroke', 'colorlink-room': 'colorlink', 'magicswap-room': 'magicswap', 'blockstack-room': 'blockstack', 'merge2048-room': 'merge2048', 'starbattle-room': 'starbattle', 'nurikabe-room': 'nurikabe', 'hitori-room': 'hitori', 'kenken-room': 'kenken', 'hexslither-room': 'hexslither', 'lightup-room': 'lightup', 'kakuro-room': 'kakuro', 'masyu-room': 'masyu', 'nonogram-room': 'nonogram', 'two-sided-poker-room': 'twoSidedPoker', 'monorail-room': 'monorail',
  'wallgo-room': 'wallgo', 'wallgo2-room': 'wallgo2', 'slither-room': 'slitherlink', 'gyulhap-room': 'gyulhap', 'indian-poker-room': 'indianPoker',
  'hexagon-room': 'hexagon', 'piggy-bank-room': 'piggyBank', 'nemo-count-room': 'nemoCount', 'black-white-room': 'blackWhite', 'black-white-2-room': 'blackWhite2',
  'laser-janggi-room': 'laserJanggi', 'blind-gomoku-room': 'blindGomoku', 'morris-room': 'nineMensMorris', 'flip-omok-room': 'flipOmok', 'four-three-room': 'fourThree', 'point-omok-room': 'pointOmok', 'russian-roulette-room': 'russianRoulette', 'heavy13-room': 'heavy13',
  'janggi-room': 'janggi', 'russian-janggi-room': 'russianJanggi', 'hit-stay-room': 'hitStay', 'sniper-holdem-room': 'sniperHoldem', 'card-janggi-room': 'cardJanggi', 'color-link-duel-room': 'colorLinkDuel', 'gradation-room': 'gradation', 'equation-signal-room': 'equationSignal', 'equation-tower-room': 'equationTower', 'hidden-word-room': 'hiddenWord', 'hidden-word-plus-room': 'hiddenWordPlus', 'hidden-word-party-room': 'hiddenWordPlus',
  'hidden-word-liar-room': 'hiddenWordLiar', // live_rooms adds 라이어's games from hwl_rooms under this name
};
export type LiveRoomRow = { game: CatalogId; open: number; friend: number };

/** Matches in progress right now, per game (open and friend). Null when it could not be read. */
export async function listLiveRooms(): Promise<LiveRoomRow[] | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('live_rooms');
  if (error || !Array.isArray(data)) return null;
  return (data as { channel: string; open_n: number; friend_n: number }[])
    .flatMap((row) => (CHANNEL_GAME[row.channel] ? [{ game: CHANNEL_GAME[row.channel], open: row.open_n, friend: row.friend_n }] : []));
}

/** Host side: a match is going on in this room (counted on the home card for 2½ minutes). */
export function pingLiveRoom(room: string, open: boolean) {
  getSupabase()?.rpc('friend_room_ping', { p_room: room, p_open: open }).then(() => {});
}

/** Open rooms of every game (home page card). Null when the list could not be read. */
export async function listAllOpenRooms(): Promise<OpenRoomAnyRow[] | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('open_room_list_all');
  return error || !Array.isArray(data) ? null : (data as OpenRoomAnyRow[]);
}

/**
 * Lists (or keeps listing) the host's room. Returns why the server refused it: 'title' (the word filter or a staff
 * name), 'limit' (too many rooms listed at once / opened in an hour), or null.
 */
export async function putOpenRoom(game: string, code: string, row: { variant: number; host: string; players: number; capacity: number; title: string }): Promise<'title' | 'limit' | null> {
  const supabase = getSupabase();
  const token = hostToken(game, code, true);
  if (!supabase || !token) return null;
  if (isAppOnlyOpen(game) && !isPlayApp()) return null; // hosting these games is for the Play app only
  const args = { p_game: game, p_code: code, p_token: token, p_variant: row.variant, p_host: row.host, p_players: row.players, p_capacity: row.capacity };
  const { error } = await supabase.rpc('open_room_put', { ...args, p_title: row.title.slice(0, 30), ...appArg() });
  // Before the titles migration the function takes no title: list the room without one.
  if (error?.code === 'PGRST202') await supabase.rpc('open_room_put', args);
  if (error?.message?.includes('room_title_not_allowed')) return 'title';
  if (error?.message?.includes('rate_limited')) return 'limit';
  return null;
}

export async function closeOpenRoom(game: string, code: string) {
  const supabase = getSupabase();
  const token = hostToken(game, code);
  if (!supabase || !token) return;
  await supabase.rpc('open_room_close', { p_game: game, p_code: code, p_token: token });
}

export const EMOTES = ['ㅎㅇ', 'ㄱㄷ', 'ㅇㅋ', 'ㅈㅈ', 'ㅂㅂ'] as const;
export const EMOTE_MS = 4000;

const titleKey = (code: string) => `puzzlthink_open_title_${code}`;
/** The host's room title (kept in this browser). */
export function savedTitle(code: string) { try { return localStorage.getItem(titleKey(code)) ?? ''; } catch { return ''; } }
export function saveTitle(code: string, title: string) { try { localStorage.setItem(titleKey(code), title.slice(0, 30)); } catch { /* optional */ } }

// Rooms this browser entered as open rooms (their games count for the open ranking).
const OPEN_KEY = 'puzzlthink_open_rooms';
export function markOpenRoom(code: string) {
  try { const list = JSON.parse(sessionStorage.getItem(OPEN_KEY) || '[]') as string[]; if (!list.includes(code)) sessionStorage.setItem(OPEN_KEY, JSON.stringify([...list, code].slice(-20))); } catch { /* optional */ }
}
export function isOpenRoom(code: string) {
  try { return (JSON.parse(sessionStorage.getItem(OPEN_KEY) || '[]') as string[]).includes(code); } catch { return false; }
}
