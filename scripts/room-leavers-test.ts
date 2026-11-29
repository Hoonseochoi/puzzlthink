// The one Realtime room step that waits for everyone with no clock: the 히든 워드 확장판 party's envelope pick.
// `npx jiti scripts/room-leavers-test.ts` — drives the reducer the way the host's browser does (presence → syncSeats,
// clock → autoAction): a player off the room 20 s is not waited for; a quick return is; turns later run on their clocks.
import type { Peer } from '../src/lib/room';
import { LEFT_AFTER_MS } from '../src/lib/roomLeave';
import { type HwpRoom, createHwpRoom, hwpAutoAction, reduceHwpRoom, syncHwpSeats } from '../src/lib/hiddenWordParty';

let failures = 0, checks = 0;
const ok = (cond: unknown, msg: string) => { checks += 1; if (!cond) { failures += 1; console.error('FAIL', msg); } };
const peer = (i: number): Peer => ({ id: `p${i}`, name: `P${i}`, at: i });
const peers = (...ids: number[]) => ids.map(peer);
const age = (s: HwpRoom, ms: number): HwpRoom => ({ ...s, offSince: (s.offSince ?? []).map((v) => (v == null ? v : v - ms)) });

let s: HwpRoom = createHwpRoom(peer(0));
s = syncHwpSeats(s, peers(0, 1, 2, 3));
s = reduceHwpRoom(s, { t: 'start', deal: 'deal-1' }, 0, true)!;
ok(s.phase === 'envelope' && s.players.length === 4, 'started with 4');
for (const i of [0, 1]) s = reduceHwpRoom(s, { t: 'envelope', i }, i, true)!;
// P2 and P3 drop off; P3 comes back in time
s = syncHwpSeats(s, peers(0, 1));
ok(s.offSince?.[2] != null && s.offSince?.[3] != null && s.offSince?.[0] == null, 'offline noted only for seats still picking');
ok(hwpAutoAction(age(s, LEFT_AFTER_MS - 1000)) === null, '19 s: still waited for');
ok(reduceHwpRoom(s, { t: 'noEnvelope', seat: 2 }, 0, true) === null, 'not before the limit');
s = syncHwpSeats(s, peers(0, 1, 3));
ok(s.offSince?.[3] == null && s.offSince?.[2] != null, 'back in time: waited for again');
s = age(s, LEFT_AFTER_MS);
const a = hwpAutoAction(s);
ok(a?.t === 'noEnvelope' && a.seat === 2, '20 s: stop waiting for P2');
ok(reduceHwpRoom(s, { t: 'noEnvelope', seat: 2 }, 1, false) === null, 'only the host decides');
s = reduceHwpRoom(s, a!, 0, true)!;
ok(s.phase === 'envelope' && s.picks[2] === -1, 'P2 plays without an envelope; P3 still picking');
s = reduceHwpRoom(s, { t: 'envelope', i: 3 }, 3, true)!;
ok(s.phase === 'pick' && !s.offSince?.some((v) => v != null), 'everyone else picked → the turns begin');
ok(s.order.includes(2), 'P2 stays in the turn order (their turns run out on the clock)');
ok(reduceHwpRoom(s, { t: 'envelope', i: 4 }, 2, true) === null, 'no envelope once the turns began');
// a P2 setting turn simply times out (turn lost), as for any player who does not pick in time
while (s.phase !== 'finished' && s.t?.setter !== 2) s = reduceHwpRoom({ ...s, deadline: 0 }, { t: 'timeout' }, 0, true)!;
if (s.t?.setter === 2) {
  s = reduceHwpRoom({ ...s, deadline: 0 }, { t: 'timeout' }, 0, true)!;
  ok(s.phase === 'turnEnd' && s.t?.solved === -1, 'P2 setting turn runs out like an unpicked word');
}
// presence noise outside the envelope pick changes nothing
const before = s.v;
ok(syncHwpSeats(s, peers(0)).v === before, 'no tracking outside the envelope pick');
// rematch starts clean
s = syncHwpSeats({ ...s, phase: 'finished' }, peers(0, 1, 2, 3));
s = reduceHwpRoom(s, { t: 'start', deal: 'deal-2' }, 0, true)!;
ok(s.phase === 'envelope' && s.picks.every((p) => p === null) && !s.offSince?.length, 'rematch: everyone picks again');

console.log(`${checks - failures}/${checks} checks passed`);
if (failures) process.exit(1);
