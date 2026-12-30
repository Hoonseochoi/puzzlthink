// 뒤집기 오목 '어려움' (src/lib/flipOmokHard.ts) checks and self-play:
//   npx tsx scripts/flip-omok/hard.ts verify [games=40]            the search board agrees with the rules engine on random games
//   npx tsx scripts/flip-omok/hard.ts arena [pairs=10] [ms=300] [level=hard] [seed=1]   against the rule-based AI, both sides of each opening
import assert from 'node:assert/strict';
import { type Board, type Charges, type FlipMove, type Player, chooseMove, emptyBoard, flipsFor, fullCharges, isForbidden, isLegal, legalMoves, other, play } from '../../src/lib/flipOmok';
import { FlipEngine } from '../../src/lib/flipOmokHard';

const rng = (seed: number) => { let a = seed * 7919; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const [mode = 'verify', n, msArg, level = 'hard', seedArg] = process.argv.slice(2);
const spend = (c: Charges, p: Player, m: FlipMove): Charges => { const x = [...c] as Charges; if (m.flip) x[p]--; return x; };
const e = new FlipEngine();

if (mode === 'verify') {
  let positions = 0, moves = 0, bans = 0;
  for (let i = 0; i < Number(n ?? 40); i++) {
    const r = rng(i + 1);
    let b = emptyBoard(), c = fullCharges(), p: Player = 1;
    b[7 * 15 + 7] = 1; p = 2;
    for (let k = 0; k < 90; k++) {
      e.load(b, c);
      const before = [e.s1, e.s2, e.ha, e.hb, e.four.join()], fives: number[] = [], want: number[] = [], F: number[] = [];
      for (let at = 0; at < 225; at++) {
        if (b[at] || !e.near[at]) continue;
        for (const flip of [false, true]) {
          if (flip && (!flipsFor(b, at, p).length || !c[p])) continue;
          const res = play(b, at, p, flip), m = at + (flip ? 256 : 0);
          e.make(m, p);
          assert.deepEqual([...e.b], res.board, 'the same board after a move');
          if (!res.win) { const ban = e.doubleThree(at, p); assert.equal(ban, isForbidden(b, at, p, flip), `쌍삼 at ${at} flip ${flip} game ${i} move ${k}`); if (ban) bans++; }
          e.unmake(m, p); moves++;
          if (res.win && !flip) want.push(at);
        }
      }
      e.fivePoints(p, fives); fives.sort((x, y) => x - y);
      assert.deepEqual(fives, want, 'the same five points');
      assert.deepEqual([e.s1, e.s2, e.ha, e.hb, e.four.join()], before, 'undo restores the board');
      positions++; void F;
      const L = legalMoves(b, p, c).filter((m) => !play(b, m.at, p, m.flip).win);
      if (!L.length) break;
      const m = r() < 0.5 ? L[Math.floor(r() * L.length)] : (() => { const x = e.choose(b, p, c, 3, r).move!; return play(b, x.at, p, x.flip).win ? L[0] : x; })();
      assert.ok(isLegal(b, m, p, c), 'a legal move');
      b = play(b, m.at, p, m.flip).board; c = spend(c, p, m); p = other(p);
    }
  }
  console.log(`verify: ${positions} positions, ${moves} moves, ${bans} 쌍삼 — all agree with the rules`);
} else {
  const pairs = Number(n ?? 10), ms = Number(msArg ?? 300), r = rng(Number(seedArg ?? 1));
  let w = 0, l = 0, d = 0, depth = 0, count = 0, slow = 0, len = 0;
  for (let i = 0; i < pairs; i++) {
    const open: Board = emptyBoard(); open[112] = 1;
    let p0: Player = 2;
    for (let k = 0; k < 3; k++) { const L = legalMoves(open, p0, [0, 0, 0]); open[L[Math.floor(r() * L.length)].at] = p0; p0 = other(p0); }
    for (const mine of [1, 2] as Player[]) {
      let b = open.slice(), c = fullCharges(), p = p0, k = 0, won: Player | 0 = 0;
      for (; k < 180; k++) {
        let m: FlipMove;
        if (p === mine) { const t = performance.now(), x = e.choose(b, p, c, ms, r); slow = Math.max(slow, performance.now() - t); depth += x.depth; count++; m = x.move!; } else m = chooseMove(b, p, c, level as 'hard' | 'normal');
        assert.ok(m && isLegal(b, m, p, c), 'legal move');
        const res = play(b, m.at, p, m.flip);
        b = res.board; c = spend(c, p, m);
        if (res.win) { won = p; break; }
        p = other(p);
      }
      len += k;
      if (!won) d++; else if (won === mine) w++; else l++;
    }
  }
  console.log(`search ${ms} ms vs ${level}: ${w}-${l}, draws ${d} | depth ${(depth / count).toFixed(1)}, slowest ${slow.toFixed(0)} ms, ${(len / pairs / 2).toFixed(0)} moves a game`);
}
