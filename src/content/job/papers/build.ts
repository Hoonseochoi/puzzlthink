// A mock exam's paper from its drafts: the sections, in the order the questions are asked. One file per paper (gsat-1.ts …),
// so that the print page loads only the paper it prints.
import { prepare } from '../prepare';
import type { JobDraft, JobMock, JobTypeId } from '../types';

type Drafts<T extends JobTypeId> = Record<T, JobDraft[]>;
export type Paper = JobMock['sections'];

/** 수리 20 in 30 minutes, 추리 30 in 30 minutes. */
export const gsatPaper = (d: Drafts<'math' | 'data' | 'syllogism' | 'condition' | 'figure' | 'code' | 'verbal'>): Paper => {
  const of = (...types: (keyof typeof d)[]) => types.flatMap((t) => prepare('gsat', t, d[t]));
  return [
    { name: '수리', minutes: 30, questions: of('math', 'data') },
    { name: '추리', minutes: 30, questions: of('syllogism', 'condition', 'figure', 'code', 'verbal') },
  ];
};
/** 30 questions in 30 minutes: 의사소통 10, 수리 10, 문제해결 10. */
export const ncsPaper = (d: Drafts<'document' | 'math' | 'data' | 'problem'>): Paper => [
  { name: '직업기초능력', minutes: 30, questions: (['document', 'math', 'data', 'problem'] as const).flatMap((t) => prepare('ncs', t, d[t])) },
];
