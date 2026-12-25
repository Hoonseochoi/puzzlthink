// The puzzle-cube loader plus .tsx (the guide files draw boards), for this folder's tests:
//   node --import ./scripts/records-replay/tsx.mjs --test scripts/records-replay/*.test.ts
import '../puzzle-cube/ts.mjs';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

registerHooks({
  load(url, ctx, next) {
    if (!/\.tsx?$/.test(url) || url.includes('/node_modules/')) return next(url, ctx);
    const { outputText } = ts.transpileModule(readFileSync(fileURLToPath(url), 'utf8'), { fileName: fileURLToPath(url), compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, verbatimModuleSyntax: false } });
    return { format: 'module', source: outputText, shortCircuit: true };
  },
});
