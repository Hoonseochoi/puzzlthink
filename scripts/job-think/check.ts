// Recomputes the key of every 취업띵크 question from its own text and data. Run after any change to a question:
//   node scripts/job-think/check.ts
import { existsSync, statSync } from 'node:fs';
import { mockHash, ok, results } from './lib.ts';
import { checkSyllogism } from './syllogism.ts';
import { checkCondition } from './condition.ts';
import { COND } from './condition-specs.ts';
import { checkFigure } from './figure.ts';
import { checkCode } from './code.ts';
import { NUMS, checkNumbers, checkSequence } from './numbers.ts';
import { NCS, checkGrid, checkReading } from './ncs.ts';
import { checkForm } from './form.ts';
import { SYL, SYL_BOOL } from './specs/syllogism.ts';
import { COND_MORE } from './specs/condition.ts';
import { GSAT23 } from './specs/gsat23.ts';
import { GSAT45 } from './specs/gsat45.ts';
import { NCS_MATH } from './specs/ncsMath.ts';
import { NCS_PROBLEM } from './specs/problem.ts';

const { ALL_QUESTIONS } = await import('../../src/content/job/index');
/** Questions of these sets ('ncs/data'), or of a type in every exam ('figure'). */
const of = (...sets: string[]) => ALL_QUESTIONS.filter((q) => sets.includes(q.type) || sets.includes(`${q.exam}/${q.type}`));
checkSyllogism(of('syllogism'), SYL, SYL_BOOL);
checkCondition(of('condition'), { ...COND, ...COND_MORE });
checkFigure(of('figure'));
checkCode(of('code'));
checkSequence(of('sequence'));
checkNumbers(of('gsat/math', 'gsat/data'), { ...NUMS, ...GSAT23, ...GSAT45 });
checkNumbers(of('ncs/math', 'ncs/data'), { ...NCS, ...NCS_MATH });
const READ = ['np-06', 'np-09'];
const reading = [...of('verbal', 'document'), ...of('problem').filter((q) => READ.includes(q.id))];
checkNumbers(of('problem').filter((q) => !READ.includes(q.id)), { ...NCS, ...NCS_PROBLEM });
checkReading(reading);
checkGrid(ALL_QUESTIONS.find((q) => q.id === 'np-03')!);
checkForm(ALL_QUESTIONS);
ok('ids', new Set(ALL_QUESTIONS.map((q) => q.id)).size === ALL_QUESTIONS.length, 'repeated id');
// No answer place may hold more than about 40% of a type's keys (practice and mock together), or guessing it pays.
const keys = new Map<string, number[]>();
for (const q of ALL_QUESTIONS) { const k = `${q.exam}/${q.type}`; keys.set(k, [...(keys.get(k) ?? []), q.answer]); }
const share = [...keys].map(([k, a]) => { const top = Math.max(...[0, 1, 2, 3, 4].map((i) => a.filter((x) => x === i).length)); ok(`places ${k}`, top <= Math.round(a.length * 0.4), `one place holds ${top} of ${a.length} keys`); return top / a.length; });
// The number of questions written in a set's title and description.
const { JOB_TYPES, setOf } = await import('../../src/content/job/info');
const { practiceOf } = await import('../../src/content/job/index');
for (const t of JOB_TYPES) for (const text of [t.meta.title, t.meta.description]) ok(`copy ${setOf(t)}`, Number(text.match(/(\d+)(문제|개)/)?.[1]) === practiceOf(setOf(t)).length, `says ${text.match(/(\d+)(문제|개)/)?.[0]}, has ${practiceOf(setOf(t)).length}`);
// The members' PDFs are made from the print pages by pdf.ts: a mock changed since then needs new ones, uploaded again.
// The files are not in git; they are compared only where they are.
const { MOCKS } = await import('../../src/content/job/mocks');
for (const m of MOCKS) {
  const file = `${process.env.PDF_DIR ?? 'reports/job-think/pdf'}/${m.pdf.file}`, inside = new Set(m.sections.flatMap((s) => s.questions.map((q) => q.id)));
  ok(`pdf ${m.id}`, m.pdf.of === mockHash(m), 'made from an older version of the mock: run scripts/job-think/pdf.ts and upload-pdf.sh');
  ok(`pdf ${m.id}`, !existsSync(file) || Math.round(statSync(file).size / 1000) === m.pdf.kb, `${file} is not the size written in mocks.ts`);
  ok(`samples ${m.id}`, m.samples.every((id) => !inside.has(id) && ALL_QUESTIONS.some((q) => q.id === id)), 'a sample is unknown or gives away a question of the mock');
}
let bad = 0;
for (const [id, errs] of results) if (errs.length) { bad++; console.log(`✗ ${id}: ${errs.join(' | ')}`); }
const count = new Map<string, number>();
for (const q of ALL_QUESTIONS) { const set = `${q.exam}/${q.type}`; count.set(set, (count.get(set) ?? 0) + 1); };
console.log([...count].map(([t, n]) => `${t} ${n}`).join(' · '));
console.log(`answer places: the fullest holds ${Math.round(Math.max(...share) * 100)}% of its type's keys`);
console.log(`${ALL_QUESTIONS.length} questions, ${bad} failed (${ALL_QUESTIONS.length - reading.length} keys recomputed, ${reading.length} reading questions checked for form only)`);
process.exit(bad ? 1 : 0);
