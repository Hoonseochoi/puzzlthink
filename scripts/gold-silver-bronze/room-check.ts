// Room checks for 금은동: `npx tsx scripts/gold-silver-bronze/room-check.ts`
// Full AI-match rooms and same-device rooms run to the end on a fake clock; redaction hides every pouch and unshown
// hand and the private part puts back exactly one seat's.
import assert from 'node:assert/strict';
import { weightOf } from '../../src/lib/goldSilverBronze';
import { createGsbRoom, gsbAutoAction, gsbRoomSecret, redactGsbRoom, reduceGsbRoom, withGsbRoomSecret, type GsbRoom } from '../../src/lib/goldSilverBronzeRoom';
import { chooseGsbAction } from '../../src/lib/goldSilverBronzeAi';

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

// Redaction.
let room = createGsbRoom({ id: 'h', name: 'host', at: 0 });
room = { ...room, seats: [{ id: 'h', name: 'host' }, { id: 'g', name: 'guest' }, null, null] };
room = reduceGsbRoom({ ...room, size: 3 }, { t: 'start' }, 0, true)!;
assert.equal(room.seats.length, 3);
now += 5000;
const g0 = room.game!;
const lead = g0.order[0];
const hand = g0.players[lead].stones.gold ? { gold: 1, silver: 1, bronze: 0 } : { gold: 0, silver: 0, bronze: 5 };
if (!room.ai[lead]) room = reduceGsbRoom(room, { t: 'place', hand }, lead, true)!;
else { while (room.game!.players[lead].placedWeight === null) { now += 2500; room = reduceGsbRoom(room, { t: 'ai' }, null, true) ?? room; } }
const red = redactGsbRoom(room);
assert.ok(red.game!.players.every((p) => weightOf(p.stones) === 0 && p.placed === null), 'no pouch or hand leaves the host');
assert.ok(red.game!.players[lead].placedWeight! > 0, 'the weight stays public');
const back = withGsbRoomSecret(red, gsbRoomSecret(room, lead), lead);
assert.deepEqual(back.game!.players[lead].stones, room.game!.players[lead].stones, 'a seat gets its own pouch back');
assert.ok(back.game!.players.every((p, i) => i === lead || weightOf(p.stones) === 0), 'and nobody else’s');
console.log('금은동 room checks passed');
