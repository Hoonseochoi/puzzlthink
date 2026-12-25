// 복기: every game's moves go through encode → JSON → decode and come back as the same game. Games are random legal play.
//   node --import ./scripts/puzzle-cube/ts.mjs --test scripts/records-replay/codec.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../../src/lib/replay/encode';
import * as D from '../../src/lib/replay/decode';
import * as J from '../../src/lib/janggi';
import * as RJ from '../../src/lib/russianJanggi';
import type { GomokuMove } from '../../src/lib/blindGomoku';
import { allTriples, emptyBoard as poEmpty, placeStones } from '../../src/lib/pointOmok';
import type { PoRoom } from '../../src/lib/pointOmokRoom';
import * as F from '../../src/lib/flipOmok';
import * as T from '../../src/lib/threeStoryOmok';
import { applyLaserAction, initialLaserPieces, legalActions as laserActions } from '../../src/lib/laserJanggi';
import * as M from '../../src/lib/morris';
import * as R from '../../src/lib/monorail';
import { stonesToPlace, legalPlacement, place, leftOf } from '../../src/lib/colorLinkDuel';
import { CLD_LAYOUTS, layoutBoard } from '../../src/lib/colorLinkDuelBoards';
import type { CldRoom } from '../../src/lib/colorLinkDuelRoom';
import { type Piece, type PlayerId, type Variant, applyMove, edgeKey, getMoveOptions, getWallOptions, isOccupied, modesOf, nextPlayerOf, placementOrder } from '../../src/lib/wallgo';

let seed = 20261225;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const pick = <X>(list: readonly X[]): X => list[Math.floor(rnd() * list.length)];
const LIMIT = 16384;
/** Through JSON as the database keeps it, and small enough for my_match_save. */
function wire(x: E.MatchMoves | null) { assert.ok(x); const s = JSON.stringify(x); assert.ok(s.length < LIMIT, `size ${s.length}`); return JSON.parse(s); }
const times = (n: number, f: (i: number) => void) => { for (let i = 0; i < n; i++) f(i); };

test('janggi', () => times(60, (i) => {
  let g = J.initialState((i % 2) as J.Side);
  while (g.winner === null && !g.reason) g = J.playAction(g, pick(J.playableActions(g)));
  const d = D.decodeJanggi(wire(E.encodeJanggi(g, 1)))!;
  assert.deepEqual([d.me, d.moves, d.states.at(-1)!.board, d.states.at(-1)!.winner, d.states.at(-1)!.reason], [1, g.moves, g.board, g.winner, g.reason]);
  assert.deepEqual(D.decodeJanggi(JSON.parse(JSON.stringify({ first: g.first, moves: g.moves })))!.states.at(-1)!.board, g.board);
  const cut = J.finish(J.replayStates(g)[2], 1, 'resign');
  const r = D.decodeJanggi(wire(E.encodeJanggi({ ...cut, first: g.first, moves: g.moves!.slice(0, 2) }, 0)))!;
  assert.deepEqual([r.states.length, r.states[2].winner, r.states[2].reason], [3, 1, 'resign']);
}));

test('russian janggi', () => times(60, (i) => {
  let g = RJ.initialState((i % 2) as RJ.Side);
  while (!RJ.isOver(g)) g = RJ.applyAction(g, rnd() < 0.05 ? { kind: 'pass' } : pick(RJ.legalActions(g)));
  const d = D.decodeRussianJanggi(wire(E.encodeRussianJanggi(g, 0)))!;
  assert.deepEqual([d.states.at(-1)!.board, d.states.at(-1)!.winner, d.states.at(-1)!.reason, d.states.at(-1)!.line], [g.board, g.winner, g.reason, g.line]);
  assert.ok(D.decodeRussianJanggi(JSON.parse(JSON.stringify({ first: g.first, moves: g.moves }))));
}));

test('blind gomoku', () => {
  const cells = [...Array(225).keys()].sort(() => rnd() - 0.5);
  const moves = cells.map((c, i): GomokuMove => ({ row: Math.floor(c / 15), col: c % 15, owner: i % 2 ? 'white' : 'black', color: pick(E.BLIND_COLORS), turn: i + 1 }));
  assert.deepEqual(D.decodeBlindGomoku(wire(E.encodeBlindGomoku(moves, 1, 'white', 'five'))), { me: 1, moves });
  assert.deepEqual(D.decodeBlindGomoku(moves.map((m) => [m.owner === 'black' ? 0 : 1, m.row, m.col, m.color]))!.moves, moves);
  assert.equal(E.encodeBlindGomoku(moves.slice(1), 0, null, null), null);
});

test('point omok', () => times(20, (k) => {
  let board = poEmpty();
  const rounds: PoRoom['rounds'] = [], bets: number[][][] = [[], []];
  for (let i = 0; i < 30; i++) {
    const triple = pick(allTriples(board)), owners = [0, 1, 2].map(() => (rnd() < 0.5 ? 0 : 1) as 0 | 1);
    rounds.push({ chooser: (i % 2) as 0 | 1, triple, owners });
    bets[0].push([1, 2, 3]); bets[1].push([4, 1, 1]);
    board = placeStones(board, triple, owners);
  }
  const d = D.decodePointOmok(wire(E.encodePointOmok({ rounds, secret: k % 2 ? { bets, pending: [] } : undefined, winner: 'draw', reason: 'full' } as unknown as PoRoom, 1)))!;
  assert.deepEqual([d.frames.at(-1)!.board, d.frames.length, d.frames[3].round!.triple, d.frames[3].round!.bets], [board, 31, rounds[2].triple, k % 2 ? [[1, 2, 3], [4, 1, 1]] : null]);
}));

test('flip omok', () => times(30, () => {
  let board = F.emptyBoard(), p: F.Player = 1, over = false;
  const charges = F.fullCharges(), m: number[] = [];
  while (!over && !F.isFull(board)) {
    const all = F.legalMoves(board, p, charges), flips = all.filter((x) => x.flip), move = flips.length && rnd() < 0.5 ? pick(flips) : pick(all);
    const res = F.play(board, move.at, p, move.flip);
    m.push(E.flipMove(move.at, move.flip)); if (move.flip) charges[p]--;
    board = res.board; over = !!res.win; p = F.other(p);
  }
  const d = D.decodeFlipOmok(wire(E.encodeFlipOmok(m, 2, 1, 'five')))!;
  assert.deepEqual([d.me, d.frames.at(-1)!.board, d.frames.at(-1)!.charges, !!d.frames.at(-1)!.win], [2, board, charges, over]);
}));

test('three story omok', () => times(15, () => {
  let match = T.chooseOrder(T.newMatch(0, 'g'), 0, rnd() < 0.5)!;
  const parts: E.TsoPart[] = [], logs: { first: T.TsoSeat; moves: number[][] }[] = [], ends: T.TsoRound[] = [];
  while (match.phase !== 'finished') {
    if (match.phase === 'choose') match = T.chooseOrder(match, match.chooser, true)!;
    if (match.phase === 'between') match = T.nextRound(match)!;
    while (match.phase === 'play') match = T.playInMatch(match, T.turnOf(match.round), pick(T.legalActions(match.round)))!;
    if (match.rounds.length > parts.length) {
      parts.push(E.tsoRound(match.round)); ends.push(match.round);
      logs.push({ first: match.round.first, moves: match.round.log.flatMap((s) => (s.k === 'pass' ? [] : [s.k === 'move' ? [s.from, s.to] : [s.to]])) });
    }
  }
  const d = D.decodeThreeStory(wire(E.encodeThreeStory(match, 0, parts)))!, old = D.decodeThreeStory(JSON.parse(JSON.stringify(logs)))!;
  ends.forEach((g, i) => {
    const last = d.frames.findLast((f) => f.round === i + 1)!.state;
    assert.deepEqual([last.stacks, last.winner, last.ending], [g.stacks, g.winner, g.ending]);
  });
  assert.equal(old.frames.length, d.frames.length);
}));

test('laser janggi', () => times(20, (i) => {
  let pieces = initialLaserPieces(), who = (i % 2) as 0 | 1, winner: number | null = null;
  const m: number[] = [];
  while (winner === null && m.length < 200) {
    const a = pick(laserActions(pieces, who)), res = applyLaserAction(pieces, who, a)!;
    m.push(E.laserMove(a)); pieces = res.pieces; winner = res.winner; who = (1 - who) as 0 | 1;
  }
  const d = D.decodeLaser(wire(E.encodeLaser(m, 0, i % 2, winner, 'king')))!;
  assert.deepEqual([d.first, d.frames.at(-1)!.pieces, d.frames.length], [i % 2, pieces, m.length + 1]);
}));

test('nine mens morris', () => times(20, () => {
  const rounds: E.MorrisPart[] = [], ends: M.MorrisState[] = [];
  for (let k = 0; k < 3; k++) {
    let s = M.newMorris(); const m: number[] = [];
    while (s.winner === null) { const move = pick(M.legalMoves(s)); m.push(E.morrisMove(move)); s = M.play(s, move); }
    rounds.push({ c: k % 2, w: s.winner, r: s.reason, m }); ends.push(s);
  }
  const d = D.decodeMorris(wire(E.encodeMorris(rounds, 0)))!;
  ends.forEach((s, i) => assert.deepEqual(d.frames.findLast((f) => f.round === i + 1)!.state, s));
}));

test('monorail', () => times(20, () => {
  let g = R.newMonorail();
  while (g.winner === null) {
    const near = [...R.STATIONS, ...g.tiles].flatMap((t) => [[0, 1], [1, 0], [0, -1], [-1, 0]].map(([r, c]) => ({ r: t.r + r, c: t.c + c, shape: pick(R.SHAPES), skin: Math.floor(rnd() * 6) })));
    const next = near.sort(() => rnd() - 0.5).map((t) => R.playMonorail(g, { tiles: [t] })).find(Boolean);
    g = next && g.tiles.length < 9 ? next : R.giveUpChallenge(R.declareImpossible(g)!)!;
  }
  const d = D.decodeMonorail(wire(E.encodeMonorail(g, 1)))!;
  assert.deepEqual([d.me, d.game.tiles, d.game.log, d.game.winner, d.game.reason, d.game.proof], [1, g.tiles, g.log, g.winner, g.reason, g.proof]);
}));

test('color link duel', () => times(CLD_LAYOUTS.length, (i) => {
  const layout = CLD_LAYOUTS[i].id;
  let board = layoutBoard(layout);
  const cells: number[][] = [];
  for (let k = 0; k < 9; k++) {
    const need = stonesToPlace(board, k === 0), empty = board.flatMap((v, c) => (v === 0 ? [c] : [])).sort(() => rnd() - 0.5);
    const colors = Array.from({ length: 14 }, (_, c) => c + 1).filter((c) => leftOf(board, c) > 0).sort(() => rnd() - 0.5);
    const stones = Array.from({ length: need }, (_, n) => [empty[n], colors[n]] as [number, number]);
    assert.ok(legalPlacement(board, stones, k === 0));
    board = place(board, stones); cells.push(stones.map(([c]) => c));
  }
  const s = { layout, first: 1, winner: 0, reason: 'score', board, log: [{ reason: 'failed', declarer: 0, proof: [null, [1, 2, 3]] }] } as unknown as CldRoom;
  const d = D.decodeColorLink(wire(E.encodeColorLink(s, 0, cells)))!;
  assert.deepEqual([d.first, d.frames.length, d.frames.at(-1)!.board, d.frames[1].by, d.frames.at(-1)!.call, d.frames.at(-1)!.paths], [1, 11, board, 1, 0, [null, [1, 2, 3]]]);
}));

test('wallgo', () => times(80, (i) => {
  const variant = (1 + (i % 2)) as Variant, mode = modesOf(variant)[i % 4 < 2 ? 'two' : 'three'], order = placementOrder(mode, (mode.id === 'two' ? (i >> 2) % 2 : 0) as PlayerId);
  let pieces: Piece[] = mode.fixedPieces, walls = new Set<string>();
  const frames = [{ pieces, walls: [] as string[] }], who: PlayerId[] = [], snap = () => frames.push({ pieces, walls: [...walls] });
  const same = (ps: Piece[], ws: Set<string>) => JSON.stringify([ps, [...ws]]) === JSON.stringify([pieces, [...walls]]);
  for (const p of order) {
    let at; do at = { row: Math.floor(rnd() * 7), col: Math.floor(rnd() * 7) }; while (isOccupied(pieces, at));
    pieces = [...pieces, { id: `${p}-${pieces.length}`, player: p, ...at, ...(variant === 2 ? { kind: 'square' as const } : {}) }]; snap(); who.push(p);
  }
  let p = order[0];
  const broke = new Set<PlayerId>();
  for (let turn = 0, passed = 0; turn < 60 && passed < mode.players.length; turn++) {
    const options = getMoveOptions(pieces, walls, p, mode.wallBreak && !broke.has(p), variant);
    if (!options.length) { p = nextPlayerOf(mode, p); passed++; continue; } // nobody's move: the turn passes, as in the game
    passed = 0;
    if (rnd() < 0.3) { const before = { pieces, walls }; ({ pieces, walls } = applyMove(pieces, walls, pick(options))); const changed = same(before.pieces, before.walls); if (!changed) snap(); ({ pieces, walls } = before); if (!changed) snap(); } // taken back
    const move = pick(options), was = pieces, wasWalls = walls;
    ({ pieces, walls } = applyMove(pieces, walls, move));
    if (move.brokenWall) broke.add(p);
    if (!same(was, wasWalls)) { snap(); who.push(p); }
    // (Breaking a wall, staying put and building it again reads as a move taken back: the position is the same.)
    const wall = getWallOptions(pieces, walls, move.pieceId).filter((w) => w.key !== move.brokenWall);
    if (!wall.length) break;
    walls = new Set([...walls, pick(wall).key]); snap(); who.push(p);
    p = nextPlayerOf(mode, p);
  }
  const x = wire(E.encodeWallGo([...frames, frames.at(-1)!], { mode: mode.id, me: 0, winners: [0], fixed: mode.fixedPieces.length })), d = D.decodeWallGo(x, variant)!;
  const flat = (f: { pieces: Piece[]; walls: string[] }) => [f.pieces.map((q) => [q.player, q.kind ?? null, q.row, q.col]), [...f.walls].sort()];
  assert.deepEqual(flat(d.frames.at(-1)!), flat({ pieces, walls: [...walls] }));
  assert.deepEqual(d.frames.slice(1).map((f) => f.by), who);
  if (mode.id === 'two') assert.equal(D.decodeWallGo(frames.map((f) => ({ p: f.pieces.map((q) => [q.player, q.kind ?? null, q.row, q.col]), w: f.walls })), variant)!.frames.length, d.frames.length);
  assert.equal(E.encodeWallGo(frames.slice(2), { mode: mode.id, me: 0, winners: [], fixed: mode.fixedPieces.length }), null);
}));

test('a wall on its own after a skipped player belongs to the next one who can move', () => {
  const at = (r: number, c: number, r2: number, c2: number) => E.wallNo(edgeKey({ row: r, col: c }, { row: r2, col: c2 }));
  const wall = (...w: [number, number, number, number]) => 3000 + at(...w), broke = (...w: [number, number, number, number]) => 4000 + at(...w);
  const spots: [number, number][][] = [[[3, 2], [6, 6]], [[0, 0], [0, 1]], [[3, 5], [6, 0]]], put = [0, 0, 0];
  const opening = placementOrder(modesOf(1).three, 0).map((p) => { const [r, c] = spots[p][put[p]++]; return [1000 + p * 3 * 49 + r * 7 + c]; });
  // Everyone stays put and builds. Player 1 closes the corner in on both own pieces, the one wall break spent on the way.
  const turns: [number, number[]][] = [
    [0, [wall(3, 2, 4, 2)]], [1, [wall(0, 1, 0, 2)]], [2, [wall(3, 5, 4, 5)]],
    [0, [wall(2, 2, 3, 2)]], [1, [wall(0, 0, 1, 0)]], [2, [wall(2, 5, 3, 5)]],
    [0, [wall(3, 1, 3, 2)]], [1, [broke(0, 1, 0, 2), wall(0, 1, 1, 1)]], [2, [wall(3, 5, 3, 6)]],
    [0, [wall(5, 6, 6, 6)]], [1, [wall(0, 1, 0, 2)]], [2, [wall(5, 0, 6, 0)]],
    [0, [wall(6, 5, 6, 6)]], /* player 1 cannot move */ [2, [wall(3, 4, 3, 5)]], [0, [wall(3, 2, 3, 3)]],
  ];
  const d = D.decodeWallGo({ v: 1, o: 'three', me: 0, m: [...opening, ...turns.map(([, m]) => m)] }, 1)!;
  assert.deepEqual(d.frames.slice(1 + opening.length).map((f) => f.by), turns.map(([p]) => p));
});

test('rows that are in range but make no real game are turned away', () => {
  for (const x of [{ v: 1, t: [5, 5], m: [[0, 0, 2]] }, { v: 1, t: [5, 50], m: [[0, 0, 1]] }, { v: 1, t: [5], m: [[0, 0, 3]] }]) assert.equal(D.decodeMonorail(x), null);
  for (const m of [[[1000], [3000 + 97]], [[1000], [3000], [3000]]]) assert.equal(D.decodeWallGo({ v: 1, o: 'three', m }, 1), null);
});

test('a wall key is written as the game writes it', () => {
  for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) for (const [a, b] of [[0, 1], [1, 0]]) if (r + a < 7 && c + b < 7) {
    const key = edgeKey({ row: r, col: c }, { row: r + a, col: c + b });
    const d = D.decodeWallGo({ v: 1, o: 'three', m: [[1000], [3000 + E.wallNo(key)]] }, 1)!;
    assert.equal(d.frames[2].walls[0], key);
  }
});

test('broken data never throws', () => {
  const all: ((x: unknown) => unknown)[] = [D.decodeJanggi, D.decodeRussianJanggi, D.decodeBlindGomoku, D.decodePointOmok, D.decodeFlipOmok, D.decodeThreeStory, D.decodeLaser, D.decodeMorris, D.decodeMonorail, D.decodeColorLink, (x) => D.decodeWallGo(x, 1)];
  const bad = [null, 1, 'x', [], {}, [1], [[]], [{}], { v: 1 }, { v: 1, m: [] }, { v: 1, m: [-5] }, { v: 1, m: [99999] }, { v: 1, m: ['a'] }, { v: 1, m: [0, 0, 0] }, { v: 1, g: [{}] }, { v: 1, g: [{ m: [1e9] }] }, { moves: [null] }, { first: 0, moves: [{ kind: 'move', from: 99, to: 1 }] }, { v: 1, t: [-1], m: [[0, 0, 1]] }, { v: 1, b: 'classic', m: [[0, 99]] }, { v: 1, o: 'two', m: [[2999]] }];
  for (const f of all) for (const x of bad) assert.equal(D.safely(() => f(x)), null, JSON.stringify(x));
});
