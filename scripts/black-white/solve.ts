// Works out the 어려움 plan of 흑과 백 (public/ai/black-white-v1.bin) from the rules alone — no player data:
//   npx tsx scripts/black-white/solve.ts [seconds=240] [out=public/ai/black-white-v1.bin] [seed=1]
//
// Counterfactual regret minimisation by self-play over the spots of src/lib/blackWhitePlan.ts. Each pass, one side
// tries several of its tiles at every spot it meets while the other side plays one sampled tile; tiles that would
// have done better gain weight. The average of all the play so far tends to the mix that nobody can read or beat in
// the long run. Spots that together make up the rarest 1 % of play in a round are left out (the game then falls back
// to the simulating AI). About 100 MB of memory, one CPU.
import { writeFileSync } from 'node:fs';
import { BW_EST, type BwRole, bwSpot, encodeBwPlan } from '../../src/lib/blackWhitePlan';

const [secArg = '240', out = 'public/ai/black-white-v1.bin', seedArg = '1'] = process.argv.slice(2);
/** Own tiles tried at each spot. */
const TRY = 3;
const COVER = 0.99;

const est = BW_EST.map((c) => c.map((r) => Int32Array.from(r)));
const slotOf = new Int32Array(1 << 22);
let slots = 1, cap = 200_000;
let regret = new Float32Array(cap * 9), sum = new Float32Array(cap * 9);
let state = Number(seedArg) * 7919 + 13;
const rand = () => {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const slot = (key: number) => {
  let s = slotOf[key];
  if (!s) {
    s = slots; slots += 1;
    if (s >= cap) { cap *= 2; const a = new Float32Array(cap * 9); a.set(regret); regret = a; const b = new Float32Array(cap * 9); b.set(sum); sum = b; }
    slotOf[key] = s;
  }
  return s * 9;
};
const mixes = Array.from({ length: 20 }, () => new Float64Array(9)), values = Array.from({ length: 20 }, () => new Float64Array(9));
let learner = 0, weight = 1;

/** Value of the position for the learner (+1 win, 0 draw, −1 loss). `lead` −1 while the leader is to play. */
function walk(h0: number, h1: number, diff: number, round: number, leader: number, black0: number, white0: number, black1: number, white1: number, left0: number, left1: number, lead: number, depth: number): number {
  if (lead < 0 && (round >= 9 || Math.abs(diff) > 9 - round)) return learner === 0 ? Math.sign(diff) : -Math.sign(diff);
  const p = lead < 0 ? leader : 1 - leader;
  const hand = p === 0 ? h0 : h1;
  const play = (tile: number): number => {
    if (lead < 0) return walk(h0, h1, diff, round, leader, black0, white0, black1, white1, left0, left1, tile, depth + 1);
    const t0 = p === 0 ? tile : lead, t1 = p === 0 ? lead : tile;
    const w = t0 === t1 ? 2 : t0 > t1 ? 0 : 1;
    const e0 = est[t1 & 1][w === 2 ? 2 : w === 0 ? 1 : 0][t0], e1 = est[t0 & 1][w === 2 ? 2 : w === 1 ? 1 : 0][t1];
    return walk(h0 & ~(1 << t0), h1 & ~(1 << t1), diff + (w === 0 ? 1 : w === 1 ? -1 : 0), round + 1, w === 2 ? leader : w,
      black0 + (t1 & 1 ? 0 : e0), white0 + (t1 & 1 ? e0 : 0), black1 + (t0 & 1 ? 0 : e1), white1 + (t0 & 1 ? e1 : 0), left0 - (t0 & 1 ? 0 : 1), left1 - (t1 & 1 ? 0 : 1), -1, depth + 1);
  };
  if ((hand & (hand - 1)) === 0) return play(31 - Math.clz32(hand));
  const s = slot(bwSpot(hand, p === 0 ? left1 : left0, p === 0 ? diff : -diff, (lead < 0 ? 0 : 1 + (lead & 1)) as BwRole, p === 0 ? black0 : black1, p === 0 ? white0 : white1, round));
  const mix = mixes[depth];
  let total = 0;
  for (let i = 0; i < 9; i += 1) if ((hand >> i) & 1 && regret[s + i] > 0) total += regret[s + i];
  for (let i = 0; i < 9; i += 1) mix[i] = (hand >> i) & 1 ? (total > 0 ? Math.max(0, regret[s + i]) / total : 1 / (9 - round)) : 0;
  if (p !== learner) {
    let r = rand(), pick = -1;
    for (let i = 0; i < 9; i += 1) if ((hand >> i) & 1) { sum[s + i] += weight * mix[i]; if (r > 0) { pick = i; r -= mix[i]; } }
    return play(pick);
  }
  let tried = hand;
  for (let count = 9 - round; count > TRY;) { const i = (rand() * 9) | 0; if ((tried >> i) & 1) { tried &= ~(1 << i); count -= 1; } }
  const v = values[depth];
  let mean = 0, share = 0;
  for (let i = 0; i < 9; i += 1) if ((tried >> i) & 1) { v[i] = play(i); mean += mix[i] * v[i]; share += mix[i]; }
  if (share < 1e-9) { mean = 0; share = 0; for (let i = 0; i < 9; i += 1) if ((tried >> i) & 1) { mean += v[i]; share += 1; } }
  mean /= share;
  for (let i = 0; i < 9; i += 1) if ((tried >> i) & 1) regret[s + i] = Math.max(0, regret[s + i] + weight * (v[i] - mean));
  return mean;
}

const start = Date.now();
let passes = 0;
while (Date.now() - start < Number(secArg) * 1000) {
  passes += 1; weight = passes / 1000; learner = passes & 1;
  walk(511, 511, 0, 0, (passes >> 1) & 1, 0, 0, 0, 0, 5, 5, -1, 0);
}

const byRound: { key: number; weights: number[]; reach: number }[][] = Array.from({ length: 9 }, () => []);
for (let key = 0; key < slotOf.length; key += 1) {
  if (!slotOf[key]) continue;
  const s = slotOf[key] * 9;
  const weights = Array.from({ length: 9 }, (_, i) => sum[s + i]);
  const reach = weights.reduce((a, b) => a + b, 0);
  if (reach > 0) byRound[9 - [...(key & 511).toString(2)].filter((c) => c === '1').length].push({ key, weights, reach });
}
const kept = byRound.flatMap((list) => {
  const all = list.reduce((a, x) => a + x.reach, 0);
  let seen = 0;
  return list.sort((a, b) => b.reach - a.reach).filter((x) => { const keep = seen < COVER * all; seen += x.reach; return keep; });
});
const bytes = encodeBwPlan(kept);
writeFileSync(out, bytes);
console.log(`${passes} passes in ${((Date.now() - start) / 1000).toFixed(0)}s · ${slots - 1} spots, ${kept.length} kept · ${bytes.length} bytes → ${out}`);
