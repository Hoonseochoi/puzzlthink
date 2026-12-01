// Where the chips go between two AIs: `npx tsx scripts/choice-holdem/diag.ts sem bangul [matches=200]`
import { type ChSeat, chOver, chStep, chView, newChoiceHoldem, rngStep } from '../../src/lib/choiceHoldem';
import { type ChPersonaId, chAiDecide } from '../../src/lib/choiceHoldemAi';

const [a, b] = [process.argv[2] as ChPersonaId, process.argv[3] as ChPersonaId];
const N = Number(process.argv[4]) || 200;
const flow: Record<string, number> = {};
const add = (k: string, n: number) => { flow[k] = (flow[k] ?? 0) + n; };
let wins = 0;
for (let i = 0; i < N; i += 1) {
  let s = newChoiceHoldem(9000 + i, (i % 2) as ChSeat);
  let rs = i * 7919;
  const rand = () => { const [x, n] = rngStep(rs); rs = n; return x; };
  while (!chOver(s)) {
    if (s.phase === 'showdown' || s.phase === 'folded') { s = chStep(s, 0, { t: 'next' })!; continue; }
    const seat = s.toAct!;
    s = chStep(s, seat, chAiDecide(chView(s, seat), seat === 0 ? a : b, rand).action)!;
  }
  if (s.winner === 0) wins += 1;
  for (const r of s.log) {
    // Net chips for seat 0 this round (pot won minus what it put in; carried pots counted when won).
    const put0 = r.events.reduce((x, e) => x + (e.t === 'bet' && e.seat === 0 ? e.amount : 0), 0) + r.ante;
    const put1 = r.events.reduce((x, e) => x + (e.t === 'bet' && e.seat === 1 ? e.amount : 0), 0) + r.ante;
    const net = r.winner === 0 ? r.pot - put0 : r.winner === 1 ? -put0 : 0;
    const street = r.events.some((e) => e.t === 'take') ? 2 : 1;
    const key = r.end === 'fold' ? `fold s${street} by ${r.folder === 0 ? a : b}` : r.end === 'carry' ? 'carry' : `show`;
    add(`${key} n`, 1); add(`${key} net(${a})`, net);
    add(`${r.first === 0 ? a : b} is 선 net(${a})`, net);
    void put1;
  }
}
console.log(`${a} vs ${b}: ${a} wins ${wins}/${N}`);
for (const k of Object.keys(flow).sort()) console.log(k.padEnd(34), flow[k]);
