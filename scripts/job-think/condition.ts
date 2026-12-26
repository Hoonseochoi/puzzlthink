// 조건추리: every arrangement is enumerated; each condition and choice is written once more as a test next to its exact text.
import { ok, perms, same, tuples } from './lib.ts';
import type { JobQ } from '../../src/content/job/types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- a state is whatever its puzzle's space builds
export type St = any;
export type CondSpec = {
  space: () => St[];
  given: Record<string, (s: St) => boolean>;
  /** Facts stated in the intro or the question itself. */
  extra?: (s: St) => boolean;
  /** must: true in every arrangement; false: false in every one; can: true in at least one (exactly one choice is). count: the number of arrangements. */
  ask: 'must' | 'false' | 'can' | 'count';
  choices?: Record<string, (s: St) => boolean>;
  /** The conditions only work together (참말/거짓말 puzzles): skip the test that each one is needed. */
  whole?: boolean;
  /** ○ or ✕ of the memo board's cell, to check the finished board. */
  cell?: (s: St, row: string, col: string) => boolean;
  /** How to print an arrangement (and what makes two of them the same, for count). */
  show?: (s: St) => string;
};
/** Tokens → places 1..n, one each. */
export const order = (names: string[]) => () => perms(names.length).map((p) => Object.fromEntries(names.map((n, i) => [n, p[i] + 1])));
/** Tokens → k places, one each, some places left empty. */
export const places = (names: string[], k: number) => () => {
  let out: Record<string, number>[] = [{}];
  for (const n of names) out = out.flatMap((s) => Array.from({ length: k }, (_, i) => i + 1).filter((i) => !Object.values(s).includes(i)).map((i) => ({ ...s, [n]: i })));
  return out;
};
/** Tokens → values 1..k, repeats allowed. */
export const free = (names: string[], k: number) => () => tuples(names.length, k).map((t) => Object.fromEntries(names.map((n, i) => [n, t[i] + 1])));
/** Subsets of the names, as {name: boolean}. */
export const subsets = (names: string[]) => () => tuples(names.length, 2).map((t) => Object.fromEntries(names.map((n, i) => [n, !!t[i]])));
/** One name out of the list. */
export const one = (names: string[]) => () => names.map((who) => ({ who }));
export const adj = (a: number, b: number) => Math.abs(a - b) === 1;
/** Neighbours / opposite around a table of n. */
export const ring = (n: number) => ({ next: (a: number, b: number) => [1, n - 1].includes((a - b + n) % n), across: (a: number, b: number) => (a - b + n) % n === n / 2 });
export const countTrue = (xs: boolean[]) => xs.filter(Boolean).length;
export const is = (names: string[], f: (s: St, n: string) => boolean) => Object.fromEntries(names.map((n) => [n, (s: St) => f(s, n)]));

export const solve = (c: CondSpec) => c.space().filter((s) => Object.values(c.given).every((f) => f(s)) && (c.extra?.(s) ?? true));
export const showState = (c: CondSpec, s: St) => c.show?.(s) ?? JSON.stringify(s);

export function checkCondition(qs: JobQ[], specs: Record<string, CondSpec>, strict = true) {
  for (const q of qs) {
    const c = specs[q.id];
    if (!c) { if (strict) ok(q.id, false, 'no spec'); continue; }
    ok(q.id, same(Object.keys(c.given), q.given ?? []), 'given text differs from the spec');
    const sols = solve(c);
    ok(q.id, sols.length > 0, 'no arrangement');
    // every condition must matter: dropping one has to change the set of arrangements
    if (!c.whole) for (const k of Object.keys(c.given)) {
      const rest = Object.fromEntries(Object.entries(c.given).filter(([x]) => x !== k));
      ok(q.id, solve({ ...c, given: rest }).length > sols.length, `condition not needed: ${k}`);
    }
    if (q.board?.kind === 'grid' && q.board.done) {
      const { rows, cols, done } = q.board;
      ok(q.id, done.length === rows.length * cols.length, 'finished board has the wrong size');
      ok(q.id, c.cell, 'no cell test for the board');
      const draw = (s: St, r: string) => cols.map((x) => (c.cell!(s, r, x) ? 'O' : 'X')).join('');
      const lines = rows.map((_, i) => done.slice(i * cols.length, (i + 1) * cols.length));
      if (c.ask === 'count') ok(q.id, same(lines, sols.map((s) => draw(s, ''))), `board: ${sols.map((s) => draw(s, '')).join(' ')}`);
      else ok(q.id, sols.some((s) => rows.map((r) => draw(s, r)).join('') === done), `board: ${rows.map((r) => draw(sols[0], r)).join('')}`);
    }
    if (c.ask === 'count') {
      const n = new Set(sols.map((s) => showState(c, s))).size;
      ok(q.id, parseInt(q.choices[q.answer], 10) === n, `count is ${n}`);
      ok(q.id, new Set(q.choices.map((x) => parseInt(x, 10))).size === q.choices.length, 'repeated count');
      continue;
    }
    ok(q.id, same(Object.keys(c.choices!), q.choices), 'choice text differs from the spec');
    const good = q.choices.filter((x) => { const f = c.choices![x]; return c.ask === 'must' ? sols.every(f) : c.ask === 'false' ? !sols.some(f) : sols.some(f); });
    ok(q.id, good.length === 1 && good[0] === q.choices[q.answer], `right: ${good.join(' / ') || 'none'} (${sols.length} arrangements)`);
    // the finished board shown with the explanation must be one of the arrangements
    if (q.board?.kind === 'slots' && q.board.done && !c.show) {
      const at = Object.fromEntries(q.board.done.map((t, i) => [t, i + 1]).filter(([t]) => t));
      const b = q.board;
      const pos = (n: number) => (b.layout === 'stack' ? b.slots.length + 1 - n : n);
      ok(q.id, sols.some((s) => Object.entries(at).every(([t, i]) => s[t] === undefined || s[t] === pos(i as number))), 'finished board is not an arrangement');
    }
  }
}
