// 킬러 스도쿠 — cages with sums; the exact cage-combination table and the 45 rule.
import type { LabVariant } from '../types';
import { STATS } from '../data/stats';
import { OUR_SCRIPTS, UPDATED, at, draw, exampleWith, frag } from '../figs';

const G = STATS.variantGivens.killer;
const K = STATS.killer.byCells;

/** One row per cage size: sum range, the sums with a single combination (and its digits), the busiest sums. */
const comboRows = (loc: 'ko' | 'en') => K.filter((row) => row.cells <= 7).map((row) => {
  const sums = row.sums;
  const most = Math.max(...sums.map((s) => s.combos));
  const only = sums.filter((s) => s.combos === 1).map((s) => `${s.sum} = {${('only' in s && s.only ? s.only : []).join('')}}`);
  const busiest = sums.filter((s) => s.combos === most).map((s) => s.sum).join(', ');
  return [
    loc === 'ko' ? `${row.cells}칸` : `${row.cells} cells`,
    `${sums[0].sum}~${sums[sums.length - 1].sum}`,
    only.join(' · '),
    loc === 'ko' ? `${busiest} (${most}가지)` : `${busiest} (${most} sets)`,
  ];
});

// The example: the two-cell 16 cage (r2c2, r3c2) can only be 7 + 9.
const step1 = exampleWith('killer', { highlight: [at(2, 2), at(3, 2)], notes: [{ cell: at(2, 2), text: '7 9' }, { cell: at(3, 2), text: '7 9' }], placed: [{ cell: at(4, 3), digit: 4 }, { cell: at(9, 8), digit: 8 }, { cell: at(9, 1), digit: 1 }] });
// The 45 rule on one box: cages inside add up to 38, so the cell whose cage leaves the box is 7 … (fragment).
const rule45 = frag(4, 3, '. . . . . . . . . . . .', {
  regions: [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1],
  cages: [
    { cells: [at(1, 1, 3), at(1, 2, 3), at(1, 3, 3)], sum: 15 },
    { cells: [at(2, 1, 3), at(2, 2, 3), at(2, 3, 3)], sum: 13 },
    { cells: [at(3, 1, 3), at(3, 2, 3)], sum: 10 },
    { cells: [at(3, 3, 3), at(4, 3, 3)], sum: 9 },
  ],
  highlight: [at(3, 3, 3)], highlight2: [at(4, 3, 3)], placed: [{ cell: at(3, 3, 3), digit: 7 }, { cell: at(4, 3, 3), digit: 2 }],
});

const killer: LabVariant = {
  slug: 'killer',
  family: 'sum',
  updated: UPDATED,
  example: 'killer',
  step: 9,
  effort: 4,
  related: ['sandwich', 'arrow', 'jigsaw'],
  ko: {
    meta: {
      title: '킬러 스도쿠 — 규칙, 예제, 우리 합 조합표 전체와 45 규칙 | 스도쿠 연구소',
      description: '점선 우리 안 숫자의 합이 주어지는 킬러 스도쿠. 2~7칸 우리의 모든 합과 조합 수를 직접 계산한 표, 조합이 하나뿐인 "확정 우리", 45 규칙을 예제와 함께 설명하고 숫자 없이도 풀리는 비율을 셌어요.',
      keywords: ['킬러 스도쿠', '킬러 스도쿠 조합표', '킬러 스도쿠 푸는 법', 'killer sudoku', 'killer sudoku combinations', '45 규칙', '스도쿠 변형'],
    },
    name: '킬러 스도쿠',
    title: '킬러 스도쿠',
    lead: '숫자 대신 합이 주어져요. 조합표를 머리에 넣는 순간 다른 퍼즐이 돼요.',
    summary: '점선 우리 안 숫자의 합만 알려 줘요. 우리 조합표와 45 규칙이 핵심이에요.',
    adds: '점선 우리의 합',
    grid: '9×9',
    intro: [
      '킬러 스도쿠는 판을 점선으로 된 "우리(cage)"로 나누고, 우리마다 안에 든 숫자의 합만 적어 둔 변형이에요. 클래식 규칙은 그대로이고, 우리 안에서는 같은 숫자가 두 번 나올 수 없어요. 처음 주어지는 숫자가 거의 없거나 아예 없는 경우가 많아요.',
      '풀이는 스도쿠의 논리와 덧셈이 섞여요. "두 칸에 16이면 7과 9뿐" 같은 조합 지식과, "행·열·박스의 합은 언제나 45"라는 사실을 이용해 우리가 묶음 밖으로 삐져나간 칸을 계산하는 기술이 핵심이에요.',
    ],
    rules: [
      '클래식 스도쿠의 규칙을 모두 지켜요.',
      '점선으로 둘러싼 각 우리의 왼쪽 위 숫자는 그 우리 안 숫자들의 합이에요.',
      '한 우리 안에는 같은 숫자가 두 번 들어갈 수 없어요.',
    ],
    exampleNote: `예제는 숫자 4개로 시작해요(한 칸짜리 4 우리도 사실상 주어진 숫자예요). 무작위로 만든 최소 킬러 퍼즐 ${G.samples}개 중 ${G.zero}개는 숫자가 하나도 필요 없었어요.`,
    sections: [
      {
        id: 'first-moves', title: '첫 수들: 확정 우리와 쉬운 뺄셈',
        blocks: [
          { type: 'p', text: '먼저 계산만으로 끝나는 곳부터 봐요. 4행 3열은 혼자 있는 4 우리라 **4**예요. 9행 8·9열의 10 우리는 9행 9열이 2이니 9행 8열이 **8**, 8·9행 1열의 8 우리는 8행 1열이 7이니 9행 1열이 **1**이에요.' },
          { type: 'p', text: '2·3행 2열의 16 우리는 두 칸의 합이 16이에요. 서로 다른 두 숫자로 16을 만드는 방법은 **7 + 9** 하나뿐이니, 두 칸은 7과 9를 나눠 가져요. 어느 쪽이 7인지는 아직 몰라도, 2열의 나머지 칸과 왼쪽 위 박스의 다른 칸에서 7과 9를 지울 수 있어요.' },
          { type: 'figure', node: draw(step1, '16 우리(2·3행 2열)는 7과 9뿐'), caption: '노란 칸: 16 우리. 작은 글씨: 후보. 파란 숫자: 뺄셈으로 정한 세 칸.' },
        ],
      },
      {
        id: 'combinations', title: '우리 조합표 (직접 계산)',
        lead: '서로 다른 숫자 1~9로 각 합을 만드는 방법을 전부 셌어요. 조합이 하나뿐인 합은 보이는 즉시 숫자가 정해지는 "확정 우리"예요.',
        blocks: [
          { type: 'table', caption: '우리 크기별 가능한 합, 조합이 하나뿐인 합, 조합이 가장 많은 합 (scripts/sudoku-lab/stats.ts, 전수 계산)', head: ['우리 크기', '가능한 합', '조합이 하나뿐인 합', '조합이 가장 많은 합'], rows: comboRows('ko') },
          { type: 'p', text: '규칙이 보여요. 어떤 크기든 **가장 작은 두 합과 가장 큰 두 합**은 조합이 하나뿐이에요. 가운데 합일수록 조합이 많아 정보가 적어요. 또 표가 대칭이에요. 모든 숫자 d를 10−d로 바꾸면 k칸 우리의 합 s는 10k−s가 되니, 예를 들어 3칸 6과 3칸 24는 조합 수가 같아요. 그리고 9칸 전체의 합이 45이므로 k칸 합 s와 (9−k)칸 합 45−s도 조합 수가 같아요(빠진 숫자들의 조합이니까요).' },
          { type: 'callout', tone: 'tip', title: '외워 두면 좋은 확정 우리', text: '2칸: 3={1,2}, 4={1,3}, 16={7,9}, 17={8,9}. 3칸: 6={1,2,3}, 7={1,2,4}, 23={6,8,9}, 24={7,8,9}. 4칸: 10={1,2,3,4}, 11={1,2,3,5}, 29={5,7,8,9}, 30={6,7,8,9}. 여덟 칸짜리 우리는 45에서 합을 빼면 빠진 숫자 하나가 바로 나와요.' },
        ],
      },
      {
        id: 'rule45', title: '변형만의 기술: 45 규칙',
        blocks: [
          { type: 'p', text: '행·열·박스의 숫자 합은 1+2+…+9 = **45**로 늘 같아요. 그래서 한 박스 안에 완전히 들어 있는 우리들의 합을 더하고 45에서 빼면, 박스에 남은 칸들의 합이 나와요. 남은 칸이 하나라면 그 칸의 숫자가 바로 정해져요.' },
          { type: 'figure', node: draw(rule45, '45 규칙: 박스 안의 우리 합 15+13+10 = 38, 남은 한 칸은 7', 220), caption: '위 3×3이 박스예요. 박스 안에 완전히 든 우리의 합은 15+13+10 = 38. 남은 칸(노란 칸)은 45−38 = 7. 그 칸이 속한 9 우리의 나머지 칸(붉은 칸)은 9−7 = 2.' },
          { type: 'p', text: '이 계산은 행 여러 줄, 박스 여러 개를 묶어서도 할 수 있어요(두 줄이면 90, 세 줄이면 135). 묶음 밖으로 나간 칸이 있으면 "안의 합 − 45의 배수 = 나간 칸의 합"이 되고, 한 칸만 나갔다면 그 칸이 정해져요. [직소 스도쿠](/lab/sudoku/jigsaw)의 남는 칸의 법칙과 같은 생각이에요.' },
        ],
      },
      {
        id: 'data', title: '숫자 없이도 풀릴까',
        blocks: [
          { type: 'p', text: `무작위 완성 격자를 우리로 나눠(우리 크기 1~5칸) 최소 퍼즐 ${G.samples}개를 만들었어요. 남은 숫자는 평균 **${G.mean}개**(${G.min}~${G.max}개)였고, **${G.zero}개는 숫자가 하나도 없이** 우리 합만으로 답이 하나였어요. 클래식 최소 퍼즐이 숫자를 평균 ${STATS.variantGivens.classic.mean}개 남기는 것과 비교하면, 우리 합이 정보의 대부분을 실어 나르는 셈이에요.` },
          { type: 'p', text: '숫자가 필요한 경우는, 몇 칸의 숫자를 맞바꿔도 모든 우리의 합과 행·열·박스 규칙이 그대로 지켜지는 "맞바꿈"이 남을 때예요. 우리 합으로는 그 둘을 구별할 수 없으니, 그 칸들 중 하나에 숫자를 줘야 답이 하나가 돼요.' },
        ],
      },
      {
        id: 'history', title: '유래',
        blocks: [
          { type: 'p', text: '킬러 스도쿠는 일본에서 "합계 넘버 플레이스(sum number place)"를 줄인 이름으로 1990년대 중반에 이미 알려진 변형이었어요. 일본 밖에서는 2005년 영국 더 타임스에 실리면서 "킬러"라는 이름으로 퍼졌어요. 당시 우리 안에 같은 숫자가 올 수 없다는 규칙이 명시되지 않아 혼란이 있었는데, 일본의 관례대로 지금은 반복을 허용하지 않는 것이 표준이에요.' },
        ],
      },
    ],
    refs: [
      { title: 'Wikipedia — Killer sudoku', url: 'https://en.wikipedia.org/wiki/Killer_sudoku', note: '일본의 sum number place, 2005년 더 타임스, 우리 안 반복 금지 관례' },
      OUR_SCRIPTS.ko,
    ],
  },
  en: {
    meta: {
      title: 'Killer sudoku — rules, an example, the full cage combination table and the 45 rule',
      description: 'Killer sudoku gives only the sums of dotted cages. Every sum and combination count for cages of 2–7 cells, computed exactly; the single-combination "magic" cages; the 45 rule with our example; and how often no digits are needed at all.',
      keywords: ['killer sudoku', 'killer sudoku combinations', 'killer sudoku cage table', 'how to solve killer sudoku', '45 rule', 'sudoku variants'],
    },
    name: 'Killer sudoku',
    title: 'Killer sudoku',
    lead: 'Sums instead of digits. Once the combination table is in your head, it becomes a different puzzle.',
    summary: 'Only the sums of dotted cages are given. The cage table and the 45 rule are the keys.',
    adds: 'Sums of dotted cages',
    grid: '9×9',
    intro: [
      'Killer sudoku divides the board into dotted "cages" and writes only the sum of the digits inside each. The classic rules still apply, and a digit cannot repeat inside a cage. Often few or no digits are given at the start.',
      'Solving mixes sudoku logic with arithmetic: knowing combinations ("16 in two cells is only 7 and 9") and using the fact that every row, column and box adds up to 45 to calculate cells where cages stick out of a group.',
    ],
    rules: [
      'All the classic rules apply.',
      'The small number in the top-left of each dotted cage is the sum of the digits in that cage.',
      'A digit cannot appear twice in one cage.',
    ],
    exampleNote: `The example starts with 4 digits (the single-cell 4 cage is a given in all but name). Of ${G.samples} random minimal killer puzzles, ${G.zero} needed no digits at all.`,
    sections: [
      {
        id: 'first-moves', title: 'First moves: magic cages and easy subtraction',
        blocks: [
          { type: 'p', text: 'Start with what arithmetic alone settles. r4c3 is a one-cell cage of 4, so it is **4**. The 10 cage in r9c8–r9c9 has r9c9 = 2, so r9c8 = **8**; the 8 cage in r8c1–r9c1 has r8c1 = 7, so r9c1 = **1**.' },
          { type: 'p', text: 'The 16 cage in r2c2–r3c2 adds two cells to 16. The only way to make 16 from two different digits is **7 + 9**, so the two cells share 7 and 9. Which is which is not known yet, but 7 and 9 can already be removed from the rest of column 2 and of the top-left box.' },
          { type: 'figure', node: draw(step1, 'The 16 cage in r2c2–r3c2 is 7 and 9'), caption: 'Yellow: the 16 cage. Small digits: candidates. Blue: three cells settled by subtraction.' },
        ],
      },
      {
        id: 'combinations', title: 'The cage combination table (computed)',
        lead: 'We counted every way to make each sum from different digits 1–9. A sum with a single combination is a "magic cage": its digits are known on sight.',
        blocks: [
          { type: 'table', caption: 'Possible sums per cage size, sums with one combination, and the sums with the most (scripts/sudoku-lab/stats.ts, exhaustive)', head: ['Cage size', 'Possible sums', 'Sums with one combination', 'Sums with the most'], rows: comboRows('en') },
          { type: 'p', text: 'A pattern shows: for every size, **the two smallest and the two largest sums** have a single combination. The closer to the middle, the more combinations and the less information. The table is also symmetric. Replacing every digit d with 10−d turns a k-cell sum s into 10k−s, so a 3-cell 6 and a 3-cell 24 have the same count. And since all nine digits add to 45, a k-cell sum s and a (9−k)-cell sum 45−s have the same count (they are the missing digits).' },
          { type: 'callout', tone: 'tip', title: 'Magic cages worth memorising', text: '2 cells: 3={1,2}, 4={1,3}, 16={7,9}, 17={8,9}. 3 cells: 6={1,2,3}, 7={1,2,4}, 23={6,8,9}, 24={7,8,9}. 4 cells: 10={1,2,3,4}, 11={1,2,3,5}, 29={5,7,8,9}, 30={6,7,8,9}. For an eight-cell cage, 45 minus the sum is the one missing digit.' },
        ],
      },
      {
        id: 'rule45', title: 'The variant’s own technique: the 45 rule',
        blocks: [
          { type: 'p', text: 'Every row, column and box adds up to 1+2+…+9 = **45**. So add the cages that lie entirely inside a box, subtract from 45, and you have the sum of the box’s remaining cells. If one cell remains, its digit is known.' },
          { type: 'figure', node: draw(rule45, '45 rule: cages inside the box add to 15+13+10 = 38, so the last cell is 7', 220), caption: 'The top 3×3 is a box. Cages entirely inside it add up to 15+13+10 = 38. The remaining cell (yellow) is 45−38 = 7, and the other cell of its 9 cage (red) is 9−7 = 2.' },
          { type: 'p', text: 'It works for several rows or boxes together too (two lines make 90, three make 135). If some cells stick out, "sum inside − multiple of 45 = sum of the cells outside", and if only one cell sticks out it is settled. It is the same idea as the law of leftovers in [jigsaw sudoku](/lab/sudoku/jigsaw).' },
        ],
      },
      {
        id: 'data', title: 'Can it be solved without digits',
        blocks: [
          { type: 'p', text: `We split random completed grids into cages of 1–5 cells and reduced ${G.samples} puzzles to minimal ones. They kept **${G.mean} digits** on average (${G.min}–${G.max}), and **${G.zero} had a unique answer from the cage sums alone, with no digits**. Minimal classic puzzles keep ${STATS.variantGivens.classic.mean} on average; the cage sums carry most of the information.` },
          { type: 'p', text: 'A digit is needed when some cells could swap their digits while every cage sum and every row, column and box rule still holds. The sums cannot tell the two fillings apart, so one of those cells has to be given.' },
        ],
      },
      {
        id: 'history', title: 'Origin',
        blocks: [
          { type: 'p', text: 'Killer sudoku was already an established variant in Japan by the mid-1990s, under a name shortened from "sum number place". Outside Japan it spread from 2005, when The Times in the UK printed it as "Killer". The Times did not state that digits cannot repeat in a cage, which caused confusion; following the Japanese convention, no repeats is now the standard.' },
        ],
      },
    ],
    refs: [
      { title: 'Wikipedia — Killer sudoku', url: 'https://en.wikipedia.org/wiki/Killer_sudoku', note: 'sum number place in Japan, The Times 2005, the no-repeat convention' },
      OUR_SCRIPTS.en,
    ],
  },
};

export default killer;
