// 랭커 플레이 분석: 모루님의 안개 슬리더. Every number comes from ./data/ranker-columns.ts (aggregates of the player's
// own runs, taken 2026-12-20). Inferences are marked as such in the text.
import type { DevlogArticle } from './types';
import { GTBarChart } from '@/components/game-theory/GTCharts';
import { PairedBars } from '@/components/devlog/figures';
import { CONTACT, D, FB, FIG, TAKEN, boards, mmss, r0, sources } from './ranker-shared';

type Loc = 'ko' | 'en';
const F = D.fog.moru;
const G = D.fog.guat;
const big = F.sizes;

const revealChart = (loc: Loc) => (
  <GTBarChart
    label={loc === 'ko' ? '수 하나가 새로 드러낸 칸 (평균, 판을 다섯 토막으로)' : 'Cells revealed per move (mean, by fifth of the board)'}
    categories={loc === 'ko' ? ['1', '2', '3', '4', '5'] : ['1', '2', '3', '4', '5']}
    series={[
      { name: loc === 'ko' ? '모루님' : '모루', values: [...F.revealBySlice] },
      { name: loc === 'ko' ? '표본' : 'Sample', values: [...FB.revealBySlice] },
    ]}
    unit=""
    decimals={2}
    max={0.8}
    xLabel={loc === 'ko' ? '토막' : 'fifth'}
  />
);
const styleBars = (loc: Loc) => (
  <PairedBars
    title={loc === 'ko' ? '모루님과 구앗님, 두 가지 안개 슬리더 (클리어 기준)' : 'Two ways to play Fog Slither: 모루 and 구앗 (clears)'}
    bins={loc === 'ko' ? ['안개 속 변', '수 가운데 ✕', '실수 없이 끝낸 판', '새벽바람 쓴 판'] : ['Moves on fogged edges', 'Moves that are ✕', 'Clears with no mistake', 'Clears using the wind']}
    a={[F.blindPct, F.xSharePct, F.flawlessPct, F.hintUsePct]}
    b={[G.blindPct, G.xSharePct, G.flawlessPct, G.hintUsePct]}
    labels={loc === 'ko' ? ['모루님', '구앗님'] : ['모루', '구앗']}
    colors={['#ffb547', '#2a78d6']}
  />
);

const article: DevlogArticle = {
  slug: 'ranker-moru',
  category: 'players',
  games: ['fogSlither'],
  published: '2026-12-20',
  updated: '2026-12-20',
  ko: {
    meta: {
      title: '모루님의 안개 슬리더 플레이 분석 — 선을 안개 속으로 밀고 들어가요 | 랭커 플레이 분석',
      description: `안개 슬리더 랭커 모루님의 클리어 ${F.clears}판 분석. 숫자가 안 보이는 안개 속으로 선을 이어 가는 대담한 풀이, 그 수의 ${r0(F.blindForcedPct)}%가 실은 점 규칙으로 확실했다는 것, 끝까지 줄지 않는 안개 걷기, 8×8 최고 기록 ${mmss(F.best8 ?? 0, 'ko')}까지 정리했어요.`,
      keywords: ['안개 슬리더 공략', '안개 슬리더 잘하는 법', '안개 슬리더 랭커', '모루', '슬리더링크 점 규칙', '맵 뺏기', 'PUZZLTHINK 랭킹'],
    },
    title: '모루님의 안개 슬리더 플레이 분석',
    lead: '숫자가 보일 때까지 기다리지 않아요. 선을 안개 속으로 밀고 들어가요.',
    intro: [
      `모루님은 ${TAKEN} 기준 안개 슬리더 순위 8위, 맵 32개를 가진 랭커예요. 8×8 맵 클리어 ${F.n8}판의 중앙값은 **${mmss(F.med8 ?? 0, 'ko')}**, 가장 빠른 판은 **${mmss(F.best8 ?? 0, 'ko')}**로, 이번에 살펴본 안개 슬리더 랭커 가운데 가장 빠른 기록이에요. 클리어 ${F.clears}판도 가장 많아요.`,
      `안개 슬리더는 12월 15일에 열려서, 이 글은 일주일 치 기록으로 썼어요. 같은 게임을 아주 조심스럽게 푸는 구앗님과 나란히 보면, 모루님의 스타일이 더 또렷해져요.`,
    ],
    summary: `안개 속 변을 표본의 두 배 넘게 두지만, 그 수의 ${r0(F.blindForcedPct)}%는 점 규칙으로 확실했어요. 수마다 칸을 드러내는 힘이 끝까지 줄지 않아요.`,
    sections: [
      {
        id: 'glance',
        title: '기록 한눈에',
        blocks: [
          { type: 'table', caption: `모루님의 안개 슬리더 클리어와 표본 (${TAKEN} 기준, 판별 중앙값·평균)`, head: ['', '모루님', '표본'], rows: [
            ['8×8 풀이 시간 (중앙값)', mmss(F.med8 ?? 0, 'ko'), mmss(FB.med8 ?? 0, 'ko')],
            ['첫 수까지', `${F.firstMoveS}초`, `${FB.firstMoveS}초`],
            ['한 판에 확정한 변', `${F.movesPerClear}개`, `${FB.movesPerClear}개`],
            ['수 가운데 ✕', `${F.xSharePct}%`, `${FB.xSharePct}%`],
            ['안개 속 변 (숫자를 못 보고 둔 수)', `${F.blindPct}%`, `${FB.blindPct}%`],
            ['한 판의 실수', `${F.mistakesPerClear}번`, `${FB.mistakesPerClear}번`],
            ['5초 넘게 멈춘 횟수', `${F.pausesPerRun}번`, `${FB.pausesPerRun}번`],
          ] },
          { type: 'p', text: `지역대전의 큰 판도 풀었어요. 9×9 ${big['9'][0]}판(중앙값 ${mmss(big['9'][1], 'ko')}), 10×10 ${big['10'][0]}판(${mmss(big['10'][1], 'ko')}), 11×11 ${big['11'][0]}판(${mmss(big['11'][1], 'ko')})이에요.` },
        ],
      },
      {
        id: 'into-fog',
        title: '선을 안개 속으로',
        lead: '숫자가 안 보이는 곳에도 손을 대요. 하지만 찍는 게 아니에요.',
        blocks: [
          { type: 'p', text: `닿은 칸이 모두 아직 안개인 변, 그러니까 숫자를 하나도 못 보고 확정한 변이 모루님의 수 가운데 **${F.blindPct}%**예요. 표본(${FB.blindPct}%)의 두 배가 넘고, 구앗님(${G.blindPct}%)의 네 배쯤이에요. 판의 마지막 토막에서는 ${r0(F.blindBySlice[4])}%까지 올라가요.` },
          { type: 'p', text: `그런데 그 수들을 하나하나 다시 보면, **${r0(F.blindForcedPct)}%**가 이미 판에 놓인 선과 ✕만으로 확실한 수였어요. ${r0(F.blindDotPct)}%는 점 규칙 하나로 정해지는 수였고요. 선 끝에서 갈 곳이 하나뿐이면 그 너머가 안개여도 선은 그쪽으로 가야 하고, ✕로 둘러싸인 점의 마지막 변은 ✕예요. 숫자가 필요 없는 규칙이에요.` },
          { type: 'figure', node: boards([[FIG.cont('선 끝'), '선 끝에 갈 곳이 하나면, 안개 너머라도 그쪽으로'], [FIG.deadend('막다른 점'), '세 변이 ✕인 점의 마지막 변도 ✕'], [FIG.dot2('두 선이 만난 점'), '두 선이 만난 점의 나머지 변은 ✕']]), caption: '숫자를 보지 않고도 쓸 수 있는 점 규칙. 안개 속에서도 그대로 통해요.' },
          { type: 'p', text: '기록으로 보면 모루님은 숫자가 드러나기를 기다리지 않고, 확실한 선 끝을 안개 쪽으로 계속 밀고 나가는 것으로 보여요. 선이 안개 속 변을 지나가면 그 옆 칸들이 드러나고, 드러난 숫자가 다음 수를 줘요.' },
        ],
      },
      {
        id: 'reveal',
        title: '끝까지 줄지 않는 안개 걷기',
        blocks: [
          { type: 'figure', node: revealChart('ko') },
          { type: 'p', text: `수 하나가 새로 드러낸 칸이 평균 ${F.revealPerMove}칸으로 표본(${FB.revealPerMove}칸)보다 많아요. 더 눈에 띄는 건 흐름이에요. 표본은 판이 진행될수록 ${FB.revealBySlice[0]}칸에서 ${FB.revealBySlice[4]}칸으로 줄지만, 모루님은 끝 토막에서도 ${F.revealBySlice[4]}칸이에요. 판 끝까지 안개를 걷어 가며 푼다는 뜻이에요.` },
          { type: 'p', text: `한 판에 확정한 변도 중앙값 ${F.movesPerClear}개로 표본(${FB.movesPerClear}개)보다 적어요. ✕가 ${F.xSharePct}%로 표본(${FB.xSharePct}%)보다 적은 것과 같은 이야기예요. 판 끝 토막에서는 ✕가 ${r0(F.xBySlice[4])}%뿐이에요. 남은 변을 ✕로 하나하나 지우기보다, 선으로 고리를 닫아 가는 쪽을 골라요.` },
        ],
      },
      {
        id: 'two-styles',
        title: '두 가지 안개 슬리더',
        blocks: [
          { type: 'figure', wide: true, node: styleBars('ko') },
          { type: 'p', text: `구앗님은 보이는 숫자 옆에서만 두고, 막히면 새벽바람을 써서 클리어의 ${r0(G.flawlessPct)}%를 실수 없이 끝내요. 모루님은 새벽바람을 거의 쓰지 않고(클리어의 ${F.hintUsePct}%) 선을 밀고 나가요. 실수는 한 판에 ${F.mistakesPerClear}번으로 표본(${FB.mistakesPerClear}번)보다 조금 많고, 실수 없이 끝낸 판은 ${r0(F.flawlessPct)}%예요.` },
          { type: 'p', text: `실수 하나는 기록에 30초를 더하니, 모루님의 스타일은 위험을 지고 속도를 사는 쪽이에요. 그래도 8×8 중앙값은 ${mmss(F.med8 ?? 0, 'ko')}로 표본보다 1분 가까이 빠르고, 가장 빠른 판은 구앗님(${mmss(G.best8 ?? 0, 'ko')})과 거의 같아요. 두 사람은 정반대 길로 같은 곳에 도착했어요.` },
        ],
      },
      {
        id: 'tempo',
        title: '멈추지 않아요',
        blocks: [
          { type: 'p', text: `5초 넘게 멈춘 일은 한 판에 평균 ${F.pausesPerRun}번으로 표본(${FB.pausesPerRun}번)의 절반이 안 돼요. 수와 수 사이는 중앙값 ${F.gapMedS}초예요. 규칙을 여러 번 이어야 확실해지는 연쇄 수가 ${F.chainPct}%로 표본(${FB.chainPct}%)보다 많은데도 멈추는 일이 적어요. 기록으로 보면 판 전체를 한 번에 읽기보다, 선 끝을 따라가며 그 자리에서 다음 수를 찾는 것으로 보여요.` },
        ],
      },
      {
        id: 'lessons',
        title: '따라 해 볼 것',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**점 규칙은 안개 속에서도 통해요.** 선 끝에 갈 곳이 하나뿐이면 그 너머가 안개여도 그어도 돼요. 숫자가 드러날 때까지 기다리지 마세요.',
            '**선을 안개 쪽으로 밀면 길이 열려요.** 안개 속 변을 지나가는 선은 이웃 칸 두 개를 한 번에 드러내요. 확실한 수가 여러 개면 안개 쪽으로 뻗는 수를 먼저 두세요.',
            '**"안개 속"과 "찍기"를 구분하세요.** 숫자가 안 보여도 점 규칙으로 확실하면 괜찮아요. 확실하지 않다면 그건 찍기예요. 그럴 때는 구앗님처럼 새벽바람이 더 싸요.',
          ] },
          { type: 'callout', tone: 'tip', title: '연습법', text: '안개 슬리더 연습 판에서, 선을 하나 그을 때마다 그 선 끝을 보고 "갈 곳이 하나뿐인가"를 확인해 보세요. 하나뿐이면 안개 속이라도 바로 이어 가요. 이것만으로 판이 훨씬 빨리 열려요.' },
          CONTACT.ko,
        ],
      },
    ],
    sources: sources('ko', 'fog'),
  },
  en: {
    meta: {
      title: "Moru's Fog Slither, analysed — pushing lines into the fog | Ranker play analysis",
      description: `${F.clears} Fog Slither clears by ranker 모루 (Moru): a bold style that extends lines into cells nobody can see yet — ${r0(F.blindForcedPct)}% of those moves were in fact certain by dot rules — fog cleared right to the end, and an 8×8 best of ${mmss(F.best8 ?? 0, 'en')}.`,
      keywords: ['fog slither strategy', 'fog slither tips', 'fog slither ranker', 'slitherlink dot rules', 'map challenge', 'PUZZLTHINK ranking'],
    },
    title: "모루's Fog Slither, analysed",
    lead: 'No waiting for numbers to appear. The lines go straight into the fog.',
    intro: [
      `모루 (Moru) is 8th on the Fog Slither rankings with 32 maps as of ${TAKEN}. Their ${F.n8} clears of 8×8 maps have a median of **${mmss(F.med8 ?? 0, 'en')}** and a best of **${mmss(F.best8 ?? 0, 'en')}** — the fastest of the Fog Slither rankers we looked at. They also have the most clears, ${F.clears}.`,
      'Fog Slither opened on 15 December, so this post rests on a week of records. Put side by side with 구앗, who plays the same game very carefully, 모루\'s style comes out even more clearly.',
    ],
    summary: `More than twice the sample's moves on fogged edges — yet ${r0(F.blindForcedPct)}% of them were certain by dot rules. Each move keeps revealing cells right to the end.`,
    sections: [
      {
        id: 'glance',
        title: 'At a glance',
        blocks: [
          { type: 'table', caption: `모루's Fog Slither clears and the sample (as of ${TAKEN}, median or mean per clear)`, head: ['', '모루', 'Sample'], rows: [
            ['8×8 solve time (median)', mmss(F.med8 ?? 0, 'en'), mmss(FB.med8 ?? 0, 'en')],
            ['Time to the first move', `${F.firstMoveS} s`, `${FB.firstMoveS} s`],
            ['Edges settled per board', String(F.movesPerClear), String(FB.movesPerClear)],
            ['Moves that are ✕', `${F.xSharePct}%`, `${FB.xSharePct}%`],
            ['Moves on fogged edges (no number seen)', `${F.blindPct}%`, `${FB.blindPct}%`],
            ['Mistakes per board', String(F.mistakesPerClear), String(FB.mistakesPerClear)],
            ['Pauses over 5 s', String(F.pausesPerRun), String(FB.pausesPerRun)],
          ] },
          { type: 'p', text: `They also cleared the bigger region-war boards: ${big['9'][0]} at 9×9 (median ${mmss(big['9'][1], 'en')}), ${big['10'][0]} at 10×10 (${mmss(big['10'][1], 'en')}) and ${big['11'][0]} at 11×11 (${mmss(big['11'][1], 'en')}).` },
        ],
      },
      {
        id: 'into-fog',
        title: 'Lines into the fog',
        lead: 'They play where no number is visible. But they are not guessing.',
        blocks: [
          { type: 'p', text: `Edges whose cells were all still in fog — settled without seeing a single number — are **${F.blindPct}%** of 모루's moves: more than twice the sample (${FB.blindPct}%) and about four times 구앗 (${G.blindPct}%). In the last fifth of the board it rises to ${r0(F.blindBySlice[4])}%.` },
          { type: 'p', text: `Look at those moves one by one, though, and **${r0(F.blindForcedPct)}%** were already certain from the lines and ✕ on the board — ${r0(F.blindDotPct)}% from a single dot rule. If a line end has only one way out, the line goes there even if fog lies beyond; the last edge of a dot boxed in by ✕ is an ✕. These rules need no numbers.` },
          { type: 'figure', node: boards([[FIG.cont('A line end'), 'One way out: go there, fog or not'], [FIG.deadend('A dead-end dot'), 'Three ✕ at a dot: the last is ✕ too'], [FIG.dot2('Two lines at a dot'), 'Two lines meet: the rest are ✕']]), caption: 'Dot rules use no numbers, so they work under the fog too.' },
          { type: 'p', text: 'From the record it looks like 모루 does not wait for numbers to appear: they keep pushing sure line ends towards the fog. A line through a fogged edge reveals the cells beside it, and the revealed numbers give the next move.' },
        ],
      },
      {
        id: 'reveal',
        title: 'Clearing fog right to the end',
        blocks: [
          { type: 'figure', node: revealChart('en') },
          { type: 'p', text: `Each move reveals ${F.revealPerMove} new cells on average, against ${FB.revealPerMove} in the sample. The shape matters more: in the sample it falls from ${FB.revealBySlice[0]} to ${FB.revealBySlice[4]} as the board goes on, while 모루 still reveals ${F.revealBySlice[4]} per move in the last fifth. They clear fog all the way through.` },
          { type: 'p', text: `They also settle fewer edges per board, a median of ${F.movesPerClear} against ${FB.movesPerClear}, which goes with fewer ✕ (${F.xSharePct}% against ${FB.xSharePct}%). In the last fifth only ${r0(F.xBySlice[4])}% of their moves are ✕: rather than crossing out the leftover edges one by one, they close the loop with lines.` },
        ],
      },
      {
        id: 'two-styles',
        title: 'Two ways to play Fog Slither',
        blocks: [
          { type: 'figure', wide: true, node: styleBars('en') },
          { type: 'p', text: `구앗 plays only beside visible numbers and uses the dawn wind when stuck, finishing ${r0(G.flawlessPct)}% of clears without a mistake. 모루 almost never uses the wind (${F.hintUsePct}% of clears) and pushes on. Their mistakes per board, ${F.mistakesPerClear}, are a little above the sample's ${FB.mistakesPerClear}, and ${r0(F.flawlessPct)}% of their clears have none.` },
          { type: 'p', text: `Each mistake adds 30 s to the score, so 모루's style buys speed with risk. Even so, their 8×8 median of ${mmss(F.med8 ?? 0, 'en')} is nearly a minute under the sample, and their best is almost the same as 구앗's (${mmss(G.best8 ?? 0, 'en')}). Opposite roads, same place.` },
        ],
      },
      {
        id: 'tempo',
        title: 'No stopping',
        blocks: [
          { type: 'p', text: `They pause for over 5 s only ${F.pausesPerRun} times a board, under half the sample's ${FB.pausesPerRun}, with ${F.gapMedS} s between moves. Chain moves (several rules in a row) are ${F.chainPct}% of their moves, above the sample's ${FB.chainPct}%, yet they rarely stop. From the record it looks like they follow the line ends and find the next move on the spot, rather than reading the whole board at once.` },
        ],
      },
      {
        id: 'lessons',
        title: 'What to copy',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**Dot rules work under the fog.** If a line end has one way out, draw it even into fog. Do not wait for numbers to appear.',
            '**Pushing lines into the fog opens the board.** A line along a fogged edge reveals two cells at once. When several moves are sure, play the one that reaches into the fog first.',
            '**Tell "in the fog" from "a guess".** No number in sight is fine if a dot rule makes it certain. If it is not certain, it is a guess — and then, like 구앗, the dawn wind is cheaper.',
          ] },
          { type: 'callout', tone: 'tip', title: 'A drill', text: 'On a Fog Slither practice board, look at the end of every line you draw and ask: "is there only one way out?" If so, carry on, fog or not. That alone opens the board much faster.' },
          CONTACT.en,
        ],
      },
    ],
    sources: sources('en', 'fog'),
  },
};

export default article;
