// Checks the worked examples of the logic-puzzle guides (src/lib/logicGuideExamples.ts) with each game's own code:
// the board is the one its generator makes for the noted seed, it has exactly one answer (the game's search),
// every mark of every step agrees with that answer, and the steps together decide every cell.
// Usage: node scripts/guides/check-examples.ts
import * as E from '../../src/lib/logicGuideExamples.ts';
import * as LU from '../../src/lib/lightup.ts';
import * as NU from '../../src/lib/nurikabe.ts';
import * as HI from '../../src/lib/hitori.ts';
import * as KE from '../../src/lib/kenken.ts';
import * as HX from '../../src/lib/hexslither.ts';
import * as KA from '../../src/lib/kakuro.ts';

let failures = 0;
const fail = (msg: string) => { failures++; console.error('FAIL', msg); };
const same = (a: ArrayLike<number>, b: ArrayLike<number>) => a.length === b.length && Array.from(a).every((v, i) => v === b[i]);

/** Marks on an n-wide board: each must match `expect(i, value)`; returns the cells decided. */
function replay(game: string, n: number, steps: E.ExampleStep[], expect: (i: number, v: number) => boolean) {
  const seen = new Set<number>();
  steps.forEach((step, s) => step.marks.forEach(([r, c, v]) => {
    const i = r * n + c;
    if (seen.has(i)) fail(`${game}: step ${s + 1} decides ${r},${c} again`);
    seen.add(i);
    if (!expect(i, v)) fail(`${game}: step ${s + 1} puts ${v} at ${r},${c}, which is not the answer`);
  }));
  return seen;
}

// 라이트업
{
  const n = E.LIGHTUP_EXAMPLE.rows.length;
  const cells = E.LIGHTUP_EXAMPLE.rows.flatMap((row) => [...row].map((ch) => (ch === '.' ? LU.WHITE : ch === '#' ? LU.WALL : Number(ch))));
  if (!same(cells, LU.generate(6, 17).cells)) fail('lightup: board differs from generate(6, 17)');
  const { count, sol } = LU.countSolutions(n, cells);
  if (count !== 1 || !sol) fail(`lightup: ${count} answers`);
  else {
    if (!LU.solve(n, cells, 0).solved) fail('lightup: the plain rules do not finish it');
    const seen = replay('lightup', n, E.LIGHTUP_EXAMPLE.steps, (i, v) => cells[i] === LU.WHITE && (v === 1) === (sol[i] === 1));
    const bulbs = sol.map((v, i) => (v === 1 && seen.has(i) ? 1 : 0));
    if (!LU.isSolved({ size: n, cells }, bulbs)) fail('lightup: the bulbs of the steps do not solve the board');
  }
}

// 누리카베 (answer: 1 = stone)
{
  const n = E.NURIKABE_EXAMPLE.rows.length;
  const clues = E.NURIKABE_EXAMPLE.rows.flatMap((row) => [...row].map((ch) => (ch === '_' ? 0 : Number(ch))));
  if (!same(clues, NU.generate(6, 11).clues)) fail('nurikabe: board differs from generate(6, 11)');
  const { count, sol } = NU.countSolutions(n, clues);
  if (count !== 1 || !sol) fail(`nurikabe: ${count} answers`);
  else {
    if (!NU.solveSteps(n, clues, false).solved) fail('nurikabe: the plain rules do not finish it');
    const seen = replay('nurikabe', n, E.NURIKABE_EXAMPLE.steps, (i, v) => !clues[i] && (v === 1) === (sol[i] === 1));
    clues.forEach((k, i) => { if (!k && !seen.has(i)) fail(`nurikabe: cell ${i} is never decided`); });
  }
}

// 히토리 (answer: 1 = stone)
{
  const n = E.HITORI_EXAMPLE.nums.length;
  const grid = E.HITORI_EXAMPLE.nums.flatMap((row) => [...row].map(Number));
  if (!same(grid, HI.generate(6, 20).grid)) fail('hitori: board differs from generate(6, 20)');
  const { count, sol } = HI.countSolutions(n, grid);
  if (count !== 1 || !sol) fail(`hitori: ${count} answers`);
  else {
    if (!HI.solveSteps(n, grid, false).solved) fail('hitori: the plain rules do not finish it');
    const seen = replay('hitori', n, E.HITORI_EXAMPLE.steps, (i, v) => (v === 1) === (sol[i] === 1));
    if (seen.size !== n * n) fail(`hitori: ${n * n - seen.size} cells never decided`);
  }
}

// 켄켄
{
  const { size: n, cages: raw } = E.KENKEN_EXAMPLE;
  const cages: KE.Cage[] = raw.map((c) => ({ cells: c.cells.map(([r, cc]) => r * n + cc), op: c.op, target: c.target }));
  const gen = KE.generate(4, 19);
  const key = (cs: KE.Cage[]) => cs.map((c) => `${[...c.cells].sort((a, b) => a - b).join(',')}${c.op}${c.target}`).sort().join('|');
  if (key(cages) !== key(gen.cages)) fail('kenken: cages differ from generate(4, 19)');
  const p = { size: n, cages };
  const { count, sol } = KE.countSolutions(p);
  if (count !== 1 || !sol) fail(`kenken: ${count} answers`);
  else {
    if (!KE.solveSteps(p, false).solved) fail('kenken: the plain rules do not finish it');
    const seen = replay('kenken', n, E.KENKEN_EXAMPLE.steps, (i, v) => sol[i] === v);
    if (seen.size !== n * n) fail(`kenken: ${n * n - seen.size} cells never decided`);
    // Notes must always hold the answer.
    E.KENKEN_EXAMPLE.steps.forEach((step, s) => step.notes?.forEach(([r, c, d]) => { if (!d.includes(String(sol[r * n + c]))) fail(`kenken: step ${s + 1} note at ${r},${c} misses the answer`); }));
  }
}

// 육각 슬리더링크
{
  const p = { size: E.HEX_EXAMPLE.size, clues: E.HEX_EXAMPLE.clues };
  const gen = HX.generate(4, 10);
  if (!same(p.clues, gen.clues)) fail('hexslither: clues differ from generate(4, 10)');
  const { count } = HX.countSolutions(p);
  if (count !== 1) fail(`hexslither: ${count} answers`);
  const solved = HX.solveSteps(p, false);
  if (!solved.solved) fail('hexslither: the plain rules do not finish it');
  const seen = new Set<number>();
  E.HEX_EXAMPLE.steps.forEach((step, s) => step.forEach(([cell, colour]) => {
    if (seen.has(cell)) fail(`hexslither: step ${s + 1} colours ${cell} again`);
    seen.add(cell);
    if (solved.colors[cell] !== colour) fail(`hexslither: step ${s + 1} colours ${cell} wrong`);
  }));
  if (seen.size !== p.clues.length) fail(`hexslither: ${p.clues.length - seen.size} cells never coloured`);
  if (!HX.isSolved(p, HX.edgesOf(4, solved.colors))) fail('hexslither: the colouring is not a solution');
}

// 카쿠로
{
  const p = E.kakuroPuzzleOf(E.KAKURO_EXAMPLE.rows);
  const gen = KA.generate(6, 1).puzzle;
  if (!same(p.black.map(Number), gen.black.map(Number)) || !same(p.across, gen.across) || !same(p.down, gen.down)) fail('kakuro: board differs from generate(6, 1)');
  const { count, sol } = KA.countSolutions(p);
  if (count !== 1 || !sol) fail(`kakuro: ${count} answers`);
  else {
    if (!KA.solveLogic(p).solved) fail('kakuro: the run solver does not finish it');
    const seen = replay('kakuro', p.size, E.KAKURO_EXAMPLE.steps, (i, v) => !p.black[i] && sol[i] === v);
    const whites = p.black.filter((b) => !b).length;
    if (seen.size !== whites) fail(`kakuro: ${whites - seen.size} white cells never filled`);
    E.KAKURO_EXAMPLE.steps.forEach((step, s) => step.notes?.forEach(([r, c, d]) => { if (!d.includes(String(sol[r * p.size + c]))) fail(`kakuro: step ${s + 1} note at ${r},${c} misses the answer`); }));
  }
}

console.log(failures ? `${failures} failure(s)` : 'all guide examples check out: one answer each, every step agrees with it, every cell decided');
process.exit(failures ? 1 : 0);
