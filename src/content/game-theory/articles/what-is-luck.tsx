// 운과 확률 3: a column on luck, with 3개의 문 as the laboratory. Every figure is exact and computed here or in
// TdRunSim: the geometric distribution of rooms passed (mean 2, variance 6), memorylessness, the dilution of an
// early streak, streak frequencies in 100 runs, and the distribution of the best of m runs: P(best < k) = (1 − (2/3)^k)^m.
// Research cited: Tversky & Kahneman 1971; Gilovich, Vallone & Tversky 1985; Miller & Sanjurjo 2018.
import type { GTArticle, GTBlock } from '../types';
import { GTBarChart } from '@/components/game-theory/GTCharts';
import { Titled } from '@/components/game-theory/GTSolvedCharts';
import { TdChallenge } from '@/components/game-theory/ThreeDoorsFigures';
import { TdRunSim } from '@/components/game-theory/ThreeDoorsLab';

type Loc = 'ko' | 'en';
const Q = 2 / 3;
/** P(a run passes exactly k rooms), in %; the last bin is k or more. */
const PMF = Array.from({ length: 11 }, (_, k) => 100 * (k === 10 ? Math.pow(Q, 10) : Math.pow(Q, k) / 3));
const RUNS = [1, 3, 10, 30, 100, 300, 1000, 3000, 10000];
const below = (k: number, m: number) => Math.pow(1 - Math.pow(Q, k), m); // P(best of m runs < k)
const median = (m: number) => { let k = 0; while (below(k + 1, m) < 0.5) k++; return k; };
const meanBest = (m: number) => { let e = 0; for (let k = 1; k < 400; k++) e += 1 - below(k, m); return e; };
const atLeast = (k: number, m: number) => 100 * (1 - below(k, m));
const pc = (v: number) => (v > 99.95 ? '≈100%' : v >= 10 ? `${v.toFixed(0)}%` : v >= 1 ? `${v.toFixed(1)}%` : `${v.toFixed(2)}%`);

function pmfChart(loc: Loc) {
  const en = loc === 'en';
  return (
    <Titled title={en ? 'Rooms passed in one run' : '한 판에 통과하는 방 수'} note={en ? 'Exact: P(k rooms) = (2/3)ᵏ × 1/3. The last bar is 10 rooms or more.' : '정확한 값: P(k개) = (2/3)ᵏ × 1/3. 마지막 막대는 10개 이상이에요.'}>
      <GTBarChart categories={PMF.map((_, k) => (k === 10 ? '10+' : String(k)))} series={[{ name: en ? 'share of runs' : '판의 비율', values: PMF }]} label={en ? 'Distribution of rooms passed' : '통과한 방 수의 분포'} decimals={1} />
    </Titled>
  );
}

function recordsTable(loc: Loc): GTBlock {
  const en = loc === 'en';
  return {
    type: 'table',
    head: en ? ['Runs played', 'Typical best (median)', 'Average best', 'Best ≥ 10', 'Best ≥ 15', 'Best ≥ 20'] : ['판 수', '최고 기록 중앙값', '최고 기록 평균', '10개 이상', '15개 이상', '20개 이상'],
    rows: RUNS.map((m) => [m.toLocaleString('en-US'), String(median(m)), meanBest(m).toFixed(1), pc(atLeast(10, m)), pc(atLeast(15, m)), pc(atLeast(20, m))]),
    caption: en
      ? 'The best of m independent runs: P(best < k) = (1 − (2/3)ᵏ)ᵐ. "Best ≥ 10" is the chance that at least one of the m runs gets through 10 rooms.'
      : 'm판 중 최고 기록: P(최고 < k) = (1 − (2/3)ᵏ)ᵐ. "10개 이상"은 m판 중 한 판이라도 10개 방을 통과할 확률이에요.',
  };
}

const article: GTArticle = {
  slug: 'what-is-luck',
  category: 'luck',
  updated: '2026-12-18',
  games: ['threeDoors'],
  related: ['three-doors-odds', 'monty-hall-problem', 'three-doors-lucky-icons', 'tournament-incentives'],
  ko: {
    meta: {
      title: '운이 좋다는 건 무엇일까 — 기댓값 2, 도박사의 오류, 핫핸드, 판 수와 최고 기록 | 운과 확률',
      description: '순수한 운 게임 3개의 문으로 운을 숫자로 봐요. 한 판 평균은 2개의 방, 대부분의 판은 평균보다 못한 이유, "이번엔 잘 될 차례"가 틀린 이유(도박사의 오류), 핫핸드 논쟁, 100판·1,000판 하면 최고 기록이 얼마나 오르는지 표로 계산했어요.',
      keywords: ['운이 좋다는 것', '도박사의 오류', '핫핸드', '핫핸드 오류', '기댓값', '기하분포', '무기억성', '평균 회귀', '연속 성공 확률', '운 테스트'],
    },
    title: '운이 좋다는 건 무엇일까',
    lead: '3개의 문으로 본 연속, 기댓값, 그리고 "이번엔 될 차례"라는 착각.',
    intro: [
      '"오늘 운이 좋다"는 말을 우리는 자주 해요. 그런데 운이 좋다는 건 정확히 무슨 뜻일까요? 운은 쌓이는 걸까요, 돌아오는 걸까요, 아니면 그냥 지나간 일을 부르는 이름일까요?',
      '이 질문을 따져 보기에 [3개의 문](/three-doors)만큼 좋은 실험실은 없어요. 실력도, 전략도, 상대도 없이 오직 운만 있는 게임이니까요. 방마다 2/3의 확률로 통과하고, 헬 문은 고르는 순간 새로 뽑혀요. 이 단순한 규칙에서 출발해 평균, 연속, 착각, 기록을 차례로 계산해 봐요.',
    ],
    summary: '3개의 문으로 운을 숫자로 읽어요. 평균 2개의 방, 무기억성, 도박사의 오류, 핫핸드, 판 수에 따라 오르는 최고 기록까지.',
    sections: [
      {
        id: 'average', title: '한 판의 평균은 정확히 2개의 방',
        blocks: [
          { type: 'p', text: '한 판에서 통과하는 방의 수를 N이라고 해요. 첫 방에서 바로 끝날 확률(N = 0)은 1/3, 정확히 1개를 통과하고 끝날 확률은 2/3 × 1/3 = 2/9예요. 일반적으로 **P(N = k) = (2/3)ᵏ × 1/3**. 확률론에서는 이런 모양을 **기하분포**라고 불러요.' },
          { type: 'figure', node: pmfChart('ko') },
          { type: 'p', text: '평균은 얼마일까요? 가장 짧은 계산은 이래요. 첫 문에서 1/3 확률로 0개로 끝나고, 2/3 확률로 방 1개를 통과한 뒤 **처음과 똑같은 상황**을 다시 만나요. 그러니 평균을 E라고 하면 E = 2/3 × (1 + E)이고, 풀면 **E = 2**예요. 한 판에 평균 2개의 방을 통과해요.' },
          { type: 'p', text: '그런데 평균이 "보통"을 뜻하지는 않아요. 가장 흔한 결과는 0개(33.3%)이고, 절반을 가르는 값(중앙값)은 1개예요. 평균인 2개보다 많이 가는 판, 즉 3개 이상은 29.6%뿐이에요. **대부분의 판(55.6%)은 평균보다 못해요.** 가끔 나오는 긴 판이 평균을 끌어올리기 때문이에요. 표준편차는 √6 ≈ 2.45로 평균보다도 커요. 그만큼 한 판의 결과는 들쭉날쭉해요.' },
          { type: 'callout', tone: 'note', title: '평균보다 못한 판이 더 많은 게임', text: '"평균만 해도 잘한 것"이라는 말이 3개의 문에서는 진짜예요. 3개 이상이면 열 판 중 세 판만 오는 곳이고, 5개 이상이면 상위 13%예요.' },
        ],
      },
      {
        id: 'memoryless', title: '몇 번째 방에 서 있든, 앞으로는 평균 2개',
        blocks: [
          { type: 'p', text: '기하분포에는 특별한 성질이 있어요. 이미 10개 방을 통과한 사람도, 지금 막 시작한 사람도 **앞으로 통과할 방의 평균은 똑같이 2개**예요. 지나온 방이 앞으로의 방에 아무 흔적도 남기지 않기 때문이에요. 이것을 **무기억성**이라고 해요.' },
          { type: 'p', text: '이 성질에서 3개의 문만의 결론이 나와요. 3개의 문에서는 헬 바둑알을 만나도 그때까지 통과한 방 수가 그대로 기록이 돼요. 그러니 **멈춰서 얻는 건 없어요.** 다음 문을 열면 기록이 하나 늘거나, 지금 기록으로 끝나거나 둘 중 하나예요. 판돈을 걸고 "언제 멈출까"를 고민하는 게임(이른바 push your luck)과 달리, 3개의 문에서는 끝까지 여는 것이 언제나 손해가 없는 선택이에요.' },
          { type: 'callout', tone: 'tip', title: '"여기까지 왔는데 아깝다"는 착각', text: '16번째 방의 문 앞에서 손이 떨리는 건 자연스러워요. 하지만 그 문을 열지 않아도 지금까지의 15라는 기록은 지켜지고, 열어도 15는 지켜져요. 떨리는 건 확률이 아니라 마음이에요.' },
        ],
      },
      {
        id: 'gamblers-fallacy', title: '도박사의 오류: "이번엔 잘 될 차례"',
        blocks: [
          { type: 'p', text: '첫 방에서 세 판 연속으로 떨어졌다고 해 봐요. "이렇게 운이 없었으니 이제 좋은 판이 올 차례"라는 생각이 들기 쉬워요. 반대로 "같은 자리에서 헬이 세 번 나왔으니 이번엔 다른 문"이라고 생각할 수도 있어요. 둘 다 틀렸어요. 헬 문은 문을 고르는 순간 새로 뽑히고, 서버는 지난 판을 기억하지 않아요. 네 번째 판도 첫 방 통과 확률은 2/3, 평균은 2개의 방이에요.' },
          { type: 'p', text: '이런 착각을 **도박사의 오류**라고 해요. 트버스키와 카너먼은 1971년 논문에서 사람들이 적은 횟수의 결과에도 큰 수의 법칙이 통하리라 기대한다는 걸 보여 주고, 이를 "작은 수의 법칙"이라고 꼬집었어요. 짧은 구간에서도 결과가 고르게 섞여야 한다고 느끼니까, 한쪽으로 쏠리면 곧 반대쪽이 나올 거라고 믿게 되는 거예요.' },
          { type: 'h3', text: '큰 수의 법칙은 갚아 주지 않고, 묽게 만들어요' },
          { type: 'p', text: '판을 많이 하면 평균이 2에 가까워지는 건 맞아요. 하지만 그건 나쁜 판을 좋은 판이 **갚아 줘서**가 아니에요. 0, 0, 0으로 시작한 뒤 100판을 더 하면 그 100판의 평균은 여전히 2이고, 전체 103판의 평균 기댓값은 200 ÷ 103 ≈ 1.94예요. 처음의 손해는 되돌려지지 않고, 판이 쌓일수록 **희석**될 뿐이에요.' },
          { type: 'figure', node: <TdRunSim en={false} />, caption: '버튼을 누르면 브라우저가 3개의 문 규칙(방마다 2/3)으로 100판을 대신 해요. 긴 판 바로 다음 판의 평균을 보면, 잘된 판 뒤에도 못된 판 뒤에도 앞날은 똑같다는 걸 확인할 수 있어요.' },
          { type: 'p', text: '"첫 방 탈락 연속"도 눈여겨보세요. 100판을 하면 첫 방에서 **세 판 연속** 떨어지는 구간이 한 번이라도 나올 확률이 93%, 네 판 연속은 57%, 다섯 판 연속도 24%예요. 운이 나쁜 구간은 이상한 일이 아니라 거의 반드시 오는 일이에요. 그 다섯 판 연속에는 아이콘도 있어요. 「[지옥의 네잎클로버](/game-theory/three-doors-lucky-icons)」예요.' },
        ],
      },
      {
        id: 'hot-hand', title: '핫핸드: "오늘은 손이 뜨겁다"',
        blocks: [
          { type: 'p', text: '도박사의 오류와 반대 방향의 믿음도 있어요. 잘 되는 날은 계속 잘 된다는 **핫핸드**예요. 1985년 길로비치, 발론, 트버스키는 농구 슛 기록을 분석해 "연속 성공은 우연으로 예상되는 정도를 넘지 않는다"고 결론 내렸고, 핫핸드는 오랫동안 대표적인 인지 착각으로 꼽혔어요.' },
          { type: 'p', text: '그런데 2018년 밀러와 산후르호가 이 분석에 숨은 함정을 찾아냈어요. 길이가 정해진 기록 안에서 "성공 바로 다음"의 성공률을 세면, 진짜 동전이라도 그 값이 1/2보다 **낮게** 나와요. 예를 들어 동전을 4번 던진 기록에서 앞면 다음의 앞면 비율을 세어 평균을 내면 1/2가 아니라 약 40.5%예요. 이 편향을 바로잡으면 원래 자료에서도 약한 핫핸드가 보인다는 거예요. 사람의 슛에는 컨디션과 자신감이 있으니, 핫핸드가 실제로 있을 여지가 있어요.' },
          { type: 'p', text: '3개의 문에는 그런 여지가 없어요. 헬 문을 뽑는 건 사람이 아니라 서버의 난수이고, 난수에는 컨디션이 없어요. 그런데도 "오늘은 잘 된다"는 느낌은 똑같이 들어요. 무작위로 나온 결과에도 뭉침이 생각보다 훨씬 자주 생기기 때문이에요. 100판을 하면 8개 방 이상 가는 판이 한 번이라도 나올 확률이 98%, 12개 이상도 54%예요. 그런 판이 몇 판 사이에 몰려 나오면, 손이 뜨거운 것처럼 느껴지죠.' },
        ],
      },
      {
        id: 'records', title: '많이 하면 최고 기록은 얼마나 오를까',
        lead: '한 판의 결과는 운이지만, 최고 기록은 운과 **판 수**가 함께 만들어요.',
        blocks: [
          recordsTable('ko'),
          { type: 'p', text: '한 판만 하면 최고 기록의 중앙값은 1개 방이지만, 100판이면 12개, 1,000판이면 17개, 1만 판이면 23개예요. 규칙이 보이나요? **판 수가 1.5배가 될 때마다 최고 기록이 방 1개쯤 올라가요.** 판 수를 10배로 늘리면 약 5.7개 방이에요. 최고 기록이 k를 넘을 확률이 1 − (1 − (2/3)ᵏ)ᵐ이라서, 중앙값은 대략 log(m ÷ 0.69) ÷ log 1.5가 되기 때문이에요.' },
          { type: 'p', text: '이 표는 랭킹을 읽는 법도 알려 줘요. 1,000판을 한 사람의 최고 기록이 17이고 10판을 한 사람의 최고 기록이 6이라도, 두 사람의 "운"은 다르지 않을 수 있어요. 기록 차이의 대부분은 **문을 연 횟수**에서 나와요. 3개의 문 랭킹에는 한 사람당 하루 1,000판까지만 올라가는데, 그 안에서는 많이 연 사람이 유리하다는 걸 숨길 필요가 없어요. 그게 운 게임의 정직한 모습이니까요.' },
          { type: 'p', text: '반대로 말하면, 몇 판 하지 않았는데 높은 기록을 낸 사람이 진짜 "운이 좋은" 사람이에요. 10판 안에 15개 방을 넘을 확률은 2.3%, 20개 방은 0.3%예요.' },
        ],
      },
      {
        id: 'what-luck-is', title: '그래서, 운이 좋다는 건',
        blocks: [
          { type: 'p', text: '3개의 문에서 확인한 것들을 모아 보면 이래요.' },
          { type: 'list', items: [
            '**운은 지나간 일을 설명하는 말이에요.** 20개 방을 통과한 판은 분명 운이 좋은 판이었어요. 하지만 그 판 다음에도 첫 방 통과 확률은 2/3예요. 운은 사람에게 붙어 다니는 성질이 아니에요.',
            '**운은 돌아오지 않고, 희석돼요.** 나쁜 판이 이어졌다고 좋은 판이 빚을 갚으러 오지 않아요. 판이 쌓이면 평균에 가까워질 뿐이에요.',
            '**뭉침은 정상이에요.** 연속으로 떨어지는 구간도, 연속으로 잘 되는 구간도 무작위에서 자연스럽게 생겨요.',
            '**기회를 늘리면 희귀한 일이 일어나요.** 한 판에 1/3,325인 20개 방도 1,000판이면 26%, 3,000판이면 59%의 확률로 한 번은 와요.',
          ] },
          { type: 'p', text: '마지막 항목이 어쩌면 "운을 기른다"는 말의 가장 정직한 뜻일지도 몰라요. 확률 자체는 바꿀 수 없지만, 기회를 여러 번 만드는 건 할 수 있으니까요. 그리고 그 기회가 희귀할수록, 마침내 문이 열렸을 때 더 짜릿하죠.' },
          { type: 'p', text: '다른 문 이야기가 궁금하면 사회자가 문을 열어 주는 [몬티홀 문제](/game-theory/monty-hall-problem)를, 1/3,325가 얼마나 드문지 실감하고 싶다면 [행운 아이콘 글](/game-theory/three-doors-lucky-icons)을 읽어 보세요.' },
          { type: 'figure', node: <TdChallenge en={false} line="평균은 2개의 방. 오늘의 나는 평균보다 운이 좋을까요?" /> },
        ],
      },
    ],
    refs: [
      { title: 'Amos Tversky, Daniel Kahneman, "Belief in the law of small numbers", Psychological Bulletin 76(2):105–110, 1971' },
      { title: 'Thomas Gilovich, Robert Vallone, Amos Tversky, "The hot hand in basketball: On the misperception of random sequences", Cognitive Psychology 17(3):295–314, 1985' },
      { title: 'Joshua B. Miller, Adam Sanjurjo, "Surprised by the Hot Hand Fallacy? A Truth in the Law of Small Numbers", Econometrica 86(6):2019–2047, 2018' },
      { title: 'William Feller, An Introduction to Probability Theory and Its Applications, Vol. 1, 3rd ed., Wiley, 1968 (기하분포, 연속 성공, 최댓값의 분포)' },
    ],
  },
  en: {
    meta: {
      title: 'What does it mean to be lucky? — an average of 2, the gambler’s fallacy, the hot hand, and how records grow with runs | Luck and probability',
      description: 'Luck in numbers, using the pure luck game Three Doors: a run averages 2 rooms, most runs fall short of the average, why "I am due a good one" is wrong (the gambler’s fallacy), the hot-hand debate, and a table of how far your best record climbs over 100 or 1,000 runs.',
      keywords: ['what is luck', "gambler's fallacy", 'hot hand fallacy', 'hot hand', 'expected value', 'geometric distribution', 'memoryless property', 'regression to the mean', 'probability of streaks', 'luck test'],
    },
    title: 'What does it mean to be lucky?',
    lead: 'Streaks, averages and the feeling that you are due, seen through Three Doors.',
    intro: [
      'We say "I’m lucky today" all the time. But what does being lucky actually mean? Does luck build up, does it come back around, or is it just a name for what already happened?',
      'There is no better laboratory for the question than [Three Doors](/three-doors): no skill, no strategy, no opponent, only luck. Each room is passed with probability 2/3, and the hell door is drawn fresh at the moment you pick. Starting from that one rule, we work out averages, streaks, illusions and records in turn.',
    ],
    summary: 'Luck in numbers through Three Doors: an average of 2 rooms, memorylessness, the gambler’s fallacy, the hot hand, and how the best record grows with the number of runs.',
    sections: [
      {
        id: 'average', title: 'A run averages exactly 2 rooms',
        blocks: [
          { type: 'p', text: 'Call the number of rooms passed in a run N. Ending at the very first door (N = 0) has probability 1/3; passing exactly one room and then ending has 2/3 × 1/3 = 2/9. In general **P(N = k) = (2/3)ᵏ × 1/3**. Probability theory calls this shape the **geometric distribution**.' },
          { type: 'figure', node: pmfChart('en') },
          { type: 'p', text: 'What is the average? The shortest route: at the first door you end with 0 rooms with probability 1/3, or with probability 2/3 you pass one room and then face **exactly the same situation as at the start**. So if the average is E, then E = 2/3 × (1 + E), which gives **E = 2**. A run passes 2 rooms on average.' },
          { type: 'p', text: 'But average does not mean typical. The most common result is 0 rooms (33.3%), and the middle value (the median) is 1. Only 29.6% of runs beat the average by reaching 3 rooms or more. **Most runs (55.6%) fall short of the average**, because the occasional long run drags the mean up. The standard deviation is √6 ≈ 2.45, larger than the mean itself: one run’s result swings a lot.' },
          { type: 'callout', tone: 'note', title: 'A game where most runs are below average', text: '"Average is already good" is literally true in Three Doors. Three rooms or more happens in three runs out of ten; five or more puts you in the top 13%.' },
        ],
      },
      {
        id: 'memoryless', title: 'Wherever you stand, 2 more rooms on average',
        blocks: [
          { type: 'p', text: 'The geometric distribution has a special property. Someone already through 10 rooms and someone who has just started **have the same average ahead of them: 2 rooms.** The rooms behind you leave no trace on the rooms ahead. This is called **memorylessness**.' },
          { type: 'p', text: 'It leads to a conclusion specific to Three Doors. When you meet the hell stone, the rooms you passed still count as your record. So **stopping gains you nothing.** Opening the next door either adds one room to your record or ends the run with the record you already had. Unlike push-your-luck games, where you risk a pot and have to decide when to stop, in Three Doors carrying on is never the worse choice.' },
          { type: 'callout', tone: 'tip', title: '"It would be a shame to lose it now"', text: 'Shaky hands in front of the 16th door are natural. But your 15 is safe if you open it and safe if you do not. What is trembling is your nerve, not the odds.' },
        ],
      },
      {
        id: 'gamblers-fallacy', title: 'The gambler’s fallacy: "I’m due a good one"',
        blocks: [
          { type: 'p', text: 'Say you have gone out at the first door three runs in a row. It is easy to think "after luck that bad, a good run must be coming". Or the opposite: "the hell stone was in the same spot three times, so this time it will be elsewhere." Both are wrong. The hell door is drawn fresh the moment you pick, and the server does not remember past runs. The fourth run still passes the first door with probability 2/3 and averages 2 rooms.' },
          { type: 'p', text: 'This is the **gambler’s fallacy**. In a 1971 paper, Tversky and Kahneman showed that people expect the law of large numbers to hold even for small samples, and called the habit "the law of small numbers". Because we feel that even a short stretch should be evenly mixed, a lopsided stretch makes us expect the other side to come next.' },
          { type: 'h3', text: 'The law of large numbers does not repay; it dilutes' },
          { type: 'p', text: 'Play enough and your average does approach 2. But not because good runs **pay back** the bad ones. Start with 0, 0, 0 and play 100 more: those 100 still average 2, and the expected average over all 103 runs is 200 ÷ 103 ≈ 1.94. The early shortfall is never returned; it is just **diluted** as runs pile up.' },
          { type: 'figure', node: <TdRunSim en />, caption: 'Each press has your browser play 100 runs under the Three Doors rule (2/3 per room). Look at the average right after a long run: what comes next is the same after good runs and bad.' },
          { type: 'p', text: 'Watch the "Longest 0-streak" too. Over 100 runs, the chance of at least one stretch of **three first-door exits in a row** is 93%; four in a row, 57%; even five in a row, 24%. Bad stretches are not strange. They are almost guaranteed. Five in a row even has its own icon: [the Hell Clover](/game-theory/three-doors-lucky-icons).' },
        ],
      },
      {
        id: 'hot-hand', title: 'The hot hand: "I’m on fire today"',
        blocks: [
          { type: 'p', text: 'There is a belief that runs the other way: when things go well, they keep going well. That is the **hot hand**. In 1985 Gilovich, Vallone and Tversky analysed basketball shooting and concluded that streaks of hits were no longer than chance would produce, and the hot hand became a textbook example of a cognitive illusion.' },
          { type: 'p', text: 'Then in 2018 Miller and Sanjurjo found a hidden trap in that analysis. If you take a record of fixed length and measure the hit rate "right after a hit", even a fair coin gives a number **below** 1/2. Flip a coin four times, find the share of heads that follow a head, and average over all records: you get about 40.5%, not 50%. Correct for this bias and the original data show a modest hot hand after all. Human shooters have form and confidence, so there is room for a real hot hand.' },
          { type: 'p', text: 'Three Doors leaves no such room. The hell door is drawn by the server’s random number generator, and random number generators have no form. Yet "I’m on a roll" feels exactly the same, because random results clump far more often than we expect. Over 100 runs, the chance of at least one run of 8 rooms or more is 98%, and of 12 or more, 54%. When a few of those land close together, it feels like a hot hand.' },
        ],
      },
      {
        id: 'records', title: 'How far does your best record climb?',
        lead: 'One run is pure luck. A best record is luck multiplied by **the number of runs**.',
        blocks: [
          recordsTable('en'),
          { type: 'p', text: 'With one run, the median best is 1 room; with 100 runs it is 12, with 1,000 it is 17, with 10,000 it is 23. See the pattern? **Every time the number of runs grows 1.5 times, the best record rises by about one room**, and ten times the runs buys about 5.7 rooms. Since the chance that the best beats k is 1 − (1 − (2/3)ᵏ)ᵐ, the median comes out at roughly log(m ÷ 0.69) ÷ log 1.5.' },
          { type: 'p', text: 'This is also how to read the ranking. One player with a best of 17 over 1,000 runs and another with a best of 6 over 10 runs may be no different in "luck": most of the gap comes from **how many doors they opened**. Three Doors ranks up to 1,000 runs per player per day, and within that there is no hiding that playing more helps; that is simply what an honest luck game looks like.' },
          { type: 'p', text: 'Turn it around and the truly lucky player is the one with a high record from few runs. The chance of getting past 15 rooms within 10 runs is 2.3%; past 20, 0.3%.' },
        ],
      },
      {
        id: 'what-luck-is', title: 'So what does being lucky mean?',
        blocks: [
          { type: 'p', text: 'Putting together what Three Doors has shown:' },
          { type: 'list', items: [
            '**Luck describes what already happened.** A run through 20 rooms was certainly a lucky run. But the run after it still passes the first door with probability 2/3. Luck is not a property that follows a person around.',
            '**Luck does not come back; it dilutes.** A string of bad runs does not summon good runs to settle the debt. Piling up runs only pulls you towards the average.',
            '**Clumping is normal.** Stretches of early exits and stretches of long runs both arise naturally from randomness.',
            '**More chances make rare things happen.** Twenty rooms is 1 in 3,325 for a single run, but it happens at least once with probability 26% over 1,000 runs and 59% over 3,000.',
          ] },
          { type: 'p', text: 'That last point may be the most honest meaning of "making your own luck". You cannot change the odds, but you can create more chances. And the rarer the chance, the bigger the thrill when the door finally opens.' },
          { type: 'p', text: 'For a three-door puzzle where the host opens a door for you, read [the Monty Hall problem](/game-theory/monty-hall-problem); for a feel of how rare 1 in 3,325 is, see [the lucky icons article](/game-theory/three-doors-lucky-icons).' },
          { type: 'figure', node: <TdChallenge en line="The average is 2 rooms. Are you luckier than average today?" /> },
        ],
      },
    ],
    refs: [
      { title: 'Amos Tversky, Daniel Kahneman, "Belief in the law of small numbers", Psychological Bulletin 76(2):105–110, 1971' },
      { title: 'Thomas Gilovich, Robert Vallone, Amos Tversky, "The hot hand in basketball: On the misperception of random sequences", Cognitive Psychology 17(3):295–314, 1985' },
      { title: 'Joshua B. Miller, Adam Sanjurjo, "Surprised by the Hot Hand Fallacy? A Truth in the Law of Small Numbers", Econometrica 86(6):2019–2047, 2018' },
      { title: 'William Feller, An Introduction to Probability Theory and Its Applications, Vol. 1, 3rd ed., Wiley, 1968 (the geometric distribution, runs, the distribution of a maximum)' },
    ],
  },
};

export default article;
