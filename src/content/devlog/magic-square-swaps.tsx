// 개발 이야기: 마방진 스왑의 수학 — how many magic squares exist, what the line sums of a scrambled board give away,
// and how the 7×7 challenge is actually repaired. Every number comes from scripts/magic-square/swaps.ts via the
// generated ./data/magic-square-swaps.ts (counts, generator boards 1–2000, logic_runs aggregates taken 2026-12-06).
// Scheduled: goes live 2026-12-12 KST.
import type { DevlogArticle } from './types';
import { GTBarChart } from '@/components/game-theory/GTCharts';
import { MAGIC_SWAPS as D } from './data/magic-square-swaps';

type Loc = 'ko' | 'en';
const n = (v: number) => v.toLocaleString('en-US');
const B = (size: number) => D.boards.find((b) => b.n === size)!;
const B7 = B(7), H = D.human;
const C3 = D.counts.find((c) => c.n === 3)!, C4 = D.counts.find((c) => c.n === 4)!;

const linesChart = (loc: Loc) => (
  <GTBarChart
    label={loc === 'ko' ? '7×7 판에서 합이 틀린 줄의 수 (판 2,000개)' : 'Wrong lines on a 7×7 board (2,000 boards)'}
    categories={B7.wrongLinesDist.map((d) => String(d.k))}
    series={[{ name: loc === 'ko' ? '판의 비율' : 'share of boards', values: B7.wrongLinesDist.map((d) => d.pct) }]}
    xLabel={loc === 'ko' ? `틀린 줄 (전체 ${B7.lines}줄 중)` : `wrong lines (of ${B7.lines})`}
  />
);
const sizeChart = (loc: Loc) => (
  <GTBarChart
    label={loc === 'ko' ? '판 크기별: 실제로 옮겨진 칸과 줄의 합만으로 좁힌 후보 칸' : 'By size: tiles actually moved and candidate cells left by the line sums'}
    categories={D.boards.map((b) => `${b.n}×${b.n}`)}
    series={[
      { name: loc === 'ko' ? '옮겨진 칸' : 'moved tiles', values: D.boards.map((b) => b.moved) },
      { name: loc === 'ko' ? '후보 칸 (중앙값)' : 'candidate cells (median)', values: D.boards.map((b) => b.suspectsMedian) },
    ]}
    unit=""
    decimals={0}
  />
);

const article: DevlogArticle = {
  slug: 'magic-square-swaps',
  category: 'making',
  games: ['magicswap'],
  published: '2026-12-12',
  publishAt: '2026-12-12',
  updated: '2026-12-12',
  ko: {
    meta: {
      title: '마방진 스왑의 수학 — 마방진은 몇 개인가, 줄의 합은 무엇을 알려 주나 | 개발 이야기',
      description: `3×3 마방진 ${C3.all}개, 4×4 마방진 ${n(C4.all)}개를 직접 세고, 마방진 스왑의 판 2,000개씩을 분석해 틀린 줄의 합이 바뀐 칸을 얼마나 좁혀 주는지 계산했어요. 7×7 챌린지 실제 기록 ${n(H.attempts)}번으로 사람들이 판을 고치는 방식도 함께 봤어요.`,
      keywords: ['마방진', '마방진 스왑', '마방진 개수', '마방진 만드는 법', '마방진 합 공식', '4×4 마방진', '수학 퍼즐'],
    },
    title: '마방진 스왑의 수학',
    lead: '줄의 합 16개가 숫자 49개 가운데 범인 12개를 얼마나 좁혀 줄까요?',
    intro: [
      `[마방진 스왑](/magic-square)은 마방진(가로·세로·두 대각선의 합이 모두 같은 정사각형 숫자판)에서 숫자 몇 쌍을 맞바꿔 놓은 판을 받아, 다시 바꿔서 마방진으로 되돌리는 퍼즐이에요. 7×7 챌린지 판에서는 ${B7.swaps}쌍, 그러니까 숫자 ${B7.moved}개가 제자리를 떠나 있어요. 단서는 줄마다 보이는 합뿐이에요.`,
      '이 글은 두 가지를 계산해요. 하나는 마방진이 애초에 몇 개나 있는지예요. 작은 판은 컴퓨터로 전부 셀 수 있고, 큰 판은 수학자들이 오랫동안 매달린 문제예요. 다른 하나는 줄의 합이 범인을 얼마나 좁혀 주는지예요. 게임의 판 생성기를 크기마다 2,000번 돌려 세었고, 실제 챌린지 기록으로 사람들의 풀이도 들여다봤어요.',
    ],
    summary: `7×7 판의 틀린 줄은 보통 16줄 중 ${B7.wrongLinesMedian}줄, 줄의 합만으로 좁힌 후보는 ${B7.suspectsMedian}칸이에요. 범인 ${B7.moved}개를 찾는 건 그다음 추리예요.`,
    sections: [
      {
        id: 'sum',
        title: '마법의 합은 어디서 오나',
        blocks: [
          { type: 'p', text: 'n×n 마방진에는 1부터 n²까지가 한 번씩 들어가요. 모두 더하면 n²(n²+1)/2이고, 이걸 가로줄 n개가 똑같이 나눠 가지니 한 줄의 합은 **n(n²+1)/2**예요. 3×3은 15, 4×4는 34, 5×5는 65, 6×6은 111, 7×7은 175예요. 게임 화면의 목표 합이 이 공식이에요.' },
          { type: 'p', text: '숫자 두 개를 맞바꾸면 무슨 일이 생길까요? 값 a가 있던 칸과 값 b가 있던 칸을 바꾸면, a가 있던 가로줄과 세로줄은 합이 (b−a)만큼 변하고 b가 있던 줄은 (a−b)만큼 변해요. 두 칸이 같은 가로줄에 있으면 그 줄은 그대로예요. **틀린 줄의 합은 "얼마나 틀렸는지"까지 알려 주는 지문**이에요.' },
        ],
      },
      {
        id: 'count',
        title: '마방진은 몇 개나 있을까',
        blocks: [
          { type: 'p', text: `직접 세어 봤어요. 줄을 하나 채울 때마다 합이 넘치는 가지를 잘라 내는 백트래킹으로, 3×3과 4×4의 마방진을 모두 셌어요. 결과는 **3×3이 ${C3.all}개, 4×4가 ${n(C4.all)}개**예요. 돌리고 뒤집어서 같아지는 것(8가지 대칭)을 하나로 치면 3×3은 단 ${C3.distinct}개, 4×4는 ${n(C4.distinct)}개예요. 4×4의 880이라는 숫자는 1693년 프랑스 수학자 프레니클이 손으로 찾아 발표한 값과 같아요.` },
          { type: 'table', caption: '크기별 마방진의 개수 (돌리기·뒤집기를 같은 것으로 칠 때)', head: ['크기', '한 줄의 합', '마방진의 수', '출처'], rows: [
            ['3×3', '15', String(C3.distinct), '이 글의 스크립트 (전수 계산)'],
            ['4×4', '34', n(C4.distinct), '이 글의 스크립트 (전수 계산), 프레니클 1693'],
            ['5×5', '65', '275,305,224', '슈레펠 1973 (컴퓨터 전수 계산)'],
            ['6×6', '111', '약 1.8 × 10¹⁹ (추정)', '핀·비체르코프스키 1998 (몬테카를로 추정)'],
            ['7×7', '175', '알려지지 않음', '—'],
          ] },
          { type: 'p', text: '3×3에서 하나뿐이던 마방진이 5×5에서 2억 7천만 개가 넘고, 6×6은 정확한 수조차 몰라요. 7×7은 말할 것도 없어요. 그래서 PUZZLTHINK의 판 생성기는 마방진을 고르지 않고 **만들어요**. 홀수 크기는 서로 직교하는 두 라틴 방진을 겹치는 방법으로, 6×6은 콘웨이의 LUX 방법으로 하나를 만든 뒤 돌리기, 뒤집기, 숫자 뒤집기(v → n²+1−v), 짝을 맞춘 행·열 섞기처럼 마방진을 마방진으로 유지하는 변환을 무작위로 섞어요.' },
          { type: 'callout', tone: 'note', title: '고정된 숫자 세 개의 이유', text: '판마다 세 칸은 움직일 수 없게 고정돼요(서로 다른 행과 열에 하나씩). 외워 둔 마방진을 그대로 맞춰 넣는 길을 막기 위해서예요. 대신 고정 칸을 지키는 마방진이면 처음 만든 답이 아니어도 정답으로 인정해요. 마방진이 이렇게 많으니 "다른 정답"이 나오는 일도 이론적으로는 가능하거든요.' },
        ],
      },
      {
        id: 'fingerprint',
        title: '틀린 줄은 몇 개, 후보는 몇 칸',
        blocks: [
          { type: 'p', text: `생성기를 크기마다 씨앗 1~2,000으로 돌려 판 2,000개씩을 만들고, 처음 받은 판에서 합이 틀린 줄과 후보 칸을 셌어요. 후보 칸은 **틀린 가로줄과 틀린 세로줄이 만나는 칸** 가운데 고정 칸이 아닌 곳이에요. 옮겨진 숫자는 대개 자기 가로줄과 세로줄을 둘 다 틀리게 만드니, 그 교차점에 있을 가능성이 높아요.` },
          { type: 'figure', node: linesChart('ko'), caption: `7×7 판에서 합이 틀린 줄의 수. 중앙값은 ${B7.lines}줄 중 ${B7.wrongLinesMedian}줄이에요.` },
          { type: 'table', caption: '판 크기별 2,000개 판의 분석', head: ['크기', '바뀐 쌍', '옮겨진 칸', '틀린 줄 (중앙값)', '후보 칸 (중앙값 / 상위 10%)', '같은 줄 안의 맞바꿈'], rows: D.boards.map((b) => [`${b.n}×${b.n}`, String(b.swaps), String(b.moved), `${b.wrongLinesMedian} / ${b.lines}`, `${b.suspectsMedian} / ${b.suspectsP90}`, `${b.sameLinePct}%`]) },
          { type: 'figure', node: sizeChart('ko'), caption: '줄의 합만으로는 옮겨진 칸의 두세 배가 후보로 남아요.' },
          { type: 'p', text: `7×7 판에서 틀린 줄은 보통 ${B7.lines}줄 중 **${B7.wrongLinesMedian}줄**이에요. 줄 대부분이 틀려 있으니, 틀린 줄만 보고는 범위가 잘 안 좁혀져요. 실제로 후보 칸의 중앙값은 **${B7.suspectsMedian}칸**, 옮겨진 ${B7.moved}칸의 세 배 가까이 돼요. 5×5는 후보 ${B(5).suspectsMedian}칸에 범인 ${B(5).moved}칸, 6×6은 ${B(6).suspectsMedian}칸에 ${B(6).moved}칸이에요.` },
          { type: 'p', text: `그래서 "어느 줄이 틀렸나"보다 **"얼마나 틀렸나"**가 중요해요. 가로줄 하나가 +12, 다른 가로줄이 −12라면 그 둘 사이에서 12 차이 나는 두 숫자를 맞바꾼 쌍이 있을 가능성이 커요. 세로줄의 차이도 같은 쌍을 가리키는지 확인하면 후보가 빠르게 줄어요. 바뀐 두 숫자의 차이는 7×7에서 중앙값 ${B7.diffMedian}이라, 대부분 줄의 합에 뚜렷하게 드러나요.` },
          { type: 'p', text: `맞바꾼 쌍의 ${B7.sameLinePct}%(7×7)는 같은 가로줄이나 같은 세로줄 안에서 바뀌었어요. 이런 쌍은 한쪽 방향의 합에는 안 보이고 다른 방향에만 보여요. 가로줄이 멀쩡한데 세로줄 두 개가 ±d로 틀렸다면 바로 이 경우예요. 반대로 양쪽 합에 모두 숨는 칸은 거의 없어요. 생성기가 "모든 맞바꿈이 합에 드러나야 한다"는 조건으로 판을 거르기 때문에, 2,000판 중 그런 칸이 있는 판은 ${B7.boardsWithHidden}%뿐이었어요.` },
        ],
      },
      {
        id: 'human',
        title: '사람들은 어떻게 고쳤나',
        blocks: [
          { type: 'p', text: `${H.period.from}부터 ${H.period.to}까지 7×7 챌린지에서 1분 넘게 붙잡은 도전은 ${n(H.attempts)}번(${H.players}명, 판 ${n(H.boards)}개), 그중 마방진을 완성한 건 **${H.clears}번(${H.clearPct}%)**이에요. 완성한 판의 중앙값은 ${H.medianClearMin}분(사분위 ${H.p25ClearMin}~${H.p75ClearMin}분)이고, 실패한 도전은 중앙값 ${H.medianFailMin}분에서 멈췄어요. 몇 분 안에 실마리를 못 잡으면 대개 포기한다는 뜻이에요.` },
          { type: 'p', text: `완성한 판 가운데 맞바꾼 기록이 남은 ${H.withSteps}판을 보면, **${H.exactPct}%가 딱 ${H.minimum}번**, 곧 최소 횟수로 끝냈어요. 나머지는 8번 이상이었고 7번은 한 판도 없었어요. 우연이 아니에요. 맞바꿈 한 번은 숫자 배치(순열)의 홀짝을 뒤집으니, 바뀐 6쌍을 되돌려 원래 답에 닿으려면 맞바꿈 횟수는 언제나 짝수예요. 최소보다 적게 바꾼 판도 없었어요. 기록이 남은 판이 적어서 비율은 참고만 해 주세요.` },
          { type: 'callout', tone: 'tip', title: '마지막 한 쌍은 저절로 풀린다', text: `최소 ${H.minimum}번으로 끝낸 ${H.exactRuns}판에서 맞바꿈 사이의 시간(중앙값)은 첫 다섯 번이 ${Math.min(...H.gapsSec.slice(0, -1))}~${Math.max(...H.gapsSec.slice(0, -1))}초였는데, 마지막 여섯 번째는 ${H.gapsSec[H.gapsSec.length - 1]}초였어요. 다섯 쌍을 고치면 틀린 줄이 두 칸만 가리키니까요. 판이 적어 참고용이지만, 시간은 처음 몇 쌍을 지문으로 찾는 데 들어가요.` },
        ],
      },
      {
        id: 'lessons',
        title: '풀이 순서로 정리하면',
        blocks: [
          { type: 'list', ordered: true, items: [
            `**목표 합부터.** 7×7은 175, 6×6은 111, 5×5는 65. 줄마다 목표와의 차이를 적어 두세요.`,
            '**같은 크기의 +d와 −d를 짝 짓기.** 가로줄에서 +d와 −d, 세로줄에서도 +d와 −d가 보이면, 그 네 줄이 만나는 칸 가운데 값이 d 차이 나는 두 숫자가 범인이에요.',
            '**한 방향에만 보이는 차이는 같은 줄 안의 맞바꿈.** 가로줄은 멀쩡한데 세로줄 두 개만 ±d라면, 같은 가로줄 안에서 바뀐 쌍을 찾으세요.',
            '**대각선은 마지막 확인.** 대각선은 칸이 적게 지나가서 범인을 찾는 데보다 마지막 점검에 좋아요.',
            '**고정 칸은 후보에서 빼기.** 고정 칸은 절대 바뀌지 않았으니, 교차점이 고정 칸이면 그 조합은 버려도 돼요.',
          ] },
          { type: 'p', text: '[마방진 스왑](/magic-square)에서 차이의 지문으로 첫 쌍을 찾아 보세요.' },
        ],
      },
    ],
    sources: [
      '계산 스크립트 scripts/magic-square/swaps.ts: 3×3·4×4 마방진 전수 계산(백트래킹, 6초 남짓), src/lib/magicswap.ts의 generate()로 만든 크기별 판 2,000개 분석, 그리고 logic_runs 마방진 스왑 기록의 읽기 전용 집계. 표 데이터는 이 스크립트가 만든 src/content/devlog/data/magic-square-swaps.ts예요.',
      '게임 규칙: src/lib/magicswap.ts (목표 합 n(n²+1)/2, 크기별 바꾼 쌍 5×5 3쌍·6×6 4쌍·7×7 6쌍, 고정 칸 3개, 홀수 크기는 직교 라틴 방진, 6×6은 콘웨이의 LUX 방법).',
      `챌린지 기록: ${H.period.from}~${H.period.to}, 1분 이상 도전만, ${D.taken} 집계. 개수와 백분위만 읽었어요.`,
      '마방진의 수: Bernard Frénicle de Bessy, "Des quarrez ou tables magiques" (1693); Richard Schroeppel (1973, Martin Gardner, Scientific American 1976에 소개); K. Pinn, C. Wieczerkowski, "Number of Magic Squares from Parallel Tempering Monte Carlo", International Journal of Modern Physics C 9(4), 1998.',
    ],
  },
  en: {
    meta: {
      title: 'The maths of Magic Square Swap — how many magic squares exist, and what the line sums reveal | Making of',
      description: `We counted all ${C3.all} 3×3 and ${n(C4.all)} 4×4 magic squares, analysed 2,000 Magic Square Swap boards per size to see how far the wrong line sums narrow down the moved tiles, and looked at ${n(H.attempts)} real 7×7 challenge attempts.`,
      keywords: ['magic square', 'magic square puzzle', 'number of magic squares', 'magic constant', '4x4 magic square', 'math puzzle'],
    },
    title: 'The maths of Magic Square Swap',
    lead: 'How far do 16 line sums narrow down the 12 culprits among 49 numbers?',
    intro: [
      `[Magic Square Swap](/magic-square) gives you a magic square (every row, column and both diagonals add up to the same number) with a few pairs of numbers swapped, and asks you to swap them back. On the 7×7 challenge board ${B7.swaps} pairs are swapped, so ${B7.moved} numbers are out of place. The only clues are the sums you see on each line.`,
      'This note computes two things. First, how many magic squares exist at all: small boards can be counted completely by computer, large ones are a problem mathematicians have worked on for centuries. Second, how much the line sums narrow down the culprits: we ran the game\'s own board generator 2,000 times per size, and looked at real challenge records to see how people solve it.',
    ],
    summary: `A 7×7 board usually has ${B7.wrongLinesMedian} of 16 lines wrong, and the sums alone leave ${B7.suspectsMedian} candidate cells. Finding the ${B7.moved} culprits is the reasoning after that.`,
    sections: [
      {
        id: 'sum',
        title: 'Where the magic sum comes from',
        blocks: [
          { type: 'p', text: 'An n×n magic square holds 1 to n² once each. Their total is n²(n²+1)/2, shared equally by n rows, so each line adds up to **n(n²+1)/2**: 15 for 3×3, 34 for 4×4, 65 for 5×5, 111 for 6×6 and 175 for 7×7. The target on the game screen is this formula.' },
          { type: 'p', text: 'What does one swap do? Exchange the cell holding a with the cell holding b: the row and column that held a change by (b−a), and those that held b by (a−b). If both cells are in the same row, that row does not change. **A wrong line sum is a fingerprint that tells you how wrong it is**, not only that it is wrong.' },
        ],
      },
      {
        id: 'count',
        title: 'How many magic squares are there?',
        blocks: [
          { type: 'p', text: `We counted them. A backtracking search that cuts every branch whose row overflows the sum found **${C3.all} magic squares of size 3×3 and ${n(C4.all)} of size 4×4**. Counting rotations and reflections (8 symmetries) as one, that is a single 3×3 square and ${n(C4.distinct)} 4×4 squares. The 880 matches the count the French mathematician Frénicle published, by hand, in 1693.` },
          { type: 'table', caption: 'Magic squares by size (rotations and reflections counted once)', head: ['Size', 'Line sum', 'Magic squares', 'Source'], rows: [
            ['3×3', '15', String(C3.distinct), "this note's script (complete count)"],
            ['4×4', '34', n(C4.distinct), "this note's script (complete count); Frénicle, 1693"],
            ['5×5', '65', '275,305,224', 'Schroeppel, 1973 (complete computer count)'],
            ['6×6', '111', 'about 1.8 × 10¹⁹ (estimate)', 'Pinn and Wieczerkowski, 1998 (Monte Carlo estimate)'],
            ['7×7', '175', 'unknown', '—'],
          ] },
          { type: 'p', text: "From a single 3×3 square to over 275 million at 5×5, and nobody knows the exact number at 6×6, let alone 7×7. So PUZZLTHINK's generator does not pick a magic square, it **builds** one: two orthogonal Latin squares laid over each other for odd sizes, Conway's LUX method for 6×6. Then it mixes in random transformations that keep a magic square magic: turns, flips, the complement v → n²+1−v, and paired row-and-column shuffles." },
          { type: 'callout', tone: 'note', title: 'Why three numbers are fixed', text: 'On every board three cells are locked (one in each of three different rows and columns). That stops anyone from simply typing in a memorised square. In return, any magic square that keeps the locked cells counts as solved, not only the one the generator built: with this many magic squares, a "different answer" is possible in principle.' },
        ],
      },
      {
        id: 'fingerprint',
        title: 'How many lines are wrong, how many cells are suspects',
        blocks: [
          { type: 'p', text: 'We generated 2,000 boards per size (seeds 1–2,000) and counted, on the board as dealt, the wrong lines and the candidate cells. A candidate is a cell **where a wrong row meets a wrong column**, minus the locked cells. A moved number usually breaks both its row and its column, so it is likely to sit at such a crossing.' },
          { type: 'figure', node: linesChart('en'), caption: `Wrong lines on 7×7 boards. The median is ${B7.wrongLinesMedian} of ${B7.lines}.` },
          { type: 'table', caption: '2,000 boards per size', head: ['Size', 'Pairs swapped', 'Tiles moved', 'Wrong lines (median)', 'Candidates (median / top 10%)', 'Swaps within one line'], rows: D.boards.map((b) => [`${b.n}×${b.n}`, String(b.swaps), String(b.moved), `${b.wrongLinesMedian} / ${b.lines}`, `${b.suspectsMedian} / ${b.suspectsP90}`, `${b.sameLinePct}%`]) },
          { type: 'figure', node: sizeChart('en'), caption: 'The line sums alone leave two to three times as many candidates as moved tiles.' },
          { type: 'p', text: `A 7×7 board usually has **${B7.wrongLinesMedian} of ${B7.lines} lines** wrong. With most lines wrong, "which lines are wrong" narrows little: the median candidate count is **${B7.suspectsMedian} cells**, nearly three times the ${B7.moved} moved tiles. 5×5 leaves ${B(5).suspectsMedian} candidates for ${B(5).moved} culprits, 6×6 leaves ${B(6).suspectsMedian} for ${B(6).moved}.` },
          { type: 'p', text: `So **how wrong** matters more than which. If one row is +12 and another −12, there is probably a swapped pair between them whose values differ by 12; check that the columns point to the same pair and the candidates collapse quickly. The two numbers in a swap differ by a median of ${B7.diffMedian} on 7×7, so most swaps leave a clear mark in the sums.` },
          { type: 'p', text: `${B7.sameLinePct}% of swaps (7×7) stay inside one row or one column. Such a swap is invisible in that direction and shows only in the other: rows all correct but two columns off by ±d is exactly this case. A tile hidden in both directions is almost impossible: the generator rejects boards where a swap does not show in the sums, and only ${B7.boardsWithHidden}% of the 2,000 boards had such a tile.` },
        ],
      },
      {
        id: 'human',
        title: 'How people repaired the boards',
        blocks: [
          { type: 'p', text: `From ${H.period.from} to ${H.period.to} there were ${n(H.attempts)} 7×7 challenge attempts lasting over a minute (${H.players} players, ${n(H.boards)} boards), and **${H.clears} (${H.clearPct}%)** ended with a magic square. Clears took a median of ${H.medianClearMin} minutes (quartiles ${H.p25ClearMin}–${H.p75ClearMin}); failed attempts stopped at a median of ${H.medianFailMin}. If no thread turns up within a few minutes, most people give up.` },
          { type: 'p', text: `Of the cleared boards, ${H.withSteps} kept their swap log: **${H.exactPct}% used exactly ${H.minimum} swaps**, the minimum. The rest used 8 or more, and not one used 7. That is no accident: every swap flips the parity of the arrangement (as a permutation), so getting back to the original answer from 6 swapped pairs always takes an even number of swaps. None used fewer than the minimum either. Few boards kept a log, so treat the shares as a hint.` },
          { type: 'callout', tone: 'tip', title: 'The last pair solves itself', text: `On the ${H.exactRuns} boards finished in exactly ${H.minimum} swaps, the median time between swaps was ${Math.min(...H.gapsSec.slice(0, -1))}–${Math.max(...H.gapsSec.slice(0, -1))} s for the first five, and ${H.gapsSec[H.gapsSec.length - 1]} s for the sixth: once five pairs are fixed, the wrong lines point at just two cells. Few boards, so take it as a hint, but the time goes into reading the first pairs from the fingerprints.` },
        ],
      },
      {
        id: 'lessons',
        title: 'As a solving order',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**Start from the target sum.** 175 for 7×7, 111 for 6×6, 65 for 5×5. Note each line\'s difference from it.',
            '**Pair a +d with a −d.** If rows show +d and −d and columns show +d and −d, the culprits are two numbers d apart where those four lines cross.',
            '**A difference in one direction only means a swap within a line.** Rows fine, two columns off by ±d: look for a pair swapped within one row.',
            '**Diagonals last.** They cross few cells, so they are better as a final check than as a lead.',
            '**Drop the locked cells.** They never moved; a crossing on a locked cell rules that combination out.',
          ] },
          { type: 'p', text: 'Find your first pair from the fingerprints in [Magic Square Swap](/magic-square).' },
        ],
      },
    ],
    sources: [
      'Script scripts/magic-square/swaps.ts: complete count of 3×3 and 4×4 magic squares (backtracking, about 6 s), analysis of 2,000 boards per size from generate() in src/lib/magicswap.ts, and read-only aggregates of Magic Square Swap runs in logic_runs. The tables read src/content/devlog/data/magic-square-swaps.ts, written by that script.',
      'Rules: src/lib/magicswap.ts (target n(n²+1)/2; pairs swapped: 3 on 5×5, 4 on 6×6, 6 on 7×7; three locked cells; orthogonal Latin squares for odd sizes, Conway\'s LUX method for 6×6).',
      `Challenge records: ${H.period.from} to ${H.period.to}, attempts of a minute or more, taken ${D.taken}. Only counts and percentiles were read.`,
      'Counts of magic squares: Bernard Frénicle de Bessy, "Des quarrez ou tables magiques" (1693); Richard Schroeppel (1973, reported by Martin Gardner in Scientific American, 1976); K. Pinn and C. Wieczerkowski, "Number of Magic Squares from Parallel Tempering Monte Carlo", International Journal of Modern Physics C 9(4), 1998.',
    ],
  },
};

export default article;
