// Re-checks episode 1 from scratch: every board has exactly one answer, the answers the server stores are those
// answers, the colour code reads the solved lines shortest first, every clue a reveal points at exists, every card
// carries timeline moments, and no answer leaks into the public files. Reads the private episode1.secret.ts
// (see ./secret.ts) and fails clearly when this machine does not have it.
// node --import ./scripts/missing-study/resolve-ts.mjs scripts/missing-study/check.ts
import fs from 'node:fs';
import { countSolutions as slitherCount, geometry as sg, cellCount } from '../../src/lib/slitherlink';
import { cluesOf, solveByLines } from '../../src/lib/nonogram';
import { countSolutions as clCount, isSolved as clSolved, paint } from '../../src/lib/colorlink';
import { countSolutions as binCount, isSolved as binSolved } from '../../src/lib/binairo';
import { countSolutions as starCount, isSolved as starSolved } from '../../src/lib/starbattle';
import { ALBUM_NONOGRAM, PHONE_SLITHER, SCRAP_STARS, SEADOOR_BINAIRO, VAULT_COLORLINK } from '../../src/lib/missingStudy/puzzles';
import { EPISODE } from '../../src/lib/missingStudy/episode1';
import type { CharId, Clue, Ep1LockId, EpisodeSecret } from '../../src/lib/missingStudy/types';
import { cardIndex, loadSecret, sealedCombos } from './secret';

const { SECRET } = await loadSecret<EpisodeSecret>('ep1'); // this file checks EP.1 (EP.2: check-ep2.ts)
let bad = 0;
const ok = (cond: boolean, what: string) => { console.log(`${cond ? 'ok ' : 'BAD'}  ${what}`); if (!cond) bad++; };
const list = (ids: string[]) => (ids.length ? ` (${ids.join(', ')})` : '');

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
// 4. 바다문 (비나이로 6×6) and 스크랩 (스타배틀 6×6): unique, logic-only for the binairo, stored answers solve them
{
  const p = { size: SEADOOR_BINAIRO.size, givens: SEADOOR_BINAIRO.givens, signs: SEADOOR_BINAIRO.signs };
  ok(binCount(p, 2).count === 1, 'binairo: exactly one filling');
  ok(binCount(p, 0).count === 1, 'binairo: line logic alone fills it (no guessing)');
  const sol = SECRET.answers.seadoor[0].split('').map(Number);
  ok(sol.length === 36 && binSolved(p, sol), 'binairo: the stored board is the answer');
  const s = { id: 0, size: SCRAP_STARS.size, regions: SCRAP_STARS.regions };
  ok(starCount(s.size, s.regions, 3).count === 1, 'star battle: exactly one placement');
  const stars = SECRET.answers.scrap[0].split('').map(Number);
  ok(stars.length === 36 && starSolved(s, stars), 'star battle: the stored stars are the answer');
  ok(new Set(SCRAP_STARS.regions).size === 6, 'star battle: six regions');
}
// 5. Data: reveals point at real cards, every lock has answers and hints, report key among the options
const cards = new Map<string, Clue>();
for (const x of EPISODE.clues) cards.set(x.id, x);
for (const r of Object.values(SECRET.reveals)) for (const x of r.clues ?? []) cards.set(x.id, x);
for (const cb of SECRET.combos) cards.set(cb.out.id, cb.out);
// cards a broken statement or a caught move of the culprit hands out
const extraCards = [...SECRET.statements.flatMap((st) => st.lines.flatMap((l) => (l.gives ? [l.gives] : []))), ...SECRET.watch.map((w) => w.card)];
for (const x of extraCards) cards.set(x.id, x);
{
  const refs: string[] = [];
  const walk = (v: unknown) => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (k === 'clue' && typeof x === 'string') refs.push(x); else walk(x); } };
  walk(SECRET.reveals);
  walk(EPISODE.postcards);
  for (const r of Object.values(SECRET.reveals)) refs.push(...(r.grant ?? []));
  const missing = [...new Set(refs.filter((id) => !cards.has(id)))];
  ok(missing.length === 0, `every clue a reveal or postcard points at exists${list(missing)}`);
  ok(SECRET.bonusClues.every((id) => EPISODE.clues.some((x) => x.id === id && x.bonus)), 'bonus clues are marked bonus in the study');
  ok(EPISODE.clues.filter((x) => x.bonus).every((x) => SECRET.bonusClues.includes(x.id)), 'every bonus card in the study is a bonus clue on the server');
  ok(EPISODE.locks.every((l) => SECRET.answers[l.id as Ep1LockId]?.length && SECRET.hints[l.id as Ep1LockId]?.length === 3), 'every lock has answers and three hints');
  ok(Object.keys(SECRET.answers).every((id) => EPISODE.locks.some((l) => l.id === id)), 'every answer belongs to a lock in the episode');
  ok(SECRET.hints.report?.length === 3 && SECRET.hints.decisive?.length === 3, 'report and decisive have three hint tiers');
  const opt = (k: keyof typeof EPISODE.report, id: string) => EPISODE.report[k].some((o) => o.id === id);
  ok(opt('culprit', SECRET.key.culprit) && opt('motive', SECRET.key.motive) && opt('place', SECRET.key.place) && opt('drawer', SECRET.key.drawer), 'report key is among the options');
  const ids = [...EPISODE.clues.map((x) => x.id), ...Object.values(SECRET.reveals).flatMap((r) => (r.clues ?? []).map((x) => x.id)), ...SECRET.combos.map((cb) => cb.out.id)];
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  ok(dup.length === 0, `card ids are unique${list(dup)}`);
}
// 6. Timeline: every card and every deduction puts at least one moment on the 타임라인 tab, in the agreed shape
{
  const people = new Set<CharId>(EPISODE.characters.map((x) => x.id));
  const shape = /^\d{4}-\d{2}-\d{2}( \d{2}:\d{2})?$/;
  const none: string[] = [], wrong: string[] = [];
  for (const x of cards.values()) {
    if (!x.timeline?.length) { none.push(x.id); continue; }
    for (const e of x.timeline) {
      const d = new Date(`${e.at.slice(0, 10)}T00:00:00Z`);
      if (!shape.test(e.at) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== e.at.slice(0, 10) || !e.text.trim() || (e.who ?? []).some((w) => !people.has(w))) wrong.push(`${x.id} ${e.at}`);
    }
  }
  ok(none.length === 0, `every card has timeline moments${list(none)}`);
  ok(wrong.length === 0, `every moment is 'YYYY-MM-DD[ HH:mm]' with text and known people${list(wrong)}`);
  // the timeline must not hand out a code: no moment on a public card falls on the lockbox's day
  const leak = EPISODE.clues.filter((x) => x.id !== 'calendar-june' && x.timeline?.some((e) => e.at.slice(5, 10) === '06-11'));
  ok(leak.length === 0, `no public card but the June page dates a moment 06-11${list(leak.map((x) => x.id))}`);
}
// 7. The side puzzles and the case logic
{
  const star = (x: number, y: number) => x * y - (x + y);
  ok(star(2, 3) === 1 && star(3, 4) === 5 && star(4, 5) === 11, '☆ examples on the laptop note fit a×b − (a+b)');
  ok(`${star(7, 8)}${star(3, 9)}` === SECRET.answers.laptop[0], `laptop = (7☆8)(3☆9) = ${star(7, 8)}${star(3, 9)}`);
  const dia = (x: number, y: number) => (x + y) % 12;
  ok(dia(9, 5) === 2 && dia(8, 7) === 3 && dia(10, 10) === 8, '◇ examples on page 99 fit (a+b) mod 12');
  ok(`${String(dia(7, 7)).padStart(2, '0')}${String(dia(1, 2)).padStart(2, '0')}` === SECRET.answers.proof99[0], 'page 99 = (7◇7)(1◇2) = 0203');
  ok(EPISODE.locks.filter((l) => l.freeHints).map((l) => `${l.id}:${l.freeHints}`).join() === 'door:1', 'only the door gives a free hint (tier ①)');
  const letterCard = EPISODE.clues.find((x) => x.id === 'letter')!;
  ok(EPISODE.letter.body.every((l) => letterCard.lines?.includes(l)), 'the letter card carries the whole letter (the cipher can be read from it)');
  const acro = EPISODE.letter.body.map((l) => l[0]).join('');
  ok(acro === SECRET.answers.warning[0], `letter acrostic reads ${acro}`);
  // 바닥 금고: the postcards with a number on the stamp, in the order 윤희 sent them. "결혼 10주년 여름" needs the
  // wedding year: the June page says 45주년 this year (2026).
  const wedding = 2026 - Number(EPISODE.clues.find((x) => x.id === 'calendar-june')!.rows![0][1].match(/(\d+)주년/)![1]);
  const year = (d: string) => (/결혼 (\d+)주년/.test(d) ? wedding + Number(d.match(/결혼 (\d+)주년/)![1]) : Number(d.slice(0, 4)));
  const numbered = EPISODE.postcards.filter((p) => /^\d$/.test(p.stamp));
  const code = [...numbered].sort((a, b) => year(a.date) - year(b.date)).map((p) => p.stamp).join('');
  ok(numbered.length === 4 && new Set(numbered.map((p) => year(p.date))).size === 4, 'four numbered postcards, four different years');
  ok(code === SECRET.answers.floor[0], `floor safe = numbered stamps by year sent = ${code}`);
  const wall = EPISODE.postcards.filter((p) => /^\d$/.test(p.stamp)).map((p) => p.stamp).join('');
  ok(wall !== code, 'the wall order is not already the code');
  // every id the combos and evidence lists name exists somewhere a run can get it
  const held = new Set<string>(EPISODE.clues.map((x) => x.id));
  for (const r of Object.values(SECRET.reveals)) { for (const x of r.clues ?? []) held.add(x.id); for (const g of r.grant ?? []) held.add(g); }
  for (const cb of SECRET.combos) held.add(cb.out.id);
  for (const x of extraCards) held.add(x.id);
  const missingIn = SECRET.combos.flatMap((cb) => [cb.a, cb.b]).filter((id) => !held.has(id));
  ok(missingIn.length === 0, `every combo input exists${list(missingIn)}`);
  const ev = SECRET.evidence;
  const all = [...ev.nature.notSuicide, ...ev.nature.plan, ...ev.culprit, ...ev.motive, ...ev.place, ...ev.drawer];
  const missingEv = all.filter((id) => !held.has(id));
  ok(missingEv.length === 0, `every evidence id exists${list(missingEv)}`);
  // TRUE needs a 'plan' card: only behind a side puzzle (laptop, rubbing, cipher, floor safe, sea door)
  const viaSide = new Set(['c-search-history', 'c-log-rubbing', 'c-warning', 'c-practice', 'c-doorlock', 'd-tide', 'd-searcher', 'd-prewritten', 'd-warned', 'd-practice', 'd-held', 'd-copied', 'c-no-slip']);
  ok(ev.nature.plan.every((id) => viaSide.has(id)), 'every "plan" card comes from a side puzzle or the culprit\'s move after a broken statement (선택 증거)');
  const sides = new Set(EPISODE.locks.filter((l) => l.optional).map((l) => l.id));
  ok(['laptop', 'warning', 'floor', 'seadoor'].every((id) => sides.has(id as never)), 'laptop, cipher, floor safe and sea door are side puzzles');
  // the motive is the past: each of its cards needs the 2023 article or 윤희's ledger
  const pastIds = new Set(['c-news-2023', 'c-yunhee-ledger']);
  const lineOf = (id: string) => SECRET.statements.flatMap((st) => st.lines).find((l) => l.gives?.id === id);
  ok(ev.motive.every((id) => { const cb = SECRET.combos.find((x) => x.out.id === id); const ln = lineOf(id); return cb ? pastIds.has(cb.a) || pastIds.has(cb.b) : !!ln?.cards?.some((c) => pastIds.has(c)); }), 'every motive card is built on 2023 (the article or the ledger)');
  ok(SECRET.reveals.scrap.clues?.some((x) => x.id === 'c-news-2023') === true && !EPISODE.locks.find((l) => l.id === 'scrap')!.optional, 'the 2023 article sits behind the scrap folder, a main lock');
  // every wrong suspect has an alibi deduction and a method / plan deduction that turns the suspicion away
  const clear: Record<string, string[]> = { jaemin: ['d-jaemin-clear', 'd-pills', 'd-not-nephew', 'd-planted'], haneul: ['d-haneul-clear', 'd-haneul-fiction', 'd-not-haneul-search'], mikyung: ['d-mikyung-clear', 'd-tea-time'] };
  const lacking = Object.entries(clear).flatMap(([, ids]) => ids.filter((id) => !held.has(id)));
  ok(lacking.length === 0, `each red herring has its clearing deductions${list(lacking)}`);
  ok(SECRET.combos.every((cb) => cb.out.kind === 'deduction' && cb.out.from?.includes(cb.a) && cb.out.from?.includes(cb.b)), 'combo cards are deductions naming their inputs');
  ok(new Set(SECRET.combos.map((cb) => cb.out.id)).size === SECRET.combos.length, 'combo outputs are unique');
  const pairs = SECRET.combos.map((cb) => [cb.a, cb.b].sort().join('+'));
  ok(new Set(pairs).size === pairs.length, 'no pair of cards makes two deductions');
  // each suspect: a motive card, a means / suspicion card
  const motive: Record<string, string[]> = { jaemin: ['c-jaemin-debt', 'c-insurance'], mikyung: ['c-contract', 'c-mikyung-visit'], haneul: ['c-haneul-credit', 'c-haneul-angry', 'c-manjo-draft'], no: ['c-vault-bank', 'c-yunhee-ledger'] };
  const means: Record<string, string[]> = { jaemin: ['c-pill-bag'], mikyung: ['c-mikyung-gift', 'c-mikyung-airport'], haneul: ['c-haneul-key', 'c-haneul-hand'], no: ['caretaker-log', 'c-feed-key'] };
  const absent = [...Object.values(motive), ...Object.values(means)].flat().filter((id) => !held.has(id));
  ok(absent.length === 0, `each suspect has motive and means cards${list(absent)}`);
}
// 8. 결정적 증거: the 유서's two habits (몇일 · 됬), checked against everything each person writes in the phone
{
  const note = EPISODE.clues.find((x) => x.id === 'fake-note')!.lines!.join(' ');
  ok(note.includes('몇일') && note.includes('됬'), '유서 has both habits');
  const habits = (txt: string) => `${txt.includes('몇일') ? 'A' : ''}${txt.includes('됬') ? 'B' : ''}`;
  const by = new Map<string, Set<string>>();
  const add = (who: string, txt?: string) => { if (!txt) return; if (!by.has(who)) by.set(who, new Set()); for (const k of habits(txt)) by.get(who)!.add(k); };
  const ph = SECRET.reveals.phone.phone!;
  for (const r of ph.chats) for (const m of r.msgs) add(m.from, m.text);
  for (const x of cards.values()) for (const m of x.chat ?? []) add(m.from, m.text);
  for (const m of ph.memos) add('me', m.body.join(' '));
  for (const v of ph.voice ?? []) add('me', v.lines.map((l) => l.text).filter((l) => !l.startsWith('[')).join(' '));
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
}
// 9. 조합 by numbers: every card has its own number; each sealed ??? number is reachable by exactly one pair of cards
{
  const { num, gate } = cardIndex(EPISODE, SECRET);
  const base = [...cards.values()].filter((x) => x.kind !== 'deduction');
  const noNum = base.filter((x) => !num.get(x.id)).map((x) => x.id);
  ok(noNum.length === 0, `every collectible card has a number${list(noNum)}`);
  const values = base.map((x) => num.get(x.id)!);
  const dupNum = values.filter((v, i) => values.indexOf(v) !== i);
  ok(dupNum.length === 0, `card numbers are unique${list(dupNum.map(String))}`);
  ok(values.every((v) => v >= 100 && v <= 499), 'card numbers are three digits (100–499), so every sum is too');
  const sealed = sealedCombos(EPISODE, SECRET);
  const ns = sealed.map((x) => x.n);
  ok(new Set(ns).size === ns.length, 'sealed numbers are unique');
  ok(ns.every((n) => !values.includes(n)), 'no sealed number equals a card number');
  const bad: string[] = [];
  for (const x of sealed) {
    const pairs: string[] = [];
    for (let i = 0; i < base.length; i++) for (let k = i + 1; k < base.length; k++) if (num.get(base[i].id)! + num.get(base[k].id)! === x.n) pairs.push(`${base[i].id}+${base[k].id}`);
    const mine = [x.a, x.b].sort().join('+');
    if (pairs.length !== 1 || pairs[0].split('+').sort().join('+') !== mine) bad.push(`${x.n} (${x.out.id}): ${pairs.join(' | ')}`);
  }
  ok(bad.length === 0, `each sealed number is reachable by its own pair only${list(bad)}`);
  const inputs = new Set(SECRET.combos.flatMap((cb) => [cb.a, cb.b]));
  ok(SECRET.combos.every((cb) => !inputs.has(cb.out.id)), 'deduction cards never combine again (the picker leaves them out)');
  ok(sealed.every((x) => x.after.every((l) => l === 'door' || EPISODE.locks.some((k) => k.id === l))), 'every sealed card opens behind real locks');
  ok(sealed.find((x) => x.out.id === 'd-ghostwriter')!.after.includes('forgery'), 'the decisive sealed card shows only after the forgery stage');
  ok(SECRET.combos.every((cb) => cb.topic && cb.topic.length <= 8), 'every sealed card has a short topic');
  const ungated = base.filter((x) => !gate.has(x.id) && !extraCards.some((e) => e.id === x.id)).map((x) => x.id);
  ok(ungated.length === 0, `every study, lock and phone card knows where it is handed out${list(ungated)}`);
  // the numbers carry no hint: the inputs of a combination are not simply neighbours in number order
  const order = [...values].sort((p, q) => p - q);
  const near = sealed.filter((x) => Math.abs(order.indexOf(num.get(x.a)!) - order.indexOf(num.get(x.b)!)) <= 1).length;
  ok(near <= 3, `few pairs sit side by side in number order (${near}/${sealed.length})`);
}
// 10. 진술 and the culprit's moves
{
  const { gate } = cardIndex(EPISODE, SECRET);
  const lockIds = new Set<string>(EPISODE.locks.map((l) => l.id));
  const exprs = new Set(['neutral', 'smile', 'nervous', 'shock', 'sad', 'angry', 'think']);
  const lines = SECRET.statements.flatMap((st) => st.lines.map((l) => ({ ...l, who: st.who, sheetAfter: st.after })));
  const ids = lines.map((l) => l.id);
  ok(new Set(ids).size === ids.length, 'statement line ids are unique');
  ok(['no', 'jaemin', 'mikyung', 'haneul'].every((w) => SECRET.statements.filter((st) => st.who === w).length === 1), 'one statement sheet per suspect');
  ok(SECRET.statements.every((st) => st.lines.length >= 2 && st.lines.length <= 6 && st.brush.trim().length > 0), 'every sheet has 2–6 lines and a brush-off');
  ok(SECRET.statements.every((st) => st.after.every((l) => lockIds.has(l))) && lines.every((l) => (l.after ?? []).every((x) => lockIds.has(x))), 'statements open behind real locks');
  const breakable = new Set(lines.filter((l) => l.cards?.length).map((l) => l.id));
  const badReq = lines.filter((l) => (l.requires ?? []).some((r) => !breakable.has(r) || !lines.some((x) => x.id === r && x.who === l.who))).map((l) => l.id);
  ok(badReq.length === 0, `follow-up lines need a breakable line of the same witness${list(badReq)}`);
  const badCard = lines.filter((l) => (l.cards ?? []).some((c) => !cards.has(c))).map((l) => l.id);
  ok(badCard.length === 0, `every contradicting card exists${list(badCard)}`);
  const badReact = lines.filter((l) => l.cards?.length && (!l.react || !l.react.lines.length || !exprs.has(l.react.expr))).map((l) => l.id);
  ok(badReact.length === 0, `every breakable line has a reaction${list(badReact)}`);
  ok(lines.every((l) => !l.react || l.cards?.length), 'a reaction belongs to a breakable line');
  // a line can be broken when it is said: one of its (non-deduction) cards comes from an area already open
  const early = lines.filter((l) => l.cards?.length && !l.cards.some((c) => {
    const k = cards.get(c); if (!k || k.kind === 'deduction') return false;
    const g = gate.get(c); return g === 'door' || ([...l.sheetAfter, ...(l.after ?? [])] as string[]).includes(g ?? '');
  })).map((l) => l.id);
  ok(early.length === 0, `every breakable line can be broken once it is said${list(early)}`);
  for (const w of ['jaemin', 'mikyung', 'haneul']) {
    const mine = lines.filter((l) => l.who === w);
    ok(mine.some((l) => l.gives) && mine.some((l) => !l.cards?.length), `${w}: a confession card and one true line`);
  }
  ok(lines.some((l) => l.who === 'no' && l.gives && SECRET.evidence.motive.includes(l.gives.id)), "노 씨's lies lead to the motive");
  ok(lines.some((l) => l.who === 'no' && l.cards?.includes('c-forensic')), '노 씨 can be met with the 감정 card (the decisive one stays the combination)');
  const givesNoCombo = extraCards.every((x) => !SECRET.combos.some((cb) => cb.a === x.id || cb.b === x.id));
  ok(givesNoCombo, 'statement and move cards are not combination inputs (the sealed numbers stay unique)');
  // the culprit's moves
  const wids = SECRET.watch.map((w) => w.id);
  ok(new Set(wids).size === wids.length && SECRET.watch.length >= 3, 'the culprit makes at least three moves, unique ids');
  ok(SECRET.watch.every((w) => w.after.every((l) => lockIds.has(l)) && (w.requires ?? []).every((r) => breakable.has(r))), 'moves start behind real locks and breakable lines');
  ok(SECRET.watch.every((w) => w.kind === 'text' || (w.show.seconds ?? 0) >= 5), 'timed moves give at least 5 seconds');
  ok(SECRET.watch.every((w) => w.show.lines.length > 0 && w.show.late.length > 0), 'every move says what is left when caught late');
  ok(SECRET.watch.every((w) => [...Object.values(SECRET.evidence.nature).flat(), ...Object.values(SECRET.evidence).filter(Array.isArray).flat()].includes(w.card.id) || w.kind === 'text'), 'every timed move gives evidence the report accepts');
  ok(SECRET.hints.testimony?.length === 3, 'statements have three hint tiers');
}
// 11. The public files hold no answer (the repo is public)
{
  const pub = ['src/lib/missingStudy/episode1.ts', 'src/lib/missingStudy/puzzles.ts', 'src/lib/missingStudy/types.ts'].map((f) => fs.readFileSync(f, 'utf8')).join('\n').replace(/\s/g, '');
  const leaks = Object.entries(SECRET.answers).flatMap(([lock, as]) => (lock === 'map' ? [] : as.filter((a) => a.replace(/\s/g, '').length >= 4 && pub.includes(a.replace(/\s/g, ''))).map((a) => `${lock}:${a}`)));
  ok(leaks.length === 0, `no answer is written in the public episode files${list(leaks)}`);
  const tracked = fs.existsSync('scripts/missing-study/episode1.secret.ts');
  ok(!tracked, 'no secret file inside the repo');
}
console.log(bad ? `\n${bad} problem(s)` : '\nall good');
process.exit(bad ? 1 : 0);
