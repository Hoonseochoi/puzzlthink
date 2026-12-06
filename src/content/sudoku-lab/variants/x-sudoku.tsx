// X 스도쿠 (대각선 스도쿠) — two extra groups on the long diagonals.
import type { LabVariant } from '../types';
import { STATS } from '../data/stats';
import { OUR_SCRIPTS, UPDATED, at, draw, exampleWith, frag } from '../figs';

const G = STATS.variantGivens;
const ANTI = Array.from({ length: 9 }, (_, k) => at(k + 1, 9 - k));
const step = exampleWith('x', { highlight: ANTI, highlight2: [at(7, 6), at(6, 2), at(9, 3)], placed: [{ cell: at(2, 8), digit: 9 }] });
// Box 1 pointing along the main diagonal: 4 can only be on the diagonal inside box 1.
const pointing = frag(9, 9, `
  . 1 2 . . . . . .
  3 . 5 . . . . . .
  6 7 . . . . . . .
  . . . . . . . . .
  . . . . . . . . .
  . . . . . . . . .
  . . . . . . . . .
  . . . . . . . . .
  . . . . . . . . .`, { diagonals: true, highlight: [at(1, 1), at(2, 2), at(3, 3)], highlight2: [at(4, 4), at(5, 5), at(6, 6), at(7, 7), at(8, 8), at(9, 9)], notes: [{ cell: at(1, 1), text: '4 8 9' }, { cell: at(2, 2), text: '4 8 9' }, { cell: at(3, 3), text: '4 8 9' }] });

const xSudoku: LabVariant = {
  slug: 'x-sudoku',
  family: 'region',
  updated: UPDATED,
  example: 'x',
  step: 3,
  effort: 2,
  related: ['windoku', 'classic', 'samurai'],
  ko: {
    meta: {
      title: 'X 스도쿠(대각선 스도쿠) — 규칙, 예제, 대각선을 쓰는 풀이 기술 | 스도쿠 연구소',
      description: '두 대각선에도 1~9가 한 번씩 들어가는 X 스도쿠. 직접 만든 예제와 첫 수, 대각선과 박스가 만나는 곳에서 후보를 지우는 기술, 그리고 대각선 두 줄이 필요한 단서 수를 얼마나 줄이는지 데이터로 정리했어요.',
      keywords: ['X 스도쿠', '대각선 스도쿠', '스도쿠 X', 'diagonal sudoku', '스도쿠 변형', '스도쿠 종류'],
    },
    name: 'X 스도쿠',
    title: 'X 스도쿠 (대각선 스도쿠)',
    lead: '대각선 두 줄에도 1~9가 한 번씩. 가장 가벼운 변형이지만 단서 수는 눈에 띄게 줄어요.',
    summary: '두 대각선이 새 묶음이 돼요. 가운데 칸은 무려 다섯 묶음에 속해요.',
    adds: '두 대각선에도 1~9',
    grid: '9×9',
    intro: [
      'X 스도쿠는 클래식 규칙에 "왼쪽 위에서 오른쪽 아래로, 오른쪽 위에서 왼쪽 아래로 이어지는 두 대각선에도 1~9가 한 번씩"을 더한 변형이에요. 판 위에 그려진 X자 때문에 이런 이름이 붙었어요.',
      '새 기호를 외울 필요가 없어서 처음 해 보는 변형으로 좋아요. 그렇다고 같은 퍼즐은 아니에요. 대각선 위의 칸 17개는 묶음 네 개에 속하고, 한가운데 칸은 행·열·박스·두 대각선까지 다섯 묶음에 동시에 속해요. 정보가 몰리는 곳이 생기는 거예요.',
    ],
    rules: [
      '클래식 스도쿠의 규칙(행·열·3×3 박스에 1~9 한 번씩)을 모두 지켜요.',
      '두 긴 대각선 각각에도 1~9가 한 번씩 들어가요.',
    ],
    exampleNote: '예제는 숫자 19개로 시작해요. 첫 수는 대각선에서 나와요. 아래 따라 하기를 보세요.',
    sections: [
      {
        id: 'first-move', title: '첫 수: 대각선에서 9 찾기',
        blocks: [
          { type: 'p', text: '오른쪽 위에서 왼쪽 아래로 가는 대각선(1행 9열 → 9행 1열)에 9가 아직 없어요. 이 대각선의 빈칸을 하나씩 보면, 4행 6열은 6열에 9(7행 6열)가 있어서, 7행 3열은 7행에 9가 있어서, 8행 2열은 2열에 9(6행 2열)가 있어서, 9행 1열은 9행에 9(9행 3열)가 있어서 안 돼요. 남는 자리는 **2행 8열** 하나예요.' },
          { type: 'figure', node: draw(step, '대각선에서 9가 갈 수 있는 자리는 2행 8열뿐'), caption: '노란 칸: 오른쪽 위–왼쪽 아래 대각선. 붉은 칸: 자리를 막는 9들.' },
          { type: 'p', text: '클래식에서 쓰던 "자리가 하나뿐인 숫자" 기술을 대각선이라는 새 묶음에 그대로 쓴 것뿐이에요. X 스도쿠를 풀 때는 매번 행·열·박스에 더해 **대각선도 묶음 목록에 넣고** 훑는 습관이 핵심이에요.' },
        ],
      },
      {
        id: 'technique', title: '변형만의 기술: 박스와 대각선의 교차',
        blocks: [
          { type: 'p', text: '대각선은 박스 세 개를 지나가요(주대각선은 왼쪽 위·가운데·오른쪽 아래 박스). 어떤 박스 안에서 숫자가 대각선 위의 칸에만 들어갈 수 있다면, 그 숫자는 대각선의 나머지 칸에는 올 수 없어요. 클래식의 "박스-줄 지우기"를 대각선에 적용한 거예요.' },
          { type: 'figure', node: draw(pointing, '왼쪽 위 박스에서 4는 대각선 위 칸에만 올 수 있어요'), caption: '왼쪽 위 박스의 빈칸은 대각선 위 세 칸뿐이에요(노란 칸). 박스에 없는 4·8·9가 이 세 칸에 들어가야 하니, 대각선의 나머지 칸(붉은 칸)에는 4·8·9가 올 수 없어요.' },
          { type: 'callout', tone: 'tip', title: '가운데 칸을 먼저', text: '한가운데 칸(5행 5열)은 다섯 묶음에 속해서 후보가 가장 빨리 줄어요. 막히면 가운데 칸과 대각선이 지나는 박스 1·3·5·7·9를 다시 보세요.' },
        ],
      },
      {
        id: 'data', title: '대각선 두 줄은 단서 몇 개의 가치가 있을까',
        blocks: [
          { type: 'table', caption: '무작위 퍼즐에서 단서를 더 못 지울 때까지 지운 "최소 퍼즐"의 단서 수', head: ['변형', '퍼즐 수', '평균', '범위'], rows: [
            ['클래식', String(G.classic.samples), String(G.classic.mean), `${G.classic.min}~${G.classic.max}`],
            ['X 스도쿠', String(G.x.samples), String(G.x.mean), `${G.x.min}~${G.x.max}`],
          ] },
          { type: 'p', text: `대각선 두 줄(칸 17개)을 더하자 최소 퍼즐의 단서가 평균 ${G.classic.mean}개에서 ${G.x.mean}개로 약 ${Math.round(G.classic.mean - G.x.mean)}개 줄었어요. 규칙 하나가 주어진 숫자 몇 개를 대신하는 셈이에요. 그래서 X 스도쿠는 클래식보다 숫자가 적게 주어진 채로 시작하는 경우가 많고, 첫인상보다 실제로는 비슷하거나 조금 쉽게 느껴지기도 해요.` },
        ],
      },
      {
        id: 'difficulty', title: '난이도 메모',
        blocks: [
          { type: 'list', items: [
            '처음엔 대각선을 잊고 행·열·박스만 보다가 막히는 경우가 가장 흔해요. 대각선을 연필로 옅게 그어 두면 좋아요.',
            '대각선이 묶음 역할을 하므로 클래식의 고급 기술(짝, X-윙 등)도 대각선을 포함해 쓸 수 있어요.',
            '같은 생각을 더 밀고 나간 변형이 [윈도쿠](/lab/sudoku/windoku)예요. 대각선 대신 박스 네 개를 더해요.',
          ] },
        ],
      },
    ],
    refs: [OUR_SCRIPTS.ko],
  },
  en: {
    meta: {
      title: 'X sudoku (diagonal sudoku) — rules, an example and the diagonal techniques',
      description: 'X sudoku adds 1–9 once on both long diagonals. An original example with its first move, the box/diagonal elimination, and data on how many clues the two diagonals save.',
      keywords: ['X sudoku', 'diagonal sudoku', 'sudoku X', 'sudoku variants', 'types of sudoku'],
    },
    name: 'X sudoku',
    title: 'X sudoku (diagonal sudoku)',
    lead: 'The two diagonals hold 1–9 once too. The lightest variant, yet it saves a visible number of clues.',
    summary: 'The two diagonals become new groups; the centre cell sits in five groups.',
    adds: '1–9 on both diagonals',
    grid: '9×9',
    intro: [
      'X sudoku adds one rule to classic sudoku: the two long diagonals, top-left to bottom-right and top-right to bottom-left, also hold 1–9 once each. The X drawn across the board gives it its name.',
      'There are no new symbols to learn, which makes it a good first variant. It is not the same puzzle, though: the 17 diagonal cells each sit in four groups, and the centre cell in five (row, column, box and both diagonals). Information piles up in places it did not before.',
    ],
    rules: [
      'All the classic rules apply (1–9 once per row, column and 3×3 box).',
      'Each of the two long diagonals also holds 1–9 once.',
    ],
    exampleNote: 'The example starts with 19 digits. Its first move comes from a diagonal; follow it below.',
    sections: [
      {
        id: 'first-move', title: 'First move: the 9 on a diagonal',
        blocks: [
          { type: 'p', text: 'The diagonal from top-right to bottom-left (r1c9 to r9c1) has no 9 yet. Check its empty cells: r4c6 is out because column 6 has a 9 (r7c6), r7c3 because row 7 has a 9, r8c2 because column 2 has a 9 (r6c2), r9c1 because row 9 has a 9 (r9c3). The only place left is **r2c8**.' },
          { type: 'figure', node: draw(step, 'On the diagonal, 9 can only go in r2c8'), caption: 'Yellow: the top-right to bottom-left diagonal. Red: the 9s that block its cells.' },
          { type: 'p', text: 'That is just the classic hidden single, applied to a new group. The key habit in X sudoku is to **add the diagonals to the list of groups** you sweep, every time.' },
        ],
      },
      {
        id: 'technique', title: 'The variant’s own technique: where box and diagonal cross',
        blocks: [
          { type: 'p', text: 'Each diagonal passes through three boxes (the main one through the top-left, centre and bottom-right boxes). If, inside one of those boxes, a digit can only go on the diagonal cells, it cannot appear anywhere else on that diagonal. It is the classic box/line elimination, applied to a diagonal.' },
          { type: 'figure', node: draw(pointing, 'In the top-left box, 4 can only go on the diagonal'), caption: 'The only empty cells of the top-left box are its three diagonal cells (yellow). The box still needs 4, 8 and 9, so they must go there, and the rest of the diagonal (red) cannot hold 4, 8 or 9.' },
          { type: 'callout', tone: 'tip', title: 'Start from the centre', text: 'The centre cell (r5c5) is in five groups, so its candidates shrink fastest. When stuck, look again at the centre and at boxes 1, 3, 5, 7 and 9, which the diagonals cross.' },
        ],
      },
      {
        id: 'data', title: 'How many clues are two diagonals worth',
        blocks: [
          { type: 'table', caption: 'Clues left in "minimal puzzles" (random puzzles reduced until no clue can go)', head: ['Variant', 'Puzzles', 'Mean', 'Range'], rows: [
            ['Classic', String(G.classic.samples), String(G.classic.mean), `${G.classic.min}–${G.classic.max}`],
            ['X sudoku', String(G.x.samples), String(G.x.mean), `${G.x.min}–${G.x.max}`],
          ] },
          { type: 'p', text: `Adding the two diagonals (17 cells) took minimal puzzles from ${G.classic.mean} to ${G.x.mean} clues on average, about ${Math.round(G.classic.mean - G.x.mean)} fewer. One rule stands in for several given digits. That is why X sudoku often starts with fewer digits than classic, and in practice can feel about the same or a little easier than it looks.` },
        ],
      },
      {
        id: 'difficulty', title: 'Difficulty notes',
        blocks: [
          { type: 'list', items: [
            'The most common way to get stuck is forgetting the diagonals and only checking rows, columns and boxes. Pencil the diagonals in lightly.',
            'Because the diagonals are groups, every advanced classic technique (pairs, X-wing, …) works with them too.',
            '[Windoku](/lab/sudoku/windoku) takes the same idea further, adding four boxes instead of two diagonals.',
          ] },
        ],
      },
    ],
    refs: [OUR_SCRIPTS.en],
  },
};

export default xSudoku;
