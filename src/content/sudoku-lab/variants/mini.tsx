// 미니 스도쿠 (6×6, 4×4) — exact grid counts and the fewest givens of a 4×4 puzzle (scripts/sudoku-lab/stats.ts).
import type { LabVariant } from '../types';
import { STATS } from '../data/stats';
import { OUR_SCRIPTS, UPDATED, at, draw, exampleWith } from '../figs';

const M = STATS.mini6;
const C = STATS.classic;
const sm = STATS.small;
const p6 = (n: number) => `${Math.round((n / M.puzzles) * 1000) / 10}%`;
const p9 = (n: number) => `${Math.round((n / C.puzzles) * 1000) / 10}%`;
const fmt = (n: number) => n.toLocaleString('en-US');

const ROW1 = Array.from({ length: 6 }, (_, c) => at(1, c + 1, 6));
const BOX1 = [1, 2].flatMap((r) => [1, 2, 3].map((c) => at(r, c, 6)));
const step6 = exampleWith('mini', { highlight: [...new Set([...ROW1, ...BOX1])], highlight2: [at(5, 3, 6)], placed: [{ cell: at(1, 3, 6), digit: 6 }] });
const step4 = exampleWith('mini4', { highlight: [at(3, 1, 4), at(3, 3, 4), at(4, 3, 4)], placed: [{ cell: at(3, 4, 4), digit: 3 }] });

const compareRows = (loc: 'ko' | 'en') => {
  const names = loc === 'ko' ? ['네이키드 싱글만', '히든 싱글까지', '박스-줄 지우기까지', 'X-윙으로도 막힘'] : ['Naked singles only', 'Up to hidden singles', 'Up to locked candidates', 'Stuck after X-wing'];
  return [
    [names[0], p6(M.hardest[0]), p9(C.hardest[0])],
    [names[1], p6(M.hardest[0] + M.hardest[1]), p9(C.hardest[0] + C.hardest[1])],
    [names[2], p6(M.hardest[0] + M.hardest[1] + M.hardest[2]), p9(C.hardest[0] + C.hardest[1] + C.hardest[2])],
    [names[3], p6(M.hardest[6]), p9(C.hardest[6])],
  ];
};

const mini: LabVariant = {
  slug: 'mini',
  family: 'classic',
  updated: UPDATED,
  example: 'mini',
  example2: 'mini4',
  step: 1,
  effort: 1,
  related: ['classic', 'jigsaw', 'odd-even'],
  ko: {
    meta: {
      title: '미니 스도쿠 6×6·4×4 — 규칙, 예제, 격자 수와 최소 단서를 직접 세어 봤어요 | 스도쿠 연구소',
      description: '6×6(2×3 박스)과 4×4(2×2 박스) 스도쿠의 규칙과 예제. 4×4 격자 288개와 6×6 격자 28,200,960개를 직접 세고, 4×4 퍼즐은 숫자 4개면 충분하다는 것을 모든 경우를 확인해 보였어요.',
      keywords: ['미니 스도쿠', '6x6 스도쿠', '4x4 스도쿠', '어린이 스도쿠', '쉬운 스도쿠', '스도쿠 입문', '스도쿠 격자 수'],
    },
    name: '미니 스도쿠',
    title: '미니 스도쿠 (6×6 · 4×4)',
    lead: '스도쿠를 처음 배우기 좋은 작은 판. 판이 작으면 얼마나 쉬워지는지 숫자로 비교했어요.',
    summary: '6×6과 4×4. 격자 수를 직접 세고, 퍼즐 500개로 9×9보다 얼마나 쉬운지 비교했어요.',
    adds: '판 크기만 작음',
    grid: '6×6 · 4×4',
    intro: [
      '미니 스도쿠는 규칙은 그대로 두고 판만 줄인 스도쿠예요. 6×6은 숫자 1~6과 가로로 긴 2×3 박스를, 4×4는 숫자 1~4와 2×2 박스를 써요. 한눈에 다 보이는 크기라서 어린이나 스도쿠를 처음 하는 사람이 "행·열·박스를 동시에 본다"는 감각을 익히기에 좋아요.',
      '작다고 시시하지는 않아요. 6×6의 박스는 정사각형이 아니어서, 박스가 행과 만나는 방식과 열과 만나는 방식이 달라요. 9×9에서는 보이지 않던 비대칭이 있는 셈이에요.',
    ],
    rules: [
      '6×6 판에는 1~6을, 4×4 판에는 1~4를 써넣어요.',
      '각 행과 각 열에 모든 숫자가 한 번씩 들어가요.',
      '굵은 선으로 나뉜 각 박스(6×6은 2행×3열, 4×4는 2×2)에도 모든 숫자가 한 번씩 들어가요.',
    ],
    exampleNote: '6×6 예제는 숫자 11개, 4×4 예제는 숫자 4개로 시작해요. 4×4는 "후보가 하나뿐인 칸"만 계속 찾아도 끝까지 풀려요.',
    sections: [
      {
        id: 'first-moves', title: '첫 수 따라 하기',
        blocks: [
          { type: 'h3', text: '6×6: 1행 3열 = 6' },
          { type: 'p', text: '1행에는 3과 5가 있어서 1·2·4·6이 남아요. 1행 3열이 속한 왼쪽 위 박스에는 2와 4가 있으니 후보는 1과 6이에요. 마지막으로 3열 아래쪽(5행 3열)에 1이 있으므로 6만 남아요.' },
          { type: 'figure', node: draw(step6, '6×6 예제: 1행 3열에는 6만 남아요', 300), caption: '노란 칸: 1행과 왼쪽 위 박스. 붉은 칸: 3열의 1.' },
          { type: 'h3', text: '4×4: 3행 4열 = 3' },
          { type: 'p', text: '3행에는 1과 2가 있고, 3행 4열이 속한 오른쪽 아래 박스에는 2와 4가 있어요. 1·2·4가 막혀서 3만 남아요. 4×4에서는 이런 칸이 거의 항상 하나 이상 있어요.' },
          { type: 'figure', node: draw(step4, '4×4 예제: 3행 4열에는 3만 남아요', 220), caption: '노란 칸: 3행 4열을 막는 숫자들이 있는 칸.' },
        ],
      },
      {
        id: 'counts', title: '판은 몇 개나 있을까 (직접 센 값)',
        blocks: [
          { type: 'p', text: `**4×4**: 규칙을 지키며 채운 판을 전부 세면 **${sm.grids4}개**예요. 컴퓨터로 하나씩 만들어 셌어요.` },
          { type: 'p', text: `**6×6**: 첫 행을 1 2 3 4 5 6으로 고정하고 나머지를 채우는 방법이 **${fmt(sm.completions6)}가지**였어요. 숫자 이름을 바꾸면(예: 1↔2) 어떤 첫 행이든 이 꼴로 만들 수 있으니, 여기에 첫 행의 경우의 수 6! = 720을 곱하면 **${fmt(sm.grids6)}개**예요. 수학자들이 발표한 값과 정확히 같아요.` },
          { type: 'p', text: '9×9는 약 6.67×10²¹개라 이런 식으로 셀 수는 없고, 대칭을 이용한 정교한 계산이 필요했어요. 판이 4×4 → 6×6 → 9×9로 커질 때 경우의 수가 얼마나 폭발하는지 보여 주는 숫자예요.' },
        ],
      },
      {
        id: 'fewest', title: '4×4 퍼즐은 숫자 몇 개면 충분할까',
        blocks: [
          { type: 'p', text: `288개 판 각각에서 칸 1개, 2개, 3개 …를 고르는 모든 방법을 시험해, 그 칸의 숫자만 남겼을 때 답이 하나로 정해지는지 확인했어요. 결과는 **${sm.fewest4?.givens}개**예요. 3개 이하로는 어떤 판, 어떤 자리를 골라도 답이 둘 이상이었고, 4개로 답이 하나가 되는 경우는 모두 ${fmt(sm.fewest4?.puzzles ?? 0)}가지(판과 칸 묶음의 조합)였어요.` },
          { type: 'callout', tone: 'note', title: '왜 3개로는 안 될까', text: '숫자 3개만 주면 1~4 중 적어도 하나는 판에 아예 없어요. 빠진 숫자가 둘이면 그 둘을 맞바꾼 판도 규칙을 지키니 답이 둘이 돼요. 빠진 숫자가 하나뿐인 경우도 있지만, 컴퓨터로 확인해 보니 그때도 답이 하나로 정해지는 배치는 없었어요.' },
        ],
      },
      {
        id: 'easier', title: '6×6은 9×9보다 얼마나 쉬울까',
        lead: `6×6 최소 퍼즐 ${M.puzzles}개(단서 ${M.min}~${M.max}개, 평균 ${M.mean}개)를 9×9 최소 퍼즐 ${fmt(C.puzzles)}개와 같은 방법으로 풀어 비교했어요.`,
        blocks: [
          { type: 'table', caption: '필요했던 가장 어려운 기술까지의 누적 비율', head: ['풀린 범위', '6×6', '9×9'], rows: compareRows('ko') },
          { type: 'p', text: `6×6 퍼즐은 ${p6(M.hardest[0])}가 "후보가 하나뿐인 칸"만으로 끝났어요. 9×9에서는 ${p9(C.hardest[0])}뿐이었어요. 판이 작으면 한 칸을 막는 숫자가 금방 모여서, 칸 쪽에서 보는 기술만으로도 충분한 경우가 많아요. 아이와 함께 시작한다면 4×4로 규칙을 익히고, 6×6에서 숫자 쪽으로 찾는 법(히든 싱글)을 연습한 뒤 9×9로 넘어가는 순서를 추천해요.` },
        ],
      },
    ],
    refs: [
      { title: 'Wikipedia — Mathematics of Sudoku', url: 'https://en.wikipedia.org/wiki/Mathematics_of_Sudoku', note: '작은 판의 격자 수 (우리 계산과 비교)' },
      OUR_SCRIPTS.ko,
    ],
  },
  en: {
    meta: {
      title: 'Mini sudoku 6×6 and 4×4 — rules, examples, and the grid counts and fewest clues, counted',
      description: 'Rules and examples for 6×6 (2×3 boxes) and 4×4 (2×2 boxes) sudoku. We counted all 288 4×4 grids and 28,200,960 6×6 grids, and checked every case to show a 4×4 puzzle needs only 4 digits.',
      keywords: ['mini sudoku', '6x6 sudoku', '4x4 sudoku', 'sudoku for kids', 'easy sudoku', 'beginner sudoku', 'number of sudoku grids'],
    },
    name: 'Mini sudoku',
    title: 'Mini sudoku (6×6 and 4×4)',
    lead: 'Small boards to learn sudoku on. We measured how much easier a smaller board really is.',
    summary: '6×6 and 4×4. We counted the grids and used 500 puzzles to compare them with 9×9.',
    adds: 'Only a smaller board',
    grid: '6×6 · 4×4',
    intro: [
      'Mini sudoku keeps the rules and shrinks the board. 6×6 uses the digits 1–6 and wide 2×3 boxes; 4×4 uses 1–4 and 2×2 boxes. Everything fits in one glance, which makes them ideal for children and first-timers to get the feel of "looking at row, column and box at once".',
      'Small does not mean trivial. The 6×6 boxes are not square, so a box meets a row differently from how it meets a column: an asymmetry that 9×9 does not have.',
    ],
    rules: [
      'Write 1–6 on a 6×6 board, or 1–4 on a 4×4 board.',
      'Every row and every column holds each digit once.',
      'Every box outlined in bold (2 rows × 3 columns on 6×6, 2×2 on 4×4) holds each digit once.',
    ],
    exampleNote: 'The 6×6 example starts with 11 digits, the 4×4 one with 4. The 4×4 can be finished just by repeatedly finding a cell with one candidate left.',
    sections: [
      {
        id: 'first-moves', title: 'First moves',
        blocks: [
          { type: 'h3', text: '6×6: r1c3 = 6' },
          { type: 'p', text: 'Row 1 has 3 and 5, leaving 1, 2, 4 and 6. The top-left box, which holds r1c3, has 2 and 4, so the candidates are 1 and 6. Finally, column 3 has a 1 further down (r5c3), so only 6 remains.' },
          { type: 'figure', node: draw(step6, '6×6 example: only 6 is left for r1c3', 300), caption: 'Yellow: row 1 and the top-left box. Red: the 1 in column 3.' },
          { type: 'h3', text: '4×4: r3c4 = 3' },
          { type: 'p', text: 'Row 3 has 1 and 2, and the bottom-right box, which holds r3c4, has 2 and 4. With 1, 2 and 4 blocked, only 3 is left. On a 4×4 board there is almost always at least one such cell.' },
          { type: 'figure', node: draw(step4, '4×4 example: only 3 is left for r3c4', 220), caption: 'Yellow: the cells whose digits block r3c4.' },
        ],
      },
      {
        id: 'counts', title: 'How many boards are there (counted)',
        blocks: [
          { type: 'p', text: `**4×4**: there are **${sm.grids4}** completed boards. We generated and counted them one by one.` },
          { type: 'p', text: `**6×6**: with the first row fixed as 1 2 3 4 5 6 there are **${fmt(sm.completions6)}** ways to fill the rest. Relabelling digits (say 1↔2) turns any first row into that one, so multiplying by the 6! = 720 possible first rows gives **${fmt(sm.grids6)}** boards. That matches the value published by mathematicians exactly.` },
          { type: 'p', text: '9×9 has about 6.67×10²¹, far too many to count this way; it took a careful calculation using symmetry. The three numbers show how fast the count explodes from 4×4 to 6×6 to 9×9.' },
        ],
      },
      {
        id: 'fewest', title: 'How few digits does a 4×4 puzzle need',
        blocks: [
          { type: 'p', text: `On each of the 288 boards we tried every way to keep 1, 2, 3, … cells and checked whether those digits alone pin down the answer. The answer is **${sm.fewest4?.givens}**. With 3 or fewer, every board and every choice of cells left two or more answers; with 4 there are ${fmt(sm.fewest4?.puzzles ?? 0)} unique puzzles (board and cell-set combinations).` },
          { type: 'callout', tone: 'note', title: 'Why 3 is not enough', text: 'With only 3 digits given, at least one of 1–4 does not appear at all. If two are missing, swapping them gives a second valid board. One missing digit is also possible, but the computer check found no placement that is unique in that case either.' },
        ],
      },
      {
        id: 'easier', title: 'How much easier is 6×6 than 9×9',
        lead: `${M.puzzles} minimal 6×6 puzzles (${M.min}–${M.max} clues, mean ${M.mean}) were solved the same way as the ${fmt(C.puzzles)} minimal 9×9 puzzles.`,
        blocks: [
          { type: 'table', caption: 'Cumulative share by the hardest technique needed', head: ['Solved with', '6×6', '9×9'], rows: compareRows('en') },
          { type: 'p', text: `${p6(M.hardest[0])} of 6×6 puzzles finished with naked singles alone, against ${p9(C.hardest[0])} on 9×9. On a small board the digits that block a cell pile up quickly, so looking at cells is often enough. For children we suggest learning the rules on 4×4, practising "where can this digit go" (hidden singles) on 6×6, then moving to 9×9.` },
        ],
      },
    ],
    refs: [
      { title: 'Wikipedia — Mathematics of Sudoku', url: 'https://en.wikipedia.org/wiki/Mathematics_of_Sudoku', note: 'grid counts for small boards (compared with ours)' },
      OUR_SCRIPTS.en,
    ],
  },
};

export default mini;
