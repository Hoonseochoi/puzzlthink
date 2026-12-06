// 개발 이야기: 한붓길은 왜 한붓그리기보다 어려울까 — Euler paths vs Hamiltonian paths, how many routes a bare grid
// allows, how few numbers make one route unique, and how the 7×7 challenge is drawn. Every number comes from
// scripts/one-stroke/one-stroke.ts via the generated ./data/one-stroke.ts (path counts, generator boards 1–300,
// logic_runs aggregates taken 2026-12-06). Scheduled: goes live 2026-12-18 KST.
import type { DevlogArticle } from './types';
import { GTBarChart } from '@/components/game-theory/GTCharts';
import { ONE_STROKE as D } from './data/one-stroke';
import { PRACTICE_CURVES } from './data/practice-curves';

type Loc = 'ko' | 'en';
const n = (v: number) => v.toLocaleString('en-US');
const P = (size: number) => D.paths.find((p) => p.n === size)!;
const Gn = (size: number) => D.gen.find((g) => g.n === size)!;
const H = D.human;
const P7 = P(7), G7 = Gn(7);
const extra = (i: number) => H.extraDist[i];
const PC = PRACTICE_CURVES.games.find((g) => g.id === 'onestroke')!;

const numbersChart = (loc: Loc) => (
  <GTBarChart
    label={loc === 'ko' ? '판 생성기가 남긴 숫자의 수 (크기마다 판 300개)' : 'Numbers the generator leaves (300 boards per size)'}
    categories={D.gen.map((g) => `${g.n}×${g.n}`)}
    series={[
      { name: loc === 'ko' ? '중앙값' : 'median', values: D.gen.map((g) => g.numbersMedian) },
      { name: loc === 'ko' ? '가장 많을 때' : 'most', values: D.gen.map((g) => g.numbersMax) },
    ]}
    unit=""
    decimals={0}
  />
);
const extraChart = (loc: Loc) => (
  <GTBarChart
    label={loc === 'ko' ? `완주한 판에서 선을 그은 횟수 − 최소 ${H.lines}번` : `Lines drawn in a clear, minus the minimum ${H.lines}`}
    categories={H.extraDist.map((e) => (e.to === null ? `${e.from}+` : e.from === e.to ? String(e.from) : `${e.from}–${e.to}`))}
    series={[{ name: loc === 'ko' ? '완주의 비율' : 'share of clears', values: H.extraDist.map((e) => e.pct) }]}
    xLabel={loc === 'ko' ? '최소보다 더 그은 선' : 'extra lines over the minimum'}
  />
);

const article: DevlogArticle = {
  slug: 'one-stroke-hamiltonian',
  category: 'making',
  games: ['onestroke'],
  published: '2026-12-18',
  publishAt: '2026-12-18',
  updated: '2026-12-18',
  ko: {
    meta: {
      title: '한붓길은 왜 한붓그리기보다 어려울까 — 오일러 경로와 해밀턴 경로, 7×7 판의 길 1,353만 개 | 개발 이야기',
      description: `선을 한 번씩 지나는 한붓그리기는 홀수 점만 세면 풀리지만, 칸을 한 번씩 지나는 한붓길(해밀턴 경로)은 그런 지름길이 없어요. 빈 7×7 판의 길 ${n(P7.undirected)}개를 직접 세고, 숫자 몇 개가 그 길을 하나로 줄이는 방법과 실제 챌린지 ${n(H.attempts)}번의 풀이를 정리했어요.`,
      keywords: ['한붓그리기', '한붓길', '해밀턴 경로', '오일러 경로', '쾨니히스베르크 다리', 'NP 완전', '그래프 이론 퍼즐'],
    },
    title: '한붓길은 왜 한붓그리기보다 어려울까',
    lead: '선을 한 번씩 지나는 문제와 칸을 한 번씩 지나는 문제. 한 글자 차이가 수학에서는 하늘과 땅 차이예요.',
    intro: [
      '어릴 때 하던 한붓그리기는 종이에서 펜을 떼지 않고, 같은 선을 두 번 지나지 않고 그림을 그리는 놀이예요. PUZZLTHINK의 [한붓길](/one-stroke)은 비슷해 보이지만 조건이 달라요. 1에서 출발해 숫자를 차례로 지나 마지막 숫자에서 끝나되, **모든 칸을 정확히 한 번씩** 지나야 해요. 선이 아니라 칸이 기준이에요.',
      `이 작은 차이 때문에 두 문제는 수학에서 전혀 다른 대접을 받아요. 하나는 18세기에 완전히 풀렸고, 다른 하나는 지금도 "빠른 풀이법이 있는가"가 컴퓨터 과학의 가장 큰 미해결 문제와 이어져 있어요. 이 글은 그 차이를 설명하고, 빈 판에 길이 몇 개나 있는지 직접 센 뒤, 숫자 몇 개로 길을 하나로 만드는 방법과 실제 7×7 챌린지 기록 ${n(H.attempts)}번을 살펴봐요.`,
    ],
    summary: `빈 7×7 판에는 길이 ${n(P7.undirected)}개 있어요. 판 생성기는 숫자 ${G7.numbersMedian}개 안팎으로 그걸 하나로 줄여요. 사람들은 그 길을 중앙값 ${H.medianClearSec}초에 찾았어요.`,
    sections: [
      {
        id: 'euler',
        title: '한붓그리기: 홀수 점만 세면 끝',
        blocks: [
          { type: 'p', text: '1736년 오일러는 쾨니히스베르크의 다리 일곱 개를 한 번씩만 건너 산책할 수 있는지를 묻는 문제를 풀었어요. 답은 "없다"였고, 이유가 놀랍도록 간단해요. 길 중간에 지나는 점은 들어온 만큼 나가야 하니 연결된 선의 수가 짝수여야 해요. 선이 홀수 개 모인 점은 출발점이나 도착점만 될 수 있어요.' },
          { type: 'p', text: '그래서 **연결된 그림을 한붓에 그릴 수 있는 조건은 홀수 점이 0개 또는 2개**인 것이에요. 그리고 이 조건만 맞으면 언제나 그릴 수 있어요. 점과 선이 아무리 많아도 각 점의 선만 세면 몇 초 만에 답이 나와요. 컴퓨터 과학의 말로는 선의 수에 비례하는 시간에 풀리는 쉬운 문제예요.' },
        ],
      },
      {
        id: 'hamilton',
        title: '한붓길: 지름길이 없는 문제',
        blocks: [
          { type: 'p', text: '모든 **점(칸)**을 한 번씩 지나는 길은 해밀턴 경로라고 불러요. 1857년 해밀턴이 정십이면체의 꼭짓점을 한 번씩 도는 "이코시안 게임"을 만든 데서 온 이름이에요. 이 문제에는 오일러의 "홀수 점 세기" 같은 간단한 판정법이 알려져 있지 않아요.' },
          { type: 'p', text: '1972년 카프는 일반 그래프에서 해밀턴 경로가 있는지 묻는 문제가 **NP 완전**이라는 걸 보였어요. NP 완전 문제 중 하나라도 빠르게(입력 크기의 다항식 시간에) 푸는 방법이 있으면 모두가 풀리는데, 아직 아무도 그런 방법을 찾지 못했어요. 이타이·파파디미트리우·스와르크피터는 1982년에 격자 모양 그래프(구멍이 있는 격자)로 좁혀도 여전히 NP 완전이라는 걸 보였어요. 한붓길이 바로 그 격자 위의 문제예요.' },
          { type: 'callout', tone: 'note', title: '그럼 7×7은 왜 몇 초 만에 풀리나', text: 'NP 완전은 "판이 커질수록 최악의 경우가 폭발한다"는 뜻이지, 작은 판이 어렵다는 뜻은 아니에요. 게다가 한붓길의 판은 길이 정확히 하나만 남도록 숫자를 놓아 만든 퍼즐이에요. 사람에게 필요한 건 모든 길을 뒤지는 게 아니라, 아래에서 볼 몇 가지 "강제되는 칸"을 찾는 추론이에요.' },
        ],
      },
      {
        id: 'count',
        title: '빈 판에는 길이 몇 개나 있을까',
        blocks: [
          { type: 'p', text: '숫자가 하나도 없는 n×n 판에서, 칸을 한 번씩 지나는 길(가로·세로로만 이동)을 모두 셌어요. 남은 칸이 끊기지 않았는지, 끝점이 아닌 칸에 빈 이웃이 둘 이상 남았는지를 매 걸음 확인해 막다른 가지를 일찍 잘라 내는 깊이 우선 탐색이에요. 게임의 정답 검사(countSolutions)와 같은 방식의 가지치기예요.' },
          { type: 'table', caption: '빈 n×n 판의 해밀턴 경로 (방향을 무시하면 절반)', head: ['크기', '칸', '길 (방향 구분)', '길 (방향 무시)', '한 크기 작은 판 대비'], rows: D.paths.map((p, i) => [`${p.n}×${p.n}`, String(p.n * p.n), n(p.directed), n(p.undirected), i ? `${Math.round(p.undirected / D.paths[i - 1].undirected)}배` : '—']) },
          { type: 'p', text: `2×2는 4개, 3×3은 20개, 4×4는 276개로 시작해서 **7×7에서는 ${n(P7.undirected)}개**가 돼요. 판이 한 칸씩 커질 때마다 수십 배씩 불어나요. 7×7은 방향까지 구분한 ${n(P7.directed)}개의 길을 하나하나 따라가느라 이 사이트를 만드는 컴퓨터에서 2분쯤 걸렸어요. 8×8이면 같은 방법으로는 몇 시간이 걸릴 거예요. 방향을 구분한 수는 정수열 사전 OEIS의 A096969(1부터 n²까지를 이웃끼리 이어지게 채우는 방법의 수)와 같아요.` },
        ],
      },
      {
        id: 'numbers',
        title: '숫자 몇 개가 천만 개를 하나로',
        blocks: [
          { type: 'p', text: '판 생성기는 이렇게 일해요. 먼저 무작위로 한 줄짜리 길을 만들어요(길 끝을 이웃 칸으로 옮겨 붙이는 "백바이트" 이동을 반복해요). 그 길의 출발과 끝, 그리고 중간 몇 곳에 순서대로 숫자를 적어요. 정답 검사로 다른 길이 있는지 찾고, 있으면 두 길이 처음 갈라지는 칸에 숫자를 하나 더 박아요. 길이 하나가 되면, 이번엔 숫자를 하나씩 지워 보며 여전히 하나인 것만 남겨요.' },
          { type: 'figure', node: numbersChart('ko'), caption: '크기마다 씨앗 1~300으로 만든 판의 숫자 개수. 실제 챌린지 판이 아니라 같은 생성기로 새로 만든 판이에요.' },
          { type: 'table', caption: '크기별 판 300개: 남은 숫자와, 1과 마지막 숫자만 남겼을 때의 길 수', head: ['크기', '숫자 (중앙값, 최소~최대)', '숫자 칸 비율', '1과 끝 숫자만 있을 때 길'], rows: D.gen.map((g) => [`${g.n}×${g.n}`, `${g.numbersMedian} (${g.numbersMin}~${g.numbersMax})`, `${g.densityPct}%`, g.endsOnlyCapped >= 100 ? '모든 판에서 1,000개 이상' : `중앙값 ${n(g.endsOnlyMedian)}개 (${g.endsOnlyCapped}%는 1,000개 이상)`]) },
          { type: 'p', text: `7×7 판에는 숫자가 중앙값 **${G7.numbersMedian}개**, 49칸의 ${G7.densityPct}%만 있어요. 출발과 끝만 정해 두면 7×7은 모든 판에서 길이 1,000개가 넘게 남는데, 중간 숫자 여덟 개 안팎이 그걸 하나로 줄여요. 숫자 하나가 길의 수를 몇 분의 일로 깎는 셈이에요. 판이 클수록 숫자 칸의 비율은 오히려 줄어요. 큰 판에서는 숫자 하나가 묶는 범위가 넓기 때문이에요.` },
        ],
      },
      {
        id: 'forced',
        title: '강제되는 칸: 사람이 쓰는 추론',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**구석은 두 갈래뿐.** 구석 칸은 이웃이 둘이에요. 1이나 마지막 숫자가 아니라면 길은 반드시 그 두 이웃으로 들어오고 나가요. 구석 네 곳의 선이 처음부터 정해지는 셈이에요.',
            '**막힌 칸은 연쇄로 퍼진다.** 선이 그어지면서 빈 이웃이 둘만 남은 칸이 생기면, 그 칸도 구석처럼 두 선이 정해져요. 한붓길 풀이의 대부분이 이 연쇄예요.',
            '**섬을 만들지 않기.** 길이 판을 둘로 가르면 한쪽은 다시 들어갈 수 없어요. 숫자의 순서상 아직 가야 할 칸이 반대편에 남아 있다면, 그 선은 틀린 선이에요.',
            '**체스판 색칠.** 칸을 체스판처럼 칠하면 길은 매 걸음 색을 바꿔요. 7×7은 한 색이 25칸, 다른 색이 24칸이라 49칸을 다 지나는 길은 **25칸짜리 색(구석과 같은 색)에서 시작하고 끝나야** 해요. 1과 마지막 숫자가 구석과 같은 색에 있는 이유예요.',
          ] },
        ],
      },
      {
        id: 'human',
        title: '사람들은 어떻게 그렸나',
        blocks: [
          { type: 'p', text: `${H.period.from}부터 ${H.period.to}까지 7×7 챌린지는 ${n(H.attempts)}번(${H.players}명, 판 ${n(H.boards)}개) 끝났고, 그중 **${H.clearPct}%가 완주**였어요. 완주에 걸린 시간은 중앙값 **${H.medianClearSec}초**, 절반이 ${H.p25ClearSec}~${H.p75ClearSec}초 사이였고, 2분(${H.p90ClearSec}초)이 넘은 판은 10%뿐이에요. 다른 퍼즐과 달리 1분 안에 끝나는 판이 대부분이라, 이 글에서는 짧은 도전도 모두 셌어요. 실패한 도전은 중앙값 ${H.medianFailSec}초에서 멈췄어요.` },
          { type: 'figure', node: extraChart('ko'), caption: `편집 기록이 남은 완주 ${n(H.logged)}판. 0이면 선 ${H.lines}개를 한 번도 고치지 않고 그은 판이에요.` },
          { type: 'p', text: `49칸을 잇는 데 필요한 선은 ${H.lines}개예요. 편집 기록이 남은 완주를 보면, 선을 놓은 횟수는 중앙값 ${H.addMedian}번, 지운 횟수는 중앙값 ${H.eraseMedian}번이에요. **한 번도 지우지 않은 판이 ${H.noErasePct}%**, 그중에서도 선을 딱 ${H.lines}번만 그어 끝낸 판이 ${extra(0).pct}%였어요. 반대로 ${extra(3).pct}%는 최소보다 16번 이상 더 그었어요. 길을 끝까지 내다본 사람도, 그어 보며 찾은 사람도 많아요. 끊긴 칸 표시(✕)는 완주의 ${H.crossUsersPct}%에서 쓰였어요.` },
          { type: 'p', text: `한붓길은 우리 논리 퍼즐 가운데 손에 익는 속도가 가장 빠른 축이었어요. [연습 곡선 글](/devlog/practice-curves)에서 10판째 완주는 첫 완주보다 중앙값 기준 ${PC.firstMin}분에서 ${PC.tenthMin}분으로 줄었어요. 위의 강제되는 칸을 몇 번 써 보면 길이 "보이기" 시작해요.` },
        ],
      },
      {
        id: 'lessons',
        title: '정리하면',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**선이냐 칸이냐.** 선을 한 번씩이면 오일러의 홀수 점 세기로 끝나지만, 칸을 한 번씩이면 일반적인 지름길이 없어요.',
            `**빈 판은 길투성이.** 7×7에 ${n(P7.undirected)}개. 숫자가 그 대부분을 지워 줘요.`,
            '**구석부터, 연쇄로.** 이웃이 둘뿐인 칸의 선은 정해져 있어요. 그은 선이 만든 새 "두 갈래 칸"을 따라가세요.',
            '**색으로 검산.** 7×7에서 길은 구석 색에서 시작해 구석 색에서 끝나요. 끝이 다른 색으로 향한다면 어딘가 틀렸어요.',
          ] },
          { type: 'p', text: '[한붓길](/one-stroke) 7×7 챌린지에서 구석의 선부터 그어 보세요.' },
        ],
      },
    ],
    sources: [
      '계산 스크립트 scripts/one-stroke/one-stroke.ts와 scripts/one-stroke/hampath-count.ts: 빈 격자의 해밀턴 경로 전수 계산(7×7은 2분 남짓, 결과를 scripts/one-stroke/hampath-7.json에 저장), src/lib/onestroke.ts의 generate()로 만든 크기별 판 300개 분석, logic_runs 한붓길 기록의 읽기 전용 집계. 표 데이터는 src/content/devlog/data/one-stroke.ts예요.',
      '게임 규칙과 생성기: src/lib/onestroke.ts (가로·세로 이동, 모든 칸 한 번, 숫자 순서, 백바이트로 만든 무작위 경로, countSolutions의 가지치기, 숫자 다듬기).',
      `챌린지 기록: ${H.period.from}~${H.period.to}, 끝난 도전 전체, ${D.taken} 집계. 개수와 백분위만 읽었어요.`,
      'L. Euler, "Solutio problematis ad geometriam situs pertinentis" (1736); R. M. Karp, "Reducibility among Combinatorial Problems" (1972); A. Itai, C. H. Papadimitriou, J. L. Szwarcfiter, "Hamilton Paths in Grid Graphs", SIAM Journal on Computing 11(4), 1982; OEIS A096969.',
    ],
  },
  en: {
    meta: {
      title: 'Why One Stroke is harder than drawing a figure in one stroke — Euler paths, Hamiltonian paths and 13.5 million routes on 7×7 | Making of',
      description: `Drawing every line once is settled by counting odd points; visiting every cell once (a Hamiltonian path) has no such shortcut. We counted all ${n(P7.undirected)} routes of an empty 7×7 grid, showed how a few numbers cut them to one, and looked at ${n(H.attempts)} real challenge attempts.`,
      keywords: ['one stroke puzzle', 'Hamiltonian path', 'Euler path', 'Königsberg bridges', 'NP-complete', 'graph theory puzzle'],
    },
    title: 'Why One Stroke is harder than drawing in one stroke',
    lead: 'Pass every line once, or pass every cell once. One word apart, worlds apart in mathematics.',
    intro: [
      'The childhood game of drawing a figure in one stroke asks you to draw without lifting the pen and without going over a line twice. PUZZLTHINK\'s [One Stroke](/one-stroke) looks similar but asks something else: start on 1, pass the numbers in order, end on the last number, and visit **every cell exactly once**. Cells, not lines.',
      `That small difference puts the two problems in different worlds. One was solved completely in the 18th century; for the other, "is there a fast method?" is tied to the biggest open problem in computer science. This note explains the gap, counts how many routes an empty board allows, shows how a few numbers make one route unique, and looks at ${n(H.attempts)} real 7×7 challenge attempts.`,
    ],
    summary: `An empty 7×7 board allows ${n(P7.undirected)} routes. The generator cuts them to one with about ${G7.numbersMedian} numbers. People found that route in a median of ${H.medianClearSec} seconds.`,
    sections: [
      {
        id: 'euler',
        title: 'Drawing in one stroke: count the odd points',
        blocks: [
          { type: 'p', text: 'In 1736 Euler settled whether one could walk across the seven bridges of Königsberg crossing each exactly once. The answer was no, for a strikingly simple reason: a point passed through in the middle of the walk must be left as many times as it is entered, so it needs an even number of lines. A point with an odd number of lines can only be the start or the end.' },
          { type: 'p', text: 'So **a connected figure can be drawn in one stroke exactly when it has zero or two odd points**, and whenever that holds, it always can. However many points and lines, counting the lines at each point gives the answer in seconds. In computer-science terms, it is an easy problem, solved in time proportional to the number of lines.' },
        ],
      },
      {
        id: 'hamilton',
        title: 'One Stroke: a problem with no shortcut',
        blocks: [
          { type: 'p', text: 'A route through every **point (cell)** exactly once is a Hamiltonian path, after the "Icosian game" Hamilton made in 1857, touring the corners of a dodecahedron. For this problem no simple test like Euler\'s odd-point count is known.' },
          { type: 'p', text: 'In 1972 Karp showed that deciding whether a general graph has a Hamiltonian path is **NP-complete**. If any NP-complete problem could be solved quickly (in polynomial time), all of them could, and nobody has found such a method. In 1982 Itai, Papadimitriou and Szwarcfiter showed it stays NP-complete even for grid graphs (grids with holes). One Stroke lives on exactly such grids.' },
          { type: 'callout', tone: 'note', title: 'Then why is a 7×7 solved in seconds?', text: 'NP-complete means the worst cases explode as boards grow, not that small boards are hard. Besides, a One Stroke board is a puzzle built so that exactly one route survives its numbers. What a person needs is not to search every route but to find a few "forced cells", which we look at below.' },
        ],
      },
      {
        id: 'count',
        title: 'How many routes does an empty board allow?',
        blocks: [
          { type: 'p', text: 'We counted every route (moving across or down) that visits each cell of an empty n×n board once. The depth-first search checks at every step that the remaining cells are still connected and that every free cell except one end keeps two open sides, cutting dead branches early: the same kind of pruning as the game\'s own solution check (countSolutions).' },
          { type: 'table', caption: 'Hamiltonian paths on an empty n×n grid (half as many ignoring direction)', head: ['Size', 'Cells', 'Routes (directed)', 'Routes (undirected)', 'vs one size smaller'], rows: D.paths.map((p, i) => [`${p.n}×${p.n}`, String(p.n * p.n), n(p.directed), n(p.undirected), i ? `×${Math.round(p.undirected / D.paths[i - 1].undirected)}` : '—']) },
          { type: 'p', text: `From 4 routes on 2×2, 20 on 3×3 and 276 on 4×4 it grows to **${n(P7.undirected)} on 7×7**, tens of times more with each size. Following all ${n(P7.directed)} directed routes of 7×7 one by one took about two minutes on our machine; 8×8 would take hours this way. The directed counts match OEIS A096969 (ways to fill an n×n grid with 1 to n² so that each number is next to its successor).` },
        ],
      },
      {
        id: 'numbers',
        title: 'A few numbers turn millions into one',
        blocks: [
          { type: 'p', text: 'The generator works like this. It makes a random route through every cell (repeated "backbite" moves, which re-attach the end of the path to a neighbour). It writes numbers in order at the start, the end and a few points in between. The solution check looks for another route; if there is one, a number goes on the first cell where the two routes part. Once the route is unique, it tries deleting numbers one by one and keeps only the deletions that leave it unique.' },
          { type: 'figure', node: numbersChart('en'), caption: 'Numbers on boards built from seeds 1–300 per size: fresh boards from the same generator, not the live challenge boards.' },
          { type: 'table', caption: '300 boards per size: numbers left, and routes with only 1 and the last number', head: ['Size', 'Numbers (median, min–max)', 'Share of cells', 'Routes with only 1 and the end'], rows: D.gen.map((g) => [`${g.n}×${g.n}`, `${g.numbersMedian} (${g.numbersMin}–${g.numbersMax})`, `${g.densityPct}%`, g.endsOnlyCapped >= 100 ? '1,000 or more on every board' : `median ${n(g.endsOnlyMedian)} (${g.endsOnlyCapped}% have 1,000+)`]) },
          { type: 'p', text: `A 7×7 board carries a median of **${G7.numbersMedian} numbers**, only ${G7.densityPct}% of its 49 cells. With just the start and the end fixed, every 7×7 board still has over 1,000 routes; about eight numbers in between bring that down to one, each number cutting the count to a fraction. The bigger the board, the smaller the share of numbered cells: on a big board one number constrains a wider area.` },
        ],
      },
      {
        id: 'forced',
        title: 'Forced cells: how people reason',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**A corner has two ways only.** A corner cell has two neighbours. Unless it holds 1 or the last number, the route must enter and leave through both. The lines at all four corners are fixed from the start.',
            '**Blocked cells spread in chains.** As lines go in, a cell left with only two free neighbours behaves like a corner: both its lines are fixed. Most of a One Stroke solve is this chain.',
            '**Never make an island.** If the route splits the board in two, one side can never be entered again. If, by the order of the numbers, cells still to be visited lie on the far side, that line is wrong.',
            '**Colour it like a chessboard.** The route changes colour at every step. A 7×7 has 25 cells of one colour and 24 of the other, so a route through all 49 must **start and end on the 25-cell colour (the corners\' colour)**. That is why 1 and the last number sit on the corners\' colour.',
          ] },
        ],
      },
      {
        id: 'human',
        title: 'How people drew it',
        blocks: [
          { type: 'p', text: `From ${H.period.from} to ${H.period.to}, ${n(H.attempts)} 7×7 challenge runs ended (${H.players} players, ${n(H.boards)} boards), and **${H.clearPct}% were clears**. A clear took a median of **${H.medianClearSec} seconds**, half of them between ${H.p25ClearSec} and ${H.p75ClearSec}; only a tenth took over two minutes (${H.p90ClearSec} s). Unlike our other puzzles most clears finish within a minute, so here every run counts, short ones included. Failed runs stopped at a median of ${H.medianFailSec} seconds.` },
          { type: 'figure', node: extraChart('en'), caption: `${n(H.logged)} clears with an edit log. 0 means all ${H.lines} lines were drawn without a single correction.` },
          { type: 'p', text: `Joining 49 cells takes ${H.lines} lines. In the clears with an edit log, lines were placed a median of ${H.addMedian} times and erased a median of ${H.eraseMedian} times. **${H.noErasePct}% never erased anything**, and ${extra(0).pct}% drew exactly ${H.lines} lines and were done. At the other end, ${extra(3).pct}% drew 16 or more extra. Plenty of people saw the route to the end, and plenty found it by drawing. The ✕ mark for a cut was used in ${H.crossUsersPct}% of clears.` },
          { type: 'p', text: 'One Stroke was among the quickest of our logic puzzles to get into the hand: in [the practice-curve note](/devlog/practice-curves), the median tenth clear fell from ${PC.firstMin} to ${PC.tenthMin} minutes against the first. Use the forced cells above a few times and the route starts to "show".' },
        ],
      },
      {
        id: 'lessons',
        title: 'In short',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**Lines or cells.** Every line once: Euler\'s odd-point count settles it. Every cell once: no general shortcut is known.',
            `**An empty board is full of routes.** ${n(P7.undirected)} on 7×7. The numbers erase almost all of them.`,
            '**Corners first, then the chain.** A cell with only two neighbours has its lines fixed. Follow the new two-way cells each line creates.',
            '**Check with colours.** On 7×7 the route starts and ends on the corners\' colour. If an end is heading for the other colour, something is wrong.',
          ] },
          { type: 'p', text: 'In the [One Stroke](/one-stroke) 7×7 challenge, start with the corner lines.' },
        ],
      },
    ],
    sources: [
      'Scripts scripts/one-stroke/one-stroke.ts and scripts/one-stroke/hampath-count.ts: complete count of Hamiltonian paths on empty grids (7×7 takes about two minutes; its result is saved in scripts/one-stroke/hampath-7.json), analysis of 300 boards per size from generate() in src/lib/onestroke.ts, and read-only aggregates of One Stroke runs in logic_runs. The tables read src/content/devlog/data/one-stroke.ts.',
      'Rules and generator: src/lib/onestroke.ts (moves across or down, every cell once, numbers in order, random route by backbite moves, the pruning of countSolutions, trimming numbers).',
      `Challenge records: ${H.period.from} to ${H.period.to}, every finished run, taken ${D.taken}. Only counts and percentiles were read.`,
      'L. Euler, "Solutio problematis ad geometriam situs pertinentis" (1736); R. M. Karp, "Reducibility among Combinatorial Problems" (1972); A. Itai, C. H. Papadimitriou, J. L. Szwarcfiter, "Hamilton Paths in Grid Graphs", SIAM Journal on Computing 11(4), 1982; OEIS A096969.',
    ],
  },
};

export default article;
