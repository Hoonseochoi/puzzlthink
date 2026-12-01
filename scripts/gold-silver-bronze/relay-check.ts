// Online-room protocol check for 금은동: `npx tsx scripts/gold-silver-bronze/relay-check.ts [rooms=60]`
// An in-memory server with the rules of 20271218400000_gold_silver_bronze_rooms.sql (keys, the round's first player,
// pouch and weight checks, kill weight, the lightest hand for a late seat, owner-only reveal, a public view without
// unshown stones), the host running the real relay step (gsbHostStep), and players who place and reveal with their own
// keys and decide from their own pouch only. Some turns run late; some players never show their hand.
import assert from 'node:assert/strict';
import { type Stones, actor, addStones, canFormInRange, combosOfWeight, inHand, legalBet, subStones, weightOf } from '../../src/lib/goldSilverBronze';
import { chooseGsbAction } from '../../src/lib/goldSilverBronzeAi';
import { type GsbRoom, type GsbRoomAction, createGsbRoom, reduceGsbRoom } from '../../src/lib/goldSilverBronzeRoom';
import { type GsbHostApi, type GsbPublic, GSB_REVEAL_MS, gsbHostStep } from '../../src/lib/goldSilverBronzeServer';

let now = 5_000_000;
Date.now = () => now;

type Hand = { hand: Stones; weight: number; shown: boolean; auto: boolean };
class Server {
  matches = new Map<string, { host: string; keys: (string | null)[]; pouch: Stones[]; rounds: Map<number, { leader: number; stuck: number | null; voided: boolean }>; hands: Map<string, Hand> }>();
  hostKeys = new Map<string, string>();
  seq = 0;
  leaks = 0;
  newMatch(seats: number) {
    const id = `m${++this.seq}`, host = `h${this.seq}`;
    this.matches.set(id, { host, keys: Array(seats).fill(null), pouch: Array.from({ length: seats }, () => ({ gold: 3, silver: 10, bronze: 20 })), rounds: new Map(), hands: new Map() });
    this.hostKeys.set(id, host);
    return id;
  }
  m(id: string) { const m = this.matches.get(id); if (!m) throw new Error('match'); return m; }
  take(id: string, seat: number) { const m = this.m(id); if (m.keys[seat]) return null; m.keys[seat] = `k${id}-${seat}-${++this.seq}`; return m.keys[seat]; }
  openRound(id: string, round: number, leader: number, host: string) {
    const m = this.m(id); if (m.host !== host) throw new Error('host');
    if ([...m.rounds.keys()].some((r) => r > round)) throw new Error('round');
    if (!m.rounds.has(round)) m.rounds.set(round, { leader, stuck: null, voided: false });
    return m.rounds.get(round)!.leader === leader;
  }
  put(id: string, round: number, seat: number, hand: Stones, auto: boolean) {
    const m = this.m(id); const r = m.rounds.get(round);
    if (!r || r.voided) throw new Error('round');
    if (m.hands.has(`${round}-${seat}`)) throw new Error('placed');
    const p = m.pouch[seat];
    if (hand.gold > p.gold || hand.silver > p.silver || hand.bronze > p.bronze || weightOf(hand) < 1) throw new Error('pouch');
    const w = weightOf(hand);
    const lw = m.hands.get(`${round}-${r.leader}`)?.weight;
    if (seat === r.leader) { if (w < 3 || w > 12) throw new Error('weight'); } else {
      if (lw === undefined) throw new Error('leader first');
      if (w < Math.max(1, lw - 2) || w > lw + 2) throw new Error('weight');
    }
    m.pouch[seat] = subStones(p, hand);
    m.hands.set(`${round}-${seat}`, { hand, weight: w, shown: false, auto });
    return w;
  }
  place(id: string, round: number, seat: number, key: string, hand: Stones) { if (this.m(id).keys[seat] !== key) throw new Error('key'); return this.put(id, round, seat, hand, false); }
  auto(id: string, round: number, seat: number, host: string) {
    const m = this.m(id); if (m.host !== host) throw new Error('host');
    const have = m.hands.get(`${round}-${seat}`); if (have) return have.weight;
    const r = m.rounds.get(round)!; const lw = m.hands.get(`${round}-${r.leader}`)?.weight;
    const [lo, hi] = seat === r.leader ? [3, 12] : [Math.max(1, (lw ?? 0) - 2), (lw ?? 0) + 2];
    for (let w = lo; w <= hi; w++) {
      const best = combosOfWeight(w, m.pouch[seat]).sort((a, b) => a.gold - b.gold || b.silver - a.silver)[0];
      if (best) return this.put(id, round, seat, best, true);
    }
    return null;
  }
  killCheck(id: string, round: number, seats: number[], host: string) {
    const m = this.m(id); if (m.host !== host) throw new Error('host');
    const r = m.rounds.get(round)!; if (r.voided) return r.stuck;
    const lh = m.hands.get(`${round}-${r.leader}`)!;
    for (const f of seats) {
      if (f === r.leader || m.hands.has(`${round}-${f}`)) continue;
      if (!canFormInRange(lh.weight - 2, lh.weight + 2, m.pouch[f])) { m.pouch[r.leader] = addStones(m.pouch[r.leader], lh.hand); r.voided = true; r.stuck = f; return f; }
    }
    return null;
  }
  reveal(id: string, round: number, seat: number, key: string) {
    const m = this.m(id); if (m.keys[seat] !== key) throw new Error('key');
    if (m.rounds.get(round)?.voided) return null;
    const h = m.hands.get(`${round}-${seat}`); if (!h) return null;
    h.shown = true; return h.hand;
  }
  publicRound(id: string, round: number): GsbPublic {
    const m = this.m(id); const r = m.rounds.get(round);
    const hands = [...m.hands.entries()].filter(([k]) => k.startsWith(`${round}-`)).map(([k, h]) => {
      const seat = Number(k.split('-')[1]);
      return h.shown ? { seat, weight: h.weight, auto: h.auto, shown: true, ...h.hand } : { seat, weight: h.weight, auto: h.auto, shown: false };
    });
    return { leader: r?.leader ?? null, voided: r?.voided ?? false, stuck: r?.stuck ?? null, hands };
  }
  mine(id: string, seat: number, key: string) { const m = this.m(id); if (m.keys[seat] !== key) throw new Error('key'); return m.pouch[seat]; }
}

const wrap = async <T,>(f: () => T) => { try { return { data: f(), error: null }; } catch (e) { return { data: null, error: (e as Error).message }; } };

async function playRoom(people: number, seed: number, server: Server) {
  let x = seed;
  const rand = () => { x = (x * 1103515245 + 12345) & 0x7fffffff; return x / 0x7fffffff; };
  const api: GsbHostApi = {
    newMatch: async (n) => server.newMatch(n), hostKey: (m) => server.hostKeys.get(m) ?? null,
    openRound: (m, r, l, h) => wrap(() => server.openRound(m, r, l, h)), publicRound: (m, r) => wrap(() => server.publicRound(m, r)),
    killCheck: (m, r, s, h) => wrap(() => server.killCheck(m, r, s, h)), auto: (m, r, s, h) => wrap(() => server.auto(m, r, s, h)),
  };
  let room: GsbRoom = createGsbRoom({ id: 'p0', name: 'P0', at: 0 });
  room = { ...room, seats: [...Array.from({ length: people }, (_, i) => ({ id: `p${i}`, name: `P${i}` })), ...Array(4 - people).fill(null)] };
  room = reduceGsbRoom(room, { t: 'start' }, 0, true)!;
  const hostDispatch = (a: GsbRoomAction) => { const next = reduceGsbRoom(room, a, 0, true); if (next) room = next; };
  const mem = { dealing: null, opened: '', autoAsked: '' };
  const keys: (string | null)[] = [];
  const quiet = new Set<string>(); // seat-round pairs that never show their hand
  const late = new Set<string>(); // seat-round-placeIdx turns left to the server
  const decided = new Set<string>();
  for (let step = 0; step < 6000 && room.phase === 'playing'; step++) {
    now += 950;
    await gsbHostStep(room, api, mem, hostDispatch, now);
    const g = room.game;
    if (!g || room.phase !== 'playing') continue;
    // Nothing secret ever sits in the room's game, the host's included.
    assert.ok(g.players.every((p) => weightOf(p.stones) === 0), 'no pouch in the room');
    if (g.phase === 'place' || g.phase === 'betting') assert.ok(g.players.every((p) => p.placed === null), 'no hand in the room before a showdown');
    const match = room.srv!.match!;
    g.players.forEach((_, s) => { keys[s] ??= server.take(match, s); });
    if (g.phase === 'roundEnd') { if (now >= room.holdUntil) hostDispatch({ t: 'next' }); continue; }
    if (g.phase === 'reveal') {
      for (const s of inHand(g)) {
        const k = `${s}-${g.round}`;
        if (!decided.has(k)) { decided.add(k); if (rand() < 0.1) quiet.add(k); }
        if (!quiet.has(k)) server.reveal(match, g.round, s, keys[s]!);
      }
      // Hidden hands stay hidden in what anyone can read.
      for (const h of server.publicRound(match, g.round).hands) if (quiet.has(`${h.seat}-${g.round}`)) { assert.equal(h.shown, false); if ('gold' in h) server.leaks += 1; }
      if (inHand(g).some((s) => quiet.has(`${s}-${g.round}`))) now += GSB_REVEAL_MS / 4;
      continue;
    }
    const who = actor(g)!;
    // The player decides from the room's public game plus their own pouch (and hand), read with their key.
    const own = server.mine(match, who, keys[who]!);
    const myHand = server.m(match).hands.get(`${g.round}-${who}`)?.hand ?? null;
    const view = { ...g, players: g.players.map((p, i) => (i === who ? { ...p, stones: own, placed: myHand } : p)) };
    if (g.phase === 'place') {
      if (server.m(match).hands.has(`${g.round}-${who}`)) continue; // placed; the host has not relayed it yet
      const lk = `${who}-${g.round}-${g.placeIdx}`;
      if (late.has(lk) || rand() < 0.15) { late.add(lk); now = Math.max(now, room.deadline + 1); continue; }
      const a = chooseGsbAction(view, who, 'normal', 'calc', rand);
      if (a.type !== 'place') throw new Error('expected a placement');
      try { server.place(match, g.round, who, keys[who]!, a.hand); } catch (e) {
        // Before the host has opened the round the server refuses; the player's browser tries again (useGsbSeat).
        if ((e as Error).message !== 'round') throw e;
      }
      continue;
    }
    if (rand() < 0.1) { now = Math.max(now, room.deadline + 1); hostDispatch({ t: 'timeout' }); continue; }
    const a = chooseGsbAction(view, who, 'normal', 'calc', rand);
    const lb = legalBet(g, who);
    assert.ok(lb, 'betting has an actor');
    const next = reduceGsbRoom(room, { t: 'bet', kind: a.type as 'check', amount: 'amount' in a ? a.amount : undefined }, who, false);
    assert.ok(next, `the bet is accepted (${a.type})`);
    room = next;
    const onTable = room.game!.players.reduce((s, p) => s + p.chips, 0) + room.game!.pot + room.game!.carry;
    assert.equal(onTable, 40 * people, 'chips are conserved');
  }
  assert.equal(room.phase, 'finished', 'the room match ends');
  return room.game!.endReason;
}

const rooms = Number(process.argv[2]) || 60;
const server = new Server();
const ends: Record<string, number> = {};
for (let i = 0; i < rooms; i++) { const end = await playRoom(2 + (i % 3), i + 11, server); ends[end ?? '?'] = (ends[end ?? '?'] ?? 0) + 1; }
assert.equal(server.leaks, 0, 'no unshown hand was ever public');
console.log(`금은동 relay checks passed: ${rooms} rooms, ends ${JSON.stringify(ends)}`);
