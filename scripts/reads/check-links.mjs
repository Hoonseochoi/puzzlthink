// Every article link of src/lib/reads.ts must land on something: the page is live (not scheduled, not held) and the
// #section exists, in Korean and in English. Also: both lines are written and short enough for the card, and no game
// is listed that is not in the catalogue.
//
//   node scripts/reads/check-links.mjs
//
// The registries under src/content are read as the site reads them: bundled here with rolldown (it comes with vite),
// so a renamed section or an unregistered article fails this check. Takes a few seconds.
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { rolldown } from 'rolldown';

const ROOT = resolve(import.meta.dirname, '../..');
const dir = mkdtempSync(join(tmpdir(), 'reads-check-'));
const MAX = { ko: 30, en: 62 }; // two lines of the card at 360px

try {
  const entry = join(dir, 'entry.ts');
  writeFileSync(entry, `
    export { READS, TOWER_READS } from '@/lib/reads';
    export { GAMES } from '@/lib/gameCatalog';
    export { devlogArticles } from '@/content/devlog';
    export { gtArticles } from '@/content/game-theory';
    export { GUIDES, guidePath } from '@/content/guides';
    export { LEGACY_GUIDES } from '@/content/guides/legacy';
    export { labVariants, variantPath } from '@/content/sudoku-lab';
    export { CUBE_ARTICLES, cubeArticlePath } from '@/content/cube';`);
  const bundle = await rolldown({
    input: entry, platform: 'node', logLevel: 'silent', cwd: ROOT,
    resolve: { alias: { '@': join(ROOT, 'src') }, modules: [join(ROOT, 'node_modules')], extensions: ['.tsx', '.ts', '.jsx', '.mjs', '.js', '.json'] },
    external: /^react(-dom)?(\/|$)/,
    moduleTypes: { '.css': 'empty', '.png': 'empty', '.webp': 'empty', '.svg': 'empty' },
    plugins: [{ name: 'fonts', resolveId: (id) => (id.startsWith('next/font') ? '\0font' : null), load: (id) => (id === '\0font' ? 'const f=()=>({className:"",style:{},variable:""});export default f;export const Noto_Serif_KR=f,Noto_Sans_KR=f,Gowun_Batang=f,Nanum_Pen_Script=f,Black_Han_Sans=f;' : null) }],
  });
  await bundle.write({ dir, format: 'esm', entryFileNames: 'out.mjs', chunkFileNames: 'c-[hash].mjs' });
  symlinkSync(join(ROOT, 'node_modules'), join(dir, 'node_modules'));
  const c = await import(pathToFileURL(join(dir, 'out.mjs')).href);

  // path → { ko: sections, en: sections }; null where the sections are not listed (a legacy guide)
  const pages = new Map();
  const put = (path, a) => pages.set(path, { ko: a.ko?.sections?.map((s) => s.id), en: a.en?.sections?.map((s) => s.id) });
  for (const a of c.devlogArticles()) put(`/devlog/${a.slug}`, a);
  for (const a of c.gtArticles()) put(`/game-theory/${a.slug}`, a);
  for (const v of c.labVariants()) put(c.variantPath(v.slug), v);
  for (const a of c.CUBE_ARTICLES) put(c.cubeArticlePath(a.slug), a);
  for (const g of c.GUIDES) put(c.guidePath(g.game), g);

  const bad = [];
  const games = new Set(c.GAMES.filter((g) => g.hasGuide).map((g) => g.href));
  let n = 0;
  const look = (where, list) => {
    const seen = new Set();
    for (const { href, ko, en } of list) {
      n += 1;
      const say = (why) => bad.push(`${where}  ${href}  ${why}`);
      if (seen.has(href)) say('listed twice');
      seen.add(href);
      if (!ko || [...ko].length > MAX.ko) say(`Korean line: ${ko ? `${[...ko].length} characters` : 'missing'}`);
      if (!en || en.length > MAX.en) say(`English line: ${en ? `${en.length} characters` : 'missing'}`);
      if (/[가-힣]/.test(en)) say('Korean in the English line');
      const [path, id] = href.split('#');
      const page = pages.get(path);
      if (!page) { say('no such live page'); continue; }
      for (const l of ['ko', 'en']) {
        if (!page[l]) say(`no ${l} page`);
        else if (id && !page[l].includes(id)) say(`no #${id} in ${l} (has ${page[l].join(', ')})`);
      }
    }
  };
  for (const [path, lists] of Object.entries(c.READS)) {
    if (!games.has(path)) bad.push(`${path}  is not a game page with a guide`);
    for (const [moment, list] of Object.entries(lists)) look(`${path} ${moment}`, list);
  }
  look('tower', c.TOWER_READS);

  if (bad.length) { console.error(bad.join('\n')); console.error(`\n${bad.length} problem(s) in ${n} links`); process.exitCode = 1; }
  else console.log(`${n} links, ${Object.keys(c.READS).length} games: every page and section is there in ko and en`);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
