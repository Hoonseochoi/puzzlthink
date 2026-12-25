// The tab's memory of moves (src/lib/replay/log.ts): games of an earlier page load are dropped too, the newest 12 stay.
//   node --import ./scripts/records-replay/tsx.mjs --test scripts/records-replay/log.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';

const P = 'puzzlthink_moves:';
/** A sessionStorage whose keys are its own properties, as in a browser. */
class Store { getItem(k: string) { return (this as Record<string, unknown>)[k] ?? null; } setItem(k: string, v: string) { Object.defineProperty(this, k, { value: v, enumerable: true, configurable: true, writable: true }); } removeItem(k: string) { delete (this as Record<string, unknown>)[k]; } }
const store = new Store(), kept = () => Object.keys(store).filter((k) => k.startsWith(P)).map((k) => k.slice(P.length));
Object.assign(globalThis, { sessionStorage: store });
const { keepPart, takeParts } = await import('../../src/lib/replay/log');

test('keeps the newest 12 games, whichever page load wrote them', () => {
  for (let i = 0; i < 30; i++) store.setItem(`${P}old-${i}`, '[1,2]'); // left by earlier page loads
  store.setItem('something_else', 'x');
  keepPart('now', 1, 'a');
  assert.equal(kept().length, 12);
  assert.ok(kept().includes('now') && store.getItem('something_else') === 'x');
  // A game from before the reload that is still being played moves to the front instead of being dropped.
  const mine = kept().find((k) => k !== 'now')!;
  keepPart(mine, 3, 3);
  for (let i = 0; i < 11; i++) keepPart(`new-${i}`, 1, i);
  assert.equal(kept().length, 12);
  assert.ok(kept().includes(mine) && !kept().includes('now'));
  assert.deepEqual(takeParts(mine, 3), [1, 2, 3]);
  keepPart('new-11', 1, 0);
  assert.equal(takeParts(mine, 3), null);
});

test('a storage that refuses still keeps the game in memory', () => {
  Object.assign(globalThis, { sessionStorage: { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } } });
  keepPart('blocked', 1, 'a'); keepPart('blocked', 2, 'b');
  assert.deepEqual(takeParts('blocked', 2), ['a', 'b']);
});
