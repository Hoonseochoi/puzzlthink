// Where an episode's answers live: a private folder outside git (the repo and its PRs are public).
//   episode: MS_EPISODE=ep1 (default), ep2 or ep3
//   default: <main checkout>/reports/puzzle-crime-<episode>/ (gitignored), found from any worktree through git
//   override: MS_SECRET_DIR=/some/folder
// It holds episode<N>.secret.ts (answers, reveals, combos, hints, endings), story-bible.md, and the seed SQL that
// build-sql.ts writes (<episode>-seed.sql). Nothing in it may be committed.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Clue, EpisodeBase, EpisodeSecret, Reveal } from '../../src/lib/missingStudy/types';

/** The episode the scripts work on: MS_EPISODE, 'ep1' when unset. */
export function episodeId(): 'ep1' | 'ep2' | 'ep3' {
  const ep = process.env.MS_EPISODE ?? 'ep1';
  if (ep !== 'ep1' && ep !== 'ep2' && ep !== 'ep3') { console.error(`MS_EPISODE=${ep}: expected ep1, ep2 or ep3`); process.exit(2); }
  return ep;
}

export function secretDir(episode: string = episodeId()): string {
  if (process.env.MS_SECRET_DIR) return path.resolve(process.env.MS_SECRET_DIR);
  const common = execSync('git rev-parse --path-format=absolute --git-common-dir', { encoding: 'utf8' }).trim();
  return path.join(path.dirname(common), 'reports', `puzzle-crime-${episode}`);
}

/** The public part of the episode (what the browser ships). */
export async function loadEpisode(episode: string = episodeId()): Promise<EpisodeBase> {
  if (episode === 'ep2') return (await import('../../src/lib/missingStudy/episode2')).EPISODE2;
  if (episode === 'ep3') return (await import('../../src/lib/missingStudy/episode3')).EPISODE3;
  return (await import('../../src/lib/missingStudy/episode1')).EPISODE;
}

/** The private episode file, or a clear error when this machine does not have it. */
/** Any episode's secret, as the generic scripts see it. */
export type AnySecret = Omit<EpisodeSecret<never, { key: unknown; evidence: unknown; endings: unknown }>, 'answers' | 'reveals'>
  & { answers: Partial<Record<string, string[]>>; reveals: Partial<Record<string, Reveal>> };

export async function loadSecret<S extends AnySecret = AnySecret>(episode: string = episodeId()): Promise<{ SECRET: S; dir: string }> {
  const dir = secretDir(episode);
  const name = `episode${episode.slice(2)}.secret.ts`;
  const file = path.join(dir, name);
  if (!fs.existsSync(file)) {
    console.error(`missing ${file}\nThe answers are not in git. Put the private ${name} there, or set MS_SECRET_DIR to its folder.`);
    process.exit(2);
  }
  const mod = (await import(pathToFileURL(file).href)) as { SECRET: S };
  return { SECRET: mod.SECRET, dir };
}

/** Every card's number and the lock that hands it out ('door' for the study's cards, bonus ones included). */
export function cardIndex(episode: EpisodeBase, secret: AnySecret) {
  const num = new Map<string, number>(), gate = new Map<string, string>(), cards = new Map<string, Clue>();
  for (const c of episode.clues) { cards.set(c.id, c); if (c.num) num.set(c.id, c.num); gate.set(c.id, 'door'); }
  for (const [lock, r] of Object.entries(secret.reveals)) {
    for (const c of r?.clues ?? []) { cards.set(c.id, c); if (c.num) num.set(c.id, c.num); gate.set(c.id, lock); }
    for (const g of r?.grant ?? []) gate.set(g, lock);
  }
  // cards a broken statement or a caught move hands out (never combination inputs: no gate needed)
  const extra = [...(secret.statements ?? []).flatMap((st) => st.lines.flatMap((l) => (l.gives ? [l.gives] : []))), ...(secret.watch ?? []).flatMap((w) => (w.card ? [w.card] : []))];
  for (const c of extra) { cards.set(c.id, c); if (c.num) num.set(c.id, c.num); }
  return { num, gate, cards };
}

/** The combinations as the server stores them: n = the two card numbers added up (the sealed ??? number), after = the
 *  locks that must be open before the sealed card shows, and the deduction card numbered n. */
export function sealedCombos(episode: EpisodeBase, secret: AnySecret) {
  const { num, gate } = cardIndex(episode, secret);
  return secret.combos.map((cb) => {
    const a = num.get(cb.a), b = num.get(cb.b);
    if (!a || !b) throw new Error(`combo ${cb.out.id}: ${!a ? cb.a : cb.b} has no number`);
    const n = a + b;
    // a card a statement or a move hands out has no lock: its own id is its gate (the server's ms_met: held)
    return { ...cb, n, after: [...new Set([gate.get(cb.a) ?? cb.a, gate.get(cb.b) ?? cb.b])], out: { ...cb.out, num: n } };
  });
}
