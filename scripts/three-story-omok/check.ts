// Rules checks for 3층 오목: `npx tsx scripts/three-story-omok/check.ts`
// Hand-built boards for the opening restriction, the height rule, the three-level cap, the three wins, overlines,
// covered stones leaving lines, simultaneous wins, the match flow; then random legal games never break the rules.
import assert from 'node:assert/strict';
import {
  type TsoAction, type TsoRound, type TsoSeat, CENTER, N_CELLS, NEIGHBOURS, TRIANGLES, TSO_PLY_LIMIT, canMove, canPlace, cellAt, chooseOrder, fives, legalActions,
  newMatch, newRound, nextRound, play, playInMatch, resignMatch, turnOf, winFor, withRound,
} from '../../src/lib/threeStoryOmok';
import { createTsoRoom, reduceTsoRoom, tsoAutoAction, tsoHellTurn } from '../../src/lib/threeStoryOmokRoom';
import { type TsoLevel, chooseTsoAction } from '../../src/lib/threeStoryOmokAi';
import { chooseTsoHell } from '../../src/lib/threeStoryOmokHell';

let checks = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); checks += 1; };
const eq = <T,>(a: T, b: T, msg: string) => { assert.deepEqual(a, b, msg); checks += 1; };
const at = cellAt;

/** A round past the opening with the given stacks (bottom → top), seat 0 first and to move unless `ply` says otherwise. */
function board(stacks: Record<number, TsoSeat[]>, ply = 6): TsoRound {
  const g = newRound(0);
  const s = g.stacks.map((_, i) => stacks[i] ?? []);
  return { ...g, stacks: s, ply };
}

// ── Geometry ──
eq(N_CELLS, 91, 'side-6 hexagon has 91 cells');
eq(NEIGHBOURS[CENTER].length, 6, 'the centre has six neighbours');
eq(NEIGHBOURS[at(5, 0)].length, 3, 'a corner has three');
ok(TRIANGLES.every(([a, b, c]) => NEIGHBOURS[a].includes(b) && NEIGHBOURS[b].includes(c) && NEIGHBOURS[a].includes(c)), 'triangles are mutually adjacent');
eq(TRIANGLES.length, 150, 'side-6 hexagon has 6·5² = 150 small triangles');

// ── Opening: 1-2-2-1, no centre, not next to your own ──
{
  let g = newRound(1);
  eq([0, 1, 2, 3, 4, 5].map(() => { const s = turnOf(g); g = { ...g, ply: g.ply + 1 }; return s; }), [1, 0, 0, 1, 1, 0], 'opening order first, second, second, first, first, second');
  g = newRound(0);
  ok(!canPlace(g, 0, CENTER), 'centre is forbidden in the opening');
  g = play(g, { k: 'place', to: at(1, 0) })!; // seat 0
  ok(canPlace(g, 1, at(2, 0)), "next to the opponent's stone is fine");
  g = play(g, { k: 'place', to: at(-3, 0) })!; // seat 1
  ok(!canPlace(g, 1, at(-2, 0)) && !canPlace(g, 1, at(-3, 1)), 'not next to my own stone');
  ok(!canPlace(g, 1, at(1, 0)), 'not on a stone');
  eq(play(g, { k: 'place', to: at(-2, 0) }), null, 'the engine refuses it');
  ok(legalActions(g).every((a) => a.k === 'place'), 'only placing in the opening');
  g = play(g, { k: 'place', to: at(3, -3) })!;
  g = play(g, { k: 'place', to: at(2, 2) })!; // seat 0
  ok(!canPlace(g, 0, at(2, 0)), 'seat 0 cannot go next to (1,0)');
  g = play(g, { k: 'place', to: at(-2, 3) })!;
  g = play(g, { k: 'place', to: at(0, -3) })!; // seat 1, sixth stone
  eq(g.ply, 6, 'opening done');
  eq(turnOf(g), 0, 'first player moves after the opening');
  ok(canPlace(g, 0, CENTER) && canPlace(g, 0, at(2, 0)), 'restrictions end with the opening');
  eq(g.supply, [22, 22], 'three stones each from supply');
}

// ── Height rule and the three-level cap ──
{
  const a = at(0, 0), b = at(1, 0), c = at(-1, 0), d = at(0, 1);
  // a: one stone (mine), b: two stones, c: empty, d: one stone (theirs).
  const g = board({ [a]: [0], [b]: [1, 1], [d]: [1] });
  ok(canMove(g, 0, a, c), 'level-1 stone onto an empty cell');
  ok(canMove(g, 0, a, d), "level-1 stone onto a single stone (the opponent's too)");
  ok(!canMove(g, 0, a, b), 'level-1 stone cannot climb a two-high stack');
  const h = board({ [a]: [1, 0], [b]: [1, 1], [d]: [0, 1, 1] });
  ok(canMove(h, 0, a, b), 'level-2 stone onto a two-high stack → level 3');
  ok(!canMove(h, 0, a, d), 'no fourth level');
  const k = board({ [a]: [1, 1, 0], [b]: [1, 1], [d]: [0, 1, 1] });
  ok(canMove(k, 0, a, b), 'level-3 stone may step onto a two-high stack');
  ok(!canMove(k, 0, a, d), 'but never onto a full one');
  ok(!canMove(k, 1, a, b), 'only the top stone moves, and only its owner moves it');
  ok(!canMove(k, 0, a, at(3, 0)), 'only to a neighbouring cell');
  const moved = play(k, { k: 'move', from: a, to: c })!;
  eq(moved.stacks[a], [1, 1], 'moving uncovers the stone below');
  eq(moved.stacks[c], [0], 'and the moved stone lands alone');
  eq(moved.supply, k.supply, 'moving uses no stone from supply');
}

// ── Five in a row: exactly five, top stones only ──
{
  const row = (n: number, q0 = -3) => Array.from({ length: n }, (_, i) => at(q0 + i, 0));
  const five = board(Object.fromEntries(row(5).map((c) => [c, [0]])));
  eq(winFor(five, 0)?.kind, 'five', 'five in a row wins');
  const six = board(Object.fromEntries(row(6).map((c) => [c, [0]])));
  eq(winFor(six, 0), null, 'six in a row does not count');
  // Under the last one a white stone covered by black: still black on top.
  const coveredByMe = board({ ...Object.fromEntries(row(4).map((c) => [c, [0]])), [at(1, 0)]: [1, 0] });
  eq(winFor(coveredByMe, 0)?.kind, 'five', 'a stack topped by my stone counts for me');
  const coveredByThem = board({ ...Object.fromEntries(row(5).map((c) => [c, [0]])), [at(-1, 0)]: [0, 1] });
  eq(winFor(coveredByThem, 0), null, 'a covered stone drops out of the line');
  eq(fives(coveredByThem, 1), [], 'and gives the coverer nothing either');
  // Diagonal axis (-1, 1).
  const diag = board(Object.fromEntries([0, 1, 2, 3, 4].map((i) => [at(2 - i, -2 + i), [1]])));
  eq(winFor(diag, 1)?.kind, 'five', 'five along the third axis');
  // Making the sixth by placing kills the five.
  let g = board({ ...Object.fromEntries(row(5, -2).map((c) => [c, [1]])) });
  ok(winFor(g, 1), 'precondition: white has five');
  g = board({ ...Object.fromEntries(row(4, -2).map((c) => [c, [0]])), [at(3, 0)]: [0] });
  // Black has (-2..1,0) and (3,0): placing (2,0) makes six → no win.
  const g6 = play(g, { k: 'place', to: at(2, 0) })!;
  eq(g6.winner, null, 'a move that makes six does not win');
}

// ── Third level: five anywhere, three adjacent ──
{
  const spots = [at(-4, 0), at(-2, 2), at(0, -4), at(3, -1), at(4, 1)];
  const top5 = board(Object.fromEntries(spots.map((c) => [c, [1, 1, 0]])));
  eq(winFor(top5, 0)?.kind, 'top5', 'five on the third level wins');
  const four = board(Object.fromEntries(spots.slice(0, 4).map((c) => [c, [1, 1, 0]])));
  eq(winFor(four, 0), null, 'four do not');
  const [x, y, z] = TRIANGLES[40];
  const tri = board({ [x]: [0, 1, 0], [y]: [1, 1, 0], [z]: [0, 0, 0] });
  eq(winFor(tri, 0)?.kind, 'tri3', 'three adjacent third-level stones win');
  // Since 12/20 any three joined through neighbours win, as on the show (「인접한 3개 3층」): line, bend, triangle.
  const T = (cells: number[], extra: Record<number, TsoSeat[]> = {}) => board({ ...Object.fromEntries(cells.map((c) => [c, [1, 1, 0] as TsoSeat[]])), ...extra });
  const line3 = T([at(0, 0), at(1, 0), at(2, 0)]);
  eq(winFor(line3, 0)?.kind, 'tri3', 'three third-level stones in a straight line win');
  eq(new Set(winFor(line3, 0)!.cells), new Set([at(0, 0), at(1, 0), at(2, 0)]), 'and the win shows those three');
  eq(winFor(T([at(-1, 0), at(0, 0), at(1, -1)]), 0)?.kind, 'tri3', 'a bent three wins');
  eq(winFor(T([at(0, -2), at(0, -1), at(0, 0)]), 0)?.kind, 'tri3', 'a straight three on another axis wins');
  eq(winFor(T([at(0, 0), at(2, 0), at(4, 0)]), 0), null, 'three third-level stones not joined do not win');
  eq(winFor(T([at(0, 0), at(1, 0), at(3, 0)]), 0), null, 'a pair and a stone one cell apart do not win');
  eq(winFor(T([at(0, 0), at(1, 0)]), 0), null, 'two joined do not win');
  eq(winFor(T([at(0, 0), at(2, 0)], { [at(1, 0)]: [0, 0, 1] }), 0), null, "the opponent's third-level stone in the middle breaks it");
  eq(winFor(T([at(0, 0), at(2, 0)], { [at(1, 0)]: [0, 0] }), 0), null, 'a two-high stack in the middle does not count');
  // Brute force on random third-level layouts: a win exactly when some three of them are joined.
  {
    let seed = 99; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const joined = (a: number, b: number, c: number) => {
      const e = (x: number, y: number) => NEIGHBOURS[x].includes(y);
      return +e(a, b) + +e(b, c) + +e(a, c) >= 2;
    };
    for (let k = 0; k < 4000; k++) {
      const cells = [...new Set(Array.from({ length: 2 + Math.floor(r() * 3) }, () => Math.floor(r() * N_CELLS)))];
      const near = cells.flatMap((c) => (r() < 0.6 ? [NEIGHBOURS[c][Math.floor(r() * NEIGHBOURS[c].length)]] : [])).filter((c) => !cells.includes(c));
      const mine = [...new Set([...cells, ...near])].slice(0, 4);
      const g = T(mine);
      let want = false;
      for (let i = 0; i < mine.length; i++) for (let j = i + 1; j < mine.length; j++) for (let l = j + 1; l < mine.length; l++) if (joined(mine[i], mine[j], mine[l])) want = true;
      eq(winFor(g, 0)?.kind === 'tri3', want, `joined-three check on ${mine.join(',')}`);
    }
  }
  const mixed = board({ [x]: [0, 1, 0], [y]: [1, 1, 0], [z]: [0, 0, 1] });
  eq(winFor(mixed, 0), null, "the third must be mine on top");
  // Building it: a level-2 stone climbs onto a neighbouring two-high stack.
  const pre = board({ [x]: [0, 1, 0], [y]: [1, 1, 0], [z]: [1, 0], [NEIGHBOURS[z].find((n) => ![x, y].includes(n))!]: [1, 0] });
  const src = NEIGHBOURS[z].find((n) => ![x, y].includes(n))!;
  const built = play(pre, { k: 'move', from: src, to: z })!;
  eq(built.winner, 0, 'climbing to the third cell wins');
  eq(built.ending, 'tri3', 'by tri3');
}

// ── Simultaneous: the mover wins; uncovering the opponent's five hands them the win ──
{
  // Black (0) five at row r=-2 is ready but for (2,-2) covered... build: white five at r=2 needs (0,2) uncovered.
  const blackRow = [-3, -2, -1, 0].map((q) => at(q, -2));
  const whiteRow = [-3, -2, -1, 0, 1].map((q) => at(q, 2));
  // (0,2) has white under black; black moves that black stone to (1,-2)?? not adjacent. Use (1,1): adjacent to (0,2) and (1,2)...
  const stacks: Record<number, TsoSeat[]> = Object.fromEntries([...blackRow.map((c) => [c, [0]]), ...whiteRow.map((c) => [c, [1]])]);
  stacks[at(0, 2)] = [1, 0]; // black covers white's middle-right stone
  // Black moves the covering stone away to (1,1); does black win? No five for black → white's uncovered five wins.
  const g = board(stacks);
  const after = play(g, { k: 'move', from: at(0, 2), to: at(1, 1) })!;
  eq(after.winner, 1, "uncovering the opponent's five makes the opponent win");
  // Now give black a five completed by the same move: black row at q=1 column... put black stones so (1,1) completes five along axis (0,1).
  const col = [at(1, -3), at(1, -2), at(1, -1), at(1, 0)];
  const s2 = { ...stacks, ...Object.fromEntries(col.map((c) => [c, [0] as TsoSeat[]])) };
  const both = play(board(s2), { k: 'move', from: at(0, 2), to: at(1, 1) })!;
  ok(winFor(both, 1) && winFor(both, 0), 'both conditions met');
  eq(both.winner, 0, 'the mover wins a simultaneous finish');
}

// ── Match: best of three, loser chooses, resign ──
{
  let m = newMatch(1, 'x');
  eq(chooseOrder(m, 0, true), null, 'only the chooser picks');
  m = chooseOrder(m, 1, false)!;
  eq(m.round.first, 0, 'chooser 1 picked second → seat 0 first');
  const won = (w: TsoSeat): TsoRound => ({ ...m.round, winner: w, ending: 'five', win: { kind: 'five', cells: [] } });
  m = withRound(m, won(0));
  eq(m.phase, 'between', 'between rounds'); eq(m.wins, [1, 0], 'one win'); eq(m.chooser, 1, 'loser chooses');
  m = chooseOrder(nextRound(m)!, 1, true)!;
  eq(m.round.first, 1, 'loser went first');
  m = withRound(m, { ...m.round, winner: null, ending: 'limit' });
  eq(m.wins, [1, 0], 'a draw counts for nobody'); eq(m.chooser, 0, 'after a draw, the one who moved second chooses');
  m = chooseOrder(nextRound(m)!, 0, true)!;
  m = withRound(m, { ...m.round, winner: 0, ending: 'top5', win: { kind: 'top5', cells: [] } });
  eq(m.phase, 'finished', 'two wins end the match'); eq(m.winner, 0, 'seat 0 takes it 2–0');
  const r = resignMatch(chooseOrder(newMatch(0), 0, true)!, 0)!;
  eq(r.winner, 1, 'resigning loses the match'); eq(r.phase, 'finished', 'at once');
  const pm = chooseOrder(newMatch(0), 0, true)!;
  eq(playInMatch(pm, 1, { k: 'place', to: at(1, 0) }), null, 'out of turn is refused');
}

// ── Random legal games: invariants hold; the limit ends long ones ──
{
  let seed = 7;
  const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
  let limits = 0;
  for (let n = 0; n < 300; n++) {
    let g = newRound((n % 2) as TsoSeat);
    while (!g.ending) {
      const acts = legalActions(g);
      ok(acts.length > 0, 'a live round always has an action');
      const next = play(g, acts[Math.floor(rnd() * acts.length)])!;
      ok(next, 'legal actions are accepted');
      g = next;
      const total = g.stacks.reduce((s, st) => s + st.length, 0);
      if (!g.stacks.every((st) => st.length <= 3)) assert.fail('stack above three');
      if (total + g.supply[0] + g.supply[1] !== 50) assert.fail('stones are conserved');
      if (g.supply.some((x) => x < 0)) assert.fail('supply never negative');
    }
    if (g.ending === 'limit') { limits += 1; ok(g.ply >= TSO_PLY_LIMIT, 'limit at the cap'); }
    else if (g.winner !== null) ok(winFor(g, g.winner), 'the winner meets a condition');
  }
  console.log(`random games: ${limits}/300 reached the limit`);
}

// ── Room reducer: AI match plays through ──
{
  let room = createTsoRoom({ id: 'me', name: 'me', at: 0 }, { solo: true, level: 'easy' });
  let guard = 0;
  while (room.phase !== 'finished' && guard++ < 5000) {
    const m = room.match;
    const mine = room.seats[0]!.id === 'me' ? 0 : 1;
    let next = null;
    if (m.phase === 'choose' && m.chooser === mine) next = reduceTsoRoom(room, { t: 'order', first: true }, mine, true);
    else if (m.phase === 'between') next = reduceTsoRoom({ ...room, holdUntil: 0 }, { t: 'next' }, mine, true);
    else if (m.phase === 'play' && turnOf(m.round) === mine) {
      const a = legalActions(m.round)[0];
      next = reduceTsoRoom(room, { t: 'act', a }, mine, true);
    } else next = reduceTsoRoom({ ...room, holdUntil: 0 }, { t: 'ai' }, null, true);
    if (!next) assert.fail(`room stuck in ${m.phase}`);
    room = next;
  }
  eq(room.phase, 'finished', 'a solo room finishes');
}

// ── 매우 어려움: the AI's action comes from outside the reducer, only for the turn it was asked for ──
{
  let room = createTsoRoom({ id: 'me', name: 'me', at: 0 }, { solo: true, level: 'hell' });
  let guard = 0;
  while (room.phase !== 'finished' && guard++ < 5000) {
    const m = room.match;
    let next = null;
    if (tsoHellTurn(room)) {
      const a = legalActions(m.round).at(-1)!;
      const now = { ...room, holdUntil: 0 };
      if (tsoAutoAction(now) !== null) assert.fail('the host loop leaves a 매우 어려움 turn to the worker');
      if (reduceTsoRoom(now, { t: 'hell', a, gid: m.gid, ply: m.round.ply - 1 }, 0, true)) assert.fail('a late answer is dropped');
      if (reduceTsoRoom(now, { t: 'hell', a, gid: 'other', ply: m.round.ply }, 0, true)) assert.fail('an answer for another match is dropped');
      next = reduceTsoRoom(room, { t: 'hell', a, gid: m.gid, ply: m.round.ply }, 0, true);
    } else if (m.phase === 'choose' && m.chooser === 0) next = reduceTsoRoom(room, { t: 'order', first: true }, 0, true);
    else if (m.phase === 'between') next = reduceTsoRoom({ ...room, holdUntil: 0 }, { t: 'next' }, 0, true);
    else if (m.phase === 'play') next = reduceTsoRoom(room, { t: 'act', a: legalActions(m.round)[0] }, 0, true);
    else next = reduceTsoRoom({ ...room, holdUntil: 0 }, { t: 'ai' }, null, true);
    if (!next) assert.fail(`매우 어려움 room stuck in ${m.phase}`);
    room = next;
  }
  eq(room.phase, 'finished', 'a 매우 어려움 match finishes');
  eq(room.logs?.length, room.match.rounds.length, 'every round is logged');
  ok(room.logs!.every((l) => l.moves.length > 5), 'logs hold the moves');
}

// ── The AIs know the joined-three win: they take one, and 보통 and up stop one ──
{
  const wins = (g: TsoRound, a: TsoAction | null) => { const n = a && play(g, a); return !!n && n.winner === turnOf(g); };
  const oppWins = (g: TsoRound) => legalActions(g).some((a) => play(g, a)!.winner === turnOf(g));
  const ai = (g: TsoRound, level: TsoLevel) => (level === 'hell' ? chooseTsoHell(g, 250, () => 0.5) : chooseTsoAction(g, level, () => 0.5));
  // Seat 0 to move. Climbing from D (two-high, mine on top) onto C (two-high) makes C third-level next to A and B.
  const take = (a: number, b: number, c: number, d: number) => board({ [a]: [1, 1, 0], [b]: [1, 1, 0], [c]: [0, 1], [d]: [1, 0] }); // C topped by the other side: no row of four
  const straightEnd = take(at(-1, 0), at(0, 0), at(1, 0), at(2, 0)); // C at the end of a line
  const straightMid = take(at(-1, 0), at(1, 0), at(0, 0), at(0, 1)); // C in the middle
  const bent = take(at(-1, 0), at(0, 0), at(1, -1), at(2, -1)); // C bends the three
  for (const [name, g] of [['line end', straightEnd], ['line middle', straightMid], ['bend', bent]] as const) {
    ok(legalActions(g).some((a) => wins(g, a)), `${name}: a winning climb exists`);
    for (const level of ['normal', 'hard', 'hell'] as TsoLevel[]) { const a = ai(g, level); ok(wins(g, a) && play(g, a!)!.ending === 'tri3', `${level} takes the ${name} three`); }
  }
  // Seat 1 threatens the same climb; seat 0 (to move) has a two-high stack E beside C and D to answer with.
  const threat = (a: number, b: number, c: number, d: number, e: number) => board({ [a]: [0, 0, 1], [b]: [0, 0, 1], [c]: [1, 0], [d]: [0, 1], [e]: [1, 0] });
  const blocks = [
    ['line', threat(at(-1, 0), at(0, 0), at(1, 0), at(2, 0), at(1, 1))],
    ['bend', threat(at(-1, 0), at(0, 0), at(1, -1), at(2, -1), at(2, -2))],
  ] as const;
  for (const [name, g] of blocks) {
    ok(oppWins({ ...g, ply: g.ply + 1 }), `${name}: the threat is real`);
    for (const level of ['normal', 'hard', 'hell'] as TsoLevel[]) {
      const a = ai(g, level); const n = a && play(g, a);
      ok(n && n.winner === null && !oppWins(n), `${level} stops the ${name} three`);
    }
  }
}

console.log(`3층 오목 checks: ${checks} passed`);
