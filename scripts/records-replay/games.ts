// Whole games between the site's own AIs, encoded as the game pages keep them: "me" is a weak level that slips now and
// then, the other side a strong one. For testing the 복기 advice; run on its own it prints one game of each as JSON.
//   node --import ./scripts/puzzle-cube/ts.mjs scripts/records-replay/games.ts [seed]
import * as E from '../../src/lib/replay/encode';
import * as J from '../../src/lib/janggi';
import * as RJ from '../../src/lib/russianJanggi';
import { chooseHellMove } from '../../src/lib/blindGomokuHell';
import { type GomokuMove, findWinningLine } from '../../src/lib/blindGomoku';
import { type PoBets, budgetAfter, emptyBoard as poEmpty, fiveLines, placeStones, pointOwners } from '../../src/lib/pointOmok';
import { type PoAiView, chooseBets, chooseTriple } from '../../src/lib/pointOmokAi';
import type { PoRoom } from '../../src/lib/pointOmokRoom';
import * as F from '../../src/lib/flipOmok';
import * as T from '../../src/lib/threeStoryOmok';
import { chooseTsoHell } from '../../src/lib/threeStoryOmokHell';
import { applyLaserAction, initialLaserPieces } from '../../src/lib/laserJanggi';
import { thinkLaser } from '../../src/lib/laserJanggiAi';
import * as M from '../../src/lib/morris';
import * as R from '../../src/lib/monorail';
import { place } from '../../src/lib/colorLinkDuel';
import { cldAiAnswer } from '../../src/lib/colorLinkDuelAi';
import { CLD_LAYOUTS, layoutBoard } from '../../src/lib/colorLinkDuelBoards';
import type { CldRoom } from '../../src/lib/colorLinkDuelRoom';
import { type Piece, type Variant, chooseBotAction, chooseBotKind, chooseBotPlacement, getTerritory, modeWinners, modesOf, nextPlayerOf, placementOrder } from '../../src/lib/wallgo';
import type { ModeId, PlayerId } from '../../src/lib/wallgo';

type Seat = 0 | 1;
export function makeGames(seed: number) {
  let s = seed;
  const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const pick = <X>(list: readonly X[]): X => list[Math.floor(rnd() * list.length)];
  const slip = (p: number) => rnd() < p;
  const me = (seed % 2) as Seat;

  const wallgo = (variant: Variant, id: ModeId) => () => {
    const mode = modesOf(variant)[id], mine = 0 as PlayerId, frames: { pieces: Piece[]; walls: string[] }[] = [{ pieces: mode.fixedPieces, walls: [] }];
    let pieces = mode.fixedPieces, walls = new Set<string>(); const breaks = [0, 1, 2].map(() => mode.wallBreak);
    for (const p of placementOrder(mode, 0)) { const kind = chooseBotKind(mode, pieces, p); pieces = [...pieces, { id: `${p}-${pieces.length}`, player: p, ...chooseBotPlacement(pieces, p, 'normal', mode), ...(kind ? { kind } : {}) }]; frames.push({ pieces, walls: [] }); }
    for (let p: PlayerId = 0, n = 0, stuck = 0; n < 90 && stuck < 3 && !getTerritory(pieces, walls, mode.totalPieces).separated; n++, p = nextPlayerOf(mode, p)) {
      const a = chooseBotAction(pieces, walls, p, breaks[p], p === mine ? 'easy' : 'normal', mode); if (!a) { stuck++; continue; } stuck = 0;
      if (a.move.brokenWall) breaks[p] = false;
      const between = new Set(walls); if (a.move.brokenWall) between.delete(a.move.brokenWall);
      if (n % 2) frames.push({ pieces: a.pieces, walls: [...between] });
      pieces = a.pieces; walls = a.walls; frames.push({ pieces, walls: [...walls] });
    }
    return E.encodeWallGo(frames, { mode: id, me: mine, winners: modeWinners(getTerritory(pieces, walls, mode.totalPieces), mode), fixed: mode.fixedPieces.length });
  };

  return {
    janggi: () => { let g = J.initialState(0); while (g.winner === null && !g.reason) g = J.playAction(g, g.turn === me && slip(0.3) ? pick(J.playableActions(g)) : J.chooseAiAction(g, g.turn === me ? 'easy' : 'normal')!); return E.encodeJanggi(g, me); },
    russian_janggi: () => { let g = RJ.initialState(0); while (!RJ.isOver(g)) g = RJ.applyAction(g, RJ.chooseAiAction(g, g.turn === me ? 'easy' : 'normal')); return E.encodeRussianJanggi(g, me); },
    blind_gomoku: () => {
      const moves: GomokuMove[] = [];
      while (moves.length < 80 && !findWinningLine(moves)) {
        const n = moves.length, near = Array.from({ length: 225 }, (_, c) => ({ row: Math.floor(c / 15), col: c % 15 })).filter((c) => !moves.some((m) => m.row === c.row && m.col === c.col) && moves.some((m) => Math.abs(m.row - c.row) < 2 && Math.abs(m.col - c.col) < 2));
        const at = n % 2 === me && n > 3 && slip(0.35) ? pick(near) : chooseHellMove(moves, 60, rnd);
        moves.push({ row: at.row, col: at.col, owner: n % 2 ? 'white' : 'black', color: E.BLIND_COLORS[n % 7], turn: n + 1 } as GomokuMove);
      }
      return E.encodeBlindGomoku(moves, me, findWinningLine(moves) ? moves.at(-1)!.owner : 'draw', null);
    },
    point_omok: () => {
      let board = poEmpty(); const rounds: PoRoom['rounds'] = [], bets: PoBets[][] = [[], []];
      while (!fiveLines(board).length && rounds.length < 60) {
        const chooser = (rounds.length % 2) as Seat, view = (p: Seat, triple: PoAiView['triple']): PoAiView => ({ board, me: p, chooser, triple, rounds, myBets: bets[p], budget: budgetAfter(bets[p]), level: p === me ? 'normal' : 'hard', seed: Math.floor(rnd() * 1e9) });
        const triple = chooseTriple(view(chooser, null)), b = ([0, 1] as Seat[]).map((p) => (p === me && slip(0.3) ? [1, 1, 1] : chooseBets(view(p, triple)))) as [PoBets, PoBets], owners = pointOwners(b, chooser);
        rounds.push({ chooser, triple, owners }); bets[0].push(b[0]); bets[1].push(b[1]); board = placeStones(board, triple, owners);
      }
      return E.encodePointOmok({ rounds, secret: { bets, pending: [] }, winner: fiveLines(board)[0]?.seat ?? 'draw', reason: 'five' } as unknown as PoRoom, me);
    },
    flip_omok: () => {
      let board = F.emptyBoard(), p: F.Player = 1, win = false; const c = F.fullCharges(), m: number[] = [], mine = (me + 1) as F.Player;
      while (!win && m.length < 90) { const a = p === mine && m.length > 3 && slip(0.25) ? pick(F.legalMoves(board, p, c).filter((x) => !x.flip)) : F.chooseMove(board, p, c, p === mine ? 'normal' : 'hard'), r = F.play(board, a.at, p, a.flip); m.push(E.flipMove(a.at, a.flip)); if (a.flip) c[p]--; board = r.board; win = !!r.win; p = F.other(p); }
      return E.encodeFlipOmok(m, mine, win ? F.other(p) : null, win ? 'five' : 'resign');
    },
    three_story_omok: () => {
      let m = T.chooseOrder(T.newMatch(0, 'g'), 0, true)!; const parts: E.TsoPart[] = [];
      while (m.phase !== 'finished') {
        if (m.phase === 'choose') m = T.chooseOrder(m, m.chooser, true)!; if (m.phase === 'between') m = T.nextRound(m)!;
        while (m.phase === 'play') { const t = T.turnOf(m.round); m = T.playInMatch(m, t, (t === me && slip(0.25) && pick(T.legalActions(m.round))) || chooseTsoHell(m.round, t === me ? 15 : 50, rnd)!)!; }
        if (m.rounds.length > parts.length) parts.push(E.tsoRound(m.round));
      }
      return E.encodeThreeStory(m, me, parts);
    },
    laser_janggi: () => {
      let ps = initialLaserPieces(), who = 1 as Seat, w: number | null = null; const m: number[] = [];
      while (w === null && m.length < 120) { const a = thinkLaser(ps, who, who === me ? 'easy' : 'normal')!.action, r = applyLaserAction(ps, who, a)!; m.push(E.laserMove(a)); ps = r.pieces; w = r.winner; who = (1 - who) as Seat; }
      return E.encodeLaser(m, me, 1, w, w === null ? 'timeout' : 'king');
    },
    nine_mens_morris: () => { let g = M.newMorris(); const m: number[] = []; while (g.winner === null) { const x = M.chooseMorrisMove(g, g.turn === me ? 'easy' : 'normal')!; m.push(E.morrisMove(x)); g = M.play(g, x); } return E.encodeMorris([{ c: me, w: g.winner, r: g.reason, m }], g.winner === 'draw' ? null : g.winner === me ? 0 : 1); },
    monorail: () => {
      let g = R.newMonorail();
      while (g.winner === null) {
        if (R.inChallenge(g)) { const a = R.answerChallenge(g); g = (a.t === 'prove' && g.turn !== me ? R.proveCompletion(g, a.tiles) : R.giveUpChallenge(g))!; continue; }
        const a = R.chooseMonorailAction(g, 'normal', rnd);
        if (g.turn === me && slip(0.12)) { g = R.declareImpossible(g)!; continue; }
        if (a.t === 'impossible') { g = R.declareImpossible(g)!; continue; }
        g = R.playMonorail(g, { tiles: a.move.tiles.map((t, i) => (g.turn === me && i === 0 && g.moveNo > 1 && slip(0.3) ? { ...t, shape: pick(R.SHAPES) } : t)) })!;
      }
      return E.encodeMonorail(g, me);
    },
    color_link_duel: () => {
      const layout = CLD_LAYOUTS[seed % CLD_LAYOUTS.length].id; let board = layoutBoard(layout), who = 0 as Seat; const cells: number[][] = [];
      for (;;) {
        const { move } = cldAiAnswer({ kind: 'turn', board, opening: !cells.length, seed: Math.floor(rnd() * 1e9), thinkMs: 150, level: who === me ? 'normal' : 'hard' });
        if (move!.kind === 'declare') break;
        board = place(board, move!.stones); cells.push(move!.stones.map(([c]) => c)); who = (1 - who) as Seat;
      }
      return E.encodeColorLink({ layout, first: 0, winner: who, reason: 'score', board, log: [{ reason: 'failed', declarer: who, proof: [] }] } as unknown as CldRoom, me, cells);
    },
    wallgo: wallgo(1, 'two'), wallgo2: wallgo(2, 'two'), wallgo_three: wallgo(1, 'three'), wallgo2_three: wallgo(2, 'three'),
  };
}
if (process.argv[1]?.endsWith('games.ts')) {
  const games = makeGames(Number(process.argv[2] ?? 3));
  console.log(JSON.stringify(Object.fromEntries(Object.entries(games).map(([k, make]) => [k, make()]))));
}
