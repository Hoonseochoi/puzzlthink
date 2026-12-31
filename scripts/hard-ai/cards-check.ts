// Checks for 어려움 in 스나이퍼 홀덤 (3–5 seats), 금은동 and 양면포커: `npx tsx scripts/hard-ai/cards-check.ts`
// 1. No peeking: with the same dice, the AI's move is the same whatever the cards and stones it cannot see really are.
// 2. Every move it makes is legal, over whole matches.
import { type GameState, actor, apply, newGame, oppInventoryDist, viewFor } from '../../src/lib/goldSilverBronze';
import { chooseGsbAction } from '../../src/lib/goldSilverBronzeAi';
import { PERSONA_IDS, seededRand } from '../../src/lib/aiPersona';
import { type SniperHoldem, SH_SEATS, applyShAction, newSniperHoldem, startRound } from '../../src/lib/sniperHoldem';
import { SH_STYLES, chooseShAction } from '../../src/lib/sniperHoldemAi';
import { type TspState, TSP_KINDS, applyTspAction, newTspGame, startTspHand, tspForcedAction } from '../../src/lib/twoSidedPoker';
import { chooseTspHardAction } from '../../src/lib/twoSidedPokerSolve';

const real = Math.random;
let bad = 0;
/** Runs `f` with Math.random fixed to a seed (some of the AI code draws from it). */
function withSeed<T>(seed: number, f: () => T): T { Math.random = seededRand(seed); try { return f(); } finally { Math.random = real; } }
function same(name: string, a: unknown, b: unknown) { if (JSON.stringify(a) !== JSON.stringify(b)) { bad += 1; console.log(`PEEK ${name}: ${JSON.stringify(a)} / ${JSON.stringify(b)}`); } }

const counts = { sniper: 0, gsb: 0, tsp: 0 };
for (let m = 0; m < 5; m += 1) {
  let g: SniperHoldem = newSniperHoldem(Array.from({ length: SH_SEATS }, (_, i) => i < 3 + (m % 3)));
  for (let k = 0; k < 300 && g.phase !== 'finished'; k += 1) {
    if (g.phase === 'showdown') { g = startRound(g); continue; }
    const s = g.turn;
    const style = SH_STYLES[(s + m) % SH_STYLES.length];
    const move = withSeed(k, () => chooseShAction(g, s, 'hard', style, true));
    if (k % 3 === 0) {
      // Other seats' cards, the shared cards still face down and the deck are swapped for others.
      const other: SniperHoldem = { ...g, hands: g.hands.map((h, i) => (i === s ? h : h.map((c) => ((c ?? 0) % 10) + 1))), board: g.board.map((c, i) => (i < g.shown ? c : ((c ?? 0) % 10) + 1)), deck: [...g.deck].reverse() };
      same('sniper', move, withSeed(k, () => chooseShAction(other, s, 'hard', style, true)));
      counts.sniper += 1;
    }
    const next = applyShAction(g, s, move);
    if (!next) { bad += 1; console.log('ILLEGAL sniper', move); break; }
    g = next;
  }
}
for (let m = 0; m < 16; m += 1) {
  const n = 2 + (m % 3 === 2 ? 1 : 0);
  let g: GameState = newGame(Array(n).fill('x'), undefined, m % n);
  for (let k = 0; k < 400 && g.phase !== 'gameOver'; k += 1) {
    if (g.phase === 'roundEnd') { g = apply(g, { type: 'next' }); continue; }
    const s = actor(g)!;
    const p = PERSONA_IDS[(s + m) % 10];
    const move = chooseGsbAction(g, s, 'hard', p, seededRand(k), true);
    // Another seat's pouch and stones on the scale become another pair the public record allows.
    const o = (s + 1) % n;
    const other = structuredClone(g);
    const pouch = oppInventoryDist(viewFor(g, s), o).at(-1)!.v;
    if (g.players[o].placed === null) other.players[o].stones = { ...pouch };
    else { const w = g.players[o].placed!; const swap = w.silver >= 1 && g.players[o].stones.bronze >= 2 ? { gold: 0, silver: -1, bronze: 2 } : w.bronze >= 2 && g.players[o].stones.silver >= 1 ? { gold: 0, silver: 1, bronze: -2 } : null;
      if (swap) for (const c of ['gold', 'silver', 'bronze'] as const) { other.players[o].placed![c] += swap[c]; other.players[o].stones[c] -= swap[c]; } }
    other.handLog = other.handLog.map((row) => row.map((h, i) => (i === s ? h : null)));
    same('gold-silver-bronze', move, chooseGsbAction(other, s, 'hard', p, seededRand(k), true));
    counts.gsb += 1;
    g = apply(g, move); // throws on an illegal move
  }
}
for (let m = 0; m < 6; m += 1) {
  let g: TspState = newTspGame('hard');
  for (let k = 0; k < 400 && g.phase !== 'finished'; k += 1) {
    if (g.phase === 'reveal') { g = startTspHand(g); continue; }
    const s = g.turn;
    const move = tspForcedAction(g) ?? chooseTspHardAction(g, s, seededRand(k), PERSONA_IDS[m]);
    if (!tspForcedAction(g)) {
      const o = s === 0 ? 1 : 0;
      const cards: TspState['cards'] = [...g.cards];
      cards[o] = TSP_KINDS.find((c) => c.front === g.cards[o].front && c.back !== g.cards[o].back)!;
      // A folded hand never showed the other back either.
      const rounds = g.rounds.map((r) => (r.reason === 'fold' ? { ...r, cards: r.cards.map((c, i) => (i === s ? c : { ...c, back: c.back > 2 ? c.back - 2 : c.back + 2 })) as TspState['cards'] } : r));
      same('two-sided-poker', move, chooseTspHardAction({ ...g, cards, rounds, shoe: [...g.shoe].reverse() }, s, seededRand(k), PERSONA_IDS[m]));
      counts.tsp += 1;
    }
    const next = applyTspAction(g, s, move);
    if (next === g) { bad += 1; console.log('ILLEGAL two-sided-poker', move); break; }
    g = next;
  }
}
console.log(`checked ${JSON.stringify(counts)} moves, ${bad} problems`);
if (bad) process.exit(1);
