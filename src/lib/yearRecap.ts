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
  /** The friend beaten most, the one lost to most, the one it is even with (friend rooms; no name = off the public boards). */
  people?: { beat?: RecapPerson; lost?: RecapPerson; even?: RecapPerson };
  /** Where the member stands by games played: everything together, or the one game in which it is highest. */
  rank?: { game?: string; plays: number; pct: number; place?: number };
  /** The day with the most games (YYYY-MM-DD, Korean time), games played from midnight to 5, longest run of wins. */
  day?: { on: string; plays: number }; night?: number; streak?: number;
};
export type RecapPerson = { name?: string; w: number; l: number; game?: string; n: number };
/** What a card can be about. The member picks one; the first of recapViews() is shown at the start. */
export type RecapView = 'beat' | 'rank' | 'lost' | 'even' | 'day' | 'year';
type Answer = { status: 'before' | 'over' } | ({ status: 'open' } & RecapData);

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

const person = (v: unknown): RecapPerson | undefined => {
  if (!v || typeof v !== 'object') return undefined;
  const p = v as Record<string, unknown>;
  return { w: num(p.w), l: num(p.l), n: num(p.n), ...(typeof p.name === 'string' && p.name ? { name: p.name } : {}), ...(typeof p.game === 'string' ? { game: p.game } : {}) };
};
/** The part of the answer about friends, standing and the longest day; anything missing or odd is left out. */
function more(d: Record<string, unknown>): Partial<RecapData> {
  const who = d.people as Record<string, unknown> | undefined, day = d.day as { on?: unknown; plays?: unknown } | undefined, r = d.rank as Record<string, unknown> | undefined;
  const beat = person(who?.beat), lost = person(who?.lost), even = person(who?.even);
  return {
    ...(beat || lost || even ? { people: { ...(beat && { beat }), ...(lost && { lost }), ...(even && { even }) } } : {}),
    ...(num(r?.pct) ? { rank: { plays: num(r?.plays), pct: num(r?.pct), ...(num(r?.place) ? { place: num(r?.place) } : {}), ...(typeof r?.game === 'string' ? { game: r.game } : {}) } } : {}),
    ...(typeof day?.on === 'string' && /^\d{4}-\d\d-\d\d$/.test(day.on) ? { day: { on: day.on, plays: num(day.plays) } } : {}),
    ...(num(d.night) ? { night: num(d.night) } : {}), ...(num(d.streak) ? { streak: num(d.streak) } : {}),
  };
}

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
      ...more(d as Record<string, unknown>),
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

/** The cards this member has, the one most worth showing first. */
export function recapViews(d: RecapData): RecapView[] {
  const p = d.people;
  return [
    p?.beat && 'beat', d.rank && (!d.rank.game || recapGame(d.rank.game)) && 'rank', p?.lost && 'lost', p?.even && 'even', d.day && d.day.plays >= 10 && 'day', 'year',
  ].filter(Boolean) as RecapView[];
}
/** 지훈 → 지OO */
const masked = (name: string) => `${[...name][0]}OO`;

const CARD = {
  ko: {
    title: '2026 나의 퍼즐 결산', lead: '올해 퍼즐띵크에서', caption: '했어요', unit: '판', top: '올해 가장 많이 한 게임', count: (n: string) => `${n}판`,
    best: '가장 빠른 기록', days: '게임한 날', daysV: (n: string) => `${n}일`, floor: '퍼즐의 탑', floorV: (n: string) => `${n}층`,
    clears: '푼 퍼즐', clearsV: (n: string) => `${n}개`, wins: '이긴 대국', winsV: (n: string) => `${n}번`, games: '해 본 게임', gamesV: (n: string) => `${n}종`,
    night: '새벽에 한 판', streak: '최다 연승', streakV: (n: string) => `${n}연승`, rate: '내 승률', all: '올해 전체', wonAt: '제일 많이 이긴 게임', lostAt: '제일 많이 진 게임', metAt: '제일 많이 붙은 게임', times: (n: string) => `${n}번`,
    me: '나', friend: '친구', someone: '친구 한 명', record: '올해 우리 전적',
    beat: (name: string) => `올해 ${name} 님을`, beatNo: '올해 친구 한 명을', beatUnit: '번', beatAll: '한 번도 안 지고 이겼어요', beatBig: '이겼어요. 좀 봐줄걸', beatOk: '이겼어요',
    lost: (name: string) => `올해 ${name} 님에게`, lostNo: '올해 친구 한 명에게', lostOk: '졌어요. 내년에 두고 봐요',
    even: (name: string) => `올해 ${name} 님과`, evenNo: '올해 친구 한 명과', evenOk: '붙었는데 아직도 동점이에요',
    rank: (game: string) => (game ? `${game} 많이 한 순위` : '올해 제일 많이 한 순위'), rankPct: (game: string) => (game ? `${game} 많이 한 순위 상위` : '올해 많이 한 순위 상위'), place: '위', pct: '%',
    rankFirst: '아무도 나보다 많이 못 했어요', rankTop: '거의 여기서 살았어요', rankMid: '이쯤이면 단골이에요', rankLow: '꽤 진심이었어요', rankGame: '올해 이만큼 했어요',
    day: (m: number, d: number) => `${m}월 ${d}일 하루에만`, dayBig: '밥은 먹고 했어요', dayMid: '말려도 소용없었어요', dayLow: '그날은 멈출 수 없었어요',
    ribbon: { beatAll: '봐주는 법을 모르는 바둑알', beatBig: '무자비한 바둑알', beatOk: '한 수 위 바둑알', lost: '복수를 꿈꾸는 바둑알', even: '물러서지 않는 바둑알', first: '올해의 1등 바둑알', rank: '못 말리는 바둑알', night: '잠 안 자는 바둑알', day: '불타오른 바둑알' },
    look: { logic: '논리파 바둑알', board: '승부사 바둑알', mind: '심리전 바둑알', word: '낱말파 바둑알', brain: '두뇌파 바둑알', guest: '나는 어떤 바둑알일까?' },
    next: '새해 첫 판도 여기서 만나요', guestLead: '올해 그 친구를', guestCaption: '이겼을까요?', guestName: '그 친구',
  },
  en: {
    title: 'My Puzzle Year 2026', lead: 'This year I played', caption: 'games on PUZZLTHINK', unit: '', top: 'Most played this year', count: (n: string) => (n === '1' ? '1 game' : `${n} games`),
    best: 'Best time', days: 'Days played', daysV: (n: string) => n, floor: 'Puzzle Tower', floorV: (n: string) => `Floor ${n}`,
    clears: 'Puzzles solved', clearsV: (n: string) => n, wins: 'Games won', winsV: (n: string) => n, games: 'Games tried', gamesV: (n: string) => n,
    night: 'After midnight', streak: 'Best streak', streakV: (n: string) => `${n} wins`, rate: 'Win rate', all: 'All year', wonAt: 'Won most at', lostAt: 'Lost most at', metAt: 'Met most at', times: (n: string) => `${n}x`,
    me: 'Me', friend: 'Friend', someone: 'a friend', record: 'Our record this year',
    beat: (name: string) => `This year I beat ${name}`, beatNo: 'This year I beat one friend', beatUnit: 'x', beatAll: 'and never lost once', beatBig: 'Sorry. Not sorry', beatOk: 'and I kept count',
    lost: (name: string) => `This year ${name} beat me`, lostNo: 'This year one friend beat me', lostOk: 'Just wait for 2027',
    even: (name: string) => `Games against ${name}`, evenNo: 'Games against one friend', evenOk: 'and we are still tied',
    rank: (game: string) => (game ? `Most games of ${game}` : 'Most games of the year'), rankPct: (game: string) => (game ? `Most games of ${game}: top` : 'Most games of the year: top'), place: '', pct: '%',
    rankFirst: 'Nobody played more than me', rankTop: 'I basically live here', rankMid: 'They know my name here', rankLow: 'I was serious about it', rankGame: 'Played this year',
    day: (m: number, d: number) => `In one day, ${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][m - 1]} ${d}`, dayBig: 'games. I did eat, I promise', dayMid: 'games. Nobody could stop me', dayLow: 'games. I could not stop',
    ribbon: { beatAll: 'The Merciless Stone', beatBig: 'The Ruthless Stone', beatOk: 'One Step Ahead', lost: 'The Revenge Stone', even: 'The Stubborn Stone', first: 'The No. 1 Stone', rank: 'The Unstoppable Stone', night: 'The Sleepless Stone', day: 'The Stone on Fire' },
    look: { logic: 'The Logic Stone', board: 'The Duelist Stone', mind: 'The Bluffer Stone', word: 'The Word Stone', brain: 'The Quick Stone', guest: 'Which stone are you?' },
    next: 'See you for the first game of 2027', guestLead: 'Times I beat that friend', guestCaption: 'Want to find out?', guestName: 'That friend',
  },
} as const;

export type CardFact = { label: string; value: string; note?: string };
export type CardText = {
  look: RecapLook; title: string; lead: string; hero: string; unit: string; caption: string; ribbon: string;
  /** The panel in the middle: the record against one person, or else a game with its count. */
  versus?: { label: string; me: string; them: string; w: number; l: number; mystery?: boolean };
  topLabel: string; topName: string; topCount: string; facts: CardFact[]; next: string;
  /** The picture of the game in the panel; null draws a question mark. */
  art: string | null;
};

/**
 * What the card says: one sentence read down the card (올해 지훈 님을 · 37번 · 이겼어요) and at most three facts, only
 * those that are something to show. `name` turns a Common message key into the game's name; `hide` covers the friend's.
 */
export function cardText(d: RecapData | null, view: RecapView, en: boolean, name: (key: string) => string, hide = false): CardText {
  const c = CARD[en ? 'en' : 'ko'], n = recapNumber;
  if (!d) {
    return { look: 'guest', title: c.title, lead: c.guestLead, hero: '??', unit: c.beatUnit, caption: c.guestCaption, ribbon: c.look.guest,
      versus: { label: c.record, me: c.me, them: c.guestName, w: 1, l: 1, mystery: true }, topLabel: '', topName: '', topCount: '',
      facts: [{ label: c.rate, value: '??%' }, { label: c.streak, value: c.streakV('?') }, { label: c.all, value: c.count('?') }], next: c.next, art: null };
  }
  const gameName = (id?: string) => { const g = id && recapGame(id); return g ? name(g.label) : ''; };
  const art = (id?: string) => { const g = id && recapGame(id); return !g ? null : g.slug === 'puzzle-stage' ? '/puzzle-stage/mark.webp' : `/api/thumb/${en ? 'en' : 'ko'}/tile/game~${g.slug}`; };
  const panel = (label: string, id: string | undefined, plays: number) => ({ topLabel: label, topName: gameName(id), topCount: c.count(n(plays)), art: art(id) });
  const look = recapLook(d), base = { look, title: c.title, next: c.next };
  const best: CardFact | null = d.best && gameName(d.best.game) ? { label: c.best, value: recapTime(d.best.ms, en), note: gameName(d.best.game) } : null;
  const days: CardFact | null = d.days > 1 ? { label: c.days, value: c.daysV(n(d.days)) } : null;
  const night: CardFact | null = d.night && d.night >= 5 ? { label: c.night, value: c.count(n(d.night)) } : null;
  const streak: CardFact | null = d.streak && d.streak >= 3 ? { label: c.streak, value: c.streakV(n(d.streak)) } : null;
  const floor: CardFact | null = d.floor ? { label: c.floor, value: c.floorV(n(d.floor)) } : null;
  const done: CardFact | null = d.clears && d.clears >= d.wins ? { label: c.clears, value: c.clearsV(n(d.clears)) } : d.wins ? { label: c.wins, value: c.winsV(n(d.wins)) } : null;
  const games: CardFact | null = d.games > 1 ? { label: c.games, value: c.gamesV(n(d.games)) } : null;
  const three = (...f: (CardFact | null)[]) => f.filter((x): x is CardFact => !!x).slice(0, 3);

  const p = view === 'beat' || view === 'lost' || view === 'even' ? d.people?.[view] : undefined;
  if (p) {
    const who = p.name && (hide ? masked(p.name) : p.name), all = p.w + p.l, rate = Math.round((p.w / all) * 100);
    const at = gameName(p.game) && p.n > 0 ? { label: view === 'beat' ? c.wonAt : view === 'lost' ? c.lostAt : c.metAt, value: c.times(n(p.n)), note: gameName(p.game) } : null;
    const big = p.w >= 10 && rate >= 70;
    const say = view === 'beat'
      ? { lead: who ? c.beat(who) : c.beatNo, hero: n(p.w), unit: c.beatUnit, caption: !p.l ? c.beatAll : big ? c.beatBig : c.beatOk, ribbon: !p.l ? c.ribbon.beatAll : big ? c.ribbon.beatBig : c.ribbon.beatOk }
      : view === 'lost' ? { lead: who ? c.lost(who) : c.lostNo, hero: n(p.l), unit: c.beatUnit, caption: c.lostOk, ribbon: c.ribbon.lost }
        : { lead: who ? c.even(who) : c.evenNo, hero: n(all), unit: c.unit, caption: c.evenOk, ribbon: c.ribbon.even };
    return { ...base, ...say, versus: { label: c.record, me: c.me, them: who || c.friend, w: p.w, l: p.l }, topLabel: '', topName: '', topCount: '', art: null,
      facts: three(at, { label: c.rate, value: `${rate}%` }, streak ?? { label: c.all, value: c.count(n(d.plays)) }) };
  }
  if (view === 'rank' && d.rank) {
    const r = d.rank, g = gameName(r.game), placed = !!r.place && r.place <= 30;
    return { ...base, lead: placed ? c.rank(g) : c.rankPct(g), hero: placed ? (en ? `#${r.place}` : n(r.place!)) : n(r.pct), unit: placed ? c.place : c.pct,
      caption: r.place === 1 ? c.rankFirst : r.pct <= 1 ? c.rankTop : r.pct <= 10 ? c.rankMid : c.rankLow, ribbon: r.place === 1 ? c.ribbon.first : c.ribbon.rank,
      ...(g ? panel(c.rankGame, r.game, r.plays) : panel(c.top, d.top?.game, d.top?.plays ?? 0)), facts: three(night, days, streak, best, done, games) };
  }
  if (view === 'day' && d.day) {
    const [, m, day] = d.day.on.split('-').map(Number), owl = !!d.night && d.night >= d.plays * 0.3;
    return { ...base, lead: c.day(m, day), hero: n(d.day.plays), unit: c.unit, caption: d.day.plays >= 100 ? c.dayBig : d.day.plays >= 30 ? c.dayMid : c.dayLow, ribbon: owl ? c.ribbon.night : c.ribbon.day,
      ...panel(c.top, d.top?.game, d.top?.plays ?? 0), facts: three(night, days, { label: c.all, value: c.count(n(d.plays)) }) };
  }
  return { ...base, lead: c.lead, hero: n(d.plays), unit: c.unit, caption: en && d.plays === 1 ? 'game on PUZZLTHINK' : c.caption, ribbon: c.look[look],
    ...panel(c.top, d.top?.game, d.top?.plays ?? 0), facts: three(best, days, floor, done, games) };
}

/** The words that go out with the link, in the member's own voice. The friend's name is in them only when it is on the card. */
export function recapShareText(d: RecapData, view: RecapView, en: boolean, name: (key: string) => string, hide = false) {
  const t = cardText(d, view, en, name, hide), v = t.versus;
  const line = en ? `${t.lead} ${t.hero}${t.unit}${v || view === 'rank' ? '' : ` ${t.caption}`}` : `${t.lead} ${t.hero}${t.unit}${view === 'rank' ? '' : ` ${t.caption}`}`;
  const more = v
    ? (en ? `${v.w} wins, ${v.l} losses. What is your record?` : `우리 전적 ${v.w}승 ${v.l}패. 너는 누구를 제일 많이 이겼어?`)
    : [t.topName && (en ? `${t.topLabel}: ${t.topName}` : `${t.topLabel}: ${t.topName} ${t.topCount}`), en ? 'How about you?' : '너는 몇 판 했어?'].filter(Boolean).join(' · ');
  return { title: line, description: more, text: `${line}\n${more}\n${en ? '#MyPuzzleYear' : '#나의퍼즐결산'}` };
}
