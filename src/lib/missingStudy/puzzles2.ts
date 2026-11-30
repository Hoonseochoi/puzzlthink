// The fixed puzzle boards of episode 2 「퍼즐 저택 살인사건」, re-checked by scripts/missing-study/check-ep2.ts (each has
// exactly the answers the story needs). Only the boards are here, as the player sees them; the codes that open the
// locks are on the server.
import type { BlockStackPuzzle } from '@/lib/blockstack';
import type { GyulCard, Ternary } from '@/lib/gyulhap';

/** 회장 폰 잠금 화면: nine 결합 cards on the 3×3 pad (shape, colour, background), slots 1–9 row by row. The board has
 *  exactly four 합; finding all four in a row and pressing 「결!」 opens the phone (story bible §18-3). */
const PHONE_CARDS: [Ternary, Ternary, Ternary][] = [[2, 2, 1], [1, 2, 1], [1, 2, 0], [2, 0, 2], [2, 0, 1], [0, 1, 2], [0, 1, 0], [1, 1, 2], [1, 0, 0]];
export const CHOI_PHONE_GYULHAP: GyulCard[] = PHONE_CARDS.map(([shape, color, background]) => ({ id: shape * 9 + color * 3 + background, shape, color, background }));
export const CHOI_PHONE_HAPS = 4;

/** 서재 책장의 블록 받침: 4×4, height 3, five colours, 16 blocks, one glass block (generate(4, 1222, 1), one answer).
 *  Cells row by row; 0 = nothing seen from that side. */
export const STUDY_BLOCKSTACK: BlockStackPuzzle = {
  size: 4, height: 3, colours: 5, blocks: 16, glass: 1, hidden: null,
  views: {
    top: [1, 2, 2, 0, 0, 4, 2, 0, 0, 0, 1, 4, 1, 5, 5, 5],
    front: [1, 5, 5, 5, 4, 1, 0, 4, 1, 4, 0, 0],
    back: [5, 2, 2, 1, 4, 0, 1, 4, 0, 0, 4, 1],
    left: [1, 4, 1, 5, 0, 1, 4, 4, 0, 4, 0, 1],
    right: [5, 5, 2, 2, 4, 4, 1, 0, 1, 0, 4, 0],
  },
};

/** 박비서 방 금고 (회장의 숫자 금고, 2막): a 4×4 mini sudoku — 1–4 once in every row, column and bold 2×2 box. Cells
 *  row by row, 0 = empty. The code is the four gold cells of the diagonal (top-left → bottom-right) once it is solved. */
export const PARK_SAFE = {
  size: 4,
  givens: [0, 0, 0, 3, 3, 0, 4, 0, 2, 0, 0, 0, 0, 0, 2, 4],
};

/** Every filling of a 4×4 mini sudoku with these givens (at most `limit`). */
export function sudoku4Solutions(givens: number[], limit = 2): number[][] {
  const out: number[][] = [];
  const g = [...givens];
  const ok = (i: number, v: number) => {
    const r = Math.floor(i / 4), c = i % 4, br = r - (r % 2), bc = c - (c % 2);
    for (let k = 0; k < 4; k++) if (g[r * 4 + k] === v || g[k * 4 + c] === v) return false;
    for (let y = br; y < br + 2; y++) for (let x = bc; x < bc + 2; x++) if (g[y * 4 + x] === v) return false;
    return true;
  };
  const go = (i: number) => {
    if (out.length >= limit) return;
    if (i === 16) { out.push([...g]); return; }
    if (g[i]) { go(i + 1); return; }
    for (let v = 1; v <= 4; v++) if (ok(i, v)) { g[i] = v; go(i + 1); g[i] = 0; }
  };
  go(0);
  return out;
}
