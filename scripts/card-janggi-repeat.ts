// Does the 카드 장기 AI answer the same position the same way? `npx tsx scripts/card-janggi-repeat.ts 12`
// Asks for the opening layout (both seats) and the reply to a fixed first move N times each, for 어려움 and the
// 매우 어려움 prototype, and prints how many different answers came back (1 = fully predictable).
import { arrange, legalMoves, newRound, playMove, randomLayout, redactGame, currentCard, type CjSeat } from '../src/lib/cardJanggi';
import { CJ_HELL, chooseLayout, chooseMove } from '../src/lib/cardJanggiAi';

const n = Number(process.argv[2] ?? '12');
const scale = 0.5; // half the site's thinking time, to keep the run short
const lv = {
  hard: { move: 1300 * scale, layout: 2200 * scale, opts: {} },
  hell: { move: CJ_HELL.moveMs * scale, layout: CJ_HELL.layoutMs * scale, opts: { worlds: CJ_HELL.layoutWorlds } },
};
for (const [name, l] of Object.entries(lv)) {
  for (const me of [0, 1] as CjSeat[]) {
    const g = newRound(0);
    const seen = new Map<string, number>();
    for (let i = 0; i < n; i += 1) { const k = chooseLayout(redactGame(g, me), me, l.layout, l.opts).join(''); seen.set(k, (seen.get(k) ?? 0) + 1); }
    console.log(`${name} layout seat ${me}: ${seen.size} different in ${n}`, JSON.stringify(Object.fromEntries(seen)));
  }
  // A fixed opening: the player (seat 0) lays out 0-1-2-3-4 and opens with its first legal move; the AI (seat 1) has a fixed layout too.
  let g = newRound(0);
  g = arrange(g, 0, [0, 1, 2, 3, 4])!;
  g = arrange(g, 1, randomLayout(g, 1).sort())!;
  const [f, t] = legalMoves(g.board, 0, currentCard(g, 0))[0];
  g = playMove(g, f, t)!;
  const seen = new Map<string, number>();
  for (let i = 0; i < n; i += 1) { const m = chooseMove(redactGame(g, 1), 1, l.move)!; const k = `${m.from}>${m.to}`; seen.set(k, (seen.get(k) ?? 0) + 1); }
  console.log(`${name} reply to a fixed first move: ${seen.size} different in ${n}`, JSON.stringify(Object.fromEntries(seen)));
}
