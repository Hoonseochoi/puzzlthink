// /llms.txt: a short plain-text map of the site for AI assistants (the llmstxt.org format), English first: what the site
// is, the page that answers each common question, and one line per well-known game. Every page is in /llms-full.txt.
import { getTranslations } from 'next-intl/server';
import { GAMES, type GameId } from '@/lib/gameCatalog';
import { SITE_URL } from '@/lib/seo';
import { anyGuidePath } from '@/content/guides';
import { ARTICLES, WIKI_BASE, wikiPath } from '@/content/encyclopedia';
import { GT_PATH, articlePath, gtArticles } from '@/content/game-theory';
import { SECTION_PATH, SHOWS_WRITTEN, showPath } from '@/content/shows';
import { SUDOKU_LAB_PATH } from '@/content/sudoku-lab';

export const dynamic = 'force-static';

const SHOW_GAMES: GameId[] = ['wallgo', 'wallgo2', 'hitStay', 'heavy13', 'hiddenWord', 'nemoCount', 'equationTower', 'equationSignal', 'colorLinkDuel', 'cardJanggi', 'pointOmok', 'gradation', 'russianRoulette', 'piggyBank', 'sniperHoldem', 'blindGomoku', 'hexagon', 'nineMensMorris', 'gyulhap', 'monorail', 'blackWhite', 'indianPoker', 'janggi'];
const PUZZLES: GameId[] = ['slitherlink', 'hexslither', 'nonogram', 'starbattle', 'binairo', 'kenken', 'kakuro', 'hitori', 'nurikabe', 'masyu', 'lightup'];
const ARTICLE_PICKS = ['solved-games', 'zero-sum', 'perfect-information', 'n-in-a-row', 'morris-family', 'gomoku-renju', 'number-puzzles', 'what-to-play'];
const THEORY_PICKS = ['nash-equilibrium', 'prisoners-dilemma', 'monty-hall-problem', 'tit-for-tat', 'dominant-strategy'];

export async function GET() {
  const t = await getTranslations({ locale: 'en', namespace: 'Games' });
  const tc = await getTranslations({ locale: 'en', namespace: 'Common' });
  const url = (path: string) => `${SITE_URL}/en${path}`;
  const link = (name: string, path: string, note?: string) => `- [${name}](${url(path)})${note ? `: ${note}` : ''}`;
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
    '- Every page exists in English (/en/...) and in Korean (/ko/... at the same path).',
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
    '',
    '## Logic puzzles',
    ...PUZZLES.map(game),
    link('Sudoku', '/play', 'free online sudoku from easy to hard, with a strategy guide.'),
    link('Sudoku variants', SUDOKU_LAB_PATH, 'rules and worked examples for killer, jigsaw, thermo, sandwich and more'),
    '',
    '## Show games by season',
    ...seasons.map((s) => link(s.en.name, showPath(s), `${s.short.en}, all ${s.games.length} games in broadcast order with their rules`)),
    '',
    '## Good reads',
    ...ARTICLE_PICKS.flatMap((slug) => ARTICLES.filter((a) => a.slug === slug)).map((a) => link(a.en.title, wikiPath(a.slug), a.en.summary)),
    ...THEORY_PICKS.flatMap((slug) => gtArticles().filter((a) => a.slug === slug)).map((a) => link(a.en.title, articlePath(a.slug), a.en.summary)),
    '',
    '## Optional',
    `- [Every page, in Korean and English](${SITE_URL}/llms-full.txt)`,
    link('Board game encyclopedia', WIKI_BASE),
    link('Game theory articles', GT_PATH),
    link('About PUZZLTHINK', '/about'),
    `- [한국어 홈 (Korean home page)](${SITE_URL}/ko)`,
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
