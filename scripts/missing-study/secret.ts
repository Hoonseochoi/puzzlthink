// Where episode 1's answers live: a private folder outside git (the repo and its PRs are public).
//   default: <main checkout>/reports/puzzle-crime-ep1/ (gitignored), found from any worktree through git
//   override: MS_SECRET_DIR=/some/folder
// It holds episode1.secret.ts (answers, reveals, combos, hints, endings), story-bible.md, and the seed SQL that
// build-sql.ts writes (ep1-seed.sql). Nothing in it may be committed.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Clue, Episode, EpisodeSecret } from '../../src/lib/missingStudy/types';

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

/** Every card's number and the lock that hands it out ('door' for the study's cards, bonus ones included). */
export function cardIndex(episode: Episode, secret: EpisodeSecret) {
  const num = new Map<string, number>(), gate = new Map<string, string>(), cards = new Map<string, Clue>();
  for (const c of episode.clues) { cards.set(c.id, c); if (c.num) num.set(c.id, c.num); gate.set(c.id, 'door'); }
  for (const [lock, r] of Object.entries(secret.reveals)) {
    for (const c of r.clues ?? []) { cards.set(c.id, c); if (c.num) num.set(c.id, c.num); gate.set(c.id, lock); }
    for (const g of r.grant ?? []) gate.set(g, lock);
  }
  // cards a broken statement or a caught move hands out (never combination inputs: no gate needed)
  const extra = [...(secret.statements ?? []).flatMap((st) => st.lines.flatMap((l) => (l.gives ? [l.gives] : []))), ...(secret.watch ?? []).map((w) => w.card)];
  for (const c of extra) { cards.set(c.id, c); if (c.num) num.set(c.id, c.num); }
  return { num, gate, cards };
}

/** The combinations as the server stores them: n = the two card numbers added up (the sealed ??? number), after = the
 *  locks that must be open before the sealed card shows, and the deduction card numbered n. */
export function sealedCombos(episode: Episode, secret: EpisodeSecret) {
  const { num, gate } = cardIndex(episode, secret);
  return secret.combos.map((cb) => {
    const a = num.get(cb.a), b = num.get(cb.b);
    if (!a || !b) throw new Error(`combo ${cb.out.id}: ${!a ? cb.a : cb.b} has no number`);
    const n = a + b;
    return { ...cb, n, after: [...new Set([gate.get(cb.a)!, gate.get(cb.b)!])], out: { ...cb.out, num: n } };
  });
}
