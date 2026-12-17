// 퍼즐의 게임이론 「고리의 안과 밖」: the inside/outside view of slitherlink on our 육각 슬리더링크 boards, and what fog
// changes on 안개 슬리더 boards.
//
//   node scripts/game-theory/loop-parity.ts                        # JSON on stdout
//   node scripts/game-theory/loop-parity.ts --ts src/content/game-theory/data/loop-parity.ts
//
// No player data, and no board from the 안개 슬리더 pool (that pool is secret and built from crypto seeds): fog boards here
// are fresh ones from the same generator (scripts/fog-slither/engine.ts makeBoard) with fixed seeds of our own.
// Part 1 (육각, src/lib/hexslither.ts): the board's corners (2 or 3 sides each), and for boards from generate() the step
//   solver's colourings by rule. Its solver runs the clue counts to a fixed point before the first connectivity step,
//   so the cells coloured before the first 'reach' or 'probe' step are what the counts alone settle.
// Part 2 (안개): for each practice size, numbers in sight at the start, how many rounds of "settle what is forced, lift the
//   fog it touches" a run takes, the one-step what-ifs it needs, and the share of edges settled while every cell they
//   touch was still in fog (decided by the loop's own corner rules, not by a number). The same boards are then played
//   with no fog (every number in sight) to compare.
import { HEX_SIZES, generate as genHex, geometry as hexGeo, solveSteps as hexSteps, type HexRule } from '../../src/lib/hexslither.ts';
import { makeBoard, simulate, type Level } from '../fog-slither/engine.ts';
import { argOf, writeData } from './db.ts';

const TS_OUT = argOf('--ts');
const HEX_BOARDS = 150, FOG_BOARDS = 80;
const r4 = (x: number) => Number(x.toFixed(4));

// ── Part 1 ──
const RULES: HexRule[] = ['zero', 'six', 'count', 'rim', 'reach', 'probe'];
const hex = HEX_SIZES.map((size) => {
  const g = hexGeo(size);
  const corners3 = g.vertEdges.filter((e) => e.length === 3).length, corners2 = g.vertEdges.filter((e) => e.length === 2).length;
  const rule = Object.fromEntries(RULES.map((k) => [k, 0])) as Record<HexRule, number>;
  let countsOnly = 0, clueShare = 0, insideShare = 0, probes = 0, loopLen = 0;
  const clueHist = [0, 0, 0, 0, 0, 0, 0];
  for (let s = 0; s < HEX_BOARDS; s++) {
    const { clues, colors, answer } = genHex(size, 4000 + s);
    const r = hexSteps({ size, clues });
    if (!r.solved) throw new Error('hex solver failed');
    probes += r.probes;
    const firstGlobal = r.steps.findIndex((st) => st.rule === 'reach' || st.rule === 'probe');
    countsOnly += firstGlobal < 0 ? r.steps.length : firstGlobal;
    for (const st of r.steps) rule[st.rule]++;
    clueShare += clues.filter((k) => k >= 0).length / clues.length;
    for (const k of clues) if (k >= 0) clueHist[k]++;
    insideShare += colors.filter((v) => v === 1).length / colors.length;
    loopLen += answer.filter((v) => v === 1).length;
    if (answer.filter((v) => v === 1).length % 2) throw new Error('odd loop on a hex board');
  }
  const cells = g.cells.length * HEX_BOARDS, clueTotal = clueHist.reduce((a, b) => a + b, 0);
  return {
    size, cells: g.cells.length, sides: g.edges.length, corners: g.verts.length, corners3, corners2, boards: HEX_BOARDS,
    clueShare: r4(clueShare / HEX_BOARDS), insideShare: r4(insideShare / HEX_BOARDS), loopMean: r4(loopLen / HEX_BOARDS),
    clueHist: clueHist.map((v) => r4(v / clueTotal)),
    countsOnlyShare: r4(countsOnly / cells), probesMean: r4(probes / HEX_BOARDS),
    ruleShare: Object.fromEntries(RULES.map((k) => [k, r4(rule[k] / cells)])),
  };
});

// ── Part 2 ──
const FOG: { n: number; level: Level }[] = [{ n: 5, level: 'easy' }, { n: 7, level: 'normal' }, { n: 8, level: 'normal' }, { n: 10, level: 'hard' }];
const fog = FOG.map(({ n, level }) => {
  let boards = 0, tried = 0, numbered = 0, shown = 0, rounds = 0, trials = 0, blind = 0, edges = 0, firstForced = 0;
  let clearRounds = 0, clearTrials = 0, clearSolved = 0;
  for (let seed = 1; boards < FOG_BOARDS; seed++) {
    tried++;
    const b = makeBoard(n, level, 0x5eed0000 + n * 100000 + seed);
    if (!b) continue;
    boards++;
    const num = b.full.filter((k) => k >= 0).length;
    numbered += num / (n * n);
    shown += b.shown / num;
    const sim = simulate(n, b.full, b.start, b.answer, level === 'easy' ? 0 : 1);
    if (!sim.ok) throw new Error('fog run failed');
    rounds += sim.rounds; trials += sim.trials; blind += sim.blind ?? 0; edges += b.answer.length; firstForced += sim.firstForced / b.answer.length;
    const clear = simulate(n, b.full, b.full.map((k) => k >= 0), b.answer, 1);
    if (clear.ok) clearSolved++;
    clearRounds += clear.rounds; clearTrials += clear.trials;
  }
  return {
    n, level, boards, tried,
    numberedShare: r4(numbered / boards), shownAtStart: r4(shown / boards),
    roundsMean: r4(rounds / boards), whatIfsMean: r4(trials / boards), blindShare: r4(blind / edges), firstForcedShare: r4(firstForced / boards),
    noFog: { solved: r4(clearSolved / boards), roundsMean: r4(clearRounds / boards), whatIfsMean: r4(clearTrials / boards) },
  };
});

const data = { seeds: { hex: '4000 + i', fog: 'own fixed seeds (not the pool)' }, hex, fog };
if (TS_OUT) writeData(TS_OUT, 'scripts/game-theory/loop-parity.ts', 'LOOP_GT', data, 'Hex boards from src/lib/hexslither.ts generate(); fog boards from scripts/fog-slither/engine.ts with our own seeds; no player data.');
else console.log(JSON.stringify(data, null, 2));
