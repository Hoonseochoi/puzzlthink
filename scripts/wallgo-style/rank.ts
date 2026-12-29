// The engine's view of every human turn: which moves the 매우 어려움 search rates close to its best, with scores.
//   node --import ./scripts/puzzle-cube/ts.mjs scripts/wallgo-style/rank.ts --players 1:1,1:2,2:1 --ms 700 --jobs 5
// `players` = variant:number (players.tsv). Resumable: turns already in ranks.jsonl are skipped. Private output.
import { fork } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { hellRank } from '../../src/lib/wallgoHell';
import { OUT, loadTurns } from './games';

const args = new Map<string, string>();
for (let i = 2; i < process.argv.length; i += 2) args.set(process.argv[i].slice(2), process.argv[i + 1]);
const jobs = Number(args.get('jobs') ?? 5), ms = Number(args.get('ms') ?? 700), maxPly = Number(args.get('ply') ?? 28), part = Number(args.get('part') ?? -1);
const players = new Set((args.get('players') ?? '1:1,2:1').split(','));
const FILE = `${OUT}/ranks.jsonl`;
/** Wider than the AI's own margins: the player often picks moves the engine dislikes, and habits are fitted on those too. */
const MARGIN = 8, WIDTH = 999;

if (part < 0) {
  const start = Date.now();
  await Promise.all(Array.from({ length: jobs }, (_, k) => new Promise<void>((resolve, reject) => {
    fork(fileURLToPath(import.meta.url), [...process.argv.slice(2), '--part', `${k}`]).on('exit', (code) => (code ? reject(new Error(`part ${k}: ${code}`)) : resolve()));
  })));
  console.log(`done in ${Math.round((Date.now() - start) / 1000)} s`);
} else {
  const done = new Set(existsSync(FILE) ? readFileSync(FILE, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l).id) : []);
  const mine = loadTurns().filter((t) => players.has(`${t.variant}:${t.no}`) && t.ply < maxPly && !done.has(t.id)).filter((_, i) => i % jobs === part);
  for (const t of mine) {
    const r = hellRank({ variant: t.variant, pieces: t.pieces, walls: t.walls, toMove: 0, placeQueue: t.queue, firstMover: t.first, timeMs: ms, seed: 7 }, MARGIN, WIDTH);
    if (!r) continue;
    appendFileSync(FILE, `${JSON.stringify({ id: t.id, depth: r.depth, decided: r.decided, moves: r.moves.map((m) => (m.cell !== undefined ? [m.score, m.cell] : [m.score, m.from, m.to, m.dir])) })}\n`);
  }
}
