// 화살표 스도쿠 — the circle equals the sum along its arrow.
import type { LabVariant } from '../types';
import { STATS } from '../data/stats';
import { EXAMPLES } from '../data/puzzles';
import { OUR_SCRIPTS, UPDATED, at, draw, exampleWith, frag } from '../figs';

const G = STATS.variantGivens;
const arrowCount = EXAMPLES.arrow.fig.arrows?.length ?? 0;
// Three path cells in one row must differ: the circle is at least 1+2+3 = 6, each path cell at most 9−1−2 = 6.
const inRow = frag(1, 9, '. . . . . . . . .', {
  arrows: [{ circle: 0, path: [1, 2, 3] }],
  notes: [{ cell: 0, text: '6–9' }, { cell: 1, text: '1–6' }, { cell: 2, text: '1–6' }, { cell: 3, text: '1–6' }],
});
// The example's 7-arrow (circle r4c6): its three cells sit in different rows, columns and boxes, so digits may repeat.
const repeat = exampleWith('arrow', { highlight: [at(4, 6), at(5, 7), at(6, 6), at(7, 5)], placed: [{ cell: at(5, 7), digit: 3 }, { cell: at(6, 6), digit: 3 }, { cell: at(7, 5), digit: 1 }] });

const arrow: LabVariant = {
  slug: 'arrow',
  family: 'sum',
  updated: UPDATED,
  example: 'arrow',
  step: 10,
  effort: 4,
  related: ['killer', 'thermo', 'sandwich'],
  ko: {
    meta: {
      title: '화살표 스도쿠 — 규칙, 예제, 동그라미 범위 계산과 반복 숫자 함정 | 스도쿠 연구소',
      description: '동그라미 안 숫자가 화살표 위 숫자들의 합이 되는 화살표 스도쿠. 직접 만든 예제와 함께 동그라미의 최소·최대를 계산하는 법, 화살표 위에서 숫자가 반복될 수 있는 경우, 단서 데이터를 정리했어요.',
      keywords: ['화살표 스도쿠', 'arrow sudoku', '애로우 스도쿠', '스도쿠 변형'],
    },
    name: '화살표 스도쿠',
    title: '화살표 스도쿠',
    lead: '동그라미의 숫자는 화살표가 지나는 칸들의 합. 킬러의 덧셈과 서모의 범위가 만났어요.',
    summary: '동그라미 = 화살표 위 숫자의 합. 동그라미 범위와 숫자 반복을 따지는 게 핵심이에요.',
    adds: '동그라미 = 화살표 위의 합',
    grid: '9×9',
    intro: [
      '화살표 스도쿠는 판에 동그라미와, 그 동그라미에서 뻗어 나가는 화살표를 그려 둔 변형이에요. 동그라미 안의 숫자는 화살표가 지나는 칸들의 숫자를 모두 더한 값과 같아요. 동그라미도 한 칸이라 1~9 중 하나이니, 화살표 위 숫자의 합은 9를 넘을 수 없어요.',
      '킬러 스도쿠와 달리 합이 미리 적혀 있지 않아요. 대신 합을 담는 칸(동그라미)이 판 위에 있어서, 동그라미를 알면 화살표가 풀리고 화살표를 알면 동그라미가 풀려요.',
    ],
    rules: [
      '클래식 스도쿠의 규칙을 모두 지켜요.',
      '동그라미 안의 숫자는 그 동그라미에서 나온 화살표 위 칸들의 숫자 합과 같아요.',
      '화살표 위의 숫자는 같은 행·열·박스에 있지 않다면 같은 숫자가 반복될 수 있어요.',
    ],
    exampleNote: `예제에는 화살표가 ${arrowCount}개 있고 숫자 13개로 시작해요. 동그라미에 숫자가 이미 있는 화살표(4행 6열의 7, 4행 7열의 9)부터 보세요.`,
    sections: [
      {
        id: 'bounds', title: '변형만의 기술 1: 동그라미의 범위',
        blocks: [
          { type: 'p', text: '화살표 칸이 모두 같은 행(또는 열·박스)에 있으면 숫자가 모두 달라야 해요. 세 칸이면 합은 적어도 1+2+3 = **6**이니 동그라미는 6~9예요. 거꾸로 동그라미가 많아야 9이니, 화살표의 한 칸은 나머지 두 칸이 최소(1, 2)일 때도 9−3 = **6** 이하여야 해요.' },
          { type: 'figure', node: draw(inRow, '같은 행의 3칸 화살표: 동그라미 6~9, 화살표 칸 1~6', 420), caption: '화살표 칸이 길수록 동그라미는 크게, 화살표 칸은 작게 잘려요. 화살표 칸에는 7·8·9가 들어가기 어려워요.' },
          { type: 'list', items: [
            '**2칸 화살표**(같은 묶음 안): 동그라미 ≥ 1+2 = 3, 화살표 칸 ≤ 8.',
            '**3칸 화살표**(같은 묶음 안): 동그라미 ≥ 6, 화살표 칸 ≤ 6.',
            '**4칸 화살표**(같은 묶음 안): 동그라미 ≥ 10이 되어 불가능해요. 그래서 4칸짜리 화살표는 반드시 둘 이상의 묶음에 걸쳐 숫자 반복이 허용되는 모양이에요.',
          ] },
        ],
      },
      {
        id: 'repeat', title: '변형만의 기술 2: 반복 숫자를 잊지 마세요',
        blocks: [
          { type: 'p', text: '예제의 4행 6열 동그라미는 7이고, 화살표는 5행 7열 → 6행 6열 → 7행 5열로 대각선으로 내려가요. 세 칸은 행도, 열도, 박스도 모두 달라요. 그래서 7을 만드는 방법에 {1,2,4}뿐 아니라 **3+3+1**처럼 같은 숫자를 두 번 쓰는 경우도 들어가요. 실제로 이 퍼즐의 답이 그래요.' },
          { type: 'figure', node: draw(repeat, '7 화살표: 정답은 3 + 3 + 1, 숫자 3이 반복돼요'), caption: '노란 칸: 동그라미와 화살표. 파란 숫자: 정답의 일부(설명을 위해 공개). "합 7인 세 칸은 1·2·4"라고 킬러처럼 생각하면 틀려요.' },
          { type: 'callout', tone: 'warn', title: '킬러와 가장 다른 점', text: '킬러 스도쿠의 우리는 안에서 숫자가 반복되지 않지만, 화살표는 반복될 수 있어요. 화살표 칸들이 같은 행·열·박스에 있는지 먼저 확인하고, 그럴 때만 서로 다른 숫자라고 가정하세요.' },
        ],
      },
      {
        id: 'data', title: '단서 데이터',
        blocks: [
          { type: 'table', caption: `최소 퍼즐의 단서 수 (화살표 약 ${arrowCount}개, 화살표 길이 2~3칸)`, head: ['변형', '퍼즐 수', '평균', '범위'], rows: [
            ['클래식', String(G.classic.samples), String(G.classic.mean), `${G.classic.min}~${G.classic.max}`],
            ['서모', String(G.thermo.samples), String(G.thermo.mean), `${G.thermo.min}~${G.thermo.max}`],
            ['화살표', String(G.arrow.samples), String(G.arrow.mean), `${G.arrow.min}~${G.arrow.max}`],
          ] },
          { type: 'p', text: `비슷한 개수(약 9개)의 선을 그렸을 때 화살표는 서모보다 단서를 더 많이 줄였어요(평균 ${G.arrow.mean}개 대 ${G.thermo.mean}개). 크기 순서만 알려 주는 온도계보다 정확한 합을 알려 주는 화살표가 정보를 더 많이 담는다는 뜻이에요. 대신 최소 퍼즐 ${G.arrow.samples}개 중 기본 추론만으로 끝까지 풀린 퍼즐은 ${G.arrow.noGuess}개였어요. 단서를 극한까지 줄이면 여러 화살표를 함께 따지는 긴 추론이 필요해져요.` },
        ],
      },
      {
        id: 'difficulty', title: '난이도 메모',
        blocks: [
          { type: 'list', items: [
            '동그라미가 비어 있는 화살표는 범위부터 적고, 동그라미에 숫자가 있는 화살표는 조합부터 적어요.',
            '9가 들어갈 자리를 찾을 때 화살표 칸(동그라미 제외)은 거의 늘 제외할 수 있어요. 화살표가 한 칸뿐이 아니라면 그 칸에 9가 오면 합이 9를 넘으니까요.',
            '[킬러 스도쿠](/lab/sudoku/killer)의 조합 지식과 [서모 스도쿠](/lab/sudoku/thermo)의 범위 계산을 먼저 익히면 훨씬 수월해요.',
          ] },
        ],
      },
    ],
    refs: [OUR_SCRIPTS.ko],
  },
  en: {
    meta: {
      title: 'Arrow sudoku — rules, an example, circle ranges and the repeated-digit trap',
      description: 'In arrow sudoku the digit in a circle equals the sum along its arrow. With an original example: computing the circle’s minimum and maximum, when digits may repeat on an arrow, and clue data.',
      keywords: ['arrow sudoku', 'arrow sudoku rules', 'sudoku variants'],
    },
    name: 'Arrow sudoku',
    title: 'Arrow sudoku',
    lead: 'The circle equals the sum of the cells along its arrow: killer’s addition meets thermo’s ranges.',
    summary: 'Circle = sum along the arrow. Circle ranges and repeated digits are the key.',
    adds: 'Circle = sum along the arrow',
    grid: '9×9',
    intro: [
      'Arrow sudoku draws circles on the board, each with an arrow coming out of it. The digit in the circle equals the sum of the digits on the arrow’s cells. The circle is a cell too, so it is 1–9, and the arrow’s digits can never add up to more than 9.',
      'Unlike killer sudoku, the sum is not written down. Instead the cell that holds the sum (the circle) is on the board: know the circle and the arrow falls; know the arrow and the circle falls.',
    ],
    rules: [
      'All the classic rules apply.',
      'The digit in a circle equals the sum of the digits on the cells of its arrow.',
      'Digits on an arrow may repeat, as long as the repeated cells are not in the same row, column or box.',
    ],
    exampleNote: `The example has ${arrowCount} arrows and starts with 13 digits. Begin with the arrows whose circle is already filled (the 7 at r4c6 and the 9 at r4c7).`,
    sections: [
      {
        id: 'bounds', title: 'Technique 1: the circle’s range',
        blocks: [
          { type: 'p', text: 'If all of an arrow’s cells are in the same row (or column, or box), their digits must differ. With three cells the sum is at least 1+2+3 = **6**, so the circle is 6–9. Conversely, the circle is at most 9, so one arrow cell is at most 9−3 = **6** even when the other two are as small as possible (1 and 2).' },
          { type: 'figure', node: draw(inRow, 'A three-cell arrow in one row: circle 6–9, arrow cells 1–6', 420), caption: 'The longer the arrow, the higher the circle and the lower the arrow cells. 7, 8 and 9 rarely fit on an arrow.' },
          { type: 'list', items: [
            '**Two-cell arrow** (within one group): circle ≥ 1+2 = 3, arrow cells ≤ 8.',
            '**Three-cell arrow** (within one group): circle ≥ 6, arrow cells ≤ 6.',
            '**Four-cell arrow** (within one group): the circle would be ≥ 10, which is impossible. So a four-cell arrow must cross groups in a way that allows repeats.',
          ] },
        ],
      },
      {
        id: 'repeat', title: 'Technique 2: remember repeats',
        blocks: [
          { type: 'p', text: 'In the example, the circle at r4c6 is 7 and its arrow runs diagonally down through r5c7, r6c6 and r7c5. The three cells are in different rows, columns and boxes. So the ways to make 7 include not only {1,2,4} but also sums that use a digit twice, like **3+3+1**, and that is in fact this puzzle’s answer.' },
          { type: 'figure', node: draw(repeat, 'The 7 arrow: the answer is 3 + 3 + 1, with 3 repeated'), caption: 'Yellow: the circle and its arrow. Blue: part of the answer, shown to explain. Thinking "three cells summing to 7 are 1, 2, 4" like a killer cage is wrong here.' },
          { type: 'callout', tone: 'warn', title: 'The biggest difference from killer', text: 'A killer cage never repeats a digit; an arrow can. Check first whether the arrow’s cells share a row, column or box, and only then assume they differ.' },
        ],
      },
      {
        id: 'data', title: 'Clue data',
        blocks: [
          { type: 'table', caption: `Clues in minimal puzzles (about ${arrowCount} arrows of 2–3 cells)`, head: ['Variant', 'Puzzles', 'Mean', 'Range'], rows: [
            ['Classic', String(G.classic.samples), String(G.classic.mean), `${G.classic.min}–${G.classic.max}`],
            ['Thermo', String(G.thermo.samples), String(G.thermo.mean), `${G.thermo.min}–${G.thermo.max}`],
            ['Arrow', String(G.arrow.samples), String(G.arrow.mean), `${G.arrow.min}–${G.arrow.max}`],
          ] },
          { type: 'p', text: `With a similar number of lines (about nine), arrows cut more clues than thermometers (${G.arrow.mean} against ${G.thermo.mean} on average). An exact sum carries more information than an order. On the other hand only ${G.arrow.noGuess} of the ${G.arrow.samples} minimal arrow puzzles could be finished with basic deductions alone: strip the clues to the minimum and you need long reasoning that combines several arrows.` },
        ],
      },
      {
        id: 'difficulty', title: 'Difficulty notes',
        blocks: [
          { type: 'list', items: [
            'For an arrow with an empty circle, write the range first; for one with a filled circle, write the combinations first.',
            'When looking for where 9 goes, arrow cells (not circles) can almost always be ruled out: unless the arrow has a single cell, a 9 on it would push the sum past 9.',
            'Learning the combinations of [killer sudoku](/lab/sudoku/killer) and the ranges of [thermo sudoku](/lab/sudoku/thermo) first makes this much smoother.',
          ] },
        ],
      },
    ],
    refs: [OUR_SCRIPTS.en],
  },
};

export default arrow;
