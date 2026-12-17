import fs from 'node:fs';
import path from 'node:path';

const VIRTUAL = '\0puzzlthink:lucide-icons';
const IMPORT_RE = /import\s*\{([^}]*)\}\s*from\s*['"]lucide-react['"]/g;

/** Every value name src/ imports from lucide-react (type-only names are left out). */
/** @param {string} srcDir @returns {Set<string>} */
function usedIconNames(srcDir) {
  const names = new Set();
  /** @param {string} dir */
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(file);
      else if (/\.(tsx?|jsx?|mts)$/.test(entry.name)) {
        const code = fs.readFileSync(file, 'utf8');
        if (!code.includes('lucide-react')) continue;
        for (const match of code.matchAll(IMPORT_RE)) {
          if (/^\s*type\b/.test(code.slice(match.index + 6))) continue; // import type { … }
          for (const raw of match[1].split(',')) {
            const spec = raw.trim();
            if (!spec || spec.startsWith('type ')) continue;
            names.add(spec.split(/\s+as\s+/)[0].trim());
          }
        }
      }
    }
  };
  walk(srcDir);
  return names;
}

/**
 * lucide-react ships one module per icon, and the bundler gives each icon its own chunk as soon as different client
 * components share different icons: about 70 chunks of 100–500 bytes on every game page, each one more request that
 * can fail. This serves every icon src/ uses from one module instead (so they land in one chunk), built from the same
 * icon data and the same createLucideIcon; anything else imported from lucide-react passes through unchanged.
 */
/** @param {string} root @returns {import('vite').Plugin} */
export default function lucideOneModule(root) {
  /** @type {string | null} */
  let code = null;
  const build = () => {
    const pkg = path.join(root, 'node_modules/lucide-react/dist/esm');
    const index = fs.readFileSync(path.join(pkg, 'lucide-react.js'), 'utf8');
    const fileOf = new Map();
    for (const m of index.matchAll(/export \{([^}]*)\} from '\.\/icons\/([^']+)';/g)) {
      for (const part of m[1].split(',')) {
        const alias = part.trim().match(/^default as (\w+)$/);
        if (alias) fileOf.set(alias[1], m[2]);
      }
    }
    const nodes = new Map();
    const lines = [`import { createLucideIcon } from 'lucide-react';`, `export * from 'lucide-react';`];
    const exportsOf = [];
    for (const name of [...usedIconNames(path.join(root, 'src'))].sort()) {
      const file = fileOf.get(name);
      if (!file) continue; // not an icon (createLucideIcon, Icon, …): the star re-export above carries it
      let icon = nodes.get(file);
      if (!icon) {
        const src = fs.readFileSync(path.join(pkg, 'icons', file), 'utf8');
        const node = src.match(/const __iconNode = (\[[\s\S]*?\]);\n/)?.[1];
        const slug = src.match(/createLucideIcon\("([^"]+)", __iconNode\)/)?.[1];
        if (!node || !slug) throw new Error(`lucide-one-module: can't read ${file}`);
        icon = { id: `i${nodes.size}`, slug, node };
        nodes.set(file, icon);
        lines.push(`const ${icon.id} = createLucideIcon(${JSON.stringify(slug)}, ${node});`);
      }
      exportsOf.push(`${icon.id} as ${name}`);
    }
    lines.push(`export { ${exportsOf.join(', ')} };`);
    return lines.join('\n');
  };
  return {
    name: 'puzzlthink:lucide-one-module',
    enforce: 'pre',
    apply: 'build',
    buildStart() { code = null; },
    resolveId(source, importer) {
      // Browser build only: vinext already rewrites the server builds' lucide imports to per-icon files, and the
      // markup is the same either way (same icon data, same createLucideIcon).
      if (source !== 'lucide-react' || !importer || this.environment?.name !== 'client') return null;
      const file = importer.split('?')[0];
      return file.startsWith(path.join(root, 'src') + path.sep) ? VIRTUAL : null;
    },
    load(id) {
      if (id !== VIRTUAL) return null;
      return (code ??= build());
    },
  };
}
