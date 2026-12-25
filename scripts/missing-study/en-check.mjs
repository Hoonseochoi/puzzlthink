// 퍼즐 크라임 EP.2 in English: which Korean strings of the game's screens have no English yet, and which English lines
// are no longer used. Walks everything MansionGame reaches, and episode2.ts. Strings only EP.1 shows are listed in EP1.
//   node scripts/missing-study/en-check.mjs        (exit 1 when something is missing)
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const ROOT = path.resolve(import.meta.dirname, '../..');
const HANGUL = /[ㄱ-ㅎㅏ-ㅣ가-힣]/;
const DIRS = ['src/components/missingStudy', 'src/components/puzzleMansion', 'src/lib/missingStudy'].map((d) => path.join(ROOT, d));
// EP.1's own pictures, lock names and result rows, in files the two episodes share
const EP1 = /episode1\.ts|hangulCipher\.ts|crimeEn\.ts|say\.ts|client\.ts/;
const EP1_DECL = new Set(['PHOTO', 'TARGET_NAME', 'ART', 'MiniMap', 'SceneBgSvg', 'StudyArt']);
const EP1_TEXT = new Set(['06:00 ~ 09:00 걸음 0', '바로주차 · PARKING TICKET']);

const files = new Map();
function load(f) {
  if (files.has(f)) return files.get(f);
  const sf = ts.createSourceFile(f, fs.readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const decl = {}, imp = {}; let def = null;
  const at = (spec) => {
    const b = spec.startsWith('@/') ? path.join(ROOT, 'src', spec.slice(2)) : spec.startsWith('.') ? path.join(path.dirname(f), spec) : null;
    return b && DIRS.some((d) => b.startsWith(d)) ? ['.tsx', '.ts'].map((e) => b + e).find((x) => fs.existsSync(x)) : null;
  };
  for (const s of sf.statements) {
    if (ts.isImportDeclaration(s)) {
      const to = at(s.moduleSpecifier.text), c = s.importClause;
      if (!to || !c) continue;
      if (c.name) imp[c.name.text] = [to, 'default'];
      if (c.namedBindings && ts.isNamedImports(c.namedBindings)) for (const e of c.namedBindings.elements) imp[e.name.text] = [to, (e.propertyName ?? e.name).text];
    } else if (ts.isFunctionDeclaration(s)) {
      const n = s.name?.text ?? 'default'; decl[n] = s;
      if (s.modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword)) def = n;
    } else if (ts.isVariableStatement(s)) for (const d of s.declarationList.declarations) if (ts.isIdentifier(d.name)) decl[d.name.text] = d;
  }
  const v = { decl, imp, def }; files.set(f, v); return v;
}

const need = new Map(), seen = new Set(), queue = [[path.join(DIRS[1], 'MansionGame.tsx'), 'default']];
while (queue.length) {
  let [f, n] = queue.pop();
  const I = load(f); if (n === 'default') n = I.def;
  if (seen.has(f + n) || !I.decl[n]) continue;
  seen.add(f + n);
  const walk = (x) => {
    if (ts.isIdentifier(x)) { if (I.decl[x.text]) queue.push([f, x.text]); else if (I.imp[x.text]) queue.push(I.imp[x.text]); }
    const text = ts.isTemplateExpression(x) ? [x.head.text, ...x.templateSpans.map((p, i) => `{${i}}${p.literal.text}`)].join('') : ts.isStringLiteralLike(x) || ts.isJsxText(x) ? x.text : '';
    if (HANGUL.test(text) && !EP1.test(f) && !EP1_DECL.has(n)) need.set(text, `${path.relative(ROOT, f)} ${n}`);
    ts.forEachChild(x, walk);
  };
  walk(I.decl[n]);
}
const dict = {};
ts.forEachChild(ts.createSourceFile('d', fs.readFileSync(path.join(DIRS[2], 'crimeEn.ts'), 'utf8'), ts.ScriptTarget.Latest, true), function walk(n) {
  if (ts.isPropertyAssignment(n)) dict[n.name.text] = n.initializer.text; else ts.forEachChild(n, walk);
});
// strings the code compares with or cuts out, never shows
const NOT_SHOWN = new Set(['폰', '진술', '탐정', '거울']);
// the invitation card's P.S. is put together in episode2.ts
need.set('추신. 화를 낸 만큼, 풀어 줄 생각이오.', 'episode2.ts');
const missing = [...need].filter(([k]) => !(k in dict) && !NOT_SHOWN.has(k) && !EP1_TEXT.has(k));
const unused = Object.keys(dict).filter((k) => HANGUL.test(k) && !need.has(k));
for (const [k, at] of missing) console.log('no English:', at, '|', k);
for (const k of unused) console.log('not used:', k);
console.log(`${need.size} strings, ${Object.keys(dict).length} in English, ${missing.length} missing, ${unused.length} unused`);
process.exitCode = missing.length ? 1 : 0;
