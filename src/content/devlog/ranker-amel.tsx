// 랭커 플레이 분석: 아멜님의 슬리더링크. Every number comes from ./data/ranker-columns.ts (aggregates of the player's
// own clears, taken 2026-12-20). Inferences are marked as such in the text.
import type { DevlogArticle } from './types';
import { CONTACT, D, FIG, HOW_READ, SB, TAKEN, boards, drop, mmss, phaseChart, r0, sources, vsTable, weekChart } from './ranker-shared';

const P = D.slither.amel;
const w = P.weeks;
const pauseEarly = r0(P.pauseWhere[0] + P.pauseWhere[1]);

const article: DevlogArticle = {
  slug: 'ranker-amel',
  category: 'players',
  games: ['slitherlink'],
  published: '2026-12-20',
  updated: '2026-12-20',
  ko: {
    meta: {
      title: '아멜님의 슬리더링크 플레이 분석 — ✕ 없이, 3에서 시작해 선으로만 | 랭커 플레이 분석',
      description: `✕를 거의 쓰지 않는 슬리더링크 랭커 아멜님의 클리어 ${P.clears}판 분석. 3에서 여는 첫 수, 끌어서 긋는 선, 머릿속으로 이어 가는 연쇄 추론, 3주 만에 ${drop(w[0][1], w[w.length - 1][1])}% 빨라진 기록까지 정리했어요.`,
      keywords: ['슬리더링크 공략', '슬리더링크 ✕ 안 쓰기', '슬리더링크 3 패턴', '슬리더링크 랭커', '아멜', '슬리더링크 실력 늘리기', 'PUZZLTHINK 랭킹'],
    },
    title: '아멜님의 슬리더링크 플레이 분석',
    lead: '✕는 그리지 않아요. 3에서 시작해 선만으로 고리를 완성해요.',
    intro: [
      `아멜님은 ${TAKEN} 기준 슬리더링크 순위 12위, 맵 105개를 가진 랭커예요. 11×11 점 판 중앙값은 **${mmss(P.med11, 'ko')}**, 가장 빠른 판은 ${mmss(P.best11, 'ko')}였어요.`,
      `아멜님의 기록에는 다른 랭커들과 확 다른 점이 하나 있어요. **✕가 거의 없어요.** 클리어 ${P.clears}판 가운데 ${r0(P.noMarkRunsPct)}%는 ✕를 한 번도 긋지 않았어요. 슬리더링크 공략에서 늘 "✕를 꼼꼼히 그리라"고 하는데, ✕ 없이 어떻게 이렇게 빠를 수 있을까요?`,
    ],
    summary: `클리어의 ${r0(P.noMarkRunsPct)}%가 ✕ 없이 끝나요. 3에서 열고, 선의 ${r0(P.dragSharePct)}%는 끌어서 긋고, 3주 만에 ${mmss(w[0][1], 'ko')} → ${mmss(w[w.length - 1][1], 'ko')}.`,
    sections: [
      {
        id: 'glance',
        title: '기록 한눈에',
        blocks: [
          vsTable(P, 'ko'),
          { type: 'p', text: `놓은 수 가운데 ✕는 ${P.xSharePct}%예요. 표본은 ${SB.xSharePct}%, 다른 랭커들은 26~42%예요. 그래서 한 판에 두는 수도 중앙값 ${P.movesPerRun}개로, 표본(${SB.movesPerRun}개)보다 훨씬 적어요. ✕를 긋는 시간을 통째로 아끼는 셈이에요.` },
          HOW_READ.ko,
        ],
      },
      {
        id: 'opening',
        title: '0이 아니라 3에서 열어요',
        blocks: [
          { type: 'p', text: `✕를 쓰지 않으니 0 둘레에 둘 수가 없어요. 그래서 아멜님의 첫 수는 대부분 **3**에서 나와요. 처음 열 수 가운데 ${r0(P.openTouch3)}%가 3에 닿은 변이에요(표본 ${r0(SB.openTouch3)}%). 0에 닿은 변은 ${P.openTouch0}%뿐이에요.` },
          { type: 'figure', node: boards([[FIG.adj3('나란한 3'), '나란한 3: 세 줄이 선'], [FIG.diag3('대각선 3'), '대각선 3: 바깥 두 모서리'], [FIG.corner3('모서리 3'), '판 모서리의 3: 바깥 두 변']]), caption: '선을 바로 그을 수 있는 3의 패턴들. ✕ 없이 여는 사람에게는 이게 출발점이에요.' },
          { type: 'p', text: `나란한 3, 대각선 3, 모서리 3은 ✕ 없이도 선을 바로 그을 수 있는 패턴이에요. 대각선 3으로 확정한 수가 전체의 ${P.rules.diag3}%로, 이번에 본 랭커 가운데 가장 많아요. 첫 토막에서 공짜 패턴이 ${r0(P.slices[0][0])}%로 다른 랭커(51~64%)보다 낮은 것도, 0 둘레의 ✕를 두지 않기 때문이에요.` },
          { type: 'figure', wide: true, node: phaseChart(P, 'ko', `첫 토막부터 점 규칙(선 끝 잇기)과 숫자 세기가 많아요. ✕가 없으니 처음부터 선을 이어 가는 판이에요.`) },
        ],
      },
      {
        id: 'head',
        title: '✕는 머릿속에',
        lead: '그리지 않았을 뿐, 보고는 있어요.',
        blocks: [
          { type: 'p', text: `✕를 안 그리면 "여기는 선이 아니다"를 머릿속에 들고 있어야 해요. 아멜님의 수 가운데 규칙을 여러 번 이어야 확실해지는 **연쇄**가 ${P.rules.chain}%, 그 이상이 ${P.rules.deep}%로 다른 랭커들보다 많아요(표본은 각각 ${SB.rules.chain}%, ${SB.rules.deep}%). 그림으로 그려 두는 대신 머리로 이어 가는 단계가 많다는 뜻으로 보여요.` },
          { type: 'figure', node: boards([[FIG.dot2('두 선이 만난 점'), '두 선이 만난 점의 나머지 변'], [FIG.full('다 찬 숫자'), '선을 다 가진 숫자의 나머지 변'], [FIG.zero('0 둘레'), '0의 네 변']]), caption: '그리지 않아도 보여야 하는 "당연한 ✕" 세 가지. 빨간 ✕를 머릿속에 그려 보세요.' },
          { type: 'p', text: `선 끝을 잇는 점 규칙이 전체 수의 ${P.rules.continue}%로 가장 큰 몫이에요(표본 ${SB.rules.continue}%). 선 끝에서 갈 수 있는 곳이 하나뿐인지 보려면 주변의 "당연한 ✕"가 보여야 하는데, 아멜님은 그걸 그리지 않고 읽어 내요.` },
        ],
      },
      {
        id: 'drag',
        title: '끌어서 긋는 선',
        blocks: [
          { type: 'p', text: `아멜님은 선의 **${P.dragSharePct}%**를 펜을 끌어서 한 번에 그어요. 이번에 본 다른 랭커들은 끌어서 그은 선이 2%도 안 돼요. 확실한 줄기가 보이면 변 하나씩 누르지 않고 길게 한 번에 긋는 거예요.` },
          { type: 'p', text: `정답에 없는 선은 한 판에 평균 ${P.wrongLinesPerRun}개로 표본(${SB.wrongLinesPerRun}개)보다 적고, 지울 때까지 중앙값 ${P.wrongLifeS}초, 그 사이 수 ${P.wrongLifeMoves}개였어요. 끌어서 긋다가 한 변을 더 지나간 선처럼, 금방 알아채고 고치는 실수가 대부분인 것으로 보여요.` },
        ],
      },
      {
        id: 'tempo',
        title: '생각은 앞에서',
        blocks: [
          { type: 'p', text: `5초 넘게 멈춘 일은 한 판에 평균 ${P.pausesPerRun}번이고, 그 ${pauseEarly}%가 처음 두 토막에 있어요. 첫 수까지는 중앙값 ${P.firstMoveS}초예요. 기록으로 보면 ✕로 판을 정리하는 단계가 없는 대신, 초반에 3들을 보며 판의 줄기를 머릿속에 잡는 시간이 이 멈춤으로 보여요.` },
        ],
      },
      {
        id: 'growth',
        title: '3주 만에 절반 넘게',
        blocks: [
          { type: 'figure', node: weekChart(P, 'ko') },
          { type: 'p', text: `이번에 본 랭커 가운데 가장 가파른 성장이에요. 주별 중앙값이 ${mmss(w[0][1], 'ko')} → ${mmss(w[1][1], 'ko')} → ${mmss(w[2][1], 'ko')}로, 3주 만에 ${drop(w[0][1], w[2][1])}% 줄었어요. 처음 20판(${mmss(P.first20, 'ko')})과 마지막 20판(${mmss(P.last20, 'ko')})의 차이도 ${drop(P.first20, P.last20)}%예요. 지금의 순위가 거의 이 3주 동안 만들어졌어요.` },
        ],
      },
      {
        id: 'lessons',
        title: '따라 해 볼 것',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**✕는 도구일 뿐이에요.** 꼭 그려야 하는 건 아니에요. 다만 그리지 않으려면 "당연한 ✕"(0 둘레, 다 찬 숫자의 나머지 변, 두 선이 만난 점의 나머지 변)가 그림 없이 보여야 해요.',
            '**3의 패턴부터 익히세요.** 나란한 3, 대각선 3, 모서리 3은 ✕ 없이 선을 바로 주는 출발점이에요.',
            '**확실한 줄기는 길게 한 번에.** 선 끝에서 갈 곳이 하나뿐인 칸이 여러 개 이어지면, 끌어서 한 번에 그으면 시간이 크게 줄어요.',
            '**처음에는 ✕를 쓰세요.** 머릿속 ✕는 ✕를 충분히 그려 본 뒤에 생기는 감각이에요. 중급까지는 ✕를 꼼꼼히 그리고, 익숙한 패턴부터 하나씩 생략해 보세요.',
          ] },
          { type: 'callout', tone: 'tip', title: '연습법', text: '작은 판에서 ✕를 하나도 그리지 않고 풀어 보세요. 막히는 곳이 바로 "당연한 ✕"를 아직 그림 없이 못 보는 곳이에요. 그 패턴만 다시 ✕로 그려 보며 눈에 익히면 돼요.' },
          CONTACT.ko,
        ],
      },
    ],
    sources: sources('ko', 'slither'),
  },
  en: {
    meta: {
      title: "Amel's Slitherlink, analysed — no ✕, open with the 3s, lines only | Ranker play analysis",
      description: `${P.clears} Slitherlink clears by ranker 아멜 (Amel), who almost never draws an ✕: first moves on the 3s, lines dragged in one stroke, chains carried in the head, and ${drop(w[0][1], w[w.length - 1][1])}% faster in three weeks.`,
      keywords: ['slitherlink strategy', 'slitherlink without x marks', 'slitherlink 3 patterns', 'slitherlink ranker', 'get better at slitherlink', 'PUZZLTHINK ranking'],
    },
    title: "아멜's Slitherlink, analysed",
    lead: 'No ✕ at all. Start from the 3s and finish the loop with lines alone.',
    intro: [
      `아멜 (Amel) is 12th on the Slitherlink rankings with 105 maps as of ${TAKEN}. Their median on 11×11-dot boards is **${mmss(P.med11, 'en')}** and their best ${mmss(P.best11, 'en')}.`,
      `One thing sets their record apart: **there are almost no ✕**. ${r0(P.noMarkRunsPct)}% of their ${P.clears} clears never use a single ✕. Every guide says "mark your ✕ carefully" — so how is this fast?`,
    ],
    summary: `${r0(P.noMarkRunsPct)}% of clears without one ✕. Opens on the 3s, drags ${r0(P.dragSharePct)}% of lines, and went ${mmss(w[0][1], 'en')} → ${mmss(w[w.length - 1][1], 'en')} in three weeks.`,
    sections: [
      {
        id: 'glance',
        title: 'At a glance',
        blocks: [
          vsTable(P, 'en'),
          { type: 'p', text: `Only ${P.xSharePct}% of their moves are ✕, against ${SB.xSharePct}% in the sample and 26–42% for the other rankers. So they make far fewer moves per board — a median of ${P.movesPerRun} against ${SB.movesPerRun}. All the time spent drawing ✕ is simply saved.` },
          HOW_READ.en,
        ],
      },
      {
        id: 'opening',
        title: 'Opening on the 3s, not the 0s',
        blocks: [
          { type: 'p', text: `Without ✕ there is nothing to put around a 0, so their first moves mostly come from the **3s**: ${r0(P.openTouch3)}% of the first ten moves touch a 3 (sample: ${r0(SB.openTouch3)}%). Only ${P.openTouch0}% touch a 0.` },
          { type: 'figure', node: boards([[FIG.adj3('Two 3s side by side'), 'Side-by-side 3s: three lines'], [FIG.diag3('Diagonal 3s'), 'Diagonal 3s: the two outer corners'], [FIG.corner3('A 3 in the corner'), 'A 3 in the board corner: two outer sides']]), caption: 'The 3 patterns that give lines straight away — the starting point when you open without ✕.' },
          { type: 'p', text: `Side-by-side 3s, diagonal 3s and corner 3s all give lines with no ✕ needed. ${P.rules.diag3}% of their moves come from diagonal 3s, the most of any ranker here. Their first fifth is only ${r0(P.slices[0][0])}% free patterns (other rankers: 51–64%) for the same reason: no ✕ around the 0s.` },
          { type: 'figure', wide: true, node: phaseChart(P, 'en', 'Dot rules (continuing line ends) and counting from the first fifth: without ✕, the line-building starts right away.') },
        ],
      },
      {
        id: 'head',
        title: 'The ✕ live in the head',
        lead: 'Not drawn — but seen.',
        blocks: [
          { type: 'p', text: `Without ✕ on the board you have to hold "no line here" in your head. ${P.rules.chain}% of their moves are **chains** (several rules in a row) and ${P.rules.deep}% go beyond these rules — more than the other rankers (sample: ${SB.rules.chain}% and ${SB.rules.deep}%). It looks like more of the steps happen in the head instead of on the board.` },
          { type: 'figure', node: boards([[FIG.dot2('Two lines at a dot'), "A dot's other edges once two lines meet"], [FIG.full('A satisfied number'), "A full number's other sides"], [FIG.zero('Around a 0'), "A 0's four sides"]]), caption: 'The three "obvious ✕" you need to see without drawing. Picture the red ✕.' },
          { type: 'p', text: `Continuing a line end is their biggest single kind of move, ${P.rules.continue}% (sample: ${SB.rules.continue}%). To see that a line end has only one way out you need the obvious ✕ around it — and 아멜 reads them without drawing them.` },
        ],
      },
      {
        id: 'drag',
        title: 'Lines in one stroke',
        blocks: [
          { type: 'p', text: `They draw **${P.dragSharePct}%** of their lines by dragging the pen in one stroke; the other rankers here drag under 2%. When a run of certain edges is visible, they draw it in one go instead of tapping each edge.` },
          { type: 'p', text: `They draw ${P.wrongLinesPerRun} lines not in the answer per board (sample: ${SB.wrongLinesPerRun}) and erase them after a median of ${P.wrongLifeS} s, ${P.wrongLifeMoves} moves later. Most look like slips noticed straight away — a stroke that ran one edge too far, say.` },
        ],
      },
      {
        id: 'tempo',
        title: 'Thinking up front',
        blocks: [
          { type: 'p', text: `They stop for over 5 s about ${P.pausesPerRun} times a board, ${pauseEarly}% of them in the first two fifths; the first move comes after a median ${P.firstMoveS} s. From the record it looks like, with no ✕ tidying phase, these early stops are where they read the 3s and fix the board's shape in their head.` },
        ],
      },
      {
        id: 'growth',
        title: 'More than halved in three weeks',
        blocks: [
          { type: 'figure', node: weekChart(P, 'en') },
          { type: 'p', text: `The steepest progress of any ranker here: weekly medians of ${mmss(w[0][1], 'en')} → ${mmss(w[1][1], 'en')} → ${mmss(w[2][1], 'en')}, ${drop(w[0][1], w[2][1])}% down in three weeks. First 20 clears against last 20: ${mmss(P.first20, 'en')} → ${mmss(P.last20, 'en')}, ${drop(P.first20, P.last20)}%. Their current place was built almost entirely in those three weeks.` },
        ],
      },
      {
        id: 'lessons',
        title: 'What to copy',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**✕ is a tool, not a rule.** You do not have to draw it — but to skip it, the obvious ✕ (around a 0, a full number\'s other sides, a dot with two lines) must be visible without drawing.',
            '**Learn the 3 patterns first.** Side-by-side, diagonal and corner 3s give lines with no ✕.',
            '**Draw certain runs in one stroke.** When several one-way line ends follow each other, one drag saves a lot of taps.',
            '**Use ✕ while you learn.** The ✕-in-the-head feeling comes from having drawn plenty of them. Up to mid-level, mark carefully, then drop the patterns you know best one at a time.',
          ] },
          { type: 'callout', tone: 'tip', title: 'A drill', text: 'Solve a small board without drawing a single ✕. Where you get stuck is exactly an obvious ✕ you cannot yet see without drawing. Draw just that pattern again until your eyes know it.' },
          CONTACT.en,
        ],
      },
    ],
    sources: sources('en', 'slither'),
  },
};

export default article;
