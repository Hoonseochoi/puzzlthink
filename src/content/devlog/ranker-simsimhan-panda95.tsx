// 랭커 플레이 분석: 심심한 판다95님의 슬리더링크. Every number comes from ./data/ranker-columns.ts (aggregates of the
// player's own clears, taken 2026-12-20). Inferences are marked as such in the text.
import type { DevlogArticle } from './types';
import { CONTACT, D, FIG, HOW_READ, SB, TAKEN, boards, drop, mmss, phaseChart, r0, sources, vsTable, weekChart } from './ranker-shared';

const P = D.slither['simsimhan-panda95'];
const w = P.weeks;
const first0 = r0(P.openTouch0);
const pauseEarly = r0(P.pauseWhere[0] + P.pauseWhere[1]);

const article: DevlogArticle = {
  slug: 'ranker-simsimhan-panda95',
  category: 'players',
  games: ['slitherlink'],
  published: '2026-12-20',
  updated: '2026-12-20',
  ko: {
    meta: {
      title: '심심한 판다95님의 슬리더링크 플레이 분석 — 0부터 지우고, 같은 박자로 | 랭커 플레이 분석',
      description: `슬리더링크 랭커 심심한 판다95님의 클리어 ${P.clears}판을 수 단위로 분석했어요. 첫 수는 거의 늘 0 옆, 공짜 패턴을 먼저 다 끝내는 순서, 한 판에 ${P.pausesPerRun}번뿐인 긴 생각, 주마다 빨라진 기록까지. 중급자가 따라 할 수 있는 연습법으로 정리했어요.`,
      keywords: ['슬리더링크 공략', '슬리더링크 잘하는 법', '슬리더링크 랭커', '심심한 판다95', '슬리더링크 빨리 푸는 법', '슬리더링크 0 패턴', 'PUZZLTHINK 랭킹'],
    },
    title: '심심한 판다95님의 슬리더링크 플레이 분석',
    lead: '0부터 지우고 시작해서, 처음부터 끝까지 같은 박자로. 멈추는 일이 거의 없어요.',
    intro: [
      `심심한 판다95님은 ${TAKEN} 기준 슬리더링크 순위 4위, 맵을 157개 가진 랭커예요. 11×11 점 판을 중앙값 **${mmss(P.med11, 'ko')}**에 풀고, 가장 빠른 판은 ${mmss(P.best11, 'ko')}였어요. 다른 플레이어들의 같은 크기 판 중앙값(${mmss(SB.med11, 'ko')})의 절반이 안 돼요.`,
      `이 글은 심심한 판다95님의 클리어 ${P.clears}판에 남은 수의 순서와 시간을 하나하나 따라가 본 분석이에요. 어디서 시작하는지, ✕를 언제 쓰는지, 어디서 멈추는지를 보면 빠른 이유가 꽤 또렷하게 보여요.`,
    ],
    summary: `첫 수의 ${first0}%가 0 옆. 공짜 패턴을 먼저 다 끝내고, 한 판에 ${P.pausesPerRun}번만 멈추는 고른 박자. 4주 만에 ${drop(w[0][1], w[w.length - 1][1])}% 빨라졌어요.`,
    sections: [
      {
        id: 'glance',
        title: '기록 한눈에',
        blocks: [
          vsTable(P, 'ko'),
          { type: 'p', text: `표에서 눈에 띄는 건 **멈춘 횟수**예요. 5초 넘게 손이 멈춘 일이 한 판에 평균 ${P.pausesPerRun}번으로, 표본(${SB.pausesPerRun}번)의 8분의 1 정도예요. 그렇다고 손이 아주 빠른 것도 아니에요. 수와 수 사이 중앙값은 ${P.medGapS}초로 표본(${SB.medGapS}초)과 비슷해요. 빠른 비결은 손이 아니라 **멈추지 않는 것**에 있어요.` },
          HOW_READ.ko,
        ],
      },
      {
        id: 'opening',
        title: '시작은 늘 0에서',
        lead: '첫 수를 놓는 곳이 거의 정해져 있어요.',
        blocks: [
          { type: 'p', text: `클리어 ${P.clears}판 가운데 거의 모든 판에서 첫 수가 **0 옆의 ✕**였어요. 판마다 처음 열 수를 모아 보면 ${first0}%가 0에 닿은 변이고, ${r0(P.openX)}%가 ✕예요. 첫 수까지 걸린 시간은 중앙값 ${P.firstMoveS}초로, 판을 훑어볼 틈도 없이 바로 시작해요.` },
          { type: 'figure', node: boards([[FIG.zero('0 둘레'), '0의 네 변은 모두 ✕'], [FIG.threeZero('3 옆의 0'), '0 옆의 3은 나머지 세 변이 선'], [FIG.adj3('나란한 3'), '나란한 3은 세 줄이 선']]), caption: '파란 선과 빨간 ✕가 그 패턴으로 확정되는 변이에요.' },
          { type: 'p', text: `기록으로 보면 판을 받자마자 0을 찾아 둘레를 ✕로 지우고, 그 ✕가 만든 빈틈에서 다음 수를 찾는 순서로 보여요. 0의 ✕는 생각할 것이 없는 수라서, 머리가 판을 읽는 동안 손이 먼저 움직일 수 있어요.` },
        ],
      },
      {
        id: 'order',
        title: '공짜 패턴을 먼저 다 끝내요',
        lead: '어려운 수에 손대기 전에 쉬운 수를 다 둬요.',
        blocks: [
          { type: 'figure', wide: true, node: phaseChart(P, 'ko', `첫 토막의 ${r0(P.slices[0][0])}%가 공짜 패턴이에요 (표본은 ${r0(SB.slices[0][0])}%). 둘째 토막부터는 숫자 세기와 점 규칙이 대부분이에요.`) },
          { type: 'p', text: `연쇄나 그 이상의 수(규칙을 여러 번 이어야 알 수 있는 수)를 처음 두기 전에, 판에 있는 공짜 패턴의 **${r0(P.staticBeforeHard * 100)}%**를 이미 끝냈어요(판별 중앙값). 공짜 패턴을 하나도 남기지 않고 어려운 수로 넘어간 판이 ${r0(P.staticAllBeforeHardPct)}%로, 표본(${r0(SB.staticAllBeforeHardPct)}%)의 세 배쯤 돼요.` },
          { type: 'p', text: `✕도 같은 흐름이에요. 첫 토막에서는 놓은 수의 ${r0(P.xBySlice[0])}%가 ✕지만, 둘째 토막부터는 ${r0(P.xBySlice[1])}% → ${r0(P.xBySlice[2])}% → ${r0(P.xBySlice[3])}%로 줄어요. 처음에 0과 다 찬 숫자 둘레를 ✕로 정리해 두고, 그다음부터는 선을 이어 가는 데 집중해요.` },
        ],
      },
      {
        id: 'tempo',
        title: '같은 박자로, 생각은 앞에서',
        blocks: [
          { type: 'p', text: `수와 수 사이가 0.4초도 안 되는 "몰아치기"는 전체 간격의 ${P.burstSharePct}%뿐이에요. 표본은 ${SB.burstSharePct}%, 이번에 본 다른 랭커들은 35~55%예요. 심심한 판다95님은 몰아쳤다 멈췄다 하지 않고, **한 수에 0.5초 안팎씩 같은 박자로** 둬요.` },
          { type: 'p', text: `몇 번 안 되는 긴 생각은 판의 앞쪽에 몰려 있어요. 5초 넘게 멈춘 순간의 ${pauseEarly}%가 처음 두 토막에서 나왔어요. 멈춘 바로 다음에 둔 수는 꼭짓점 규칙이나 그 이상의 수일 때가 평소보다 2.7배쯤 많았어요. 기록으로 보면 초반에 판의 큰 줄기를 한 번 정해 두고, 뒤에서는 그 줄기를 따라 막힘없이 채우는 것으로 보여요.` },
        ],
      },
      {
        id: 'errors',
        title: '선을 그어 보고, 금방 지워요',
        blocks: [
          { type: 'p', text: `정답에 없는 선을 그은 횟수는 한 판에 평균 ${P.wrongLinesPerRun}개예요. 표본(${SB.wrongLinesPerRun}개)보다 적지만, 이번에 분석한 랭커 가운데서는 많은 편이에요. 그런데 그 선은 오래 남지 않아요. 지울 때까지 중앙값 **${P.wrongLifeS}초**, 그 사이에 둔 수는 ${P.wrongLifeMoves}개였어요.` },
          { type: 'p', text: '거의 모든 선을 한 변씩 눌러서 그렸고(끌어서 그린 선은 1%도 안 돼요), 틀린 선도 대부분 한 변짜리예요. 기록으로 보면 확신이 덜한 곳에 일단 선을 그어 보고, 몇 수 뒤 모순이 보이면 바로 지우는 방식으로 보여요. 멈춰서 오래 고민하는 대신 손으로 확인하는 쪽을 고른 셈이에요.' },
        ],
      },
      {
        id: 'growth',
        title: '4주 동안의 성장',
        blocks: [
          { type: 'figure', node: weekChart(P, 'ko') },
          { type: 'p', text: `처음 5판 넘게 푼 주에는 중앙값이 ${mmss(w[0][1], 'ko')}였는데, 4주째에는 ${mmss(w[w.length - 1][1], 'ko')}이 됐어요. 처음 20판과 마지막 20판을 비교하면 ${mmss(P.first20, 'ko')}에서 ${mmss(P.last20, 'ko')}로 ${drop(P.first20, P.last20)}% 줄었어요. 거의 모든 기록이 「맵 뺏기」에서 나왔으니, 남의 기록을 넘어야 하는 판을 매일 수십 판씩 풀면서 빨라진 거예요.` },
        ],
      },
      {
        id: 'lessons',
        title: '따라 해 볼 것',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**판을 받으면 0부터.** 0을 모두 찾아 둘레를 ✕로 지우고, 그다음 3 옆의 0과 나란한 3을 처리해요. 생각 없이 둘 수 있는 수를 먼저 다 두면, 머리는 그동안 판을 읽을 수 있어요.',
            '**어려운 곳은 공짜 패턴이 끝난 뒤에.** 쉬운 수를 남겨 둔 채 어려운 곳을 붙잡으면, 그 쉬운 수가 줬을 단서 없이 고민하게 돼요.',
            '**박자를 지키세요.** 빨리 두려고 몰아치기보다, 한 수씩 같은 속도로 두면서 멈추는 횟수를 줄이는 게 시간을 더 많이 아껴요.',
            '**막히면 손으로 확인해도 괜찮아요.** 다만 금방 지울 수 있게, 확인용 선은 한 변씩 긋고 모순이 보이면 바로 지워요.',
          ] },
          { type: 'callout', tone: 'tip', title: '연습법', text: '새 판을 열면 처음 20초 동안은 0과 3에만 손을 대 보세요. 공짜 패턴을 다 찾은 다음에야 숫자 세기로 넘어가는 순서가 몸에 붙으면, 첫 토막이 눈에 띄게 빨라져요.' },
          CONTACT.ko,
        ],
      },
    ],
    sources: sources('ko', 'slither'),
  },
  en: {
    meta: {
      title: "Simsimhan Panda95's Slitherlink, analysed — clear the 0s, then keep one rhythm | Ranker play analysis",
      description: `A move-by-move look at ${P.clears} Slitherlink clears by ranker 심심한 판다95 (Simsimhan Panda95): first moves almost always beside a 0, every free pattern done before the hard part, only ${P.pausesPerRun} long thinks per board, and weekly progress — turned into practice a mid-level player can copy.`,
      keywords: ['slitherlink strategy', 'how to solve slitherlink fast', 'slitherlink tips', 'slitherlink ranker', 'slitherlink 0 pattern', 'PUZZLTHINK ranking'],
    },
    title: "심심한 판다95's Slitherlink, analysed",
    lead: 'Clear the 0s first, then the same rhythm from start to finish. They almost never stop.',
    intro: [
      `심심한 판다95 (roughly "Bored Panda 95") is 4th on the Slitherlink rankings with 157 maps as of ${TAKEN}. Their median on 11×11-dot boards is **${mmss(P.med11, 'en')}** and their fastest was ${mmss(P.best11, 'en')} — under half the median of other players on the same size (${mmss(SB.med11, 'en')}).`,
      `This post follows the order and timing of every move in their ${P.clears} clears. Where they start, when they use ✕ and where they stop make it quite clear why they are fast.`,
    ],
    summary: `${first0}% of opening moves touch a 0. Every free pattern first, then an even rhythm with only ${P.pausesPerRun} pauses a board. ${drop(w[0][1], w[w.length - 1][1])}% faster in four weeks.`,
    sections: [
      {
        id: 'glance',
        title: 'At a glance',
        blocks: [
          vsTable(P, 'en'),
          { type: 'p', text: `What stands out is the **pauses**: just ${P.pausesPerRun} stops of over 5 seconds a board, about an eighth of the sample (${SB.pausesPerRun}). Their hands are not especially quick — the median time between moves is ${P.medGapS} s, close to the sample's ${SB.medGapS} s. The speed comes from **not stopping**.` },
          HOW_READ.en,
        ],
      },
      {
        id: 'opening',
        title: 'Always starting at a 0',
        lead: 'Where the first move goes is almost fixed.',
        blocks: [
          { type: 'p', text: `In almost every one of the ${P.clears} clears the first move was **an ✕ beside a 0**. Across the first ten moves of each board, ${first0}% touch a 0 and ${r0(P.openX)}% are ✕. The median time to that first move is ${P.firstMoveS} s — no long survey of the board first.` },
          { type: 'figure', node: boards([[FIG.zero('Around a 0'), 'All four sides of a 0 are ✕'], [FIG.threeZero('A 3 beside a 0'), 'A 3 beside a 0 takes its other three sides'], [FIG.adj3('Two 3s side by side'), 'Side-by-side 3s: three parallel lines']]), caption: 'Blue lines and red ✕ are the edges each pattern makes certain.' },
          { type: 'p', text: 'From the record it looks like they find the 0s straight away, cross out their sides, and look for the next move in the gaps those ✕ leave. A 0\'s ✕ needs no thought, so the hand can move while the eyes are still reading the board.' },
        ],
      },
      {
        id: 'order',
        title: 'Every free pattern first',
        lead: 'The easy moves are all down before the hard ones start.',
        blocks: [
          { type: 'figure', wide: true, node: phaseChart(P, 'en', `${r0(P.slices[0][0])}% of the first fifth is free patterns (sample: ${r0(SB.slices[0][0])}%). From the second fifth on it is mostly counting and dot rules.`) },
          { type: 'p', text: `Before their first chain or harder move, **${r0(P.staticBeforeHard * 100)}%** of the board's free patterns are already done (median per board). On ${r0(P.staticAllBeforeHardPct)}% of boards not a single free pattern is left when the hard part starts — about three times the sample (${r0(SB.staticAllBeforeHardPct)}%).` },
          { type: 'p', text: `✕ follows the same arc: ${r0(P.xBySlice[0])}% of the first fifth's moves are ✕, then ${r0(P.xBySlice[1])}% → ${r0(P.xBySlice[2])}% → ${r0(P.xBySlice[3])}%. They tidy the 0s and the satisfied numbers with ✕ early, then spend the rest of the board extending lines.` },
        ],
      },
      {
        id: 'tempo',
        title: 'One rhythm, with the thinking up front',
        blocks: [
          { type: 'p', text: `Bursts — gaps under 0.4 s — are only ${P.burstSharePct}% of their gaps; the sample has ${SB.burstSharePct}% and the other rankers here 35–55%. They do not rush and stall: they play **one move about every half second, steadily**.` },
          { type: 'p', text: `Their few long thinks come early: ${pauseEarly}% of their pauses over 5 s fall in the first two fifths. The move right after a pause is about 2.7× more often a corner rule or a beyond-these move than usual. From the record it looks like they settle the board's main shape early, then fill along it without getting stuck.` },
        ],
      },
      {
        id: 'errors',
        title: 'Try a line, erase it fast',
        blocks: [
          { type: 'p', text: `They draw ${P.wrongLinesPerRun} lines that are not in the answer per board on average — fewer than the sample (${SB.wrongLinesPerRun}), though on the high side among the rankers here. Those lines do not last: the median time until erased is **${P.wrongLifeS} s**, with ${P.wrongLifeMoves} other moves in between.` },
          { type: 'p', text: 'Nearly every line is tapped one edge at a time (dragged lines are under 1%), and so are the wrong ones. From the record it looks like they draw a line where they are less sure, and erase it as soon as a contradiction shows a few moves later — checking by hand instead of stopping to think.' },
        ],
      },
      {
        id: 'growth',
        title: 'Four weeks of progress',
        blocks: [
          { type: 'figure', node: weekChart(P, 'en') },
          { type: 'p', text: `Their median went from ${mmss(w[0][1], 'en')} in the first full week to ${mmss(w[w.length - 1][1], 'en')} in the fourth. First 20 clears against the last 20: ${mmss(P.first20, 'en')} → ${mmss(P.last20, 'en')}, ${drop(P.first20, P.last20)}% less. Nearly all of these clears are map challenges, so this is dozens of boards a day, each one against someone else's time.` },
        ],
      },
      {
        id: 'lessons',
        title: 'What to copy',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**Start with the 0s.** Find every 0 and cross out its sides, then the 3-beside-0s and side-by-side 3s. Do the thoughtless moves first and your eyes get to read the board meanwhile.',
            '**Hard spots after the free patterns.** If you leave easy moves on the board while fighting a hard spot, you fight it without the clues those moves would give.',
            '**Keep a rhythm.** Cutting the number of stops saves more time than rushing in bursts.',
            '**It is fine to check by hand when stuck** — but draw the test line one edge at a time and erase it the moment it contradicts something.',
          ] },
          { type: 'callout', tone: 'tip', title: 'A drill', text: 'On a new board, touch only the 0s and 3s for the first 20 seconds. Once "all free patterns, then counting" is a habit, your first fifth gets visibly faster.' },
          CONTACT.en,
        ],
      },
    ],
    sources: sources('en', 'slither'),
  },
};

export default article;
