// 랭커 플레이 분석: 자몽샤베트즈님의 슬리더링크. Every number comes from ./data/ranker-columns.ts (aggregates of the
// player's own clears, taken 2026-12-20). Inferences are marked as such in the text.
import type { DevlogArticle } from './types';
import { CONTACT, D, FIG, HOW_READ, SB, TAKEN, boards, drop, mmss, phaseChart, r0, sources, vsTable } from './ranker-shared';

const P = D.slither['jamong-sherbet'];
const s12 = P.sizes['12'];
const pauseLate = r0(P.pauseWhere[3] + P.pauseWhere[4]);
const pauseFirst = r0(P.pauseWhere[0]);

const article: DevlogArticle = {
  slug: 'ranker-jamong-sherbet',
  category: 'players',
  games: ['slitherlink'],
  published: '2026-12-20',
  updated: '2026-12-20',
  ko: {
    meta: {
      title: '자몽샤베트즈님의 슬리더링크 플레이 분석 — 쉬운 수는 손이, 어려운 수는 끝에서 | 랭커 플레이 분석',
      description: `슬리더링크 랭커 자몽샤베트즈님의 클리어 ${P.clears}판 분석. 11×11 점 판 중앙값 ${mmss(P.med11, 'ko')}, 수와 수 사이 ${P.medGapS}초의 빠른 손, 판 끝쪽에 몰린 긴 생각, 가장 적은 틀린 선까지. 쉬운 수를 반사처럼 두는 연습법으로 정리했어요.`,
      keywords: ['슬리더링크 공략', '슬리더링크 빨리 푸는 법', '슬리더링크 랭커', '자몽샤베트즈', '슬리더링크 기록', '슬리더링크 연습', 'PUZZLTHINK 랭킹'],
    },
    title: '자몽샤베트즈님의 슬리더링크 플레이 분석',
    lead: '쉬운 수는 생각보다 손이 먼저. 생각은 판 끝에 남겨 둬요.',
    intro: [
      `자몽샤베트즈님은 ${TAKEN} 기준 슬리더링크 순위 15위, 맵 93개를 가진 랭커예요. 이번에 분석한 랭커 가운데 11×11 점 판 중앙값이 가장 빠른 **${mmss(P.med11, 'ko')}**이고, 가장 빠른 판은 ${mmss(P.best11, 'ko')}이었어요. 순위가 맵 개수로 정해지니 순위보다 기록이 더 눈에 띄는 플레이어예요.`,
      `클리어 ${P.clears}판의 수 순서와 시간을 따라가 보면, 빠른 이유가 손의 속도와 생각을 쓰는 자리 두 가지로 나뉘어 보여요.`,
    ],
    summary: `수와 수 사이 ${P.medGapS}초, 몰아치기 ${P.burstSharePct}%. 긴 생각의 ${pauseLate}%는 판의 뒤쪽 두 토막에. 틀린 선은 한 판에 ${P.wrongLinesPerRun}개뿐이에요.`,
    sections: [
      {
        id: 'glance',
        title: '기록 한눈에',
        blocks: [
          vsTable(P, 'ko'),
          { type: 'p', text: `크기가 커져도 크게 느려지지 않아요. 12×12 점 판 ${s12[0]}판의 중앙값은 ${mmss(s12[1], 'ko')}으로, 11×11 점 판보다 ${r0(s12[1] * 60 - P.med11 * 60)}초쯤 길 뿐이에요. 칸 수가 20% 넘게 늘어나는데도요.` },
          HOW_READ.ko,
        ],
      },
      {
        id: 'hands',
        title: '쉬운 수는 손이 먼저',
        lead: '이번에 본 랭커 가운데 손이 가장 빨라요.',
        blocks: [
          { type: 'p', text: `수와 수 사이의 중앙값이 **${P.medGapS}초**예요. 표본(${SB.medGapS}초)의 절반쯤이에요. 0.4초도 안 걸린 간격이 전체의 ${P.burstSharePct}%로, 두 번에 한 번은 거의 쉬지 않고 다음 수로 넘어가요.` },
          { type: 'table', caption: '수의 종류별, 그 수를 두기 전에 걸린 시간 (중앙값)', head: ['', `${P.nick}님`, '표본'], rows: [
            ['공짜 패턴 (0·3)', `${P.gapStatic}초`, `${SB.gapStatic}초`],
            ['점 규칙 (선 끝 잇기 등)', `${P.gapDot}초`, `${SB.gapDot}초`],
            ['숫자 세기', `${P.gapCount}초`, `${SB.gapCount}초`],
            ['그 이상', `${P.gapDeep}초`, `${SB.gapDeep}초`],
          ] },
          { type: 'p', text: `차이는 쉬운 수에서 커요. 공짜 패턴과 점 규칙은 표본보다 두 배쯤 빨리 두고, "그 이상"의 수에서는 오히려 표본보다 오래 생각해요. 기록으로 보면 쉬운 수는 생각하지 않고 손이 알아서 두고, 시간은 어려운 수에 쓰는 것으로 보여요.` },
          { type: 'figure', node: boards([[FIG.cont('선 끝'), '선 끝에 갈 곳이 하나면 그쪽으로'], [FIG.need('숫자 세기'), '남은 변이 딱 맞으면 모두 선'], [FIG.zero('0 둘레'), '0의 네 변은 ✕']]), caption: '자몽샤베트즈님이 1초도 안 걸려 두는 수들. 이런 수가 판의 대부분이에요.' },
        ],
      },
      {
        id: 'order',
        title: '0으로 열고, ✕는 금방 줄여요',
        blocks: [
          { type: 'figure', wide: true, node: phaseChart(P, 'ko', `첫 토막의 ${r0(P.slices[0][0])}%가 공짜 패턴이에요 (표본 ${r0(SB.slices[0][0])}%).`) },
          { type: 'p', text: `처음 열 수의 ${r0(P.openTouch0)}%가 0에 닿은 변, ${r0(P.openX)}%가 ✕예요. 첫 수까지는 중앙값 ${P.firstMoveS}초예요. 그런데 ✕의 비율은 판이 진행될수록 빠르게 줄어요. 첫 토막 ${r0(P.xBySlice[0])}%, 둘째 ${r0(P.xBySlice[1])}%, 마지막 토막은 ${r0(P.xBySlice[4])}%예요. 0 둘레는 ✕로 정리하지만, 그 뒤로는 선을 먼저 그리고 ✕는 꼭 필요한 곳에만 두는 편이에요.` },
        ],
      },
      {
        id: 'late-thinking',
        title: '생각은 판 끝에서',
        lead: '긴 생각이 판의 앞이 아니라 뒤에 몰려 있어요.',
        blocks: [
          { type: 'p', text: `5초 넘게 멈춘 일은 한 판에 평균 ${P.pausesPerRun}번이에요. 그 가운데 첫 토막에서 멈춘 건 ${pauseFirst}%뿐이고, ${pauseLate}%가 넷째·다섯째 토막에 있어요. 판 앞쪽에서 주로 멈추는 심심한 판다95님이나 아멜님과는 정반대예요.` },
          { type: 'p', text: `멈춘 바로 다음 수는 "그 이상"의 수일 때가 평소보다 **${P.liftDeep}배** 많았어요. 기록으로 보면 앞에서는 쉬운 수를 쭉 둬서 판을 거의 채우고, 마지막에 남은 어려운 곳(고리를 어떻게 닫을지 같은 곳)에서 한 번 깊게 생각하는 것으로 보여요. 판이 많이 채워진 뒤라 생각할 범위가 좁아서, 같은 고민도 짧게 끝날 수 있어요.` },
        ],
      },
      {
        id: 'errors',
        title: '틀린 선이 가장 적어요',
        blocks: [
          { type: 'p', text: `손이 빠른데도 정답에 없는 선은 한 판에 평균 **${P.wrongLinesPerRun}개**뿐이에요. 표본(${SB.wrongLinesPerRun}개)의 5분의 1 정도로, 이번에 본 랭커 가운데 가장 적은 편이에요. 틀린 선도 중앙값 ${P.wrongLifeS}초 만에 지워요.` },
          { type: 'p', text: '빠르게 두는 수가 대부분 공짜 패턴과 점 규칙처럼 틀릴 수 없는 수라서, 빠른 손이 실수로 이어지지 않는 거예요. 빨리 두는 것과 막 두는 것은 다르다는 걸 기록이 보여 줘요.' },
        ],
      },
      {
        id: 'growth',
        title: '처음부터 빨랐어요',
        blocks: [
          { type: 'p', text: `기록이 쌓인 두 주 동안 주별 중앙값은 ${mmss(P.weeks[0][1], 'ko')}, ${mmss(P.weeks[1][1], 'ko')}으로 거의 같아요. 그래도 처음 20판(${mmss(P.first20, 'ko')})과 마지막 20판(${mmss(P.last20, 'ko')})을 비교하면 ${drop(P.first20, P.last20)}% 줄었어요. 처음부터 빨랐고, 그 위에서 조금 더 다듬은 셈이에요.` },
        ],
      },
      {
        id: 'lessons',
        title: '따라 해 볼 것',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**쉬운 수를 반사로 만드세요.** 0 둘레, 선 끝 잇기, 남은 변이 딱 맞는 숫자는 생각하지 않고 둘 수 있어야 해요. 이 수들이 판의 대부분이라, 여기서 아낀 시간이 전체 기록을 정해요.',
            '**어려운 곳은 뒤로 미뤄도 돼요.** 막히는 곳이 보이면 거기서 버티지 말고 다른 쉬운 수를 먼저 두세요. 판이 채워질수록 어려운 곳의 경우의 수가 줄어요.',
            '**빠른 손은 확실한 수에만.** 빠르게 두는 건 틀릴 수 없는 수일 때만이에요. 확실하지 않은 수에서는 자몽샤베트즈님처럼 오히려 더 오래 생각해요.',
          ] },
          { type: 'callout', tone: 'tip', title: '연습법', text: '쉬운 판(작은 판)을 여러 번 풀면서 "생각하지 않고 둔 수"가 얼마나 되는지 느껴 보세요. 공짜 패턴과 점 규칙이 손에 붙으면, 큰 판에서도 생각할 시간이 판 끝까지 남아요.' },
          CONTACT.ko,
        ],
      },
    ],
    sources: sources('ko', 'slither'),
  },
  en: {
    meta: {
      title: "Jamong Sherbet's Slitherlink, analysed — easy moves by hand, hard ones at the end | Ranker play analysis",
      description: `${P.clears} Slitherlink clears by ranker 자몽샤베트즈 (Jamong Sherbet): a ${mmss(P.med11, 'en')} median on 11×11-dot boards, ${P.medGapS} s between moves, long thinks saved for the end of the board and the fewest wrong lines — turned into a drill for making easy moves automatic.`,
      keywords: ['slitherlink strategy', 'how to solve slitherlink fast', 'slitherlink speed', 'slitherlink ranker', 'slitherlink practice', 'PUZZLTHINK ranking'],
    },
    title: "자몽샤베트즈's Slitherlink, analysed",
    lead: 'Easy moves come from the hands, not the head. The thinking waits for the end of the board.',
    intro: [
      `자몽샤베트즈 (roughly "Grapefruit Sherbet") is 15th on the Slitherlink rankings with 93 maps as of ${TAKEN}. Among the rankers in this series they have the fastest median on 11×11-dot boards, **${mmss(P.med11, 'en')}**, and a best of ${mmss(P.best11, 'en')}. The rankings count maps held, so their times stand out more than their place.`,
      `Following the order and timing of their ${P.clears} clears, the speed splits into two things: how fast the hands are, and where the thinking goes.`,
    ],
    summary: `${P.medGapS} s between moves, ${P.burstSharePct}% bursts. ${pauseLate}% of long thinks in the last two fifths. Only ${P.wrongLinesPerRun} wrong lines a board.`,
    sections: [
      {
        id: 'glance',
        title: 'At a glance',
        blocks: [
          vsTable(P, 'en'),
          { type: 'p', text: `Bigger boards barely slow them down: ${s12[0]} clears on 12×12-dot boards have a median of ${mmss(s12[1], 'en')}, only about ${r0(s12[1] * 60 - P.med11 * 60)} s more than 11×11, although the board has over 20% more cells.` },
          HOW_READ.en,
        ],
      },
      {
        id: 'hands',
        title: 'Easy moves come from the hands',
        lead: 'The quickest hands among the rankers here.',
        blocks: [
          { type: 'p', text: `The median time between moves is **${P.medGapS} s**, about half the sample's ${SB.medGapS} s. ${P.burstSharePct}% of gaps are under 0.4 s: every other move follows the last with almost no pause.` },
          { type: 'table', caption: 'Time before a move, by kind (median)', head: ['', P.nick, 'Sample'], rows: [
            ['Free patterns (0s, 3s)', `${P.gapStatic} s`, `${SB.gapStatic} s`],
            ['Dot rules (continuing a line end…)', `${P.gapDot} s`, `${SB.gapDot} s`],
            ['Counting', `${P.gapCount} s`, `${SB.gapCount} s`],
            ['Beyond these', `${P.gapDeep} s`, `${SB.gapDeep} s`],
          ] },
          { type: 'p', text: 'The gap is widest on the easy moves: free patterns and dot rules come about twice as fast as in the sample, while beyond-these moves actually take longer than the sample. From the record it looks like the easy moves happen without thought, and the time goes to the hard ones.' },
          { type: 'figure', node: boards([[FIG.cont('A line end'), 'A line end with one way out goes there'], [FIG.need('Counting'), 'Just enough open sides: all lines'], [FIG.zero('Around a 0'), 'All four sides of a 0 are ✕']]), caption: 'Moves 자몽샤베트즈 makes in under a second. Most of a board is moves like these.' },
        ],
      },
      {
        id: 'order',
        title: 'Open with the 0s, then fewer ✕',
        blocks: [
          { type: 'figure', wide: true, node: phaseChart(P, 'en', `${r0(P.slices[0][0])}% of the first fifth is free patterns (sample: ${r0(SB.slices[0][0])}%).`) },
          { type: 'p', text: `${r0(P.openTouch0)}% of the first ten moves touch a 0 and ${r0(P.openX)}% are ✕; the median time to the first move is ${P.firstMoveS} s. But the share of ✕ falls fast: ${r0(P.xBySlice[0])}% in the first fifth, ${r0(P.xBySlice[1])}% in the second, ${r0(P.xBySlice[4])}% in the last. The 0s get their ✕; after that, lines come first and ✕ only where needed.` },
        ],
      },
      {
        id: 'late-thinking',
        title: 'Thinking at the end',
        lead: 'The long thinks sit at the back of the board, not the front.',
        blocks: [
          { type: 'p', text: `They pause for over 5 s about ${P.pausesPerRun} times a board. Only ${pauseFirst}% of those are in the first fifth; ${pauseLate}% are in the fourth and fifth — the opposite of 심심한 판다95 or 아멜, who stop mostly early.` },
          { type: 'p', text: `The move right after a pause is a beyond-these move **${P.liftDeep}×** more often than usual. From the record it looks like they fill most of the board with easy moves first, then think hard once about what is left (how the loop closes, say). With most of the board filled, there is less to consider, so the same problem takes less time.` },
        ],
      },
      {
        id: 'errors',
        title: 'The fewest wrong lines',
        blocks: [
          { type: 'p', text: `Quick as they are, they draw only **${P.wrongLinesPerRun}** lines not in the answer per board — about a fifth of the sample's ${SB.wrongLinesPerRun}, among the fewest of the rankers here — and erase them after a median of ${P.wrongLifeS} s.` },
          { type: 'p', text: 'The fast moves are mostly free patterns and dot rules, which cannot be wrong, so quick hands do not turn into mistakes. Fast is not the same as careless, and the record shows it.' },
        ],
      },
      {
        id: 'growth',
        title: 'Fast from the start',
        blocks: [
          { type: 'p', text: `Over their two weeks of clears the weekly medians are ${mmss(P.weeks[0][1], 'en')} and ${mmss(P.weeks[1][1], 'en')} — nearly flat. Still, the first 20 clears (${mmss(P.first20, 'en')}) against the last 20 (${mmss(P.last20, 'en')}) are ${drop(P.first20, P.last20)}% apart: fast from the start, and polished a little more.` },
        ],
      },
      {
        id: 'lessons',
        title: 'What to copy',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**Make the easy moves reflexes.** Around a 0, continuing a line end, a number with just enough sides: these should need no thought. They are most of the board, so time saved here sets your record.',
            '**It is fine to leave the hard spot for later.** If you are stuck, play easy moves elsewhere first. The fuller the board, the fewer ways the hard spot can go.',
            '**Quick hands only for sure moves.** Speed is for moves that cannot be wrong. On unsure moves, 자몽샤베트즈 thinks longer than most.',
          ] },
          { type: 'callout', tone: 'tip', title: 'A drill', text: 'Play several small boards and notice how many moves you made without thinking. Once free patterns and dot rules are in your hands, big boards leave you thinking time right to the end.' },
          CONTACT.en,
        ],
      },
    ],
    sources: sources('en', 'slither'),
  },
};

export default article;
