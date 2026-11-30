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
