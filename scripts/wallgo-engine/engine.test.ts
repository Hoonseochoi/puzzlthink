// The bitboard engine against the rules in src/lib/wallgo.ts, over random games of both variants.
//   node --import ./scripts/puzzle-cube/ts.mjs --test scripts/wallgo-engine/engine.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { type Piece, type PlayerId, type Variant, applyMove, getMoveOptions, getTerritory, getWallOptions, modesOf, noOneCanMove, placementOrder, sameMove } from '../../src/lib/wallgo';
import { engineSearch, openTurns, positionFeatures } from '../../src/lib/wallgoEngine';

let seed = 12345;
const rnd = (n: number) => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return seed % n; };
const cell = (p: { row: number; col: number }) => p.row * 7 + p.col;
const SIDES = ['up', 'right', 'down', 'left'];

for (const variant of [1, 2] as Variant[]) {
  test(`variant ${variant}: land, open squares and turns agree with the rules`, () => {
    const mode = modesOf(variant).two;
    let checked = 0;
    for (let game = 0; game < 60; game += 1) {
      const first = (game % 2) as PlayerId;
      let pieces: Piece[] = mode.fixedPieces.map((p) => ({ ...p })), walls = new Set<string>();
      for (const player of placementOrder(mode, first)) {
        let at = rnd(49);
        while (pieces.some((p) => cell(p) === at)) at = rnd(49);
        pieces = [...pieces, { id: `${player}-${pieces.length}`, player, row: Math.floor(at / 7), col: at % 7, ...(variant === 2 ? { kind: 'square' as const } : {}) }];
      }
      let player = first;
      for (let turn = 0; turn < 120; turn += 1) {
        const land = getTerritory(pieces, walls, 8);
        const req = { variant, pieces, walls: [...walls], toMove: player, placeQueue: [], firstMover: first, timeMs: 1 };
        const f = positionFeatures(req);
        assert.equal(f === null, land.separated);
        if (!f || noOneCanMove(pieces, walls, mode, [false, false, false])) break;
        assert.equal(f.features[0], land.scores[0] - land.scores[1]);
        const legal: string[] = [];
        for (const move of getMoveOptions(pieces, walls, player, false, variant)) {
          const moved = applyMove(pieces, walls, move);
          for (const w of getWallOptions(moved.pieces, moved.walls, move.pieceId)) legal.push(`${cell(move.from)}-${cell(move.to)}-${SIDES.indexOf(w.direction)}`);
        }
        // The engine lists the pieces in the open area only; closed ones are waiting turns.
        const mine = openTurns(req).map((m) => m.join('-')), froms = new Set(mine.map((m) => m.split('-')[0]));
        assert.deepEqual([...mine].sort(), legal.filter((m) => froms.has(m.split('-')[0])).sort());
        for (const from of new Set(legal.map((m) => m.split('-')[0]))) if (!froms.has(from)) {
          const p = pieces.find((x) => cell(x) === +from)!;
          assert.equal(land.cellOwners[`${p.row},${p.col}`], player);
        }
        checked += 1;
        const options = getMoveOptions(pieces, walls, player, false, variant);
        if (options.length) {
          const move = options[rnd(options.length)], moved = applyMove(pieces, walls, move), w = getWallOptions(moved.pieces, moved.walls, move.pieceId);
          pieces = moved.pieces; walls = new Set(moved.walls).add(w[rnd(w.length)].key);
        }
        player = (player ^ 1) as PlayerId;
      }
    }
    assert.ok(checked > 600);
  });

  test(`variant ${variant}: the search always plays a legal turn, to the end of the game`, () => {
    const mode = modesOf(variant).two;
    for (let game = 0; game < 4; game += 1) {
      const first = (game % 2) as PlayerId, order = placementOrder(mode, first);
      let pieces: Piece[] = mode.fixedPieces.map((p) => ({ ...p })), walls = new Set<string>();
      order.forEach((player, k) => {
        const r = engineSearch({ variant, pieces, walls: [], toMove: player, placeQueue: order.slice(k), firstMover: first, timeMs: 1000, maxNodes: 300, seed: game });
        assert.equal(r?.type, 'place');
        if (r?.type !== 'place') return;
        assert.ok(!pieces.some((p) => cell(p) === cell(r.position)));
        pieces = [...pieces, { id: `${player}-${k}`, player, ...r.position, ...(r.kind ? { kind: r.kind } : {}) }];
      });
      let player = first, turns = 0;
      while (!getTerritory(pieces, walls, 8).separated && !noOneCanMove(pieces, walls, mode, [false, false, false])) {
        const r = engineSearch({ variant, pieces, walls: [...walls], toMove: player, placeQueue: [], firstMover: first, timeMs: 1000, maxNodes: 300, seed: game });
        const options = getMoveOptions(pieces, walls, player, false, variant);
        assert.equal(!r, !options.length);
        if (r?.type === 'move') {
          const legal = options.find((m) => sameMove(m, r.move.pieceId, r.move.to));
          assert.ok(legal);
          const moved = applyMove(pieces, walls, legal);
          assert.ok(getWallOptions(moved.pieces, moved.walls, legal.pieceId).some((w) => w.key === r.wall));
          pieces = moved.pieces; walls = new Set(moved.walls).add(r.wall);
        }
        player = (player ^ 1) as PlayerId; turns += 1;
        assert.ok(turns < 200);
      }
    }
  });
}
