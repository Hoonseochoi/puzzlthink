// The fixed puzzle boards of episode 2 「퍼즐 저택 살인사건」, re-checked by scripts/missing-study/check-ep2.ts (each has
// exactly the answers the story needs). Only the boards are here, as the player sees them; the codes that open the
// locks are on the server.
import type { BlockStackPuzzle } from '@/lib/blockstack';
import type { GyulCard, Ternary } from '@/lib/gyulhap';
import type { TrailBoard } from './trail';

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

// ── 1막의 손 퍼즐: the site's logic boards at 5×5 (each with exactly one answer: check-ep2 runs each engine's solver).
// The filled board is the lock's code, as EP.1's phone slitherlink; the server keeps the filled board to compare. ──

/** A logic board by lock id: 'loop' = 슬리더링크 (clues per cell row by row, -1 none), 'onestroke' = 한붓길 (numbers per
 *  cell, 0 none), 'hitori' = 히토리 (a number in every cell). */
/** `pic`: a picture shown with the board (public/puzzle-mansion/ev/<pic>.webp). Until its file is there the board shows
 *  without it (a trail board draws its own snow). */
export type Logic2Board =
  | ({ type: 'trail'; pic?: string } & TrailBoard)
  | { type: 'onestroke'; size: number; numbers: number[]; pic?: string }
  | { type: 'hitori'; size: number; grid: number[]; pic?: string };

export const LOGIC2: Record<string, Logic2Board> = {
  // 현관 앞 눈밭 · 눈 위 발자국 (7×7 seen from above: house row on top, steps at column 4, hedge on the left)
  'look-hedge': { type: 'trail', pic: 'yard-top', size: 7, start: 4, end: 43, prints: [11, 13, 32, 34, 36, 39],
    props: [{ at: 19, kind: 'urn' }, { at: 31, kind: 'lamp' }, { at: 41, kind: 'urn' }, { at: 46, kind: 'lamp' }] },
  // 차고 문 패널 · 회장이 손수 만든 회로 잠금 (onestroke.generate(5, 2))
  'look-garage': { type: 'onestroke', pic: 'garage-panel-open', size: 5, numbers: [0, 0, 0, 0, 0, 0, 3, 0, 0, 0, 2, 0, 1, 0, 0, 0, 5, 0, 0, 4, 0, 0, 0, 0, 0] },
  // 도련님 폰 폴더 · 퍼즐 게임 시제품 「첫 판」 (hitori.generate(5, 2))
  'son-proto': { type: 'hitori', size: 5, grid: [2, 5, 1, 1, 3, 3, 4, 3, 3, 5, 4, 1, 3, 4, 2, 2, 3, 4, 2, 1, 3, 2, 5, 3, 4] },
};

/** 주방 칼꽂이: the dish rack the three washed knives lie in (public/puzzle-mansion/ev/<pic>.webp), shown when its file is there. */
export const KNIFE_PIC = 'knife-rack';

/** 주방 칼꽂이: five blade-shaped slots, left to right, and the knives still in the house. A slot fits the knife of its
 *  shape (length and width as a share of the block's depth, the edge's profile). */
export type KnifeShape = { len: number; width: number; edge: 'curve' | 'serrated' | 'flat' | 'point' };
export const KNIFE_SLOTS: KnifeShape[] = [
  { len: 0.86, width: 0.1, edge: 'serrated' },
  { len: 0.46, width: 0.09, edge: 'point' },
  { len: 0.6, width: 0.2, edge: 'flat' },
  { len: 0.92, width: 0.2, edge: 'curve' },
  { len: 0.7, width: 0.15, edge: 'curve' },
];
export const KNIVES: (KnifeShape & { id: string; label: string })[] = [
  { id: 'paring', label: '과도', len: 0.46, width: 0.09, edge: 'point' },
  { id: 'bread', label: '빵칼', len: 0.86, width: 0.1, edge: 'serrated' },
  { id: 'veg', label: '채소칼', len: 0.6, width: 0.2, edge: 'flat' },
];

/** A picture to take photos of (public/puzzle-mansion/ev/<pic>.webp): its spots (x, y and reach r in % of the width,
 *  measured on the 800×600 file) and how many photos go. Which spots are wanted is on the server. */
export type CameraBoard = { pic: string; need: number; spots: { id: string; label: string; x: number; y: number; r: number }[] };
export const CAMERA2: Record<string, CameraBoard> = {
  // 회장 침실 · 이형사에게 보낼 사진 (photo-bed.webp, 12/12)
  'send-photo': { pic: 'photo-bed', need: 3, spots: [
    { id: 'handle', label: '칼 손잡이', x: 62, y: 37, r: 4.5 },
    { id: 'chest', label: '가슴', x: 57, y: 50, r: 6 },
    { id: 'face', label: '얼굴', x: 55, y: 27, r: 5.5 },
    { id: 'sheet', label: '이불과 시트', x: 50, y: 71, r: 11 },
    { id: 'glass', label: '협탁의 물컵', x: 93, y: 36, r: 5 },
    { id: 'window', label: '창문', x: 7, y: 17, r: 7 },
    { id: 'slippers', label: '슬리퍼', x: 95, y: 82, r: 6 },
  ] },
};
