// 게임 찾기 (the home header): every game under its Korean and its English name, whichever language the page is in. A page
// carries one language's messages only, so both names live here; loaded with the search screen, not with the page.
import type { GameId } from './gameCatalog';

/** [Korean, English, other words people type]. The first two follow Common.<id> in src/messages. */
export const GAME_NAMES: Record<GameId, readonly [ko: string, en: string, also?: string]> = {
  paintIt: ['Paint it', 'Paint it', '페인트 잇 은하 색칠 퍼즐 색칠하기 물감 칠하기 paint puzzle galaxy color'],
  fogSlither: ['안개 슬리더', 'Fog Slither'],
  puzzleSnug: ['퍼즐 스너그', 'Puzzle Snug'],
  parking: ['오늘의 주차장', 'Today’s Parking Lot', '주차 car'],
  slitherlink: ['슬리더링크', 'Slitherlink', '슬링크 slither'],
  threeDoors: ['3개의 문', 'Three Doors', 'three doors 세개의 문'],
  hiddenWordPlus: ['히든 워드 확장판', 'Hidden Word: Expansion', 'hidden word plus'],
  puzzleStage: ['퍼즐스테이지', 'PUZZLSTAGE', '퍼즐 스테이지 puzzle stage puzzlestage 리듬게임 리듬 게임 음악게임 음악 게임 오투잼 노래 음게 rhythm game music game'],
  oxQuiz: ['OX:실력과운', 'OX: Skill & Luck', 'ox퀴즈 오엑스 실력과 운 스피드퀴즈 상식 퀴즈 잡학 trivia true false'],
  puzzleHalf: ['퍼즐하프', 'Puzzle Half', '퍼즐 하프 반반 자르기 50대50 half cut'],
  puzzleCube: ['퍼즐띵크 큐브', 'Puzzlthink Cube', '루빅 rubik 오늘의 큐브'],
  starbattle: ['스타배틀', 'Star Battle', '별 배틀'],
  nonogram: ['노노그램', 'Nonogram', '네모로직 네모네모 picross'],
  colorlink: ['컬러 잇기', 'Color Link'],
  hiddenWord: ['히든 워드', 'Hidden Word'],
  wallgo2: ['벽바둑 II', 'Wall Go II', '월고 wall go 2'],
  colorLinkDuel: ['컬러 링크', 'Color Link Duel'],
  onestroke: ['한붓길', 'One Stroke', '한붓그리기'],
  janggi: ['십이장기', '12 Janggi', '12장기 twelve janggi'],
  hitStay: ['Hit,Stay', 'Hit,Stay', '힛스테이'],
  hexslither: ['육각 슬리더링크', 'Hex Slitherlink'],
  wallgo: ['벽바둑', 'Wall Go', '월고'],
  heavy13: ['무거운 13', 'Heavy 13', 'heavy thirteen 무거운13'],
  pointOmok: ['포인트 오목', 'Point Gomoku', '고모쿠'],
  lightup: ['라이트업', 'Light Up (Akari)', '아카리 akari'],
  choiceHoldem: ['초이스 홀덤', 'Choice Hold\'em'],
  equationSignal: ['수식 신호등', 'Equation Traffic Light'],
  russianJanggi: ['러시아장기', 'Russian Janggi'],
  indianPoker: ['인디언 포커', 'Indian Poker', 'indian holdem'],
  gyulhap: ['결합', 'Gyul! Hap!'],
  equationTower: ['수식의 탑', 'Tower of Equations'],
  blackWhite: ['흑과 백', 'Black & White', '흑백'],
  propositionGo: ['명제 바둑', 'Proposition Go'],
  blindGomoku: ['블라인드 오목', 'Blind Gomoku', '블라인드 고모쿠'],
  sniperHoldem: ['스나이퍼 홀덤', 'Sniper Hold\'em'],
  gradation: ['그라데이션', 'Gradation'],
  threeStoryOmok: ['3층 오목', 'Three-Story Omok', '삼층 오목'],
  missingStudy: ['사라진 퍼즐 작가의 서재', 'Missing Puzzler', '퍼즐 크라임 puzzle crime 방탈출'],
  twoSidedPoker: ['양면포커', 'Two-Sided Poker'],
  mysterySign: ['미스터리 사인', 'Mystery Sign', '수식'],
  monorail: ['모노레일', 'Monorail'],
  sudoku: ['스도쿠', 'Sudoku', '숫자 퍼즐'],
  goldSilverBronze: ['금은동', 'Gold Silver Bronze', 'gsb'],
  nemoCount: ['네모 세기', 'Count the Rectangles'],
  blockstack: ['블록쌓기', 'Block Stack'],
  blackWhite2: ['흑과 백 II', 'Black & White II'],
  flipOmok: ['뒤집기 오목', 'Flip Omok', '오목 gomoku'],
  kakuro: ['카쿠로', 'Kakuro', '가쿠로 cross sums'],
  cardJanggi: ['카드 장기', 'Card Janggi'],
  nurikabe: ['누리카베(섬 만들기)', 'Nurikabe', '섬 만들기'],
  merge2048: ['2048', '2048', '이공사팔'],
  hitori: ['히토리', 'Hitori'],
  hiddenWordLiar: ['히든 워드: 라이어', 'Hidden Word: Liar'],
  binairo: ['비나이로', 'Binairo', 'takuzu'],
  timeAuction: ['시간 경매', 'Time Auction'],
  russianRoulette: ['러시안 룰렛', 'Russian Roulette'],
  nineMensMorris: ['나인 멘스 모리스', 'Nine Men\'s Morris'],
  kenken: ['켄켄', 'KenKen'],
  laserJanggi: ['레이저 장기', 'Laser Janggi'],
  masyu: ['마슈', 'Masyu'],
  fourThree: ['4인 3목', '4 Player 3 In a Row', '사인삼목'],
  magicswap: ['마방진 스왑', 'Magic Square Swap'],
  hexagon: ['헥사곤', 'Hexagon'],
  mineOblivion: ['망각의 지뢰', 'Mine of Oblivion'],
  piggyBank: ['돼지 저금통', 'Piggy Bank'],
};

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
/** '슬리더링크' → 'ㅅㄹㄷㄹㅋ', so typing first consonants finds a game. */
const initials = (s: string) => [...s].map((c) => { const n = c.charCodeAt(0) - 0xac00; return n >= 0 && n < 11172 ? CHO[Math.floor(n / 588)] : c; }).join('');
const plain = (s: string) => s.toLowerCase().normalize('NFC').replace(/[\s·:,.'’()\-!]/g, '');

/** How well a name answers what was typed: 0 no, higher is better (starts with it, holds it, first consonants, other words). */
export function matchName(typed: string, names: readonly [string, string, string?]): number {
  const q = plain(typed);
  if (!q) return 0;
  const [ko, en, also = ''] = names;
  const both = [plain(ko), plain(en)];
  if (both.some((n) => n.startsWith(q))) return 4;
  if (both.some((n) => n.includes(q))) return 3;
  if (/^[ㄱ-ㅎ]+$/.test(q) && plain(initials(ko)).includes(q)) return 2;
  return plain(also).includes(q) ? 1 : 0;
}
