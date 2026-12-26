import { prepare } from './prepare';
import type { JobQ, JobTypeId } from './types';
import { syllogism, syllogismMock } from './questions/syllogism';
import { condition, conditionMock } from './questions/condition';
import { figure, figureMock } from './questions/figure';
import { codes, codesMock } from './questions/code';
import { sequence } from './questions/sequence';
import { verbal, verbalMock } from './questions/verbal';
import { math, mathMock } from './questions/math';
import { data, dataMock } from './questions/data';
import { ncsProblem, ncsProblemMock } from './questions/ncsProblem';
import { ncsMath, ncsMathMock } from './questions/ncsMath';
import { ncsVerbal, ncsVerbalMock } from './questions/ncsVerbal';

/** Practice questions by type, in the order they are solved. */
export const PRACTICE: Record<JobTypeId, JobQ[]> = {
  syllogism: prepare('syllogism', syllogism), condition: prepare('condition', condition), figure: prepare('figure', figure), code: prepare('code', codes), sequence: prepare('sequence', sequence), verbal: prepare('verbal', verbal),
  math: prepare('math', math), data: prepare('data', data),
  'ncs-problem': prepare('ncs-problem', ncsProblem), 'ncs-math': prepare('ncs-math', ncsMath), 'ncs-verbal': prepare('ncs-verbal', ncsVerbal),
};
/** Questions only the mock exams use. */
export const MOCK_Q: Partial<Record<JobTypeId, JobQ[]>> = {
  syllogism: prepare('syllogism', syllogismMock), condition: prepare('condition', conditionMock), figure: prepare('figure', figureMock), code: prepare('code', codesMock), verbal: prepare('verbal', verbalMock),
  math: prepare('math', mathMock), data: prepare('data', dataMock),
  'ncs-problem': prepare('ncs-problem', ncsProblemMock), 'ncs-math': prepare('ncs-math', ncsMathMock), 'ncs-verbal': prepare('ncs-verbal', ncsVerbalMock),
};
export const ALL_QUESTIONS: JobQ[] = [...Object.values(PRACTICE).flat(), ...Object.values(MOCK_Q).flat()];
export const questionById = (id: string) => ALL_QUESTIONS.find((q) => q.id === id);
