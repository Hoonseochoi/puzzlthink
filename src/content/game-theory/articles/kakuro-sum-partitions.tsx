// 퍼즐의 게임이론: 카쿠로 — the table of sum partitions and how much of a real board it settles.
// Every number comes from scripts/game-theory/kakuro-partitions.ts via ../data/kakuro-partitions.ts (part 1 is counting,
// part 2 uses boards from the game's own generator, src/lib/kakuro.ts; no player data). Example boards are drawn by hand.
import type { GTArticle } from '../types';
import { GroupedBars } from '@/components/game-theory/GTSolvedCharts';
import { KakuroFigure } from '@/components/game-theory/GTPuzzleBoards';
import { KAKURO_GT } from '../data/kakuro-partitions';

type Loc = 'ko' | 'en';
const T = KAKURO_GT.table;
const [EASY, NORMAL, HARD] = KAKURO_GT.levels;
const pct = (v: number) => `${Math.round(v * 100)}%`;
const len = (k: number) => T.find((t) => t.len === k)!;
const row = (k: number, sum: number) => len(k).rows.find((r) => r.sum === sum)!;
const forcedMulti = T.flatMap((t) => t.rows.filter((r) => r.sets > 1 && r.common.length > 0)).length;
const uniqueTotal = T.reduce((s, t) => s + t.unique.length, 0);
const pairCount = T.reduce((s, t) => s + t.sums, 0);

// The worked 2×2 example: candidates after the table, then the answer.
const twoByTwo = (solved: boolean) => [
  null, { d: 3 }, { d: 16 },
  { a: 8 }, solved ? 1 : '12', solved ? 7 : '79',
  { a: 11 }, solved ? 2 : '12', solved ? 9 : '79',
];
// 7 cells adding to 35: four sets, but every one holds a 5.
const runOf35 = [{ a: 35 }, '', '', '5', '', '', '', ''];

const tableRows = (loc: Loc) => T.map((t) => [
  loc === 'ko' ? `${t.len}칸` : `${t.len} cells`,
  `${t.min}–${t.max}`,
  t.unique.join(', '),
  loc === 'ko' ? `${t.most}가지` : String(t.most),
]);
const exampleRows = (loc: Loc) => ([[2, 3], [2, 17], [3, 6], [3, 24], [4, 10], [4, 30], [5, 15], [5, 35], [9, 45]] as const).map(([k, s]) => [
  loc === 'ko' ? `${k}칸 ${s}` : `${s} in ${k}`, row(k, s).list?.[0].split('').join('+') ?? '',
]);
const candChart = (loc: Loc) => (
  <GroupedBars
    title={loc === 'ko' ? '흰 칸 하나의 평균 후보 수' : 'Average candidates per white cell'}
    series={[
      { label: loc === 'ko' ? '처음 (1~9)' : 'Start (1–9)', color: '#9aa4b8' },
      { label: loc === 'ko' ? '분할표 한 번 (가로 ∩ 세로)' : 'Table once (across ∩ down)', color: '#c98500' },
      { label: loc === 'ko' ? '판 전체 전파 후' : 'After propagation', color: '#3987e5' },
    ]}
    rows={[EASY, NORMAL, HARD].map((l) => ({
      label: loc === 'ko' ? `${l.size}×${l.size} ${({ easy: '쉬움', normal: '보통', hard: '어려움' } as const)[l.id]}` : `${l.size}×${l.size} ${l.id}`,
      values: [l.candidates.start, l.candidates.table, l.candidates.solver],
    }))}
    unit=""
    digits={1}
    max={9}
    note={loc === 'ko' ? `난이도마다 ${EASY.boards}판. 판 크기는 위쪽 줄과 왼쪽 열(첫 단서)을 포함한 칸 수예요.` : `${EASY.boards} boards per level. Sizes count the top row and left column, which hold the first clues.`}
  />
);

const article: GTArticle = {
  slug: 'kakuro-sum-partitions',
  category: 'puzzles',
  updated: '2026-12-17',
  games: ['kakuro'],
  related: ['kenken-constraint-propagation', 'light-up-np-complete', 'hitori-nurikabe-connectivity', 'slitherlink-inside-outside'],
  ko: {
    meta: {
      title: '카쿠로의 합 분할표 — 3은 1+2, 45는 1부터 9까지, 그리고 502가지 조합 | 퍼즐의 게임이론',
      description: `카쿠로는 서로 다른 숫자로 합을 만드는 퍼즐이에요. 1~9로 만들 수 있는 조합 ${KAKURO_GT.totalSets}가지를 칸 수와 합으로 정리한 합 분할표, 한 가지로만 만들어지는 합, 여러 가지여도 꼭 들어가는 숫자, 그리고 실제 카쿠로 판 ${EASY.boards * 3}개에서 분할표가 후보를 얼마나 줄이는지까지.`,
      keywords: ['카쿠로', '카쿠로 공략', '카쿠로 조합표', '카쿠로 합 조합', 'kakuro combinations', '크로스섬', '퍼즐 수학', '퍼즐의 게임이론'],
    },
    title: '카쿠로의 합 분할표',
    lead: '3은 1+2, 24는 7+8+9. 외워 둘 만한 조합은 생각보다 적고, 그 몇 개가 판을 엽니다.',
    intro: [
      '[카쿠로](/kakuro)는 숫자로 하는 십자말풀이예요. 흰 칸에 1~9를 넣어, 가로나 세로로 이어진 흰 칸(한 줄)의 합이 그 줄 앞 검은 칸의 단서와 같게 만들어요. 한 줄 안에서는 같은 숫자를 두 번 쓸 수 없어요. 영어권에서는 「Cross Sum」이라고도 불러요.',
      '이 "같은 숫자 금지" 한 줄 때문에 카쿠로는 덧셈 문제가 아니라 **조합 문제**가 돼요. 칸 수와 합이 정해지면 쓸 수 있는 숫자 묶음이 몇 가지로 줄어들거든요. 이 글은 그 묶음을 전부 세어 표로 만들고, 실제 판에서 그 표가 얼마나 일을 하는지 재 봤어요.',
    ],
    summary: '1~9로 만드는 502가지 합 조합을 칸 수와 합으로 정리하고, 한 가지뿐인 합과 꼭 들어가는 숫자가 실제 카쿠로 판을 얼마나 줄이는지 셌어요.',
    sections: [
      {
        id: 'table',
        title: '502가지 숫자 묶음',
        blocks: [
          { type: 'p', text: `서로 다른 숫자 1~9로 만들 수 있는 묶음은 2⁹ = 512가지예요. 빈 묶음 하나와 한 칸짜리 9개를 빼면 카쿠로의 줄이 될 수 있는 묶음은 정확히 **${KAKURO_GT.totalSets}가지**예요. 이걸 칸 수와 합으로 나누면 ${pairCount}칸이 생기고, 그중 **${uniqueTotal}칸은 묶음이 단 하나**예요.` },
          { type: 'table', caption: '칸 수별 가능한 합과 "한 가지뿐인 합"', head: ['칸 수', '가능한 합', '한 가지뿐인 합', '가장 많은 경우'], rows: tableRows('ko') },
          { type: 'p', text: '규칙이 보여요. **2~7칸은 가장 작은 합 둘과 가장 큰 합 둘이 한 가지뿐이에요.** 가장 작은 합은 1부터 차례로 채운 것(2칸 3 = 1+2), 그다음 합은 마지막 숫자만 하나 올린 것(2칸 4 = 1+3)밖에 없어요. 큰 쪽은 9부터 거꾸로예요. 8칸은 **모든 합이 한 가지뿐**이에요. 1~9 중 하나만 빼는 것이라 합이 곧 45에서 뺀 숫자를 알려 주거든요(8칸 38 = 7만 빠짐). 9칸은 언제나 45예요.' },
          { type: 'table', caption: '외워 두면 좋은 한 가지뿐인 합', head: ['줄', '유일한 묶음'], rows: exampleRows('ko') },
        ],
      },
      {
        id: 'worked',
        title: '예제: 2×2 판 하나',
        blocks: [
          { type: 'p', text: '세로 단서 3과 16, 가로 단서 8과 11인 작은 판이에요. 분할표부터 읽어요. 세로 **2칸 3은 1+2**, 세로 **2칸 16은 7+9**뿐이에요. 그래서 왼쪽 열은 {1, 2}, 오른쪽 열은 {7, 9}가 후보예요.' },
          { type: 'figure', node: <KakuroFigure cols={3} cells={twoByTwo(false)} label="2×2 카쿠로: 왼쪽 열 후보 1·2, 오른쪽 열 후보 7·9" max={200} />, caption: '세로 단서의 분할표만 읽은 상태. 파란 작은 숫자는 그 칸의 후보예요. 가로 단서는 아직 쓰지 않았어요.' },
          { type: 'p', text: '이제 가로 8을 봐요. 2칸 8은 1+7, 2+6, 3+5 세 가지지만, 왼쪽 칸이 1이나 2이고 오른쪽 칸이 7이나 9여야 하니 **1+7**만 남아요. 나머지는 저절로 정해져요. 왼쪽 아래는 2, 오른쪽 아래는 9, 그리고 가로 11 = 2+9로 맞아요.' },
          { type: 'figure', node: <KakuroFigure cols={3} cells={twoByTwo(true)} label="2×2 카쿠로의 답: 1 7 / 2 9" max={200} />, caption: '답. 단서 넷 중 둘(3과 16)이 한 가지뿐인 합이라 판 전체가 바로 풀렸어요.' },
        ],
      },
      {
        id: 'forced-digit',
        title: '여러 가지여도 꼭 들어가는 숫자',
        blocks: [
          { type: 'p', text: `묶음이 여러 가지인 합도 쓸모가 있어요. 모든 묶음에 공통으로 들어가는 숫자가 있으면, 그 숫자는 그 줄 어딘가에 **반드시** 있어요. 분할표에서 이런 합은 ${forcedMulti}개예요. 예를 들어 3칸 8은 {1, 2, 5}와 {1, 3, 4} 두 가지인데 둘 다 1이 있어요.` },
          { type: 'figure', node: <KakuroFigure cols={8} cells={runOf35} hl={[3]} label="7칸 35: 네 가지 묶음 모두에 5가 들어감" max={360} />, caption: '7칸 35는 1~9에서 합이 10인 두 숫자를 뺀 것(1+9, 2+8, 3+7, 4+6)이라 네 가지예요. 5+5는 안 되니 5는 어느 묶음에도 빠지지 않아요. 이 줄 어딘가에 5가 꼭 있어요.' },
          { type: 'p', text: '같은 원리로 7칸은 "45에서 뺀 두 숫자", 6칸은 "45에서 뺀 세 숫자"로 생각하면 계산이 쉬워요. 긴 줄은 들어가는 숫자보다 **빠지는 숫자**를 세는 편이 빨라요.' },
        ],
      },
      {
        id: 'measured',
        title: '실제 판에서 분할표가 하는 일',
        blocks: [
          { type: 'p', text: `PUZZLTHINK 카쿠로와 같은 생성기로 난이도마다 ${EASY.boards}판을 만들어 봤어요. 줄의 ${pct(EASY.uniqueRunShare)} 안팎이 "한 가지뿐인 합"이었고, 한 줄에 가능한 묶음은 평균 ${EASY.setsPerRun.toFixed(1)}가지였어요. 출제된 판의 줄 길이는 2칸이 가장 흔했어요(쉬움 ${pct(EASY.runLength['2'])}, 어려움 ${pct(HARD.runLength['2'])}).` },
          { type: 'figure', node: candChart('ko') },
          { type: 'p', text: `분할표를 칸마다 한 번 읽는 것(가로 줄의 가능한 숫자 ∩ 세로 줄의 가능한 숫자)만으로 후보가 9개에서 평균 ${EASY.candidates.table.toFixed(1)}~${HARD.candidates.table.toFixed(1)}개로 절반 넘게 줄어요. 다만 그것만으로 숫자가 하나로 정해지는 칸은 ${pct(EASY.singleAfterTable)} 정도예요. 나머지는 **줄과 줄이 주고받는 전파**가 해요. 한 칸이 좁혀지면 그 칸이 속한 다른 줄의 묶음이 줄고, 그게 또 다른 칸을 좁혀요. 게임의 풀이기는 이 전파만으로 출제된 판을 모두 끝까지 풀어요(찍기 없음).` },
          { type: 'callout', tone: 'note', title: '카쿠로도 NP-완전이에요', text: '야토 다카유키와 세타 다카히로는 2003년 논문에서 크로스섬(카쿠로)이 NP-완전임을 보였어요(정확히는 "이미 아는 답 말고 다른 답이 있는가"까지 어려운 ASP-완전). 분할표와 전파로 끝까지 풀리는 건 출제된 판이 그렇게 만들어졌기 때문이에요. 「[라이트업은 NP-완전인데 왜 손으로 풀릴까](/game-theory/light-up-np-complete)」와 같은 이야기예요.' },
        ],
      },
      {
        id: 'advice',
        title: '실전에서 써먹기',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**한 가지뿐인 합을 먼저 찾으세요.** 2~7칸의 양 끝 합 둘씩, 8칸 전부, 9칸 45. 판의 30% 안팎이 이런 줄이에요.',
            '**교차점을 보세요.** 한 가지뿐인 줄과 다른 줄이 만나는 칸은 두 묶음의 공통 숫자만 남아요. 2칸 3(1·2)과 2칸 16(7·9)처럼 겹치는 숫자가 없으면 그 칸은 다른 줄이 결정해요.',
            '**꼭 들어가는 숫자를 표시하세요.** 3칸 8의 1, 7칸 35의 5처럼. 그 숫자가 들어갈 수 있는 칸이 한 곳뿐이면 바로 확정이에요.',
            '**긴 줄은 빠지는 숫자로.** 8칸은 45 − 합이 빠진 숫자, 7칸은 45 − 합을 두 숫자로 나누는 방법만 생각하면 돼요.',
          ] },
          { type: 'p', text: '하는 법과 화면 조작은 [카쿠로 공략](/kakuro/guide)에 있어요.' },
        ],
      },
      {
        id: 'method',
        title: '어떻게 계산했나',
        blocks: [
          { type: 'list', items: [
            '스크립트: scripts/game-theory/kakuro-partitions.ts. 결과는 src/content/game-theory/data/kakuro-partitions.ts로 저장돼요. 다시 돌리려면 node scripts/game-theory/kakuro-partitions.ts --ts src/content/game-theory/data/kakuro-partitions.ts(30초 안팎).',
            '분할표는 1~9의 부분집합 512개를 모두 나열해 칸 수(2~9)와 합으로 묶었어요.',
            `판은 게임과 같은 생성기(src/lib/kakuro.ts generate)로 난이도마다 ${EASY.boards}판을 고정 시드로 만들었어요. 사람의 기록은 쓰지 않았어요.`,
            '"분할표 한 번"은 칸마다 가로 줄과 세로 줄에서 가능한 숫자의 교집합만 남긴 후보 수예요. "판 전체 전파 후"는 게임의 풀이기(solveLogic)가 끝낸 상태예요.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Takayuki Yato, Takahiro Seta, "Complexity and Completeness of Finding Another Solution and Its Application to Puzzles", IEICE Transactions on Fundamentals E86-A(5), 1052–1060, 2003', url: 'https://global.ieice.org/en_transactions/fundamentals/10.1587/e86-a_5_1052/_p', note: '크로스섬(카쿠로)·슬리더링크의 ASP-완전성' },
      { title: 'Wikipedia, "Kakuro"', url: 'https://en.wikipedia.org/wiki/Kakuro' },
    ],
  },
  en: {
    meta: {
      title: 'Kakuro sum combinations — 3 is 1+2, 45 is 1 to 9, and 502 digit sets in all | Game theory in our puzzles',
      description: `Kakuro asks for sums made of different digits. The full table of the ${KAKURO_GT.totalSets} digit sets by length and sum, the sums with only one way, the digits every way must contain, and how much the table cuts candidates on ${EASY.boards * 3} real Kakuro boards.`,
      keywords: ['Kakuro combinations', 'Kakuro sum table', 'Kakuro strategy', 'Kakuro unique sums', 'Cross Sum puzzle', 'puzzle math', 'game theory'],
    },
    title: 'Kakuro’s table of sums',
    lead: '3 is 1+2, 24 is 7+8+9. There are fewer combinations worth knowing than you think, and those few open the board.',
    intro: [
      '[Kakuro](/kakuro) is a crossword made of numbers. Fill white cells with 1–9 so that every run of white cells, across or down, adds up to the clue in the black cell before it, with no digit twice in a run. It is also known as Cross Sum.',
      'That "no repeats" rule turns Kakuro from arithmetic into **combinatorics**: once a run’s length and sum are fixed, only a few sets of digits can fill it. This article counts every set, lays them out as a table, and measures how much work the table does on real boards.',
    ],
    summary: 'All 502 digit sets for Kakuro by length and sum, the sums with one way only, the digits every way must contain, and how far that table carries real boards.',
    sections: [
      {
        id: 'table',
        title: '502 sets of digits',
        blocks: [
          { type: 'p', text: `There are 2⁹ = 512 sets of different digits from 1–9. Drop the empty set and the nine single digits and exactly **${KAKURO_GT.totalSets}** can fill a Kakuro run. Split by length and sum they fall into ${pairCount} boxes, and **${uniqueTotal} boxes hold a single set**.` },
          { type: 'table', caption: 'Possible sums per length, and the sums with one way only', head: ['Length', 'Possible sums', 'One way only', 'Most ways'], rows: tableRows('en') },
          { type: 'p', text: 'There is a pattern. **For 2 to 7 cells, the two smallest and the two largest sums have one way each.** The smallest fills up from 1 (3 in 2 = 1+2); the next can only raise the last digit by one (4 in 2 = 1+3). The large end mirrors it from 9 down. **Every 8-cell sum has one way**: eight cells leave out one digit of 1–9, so the sum tells you which (38 in 8 = everything but 7). Nine cells always make 45.' },
          { type: 'table', caption: 'One-way sums worth knowing by heart', head: ['Run', 'The only set'], rows: exampleRows('en') },
        ],
      },
      {
        id: 'worked',
        title: 'Worked example: one 2×2 board',
        blocks: [
          { type: 'p', text: 'A small board with down clues 3 and 16 and across clues 8 and 11. Read the table first: **3 in 2 is 1+2** and **16 in 2 is 7+9**, nothing else. So the left column holds {1, 2} and the right column {7, 9}.' },
          { type: 'figure', node: <KakuroFigure cols={3} cells={twoByTwo(false)} label="2×2 Kakuro: left column candidates 1 and 2, right column 7 and 9" max={200} />, caption: 'After reading the table for the down clues only. Small blue digits are each cell’s candidates; the across clues are not used yet.' },
          { type: 'p', text: 'Now the top across clue, 8. In two cells that is 1+7, 2+6 or 3+5, but the left cell must be 1 or 2 and the right 7 or 9, so only **1+7** survives. The rest follows: 2 bottom left, 9 bottom right, and 11 = 2+9 checks out.' },
          { type: 'figure', node: <KakuroFigure cols={3} cells={twoByTwo(true)} label="The answer: 1 7 / 2 9" max={200} />, caption: 'The answer. Two of the four clues (3 and 16) have one way only, so the whole board fell at once.' },
        ],
      },
      {
        id: 'forced-digit',
        title: 'Digits every way must use',
        blocks: [
          { type: 'p', text: `Sums with several ways still help. If every set for a sum shares a digit, that digit is **certainly** somewhere in the run. The table has ${forcedMulti} such sums. For example 8 in 3 is {1, 2, 5} or {1, 3, 4}: both have a 1.` },
          { type: 'figure', node: <KakuroFigure cols={8} cells={runOf35} hl={[3]} label="35 in 7: every one of the four sets contains a 5" max={360} />, caption: '35 in 7 leaves out two digits adding to 10 (1+9, 2+8, 3+7, 4+6): four ways. 5+5 is not allowed, so no way leaves out the 5. There is a 5 somewhere in this run.' },
          { type: 'p', text: 'The same idea makes long runs easy: think of 7 cells as "45 minus two digits" and 6 cells as "45 minus three". For long runs, count the digits **left out**, not the ones put in.' },
        ],
      },
      {
        id: 'measured',
        title: 'What the table does on real boards',
        blocks: [
          { type: 'p', text: `We built ${EASY.boards} boards per level with the same generator as PUZZLTHINK’s Kakuro. About ${pct(EASY.uniqueRunShare)} of runs had a one-way sum, and a run had ${EASY.setsPerRun.toFixed(1)} possible sets on average. Two-cell runs were the most common (${pct(EASY.runLength['2'])} on easy, ${pct(HARD.runLength['2'])} on hard).` },
          { type: 'figure', node: candChart('en') },
          { type: 'p', text: `Reading the table once per cell (digits possible across ∩ digits possible down) more than halves the candidates, from 9 to ${EASY.candidates.table.toFixed(1)}–${HARD.candidates.table.toFixed(1)}. But it fixes only about ${pct(EASY.singleAfterTable)} of cells outright. The rest is **propagation between runs**: a narrowed cell trims the sets of the other run it belongs to, which narrows another cell, and so on. The game’s solver finishes every served board with that propagation alone, no guessing.` },
          { type: 'callout', tone: 'note', title: 'Kakuro is NP-complete too', text: 'Takayuki Yato and Takahiro Seta showed in 2003 that Cross Sum (Kakuro) is NP-complete; in fact ASP-complete, meaning even "is there an answer other than this one?" is hard. Real boards fall to the table and propagation because they were made that way, the same story as [Light Up is NP-complete, so why can people solve it?](/game-theory/light-up-np-complete).' },
        ],
      },
      {
        id: 'advice',
        title: 'Using it in play',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**Find the one-way sums first.** The two extreme sums at each end for 2–7 cells, every 8-cell sum, and 45 in 9. About 30% of runs on a board are like that.',
            '**Look at the crossings.** Where a one-way run meets another, only digits both runs allow remain. When the two sets share nothing, as with 3 in 2 (1, 2) and 16 in 2 (7, 9), the other runs through that cell decide it.',
            '**Mark the digits a run must contain.** The 1 in 8-in-3, the 5 in 35-in-7. If only one cell can take that digit, it is settled.',
            '**For long runs, think in missing digits.** 8 cells: 45 − sum is the missing digit. 7 cells: split 45 − sum into two digits.',
          ] },
          { type: 'p', text: 'Rules and controls are in the [Kakuro guide](/kakuro/guide).' },
        ],
      },
      {
        id: 'method',
        title: 'How we computed it',
        blocks: [
          { type: 'list', items: [
            'Script: scripts/game-theory/kakuro-partitions.ts, writing src/content/game-theory/data/kakuro-partitions.ts. Rerun with node scripts/game-theory/kakuro-partitions.ts --ts src/content/game-theory/data/kakuro-partitions.ts (about 30 s).',
            'The table lists all 512 subsets of 1–9 and groups them by size (2–9) and sum.',
            `Boards: the game’s own generator (src/lib/kakuro.ts generate), ${EASY.boards} per level with fixed seeds. No player records are used.`,
            '"Table once" keeps, per cell, only digits possible in both its across run and its down run. "After propagation" is the state the game’s solver (solveLogic) finishes in.',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Takayuki Yato, Takahiro Seta, "Complexity and Completeness of Finding Another Solution and Its Application to Puzzles", IEICE Transactions on Fundamentals E86-A(5), 1052–1060, 2003', url: 'https://global.ieice.org/en_transactions/fundamentals/10.1587/e86-a_5_1052/_p', note: 'ASP-completeness of Cross Sum (Kakuro) and Slither Link' },
      { title: 'Wikipedia, "Kakuro"', url: 'https://en.wikipedia.org/wiki/Kakuro' },
    ],
  },
};

export default article;
