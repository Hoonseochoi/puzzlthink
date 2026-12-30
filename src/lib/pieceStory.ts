import type { GameId } from './stats';
import { piecePeriodBounds, piecePeriodCap } from './pieceWallet';

/**
 * 역대 피스 경쟁전 (the 역대 tab): turns the frozen boards into sentences. Every line is a fact counted from what
 * piece_race_story() returns (supabase/migrations/20280101010000_piece_race_story.sql) and nothing else: no feelings, no guesses.
 * A line is an id and its values; the words are in the messages (PieceRace.story.<id>.<variant>), several per id, taken in
 * turn so neighbouring weeks do not read alike. A new week tells itself as soon as it is frozen.
 */
export type StoryTop = { rank: number; /** The player's number in `players`; null = they do not show their name. */ who: number | null; pieces: number; per_game: Partial<Record<GameId, number>>; last_win: string };
export type StoryPlayer = { who: number; nickname: string; is_me: boolean; /** Every finished week they were on the board: [rank, pieces]. */ path: Record<string, [number, number]> };
export type RaceStory = { weeks: { week: number; top: StoryTop[] }[]; players: StoryPlayer[] };

/** `ms` is a length of time and `games` a list of games: the page puts both into words. */
export type StoryLine = { id: StoryId; variant: number; values: Record<string, string | number>; ms?: number; games?: GameId[] };
export type WeekStory = { week: number; top: StoryTop[]; head: StoryLine; lines: StoryLine[] };
export type RaceRecords = {
  titles: { names: string[]; n: number } | null;
  podiums: { names: string[]; n: number } | null;
  high: { name: string | null; n: number; week: number } | null;
  close: { n: number; week: number; first: string | null; second: string | null } | null;
};

/** How many wordings each line has in the messages (add a wording there and count it here). */
const VARIANTS = {
  headFirst: 1, headHidden: 1, headStreak: 2, headFirstDefence: 1, headDefence: 2, headReturn: 2, headStepUp: 3, headLeap: 2, headBack: 2, headNewcomer: 2,
  gapTie: 1, gapClosest: 2, gapClose: 2, gapWidest: 2, gapWide: 2, gap: 3,
  swing: 3, bigGame: 2, onlyGames: 3, onlyThese: 2, allMax: 1, maxed: 2, breadth: 2, narrow: 2,
  tie23: 2, near23: 2, lateSeconds: 1, late: 2, early: 2,
  firstPodium: 3, firstPodiums: 2, newcomer: 2, steady: 3, podiumBack: 2, jump: 2, oldChamp: 2, oldChampPodium: 2,
  record: 2, growth: 2,
} as const;
export type StoryId = keyof typeof VARIANTS;

type Kind = 'gap' | 'how' | 'shape' | 'race23' | 'clock' | 'people' | 'record';
type Fact = Omit<StoryLine, 'variant'> & { kind: Kind; score: number };
/** The order they are told in, and how many of a kind a week may have. */
const ORDER: Kind[] = ['gap', 'how', 'shape', 'race23', 'clock', 'people', 'record'];
const MOST: Record<Kind, number> = { gap: 1, how: 1, shape: 1, race23: 1, clock: 1, people: 2, record: 1 };
const LINES = 4;
const MIN = 60_000, HOUR = 60 * MIN;
/** Games paid outside the week's cap, so never "at the cap". */
const UNCAPPED: ReadonlySet<string> = new Set(['proposition_go', 'hidden_word_liar']);

export function tellRace({ weeks, players }: RaceStory): WeekStory[] {
  const people = new Map(players.map((p) => [p.who, p]));
  const at = (who: number, week: number) => people.get(who)?.path[week]?.[0] ?? null;
  const used = new Map<StoryId, number>();
  const word = ({ id, values, ms, games }: Omit<StoryLine, 'variant'>): StoryLine => {
    const n = used.get(id) ?? 0;
    used.set(id, n + 1);
    return { id, values, ms, games, variant: n % VARIANTS[id] };
  };
  let before = new Set<StoryId>(); // what last week's story said
  let widest = -1, closest = Infinity, defended = false;

  return [...weeks].sort((a, b) => a.week - b.week).map(({ week, top }, i, all) => {
    const [A, B, C] = [1, 2, 3].map((rank) => top.find((r) => r.rank === rank && r.who !== null)) as (StoryTop & { who: number } | undefined)[];
    const name = (r: { who: number }) => people.get(r.who)!.nickname;
    const past = all.slice(0, i);
    const placeIn = (w: { top: StoryTop[] }, who: number) => w.top.find((r) => r.who === who)?.rank ?? null;
    const last = past[i - 1];
    const titles = (who: number) => past.filter((w) => placeIn(w, who) === 1);
    const facts: Fact[] = [];
    const add = (kind: Kind, score: number, id: StoryId, values: Fact['values'], more: Pick<Fact, 'ms' | 'games'> = {}) => { facts.push({ kind, score: score - (before.has(id) ? 12 : 0), id, values, ...more }); };
    const { ends } = piecePeriodBounds(week), cap = piecePeriodCap(week);

    // ── the headline: how the title was won ──
    let head: Omit<StoryLine, 'variant'> = { id: 'headHidden', values: { w: week } };
    if (A) {
      const a = name(A), won = titles(A.who), from = at(A.who, week - 1), seen = Object.keys(people.get(A.who)!.path).map(Number).filter((w) => w < week);
      let streak = 1;
      while (past[i - streak] && placeIn(past[i - streak], A.who) === 1) streak++;
      if (!i) head = { id: 'headFirst', values: { a } };
      else if (streak > 2) head = { id: 'headStreak', values: { a, n: streak } };
      else if (streak === 2) head = { id: defended ? 'headDefence' : 'headFirstDefence', values: { a } };
      else if (won.length) head = { id: 'headReturn', values: { a, w: won[won.length - 1].week, n: won.length + 1 } };
      else if (from !== null && from <= 3) head = { id: 'headStepUp', values: { a, r: from } };
      else if (from !== null) head = { id: 'headLeap', values: { a, r: from } };
      else if (seen.length) head = { id: 'headBack', values: { a, w: Math.max(...seen) } };
      else head = { id: 'headNewcomer', values: { a } };
      if (streak >= 2) defended = true;
      const grown = people.get(A.who)!.path[week - 1];
      if (grown && A.pieces - grown[1] >= 20) add('record', 42, 'growth', { a, x: grown[1], y: A.pieces });
    }

    // ── the gap, and what made it ──
    if (A && B) {
      const a = name(A), b = name(B), d = A.pieces - B.pieces;
      if (d === 0) add('gap', 100, 'gapTie', { a, b, n: A.pieces }, { ms: Date.parse(B.last_win) - Date.parse(A.last_win) });
      else if (i > 1 && d < closest) add('gap', 90, 'gapClosest', { a, b, d });
      else if (i > 1 && d > widest) add('gap', 84, 'gapWidest', { a, b, d });
      else add('gap', d <= 3 ? 86 : d >= 20 ? 72 : 64, d <= 3 ? 'gapClose' : d >= 20 ? 'gapWide' : 'gap', { a, b, d });
      widest = Math.max(widest, d); closest = Math.min(closest, d);

      const ga = Object.entries(A.per_game) as [GameId, number][], gb = B.per_game;
      const best = ga.map(([g, x]) => ({ g, x, y: gb[g] ?? 0 })).sort((p, q) => q.x - q.y - (p.x - p.y))[0];
      const lead = best ? best.x - best.y : 0;
      const only = ga.filter(([g]) => !gb[g]).sort((p, q) => q[1] - p[1]), extra = only.reduce((s, [, x]) => s + x, 0);
      // take that one game's lead away and the order turns round: arithmetic, not opinion
      if (best && lead >= 8 && d > 0 && lead > d) add('how', 88, 'swing', { a, b, x: best.x, y: best.y }, { games: [best.g] });
      else if (only.length > 1 && extra >= 8) add('how', 68, only.length > 3 ? 'onlyGames' : 'onlyThese', { a, b, n: only.length, m: extra }, { games: only.slice(0, 3).map(([g]) => g) });
      else if (best && lead >= 8) add('how', 60, 'bigGame', { a, b, x: best.x, y: best.y }, { games: [best.g] });
      const na = ga.length, nb = Object.keys(gb).length;
      if (na < nb) add('shape', 62, 'narrow', { a, b, x: na, y: nb });
      else if (na > nb + 2 && !(only.length > 1 && extra >= 8)) add('shape', 46, 'breadth', { a, b, x: na, y: nb });
    }
    if (A && Number.isFinite(cap)) {
      const games = (Object.entries(A.per_game) as [GameId, number][]).filter(([g]) => !UNCAPPED.has(g)), full = games.filter(([, x]) => x >= cap);
      if (full.length === games.length && games.length >= 5 && !A.per_game.hidden_word_liar) add('shape', 80, 'allMax', { a: name(A), n: full.length, cap });
      else if (full.length >= 12) add('shape', 50, 'maxed', { a: name(A), n: full.length, cap });
    }

    // ── second and third ──
    if (B && C) {
      const d = B.pieces - C.pieces, ms = Date.parse(C.last_win) - Date.parse(B.last_win);
      if (d === 0 && ms > 0) add('race23', 82, 'tie23', { b: name(B), c: name(C), n: B.pieces }, { ms });
      else if (d > 0 && d <= 3) add('race23', 47, 'near23', { b: name(B), c: name(C), d });
    }

    // ── the clock ──
    const close = [A, B, C].flatMap((r) => (r ? [{ r, ms: ends - Date.parse(r.last_win) }] : [])).filter((x) => x.ms > 0).sort((x, y) => x.ms - y.ms)[0];
    if (close && close.ms < MIN) add('clock', 90, 'lateSeconds', { a: name(close.r), r: close.r.rank }, { ms: close.ms });
    else if (close && close.ms < 15 * MIN) add('clock', 56, 'late', { a: name(close.r), r: close.r.rank }, { ms: close.ms });
    if (A && ends - Date.parse(A.last_win) >= 24 * HOUR) add('clock', 66, 'early', { a: name(A) }, { ms: ends - Date.parse(A.last_win) });

    // ── the people on it ──
    if (i) {
      const fresh = [B, C].filter((r) => r && !past.some((w) => placeIn(w, r.who) !== null)) as (StoryTop & { who: number })[];
      if (fresh.length === 2) add('people', 57, 'firstPodiums', { b: name(fresh[0]), c: name(fresh[1]) });
      else if (fresh.length === 1) {
        const r = fresh[0], from = at(r.who, week - 1), ever = Object.keys(people.get(r.who)!.path).some((w) => Number(w) < week);
        if (!ever) add('people', 60, 'newcomer', { a: name(r), r: r.rank });
        else if (from !== null && from >= 10) add('people', 58, 'jump', { a: name(r), x: from, r: r.rank });
        else add('people', 52, 'firstPodium', { a: name(r), r: r.rank });
      }
      const run = (who: number) => { let k = 1; while (past[i - k] && placeIn(past[i - k], who) !== null) k++; return k; };
      const steady = [A, B, C].flatMap((r) => (r ? [{ r, k: run(r.who) }] : [])).sort((x, y) => y.k - x.k)[0];
      if (steady && steady.k >= 3) add('people', 54 + steady.k, 'steady', { a: name(steady.r), n: steady.k });
      for (const r of [B, C]) {
        const was = r ? past.filter((w) => placeIn(w, r.who) !== null) : [];
        if (r && was.length && was[was.length - 1] !== last) add('people', 53, 'podiumBack', { a: name(r), w: was[was.length - 1].week, r: r.rank });
      }
      const old = last?.top.find((r) => r.rank === 1);
      if (old && old.who !== null && old.who !== A?.who) {
        const now = at(old.who, week);
        if (now !== null) add('people', now <= 3 ? 51 : 49, now <= 3 ? 'oldChampPodium' : 'oldChamp', { a: people.get(old.who)!.nickname, r: now });
      }
    }

    // ── a record under the same rules (the cap changed after 1W and after 6W) ──
    const same = past.filter((w) => piecePeriodCap(w.week) === cap);
    if (A && same.length && same.every((w) => (w.top.find((r) => r.rank === 1)?.pieces ?? Infinity) < A.pieces)) add('record', 63, 'record', { a: name(A), n: A.pieces });

    // the gap is always told; the rest by how much they say
    const left = { ...MOST }, told: Fact[] = [], weight = (f: Fact) => f.score + (f.kind === 'gap' ? 100 : 0);
    for (const f of [...facts].sort((x, y) => weight(y) - weight(x))) if (told.length < LINES && left[f.kind]-- > 0) told.push(f);
    told.sort((x, y) => ORDER.indexOf(x.kind) - ORDER.indexOf(y.kind));
    before = new Set(told.map((f) => f.id));
    return { week, top, head: word(head), lines: told.map(word) };
  });
}

/** Records over every finished week. A score counts as it was: the note under them says the rules changed. */
export function raceRecords({ weeks, players }: RaceStory): RaceRecords {
  const nick = new Map(players.map((p) => [p.who, p.nickname]));
  const nameOf = (r: StoryTop | undefined) => (r && r.who !== null ? nick.get(r.who) ?? null : null);
  const most = (keep: (r: StoryTop) => boolean) => {
    const n = new Map<number, number>();
    for (const w of weeks) for (const r of w.top) if (r.who !== null && keep(r)) n.set(r.who, (n.get(r.who) ?? 0) + 1);
    const top = Math.max(0, ...n.values());
    return top ? { n: top, names: [...n].filter(([, k]) => k === top).map(([who]) => nick.get(who)!) } : null;
  };
  const firsts = weeks.flatMap((w) => { const r = w.top.find((x) => x.rank === 1); return r ? [{ week: w.week, r, second: w.top.find((x) => x.rank === 2) }] : []; });
  const high = [...firsts].sort((a, b) => b.r.pieces - a.r.pieces)[0];
  const close = firsts.filter((f) => f.second).sort((a, b) => a.r.pieces - a.second!.pieces - (b.r.pieces - b.second!.pieces))[0];
  return {
    titles: most((r) => r.rank === 1), podiums: most(() => true),
    high: high ? { name: nameOf(high.r), n: high.r.pieces, week: high.week } : null,
    close: close ? { n: close.r.pieces - close.second!.pieces, week: close.week, first: nameOf(close.r), second: nameOf(close.second) } : null,
  };
}
