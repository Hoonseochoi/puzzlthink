// What /shows (방송별 게임) puts where. Everything about which game was on which show comes from src/content/shows (each
// game's `site` id), and every article from the magazine's registry (src/content/lab.ts): a game or article added there
// joins the page by itself. This file only holds the page's own copy and the rules for sorting. Server-only.
import { GAMES, type GameId } from '@/lib/gameCatalog';
import type { WorldId } from '@/components/showHub/worlds';
import { allArticles, labCategories, type LabArticle } from '@/content/lab';
import { KIND_LABEL, SHOWS_WRITTEN, showYear } from '@/content/shows';
import type { Show, ShowGame, ShowLocale } from '@/content/shows/types';

export const SHOWS_HUB_PATH = '/shows';

type WorldCopy = { name: string; kicker: string; lead: string; rules: string; reads: string };
type World = { id: WorldId; series: string; anchor: string; /** How people write the show's name, to find its articles. */ words: RegExp; ko: WorldCopy; en: WorldCopy };

export const WORLDS: readonly World[] = [
  {
    id: 'devil', series: 'devils-plan', anchor: 'devils-plan', words: /데블스\s?플랜|devil[’']?s plan/i,
    ko: {
      name: '데블스 플랜', kicker: '넷플릭스 · 2023~2026', rules: '규칙으로 보는 나머지 게임', reads: '이 시즌을 더 깊게',
      lead: '낮에는 피스를 모으고, 밤에는 감옥에서 살아남아요. 가장 최근 시즌인 데블스플랜3부터 첫 시즌까지, 방송에 나온 순서와 매치 이름을 그대로 적어 뒀어요.',
    },
    en: {
      name: 'The Devil’s Plan', kicker: 'Netflix · 2023–2026', rules: 'The rest, as rule pages', reads: 'Go deeper into this season',
      lead: 'Pieces by day, prison matches by night. Every season is here, newest first, with the day and the match each game was played in.',
    },
  },
  {
    id: 'genius', series: 'the-genius', anchor: 'the-genius', words: /지니어스|the genius\b/i,
    ko: {
      name: '더 지니어스', kicker: 'tvN · 2013~2015', rules: '규칙으로 보는 나머지 게임', reads: '이 시즌을 더 깊게',
      lead: '가넷과 생명의 징표, 그리고 단둘이 마주 앉는 데스매치. 한국 두뇌 서바이벌이 시작된 방송이에요. 시즌마다 다시 나온 데스매치 게임은 대부분 여기서 둘 수 있어요.',
    },
    en: {
      name: 'The Genius', kicker: 'tvN · 2013–2015', rules: 'The rest, as rule pages', reads: 'Go deeper into this season',
      lead: 'Garnets, tokens of life and a death match for two: this is the show that started Korea’s brain-survival wave. Most of the death matches it kept coming back to are playable here.',
    },
  },
  {
    id: 'society', series: 'society-game', anchor: 'society-game', words: /소사이어티|society game/i,
    ko: {
      name: '소사이어티 게임', kicker: 'tvN · 2016~2017', rules: '챌린지 규칙 보기', reads: '이 시즌을 더 깊게',
      lead: '투표로 리더를 뽑는 높동, 반란으로만 리더가 바뀌는 마동. 22명이 두 사회로 나뉘어 매일 챌린지로 맞붙었어요.',
    },
    en: {
      name: 'The Society Game', kicker: 'tvN · 2016–2017', rules: 'Challenge rules', reads: 'Go deeper into this season',
      lead: 'One village votes for its leader, the other changes leaders only by rebellion. Twenty-two people, two societies, one challenge a day.',
    },
  },
];

/** Season number from the show's slug ('devils-plan-3' → 3); null for a remake or a one-off, which is not a season. */
const seasonNo = (show: Show) => Number(/-(\d)$/.exec(show.slug)?.[1] ?? 0) || null;
const order = (id: GameId) => GAMES.findIndex((g) => g.id === id);
const tidy = (s: string) => s.replace(/\s*\([^)]*\)/g, '').trim();

/** The game's on-air name for a card: 'Gyul! Hap! (결! 합!)' → 'Gyul! Hap!', 'Poker Face (Poker Face) = 인디언 포커' → '인디언 포커'. */
export const airName = (game: ShowGame, loc: ShowLocale) => tidy((loc === 'ko' ? game.ko.name.split(' = ').pop() : game.en.name.split(' = ')[0]) ?? game[loc].name);
/** '1일차 (양자택일 미니게임 2)' + 미니게임 → '1일차 · 미니게임'. */
export const airWhen = (game: ShowGame, loc: ShowLocale) => {
  const when = tidy(game.when[loc]), kind = KIND_LABEL[game.kind][loc];
  return when.toLowerCase().includes(kind.toLowerCase()) ? when : `${when} · ${kind}`;
};

/** Games grown here out of a show's game. They were never on air, so they stand in a row of their own that says so. */
const GROWN: Partial<Record<GameId, readonly GameId[]>> = {
  hiddenWord: ['hiddenWordPlus', 'hiddenWordLiar'],
  slitherlink: ['fogSlither', 'hexslither'],
};

export type PlayCard = { id: GameId; href: string; color: string; name: string; when: string; /** The game's rule page, as aired. */ game: ShowGame };
export type SeasonBlock = {
  show: Show; no: number; year: number; title: string;
  /** Games to play, those not already shown in a newer season of the same show (most played first). */
  play: PlayCard[];
  /** Playable games this season shares with a newer one: a short row instead of the same card again. */
  again: PlayCard[];
  /** This site's own games grown from this season's (see GROWN); `when` names the game they come from. */
  grown: PlayCard[];
  rules: ShowGame[];
  reads: LabArticle[];
};
export type WorldBlock = World & { copy: WorldCopy; seasons: SeasonBlock[]; playable: GameId[]; total: number; similar: GameId[] };

const toCards = (show: Show, loc: ShowLocale): PlayCard[] => {
  const out = new Map<GameId, PlayCard>();
  for (const game of show.games) {
    const cat = game.site && GAMES.find((g) => g.id === game.site);
    if (cat && !out.has(cat.id)) out.set(cat.id, { id: cat.id, href: cat.href, color: cat.color, name: airName(game, loc), when: airWhen(game, loc), game });
  }
  return [...out.values()].sort((a, b) => order(a.id) - order(b.id));
};

/** Site games whose thinking resembles a set of show games, by how often the registry's `related` lists name them. */
export function similarGames(shows: Show[], skip: ReadonlySet<GameId>, limit: number): GameId[] {
  const score = new Map<GameId, number>();
  for (const g of shows.flatMap((s) => s.games)) for (const id of g.related) if (!skip.has(id) && order(id) >= 0) score.set(id, (score.get(id) ?? 0) + 1);
  return [...score].sort((a, b) => b[1] - a[1] || order(a[0]) - order(b[0])).slice(0, limit).map(([id]) => id);
}

/** A show with fewer playable games than this gets a "similar games" row, labelled as such. */
const FEW = 4;

export function buildWorlds(loc: ShowLocale): WorldBlock[] {
  const articles = allArticles(labCategories(loc));
  const used = new Set<string>();
  /**
   * The articles beside a season: its own round-up first, then the best match from each other section (game theory, a
   * guide, a dev note; the newest season gets one more), by the season's playable games and by the show's name in the title or keywords. An article about
   * many games at once says little about this show, so it scores low. No article appears twice on the page.
   */
  const pickReads = (world: World, show: Show, ids: ReadonlySet<GameId>, most: number): LabArticle[] => {
    const roundup = articles.find((a) => a.key === `shows:${show.slug}`);
    const scored = articles.filter((a) => a.category !== 'shows' && a.category !== 'sudoku' && !used.has(a.key)).map((a) => {
      const hit = a.games.filter((g) => ids.has(g)).length;
      // an article about other games is beside the point here, unless its title is about the show itself
      const inTitle = world.words.test(a.title);
      if (a.games.length && !hit && !inTitle) return { a, s: 0 };
      const named = inTitle ? 4 : world.words.test(`${a.lead} ${a.keywords.join(' ')}`) ? 2 : 0;
      return { a, s: (hit ? 3 * (hit / a.games.length) + 1 : 0) + named };
    }).filter((x) => x.s >= 2).sort((x, y) => y.s - x.s);
    const out: LabArticle[] = [];
    for (const cat of ['gameTheory', 'guides', 'devlog', 'boardGames'] as const) {
      const best = scored.find((x) => x.a.category === cat);
      if (best && out.length < most) out.push(best.a);
    }
    const list = [...(roundup ? [roundup] : []), ...out];
    list.forEach((a) => used.add(a.key));
    return list;
  };

  return WORLDS.map((world) => {
    const shows = SHOWS_WRITTEN.filter((s) => s.series === world.series && seasonNo(s));
    const seen = new Set<GameId>();
    const seasons = shows.map((show, i): SeasonBlock => {
      const no = seasonNo(show) as number;
      const cards = toCards(show, loc);
      const play = cards.filter((c) => !seen.has(c.id));
      const again = cards.filter((c) => seen.has(c.id));
      cards.forEach((c) => seen.add(c.id));
      const sub = /[:：]\s*(.+)$/.exec(tidy(show[loc].name))?.[1];
      const grown = play.flatMap((c) => (GROWN[c.id] ?? []).flatMap((id): PlayCard[] => {
        const cat = GAMES.find((g) => g.id === id);
        return cat ? [{ ...c, id, href: cat.href, color: cat.color }] : [];
      }));
      return {
        show, no, year: showYear(show), title: sub ?? (loc === 'ko' ? `시즌 ${no}` : `Season ${no}`), play, again, grown,
        rules: show.games.filter((g) => !g.site), reads: pickReads(world, show, new Set((play.length ? play : cards).map((c) => c.id)), i ? 2 : 3),
      };
    });
    return {
      ...world, copy: world[loc], seasons, playable: [...seen], total: shows.reduce((n, s) => n + s.games.length, 0),
      similar: seen.size < FEW ? similarGames(shows, seen, 6) : [],
    };
  });
}

export type OtherShow = { key: string; name: string; color: string; shows: Show[]; play: PlayCard[]; total: number };

/** Every show outside the three worlds, seasons of one show together: those with a playable game first. */
export function otherShows(loc: ShowLocale): OtherShow[] {
  const inWorld = (s: Show) => WORLDS.some((w) => w.series === s.series) && !!seasonNo(s);
  const rest = SHOWS_WRITTEN.filter((s) => !inWorld(s));
  const worldGames = new Set(SHOWS_WRITTEN.filter(inWorld).flatMap((s) => s.games.flatMap((g) => g.site ?? [])));
  const groups = new Map<string, Show[]>();
  for (const s of rest) { const k = WORLDS.some((w) => w.series === s.series) ? s.slug : s.series; groups.set(k, [...(groups.get(k) ?? []), s]); }
  return [...groups].map(([key, shows]): OtherShow => {
    const play = new Map<GameId, PlayCard>();
    for (const c of shows.flatMap((s) => toCards(s, loc))) if (!play.has(c.id)) play.set(c.id, c);
    // one season: its own name; several: the shared part ('피의 게임X', '피의 게임3' → '피의 게임')
    const names = shows.map((s) => tidy(s[loc].name).split(/[:：]/)[0].trim());
    const base = [...names].sort((a, b) => a.length - b.length)[0];
    return { key, shows, name: shows.length > 1 ? base.replace(/\s*\d$/, '') : shows[0].short[loc], color: shows[0].color, play: [...play.values()], total: shows.reduce((n, s) => n + s.games.length, 0) };
  }).sort((a, b) => fresh(b) - fresh(a) || b.play.length - a.play.length || b.shows[0].aired.start.localeCompare(a.shows[0].aired.start));

  function fresh(o: OtherShow) { return o.play.filter((c) => !worldGames.has(c.id)).length; }
}
