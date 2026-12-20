// 고수들의 비법: 조릴리님의 컬러링크 (7×7). Aggregates of the player's own clears and of a sample of other players'
// clears (2026-12-20). The column is built around 결정적 장면: four strokes picked from the player's real boards, each
// checked with the site's Color Link rules (an empty cell takes two lines, a stone one, two colours never join): the
// stroke follows by one-cell rules from the cells drawn, and is the same however the rest of the board is filled; the
// fourth is a wrong try and its fix, shown as such. The boards are live challenge maps, so only small crops are drawn
// (real column letters and row numbers). The three drills are small practice boards built for the pattern.
// Inferences are marked in the text.
import type { DevlogArticle } from './types';
import { KeyMoment, MomentQuiz } from '@/components/devlog/KeyMoment';
import type { GridData, GridFrame, Hl } from '@/components/devlog/boards';
import { LINK_COLORS } from '@/components/logic/ColorStone';
import { type Loc, baseSources, closing, momentSection, versus } from './masters-kit';

const P = { clears: 2252, days: 9, maxDay: 429, med: 11.0, best: 5.1, q1: 9.1, q3: 14.1, first10: 12.1, last10: 11.6, under10: 37, firstMove: 1.1, strokes: 10 };
const S = { clears: 2500, med: 19.5, firstMove: 1.7, strokes: 13 };
const s1 = (x: number, loc: Loc) => (loc === 'ko' ? `${x}초` : `${x} s`);

// Timing and habits read off the move logs (조릴리 / the sample): the first stroke passes a corner cell (%), the pause
// between strokes on clean boards (s), time to draw one cell (s), the longest pause of a board after the first stroke (s),
// strokes started next to the stroke before (% per board, median), share of the board's time with the hand still (%),
// boards with at least one fix (%), fixes per board (median), the fix share of the board's time (%), boards whose longest
// pause was followed by a fix (%).
const T = {
  corner: [83, 70], gap: [0.5, 0.72], cell: [0.1, 0.14], longest: [1.1, 1.9], next: [92, 88], still: [65, 71],
  fixed: [68, 76], fixes: [1, 2], fixShare: [19, 24], longFix: [35, 31],
} as const;

// ── crops ─────────────────────────────────────────────────────────────────────────────────────────────────────────
// A crop: its size, the real letters/numbers, and the stones as [cell, colour] (cell = row * cols + col in the crop).
type Crop = { rows: number; cols: number; colLabels: string[]; rowLabels: string[]; stones: readonly (readonly [number, number])[] };
type Seg = readonly [number, number, number];
const col = (k: number) => LINK_COLORS[(k - 1) % LINK_COLORS.length].fill;
/** One frame: the stones, the drawn lines in their colour, and the cells a line passes tinted like the game does. */
function frame(c: Crop, segs: readonly Seg[]): GridFrame {
  const tint = new Map<number, number>();
  for (const [a, b, k] of segs) { tint.set(a, k); tint.set(b, k); }
  const cells = Array.from({ length: c.rows * c.cols }, (_, i) => {
    const st = c.stones.find((s) => s[0] === i);
    if (st) return { k: 'end' as const, color: col(st[1]) };
    const k = tint.get(i);
    return k ? { fill: `${col(k)}38` } : null;
  });
  return { cells, paths: segs.map(([a, b, k]) => [a, b, col(k)] as const) };
}
const board = (c: Crop, ...frames: (readonly Seg[])[]) => ({ kind: 'grid' as const, data: { rows: c.rows, cols: c.cols, colLabels: c.colLabels, rowLabels: c.rowLabels, frames: frames.map((f) => frame(c, f)) } satisfies GridData });
const ev = (cell: readonly [number, number], text: string) => ({ cell, text, tone: 'ev' as const });
const q = (cell: readonly [number, number], text: string) => ({ cell, text, tone: 'q' as const });
const nums = (from: number, n: number) => Array.from({ length: n }, (_, i) => String(from + i));
// colours of the game's stones: 1 red, 2 blue, 3 yellow, 4 green, 5 purple, 6 orange, 7 pink

// 1. The opening: an empty corner and a boxed stone (a board, the first stroke). Crop A–C × 1–5.
const C1: Crop = { rows: 5, cols: 3, colLabels: ['A', 'B', 'C'], rowLabels: nums(1, 5), stones: [[1, 4], [4, 3], [9, 4], [10, 2], [12, 5], [13, 1], [14, 7]] };
const M1_AFTER: Seg[] = [[0, 1, 4], [0, 3, 4], [3, 6, 4], [6, 9, 4]];
// 2. A drawn line becomes a wall (a board, the second stroke). Crop D–G × 1–3; the orange line comes in from C1.
const C2: Crop = { rows: 3, cols: 4, colLabels: ['D', 'E', 'F', 'G'], rowLabels: nums(1, 3), stones: [[2, 5], [6, 6], [9, 1], [11, 5]] };
const M2_BEFORE: Seg[] = [[0, 1, 6], [1, 5, 6], [5, 6, 6]];
const M2_AFTER: Seg[] = [...M2_BEFORE, [2, 3, 5], [3, 7, 5], [7, 11, 5]];
// 3. Two lanes by the wall (a board, strokes 5 and 6). Crop A–E × 5–7; the yellow line comes down from A4, the
//    red one runs on to G7.
const C3: Crop = { rows: 3, cols: 5, colLabels: ['A', 'B', 'C', 'D', 'E'], rowLabels: nums(5, 3), stones: [[4, 3], [5, 2], [9, 2], [10, 1]] };
const M3_BEFORE: Seg[] = [[0, 1, 3], [1, 2, 3], [2, 3, 3], [3, 4, 3]];
const M3_AFTER: Seg[] = [...M3_BEFORE, [5, 6, 2], [6, 7, 2], [7, 8, 2], [8, 9, 2], [10, 11, 1], [11, 12, 1], [12, 13, 1], [13, 14, 1]];
// 4. The shortcut and the bend (a board, 4.1 s in). Crop B–E × 4–7; green comes down from B3, red's line into B7
//    comes from A7 (both outside the crop).
const C4: Crop = { rows: 4, cols: 4, colLabels: ['B', 'C', 'D', 'E'], rowLabels: nums(4, 4), stones: [[2, 2], [4, 4], [5, 3], [7, 7], [8, 2], [12, 1], [15, 7]] };
const M4_SHORT: Seg[] = [[0, 4, 4], [8, 9, 2], [9, 10, 2], [10, 6, 2], [6, 2, 2]];
const M4_FIXED: Seg[] = [[0, 4, 4], [8, 9, 2], [9, 13, 2], [13, 14, 2], [14, 10, 2], [10, 6, 2], [6, 2, 2]];

const moment = (loc: Loc, spec: ReturnType<typeof board>, hlBefore: Hl, caption: [string, string]) => (
  <KeyMoment locale={loc} spec={spec} before={0} after={1} hlBefore={hlBefore} caption={caption} />
);
const corner = (loc: Loc) => moment(loc, board(C1, [], M1_AFTER),
  { cells: [[0, 1], [1, 1], [3, 0], [3, 1], [4, 0]], move: [[0, 0], [1, 0], [2, 0]], labels: [ev([0, 0], '1'), ev([1, 1], '2'), ev([3, 0], '3')] },
  loc === 'ko'
    ? ['판을 연 순간이에요. ① A1은 빈 구석, ② B2는 노랑 돌, ③ A4는 초록 돌인데 아래(A5)와 오른쪽(B4)이 다른 색 돌이에요.', '초록 B1–A1–A2–A3–A4. 판을 열고 1.0초 뒤, 0.2초 만에 그었어요.']
    : ['The board as it opens. ① A1 is an empty corner, ② B2 a yellow stone, ③ A4 a green stone with other colours below (A5) and to its right (B4).', 'Green B1–A1–A2–A3–A4: 1.0 s after the board opened, drawn in 0.2 s.']);
const wall = (loc: Loc) => moment(loc, board(C2, M2_BEFORE, M2_AFTER),
  { cells: [[0, 1], [1, 2], [2, 3]], move: [[0, 3], [1, 3]], labels: [ev([0, 1], '1'), ev([1, 2], '2'), ev([0, 3], '3')] },
  loc === 'ko'
    ? ['첫 획(주황)이 위 벽을 따라 와서 E2로 내려가 F2에서 끝났어요. ① E1은 꽉 찼고, ② F2는 끝난 돌, ③ G1은 빈 구석이에요.', '보라 F1–G1–G2–G3. 첫 획에서 손을 뗀 지 0.35초 뒤에 그었어요.']
    : ['The first stroke (orange) came along the top wall, down at E2 and ended on F2. ① E1 is full, ② F2 a finished stone, ③ G1 an empty corner.', 'Purple F1–G1–G2–G3, drawn 0.35 s after the first stroke ended.']);
const lanes = (loc: Loc) => moment(loc, board(C3, M3_BEFORE, M3_AFTER),
  { cells: [[1, 0], [2, 0], [1, 4]], move: [[1, 1], [1, 2], [1, 3], [2, 1], [2, 2], [2, 3], [2, 4]], labels: [ev([0, 2], '1'), ev([1, 0], '2'), ev([2, 0], '3')] },
  loc === 'ko'
    ? ['① 노랑 선이 5행을 막았어요. ② 파랑 A6과 ③ 빨강 A7은 위아래로 붙은 다른 색 돌이에요. 파랑의 짝은 E6, 빨강의 짝은 그림 밖 G7이에요.', '파랑 네 칸을 0.11초, 이어서 빨강 여섯 칸을 0.15초에 그었어요. 빨강은 그림 밖 G7까지 가요.']
    : ['① The yellow line closes row 5. ② Blue A6 and ③ red A7 are different colours stacked on the wall. Blue\'s partner is E6; red\'s is G7, off the crop.', 'Blue, four cells in 0.11 s, then red, six cells in 0.15 s. Red runs on to G7, off the crop.']);
const bend = (loc: Loc) => moment(loc, board(C4, M4_SHORT, M4_FIXED),
  { cells: [[2, 1], [3, 0], [3, 1]], move: [[3, 1], [3, 2]], labels: [ev([2, 1], '1'), ev([3, 0], '2'), ev([3, 1], '3')] },
  loc === 'ko'
    ? ['파랑을 B6–C6–D6–D5–D4로 그은 판이에요. ① C6은 선 두 개로 꽉 찼고, ② B7의 빨강은 왼쪽(그림 밖)에서 이미 이어져 왔어요. ③ C7에 남은 길은 D7 하나예요.', '고친 판: C6에서 아래로 꺾어 C7–D7–D6. 틀린 선을 그은 지 1.6초 만이에요.']
    : ['Blue drawn B6–C6–D6–D5–D4. ① C6 is full with two lines, ② red\'s line already reaches B7 from the left (off the crop). ③ C7 has one way left: D7.', 'Fixed: down from C6, then C7–D7–D6, 1.6 s after the wrong line went down.']);

// ── drills (practice boards built for the pattern) ────────────────────────────────────────────────────────────────
const NB: Pick<Crop, 'rows' | 'cols' | 'colLabels' | 'rowLabels'> = { rows: 5, cols: 5, colLabels: ['A', 'B', 'C', 'D', 'E'], rowLabels: nums(1, 5) };
const pr = (stones: Crop['stones'], segs: Seg[]) => board({ ...NB, stones }, segs);
// D1: corner + boxed stone. Red D1–E3; E3 is boxed by blue E4 and yellow D3.
const D1 = pr([[3, 1], [6, 5], [8, 4], [10, 4], [12, 5], [13, 3], [14, 1], [15, 3], [19, 2], [20, 2]], []);
const cornerDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} spec={D1} idx={0} hl={{ labels: [q([0, 4], 'A'), q([0, 2], 'B')] }}
      question={ko ? '작은 연습 판이에요. 빨강 두 돌(D1, E3)을 잇는 선은 어디로 갈까요?' : 'A small practice board. Where does the line joining the two red stones (D1, E3) go?'}
      choices={ko ? [
        { label: 'A', correct: true, text: '구석 A(E1)를 돌아 E2로 내려가요', why: '구석 E1은 이웃이 D1과 E2 둘뿐이라 두 변이 모두 선이에요. D1은 빨강 돌이니 그 선으로 끝나고, E2는 왼쪽 D2가 초록 돌이라 아래 E3으로 갈 수밖에 없어요. E3도 아래(파랑)·왼쪽(노랑)이 막혀 E2만 기다려요. 장면 1과 같은 모양이에요.' },
        { label: 'B', correct: false, text: '왼쪽 B(C1) 쪽으로 가요', why: 'D1이 왼쪽으로 가면 선을 하나 다 써서 E1으로는 못 가요. 그러면 구석 E1은 E2 하나로만 이어져서 선 두 개를 받을 수 없어요. 채울 수 없는 칸이 생겨요.' },
        { label: 'C', correct: false, text: '아직 몰라요', why: '벌써 정해져요. 빈 구석은 이웃이 둘뿐이라, 판을 열자마자 길이 정해지는 칸이에요.' },
      ] : [
        { label: 'A', correct: true, text: 'Round corner A (E1) and down to E2', why: 'The corner E1 has only two neighbours, D1 and E2, so both its sides are lines. D1 is a red stone, so that is its one line; E2 can\'t turn left into the green stone on D2, so it goes down to E3. E3 is boxed in below (blue) and left (yellow) anyway. The same shape as moment 1.' },
        { label: 'B', correct: false, text: 'Left, towards B (C1)', why: 'If D1 goes left it has used its one line and can\'t reach E1. The corner E1 is then left with one neighbour, E2, and can never get two lines.' },
        { label: 'C', correct: false, text: 'Can\'t tell yet', why: 'It is settled already. An empty corner has only two neighbours, so its route is fixed the moment the board opens.' },
      ]} />
  );
};
// D2: two lanes. Yellow, green and purple are drawn; blue A4–E4 and red A5–E5 are left.
const D2 = pr([[0, 3], [5, 4], [6, 5], [8, 5], [13, 4], [14, 3], [15, 2], [19, 2], [20, 1], [24, 1]],
  [[0, 1, 3], [1, 2, 3], [2, 3, 3], [3, 4, 3], [4, 9, 3], [9, 14, 3], [5, 10, 4], [10, 11, 4], [11, 12, 4], [12, 13, 4], [6, 7, 5], [7, 8, 5]]);
const lanesDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} spec={D2} idx={0} hl={{ labels: [q([3, 2], 'A'), q([4, 1], 'B')] }}
      question={ko ? '작은 연습 판이에요. 위의 세 선은 그어 뒀어요. 파랑(A4–E4)과 빨강(A5–E5)은 어떻게 갈까요?' : 'A small practice board with the top three lines drawn. How do blue (A4–E4) and red (A5–E5) go?'}
      choices={ko ? [
        { label: 'A', correct: true, text: '파랑은 A가 있는 4행, 빨강은 5행을 따라 곧장', why: 'A4(파랑)와 A5(빨강)는 붙어 있지만 색이 달라 못 이어요. A4 위는 초록 선이 막았으니 둘 다 오른쪽으로만 가요. 다음 칸도, 그다음 칸도 위아래가 다른 색이라 섞일 수 없어서, 두 선이 한 줄씩 나란히 끝까지 가요. 장면 3과 같은 모양이에요.' },
        { label: 'B', correct: false, text: '파랑이 B 칸(B5)으로 내려갔다가 다시 올라와요', why: 'B5는 이미 빨강 줄이에요. 빨강 A5는 위가 파랑 돌이라 오른쪽 B5로 나갈 수밖에 없거든요. 파랑이 B5로 들어가면 두 색이 만나요.' },
        { label: 'C', correct: false, text: '아직 몰라요', why: '정해져요. 위아래로 붙은 다른 색 돌에서 시작해, 한 칸씩 같은 이유가 반복돼요.' },
      ] : [
        { label: 'A', correct: true, text: 'Blue straight along row 4 (through A), red straight along row 5', why: 'A4 (blue) and A5 (red) touch but can\'t join: different colours. The green line closes the cell above A4, so both go right. Each next pair of cells is again blue above red, so the two lines run side by side to the end. The same shape as moment 3.' },
        { label: 'B', correct: false, text: 'Blue dips into B (B5) and comes back up', why: 'B5 is red\'s already: red A5 has blue above it, so its only way out is right, into B5. Blue entering B5 would meet red.' },
        { label: 'C', correct: false, text: 'Can\'t tell yet', why: 'It is settled. Start from the two stacked stones of different colours and the same reason repeats cell by cell.' },
      ]} />
  );
};
// D3: the dead cell. Red A1–A5 drawn, and blue joined B4 straight to C4 (a shortcut).
const D3 = pr([[0, 1], [1, 2], [8, 4], [9, 3], [12, 3], [14, 5], [17, 2], [18, 4], [20, 1], [23, 5]],
  [[0, 5, 1], [5, 10, 1], [10, 15, 1], [15, 20, 1], [1, 6, 2], [6, 11, 2], [11, 16, 2], [16, 17, 2]]);
const deadDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} spec={D3} idx={0} hl={{ labels: [q([4, 1], 'A'), q([4, 2], 'B'), q([2, 3], 'C')] }}
      question={ko ? '작은 연습 판이에요. 파랑을 B4에서 C4로 곧장 이었어요. 이제 선이 두 개 들어갈 수 없는 칸(막다른 칸)은?' : 'A small practice board. Blue was joined straight from B4 to C4. Which cell can no longer get two lines (a dead end)?'}
      choices={ko ? [
        { label: 'A', correct: true, text: 'B5', why: 'B5의 이웃 A5는 끝난 빨강 돌, B4는 선 두 개로 꽉 찼어요. 남은 길은 C5 하나라 선 두 개를 받을 수 없어요. 고치려면 파랑을 B4에서 아래로 꺾어 B5–C5–C4로 그어요. 장면 4와 같은 모양이에요.' },
        { label: 'B', correct: false, text: 'C5', why: 'C5에는 아직 B5와 D5(보라 돌, 아직 안 이음) 두 길이 남아 있어요. 막힌 건 그 옆 B5예요.' },
        { label: 'C', correct: false, text: 'D3', why: 'D3은 네 이웃(D2, D4, C3, E3)이 모두 아직 안 이은 돌이에요. 길이 넉넉해요.' },
      ] : [
        { label: 'A', correct: true, text: 'B5', why: 'B5\'s neighbour A5 is a finished red stone, and B4 is full with two lines. Only C5 is left, so B5 can\'t get two lines. The fix: turn blue down at B4, B5–C5–C4. The same shape as moment 4.' },
        { label: 'B', correct: false, text: 'C5', why: 'C5 still has two ways: B5 and D5 (a purple stone not yet joined). The blocked one is its neighbour B5.' },
        { label: 'C', correct: false, text: 'D3', why: 'All four neighbours of D3 (D2, D4, C3, E3) are stones not yet joined. Plenty of ways.' },
      ]} />
  );
};

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  const pc = (i: 0 | 1, k: keyof typeof T) => T[k][i];
  return {
    meta: {
      title: ko ? '조릴리님의 컬러링크 공략법 — 빈 구석, 새 벽, 나란한 두 줄, 막다른 칸: 결정적 장면 4개 | 고수들의 비법' : "조릴리's Color Link playbook: empty corners, new walls, two lanes, dead ends, four key moments | Masters' secrets",
      description: ko
        ? `컬러링크 1위 조릴리님(중앙값 ${s1(P.med, 'ko')})의 실제 판에서 고른 결정적 장면 4개. 빈 구석에서 시작하는 첫 획, 방금 그은 선이 만드는 벽, 벽 쪽의 나란한 두 줄, 지름길이 남긴 막다른 칸을 판 그림과 규칙으로 짚고, 따라 해 보는 연습 판을 붙였어요.`
        : `Four key moments from real boards of 조릴리, #1 in Color Link (median ${s1(P.med, 'en')}): a first stroke round an empty corner, the wall a fresh line makes, two lanes by the wall and the dead end a shortcut leaves, with the board, the rule that settles each stroke and a practice board.`,
      keywords: ko ? ['컬러링크 공략', '컬러링크 잘하는 법', '플로우 퍼즐 공략', '선 잇기 퍼즐', '넘버링크', '조릴리', '고수들의 비법'] : ['Color Link strategy', 'Flow puzzle tips', 'Numberlink strategy', 'PUZZLTHINK'],
    },
    title: ko ? '조릴리님의 컬러링크 공략법' : "조릴리's Color Link playbook",
    lead: ko ? '길이 하나뿐인 칸부터: 빈 구석, 방금 그은 선 옆, 막다른 칸.' : 'Cells with one way first: empty corners, the cells by a fresh line, dead ends.',
    intro: ko ? [
      `조릴리님은 컬러링크 순위 **1위**예요. 클리어 **${P.clears.toLocaleString('en-US')}판**을 ${P.days}일 동안 풀었어요. 많은 날은 하루에 ${P.maxDay}판이에요. 중앙값은 **${s1(P.med, 'ko')}**로 다른 플레이어(${s1(S.med, 'ko')})보다 8초 넘게 빠르고, 판의 ${P.under10}%를 10초 안에 끝내요. 가장 빠른 판은 ${s1(P.best, 'ko')}예요.`,
      `기록은 다른 랭커들과 한 가지가 달라요. **처음부터 빨랐어요.** 처음 10판 중앙값이 ${s1(P.first10, 'ko')}, 마지막 10판이 ${s1(P.last10, 'ko')}예요. 그래서 이 글은 "어떻게 빨라졌나"보다 "어떻게 늘 빠른가"를 다뤄요. 실제 판에서 고른 **결정적 장면 네 개**로, 그 획이 왜 맞는지와 무엇을 보고 정했는지를 짚어요.`,
    ] : [
      `조릴리 is **#1** on the Color Link ranking with **${P.clears.toLocaleString('en-US')} clears** over ${P.days} days, up to ${P.maxDay} in a day. Their median is **${s1(P.med, 'en')}**, over eight seconds faster than others (${s1(S.med, 'en')}), and ${P.under10}% of boards take under ten seconds. Best: ${s1(P.best, 'en')}.`,
      `Their record differs from the other rankers in one way: **they were fast from the start.** ${s1(P.first10, 'en')} median over the first ten clears, ${s1(P.last10, 'en')} over the last ten. So this post is less "how they got fast" and more "how they stay fast", told through **four key moments** from real boards: why each stroke was right and what it was read from.`,
    ],
    summary: ko ? `1위, ${P.clears.toLocaleString('en-US')}판, 중앙값 ${s1(P.med, 'ko')}. 결정적 장면 4개와 연습 판 3개.` : `#1 with ${P.clears.toLocaleString('en-US')} clears, median ${s1(P.med, 'en')}. Four key moments and three practice boards.`,
    sections: [
      {
        id: 'numbers',
        title: ko ? '숫자로 먼저 보기' : 'The numbers first',
        blocks: [
          { type: 'figure', node: versus([
            { label: ko ? '클리어 시간 (중앙값)' : 'Clear time (median)', me: s1(P.med, loc), all: s1(S.med, loc) },
            { label: ko ? '한 판에 그은 획 수' : 'Strokes per board', me: String(P.strokes), all: String(S.strokes) },
            { label: ko ? '첫 획까지' : 'Time to the first stroke', me: s1(P.firstMove, loc), all: s1(S.firstMove, loc) },
            { label: ko ? '첫 획이 구석 칸을 지나는 판' : 'First stroke passes a corner cell', me: `${pc(0, 'corner')}%`, all: `${pc(1, 'corner')}%` },
          ], ko ? ['조릴리님', '표본'] : ['this player', 'sample']) },
          { type: 'p', text: ko ? `컬러링크 챌린지는 7×7 판에 같은 색 돌 7쌍을 선으로 잇고, 모든 칸을 채우는 퍼즐이에요. 빈칸에는 선이 두 개(들어오고 나가고), 돌에는 하나가 닿고, 다른 색끼리는 이을 수 없어요. 아래 장면은 모두 이 세 가지로 풀려요. "표본"은 다른 플레이어들의 클리어 ${S.clears.toLocaleString('en-US')}판, "획"은 손가락을 떼지 않고 그은 한 번이에요.` : `The Color Link challenge joins 7 same-colour pairs on a 7×7 board so that every cell is filled. An empty cell takes two lines (in and out), a stone takes one, and two colours never join. Every moment below comes down to those three facts. "Sample" is ${S.clears.toLocaleString('en-US')} clears by other players; a "stroke" is one drag without lifting your finger.` },
        ],
      },
      momentSection(loc, 1, ko ? {
        id: 'moment-corner', title: '첫 획은 빈 구석에서', lead: '판을 열고 1.0초. 왼쪽 위 빈 구석을 도는 초록 선을 0.2초 만에 그었어요.',
        situation: [
          '한 판의 첫 획이에요. 판을 열고 1.0초 동안 본 뒤, 초록 돌 B1에서 A4까지 네 칸을 한 번에 그었어요.',
          '판의 일부를 잘라 보여요. 지금도 쓰이는 맵이라 판 전체는 싣지 않았어요.',
        ],
        figure: corner('ko'),
        caption: '실제 판의 왼쪽 위(A–C열, 1–5행)예요. "둔 뒤"를 누르면 그은 선이 보여요.',
        why: [
          '① A1은 구석이라 이웃이 B1과 A2 둘뿐이에요. 빈칸에는 선이 두 개 지나가야 하니 A1–B1, A1–A2가 모두 선이에요.',
          'B1은 초록 돌이라 선 하나로 끝나요. 그래서 A1과 A2는 초록 선이 돼요.',
          '② A2 옆 B2는 노랑 돌이에요. 초록 선은 노랑 돌로 못 들어가니 A3으로 내려가요.',
          '③ 초록 짝 A4는 아래(A5 보라)와 오른쪽(B4 파랑)이 다른 색 돌이라, 나갈 곳이 A3 하나뿐이에요. 두 선이 A3에서 만나요.',
        ],
        engine: '사이트의 컬러링크 규칙(빈칸은 선 둘, 돌은 선 하나, 다른 색끼리는 못 이음)으로 확인했어요. 이 네 선은 그림에 보이는 칸만으로, 한 칸씩 따지는 규칙을 이어서 정해져요. 판 전체로 봐도 어떻게 채우든 이 네 선은 같아요. 찍은 수가 아니에요.',
        pattern: { see: '빈 구석 칸, 또는 다른 색 돌에 둘러싸인 돌', act: '길이 하나뿐인 그곳부터 그어요. 구석은 ㄱ자로 돌아요' },
        note: `기록으로 보면 조릴리님은 첫 획으로 구석을 자주 써요. 첫 획이 구석 칸을 지나는 판이 ${pc(0, 'corner')}%(표본 ${pc(1, 'corner')}%)예요.`,
        drill: cornerDrill('ko'),
      } : {
        id: 'moment-corner', title: 'The first stroke starts in an empty corner', lead: '1.0 s after the board opened, a green line round the empty top-left corner, drawn in 0.2 s.',
        situation: [
          'The first stroke of a board finished in 8.5 s. After a 1.0 s look, four cells from the green stone on B1 to A4 in one go.',
          'This is a crop of the board. The map is still in play, so the whole board isn\'t shown.',
        ],
        figure: corner('en'),
        caption: 'The top-left of the real board (columns A–C, rows 1–5). Press "After" to see the line.',
        why: [
          '① A1 is a corner: its only neighbours are B1 and A2. An empty cell needs two lines, so A1–B1 and A1–A2 are both lines.',
          'B1 is a green stone and takes one line, so A1 and A2 are on the green line.',
          '② B2 next to A2 is a yellow stone. Green can\'t enter yellow, so the line goes down to A3.',
          '③ The other green stone, A4, has different colours below (purple A5) and to its right (blue B4): its only way out is A3. The two ends meet there.',
        ],
        engine: 'Checked with the site\'s Color Link rules (an empty cell takes two lines, a stone one, two colours never join). All four lines follow from the cells in the picture by one-cell rules in a row, and they are the same however the rest of the board is filled. Not a guess.',
        pattern: { see: 'An empty corner, or a stone boxed in by other colours', act: 'Start where there is only one way. Turn the corner in an L' },
        note: `Going by the record, 조릴리 often opens on a corner: the first stroke passes a corner cell on ${pc(0, 'corner')}% of boards (sample ${pc(1, 'corner')}%).`,
        drill: cornerDrill('en'),
      }),
      momentSection(loc, 2, ko ? {
        id: 'moment-wall', title: '방금 그은 선이 새 벽이 돼요', lead: '첫 획(주황)에서 손을 뗀 지 0.35초. 그 선 옆에서 오른쪽 위 구석의 보라를 그었어요.',
        situation: [
          '다른 판의 두 번째 획이에요. 첫 획으로 주황 선을 A1에서 위 벽을 따라 E1까지, 다시 E2로 내려와 F2까지 그었어요.',
          '손을 뗀 지 0.35초 뒤, 보라 F1–G1–G2–G3을 0.2초에 그었어요.',
        ],
        figure: wall('ko'),
        caption: '실제 판의 오른쪽 위(D–G열, 1–3행)예요. 주황 선은 왼쪽 C1에서 들어와요.',
        why: [
          '보라 돌 F1의 이웃은 E1, F2, G1이에요. ① E1에는 주황 선이 이미 두 개 지나가서 꽉 찼어요.',
          '② F2는 주황 돌인데 선이 이미 들어와 끝났어요. 그래서 F1에 남은 길은 G1뿐이에요.',
          '③ G1은 구석이라 F1과 G2로만 이어져요. 그러니 G1–G2도 선이에요.',
          'G2의 이웃 가운데 F2는 끝난 돌이니, 남은 G3(보라 짝)으로 가요.',
        ],
        engine: '그림의 칸만 보고 한 칸씩 따지는 규칙으로 세 선이 모두 정해져요. 판 전체로 봐도 어떻게 채우든 같아요. 첫 획 전에는 이 길이 아직 안 보였어요. 주황 선이 E1과 F2를 막은 뒤에야 정해진 길이에요.',
        pattern: { see: '방금 그은 선 옆에서, 길이 하나 남은 돌이나 구석', act: '그은 선을 벽처럼 보고 바로 이어요' },
        note: `기록으로 보면 조릴리님의 다음 획은 대부분 바로 앞 획 옆에서 시작해요. 한 판에서 앞 획에 붙여 그은 획이 중앙값 ${pc(0, 'next')}%(표본 ${pc(1, 'next')}%)예요.`,
      } : {
        id: 'moment-wall', title: 'A line just drawn becomes a new wall', lead: '0.35 s after the first stroke (orange), the purple pair in the top-right corner beside it.',
        situation: [
          'The second stroke of a board finished in 12.7 s. The first stroke took orange from A1 along the top wall to E1, down to E2 and on to F2.',
          '0.35 s after lifting, purple F1–G1–G2–G3 in 0.2 s.',
        ],
        figure: wall('en'),
        caption: 'The top-right of the real board (columns D–G, rows 1–3). The orange line comes in from C1 on the left.',
        why: [
          'The purple stone on F1 has three neighbours: E1, F2 and G1. ① E1 already has two orange lines through it: full.',
          '② F2 is an orange stone whose line has arrived: finished. So F1\'s only way is G1.',
          '③ G1 is a corner, joined only to F1 and G2, so G1–G2 is a line too.',
          'Of G2\'s neighbours, F2 is finished, so it goes on to G3, the other purple stone.',
        ],
        engine: 'All three lines follow from the cells in the picture by one-cell rules, and are the same however the rest is filled. Before the first stroke this route wasn\'t visible yet: it was settled once orange closed off E1 and F2.',
        pattern: { see: 'A stone or a corner left with one way beside the line you just drew', act: 'Treat the line as a wall and join it at once' },
        note: `Going by the record, 조릴리's next stroke mostly starts beside the one before: ${pc(0, 'next')}% of strokes per board (median; sample ${pc(1, 'next')}%).`,
      }),
      momentSection(loc, 3, ko ? {
        id: 'moment-lanes', title: '벽 쪽 두 줄은 나란히, 한 번에', lead: '다른 색 돌 둘이 붙어 있으면 길이 갈라져요. 파랑 네 칸을 0.11초, 빨강 여섯 칸을 0.15초에.',
        situation: [
          '또 다른 판, 3.9초쯤이에요. 노랑 선이 5행을 가로질러 놓였고, 그 아래에는 두 줄(6·7행)만 남았어요.',
          '왼쪽 벽에는 파랑 A6과 빨강 A7이 위아래로 붙어 있어요. 0.42초 본 뒤 파랑을, 0.33초 뒤 빨강을 그었어요.',
        ],
        figure: lanes('ko'),
        caption: '실제 판의 아래쪽(A–E열, 5–7행)이에요. "둔 뒤"는 두 획을 함께 보여 줘요.',
        why: [
          '② A6(파랑)과 ③ A7(빨강)은 붙어 있지만 색이 달라 이을 수 없어요. ① 위 A5는 노랑 선이 지나가 꽉 찼으니, 둘 다 오른쪽으로만 나가요.',
          '그래서 B6은 파랑, B7은 빨강이 돼요. 둘도 색이 달라 못 이어요. B6은 위가 막혔으니 C6으로, B7은 아래가 벽이니 C7로 가요.',
          '같은 이유가 한 칸씩 반복돼요. 파랑은 6행을 따라 E6(파랑 짝)에서 끝나고, 빨강은 7행을 따라 계속 가요.',
        ],
        engine: '그림의 칸만으로, 한 칸씩 따지는 규칙을 반복해서 두 선이 모두 정해져요(빨강은 그림 밖 G7까지). 판 전체로 봐도 어떻게 채우든 같아요. 파랑을 긋기 전부터 빨강의 이 부분도 이미 정해져 있었어요.',
        pattern: { see: '벽 쪽에 다른 색 돌 둘이 붙어 있고, 위가 막힌 두 줄', act: '두 선을 한 줄씩 나란히, 끝까지 한 번에' },
        drill: lanesDrill('ko'),
      } : {
        id: 'moment-lanes', title: 'Two lanes by the wall: side by side, in one go', lead: 'Two different stones stacked on the wall split the way. Blue, four cells in 0.11 s; red, six cells in 0.15 s.',
        situation: [
          'A board finished in 6.3 s, about 3.9 s in. The yellow line runs across row 5, and only two rows (6 and 7) are left below it.',
          'On the left wall, blue A6 sits on top of red A7. After a 0.42 s look, blue; 0.33 s later, red.',
        ],
        figure: lanes('en'),
        caption: 'The bottom of the real board (columns A–E, rows 5–7). "After" shows both strokes.',
        why: [
          '② A6 (blue) and ③ A7 (red) touch but can\'t join: different colours. ① A5 above is full with the yellow line, so both can only go right.',
          'So B6 is blue and B7 red, and they can\'t join either. B6 is closed above, so it goes on to C6; B7 has the wall below, so it goes to C7.',
          'The same reason repeats cell by cell. Blue runs along row 6 and stops at E6, its partner; red keeps going along row 7.',
        ],
        engine: 'Both lines follow from the cells in the picture by repeating one-cell rules (red runs on to G7, off the crop), and are the same however the rest is filled. This part of red was settled even before blue was drawn.',
        pattern: { see: 'Two different stones stacked on the wall, two rows closed off above', act: 'Draw the two lines side by side, each to the end, in one go' },
        drill: lanesDrill('en'),
      }),
      {
        id: 'tempo',
        title: ko ? '빠른 이유: 어디를 먼저 보고, 어디서 오래 생각하나' : 'Why it\'s fast: what they look at first, and where the long thinks go',
        blocks: [
          { type: 'p', text: ko ? `${P.clears.toLocaleString('en-US')}판의 획 순서와 시간을 재 보면 순서가 보여요. 조릴리님도 한 판 시간의 ${pc(0, 'still')}%는 손이 멈춘 시간이에요(표본 ${pc(1, 'still')}%). 기록으로 보면 빠른 건 손보다 보는 순서 덕분인 것 같아요.` : `Time the strokes of all ${P.clears.toLocaleString('en-US')} boards and an order shows. Even 조릴리's hand is still for ${pc(0, 'still')}% of a board (sample ${pc(1, 'still')}%). Going by the record, the speed seems to come from the order of looking more than from the hand.` },
          { type: 'list', ordered: true, items: ko ? [
            `**구석과 벽부터.** 첫 획까지 ${s1(P.firstMove, 'ko')}(표본 ${s1(S.firstMove, 'ko')})이고, 첫 획이 구석 칸을 지나는 판이 ${pc(0, 'corner')}%(표본 ${pc(1, 'corner')}%)예요. 기록으로 보면 장면 1처럼 길이 하나뿐인 곳부터 보는 것 같아요.`,
            `**방금 그은 선 옆으로.** 앞 획에 붙여 그은 획이 ${pc(0, 'next')}%(표본 ${pc(1, 'next')}%)예요. 새로 생긴 벽 옆에서 다음 길을 찾는 것으로 보여요(장면 2). 획 사이에 쉬는 시간은 중앙값 ${s1(pc(0, 'gap'), 'ko')}예요(표본 ${s1(pc(1, 'gap'), 'ko')}).`,
            `**보이면 한 번에 끝까지.** 한 칸을 긋는 데 ${s1(pc(0, 'cell'), 'ko')}(표본 ${s1(pc(1, 'cell'), 'ko')}), 한 판에 ${P.strokes}획(표본 ${S.strokes}획)이에요. 장면 3의 두 줄은 열 칸을 0.26초에 그었어요.`,
            `**오래 생각하는 곳은 고칠 때.** 한 판에서 가장 길게 멈춘 시간은 중앙값 ${s1(pc(0, 'longest'), 'ko')}(표본 ${s1(pc(1, 'longest'), 'ko')})예요. 그 가장 긴 멈춤 바로 뒤에 한 일이 고치기(지우거나 다시 긋기)인 판이 ${pc(0, 'longFix')}%예요. 다음 장면이 그런 순간이에요.`,
          ] : [
            `**Corners and walls first.** ${s1(P.firstMove, 'en')} to the first stroke (sample ${s1(S.firstMove, 'en')}), and on ${pc(0, 'corner')}% of boards it passes a corner cell (sample ${pc(1, 'corner')}%). Going by the record, like moment 1, the places with one way get looked at first.`,
            `**Next to the line just drawn.** ${pc(0, 'next')}% of strokes start beside the one before (sample ${pc(1, 'next')}%). Going by the record, they look for the next route along the new wall (moment 2). The pause between strokes is ${s1(pc(0, 'gap'), 'en')} (median; sample ${s1(pc(1, 'gap'), 'en')}).`,
            `**Once seen, to the end in one go.** ${s1(pc(0, 'cell'), 'en')} per cell drawn (sample ${s1(pc(1, 'cell'), 'en')}), ${P.strokes} strokes a board (sample ${S.strokes}). The two lanes in moment 3 took ten cells in 0.26 s.`,
            `**The long thinks go to fixes.** The longest pause of a board is ${s1(pc(0, 'longest'), 'en')} (median; sample ${s1(pc(1, 'longest'), 'en')}), and on ${pc(0, 'longFix')}% of boards what follows it is a fix (an erase or a redraw). The next moment is one of those.`,
          ] },
        ],
      },
      momentSection(loc, 4, ko ? {
        id: 'moment-bend', title: '막다른 칸이 생기면 선을 구부려요', lead: '지름길로 그었다가 1.6초 만에 고쳤어요. 기록에 남은 틀린 수예요.',
        situation: [
          '또 다른 판, 4.1초쯤이에요. 0.8초 생각한 뒤 파랑을 B6에서 C6, D6을 지나 D4까지 그었어요. C6에서 D6으로 곧장 간 것이 지름길이었어요.',
          'C6–D6을 그은 지 0.8초 만에 그 선을 지우고, 0.5초 뒤 C6–C7–D7–D6을 0.3초에 다시 그었어요.',
        ],
        figure: bend('ko'),
        caption: '실제 판의 아래쪽(B–E열, 4–7행)이에요. "두기 전"이 지름길을 그은 판, "둔 뒤"가 고친 판이에요.',
        why: [
          '지름길 그대로면 ③ C7을 보세요. 이웃은 B7, C6, D7 셋이에요.',
          '② B7은 빨강 돌인데 선이 이미 들어와 끝났어요. ① C6에는 파랑 선이 두 개 지나가서 꽉 찼어요. C7에 남은 길은 D7 하나뿐이에요.',
          '빈칸에는 선이 두 개 들어가야 해요. 길이 하나뿐인 칸은 채울 수 없는 막다른 칸이에요. 그래서 C6–D6은 틀린 선이에요.',
          'C7을 살리려면 C6에서 아래로 꺾어야 해요. C6–C7–D7–D6, ㄷ자로 구부리면 C7과 D7이 채워지고 파랑은 그대로 D4에 닿아요.',
        ],
        engine: 'C6–D6은 판을 어떻게 채우든 들어가지 않는 선이에요. 고친 세 선(C6–C7, C7–D7, D7–D6)은 지운 뒤의 판에서 그림의 칸만으로 정해지고, 판 전체로 봐도 늘 같아요. 조릴리님의 첫 시도는 틀렸어요. 다만 틀린 선은 0.8초 만에 지워졌어요.',
        pattern: { see: '선과 벽 사이에 길이 하나만 남은 빈칸', act: '선을 그 칸 쪽으로 구부려요(ㄷ자). 지름길은 대개 칸을 남겨요' },
        note: `기록으로 보면 이런 고치기는 드물지 않아요. 조릴리님 판의 ${pc(0, 'fixed')}%(표본 ${pc(1, 'fixed')}%)에 한 번 이상 고친 흔적이 있고, 한 판에 고친 횟수는 중앙값 ${pc(0, 'fixes')}번(표본 ${pc(1, 'fixes')}번), 고치는 데 쓴 시간은 한 판의 ${pc(0, 'fixShare')}%(표본 ${pc(1, 'fixShare')}%)예요. 빨리 긋고, 막다른 칸이 보이면 바로 구부리는 식으로 보여요.`,
        drill: deadDrill('ko'),
      } : {
        id: 'moment-bend', title: 'When a cell becomes a dead end, bend the line', lead: 'A shortcut, fixed 1.6 s later. A wrong move, kept in the record.',
        situation: [
          'A board finished in 9.3 s, about 4.1 s in. After 0.8 s of thought, blue went from B6 through C6 and D6 up to D4. Going straight from C6 to D6 was a shortcut.',
          '0.8 s after drawing C6–D6 they erased it, and 0.5 s later drew C6–C7–D7–D6 in 0.3 s.',
        ],
        figure: bend('en'),
        caption: 'The bottom of the real board (columns B–E, rows 4–7). "Before" is the board with the shortcut, "After" the fix.',
        why: [
          'With the shortcut, look at ③ C7. It has three neighbours: B7, C6 and D7.',
          '② B7 is a red stone whose line has arrived: finished. ① C6 has two blue lines through it: full. The only way left for C7 is D7.',
          'An empty cell needs two lines. A cell with one way left can never be filled: a dead end. So C6–D6 is wrong.',
          'To save C7, turn down at C6: C6–C7–D7–D6. Bent like a U, the line fills C7 and D7 and still reaches D4.',
        ],
        engine: 'C6–D6 is in no way of filling the board. The three new lines (C6–C7, C7–D7, D7–D6) follow from the cells in the picture once the shortcut is erased, and are the same however the rest is filled. 조릴리\'s first try was wrong; the wrong line was gone in 0.8 s.',
        pattern: { see: 'An empty cell left with one way between a line and the wall', act: 'Bend the line into it (a U). Shortcuts usually leave cells behind' },
        note: `Going by the record, fixes like this aren't rare: ${pc(0, 'fixed')}% of 조릴리's boards show at least one (sample ${pc(1, 'fixed')}%), ${pc(0, 'fixes')} per board at the median (sample ${pc(1, 'fixes')}), taking ${pc(0, 'fixShare')}% of the board's time (sample ${pc(1, 'fixShare')}%). They seem to draw fast and bend the line the moment a dead end shows.`,
        drill: deadDrill('en'),
      }),
      closing(loc, {
        slug: 'ranker-jorilli',
        key: ko ? '길이 하나뿐인 칸부터 그어요: 빈 구석, 방금 그은 선 옆.' : 'Draw where there is one way first: empty corners, the cells by a fresh line.',
        why: ko ? `네 장면 모두 "이 칸에 들어갈 길이 몇 개인가"를 세서 정해졌어요. 둘뿐이면 둘 다 선, 하나뿐이면 막다른 칸이에요. 조릴리님은 첫 획까지 ${s1(P.firstMove, 'ko')}, 한 판 ${P.strokes}획이에요.` : `All four moments were settled by counting the ways into a cell: two ways means both are lines, one way means a dead end. 조릴리 takes ${s1(P.firstMove, 'en')} to the first stroke and ${P.strokes} strokes a board.`,
        games: [
          { href: '/color-link', label: ko ? '컬러링크 하러 가기' : 'Play Color Link', sub: ko ? '7×7 타임 챌린지' : '7×7 time challenge' },
          { href: '/color-link/guide', label: ko ? '컬러링크 공략' : 'Color Link guide', sub: ko ? '가장자리, 구석, 채우기' : 'Edges, corners, filling' },
        ],
        related: ['ranker-goguma', 'ranker-xogh'],
      }),
    ],
    sources: baseSources(loc, ko ? [
      `조릴리님의 컬러링크 7×7 클리어 ${P.clears.toLocaleString('en-US')}판의 선 순서와 시간.`,
      `비교 표본: 다른 플레이어들의 7×7 클리어 ${S.clears.toLocaleString('en-US')}판(시간 비교는 전체 클리어의 중앙값).`,
      '장면의 판은 지금도 쓰이는 맵이라 일부만 잘라 실었어요(열 글자와 행 번호는 실제 판 그대로). 연습 판 세 개는 이 글을 위해 새로 만든 판이에요.',
      '장면마다 사이트의 컬러링크 규칙으로, 그 선이 그림의 칸만으로 정해지는지와 판을 어떻게 채우든 같은지를 확인했어요. 연습 판은 정답이 하나뿐인지 확인했어요.',
    ] : [
      `The order and timing of every line in 조릴리's ${P.clears.toLocaleString('en-US')} Color Link 7×7 clears.`,
      `Comparison sample: ${S.clears.toLocaleString('en-US')} 7×7 clears by other players (times: the median of all their clears).`,
      'The boards in the moments are maps still in play, so only crops are shown (column letters and row numbers as on the real board). The three practice boards were made for this post.',
      'Each moment was checked with the site\'s Color Link rules: that the lines follow from the cells shown, and that they are the same however the board is filled. Each practice board was checked to have one answer.',
    ]),
  };
}

const article: DevlogArticle = {
  slug: 'ranker-jorilli',
  category: 'players',
  games: ['colorlink'],
  published: '2026-12-20',
  updated: '2026-12-20',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
