// 네 가지 소원 rounds 5–7: 리버스 플레이오프 (with its three duel games), 만물 경매 and the final 체크메이트.
import { fwGame } from './shared';

export const reversePlayoff = fwGame('reverse-playoff', 'tournament', 5, { ko: '5회전', en: 'Round 5' }, ['blockstack', 'missingStudy', 'equationTower'], {
  meta: {
    title: '리버스 플레이오프 규칙 — 네 가지 소원 5회전, 챌린지퍼즐·크라임룰렛·시간 줄다리기',
    description: '네 가지 소원 5회전 리버스 플레이오프의 규칙을 정리했어요. 순위 역순으로 내려가는 1:1 대결 사슬, 세 게임에서 한 명씩 모두 3명 탈락, 단계를 선언하고 도전하는 폴리오미노 퍼즐 「챌린지퍼즐」, 단서를 보며 칩을 거는 추리 게임 「크라임룰렛」, 문제를 내고 풀며 시간을 빼앗는 「시간 줄다리기」까지.',
    keywords: ['리버스 플레이오프', '네 가지 소원 5회전', '챌린지퍼즐', '크라임룰렛', '시간 줄다리기', '네가지소원'],
  },
  title: '리버스 플레이오프 — 네 가지 소원 5회전',
  name: '리버스 플레이오프',
  lead: '1위와 2위가 먼저 붙고, 진 사람이 3위와, 또 진 사람이 4위와 붙어요. 이렇게 내려가 마지막 자리에서 진 사람이 탈락해요. 퍼즐, 추리 베팅, 시간 싸움, 종목이 다른 세 판에서 세 명이 떨어져요.',
  summary: '순위 역순으로 이어지는 1:1 대결 사슬을 세 번 돌려 세 명을 떨어뜨리는 토너먼트. 종목은 퍼즐·추리 베팅·시간 싸움이에요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 생존자 8명. 4회전 순위대로 대진표의 자리에 앉아요.',
      '**게임**: 세 판. 1판은 챌린지퍼즐, 2판은 크라임룰렛, 3판은 시간 줄다리기예요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '대결 사슬', body: '1위와 2위가 붙어요. 진 사람이 3위와 붙고, 또 진 사람이 4위와 붙어요. 이렇게 이어져 마지막 자리의 사람과의 대결에서 진 쪽이 탈락해요. 1위는 연달아 모두 져야 떨어지고, 마지막 자리는 한 번만 져도 떨어져요.' },
      { title: '다음 판의 자리', body: '두 번째·세 번째 판의 자리는, 직전 판에서 이겨서 먼저 사슬을 빠져나간 순서대로 다시 정해요.' },
      { title: '끝', body: '세 판에서 한 명씩, 모두 세 명이 탈락하면 끝나요.' },
    ] },
    { type: 'h3', text: '1판 — 챌린지퍼즐' },
    { type: 'list', items: [
      '네모 칸을 이어 붙인 판과 번호가 매겨진 폴리오미노 조각들이 공개돼요. 조각은 1번부터 순서대로 판 안에 넣어야 하고, 돌릴 수는 있지만 뒤집거나 건너뛸 수는 없어요.',
      '마지막으로 넣는 조각의 번호가 그 도전의 "단계"예요. 너무 높은 단계는 애초에 불가능할 수도 있어요.',
      '두 사람은 3분 동안 도전할 단계를 선언해요. 한 번 바꿀 수 있지만 상대가 선언한 단계는 고를 수 없어요.',
      '더 높은 단계를 선언한 사람이 먼저 실물 조각으로 1분 안에 도전해요. 실패하면 상대가 같은 조건으로 도전해, 성공하면 상대가, 실패하면 먼저 한 사람이 이겨요.',
      '먼저 한 사람이 성공하면, 상대는 3분 안에 그보다 한 단계 이상 높은 도전에 성공해야 역전해요.',
    ] },
    { type: 'h3', text: '2판 — 크라임룰렛' },
    { type: 'list', items: [
      '가운데 용의자 7명의 정보가 놓이고, 그중 주범과 공범이 있을 수 있어요. 각자 단서 카드 5장과 칩 35개를 받아요. 두 사람의 단서는 다를 수 있어요.',
      '세 번에 걸쳐 단서를 공개하고 베팅해요. 1차: 단서 2장 공개 후 최대 5개, 2차: 1장 공개 후 최대 10개, 3차: 1장 공개 후 최대 20개.',
      '베팅은 비공개이고 끝난 뒤 서로 공개해요. 나눠 걸어도, 걸지 않아도 되지만 이미 건 칩은 옮기거나 거둘 수 없어요.',
      '마지막에 범인이 공개되면 주범에 건 칩은 3배, 공범에 건 칩은 2배로 돌아오고 나머지는 사라져요. 칩이 많은 쪽이 이기고, 같으면 대진표에서 위인 쪽이 이겨요.',
      '경기마다 단서의 주제가 달라, 문장 단서를 맞춰 읽기, 숫자 규칙, 사진 암기, 거짓 단서를 말할 수 있는 위증 같은 변형이 쓰였어요.',
    ] },
    { type: 'h3', text: '3판 — 시간 줄다리기' },
    { type: 'list', items: [
      '각자 75초의 시간과, 같은 구성의 양면 타일 9장을 받아요. 경기마다 "사전에 있는 명사", "합이 19의 배수", "성립하는 수식" 같은 조건이 주어져요.',
      '출제자는 타일로 조건에 맞는 모범 답을 만들어 문제를 내요. 그동안 출제자는 0.2배 속도로 상대에게 시간을 빼앗겨요.',
      '출제가 끝나면 출제자가 쓴 타일 조합이 공개되고, 풀이자는 그 타일로 조건에 맞는 줄을 만들어야 해요(모범 답과 같을 필요는 없어요). 푸는 동안 줄어드는 풀이자의 시간은 출제자에게 넘어가요.',
      '틀린 답이나 잘못된 문제는 10초를 상대에게 주고 다시 내요. 맞히면 풀이자가 다음 출제자가 돼요.',
      '이와 별도로 현실의 1초마다 두 사람의 시간이 0.1초씩 줄어요. 상대의 시간을 모두 빼앗으면 이겨요.',
    ] },
  ],
  win: [
    { type: 'list', items: [
      '세 판 각각에서 사슬의 마지막에 진 사람, 모두 세 명이 탈락해요.',
      '세 번째 판의 **첫 대결**에서 이긴 사람이 5회전 우승자가 되어 별 5개와, 원하는 징표나 소원석을 주인에게서 빼앗을 권한 1회를 받아요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '시간 줄다리기의 선 출제자는 예시 문제로 정하고, 이때는 시간이 줄지 않아요.',
      '정답 판정 시간에는 시계가 멈춰요.',
      '각 게임의 세부 문제(퍼즐판 모양, 용의자 정보, 타일 구성)는 경기마다 달라 이 페이지에는 옮기지 않았어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '리버스 플레이오프의 핵심은 **자리의 가치**예요. 위쪽 자리는 여러 번 져도 살아남지만, 아래쪽 자리는 한 번 지면 끝이에요. 그래서 4회전의 재산 순위가 곧 5회전의 생존 확률이 되고, 세 판마다 이긴 순서로 자리가 다시 정해지니 한 판을 일찍 이기는 것이 다음 판의 보험이 돼요.' },
    { type: 'cards', items: [
      { title: '챌린지퍼즐: 선언의 심리전', body: '높은 단계를 선언하면 먼저 도전하는 대신, 성공하면 상대에게 "한 단계 더"라는 큰 숙제를 넘겨요. 낮게 선언하면 뒤에서 상대의 실패를 기다릴 수 있어요. 결국 퍼즐 실력과 "상대가 몇 단계까지 풀 수 있나"의 판단이 함께 필요해요.' },
      { title: '크라임룰렛: 정보의 공개 순서', body: '단서를 공개할수록 상대도 같은 정보를 얻어요. 베팅 한도가 5 → 10 → 20으로 커지니, 정보가 모인 마지막에 크게 걸고 앞에서는 조금만 거는 것이 자연스러워요. 걸지 않은 칩도 끝에 남으니, 무리하게 나눠 걸기보다 확신할 때만 거는 편이 안전해요.' },
      { title: '시간 줄다리기: 어려운 문제의 값', body: '상대가 오래 고민할수록 그 시간이 내 것이 되니, 상대에게 어려운 문제를 내는 것이 공격이에요. 하지만 출제하는 동안 나도 시간을 잃고, 잘못 낸 문제는 10초 벌칙이라, "빨리 만들 수 있으면서 풀기는 어려운 문제"가 이상적이에요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '우봉고 (Ubongo)', players: '1–4명', alike: '정해진 폴리오미노 조각으로 판을 빨리 채우는 퍼즐 경쟁이에요(챌린지퍼즐).', differs: '조각 순서나 단계 선언이 없고, 먼저 채우면 보석을 받아요.' },
    { name: '클루 (Cluedo)', players: '2–6명', alike: '단서를 모아 범인을 좁혀 가는 추리 게임이에요(크라임룰렛).', differs: '질문으로 정보를 얻고, 칩 베팅 대신 고발 한 번으로 맞혀요.' },
  ],
}, {
  meta: {
    title: 'Reverse Playoff rules — Four Wishes round 5: Challenge Puzzle, Crime Roulette and Time Tug of War',
    description: 'The rules of Reverse Playoff, round 5 of Four Wishes: a chain of one-on-one duels down the standings, three games eliminating one player each, the polyomino Challenge Puzzle where you declare a level, the clue-and-chips Crime Roulette, and Time Tug of War, where setting and solving puzzles steals your opponent’s time.',
    keywords: ['Four Wishes', 'Reverse Playoff', 'Challenge Puzzle', 'Crime Roulette', '네 가지 소원'],
  },
  title: 'Reverse Playoff — Four Wishes round 5',
  name: 'Reverse Playoff (리버스 플레이오프)',
  lead: 'First plays second; the loser plays third, the next loser plays fourth, and so on down — whoever loses at the bottom of the chain is out. Three games — a puzzle, a deduction bet and a time fight — remove three players.',
  summary: 'A chain of one-on-one duels run three times down the standings, eliminating three players through a puzzle, a deduction bet and a time battle.',
  setup: [
    { type: 'list', items: [
      '**Players**: the eight survivors, seated by round 4’s ranking.',
      '**Games**: three — Challenge Puzzle, Crime Roulette and Time Tug of War.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'The chain', body: 'First plays second; the loser plays third; the next loser plays fourth; the last loser against the bottom seat is eliminated. The top seat must lose every duel to go out; the bottom seat goes out after a single loss.' },
      { title: 'Reseating', body: 'For games two and three, seats are reset by the order in which players won their way out of the previous chain.' },
      { title: 'End', body: 'After three games and three eliminations the round ends.' },
    ] },
    { type: 'h3', text: 'Game 1 — Challenge Puzzle' },
    { type: 'list', items: [
      'A board of joined squares and numbered polyomino pieces are shown. Pieces go in from number 1 upward; they may be rotated but not flipped or skipped.',
      'The number of the last piece placed is the “level”; very high levels may be impossible.',
      'Both players have three minutes to declare a level; one change is allowed, but not to the level the opponent declared.',
      'The higher declarer attempts first, with the real pieces, in one minute. If they fail, the other attempts under the same terms: success wins for them, failure for the first.',
      'If the first succeeds, the second has three minutes to complete a level at least one higher to win.',
    ] },
    { type: 'h3', text: 'Game 2 — Crime Roulette' },
    { type: 'list', items: [
      'Seven suspects are laid out; among them may be a mastermind and accomplices. Each player gets five clue cards (which may differ) and 35 chips.',
      'Three stages: reveal 2 clues and bet up to 5; reveal 1 and bet up to 10; reveal 1 and bet up to 20.',
      'Bets are secret and shown afterwards. Spreading or skipping is allowed; earlier bets cannot be moved.',
      'At the end, chips on the mastermind return ×3, on an accomplice ×2, the rest are lost. More chips wins; ties go to the higher seat.',
      'Each duel had its own clue theme — statements to combine, number rules, memorising photos, or “perjury” cards that let you state false clues.',
    ] },
    { type: 'h3', text: 'Game 3 — Time Tug of War' },
    { type: 'list', items: [
      'Each player has 75 seconds and nine identical double-sided tiles; each duel has a condition such as “a dictionary noun”, “a sum divisible by 19” or “a true equation”.',
      'The setter builds a valid answer from the tiles, losing time to the opponent at 0.2× speed while doing so.',
      'The tiles used are revealed, and the solver must arrange them into any valid line; the time the solver spends goes to the setter.',
      'A wrong answer or invalid puzzle gives the opponent 10 seconds and must be redone. A correct solve makes the solver the next setter.',
      'Separately, both clocks lose 0.1 s per real second. Drain the opponent’s time to win.',
    ] },
  ],
  win: [
    { type: 'list', items: [
      'In each game the loser at the bottom of the chain is eliminated — three in total.',
      'The winner of game three’s **first duel** wins the round: five stars and one right to seize any token or wish stone from its holder.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Time Tug of War’s first setter is decided by an example puzzle, played without the clocks running.',
      'Clocks stop while an answer is judged.',
      'The specific boards, suspects and tile sets changed from duel to duel and are not reproduced here.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Reverse Playoff turns on **the value of a seat**. High seats survive several losses; low seats die on one. Round 4’s wealth ranking becomes round 5’s survival odds, and because seats reset by winning order, winning early in one game insures you for the next.' },
    { type: 'cards', items: [
      { title: 'Challenge Puzzle: the declaration game', body: 'A high declaration means going first but, if successful, handing the opponent a harder target. A low one lets you wait for them to fail. Puzzle skill must be matched with judging how far the opponent can go.' },
      { title: 'Crime Roulette: the order of information', body: 'Every clue revealed informs the opponent too. With limits rising 5 → 10 → 20, small early bets and a big final bet are natural, and since unbet chips count, betting only when sure is safer than spreading thin.' },
      { title: 'Time Tug of War: the price of a hard puzzle', body: 'The longer the opponent struggles, the more time you gain, so hard puzzles are attacks. But setting costs you time and invalid puzzles cost ten seconds — the ideal puzzle is quick to make and slow to solve.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Ubongo', players: '1–4', alike: 'A race to fill a shape with given polyomino pieces (Challenge Puzzle).', differs: 'No piece order or declared levels; finishing first earns gems.' },
    { name: 'Cluedo', players: '2–6', alike: 'Collect clues to narrow down a culprit (Crime Roulette).', differs: 'You ask questions for information and accuse once instead of betting chips.' },
  ],
});

export const everythingAuction = fwGame('everything-auction', 'main', 6, { ko: '6회전', en: 'Round 6' }, ['timeAuction', 'equationTower', 'goldSilverBronze'], {
  meta: {
    title: '만물 경매 규칙 — 네 가지 소원 6회전, 별로 사는 39개 물품과 숨은 뒷면 효과',
    description: '네 가지 소원 6회전 만물 경매의 규칙을 정리했어요. 별 15개 추가, 39라운드 경매, 공개 입찰·비공개 입찰·모두 같은 값일 때의 거부 경매, 32라운드부터의 은색 별, 낙찰자만 보는 뒷면 효과, 가치 힌트 그래프, 미니게임 투표와 수식, 20라운드와 39라운드의 결승 진출자까지.',
    keywords: ['만물 경매', '네 가지 소원 6회전', '네 가지 소원 경매', '경매 게임', '네가지소원'],
  },
  title: '만물 경매 — 네 가지 소원 6회전',
  name: '만물 경매',
  lead: '다섯 명이 그동안 모은 별로 39개의 물품을 경매해요. 물품의 앞면 효과는 모두가 보지만, 뒷면 효과는 산 사람만 봐요. 20라운드의 1위와 39라운드의 1위, 두 명만 결승에 가요.',
  summary: '앞면은 공개, 뒷면은 낙찰자만 아는 물품 39개를 별로 사서 점수를 쌓는 5인 경매. 결승 자리는 둘뿐이에요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 생존자 5명.',
      '**별**: 각자 별 15개를 더 받아요. 이때부터 별을 주고받을 수 없어요.',
      '**자리**: 별이 많은 사람부터 경매 자리를 골라요. 게임 중에는 바꿀 수 없어요.',
      '**물품**: 39개. 물품마다 앞면 효과, 뒷면 효과, 은색 별, 수식 조각(숫자나 기호)이 있어요.',
      '**힌트**: 라운드별 물품 가치의 합을 그린 원형 그래프가 게임장 어딘가에 숨겨져 있어요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '비공개 입찰 (기본)', body: '모두 동시에 별 개수를 적어 내고, 가장 많이 낸 사람이 낙찰받아요. 같으면 직전 낙찰자 자리에서 시계 방향으로 더 가까운 사람이 이겨요.' },
      { title: '공개 입찰', body: '1라운드와 물품 효과가 지시하는 라운드에서는 돌아가며 공개적으로 값을 불러, 가장 높이 부른 사람이 낙찰받아요.' },
      { title: '거부 경매', body: '모두가 같은 값을 냈다면 아무도 원하지 않는 물품으로 보고 거부 경매를 해요. 다시 비공개로 내되, **가장 적게 낸 사람이 공짜로** 가져가고 나머지는 자기가 적은 만큼 별을 내요.' },
      { title: '은색 별', body: '1–31라운드 물품에는 보너스로 은색 별이 붙어 있어요. 32라운드부터는 은색 별로 입찰할 수 있어요. 은색 별도 주고받을 수 없어요.' },
      { title: '미니게임', body: '15라운드 중에는 「투표」가, 39라운드 중에는 「수식」이 열려요. 수식은 낙찰받은 물품의 수식 조각으로 가장 큰 값을 만드는 게임이고, 결과값이 그대로 점수가 돼요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '20라운드가 끝났을 때 점수 1위가 첫 번째 우승자로 결승에 올라가고 게임에서 빠져요.',
      '39라운드가 끝났을 때 남은 사람 중 점수 1위가 두 번째 우승자로 결승에 올라가요.',
      '나머지 세 명은 탈락해요. 이 회전의 탈락자는 경매 물품과 별을 남에게 넘기지 않아요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '**수식**: 괄호는 마음대로 쓸 수 있고 일부 조각은 남겨도 되지만, 숫자를 이어 붙이거나 0으로 나눌 수는 없어요.',
      '물품은 점수를 바로 주는 것, 경매 방식을 바꾸는 것, 점수 순위에 따라 주인이 바뀌는 동물들, 남의 물품을 부수거나 옮기는 것처럼 성격이 다양했어요. 39개 목록은 이 페이지에 옮기지 않았어요.',
      '「투표」 미니게임의 자세한 규칙은 게임 중에 공개됐어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '만물 경매의 핵심은 **모르는 가치에 값을 매기는 것**이에요. 뒷면 효과는 산 사람만 알기 때문에, 같은 물품을 두고 다섯 명이 서로 다른 가치를 생각해요. 숨겨진 가치 그래프는 그 불확실성을 줄이는 몇 안 되는 단서예요.' },
    { type: 'cards', items: [
      { title: '거부 경매의 함정', body: '모두가 같은 값(예: 0)을 내면 거부 경매가 되어, 이번엔 가장 적게 낸 사람이 공짜로 가져가고 나머지가 돈을 내요. 나쁜 물품을 피하려는 사람들끼리 "누가 더 적게 내나"를 다투게 되니, 평소 입찰에서 0을 내는 것도 위험한 선택이 돼요.' },
      { title: '두 번의 결승 티켓', body: '20라운드에 1위로 먼저 빠지는 사람과 39라운드의 1위가 결승에 가요. 앞부분에 별을 몰아 써서 일찍 빠지는 길과, 별을 아꼈다가 후반에 몰아 사는 길이 갈려요. 첫 번째 자리가 정해진 뒤에는 남은 네 명의 경쟁 구도가 완전히 바뀌어요.' },
      { title: '수식 조각의 숨은 가치', body: '마지막 수식 미니게임은 결과값이 그대로 점수라, 앞면 효과가 약한 물품이라도 곱셈이나 큰 숫자 조각을 가졌다면 끝에 큰 점수로 바뀔 수 있어요. 39라운드 내내 조각의 조합을 계산해 두는 것이 후반 역전의 열쇠예요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '모던 아트 (Modern Art)', players: '3–5명', alike: '공개·비공개 등 정해진 방식이 섞인 경매로 물품을 사요.', differs: '물품의 가치가 시장 흐름으로 공개적으로 정해지고, 숨은 효과가 없어요.' },
    { name: '라 (Ra)', players: '2–5명', alike: '한정된 화폐로 묶음 물품을 경매하고, 늦게 갈수록 남은 화폐가 중요해져요.', differs: '태양 타일로 입찰하고, 시대마다 점수를 매겨요.' },
  ],
}, {
  meta: {
    title: 'Everything Auction rules — Four Wishes round 6: 39 lots bought with stars',
    description: 'The rules of the Everything Auction (만물 경매), round 6 of Four Wishes: 15 extra stars each, 39 rounds of auctions, open and sealed bids and the refusal auction when everyone bids the same, silver stars from round 32, hidden back effects only the buyer sees, a hint graph of values, the Vote and Formula mini-games, and finalists after rounds 20 and 39.',
    keywords: ['Four Wishes', 'Everything Auction', '네 가지 소원', 'auction game'],
  },
  title: 'Everything Auction — Four Wishes round 6',
  name: 'Everything Auction (만물 경매)',
  lead: 'Five players spend the stars they have gathered on 39 lots. Everyone sees a lot’s front effect; only its buyer sees the back. Just two reach the final: the leader after round 20 and the leader after round 39.',
  summary: 'A five-player auction of 39 lots with public fronts and secret backs, bought with stars; only two seats in the final.',
  setup: [
    { type: 'list', items: [
      '**Players**: the five survivors.',
      '**Stars**: 15 extra each; from now on stars cannot be transferred.',
      '**Seats**: chosen in order of stars held; fixed for the game.',
      '**Lots**: 39, each with a front effect, a back effect, silver stars and a formula piece (a number or operator).',
      '**Hint**: a circular graph of each round’s total lot value is hidden somewhere in the venue.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Sealed bid (default)', body: 'Everyone writes a number of stars; the highest wins. Ties go to the player closest clockwise from the previous winner.' },
      { title: 'Open bid', body: 'In round 1 and wherever a lot says so, players call bids in turn and the highest takes it.' },
      { title: 'Refusal auction', body: 'If everyone bids the same, nobody is taken to want the lot: a second sealed round follows where **the lowest bidder gets it free** and everyone else pays what they wrote.' },
      { title: 'Silver stars', body: 'Lots 1–31 come with bonus silver stars, which can be bid from round 32. Silver stars cannot be transferred either.' },
      { title: 'Mini-games', body: 'A “Vote” is held during round 15 and a “Formula” during round 39: build the largest value from the formula pieces of your lots, and that value is added to your score.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'After round 20 the top scorer becomes the first winner, goes to the final and leaves the auction.',
      'After round 39 the top scorer among the rest becomes the second winner and goes to the final.',
      'The other three are eliminated; in this round they do not hand over their lots or stars.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '**Formula**: any brackets are allowed and pieces may be left out, but digits cannot be joined and you cannot divide by zero.',
      'Lots ranged from instant points to auction-rule changers, animals that move to players by score rank, and items that destroy or reassign others’ lots. The full list of 39 is not reproduced here.',
      'The Vote mini-game’s rules were revealed when it began.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'The Everything Auction is about **pricing what you cannot see**. Only buyers know a lot’s back effect, so five players hold five different valuations of the same lot, and the hidden value graph is one of the few ways to reduce that uncertainty.' },
    { type: 'cards', items: [
      { title: 'The refusal trap', body: 'If everyone bids the same (say, zero), the refusal auction hands the lot free to the lowest bidder and charges the rest. Players avoiding a bad lot end up racing to bid least, which makes a zero bid in a normal round risky too.' },
      { title: 'Two final tickets', body: 'The round 20 leader leaves early for the final; the round 39 leader takes the other seat. Spending early to escape and saving for a late surge are different routes, and once the first seat is filled the contest among the remaining four changes completely.' },
      { title: 'Hidden value in formula pieces', body: 'The final Formula mini-game scores its value directly, so a lot with a weak front but a multiplication sign or a big number can turn into a big score. Tracking your pieces across 39 rounds is the key to a late comeback.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Modern Art', players: '3–5', alike: 'Lots are sold under a mix of set auction types, open and sealed.', differs: 'Values are set publicly by the market; no hidden effects.' },
    { name: 'Ra', players: '2–5', alike: 'Limited currency buys bundles at auction, and late in the game what you have left matters most.', differs: 'You bid with sun tiles and score by epochs.' },
  ],
});

export const checkmate = fwGame('checkmate', 'final', 7, { ko: '7회전 (결승)', en: 'Round 7 (final)' }, ['wallgo', 'laserJanggi', 'cardJanggi'], {
  meta: {
    title: '체크메이트 규칙 — 네 가지 소원 7회전 결승, 숨겨진 승리 조건을 찾아라',
    description: '네 가지 소원 결승 체크메이트의 규칙을 정리했어요. 5×5 판, 3판 2선승, 차례마다 1·2·3…으로 늘어나는 행동 횟수와 제한 시간, 말 이동·다람쥐 배치·징표 소유권 변경·특수 기물 구매와 환불, 아이콘 불빛으로만 알려 주는 승리 조건, 체크와 메이트까지.',
    keywords: ['체크메이트', '네 가지 소원 결승', '네 가지 소원 7회전', '추상 전략 게임', '네가지소원'],
  },
  title: '체크메이트 — 네 가지 소원 7회전 결승',
  name: '체크메이트',
  lead: '결승은 5×5 판 위의 1:1 추상 전략 게임이에요. 그런데 무엇을 해야 이기는지 아무도 말해 주지 않아요. 턴을 마칠 때마다 내가 채운 승리 조건의 아이콘에 불이 들어오고, 그 불빛으로 조건을 추리해야 해요.',
  summary: '아이콘 불빛으로만 드러나는 숨은 승리 조건을 추리하며 말을 움직이는 5×5 결승. 차례마다 해야 할 행동 수가 늘어요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 결승 진출자 2명.',
      '**판**: 5×5. 정해진 세 칸에 말을 놓고 시작해요.',
      '**승부**: 3라운드, 두 라운드를 먼저 이기면 최종 우승이에요.',
      '**선**: 1라운드의 선은 6회전의 두 번째 우승자가, 2라운드부터는 직전 라운드의 패자가 정해요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '늘어나는 차례', body: '번갈아 차례를 갖고, 차례마다 해야 하는 행동 수가 하나씩 늘어나요. 선 1회, 후 2회, 선 3회…예요. 제한 시간도 1분에서 시작해 10초씩 늘어요.' },
      { title: '행동 ① 말 이동', body: '내 말 하나를 골라 움직여요. 말마다 움직임이 달라요.' },
      { title: '행동 ② 다람쥐 배치', body: '빈칸에 내 다람쥐 하나를 놓아요. 다음 차례부터 움직일 수 있고, 이 행동은 한 번에 행동 3회로 쳐요.' },
      { title: '행동 ③ 징표 소유권 변경', body: '내 징표를 상대에게 넘기거나 상대의 징표를 가져와요. 징표를 가진 사람은 판 위의 자기 말이 7개를 넘으면 안 돼서, 넘치면 차례인 사람이 골라 7개가 되게 제거해요.' },
      { title: '행동 ④·⑤ 특수 기물', body: '징표가 있으면 상점에서 특수 기물을 사요. 값만큼 내 다람쥐를 판에서 치우고 원하는 빈칸에 기물을 놓아요. 환불은 징표가 없어도 되고, 값의 절반만큼 다람쥐를 돌려받아 바로 빈칸에 놓아요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '턴을 마치면, 내가 만족한 승리 조건의 아이콘에 불이 들어와요. 조건은 경기마다 다르고 아이콘으로만 간단히 표시돼요.',
      '모든 조건에 불이 들어오면 **체크**: 그 라운드를 이겨요.',
      '제한 시간 안에 정해진 행동을 다 하지 못하면 **메이트**: 상대가 그 라운드를 이겨요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '배치하거나 산 기물은 다음 차례부터 움직일 수 있어요.',
      '말과 특수 기물 각각의 움직임, 기물 가격은 정리에 자세히 적혀 있지 않아요.',
      '6회전 경매에서 살 수 있었던 "다람쥐 얻기" 같은 물건은 결승에서 행동 없이 다람쥐를 놓게 해 줬어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '체크메이트는 **규칙의 일부를 숨겨 둔 추상 전략 게임**이에요. 이기는 조건을 모르니 처음 몇 턴은 실험이에요. 어떤 행동 뒤에 어떤 아이콘이 켜지는지를 보고, 상대 아이콘이 켜질 때 판이 어땠는지도 함께 기록해야 해요.' },
    { type: 'cards', items: [
      { title: '늘어나는 행동 수는 양날의 칼', body: '차례마다 해야 할 행동이 늘어 판이 빠르게 커지고, 뒤로 갈수록 한 차례에 많은 일을 할 수 있어요. 하지만 행동을 다 채우지 못하면 즉시 지는 "메이트"라, 후반에는 할 수 있는 수가 남아 있는지가 생존 문제가 돼요. 판이 꽉 차면 다람쥐 배치(3회짜리 행동)가 남은 행동을 채우는 수단이 돼요.' },
      { title: '징표를 넘기는 이유', body: '징표가 있어야 특수 기물을 살 수 있지만, 징표를 가진 사람은 말이 7개로 제한돼요. 그래서 상대에게 징표를 넘겨 상대의 말을 강제로 줄이는 것도, 상대의 징표를 빼앗아 상점을 막는 것도 모두 공격이 될 수 있어요.' },
      { title: '불빛 읽기', body: '조건이 여러 개라면, 하나씩 켜지는 순간을 비교해 "말 수", "위치", "징표 보유" 같은 후보를 지워 나가야 해요. 상대의 불빛도 정보라, 상대가 무엇을 하다 불이 켜졌는지가 나에게도 단서예요.' },
    ], columns: 1 },
    { type: 'p', text: '3판 2선승이고 조건이 판마다 바뀌어, 한 판에서 배운 것을 그대로 쓸 수 없어요. 그래서 실험을 빨리 마치고 조건을 먼저 확신하는 쪽이 유리하고, 패자가 다음 판의 선을 정하는 규칙은 뒤진 사람에게 주는 작은 보정이에요.' },
  ],
  similar: [
    { name: '엘레우시스 (Eleusis)', players: '4–8명', alike: '숨겨진 규칙을 시행착오와 결과 표시로 추리해 가는 게임이에요.', differs: '카드를 내며 딜러가 정한 규칙을 맞히는 게임이고, 판이나 말이 없어요.' },
    { name: '산토리니 (Santorini)', players: '2–4명', alike: '5×5 판에서 말을 움직이고 무언가를 놓는 짧은 추상 전략 게임이에요.', differs: '승리 조건이 공개돼 있고(3층에 오르기), 행동 수가 늘어나지 않아요.' },
  ],
}, {
  meta: {
    title: 'Checkmate rules — Four Wishes final (round 7): find the hidden win condition',
    description: 'The rules of Checkmate, the final of Four Wishes: a 5×5 board, best of three, the number of actions and the time limit growing every turn, moving pieces, placing squirrels, passing the token, buying and refunding special pieces, win conditions shown only as icons that light up, and “check” and “mate”.',
    keywords: ['Four Wishes', 'Checkmate', '네 가지 소원', 'abstract strategy', 'hidden rules game'],
  },
  title: 'Checkmate — Four Wishes final (round 7)',
  name: 'Checkmate (체크메이트)',
  lead: 'The final is a one-on-one abstract game on a 5×5 board — but nobody tells you how to win. After each turn, icons for the win conditions you meet light up, and you must deduce the conditions from those lights.',
  summary: 'A 5×5 final whose win conditions appear only as lit icons, with more actions required every turn.',
  setup: [
    { type: 'list', items: [
      '**Players**: the two finalists.',
      '**Board**: 5×5, starting with pieces on three set squares.',
      '**Match**: three games; the first to two wins.',
      '**First player**: in game 1 chosen by round 6’s second winner; afterwards by the previous game’s loser.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Growing turns', body: 'Turns alternate, and each requires one more action than the last: 1 for the first player, 2 for the second, 3 for the first… The time limit starts at one minute and grows by ten seconds.' },
      { title: 'Action 1: move', body: 'Move one of your pieces; each piece moves differently.' },
      { title: 'Action 2: squirrel', body: 'Place one of your squirrels on an empty square; it can move from your next turn. This counts as three actions.' },
      { title: 'Action 3: the token', body: 'Give your token to the opponent or take theirs. A token holder may have at most seven pieces on the board; the player on turn removes any excess.' },
      { title: 'Actions 4–5: special pieces', body: 'With the token, buy a special piece by removing squirrels equal to its price and placing it on an empty square. Refunds need no token: return it and place half its price in squirrels at once.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'After your turn, icons for the win conditions you satisfy light up. Conditions differ every game and are shown only as icons.',
      'All lit is **check**: you win the game.',
      'Failing to complete your actions in time is **mate**: your opponent wins the game.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Placed or bought pieces can move from your next turn.',
      'The movement of each piece and the price of special pieces are not described in detail.',
      'Items bought in round 6, such as one granting a free squirrel, carried into the final.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Checkmate is **an abstract game with part of its rules hidden**. Not knowing how to win, the first turns are experiments: note which icons light after which actions, and what the board looked like when your opponent’s lit.' },
    { type: 'cards', items: [
      { title: 'More actions cut both ways', body: 'Growing turns make the board fill fast and let you do more later, but failing to use them all is an instant “mate”, so late on, having enough legal moves is survival. Squirrels, worth three actions each, are a way to burn the remainder.' },
      { title: 'Why give the token away', body: 'The token opens the shop but caps its holder at seven pieces. Handing it over can force your opponent to remove pieces; taking it can shut them out of the shop. Both are attacks.' },
      { title: 'Reading the lights', body: 'With several conditions, compare the moments each lights to rule out candidates such as piece count, position or holding the token. The opponent’s lights are information too.' },
    ], columns: 1 },
    { type: 'p', text: 'Conditions change every game in a best of three, so lessons do not carry over directly. Finishing the experiments and committing first is an edge, and letting the loser choose who starts next is a small handicap for the player behind.' },
  ],
  similar: [
    { name: 'Eleusis', players: '4–8', alike: 'Deduce a hidden rule from trial and the feedback you get.', differs: 'A card game guessing the dealer’s rule, with no board.' },
    { name: 'Santorini', players: '2–4', alike: 'A short abstract game of moving and placing on a 5×5 board.', differs: 'The win condition is public (reach the third level) and actions do not grow.' },
  ],
});
