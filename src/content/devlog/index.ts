// Registry of 개발 노트 articles. Order inside a category is the hub's display order.
// Server-only: never import this from a client component.
// Scheduled articles (publishAt) are in ARTICLES but every lookup below filters them by the clock, read per call.
import { contentNow, isPublished } from '@/lib/publishAt';
import type { DevlogArticle, DevlogCategory, DevlogLocale } from './types';
import aiWallgo from './ai-wallgo';
import aiTwelveJanggi from './ai-twelve-janggi';
import aiRussianJanggi from './ai-russian-janggi';
import aiBlindGomoku from './ai-blind-gomoku';
import aiColorLinkDuel from './ai-color-link-duel';
import aiHitStay from './ai-hit-stay';
import aiIndianPoker from './ai-indian-poker';
import aiBlackWhite from './ai-black-white';
import aiDifficultyTuning from './ai-difficulty-tuning';
import aiHiddenInfo from './ai-hidden-info';
import sysIcons from './sys-icons';
import sysHallOfFame from './sys-hall-of-fame';
import sysRooms from './sys-rooms';
import sysLoungeSupport from './sys-lounge-support';
import sysInfra from './sys-infra';
import sysLogicChallenges from './sys-logic-challenges';
import storyTimeline from './story-timeline';
// making-region-war-trace is held until the 1st 대항전 season ends (2026-12-07 00:00 KST): its replay draws the
// full answer of a cell still open in that season. Add it back (import + ARTICLES) after the season is finalized.
import makingSlitherPatterns from './making-slitherlink-patterns';
// Scheduled (publishAt, 00:00 KST): hidden everywhere until their day.
import slitherlinkClock from './slitherlink-clock';
import magicSquareSwaps from './magic-square-swaps';
import practiceCurves from './practice-curves';
import oneStrokeHamiltonian from './one-stroke-hamiltonian';
import provingSlitherPatterns from './proving-slitherlink-patterns';
import whenToCallGyul from './when-to-call-gyul';
import countingBinairoGrids from './counting-binairo-grids';
import lineLogicNonograms from './line-logic-nonograms';
import makingHiddenWordVectors from './making-hidden-word-vectors';
import makingHellAi from './making-hell-ai';
import makingPlayTogether from './making-play-together';
import makingFogSlither from './making-fog-slither';
import makingLightupKakuro from './making-lightup-kakuro';
import makingThreeMapPuzzles from './making-three-map-puzzles';
import makingHexSlitherlink from './making-hex-slitherlink';
import fixingMapStealClock from './fixing-map-steal-clock';
import makingPuzzleTower from './making-puzzle-tower';
// 고수들의 비법 (category 'players'): the hub post first, then one post per player (order of PLAYER_COLUMNS).
import mastersHub from './masters-secrets';
import rankerGuat from './ranker-guat';
import rankerPanda from './ranker-simsimhan-panda95';
import rankerGoguma from './ranker-goguma';
import rankerGeobuk from './ranker-geobuktokki';
import rankerHamster from './ranker-hamster29';
import rankerXogh from './ranker-xogh';
import rankerJorilli from './ranker-jorilli';
import rankerBaksudal from './ranker-baksudal';
import rankerKiller from './ranker-killer';
import rankerDd from './ranker-dd';
import killerTower100 from './killer-tower-100';
import munaTower100 from './muna-tower-100';
import s00nTower100 from './s0-0n-tower-100';
import daramjwi17Tower100 from './daramjwi17-tower-100';
import hkrCloneTower100 from './hkr-clone-tower-100';
import candinableTower100 from './candinable-tower-100';
import caramelTower100 from './caramel-tower-100';
import whyWeLose from './why-we-lose';
import loseWallgo from './lose-wallgo';
import loseWallgo2 from './lose-wallgo-2';
import loseSlitherlink from './lose-slitherlink';
import loseHexSlitherlink from './lose-hex-slitherlink';
import loseFogSlither from './lose-fog-slither';
import loseStarBattle from './lose-star-battle';
import loseNonogram from './lose-nonogram';
import lose12Janggi from './lose-12-janggi';

const ARTICLES: DevlogArticle[] = [
  caramelTower100, // 2027-01-02
  candinableTower100, // 2026-12-31
  hkrCloneTower100, // 2026-12-31
  daramjwi17Tower100, // 2026-12-29
  s00nTower100, // 2026-12-29
  munaTower100, // 2026-12-27
  whyWeLose, loseWallgo, loseWallgo2, loseSlitherlink, loseHexSlitherlink, loseFogSlither, loseStarBattle, loseNonogram, lose12Janggi,
  mastersHub, // 2026-12-20
  killerTower100, // 2026-12-21
  rankerDd, // 2026-12-21
  rankerGuat,
  rankerPanda,
  rankerGoguma,
  rankerGeobuk,
  rankerHamster,
  rankerXogh,
  rankerJorilli,
  rankerKiller,
  rankerBaksudal,
  fixingMapStealClock, // 2026-12-21
  makingHexSlitherlink, // 2026-12-20
  makingThreeMapPuzzles, // 2026-12-19
  makingPuzzleTower, // 2026-12-18
  oneStrokeHamiltonian, // 2026-12-18
  makingLightupKakuro, // 2026-12-17
  makingFogSlither, // 2026-12-16
  practiceCurves, // 2026-12-16
  magicSquareSwaps, // 2026-12-12
  slitherlinkClock, // 2026-12-08
  whenToCallGyul,
  countingBinairoGrids,
  lineLogicNonograms,
  provingSlitherPatterns,
  makingSlitherPatterns,
  makingHiddenWordVectors,
  makingHellAi,
  makingPlayTogether,
  aiWallgo,
  aiTwelveJanggi,
  aiRussianJanggi,
  aiBlindGomoku,
  aiColorLinkDuel,
  aiHitStay,
  aiIndianPoker,
  aiBlackWhite,
  aiHiddenInfo,
  aiDifficultyTuning,
  sysHallOfFame,
  sysIcons,
  sysRooms,
  sysLogicChallenges,
  sysLoungeSupport,
  sysInfra,
  storyTimeline,
];

/** Articles live at `now` (default: the current time, read per call — never cache the result at module level). */
export const devlogArticles = (now: number = contentNow()): DevlogArticle[] => ARTICLES.filter((a) => isPublished(a, now));

export const devlogLocale = (locale: string): DevlogLocale => (locale === 'en' ? 'en' : 'ko');
export const devlogPath = (slug: string) => `/devlog/${slug}`;
export const devlogBySlug = (slug: string, now: number = contentNow()) => devlogArticles(now).find((a) => a.slug === slug);

export const DEVLOG_CATEGORIES: { id: DevlogCategory; ko: string; en: string; koLead: string; enLead: string }[] = [
  { id: 'making', ko: '개발 이야기', en: 'Making of', koLead: '게임을 만들고 운영하면서 생긴 일을 실제 플레이 기록으로 따라가 본 글. 조금 수학적이에요.', enLead: 'Stories from building and running the games, followed through real play data — with a little maths.' },
  { id: 'ai', ko: 'AI 상대 만들기', en: 'Building the AI opponents', koLead: '난이도마다 AI가 수를 고르는 방법, 매우 어려움(헬모드) AI의 탐색, 그리고 사람이 파고들 수 있는 틈.', enLead: 'How each difficulty picks a move, how the Very Hard (hell) AIs search, and the gaps a human can use.' },
  { id: 'systems', ko: '사이트의 장치들', en: 'Site systems', koLead: '아이콘과 배지, 명예의 전당, 오픈 대전, 라운지 같은 게임 밖의 장치가 만들어진 과정.', enLead: 'How the things around the games were built: icons and badges, the Hall of Fame, open matches, the lounge.' },
  { id: 'players', ko: '고수들의 비법', en: "Masters' secrets", koLead: '순위표 맨 위 플레이어들의 실제 수 순서와 시간, 대국 복기를 따라가 공략으로 정리했어요. KEY마다 따라 해 보기가 있어요.', enLead: "Top-ranked players' real move order, timing and match replays, turned into playbooks. Every KEY comes with a drill." },
  { id: 'losing', ko: '왜 질까', en: 'Why we lose', koLead: '게임마다 사람들이 지는 자리를 플레이 기록과 모의 대국으로 찾아 판 위에 그렸어요. 두기 전에 볼 체크리스트가 있어요.', enLead: 'Where players go wrong in each game, found in play records and simulation and drawn on the board, with a checklist to use before you move.' },
  { id: 'story', ko: '사이트 이야기', en: 'The site story', koLead: '커밋 기록으로 다시 짚어 본 PUZZLTHINK의 열흘.', enLead: "PUZZLTHINK's first days, retold from the commit history." },
];

/** Every article of a category, in registry order. */
export const devlogByCategory = (category: DevlogCategory, now: number = contentNow()) => devlogArticles(now).filter((a) => a.category === category);

/** Other articles about the same games (then the same category), for the "read next" list. */
export function relatedDevlog(article: DevlogArticle, limit = 3, now: number = contentNow()) {
  const live = devlogArticles(now);
  const sameGame = live.filter((a) => a !== article && a.games.some((g) => article.games.includes(g)));
  const sameCategory = live.filter((a) => a !== article && a.category === article.category && !sameGame.includes(a));
  return [...sameGame, ...sameCategory].slice(0, limit);
}

/** The dev note about one game, if there is one (AI articles first), for links from elsewhere. */
export const devlogForGame = (game: DevlogArticle['games'][number], now: number = contentNow()) => {
  const live = devlogArticles(now);
  return live.find((a) => a.category === 'ai' && a.games.includes(game)) ?? live.find((a) => a.games.includes(game));
};
