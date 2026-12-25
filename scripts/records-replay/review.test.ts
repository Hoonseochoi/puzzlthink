// The 복기 advice and tips: every game is judged, every suggested move is one the game allows, every tip exists in both
// languages and fits a topic the advice can name.
//   node --import ./scripts/records-replay/tsx.mjs --test scripts/records-replay/review.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { Review } from '../../src/lib/replay/review/types';
import { turnsOf } from '../../src/lib/replay/review/games';
import { type Turn, type Verdict, reviewTurns } from '../../src/lib/replay/review/judge';
import { TIP_REFS, readTip } from '../../src/lib/replay/tips';
import type { GameId } from '../../src/lib/stats';
import { makeGames } from './games';

const PACE = { quickMs: 15, deepMs: 40, totalMs: 3000 };
const run = (turns: Turn[]): Review => { const it = reviewTurns(turns, PACE); let r = it.next(); while (!r.done) r = it.next(); return r.value; };
const topics = new Map<string, Set<string>>();

for (const [name, make] of Object.entries(makeGames(4))) {
  const game = name.replace('_three', '') as GameId;
  test(`advice for ${name}`, () => {
    const turns = turnsOf({ game, moves: JSON.parse(JSON.stringify(make())), legacy: null });
    assert.ok(turns?.length, 'my moves are found');
    const review = run(turns);
    assert.ok(review.points.length <= 3 && review.judged <= review.total && review.total === turns.length);
    assert.equal(review.turning >= 0, review.points.length > 0);
    review.points.forEach((p, i) => {
      assert.ok(p.from < p.at && p.drop > 0 && p.drop <= 1, 'a point is a move of the game');
      if (i) assert.ok(p.at > review.points[i - 1].at, 'in the order played');
      assert.equal(p.better.g, game === 'wallgo2' ? 'wallgo' : game);
      topics.set(game, (topics.get(game) ?? new Set()).add(p.topic));
      if (i === review.turning) assert.ok(review.points.every((q) => q.drop <= p.drop), 'the turning point cost the most');
    });
  });
}

test('broken or unknown moves give no advice instead of an error', () => {
  for (const game of Object.keys(TIP_REFS) as GameId[]) assert.equal(turnsOf({ game, moves: { v: 99 }, legacy: null })?.length ?? 0, 0, game);
});

test('the largest drop is the turning point, and a win kept is no miss', () => {
  const v = (best: number, mine: number): Verdict => ({ best, mine, better: { g: 'blind_gomoku', at: 0 }, topic: () => 'unsure' });
  const turn = (at: number, x: Verdict | null, won = false): Turn => ({ at, from: at - 1, judge: () => x, won });
  const slip = run([turn(1, v(0.5, 0.45)), turn(3, v(0.6, 0.3)), turn(5, v(0.5, 0)), turn(7, v(0, 0))]);
  assert.deepEqual([slip.points.map((p) => [p.at, p.kind]), slip.turning], [[[3, 'swing'], [5, 'save']], 1]);
  assert.equal(run([turn(1, v(1, 0.5)), turn(3, null, true)]).points.length, 0);
  assert.equal(run([turn(1, v(1, 0.5)), turn(3, v(0.5, 0.5))]).points[0].kind, 'win');
});

test('a move that cannot be judged is left out, and a game with none left fails', () => {
  const v: Verdict = { best: 0.6, mine: 0.2, better: { g: 'blind_gomoku', at: 0 }, topic: () => 'unsure' };
  const bad = (at: number): Turn => ({ at, from: at - 1, judge: () => { throw new Error('bad move'); } });
  let looks = 0;
  const later: Turn = { at: 5, from: 4, judge: () => { if (looks++) throw new Error('only the longer look fails'); return v; } };
  const r = run([bad(1), { at: 3, from: 2, judge: () => v }, later]);
  assert.deepEqual([r.points.map((p) => p.at), r.turning, r.judged, r.total], [[3], 0, 1, 3]);
  assert.throws(() => run([bad(1), bad(3)]));
});

test('every tip is there in both languages', () => {
  for (const [game, [guide, refs]] of Object.entries(TIP_REFS)) for (const [topic, ref] of Object.entries(refs)) for (const lang of ['ko', 'en'] as const) {
    const tip = readTip(guide, lang, ref);
    assert.ok(tip && tip.title.length > 3 && tip.body.length > 20, `${game} ${topic} ${lang}`);
    assert.doesNotMatch(tip.title + tip.body, /그림|위의 세|\b[A-O]\d\b|\*\*|\b(figure|the picture|diagram)\b|shapes above/i, `${game} ${topic} ${lang} stands without its figure`);
  }
});

test('topics named by the advice have a tip', () => {
  const source = readFileSync(new URL('../../src/lib/replay/review/games.ts', import.meta.url), 'utf8');
  for (const [game, set] of topics) for (const t of set) assert.ok(TIP_REFS[game as GameId]![1][t] && source.includes(`'${t}'`), `${game}: ${t}`);
});
