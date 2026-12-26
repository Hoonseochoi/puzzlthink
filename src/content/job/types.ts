// Schema of 취업띵크 (/[locale]/job): practice questions, mock exams and articles for Korean aptitude tests (GSAT, NCS).
// Korean only. Questions are our own; none is taken from a real or commercial test. Every key is recomputed by
// scripts/job-think/check.ts from the text and data written here, so run it after any change to a question.
import type { GTReference, GTSection } from '@/content/game-theory/types';

export type JobTypeId =
  | 'syllogism' | 'condition' | 'figure' | 'code' | 'sequence' | 'verbal' // 추리
  | 'math' | 'data' // 수리
  | 'ncs-problem' | 'ncs-math' | 'ncs-verbal'; // NCS

/**
 * A drawn figure: a family of cells (src/components/job/figures.tsx) and which of them are black ('1').
 * grid3 / grid4: squares, row by row. wheel8: 8 sectors, clockwise from the top. wheel16: outer ring (8), then inner ring (8).
 * tri8: a square cut by its diagonals and midlines, clockwise from the top. tri16: 2×2 squares, each cut by its diagonals
 * (top, right, bottom, left).
 */
export type FigFamily = 'grid3' | 'grid4' | 'wheel8' | 'wheel16' | 'tri8' | 'tri16';
export type Fig = { f: FigFamily; s: string };

export type JobTable = { caption?: string; unit?: string; head: string[]; rows: (string | number)[][]; note?: string };
export type JobChart = { kind: 'bar' | 'line'; caption?: string; unit?: string; x: string[]; series: { name: string; v: number[] }[] };

/** What the player can fill in before choosing. `done` is the finished board, shown with the explanation. */
export type JobBoard =
  /** Tokens go into slots. line: left to right; stack: top to bottom; round: around a table; rows: `cols` per row. */
  | { kind: 'slots'; layout: 'line' | 'stack' | 'round' | 'rows'; cols?: number; slots: string[]; tokens: string[]; done?: string[] }
  /** A ○/✕ table; `done` has one character per cell, row by row: 'O', 'X' or '.'. */
  | { kind: 'grid'; rows: string[]; cols: string[]; done?: string };

export type CodeFlow = { from: string; ops: string[]; to: string };

export type JobQ = {
  id: string;
  type: JobTypeId;
  /** 1 (warm-up) to 3 (test level or above). */
  level: 1 | 2 | 3;
  /** Pace guide in seconds. */
  sec: number;
  /** 발문. */
  ask: string;
  /** Questions sharing the same material (one table, one diagram) carry the same group id and stand next to each other. */
  group?: string;
  intro?: string;
  /** Numbered or bulleted conditions / premises. */
  given?: string[];
  /** 명제: the contrapositive (모든) or the converse (어떤) of each premise, shown when its card is tapped. */
  flip?: (string | null)[];
  passage?: string[];
  /** ㄱ, ㄴ, ㄷ … */
  lines?: string[];
  tables?: JobTable[];
  charts?: JobChart[];
  /** 도형추리: nine cells, the last one null (the '?'). */
  matrix?: (Fig | null)[];
  /** 도식추리: the worked flows (the same for the whole group) and the flow asked. */
  code?: { flows: CodeFlow[]; ask: CodeFlow };
  /** 수열: the terms, '?' for the blank. */
  series?: string[];
  board?: JobBoard;
  choices: string[];
  /** 도형추리: the drawn choices (then `choices` holds nothing). */
  figs?: Fig[];
  /** Index in choices / figs. */
  answer: number;
  /** The explanation, one step per paragraph. */
  why: string[];
  /** 함정 or 빠른 풀이. */
  tip?: string;
};

/**
 * How a question is written down: the right choice FIRST, then the wrong ones. `prepare` (./prepare.ts) puts them in the
 * order the reader sees: 'mix' shuffles by the question's id (always the same way), 'num' sorts numbers, 'set' sorts
 * ㄱㄴㄷ sets by size, 'keep' leaves them (then `answer` must be given).
 */
export type JobDraft = Omit<JobQ, 'answer' | 'type'> & { order?: 'mix' | 'num' | 'set' | 'keep'; answer?: number };

export type JobTypeInfo = {
  id: JobTypeId;
  name: string;
  /** Where it appears. */
  exam: 'GSAT' | 'NCS' | '공통';
  area: string;
  /** One line for cards. */
  short: string;
  meta: { title: string; description: string; keywords: string[] };
  lead: string;
  /** The guide under the set: how the type works, method, traps. */
  sections: GTSection[];
};

export type JobMock = {
  id: string;
  exam: 'GSAT' | 'NCS';
  round: number;
  title: string;
  meta: { title: string; description: string; keywords: string[] };
  lead: string;
  /** Why this shape: counts, time and where they come from. */
  shape: string[];
  refs: GTReference[];
  sections: { name: string; minutes: number; questions: JobQ[] }[];
};

export type JobArticle = {
  slug: string;
  updated: string;
  published: string;
  tag: 'GSAT' | 'NCS' | '공통';
  meta: { title: string; description: string; keywords: string[] };
  title: string;
  lead: string;
  summary: string;
  intro: string[];
  sections: GTSection[];
  /** Practice questions solved inside the article, after the section with this id. */
  embeds: { after: string; question: string }[];
  practice: JobTypeId[];
  related: string[];
  refs: GTReference[];
};
