// OX:실력과운 — the fixed rules both the page and the tests read: the five stages, the clock, and when leaving voids a run.
// One wrong answer, or none in time, and the day's run ends there (owner, 12/28): a run is as long as it is right.
// The server keeps its own copy of the clock and has the last word; this file only decides what the page shows.

export type StageId = 1 | 2 | 3 | 4 | 5;
export const TOTAL = 20;
/** Question numbers of each stage: 3 · 4 · 5 · 4 · 4. */
export const STAGES: { id: StageId; from: number; to: number }[] = [
  { id: 1, from: 1, to: 3 }, { id: 2, from: 4, to: 7 }, { id: 3, from: 8, to: 12 }, { id: 4, from: 13, to: 16 }, { id: 5, from: 17, to: 20 },
];
export const stageOf = (idx: number): StageId => (STAGES.find((s) => idx >= s.from && idx <= s.to) ?? STAGES[4]).id;
/** A question that opens a stage (or the five-choice one): its world opens before it, by itself. */
export const opensWorld = (idx: number) => idx === TOTAL || STAGES.some((s) => s.from === idx);

/** Time to answer. */
export const ANSWER_MS = 10_000;
/** The question flies in before its clock starts: the server adds the same to the deadline. */
export const LEAD_MS = 600;
/** Time away from the screen during one question that is let go: a call banner, a slip of the thumb, the screen turning.
 *  Going to a browser, typing and coming back takes far longer. */
export const AWAY_GRACE_MS = 1_200;

/** What is left of the answering time, 0 … ANSWER_MS. `deadline` and `now` on the same clock. */
export const leftOf = (deadline: number, now: number) => Math.max(0, Math.min(ANSWER_MS, deadline - now));
/** The number on the clock: 10 … 1, and 0 only when the time is up. */
export const secondsOf = (left: number) => Math.ceil(left / 1000);

/** Adds up the time a question was off the screen: short looks away add up, so many of them don't slip through. */
export type Away = { total: number; since: number | null };
export const HERE: Away = { total: 0, since: null };
export const goAway = (a: Away, now: number): Away => (a.since === null ? { ...a, since: now } : a);
export const comeBack = (a: Away, now: number): Away => (a.since === null ? a : { total: a.total + Math.max(0, now - a.since), since: null });
export const awayMs = (a: Away, now: number) => a.total + (a.since === null ? 0 : Math.max(0, now - a.since));
export const isVoid = (a: Away, now: number) => awayMs(a, now) > AWAY_GRACE_MS;

/** An answer: O, X, or one of five on the last question. */
export type Pick = 'O' | 'X' | 1 | 2 | 3 | 4 | 5;
export const picksOf = (five: boolean): Pick[] => (five ? [1, 2, 3, 4, 5] : ['O', 'X']);

/** Shares in whole percent that add up to 100 (largest remainders), or null while too few people have answered. */
export const MIN_SHARE = 10;
export function percents(counts: number[], min = MIN_SHARE): number[] | null {
  const all = counts.reduce((a, b) => a + b, 0);
  if (all < min) return null;
  const raw = counts.map((c) => (c / all) * 100), out = raw.map(Math.floor);
  const order = raw.map((r, i) => [r - out[i], i] as const).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0, left = 100 - out.reduce((a, b) => a + b, 0); k < left; k++) out[order[k][1]] += 1;
  return out;
}

/** What to say about the others at this question. Only real counts: with a handful of players no "N명을 제쳤어요" of nought. */
export type Beat = { /** out before me, or slower to the same question */ beaten: number; /** others who have played today */ players: number; /** of them, past this question */ past: number };
export type BeatLine = { kind: 'first' } | { kind: 'none'; players: number } | { kind: 'beaten'; beaten: number; up: number };
export function beatLine(now: Beat, before: Beat | null): BeatLine {
  if (now.players === 0) return { kind: 'first' };
  if (now.beaten === 0) return { kind: 'none', players: now.players };
  return { kind: 'beaten', beaten: now.beaten, up: Math.max(0, now.beaten - (before?.beaten ?? 0)) };
}

/** What the crowd did, told once the answer is locked. `rare`: right where most were not; `many`: wrong together with at least half. */
export type CrowdLine = { kind: 'few'; n: number } | { kind: 'rare' | 'right' | 'many' | 'missed'; pct: number };
export function crowdLine(counts: number[], right: number, mine: number): CrowdLine {
  const pct = percents(counts);
  if (!pct) return { kind: 'few', n: counts.reduce((a, b) => a + b, 0) };
  if (mine === right) return { kind: pct[right] < 50 ? 'rare' : 'right', pct: pct[right] };
  return mine >= 0 && pct[mine] >= 50 ? { kind: 'many', pct: pct[mine] } : { kind: 'missed', pct: pct[right] };
}
/** Seconds with one decimal, cut off, never rounded up. */
export const fmtSecs = (ms: number) => { const t = Math.floor(ms / 100), m = Math.floor(t / 600), s = Math.floor((t % 600) / 10); return m ? `${m}:${String(s).padStart(2, '0')}.${t % 10}` : `${s}.${t % 10}`; };
/** What a place of a day adds to the ranking over all days: 1st 10 … 10th 1, 0 below, and 0 without a question passed. The server
 *  gives them when the day is closed (…_ox_points.sql). */
export const pointsOf = (rank: number, score: number) => (score > 0 ? Math.max(0, 11 - rank) : 0);
/** How far a run got, for the word on the result: 0 at the first stage … 5 all twenty. */
export const reachOf = (score: number) => (score >= TOTAL ? 5 : score >= 16 ? 4 : score >= 12 ? 3 : score >= 7 ? 2 : score >= 3 ? 1 : 0);
/** The run without a word about the questions: one square a question, one line a stage, blanks for what was not reached. */
export function squares(marks: boolean[]): string {
  return STAGES.map((s) => Array.from({ length: s.to - s.from + 1 }, (_, i) => { const m = marks[s.from + i - 1]; return m === undefined ? '▫️' : !m ? '❌' : s.from + i === TOTAL ? '👑' : '⭕'; }).join('')).join('\n');
}
