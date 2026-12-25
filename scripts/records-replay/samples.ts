// Prints one encoded random game per game as JSON, for looking at the 복기 page in a test database.
//   node --import ./scripts/puzzle-cube/ts.mjs scripts/records-replay/samples.ts
import * as E from '../../src/lib/replay/encode';
import * as J from '../../src/lib/janggi';
import * as RJ from '../../src/lib/russianJanggi';
import { allTriples, emptyBoard as poEmpty, fiveLines, placeStones } from '../../src/lib/pointOmok';
import type { PoRoom } from '../../src/lib/pointOmokRoom';
import * as F from '../../src/lib/flipOmok';
import * as T from '../../src/lib/threeStoryOmok';
import { applyLaserAction, initialLaserPieces, legalActions } from '../../src/lib/laserJanggi';
import * as M from '../../src/lib/morris';
import * as R from '../../src/lib/monorail';
import { leftOf, place, stonesToPlace } from '../../src/lib/colorLinkDuel';
import { CLD_LAYOUTS, layoutBoard } from '../../src/lib/colorLinkDuelBoards';
import type { CldRoom } from '../../src/lib/colorLinkDuelRoom';

let seed = 77;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const pick = <X>(list: readonly X[]): X => list[Math.floor(rnd() * list.length)];
const out: Record<string, unknown> = {};

let j = J.initialState(1); while (j.winner === null && !j.reason) j = J.playAction(j, pick(J.playableActions(j)));
out.janggi = E.encodeJanggi(j, 1);
let r = RJ.initialState(0); while (!RJ.isOver(r)) r = RJ.applyAction(r, pick(RJ.legalActions(r)));
out.russian_janggi = E.encodeRussianJanggi(r, 0);
{ let board = poEmpty(); const rounds: PoRoom['rounds'] = [], bets: number[][][] = [[], []];
  while (!fiveLines(board).length) { const near = allTriples(board), triple = pick(near), owners = triple.map((_, i) => ((rounds.length + i) % 3 ? 0 : 1) as 0 | 1);
    rounds.push({ chooser: (rounds.length % 2) as 0 | 1, triple, owners }); bets[0].push(owners.map((o) => (o ? 1 : 4))); bets[1].push(owners.map((o) => (o ? 5 : 2))); board = placeStones(board, triple, owners); }
  out.point_omok = E.encodePointOmok({ rounds, secret: { bets, pending: [] }, winner: 0, reason: 'five' } as unknown as PoRoom, 1); }
{ let board = F.emptyBoard(), p: F.Player = 1, win = false; const c = F.fullCharges(), m: number[] = [];
  while (!win && m.length < 60) { const all = F.legalMoves(board, p, c), flips = all.filter((x) => x.flip), near = all.filter((x) => { const y = Math.floor(x.at / 15), z = x.at % 15; return y > 3 && y < 11 && z > 3 && z < 11; });
    const x = flips.length ? pick(flips) : pick(near.length ? near : all), res = F.play(board, x.at, p, x.flip); m.push(E.flipMove(x.at, x.flip)); if (x.flip) c[p]--; board = res.board; win = !!res.win; p = F.other(p); }
  out.flip_omok = E.encodeFlipOmok(m, 2, 1, win ? 'five' : 'resign'); }
{ let m = T.chooseOrder(T.newMatch(0, 'g'), 0, true)!; const parts: E.TsoPart[] = [];
  while (m.phase !== 'finished') { if (m.phase === 'choose') m = T.chooseOrder(m, m.chooser, true)!; if (m.phase === 'between') m = T.nextRound(m)!;
    while (m.phase === 'play') m = T.playInMatch(m, T.turnOf(m.round), pick(T.legalActions(m.round)))!; if (m.rounds.length > parts.length) parts.push(E.tsoRound(m.round)); }
  out.three_story_omok = E.encodeThreeStory(m, 0, parts); }
{ let ps = initialLaserPieces(), who: 0 | 1 = 1, w: number | null = null; const m: number[] = [];
  while (w === null && m.length < 120) { const a = pick(legalActions(ps, who)), res = applyLaserAction(ps, who, a)!; m.push(E.laserMove(a)); ps = res.pieces; w = res.winner; who = (1 - who) as 0 | 1; }
  out.laser_janggi = E.encodeLaser(m, 0, 1, w, w === null ? 'timeout' : 'king'); }
{ const parts: E.MorrisPart[] = [];
  for (let k = 0; k < 2; k++) { let s = M.newMorris(); const m: number[] = []; while (s.winner === null) { const x = pick(M.legalMoves(s)); m.push(E.morrisMove(x)); s = M.play(s, x); } parts.push({ c: k, w: s.winner, r: s.reason, m }); }
  out.nine_mens_morris = E.encodeMorris(parts, 0); }
{ let g = R.newMonorail();
  for (let n = 0; n < 7; n++) { const near = [...R.STATIONS, ...g.tiles].flatMap((t) => [[0, 1], [1, 0], [0, -1], [-1, 0]].flatMap(([a, b]) => R.SHAPES.map((shape) => ({ r: t.r + a, c: t.c + b, shape, skin: n % 6 }))));
    g = near.sort(() => rnd() - 0.5).map((t) => R.playMonorail(g, { tiles: [t] })).find(Boolean) ?? g; }
  g = R.giveUpChallenge(R.declareImpossible(g)!)!; out.monorail = E.encodeMonorail(g, 1); }
{ const layout = CLD_LAYOUTS[0].id; let board = layoutBoard(layout); const cells: number[][] = [];
  for (let k = 0; k < 7; k++) { const need = stonesToPlace(board, k === 0), empty = board.flatMap((v, c) => (v === 0 ? [c] : [])).sort(() => rnd() - 0.5), colors = Array.from({ length: 14 }, (_, c) => c + 1).filter((c) => leftOf(board, c) > 0).sort(() => rnd() - 0.5);
    const st = Array.from({ length: need }, (_, n) => [empty[n], colors[n]] as [number, number]); board = place(board, st); cells.push(st.map(([c]) => c)); }
  out.color_link_duel = E.encodeColorLink({ layout, first: 0, winner: 1, reason: 'score', board, log: [{ reason: 'failed', declarer: 0, proof: [] }] } as unknown as CldRoom, 0, cells); }
console.log(JSON.stringify(out));
