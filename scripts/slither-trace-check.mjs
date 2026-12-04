// Checks for the 대항전 board-without-answer and the 'trace' rule (supabase/functions/slither-finish), on generated boards only.
//   node scripts/slither-trace-check.mjs
// 1. meetsClues (numbers + one loop) agrees with isSolved (the answer) on every board state of many random plays.
// 2. A clear drawn around the loop edge after edge, fast, with no ✕, is flagged 'trace' on a region run and only signalled elsewhere.
// 3. The same lines drawn scattered over the board, or with ✕ placed, are not flagged; the whole loop in order is, at any pace.
// 4. 'pace' end_gap: a long gap before the finish is not held against a run whose last move completes the loop (12/04),
//    and still is when the board was already solved before the last move.
import { checkRun } from '../supabase/functions/slither-finish/replay.ts';
import { generatePuzzle, isSolved, loopOrder, meetsClues } from '../supabase/functions/slither-finish/slitherlink.ts';

let fails = 0;
const ok = (cond, what) => { if (!cond) { fails++; console.log('FAIL', what); } };
const rand = (() => { let s = 7; return () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648); })();

// 1. random plays: lines and ✕ on random edges, then the answer filled in; both checks after every change
let states = 0;
for (const dots of [6, 9, 11, 12, 13]) {
  for (let k = 0; k < (dots > 11 ? 2 : 6); k++) {
    const p = generatePuzzle(dots, 1000 + dots * 31 + k);
    const marks = new Array(p.solution.length).fill(0);
    const touch = (e, v) => { marks[e] = v; states++; ok(isSolved(p, marks) === meetsClues(p, marks), `meetsClues dots ${dots} board ${k}`); };
    for (let i = 0; i < 200; i++) touch(Math.floor(rand() * marks.length), [0, 1, 2][Math.floor(rand() * 3)]);
    p.solution.forEach((on, e) => { if (on) touch(e, 1); });
    p.solution.forEach((on, e) => { if (!on && marks[e] === 1) touch(e, 0); });
    ok(meetsClues(p, marks), `solved board is seen as solved (dots ${dots})`);
  }
}

// 2–3. runs on one region-size board (11 dots): `order` of the loop's edges, one tap per edge about `gap` ms apart (uneven, as a hand)
const dots = 11, seed = 4242;
const p = generatePuzzle(dots, seed);
const loop = loopOrder(p);
const run = (order, { first = 6000, gap = 500, marks = 0 } = {}) => {
  const steps = [];
  let t = first;
  const next = () => Math.round(gap * (0.4 + rand() * 1.4));
  for (let i = 0; i < marks; i++) { const e = p.solution.indexOf(0, i * 3); steps.push({ c: [[e, 2]], t }); t += next(); }
  for (const e of order) { steps.push({ c: [[e, 1]], t }); t += next(); }
  return steps;
};
const took = (steps) => steps[steps.length - 1].t + 1500;
const traced = run(loop);
const region = checkRun(dots, seed, traced, took(traced), took(traced), { trace: true });
ok(region.cleared && region.flag === 'trace', `traced region run flagged (flag ${region.flag}, adj ${region.signals.adjShare})`);
const beat = checkRun(dots, seed, traced, took(traced), took(traced));
ok(beat.cleared && beat.flag === null && beat.signals.suspects.includes('trace'), 'traced new/beat run: signal only');
const scattered = [...loop].sort(() => rand() - 0.5);
const s1 = run(scattered);
ok(checkRun(dots, seed, s1, took(s1), took(s1), { trace: true }).flag === null, 'scattered lines not flagged');
const s2 = run(loop, { marks: 5 });
ok(checkRun(dots, seed, s2, took(s2), took(s2), { trace: true }).flag === null, 'with ✕ marks not flagged');
const s3 = run(loop, { first: 40_000 });
ok(checkRun(dots, seed, s3, took(s3), took(s3), { trace: true }).flag === 'trace', 'whole loop in order after a long first look: still flagged (c)');
const s4 = run(loop, { gap: 2500 });
ok(checkRun(dots, seed, s4, took(s4), took(s4), { trace: true }).flag === 'trace', 'whole loop in order, slowly: still flagged (c)');
const s5 = run(scattered, { first: 40_000, gap: 2500 });
ok(checkRun(dots, seed, s5, took(s5), took(s5), { trace: true }).flag === null, 'scattered, slow, long first look not flagged');

// 4. end_gap: the server's clock ran on 20 minutes past the last move (phone asleep, no pause reached it)
const s6 = run(scattered, { marks: 40 });
const late = s6[s6.length - 1].t + 20 * 60_000;
const c6 = checkRun(dots, seed, s6, late, late);
ok(c6.cleared && c6.flag === null && c6.signals.pace.endOk, `late finish, last move completes the loop: not flagged (flag ${c6.flag})`);
const after = [...s6, { c: [[p.solution.indexOf(0), 2]], t: s6[s6.length - 1].t + 800 }];
const c7 = checkRun(dots, seed, after, late, late);
ok(c7.cleared && c7.flag === 'pace' && c7.signals.pace.why === 'end_gap' && !c7.signals.pace.endOk, `late finish after a move past the answer: still end_gap (flag ${c7.flag})`);
const c8 = checkRun(dots, seed, s6, took(s6), took(s6));
ok(c8.cleared && c8.flag === null && c8.signals.pace.endOk, 'on-time finish unchanged');

console.log(`${states} board states compared; ${fails ? `${fails} FAILED` : 'all checks passed'}`);
process.exit(fails ? 1 : 0);
