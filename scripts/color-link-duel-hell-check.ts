// Checks for 컬러 링크's 매우 어려움 player:
//   npx tsx scripts/color-link-duel-hell-check.ts [games] [thinkMs] [layouts|all] [fromGame]
// Plays the space-race player against itself on each board (games fromGame … fromGame+games-1 per board) and, at each
// placement, asks 매우 어려움 (hellPlace) for its move: it must be legal, and must keep the board joinable whenever some
// placement does (BROKE otherwise). A BROKE line gives everything needed to replay it: layout, game, turn, seed, the
// stones on the board, the path inside hellPlace that chose it, and how many placements would have kept the board
// joined (searched with the solver).
// Options (env):
//   KIDS=1     also check every placement the reader works out (hellMoves): legal, with lines that pass checkProof.
//   AI=classic ask the space-race player (aiPlaceClassic, 'hell') instead, to compare its BROKE rate at the same time.
//   REPLAY='layout|[[cell,colour],…]|seed|times' asks hellPlace on that one board `times` times (default 20).
import { CLD_CELLS, CLD_COLORS, checkProof, leftOf, legalPlacement, loneColors, place, solve, stonesToPlace, type CldBoard } from '../src/lib/colorLinkDuel';
import { CLD_LAYOUTS, layoutBoard } from '../src/lib/colorLinkDuelBoards';
import { aiPlaceClassic, aiShouldDeclare, hellMoves, hellPlace, type HellInfo } from '../src/lib/colorLinkDuelAi';

const games = Number(process.argv[2] ?? 1), think = Number(process.argv[3] ?? 600);
const only = process.argv[4] && process.argv[4] !== 'all' ? process.argv[4].split(',') : null;
const fromGame = Number(process.argv[5] ?? 0);
const checkKids = process.env.KIDS === '1', classic = process.env.AI === 'classic';

/** How many placements keep `board` joinable (every legal one, each with the solver), stopping at `stop` or after `ms`. */
function joinable(board: CldBoard, stop = 50, ms = 120_000): number {
  const end = Date.now() + ms;
  const lone = loneColors(board);
  const unused = Array.from({ length: CLD_COLORS }, (_, i) => i + 1).filter((k) => leftOf(board, k) === 2);
  const kinds = [...lone, ...unused.slice(0, 1)];
  const empty: number[] = [];
  for (let i = 0; i < CLD_CELLS; i++) if (board[i] === 0) empty.push(i);
  const all: [number, number][][] = [];
  if (stonesToPlace(board, false) === 1) for (const k of kinds) for (const c of empty) all.push([[c, k]]);
  else {
    for (let a = 0; a < kinds.length; a++) for (let b = a + 1; b < kinds.length; b++) for (const c of empty) for (const d of empty) if (c !== d) all.push([[c, kinds[a]], [d, kinds[b]]]);
    if (unused.length > 1) for (const c of empty) for (const d of empty) if (c < d) all.push([[c, unused[0]], [d, unused[1]]]);
  }
  let n = 0;
  for (const st of all) {
    if (Date.now() > end) break;
    if (solve(place(board, st), { cap: 40_000 }).status === 'ok' && ++n >= stop) break;
  }
  return n;
}

const ask = (board: CldBoard, seed: number, info: HellInfo) =>
  classic ? aiPlaceClassic(board, false, seed, Date.now() + think, 'hell') : hellPlace(board, false, seed, Date.now() + think, info);
const stonesOn = (board: CldBoard) => board.flatMap((v, i) => (v > 0 ? [[i, v]] : []));

if (process.env.REPLAY) {
  const [id, stones, seedText, timesText] = process.env.REPLAY.split('|');
  const board = place(layoutBoard(id), JSON.parse(stones));
  const seed = Number(seedText ?? 0), times = Number(timesText ?? 20);
  console.log('joinable placements (up to 50):', joinable(board));
  let broke = 0;
  for (let i = 0; i < times; i++) {
    const info: HellInfo = {};
    const t0 = Date.now();
    const mine = ask(board, seed + i, info);
    const ok = legalPlacement(board, mine, false) && solve(place(board, mine), { cap: 4_000_000 }).status !== 'none';
    if (!ok) broke++;
    console.log(JSON.stringify({ i, stones: mine, ok, ms: Date.now() - t0, path: info.path, kids: info.kids }));
  }
  console.log({ times, broke });
  process.exit(broke ? 1 : 0);
}

let positions = 0, kids = 0, badKid = 0, illegal = 0, broke = 0, stuckToo = 0;
const t0 = Date.now();
for (const layout of CLD_LAYOUTS.filter((l) => !only || only.includes(l.id))) {
  for (let g = fromGame; g < fromGame + games; g++) {
    let board = layoutBoard(layout.id), opening = true, turns = 0;
    for (;;) {
      if (!opening && aiShouldDeclare(board)) break;
      if (!stonesToPlace(board, opening)) break;
      if (!opening) {
        positions++;
        if (checkKids) {
          for (const m of hellMoves(board, 20_000) ?? []) {
            kids++;
            if (!legalPlacement(board, m.stones, false) || !checkProof(m.board, m.paths).ok || place(board, m.stones).join() !== m.board.join()) {
              badKid++;
              console.log('BAD KID', layout.id, JSON.stringify(m.stones));
            }
          }
        }
        const seed = g * 100 + turns;
        const info: HellInfo = {};
        const mine = ask(board, seed, info);
        const where = { layout: layout.id, game: g, turn: turns, seed, think, board: stonesOn(board), stones: mine, path: info.path };
        if (!legalPlacement(board, mine, false)) { illegal++; console.log('ILLEGAL', JSON.stringify(where)); }
        else if (solve(place(board, mine), { cap: 4_000_000 }).status === 'none') {
          // Breaking the board only counts when some placement would have kept it joined.
          const ways = joinable(board);
          if (ways) { broke++; console.log('BROKE', JSON.stringify({ ...where, joinable: ways >= 50 ? '50+' : ways })); } else stuckToo++;
        }
      }
      const stones = aiPlaceClassic(board, opening, g * 100 + turns, Date.now() + 300, 'hell');
      board = place(board, stones); opening = false; turns++;
    }
  }
}
console.log({ ai: classic ? 'classic' : 'hell', games, fromGame, think, layouts: only ?? 'all', positions, kids: checkKids ? kids : 'not checked', badKid, illegal, broke, stuckToo, ms: Date.now() - t0 });
if (badKid || illegal || broke) process.exit(1);
