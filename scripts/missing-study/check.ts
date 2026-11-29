// Re-checks episode 1 from scratch: the three boards have exactly one answer, the answers the server stores are
// those answers, the colour code reads the solved lines shortest first, and every clue a reveal points at exists.
// node --import ./scripts/missing-study/resolve-ts.mjs scripts/missing-study/check.ts
import { countSolutions as slitherCount, geometry as sg, cellCount } from '../../src/lib/slitherlink';
import { cluesOf, solveByLines } from '../../src/lib/nonogram';
import { countSolutions as clCount, isSolved as clSolved, paint } from '../../src/lib/colorlink';
import { ALBUM_NONOGRAM, PHONE_SLITHER, VAULT_COLORLINK } from '../../src/lib/missingStudy/puzzles';
import { EPISODE } from '../../src/lib/missingStudy/episode1';
import { SECRET } from './episode1.secret';

let bad = 0;
const ok = (cond: boolean, what: string) => { console.log(`${cond ? 'ok ' : 'BAD'}  ${what}`); if (!cond) bad++; };

// 1. Phone pattern (slitherlink 7×7 dots)
{
  const { rows, cols, clues } = PHONE_SLITHER;
  const g = sg(rows, cols);
  const sol = SECRET.answers.phone[0].split('').map(Number);
  ok(sol.length === g.edgeCount, `slither answer has ${g.edgeCount} edges`);
  ok(clues.every((v, c) => v < 0 || cellCount(g, sol, c) === v), 'slither answer meets every number');
  ok(slitherCount(rows, cols, clues, 60) === 1, 'slither: exactly one loop, found within 60 search nodes (easy)');
  ok(clues.filter((v) => v >= 0).length >= 22, `slither shows ${clues.filter((v) => v >= 0).length}/36 numbers`);
}
// 2. Album (nonogram 8×8 → the four digits)
{
  const pic = ['##...##.', '.#....#.', '.#....#.', '.#....#.', '###..###', '#.#...##', '#.#....#', '###..###'];
  const grid = pic.join('').split('').map((ch) => (ch === '#' ? 1 : 0));
  ok(JSON.stringify(cluesOf(8, grid)) === JSON.stringify(ALBUM_NONOGRAM.clues), 'nonogram clues are the picture 11/03');
  const s = solveByLines(8, ALBUM_NONOGRAM.clues);
  ok(!!s && Array.from(s).every((v, i) => v === grid[i]), 'nonogram: line logic alone finds the whole picture (unique, no guessing)');
  ok(SECRET.answers.album[0] === '1103', 'album code = the digits drawn (1 1 / 0 3)');
}
// 3. Vault (colour link 6×6 → colours by line length)
{
  const { size, ends } = VAULT_COLORLINK;
  const { count } = clCount(size, ends, 2);
  ok(count === 1, 'colour link: exactly one filling');
  // The filling found by find-boards.ts, as edge marks.
  const marks = '111110101100000000000111011111100000101100111111110011000001'.split('').map(Number);
  ok(clSolved({ size, ends }, marks), 'colour link: the stored filling follows the rules');
  const { color } = paint({ size, ends }, marks);
  const len = new Map<number, number>();
  color.forEach((k) => len.set(k, (len.get(k) ?? 0) + 1));
  const order = [...len.entries()].sort((a, b) => a[1] - b[1]).map(([k]) => k).join('');
  const lens = [...len.values()];
  ok(new Set(lens).size === lens.length, `line lengths all differ (${[...len.entries()].map(([k, n]) => `${k}:${n}`).join(' ')})`);
  ok(order === SECRET.answers.vault[0], `vault code ${order} = shortest first`);
}
// 4. Data
{
  const clueIds = new Set(EPISODE.clues.map((x) => x.id));
  for (const r of Object.values(SECRET.reveals)) for (const x of r.clues ?? []) clueIds.add(x.id);
  const refs: string[] = [];
  const walk = (v: unknown) => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (k === 'clue' && typeof x === 'string') refs.push(x); else walk(x); } };
  walk(SECRET.reveals);
  for (const r of Object.values(SECRET.reveals)) refs.push(...(r.grant ?? []));
  const missing = refs.filter((id) => !clueIds.has(id));
  ok(missing.length === 0, `every clue a reveal points at exists${missing.length ? ` (missing: ${missing.join(', ')})` : ''}`);
  ok(SECRET.bonusClues.every((id) => EPISODE.clues.some((x) => x.id === id && x.bonus)), 'bonus clues are marked bonus in the study');
  ok(EPISODE.locks.every((l) => SECRET.answers[l.id]?.length && SECRET.hints[l.id]?.length === 3), 'every lock has answers and three hints');
  const opt = (k: keyof typeof EPISODE.report, id: string) => EPISODE.report[k].some((o) => o.id === id);
  ok(opt('culprit', SECRET.key.culprit) && opt('motive', SECRET.key.motive) && opt('place', SECRET.key.place) && opt('drawer', SECRET.key.drawer), 'report key is among the options');
}
console.log(bad ? `\n${bad} problem(s)` : '\nall good');
process.exit(bad ? 1 : 0);
