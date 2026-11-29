// Where episode 1's answers live: a private folder outside git (the repo and its PRs are public).
//   default: <main checkout>/reports/puzzle-crime-ep1/ (gitignored), found from any worktree through git
//   override: MS_SECRET_DIR=/some/folder
// It holds episode1.secret.ts (answers, reveals, combos, hints, endings), story-bible.md, and the seed SQL that
// build-sql.ts writes (ep1-seed.sql). Nothing in it may be committed.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { EpisodeSecret } from '../../src/lib/missingStudy/types';

export function secretDir(): string {
  if (process.env.MS_SECRET_DIR) return path.resolve(process.env.MS_SECRET_DIR);
  const common = execSync('git rev-parse --path-format=absolute --git-common-dir', { encoding: 'utf8' }).trim();
  return path.join(path.dirname(common), 'reports', 'puzzle-crime-ep1');
}

/** The private episode file, or a clear error when this machine does not have it. */
export async function loadSecret(): Promise<{ SECRET: EpisodeSecret; dir: string }> {
  const dir = secretDir();
  const file = path.join(dir, 'episode1.secret.ts');
  if (!fs.existsSync(file)) {
    console.error(`missing ${file}\nThe answers are not in git. Put the private episode1.secret.ts there, or set MS_SECRET_DIR to its folder.`);
    process.exit(2);
  }
  const mod = (await import(pathToFileURL(file).href)) as { SECRET: EpisodeSecret };
  return { SECRET: mod.SECRET, dir };
}
