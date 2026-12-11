// 3층 오목 '매우 어려움' checks and self-play:
//   npx tsx scripts/three-story-omok/hell.ts verify [games=60]      the search board agrees with the rules engine on random games
//   npx tsx scripts/three-story-omok/hell.ts arena [games=20] [ms=600] [level=hard] [seed=1]   hell against another level
import assert from 'node:assert/strict';
import { type TsoSeat, isLegal, legalActions, newRound, play, turnOf } from '../../src/lib/threeStoryOmok';
import { type TsoLevel, chooseTsoAction } from '../../src/lib/threeStoryOmokAi';
import { TsoEngine, encodeTsoMove } from '../../src/lib/threeStoryOmokHell';
import { rng } from './sim';

const [mode = 'arena', n, msArg, levelArg, seedArg] = process.argv.slice(2);

if (mode === 'verify') {
  const games = Number(n ?? 60);
  const e = new TsoEngine();
  let positions = 0, moves = 0, wins = 0;
  for (let i = 0; i < games; i++) {
    const r = rng(77 + i);
    let g = newRound((i % 2) as TsoSeat);
    while (!g.ending) {
      const me = turnOf(g);
      const acts = legalActions(g);
      e.load(g);
      const before = [e.score, e.ha, e.hb, e.third.join()];
      const winners: number[] = [];
      for (const a of acts) {
        const m = encodeTsoMove(a);
        const out = e.play(m, me); e.unmake(m, me);
        const next = play(g, a)!;
        const want = next.winner === null ? 0 : next.winner === me ? 1 : -1;
        assert.equal(out, want, `outcome of ${JSON.stringify(a)} at ply ${g.ply} of game ${i}`);
        if (want === 1) winners.push(m);
        moves++;
      }
      assert.deepEqual([e.score, e.ha, e.hb, e.third.join()], before, 'undo restores the board');
      const found: number[] = []; e.winsFor(me, found, 999);
      assert.deepEqual([...found].sort((x, y) => x - y), winners.sort((x, y) => x - y), `wins in one at ply ${g.ply} of game ${i}`);
      wins += winners.length; positions++;
      // Half random, half the easy AI, so boards get both tangled and sharp; wins are skipped to keep the game going.
      const pick = r() < 0.5 ? acts[Math.floor(r() * acts.length)] : chooseTsoAction(g, 'easy', r)!;
      const calm = acts.filter((a) => !play(g, a)!.ending);
      g = play(g, play(g, pick)!.ending && calm.length ? calm[Math.floor(r() * calm.length)] : pick)!;
    }
  }
  console.log(`verify: ${games} games, ${positions} positions, ${moves} moves, ${wins} wins in one — all agree with the rules`);
} else {
  const games = Number(n ?? 20), ms = Number(msArg ?? 600), level = (levelArg ?? 'hard') as TsoLevel, seed = Number(seedArg ?? 1);
  const e = new TsoEngine();
  const res = { hell: 0, other: 0, draw: 0 }; const asFirst = { w: 0, n: 0 };
  let depth = 0, count = 0, slow = 0; const kinds: Record<string, number> = {}; const plies: number[] = [];
  for (let i = 0; i < games; i++) {
    const r = rng(seed * 1000 + i);
    const hellFirst = i % 2 === 0;
    let g = newRound(hellFirst ? 0 : 1); // seat 0 = hell
    while (!g.ending) {
      let a;
      if (turnOf(g) === 0) {
        const t = performance.now();
        const c = e.choose(g, ms, r); a = c.action!;
        slow = Math.max(slow, performance.now() - t); depth += c.depth; count++;
      } else a = chooseTsoAction(g, level, r) ?? legalActions(g)[0];
      assert.ok(isLegal(g, turnOf(g), a), 'legal move');
      g = play(g, a)!;
    }
    kinds[g.ending!] = (kinds[g.ending!] ?? 0) + 1; plies.push(g.ply);
    if (g.winner === 0) res.hell++; else if (g.winner === 1) res.other++; else res.draw++;
    if (hellFirst) { asFirst.n++; if (g.winner === 0) asFirst.w++; }
  }
  plies.sort((x, y) => x - y);
  console.log(`hell (${ms} ms) vs ${level}, ${games} rounds: hell ${res.hell} · ${level} ${res.other} · draws ${res.draw} (hell going first ${asFirst.w}/${asFirst.n})`);
  console.log(`endings ${JSON.stringify(kinds)}, median ${plies[plies.length >> 1]} actions, avg depth ${(depth / count).toFixed(1)}, slowest ${slow.toFixed(0)} ms`);
}
