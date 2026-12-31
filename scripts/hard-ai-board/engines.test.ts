// Rules, fairness and speed checks for the Hard engines of 모노레일, 나인 멘스 모리스 and three-player 벽바둑 / 벽바둑 II.
//   node --import ./scripts/puzzle-cube/ts.mjs --test scripts/hard-ai-board/engines.test.ts
import assert from 'node:assert/strict';
import test from 'node:test';
import * as R from '../../src/lib/monorail';
import * as M from '../../src/lib/morris';
import * as W from '../../src/lib/wallgo';
import { type TrioRequest, trioRead, trioTurns } from '../../src/lib/wallgoTrio';

/** A repeatable random source. */
const dice = (seed: number) => { let s = seed; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const pick = <T,>(list: T[], random: () => number) => list[Math.floor(random() * list.length)];

test('모노레일: hard keeps a loop possible, closes when it can and calls Impossible only when it is', () => {
  const random = dice(7);
  for (let game = 0; game < 40; game += 1) {
    let s = R.newMonorail();
    while (s.winner === null) {
      const before = R.findCompletion(s), action = R.chooseMonorailAction(s, s.turn === 0 && random() < 0.5 && s.moveNo > 1 ? 'normal' : 'hard', random);
      if (action.t === 'impossible') { assert.equal(before, null); break; }
      const next = R.playMonorail(s, action.move);
      assert.ok(next, 'legal'); assert.ok(before); assert.ok(R.findCompletion(next), 'the loop can still be closed');
      s = next;
    }
  }
  const s = { ...R.newMonorail(), tiles: [{ r: 8, c: 5, shape: 'ne' }, { r: 7, c: 5, shape: 'se' }, { r: 7, c: 8, shape: 'sw' }].map((t) => ({ ...t, skin: 0 }) as R.RailTile), moveNo: 1 };
  const last = R.chooseMonorailAction(s, 'hard', random);
  assert.equal(last.t === 'move' && R.playMonorail(s, last.move)?.reason, 'loop');
});

test('나인 멘스 모리스: hard plays legal moves and takes a win', () => {
  const random = dice(11);
  for (let game = 0; game < 12; game += 1) {
    let s = M.newMorris();
    while (s.winner === null) {
      const move = (s.turn === game % 2 ? M.chooseMorrisMove(s, 'hard') : pick(M.legalMoves(s), random))!;
      assert.ok(M.isLegal(s, move), M.moveLabel(move));
      s = M.play(s, move);
    }
    assert.equal(s.winner, game % 2, 'beats random play');
  }
});

type Turn = { move: W.MoveOption; moved: ReturnType<typeof W.applyMove>; wall: string };
for (const variant of [1, 2] as W.Variant[]) {
  const mode = W.modesOf(variant).three;
  const start = (random: () => number): W.Piece[] => {
    const cells = Array.from({ length: 49 }, (_, i) => i).sort(() => random() - 0.5);
    return W.placementOrder(mode, 0).map((player, i) => ({ id: `${player}-${i < 3 ? 0 : 1}`, player, row: Math.floor(cells[i] / 7), col: cells[i] % 7, ...(variant === 2 ? { kind: i < 3 ? 'circle' as const : 'square' as const } : {}) }));
  };

  test(`벽바둑 ${variant} 3인전: the engine's turns, ends and winners are the rules'`, () => {
    const random = dice(variant);
    for (let game = 0; game < 60; game += 1) {
      let pieces = start(random), walls: Set<string> = new Set(), breaks = [true, true, true], player: W.PlayerId = 0;
      for (let turn = 0; turn < 90; turn += 1) {
        const req: TrioRequest = { variant, pieces, walls, toMove: player, breaks }, land = W.getTerritory(pieces, walls, 6), seen = trioRead(req);
        assert.equal(seen.over, land.separated);
        if (land.separated) { assert.deepEqual(mode.players.filter((p) => seen.share[p] > 0.3), W.modeWinners(land, mode)); break; }
        const turns: Turn[] = W.getMoveOptions(pieces, walls, player, breaks[player], variant).flatMap((move) => {
          const moved = W.applyMove(pieces, walls, move);
          return W.getWallOptions(moved.pieces, moved.walls, move.pieceId).map((option) => ({ move, moved, wall: option.key }));
        });
        assert.deepEqual(trioTurns(req).sort(), turns.map(({ move, wall }) => `${move.pieceId} ${move.to.row * 7 + move.to.col} ${wall} ${move.brokenWall ?? ''}`).sort());
        if (turns.length) {
          const played = pick(turns, random), by: number = player;
          pieces = played.moved.pieces; walls = new Set(played.moved.walls).add(played.wall);
          if (played.move.brokenWall) breaks = breaks.map((left, i) => left && i !== by);
        } else if (W.noOneCanMove(pieces, walls, mode, breaks)) break;
        player = W.nextPlayerOf(mode, player);
      }
    }
  });

  test(`벽바둑 ${variant} 3인전: no seat is singled out`, () => {
    // Turning the seats round (0→1→2→0) must turn the chances round with them: a seat's number, and so who is a person, plays no part.
    const random = dice(variant + 20);
    for (let k = 0; k < 40; k += 1) {
      const pieces = start(random), walls = new Set<string>(), player = Math.floor(random() * 3) as W.PlayerId;
      const turned = pieces.map((piece) => ({ ...piece, player: ((piece.player + 1) % 3) as W.PlayerId }));
      const a = trioRead({ variant, pieces, walls, toMove: player, breaks: [true, false, true] }, 2).share;
      const b = trioRead({ variant, pieces: turned, walls, toMove: ((player + 1) % 3) as W.PlayerId, breaks: [true, true, false] }, 2).share;
      a.forEach((share, p) => assert.ok(Math.abs(share - b[(p + 1) % 3]) < 1e-9));
    }
  });
}
