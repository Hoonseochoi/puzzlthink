// One-off search for the fixed boards of 「사라진 퍼즐 작가의 서재」 (run once, results pasted into
// src/lib/missingStudy/puzzles.ts and the answers into the private episode1.secret.ts, see ./secret.ts).
// The 비나이로 (바다문) and 스타배틀 (스크랩) boards came from the site's engines: binairo generate(6, 8) with givens
// added back from its answer (rng 77) until 12 show, and starbattle generate(6, 4); check.ts re-proves both.
// node --import ./scripts/missing-study/resolve-ts.mjs scripts/missing-study/find-boards.ts
//   MS_BOARD_SEED=n starts both searches at seed n (a re-key picks new boards). Its output holds the answers:
//   send it to the private folder (see ./secret.ts), never into a commit or a PR.
import { generatePuzzle, countSolutions as slitherCount, geometry as sg, cellCount } from '../../src/lib/slitherlink';
import { countSolutions as clCount, geometry as cg, edgeBetween, rng } from '../../src/lib/colorlink';

const FROM = Number(process.env.MS_BOARD_SEED ?? 0);

// Slitherlink, 7×7 dots: a unique board from the engine, then extra numbers put back until ~65 % are shown.
function slither() {
  for (let seed = 11 + FROM; seed < 400 + FROM; seed++) {
    const p = generatePuzzle(7, seed);
    const g = sg(p.rows, p.cols);
    const all = Array.from({ length: p.rows * p.cols }, (_, c) => cellCount(g, p.solution, c));
    const clues = [...p.clues];
    const rand = rng(seed);
    const hidden = clues.map((v, i) => (v < 0 ? i : -1)).filter((i) => i >= 0);
    while (clues.filter((v) => v >= 0).length < 23 && hidden.length) {
      const i = hidden.splice(Math.floor(rand() * hidden.length), 1)[0];
      clues[i] = all[i];
    }
    // "Easy": the solver needs very little search.
    const budget = { nodes: 60 };
    let n = 0;
    try { n = slitherCount(p.rows, p.cols, clues, 60); } catch { continue; }
    if (n !== 1) continue;
    const loopLen = p.solution.filter((x) => x === 1).length;
    if (loopLen < 18) continue;
    void budget;
    return { seed, clues, solution: p.solution.join(''), loopLen };
  }
}
console.log('SLITHER', JSON.stringify(slither()));

// Colour link, 6×6: a random Hamiltonian path cut into 5 lines of distinct lengths.
function hamPath(n: number, rand: () => number) {
  let path: number[] = [];
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) path.push(r * n + (r % 2 ? n - 1 - c : c));
  const { nbr } = cg(n);
  for (let it = 0; it < 4000; it++) {
    if (rand() < 0.5) path.reverse();
    const end = path[path.length - 1];
    const opts = nbr[end].filter((x) => x !== path[path.length - 2]);
    const pick = opts[Math.floor(rand() * opts.length)];
    const j = path.indexOf(pick);
    path = path.slice(0, j + 1).concat(path.slice(j + 1).reverse());
  }
  return path;
}
function colorlink() {
  const n = 6;
  const lengthSets = [[4, 5, 7, 9, 11], [4, 6, 7, 8, 11], [3, 5, 7, 9, 12], [4, 5, 8, 9, 10], [3, 6, 7, 9, 11]];
  for (let seed = 1 + FROM; seed < 200000 + FROM; seed++) {
    const rand = rng(seed);
    const path = hamPath(n, rand);
    const lens = [...lengthSets[seed % lengthSets.length]];
    for (let i = lens.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [lens[i], lens[j]] = [lens[j], lens[i]]; }
    const ends = new Array(n * n).fill(0);
    const answer = new Array(cg(n).edgeCount).fill(0);
    let at = 0, bad = false;
    lens.forEach((len, k) => {
      const a = path[at], b = path[at + len - 1];
      if (cg(n).nbr[a].includes(b)) bad = true;
      ends[a] = k + 1; ends[b] = k + 1;
      for (let i = at; i + 1 < at + len; i++) answer[edgeBetween(n, path[i], path[i + 1])] = 1;
      at += len;
    });
    if (bad) continue;
    if (clCount(n, ends, 2).count !== 1) continue;
    return { seed, ends, answer: answer.join(''), lens };
  }
}
console.log('COLORLINK', JSON.stringify(colorlink()));
