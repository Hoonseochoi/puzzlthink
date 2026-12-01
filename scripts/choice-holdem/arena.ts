// AI-vs-AI arena for 초이스 홀덤: `npx tsx scripts/choice-holdem/arena.ts [matches per pairing=200]`
// Each pairing plays half its matches with either side as the first 선. Prints win rates with a 95% interval:
//   어려움 (each) vs 중간 (each) · 중간 vs random · 어려움 vs random · 어려움 round robin.
import { type ChSeat, chOver, chStep, chView, newChoiceHoldem, rngStep } from '../../src/lib/choiceHoldem';
import { CH_HARD, CH_NORMAL, type ChPersonaId, chAiDecide, chRandomMove } from '../../src/lib/choiceHoldemAi';

const N = Number(process.argv[2]) || 200;
type Player = 'random' | ChPersonaId;

function match(seed: number, a: Player, b: Player, first: ChSeat) {
  const players: [Player, Player] = [a, b];
  let s = newChoiceHoldem(seed, first);
  let rs = (seed * 2654435761) | 0;
  const rand = () => { const [x, n] = rngStep(rs); rs = n; return x; };
  while (!chOver(s)) {
    if (s.phase === 'showdown' || s.phase === 'folded') { s = chStep(s, 0, { t: 'next' })!; continue; }
    const seat = s.toAct!;
    const v = chView(s, seat);
    const who = players[seat];
    const move = who === 'random' ? chRandomMove(v, rand) : chAiDecide(v, who, rand).action;
    s = chStep(s, seat, move) ?? chStep(s, seat, { t: 'call' })!;
  }
  return { winner: s.winner!, rounds: s.round };
}

function pairing(a: Player, b: Player, salt: number) {
  let wins = 0, rounds = 0;
  for (let i = 0; i < N; i += 1) {
    const r = match(salt * 100003 + i, a, b, (i % 2) as ChSeat);
    if (r.winner === 0) wins += 1;
    rounds += r.rounds;
  }
  const p = wins / N;
  const ci = 1.96 * Math.sqrt((p * (1 - p)) / N);
  return { p, ci, rounds: rounds / N };
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const line = (a: Player, b: Player, salt: number) => {
  const r = pairing(a, b, salt);
  console.log(`${a.padEnd(7)} vs ${b.padEnd(7)}  ${pct(r.p).padStart(6)} ± ${pct(r.ci).padStart(5)}   avg ${r.rounds.toFixed(1)} rounds`);
  return r.p;
};

const t0 = Date.now();
let salt = 1;
console.log(`초이스 홀덤 arena — ${N} matches per pairing (win rate of the left player)\n`);
console.log('어려움 vs 중간');
const hvm: number[] = [];
for (const h of CH_HARD) for (const m of CH_NORMAL) hvm.push(line(h, m, salt++));
console.log('\n중간 vs random');
const mvr: number[] = [];
for (const m of CH_NORMAL) mvr.push(line(m, 'random', salt++));
console.log('\n어려움 vs random');
for (const h of CH_HARD) line(h, 'random', salt++);
console.log('\n어려움 round robin');
for (let i = 0; i < CH_HARD.length; i += 1) for (let j = i + 1; j < CH_HARD.length; j += 1) line(CH_HARD[i], CH_HARD[j], salt++);
const avg = (xs: number[]) => xs.reduce((x, y) => x + y, 0) / xs.length;
console.log(`\nsummary: 어려움 beats 중간 ${pct(avg(hvm))} (min ${pct(Math.min(...hvm))}) · 중간 beats random ${pct(avg(mvr))} (min ${pct(Math.min(...mvr))}) · ${((Date.now() - t0) / 1000).toFixed(1)} s`);
