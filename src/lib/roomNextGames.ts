// The friend-room games a finished room can move on to (「다른 게임 고르기」, src/lib/roomNext.ts).
// A browser that is told to move takes only a game id, a room kind and a 4-digit code, looks them up here and builds the
// address itself, so a message can never send anyone to an address of its own.
//
// Kept apart from GAME_MODES (src/components/gameModes.ts), which pulls in every game's room code: this list is on every
// page. `npx tsx scripts/room-next/check.ts` compares the two.
import { GAMES, type CatalogGame, type GameId } from './gameCatalog';

/**
 * One kind of friend room. `v`: its index in GAME_MODES[game].rooms. `host`: the host value the room is made with (a guest
 * who takes an abandoned new room over makes the same one). `min`–`max`: people who can play. `login`: who has to be signed in
 * ('all' = nobody else gets in, 'host' = only the one who starts it).
 */
export type NextRoomKind = { v: number; channel: string; host: string; min: number; max: number; path?: string; login?: 'all' | 'host' };
export type NextGame = { id: GameId; rooms: NextRoomKind[] };

const one = (id: GameId, channel: string, host: string, min: number, max: number): NextGame => ({ id, rooms: [{ v: 0, channel: `${channel}-room`, host, min, max }] });
const logic = (id: GameId, max = 4) => one(id, id, id, 2, max);

/** The first ones are shown on top of the picker, in this order (what friends play most). */
export const NEXT_TOP = 10;
export const NEXT_GAMES: readonly NextGame[] = [
  {
    id: 'hiddenWordPlus', rooms: [
      { v: 0, channel: 'hidden-word-plus-room', host: 'hidden-word-plus', min: 2, max: 2, login: 'all' },
      { v: 1, channel: 'hidden-word-party-room', host: 'hidden-word-party', min: 2, max: 6, path: '/hidden-word-plus/party', login: 'host' },
    ],
  },
  one('hiddenWord', 'hidden-word', 'hidden-word', 2, 2),
  one('slitherlink', 'slither', 'slitherlink', 2, 4),
  logic('nonogram'),
  logic('colorlink'),
  { id: 'wallgo2', rooms: [{ v: 0, channel: 'wallgo2-room', host: 'two', min: 2, max: 2 }, { v: 1, channel: 'wallgo2-room', host: 'three', min: 3, max: 3 }] },
  logic('starbattle'),
  one('hitStay', 'hit-stay', 'hit-stay', 2, 5),
  logic('onestroke'),
  one('pointOmok', 'point-omok', 'pointomok', 2, 2),
  // The rest, in catalogue order.
  one('colorLinkDuel', 'color-link-duel', 'colorlinkduel', 2, 2),
  one('puzzleSnug', 'puzzle-snug', 'puzzlesnug', 2, 4),
  one('puzzleStage', 'puzzle-stage', 'puzzle-stage', 2, 2),
  one('janggi', 'janggi', 'janggi', 2, 2),
  logic('hexslither'),
  { id: 'wallgo', rooms: [{ v: 0, channel: 'wallgo-room', host: 'two', min: 2, max: 2 }, { v: 1, channel: 'wallgo-room', host: 'three', min: 3, max: 3 }] },
  one('heavy13', 'heavy13', 'heavy13', 2, 7),
  logic('lightup'),
  one('choiceHoldem', 'choice-holdem', 'choice-holdem', 2, 4),
  one('equationSignal', 'equation-signal', 'equation-signal', 2, 4),
  one('russianJanggi', 'russian-janggi', 'rjanggi', 2, 2),
  one('indianPoker', 'indian-poker', 'indian-poker', 2, 2),
  one('gyulhap', 'gyulhap', 'gyulhap', 2, 4),
  one('equationTower', 'equation-tower', 'equation-tower', 2, 4),
  one('blackWhite', 'black-white', 'blackwhite', 2, 2),
  one('blindGomoku', 'blind-gomoku', 'blindgomoku', 2, 2),
  one('sniperHoldem', 'sniper-holdem', 'sniper-holdem', 2, 5),
  one('gradation', 'gradation', 'gradation', 2, 2),
  one('threeStoryOmok', 'three-story-omok', 'three-story-omok', 2, 2),
  one('twoSidedPoker', 'two-sided-poker', 'two-sided-poker', 2, 2),
  one('mysterySign', 'mystery-sign', 'mystery-sign', 2, 6),
  one('monorail', 'monorail', 'monorail', 2, 2),
  one('goldSilverBronze', 'gold-silver-bronze', 'gold-silver-bronze', 2, 4),
  one('nemoCount', 'nemo-count', 'nemo', 2, 6),
  logic('blockstack'),
  one('blackWhite2', 'black-white-2', 'blackwhite2', 2, 2),
  one('flipOmok', 'flip-omok', 'flip', 2, 2),
  logic('kakuro'),
  one('cardJanggi', 'card-janggi', 'cardjanggi', 2, 2),
  logic('nurikabe'),
  one('merge2048', 'merge2048', '2048', 2, 4),
  logic('hitori'),
  logic('binairo'),
  one('timeAuction', 'time-auction', 'time-auction', 2, 6),
  one('russianRoulette', 'russian-roulette', 'russian-roulette', 2, 6),
  one('nineMensMorris', 'morris', 'morris', 2, 2),
  logic('kenken'),
  one('laserJanggi', 'laser-janggi', 'laserjanggi', 2, 2),
  logic('masyu'),
  one('fourThree', 'four-three', 'ko', 2, 3), // the host value is the language of the AI ally's name
  logic('magicswap', 6),
  one('hexagon', 'hexagon', 'hexagon', 2, 4),
  one('mineOblivion', 'mine-oblivion', 'mine-oblivion', 2, 2),
  one('piggyBank', 'piggy-bank', 'piggy', 2, 4),
];

const byId = new Map(NEXT_GAMES.map((game) => [game.id as string, game]));
const catalog = new Map(GAMES.map((game) => [game.id, game]));
export const nextCatalog = (id: GameId): CatalogGame => catalog.get(id)!;

/** The room kind a message names, or null when this site has none such. */
export function nextRoomKind(game: unknown, v: unknown): { game: GameId; kind: NextRoomKind } | null {
  const found = typeof game === 'string' ? byId.get(game) : undefined;
  const kind = found?.rooms.find((room) => room.v === v);
  return found && kind ? { game: found.id, kind } : null;
}

/** Codes made by prepareRoom; the old 6-character links are never sent. */
export const isNextCode = (code: unknown): code is string => typeof code === 'string' && /^[1-9]\d{3}$/.test(code);

/** The new room's page (without the locale). */
export const nextHref = (game: GameId, kind: NextRoomKind, code: string) => `${kind.path ?? `${nextCatalog(game).href}/room`}/${code}`;

/** Who is here: `seated` players of the last match, everyone (`people`, spectators too), who is not signed in, and whether the host is one of those. */
export type Gathering = { seated: number; people: number; signedOut: number; hostOut: boolean };
const shut = (kind: NextRoomKind, who: Gathering) => (kind.login === 'all' && who.signedOut > 0) || (kind.login === 'host' && who.hostOut);

/**
 * The games the people here can play together: everyone who just played gets a seat, and with everyone here there are
 * enough. A game with several kinds of room gives the one nobody is shut out of, then the one with a seat for the
 * spectators too. `shut`: someone has to sign in first. Not the game they just played.
 */
export function gamesFor(who: Gathering, channel: string): { game: CatalogGame; kind: NextRoomKind; top: boolean; shut: boolean }[] {
  return NEXT_GAMES.flatMap(({ id, rooms }, index) => {
    const fit = rooms.filter((room) => room.max >= who.seated && room.min <= who.people);
    const score = (room: NextRoomKind) => (shut(room, who) ? 0 : 2) + (room.max >= who.people ? 1 : 0);
    const kind = fit.reduce<NextRoomKind | undefined>((best, room) => (!best || score(room) > score(best) ? room : best), undefined);
    return kind && kind.channel !== channel ? [{ game: nextCatalog(id), kind, top: index < NEXT_TOP, shut: shut(kind, who) }] : [];
  });
}
