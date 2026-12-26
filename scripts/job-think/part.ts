// Checks one part of the question pool on its own, without loading the others:
//   node scripts/job-think/part.ts condition            the files more/ and round2–5/ of that part
//   node scripts/job-think/part.ts data 2 3             only rounds 2 and 3 (0 = more/)
import { ok, results } from './lib.ts';
import { checkForm, places } from './form.ts';
import type { JobDraft, JobExamId, JobQ, JobTypeId } from '../../src/content/job/types';

const PARTS: Record<string, [JobExamId, JobTypeId]> = { syllogism: ['gsat', 'syllogism'], condition: ['gsat', 'condition'], figure: ['gsat', 'figure'], code: ['gsat', 'code'], sequence: ['gsat', 'sequence'], verbal: ['gsat', 'verbal'], math: ['gsat', 'math'], data: ['gsat', 'data'], document: ['ncs', 'document'], ncsMath: ['ncs', 'math'], ncsData: ['ncs', 'data'], problem: ['ncs', 'problem'] };
const [part, ...only] = process.argv.slice(2);
if (!PARTS[part]) { console.log(`parts: ${Object.keys(PARTS).join(' ')}`); process.exit(1); }
const [exam, type] = PARTS[part];
const { prepare } = await import('../../src/content/job/prepare');
const all: JobQ[] = [];
for (const r of (only.length ? only : part === 'sequence' ? ['0'] : ['0', '2', '3', '4', '5'])) {
  const { q } = await import(`../../src/content/job/questions/${r === '0' ? 'more' : `round${r}`}/${part}`) as { q: JobDraft[] };
  const qs = prepare(exam, type, q);
  all.push(...qs);
  const p = places(qs);
  console.log(`${r === '0' ? 'more ' : `round${r}`} ${qs.length} questions · levels ${[1, 2, 3].map((l) => qs.filter((x) => x.level === l).length).join('/')} · ${qs.reduce((n, x) => n + x.sec, 0)}s · answer places ${p.at.join(' ')} · right choice is the longest ${p.longest} / shortest ${p.shortest} of ${p.text}`);
}
checkForm(all);
if (part === 'syllogism') { const [{ checkSyllogism }, { SYL, SYL_BOOL }] = [await import('./syllogism.ts'), await import('./specs/syllogism.ts')]; checkSyllogism(all, SYL, SYL_BOOL); }
else if (part === 'condition') { const [{ checkCondition }, { COND_MORE }] = [await import('./condition.ts'), await import('./specs/condition.ts')]; checkCondition(all, COND_MORE); }
else if (part === 'figure') (await import('./figure.ts')).checkFigure(all);
else if (part === 'code') (await import('./code.ts')).checkCode(all);
else if (part === 'sequence') (await import('./numbers.ts')).checkSequence(all);
else if (part === 'verbal' || part === 'document') (await import('./ncs.ts')).checkReading(all);
else {
  const { checkNumbers } = await import('./numbers.ts');
  const specs = part === 'math' || part === 'data' ? { ...(await import('./specs/gsat23.ts')).GSAT23, ...(await import('./specs/gsat45.ts')).GSAT45 } : part === 'problem' ? (await import('./specs/problem.ts')).NCS_PROBLEM : (await import('./specs/ncsMath.ts')).NCS_MATH;
  checkNumbers(all, specs);
}
const p = places(all);
ok('places', Math.max(...p.at) <= Math.max(2, Math.round(all.length * 0.35)), `one place holds ${Math.max(...p.at)} of ${all.length} keys`);
let bad = 0;
for (const [id, errs] of results) if (errs.length) { bad++; console.log(`✗ ${id}: ${errs.join(' | ')}`); }
console.log(`${all.length} questions, ${bad} failed`);
process.exit(bad ? 1 : 0);
