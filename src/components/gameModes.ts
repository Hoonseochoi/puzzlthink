import type { GameId } from '@/lib/gameCatalog';
import type { BaseRoom, Peer } from '@/lib/room';
import type { RoomStatus } from '@/hooks/useRealtimeRoom';
import { useWallGoRoom } from '@/hooks/useWallGoRoom';
import { useHeavy13Room } from '@/hooks/useHeavy13Room';
import { useJanggiRoom } from '@/hooks/useJanggiRoom';
import { useRussianRouletteRoom } from '@/hooks/useRussianRouletteRoom';
import { useRussianJanggiRoom } from '@/hooks/useRussianJanggiRoom';
import { useBlindGomokuRoom } from '@/hooks/useBlindGomokuRoom';
import { prepareMorrisRoom, useMorrisRoom } from '@/hooks/useMorrisRoom';
import { prepareFlipOmokRoom, useFlipOmokRoom } from '@/hooks/useFlipOmokRoom';
import { useNemoRoom } from '@/hooks/useNemoRoom';
import { prepareHexagonRoom, useHexagonRoom } from '@/hooks/useHexagonRoom';
import { useLaserJanggiRoom } from '@/hooks/useLaserJanggiRoom';
import { useBlackWhiteRoom } from '@/hooks/useBlackWhiteRoom';
import { useBlackWhite2Room } from '@/hooks/useBlackWhite2Room';
import { preparePiggyRoom, usePiggyRoom } from '@/hooks/usePiggyRoom';
import { prepareGyulhapRoom, useGyulhapRoom } from '@/hooks/useGyulhapRoom';
import { prepareIndianPokerRoom, useIndianPokerRoom } from '@/hooks/useIndianPokerRoom';
import { prepareSlitherRoom, useSlitherRoom } from '@/hooks/useSlitherRoom';
import { prepareHostedRoom, prepareWallGo2Room, useWallGo2Room } from '@/hooks/useWallGoRoom';
import { prepareHeavy13Room } from '@/hooks/useHeavy13Room';
import { prepareJanggiRoom } from '@/hooks/useJanggiRoom';
import { prepareRussianRouletteRoom } from '@/hooks/useRussianRouletteRoom';
import { prepareRussianJanggiRoom } from '@/hooks/useRussianJanggiRoom';
import { prepareBlindGomokuRoom } from '@/hooks/useBlindGomokuRoom';
import { prepareNemoRoom } from '@/hooks/useNemoRoom';
import { prepareLaserJanggiRoom } from '@/hooks/useLaserJanggiRoom';
import { prepareBlackWhiteRoom } from '@/hooks/useBlackWhiteRoom';
import { prepareBlackWhite2Room } from '@/hooks/useBlackWhite2Room';
import { prepareMonorailRoom, useMonorailRoom } from '@/hooks/useMonorailRoom';
import { prepareLogicRoom, prepareMasyuRoom, prepareNonogramRoom, prepareStarBattleRoom, useBinairoRoom, useColorLinkRoom, useMagicSwapRoom, useMasyuRoom, useBlockStackRoom, useNurikabeRoom, useHitoriRoom, useKenKenRoom, useHexSlitherRoom, useLightUpRoom, useKakuroRoom, useOneStrokeRoom, useNonogramRoom, useStarBattleRoom } from '@/hooks/useLogicRoom';
import { BLOCK_BASE_START, useBlockStackStart } from './logic/blockStackMode';
import { prepareFourThreeRoom, useFourThreeRoom } from '@/hooks/useFourThreeRoom';
import { prepareMerge2048Room, useMerge2048Room } from '@/hooks/useMerge2048Room';
import { preparePointOmokRoom, usePointOmokRoom } from '@/hooks/usePointOmokRoom';
import { prepareTwoSidedPokerRoom, useTwoSidedPokerRoom } from '@/hooks/useTwoSidedPokerRoom';
import { prepareHitStayRoom, useHitStayRoom } from '@/hooks/useHitStayRoom';
import { prepareSniperHoldemRoom, useSniperHoldemRoom } from '@/hooks/useSniperHoldemRoom';
import { prepareCardJanggiRoom, useCardJanggiRoom } from '@/hooks/useCardJanggiRoom';
import { prepareGradationRoom, useGradationRoom } from '@/hooks/useGradationRoom';
import { prepareColorLinkDuelRoom, useColorLinkDuelRoom } from '@/hooks/useColorLinkDuelRoom';
import { prepareEquationSignalDuelRoom, prepareEquationSignalRoom, useEquationSignalRoom } from '@/hooks/useEquationSignalRoom';
import { prepareEquationTowerRoom, useEquationTowerRoom } from '@/hooks/useEquationTowerRoom';
import { prepareHiddenWordPlusRoom, prepareHiddenWordRoom, useHiddenWordOpenRoom, useHiddenWordPlusOpenRoom } from '@/hooks/useHiddenWordRoom';
import { prepareHiddenWordPartyRoom, useHiddenWordPartyOpenRoom } from '@/hooks/useHiddenWordParty';
import { prepareTimeAuctionRoom, useTimeAuctionRoom } from '@/hooks/useTimeAuctionRoom';
import { prepareMineOblivionRoom, useMineOblivionRoom } from '@/hooks/useMineOblivionRoom';
import { prepareThreeStoryOmokRoom, useThreeStoryOmokRoom } from '@/hooks/useThreeStoryOmokRoom';
import { prepareChoiceHoldemRoom, useChoiceHoldemRoom } from '@/hooks/useChoiceHoldemRoom';
import { prepareGoldSilverBronzeRoom, useGoldSilverBronzeRoom } from '@/hooks/useGoldSilverBronzeRoom';
import { prepareMysterySignRoom, useMysterySignRoom } from '@/hooks/useMysterySignRoom';
import { prepareStageDuelRoom } from '@/hooks/useStageDuelRoom';
import { prepareSnugRoom, useSnugRoom } from '@/hooks/useSnugRoom';

/** One way to start against the AI (or alone). `label` is a GameGate message key; `query` goes on the URL. */
export type PlayOption = { label: string; query?: string };
/**
 * One kind of friend room. `create` picks a free invite code and makes this browser the host.
 * `play`: the solo game to play while an open room waits. `openMin`: people needed to start it as an open room; left out = every seat.
 * `fillAi`: whether the start button should describe empty seats as AI seats.
 */
/** `path`: where this kind of room lives, when it is not `${game path}/room` (히든 워드 확장판's party room).
 * `useRoom`: the open-room panel's hook for this kind, when it is not the game's (the party room has its own channel).
 * `open: false`: a friend-only kind, left out of the open rooms (its variant index is kept). */
export type RoomOption = { label: string; create: () => Promise<string>; openMin?: number; play?: string; fillAi?: boolean; path?: string; useRoom?: RoomHook; open?: false };

/** The room kinds a game offers as open rooms, with their variant numbers. */
export const openVariants = (game: GameId) => GAME_MODES[game].rooms.flatMap((room, variant) => (room.open === false ? [] : [{ room, variant }]));

/** What the open-room panel needs from any game's room hook. */
export type RoomView = {
  status: RoomStatus; state: (BaseRoom & { playerCount?: number; ai?: boolean[] }) | null; peers: Peer[]; hostOnline: boolean;
  hostId?: string | null; // the present host's id (after a handoff it is not seat 0)
  hostAuto?: number | null; hostAutoOff?: boolean; setAuto?: (at: number | null, off?: boolean) => void; // the host's announced auto-start (open rooms)
  me: { id: string; name: string; isHost: boolean } | null;
  dispatch(action: { t: 'start' }): void;
  emote(text: string): void;
};
export type RoomHook = (code: string, defaultName: string) => RoomView;

/** What each game's entry screen offers. Rooms live at `${path}/room/${code}`. */
/** `useStart`: a game whose entry screen switches modes (블록쌓기's 기본 / 유리 블록) gives the picked mode's ways to start
 *  (in place of `ai`), and the bottom bar starts the first of them at once under the `bar` label (no menu). */
export type StartHook = () => { ai: PlayOption[]; bar: string };
export const GAME_MODES: Record<GameId, { path: string; solo?: boolean; ai: PlayOption[]; rooms: RoomOption[]; useRoom?: RoomHook; useStart?: StartHook }> = {
  // 히든 워드: 라이어 runs entirely on the server (hwl_*, src/lib/hiddenWordLiar.ts) with its own lobby, rooms and
  // matchmaking queue, so it offers nothing through the shared AI/room panels.
  hiddenWordLiar: { path: '/hidden-word-liar', ai: [], rooms: [] },
  // 「사라진 퍼즐 작가의 서재」: one solo episode; the run lives on the server (ms_*, src/lib/missingStudy/client.ts).
  missingStudy: { path: '/missing-study', solo: true, ai: [{ label: 'msPlay' }], rooms: [] },
  propositionGo: {
    path: '/proposition-go', solo: true,
    ai: [{ label: 'pgDaily', query: 'mode=daily' }, { label: 'pgPractice', query: 'mode=practice' }, { label: 'pgTutorial', query: 'mode=tutorial' }],
    rooms: [],
  },
  // The AI match runs on the server (hw_* functions). In a friend room the host's browser holds the hidden words,
  // which is fine between friends. Open rooms are a different match: the server deals and keeps every word
  // (hw_open_*, src/lib/hiddenWordRoom.ts). They are opened (hosted) only inside the Google Play app (APP_ONLY_OPEN
  // in src/lib/openRooms.ts) and joined by anyone; the website's "방 만들기" points to the app.
  hiddenWord: { path: '/hidden-word', ai: [{ label: 'hwAi' }], rooms: [{ label: 'roomTwo', create: prepareHiddenWordRoom }], useRoom: useHiddenWordOpenRoom },
  // 확장판: the same match on the 확장 words; its rooms are its own (channel hidden-word-plus-room). Open rooms: 1:1 only.
  hiddenWordPlus: { path: '/hidden-word-plus', ai: [{ label: 'hwAi' }], rooms: [{ label: 'roomTwo', create: prepareHiddenWordPlusRoom }, { label: 'hwParty', create: prepareHiddenWordPartyRoom, path: '/hidden-word-plus/party', useRoom: useHiddenWordPartyOpenRoom, openMin: 2, fillAi: false }], useRoom: useHiddenWordPlusOpenRoom },
  pointOmok: {
    path: '/point-omok', ai: [{ label: 'poNormal', query: 'difficulty=normal' }, { label: 'poHard', query: 'difficulty=hard' }],
    rooms: [{ label: 'roomTwo', create: preparePointOmokRoom }], useRoom: usePointOmokRoom,
  },
  equationSignal: {
    path: '/equation-signal', solo: true,
    ai: [{ label: 'eqsChallenge', query: 'mode=challenge' }, { label: 'eqsPractice', query: 'mode=practice' }],
    // 1:1 출제 대결 shares the room channel and page; its state says `mode: 'duel'` (src/lib/equationSignalDuel.ts).
    rooms: [{ label: 'eqRoom', create: prepareEquationSignalRoom, openMin: 2, play: 'mode=practice', fillAi: false }, { label: 'eqDuel', create: prepareEquationSignalDuelRoom, play: 'mode=practice', fillAi: false }], useRoom: useEquationSignalRoom,
  },
  equationTower: {
    path: '/equation-tower', solo: true,
    ai: [{ label: 'eqtChallenge', query: 'mode=challenge' }, { label: 'eqtPractice', query: 'mode=practice' }],
    rooms: [{ label: 'eqRoom', create: prepareEquationTowerRoom, openMin: 2, play: 'mode=practice', fillAi: false }], useRoom: useEquationTowerRoom,
  },
  gradation: { path: '/gradation', ai: [{ label: 'grAi' }], rooms: [{ label: 'roomTwo', create: prepareGradationRoom }], useRoom: useGradationRoom },
  cardJanggi: { path: '/card-janggi', ai: [{ label: 'cjAi' }], rooms: [{ label: 'roomTwo', create: prepareCardJanggiRoom }], useRoom: useCardJanggiRoom },
  colorLinkDuel: { path: '/color-link-duel', ai: [{ label: 'cldNormal', query: 'difficulty=normal' }, { label: 'cldHard', query: 'difficulty=hard' }, { label: 'cldHell', query: 'difficulty=hell' }], rooms: [{ label: 'roomTwo', create: prepareColorLinkDuelRoom }], useRoom: useColorLinkDuelRoom },
  sniperHoldem: {
    path: '/sniper-holdem',
    ai: [{ label: 'shNormal', query: 'difficulty=normal' }, { label: 'shHard', query: 'difficulty=hard' }, { label: 'shDuel', query: 'difficulty=hard&players=2' }],
    rooms: [{ label: 'shRoom', create: prepareSniperHoldemRoom, openMin: 2 }], useRoom: useSniperHoldemRoom,
  },
  hitStay: { path: '/hit-stay', ai: [{ label: 'hsAi' }], rooms: [{ label: 'hsRoom', create: prepareHitStayRoom, openMin: 2 }], useRoom: useHitStayRoom },
  mineOblivion: {
    path: '/mine-of-oblivion', ai: [{ label: 'moNormal', query: 'difficulty=normal' }, { label: 'moHard', query: 'difficulty=hard' }],
    rooms: [{ label: 'roomTwo', create: prepareMineOblivionRoom }], useRoom: useMineOblivionRoom,
  },
  threeStoryOmok: {
    path: '/three-story-omok', ai: [{ label: 'tsoNormal', query: 'difficulty=normal' }, { label: 'tsoHard', query: 'difficulty=hard' }, { label: 'tsoHell', query: 'difficulty=hell' }, { label: 'tsoEasy', query: 'difficulty=easy' }],
    rooms: [{ label: 'roomTwo', create: prepareThreeStoryOmokRoom }], useRoom: useThreeStoryOmokRoom,
  },
  // 금은동: 1:1 or 3-player vs AI, the coach tutorial and one phone passed around. Rooms (friends and 오픈 대전) are 2–4
  // people with the stones on the server (src/lib/goldSilverBronzeRoom.ts), so no AI seats there.
  goldSilverBronze: {
    path: '/gold-silver-bronze',
    ai: [{ label: 'gsbHard', query: 'difficulty=hard' }, { label: 'gsbNormal', query: 'difficulty=normal' }, { label: 'gsbThree', query: 'difficulty=hard&players=3' }, { label: 'gsbTutorial', query: 'mode=tutorial' }, { label: 'gsbLocal', query: 'mode=local' }],
    rooms: [{ label: 'gsbRoom', create: prepareGoldSilverBronzeRoom, openMin: 2, fillAi: false }], useRoom: useGoldSilverBronzeRoom,
  },
  // 안개 슬리더: solo only, every move checked on the server (fog_*, src/lib/fogSlither.ts). Maps (new / steal, members) or practice.
  // 오늘의 주차장: today's lots (moves checked on the server: parking_*, src/lib/parkingApi.ts), 솔로 챌린지 (members' records)
  // or practice.
  // 퍼즐 스너그: today's 30 maps (runs replayed on the server: snug_*, src/lib/snugApi.ts), practice, the tutorial.
  // 퍼즐 스너그: the challenge and every 대결 board come from the server (snug_*, snug_bt_*); friend and open rooms seat
  // 2–4 people on the same board (src/lib/snugRoom.ts), no AI seats.
  paintIt: {
    path: '/paint-it', solo: true, ai: [{ label: 'paintChallenge', query: 'mode=challenge' }, { label: 'paintPractice', query: 'mode=practice' }, { label: 'paintTutorial', query: 'mode=tutorial' }], rooms: [],
  },
  puzzleSnug: {
    path: '/puzzle-snug', solo: true, ai: [{ label: 'snugChallenge', query: 'mode=challenge' }, { label: 'snugPractice', query: 'mode=practice' }, { label: 'snugTutorial', query: 'mode=tutorial' }],
    rooms: [{ label: 'snugRoom', create: prepareSnugRoom, openMin: 2, play: 'mode=practice', fillAi: false }], useRoom: useSnugRoom,
  },
  // 퍼즐띵크 큐브: the clock challenge (every turn replayed on the server: cube_*, src/lib/cubeApi.ts), practice with the
  // guide and the tutorial run in the page.
  // 오늘의 큐브 opens the lobby (no query: a shared ?beat= stays): a daily try is spent once the cube is shown, and the lobby says so first
  // OX:실력과운: twenty questions a day and 솔로 (the server asks, times and judges: ox_*, src/lib/oxApi.ts), and practice in the page.
  // 퍼즐하프: ten cuts a day and 솔로, every shape in random order (each cut measured on the server: half_*, src/lib/halfApi.ts), and practice in the page.
  puzzleStage: { path: '/puzzle-stage', solo: true, ai: [{ label: 'msPlay' }], rooms: [{ label: 'roomTwo', create: prepareStageDuelRoom, open: false }] }, // no GameGate: the page opens on the albums; 1:1 duels are for friends only
  oxQuiz: { path: '/ox-quiz', solo: true, ai: [{ label: 'oxDaily' }, { label: 'oxSolo', query: 'mode=solo' }, { label: 'oxPractice', query: 'mode=practice' }], rooms: [] },
  puzzleHalf: { path: '/puzzle-half', solo: true, ai: [{ label: 'halfDaily' }, { label: 'halfSolo', query: 'mode=solo' }, { label: 'halfPractice', query: 'mode=practice' }], rooms: [] },
  puzzleCube: { path: '/puzzle-cube', solo: true, ai: [{ label: 'cubeChallenge' }, { label: 'cubePractice', query: 'mode=practice' }, { label: 'cubeTutorial', query: 'mode=tutorial' }], rooms: [] },
  parking: { path: '/parking', solo: true, ai: [{ label: 'parkingToday', query: 'mode=lots' }, { label: 'parkingSolo', query: 'mode=solo-challenge' }, { label: 'parkingPractice', query: 'mode=practice' }], rooms: [] },
  fogSlither: { path: '/fog-slither', solo: true, ai: [{ label: 'logicNew', query: 'mode=challenge' }, { label: 'logicBeat', query: 'mode=beat' }, { label: 'fogPractice', query: 'mode=practice' }], rooms: [] },
  // 3개의 문: solo luck runs, every door drawn on the server (td_*, src/lib/threeDoors.ts). No AI, no rooms.
  threeDoors: { path: '/three-doors', solo: true, ai: [{ label: 'tdPlay', query: 'mode=run' }], rooms: [] },
  // 미스터리 사인: the challenge runs on the server (msn_*, src/lib/mysterySign.ts); rooms of 2–6 friends get their
  // problems and hints from the server too (src/lib/mysterySignRoom.ts), so no AI seats.
  mysterySign: {
    path: '/mystery-sign', solo: true, ai: [{ label: 'msnChallenge', query: 'mode=challenge' }],
    rooms: [{ label: 'msnRoom', create: prepareMysterySignRoom, openMin: 2, play: 'mode=challenge', fillAi: false }], useRoom: useMysterySignRoom,
  },
  // 초이스 홀덤: the AI match is 1:1 (7 regulars: 어려움 5, 중간 2); friend and open rooms seat 2–4 people, the cards on the
  // server (src/lib/choiceHoldemRoom.ts).
  choiceHoldem: {
    path: '/choice-holdem', ai: [{ label: 'chHard', query: 'difficulty=hard' }, { label: 'chNormal', query: 'difficulty=normal' }],
    rooms: [{ label: 'chRoom', create: prepareChoiceHoldemRoom, openMin: 2, fillAi: false }], useRoom: useChoiceHoldemRoom,
  },
  timeAuction: {
    path: '/time-auction',
    ai: [{ label: 'taStandard', query: 'format=standard&difficulty=hard' }, { label: 'taStandardNormal', query: 'format=standard&difficulty=normal' }, { label: 'taQuick', query: 'format=quick&difficulty=hard' }, { label: 'taBroadcast', query: 'format=broadcast&difficulty=hard' }],
    rooms: [{ label: 'taRoom', create: prepareTimeAuctionRoom, openMin: 2 }], useRoom: useTimeAuctionRoom,
  },
  merge2048: {
    path: '/2048', solo: true, ai: [{ label: 'm2Free', query: 'mode=free' }, { label: 'm2Endless', query: 'mode=endless' }],
    rooms: [{ label: 'm2Room', create: prepareMerge2048Room, openMin: 2, play: 'mode=free', fillAi: false }], useRoom: useMerge2048Room,
  },
  fourThree: {
    path: '/four-three', ai: [{ label: 'ftAi' }],
    rooms: [{ label: 'ftRoom', create: () => prepareFourThreeRoom(window.location.pathname.startsWith('/en') ? 'en' : 'ko'), openMin: 2 }], useRoom: useFourThreeRoom,
  },
  binairo: {
    path: '/binairo', solo: true, ai: [{ label: 'logicNew', query: 'mode=challenge' }, { label: 'logicBeat', query: 'mode=beat' }, { label: 'binairoPractice', query: 'mode=practice' }],
    rooms: [{ label: 'logicRoom', create: () => prepareLogicRoom('binairo'), openMin: 2, play: 'mode=practice', fillAi: false }], useRoom: useBinairoRoom,
  },
  onestroke: {
    path: '/one-stroke', solo: true, ai: [{ label: 'logicNew', query: 'mode=challenge' }, { label: 'logicBeat', query: 'mode=beat' }, { label: 'onestrokePractice', query: 'mode=practice' }],
    rooms: [{ label: 'logicRoom', create: () => prepareLogicRoom('onestroke'), openMin: 2, play: 'mode=practice', fillAi: false }], useRoom: useOneStrokeRoom,
  },
  magicswap: {
    path: '/magic-square', solo: true, ai: [{ label: 'logicNew', query: 'mode=challenge' }, { label: 'logicBeat', query: 'mode=beat' }, { label: 'magicswapPractice', query: 'mode=practice' }],
    rooms: [{ label: 'logicRoom', create: () => prepareLogicRoom('magicswap'), openMin: 2, play: 'mode=practice', fillAi: false }], useRoom: useMagicSwapRoom,
  },
  blockstack: {
    path: '/block-stack', solo: true, ai: BLOCK_BASE_START, useStart: useBlockStackStart,
    rooms: [{ label: 'logicRoom', create: () => prepareLogicRoom('blockstack'), openMin: 2, play: 'mode=practice', fillAi: false }], useRoom: useBlockStackRoom,
  },
  colorlink: {
    path: '/color-link', solo: true, ai: [{ label: 'logicNew', query: 'mode=challenge' }, { label: 'logicBeat', query: 'mode=beat' }, { label: 'colorlinkPractice', query: 'mode=practice' }],
    rooms: [{ label: 'logicRoom', create: () => prepareLogicRoom('colorlink'), openMin: 2, play: 'mode=practice', fillAi: false }], useRoom: useColorLinkRoom,
  },
  nurikabe: {
    path: '/nurikabe', solo: true, ai: [{ label: 'logicNew', query: 'mode=challenge' }, { label: 'logicBeat', query: 'mode=beat' }, { label: 'nurikabePractice', query: 'mode=practice' }],
    rooms: [{ label: 'logicRoom', create: () => prepareLogicRoom('nurikabe'), openMin: 2, play: 'mode=practice', fillAi: false }], useRoom: useNurikabeRoom,
  },
  hitori: {
    path: '/hitori', solo: true, ai: [{ label: 'logicNew', query: 'mode=challenge' }, { label: 'logicBeat', query: 'mode=beat' }, { label: 'hitoriPractice', query: 'mode=practice' }],
    rooms: [{ label: 'logicRoom', create: () => prepareLogicRoom('hitori'), openMin: 2, play: 'mode=practice', fillAi: false }], useRoom: useHitoriRoom,
  },
  kenken: {
    path: '/kenken', solo: true, ai: [{ label: 'logicNew', query: 'mode=challenge' }, { label: 'logicBeat', query: 'mode=beat' }, { label: 'kenkenPractice', query: 'mode=practice' }],
    rooms: [{ label: 'logicRoom', create: () => prepareLogicRoom('kenken'), openMin: 2, play: 'mode=practice', fillAi: false }], useRoom: useKenKenRoom,
  },
  // 라이트업: 맵 뺏기 like 켄켄, plus practice at 7×7 · 10×10 · 14×14.
  lightup: {
    path: '/light-up', solo: true, ai: [{ label: 'logicNew', query: 'mode=challenge' }, { label: 'logicBeat', query: 'mode=beat' }, { label: 'lightupPractice', query: 'mode=practice' }],
    rooms: [{ label: 'logicRoom', create: () => prepareLogicRoom('lightup'), openMin: 2, play: 'mode=practice', fillAi: false }], useRoom: useLightUpRoom,
  },
  kakuro: {
    path: '/kakuro', solo: true, ai: [{ label: 'logicNew', query: 'mode=challenge' }, { label: 'logicBeat', query: 'mode=beat' }, { label: 'kakuroPractice', query: 'mode=practice' }],
    rooms: [{ label: 'logicRoom', create: () => prepareLogicRoom('kakuro'), openMin: 2, play: 'mode=practice', fillAi: false }], useRoom: useKakuroRoom,
  },
  hexslither: {
    path: '/hex-slitherlink', solo: true, ai: [{ label: 'logicNew', query: 'mode=challenge' }, { label: 'logicBeat', query: 'mode=beat' }, { label: 'hexslitherPractice', query: 'mode=practice' }],
    rooms: [{ label: 'logicRoom', create: () => prepareLogicRoom('hexslither'), openMin: 2, play: 'mode=practice', fillAi: false }], useRoom: useHexSlitherRoom,
  },
  starbattle: {
    path: '/star-battle', solo: true, ai: [{ label: 'logicNew', query: 'mode=challenge' }, { label: 'logicBeat', query: 'mode=beat' }, { label: 'starbattlePractice', query: 'mode=practice' }],
    rooms: [{ label: 'logicRoom', create: prepareStarBattleRoom, openMin: 2, play: 'mode=practice', fillAi: false }], useRoom: useStarBattleRoom,
  },
  masyu: {
    path: '/masyu', solo: true, ai: [{ label: 'logicNew', query: 'mode=challenge' }, { label: 'logicBeat', query: 'mode=beat' }, { label: 'masyuPractice', query: 'mode=practice' }],
    rooms: [{ label: 'logicRoom', create: prepareMasyuRoom, openMin: 2, play: 'mode=practice', fillAi: false }], useRoom: useMasyuRoom,
  },
  nonogram: {
    path: '/nonogram', solo: true, ai: [{ label: 'logicNew', query: 'mode=challenge' }, { label: 'logicBeat', query: 'mode=beat' }, { label: 'nonogramPractice', query: 'mode=practice' }],
    rooms: [{ label: 'logicRoom', create: prepareNonogramRoom, openMin: 2, play: 'mode=practice', fillAi: false }], useRoom: useNonogramRoom,
  },
  twoSidedPoker: { path: '/two-sided-poker', ai: [{ label: 'aiPlay' }], rooms: [{ label: 'roomTwo', create: prepareTwoSidedPokerRoom }], useRoom: useTwoSidedPokerRoom },
  monorail: { path: '/monorail', ai: [{ label: 'aiNormal', query: 'difficulty=normal' }, { label: 'aiHard', query: 'difficulty=hard' }], rooms: [{ label: 'roomTwo', create: prepareMonorailRoom }], useRoom: useMonorailRoom },
  flipOmok: { path: '/flip-omok', ai: [{ label: 'aiTwo' }], rooms: [{ label: 'roomTwo', create: prepareFlipOmokRoom }], useRoom: useFlipOmokRoom },
  nineMensMorris: { path: '/nine-mens-morris', ai: [{ label: 'aiTwo' }], rooms: [{ label: 'roomTwo', create: prepareMorrisRoom }], useRoom: useMorrisRoom },
  wallgo2: {
    path: '/wallgo-2',
    ai: [{ label: 'aiThree', query: 'mode=three' }, { label: 'aiTwo', query: 'mode=two' }],
    rooms: [{ label: 'roomTwo', create: () => prepareWallGo2Room('two'), play: 'mode=two' }, { label: 'roomThree', create: () => prepareWallGo2Room('three'), play: 'mode=three' }],
    useRoom: useWallGo2Room,
  },
  slitherlink: {
    path: '/slitherlink', solo: true, ai: [{ label: 'slitherNew', query: 'mode=challenge' }, { label: 'slitherRegion', query: 'mode=region' }, { label: 'slitherBeat', query: 'mode=beat' }, { label: 'slitherPractice', query: 'mode=practice' }],
    rooms: [{ label: 'slitherRoom', create: prepareSlitherRoom, openMin: 2, play: 'mode=practice', fillAi: false }], useRoom: useSlitherRoom,
  },
  gyulhap: {
    path: '/gyulhap', solo: true,
    ai: [{ label: 'gyulChallenge10', query: 'mode=challenge10' }, { label: 'gyulChallenge5', query: 'mode=challenge5' }, { label: 'gyulPractice', query: 'mode=practice' }],
    rooms: [{ label: 'gyulRoom', create: prepareGyulhapRoom, openMin: 2, play: 'mode=practice', fillAi: false }], useRoom: useGyulhapRoom,
  },
  indianPoker: { path: '/indian-poker', ai: [{ label: 'aiTwo' }], rooms: [{ label: 'roomTwo', create: prepareIndianPokerRoom }], useRoom: useIndianPokerRoom },
  hexagon: {
    path: '/hexagon', solo: true,
    ai: [{ label: 'hexSolo', query: 'mode=solo' }, { label: 'hexChallenge', query: 'mode=challenge' }],
    rooms: [{ label: 'hexRoom', create: prepareHexagonRoom, openMin: 2, play: 'mode=solo' }], useRoom: useHexagonRoom,
  },
  piggyBank: { path: '/piggy-bank', ai: [{ label: 'aiFour' }], rooms: [{ label: 'roomFour', create: preparePiggyRoom, openMin: 1 }], useRoom: usePiggyRoom },
  nemoCount: {
    path: '/nemo-count', solo: true,
    ai: [{ label: 'nemoChallenge', query: 'mode=challenge' }, { label: 'nemoPractice', query: 'mode=practice' }, { label: 'nemoTutorial', query: 'mode=tutorial' }],
    rooms: [{ label: 'nemoRoom', create: prepareNemoRoom, openMin: 2, play: 'mode=practice' }], useRoom: useNemoRoom,
  },
  blackWhite: { path: '/black-white', ai: [{ label: 'aiTwo' }], rooms: [{ label: 'roomTwo', create: prepareBlackWhiteRoom }], useRoom: useBlackWhiteRoom },
  blackWhite2: { path: '/black-white-2', ai: [{ label: 'aiTwo' }], rooms: [{ label: 'roomTwo', create: prepareBlackWhite2Room }], useRoom: useBlackWhite2Room },
  laserJanggi: { path: '/laser-janggi', ai: [{ label: 'aiPlay' }], rooms: [{ label: 'roomCreate', create: prepareLaserJanggiRoom }], useRoom: useLaserJanggiRoom },
  blindGomoku: { path: '/blind-gomoku', ai: [{ label: 'aiTwo' }], rooms: [{ label: 'roomTwo', create: prepareBlindGomokuRoom }], useRoom: useBlindGomokuRoom },
  wallgo: {
    path: '/wallgo',
    ai: [{ label: 'aiThree', query: 'mode=three' }, { label: 'aiTwo', query: 'mode=two' }],
    rooms: [{ label: 'roomTwo', create: () => prepareHostedRoom('two'), play: 'mode=two' }, { label: 'roomThree', create: () => prepareHostedRoom('three'), play: 'mode=three' }],
    useRoom: useWallGoRoom,
  },
  heavy13: { path: '/heavy13', ai: [{ label: 'aiPlay' }], rooms: [{ label: 'roomCreate', create: prepareHeavy13Room, openMin: 1 }], useRoom: useHeavy13Room },
  janggi: { path: '/janggi', ai: [{ label: 'aiPlay' }], rooms: [{ label: 'roomCreate', create: prepareJanggiRoom }], useRoom: useJanggiRoom },
  russianRoulette: { path: '/russian-roulette', ai: [{ label: 'aiPlay' }], rooms: [{ label: 'roomCreate', create: prepareRussianRouletteRoom, openMin: 1 }], useRoom: useRussianRouletteRoom },
  russianJanggi: { path: '/russian-janggi', ai: [{ label: 'aiPlay' }], rooms: [{ label: 'roomCreate', create: prepareRussianJanggiRoom }], useRoom: useRussianJanggiRoom },
  sudoku: { path: '/play', solo: true, ai: [{ label: 'soloPlay' }], rooms: [] },
};

/** Where an open room is played from: the game page in solo play with the waiting room open. */
/** The room page of a room kind: `${game path}/room/${code}` unless the kind has its own path. */
export const roomHref = (game: GameId, variant: number, code: string) => `${GAME_MODES[game].rooms[variant]?.path ?? `${GAME_MODES[game].path}/room`}/${code}`;

export function openRoomHref(game: GameId, code: string, variant: number) {
  const modes = GAME_MODES[game];
  const play = modes.rooms[variant]?.play ?? modes.ai[0]?.query;
  return `${modes.path}?${play ? `${play}&` : ''}open=${code}&v=${variant}#play`;
}
