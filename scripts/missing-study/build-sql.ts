// Writes episode 1's server part (episode1.secret.ts + the lock list of src/lib/missingStudy/episode1.ts) into the
// seed section of supabase/migrations/20271214000000_missing_study_decisive.sql, between "-- BEGIN SEED" and "-- END SEED".
// (20271213000000_missing_study.sql keeps the first release's seed: it is applied already; this one re-seeds on top.)
// node --import ./scripts/missing-study/resolve-ts.mjs scripts/missing-study/build-sql.ts
import fs from 'node:fs';
import { EPISODE } from '../../src/lib/missingStudy/episode1';
import { SECRET } from './episode1.secret';

const FILE = 'supabase/migrations/20271214000000_missing_study_decisive.sql';
const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const j = (v: unknown) => `$ms$${JSON.stringify(v)}$ms$::jsonb`;
const arr = (a: string[]) => `array[${a.map(q).join(', ')}]::text[]`;

const rows = EPISODE.locks.map((l) => `  (${q(SECRET.id)}, ${q(l.id)}, ${q(l.kind)}, ${arr(SECRET.answers[l.id])}, ${arr(l.requires)}, ${j(SECRET.reveals[l.id])}, ${j(SECRET.hints[l.id])})`);
rows.push(`  (${q(SECRET.id)}, 'report', 'report', array[]::text[], array['phone']::text[], '{}'::jsonb, ${j(SECRET.hints.report)})`);
// hint-only row for the 결정적 증거 deduction (kind 'report': ms_try never takes a code for it)
rows.push(`  (${q(SECRET.id)}, 'decisive', 'report', array[]::text[], array['forgery']::text[], '{}'::jsonb, ${j(SECRET.hints.decisive)})`);

const seed = [
  `insert into public.ms_episodes (id, start_tokens, key, endings, bonus_clues, public_clues, evidence, combos) values`,
  `  (${q(SECRET.id)}, ${EPISODE.startTokens}, ${j(SECRET.key)}, ${j(SECRET.endings)}, ${arr(SECRET.bonusClues)}, ${arr(EPISODE.clues.filter((c) => !c.bonus).map((c) => c.id))}, ${j(SECRET.evidence)}, ${j(SECRET.combos)})`,
  `on conflict (id) do update set start_tokens = excluded.start_tokens, key = excluded.key, endings = excluded.endings, bonus_clues = excluded.bonus_clues, public_clues = excluded.public_clues, evidence = excluded.evidence, combos = excluded.combos;`,
  `insert into public.ms_locks (episode, id, kind, answers, requires, reveal, hints) values`,
  rows.join(',\n'),
  `on conflict (episode, id) do update set kind = excluded.kind, answers = excluded.answers, requires = excluded.requires, reveal = excluded.reveal, hints = excluded.hints;`,
].join('\n');

const sql = fs.readFileSync(FILE, 'utf8');
const a = sql.indexOf('-- BEGIN SEED'), b = sql.indexOf('-- END SEED');
if (a < 0 || b < a) throw new Error('seed markers missing');
fs.writeFileSync(FILE, `${sql.slice(0, a)}-- BEGIN SEED\n${seed}\n${sql.slice(b)}`);
console.log(`seeded ${rows.length} lock rows into ${FILE}`);
