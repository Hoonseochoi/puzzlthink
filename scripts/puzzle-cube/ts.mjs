// Lets `node` run this folder's scripts: resolves './engine' to './engine.ts' and '@/…' to 'src/…'.
//   node --import ./scripts/puzzle-cube/ts.mjs --test scripts/puzzle-cube/*.test.ts
import { registerHooks } from 'node:module';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src');
registerHooks({
  resolve(spec, ctx, next) {
    let base = null;
    if (spec.startsWith('@/')) base = path.join(SRC, spec.slice(2));
    else if (spec.startsWith('.') && ctx.parentURL?.startsWith('file:')) base = path.resolve(path.dirname(fileURLToPath(ctx.parentURL)), spec);
    if (base && !existsSync(base)) for (const ext of ['.ts', '.tsx', '/index.ts']) if (existsSync(base + ext)) return next(pathToFileURL(base + ext).href, ctx);
    if (base && spec.startsWith('@/')) return next(pathToFileURL(base).href, ctx);
    return next(spec, ctx);
  },
});
