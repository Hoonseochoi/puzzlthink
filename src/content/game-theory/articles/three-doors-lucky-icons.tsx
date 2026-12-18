// 운과 확률 4: how rare the 3개의 문 lucky icons are (td-5 … td-20: granted the moment a ranked run gets through room
// 5, 10, 15 or 20; supabase/migrations/20271228110000_three_doors.sql), read through the geometric distribution.
// All figures exact: runs until the first success (mean 1/p, median ln 2 / p, 90% ln 10 / p), doors opened until the
// first n-room run D_n = 3(1.5^n − 1), and the chance within m runs 1 − (1 − p)^m. The fifth icon, td-curse 「지옥의
// 네잎클로버」 (TD_CURSE_STREAK first-door 헬 endings in a row, 20271229100000_three_doors_curse.sql): (1/3)^5 = 1/243 a
// window, (1 − q^k) / ((1 − q) q^k) = 363 runs on average; median 253 and 90% 831 runs from the streak Markov chain.
import type { GTArticle, GTBlock } from '../types';
import { GroupedBars } from '@/components/game-theory/GTSolvedCharts';
import { TdChallenge, TdCurseCard, TdIconRow } from '@/components/game-theory/ThreeDoorsFigures';
import { fmtOneIn, oneIn } from '@/lib/threeDoorsOdds';

type Loc = 'ko' | 'en';
const ICONS = [5, 10, 15, 20] as const;
const NAME: Record<number, [string, string]> = { 5: ['네잎클로버', 'Four-Leaf Clover'], 10: ['행운의 열쇠', 'Lucky Key'], 15: ['문틈의 별빛', 'Starlight'], 20: ['무지개 행운', 'Rainbow Luck'] };
const COLORS = ['#7ee0b0', '#e8b84a', '#a98bff', '#ff7ab8'];
const p = (n: number) => 1 / oneIn(n);
const runsFor = (n: number, q: number) => Math.log(1 - q) / Math.log(1 - p(n)); // runs to reach chance q
const doors = (n: number) => 3 * (oneIn(n) - 1);
const within = (n: number, m: number) => 100 * (1 - Math.pow(1 - p(n), m));
const big = (x: number, loc: Loc) => fmtOneIn(x, loc === 'en');
const WINDOWS = [10, 30, 100, 300, 1000, 3000, 10000];

function iconTable(loc: Loc): GTBlock {
  const en = loc === 'en';
  return {
    type: 'table',
    head: en ? ['Icon', 'One run', 'Runs, average', 'Half of players by', '90% by', 'Doors, average'] : ['아이콘', '한 판 확률', '평균 판 수', '절반이 얻는 판 수', '90%가 얻는 판 수', '평균 여는 문'],
    rows: ICONS.map((n) => [
      en ? `${NAME[n][1]} (room ${n})` : `${NAME[n][0]} (${n}번째 방)`,
      en ? `1 in ${big(oneIn(n), loc)}` : `1/${big(oneIn(n), loc)}`,
      big(oneIn(n), loc),
      big(runsFor(n, 0.5), loc),
      big(runsFor(n, 0.9), loc),
      big(doors(n), loc),
    ]),
    caption: en
      ? 'Runs until the icon first appears: average 1/p, half of players by ln 2 / p, 90% by ln 10 / p (p = the one-run odds). Doors: every door opened on the way, failed runs included, 3 × (1.5ⁿ − 1).'
      : '아이콘이 처음 나올 때까지의 판 수: 평균 1/p, 절반은 ln 2 / p, 90%는 ln 10 / p 판 안에 얻어요(p = 한 판 확률). 여는 문은 실패한 판까지 모두 센 수로 3 × (1.5ⁿ − 1)이에요.',
  };
}

function windowChart(loc: Loc) {
  const en = loc === 'en';
  return (
    <GroupedBars
      title={en ? 'Chance of having each icon after m runs' : 'm판 했을 때 아이콘을 얻었을 확률'}
      rows={WINDOWS.map((m) => ({ label: en ? `${m.toLocaleString('en-US')} runs` : `${m.toLocaleString('en-US')}판`, values: ICONS.map((n) => within(n, m)) }))}
      series={ICONS.map((n, i) => ({ label: en ? `room ${n}` : `${n}번째 방`, color: COLORS[i] }))}
      digits={1} max={100}
      note={en ? '1 − (1 − p)ᵐ. Only ranked runs (signed in, up to 1,000 a day) earn icons.' : '1 − (1 − p)ᵐ. 아이콘은 랭킹에 오르는 판(로그인, 하루 1,000판까지)에서만 나와요.'}
    />
  );
}

const article: GTArticle = {
  slug: 'three-doors-lucky-icons',
  category: 'luck',
  updated: '2026-12-19',
  games: ['threeDoors'],
  related: ['three-doors-odds', 'what-is-luck', 'monty-hall-problem', 'russian-roulette-odds'],
  ko: {
    meta: {
      title: '3개의 문 행운 아이콘은 얼마나 희귀할까 — 1/7.6부터 1/3,325까지, 기하분포로 계산 | 운과 확률',
      description: '3개의 문의 행운 아이콘 4개(5·10·15·20번째 방)는 몇 판, 몇 번의 문을 열어야 나올까요. 평균 판 수, 절반·90%가 얻는 판 수, 평균 9,973번의 문, 1/3,325가 동전·주사위·포커로 얼마나 드문지, 지옥의 네잎클로버(1/243)가 평균 363판인 이유, 그리고 기하분포가 알려 주는 뽑기 확률 읽는 법.',
      keywords: ['3개의 문 아이콘', '3개의 문 행운 아이콘', '기하분포', '기하분포 예시', '뽑기 확률 계산', '확률 1% 몇 번', '연속 성공 기댓값', '1/3325 확률', '지옥의 네잎클로버'],
    },
    title: '행운 아이콘은 얼마나 희귀할까',
    lead: '1/7.6부터 1/3,325까지. 몇 판, 몇 번의 문이 필요한지 기하분포로 계산했어요.',
    intro: [
      '[3개의 문](/three-doors)에는 방을 깊이 통과한 사람만 받는 행운 아이콘이 4개 있어요. 5번째 방을 통과하면 「네잎클로버」, 10번째 방은 「행운의 열쇠」, 15번째 방은 「문틈의 별빛」, 20번째 방은 「무지개 행운」. 랭킹에 오르는 판에서 그 방을 통과하는 순간 받고, 한 번 받으면 계속 남아요. 정반대인 다섯 번째 아이콘도 있어요. 첫 번째 문에서 다섯 판 연속 헬을 만나면 받는 「지옥의 네잎클로버」(1/243)예요.',
      '아이콘 옆에 적힌 1/7.6, 1/58, 1/438, 1/3,325는 한 판에서 그 방까지 갈 확률이에요. 그런데 정말 궁금한 건 이거죠. "그래서 몇 판을 해야 받을 수 있는데?" 이 글은 그 질문에 답하면서, 생활 속 뽑기 확률을 읽는 데도 쓸 수 있는 **기하분포**를 소개해요.',
    ],
    summary: '행운 아이콘 4개(5·10·15·20번째 방)를 얻으려면 평균 몇 판, 몇 번의 문이 필요한지. 절반과 90%가 얻는 판 수, 1/3,325의 희귀함, 지옥의 네잎클로버의 연속 확률, 기하분포로 뽑기 확률 읽기.',
    sections: [
      {
        id: 'icons', title: '네 개의 아이콘과 한 판 확률',
        blocks: [
          { type: 'figure', node: <TdIconRow en={false} />, caption: '방이 깊을수록 바둑알이 화려해져요. 20번째 방의 「무지개 행운」만 빛이 움직여요.' },
          { type: 'p', text: '한 판에서 n번째 방을 통과할 확률은 (2/3)ⁿ이에요([확률표](/game-theory/three-doors-odds) 참고). 5번째 방은 1/7.6이라 몇 판이면 금방 오지만, 20번째 방은 1/3,325예요. 방 5개 차이가 확률로는 7.6배씩, 네 단계 사이에 400배 넘게 벌어져요.' },
          { type: 'callout', tone: 'note', title: '모으기는 사실 "20번째 방 한 번"이에요', text: '20번째 방을 통과한 판은 그 길에 5·10·15번째 방도 지나가요. 그래서 네 개를 다 모으는 데 필요한 건 20번째 방을 **한 번** 통과하는 판 하나예요. 여러 개를 따로 모으는 수집처럼 보이지만, 가장 희귀한 하나가 전부를 정해요. 다섯 번째 「지옥의 네잎클로버」만은 따로예요. 정반대의 운이라 같은 판에서는 절대 함께 오지 않아요.' },
        ],
      },
      {
        id: 'runs', title: '몇 판이면 받을까: 평균, 절반, 90%',
        lead: '확률이 p인 일이 처음 일어날 때까지의 판 수는 기하분포를 따라요.',
        blocks: [
          iconTable('ko'),
          { type: 'p', text: '「무지개 행운」의 한 판 확률은 1/3,325예요. 매 판이 독립이라 처음 받을 때까지의 판 수는 평균 **3,325판**이에요. 그런데 평균과 "보통"은 또 달라요. 절반의 사람은 **2,305판** 안에 받고, 90%가 받으려면 **7,656판**이 필요해요. 운이 없는 10%는 그보다 오래 걸려요.' },
          { type: 'p', text: '이 세 숫자는 확률이 작은 일이라면 언제나 같은 비율이에요. 처음 일어날 때까지 **평균 1/p판, 절반은 0.69/p판, 90%는 2.3/p판**. 그래서 평균만 보고 "3,325판쯤 하면 받겠지"라고 계획하면, 셋 중 하나 이상은 그때까지 받지 못해요(정확히 36.8%).' },
          { type: 'figure', node: windowChart('ko') },
          { type: 'p', text: '1,000판을 하면 「문틈의 별빛」(15번째 방)은 90%의 확률로 이미 손에 있지만, 「무지개 행운」은 26%예요. 3,000판이면 59%, 1만 판이면 95%까지 올라가요.' },
        ],
      },
      {
        id: 'still-3325', title: '3,000판을 했는데 아직이라면?',
        blocks: [
          { type: 'p', text: '3,000판을 했는데 「무지개 행운」이 없다고 해 봐요. "이제 곧 나오겠지"라는 생각이 들죠. 하지만 앞으로 필요한 판 수의 평균은 **여전히 3,325판**이에요. 기하분포의 무기억성 때문이에요. 지난 3,000판은 서버가 기억하지 않고, 다음 판의 확률은 처음과 똑같은 1/3,325예요.' },
          { type: 'p', text: '이건 [도박사의 오류](/game-theory/what-is-luck)를 숫자로 쓴 거예요. 오래 기다렸다고 확률이 올라가지 않아요. 다만 기다린 3,000판은 헛되지 않았어요. 그 판들 중 어디서든 나올 수 있었고, 그동안 다른 세 아이콘은 거의 확실히 모였을 테니까요.' },
        ],
      },
      {
        id: 'doors', title: '평균 9,973번의 문',
        lead: '판 수 말고, 문을 몇 번 열어야 하는지도 계산할 수 있어요.',
        blocks: [
          { type: 'p', text: '20개 방을 연속으로 통과하는 판이 처음 나올 때까지, 실패한 판까지 포함해 평균 몇 번 문을 열까요? n개 방을 연속으로 통과하기까지 여는 문의 평균을 Dₙ이라고 해요. 먼저 n−1개를 연속으로 통과한 상태를 만들고(Dₙ₋₁번), 문을 하나 더 열어요(1번). 2/3 확률로 성공해서 끝나고, 1/3 확률로 헬을 만나 처음부터 다시 Dₙ번이 필요해요.' },
          { type: 'callout', tone: 'tip', title: '여는 문의 평균', text: 'Dₙ = Dₙ₋₁ + 1 + (1/3)·Dₙ → Dₙ = 1.5 × (Dₙ₋₁ + 1), D₀ = 0. 풀면 **Dₙ = 3 × (1.5ⁿ − 1)**. 20개 방이면 3 × (3,325.26 − 1) ≈ **9,973번**이에요.' },
          { type: 'p', text: '검산도 해 볼 수 있어요. 한 판은 평균 2개 방을 통과하고 헬 문 하나를 여니까, 한 판에 여는 문은 평균 3번이에요. 3,325판 × 3번 = 9,976번으로 거의 같아요. 작은 차이는 마지막 판이 헬을 만나기 전에, 20번째 방을 통과하는 순간 끝난다고 셌기 때문이에요.' },
          { type: 'p', text: '네 아이콘으로 보면 「네잎클로버」는 평균 20번, 「행운의 열쇠」는 170번, 「문틈의 별빛」은 1,311번, 「무지개 행운」은 9,973번의 문이에요.' },
        ],
      },
      {
        id: 'how-rare', title: '1/3,325는 얼마나 드물까',
        blocks: [
          { type: 'list', items: [
            '**동전**: 앞면 11번 연속은 1/2,048, 12번 연속은 1/4,096이에요. 「무지개 행운」은 그 사이, 11번보다 드물고 12번보다는 흔해요.',
            '**주사위**: 6이 네 번 연속 나오는 1/1,296보다 2.6배 드물어요.',
            '**포커**: 처음 받은 5장이 포카드일 확률 1/4,165보다는 조금 흔해요. 풀하우스(1/694)보다는 4.8배 드물어요.',
            '**로또**: 4등(4개 일치, 1/733)보다 4.5배 드물고, 3등(1/35,724)보다는 10.7배 흔해요.',
            '**사람으로**: 1만 명이 한 판씩 하면 20번째 방을 통과하는 사람은 평균 3명이에요.',
          ] },
          { type: 'h3', text: '그 너머: 25, 30, 40번째 방' },
          { type: 'p', text: '아이콘은 20번째 방까지지만 방은 계속 이어져요. 25번째 방은 1/25,251, 30번째 방은 1/191,751, 40번째 방은 1/1,106만이에요. 하루 1,000판씩 하면 30번째 방은 평균 192일에 한 번이고, 1년(36만 5,000판) 안에 한 번이라도 통과할 확률은 85%예요. 40번째 방은 같은 속도로 평균 30년이 걸려요.' },
        ],
      },
      {
        id: 'hell-clover', title: '다섯 번째 아이콘: 지옥의 네잎클로버',
        lead: '깊이 들어간 운이 아니라, 첫 문에서 계속 떨어진 운에 주는 아이콘이에요.',
        blocks: [
          { type: 'figure', node: <TdCurseCard en={false} />, caption: '헬 바둑알이 직접 아이콘이 됐어요. 뒤에서 불꽃이 일렁여요.' },
          { type: 'p', text: '「지옥의 네잎클로버」는 **첫 번째 문에서 헬 바둑알을 다섯 판 연속** 만나면 받아요. 한 판이 첫 문에서 끝날 확률은 1/3이고 판끼리는 독립이라, 다섯 판 연속은 (1/3)⁵ = **1/243**이에요. 랭킹에 오르는 판만 세고, 첫 문 앞에서 그만둔 판은 세지도 끊지도 않아요. 문을 하나라도 통과한 판이 나오면 연속은 0으로 돌아가요.' },
          { type: 'callout', tone: 'tip', title: '다섯 번 통과와 다섯 번 탈락: 정확히 32배', text: '「네잎클로버」(5번째 방)는 한 판 안에서 문 5개를 연속으로 통과하는 일이라 (2/3)⁵ = 32/243 ≈ 1/7.6이에요. 「지옥의 네잎클로버」는 다섯 판 연속 첫 문에서 떨어지는 일이라 (1/3)⁵ = 1/243이에요. 같은 "다섯 번 연속"이지만 한 번의 확률이 2/3와 1/3로 2배 차이라서, 다섯 번이면 2⁵ = **32배**로 벌어져요.' },
          { type: 'h3', text: '평균 243판이 아니라 363판' },
          { type: 'p', text: '다섯 판씩 묶으면 1/243이니 평균 243판이면 될 것 같죠. 실제 평균은 **363판**이에요. 연속은 중간에 끊기면 처음부터 다시 쌓아야 하기 때문이에요. 위에서 문을 센 방법 그대로, 한 번의 확률이 q인 일이 k번 연속으로 처음 나올 때까지의 평균은 (1 − qᵏ) / ((1 − q)·qᵏ)이에요. q = 1/3, k = 5를 넣으면 (242/243) × 243 × 1.5 = 363판이에요. 같은 식에 q = 2/3를 넣으면 앞의 3 × (1.5ⁿ − 1)이 나와요. 방을 연속으로 통과하는 일과 첫 문에서 연속으로 떨어지는 일은 같은 수학이에요.' },
          { type: 'list', items: [
            '**절반이 받는 판 수**: 253판',
            '**90%가 받는 판 수**: 831판',
            '**1,000판 안에 받을 확률**: 93.8% (같은 1,000판에서 「무지개 행운」은 26%)',
          ] },
          { type: 'p', text: '판 수로 보면 「문틈의 별빛」(평균 438판)보다 조금 빨리 오고, 「무지개 행운」(3,325판)보다는 9배 빨리 와요. 한 번에 일어날 확률 1/243만 보면 동전 앞면 8번 연속(1/256)과 비슷한 희귀함이에요.' },
          { type: 'p', text: '결과 화면은 지금 몇 연속인지 보여 줘요. 4연속이라면 다음 판에서 받을 확률은 얼마일까요? 정확히 **1/3**이에요. 앞의 네 판은 다음 판의 첫 문에 아무 영향이 없어요. 그래서 4연속까지 간 사람 셋 중 둘은 아이콘 바로 앞에서 다시 0이 돼요. 이름 그대로, 악운도 운이에요.' },
        ],
      },
      {
        id: 'lessons', title: '기하분포로 뽑기 확률 읽기',
        lead: '3개의 문의 아이콘에서 배운 계산은 확률이 정해진 모든 "될 때까지 하기"에 그대로 쓸 수 있어요.',
        blocks: [
          { type: 'p', text: '확률이 1%인 뽑기를 생각해 봐요. 매번 독립이라면 처음 나올 때까지 평균 100번이지만, 절반의 사람은 69번 안에 뽑고, 90%가 뽑으려면 230번이 필요해요. 100번을 해도 못 뽑을 확률은 (0.99)¹⁰⁰ ≈ 36.6%예요. 평균만 믿으면 셋 중 하나는 실망하게 돼요.' },
          { type: 'list', items: [
            '**평균 1/p**: 계획을 세울 때 쓰는 숫자예요. 하지만 절반 넘는 사람은 이보다 일찍 끝나고, 나머지는 꽤 늦게 끝나요.',
            '**절반 0.69/p, 90% 2.3/p**: "나는 운이 없나?"를 판단할 때 쓰는 숫자예요. 90% 지점을 넘겼다면 운이 나쁜 10%에 든 거예요.',
            '**무기억성**: 오래 기다렸다고 다음 번 확률이 오르지 않아요. 확률을 올려 주는 장치(천장)가 따로 없다면요.',
          ] },
          { type: 'p', text: '3개의 문에는 천장이 없어요. 오직 2/3만 있어요. 그래서 1/3,325의 「무지개 행운」은 정말로 3,325판에 한 번 오는 운이고, 그 바둑알을 프로필에 단 사람은 정말로 그만큼 운이 좋았던 거예요.' },
          { type: 'figure', node: <TdChallenge en={false} line="네잎클로버는 평균 7.6판. 오늘 첫 아이콘을 받아 볼까요?" /> },
        ],
      },
    ],
    refs: [
      { title: 'William Feller, An Introduction to Probability Theory and Its Applications, Vol. 1, 3rd ed., Wiley, 1968 (기하분포, 연속 성공까지의 대기 시간)' },
      { title: 'Sheldon M. Ross, A First Course in Probability, Pearson (기하분포와 무기억성)' },
    ],
  },
  en: {
    meta: {
      title: 'How rare are the Three Doors lucky icons? From 1 in 7.6 to 1 in 3,325, worked out with the geometric distribution | Luck and probability',
      description: 'How many runs, and how many doors, does each of the four Three Doors lucky icons (rooms 5, 10, 15, 20) take? The average, the half-way and 90% marks, 9,973 doors on average, how rare 1 in 3,325 is next to coins, dice and poker, why the Hell Clover (1 in 243) takes 363 runs on average, and what the geometric distribution teaches about any keep-trying odds.',
      keywords: ['Three Doors icons', 'Three Doors lucky icons', 'geometric distribution', 'geometric distribution example', 'how many tries for 1 percent', 'expected trials until success', 'expected time to n consecutive successes', '1 in 3325 odds', 'Three Doors Hell Clover'],
    },
    title: 'How rare are the lucky icons?',
    lead: 'From 1 in 7.6 to 1 in 3,325: how many runs and how many doors each takes, by the geometric distribution.',
    intro: [
      '[Three Doors](/three-doors) has four lucky icons for players who go deep: Four-Leaf Clover for getting through room 5, Lucky Key for room 10, Starlight Through the Door for room 15 and Rainbow Luck for room 20. You earn one the moment a ranked run gets through that room, and it stays yours. There is also a fifth icon for the opposite luck: the Hell Clover (1 in 243), for meeting hell behind the very first door five runs in a row.',
      'The 1 in 7.6, 1 in 58, 1 in 438 and 1 in 3,325 next to them are the odds of reaching that room in a single run. But the question everyone really has is: "So how many runs will it take?" This article answers it, and along the way introduces the **geometric distribution**, which works for any keep-trying odds in everyday life.',
    ],
    summary: 'How many runs and doors each of the four lucky icons (rooms 5, 10, 15, 20) takes: averages, half-way and 90% marks, how rare 1 in 3,325 is, the streak odds of the Hell Clover, and reading keep-trying odds with the geometric distribution.',
    sections: [
      {
        id: 'icons', title: 'Four icons and their one-run odds',
        blocks: [
          { type: 'figure', node: <TdIconRow en />, caption: 'The deeper the room, the finer the stone. Only room 20’s Rainbow Luck has moving light.' },
          { type: 'p', text: 'The chance of getting through room n in one run is (2/3)ⁿ (see [the odds table](/game-theory/three-doors-odds)). Room 5 is 1 in 7.6, so it comes along within a few runs; room 20 is 1 in 3,325. Each five rooms is 7.6 times rarer, and across the four steps the odds spread more than 400-fold.' },
          { type: 'callout', tone: 'note', title: 'Collecting them all is really "room 20, once"', text: 'A run through room 20 passes rooms 5, 10 and 15 on the way. So the whole set takes exactly **one** run that gets through room 20. It looks like collecting four things separately, but the rarest one decides everything. The fifth, the Hell Clover, stands apart: it is the opposite luck, so it can never come in the same run.' },
        ],
      },
      {
        id: 'runs', title: 'How many runs: the average, half, and 90%',
        lead: 'The number of tries until something with probability p first happens follows the geometric distribution.',
        blocks: [
          iconTable('en'),
          { type: 'p', text: 'Rainbow Luck has one-run odds of 1 in 3,325. Since every run is independent, the number of runs until you first get it averages **3,325**. But average and typical differ again. Half of players get it within **2,305 runs**, and it takes **7,656 runs** for 90% to have it. The unlucky 10% wait longer still.' },
          { type: 'p', text: 'For any small probability, those three numbers keep the same proportions: until the first success, **1/p tries on average, 0.69/p for half, 2.3/p for 90%**. So if you plan on "about 3,325 runs" because that is the average, more than one in three of you will still be waiting (36.8%, exactly).' },
          { type: 'figure', node: windowChart('en') },
          { type: 'p', text: 'After 1,000 runs you very likely hold Starlight (room 15, 90%), but Rainbow Luck only 26% of the time. After 3,000 runs it is 59%, after 10,000 runs 95%.' },
        ],
      },
      {
        id: 'still-3325', title: 'Three thousand runs and still nothing?',
        blocks: [
          { type: 'p', text: 'Say you have played 3,000 runs without Rainbow Luck. "It must be close now," you think. But the average number of runs still ahead is **still 3,325**. That is the memorylessness of the geometric distribution: the server does not remember your 3,000 runs, and the next run has the same 1 in 3,325 as the first.' },
          { type: 'p', text: 'This is [the gambler’s fallacy](/game-theory/what-is-luck) written as a number. Waiting longer does not raise the odds. Still, those 3,000 runs were not wasted: it could have come in any of them, and along the way the other three icons almost certainly arrived.' },
        ],
      },
      {
        id: 'doors', title: '9,973 doors on average',
        lead: 'Besides runs, you can count how many doors you will open.',
        blocks: [
          { type: 'p', text: 'Until the first run that gets through 20 rooms in a row, how many doors do you open on average, failed runs included? Call the average for n rooms in a row Dₙ. First you build a streak of n−1 rooms (Dₙ₋₁ doors), then open one more door (1). With probability 2/3 that finishes it; with 1/3 you meet hell and need Dₙ more from scratch.' },
          { type: 'callout', tone: 'tip', title: 'Average number of doors', text: 'Dₙ = Dₙ₋₁ + 1 + (1/3)·Dₙ → Dₙ = 1.5 × (Dₙ₋₁ + 1), with D₀ = 0. Solved: **Dₙ = 3 × (1.5ⁿ − 1)**. For 20 rooms that is 3 × (3,325.26 − 1) ≈ **9,973 doors**.' },
          { type: 'p', text: 'You can check it another way. A run passes 2 rooms on average and then opens one hell door, so a run opens 3 doors on average. 3,325 runs × 3 doors = 9,976, almost the same. The small gap is because we stop counting the last run the moment it gets through room 20, before any hell door.' },
          { type: 'p', text: 'Across the four icons: Four-Leaf Clover takes 20 doors on average, Lucky Key 170, Starlight 1,311 and Rainbow Luck 9,973.' },
        ],
      },
      {
        id: 'how-rare', title: 'How rare is 1 in 3,325?',
        blocks: [
          { type: 'list', items: [
            '**Coins**: 11 heads in a row is 1 in 2,048 and 12 is 1 in 4,096. Rainbow Luck falls between: rarer than 11, more common than 12.',
            '**Dice**: 2.6 times rarer than four sixes in a row (1 in 1,296).',
            '**Poker**: slightly more common than four of a kind in your first five cards (1 in 4,165), and 4.8 times rarer than a full house (1 in 694).',
            '**Korean Lotto**: 4.5 times rarer than the 4th prize (1 in 733), and 10.7 times more common than the 3rd prize (1 in 35,724).',
            '**In people**: if 10,000 people play one run each, about 3 get through room 20.',
          ] },
          { type: 'h3', text: 'Beyond: rooms 25, 30 and 40' },
          { type: 'p', text: 'The icons stop at room 20, but the rooms do not. Room 25 is 1 in 25,251, room 30 is 1 in 191,751 and room 40 is 1 in 11.06 million. At 1,000 runs a day, room 30 comes once every 192 days on average, and the chance of getting through it at least once in a year (365,000 runs) is 85%. At the same pace, room 40 takes 30 years on average.' },
        ],
      },
      {
        id: 'hell-clover', title: 'The fifth icon: the Hell Clover',
        lead: 'Not for going deep, but for falling at the first door again and again.',
        blocks: [
          { type: 'figure', node: <TdCurseCard en />, caption: 'The hell stone itself became the icon, with flames flickering behind it.' },
          { type: 'p', text: 'The Hell Clover is yours when you meet the hell stone **behind the very first door five runs in a row**. A run ends at the first door with probability 1/3, and runs are independent, so five in a row is (1/3)⁵ = **1 in 243**. Only ranked runs count; a run you leave at the first door neither counts nor breaks the streak, and any run that gets through a door resets it to zero.' },
          { type: 'callout', tone: 'tip', title: 'Five passes against five falls: exactly 32 times', text: 'Four-Leaf Clover (room 5) means getting through five doors in a row within one run: (2/3)⁵ = 32/243, about 1 in 7.6. The Hell Clover means falling at the first door five runs in a row: (1/3)⁵ = 1/243. Both are "five in a row", but one step is 2/3 against 1/3, twice as likely, so over five steps the gap is 2⁵ = **32 times**.' },
          { type: 'h3', text: '363 runs on average, not 243' },
          { type: 'p', text: 'A block of five runs comes up all-hell 1 time in 243, so you might expect 243 runs on average. The real average is **363 runs**, because a broken streak has to be built again from scratch. By the same reasoning we used to count doors, the average wait for k successes in a row, each with probability q, is (1 − qᵏ) / ((1 − q)·qᵏ). With q = 1/3 and k = 5 that is (242/243) × 243 × 1.5 = 363 runs. Put q = 2/3 into the same formula and out comes 3 × (1.5ⁿ − 1) from above: passing rooms in a row and falling at the first door in a row are the same mathematics.' },
          { type: 'list', items: [
            '**Half of players by**: 253 runs',
            '**90% by**: 831 runs',
            '**Chance within 1,000 runs**: 93.8% (Rainbow Luck in the same 1,000 runs: 26%)',
          ] },
          { type: 'p', text: 'Counted in runs, it comes a little sooner than Starlight (438 on average) and nine times sooner than Rainbow Luck (3,325). Its one-shot odds of 1 in 243 are about as rare as eight heads in a row (1 in 256).' },
          { type: 'p', text: 'The result screen shows your current streak. At four in a row, what is the chance the next run earns it? Exactly **1 in 3**. The four runs behind you have no effect on the next first door. So two in three players who reach four in a row drop back to zero one step short. As the icon says, bad luck is luck too.' },
        ],
      },
      {
        id: 'lessons', title: 'Reading keep-trying odds with the geometric distribution',
        lead: 'What the icons teach applies to any "keep going until it happens" with fixed odds.',
        blocks: [
          { type: 'p', text: 'Picture a draw with a 1% chance. If every draw is independent, the first win takes 100 draws on average, but half of people win within 69 and it takes 230 for 90%. The chance of 100 draws without a win is (0.99)¹⁰⁰ ≈ 36.6%. Trust the average alone and one in three will be disappointed.' },
          { type: 'list', items: [
            '**Average, 1/p**: the number to plan with. But more than half finish sooner, and the rest finish quite a bit later.',
            '**Half at 0.69/p, 90% at 2.3/p**: the numbers for "am I unlucky?". Past the 90% mark, you are in the unlucky 10%.',
            '**Memorylessness**: waiting does not raise the next chance, unless there is a separate guarantee (a pity counter) built in.',
          ] },
          { type: 'p', text: 'Three Doors has no pity counter, only 2/3. So the 1 in 3,325 of Rainbow Luck really is luck that comes once in 3,325 runs, and whoever wears that stone on their profile really was that lucky.' },
          { type: 'figure', node: <TdChallenge en line="Four-Leaf Clover takes 7.6 runs on average. Get your first icon today?" /> },
        ],
      },
    ],
    refs: [
      { title: 'William Feller, An Introduction to Probability Theory and Its Applications, Vol. 1, 3rd ed., Wiley, 1968 (the geometric distribution, waiting times for runs of successes)' },
      { title: 'Sheldon M. Ross, A First Course in Probability, Pearson (the geometric distribution and memorylessness)' },
    ],
  },
};

export default article;
