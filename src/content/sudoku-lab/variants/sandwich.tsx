// 샌드위치 스도쿠 — the sum between 1 and 9; the exact distribution over all 9! rows.
import type { LabVariant } from '../types';
import { STATS } from '../data/stats';
import { OUR_SCRIPTS, UPDATED, draw, frag } from '../figs';

const SW = STATS.sandwich;
const G = STATS.variantGivens.sandwich;
const pct = (n: number) => `${Math.round((n / SW.total) * 1000) / 10}%`;
const fmt = (n: number) => n.toLocaleString('en-US');
const lens = (s: number, loc: 'ko' | 'en') => {
  const l = SW.lengths[s];
  if (!l.length) return loc === 'ko' ? '불가능' : 'impossible';
  return l.map((k) => (loc === 'ko' ? `${k}칸` : `${k}`)).join(loc === 'ko' ? ' · ' : ', ');
};
const distRows = (loc: 'ko' | 'en') => SW.counts.map((n, s) => [String(s), lens(s, loc), n ? `${fmt(n)} (${pct(n)})` : '0']);
const nonzero = SW.counts.map((n, s) => ({ n, s })).filter((x) => x.s > 0 && x.n > 0);
const topN = Math.max(...nonzero.map((x) => x.n));
const tops = nonzero.filter((x) => x.n === topN).map((x) => x.s);

const sum0 = frag(1, 9, '. . . . . . . . .', { sandwich: { rows: [0], cols: Array(9).fill(null) }, notes: [{ cell: 3, text: '1 9' }, { cell: 4, text: '9 1' }], highlight: [3, 4] });
const sum35 = frag(1, 9, '. . . . . . . . .', { sandwich: { rows: [35], cols: Array(9).fill(null) }, highlight: [0, 8], notes: [{ cell: 0, text: '1 9' }, { cell: 8, text: '1 9' }] });
const sum2 = frag(1, 9, '. . 1 . . . . . .', { sandwich: { rows: [2], cols: Array(9).fill(null) }, highlight: [0, 1, 3, 4], placed: [], notes: [{ cell: 0, text: '9' }, { cell: 1, text: '2' }, { cell: 3, text: '2' }, { cell: 4, text: '9' }] });

const sandwich: LabVariant = {
  slug: 'sandwich',
  family: 'sum',
  updated: UPDATED,
  example: 'sandwich',
  step: 11,
  effort: 4,
  related: ['killer', 'arrow', 'classic'],
  ko: {
    meta: {
      title: '샌드위치 스도쿠 — 규칙, 예제, 362,880가지 줄로 계산한 샌드위치 합의 분포 | 스도쿠 연구소',
      description: '각 줄에서 1과 9 사이 숫자의 합이 주어지는 샌드위치 스도쿠. 직접 만든 예제와 함께 합 0·35·2 같은 특별한 합을 읽는 법, 1~9를 늘어놓는 362,880가지 전체로 계산한 합의 분포와 사이 칸 수 표를 정리했어요.',
      keywords: ['샌드위치 스도쿠', 'sandwich sudoku', '샌드위치 스도쿠 푸는 법', '샌드위치 합', '스도쿠 변형'],
    },
    name: '샌드위치 스도쿠',
    title: '샌드위치 스도쿠',
    lead: '1과 9를 빵으로, 그 사이를 속으로. 판 밖의 숫자는 속재료의 합이에요.',
    summary: '줄 밖의 숫자 = 그 줄에서 1과 9 사이 숫자의 합. 362,880가지 줄로 합의 분포를 셌어요.',
    adds: '1과 9 사이의 합 (판 밖)',
    grid: '9×9',
    intro: [
      '샌드위치 스도쿠는 판 바깥, 행의 왼쪽과 열의 위쪽에 숫자를 적어 둔 변형이에요. 그 숫자는 해당 줄에서 **1과 9 사이에 끼어 있는 숫자들의 합**이에요. 1과 9가 빵이고, 사이의 숫자가 속재료인 샌드위치라는 비유예요. 1과 9 중 어느 쪽이 먼저 오든 상관없어요.',
      '합 하나가 두 가지를 동시에 품고 있어요. 1과 9가 얼마나 떨어져 있는지(사이 칸 수)와, 그 사이에 어떤 숫자가 있는지예요. 그래서 이 변형은 "어떤 길이가 가능한가"를 먼저 따지는 것이 핵심이에요.',
    ],
    rules: [
      '클래식 스도쿠의 규칙을 모두 지켜요.',
      '판 밖의 숫자는 그 행(또는 열)에서 1과 9 사이에 있는 숫자들의 합이에요.',
      '1과 9가 바로 붙어 있으면 합은 0이에요. 숫자가 적혀 있지 않은 줄에는 정보가 없어요.',
    ],
    exampleNote: `예제는 숫자 ${18}개와 줄 합 9개로 시작해요. 합 0인 줄(2행)과 합이 큰 줄(1행 27, 4열 24)부터 보세요.`,
    sections: [
      {
        id: 'special', title: '변형만의 기술: 특별한 합 읽기',
        blocks: [
          { type: 'h3', text: '합 0: 1과 9가 붙어 있어요' },
          { type: 'figure', node: draw(sum0, '합 0: 1과 9는 이웃한 두 칸', 420), caption: '사이에 아무것도 없으니 1과 9는 붙어 있어요. 같은 줄의 다른 단서와 함께 보면 어디에 붙는지 금방 좁혀져요.' },
          { type: 'h3', text: '합 35: 1과 9가 양 끝에 있어요' },
          { type: 'figure', node: draw(sum35, '합 35: 1과 9는 줄의 양 끝', 420), caption: '2+3+…+8 = 35이니, 사이에 나머지 일곱 숫자가 모두 들어가야 해요. 그러려면 1과 9가 줄의 양 끝에 있어야 해요.' },
          { type: 'h3', text: '작은 합: 사이 칸 수가 하나로 정해져요' },
          { type: 'p', text: '사이의 숫자는 2~8 중에서만 올 수 있어요. 합 2·3·4는 사이 칸이 정확히 하나(그 숫자 자체)뿐이에요. 아래 줄에서 합이 2이고 1이 3열에 있다면, 9는 1열이나 5열, 2는 그 사이 칸(2열이나 4열)이에요.' },
          { type: 'figure', node: draw(sum2, '합 2: 1 옆에 2, 그 옆에 9', 420), caption: '합 2인 사이는 "2" 한 칸뿐이에요. 1의 왼쪽이면 2열=2, 1열=9. 오른쪽이면 4열=2, 5열=9.' },
          { type: 'callout', tone: 'tip', title: '합 1과 합 34는 나오지 않아요', text: '사이 숫자는 2 이상이니 합 1은 불가능하고, 합 34는 2~8 일곱 개(35)에서 하나를 빼야 하는데 그러면 빠진 숫자만큼 작아져서 33 이하가 돼요. 이 두 합은 퍼즐에 절대 나오지 않아요.' },
        ],
      },
      {
        id: 'distribution', title: '합은 얼마나 자주 나올까 (전수 계산)',
        lead: `1~9를 한 줄에 늘어놓는 방법 ${fmt(SW.total)}가지(9!)를 모두 만들어 샌드위치 합을 셌어요. 스도쿠 완성 격자의 한 줄은 이 배치들이 고르게 나오므로, 이 분포가 곧 "무작위 퍼즐의 한 줄"의 분포예요.`,
        blocks: [
          { type: 'p', text: `가장 흔한 합은 단연 **0**(${pct(SW.counts[0])})이에요. 1과 9가 붙어 있을 확률이 2/9로 꽤 크기 때문이에요. 0을 빼면 ${tops.join('과 ')}이 가장 흔하고(각 ${pct(topN)}), 합이 커질수록 드물어져요. 35는 ${pct(SW.counts[35])}로, 1과 9가 양 끝에 오는 경우(2/72)와 정확히 같아요.` },
          { type: 'table', caption: `샌드위치 합의 분포와 가능한 사이 칸 수 (${fmt(SW.total)}가지 전수, scripts/sudoku-lab/stats.ts)`, head: ['합', '가능한 사이 칸 수', '줄 수 (비율)'], rows: distRows('ko') },
          { type: 'p', text: '"가능한 사이 칸 수"가 하나뿐인 합이 실전에서 가장 쓸모 있어요. 2~4는 1칸, 31~33은 6칸, 35는 7칸으로 1과 9의 간격이 바로 정해져요. 반대로 14·15나 20·21처럼 세 가지 길이가 가능한 합은 다른 단서와 함께 봐야 해요.' },
        ],
      },
      {
        id: 'data', title: '단서 데이터',
        blocks: [
          { type: 'p', text: `18개 줄 합을 모두 주고 숫자를 지워 만든 최소 퍼즐 ${G.samples}개는 숫자가 평균 **${G.mean}개**(${G.min}~${G.max}개)만 남았어요. 클래식(${STATS.variantGivens.classic.mean}개)보다 훨씬 적어요. 줄 합 18개가 그만큼 많은 정보를 담고 있다는 뜻이에요. 예제는 반대로 줄 합 중 꼭 필요한 것만 남기고(9개) 숫자를 조금 더 주는 쪽으로 만들었어요.` },
        ],
      },
      {
        id: 'history', title: '알려진 계기',
        blocks: [
          { type: 'p', text: '샌드위치 스도쿠는 2019년 영국 가디언의 퍼즐 칼럼(Alex Bellos)에 "새 퍼즐이 화제가 되고 있다"는 내용으로 소개되면서 널리 알려졌어요. 처음 누가 고안했는지에 대해서는 확인할 수 있는 자료를 찾지 못해 적지 않았어요.' },
        ],
      },
    ],
    refs: [
      { title: 'Alex Bellos, "Can you solve it? Sandwich sudoku – a new puzzle goes viral", The Guardian (2019)', note: '샌드위치 스도쿠를 널리 알린 칼럼' },
      OUR_SCRIPTS.ko,
    ],
  },
  en: {
    meta: {
      title: 'Sandwich sudoku — rules, an example, and the sandwich-sum distribution over all 362,880 rows',
      description: 'Sandwich sudoku gives the sum of the digits between 1 and 9 in each line. With an original example: reading special sums like 0, 35 and 2, and the exact sum distribution and gap lengths over all 362,880 arrangements of 1–9.',
      keywords: ['sandwich sudoku', 'sandwich sudoku rules', 'sandwich sums', 'how to solve sandwich sudoku', 'sudoku variants'],
    },
    name: 'Sandwich sudoku',
    title: 'Sandwich sudoku',
    lead: '1 and 9 are the bread, the digits between them the filling. The number outside is the filling’s sum.',
    summary: 'Clue outside = sum of the digits between 1 and 9 in that line. We counted all 362,880 lines.',
    adds: 'Sum between 1 and 9 (outside)',
    grid: '9×9',
    intro: [
      'Sandwich sudoku writes numbers outside the board, left of the rows and above the columns. Each is the **sum of the digits sandwiched between the 1 and the 9** of that line: 1 and 9 are the bread, the digits between them the filling. Either the 1 or the 9 may come first.',
      'One sum holds two facts at once: how far apart 1 and 9 are (the gap length) and which digits sit between them. So the key in this variant is to work out first which gap lengths are possible.',
    ],
    rules: [
      'All the classic rules apply.',
      'A number outside the board is the sum of the digits between the 1 and the 9 of that row (or column).',
      'If 1 and 9 are adjacent the sum is 0. A line with no number gives no information.',
    ],
    exampleNote: 'The example starts with 18 digits and 9 line sums. Start with the 0 line (row 2) and the big sums (27 on row 1, 24 on column 4).',
    sections: [
      {
        id: 'special', title: 'The variant’s own technique: reading special sums',
        blocks: [
          { type: 'h3', text: 'Sum 0: 1 and 9 touch' },
          { type: 'figure', node: draw(sum0, 'Sum 0: 1 and 9 are neighbours', 420), caption: 'Nothing is between them, so 1 and 9 are adjacent. With the line’s other clues, where they touch narrows down quickly.' },
          { type: 'h3', text: 'Sum 35: 1 and 9 at the ends' },
          { type: 'figure', node: draw(sum35, 'Sum 35: 1 and 9 at the two ends', 420), caption: '2+3+…+8 = 35, so all seven other digits must be between them, which puts 1 and 9 at the two ends of the line.' },
          { type: 'h3', text: 'Small sums: the gap length is fixed' },
          { type: 'p', text: 'Only 2–8 can be in the filling. Sums 2, 3 and 4 have a gap of exactly one cell (that digit). In the row below, with sum 2 and the 1 in column 3, the 9 is in column 1 or 5 and the 2 is the cell between (column 2 or 4).' },
          { type: 'figure', node: draw(sum2, 'Sum 2: a 2 next to the 1, then the 9', 420), caption: 'A filling of 2 is a single cell holding 2. Left of the 1: c2 = 2, c1 = 9. Right of it: c4 = 2, c5 = 9.' },
          { type: 'callout', tone: 'tip', title: 'Sums 1 and 34 never appear', text: 'Filling digits are at least 2, so 1 is impossible. 34 would need all of 2–8 (35) minus one digit, which drops the sum to 33 or less. Neither can ever be a clue.' },
        ],
      },
      {
        id: 'distribution', title: 'How often each sum occurs (exhaustive)',
        lead: `We generated all ${fmt(SW.total)} (9!) ways to lay 1–9 out in a line and counted the sandwich sums. Every arrangement is equally likely as a line of a completed sudoku grid, so this is the distribution for "a line of a random puzzle".`,
        blocks: [
          { type: 'p', text: `By far the most common sum is **0** (${pct(SW.counts[0])}): 1 and 9 are adjacent with probability 2/9. Apart from 0, ${tops.join(' and ')} are the most common (${pct(topN)} each), and sums get rarer as they grow. 35 occurs ${pct(SW.counts[35])} of the time, exactly the chance that 1 and 9 sit at the two ends (2/72).` },
          { type: 'table', caption: `Sandwich-sum distribution and possible gap lengths (all ${fmt(SW.total)}, scripts/sudoku-lab/stats.ts)`, head: ['Sum', 'Possible gap (cells)', 'Lines (share)'], rows: distRows('en') },
          { type: 'p', text: 'Sums with a single possible gap length are the most useful in play: 2–4 mean one cell, 31–33 six cells and 35 seven cells, so the distance between 1 and 9 is known at once. Sums like 14–15 or 20–21, with three possible lengths, need other clues alongside.' },
        ],
      },
      {
        id: 'data', title: 'Clue data',
        blocks: [
          { type: 'p', text: `With all 18 line sums given, ${G.samples} minimal puzzles kept only **${G.mean} digits** on average (${G.min}–${G.max}), far fewer than classic (${STATS.variantGivens.classic.mean}). The 18 sums carry that much information. Our example goes the other way: it keeps only the sums it needs (9) and gives a few more digits.` },
        ],
      },
      {
        id: 'history', title: 'How it became known',
        blocks: [
          { type: 'p', text: 'Sandwich sudoku became widely known in 2019, when Alex Bellos’s puzzle column in The Guardian presented it as a new puzzle going viral. We could not find a reliable source on who first devised it, so we do not name one.' },
        ],
      },
    ],
    refs: [
      { title: 'Alex Bellos, "Can you solve it? Sandwich sudoku – a new puzzle goes viral", The Guardian (2019)', note: 'the column that made it widely known' },
      OUR_SCRIPTS.en,
    ],
  },
};

export default sandwich;
