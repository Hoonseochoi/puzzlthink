// 도식추리: draws the worked flows from the rules and checks that every reading of them gives the same answer.
//   node scripts/job-think/code.ts --write   → src/content/job/questions/code.data.ts
// A reading: each symbol moves the four places around (any order) or adds −3…+3 to each place (A–Z and 0–9 wrap around).
import { writeFileSync } from 'node:fs';
import { ok, perms, same } from './lib.ts';
import type { CodeFlow, JobQ } from '../../src/content/job/types';

export type Rule = { p: number[] } | { v: number[] };
const step = (c: string, d: number) => (/\d/.test(c) ? String((+c + d + 100) % 10) : String.fromCharCode(65 + ((c.charCodeAt(0) - 65 + d + 260) % 26)));
export const apply = (r: Rule, s: string) => ('p' in r ? r.p.map((i) => s[i]).join('') : [...s].map((c, i) => step(c, r.v[i])).join(''));
export const undo = (r: Rule, s: string) => ('p' in r ? r.p.map((_, i) => s[r.p.indexOf(i)]).join('') : apply({ v: r.v.map((x) => -x) }, s));
const PERMS: Rule[] = perms(4).filter((p) => p.some((x, i) => x !== i)).map((p) => ({ p }));
const VECS: Rule[] = []; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let c = -3; c <= 3; c++) for (let d = -3; d <= 3; d++) if (a || b || c || d) VECS.push({ v: [a, b, c, d] });
const key = (r: Rule) => JSON.stringify(r);

/** Every rule that turns a into b. */
function between(a: string, b: string): Rule[] {
  const out = PERMS.filter((r) => apply(r, a) === b);
  const v = [...a].map((c, i) => { for (let d = -3; d <= 3; d++) if (step(c, d) === b[i]) return d; return null; });
  if (v.every((x) => x !== null) && v.some((x) => x)) out.push({ v: v as number[] });
  return out;
}
/** Every assignment of rules to symbols that fits all the flows. */
export function readings(flows: CodeFlow[]): Record<string, Rule>[] {
  let sols: Record<string, Rule>[] = [{}];
  for (const f of [...flows].sort((a, b) => a.ops.length - b.ops.length)) {
    const next: Record<string, Rule>[] = [], seen = new Set<string>();
    const add = (s: Record<string, Rule>) => { const k = Object.keys(s).sort().map((x) => x + key(s[x])).join(); if (!seen.has(k)) { seen.add(k); next.push(s); } };
    for (const s of sols) {
      const go = (i: number, cur: string, a: Record<string, Rule>) => {
        const last = i === f.ops.length - 1, o = f.ops[i];
        if (i === f.ops.length) { if (cur === f.to) add(a); return; }
        if (a[o]) go(i + 1, apply(a[o], cur), a);
        else if (last) for (const r of between(cur, f.to)) go(i + 1, f.to, { ...a, [o]: r });
        else for (const r of [...PERMS, ...VECS]) go(i + 1, apply(r, cur), { ...a, [o]: r });
      };
      go(0, f.from, s);
    }
    sols = next;
  }
  return sols;
}
export const answers = (flows: CodeFlow[], ask: CodeFlow) => {
  const all = new Set<string>();
  for (const r of readings(flows)) all.add(ask.to === '?' ? ask.ops.reduce((s, o) => apply(r[o], s), ask.from) : [...ask.ops].reverse().reduce((s, o) => undo(r[o], s), ask.to));
  return all;
};

type Group = { rules: Record<string, Rule>; flows: string[][]; asks: { id: string; ops: string[]; back?: boolean }[]; /** Another stretch of the made-up words, for groups whose names give the same one. */ salt?: number };
const P = (s: string): Rule => ({ p: [...s].map((c) => +c - 1) });
const V = (...v: number[]): Rule => ({ v });
export const GROUPS: Record<string, Group> = {
  'code-a': { rules: { '●': V(1, 1, 1, 1), '■': P('4321'), '◆': P('2143') }, flows: [['■'], ['■', '●'], ['●', '◆']], asks: [{ id: 'code-01', ops: ['●', '■'] }, { id: 'code-02', ops: ['◆', '●'] }, { id: 'code-03', ops: ['■', '◆'], back: true }] },
  'code-b': { rules: { '●': V(1, -1, 1, -1), '■': P('3412'), '▲': P('2341') }, flows: [['●', '■'], ['▲', '●'], ['■', '▲']], asks: [{ id: 'code-04', ops: ['■', '●'] }, { id: 'code-05', ops: ['●', '▲'], back: true }, { id: 'code-06', ops: ['▲', '■', '●'] }] },
  'code-c': { rules: { '●': V(2, 0, -1, 1), '■': V(-1, 1, 2, -2), '◆': P('4231'), '▲': P('1324') }, flows: [['●', '◆'], ['▲', '●'], ['◆', '■'], ['■', '▲']], asks: [{ id: 'code-07', ops: ['◆', '●'] }, { id: 'code-08', ops: ['●', '■'], back: true }, { id: 'code-09', ops: ['▲', '■', '◆'] }, { id: 'code-10', ops: ['■', '▲', '●'], back: true }] },
  'gm1-code': { rules: { '●': V(1, 2, -1, -2), '■': P('4321'), '◆': V(2, 1, 1, 2), '▲': P('2143') }, flows: [['●', '■'], ['■', '◆'], ['◆', '▲'], ['▲', '●']], asks: [{ id: 'gm1-code-1', ops: ['■', '●'] }, { id: 'gm1-code-2', ops: ['▲', '◆'], back: true }, { id: 'gm1-code-3', ops: ['◆', '●', '■'] }, { id: 'gm1-code-4', ops: ['●', '▲', '◆'], back: true }] },
  'code-d': { rules: { '●': P('4123'), '■': V(-1, -1, -1, -1), '◆': P('3412') }, flows: [['■'], ['●', '■'], ['■', '◆']], asks: [{ id: 'code-11', ops: ['■', '●'] }, { id: 'code-12', ops: ['◆', '■'] }, { id: 'code-13', ops: ['●', '◆'], back: true }] },
  'code-e': { rules: { '●': V(2, 2, -1, -1), '◆': P('4321'), '▲': P('1432') }, flows: [['◆', '●'], ['●', '▲'], ['▲', '◆']], asks: [{ id: 'code-14', ops: ['●', '◆'] }, { id: 'code-15', ops: ['▲', '●'], back: true }, { id: 'code-16', ops: ['◆', '●', '▲'] }] },
  'code-f': { rules: { '●': V(1, 0, 2, -1), '■': P('3412'), '◆': V(-2, 1, 0, 1), '▲': P('3214') }, flows: [['■', '●'], ['●', '▲'], ['◆', '■'], ['▲', '◆']], asks: [{ id: 'code-17', ops: ['●', '■'] }, { id: 'code-18', ops: ['◆', '●'], back: true }, { id: 'code-19', ops: ['■', '◆', '▲'] }, { id: 'code-20', ops: ['▲', '●', '■'], back: true }] },
  'gm2-code': { salt: 2, rules: { '●': P('2341'), '■': V(2, -1, 1, -2), '◆': P('4231'), '▲': V(1, 1, -1, 2) }, flows: [['●', '■'], ['▲', '●'], ['■', '◆'], ['◆', '▲']], asks: [{ id: 'gm2-code-1', ops: ['■', '●'] }, { id: 'gm2-code-2', ops: ['▲', '◆'], back: true }, { id: 'gm2-code-3', ops: ['●', '▲', '◆'] }, { id: 'gm2-code-4', ops: ['◆', '■', '●'], back: true }] },
  'gm3-code': { salt: 3, rules: { '●': V(-1, 2, -2, 1), '■': P('3412'), '◆': P('1324'), '▲': V(2, 0, 1, -1) }, flows: [['■', '▲'], ['●', '◆'], ['▲', '◆'], ['■', '●']], asks: [{ id: 'gm3-code-1', ops: ['▲', '■'] }, { id: 'gm3-code-2', ops: ['◆', '●'], back: true }, { id: 'gm3-code-3', ops: ['●', '■', '▲'] }, { id: 'gm3-code-4', ops: ['◆', '▲', '■'], back: true }] },
  'gm4-code': { salt: 4, rules: { '●': V(1, 1, -2, -2), '■': P('4123'), '◆': V(-1, 2, 0, 1), '▲': P('3214') }, flows: [['▲', '●'], ['●', '■'], ['■', '◆'], ['◆', '▲']], asks: [{ id: 'gm4-code-1', ops: ['●', '▲'] }, { id: 'gm4-code-2', ops: ['◆', '■'], back: true }, { id: 'gm4-code-3', ops: ['▲', '■', '●'] }, { id: 'gm4-code-4', ops: ['■', '●', '◆'], back: true }] },
  'gm5-code': { salt: 5, rules: { '●': P('2143'), '■': V(-2, 1, 2, -1), '◆': V(1, -1, 0, 2), '▲': P('1432') }, flows: [['●', '◆'], ['■', '▲'], ['▲', '●'], ['◆', '■']], asks: [{ id: 'gm5-code-1', ops: ['◆', '●'] }, { id: 'gm5-code-2', ops: ['▲', '■'], back: true }, { id: 'gm5-code-3', ops: ['■', '●', '◆'] }, { id: 'gm5-code-4', ops: ['●', '▲', '■'], back: true }] },
};
const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export type CodeItem = { group: string; flows: CodeFlow[]; ask: CodeFlow; choices: string[]; steps: string[] };
export function buildCodes(): Record<string, CodeItem> {
  const out: Record<string, CodeItem> = {};
  for (const [g, { rules, flows, asks, salt = 0 }] of Object.entries(GROUPS)) {
    for (let seed = 1; ; seed++) {
      if (seed > 4000) throw new Error(`no flows for ${g}`);
      const rand = rng(seed * 104729 + g.length * 17 + g.charCodeAt(g.length - 1) + salt * 7793);
      // letters D–V and digits 3–6 keep the worked examples from wrapping around; four different characters
      const word = (digits: number): string => { const cs = Array.from({ length: 4 }, (_, i) => (i < digits ? String(3 + Math.floor(rand() * 4)) : String.fromCharCode(68 + Math.floor(rand() * 19)))).sort(() => rand() - 0.5); return new Set(cs).size === 4 ? cs.join('') : word(digits); };
      const fl = flows.map((ops): CodeFlow => { const from = word(rand() < 0.5 ? 1 : 2); return { from, ops, to: ops.reduce((s, o) => apply(rules[o], s), from) }; });
      const made: [string, CodeItem][] = [];
      let good = true;
      for (const a of asks) {
        const src = word(rand() < 0.5 ? 1 : 2);
        const chain = [src]; for (const o of a.ops) chain.push(apply(rules[o], chain[chain.length - 1]));
        const end = chain[chain.length - 1];
        const ask: CodeFlow = a.back ? { from: '?', ops: a.ops, to: end } : { from: src, ops: a.ops, to: '?' };
        const right = a.back ? src : end;
        const all = answers(fl, ask);
        if (all.size !== 1 || !all.has(right)) { good = false; break; }
        // wrong choices: a step skipped, done the wrong way round, or the steps in the wrong order
        const run = (rs: Rule[], s: string, back: boolean) => (back ? [...rs].reverse().reduce((x, r) => undo(r, x), s) : rs.reduce((x, r) => apply(r, x), s));
        const rs = a.ops.map((o) => rules[o]), s0 = a.back ? end : src;
        const flip = (r: Rule): Rule => ('p' in r ? { p: r.p.map((_, i) => r.p.indexOf(i)) } : { v: r.v.map((x) => -x) });
        const near = new Set([run([...rs].reverse(), s0, !!a.back), run(rs, s0, !a.back), ...rs.map((_, i) => run(rs.filter((_, j) => j !== i), s0, !!a.back)), ...rs.map((_, i) => run(rs.map((r, j) => (j === i ? flip(r) : r)), s0, !!a.back)),
          ...[0, 1, 2, 3].flatMap((i) => [1, -1].map((d) => apply(V(...[0, 1, 2, 3].map((x) => (x === i ? d : 0))), right)))]);
        near.delete(right);
        const choices = [right, ...[...near].slice(0, 4)];
        const steps = a.back ? [...chain].reverse() : chain;
        made.push([a.id, { group: g, flows: fl, ask, choices, steps }]);
      }
      if (!good) continue;
      for (const [id, item] of made) out[id] = item;
      break;
    }
  }
  return out;
}

export function checkCode(qs: JobQ[]) {
  const built = buildCodes();
  for (const q of qs) {
    const b = built[q.id];
    if (!q.code || !b) { ok(q.id, false, 'no diagram'); continue; }
    ok(q.id, same(q.choices, b.choices) && JSON.stringify(q.code.flows) === JSON.stringify(b.flows), 'differs from its rules');
    const all = answers(q.code.flows, q.code.ask);
    const good = q.choices.filter((c) => all.has(c));
    ok(q.id, all.size === 1 && good.length === 1 && good[0] === q.choices[q.answer], `readings give: ${[...all].slice(0, 4).join(' ')}`);
  }
}

if (process.argv.includes('--write')) {
  const rows = Object.entries(buildCodes()).map(([id, x]) => `  '${id}': ${JSON.stringify(x)},`);
  writeFileSync(new URL('../../src/content/job/questions/code.data.ts', import.meta.url), `// Generated by scripts/job-think/code.ts --write: the worked flows, the flow asked, the choices (right one first) and the solution's steps.\nimport type { CodeFlow } from '../types';\n\nexport const CODES: Record<string, { group: string; flows: CodeFlow[]; ask: CodeFlow; choices: string[]; steps: string[] }> = {\n${rows.join('\n')}\n};\n`);
  console.log(`${rows.length} diagrams written`);
}
