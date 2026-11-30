// Re-checks episode 2 「퍼즐 저택 살인사건」 from scratch against its private episode2.secret.ts (see ./secret.ts):
// the fixed boards have exactly the answers the story needs, every lock has answers and three hints, every card a
// reveal, statement or move points at exists, every card carries timeline moments, and no answer leaks into the public
// files (the repo is public). Grows with the build phases; fails clearly when this machine does not have the secret.
// node --import ./scripts/missing-study/resolve-ts.mjs scripts/missing-study/check-ep2.ts
import fs from 'node:fs';
import path from 'node:path';
import { countSolutions as blockCount, isSolved as blockSolved } from '../../src/lib/blockstack';
import { allHaps } from '../../src/lib/gyulhap';
import { EPISODE2 } from '../../src/lib/missingStudy/episode2';
import { CHOI_PHONE_GYULHAP, CHOI_PHONE_HAPS, PARK_SAFE, STUDY_BLOCKSTACK, sudoku4Solutions } from '../../src/lib/missingStudy/puzzles2';
import type { Clue } from '../../src/lib/missingStudy/types';
import { type CipherSetting, decodeHangul, encodeHangul, settingCode } from '../../src/lib/missingStudy/hangulCipher';
import { cardIndex, loadSecret, sealedCombos, secretDir } from './secret';

const { SECRET, dir } = await loadSecret('ep2');
const answers = SECRET.answers as Record<string, string[] | undefined>;
const hints = SECRET.hints as Record<string, string[] | undefined>;
let bad = 0;
const ok = (cond: boolean, what: string) => { console.log(`${cond ? 'ok ' : 'BAD'}  ${what}`); if (!cond) bad++; };
const list = (ids: string[]) => (ids.length ? ` (${ids.join(', ')})` : '');

// 1. The boards
{
  // 결합 잠금 화면: exactly four 합 on the nine cards, nine different cards
  const haps = allHaps(CHOI_PHONE_GYULHAP);
  ok(CHOI_PHONE_GYULHAP.length === 9 && new Set(CHOI_PHONE_GYULHAP.map((c) => c.id)).size === 9, '결합: nine different cards');
  ok(haps.length === CHOI_PHONE_HAPS, `결합: exactly ${CHOI_PHONE_HAPS} 합 (${haps.map((h) => h.map((i) => i + 1).join('·')).join(', ')})`);
  if (answers['choi-phone']) {
    const want = haps.map((h) => h.map((i) => i + 1).join('')).sort().join('');
    ok(answers['choi-phone'].includes(want), '결합: the stored code is the four 합, sorted');
  }
  // 블록쌓기 4×4 + glass 1: one build only, and it is the one in puzzles/blockstack-4x4-seed1222.json
  ok(blockCount(STUDY_BLOCKSTACK, 2) === 1, '블록쌓기: exactly one build');
  const file = path.join(secretDir('ep2'), 'puzzles', 'blockstack-4x4-seed1222.json');
  if (fs.existsSync(file)) {
    const saved = JSON.parse(fs.readFileSync(file, 'utf8')) as { puzzle: typeof STUDY_BLOCKSTACK; answer: string };
    ok(JSON.stringify(saved.puzzle.views) === JSON.stringify(STUDY_BLOCKSTACK.views) && saved.puzzle.glass === STUDY_BLOCKSTACK.glass && saved.puzzle.blocks === STUDY_BLOCKSTACK.blocks, '블록쌓기: the board is seed 1222 (the confirmed one)');
    ok(blockSolved(STUDY_BLOCKSTACK, saved.answer.split('').map(Number)), '블록쌓기: the saved answer solves it');
    if (answers.blockstack) ok(answers.blockstack.includes(saved.answer), '블록쌓기: the stored code is that answer');
  } else ok(false, `블록쌓기: ${file} is there`);
}

// 1b. 박비서 방 금고: one filling only; the code is its diagonal
{
  const sol = sudoku4Solutions(PARK_SAFE.givens, 3);
  ok(sol.length === 1, `금고: exactly one filling (${sol.length})`);
  ok(PARK_SAFE.givens.filter(Boolean).length === 6, '금고: six numbers given');
  const diag = sol[0] ? [0, 5, 10, 15].map((i) => sol[0][i]).join('') : '';
  if (answers['park-safe']) ok(answers['park-safe'].includes(diag), '금고: the stored code is the diagonal of the solved board');
}

// 1c. 암호 쪽지: every coded note reads as its card with the setting that opens its stage
{
  const data = (SECRET.reveals as Record<string, { cipher?: { notes: { id: string; coded: string; stage: number }[] }; clues?: Clue[] } | undefined>)['look-mailbox']?.cipher;
  if (data) {
    const all = Object.values(SECRET.reveals).flatMap((r) => r?.clues ?? []);
    const set = (st: number): CipherSetting => (st === 2 ? { mode: 'shift', n: 6 } : { mode: 'mirror' });
    const bad = data.notes.filter((n) => { const card = all.find((x) => x.id === n.id); return !card || !card.lines?.some((l) => l.replace(/^"|"$/g, '') === decodeHangul(n.coded, set(n.stage))); }).map((n) => n.id);
    ok(bad.length === 0, `암호 쪽지: every note decodes to its card${list(bad)}`);
    ok(data.notes.every((n) => encodeHangul(decodeHangul(n.coded, set(n.stage)), set(n.stage)) === n.coded), '암호 쪽지: decoding and coding again gives the same note');
    ok(answers.mailbox1?.includes(settingCode({ mode: 'mirror' })) === true && answers.mailbox2?.some((a) => a.replace(/\s/g, '') === settingCode({ mode: 'shift', n: 6 })) === true, '암호 쪽지: the stored codes are the two settings');
    const wrong = data.notes.filter((n) => n.stage === 2).some((n) => decodeHangul(n.coded, { mode: 'mirror' }) === decodeHangul(n.coded, set(2)));
    ok(!wrong, '암호 쪽지: stage 2 does not read with the stage 1 table');
  }
}

// 2. Locks, hints, reveals
const { cards, gate } = cardIndex(EPISODE2, SECRET);
for (const cb of SECRET.combos) cards.set(cb.out.id, cb.out);
const pending = new Set<string>((SECRET as { pending?: string[] }).pending ?? []);
const lineIds = new Set(SECRET.statements.flatMap((st) => st.lines.map((l) => l.id)));
const eventIds = new Set(SECRET.watch.map((w) => w.id));
/** An id a run can meet now (a lock, a card, a line, a move) or one a later phase adds. */
const known = (id: string) => EPISODE2.locks.some((l) => l.id === id) || cards.has(id) || lineIds.has(id) || eventIds.has(id) || pending.has(id);
{
  ok(SECRET.id === EPISODE2.id, 'secret and public file are the same episode');
  ok(EPISODE2.locks[0]?.id === 'door' && EPISODE2.locks[0].requires.length === 0, "the first lock is 'door' (the server's inside rule)");
  const noAns = EPISODE2.locks.filter((l) => !answers[l.id]?.length).map((l) => l.id);
  ok(noAns.length === 0, `every lock has answers${list(noAns)}`);
  const noHint = EPISODE2.locks.filter((l) => l.kind !== 'look' && hints[l.id]?.length !== 3).map((l) => l.id);
  ok(noHint.length === 0, `every code lock has three hint tiers${list(noHint)}`);
  const stray = Object.keys(answers).filter((id) => !EPISODE2.locks.some((l) => l.id === id));
  ok(stray.length === 0, `every answer belongs to a lock in the episode${list(stray)}`);
  const lockIds = new Set(EPISODE2.locks.map((l) => l.id as string));
  // a lock may need a lock, a card, a statement line or a move (the server's ms_met)
  const badReq = EPISODE2.locks.filter((l) => l.requires.some((r) => !known(r))).map((l) => l.id);
  ok(badReq.length === 0, `locks need only things a run can meet${list(badReq)}`);
  const gates = Object.entries(SECRET.hintGates ?? {});
  ok(gates.every(([id, after]) => hints[id]?.length === 3 && after.every((x) => lockIds.has(x))), 'hint-only rows have three tiers and open behind real locks');
  const refs: string[] = [];
  const walk = (v: unknown) => { if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (k === 'clue' && typeof x === 'string') refs.push(x); else walk(x); } };
  walk(SECRET.reveals);
  for (const r of Object.values(SECRET.reveals)) refs.push(...(r?.grant ?? []));
  const missing = [...new Set(refs.filter((id) => !cards.has(id)))];
  ok(missing.length === 0, `every card a reveal points at exists${list(missing)}`);
  const ids = [...EPISODE2.clues.map((x) => x.id), ...Object.values(SECRET.reveals).flatMap((r) => (r?.clues ?? []).map((x) => x.id)), ...SECRET.combos.map((cb) => cb.out.id)];
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  ok(dup.length === 0, `card ids are unique${list(dup)}`);
  const nums = [...cards.values()].filter((x) => x.kind !== 'deduction').map((x) => x.num);
  ok(nums.every((n) => typeof n === 'number' && n >= 100 && n <= 499), 'every collectible card has a three-digit number (100–499)');
  ok(new Set(nums).size === nums.length, 'card numbers are unique');
  const cast = new Set(EPISODE2.characters.map((c) => c.id as string));
  const people = [...cards.values()].filter((x) => x.about.some((w) => !cast.has(w))).map((x) => x.id);
  ok(people.length === 0, `cards are about people of this episode${list(people)}`);
}

// 2b. Statements, the culprit's moves, the combinations, the report's judge and its endings
{
  const exprs = new Set(['neutral', 'smile', 'nervous', 'shock', 'sad', 'angry', 'think', 'stern', 'cold', 'worried']);
  const lines = SECRET.statements.flatMap((st) => st.lines.map((l) => ({ ...l, who: st.who, sheetAfter: st.after })));
  ok(lineIds.size === lines.length, 'statement line ids are unique');
  const ids = [...EPISODE2.locks.map((l) => l.id as string), ...cards.keys(), ...lineIds, ...eventIds];
  const clash = ids.filter((id, i) => ids.indexOf(id) !== i);
  ok(clash.length === 0, `no id is two things at once (a lock, a card, a line, a move)${list([...new Set(clash)])}`);
  ok(SECRET.statements.every((st) => st.brush.trim() && st.lines.length >= 2 && st.after.every(known)), 'every sheet has 2+ lines, a brush-off, and opens on something a run can meet');
  const badGate = lines.filter((l) => [...(l.after ?? []), ...(l.requires ?? [])].some((x) => !known(x))).map((l) => l.id);
  ok(badGate.length === 0, `line gates are known${list(badGate)}`);
  const badCard = lines.filter((l) => (l.cards ?? []).some((x) => !cards.has(x) && !pending.has(x))).map((l) => l.id);
  ok(badCard.length === 0, `every contradicting card exists or comes in a later phase${list(badCard)}`);
  const badReact = lines.filter((l) => l.cards?.length && (!l.react?.lines.length || !exprs.has(l.react.expr))).map((l) => l.id);
  ok(badReact.length === 0, `every breakable line has a reaction${list(badReact)}`);
  const nowBreakable = lines.filter((l) => l.cards?.some((x) => cards.has(x))).length;
  ok(nowBreakable >= 1, `${nowBreakable} line(s) can be broken with cards this phase has`);
  ok(SECRET.watch.every((w) => w.after.every(known) && (w.requires ?? []).every(known) && (w.kind === 'text' || (w.show.seconds ?? 0) >= 5) && w.show.late), 'moves open on known things, timed ones give 5 s+, each says what is left when late');
  // combinations: deductions naming their inputs, unique pairs; sealed numbers reachable by their own pair only
  ok(SECRET.combos.every((cb) => cb.out.kind === 'deduction' && cb.out.from?.includes(cb.a) && cb.out.from?.includes(cb.b) && cards.has(cb.a) && cards.has(cb.b)), 'combos are deductions of two cards that exist');
  // EP.2 combines in two slots (bible 18-5), not by sealed numbers: sums need not be unique, only the pairs
  const sealed = sealedCombos(EPISODE2, SECRET);
  const pairs = SECRET.combos.map((cb) => [cb.a, cb.b].sort().join('+'));
  ok(new Set(pairs).size === pairs.length && new Set(SECRET.combos.map((cb) => cb.out.id)).size === SECRET.combos.length, 'no pair makes two deductions, deductions are unique');
  ok(SECRET.combos.every((cb) => ![...SECRET.combos].some((x) => x.a === cb.out.id || x.b === cb.out.id)), 'deduction cards never combine again');
  ok(sealed.every((x) => x.after.every(known)), 'sealed cards open on known things');
  void gate;
  // the report: fields of the public form, ids that exist (or come later), an ending for every rule
  const judge = (SECRET as { judge?: { after: string[]; fields: Record<string, { key: string[]; alt?: { answer: string; needs: string[] }[]; all?: string[]; any?: string[] }>; rules: { ending: string; answer?: Record<string, string> }[]; default: string; bonus?: string[] } }).judge!;
  ok(!!judge, 'the report has a judge');
  const form = new Map(EPISODE2.report.map((f) => [f.id, f]));
  ok(Object.keys(judge.fields).every((f) => form.has(f)) && EPISODE2.report.every((f) => judge.fields[f.id]), 'judge fields = the report form');
  const badKey = Object.entries(judge.fields).filter(([f, x]) => ![...x.key, ...(x.alt ?? []).map((a) => a.answer)].every((k) => form.get(f)!.options.some((o) => o.id === k))).map(([f]) => f);
  ok(badKey.length === 0, `every key is among its field's options${list(badKey)}`);
  const evIds = Object.values(judge.fields).flatMap((x) => [...(x.all ?? []), ...(x.any ?? []), ...(x.alt ?? []).flatMap((a) => a.needs)]);
  const badEv = evIds.filter((id) => !cards.has(id) && !pending.has(id));
  ok(badEv.length === 0, `every proof card exists or comes in a later phase${list(badEv)}`);
  const badAns = judge.rules.filter((r) => Object.entries(r.answer ?? {}).some(([f, v]) => !form.get(f)?.options.some((o) => o.id === v))).map((r) => r.ending);
  ok(badAns.length === 0, `rule answers are real options${list(badAns)}`);
  const endings = SECRET.endings as Record<string, { scenes: unknown[] } | undefined>;
  const noEnd = [...new Set([...judge.rules.map((r) => r.ending), judge.default])].filter((e) => !endings[e]?.scenes.length);
  ok(noEnd.length === 0, `every ending a rule can give is written${list(noEnd)}`);
  ok(['true', 'normal', 'normal2', 'bad', 'bad2', 'bad3', 'bad4'].every((e) => endings[e]), 'all seven endings are there');
  ok(judge.after.every(known) && (judge.bonus ?? []).every(known), 'the report opens and its bonus is earned on known things');
  // act 1 can be played to its end now: the son's confession, the key, the wound and the coroner are all reachable
  ok(['son-confess', 'bedroom-key', 'wound', 'coroner', 'd-after-death', 'd-stabber'].every((id) => cards.has(id)), 'act 1 plays to the coroner (confession → key → wound → photo)');
}

// 3. Timeline: every card puts a moment on the 타임라인 tab, in the agreed shape
{
  const cast = new Set(EPISODE2.characters.map((x) => x.id as string));
  const shape = /^\d{4}-\d{2}-\d{2}( \d{2}:\d{2})?$/;
  const none: string[] = [], wrong: string[] = [];
  for (const x of cards.values() as Iterable<Clue>) {
    if (!x.timeline?.length) { none.push(x.id); continue; }
    for (const e of x.timeline) if (!shape.test(e.at) || !e.text.trim() || (e.who ?? []).some((w) => !cast.has(w))) wrong.push(`${x.id} ${e.at}`);
  }
  ok(none.length === 0, `every card has timeline moments${list(none)}`);
  ok(wrong.length === 0, `every moment is 'YYYY-MM-DD[ HH:mm]' with text and known people${list(wrong)}`);
}

// 4. The public files hold no answer (the repo is public)
{
  const pub = ['src/lib/missingStudy/episode2.ts', 'src/lib/missingStudy/cast2.ts', 'src/lib/missingStudy/puzzles2.ts', 'src/lib/missingStudy/types.ts', 'src/lib/puzzleCrime.ts',
    ...fs.readdirSync('src/components/puzzleMansion').map((f) => `src/components/puzzleMansion/${f}`)]
    .map((f) => fs.readFileSync(f, 'utf8')).join('\n').replace(/\s|\*\*/g, '');
  // the bold invitation digits are the door's puzzle (read one by one): only a literal run of the code is a leak
  const leaks = Object.entries(answers).flatMap(([lock, as]) => (as ?? []).filter((a) => a.replace(/\s/g, '').length >= 4 && pub.includes(a.replace(/\s/g, ''))).map((a) => `${lock}:${a}`));
  ok(leaks.length === 0, `no answer is written in the public episode files${list(leaks)}`);
  ok(!fs.existsSync('scripts/missing-study/episode2.secret.ts') && !fs.existsSync('src/lib/missingStudy/episode2.secret.ts'), 'no secret file inside the repo');
  ok(!dir.includes('.claude/worktrees'), 'the secret folder is outside the worktree');
}

console.log(bad ? `\n${bad} problem(s)` : '\nall good');
process.exit(bad ? 1 : 0);
