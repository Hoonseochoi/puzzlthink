// 퍼즐스테이지: judging a hit, the score, the fever and the grade. No DOM and no audio here, so the rules can be read
// (and tested) on their own; the stage screen (components/puzzleStage) only feeds it times.

export type Judge = 'perfect' | 'great' | 'good' | 'miss';
/** PERFECT · GREAT · GOOD · MISS, in milliseconds either side of the note. */
export const WINDOW = { perfect: 40, great: 80, good: 130 } as const;
/** Past this a note counts as missed and leaves the lane. */
export const MISS_MS = WINDOW.good;

/** How much of a note each judgement is worth, for the accuracy and so the grade. GREAT까지는 다 맞은 것으로 쳐요 (owner 12/30); PERFECT는 점수에서 달라요.
 *  stage_acc() on the server is the same rule. */
export const WORTH: Record<Judge, number> = { perfect: 1, great: 1, good: 0.35, miss: 0 };
/** Score of one note before the combo bonus and the fever. */
export const VALUE: Record<Judge, number> = { perfect: 1200, great: 840, good: 400, miss: 0 };
/** Added for every note of a combo, up to this many. */
const COMBO_STEP = 3, COMBO_CAP = 200;

/** The judgement for a hit `dt` ms away from the note (negative = early), or null when it is too far to be a hit. */
export function judgeOf(dt: number): Judge | null {
  const a = Math.abs(dt);
  if (a <= WINDOW.perfect) return 'perfect';
  if (a <= WINDOW.great) return 'great';
  if (a <= WINDOW.good) return 'good';
  return null;
}

/** 콤보 100이면 피버, 피버 동안 점수 2배 (owner 12/28). */
export const FEVER_COMBO = 100, FEVER_MULT = 2;
/** How long one fever lasts, in bars. */
export const FEVER_BARS = 8;

export const GRADES = ['S', 'A', 'B', 'C', 'D'] as const;
export type Grade = (typeof GRADES)[number];
/** 등급은 노트를 맞춘 비율로 (acc = 0…1). stage_grade() on the server is the same rule. */
export function gradeOf(acc: number): Grade {
  if (acc >= 0.95) return 'S';
  if (acc >= 0.88) return 'A';
  if (acc >= 0.78) return 'B';
  if (acc >= 0.6) return 'C';
  return 'D';
}

export type Tally = Record<Judge, number>;
export const emptyTally = (): Tally => ({ perfect: 0, great: 0, good: 0, miss: 0 });

/** Accuracy over the notes judged so far, 0…1. Nothing judged yet = 1 (the bar starts full). */
export function accuracyOf(t: Tally): number {
  const n = t.perfect + t.great + t.good + t.miss;
  if (!n) return 1;
  return (t.perfect * WORTH.perfect + t.great * WORTH.great + t.good * WORTH.good) / n;
}

/** What one note adds to the score. `combo` is the combo it lands on (1 for the first). */
export function scoreOf(judge: Judge, combo: number, fever: boolean): number {
  if (judge === 'miss') return 0;
  const bonus = Math.min(combo, COMBO_CAP) * COMBO_STEP;
  return Math.round((VALUE[judge] + bonus) * (fever ? FEVER_MULT : 1));
}

export type Outcome = {
  score: number; acc: number; grade: Grade; tally: Tally; maxCombo: number; /** judged in all: every note, and the tail of every hold */ notes: number;
  /** median of how far off the hits were, ms (negative = early): what the stage offers to correct */ off: number;
  /** the plain average of the same, ms (negative = early) */ avg: number;
  /** how many of the hits were early / late (GREAT and GOOD only), to tell the player to shift their timing */
  fast: number; slow: number;
  /** every note hit, no miss */ full: boolean;
  /** every note PERFECT */ allPerfect: boolean;
  /** how often the fever ran */ fevers: number;
};
