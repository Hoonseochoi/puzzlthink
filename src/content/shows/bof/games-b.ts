// 베팅 온 팩트 rounds 5–7 and the final: 팩트갤러리, 오피니언 리더, 팩트콤보 챌린지, 캐스팅보트.
import { bofGame } from './shared';

export const factGallery = bofGame('fact-gallery', 'main', { ko: '5라운드', en: 'Round 5' }, { ko: '5화', en: 'Episode 5' }, ['hiddenWord', 'mysterySign'], {
  meta: {
    title: '팩트갤러리 규칙 — 베팅 온 팩트 5라운드, 포토뉴스 20장 중 진짜 3장 찾아 탈출',
    description: '웨이브 「베팅 온 팩트」 5라운드 팩트갤러리의 규칙을 정리했어요. 1위가 정하는 2인 팀, 포토뉴스 20개, 카드 3장 제출과 "가짜 몇 개" 피드백, 5분마다 한 번, 제한 100분, 탈출 순위 보상과 실패 시 −2,000, 700코인 힌트. 마스터마인드식 풀이법까지.',
    keywords: ['팩트갤러리', '베팅 온 팩트 팩트갤러리', '베팅 온 팩트 5라운드', '방탈출 게임', '마스터마인드'],
  },
  title: '팩트갤러리 — 베팅 온 팩트 5라운드',
  name: '팩트갤러리',
  lead: '방에 걸린 포토뉴스 20개 가운데 진짜는 3개. 세 장을 골라 내면 "그중 가짜가 몇 개인지"만 알려 줘요.',
  summary: '포토뉴스 20개 중 진짜 3개를 찾아야 나갈 수 있는 방탈출. 틀리면 가짜 개수만 알려 줘요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 8명, 두 명씩 4팀. 팀 구성은 라운드 직전 **코인 1위 플레이어가 혼자 격리된 채** 모두 정해요.',
      '**방**: 팀마다 격리된 방 하나. 모든 방에 같은 포토뉴스 20개가 걸려 있어요.',
      '**카드**: 포토뉴스마다 그에 맞는 작은 카드가 있고, 카드꽂이에 세 장을 꽂아 제출해요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '고르기', body: '진짜라고 생각하는 포토뉴스 3개의 카드를 카드꽂이에 꽂고 확인 버튼을 눌러요.' },
      { title: '판정', body: '세 장이 모두 진짜면 갤러리를 탈출해요. 한 장이라도 가짜가 있으면 탈출하지 못하고, **세 장 중 가짜가 몇 장인지**만 알려 줘요.' },
      { title: '다시 제출', body: '틀린 뒤에는 5분을 기다렸다가 다시 낼 수 있고, 이후 5분마다 한 번씩 새 답을 내요.' },
      { title: '제한 시간', body: '탈출 제한 시간은 모두 100분이에요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**탈출한 순서**대로 팀원 각자에게 코인을 차등 지급해요(방송에서는 1등 2,000, 2등 1,000, 3등 700코인).',
      '100분 안에 나가지 못한 팀은 순위와 상관없이 팀원 각자 **2,000코인을 잃어요**.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '여섯 번째 제출 전에 힌트를 살 기회가 있었어요. 700코인을 내면 직전에 낸 오답 가운데 어느 카드가 가짜인지 알려 줘요. 단, 아직 탈출하지 못한 **다른 모든 팀이 동의해야** 해요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '팩트갤러리는 뉴스 판단에 **마스터마인드식 추리**를 얹은 게임이에요. 감으로 세 장을 고른 다음부터는 피드백을 이용한 논리가 승부를 가려요.' },
    { type: 'cards', items: [
      { title: '경우의 수', body: '20장에서 3장을 고르는 방법은 1,140가지예요. 제출 기회는 최대 20번 남짓이니, 감만으로 맞히긴 어렵고 피드백을 써야 해요.' },
      { title: '한 장씩 바꾸기', body: '"가짜 1장"을 받았다면 세 장 중 한 장만 바꿔 다시 내 보세요. 가짜 수가 0이 되면 탈출, 2가 되면 새로 넣은 카드가 가짜, 그대로 1이면 뺀 카드와 넣은 카드가 같은 편(둘 다 진짜거나 둘 다 가짜)이에요. 이렇게 하면 제출 한 번마다 카드 하나의 정체가 좁혀져요.' },
      { title: '"가짜 3장"도 정보', body: '세 장이 모두 가짜라는 답은 그 세 장을 한 번에 지울 수 있다는 뜻이에요. 확신이 없는 카드 세 장을 묶어 시험해 보는 것도 방법이에요.' },
      { title: '힌트는 협상 문제', body: '700코인 힌트는 다른 팀 모두의 동의가 필요해요. 남은 팀들이 서로 도움이 될 때만 성사되므로, 앞선 팀은 거절할 이유가 있어요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '마스터마인드 (Mastermind)', players: '2명', alike: '숨은 조합을 추측하고, 몇 개가 맞았는지라는 피드백으로 답을 좁혀 가요.', differs: '마스터마인드는 색과 위치를 맞히고, 진짜·가짜 판단이 없어요.' },
    { name: 'EXIT: 더 게임', players: '1–4명', alike: '제한 시간 안에 단서를 풀어 방을 빠져나가는 협력 게임이에요.', differs: 'EXIT는 정해진 퍼즐을 풀고, 다른 팀과 순위를 다투지 않아요.' },
  ],
  note: '포토뉴스 내용은 옮기지 않았어요. 탈출 순위별 보상은 방송 결과에서 확인한 값이에요.',
}, {
  meta: {
    title: 'Fact Gallery rules — Betting on Fact round 5, find the 3 real photos of 20',
    description: 'The rules of Fact Gallery (팩트갤러리), round 5 of Wavve’s Betting on Fact: pairs chosen by the coin leader, twenty photo stories, three-card guesses answered with the number of fakes, one guess every five minutes, 100 minutes, escape-order rewards, −2,000 for failing, a 700-coin hint — and a Mastermind way to solve it.',
    keywords: ['Fact Gallery', 'Betting on Fact round 5', 'escape room game', 'Mastermind'],
  },
  title: 'Fact Gallery — Betting on Fact round 5',
  name: 'Fact Gallery',
  lead: 'Three of the twenty photo stories on the walls are real. Submit three cards and you are told only how many of them are fake.',
  summary: 'An escape room: find the three real photo stories among twenty, told only how many fakes each guess holds.',
  setup: [
    { type: 'list', items: [
      '**Players**: 8, in four pairs — **chosen entirely by the coin leader**, alone and isolated.',
      '**Rooms**: one isolated room per pair, each with the same twenty photo stories.',
      '**Cards**: a small card per story; three go in a holder to submit.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Pick', body: 'Put the cards of the three stories you think are real in the holder and press check.' },
      { title: 'Judge', body: 'All three real: you escape. Otherwise you stay and are told **how many of the three are fake**.' },
      { title: 'Again', body: 'After a miss, wait five minutes; from then on one new answer every five minutes.' },
      { title: 'Time', body: 'The room closes after 100 minutes.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'Coins to each member **by escape order** (on the show 2,000, 1,000 and 700).',
      'Pairs still inside after 100 minutes **lose 2,000 coins each**.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Before the sixth submission a hint was offered: for 700 coins, learn which card of your last wrong answer is fake — only if **every other pair still inside agrees**.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Fact Gallery adds **Mastermind-style deduction** to news judgement: after a first guess on instinct, logic on the feedback decides it.' },
    { type: 'cards', items: [
      { title: 'The numbers', body: 'There are 1,140 ways to choose 3 of 20 and only about twenty submissions, so guessing alone will not do — use the feedback.' },
      { title: 'Swap one card at a time', body: 'After “one fake”, change a single card. Zero: out. Two: the new card is fake. Still one: the removed and added cards are alike (both real or both fake). Each submission pins down a card.' },
      { title: '“Three fakes” is useful too', body: 'It clears three cards at once, so bundling three doubtful cards into one test can pay.' },
      { title: 'The hint is a negotiation', body: 'It needs every other pair’s consent, and a pair ahead has every reason to refuse.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Mastermind', players: '2', alike: 'Guess a hidden combination and narrow it with “how many are right” feedback.', differs: 'Colours and positions, with no real-or-fake judgement.' },
    { name: 'EXIT: The Game', players: '1–4', alike: 'Solve clues against the clock to escape.', differs: 'Set puzzles, with no ranking against other teams.' },
  ],
  note: 'The photo stories are not reproduced. Escape-order rewards are the amounts paid on the show.',
});

export const opinionLeader = bofGame('opinion-leader', 'main', { ko: '6라운드', en: 'Round 6' }, { ko: '6–7화', en: 'Episodes 6–7' }, ['indianPoker', 'hiddenWordLiar'], {
  meta: {
    title: '오피니언 리더 규칙 — 베팅 온 팩트 6라운드, 리더를 골라 베팅하기',
    description: '웨이브 「베팅 온 팩트」 6라운드 오피니언 리더의 규칙을 정리했어요. 코인 1·2위가 리더, 헤드라인만 보고 내리는 리더의 판정, 리더를 골라 꾸리는 팀, 20분 토론, 개인 비공개 베팅, 팀 최소 3,000코인, 맞히면 두 배, 둘 다 맞히면 베팅 총액이 큰 팀만 배당.',
    keywords: ['오피니언 리더', '베팅 온 팩트 오피니언 리더', '베팅 온 팩트 6라운드', '베팅 게임'],
  },
  title: '오피니언 리더 — 베팅 온 팩트 6라운드',
  name: '오피니언 리더',
  lead: '두 리더가 헤드라인 한 줄만 보고 진짜인지 가짜인지 먼저 정해요. 나머지는 그 판정을 보고 어느 리더 편에 설지 고른 뒤 코인을 걸어요.',
  summary: '코인 상위 두 명이 리더가 되어 먼저 판정하고, 나머지가 리더를 골라 팀을 짠 뒤 각자 베팅하는 3판짜리 라운드.',
  setup: [
    { type: 'list', items: [
      '**인원**: 8명. 판마다 리더 2명과 팀원 6명.',
      '**리더**: 판이 시작될 때 개인 누적 코인 1·2위가 새 리더가 돼요.',
      '**판 수**: 3판, 판마다 뉴스 하나.',
      '이 날부터는 라운드가 끝나도 개인 누적 코인을 알려 주지 않았어요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '리더의 판정', body: '두 리더는 각자 따로 방에 들어가 **헤드라인만** 보고 진짜인지 가짜인지 정해요.' },
      { title: '리더 고르기', body: '나머지 플레이어는 두 리더의 판정을 확인한 뒤, 함께할 리더를 골라 팀을 이뤄요.' },
      { title: '20분 토론', body: '팀별로 이동해 뉴스 본문을 읽고 20분 동안 토론해 팀의 답을 정해요. 리더와 팀원의 의견이 다르면 **리더의 의견**을 따라요.' },
      { title: '베팅', body: '한 명씩 베팅룸에 들어가 원하는 만큼 코인을 몰래 걸어요.' },
      { title: '정산', body: '맞힌 팀의 팀원은 각자 건 금액의 2배를 돌려받아요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '판마다 맞힌 팀의 베팅이 두 배가 돼요.',
      '**두 팀이 모두 최소 금액을 채우고 둘 다 맞혔다면, 베팅 총액이 더 큰 팀만** 배당을 받아요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '한 팀의 베팅 총액은 판마다 **최소 3,000코인**이어야 해요. 못 채우면 그 팀 리더가 2,000코인을 잃어요.',
      '틀린 팀의 베팅은 잃는 것으로 진행됐어요(방송의 코인 변동 기준).',
      '이 날 페이커에게는 "모든 플레이어가 이 라운드에서 얻는 코인 합계가 5,000을 넘지 않게 하라"는 히든 미션이 주어졌고, 플레이어는 코인의 20%를 내고 그 내용을 알 수 있었어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '오피니언 리더는 **누구의 판단을 믿을지에 거는 게임**이에요. 정답만큼이나 "어느 팀에 몇 명이 모이느냐"가 배당을 바꿔요.' },
    { type: 'cards', items: [
      { title: '리더의 판정은 정보예요', body: '리더는 헤드라인만 보고 정하지만, 팀원은 그 판정을 본 뒤 고를 수 있어요. 두 리더가 같은 답이면 어느 편을 골라도 답은 같으니, 베팅 총액 경쟁에서 이길 팀을 고르는 게 핵심이에요.' },
      { title: '둘 다 맞으면 큰 쪽만', body: '같은 답의 두 팀이 모두 맞히면 베팅 총액이 큰 팀만 배당을 받아요. 작은 팀에 섰다면 맞혀도 소용없을 수 있어서, 사람이 많고 코인이 많은 쪽으로 쏠리는 힘이 생겨요.' },
      { title: '리더에게는 최소 금액이 부담', body: '팀이 3,000코인을 못 채우면 리더만 2,000코인을 잃어요. 그래서 리더는 팀원을 모으고 베팅을 설득해야 하고, 팀원은 그 점을 협상 카드로 쓸 수 있어요.' },
      { title: '얼마나 걸까', body: '건 금액은 맞으면 두 배, 틀리면 잃으니, 맞힐 확률이 p일 때 건 금액 1당 기댓값은 2p − 1이에요. 확률이 반을 넘을 때만 크게 거는 게 맞아요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '위츠 앤 웨이저스 (Wits & Wagers)', players: '3–7명', alike: '자기 답이 아니어도, 맞을 것 같은 답에 칩을 걸어 배당을 받아요.', differs: '숫자 퀴즈이고, 리더나 팀 베팅 총액 경쟁이 없어요.' },
    { name: '카멜 업 (Camel Up)', players: '2–8명', alike: '남이 만드는 결과에 베팅하고, 일찍 건 사람이 더 유리해요.', differs: '낙타 경주의 순위에 걸고, 결과는 주사위로 정해져요.' },
  ],
  note: '판마다 나온 헤드라인은 옮기지 않았어요.',
}, {
  meta: {
    title: 'Opinion Leader rules — Betting on Fact round 6, pick a leader and bet',
    description: 'The rules of Opinion Leader (오피니언 리더), round 6 of Wavve’s Betting on Fact: the top two in coins lead, call a headline real or fake, others choose a leader, 20 minutes of debate, secret individual bets, a 3,000-coin team minimum, double back for a hit, and only the bigger team paid when both are right.',
    keywords: ['Opinion Leader', 'Betting on Fact round 6', 'betting game'],
  },
  title: 'Opinion Leader — Betting on Fact round 6',
  name: 'Opinion Leader',
  lead: 'Two leaders call a headline real or fake from one line alone. Everyone else sees the calls, picks a leader and stakes coins.',
  summary: 'The top two in coins call it first; the rest choose a leader’s team and bet privately, over three hands.',
  setup: [
    { type: 'list', items: [
      '**Players**: 8 — two leaders and six followers each hand.',
      '**Leaders**: the top two in total coins at the start of each hand.',
      '**Hands**: three, one news item each.',
      'From this day on, coin totals were no longer announced after rounds.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Leaders call', body: 'Each leader, alone, sees **only the headline** and calls it real or fake.' },
      { title: 'Choose a leader', body: 'The others see both calls and join a leader’s team.' },
      { title: 'Twenty minutes', body: 'Each team reads the full article and debates; where leader and team differ, **the leader’s call stands**.' },
      { title: 'Bets', body: 'One by one, players enter the betting room and stake coins privately.' },
      { title: 'Settle', body: 'Members of a correct team get twice their stake back.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'Correct teams’ stakes double each hand.',
      '**If both teams meet the minimum and both are right, only the team with the larger total** is paid.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'A team must stake **at least 3,000 coins** in total each hand, or its leader loses 2,000.',
      'Stakes on a wrong call were lost (as the coin changes on the show indicate).',
      'That day the faker had a hidden mission — keep everyone’s combined gain from the round under 5,000 coins — which players could learn for 20% of their coins.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Opinion Leader is **a bet on whose judgement to trust** — and on how many people end up on each side.' },
    { type: 'cards', items: [
      { title: 'The leaders’ calls are information', body: 'Followers choose after seeing both calls. If the leaders agree, the answer is the same either way, so the real choice is which team will out-stake the other.' },
      { title: 'Both right, only the bigger wins', body: 'Being right on the smaller team may pay nothing, which pulls players toward the side with more people and more coins.' },
      { title: 'The minimum weighs on leaders', body: 'Only the leader pays if the team falls short of 3,000, so leaders must recruit and persuade — and followers can bargain with that.' },
      { title: 'How much to stake', body: 'A stake doubles or vanishes, so per coin the expectation is 2p − 1 for a hit chance p: stake big only above even odds.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Wits & Wagers', players: '3–7', alike: 'You may bet on an answer that is not your own.', differs: 'Numeric trivia, with no leaders or team totals.' },
    { name: 'Camel Up', players: '2–8', alike: 'Betting on outcomes others drive, early bets paying more.', differs: 'A camel race settled by dice.' },
  ],
  note: 'The headlines are not reproduced.',
});

export const factCombo = bofGame('fact-combo-challenge', 'main', { ko: '7라운드', en: 'Round 7' }, { ko: '7화', en: 'Episode 7' }, ['hiddenWordLiar', 'russianRoulette'], {
  meta: {
    title: '팩트콤보 챌린지 규칙 — 베팅 온 팩트 7라운드, 연속 정답이 쌓이는 O·X',
    description: '웨이브 「베팅 온 팩트」 7라운드 팩트콤보 챌린지의 규칙을 정리했어요. 헤드라인만 보고 O·X 단상 고르기, 20문제, 정답 300코인에 콤보마다 300씩 증가, 오답은 손해 없이 콤보 초기화, 최다 콤보 2,000코인 보너스. 콤보 점수 계산까지.',
    keywords: ['팩트콤보 챌린지', '베팅 온 팩트 팩트콤보', '베팅 온 팩트 7라운드', 'OX 퀴즈'],
  },
  title: '팩트콤보 챌린지 — 베팅 온 팩트 7라운드',
  name: '팩트콤보 챌린지',
  lead: '헤드라인 한 줄을 보고 O와 X 중 하나의 단상에 올라서요. 연속으로 맞힐수록 한 문제의 값이 커져요.',
  summary: '헤드라인만 보고 진위를 O·X로 고르는 개인전. 연속 정답(콤보)마다 보상이 300코인씩 커져요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 8명, 개인전.',
      '**문제**: 뉴스 헤드라인 20개. 본문은 보여 주지 않아요.',
      '**단상**: 진짜라고 보면 O, 가짜라고 보면 X 단상.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '헤드라인', body: '헤드라인이 하나 공개돼요.' },
      { title: '단상 고르기', body: '각자 O 또는 X 단상에 올라가요. 다른 사람이 어디에 서는지 볼 수 있어요.' },
      { title: '정답', body: '맞히면 300코인을 받고 콤보가 하나 쌓여요. 연속으로 맞힐 때마다 보상이 300코인씩 커져요(300, 600, 900, …).' },
      { title: '오답', body: '코인은 그대로이고 콤보만 끊겨, 다음 정답은 다시 300코인부터 시작해요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '20문제 동안 모은 코인이 각자의 결과예요.',
      '**가장 긴 콤보**를 기록한 사람(공동 포함)은 2,000코인을 더 받아요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['틀려도 코인을 잃지 않으므로, 어느 문제든 둘 중 하나를 고르는 게 손해가 없어요.'] },
  ],
  analysis: [
    { type: 'p', text: '팩트콤보 챌린지는 점수가 **연속 정답의 제곱에 가깝게** 늘어나는 게임이에요.' },
    { type: 'cards', items: [
      { title: '콤보 점수', body: '연속으로 n개를 맞히면 300 × (1 + 2 + … + n) = 150 × n × (n + 1)코인이에요. 10연속이면 16,500, 5연속 두 번이면 9,000. 같은 10개를 맞혀도 끊기지 않은 쪽이 거의 두 배예요.' },
      { title: '오답의 진짜 비용', body: '오답 자체는 0코인이지만, 끊긴 콤보가 다음 문제들의 값을 다시 300으로 떨어뜨려요. 콤보가 길수록 한 문제의 무게가 커지니, 긴 콤보 중에는 쉬운 판단에서도 한 번 더 확인할 가치가 있어요.' },
      { title: '남 따라가기', body: '단상에 서는 모습이 보이므로 다수를 따라갈 수도 있어요. 하지만 다수와 함께 틀리면 모두의 콤보가 같이 끊기니, 따라가서는 남보다 앞서기 어려워요. 앞선 사람을 잡으려면 갈리는 문제에서 자기 판단을 밀어야 해요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '팩트 오어 크랩 (Fact or Crap)', players: '2명 이상', alike: '문장 하나만 보고 사실인지 아닌지 고르는 게임이에요.', differs: '연속 정답 보너스가 없어요.' },
    { name: '타임라인 (Timeline)', players: '2–8명', alike: '연속으로 맞히는 흐름이 승부를 가르는 상식 게임이에요.', differs: '사건의 시간 순서를 맞히고, 점수가 콤보로 커지지 않아요.' },
  ],
  note: '문제로 나온 헤드라인은 옮기지 않았어요.',
}, {
  meta: {
    title: 'Fact Combo Challenge rules — Betting on Fact round 7, true-or-false streaks',
    description: 'The rules of the Fact Combo Challenge (팩트콤보 챌린지), round 7 of Wavve’s Betting on Fact: stand on O or X from a headline alone, twenty questions, 300 coins for a hit rising 300 per streak, no loss for a miss but the streak resets, and 2,000 for the longest streak — with the streak arithmetic.',
    keywords: ['Fact Combo Challenge', 'Betting on Fact round 7', 'true or false quiz'],
  },
  title: 'Fact Combo Challenge — Betting on Fact round 7',
  name: 'Fact Combo Challenge',
  lead: 'From one headline, step onto O or X. The longer your run of correct answers, the more each answer pays.',
  summary: 'An individual true-or-false round on headlines alone; each consecutive hit pays 300 coins more.',
  setup: [
    { type: 'list', items: [
      '**Players**: 8, each for themselves.',
      '**Questions**: twenty headlines, no article text.',
      '**Platforms**: O for real, X for fake.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Headline', body: 'One headline is shown.' },
      { title: 'Stand', body: 'Each player steps onto O or X, in view of the others.' },
      { title: 'Hit', body: '300 coins and a streak; each further consecutive hit pays 300 more (300, 600, 900 …).' },
      { title: 'Miss', body: 'Coins stay, the streak resets, and the next hit pays 300 again.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'Coins earned over twenty questions are each player’s result.',
      '**The longest streak** (ties included) earns another 2,000.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['A miss costs nothing, so every question is worth answering.'] },
  ],
  analysis: [
    { type: 'p', text: 'Scores grow **roughly with the square of the streak**.' },
    { type: 'cards', items: [
      { title: 'Streak arithmetic', body: 'A run of n pays 300 × (1 + 2 + … + n) = 150 × n × (n + 1): ten in a row is 16,500, two runs of five only 9,000 — the same ten hits, nearly half the coins.' },
      { title: 'The real cost of a miss', body: 'A miss pays nothing but drops the next answers back to 300. The longer the run, the more a single answer weighs.' },
      { title: 'Following the crowd', body: 'You can see where others stand, but missing together breaks everyone’s streak alike. To pass someone ahead, back your own call on the split questions.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Fact or Crap', players: '2+', alike: 'True or false from a single statement.', differs: 'No streak bonus.' },
    { name: 'Timeline', players: '2–8', alike: 'A run of correct calls decides it.', differs: 'Ordering events in time; scores do not compound.' },
  ],
  note: 'The headlines are not reproduced.',
});

export const castingVote = bofGame('casting-vote', 'final', { ko: '파이널 라운드', en: 'Final round' }, { ko: '8화', en: 'Episode 8' }, ['hiddenWordLiar', 'blackWhite'], {
  meta: {
    title: '캐스팅보트 규칙 — 베팅 온 팩트 파이널, 다수 편에 설까 정답 편에 설까',
    description: '웨이브 「베팅 온 팩트」 파이널 라운드 캐스팅보트의 규칙을 정리했어요. O·X·△ 단상, 포섭 시간, 최종 O·X 선택, 다수 진영 ±6,000, 소수 진영 0 또는 −2,000, 3판. 다수 편에 서는 게 이득인 확률 계산까지.',
    keywords: ['캐스팅보트', '베팅 온 팩트 캐스팅보트', '베팅 온 팩트 파이널', '베팅 온 팩트 결승'],
  },
  title: '캐스팅보트 — 베팅 온 팩트 파이널 라운드',
  name: '캐스팅보트',
  lead: '뉴스를 보고 O·X·△ 단상 가운데 하나에 서요. 설득과 포섭이 끝나면 O와 X 중 하나를 골라야 하고, 다수 편이 맞히느냐가 보상을 정해요.',
  summary: '뉴스의 진위를 두고 진영을 모으는 결승. 다수 진영이 맞히면 크게 벌고, 틀리면 크게 잃어요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 8명, 개인전.',
      '**단상**: O(진짜), X(가짜), △(보류).',
      '**판 수**: 3판, 판마다 뉴스 하나.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '뉴스 시청', body: '뉴스를 본 뒤 각자 O, X, △ 중 하나에 올라서요.' },
      { title: '포섭 시간', body: '정해진 시간 동안 자유롭게 진영을 옮기며 서로 설득하고 포섭해요.' },
      { title: '최종 선택', body: '포섭 시간이 끝나면 **O와 X 중 하나**를 골라야 해요. △에는 설 수 없어요.' },
      { title: '정산', body: '정답과 진영의 크기에 따라 코인이 바뀌어요(아래 표).' },
    ] },
  ],
  win: [
    { type: 'table', head: ['내 진영', '정답일 때', '오답일 때'], rows: [
      ['다수 진영', '+6,000', '−6,000'],
      ['소수 진영', '0', '−2,000'],
    ] },
    { type: 'p', text: '세 판이 끝나면 지금까지 모은 개인 코인이 가장 많은 사람이 우승해요.' },
  ],
  exceptions: [
    { type: 'list', items: [
      '8명이 4:4로 갈렸을 때의 처리는 자료에 나와 있지 않아요.',
      '파이널이 끝난 뒤 모든 플레이어가 페이커로 의심되는 사람에게 투표했어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '캐스팅보트는 보상표가 **다수 편에 서도록** 짜여 있어요. 정답을 아는 것만큼 "다수가 맞을지"를 읽는 게 중요해요.' },
    { type: 'cards', items: [
      { title: '언제 다수 편에 설까', body: '다수 진영이 맞을 확률을 q라고 하면, 다수 편의 기댓값은 6,000 × (2q − 1), 소수 편의 기댓값은 (소수가 맞을 확률이 1 − q이므로) −2,000 × q예요. 계산하면 q가 3/7(약 43%)만 넘어도 다수 편이 더 나아요. 다수가 틀릴 것 같다고 꽤 확신할 때만 소수 편에 서는 게 맞아요.' },
      { title: '소수 편은 이겨도 0', body: '소수 진영은 맞혀도 코인이 늘지 않아요. 앞선 사람을 따라잡으려는 사람에게는 다수 진영을 자기 쪽으로 끌어오는 것만이 길이에요. 그래서 포섭 시간이 결승의 본게임이에요.' },
      { title: '앞선 사람의 선택', body: '1위는 다수와 함께 움직이면 순위를 지키기 쉬워요. 다수가 맞든 틀리든 같은 편 모두가 같은 만큼 움직이니, 격차가 그대로 남거든요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '레지스탕스 (The Resistance)', players: '5–10명', alike: '토론과 설득 뒤의 투표가 결과를 정하고, 숨은 방해자가 섞여 있어요.', differs: '진짜·가짜 판단 대신 임무 성공·실패를 다퉈요.' },
    { name: '위츠 앤 웨이저스 (Wits & Wagers)', players: '3–7명', alike: '남들이 어느 답에 몰리는지가 내 베팅에 영향을 줘요.', differs: '배당은 답의 위치로 정해지고, 다수 편이라는 보상이 없어요.' },
  ],
  note: '문제로 나온 뉴스는 옮기지 않았어요.',
}, {
  meta: {
    title: 'Casting Vote rules — Betting on Fact final, join the majority or the truth',
    description: 'The rules of Casting Vote (캐스팅보트), the final round of Wavve’s Betting on Fact: O, X and undecided platforms, a recruiting period, a final O or X, ±6,000 for the majority and 0 or −2,000 for the minority, three hands — and when siding with the majority pays.',
    keywords: ['Casting Vote', 'Betting on Fact final', 'Betting on Fact games'],
  },
  title: 'Casting Vote — Betting on Fact final round',
  name: 'Casting Vote',
  lead: 'After a news item, stand on O, X or undecided. Once the recruiting ends everyone must pick O or X, and whether the majority is right sets the payout.',
  summary: 'The final: players gather camps over a news item; a correct majority wins big, a wrong one loses big.',
  setup: [
    { type: 'list', items: [
      '**Players**: 8, each for themselves.',
      '**Platforms**: O (real), X (fake), △ (undecided).',
      '**Hands**: three, one news item each.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Watch', body: 'After the news, everyone stands on O, X or △.' },
      { title: 'Recruiting', body: 'For a set time players move freely, persuading and recruiting.' },
      { title: 'Final choice', body: 'When it ends everyone must choose **O or X**; △ is closed.' },
      { title: 'Settle', body: 'Coins change by camp size and correctness (table below).' },
    ] },
  ],
  win: [
    { type: 'table', head: ['Your camp', 'Correct', 'Wrong'], rows: [
      ['Majority', '+6,000', '−6,000'],
      ['Minority', '0', '−2,000'],
    ] },
    { type: 'p', text: 'After three hands, the player with the most coins overall wins the show.' },
  ],
  exceptions: [
    { type: 'list', items: [
      'What happens on a 4–4 split is not stated in the sources.',
      'After the final, every player voted on who they believed the faker was.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'The payout table is built to **pull players into the majority**: reading whether the majority will be right matters as much as knowing the answer.' },
    { type: 'cards', items: [
      { title: 'When to join the majority', body: 'If the majority is right with probability q, the majority expects 6,000 × (2q − 1) and the minority −2,000 × q. The majority is better whenever q exceeds 3/7 (about 43%); go minority only when fairly sure the majority is wrong.' },
      { title: 'A right minority earns nothing', body: 'Being right in the minority pays 0, so a trailing player’s only route is to pull the majority to their side — recruiting is the real final.' },
      { title: 'The leader’s play', body: 'The leader keeps the gap by moving with the majority: everyone in a camp gains or loses the same.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'The Resistance', players: '5–10', alike: 'Debate and persuasion lead to votes, with a hidden saboteur among the players.', differs: 'Missions succeed or fail instead of news being judged.' },
    { name: 'Wits & Wagers', players: '3–7', alike: 'Where others pile in shapes your bet.', differs: 'Payouts depend on an answer’s position, with no majority reward.' },
  ],
  note: 'The news items are not reproduced.',
});
