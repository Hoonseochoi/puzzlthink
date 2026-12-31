// The 어려움 bidder for the 시간 경매 AI match (src/lib/timeAuctionRoom.ts, solo only; rooms keep chooseTaBid).
//
// Every auction it plans the whole rest of the match: which pieces to go for and how to split its remaining time
// over them. It imagines many ways the other seats might spend the time they could still have, tries its own plans
// against all of them, and picks among the good ones at random (its personality leans that pick), so the same spot
// is not answered with the same hold twice. Then it plans again at the next auction with what the table showed.
//
// It knows only what a player at the table can know (TaAiView): its own time, the public log and scores. It never
// sees who is pressing, anyone else's time or losing bids, and it does not know (or care) which seats are people:
// every seat is imagined the same way and each AI plays for its own first place.
import { type TaFormatId, TA_UNIT, taLotValue } from './timeAuction';
import { type TaAiView, type TaMind, type TaStyle, taStyleNow, taUpperBanks } from './timeAuctionAi';

/** Tuning knobs (exported for scripts/time-auction/sim.ts). */
export const TA_PLAN = { plans: 44, worlds: 90, temp: 0.035, lean: 0.035 };

/** How many of an 어려움 AI match's seats plan ahead (the rest bid auction by auction), drawn for each match. */
export const TA_PLANNERS: Record<TaFormatId, [number, number]> = { quick: [1, 2], standard: [2, 3], broadcast: [2, 3] };

type Rand = () => number;

/** Which of the AI seats plan ahead this match: any of them, whatever their personality. */
export function pickTaPlanners(aiSeats: number[], format: TaFormatId, rand: Rand = Math.random): number[] {
  const [lo, hi] = TA_PLANNERS[format];
  const pool = [...aiSeats];
  const out: number[] = [];
  for (let k = lo + Math.floor(rand() * (hi - lo + 1)); k > 0 && pool.length; k -= 1) out.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  return out;
}

const gauss = (rand: Rand) => rand() + rand() + rand() + rand() - 2; // about N(0, 0.58)

/**
 * One way to spend `bank` over the pieces `values` (from this auction on): a few targets, the time split over them
 * by value with some unevenness, and now and then a small extra hold elsewhere. Writes ms per auction into `out`.
 */
function drawPlan(out: Float64Array, at: number, values: number[], bank: number, need: number, rand: Rand) {
  const n = values.length;
  for (let i = 0; i < n; i += 1) out[at + i] = 0;
  if (bank < TA_UNIT) return;
  // How many points to aim for: what it still needs, sometimes one more.
  let goal = Math.max(1, need) + (rand() < 0.35 ? 1 : 0);
  const sharp = rand() * 1.6; // how much it prefers the big pieces
  let sum = 0;
  for (let k = 0; k < n && goal > 0; k += 1) {
    let total = 0;
    for (let i = 0; i < n; i += 1) if (!out[at + i]) total += values[i] ** sharp;
    let r = rand() * total;
    let pick = -1;
    for (let i = 0; i < n; i += 1) if (!out[at + i]) { pick = i; r -= values[i] ** sharp; if (r <= 0) break; }
    if (pick < 0) break;
    const w = values[pick] * Math.exp(0.55 * gauss(rand));
    out[at + pick] = w; sum += w; goal -= values[pick];
  }
  const spend = bank * (rand() < 0.7 ? 1 : 0.75 + 0.25 * rand());
  for (let i = 0; i < n; i += 1) out[at + i] = Math.floor((out[at + i] / sum) * spend / TA_UNIT) * TA_UNIT;
}

/** How well a plan fits a personality, about −1..1 (features of the plan only: when, how many, how big). */
function fit(style: TaStyle, plan: Float64Array, at: number, values: number[], startBank: number, lastPrice: number) {
  const n = values.length;
  let spent = 0, early = 0, big = 0, count = 0;
  for (let i = 0; i < n; i += 1) {
    const x = plan[at + i];
    if (!x) continue;
    spent += x; count += 1; early += x * (n > 1 ? 1 - (2 * i) / (n - 1) : 0); if (values[i] > 1) big += x;
  }
  if (!spent) return 0;
  early /= spent; big = (2 * big) / spent - 1;
  const now = plan[at] / startBank;
  switch (style) {
    case 'rush': return early;
    case 'snipe': return -early;
    case 'watcher': return big;
    case 'even': return Math.min(1, (count - 2) / 2);
    case 'bluff': case 'dumper': return values[0] === 1 && now > 0 ? 1 : 0;
    case 'chaser': return lastPrice > 0 && plan[at] > lastPrice ? 1 : 0;
    case 'steady': return count === 2 || count === 3 ? 0.6 : 0;
    default: return 0;
  }
}

/** How long to hold this auction in ms after the countdown, or null to let go during it. */
export function chooseTaPlanBid(v: TaAiView, mind: TaMind, rand: Rand = Math.random): number | null {
  const bank = Math.floor(v.myBank / TA_UNIT) * TA_UNIT;
  if (bank < TA_UNIT) return null;
  const n = v.rounds - v.round + 1;
  const values = Array.from({ length: n }, (_, i) => taLotValue(v.round + i, v.rounds));
  const pointsLeft = values.reduce((a, b) => a + b, 0);
  const seats = v.inGame.flatMap((on, s) => (on ? [s] : []));
  const score = v.points.map((p, s) => p - v.minus[s]);
  const mine = score[v.seat];
  const rivals = seats.filter((s) => s !== v.seat);
  const upper = taUpperBanks(v);
  const lead = Math.max(...seats.map((s) => score[s]));
  // The score that should be enough to win: the leader's now, or an average share of what is left on top of it.
  const target = Math.max(lead, Math.round((score.reduce((a, b, s) => a + (v.inGame[s] ? b : 0), 0) + pointsLeft) / seats.length) + 2);

  // My plans: drawn like anyone's with different goals, plus the certain one (more than anyone can still have).
  const P = TA_PLAN.plans;
  const plans = new Float64Array(P * n);
  for (let p = 0; p < P; p += 1) drawPlan(plans, p * n, values, bank, target - mine + (p % 3) - 1, rand);
  const top = Math.max(0, ...rivals.map((s) => upper[s]));
  if (top + TA_UNIT <= bank) {
    plans.fill(0, 0, n);
    plans[0] = top + TA_UNIT;
    if (n > 1) plans[n - 1] = bank - plans[0];
  }

  // The other seats, many times over.
  const wins = new Float64Array(P);
  const world = new Float64Array(rivals.length * n);
  const banks = new Float64Array(rivals.length);
  const sc = new Float64Array(rivals.length);
  const left = new Float64Array(rivals.length);
  const hi = new Float64Array(n), hiAt = new Int32Array(n), lo = new Float64Array(n), loAt = new Int32Array(n);
  for (let w = 0; w < TA_PLAN.worlds; w += 1) {
    rivals.forEach((s, j) => {
      // Time it may have lost in auctions it did not win: unknown, so guessed (more often in than out for big pieces).
      let b = upper[s];
      for (const r of v.log) if (r.winner !== s && r.price > 0 && rand() < 0.28) b -= r.price * rand();
      banks[j] = Math.max(0, b);
      drawPlan(world, j * n, values, banks[j], target - score[s], rand);
    });
    for (let i = 0; i < n; i += 1) {
      hi[i] = 0; hiAt[i] = -1; lo[i] = Infinity; loAt[i] = -1;
      for (let j = 0; j < rivals.length; j += 1) {
        const x = world[j * n + i];
        if (x <= 0) continue;
        if (x > hi[i]) { hi[i] = x; hiAt[i] = j; }
        if (x < lo[i]) { lo[i] = x; loAt[i] = j; }
      }
    }
    for (let p = 0; p < P; p += 1) {
      let me = mine, meLeft = bank;
      for (let j = 0; j < rivals.length; j += 1) { sc[j] = score[rivals[j]]; left[j] = banks[j]; for (let i = 0; i < n; i += 1) left[j] -= world[j * n + i]; }
      for (let i = 0; i < n; i += 1) {
        const x = plans[p * n + i];
        meLeft -= x;
        if (x > hi[i]) me += values[i]; else if (hiAt[i] >= 0 && x !== hi[i]) sc[hiAt[i]] += values[i];
        if (x > 0 && x < lo[i]) { if (hiAt[i] >= 0) me -= 1; } else if (loAt[i] >= 0 && (x > 0 || loAt[i] !== hiAt[i])) sc[loAt[i]] -= 1;
      }
      let best = true;
      for (let j = 0; j < rivals.length; j += 1) if (sc[j] > me || (sc[j] === me && left[j] >= meLeft)) { best = false; break; }
      if (best) wins[p] += 1;
    }
  }

  const style = taStyleNow(mind, (v.round - 1) / Math.max(1, v.rounds - 1));
  const last = v.log[v.log.length - 1];
  const lastPrice = last && last.outcome === 'won' && last.winner !== v.seat ? last.price : 0;
  const rate = Array.from(wins, (x, p) => x / TA_PLAN.worlds + (rand() < mind.chaos ? 0 : TA_PLAN.lean * mind.aggr * fit(style, plans, p * n, values, v.startBank, lastPrice)));
  const max = Math.max(...rate);
  const weight = rate.map((x) => Math.exp((x - max) / TA_PLAN.temp));
  let r = rand() * weight.reduce((a, b) => a + b, 0);
  let pick = 0;
  for (let p = 0; p < P; p += 1) { r -= weight[p]; if (r <= 0) { pick = p; break; } }
  const bid = plans[pick * n];
  // A tenth or so on top: a round split of the time would tie (and void) too often.
  return bid < TA_UNIT ? null : Math.min(bank, bid + rand() * 90);
}
