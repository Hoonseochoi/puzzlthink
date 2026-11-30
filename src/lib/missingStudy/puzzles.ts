// The fixed puzzle boards of episode 1 (found by scripts/missing-study/find-boards.ts and re-checked by
// scripts/missing-study/check.ts: each has exactly one answer and is easy). Only the boards are here; the answers
// that open the locks are on the server.
import type { Clues } from '@/lib/nonogram';

/** 휴대폰 잠금: 슬리더링크 on the lock screen's 7×7 dots (6×6 cells). Row by row, −1 = no number. */
export const PHONE_SLITHER = {
  rows: 6, cols: 6,
  clues: [1, -1, -1, -1, 1, 0, 3, -1, 2, 1, -1, 1, -1, -1, 3, 2, -1, 2, 3, 1, 3, 1, -1, -1, -1, 1, 2, 3, 1, 1, -1, 1, -1, 2, 1, 2],
};

/** 메모 「앨범 비번」: an 8×8 nonogram whose picture is the album's four digits. */
export const ALBUM_NONOGRAM: { size: number; clues: Clues } = {
  size: 8,
  clues: {
    rows: [[2,  3],  [1,  1,  1],  [1,  1,  1],  [1,  3],  [3,  3],  [2,  1,  1],  [1,  1,  1],  [3,  3]],
    cols: [[1,  1,  1],  [6,  1],  [4],  [],  [8],  [1,  2,  1],  [8],  []],
  },
};

/** 보안 폴더: a 6×6 colour link. `ends[cell]` = colour 1…5 on a pair's two stones. */
export const VAULT_COLORLINK = {
  size: 6,
  ends: [0, 0, 5, 0, 0, 0, 0, 0, 3, 4, 0, 0, 0, 0, 1, 2, 0, 0, 2, 3, 0, 0, 0, 0, 0, 1, 0, 0, 4, 0, 0, 0, 0, 0, 5, 0],
};

/** The secure folder's five colours (keypad and board share them). Shapes help colour-blind players. */
export const VAULT_COLORS = [
  { id: 1, name: '빨강', en: 'Red', hex: '#ff5a5f', shape: '●' },
  { id: 2, name: '파랑', en: 'Blue', hex: '#3f8cff', shape: '■' },
  { id: 3, name: '노랑', en: 'Yellow', hex: '#ffc83d', shape: '▲' },
  { id: 4, name: '초록', en: 'Green', hex: '#35c46a', shape: '◆' },
  { id: 5, name: '보라', en: 'Purple', hex: '#a46bff', shape: '★' },
] as const;

/** 바다문 (the sea house's door lock app): a 6×6 비나이로. Cells 0 empty · 1 black · 2 white; signs between two cells. */
export const SEADOOR_BINAIRO = {
  size: 6,
  givens: [2, 0, 1, 0, 1, 0, 2, 0, 1, 2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 1, 0, 0, 0, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0, 2],
  signs: [{ a: 1, b: 7, same: true }, { a: 26, b: 27, same: true }, { a: 4, b: 5, same: true }, { a: 22, b: 23, same: false }],
};

/** 스크랩 (the scrap folder): a 6×6 스타배틀, one star per row, column and region; no two stars touch. */
export const SCRAP_STARS = {
  size: 6,
  regions: [1, 0, 0, 0, 0, 0, 1, 1, 1, 2, 0, 0, 3, 1, 1, 2, 2, 0, 3, 4, 4, 4, 2, 0, 3, 4, 4, 4, 2, 0, 5, 5, 5, 4, 4, 4],
};
