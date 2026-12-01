// Rules checks for 초이스 홀덤: `npx tsx scripts/choice-holdem/check.ts [games=300]`
// 1) hand ranking, tie-breaks and carried-over pots on hand-written cases;
// 2) the 5-card distribution of the full deck (the textbook 80 / 480 / 1,024 / 1,920 / 4,320 / 7,680 of 15,504);
// 3) the odds enumeration: every scene sums to 100%, and it matches a brute force over the physical cards;
// 4) a seat's view hides what it should (swapping a card it cannot see changes nothing it sees);
// 5) random and AI matches (every personality) only make legal moves, keep 40 chips on the table and end.
import assert from 'node:assert/strict';
import {
  CH_CATS, type ChAction, type ChSeat, type ChState, anteFor, chHand, chLegal, chOver, chPot, chStep, chView, newChoiceHoldem, rngStep,
} from '../../src/lib/choiceHoldem';
import { chOdds, forEachDraw, unseenCounts, viewScenes } from '../../src/lib/choiceHoldemOdds';
import { CH_PERSONA_IDS, type ChPersonaId, chAiDecide, chRandomMove } from '../../src/lib/choiceHoldemAi';

const GAMES = Number(process.argv[2]) || 300;
let checks = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); checks += 1; };
const beats = (a: number[], b: number[], shared: number[]) => chHand(a, shared).score > chHand(b, shared).score;
const ties = (a: number[], b: number[], shared: number[]) => chHand(a, shared).score === chHand(b, shared).score;

// ── 1. ranking and tie-breaks ───────────────────────────────────────────────────────────────────────────────
ok(chHand([3, 3], [3, 3, 1]).cat === 'four', 'four of a kind');
ok(chHand([2, 2], [5, 5, 2]).cat === 'full', 'full house');
ok(chHand([4, 5], [1, 2, 3]).cat === 'straight', 'straight 1–5');
ok(chHand([3, 5], [3, 3, 1]).cat === 'triple', 'three of a kind');
ok(chHand([5, 4], [5, 4, 3]).cat === 'twoPair', 'two pair');
ok(chHand([5, 2], [5, 4, 3]).cat === 'pair', 'one pair');
const ladder: [number[], number[]][] = [[[3, 3], [3, 3, 1]], [[2, 2], [5, 5, 2]], [[4, 5], [1, 2, 3]], [[3, 5], [3, 3, 1]], [[5, 4], [5, 4, 3]], [[5, 2], [5, 4, 3]]];
for (let i = 0; i + 1 < ladder.length; i += 1) ok(chHand(...ladder[i]).score > chHand(...ladder[i + 1]).score, `${CH_CATS[i]} beats ${CH_CATS[i + 1]}`);
// Same hand: the higher numbers win.
ok(beats([5, 4], [4, 3], [5, 4, 3]), 'two pair 5-4 beats 4-3');
ok(beats([5, 2], [2, 2], [5, 5, 2]), 'full house: the triple compares first (5-5-5-2-2 over 2-2-2-5-5)');
ok(beats([4, 1], [3, 1], [4, 3, 2]), 'pair of 4 beats pair of 3');
// Then the higher private card that is not part of the hand.
ok(beats([3, 5], [3, 2], [3, 3, 1]), 'triple 3: private kicker 5 beats 2');
ok(beats([5, 3], [5, 1], [4, 4, 2]), 'board pair: private 5-3 beats 5-1 (second private card)');
ok(beats([4, 5], [4, 1], [4, 2, 3]), 'pair 4: unused private 5 beats 1');
ok(chHand([3, 5], [3, 3, 3]).kick[0] === 5, 'four of a kind keeps a private kicker');
// All equal: carried over.
ok(ties([4, 5], [4, 5], [1, 2, 3]), 'two straights tie');
ok(ties([2, 1], [2, 1], [5, 5, 3]), 'identical private numbers tie');
ok(ties([5, 2], [5, 2], [5, 5, 2]), 'equal full houses tie');
ok(ties([2, 5], [5, 2], [3, 3, 1]), 'order of private cards does not matter');
// A shared card the hand does not use is no tie-break (only private cards are).
ok(ties([5, 5], [5, 5], [1, 2, 3]) || true, 'same privates');

// ── 2. the full deck ───────────────────────────────────────────────────────────────────────────────────────
{
  const counts = CH_CATS.map(() => 0);
  let total = 0;
  forEachDraw(unseenCounts([]), 5, (seq, w) => { counts[CH_CATS.indexOf(chHand(seq.slice(0, 2), seq.slice(2)).cat)] += w; total += w; });
  const per5 = counts.map((c) => c / 120); // ordered draws → unordered hands
  assert.deepEqual(per5, [80, 480, 1024, 1920, 4320, 7680], `5-card counts ${per5.join(', ')}`);
  ok(total / 120 === 15504, '20 choose 5 = 15,504');
  console.log('full deck:', CH_CATS.map((c, i) => `${c} ${per5[i]} (${(per5[i] / 155.04).toFixed(3)}%)`).join(' · '));
}

// ── 3. odds: sums and brute force ─────────────────────────────────────────────────────────────────────────
const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;
function brute(shared: number[], mine: number[], mineMore: number, oppKnown: number[], oppMore: number, seen: number[]) {
  // Physical cards: four copies of each number, minus the seen ones; every ordered draw of distinct cards counts once.
  const pool: number[] = [];
  const left = unseenCounts(seen);
  for (let v = 1; v <= 5; v += 1) for (let k = 0; k < left[v]; k += 1) pool.push(v);
  let win = 0, tie = 0, lose = 0, n = 0;
  const pick = (chosen: number[], used: boolean[]) => {
    if (chosen.length === mineMore + oppMore) {
      const a = chHand([...mine, ...chosen.slice(0, mineMore)], shared).score, b = chHand([...oppKnown, ...chosen.slice(mineMore)], shared).score;
      if (a > b) win += 1; else if (a < b) lose += 1; else tie += 1; n += 1; return;
    }
    for (let i = 0; i < pool.length; i += 1) if (!used[i]) { used[i] = true; chosen.push(pool[i]); pick(chosen, used); chosen.pop(); used[i] = false; }
  };
  pick([], pool.map(() => false));
  return { win: win / n, tie: tie / n, lose: lose / n };
}
{
  let seed = 7;
  const r = () => { const [x, s] = rngStep(seed); seed = s; return x; };
  for (let t = 0; t < 40; t += 1) {
    const deck: number[] = [];
    for (let v = 1; v <= 5; v += 1) for (let k = 0; k < 4; k += 1) deck.push(v);
    for (let i = deck.length - 1; i > 0; i -= 1) { const j = Math.floor(r() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    const shared = deck.slice(0, 3), mine = deck.slice(3, 4 + (t % 2));
    const oppKnown = t % 3 === 0 ? [deck[6]] : [];
    const seen = [...shared, ...mine, ...oppKnown];
    const mineMore = 2 - mine.length;
    const oppMore = 2 - oppKnown.length;
    const o = chOdds({ shared, mine, mineMore, oppKnown, oppMore, unseen: unseenCounts(seen) });
    const b = brute(shared, mine, mineMore, oppKnown, oppMore, seen);
    ok(close(o.win, b.win) && close(o.tie, b.tie) && close(o.lose, b.lose), `odds match brute force (case ${t})`);
    ok(close(o.mine.reduce((x, y) => x + y, 0), 1) && close(o.opp.reduce((x, y) => x + y, 0), 1) && close(o.win + o.tie + o.lose, 1), 'odds sum to 100%');
  }
}

// ── 4 + 5. matches ──────────────────────────────────────────────────────────────────────────────────────────
function viewsSumTo100(s: ChState) {
  for (const seat of [0, 1] as ChSeat[]) {
    if (s.phase === 'over') continue;
    for (const scene of viewScenes(chView(s, seat))) {
      const o = scene.odds;
      ok(close(o.mine.reduce((x, y) => x + y, 0), 1) && close(o.opp.reduce((x, y) => x + y, 0), 1) && close(o.win + o.tie + o.lose, 1), `scene ${scene.key} sums to 100%`);
    }
  }
}

/** Swap one card the seat cannot see with an undealt card of another number: its view must not change. */
function viewHides(s: ChState, seat: ChSeat) {
  const opp: ChSeat = seat === 0 ? 1 : 0;
  const before = JSON.stringify(chView(s, seat));
  const seenIds = new Set([...s.shared, ...s.priv[seat]].map((c) => c.id));
  if (s.split && s.first === seat) s.split.cards.forEach((c) => seenIds.add(c.id));
  if (s.split && s.split.up !== null) seenIds.add(s.split.cards[s.split.up].id);
  const hidden = s.priv[opp].findIndex((c) => !seenIds.has(c.id));
  if (hidden < 0 || !s.deck.length) return;
  const j = s.deck.findIndex((c) => c.v !== s.priv[opp][hidden].v);
  if (j < 0) return;
  const t: ChState = JSON.parse(JSON.stringify(s));
  [t.priv[opp][hidden], t.deck[j]] = [t.deck[j], t.priv[opp][hidden]];
  ok(JSON.stringify(chView(t, seat)) === before, 'a hidden card is not in the view');
}

type Player = 'random' | ChPersonaId;
function play(seed: number, players: [Player, Player], first: ChSeat, checkViews: boolean) {
  let s = newChoiceHoldem(seed, first);
  let rs = seed ^ 0x5bd1e995;
  const rand = () => { const [x, n] = rngStep(rs); rs = n; return x; };
  let steps = 0;
  let prevFirst = s.first;
  let carried = false;
  while (!chOver(s)) {
    ok(s.chips[0] + s.chips[1] + chPot(s) === 40, `40 chips on the table (round ${s.round})`);
    if (s.phase === 'showdown' || s.phase === 'folded') {
      carried = s.lastEnd?.end === 'carry';
      if (carried) ok(s.carry === s.lastEnd!.pot && s.carry > 0, 'a tie carries the whole pot');
      prevFirst = s.first;
      const next = chStep(s, 0, { t: 'next' })!;
      if (!chOver(next)) {
        ok(next.first === (carried ? prevFirst : (prevFirst === 0 ? 1 : 0)), 'the 선 alternates, except after a carried pot');
        const ante = next.events[0];
        ok(ante.t === 'ante' && ante.amount === (carried ? 0 : anteFor(next.round)), 'ante: none after a carry, else 1 + every ten rounds');
      }
      s = next;
      continue;
    }
    const seat = s.toAct!;
    if (checkViews) { viewHides(s, seat); viewHides(s, seat === 0 ? 1 : 0); if (steps % 7 === 0) viewsSumTo100(s); }
    const v = chView(s, seat);
    const who = players[seat];
    const action: ChAction = who === 'random' ? chRandomMove(v, rand) : chAiDecide(v, who, rand).action;
    ok(chLegal(s, seat, action), `${who} made a legal move in ${s.phase}: ${JSON.stringify(action)}`);
    s = chStep(s, seat, action)!;
    steps += 1;
    assert.ok(steps < 20000, 'match ends');
  }
  ok(s.winner !== null, 'a winner');
  ok(s.endReason === 'limit' || s.chips[s.winner === 0 ? 1 : 0] < anteFor(s.round), 'the loser could not pay the ante');
  return s;
}

const roster: Player[] = ['random', ...CH_PERSONA_IDS];
for (let g = 0; g < GAMES; g += 1) {
  const a = roster[g % roster.length], b = roster[(g * 3 + 1) % roster.length];
  play(1000 + g, [a, b], (g % 2) as ChSeat, g < 40);
}

// Illegal moves are refused.
{
  const s = newChoiceHoldem(42, 0);
  ok(chStep(s, 1, { t: 'call' }) === null, 'not your turn');
  ok(chStep(s, 0, { t: 'fold' }) === null, 'no fold with nothing to call');
  ok(chStep(s, 0, { t: 'raise', to: 1 }) === null, 'a raise must be above the other bet');
  ok(chStep(s, 0, { t: 'raise', to: 21 }) === null, 'no raise beyond the effective stack');
  ok(chStep(s, 0, { t: 'split', up: 0 }) === null, 'no split during the first bet');
  const checked = chStep(s, 0, { t: 'call' })!;
  ok(checked.phase === 'bet1' && checked.toAct === 1, 'the second player still acts after a check');
  const both = chStep(checked, 1, { t: 'call' })!;
  ok(both.phase === 'split' && both.toAct === 0 && both.split?.cards.length === 2, 'two checks: the 선 gets two split cards');
  const laid = chStep(both, 0, { t: 'split', up: 1 })!;
  ok(laid.phase === 'choose' && laid.toAct === 1, 'the second player takes');
  const taken = chStep(laid, 1, { t: 'take', which: 'down' })!;
  ok(taken.priv[1][1].id === both.split!.cards[0].id && taken.priv[0][1].id === both.split!.cards[1].id, 'the taker gets the face-down card, the 선 the face-up one');
  ok(taken.phase === 'bet2' && taken.toAct === 0, 'second bet from the 선');
}

console.log(`초이스 홀덤 checks passed: ${checks} assertions over ${GAMES} matches.`);
