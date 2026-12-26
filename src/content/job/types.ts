// Schema of 취업띵크 (/[locale]/job): practice questions, mock exams and articles for Korean aptitude tests (GSAT, NCS).
// Korean only. Questions are our own; none is taken from a real or commercial test. Every key is recomputed by
// scripts/job-think/check.ts from the text and data written here, so run it after any change to a question.
import type { GTReference, GTSection } from '@/content/game-theory/types';

export type JobTypeId =
  | 'syllogism' | 'condition' | 'figure' | 'code' | 'sequence' | 'verbal' // 추리
  | 'math' | 'data' // 수리
  | 'document' | 'problem'; // 의사소통, 문제해결

/** An exam of the section. A new one (SKCT, PSAT …) is an id here, an entry in exams.ts, its sets in info.ts and index.ts. */
export type JobExamId = 'gsat' | 'ncs';
/** A practice set: one question format as one exam asks it, with that exam's own questions and pace. Also its address. */
export type JobSetId = `${JobExamId}/${JobTypeId}`;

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
  exam: JobExamId;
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
 * ㄱㄴㄷ sets by size, 'keep' leaves them (then `answer` must be given). `at` fixes the right answer's place (from 0)
 * in a 'mix', where the ids would leave one place holding too many of a type's answers.
 */
export type JobDraft = Omit<JobQ, 'answer' | 'type' | 'exam'> & { order?: 'mix' | 'num' | 'set' | 'keep'; answer?: number; at?: number };

/** What a set needs besides reading: nothing, the board on screen, or the memo pad (figures to work out). */
export type JobWork = 'eye' | 'board' | 'memo';

export type JobTypeInfo = {
  exam: JobExamId;
  id: JobTypeId;
  /** An area of the exam (exams.ts). */
  area: string;
  name: string;
  /** The search it answers ('GSAT 조건추리 문제'): the H1 and the head of the title. */
  query: string;
  /** One line for cards. */
  short: string;
  /** Shown above the questions: what is asked, and the usual trap. */
  how: string;
  trap: string;
  work: JobWork;
  meta: { title: string; description: string; keywords: string[] };
  /** How to use the page's tools. */
  lead: string;
  /** The guide under the set: method, table of rules. */
  sections: GTSection[];
};

export type JobMock = {
  id: string;
  exam: JobExamId;
  round: number;
  title: string;
  meta: { title: string; description: string; keywords: string[] };
  lead: string;
  /** The printable file in the private bucket job-pdf (members only). `of` is the exam it was made from (scripts/job-think/pdf.ts). */
  pdf: { file: string; name: string; pages: number; kb: number; of: string };
  /** Practice questions shown on its page as samples: never questions of the mock itself. */
  samples: string[];
  /** Why this shape: counts, time and where they come from. */
  shape: string[];
  /** What this round is about, in a line of its page: tells the rounds apart without giving a question away. */
  topics?: string;
  refs: GTReference[];
  sections: { name: string; minutes: number; questions: JobQ[] }[];
};

/** What the cover of a mock needs to know, without its questions. `sections`: '수리 20'. */
export type MockCard = Pick<JobMock, 'id' | 'exam' | 'round' | 'title' | 'pdf'> & { n: number; minutes: number; sections: string[] };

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
  practice: JobSetId[];
  related: string[];
  refs: GTReference[];
};
