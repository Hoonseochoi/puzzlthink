// 퍼즐의 게임이론 「흑과 백을 풀어 보면」: equilibrium of 흑과 백 on smaller tile sets, plus aggregate records.
//
//   node scripts/game-theory/black-white.ts                # JSON on stdout (solver + DB aggregates)
//   node scripts/game-theory/black-white.ts --no-db        # solver only
//   node scripts/game-theory/black-white.ts --ts src/content/game-theory/data/black-white.ts   # also write the data file
//   node scripts/game-theory/black-white.ts --sizes 5,6 --iters 10000,1500   # tile-set sizes and CFR iterations (defaults; ~6 min)
//
// Part 1 (no player data). The rules are those of src/lib/blackWhite.ts with tiles 0..n−1 instead of 0..8: even tiles
// are black, odd tiles white; the round's leader lays a tile, the other side sees only its colour and answers; the
// higher number takes the point, equal numbers give none; the winner leads next (after a draw the same leader leads);
// the game ends after n rounds or as soon as a lead can no longer be caught. Payoff: +1 win, 0 draw, −1 loss.
// A player's information is exactly what the game shows: their own tiles, the other side's colours and each result.
// We solve the game with CFR+ (regret matching+, alternating updates, linearly weighted average strategy) and measure
// how far the average strategy is from an equilibrium with an exact best response (exploitability). With 9 tiles the
// tree has up to (9!)² ≈ 1.3 × 10¹¹ move sequences, too many for an exact solve, and 7 tiles already ran out of memory
// on our machine; 5 and 6 tiles keep every rule.
//
// Part 2 (aggregates only): game_results for black_white (and black_white_2) — counts by mode, AI level and persona.
// No user id, nickname or single game leaves the database. Read-only (default_transaction_read_only=on).
import { argOf, psqlJson, writeData } from './db.ts';

const NO_DB = process.argv.includes('--no-db');
const TS_OUT = argOf('--ts');
const SIZES = (argOf('--sizes') ?? '5,6').split(',').map(Number);
const ITERS = (argOf('--iters') ?? '10000,1500').split(',').map(Number);

type Node = { acts: number[]; regret: Float64Array; sum: Float64Array };

function solve(n: number, iters: number) {
  const FULL = (1 << n) - 1;
  const B = 6 * n + 1; // base of the per-round symbol (own tile, other colour, result) + 1
  const table = new Map<number, Node>();
  const tilesOf = (mask: number) => { const out: number[] = []; for (let t = 0; t < n; t++) if (mask & (1 << t)) out.push(t); return out; };
  const nodeAt = (key: number, mask: number) => {
    let node = table.get(key);
    if (!node) { const acts = tilesOf(mask); node = { acts, regret: new Float64Array(acts.length), sum: new Float64Array(acts.length) }; table.set(key, node); }
    return node;
  };
  const strategy = (node: Node, out: Float64Array) => {
    let s = 0; for (let i = 0; i < node.acts.length; i++) s += node.regret[i];
    for (let i = 0; i < node.acts.length; i++) out[i] = s > 0 ? node.regret[i] / s : 1 / node.acts.length;
  };
  const average = (node: Node, out: Float64Array) => {
    let s = 0; for (let i = 0; i < node.acts.length; i++) s += node.sum[i];
    for (let i = 0; i < node.acts.length; i++) out[i] = s > 0 ? node.sum[i] / s : 1 / node.acts.length;
  };
  // Info-set keys: code = per-round symbols in base B; ×4 + role (0 lead, 1 answer to black, 2 answer to white).
  const keyOf = (code: number, role: number, player: number) => (code * 4 + role) * 2 + player;
  const over = (s0: number, s1: number, r: number) => r >= n || Math.abs(s0 - s1) > n - r;
  const payoff = (s0: number, s1: number) => (s0 > s1 ? 1 : s0 < s1 ? -1 : 0);
  // After a round: the new per-player codes. res: 0 = player 0 took it, 1 = player 1, 2 = draw.
  const sym = (own: number, oppTile: number, res: number, me: number) => {
    const r = res === 2 ? 2 : res === me ? 0 : 1;
    return ((own * 2 + (oppTile & 1)) * 3 + r) + 1;
  };
  const bufs: Float64Array[] = Array.from({ length: 4 * n + 4 }, () => new Float64Array(n));

  // Generic tree walk. mode 'cfr': traverser t, returns P0 value; weight w for averaging.
  let T = 0, W = 1;
  function cfr(m0: number, m1: number, s0: number, s1: number, r: number, leader: number, c0: number, c1: number, p0: number, p1: number, depth: number): number {
    if (over(s0, s1, r)) return payoff(s0, s1);
    const follower = 1 - leader;
    const lMask = leader === 0 ? m0 : m1, lCode = leader === 0 ? c0 : c1;
    const lNode = nodeAt(keyOf(lCode, 0, leader), lMask);
    const ls = bufs[depth * 2]; strategy(lNode, ls);
    const lv = bufs[depth * 2 + 1];
    let vLead = 0;
    const pL = leader === 0 ? p0 : p1, pF = leader === 0 ? p1 : p0;
    for (let i = 0; i < lNode.acts.length; i++) {
      const lt = lNode.acts[i];
      if (ls[i] === 0 && T !== leader && pL * ls[i] === 0) { lv[i] = 0; continue; }
      const fMask = follower === 0 ? m0 : m1, fCode = follower === 0 ? c0 : c1;
      const fNode = nodeAt(keyOf(fCode, 1 + (lt & 1), follower), fMask);
      const fs = bufs[depth * 2 + 2 * n + 2]; strategy(fNode, fs);
      const fsCopy = Float64Array.from(fs.subarray(0, fNode.acts.length));
      const fv = new Float64Array(fNode.acts.length);
      let vF = 0;
      const pLi = pL * ls[i];
      for (let j = 0; j < fNode.acts.length; j++) {
        const ft = fNode.acts[j];
        if (fsCopy[j] === 0 && T !== follower) { fv[j] = 0; continue; }
        const res = lt === ft ? 2 : (lt > ft ? leader : follower);
        const t0 = leader === 0 ? lt : ft, t1 = leader === 0 ? ft : lt;
        const n0 = m0 & ~(1 << t0), n1 = m1 & ~(1 << t1);
        const ns0 = s0 + (res === 0 ? 1 : 0), ns1 = s1 + (res === 1 ? 1 : 0);
        const nextLeader = res === 2 ? leader : res;
        const nc0 = c0 * B + sym(t0, t1, res, 0), nc1 = c1 * B + sym(t1, t0, res, 1);
        const q0 = leader === 0 ? pLi : pF * fsCopy[j], q1 = leader === 0 ? pF * fsCopy[j] : pLi;
        const v = cfr(n0, n1, ns0, ns1, r + 1, nextLeader, nc0, nc1, q0, q1, depth + 1);
        fv[j] = v; vF += fsCopy[j] * v;
      }
      // follower update (sign: follower's value = v if follower 0 else −v)
      if (T === follower) {
        const sign = follower === 0 ? 1 : -1;
        for (let j = 0; j < fNode.acts.length; j++) fNode.regret[j] = Math.max(0, fNode.regret[j] + pLi * sign * (fv[j] - vF));
      } else {
        const own = pF; for (let j = 0; j < fNode.acts.length; j++) fNode.sum[j] += W * own * fsCopy[j];
      }
      lv[i] = vF; vLead += ls[i] * vF;
    }
    if (T === leader) {
      const sign = leader === 0 ? 1 : -1;
      for (let i = 0; i < lNode.acts.length; i++) lNode.regret[i] = Math.max(0, lNode.regret[i] + pF * sign * (lv[i] - vLead));
    } else {
      for (let i = 0; i < lNode.acts.length; i++) lNode.sum[i] += W * pL * ls[i];
    }
    return vLead;
  }

  const t0 = Date.now();
  const curve: { iter: number; exploit: number }[] = [];
  for (let it = 1; it <= iters; it++) {
    W = it; // linear averaging
    for (T = 0; T < 2; T++) cfr(FULL, FULL, 0, 0, 0, 0, 0, 0, 1, 1, 0);
    if (it === iters || (iters >= 50 && it % Math.floor(iters / 5) === 0)) curve.push({ iter: it, exploit: exploitability() });
  }
  const seconds = (Date.now() - t0) / 1000;

  // ── Best response against the average strategy (exact). For player b we gather, per info set of b, the
  // opponent-and-chance reach of every history in it, processing rounds from the last to the first.
  function bestResponseValue(b: number): number {
    // Value for b of the best response. Recursive: returns, for a history, b's value given b's BR choices below.
    // BR at an info set must pick one action for all its histories: we collect (history → opp reach) lists by
    // walking the tree once per info set depth. Implementation: memoised two-pass over info sets.
    const brChoice = new Map<number, number>();
    // Pass 1: enumerate all b info sets with their histories' opponent reach, grouped by key, deepest first.
    type H = { m0: number; m1: number; s0: number; s1: number; r: number; leader: number; c0: number; c1: number; lt: number; reach: number };
    const groups = new Map<number, H[]>();
    const avgBuf = new Float64Array(n);
    function collect(m0: number, m1: number, s0: number, s1: number, r: number, leader: number, c0: number, c1: number, reach: number) {
      if (reach === 0 || over(s0, s1, r)) return;
      const follower = 1 - leader;
      const lMask = leader === 0 ? m0 : m1, lCode = leader === 0 ? c0 : c1;
      const lKey = keyOf(lCode, 0, leader);
      if (leader === b) { const g = groups.get(lKey) ?? []; g.push({ m0, m1, s0, s1, r, leader, c0, c1, lt: -1, reach }); groups.set(lKey, g); }
      const lNode = nodeAt(lKey, lMask);
      const ls = new Float64Array(lNode.acts.length); average(lNode, avgBuf); ls.set(avgBuf.subarray(0, lNode.acts.length));
      for (let i = 0; i < lNode.acts.length; i++) {
        const lt = lNode.acts[i];
        const rl = leader === b ? reach : reach * ls[i];
        if (rl === 0) continue;
        const fMask = follower === 0 ? m0 : m1, fCode = follower === 0 ? c0 : c1;
        const fKey = keyOf(fCode, 1 + (lt & 1), follower);
        if (follower === b) { const g = groups.get(fKey) ?? []; g.push({ m0, m1, s0, s1, r, leader, c0, c1, lt, reach: rl }); groups.set(fKey, g); }
        const fNode = nodeAt(fKey, fMask);
        const fs = new Float64Array(fNode.acts.length); average(fNode, avgBuf); fs.set(avgBuf.subarray(0, fNode.acts.length));
        for (let j = 0; j < fNode.acts.length; j++) {
          const ft = fNode.acts[j];
          const rf = follower === b ? rl : rl * fs[j];
          if (rf === 0) continue;
          const res = lt === ft ? 2 : (lt > ft ? leader : follower);
          const t0 = leader === 0 ? lt : ft, t1 = leader === 0 ? ft : lt;
          collect(m0 & ~(1 << t0), m1 & ~(1 << t1), s0 + (res === 0 ? 1 : 0), s1 + (res === 1 ? 1 : 0), r + 1, res === 2 ? leader : res,
            c0 * B + sym(t0, t1, res, 0), c1 * B + sym(t1, t0, res, 1), rf);
        }
      }
    }
    collect(FULL, FULL, 0, 0, 0, 0, 0, 0, 1);
    // Value of a history for b, with b following brChoice below (must be decided for deeper info sets first).
    // Memo by history (c0, c1 encode it fully); valid because info sets are decided deepest first.
    const memo = new Map<string, number>();
    function value(m0: number, m1: number, s0: number, s1: number, r: number, leader: number, c0: number, c1: number, ltFixed: number): number {
      if (over(s0, s1, r)) { const p = payoff(s0, s1); return b === 0 ? p : -p; }
      if (ltFixed < 0) { const k = c0 + ',' + c1; const hit = memo.get(k); if (hit !== undefined) return hit; const v = value2(m0, m1, s0, s1, r, leader, c0, c1, -1); memo.set(k, v); return v; }
      return value2(m0, m1, s0, s1, r, leader, c0, c1, ltFixed);
    }
    function value2(m0: number, m1: number, s0: number, s1: number, r: number, leader: number, c0: number, c1: number, ltFixed: number): number {
      const follower = 1 - leader;
      const lMask = leader === 0 ? m0 : m1, lCode = leader === 0 ? c0 : c1;
      const lNode = nodeAt(keyOf(lCode, 0, leader), lMask);
      let leads: [number, number][];
      if (ltFixed >= 0) leads = [[ltFixed, 1]];
      else if (leader === b) leads = [[brChoice.get(keyOf(lCode, 0, leader))!, 1]];
      else { average(lNode, avgBuf); leads = lNode.acts.map((t, i) => [t, avgBuf[i]] as [number, number]); }
      let v = 0;
      for (const [lt, pl] of leads) {
        if (pl === 0) continue;
        const fMask = follower === 0 ? m0 : m1, fCode = follower === 0 ? c0 : c1;
        const fKey = keyOf(fCode, 1 + (lt & 1), follower);
        const fNode = nodeAt(fKey, fMask);
        let fol: [number, number][];
        if (follower === b) fol = [[brChoice.get(fKey)!, 1]];
        else { average(fNode, avgBuf); fol = fNode.acts.map((t, j) => [t, avgBuf[j]] as [number, number]); }
        for (const [ft, pf] of fol) {
          if (pf === 0) continue;
          const res = lt === ft ? 2 : (lt > ft ? leader : follower);
          const t0 = leader === 0 ? lt : ft, t1 = leader === 0 ? ft : lt;
          v += pl * pf * value(m0 & ~(1 << t0), m1 & ~(1 << t1), s0 + (res === 0 ? 1 : 0), s1 + (res === 1 ? 1 : 0), r + 1, res === 2 ? leader : res,
            c0 * B + sym(t0, t1, res, 0), c1 * B + sym(t1, t0, res, 1), -1);
        }
      }
      return v;
    }
    // Decide info sets deepest first (more rounds played = deeper; within a round the answer comes after the lead).
    const depthOf = (key: number) => { const k = Math.floor(key / 2); let code = Math.floor(k / 4), d = 0; while (code > 0) { code = Math.floor(code / B); d++; } return d * 2 + (k % 4 === 0 ? 0 : 1); };
    const keys = [...groups.keys()].sort((a, c) => depthOf(c) - depthOf(a));
    for (const key of keys) {
      const hs = groups.get(key)!;
      const role = Math.floor(key / 2) % 4;
      const mask = b === 0 ? hs[0].m0 : hs[0].m1;
      let best = -Infinity, bestT = -1;
      for (const t of tilesOf(mask)) {
        let v = 0;
        for (const h of hs) {
          if (role === 0) v += h.reach * value(h.m0, h.m1, h.s0, h.s1, h.r, h.leader, h.c0, h.c1, t);
          else {
            const lt = h.lt, ft = t, leader = h.leader, follower = 1 - leader;
            const res = lt === ft ? 2 : (lt > ft ? leader : follower);
            const t0 = leader === 0 ? lt : ft, t1 = leader === 0 ? ft : lt;
            v += h.reach * value(h.m0 & ~(1 << t0), h.m1 & ~(1 << t1), h.s0 + (res === 0 ? 1 : 0), h.s1 + (res === 1 ? 1 : 0), h.r + 1, res === 2 ? leader : res,
              h.c0 * B + sym(t0, t1, res, 0), h.c1 * B + sym(t1, t0, res, 1), -1);
          }
        }
        if (v > best + 1e-12) { best = v; bestT = t; }
      }
      brChoice.set(key, bestT);
    }
    return value(FULL, FULL, 0, 0, 0, 0, 0, 0, -1);
  }
  function exploitability() { return (bestResponseValue(0) + bestResponseValue(1)) / 2; }

  // ── Statistics of the average strategy played against itself (exact expectation over the tree).
  const stats = {
    win: 0, draw: 0, loss: 0, early: 0, rounds: 0,
    firstLead: new Float64Array(n),
    answerTo: [new Float64Array(n), new Float64Array(n)], // round-1 answer distribution after a black / white lead
    topRound: new Float64Array(n + 1), // round (1-based) in which tile n−1 is played, either side (0 = never played)
    topWins: 0, topPlayed: 0,
    leaderWin: 0, followerWin: 0, roundDraws: 0, roundsPlayed: 0,
    margin: 0, wins: 0, // winning tile − losing tile, over rounds with a winner
    lowestAnswer: 0, answersSeen: 0, // answers with the follower's lowest tile in hand
    leadMid: 0, leads: 0, // leads with a tile neither lowest nor highest in hand
  };
  const avgBuf2 = new Float64Array(n);
  function walk(m0: number, m1: number, s0: number, s1: number, r: number, leader: number, c0: number, c1: number, p: number, topAt: number) {
    if (p < 1e-15) return;
    if (over(s0, s1, r)) {
      const pay = payoff(s0, s1);
      if (pay > 0) stats.win += p; else if (pay < 0) stats.loss += p; else stats.draw += p;
      if (r < n) stats.early += p;
      stats.rounds += p * r;
      stats.topRound[topAt] += p;
      return;
    }
    const follower = 1 - leader;
    const lMask = leader === 0 ? m0 : m1, lCode = leader === 0 ? c0 : c1;
    const lNode = nodeAt(keyOf(lCode, 0, leader), lMask); average(lNode, avgBuf2);
    const ls = Float64Array.from(avgBuf2.subarray(0, lNode.acts.length));
    for (let i = 0; i < lNode.acts.length; i++) {
      const lt = lNode.acts[i], pl = p * ls[i];
      if (pl < 1e-15) continue;
      if (r === 0) stats.firstLead[lt] += pl;
      stats.leads += pl; if (lNode.acts.length > 2 && lt !== lNode.acts[0] && lt !== lNode.acts[lNode.acts.length - 1]) stats.leadMid += pl;
      const fMask = follower === 0 ? m0 : m1, fCode = follower === 0 ? c0 : c1;
      const fNode = nodeAt(keyOf(fCode, 1 + (lt & 1), follower), fMask); average(fNode, avgBuf2);
      const fs = Float64Array.from(avgBuf2.subarray(0, fNode.acts.length));
      for (let j = 0; j < fNode.acts.length; j++) {
        const ft = fNode.acts[j], pf = pl * fs[j];
        if (pf < 1e-15) continue;
        if (r === 0) stats.answerTo[lt & 1][ft] += pf;
        stats.answersSeen += pf; if (ft === fNode.acts[0]) stats.lowestAnswer += pf;
        const res = lt === ft ? 2 : (lt > ft ? leader : follower);
        stats.roundsPlayed += pf;
        if (res === 2) stats.roundDraws += pf; else if (res === leader) stats.leaderWin += pf; else stats.followerWin += pf;
        if (res !== 2) { stats.wins += pf; stats.margin += pf * Math.abs(lt - ft); }
        let top = topAt;
        if (lt === n - 1 || ft === n - 1) {
          if (topAt === 0) top = r + 1;
          stats.topPlayed += pf * ((lt === n - 1 ? 1 : 0) + (ft === n - 1 ? 1 : 0));
          if (res !== 2 && ((res === leader && lt === n - 1) || (res === follower && ft === n - 1))) stats.topWins += pf;
        }
        const t0 = leader === 0 ? lt : ft, t1 = leader === 0 ? ft : lt;
        walk(m0 & ~(1 << t0), m1 & ~(1 << t1), s0 + (res === 0 ? 1 : 0), s1 + (res === 1 ? 1 : 0), r + 1, res === 2 ? leader : res,
          c0 * B + sym(t0, t1, res, 0), c1 * B + sym(t1, t0, res, 1), pf, top);
      }
    }
  }
  walk(FULL, FULL, 0, 0, 0, 0, 0, 0, 1, 0);
  const r4 = (x: number) => Number(x.toFixed(4));
  // Per round: when each side spends its top tile (either side; 1-based round of the FIRST top tile played).
  return {
    tiles: n, iterations: iters, seconds: Number(seconds.toFixed(1)), infoSets: table.size,
    exploitability: r4(curve.at(-1)!.exploit), curve: curve.map((c) => ({ iter: c.iter, exploit: r4(c.exploit) })),
    firstLeader: { win: r4(stats.win), draw: r4(stats.draw), loss: r4(stats.loss) },
    value: r4(stats.win - stats.loss),
    early: r4(stats.early), meanRounds: r4(stats.rounds),
    firstLead: [...stats.firstLead].map(r4),
    answerToBlack: [...stats.answerTo[0]].map((x) => r4(x / Math.max(1e-12, stats.answerTo[0].reduce((a, c) => a + c, 0)))),
    answerToWhite: [...stats.answerTo[1]].map((x) => r4(x / Math.max(1e-12, stats.answerTo[1].reduce((a, c) => a + c, 0)))),
    firstTopRound: [...stats.topRound].map(r4), // index 0 = top tile never played before the end
    topTileWinShare: r4(stats.topWins / Math.max(1e-12, stats.topPlayed)),
    leaderRoundWin: r4(stats.leaderWin / stats.roundsPlayed), followerRoundWin: r4(stats.followerWin / stats.roundsPlayed), roundDraw: r4(stats.roundDraws / stats.roundsPlayed),
    meanMargin: r4(stats.margin / stats.wins),
    lowestAnswerShare: r4(stats.lowestAnswer / stats.answersSeen),
    midLeadShare: r4(stats.leadMid / stats.leads),
  };
}

const solved = SIZES.map((n, i) => { const res = solve(n, ITERS[i] ?? ITERS.at(-1)!); console.error(`n=${n}: ${res.seconds}s, ${res.infoSets} info sets, exploitability ${res.exploitability}`); return res; });

// ── Part 2: records (aggregates only) ─────────────────────────────────────────────────────────────────────────────
const agg = (where: string, by: string) => `
select coalesce(json_agg(json_build_object('key', k, 'games', n, 'win', w, 'draw', d, 'loss', l, 'early', e, 'rounds', rr) order by n desc), '[]')
  from (select ${by} as k, count(*) as n,
               round(avg((result = 'win')::int)::numeric, 4) as w, round(avg((result = 'draw')::int)::numeric, 4) as d,
               round(avg((result = 'loss')::int)::numeric, 4) as l,
               round(avg(((detail->>'rounds')::int < 9)::int)::numeric, 4) as e,
               round(avg((detail->>'rounds')::numeric), 2) as rr
          from public.game_results where ${where} group by 1 having count(*) >= 30) s`;
let records: unknown = null;
if (!NO_DB) {
  const range = psqlJson(`select json_build_object('from', to_char(min(played_at) at time zone 'Asia/Seoul', 'YYYY-MM-DD'), 'to', to_char(max(played_at) at time zone 'Asia/Seoul', 'YYYY-MM-DD')) from public.game_results where game in ('black_white', 'black_white_2')`);
  records = {
    range,
    // 흑과 백: people against the AI, by level and (since personas) by persona; friend games (both seats are people).
    bwByMode: psqlJson(agg(`game = 'black_white'`, `mode`)),
    bwByLevel: psqlJson(agg(`game = 'black_white' and mode = 'ai'`, `detail->>'difficulty'`)),
    bwByPersona: psqlJson(agg(`game = 'black_white' and mode = 'ai' and detail ? 'persona'`, `detail->>'persona'`)),
    bw2ByMode: psqlJson(agg(`game = 'black_white_2'`, `mode`)),
    bw2ByLevel: psqlJson(agg(`game = 'black_white_2' and mode = 'ai'`, `detail->>'difficulty'`)),
  };
}

const out = { solved, records };
console.log(JSON.stringify(out, null, 2));
if (TS_OUT) writeData(TS_OUT, 'scripts/game-theory/black-white.ts', 'BW_GT', out, `Part 1 solves 흑과 백 with ${SIZES.join(" and ")} tiles by CFR+; part 2 is aggregate game_results numbers.`);
