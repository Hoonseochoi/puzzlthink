// AI arena for 금은동: `npx tsx scripts/gold-silver-bronze/arena.ts [games=400]`
// 1:1 matches with the first player alternating, every persona drawn in turn: 어려움 vs 보통, 보통 vs random,
// 어려움 vs random, and one 3-player table (어려움 + 보통 + random). A tie at the top counts half.
import { PERSONA_IDS } from '../../src/lib/aiPersona';
import { type GameState, type GsbAction, apply, combosInRange, legalBet, newGame } from '../../src/lib/goldSilverBronze';
import { type GsbLevel, chooseGsbAction } from '../../src/lib/goldSilverBronzeAi';

type Player = GsbLevel | 'random';
const games = Number(process.argv[2]) || 400;
let x = 12345;
const rand = () => { x = (x * 1103515245 + 12345) & 0x7fffffff; return x / 0x7fffffff; };

function randomMove(s: GameState, seat: number): GsbAction {
  if (s.phase === 'place') {
    const lw = s.players[s.leader].placedWeight ?? 0;
    const [lo, hi] = seat === s.leader ? [3, 12] : [Math.max(1, lw - 2), lw + 2];
    const opts = combosInRange(lo, hi, s.players[seat].stones);
    return { type: 'place', player: seat, hand: opts[Math.floor(rand() * opts.length)] };
  }
  const lb = legalBet(s, seat)!;
  const r = rand();
  if (lb.canBet && r < 0.3) return { type: 'bet', player: seat, amount: Math.min(lb.maxAmount, 3) };
  if (lb.canRaise && r < 0.2) return { type: 'raise', player: seat, amount: Math.min(lb.maxAmount, 3) };
  if (lb.canFold && r < 0.35) return { type: 'fold', player: seat };
  return lb.canCheck ? { type: 'check', player: seat } : { type: 'call', player: seat };
}

function play(players: Player[], first: number, personaAt: number) {
  let s = newGame(players.map((p, i) => `${p}${i}`), undefined, first);
  const personas = players.map((_, i) => PERSONA_IDS[(personaAt + i * 3) % PERSONA_IDS.length]);
  let rounds = 0;
  for (let step = 0; step < 3000 && s.phase !== 'gameOver'; step++) {
    if (s.phase === 'roundEnd') { s = apply(s, { type: 'next' }); rounds += 1; continue; }
    const seat = s.phase === 'place' ? s.order[s.placeIdx] : s.bet!.toAct;
    const who = players[seat];
    s = apply(s, who === 'random' ? randomMove(s, seat) : chooseGsbAction(s, seat, who, personas[seat], rand));
  }
  return { s, rounds };
}

function duel(a: Player, b: Player) {
  let score = 0, rounds = 0;
  const reasons: Record<string, number> = {};
  for (let g = 0; g < games; g++) {
    const flip = g % 2 === 1;
    const { s, rounds: r } = play(flip ? [b, a] : [a, b], g % 4 < 2 ? 0 : 1, g);
    const seatA = flip ? 1 : 0;
    const w = s.winners ?? [];
    score += w.includes(seatA) ? 1 / w.length : 0;
    rounds += r;
    reasons[s.endReason ?? '?'] = (reasons[s.endReason ?? '?'] ?? 0) + 1;
  }
  console.log(`${a} vs ${b}: ${(100 * score / games).toFixed(1)}% over ${games} (avg ${(rounds / games).toFixed(1)} rounds) ends ${JSON.stringify(reasons)}`);
}

duel('hard', 'normal');
duel('normal', 'random');
duel('hard', 'random');
duel('hard', 'hard');

const share: Record<string, number> = { hard: 0, normal: 0, random: 0 };
for (let g = 0; g < games; g++) {
  const order: Player[] = (['hard', 'normal', 'random'] as Player[]).sort(() => rand() - 0.5);
  const { s } = play(order, g % 3, g);
  const w = s.winners ?? [];
  for (const seat of w) share[order[seat]] += 1 / w.length;
}
console.log(`3-player table, first place share: ${Object.entries(share).map(([k, v]) => `${k} ${(100 * v / games).toFixed(1)}%`).join(' · ')}`);
