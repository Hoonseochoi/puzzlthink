// Checks every question must pass whatever its type, and the counts that show a guessable set.
import { ok } from './lib.ts';
import type { JobQ } from '../../src/content/job/types';

export function checkForm(qs: JobQ[]) {
  for (const q of qs) {
    const n = q.figs?.length ?? q.choices.length;
    ok(q.id, q.answer >= 0 && q.answer < n, 'answer out of range');
    ok(q.id, n === 5 || n === 4, `${n} choices`);
    if (!q.figs) ok(q.id, new Set(q.choices.map((c) => c.replace(/\s/g, ''))).size === n, 'repeated choice');
    ok(q.id, q.why.length > 0 && q.why.every((w) => w.trim()), 'no explanation');
    const own = [...(q.passage ?? []), ...(q.given ?? []), q.intro ?? ''].some((t) => /[①-⑤]/.test(t)); // the text's own ① ②
    ok(q.id, ![...q.why, q.tip ?? ''].some((w) => (!own && /[①②③④⑤]/.test(w)) || /[1-5]번 보기|보기 [1-5]번/.test(w)), 'the explanation names a choice by its number (the order is shuffled)');
    ok(q.id, ((q.why.join('') + (q.tip ?? '')).match(/\*\*/g)?.length ?? 0) % 2 === 0, 'unpaired **');
    for (const t of q.tables ?? []) ok(q.id, t.rows.every((r) => r.length === t.head.length), 'a table row has the wrong number of cells');
    for (const c of q.charts ?? []) ok(q.id, c.series.every((s) => s.v.length === c.x.length), 'a chart series has the wrong number of values');
  }
  // questions of one group stand next to each other and share the same material
  const seen = new Map<string, number>();
  qs.forEach((q, i) => {
    if (!q.group) return;
    const last = seen.get(q.group);
    ok(q.id, last === undefined || last === i - 1, `group ${q.group} is split`);
    if (last !== undefined) ok(q.id, JSON.stringify([qs[last].tables, qs[last].charts, qs[last].passage]) === JSON.stringify([q.tables, q.charts, q.passage]), `group ${q.group}: the material differs`);
    seen.set(q.group, i);
  });
}
/** How often each place holds the key, and how often the right choice is the longest or the shortest one. */
export function places(qs: JobQ[]) {
  const at = [0, 1, 2, 3, 4].map((i) => qs.filter((q) => q.answer === i).length);
  const text = qs.filter((q) => !q.figs && Math.max(...q.choices.map((c) => c.length)) >= 12);
  const only = (f: (...x: number[]) => number) => text.filter((q) => { const l = q.choices.map((c) => c.length), m = f(...l); return l[q.answer] === m && l.filter((x) => x === m).length === 1; }).length;
  return { at, text: text.length, longest: only(Math.max), shortest: only(Math.min) };
}
