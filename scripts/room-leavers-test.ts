// Leavers in Realtime room games (roomLeave.ts / roomAway.byeAway): `npx jiti scripts/room-leavers-test.ts`
// Drives the reducers the way the host's browser does (presence → syncSeats, clock → autoAction) and checks that a
// player who drops off for 20 s (or presses 나가기) is skipped, nobody waits for them, the last one in wins, a quick
// return keeps the seat, and a rematch deals everyone in again.
import type { Peer } from '../src/lib/room';
import { BYE_MS, LEFT_AFTER_MS, byeOff, dueOut, isOut } from '../src/lib/roomLeave';
import { type HwpRoom, createHwpRoom, hwpAutoAction, hwpLive, reduceHwpRoom, syncHwpSeats } from '../src/lib/hiddenWordParty';
import { type RoomState, createRoom, reduceRoom, syncSeats as syncWallgo, wallgoAutoAction } from '../src/lib/wallgoRoom';
import { type GyulhapRoom, createGyulhapRoom, gyulhapAutoAction, reduceGyulhapRoom, syncGyulhapSeats } from '../src/lib/gyulhapRoom';
import { AWAY_AFTER_MS, byeAway, seatDueForAway } from '../src/lib/roomAway';
import { createHitStayRoom, hitStayAutoAction, reduceHitStayRoom, syncHitStaySeats } from '../src/lib/hitStayRoom';

let failures = 0, checks = 0;
const ok = (cond: unknown, msg: string) => { checks += 1; if (!cond) { failures += 1; console.error('FAIL', msg); } };
const peer = (i: number): Peer => ({ id: `p${i}`, name: `P${i}`, at: i });
const peers = (...ids: number[]) => ids.map(peer);
/** Pretend `ms` have passed since every seat dropped off. */
const age = <S extends { offSince?: (number | null)[] }>(s: S, ms: number): S => ({ ...s, offSince: (s.offSince ?? []).map((v) => (v == null ? v : v - ms)) });

// ───────────────────────────── 히든 워드 확장판 party (2–6, no AI) ─────────────────────────────
{
  let s: HwpRoom = createHwpRoom(peer(0));
  s = syncHwpSeats(s, peers(0, 1, 2, 3));
  s = reduceHwpRoom(s, { t: 'start', deal: 'deal-1' }, 0, true)!;
  ok(s.phase === 'envelope' && s.players.length === 4, 'party: started with 4');
  for (const i of [0, 1, 2]) s = reduceHwpRoom(s, { t: 'envelope', i }, i, true)!;
  ok(s.phase === 'envelope', 'party: still waiting for the 4th envelope');
  // P3 drops off presence: 19 s → still in; 20 s → out, and the envelope wait is over
  s = syncHwpSeats(s, peers(0, 1, 2));
  ok(s.offSince?.[3] != null && dueOut(s) === null, 'party: offline noted, not yet due');
  ok(hwpAutoAction(age(s, LEFT_AFTER_MS - 1000)) === null, 'party: 19 s keeps the seat');
  // a quick return clears it
  const back = syncHwpSeats(s, peers(0, 1, 2, 3));
  ok(back.offSince?.[3] == null, 'party: back within the limit = seat kept');
  s = age(s, LEFT_AFTER_MS);
  const a = hwpAutoAction(s);
  ok(a?.t === 'out' && a.seat === 3, 'party: due after 20 s');
  s = reduceHwpRoom(s, a!, 0, true)!;
  ok(isOut(s, 3) && s.phase === 'pick' && s.t!.setter !== 3, `party: envelope wait ended, first setter in (${s.phase}, setter ${s.t?.setter})`);
  ok(s.outEvent?.seat === 3 && !s.outEvent.turn, 'party: out line (not their turn)');
  // the setter presses 나가기 while setting → out in BYE_MS, the turn ends at once
  const setter = s.t!.setter;
  s = byeOff(s, setter)!;
  ok(dueOut(s) === null, 'party: 나가기 not due at once (a page change may bring them back)');
  s = age(s, BYE_MS);
  const b = hwpAutoAction(s);
  ok(b?.t === 'out' && b.seat === setter, 'party: 나가기 due after BYE_MS');
  s = reduceHwpRoom(s, b!, 0, true)!;
  ok(s.phase === 'turnEnd' && s.t!.solved === -1 && s.outEvent?.turn, `party: setter left → turn ended (${s.phase})`);
  ok(hwpLive(s).length === 2, 'party: 2 left');
  // an out player who is back cannot act
  ok(reduceHwpRoom(s, { t: 'next' }, setter, false) === null, 'party: out player cannot act');
  s = reduceHwpRoom(s, { t: 'next' }, hwpLive(s)[0], true)!;
  ok(s.phase === 'pick' && !isOut(s, s.t!.setter), `party: next setter skips the leavers (${s.t?.setter})`);
  // a guesser leaves during answers: the last live answer resolves now
  s = reduceHwpRoom(s, { t: 'pick', lock: 'L' }, s.t!.setter, true)!;
  s = { ...s, phase: 'answer', deadline: Date.now() + 75_000 };
  const guesser = hwpLive(s).find((x) => x !== s.t!.setter)!;
  s = syncHwpSeats(s, peers(...hwpLive(s).filter((x) => x !== guesser)));
  s = reduceHwpRoom(age(s, LEFT_AFTER_MS), hwpAutoAction(age(s, LEFT_AFTER_MS))!, 0, true)!;
  ok(s.phase === 'finished', `party: down to 1 → finished (${s.phase})`);
  // rematch: everyone dealt in again
  s = syncHwpSeats(s, peers(0, 1, 2, 3));
  s = reduceHwpRoom(s, { t: 'start', deal: 'deal-2' }, 0, true)!;
  ok(s.phase === 'envelope' && !s.out?.length && s.players.length === 4, 'party: rematch resets leavers');
}

// ───────────────────────────── 벽바둑 1:1:1 (and 1:1) ─────────────────────────────
for (const variant of [1, 2] as const) {
  let s: RoomState = createRoom('three', peer(0), variant);
  s = syncWallgo(s, peers(0, 1, 2));
  s = reduceRoom(s, { t: 'start' }, 0, true)!;
  ok(s.phase === 'placement', `wallgo${variant}: placement`);
  // P2 drops off during placement: their pieces go down by themselves, nobody waits 90 s
  const gone = 2;
  s = syncWallgo(s, peers(0, 1));
  s = age(s, LEFT_AFTER_MS);
  const a = wallgoAutoAction(s)!;
  ok(a?.t === 'out' && a.seat === gone, `wallgo${variant}: due`);
  s = reduceRoom(s, a, null, true)!;
  ok(isOut(s, gone) && s.current !== gone, `wallgo${variant}: not their turn after leaving (${s.current})`);
  let guard = 0;
  while (s.phase === 'placement' && guard++ < 50) s = reduceRoom({ ...s, deadline: 0 }, { t: 'timeout' }, null, true)!;
  ok(s.phase === 'playing', `wallgo${variant}: placement done`);
  ok(s.pieces.filter((p) => p.player === gone).length === s.pieces.filter((p) => p.player === 0).length, `wallgo${variant}: leaver's pieces placed`);
  for (let k = 0; k < 12 && s.phase === 'playing'; k += 1) {
    ok(s.current !== gone, `wallgo${variant}: leaver never gets the turn`);
    s = reduceRoom({ ...s, deadline: 0 }, { t: 'timeout' }, null, true)!;
  }
  if (s.phase === 'playing') {
    // P1 leaves too: P0 wins at once
    s = syncWallgo(s, peers(0));
    s = reduceRoom(age(s, LEFT_AFTER_MS), wallgoAutoAction(age(s, LEFT_AFTER_MS))!, null, true)!;
    ok(s.phase === 'finished' && s.winners?.length === 1 && s.winners[0] === 0, `wallgo${variant}: last one in wins (${s.phase} ${s.winners})`);
  }
  if (s.phase === 'finished') ok(!s.winners?.includes(gone), `wallgo${variant}: a leaver never wins`);
}
{
  let s: RoomState = createRoom('two', peer(0));
  s = syncWallgo(s, peers(0, 1));
  s = reduceRoom(s, { t: 'start' }, 0, true)!;
  s = syncWallgo(s, peers(0));
  s = reduceRoom(age(s, LEFT_AFTER_MS), wallgoAutoAction(age(s, LEFT_AFTER_MS))!, null, true)!;
  ok(s.phase === 'finished' && s.winner === 0, 'wallgo 1:1: the one left wins by forfeit');
}

// ───────────────────────────── 귤합 (2–4) ─────────────────────────────
{
  let s: GyulhapRoom = createGyulhapRoom(peer(0));
  s = syncGyulhapSeats(s, peers(0, 1, 2));
  s = reduceGyulhapRoom(s, { t: 'start' }, 0, true)!;
  ok(s.phase === 'playing' && s.playerCount === 3, 'gyulhap: 3 playing');
  const turn = s.turn;
  s = syncGyulhapSeats(s, peers(...[0, 1, 2].filter((x) => x !== turn)));
  s = age(s, LEFT_AFTER_MS);
  s = reduceGyulhapRoom(s, gyulhapAutoAction(s)!, null, true)!;
  ok(isOut(s, turn) && s.turn !== turn && s.deadline > Date.now(), 'gyulhap: their turn passed at once');
  for (let k = 0; k < 6; k += 1) {
    ok(s.turn !== turn, 'gyulhap: leaver skipped');
    s = reduceGyulhapRoom(s, { t: 'pass' }, s.turn, true)!;
  }
  const other = [0, 1, 2].find((x) => x !== turn && x !== s.turn)!;
  s = syncGyulhapSeats(s, peers(s.turn));
  s = reduceGyulhapRoom(age(s, LEFT_AFTER_MS), gyulhapAutoAction(age(s, LEFT_AFTER_MS))!, null, true)!;
  ok(s.phase === 'finished' && s.reason === 'left' && s.winners.length === 1 && !s.winners.includes(turn) && !s.winners.includes(other), `gyulhap: last one in wins (${s.winners})`);
}

// ───────────────────────────── AI stand-in games: 나가기 hands the seat to the AI in seconds ─────────────────────────────
{
  let s = createHitStayRoom({ id: 'p0', name: 'P0', at: 0 });
  s = syncHitStaySeats(s, peers(0, 1, 2));
  s = reduceHitStayRoom(s, { t: 'start' }, 0, true)!;
  ok(s.phase === 'playing', 'hit-stay: playing');
  const human = s.seats.findIndex((seat, i) => seat?.id === 'p1' && !s.ai[i]);
  s = byeAway(s, human)!;
  ok(s && seatDueForAway(s) === null, 'hit-stay: 나가기 not instant (page change may bring them back)');
  const later = { ...s, offlineSince: s.offlineSince!.map((v) => (v == null ? v : v - 3000)) };
  ok(seatDueForAway(later) === human, 'hit-stay: AI due 3 s after 나가기');
  const act = hitStayAutoAction(later);
  ok(act?.t === 'away', 'hit-stay: host clock hands the seat to the AI');
  // back on presence first: cleared
  const kept = syncHitStaySeats(s, peers(0, 1, 2));
  ok(kept.offlineSince?.[human] == null, 'hit-stay: back in time = seat kept');
  ok(AWAY_AFTER_MS === 20_000, 'away limit unchanged');
}

console.log(`${checks - failures}/${checks} checks passed`);
if (failures) process.exit(1);
