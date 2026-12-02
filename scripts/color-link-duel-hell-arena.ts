// 매우 어려움 vs the space-race player it replaced (12/02), on the boards the hell game deals (the hard tier).
// `npx tsx scripts/color-link-duel-hell-arena.ts [games] [newThinkMs] [oldThinkMs] [from] [boards]`
// Game g plays board g mod boards; the new AI goes first in even games, second in odd ones. One process, one game at a
// time (run long matches in chunks with `from`). Prints one JSON line per game, then a summary with the new AI's
// think time per placement (p50/p95/max), illegal placements and placements that broke the board.
import { legalPlacement, place, solve, stonesToPlace, checkProof } from '../src/lib/colorLinkDuel';
import { CLD_LAYOUTS, layoutBoard } from '../src/lib/colorLinkDuelBoards';
import { type HellInfo, aiPlaceClassic, aiProof, aiShouldDeclare, hellPlace } from '../src/lib/colorLinkDuelAi';
const verbose = process.env.VERBOSE === '1';
/** CONTROL=1: the "new" side is the old player too (with the new side's think time), to see what time alone buys. */
const control = process.env.CONTROL === '1';

const games = Number(process.argv[2] ?? 20), thinkNew = Number(process.argv[3] ?? 2000), thinkOld = Number(process.argv[4] ?? 900);
const from = Number(process.argv[5] ?? 0);
const boards = (process.argv[6] ?? CLD_LAYOUTS.filter((l) => l.tier === 'hard').map((l) => l.id).join(',')).split(',');
const times: number[] = [];
let newWins = 0, illegal = 0, broke = 0, newBroke = 0;
const perBoard: Record<string, [number, number]> = {};
const perSeat = { first: [0, 0], second: [0, 0] };
for (let g = from; g < from + games; g++) {
  const id = boards[g % boards.length];
  const newFirst = g % 2 === 0;
  let board = layoutBoard(id), turn = 0, opening = true, winner = -1, turns = 0;
  for (;;) {
    const isNew = (turn === 0) === newFirst;
    if (!opening && aiShouldDeclare(board)) {
      const proof = aiProof(board);
      winner = proof && checkProof(board, proof).ok ? 1 - turn : turn;
      break;
    }
    if (!stonesToPlace(board, opening)) { winner = 1 - turn; break; }
    const seed = g * 1000 + turns;
    const t0 = Date.now();
    const info: HellInfo = {};
    const stones = isNew
      ? (control ? aiPlaceClassic(board, opening, seed, Date.now() + thinkNew, 'hell') : hellPlace(board, opening, seed, Date.now() + thinkNew, info))
      : aiPlaceClassic(board, opening, seed, Date.now() + thinkOld, 'hell');
    if (verbose) console.log(`  ${isNew ? 'new' : 'old'} t${turns} ${JSON.stringify(stones)} ${Date.now() - t0}ms ${isNew ? JSON.stringify(info) : ''} board=${JSON.stringify(board.flatMap((v, i) => (v > 0 ? [[i, v]] : [])))}`);
    if (isNew && !opening) times.push(Date.now() - t0);
    if (!legalPlacement(board, stones, opening)) { illegal++; console.log('ILLEGAL', isNew ? 'new' : 'old', id, JSON.stringify(stones)); winner = 1 - turn; break; }
    board = place(board, stones);
    if (solve(board, { cap: 4_000_000 }).status === 'none') { broke++; if (isNew) newBroke++; }
    opening = false; turn = 1 - turn; turns++;
  }
  const newWon = (winner === 0) === newFirst;
  if (newWon) newWins++;
  perBoard[id] ??= [0, 0]; perBoard[id][newWon ? 0 : 1]++;
  perSeat[newFirst ? 'first' : 'second'][newWon ? 0 : 1]++;
  console.log(JSON.stringify({ g, board: id, newFirst, newWon, placements: turns }));
}
times.sort((a, b) => a - b);
const q = (p: number) => times[Math.min(times.length - 1, Math.floor(p * times.length))] ?? 0;
console.log(JSON.stringify({ games, from, newWins, oldWins: games - newWins, perBoard, perSeat, illegal, broke, newBroke, moves: times.length, p50: q(0.5), p95: q(0.95), max: times[times.length - 1] ?? 0 }));
