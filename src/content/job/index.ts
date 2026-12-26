import { prepare } from './prepare';
import { PAPERS } from './papers';
import type { JobDraft, JobExamId, JobQ, JobSetId, JobTypeId } from './types';
import { syllogism } from './questions/syllogism';
import { condition } from './questions/condition';
import { figure } from './questions/figure';
import { codes } from './questions/code';
import { sequence } from './questions/sequence';
import { verbal } from './questions/verbal';
import { math } from './questions/math';
import { data } from './questions/data';
import { ncsProblem } from './questions/ncsProblem';
import { ncsData, ncsMath } from './questions/ncsMath';
import { ncsVerbal } from './questions/ncsVerbal';
import { q as syllogism2 } from './questions/more/syllogism';
import { q as condition2 } from './questions/more/condition';
import { q as figure2 } from './questions/more/figure';
import { q as codes2 } from './questions/more/code';
import { q as sequence2 } from './questions/more/sequence';
import { q as verbal2 } from './questions/more/verbal';
import { q as math2 } from './questions/more/math';
import { q as data2 } from './questions/more/data';
import { q as document2 } from './questions/more/document';
import { q as ncsMath2 } from './questions/more/ncsMath';
import { q as ncsData2 } from './questions/more/ncsData';
import { q as problem2 } from './questions/more/problem';

type Packs = Partial<Record<JobSetId, JobQ[][]>>;
const packs = (exam: JobExamId, sets: Partial<Record<JobTypeId, JobDraft[][]>>): Packs =>
  Object.fromEntries(Object.entries(sets).map(([type, list]) => [`${exam}/${type}`, list.map((drafts) => prepare(exam, type as JobTypeId, drafts))]));

/** Practice questions by exam and type, in 묶음 of about ten, each from easy to hard. */
const PRACTICE: Packs = {
  ...packs('gsat', { syllogism: [syllogism, syllogism2], condition: [condition, condition2], figure: [figure, figure2], code: [codes, codes2], sequence: [sequence, sequence2], verbal: [verbal, verbal2], math: [math, math2], data: [data, data2] }),
  ...packs('ncs', { document: [ncsVerbal, document2], math: [ncsMath, ncsMath2], data: [ncsData, ncsData2], problem: [ncsProblem, problem2] }),
};
export const packsOf = (set: JobSetId): JobQ[][] => PRACTICE[set] ?? [];
export const practiceOf = (set: JobSetId): JobQ[] => packsOf(set).flat();
/** Questions kept for the mock exams are not in the practice sets, so that a mock is not a set solved before. */
export const ALL_QUESTIONS: JobQ[] = [...Object.values(PRACTICE).flat(2), ...Object.values(PAPERS).flatMap((p) => p.flatMap((s) => s.questions))];
export const questionById = (id: string) => ALL_QUESTIONS.find((q) => q.id === id);
