// 산타의 빙판 배달 연습: endless boards made in the browser by the same maker and checks as the challenge pool, in
// small slices of work so the page keeps drawing at full speed while it searches (a 우주산타 board can take a second).
import { judge, randomBoard, rng, SPECS, type Level } from './gen';
import type { Board } from './engine';

export async function makePractice(level: Level, seed = Math.floor(Math.random() * 2 ** 31), stop?: { cancelled: boolean }): Promise<{ board: Board; target: number } | null> {
  const r = rng(seed), specs = SPECS[level];
  // 우주산타 practice stays at the narrower sizes so it fits a phone without scrolling
  const pool = level === 'space' ? specs.filter((s) => s.w <= 9 && s.h <= 10) : specs;
  for (let round = 0; round < 4000; round++) {
    const t0 = performance.now();
    while (performance.now() - t0 < 12) {
      const s = pool[Math.floor(r() * pool.length)];
      const b = randomBoard(r, s);
      const v = judge(b, s, 150_000);
      if (v.ok) return { board: b, target: v.sol.min };
    }
    await new Promise((res) => setTimeout(res, 0));
    if (stop?.cancelled) return null;
  }
  return null;
}
