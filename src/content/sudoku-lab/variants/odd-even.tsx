// 홀짝 스도쿠 — every even cell is shaded.
import type { LabVariant } from '../types';
import { STATS } from '../data/stats';
import { OUR_SCRIPTS, UPDATED, at, draw, exampleWith, frag } from '../figs';

const G = STATS.variantGivens;
const ROW4 = Array.from({ length: 9 }, (_, c) => at(4, c + 1));
const step = exampleWith('odd-even', { highlight: ROW4, highlight2: [at(6, 1)], placed: [{ cell: at(4, 2), digit: 2 }] });
// Parity count in one box: shaded cells take 2,4,6,8 and the rest 1,3,5,7,9.
const box = frag(3, 3, '2 . 9 . 6 . 3 . 8', { even: [at(1, 1, 3), at(1, 2, 3), at(2, 2, 3), at(3, 3, 3)], placed: [{ cell: at(1, 2, 3), digit: 4 }], notes: [{ cell: at(2, 1, 3), text: '1 5 7' }, { cell: at(2, 3, 3), text: '1 5 7' }, { cell: at(3, 2, 3), text: '1 5 7' }] });

const oddEven: LabVariant = {
  slug: 'odd-even',
  family: 'shape',
  updated: UPDATED,
  example: 'odd-even',
  step: 5,
  effort: 2,
  related: ['thermo', 'consecutive', 'classic'],
  ko: {
    meta: {
      title: '홀짝 스도쿠 — 규칙, 예제, 홀짝 세기로 푸는 법 | 스도쿠 연구소',
      description: '칠해진 칸에는 짝수, 나머지에는 홀수가 들어가는 홀짝 스도쿠. 직접 만든 예제와 첫 수, 한 묶음의 홀짝 개수를 세는 기술, 홀짝 정보가 필요한 단서를 얼마나 줄이는지 데이터로 정리했어요.',
      keywords: ['홀짝 스도쿠', '짝수 스도쿠', 'odd even sudoku', 'even odd sudoku', '스도쿠 변형', '쉬운 스도쿠 변형'],
    },
    name: '홀짝 스도쿠',
    title: '홀짝 스도쿠',
    lead: '회색 칸은 짝수, 흰 칸은 홀수. 후보가 시작부터 절반으로 줄어요.',
    summary: '칠해진 칸에는 짝수만. 한 줄에 짝수 4개·홀수 5개라는 세기가 핵심이에요.',
    adds: '회색 칸 = 짝수',
    grid: '9×9',
    intro: [
      '홀짝 스도쿠는 몇몇 칸에 홀수인지 짝수인지 표시를 더한 변형이에요. 이 연구소의 예제는 짝수가 들어갈 칸을 **모두** 회색으로 칠했어요. 그러니 흰 칸에는 반드시 1·3·5·7·9 중 하나가 들어가요. 일부 칸만 표시하는 퍼즐도 있는데, 그럴 땐 표시 없는 칸은 아무 숫자나 올 수 있어요.',
      '1~9에는 짝수 4개(2·4·6·8)와 홀수 5개가 있어요. 그래서 모든 행·열·박스는 회색 칸이 정확히 4개예요. 이 사실이 퍼즐을 푸는 데도, 퍼즐이 제대로 칠해졌는지 확인하는 데도 쓰여요.',
    ],
    rules: [
      '클래식 스도쿠의 규칙을 모두 지켜요.',
      '회색으로 칠해진 칸에는 짝수(2·4·6·8)만 들어가요.',
      '이 연구소의 예제에서는 짝수 칸이 모두 칠해져 있어서, 흰 칸에는 홀수(1·3·5·7·9)만 들어가요.',
    ],
    exampleNote: '예제는 숫자 16개로 시작해요. 회색 칸은 후보가 넷, 흰 칸은 다섯에서 출발하니 클래식보다 훨씬 빨리 좁혀져요.',
    sections: [
      {
        id: 'first-move', title: '첫 수: 4행 2열 = 2',
        blocks: [
          { type: 'p', text: '4행 2열은 회색 칸이라 2·4·6·8만 올 수 있어요. 4행에 이미 6과 8이 있고, 같은 박스(왼쪽 가운데)에 4(6행 1열)가 있어요. 남는 짝수는 **2**뿐이에요. 클래식이었다면 이 칸의 후보는 1·2·5·7 네 개였을 텐데, 짝수라는 정보 하나로 바로 정해져요.' },
          { type: 'figure', node: draw(step, '회색 칸인 4행 2열에는 2만 남아요'), caption: '노란 칸: 4행. 붉은 칸: 같은 박스의 4.' },
        ],
      },
      {
        id: 'technique', title: '변형만의 기술: 홀짝 세기',
        blocks: [
          { type: 'p', text: '한 묶음에서 회색 칸끼리는 짝수 네 개를, 흰 칸끼리는 홀수 다섯 개를 나눠 가져요. 두 무리를 따로따로 작은 스도쿠처럼 보면 돼요. 아래 박스에서 짝수 2·6·8은 이미 있으니 남은 회색 칸 하나는 **4**예요. 흰 칸 세 개는 박스에 없는 홀수 1·5·7을 나눠 가져요.' },
          { type: 'figure', node: draw(box, '박스 하나의 홀짝 세기', 200), caption: '회색 칸 4개 중 남은 하나는 빠진 짝수 4. 흰 빈칸 3개의 후보는 1·5·7.' },
          { type: 'list', items: [
            '**짝수 칸 먼저**: 후보가 넷뿐이고 그중 둘셋이 금방 막혀서, 회색 칸이 가장 먼저 풀리는 경우가 많아요.',
            '**홀짝 숨은 싱글**: 어떤 행에 아직 8이 없고, 그 행의 회색 빈칸 중 8이 들어갈 수 있는 칸이 하나뿐이면 그 칸이 8이에요. 흰 칸은 처음부터 후보에서 빠지니 훨씬 잘 보여요.',
            '**5는 특별해요**: 홀수 중 가운데 숫자라 흰 칸에만 오고, 다른 규칙과 엮인 변형(연속 스도쿠 등)에서도 자주 열쇠가 돼요.',
          ] },
        ],
      },
      {
        id: 'data', title: '홀짝 정보는 단서 몇 개의 가치가 있을까',
        blocks: [
          { type: 'table', caption: '최소 퍼즐의 단서 수 (예제처럼 짝수 칸을 모두 칠한 경우)', head: ['변형', '퍼즐 수', '평균', '범위'], rows: [
            ['클래식', String(G.classic.samples), String(G.classic.mean), `${G.classic.min}~${G.classic.max}`],
            ['홀짝', String(G['odd-even'].samples), String(G['odd-even'].mean), `${G['odd-even'].min}~${G['odd-even'].max}`],
          ] },
          { type: 'p', text: `모든 칸의 홀짝을 알려 주면 최소 퍼즐의 단서가 평균 ${G.classic.mean}개에서 ${G['odd-even'].mean}개로 줄었어요. 또 그렇게 줄인 최소 퍼즐 ${G['odd-even'].samples}개 중 ${G['odd-even'].noGuess}개는 찍지 않고 기본 추론만으로 끝까지 풀렸어요(클래식은 ${G.classic.samples}개 중 ${G.classic.noGuess}개). 정보가 많아서 단서를 아무리 줄여도 퍼즐이 쉽게 유지되는 편이에요.` },
        ],
      },
      {
        id: 'difficulty', title: '난이도 메모',
        blocks: [
          { type: 'list', items: [
            '클래식을 막 익힌 사람에게 첫 변형으로 좋아요. 새 기술보다 후보를 빨리 줄이는 재미가 커요.',
            '짝수 칸이 일부만 칠해진 퍼즐은 훨씬 어려워요. 칠해지지 않은 칸이 홀수라는 보장이 없으니 규칙을 꼭 확인하세요.',
            '숫자의 성질을 알려 주는 다른 변형으로는 [서모 스도쿠](/lab/sudoku/thermo)(크기 순서)와 [연속 스도쿠](/lab/sudoku/consecutive)(이웃 숫자)가 있어요.',
          ] },
        ],
      },
    ],
    refs: [OUR_SCRIPTS.ko],
  },
  en: {
    meta: {
      title: 'Odd-even sudoku — rules, an example and solving by parity counts',
      description: 'In odd-even sudoku, shaded cells take even digits and the rest odd. An original example and its first move, the parity-count technique, and data on how many clues parity information saves.',
      keywords: ['odd even sudoku', 'even odd sudoku', 'parity sudoku', 'sudoku variants', 'easy sudoku variant'],
    },
    name: 'Odd-even sudoku',
    title: 'Odd-even sudoku',
    lead: 'Grey cells are even, white cells odd. Candidates are halved from the start.',
    summary: 'Shaded cells hold even digits only. Four evens and five odds per line is the key count.',
    adds: 'Grey cells = even',
    grid: '9×9',
    intro: [
      'Odd-even sudoku marks some cells as odd or even. In this lab’s example **every** cell that takes an even digit is shaded grey, so a white cell must hold 1, 3, 5, 7 or 9. Some puzzles shade only some cells; then an unshaded cell can hold anything.',
      'Among 1–9 there are four even digits (2, 4, 6, 8) and five odd ones. So every row, column and box has exactly four grey cells. That fact helps both to solve and to check that a puzzle is shaded correctly.',
    ],
    rules: [
      'All the classic rules apply.',
      'Grey cells hold even digits (2, 4, 6, 8) only.',
      'In this lab’s example every even cell is shaded, so white cells hold odd digits (1, 3, 5, 7, 9) only.',
    ],
    exampleNote: 'The example starts with 16 digits. Grey cells begin with four candidates and white ones with five, so they narrow down far faster than in classic.',
    sections: [
      {
        id: 'first-move', title: 'First move: r4c2 = 2',
        blocks: [
          { type: 'p', text: 'r4c2 is grey, so only 2, 4, 6 or 8 can go there. Row 4 already has 6 and 8, and its box (middle-left) has a 4 (r6c1). The only even digit left is **2**. In classic sudoku this cell would still have four candidates (1, 2, 5, 7); one bit of parity settles it.' },
          { type: 'figure', node: draw(step, 'The grey cell r4c2 can only hold 2'), caption: 'Yellow: row 4. Red: the 4 in the same box.' },
        ],
      },
      {
        id: 'technique', title: 'The variant’s own technique: parity counts',
        blocks: [
          { type: 'p', text: 'Within a group, the grey cells share the four even digits and the white cells the five odd ones. Treat the two sets as two small sudokus. In the box below, 2, 6 and 8 are already placed, so the last grey cell is **4**. The three white cells share the missing odd digits 1, 5 and 7.' },
          { type: 'figure', node: draw(box, 'A parity count in one box', 200), caption: 'The last of the four grey cells takes the missing even digit, 4. The three white empty cells have candidates 1, 5, 7.' },
          { type: 'list', items: [
            '**Grey cells first**: they start with four candidates and two or three of those are soon blocked, so grey cells are often the first to fall.',
            '**Parity hidden singles**: if a row has no 8 yet and only one of its grey empty cells can take 8, that cell is 8. White cells drop out from the start, so it is much easier to see.',
            '**5 is special**: the middle odd digit only ever sits in white cells, and in variants that combine rules (consecutive sudoku and others) it is often the key.',
          ] },
        ],
      },
      {
        id: 'data', title: 'How many clues is parity worth',
        blocks: [
          { type: 'table', caption: 'Clues in minimal puzzles (with every even cell shaded, as in the example)', head: ['Variant', 'Puzzles', 'Mean', 'Range'], rows: [
            ['Classic', String(G.classic.samples), String(G.classic.mean), `${G.classic.min}–${G.classic.max}`],
            ['Odd-even', String(G['odd-even'].samples), String(G['odd-even'].mean), `${G['odd-even'].min}–${G['odd-even'].max}`],
          ] },
          { type: 'p', text: `Giving the parity of every cell took minimal puzzles from ${G.classic.mean} to ${G['odd-even'].mean} clues on average. And ${G['odd-even'].noGuess} of those ${G['odd-even'].samples} minimal puzzles could be finished with basic deductions alone, without guessing (classic: ${G.classic.noGuess} of ${G.classic.samples}). There is so much information that puzzles tend to stay approachable even when stripped to the minimum.` },
        ],
      },
      {
        id: 'difficulty', title: 'Difficulty notes',
        blocks: [
          { type: 'list', items: [
            'A good first variant for someone who has just learned classic: less about new techniques, more about the pleasure of candidates collapsing quickly.',
            'Puzzles with only some even cells shaded are much harder. An unshaded cell is not guaranteed to be odd, so always check the rules.',
            'Other variants that tell you something about the digits are [thermo sudoku](/lab/sudoku/thermo) (order) and [consecutive sudoku](/lab/sudoku/consecutive) (neighbouring digits).',
          ] },
        ],
      },
    ],
    refs: [OUR_SCRIPTS.en],
  },
};

export default oddEven;
