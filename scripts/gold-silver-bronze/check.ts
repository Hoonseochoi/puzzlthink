// Rules checks for 금은동: `npx tsx scripts/gold-silver-bronze/check.ts`
// The owner's 20 engine tests (games/geumeundong/tests/engine.test.ts in the dev repo), ported from vitest to
// node:assert, plus checks for what the site added: public weights, carried pots, places, and random full games.
import assert from 'node:assert/strict';
import {
  type GameState, type GsbAction, GSB_RULES, RuleError, apply, combosOfWeight, compareHands, legalBet, newGame, oppHandDist,
  oppRemainingRange, places, publicRemaining, ranking, stones, viewFor, weightOf,
} from '../../src/lib/goldSilverBronze';

const ORIGINAL_RULES = { ...GSB_RULES, leaderMin: 1 };
const run = (s: GameState, ...acts: GsbAction[]) => acts.reduce(apply, s);
let checks = 0;
const it = (name: string, fn: () => void) => {
  try { fn(); checks += 1; } catch (e) { console.error(`✗ ${name}`); throw e; }
};
const throwsRule = (fn: () => unknown) => assert.throws(fn, RuleError);

// ── 족보 ──
it('금 개수가 많으면 무게와 무관하게 승리', () => { assert.ok(compareHands(stones(1, 0, 0), stones(0, 4, 2)) > 0); });
it('금이 같으면 은, 은도 같으면 동', () => {
  assert.ok(compareHands(stones(1, 1, 0), stones(1, 0, 5)) > 0);
  assert.ok(compareHands(stones(0, 2, 3), stones(0, 2, 1)) > 0);
  assert.equal(compareHands(stones(0, 2, 1), stones(0, 2, 1)), 0);
});

// ── 조합 ──
it('무게 6의 조합', () => {
  const c = combosOfWeight(6, stones(3, 10, 20));
  assert.ok(c.every((x) => weightOf(x) === 6));
  assert.equal(c.length, 7);
});

// ── 라운드 진행 ──
it('선 3~12g, 후 ±2g 범위 검사', () => {
  const s = newGame(['A', 'B']);
  throwsRule(() => apply(s, { type: 'place', player: 0, hand: stones(0, 0, 2) }));
  throwsRule(() => apply(s, { type: 'place', player: 0, hand: stones(3, 2, 0) })); // 13g
  const s2 = apply(s, { type: 'place', player: 0, hand: stones(1, 1, 0) }); // 5g
  assert.equal(s2.phase, 'place');
  throwsRule(() => apply(s2, { type: 'place', player: 1, hand: stones(0, 0, 2) })); // 2g
  throwsRule(() => apply(s2, { type: 'place', player: 1, hand: stones(2, 1, 0) })); // 8g
  const s3 = apply(s2, { type: 'place', player: 1, hand: stones(2, 0, 1) }); // 7g
  assert.equal(s3.phase, 'betting');
  assert.equal(s3.pot, 6);
  assert.equal(s3.players[0].chips, 37);
});

it('체크-체크 쇼다운, 승자가 판돈 획득', () => {
  const s = run(newGame(['A', 'B']),
    { type: 'place', player: 0, hand: stones(1, 0, 0) },
    { type: 'place', player: 1, hand: stones(0, 2, 1) },
    { type: 'check', player: 0 },
    { type: 'check', player: 1 },
  );
  assert.equal(s.phase, 'roundEnd');
  assert.equal(s.players[0].chips, 43);
  assert.equal(s.players[1].chips, 37);
  assert.deepEqual(s.history[0].hands[1], stones(0, 2, 1));
});

it('베팅-레이즈-콜', () => {
  const s = run(newGame(['A', 'B']),
    { type: 'place', player: 0, hand: stones(0, 3, 0) },
    { type: 'place', player: 1, hand: stones(0, 2, 0) },
    { type: 'bet', player: 0, amount: 5 },
    { type: 'raise', player: 1, amount: 5 },
    { type: 'call', player: 0 },
  );
  assert.equal(s.history[0].pot, 6 + 5 + 10 + 5);
  assert.equal(s.players[0].chips, 40 - 3 - 10 + 26);
});

it('다이 시 손 비공개, 상대가 판돈', () => {
  const s = run(newGame(['A', 'B']),
    { type: 'place', player: 0, hand: stones(0, 0, 4) },
    { type: 'place', player: 1, hand: stones(1, 0, 1) },
    { type: 'bet', player: 0, amount: 4 },
    { type: 'fold', player: 1 },
  );
  assert.ok(s.history[0].hands.every((h) => h === null));
  assert.equal(s.players[0].chips, 40 - 3 - 4 + 10);
  const v = viewFor(s, 0);
  assert.equal(v.players[1].placed, null);
  assert.deepEqual(v.myHands[0], stones(0, 0, 4));
});

it('체크 상황에서는 다이 불가', () => {
  const s = run(newGame(['A', 'B']),
    { type: 'place', player: 0, hand: stones(0, 0, 4) },
    { type: 'place', player: 1, hand: stones(1, 0, 1) },
  );
  throwsRule(() => apply(s, { type: 'fold', player: 0 }));
});

it('무승부는 이월, 다음 라운드 승자가 가져감. 선후 교대', () => {
  let s = run(newGame(['A', 'B']),
    { type: 'place', player: 0, hand: stones(0, 1, 1) },
    { type: 'place', player: 1, hand: stones(0, 1, 1) },
    { type: 'check', player: 0 }, { type: 'check', player: 1 },
    { type: 'next' },
  );
  assert.equal(s.carry, 6);
  assert.equal(s.leader, 1);
  s = run(s, { type: 'place', player: 1, hand: stones(1, 0, 0) }, { type: 'place', player: 0, hand: stones(0, 0, 3) });
  assert.equal(s.pot, 12);
  s = run(s, { type: 'check', player: 1 }, { type: 'check', player: 0 });
  assert.equal(s.players[1].chips, 40 - 6 + 12);
  assert.equal(s.history[1].carried, 6, 'the record says how much was carried in');
});

let sharedGames = 0;
it('모두 올인하고 비겨 아무도 앤티를 못 내면 비긴 사람끼리 판돈을 나누고 이어 간다', () => {
  // 1:1: 40 + 40 in the pot, 40 back each, and the next round opens.
  let s = run(newGame(['A', 'B']),
    { type: 'place', player: 0, hand: stones(1, 1, 0) }, { type: 'place', player: 1, hand: stones(1, 1, 0) },
    { type: 'bet', player: 0, amount: 37 }, { type: 'call', player: 1 },
  );
  assert.deepEqual(s.players.map((p) => p.chips), [40, 40]);
  assert.equal(s.carry, 0);
  assert.deepEqual(s.history[0].shared, { seats: [0, 1], each: 40 });
  s = apply(s, { type: 'next' });
  assert.equal(s.phase, 'place');
  assert.equal(s.round, 2);
  // Three players, two tied at the top: they share, the odd chip waits in the pot, the third is out.
  s = newGame(['A', 'B', 'C']);
  s.players.forEach((p, i) => { p.chips = [10, 10, 11][i]; });
  s = run(s,
    { type: 'place', player: 0, hand: stones(1, 1, 0) }, { type: 'place', player: 1, hand: stones(1, 1, 0) }, { type: 'place', player: 2, hand: stones(0, 2, 1) },
    { type: 'bet', player: 0, amount: 7 }, { type: 'call', player: 1 }, { type: 'call', player: 2 },
  );
  assert.deepEqual(s.players.map((p) => p.chips), [15, 15, 1]);
  assert.equal(s.carry, 0);
  s = apply(s, { type: 'next' });
  assert.equal(s.phase, 'place');
  assert.deepEqual(s.players.map((p) => p.out), [false, false, true]);
  // Somebody can still pay: the pot is carried as before.
  s = newGame(['A', 'B', 'C']);
  s.players.forEach((p, i) => { p.chips = [10, 10, 30][i]; });
  s = run(s,
    { type: 'place', player: 0, hand: stones(1, 1, 0) }, { type: 'place', player: 1, hand: stones(1, 1, 0) }, { type: 'place', player: 2, hand: stones(0, 0, 5) },
    { type: 'bet', player: 0, amount: 7 }, { type: 'call', player: 1 }, { type: 'fold', player: 2 },
  );
  assert.equal(s.carry, 23);
  assert.equal(s.history[0].shared, undefined);
});

it('올인만 하는 무작위 판: 칩이 0인 사람이 이기지 않는다', () => {
  for (let i = 0; i < 900; i++) {
    const n = 2 + (i % 3);
    let s = newGame(Array.from({ length: n }, (_, k) => `P${k}`), undefined, i % n);
    let shared = false;
    for (let step = 0; step < 400 && s.phase !== 'gameOver'; step++) {
      if (s.phase === 'roundEnd') { shared ||= !!s.history.at(-1)!.shared; s = apply(s, { type: 'next' }); continue; }
      if (s.phase === 'place') {
        const who = s.order[s.placeIdx];
        const lw = s.players[s.leader].placedWeight ?? 0;
        const [lo, hi] = who === s.leader ? [3, 3 + (i % 10)] : [Math.max(1, lw - 2), lw + 2];
        const opts = Array.from({ length: hi - lo + 1 }, (_, k) => combosOfWeight(lo + k, s.players[who].stones)).flat();
        s = apply(s, { type: 'place', player: who, hand: opts.reduce((a, b) => (compareHands(b, a) > 0 ? b : a)) }); // the best hand every time: many ties
        continue;
      }
      const who = s.bet!.toAct;
      const lb = legalBet(s, who)!;
      s = apply(s, lb.canBet ? { type: 'bet', player: who, amount: lb.maxAmount } : lb.canRaise ? { type: 'raise', player: who, amount: lb.maxAmount } : lb.canCheck ? { type: 'check', player: who } : { type: 'call', player: who });
      assert.equal(s.players.reduce((a, p) => a + p.chips, 0) + s.pot + s.carry, 40 * n, 'chips are conserved');
    }
    assert.equal(s.phase, 'gameOver', 'the game ends');
    assert.ok(s.winners!.length > 0 && s.winners!.every((w) => s.players[w].chips > 0), 'a winner holds chips');
    if (shared) sharedGames += 1;
  }
  assert.ok(sharedGames > 100, `the rule came up (${sharedGames})`);
});

it('레이즈 최대 2회', () => {
  const s = run(newGame(['A', 'B']),
    { type: 'place', player: 0, hand: stones(0, 0, 3) },
    { type: 'place', player: 1, hand: stones(0, 0, 3) },
    { type: 'bet', player: 0, amount: 1 },
    { type: 'raise', player: 1, amount: 1 },
  );
  assert.equal(legalBet(s, 0)?.canRaise, false);
  assert.equal(legalBet(s, 0)?.canCall, true);
});

it('베팅은 상대 칩(유효 스택)까지만', () => {
  let s = newGame(['A', 'B'], { ...GSB_RULES, startChips: 10 });
  s.players[1].chips = 5;
  s = run(s, { type: 'place', player: 0, hand: stones(0, 0, 3) }, { type: 'place', player: 1, hand: stones(0, 0, 3) });
  assert.equal(legalBet(s, 0)?.maxAmount, 2);
});

// ── 종료 조건 ──
it('후가 범위를 못 맞추면 즉시 종료(무효 라운드)', () => {
  let s = newGame(['A', 'B']);
  s.players[1].stones = stones(0, 0, 2);
  s = apply(s, { type: 'place', player: 0, hand: stones(2, 0, 0) }); // 6g → 4~8 필요
  assert.equal(s.phase, 'gameOver');
  assert.equal(s.endReason, 'followerWeight');
  assert.equal(s.players[0].stones.gold, 3);
  assert.equal(s.stuck, 1, 'the stuck seat is named');
});

it('선이 최소 무게 미만이면 종료, 칩으로 승패', () => {
  let s = newGame(['A', 'B']);
  s.players[1].stones = stones(0, 1, 0);
  s.players[0].chips = 30;
  s = run(s,
    { type: 'place', player: 0, hand: stones(0, 0, 3) },
    { type: 'place', player: 1, hand: stones(0, 1, 0) },
    { type: 'check', player: 0 }, { type: 'check', player: 1 },
    { type: 'next' },
  );
  assert.equal(s.phase, 'gameOver');
  assert.equal(s.endReason, 'leaderWeight');
  assert.deepEqual(s.winners, [1]);
});

it('앤티 불가 시 탈락', () => {
  let s = newGame(['A', 'B']);
  s.players[1].chips = 6;
  s = run(s,
    { type: 'place', player: 0, hand: stones(1, 0, 0) },
    { type: 'place', player: 1, hand: stones(0, 0, 3) },
    { type: 'bet', player: 0, amount: 3 },
    { type: 'call', player: 1 },
    { type: 'next' },
  );
  assert.equal(s.phase, 'gameOver');
  assert.equal(s.endReason, 'lastStanding');
  assert.deepEqual(s.winners, [0]);
});

it('환산 옵션', () => {
  let s = newGame(['A', 'B'], { ...GSB_RULES, convertLeftover: true });
  s.players[1].stones = stones(0, 0, 1);
  s = apply(s, { type: 'place', player: 0, hand: stones(3, 0, 0) });
  assert.deepEqual(s.finalScore, [40 + 49, 40 + 1]);
});

// ── 추리 ──
it('비공개 라운드 후 상대 남은 금 범위', () => {
  let s = run(newGame(['A', 'B']),
    { type: 'place', player: 0, hand: stones(0, 0, 9) },
    { type: 'place', player: 1, hand: stones(3, 0, 0) },
    { type: 'bet', player: 0, amount: 1 },
    { type: 'fold', player: 1 },
    { type: 'next' },
  );
  const r = oppRemainingRange(viewFor(s, 0), 1, null);
  assert.equal(r.gold.min, 0);
  assert.equal(r.gold.max, 3);
  s = run(s,
    { type: 'place', player: 1, hand: stones(0, 0, 3) },
    { type: 'place', player: 0, hand: stones(0, 0, 3) },
    { type: 'check', player: 1 },
  );
  const d = oppHandDist(viewFor(s, 0), 1, 3);
  assert.ok(Math.abs(d.reduce((a, b) => a + b.p, 0) - 1) < 1e-9);
  assert.ok(d.every((x) => weightOf(x.v) === 3));
});

// ── 3인전 ──
it('선 → 후1 → 후2 순서, 다이 후 남은 둘 쇼다운', () => {
  let s = newGame(['A', 'B', 'C']);
  assert.deepEqual(s.order, [0, 1, 2]);
  s = run(s,
    { type: 'place', player: 0, hand: stones(0, 2, 0) },
    { type: 'place', player: 1, hand: stones(1, 0, 0) },
    { type: 'place', player: 2, hand: stones(0, 3, 0) },
  );
  assert.equal(s.phase, 'betting');
  assert.equal(s.pot, 9);
  s = run(s, { type: 'bet', player: 0, amount: 2 }, { type: 'fold', player: 1 }, { type: 'call', player: 2 });
  assert.equal(s.phase, 'roundEnd');
  assert.equal(s.history[0].hands[1], null);
  assert.equal(s.history[0].winner, 2);
  assert.equal(s.players[2].chips, 40 - 5 + 13);
  s = apply(s, { type: 'next' });
  assert.equal(s.leader, 1);
  assert.deepEqual(s.order, [1, 2, 0]);
});

it('레이즈 시 다른 모두 재행동', () => {
  let s = run(newGame(['A', 'B', 'C']),
    { type: 'place', player: 0, hand: stones(0, 0, 3) },
    { type: 'place', player: 1, hand: stones(0, 0, 3) },
    { type: 'place', player: 2, hand: stones(0, 0, 3) },
    { type: 'check', player: 0 },
    { type: 'bet', player: 1, amount: 2 },
    { type: 'call', player: 2 },
  );
  assert.equal(s.phase, 'betting');
  assert.equal(s.bet?.toAct, 0);
  s = apply(s, { type: 'call', player: 0 });
  assert.equal(s.phase, 'roundEnd');
  assert.equal(s.history[0].winner, null);
  assert.equal(s.carry, 15);
});

it('탈락자는 건너뛰고 계속', () => {
  let s = newGame(['A', 'B', 'C']);
  s.players[2].chips = 3;
  s = run(s,
    { type: 'place', player: 0, hand: stones(1, 0, 0) },
    { type: 'place', player: 1, hand: stones(0, 0, 1) },
    { type: 'place', player: 2, hand: stones(0, 0, 1) },
    { type: 'check', player: 0 }, { type: 'check', player: 1 },
    { type: 'next' },
  );
  assert.equal(s.players[2].out, true);
  assert.equal(s.phase, 'place');
  assert.deepEqual(s.order, [1, 0]);
  assert.equal(ranking(s)[2], 2);
});

it('원작 룰은 선 1g 허용', () => {
  const s = newGame(['A', 'B', 'C'], ORIGINAL_RULES);
  assert.equal(apply(s, { type: 'place', player: 0, hand: stones(0, 0, 1) }).phase, 'place');
});

// ── Site additions ──
it('공개 무게: 올린 무게와 남은 무게는 숨긴 패 없이 계산된다', () => {
  let s = apply(newGame(['A', 'B']), { type: 'place', player: 0, hand: stones(1, 1, 0) });
  assert.equal(s.players[0].placedWeight, 5);
  assert.equal(publicRemaining(s, 0), 44);
  s = run(s, { type: 'place', player: 1, hand: stones(0, 0, 4) }, { type: 'check', player: 0 }, { type: 'check', player: 1 }, { type: 'next' });
  assert.equal(publicRemaining(s, 0), 44);
  assert.equal(publicRemaining(s, 1), 45);
  assert.equal(s.players[0].placedWeight, null);
});

it('킬 웨이트: 남은 무게가 범위 아래면 선이 올리는 순간 끝', () => {
  let s = newGame(['A', 'B']);
  s.players[1].stones = stones(0, 2, 1); // 5g
  s.players[0].chips = 45; s.players[1].chips = 35;
  s = apply(s, { type: 'place', player: 0, hand: stones(2, 1, 0) }); // 8g → 6~10
  assert.equal(s.endReason, 'followerWeight');
  assert.deepEqual(s.winners, [0]);
});

it('공동 1위 순위', () => {
  let s = newGame(['A', 'B', 'C']);
  s.players[2].stones = stones(0, 0, 1);
  s = apply(s, { type: 'place', player: 0, hand: stones(2, 0, 0) }); // 6g → 4~8, C has 1g
  assert.equal(s.phase, 'gameOver');
  assert.deepEqual(places(s), [1, 1, 1]);
});

it('포기하면 판돈이 두 번 반환되지 않는다', () => {
  let s = run(newGame(['A', 'B', 'C']),
    { type: 'place', player: 0, hand: stones(0, 1, 1) },
    { type: 'place', player: 1, hand: stones(0, 1, 1) },
    { type: 'place', player: 2, hand: stones(0, 0, 3) },
    { type: 'check', player: 0 }, { type: 'check', player: 1 }, { type: 'check', player: 2 },
  ); // A and B tie: 9 carried
  assert.equal(s.history[0].winner, null, 'A and B tie at the top');
  assert.equal(s.carry, 9);
  s = apply(s, { type: 'next' });
  s = run(s, { type: 'place', player: 1, hand: stones(0, 0, 3) }, { type: 'place', player: 2, hand: stones(0, 0, 3) }, { type: 'place', player: 0, hand: stones(0, 0, 3) });
  s = apply(s, { type: 'forfeit', player: 1 });
  s = apply(s, { type: 'forfeit', player: 2 });
  const total = s.players.reduce((a, p) => a + p.chips, 0);
  assert.ok(total <= 120, `no chips appear from nowhere (${total})`);
});

// Random full games: every move legal, chips conserved, every game ends.
function randomGame(n: number, seed: number) {
  let x = seed;
  const rand = () => { x = (x * 1103515245 + 12345) & 0x7fffffff; return x / 0x7fffffff; };
  let s = newGame(Array.from({ length: n }, (_, i) => `P${i}`));
  for (let step = 0; step < 2000 && s.phase !== 'gameOver'; step++) {
    if (s.phase === 'roundEnd') { s = apply(s, { type: 'next' }); continue; }
    if (s.phase === 'place') {
      const who = s.order[s.placeIdx];
      const lw = s.players[s.leader].placedWeight;
      const [lo, hi] = who === s.leader ? [3, 12] : [Math.max(1, (lw ?? 0) - 2), (lw ?? 0) + 2];
      const opts: ReturnType<typeof stones>[] = [];
      for (let w = lo; w <= hi; w++) opts.push(...combosOfWeight(w, s.players[who].stones));
      assert.ok(opts.length, 'a placer always has a legal hand');
      s = apply(s, { type: 'place', player: who, hand: opts[Math.floor(rand() * opts.length)] });
      continue;
    }
    const who = s.bet?.toAct ?? -1;
    const lb = legalBet(s, who);
    assert.ok(lb, 'betting always has an actor');
    const r = rand();
    if (lb.canRaise && r < 0.25) s = apply(s, { type: 'raise', player: who, amount: 1 + Math.floor(rand() * lb.maxAmount) });
    else if (lb.canBet && r < 0.35) s = apply(s, { type: 'bet', player: who, amount: 1 + Math.floor(rand() * lb.maxAmount) });
    else if (lb.canFold && r < 0.5) s = apply(s, { type: 'fold', player: who });
    else s = apply(s, lb.canCheck ? { type: 'check', player: who } : { type: 'call', player: who });
    const onTable = s.players.reduce((a, p) => a + p.chips, 0) + s.pot + s.carry;
    assert.equal(onTable, 40 * n, 'chips are conserved');
  }
  assert.equal(s.phase, 'gameOver', 'the game ends');
  return s;
}
it('무작위 2~4인전 1,500판', () => {
  for (let i = 0; i < 1500; i++) randomGame(2 + (i % 3), i + 1);
});

// ── Blind mode (rooms): a full game stands in for the server; the blind one sees only weights and reveals ──
function mirrored(n: number, seed: number) {
  let x = seed;
  const rand = () => { x = (x * 1103515245 + 12345) & 0x7fffffff; return x / 0x7fffffff; };
  const names = Array.from({ length: n }, (_, i) => `P${i}`);
  let full = newGame(names, undefined, seed % n);
  let blind = newGame(names, undefined, seed % n, true);
  assert.ok(blind.players.every((p) => weightOf(p.stones) === 0), 'a blind game holds no stones');
  for (let step = 0; step < 3000 && full.phase !== 'gameOver'; step++) {
    if (full.phase === 'roundEnd' && blind.phase === 'reveal') {
      const rec = full.history[full.history.length - 1];
      const hands: Record<number, ReturnType<typeof stones>> = {};
      rec.seats.forEach((st) => { if (rec.hands[st]) hands[st] = rec.hands[st]!; });
      blind = apply(blind, { type: 'reveal', hands, muck: [] });
    }
    if (full.phase === 'roundEnd') { full = apply(full, { type: 'next' }); blind = apply(blind, { type: 'next' }); }
    else if (full.phase === 'place') {
      const who = full.order[full.placeIdx];
      const lw = full.players[full.leader].placedWeight;
      const [lo, hi] = who === full.leader ? [3, 12] : [Math.max(1, (lw ?? 0) - 2), (lw ?? 0) + 2];
      const opts: ReturnType<typeof stones>[] = [];
      for (let w = lo; w <= hi; w++) opts.push(...combosOfWeight(w, full.players[who].stones));
      const hand = opts[Math.floor(rand() * opts.length)];
      full = apply(full, { type: 'place', player: who, hand });
      const stuck = full.phase === 'gameOver' && full.endReason === 'followerWeight' ? full.stuck : null;
      blind = apply(blind, { type: 'placeW', player: who, weight: weightOf(hand), stuck });
    } else {
      const who = full.bet!.toAct;
      const lb = legalBet(full, who)!;
      const r = rand();
      const act: GsbAction = lb.canRaise && r < 0.25 ? { type: 'raise', player: who, amount: 1 + Math.floor(rand() * lb.maxAmount) }
        : lb.canBet && r < 0.35 ? { type: 'bet', player: who, amount: 1 + Math.floor(rand() * lb.maxAmount) }
          : lb.canFold && r < 0.5 ? { type: 'fold', player: who } : lb.canCheck ? { type: 'check', player: who } : { type: 'call', player: who };
      full = apply(full, act);
      blind = apply(blind, act);
    }
    if (blind.phase === 'reveal') continue;
    assert.deepEqual(blind.players.map((p) => p.chips), full.players.map((p) => p.chips), 'blind chips follow the real game');
    assert.equal(blind.phase, full.phase, 'blind phase follows the real game');
  }
  assert.equal(blind.endReason, full.endReason);
  assert.deepEqual(blind.winners, full.winners);
}
it('블라인드 모드 = 실제 게임 (무작위 1,200판)', () => { for (let i = 0; i < 1200; i++) mirrored(2 + (i % 3), i + 7); });

it('블라인드: 범위 밖 무게, 거짓 킬, 다른 무게의 공개는 거절', () => {
  const b = newGame(['A', 'B'], undefined, 0, true);
  throwsRule(() => apply(b, { type: 'placeW', player: 0, weight: 13, stuck: null }));
  throwsRule(() => apply(b, { type: 'placeW', player: 0, weight: 5, stuck: 0 }));
  let s = apply(b, { type: 'placeW', player: 0, weight: 5, stuck: null });
  throwsRule(() => apply(s, { type: 'placeW', player: 1, weight: 8, stuck: null }));
  s = run(s, { type: 'placeW', player: 1, weight: 6, stuck: null }, { type: 'check', player: 0 }, { type: 'check', player: 1 });
  assert.equal(s.phase, 'reveal');
  throwsRule(() => apply(s, { type: 'reveal', hands: { 0: stones(1, 1, 0), 1: stones(0, 0, 5) }, muck: [] }));
  throwsRule(() => apply(s, { type: 'reveal', hands: { 0: stones(1, 1, 0) }, muck: [] }));
});

it('블라인드: 공개하지 않은 사람은 다이 처리, 패는 끝까지 비공개', () => {
  let s = newGame(['A', 'B', 'C'], undefined, 0, true);
  s = run(s, { type: 'placeW', player: 0, weight: 5, stuck: null }, { type: 'placeW', player: 1, weight: 5, stuck: null }, { type: 'placeW', player: 2, weight: 4, stuck: null },
    { type: 'check', player: 0 }, { type: 'check', player: 1 }, { type: 'check', player: 2 });
  s = apply(s, { type: 'reveal', hands: { 0: stones(1, 1, 0), 2: stones(0, 2, 0) }, muck: [1] });
  assert.equal(s.history[0].winner, 0);
  assert.equal(s.history[0].hands[1], null, 'the mucked hand is never shown');
  assert.deepEqual(s.history[0].folders, [1]);
  assert.equal(s.players[0].chips, 40 - 3 + 9);
});

it('블라인드: 킬 웨이트와 선 최소 무게', () => {
  let s = newGame(['A', 'B'], undefined, 0, true);
  s = apply(s, { type: 'placeW', player: 0, weight: 9, stuck: 1 });
  assert.equal(s.endReason, 'followerWeight');
  assert.equal(s.stuck, 1);
  let t = newGame(['A', 'B'], undefined, 0, true);
  t.usedWeight[1] = 47;
  t = run(t, { type: 'placeW', player: 0, weight: 3, stuck: null }, { type: 'placeW', player: 1, weight: 1, stuck: null }, { type: 'check', player: 0 }, { type: 'check', player: 1 },
    { type: 'reveal', hands: { 0: stones(1, 0, 0), 1: stones(0, 0, 1) }, muck: [] }, { type: 'next' });
  assert.equal(t.endReason, 'leaderWeight', 'the next opener has 1 g left');
});

console.log(`금은동 checks passed: ${checks}`);
