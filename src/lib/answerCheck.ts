// After a room match: my work next to the answer. Used only on a finished board (friend / open rooms), never while
// anyone is still solving. Only what I put down and got wrong is "wrong"; what I had not done yet is "left".
import { type LogicBoard, emptyMarks, isFixed, partLength, solved } from './logicPuzzles';

export type AnswerCheck = {
  /** Places I marked that the answer does not have (edges, cells; 블록쌓기: base cells, k·n² + cell on board k). */
  wrong: ReadonlySet<number>;
  /** Places of the answer I had not filled yet. */
  left: ReadonlySet<number>;
  /** Whether I had put anything down (nobody's seat, or marks lost in a refresh: false, so only the answer is shown). */
  touched: boolean;
  /** My board was complete and right (by the game's own rules, so another valid answer counts too). */
  done: boolean;
};

const NONE: ReadonlySet<number> = new Set();

/**
 * Lines and stones: 1 = placed, 2 = "not here" (✕, dot or ring). Both are claims about the board, so a 1 off the
 * answer and a 2 on it are wrong; a place of the answer with nothing on it is left.
 */
export function compareMarks(marks: ArrayLike<number>, answer: ArrayLike<number>): Pick<AnswerCheck, 'wrong' | 'left'> {
  const wrong = new Set<number>(), left = new Set<number>();
  for (let i = 0; i < answer.length; i++) {
    const m = marks[i] ?? 0, on = answer[i] === 1;
    if (on ? m === 2 : m === 1) wrong.add(i);
    else if (on && m === 0) left.add(i);
  }
  return { wrong, left };
}

/** My marks against the board's answer. Notes (켄켄 · 카쿠로 memos, 마방진 스왑 pins) are not marks and never count. */
export function checkAnswer(b: LogicBoard, marks: ArrayLike<number>): AnswerCheck {
  const start = emptyMarks(b);
  const touched = marks.length > 0 && start.some((v, i) => (marks[i] ?? 0) !== v);
  if (!touched) return { wrong: NONE, left: NONE, touched, done: false };
  // First of all: a finished board is right whatever route it took (마방진 스왑 can have more than one).
  if (solved(b, marks)) return { wrong: NONE, left: NONE, touched, done: true };
  const wrong = new Set<number>(), left = new Set<number>();
  if (b.kind === 'binairo' || b.kind === 'kenken' || b.kind === 'kakuro') {
    b.answer.forEach((v, i) => {
      if (isFixed(b, i)) return;
      if (!marks[i]) left.add(i); else if (marks[i] !== v) wrong.add(i);
    });
  } else if (b.kind === 'magicswap') {
    // Every tile is on the board from the start: wrong = one that sat right and was moved away, left = not home yet.
    b.answer.forEach((v, i) => { if (marks[i] !== v) (b.start[i] === v ? wrong : left).add(i); });
  } else if (b.kind === 'blockstack') {
    const len = partLength(b), nn = b.size * b.size;
    b.answer.forEach((v, i) => {
      const m = marks[i] ?? 0, at = Math.floor(i / len) * nn + (i % len) % nn;
      if (m === v) return;
      if (m) wrong.add(at); else left.add(at);
    });
    for (const at of wrong) left.delete(at); // one mark per base cell
  } else return { ...compareMarks(marks, b.answer), touched, done: false };
  return { wrong, left, touched, done: false };
}

/** When each edge of a set of paths or loops is drawn: its number along its own path, from an end if it has one (`from` first). */
export function drawRanks(ends: readonly (readonly [number, number])[], on: ArrayLike<number>, from: readonly number[] = []): Map<number, number> {
  const at = new Map<number, number[]>();
  ends.forEach(([a, b], e) => { if (on[e] === 1) for (const v of [a, b]) at.set(v, [...(at.get(v) ?? []), e]); });
  const rank = new Map<number, number>();
  const run = (v: number) => {
    for (let k = 0; ; k++) {
      const e = at.get(v)?.find((x) => !rank.has(x));
      if (e === undefined) return;
      rank.set(e, k);
      v = ends[e][0] === v ? ends[e][1] : ends[e][0];
    }
  };
  for (const v of from) run(v);
  for (const [v, es] of at) if (es.length === 1) run(v);
  for (const v of at.keys()) run(v);
  return rank;
}
