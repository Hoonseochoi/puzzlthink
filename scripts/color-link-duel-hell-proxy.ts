// How often human-like players beat 매우 어려움, the reader (from 12/02) and the space-race player before it, on the
// boards the hell game deals. `npx tsx scripts/color-link-duel-hell-proxy.ts [games] [thinkMs] [player] [ai]`
// player: 'shallow' places anywhere the lines can still be joined (plans nothing); 'finisher' does the same but takes
// a finishing move whenever its quick look finds one. Both call 불가능 correctly. ai: 'new' | 'old'.
// Game g plays board g mod 5; the player goes first in even games.
import { checkProof, legalPlacement, place, solve, stonesToPlace, type CldBoard } from '../src/lib/colorLinkDuel';
import { CLD_LAYOUTS, layoutBoard } from '../src/lib/colorLinkDuelBoards';
import { aiPlaceClassic, aiProof, aiShouldDeclare, hellFindKill, hellPlace } from '../src/lib/colorLinkDuelAi';
import { rng } from '../src/lib/colorlink';

const games = Number(process.argv[2] ?? 20), think = Number(process.argv[3] ?? 2500);
const player = process.argv[4] ?? 'shallow', ai = process.argv[5] ?? 'new', from = Number(process.argv[6] ?? 0);
const boards = CLD_LAYOUTS.filter((l) => l.tier === 'hard').map((l) => l.id);

function shallow(board: CldBoard, opening: boolean, rand: () => number): [number, number][] {
  const need = stonesToPlace(board, opening);
  const empty: number[] = []; for (let i = 0; i < board.length; i++) if (board[i] === 0) empty.push(i);
  const lone: number[] = [], fresh: number[] = [];
  for (let k = 1; k <= 14; k++) { const n = board.filter((v) => v === k).length; if (n === 1) lone.push(k); else if (n === 0) fresh.push(k); }
  let fallback: [number, number][] | null = null;
  for (let tries = 0; tries < 300; tries++) {
    const kinds = [...lone, ...fresh.slice(0, 2)];
    const colors: number[] = [];
    while (colors.length < need) { const k = kinds[Math.floor(rand() * kinds.length)]; if (!colors.includes(k)) colors.push(k); }
    const cells = [...empty].sort(() => rand() - 0.5).slice(0, need);
    const stones = cells.map((c, i) => [c, colors[i]] as [number, number]);
    if (!legalPlacement(board, stones, opening)) continue;
    fallback ??= stones;
    if (opening || solve(place(board, stones), { cap: 40_000 }).status === 'ok') return stones;
  }
  return fallback!;
}

let wins = 0;
const perBoard: Record<string, number> = {};
for (let g = from; g < from + games; g++) {
  const id = boards[g % boards.length];
  const rand = rng(g * 7919 + 13);
  const humanFirst = g % 2 === 0;
  let board = layoutBoard(id), turn = 0, opening = true, winner = -1, turns = 0;
  for (;;) {
    const human = (turn === 0) === humanFirst;
    if (!opening && aiShouldDeclare(board)) { const proof = aiProof(board); winner = proof && checkProof(board, proof).ok ? 1 - turn : turn; break; }
    if (!stonesToPlace(board, opening)) { winner = 1 - turn; break; }
    let stones: [number, number][];
    if (human) stones = (!opening && player === 'finisher' && hellFindKill(board, 1500)) || shallow(board, opening, rand);
    else stones = ai === 'new' ? hellPlace(board, opening, g * 1000 + turns, Date.now() + think) : aiPlaceClassic(board, opening, g * 1000 + turns, Date.now() + think, 'hell');
    board = place(board, stones);
    opening = false; turn = 1 - turn; turns++;
  }
  const won = (winner === 0) === humanFirst;
  if (won) { wins++; perBoard[id] = (perBoard[id] ?? 0) + 1; }
  console.log(JSON.stringify({ g, board: id, humanFirst, playerWon: won, placements: turns }));
}
console.log(JSON.stringify({ player, ai, games, from, playerWins: wins, pct: Math.round((wins / games) * 100), perBoard }));
