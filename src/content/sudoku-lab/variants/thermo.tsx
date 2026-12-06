// 서모 스도쿠 (온도계 스도쿠) — digits rise from the bulb.
import type { LabVariant } from '../types';
import { STATS } from '../data/stats';
import { EXAMPLES } from '../data/puzzles';
import { OUR_SCRIPTS, UPDATED, draw, frag } from '../figs';

const G = STATS.variantGivens;
const thermoCount = EXAMPLES.thermo.fig.thermos?.length ?? 0;
// A five-cell thermometer along a row: position k can only hold k … k+4.
const bounds = frag(1, 9, '. . . . . . . . .', {
  thermos: [[0, 1, 2, 3, 4]],
  notes: [{ cell: 0, text: '1–5' }, { cell: 1, text: '2–6' }, { cell: 2, text: '3–7' }, { cell: 3, text: '4–8' }, { cell: 4, text: '5–9' }],
});
// A given in the middle squeezes both ends: bulb < 3 < ? < ? with a 7 at the tip.
const squeeze = frag(1, 9, '. 3 . 7 . . . . .', {
  thermos: [[0, 1, 2, 3]],
  notes: [{ cell: 0, text: '1 2' }, { cell: 2, text: '4 5 6' }],
  highlight: [0, 2],
});
// Two thermometers sharing a bulb's row: a 9-long thermometer would be fully fixed.
const full = frag(1, 9, '. . . . . . . . .', { thermos: [[0, 1, 2, 3, 4, 5, 6, 7, 8]], placed: Array.from({ length: 9 }, (_, i) => ({ cell: i, digit: i + 1 })) });

const thermo: LabVariant = {
  slug: 'thermo',
  family: 'shape',
  updated: UPDATED,
  example: 'thermo',
  step: 8,
  effort: 3,
  related: ['arrow', 'odd-even', 'killer'],
  ko: {
    meta: {
      title: '서모 스도쿠(온도계 스도쿠) — 규칙, 예제, 후보 범위 계산법 | 스도쿠 연구소',
      description: '온도계 모양 선을 따라 숫자가 커지는 서모 스도쿠. 직접 만든 예제와 함께, 온도계 길이와 위치로 후보 범위를 바로 계산하는 법, 중간에 숫자가 있을 때 양쪽을 조이는 법, 단서 데이터를 정리했어요.',
      keywords: ['서모 스도쿠', '온도계 스도쿠', 'thermo sudoku', 'thermometer sudoku', '스도쿠 변형'],
    },
    name: '서모 스도쿠',
    title: '서모 스도쿠 (온도계 스도쿠)',
    lead: '둥근 끝에서 출발해 선을 따라갈수록 숫자가 커져요. 길이만 보고도 후보가 정해져요.',
    summary: '온도계를 따라 숫자가 커져요. 길이와 위치로 후보 범위를 계산하는 게 핵심이에요.',
    adds: '온도계를 따라 증가',
    grid: '9×9',
    intro: [
      '서모 스도쿠는 판 위에 온도계 모양의 선을 그려 둔 변형이에요. 둥근 머리(구)에서 출발해 선을 따라가면 숫자가 **반드시 커져요**. 같은 숫자가 이어지는 것도 안 되고, 바로 앞 칸보다 커야 해요.',
      '이 규칙은 숫자의 크기 순서를 알려 줘요. 그래서 온도계가 길수록, 그리고 칸이 온도계의 어디에 있는지에 따라 들어갈 수 있는 숫자의 범위가 바로 좁혀져요. 산수가 거의 없어서 킬러보다 가볍게 시작할 수 있어요.',
    ],
    rules: [
      '클래식 스도쿠의 규칙을 모두 지켜요.',
      '온도계의 둥근 머리에서 끝으로 갈수록 숫자가 한 칸마다 커져요(같거나 작아지면 안 돼요).',
      '온도계 위의 숫자들이 1씩 커질 필요는 없어요. 1, 4, 9처럼 건너뛰어도 돼요.',
    ],
    exampleNote: `예제에는 온도계가 ${thermoCount}개 있고 숫자 17개로 시작해요. 4칸짜리 온도계(4행 6열에서 시작)부터 범위를 적어 보세요.`,
    sections: [
      {
        id: 'bounds', title: '변형만의 기술 1: 길이로 범위 정하기',
        blocks: [
          { type: 'p', text: '길이가 L인 온도계에서 앞에서 k번째 칸은 적어도 k여야 해요(앞에 더 작은 숫자가 k−1개 있어야 하니까요). 거꾸로, 뒤에 더 큰 숫자가 L−k개 있어야 하니 많아야 9−(L−k)예요. 5칸짜리 온도계라면 칸마다 범위가 1~5, 2~6, 3~7, 4~8, 5~9예요.' },
          { type: 'figure', node: draw(bounds, '5칸 온도계: 칸마다 범위가 1~5, 2~6, 3~7, 4~8, 5~9', 420), caption: '온도계가 길수록 범위가 좁아져요. 9칸짜리라면 범위가 한 숫자씩으로 줄어 1부터 9까지 그대로 정해져요.' },
          { type: 'figure', node: draw(full, '9칸 온도계는 1~9가 순서대로', 420), caption: '극단적인 경우: 한 행 전체를 지나는 9칸 온도계는 숫자를 하나도 주지 않아도 1, 2, …, 9로 정해져요.' },
        ],
      },
      {
        id: 'squeeze', title: '변형만의 기술 2: 중간 숫자로 양쪽 조이기',
        blocks: [
          { type: 'p', text: '온도계 중간에 숫자가 있으면 그 앞쪽은 그 숫자보다 작게, 뒤쪽은 크게 잘려요. 아래 4칸 온도계에서 둘째 칸이 3이면 머리는 **1 또는 2**예요. 넷째 칸이 7이면 셋째 칸은 3보다 크고 7보다 작으니 **4·5·6**이에요.' },
          { type: 'figure', node: draw(squeeze, '둘째 칸 3, 넷째 칸 7이면 머리는 1·2, 셋째 칸은 4·5·6', 420), caption: '노란 칸: 범위가 잘린 칸. 같은 행·열·박스의 숫자와 함께 보면 금방 하나로 줄어요.' },
          { type: 'callout', tone: 'tip', title: '머리와 끝을 보세요', text: '온도계 머리는 그 온도계에서 가장 작은 숫자라 9가 올 수 없고, 끝은 가장 큰 숫자라 1이 올 수 없어요. 판에 9가 들어갈 자리를 찾을 때는 온도계의 머리와 중간 칸을 모두 지울 수 있어요. 이 "1과 9 지우기"만으로도 초반이 많이 풀려요.' },
        ],
      },
      {
        id: 'data', title: '단서 데이터',
        blocks: [
          { type: 'table', caption: `최소 퍼즐의 단서 수 (온도계 약 ${thermoCount}개, 길이 3~6칸)`, head: ['변형', '퍼즐 수', '평균', '범위'], rows: [
            ['클래식', String(G.classic.samples), String(G.classic.mean), `${G.classic.min}~${G.classic.max}`],
            ['서모', String(G.thermo.samples), String(G.thermo.mean), `${G.thermo.min}~${G.thermo.max}`],
          ] },
          { type: 'p', text: `온도계 아홉 개 정도로 최소 퍼즐의 단서가 평균 ${G.classic.mean}개에서 ${G.thermo.mean}개로 줄었어요. 온도계의 수와 길이에 따라 크게 달라지는 숫자예요. 실제 퍼즐 작가들은 온도계를 더 길게, 더 많이 그려 숫자를 거의 주지 않는 퍼즐도 만들어요.` },
        ],
      },
      {
        id: 'difficulty', title: '난이도 메모',
        blocks: [
          { type: 'list', items: [
            '처음에는 온도계마다 범위를 연필로 적어 두는 게 가장 확실해요. 범위가 같은 행·열·박스와 겹치면서 후보가 빠르게 사라져요.',
            '온도계가 박스 경계를 넘을 때 특히 강해요. 같은 박스 안이 아니어도 크기 순서는 지켜져야 하니까요.',
            '크기 순서를 다루는 또 다른 변형은 [부등호 스도쿠](/lab/sudoku/greater-than)예요. 온도계를 두 칸짜리로 쪼갠 것과 비슷해요.',
          ] },
        ],
      },
    ],
    refs: [OUR_SCRIPTS.ko],
  },
  en: {
    meta: {
      title: 'Thermo sudoku (thermometer sudoku) — rules, an example and how to compute candidate ranges',
      description: 'In thermo sudoku digits rise along thermometer-shaped lines. With an original example: computing candidate ranges from length and position, squeezing both ends around a given digit, and clue data.',
      keywords: ['thermo sudoku', 'thermometer sudoku', 'sudoku variants', 'thermo sudoku rules'],
    },
    name: 'Thermo sudoku',
    title: 'Thermo sudoku (thermometer sudoku)',
    lead: 'From the round bulb, digits rise along the line. The length alone tells you the candidates.',
    summary: 'Digits rise along each thermometer. Ranges from length and position are the key.',
    adds: 'Digits rise along thermometers',
    grid: '9×9',
    intro: [
      'Thermo sudoku draws thermometer-shaped lines on the board. Starting from the round bulb and following the line, digits **must increase**: a digit cannot repeat along it, and each cell is larger than the one before.',
      'The rule gives you the order of digits. So the longer a thermometer, and depending on where a cell sits on it, the narrower the range of digits it can hold. There is almost no arithmetic, so it is a gentler start than killer.',
    ],
    rules: [
      'All the classic rules apply.',
      'Along a thermometer, digits increase strictly from the bulb to the tip.',
      'They need not rise by 1: 1, 4, 9 is fine.',
    ],
    exampleNote: `The example has ${thermoCount} thermometers and starts with 17 digits. Write the ranges on the four-cell thermometer (bulb at r4c6) first.`,
    sections: [
      {
        id: 'bounds', title: 'Technique 1: ranges from length',
        blocks: [
          { type: 'p', text: 'On a thermometer of length L, the k-th cell from the bulb must be at least k (there must be k−1 smaller digits before it). Likewise there must be L−k larger digits after it, so it is at most 9−(L−k). On a five-cell thermometer the ranges are 1–5, 2–6, 3–7, 4–8 and 5–9.' },
          { type: 'figure', node: draw(bounds, 'A five-cell thermometer: ranges 1–5, 2–6, 3–7, 4–8, 5–9', 420), caption: 'The longer the thermometer, the narrower the ranges. On a nine-cell one each range is a single digit: 1 to 9 in order.' },
          { type: 'figure', node: draw(full, 'A nine-cell thermometer is 1–9 in order', 420), caption: 'The extreme case: a nine-cell thermometer along a whole row is 1, 2, …, 9 with no digits given.' },
        ],
      },
      {
        id: 'squeeze', title: 'Technique 2: squeeze both ends',
        blocks: [
          { type: 'p', text: 'A digit in the middle of a thermometer caps everything before it and floors everything after it. On the four-cell thermometer below, a 3 in the second cell makes the bulb **1 or 2**. With a 7 in the fourth cell, the third cell is above 3 and below 7: **4, 5 or 6**.' },
          { type: 'figure', node: draw(squeeze, 'With 3 second and 7 fourth, the bulb is 1 or 2 and the third cell 4, 5 or 6', 420), caption: 'Yellow: cells whose range was cut. Combined with the row, column and box they soon collapse to one digit.' },
          { type: 'callout', tone: 'tip', title: 'Watch the bulbs and tips', text: 'A bulb is the smallest digit on its thermometer, so it can never be 9; a tip is the largest, so it can never be 1. When looking for where 9 goes, you can rule out every bulb and every middle cell. That "1 and 9 sweep" alone opens up much of the early game.' },
        ],
      },
      {
        id: 'data', title: 'Clue data',
        blocks: [
          { type: 'table', caption: `Clues in minimal puzzles (about ${thermoCount} thermometers of 3–6 cells)`, head: ['Variant', 'Puzzles', 'Mean', 'Range'], rows: [
            ['Classic', String(G.classic.samples), String(G.classic.mean), `${G.classic.min}–${G.classic.max}`],
            ['Thermo', String(G.thermo.samples), String(G.thermo.mean), `${G.thermo.min}–${G.thermo.max}`],
          ] },
          { type: 'p', text: `About nine thermometers took minimal puzzles from ${G.classic.mean} to ${G.thermo.mean} clues on average. The number depends heavily on how many thermometers there are and how long; setters often draw longer, more numerous ones and give almost no digits.` },
        ],
      },
      {
        id: 'difficulty', title: 'Difficulty notes',
        blocks: [
          { type: 'list', items: [
            'At first, pencil the range onto every thermometer. As the ranges meet rows, columns and boxes, candidates vanish fast.',
            'Thermometers are strongest when they cross box borders: the order holds even outside a single box.',
            'Another variant about order is [greater-than sudoku](/lab/sudoku/greater-than), which is like cutting thermometers into two-cell pieces.',
          ] },
        ],
      },
    ],
    refs: [OUR_SCRIPTS.en],
  },
};

export default thermo;
