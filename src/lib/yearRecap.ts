// 나의 퍼즐 결산 / My Puzzle Year (/recap): the window it is open in, the member's numbers, and every word on the card.
// The numbers come from year_recap() (supabase/migrations/20280101001800_year_recap.sql); nothing here names a member.
import { GAMES, type CatalogGame } from './gameCatalog';
import { GENRE } from './gameGenre';
import type { RecapLook } from './recapScene';
import { getSupabase } from './supabase';

export const RECAP_PATH = '/recap';
/** 2026-12-30 00:00 to 2027-01-04 00:00 KST. The database keeps its own copy in year_recap_window(). */
export const RECAP_START = Date.UTC(2026, 11, 29, 15);
export const RECAP_END = Date.UTC(2027, 0, 3, 15);

export type RecapPhase = 'before' | 'open' | 'over';
/** Call it with a real time only (useNow() is 0 on the server and while hydrating). */
export const recapPhase = (now: number): RecapPhase => (now < RECAP_START ? 'before' : now < RECAP_END ? 'open' : 'over');

export type RecapData = {
  /** Games finished in 2026, the days they were on, puzzles solved alone, games won against someone, kinds of game. */
  plays: number; days: number; clears: number; wins: number; games: number;
  top?: { game: string; plays: number };
  /** The best time of the game played most, or of the timed game cleared most. */
  best?: { game: string; ms: number };
  /** 퍼즐의 탑 */
  floor?: number;
};
type Answer = { status: 'before' | 'over' } | ({ status: 'open' } & RecapData);

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

/** The signed-in member's own numbers; null when they could not be read. `preview` opens it outside the window for the maker only. */
export async function fetchRecap(preview: boolean): Promise<Answer | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc('year_recap', { p_preview: preview });
    if (error || !data || typeof data !== 'object') return null;
    const d = data as Record<string, unknown>;
    if (d.status === 'before' || d.status === 'over') return { status: d.status };
    if (d.status !== 'open') return null;
    const top = d.top as { game?: unknown; plays?: unknown } | undefined, best = d.best as { game?: unknown; ms?: unknown } | undefined;
    return {
      status: 'open', plays: num(d.plays), days: num(d.days), clears: num(d.clears), wins: num(d.wins), games: num(d.games),
      ...(typeof top?.game === 'string' ? { top: { game: top.game, plays: num(top.plays) } } : {}),
      ...(typeof best?.game === 'string' && num(best.ms) ? { best: { game: best.game, ms: num(best.ms) } } : {}),
      ...(num(d.floor) ? { floor: num(d.floor) } : {}),
    };
  } catch { return null; }
}

/** A game of the database (`hit_stay`): its catalog entry, its name's key in the Common messages, its page and its picture. */
export function recapGame(id: string): { game: CatalogGame; label: string; href: string; slug: string } | null {
  const glass = id === 'blockglass'; // 블록 유리 is a page of its own under 블록쌓기
  const key = glass ? 'blockstack' : id.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());
  const game = GAMES.find((g) => g.id === key);
  return game ? { game, label: glass ? 'blockglass' : game.id, href: glass ? '/block-stack-glass' : game.href, slug: game.href.slice(1) } : null;
}
export const recapLook = (d: RecapData): RecapLook => { const g = d.top && recapGame(d.top.game); const genre = g ? GENRE[g.game.id] : 'guest'; return genre === 'rhythm' ? 'brain' : genre; };

/** 48.7초 · 1:10 · 1:02:03, cut (never rounded up to a better or worse second than was played). */
export function recapTime(ms: number, en: boolean): string {
  if (ms < 60_000) return `${(Math.floor(ms / 100) / 10).toFixed(1)}${en ? 's' : '초'}`;
  const s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}
export const recapNumber = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

const CARD = {
  ko: {
    title: '2026 나의 퍼즐 결산', caption: '올해 퍼즐띵크에서 함께한 판', unit: '판', top: '올해 가장 많이 한 게임', count: (n: string) => `${n}판`,
    best: '가장 빠른 기록', days: '게임한 날', daysV: (n: string) => `${n}일`, floor: '퍼즐의 탑', floorV: (n: string) => `${n}층`,
    clears: '푼 퍼즐', clearsV: (n: string) => `${n}개`, wins: '이긴 대국', winsV: (n: string) => `${n}번`, games: '해 본 게임', gamesV: (n: string) => `${n}종`,
    look: { logic: '논리파 바둑알', board: '승부사 바둑알', mind: '심리전 바둑알', word: '낱말파 바둑알', brain: '두뇌파 바둑알', guest: '나는 어떤 바둑알일까?' },
    next: '새해 첫 판도 여기서 만나요', guestGame: '내 게임은 뭘까?',
  },
  en: {
    title: 'My Puzzle Year 2026', caption: 'games played on PUZZLTHINK this year', unit: '', top: 'Most played this year', count: (n: string) => (n === '1' ? '1 game' : `${n} games`),
    best: 'Best time', days: 'Days played', daysV: (n: string) => n, floor: 'Puzzle Tower', floorV: (n: string) => `Floor ${n}`,
    clears: 'Puzzles solved', clearsV: (n: string) => n, wins: 'Games won', winsV: (n: string) => n, games: 'Games tried', gamesV: (n: string) => n,
    look: { logic: 'The Logic Stone', board: 'The Duelist Stone', mind: 'The Bluffer Stone', word: 'The Word Stone', brain: 'The Quick Stone', guest: 'Which stone are you?' },
    next: 'See you for the first game of 2027', guestGame: 'Which one is yours?',
  },
} as const;

export type CardFact = { label: string; value: string; note?: string };
export type CardText = {
  look: RecapLook; title: string; hero: string; unit: string; caption: string; ribbon: string;
  topLabel: string; topName: string; topCount: string; facts: CardFact[]; next: string;
  /** The picture of the game played most; null draws a question mark. */
  art: string | null;
};

/**
 * What the card says. At most three facts, only those that are something to show: a day count of one or a single game
 * tried says nothing the big number does not. `name` turns a Common message key into the game's name.
 */
export function cardText(d: RecapData | null, en: boolean, name: (key: string) => string): CardText {
  const c = CARD[en ? 'en' : 'ko'], n = recapNumber;
  if (!d) {
    return { look: 'guest', title: c.title, hero: '???', unit: c.unit, caption: c.caption, ribbon: c.look.guest, topLabel: c.top, topName: c.guestGame, topCount: c.count('?'),
      facts: [{ label: c.best, value: '?:??' }, { label: c.days, value: c.daysV('?') }, { label: c.floor, value: c.floorV('?') }], next: c.next, art: null };
  }
  const top = d.top && recapGame(d.top.game), best = d.best && recapGame(d.best.game), look = recapLook(d);
  const facts: CardFact[] = [];
  if (d.best && best) facts.push({ label: c.best, value: recapTime(d.best.ms, en), note: name(best.label) });
  if (d.days > 1) facts.push({ label: c.days, value: c.daysV(n(d.days)) });
  if (d.floor) facts.push({ label: c.floor, value: c.floorV(n(d.floor)) });
  if (d.clears && d.clears >= d.wins) facts.push({ label: c.clears, value: c.clearsV(n(d.clears)) });
  else if (d.wins) facts.push({ label: c.wins, value: c.winsV(n(d.wins)) });
  if (d.games > 1) facts.push({ label: c.games, value: c.gamesV(n(d.games)) });
  return {
    look, title: c.title, hero: n(d.plays), unit: c.unit, caption: en && d.plays === 1 ? 'game played on PUZZLTHINK this year' : c.caption, ribbon: c.look[look],
    topLabel: c.top, topName: top ? name(top.label) : '', topCount: c.count(n(d.top?.plays ?? 0)), facts: facts.slice(0, 3), next: c.next, art: !top ? null : top.slug === 'puzzle-stage' ? '/puzzle-stage/mark.webp' : `/api/thumb/${en ? 'en' : 'ko'}/tile/game~${top.slug}`,
  };
}

/** The words that go out with the link: the numbers only, never who they belong to. */
export function recapShareText(d: RecapData, en: boolean, name: (key: string) => string) {
  const t = cardText(d, en, name), best = d.best && recapGame(d.best.game);
  const line = en
    ? `I played ${t.hero} ${d.plays === 1 ? 'game' : 'games'} on PUZZLTHINK in 2026`
    : `나는 올해 퍼즐띵크에서 ${t.hero}판 했어요`;
  const more = [
    t.topName && (en ? `Most played: ${t.topName}` : `가장 많이 한 게임: ${t.topName}`),
    d.best && best && (en ? `Best time: ${name(best.label)} ${recapTime(d.best.ms, en)}` : `가장 빠른 기록: ${name(best.label)} ${recapTime(d.best.ms, en)}`),
  ].filter(Boolean).join(' · ');
  return { title: line, description: more, text: `${line}!${more ? `\n${more}` : ''}\n${en ? '#MyPuzzleYear' : '#나의퍼즐결산'}` };
}
