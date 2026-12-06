// 부등호 스도쿠 (Greater-than sudoku) — a sign between every two neighbouring cells of a box.
import type { LabVariant } from '../types';
import { STATS } from '../data/stats';
import { EXAMPLES } from '../data/puzzles';
import { OUR_SCRIPTS, UPDATED, at, draw, frag } from '../figs';

const G = STATS.variantGivens.inequality;
const ex = EXAMPLES.inequality.fig;

// Box 1 of the example on its own, with each cell's range from the signs alone: a cell that must be larger than
// k other cells of the box (directly or through a chain) is at least k+1; one that must be smaller than k is at most 9−k.
const BOX = [1, 2, 3].flatMap((r) => [1, 2, 3].map((c) => at(r, c)));
const signs = (ex.ineq ?? []).filter((q) => BOX.includes(q.a) && BOX.includes(q.b)).map((q) => ({ a: BOX.indexOf(q.a), b: BOX.indexOf(q.b), lt: q.lt }));
const smaller: number[][] = Array.from({ length: 9 }, () => []);
const larger: number[][] = Array.from({ length: 9 }, () => []);
for (const q of signs) {
  const [lo, hi] = q.lt ? [q.a, q.b] : [q.b, q.a];
  smaller[hi].push(lo);
  larger[lo].push(hi);
}
const reach = (start: number, adj: number[][]) => {
  const seen = new Set<number>();
  const stack = [...adj[start]];
  while (stack.length) { const x = stack.pop()!; if (!seen.has(x)) { seen.add(x); stack.push(...adj[x]); } }
  return seen.size;
};
const ranges = Array.from({ length: 9 }, (_, i) => [1 + reach(i, smaller), 9 - reach(i, larger)]);
const boxFig = frag(3, 3, '.........', { ineq: signs, notes: ranges.map(([lo, hi], cell) => ({ cell, text: lo === hi ? String(lo) : `${lo}–${hi}` })) });
const fixed = ranges.filter(([lo, hi]) => lo === hi).length;
const widest = ranges.reduce((m, [lo, hi]) => Math.max(m, hi - lo + 1), 0);

const greaterThan: LabVariant = {
  slug: 'greater-than',
  family: 'relation',
  updated: UPDATED,
  example: 'inequality',
  step: 14,
  effort: 4,
  related: ['thermo', 'kropki', 'consecutive'],
  ko: {
    meta: {
      title: '부등호 스도쿠 — 규칙, 예제, 부등호 사슬로 범위 정하기 | 스도쿠 연구소',
      description: '박스 안 이웃한 칸마다 부등호가 있는 부등호 스도쿠(Greater-than sudoku). 직접 만든 숫자 1개짜리 예제, 부등호 사슬로 칸마다 범위를 계산하는 법, 무작위 최소 퍼즐에서 숫자 0개로 풀린 비율, 후토시키와의 관계를 정리했어요.',
      keywords: ['부등호 스도쿠', 'greater than sudoku', '부등호 퍼즐', '후토시키', 'futoshiki', '스도쿠 변형'],
    },
    name: '부등호 스도쿠',
    title: '부등호 스도쿠',
    lead: '박스 안의 모든 이웃 사이에 크다·작다 표시. 숫자 하나로 시작하는 퍼즐이에요.',
    summary: '박스 안 이웃마다 부등호. 사슬을 따라 칸마다 범위를 세는 게 핵심이에요.',
    adds: '박스 안 이웃마다 부등호',
    grid: '9×9',
    intro: [
      '부등호 스도쿠는 각 3×3 박스 안에서 가로·세로로 이웃한 두 칸 사이에 부등호를 그려 둔 변형이에요. 박스 하나에 이웃 경계가 12개씩이니 판 전체에 부등호가 108개예요. 박스 경계를 넘는 이웃 사이에는 표시가 없어요.',
      '부등호는 숫자의 순서만 알려 줘요. 그런데 박스 안 아홉 칸은 1~9를 하나씩 가지니, 순서를 충분히 알면 숫자가 정해져요. 그래서 이 변형은 숫자가 거의, 또는 전혀 주어지지 않는 경우가 많아요.',
    ],
    rules: [
      '클래식 스도쿠의 규칙을 모두 지켜요.',
      '박스 안 이웃한 두 칸 사이의 부등호는 어느 쪽 숫자가 더 큰지 알려 줘요. 뾰족한 쪽이 작은 숫자예요.',
      '박스 안의 모든 이웃 사이에 부등호가 있어요.',
    ],
    exampleNote: `예제는 숫자 1개(1행 8열의 2)와 부등호 ${ex.ineq?.length ?? 0}개로 시작해요. 박스마다 가장 작은 칸과 가장 큰 칸을 먼저 찾아보세요.`,
    sections: [
      {
        id: 'chains', title: '변형만의 기술: 사슬로 범위 세기',
        blocks: [
          { type: 'p', text: '박스 안에서 어떤 칸이 부등호를 따라(직접이든, 사슬을 거쳐서든) **k개의 칸보다 커야 한다면**, 그 칸은 적어도 k+1이에요. 그 k칸은 같은 박스라 모두 다른 숫자니까요. 반대로 k개의 칸보다 작아야 한다면 많아야 9−k예요. 이 두 수를 세면 숫자 하나 없이도 칸마다 범위가 나와요.' },
          { type: 'figure', node: draw(boxFig, '예제 왼쪽 위 박스: 부등호만으로 계산한 칸별 범위', 240), caption: `예제의 왼쪽 위 박스를 떼어 내 부등호만으로 범위를 계산했어요(프로그램이 계산한 값). 이 박스만으로 정해지는 칸이 ${fixed}개, 가장 넓은 범위는 숫자 ${widest}개예요.` },
          { type: 'list', items: [
            '**가장 작은 칸 찾기**: 박스에서 모든 이웃보다 작은 칸(부등호가 모두 그 칸을 향해 뾰족한 칸)만 1이 될 수 있어요. 그런 칸이 하나뿐이면 그 칸이 1이에요. 9도 마찬가지예요.',
            '**행·열과 겹치기**: 범위는 박스 안의 정보예요. 같은 행·열의 숫자로 범위를 더 자르면, 범위가 넓던 칸도 금방 하나로 줄어요.',
            '**박스 경계 넘기**: 박스 경계에는 부등호가 없어서 박스끼리의 정보는 행과 열을 통해서만 오가요. 한 박스가 풀리면 같은 행·열의 이웃 박스로 넘어가세요.',
          ] },
        ],
      },
      {
        id: 'data', title: '숫자가 몇 개나 필요할까',
        blocks: [
          { type: 'p', text: `부등호 108개를 모두 그린 무작위 퍼즐에서 숫자를 지워 최소 퍼즐 ${G.samples}개를 만들었어요. 남은 숫자는 평균 **${G.mean}개**(${G.min}~${G.max}개)였고, **${G.zero}개는 숫자 0개**로 답이 하나였어요. 또 최소 퍼즐 ${G.noGuess}개(${Math.round((G.noGuess / G.samples) * 100)}%)는 찍지 않고 기본 추론만으로 끝까지 풀렸어요.` },
          { type: 'p', text: '흥미롭게도 연속 스도쿠처럼 "숫자를 뒤집는" 대칭 문제는 없어요. d를 10−d로 바꾸면 모든 부등호가 반대가 되니, 같은 부등호를 만족하는 두 번째 답이 되지 않거든요. 숫자가 필요한 경우는 부등호의 순서만으로는 박스 사이 정보를 다 연결하지 못할 때예요.' },
        ],
      },
      {
        id: 'history', title: '후토시키와의 관계',
        blocks: [
          { type: 'p', text: '부등호로 숫자의 크기를 알려 주는 퍼즐로는 일본의 **후토시키(不等式, "부등식")**가 잘 알려져 있어요. 후토시키는 세토 타마키(Tamaki Seto)가 2001년에 만든 퍼즐로 알려져 있고, 박스 없이 행과 열만 있는 라틴 방진에 부등호 몇 개를 그려요. 부등호 스도쿠는 그 아이디어를 스도쿠의 박스 구조에 옮겨, 박스 안의 모든 이웃에 부등호를 그린 형태예요.' },
        ],
      },
      {
        id: 'difficulty', title: '난이도 메모',
        blocks: [
          { type: 'list', items: [
            '부등호의 방향을 헷갈리는 것이 가장 흔한 실수예요. "뾰족한 쪽이 작다"를 기억하세요.',
            '처음엔 박스마다 범위를 적는 데 시간이 걸리지만, 일단 적고 나면 행·열 정보와 겹쳐 빠르게 풀려요.',
            '크기 순서를 다루는 가벼운 변형으로 [서모 스도쿠](/lab/sudoku/thermo)를 먼저 해 보면 사슬 감각을 익히기 좋아요.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Wikipedia — Futoshiki', url: 'https://en.wikipedia.org/wiki/Futoshiki', note: '이름의 뜻, 세토 타마키(2001)' },
      OUR_SCRIPTS.ko,
    ],
  },
  en: {
    meta: {
      title: 'Greater-than sudoku — rules, a one-digit example, and computing ranges from sign chains',
      description: 'Greater-than sudoku puts a sign between every pair of neighbouring cells inside each box. An original example with a single digit, how to compute each cell’s range from chains of signs, how many random minimal puzzles needed no digits, and its relation to futoshiki.',
      keywords: ['greater than sudoku', 'inequality sudoku', 'futoshiki', 'comparison sudoku', 'sudoku variants'],
    },
    name: 'Greater-than sudoku',
    title: 'Greater-than sudoku',
    lead: 'A greater/less sign between every pair of neighbours in each box. A puzzle that starts from one digit.',
    summary: 'A sign between neighbours in each box. Counting along chains gives each cell a range.',
    adds: 'Signs between neighbours in each box',
    grid: '9×9',
    intro: [
      'Greater-than sudoku draws an inequality sign between every two horizontally or vertically adjacent cells inside each 3×3 box. A box has 12 such borders, so the board has 108 signs. Neighbours across a box border have no sign.',
      'Signs only give the order of digits. But the nine cells of a box hold 1–9 once each, so enough order fixes the digits. That is why this variant often gives few or no digits at all.',
    ],
    rules: [
      'All the classic rules apply.',
      'A sign between two neighbouring cells of a box says which digit is larger. The pointed end faces the smaller digit.',
      'Every pair of neighbours inside a box has a sign.',
    ],
    exampleNote: `The example starts with one digit (the 2 at r1c8) and ${ex.ineq?.length ?? 0} signs. In each box, look for the smallest and the largest cell first.`,
    sections: [
      {
        id: 'chains', title: 'The variant’s own technique: counting along chains',
        blocks: [
          { type: 'p', text: 'If, following the signs inside a box (directly or through a chain), a cell **must be larger than k other cells**, it is at least k+1: those k cells are in the same box, so their digits all differ. Likewise, a cell that must be smaller than k cells is at most 9−k. Count both and every cell gets a range without a single digit.' },
          { type: 'figure', node: draw(boxFig, 'The example’s top-left box: each cell’s range from the signs alone', 240), caption: `The top-left box of the example, on its own, with ranges computed from the signs alone (by program). ${fixed} cells are fixed by this box alone; the widest range has ${widest} digits.` },
          { type: 'list', items: [
            '**Find the smallest cell**: only a cell smaller than all its neighbours (every sign pointing at it) can be 1. If there is just one such cell, it is 1. The same goes for 9.',
            '**Overlap with lines**: the ranges are box information. Cut them further with the digits in the same row and column and even wide ranges soon collapse to one digit.',
            '**Crossing boxes**: there are no signs on box borders, so information passes between boxes only through rows and columns. When a box is solved, move to its neighbours along those lines.',
          ] },
        ],
      },
      {
        id: 'data', title: 'How many digits are needed',
        blocks: [
          { type: 'p', text: `With all 108 signs drawn, we reduced ${G.samples} random puzzles to minimal ones. They kept **${G.mean} digits** on average (${G.min}–${G.max}), and **${G.zero} needed zero digits**. ${G.noGuess} of them (${Math.round((G.noGuess / G.samples) * 100)}%) could be finished with basic deductions alone, without guessing.` },
          { type: 'p', text: 'Interestingly, there is no "flipped digits" problem as in consecutive sudoku. Replacing d with 10−d reverses every sign, so it does not give a second answer to the same signs. Digits are needed when the order inside boxes cannot connect all the information between boxes.' },
        ],
      },
      {
        id: 'history', title: 'Relation to futoshiki',
        blocks: [
          { type: 'p', text: 'The best-known puzzle that uses inequality signs is the Japanese **futoshiki** (不等式, "inequality"). It is credited to Tamaki Seto in 2001 and draws a few signs on a Latin square: rows and columns only, no boxes. Greater-than sudoku moves that idea onto sudoku’s box structure, with a sign between every pair of neighbours inside each box.' },
        ],
      },
      {
        id: 'difficulty', title: 'Difficulty notes',
        blocks: [
          { type: 'list', items: [
            'The most common mistake is reading a sign the wrong way round. Remember: the pointed end faces the smaller digit.',
            'Writing ranges for every box takes time at first, but once written they overlap with rows and columns and the puzzle moves fast.',
            'For a lighter variant about order, try [thermo sudoku](/lab/sudoku/thermo) first to get a feel for chains.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Wikipedia — Futoshiki', url: 'https://en.wikipedia.org/wiki/Futoshiki', note: 'the name’s meaning, Tamaki Seto (2001)' },
      OUR_SCRIPTS.en,
    ],
  },
};

export default greaterThan;
