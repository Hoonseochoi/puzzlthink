// Room checks for 금은동: `npx tsx scripts/gold-silver-bronze/room-check.ts`
// Full AI-match rooms and same-device rooms run to the end on a fake clock; online rooms (stones on the server, a
// full game standing in for it) settle exactly like the server's game, with late placements and late bets.
import assert from 'node:assert/strict';
import { apply, legalBet, newGame, stones, weightOf } from '../../src/lib/goldSilverBronze';
import { createGsbRoom, gsbAutoAction, redactGsbRoom, reduceGsbRoom, type GsbRoom } from '../../src/lib/goldSilverBronzeRoom';
import { chooseGsbAction, gsbFallback } from '../../src/lib/goldSilverBronzeAi';

let now = 1_000_000;
Date.now = () => now;

function runSolo(size: number) {
  let r: GsbRoom = createGsbRoom({ id: 'me', name: '나', at: 0 }, { solo: true, size, level: 'hard' });
  assert.equal(r.seats.length, size);
  assert.equal(r.ai.filter(Boolean).length, size - 1);
  let steps = 0;
  while (r.phase === 'playing' && steps++ < 4000) {
    now += 800;
    const g = r.game!;
    const who = g.phase === 'place' ? g.order[g.placeIdx] : g.phase === 'betting' ? g.bet!.toAct : null;
    if (who === 0 && now >= r.holdUntil) {
      const a = chooseGsbAction(g, 0, 'normal', 'calc');
      const act = a.type === 'place' ? { t: 'place' as const, hand: a.hand } : { t: 'bet' as const, kind: a.type as 'check', amount: 'amount' in a ? a.amount : undefined };
      const next = reduceGsbRoom(r, act, 0, true);
      assert.ok(next, `my legal move is accepted (${JSON.stringify(act)})`);
      r = next;
      continue;
    }
    const auto = gsbAutoAction(r);
    if (auto) r = reduceGsbRoom(r, auto, null, true) ?? r;
  }
  assert.equal(r.phase, 'finished', 'the solo match ends');
  return r;
}
for (let i = 0; i < 30; i++) runSolo(2 + (i % 3));

// Same device: whoever holds the phone acts for the seat whose turn it is.
let local = createGsbRoom({ id: 'me', name: '나', at: 0 }, { local: true, size: 3, names: ['가', '나', '다'] });
assert.deepEqual(local.seats.map((s) => s?.name), ['가', '나', '다']);
let guard = 0;
while (local.phase === 'playing' && guard++ < 4000) {
  now += 2000;
  const g = local.game!;
  if (g.phase === 'roundEnd') { local = reduceGsbRoom(local, { t: 'next' }, 0, true) ?? local; continue; }
  const who = g.phase === 'place' ? g.order[g.placeIdx] : g.bet!.toAct;
  const a = chooseGsbAction(g, who, 'normal', 'calc');
  const act = a.type === 'place' ? { t: 'place' as const, hand: a.hand } : { t: 'bet' as const, kind: a.type as 'check', amount: 'amount' in a ? a.amount : undefined };
  local = reduceGsbRoom(local, act, 0, true) ?? (() => { throw new Error('local move refused'); })();
}
assert.equal(local.phase, 'finished', 'the same-device match ends');

// Online rooms: the stones are on the server. A full game stands in for it; the room's game is blind.
function serverRoom(people: number, seed: number) {
  let x = seed;
  const rand = () => { x = (x * 1103515245 + 12345) & 0x7fffffff; return x / 0x7fffffff; };
  let room = createGsbRoom({ id: 'p0', name: 'P0', at: 0 });
  room = { ...room, seats: [...Array.from({ length: people }, (_, i) => ({ id: `p${i}`, name: `P${i}` })), ...Array(4 - people).fill(null)] };
  room = reduceGsbRoom(room, { t: 'start' }, 0, true)!;
  assert.equal(room.game, null, 'no game until the server match exists');
  assert.ok(room.ai.every((a) => !a), 'rooms are people only');
  assert.equal(reduceGsbRoom(room, { t: 'deal', match: 'm' }, 1, false), null, 'only the host deals');
  room = reduceGsbRoom(room, { t: 'deal', match: 'm' }, 0, true)!;
  const g0 = room.game!;
  assert.ok(g0.blind && g0.players.every((p) => weightOf(p.stones) === 0), 'the room game holds no stones');
  let server = newGame(g0.players.map((p) => p.name), undefined, g0.leader);
  for (let step = 0; step < 3000 && room.phase === 'playing'; step++) {
    now += 3000;
    const g = room.game!;
    if (g.phase === 'roundEnd') { room = reduceGsbRoom(room, { t: 'next' }, 0, true) ?? room; server = server.phase === 'roundEnd' ? apply(server, { type: 'next' }) : server; continue; }
    if (g.phase === 'place') {
      const who = g.order[g.placeIdx];
      assert.equal(reduceGsbRoom(room, { t: 'place', hand: stones(0, 0, 3) }, who, false), null, 'stones never go through the room');
      // Every few turns the player is late: the server puts the lightest legal hand.
      const a = rand() < 0.2 ? gsbFallback(server, who) : chooseGsbAction(server, who, 'normal', 'calc');
      if (a.type !== 'place') throw new Error('expected a placement');
      server = apply(server, a);
      const stuck = server.phase === 'gameOver' && server.endReason === 'followerWeight' ? server.stuck : null;
      assert.equal(reduceGsbRoom(room, { t: 'srvPlace', seat: who, weight: weightOf(a.hand), stuck }, who, false), null, 'only the host relays the server');
      room = reduceGsbRoom(room, { t: 'srvPlace', seat: who, weight: weightOf(a.hand), stuck }, 0, true)!;
      assert.ok(room, 'the relayed weight is accepted');
      continue;
    }
    if (g.phase === 'reveal') {
      const rec = server.history[server.history.length - 1];
      const hands: Record<number, ReturnType<typeof stones>> = {};
      rec.seats.forEach((s) => { if (rec.hands[s]) hands[s] = rec.hands[s]!; });
      room = reduceGsbRoom(room, { t: 'srvReveal', hands, muck: [] }, 0, true)!;
      assert.deepEqual(room.game!.players.map((p) => p.chips), server.players.map((p) => p.chips), 'the room settles like the server game');
      continue;
    }
    const who = g.bet!.toAct;
    if (rand() < 0.15) {
      // Late: a stay, or a die when there is something to call.
      room = { ...room, deadline: now - 1 };
      const lb = legalBet(server, who)!;
      server = apply(server, lb.canCheck ? { type: 'check', player: who } : { type: 'fold', player: who });
      room = reduceGsbRoom(room, { t: 'timeout' }, 0, true)!;
    } else {
      const a = chooseGsbAction(server, who, 'normal', 'calc');
      server = apply(server, a);
      const act = { t: 'bet' as const, kind: a.type as 'check', amount: 'amount' in a ? a.amount : undefined };
      room = reduceGsbRoom(room, act, who, false)!;
    }
    assert.ok(room, 'the bet is accepted');
    if (room.game!.phase !== 'reveal') assert.deepEqual(room.game!.players.map((p) => p.chips), server.players.map((p) => p.chips));
  }
  assert.equal(room.phase, 'finished', 'the room match ends');
  assert.deepEqual(room.game!.winners, server.winners, 'with the same winners as the server game');
  assert.equal(redactGsbRoom(room), room, 'a blind room has nothing to redact');
}
for (let i = 0; i < 40; i++) serverRoom(2 + (i % 3), i + 3);
console.log('금은동 room checks passed');
