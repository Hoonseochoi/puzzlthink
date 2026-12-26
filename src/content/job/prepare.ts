import type { JobDraft, JobExamId, JobQ, JobTypeId } from './types';

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const num = (s: string) => Number(s.replace(/[^0-9.-]/g, ''));

/** Drafts (right choice first) → the questions the reader sees. Pure: the same draft always gives the same order. */
export function prepare(exam: JobExamId, type: JobTypeId, drafts: JobDraft[]): JobQ[] {
  return drafts.map(({ order = 'mix', answer = 0, at: place, ...d }) => {
    const n = d.figs?.length ?? d.choices.length;
    let idx = Array.from({ length: n }, (_, i) => i);
    if (order === 'num') idx.sort((a, b) => num(d.choices[a]) - num(d.choices[b]));
    else if (order === 'set') idx.sort((a, b) => d.choices[a].length - d.choices[b].length || d.choices[a].localeCompare(d.choices[b], 'ko'));
    else if (order === 'mix') {
      // The right answer's place comes straight from the id's hash; the others keep a hashed order around it.
      const rest = idx.filter((i) => i !== answer).sort((a, b) => hash(`${d.id}:${a}`) - hash(`${d.id}:${b}`));
      const at = place ?? hash(`${d.id}*`) % n;
      idx = [...rest.slice(0, at), answer, ...rest.slice(at)];
    }
    return { ...d, exam, type, choices: d.figs ? [] : idx.map((i) => d.choices[i]), figs: d.figs && idx.map((i) => d.figs![i]), answer: idx.indexOf(answer) };
  });
}
