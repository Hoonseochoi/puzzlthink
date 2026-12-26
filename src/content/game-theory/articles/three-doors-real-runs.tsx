// 운과 확률 5: what 13,961 real runs of 3개의 문 look like (2026-12-18 to 2026-12-27 00:20 KST). The records, and the arithmetic
// behind every figure worked out from them, are in ../data/three-doors-runs.ts (each function there lists what it comes to);
// a number written into a sentence below has its arithmetic in the comment block under this one. No nicknames in this file: the
// top three's names on the podium and in the congratulations come from the database (TdCheers).
//
// In the text:
//   1등: 16th run · 15 runs before it pass 3+3+3+0+1+3+0+5+1+6+0+2+6+0+1 = 34 rooms, 34 / 15 = 2.27 a run, best 6.
//        26 rooms in one run: 1.5^26 = 37,877 → 1 in 37,877. In 16 runs: 1 − (1 − 1/37,877)^16 = 0.0422% = 1 in 2,368.
//        Somebody in 13,756 runs: 1 − (1 − 1/37,877)^13,756 = 1 − e^(−0.3632) = 30.45%.
//   2등: 22 rooms = 1 in 1.5^22 = 7,482; within 49 runs 0.65%.  3등: 20 rooms = 1 in 3,325; within 24 runs 0.72%.
//   최다: 2,020 runs · 26 rooms at least once: 1 − (1 − 1/37,877)^2,020 = 5.19%; 5.19 / 0.0422 = 123 times the 16-run chance.
//        17 rooms at least once in 2,020 runs: 87.1%. Median best of 2,020 runs: 19. Median best of 13,756 runs: 24.
//        Unranked that day: 1,887 − 1,000 = 887.
//   Mean 27,093 / 13,756 = 1.97 rooms. 0 rooms: 4,607 / 13,756 = 33.5%. 3 or fewer: (4,607+3,052+2,107+1,291) / 13,756 = 80.4%.
//   10+: 210 real, 238.6 expected, SD √(238.6 × (1 − 0.0173)) = 15.3 → 1.9 SD below. Fit over 15 bins (0–13, 14+): χ² = 14.8,
//        14 degrees of freedom, p = 0.39.
//   Members: 62 / 295 = 21.0% got 10+ at least once. 10 rooms = 1 in 57.7; a 50% chance takes ln 0.5 / ln(1 − 1/57.7) = 39.6 →
//        40 runs; in 6 runs (the median member) 1 − (1 − 1/57.7)^6 = 10.0%. Middle member's best (147th/148th of 294): 6.
//   Doors: first picks 38.3 / 28.4 = 1.35. Pass rate by door, all three compared: χ² = 4.56, 2 degrees of freedom, p = 0.10.
//        헬 door position against 1/3 each: χ² = 2.24, 2 degrees of freedom, p = 0.33.
//        Same door again 40.1, just-헬 door 30.6, the other safe door 100 − 40.1 − 30.6 = 29.3.
//   Eight first-door endings in a row: 3^8 = 6,561, rarer than 21 rooms (1.5^21 = 4,988), less rare than 22 (7,482).
//   Rooms 19 and 20 were reached by the 4 runs of 18+ and of 19+ rooms, so their thinking times rest on a handful of picks.
import type { GTArticle, GTBlock } from '../types';
import { TdChallenge, TdIconRow } from '@/components/game-theory/ThreeDoorsFigures';
import { TdBestsChart, TdDataTiles, TdDaysChart, TdDoorHabits, TdEndedChart, TdFirstPlaceRuns, TdPodium, TdRunsVsBest } from '@/components/game-theory/ThreeDoorsDataFigures';
import TdDoorGallery from '@/components/game-theory/TdDoorGallery';
import TdCheers from '@/components/game-theory/TdCheers';
import { ABANDONED, FINISHED, STILL_OPEN, expectedReach, reached, reachedShare } from '../data/three-doors-runs';
import { fmtOneIn, oneIn } from '@/lib/threeDoorsOdds';

type Loc = 'ko' | 'en';
const int = (v: number) => v.toLocaleString('en-US');

/** Runs that got through at least k rooms, real and expected: the deep end the bar chart cannot show. */
function reachTable(loc: Loc): GTBlock {
  const en = loc === 'en';
  const pc = (v: number) => (v >= 10 ? v.toFixed(1) : v >= 0.1 ? v.toFixed(2) : v.toFixed(4));
  return {
    type: 'table',
    head: en ? ['Rooms passed', 'Real runs', 'Expected', 'Share', 'Odds'] : ['통과한 방', '실제', '이론', '비율', '확률'],
    rows: [1, 3, 5, 10, 15, 20, 26].map((k) => [
      en ? `${k}+` : `${k}개 이상`, int(reached(k)), expectedReach(k) >= 100 ? int(Math.round(expectedReach(k))) : expectedReach(k).toFixed(expectedReach(k) >= 10 ? 1 : 2),
      `${pc(reachedShare(k))}%`, en ? `1 in ${fmtOneIn(oneIn(k), true)}` : `1/${fmtOneIn(oneIn(k), false)}`,
    ]),
    caption: en ? `Of the ${int(FINISHED)} runs that ended at a hell door. Expected = ${int(FINISHED)} × (2/3)ⁿ.` : `헬 바둑알을 만나 끝난 ${int(FINISHED)}판 기준이에요. 이론 = ${int(FINISHED)} × (2/3)ⁿ.`,
  };
}

const article: GTArticle = {
  slug: 'three-doors-real-runs',
  category: 'luck',
  updated: '2026-12-27',
  games: ['threeDoors'],
  related: ['three-doors-odds', 'what-is-luck', 'three-doors-lucky-icons', 'monty-hall-problem'],
  ko: {
    meta: {
      title: '3개의 문 실제 기록 13,961판 — 1등은 몇 판 만에 나왔을까? 확률 분포와 문 10종 | 운과 확률',
      description: '3개의 문이 열린 뒤 실제로 나온 13,961판을 모두 세어 봤어요. 1등은 16번째 판에 26개, 가장 많이 한 분은 2,020판에 17개. 1·2·3등의 판 수, 확률 분포와 이론 비교, 사람들이 자주 고르는 문, 그리고 거의 아무도 못 본 깊은 방의 문 디자인 10종까지.',
      keywords: ['3개의 문', '3개의 문 1등', '3개의 문 기록', '3개의 문 확률', '3개의 문 문 디자인', '운과 확률', '운 테스트', '확률 분포', '기하분포 실제 데이터', '노력과 운'],
    },
    title: '1등은 16판 만에 나왔어요: 3개의 문 실제 기록 13,961판',
    lead: '가장 많이 도전한 분은 2,020판. 운과 확률이 실제로 남긴 숫자를 모두 세어 봤어요.',
    intro: [
      '[3개의 문](/three-doors)은 문 세 개 중 하나를 고르는 게임이에요. 두 개는 통과, 하나는 헬 바둑알. 실력도 공략도 없고 오직 운만 있어요. 그런 게임에서 회원 295명과 로그인하지 않은 손님들이 문을 4만 번 넘게 골랐어요.',
      '그래서 궁금했어요. 1등은 도대체 몇 판을 했을까요? 많이 하면 정말 유리할까요? 확률은 책에 나온 대로 움직였을까요? 12월 18일 공개부터 **2026년 12월 27일 0시 20분**까지의 기록을 전부 세었어요. 닉네임은 랭킹에 보이는 1·2·3등만 적었고, 아래 숫자는 모두 그 시점에 멈춘 기록이에요.',
    ],
    summary: '실제 13,961판을 세어 본 기록. 1등은 16판 만에, 최다 도전은 2,020판. 확률 분포와 거의 아무도 못 본 문 디자인 10종까지.',
    sections: [
      {
        id: 'numbers', title: '9일 동안 고른 문, 40,998번',
        blocks: [
          { type: 'figure', node: <TdDataTiles en={false} /> },
          { type: 'figure', node: <TdDaysChart en={false} />, caption: '한국 시간 기준. 12월 27일 0시부터 20분 동안 시작한 5판은 그래프에서 뺐어요.' },
          { type: 'p', text: `시작한 13,961판 중 회원이 12,047판, 로그인하지 않은 분이 1,914판이에요. 그중 헬 바둑알을 만나 끝난 판이 **${int(FINISHED)}판**, 중간에 나간 판이 ${ABANDONED}판, 세는 순간 아직 하고 있던 판이 ${STILL_OPEN}판이에요. 아래의 확률 이야기는 끝까지 간 ${int(FINISHED)}판을 기준으로 해요.` },
          { type: 'p', text: '회원 한 명이 한 판 수는 한가운데 값이 **6판**, 평균은 40.8판이에요. 차이가 크죠? 몇 분이 아주 많이 했기 때문이에요. 딱 한 판만 한 분이 35명, 10판 이상이 111명, 50판 이상이 40명, 100판 이상이 27명이에요.' },
        ],
      },
      {
        id: 'podium', title: '1등은 16번째 판, 시작 8분 만에',
        lead: '랭킹 맨 위 세 분의 기록이 몇 번째 판에서 나왔는지 찾아봤어요.',
        blocks: [
          { type: 'figure', node: <TdPodium en={false} /> },
          { type: 'p', text: '1등은 방 **26개**를 연속으로 통과했어요. 그것도 **16번째 판**에서요. 처음 문을 연 지 8분 만의 일이에요. 그 앞의 15판은 어땠을까요?' },
          { type: 'figure', node: <TdFirstPlaceRuns en={false} />, caption: '앞의 15판은 평균 2.3개, 최고 6개. 누구에게나 있을 법한 평범한 기록이에요.' },
          { type: 'p', text: '징조 같은 건 없었어요. 0개로 끝난 판이 네 번이나 있고, 바로 앞 판은 1개였어요. 그러다 갑자기 문이 26번 연달아 열렸어요. 이 판에 걸린 시간은 3.1분. 초반에는 문 하나에 2초쯤 쓰다가 마지막에는 10초 넘게 고민했어요. 그리고 27번째 문에서 헬 바둑알을 만난 뒤 **딱 한 판만 더 하고 그만두었어요.** 모두 17판이에요.' },
          { type: 'p', text: '2등은 49번째 판에서 22개, 3등은 24번째 판에서 20개를 통과했어요. 두 분 모두 그 뒤로 수십 판을 더 했지만 자기 기록을 넘지 못했어요.' },
        ],
      },
      {
        id: 'chance', title: '26개는 얼마나 드문 일일까',
        blocks: [
          { type: 'p', text: '한 판에 방 26개를 통과할 확률은 (2/3)²⁶, 약 **1/37,877**이에요. 16판 안에 해낼 확률로 바꿔도 0.042%, 약 2,400명 중 1명이에요. 1등 본인에게는 정말 놀라운 일이 맞아요.' },
          { type: 'p', text: `그런데 질문을 살짝 바꿔 볼게요. "이분이" 아니라 "**누군가**" 해낼 확률은요? 끝난 판이 ${int(FINISHED)}개나 되니까, 그중 한 판이라도 26개를 넘길 확률은 **30.5%**예요. 열 번 중 세 번은 벌어질 일이었던 거예요.` },
          { type: 'callout', tone: 'tip', title: '누군가의 30%, 나의 0.04%', text: '1 − (1 − 1/37,877)^13,756 ≈ 30.5%. 로또 1등도 똑같아요. 내가 될 확률은 아주 작지만, 많은 사람이 사면 누군가는 당첨돼요. 1등이 나온 건 그리 놀랍지 않고, 그게 하필 나라는 게 놀라운 거예요.' },
          { type: 'p', text: '이만큼 판이 쌓였을 때 보통 나오는 최고 기록은 24개예요. 지금의 26개는 그보다 두 방 더 간, 살짝 운 좋은 1등이에요. [확률표](/game-theory/three-doors-odds)에서 내 기록이 몇 명 중 1명인지도 찾아보세요.' },
          { type: 'p', text: '그래도 본인에게는 평생 한 번 올까 말까 한 판이에요. 세 분의 기록이 각자에게 얼마나 드문 일이었는지, 익숙한 것에 빗대어 적어 봤어요.' },
          { type: 'figure', node: <TdCheers en={false} /> },
        ],
      },
      {
        id: 'effort', title: '2,020판의 최고 기록은 17개',
        lead: '노력은 확률을 올려 줘요. 하지만 결과를 사 주지는 않아요.',
        blocks: [
          { type: 'p', text: '가장 많이 도전한 분은 이틀 동안 **2,020판**을 했어요. 하루에만 1,887판을 한 날도 있어요. 최고 기록은 **17개**. 1등보다 100배 넘게 도전했지만 9개 모자랐어요.' },
          { type: 'figure', node: <TdRunsVsBest en={false} />, caption: '노란 점: 1·2·3등과 판 수가 많은 네 분. 파란 선: 그 판 수만큼 했을 때 절반의 사람이 넘기는 최고 기록.' },
          { type: 'p', text: '그럼 2,020판은 헛수고였을까요? 아니에요. 26개를 한 번이라도 통과할 확률은 16판이면 0.042%, 2,020판이면 5.2%로 **123배** 높아요. 17개를 한 번이라도 넘길 확률은 87%나 되고요. 다만 5.2%는 여전히 "아마 안 될 것"이에요. 게다가 2,020판이면 보통 19개쯤은 나오니까, 이분은 오히려 운이 조금 덜 따른 편이에요.' },
          { type: 'p', text: '파란 선을 보면 이유가 보여요. 최고 기록을 약 6개 올리려면 판 수를 **10배**로 늘려야 해요. 17판과 2,020판의 차이는 선 위에서 겨우 12개 방 정도예요. 그 정도 차이는 운 좋은 한 판이 단숨에 뒤집어요.' },
          { type: 'callout', tone: 'note', title: '랭킹에는 하루 첫 1,000판만 올라가요', text: '1,001번째 판부터는 그대로 즐길 수 있지만 랭킹에는 오르지 않아요. 1,887판을 한 날에는 뒤의 887판이 그런 판이었어요. 판 수가 곧 순위가 되지 않게 하려는 규칙이에요.' },
        ],
      },
      {
        id: 'doors', title: '문 디자인 10종, 어디까지 봤나요?',
        lead: '3개의 문은 깊이 갈수록 문이 바뀌어요. 그런데 대부분의 판은 나무 대문과 석문에서 끝나요. 아직 못 본 문을 모두 모았어요.',
        blocks: [
          { type: 'figure', node: <TdDoorGallery en={false} />, caption: `몇 판이 봤는지는 끝난 ${int(FINISHED)}판 기준이에요. 방을 눌렀을 때 나오는 바둑알은 보여 주기용이라 기록에 남지 않아요.` },
          { type: 'p', text: '세 번째 디자인인 은행 금고만 해도 100판 중 9판만 봤어요. 우주정거장은 1,000판 중 6판, 태양 신전은 13,756판 중 22판이에요. 얼음 성을 본 사람은 **단 4명**, 붉은 궁전 앞에 서 본 사람은 **1등 한 명**뿐이에요.' },
          { type: 'p', text: '1등은 우주 포털까지 두 방을 남기고 멈췄어요. 그래서 **우주 포털과 전설의 문은 아직 아무도 게임에서 본 적이 없어요.** 전설의 문까지 갈 확률은 약 1/146만. 첫 번째 목격자가 될 자리는 아직 비어 있어요.' },
          { type: 'figure', node: <TdChallenge en={false} line="다음 디자인까지 몇 방 남았나요? 내 눈으로 직접 보러 가 보세요." /> },
        ],
      },
      {
        id: 'distribution', title: '확률은 약속을 지켰을까',
        lead: '방마다 1/3의 확률로 끝난다면, 판 수는 방마다 앞의 3분의 2로 줄어들어야 해요.',
        blocks: [
          { type: 'figure', node: <TdEndedChart en={false} />, caption: `이론 = ${int(FINISHED)} × (1/3) × (2/3)ᵏ. 마지막 막대는 12개 이상을 모두 더한 값이에요.` },
          { type: 'p', text: '두 막대가 거의 겹쳐요. 첫 방에서 바로 끝난 판은 이론으로 4,585판, 실제로 4,607판이에요. 한 판에 통과한 방은 평균 **1.97개**(이론은 2개)이고, 열 판 중 여덟 판은 3개 이하에서 끝났어요. 내 기록이 늘 두세 방이었다면 운이 나쁜 게 아니라 아주 정상이에요.' },
          reachTable('ko'),
          { type: 'p', text: '깊은 방으로 가면 실제가 이론보다 조금 적어요. 10개 이상은 239판쯤 나와야 하는데 210판이었어요. 혹시 뒤로 갈수록 어려운 걸까요? 분포 전체를 놓고 검정하면 이 정도 어긋남은 순전히 우연으로도 열 번 중 네 번은 나와요(카이제곱 검정, p ≈ 0.39). 확률이 약속을 어겼다고 볼 근거는 없어요.' },
          { type: 'h3', text: '그럼 다른 분들의 최고 기록은?' },
          { type: 'figure', node: <TdBestsChart en={false} />, caption: '회원 294명의 최고 기록이에요. 랭킹에 오르지 않은 판에서 21개를 통과한 한 분은 뺐어요.' },
          { type: 'p', text: '줄을 세웠을 때 한가운데 있는 분의 최고 기록은 **6개**예요. 10개 이상을 한 번이라도 통과한 회원은 62명, 다섯 명 중 한 명꼴이에요. 이분들이 처음 10개를 넘기까지 걸린 판 수는 한가운데 값이 15.5판이었고, 가장 빠른 분은 첫 판, 가장 늦은 분은 341번째 판이었어요.' },
          { type: 'callout', tone: 'warn', title: '15.5판의 함정', text: '그럼 나도 16판쯤 하면 절반은 10개를 넘길까요? 아니에요. 계산하면 40판은 해야 확률이 50%가 돼요. 15.5판은 **해낸 사람만** 모아 센 숫자라서 그래요. 몇 판 하다가 그만둔 분들은 이 숫자에 들어 있지 않아요. 성공담만 모으면 성공이 쉬워 보이는 것, 통계에서는 이것을 생존자 편향이라고 불러요.' },
        ],
      },
      {
        id: 'habits', title: '사람에게는 습관이 있고, 문에게는 없어요',
        blocks: [
          { type: 'figure', node: <TdDoorHabits en={false} />, caption: '첫 방에서 고른 문의 비율과, 모든 방에서 헬 바둑알이 있던 위치의 비율이에요.' },
          { type: 'p', text: '새 판을 시작하면 사람들은 **가운데 문**을 가장 많이 골라요. 가운데가 38.3%, 왼쪽이 28.4%로 1.35배 차이예요. 반면 헬 바둑알은 왼쪽 33.13%, 가운데 33.68%, 오른쪽 33.19%로 거의 똑같이 나왔어요. 문은 우리의 취향에 관심이 없어요.' },
          { type: 'list', items: [
            '**방금 통과한 문을 또 골라요: 40.1%.** 아무렇게나 고르면 33.3%여야 해요. "이 자리가 되는 자리"라는 느낌이 드는 거죠.',
            '**방금 헬 바둑알이 있던 문: 30.6%, 남은 안전했던 문: 29.3%.** 헬이 나온 문을 특별히 피하지도 않았어요. 자리를 옮길 때는 두 문을 거의 반반으로 골랐어요.',
            '**문별 통과율은 왼쪽 66.86%, 가운데 65.79%, 오른쪽 66.79%.** 가운데가 조금 낮아 보이지만, 세 문을 함께 비교하면 우연으로도 열 번 중 한 번은 이만큼 벌어져요(p ≈ 0.10). 가운데가 불리하다는 증거로는 약해요.',
          ] },
          { type: 'p', text: '문 하나를 고르는 데 걸린 시간도 재미있어요. 첫 방은 한가운데 값이 1.1초, 2번째부터 18번째 방까지는 1.8초예요. 19번째 방에서는 2.3초, 20번째 방에서는 2.7초로 길어졌어요. 거기까지 간 판이 몇 판 안 되니 참고만 해 주세요. 그래도 확률은 첫 방과 똑같은 2/3인데, 손은 점점 떨렸나 봐요.' },
        ],
      },
      {
        id: 'bad-luck', title: '불운도 기록이에요',
        blocks: [
          { type: 'p', text: '운의 반대편도 세어 봤어요. 첫 번째 문에서 바로 헬 바둑알을 만난 최다 연속 기록은 **8판 연속**이에요. 확률로는 (1/3)⁸, 1/6,561이에요. 방 21개를 통과하는 것(1/4,988)보다도 드문 일이에요. 3등의 20개보다 더 희귀한 불운인 셈이에요.' },
          { type: 'p', text: '랭킹 판에서 5판 연속으로 첫 문 탈락을 하면 「지옥의 네잎클로버」를 받아요. 지금 이 아이콘을 가진 분은 **16명**. 행운의 아이콘은 네잎클로버(5개) 168명, 행운의 열쇠(10개) 52명, 문틈의 별빛(15개) 9명, 무지개 행운(20개) 3명이 가지고 있어요.' },
          { type: 'figure', node: <TdIconRow en={false} />, caption: '랭킹에 오르는 판에서 그 방을 통과하면 받아요. 몇 판쯤 걸리는지는 [행운 아이콘 글](/game-theory/three-doors-lucky-icons)에서 계산했어요.' },
        ],
      },
      {
        id: 'fair', title: '헬 문은 언제 정해질까',
        blocks: [
          { type: 'p', text: '**문을 고른 다음에** 정해져요. 내가 문을 누르면 그 순간 서버가 세 문 중 하나를 무작위로 뽑고, 내가 고른 문과 같은지 비교해요. 누르기 전에는 정답이 어디에도 없으니 미리 알아낼 수도 없고, 내가 어느 문을 자주 고르는지에 맞춰 바뀌지도 않아요. 1번째 방이든 26번째 방이든, 첫 판이든 2,020번째 판이든 통과할 확률은 2/3예요.' },
          { type: 'p', text: '그래서 이 기록이 말해 주는 건 단순해요. 많이 하면 기회가 늘어요. 하지만 다음 문은 내가 몇 판을 했는지 몰라요. 26개의 기록은 2,020판째가 아니라 16판째에, 그것도 평범한 15판 뒤에 찾아왔어요. **다음 판이 그 판일 확률은 누구에게나 똑같아요.**' },
          { type: 'figure', node: <TdChallenge en={false} line="1등의 26개, 1/37,877. 깨질 확률은 매 판 똑같이 열려 있어요." /> },
          { type: 'p', text: '숫자를 더 보고 싶다면 1번째부터 40번째 방까지 모두 계산한 [3개의 문 확률표](/game-theory/three-doors-odds)를, "이번엔 될 차례"라는 느낌이 왜 틀리는지 궁금하다면 [운이 좋다는 건 무엇일까](/game-theory/what-is-luck)를 이어서 읽어 보세요.' },
        ],
      },
    ],
    refs: [
      { title: 'PUZZLTHINK, 3개의 문 서버 기록 (2026-12-18 ~ 2026-12-27 0시 20분, 한국 시간)', note: '판과 선택의 수를 센 집계예요. 이름은 랭킹에 보이는 1·2·3등의 닉네임만 썼어요.' },
      { title: 'William Feller, An Introduction to Probability Theory and Its Applications, Vol. 1, 3rd ed., Wiley, 1968', note: '독립 시행과 기하분포' },
    ],
  },
  en: {
    meta: {
      title: 'Three Doors in 13,961 real runs: how many tries did first place take? Odds, records and all 10 door designs | Luck and probability',
      description: 'We counted every run of Three Doors since it opened: 13,961 of them. First place passed 26 rooms on their 16th run; the most persistent player has 2,020 runs and a best of 17. Real results against the theory, the doors people pick, and the ten door designs almost nobody has seen.',
      keywords: ['Three Doors', 'Three Doors record', 'Three Doors odds', 'luck vs effort', 'luck and probability', 'geometric distribution real data', 'survivorship bias example', 'probability of a streak', 'luck test'],
    },
    title: 'First place took 16 runs: Three Doors in 13,961 real runs',
    lead: 'The most persistent player needed 2,020 and still fell short. We counted everything luck left behind.',
    intro: [
      '[Three Doors](/three-doors) asks you to pick one door out of three. Two let you through; one hides the hell stone. There is no skill and no strategy, only luck. Even so, 295 members and a good number of guests have picked more than 40,000 doors.',
      'That made us curious. How many runs did first place take? Does playing more really help? Did probability behave the way the textbooks say? We counted every record from the opening on 18 December to **27 December 2026, 00:20 Korean time**. The only nicknames here are those of the top three, as the ranking shows them, and every figure is frozen at that moment.',
    ],
    summary: 'Every one of 13,961 real runs, counted. First place came on run 16; the most persistent player has 2,020. The real distribution, and the ten door designs almost nobody has seen.',
    sections: [
      {
        id: 'numbers', title: 'Nine days, 40,998 doors',
        blocks: [
          { type: 'figure', node: <TdDataTiles en /> },
          { type: 'figure', node: <TdDaysChart en />, caption: 'Korean time. Five runs that started in the first 20 minutes of 27 December are not in the chart.' },
          { type: 'p', text: `Of the 13,961 runs, members started 12,047 and signed-out visitors 1,914. **${int(FINISHED)}** ended at a hell door, ${ABANDONED} were abandoned, and ${STILL_OPEN} were still being played when we counted. The odds below are about the ${int(FINISHED)} that ran their course.` },
          { type: 'p', text: 'The median member has played **6 runs**; the average is 40.8. The gap comes from a few very keen players. 35 members played exactly once, 111 played 10 or more, 40 played 50 or more and 27 played 100 or more.' },
        ],
      },
      {
        id: 'podium', title: 'First place: run 16, eight minutes in',
        lead: 'We looked up which run each of the top three records came on.',
        blocks: [
          { type: 'figure', node: <TdPodium en /> },
          { type: 'p', text: 'First place got through **26 rooms** in a row, on their **16th run**, eight minutes after opening their first door. What did the 15 runs before it look like?' },
          { type: 'figure', node: <TdFirstPlaceRuns en />, caption: 'The first 15 runs average 2.3 rooms, with a best of 6. Anybody could have played them.' },
          { type: 'p', text: 'There was no sign of what was coming. Four of those runs ended at the very first door, and the one just before the record passed a single room. Then 26 doors opened in a row. The run lasted 3.1 minutes: about 2 seconds a door at the start, more than 10 near the end. After the 27th door turned out to be the hell door, they played **exactly one more run and stopped**. That makes 17 in all.' },
          { type: 'p', text: 'Second place passed 22 rooms on run 49, third place 20 rooms on run 24. Both played dozens more runs afterwards and never beat their own record.' },
        ],
      },
      {
        id: 'chance', title: 'How rare is 26?',
        blocks: [
          { type: 'p', text: 'The chance of passing 26 rooms in one run is (2/3)²⁶, about **1 in 37,877**. Doing it within 16 runs is 0.042%, about 1 in 2,400. For that player it really was astonishing.' },
          { type: 'p', text: `Now change the question slightly. Not "this player" but "**somebody**". With ${int(FINISHED)} finished runs, the chance that at least one of them reaches 26 is **30.5%**. It was going to happen about three times out of ten.` },
          { type: 'callout', tone: 'tip', title: '30% for somebody, 0.04% for you', text: '1 − (1 − 1/37,877)^13,756 ≈ 30.5%. A lottery works the same way: your own chance is tiny, but with enough tickets somebody wins. A winner is no great surprise. The surprise is when it is you.' },
          { type: 'p', text: 'With this many runs, the best record you would typically see is 24 rooms. The current 26 is two rooms better than that: a slightly lucky first place. You can look up how rare your own run is in the [odds table](/game-theory/three-doors-odds).' },
          { type: 'p', text: 'For the player, though, it is a once-in-a-lifetime run. Here is how rare each of the three records was for the person who played it, set beside something familiar.' },
          { type: 'figure', node: <TdCheers en /> },
        ],
      },
      {
        id: 'effort', title: '2,020 runs, and a best of 17',
        lead: 'Effort raises your chances. It does not buy the result.',
        blocks: [
          { type: 'p', text: 'The most persistent player has **2,020 runs** over two days, 1,887 of them in a single day. Their best is **17 rooms**. They played more than 100 times as many runs as the winner and came up 9 rooms short.' },
          { type: 'figure', node: <TdRunsVsBest en />, caption: 'Yellow dots: the top three, and four of the players with the most runs. Blue line: the best record that half of all players would beat after that many runs.' },
          { type: 'p', text: 'So were 2,020 runs a waste? No. The chance of reaching 26 at least once is 0.042% in 16 runs and 5.2% in 2,020, **123 times** higher. The chance of reaching 17 at least once is 87%. But 5.2% still means "probably not". And since 2,020 runs would typically produce a best of about 19, this player was, if anything, a little unlucky.' },
          { type: 'p', text: 'The blue line shows why. Raising your best by about 6 rooms takes **ten times** as many runs. Between 17 runs and 2,020 the line climbs only about 12 rooms, and one lucky run can jump that in one go.' },
          { type: 'callout', tone: 'note', title: 'Only the first 1,000 runs of a day are ranked', text: 'From run 1,001 on you can keep playing, but the runs do not count for the ranking. On the 1,887-run day, the last 887 were like that. The rule keeps the ranking from turning into a count of runs.' },
        ],
      },
      {
        id: 'doors', title: 'The ten door designs: how many have you seen?',
        lead: 'The doors change as you go deeper, but most runs end among wooden gates and cave stones. Here are all the ones you have not met yet.',
        blocks: [
          { type: 'figure', node: <TdDoorGallery en />, caption: `Counts are out of the ${int(FINISHED)} finished runs. The stones you see when you tap a room are only for show and are not recorded.` },
          { type: 'p', text: 'Even the third design, the bank vault, was seen by only 9 runs in 100. The station airlock: 6 in 1,000. The sun temple: 22 runs out of 13,756. Only **4 people** have seen the ice castle, and only **one, the first place**, has stood at the crimson palace.' },
          { type: 'p', text: 'They stopped two rooms short of the cosmic portal. So **nobody has seen the cosmic portal or the legendary door in a game yet.** The odds of getting as far as the legendary door are about 1 in 1.46 million. The place of first witness is still open.' },
          { type: 'figure', node: <TdChallenge en line="How many rooms to your next design? Go and see it for yourself." /> },
        ],
      },
      {
        id: 'distribution', title: 'Did probability keep its word?',
        lead: 'If every room ends a run with probability 1/3, the number of runs should shrink by a third at each step.',
        blocks: [
          { type: 'figure', node: <TdEndedChart en />, caption: `Expected = ${int(FINISHED)} × (1/3) × (2/3)ᵏ. The last pair adds up everything from 12 rooms on.` },
          { type: 'p', text: 'The bars all but match. Theory says 4,585 runs should end at the first door; 4,607 did. A run passes **1.97 rooms** on average (theory: 2), and eight runs in ten end at 3 rooms or fewer. If your runs keep ending after two or three rooms, you are not unlucky. You are normal.' },
          reachTable('en'),
          { type: 'p', text: 'Far down, the real counts fall a little short: about 239 runs should have passed 10 rooms, and 210 did. Do the rooms get harder? Taking the whole distribution together, pure chance produces a mismatch this large about four times in ten (chi-squared test, p ≈ 0.39). There is no reason to think probability broke its word.' },
          { type: 'h3', text: 'What about everybody else’s best?' },
          { type: 'figure', node: <TdBestsChart en />, caption: 'The best runs of 294 members. One member who passed 21 rooms in an unranked run is left out.' },
          { type: 'p', text: 'Line everyone up and the member in the middle has a best of **6 rooms**. 62 members, about one in five, have passed 10 or more at least once. For them the first time came after a median of 15.5 runs; the fastest did it on their very first run, the slowest on their 341st.' },
          { type: 'callout', tone: 'warn', title: 'The trap in 15.5', text: 'So will half of us pass 10 rooms after 16 runs or so? No. The maths says you need 40 runs for a 50% chance. The 15.5 counts **only the people who made it**; those who gave up after a few runs are not in it. Collect only success stories and success looks easy. Statisticians call it survivorship bias.' },
        ],
      },
      {
        id: 'habits', title: 'People have habits. Doors do not',
        blocks: [
          { type: 'figure', node: <TdDoorHabits en />, caption: 'Which door people pick in the first room, and where the hell stone was across all rooms.' },
          { type: 'p', text: 'At the start of a run people like the **middle door** best: 38.3% against 28.4% for the left, 1.35 times as often. The hell stone, meanwhile, was on the left 33.13% of the time, in the middle 33.68% and on the right 33.19%. The doors take no interest in our taste.' },
          { type: 'list', items: [
            '**The door that just worked, again: 40.1%.** Picking at random would give 33.3%. It feels like the lucky spot.',
            '**The door that had just hidden the hell stone: 30.6%. The other safe door: 29.3%.** Nobody avoids the hell spot in particular. When people switch, they split almost evenly between the two.',
            '**Pass rates by door: left 66.86%, middle 65.79%, right 66.79%.** The middle looks a little low, but comparing all three, chance alone spreads them this far about one time in ten (p ≈ 0.10). That is weak evidence against the middle door.',
          ] },
          { type: 'p', text: 'Thinking time tells a story too. The median pick takes 1.1 seconds in the first room and 1.8 seconds from room 2 to room 18. It rises to 2.3 seconds at room 19 and 2.7 at room 20. Only a handful of runs got that far, so take it lightly. The odds are the same 2/3 as in the first room. The hands just hesitate more.' },
        ],
      },
      {
        id: 'bad-luck', title: 'Bad luck is a record too',
        blocks: [
          { type: 'p', text: 'We counted the other side of luck as well. The longest streak of meeting the hell stone at the very first door is **8 runs in a row**. The odds are (1/3)⁸, or 1 in 6,561. That is rarer than passing 21 rooms (1 in 4,988), and rarer than the 20 that earned third place.' },
          { type: 'p', text: 'Go out at the first door in 5 ranked runs in a row and you earn the Hell Clover. **16 players** have it now. As for the lucky icons, 168 hold the Four-Leaf Clover (5 rooms), 52 the Lucky Key (10), 9 the Starlight Through the Door (15) and 3 the Rainbow Luck (20).' },
          { type: 'figure', node: <TdIconRow en />, caption: 'You earn each one by getting through that room in a ranked run. How many runs that takes is worked out in [the lucky icons article](/game-theory/three-doors-lucky-icons).' },
        ],
      },
      {
        id: 'fair', title: 'When is the hell door decided?',
        blocks: [
          { type: 'p', text: '**After you pick.** The moment you tap a door, the server draws one of the three at random and compares it with yours. Before that the answer does not exist anywhere, so it cannot be found out in advance, and it does not adjust to the doors you like. In room 1 or room 26, on your first run or your 2,020th, the chance of getting through is 2/3.' },
          { type: 'p', text: 'So the records say something simple. Playing more gives you more chances, but the next door does not know how many runs you have played. The 26 came not on run 2,020 but on run 16, after fifteen ordinary ones. **The chance that your next run is the one is the same for everybody.**' },
          { type: 'figure', node: <TdChallenge en line="First place: 26 rooms, 1 in 37,877. Every run has the same chance of matching it." /> },
          { type: 'p', text: 'For more numbers, the [Three Doors odds table](/game-theory/three-doors-odds) works out every room from 1 to 40. If you wonder why "I am due" is wrong, read [What does it mean to be lucky?](/game-theory/what-is-luck) next.' },
        ],
      },
    ],
    refs: [
      { title: 'PUZZLTHINK, server records of Three Doors (18 December 2026 to 27 December 2026, 00:20 KST)', note: 'Counts of runs and picks. The only names used are the nicknames of the top three, as the ranking shows them.' },
      { title: 'William Feller, An Introduction to Probability Theory and Its Applications, Vol. 1, 3rd ed., Wiley, 1968', note: 'independent trials and the geometric distribution' },
    ],
  },
};

export default article;
