// Server replay of a 슬리더링크 challenge run: rebuilds the board from its seed and plays the browser's moves on it.
import { generatePuzzle, hintEdges, isSolved } from './slitherlink.ts';

// Leaving the board no longer voids a clear (11/29): leaving pauses the run and its clock, and the player can resume it.
// Challenge run validation: a clear whose moves were not played out over the run the way a person plays is not counted
// (flag 'fast' or 'pace', shown with the 치팅 감시 notice and its appeal). Measured on the 3,000 clears since 11/21:
export const FLOOR_MS = 50_000; // 'fast': fastest clear on record 70.8 s
export const PACE_END_GAP_MS = 180_000; // 'pace' end_gap: last move this long before the finish (players: at most 58 s)
export const PACE_MAX_PER_SEC = 40; // 'pace' rate: more inputs than this inside one second (players: at most 31)
export const PACE_EVEN_CV = 0.15; // 'pace' even: 20+ taps whose gaps vary less than this (players: 0.67 or more)
export const PACE_EVEN_TAPS = 20;
export const PACE_TAP_MS = 150; // a gap this long or longer is a separate tap (shorter: the same drag or double tap)
export const PACE_MIN_INPUTS = 20; // 'pace' few: fewer inputs for the whole board (players: 79 or more)
export const PACE_BURST = 10; // 'pace' burst: one unbroken run of this many inputs or more under PACE_TAP_MS apart …
export const PACE_BURST_SHARE = 0.5; // … that is more than this share of all inputs (players: at most 15 %)
export const PACE_T_SLACK_MS = 10_000; // a move time past the real time since the start (pauses included) by more than this is not believed
// (11/30: compared with the paused-out run time it flagged two honest clears whose pause bookkeeping differed by 60–86 s)
// Suspicion signals: recorded with the run for review, they don't block the record.
export const MAX_FEW_ERASES = 10; // 10 or fewer lines taken back (15 of the first 97 clears, 4 of 41 players): may have worked it out first
export const MIN_MARK_MOVES = 1; // no ✕ at all …
export const MANY_ERASES = 10; // … with little erasing
export const MIN_MS = 120_000; // 11×11 under 2 minutes
export const WIPE_EDGES = 8; // one step clearing this many edges = a wipe (전체 지우기)
export const BURST_MARKS = 30; // ✕ placed back to back, with no line between and no pause
export const BURST_GAP_MS = 2_000; // a longer gap between ✕ steps is a pause
export const CLEAN_SHARE = 0.5; // share of the loop drawn in one streak without a wrong line or an erase
export const MAX_HINTS = 1;
export const MAX_STEPS = 5000;

export type Signals = {
  steps: number; lineAdds: number; wrongLines: number; wipes: number;
  /** Most ✕ placed back to back (no line move between, no pause over BURST_GAP_MS when step times are known), and how long it took. */
  markBurst: number; markBurstMs: number | null;
  /** Longest streak of correct lines with no wrong line or erase in between, as a share of the loop; and the same after the last wipe. */
  cleanShare: number; cleanAfterWipe: number | null;
  /** Time of the last wipe and of the whole run (client clock), when step times are known. */
  lastWipeMs: number | null; endMs: number | null;
  suspects: ('few_erases' | 'no_marks' | 'too_fast' | 'mark_burst' | 'wipe_clean' | 'clean_streak')[];
};
export type Pace = { inputs: number; endGap: number; perSec: number; taps: number; cv: number | null; burst: number; why: 'no_time' | 'late_time' | 'end_gap' | 'few' | 'rate' | 'burst' | 'even' | null };
/** 'left_board' is only on runs before 12/15 (the away rule). */
export type Flag = 'left_board' | 'fast' | 'pace';
export type Check = { cleared: boolean; hints: number; markMoves: number; eraseMoves: number; flag: Flag | null; signals: Signals & { pace: Pace } };

/** How a run's moves are spread over it (the same measure as logic_pace in the database). `times`: ms since the start, one per step, null if missing. */
export function paceOf(times: (number | null)[], tookMs: number, wallMs: number = tookMs): Pace {
  const known = times.filter((t): t is number => t !== null);
  const ts = [...new Set(known.filter((t) => t > 0))].sort((a, b) => a - b);
  const last = ts.length ? ts[ts.length - 1] : 0;
  let perSec = 0;
  for (let i = 0, j = 0; i < ts.length; i++) { while (ts[i] - ts[j] > 999) j++; perSec = Math.max(perSec, i - j + 1); }
  const gaps = ts.slice(1).map((t, i) => t - ts[i]).filter((g) => g >= PACE_TAP_MS);
  const mean = gaps.length ? gaps.reduce((a, b) => a + b, 0) / gaps.length : 0;
  const cv = gaps.length && mean ? Math.round((Math.sqrt(gaps.reduce((a, g) => a + (g - mean) ** 2, 0) / gaps.length) / mean) * 100) / 100 : null;
  let burst = 0;
  for (let i = 0, run = 0; i < ts.length; i++) { run = i > 0 && ts[i] - ts[i - 1] < PACE_TAP_MS ? run + 1 : 1; burst = Math.max(burst, run); }
  const endGap = tookMs - last;
  const why: Pace['why'] = known.length < times.length ? 'no_time'
    : last > Math.max(tookMs, wallMs) + PACE_T_SLACK_MS ? 'late_time'
    : !ts.length || endGap > PACE_END_GAP_MS ? 'end_gap'
    : ts.length < PACE_MIN_INPUTS ? 'few'
    : perSec > PACE_MAX_PER_SEC ? 'rate'
    : burst >= PACE_BURST && burst > ts.length * PACE_BURST_SHARE ? 'burst'
    : gaps.length >= PACE_EVEN_TAPS && cv !== null && cv < PACE_EVEN_CV ? 'even' : null;
  return { inputs: ts.length, endGap, perSec, taps: gaps.length, cv, burst, why };
}
const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);

/**
 * `steps`: `{ c: [[edge, 0|1|2], …] }` for a move, `{ h: [r, c] }` for a hint, each with an optional `t` (ms since the start, client clock).
 * `tookMs`: run time measured on the server (the time the board was open; pauses are left out, as in each step's `t`).
 */
export function checkRun(dots: number, seed: number, steps: unknown[], tookMs: number, wallMs: number = tookMs): Check {
  const puzzle = generatePuzzle(dots, seed);
  const marks = new Array<number>(puzzle.solution.length).fill(0);
  const locked = new Set<number>();
  let hints = 0, markMoves = 0, eraseMoves = 0, valid = steps.length <= MAX_STEPS;
  const loopLen = puzzle.solution.reduce((n, v) => n + (v ? 1 : 0), 0);
  let lineAdds = 0, wrongLines = 0, wipes = 0, lastWipeMs: number | null = null, endMs: number | null = null;
  let burst = 0, burstStart: number | null = null, lastMarkT: number | null = null, markBurst = 0, markBurstMs: number | null = null;
  let clean = 0, bestClean = 0, bestAfterWipe = 0;
  const times: (number | null)[] = [];
  for (const raw of valid ? steps : []) {
    const step = (raw ?? {}) as { c?: unknown; h?: unknown; t?: unknown };
    const t = typeof step.t === 'number' && Number.isFinite(step.t) ? step.t : null;
    times.push(t);
    if (t !== null) endMs = t;
    if (Array.isArray(step.h)) {
      const [r, c] = step.h as unknown[];
      if (!isInt(r) || !isInt(c) || ++hints > MAX_HINTS) { valid = false; break; }
      for (const e of hintEdges(puzzle, r, c)) { marks[e] = puzzle.solution[e] ? 1 : 2; locked.add(e); }
      burst = 0;
      continue;
    }
    if (!Array.isArray(step.c)) { valid = false; break; }
    let marked = false, erased = false, newMarks = 0, good = 0, bad = 0, cleared0 = 0;
    for (const change of step.c as unknown[]) {
      const [e, v] = Array.isArray(change) ? change : [];
      if (!isInt(e) || e < 0 || e >= marks.length || (v !== 0 && v !== 1 && v !== 2) || locked.has(e)) { valid = false; break; }
      if (v === 2 && marks[e] !== 2) { marked = true; newMarks++; }
      if (v !== 1 && marks[e] === 1) erased = true;
      if (v === 1 && marks[e] !== 1) { if (puzzle.solution[e]) good++; else bad++; }
      if (v === 0 && marks[e] !== 0) cleared0++;
      marks[e] = v;
    }
    if (!valid) break;
    if (marked) markMoves++;
    if (erased) eraseMoves++;
    lineAdds += good + bad; wrongLines += bad;
    if (cleared0 >= WIPE_EDGES) { wipes++; lastWipeMs = t; bestAfterWipe = 0; clean = 0; }
    // ✕ bursts: ✕-only steps back to back; a line move, an erase or a pause ends one.
    const markOnly = newMarks > 0 && good + bad === 0 && !erased;
    if (markOnly && (burst === 0 || t === null || lastMarkT === null || t - lastMarkT <= BURST_GAP_MS)) {
      if (burst === 0) burstStart = t;
      burst += newMarks;
    } else if (markOnly) { burst = newMarks; burstStart = t; }
    else if (good + bad > 0 || erased) burst = 0;
    if (markOnly) lastMarkT = t;
    if (burst > markBurst) { markBurst = burst; markBurstMs = t !== null && burstStart !== null ? t - burstStart : null; }
    // Clean streak: correct lines only; a wrong line or an erase starts over (✕ moves don't break it).
    if (bad || erased) clean = 0; else clean += good;
    bestClean = Math.max(bestClean, clean);
    if (wipes) bestAfterWipe = Math.max(bestAfterWipe, clean);
  }
  const cleared = valid && isSolved(puzzle, marks);
  const pace = paceOf(times, tookMs, wallMs);
  const flag: Flag | null = !cleared ? null
    : tookMs < FLOOR_MS ? 'fast'
    : pace.why ? 'pace' : null;
  const share = (n: number) => Math.round((n / Math.max(1, loopLen)) * 100) / 100;
  const cleanShare = share(bestClean), cleanAfterWipe = wipes ? share(bestAfterWipe) : null;
  const suspects: Signals['suspects'] = [];
  if (cleared && eraseMoves <= MAX_FEW_ERASES) suspects.push('few_erases');
  if (cleared && markMoves < MIN_MARK_MOVES && eraseMoves < MANY_ERASES) suspects.push('no_marks');
  if (cleared && tookMs < MIN_MS) suspects.push('too_fast');
  if (markBurst >= BURST_MARKS) suspects.push('mark_burst');
  if (cleanAfterWipe !== null && cleanAfterWipe >= CLEAN_SHARE) suspects.push('wipe_clean');
  if (cleanShare >= CLEAN_SHARE) suspects.push('clean_streak');
  const signals = { steps: steps.length, lineAdds, wrongLines, wipes, markBurst, markBurstMs, cleanShare, cleanAfterWipe, lastWipeMs, endMs, suspects, pace };
  return { cleared, hints, markMoves, eraseMoves, flag, signals };
}
