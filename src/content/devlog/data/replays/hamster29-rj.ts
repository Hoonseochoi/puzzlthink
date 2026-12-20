// 불쌍한 햄스터29님의 러시아장기 매우 어려움 승리 세 판 (햄스터29님이 먼저 둔 판).
// Generated from the play records (read-only, 2026-12-20): the moves only, nothing else — no player, run or game id.
// Games against the AI: there is no hidden answer on the board. Cells 0–8 are A3 B3 C3 / A2 B2 C2 / A1 B1 C1.
import type { Action } from '@/lib/russianJanggi';

/** 결정적 장면 4: the AI's small cup is covered with a medium (move 4). */
export const HAMSTER_RJ_COVER: readonly Action[] = [{"kind":"place","size":2,"to":4},{"kind":"place","size":2,"to":0},{"kind":"place","size":2,"to":8},{"kind":"place","size":0,"to":2},{"kind":"place","size":1,"to":2},{"kind":"place","size":2,"to":2},{"kind":"place","size":1,"to":1},{"kind":"place","size":1,"to":6},{"kind":"place","size":0,"to":7}];
/** 결정적 장면 5: the centre large is lifted onto the AI's medium (move 8). */
export const HAMSTER_RJ_LIFT: readonly Action[] = [{"kind":"place","size":2,"to":4},{"kind":"place","size":0,"to":0},{"kind":"place","size":1,"to":0},{"kind":"place","size":2,"to":0},{"kind":"place","size":2,"to":1},{"kind":"place","size":1,"to":7},{"kind":"move","from":1,"to":7},{"kind":"place","size":1,"to":1},{"kind":"move","from":4,"to":1},{"kind":"place","size":2,"to":4},{"kind":"place","size":1,"to":8},{"kind":"place","size":0,"to":2},{"kind":"place","size":0,"to":6}];
/** The drill position (before move 8). */
export const HAMSTER_RJ_DRILL: readonly Action[] = [{"kind":"place","size":2,"to":4},{"kind":"place","size":0,"to":0},{"kind":"place","size":0,"to":1},{"kind":"place","size":1,"to":1},{"kind":"place","size":2,"to":1},{"kind":"place","size":1,"to":7},{"kind":"move","from":4,"to":7},{"kind":"place","size":2,"to":4},{"kind":"place","size":1,"to":0},{"kind":"place","size":2,"to":2},{"kind":"place","size":1,"to":6},{"kind":"place","size":0,"to":8},{"kind":"move","from":1,"to":8}];
