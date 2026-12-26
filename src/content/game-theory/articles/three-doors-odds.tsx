// 운과 확률 1: 3개의 문 확률표. Every odds figure is computed when the module loads from src/lib/threeDoorsOdds.ts,
// the same functions the game's result screen uses, so the table, the calculator and the game always agree.
// Everyday odds are exact combinatorics except lightning (US National Weather Service, one year, 2013–2022 average).
import type { GTArticle, GTBlock } from '../types';
import { TdChallenge, TdOddsTable, TdRarityLadder } from '@/components/game-theory/ThreeDoorsFigures';
import { TdOddsCalc } from '@/components/game-theory/ThreeDoorsLab';
import { MILESTONES, fmtOneIn, oneIn, roomsFor } from '@/lib/threeDoorsOdds';

type Loc = 'ko' | 'en';
const ROOMS_1_20 = Array.from({ length: 20 }, (_, i) => i + 1);
const ROOMS_21_40 = Array.from({ length: 20 }, (_, i) => i + 21);
const CROWD = [1, 2, 3, 5, 7, 10, 12, 15, 17, 20, 23, 25, 30, 34, 40];

/** How each everyday figure is worked out. */
const HOW: Record<string, [string, string]> = {
  die6: ['1/6', '1/6'],
  dice66: ['1/6 × 1/6', '1/6 × 1/6'],
  lotto5: ['C(6,3)·C(39,3) / C(45,6) = 182,780 / 8,145,060', 'C(6,3)·C(39,3) / C(45,6) = 182,780 / 8,145,060'],
  birthday: ['1/365 (2월 29일은 빼고)', '1/365 (ignoring 29 February)'],
  fullHouse: ['3,744 / 2,598,960', '3,744 / 2,598,960'],
  lotto4: ['C(6,4)·C(39,2) / C(45,6) = 11,115 / 8,145,060', 'C(6,4)·C(39,2) / C(45,6) = 11,115 / 8,145,060'],
  six4: ['(1/6)⁴ = 1/1,296', '(1/6)⁴ = 1/1,296'],
  quads: ['624 / 2,598,960', '624 / 2,598,960'],
  lotto3: ['6 × 38 / 8,145,060 (5개 일치, 보너스 번호는 빗나감)', '6 × 38 / 8,145,060 (five numbers, bonus missed)'],
  straightFlush: ['36 / 2,598,960 (로열 제외)', '36 / 2,598,960 (royals excluded)'],
  royal: ['4 / 2,598,960', '4 / 2,598,960'],
  lotto2: ['6 / 8,145,060 (5개 + 보너스)', '6 / 8,145,060 (five + the bonus)'],
  lightning: ['미국 기상청 추정 (2013–2022 평균, 한 해)', 'US National Weather Service estimate (2013–2022 average, one year)'],
  pension1: ['1조~5조 × 여섯 자리 = 1/5,000,000', 'group 1–5 × six digits = 1 in 5,000,000'],
  lotto1: ['1 / C(45,6) = 1/8,145,060', '1 / C(45,6) = 1 in 8,145,060'],
  lotto1x2: ['(1/8,145,060)²', '(1 in 8,145,060)²'],
};

const one = (x: number, loc: Loc) => (loc === 'en' ? `1 in ${fmtOneIn(x, true)}` : `1/${fmtOneIn(x, false)}`);

function milestoneTable(loc: Loc): GTBlock {
  const en = loc === 'en';
  return {
    type: 'table',
    head: en ? ['Event', 'Odds', 'How it is counted', 'Rooms to beat it'] : ['사건', '확률', '계산', '넘으려면'],
    rows: MILESTONES.map((m) => [m[loc], one(m.x, loc), HOW[m.id][en ? 1 : 0], en ? `${roomsFor(m.x)} rooms` : `${roomsFor(m.x)}개 방`]),
    caption: en
      ? 'Poker hands are your first five cards from a 52-card deck (2,598,960 hands). Korean Lotto is 6 of 45. "Rooms to beat it" is the fewest rooms whose odds are as rare or rarer.'
      : '포커는 52장에서 처음 받는 5장(2,598,960가지), 로또는 6/45 기준이에요. "넘으려면"은 확률이 같거나 더 희귀해지는 가장 적은 방 수예요.',
  };
}

function crowdTable(loc: Loc): GTBlock {
  const en = loc === 'en';
  const f = (v: number) => (v >= 100 ? Math.round(v).toLocaleString('en-US') : v >= 1 ? v.toFixed(1) : v.toFixed(2));
  return {
    type: 'table',
    head: en ? ['Rooms passed', 'Of 10,000 players', 'Of 1,000,000 players', 'At least one of a million?'] : ['통과한 방', '1만 명 중', '100만 명 중', '100만 명 중 1명이라도'],
    rows: CROWD.map((n) => {
      const p = 1 / oneIn(n), any = 1 - Math.pow(1 - p, 1e6);
      return [String(n), f(1e4 * p), f(1e6 * p), any > 0.9995 ? (en ? 'certain' : '거의 확실') : `${(100 * any).toFixed(1)}%`];
    }),
    caption: en ? 'Expected number of players, each playing one run. The last column: the chance that somebody in a million gets this far.' : '모두 한 판씩 했을 때 그 방을 통과하는 사람 수의 기댓값이에요. 마지막 칸은 100만 명 중 적어도 1명이 그 방까지 갈 확률이에요.',
  };
}

const article: GTArticle = {
  slug: 'three-doors-odds',
  category: 'luck',
  updated: '2026-12-27',
  games: ['threeDoors'],
  related: ['three-doors-real-runs', 'monty-hall-problem', 'what-is-luck', 'three-doors-lucky-icons'],
  ko: {
    meta: {
      title: '3개의 문 확률표 — n번째 방까지 갈 확률 1~40, 로또·동전·벼락과 비교 | 운과 확률',
      description: '3개의 문에서 n개의 방을 연속으로 통과할 확률 (2/3)ⁿ을 1번째부터 40번째 방까지 직접 계산했어요. 1/x, 상위 %, 동전 연속, 주사위·생일·포커·로또·벼락과 비교, 역계산과 어림셈, 내 기록을 넣어 보는 계산기까지.',
      keywords: ['3개의 문 확률', '3개의 문 확률표', '세 개의 문 확률', '운 테스트 확률', '2/3의 n제곱', '연속 성공 확률', '로또 1등 확률', '벼락 맞을 확률', '동전 연속 앞면 확률'],
    },
    title: '3개의 문 확률표: n번째 방까지 갈 확률',
    lead: '1.5를 n번 곱하면 끝. 1번째 방부터 40번째 방까지, 그리고 로또 1등까지.',
    intro: [
      '[3개의 문](/three-doors)에서 방 하나를 통과할 확률은 2/3예요. 그럼 10번째 방까지는 얼마일까요? 20번째 방은요? 이 글에 1번째 방부터 40번째 방까지의 확률을 모두 계산해 표로 정리했어요. 숫자만 늘어놓으면 감이 안 오니까 동전, 주사위, 생일, 포커, 로또, 벼락과 나란히 놓았고, 계산하는 방법도 처음부터 보여 드려요.',
      '게임의 결과 화면과 이 글의 숫자는 **같은 코드**로 계산해요. 게임에서 본 "1/130"이 이 표의 어느 줄인지 그대로 찾을 수 있고, 글 중간의 계산기에 내 기록을 넣으면 결과 화면과 같은 비유가 나와요.',
    ],
    summary: '1~40번째 방까지 통과할 확률을 1/x, 상위 %, 동전·주사위·로또·벼락과 비교한 표. 계산법과 역계산, 내 기록 계산기까지.',
    sections: [
      {
        id: 'formula', title: '계산법: 곱셈 한 번이면 끝나요',
        blocks: [
          { type: 'p', text: '방마다 문이 3개 있고, 그중 1개 뒤에 헬 바둑알이 있어요. 어느 문을 골라도 통과할 확률은 **2/3**, 끝날 확률은 **1/3**이에요. 3개의 문의 헬 문은 미리 정해 두지 않고 **문을 고르는 순간 서버가 새로 뽑아요.** 그래서 앞 방의 결과가 다음 방에 아무 영향을 주지 않아요. 확률에서는 이것을 "독립"이라고 불러요.' },
          { type: 'p', text: '독립인 일이 연달아 일어날 확률은 각각의 확률을 **곱하면** 돼요. 방 2개를 연속으로 통과할 확률은 2/3 × 2/3 = 4/9, 3개는 8/27이에요. n개를 연속으로 통과할 확률은 이렇게 써요.' },
          { type: 'callout', tone: 'tip', title: 'n개의 방을 연속으로 통과할 확률', text: '**(2/3)ⁿ = 2ⁿ / 3ⁿ = 1 / 1.5ⁿ**. 게임 화면의 "n번째 방까지 통과했어요"가 바로 이 n이에요.' },
          { type: 'list', items: [
            '1개: 2/3 ≈ 66.7% (1/1.5)',
            '2개: 4/9 ≈ 44.4% (1/2.25)',
            '3개: 8/27 ≈ 29.6% (1/3.4)',
            '5개: 32/243 ≈ 13.2% (1/7.6)',
            '10개: 1,024/59,049 ≈ 1.73% (1/58)',
          ] },
          { type: 'p', text: '"1/x"로 읽고 싶으면 1.5를 n번 곱하면 돼요. 1.5를 10번 곱하면 57.67이니까 10개 방은 약 1/58, 20번 곱하면 3,325.26이니까 20개 방은 1/3,325예요. 확률이 3분의 2씩 줄어든다는 말과 "몇 명 중 1명"이 1.5배씩 늘어난다는 말은 같은 뜻이에요.' },
          { type: 'h3', text: '거꾸로 계산하기: 몇 개의 방이면 1/x보다 희귀해질까' },
          { type: 'p', text: '1.5ⁿ = x를 n에 대해 풀면 **n = log x ÷ log 1.5**예요. 로또 1등(1/8,145,060)이라면 log 8,145,060 ÷ log 1.5 ≈ 6.911 ÷ 0.1761 ≈ 39.2. 방 수는 정수니까 올림해서 **40개 방**이에요. 39개 방은 1/737만이라 아직 로또 1등보다 흔하고, 40개 방(1/1,106만)에서 처음으로 더 희귀해져요.' },
          { type: 'callout', tone: 'note', title: '외워 두면 편한 어림셈', text: '방 **1.7개**마다 확률이 절반(동전 1번), 방 **5.7개**마다 10분의 1이 돼요. 그래서 17개 방 ≈ 1/1,000(정확히 1/985), 23개 방 ≈ 1/1만(1/11,223), 34개 방 ≈ 1/100만(1/97만)이에요. 동전으로 바꾸면 방 7개 ≈ 앞면 4번(1/17 vs 1/16)이에요.' },
        ],
      },
      {
        id: 'table', title: '1~40번째 방 확률표',
        lead: '노란 줄은 행운 아이콘을 주는 방(5·10·15·20)이에요. "동전"은 같은 확률보다 드물지 않은 동전 앞면 연속의 최대 횟수, 파란 줄(↳)은 그 방을 통과하는 순간 처음으로 더 희귀해지는 일상 사건이에요.',
        blocks: [
          { type: 'figure', node: <TdOddsTable en={false} rooms={ROOMS_1_20} />, caption: '1~20개 방. 확률은 반올림했어요. 1/x의 x = 1.5ⁿ, 상위 % = 100 × (2/3)ⁿ.' },
          { type: 'p', text: '표를 읽는 법: 12개 방을 통과했다면 **1/130**, 상위 **0.77%**예요. 1,000명이 한 판씩 하면 7~8명이 거기까지 가요. 동전으로는 앞면 7번 연속(1/128)과 거의 같은 희귀함이에요.' },
          { type: 'figure', node: <TdOddsTable en={false} rooms={ROOMS_21_40} />, caption: '21~40개 방. 26개 방에서 로또 3등, 34개 방에서 로열 스트레이트 플러시, 40개 방에서 로또 1등을 넘어요.' },
          { type: 'figure', node: <TdChallenge en={false} line="표에서 내 줄을 찾으려면 먼저 기록이 있어야겠죠. 몇 번째 방까지 갈 수 있을까요?" /> },
        ],
      },
      {
        id: 'calculator', title: '내 기록 넣어 보기',
        lead: '0개부터 60개 방까지, 결과 화면과 같은 계산이에요. 숫자를 바꾸면 바로 다시 계산해요.',
        blocks: [
          { type: 'figure', node: <TdOddsCalc en={false} /> },
          { type: 'p', text: '"평균 몇 판에 한 번"은 1.5ⁿ이에요. 매 판이 독립이라서 확률이 1/x인 일은 평균 x판에 한 번 일어나요. "여는 문"은 실패한 판에서 연 문까지 모두 센 수로, 공식은 **3 × (1.5ⁿ − 1)**이에요. 왜 이런 모양이 나오는지는 [행운 아이콘 글](/game-theory/three-doors-lucky-icons)에서 풀어 봤어요.' },
        ],
      },
      {
        id: 'compare', title: '일상의 확률과 나란히',
        lead: '세로축이 로그 눈금이면 3개의 문의 확률은 곧은 직선이 돼요. 방 하나마다 1.5배씩 희귀해지니까요. 동전, 포커, 로또는 이 선 위 어딘가에 있어요.',
        blocks: [
          { type: 'figure', node: <TdRarityLadder en={false} />, caption: '노란 선: n개 방의 1/x (세로축은 1/x의 x, 로그 눈금). 파란 점: 같은 희귀함을 가진 일상 사건. 노란 점선: 행운 아이콘 방.' },
          milestoneTable('ko'),
          { type: 'p', text: '결과 화면이 "OO보다 희귀해요"라고 말할 때 쓰는 목록이 바로 이 표예요. 모두 경우의 수로 정확히 셀 수 있는 사건이고, 벼락만 통계 추정치예요. 미국 기상청은 2013~2022년 평균 사망·부상자 수를 인구로 나눠 한 해에 벼락 맞을 확률을 약 1/1,509,000으로 계산해요.' },
          { type: 'p', text: '재미있는 줄 몇 개: 주사위 6 네 번 연속(1/1,296)보다 희귀해지려면 18개 방, 처음 받은 5장이 포카드(1/4,165)보다 희귀하려면 21개 방이 필요해요. 로또 1등을 **2주 연속** 맞히는 확률(약 1/66조)을 넘으려면 79개 방이에요.' },
        ],
      },
      {
        id: 'crowd', title: '사람 수로 보면: 만 명이 동시에 문을 연다면',
        lead: '확률은 한 사람의 이야기지만, 랭킹은 많은 사람의 이야기예요.',
        blocks: [
          crowdTable('ko'),
          { type: 'p', text: '1만 명이 한 판씩 하면 10번째 방을 통과하는 사람은 약 173명, 20번째 방은 약 3명이에요. 100만 명이 한 판씩 하면 34번째 방까지 가는 사람이 평균 1명쯤 나오고, 그런 사람이 **적어도 1명** 있을 확률은 64%예요.' },
          { type: 'p', text: '그러니까 랭킹 꼭대기의 기록은 "한 사람이 얼마나 운이 좋은가"만큼이나 "얼마나 많은 판이 열렸는가"에 달려 있어요. 많이 할수록 최고 기록이 어떻게 오르는지는 [운이 좋다는 건 무엇일까](/game-theory/what-is-luck)에서 표로 계산했고, 실제로는 어땠는지는 [진짜 기록 13,961판](/game-theory/three-doors-real-runs)에서 세어 봤어요.' },
        ],
      },
      {
        id: 'misreadings', title: '확률표를 읽을 때 흔한 오해',
        blocks: [
          { type: 'h3', text: '"20번째 방까지 왔으니 21번째 방은 1/4,988이다?"' },
          { type: 'p', text: '아니에요. 표의 숫자는 **첫 번째 방 앞에 섰을 때** 계산한 확률이에요. 이미 20개 방을 통과했다면 21번째 방을 통과할 확률은 여전히 2/3예요. 일반적으로 이미 k개를 통과한 사람이 n개까지 갈 확률은 (2/3)ⁿ⁻ᵏ이에요. 지나온 방은 다시 계산에 넣지 않아요.' },
          { type: 'h3', text: '"방이 깊어질수록 헬 문이 늘어난다?"' },
          { type: 'p', text: '아니에요. 문의 모양은 나무 대문에서 금고, 우주 포털로 화려해지지만, 어느 방이든 헬 바둑알은 3개 중 1개예요. 표가 급하게 줄어드는 건 한 방 한 방이 어려워져서가 아니라 2/3가 계속 **곱해지기** 때문이에요.' },
          { type: 'h3', text: '"상위 1%면 100판 중 한 번은 꼭 나온다?"' },
          { type: 'p', text: '평균이 100판에 한 번이라는 뜻이지, 100판 안에 반드시 나온다는 뜻은 아니에요. 확률 1/100인 일이 100판 안에 한 번이라도 일어날 확률은 1 − (99/100)¹⁰⁰ ≈ 63%예요. 나머지 37%는 100판을 해도 한 번도 못 봐요.' },
          { type: 'figure', node: <TdChallenge en={false} /> },
        ],
      },
    ],
    refs: [
      { title: 'National Weather Service, "How Dangerous is Lightning?" (odds of being struck in a given year)', url: 'https://www.weather.gov/safety/lightning-odds' },
      { title: '동행복권, 로또 6/45와 연금복권720+ 게임 방법 (당첨 등위와 번호 구성)', url: 'https://dhlottery.co.kr' },
      { title: 'William Feller, An Introduction to Probability Theory and Its Applications, Vol. 1, 3rd ed., Wiley, 1968 (독립 시행과 기하분포)' },
    ],
  },
  en: {
    meta: {
      title: 'Three Doors odds table — the chance of getting through n rooms, 1 to 40, next to lotteries, coins and lightning | Luck and probability',
      description: 'The exact odds (2/3)^n of getting through n rooms in Three Doors, worked out for rooms 1 to 40: 1 in x, top %, coin streaks, and dice, birthdays, poker hands, lotteries and lightning for scale. How to compute it forwards and backwards, rules of thumb, and a calculator for your own record.',
      keywords: ['Three Doors odds', 'Three Doors probability table', 'luck test odds', '2/3 to the power n', 'probability of consecutive successes', 'odds of winning the lottery', 'odds of being struck by lightning', 'coin flip streak odds'],
    },
    title: 'Three Doors odds table: the chance of getting through n rooms',
    lead: 'Multiply 1.5 by itself n times. From room 1 to room 40, and all the way to a lottery jackpot.',
    intro: [
      'In [Three Doors](/three-doors), each room is passed with probability 2/3. So what are the odds of getting through 10 rooms? Or 20? This article works out every room from 1 to 40 and lays them out in a table. Raw percentages are hard to feel, so each one sits next to coins, dice, birthdays, poker hands, lotteries and lightning, and the method is shown from scratch.',
      'The game’s result screen and this article compute their numbers with **the same code**. The "1 in 130" you saw at the end of a run is a row in this table, and the calculator further down gives the same comparisons as the result screen.',
    ],
    summary: 'The odds of getting through 1 to 40 rooms as 1 in x, top %, and next to coins, dice, lotteries and lightning. With the method, the reverse calculation and a calculator.',
    sections: [
      {
        id: 'formula', title: 'The method: one multiplication',
        blocks: [
          { type: 'p', text: 'Every room has three doors, and one of them hides the hell stone. Whichever door you pick, you get through with probability **2/3** and the run ends with probability **1/3**. The hell door is not set in advance: **the server draws it the moment you pick.** So one room’s result has no bearing on the next. In probability this is called independence.' },
          { type: 'p', text: 'For independent events in a row, you **multiply** the probabilities. Two rooms in a row: 2/3 × 2/3 = 4/9. Three: 8/27. In general:' },
          { type: 'callout', tone: 'tip', title: 'Odds of getting through n rooms in a row', text: '**(2/3)ⁿ = 2ⁿ / 3ⁿ = 1 / 1.5ⁿ**. The n is the one on the result screen: "You got through n rooms".' },
          { type: 'list', items: [
            '1 room: 2/3 ≈ 66.7% (1 in 1.5)',
            '2 rooms: 4/9 ≈ 44.4% (1 in 2.25)',
            '3 rooms: 8/27 ≈ 29.6% (1 in 3.4)',
            '5 rooms: 32/243 ≈ 13.2% (1 in 7.6)',
            '10 rooms: 1,024/59,049 ≈ 1.73% (1 in 58)',
          ] },
          { type: 'p', text: 'To read it as "1 in x", multiply 1.5 by itself n times. 1.5 to the 10th is 57.67, so 10 rooms is about 1 in 58; to the 20th it is 3,325.26, so 20 rooms is 1 in 3,325. "The chance shrinks by a third each room" and "the 1 in x grows 1.5 times each room" say the same thing.' },
          { type: 'h3', text: 'Backwards: how many rooms to be rarer than 1 in x?' },
          { type: 'p', text: 'Solve 1.5ⁿ = x for n: **n = log x ÷ log 1.5**. For the Korean Lotto jackpot (1 in 8,145,060): log 8,145,060 ÷ log 1.5 ≈ 6.911 ÷ 0.1761 ≈ 39.2. Rooms come in whole numbers, so round up: **40 rooms**. 39 rooms is 1 in 7.37 million, still more common than the jackpot; 40 rooms (1 in 11.06 million) is the first count that is rarer.' },
          { type: 'callout', tone: 'note', title: 'Rules of thumb worth remembering', text: 'Every **1.7 rooms** halves the odds (one coin flip), and every **5.7 rooms** divides them by ten. So 17 rooms ≈ 1 in 1,000 (exactly 1 in 985), 23 rooms ≈ 1 in 10,000 (1 in 11,223), and 34 rooms ≈ 1 in a million (1 in 970,000). In coins, 7 rooms ≈ 4 heads in a row (1 in 17 vs 1 in 16).' },
        ],
      },
      {
        id: 'table', title: 'The odds table, rooms 1 to 40',
        lead: 'Yellow rows are the rooms that award a lucky icon (5, 10, 15, 20). "Coins" is the longest run of heads that is no rarer than that room count; the blue lines (↳) name the everyday events the room first beats.',
        blocks: [
          { type: 'figure', node: <TdOddsTable en rooms={ROOMS_1_20} />, caption: 'Rooms 1–20, rounded. In "1 in x", x = 1.5ⁿ; top % = 100 × (2/3)ⁿ.' },
          { type: 'p', text: 'How to read a row: 12 rooms is **1 in 130**, the top **0.77%**. If 1,000 people play one run each, 7 or 8 get that far. In coins it is about as rare as 7 heads in a row (1 in 128).' },
          { type: 'figure', node: <TdOddsTable en rooms={ROOMS_21_40} />, caption: 'Rooms 21–40. You pass the Lotto 3rd prize at 26 rooms, a royal flush at 34 and the Lotto jackpot at 40.' },
          { type: 'figure', node: <TdChallenge en line="You need a record before you can find your row. How far will you get?" /> },
        ],
      },
      {
        id: 'calculator', title: 'Type in your record',
        lead: 'Anything from 0 to 60 rooms, with the same maths as the result screen. Change the number and it recalculates.',
        blocks: [
          { type: 'figure', node: <TdOddsCalc en /> },
          { type: 'p', text: '"Runs needed, on average" is 1.5ⁿ: since every run is independent, something with odds 1 in x happens on average once every x runs. "Doors opened" counts every door, including those in failed runs, and comes to **3 × (1.5ⁿ − 1)**. Where that formula comes from is in [the lucky icons article](/game-theory/three-doors-lucky-icons).' },
        ],
      },
      {
        id: 'compare', title: 'Next to everyday odds',
        lead: 'On a logarithmic scale, Three Doors odds are a straight line, since each room makes a run 1.5 times rarer. Coins, poker and lotteries sit somewhere along it.',
        blocks: [
          { type: 'figure', node: <TdRarityLadder en />, caption: 'Yellow line: the x in "1 in x" for n rooms, log scale. Blue dots: everyday events just as rare. Dashed yellow: the lucky-icon rooms.' },
          milestoneTable('en'),
          { type: 'p', text: 'This is the list the result screen draws on when it says "Rarer than…". Every entry can be counted exactly, except lightning, which is a statistical estimate: the US National Weather Service divides the average yearly deaths and injuries for 2013–2022 by the population and gets about 1 in 1,509,000 for a single year.' },
          { type: 'p', text: 'A few rows worth a second look: beating four sixes in a row (1 in 1,296) takes 18 rooms, and beating four of a kind in your first five cards (1 in 4,165) takes 21. Hitting the Korean Lotto jackpot **two weeks running** (about 1 in 66 trillion) takes 79 rooms.' },
        ],
      },
      {
        id: 'crowd', title: 'In people: ten thousand players open the first door',
        lead: 'Odds describe one player. A ranking describes a crowd.',
        blocks: [
          crowdTable('en'),
          { type: 'p', text: 'If 10,000 people play one run each, about 173 get through 10 rooms and about 3 get through 20. With a million players, on average about one gets through 34 rooms, and the chance that **at least one** does is 64%.' },
          { type: 'p', text: 'So the record at the top of a ranking depends as much on how many runs were played as on how lucky one person is. How the best record climbs with the number of runs is worked out in [What does it mean to be lucky?](/game-theory/what-is-luck), and what really happened is counted in [13,961 real runs](/game-theory/three-doors-real-runs).' },
        ],
      },
      {
        id: 'misreadings', title: 'Common misreadings',
        blocks: [
          { type: 'h3', text: '"I am through 20 rooms, so room 21 is a 1 in 4,988 shot"' },
          { type: 'p', text: 'No. The table gives the odds **as seen from the first door**. Once you are through 20 rooms, getting through the 21st is still 2/3. In general, someone already through k rooms reaches n rooms with probability (2/3)ⁿ⁻ᵏ. Rooms behind you drop out of the calculation.' },
          { type: 'h3', text: '"Deeper rooms have more hell doors"' },
          { type: 'p', text: 'No. The doors get fancier, from a wooden gate to a vault to a cosmic portal, but every room has exactly one hell stone in three. The table falls fast not because rooms get harder but because 2/3 keeps being **multiplied**.' },
          { type: 'h3', text: '"Top 1% means it is bound to happen within 100 runs"' },
          { type: 'p', text: 'It means once per 100 runs on average, not once in every 100. The chance that a 1-in-100 event happens at least once in 100 tries is 1 − (99/100)¹⁰⁰ ≈ 63%. The other 37% of the time, 100 runs go by without it.' },
          { type: 'figure', node: <TdChallenge en /> },
        ],
      },
    ],
    refs: [
      { title: 'National Weather Service, "How Dangerous is Lightning?" (odds of being struck in a given year)', url: 'https://www.weather.gov/safety/lightning-odds' },
      { title: 'Donghaeng Lottery, Lotto 6/45 and Pension Lottery 720+ rules (prize tiers and number format)', url: 'https://dhlottery.co.kr' },
      { title: 'William Feller, An Introduction to Probability Theory and Its Applications, Vol. 1, 3rd ed., Wiley, 1968 (independent trials and the geometric distribution)' },
    ],
  },
};

export default article;
