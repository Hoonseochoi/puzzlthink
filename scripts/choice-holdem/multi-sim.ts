// 초이스 홀덤 for 2–4 players: a simulation to judge the multiplayer variant (not the site's engine).
// `npx tsx scripts/choice-holdem/multi-sim.ts <players> <matches> <table> [copies=4] [seed=1]`
//   table: hard | medium | mixed (seat 0 hard, the rest medium) | random1 (seat 0 medium, the rest random)
// Prints one JSON line of counters (run in chunks and add them up with multi-report.ts).
//
// Variant rules simulated:
//  - Deck: 1–5 × copies (4 = the 2-player deck, 20 cards). Each player 20 chips; ante 1, +1 every 10 rounds.
//  - Betting (both streets): clockwise from the 선; call / raise / fold, until every player still in has acted and
//    matched. A round's bets are capped at the smallest stack among players still in (스나이퍼 홀덤's rule: no side pots).
//  - The split: the 선 (or, if the 선 folded, the next player still in) is dealt one card per player still in and lays
//    them out, at least one face up and one face down. The others take one each, clockwise from the 선's left; the 선
//    keeps the last. With two players this is the 2-player rule exactly.
//  - Showdown: best hand wins; a tie for the top carries the whole pot (선 stays, no ante), as in 2 players.
//  - Elimination: a player who cannot pay the ante is out; the last one in wins.
import { CH_CATS, type ChCat, chHand } from '../../src/lib/choiceHoldem';

const N = Number(process.argv[2]) || 3;
const MATCHES = Number(process.argv[3]) || 50;
const TABLE = (process.argv[4] ?? 'hard') as 'hard' | 'medium' | 'mixed' | 'random1';
const COPIES = Number(process.argv[5]) || 4;
let seed = Number(process.argv[6]) || 1;
const rand = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
const shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
type Kind = 'hard' | 'medium' | 'random';
const kindOf = (s: number): Kind => TABLE === 'hard' ? 'hard' : TABLE === 'medium' ? 'medium' : TABLE === 'mixed' ? (s === 0 ? 'hard' : 'medium') : (s === 0 ? 'medium' : 'random');
const ante = (round: number) => 1 + Math.floor((round - 1) / 10);
const score = (priv: number[], shared: number[]) => chHand(priv, shared).score;
const catOf = (priv: number[], shared: number[]): ChCat => chHand(priv, shared).cat;

// counters
const C = {
  players: N, copies: COPIES, table: TABLE, matches: 0, rounds: 0, roundsByFold: 0, folds: 0, foldChances: 0, showdowns: 0, carries: 0,
  showCats: Object.fromEntries(CH_CATS.map((c) => [c, 0])) as Record<string, number>,
  winCats: Object.fromEntries(CH_CATS.map((c) => [c, 0])) as Record<string, number>,
  closeShows: 0, decisive: 0, decisiveChecked: 0,
  cutterPots: 0, cutterRounds: 0, // the 선's share of decided pots
  seatWins: Array(N).fill(0), firstSeatWins: Array(N).fill(0), // match wins by seat / by seat relative to the first 선
  allInRounds: 0, potTotal: 0, bigRaises: 0,
};

type P = { chips: number; bet: number; folded: boolean; out: boolean; priv: number[]; acted: boolean };

// ── estimates ────────────────────────────────────────────────────────────────────────────────────────────────
/** Monte Carlo share of the pot for `me`, given what it can see: its cards, the shared, and the known cards of others. */
function equity(me: number, ps: P[], shared: number[], known: Map<number, number[]>, unseenPool: number[], toCome: number, samples = 160): number {
  const opps = ps.map((p, i) => i).filter((i) => i !== me && !ps[i].folded && !ps[i].out);
  if (!opps.length) return 1;
  let total = 0;
  for (let k = 0; k < samples; k += 1) {
    const pool = shuffle([...unseenPool]);
    const mine = [...ps[me].priv];
    while (mine.length < 2) mine.push(pool.pop()!);
    const mineScore = score(mine, shared);
    let best = -1, tieN = 0, beatMe = false;
    for (const o of opps) {
      const cards = [...(known.get(o) ?? [])];
      while (cards.length < 2) cards.push(pool.pop()!);
      const sc = score(cards, shared);
      if (sc > mineScore) { beatMe = true; break; }
      if (sc === mineScore) tieN += 1;
      best = Math.max(best, sc);
    }
    if (!beatMe) total += tieN ? 0.5 : 1; // a tied top carries the pot: worth about half
  }
  void toCome;
  return total / samples;
}

/** Every card a seat has not seen (as numbers). */
function unseenFor(seen: number[]) {
  const c = [0, COPIES, COPIES, COPIES, COPIES, COPIES];
  for (const v of seen) c[v] -= 1;
  const out: number[] = [];
  for (let v = 1; v <= 5; v += 1) for (let k = 0; k < c[v]; k += 1) out.push(v);
  return out;
}

// ── a round ──────────────────────────────────────────────────────────────────────────────────────────────────
function playMatch(firstSeat: number) {
  const ps: P[] = Array.from({ length: N }, () => ({ chips: 20, bet: 0, folded: false, out: false, priv: [], acted: false }));
  let first = firstSeat, carry = 0, round = 0, carried = false;
  const order = (from: number) => Array.from({ length: N }, (_, k) => (from + k) % N);
  while (ps.filter((p) => !p.out).length > 1 && round < 200) {
    round += 1;
    const a = carried ? 0 : ante(round);
    for (const s of order(first)) if (!ps[s].out && ps[s].chips < a) ps[s].out = true;
    const live = order(first).filter((s) => !ps[s].out);
    if (live.length < 2) break;
    if (ps[first].out) first = live[0];
    for (const p of ps) { p.bet = 0; p.folded = p.out; p.priv = []; p.acted = false; }
    for (const s of live) { ps[s].chips -= a; ps[s].bet = a; }
    const deck = shuffle(Array.from({ length: 5 * COPIES }, (_, i) => (i % 5) + 1));
    for (const s of live) ps[s].priv.push(deck.pop()!);
    const shared = [deck.pop()!, deck.pop()!, deck.pop()!];
    const publicUp: { seat: number; v: number }[] = [];
    C.rounds += 1;
    const inHand = () => order(first).filter((s) => !ps[s].folded);
    const cap = () => Math.min(...inHand().map((s) => ps[s].chips + ps[s].bet));

    const betStreet = (street: 1 | 2): boolean => {
      for (const s of inHand()) ps[s].acted = false;
      let raises = 0;
      let guard = 0;
      while (guard++ < 60) {
        const still = inHand();
        if (still.length < 2) return true;
        const top = Math.max(...still.map((s) => ps[s].bet));
        if (still.every((s) => ps[s].acted && ps[s].bet === top)) return false;
        if (still.some((s) => ps[s].chips === 0) && still.every((s) => ps[s].bet === top || ps[s].chips === 0)) return false;
        // next to act: first in order (from the 선) who has not acted or has not matched
        const s = order(first).find((x) => !ps[x].folded && (!ps[x].acted || ps[x].bet < top) && ps[x].chips > 0) ?? null;
        if (s === null) return false;
        const p = ps[s];
        const toCall = Math.min(top - p.bet, p.chips);
        const pot = carry + ps.reduce((x, q) => x + q.bet, 0);
        const c = cap();
        const kind = kindOf(s);
        // what s can see
        const seen = [...shared, ...p.priv, ...publicUp.filter((u) => u.seat !== s).map((u) => u.v)];
        const knownForS = new Map<number, number[]>();
        for (const u of publicUp) if (u.seat !== s) knownForS.set(u.seat, [...(knownForS.get(u.seat) ?? []), u.v]);
        let action: 'fold' | 'call' | number = 'call';
        if (kind === 'random') {
          const r = rand();
          action = toCall > 0 && r < 0.25 ? 'fold' : r > 0.75 && c > top ? top + 1 + Math.floor(rand() * (c - top)) : 'call';
        } else {
          const e = equity(s, ps, shared, knownForS, unseenFor(seen), street === 1 ? 1 : 0, kind === 'hard' ? 160 : 80) + (kind === 'medium' ? (rand() - 0.5) * 0.16 : 0);
          const opps = still.length - 1;
          const fair = 1 / still.length;
          const po = toCall > 0 ? toCall / (pot + toCall) : 0;
          if (toCall > 0 && e < po + (kind === 'medium' ? 0.06 : 0.0)) action = 'fold';
          // raise for value: clearly above a fair share; hard also bluffs a little, more heads-up
          const valueLine = fair + (kind === 'hard' ? 0.22 : 0.3) + 0.06 * raises + (street === 1 ? 0.04 : 0);
          const bluff = kind === 'hard' && raises === 0 && rand() < (opps === 1 ? 0.12 : 0.05);
          if (c > top && raises < 3 && (e > valueLine || bluff)) {
            const size = Math.max(1, Math.round((pot + toCall) * (e > 0.8 ? 1 : 0.6)));
            action = Math.min(c, top + size);
          }
        }
        if (action === 'fold' && toCall === 0) action = 'call';
        if (action === 'fold') {
          p.folded = true; C.folds += 1;
        } else if (action === 'call') {
          p.chips -= toCall; p.bet += toCall; p.acted = true;
        } else {
          const to = Math.min(action, p.chips + p.bet);
          if (to - top >= pot * 0.8) C.bigRaises += 1;
          p.chips -= to - p.bet; p.bet = to; p.acted = true; raises += 1;
          for (const o of inHand()) if (o !== s) ps[o].acted = false;
        }
        C.foldChances += toCall > 0 ? 1 : 0;
      }
      return inHand().length < 2;
    };

    const finish = (winners: number[], decidedByFold: boolean) => {
      const pot = carry + ps.reduce((x, q) => x + q.bet, 0);
      C.potTotal += pot;
      for (const p of ps) p.bet = 0;
      if (winners.length === 1) { ps[winners[0]].chips += pot; carry = 0; carried = false; if (decidedByFold) C.roundsByFold += 1; C.cutterRounds += 1; if (winners[0] === first) C.cutterPots += 1; }
      else { carry = pot; carried = true; C.carries += 1; }
      if (!carried) { const nextLive = order(first).slice(1).find((s) => !ps[s].out && ps[s].chips >= ante(round + 1)); first = nextLive ?? first; }
    };

    if (inHand().some((s) => ps[s].chips === 0)) C.allInRounds += 1;
    if (betStreet(1)) { finish(inHand(), true); continue; }

    // the split
    const takers = inHand();
    const cutter = takers[0];
    const k = takers.length;
    const split = Array.from({ length: k }, () => deck.pop()!);
    const kindC = kindOf(cutter);
    // mask: true = face up
    let mask: boolean[];
    const masks: boolean[][] = [];
    for (let m = 1; m < (1 << k) - 1; m += 1) masks.push(Array.from({ length: k }, (_, i) => !!(m & (1 << i))));
    const pickOrder = [...takers.slice(1), cutter];
    // A picker's choice: up cards known, down cards guessed; hard compares expected equity, medium the pair heuristic.
    const choose = (s: number, avail: number[], up: boolean[], seenBy: number[]) => {
      const kind = kindOf(s);
      if (kind === 'random') return Math.floor(rand() * avail.length);
      if (kind === 'medium') {
        const pairIdx = avail.findIndex((_, i) => up[i] && (ps[s].priv.includes(split[avail[i]]) || shared.includes(split[avail[i]])));
        return pairIdx >= 0 ? pairIdx : Math.floor(rand() * avail.length);
      }
      const unseen = unseenFor(seenBy);
      let best = 0, bestV = -1;
      avail.forEach((ci, i) => {
        let v: number;
        if (up[i]) v = score([ps[s].priv[0], split[ci]], shared);
        else { v = 0; for (const x of unseen) v += score([ps[s].priv[0], x], shared); v /= unseen.length; }
        if (v > bestV) { bestV = v; best = i; }
      });
      return best;
    };
    const simulatePicks = (m: boolean[], privOf: (s: number) => number) => {
      // returns the card index each taker ends with
      let avail = split.map((_, i) => i);
      const got = new Map<number, number>();
      for (const s of pickOrder) {
        if (s === cutter) { got.set(s, avail[0]); break; }
        const up = avail.map((ci) => m[ci]);
        const seenBy = [...shared, privOf(s), ...avail.filter((ci) => m[ci]).map((ci) => split[ci])];
        const saved = ps[s].priv[0]; ps[s].priv[0] = privOf(s);
        const i = choose(s, avail, up, seenBy);
        ps[s].priv[0] = saved;
        got.set(s, avail[i]);
        avail = avail.filter((_, j) => j !== i);
      }
      return got;
    };
    if (kindC === 'hard') {
      let bestM = masks[0], bestV = -1;
      const cutterSeen = [...shared, ps[cutter].priv[0], ...split];
      for (const m of masks) {
        let v = 0;
        const S = 24;
        for (let t = 0; t < S; t += 1) {
          const pool = shuffle(unseenFor(cutterSeen));
          const privs = new Map<number, number>();
          for (const s of takers) if (s !== cutter) privs.set(s, pool.pop()!);
          const got = simulatePicks(m, (s) => (s === cutter ? ps[cutter].priv[0] : privs.get(s)!));
          const my = score([ps[cutter].priv[0], split[got.get(cutter)!]], shared);
          let beat = false, tie = false;
          for (const s of takers) if (s !== cutter) { const sc = score([privs.get(s)!, split[got.get(s)!]], shared); if (sc > my) beat = true; else if (sc === my) tie = true; }
          v += beat ? 0 : tie ? 0.5 : 1;
        }
        if (v > bestV) { bestV = v; bestM = m; }
      }
      mask = bestM;
    } else mask = pick(masks);
    const got = simulatePicks(mask, (s) => ps[s].priv[0]);
    for (const s of takers) ps[s].priv.push(split[got.get(s)!]);
    for (let i = 0; i < k; i += 1) if (mask[i]) { const owner = takers.find((s) => got.get(s) === i)!; publicUp.push({ seat: owner, v: split[i] }); }

    if (betStreet(2)) { finish(inHand(), true); continue; }
    // showdown
    const show = inHand();
    C.showdowns += 1;
    const scores = show.map((s) => ({ s, sc: score(ps[s].priv, shared), cat: catOf(ps[s].priv, shared) }));
    for (const x of scores) C.showCats[x.cat] += 1;
    const top = Math.max(...scores.map((x) => x.sc));
    const winners = scores.filter((x) => x.sc === top).map((x) => x.s);
    const sorted = [...scores].sort((x, y) => y.sc - x.sc);
    if (winners.length === 1) {
      C.winCats[sorted[0].cat] += 1;
      if (sorted[1] && sorted[1].cat === sorted[0].cat) C.closeShows += 1;
      // would another assignment of the split cards (among those at the showdown) change the winner?
      const cards = show.map((s) => ps[s].priv[1]);
      const perms = (arr: number[]): number[][] => (arr.length <= 1 ? [arr] : arr.flatMap((x, i) => perms([...arr.slice(0, i), ...arr.slice(i + 1)]).map((r) => [x, ...r])));
      C.decisiveChecked += 1;
      if (perms(cards).some((pm) => { const sc = show.map((s, i) => score([ps[s].priv[0], pm[i]], shared)); const t = Math.max(...sc); const w = show.filter((_, i) => sc[i] === t); return w.length !== 1 || w[0] !== winners[0]; })) C.decisive += 1;
    }
    finish(winners, false);
  }
  C.matches += 1;
  const alive = ps.map((p, i) => i).filter((i) => !ps[i].out);
  const winner = alive.length === 1 ? alive[0] : alive.sort((x, y) => ps[y].chips - ps[x].chips)[0];
  C.seatWins[winner] += 1;
  C.firstSeatWins[(winner - firstSeat + N) % N] += 1;
}

for (let m = 0; m < MATCHES; m += 1) playMatch(m % N);
console.log(JSON.stringify(C));
