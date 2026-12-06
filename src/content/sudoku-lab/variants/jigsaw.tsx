// 직소 스도쿠 (불규칙 스도쿠) — irregular regions and the law of leftovers.
import type { LabVariant } from '../types';
import { STATS } from '../data/stats';
import { OUR_SCRIPTS, UPDATED, at, draw, exampleWith } from '../figs';
import type { GridFig } from '../types';

const G = STATS.variantGivens;
const ROW4 = Array.from({ length: 9 }, (_, c) => at(4, c + 1));
const step = exampleWith('jigsaw', { highlight: ROW4, highlight2: [at(3, 1), at(5, 9), at(6, 6)], placed: [{ cell: at(4, 2), digit: 9 }] });

// Law of leftovers on a 4×9 strip: region A is box 1 without r3c1, plus r4c2. r3c1 belongs to a region below.
const R = [
  0, 0, 0, 1, 1, 1, 2, 2, 2,
  0, 0, 0, 1, 1, 1, 2, 2, 2,
  3, 0, 0, 1, 1, 1, 2, 2, 2,
  3, 0, 4, 5, 5, 5, 6, 6, 6,
];
const leftovers: GridFig = {
  rows: 4, cols: 9, regions: R, givens: '.'.repeat(27) + '.7' + '.'.repeat(7),
  highlight: [at(3, 1)], highlight2: [at(4, 2)], placed: [{ cell: at(3, 1), digit: 7 }],
  notes: [{ cell: at(1, 2), text: 'A' }, { cell: at(1, 5), text: 'B' }, { cell: at(1, 8), text: 'C' }],
};

const jigsaw: LabVariant = {
  slug: 'jigsaw',
  family: 'region',
  updated: UPDATED,
  example: 'jigsaw',
  step: 6,
  effort: 3,
  related: ['windoku', 'killer', 'classic'],
  ko: {
    meta: {
      title: '직소 스도쿠(불규칙 스도쿠) — 규칙, 예제, "남는 칸의 법칙" | 스도쿠 연구소',
      description: '박스 대신 구불구불한 영역 9개를 쓰는 직소 스도쿠. 직접 만든 예제와 첫 수, 영역이 줄을 넘나들 때 쓰는 "남는 칸의 법칙"을 그림과 증명으로 설명하고 단서 데이터를 정리했어요.',
      keywords: ['직소 스도쿠', '불규칙 스도쿠', 'jigsaw sudoku', 'irregular sudoku', '남는 칸의 법칙', 'law of leftovers', '스도쿠 변형'],
    },
    name: '직소 스도쿠',
    title: '직소 스도쿠 (불규칙 스도쿠)',
    lead: '3×3 박스를 조각 퍼즐 모양으로 바꿨어요. 박스가 줄을 넘나들면 새로운 계산이 생겨요.',
    summary: '박스 대신 모양이 제각각인 9칸 영역 9개. "남는 칸의 법칙"이 핵심 기술이에요.',
    adds: '박스 대신 불규칙한 영역',
    grid: '9×9',
    intro: [
      '직소 스도쿠는 3×3 박스 대신 칸 9개짜리 불규칙한 영역 9개로 판을 나눈 변형이에요. 행과 열의 규칙은 그대로이고, 굵은 선으로 둘러싸인 영역마다 1~9가 한 번씩 들어가요. 영역이 조각 퍼즐(jigsaw)처럼 생겨서 이런 이름이 붙었어요.',
      '박스가 반듯하지 않다는 것만으로 풀이 감각이 꽤 달라져요. 클래식에서는 박스가 정확히 세 행에 걸쳐 있었지만, 직소에서는 영역이 두 줄, 네 줄에 걸치기도 해요. 그 "삐져나온 칸"을 다루는 법이 이 변형의 핵심이에요.',
    ],
    rules: [
      '각 행과 각 열에 1~9가 한 번씩 들어가요.',
      '굵은 선으로 나뉜 불규칙한 영역(칸 9개씩, 9개)에도 1~9가 한 번씩 들어가요.',
      '3×3 박스 규칙은 없어요.',
    ],
    exampleNote: '예제는 숫자 19개로 시작해요. 영역의 경계를 손가락으로 한 번 따라가 보고 시작하면 실수가 줄어요.',
    sections: [
      {
        id: 'first-move', title: '첫 수: 4행의 9',
        blocks: [
          { type: 'p', text: '4행에는 3·8·1·5가 있어서 2·4·6·7·9가 빠져 있어요. 9가 들어갈 자리를 보면, 4행 1열은 같은 영역의 3행 1열에 9가 있어서 안 되고, 4행 6열은 6열에 9(6행 6열)가 있어서, 4행 8열과 9열은 오른쪽 영역에 9(5행 9열)가 있어서 안 돼요. 남는 곳은 **4행 2열**이에요.' },
          { type: 'figure', node: draw(step, '4행에서 9는 4행 2열에만 들어가요'), caption: '노란 칸: 4행. 붉은 칸: 자리를 막는 9들. 영역 모양을 따라가며 확인해 보세요.' },
        ],
      },
      {
        id: 'leftovers', title: '변형만의 기술: 남는 칸의 법칙',
        lead: '영역이 행 경계를 넘나들 때 쓰는 계산이에요. 영어로는 law of leftovers라고 불러요.',
        blocks: [
          { type: 'p', text: '1~3행 전체를 생각해 봐요. 세 행에는 숫자마다 정확히 세 번씩 들어가요. 그림에서 영역 B와 C는 1~3행 안에 완전히 들어 있으니 각각 1~9를 한 번씩 가져가요. 그러면 1~3행의 나머지 칸 9개, 즉 **영역 A 중 1~3행에 있는 8칸과 3행 1열**이 1~9를 한 번씩 가져야 해요.' },
          { type: 'p', text: '한편 영역 A 전체(1~3행의 8칸 + 4행 2열)도 1~9를 한 번씩 가져요. 두 묶음은 8칸을 공유하고 한 칸씩만 달라요. 그래서 **3행 1열(안으로 들어온 칸)과 4행 2열(밖으로 나간 칸)의 숫자는 같아요.** 4행 2열이 7이면 3행 1열도 7이에요.' },
          { type: 'figure', node: draw(leftovers, '남는 칸의 법칙: 3행 1열과 4행 2열은 같은 숫자', 420), caption: '노란 칸: 1~3행 안으로 들어온 다른 영역의 칸. 붉은 칸: 영역 A에서 4행으로 나간 칸. 둘의 숫자는 같아요.' },
          { type: 'p', text: '일반적으로, 여러 줄을 묶었을 때 그 안으로 들어온 칸들의 숫자 모음과 밖으로 나간 칸들의 숫자 모음은 같아요(칸 수가 같을 때). 들어온 칸과 나간 칸이 하나씩이면 바로 같은 숫자가 되고, 둘 이상이면 후보를 서로 맞춰 줄일 수 있어요. 열에도 똑같이 쓸 수 있어요.' },
        ],
      },
      {
        id: 'data', title: '단서 데이터',
        blocks: [
          { type: 'table', caption: '최소 퍼즐의 단서 수', head: ['변형', '퍼즐 수', '평균', '범위'], rows: [
            ['클래식', String(G.classic.samples), String(G.classic.mean), `${G.classic.min}~${G.classic.max}`],
            ['직소', String(G.jigsaw.samples), String(G.jigsaw.mean), `${G.jigsaw.min}~${G.jigsaw.max}`],
          ] },
          { type: 'p', text: `묶음의 개수는 27개로 클래식과 같은데도, 직소의 최소 퍼즐은 단서가 평균 ${G.jigsaw.mean}개로 클래식(${G.classic.mean}개)보다 적었어요. 반듯한 박스에서는 행 세 개와 박스 세 개가 같은 칸들을 공유해서 정보가 겹치지만, 불규칙한 영역은 행·열과 덜 겹쳐서 같은 개수의 묶음이 더 많은 정보를 주는 것으로 보여요.` },
          { type: 'callout', tone: 'note', title: '아무 모양이나 되지는 않아요', text: '영역 모양을 무작위로 바꾸다 보면 어떤 숫자로도 채울 수 없는 판이 생겨요. 영역 하나가 한 줄에 몰려 있거나, 몇 개의 영역이 서로 엉켜 특정 숫자가 들어갈 곳이 모자라는 경우예요. 그래서 이 페이지의 예제도 영역을 만든 뒤 먼저 "채울 수 있는 판인지"를 확인하고 퍼즐을 만들었어요.' },
        ],
      },
      {
        id: 'difficulty', title: '난이도 메모',
        blocks: [
          { type: 'list', items: [
            '가장 흔한 실수는 영역 경계를 잘못 읽는 거예요. 같은 영역의 칸을 확인할 때는 굵은 선을 따라가며 세어 보세요.',
            '초반에는 행·열 단위로 찾는 게 쉽고, 남는 칸의 법칙은 막혔을 때 꺼내는 기술이에요. 판 가장자리 쪽 영역에서 들어온 칸과 나간 칸이 하나씩인 곳이 자주 있어요.',
            '[킬러 스도쿠](/lab/sudoku/killer)의 "45 규칙"과 사고방식이 같아요. 직소에서 이 감각을 익히면 킬러가 훨씬 쉬워져요.',
          ] },
        ],
      },
    ],
    refs: [OUR_SCRIPTS.ko],
  },
  en: {
    meta: {
      title: 'Jigsaw sudoku (irregular sudoku) — rules, an example and the law of leftovers',
      description: 'Jigsaw sudoku replaces the boxes with nine irregular regions. An original example and its first move, the law of leftovers explained with a diagram and a proof, and clue data.',
      keywords: ['jigsaw sudoku', 'irregular sudoku', 'law of leftovers', 'nonomino', 'sudoku variants'],
    },
    name: 'Jigsaw sudoku',
    title: 'Jigsaw sudoku (irregular sudoku)',
    lead: 'The 3×3 boxes become jigsaw pieces. When a region crosses lines, a new kind of reasoning appears.',
    summary: 'Nine irregular nine-cell regions instead of boxes. The law of leftovers is the key technique.',
    adds: 'Irregular regions instead of boxes',
    grid: '9×9',
    intro: [
      'Jigsaw sudoku divides the board into nine irregular regions of nine cells instead of 3×3 boxes. Rows and columns work as usual, and each region outlined in bold holds 1–9 once. The regions look like jigsaw pieces, hence the name.',
      'Crooked boxes are enough to change how solving feels. A classic box spans exactly three rows; a jigsaw region may span two or four. How to handle the cells that "stick out" is the heart of this variant.',
    ],
    rules: [
      'Each row and each column holds 1–9 once.',
      'Each irregular region outlined in bold (nine regions of nine cells) holds 1–9 once.',
      'There is no 3×3 box rule.',
    ],
    exampleNote: 'The example starts with 19 digits. Trace the region borders once with a finger before you start; it prevents most mistakes.',
    sections: [
      {
        id: 'first-move', title: 'First move: the 9 of row 4',
        blocks: [
          { type: 'p', text: 'Row 4 has 3, 8, 1 and 5, so it is missing 2, 4, 6, 7 and 9. For the 9: r4c1 is out because its region has a 9 at r3c1; r4c6 because column 6 has a 9 (r6c6); r4c8 and r4c9 because the region on the right has a 9 (r5c9). That leaves **r4c2**.' },
          { type: 'figure', node: draw(step, 'In row 4, 9 can only go in r4c2'), caption: 'Yellow: row 4. Red: the 9s that block it. Follow the region shapes to check.' },
        ],
      },
      {
        id: 'leftovers', title: 'The variant’s own technique: the law of leftovers',
        lead: 'A calculation for regions that cross row (or column) boundaries.',
        blocks: [
          { type: 'p', text: 'Take rows 1–3 as a whole. They hold every digit exactly three times. In the picture, regions B and C lie entirely inside rows 1–3, so each takes 1–9 once. The remaining nine cells of rows 1–3, namely **region A’s eight cells in rows 1–3 plus r3c1**, must therefore hold 1–9 once.' },
          { type: 'p', text: 'Region A as a whole (its eight cells in rows 1–3 plus r4c2) also holds 1–9 once. The two sets share eight cells and differ in one each. So **r3c1 (the cell that comes in) and r4c2 (the cell that goes out) hold the same digit.** If r4c2 is 7, r3c1 is 7.' },
          { type: 'figure', node: draw(leftovers, 'Law of leftovers: r3c1 and r4c2 hold the same digit', 420), caption: 'Yellow: a cell of another region inside rows 1–3. Red: region A’s cell that sticks out into row 4. They hold the same digit.' },
          { type: 'p', text: 'In general, when you take several whole lines, the digits of the cells that come in equal the digits of the cells that go out (as a set, when the counts match). With one in and one out they are simply equal; with more, you can match their candidates against each other. It works for columns too.' },
        ],
      },
      {
        id: 'data', title: 'Clue data',
        blocks: [
          { type: 'table', caption: 'Clues in minimal puzzles', head: ['Variant', 'Puzzles', 'Mean', 'Range'], rows: [
            ['Classic', String(G.classic.samples), String(G.classic.mean), `${G.classic.min}–${G.classic.max}`],
            ['Jigsaw', String(G.jigsaw.samples), String(G.jigsaw.mean), `${G.jigsaw.min}–${G.jigsaw.max}`],
          ] },
          { type: 'p', text: `With the same 27 groups as classic, minimal jigsaw puzzles kept only ${G.jigsaw.mean} clues on average against ${G.classic.mean}. Straight boxes share their cells with three rows, so their information overlaps; irregular regions overlap less with the lines, so the same number of groups seems to carry more information.` },
          { type: 'callout', tone: 'note', title: 'Not every shape works', text: 'Reshape regions at random and some boards cannot be filled with any digits: a region crowded into one line, or regions tangled so that some digit runs out of places. That is why the example here was made by first checking that the region layout can be filled at all, and only then building the puzzle.' },
        ],
      },
      {
        id: 'difficulty', title: 'Difficulty notes',
        blocks: [
          { type: 'list', items: [
            'The most common mistake is misreading a region border. When checking a region, count its cells along the bold lines.',
            'Early on, rows and columns are the easiest way in; the law of leftovers is what you reach for when stuck. Regions near the edge often have exactly one cell in and one cell out.',
            'It is the same way of thinking as the "45 rule" of [killer sudoku](/lab/sudoku/killer). Learn it here and killer becomes much easier.',
          ] },
        ],
      },
    ],
    refs: [OUR_SCRIPTS.en],
  },
};

export default jigsaw;
