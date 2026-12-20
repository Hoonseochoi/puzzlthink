// 고수들의 비법: 심심한 판다95님의 슬리더링크 (11×11 점). Numbers come from ./data/ranker-columns.ts (aggregates of the
// player's own clears, 2026-12-20), the weekly ✕ count, and timings counted from the move records of their clears.
// The player has no clears on a finished-season or practice board, so every board here is a crop (at most 6×5 cells)
// of a live map: only the cropped numbers and the marks inside it, never a whole board. The column is built around
// four 결정적 장면 from two of their quickest clears, each checked with the rules the site's slitherlink solver uses
// (numbers, the lines at a dot, no early loop), on the real position and again from the crop alone. Drills are small
// practice boards built for the pattern. Inferences are marked in the text.
import type { DevlogArticle } from './types';
import type { SlitherData } from '@/components/devlog/ColumnReplay';
import { KeyMoment, MomentQuiz } from '@/components/devlog/KeyMoment';
import { D, HOW_READ, SB, drop, mmss, phaseChart, r0, sources } from './ranker-shared';
import { type Loc, closing, momentSection, versus, weekly } from './masters-kit';

const P = D.slither['simsimhan-panda95'];
const W = P.weeks;
const RANK = 4;
const X_WEEKS = [85, 62, 43, 44]; // median ✕ per clear, the same weeks as P.weeks
const sec = (s: number, loc: Loc) => mmss(s / 60, loc);

// Counted from the move records (medians over all no-hint clears unless noted; seconds).
const OPEN = { zeroMoves: 14, zeroS: 5.1, firstLineS: 9.8 };
const PAIR = { n: 368, within4: 88, s: 0.97, first5: 73 }; // two 3s side by side: the three lines
const DIAG = { n: 296, within4: 77, s: 1.7, first5: 70 }; // two 3s corner to corner: the four lines
const EXT = { pct: 87, gap: 0.49, newGap: 0.78 }; // lines that continue a loose line end
const FAST = { n: 20, wrong: 7.5 }; // the 20 fastest clears: wrong lines per clear
// Boards A and B: two of their quickest clears.
const BA = { zeros: 20, zerosS: 6.5, pause: 1.7, rowS: 1.25, diagS: 1.32, cropLines: 11, cropS: 5.6, longest: 1.9, a8At: 44, a8Erase: 1.35, uS: 0.9 };
const BB = { at: 37, gap: 0.97, next: 0.42, over2: 2, longest: 3.0, think: 2.1 };
// The first 50 and the last 50 clears (medians).
const HALF = { t: [277.5, 138.9], moves: [309, 201], wrong: [34, 18.5], erases: [77.5, 32], pauses: [23.5, 7], gap: [0.52, 0.47] };

// 슬리더링크 edges / dots on an R×C board: hEdge = r*C + c, vEdge = (R+1)*C + r*(C+1) + c, dot = r*(C+1) + c.
const edges = (R: number, C: number) => ({ h: (r: number, c: number) => r * C + c, v: (r: number, c: number) => (R + 1) * C + r * (C + 1) + c, d: (r: number, c: number) => r * (C + 1) + c });
/** A crop or a practice board: numbers, then lines (1), crosses (2) and erases (0) in order. */
const frag = (rows: number, cols: number, clues: number[], marks: [number, 0 | 1 | 2][]) => ({ kind: 'slither' as const, data: { rows, cols, clues, steps: marks.map(([e, v], i) => [i, e, v] as const) } satisfies SlitherData });

// ── 결정적 장면 ────────────────────────────────────────────────────────────────────────────────────────────────────
// Board A, the top-left corner (rows 1–6, columns A–E: the real coordinates). Moves: the row of 3s (B1–D1), then the
// 3s corner to corner (D3, C4). Two lines of the 3 on F2 fall outside the crop.
const A6 = edges(6, 5);
const CROP_A = frag(6, 5, [-1, 3, 3, 3, -1, 2, -1, -1, -1, -1, 1, -1, 1, 3, -1, -1, -1, 3, -1, 1, 3, -1, 2, 1, 3, 3, -1, 3, 2, 2], [
  [A6.v(0, 1), 1], [A6.v(0, 2), 1], [A6.v(0, 3), 1], [A6.v(0, 4), 1],
  [A6.h(2, 3), 1], [A6.v(2, 4), 1], [A6.v(3, 2), 1], [A6.h(4, 2), 1],
]);
const ROW = [A6.v(0, 1), A6.v(0, 2), A6.v(0, 3), A6.v(0, 4)];
const DIAG_LINES = [A6.h(2, 3), A6.v(2, 4), A6.v(3, 2), A6.h(4, 2)];

// 1. Three 3s side by side on the top edge (B1, C1, D1 = cells 1, 2, 3).
const sideBySide = (loc: Loc) => (
  <KeyMoment locale={loc} spec={CROP_A} before={-1} after={3}
    hlBefore={{ cells: [1, 2, 3], moveEdges: ROW }}
    hlAfter={{ cells: [1, 2, 3] }}
    caption={loc === 'ko'
      ? ['판의 왼쪽 위를 잘라 보여요(위와 왼쪽이 판의 끝). 0 둘레의 ✕를 다 친 직후이고, 이 그림 안에는 아직 아무것도 없어요. 맨 윗줄에 3이 셋 나란히 있어요.', `세로선 네 개를 ${BA.rowS}초 안에 그었어요. 3과 3 사이, 그리고 줄의 양 끝이에요.`]
      : ['The top-left corner of the board (the top and left are its edges). The crosses around the 0s are done; nothing is drawn in this part yet. Three 3s sit side by side on the top row.', `Four upright lines in ${BA.rowS} s: between the 3s and at both ends of the row.`]} />
);
// Drill 1: two 3s side by side, plus a 1 that rules out the little loop round them. (3×5)
const E35 = edges(3, 5);
const sideBySideDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} idx={-1}
      spec={frag(3, 5, [-1, -1, -1, -1, -1, -1, 3, 3, -1, 1, -1, -1, -1, -1, -1], [])}
      hl={{ labels: [{ edge: E35.v(1, 2), text: 'A' }, { edge: E35.h(1, 1), text: 'B' }, { edge: E35.h(2, 2), text: 'C' }] }}
      question={ko ? '작은 연습 판이에요. 가운데 줄에 3이 둘 나란히 있어요. 확실히 선인 변은?' : 'A small practice board with two 3s side by side. Which side is surely a line?'}
      choices={ko ? [
        { label: 'A', correct: true, text: '두 3 사이 변', why: '이 변이 ✕라면 두 3이 나머지 세 변씩을 다 써서, 두 칸을 감싸는 작은 고리가 닫혀요. 오른쪽의 1에도 선이 있어야 하니 그 고리는 답이 될 수 없어요. 그래서 사이 변은 선이에요. 양 끝 변(왼쪽 3의 왼쪽, 오른쪽 3의 오른쪽)도 같은 식으로 선이에요.' },
        { label: 'B', correct: false, text: '왼쪽 3의 위 변', why: '아직 몰라요. 왼쪽 3은 사이 변과 왼쪽 변이 선이고, 위와 아래 중 하나만 더 써요. 어느 쪽인지는 이 판에서 정해지지 않아요.' },
        { label: 'C', correct: false, text: '오른쪽 3의 아래 변', why: '이것도 몰라요. 오른쪽 3이 위를 쓸지 아래를 쓸지는 둘 다 가능해요. 나란한 3에서 확실한 건 세로로 선 세 변뿐이에요.' },
      ] : [
        { label: 'A', correct: true, text: 'The side between the 3s', why: 'If it were crossed, each 3 would take its other three sides and a little loop would close round the two cells. The 1 on the right needs a line too, so that loop can\'t be the answer. So the middle side is a line, and the two far ends (the left of the left 3, the right of the right 3) are lines the same way.' },
        { label: 'B', correct: false, text: 'The top of the left 3', why: 'Not known yet. The left 3 has its middle and left sides; it takes one more, the top or the bottom, and this board doesn\'t say which.' },
        { label: 'C', correct: false, text: 'The bottom of the right 3', why: 'Not known either: the right 3 can take its top or its bottom. Only the three upright sides are certain.' },
      ]} />
  );
};

// 2. Two 3s corner to corner (D3 = cell 13, C4 = cell 17), sharing the dot (3,3).
const cornerToCorner = (loc: Loc) => (
  <KeyMoment locale={loc} spec={CROP_A} before={3} after={7}
    hlBefore={{ cells: [13, 17], dots: [A6.d(3, 3)], moveEdges: DIAG_LINES }}
    hlAfter={{ cells: [13, 17], dots: [A6.d(3, 3)] }}
    caption={loc === 'ko'
      ? ['같은 판, 1.7초 뒤예요. D3과 C4의 3이 꼭짓점 하나(동그라미)에서 만나요.', `네 선을 ${BA.diagS}초 안에 그었어요. 동그라미에서 먼 쪽 변들이에요: D3의 위·오른쪽, C4의 왼쪽·아래.`]
      : ['Same board, 1.7 s later. The 3s on D3 and C4 meet at one corner (circled).', `Four lines in ${BA.diagS} s, on the sides away from the circle: D3's top and right, C4's left and bottom.`]} />
);

// 3. Board A, about halfway: two lines run into the ends of one side of a 3. Crop of rows 6–9, columns A–D, relabelled
// 1–4 (left = the board's edge). A1 = the 3 (real A6), B2 = the 2 (real B7), A3 = the 3 (real A8).
const A4 = edges(4, 4);
const CROP_A3 = frag(4, 4, [3, -1, 3, 2, -1, 2, 2, -1, 3, -1, -1, -1, 1, -1, -1, 0], [
  [A4.h(0, 0), 1], [A4.h(0, 2), 1], [A4.h(1, 0), 1], [A4.h(2, 1), 1], [A4.h(3, 3), 2], [A4.h(4, 3), 2], [A4.v(0, 1), 1],
  [A4.v(0, 2), 1], [A4.v(0, 3), 1], [A4.v(1, 2), 1], [A4.v(1, 3), 1], [A4.v(3, 3), 2], [A4.v(3, 4), 2],
  // the moves: top of A3 (wrong), left of A2, the top erased, then left, bottom and right of A3
  [A4.h(2, 0), 1], [A4.v(1, 0), 1], [A4.h(2, 0), 0], [A4.v(2, 0), 1], [A4.h(3, 0), 1], [A4.v(2, 1), 1],
]);
const twoInto = (loc: Loc) => (
  <KeyMoment locale={loc} spec={CROP_A3} before={12} after={18}
    hlBefore={{ cells: [0, 5, 8], edges: [A4.h(1, 0), A4.h(2, 1)], dots: [A4.d(2, 0), A4.d(2, 1)], moveEdges: [A4.v(1, 0), A4.v(2, 0), A4.h(3, 0), A4.v(2, 1)], labels: [{ edge: A4.h(2, 0), text: '1' }] }}
    hlAfter={{ cells: [8] }}
    caption={loc === 'ko'
      ? ['판의 왼쪽 가운데를 잘라 보여요(왼쪽이 판의 끝, 좌표는 그림 기준). A1의 3 아래 선(벽을 따라 내려와요)과 B2의 2 아래 선이 A3 윗변의 양 끝(동그라미)으로 이어져요. ①이 처음 그었다가 지운 변이에요.', `①을 지우고 A2 왼쪽을 이어, A3을 ㄷ자로 감쌌어요. 세 변을 ${BA.uS}초 안에 그었어요.`]
      : ['A crop from the left side of the board (the left is its edge; coordinates are the crop\'s). The line under the 3 on A1 (it must come down the wall) and the line under the 2 on B2 lead to the two ends of A3\'s top side (circled). ① is the side first drawn and erased.', `① erased, the left of A2 drawn, and A3 wrapped in a U: three sides in ${BA.uS} s.`]} />
);
// Drill 3: the same shape off the wall. (3×3)
const E33 = edges(3, 3);
const twoIntoDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  return (
    <MomentQuiz locale={loc} idx={1}
      spec={frag(3, 3, [-1, -1, -1, -1, 3, -1, -1, -1, -1], [[E33.v(0, 1), 1], [E33.h(1, 2), 1]])}
      hl={{ labels: [{ edge: E33.h(1, 1), text: 'A' }, { edge: E33.v(1, 1), text: 'B' }, { edge: E33.h(2, 1), text: 'C' }] }}
      question={ko ? '작은 연습 판이에요. 위에서 내려온 선과 오른쪽에서 온 선이 가운데 3의 윗변 양 끝에 닿았어요. 확실히 ✕인 변은?' : 'A small practice board. One line comes down from above and one comes in from the right, to the two ends of the middle 3\'s top side. Which side is surely crossed?'}
      choices={ko ? [
        { label: 'A', correct: true, text: '3의 위 변', why: '위 변을 그으면 두 선이 그 위에서 이어져서, 위 변의 양 끝 점에 선이 둘씩 차요. 그러면 3의 왼쪽·오른쪽 변은 못 쓰고, 3은 위·아래 둘뿐이에요. 그래서 위 변은 ✕예요.' },
        { label: 'B', correct: false, text: '3의 왼쪽 변', why: '왼쪽은 오히려 선이에요. 위 변이 ✕이면 3은 남은 세 변(왼쪽, 아래, 오른쪽)을 다 써야 해요. 위에서 내려온 선이 3의 왼쪽으로 이어져요.' },
        { label: 'C', correct: false, text: '3의 아래 변', why: '아래도 선이에요. 3이 빼는 한 변이 위라서, 아래는 꼭 써야 해요. 3이 ㄷ자(뒤집힌 U)로 감싸여요.' },
      ] : [
        { label: 'A', correct: true, text: 'The top of the 3', why: 'A line on the top would join the two lines over it, filling both of its end dots. Then the 3 can\'t use its left or right side and has only the top and bottom. So the top is crossed.' },
        { label: 'B', correct: false, text: 'The left of the 3', why: 'The left is a line, in fact. With the top crossed, the 3 must take its other three sides; the line from above turns down its left.' },
        { label: 'C', correct: false, text: 'The bottom of the 3', why: 'The bottom is a line too: the side the 3 misses is the top, so the bottom is a must. The 3 ends up wrapped in a U.' },
      ]} />
  );
};

// 4. Board B, the bottom-left corner: two ends of one line side by side. Crop of rows 7–10, columns A–D,
// relabelled 1–4 (left and bottom = the board's edges). Ends at dots (2,0) and (2,1); the top of A3 would join them.
const B4 = edges(4, 4);
const CROP_B = frag(4, 4, [-1, -1, -1, 0, -1, -1, 2, 2, -1, -1, 1, 3, 2, 3, 2, 3], [
  [B4.h(0, 1), 2], [B4.h(0, 2), 2], [B4.h(0, 3), 2], [B4.h(1, 1), 1], [B4.h(1, 2), 1], [B4.h(1, 3), 2], [B4.h(2, 1), 1], [B4.h(2, 2), 2],
  [B4.h(2, 3), 1], [B4.h(3, 0), 1], [B4.h(3, 2), 2], [B4.h(3, 3), 1], [B4.h(4, 1), 1], [B4.h(4, 2), 2], [B4.h(4, 3), 1], [B4.v(0, 3), 2],
  [B4.v(0, 4), 2], [B4.v(1, 3), 1], [B4.v(1, 4), 2], [B4.v(2, 0), 1], [B4.v(2, 2), 1], [B4.v(2, 3), 2], [B4.v(2, 4), 1], [B4.v(3, 1), 1],
  [B4.v(3, 2), 1], [B4.v(3, 3), 1], [B4.v(3, 4), 2],
  [B4.v(1, 1), 1], [B4.v(1, 0), 1],
]);
const sideEnds = (loc: Loc) => (
  <KeyMoment locale={loc} spec={CROP_B} before={26} after={28}
    hlBefore={{ cells: [8, 9, 13], dots: [B4.d(2, 0), B4.d(2, 1), B4.d(3, 1)], moveEdges: [B4.v(1, 1), B4.v(1, 0)], labels: [{ edge: B4.h(2, 0), text: '✕', tone: 'ev' }, { dot: B4.d(2, 0), text: '1' }, { dot: B4.d(2, 1), text: '2', at: 'ne' }] }}
    hlAfter={{ dots: [B4.d(2, 0), B4.d(2, 1)] }}
    caption={loc === 'ko'
      ? ['판의 왼쪽 아래 모서리를 잘라 보여요(왼쪽과 아래가 판의 끝, 좌표는 그림 기준). 선 하나가 A3·B3·B4를 돌아 두 끝 ①②가 나란히 남았어요. 둘을 이으면 작은 고리예요.', `두 끝 모두 위로 올라갔어요. ②를 먼저(${BB.gap}초), ①을 ${BB.next}초 뒤에.`]
      : ['The bottom-left corner of the board (the left and bottom are its edges; coordinates are the crop\'s). One line runs round A3, B3 and B4 and leaves two ends, ① and ②, side by side. Joining them closes a little loop.', `Both ends go up: ② first (${BB.gap} s), ① ${BB.next} s later.`]} />
);
// Drill 4: two line ends side by side; a 2 elsewhere rules out the little loop. (3×4)
const E34 = edges(3, 4);
const sideEndsDrill = (loc: Loc) => {
  const ko = loc === 'ko';
  const marks: [number, 1][] = [[E34.v(1, 1), 1], [E34.h(2, 1), 1], [E34.h(2, 2), 1], [E34.v(1, 3), 1], [E34.h(1, 2), 1]];
  return (
    <MomentQuiz locale={loc} idx={marks.length - 1}
      spec={frag(3, 4, [-1, -1, -1, 2, -1, -1, -1, -1, -1, -1, -1, -1], marks)}
      hl={{ labels: [{ edge: E34.h(1, 1), text: 'A' }, { edge: E34.v(0, 1), text: 'B' }, { edge: E34.h(1, 0), text: 'C' }] }}
      question={ko ? '작은 연습 판이에요. 선이 두 칸을 감싸고 두 끝이 나란히 남았어요. 확실히 ✕인 변은?' : 'A small practice board. A line wraps two cells and leaves two ends side by side. Which side is surely crossed?'}
      choices={ko ? [
        { label: 'A', correct: true, text: '두 끝 사이 변', why: '이 변을 그으면 두 칸을 감싼 작은 고리가 닫혀요. 오른쪽 위의 2에도 선이 있어야 하니, 판 전체가 이 고리 하나일 수는 없어요. 그래서 ✕예요.' },
        { label: 'B', correct: false, text: '왼쪽 끝에서 위로', why: '아직 몰라요. 왼쪽 끝은 위로도, 왼쪽으로도 갈 수 있어요. 오른쪽 끝은 아래가 막혀서 위로 가는 게 확실하지만, 왼쪽 끝은 둘 다 열려 있어요.' },
        { label: 'C', correct: false, text: '왼쪽 끝에서 왼쪽으로', why: '이것도 몰라요. 위와 왼쪽 중 한 곳이 선이고, 어느 쪽인지는 이 판에서 정해지지 않아요.' },
      ] : [
        { label: 'A', correct: true, text: 'The side between the ends', why: 'Drawing it closes a little loop round the two cells. The 2 at the top right needs lines too, so the whole answer can\'t be that loop. Crossed.' },
        { label: 'B', correct: false, text: 'Up from the left end', why: 'Not known yet: the left end can go up or left. The right end must go up (its way down is blocked), but the left end has both ways open.' },
        { label: 'C', correct: false, text: 'Left from the left end', why: 'Not known either. One of up and left is a line, and this board doesn\'t say which.' },
      ]} />
  );
};

function copy(loc: Loc): DevlogArticle['ko'] {
  const ko = loc === 'ko';
  const t0 = mmss(W[0][1], loc), t1 = mmss(W[W.length - 1][1], loc);
  return {
    meta: {
      title: ko ? '심심한 판다95님의 슬리더링크 공략법 — 나란한 3, 대각선 3, 3으로 들어오는 두 선, 작은 고리: 결정적 장면 4개 | 고수들의 비법' : "심심한 판다95's Slitherlink playbook: 3s side by side, 3s corner to corner, two lines into a 3, the little loop, four key moments | Masters' secrets",
      description: ko
        ? `슬리더링크 ${RANK}위 심심한 판다95님의 실제 판에서 고른 결정적 장면 4개. 나란한 3, 대각선으로 닿은 3, 한 변 양 끝으로 선이 들어온 3, 나란히 남은 두 선 끝을 판 그림과 풀이 규칙으로 짚고, 따라 해 보는 연습 판을 붙였어요.`
        : `Four key moments from real boards of 심심한 판다95, #${RANK} in Slitherlink: 3s side by side, 3s corner to corner, a 3 with lines at both ends of one side, and two line ends side by side, with the board, the rule that forces each move and practice boards.`,
      keywords: ko ? ['슬리더링크 공략', '슬리더링크 잘하는 법', '슬리더링크 빨리 푸는 법', '슬리더링크 3 3 패턴', '슬리더링크 고리', '심심한 판다95', '고수들의 비법'] : ['Slitherlink strategy', 'how to solve Slitherlink fast', 'Slitherlink 3 3 pattern', 'Slitherlink loop rule', 'PUZZLTHINK'],
    },
    title: ko ? '심심한 판다95님의 슬리더링크 공략법' : "심심한 판다95's Slitherlink playbook",
    lead: ko ? '짝지은 3은 보자마자, 선 끝은 갈 수 없는 쪽부터 지우고.' : 'Paired 3s on sight; at a line end, rule out where it can\'t go.',
    intro: ko ? [
      `심심한 판다95님은 슬리더링크 순위 **${RANK}위**예요. 11×11 점 판 클리어 ${P.clears}판의 중앙값은 ${mmss(P.med11, 'ko')}이고, 가장 빠른 판은 ${mmss(P.best11, 'ko')}예요.`,
      `눈에 띄는 숫자가 둘 있어요. 한 판에 5초 넘게 멈추는 횟수가 평균 **${P.pausesPerRun}번**이에요(다른 플레이어 ${SB.pausesPerRun}번). 그리고 4주 동안 주별 중앙값이 **${t0}에서 ${t1}**로 ${drop(W[0][1], W[W.length - 1][1])}% 줄었어요. 이 글은 가장 빠른 두 판에서 고른 **결정적 장면 네 개**로, 그 수가 왜 정답인지와 무엇을 보고 정했는지를 짚어요.`,
    ] : [
      `심심한 판다95 is **#${RANK}** on the Slitherlink ranking. Their ${P.clears} clears on 11×11-dot boards have a median of ${mmss(P.med11, 'en')}; their best is ${mmss(P.best11, 'en')}.`,
      `Two numbers stand out. They pause over 5 s just **${P.pausesPerRun} times** per board on average (others ${SB.pausesPerRun}). And over four weeks their weekly median fell from **${t0} to ${t1}**, ${drop(W[0][1], W[W.length - 1][1])}% less. This post walks through **four key moments** from their two fastest clears: why each move was right and what it was read from.`,
    ],
    summary: ko ? `슬리더링크 ${RANK}위. 4주 만에 ${t0} → ${t1}. 결정적 장면 4개와 연습 판 3개.` : `#${RANK} Slitherlink: ${t0} → ${t1} in four weeks. Four key moments and three practice boards.`,
    sections: [
      {
        id: 'numbers',
        title: ko ? '숫자로 먼저 보기' : 'The numbers first',
        blocks: [
          { type: 'figure', node: versus([
            { label: ko ? '한 판에 5초 넘게 멈춘 횟수' : 'Pauses over 5 s per board', me: String(P.pausesPerRun), all: String(SB.pausesPerRun) },
            { label: ko ? '첫 수까지 걸린 시간' : 'Time to the first move', me: `${P.firstMoveS}${ko ? '초' : ' s'}`, all: `${SB.firstMoveS}${ko ? '초' : ' s'}` },
            { label: ko ? '첫 수가 0 옆인 판' : 'Boards opened beside a 0', me: `${r0(P.openTouch0)}%`, all: `${r0(SB.openTouch0)}%` },
            { label: ko ? '수 사이 간격 (중앙값)' : 'Gap between moves (median)', me: `${P.medGapS}${ko ? '초' : ' s'}`, all: `${SB.medGapS}${ko ? '초' : ' s'}` },
          ], ko ? ['판다95님', '다른 플레이어'] : ['this player', 'others']) },
          HOW_READ[loc],
        ],
      },
      momentSection(loc, 1, ko ? {
        id: 'moment-side-by-side', title: '나란한 3: 사이와 양 끝은 선', lead: '0 둘레를 다 지운 다음, 가장 먼저 그은 선이 맨 윗줄의 나란한 3이었어요.',
        situation: [
          `한 판(아래에서 "판 A")이에요. 판다95님은 처음 ${BA.zeros}수(${BA.zerosS}초)를 모두 0 둘레의 ✕로 썼어요. 그리고 ${BA.pause}초를 본 뒤 첫 선을 그었어요.`,
          '그 첫 선이 맨 윗줄 B1·C1·D1에 나란히 놓인 3이었어요. 이 둘레에는 0도, 미리 그은 선도 없어요. 숫자 모양만 보고 그은 선이에요.',
        ],
        figure: sideBySide('ko'),
        caption: '판 A의 왼쪽 위를 잘라 낸 그림이에요. "둔 뒤"를 누르면 수가 놓인 판이 보여요.',
        why: [
          '3은 네 변 가운데 하나만 빼요. 두 3 사이 변이 ✕라면, 두 3이 나머지 세 변씩을 다 써서 두 칸을 감싸는 작은 고리가 닫혀요. 판에는 다른 숫자가 잔뜩 남아 있으니 그런 고리는 답이 아니에요. 그래서 사이 변은 선이에요.',
          '줄 끝 변(B1의 왼쪽)이 ✕라면 B1은 위·아래·오른쪽을 써요. 그러면 사이 변의 위아래 끝점에 선이 둘씩 차서, C1의 위·아래를 못 써요. C1은 선이 둘뿐이라 깨져요. 그래서 줄 끝 변도 선이에요. D1의 오른쪽도 같아요.',
          '정리하면, 나란한 3에서는 3과 3을 가르는 변과 양 끝 변, 곧 같은 방향의 변이 모두 선이에요. 3이 셋이면 세로선 네 개예요.',
          '위·아래 변은 아직 몰라요. 그건 나중에 선이 들어오면 정해져요.',
        ],
        engine: `사이트의 슬리더링크 풀이기와 같은 규칙(숫자 세기, 점을 지나는 선은 0개나 2개, 작은 고리 금지)으로 확인했어요. 네 선 모두 "반대로 ✕를 쳐 보면 두 단계 만에 막힌다"로 정해져요. 잘라 낸 그림만 가지고 다시 따져도 똑같이 정해져서, 판의 다른 곳은 볼 필요가 없는 수예요. 네 선은 ${BA.rowS}초 만에 다 그었어요.`,
        pattern: { see: '3 두 개가 변을 맞대고 나란히', act: '두 3을 가르는 변과 양 끝 변, 같은 방향 세 변에 바로 선' },
        note: `기록으로 보면 판다95님에게 이건 생각하는 수가 아니라 보는 수 같아요. 클리어 ${P.clears}판에서 나란한 3은 ${PAIR.n}쌍이었는데, 그중 ${PAIR.within4}%는 세 선을 다섯 수 안에 몰아서 그었고 세 선에 걸린 시간의 가운데값은 ${PAIR.s}초예요.`,
        drill: sideBySideDrill('ko'),
      } : {
        id: 'moment-side-by-side', title: '3s side by side: the middle and both ends are lines', lead: 'With the 0s crossed out, the very first lines went on the row of 3s on top.',
        situation: [
          `One of their clears ("board A" below). 심심한 판다95 spent the first ${BA.zeros} moves (${BA.zerosS} s) crossing around the 0s, looked for ${BA.pause} s, then drew the first line.`,
          'That first line went on the three 3s side by side on the top row, B1, C1 and D1. No 0 is near and nothing is drawn around them: these lines come from the shape of the numbers alone.',
        ],
        figure: sideBySide('en'),
        caption: 'A crop of board A\'s top-left corner. Press "After" to see the moves played.',
        why: [
          'A 3 misses only one of its sides. If the side between two 3s were crossed, each 3 would take its other three sides and a little loop would close round the two cells. Plenty of numbers are left on the board, so that loop can\'t be the answer. The middle side is a line.',
          'If the end of the row (B1\'s left) were crossed, B1 would take its top, bottom and right. Both ends of the middle line would then hold two lines, so C1 couldn\'t use its top or bottom: two lines only, broken. So the end of the row is a line, and so is D1\'s right.',
          'In short: for 3s side by side, the sides between them and the two far ends, all running the same way, are lines. Three 3s give four upright lines.',
          'The tops and bottoms are still open. They settle once a line arrives.',
        ],
        engine: `Checked with the same rules as the site's Slitherlink solver (counting numbers, 0 or 2 lines through a dot, no early loop). Each of the four lines is forced by a short assumption: cross it instead and the board breaks within two steps. The crop alone settles them the same way, so nothing else on the board is needed. All four went down in ${BA.rowS} s.`,
        pattern: { see: 'Two 3s sharing a side', act: 'Draw the side between them and both far ends, the three parallel sides, at once' },
        note: `Going by the record, for 심심한 판다95 this is a move they see, not one they think about. Their ${P.clears} clears held ${PAIR.n} pairs of 3s side by side; on ${PAIR.within4}% of them the three lines came within five moves, in a median of ${PAIR.s} s for all three.`,
        drill: sideBySideDrill('en'),
      }),
      momentSection(loc, 2, ko ? {
        id: 'moment-corner-to-corner', title: '대각선으로 닿은 3: 먼 쪽 변은 선', lead: '나란한 3 다음은 꼭짓점으로 닿은 3이었어요. 같은 이유로 풀리는 짝이에요.',
        situation: [
          '판 A, 첫 선에서 3초쯤 뒤예요. 그 사이 F2의 3에 선 두 개를 긋고(그림 밖), 손이 D3·C4로 갔어요. 두 3은 변이 아니라 꼭짓점 하나로만 만나요.',
          `이 그림 안에서만 ${BA.cropS}초 동안 선 ${BA.cropLines}개를 그었어요. 맨 윗줄의 넷, 여기의 넷, 그리고 왼쪽 벽 A5·A6의 나란한 3에 셋이에요.`,
        ],
        figure: cornerToCorner('ko'),
        caption: '"두기 전"은 윗줄 네 선을 그은 직후예요.',
        why: [
          '동그라미 점에는 변이 넷 닿아요. D3의 왼쪽·아래, C4의 위·오른쪽이에요. 선은 점을 지나가면 두 변을 쓰고, 안 지나가면 하나도 안 써요.',
          'D3의 위 변이 ✕라고 해 봐요. 그러면 D3은 남은 세 변(왼쪽, 아래, 오른쪽)을 다 써요. 그중 왼쪽과 아래가 동그라미 점에서 만나서, 그 점은 선이 꽉 차요.',
          '그러면 C4는 동그라미에 닿는 위·오른쪽을 못 써요. C4에 남는 건 왼쪽·아래 둘뿐이라 3이 깨져요. 그래서 D3의 위 변은 선이에요.',
          '같은 식으로 D3의 오른쪽, C4의 왼쪽·아래도 선이에요. 한마디로 "먼 쪽 변을 빼면 3이 동그라미를 감싸 버려서 짝이 굶는다"예요.',
        ],
        engine: '네 선 모두 "반대로 ✕를 쳐 보면 두 단계 만에 막힌다"로 정해져요. 판 A의 실제 판에서도, 잘라 낸 그림만으로도 같아요. 1번 장면의 줄 끝 변과 똑같은 논리예요. 3이 한쪽을 감싸면 옆의 3이 모자라요.',
        pattern: { see: '3 두 개가 꼭짓점 하나로만 닿음', act: '그 꼭짓점에서 먼 쪽 변 네 개(각 3의 바깥 두 변)에 선' },
        note: `기록으로 보면 이것도 판다95님이 판 초반에 한꺼번에 처리하는 모양이에요. 대각선 3은 ${DIAG.n}쌍이었고, ${DIAG.within4}%를 네 선이 다섯 수 안에 모이게 그었어요. 네 선의 가운데값은 ${DIAG.s}초, ${DIAG.first5}%가 판의 첫 5분의 1 안이었어요.`,
      } : {
        id: 'moment-corner-to-corner', title: '3s corner to corner: the far sides are lines', lead: 'After the 3s side by side came the 3s that touch at a corner, a pair that falls for the same reason.',
        situation: [
          'Board A, about 3 s after the first line. In between, two lines on the 3 on F2 (outside the crop); then the hand moved to D3 and C4. These two 3s meet at a single corner, not along a side.',
          `Inside this crop alone, ${BA.cropLines} lines went down in ${BA.cropS} s: four on the top row, four here, and three on the 3s side by side on the left wall, A5 and A6.`,
        ],
        figure: cornerToCorner('en'),
        caption: '"Before" is right after the four lines on the top row.',
        why: [
          'Four sides meet at the circled dot: D3\'s left and bottom, C4\'s top and right. A line through a dot uses two of them; otherwise none.',
          'Suppose D3\'s top were crossed. Then D3 takes its other three sides (left, bottom, right), and its left and bottom meet at the circle, filling that dot.',
          'Then C4 can\'t use its top or right, the sides at the circle. Only its left and bottom are left: the 3 breaks. So D3\'s top is a line.',
          'D3\'s right and C4\'s left and bottom follow the same way. In a phrase: drop a far side and that 3 wraps the circle, starving its partner.',
        ],
        engine: 'Each of the four lines is forced by a short assumption: cross it and the board breaks within two steps, on the real board and from the crop alone. It is the same logic as the end of the row in moment 1: one 3 wrapping a corner leaves the other short.',
        pattern: { see: 'Two 3s touching only at a corner', act: 'Draw the four sides away from that corner (each 3\'s two outer sides)' },
        note: `Going by the record, this is another shape they clear in one go early on. There were ${DIAG.n} pairs of 3s corner to corner; on ${DIAG.within4}% the four lines came within five moves, ${DIAG.s} s in the middle case, and ${DIAG.first5}% fell in the first fifth of the board.`,
      }),
      {
        id: 'tempo',
        title: ko ? '빠른 이유: 어디를 먼저 보고, 어디서 오래 생각하나' : 'Why it\'s fast: what they look at first, and where the long thinks go',
        blocks: [
          { type: 'p', text: ko ? `클리어 ${P.clears}판의 수와 수 사이 시간을 재 보면 순서가 보여요.` : `Time the gaps between moves over their ${P.clears} clears and an order shows.` },
          { type: 'list', ordered: true, items: ko ? [
            `**0 둘레부터, 생각 없이.** 첫 수가 ✕인 판이 ${r0(P.openX)}%예요. 판을 열고 연달아 0 둘레만 지우는 수가 가운데값 ${OPEN.zeroMoves}수, ${OPEN.zeroS}초예요.`,
            `**그다음은 짝지은 3.** 나란한 3(장면 1)의 ${PAIR.first5}%, 대각선 3(장면 2)의 ${DIAG.first5}%를 판의 첫 5분의 1 안에 끝내요. 첫 선이 나오는 건 가운데값 ${OPEN.firstLineS}초예요. 판의 첫 5분의 1에서 수의 ${r0(P.slices[0][0])}%가 이런 공짜 패턴이에요(다른 플레이어 ${r0(SB.slices[0][0])}%).`,
            `**가운데 판은 선 끝을 따라가요.** 그은 선의 ${EXT.pct}%가 이미 있는 선 끝을 잇는 수예요. 선 끝을 이을 때 간격은 ${EXT.gap}초, 새 자리에 선을 시작할 때는 ${EXT.newGap}초예요. 선 끝에서 갈 곳을 지우는 규칙(장면 3, 4)이 손에 붙어 있어서 박자가 안 끊기는 것 같아요.`,
            `**오래 생각하는 곳은 판 앞쪽이에요.** 5초 넘게 멈춘 곳의 ${r0(P.pauseWhere[0] + P.pauseWhere[1])}%가 판의 앞 5분의 2에 있어요. 멈춘 뒤에 두는 수는 "그 이상" 수일 때가 평소의 ${P.liftDeep}배, 공짜 패턴일 때는 ${P.liftStatic}배예요. 공짜 패턴에서 멈추는 일은 거의 없다는 뜻이에요.`,
            `**틀린 선은 금방 지워요.** 정답에 없는 선은 그은 뒤 가운데값 ${P.wrongLifeS}초(${P.wrongLifeMoves}수) 만에 지워요. 가장 빠른 ${FAST.n}판에서는 한 판에 ${FAST.wrong}개뿐이에요. 장면 3이 그런 경우예요.`,
          ] : [
            `**Around the 0s first, without thinking.** ${r0(P.openX)}% of their boards open with a ✕. The run of 0-crosses at the start is ${OPEN.zeroMoves} moves and ${OPEN.zeroS} s in the middle case.`,
            `**Then the paired 3s.** ${PAIR.first5}% of the 3s side by side (moment 1) and ${DIAG.first5}% of the 3s corner to corner (moment 2) are done in the first fifth of the board. The first line comes at ${OPEN.firstLineS} s (median). In the first fifth, ${r0(P.slices[0][0])}% of their moves are such free patterns (others ${r0(SB.slices[0][0])}%).`,
            `**The middle game follows line ends.** ${EXT.pct}% of their lines continue a loose line end. Extending an end takes ${EXT.gap} s; starting a line somewhere new, ${EXT.newGap} s. Going by the record, ruling out where a line end can't go (moments 3 and 4) is in their hands, which keeps the beat going.`,
            `**The long thinks come early.** ${r0(P.pauseWhere[0] + P.pauseWhere[1])}% of their pauses over 5 s fall in the first two fifths of the board. The move after such a pause is a "beyond these" move ${P.liftDeep}× as often as usual, and a free pattern only ${P.liftStatic}× as often: they hardly ever stop on a free pattern.`,
            `**Wrong lines go quickly.** A line not in the answer is erased after ${P.wrongLifeS} s (${P.wrongLifeMoves} moves) in the middle case. Their ${FAST.n} fastest clears hold only ${FAST.wrong} such lines each. Moment 3 is one of them.`,
          ] },
          { type: 'figure', node: phaseChart(P, loc, ko ? '첫 토막(파랑)이 거의 공짜 패턴이고, 뒤로 갈수록 숫자 세기·점 규칙·연쇄가 늘어요.' : 'The first fifth (blue) is almost all free patterns; counting, dot rules and chains grow later.') },
          { type: 'p', text: ko ? `이 글의 두 판도 그래요. 판 A는 ${BA.longest}초보다 오래 멈춘 곳이 한 번도 없고, 판 B는 2초 넘게 멈춘 곳이 ${BB.over2}번(가장 길게 ${BB.longest}초)이에요.` : `The two boards in this post are the same. Board A never pauses longer than ${BA.longest} s; board B pauses over 2 s just ${BB.over2} times (the longest ${BB.longest} s).` },
        ],
      },
      momentSection(loc, 3, ko ? {
        id: 'moment-two-lines-into-a-3', title: '3의 한 변 양 끝으로 선이 둘 들어오면, 그 변은 ✕', lead: `판 A에서 한 번 틀린 자리예요. 반대로 그었다가 ${BA.a8Erase}초 만에 지우고 고쳤어요.`,
        situation: [
          `판 A의 ${BA.a8At}초쯤, 왼쪽 벽을 따라 선이 내려오고 있어요. 그림에서 A1의 3은 위·아래·오른쪽, B2의 2는 오른쪽·아래가 이미 찼어요.`,
          '판다95님은 A3의 3 윗변(①)에 먼저 선을 그었어요. 이어서 A2 왼쪽을 그었고, 그 순간 ①을 지웠어요. 그리고 A3의 왼쪽·아래·오른쪽을 차례로 그었어요.',
        ],
        figure: twoInto('ko'),
        caption: '"두기 전"의 ①이 처음 그었다가 지운 변이에요. 노란 선이 고친 뒤에 그은 네 선이에요.',
        why: [
          'A1의 3은 위·아래·오른쪽이 찼으니 왼쪽은 ✕예요. A1 아래 선의 왼쪽 끝은 벽 위의 점이라, 갈 곳은 아래(A2 왼쪽)뿐이에요. 이 선이 A3 윗변의 왼쪽 끝으로 와요.',
          'B2의 2는 오른쪽·아래로 찼어요. B2 아래 선은 왼쪽으로 와서 A3 윗변의 오른쪽 끝에 닿아요(B2 왼쪽은 2가 찼으니 못 가요).',
          '선 두 개가 A3 윗변 양 끝(동그라미)에 하나씩 들어왔어요. 윗변을 그으면 두 선이 그 위에서 이어지고 양 끝 점이 꽉 차요. 그러면 A3은 왼쪽·오른쪽을 못 써서 많아야 둘이에요. 그래서 윗변은 ✕예요.',
          '윗변이 ✕이니 왼쪽 끝에서 온 선은 A3 왼쪽으로, 오른쪽 끝에서 온 선은 A3 오른쪽으로 꺾여요. 3이니 아래까지 세 변이에요.',
        ],
        engine: `윗변 ✕는 "선을 그어 보면 두 단계 만에 A3이 깨진다"로 정해져요. 실제 판과 잘라 낸 그림 모두 같아요. 판다95님의 첫 수(① 선)는 틀린 수였어요. 다만 A2 왼쪽을 그어 두 선이 실제로 만나자 바로 지웠고, 틀린 선이 판에 남은 건 ${BA.a8Erase}초예요.`,
        pattern: { see: '3의 한 변 양 끝 점으로 바깥에서 선이 하나씩 들어옴', act: '그 변에 ✕, 나머지 세 변에 선 (3을 ㄷ자로 감싸요)' },
        note: '기록으로 보면 ①을 먼저 그은 건, A2 왼쪽 선이 아직 그어져 있지 않아서 왼쪽 끝으로 선이 들어온다는 게 덜 보였기 때문 같아요. 그 선을 긋자마자 지운 걸 보면요. 벽을 따라 확실한 선이 있으면 먼저 이어 두는 게 이 실수를 막아요.',
        drill: twoIntoDrill('ko'),
      } : {
        id: 'moment-two-lines-into-a-3', title: 'Two lines into the ends of one side of a 3: that side is crossed', lead: `The one spot on board A they got wrong first: drawn the other way, erased ${BA.a8Erase} s later and fixed.`,
        situation: [
          `Board A, about ${BA.a8At} s in, with a line coming down the left wall. In the crop, the 3 on A1 has its top, bottom and right; the 2 on B2 has its right and bottom.`,
          '심심한 판다95 first drew the top of the 3 on A3 (①), then the left of A2, and at that moment erased ①. Then A3\'s left, bottom and right, one after another.',
        ],
        figure: twoInto('en'),
        caption: 'On the "Before" board, ① is the side first drawn and erased. The yellow lines are the four drawn after the fix.',
        why: [
          'The 3 on A1 has its top, bottom and right, so its left is crossed. The left end of the line under A1 sits on the wall, so its only way is down (the left of A2), to the left end of A3\'s top side.',
          'The 2 on B2 is full with its right and bottom. The line under B2 comes left to the right end of A3\'s top side (it can\'t go up B2\'s left, the 2 is full).',
          'So one line arrives at each end of A3\'s top (circled). A line on the top would join them over it and fill both end dots; A3 then can\'t use its left or right and has two lines at most. So the top is crossed.',
          'With the top crossed, the line at the left end turns down A3\'s left and the one at the right end down A3\'s right. It is a 3, so the bottom makes the third.',
        ],
        engine: `The crossed top is forced by a short assumption: draw it and A3 breaks within two steps, on the real board and from the crop alone. 심심한 판다95's first move (① as a line) was wrong. Once the left of A2 brought the two lines together, they erased it at once; the wrong line stood for ${BA.a8Erase} s.`,
        pattern: { see: 'A line coming in from outside at each end of one side of a 3', act: 'Cross that side and draw the other three (the 3 is wrapped in a U)' },
        note: 'Going by the record, ① seems to have come first because the line down the left of A2 wasn\'t drawn yet, so the line into the left end was easy to miss: they erased ① the moment they drew it. Extending the sure lines along a wall first prevents this slip.',
        drill: twoIntoDrill('en'),
      }),
      momentSection(loc, 4, ko ? {
        id: 'moment-little-loop', title: '나란히 남은 두 선 끝: 잇지 말고 둘 다 밀어내요', lead: '다른 판에서 나온 장면이에요. 작은 고리를 닫지 않는다는 규칙 하나로 선 두 개가 정해졌어요.',
        situation: [
          `다른 판(아래에서 "판 B")의 ${BB.at}초쯤이에요. 왼쪽 아래 모서리에서 선 하나가 A3·B3·B4를 돌아왔고, 두 끝이 A3 윗변 양쪽에 나란히 남았어요.`,
          `판다95님은 ${BB.gap}초를 본 뒤 오른쪽 끝(②)을 위로 올리고, ${BB.next}초 뒤에 왼쪽 끝(①)도 위로 올렸어요.`,
        ],
        figure: sideEnds('ko'),
        caption: '"두기 전" 그림의 ✕ 표시는 판다95님이 따로 치지 않은, 읽어 낸 변이에요.',
        why: [
          '①에서 선을 따라가 보면 A3 왼쪽, A4 위, B4 왼쪽, B4 아래, C4 왼쪽, C3 왼쪽, B3 위를 지나 ②에 닿아요. 두 끝이 같은 선의 양 끝이에요.',
          'A3 윗변(✕ 표시)을 그으면 A3·B3·B4를 감싼 작은 고리가 닫혀요. 판에는 아직 선이 필요한 숫자가 많으니 이 고리는 답이 아니에요. 그래서 윗변은 ✕예요.',
          '①은 벽 위의 점이에요. 윗변이 ✕이니 남은 길은 위(A2 왼쪽)뿐이에요.',
          '②는 아래(B3 왼쪽)로 가면 B4 왼쪽과 A4 위 선이 이미 만난 점(아래 동그라미)에 들어가요. 거긴 선이 꽉 찼어요. 그래서 ②도 위(B2 왼쪽)로 가요.',
        ],
        engine: '윗변 ✕는 "작은 고리 금지" 규칙 하나로 바로 나오고, 두 선은 그다음 한 단계(나갈 곳이 하나뿐인 점)로 정해져요. 고리 규칙을 빼고 숫자·점 규칙만 쓰면 이 두 선은 정해지지 않아요. 잘라 낸 그림만으로도 같은 결과예요.',
        pattern: { see: '같은 선의 두 끝이 변 하나를 사이에 두고 나란히', act: '그 변에 ✕. 두 끝은 각자 남은 길로 (닫힐 곳을 지우면 길이 하나만 남는 경우가 많아요)' },
        note: `기록으로 보면 판다95님은 선을 그을 때 끝점이 어디로 이어지는지를 계속 따라가는 것 같아요. 이 두 선 조금 전, B3 위 변을 긋기 전에 ${BB.think}초를 멈췄어요. 그 선과 바로 다음 수(A3 왼쪽)로 두 끝이 나란히 섰어요.`,
        drill: sideEndsDrill('ko'),
      } : {
        id: 'moment-little-loop', title: 'Two line ends side by side: don\'t join them, push both away', lead: 'From another board. One rule, no little loops, settled two lines.',
        situation: [
          `Another clear ("board B" below), about ${BB.at} s in. In the bottom-left corner a line has come round A3, B3 and B4, and its two ends sit side by side at either end of A3's top side.`,
          `After ${BB.gap} s, 심심한 판다95 took the right end (②) up, and ${BB.next} s later the left end (①) as well.`,
        ],
        figure: sideEnds('en'),
        caption: 'The ✕ on the "Before" board marks a side read off the board, not one they crossed.',
        why: [
          'Follow the line from ①: up the left of A3, along the top of A4, the left and bottom of B4, the left of C4 and C3, the top of B3, and you reach ②. The two are ends of the same line.',
          'Drawing A3\'s top (marked ✕) would close a little loop round A3, B3 and B4. Many numbers still need lines, so that loop isn\'t the answer. The top is crossed.',
          '① is a dot on the wall. With the top crossed, its only way left is up (the left of A2).',
          'Going down from ② (the left of B3) leads into the dot where B4\'s left and A4\'s top already meet (the lower circle), which is full. So ② goes up too (the left of B2).',
        ],
        engine: 'The crossed top comes straight from the no-little-loop rule, and the two lines from one more step (a dot with one way out). With only the number and dot rules, without the loop rule, these two lines stay open. The crop alone gives the same result.',
        pattern: { see: 'Two ends of the same line with one side between them', act: 'Cross that side; each end takes its other way (with the closing side gone, often only one is left)' },
        note: `Going by the record, 심심한 판다95 seems to keep track of where each line end leads as they draw. A little earlier they paused ${BB.think} s before drawing the top of B3; that line and the next move (the left of A3) set the two ends side by side.`,
        drill: sideEndsDrill('en'),
      }),
      {
        id: 'growth',
        title: ko ? '4주 동안의 변화' : 'Four weeks of growth',
        lead: ko ? '손이 빨라진 게 아니라, 틀린 선과 멈춤이 줄었어요.' : 'Not faster hands: fewer wrong lines and fewer stops.',
        blocks: [
          { type: 'figure', node: weekly(loc, ko ? '판다95님의 주별 풀이 시간 (11×11 점, 중앙값, 분)' : "판다95's solve time by week (11×11 dots, median, minutes)", W.map((w) => w[1]), { decimals: 1, x: ko ? '5판 이상 푼 주만, 처음부터 차례로' : 'weeks with 5+ clears, in order' }) },
          { type: 'figure', node: weekly(loc, ko ? '판다95님의 주별 ✕ 개수 (한 판 중앙값)' : "판다95's ✕ per board by week (median)", X_WEEKS, { series: ko ? '✕ 개수' : '✕ count', x: ko ? '같은 주들' : 'the same weeks' }) },
          { type: 'p', text: ko
            ? `처음 50판과 마지막 50판을 견줘 보면(가운데값) 풀이 시간은 ${sec(HALF.t[0], 'ko')}에서 ${sec(HALF.t[1], 'ko')}로 절반이 됐어요. 그런데 수 사이 간격은 ${HALF.gap[0]}초에서 ${HALF.gap[1]}초로 거의 그대로예요. 줄어든 건 수의 개수(${HALF.moves[0]}수 → ${HALF.moves[1]}수), 정답에 없는 선(${HALF.wrong[0]}개 → ${HALF.wrong[1]}개), 지운 횟수(${HALF.erases[0]}번 → ${HALF.erases[1]}번), 2초 넘는 멈춤(${HALF.pauses[0]}번 → ${HALF.pauses[1]}번)이에요.`
            : `Compare their first 50 clears with their last 50 (medians): the time halved, from ${sec(HALF.t[0], 'en')} to ${sec(HALF.t[1], 'en')}. Yet the gap between moves barely moved, ${HALF.gap[0]} s to ${HALF.gap[1]} s. What fell was the number of moves (${HALF.moves[0]} → ${HALF.moves[1]}), lines not in the answer (${HALF.wrong[0]} → ${HALF.wrong[1]}), erases (${HALF.erases[0]} → ${HALF.erases[1]}) and pauses over 2 s (${HALF.pauses[0]} → ${HALF.pauses[1]}).` },
          { type: 'p', text: ko ? `같은 기간 ✕ 개수도 ${X_WEEKS[0]}개에서 ${X_WEEKS[3]}개로 절반이 됐어요. 기록으로 보면 0 둘레처럼 꼭 필요한 ✕만 치고, 나머지는 장면 1~4 같은 모양을 보고 선부터 긋게 된 것으로 보여요.` : `Over the same weeks the ✕ count halved too, from ${X_WEEKS[0]} to ${X_WEEKS[3]}. Going by the record, they now cross only what matters (around the 0s) and draw lines straight from shapes like moments 1–4.` },
        ],
      },
      closing(loc, {
        slug: 'ranker-simsimhan-panda95',
        key: ko ? '짝지은 3은 보자마자, 선 끝은 갈 수 없는 쪽부터 지워요.' : 'Paired 3s on sight; at a line end, rule out where it can\'t go.',
        why: ko
          ? `나란한 3의 세 선을 가운데값 ${PAIR.s}초에, 대각선 3의 네 선을 ${DIAG.s}초에 그어요. 그 뒤로는 선의 ${EXT.pct}%가 선 끝을 잇는 수이고, 장면 3·4처럼 막힌 쪽과 닫히는 쪽을 지우면 갈 길이 하나 남아요. 그래서 한 판에 5초 넘게 멈추는 게 ${P.pausesPerRun}번뿐이에요.`
          : `They draw the three lines of 3s side by side in a median ${PAIR.s} s and the four of 3s corner to corner in ${DIAG.s} s. After that, ${EXT.pct}% of their lines continue a line end, and as in moments 3 and 4, crossing out the blocked way and the closing way leaves one road. Hence only ${P.pausesPerRun} pauses over 5 s a board.`,
        games: [
          { href: '/slitherlink', label: ko ? '슬리더링크 하러 가기' : 'Play Slitherlink' },
          { href: '/slitherlink/guide', label: ko ? '슬리더링크 공략' : 'Slitherlink guide', sub: ko ? '0·3 패턴, 점 규칙, 연쇄' : '0 and 3 patterns, dot rules, chains' },
        ],
        related: ['ranker-guat', 'ranker-geobuktokki'],
      }),
    ],
    sources: [
      ...sources(loc, 'slither'),
      ko ? '판 그림은 지금도 도전할 수 있는 맵이라, 장면마다 판의 일부만 잘라 그 안의 숫자와 표시만 보여요. 판 A와 판 B는 판다95님이 아주 빨리 깬 판 둘이에요. 연습 판은 패턴을 위해 따로 만든 작은 판이에요.' : 'The boards are maps still open to play, so each moment shows only a crop, with just the numbers and marks inside it. Boards A and B are two of their quickest clears. The practice boards are small boards made for each pattern.',
    ],
  };
}

const article: DevlogArticle = {
  slug: 'ranker-simsimhan-panda95',
  category: 'players',
  games: ['slitherlink'],
  published: '2026-12-20',
  updated: '2026-12-20',
  ko: copy('ko'),
  en: copy('en'),
};
export default article;
