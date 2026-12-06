// Counts Hamiltonian paths (each cell exactly once, moving across or down) on an n×n grid by depth-first search,
// with pruning in the style of src/lib/onestroke.ts countSolutions (the rest must stay connected; every free cell
// but one end needs two open sides). Prints directed and undirected counts.  node scripts/one-stroke/hampath-count.ts 6
const n = Number(process.argv[2] ?? 5), N = n * n;
const nbr: number[][] = Array.from({ length: N }, (_, i) => { const r = Math.floor(i / n), c = i % n, o: number[] = []; if (r) o.push(i - n); if (r < n - 1) o.push(i + n); if (c) o.push(i - 1); if (c < n - 1) o.push(i + 1); return o; });
const seen = new Uint8Array(N), stamp = new Int32Array(N); let mark = 0;
function viable(head: number, left: number) {
  if (!left) return true;
  mark++; const stack: number[] = []; let reached = 0, ends = 0;
  for (const j of nbr[head]) if (!seen[j]) { stamp[j] = mark; stack.push(j); }
  while (stack.length) {
    const i = stack.pop()!; reached++; let free = 0;
    for (const j of nbr[i]) { if (!seen[j]) { free++; if (stamp[j] !== mark) { stamp[j] = mark; stack.push(j); } } else if (j === head) free++; }
    if (free < 2) { if (free < 1) return false; if (++ends > 1) return false; }
  }
  return reached === left;
}
let count = 0;
function dfs(head: number, left: number) {
  if (!left) { count++; return; }
  if (!viable(head, left)) return;
  for (const j of nbr[head]) if (!seen[j]) { seen[j] = 1; dfs(j, left - 1); seen[j] = 0; }
}
const t0 = Date.now();
for (let s = 0; s < N; s++) { seen[s] = 1; dfs(s, N - 1); seen[s] = 0; }
const directed = N === 1 ? 1 : count;
console.log(JSON.stringify({ n, directed, undirected: N === 1 ? 1 : directed / 2, seconds: (Date.now() - t0) / 1000 }));
