#!/usr/bin/env node
// Which message namespaces each page sends to the browser.
//
// Messages handed to NextIntlClientProvider are serialized into the page's HTML, so each page sends only what its own
// code can read with useTranslations:
//   - the root layout ([locale]/layout.tsx) sends the SHELL: namespaces read by the layout's own components
//     (header, footer, chats, celebrations ...), which stay mounted from page to page;
//   - each route adds its own on top with <RouteMessages route="...">: the home page in [locale]/page.tsx, every other
//     route in a layout.tsx in its folder (src/app/[locale]/<route>/layout.tsx).
// Namespaces only the server reads (getTranslations: guides, legal pages, intro copy) are never sent.
//
// What a route needs is found by following imports from every file in the route's folder (pages, layouts, ...) and
// collecting useTranslations('Name') calls, server components included, to stay on the safe side.
//
//   node scripts/i18n/client-namespaces.mjs           check: exits 1 if src/i18n/routeNamespaces.ts or a route's
//                                                     layout is out of date
//   node scripts/i18n/client-namespaces.mjs --write   rewrite src/i18n/routeNamespaces.ts and add the missing route
//                                                     layouts (the deploy runs this before building)
//
// useTranslations(variable) is only allowed in the files listed in DYNAMIC, with the namespaces it can take.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '../..');
const APP = join(root, 'src/app/[locale]');
const MAP = join(root, 'src/i18n/routeNamespaces.ts');
const DYNAMIC = { 'src/components/ClearRate.tsx': ['Logic', 'Slitherlink'] };
// Files whose imports are not followed: the page that uses them sends those namespaces itself. 퍼즐의 탑's floor page
// plays one game of many and sends that game's own route namespaces (puzzle-tower/play/[game]/layout.tsx).
// GamePreview draws every game's picture out of the games' own parts; the pictures themselves have no words beyond Common,
// and the header shows them on every page, so what else those parts could say is not sent for them.
const OWN_MESSAGES = new Set(['src/components/puzzleTower/towerGames.tsx', 'src/components/GamePreview.tsx']);
const write = process.argv.includes('--write');
const problems = [];

const SOURCE = /\.(tsx?|jsx?|mjs)$/;
function filesUnder(dir) {
  const out = [];
  for (const f of readdirSync(dir).sort()) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) out.push(...filesUnder(p));
    else if (SOURCE.test(f)) out.push(p);
  }
  return out;
}

function resolveImport(from, spec) {
  let base;
  if (spec.startsWith('@/')) base = join(root, 'src', spec.slice(2));
  else if (spec.startsWith('.')) base = resolve(dirname(from), spec);
  else return null;
  for (const ext of ['', '.tsx', '.ts', '.jsx', '.js', '.mjs', '/index.tsx', '/index.ts', '/index.js']) {
    const p = base + ext;
    if (existsSync(p) && statSync(p).isFile() && SOURCE.test(p)) return p;
  }
  return null;
}

const IMPORT = /(?:import|export)[^'";]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|import\s+['"]([^'"]+)['"]/g;
const fileInfo = new Map(); // file → { ns, imports }
function info(file) {
  let i = fileInfo.get(file);
  if (i) return i;
  const src = readFileSync(file, 'utf8');
  const rel = relative(root, file);
  const ns = new Set();
  for (const m of src.matchAll(/useTranslations\(\s*([^)]*)\)/g)) {
    const arg = m[1].trim();
    const lit = arg.match(/^['"`]([A-Za-z0-9_.]+)['"`]$/);
    const names = lit ? [lit[1].split('.')[0]] : DYNAMIC[rel];
    if (!names) { problems.push(`${rel}: useTranslations(${arg}) — add the namespaces it can take to DYNAMIC in scripts/i18n/client-namespaces.mjs`); continue; }
    names.forEach((n) => ns.add(n));
  }
  const imports = [];
  if (!OWN_MESSAGES.has(rel)) for (const m of src.matchAll(IMPORT)) {
    const r = resolveImport(file, m[1] || m[2] || m[3]);
    if (r) imports.push(r);
  }
  i = { ns, imports };
  fileInfo.set(file, i);
  return i;
}

function namespacesFrom(entries) {
  const seen = new Set();
  const ns = new Set();
  const stack = [...entries];
  while (stack.length) {
    const f = stack.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    const i = info(f);
    i.ns.forEach((n) => ns.add(n));
    stack.push(...i.imports);
  }
  return ns;
}

const messages = ['ko', 'en'].map((l) => JSON.parse(readFileSync(join(root, `src/messages/${l}.json`), 'utf8')));
const known = (n) => messages.some((m) => n in m);

// The shell: the root layout and the other files directly in [locale] except the home page (og image, not-found ...).
const topFiles = readdirSync(APP).map((f) => join(APP, f)).filter((p) => statSync(p).isFile() && SOURCE.test(p));
const shell = namespacesFrom(topFiles.filter((p) => !/\/page\.[jt]sx?$/.test(p)));

// Routes: '' is the home page; every other one is a folder in [locale] (its layout covers all its pages).
const routes = { '': [join(APP, 'page.tsx')] };
for (const d of readdirSync(APP).sort()) if (statSync(join(APP, d)).isDirectory()) routes[d] = filesUnder(join(APP, d));
const extra = {};
for (const [route, entries] of Object.entries(routes)) {
  const ns = [...namespacesFrom(entries)].filter((n) => !shell.has(n) && known(n)).sort();
  if (ns.length) extra[route] = ns;
}
for (const n of [...shell].filter((n) => !known(n))) shell.delete(n);

const quote = (a) => `[${a.map((n) => `'${n}'`).join(', ')}]`;
const mapText = `// Generated by scripts/i18n/client-namespaces.mjs --write (the deploy runs it): don't edit by hand.
// Message namespaces each page sends to the browser. SHELL: the root layout's own components, sent on every page.
// ROUTE: what a route's code adds (the key is its folder in src/app/[locale], '' the home page), sent by
// <RouteMessages> in that route's layout.tsx (the home page: in page.tsx).
export const SHELL_NAMESPACES: readonly string[] = ${quote([...shell].sort())};

export const ROUTE_NAMESPACES: Readonly<Record<string, readonly string[]>> = {
${Object.entries(extra).map(([r, ns]) => `  '${r}': ${quote(ns)},`).join('\n')}
};
`;

const layoutText = (route) => `import RouteMessages from '@/i18n/RouteMessages';

// Generated by scripts/i18n/client-namespaces.mjs: sends this route's message namespaces to the browser.
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <RouteMessages route="${route}" locale={locale}>{children}</RouteMessages>;
}
`;

const current = existsSync(MAP) ? readFileSync(MAP, 'utf8') : '';
if (current !== mapText) {
  if (write) { writeFileSync(MAP, mapText); console.log(`wrote ${relative(root, MAP)}`); }
  else problems.push(`${relative(root, MAP)} is out of date — run node scripts/i18n/client-namespaces.mjs --write`);
}

// Every route that adds namespaces must render <RouteMessages route="...">.
for (const route of Object.keys(extra)) {
  const file = route === '' ? join(APP, 'page.tsx') : join(APP, route, 'layout.tsx');
  const rel = relative(root, file);
  const marker = `<RouteMessages route="${route}"`;
  if (existsSync(file)) {
    if (!readFileSync(file, 'utf8').includes(marker)) problems.push(`${rel} must wrap its content in ${marker} locale={locale}> (from '@/i18n/RouteMessages')`);
  } else if (route !== '' && write) {
    writeFileSync(file, layoutText(route));
    console.log(`added ${rel}`);
  } else problems.push(`${rel} is missing — run node scripts/i18n/client-namespaces.mjs --write`);
}

if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
const size = (ns) => ns.reduce((s, n) => s + Buffer.byteLength(JSON.stringify(messages[0][n] ?? {})), 0);
const all = Object.keys(messages[0]).length;
console.log(`ok: shell ${shell.size} namespaces (${size([...shell])} B ko), ${Object.keys(extra).length} routes add their own (largest ${Math.max(...Object.values(extra).map(size))} B); ${all} in the dictionary`);
