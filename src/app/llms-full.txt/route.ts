// /llms-full.txt: every page of the site as a plain-text list, Korean first with the English page or title beside it.
// The short, English-first file AI assistants read first is /llms.txt.
import { GAMES } from '@/lib/gameCatalog';
import { CERT_GAMES } from '@/lib/hardClear';
import { SITE_URL } from '@/lib/seo';
import { HELL_LIVE } from '@/lib/hell';
import { CUBE_ARTICLES, cubeArticlePath } from '@/content/cube';
import { guideListings } from '@/content/guides';
import { devlogArticles, devlogPath } from '@/content/devlog';
import { ARTICLES, WIKI_BASE, wikiPath } from '@/content/encyclopedia';
import { SHOWS_UPCOMING, SHOWS_WRITTEN, gamePath, showPath, upcomingPath } from '@/content/shows';
import { GT_PATH, articlePath as gtArticlePath, gtArticles } from '@/content/game-theory';
import { JOB_ARTICLES } from '@/content/job/articles';
import { JOB_TYPES, setOf } from '@/content/job/info';
import { MOCKS } from '@/content/job/mocks';
import { JOB_PATH, MOCKS_PATH, SCHEDULE_PATH, mockPath, setPath, readPath } from '@/content/job/paths';
import { SUDOKU_LAB_PATH, labVariants, variantPath as labVariantPath } from '@/content/sudoku-lab';
import type { GameId } from '@/lib/stats';

export const dynamic = 'force-static';

/** The playable page of a show game PUZZLTHINK has built (its catalog href), if any. */
const playHref = (id?: string) => (id ? GAMES.find((g) => g.id === id)?.href : undefined);

const STATS_ID: Record<string, GameId> = Object.fromEntries((Object.keys(CERT_GAMES) as GameId[]).map((id) => [CERT_GAMES[id].href, id]));
// Every guide page (logic-puzzle guides and src/content/guides), Korean title with the English one.
const GUIDES: [string, string][] = guideListings('ko').map((ko) => [ko.path, `${ko.title} (${guideListings('en').find((en) => en.game === ko.game)!.title})`]);

/** Names of catalog games with no CERT_GAMES row. */
const NAMES: Partial<Record<string, { ko: string; en: string }>> = {
  missingStudy: { ko: '사라진 퍼즐 작가의 서재', en: "The Missing Puzzle Maker's Study" },
  lightup: { ko: '라이트업', en: 'Light Up (Akari)' },
  kakuro: { ko: '카쿠로', en: 'Kakuro' },
};

export function GET() {
  const games = GAMES.map((g) => {
    // Games outside the shared records (no CERT_GAMES row) carry their names here.
    const c = CERT_GAMES[STATS_ID[g.href]] ?? NAMES[g.id] ?? { ko: g.id, en: g.id };
    return `- [${c.ko} (${c.en})](${SITE_URL}/ko${g.href}): ${SITE_URL}/en${g.href}`;
  });
  const body = [
    '# PUZZLTHINK: every page',
    '',
    "> Free browser games: brain games known from Korean brain-survival shows (The Devil's Plan, The Genius, The Society Game) and logic puzzles with challenge rankings. No sign-up; play an AI, friends (link or 4-digit code) or open matches. Korean and English. An unofficial fan-made service, not affiliated with any broadcaster.",
    '',
    '데블스 플랜·더 지니어스 등 두뇌 서바이벌 방송에서 알려진 게임과 슬리더링크·스타배틀·마슈·노노그램 같은 논리 퍼즐을 가입 없이 무료로 즐기는 웹사이트예요. 논리 퍼즐은 정답이 하나뿐인 무작위 맵이고, 새 맵 차지·맵 뺏기 챌린지 랭킹이 있어요.',
    '',
    '## Games',
    ...games,
    '',
    '## Hubs',
    `- [게임 소개 (All games with rules)](${SITE_URL}/ko/games)`,
    `- [방송별 게임 (Games by TV show: The Devil's Plan, The Genius, The Society Game and more, by season, with the playable ones first)](${SITE_URL}/ko/shows): ${SITE_URL}/en/shows`,
    `- [PUZZLTHINK ORIGINAL (games PUZZLTHINK made itself)](${SITE_URL}/ko/originals)`,
    `- [퍼즐의 탑 (Puzzle Tower: a 100-floor climb through 30 PUZZLTHINK games, one game per floor, no hints, ranked by highest floor)](${SITE_URL}/ko/puzzle-tower): ${SITE_URL}/en/puzzle-tower`,
    `- [퍼즐 크라임 (Puzzle Crime: mobile-web escape room / detective series inspired by Crime Scene and Unlock!, unofficial)](${SITE_URL}/ko/puzzle-crime)`,
    `- [논리 퍼즐 (Logic puzzles)](${SITE_URL}/ko/logic-puzzles)`,
    `- [기록실·랭킹 (Records and rankings)](${SITE_URL}/ko/records)`,
    `- [게임 연구소 (Game Lab: every PUZZLTHINK article in one place — guides, game theory, dev notes, board-game encyclopedia, survival-show games)](${SITE_URL}/ko/lab)`,
    `- [게임 공략 모음 (All game guides)](${SITE_URL}/ko/guides)`,
    `- [두뇌 서바이벌 게임 정리 (Brain-survival show games, newest show first)](${SITE_URL}/ko/survival-games): ${SITE_URL}/en/survival-games`,
    ...(HELL_LIVE.length ? [`- [AI 헬모드 · 매우 어려움 AI (AI Hell Mode: the hardest AI in Wall Go II, Wall Go 1:1, 12 Janggi, Blind Gomoku and Color Link Duel; each win is a black piece on the 블랙피스 경쟁전 board)](${SITE_URL}/ko/hell)`] : []),
    '',
    '## Guides',
    ...GUIDES.map(([path, name]) => `- [${name}](${SITE_URL}/ko${path})`),
    '',
    '## Dev notes (개발 노트)',
    `- [개발 노트 (Dev notes: how the games, their AIs and the site were built)](${SITE_URL}/ko/devlog)`,
    ...devlogArticles().map((a) => `- [${a.ko.title} (${a.en.title})](${SITE_URL}/ko${devlogPath(a.slug)})`),
    '## Board game encyclopedia',
    `- [보드게임 백과 (Board game encyclopedia: genres, history and concepts)](${SITE_URL}/ko${WIKI_BASE})`,
    ...ARTICLES.map((a) => `- [${a.ko.title} (${a.en.title})](${SITE_URL}/ko${wikiPath(a.slug)})`),
    '## Brain-survival show games',
    ...SHOWS_UPCOMING.map((show) => `- [${show.ko.name} (${show.en.name}) — 공개 전 정보, unofficial pre-release guide](${SITE_URL}/ko${upcomingPath(show)})`),
    // Each show and game with its English page after the colon; a game PUZZLTHINK has built also gets its playable English page.
    ...SHOWS_WRITTEN.flatMap((show) => [
      `- [${show.ko.name} (${show.en.name})](${SITE_URL}/ko${showPath(show)}): ${SITE_URL}/en${showPath(show)}`,
      ...show.games.map((g) => {
        const play = playHref(g.site);
        return `  - [${g.ko.name} (${g.en.name})](${SITE_URL}/ko${gamePath(show, g)}): ${SITE_URL}/en${gamePath(show, g)}${play ? ` — play: ${SITE_URL}/en${play}` : ''}`;
      }),
    ]),
    '## Cube articles',
    ...CUBE_ARTICLES.map((a) => `- [${a.ko.title} (${a.en.title})](${SITE_URL}/ko${cubeArticlePath(a.slug)})`),
    '## Game theory',
    `- [게임 이론 (Game theory articles, with survival-show and PUZZLTHINK game examples)](${SITE_URL}/ko${GT_PATH})`,
    ...gtArticles().map((a) => `- [${a.ko.title} (${a.en.title})](${SITE_URL}/ko${gtArticlePath(a.slug)})`),
    '## Sudoku Lab',
    `- [스도쿠 연구소 (Sudoku Lab: 14 sudoku variants with original example puzzles and data)](${SITE_URL}/ko${SUDOKU_LAB_PATH})`,
    ...labVariants().map((v) => `- [${v.ko.title} (${v.en.title})](${SITE_URL}/ko${labVariantPath(v.slug)})`),
    '## 취업띵크 (Korean aptitude-test practice, Korean only, unofficial)',
    `- [취업띵크 (GSAT and NCS practice: original questions, printable mock exams, articles and hiring dates)](${SITE_URL}/ko${JOB_PATH})`,
    `- [GSAT](${SITE_URL}/ko${JOB_PATH}/gsat), [NCS](${SITE_URL}/ko${JOB_PATH}/ncs), [시험정보](${SITE_URL}/ko${JOB_PATH}/info)`,
    `- [인적성 무료 모의고사 모음](${SITE_URL}/ko${MOCKS_PATH})`,
    ...MOCKS.map((m) => `- [${m.title}](${SITE_URL}/ko${mockPath(m.id)}): 온라인 풀이는 가입 없이, 인쇄와 PDF는 로그인 후 무료`),
    `- [2027년 채용 일정](${SITE_URL}/ko${SCHEDULE_PATH})`,
    ...JOB_TYPES.map((t) => `- [${t.query}](${SITE_URL}/ko${setPath(setOf(t))})`),
    ...JOB_ARTICLES.map((a) => `- [${a.title}](${SITE_URL}/ko${readPath(a.slug)})`),
    '',
    '## About',
    `- [소개 (About)](${SITE_URL}/ko/about)`,
    `- Contact: contact@puzzlthink.com`,
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
