// AI self-play for 3층 오목: `npx tsx scripts/three-story-omok/sim.ts [games=40] [a=hard] [b=normal]`
// Plays single rounds between two levels (alternating who goes first) and reports wins, draws by the action limit,
// round length, how often a round is still going at 80/120 actions, and the slowest AI decision.
import { type TsoSeat, newRound, play, turnOf, legalActions } from '../../src/lib/threeStoryOmok';
import { type TsoLevel, chooseTsoAction } from '../../src/lib/threeStoryOmokAi';

export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 0x100000000; };
}

export function playOne(levels: [TsoLevel, TsoLevel], first: TsoSeat, seed: number) {
  const r = rng(seed);
  let g = newRound(first);
  let slowest = 0;
  let total = 0, n = 0;
  while (!g.ending) {
    const s = turnOf(g);
    const t0 = performance.now();
    const a = chooseTsoAction(g, levels[s], r) ?? legalActions(g)[0];
    const dt = performance.now() - t0;
    slowest = Math.max(slowest, dt); total += dt; n += 1;
    g = play(g, a)!;
  }
  return { g, slowest, avg: total / n };
}

const isMain = process.argv[1]?.endsWith('sim.ts');
if (isMain) {
  const games = Number(process.argv[2] ?? 40);
  const a = (process.argv[3] ?? 'hard') as TsoLevel;
  const b = (process.argv[4] ?? 'normal') as TsoLevel;
  const res = { a: 0, b: 0, draw: 0, firstWins: 0, decided: 0 };
  const kinds: Record<string, number> = {};
  const plies: number[] = [];
  let slow = 0, avg = 0;
  for (let i = 0; i < games; i++) {
    const first = (i % 2) as TsoSeat; // seat 0 = level a
    const { g, slowest, avg: av } = playOne([a, b], first, 1000 + i);
    slow = Math.max(slow, slowest); avg += av / games;
    kinds[g.ending!] = (kinds[g.ending!] ?? 0) + 1;
    plies.push(g.ply);
    if (g.winner === null) res.draw++; else { res.decided++; if (g.winner === 0) res.a++; else res.b++; if (g.winner === g.first) res.firstWins++; }
  }
  plies.sort((x, y) => x - y);
  const at = (q: number) => plies[Math.floor(q * (plies.length - 1))];
  console.log(`${a} vs ${b}, ${games} rounds: ${a} ${res.a} · ${b} ${res.b} · draws ${res.draw}`);
  console.log(`first player won ${res.firstWins}/${res.decided} decided rounds`);
  console.log('endings', kinds);
  console.log(`actions per round: median ${at(0.5)}, p90 ${at(0.9)}, max ${plies[plies.length - 1]}; ≥80: ${plies.filter((p) => p >= 80).length}, ≥120: ${plies.filter((p) => p >= 120).length}`);
  console.log(`AI time per decision: avg ${avg.toFixed(1)} ms, slowest ${slow.toFixed(0)} ms`);
}
