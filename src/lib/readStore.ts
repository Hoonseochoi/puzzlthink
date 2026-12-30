// Which article to offer now (reads.ts has the lists), and what this browser already showed or opened: a piece that was
// opened rests for two weeks, one that was shown three times without a tap is not offered again. Kept in localStorage
// only; the server never learns of it.
import type { GameId } from './stats';
import { readsFor, type Read, type ReadMoment } from './reads';

const KEY = 'pt-reads';
const REST_MS = 14 * 86_400_000;
const MAX_SHOWN = 3;

type Store = {
  /** href → [times shown since it was last opened, when it was last opened (ms, 0 = never)] */
  seen: Record<string, [number, number]>;
  /** "game:level" → this browser's best clear (ms) */
  best: Record<string, number>;
};

function load(): Store {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Store>;
    return { seen: s.seen ?? {}, best: s.best ?? {} };
  } catch { return { seen: {}, best: {} }; }
}
function save(s: Store) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: every visit is the first */ } }

export const guideRead = (path: string): Read => ({ kind: 'guide', href: `${path}/guide`, ko: '다시 해볼까요?', en: 'Then try again' });

/**
 * The one piece to offer, or null. The game's guide comes first; the next times a different piece, the least shown one
 * first; the guide again once the list has nothing new. A personal best, a ranking and a 복기 (which has its own guide link) never fall
 * back on the guide.
 */
export function pickRead(path: string, moment: ReadMoment): Read | null {
  const guide = moment === 'best' || moment === 'rank' || moment === 'replay' ? null : guideRead(path);
  const { seen } = load();
  if (guide && !seen[guide.href]) return guide;
  const now = Date.now();
  const fresh = readsFor(path, moment).filter(({ href }) => {
    const [shown, opened] = seen[href] ?? [0, 0];
    return shown < MAX_SHOWN && now - opened > REST_MS;
  });
  const least = Math.min(...fresh.map(({ href }) => seen[href]?.[0] ?? 0));
  return fresh.find(({ href }) => (seen[href]?.[0] ?? 0) === least) ?? guide;
}

export function noteShown({ href }: Read) {
  const s = load();
  const [shown, opened] = s.seen[href] ?? [0, 0];
  s.seen[href] = [shown + 1, opened];
  save(s);
}
export function noteOpened({ href }: Read) {
  const s = load();
  s.seen[href] = [0, Date.now()];
  save(s);
}

/** Whether this clear beats this browser's earlier best on the same game and level (the first clear beats nothing). */
export function isOwnBest(game: GameId, level: string, ms: number): boolean {
  const best = load().best[`${game}:${level}`];
  return ms > 0 && best !== undefined && ms < best;
}
export function noteClear(game: GameId, level: string, ms: number) {
  const s = load(), key = `${game}:${level}`;
  if (!(ms > 0) || (s.best[key] !== undefined && s.best[key] <= ms)) return;
  s.best[key] = ms;
  save(s);
}
