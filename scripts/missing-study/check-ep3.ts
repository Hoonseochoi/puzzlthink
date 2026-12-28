// Re-checks episode 3 from scratch against its private episode3.secret.ts (see ./secret.ts): the fixed boards have
// exactly the answer the case needs and the stored code is that answer, every lock has answers and three hints, every
// pair joins two cards that some step really turns up, every card has a home, the suspect board fills completely, and
// no answer leaks into the public files (the repo is public). Fails clearly when this machine has no secret.
// node --import ./scripts/missing-study/resolve-ts.mjs scripts/missing-study/check-ep3.ts
import fs from 'node:fs';
import path from 'node:path';
import { EPISODE3, CLOCK3 as CLOCK, canFile } from '../../src/lib/missingStudy/episode3';
import { sudoku4Solutions } from '../../src/lib/missingStudy/puzzles2';
import { countSolutions as hitoriCount, isSolved as hitoriSolved, encodeCells as hitoriCode } from '../../src/lib/hitori';
import { countSolutions as lightCount, isSolved as lightSolved, encodeCells as lightCode } from '../../src/lib/lightup';
import { countSolutions as kenCount, isSolved as kenSolved, encodeCells as kenCode } from '../../src/lib/kenken';
import { countSolutions as sliCount, geometry as sliGeom, meetsClues as sliSolved } from '../../src/lib/slitherlink';
import { solveByLines as nonoLines, isSolved as nonoSolved, encodeCells as nonoCode } from '../../src/lib/nonogram';
import type { Clue, Place3, Plate3Board, Reveal, Spot3, Suspects3 } from '../../src/lib/missingStudy/types';
import { fileURLToPath } from 'node:url';
import { loadSecret } from './secret';

/** The checkout this script belongs to (scripts/missing-study/… → up two), NOT the one the private folder sits in. */
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const { SECRET, dir } = await loadSecret('ep3');
const answers = SECRET.answers as Record<string, string[] | undefined>;
const hints = SECRET.hints as Record<string, string[] | undefined>;
const reveals = SECRET.reveals as Record<string, Reveal | undefined>;
/** How many of each thing, and which names, the case is meant to have. Kept in the private seed, because writing the
 *  numbers and the names here would set out the case's shape in a public file. This script only compares. */
const SHAPE = (SECRET as { shape?: Record<string, unknown> }).shape ?? {};
const want = (k: string) => Number(SHAPE[k]);
const wantMap = (k: string) => (SHAPE[k] ?? {}) as Record<string, number>;
if (Object.keys(SHAPE).length === 0) { console.log('BAD  비공개 시드에 기대값(shape)이 없어요'); process.exit(1); }
let bad = 0;
const ok = (cond: boolean, what: string) => { console.log(`${cond ? 'ok ' : 'BAD'}  ${what}`); if (!cond) bad++; };
const list = (ids: string[]) => (ids.length ? ` (${ids.slice(0, 8).join(', ')}${ids.length > 8 ? ` +${ids.length - 8}` : ''})` : '');

const LOCKS = EPISODE3.locks;
const byId = new Map<string, (typeof LOCKS)[number]>(LOCKS.map((l) => [l.id as string, l]));

// ── 1. 판 네 개와 다시 채점할 한 판 ───────────────────────────────────────────────────────────────────────────────
// Each board must have ONE answer (else a player who keeps the rules could still be refused) and the code stored in
// the seed must be that answer.
{
  const plates: Record<string, Plate3Board> = {};
  for (const r of Object.values(reveals)) Object.assign(plates, r?.ep3?.plates ?? {});
  ok(Object.keys(plates).length === want('plates'), `손으로 푸는 판의 수가 시드와 같아요 (${Object.keys(plates).length})`);
  for (const [id, p] of Object.entries(plates)) {
    const code = answers[id]?.[0] ?? '';
    if (p.type === 'sudoku4') {
      const sol = sudoku4Solutions(p.givens, 2);
      ok(sol.length === 1, `${id}: 4×4 판의 답이 하나예요 (${sol.length})`);
      ok(sol[0]?.join('') === code, `${id}: 시드의 답이 그 판의 답이에요`);
    } else if (p.type === 'hitori') {
      const puz = { size: p.size, grid: p.grid };
      ok(hitoriCount(p.size, p.grid, 2).count === 1, `${id}: 히토리 판의 답이 하나예요`);
      const marks = code.split('').map(Number);
      ok(marks.length === p.size * p.size && hitoriSolved(puz, marks), `${id}: 시드의 답이 규칙을 지켜요`);
      ok(hitoriCode(marks) === code, `${id}: 부호가 판과 같은 방식이에요`);
    } else if (p.type === 'lightup') {
      const puz = { size: p.size, cells: p.cells };
      ok(lightCount(p.size, p.cells, 2).count === 1, `${id}: 라이트업 판의 답이 하나예요`);
      const marks = code.split('').map(Number);
      ok(marks.length === p.size * p.size && lightSolved(puz, marks), `${id}: 시드의 답이 규칙을 지켜요`);
      ok(lightCode(marks) === code, `${id}: 부호가 판과 같은 방식이에요`);
    } else if (p.type === 'slither') {
      ok(sliCount(p.rows, p.cols, p.clues) === 1, `${id}: 격자 판의 답이 하나예요`);
      const marks = code.split('').map(Number);
      const g = sliGeom(p.rows, p.cols);
      ok(marks.length === g.edgeCount, `${id}: 시드의 답이 변의 수와 같아요 (${marks.length}/${g.edgeCount})`);
      ok(sliSolved(p, marks), `${id}: 시드의 답이 고리 하나로 규칙을 지켜요`);
    } else if (p.type === 'nonogram') {
      const puz = { id: 0, size: p.size, clues: p.clues };
      const marks = code.split('').map(Number);
      const lines = nonoLines(p.size, p.clues);
      ok(!!lines && lines.every((v, i) => (v === 1) === (marks[i] === 1) && v !== -1), `${id}: 칠하는 판이 줄 풀이만으로 하나로 풀려요`);
      ok(marks.length === p.size * p.size && nonoSolved(puz, marks) && nonoCode(marks, marks.length) === code, `${id}: 시드의 답이 규칙을 지켜요`);
    } else {
      const puz = { size: p.size, cages: p.cages };
      ok(kenCount(puz, 2).count === 1, `${id}: 켄켄 판의 답이 하나예요`);
      const marks = code.split('').map(Number);
      ok(marks.length === p.size * p.size && kenSolved(puz, marks), `${id}: 시드의 답이 규칙을 지켜요`);
      ok(kenCode(marks) === code, `${id}: 부호가 판과 같은 방식이에요`);
    }
  }
}

// ── 2. 겹쳐 보는 문제지 ───────────────────────────────────────────────────────────────────────────────────────────
{
  const grids: Record<string, { n: number; sheet: (number | null)[]; key: (number | null)[] }> = {};
  for (const r of Object.values(reveals)) Object.assign(grids, r?.ep3?.grids ?? {});
  for (const [id, g] of Object.entries(grids)) {
    const n = g.n * g.n;
    ok(g.sheet.length === n && g.key.length === n, `${id}: 두 장이 같은 크기예요`);
    const differ = g.sheet.map((v, i) => (v !== g.key[i] ? i : -1)).filter((i) => i >= 0);
    ok(differ.length === wantMap('overlay')[id], `${id}: 어긋난 칸의 수가 시드와 같아요 (${differ.length})`);
    const code = answers[id]?.[0] ?? '';
    ok(code === g.sheet.map((v, i) => (v !== g.key[i] ? '1' : '0')).join(''), `${id}: 시드의 답이 어긋난 칸 그대로예요`);
    // the key sheet must be a real answer sheet, or a careful player would find a second mismatch
    const rows = new Set(Array.from({ length: g.n }, (_, r) => new Set(g.key.slice(r * g.n, r * g.n + g.n)).size));
    ok(rows.size === 1 && rows.has(g.n), `${id}: 해답지의 가로줄마다 숫자가 한 번씩이에요`);
    const colsOk = Array.from({ length: g.n }, (_, c) => new Set(Array.from({ length: g.n }, (_, r) => g.key[r * g.n + c])).size === g.n);
    ok(colsOk.every(Boolean), `${id}: 해답지의 세로줄마다 숫자가 한 번씩이에요`);
  }
}

// ── 3. 자물쇠마다 답과 힌트 ───────────────────────────────────────────────────────────────────────────────────────
{
  const noAnswer = LOCKS.filter((l) => !answers[l.id] || answers[l.id]!.length === 0).map((l) => l.id);
  ok(noAnswer.length === 0, `자물쇠마다 답이 있어요${list(noAnswer)}`);
  const needHint = LOCKS.filter((l) => l.kind !== 'look').map((l) => l.id);
  const noHint = needHint.filter((id) => (hints[id] ?? []).length !== 3);
  ok(noHint.length === 0, `손을 쓰는 단계마다 힌트가 세 단이에요${list(noHint)}`);
  const noReveal = LOCKS.filter((l) => !reveals[l.id]).map((l) => l.id);
  ok(noReveal.length === 0, `자물쇠마다 드러나는 것이 있어요 (빈 것이라도)${list(noReveal)}`);
  const badReq = LOCKS.flatMap((l) => l.requires.filter((r) => !byId.has(r)).map((r) => `${l.id}→${r}`));
  ok(badReq.length === 0, `앞선 단계가 전부 있는 단계예요${list(badReq)}`);
  ok(LOCKS[0]?.id === 'door', '첫 자물쇠가 door예요 (엔진이 공개 단서를 여기 매달아요)');
}

// ── 4. 카드와 쌍 ──────────────────────────────────────────────────────────────────────────────────────────────────
const cardAt = new Map<string, string>();
{
  for (const [id, r] of Object.entries(reveals)) for (const cl of (r?.clues ?? []) as Clue[]) {
    if (cardAt.has(cl.id)) ok(false, `카드 ${cl.id}가 두 군데서 나와요 (${cardAt.get(cl.id)}, ${id})`);
    cardAt.set(cl.id, id);
  }
  console.log(`     카드 ${cardAt.size}장`);
  const pairs = LOCKS.filter((l) => l.kind === 'pair');
  ok(pairs.length === want('pairs'), `쌍의 수가 시드와 같아요 (${pairs.length})`);
  const broken: string[] = [];
  for (const p of pairs) {
    const [a, b] = (answers[p.id]?.[0] ?? '').split('+');
    if (!a || !b) { broken.push(`${p.id}: 두 장이 아니에요`); continue; }
    for (const x of [a, b]) if (!cardAt.has(x)) broken.push(`${p.id}→${x}`);
    // both cards must be in hand by the time the slot opens: their steps are this pair's requires, or earlier
    for (const x of [a, b]) {
      const step = cardAt.get(x);
      if (!step) continue;
      const reach = new Set<string>();
      const walk = (id: string) => { for (const r of byId.get(id)?.requires ?? []) if (!reach.has(r)) { reach.add(r); walk(r); } };
      walk(p.id);
      if (step !== p.id && !reach.has(step)) broken.push(`${p.id}: ${x}는 ${step}에서 나오는데 그 전에 안 열려요`);
    }
    const both = answers[p.id] ?? [];
    ok(both.length === 2 && both[1] === `${b}+${a}`, `${p.id}: 두 장을 어느 쪽으로 놓아도 돼요`);
  }
  ok(broken.length === 0, `쌍마다 두 장이 제때 손에 들어와요${list(broken)}`);

  // What a gate must never do is strand a player. ms_pair_slots only lists a pair once its requires are met AND
  // both cards are held; until then it is counted in `pair_more` and no slot is drawn, so a gate cannot tell anyone
  // they are wrong — there is no way to try a pair the box has not offered. (An earlier rule here forbade any gate
  // beyond the two cards' own steps, on the belief that it could; the box does not work that way, and the rule
  // stopped the chain being ordered the way the writing needs.)
  // What WOULD strand a player is a gate on a step they can skip for good, or one that waits on itself.
  const stranded: string[] = [];
  for (const p of pairs) {
    const seen = new Set<string>();
    const walk = (id: string, from: string) => {
      for (const r of byId.get(id)?.requires ?? []) {
        if (r === p.id) { stranded.push(`${p.id}: ${from} 뒤에 다시 자기를 기다려요`); continue; }
        if (byId.get(r)?.optional) stranded.push(`${p.id}: 건너뛸 수 있는 ${r}을 기다려요`);
        if (!seen.has(r)) { seen.add(r); walk(r, r); }
      }
    };
    walk(p.id, p.id);
  }
  ok(stranded.length === 0, `쌍이 기다리는 것은 모두 반드시 지나가는 단계예요${list(stranded)}`);
}

// ── 9. 영장은 세 칸을 다 채워야 나가요 ────────────────────────────────────────────────────────────────────────────
// ms_report2 scores a field by its WEAKEST cited card, so an empty slot would score better than a weak one. The
// scoring is shared with EP.1 and EP.2, so the screen is what holds this: the button must stay off until the three
// slots are filled with three different cards.
{
  const who = 'someone';
  ok(!canFile(null, ['a', 'b', 'c']), '지목하지 않으면 청구가 안 돼요');
  ok(!canFile(who, ['a', '', 'c']), '가운데 칸이 비면 청구가 안 돼요');
  ok(!canFile(who, ['a', 'b']), '칸이 모자라면 청구가 안 돼요');
  ok(!canFile(who, ['', '', '']), '세 칸이 다 비면 청구가 안 돼요');
  ok(!canFile(who, ['a', 'a', 'c']), '같은 카드를 두 칸에 놓으면 청구가 안 돼요');
  ok(canFile(who, ['a', 'b', 'c']), '세 칸을 다른 카드로 채우면 청구가 돼요');
}

// ── 5. 용의자 판이 다 채워지나 ────────────────────────────────────────────────────────────────────────────────────
{
  const cols: string[] = []; const badges: string[] = [];
  const marks: Record<string, Record<string, string>> = {}; const lit: Record<string, Set<string>> = {};
  for (const l of LOCKS) {
    const s: Suspects3 | undefined = reveals[l.id]?.ep3?.suspects;
    if (!s) continue;
    for (const c of s.cols ?? []) if (!cols.includes(c.id)) cols.push(c.id);
    for (const b of s.badges ?? []) if (!badges.includes(b.id)) badges.push(b.id);
    for (const [who, m] of Object.entries(s.marks ?? {})) Object.assign(marks[who] ??= {}, m);
    for (const [who, ids] of Object.entries(s.lit ?? {})) for (const id of ids) (lit[who] ??= new Set()).add(id);
  }
  ok(cols.length === want('cols'), `칸의 수가 시드와 같아요 (${cols.length})`);
  ok(badges.length === want('badges'), `얼굴 옆 표의 수가 시드와 같아요 (${badges.length})`);
  // The board asks the questions; the PLAYER answers them. The game used to fill the cells and light the badges
  // itself, which crossed people off before anybody had reasoned anything — so now nothing in the data may write a
  // mark at all. These two guard that: a reveal that puts one back fails here rather than in somebody's playthrough.
  const setMarks = Object.entries(marks).flatMap(([who, m]) => Object.keys(m).map((c) => `${who}/${c}`));
  ok(setMarks.length === 0, `판의 칸은 게임이 안 채워요${list(setMarks)}`);
  const setLit = Object.entries(lit).flatMap(([who, ids]) => [...ids].map((b) => `${who}/${b}`));
  ok(setLit.length === 0, `얼굴 옆 표도 게임이 안 켜요${list(setLit)}`);
}

// ── 6. 엔딩과 심사 ────────────────────────────────────────────────────────────────────────────────────────────────
{
  const endings = SECRET.endings as Record<string, { id: string; scenes: unknown[] }>;
  const ids = Object.keys(endings);
  const wantEndings = (SHAPE.endings ?? []) as string[];
  ok(ids.length === wantEndings.length, `엔딩의 수가 시드와 같아요 (${ids.length})`);
  ok(ids.every((id) => wantEndings.includes(id)), '엔딩 id가 시드가 말하는 것들이에요 (이미 있는 id라 마이그레이션이 없어요)');
  const judge = (SECRET as { judge?: { rules?: { answer: Record<string, string>; ending: string }[]; fields?: Record<string, { key: string[] }> } }).judge;
  const field = String(SHAPE.judgeField ?? '');
  const picks = (judge?.rules ?? []).map((r) => r.answer[field]).filter(Boolean);
  ok(picks.length === want('judgeRules'), `지목마다 엔딩이 정해져 있어요 (${picks.length})`);
  ok((judge?.rules ?? []).every((r) => ids.includes(r.ending)), '심사가 가리키는 엔딩이 전부 있어요');
}

// ── 7. 공개 파일에 답이 새지 않나 ─────────────────────────────────────────────────────────────────────────────────
{
  const repo = REPO;
  const pub = ['src/lib/missingStudy/episode3.ts', 'src/lib/puzzleCrime.ts', 'src/components/sleepless/SleeplessGame.tsx',
    'src/components/sleepless/PlateLock3.tsx', 'src/components/sleepless/GridOverlay3.tsx', 'src/components/sleepless/SuspectBoard3.tsx']
    .map((f) => path.join(repo, f)).filter((f) => fs.existsSync(f));
  const text = pub.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  // matched as a whole word: one answer is an ordinary English word, and the engine's own `solved` must not read as
  // that answer sitting in a public file. A real leak would be the word standing on its own.
  const whole = (a: string) => new RegExp(`(^|[^A-Za-z0-9가-힣])${a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^A-Za-z0-9가-힣]|$)`).test(text);
  const leaks = [...new Set(Object.values(answers).flatMap((a) => a ?? []))]
    .filter((a) => a.length >= 3 && !a.includes('+') && whole(a));
  ok(leaks.length === 0, `공개 파일에 답이 없어요${list(leaks)}`);
  const cards = [...cardAt.keys()].filter((id) => text.includes(id));
  ok(cards.length === 0, `공개 파일에 증거 id가 없어요${list(cards)}`);
}

// ── 11. 그림을 가리키는데 그 그림이 없나 ──────────────────────────────────────────────────────────────────────────
// A zoom's `src` is not a path: it is fetched as an ms_art row by that id, so it needs an ART entry pointing at a real
// file. Without one the lock draws nothing to tap and cannot be solved — and nothing failed at build time to say so.
{
  const art = (SECRET as { art?: Record<string, string> }).art ?? {};
  // the zooms ride on a reveal (reveals['a1-diary'].ep3.zooms), not on SECRET itself
  const zooms: Record<string, { src?: string }> = {};
  for (const r of Object.values(SECRET.reveals ?? {}) as { ep3?: { zooms?: Record<string, { src?: string }> } }[])
    Object.assign(zooms, r.ep3?.zooms ?? {});
  ok(Object.keys(zooms).length > 0, `확대 그림을 읽어 왔어요 (${Object.keys(zooms).length}개)`);
  const srcs = Object.entries(zooms).map(([id, z]) => [id, z.src ?? ''] as const);
  const noEntry = srcs.filter(([, src]) => src && !src.startsWith('/') && !art[src]);
  ok(noEntry.length === 0, noEntry.length === 0
    ? '확대 그림마다 ART 항목이 있어요'
    : `확대 그림 ${noEntry.length}개가 아직 안 왔어요 — 그림이 오는 대로 ART에 넣어야 눌 자리가 생겨요. `
      + `그때까지 이 자물쇠들은 못 풀어요 (코드 문제가 아니라 그림 대기예요)${list(noEntry.map(([id, src]) => `${id}:${src}`))}`);

  // ms_art.data has a 400 KB check constraint, so an oversize picture is not a slow page — it cannot be seeded
  // at all, and the apply file dies halfway. Catch it here, where the message can say which file.
  const LIMIT = 400_000;
  const heavy = Object.entries(art)
    .filter(([, f]) => fs.existsSync(path.join(dir, f)) && fs.statSync(path.join(dir, f)).size > LIMIT)
    .map(([id, f]) => `${id} ${(fs.statSync(path.join(dir, f)).size / 1000).toFixed(0)}KB`);
  ok(heavy.length === 0, heavy.length === 0
    ? `그림이 전부 ${LIMIT / 1000}KB 아래예요 (ms_art 제약)`
    : `ms_art에 안 들어가는 큰 그림이 있어요 — 다시 뽑아야 해요${list(heavy)}`);
  const gone = Object.entries(art).filter(([, f]) => !fs.existsSync(path.join(dir, f)));
  ok(gone.length === 0, `ART이 가리키는 파일이 전부 있어요${list(gone.map(([c, f]) => `${c}:${f}`))}`);
}

// ── 10. S등급을 받을 수 있나 ──────────────────────────────────────────────────────────────────────────────────────
// ms_grade's S asks for `bonus`, and an episode without one can never be awarded it. It also has to be worth earning:
// every step the bonus names must be one the warrant does NOT need, or S would come free with the true ending.
{
  const j = (SECRET as { judge?: { bonus?: string[]; after?: string[]; grade?: Record<string, number | string> } }).judge;
  const bonus = j?.bonus ?? [];
  ok(bonus.length > 0, `S등급에 필요한 보너스가 정해져 있어요 (${bonus.length}단계)`);
  ok(bonus.every((id) => byId.has(id)), `보너스가 가리키는 단계가 전부 있어요${list(bonus.filter((id) => !byId.has(id)))}`);

  // what the warrant cannot be filed without: the warrant step's requires, and everything under them
  const needed = new Set<string>();
  const walk = (id: string) => { for (const r of byId.get(id)?.requires ?? []) if (!needed.has(r)) { needed.add(r); walk(r); } };
  walk('a3-warrant');
  for (const id of j?.after ?? []) { needed.add(id); walk(id); }
  const free = bonus.filter((id) => needed.has(id));
  ok(free.length === 0, `보너스 단계는 영장에 필요 없는 것들이에요 (그래서 S가 거저 안 나와요)${list(free)}`);

  // and each one must be reachable: its own requires have to sit somewhere in the case
  const unreachable = bonus.filter((id) => (byId.get(id)?.requires ?? []).some((r) => !byId.has(r)));
  ok(unreachable.length === 0, `보너스 단계마다 앞선 단계가 전부 있어요${list(unreachable)}`);

  const g = j?.grade ?? {};
  const num = (k: string) => Number(g[k]);
  ok(Object.keys(g).length > 0, 'S·A 기준이 이 사건 길이에 맞게 정해져 있어요');
  ok(num('s_help') <= num('a_help') && num('s_min') <= num('a_min'), 'S 기준이 A 기준보다 느슨하지 않아요');
}

// ── 8. 공개 폴더에 답을 말하는 파일 이름이 없나 ───────────────────────────────────────────────────────────────────
// Anything under public/ is fetchable by URL by anyone, so a file there must not give the case away — not in what it
// shows and not in its name. A picture that does give it away belongs in ms_art, where the server only sends it to a
// run that holds the card.
{
  const dirPath = path.join(REPO, 'public/puzzle-contest');
  const walk = (d: string): string[] => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true })
    .flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])) : []);
  const files = walk(dirPath).map((f) => path.relative(dirPath, f));
  // words that would tell a passer-by how it ends, or who did it
  const telling = /(^|[/_-])(true|real|answer|killer|culprit|guilty|wrong|bad|ending|spoiler|solution|solved)([/_.-]|$)/i;
  // a check over nothing is not a check: say where it looked when the folder is not there
  ok(files.length > 0, `공개 그림 폴더에 파일이 있어요 (${dirPath})`);
  const named = files.filter((f) => telling.test(f));
  ok(named.length === 0, `공개 폴더의 파일 이름이 결말을 말하지 않아요 (${files.length}개 검사)${list(named)}`);
  // the cards whose pictures carry the case are served through ms_art, never from public/. The seed names each card's
  // file, so the file name itself is what is looked for — a card id would collide with unrelated pictures that happen
  // to share a word (the card c-lock and the scene cut-in cut/lock.webp are not the same picture).
  const art = (SECRET as { art?: Record<string, string> }).art ?? {};
  const base = (f: string) => path.basename(f).toLowerCase();
  const pubNames = new Set(files.map(base));
  const inPublic = Object.entries(art).filter(([, file]) => pubNames.has(base(file))).map(([card]) => card);
  ok(inPublic.length === 0, `증거 그림은 서버가 쥐고 있어요 (공개 폴더에 없어요)${list(inPublic)}`);
}

// ── 12. 힌트 사다리 ──────────────────────────────────────────────────────────────────────────────────────────────
// A ladder is: where to look, how to read it, then the answer. The first rungs were once one generated sentence
// repeated nineteen times, which told a player nothing about which lock they were stuck on — so they must differ.
// Nothing here knows the case: it compares the strings the seed already holds.
{
  const ladders = Object.entries(hints).filter(([, h]) => (h?.length ?? 0) > 0) as [string, string[]][];
  ok(ladders.length > 20, `힌트가 붙은 자물쇠 ${ladders.length}개를 읽어 왔어요`);
  const short = ladders.filter(([, h]) => h.length < 3).map(([id]) => id);
  ok(short.length === 0, `사다리가 전부 세 단 이상이에요${list(short)}`);
  const seen = new Map<string, string>();
  const dup: string[] = [];
  for (const [id, h] of ladders) {
    const first = h[0].trim();
    if (seen.has(first)) dup.push(`${seen.get(first)}=${id}`); else seen.set(first, id);
  }
  ok(dup.length === 0, dup.length === 0
    ? '첫 단이 자물쇠마다 달라요 (같은 문장을 돌려 쓰지 않아요)'
    : `첫 단이 똑같은 자물쇠가 있어요${list(dup)}`);
  // a rung must not hand over the shape of the code — that is what makes guessing cheap
  const fmt = ladders.flatMap(([id, h]) => h.filter((r) => /[네세두한다섯여섯]\s*자리|자릿수|\d\s*자리/.test(r)).map(() => id));
  ok(fmt.length === 0, fmt.length === 0 ? '어느 단도 자릿수를 알려 주지 않아요' : `자릿수를 말하는 단이 있어요${list([...new Set(fmt)])}`);
}

// ── 13. 자물쇠 화면의 안내문 ──────────────────────────────────────────────────────────────────────────────────────
// A lock screen shows the locked thing and nothing that helps open it. Where to look and how to work it out belong to
// the hint ladder; the clue itself belongs in the place, to be found by looking. A prompt that states the code's length
// makes guessing cheap, and one that says where the code is written removes the step the lock exists for.
// Nothing here knows the case: these are shapes of sentence, matched against the strings the seed already holds.
{
  const steps: Record<string, { prompt?: string }> = {};
  for (const r of Object.values(reveals)) Object.assign(steps, r?.ep3?.steps ?? {});
  const prompts = Object.entries(steps).filter(([, st]) => (st?.prompt ?? '').trim().length > 0) as [string, { prompt: string }][];
  ok(prompts.length > 10, `안내문이 달린 단계 ${prompts.length}개를 읽어 왔어요`);

  // 1) no prompt may state how long the code is — the input boxes already show that
  const COUNT = /[일이삼사오육칠팔구십한두세네]\s*자리|자릿수|글자\s*[한두세네]\s*개|낱말\s*(하나|한\s*개)/;
  const counted = prompts.filter(([, st]) => COUNT.test(st.prompt)).map(([id]) => id);
  ok(counted.length === 0, counted.length === 0
    ? '어느 안내문도 자릿수를 알려 주지 않아요'
    : `자릿수를 말하는 안내문이 있어요${list(counted)}`);

  // 2) no prompt may say that the answer is somewhere, or that the code is written on something. Only the locks a
  //    player types into are checked: a board or a filter has no hidden source to point at.
  const TYPED = new Set(['digits', 'word']);
  const typed = prompts.filter(([id]) => TYPED.has(byId.get(id)?.kind ?? ''));
  const POINTER = /답\s*[:：]|답(이|은)\s*(있|없|새겨|적혀|여기)/;
  const WRITTEN = /번호를?\s*(적어|찍어|새겨|달고)|번호가?\s*(적혀|새겨|쓰여)/;
  const pointing = typed.filter(([, st]) => POINTER.test(st.prompt) || WRITTEN.test(st.prompt)).map(([id]) => id);
  ok(pointing.length === 0, pointing.length === 0
    ? '비밀번호 자물쇠의 안내문이 답의 자리를 가리키지 않아요'
    : `답의 자리를 가리키는 안내문이 있어요${list(pointing)}`);
}

// ── 14. 평면도와 방, 그리고 눈으로 찾는 자리 ──
// 「현장」이 목록이 아니라 평면도가 되면서, 자물쇠는 방 안의 **자리**를 통해서만 닿아요.
// 자리가 빠진 자물쇠는 화면 어디에도 없는 거예요 — 봇은 통과하니까 사람 눈으로는 안 잡혀요.
{
  const places: Place3[] = [];
  for (const r of Object.values(reveals)) for (const pl of r?.ep3?.places ?? []) if (!places.some((x) => x.id === pl.id)) places.push(pl as Place3);
  ok(places.length > 0, `평면도가 있는 장소 ${places.length}곳을 읽어 왔어요`);
  const rooms = places.flatMap((pl) => (pl.map?.rooms ?? []).map((r) => ({ pl, r })));
  ok(rooms.length > 0, `방 ${rooms.length}개가 평면도에 올라가 있어요`);

  const dupRoom = rooms.map(({ r }) => r.id).filter((id, i, a) => a.indexOf(id) !== i);
  ok(dupRoom.length === 0, dupRoom.length === 0 ? '방 id가 겹치지 않아요' : `같은 id의 방: ${list(dupRoom)}`);

  const spots = rooms.flatMap(({ pl, r }) => (r.scene?.spots ?? []).map((s) => ({ at: `@${pl.id}/${r.id}`, r, s })));
  const dupSpot = spots.map(({ s }) => s.id).filter((id, i, a) => a.indexOf(id) !== i);
  ok(dupSpot.length === 0, dupSpot.length === 0 ? '자리 id가 겹치지 않아요' : `같은 id의 자리: ${list(dupSpot)}`);

  // every lock that says where it is must have a spot there
  const steps2: Record<string, { at?: string }> = {};
  for (const r of Object.values(reveals)) Object.assign(steps2, r?.ep3?.steps ?? {});
  // 방 그림의 자리에서 줍는 카드가 자리 없이 나가면, 방에 가기도 전에 증거함에 들어가요
  const cardAt = new Map(Object.values(reveals).flatMap((r) => (r?.clues ?? []).map((c) => [c.id, c.at] as const)));
  const inPair = new Set(Object.values(reveals).flatMap((r) => (r?.clues ?? []).flatMap((c) => c.from ?? [])));
  const loose = spots.filter(({ at, s }) => s.card && !inPair.has(s.card) && cardAt.get(s.card) !== at).map(({ s }) => s.card!);
  ok(loose.length === 0, `방에 놓인 단서 카드는 그 방에서 찾아야 들어와요${loose.length ? ` (${loose.join(', ')})` : ''}`);
  const placed = Object.entries(steps2).filter(([, st]) => (st?.at ?? '').startsWith('@'));
  const onSpot = new Set(spots.map(({ s }) => s.lock).filter(Boolean) as string[]);
  const unreachable = placed.filter(([id]) => !onSpot.has(id)).map(([id]) => id);
  ok(unreachable.length === 0, unreachable.length === 0
    ? `자리에 놓인 자물쇠 ${placed.length}개 — 빠진 것 없어요`
    : `방에 있다는데 눈으로 찾을 자리가 없는 자물쇠${list(unreachable)}`);

  // and a spot must sit in the room its lock claims
  const wrongRoom = spots.filter(({ at, s }) => s.lock && (steps2[s.lock]?.at ?? at) !== at).map(({ s }) => `${s.lock}@${s.id}`);
  ok(wrongRoom.length === 0, wrongRoom.length === 0 ? '자리와 자물쇠가 같은 방을 가리켜요' : `다른 방에 놓인 자리${list(wrongRoom)}`);

  // a spot points at a card, a lock, another room, or says a line — never at nothing, never at a ghost
  const empty = spots.filter(({ s }) => !s.lock && !s.card && !s.room && !s.say).map(({ s }) => s.id);
  ok(empty.length === 0, empty.length === 0 ? '아무 일도 안 하는 자리는 없어요' : `눌러도 아무것도 없는 자리${list(empty)}`);
  const ghostLock = spots.filter(({ s }) => s.lock && !byId.has(s.lock)).map(({ s }) => `${s.id}→${s.lock}`);
  const roomIds = new Set(rooms.map(({ r }) => r.id));
  const ghostRoom = spots.filter(({ s }) => s.room && !roomIds.has(s.room)).map(({ s }) => `${s.id}→${s.room}`);
  ok(ghostLock.length === 0 && ghostRoom.length === 0, ghostLock.length === 0 && ghostRoom.length === 0
    ? '자리가 가리키는 자물쇠와 방이 전부 있어요' : `없는 걸 가리키는 자리${list([...ghostLock, ...ghostRoom])}`);

  // A lock you must open to close an act has to sit in a room that is open DURING that act. Get this
  // wrong and the act can never be closed by playing: the room that holds the last clue only unlocks
  // in the act that the close would have started. The bot never saw it, because it opens locks by
  // address and never asks whether a player could walk to one.
  const actOfLock = new Map<string, number>();
  { let a = 1; for (const l of LOCKS) { actOfLock.set(l.id, a); if (l.id === 'act1-end') a = 2; else if (l.id === 'act2-end') a = 3; } }
  const roomActOfLock = new Map<string, { room: string; act: number }>();
  for (const { r } of rooms) for (const sp of (r.scene?.spots ?? [])) if (sp.lock) roomActOfLock.set(sp.lock, { room: r.id, act: r.act ?? 1 });
  const walledIn: string[] = [];
  for (const [lockId, lockAct] of actOfLock) {
    const where = roomActOfLock.get(lockId);
    if (!where) continue;
    if (where.act > lockAct) walledIn.push(`${lockId}: ${lockAct}막 자물쇠인데 방 ${where.room}은 ${where.act}막에 열려요`);
  }
  ok(walledIn.length === 0, `막을 닫는 데 필요한 자물쇠는 모두 그 막에 들어갈 수 있는 방에 있어요${walledIn.length ? ` — ${walledIn.join(' / ')}` : ''}`);

  // The screen reads the act off the LATEST clock time reached, not off the order of the chain. So a step
  // whose clock belongs to a later act drags the map back to that act's rooms the moment it is solved, and
  // whatever should have opened stays dark — which is how moving two steps between acts once cost five locks.
  // Keep it simple and catch the whole family: along the chain the clock may never run backwards.
  const timed = LOCKS.filter((l) => CLOCK[l.id as keyof typeof CLOCK]);
  const backwards: string[] = [];
  for (let i = 1; i < timed.length; i++) {
    const prev = CLOCK[timed[i - 1].id as keyof typeof CLOCK] as string;
    const here = CLOCK[timed[i].id as keyof typeof CLOCK] as string;
    if (here < prev) backwards.push(`${timed[i].id} ${here} < ${timed[i - 1].id} ${prev}`);
  }
  ok(backwards.length === 0, `단계 차례대로 시계가 앞으로만 가요${list(backwards)}`);

  // a room whose picture is not there draws 「그림 준비 중」 — the very thing we are replacing lists with
  const scenePics = [...new Set([...rooms.map(({ r }) => r.scene?.pic), ...places.map((pl) => pl.map?.pic), ...places.map((pl) => pl.bg)].filter(Boolean) as string[])];
  const artDir = path.join(REPO, 'public/puzzle-contest');
  const missingPic = scenePics.filter((v) => !fs.existsSync(path.join(artDir, `${v}.webp`)));
  ok(missingPic.length === 0, missingPic.length === 0
    ? `방과 평면도 그림 ${scenePics.length}장이 전부 공개 폴더에 있어요`
    : `그림이 없어서 「준비 중」이 뜰 자리${list(missingPic)}`);

  // boxes stay on the picture
  const offPlan = rooms.filter(({ r }) => r.x < 0 || r.y < 0 || r.x + r.w > 100 || r.y + r.h > 100).map(({ r }) => r.id);
  const offPic = spots.filter(({ s }) => s.x < 0 || s.y < 0 || s.x + s.w > 100 || s.y + s.h > 100).map(({ s }) => s.id);
  ok(offPlan.length === 0 && offPic.length === 0, offPlan.length === 0 && offPic.length === 0
    ? '방과 자리가 전부 그림 안에 있어요' : `그림 밖으로 나간 것${list([...offPlan, ...offPic])}`);

  // two boxes over one another make a tap a coin toss. Boxes that lead to the same place may overlap
  // freely (the locked door and its keypad are one lock); boxes that lead elsewhere may not.
  const leadsTo = (sp: Spot3) => sp.lock ?? sp.card ?? sp.room ?? sp.say ?? sp.id;
  const clashes: string[] = [];
  for (const { r } of rooms) {
    const here = r.scene?.spots ?? [];
    for (let i = 0; i < here.length; i++) for (let j = i + 1; j < here.length; j++) {
      const a = here[i], b = here[j];
      if (leadsTo(a) === leadsTo(b)) continue;
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox <= 0 || oy <= 0) continue;
      const share = (ox * oy) / Math.min(a.w * a.h, b.w * b.h);
      if (share > 0.2) clashes.push(`${r.id}: ${a.id}/${b.id} ${Math.round(share * 100)}%`);
    }
  }
  ok(clashes.length === 0, clashes.length === 0
    ? '서로 다른 걸 주는 자리끼리 겹치지 않아요'
    : `자리가 겹쳐서 어느 쪽이 눌릴지 몰라요${list(clashes)}`);

  // a room you can never enter is a room nobody will see
  const reachable = new Set(rooms.filter(({ r }) => (r.x > 0 || r.y > 0) && r.w > 0 && r.h > 0).map(({ r }) => r.id));
  ok(reachable.size === rooms.length, reachable.size === rooms.length
    ? '평면도에서 못 누르는 방은 없어요' : '평면도에 자리를 못 잡은 방이 있어요');
}

{
  // The acts are OUR division of the case. A player must never meet one: no 「1막」, no "ACT 2", and no step that
  // says it opens or closes one. Only strings the game can draw are looked at — every string the seed and the public
  // step list hold — so code comments, which talk about acts freely, are out of reach of this by construction.
  // Ordinary words keep their 막: 「얇은 막」, 「막히면」, 「현수막」, 「마지막」 never match a digit-then-막.
  const ACTWORD = /(\d\s*막)|(\bact\s*\d)|(막을\s*(열|닫))|(제\s*\d\s*막)/i;
  const said: string[] = [];
  const seen = new Set<unknown>();
  const gather = (v: unknown): void => {
    if (typeof v === 'string') { said.push(v); return; }
    if (!v || typeof v !== 'object' || seen.has(v)) return;
    seen.add(v);
    for (const x of Array.isArray(v) ? v : Object.values(v)) gather(x);
  };
  gather(SECRET);
  for (const l of LOCKS) { gather(l.title); gather(l.prompt); }
  const leaks = said.filter((t) => ACTWORD.test(t));
  ok(leaks.length === 0, leaks.length === 0
    ? `플레이어가 읽는 글 ${said.length}개 어디에도 막·ACT가 없어요`
    : `플레이어가 막·ACT를 보게 돼요 — ${leaks.slice(0, 4).map((t) => `「${t.slice(0, 40)}」`).join(' / ')}`);
}

// ── 12 · 증거함의 묶음과 합쳐서 나온 한 장 ───────────────────────────────────────────────────────────────────────
// 묶음이 없는 카드는 증거함에서 갈 곳이 없어요 (「그 방」으로 떨어지니 눈에 안 띄게 틀립니다). 그리고 쌍마다
// 합쳐서 나온 카드가 꼭 한 장 있어야 해요 — 없으면 합치고도 손에 쥐는 게 없어요.
{
  const cards: { id: string; group?: string; from?: unknown; at?: string; side?: boolean; lock: string }[] = [];
  for (const [lock, r] of Object.entries(SECRET.reveals as Record<string, { clues?: typeof cards }>)) {
    for (const c of r?.clues ?? []) cards.push({ ...c, lock });
  }
  const nogroup = cards.filter((c) => !c.group).map((c) => c.id);
  ok(nogroup.length === 0, `증거 ${cards.length}장 모두 묶음이 있어요${list(nogroup)}`);

  const dup = cards.map((c) => c.id).filter((x, i, a) => a.indexOf(x) !== i);
  ok(dup.length === 0, `같은 카드가 두 군데서 나오지 않아요${list(dup)}`);

  const pairLocks = LOCKS.filter((l) => l.kind === 'pair').map((l) => l.id);
  const made = new Map(cards.filter((c) => c.from).map((c) => [c.lock, c]));
  const without = pairLocks.filter((id) => !made.has(id));
  ok(without.length === 0, `쌍 ${pairLocks.length}개마다 합쳐서 나온 카드가 한 장씩 있어요${list(without)}`);

  // 합친 카드는 자리에 놓이지 않아야 바로 증거함에 들어가요 (at이 있으면 어느 방에서 또 찾아야 해요).
  const misplaced = [...made.values()].filter((c) => c.at || c.side).map((c) => c.id);
  ok(misplaced.length === 0, `합친 카드는 바로 증거함에 들어가요${list(misplaced)}`);
}

// ── 13 · 사람과 사람 사이 ─────────────────────────────────────────────────────────────────────────────────────────
// 관계도에 선이 하나도 없으면 얼굴만 동그랗게 놓여 있고 아무 사이도 안 보여요. 선은 끝까지 가면 전부 열려야 하고,
// 한 번 열린 선이 뒤에서 다시 닫히면 안 돼요 (화면은 LOCKS3 차례로 접어요. 논 차례가 아니에요).
{
  const RANK: Record<string, number> = { surface: 0, unknown: 1, suspect: 2, known: 3, cleared: 4 };
  type T = { id: string; a: string; b: string; state: string; surface?: string; hidden?: string };
  const now = new Map<string, T>();
  const downgraded: string[] = [];
  for (const l of LOCKS) {
    const ties = ((SECRET.reveals as Record<string, { ep3?: { ties?: T[] } }>)[l.id]?.ep3?.ties) ?? [];
    for (const t of ties) {
      const had = now.get(t.id);
      if (had && RANK[t.state] < RANK[had.state]) { downgraded.push(`${t.id}: ${l.id}에서 되돌아가요`); continue; }
      now.set(t.id, t);
    }
  }
  const all = [...now.values()];
  ok(all.length > 0, `관계도에 선이 있어요 (${all.length})`);
  const shut = all.filter((t) => t.state !== 'known').map((t) => t.id);
  ok(shut.length === 0, `선은 끝까지 가면 전부 열려요${list(shut)}`);
  ok(downgraded.length === 0, `열린 선이 뒤에서 닫히지 않아요${list(downgraded)}`);
  const empty = all.filter((t) => !t.hidden?.trim()).map((t) => t.id);
  ok(empty.length === 0, `열린 선마다 읽을 것이 있어요${list(empty)}`);

  // 용의자 다섯은 저마다 적어도 두 사람과 얽혀 있어야 해요 — 하나도 없으면 그 사람 이야기가 비어요
  const thin = ['yoonjae', 'sea', 'siu', 'seoyul', 'rahee']
    .filter((w) => all.filter((t) => t.a === w || t.b === w).length < 2);
  ok(thin.length === 0, `다섯 사람 모두 둘 이상과 얽혀 있어요${list(thin)}`);
}

// ── 14 · 쌍마다 사람이 말을 해요 ──────────────────────────────────────────────────────────────────────────────────
// 수사관 혼잣말만 있으면 「증거만 들입다 찾는」 느낌이 들어요 (오너 12/28). 쌍마다 사람이 적어도 하나는
// 입을 열어야 하고, 절반 넘는 쌍에서는 둘 이상이 서로 주고받아야 해요.
{
  const pairs = LOCKS.filter((l) => l.kind === 'pair');
  const lonely: string[] = [];
  let traded = 0;
  for (const l of pairs) {
    const say = ((SECRET.reveals as Record<string, { ep3?: { say?: { who: string }[] } }>)[l.id]?.ep3?.say) ?? [];
    const folk = new Set(say.map((x) => x.who).filter((w) => w !== 'sys' && w !== 'seoyun'));
    if (folk.size === 0) lonely.push(l.id);
    if (folk.size >= 2) traded++;
  }
  ok(lonely.length === 0, `쌍마다 사람이 입을 열어요${list(lonely)}`);
  ok(traded >= Math.ceil(pairs.length / 2), `쌍 ${pairs.length}개 중 ${traded}개에서 둘 이상이 주고받아요`);
}

console.log(bad ? `\n${bad} BAD — ${dir}` : `\nall ok — ${dir}`);
process.exit(bad ? 1 : 0);
