// 연속 스도쿠 — every pair of neighbours that differ by 1 is marked; no bar means "not consecutive".
import type { LabVariant } from '../types';
import { STATS } from '../data/stats';
import { EXAMPLES } from '../data/puzzles';
import { OUR_SCRIPTS, UPDATED, draw, frag } from '../figs';

const G = STATS.variantGivens.consecutive;
const D = STATS.dots;
const barCount = EXAMPLES.consecutive.fig.bars?.length ?? 0;
// A cell with bars to both row neighbours: its neighbours are x−1 and x+1, so x is 2–8 and never 1 or 9.
const middle = frag(1, 9, '. . . . . . . . .', { bars: [{ a: 3, b: 4 }, { a: 4, b: 5 }], highlight: [4], notes: [{ cell: 4, text: '2–8' }, { cell: 3, text: 'x±1' }, { cell: 5, text: 'x±1' }] });
// No bar is a clue too: next to a 5 with no bars, 4 and 6 are impossible.
const negative = frag(3, 3, '. . . . 5 . . . .', { highlight2: [1, 3, 5, 7], notes: [{ cell: 1, text: '≠4,6' }, { cell: 3, text: '≠4,6' }, { cell: 5, text: '≠4,6' }, { cell: 7, text: '≠4,6' }] });

const consecutive: LabVariant = {
  slug: 'consecutive',
  family: 'relation',
  updated: UPDATED,
  example: 'consecutive',
  step: 12,
  effort: 3,
  related: ['kropki', 'greater-than', 'odd-even'],
  ko: {
    meta: {
      title: '연속 스도쿠 — 규칙, 예제, 막대가 없다는 단서와 "숫자 하나는 꼭 필요한" 이유 | 스도쿠 연구소',
      description: '이웃한 두 칸이 1 차이면 막대가 그려지는 연속 스도쿠. 직접 만든 예제와 함께 막대 두 개를 단 칸, 막대가 없는 칸에서 후보를 지우는 법, 그리고 막대를 모두 그려도 숫자가 적어도 하나는 필요하다는 대칭 증명과 데이터를 정리했어요.',
      keywords: ['연속 스도쿠', 'consecutive sudoku', '연속 숫자 스도쿠', '스도쿠 변형'],
    },
    name: '연속 스도쿠',
    title: '연속 스도쿠',
    lead: '1 차이인 이웃에는 막대가 있어요. 막대가 없는 것도 단서예요.',
    summary: '1 차이인 이웃 사이에 막대. 막대 없는 곳도 단서이고, 숫자 하나는 꼭 필요해요.',
    adds: '1 차이인 이웃에 막대 (모두 표시)',
    grid: '9×9',
    intro: [
      '연속 스도쿠는 가로나 세로로 이웃한 두 칸의 숫자가 1 차이(예: 4와 5)일 때, 두 칸의 경계에 막대를 그려 두는 변형이에요. 그런 이웃은 **모두** 표시되어 있어서, 막대가 없는 경계의 두 칸은 절대 1 차이가 아니에요.',
      '그래서 판에서 막대가 있는 곳(약 4분의 1)과 없는 곳(나머지) 모두가 단서예요. 특히 "막대가 없다"는 정보는 처음엔 눈에 잘 안 들어오지만, 중반 이후 대부분의 진행이 여기서 나와요.',
    ],
    rules: [
      '클래식 스도쿠의 규칙을 모두 지켜요.',
      '가로나 세로로 이웃한 두 칸의 숫자가 1 차이면 그 경계에 막대가 있어요.',
      '막대가 없는 경계의 두 칸은 1 차이가 아니에요(1 차이인 이웃은 빠짐없이 표시돼요).',
    ],
    exampleNote: `예제에는 막대가 ${barCount}개 있고 숫자는 4개뿐이에요. 막대가 한 칸에 둘 이상 몰린 곳부터 보세요.`,
    sections: [
      {
        id: 'bars', title: '변형만의 기술 1: 막대 두 개를 단 칸',
        blocks: [
          { type: 'p', text: '같은 행에서 한 칸 x가 양옆 두 칸과 모두 막대로 이어져 있다면, 양옆은 x−1과 x+1이에요(같은 행이라 둘 다 x−1일 수는 없으니까요). 그러면 x는 1도 9도 아니에요. 1이면 0이, 9면 10이 필요하거든요. 막대가 세 개(행 둘 + 열 하나) 이어진 칸도 마찬가지로 2~8이에요.' },
          { type: 'figure', node: draw(middle, '양옆에 막대가 있는 칸은 2~8', 420), caption: '노란 칸은 양옆과 1 차이. 양옆은 각각 하나 작고 하나 큰 숫자예요.' },
        ],
      },
      {
        id: 'negative', title: '변형만의 기술 2: 막대가 없는 곳',
        blocks: [
          { type: 'p', text: '막대가 없으면 1 차이가 아니라는 뜻이에요. 그래서 숫자 하나가 정해지면 막대 없는 이웃에서 두 숫자를 지울 수 있어요. 5 주위에 막대가 하나도 없다면 위·아래·왼쪽·오른쪽 네 칸에는 4와 6이 올 수 없어요.' },
          { type: 'figure', node: draw(negative, '막대 없는 5의 이웃에는 4와 6이 올 수 없어요', 200), caption: '붉은 칸: 4와 6이 지워지는 이웃. 막대가 없다는 것도 중요한 단서예요.' },
          { type: 'callout', tone: 'tip', title: '어느 숫자가 막대를 많이 다나', text: '1과 9는 1 차이인 짝이 하나(2, 8)뿐이라 막대가 적고, 가운데 숫자일수록 짝이 둘이라 막대가 많아요. 특히 막대가 셋 이상인 칸은 1이나 9일 수 없어요. 1이라면 막대로 이어진 이웃이 모두 2여야 하는데, 네 방향 중 셋을 고르면 반드시 같은 행(왼쪽·오른쪽)이나 같은 열(위·아래)에 놓인 둘이 생기니까요.' },
        ],
      },
      {
        id: 'symmetry', title: '숫자 하나는 꼭 필요해요 (증명과 데이터)',
        blocks: [
          { type: 'p', text: '완성된 판의 모든 숫자 d를 10−d로 바꿔 봐요(1↔9, 2↔8, 3↔7, 4↔6, 5는 그대로). 행·열·박스에는 여전히 1~9가 한 번씩 있고, 두 숫자의 차이도 그대로라서 막대의 위치가 하나도 바뀌지 않아요. 즉 막대만 주어진 퍼즐에는 **답이 반드시 둘 이상** 있어요. 답을 하나로 만들려면 숫자를 적어도 하나 줘야 하고, 그 숫자가 5라면 뒤집어도 그대로이니 5 하나로는 부족해요.' },
          { type: 'p', text: `실제로 무작위 최소 퍼즐 ${G.samples}개를 만들어 보니 남은 숫자는 ${G.min}~${G.max}개였어요. 숫자 0개로 풀리는 퍼즐은 하나도 없었고, 대부분 숫자 1개(5가 아닌 숫자)만으로 답이 하나였어요. 같은 "모두 표시" 방식인 [크로프키 스도쿠](/lab/sudoku/kropki)는 숫자 없이도 풀리는 경우가 대부분인데, 그 차이가 바로 이 대칭이에요.` },
          { type: 'p', text: `참고로 무작위 완성 판 ${D.grids.toLocaleString()}개에서 1 차이인 이웃 경계는 평균 ${D.bars}개였어요(이웃 경계 전체 ${D.pairs}개 중 약 ${Math.round((D.bars / D.pairs) * 100)}%). 예제의 막대 ${barCount}개도 그 근처예요.` },
        ],
      },
      {
        id: 'difficulty', title: '난이도 메모',
        blocks: [
          { type: 'list', items: [
            '숫자가 거의 없이 시작하니 처음 몇 수가 가장 어려워요. 주어진 숫자 주위의 막대(있는 것과 없는 것)부터 따지세요.',
            '막대 없는 경계가 훨씬 많아서, 연필로 "≠" 표시를 하나하나 하기보다 숫자를 정할 때마다 네 이웃을 확인하는 습관이 좋아요.',
            '[홀짝 스도쿠](/lab/sudoku/odd-even)와 섞어 생각하면 쓸모 있어요. 1 차이인 두 숫자는 늘 하나는 홀수, 하나는 짝수예요.',
          ] },
        ],
      },
    ],
    refs: [OUR_SCRIPTS.ko],
  },
  en: {
    meta: {
      title: 'Consecutive sudoku — rules, an example, the "no bar" clue and why one digit is always needed',
      description: 'In consecutive sudoku a bar marks every pair of neighbours that differ by 1. With an original example: cells with two bars, eliminating from cells with no bar, and a symmetry proof (with data) that even with every bar drawn at least one digit must be given.',
      keywords: ['consecutive sudoku', 'consecutive sudoku rules', 'sudoku variants'],
    },
    name: 'Consecutive sudoku',
    title: 'Consecutive sudoku',
    lead: 'Neighbours that differ by 1 get a bar. No bar is a clue too.',
    summary: 'A bar between neighbours that differ by 1. Missing bars are clues, and one digit is always needed.',
    adds: 'Bars between consecutive neighbours (all marked)',
    grid: '9×9',
    intro: [
      'Consecutive sudoku draws a bar on the border between two horizontally or vertically adjacent cells whose digits differ by 1 (say 4 and 5). **Every** such pair is marked, so two cells with no bar between them are never consecutive.',
      'So both the places with a bar (about a quarter) and those without (the rest) are clues. The "no bar" information is easy to overlook at first, but from the middle game on most progress comes from it.',
    ],
    rules: [
      'All the classic rules apply.',
      'A bar between two horizontally or vertically adjacent cells means their digits differ by 1.',
      'Two adjacent cells with no bar between them do not differ by 1 (every consecutive pair is marked).',
    ],
    exampleNote: `The example has ${barCount} bars and only 4 digits. Start where several bars meet at one cell.`,
    sections: [
      {
        id: 'bars', title: 'Technique 1: a cell with two bars',
        blocks: [
          { type: 'p', text: 'If a cell x in a row is joined by bars to both of its row neighbours, those neighbours are x−1 and x+1 (they share a row, so they cannot both be x−1). Then x is neither 1 nor 9: 1 would need a 0 and 9 a 10. A cell with three bars (two in the row, one in the column) is likewise 2–8.' },
          { type: 'figure', node: draw(middle, 'A cell with bars on both sides is 2–8', 420), caption: 'The yellow cell differs by 1 from both sides: one neighbour is one smaller, the other one larger.' },
        ],
      },
      {
        id: 'negative', title: 'Technique 2: where there is no bar',
        blocks: [
          { type: 'p', text: 'No bar means not consecutive. So once a digit is placed, two digits can be removed from each neighbour without a bar. If a 5 has no bars around it, its four neighbours (up, down, left, right) cannot be 4 or 6.' },
          { type: 'figure', node: draw(negative, 'Neighbours of a bar-less 5 cannot be 4 or 6', 200), caption: 'Red: the neighbours that lose 4 and 6. The absence of a bar is a real clue.' },
          { type: 'callout', tone: 'tip', title: 'Which digits collect bars', text: '1 and 9 have only one consecutive partner (2 and 8), so they get few bars; middle digits have two partners and get more. In particular a cell with three or more bars cannot be 1 or 9: every barred neighbour of a 1 would have to be 2, and any three of the four directions include two that share a row (left, right) or a column (up, down).' },
        ],
      },
      {
        id: 'symmetry', title: 'One digit is always needed (proof and data)',
        blocks: [
          { type: 'p', text: 'Take a completed board and replace every digit d with 10−d (1↔9, 2↔8, 3↔7, 4↔6, 5 stays). Every row, column and box still holds 1–9 once, and differences are unchanged, so not a single bar moves. A puzzle with bars only therefore **always has at least two solutions**. To make it unique at least one digit must be given, and a 5 alone is not enough, since 5 maps to itself.' },
          { type: 'p', text: `In practice, ${G.samples} random minimal puzzles kept ${G.min}–${G.max} digits. None worked with zero digits, and most were unique with a single digit (other than 5). [Kropki sudoku](/lab/sudoku/kropki), which also marks everything, is usually unique with no digits at all; this symmetry is the difference.` },
          { type: 'p', text: `For reference, ${D.grids.toLocaleString()} random completed boards had ${D.bars} consecutive borders on average (out of ${D.pairs} neighbouring borders, about ${Math.round((D.bars / D.pairs) * 100)}%). The example’s ${barCount} bars are close to that.` },
        ],
      },
      {
        id: 'difficulty', title: 'Difficulty notes',
        blocks: [
          { type: 'list', items: [
            'Starting with almost no digits makes the first few moves the hardest. Work out the bars (present and absent) around the given digits first.',
            'There are many more bar-less borders than bars, so rather than pencilling every "≠", get into the habit of checking the four neighbours each time you place a digit.',
            'It combines well with [odd-even](/lab/sudoku/odd-even) thinking: of two consecutive digits, one is always odd and the other even.',
          ] },
        ],
      },
    ],
    refs: [OUR_SCRIPTS.en],
  },
};

export default consecutive;
