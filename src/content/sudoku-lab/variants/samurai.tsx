// 사무라이 스도쿠 (합체 5) — five 9×9 grids sharing corner boxes, 369 cells.
import type { LabVariant } from '../types';
import { STATS } from '../data/stats';
import { OUR_SCRIPTS, UPDATED, exampleWith } from '../figs';
import SudokuGrid from '@/components/sudoku-lab/SudokuGrid';

const G = STATS.variantGivens;
const W = 21;
const at21 = (r: number, c: number) => (r - 1) * W + (c - 1);
const TLROW7 = Array.from({ length: 9 }, (_, k) => at21(7, k + 1));
const TLCOL8 = Array.from({ length: 9 }, (_, k) => at21(k + 1, 8));
const step = exampleWith('samurai', { highlight: [...new Set([...TLROW7, ...TLCOL8])], highlight2: [at21(7, 10)], placed: [{ cell: at21(7, 8), digit: 3 }] });
const wide = (label: string) => (
  <div className="overflow-x-auto"><div className="mx-auto min-w-[520px] max-w-[720px]"><SudokuGrid fig={step} label={label} /></div></div>
);
const ratio = (g: number, cells: number) => `${Math.round((g / cells) * 1000) / 10}%`;

const samurai: LabVariant = {
  slug: 'samurai',
  family: 'region',
  updated: UPDATED,
  example: 'samurai',
  step: 7,
  effort: 3,
  related: ['classic', 'x-sudoku', 'jigsaw'],
  ko: {
    meta: {
      title: '사무라이 스도쿠 — 9×9 다섯 개가 겹친 판의 규칙, 예제, 푸는 순서 | 스도쿠 연구소',
      description: '9×9 스도쿠 다섯 개가 모서리 박스를 공유하는 사무라이 스도쿠(합체 5). 직접 만든 369칸 예제, 두 격자의 정보를 합쳐야 풀리는 첫 수, 겹친 박스를 다리로 쓰는 풀이 순서와 단서 데이터를 정리했어요.',
      keywords: ['사무라이 스도쿠', '합체 스도쿠', 'samurai sudoku', 'gattai 5', '큰 스도쿠', '스도쿠 변형'],
    },
    name: '사무라이 스도쿠',
    title: '사무라이 스도쿠 (합체 5)',
    lead: '스도쿠 다섯 판이 모서리를 맞댄 369칸짜리 대작. 겹친 박스가 정보를 실어 나르는 다리예요.',
    summary: '9×9 다섯 판이 박스를 공유해요. 겹친 박스로 정보를 넘기는 순서가 핵심이에요.',
    adds: '9×9 다섯 개가 박스를 공유',
    grid: '21×21 (369칸)',
    intro: [
      '사무라이 스도쿠는 9×9 스도쿠 다섯 판을 X자 모양으로 겹친 퍼즐이에요. 가운데 판의 네 모서리 박스가 바깥 네 판의 안쪽 모서리 박스와 같은 칸이라서, 칸은 405개가 아니라 369개예요. 일본에서는 다섯 판을 합쳤다는 뜻으로 "합체 5(gattai-5)"라고 부르고, 영국과 호주 신문에서 "사무라이"라는 이름이 붙었어요.',
      '규칙은 클래식과 똑같지만, 판마다 따로 풀리지 않게 만들어져 있어요. 어느 한 판만으로는 답이 정해지지 않고, 겹친 박스를 통해 옆 판의 정보를 가져와야 진행되는 경우가 많아요.',
    ],
    rules: [
      '다섯 개의 9×9 판 각각이 클래식 스도쿠의 규칙(행·열·3×3 박스에 1~9 한 번씩)을 지켜요.',
      '겹친 박스(가운데 판의 네 모서리)의 칸은 두 판에 동시에 속해서, 두 판의 규칙을 모두 지켜야 해요.',
      '행과 열은 각 판 안에서만 따져요. 같은 가로줄이라도 다른 판에 속한 부분은 서로 상관없어요.',
    ],
    exampleNote: '예제는 숫자 99개로 시작해요. 화면이 좁으면 판을 옆으로 밀어 가며 보세요. 처음엔 숫자가 많이 몰린 판에서 시작하는 게 좋아요.',
    sections: [
      {
        id: 'first-move', title: '첫 수: 두 판을 함께 봐야 풀리는 칸',
        blocks: [
          { type: 'p', text: '7행 8열은 왼쪽 위 판의 오른쪽 아래 박스이면서, 동시에 가운데 판의 왼쪽 위 박스예요. 왼쪽 위 판의 7행에는 2·8이, 8열에는 5·4·9·6·1이 있어요. 여기까지는 3과 7이 후보로 남아요. 그런데 이 칸은 가운데 판의 첫 행이기도 하고, 그 행에는 7(7행 10열)이 있어요. 그래서 **3**이 들어가요.' },
          { type: 'figure', node: wide('7행 8열: 왼쪽 위 판의 행·열과 가운데 판의 행을 함께 보면 3'), caption: '노란 칸: 왼쪽 위 판의 7행과 8열. 붉은 칸: 가운데 판의 같은 행에 있는 7. 한 판만 봐서는 정해지지 않는 칸이에요.' },
        ],
      },
      {
        id: 'technique', title: '변형만의 기술: 겹친 박스를 다리로',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**숫자가 가장 많이 주어진 판부터**: 다섯 판의 단서 수를 세어 보고 가장 많은 판에서 시작해요. 보통 그 판의 겹친 박스부터 채워져요.',
            '**겹친 박스를 채우면 옆 판으로 넘어가기**: 겹친 박스의 숫자는 두 판 모두의 단서가 돼요. 박스 하나가 다 차면 이웃 판의 행 세 줄, 열 세 줄에 새 정보가 생겨요.',
            '**한 판에서 막히면 판을 바꾸기**: 한 판만 붙잡고 고급 기술을 쓰기보다, 다른 판에서 쉬운 수를 찾아 겹친 박스를 채우는 편이 대개 빨라요.',
            '**가운데 판은 마지막에 풀리는 경우가 많아요**: 네 모서리가 모두 바깥 판과 겹쳐 있어서, 바깥 판이 진행되면 가운데 판이 저절로 열려요.',
          ] },
          { type: 'callout', tone: 'warn', title: '자주 하는 실수', text: '같은 가로줄에 놓인 두 판을 한 줄로 착각하기 쉬워요. 예를 들어 1행은 왼쪽 위 판과 오른쪽 위 판에 모두 있지만, 그 둘은 서로 다른 행이라 같은 숫자가 있어도 괜찮아요.' },
        ],
      },
      {
        id: 'data', title: '단서 데이터',
        blocks: [
          { type: 'table', caption: '최소 퍼즐의 단서 수 (사무라이는 생성에 시간이 걸려 표본 8개)', head: ['변형', '퍼즐 수', '칸 수', '평균 단서', '범위', '칸 대비'], rows: [
            ['클래식', String(G.classic.samples), '81', String(G.classic.mean), `${G.classic.min}~${G.classic.max}`, ratio(G.classic.mean, 81)],
            ['사무라이', String(G.samurai.samples), '369', String(G.samurai.mean), `${G.samurai.min}~${G.samurai.max}`, ratio(G.samurai.mean, 369)],
          ] },
          { type: 'p', text: `사무라이 최소 퍼즐의 단서는 평균 ${G.samurai.mean}개로 많아 보이지만, 칸 수에 비하면 ${ratio(G.samurai.mean, 369)}로 클래식(${ratio(G.classic.mean, 81)})보다 조금 낮아요. 겹친 박스의 칸 하나가 두 판의 단서 역할을 하기 때문이에요. 다섯 판을 따로 푸는 것보다 숫자가 덜 필요한 셈이에요.` },
        ],
      },
      {
        id: 'difficulty', title: '난이도 메모',
        blocks: [
          { type: 'list', items: [
            '필요한 기술 자체는 클래식과 같아요. 어려움의 대부분은 크기와 집중력, 그리고 어느 판을 볼지 고르는 판단이에요.',
            '한 번에 풀기보다 시간을 나눠 푸는 사람이 많아요. 종이에 옮겨 연필로 푸는 것을 추천해요.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Wikipedia — Sudoku (Variants)', url: 'https://en.wikipedia.org/wiki/Sudoku#Variants', note: '합체 5(gattai-5)와 사무라이라는 이름' },
      OUR_SCRIPTS.ko,
    ],
  },
  en: {
    meta: {
      title: 'Samurai sudoku — rules, an example and a solving order for five overlapping grids',
      description: 'Samurai sudoku (gattai-5) overlaps five 9×9 grids at their corner boxes. An original 369-cell example, a first move that needs two grids at once, a solving order that uses the shared boxes as bridges, and clue data.',
      keywords: ['samurai sudoku', 'gattai 5', 'gattai sudoku', 'big sudoku', 'sudoku variants'],
    },
    name: 'Samurai sudoku',
    title: 'Samurai sudoku (gattai-5)',
    lead: 'Five sudokus joined at the corners: 369 cells. The shared boxes are bridges that carry information.',
    summary: 'Five 9×9 grids share boxes. The order in which you pass information across them is the key.',
    adds: 'Five 9×9 grids sharing boxes',
    grid: '21×21 (369 cells)',
    intro: [
      'Samurai sudoku overlaps five 9×9 grids in an X shape. The four corner boxes of the centre grid are the same cells as the inner corner boxes of the four outer grids, so there are 369 cells, not 405. In Japan it is called gattai-5 ("five merged"); the name "samurai" comes from British and Australian newspapers.',
      'The rules are those of classic sudoku, but the puzzle is built so that the grids do not solve separately. No single grid pins down its answer; progress usually needs information brought in from a neighbour through a shared box.',
    ],
    rules: [
      'Each of the five 9×9 grids follows the classic rules (1–9 once per row, column and 3×3 box).',
      'Cells of a shared box (the centre grid’s corners) belong to two grids at once and must obey both.',
      'Rows and columns only count within their own grid. Two grids on the same horizontal line are separate rows.',
    ],
    exampleNote: 'The example starts with 99 digits. On a narrow screen, slide the board sideways. Start in the grid with the most digits.',
    sections: [
      {
        id: 'first-move', title: 'First move: a cell that needs two grids',
        blocks: [
          { type: 'p', text: 'r7c8 is in the bottom-right box of the top-left grid, which is also the top-left box of the centre grid. In the top-left grid, row 7 has 2 and 8 and column 8 has 5, 4, 9, 6 and 1, leaving 3 and 7. But the cell is also in the centre grid’s first row, which has a 7 (r7c10). So it is **3**.' },
          { type: 'figure', node: wide('r7c8: the top-left grid’s row and column plus the centre grid’s row leave 3'), caption: 'Yellow: row 7 and column 8 of the top-left grid. Red: the 7 in the same row of the centre grid. One grid alone does not settle this cell.' },
        ],
      },
      {
        id: 'technique', title: 'The variant’s own technique: shared boxes as bridges',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**Start with the grid that has the most digits**: count the clues in each of the five grids and start with the richest. Its shared box usually fills first.',
            '**Fill a shared box, then cross over**: digits in a shared box are clues for both grids. Each completed box gives the neighbouring grid new information in three rows and three columns.',
            '**Stuck in one grid? Switch grids**: rather than forcing advanced techniques in one grid, finding easy moves elsewhere to fill a shared box is usually quicker.',
            '**The centre grid often falls last**: all four of its corners are shared, so once the outer grids progress, the centre opens up by itself.',
          ] },
          { type: 'callout', tone: 'warn', title: 'A common mistake', text: 'It is easy to read two grids on the same line as one row. Row 1, for example, runs through both the top-left and top-right grids, but those are different rows, and the same digit may appear in both.' },
        ],
      },
      {
        id: 'data', title: 'Clue data',
        blocks: [
          { type: 'table', caption: 'Clues in minimal puzzles (samurai takes long to generate: 8 samples)', head: ['Variant', 'Puzzles', 'Cells', 'Mean clues', 'Range', 'Per cell'], rows: [
            ['Classic', String(G.classic.samples), '81', String(G.classic.mean), `${G.classic.min}–${G.classic.max}`, ratio(G.classic.mean, 81)],
            ['Samurai', String(G.samurai.samples), '369', String(G.samurai.mean), `${G.samurai.min}–${G.samurai.max}`, ratio(G.samurai.mean, 369)],
          ] },
          { type: 'p', text: `Minimal samurai puzzles kept ${G.samurai.mean} clues on average. That looks like a lot, but per cell it is ${ratio(G.samurai.mean, 369)}, a little below classic (${ratio(G.classic.mean, 81)}), because a digit in a shared box is a clue for two grids. Five joined grids need fewer digits than five separate ones.` },
        ],
      },
      {
        id: 'difficulty', title: 'Difficulty notes',
        blocks: [
          { type: 'list', items: [
            'The techniques are the classic ones. Most of the difficulty is size, concentration and judging which grid to look at.',
            'Many people solve it over several sittings. Copying it onto paper and using a pencil is recommended.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Wikipedia — Sudoku (Variants)', url: 'https://en.wikipedia.org/wiki/Sudoku#Variants', note: 'gattai-5 and the name samurai' },
      OUR_SCRIPTS.en,
    ],
  },
};

export default samurai;
