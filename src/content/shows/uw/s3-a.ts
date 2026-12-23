// 대학전쟁 season 3, rounds 1–2: 평행 수식, 소수 결, 채굴과 투자, 양면 빙고, 숫자 사이, 3분할, 출구 전략 3, 수수께끼 포커.
// Rounds 1–3 are fought between two divisions, 메디컬 (medical) and 이공계 (science and engineering).
import { eps, round, uwGame } from './shared';

const S = 3 as const;
const R1 = eps(1, 2);
const R2 = eps(2, 4);

export const parallelEquations = uwGame({ season: S, slug: 'parallel-equations', kind: 'selection', when: round(1), episode: R1, page: 1, related: ['equationSignal', 'equationTower', 'nemoCount'] }, {
  meta: {
    title: '평행 수식 규칙 — 대학전쟁3 1회전 에이스 선발전, 두 수식판에서 같은 값 찾기',
    description: '대학전쟁 시즌3 1회전 에이스 선발전 평행 수식의 규칙을 정리했어요. 서로 다른 5×5 수식판 두 개에서 값이 같은 수식 두 쌍을 찾는 방식, 계열별로 가장 먼저 맞힌 사람이 에이스가 되는 구조, 그리고 빨리 찾는 요령까지.',
    keywords: ['평행 수식', '대학전쟁3 평행 수식', '대학전쟁3 에이스 선발전', '대학전쟁 시즌3', '암산 게임'],
  },
  title: '평행 수식 — 대학전쟁3 1회전 에이스 선발전',
  name: '평행 수식',
  lead: '수식 스물다섯 개씩이 적힌 판 두 장이 나란히 놓여요. 두 판에서 계산 결과가 같은 수식 두 쌍을 찾아내요.',
  summary: '서로 다른 5×5 수식판 두 장에서 값이 같은 수식 두 쌍을 찾는 암산 선발전.',
  setup: [
    { type: 'list', items: [
      '**인원**: 학교마다 두 명씩 나와요.',
      '**판**: 칸마다 덧셈·뺄셈·곱셈·나눗셈 수식이 하나씩 적힌 5×5 판 두 장.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '계산', body: '두 판의 수식을 계산해 값을 비교해요.' },
      { title: '두 쌍 찾기', body: '값이 같은 수식 두 쌍을 찾아 답해요.' },
      { title: '선발', body: '계열(메디컬·이공계)마다 가장 먼저 맞힌 사람이 그 계열의 에이스가 돼요.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['**계열별 1등**이 에이스로 뽑혀, 베네핏 매치에서 상대 계열의 에이스와 1:1로 붙어요.'] },
  ],
  exceptions: [
    { type: 'list', items: ['정리 자료에 남은 규칙은 위가 전부예요.'] },
  ],
  analysis: [
    { type: 'p', text: '평행 수식은 50개의 수식을 다 계산하는 사람보다 **계산할 수식을 줄이는 사람**이 이기는 게임이에요.' },
    { type: 'cards', items: [
      { title: '어림으로 거르기', body: '세 자리 수의 덧셈은 수백에서 천몇백, 두 자리 곱셈은 수백에서 수천처럼 값의 크기가 수식 모양에서 대략 보여요. 크기대로 묶어 같은 묶음끼리만 정확히 계산하면 비교 횟수가 크게 줄어요.' },
      { title: '끝자리 비교', body: '덧셈·뺄셈·곱셈은 계산 전에 일의 자리만 따로 구할 수 있어요. 끝자리가 다르면 값이 다르니, 끝자리가 같은 쌍만 끝까지 계산해요.' },
      { title: '나눗셈은 나누어떨어짐부터', body: '나눗셈 수식은 몫이 정수로 나오게 만들어졌을 가능성이 높아요. 나누는 수의 배수 감각으로 몫을 빨리 어림하면 다른 판의 값과 맞대 볼 수 있어요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '같은 값 찾기 카드놀이 (Math Memory)', players: '1명 이상', alike: '수식 카드 중 값이 같은 짝을 찾아요.', differs: '카드를 뒤집어 가며 기억으로 찾고, 판 두 장을 비교하지 않아요.' },
    { name: '수식 신호등 (PUZZLTHINK)', players: '2명', alike: '수식의 값을 빠르게 계산하고 비교해요.', differs: '정해진 조건을 만족하는 수식을 직접 만들어요.' },
  ],
}, {
  meta: {
    title: 'Parallel Equations rules — University War 3, round 1 ace selection',
    description: 'The rules of Parallel Equations (평행 수식) from University War season 3: two different 5×5 boards of equations, find two pairs with the same value, first in each division becomes its ace, and how to find them fast.',
    keywords: ['Parallel Equations', 'University War 3 ace selection', 'mental arithmetic', '대학전쟁3 평행 수식'],
  },
  title: 'Parallel Equations — University War 3, round 1 ace selection',
  name: 'Parallel Equations (평행 수식)',
  lead: 'Two boards of twenty-five equations sit side by side. Find two pairs of equations, one from each board, with the same value.',
  summary: 'Find two equal-valued pairs across two 5×5 boards of equations.',
  setup: [
    { type: 'list', items: [
      '**Players**: two from each university.',
      '**Boards**: two 5×5 grids, each square holding one addition, subtraction, multiplication or division.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Calculate', body: 'Work out the equations on both boards and compare.' },
      { title: 'Two pairs', body: 'Name two pairs with equal values.' },
      { title: 'Selection', body: 'The first correct player in each division (medical, science and engineering) becomes its ace.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['**The fastest in each division** becomes ace and faces the other division’s ace one-on-one in the benefit match.'] },
  ],
  exceptions: [
    { type: 'list', items: ['These are all the rules on record.'] },
  ],
  analysis: [
    { type: 'p', text: 'Parallel Equations rewards **whoever calculates the fewest equations**, not whoever calculates all fifty.' },
    { type: 'cards', items: [
      { title: 'Filter by estimate', body: 'Each equation’s shape tells its rough size: three-digit sums land in the hundreds, two-digit products in the hundreds or thousands. Bucket by size and only compute within buckets.' },
      { title: 'Compare last digits', body: 'For +, − and × the units digit comes before the rest; different units mean different values, so only finish pairs that match.' },
      { title: 'Divisions divide', body: 'Division items are likely built to come out whole; a quick sense of multiples estimates the quotient for matching.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Math Memory card games', players: '1+', alike: 'Find equation cards with equal values.', differs: 'Cards are turned over from memory, not compared on two boards.' },
    { name: 'Equation Traffic Light (PUZZLTHINK)', players: '2', alike: 'Fast evaluation and comparison of equations.', differs: 'You build equations to meet a condition.' },
  ],
});

export const primeOrNot = uwGame({ season: S, slug: 'prime-or-not', kind: 'benefit', when: round(1), episode: R1, page: 1, related: ['indianPoker', 'nemoCount', 'equationSignal'] }, {
  meta: {
    title: '소수 결 규칙 — 대학전쟁3 1회전 베네핏 매치, 뒷면 색만 보이는 카드로 만든 소수',
    description: '대학전쟁 시즌3 1회전 베네핏 매치 소수 결의 규칙을 정리했어요. 뒷면이 흰색·회색·검은색인 1–9 카드, 백·십의 자리를 서로 채우고 일의 자리는 진행자가 1·3·7·9 중 하나, 버저와 5초, 정답 +2·오답 −1, 9라운드와 경우의 수로 본 전략까지.',
    keywords: ['소수 결', '대학전쟁3 소수 결', '대학전쟁3 베네핏 매치', '소수 판별', '대학전쟁 시즌3'],
  },
  title: '소수 결 — 대학전쟁3 1회전 베네핏 매치',
  name: '소수 결',
  lead: '두 사람이 세 자리 수의 백의 자리와 십의 자리를 한 장씩 몰래 채우고, 진행자가 일의 자리를 놓아요. 수가 공개되는 순간 소수인지 아닌지를 먼저 판정해요.',
  summary: '두 사람이 한 자리씩 채운 세 자리 수가 소수인지 버저로 판정하는 1:1 대결. 정답 +2, 오답 −1.',
  setup: [
    { type: 'list', items: [
      '**인원**: 각 계열의 에이스 1:1.',
      '**카드**: 각자 1–9 카드 한 장씩. 뒷면 색으로 범위가 보여요 — 1·2·3은 흰색, 4·5·6은 회색, 7·8·9는 검은색.',
      '**일의 자리**: 진행자가 1, 3, 7, 9 중 하나를 놓아요. 진행자의 카드는 매번 다시 쓸 수 있어요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '선공 카드', body: '선공이 30초 안에 백의 자리나 십의 자리 중 한 곳에 카드 한 장을 뒷면으로 내요.' },
      { title: '후공 카드', body: '후공이 남은 자리에 카드 한 장을 뒷면으로 내요.' },
      { title: '진행자 카드', body: '진행자가 일의 자리에 1, 3, 7, 9 중 하나를 놓아요.' },
      { title: '판정', body: '세 자리 수가 공개되면 버저를 누르고 5초 안에 소수인지 아닌지 말해요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '정답 **+2점**, 오답 **−1점**. 9라운드 뒤 점수가 높은 사람이 이겨요.',
      '이긴 사람의 팀이 메인 매치 베네핏(골드 코인 2개 추가)을 받았어요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '참가자가 낸 카드는 다시 쓸 수 없어요.',
      '마지막 9라운드는 네 자리 수로 진행돼요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '소수 결은 소수 판정 실력과 함께 **점수 구조와 정보의 비대칭**을 읽는 게임이에요.' },
    { type: 'cards', items: [
      { title: '가능한 수 324개', body: '백·십의 자리 1–9와 일의 자리 1·3·7·9를 조합하면 324가지 수가 나오고, 그중 소수는 128개(약 40%)예요. 108개는 3의 배수라 자릿수 합만 보면 바로 걸러지고, 남은 216개 중 88개가 합성수인데 7이나 11로 나누어 보면 그중 48개가 더 걸러져요.' },
      { title: '+2와 −1의 비대칭', body: '맞히면 2점, 틀리면 1점만 잃으니, 판정이 애매해도 먼저 누르는 쪽이 기대 점수에서 앞서요. 극단적으로 "늘 아니다"라고만 답해도 한 라운드 기대값이 +0.8점쯤 돼요. 버저 속도가 계산만큼 중요한 이유예요.' },
      { title: '뒷면 색의 정보', body: '상대가 낸 카드의 뒷면 색은 보이니, 공개 전에 이미 범위가 세 개로 좁혀져 있어요. 카드는 한 번 쓰면 사라지므로, 후반에는 색마다 남은 카드가 한 장뿐인 순간이 생기고 그때는 상대 카드가 확정돼요. 공개 전에 미리 판정을 끝내 둘 수 있는 순간이에요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '인디언 포커 (PUZZLTHINK)', players: '2명', alike: '상대 카드의 일부 정보만 보고 결과를 미리 읽어야 해요.', differs: '베팅으로 겨루고, 소수 판정이 없어요.' },
    { name: '소수 판정 퀴즈', players: '여러 명', alike: '주어진 수가 소수인지 빠르게 답해요.', differs: '수를 직접 만들지 않고, 정보 싸움이 없어요.' },
  ],
}, {
  meta: {
    title: 'Prime or Not rules — University War 3, round 1 benefit match',
    description: 'The rules of Prime or Not (소수 결) from University War season 3: cards 1–9 with white, grey and black backs, each player fills the hundreds or tens, the host adds 1, 3, 7 or 9, buzz within five seconds, +2 or −1, nine rounds, and the counting behind the strategy.',
    keywords: ['Prime or Not', 'University War 3 benefit match', 'prime number game', '대학전쟁3 소수 결'],
  },
  title: 'Prime or Not — University War 3, round 1 benefit match',
  name: 'Prime or Not (소수 결)',
  lead: 'Two players secretly fill the hundreds and tens of a three-digit number, the host adds the units, and the moment it is revealed they race to say whether it is prime.',
  summary: 'Two players build a three-digit number and buzz to judge if it is prime: +2 right, −1 wrong.',
  setup: [
    { type: 'list', items: [
      '**Players**: the two division aces, one-on-one.',
      '**Cards**: one each of 1–9 per player; the back colour shows the range — white 1–3, grey 4–6, black 7–9.',
      '**Units digit**: the host places 1, 3, 7 or 9, and may reuse them.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'First card', body: 'Within 30 seconds the first player puts a card face down on the hundreds or tens.' },
      { title: 'Second card', body: 'The second player fills the other slot face down.' },
      { title: 'Host card', body: 'The host adds 1, 3, 7 or 9 as the units.' },
      { title: 'Judge', body: 'Once the number is revealed, buzz and say prime or not within five seconds.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'Right **+2**, wrong **−1**; after nine rounds the higher score wins.',
      'The winner’s team got the main-match benefit (two extra gold coins).',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'A player’s cards cannot be reused.',
      'Round 9 uses a four-digit number.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Prime or Not tests primality skill but also **the scoring and an information gap**.' },
    { type: 'cards', items: [
      { title: '324 possible numbers', body: 'Hundreds and tens 1–9 with units 1, 3, 7 or 9 give 324 numbers, 128 of them prime (about 40%). 108 are multiples of 3, caught by the digit sum; of the other 216, 88 are composite, and testing 7 and 11 catches 48 of those.' },
      { title: '+2 against −1', body: 'A right answer earns twice what a wrong one costs, so buzzing first pays even when unsure. Always answering "not prime" is worth about +0.8 a round in expectation, which is why buzzer speed matters as much as arithmetic.' },
      { title: 'What the backs tell', body: 'The opponent’s card back narrows its value to three before the reveal. Cards are used up, so late on a colour may have one card left, fixing the opponent’s digit: a chance to judge before the reveal.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Indian Poker (PUZZLTHINK)', players: '2', alike: 'Read the outcome from partial information about a card.', differs: 'A betting game with no primes.' },
    { name: 'Prime-or-not quizzes', players: 'Many', alike: 'Say quickly whether a number is prime.', differs: 'Nobody builds the number, and there is no information play.' },
  ],
});

export const miningAndInvesting = uwGame({ season: S, slug: 'mining-and-investing', kind: 'main', when: round(1), episode: R1, page: 1, related: ['timeAuction', 'piggyBank', 'mysterySign'] }, {
  meta: {
    title: '채굴과 투자 규칙 — 대학전쟁3 1회전 메인 매치, 문제로 캐고 시세로 불리는 코인',
    description: '대학전쟁 시즌3 1회전 메인 매치 채굴과 투자의 규칙을 정리했어요. 골드 포함 8종 코인, 초기 자금 10만 원과 골드 2개, 연산 문제로 하는 채굴 두 유형, 골드 1개를 내고 하는 예/아니오 질문, 거래소의 구매 제한, 25분씩 10라운드와 계열 합산 자산까지.',
    keywords: ['채굴과 투자', '대학전쟁3 채굴과 투자', '대학전쟁3 메인 매치', '코인 게임', '대학전쟁 시즌3'],
  },
  title: '채굴과 투자 — 대학전쟁3 1회전 메인 매치',
  name: '채굴과 투자',
  lead: '두 사람은 문제를 풀어 골드 코인을 캐고, 두 사람은 그 골드로 시세 정보를 사서 일곱 가지 코인을 사고팔아요. 열 라운드 뒤 계열의 자산을 모두 더해 승패를 가려요.',
  summary: '문제로 골드를 캐고, 골드로 산 예/아니오 정보로 코인 시세를 읽어 거래하는 계열 대항 경제 게임.',
  setup: [
    { type: 'list', items: [
      '**인원**: 여섯 팀이 메디컬과 이공계 두 계열로 나뉘어 겨뤄요. 팀마다 **채굴 담당 2명**, **투자 담당 2명**.',
      '**코인**: 골드, 실버, 블랙, 퍼플, 핑크, 그린, 레드, 블루 8종. 골드는 무제한, 나머지 일곱 종은 25개씩.',
      '**시작 자산**: 팀마다 10만 원과 골드 코인 2개.',
      '**시간**: 25분씩 10라운드.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '채굴', body: '채굴 담당은 채굴방에서 문제를 풀어 골드를 얻어요. A유형은 연산 문제 20개 한 세트에 골드 1개, B유형은 10자리 × 10자리 곱셈 한 문제에 골드 1개예요. 같은 팀의 두 사람은 서로 다른 유형을 골라야 해요.' },
      { title: '질문', body: '투자 담당은 질문 부스에서 골드 1개를 내고, 예/아니오로 답할 수 있는 40자 이내(띄어쓰기 제외)의 질문을 한 번 해요.' },
      { title: '거래', body: '거래소에서 일곱 종의 코인을 사고팔아요. 한 번 들어갈 때 최대 10개까지 살 수 있고, 사기 전에 한 종류의 재고를 확인할 수 있어요.' },
      { title: '시세 변동', body: '1라운드에는 모든 코인이 1만 원이고, 라운드마다 시세가 바뀌어요. 골드는 끝까지 1만 원으로 고정이고 거래할 수 없어요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '10라운드가 끝났을 때 **합산 자산이 많은 계열**이 이겨요.',
      '진 계열에서 자산이 적은 **두 팀**이 데스 매치로 가요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '"몇 라운드에 어떤 코인이 얼마인가"처럼 특정 코인의 특정 라운드 시세를 바로 묻는 질문은 할 수 없어요. 그런 질문은 답을 받지 못하고 골드와 질문 횟수만 쓰여요.',
      '10라운드에 대한 질문은 9라운드에만 할 수 있어요.',
      '같은 계열끼리는 질문과 답을 공유할 수 있어요. 팀끼리 코인을 주고받거나 버릴 수는 없어요.',
      '3라운드와 7라운드가 끝나면 계열별 합산 자산이 공개돼요. 채굴 담당과 투자 담당은 도중에 바꿀 수 있어요.',
      '베네핏을 받은 팀은 골드 코인 2개를 더 받았어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '채굴과 투자의 핵심 자원은 돈이 아니라 **질문**이에요. 시세는 숨겨져 있고, 그걸 엿볼 유일한 창구가 골드를 내고 하는 예/아니오 질문이에요.' },
    { type: 'cards', items: [
      { title: '좋은 질문은 반으로 가른다', body: '"레드가 3라운드보다 4라운드에 비싼가?"처럼 답이 반반으로 갈리는 질문이 정보가 가장 많아요. 직접 가격을 묻지 못하니, 비교·순위·변화 방향을 묻는 질문을 설계하는 능력이 승부를 갈라요.' },
      { title: '계열이 하나의 팀', body: '같은 계열은 질문과 답을 공유하고 승패도 합산 자산으로 정하니, 세 팀이 질문을 나눠 겹치지 않게 묻는 것이 효율적이에요. 다만 데스 매치는 계열 안 하위 두 팀이 가므로, 계열 안에서도 순위 경쟁이 있어요.' },
      { title: '골드의 이중 역할', body: '골드는 질문 비용이면서 1만 원짜리 자산이에요. 질문 하나는 확정된 1만 원을 쓰는 셈이니, 그 질문으로 얻는 시세 차익이 1만 원을 넘어야 남는 장사예요. 채굴의 속도가 곧 질문의 양이에요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '스톡 피버 류 주식 보드게임', players: '3–6명', alike: '변하는 시세를 예측해 종목을 사고팔아 자산을 불려요.', differs: '시세 정보를 사는 질문 시스템이 없어요.' },
    { name: '시간 경매 (PUZZLTHINK)', players: '2명 이상', alike: '한정된 자원을 어디에 쓸지 정보와 심리로 판단해요.', differs: '시간을 걸고 하는 경매이고, 시세표가 없어요.' },
  ],
  note: '시세가 어떤 규칙으로 바뀌었는지는 방송 밖 정보라 적지 않았어요.',
}, {
  meta: {
    title: 'Mining and Investing rules — University War 3, round 1 main match',
    description: 'The rules of Mining and Investing (채굴과 투자) from University War season 3: eight coin types, ₩100,000 and two gold to start, two kinds of arithmetic mining, yes/no questions paid in gold, exchange limits, ten 25-minute rounds and division totals.',
    keywords: ['Mining and Investing', 'University War 3 main match', 'coin trading game', '대학전쟁3 채굴과 투자'],
  },
  title: 'Mining and Investing — University War 3, round 1 main match',
  name: 'Mining and Investing (채굴과 투자)',
  lead: 'Two players mine gold coins by solving problems; two spend that gold on price information and trade seven kinds of coin. After ten rounds, each division’s assets are added up.',
  summary: 'Mine gold with arithmetic, buy yes/no price hints with it, and trade coins: a division-against-division economy game.',
  setup: [
    { type: 'list', items: [
      '**Players**: six teams in two divisions, medical and science-engineering; each team has **two miners** and **two investors**.',
      '**Coins**: gold, silver, black, purple, pink, green, red and blue; gold unlimited, the other seven 25 each.',
      '**Start**: ₩100,000 and two gold per team.',
      '**Time**: ten rounds of 25 minutes.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Mine', body: 'Miners solve problems for gold: type A is a set of twenty arithmetic problems per gold, type B one 10-digit by 10-digit multiplication per gold. A team’s two miners must choose different types.' },
      { title: 'Ask', body: 'At the question booth an investor pays one gold for one yes/no question of up to 40 characters (spaces not counted).' },
      { title: 'Trade', body: 'At the exchange, buy and sell the seven coins: at most ten bought per visit, and you may check one coin’s stock before buying.' },
      { title: 'Prices move', body: 'Every coin costs ₩10,000 in round 1 and prices change each round; gold stays at ₩10,000 and cannot be traded.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'After round 10, **the division with more total assets** wins.',
      'The losing division’s **two poorest teams** go to the death match.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'You may not ask a specific coin’s price in a specific round directly; such a question is refused but still costs the gold and the turn.',
      'Questions about round 10 may only be asked in round 9.',
      'Teams in a division may share questions and answers; coins cannot be swapped, given away or destroyed.',
      'Division totals are announced after rounds 3 and 7; miners and investors may swap roles.',
      'The benefit was two extra gold coins.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'The key resource in Mining and Investing is not money but **questions**: prices are hidden, and paid yes/no questions are the only window.' },
    { type: 'cards', items: [
      { title: 'Good questions split evenly', body: 'A question likely to be answered yes half the time — "is red dearer in round 4 than in round 3?" — carries the most information. With direct prices banned, designing comparisons, rankings and directions of change is the skill.' },
      { title: 'A division is one team', body: 'Divisions share answers and win on combined assets, so three teams should split their questions. But the death match takes the division’s bottom two, so there is ranking within it too.' },
      { title: 'Gold does two jobs', body: 'Gold pays for questions and is worth ₩10,000 itself, so a question must earn more than ₩10,000 in trading gains to pay off. Mining speed is question volume.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Stock-market board games (Stock Ticker, etc.)', players: '3–6', alike: 'Predict moving prices and trade to grow assets.', differs: 'No system for buying price information.' },
    { name: 'Time Auction (PUZZLTHINK)', players: '2+', alike: 'Decide where to spend a limited resource by information and psychology.', differs: 'An auction paid in time, with no price chart.' },
  ],
  note: 'How prices actually moved is not described here.',
});

export const twoSidedBingo = uwGame({ season: S, slug: 'two-sided-bingo', kind: 'death', when: round(1), episode: R1, page: 1, related: ['flipOmok', 'blackWhite', 'colorlink'] }, {
  meta: {
    title: '양면 빙고 규칙 — 대학전쟁3 1회전 데스 매치, 몰래 받은 색으로 한 줄 만들기',
    description: '대학전쟁 시즌3 1회전 데스 매치 양면 빙고의 규칙을 정리했어요. 4×4 판, 빨강-노랑·노랑-파랑·파랑-빨강 양면 말 9개, 비공개로 받은 목표 색, 8번째 차례부터 가능한 이동과 뒤집기, 직전 수 보호 규칙, 3판 2선승까지.',
    keywords: ['양면 빙고', '대학전쟁3 양면 빙고', '대학전쟁3 데스 매치', '빙고 게임', '대학전쟁 시즌3'],
  },
  title: '양면 빙고 — 대학전쟁3 1회전 데스 매치',
  name: '양면 빙고',
  lead: '앞뒤 색이 다른 말을 4×4 판에 놓아, 몰래 받은 내 색으로 한 줄을 먼저 완성해요. 판이 차면 남의 말을 옮기거나 뒤집을 수도 있어요.',
  summary: '앞뒤 색이 다른 말로, 몰래 받은 내 색의 빙고 한 줄을 먼저 만드는 1:1 대결.',
  setup: [
    { type: 'list', items: [
      '**인원**: 1:1. 3판 2선승이에요.',
      '**판**: 4×4.',
      '**말**: 각자 빨강–노랑, 노랑–파랑, 파랑–빨강 양면 말을 3개씩, 모두 9개. 넓은 면의 색이 앞면이에요.',
      '**목표 색**: 시작 전 각자 겹치지 않는 색 하나를 비공개로 받아요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '착수', body: '선공부터 번갈아 말을 놓아요.' },
      { title: '8번째 차례부터', body: '선공의 8번째 차례부터는 착수, 이동, 뒤집기 중 하나를 골라요.' },
      { title: '이동', body: '주인과 상관없이 판 위의 말 하나를 상하좌우로 붙은 빈칸으로 옮겨요.' },
      { title: '뒤집기', body: '주인과 상관없이 판 위의 말 하나를 뒤집어요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**앞면 색 기준으로 내 색 한 줄**(가로·세로·대각선)을 먼저 완성하면 이겨요.',
      '세 판 중 **두 판을 먼저** 이긴 팀이 살아남아요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '상대가 바로 전에 놓은 말은 옮기거나 뒤집을 수 없어요.',
      '1·2라운드는 한 사람이 한 번만 나올 수 있고, 3라운드에만 다시 나올 수 있어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '양면 빙고는 **내 색을 숨긴 채 줄을 만드는** 게임이에요. 모든 말이 두 색을 품고 있고, 상대의 말로도 내 줄을 만들 수 있으니 "누구의 말인가"보다 "어떤 색이 위인가"가 중요해요.' },
    { type: 'cards', items: [
      { title: '세 색, 두 사람', body: '빨강·노랑·파랑 중 두 색이 두 사람의 목표이고, 하나는 아무의 색도 아니에요. 상대가 어떤 색을 피하고 어떤 색을 모으는지 보면 상대의 색을 좁힐 수 있고, 반대로 아무의 색도 아닌 세 번째 색을 섞어 두면 내 색을 숨길 수 있어요.' },
      { title: '말 하나에 두 가능성', body: '말마다 두 색이 있으니, 뒤집기 한 번으로 한 줄이 완성되거나 깨질 수 있어요. 판이 찬 뒤에는 "뒤집으면 완성되는 줄"을 상대보다 먼저 세어 두는 것이 공격이자 수비예요.' },
      { title: '직전 수 보호', body: '상대가 방금 놓은 말은 건드릴 수 없어요. 그래서 위협이 되는 말을 놓으면 한 턴은 보장받지만, 그 다음 턴에는 상대가 뒤집거나 옮겨 막을 수 있어요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '틱택토 · 사목 (Connect Four)', players: '2명', alike: '한 줄을 먼저 만드는 게임이에요.', differs: '말의 주인과 색이 고정돼 있고, 목표가 공개돼 있어요.' },
    { name: '뒤집기 오목 (PUZZLTHINK)', players: '2명', alike: '돌을 뒤집어 판의 색을 바꾸며 줄을 만들어요.', differs: '15×15 오목판이고, 목표 색이 숨겨져 있지 않아요.' },
  ],
}, {
  meta: {
    title: 'Two-Sided Bingo rules — University War 3, round 1 death match',
    description: 'The rules of Two-Sided Bingo (양면 빙고) from University War season 3: a 4×4 board, nine two-coloured pieces (red-yellow, yellow-blue, blue-red), a secret target colour, moving and flipping from the eighth turn, protection for the last piece placed, best of three.',
    keywords: ['Two-Sided Bingo', 'University War 3 death match', 'hidden goal bingo', '대학전쟁3 양면 빙고'],
  },
  title: 'Two-Sided Bingo — University War 3, round 1 death match',
  name: 'Two-Sided Bingo (양면 빙고)',
  lead: 'Place two-coloured pieces on a 4×4 board to complete a line in your secret colour first. Once the board fills, you may move or flip anyone’s pieces.',
  summary: 'Two-coloured pieces, a secret colour, and a race to complete a bingo line.',
  setup: [
    { type: 'list', items: [
      '**Players**: 1:1, best of three.',
      '**Board**: 4×4.',
      '**Pieces**: three each of red–yellow, yellow–blue and blue–red, nine per player; the larger face is the front.',
      '**Target colour**: each player secretly gets a different colour.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Place', body: 'Players alternate placing pieces.' },
      { title: 'From turn 8', body: 'From the first player’s eighth turn, choose place, move or flip.' },
      { title: 'Move', body: 'Slide any piece, whoever’s, to an adjacent empty square.' },
      { title: 'Flip', body: 'Turn any piece over, whoever’s.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**First to a line of your colour on the front faces** (row, column or diagonal) wins.',
      '**Two games of three** keep the team alive.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'The piece the opponent has just placed cannot be moved or flipped.',
      'Each player may play only one of games 1 and 2; only game 3 allows a repeat.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Two-Sided Bingo is **building a line while hiding your colour**. Every piece holds two colours and the opponent’s pieces can complete your line, so what matters is which colour is up, not whose piece it is.' },
    { type: 'cards', items: [
      { title: 'Three colours, two players', body: 'Two of red, yellow and blue are targets; one belongs to nobody. Watching which colour the opponent avoids reveals theirs, and mixing in the neutral colour hides yours.' },
      { title: 'Each piece, two futures', body: 'One flip can complete or break a line. Once the board is full, counting the lines a flip would finish before the opponent does is both attack and defence.' },
      { title: 'The protected piece', body: 'A piece just placed is safe for one turn, so a threat lasts at least that long; after that it can be flipped or moved away.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Tic-tac-toe · Connect Four', players: '2', alike: 'First to make a line.', differs: 'Pieces have fixed owners and colours, and goals are open.' },
    { name: 'Flip Omok (PUZZLTHINK)', players: '2', alike: 'Flip stones to change colours and make lines.', differs: 'A 15×15 board with no hidden target colour.' },
  ],
});

export const betweenNumbers = uwGame({ season: S, slug: 'between-numbers', kind: 'selection', when: round(2), episode: R2, page: 2, related: ['sudoku', 'binairo', 'nonogram'] }, {
  meta: {
    title: '숫자 사이 규칙 — 대학전쟁3 2회전 에이스 선발전, k와 k 사이에 숫자 k개',
    description: '대학전쟁 시즌3 2회전 에이스 선발전 숫자 사이의 규칙을 정리했어요. "k와 k 사이에 숫자가 k개" 조건으로 1부터 7까지 두 개씩 배치하는 퍼즐(랭퍼드 문제), 해가 존재하는 조건과 푸는 순서까지.',
    keywords: ['숫자 사이', '대학전쟁3 숫자 사이', '대학전쟁3 에이스 선발전', '랭퍼드 문제', '대학전쟁 시즌3'],
  },
  title: '숫자 사이 — 대학전쟁3 2회전 에이스 선발전',
  name: '숫자 사이',
  lead: '같은 숫자 두 개 사이에, 그 숫자만큼의 다른 숫자가 끼어 있도록 일렬로 배치해요. 1과 1 사이에는 한 개, 2와 2 사이에는 두 개….',
  summary: '같은 숫자 쌍 사이에 그 수만큼의 숫자가 오도록 배치하는 추론 퍼즐 선발전.',
  setup: [
    { type: 'list', items: [
      '**인원**: 학교마다 두 명씩 나와요.',
      '**퍼즐**: 1부터 7까지의 숫자를 두 개씩 일렬로 놓아요. 일부 칸에는 숫자가 미리 놓여 있어요.',
      '**조건**: 같은 숫자 k 두 개 사이에는 정확히 k개의 숫자가 있어야 해요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '배치', body: '조건을 모두 만족하도록 빈칸을 채워요.' },
      { title: '선발', body: '계열마다 가장 먼저 맞힌 사람이 그 계열의 에이스가 돼요.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['**계열별 1등**이 베네핏 매치(3분할)에 나가요.'] },
  ],
  exceptions: [
    { type: 'list', items: ['정리 자료에 남은 규칙은 위가 전부예요. 실제 문제의 미리 놓인 숫자는 옮기지 않았어요.'] },
  ],
  analysis: [
    { type: 'p', text: '숫자 사이는 수학에서 **랭퍼드 문제**(Langford pairing)로 불리는 퍼즐이에요. 1부터 n까지를 두 개씩, 14칸에 놓는 n = 7의 경우 서로 다른 해가 26가지(좌우 뒤집기를 같은 것으로 보면) 있어요. 미리 놓인 숫자들이 이 중 하나로 좁혀 줘요.' },
    { type: 'cards', items: [
      { title: '큰 수부터', body: '7과 7 사이에는 일곱 개가 들어가야 하니, 7 쌍은 14칸 중 놓일 수 있는 자리가 여섯 가지뿐이에요. 6, 5 순으로 큰 수의 자리를 먼저 정하면 작은 수는 남은 틈에 거의 자동으로 들어가요.' },
      { title: '해가 있는 n', body: '랭퍼드 배치는 n을 4로 나눈 나머지가 0이나 3일 때만 존재해요. 7은 나머지가 3이라 해가 있어요. 같은 규칙을 n = 5나 6으로 내면 풀 수 없는 문제가 돼요.' },
      { title: '홀짝 세기', body: '숫자 k 쌍의 두 위치는 k+1칸 떨어져 있어요. 그래서 k가 짝수면 두 위치의 홀짝이 다르고, 홀수면 같아요. 미리 놓인 숫자와 이 성질을 함께 쓰면 빈칸 후보가 빠르게 줄어요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '랭퍼드 문제 퍼즐', players: '1명', alike: '같은 규칙의 고전 수학 퍼즐이에요. 색깔 블록 쌍으로 만든 장난감도 있어요.', differs: '보통 미리 놓인 숫자 없이 빈 줄에서 시작해요.' },
    { name: '스도쿠', players: '1명', alike: '조건에 맞게 빈칸의 숫자를 논리로 확정해 가요.', differs: '2차원 판에서 중복 금지 조건으로 풀어요.' },
  ],
}, {
  meta: {
    title: 'Between Numbers rules — University War 3, round 2 ace selection',
    description: 'The rules of Between Numbers (숫자 사이) from University War season 3: place two each of 1–7 in a row so that k numbers sit between the two k’s — a Langford pairing — with when solutions exist and how to solve it.',
    keywords: ['Between Numbers', 'University War 3 ace selection', 'Langford pairing', '대학전쟁3 숫자 사이'],
  },
  title: 'Between Numbers — University War 3, round 2 ace selection',
  name: 'Between Numbers (숫자 사이)',
  lead: 'Line up two of each number so that between the two copies of a number there are exactly that many others: one between the 1s, two between the 2s…',
  summary: 'A Langford pairing puzzle: k numbers between the two k’s.',
  setup: [
    { type: 'list', items: [
      '**Players**: two from each university.',
      '**Puzzle**: two each of 1 to 7 in a row, with some squares filled in.',
      '**Condition**: exactly k numbers between the two k’s.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Place', body: 'Fill the blanks so every condition holds.' },
      { title: 'Selection', body: 'The first correct player in each division becomes its ace.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['**The fastest in each division** goes to the benefit match (Three-Way Split).'] },
  ],
  exceptions: [
    { type: 'list', items: ['These are all the rules on record; the actual givens are not reproduced.'] },
  ],
  analysis: [
    { type: 'p', text: 'Between Numbers is the **Langford pairing** of recreational maths. For n = 7 — fourteen places — there are 26 distinct solutions (counting mirror images once); the givens pick out one.' },
    { type: 'cards', items: [
      { title: 'Big numbers first', body: 'The 7s need seven between them, so they fit in only six ways in fourteen places. Fixing 7, then 6 and 5 leaves the small numbers little choice.' },
      { title: 'When solutions exist', body: 'A Langford pairing exists only when n leaves remainder 0 or 3 on division by 4; 7 leaves 3. The same puzzle with n = 5 or 6 has no solution.' },
      { title: 'Parity', body: 'The two k’s are k+1 places apart: for even k their positions differ in parity, for odd k they match. With the givens, this prunes candidates fast.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Langford’s problem', players: '1', alike: 'The classic puzzle with the same rule, also sold as coloured block pairs.', differs: 'Usually starts from an empty row.' },
    { name: 'Sudoku', players: '1', alike: 'Fix blanks by logic under constraints.', differs: 'A 2-D grid with no-repeat rules.' },
  ],
});

export const threeWaySplit = uwGame({ season: S, slug: 'three-way-split', kind: 'benefit', when: round(2), episode: R2, page: 2, related: ['hiddenWord', 'hiddenWordPlus', 'equationSignal'] }, {
  meta: {
    title: '3분할 규칙 — 대학전쟁3 2회전 베네핏 매치, 숫자 이름의 초성으로 세 수 만들기',
    description: '대학전쟁 시즌3 2회전 베네핏 매치 3분할의 규칙을 정리했어요. 한자어 숫자 이름(일·이·삼…)의 초성 카드를 남김없이 써서 합이 타깃 숫자가 되는 세 수 만들기, 버저와 30초, 오답 시 상대의 20초 우선권, 5판 3선승까지.',
    keywords: ['3분할', '대학전쟁3 3분할', '대학전쟁3 베네핏 매치', '초성 게임', '대학전쟁 시즌3'],
  },
  title: '3분할 — 대학전쟁3 2회전 베네핏 매치',
  name: '3분할',
  lead: '"삼백이십" 같은 숫자 이름의 초성만 카드로 주어져요. 그 카드를 하나도 남기지 않고 써서 세 개의 수를 만들고, 세 수의 합이 목표 숫자가 되게 해요.',
  summary: '숫자 이름의 초성 카드를 모두 써서 합이 목표값인 세 수를 만드는 1:1 단어·계산 대결.',
  setup: [
    { type: 'list', items: [
      '**인원**: 각 계열 에이스의 1:1.',
      '**카드**: 한자어 숫자 표기(일, 이, 삼, 사, 오, 육, 칠, 팔, 구, 십, 백, 천…)의 초성 카드 몇 장.',
      '**타깃 숫자**: 판마다 하나.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '조합', body: '주어진 초성 카드를 남는 것 없이 모두 써서 세 개의 수를 만들고, 그 합이 타깃 숫자가 되게 해요.' },
      { title: '버저', body: '먼저 완성한 사람이 버저를 누르고 30초 안에 세 수를 말해요.' },
      { title: '판정', body: '맞으면 1점. 틀리면 상대에게 20초 동안 답할 우선권이 넘어가요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**5판 3선승**이에요.',
      '이긴 사람의 팀이 메인 매치 베네핏(선후공 결정권)을 받았어요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['"영"이나 "일십" 같은 표현은 인정하지 않아요. 10은 "십"으로만 읽어요.'] },
  ],
  analysis: [
    { type: 'p', text: '3분할은 **초성의 모호함**을 이용한 게임이에요. ㅇ은 일·이·오·육, ㅅ은 삼·사·십, ㅊ은 칠·천이 될 수 있지만, ㅍ(팔), ㄱ(구), ㅂ(백)은 하나로 정해져요.' },
    { type: 'cards', items: [
      { title: '확정된 초성부터', body: 'ㅂ이 두 장이면 백 단위가 두 번 들어가요. ㄱ·ㅍ·ㅂ처럼 뜻이 하나인 카드로 뼈대를 세우고, 모호한 ㅇ·ㅅ·ㅊ으로 합을 맞추는 순서가 빨라요. 예를 들어 ㅇ, ㅂ, ㅅ, ㅅ, ㅊ 다섯 장으로 237을 만들라면 "이백 + 삼십 + 칠"이 돼요(설명용 예시).' },
      { title: '자리 단위의 개수', body: 'ㅊ이 천인지 칠인지, ㅅ이 십인지 삼·사인지에 따라 수의 크기가 크게 달라져요. 타깃 숫자의 크기를 보면 천·백·십 단위가 몇 번 필요한지 먼저 정할 수 있어요.' },
      { title: '세 수로 나누기', body: '같은 카드로 여러 분할이 가능할 수 있어요. 합만 맞으면 되니, 큰 수 하나에 단위를 몰고 나머지 두 수를 작게 만드는 편이 계산이 쉬워요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '초성 퀴즈', players: '여러 명', alike: '초성만 보고 원래 말을 떠올려요.', differs: '단어 하나를 맞히고, 계산이 없어요.' },
    { name: '히든 워드 (PUZZLTHINK)', players: '1명', alike: '한국어 글자의 구성으로 숨은 단어를 추리해요.', differs: '숫자나 합 조건이 없어요.' },
  ],
}, {
  meta: {
    title: 'Three-Way Split rules — University War 3, round 2 benefit match',
    description: 'The rules of Three-Way Split (3분할) from University War season 3: use every initial-consonant card of Sino-Korean number words to make three numbers summing to a target, buzz and answer within 30 seconds, a 20-second steal on a miss, first to three wins.',
    keywords: ['Three-Way Split', 'University War 3 benefit match', 'Korean number words game', '대학전쟁3 3분할'],
  },
  title: 'Three-Way Split — University War 3, round 2 benefit match',
  name: 'Three-Way Split (3분할)',
  lead: 'Only the initial consonants of Korean number words are given as cards. Use every card to spell three numbers whose sum is the target.',
  summary: 'Turn initial-consonant cards into three Korean number words that add up to a target.',
  setup: [
    { type: 'list', items: [
      '**Players**: the division aces, one-on-one.',
      '**Cards**: initial consonants of Sino-Korean number words (il, i, sam, sa, o, yuk, chil, pal, gu, sip, baek, cheon…).',
      '**Target**: one per game.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Combine', body: 'Using every card with none left over, form three numbers that add up to the target.' },
      { title: 'Buzz', body: 'The first to finish buzzes and names the three within 30 seconds.' },
      { title: 'Judge', body: 'Right scores 1; wrong gives the opponent a 20-second priority to answer.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**First to three** in a best of five.',
      'The winner’s team got the main-match benefit (choosing the order).',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['Readings such as "yeong" (zero) or "il-sip" are not allowed; ten is read only as "sip".'] },
  ],
  analysis: [
    { type: 'p', text: 'Three-Way Split plays on **ambiguous initials**: ㅇ may be il, i, o or yuk; ㅅ sam, sa or sip; ㅊ chil or cheon — but ㅍ (pal), ㄱ (gu) and ㅂ (baek) are fixed.' },
    { type: 'cards', items: [
      { title: 'Fixed initials first', body: 'Two ㅂ cards mean two hundreds. Build the frame from unambiguous cards, then tune the sum with ㅇ, ㅅ and ㅊ. For example, ㅇ ㅂ ㅅ ㅅ ㅊ making 237 reads i-baek + sam-sip + chil (an illustration).' },
      { title: 'Count the place values', body: 'Whether ㅊ is a thousand or a seven, or ㅅ ten or three, changes sizes hugely; the target’s size tells how many thousands, hundreds and tens you need.' },
      { title: 'Split into three', body: 'Several splits may work; only the sum matters, so load one big number with the units and keep the other two small.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Initial-consonant quizzes (초성 퀴즈)', players: 'Many', alike: 'Recover words from their initial consonants.', differs: 'One word, no arithmetic.' },
    { name: 'Hidden Word (PUZZLTHINK)', players: '1', alike: 'Deduce a hidden word from how Korean letters are built.', differs: 'No numbers or sums.' },
  ],
});

export const exitStrategy3 = uwGame({ season: S, slug: 'exit-strategy-3', kind: 'main', when: round(2), episode: R2, page: 2, related: ['wallgo', 'wallgo2', 'laserJanggi'] }, {
  meta: {
    title: '출구 전략 3 규칙 — 대학전쟁3 2회전 메인 매치, 헌터가 추가된 침묵의 탈출전',
    description: '대학전쟁 시즌3 2회전 메인 매치 출구 전략 3의 규칙을 정리했어요. 계열별 리더 2명과 이동 말 6명, 막힐 때까지 직진하는 이동, 한 칸씩 움직이며 상대를 잡는 헌터, 두 명 탈출 또는 상대 세 명 제거로 승리, 리더와 헌터의 작전 타임, 3판 2선승까지.',
    keywords: ['출구 전략 3', '대학전쟁3 출구 전략', '대학전쟁3 메인 매치', '헌터', '대학전쟁 시즌3'],
  },
  title: '출구 전략 3 — 대학전쟁3 2회전 메인 매치',
  name: '출구 전략 3',
  lead: '시즌마다 돌아온 출구 전략에 "헌터"가 더해졌어요. 다른 말은 막힐 때까지 미끄러지지만, 헌터는 한 칸씩 걸으며 상대 말을 잡아요. 두 명을 먼저 탈출시키거나 상대 셋을 먼저 잡으면 이겨요.',
  summary: '미끄러지는 이동 말과 한 칸씩 걷는 헌터로, 탈출과 사냥 중 하나를 먼저 해내는 계열 대항전.',
  setup: [
    { type: 'list', items: [
      '**인원**: 계열마다 **리더 2명**과 **이동 말 6명**. 이동 말 중 한 명은 **헌터**예요.',
      '**판**: 가운데에 출구가 있는 7×7 판.',
      '**배치**: 출구와 같은 행·열이 아닌 자기 진영에 이동 말 다섯 명을 자유롭게 세우고, 헌터는 정해진 구역에 세워요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '지목', body: '리더가 1분 안에 움직일 이동 말의 번호를 정해요.' },
      { title: '일반 이동', body: '지목된 이동 말이 1분 안에 스스로 방향을 골라 일직선으로 움직여요. 다른 말이나 벽에 닿을 때까지 가요.' },
      { title: '헌터 이동', body: '헌터는 상하좌우로 한 칸씩만 움직이고, 가는 칸에 상대 이동 말이 있으면 잡아서 판에서 바로 없애요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**이동 말 두 명을 먼저 탈출**시키거나, **상대 이동 말 세 명을 먼저 제거**하면 그 라운드를 이겨요.',
      '**세 라운드 중 두 라운드**를 먼저 이긴 계열이 이겨요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '헌터끼리는 서로 잡을 수 없고, 헌터는 출구를 지나가거나 탈출할 수 없어요.',
      '리더와 이동 말은 떨어진 공간에 있어 소통할 수 없고, 시작 뒤 이동 말은 모두 침묵해야 해요.',
      '작전 타임은 라운드마다 두 번, 리더와 헌터가 한 번씩 요청할 수 있어요.',
      '베네핏을 가진 계열이 선후공을 정했어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '출구 전략 3은 **두 가지 승리 조건이 서로를 견제하는** 게임이에요. 탈출을 노리면 말이 출구 쪽으로 몰리고, 몰린 말은 헌터의 사냥감이 돼요.' },
    { type: 'cards', items: [
      { title: '헌터는 느린 위협', body: '헌터는 한 칸씩만 움직이니 멀리서 미끄러져 오는 이동 말을 쫓아가지는 못해요. 대신 출구 근처처럼 이동 말이 멈춰야 하는 자리를 지키면 강해져요. 헌터가 출구 위를 지날 수 없다는 규칙이 그 자리를 더 좁혀요.' },
      { title: '헌터의 작전 타임', body: '시즌2와 달리 판 위의 헌터도 작전 타임을 부를 수 있어요. 판을 가장 가까이서 보는 사람이 한 번은 리더와 말을 맞출 수 있다는 뜻이라, 헌터 자리는 판을 가장 잘 읽는 사람에게 맡기는 게 좋아요.' },
      { title: '벽이 되는 말', body: '이동 말이 미끄러지다 멈추려면 막아 줄 무언가가 필요해요. 내 편 말은 출구로 가는 발판이 되지만, 헌터 옆에 세운 말은 그대로 사냥감이 돼요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '리코셰 로봇 (Ricochet Robots)', players: '1명 이상', alike: '막힐 때까지 미끄러지는 이동과, 다른 말을 멈춤 지점으로 쓰는 길 찾기예요.', differs: '잡는 말이나 상대 팀이 없어요.' },
    { name: '레이저 장기 (PUZZLTHINK)', players: '2명', alike: '판 위 말들의 위치가 서로의 공격과 수비를 결정해요.', differs: '레이저 반사로 잡고, 미끄러지는 이동이 없어요.' },
  ],
  note: '헌터를 세우는 구역과 다른 장애물의 위치는 그림으로만 남아 있어 적지 않았어요.',
}, {
  meta: {
    title: 'Exit Strategy 3 rules — University War 3, round 2 main match',
    description: 'The rules of Exit Strategy 3 (출구 전략 3) from University War season 3: two leaders and six movers per division, sliding moves until blocked, a hunter that walks one square and captures, win by two escapes or three captures, timeouts for leader and hunter, best of three.',
    keywords: ['Exit Strategy 3', 'University War 3 main match', 'hunter piece', '대학전쟁3 출구 전략 3'],
  },
  title: 'Exit Strategy 3 — University War 3, round 2 main match',
  name: 'Exit Strategy 3 (출구 전략 3)',
  lead: 'The recurring Exit Strategy adds a hunter. Ordinary movers slide until blocked; the hunter walks one square at a time and captures. Get two out first, or take three of theirs first.',
  summary: 'Sliding movers and a one-step hunter: escape or capture first, division against division.',
  setup: [
    { type: 'list', items: [
      '**Players**: per division, **two leaders** and **six movers**, one of whom is the **hunter**.',
      '**Board**: 7×7 with the exit in the centre.',
      '**Set-up**: five movers anywhere in your own half outside the exit’s row and column; the hunter in its marked zone.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Call', body: 'A leader names a mover’s number within a minute.' },
      { title: 'Ordinary move', body: 'That mover picks a direction within a minute and slides until stopped by another piece or a wall.' },
      { title: 'Hunter move', body: 'The hunter steps one square orthogonally; an enemy mover on that square is captured and removed.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**Two of your movers escape first**, or **three enemy movers are removed first**.',
      '**Two rounds of three** win.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Hunters cannot capture each other and cannot cross or leave by the exit.',
      'Leaders and movers are in separate rooms with no contact; movers stay silent once play starts.',
      'Two timeouts per round: one for a leader and one for the hunter.',
      'The benefit holder chose who started.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Exit Strategy 3 sets **two win conditions against each other**: going for the exit bunches movers near it, and bunched movers are the hunter’s prey.' },
    { type: 'cards', items: [
      { title: 'A slow threat', body: 'The hunter walks one square, so it cannot chase sliding movers across the board; it is strong guarding the squares where movers must stop, such as around the exit, and it cannot cross the exit itself.' },
      { title: 'The hunter’s timeout', body: 'Unlike season 2, the hunter on the board can call a timeout, so the person closest to the action can sync with the leaders once. Give the role to the best board-reader.' },
      { title: 'Pieces as walls', body: 'A sliding mover needs something to stop against. A teammate is a stepping stone to the exit, but one parked next to the enemy hunter is prey.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Ricochet Robots', players: '1+', alike: 'Slide until blocked, using pieces as stoppers.', differs: 'No capturing piece or opposing team.' },
    { name: 'Laser Janggi (PUZZLTHINK)', players: '2', alike: 'Piece positions set both attack and defence.', differs: 'Captures by laser; no sliding.' },
  ],
  note: 'The hunter’s starting zone and any other obstacles survive only as diagrams and are not described.',
});

export const riddlePoker = uwGame({ season: S, slug: 'riddle-poker', kind: 'death', when: round(2), episode: R2, page: 2, related: ['mysterySign', 'propositionGo', 'indianPoker'] }, {
  meta: {
    title: '수수께끼 포커 규칙 — 대학전쟁3 2회전 데스 매치, 1등 조합만 보고 숨은 규칙 찾기',
    description: '대학전쟁 시즌3 2회전 데스 매치 수수께끼 포커의 규칙을 정리했어요. 1–9 카드 두 세트로 두 장씩 내는 조합, 진행자의 네 번째 조합, 숨은 승리 규칙에 따른 1등 조합 공개, 언제든 내는 비공개 정답과 오답 시 2턴 제한, 두 라운드를 먼저 이기면 생존까지.',
    keywords: ['수수께끼 포커', '대학전쟁3 수수께끼 포커', '대학전쟁3 데스 매치', '규칙 추리 게임', '대학전쟁 시즌3'],
  },
  title: '수수께끼 포커 — 대학전쟁3 2회전 데스 매치',
  name: '수수께끼 포커',
  lead: '두 장씩 카드 조합을 내면, 숨은 규칙으로 따졌을 때 어느 조합이 1등인지만 알려 줘요. 그 결과만으로 이 판의 승리 규칙을 먼저 알아내요.',
  summary: '두 장씩 낸 카드 조합 중 "1등"만 알려 주는 결과로 숨은 승리 규칙을 먼저 맞히는 팀 추리.',
  setup: [
    { type: 'list', items: [
      '**인원**: 데스 매치 세 팀.',
      '**카드**: 팀마다 1–9 숫자 카드 두 세트. 매 턴 다시 쓸 수 있어요.',
      '**규칙**: 라운드마다 미리 정해진 숨은 승리 규칙이 하나 있어요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '조합 내기', body: '정해진 순서대로 팀마다 1분 안에 카드 두 장의 조합을 내요. 진행자가 네 번째 조합을 내요.' },
      { title: '1등 공개', body: '네 조합 중 숨은 규칙에 따른 1등 조합만 공개돼요.' },
      { title: '작전과 정답', body: '공개 뒤 2분의 작전 시간이 있고, 정답은 언제든 횟수 제한 없이 낼 수 있어요. 낸 정답은 다른 팀에게 보이지 않아요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '규칙을 맞히면 그 라운드를 이겨요. **두 라운드를 가장 먼저** 이긴 팀은 탈락에서 벗어나요.',
      '남은 두 팀이 계속해서, **두 라운드를 먼저 이기지 못한 팀**이 탈락해요. 라운드는 최대 다섯이에요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '다른 팀과 위치와 숫자가 모두 같은 조합은 낼 수 없어요.',
      '오답을 내면 2턴 동안 정답을 낼 수 없어요.',
      '두 팀만 남으면 선후공이 번갈아 두 번씩, 모두 네 조합을 내요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '수수께끼 포커는 **실험을 설계해 법칙을 찾는** 게임이에요. 한 턴에 얻는 정보는 "넷 중 무엇이 1등인가" 하나뿐이니, 어떤 조합을 내느냐가 곧 가설을 시험하는 방법이에요.' },
    { type: 'cards', items: [
      { title: '가설을 가르는 조합', body: '"합이 큰 쪽?"과 "곱이 큰 쪽?"을 구분하려면 합은 크지만 곱은 작은 조합(9와 1)과 그 반대(5와 5)를 함께 내야 해요. 두 가설이 다른 답을 내는 조합이 좋은 실험이에요.' },
      { title: '위치도 변수', body: '위치와 숫자가 같은 조합을 금지한다는 건, 같은 두 숫자라도 순서가 다르면 다른 조합이라는 뜻이에요. "앞 카드가 더 큰가" 같은 순서 규칙도 후보에 넣어야 해요.' },
      { title: '남의 실험을 공짜로', body: '모든 팀의 조합과 1등 결과는 모두가 봐요. 다른 팀의 조합도 내 가설을 시험하는 데이터예요. 내 정답은 비공개이니, 확신이 서면 오답 벌칙(2턴)을 감수하고 일찍 내는 것도 방법이에요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '일루시스 · 엘류시스 (Eleusis)', players: '4–8명', alike: '딜러가 정한 숨은 규칙을 카드 결과만 보고 추리해요.', differs: '카드가 규칙에 맞는지 하나씩 판정받고, 1등만 알려 주는 방식이 아니에요.' },
    { name: '미스터리 사인 (PUZZLTHINK)', players: '1명 이상', alike: '결과만 보고 숨은 판정 규칙을 먼저 알아내요.', differs: 'PUZZLTHINK의 오리지널 규칙 추리 게임이에요.' },
  ],
  note: '각 라운드의 실제 승리 규칙은 적지 않았어요.',
}, {
  meta: {
    title: 'Riddle Poker rules — University War 3, round 2 death match',
    description: 'The rules of Riddle Poker (수수께끼 포커) from University War season 3: two-card combinations from two sets of 1–9, a fourth from the host, only the winning combination revealed by a hidden rule, private guesses at any time with a two-turn lockout for misses, two rounds to be safe.',
    keywords: ['Riddle Poker', 'University War 3 death match', 'hidden rule deduction', '대학전쟁3 수수께끼 포커'],
  },
  title: 'Riddle Poker — University War 3, round 2 death match',
  name: 'Riddle Poker (수수께끼 포커)',
  lead: 'Each team plays a two-card combination and you learn only which one wins under a hidden rule. From those results alone, be first to name the rule.',
  summary: 'Deduce a hidden winning rule from which two-card combination comes first each turn.',
  setup: [
    { type: 'list', items: [
      '**Players**: the three death-match teams.',
      '**Cards**: two sets of 1–9 per team, reusable every turn.',
      '**Rule**: each round has one predetermined hidden winning rule.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Play', body: 'In a fixed order, each team plays a two-card combination within a minute; the host plays a fourth.' },
      { title: 'Winner shown', body: 'Only the combination that ranks first under the hidden rule is revealed.' },
      { title: 'Think and guess', body: 'Two minutes of discussion follow; guesses may be submitted at any time and as often as you like, unseen by others.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'Naming the rule wins the round. **The first team to win two rounds** is safe.',
      'The other two play on, and **the one that fails to reach two first** is eliminated; at most five rounds.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'A combination identical to another team’s in both positions and numbers is not allowed.',
      'A wrong guess bars you from guessing for two turns.',
      'With two teams left, each plays two combinations in alternation, four in all.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Riddle Poker is **designing experiments to find a law**. A turn yields one fact — which of four wins — so the combination you play is how you test a hypothesis.' },
    { type: 'cards', items: [
      { title: 'Split the hypotheses', body: 'To tell "bigger sum" from "bigger product", play a combination with a big sum but small product (9 and 1) alongside the reverse (5 and 5). Good experiments are those where hypotheses disagree.' },
      { title: 'Position matters', body: 'Banning identical position-and-number combinations implies order counts, so rules like "the first card is larger" belong on the list.' },
      { title: 'Free experiments', body: 'Everyone sees every combination and result, so other teams’ plays test your hypotheses too. Guesses are private, so once confident it can pay to guess early despite the two-turn penalty.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Eleusis', players: '4–8', alike: 'Deduce a dealer’s secret rule from card results.', differs: 'Each card is judged right or wrong, not ranked against others.' },
    { name: 'Mystery Sign (PUZZLTHINK)', players: '1+', alike: 'Find a hidden judging rule from results alone.', differs: 'PUZZLTHINK’s original rule-deduction game.' },
  ],
  note: 'The actual rules used in each round are not given here.',
});
