// Real "last changed" dates for the sitemap. A page's own content file carries its date (`updated`); this file only adds
// what those cannot say. Pages without a known date get no <lastmod> at all: a date that is not true teaches search
// engines to ignore the ones that are.

/** English pages whose title or text was rewritten after their content file's date (the Korean page did not change). */
const EN_REVISED: [date: string, paths: string[]][] = [
  ['2026-12-24', [
    '', '/games', '/game-list', '/survival-games', '/survival-games/devils-plan-1', '/survival-games/devils-plan-2', '/survival-games/devils-plan-3',
    // The first screen's plain answer, and the title.
    '/wallgo', '/wallgo-2', '/hit-stay', '/heavy13', '/hidden-word', '/nemo-count', '/equation-tower', '/equation-signal', '/color-link-duel', '/card-janggi',
    '/point-omok', '/gradation', '/russian-roulette', '/piggy-bank', '/sniper-holdem', '/gyulhap', '/monorail', '/black-white', '/indian-poker', '/janggi',
    '/blind-gomoku', '/hexagon', '/nine-mens-morris', '/slitherlink', '/nonogram', '/star-battle', '/binairo', '/masyu', '/nurikabe', '/hitori', '/kenken',
    '/hex-slitherlink', '/light-up', '/kakuro',
    '/one-stroke', '/color-link', '/magic-square', '/2048', '/block-stack', '/russian-janggi', '/laser-janggi', '/four-three', '/time-auction', '/three-doors',
    '/puzzle-half', '/ice-delivery', '/parking', '/puzzle-snug', '/fog-slither', '/puzzle-cube', '/choice-holdem', '/gold-silver-bronze',
    // Guides and articles.
    '/slitherlink/guide', '/masyu/guide', '/nonogram/guide', '/star-battle/guide', '/binairo/guide', '/nurikabe/guide', '/hitori/guide', '/kenken/guide',
    '/hex-slitherlink/guide', '/light-up/guide', '/color-link/guide', '/one-stroke/guide', '/magic-square/guide',
    '/play/guide', '/kakuro/guide', '/2048/guide', '/nine-mens-morris/guide', '/puzzle-cube/guide', '/janggi/guide', '/hexagon/guide', '/black-white/guide',
    '/indian-poker/guide', '/gyulhap/guide', '/sniper-holdem/guide', '/time-auction/guide', '/monorail/guide', '/blind-gomoku/guide',
    '/board-games/gomoku-renju',
    ...['monty-hall-problem', 'dominant-strategy', 'zero-sum', 'minimax-mixed-strategy', 'prisoners-dilemma', 'tit-for-tat', 'chicken-game', 'stag-hunt', 'public-goods',
      'ultimatum-game', 'bluffing', 'colonel-blotto', 'auctions', 'backward-induction'].map((slug) => `/game-theory/${slug}`),
    ...['classic', 'mini', 'x-sudoku', 'windoku', 'odd-even', 'jigsaw', 'samurai', 'thermo', 'killer', 'arrow', 'sandwich', 'consecutive', 'kropki', 'greater-than'].map((slug) => `/lab/sudoku/${slug}`),
  ]],
  ['2026-12-28', ['/wallgo-2', '/heavy13', '/slitherlink/guide']],
];

/** Korean pages, the same way. */
const KO_REVISED: [date: string, paths: string[]][] = [
  ['2026-12-28', ['/games', '/slitherlink', '/slitherlink/guide', '/blind-gomoku', '/binairo']],
];
const koRevised = new Map(KO_REVISED.flatMap(([date, paths]) => paths.map((path) => [path, date] as const)));
const enRevised = new Map(EN_REVISED.flatMap(([date, paths]) => paths.map((path) => [path, date] as const)));

/** The latest of the dates known for a page, as 'YYYY-MM-DD'; undefined when none is known. */
export function lastChanged(path: string, locale: string, ...dates: (string | undefined)[]): string | undefined {
  return [...dates, (locale === 'en' ? enRevised : koRevised).get(path)].filter((d) => d !== undefined).sort().at(-1);
}
