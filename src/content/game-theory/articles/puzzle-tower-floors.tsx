// 퍼즐의 탑 층별 구성: the five bands, which games appear where, the boss and challenge floors, the rewards, and how to
// climb. Every floor fact (floor numbers, games, sizes, levels, limits, challenges, counts) is generated from FLOORS
// (src/lib/puzzleTower/floors.ts) when the module loads, so a retuned table updates the article by itself; only the
// hand-written lines describe each band in general terms. No player data.
import type { GTArticle, GTBlock, GTSection } from '../types';
import type { GameId } from '@/lib/gameCatalog';
import TowerFloorMap from '@/components/puzzleTower/TowerFloorMap';
import { BORDER_FLOORS, FLOORS, GAME_ROUTE, ICON_FLOORS, NAME_KEY, bandOf, isPoolGame, type TowerBand, type TowerChallenge, type TowerFloor, shownLimitSec } from '@/lib/puzzleTower/floors';
import { BAND_NAME, challengeText, clockText, floorSpec } from '@/lib/puzzleTower/floorText';
import { towerGameName } from '@/content/puzzle-tower';

type Loc = 'ko' | 'en';
const SLUG = 'puzzle-tower-floors';
const DEVLOG = '/devlog/making-puzzle-tower';

const nm = towerGameName;
const BANDS: TowerBand[] = ['base', 'normal', 'hard', 'expert', 'hell'];

// ── facts from the floor table ─────────────────────────────────────────────────────────────────────────────────
const inBand = (b: TowerBand) => FLOORS.filter((f) => bandOf(f.floor) === b);
const span = (b: TowerBand) => { const fs = inBand(b); return [fs[0].floor, fs[fs.length - 1].floor] as const; };
const unique = <T,>(xs: T[]) => [...new Set(xs)];
/** "a, b and c" / "a, b, c". */
const join = (xs: string[], loc: Loc) => (loc === 'en' && xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}` : xs.join(', '));
/** A floor's size or level; the expansion's level is its name already. */
const spec = (f: TowerFloor, loc: Loc) => (f.game === 'hidden_word_plus' ? '' : floorSpec(f, loc === 'en'));
const isAi = (f: TowerFloor) => floorSpec(f, false).endsWith('AI');
const LEVELS = ['easy', 'normal', 'hard', 'hell'];
const sized = (f: TowerFloor) => isPoolGame(f.game) || f.game === 'fog_slither';
/** "7×7 슬리더링크 · 3분 안에" / "Slitherlink (Hard AI) · 12 min limit". */
function line(f: TowerFloor, loc: Loc) {
  const en = loc === 'en', s = spec(f, loc), name = nm(f.game, loc);
  const head = f.size ? `${s} ${name}` : s ? `${name} (${s})` : name;
  const ch = challengeText(f.challenge, f.limitSec, en);
  return `${head} · ${ch ?? (en ? `${clockText(shownLimitSec(f), true)} limit` : `제한 ${clockText(shownLimitSec(f), false)}`)}`;
}
const at = (f: TowerFloor, loc: Loc) => (loc === 'en' ? `**Floor ${f.floor}**: ${line(f, loc)}` : `**${f.floor}층**: ${line(f, loc)}`);

/** Floors per game, most first (ties: the game that appears lower in the tower). */
const BY_GAME = unique(FLOORS.map((f) => f.game))
  .map((g) => ({ game: g, floors: FLOORS.filter((f) => f.game === g).map((f) => f.floor) }))
  .sort((a, b) => b.floors.length - a.floors.length || a.floors[0] - b.floors[0]);
const ONCE = BY_GAME.filter((x) => x.floors.length === 1);
const BOSSES = FLOORS.filter((f) => f.boss);
const withChallenge = (kind: TowerChallenge['kind']) => FLOORS.filter((f) => f.challenge?.kind === kind);
const MARGINS = unique(withChallenge('margin').map((f) => (f.challenge?.kind === 'margin' ? f.challenge.points : 0)));
const TOP = FLOORS[FLOORS.length - 1];

/** The biggest board of each sized game in a band (or the whole tower): "15×15 노노그램". */
const biggest = (fs: readonly TowerFloor[], loc: Loc) => unique(fs.filter(sized).map((f) => f.game))
  .map((g) => fs.filter((f) => f.game === g).reduce((a, b) => ((b.size ?? 0) > (a.size ?? 0) ? b : a)))
  .sort((a, b) => (b.size ?? 0) - (a.size ?? 0))
  .map((f) => `${spec(f, loc)} ${nm(f.game, loc)}`);

/** The table of a band's floors. */
function floorTable(b: TowerBand, loc: Loc): GTBlock {
  const en = loc === 'en';
  return {
    type: 'table',
    head: en ? ['Floor', 'Game', 'Size / AI', 'Time', 'Challenge'] : ['층', '게임', '판·AI', '제한 시간', '도전 과제'],
    rows: inBand(b).map((f) => [
      `${f.floor}${f.boss ? (en ? ' · boss' : ' · 보스') : ''}`,
      nm(f.game, loc),
      spec(f, loc) || '—',
      clockText(shownLimitSec(f), en),
      challengeText(f.challenge, f.limitSec, en) ?? '—',
    ]),
    caption: en ? `Floors ${span(b)[0]}–${span(b)[1]} (${BAND_NAME.en[b]})` : `${span(b)[0]}–${span(b)[1]}층 (${BAND_NAME.ko[b]})`,
  };
}

/** Generated facts about a band: its games, the games new in it, its AI levels, its biggest boards, its challenges. */
function facts(b: TowerBand, loc: Loc): string[] {
  const en = loc === 'en', fs = inBand(b), [lo, hi] = span(b);
  const games = unique(fs.map((f) => f.game));
  const debut = games.filter((g) => FLOORS.find((f) => f.game === g)!.floor >= lo);
  const levels = unique(fs.filter(isAi).sort((a, b) => LEVELS.indexOf(a.level ?? '') - LEVELS.indexOf(b.level ?? '')).map((f) => spec(f, loc)));
  const big = biggest(fs, loc);
  const ch = fs.filter((f) => f.challenge);
  return [
    en ? `**${fs.length} floors** (${lo}–${hi}), **${games.length} games**: ${join(games.map((g) => nm(g, loc)), loc)}.`
      : `**${fs.length}개 층** (${lo}–${hi}층), **${games.length}가지 게임**: ${join(games.map((g) => nm(g, loc)), loc)}.`,
    ...(debut.length && lo > 1 ? [en ? `New here: ${join(debut.map((g) => nm(g, loc)), loc)}.` : `여기서 처음 나오는 게임: ${join(debut.map((g) => nm(g, loc)), loc)}.`] : []),
    ...(levels.length ? [en ? `AI levels: ${join(levels, loc)}.` : `AI 난이도: ${join(levels, loc)}.`] : []),
    ...(big.length ? [en ? `Biggest boards: ${join(big.slice(0, 5), loc)}.` : `가장 큰 판: ${join(big.slice(0, 5), loc)}.`] : []),
    ...(ch.length ? [en ? `Challenge floors: ${ch.map((f) => `${f.floor} (${challengeText(f.challenge, f.limitSec, true)})`).join(', ')}.`
      : `도전 과제 층: ${ch.map((f) => `${f.floor}층 (${challengeText(f.challenge, f.limitSec, false)})`).join(', ')}.`] : []),
  ];
}

// ── hand-written copy per band ────────────────────────────────────────────────────────────────────────────────
type BandCopy = { title: string; lead: string; text: string; tips: string[] };
const BAND_COPY: Record<Loc, Record<TowerBand, BandCopy>> = {
  ko: {
    base: {
      title: '기초', lead: '탑의 입구예요. 작은 판과 순한 AI로 탑에 나오는 게임을 한 번씩 맛봐요.',
      text: '첫 구간은 연습에 가까워요. 판은 작고 AI는 순하고 제한 시간도 넉넉해요. 대신 탑에서 자주 만날 게임들이 여기서 한 번씩 나와요. 낯선 게임이 있다면 여기서 알아 두는 게 좋아요.',
      tips: [
        '처음 보는 게임은 탑에 오르기 전에 그 게임 페이지에서 한두 판 해 보세요. **도전 시작**을 누르면 바로 시계가 돌아요.',
        'AI 게임도 시간 안에 이겨야 넘어가요. 제한 시간이 끝날 때까지 결판이 나지 않으면 실패예요.',
        '이 구간의 보스 층에는 첫 시간 제한 과제가 붙어 있어요. 작은 판이라도 머뭇거리면 시간이 모자라요.',
      ],
    },
    normal: {
      title: '보통', lead: '판이 커지고, 안개 슬리더와 히든 워드 확장판처럼 한 판이 긴 게임이 들어와요.',
      text: '이 구간부터 판 크기가 한 단계 올라가고 도전 과제가 자주 붙어요. 처음으로 **실수 없이** 층이 나오고, 시간 제한 층도 늘어요. 숫자를 숨긴 안개 슬리더도 여기서 처음 만나요.',
      tips: [
        '실수 없이 층은 확실한 수만 두는 연습이 돼요. 찍어서 맞히는 버릇이 있다면 여기서 고쳐 두세요. 위로 갈수록 이 과제가 더 자주 나와요.',
        '안개 슬리더 층에서는 새벽바람(힌트)을 쓰면 인정되지 않아요. 안개는 확정한 변 주변만 걷히니, 안쪽 변부터 두면 더 많이 보여요.',
        '히든 워드와 확장판은 한 판이 길어요. 제한 시간이 넉넉한 대신, 중간에 나가면 그 층은 실패예요.',
      ],
    },
    hard: {
      title: '어려움', lead: '어려움 AI가 자주 나오고, 한 판이 긴 보드게임과 큰 퍼즐이 섞여요.',
      text: '십이장기, 3층 오목, 포인트 오목처럼 한 판에 시간이 드는 게임이 들어오고, 어려움 AI와 두는 층이 늘어요. 퍼즐은 10×10을 넘는 판이 나오기 시작해요. 1등 과제와 점수 차 과제도 이 구간에 있어요.',
      tips: [
        '긴 AI 게임은 남은 시간을 자주 확인하세요. 이기고 있어도 시간이 끝나면 실패예요.',
        '1등 과제 층은 2등도 실패예요. 뒤처졌다면 안전한 선택보다 위험한 선택이 나아요. 이유는 위의 도전 과제 설명에 있어요.',
        '점수 차 과제가 있는 히든 워드 층은 이기고 있어도 끝까지 점수를 쌓아야 해요.',
      ],
    },
    expert: {
      title: '고수', lead: '자주 하지 않는 퍼즐이 한 번씩 나오고, 시간 제한이 빠듯해져요.',
      text: '어려움 구간에 이어 사이트에서 자주 하지 않는 퍼즐이 한 번씩 나와요. 처음 해 보는 사람이 많을 거예요. 익숙한 게임은 시간 제한이나 AI 선공 같은 과제가 붙어 다시 나와요.',
      tips: [
        '한 번만 나오는 퍼즐은 그 게임의 공략을 먼저 읽고 오세요. 연습 판 몇 개면 기본 패턴이 손에 익어요.',
        '시간 제한 층은 평소 그 크기를 몇 분에 푸는지 알고 가면 계획을 세우기 쉬워요. [기록실](/records)에서 내 기록을 볼 수 있어요.',
        'AI가 먼저 두는 층은 평소보다 한 수 늦게 시작한다고 생각하고, 초반에 무리하지 마세요.',
      ],
    },
    hell: {
      title: '지옥', lead: '매우 어려움 AI, 탑에서 가장 큰 판, 빠듯한 시계가 한꺼번에 나와요.',
      text: '사이트에서 가장 어려운 판들이 모여 있어요. AI 게임은 대부분 매우 어려움 AI로 나오고, 퍼즐은 탑에서 가장 큰 판으로 나와요. 실수 없이와 시간 제한 과제가 번갈아 붙어서, 층마다 속도를 바꿔야 해요.',
      tips: [
        '매우 어려움 AI는 [AI 헬모드](/hell)와 같은 AI예요. 헬모드가 있는 게임은 거기서 먼저 겨뤄 보세요.',
        '실수 없이 층은 천천히, 시간 제한 층은 빠르게. 같은 게임이라도 과제에 따라 푸는 속도를 바꾸세요.',
        '큰 판은 시작점이 여러 군데예요. 한 곳이 막히면 오래 붙잡지 말고 다른 곳에서 실마리를 찾으세요.',
        '88층은 실력이 아니라 운의 층이에요. [3개의 문](/three-doors)에서 한 번에 10번째 방까지 가야 하고, 한 번의 도전이 거기까지 갈 확률은 1/58이에요. 20분 안에는 몇 번이든 다시 할 수 있으니 빨리 감기를 켜고 꾸준히 문을 여세요.',
      ],
    },
  },
  en: {
    base: {
      title: 'Base', lead: 'The way in. Small boards and gentle AIs give you a taste of each kind of game.',
      text: 'The first band is close to practice: small boards, gentle AIs and roomy clocks. In return, the games you will meet most in the tower each show up once here. If one of them is new to you, this is the place to learn it.',
      tips: [
        'Play a game you do not know once or twice on its own page before you climb. The clock starts the moment you press **Start**.',
        'AI games must be won inside the time limit too. If the game is still going when time runs out, the floor is lost.',
        'The boss floor of this band carries the first time challenge. Small board or not, hesitating will cost you.',
      ],
    },
    normal: {
      title: 'Normal', lead: 'Boards grow, and longer games such as Fog Slither and Hidden Word: Expansion join.',
      text: 'From here boards are a size up and challenges are common. The first **no mistakes** floor appears and time challenges become more frequent. Fog Slither, the slitherlink with hidden numbers, also shows up here for the first time.',
      tips: [
        'No-mistake floors train you to play only sure moves. If you tend to guess, break the habit here: higher up this challenge comes more often.',
        'On Fog Slither floors the Dawn Wind (the hint) voids the clear. The fog lifts only around settled edges, so inner edges show you more.',
        'Hidden Word games are long. The limits are generous, but leaving in the middle loses the floor.',
      ],
    },
    hard: {
      title: 'Hard', lead: 'Hard AIs become common, and long board games mix with big puzzles.',
      text: 'Long games such as 12 Janggi, Three-Story Omok and Point Gomoku come in, and more floors are played against the Hard AI. Puzzles start to pass 10×10. The first-place and margin challenges also live in this band.',
      tips: [
        'In long AI games, check the clock often. Winning on the board does not count once time is up.',
        'On first-place floors, second place is a loss. If you are behind, the risky choice beats the safe one. The challenge section above explains why.',
        'On a Hidden Word floor with a margin challenge, keep scoring to the very end even when you lead.',
      ],
    },
    expert: {
      title: 'Expert', lead: 'Rarely played puzzles appear once each, and clocks get tight.',
      text: 'As in the Hard band, puzzles that are rarely played on the site appear once each, so many climbers meet them for the first time here. Familiar games come back with challenges such as a tight clock or the AI moving first.',
      tips: [
        'For a puzzle that appears only once, read its guide first. A few practice boards are enough to get the basic patterns into your hands.',
        'For a time challenge, know how long that size usually takes you. Your times are on the [Records](/records) page.',
        'When the AI moves first, think of it as starting a move behind and do not overreach early.',
      ],
    },
    hell: {
      title: 'Hell', lead: 'Very hard AIs, the biggest boards in the tower and tight clocks, all at once.',
      text: 'The hardest boards on the site. Most AI games are played against the Very hard AI, and the puzzles come at the biggest sizes in the tower. No-mistake and time challenges alternate, so your pace has to change from floor to floor.',
      tips: [
        'The Very hard AI is the same one as in [AI Hell Mode](/hell). If a game has a hell mode, try it there first.',
        'Slow on no-mistake floors, fast on time floors. Even in the same game, set your pace by the challenge.',
        'Big boards have several places to start. When one stalls, do not hold on to it: look for a way in elsewhere.',
        'Floor 88 is a luck floor. In [Three Doors](/three-doors) one run has to pass 10 rooms in a row, which a run does one time in 58. You can start over as often as 20 minutes allow, so turn on fast-forward and keep opening doors.',
      ],
    },
  },
};

function bandSection(b: TowerBand, loc: Loc): GTSection {
  const c = BAND_COPY[loc][b], [lo, hi] = span(b);
  return {
    id: `band-${b}`,
    title: loc === 'en' ? `${lo}–${hi}: ${c.title}` : `${lo}–${hi}층: ${c.title}`,
    lead: c.lead,
    blocks: [
      { type: 'p', text: c.text },
      { type: 'list', items: facts(b, loc) },
      { type: 'h3', text: loc === 'en' ? 'Tips' : '공략' },
      { type: 'list', items: c.tips },
      floorTable(b, loc),
    ],
  };
}

// ── rewards ────────────────────────────────────────────────────────────────────────────────────────────────────
const ICON_ART: Record<number, [ko: string, en: string]> = {
  10: ['별 세 개가 반짝이는 남색 밤하늘', 'a slate-navy night with three glinting stars'],
  20: ['은빛 북두칠성이 그려진 파란 밤', 'a blue night with the Big Dipper drawn in silver'],
  30: ['뒤로 은빛 초승달이 떠오르는 남보라 돌', 'an indigo stone with a silver crescent rising behind it'],
  40: ['금빛과 그림자로 나뉜 커다란 반달', 'a large half moon, one half gold, the other dark'],
  50: ['달무리를 두른 보름달', 'a cratered full moon with a halo'],
  60: ['금은 고리를 두른 보랏빛 행성', 'a banded violet planet in a gold-and-silver ring'],
  70: ['자홍·파랑·보라 구름이 도는 성운', 'a nebula of magenta, blue and violet clouds'],
  80: ['금빛 별똥별이 가로지르는 한밤', 'a midnight stone crossed by a gold shooting star'],
  90: ['은빛 나선 은하를 품은 돌', 'a deep violet stone holding a silver spiral galaxy'],
  100: ['금빛 중심의 은하에 보름달과 궤도 행성, 천천히 도는 빛살', 'a galaxy core with a gold heart, a full moon, an orbiting planet and slowly turning rays'],
};
const BORDER_LOOKS: [from: number, to: number, ko: string, en: string][] = [
  [1, 4, '별빛: 가는 남색 고리에 은빛 별이 하나씩 늘어요.', 'Starlight: a thin night-blue ring, one more silver star each step.'],
  [5, 8, '궤도: 바깥에 궤도 고리가 하나 더 생기고 작은 행성이 돌아요.', 'Orbit: a second, outer orbit ring with a small planet on it.'],
  [9, 12, '달무리: 은은한 빛을 두른 은빛 띠에 초승달이 걸려요.', 'Moon halo: a silver band in a soft glow with a crescent moon on it.'],
  [13, 16, '별자리: 금빛 띠 둘레에 선으로 이은 별이 늘어나요.', 'Constellation: a gold band with stars joined by thin lines round it.'],
  [17, 19, '빛나는 은하: 성운 빛과 빛살, 천천히 도는 반짝임.', 'Radiant galaxy: a nebula glow, rays and slowly turning sparkles.'],
  [20, 20, '정상: 금은 띠와 은하 광채, 맨 위에 보름달 문장.', 'The summit: a gold-and-silver band in a galaxy halo, crowned by a full moon.'],
];
const tierFloors = (from: number, to: number) => [BORDER_FLOORS[from - 1], BORDER_FLOORS[to - 1]];

// ── the article ───────────────────────────────────────────────────────────────────────────────────────────────
const map = (loc: Loc): GTBlock => ({
  type: 'figure', node: <TowerFloorMap locale={loc} />,
  caption: loc === 'en' ? 'All floors, bottom to top. Filled cells are boss floors; a dot marks an extra challenge.' : '1층부터 꼭대기까지. 칠한 칸은 보스 층, 점은 도전 과제가 붙은 층이에요.',
});
const bandRows = (loc: Loc) => BANDS.map((b) => {
  const fs = inBand(b), [lo, hi] = span(b);
  return [BAND_NAME[loc][b], loc === 'en' ? `${lo}–${hi}` : `${lo}–${hi}층`, String(fs.length), String(unique(fs.map((f) => f.game)).length), String(fs.filter((f) => f.challenge).length)];
});
const gameRows = (loc: Loc) => BY_GAME.map((x) => [`[${nm(x.game, loc)}](${GAME_ROUTE[x.game]})`, String(x.floors.length), x.floors.join(', ')]);
const challengeBlock = (kind: TowerChallenge['kind'], loc: Loc, ko: [string, string], en: [string, string]): GTBlock[] => {
  const fs = withChallenge(kind);
  if (!fs.length) return [];
  const [title, text] = loc === 'en' ? en : ko;
  return [
    { type: 'h3', text: `${title} (${loc === 'en' ? `${fs.length} floors` : `${fs.length}개 층`})` },
    { type: 'p', text },
    { type: 'p', text: `${loc === 'en' ? 'Floors' : '층'}: ${fs.map((f) => f.floor).join(', ')}` },
  ];
};
const marginText = (loc: Loc) => join(MARGINS.map(String), loc);

const article: GTArticle = {
  slug: SLUG,
  category: 'puzzles',
  updated: '2026-12-18',
  publishAt: '2026-12-18',
  games: BY_GAME.slice(0, 8).map((x) => NAME_KEY[x.game] as GameId),
  related: ['tournament-incentives', 'hidden-word-search', 'zero-sum'],
  ko: {
    meta: {
      title: '퍼즐의 탑 층별 구성과 공략 — 100층의 구간, 보스 층, 도전 과제 | PUZZLTHINK 게임 이론',
      description: `퍼즐의 탑 ${FLOORS.length}층을 기초·보통·어려움·고수·지옥 다섯 구간으로 나눠, 층마다 나오는 게임과 판 크기, AI 난이도, 제한 시간, 보스 층과 도전 과제(시간 제한·실수 없이·1등·점수 차·AI 선공), 10층마다 아이콘과 5층마다 테두리, 구간별 공략을 정리했어요.`,
      keywords: ['퍼즐의 탑', '퍼즐의 탑 공략', '퍼즐의 탑 층', '100층 퍼즐', '보스 층', '도전 과제', 'PUZZLTHINK 오리지널'],
    },
    title: '퍼즐의 탑 층별 구성과 공략',
    lead: `${FLOORS.length}층을 다섯 구간으로 나눠, 어느 층에 어떤 게임이 나오고 무엇을 준비하면 좋은지 정리했어요.`,
    intro: [
      `[퍼즐의 탑](/puzzle-tower)은 사이트의 게임 ${BY_GAME.length}가지로 쌓은 ${FLOORS.length}층짜리 탑이에요. 한 층이 한 판이고, 제한 시간 안에 풀거나 이기면 다음 층이 열려요. 힌트, 정답 보기, 이어하기는 없고, 도전할 때마다 새 판이 나와요.`,
      `이 글은 층 표를 그대로 읽어서 정리한 안내서예요. 층 번호와 게임, 판 크기, 제한 시간은 모두 실제 층 표에서 가져왔어요. 탑을 어떻게 만들었는지는 [개발 노트](${DEVLOG})에 따로 썼어요.`,
    ],
    summary: '다섯 구간과 보스 층, 도전 과제가 붙은 층, 게임별 등장 층, 아이콘과 테두리, 구간별 공략.',
    sections: [
      {
        id: 'overview',
        title: '한눈에 보기',
        blocks: [
          map('ko'),
          { type: 'list', items: [
            '한 층 = 한 판. 제한 시간은 그 층 전체에 걸려 있고, 서버가 판을 내준 순간부터 흘러요.',
            '깨면 다음 층이 열리고 최고 층이 올라가요. 실패해도 최고 층은 그대로예요.',
            '도전할 때마다 새 판이 나와요. 논리 퍼즐은 아직 받아 보지 않은 판을 서버가 골라요.',
            '힌트, 정답 보기, 이어하기는 없어요. 층을 나가면 그 층은 실패예요.',
            '몇몇 층에는 도전 과제가 붙어요. 과제가 있는 층은 판을 깨고 과제도 지켜야 넘어가요.',
          ] },
          { type: 'table', head: ['구간', '층', '층 수', '게임 수', '도전 과제 층'], rows: bandRows('ko') },
        ],
      },
      {
        id: 'games',
        title: '어떤 게임이 얼마나 나오나',
        lead: '많이 하는 게임일수록 자주, 드물게 하는 게임은 한 번만 나와요.',
        blocks: [
          { type: 'p', text: `탑에 넣을 게임과 횟수는 사이트에서 많이 하는 게임을 기준으로 정했어요. 그래서 슬리더링크, 히든 워드, 노노그램, 컬러 링크, 벽바둑 II처럼 많이 하는 게임은 탑 곳곳에 여러 번 나오고, 자주 하지 않는 게임 ${ONCE.length}가지(${join(ONCE.map((x) => nm(x.game, 'ko')), 'ko')})는 한 층씩만 나와요.` },
          { type: 'p', text: '같은 게임이 다시 나올 때는 판이 커지거나, AI가 강해지거나, 시간이 줄거나, 과제가 붙어요. 아래 표에서 게임 이름을 누르면 그 게임 페이지로 가요. 탑에 오르기 전에 연습하기 좋아요.' },
          { type: 'table', head: ['게임', '층 수', '나오는 층'], rows: gameRows('ko') },
          { type: 'callout', tone: 'note', title: '탑에 없는 게임', text: '여럿이 해야 하는 게임(히든 워드: 라이어), 이야기로 진행되는 퍼즐 크라임, 시즌 지도인 슬리더링크 대항전, 규칙을 찾아내는 미스터리 사인처럼 한 판짜리 층이 되기 어려운 게임은 넣지 않았어요. 드물게 하는 게임 일부도 빠졌어요.' },
        ],
      },
      {
        id: 'boss',
        title: '보스 층',
        lead: '10층마다 보스 층이 있어요.',
        blocks: [
          { type: 'p', text: '보스 층은 그 열 층을 마무리하는 판이에요. 그림이 크고 깼을 때 축하 화면도 따로 있어요. 보스 층을 깨면 탑 아이콘을 하나 받아요. 보스는 그 구간에서 가장 큰 판이거나, 시간 제한이 붙었거나, AI가 한 단계 강한 경우가 많아요.' },
          { type: 'list', items: BOSSES.map((f) => at(f, 'ko')) },
        ],
      },
      {
        id: 'challenges',
        title: '도전 과제가 붙은 층',
        lead: `${FLOORS.filter((f) => f.challenge).length}개 층에 과제가 붙어 있어요. 과제마다 좋은 전략이 달라요.`,
        blocks: [
          ...challengeBlock('time', 'ko', ['시간 제한', '제한 시간 자체가 과제예요. 평소보다 짧은 시간이 크게 표시돼요. 시작점을 찾느라 시간을 쓰지 말고, 아는 패턴부터 바로 두세요. 판 크기가 같아도 시간이 짧아질수록 "생각하는 시간"보다 "손이 아는 패턴"이 중요해져요.'], ['', '']),
          ...challengeBlock('nomiss', 'ko', ['실수 없이', '틀린 수를 한 번이라도 두면 그 자리에서 층이 끝나요. 논리 퍼즐은 정답에 없는 선이나 칸, 안개 슬리더는 등불을 하나라도 잃으면 실패예요. 여기서는 빨리 푸는 것보다 틀리지 않는 것이 전부예요. 한 수를 두기 전에 "이게 틀릴 수 있나?"를 물어보고, 아니라고 답할 수 없다면 다른 곳을 먼저 보세요.'], ['', '']),
          ...challengeBlock('first', 'ko', ['1등으로', '한 테이블의 모든 플레이어 가운데 1등으로 끝내야 해요. 2등은 실패예요. 이렇게 순위로만 결과가 갈릴 때는 같은 기대값이라도 위험한 선택의 가치가 달라져요. 뒤처졌다면 안전하게 2등으로 끝나는 길은 탈락과 같으니 모험하는 편이 낫고, 앞서 있다면 반대로 위험을 줄이세요. 자세한 계산은 [꼴찌 피하기 vs 1등 노리기](/game-theory/tournament-incentives)에 있어요.'], ['', '']),
          ...challengeBlock('margin', 'ko', ['점수 차 이상 승리', `이기는 것으로는 부족하고 ${marginText('ko')}점 차 이상으로 이겨야 해요. 앞서 있을 때 안전하게 지키는 수보다 점수를 더 벌리는 수를 골라야 해요. 보통의 대결과 반대예요.`], ['', '']),
          ...challengeBlock('second', 'ko', ['AI 선공', 'AI가 먼저 둬요. 먼저 두는 쪽이 유리한 게임에서 그 이점을 AI에게 주는 핸디캡이에요. 초반에는 무리하게 맞서지 말고, 판이 길어질수록 기회가 온다고 생각하세요.'], ['', '']),
        ],
      },
      ...BANDS.map((b) => bandSection(b, 'ko')),
      {
        id: 'rewards',
        title: '아이콘과 테두리',
        lead: '10층마다 탑 아이콘, 5층마다 프로필 테두리를 받아요.',
        blocks: [
          { type: 'p', text: '탑 아이콘은 PUZZLTHINK의 다른 아이콘처럼 바둑알 모양이에요. 돌마다 작은 탑 그림자가 서 있고, 돌 안의 밤하늘이 층이 오를수록 별빛에서 은하로 커져요.' },
          { type: 'table', head: ['층', '아이콘'], rows: ICON_FLOORS.map((n) => [`${n}층`, ICON_ART[n][0]]) },
          { type: 'p', text: `프로필 테두리는 5층마다 한 단계씩, 모두 ${BORDER_FLOORS.length}단계예요. 프로필이 보이는 곳이면 어디든 테두리가 둘러지고, 탑 화면에서 끌 수도 있어요.` },
          { type: 'list', items: BORDER_LOOKS.map(([a, b, ko]) => { const [x, y] = tierFloors(a, b); return `**${x === y ? `${x}층` : `${x}–${y}층`}** — ${ko}`; }) },
        ],
      },
      {
        id: 'climbing',
        title: '오르는 계산: 재도전, 순위, 동률',
        blocks: [
          { type: 'p', text: '탑에서는 실패해도 잃는 게 없어요. 최고 층은 깰 때만 올라가고, 실패해도 그대로예요. 대신 도전할 때마다 새 판이 나오니 같은 판을 외워서 넘을 수는 없어요.' },
          { type: 'p', text: '한 층을 한 번에 넘을 확률을 p라고 하면, 넘을 때까지 필요한 도전은 평균 **1/p번**이에요(기하 분포). p가 1/2이면 평균 2번, 1/5이면 5번이에요. 확률이 조금만 올라도 기대 횟수는 꽤 줄어요. 그래서 막히는 층에서는 무작정 다시 누르기보다, 그 게임의 연습 판이나 공략으로 p를 올리는 편이 빨라요.' },
          { type: 'p', text: `랭킹은 가장 높은 층 순이고, 같은 층이면 **먼저 오른 사람**이 앞이에요. 같은 층에 여러 명이 몰려 있다면 한 층만 더 올라도 그 사람들을 모두 앞지르게 돼요. 탑 화면의 "탑의 지금"에서 내 층 둘레에 누가 서 있는지 보고, 스크롤해서 탑 전체를 둘러볼 수 있어요. 마지막 ${TOP.floor}층의 판은 이래요: ${line(TOP, 'ko')}.` },
        ],
      },
    ],
    refs: [
      { title: 'PUZZLTHINK 퍼즐의 탑 (층 표, 규칙, 랭킹)', url: 'https://puzzlthink.com/ko/puzzle-tower' },
      { title: 'PUZZLTHINK 개발 노트: 퍼즐의 탑 개발기', url: `https://puzzlthink.com/ko${DEVLOG}` },
      { title: 'Edward P. Lazear, Sherwin Rosen, "Rank-Order Tournaments as Optimum Labor Contracts", Journal of Political Economy 89(5), 1981', url: 'https://www.nber.org/papers/w0401' },
    ],
  },
  en: {
    meta: {
      title: 'Puzzle Tower floor by floor — bands, boss floors, challenges and tips | PUZZLTHINK Game Theory',
      description: `The ${FLOORS.length} floors of the Puzzle Tower in five bands (Base, Normal, Hard, Expert, Hell): the game, board size, AI level and time limit of every floor, the boss floors, the challenges (tight clock, no mistakes, first place, margin, AI first), an icon every 10 floors and a border every 5, and tips for each band.`,
      keywords: ['Puzzle Tower', 'Puzzle Tower guide', 'Puzzle Tower floors', '100 floor puzzle', 'boss floor', 'PUZZLTHINK original'],
    },
    title: 'Puzzle Tower floor by floor',
    lead: `The ${FLOORS.length} floors in five bands: which game is where, and what to bring.`,
    intro: [
      `The [Puzzle Tower](/puzzle-tower) is a ${FLOORS.length}-floor tower built from ${BY_GAME.length} of the site's games. One floor is one game: solve or win it inside the time limit and the next floor opens. There are no hints, no answer reveal and no resume, and every try is a fresh board.`,
      `This guide reads the floor table as it is: every floor number, game, board size and time limit below comes from the real table. How the tower was made is in a separate [dev note](${DEVLOG}).`,
    ],
    summary: 'The five bands, the boss floors, the challenge floors, where each game appears, the icons and borders, and tips per band.',
    sections: [
      {
        id: 'overview',
        title: 'At a glance',
        blocks: [
          map('en'),
          { type: 'list', items: [
            'One floor = one game. The time limit covers the whole floor and runs from the moment the server hands it out.',
            'A clear opens the next floor and raises your best floor. A loss leaves your best floor where it was.',
            'Every try is a fresh board. On logic floors the server picks one you have not had yet.',
            'No hints, no answer reveal, no resume. Leaving a floor loses it.',
            'Some floors carry a challenge. Those floors are cleared only when you beat the board and meet the challenge.',
          ] },
          { type: 'table', head: ['Band', 'Floors', 'Count', 'Games', 'Challenge floors'], rows: bandRows('en') },
        ],
      },
      {
        id: 'games',
        title: 'Which games, how often',
        lead: 'The more a game is played on the site, the more often it appears; rarely played games appear once.',
        blocks: [
          { type: 'p', text: `Which games went in, and how often, followed what people play most on the site. So the most played games, such as Slitherlink, Hidden Word, Nonogram, Color Link Duel and Wall Go II, come back again and again through the tower, and ${ONCE.length} less played games (${join(ONCE.map((x) => nm(x.game, 'en')), 'en')}) appear on one floor each.` },
          { type: 'p', text: 'When a game comes back, its board is bigger, its AI stronger, its clock shorter, or a challenge is added. Tap a game in the table to open its page: a good place to practise before you climb.' },
          { type: 'table', head: ['Game', 'Floors', 'Where'], rows: gameRows('en') },
          { type: 'callout', tone: 'note', title: 'Games not in the tower', text: 'Games that do not fit a single solo floor were left out: multiplayer-only Hidden Word: Liar, the story episodes of Puzzle Crime, the season map of the Slitherlink Region War and the rule-finding Mystery Sign. Some rarely played games are not in it either.' },
        ],
      },
      {
        id: 'boss',
        title: 'Boss floors',
        lead: 'Every tenth floor is a boss floor.',
        blocks: [
          { type: 'p', text: 'A boss floor closes its ten floors. It has bigger art and its own celebration when you clear it, and clearing it earns a tower icon. Bosses are usually the biggest board of their band, or carry a tight clock, or bring an AI a step stronger.' },
          { type: 'list', items: BOSSES.map((f) => at(f, 'en')) },
        ],
      },
      {
        id: 'challenges',
        title: 'Challenge floors',
        lead: `${FLOORS.filter((f) => f.challenge).length} floors carry a challenge, and each kind calls for a different strategy.`,
        blocks: [
          ...challengeBlock('time', 'en', ['', ''], ['Tight clock', 'The time limit itself is the challenge, shown big and shorter than usual. Do not spend it hunting for a start: play the patterns you know right away. On the same board size, the shorter the clock, the more it comes down to patterns your hands already know rather than thinking time.']),
          ...challengeBlock('nomiss', 'en', ['', ''], ['No mistakes', 'One wrong move and the floor is over on the spot. In logic puzzles that is a line or a cell the answer does not have; in Fog Slither, losing a single lamp. Not being wrong is everything here, speed is not. Before each move ask "could this be wrong?", and if you cannot answer no, look elsewhere first.']),
          ...challengeBlock('first', 'en', ['', ''], ['Finish first', 'You must finish first of everyone at the table; second place is a loss. When only rank counts, a risky choice and a safe one with the same expected value are no longer worth the same. If you are behind, the safe road to second is the same as losing, so take the gamble; if you are ahead, cut your risk instead. The arithmetic is in [Avoid last or aim for first](/game-theory/tournament-incentives).']),
          ...challengeBlock('margin', 'en', ['', ''], ['Win by a margin', `Winning is not enough: you must win by ${marginText('en')} points or more. When you lead, pick the move that widens the gap over the one that keeps it safe, the opposite of a normal match.`]),
          ...challengeBlock('second', 'en', ['', ''], ['AI moves first', 'The AI starts. In games where moving first is an edge, this hands that edge to the AI as a handicap. Do not overreach early; expect your chances to come as the game goes on.']),
        ],
      },
      ...BANDS.map((b) => bandSection(b, 'en')),
      {
        id: 'rewards',
        title: 'Icons and borders',
        lead: 'A tower icon every 10 floors, a profile border every 5.',
        blocks: [
          { type: 'p', text: 'Tower icons are go stones, like every PUZZLTHINK icon. Each has a small tower silhouette standing in it, and the night sky inside grows from starlight to a galaxy as you climb.' },
          { type: 'table', head: ['Floor', 'Icon'], rows: ICON_FLOORS.map((n) => [String(n), ICON_ART[n][1]]) },
          { type: 'p', text: `The profile border goes up a step every 5 floors, ${BORDER_FLOORS.length} steps in all. It shows wherever your profile icon does, and you can turn it off on the tower page.` },
          { type: 'list', items: BORDER_LOOKS.map(([a, b, , en]) => { const [x, y] = tierFloors(a, b); return `**${x === y ? `Floor ${x}` : `Floors ${x}–${y}`}** — ${en}`; }) },
        ],
      },
      {
        id: 'climbing',
        title: 'The arithmetic of climbing: retries, rank and ties',
        blocks: [
          { type: 'p', text: 'Failing in the tower costs nothing. Your best floor rises only on a clear and stays put on a loss. But every try is a fresh board, so you cannot memorise your way past a floor.' },
          { type: 'p', text: 'If your chance of clearing a floor in one go is p, you need **1/p tries** on average (a geometric distribution): 2 tries at p = 1/2, 5 tries at p = 1/5. A small gain in p cuts the expected tries noticeably, so on a floor that stops you, raising p with practice boards or the game\'s guide is faster than pressing retry again and again.' },
          { type: 'p', text: `The ranking goes by highest floor, and on the same floor **whoever got there first** is ahead. When several people crowd one floor, a single floor more puts you ahead of all of them. "The tower now" on the tower page shows who stands round your floor, and you can scroll through the whole tower. The top is floor ${TOP.floor}: ${line(TOP, 'en')}.` },
        ],
      },
    ],
    refs: [
      { title: 'PUZZLTHINK Puzzle Tower (floor table, rules, ranking)', url: 'https://puzzlthink.com/en/puzzle-tower' },
      { title: 'PUZZLTHINK dev note: Making the Puzzle Tower', url: `https://puzzlthink.com/en${DEVLOG}` },
      { title: 'Edward P. Lazear, Sherwin Rosen, "Rank-Order Tournaments as Optimum Labor Contracts", Journal of Political Economy 89(5), 1981', url: 'https://www.nber.org/papers/w0401' },
    ],
  },
};

export default article;
