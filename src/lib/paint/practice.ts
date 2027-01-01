// Paint it practice: endless boards made in the browser by the same maker and proof as the challenge pool, in small slices
// of work so the page keeps drawing while it looks (an 어려움 board can take a moment).
import type { Board } from './engine';
import { SPECS, attempt, rng, type Level } from './gen';

export async function makePractice(level: Level, seed = Math.floor(Math.random() * 2 ** 31), stop?: { cancelled: boolean }): Promise<{ board: Board; target: number } | null> {
  const r = rng(seed), specs = SPECS[level];
  for (let round = 0; round < 4000; round++) {
    const t0 = performance.now();
    while (performance.now() - t0 < 10) {
      const made = attempt(r, specs[Math.floor(r() * specs.length)], 120_000);
      if (made) return { board: made.board, target: made.sol.min };
    }
    await new Promise((res) => setTimeout(res, 0));
    if (stop?.cancelled) return null;
  }
  return null;
}
