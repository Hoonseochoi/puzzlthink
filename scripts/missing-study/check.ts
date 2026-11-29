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
// 5. The side puzzles and the case logic
{
  const star = (x: number, y: number) => x * y - (x + y);
  ok(star(2, 3) === 1 && star(3, 4) === 5 && star(4, 5) === 11, '☆ examples on the laptop note fit a×b − (a+b)');
  ok(`${star(7, 8)}${star(3, 9)}` === SECRET.answers.laptop[0], `laptop = (7☆8)(3☆9) = ${star(7, 8)}${star(3, 9)}`);
  const dia = (x: number, y: number) => (x + y) % 12;
  ok(dia(9, 5) === 2 && dia(8, 7) === 3 && dia(10, 10) === 8, '◇ examples on page 99 fit (a+b) mod 12');
  ok(`${String(dia(7, 7)).padStart(2, '0')}${String(dia(1, 2)).padStart(2, '0')}` === SECRET.answers.proof99[0], 'page 99 = (7◇7)(1◇2) = 0203');
  const acro = EPISODE.letter.body.map((l) => l[0]).join('');
  ok(acro === SECRET.answers.warning[0], `letter acrostic reads ${acro}`);
  // every id the combos and evidence lists name exists somewhere a run can get it
  const cards = new Set<string>(EPISODE.clues.map((x) => x.id));
  for (const r of Object.values(SECRET.reveals)) { for (const x of r.clues ?? []) cards.add(x.id); for (const g of r.grant ?? []) cards.add(g); }
  for (const cb of SECRET.combos) cards.add(cb.out.id);
  const missingIn = SECRET.combos.flatMap((cb) => [cb.a, cb.b]).filter((id) => !cards.has(id));
  ok(missingIn.length === 0, `every combo input exists${missingIn.length ? ` (missing: ${missingIn.join(', ')})` : ''}`);
  const ev = SECRET.evidence;
  const all = [...ev.nature.notSuicide, ...ev.nature.plan, ...ev.culprit, ...ev.motive, ...ev.place, ...ev.drawer];
  const missingEv = all.filter((id) => !cards.has(id));
  ok(missingEv.length === 0, `every evidence id exists${missingEv.length ? ` (missing: ${missingEv.join(', ')})` : ''}`);
  // TRUE needs a 'plan' card: only behind a side puzzle (laptop / rubbing / cipher), so side puzzles matter
  const plan = new Set(ev.nature.plan);
  const viaSide = ['c-search-history', 'c-log-rubbing', 'c-warning', 'd-tide', 'd-searcher', 'd-prewritten', 'd-warned'];
  ok([...plan].every((id) => viaSide.includes(id)), 'every "plan" card comes from a side puzzle (선택 증거)');
  // every wrong suspect has a deduction that clears them
  ok(['d-jaemin-clear', 'd-haneul-clear', 'd-mikyung-clear'].every((id) => cards.has(id)), 'each red herring has a clearing deduction');
  const deductions = new Set(SECRET.combos.map((cb) => cb.out.id));
  ok(SECRET.combos.every((cb) => cb.out.kind === 'deduction' && cb.out.from?.includes(cb.a) && cb.out.from?.includes(cb.b)), 'combo cards are deductions naming their inputs');
  ok(deductions.size === SECRET.combos.length, 'combo outputs are unique');
}
// 6. 결정적 증거: the 유서's two habits (몇일 · 됬), checked against everything each person writes in the phone
{
  const note = EPISODE.clues.find((x) => x.id === 'fake-note')!.lines!.join(' ');
  ok(note.includes('몇일') && note.includes('됬'), '유서 has both habits');
  const habits = (t: string) => `${t.includes('몇일') ? 'A' : ''}${t.includes('됬') ? 'B' : ''}`;
  const by = new Map<string, Set<string>>();
  const add = (who: string, t?: string) => { if (!t) return; const h = habits(t); if (!by.has(who)) by.set(who, new Set()); for (const k of h) by.get(who)!.add(k); };
  const ph = SECRET.reveals.phone.phone!;
  for (const r of ph.chats) for (const m of r.msgs) add(m.from, m.text);
  for (const r of Object.values(SECRET.reveals)) for (const x of r.clues ?? []) for (const m of x.chat ?? []) add(m.from, m.text);
  for (const m of ph.memos) add('me', m.body.join(' '));
  add('me', EPISODE.clues.find((x) => x.id === 'proof')!.lines!.join(' '));
  const h = (who: string) => [...(by.get(who) ?? [])].sort().join('');
  ok(h('no') === 'AB', `노 씨 writes both habits (${h('no')})`);
  ok(h('jaemin') === 'A' && h('haneul') === 'B' && h('mikyung') === '', `the others have at most one (재민 ${h('jaemin')}, 하늘 ${h('haneul')}, 미경 ${h('mikyung') || '-'})`);
  ok(h('me') === '', 'the author never writes either habit');
  const all = JSON.stringify([EPISODE, ph]);
  ok(all.includes('며칠') && all.includes('됐'), 'the author writes the right forms somewhere a player can see');
  const forged = SECRET.answers.forgery.map((x) => x.replace(/\s/g, ''));
  ok(forged.includes('몇일됬다') && forged.includes('됬다몇일'), 'forgery accepts the two words in either order');
  ok(JSON.stringify(SECRET.evidence.culprit) === JSON.stringify(['d-ghostwriter']), '범인 needs the decisive deduction, nothing else');
  const gw = SECRET.combos.find((cb) => cb.out.id === 'd-ghostwriter')!;
  ok(gw.a === 'c-forensic' && SECRET.reveals.forgery.clues?.some((x) => x.id === 'c-forensic') === true, 'the decisive deduction starts from the 감정 card (behind the forgery lock)');
  ok(EPISODE.locks.find((l) => l.id === 'forgery')?.requires.includes('phone') === true, 'forgery opens after the phone (a late stage)');
  ok(SECRET.hints.decisive.length === 3, 'decisive has three hint tiers');
  // every suspect has a motive card and a card that makes them look guilty, and the wrong three each have a clearing deduction
  const cardIds = new Set([...EPISODE.clues.map((x) => x.id), ...Object.values(SECRET.reveals).flatMap((r) => (r.clues ?? []).map((x) => x.id))]);
  const motive: Record<string, string[]> = { jaemin: ['c-jaemin-debt', 'c-insurance'], mikyung: ['c-contract', 'c-mikyung-visit'], haneul: ['c-haneul-credit', 'c-haneul-angry', 'c-haneul-key'], no: ['c-bank-sms', 'c-vault-bank'] };
  ok(Object.values(motive).every((ids) => ids.every((id) => cardIds.has(id))), 'each suspect has motive / suspicion cards');
}
console.log(bad ? `\n${bad} problem(s)` : '\nall good');
process.exit(bad ? 1 : 0);
