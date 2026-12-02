// Odds-leak checks for 초이스 홀덤: `npx tsx scripts/choice-holdem/odds-leak-check.ts [matches=60]`
//
// Every number the table shows the player (the odds panel, the hand name) must come only from cards that are face up
// on that player's screen. So, at every moment of many matches, for each seat and for each step of the deal's reveal:
// swap any card that seat cannot see on its screen — a shared card not turned over yet, an opponent's private card it
// does not know, the face-down split card it did not deal — with another number from the deck, and the shown numbers
// must not move.
//  1) the 1:1 table (chShownScenes / chCountableView), random and AI play;
//  2) the same check run against the pre-fix panel (odds from chView regardless of the reveal) must FAIL somewhere,
//     so this check would have caught the bug the owner saw on 12/02 (a win chance while the shared cards were backs);
//  3) rooms for 2–4 (cmMyOdds / cmSeen): nothing before the shared cards are up, the split ignored unless I cut, and
//     the cards counted as seen are exactly the ones I may see (no more, none twice).
import assert from 'node:assert/strict';
import { type ChSeat, type ChState, chStep, chView, newChoiceHoldem } from '../../src/lib/choiceHoldem';
import { CH_PERSONA_IDS, chAiDecide, chRandomMove } from '../../src/lib/choiceHoldemAi';
import { type CmState, cmInHand, cmRaiseRange, cmStep, cmToCall, newCm } from '../../src/lib/choiceHoldemMulti';
import { chCountableView, chShownScenes, cmMyOdds, cmSeen, viewScenes } from '../../src/lib/choiceHoldemOdds';

const MATCHES = Number(process.argv[2]) || 60;
let checks = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); checks += 1; };
let seed = 4242;
const rand = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

// ── 1 + 2. the 1:1 table ────────────────────────────────────────────────────────────────────────────────────

/** Every card position `seat` cannot see on its screen now, as getters into a copy of the state. */
function hiddenOnScreen(s: ChState, seat: ChSeat, sharedShown: number) {
  const opp: ChSeat = seat === 0 ? 1 : 0;
  const seen = new Set<number>([...s.shared.slice(0, sharedShown), ...s.priv[seat]].map((c) => c.id));
  if (s.split && s.first === seat) s.split.cards.forEach((c) => seen.add(c.id));
  if (s.split && s.split.up !== null) seen.add(s.split.cards[s.split.up].id);
  const slots: { name: string; get: (t: ChState) => { v: number } }[] = [];
  s.shared.forEach((c, i) => { if (!seen.has(c.id)) slots.push({ name: `shared${i}`, get: (t) => t.shared[i] }); });
  s.priv[opp].forEach((c, i) => { if (!seen.has(c.id)) slots.push({ name: `opp${i}`, get: (t) => t.priv[opp][i] }); });
  s.split?.cards.forEach((c, i) => { if (!seen.has(c.id) && !s.priv[opp].some((x) => x.id === c.id)) slots.push({ name: `split${i}`, get: (t) => t.split!.cards[i] }); });
  return slots;
}

/** What the table shows as numbers for `seat` (the fixed path). */
const shownNow = (s: ChState, seat: ChSeat, sharedShown: number) => {
  const v = chCountableView(s, seat, sharedShown);
  return JSON.stringify({ scenes: chShownScenes(s, seat, sharedShown), label: v ? [v.mine, v.shared] : null });
};
/** The pre-fix panel: odds from the seat's view whether or not the shared cards were turned over yet. */
const shownBefore = (s: ChState, seat: ChSeat) => JSON.stringify(viewScenes(chView(s, seat)));

const leaks: Record<string, number> = {};
let oldLeaks = 0;
let states = 0;
function probe(s: ChState) {
  if (s.phase !== 'bet1' && s.phase !== 'split' && s.phase !== 'choose' && s.phase !== 'bet2') return;
  states += 1;
  for (const seat of [0, 1] as ChSeat[]) {
    for (let shown = 0; shown <= 3; shown += 1) {
      const base = shownNow(s, seat, shown);
      const old = shown === 0 ? shownBefore(s, seat) : '';
      if (shown < 3) ok(chShownScenes(s, seat, shown) === null, 'no odds while a shared card is still face down');
      for (const slot of hiddenOnScreen(s, seat, shown)) {
        const t: ChState = structuredClone(s);
        const card = slot.get(t);
        const j = t.deck.findIndex((d) => d.v !== card.v);
        if (j < 0) continue;
        [t.deck[j].v, card.v] = [card.v, t.deck[j].v];
        const same = shownNow(t, seat, shown) === base;
        if (!same) { const k = `${s.phase}/${s.first === seat ? '1st' : '2nd'}/${slot.name}/shown=${shown}`; leaks[k] = (leaks[k] ?? 0) + 1; }
        ok(same, `the shown numbers do not depend on ${slot.name} (hidden on seat ${seat}'s screen)`);
        if (shown === 0 && shownBefore(t, seat) !== old) oldLeaks += 1;
      }
    }
  }
}

for (let m = 0; m < MATCHES; m += 1) {
  let s = newChoiceHoldem(m * 7919 + 3, (m % 2) as ChSeat);
  const ais = [CH_PERSONA_IDS[m % CH_PERSONA_IDS.length], CH_PERSONA_IDS[(m * 3 + 1) % CH_PERSONA_IDS.length]];
  for (let k = 0; k < 600 && s.phase !== 'over'; k += 1) {
    probe(s);
    if (s.phase === 'showdown' || s.phase === 'folded') { s = chStep(s, 0, { t: 'next' })!; continue; }
    const seat = s.toAct!;
    const v = chView(s, seat);
    const a = m % 3 === 0 ? chRandomMove(v, rand) : chAiDecide(v, ais[seat], rand).action;
    s = chStep(s, seat, a) ?? chStep(s, seat, { t: 'call' })!;
  }
}
ok(Object.keys(leaks).length === 0, `no leaks: ${JSON.stringify(leaks)}`);
ok(oldLeaks > 0, 'the pre-fix panel fails this check (it counted shared cards still face down)');
console.log(`1:1 table: ${states} moments × 2 seats × 4 reveal steps, no leak; the pre-fix panel would have leaked in ${oldLeaks} swaps.`);

// ── 3. rooms ────────────────────────────────────────────────────────────────────────────────────────────────

type Truth = { cards: number[][]; split: number[] | null };
const multiset = (xs: readonly number[]) => [...xs].sort((a, b) => a - b).join(',');

/** The cards `me` may see in a room, from the true deal: shared, its own, face-up split cards, the whole split if it cut. */
function visibleTo(g: CmState, me: number, tr: Truth) {
  const out = [...(g.shared ?? []), ...tr.cards[me]];
  const sp = g.split;
  if (sp && tr.split) {
    const mine = sp.took.findIndex((x) => x === me);
    tr.split.forEach((v, i) => {
      if (i === mine && sp.up) return; // already among my cards
      if ((sp.up && sp.up[i] !== null) || sp.cutter === me) out.push(v);
    });
  }
  return out;
}

let roomMoments = 0;
function probeRoom(g: CmState, tr: Truth) {
  if (!g.shared || g.phase === 'deal' || g.phase === 'roundEnd' || g.phase === 'over') return;
  roomMoments += 1;
  for (let me = 0; me < g.n; me += 1) {
    if (g.players[me].out) continue;
    const cards = tr.cards[me];
    const split = g.split && g.split.cutter === me ? tr.split : null;
    ok(cmMyOdds(g, me, cards, split, false) === null, 'room: no odds before the shared cards are up on my screen');
    const odds = cmMyOdds(g, me, cards, split, true);
    // A careless caller passing the true split to a player who did not cut changes nothing.
    if (tr.split && g.split && g.split.cutter !== me) ok(JSON.stringify(cmMyOdds(g, me, cards, tr.split, true)) === JSON.stringify(odds), 'room: the split is ignored unless I cut');
    ok(multiset(cmSeen(g, me, cards, split)) === multiset(visibleTo(g, me, tr)), 'room: counted exactly the cards I may see');
  }
}

for (let m = 0; m < Math.ceil(MATCHES / 4); m += 1) { // rooms: fewer (3–4 player odds are sampled, slower)
  const n = 2 + (m % 3);
  let g = newCm(n, m % n);
  let tr: Truth = { cards: [], split: null };
  let deck: number[] = [];
  for (let k = 0; k < 3000 && g.phase !== 'over'; k += 1) {
    probeRoom(g, tr);
    if (g.phase === 'deal') {
      deck = [1, 2, 3, 4, 5].flatMap((v) => [v, v, v, v]).sort(() => rand() - 0.5);
      tr = { cards: Array.from({ length: n }, (_, i) => (g.players[i].out ? [] : [deck.pop()!])), split: null };
      g = cmStep(g, null, { t: 'dealt', shared: [deck.pop()!, deck.pop()!, deck.pop()!] })!;
    } else if (g.phase === 'bet1' || g.phase === 'bet2') {
      const who = g.toAct!;
      const r = rand();
      const range = cmRaiseRange(g, who);
      g = (cmToCall(g, who) > 0 && r < 0.15 ? cmStep(g, who, { t: 'fold' }) : range && r > 0.8 ? cmStep(g, who, { t: 'raise', to: range[0] }) : null) ?? cmStep(g, who, { t: 'call' })!;
    } else if (g.phase === 'lay' && g.split) {
      tr.split = g.split.order.map(() => deck.pop()!);
      const up = tr.split.map((v, i) => (i === 0 || rand() < 0.4 ? v : null));
      up[up.length - 1] = null; // at least one face down
      g = cmStep(g, null, { t: 'laid', up })!;
    } else if (g.phase === 'take' && g.split) {
      const sp = g.split;
      const seat = sp.order[sp.took.filter((x) => x !== null).length];
      const free = sp.took.map((x, i) => (x === null ? i : -1)).filter((i) => i >= 0);
      const idx = free[Math.floor(rand() * free.length)];
      const before = sp.took;
      g = cmStep(g, null, { t: 'took', seat, idx })!;
      g.split!.took.forEach((x, i) => { if (x !== null && before[i] === null) tr.cards[x].push(tr.split![i]); });
    } else if (g.phase === 'reveal') {
      const hands: Record<number, number[]> = {};
      for (const i of cmInHand(g)) hands[i] = tr.cards[i];
      g = cmStep(g, null, { t: 'shown', hands, muck: [] })!;
    } else if (g.phase === 'roundEnd') {
      g = cmStep(g, null, { t: 'next' })!;
    }
  }
}
console.log(`rooms: ${roomMoments} moments for 2–4 players, every seat checked.`);
console.log(`초이스 홀덤 odds-leak checks passed: ${checks} assertions.`);
