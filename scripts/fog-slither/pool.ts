// 안개 슬리더 pool: writes INSERTs for public.fog_boards to a file OUTSIDE this repository (the boards and their answers
// are secret: never commit the output). Seeds come from crypto and are not written anywhere, so a board can't be rebuilt
// from this code.
// Usage: node scripts/fog-slither/pool.ts <out.sql> [map8=2000] [practice5=200] [practice7=200] [practice10=150]
import { writeFileSync } from 'node:fs';
import { randomInt } from 'node:crypto';
import { boardStrings, makeBoard, type Level } from './engine.ts';

const out = process.argv[2];
if (!out || /(^|\/)wallgo\/(src|scripts|supabase|public)\//.test(out)) {
  console.error('usage: node scripts/fog-slither/pool.ts <file outside the repository> [map8] [practice5] [practice7] [practice10]');
  process.exit(1);
}
const [d8, p5, p7, p10] = [3, 4, 5, 6].map((i, k) => Number(process.argv[i] ?? [2000, 200, 200, 150][k]));
const plan: { n: number; level: Level; purpose: 'map' | 'practice'; count: number }[] = [
  { n: 8, level: 'normal', purpose: 'map', count: d8 },
  { n: 5, level: 'easy', purpose: 'practice', count: p5 },
  { n: 7, level: 'normal', purpose: 'practice', count: p7 },
  { n: 10, level: 'hard', purpose: 'practice', count: p10 },
];

const lines: string[] = ['begin;'];
const seen = new Set<string>();
for (const p of plan) {
  let made = 0, tries = 0;
  const t0 = Date.now();
  while (made < p.count && tries < p.count * 400) {
    tries++;
    const b = makeBoard(p.n, p.level, randomInt(1, 2 ** 31 - 1));
    if (!b) continue;
    const s = boardStrings(b);
    if (seen.has(s.answer)) continue;
    seen.add(s.answer);
    lines.push(`insert into public.fog_boards (n, level, purpose, clues, start, answer, rounds, trials) values (${p.n}, '${p.level}', '${p.purpose}', '${s.clues}', '${s.start}', '${s.answer}', ${b.rounds}, ${b.trials});`);
    made++;
  }
  console.log(`${p.purpose} ${p.n}×${p.n} ${p.level}: ${made} boards (${tries} seeds, ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}
lines.push('commit;');
writeFileSync(out, lines.join('\n') + '\n');
console.log('wrote', out);
