// Checks for the 어려움 AI of 흑과 백: `npx tsx scripts/black-white/check.ts`
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PERSONA_IDS, personaMatch, seededRand } from '../../src/lib/aiPersona';
import { type BWColor, type BWRound, type Side, chooseAiTile, colorOf, handOf, isOver, nextLeader, other, possibleHistories, resolveRound } from '../../src/lib/blackWhite';
import { chooseHardTile, setBwPlan } from '../../src/lib/blackWhiteHard';
import { decodeBwPlan, encodeBwPlan, planWeights, spotOf } from '../../src/lib/blackWhitePlan';

let passed = 0;
const test = (name: string, fn: () => void) => { fn(); passed += 1; console.log(`ok  ${name}`); };
const plan = decodeBwPlan(new Uint8Array(readFileSync('public/ai/black-white-v1.bin')));
const rand = seededRand(20261231);

test('the table survives packing, and its spots only weigh tiles in hand', () => {
  const small = [{ key: 511, weights: [1, 0, 2, 0, 0, 0, 0, 0, 4] }, { key: 70_000 | 5, weights: [3, 0, 1, 0, 0, 0, 0, 0, 0] }];
  const back = decodeBwPlan(encodeBwPlan(small));
  assert.deepEqual(planWeights(back, 511)!.map((x) => x.weight), [4, 0, 8, 0, 0, 0, 0, 0, 15]);
  assert.equal(planWeights(back, 512), null);
  assert.ok(plan.keys.length > 50_000);
});

test('it never sees the other side’s numbers: any tiles that fit the colours and results give the same tile', () => {
  setBwPlan(plan);
  let compared = 0, inTable = 0;
  for (let game = 0; game < 400; game += 1) {
    const first = (game & 1) as Side, me = ((game >> 1) & 1) as Side;
    const persona = personaMatch(PERSONA_IDS[game % PERSONA_IDS.length], game);
    const rounds: BWRound[] = [];
    while (!isOver(rounds)) {
      const leader = nextLeader(rounds, first);
      const theirs = handOf(rounds, other(me));
      const laid = theirs[Math.floor(rand() * theirs.length)];
      const lead: BWColor | null = leader === me ? null : colorOf(laid);
      const seed = Math.floor(rand() * 2 ** 31);
      const mine = chooseHardTile(rounds, me, first, lead, persona, seededRand(seed));
      assert.ok(handOf(rounds, me).includes(mine));
      if (planWeights(plan, spotOf(rounds, me, lead))) inTable += 1;
      const others = possibleHistories(rounds, me);
      for (let k = 0; k < 3 && rounds.length; k += 1) {
        const h = others[Math.floor(rand() * others.length)];
        const twin = rounds.map((r, i) => ({ ...r, tiles: (me === 0 ? [r.tiles[0], h[i]] : [h[i], r.tiles[1]]) as [number, number] }));
        assert.equal(spotOf(twin, me, lead), spotOf(rounds, me, lead));
        assert.equal(chooseHardTile(twin, me, first, lead, persona, seededRand(seed)), mine);
        compared += 1;
      }
      rounds.push(leader === me ? resolveRound(leader, mine, laid) : resolveRound(leader, laid, mine));
    }
  }
  console.log(`     ${compared} comparisons, ${inTable} spots answered from the table`);
  assert.ok(compared > 5000);
});

test('it mixes: the same spot does not always get the same tile', () => {
  const persona = personaMatch('calc', 1);
  for (const lead of [null, 'black', 'white'] as const) assert.ok(new Set(Array.from({ length: 200 }, () => chooseHardTile([], 0, 0, lead, persona, rand))).size >= 5);
});

test('without the table the simulating AI answers', () => {
  setBwPlan(null);
  const persona = personaMatch('trap', 5);
  assert.equal(chooseHardTile([], 0, 0, 'black', persona, seededRand(9)), chooseAiTile([], 0, 0, 'black', 'hard', seededRand(9), persona));
});

console.log(`\n${passed} checks passed`);
