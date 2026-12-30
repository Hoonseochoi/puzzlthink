// 안개 슬리더 pool: writes INSERTs for public.fog_boards to a file OUTSIDE this repository (the boards and their answers
// are secret: never commit the output). Seeds come from crypto and are not written anywhere, so a board can't be rebuilt
// from this code.
// Usage: node scripts/fog-slither/pool.ts <out.sql> [map8=2000] [practice5=200] [practice7=200] [practice10=150]
//        node scripts/fog-slither/pool.ts <out.sql> region [r10=600] [r11=170] [r12=40]   (슬리더링크 대항전 cells)
//        node scripts/fog-slither/pool.ts <out.sql> tower [t11=300] [t13=200]   (퍼즐의 탑's top floors, 'hard')
//        node scripts/fog-slither/pool.ts <out.sql> maps [m9=1500] [m10=500]   (the 9×9 and 10×10 maps, 20280101007800; run several at once)
//        node scripts/fog-slither/pool.ts <out.sql> pt [p8=250] [p9=120]   (퍼즐띵크 지역대전: the 8×8 and 9×9 cells; 10/11 come from 'region')
import { writeFileSync } from 'node:fs';
import { randomInt } from 'node:crypto';
import { boardStrings, makeBoard, type Level } from './engine.ts';

const out = process.argv[2];
if (!out || /(^|\/)wallgo\/(src|scripts|supabase|public)\//.test(out)) {
  console.error('usage: node scripts/fog-slither/pool.ts <file outside the repository> [map8] [practice5] [practice7] [practice10]');
  process.exit(1);
}
type Plan = { n: number; level: Level; purpose: 'map' | 'practice' | 'region' | 'tower'; count: number }[];
let plan: Plan;
if (process.argv[3] === 'tower') {
  // 퍼즐의 탑: the 11×11 and 13×13 floors (90, 99). 'hard' only: at 13×13 'normal' boards are very rare.
  const [t11, t13] = [4, 5].map((i, k) => Number(process.argv[i] ?? [300, 200][k]));
  plan = [
    { n: 11, level: 'hard', purpose: 'tower', count: t11 },
    { n: 13, level: 'hard', purpose: 'tower', count: t13 },
  ];
} else if (process.argv[3] === 'pt') {
  // 퍼즐띵크 지역대전 (20271230100000): 44 cells of 8×8 and 11 of 9×9 a season (rw_settings.pt_mix); the 10×10 and 11×11
  // cells take the 'region' boards above, and an 8×8 cell falls back to the 'map' pool when this runs out
  const [p8, p9] = [4, 5].map((i, k) => Number(process.argv[i] ?? [250, 120][k]));
  plan = [
    { n: 8, level: 'normal', purpose: 'region', count: p8 },
    { n: 9, level: 'normal', purpose: 'region', count: p9 },
  ];
} else if (process.argv[3] === 'maps') {
  // the bigger maps to claim: 9×9 and 10×10, 'normal' like the 8×8 ones
  const [m9, m10] = [4, 5].map((i, k) => Number(process.argv[i] ?? [1500, 500][k]));
  plan = [
    { n: 9, level: 'normal', purpose: 'map', count: m9 },
    { n: 10, level: 'normal', purpose: 'map', count: m10 },
  ];
} else if (process.argv[3] === 'region') {
  // 대항전 cells: 10×10 on the outer rings, 11×11 on rings 1–2, 12×12 for the throne (rw_settings.ring_dots − 1)
  const [r10, r11, r12] = [4, 5, 6].map((i, k) => Number(process.argv[i] ?? [600, 170, 40][k]));
  plan = [
    { n: 10, level: 'normal', purpose: 'region', count: r10 },
    { n: 11, level: 'normal', purpose: 'region', count: r11 },
    { n: 12, level: 'hard', purpose: 'region', count: r12 },
  ];
} else {
  const [d8, p5, p7, p10] = [3, 4, 5, 6].map((i, k) => Number(process.argv[i] ?? [2000, 200, 200, 150][k]));
  plan = [
    { n: 8, level: 'normal', purpose: 'map', count: d8 },
    { n: 5, level: 'easy', purpose: 'practice', count: p5 },
    { n: 7, level: 'normal', purpose: 'practice', count: p7 },
    { n: 10, level: 'hard', purpose: 'practice', count: p10 },
  ];
}

const lines: string[] = ['begin;'];
const seen = new Set<string>();
for (const p of plan) {
  let made = 0, tries = 0;
  const t0 = Date.now();
  while (made < p.count && tries < p.count * 1000) {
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
