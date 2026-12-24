// Plays whole 미스터리 사인 rooms (2–6 players) through the reducer with a fake clock and a stand-in server
// (a made-up practice rule, not one of the game's rules: those are private and live only on the server).
// Run: npx tsx scripts/mystery-sign/room-check.ts
import type { MsnProblem } from '../../src/lib/mysterySign';
import {
  MSN_ITEMS, type MsnRoom, type MsnRoomAction, callersFor, canBuzz, createMsnRoom, groupsFor, msnRanking, pairOf, redactMsnRoom,
  reduceMsnRoom, stepRequests,
} from '../../src/lib/mysterySignRoom';
import { isProblemNumber } from '../../src/lib/mysterySign';

let now = 1_000_000;
Date.now = () => now;
let checks = 0;
const fail = (msg: string) => { console.error('FAIL', msg); process.exit(1); };
const ok = (cond: unknown, msg: string) => { checks += 1; if (!cond) fail(msg); };
const eq = (a: unknown, b: unknown, msg: string) => ok(JSON.stringify(a) === JSON.stringify(b), `${msg}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`);

// ---------- pairings ----------
for (let n = 2; n <= 6; n += 1) {
  const players = Array.from({ length: n }, (_, i) => i);
  for (let round = 0; round < 11; round += 1) {
    const groups = groupsFor(players, round);
    const flat = groups.flat().sort();
    eq(flat, players, `n=${n} r=${round}: every player in exactly one group`);
    const sizes = groups.map((g) => g.length).sort();
    eq(sizes, n % 2 === 0 ? Array(n / 2).fill(2) : n === 3 ? [3] : [2, 3], `n=${n}: group sizes`);
    for (let step = 0; step < 6; step += 1) {
      const callers = callersFor(players, round, step);
      eq(callers.length, groups.length, `n=${n}: one hint per group`);
      for (const [f, b] of callers) ok(f !== b, 'two different callers');
    }
  }
}
// even counts: a different pairing each round (circle method), 4 players → 3 distinct pairings
{
  const seen = new Set<string>();
  for (let r = 0; r < 3; r += 1) seen.add(JSON.stringify(groupsFor([0, 1, 2, 3], r).map((g) => [...g].sort()).sort()));
  eq(seen.size, 3, 'four players: three different pairings in three rounds');
  const c0 = callersFor([0, 1], 0, 0), c1 = callersFor([0, 1], 0, 1);
  eq([c0, c1], [[[0, 1]], [[1, 0]]], 'a pair swaps sides every step');
  const t = [0, 1, 2].map((s) => callersFor([0, 1, 2], 0, s)[0]);
  eq(t, [[0, 1], [1, 2], [2, 0]], 'three take turns A·B → B·C → C·A');
}

// ---------- a stand-in server ----------
const practice = (x: number, y: number) => String(2 * x + y); // the tutorial's made-up rule
const deal = (rounds: number): MsnProblem[] => Array.from({ length: rounds }, (_, i) => ({ a: 10 + i, b: 30 + i, level: (i === 0 ? 1 : i === rounds - 1 ? 3 : 2) as 1 | 2 | 3 }));

function seated(n: number): MsnRoom {
  let s = createMsnRoom({ id: 'p0', name: 'P0', at: 0 });
  s = { ...s, seats: s.seats.map((seat, i) => (i < n ? { id: `p${i}`, name: `P${i}` } : null)) };
  return s;
}
function act(s: MsnRoom, a: MsnRoomAction, seat: number | null, host = false): MsnRoom {
  const next = reduceMsnRoom(s, a, seat, host);
  if (!next) fail(`refused ${JSON.stringify(a)} from ${seat} in ${s.phase}`);
  return next!;
}
const refused = (s: MsnRoom, a: MsnRoomAction, seat: number | null, host = false) => reduceMsnRoom(s, a, seat, host) === null;
/** The host's relay for one step: every pair has picked; the server answers each hint. */
function fetchHints(s: MsnRoom): MsnRoom {
  eq(s.phase, 'fetch', 'all picks in → fetch');
  const list = stepRequests(s).map((r) => ({ ...r, c: practice(r.x, r.y) }));
  for (const r of list) ok(!isProblemNumber(s.problems[s.index], r.x) && !isProblemNumber(s.problems[s.index], r.y), 'a hint never holds a problem number');
  return act(s, { t: 'hints', list }, 0, true);
}
function pickAll(s: MsnRoom, n = 7): MsnRoom {
  for (const [f, b] of s.callers) { s = act(s, { t: 'pick', n }, f); s = act(s, { t: 'pick', n: n + 1 }, b); }
  return s;
}
const skipItems = (s: MsnRoom) => { if (s.phase !== 'items') return s; for (const p of s.players) s = act(s, { t: 'ready' }, p); return s; };

// ---------- one game per size ----------
for (let n = 2; n <= 6; n += 1) {
  let s = seated(n);
  ok(refused(s, { t: 'start' }, 1), 'only the host starts');
  s = act(s, { t: 'config', rounds: 3, buzzSec: 20 }, 0, true);
  s = act(s, { t: 'start' }, 0, true);
  eq(s.phase, 'deal', 'start → deal (the host asks the server)');
  ok(refused(s, { t: 'dealt', match: 'm', problems: deal(5) }, 0, true), 'wrong number of problems refused');
  s = act(s, { t: 'dealt', match: 'm', problems: deal(3) }, 0, true);
  eq(s.phase, 'items', 'items first');
  eq(s.players.length, n, 'players fixed');
  let rounds = 0;
  while (s.phase !== 'finished') {
    s = skipItems(s);
    let guard = 0;
    while (s.phase === 'pick') {
      s = fetchHints(pickAll(s));
      eq(s.phase, 'buzz', 'hints → buzz');
      if (s.hints.length >= 4 || s.hints.length >= 16) {
        // seat 1 buzzes wrong, seat 0 buzzes right
        s = act(s, { t: 'buzz' }, 1);
        ok(refused(s, { t: 'buzz' }, 0), 'one buzzer at a time');
        s = act(s, { t: 'answered' }, 1);
        s = act(s, { t: 'verdict', ok: false }, 0, true);
        ok(!canBuzz(s, 1), 'a wrong answer is out until the next hint');
        s = act(s, { t: 'buzz' }, 0);
        s = act(s, { t: 'answered' }, 0);
        s = act(s, { t: 'verdict', ok: true }, 0, true);
        eq(s.phase, 'reveal', 'right → reveal');
        break;
      }
      for (const p of s.players) s = act(s, { t: 'pass' }, p);
      if (guard++ > 40) fail('too many steps');
    }
    eq(s.solvedBy, 0, 'seat 0 solved');
    now += 6000;
    s = act(s, { t: 'timeout' }, 0, true);
    rounds += 1;
  }
  eq(rounds, 3, `n=${n}: three rounds`);
  eq(s.scores[0], 3, 'three rights');
  eq(s.scores[1], -3, 'three wrongs');
  eq(msnRanking(s)[0], 0, 'ranking');
  eq(s.log.length, 3, 'round log');
  eq(s.log[0].points[0], 1, 'points of a round');
  s = act(s, { t: 'answers', list: ['1', '2', '3'] }, 0, true);
  eq(s.answers, ['1', '2', '3'], 'answers at the end');
}

// ---------- 16 hints, then the next puzzle; timeouts ----------
{
  let s = act(act(act(seated(2), { t: 'config', rounds: 3 }, 0, true), { t: 'start' }, 0, true), { t: 'dealt', match: 'm', problems: deal(3) }, 0, true);
  s = skipItems(s);
  for (let k = 0; k < 16; k += 1) {
    eq(s.phase, 'pick', `step ${k}: pick`);
    now = s.deadline + 1;
    s = act(s, { t: 'timeout' }, 0, true); // nobody picked: random numbers
    s = fetchHints(s);
    now = s.deadline + 1;
    s = act(s, { t: 'timeout' }, 0, true); // nobody buzzed
  }
  eq(s.phase, 'reveal', 'after 16 hints the round ends');
  eq(s.solvedBy, null, 'unsolved');
  eq(s.log[0].hints.length, 16, '16 hints kept');
}

// ---------- the answer clock, problem numbers refused ----------
{
  let s = act(act(act(seated(2), { t: 'config', rounds: 3 }, 0, true), { t: 'start' }, 0, true), { t: 'dealt', match: 'm', problems: deal(3) }, 0, true);
  s = skipItems(s);
  const p = s.problems[0];
  const [f, b] = s.callers[0];
  ok(refused(s, { t: 'pick', n: p.a }, f) && refused(s, { t: 'pick', n: p.b }, b), 'a problem number cannot be picked');
  { // a stale pick of a problem number (old browser) is replaced before the server is asked
    const req = stepRequests({ ...s, picks: s.picks.map((v, i) => (i === f ? p.a : i === b ? p.b : v)) })[0];
    ok(!isProblemNumber(p, req.x) && !isProblemNumber(p, req.y), 'stale problem-number picks are replaced');
  }
  { // nobody picks: the random numbers the host fills in are never problem numbers
    const was = now;
    now = s.deadline + 1;
    for (let k = 0; k < 40; k++) {
      const u = reduceMsnRoom(s, { t: 'timeout' }, 0, true)!;
      for (const [ff, bb] of u.callers) ok(!isProblemNumber(p, u.picks[ff]!) && !isProblemNumber(p, u.picks[bb]!), 'random picks avoid problem numbers');
    }
    now = was;
  }
  s = act(s, { t: 'pick', n: 7 }, f);
  s = act(s, { t: 'pick', n: 8 }, b);
  s = fetchHints(s);
  s = act(s, { t: 'buzz' }, 1);
  now = s.deadline + 1;
  s = act(s, { t: 'timeout' }, 0, true);
  eq(s.phase, 'judge', 'out of time: the host asks the server for a last-moment answer first');
  s = act(s, { t: 'verdict', ok: false }, 0, true);
  eq(s.scores[1], -1, 'no answer in time = wrong');
  eq(s.phase, 'buzz', 'the other player may still buzz');

  // The answer was right after all and closed the round on the server: the next hint never comes, the round is settled.
  s = act(s, { t: 'pass' }, 0);
  ok(refused(s, { t: 'settle', seat: 1 }, 0, true), 'settled only while waiting for a hint');
  s = pickAll(s);
  eq(s.phase, 'fetch', 'waiting for the hint');
  ok(refused(s, { t: 'settle', seat: 1 }, 1), 'only the host settles');
  const lost = act(s, { t: 'settle', seat: null }, 0, true);
  eq([lost.phase, lost.solvedBy, lost.scores[1]], ['reveal', null, -1], 'no right answer: the round ends with nobody');
  s = act(s, { t: 'settle', seat: 1 }, 0, true);
  eq([s.phase, s.solvedBy, s.scores[1], s.wrong], ['reveal', 1, 1, []], 'the point is given and the penalty taken back');
}

// ---------- items ----------
{
  let s = act(act(act(seated(3), { t: 'config', rounds: 3 }, 0, true), { t: 'start' }, 0, true), { t: 'dealt', match: 'm', problems: deal(3) }, 0, true);
  s = act(s, { t: 'item', item: 'secret', on: true }, 0); // seat 0 calls in front in the first step (A·B)
  s = act(s, { t: 'item', item: 'safe', on: true }, 1);
  s = act(s, { t: 'item', item: 'double', on: true }, 2);
  s = skipItems(s);
  eq(s.used[0].secret && s.used[1].safe && s.used[2].double, true, 'chosen items are used up');
  eq(s.callers, [[0, 1]], 'three players: A·B first');
  s = fetchHints(pickAll(s));
  const h = s.hints[0];
  eq(h.hide, ['x'], 'SECRET hides its owner\'s number in the first hint they call');
  const view = redactMsnRoom(s);
  ok(view.hints[0].x === null && view.hints[0].y !== null, 'guests do not see the hidden number');
  ok(view.picks.every((v) => v === null || v === 0), 'guests do not see picks');
  s = act(s, { t: 'buzz' }, 1); s = act(s, { t: 'answered' }, 1); s = act(s, { t: 'verdict', ok: false }, 0, true);
  eq(s.scores[1], 0, '무감점: no minus');
  s = act(s, { t: 'buzz' }, 2); s = act(s, { t: 'answered' }, 2); s = act(s, { t: 'verdict', ok: true }, 0, true);
  eq(s.scores[2], 2, 'DOUBLE: +2');
  now += 6000; s = act(s, { t: 'timeout' }, 0, true);
  eq(s.phase, 'items', 'next round: items again (some left)');
  ok(refused(s, { t: 'item', item: 'secret', on: true }, 0), 'an item is once per game');
  s = act(s, { t: 'item', item: 'double', on: true }, 0);
  s = skipItems(s);
  s = fetchHints(pickAll(s));
  ok(s.hints.every((x) => !x.hide), 'SECRET only works in the round it was used');
  ok(MSN_ITEMS.every((k) => !s.on[1][k]), 'items reset each round');
}

// ---------- who may do what ----------
{
  let s = act(act(act(seated(4), { t: 'config', rounds: 3 }, 0, true), { t: 'start' }, 0, true), { t: 'dealt', match: 'm', problems: deal(3) }, 0, true);
  s = skipItems(s);
  ok(refused(s, { t: 'pick', n: 5 }, null), 'a spectator cannot pick');
  ok(refused(s, { t: 'pick', n: 0 }, s.callers[0][0]), '0 refused');
  ok(refused(s, { t: 'pick', n: 1_000_000 }, s.callers[0][0]), '7 digits refused');
  ok(refused(s, { t: 'hints', list: [] }, 1), 'only the host sends hints');
  ok(pairOf(s, s.callers[1][1])?.front === false, 'pairOf: back seat');
  s = fetchHints(pickAll(s));
  eq(s.hints.length, 2, 'four players: two hints per step');
  ok(refused(s, { t: 'verdict', ok: true }, 0, true), 'no verdict without a buzz');
  s = act(s, { t: 'buzz' }, 3);
  ok(refused(s, { t: 'answered' }, 2), 'only the buzzer says it answered');
}

console.log(`room-check: ${checks} checks passed`);
