// Checks for 컬러 링크's 매우 어려움 reader: `npx tsx scripts/color-link-duel-hell-check.ts [games] [thinkMs]`
// Plays the space-race player against itself on every board and, at each placement, checks that every placement the
// reader works out (hellMoves) is legal and comes with lines that pass the proof checker, and that the reader's own
// choice (hellPlace) is legal and, whenever it found a joinable placement, keeps the board joinable.
import { checkProof, legalPlacement, place, solve, stonesToPlace } from '../src/lib/colorLinkDuel';
import { CLD_LAYOUTS, layoutBoard } from '../src/lib/colorLinkDuelBoards';
import { aiPlaceClassic, aiShouldDeclare, hellMoves, hellPlace, type HellInfo } from '../src/lib/colorLinkDuelAi';

const games = Number(process.argv[2] ?? 1), think = Number(process.argv[3] ?? 600);
let positions = 0, kids = 0, badKid = 0, illegal = 0, broke = 0;
const t0 = Date.now();
for (const layout of CLD_LAYOUTS) {
  for (let g = 0; g < games; g++) {
    let board = layoutBoard(layout.id), opening = true, turns = 0;
    for (;;) {
      if (!opening && aiShouldDeclare(board)) break;
      if (!stonesToPlace(board, opening)) break;
      if (!opening) {
        positions++;
        const moves = hellMoves(board, 20_000) ?? [];
        for (const m of moves) {
          kids++;
          if (!legalPlacement(board, m.stones, false) || !checkProof(m.board, m.paths).ok || place(board, m.stones).join() !== m.board.join()) {
            badKid++;
            console.log('BAD KID', layout.id, JSON.stringify(m.stones));
          }
        }
        const info: HellInfo = {};
        const mine = hellPlace(board, false, g * 100 + turns, Date.now() + think, info);
        if (!legalPlacement(board, mine, false)) { illegal++; console.log('ILLEGAL', layout.id, JSON.stringify(mine)); }
        else if (moves.length && solve(place(board, mine), { cap: 4_000_000 }).status === 'none') { broke++; console.log('BROKE', layout.id, JSON.stringify(mine)); }
      }
      const stones = aiPlaceClassic(board, opening, g * 100 + turns, Date.now() + 300, 'hell');
      board = place(board, stones); opening = false; turns++;
    }
  }
}
console.log({ boards: CLD_LAYOUTS.length, games, positions, kids, badKid, illegal, broke, ms: Date.now() - t0 });
if (badKid || illegal || broke) process.exit(1);
