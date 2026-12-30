// 금은동 AI. Plays from a seat's View only (viewFor): it never sees another seat's pouch or hidden hands.
//
// Every move comes from one estimate, the same for every persona:
//   · the opponent's pouch: 어려움 counts it — the stones shown at showdowns, plus every way the folded rounds'
//     weights could have been made up (oppInventoryDist); 보통 assumes the starting pouch and adds noise.
//   · the hand on the scale: every hand of that weight the pouch allows, people's habit of saving gold, then
//     reweighted by how they bet this round (strong hands raise more; 어려움 learns each opponent's bluff rate from
//     what they showed after raising).
//   · stones are worth what they can still win: a gold is worth a lot while rounds remain and nothing at the end
//     (leftover stones are not chips), so spending follows the rounds left (from the weights everyone has left).
//   · 킬 웨이트: a first player ahead on chips who can put more than a follower's remaining weight + 2 ends the game.
//     Behind on chips, 어려움 keeps enough weight to not be killed.
// A persona (src/lib/aiPersona.ts) only bends that estimate: how much it values gold, its bluff and slow-play rates,
// how big it bets, how willing it is to call, and how long it thinks (its tell).
import { type PersonaId, type Rand, seededRand, smoothedShare, softPick } from './aiPersona';
import {
  type GameState, type GsbAction, type Stones, type View, type Weighted, combosInRange, combosOfWeight, compareHands, handKey,
  oppHandDist, oppInventoryDist, publicRemaining, subStones, viewFor, weightOf,
} from './goldSilverBronze';
import { type Choice, planBet, planStones } from './goldSilverBronzeSolve';

export type GsbLevel = 'normal' | 'hard';

type Knobs = {
  /** × the value of keeping gold (careful > 1, spenders < 1). */
  gold: number;
  /** Bluff rate: bet or raise with a weak hand. */
  bluff: number;
  /** Win chance needed to bet for value. */
  value: number;
  /** How far under the pot odds it still calls. */
  slack: number;
  /** Chance to go all in instead of +6 when strong. */
  shove: number;
  /** Chance to only check a very strong hand first (slow play). */
  slow: number;
  /** First player: bonus for a heavy weight with no gold in it (looks like gold). */
  weightBluff: number;
  /** Softmax temperature when choosing stones (chips of value). */
  temp: number;
  /** + spends gold early, − saves it for the end. */
  tempo: number;
  /** Extra aggression when behind on chips. */
  chase: number;
};
const BASE: Knobs = { gold: 1, bluff: 0.12, value: 0.62, slack: 0.04, shove: 0.25, slow: 0.15, weightBluff: 0, temp: 0.5, tempo: 0, chase: 0 };
export const GSB_KNOBS: Record<PersonaId, Knobs> = {
  calc: { ...BASE, temp: 0.3 },
  aggro: { ...BASE, bluff: 0.22, value: 0.56, slack: 0.08, shove: 0.45, temp: 0.6 },
  careful: { ...BASE, gold: 1.35, bluff: 0.08, value: 0.68, slack: 0.01, shove: 0.12, temp: 0.45 },
  bluffer: { ...BASE, bluff: 0.3, weightBluff: 1.6, temp: 0.6 },
  trap: { ...BASE, slow: 0.6, bluff: 0.1, temp: 0.5 },
  chaser: { ...BASE, chase: 0.18, temp: 0.55 },
  whim: { ...BASE, bluff: 0.18, temp: 1.3, shove: 0.35 },
  grinder: { ...BASE, gold: 1.2, bluff: 0.06, value: 0.66, slack: 0.02, shove: 0.08, temp: 0.45 },
  opener: { ...BASE, tempo: 0.35, shove: 0.4, bluff: 0.15 },
  closer: { ...BASE, tempo: -0.35, bluff: 0.14 },
};

/** How much more likely hands with gold are than the plain count says (people save gold). */
const GOLD_SHY = 0.62;
const AVG_ROUND_WEIGHT = 7;
const G_VALUE = 5.2, S_VALUE = 0.9, B_VALUE = 0.22;

const others = (v: View) => v.players.filter((p) => p.seat !== v.me && !p.out);
const inRoundOthers = (v: View) => others(v).filter((p) => p.inRound && !p.folded);

/** Rounds expected after this one: the lightest pouch at the table runs out first. */
function roundsLeft(v: View, mine: Stones) {
  const least = Math.min(weightOf(mine), ...others(v).map((p) => p.remainingWeight));
  return Math.max(0, least / AVG_ROUND_WEIGHT - 0.5);
}

/** What the stones in a pouch are still worth in chips, with `r` rounds to come. */
function pouchValue(inv: Stones, r: number, k: Knobs, round: number) {
  const tempo = 1 - k.tempo * Math.max(0, 1 - round / 6);
  const usefulGold = Math.min(inv.gold, Math.max(0, r));
  return G_VALUE * k.gold * tempo * usefulGold + S_VALUE * Math.min(inv.silver, 2.5 * r) + B_VALUE * Math.min(inv.bronze, 5 * r);
}

/** Each opponent's bluff rate so far: how often a raise of theirs ended in a lost showdown (어려움 only). */
function bluffRate(v: View, o: number) {
  let raised = 0, weak = 0;
  for (const h of v.history) {
    if (h.outcome !== 'showdown' || !h.hands[o]) continue;
    if (!h.bets.some((b) => b.player === o && (b.type === 'bet' || b.type === 'raise'))) continue;
    raised += 1;
    if (h.winner !== o) weak += 1;
  }
  return smoothedShare(weak, raised, 0.18, 3);
}

/** An opponent's hand on the scale, reweighted by how they bet this round. */
function readHand(v: View, o: number, level: GsbLevel): Weighted<Stones>[] {
  const w = v.players[o].placedWeight;
  if (!w) return [];
  const dist = oppHandDist(v, o, w, level === 'hard', GOLD_SHY);
  const moves = v.betLog.filter((b) => b.player === o);
  if (!moves.length || dist.length < 2) return dist;
  // Strength = where the hand sits among the hands they might have (0 weakest … 1 strongest).
  const sorted = [...dist].sort((a, b) => handKey(a.v) - handKey(b.v));
  let acc = 0;
  const strength = new Map<string, number>();
  for (const e of sorted) { strength.set(`${e.v.gold},${e.v.silver},${e.v.bronze}`, acc + e.p / 2); acc += e.p; }
  const base = level === 'hard' ? bluffRate(v, o) : 0.25;
  const out = dist.map((e) => {
    const s = strength.get(`${e.v.gold},${e.v.silver},${e.v.bronze}`) ?? 0.5;
    let like = 1;
    for (const m of moves) {
      if (m.type === 'bet' || m.type === 'raise') like *= base + (1 - base) * s * s;
      else if (m.type === 'check' || m.type === 'call') like *= 1 - 0.65 * s * s;
    }
    return { v: e.v, p: e.p * like };
  });
  const t = out.reduce((a, b) => a + b.p, 0) || 1;
  return out.map((e) => ({ v: e.v, p: e.p / t }));
}

/** Hands a seat that has not placed yet might put on a scale of weight `lw` (they see the weight, then choose). */
function responseDist(v: View, o: number, lw: number, level: GsbLevel): Weighted<Stones>[] {
  const lo = Math.max(1, lw - v.rules.tolerance), hi = lw + v.rules.tolerance;
  const invs = (level === 'hard' ? oppInventoryDist(v, o) : [{ v: v.rules.startStones, p: 1 }]).sort((a, b) => b.p - a.p).slice(0, 40);
  const acc = new Map<string, Weighted<Stones>>();
  for (const { v: inv, p } of invs) {
    const hands = combosInRange(lo, hi, inv);
    if (!hands.length) continue;
    const ws = hands.map((h) => GOLD_SHY ** h.gold);
    const sum = ws.reduce((a, b) => a + b, 0);
    hands.forEach((h, i) => {
      const key = `${h.gold},${h.silver},${h.bronze}`;
      const e = acc.get(key);
      const add = (p * ws[i]) / sum;
      if (e) e.p += add; else acc.set(key, { v: h, p: add });
    });
  }
  return [...acc.values()];
}

/** Chance to take the pot with `hand` against each opponent's distribution (a tie at the top counts half). */
function winChance(hand: Stones, dists: Weighted<Stones>[][]) {
  let beatAll = 1, notLose = 1;
  for (const d of dists) {
    if (!d.length) continue;
    let beat = 0, tie = 0;
    for (const e of d) { const c = compareHands(hand, e.v); if (c > 0) beat += e.p; else if (c === 0) tie += e.p; }
    beatAll *= beat;
    notLose *= beat + tie;
  }
  return beatAll + (notLose - beatAll) * 0.5;
}

/** Chips ahead of the best other player still in (negative: behind). */
const chipLead = (v: View) => v.players[v.me].chips - Math.max(...others(v).map((p) => p.chips));

/** What a round is worth with win chance `p`: the pot, plus what bets tend to add for the favourite. */
function roundValue(p: number, pot: number, ante: number) {
  const edge = 2 * p - 1;
  return p * pot - ante + 9 * Math.max(0, edge) ** 2 - 2 * Math.max(0, -edge);
}

function choosePlace(v: View, level: GsbLevel, k: Knobs, rand: Rand): Stones {
  const me = v.players[v.me];
  const inv = me.stones ?? v.rules.startStones;
  const leader = v.leader === v.me;
  const [lo, hi] = leader ? [v.rules.leaderMin, v.rules.leaderMax] : (v.followRange ?? [1, 1]);
  const options = combosInRange(lo, hi, inv);
  if (!options.length) return combosInRange(1, 99, inv)[0] ?? { gold: 0, silver: 0, bronze: 1 };
  const lead = chipLead(v);
  const opp = others(v);

  // 킬 웨이트: ahead on chips, put more than a follower can match — the game ends and the chips stand.
  if (leader && lead > 0 && (level === 'hard' || rand() < 0.4)) {
    const kill = options.filter((h) => opp.some((o) => o.remainingWeight < weightOf(h) - v.rules.tolerance))
      .sort((a, b) => a.gold - b.gold || a.silver - b.silver || weightOf(a) - weightOf(b))[0];
    if (kill) return kill;
  }

  const n = v.order.length;
  const pot = v.carry + v.rules.ante * n;
  const r = roundsLeft(v, inv);
  const before = pouchValue(inv, r, k, v.round);
  const placedBefore = v.order.slice(0, v.order.indexOf(v.me)).filter((s) => s !== v.me);
  const fixed = placedBefore.map((s) => readHand(v, s, level));
  const behind = lead < 0;
  const scored = options.map((h) => {
    const w = weightOf(h);
    const lw = leader ? w : (v.players[v.leader].placedWeight ?? w);
    const after = v.order.slice(v.order.indexOf(v.me) + 1).map((s) => responseDist(v, s, lw, level));
    let p = winChance(h, [...fixed, ...after]);
    if (level === 'normal') p = Math.min(1, Math.max(0, p + (rand() - 0.5) * 0.24));
    const left = subStones(inv, h);
    const cost = before - pouchValue(left, Math.max(0, r - 1), k, v.round + 1);
    let s = roundValue(p, pot, v.rules.ante) * (1 + (behind ? k.chase : 0)) - cost;
    // Behind on chips, a pouch under 10 g lets a first player end the game on weight.
    if (level === 'hard' && behind && weightOf(left) < 10 && opp.length) s -= (10 - weightOf(left)) * 0.9;
    if (leader && k.weightBluff && h.gold === 0 && w >= 8) s += k.weightBluff;
    return { v: h, s };
  });
  return softPick(scored, k.temp * (level === 'normal' ? 2.5 : 1), rand);
}

/** The bet: 힛 (bet/raise), 스테이 (check/call) or 다이 (fold). */
function chooseBet(v: View, level: GsbLevel, k: Knobs, rand: Rand): GsbAction {
  const me = v.me;
  const lb = v.legal;
  const hand = v.players[me].placed;
  if (!lb || !hand) return { type: 'check', player: me };
  let p = winChance(hand, inRoundOthers(v).map((o) => readHand(v, o.seat, level)));
  if (level === 'normal') p = Math.min(1, Math.max(0, p + (rand() - 0.5) * 0.24));
  const behind = chipLead(v) < 0;
  const aggro = behind ? k.chase : 0;
  const size = (strong: boolean) => {
    const max = lb.maxAmount;
    if (strong && rand() < k.shove + aggro) return max;
    return Math.min(max, p > 0.8 ? 6 : 3);
  };
  const sure = p > 0.97;
  if (lb.canCheck) {
    if ((lb.canBet && p >= k.value - aggro) || (sure && lb.canBet)) {
      if (p > 0.85 && v.raises === 0 && rand() < k.slow && !sure) return { type: 'check', player: me };
      return { type: 'bet', player: me, amount: Math.max(1, size(p > 0.85)) };
    }
    if (lb.canBet && p < 0.4 && rand() < k.bluff + aggro / 2) return { type: 'bet', player: me, amount: Math.max(1, Math.min(lb.maxAmount, 3)) };
    return { type: 'check', player: me };
  }
  const odds = lb.toCall / (v.pot + lb.toCall);
  if (lb.canRaise && (p >= Math.max(0.75, k.value + 0.12) - aggro || sure)) return { type: 'raise', player: me, amount: Math.max(1, size(true)) };
  if (lb.canRaise && p < 0.3 && rand() < (k.bluff + aggro) * 0.35) return { type: 'raise', player: me, amount: Math.max(1, Math.min(lb.maxAmount, 3)) };
  if (p >= odds - k.slack - aggro / 2) return { type: 'call', player: me };
  return { type: 'fold', player: me };
}

/** Draws from a plan after the persona leans on it (a lean multiplies a choice's chance, it never adds a new one). */
function drawPlan<T>(plan: Choice<T>[], lean: (v: T) => number, rand: Rand): T {
  const w = plan.map((c) => c.p * Math.max(0.05, lean(c.v)));
  let r = rand() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i += 1) { r -= w[i]; if (r <= 0) return plan[i].v; }
  return plan[0].v;
}

/** 어려움 in a match against the AI: the round is worked out (goldSilverBronzeSolve.ts) and the persona leans on the plan. */
function chooseSolved(v: View, k: Knobs, rand: Rand): GsbAction | null {
  if (v.phase === 'place') {
    const plan = planStones(v, rand);
    if (!plan.length) return null;
    return { type: 'place', player: v.me, hand: drawPlan(plan, (h) => (h.gold ? 2 - k.gold : 1) * (k.weightBluff && !h.gold && weightOf(h) >= 8 ? 1.3 : 1), rand) };
  }
  const plan = planBet(v, rand);
  if (!plan.length) return null;
  const bold = 1 + (k.bluff - BASE.bluff) * 1.5 + (chipLead(v) < 0 ? k.chase : 0);
  return drawPlan(plan, (a) => {
    if (a.type === 'bet' || a.type === 'raise') return bold * (a.amount > 6 ? 1 + (k.shove - BASE.shove) * 0.8 : 1);
    if (a.type === 'check') return 1 + (k.slow - BASE.slow) * 0.6;
    return a.type === 'call' ? 1 + (k.slack - BASE.slack) * 2 : 1;
  }, rand);
}

/** The AI's move for `seat` (it must be that seat's turn). `solo`: a match against the AI only, where 어려움 works the round out. */
export function chooseGsbAction(game: GameState, seat: number, level: GsbLevel, persona: PersonaId, rand: Rand = Math.random, solo = false): GsbAction {
  const v = viewFor(game, seat);
  const k = GSB_KNOBS[persona] ?? BASE;
  if (solo && level === 'hard') { const solved = chooseSolved(v, k, rand); if (solved) return solved; }
  if (game.phase === 'place') return { type: 'place', player: seat, hand: choosePlace(v, level, k, rand) };
  return chooseBet(v, level, k, rand);
}

/** A move for a seat whose clock ran out with no AI to play it: the lightest legal hand, a check or a call. */
export function gsbFallback(game: GameState, seat: number): GsbAction {
  if (game.phase === 'place') {
    const v = viewFor(game, seat);
    const inv = game.players[seat].stones;
    const [lo, hi] = seat === game.leader ? [game.rules.leaderMin, game.rules.leaderMax] : (v.followRange ?? [1, 1]);
    const hand = combosInRange(lo, hi, inv).sort((a, b) => weightOf(a) - weightOf(b) || a.gold - b.gold)[0] ?? combosOfWeight(1, inv)[0];
    return { type: 'place', player: seat, hand };
  }
  const lb = viewFor(game, seat).legal;
  return lb?.canCheck ? { type: 'check', player: seat } : { type: 'call', player: seat };
}

/** How sure the AI is of its hand right now (0..1): what its think-time tell reads from. */
export function gsbConfidence(game: GameState, seat: number, level: GsbLevel) {
  const v = viewFor(game, seat);
  const hand = v.players[seat].placed;
  if (game.phase !== 'betting' || !hand) return 0.5;
  return winChance(hand, inRoundOthers(v).map((o) => readHand(v, o.seat, level)));
}

/**
 * Think time before a move, ms: the persona's tell. Some act fast when strong, some pause; the calculator never
 * changes pace. A little noise so one move proves nothing.
 */
export function gsbThinkMs(persona: PersonaId, phase: GameState['phase'], confidence: number, seed: number) {
  const noise = seededRand(seed)() * 380;
  if (phase === 'place') return 900 + noise * 1.6;
  const c = confidence;
  const tell: Record<PersonaId, number> = {
    calc: 900,
    aggro: 450 + 200 * c,
    careful: 1500 - 900 * c, // strong → quick
    bluffer: 600 + 700 * c, // reversed: quick when bluffing
    trap: 700 + 1100 * c, // a long pause before a trap
    chaser: 800,
    whim: 500 + seededRand(seed ^ 77)() * 1200,
    grinder: 1300 - 500 * c,
    opener: 650,
    closer: 1100,
  };
  return Math.round(tell[persona] + noise);
}

/** Public: whether a first player putting `w` ends the game now (some follower cannot reach w − 2). */
export const isKillWeight = (game: GameState, w: number) =>
  game.order.slice(1).some((f) => publicRemaining(game, f) < w - game.rules.tolerance);
