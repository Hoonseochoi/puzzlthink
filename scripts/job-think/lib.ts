// Shared by the 취업띵크 checkers: lets node import the site's TypeScript (no extensions, '@/' paths), and collects results.
import { createHash } from 'node:crypto';
import { registerHooks } from 'node:module';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
registerHooks({
  resolve(spec, ctx, next) {
    if (spec.startsWith('@/') || spec.startsWith('.')) {
      const base = spec.startsWith('@/') ? join(root, 'src', spec.slice(2)) : resolve(dirname(fileURLToPath(ctx.parentURL!)), spec);
      for (const ext of ['', '.ts', '.tsx', '/index.ts']) if (existsSync(base + ext) && /\.tsx?$/.test(base + ext)) return next(pathToFileURL(base + ext).href, ctx);
    }
    return next(spec, ctx);
  },
});

export const results = new Map<string, string[]>();
/** Records a check of question `id`; any failed check fails the question. */
export function ok(id: string, cond: unknown, msg: string) {
  if (!results.has(id)) results.set(id, []);
  if (!cond) results.get(id)!.push(msg);
}
export const same = (a: unknown[], b: unknown[]) => a.length === b.length && [...a].sort().join('\u0001') === [...b].sort().join('\u0001');

/** Every permutation of 0..n-1. */
export function perms(n: number): number[][] {
  const out: number[][] = [];
  const go = (cur: number[], left: number[]) => { if (!left.length) out.push(cur); else left.forEach((x, i) => go([...cur, x], [...left.slice(0, i), ...left.slice(i + 1)])); };
  go([], Array.from({ length: n }, (_, i) => i));
  return out;
}
/** Every tuple of length n over 0..k-1. */
export function tuples(n: number, k: number): number[][] {
  let out: number[][] = [[]];
  for (let i = 0; i < n; i++) out = out.flatMap((t) => Array.from({ length: k }, (_, x) => [...t, x]));
  return out;
}

/** Names the exam a PDF was made from: changes with any question, choice or explanation of the mock (JobMock.pdf.of). */
export const mockHash = (m: { sections: unknown }) => createHash('sha1').update(JSON.stringify(m.sections)).digest('hex').slice(0, 10);
