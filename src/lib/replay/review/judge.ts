// The part of the advice every game shares: each game supplies my moves and a judge for one of them (games.ts), and
// this picks what to tell the player. A quick look at every move first, then a longer one at the moves that stand out.
import type { Better, PointKind, Review, ReviewPoint } from './types';

/** My chance of winning (0…1; exactly 1 or 0 only when it is forced) with the best move and with mine. */
export type Verdict = { best: number; mine: number; better: Better; topic: (kind: PointKind) => string };
export type Turn = {
  at: number; from: number;
  /** null: nothing to say about this one (the only move, or no judgement). `ms` is about how long to think. */
  judge: (ms: number) => Verdict | null;
  /** The move ended the game (or the round) in my favour. */
  won?: boolean;
};

export type ReviewPace = { quickMs: number; deepMs: number; totalMs: number };
export const PACE: ReviewPace = { quickMs: 90, deepMs: 450, totalMs: 9000 };
/** Phones think for less time, so that the battery and the page do not feel it. */
export const PHONE_PACE: ReviewPace = { quickMs: 60, deepMs: 300, totalMs: 6000 };

const NOTICE = 0.15; // a smaller drop is within what a short search can tell
const DEEP = 4; // how many get the longer look
const SHOWN = 3;

/** A score from a search as a winning chance. `scale` is what a clear but not decisive edge is worth. */
export const chance = (score: number, scale: number) => Math.min(0.95, Math.max(0.05, 1 / (1 + Math.exp(-score / scale))));
/** A win the search found without trying every reply. */
export const SURE = 0.97;

const kindOf = (v: Verdict): PointKind => (v.best === 1 ? 'win' : v.mine === 0 ? 'save' : 'swing');

/** One move that cannot be judged is left out ('failed'); the rest of the game is still reviewed. */
const look = (turn: Turn, ms: number): Verdict | null | 'failed' => { try { return turn.judge(ms); } catch { return 'failed'; } };

/** Yields the share done (0…1) between moves, so a page without workers can breathe; returns the review. Throws when not one move could be judged. */
export function* reviewTurns(all: Turn[], pace: ReviewPace = PACE): Generator<number, Review> {
  const start = Date.now(), quickEnd = start + pace.totalMs * 0.65, end = start + pace.totalMs;
  // The later moves decide more games: when there is no time for all, the earliest go unread.
  const seen: { turn: Turn; v: Verdict | null }[] = [];
  const order = [...all].reverse();
  let failed = 0;
  for (const [i, turn] of order.entries()) {
    if (i && Date.now() > quickEnd) break;
    const v = turn.won ? null : look(turn, pace.quickMs);
    if (v === 'failed') failed += 1;
    seen.push({ turn, v: v === 'failed' ? null : v });
    yield (0.8 * (i + 1)) / order.length;
  }
  if (failed && failed === seen.length) throw new Error('no move could be judged');
  seen.reverse();

  // A win I "missed" is no miss if I still had it on my next move (a slower way to the same win) or won with that move.
  const missed = (i: number, v: Verdict) => {
    const next = seen[i + 1];
    return v.best < SURE || !next || !(next.turn.won || (next.v && next.v.best >= SURE));
  };
  const drop = (v: Verdict) => v.best - v.mine;
  const suspects = seen.flatMap((s, i) => (s.v && drop(s.v) >= NOTICE && missed(i, s.v) ? [{ ...s, v: s.v, i }] : []))
    .sort((a, b) => drop(b.v) - drop(a.v) || b.turn.at - a.turn.at).slice(0, DEEP);

  const points: ReviewPoint[] = [];
  for (const [k, s] of suspects.entries()) {
    // The longer look has the last word; out of time, the first look stands.
    const v = Date.now() < end ? look(s.turn, pace.deepMs) : s.v;
    if (v === 'failed') failed += 1;
    else if (v && drop(v) >= NOTICE && missed(s.i, v)) points.push({ at: s.turn.at, from: s.turn.from, kind: kindOf(v), drop: drop(v), better: v.better, topic: v.topic(kindOf(v)) });
    yield 0.8 + (0.2 * (k + 1)) / suspects.length;
  }
  points.sort((a, b) => b.drop - a.drop || b.at - a.at);
  const top = points[0], shown = points.slice(0, SHOWN).sort((a, b) => a.at - b.at);
  return { points: shown, turning: top ? shown.indexOf(top) : -1, judged: seen.length - failed, total: all.length };
}
