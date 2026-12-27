// Checks and grades the drawings, and packs them for the game. Nothing here says what is on which day: the list, the seed
// and everything this writes for the days stay private.
//   node --import ./scripts/puzzle-cube/ts.mjs scripts/puzzle-half/pool.ts practice <raw-practice.json>          → src/lib/half/practice.ts
//   node --import ./scripts/puzzle-cube/ts.mjs scripts/puzzle-half/pool.ts days <raw.json> <seed> <out folder> [raw-practice.json]   → seed.sql, days.json, spare.json, summary.txt
//   node --import ./scripts/puzzle-cube/ts.mjs scripts/puzzle-half/pool.ts more <raw.json> <seed> <out folder> <hell.json> <old raw.json> <old raw-practice.json> <first seq> <first id>   → seed2.sql, days2.json, summary2.txt
//     (a later batch: new shapes for solo, days after the last one there is, nothing that exists is touched; and the HELL shapes, which go into the solo pile after them)
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { area2, halver, packRings, split } from '../../src/lib/half/geometry';
import { levelOf, score, type Raw } from './grade';

type Shape = Raw & { level: number; score: number; text: string };
const NAMES = ['easy', 'medium', 'hard', 'very hard'];
/** What a day holds: how many of each grade. */
const MIX = [2, 3, 3, 2];

function load(file: string): Shape[] {
  const rows = JSON.parse(readFileSync(file, 'utf8')) as Raw[], seen = new Set<string>();
  return rows.map((s) => {
    const no = (why: string) => { throw new Error(`${s.ko}: ${why}`); };
    if (seen.has(s.ko) || seen.has(s.en)) no('name used twice'); seen.add(s.ko).add(s.en);
    const all = s.rings.flat();
    if (!all.every((v) => Number.isInteger(v) && v >= 700 && v <= 9300)) no('outside the margins');
    if (area2(s.rings) <= 0) no('no area');
    for (let k = 0; k < 12; k++) { const e = split(s.rings, halver(s.rings, (k * Math.PI) / 12)).err; if (e >= 50) no(`no 50.0 : 50.0 cut at ${k * 15}° (${e})`); }
    const g = score(s);
    return { ...s, score: g.score, level: levelOf(g.score), text: packRings(s.rings) };
  });
}
const t = (s: string) => `'${s.replace(/'/g, "''")}'`;
const table = (rows: Shape[]) => {
  const fams = [...new Set(rows.map((s) => s.family))];
  return [['family', ...NAMES, 'all'].join('\t'), ...fams.map((f) => [f, ...NAMES.map((_, l) => rows.filter((s) => s.family === f && s.level === l).length), rows.filter((s) => s.family === f).length].join('\t')), ['all', ...NAMES.map((_, l) => rows.filter((s) => s.level === l).length), rows.length].join('\t')].join('\n');
};
/** Seeded numbers 0 … 1. */
function dice(seed: string) { let n = 0; return () => createHash('sha256').update(`${seed}:${n++}`).digest().readUInt32BE(0) / 2 ** 32; }

const [mode, file, seed, out, more, ...rest1] = process.argv.slice(2);
const rows = load(file);
if (mode === 'practice') {
  const list = rows.slice().sort((a, b) => a.level - b.level || a.score - b.score);
  const q = (s: string) => `'${s.replace(/'/g, "\\'")}'`;
  writeFileSync('src/lib/half/practice.ts', `// 퍼즐하프 practice shapes, written by scripts/puzzle-half/pool.ts from practice.py — do not edit by hand.
// None of these is ever in the daily challenge.
export type PracticeShape = { id: string; ko: string; en: string; level: 0 | 1 | 2 | 3; skin: string; rings: string };
export const PRACTICE: PracticeShape[] = [
${list.map((s) => `  { id: ${q(s.en.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))}, ko: ${q(s.ko)}, en: ${q(s.en)}, level: ${s.level}, skin: ${q(s.skin)}, rings: ${q(s.text)} },`).join('\n')}
];
`);
  console.log(table(rows));
} else if (mode === 'days' || mode === 'more') {
  const rnd = dice(seed), shuffle = <T>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const cap = (f: string) => (f === 'thing' ? 3 : f === 'map' ? 2 : 2);
  const left = NAMES.map((_, l) => shuffle(rows.filter((s) => s.level === l)));
  const total = Math.min(...MIX.map((n, l) => Math.floor(left[l].length / n)));
  // A day mixes families. The scarce ones are spread out: a pick prefers the family with the most left for the days to come.
  const days: Shape[][] = [];
  for (let d = 0; d < total; d++) {
    const day: Shape[] = [];
    for (let l = 3; l >= 0; l--) for (let k = 0; k < MIX[l]; k++) {
      const used = (f: string) => day.filter((s) => s.family === f).length;
      const count = new Map<string, number>(); for (const s of left[l]) count.set(s.family, (count.get(s.family) ?? 0) + 1);
      const ok = left[l].filter((s) => used(s.family) < cap(s.family)), from = ok.length ? ok : left[l];
      const w = from.map((s) => 1 / (1 + 3 * used(s.family)) / Math.sqrt(count.get(s.family)!)); let x = rnd() * w.reduce((a, b) => a + b, 0), i = 0;
      while (i < w.length - 1 && (x -= w[i]) > 0) i++;
      day.push(from[i]); left[l].splice(left[l].indexOf(from[i]), 1);
    }
    // easy first; inside a grade the easier one first
    days.push(day.sort((a, b) => a.level - b.level || a.score - b.score));
  }
  if (mode === 'more') {
    const [oldA, oldB, firstSeq, firstId] = rest1, old = [...load(oldA), ...load(oldB)], hell = JSON.parse(readFileSync(more, 'utf8')) as Raw[], taken = new Set([...old, ...hell].flatMap((s) => [s.ko, s.en]));
    for (const s of rows) if (taken.has(s.ko) || taken.has(s.en)) throw new Error(`${s.ko} / ${s.en}: name used before`);
    const ids = new Map(shuffle(rows.slice()).map((s, i) => [s, Number(firstId) + i])), at = Number(firstSeq), art = (s: Raw) => (s.art ? t(s.art) : 'null');
    writeFileSync(`${out}/seed2.sql`, `-- 퍼즐하프: a later batch of shapes, the days after the last one, the HELL shapes. PRIVATE — never commit.\nbegin;\ninsert into public.half_shapes (id, ko, en, family, level, skin, rings, art) values\n${[...ids.keys()].sort((a, b) => ids.get(a)! - ids.get(b)!).map((s) => `(${ids.get(s)}, ${t(s.ko)}, ${t(s.en)}, ${t(s.family)}, ${s.level}, ${t(s.skin)}, ${t(s.text)}, ${art(s)})`).join(',\n')}\non conflict do nothing;\ninsert into public.half_days (seq, idx, shape_id) values\n${days.flatMap((day, d) => day.map((s, i) => `(${at + d}, ${i + 1}, ${ids.get(s)})`)).join(',\n')}\non conflict do nothing;\ninsert into public.half_shapes (id, ko, en, family, level, skin, rings, art) values\n${hell.map((s, i) => `(${Number(firstId) + rows.length + i}, ${t(s.ko)}, ${t(s.en)}, 'hell', 3, ${t(s.skin)}, ${t(packRings(s.rings))}, ${art(s)})`).join(',\n')}\non conflict do nothing;\ncommit;\n`);
    writeFileSync(`${out}/days2.json`, JSON.stringify(days.map((day, d) => ({ seq: at + d, shapes: day.map((s) => ({ id: ids.get(s), ko: s.ko, en: s.en, family: s.family, level: s.level, score: +s.score.toFixed(2) })) }))));
    writeFileSync(`${out}/spare2.json`, JSON.stringify(left.flat().map((s) => ({ id: ids.get(s), ko: s.ko, en: s.en, level: s.level }))));
    const sum = `${rows.length} new shapes (ids ${firstId} … ${Number(firstId) + rows.length - 1}), ${total} days (seq ${at} … ${at + total - 1}), ${left.flat().length} spare, ${hell.length} HELL\n\n${table(rows)}\n`;
    writeFileSync(`${out}/summary2.txt`, sum); console.log(sum); process.exit(0);
  }
  // 솔로 has every shape there is: the ones left over from the days and the practice set come after them.
  const rest = [...left.flat(), ...(more ? load(more) : [])], names = new Set(days.flat().flatMap((s) => [s.ko, s.en]));
  for (const s of rest) if (names.has(s.ko) || names.has(s.en)) throw new Error(`${s.ko}: name used twice`);
  const ids = new Map([...shuffle(days.flat()), ...rest].map((s, i) => [s, i + 1]));
  writeFileSync(`${out}/seed.sql`, `-- 퍼즐하프: shapes and days. PRIVATE — never commit. Apply after the migration …_puzzle_half.sql and before opening the game.\nbegin;\ninsert into public.half_shapes (id, ko, en, family, level, skin, rings) values\n${[...ids.keys()].map((s) => `(${ids.get(s)}, ${t(s.ko)}, ${t(s.en)}, ${t(s.family)}, ${s.level}, ${t(s.skin)}, ${t(s.text)})`).join(',\n')}\non conflict do nothing;\ninsert into public.half_days (seq, idx, shape_id) values\n${days.flatMap((day, d) => day.map((s, i) => `(${d}, ${i + 1}, ${ids.get(s)})`)).join(',\n')}\non conflict do nothing;\ncommit;\n`);
  writeFileSync(`${out}/days.json`, JSON.stringify(days.map((day) => day.map((s) => ({ id: ids.get(s), ko: s.ko, en: s.en, family: s.family, level: s.level, score: +s.score.toFixed(2) })))));
  writeFileSync(`${out}/spare.json`, JSON.stringify(left.flat().map((s) => s.ko)));
  const sum = `${total} days, ${total * 10} shapes used, ${left.flat().length} spare, ${ids.size} in solo\n\n${table(rows)}\n`;
  writeFileSync(`${out}/summary.txt`, sum); console.log(sum);
}
