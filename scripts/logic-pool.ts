// Builds the logic-puzzle challenge pool: seeds with their one answer, as SQL for the logic_pool table.
// Usage: node scripts/logic-pool.ts batch=4 binairo=3000 onestroke=3000 colorlink=3000 > pool.sql
//        games: masyu, nonogram, starbattle, binairo, onestroke, colorlink, magicswap, blockstack, blockglass, nurikabe, hitori, kenken, hexslither, lightup, kakuro (a new batch number = new seeds)
//        then apply pool.sql to the database (rows already there are kept: on conflict do nothing).
// The old positional form still works: [masyu] [nonogram] [batch] [starbattle].
// Uses the same engines the browser uses, so a seed builds the same board on both sides.
import * as masyu from '../src/lib/masyu.ts';
import * as nonogram from '../src/lib/nonogram.ts';
import * as starbattle from '../src/lib/starbattle.ts';
import * as nurikabe from '../src/lib/nurikabe.ts';
import * as hitori from '../src/lib/hitori.ts';
import * as kenken from '../src/lib/kenken.ts';
import * as hexslither from '../src/lib/hexslither.ts';
import * as lightup from '../src/lib/lightup.ts';
import * as kakuro from '../src/lib/kakuro.ts';
import * as binairo from '../src/lib/binairo.ts';
import * as onestroke from '../src/lib/onestroke.ts';
import * as colorlink from '../src/lib/colorlink.ts';
import * as magicswap from '../src/lib/magicswap.ts';
import * as blockstack from '../src/lib/blockstack.ts';

type Game = 'masyu' | 'nonogram' | 'starbattle' | 'binairo' | 'onestroke' | 'colorlink' | 'magicswap' | 'blockstack' | 'blockglass' | 'nurikabe' | 'hitori' | 'kenken' | 'hexslither' | 'lightup' | 'kakuro';
const args = process.argv.slice(2);
const counts: Partial<Record<Game, number>> = {};
let batch = 1;
if (args.some((a) => a.includes('='))) {
  for (const a of args) {
    const [k, v] = a.split('=');
    if (k === 'batch') batch = Number(v); else counts[k as Game] = Number(v);
  }
} else {
  const [m = 2000, n = 3000, b = 1, s = 0] = args.map(Number);
  Object.assign(counts, { masyu: m, nonogram: n, starbattle: s });
  batch = b;
}

const pick = masyu.rng(20270109 + (batch - 1) * 7777);
const seeds = (count: number, draw = () => 1 + Math.floor(pick() * 2_000_000_000)) => {
  const set = new Set<number>();
  while (set.size < count) set.add(draw());
  return [...set];
};

/** One pool row per seed: (game, seed, challenge size, answer string). 마방진 스왑 stores its scrambled start and `|` fixed cells instead (any magic square keeping them wins). */
// 컬러 잇기 seeds come from its unique range (COLORLINK_UNIQUE_FROM and up), whose boards are proven to have one answer.
const BUILD: Record<Game, { size: number; answer: (seed: number) => string; draw?: () => number }> = {
  masyu: { size: masyu.MASYU_CHALLENGE_SIZE, answer: (seed) => masyu.encodeLines(masyu.generate(masyu.MASYU_CHALLENGE_SIZE, seed).lines, masyu.geometry(masyu.MASYU_CHALLENGE_SIZE).edgeCount) },
  nonogram: { size: nonogram.NONO_CHALLENGE_SIZE, answer: (seed) => nonogram.encodeCells(nonogram.generate(nonogram.NONO_CHALLENGE_SIZE, seed).grid, nonogram.NONO_CHALLENGE_SIZE ** 2) },
  starbattle: { size: starbattle.STAR_CHALLENGE_SIZE, answer: (seed) => starbattle.encodeCells(starbattle.generate(starbattle.STAR_CHALLENGE_SIZE, seed).answer) },
  binairo: { size: binairo.BINAIRO_CHALLENGE_SIZE, answer: (seed) => binairo.encodeCells(binairo.generate(binairo.BINAIRO_CHALLENGE_SIZE, seed).answer) },
  onestroke: { size: onestroke.ONESTROKE_CHALLENGE_SIZE, answer: (seed) => onestroke.encodeEdges(onestroke.generate(onestroke.ONESTROKE_CHALLENGE_SIZE, seed).answer) },
  colorlink: { size: colorlink.COLORLINK_CHALLENGE_SIZE, answer: (seed) => colorlink.encodeEdges(colorlink.generate(colorlink.COLORLINK_CHALLENGE_SIZE, seed).answer), draw: () => colorlink.uniqueSeed(pick) },
  magicswap: { size: magicswap.MAGIC_CHALLENGE_SIZE, answer: (seed) => magicswap.encodePool(magicswap.generate(magicswap.MAGIC_CHALLENGE_SIZE, seed)) },
  // 블록쌓기: the answer build as digits, '|', the hidden face (any build with the same views and counts wins).
  blockstack: { size: blockstack.BLOCKSTACK_CHALLENGE_SIZE, answer: (seed) => blockstack.encodePool(blockstack.generateSet('base', blockstack.BLOCKSTACK_CHALLENGE_SIZE, seed)) },
  blockglass: { size: blockstack.BLOCKSTACK_CHALLENGE_SIZE, answer: (seed) => blockstack.encodePool(blockstack.generateSet('glass', blockstack.BLOCKSTACK_CHALLENGE_SIZE, seed)) },
  nurikabe: { size: nurikabe.NURI_CHALLENGE_SIZE, answer: (seed) => nurikabe.encodeCells(nurikabe.generate(nurikabe.NURI_CHALLENGE_SIZE, seed).answer) },
  hitori: { size: hitori.HITORI_CHALLENGE_SIZE, answer: (seed) => hitori.encodeCells(hitori.generate(hitori.HITORI_CHALLENGE_SIZE, seed).answer) },
  kenken: { size: kenken.KENKEN_CHALLENGE_SIZE, answer: (seed) => kenken.encodeCells(kenken.generate(kenken.KENKEN_CHALLENGE_SIZE, seed).answer) },
  hexslither: { size: hexslither.HEX_CHALLENGE_SIZE, answer: (seed) => hexslither.encodeEdges(hexslither.generate(hexslither.HEX_CHALLENGE_SIZE, seed).answer) },
  // 라이트업: '1' per bulb, '0' elsewhere (black cells included); 카쿠로: one digit per cell, '0' in the black cells.
  lightup: { size: lightup.LIGHTUP_CHALLENGE_SIZE, answer: (seed) => lightup.encodeCells(lightup.generate(lightup.LIGHTUP_CHALLENGE_SIZE, seed).answer) },
  kakuro: { size: kakuro.KAKURO_CHALLENGE_SIZE, answer: (seed) => kakuro.encodeCells(kakuro.generate(kakuro.KAKURO_CHALLENGE_SIZE, seed).answer) },
};

const out: string[] = ['begin;'];
for (const game of Object.keys(BUILD) as Game[]) {
  const count = counts[game] ?? 0;
  if (!count) continue;
  const { size, answer, draw } = BUILD[game];
  const rows = seeds(count, draw).map((seed, i) => {
    if ((i + 1) % 500 === 0) console.error(`${game} ${i + 1}/${count}`);
    return `('${game}', ${seed}, ${size}, '${answer(seed)}')`;
  });
  for (let i = 0; i < rows.length; i += 500) {
    out.push(`insert into public.logic_pool (game, seed, size, answer) values\n${rows.slice(i, i + 500).join(',\n')}\non conflict do nothing;`);
  }
}
out.push('commit;');
console.log(out.join('\n'));
