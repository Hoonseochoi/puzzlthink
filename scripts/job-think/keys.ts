// The answer keys of the mock exams as the database holds them (job_mock_keys), printed as SQL from the questions
// themselves. Run it after a change to a mock and put the output in a new migration:
//   node scripts/job-think/keys.ts           prints the rows
//   node scripts/job-think/keys.ts --check   compares them with the newest migration that holds them
import { readFileSync, readdirSync } from 'node:fs';
import './lib.ts';

const { MOCKS } = await import('../../src/content/job/mocks');
const rows = MOCKS.map((m) => {
  const qs = m.sections.flatMap((s) => s.questions);
  return `  ('${m.id}', array[${qs.map((q) => q.answer)}]::smallint[], array[${m.sections.map((s) => s.questions.length)}]::smallint[], array[${m.sections.map((s) => s.minutes)}]::smallint[])`;
}).join(',\n');
if (process.argv.includes('--check')) {
  const dir = 'supabase/migrations';
  const file = readdirSync(dir).sort().reverse().find((f) => readFileSync(`${dir}/${f}`, 'utf8').includes('insert into public.job_mock_keys'))!;
  const good = readFileSync(`${dir}/${file}`, 'utf8').includes(rows);
  console.log(good ? `keys match ${file}` : `✗ keys differ from ${file}`);
  process.exit(good ? 0 : 1);
}
console.log(rows);
