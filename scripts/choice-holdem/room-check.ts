// Checks for 초이스 홀덤 rooms: `npx tsx scripts/choice-holdem/room-check.ts [matches per size=60]`
// 1) the 2–4 player public engine (choiceHoldemMulti) on hand-made cases;
// 2) whole matches for 2, 3 and 4 people through the room reducer (choiceHoldemRoom) and the host's real relay
//    (chHostStep), against a stand-in server that keeps the cards like the ch_* SQL does. Players bet at random, the
//    cutter lays at random, takers take at random, some players never show (mucked) and some let their clock run out
//    (the server lays or takes for them). Every step: 20 × n chips on the table; the room state never holds a private card.
import assert from 'node:assert/strict';
import { chHand } from '../../src/lib/choiceHoldem';
import { type CmState, cmInHand, cmPlaces, cmPot, cmRaiseRange, cmStep, cmToCall, newCm } from '../../src/lib/choiceHoldemMulti';
import { type ChRoom, type ChRoomAction, chRoomAuto, createChRoom, reduceChRoom } from '../../src/lib/choiceHoldemRoom';
import { type ChHostApi, type ChPublic, chHostStep, newRelayMemory } from '../../src/lib/choiceHoldemServer';

const MATCHES = Number(process.argv[2]) || 60;
let checks = 0;
const ok = (cond: unknown, msg: string) => { assert.ok(cond, msg); checks += 1; };
let seed = 99;
const rand = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };

// ── 1. engine cases ─────────────────────────────────────────────────────────────────────────────────────────
{
  // Three players, the 선 is seat 0. Antes 1 each.
  let s = newCm(3, 0);
  ok(s.phase === 'deal' && cmPot(s) === 3 && s.first === 0, '3 antes, waiting for the deal');
  s = cmStep(s, null, { t: 'dealt', shared: [4, 4, 2] })!;
  ok(s.phase === 'bet1' && s.toAct === 0, 'first bet from the 선');
  ok(cmStep(s, 1, { t: 'call' }) === null, 'not seat 1’s turn');
  ok(cmStep(s, 0, { t: 'fold' }) === null, 'no fold with nothing to call');
  s = cmStep(s, 0, { t: 'call' })!; // check
  s = cmStep(s, 1, { t: 'raise', to: 3 })!;
  ok(s.toAct === 2, 'after seat 1 raises, seat 2 acts next (clockwise from the raiser)');
  s = cmStep(s, 2, { t: 'fold' })!;
  ok(s.toAct === 0 && cmToCall(s, 0) === 2, 'back to the 선, who owes 2');
  s = cmStep(s, 0, { t: 'call' })!;
  ok(s.phase === 'lay' && s.split?.cutter === 0 && JSON.stringify(s.split.order) === '[1,0]', 'split between the two still in: seat 1 takes, the 선 keeps the last');
  ok(cmStep(s, null, { t: 'laid', up: [3, 5] }) === null, 'a layout needs a face-down card');
  s = cmStep(s, null, { t: 'laid', up: [3, null] })!;
  ok(s.phase === 'take' && s.toAct === 1, 'seat 1 takes');
  ok(cmStep(s, null, { t: 'took', seat: 0, idx: 0 }) === null, 'out of order');
  s = cmStep(s, null, { t: 'took', seat: 1, idx: 1 })!;
  ok(s.split!.took[0] === 0 && s.phase === 'bet2', 'the 선 keeps the face-up 3; second bet');
  s = cmStep(s, 0, { t: 'call' })!; s = cmStep(s, 1, { t: 'call' })!;
  ok(s.phase === 'reveal', 'two checks: showdown');
  s = cmStep(s, null, { t: 'shown', hands: { 0: [2, 3], 1: [4, 1] }, muck: [] })!;
  ok(s.lastEnd?.winner === 1 && s.players[1].chips === 20 - 3 + 7, 'trips 4 beats two pair: seat 1 takes the 7-chip pot');
  s = cmStep(s, null, { t: 'next' })!;
  ok(s.first === 1 && s.round === 2, 'the 선 moves clockwise');
  // A tie carries: nobody antes next round and the 선 stays.
  let tie = newCm(2, 0);
  tie = cmStep(tie, null, { t: 'dealt', shared: [1, 2, 3] })!;
  tie = cmStep(tie, 0, { t: 'call' })!; tie = cmStep(tie, 1, { t: 'call' })!;
  tie = cmStep(tie, null, { t: 'laid', up: [4, null] })!; tie = cmStep(tie, null, { t: 'took', seat: 1, idx: 0 })!;
  tie = cmStep(tie, 0, { t: 'call' })!; tie = cmStep(tie, 1, { t: 'call' })!;
  tie = cmStep(tie, null, { t: 'shown', hands: { 0: [4, 5], 1: [5, 4] }, muck: [] })!;
  ok(tie.lastEnd?.end === 'carry' && tie.carry === 2, 'two straights: the pot carries');
  tie = cmStep(tie, null, { t: 'next' })!;
  ok(tie.first === 0 && tie.events[0].t === 'ante' && tie.events[0].amount === 0 && cmPot(tie) === 2, 'carried: same 선, no ante');
  // A mucked hand loses.
  let m = newCm(2, 1);
  m = cmStep(m, null, { t: 'dealt', shared: [5, 5, 1] })!; m = cmStep(m, 1, { t: 'call' })!; m = cmStep(m, 0, { t: 'call' })!;
  m = cmStep(m, null, { t: 'laid', up: [null, 2] })!; m = cmStep(m, null, { t: 'took', seat: 0, idx: 1 })!;
  m = cmStep(m, 1, { t: 'call' })!; m = cmStep(m, 0, { t: 'call' })!;
  m = cmStep(m, null, { t: 'shown', hands: { 0: [1, 2] }, muck: [1] })!;
  ok(m.lastEnd?.winner === 0, 'the only hand shown wins');
}

// ── 2. whole matches through the room and the relay ────────────────────────────────────────────────────────
type SrvRound = { first: number; deck: number[]; shared: number[]; cards: Record<number, number[]>; cutter: number | null; takers: number[] | null; split: number[] | null; up: boolean[] | null; took: number[] | null; shown: Set<number> };
function standIn() {
  const matches = new Map<string, { seats: number; host: string; rounds: Map<number, SrvRound> }>();
  let id = 0;
  const shuffle = () => { const d = Array.from({ length: 20 }, (_, i) => (i % 5) + 1); for (let i = d.length - 1; i > 0; i -= 1) { const j = Math.floor(rand() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; } return d; };
  const take = (r: SrvRound, seat: number, idx: number) => {
    const pos = r.took!.filter((x) => x >= 0).length;
    if (pos >= r.split!.length - 1 || r.takers![pos] !== seat || r.took![idx] !== -1) return false;
    r.took![idx] = seat; r.cards[seat].push(r.split![idx]);
    if (pos + 1 === r.split!.length - 1) { const last = r.took!.indexOf(-1); r.took![last] = r.cutter!; r.cards[r.cutter!].push(r.split![last]); }
    return true;
  };
  const api: ChHostApi = {
    newMatch: async (seats) => { const m = `m${id++}`; matches.set(m, { seats, host: `h-${m}`, rounds: new Map() }); return m; },
    hostKey: (m) => matches.get(m)?.host ?? null,
    deal: async (m, round, first, live) => {
      const mm = matches.get(m)!;
      let r = mm.rounds.get(round);
      if (!r) {
        const d = shuffle();
        const cards: Record<number, number[]> = {};
        for (const s of live) cards[s] = [d.pop()!];
        r = { first, deck: d, shared: [d.pop()!, d.pop()!, d.pop()!], cards, cutter: null, takers: null, split: null, up: null, took: null, shown: new Set() };
        mm.rounds.set(round, r);
      }
      return { data: r.shared, error: null };
    },
    split: async (m, round, takers) => {
      const r = matches.get(m)!.rounds.get(round)!;
      if (!r.split) { r.takers = takers; r.cutter = takers[takers.length - 1]; r.split = takers.map(() => r.deck.pop()!); r.took = takers.map(() => -1); }
      return { data: r.split.length, error: null };
    },
    autoLay: async (m, round) => { const r = matches.get(m)!.rounds.get(round)!; if (!r.up) r.up = r.split!.map((_, i) => i === 0); return { data: true, error: null }; },
    autoPick: async (m, round, seat) => {
      const r = matches.get(m)!.rounds.get(round)!;
      let idx = r.split!.findIndex((_, i) => r.took![i] === -1 && r.up![i]);
      if (idx < 0) idx = r.took!.indexOf(-1);
      return { data: take(r, seat, idx), error: null };
    },
    publicRound: async (m, round) => {
      const r = matches.get(m)?.rounds.get(round);
      if (!r) return { data: null, error: null };
      const pub: ChPublic = {
        first: r.first, shared: r.shared, cutter: r.cutter, takers: r.takers, k: r.split?.length ?? null,
        up: r.up ? r.split!.map((v, i) => (r.up![i] ? v : null)) : null, took: r.took,
        shown: [...r.shown].map((seat) => ({ seat, cards: r.cards[seat] })),
      };
      return { data: pub, error: null };
    },
  };
  // What players do with their keys.
  const player = {
    mine: (m: string, round: number, seat: number) => matches.get(m)?.rounds.get(round)?.cards[seat] ?? [],
    splitOf: (m: string, round: number, seat: number) => { const r = matches.get(m)?.rounds.get(round); return r && r.cutter === seat ? r.split : null; },
    lay: (m: string, round: number, up: boolean[]) => { const r = matches.get(m)!.rounds.get(round)!; if (!r.up) r.up = up; },
    pick: (m: string, round: number, seat: number, idx: number) => take(matches.get(m)!.rounds.get(round)!, seat, idx),
    reveal: (m: string, round: number, seat: number) => { const r = matches.get(m)!.rounds.get(round)!; if (r.cards[seat]?.length === 2) r.shown.add(seat); },
    privateValues: (m: string) => matches.get(m)!,
  };
  return { api, player };
}

const tally = { mucks: 0, carries: 0, folds: 0, shows: 0, timeouts: 0 };
let clock = 1_000_000;
Date.now = () => clock;

async function playRoomMatch(n: number) {
  const { api, player } = standIn();
  let room: ChRoom = createChRoom({ id: 'p0', name: 'P0', at: 0 });
  room = { ...room, seats: Array.from({ length: 4 }, (_, i) => (i < n ? { id: `p${i}`, name: `P${i}` } : null)) };
  const host = (a: ChRoomAction, seat: number | null = null) => { const next = reduceChRoom(room, a, seat, true); if (next) room = next; return !!next; };
  ok(host({ t: 'start' }), `start ${n}`);
  const mem = newRelayMemory();
  const dispatch = (a: ChRoomAction) => { host(a); };
  const lazy = Array.from({ length: n }, () => rand() < 0.15); // these players sometimes let their clock run out
  let steps = 0;
  const decided = new Map<string, boolean>(); // per turn (or showdown): does a lazy player sit this one out?
  const sleeps = (key: string, seat: number) => { if (!decided.has(key)) decided.set(key, lazy[seat] && rand() < 0.5); return decided.get(key)!; };
  while (room.phase === 'playing' && steps < 20000) {
    steps += 1;
    clock += 400;
    await chHostStep(room, api, mem, dispatch, clock);
    const auto = chRoomAuto(room);
    if (auto) host(auto);
    if (room.deadline < Number.MAX_SAFE_INTEGER && clock >= room.deadline) { if (host({ t: 'timeout' })) tally.timeouts += 1; }
    const g = room.game as CmState | null;
    if (!g) continue;
    // invariants
    ok(g.players.reduce((x, p) => x + p.chips, 0) + cmPot(g) === 20 * n, 'chips on the table');
    const json = JSON.stringify(room);
    ok(!/"cards"|"deck"|"first_card"|"second_card"|"private"/.test(json), 'no private card in the room state');
    const match = room.srv.match!;
    const who = g.toAct;
    if (who === null) {
      // showdown: players still in show their own hand (some never do: mucked after the wait)
      if (g.phase === 'reveal') for (const s of cmInHand(g)) if (!sleeps(`${g.round}-show-${s}`, s)) player.reveal(match, g.round, s);
      continue;
    }
    if (sleeps(`${g.round}-${g.phase}-${g.events.length}-${who}`, who)) continue; // away this turn: the clock runs out
    if (g.phase === 'bet1' || g.phase === 'bet2') {
      const r = rand();
      const range = cmRaiseRange(g, who);
      const a: ChRoomAction = cmToCall(g, who) > 0 && r < 0.2 ? { t: 'fold' } : range && r > 0.75 ? { t: 'raise', to: range[0] + Math.floor(rand() * (range[1] - range[0] + 1)) } : { t: 'call' };
      ok(reduceChRoom(room, a, who, false) !== null, `a legal ${a.t} by seat ${who}`);
      room = reduceChRoom(room, a, who, false)!;
    } else if (g.phase === 'lay' && g.split) {
      const k = g.split.order.length;
      if (!player.splitOf(match, g.round, who)) continue; // the relay deals the split first
      let up = Array.from({ length: k }, () => rand() < 0.5);
      if (!up.some(Boolean)) up[0] = true;
      if (up.every(Boolean)) up = up.map((x, i) => i !== 0);
      player.lay(match, g.round, up);
    } else if (g.phase === 'take' && g.split) {
      const free = g.split.took.map((x, i) => (x === null ? i : -1)).filter((i) => i >= 0);
      player.pick(match, g.round, who, free[Math.floor(rand() * free.length)]);
    }
  }
  ok(room.phase === 'finished' && room.game?.phase === 'over', `a ${n}-player match ends`);
  const places = cmPlaces(room.game!);
  ok([...places].sort().join() === Array.from({ length: n }, (_, i) => i + 1).join(), 'places 1..n');
  // Every showdown's winner had the best hand of those shown (hands checked against the server's cards).
  for (const r of room.game!.log) {
    tally.mucks += r.muck.length; if (r.end === 'carry') tally.carries += 1; else if (r.end === 'fold') tally.folds += 1; else tally.shows += 1;
    if (r.end !== 'show') continue;
    const best = Math.max(...Object.values(r.shown).map((c) => chHand(c, r.shared).score));
    ok(chHand(r.shown[r.winner!], r.shared).score === best, 'the best shown hand won');
  }
  return room.game!.round;
}

(async () => {
  for (const n of [2, 3, 4]) {
    let rounds = 0;
    for (let i = 0; i < MATCHES; i += 1) rounds += await playRoomMatch(n);
    console.log(`${n} players: ${MATCHES} matches, avg ${(rounds / MATCHES).toFixed(1)} rounds`);
  }
  console.log(`rounds ended: ${tally.shows} showdowns, ${tally.folds} by folds, ${tally.carries} carried · ${tally.mucks} hands mucked · ${tally.timeouts} bets timed out`);
  console.log(`초이스 홀덤 room checks passed: ${checks} assertions.`);
})();
