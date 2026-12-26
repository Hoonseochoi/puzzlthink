// Registry of the 게임 이론 (game theory) section: /[locale]/game-theory and /[locale]/game-theory/<slug>.
// Add an article = one file in ./articles plus one line in ARTICLES (hub order within a category follows this list).
// Server-only: never import from a client component.
// Scheduled articles (publishAt) sit in the list but every lookup below filters them by the clock, read per call.
import { contentNow, isPublished } from '@/lib/publishAt';
import type { GTArticle, GTCategory, GTLocale } from './types';
import nashEquilibrium from './articles/nash-equilibrium';
import prisonersDilemma from './articles/prisoners-dilemma';
import titForTat from './articles/tit-for-tat';
import blotto from './articles/colonel-blotto';
import bluffing from './articles/bluffing';
import minimaxMixed from './articles/minimax-mixed-strategy';
import chicken from './articles/chicken-game';
import stagHunt from './articles/stag-hunt';
import publicGoods from './articles/public-goods';
import ultimatum from './articles/ultimatum-game';
import auctions from './articles/auctions';
import voting from './articles/voting-coalitions';
import backward from './articles/backward-induction';
import commitment from './articles/commitment-threats';
import signaling from './articles/signaling-cheap-talk';
import tournaments from './articles/tournament-incentives';
import dominantStrategy from './articles/dominant-strategy';
import zeroSum from './articles/zero-sum';
import hiddenWordSearch from './articles/hidden-word-search';
import hiddenWordLiarSurvival from './articles/hidden-word-liar-survival';
import choiceHoldemSplit from './articles/choice-holdem-split';
import goldSilverBronzeBids from './articles/gold-silver-bronze-bids';
import solvingBlackWhite from './articles/solving-black-white';
import timeAuctionEquilibrium from './articles/time-auction-equilibrium';
import indianPokerEquilibrium from './articles/indian-poker-equilibrium';
import russianRouletteOdds from './articles/russian-roulette-odds';
import lightUpNpComplete from './articles/light-up-np-complete';
import kakuroSumPartitions from './articles/kakuro-sum-partitions';
import kenkenPropagation from './articles/kenken-constraint-propagation';
import hitoriNurikabeConnectivity from './articles/hitori-nurikabe-connectivity';
import slitherlinkInsideOutside from './articles/slitherlink-inside-outside';
import threeStoryOmokLines from './articles/three-story-omok-lines';
// Scheduled (publishAt, 00:00 KST): hidden everywhere until their day.
import merge2048Nature from './articles/merge2048-nature';
import aiPersonasStyle from './articles/ai-personas-style';
// 서바이벌 예능 칼럼 (장동민 게임 · 놀이전쟁), scheduled three days apart.
import jangDongMinGamePreview from './articles/jang-dong-min-game-preview';
import noriWarPreview from './articles/nori-war-preview';
import jangDongMinGamesToPlay from './articles/jang-dong-min-games-to-play';
import jangDongMinStrategy from './articles/jang-dong-min-strategy';
import survivalWinnersCommonTraits from './articles/survival-winners-common-traits';
import puzzleTowerFloors from './articles/puzzle-tower-floors';
// 운과 확률: 3개의 문 and the probability around it (real records, odds table, Monty Hall, luck, lucky icons).
import threeDoorsRealRuns from './articles/three-doors-real-runs';
import threeDoorsOdds from './articles/three-doors-odds';
import montyHall from './articles/monty-hall-problem';
import whatIsLuck from './articles/what-is-luck';
import threeDoorsLuckyIcons from './articles/three-doors-lucky-icons';

export const GT_PATH = '/game-theory';
export const gtLocale = (locale: string): GTLocale => (locale === 'en' ? 'en' : 'ko');
export const articlePath = (slug: string) => `${GT_PATH}/${slug}`;

const ARTICLES: GTArticle[] = [
  // 서바이벌 예능 칼럼: newest first once live
  survivalWinnersCommonTraits, // 2026-12-30
  jangDongMinStrategy, // 2026-12-27
  jangDongMinGamesToPlay, // 2026-12-24
  noriWarPreview, // 2026-12-21
  jangDongMinGamePreview, // 2026-12-18
  // 운과 확률: 3개의 문 series. The real records (2026-12-27), then exact math only (2026-12-18)
  threeDoorsRealRuns,
  threeDoorsOdds, montyHall, whatIsLuck, threeDoorsLuckyIcons,
  // 퍼즐의 게임이론: data-backed, one game each (data from scripts/game-theory/*.ts → ./data)
  puzzleTowerFloors, // 2026-12-18
  // 2026-12-17: the new logic puzzles and 3층 오목, measured on generated boards and AI self-play (no player data)
  lightUpNpComplete, kakuroSumPartitions, kenkenPropagation, hitoriNurikabeConnectivity, slitherlinkInsideOutside, threeStoryOmokLines,
  hiddenWordSearch, hiddenWordLiarSurvival, choiceHoldemSplit, goldSilverBronzeBids,
  aiPersonasStyle, // 2026-12-14
  merge2048Nature, // 2026-12-10
  // … and solved or approximated with a committed solver (CFR+, closed-form equilibria, engine simulations)
  solvingBlackWhite, timeAuctionEquilibrium, indianPokerEquilibrium, russianRouletteOdds,
  nashEquilibrium, dominantStrategy, zeroSum, minimaxMixed,
  prisonersDilemma, titForTat, chicken, stagHunt, publicGoods, ultimatum,
  bluffing, signaling,
  blotto, auctions,
  voting, tournaments,
  backward, commitment,
];

/** Articles live at `now` (default: the current time, read per call — never cache the result at module level). */
export const gtArticles = (now: number = contentNow()): GTArticle[] => ARTICLES.filter((a) => isPublished(a, now));

export const articleBySlug = (slug: string, now: number = contentNow()) => gtArticles(now).find((a) => a.slug === slug) ?? null;

export const CATEGORIES: { id: GTCategory; ko: { title: string; lead: string }; en: { title: string; lead: string } }[] = [
  { id: 'puzzles',
    ko: { title: '퍼즐의 게임이론', lead: 'PUZZLTHINK에서 실제로 둔 판과 직접 풀어 본 판을 세어, 이론이 예측한 것과 실제로 일어난 일을 나란히 놓아 봤어요.' },
    en: { title: 'Game theory in our puzzles', lead: 'We counted real games played on PUZZLTHINK and boards we solved ourselves, and set what the theory predicts next to what actually happened.' } },
  { id: 'luck',
    ko: { title: '운과 확률', lead: '3개의 문처럼 운으로만 정해지는 게임을 숫자로 읽어요. 확률표, 몬티홀 문제, 도박사의 오류, 기하분포. 모든 숫자는 직접 계산했어요.' },
    en: { title: 'Luck and probability', lead: 'Games decided by luck alone, like Three Doors, read in numbers: odds tables, the Monty Hall problem, the gambler’s fallacy and the geometric distribution. Every number is worked out here.' } },
  { id: 'shows',
    ko: { title: '서바이벌 예능 칼럼', lead: '방송 속 두뇌 게임과 그 게임을 이긴 사람들을 게임 이론으로 읽어요. 방송사와 관계없는 PUZZLTHINK의 비공식 칼럼이에요.' },
    en: { title: 'Survival-show columns', lead: 'Brain games on TV, and the people who won them, read through game theory. Unofficial columns by PUZZLTHINK, unconnected to any broadcaster.' } },
  { id: 'basics',
    ko: { title: '기초 개념', lead: '균형, 우월 전략, 제로섬, 혼합 전략. 나머지 글을 읽기 위한 공통 언어예요.' },
    en: { title: 'Foundations', lead: 'Equilibrium, dominance, zero-sum games and mixed strategies: the shared vocabulary for everything else.' } },
  { id: 'cooperation',
    ko: { title: '협력과 배신', lead: '모두에게 좋은 길이 있는데도 왜 그 길로 가기 어려운지, 그리고 어떻게 하면 가능해지는지.' },
    en: { title: 'Cooperation and betrayal', lead: 'Why the road that is good for everyone is so hard to take, and what makes it possible.' } },
  { id: 'information',
    ko: { title: '베팅, 블러핑, 정보', lead: '내가 모르는 것과 상대가 모르는 것이 게임을 어떻게 바꾸는지.' },
    en: { title: 'Betting, bluffing and information', lead: 'How what you do not know, and what the other side does not know, changes the game.' } },
  { id: 'allocation',
    ko: { title: '자원 배분과 경매', lead: '한정된 점수와 칩을 어디에, 얼마나 걸 것인가.' },
    en: { title: 'Allocation and auctions', lead: 'Where to put a limited budget of points or chips, and how much.' } },
  { id: 'coalitions',
    ko: { title: '투표, 연합, 순위', lead: '셋 이상이 모이면 생기는 일: 편 가르기, 킹메이커, 꼴찌 피하기.' },
    en: { title: 'Voting, coalitions and rank', lead: 'What happens with three or more players: alliances, kingmakers and avoiding last place.' } },
  { id: 'sequence',
    ko: { title: '순서, 약속, 위협', lead: '끝에서부터 거꾸로 읽기, 그리고 말이 믿을 만해지는 조건.' },
    en: { title: 'Order, promises and threats', lead: 'Reading the game backwards from the end, and what makes words believable.' } },
];
