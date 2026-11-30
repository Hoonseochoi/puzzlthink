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
import { CHOI_PHONE_GYULHAP, CHOI_PHONE_HAPS, STUDY_BLOCKSTACK } from '../../src/lib/missingStudy/puzzles2';
import type { Clue } from '../../src/lib/missingStudy/types';
import { cardIndex, loadSecret, secretDir } from './secret';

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

// 2. Locks, hints, reveals
const { cards } = cardIndex(EPISODE2, SECRET);
for (const cb of SECRET.combos) cards.set(cb.out.id, cb.out);
{
  ok(SECRET.id === EPISODE2.id, 'secret and public file are the same episode');
  ok(EPISODE2.locks[0]?.id === 'door' && EPISODE2.locks[0].requires.length === 0, "the first lock is 'door' (the server's inside rule)");
  const noAns = EPISODE2.locks.filter((l) => !answers[l.id]?.length).map((l) => l.id);
  ok(noAns.length === 0, `every lock has answers${list(noAns)}`);
  const noHint = EPISODE2.locks.filter((l) => hints[l.id]?.length !== 3).map((l) => l.id);
  ok(noHint.length === 0, `every lock has three hint tiers${list(noHint)}`);
  const stray = Object.keys(answers).filter((id) => !EPISODE2.locks.some((l) => l.id === id));
  ok(stray.length === 0, `every answer belongs to a lock in the episode${list(stray)}`);
  const lockIds = new Set(EPISODE2.locks.map((l) => l.id as string));
  const badReq = EPISODE2.locks.filter((l) => l.requires.some((r) => !lockIds.has(r))).map((l) => l.id);
  ok(badReq.length === 0, `locks need only real locks${list(badReq)}`);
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
