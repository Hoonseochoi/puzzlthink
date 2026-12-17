// 퍼즐의 게임이론: 켄켄 — a Latin square plus cage arithmetic, solved as constraint propagation.
// Every number comes from scripts/game-theory/kenken-propagation.ts via ../data/kenken-propagation.ts (Latin squares
// counted by search; boards from the game's own generator, src/lib/kenken.ts; no player data).
// The worked 4×4 board is src/lib/kenken.ts generate(4, 20) (checked: one answer).
import type { GTArticle } from '../types';
import { GroupedBars } from '@/components/game-theory/GTSolvedCharts';
import { GridFigure, type GridCell } from '@/components/game-theory/GTPuzzleBoards';
import { KENKEN_GT } from '../data/kenken-propagation';

type Loc = 'ko' | 'en';
const [K4, K5, K6] = KENKEN_GT.sizes;
const [L4, L5, L6] = KENKEN_GT.latin;
const pct = (v: number) => `${Math.round(v * 100)}%`;
const n = (v: number) => v.toLocaleString('en-US');

// generate(4, 20): answer 4132 / 3241 / 2314 / 1423.
const ANSWER = [4, 1, 3, 2, 3, 2, 4, 1, 2, 3, 1, 4, 1, 4, 2, 3];
const CAGES = [
  { cells: [0, 4], label: '1−' }, { cells: [1, 2], label: '3÷' }, { cells: [3, 7], label: '2×' },
  { cells: [5, 9, 13], label: '9+' }, { cells: [6, 10], label: '5+' }, { cells: [8, 12], label: '1−' },
  { cells: [11], label: '4' }, { cells: [14, 15], label: '5+' },
];
// What each cage allows on its own (no rows or columns yet).
const cageOnly: GridCell[] = ANSWER.map((_, i) => (
  i === 11 ? { t: 4, tone: 'new' } : [1, 2].includes(i) ? { sub: '1·3' } : [3, 7].includes(i) ? { sub: '1·2' } : [5, 9, 13].includes(i) ? { sub: '2·3·4' } : {}
));
// The chain in the text: 4 → 3 → 2 → 4 → 3 → 2 → 1, then the rest.
const CHAIN = [11, 15, 14, 0, 4, 3, 7];
const chainDone: GridCell[] = ANSWER.map((v, i) => (CHAIN.includes(i) ? { t: v, tone: i === 11 ? undefined : 'new' } : [1, 2].includes(i) ? { sub: '1·3' } : [5, 9, 13].includes(i) ? { sub: '2·3·4' } : {}));

const TWO = KENKEN_GT.twoCell.filter((t) => t.pairs.length === 1);
const twoRows = (loc: Loc) => (['+', '-', '×', '÷'] as const).map((op) => {
  const list = TWO.filter((t) => t.op === op);
  const sym = op === '-' ? '−' : op;
  return [
    loc === 'ko' ? { '+': '덧셈', '-': '뺄셈', '×': '곱셈', '÷': '나눗셈' }[op] : { '+': 'sum', '-': 'difference', '×': 'product', '÷': 'quotient' }[op],
    list.map((t) => `${t.target}${sym}`).join(', '),
    list.map((t) => `${t.target}${sym} = ${t.pairs[0].replace('·', ', ')}`).slice(0, 2).join(' · '),
  ];
});
const candChart = (loc: Loc) => (
  <GroupedBars
    title={loc === 'ko' ? '칸 하나의 평균 후보 수' : 'Average candidates per cell'}
    series={[
      { label: loc === 'ko' ? '처음' : 'Start', color: '#9aa4b8' },
      { label: loc === 'ko' ? '우리만 따로' : 'Each cage alone', color: '#c98500' },
      { label: loc === 'ko' ? '우리 + 행·열 전파' : 'Cages + rows and columns', color: '#3987e5' },
    ]}
    rows={[K4, K5, K6].map((k) => ({ label: `${k.n}×${k.n}`, values: [k.candidates.start, k.candidates.cage, k.candidates.both] }))}
    unit=""
    digits={1}
    max={6}
    note={loc === 'ko' ? `크기마다 ${K4.boards}판, 게임과 같은 생성기. 행·열 규칙만으로는 빈 판에서 아무것도 지워지지 않아요.` : `${K4.boards} boards per size from the game’s own generator. Rows and columns alone remove nothing from an empty board.`}
  />
);
const ruleRows = (loc: Loc) => {
  const names = loc === 'ko'
    ? { given: '한 칸짜리 우리', cage: '우리 계산 (놓인 숫자 포함)', hidden: '행·열에 자리가 하나뿐', single: '후보가 하나뿐', probe: '한 수 가정' }
    : { given: 'one-cell cage', cage: 'cage arithmetic (with placed numbers)', hidden: 'one place left in a line', single: 'one candidate left', probe: 'what-if' };
  return (['given', 'cage', 'hidden', 'probe'] as const).map((k) => [names[k], pct(K4.ruleShare[k]), pct(K5.ruleShare[k]), pct(K6.ruleShare[k])]);
};

const article: GTArticle = {
  slug: 'kenken-constraint-propagation',
  category: 'puzzles',
  updated: '2026-12-17',
  games: ['kenken'],
  related: ['kakuro-sum-partitions', 'light-up-np-complete', 'hitori-nurikabe-connectivity', 'slitherlink-inside-outside'],
  ko: {
    meta: {
      title: '켄켄은 제약 전파 퍼즐이다 — 라틴 방진과 우리 계산이 서로를 좁히는 법 | 퍼즐의 게임이론',
      description: `켄켄은 라틴 방진(행·열마다 한 번씩) 위에 우리(cage) 계산을 얹은 퍼즐이에요. 4×4 라틴 방진 ${n(L4.total)}개부터 6×6 ${n(L6.total)}개까지 직접 세고, 두 칸 우리의 "한 가지뿐인 목표", 4×4 예제, 실제 켄켄 판 ${K4.boards * 3}개에서 두 규칙이 각각 후보를 얼마나 지우는지 정리했어요.`,
      keywords: ['켄켄', '켄켄 공략', 'KenKen', '켄켄 푸는 법', '라틴 방진', '제약 전파', '퍼즐 수학', '퍼즐의 게임이론'],
    },
    title: '켄켄은 제약 전파 퍼즐이다',
    lead: '혼자서는 아무것도 못 지우는 규칙과, 혼자서는 답을 못 내는 규칙. 둘이 만나야 판이 풀려요.',
    intro: [
      '[켄켄](/kenken)은 N×N 칸에 1부터 N까지 넣는 퍼즐이에요. 규칙은 두 층이에요. 아래층은 **라틴 방진**: 행과 열마다 숫자가 한 번씩. 위층은 **우리(cage)**: 굵은 선으로 묶인 칸들의 숫자가 적힌 목표를 그 연산(+, −, ×, ÷)으로 만들어야 해요. 일본의 수학 교사 미야모토 데쓰야가 2004년 무렵 학생들의 계산력과 논리를 기르려고 만든 퍼즐이에요.',
      '이 글은 켄켄을 컴퓨터 과학의 **제약 충족 문제**로 읽어요. 칸마다 "아직 가능한 숫자"의 목록을 두고, 규칙이 그 목록을 줄이고, 줄어든 목록이 다시 다른 규칙을 움직이는 과정, 곧 **제약 전파**예요. 두 층의 규칙이 각각 얼마나 일하는지 실제 판으로 재 봤어요.',
    ],
    summary: '라틴 방진의 개수부터 두 칸 우리 표, 4×4 예제, 실제 판의 후보 수까지: 켄켄의 두 규칙이 서로를 좁혀 가는 제약 전파.',
    sections: [
      {
        id: 'latin',
        title: '아래층: 라틴 방진',
        blocks: [
          { type: 'p', text: '행과 열마다 1~N이 한 번씩 들어간 격자를 라틴 방진이라고 해요. 켄켄의 답은 언제나 라틴 방진이에요. 몇 개나 있을까요? 직접 세어 봤어요.' },
          { type: 'table', caption: '크기별 라틴 방진의 수 (탐색으로 셈)', head: ['크기', '첫 행·열이 1, 2, 3… 순서인 것', '전체'], rows: [L4, L5, L6].map((l) => [`${l.n}×${l.n}`, n(l.reduced), n(l.total)]) },
          { type: 'p', text: `6×6만 해도 ${n(L6.total)}개예요. 켄켄 6×6 판은 이 8억 개 남짓 가운데 **정확히 하나**를 우리 몇 개로 가리켜야 해요. 첫 행과 첫 열을 순서대로 고정한 방진(표준형)을 세고 거기에 행·열 순서를 바꾸는 경우의 수 N!·(N−1)!을 곱하면 전체가 나와요. 4×4와 5×5는 전체를 직접 세어 같은 값을 확인했어요.` },
          { type: 'callout', tone: 'note', title: '라틴 방진 채우기도 NP-완전', text: '일부가 채워진 라틴 방진을 끝까지 채울 수 있는지 판정하는 문제는 NP-완전이에요(찰스 콜번, 1984). 스도쿠와 켄켄이 "일반적으로는" 어려운 이유가 여기 있어요. 출제된 판이 풀리는 건, 사람이 쓸 수 있는 규칙으로 풀리도록 골라 낸 판이기 때문이에요.' },
        ],
      },
      {
        id: 'cages',
        title: '위층: 우리 계산',
        blocks: [
          { type: 'p', text: '우리는 그 칸들에 올 수 있는 숫자 조합을 제한해요. 두 칸 우리는 언제나 같은 행이나 같은 열에 있으니 **같은 숫자를 두 번 쓸 수 없어요.** 그래서 6×6에서 4×는 2·2가 안 되고 1·4 하나뿐이에요.' },
          { type: 'table', caption: '6×6에서 숫자 쌍이 한 가지뿐인 두 칸 우리 목표', head: ['연산', '한 가지뿐인 목표', '예'], rows: twoRows('ko') },
          { type: 'p', text: '곱셈에 "한 가지뿐"이 많은 건 1~6의 곱이 소인수로 잘 갈라지기 때문이에요. 15×는 3·5, 30×는 5·6처럼 5가 들어간 곱은 거의 정체가 바로 드러나요. 반대로 뺄셈 1−은 다섯 쌍(1·2, 2·3 …)이 가능해 혼자서는 거의 아무것도 못 해요.' },
        ],
      },
      {
        id: 'worked',
        title: '예제: 4×4 한 판',
        lead: 'PUZZLTHINK 켄켄의 4×4 생성기가 만든 판 하나예요(답은 하나뿐이에요).',
        blocks: [
          { type: 'figure', node: <GridFigure cols={4} cells={cageOnly} cages={CAGES} label="4×4 켄켄: 우리만 따로 읽은 후보" max={260} />, caption: '우리만 따로 읽은 상태. 3÷는 1·3, 2×는 1·2, 세로 세 칸 9+는 2·3·4만 가능해요(1~4 중 서로 다른 세 수로 9). 한 칸짜리 4는 바로 4예요.' },
          { type: 'list', ordered: true, items: [
            '**오른쪽 열.** 위 두 칸은 2×라서 1·2, 세 번째 칸은 4. 그러면 이 열의 3이 갈 곳은 맨 아래 칸뿐이에요 → **3**.',
            '**아래 오른쪽 5+.** 3이 정해졌으니 짝은 **2**.',
            '**첫 행.** 가운데 두 칸이 3÷(1·3), 오른쪽 칸이 2×(1·2). 4가 갈 곳은 왼쪽 끝뿐이에요 → **4**.',
            '**왼쪽 위 1−.** 4의 짝은 3이나 5인데 5는 없으니 **3**.',
            '**첫 행 오른쪽.** 1과 3은 3÷ 우리가 가져가니 남은 건 2 → **2**, 그 아래는 2×의 짝 **1**.',
          ] },
          { type: 'figure', node: <GridFigure cols={4} cells={chainDone} cages={CAGES} label="4×4 켄켄: 연쇄로 일곱 칸이 정해진 상태" max={260} />, caption: '파란 칸이 위 연쇄로 정해진 칸이에요. 행·열 규칙과 우리 규칙이 번갈아 한 칸씩 넘겨줬어요. 나머지도 같은 식으로 풀려요.' },
          { type: 'p', text: '눈여겨볼 점은, 어느 단계도 **한 규칙만으로는** 안 됐다는 거예요. 1단계는 우리(2×)가 후보를 1·2로 줄여 놓은 덕에 행·열 규칙("3이 갈 곳이 하나뿐")이 통했고, 2단계는 그 결과를 받은 우리(5+)가 다음 칸을 정했어요. 이 주고받기가 제약 전파예요.' },
        ],
      },
      {
        id: 'measured',
        title: '두 규칙이 각각 하는 일',
        blocks: [
          { type: 'p', text: '빈 판에 라틴 방진 규칙만 적용하면 아무것도 안 지워져요. 모든 숫자가 아직 어디든 갈 수 있으니까요. 우리 규칙만 적용하면 후보가 줄지만 칸이 정해지는 일은 드물어요. 둘을 같이 돌려야 판이 풀려요.' },
          { type: 'figure', node: candChart('ko') },
          { type: 'p', text: `우리만 따로 읽으면 4×4에서 평균 후보가 4개에서 ${K4.candidates.cage.toFixed(1)}개, 6×6에서 6개에서 ${K6.candidates.cage.toFixed(1)}개로 줄고, 그것만으로 숫자가 정해지는 칸은 ${pct(K4.singleAfterCage)}(4×4)~${pct(K6.singleAfterCage)}(6×6)예요. 두 규칙을 바뀌는 게 없을 때까지 번갈아 돌리면 4×4와 5×5는 **모든 판이 가정 없이 끝까지** 풀려요. 6×6은 일부러 "한 수 가정"이 한 번 이상 필요한 판만 내기 때문에, 전파만으로는 평균 후보 ${K6.candidates.both.toFixed(1)}개에서 멈추고 판당 평균 ${K6.siteProbesMean.toFixed(1)}번의 가정으로 마무리돼요.` },
          { type: 'table', caption: '게임의 풀이 재생에서 숫자가 정해진 이유 (칸 비율)', head: ['이유', '4×4', '5×5', '6×6'], rows: ruleRows('ko') },
        ],
      },
      {
        id: 'advice',
        title: '실전에서 써먹기',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**한 칸짜리 우리와 "한 가지뿐인" 두 칸 우리부터.** 6×6이라면 3+, 11+, 5−, 15×, 30×, 6÷ 같은 목표는 숫자 쌍이 바로 나와요.',
            '**쌍이 정해지면 그 행·열에서 지우세요.** 1·2 쌍이 한 열에 있으면 그 열의 다른 칸에는 1과 2가 못 와요. 켄켄 실력의 절반은 이 지우기예요.',
            '**"자리가 하나뿐"을 자주 확인하세요.** 숫자 하나를 정하고 나면 그 행과 열에서 어떤 숫자가 갈 곳이 하나만 남았는지 봐요. 예제의 첫 수가 이거였어요.',
            '**큰 덧셈 우리는 행 전체 합으로.** 한 행의 합은 언제나 1+2+…+N(6×6이면 21)이에요. 한 행을 거의 덮는 우리가 있으면 남은 칸의 값을 뺄셈으로 구할 수 있어요.',
          ] },
          { type: 'p', text: '더 많은 요령과 화면 조작은 [켄켄 공략](/kenken/guide)에 있어요.' },
        ],
      },
      {
        id: 'method',
        title: '어떻게 계산했나',
        blocks: [
          { type: 'list', items: [
            '스크립트: scripts/game-theory/kenken-propagation.ts. 결과는 src/content/game-theory/data/kenken-propagation.ts로 저장돼요. 다시 돌리려면 node scripts/game-theory/kenken-propagation.ts --ts src/content/game-theory/data/kenken-propagation.ts(10초 안팎).',
            '라틴 방진은 백트래킹 탐색으로 셌어요. 6×6은 표준형 9,408개를 센 뒤 6!·5!을 곱했어요.',
            `판은 게임과 같은 생성기(src/lib/kenken.ts generate)로 크기마다 ${K4.boards}판을 고정 시드로 만들었어요. 예제 판은 generate(4, 20)이에요. 사람의 기록은 쓰지 않았어요.`,
            '"우리만 따로"는 우리마다 가능한 채우기(같은 행·열 안 중복 금지)에 쓰이는 숫자만 남긴 후보예요. "우리 + 행·열 전파"는 그 위에 놓인 숫자 지우기와 "자리가 하나뿐" 규칙을 더해 바뀌는 게 없을 때까지 돌린 결과예요.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Charles J. Colbourn, "The complexity of completing partial Latin squares", Discrete Applied Mathematics 8(1), 25–30, 1984' },
      { title: 'OEIS A002860, "Number of Latin squares of order n"', url: 'https://oeis.org/A002860' },
      { title: 'OEIS A000315, "Number of reduced Latin squares of order n"', url: 'https://oeis.org/A000315' },
      { title: 'Wikipedia, "KenKen"', url: 'https://en.wikipedia.org/wiki/KenKen' },
    ],
  },
  en: {
    meta: {
      title: 'KenKen is a constraint-propagation puzzle — how the Latin square and the cages narrow each other | Game theory in our puzzles',
      description: `KenKen is a Latin square (each number once per row and column) with cage arithmetic on top. We count the Latin squares from ${n(L4.total)} (4×4) to ${n(L6.total)} (6×6), list the two-cell cage targets with one pair only, work through a 4×4 board, and measure on ${K4.boards * 3} real boards how many candidates each rule removes.`,
      keywords: ['KenKen strategy', 'how to solve KenKen', 'KenKen cage combinations', 'Latin square', 'constraint propagation', 'puzzle math', 'game theory'],
    },
    title: 'KenKen is a constraint-propagation puzzle',
    lead: 'One rule removes nothing on its own; the other cannot finish on its own. The board falls only when they meet.',
    intro: [
      '[KenKen](/kenken) fills an N×N grid with 1 to N. The rules come in two layers. Underneath is a **Latin square**: each number once in every row and column. On top are **cages**: the numbers in each heavy-lined group must make its target with its operation (+, −, ×, ÷). The Japanese maths teacher Tetsuya Miyamoto created it around 2004 to build his students’ arithmetic and logic.',
      'This article reads KenKen as a computer scientist would, as a **constraint satisfaction problem**: every cell keeps a list of numbers still possible, rules shrink the lists, and a shrunken list sets other rules going. That process is **constraint propagation**. We measure how much each layer does on real boards.',
    ],
    summary: 'From the number of Latin squares to two-cell cage tables, a worked 4×4 board and candidate counts on real boards: how KenKen’s two rules narrow each other.',
    sections: [
      {
        id: 'latin',
        title: 'The bottom layer: Latin squares',
        blocks: [
          { type: 'p', text: 'A grid with 1 to N once in every row and column is a Latin square. A KenKen answer is always one. How many are there? We counted.' },
          { type: 'table', caption: 'Latin squares per size (counted by search)', head: ['Size', 'With first row and column 1, 2, 3… in order', 'All'], rows: [L4, L5, L6].map((l) => [`${l.n}×${l.n}`, n(l.reduced), n(l.total)]) },
          { type: 'p', text: `Already ${n(L6.total)} at 6×6. A 6×6 KenKen board must point at **exactly one** of those 800-odd million with a handful of cages. Counting the squares whose first row and column are in order (reduced squares) and multiplying by the N!·(N−1)! ways to reorder rows and columns gives the total; for 4×4 and 5×5 we also counted every square directly and got the same numbers.` },
          { type: 'callout', tone: 'note', title: 'Completing a Latin square is NP-complete', text: 'Deciding whether a partly filled Latin square can be completed is NP-complete (Charles Colbourn, 1984). That is why Sudoku and KenKen are hard "in general". Published boards fall because they were chosen to fall to rules people can use.' },
        ],
      },
      {
        id: 'cages',
        title: 'The top layer: cage arithmetic',
        blocks: [
          { type: 'p', text: 'A cage limits which numbers its cells can hold. A two-cell cage always lies in one row or one column, so **it cannot use a number twice**. That is why 4× on a 6×6 board cannot be 2·2 and must be 1·4.' },
          { type: 'table', caption: 'Two-cell cage targets on 6×6 with one pair only', head: ['Operation', 'One-pair targets', 'Examples'], rows: twoRows('en') },
          { type: 'p', text: 'Products have the most one-pair targets because products of 1–6 split cleanly into primes: anything with a 5 in it (15× = 3·5, 30× = 5·6) gives itself away. A difference of 1, by contrast, has five pairs (1·2, 2·3 …) and does almost nothing alone.' },
        ],
      },
      {
        id: 'worked',
        title: 'Worked example: one 4×4 board',
        lead: 'A board from PUZZLTHINK KenKen’s 4×4 generator (it has one answer).',
        blocks: [
          { type: 'figure', node: <GridFigure cols={4} cells={cageOnly} cages={CAGES} label="4×4 KenKen: candidates from the cages alone" max={260} />, caption: 'Cages alone. 3÷ allows only 1·3, 2× only 1·2, and the three-cell 9+ column only 2·3·4 (three different numbers from 1–4 adding to 9). The one-cell 4 is a 4.' },
          { type: 'list', ordered: true, items: [
            '**Right column.** The top two cells are the 2× cage (1·2) and the third is 4, so this column’s 3 can only go at the bottom → **3**.',
            '**Bottom-right 5+.** With the 3 placed, its partner is **2**.',
            '**Top row.** The middle two cells are the 3÷ cage (1·3) and the right cell is 1·2, so the 4 can only go at the far left → **4**.',
            '**Top-left 1−.** The 4’s partner is 3 or 5, and there is no 5 → **3**.',
            '**Top row, right.** The 3÷ cage takes 1 and 3, leaving **2**; below it, the 2× partner is **1**.',
          ] },
          { type: 'figure', node: <GridFigure cols={4} cells={chainDone} cages={CAGES} label="4×4 KenKen: seven cells settled by the chain" max={260} />, caption: 'Blue cells were settled by the chain above, with the line rules and the cage rules handing over one cell at a time. The rest falls the same way.' },
          { type: 'p', text: 'Notice that **no step used one rule alone**. Step 1 worked because the 2× cage had already cut its cells to 1·2, letting the line rule ("the 3 has one place left") fire; step 2 was the 5+ cage using that result. That back-and-forth is constraint propagation.' },
        ],
      },
      {
        id: 'measured',
        title: 'What each rule does',
        blocks: [
          { type: 'p', text: 'On an empty board, the Latin-square rule removes nothing: every number can still go anywhere. The cage rule alone shrinks the lists but rarely settles a cell. Run both together and the board falls.' },
          { type: 'figure', node: candChart('en') },
          { type: 'p', text: `Cages alone take the average from 4 to ${K4.candidates.cage.toFixed(1)} candidates on 4×4 and from 6 to ${K6.candidates.cage.toFixed(1)} on 6×6, settling only ${pct(K4.singleAfterCage)} (4×4) to ${pct(K6.singleAfterCage)} (6×6) of cells. Alternate both rules until nothing changes and **every** 4×4 and 5×5 board is finished with no guessing. 6×6 boards are served only if they need at least one what-if, so propagation stops at ${K6.candidates.both.toFixed(1)} candidates on average and the board is finished with ${K6.siteProbesMean.toFixed(1)} what-ifs per board.` },
          { type: 'table', caption: 'Why each number was placed in the game’s replay (share of cells)', head: ['Reason', '4×4', '5×5', '6×6'], rows: ruleRows('en') },
        ],
      },
      {
        id: 'advice',
        title: 'Using it in play',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**Start with one-cell cages and one-pair two-cell cages.** On 6×6, targets like 3+, 11+, 5−, 15×, 30× and 6÷ give their pair at once.',
            '**Once a pair is known, strike it from the line.** A 1·2 pair in a column means no other cell of that column can hold 1 or 2. Half of KenKen skill is this striking out.',
            '**Check "one place left" often.** After every placed number, look for a number with only one place left in that row or column. It was the first move of the example.',
            '**Use the row total for big sum cages.** Every row adds up to 1+2+…+N (21 on 6×6). A cage covering most of a row gives the rest by subtraction.',
          ] },
          { type: 'p', text: 'More tips and the controls are in the [KenKen guide](/kenken/guide).' },
        ],
      },
      {
        id: 'method',
        title: 'How we computed it',
        blocks: [
          { type: 'list', items: [
            'Script: scripts/game-theory/kenken-propagation.ts, writing src/content/game-theory/data/kenken-propagation.ts. Rerun with node scripts/game-theory/kenken-propagation.ts --ts src/content/game-theory/data/kenken-propagation.ts (about 10 s).',
            'Latin squares were counted by backtracking; for 6×6 we counted the 9,408 reduced squares and multiplied by 6!·5!.',
            `Boards: the game’s own generator (src/lib/kenken.ts generate), ${K4.boards} per size with fixed seeds; the example is generate(4, 20). No player records are used.`,
            '"Each cage alone" keeps the numbers used by some filling of each cage (no repeats within a row or column). "Cages + rows and columns" adds striking placed numbers from their lines and "one place left", repeated until nothing changes.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Charles J. Colbourn, "The complexity of completing partial Latin squares", Discrete Applied Mathematics 8(1), 25–30, 1984' },
      { title: 'OEIS A002860, "Number of Latin squares of order n"', url: 'https://oeis.org/A002860' },
      { title: 'OEIS A000315, "Number of reduced Latin squares of order n"', url: 'https://oeis.org/A000315' },
      { title: 'Wikipedia, "KenKen"', url: 'https://en.wikipedia.org/wiki/KenKen' },
    ],
  },
};

export default article;
