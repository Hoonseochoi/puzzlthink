// The waiting rules of the ask cards. Run: node --test scripts/push/ask.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { afterAsk, ASK_PLACES, byWeight, FIRST_VISIT_OK, isAd, mayAsk, NEVER_ASKED, type AskState } from '../../src/lib/push/askRules.ts';

const N = { waits: [3, 7, 14, 30], shownRest: 1, afterYes: 3, samePlace: 30 };
const DAY = 24 * 3600_000; const T = Date.parse('2026-12-25T12:00:00+09:00');
/** Shown and answered at `at`. */
const ask = (s: AskState, place: Parameters<typeof afterAsk>[1], answer: Parameters<typeof afterAsk>[2], at: number) => afterAsk(afterAsk(s, place, 'shown', N, at), place, answer, N, at);

test('나중에 waits 3, 7, 14, then 30 days, and comes back in another place', () => {
  let s = NEVER_ASKED; let at = T; const places = ['map-taken', 'my-maps'] as const;
  assert.ok(mayAsk(s, 'map-taken', N, at));
  for (const [i, days] of [3, 7, 14, 30, 30].entries()) {
    const place = places[i % 2]; const other = places[(i + 1) % 2];
    s = ask(s, place, 'later', at);
    assert.equal(mayAsk(s, other, N, at + days * DAY - 1), false, `${days} days`);
    assert.equal(mayAsk(s, other, N, at + days * DAY), true, `${days} days`);
    if (days < 30) assert.equal(mayAsk(s, place, N, at + days * DAY), false, 'not the same place');
    at += days * DAY;
  }
});
test('the same place only after 30 days', () => {
  const s = ask(NEVER_ASKED, 'cube-done', 'later', T);
  assert.equal(mayAsk(s, 'cube-done', N, T + 29 * DAY), false); assert.equal(mayAsk(s, 'cube-done', N, T + 30 * DAY), true);
});
test('a no in the browser ends it for good', () => {
  const s = ask(NEVER_ASKED, 'map-taken', 'refused', T);
  for (const p of ['map-taken', 'my-maps', 'cube-done', 'maps-done', 'region-try'] as const) assert.equal(mayAsk(s, p, N, T + 9999 * DAY), false);
});
test('left unanswered: a day; yes: three days before another kind; the browser dialog closed: like 나중에', () => {
  const shown = afterAsk(NEVER_ASKED, 'map-taken', 'shown', N, T);
  assert.equal(mayAsk(shown, 'cube-done', N, T + DAY - 1), false); assert.equal(mayAsk(shown, 'cube-done', N, T + DAY), true);
  const yes = ask(NEVER_ASKED, 'map-taken', 'yes', T);
  assert.equal(mayAsk(yes, 'cube-done', N, T + 2 * DAY), false); assert.equal(mayAsk(yes, 'cube-done', N, T + 3 * DAY), true);
  assert.equal(ask(NEVER_ASKED, 'map-taken', 'dismissed', T).laters, 1);
});
test('one result with several reasons: new games come last; only the two ad kinds are ads', () => {
  assert.deepEqual(byWeight(['new-done', 'cube-done', 'new-done', 'map-taken']), ['cube-done', 'map-taken', 'new-done']);
  assert.deepEqual(Object.entries(ASK_PLACES).filter(([, k]) => isAd(k)).map(([p]) => p), ['new-done', 'episode-done']);
  assert.deepEqual([...FIRST_VISIT_OK], ['episode-done']);
});
