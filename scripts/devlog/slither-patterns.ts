// 개발 노트 「플레이 기록으로 본 슬리더링크 쉽게 푸는 법」: which local rule forced each move of real 슬리더링크 clears.
//
//   node scripts/devlog/slither-patterns.ts                     # numbers as JSON on stdout
//   node scripts/devlog/slither-patterns.ts --limit 300         # a quick run on the first 300 clears
//   node scripts/devlog/slither-patterns.ts --replay out.json   # also write one fast clear's opening (moves only)
//
// Reads the live DB read-only (docker exec supabase-db, default_transaction_read_only=on) and prints aggregates only:
// no user id, run id, challenge id or name is selected, and nothing is written back.
//
// Which clears: result 'clear', no flag, no hint, a move log, and not from an account in rw_blocked or with any run
// flagged 'trace', and not 5× faster than the same player's own median clear. Each run is also re-checked with the server's own replay check (checkRun) and dropped if it would
// be flagged today. The board is rebuilt from its seed with the server's generator and the run is replayed; a run
// whose last state is not the answer is dropped.
//
// For every line or ✕ the player put down, the board just before that move (their lines and ✕) is tested against a
// fixed list of local rules, simplest first; the first rule that makes that edge certain names the move:
//   static patterns (true from the numbers alone): zero, adj3, diag3, three-zero
//   counting:   full (the number already has its lines → ✕), need (the open sides are exactly what the number lacks → line)
//   dots:       dot2 (two lines meet → ✕), continue (a line end with one way out → line), deadend (one open side, no line → ✕)
//   corners:    corner1, corner3 (a corner of the number whose outside is closed), one-in, three-in (a line arriving at a corner)
//   loop:       closing a loop early → ✕
//   parity:     a straight cut across the board crosses the loop an even number of times
// "Obvious ✕" counts as known even when the player did not draw it: the sides of a 0, the free sides of a number that
// already has its lines, and the free sides of a dot where two lines meet. If no single rule applies, the same rules
// are chained (repeated on the board they produce); a move that chain reaches is 'chain', anything else is 'deep'
// (needs reasoning beyond these rules, or a guess). A line off the loop, or a ✕ on it, is 'wrong'.
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { generatePuzzle, geometry, type Puzzle } from '../../supabase/functions/slither-finish/slitherlink.ts';
import { checkRun } from '../../supabase/functions/slither-finish/replay.ts';

const args = process.argv.slice(2);
const argOf = (name: string) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const LIMIT = Number(argOf('--limit') ?? 0) || 0;
const REPLAY_OUT = argOf('--replay');

type Step = { t?: number; c?: [number, number][]; h?: unknown };
type Row = { d: number; s: number; k: string; ms: number; st: Step[] };

// ── Data (read-only) ─────────────────────────────────────────────────────────────────────────────────────────────
const SQL = `
select json_build_object('d', c.dots, 's', c.seed, 'k', r.kind, 'ms', r.ms, 'st', r.steps)
  from public.slither_runs r join public.slither_challenges c on c.id = r.challenge_id
 where r.result = 'clear' and r.flag is null and coalesce(r.hints, 0) = 0 and r.steps is not null and r.ms > 0
   and not exists (select 1 from public.rw_blocked b where b.user_id = r.user_id)
   and not exists (select 1 from public.slither_runs t where t.user_id = r.user_id and t.flag = 'trace')
   -- also leave out one-off spikes: a clear 5× faster than the same player's median clear (players with 5+ clears)
   and not exists (select 1 from (select percentile_cont(0.5) within group (order by o.ms) as med, count(*) as n
                                    from public.slither_runs o where o.user_id = r.user_id and o.result = 'clear' and o.ms > 0) own
                    where own.n >= 5 and r.ms * 5 < own.med)
 order by r.started_at`;
const COUNTS = `
select json_build_object(
  'clears', count(*) filter (where r.result = 'clear'),
  'clearsNoFlag', count(*) filter (where r.result = 'clear' and r.flag is null),
  'withSteps', count(*) filter (where r.result = 'clear' and r.flag is null and r.steps is not null),
  'noHint', count(*) filter (where r.result = 'clear' and r.flag is null and r.steps is not null and coalesce(r.hints, 0) = 0))
  from public.slither_runs r`;
function psql(sql: string) {
  const out = spawnSync('docker', ['exec', '-i', '-e', 'PGOPTIONS=-c default_transaction_read_only=on', 'supabase-db',
    'psql', '-U', 'postgres', '-d', 'postgres', '-At', '-v', 'ON_ERROR_STOP=1', '-c', sql], { encoding: 'utf8', maxBuffer: 1 << 30 });
  if (out.status !== 0) throw new Error(out.stderr || 'psql failed');
  return out.stdout;
}
function load(): Row[] {
  return psql(SQL).split('\n').filter(Boolean).map((l) => JSON.parse(l) as Row);
}

// ── Board helpers ────────────────────────────────────────────────────────────────────────────────────────────────
type Board = {
  p: Puzzle; rows: number; cols: number; E: number;
  cellEdges: number[][]; dotEdges: number[][]; ends: [number, number][];
  edgeCells: number[][]; // 1–2 cells beside each edge
  corners: { dot: number; mine: [number, number]; out: number[] }[][]; // per cell: its 4 corners, the cell's 2 edges there, the other edges at that dot
  stack: number[][]; // per edge: the straight stack it belongs to (for parity)
  near: number[][]; // per edge: edges sharing a cell or a dot (propagation neighbours)
  statics: Map<number, { v: 1 | 2; rule: string }>;
  loopLen: number;
};
const boardCache = new Map<string, Board>();
function board(dots: number, seed: number): Board {
  const key = `${dots}:${seed}`;
  const hit = boardCache.get(key);
  if (hit) return hit;
  const p = generatePuzzle(dots, seed);
  const g = geometry(p.rows, p.cols);
  const { rows, cols } = p;
  const E = g.edgeCount;
  const h = (r: number, c: number) => r * cols + c;
  const v = (r: number, c: number) => (rows + 1) * cols + r * (cols + 1) + c;
  const dot = (r: number, c: number) => r * (cols + 1) + c;
  const edgeCells: number[][] = Array.from({ length: E }, () => []);
  g.cellEdges.forEach((es, cell) => es.forEach((e) => edgeCells[e].push(cell)));
  const corners = g.cellEdges.map((_, cell) => {
    const r = Math.floor(cell / cols), c = cell % cols;
    const top = h(r, c), bottom = h(r + 1, c), left = v(r, c), right = v(r, c + 1);
    return ([[dot(r, c), [top, left]], [dot(r, c + 1), [top, right]], [dot(r + 1, c), [bottom, left]], [dot(r + 1, c + 1), [bottom, right]]] as [number, [number, number]][])
      .map(([d, mine]) => ({ dot: d, mine, out: g.dotEdges[d].filter((e) => e !== mine[0] && e !== mine[1]) }));
  });
  const stack: number[][] = new Array(E);
  for (let c = 0; c < cols; c++) { const s = Array.from({ length: rows + 1 }, (_, r) => h(r, c)); s.forEach((e) => { stack[e] = s; }); }
  for (let r = 0; r < rows; r++) { const s = Array.from({ length: cols + 1 }, (_, c) => v(r, c)); s.forEach((e) => { stack[e] = s; }); }
  const near = Array.from({ length: E }, (_, e) => {
    const set = new Set<number>();
    for (const cell of edgeCells[e]) for (const x of g.cellEdges[cell]) set.add(x);
    for (const d of g.ends[e]) for (const x of g.dotEdges[d]) set.add(x);
    set.delete(e);
    return [...set];
  });

  // Static patterns, first match wins per edge.
  const statics = new Map<number, { v: 1 | 2; rule: string }>();
  const put = (e: number | undefined, val: 1 | 2, rule: string) => { if (e !== undefined && e >= 0 && e < E && !statics.has(e)) statics.set(e, { v: val, rule }); };
  const clue = (r: number, c: number) => (r < 0 || c < 0 || r >= rows || c >= cols ? -9 : p.clues[r * cols + c]);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (clue(r, c) === 0) for (const e of g.cellEdges[r * cols + c]) put(e, 2, 'zero');
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (clue(r, c) !== 3) continue;
    if (clue(r, c + 1) === 3) { // side by side
      put(v(r, c), 1, 'adj3'); put(v(r, c + 1), 1, 'adj3'); put(v(r, c + 2), 1, 'adj3');
      if (r > 0) put(v(r - 1, c + 1), 2, 'adj3');
      if (r < rows - 1) put(v(r + 1, c + 1), 2, 'adj3');
    }
    if (clue(r + 1, c) === 3) { // one above the other
      put(h(r, c), 1, 'adj3'); put(h(r + 1, c), 1, 'adj3'); put(h(r + 2, c), 1, 'adj3');
      if (c > 0) put(h(r + 1, c - 1), 2, 'adj3');
      if (c < cols - 1) put(h(r + 1, c + 1), 2, 'adj3');
    }
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (clue(r, c) !== 3) continue;
    if (clue(r + 1, c + 1) === 3) { put(h(r, c), 1, 'diag3'); put(v(r, c), 1, 'diag3'); put(h(r + 2, c + 1), 1, 'diag3'); put(v(r + 1, c + 2), 1, 'diag3'); }
    if (clue(r + 1, c - 1) === 3) { put(h(r, c), 1, 'diag3'); put(v(r, c + 1), 1, 'diag3'); put(h(r + 2, c - 1), 1, 'diag3'); put(v(r + 1, c - 1), 1, 'diag3'); }
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (clue(r, c) !== 3) continue;
    const sides: [number, number, number][] = [[-1, 0, h(r, c)], [1, 0, h(r + 1, c)], [0, -1, v(r, c)], [0, 1, v(r, c + 1)]];
    for (const [dr, dc, shared] of sides) {
      if (clue(r + dr, c + dc) !== 0) continue;
      for (const e of g.cellEdges[r * cols + c]) if (e !== shared) put(e, 1, 'three-zero');
    }
  }
  const b: Board = { p, rows, cols, E, cellEdges: g.cellEdges, dotEdges: g.dotEdges, ends: g.ends, edgeCells, corners, stack, near, statics, loopLen: p.solution.reduce((n, x) => n + x, 0) };
  for (const [e, f] of statics) if ((f.v === 1) !== (p.solution[e] === 1)) throw new Error(`static rule ${f.rule} wrong on board ${seed}`);
  boardCache.set(key, b);
  return b;
}

// ── Rules ────────────────────────────────────────────────────────────────────────────────────────────────────────
// m: 0 open, 1 line, 2 ✕. "X" = drawn ✕ or an obvious one (see the header).
function lines(es: number[], m: Int8Array) { let n = 0; for (const e of es) if (m[e] === 1) n++; return n; }
function isX(b: Board, m: Int8Array, e: number) {
  if (m[e] === 2) return true;
  if (m[e] === 1) return false;
  for (const cell of b.edgeCells[e]) { const k = b.p.clues[cell]; if (k === 0 || (k > 0 && lines(b.cellEdges[cell], m) >= k)) return true; }
  for (const d of b.ends[e]) if (lines(b.dotEdges[d], m) >= 2) return true;
  return false;
}

/** Whether a line on `e` would close a loop too early (other lines left over, or numbers not met). */
function closesEarly(b: Board, m: Int8Array, e: number) {
  const [a, z] = b.ends[e];
  if (lines(b.dotEdges[a], m) !== 1 || lines(b.dotEdges[z], m) !== 1) return false;
  // walk the segment from a
  let prev = -1, at = a, k = 0;
  for (;;) {
    let next = -1;
    for (const x of b.dotEdges[at]) if (x !== prev && x !== e && m[x] === 1) { next = x; break; }
    if (next < 0) break;
    k++; prev = next;
    const [p0, p1] = b.ends[next];
    at = p0 === at ? p1 : p0;
    if (at === a || k > b.E) return false;
  }
  if (at !== z) return false;
  let total = 0;
  for (let x = 0; x < b.E; x++) if (m[x] === 1) total++;
  if (k < total) return true;
  for (let cell = 0; cell < b.p.clues.length; cell++) {
    const want = b.p.clues[cell];
    if (want < 0) continue;
    const have = lines(b.cellEdges[cell], m) + (b.edgeCells[e].includes(cell) ? 1 : 0);
    if (have !== want) return true;
  }
  return false;
}

function parity(b: Board, m: Int8Array, e: number): 1 | 2 | null {
  let n = 0;
  for (const x of b.stack[e]) {
    if (x === e) continue;
    if (m[x] === 1) n++;
    else if (!isX(b, m, x)) return null;
  }
  return n % 2 === 1 ? 1 : 2;
}

/** The first dynamic rule that makes edge e certain as `want` on board state m (e itself open), or null. */
function dynamicRule(b: Board, m: Int8Array, e: number, want: 1 | 2): string | null {
  const clues = b.p.clues;
  if (want === 2) {
    for (const cell of b.edgeCells[e]) { const k = clues[cell]; if (k >= 0 && lines(b.cellEdges[cell], m) >= k) return 'full'; }
    for (const d of b.ends[e]) if (lines(b.dotEdges[d], m) >= 2) return 'dot2';
    for (const d of b.ends[e]) {
      if (lines(b.dotEdges[d], m) !== 0) continue;
      if (b.dotEdges[d].every((x) => x === e || isX(b, m, x))) return 'deadend';
    }
    for (const cell of b.edgeCells[e]) {
      if (clues[cell] !== 1) continue;
      for (const k of b.corners[cell]) if ((k.mine[0] === e || k.mine[1] === e) && k.out.every((x) => isX(b, m, x))) return 'corner1';
      for (const k of b.corners[cell]) {
        if (k.mine[0] === e || k.mine[1] === e) continue;
        const inLines = k.out.filter((x) => m[x] === 1).length;
        if (inLines === 1 && k.out.every((x) => m[x] === 1 || isX(b, m, x))) return 'one-in';
      }
    }
    if (closesEarly(b, m, e)) return 'loop';
    if (parity(b, m, e) === 2) return 'parity';
    return null;
  }
  for (const cell of b.edgeCells[e]) {
    const k = clues[cell];
    if (k < 0) continue;
    let free = 0;
    for (const x of b.cellEdges[cell]) if (m[x] === 1 || !isX(b, m, x)) free++;
    if (free === k) return 'need';
  }
  for (const d of b.ends[e]) {
    if (lines(b.dotEdges[d], m) !== 1) continue;
    if (b.dotEdges[d].every((x) => x === e || m[x] === 1 || isX(b, m, x))) return 'continue';
  }
  for (const cell of b.edgeCells[e]) {
    if (clues[cell] !== 3) continue;
    for (const k of b.corners[cell]) if ((k.mine[0] === e || k.mine[1] === e) && k.out.every((x) => isX(b, m, x))) return 'corner3';
    for (const k of b.corners[cell]) {
      if (k.mine[0] === e || k.mine[1] === e) continue;
      if (k.out.some((x) => m[x] === 1)) return 'three-in';
    }
  }
  if (parity(b, m, e) === 1) return 'parity';
  return null;
}

/** Chains every rule from state m until `target` is decided or nothing more follows. Returns the value it gets, or 0. */
function chain(b: Board, m0: Int8Array, target: number, maxSets = 400): 0 | 1 | 2 {
  const m = Int8Array.from(m0);
  const queue: number[] = [];
  const queued = new Uint8Array(b.E);
  for (let e = 0; e < b.E; e++) if (m[e] === 0) { queue.push(e); queued[e] = 1; }
  let sets = 0;
  while (queue.length && sets < maxSets) {
    const e = queue.shift()!;
    queued[e] = 0;
    if (m[e] !== 0) continue;
    const s = b.statics.get(e);
    let val: 0 | 1 | 2 = s ? s.v : 0;
    if (!val) val = isX(b, m, e) ? 2 : dynamicRule(b, m, e, 1) ? 1 : dynamicRule(b, m, e, 2) ? 2 : 0;
    if (!val) continue;
    m[e] = val; sets++;
    if (e === target) return val;
    for (const x of b.near[e]) if (m[x] === 0 && !queued[x]) { queue.push(x); queued[x] = 1; }
    for (const x of b.stack[e]) if (m[x] === 0 && !queued[x]) { queue.push(x); queued[x] = 1; }
  }
  return 0;
}

// ── Stats helpers ────────────────────────────────────────────────────────────────────────────────────────────────
const RULES = ['zero', 'adj3', 'diag3', 'three-zero', 'full', 'need', 'dot2', 'continue', 'deadend', 'corner1', 'corner3', 'one-in', 'three-in', 'loop', 'parity', 'chain', 'deep'] as const;
type Rule = (typeof RULES)[number];
const median = (xs: number[]) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b); const i = (s.length - 1) / 2; return (s[Math.floor(i)] + s[Math.ceil(i)]) / 2; };
const quant = (xs: number[], q: number) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 1000) / 10 : 0);
const r1 = (x: number | null) => (x === null ? null : Math.round(x * 10) / 10);
const r2 = (x: number | null) => (x === null ? null : Math.round(x * 100) / 100);

type Move = { rule: Rule | 'wrong'; v: 1 | 2; gapMs: number | null; at: number; frac: number; touches: number[] };
type RunStat = { dots: number; ms: number; kind: string; moves: Move[]; marks: number; wrongLines: number; wrongX: number; erases: number; firstMs: number };

function analyse(row: Row): RunStat | null {
  const b = board(row.d, row.s);
  const m = new Int8Array(b.E);
  const moves: Move[] = [];
  let lastT: number | null = null, marks = 0, wrongLines = 0, wrongX = 0, erases = 0, firstMs = -1;
  for (const step of row.st) {
    if (!Array.isArray(step.c)) return null; // hint or junk: not used (hinted runs are excluded already)
    const t = typeof step.t === 'number' ? step.t : null;
    const gap = t !== null && lastT !== null ? t - lastT : null;
    if (t !== null) { if (firstMs < 0) firstMs = t; lastT = t; }
    let first = true;
    for (const [e, val] of step.c) {
      if (e < 0 || e >= b.E) return null;
      if (val === 0) { if (m[e] === 1) erases++; m[e] = 0; continue; }
      if (val !== 1 && val !== 2) return null;
      if (m[e] === val) continue;
      const was = m[e];
      m[e] = 0;
      const sol = b.p.solution[e] === 1;
      const touches = b.edgeCells[e].map((cell) => b.p.clues[cell]);
      let rule: Rule | 'wrong';
      if ((val === 1) !== sol) { rule = 'wrong'; if (val === 1) wrongLines++; else wrongX++; }
      else {
        const s = b.statics.get(e);
        if (s && s.v === val) rule = s.rule as Rule;
        else if (val === 2 && isX(b, m, e)) rule = (dynamicRule(b, m, e, 2) as Rule) ?? 'full';
        else rule = (dynamicRule(b, m, e, val) as Rule | null) ?? (chain(b, m, e) === val ? 'chain' : 'deep');
      }
      if (val === 2) marks++;
      void was;
      moves.push({ rule, v: val, gapMs: first ? gap : null, at: t ?? 0, frac: 0, touches });
      m[e] = val;
      first = false;
    }
  }
  for (let e = 0; e < b.E; e++) if ((m[e] === 1) !== (b.p.solution[e] === 1)) return null;
  moves.forEach((mv, i) => { mv.frac = moves.length > 1 ? i / (moves.length - 1) : 0; });
  return { dots: row.d, ms: row.ms, kind: row.k, moves, marks, wrongLines, wrongX, erases, firstMs };
}

// ── Main ─────────────────────────────────────────────────────────────────────────────────────────────────────────
const t0 = Date.now();
let rows = load();
if (LIMIT) rows = rows.slice(0, LIMIT);
const dropped = { flaggedNow: 0, replay: 0 };
const runs: RunStat[] = [];
const keptRows: Row[] = [];
for (const row of rows) {
  const check = checkRun(row.d, row.s, row.st as unknown[], row.ms, row.ms, { trace: true });
  if (check.flag || !check.cleared || check.hints > 0) { dropped.flaggedNow++; continue; }
  const r = analyse(row);
  if (!r) { dropped.replay++; continue; }
  runs.push(r); keptRows.push(row);
}

// Only the show-size board (11 dots) for the speed groups; everything else is reported over all sizes.
const main = runs.filter((r) => r.dots === 11);
const msSorted = main.map((r) => r.ms).sort((a, b) => a - b);
const q25 = quant(msSorted, 0.25)!, q75 = quant(msSorted, 0.75)!;
const groupOf = (r: RunStat) => (r.dots !== 11 ? null : r.ms <= q25 ? 'fast' : r.ms >= q75 ? 'slow' : 'mid');

function mix(list: RunStat[], pick: (mv: Move) => boolean = () => true) {
  const count: Record<string, number> = {};
  let total = 0;
  for (const r of list) for (const mv of r.moves) if (pick(mv)) { count[mv.rule] = (count[mv.rule] ?? 0) + 1; total++; }
  return { total, share: Object.fromEntries([...RULES, 'wrong'].map((k) => [k, pct(count[k] ?? 0, total)])), count };
}

const all = mix(runs);
const correctOnly = mix(runs, (mv) => mv.rule !== 'wrong');
const linesOnly = mix(runs, (mv) => mv.v === 1 && mv.rule !== 'wrong');
const crossOnly = mix(runs, (mv) => mv.v === 2 && mv.rule !== 'wrong');

// Gaps ("thinking time") before a move, by rule: only the first change of a step, only taps after another tap.
const gaps: Record<string, number[]> = {};
for (const r of runs) for (const mv of r.moves) if (mv.gapMs !== null && mv.gapMs >= 0) (gaps[mv.rule] ??= []).push(mv.gapMs);
const gapTable = Object.fromEntries(Object.entries(gaps).map(([k, xs]) => [k, { n: xs.length, medianS: r2(median(xs)! / 1000), p75S: r2(quant(xs, 0.75)! / 1000), over5sPct: pct(xs.filter((x) => x > 5000).length, xs.length) }]));

// Speed groups (11-dot boards).
const groups = ['fast', 'mid', 'slow'] as const;
const byGroup = Object.fromEntries(groups.map((gname) => {
  const list = main.filter((r) => groupOf(r) === gname);
  const opening = mix(list, (mv) => mv.frac <= 0.2 && mv.rule !== 'wrong');
  const firstUse: Record<string, number[]> = {};
  for (const r of list) {
    const seen = new Set<string>();
    for (const mv of r.moves) if (mv.rule !== 'wrong' && !seen.has(mv.rule)) { seen.add(mv.rule); (firstUse[mv.rule] ??= []).push(mv.frac); }
  }
  const usedBy = Object.fromEntries(Object.entries(firstUse).map(([k, xs]) => [k, pct(xs.length, list.length)]));
  return [gname, {
    runs: list.length,
    medianMinutes: r1(median(list.map((r) => r.ms))! / 60000),
    movesPerRun: r1(median(list.map((r) => r.moves.length))),
    marksPerRun: r1(median(list.map((r) => r.marks))),
    noMarkRunsPct: pct(list.filter((r) => r.marks === 0).length, list.length),
    wrongLinesPerRun: r1(median(list.map((r) => r.wrongLines))),
    wrongSharePct: pct(list.reduce((n, r) => n + r.wrongLines + r.wrongX, 0), list.reduce((n, r) => n + r.moves.length, 0)),
    firstMoveS: r1(median(list.map((r) => r.firstMs / 1000))),
    mix: mix(list, (mv) => mv.rule !== 'wrong').share,
    openingMix: opening.share,
    firstUseMedianFrac: Object.fromEntries(Object.entries(firstUse).map(([k, xs]) => [k, r2(median(xs))])),
    usedByPct: usedBy,
    medianGapS: r2((median(list.flatMap((r) => r.moves.filter((mv) => mv.gapMs !== null).map((mv) => mv.gapMs!))) ?? 0) / 1000),
    longPausesPerRun: r1(median(list.map((r) => r.moves.filter((mv) => (mv.gapMs ?? 0) > 5000).length))),
  }];
}));

// Order of attack: rule families over five equal slices of each run's moves, and how much of the free (static)
// pattern work was done before the first move that needed a chain or more.
const FAMILY: Record<string, string> = { zero: 'static', adj3: 'static', diag3: 'static', 'three-zero': 'static', full: 'count', need: 'count',
  dot2: 'dot', continue: 'dot', deadend: 'dot', corner1: 'corner', corner3: 'corner', 'one-in': 'corner', 'three-in': 'corner',
  loop: 'global', parity: 'global', chain: 'chain', deep: 'deep', wrong: 'wrong' };
const FAMILIES = ['static', 'count', 'dot', 'corner', 'global', 'chain', 'deep', 'wrong'];
const phases = Object.fromEntries(groups.map((gname) => {
  const list = main.filter((r) => groupOf(r) === gname);
  const slices = [0, 1, 2, 3, 4].map((q) => {
    const c: Record<string, number> = {}; let n = 0;
    for (const r of list) for (const mv of r.moves) if (Math.min(4, Math.floor(mv.frac * 5)) === q) { c[FAMILY[mv.rule]] = (c[FAMILY[mv.rule]] ?? 0) + 1; n++; }
    return Object.fromEntries(FAMILIES.map((f) => [f, pct(c[f] ?? 0, n)]));
  });
  const staticFirst = list.map((r) => {
    const total = r.moves.filter((mv) => FAMILY[mv.rule] === 'static').length;
    if (!total) return null;
    const firstHard = r.moves.findIndex((mv) => mv.rule === 'deep' || mv.rule === 'chain');
    const before = r.moves.slice(0, firstHard < 0 ? undefined : firstHard).filter((mv) => FAMILY[mv.rule] === 'static').length;
    return before / total;
  }).filter((x): x is number => x !== null);
  return [gname, { slices, staticDoneBeforeFirstHardMedian: r2(median(staticFirst)), staticAllDoneBeforeHardPct: pct(staticFirst.filter((x) => x >= 0.999).length, staticFirst.length) }];
}));

// Where wrong lines happen: the numbers beside the edge, against the same for correct lines (relative risk).
const ctx = (t: number[]) => { const k = t.filter((x) => x >= 0); if (!k.length) return 'none'; return String(Math.max(...k)) + (k.length > 1 && Math.min(...k) !== Math.max(...k) ? `+${Math.min(...k)}` : ''); };
const ctxKey = (t: number[]) => { const k = t.filter((x) => x >= 0); return k.length ? k.includes(2) ? 'by2' : k.includes(1) ? 'by1' : k.includes(3) ? 'by3' : 'by0' : 'none'; };
const wrongCtx: Record<string, number> = {}, rightCtx: Record<string, number> = {};
let wrongTotal = 0, rightTotal = 0;
for (const r of runs) for (const mv of r.moves) {
  if (mv.v !== 1) continue;
  const k = ctxKey(mv.touches);
  if (mv.rule === 'wrong') { wrongCtx[k] = (wrongCtx[k] ?? 0) + 1; wrongTotal++; } else { rightCtx[k] = (rightCtx[k] ?? 0) + 1; rightTotal++; }
}
const wrongWhere = Object.fromEntries(['by2', 'by1', 'by3', 'by0', 'none'].map((k) => [k, { wrongPct: pct(wrongCtx[k] ?? 0, wrongTotal), correctPct: pct(rightCtx[k] ?? 0, rightTotal), risk: rightCtx[k] ? r2(((wrongCtx[k] ?? 0) / wrongTotal) / (rightCtx[k] / rightTotal)) : null }]));
// What comes right after a long pause (over 5 s), against all moves: lift = P(rule | after a pause) / P(rule).
const afterPause: Record<string, number> = {};
let pauses = 0;
for (const r of runs) for (const mv of r.moves) if ((mv.gapMs ?? 0) > 5000) { afterPause[mv.rule] = (afterPause[mv.rule] ?? 0) + 1; pauses++; }
const pauseLift = Object.fromEntries([...RULES, 'wrong'].map((k) => [k, { afterPausePct: pct(afterPause[k] ?? 0, pauses), lift: all.count[k] ? r2(((afterPause[k] ?? 0) / pauses) / (all.count[k] / all.total)) : null }]));
void ctx;
// Wrong lines by phase of the run.
const wrongByPhase = [0, 1, 2, 3, 4].map((q) => {
  let w = 0, n = 0;
  for (const r of runs) for (const mv of r.moves) if (mv.frac >= q / 5 && (mv.frac < (q + 1) / 5 || (q === 4 && mv.frac <= 1))) { n++; if (mv.rule === 'wrong') w++; }
  return pct(w, n);
});
// The move right after a wrong line: how often it was a chain/deep move (the player was stuck).
const beforeWrong: Record<string, number> = {};
let bw = 0;
for (const r of runs) for (let i = 1; i < r.moves.length; i++) if (r.moves[i].rule === 'wrong' && r.moves[i].v === 1) {
  // nearest preceding correct move
  for (let j = i - 1; j >= 0; j--) if (r.moves[j].rule !== 'wrong') { beforeWrong[r.moves[j].rule] = (beforeWrong[r.moves[j].rule] ?? 0) + 1; bw++; break; }
}

// Boards: how often each static pattern is there at all (distinct boards in this data).
const boardsSeen = new Map<string, Board>();
for (const row of keptRows) boardsSeen.set(`${row.d}:${row.s}`, board(row.d, row.s));
const patternOnBoard: Record<string, number> = {};
const cornerKinds: Record<string, number> = {}; // clue in the 4 board corners (corner-1 = no number)
for (const b of boardsSeen.values()) {
  const rules = new Set([...b.statics.values()].map((s) => s.rule));
  for (const k of rules) patternOnBoard[k] = (patternOnBoard[k] ?? 0) + 1;
  const n = b.cols;
  for (const cell of [0, n - 1, (b.rows - 1) * n, b.rows * n - 1]) { const k = `corner${b.p.clues[cell]}`; cornerKinds[k] = (cornerKinds[k] ?? 0) + 1; }
  const hasCorner = (k: number) => [0, n - 1, (b.rows - 1) * n, b.rows * n - 1].some((c) => b.p.clues[c] === k);
  if (hasCorner(1)) patternOnBoard['board-corner-1'] = (patternOnBoard['board-corner-1'] ?? 0) + 1;
  if (hasCorner(3)) patternOnBoard['board-corner-3'] = (patternOnBoard['board-corner-3'] ?? 0) + 1;
  const zeros = b.p.clues.filter((x) => x === 0).length;
  patternOnBoard['zeros-total'] = (patternOnBoard['zeros-total'] ?? 0) + zeros;
}
const boardsN = boardsSeen.size;

// How much of a board the static patterns alone settle, and how much the whole rule set settles from an empty board.
const settle = { staticEdges: [] as number[], allRulesPct: [] as number[] };
for (const b of boardsSeen.values()) {
  settle.staticEdges.push(b.statics.size);
  if (b.p.dots !== 11) continue;
  // full chain from an empty board: how many edges these rules alone decide
  const m = new Int8Array(b.E);
  let changed = true;
  while (changed) {
    changed = false;
    for (let e = 0; e < b.E; e++) {
      if (m[e]) continue;
      const s = b.statics.get(e);
      const val = s ? s.v : isX(b, m, e) ? 2 : dynamicRule(b, m, e, 1) ? 1 : dynamicRule(b, m, e, 2) ? 2 : 0;
      if (val) { m[e] = val; changed = true; }
    }
  }
  let decided = 0;
  for (let e = 0; e < b.E; e++) if (m[e]) decided++;
  settle.allRulesPct.push(pct(decided, b.E));
}
const solvedByRules = settle.allRulesPct.filter((x) => x === 100).length;

// One fast clear's opening for the replay figure: 11 dots, among the fastest quarter, uses ✕, few wrong lines.
let replay: unknown = null;
if (REPLAY_OUT) {
  const pick = main.map((r, i) => ({ r, row: keptRows[runs.indexOf(r)], i }))
    .filter(({ r }) => groupOf(r) === 'fast' && r.marks >= 15 && r.wrongLines <= 3)
    .sort((a, b) => a.r.ms - b.r.ms);
  const chosen = pick[Math.floor(pick.length / 2)];
  if (chosen) {
    const b = board(chosen.row.d, chosen.row.s);
    const steps = chosen.row.st.filter((s) => Array.isArray(s.c)).map((s) => ({ t: s.t ?? 0, c: s.c! }));
    const openUntil = steps[Math.min(steps.length - 1, Math.floor(steps.length * 0.35))].t;
    replay = { rows: b.rows, cols: b.cols, clues: b.p.clues, ends: b.ends, run: { ms: chosen.row.ms, steps: steps.filter((s) => s.t <= openUntil) } };
    writeFileSync(REPLAY_OUT, JSON.stringify(replay));
  }
}

const out = {
  takenAt: new Date().toISOString(),
  funnel: JSON.parse(psql(COUNTS)) as Record<string, number>,
  runs: runs.length, rowsRead: rows.length, dropped,
  boards: boardsN,
  bySize: Object.fromEntries([...new Set(runs.map((r) => r.dots))].map((d) => [d, runs.filter((r) => r.dots === d).length])),
  byKind: Object.fromEntries([...new Set(runs.map((r) => r.kind))].map((k) => [k, runs.filter((r) => r.kind === k).length])),
  moves: all.total,
  medianMinutes11: r1(median(main.map((r) => r.ms))! / 60000),
  speedCutsMinutes: { q25: r1(q25 / 60000), q75: r1(q75 / 60000) },
  share: { all: all.share, correctMoves: correctOnly.share, lines: linesOnly.share, crosses: crossOnly.share },
  linesVsCrosses: { lines: linesOnly.total, crosses: crossOnly.total },
  gaps: gapTable,
  pauses: { n: pauses, next: pauseLift },
  wrongMoves: { lines: runs.reduce((n, r) => n + r.wrongLines, 0), crosses: runs.reduce((n, r) => n + r.wrongX, 0), erases: runs.reduce((n, r) => n + r.erases, 0) },
  groups: byGroup,
  phases,
  wrong: { where: wrongWhere, byPhasePct: wrongByPhase, lastCorrectBeforeWrongLinePct: Object.fromEntries(Object.entries(beforeWrong).map(([k, n]) => [k, pct(n, bw)])) },
  boardsWith: Object.fromEntries(Object.entries(patternOnBoard).map(([k, n]) => [k, k === 'zeros-total' ? r2(n / boardsN) : pct(n, boardsN)])),
  cornerClues: Object.fromEntries(Object.entries(cornerKinds).map(([k, n]) => [k, pct(n, boardsN * 4)])),
  settle: { staticEdgesMedian: median(settle.staticEdges), rulesAloneDecidedPctMedian: median(settle.allRulesPct), boardsSolvedByRulesAlonePct: pct(solvedByRules, settle.allRulesPct.length) },
  seconds: Math.round((Date.now() - t0) / 1000),
};
console.log(JSON.stringify(out, null, 2));
