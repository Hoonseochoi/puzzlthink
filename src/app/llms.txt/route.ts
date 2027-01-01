// /llms.txt: a short plain-text map of the site for AI assistants (the llmstxt.org format), English first: what the site
// is, the page that answers each common question, and one line per well-known game. Every page is in /llms-full.txt.
import { cachedText } from '@/lib/edgeCache';
import { getTranslations } from 'next-intl/server';
import { GAMES, type GameId } from '@/lib/gameCatalog';
import { SITE_URL } from '@/lib/seo';
import { anyGuidePath } from '@/content/guides';
import { ARTICLES, WIKI_BASE, wikiPath } from '@/content/encyclopedia';
import { GT_PATH, articlePath, gtArticles } from '@/content/game-theory';
import { SECTION_PATH, SHOWS_WRITTEN, showPath } from '@/content/shows';
import { ALL_QUESTIONS } from '@/content/job';
import { EXAMS } from '@/content/job/exams';
import { setOf, typesOf } from '@/content/job/info';
import { MOCKS } from '@/content/job/mocks';
import { JOB_PATH, MOCKS_PATH, SCHEDULE_PATH, examPath, mockPath, readPath, setPath } from '@/content/job/paths';
import { SUDOKU_LAB_PATH } from '@/content/sudoku-lab';

export const dynamic = 'force-static';

const SHOW_GAMES: GameId[] = ['wallgo', 'wallgo2', 'hitStay', 'heavy13', 'hiddenWord', 'nemoCount', 'equationTower', 'equationSignal', 'colorLinkDuel', 'cardJanggi', 'pointOmok', 'gradation', 'russianRoulette', 'piggyBank', 'sniperHoldem', 'blindGomoku', 'hexagon', 'nineMensMorris', 'gyulhap', 'monorail', 'blackWhite', 'indianPoker', 'janggi'];
const PUZZLES: GameId[] = ['slitherlink', 'hexslither', 'nonogram', 'starbattle', 'binairo', 'kenken', 'kakuro', 'hitori', 'nurikabe', 'masyu', 'lightup'];
const ARTICLE_PICKS = ['browser-rhythm-games', '4-key-rhythm-game', 'rhythm-game-sync', 'rhythm-game-terms', 'solved-games', 'zero-sum', 'perfect-information', 'n-in-a-row', 'morris-family', 'gomoku-renju', 'number-puzzles', 'what-to-play'];
const THEORY_PICKS = ['nash-equilibrium', 'prisoners-dilemma', 'monty-hall-problem', 'tit-for-tat', 'dominant-strategy'];

export const GET = () => cachedText('llms', 'text/plain; charset=utf-8', async () => {
  const t = await getTranslations({ locale: 'en', namespace: 'Games' });
  const tc = await getTranslations({ locale: 'en', namespace: 'Common' });
  const url = (path: string) => `${SITE_URL}/en${path}`;
  const link = (name: string, path: string, note?: string) => `- [${name}](${url(path)})${note ? `: ${note}` : ''}`;
  const ko = (name: string, path: string, note?: string) => `- [${name}](${SITE_URL}/ko${path})${note ? `: ${note}` : ''}`;
  // The first sentence of the answer shown on the game's own page.
  const game = (id: GameId) => {
    const g = GAMES.find((x) => x.id === id)!;
    const first = t(`games.${id}.answer`).split(/(?<=\.) (?=[A-Z])/)[0];
    const guide = anyGuidePath(id);
    return `${link(tc(id), g.href, first)}${guide ? ` Rules and strategy: ${url(guide)}` : ''}`;
  };
  const seasons = SHOWS_WRITTEN.filter((s) => s.series === 'devils-plan' || s.series === 'the-genius');
  const body = [
    '# PUZZLTHINK',
    '',
    `> A free website with ${GAMES.length} brain games and logic puzzles that run in the browser: fan-made versions of games known from the Korean survival shows The Devil's Plan and The Genius, and classic logic puzzles such as Slitherlink, Nonogram and KenKen.`,
    '',
    '- Free, with nothing to install and no sign-up to start playing. Signing in is only for things like rankings and challenge maps.',
    '- Most board and card games can be played against the AI, or with friends through an invite link or a 4-digit code.',
    '- Unofficial and fan-made: not affiliated with Netflix, tvN or the shows. Show names only say where a game comes from.',
    '- Every page exists in English (/en/...) and in Korean (/ko/... at the same path), except 취업띵크 (/ko/job), which is Korean only.',
    '',
    '## Start here',
    link("The Devil's Plan games", '/games', "every playable game from The Devil's Plan and The Genius by season, then all games with rules, players and length"),
    link('Games by TV show', '/shows', "The Devil's Plan, The Genius, The Society Game and other shows, season by season: which games can be played here and the rules of the rest"),
    link('All games', '/game-list', 'pick by picture'),
    link('Logic puzzles', '/logic-puzzles', 'every logic puzzle, with board sizes'),
    link('Game guides', '/guides', 'rules and strategy for each game'),
    link('Korean brain-survival shows', SECTION_PATH, 'the games of each show and season, explained'),
    '',
    '## Games from the shows',
    ...SHOW_GAMES.map(game),
    ko('벽바둑 온라인: 설치 없이 바로 두는 벽바둑', '/wallgo', '데블스플랜2에 나온 벽바둑을 AI(3인전, 1:1)나 친구와 무료로 두는 곳'),
    ko('벽바둑 필승법과 규칙', '/wallgo/guide', '판 그림으로 보는 규칙, 헷갈리는 룰, 1:1 배치, 문 닫기와 끝내기 계산'),
    '',
    '## Logic puzzles',
    ...PUZZLES.map(game),
    link('Sudoku', '/play', 'free online sudoku from easy to hard, with a strategy guide.'),
    link('Sudoku variants', SUDOKU_LAB_PATH, 'rules and worked examples for killer, jigsaw, thermo, sandwich and more'),
    '',
    '## Rhythm game',
    link('PUZZLSTAGE, a free browser rhythm game', '/puzzle-stage', 'a 4 key rhythm game that runs in the browser on computers (keys A, S, K, L) and phones (touch). Free, no download, no sign-up. Three difficulties for every song, timing offset calibration, song rankings, 1:1 duels with a friend by link. The page lists every song with its genre, tempo, length and note counts.'),
    link('PUZZLSTAGE guide', '/puzzle-stage/guide', 'how each note is hit, how to fix the timing with Bluetooth earphones, how grades and score work'),
    ko('퍼즐스테이지: 설치 없이 하는 무료 웹 리듬게임', '/puzzle-stage', 'PC 키보드(A·S·K·L)와 휴대폰 터치로 하는 4키 리듬게임'),
    '',
    '## Show games by season',
    ...seasons.map((s) => link(s.en.name, showPath(s), `${s.short.en}, all ${s.games.length} games in broadcast order with their rules`)),
    '',
    '## Good reads',
    ...ARTICLE_PICKS.flatMap((slug) => ARTICLES.filter((a) => a.slug === slug)).map((a) => link(a.en.title, wikiPath(a.slug), a.en.summary)),
    ...THEORY_PICKS.flatMap((slug) => gtArticles().filter((a) => a.slug === slug)).map((a) => link(a.en.title, articlePath(a.slug), a.en.summary)),
    '',
    '## 취업띵크: Korean aptitude-test practice (in Korean only)',
    `취업띵크는 GSAT(삼성직무적성검사)와 NCS(직업기초능력평가)를 무료로 연습하는 PUZZLTHINK의 한국어 공간이에요. 직접 만든 문제 ${ALL_QUESTIONS.length}개에 정답과 해설이 있고, 가입 없이 쓸 수 있어요. 모의고사 인쇄와 PDF 내려받기는 로그인 후 무료예요. 기출문제가 아니라 기출 유형을 본뜬 창작 문제이고, 삼성이나 한국산업인력공단과 관계없는 비공식 서비스예요.`,
    '',
    ko('인적성검사 무료 문제', JOB_PATH, 'GSAT와 NCS 문제를 유형별로 고르는 첫 화면'),
    ko('인적성 무료 모의고사 모음', MOCKS_PATH, '모든 모의고사. 온라인 풀이는 가입 없이, 인쇄와 PDF는 로그인 후 무료'),
    ...MOCKS.map((m) => ko(m.title, mockPath(m.id), `${m.sections.map((s) => `${s.name} ${s.questions.length}문항 ${s.minutes}분`).join(', ')}. 온라인 풀이, 인쇄와 PDF(로그인 후 무료)`)),
    ...EXAMS.map((e) => ko(`${e.name} ${e.head}`, examPath(e.id), typesOf(e.id).map((x) => `${x.query} ${SITE_URL}/ko${setPath(setOf(x))}`).join(' · '))),
    ko('GSAT 문항 수와 시간, 시험 구성', readPath('gsat-guide')),
    ko('GSAT 준비물과 계산기', readPath('test-day')),
    ko('NCS 모듈형, PSAT형, 피듈형 차이', readPath('ncs-styles')),
    ko('NCS 직업공통능력 개편', readPath('ncs-guide')),
    ko('공기업 NCS 문항 수와 시간 비교', readPath('ncs-shapes')),
    ko('2027 상반기 GSAT 일정과 공기업 필기 일정', SCHEDULE_PATH, '발표된 날짜만, 출처와 함께'),
    '',
    '## Optional',
    `- [Every page, in Korean and English](${SITE_URL}/llms-full.txt)`,
    link('Board game encyclopedia', WIKI_BASE),
    link('Game theory articles', GT_PATH),
    link('About PUZZLTHINK', '/about'),
    `- [한국어 홈 (Korean home page)](${SITE_URL}/ko)`,
    '',
  ].join('\n');
  return body;
});
