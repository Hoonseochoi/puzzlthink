// Re-checks episode 2 「퍼즐 저택 살인사건」 from scratch against its private episode2.secret.ts (see ./secret.ts):
// the fixed boards have exactly the answers the story needs, every lock has answers and three hints, every card a
// reveal, statement or move points at exists, every card carries timeline moments, and no answer leaks into the public
// files (the repo is public). Grows with the build phases; fails clearly when this machine does not have the secret.
// node --import ./scripts/missing-study/resolve-ts.mjs scripts/missing-study/check-ep2.ts
import fs from 'node:fs';
import path from 'node:path';
import { countSolutions as blockCount, isSolved as blockSolved } from '../../src/lib/blockstack';
import { allHaps } from '../../src/lib/gyulhap';
import { oneLieSolutions, unpack } from '../../src/lib/propositionGo';
import { EPISODE2 } from '../../src/lib/missingStudy/episode2';
import { CHOI_PHONE_GYULHAP, CHOI_PHONE_HAPS, CAMERA2, KNIFE_SLOTS, KNIVES, LOGIC2, PARK_SAFE, STUDY_BLOCKSTACK, sudoku4Solutions } from '../../src/lib/missingStudy/puzzles2';
import { trails, trailCode } from '../../src/lib/missingStudy/trail';
import { countSolutions as strokeCount, isSolved as strokeSolved } from '../../src/lib/onestroke';
import { countSolutions as hitoriCount, isSolved as hitoriSolved } from '../../src/lib/hitori';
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

// 1d. 1막's hand puzzles: every logic lock has its board, each board one answer, and the stored code is that answer;
// the knife block's code puts every knife in the slot of its shape and leaves the others empty
{
  const logic = EPISODE2.locks.filter((l) => l.kind === 'logic');
  const noBoard = logic.filter((l) => !LOGIC2[l.id]).map((l) => l.id);
  ok(noBoard.length === 0, `every logic lock has a board${list(noBoard)}`);
  for (const [id, b] of Object.entries(LOGIC2)) {
    const code = (answers[id]?.[0] ?? '').replace(/[^01]/g, '');
    const marks = code.split('').map(Number);
    if (b.type === 'trail') {
      const t = trails(b, 2);
      ok(t.length === 1, `${id}: the footprint trail has exactly one way`);
      const cells = new Set(t[0] ?? []);
      ok(code.length === b.size * b.size && code === Array.from({ length: b.size * b.size }, (_, i) => (cells.has(i) ? '1' : '0')).join(''), `${id}: the stored code is that trail`);
      ok(trailCode(b, marks.map((m) => m === 1)) === code, `${id}: the board's own check accepts the stored code`);
    } else if (b.type === 'onestroke') {
      const r = strokeCount(b.size, b.numbers, 2, 4_000_000);
      ok(r.count === 1, `${id}: the one-stroke path has exactly one answer`);
      ok(strokeSolved({ size: b.size, numbers: b.numbers }, marks), `${id}: the stored code is that path`);
    } else {
      ok(hitoriCount(b.size, b.grid, 2).count === 1, `${id}: the hitori board has exactly one answer`);
      ok(marks.length === b.size * b.size && hitoriSolved({ size: b.size, grid: b.grid }, marks), `${id}: the stored code is that board`);
    }
  }
  const same = (a: { len: number; width: number; edge: string }, b: { len: number; width: number; edge: string }) => a.len === b.len && a.width === b.width && a.edge === b.edge;
  const want = KNIFE_SLOTS.map((sl) => KNIVES.find((k) => same(k, sl))?.id ?? 'empty').join(' ');
  ok(KNIVES.every((k) => KNIFE_SLOTS.filter((sl) => same(k, sl)).length === 1), '칼꽂이: every knife fits exactly one slot');
  ok(answers['look-knife-block']?.[0] === want, '칼꽂이: the stored code is each knife in its slot, the rest empty');
  // camera locks: a board each; the code is `need` different spots of the picture, sorted (as the lock sends them)
  for (const l of EPISODE2.locks.filter((x) => x.kind === 'camera')) {
    const b = CAMERA2[l.id], code = answers[l.id]?.[0] ?? '';
    ok(!!b, `${l.id}: the camera lock has its picture and spots`);
    if (!b) continue;
    const ids = code.split(' ');
    ok(ids.length === b.need && new Set(ids).size === b.need && ids.every((id) => b.spots.some((s) => s.id === id)) && ids.join(' ') === [...ids].sort().join(' '),
      `${l.id}: the stored code is ${b.need} different spots, sorted`);
    ok(fs.existsSync(`public/puzzle-mansion/ev/${b.pic}.webp`), `${l.id}: its picture is in public/puzzle-mansion/ev`);
  }
}

// 1b. Act 3's boards (their data rides in the reveals)
{
  const rv = SECRET.reveals as Record<string, import('../../src/lib/missingStudy/types').Reveal | undefined>;
  // 마방진: the start is 1–9 once each; every stored code is a 3×3 magic square, and all eight are stored
  const start = rv['look-toolbox']?.magic;
  if (start) {
    const magic = (q: number[]) => [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]].every((l) => l.reduce((a, i) => a + q[i], 0) === 15);
    ok([...start].sort().join('') === '123456789' && !magic(start), '마방진: the start uses 1–9 once and is not solved');
    const perms: number[][] = [];
    const go = (pre: number[], rest: number[]) => { if (!rest.length) { if (magic(pre)) perms.push(pre); return; } rest.forEach((x, i) => go([...pre, x], rest.filter((_, j) => j !== i))); };
    go([], [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const codes = answers.toolbox ?? [];
    ok(perms.length === 8 && perms.every((p) => codes.includes(p.join(''))) && codes.length === 8, '마방진: the eight magic squares are the stored codes');
    // fewest swaps from the start (cycle count) and how many squares are that close
    const swaps = (p: number[]) => { const pos = new Map(p.map((v, i) => [v, i])); const seen = new Set<number>(); let n = 0;
      for (let i = 0; i < 9; i++) { if (seen.has(i)) continue; let j = i, len = 0; while (!seen.has(j)) { seen.add(j); j = pos.get(start[j])!; len++; } n += len - 1; } return n; };
    const best = Math.min(...perms.map(swaps));
    ok(best === 3 && perms.filter((p) => swaps(p) === 3).length === 1, `마방진: three swaps at least, and one square only is three swaps away (best ${best})`);
  }
  // 명제 바둑: exactly one placement where exactly one card lies, and it is the stored code
  const pg = rv['look-goboard']?.propgo;
  if (pg) {
    const sol = oneLieSolutions(pg.props, pg.stones.length);
    const cells = sol.length === 1 ? unpack(sol[0].packed, pg.stones.length) : [];
    ok(sol.length === 1, `명제 바둑: one placement with exactly one lie (${sol.length})`);
    ok(pg.cells.length === 16 && pg.texts.length === pg.props.length, '명제 바둑: sixteen named cells, a text for every card');
    if (sol.length === 1) ok(answers.propgo?.includes(Array.from(cells, (c) => String(c).padStart(2, '0')).join('')) === true, `명제 바둑: the stored code is that placement (lie: card ${sol[0].lie + 1})`);
  }
  // 틀린 그림: the stored code is the things that differ (gone, or changed), leaving people out
  const sd = rv['choi-phone']?.spotdiff;
  if (sd) {
    const diff = [...new Set([...sd.a, ...sd.b].map((x) => x.id))].filter((id) => {
      const a = sd.a.find((x) => x.id === id), b = sd.b.find((x) => x.id === id);
      if ((a ?? b)!.kind === 'person') return false;
      return !a || !b || a.v !== b.v || a.x !== b.x || a.y !== b.y;
    }).sort();
    ok(answers.spotdiff?.includes(diff.join(' ')) === true, `틀린 그림: the stored code is the ${diff.length} differences (${diff.join(', ')})`);
    const ids = sd.b.map((x) => x.id);
    ok(new Set(ids).size === ids.length && new Set(sd.a.map((x) => x.id)).size === sd.a.length, '틀린 그림: ids are unique in each picture');
  }
  // 종소리: the stored count is the bells on the recording, all in its last seconds
  const rec = rv['look-recorder']?.recording;
  if (rec) {
    const bells = rec.sounds.filter((x) => x.kind === 'bell');
    ok(answers.bells?.includes(String(bells.length)) === true && bells.every((b) => b.at >= rec.length - 12 && b.at <= rec.length), `종소리: ${bells.length} bells, all in the last 12 s`);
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
  // an absence's return move (WatchShow.away.back) runs on the absence's countdown, not its own seconds, and gives no card
  const backs = new Set(SECRET.watch.flatMap((w) => (w.show.away ? [w.show.away.back] : [])));
  ok(SECRET.watch.every((w) => w.after.every(known) && (w.requires ?? []).every(known) && (w.kind === 'text' || backs.has(w.id) || (w.show.seconds ?? 0) >= 5) && w.show.late), 'moves open on known things, timed ones give 5 s+, each says what is left when late');
  ok(SECRET.watch.every((w) => !!w.card || backs.has(w.id)), 'every move but a return hands over a card');
  const badAway = SECRET.watch.filter((w) => w.show.away && (!SECRET.watch.some((b) => b.id === w.show.away!.back && b.after.includes(w.id) && (b.show.until ?? []).length > 0 && (b.show.until ?? []).every(known))
    || w.show.away.min <= 0 || (w.show.away.room && !EPISODE2.rooms.some((r) => r.id === w.show.away!.room)))).map((w) => w.id);
  ok(badAway.length === 0, `an absence has minutes, a real room, and a return move after it with known until ids${list(badAway)}`);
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
  // the 사건 해설 after every ending (twelve pages), and TRUE's star box scene before 「그 후」 (or the closed-box line)
  const ends = Object.values(endings) as import('../../src/lib/missingStudy/types').Ending[];
  ok(ends.every((e) => e.explain?.length === 12 && e.explain.every((p) => p.title && p.lines.length >= 2)), 'every ending has the twelve 해설 pages');
  const tr = endings.true as import('../../src/lib/missingStudy/types').Ending | undefined;
  ok(!!tr?.bonus && !!tr.nobonus && tr.bonusAt !== undefined && tr.bonusAt > 0 && tr.bonusAt < tr.scenes.length, 'TRUE plays the star box (or the closed box) between the noon scene and 「그 후」');
  // pictures kept on the server (ms_art): each belongs to a card that says so, and its file is there and small
  const art = (SECRET as { art?: Record<string, string> }).art ?? {};
  const flagged = [...cards.values()].filter((x) => x.heldPic).map((x) => x.id).sort();
  // a spot-the-difference pair is named by its lock's reveal (aImg / bImg): a key that is not a path, no card id
  const spotKeys = Object.values(SECRET.reveals as Record<string, import('../../src/lib/missingStudy/types').Reveal | undefined>).flatMap((r) => (r?.spotdiff ? [r.spotdiff.aImg, r.spotdiff.bImg] : [])).filter((k): k is string => !!k && !k.startsWith('/'));
  ok(spotKeys.every((k) => art[k] && !cards.has(k)), `held pictures: each spot-the-difference key has a picture and is no card id${list(spotKeys.filter((k) => !art[k] || cards.has(k)))}`);
  const cardArt = Object.keys(art).filter((k) => !spotKeys.includes(k)).sort();
  ok(JSON.stringify(flagged) === JSON.stringify(cardArt), `held pictures: the cards marked heldPic are the ones with a picture${list(flagged.filter((id) => !art[id]))}`);
  const badArt = Object.entries(art).filter(([, f]) => !fs.existsSync(path.join(dir, f)) || fs.statSync(path.join(dir, f)).size > 400000).map(([c]) => c);
  ok(badArt.length === 0, `held pictures: every file exists and is under 400 KB${list(badArt)}`);
  // a room close-up names its held picture by an opaque code (the repo is public): no code is a card id, and each code
  // belongs to exactly one card that has a picture (Clue.artAt)
  const codes = EPISODE2.rooms.flatMap((r) => (r.scene ?? []).flatMap((o) => (o.art?.held ? [`${r.id}/${o.id}:${o.art.held}`] : [])));
  const asCard = codes.filter((x) => cards.has(x.split(':')[1]));
  ok(asCard.length === 0, `held pictures: no room close-up names a card${list(asCard)}`);
  const badCode = codes.filter((x) => { const k = x.split(':')[1]; const owners = [...cards.values()].filter((c) => c.artAt === k); return owners.length !== 1 || !owners[0].heldPic; });
  ok(badCode.length === 0, `held pictures: every close-up code belongs to one card with a picture${list(badCode)}`);
  // the 목표 line's steps (sent per run by ms_goal): every id is something a run can meet, every step has a line
  const goalSteps = (SECRET as { goals?: { main: { show: string[]; done: string[]; text: string }[]; sub: { show: string[]; done: string[]; text: string }[] } }).goals;
  if (goalSteps) {
    const all = [...goalSteps.main, ...goalSteps.sub];
    const badGoal = [...new Set(all.flatMap((g) => [...g.show, ...g.done]).filter((id) => id !== 'report' && !known(id)))];
    ok(goalSteps.main.length > 0 && all.every((g) => g.text && g.done.length > 0) && badGoal.length === 0, `목표: every step has a line and needs only things a run can meet${list(badGoal)}`);
  }
  // the star box and the 관계도 (phase 5)
  const box = EPISODE2.locks.find((l) => l.id === 'starbox');
  ok(box?.kind === 'hidden' && box.freeWrongs === 5 && (SECRET.answers as Record<string, string[]>).starbox?.length > 0, '별 상자: a word slot with five free tries');
  const sc = ((SECRET as { scores?: Record<string, Record<string, { p: number; r?: number }>> }).scores ?? {}).starbox ?? {};
  const norm = (w: string) => w.toLowerCase().replace(/[\s\p{P}·~]/gu, '');
  const ans = new Set(((SECRET.answers as Record<string, string[]>).starbox ?? []).map(norm));
  ok(Object.keys(sc).length >= 30 && Object.entries(sc).every(([w, v]) => w === norm(w) && !ans.has(w) && v.p >= 0 && v.p < 100), '별 상자: the score table holds plain words (no answer), each under 100 %');
  const ranked = Object.values(sc).filter((v) => v.r).sort((x, y) => x.r! - y.r!);
  ok(ranked.every((v, i) => i === 0 || v.p <= ranked[i - 1].p), '별 상자: a higher rank never has a lower %');
  const links = (SECRET as { links?: import('../../src/lib/missingStudy/types').LinkSecret[] }).links ?? [];
  const cast = new Set(EPISODE2.characters.map((c) => c.id as string));
  const badEnd = links.filter((k) => ![k.a, k.b].every((x) => cast.has(x) || k.names?.[x])).map((k) => k.id);
  ok(links.length > 0 && badEnd.length === 0, `관계도: every line ends on a person of the cast or one it names${list(badEnd)}`);
  const badNeed = links.filter((k) => k.steps.some((st) => [...(st.needs ?? []), ...(st.any ?? [])].some((id) => id !== 'ending:true' && !known(id)))).map((k) => k.id);
  ok(badNeed.length === 0, `관계도: every step needs only things a run can meet${list(badNeed)}`);
  ok(new Set(links.map((k) => k.id)).size === links.length && links.every((k) => k.steps.length > 0 && k.steps.every((st) => st.name)), '관계도: ids are unique, every step has a name');
  const side = links.filter((k) => k.side);
  ok(side.length === 9 && side.every((k) => k.steps.length === 1), `관계도: nine side lines of one step (S needs ${Math.round(side.length * 0.8)})`);
  ok(judge.after.every(known) && (judge.bonus ?? []).every(known), 'the report opens and its bonus is earned on known things');
  // act 1 can be played to its end: the wound, the evidence that names the stabber, the confession, the call, the coroner
  ok(['wound', 'son-confess', 'lee-call', 'coroner', 'd-two-knives', 'd-glove-pair'].every((id) => cards.has(id)), 'act 1 plays to the coroner');
  // the report stays shut until the evidence has pointed at someone (not open from the front door)
  ok(!judge.after.includes('door') && judge.after.length > 0, 'the report opens only once act 1 evidence points at someone');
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
