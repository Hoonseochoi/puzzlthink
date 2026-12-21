// DD님의 안개 슬리더: two crops of one practice board (10×10 어려움) and two practice fragments for the drills.
// Generated from the play record (read-only, 2026-12-21): only the 5×5 piece around each moment, the numbers that piece
// shows while it is on screen, and the moves inside it with their time from the start. No board, run or player id, no
// whole board and no answer beyond the drawn edges. Region-war boards (still in play) are not used.
// Crop cells are named from the crop itself (A–E, 1–5), not from the real board.

/** The bottom-right corner (real board F6–J10): the start, then the two border lines read from the corner 2, then the 2's own two sides. */
export const DD_CORNER = {"n":5,"clues":".0..2..............12...2","start":"0100100000000000000110001","moves":[[4299,28,1],[4580,53,1],[5119,29,1],[5372,59,1]]} as const;
/** Two 3s touching at a corner (real board C1–G5): two crosses already there, then the four outer lines. */
export const DD_DIAGONAL = {"n":5,"clues":".....23.....31.....23....","start":"0000001000001000000110000","moves":[[0,29,0],[0,59,0],[16415,37,1],[16648,6,1],[16935,17,1],[17172,45,1]]} as const;
/** Drill A: a 2 in the top-left corner of a fresh 4×4 piece, everything else under fog. */
export const DD_DRILL_CORNER = {"n":4,"clues":"2...............","start":"1000000000000000","moves":[]} as const;
/** Drill B: 3s on C2 and B3 of a fresh 4×4 piece (the other diagonal). */
export const DD_DRILL_DIAGONAL = {"n":4,"clues":"......3..3......","start":"0000001001000000","moves":[]} as const;
