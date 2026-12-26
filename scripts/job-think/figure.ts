// 도형추리: builds the 3×3 figures from a rule and checks that no other simple rule gives a different answer.
//   node scripts/job-think/figure.ts --write   → src/content/job/questions/figures.data.ts
// A figure is a string of cells ('1' = black); see FigFamily in src/content/job/types.ts for the cell order.
import { writeFileSync } from 'node:fs';
import { ok } from './lib.ts';
import type { FigFamily, JobQ } from '../../src/content/job/types';

export type Op = { name: string; f: (s: string) => string };
const perm = (name: string, from: number[]): Op => ({ name, f: (s) => from.map((i) => s[i]).join('') });
const invert = (s: string) => [...s].map((c) => (c === '1' ? '0' : '1')).join('');

function geo(fam: FigFamily): Op[] {
  if (fam === 'grid3' || fam === 'grid4') {
    const n = fam === 'grid3' ? 3 : 4;
    const by = (name: string, g: (r: number, c: number) => [number, number]) => perm(name, Array.from({ length: n * n }, (_, i) => { const [r, c] = g(Math.floor(i / n), i % n); return r * n + c; }));
    const m = n - 1;
    const ops = [by('cw90', (r, c) => [m - c, r]), by('r180', (r, c) => [m - r, m - c]), by('ccw90', (r, c) => [c, m - r]), by('flipH', (r, c) => [r, m - c]), by('flipV', (r, c) => [m - r, c]),
      by('right1', (r, c) => [r, (c + n - 1) % n]), by('left1', (r, c) => [r, (c + 1) % n]), by('down1', (r, c) => [(r + n - 1) % n, c]), by('up1', (r, c) => [(r + 1) % n, c])];
    if (n === 3) {
      const ring = [0, 1, 2, 5, 8, 7, 6, 3];
      for (const k of [1, 2, 3, -1, -2, -3]) { const from = Array.from({ length: 9 }, (_, i) => i); ring.forEach((cell, i) => { from[cell] = ring[(i - k + 8) % 8]; }); ops.push(perm(`ring${k}`, from)); }
    }
    return ops;
  }
  const spin = (k: number, len = 8, at = 0) => Array.from({ length: len }, (_, i) => at + ((i - k + len * 8) % len));
  if (fam === 'wheel8') return [...[1, 2, 3, 4, 5, 6, 7].map((k) => perm(`spin${k}`, spin(k))), perm('flipH', [7, 6, 5, 4, 3, 2, 1, 0]), perm('flipV', [3, 2, 1, 0, 7, 6, 5, 4])];
  if (fam === 'wheel16') {
    const out: Op[] = [];
    for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) if (a || b) out.push(perm(`out${a}in${b}`, [...spin(a), ...spin(b, 8, 8)]));
    return out;
  }
  if (fam === 'tri8') return [perm('cw90', spin(2)), perm('r180', spin(4)), perm('ccw90', spin(6)), perm('flipH', [7, 6, 5, 4, 3, 2, 1, 0]), perm('flipV', [3, 2, 1, 0, 7, 6, 5, 4])];
  // tri16: quadrants TL TR BL BR, triangles top right bottom left
  const cell = (q: number, t: number) => q * 4 + t;
  const mk = (name: string, qf: number[], tf: number[]) => perm(name, Array.from({ length: 16 }, (_, i) => cell(qf[Math.floor(i / 4)], tf[i % 4])));
  return [mk('cw90', [2, 0, 3, 1], [3, 0, 1, 2]), mk('r180', [3, 2, 1, 0], [2, 3, 0, 1]), mk('ccw90', [1, 3, 0, 2], [1, 2, 3, 0]), mk('flipH', [1, 0, 3, 2], [0, 3, 2, 1]), mk('flipV', [2, 3, 0, 1], [2, 1, 0, 3])];
}
const cache = new Map<FigFamily, Op[]>();
/** Every one-step change: a move, the colours swapped, both, or nothing. */
export function opsOf(fam: FigFamily): Op[] {
  if (!cache.has(fam)) {
    const g = [{ name: 'same', f: (s: string) => s }, ...geo(fam)];
    cache.set(fam, [...g, ...g.map((o) => ({ name: o.name === 'same' ? 'inv' : `${o.name}+inv`, f: (s: string) => invert(o.f(s)) }))]);
  }
  return cache.get(fam)!;
}
const op = (fam: FigFamily, name: string) => { const o = opsOf(fam).find((x) => x.name === name); if (!o) throw new Error(`${fam}: ${name}`); return o; };
export const MIX: Record<string, (a: string, b: string) => string> = {
  or: (a, b) => [...a].map((x, i) => (x === '1' || b[i] === '1' ? '1' : '0')).join(''), and: (a, b) => [...a].map((x, i) => (x === '1' && b[i] === '1' ? '1' : '0')).join(''),
  xor: (a, b) => [...a].map((x, i) => (x !== b[i] ? '1' : '0')).join(''), xnor: (a, b) => [...a].map((x, i) => (x === b[i] ? '1' : '0')).join(''),
};

/** What the last cell can be under every rule that fits the two finished lines, across the rows and down the columns. */
export function predictions(fam: FigFamily, m: string[]): Set<string> {
  const out = new Set<string>();
  const ops = opsOf(fam);
  for (const lines of [[[0, 1, 2], [3, 4, 5], [6, 7]], [[0, 3, 6], [1, 4, 7], [2, 5]]]) {
    const [l1, l2, last] = lines.map((l) => l.map((i) => m[i]));
    // third from the second, or from the first
    const second = ops.some((o) => o.f(l1[0]) === l1[1] && o.f(l2[0]) === l2[1] && o.f(last[0]) === last[1]);
    for (const o of ops) {
      if (second && o.f(l1[1]) === l1[2] && o.f(l2[1]) === l2[2]) out.add(o.f(last[1]));
      if (o.f(l1[0]) === l1[2] && o.f(l2[0]) === l2[2]) out.add(o.f(last[0]));
    }
    for (const f of Object.values(MIX)) if (f(l1[0], l1[1]) === l1[2] && f(l2[0], l2[1]) === l2[2]) out.add(f(last[0], last[1]));
  }
  return out;
}

type Rule = { fam: FigFamily; dir: 'row' | 'col'; chain?: [string, string]; mix?: string; black: [number, number] };
export const RULES: Record<string, Rule> = {
  'fig-01': { fam: 'grid3', dir: 'row', chain: ['cw90', 'cw90'], black: [3, 4] },
  'fig-02': { fam: 'wheel8', dir: 'row', chain: ['spin2', 'inv'], black: [3, 4] },
  'fig-03': { fam: 'grid3', dir: 'row', mix: 'or', black: [2, 4] },
  'fig-04': { fam: 'grid4', dir: 'col', chain: ['flipH', 'inv'], black: [5, 7] },
  'fig-05': { fam: 'tri8', dir: 'row', chain: ['flipV', 'cw90'], black: [3, 4] },
  'fig-06': { fam: 'grid3', dir: 'row', mix: 'xor', black: [4, 5] },
  'fig-07': { fam: 'wheel8', dir: 'col', chain: ['spin5', 'spin5'], black: [3, 4] },
  'fig-08': { fam: 'tri16', dir: 'row', chain: ['cw90+inv', 'flipH'], black: [6, 9] },
  'fig-09': { fam: 'wheel16', dir: 'row', chain: ['out1in7', 'out1in7'], black: [5, 7] },
  'fig-10': { fam: 'grid4', dir: 'col', mix: 'xnor', black: [7, 9] },
  'fig-11': { fam: 'grid3', dir: 'row', chain: ['ring2', 'ring2+inv'], black: [3, 5] },
  'gm1-fig-1': { fam: 'wheel8', dir: 'row', chain: ['spin3', 'inv'], black: [3, 4] },
  'gm1-fig-2': { fam: 'tri16', dir: 'col', chain: ['flipH', 'ccw90'], black: [6, 8] },
  'gm1-fig-3': { fam: 'grid4', dir: 'row', mix: 'xor', black: [6, 8] },
  'fig-12': { fam: 'wheel8', dir: 'row', chain: ['spin1', 'spin1'], black: [3, 4] },
  'fig-13': { fam: 'grid3', dir: 'row', mix: 'and', black: [5, 6] },
  'fig-14': { fam: 'grid4', dir: 'row', chain: ['right1', 'right1'], black: [5, 7] },
  'fig-15': { fam: 'tri8', dir: 'col', chain: ['ccw90', 'inv'], black: [3, 4] },
  'fig-16': { fam: 'wheel16', dir: 'row', mix: 'or', black: [4, 6] },
  'fig-17': { fam: 'grid3', dir: 'col', chain: ['cw90', 'flipV'], black: [3, 4] },
  'fig-18': { fam: 'wheel16', dir: 'col', chain: ['out2in7', 'out2in7'], black: [5, 7] },
  'fig-19': { fam: 'tri16', dir: 'row', mix: 'xor', black: [6, 8] },
  'fig-20': { fam: 'grid4', dir: 'row', chain: ['up1+inv', 'flipH'], black: [5, 7] },
  'gm2-fig-1': { fam: 'grid3', dir: 'row', chain: ['ccw90', 'inv'], black: [3, 4] },
  'gm2-fig-2': { fam: 'wheel16', dir: 'row', chain: ['out1in6', 'out1in6'], black: [5, 7] },
  'gm2-fig-3': { fam: 'tri8', dir: 'col', mix: 'xor', black: [3, 5] },
  'gm3-fig-1': { fam: 'tri8', dir: 'row', chain: ['cw90', 'flipH'], black: [3, 4] },
  'gm3-fig-2': { fam: 'grid4', dir: 'col', chain: ['ccw90+inv', 'flipV'], black: [5, 7] },
  'gm3-fig-3': { fam: 'wheel16', dir: 'row', mix: 'and', black: [9, 11] },
  'gm4-fig-1': { fam: 'grid4', dir: 'col', chain: ['down1', 'down1'], black: [5, 7] },
  'gm4-fig-2': { fam: 'tri16', dir: 'row', chain: ['r180', 'cw90+inv'], black: [6, 8] },
  'gm4-fig-3': { fam: 'grid3', dir: 'row', mix: 'xnor', black: [4, 5] },
  'gm5-fig-1': { fam: 'wheel8', dir: 'col', chain: ['spin6', 'inv'], black: [3, 4] },
  'gm5-fig-2': { fam: 'grid3', dir: 'row', chain: ['ring1', 'ring1+inv'], black: [3, 5] },
  'gm5-fig-3': { fam: 'grid4', dir: 'row', mix: 'or', black: [4, 6] },
};

const size: Record<FigFamily, number> = { grid3: 9, grid4: 16, wheel8: 8, wheel16: 16, tri8: 8, tri16: 16 };
const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const diff = (a: string, b: string) => [...a].filter((x, i) => x !== b[i]).length;

export function build(id: string): { m: string[]; figs: string[] } {
  const r = RULES[id], n = size[r.fam], geoOps = opsOf(r.fam).filter((o) => o.name !== 'same');
  const line = (a: string, b: string) => (r.chain ? (() => { const x = op(r.fam, r.chain![0]).f(a); return [a, x, op(r.fam, r.chain![1]).f(x)]; })() : [a, b, MIX[r.mix!](a, b)]);
  for (let seed = 1; seed < 20000; seed++) {
    const rand = rng(seed * 7919 + id.length * 31 + [...id].reduce((h, c) => h * 33 + c.charCodeAt(0), 7));
    const fig = () => { const k = r.black[0] + Math.floor(rand() * (r.black[1] - r.black[0] + 1)); const cells = Array.from({ length: n }, (_, i) => i).sort(() => rand() - 0.5).slice(0, k); return Array.from({ length: n }, (_, i) => (cells.includes(i) ? '1' : '0')).join(''); };
    const lines = [0, 1, 2].map(() => line(fig(), fig()));
    const m = r.dir === 'row' ? lines.flat() : [0, 1, 2].flatMap((i) => lines.map((l) => l[i]));
    if (new Set(m).size < 9 || m.some((x) => !x.includes('1') || !x.includes('0'))) continue;
    if (!r.chain && lines.some((l) => [...l[2]].filter((c) => c === '1').length < 2 || diff(l[0], l[2]) < 2)) continue;
    // each start figure must look different after every move, so the rule can be read off
    if (r.chain && r.fam !== 'wheel16' && lines.some((l) => new Set(opsOf(r.fam).map((o) => o.f(l[0]))).size < opsOf(r.fam).length * 0.85)) continue;
    const pred = predictions(r.fam, m);
    if (pred.size !== 1 || !pred.has(m[8])) continue;
    // wrong choices: a neighbouring rule applied to the last line
    const key = m[8], [a, b] = r.dir === 'row' ? [m[6], m[7]] : [m[2], m[5]];
    const near = r.chain ? [invert(key), b, ...geoOps.map((o) => o.f(b)), ...geoOps.map((o) => o.f(a))] : [...Object.values(MIX).map((f) => f(a, b)), invert(key), a, b, ...Array.from({ length: n }, (_, i) => key.slice(0, i) + (key[i] === '1' ? '0' : '1') + key.slice(i + 1))];
    const wrong: string[] = [];
    const pool = [...new Set(near)].filter((x) => x !== key && x.includes('1') && x.includes('0') && !m.slice(0, 8).includes(x));
    const first = r.chain ? pool : pool.filter((x) => diff(x, key) > 1);
    for (const x of [...first.sort(() => rand() - 0.5), ...pool.sort(() => rand() - 0.5)]) if (wrong.length < 4 && !wrong.includes(x)) wrong.push(x);
    if (wrong.length < 4) continue;
    return { m, figs: [key, ...wrong] };
  }
  throw new Error(`no figure for ${id}`);
}

export function checkFigure(qs: JobQ[]) {
  for (const q of qs) {
    const r = RULES[q.id];
    if (!r || !q.matrix || !q.figs) { ok(q.id, false, 'no rule or figure'); continue; }
    const b = build(q.id);
    ok(q.id, q.matrix.length === 9 && q.matrix[8] === null && q.matrix.slice(0, 8).every((c, i) => c?.s === b.m[i] && c.f === r.fam), 'matrix differs from its rule');
    ok(q.id, new Set(q.figs.map((f) => f.s)).size === 5, 'repeated figure');
    const pred = predictions(r.fam, [...q.matrix.slice(0, 8).map((c) => c!.s), '']);
    const good = q.figs.filter((f) => pred.has(f.s));
    ok(q.id, good.length === 1 && good[0].s === q.figs[q.answer].s, `figures that fit some rule: ${good.length}`);
  }
}

if (process.argv.includes('--write')) {
  const rows = Object.keys(RULES).map((id) => { const { m, figs } = build(id); return `  '${id}': { f: '${RULES[id].fam}', m: ${JSON.stringify(m.slice(0, 8))}, c: ${JSON.stringify(figs)} },`; });
  writeFileSync(new URL('../../src/content/job/questions/figures.data.ts', import.meta.url), `// Generated by scripts/job-think/figure.ts --write. m: the eight given figures; c: the choices, the right one first.\nimport type { FigFamily } from '../types';\n\nexport const FIGURES: Record<string, { f: FigFamily; m: string[]; c: string[] }> = {\n${rows.join('\n')}\n};\n`);
  console.log(`${rows.length} figures written`);
}
