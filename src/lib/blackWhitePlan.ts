// 흑과 백 어려움: a mixed strategy worked out in advance (scripts/black-white/solve.ts, no player data) and looked up
// in play. The game is one of hidden numbers, so its best play is to mix tiles in the right proportions rather than
// to always pick one: there is no habit to read, and none of the player's habits is assumed either.
//
// A "spot" is what the player to move can see, squeezed into one number: my tiles left, how many black tiles the
// other side has left, the score, whether I lead or answer (and which colour), and roughly how big the tiles they
// have spent are, per colour, from who won each round against which of my tiles. Nothing in it depends on a number
// the other side played: spotOf() reads only their colours and the results.
import { type BWColor, type BWRound, type Side, other } from './blackWhite';

/** Role in the round: 0 lead, 1 answer a black tile, 2 answer a white tile. */
export type BwRole = 0 | 1 | 2;

/** Doubled average of the tiles they can have played: BW_EST[0 black / 1 white][0 they won, 1 I won, 2 draw][my tile]. */
export const BW_EST: number[][][] = [0, 1].map((c) => [0, 1, 2].map((res) => Array.from({ length: 9 }, (_, t) => {
  const fit = Array.from({ length: 9 }, (__, o) => o).filter((o) => o % 2 === c && (res === 0 ? o > t : res === 1 ? o < t : o === t));
  return fit.length ? Math.round((2 * fit.reduce((a, b) => a + b, 0)) / fit.length) : 0;
})));

/** Mean size of the spent tiles of one colour: 0 small, 1 about average (or none spent), 2 big. */
const size = (spent: number, count: number) => {
  if (!count) return 1;
  const m = spent / count / 2;
  return m < 2.8 ? 0 : m < 5.2 ? 1 : 2;
};

/** hand 9 bits · their black left 3 · score 4 · role 2 · spent black 2 · spent white 2 = 22 bits. */
export function bwSpot(hand: number, oppBlackLeft: number, diff: number, role: BwRole, spentBlack: number, spentWhite: number, rounds: number) {
  const black = 5 - oppBlackLeft;
  const d = Math.max(-6, Math.min(6, diff)) + 6;
  return hand | (oppBlackLeft << 9) | (d << 12) | (role << 16) | (size(spentBlack, black) << 18) | (size(spentWhite, rounds - black) << 20);
}

/** The spot `me` is in: my tiles, their colours and the results, nothing else. */
export function spotOf(rounds: BWRound[], me: Side, lead: BWColor | null): number {
  const opp = other(me);
  let hand = 511, blackLeft = 5, diff = 0, black = 0, white = 0;
  for (const r of rounds) {
    const mine = r.tiles[me];
    const res = r.winner === null ? 2 : r.winner === opp ? 0 : 1;
    hand &= ~(1 << mine);
    diff += res === 2 ? 0 : res === 1 ? 1 : -1;
    if (r.colors[opp] === 'white') white += BW_EST[1][res][mine]; else { black += BW_EST[0][res][mine]; blackLeft -= 1; }
  }
  return bwSpot(hand, blackLeft, diff, lead === null ? 0 : lead === 'black' ? 1 : 2, black, white, rounds.length);
}

// ── The table (public/ai/black-white-v1.bin) ────────────────────────────────────────────────────────────────────────
// Bytes: spot count (uint32), then per spot the gap to the previous spot (7 bits a byte, high bit = more follows),
// then one 4-bit weight per tile in the hand, spots and tiles in ascending order.
export type BwPlan = { keys: Uint32Array; at: Uint32Array; nibbles: Uint8Array };

const bits = (n: number) => { let c = 0; for (let x = n; x; x &= x - 1) c += 1; return c; };

export function encodeBwPlan(spots: { key: number; weights: number[] }[]): Uint8Array {
  const out: number[] = [spots.length & 255, (spots.length >> 8) & 255, (spots.length >> 16) & 255, spots.length >>> 24];
  const nib: number[] = [];
  let prev = 0;
  for (const s of [...spots].sort((a, b) => a.key - b.key)) {
    let gap = s.key - prev;
    prev = s.key;
    while (gap > 127) { out.push((gap & 127) | 128); gap >>= 7; }
    out.push(gap);
    const top = Math.max(...s.weights, 1e-9);
    for (let t = 0; t < 9; t += 1) if ((s.key >> t) & 1) nib.push(Math.round((s.weights[t] / top) * 15));
  }
  for (let i = 0; i < nib.length; i += 2) out.push(nib[i] | ((nib[i + 1] ?? 0) << 4));
  return Uint8Array.from(out);
}

export function decodeBwPlan(bytes: Uint8Array): BwPlan {
  const n = bytes[0] | (bytes[1] << 8) | (bytes[2] << 16) | (bytes[3] << 24);
  if (!(n > 0 && n < bytes.length)) throw new Error('bad plan'); // not our file (every spot takes at least a byte)
  const keys = new Uint32Array(n), at = new Uint32Array(n);
  let p = 4, key = 0, nib = 0;
  for (let i = 0; i < n; i += 1) {
    let gap = 0, shift = 0, b: number;
    do { b = bytes[p]; p += 1; gap |= (b & 127) << shift; shift += 7; } while (b > 127);
    key += gap;
    keys[i] = key; at[i] = nib;
    nib += bits(key & 511);
  }
  if (bytes.length !== p + Math.ceil(nib / 2)) throw new Error('bad plan');
  return { keys, at, nibbles: bytes.subarray(p) };
}

/** The plan's weights for this spot (0–15 per tile), or null when the spot is not in the table. */
export function planWeights(plan: BwPlan, key: number): { tile: number; weight: number }[] | null {
  let lo = 0, hi = plan.keys.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (plan.keys[mid] < key) lo = mid + 1; else if (plan.keys[mid] > key) hi = mid - 1; else {
      let i = plan.at[mid];
      const out: { tile: number; weight: number }[] = [];
      for (let t = 0; t < 9; t += 1) if ((key >> t) & 1) { out.push({ tile: t, weight: (plan.nibbles[i >> 1] >> (i & 1 ? 4 : 0)) & 15 }); i += 1; }
      return out.some((x) => x.weight > 0) ? out : null;
    }
  }
  return null;
}
