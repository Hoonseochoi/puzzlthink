import { prepare } from './prepare';
import type { JobDraft, JobExamId, JobQ, JobSetId, JobTypeId } from './types';
import { syllogism, syllogismMock } from './questions/syllogism';
import { condition, conditionMock } from './questions/condition';
import { figure, figureMock } from './questions/figure';
import { codes, codesMock } from './questions/code';
import { sequence } from './questions/sequence';
import { verbal, verbalMock } from './questions/verbal';
import { math, mathMock } from './questions/math';
import { data, dataMock } from './questions/data';
import { ncsProblem, ncsProblemMock } from './questions/ncsProblem';
import { ncsData, ncsDataMock, ncsMath, ncsMathMock } from './questions/ncsMath';
import { ncsVerbal, ncsVerbalMock } from './questions/ncsVerbal';

type Pool = Partial<Record<JobSetId, JobQ[]>>;
const pool = (exam: JobExamId, sets: Partial<Record<JobTypeId, JobDraft[]>>): Pool =>
  Object.fromEntries(Object.entries(sets).map(([type, drafts]) => [`${exam}/${type}`, prepare(exam, type as JobTypeId, drafts)]));

/** Practice questions by exam and type, in the order they are solved. */
export const PRACTICE: Pool = {
  ...pool('gsat', { syllogism, condition, figure, code: codes, sequence, verbal, math, data }),
  ...pool('ncs', { document: ncsVerbal, math: ncsMath, data: ncsData, problem: ncsProblem }),
};
/** The rest of the same pool: questions kept for the mock exams, so that a mock is not a set solved before. */
export const MOCK_Q: Pool = {
  ...pool('gsat', { syllogism: syllogismMock, condition: conditionMock, figure: figureMock, code: codesMock, verbal: verbalMock, math: mathMock, data: dataMock }),
  ...pool('ncs', { document: ncsVerbalMock, math: ncsMathMock, data: ncsDataMock, problem: ncsProblemMock }),
};
export const practiceOf = (set: JobSetId): JobQ[] => PRACTICE[set] ?? [];
export const mockOf = (set: JobSetId): JobQ[] => MOCK_Q[set] ?? [];
export const ALL_QUESTIONS: JobQ[] = [...Object.values(PRACTICE), ...Object.values(MOCK_Q)].flat();
export const questionById = (id: string) => ALL_QUESTIONS.find((q) => q.id === id);
