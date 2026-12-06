// 노엑싯게임룸 session 2 (episodes 3–4): 비밀 게임 (main match) and 기만의 주사위 (winners' match).
import { neGame } from './shared';

export const secretGame = neGame('secret-game', 'main', 2, 3, ['hiddenWordLiar', 'hiddenWord', 'mysterySign'], {
  meta: {
    title: '비밀 게임 규칙 — 노엑싯게임룸 2회차 메인 매치, 진짜 비밀의 주인은 누구?',
    description: '노엑싯게임룸 2회차 메인 매치 비밀 게임의 규칙을 정리했어요. 각자 내는 진짜 비밀 하나, 한 사람에 의심 토큰 5개, 1분씩 "내 비밀"이라고 주장하기, 토큰으로 하는 질문, 주인 맞히기 투표와 득표 점수, 비밀 주인의 두 배 점수, 동점 순위 규칙까지.',
    keywords: ['비밀 게임', '노엑싯게임룸', '노엑싯게임룸 비밀게임', '거짓말 게임', '빠니보틀 게임'],
  },
  title: '비밀 게임 — 노엑싯게임룸 2회차 메인 매치',
  name: '비밀 게임',
  lead: '모두가 자기 진짜 비밀을 하나씩 내요. 라운드마다 비밀 하나가 공개되면, 모두가 "그건 내 비밀"이라고 주장해요. 진짜 주인을 맞히면 점수, 남을 속여 표를 받아도 점수예요.',
  summary: '각자 낸 실제 비밀을 두고 모두가 주인이라 주장하는 6인 블러핑 게임. 의심 토큰으로 질문하고 투표로 주인을 가려요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 6명.',
      '**비밀**: 게임 전에 각자 남들이 모르는 자기 비밀을 하나씩 제출해요.',
      '**의심 토큰**: 각자 5개. 주고받거나 버릴 수 없어요.',
      '**라운드**: 6라운드. 라운드마다 비밀 하나를 다뤄요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '비밀 발표', body: '딜러가 제출된 비밀 중 하나를 뽑아 읽어요.' },
      { title: '준비 (1분)', body: '1분 동안 어떻게 주장할지 생각해요.' },
      { title: '주장 (각 1분)', body: '먼저 나선 순서대로 한 명씩 1분 동안 그 비밀이 자기 것이라고 이야기해요. 주장하는 동안 다른 사람은 끼어들 수 없어요.' },
      { title: '의심 질문', body: '다른 사람은 의심 토큰 1개를 내고, 주장 중인 사람에게 질문 하나를 할 수 있어요. 한 사람에게 여러 개를 써도 돼요. 답하는 시간은 1분에 들어가지 않아요.' },
      { title: '투표', body: '모두의 주장이 끝나면 진짜 주인이라고 생각하는 사람에게 한 표를 던져요. 자기에게는 투표할 수 없어요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '주인을 맞히면 **+1점**이에요.',
      '표를 받으면 한 표에 **+1점**이에요. 진짜 주인이 받는 표는 한 표에 **+2점**이에요.',
      '게임이 끝났을 때 **의심 토큰을 가장 많이 받은 사람**은 +2점을 더 받아요.',
      '6라운드 뒤 누적 점수 상위 3명이 위너스 매치에 올라가요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '점수는 진행 중에 공개되지 않아요. 3라운드가 끝나면 1위와 꼴찌의 점수만 발표되고, 공동인지는 알려 주지 않아요(추가 점수 제외).',
      '**동점일 때**: 내 비밀 라운드에서 표를 더 많이 받은 사람 → 전체 득표가 많은 사람 → 받은 의심 토큰이 많은 사람 → 주인을 더 많이 맞힌 사람 순으로 정하고, 그래도 같으면 투표로 정해요.',
      '휴대전화를 쓸 수 있어서, 비밀 속 장소나 시기를 검색해 확인하는 것도 막혀 있지 않았어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '비밀 게임은 **"속이기"와 "들키기"가 둘 다 점수가 되는 게임**이에요. 남의 비밀에서 표를 받으면 한 표에 1점, 내 비밀에서 표를 받으면 한 표에 2점이에요. 그래서 내 비밀 라운드에는 진짜 주인임을 확실히 보여 주는 것이, 남의 비밀 라운드에는 그럴듯하게 꾸미는 것이 이득이에요.' },
    { type: 'cards', items: [
      { title: '진짜 주인이 유리한 구조', body: '진짜 경험을 가진 사람은 구체적인 장면을 쉽게 말할 수 있고, 표 하나의 값도 두 배예요. 속이는 쪽보다 진실을 말하는 쪽의 보상이 큰 설계라, 기만이 중심인 게임치고는 정직한 플레이가 강해요. 기만에 성공했을 때 더 큰 점수를 줬다면 성격이 꽤 달라졌을 거예요.' },
      { title: '의심 토큰의 양면', body: '토큰은 질문을 하는 도구지만, 게임 끝에 가장 많이 받은 사람은 2점을 얻어요. 그래서 일부러 수상하게 굴어 질문을 끌어모으는 전략도 가능해요. 반대로 질문을 많이 받으면 주장 시간이 늘어 정보가 새어 나가기도 해요.' },
      { title: '연합의 유혹', body: '위너스 매치 자리는 셋이라, 미리 비밀을 공유하고 서로의 비밀 라운드에 표를 몰아주는 연합이 이론상 강해요. 다만 그 순간 게임의 재미인 거짓말이 사라져요. 방송에서는 이런 정치적 플레이보다 말솜씨 대결에 가까운 진행이었어요.' },
    ], columns: 1 },
    { type: 'p', text: '결국 승부는 **질문의 질**에서 갈려요. 진짜 주인만 알 수 있는 사소한 세부(날짜, 날씨, 함께 있던 사람)를 묻는 질문은 꾸며 낸 이야기를 무너뜨리기 쉽고, 토큰이 다섯 개뿐이라 누구에게 쓸지가 곧 추리예요.' },
  ],
  similar: [
    { name: '딕싯 (Dixit)', players: '3–8명', alike: '여러 사람이 낸 것 중 "진짜"를 맞히는 투표와, 맞히거나 속였을 때의 점수가 비슷해요.', differs: '딕싯은 그림 카드와 한 줄 설명으로 하고, 실제 경험을 다루지 않아요.' },
    { name: '두 개의 진실과 하나의 거짓말 (Two Truths and a Lie)', players: '3명 이상', alike: '실제 경험담을 두고 진짜와 거짓을 가려내요.', differs: '한 사람이 세 문장을 말하고, 점수 규칙이 없는 놀이예요.' },
  ],
}, {
  meta: {
    title: 'Secret Game rules — No Exit Game Room session 2 main match',
    description: 'The rules of Secret Game (비밀 게임), session 2 main match of No Exit Game Room: everyone submits one real secret and gets five doubt tokens, each player claims every secret for a minute, tokens buy questions, then a vote; points for guessing the owner and for votes, double for the real owner, and the tiebreak order.',
    keywords: ['No Exit Game Room', 'Secret Game', '비밀 게임', 'bluffing party game'],
  },
  title: 'Secret Game — No Exit Game Room session 2 main match',
  name: 'Secret Game (비밀 게임)',
  lead: 'Everyone submits a real secret. Each round one is read out and everyone claims it as theirs. Guess the true owner and you score — and so do you for every vote your claim attracts.',
  summary: 'A six-player bluffing game over real secrets: everyone claims each one, doubt tokens buy questions, and a vote picks the owner.',
  setup: [
    { type: 'list', items: [
      '**Players**: 6.',
      '**Secrets**: before the game each player submits one real secret nobody else knows.',
      '**Doubt tokens**: five each; they cannot be traded, given away or discarded.',
      '**Rounds**: six, one secret each.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Reveal', body: 'The dealer draws one secret and reads it out.' },
      { title: 'Prepare (1 minute)', body: 'One minute to plan your claim.' },
      { title: 'Claims (1 minute each)', body: 'In the order players step up, each spends a minute claiming the secret is theirs, uninterrupted.' },
      { title: 'Doubt questions', body: 'Spend a doubt token to ask the current claimant one question; several can be spent on one player. Answers do not use the minute.' },
      { title: 'Vote', body: 'After all claims, vote for who you think owns the secret — never yourself.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'Voting for the true owner: **+1**.',
      'Each vote you receive: **+1**; each vote the real owner receives: **+2**.',
      'Whoever has received **the most doubt tokens** by the end gets +2.',
      'After six rounds the top three go to the winners’ match.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Scores stay hidden; after round 3 only first and last are announced (without saying whether they are shared, and before bonuses).',
      '**Ties**: most votes in your own secret’s round → most votes overall → most doubt tokens received → most correct guesses → a player vote.',
      'Phones were allowed, so checking a secret’s place or date online was not ruled out.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'In Secret Game **both fooling and being believed score**. A vote on someone else’s secret is worth 1; a vote on your own is worth 2. On your own round you want to prove ownership beyond doubt; on others’ rounds, to sound convincing.' },
    { type: 'cards', items: [
      { title: 'Built for the real owner', body: 'The owner has real detail to offer and earns double per vote, so truth pays better than deception — unusual for a lying game. Rewarding successful deception more would have changed its character.' },
      { title: 'Tokens cut both ways', body: 'Tokens buy questions, but receiving the most earns 2 at the end, so acting suspicious to attract questions is a strategy. More questions also mean more airtime — and more chances to slip.' },
      { title: 'The temptation to collude', body: 'With three seats, an alliance that shares secrets and funnels votes is strong on paper — but it kills the lying that makes the game. The episode played more as a contest of talk than of politics.' },
    ], columns: 1 },
    { type: 'p', text: 'In the end it comes down to **good questions**. Small details only the owner would know — the date, the weather, who else was there — break invented stories, and with five tokens, choosing whom to question is itself the deduction.' },
  ],
  similar: [
    { name: 'Dixit', players: '3–8', alike: 'Vote for the “real” one among several submissions; points for guessing right and for fooling others.', differs: 'It uses picture cards and clues, not real experiences.' },
    { name: 'Two Truths and a Lie', players: '3+', alike: 'Tell real stories apart from invented ones.', differs: 'One person tells three statements, with no scoring.' },
  ],
});

export const deceptionDice = neGame('deception-dice', 'winners', 2, 4, ['hitStay', 'twoSidedPoker', 'sniperHoldem'], {
  meta: {
    title: '기만의 주사위 규칙 — 노엑싯게임룸 2회차 위너스 매치',
    description: '노엑싯게임룸 2회차 위너스 매치 기만의 주사위의 규칙을 정리했어요. 1·2·3·와일드·와일드·NO 주사위 7개와 칩 5개, 전체 주사위 중 특정 숫자 개수 선언, 레이즈·폴드·확인, 실제 개수와의 차이만큼 오가는 칩(최소 2), 모두 폴드했을 때의 NO 보너스, 15점 선착까지.',
    keywords: ['기만의 주사위', '노엑싯게임룸', '라이어스 다이스', '페루도', '빠니보틀 게임'],
  },
  title: '기만의 주사위 — 노엑싯게임룸 2회차 위너스 매치',
  name: '기만의 주사위',
  lead: '셋이 주사위 일곱 개씩을 몰래 굴리고, "전체 주사위 중 2가 몇 개 있다" 같은 선언을 이어 가요. 누군가 확인을 외치면 모두 공개해, 선언과 실제의 차이만큼 칩이 오가요.',
  summary: '와일드와 NO 눈이 있는 주사위로 하는 3인 라이어스 다이스. 틀린 만큼 칩을 잃는 정밀한 블러핑이에요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 메인 매치를 통과한 3명.',
      '**주사위**: 각자 7개. 여섯 면은 1, 2, 3, 와일드, 와일드, NO예요. 와일드는 선언된 숫자로 치고, NO는 어떤 숫자로도 치지 않아요.',
      '**칩**: 각자 5개(점수).',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '굴리기', body: '라운드마다 주사위를 굴려 자기 것만 봐요. 라운드 중에는 눈을 바꿀 수 없어요.' },
      { title: '첫 선언', body: '선 플레이어는 주사위 하나를 공개하고, "세 사람 주사위 전체에서 어떤 숫자가 몇 개"라고 선언해요. 와일드는 그 숫자로 쳐요.' },
      { title: '다음 차례', body: '다음 사람부터는 셋 중 하나를 해요. **레이즈**: 직전보다 더 큰 개수로 선언해요(숫자는 바꿀 수 있어요). **폴드**: 이번 라운드에서 빠져요. **확인**: 직전 선언이 맞는지 확인해요.' },
      { title: '확인', body: '확인이 나오면 모두 주사위를 공개해요. 직전 선언이 맞으면 선언한 사람이, 틀리면 확인한 사람이 이겨요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '이긴 사람은 **실제 개수와 선언 개수의 차이**만큼 칩을 얻고, 진 사람은 그만큼 잃어요. 차이가 작아도 최소 2개예요. 폴드한 사람은 그대로예요.',
      '한 사람이 **15점(칩) 이상**을 모으거나, 나머지 두 사람이 칩을 모두 잃으면 게임이 끝나고 그 사람이 회차 최종 우승자예요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '모두가 폴드하면, 마지막으로 레이즈한 사람이 1점을 얻고 자기 주사위의 NO 눈 하나마다 1점을 더 얻어요.',
      '칩이 0개가 되어도 게임에서 빠지지 않아요.',
      '선 플레이어가 라운드마다 어떻게 바뀌는지, 레이즈할 때도 주사위를 공개하는지는 정리에 적혀 있지 않아요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '보드게임 페루도(라이어스 다이스)를 바탕으로 한 게임이지만, **틀린 정도에 따라 칩이 오간다**는 점이 크게 달라요. 선언이 조금 틀리면 2개, 크게 틀리면 그만큼 많이 잃어요. 그래서 무리한 레이즈의 위험이 크고, 확인하는 쪽도 "틀렸다"보다 "얼마나 틀렸나"를 계산해야 해요.' },
    { type: 'cards', items: [
      { title: '한 주사위의 기댓값', body: '숫자 하나(예: 2)를 기준으로 보면, 한 주사위가 그 숫자로 쳐질 확률은 2·와일드·와일드, 즉 6면 중 3면으로 절반이에요. 주사위가 모두 21개라 아무 정보 없이도 평균 10.5개 정도가 돼요. 내 주사위 7개를 아는 만큼 나머지 14개의 기댓값(약 7개)에 내 실제 개수를 더하는 것이 출발점이에요.' },
      { title: 'NO 눈의 쓰임', body: 'NO는 어떤 숫자에도 쳐지지 않아 선언을 맞히는 데는 손해지만, 모두가 폴드했을 때는 한 눈에 1점씩이에요. NO가 많이 나온 라운드에는 큰 선언으로 다른 두 사람을 폴드시키는 쪽이 이득이 될 수 있어요.' },
      { title: '폴드라는 탈출구', body: '셋 중 한 명이 폴드하면 남은 두 사람만 위험을 져요. 확인과 레이즈 사이에서 애매할 때 폴드는 칩을 지키는 선택이지만, 계속 폴드하면 15점에 다가갈 기회도 없어요.' },
    ], columns: 1 },
    { type: 'p', text: '15점 선착이라, 앞선 사람에게는 확인당할 만한 선언을 피하고 남의 무리한 선언을 확인으로 받아치는 **보수적인 운영**이, 뒤처진 사람에게는 큰 차이로 이길 수 있는 확인을 노리는 **한 방 운영**이 자연스러워요.' },
  ],
  similar: [
    { name: '페루도 (Perudo, 라이어스 다이스)', players: '2–6명', alike: '모든 사람의 주사위를 합친 개수를 선언하고 올리거나 의심하는 같은 뼈대예요. 1이 와일드인 것도 비슷해요.', differs: '페루도는 틀린 쪽이 주사위 하나를 잃고, 주사위를 모두 잃으면 탈락해요.' },
  ],
}, {
  meta: {
    title: 'Deception Dice rules — No Exit Game Room session 2 winners’ match',
    description: 'The rules of 기만의 주사위 (Deception Dice), session 2 winners’ match of No Exit Game Room: seven dice each with faces 1, 2, 3, wild, wild and NO, five chips, bidding how many of a number are among all dice, raise, fold or check, chips moving by how far off the bid was (at least 2), the NO bonus when everyone folds, and first to 15.',
    keywords: ['No Exit Game Room', 'Deception Dice', 'Liar’s Dice', 'Perudo'],
  },
  title: 'Deception Dice — No Exit Game Room session 2 winners’ match',
  name: 'Deception Dice (기만의 주사위)',
  lead: 'Three players roll seven dice each in secret and bid things like “there are six 2s among all the dice”. When someone checks, everything is revealed and chips move by the size of the miss.',
  summary: 'Three-player Liar’s Dice with wild and NO faces, where you lose chips in proportion to how wrong you were.',
  setup: [
    { type: 'list', items: [
      '**Players**: the three who came through the main match.',
      '**Dice**: seven each, faces 1, 2, 3, wild, wild, NO. Wild counts as the bid number; NO counts as nothing.',
      '**Chips**: five each (points).',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Roll', body: 'Each round everyone rolls and looks at their own dice; faces cannot be changed during the round.' },
      { title: 'Opening bid', body: 'The first player reveals one die and bids how many of a number are among all three players’ dice, wilds included.' },
      { title: 'Next turns', body: 'Each later player chooses: **raise** (a higher count; the number may change), **fold** (out for the round) or **check** (challenge the last bid).' },
      { title: 'Check', body: 'Everyone reveals. If the last bid holds, the bidder wins; if not, the checker wins.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'The winner gains, and the loser loses, chips equal to **the difference between the bid and the real count** — at least 2. Folded players are unaffected.',
      'Reaching **15 or more**, or being the only player with chips left, wins the session.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'If everyone else folds, the last raiser scores 1 plus 1 for each NO face they rolled.',
      'Running out of chips does not knock you out.',
      'How the first player rotates, and whether raisers also reveal a die, are not written down.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'It is built on Perudo (Liar’s Dice), but **chips move by how wrong you were**: a near miss costs 2, a wild one much more. Over-raising is dangerous, and a checker must estimate not just whether a bid is wrong but by how much.' },
    { type: 'cards', items: [
      { title: 'Expected count', body: 'For any number, a die counts with three faces of six (the number and two wilds) — a half. With 21 dice that averages about 10.5. Your starting point is your own real count plus about seven from the fourteen dice you cannot see.' },
      { title: 'What NO is for', body: 'NO never counts towards a bid, but when everyone folds it pays 1 per face. In a round where you rolled several NOs, a big bid that makes both others fold can be the profitable line.' },
      { title: 'Folding as an exit', body: 'When one of three folds, only two carry the risk. Folding protects chips when torn between raising and checking, but a habitual folder never closes in on 15.' },
    ], columns: 1 },
    { type: 'p', text: 'First to 15 rewards a **conservative leader** who avoids checkable bids and punishes others’ overreaches, and a **trailing player** who hunts for a check that wins by a wide margin.' },
  ],
  similar: [
    { name: 'Perudo (Liar’s Dice)', players: '2–6', alike: 'The same skeleton of bidding on all dice combined and raising or challenging, with wilds too.', differs: 'The loser of a challenge loses a die, and losing all dice knocks you out.' },
  ],
});
