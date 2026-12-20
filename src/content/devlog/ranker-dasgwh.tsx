// 랭커 플레이 분석: dasgwh님의 슬리더링크. Every number comes from ./data/ranker-columns.ts (aggregates of the player's
// own clears, taken 2026-12-20). Inferences are marked as such in the text.
import type { DevlogArticle } from './types';
import { CONTACT, D, FIG, HOW_READ, SB, TAKEN, boards, drop, mmss, phaseChart, r0, sources, vsTable, weekChart } from './ranker-shared';

const P = D.slither.dasgwh;
const w = P.weeks;
const pauseMid = r0(P.pauseWhere[2] + P.pauseWhere[3]);

const article: DevlogArticle = {
  slug: 'ranker-dasgwh',
  category: 'players',
  games: ['slitherlink'],
  published: '2026-12-20',
  updated: '2026-12-20',
  ko: {
    meta: {
      title: 'dasgwh님의 슬리더링크 플레이 분석 — ✕로 길을 막아 두면 선은 틀리지 않아요 | 랭커 플레이 분석',
      description: `✕를 가장 많이 쓰는 슬리더링크 랭커 dasgwh님의 클리어 ${P.clears}판 분석. 놓은 수의 ${r0(P.xSharePct)}%가 ✕, 한 판에 ${P.wrongLinesPerRun}개뿐인 틀린 선, 두 선이 만난 점의 ✕, 꼭 필요한 곳에서만 하는 긴 생각까지 정리했어요.`,
      keywords: ['슬리더링크 공략', '슬리더링크 ✕ 표시', '슬리더링크 실수 줄이기', '슬리더링크 랭커', 'dasgwh', '슬리더링크 점 규칙', 'PUZZLTHINK 랭킹'],
    },
    title: 'dasgwh님의 슬리더링크 플레이 분석',
    lead: '✕로 길을 막아 두면, 선은 틀릴 일이 없어요.',
    intro: [
      `dasgwh님은 ${TAKEN} 기준 슬리더링크 순위 13위, 맵 102개를 가진 랭커예요. 11×11 점 판 중앙값은 **${mmss(P.med11, 'ko')}**, 가장 빠른 판은 ${mmss(P.best11, 'ko')}였어요.`,
      `dasgwh님은 아멜님과 정반대 스타일이에요. 이번에 본 랭커 가운데 ✕를 **가장 많이** 쓰고, 틀린 선은 **가장 적게** 그어요. 클리어 ${P.clears}판을 따라가 보면 이 둘이 따로가 아니라는 게 보여요.`,
    ],
    summary: `수의 ${r0(P.xSharePct)}%가 ✕, 판 끝까지 ✕를 써요. 틀린 선은 한 판에 ${P.wrongLinesPerRun}개로 표본의 6분의 1. 긴 생각은 정말 어려운 수 앞에서만 해요.`,
    sections: [
      {
        id: 'glance',
        title: '기록 한눈에',
        blocks: [
          vsTable(P, 'ko'),
          { type: 'p', text: `한 판에 ✕를 중앙값 ${P.marksPerRun}개 그어요(표본 ${SB.marksPerRun}개). 대신 정답에 없는 선은 ${P.wrongLinesPerRun}개, 지운 횟수는 ${P.erasesPerRun}번으로 표본(${SB.wrongLinesPerRun}개, ${SB.erasesPerRun}번)보다 한참 적어요. ✕를 긋는 데 쓴 시간을 지우는 시간에서 돌려받는 셈이에요.` },
          HOW_READ.ko,
        ],
      },
      {
        id: 'opening',
        title: '모서리의 0과 3에서',
        blocks: [
          { type: 'p', text: `처음 열 수의 ${r0(P.openTouch0)}%가 0에, ${r0(P.openTouch3)}%가 3에 닿아 있어요. 판 가장자리 가까운 변이 ${r0(P.openBorder)}%로(표본 ${r0(SB.openBorder)}%), 판의 테두리와 모서리부터 정리하는 편이에요. 첫 수까지는 중앙값 ${P.firstMoveS}초예요.` },
          { type: 'figure', wide: true, node: phaseChart(P, 'ko', `첫 토막의 ${r0(P.slices[0][0])}%가 공짜 패턴, 둘째 토막에도 ${r0(P.slices[1][0])}%가 남아 있어요. 0 둘레의 ✕를 판 전체에 걸쳐 꼼꼼히 두는 흐름이에요.`) },
        ],
      },
      {
        id: 'cross',
        title: '판 끝까지 ✕',
        lead: '다른 랭커들은 ✕를 초반에만 쓰지만, dasgwh님은 끝까지 써요.',
        blocks: [
          { type: 'p', text: `토막별 ✕ 비율이 ${P.xBySlice.map((x) => `${r0(x)}%`).join(' → ')}예요. 셋째 토막에서도 ${r0(P.xBySlice[2])}%로, 표본(첫 토막 ${r0(SB.xBySlice[0])}%, 셋째 ${r0(SB.xBySlice[2])}%)보다 한참 높아요. 판 한가운데에서도 수의 절반 가까이가 ✕예요.` },
          { type: 'figure', node: boards([[FIG.dot2('두 선이 만난 점'), '두 선이 만나면 나머지 변은 ✕'], [FIG.full('다 찬 숫자'), '선을 다 가진 숫자의 나머지 변은 ✕'], [FIG.deadend('막다른 점'), '세 변이 ✕인 점의 마지막 변도 ✕']]), caption: 'dasgwh님이 바로바로 긋는 ✕들.' },
          { type: 'p', text: `특히 **두 선이 만난 점의 나머지 변**에 ✕를 긋는 수가 ${P.rules.dot2}%로, 이번에 본 랭커 가운데 가장 많아요(표본 ${SB.rules.dot2}%). 선이 꺾일 때마다 그 점의 남은 변을 바로 ✕로 막아 두는 거예요. 다 찬 숫자의 나머지 변(${P.rules.full}%)과 0 둘레(${P.rules.zero}%)도 표본보다 많아요.` },
          { type: 'p', text: `그 결과 "그 이상"의 수(규칙을 이어도 바로 안 나오는 수)가 전체의 ${P.rules.deep}%로, 이번에 본 랭커 가운데 가장 적어요(표본 ${SB.rules.deep}%). 기록으로 보면 ✕를 판에 그려 두니 다음 수가 늘 가까운 곳에서 보여서, 멀리 이어지는 추론을 할 일이 줄어드는 것으로 보여요.` },
        ],
      },
      {
        id: 'tempo',
        title: '멈출 때는 정말 어려운 곳에서',
        blocks: [
          { type: 'p', text: `5초 넘게 멈춘 일은 한 판에 평균 ${P.pausesPerRun}번이에요. 그 ${pauseMid}%가 셋째·넷째 토막, 판의 쉬운 부분이 끝나고 남은 곳이 막히는 구간이에요. 첫 토막에서 멈춘 건 ${P.pauseWhere[0]}%뿐이에요.` },
          { type: 'p', text: `멈춘 바로 다음 수가 "그 이상"의 수일 때가 평소보다 **${P.liftDeep}배** 많았어요. 이번에 본 랭커 가운데 가장 큰 차이예요. 반대로 공짜 패턴은 멈춘 뒤에 거의 나오지 않아요(${P.liftStatic}배). 쉬운 수에서는 멈추지 않고, 멈출 때는 정말 생각이 필요한 수 앞에서만 멈춘다는 뜻이에요.` },
        ],
      },
      {
        id: 'errors',
        title: '틀린 선이 가장 적어요',
        blocks: [
          { type: 'p', text: `정답에 없는 선이 한 판에 평균 **${P.wrongLinesPerRun}개**로, 이번에 본 랭커 가운데 가장 적어요. 표본(${SB.wrongLinesPerRun}개)의 6분의 1이에요. 틀린 선은 중앙값 ${P.wrongLifeS}초, ${P.wrongLifeMoves}수 만에 지워요.` },
          { type: 'p', text: '선을 그을 곳이 ✕로 좁혀져 있으면, 남은 길이 하나뿐인 곳에만 선을 긋게 돼요. ✕를 많이 쓰는 것과 틀린 선이 적은 것은 같은 습관의 두 얼굴이에요.' },
        ],
      },
      {
        id: 'growth',
        title: '꾸준한 성장',
        blocks: [
          { type: 'figure', node: weekChart(P, 'ko') },
          { type: 'p', text: `주별 중앙값이 ${w.map((x) => mmss(x[1], 'ko')).join(' → ')}로 매주 빨라졌어요. 처음 20판(${mmss(P.first20, 'ko')})과 마지막 20판(${mmss(P.last20, 'ko')})의 차이는 ${drop(P.first20, P.last20)}%예요. 큰 폭으로 뛰기보다 매주 조금씩, 꾸준히 줄였어요.` },
        ],
      },
      {
        id: 'lessons',
        title: '따라 해 볼 것',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**선이 꺾이면 바로 ✕.** 두 선이 만난 점의 나머지 변에 ✕를 그어 두면, 다음에 이어질 선이 그 자리에서 보여요.',
            '**✕는 판 끝까지.** 초반의 0 둘레에서 끝내지 말고, 숫자가 다 찰 때마다 나머지 변을 ✕로 막아 두세요.',
            '**틀린 선이 많다면 ✕부터 늘려 보세요.** 지우는 데 드는 시간이 ✕를 긋는 시간보다 훨씬 커요.',
            '**쉬운 곳에서는 멈추지 마세요.** 멈춰서 생각하는 시간은 정말 막힌 곳을 위해 아껴 두세요.',
          ] },
          { type: 'callout', tone: 'tip', title: '연습법', text: '다음 판에서는 "선을 하나 그을 때마다 그 양 끝 점을 본다"를 지켜 보세요. 점에 선이 두 개가 되면 나머지 변을 바로 ✕. 이 습관 하나로 틀린 선이 눈에 띄게 줄어요.' },
          CONTACT.ko,
        ],
      },
    ],
    sources: sources('ko', 'slither'),
  },
  en: {
    meta: {
      title: "dasgwh's Slitherlink, analysed — block the paths with ✕ and the lines cannot go wrong | Ranker play analysis",
      description: `${P.clears} Slitherlink clears by ranker dasgwh, the heaviest ✕ user here: ${r0(P.xSharePct)}% of moves are ✕, only ${P.wrongLinesPerRun} wrong lines a board, ✕ at every dot where two lines meet, and long thinks only where they are really needed.`,
      keywords: ['slitherlink strategy', 'slitherlink x marks', 'slitherlink fewer mistakes', 'slitherlink ranker', 'slitherlink dot rule', 'PUZZLTHINK ranking'],
    },
    title: "dasgwh's Slitherlink, analysed",
    lead: 'Block the paths with ✕, and the lines have nowhere to go wrong.',
    intro: [
      `dasgwh is 13th on the Slitherlink rankings with 102 maps as of ${TAKEN}. Their median on 11×11-dot boards is **${mmss(P.med11, 'en')}** and their best ${mmss(P.best11, 'en')}.`,
      `dasgwh is the opposite of 아멜: of the rankers here they use **the most** ✕ and draw **the fewest** wrong lines. Following their ${P.clears} clears shows these are one habit, not two.`,
    ],
    summary: `${r0(P.xSharePct)}% of moves are ✕, right to the end. ${P.wrongLinesPerRun} wrong lines a board, a sixth of the sample. Long thinks only before truly hard moves.`,
    sections: [
      {
        id: 'glance',
        title: 'At a glance',
        blocks: [
          vsTable(P, 'en'),
          { type: 'p', text: `They draw a median of ${P.marksPerRun} ✕ a board (sample: ${SB.marksPerRun}). In return they draw only ${P.wrongLinesPerRun} lines not in the answer and erase ${P.erasesPerRun} times (sample: ${SB.wrongLinesPerRun} and ${SB.erasesPerRun}). The time spent on ✕ comes back as time not spent erasing.` },
          HOW_READ.en,
        ],
      },
      {
        id: 'opening',
        title: 'From the 0s and 3s at the edges',
        blocks: [
          { type: 'p', text: `${r0(P.openTouch0)}% of their first ten moves touch a 0 and ${r0(P.openTouch3)}% a 3. ${r0(P.openBorder)}% are near the board's edge (sample: ${r0(SB.openBorder)}%): they tidy the rim and the corners first. The first move comes after a median ${P.firstMoveS} s.` },
          { type: 'figure', wide: true, node: phaseChart(P, 'en', `${r0(P.slices[0][0])}% of the first fifth is free patterns, and ${r0(P.slices[1][0])}% of the second — the 0s get their ✕ across the whole board.`) },
        ],
      },
      {
        id: 'cross',
        title: '✕ to the very end',
        lead: 'Other rankers use ✕ mostly early. dasgwh keeps going.',
        blocks: [
          { type: 'p', text: `Their ✕ share by fifth: ${P.xBySlice.map((x) => `${r0(x)}%`).join(' → ')}. Even in the third fifth it is ${r0(P.xBySlice[2])}%, well above the sample (${r0(SB.xBySlice[0])}% in the first fifth, ${r0(SB.xBySlice[2])}% in the third). In the middle of the board almost half their moves are still ✕.` },
          { type: 'figure', node: boards([[FIG.dot2('Two lines at a dot'), 'Two lines meet: the other edges are ✕'], [FIG.full('A satisfied number'), "A full number's other sides are ✕"], [FIG.deadend('A dead-end dot'), 'Three ✕ at a dot: the last edge is ✕ too']]), caption: 'The ✕ dasgwh draws straight away.' },
          { type: 'p', text: `Above all, **✕ on a dot's other edges once two lines meet** is ${P.rules.dot2}% of their moves, the most of any ranker here (sample: ${SB.rules.dot2}%). Every time a line turns, the dot's remaining edges are blocked at once. A full number's other sides (${P.rules.full}%) and the sides of 0s (${P.rules.zero}%) are also above the sample.` },
          { type: 'p', text: `As a result, beyond-these moves are only ${P.rules.deep}% of their moves, the fewest here (sample: ${SB.rules.deep}%). From the record it looks like ✕ drawn on the board keep the next move close by, so long chains of reasoning are rarely needed.` },
        ],
      },
      {
        id: 'tempo',
        title: 'Stopping only where it is hard',
        blocks: [
          { type: 'p', text: `They stop for over 5 s about ${P.pausesPerRun} times a board, ${pauseMid}% of them in the third and fourth fifths — after the easy part, where what is left gets stuck. Only ${P.pauseWhere[0]}% fall in the first fifth.` },
          { type: 'p', text: `The move after a pause is a beyond-these move **${P.liftDeep}×** more often than usual, the biggest gap of any ranker here, while free patterns almost never follow a pause (${P.liftStatic}×). No stopping on easy moves; stopping only in front of moves that need thought.` },
        ],
      },
      {
        id: 'errors',
        title: 'The fewest wrong lines',
        blocks: [
          { type: 'p', text: `**${P.wrongLinesPerRun}** lines not in the answer per board — the fewest of the rankers here and a sixth of the sample (${SB.wrongLinesPerRun}). Wrong lines are erased after a median ${P.wrongLifeS} s, ${P.wrongLifeMoves} moves.` },
          { type: 'p', text: 'When ✕ have narrowed where a line can go, you only draw where one path is left. Many ✕ and few wrong lines are two faces of the same habit.' },
        ],
      },
      {
        id: 'growth',
        title: 'Steady progress',
        blocks: [
          { type: 'figure', node: weekChart(P, 'en') },
          { type: 'p', text: `Weekly medians of ${w.map((x) => mmss(x[1], 'en')).join(' → ')}: faster every week. First 20 clears against last 20: ${mmss(P.first20, 'en')} → ${mmss(P.last20, 'en')}, ${drop(P.first20, P.last20)}%. Not big jumps — a little every week.` },
        ],
      },
      {
        id: 'lessons',
        title: 'What to copy',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**When a line turns, ✕ at once.** Block a dot\'s other edges the moment two lines meet there, and the next line shows itself.',
            '**✕ to the end of the board.** Not just around the early 0s: every time a number is full, block its other sides.',
            '**Too many wrong lines? Add ✕.** Erasing costs far more time than drawing ✕.',
            '**Do not stop on easy moves.** Save your thinking time for where you are really stuck.',
          ] },
          { type: 'callout', tone: 'tip', title: 'A drill', text: 'On your next board, look at both ends of every line you draw. When a dot has two lines, ✕ its other edges right away. That one habit visibly cuts wrong lines.' },
          CONTACT.en,
        ],
      },
    ],
    sources: sources('en', 'slither'),
  },
};

export default article;
