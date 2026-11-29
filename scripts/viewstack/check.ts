// 시점 쌓기 checks: the solver against a brute force on small boards, then generated boards are unique and solvable.
// Usage: node scripts/viewstack/check.ts [boards per size = 200] [pool.sql to verify]
// 1. Brute force: every height map and glass placement on 3×3 boards (with and without glass and a hidden face),
//    counted independently of countSolutions, including boards with many answers.
// 2. Generator: for each size, `boards` seeds → exactly one build, the answer is solved, the pool string round-trips.
// 3. With a pool file: every row's answer rebuilds the board for its seed.
import { readFileSync } from 'node:fs';
import * as vs from '../../src/lib/viewstack.ts';

const boardsPerSize = Number(process.argv[2] ?? 200);
const poolFile = process.argv[3];
let failures = 0;
const fail = (msg: string) => { failures++; console.error('FAIL', msg); };

/** Independent count: enumerate heights and glass, then colours from whichever views see each cube. */
function brute(p: vs.ViewStackPuzzle, limit = 1e9): number {
  const n = p.size, H = p.height, nn = n * n;
  const shown = (f: vs.Face) => f !== p.hidden;
  let total = 0;
  const heights = new Array<number>(nn).fill(0);
  const build = new Array<number>(nn * H).fill(0);
  const check = () => {
    // Every cube: colour from the views that see it (first solid cube along that view's line).
    let free = 0;
    const want = new Array<number>(nn * H).fill(0);
    const v = (j: number) => build[j] !== 0 && build[j] !== vs.GLASS;
    const claim = (j: number, colour: number) => {
      if (colour === 0) return false;
      if (want[j] && want[j] !== colour) return false;
      want[j] = colour;
      return true;
    };
    // Top.
    for (let i = 0; i < nn; i++) {
      let hit = -1;
      for (let z = H - 1; z >= 0; z--) if (v(z * nn + i)) { hit = z * nn + i; break; }
      if (hit < 0) { if (p.views.top[i] !== 0) return 0; } else if (!claim(hit, p.views.top[i])) return 0;
    }
    const ray = (cells: number[], target: number) => {
      const hit = cells.find(v);
      if (hit === undefined) return target === 0;
      return claim(hit, target);
    };
    for (let z = 0; z < H; z++) {
      for (let c = 0; c < n; c++) {
        const col = Array.from({ length: n }, (_, r) => z * nn + r * n + c);
        if (shown('front') && !ray([...col].reverse(), p.views.front[z * n + c])) return 0;
        if (shown('back') && !ray(col, p.views.back[z * n + n - 1 - c])) return 0;
      }
      for (let r = 0; r < n; r++) {
        const row = Array.from({ length: n }, (_, c) => z * nn + r * n + c);
        if (shown('left') && !ray(row, p.views.left[z * n + r])) return 0;
        if (shown('right') && !ray([...row].reverse(), p.views.right[z * n + n - 1 - r])) return 0;
      }
    }
    for (let j = 0; j < nn * H; j++) if (v(j) && !want[j]) free++;
    return p.colours ** free;
  };
  const rec = (i: number, blocks: number, glass: number) => {
    if (total >= limit) return;
    if (i === nn) {
      if (blocks !== p.blocks || glass !== p.glass) return;
      total += check();
      return;
    }
    // The top view alone says which cells are empty (glass is never on top).
    for (let h = p.views.top[i] ? 1 : 0; h <= (p.views.top[i] ? H : 0); h++) {
      if (blocks + h > p.blocks) break;
      heights[i] = h;
      // Each cube below the top: coloured (marked 1 here, the colour comes from the views) or glass.
      const below = Math.max(0, h - 1);
      for (let m = 0; m < 1 << below; m++) {
        let g = 0;
        for (let z = 0; z < H; z++) build[z * nn + i] = 0;
        for (let z = 0; z < h; z++) { const isG = z < h - 1 && (m & (1 << z)); build[z * nn + i] = isG ? vs.GLASS : 1; if (isG) g++; }
        if (glass + g > p.glass) continue;
        rec(i + 1, blocks + h, glass + g);
      }
      for (let z = 0; z < H; z++) build[z * nn + i] = 0;
    }
    heights[i] = 0;
  };
  rec(0, 0, 0);
  return total;
}

// 1. Solver vs brute force on 3×3 boards, including ones that are not unique.
{
  const rand = vs.rng(424242);
  const configs = [
    { colours: 2, glass: 0, hide: false }, { colours: 3, glass: 0, hide: false }, { colours: 3, glass: 1, hide: false },
    { colours: 2, glass: 1, hide: true }, { colours: 3, glass: 2, hide: true }, { colours: 4, glass: 1, hide: true },
  ];
  let compared = 0, multi = 0;
  for (const cfg of configs) for (let t = 0; t < 60; t++) {
    const n = 3, H = 3, nn = 9;
    const build = new Array<number>(nn * H).fill(0);
    for (let i = 0; i < nn; i++) { const h = Math.floor(rand() * (H + 1)); for (let z = 0; z < h; z++) build[z * nn + i] = 1 + Math.floor(rand() * cfg.colours); }
    const spots: number[] = [];
    for (let i = 0; i < nn; i++) for (let z = 0; z < H - 1; z++) if (build[(z + 1) * nn + i]) spots.push(z * nn + i);
    if (spots.length < cfg.glass) continue;
    for (let g = 0; g < cfg.glass; g++) { const k = Math.floor(rand() * spots.length); build[spots[k]] = vs.GLASS; spots.splice(k, 1); }
    const hidden = cfg.hide ? vs.SIDE_FACES[Math.floor(rand() * 4)] : null;
    const { blocks, glass } = vs.countBlocks(build);
    const p: vs.ViewStackPuzzle = { size: n, height: H, colours: cfg.colours, views: vs.viewsOf(n, H, build), hidden, blocks, glass };
    const want = brute(p);
    const got = vs.countSolutions(p, 1e9);
    if (want !== got) fail(`solver ${got} ≠ brute ${want} on ${vs.encodeBuild(build)} ${JSON.stringify(cfg)} hidden=${hidden}`);
    if (want > 1) multi++;
    if (want < 1) fail(`brute found no build for its own board ${vs.encodeBuild(build)}`);
    compared++;
  }
  console.log(`solver = brute force on ${compared} boards (${multi} with more than one build)`);
}

// 2. Generated boards.
for (const size of vs.VIEWSTACK_SIZES) {
  const rand = vs.rng(1000 + size);
  let ms = 0, slowest = 0, blocks = 0, glassBoards = 0;
  for (let k = 0; k < boardsPerSize; k++) {
    const seed = 1 + Math.floor(rand() * 2_000_000_000);
    const t0 = performance.now();
    const g = vs.generate(size, seed);
    const dt = performance.now() - t0;
    ms += dt; slowest = Math.max(slowest, dt); blocks += g.puzzle.blocks; if (g.puzzle.glass) glassBoards++;
    if (vs.countSolutions(g.puzzle, 3) !== 1) fail(`${size}/${seed} not unique`);
    const solved = vs.solveOne(g.puzzle);
    if (!solved || vs.encodeBuild(solved) !== vs.encodeBuild(g.answer)) fail(`${size}/${seed} solver's build is not the answer`);
    if (!vs.isSolved(g.puzzle, g.answer)) fail(`${size}/${seed} answer not solved`);
    const again = vs.generate(size, seed);
    if (vs.encodePool(again) !== vs.encodePool(g)) fail(`${size}/${seed} not deterministic`);
    if (size <= 3 && brute(g.puzzle, 2) !== 1) fail(`${size}/${seed} brute force disagrees`);
  }
  console.log(`${size}×${size}: ${boardsPerSize} boards unique · avg ${(ms / boardsPerSize).toFixed(1)} ms, slowest ${slowest.toFixed(0)} ms · avg ${(blocks / boardsPerSize).toFixed(1)} cubes · ${glassBoards} with glass`);
}

// 3. A pool file: insert rows ('viewstack', seed, size, 'answer|face').
if (poolFile) {
  const sql = readFileSync(poolFile, 'utf8');
  const rows = [...sql.matchAll(/\('viewstack', (\d+), (\d+), '([0-9]+\|[a-z-]+)'\)/g)];
  for (const [, seed, size, answer] of rows) {
    const g = vs.generate(Number(size), Number(seed));
    if (vs.encodePool(g) !== answer) fail(`pool row ${seed} does not match its board`);
  }
  console.log(`pool: ${rows.length} rows checked`);
}

if (failures) { console.error(`${failures} failure(s)`); process.exit(1); }
console.log('all checks passed');
