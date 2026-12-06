// 대학전쟁 season 3, round 3 to the final: 시그널 수사3, 럭키 21, 릴레이 매치 (revival), 평균의 딜레마, 블록 오목,
// 비공개 동아리, 투시 포커, and the final's 레인보우 체스, 수식 데스노트, 메이즈 크래프트.
import { eps, final, round, uwGame } from './shared';

const S = 3 as const;
const R3 = eps(4, 5);
const R4 = eps(6);
const R5 = eps(7);
const FIN = eps(8);

export const signalInvestigation3 = uwGame({ season: S, slug: 'signal-investigation-3', kind: 'main', when: round(3), episode: R3, page: 3, related: ['missingStudy', 'hiddenWordLiar', 'mysterySign'] }, {
  meta: {
    title: '시그널 수사3 규칙 — 대학전쟁3 3회전 메인 매치, 반쪽 문장 110장으로 범인 찾기',
    description: '대학전쟁 시즌3 3회전 메인 매치 시그널 수사3의 규칙을 정리했어요. 앞뒤 반쪽으로 잘려 섞인 55개 문장(카드 110장), 용의자 8명의 직업 추리와 실패 페널티, 금고 속 CCTV 사진 20장, 1시간 30분 제한, 걸린 시간의 합으로 가리는 계열 승패까지.',
    keywords: ['시그널 수사3', '대학전쟁3 시그널 수사', '대학전쟁3 메인 매치', '추리 게임', '대학전쟁 시즌3'],
  },
  title: '시그널 수사3 — 대학전쟁3 3회전 메인 매치',
  name: '시그널 수사3',
  lead: '문장 55개가 앞뒤 반쪽으로 잘려 110장의 카드로 섞여 있어요. 문장을 맞춰 용의자들의 직업을 알아내면 금고가 열리고, 금고 속 사진과 문장으로 범인을 찾아요.',
  summary: '잘린 문장 카드로 용의자의 직업을 추리하고, 금고 속 CCTV 사진으로 범인을 찾는 대형 추리. 걸린 시간으로 승부.',
  setup: [
    { type: 'list', items: [
      '**인원**: 남은 다섯 팀이 메디컬과 이공계 두 계열로 겨뤄요.',
      '**카드**: 55개 문장을 앞부분(A)과 뒷부분(B)으로 나눠 무작위로 섞은 110장.',
      '**용의자**: 8명.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '1라운드: 직업 추리', body: '반쪽 문장들을 맞춰 용의자 8명의 직업을 추리해요.' },
      { title: '금고', body: '직업 추리에 성공한 팀은 금고 비밀번호를 얻어요. 금고에는 CCTV 사진 20장과 용의자 8명·피해자 1명의 사진이 들어 있어요.' },
      { title: '2라운드: 범인 추리', body: '금고 속 사진과 1라운드의 카드를 함께 써서 범인을 찾아요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '범인을 찾기까지 **걸린 시간의 합이 적은 계열**이 이겨요.',
      '데스 매치에 나갈 팀은 진 계열에서 나와요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '직업 추리에 두 번째로 실패할 때부터 실패마다 10분의 페널티가 붙어요.',
      '어느 팀이든 처음으로 직업 추리에 성공하는 순간부터 모든 팀에게 1시간 30분의 제한 시간이 주어져요.',
      '이번 회전부터 에이스 선발전과 베네핏 매치는 열리지 않았어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '시그널 수사3은 시리즈의 "시그널 수사" 가운데 가장 큰 판이에요. 시즌1이 **정보를 전하는** 게임, 시즌2가 **언어를 해독하는** 게임이었다면, 시즌3은 **흩어진 단서를 조립하는** 게임이에요.' },
    { type: 'cards', items: [
      { title: '반쪽 문장 맞추기', body: '110장을 55쌍으로 맞추는 일은 문법(주어로 끝나는 앞부분과 서술어로 시작하는 뒷부분)과 내용(같은 사람을 가리키는 단어)을 함께 써야 빨라요. 한 사람이 문법으로 후보를 거르고 다른 사람이 내용으로 확정하는 분업이 좋아요.' },
      { title: '시간이 점수', body: '정답 여부가 아니라 걸린 시간의 합이 승부라, 확신 없는 직업 추리로 페널티를 받는 것이 가장 비싼 실수예요. 첫 실패는 공짜지만 두 번째부터 10분씩 늘어나요.' },
      { title: '사진은 시간선', body: 'CCTV 사진 20장은 사건 전후의 순간들이에요. 시간 순서로 늘어놓고, 문장 카드에서 얻은 직업과 습관을 겹쳐 보면 누가 언제 어디 있었는지가 드러나요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '셜록 홈즈 컨설팅 탐정', players: '1–8명', alike: '흩어진 문서와 단서를 모아 사건의 범인을 밝히는 협력 추리예요.', differs: '시간이 아니라 적게 들른 장소의 수로 점수를 매겨요.' },
    { name: '사라진 퍼즐 작가의 서재 (PUZZLTHINK)', players: '1명', alike: '여러 단서를 조합해 숨은 사실을 추리하는 사건형 퍼즐이에요.', differs: '혼자 풀고, 팀 대항이나 시간 합산이 없어요.' },
  ],
  note: '실제 문장과 사건의 내용은 옮기지 않았어요.',
}, {
  meta: {
    title: 'Signal Investigation 3 rules — University War 3, round 3 main match',
    description: 'The rules of Signal Investigation 3 (시그널 수사3) from University War season 3: 55 sentences cut in half into 110 cards, deducing eight suspects’ jobs with a failure penalty, a safe with 20 CCTV photos, a 90-minute limit, and divisions ranked by total time.',
    keywords: ['Signal Investigation 3', 'University War 3 main match', 'deduction game', '대학전쟁3 시그널 수사3'],
  },
  title: 'Signal Investigation 3 — University War 3, round 3 main match',
  name: 'Signal Investigation 3 (시그널 수사3)',
  lead: 'Fifty-five sentences are cut into front and back halves and shuffled into 110 cards. Rebuild them to learn the suspects’ jobs, open a safe, and find the culprit from its photos and the sentences.',
  summary: 'Rebuild halved sentences to learn suspects’ jobs, then use CCTV photos to find the culprit; time decides.',
  setup: [
    { type: 'list', items: [
      '**Players**: the five remaining teams in two divisions.',
      '**Cards**: 110 — fifty-five sentences split into first halves (A) and second halves (B), shuffled.',
      '**Suspects**: eight.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Round 1: jobs', body: 'Reassemble the half-sentences to work out the eight suspects’ occupations.' },
      { title: 'The safe', body: 'A team with the right jobs gets the safe code. Inside: twenty CCTV photos and photos of the eight suspects and the victim.' },
      { title: 'Round 2: the culprit', body: 'Use the photos and the round-1 cards to identify the culprit.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**The division with the lower total time** wins.',
      'The death-match teams come from the losing division.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'From the second failed job guess, each failure adds ten minutes.',
      'Once any team gets the jobs right, every team has 90 minutes left.',
      'From this round on, the ace selection and benefit match were dropped.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Signal Investigation 3 is the series’ biggest. If season 1 was about **passing information** and season 2 about **decoding a language**, season 3 is about **assembling scattered clues**.' },
    { type: 'cards', items: [
      { title: 'Matching halves', body: 'Pairing 110 cards goes fastest using grammar (where a first half ends, how a second half begins) and content (words about the same person) together; one filters by grammar while another confirms by content.' },
      { title: 'Time is the score', body: 'Total time, not correctness, decides, so an unsure job guess that triggers a penalty is the costliest mistake; the first failure is free, then each costs ten minutes.' },
      { title: 'Photos are a timeline', body: 'Twenty CCTV stills cover the moments around the crime. Put them in order and overlay what the sentences reveal about jobs and habits to see who was where, when.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Sherlock Holmes Consulting Detective', players: '1–8', alike: 'A cooperative case solved by assembling scattered documents and clues.', differs: 'Scored by how few leads you follow, not time.' },
    { name: 'Missing Puzzler (PUZZLTHINK)', players: '1', alike: 'A case puzzle combining clues to uncover hidden facts.', differs: 'Solo, with no teams or time totals.' },
  ],
  note: 'The actual sentences and case are not reproduced.',
});

export const lucky21 = uwGame({ season: S, slug: 'lucky-21', kind: 'death', when: round(3), episode: R3, page: 3, related: ['blindGomoku', 'piggyBank', 'hitStay'] }, {
  meta: {
    title: '럭키 21 규칙 — 대학전쟁3 3회전 데스 매치, 외운 카드판에서 합 21 모으기',
    description: '대학전쟁 시즌3 3회전 데스 매치 럭키 21의 규칙을 정리했어요. 뒤집힌 숫자 카드 49장의 7×7 판, 4분 암기, 공용 말을 최대 3칸 움직이고 확인·획득·버리기·패스 중 하나, 합 21 세 장 등록과 특수 카드 2점, 아이템, 4점 선승 3라운드까지.',
    keywords: ['럭키 21', '대학전쟁3 럭키 21', '대학전쟁3 데스 매치', '21 게임', '대학전쟁 시즌3'],
  },
  title: '럭키 21 — 대학전쟁3 3회전 데스 매치',
  name: '럭키 21',
  lead: '7×7 판에 숫자 카드 49장이 뒤집혀 있어요. 4분 동안 외운 뒤, 둘이 함께 쓰는 말 하나를 움직여 카드를 모으고, 합이 21인 세 장을 등록해 점수를 얻어요.',
  summary: '외운 카드판 위에서 공용 말을 움직여 카드를 모으고, 합 21인 세 장을 등록하는 1:1 기억·계산 대결.',
  setup: [
    { type: 'list', items: [
      '**인원**: 데스 매치 팀끼리 1:1.',
      '**판**: 7×7에 뒤집힌 숫자 카드 49장. 가운데에 공용 말 하나.',
      '**카드**: 특수 카드 11장(숫자 7 카드 4장, 클로버 표시 카드 7장)과 기본 카드 38장.',
      '**암기**: 선후공을 정한 뒤 4분 동안 판의 앞면을 외워요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '이동', body: '30초 안에 공용 말을 상하좌우로 최대 3칸 움직여요. 선공의 첫 차례는 1칸만 가요. 두 번째 차례부터는 상대가 직전에 출발한 칸으로 되돌아갈 수 없어요.' },
      { title: '행동 하나', body: '확인(도착한 칸의 카드를 둘이 함께 보고 다시 덮기), 획득(그 카드를 가져오기, 최대 4장, 가진 카드는 공개), 버리기(빈칸이면 내 카드 한 장을 뒤집어 놓기), 패스 중 하나를 해요.' },
      { title: '등록', body: '합이 21이 되는 내 카드 세 장을 아무 때나 등록할 수 있어요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '특수 카드 세 장으로 등록하면 **+2점**, 그 밖에는 **+1점**이에요.',
      '**4점을 먼저** 얻으면 라운드 승리. 3라운드로 진행하고, 3라운드에만 같은 사람이 다시 나올 수 있어요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '라운드마다 한 번, 아이템 하나를 써요: 5칸 이동권(최대 5칸 이동) 또는 1장 버리기(차례를 쓰지 않고 원하는 빈칸에 카드 1장 버리기).',
      '1라운드 선후공은 메인 매치 성적이 높은 팀이, 그다음은 직전 라운드에서 진 팀이 정해요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '럭키 21은 **둘이 같은 말을 쓰는** 기억 게임이에요. 내가 말을 어디에 두느냐가 다음 차례 상대가 닿을 수 있는 카드를 정해요.' },
    { type: 'cards', items: [
      { title: '7 세 장의 유혹', body: '7+7+7 = 21이고 7은 특수 카드라 한 번에 2점이에요. 7은 네 장뿐이니 두 사람이 서로 7을 노리면, 상대가 7을 두 장 가졌을 때 남은 7의 위치를 먼저 막는 것이 중요해져요.' },
      { title: '말 위치가 수비', body: '말은 최대 3칸 움직이고 상대의 직전 출발 칸으로 되돌아갈 수 없어요. 내 차례를 마칠 때 말 주변 3칸 안에 상대에게 필요한 카드가 없도록 두면 상대의 선택지가 줄어요.' },
      { title: '네 장의 손패', body: '최대 4장만 가질 수 있고 가진 카드는 공개돼요. 손에 두 장이 있으면 필요한 세 번째 카드의 값이 정해지므로, 상대도 그 값을 알아요. 버리기로 손패를 정리하는 타이밍과 확인으로 기억을 새로 고치는 타이밍이 승부처예요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '블랙잭 (21)', players: '2명 이상', alike: '카드의 합을 21에 맞추는 게임이에요.', differs: '21을 넘지 않게 가까이 가는 게임이고, 판을 외우지 않아요.' },
    { name: 'Hit,Stay (PUZZLTHINK)', players: '2–5명', alike: '카드 합의 목표값을 두고 받을지 멈출지를 판단해요.', differs: '판이나 기억 요소 없이 베팅으로 겨뤄요.' },
  ],
  note: '등록한 카드가 어디로 가는지, 클로버 카드의 숫자 범위는 확인하지 못했어요.',
}, {
  meta: {
    title: 'Lucky 21 rules — University War 3, round 3 death match',
    description: 'The rules of Lucky 21 (럭키 21) from University War season 3: 49 face-down number cards on a 7×7 board, four minutes to memorise, a shared pawn moving up to three squares, check, take, discard or pass, registering three cards summing to 21, special cards worth 2, items, first to 4.',
    keywords: ['Lucky 21', 'University War 3 death match', 'memory card game', '대학전쟁3 럭키 21'],
  },
  title: 'Lucky 21 — University War 3, round 3 death match',
  name: 'Lucky 21 (럭키 21)',
  lead: 'Forty-nine number cards lie face down on a 7×7 board. After four minutes of memorising, move one shared pawn to collect cards and register three that sum to 21.',
  summary: 'Move a shared pawn over a memorised card grid to collect three cards that sum to 21.',
  setup: [
    { type: 'list', items: [
      '**Players**: one-on-one between death-match teams.',
      '**Board**: 49 face-down number cards on a 7×7 grid, one shared pawn in the centre.',
      '**Cards**: eleven specials (four 7s and seven cards marked with a clover) and 38 basic cards.',
      '**Memorise**: after deciding the order, four minutes to learn the faces.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Move', body: 'Within 30 seconds move the pawn up to three squares orthogonally (only one on the first player’s first turn). From the second turn, it may not return to the square the opponent just started from.' },
      { title: 'One action', body: 'Check (both see the card under the pawn, then it is turned back), take it (hand limit four, held cards face up), discard (on an empty square, place one of your cards face down) or pass.' },
      { title: 'Register', body: 'At any time, register three of your cards summing to 21.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'Three special cards score **+2**; any other trio **+1**.',
      '**First to 4** wins a game; three games, with repeat players only in game 3.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Once per game, one item: a five-square move, or discarding one card to any empty square without using your turn.',
      'Game 1’s order is chosen by the better main-match team; then by the previous game’s loser.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Lucky 21 is a memory game where **both players drive the same pawn**: where you leave it decides which cards the opponent can reach next.' },
    { type: 'cards', items: [
      { title: 'The lure of three 7s', body: '7+7+7 = 21 and 7s are special, worth 2 at once. With only four 7s, once the opponent holds two, blocking the remaining ones comes first.' },
      { title: 'The pawn as defence', body: 'The pawn moves at most three squares and cannot return to the opponent’s last start. End your turn with nothing they need within reach.' },
      { title: 'A four-card hand', body: 'Hands are capped at four and visible, so two held cards fix the value of the third — and the opponent knows it too. When to discard and when to check to refresh memory decides games.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Blackjack', players: '2+', alike: 'Card totals aiming at 21.', differs: 'You get close without going over; no board to memorise.' },
    { name: 'Hit,Stay (PUZZLTHINK)', players: '2–5', alike: 'Decide to take or stop around a card-total target.', differs: 'A betting game without a board or memory.' },
  ],
  note: 'Where registered cards go and the range of the clover cards could not be confirmed.',
});

export const relayMatch3 = uwGame({ season: S, slug: 'relay-match', kind: 'revival', when: round(3), episode: R3, page: 3, related: ['nemoCount', 'gradation', 'hiddenWord'] }, {
  meta: {
    title: '릴레이 매치 규칙 — 대학전쟁3 3회전 패자부활전, 목숨을 나눈 세 팀의 1:1 연전',
    description: '대학전쟁 시즌3 3회전 패자부활전 릴레이 매치의 규칙을 정리했어요. 팀마다 6개의 목숨 분배, 호스트가 고르는 종목과 상대, 시간 이동·픽셀 아트·포토 메모리 세 종목, 한 번뿐인 우선권, 오답 뒤 10초 기회와 승점으로 정하는 부활까지.',
    keywords: ['대학전쟁3 릴레이 매치', '대학전쟁3 패자부활전', '픽셀 아트', '포토 메모리', '대학전쟁 시즌3'],
  },
  title: '릴레이 매치 — 대학전쟁3 3회전 패자부활전',
  name: '릴레이 매치',
  lead: '이미 떨어진 세 팀에게 갑자기 주어진 두 번째 기회예요. 팀마다 목숨 여섯 개를 나눠 갖고, 호스트가 고른 종목과 상대로 1:1 대결을 이어 가요.',
  summary: '탈락 팀 셋이 목숨을 나눠 갖고 1:1 연전을 벌여, 승점 1위만 부활하는 패자부활전.',
  setup: [
    { type: 'list', items: [
      '**인원**: 앞선 데스 매치에서 진 세 팀.',
      '**목숨**: 팀마다 6개. 팀 안에서 자유롭게 나누되 모든 사람이 적어도 하나는 가져야 해요.',
      '**종목**: 세 가지, 종목마다 문제 6개. 다 쓴 종목은 더 고를 수 없어요.',
    ] },
    { type: 'table', head: ['유형', '종목', '내용'], rows: [
      ['추리', '시간 이동', '괄호 안의 숫자를 한 번씩만 써서 문장이 성립하게 만들어요.'],
      ['공간지각', '픽셀 아트', '3×3 픽셀 그림 9개 중 3개를 겹쳐 제시된 그림을 만들어요. 돌리기는 되고 뒤집기는 안 돼요. 다른 색은 1:1로 섞여요.'],
      ['암기', '포토 메모리', '그림 10장을 10초 간격으로 본 뒤 질문 9개에 답해요.'],
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '첫 호스트', body: '가장 늦게 탈락한 팀이 첫 호스트 권한을 가져요.' },
      { title: '지목', body: '호스트가 종목과 대결 상대를 골라 1:1로 붙어요.' },
      { title: '결과', body: '이긴 사람은 팀 승점 1점과 호스트 자격을 얻고, 진 사람은 목숨 하나를 잃어요. 목숨이 0이 되면 더 나올 수 없어요.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['더 진행할 수 없게 되면 끝나고, **승점이 가장 높은 팀**이 부활해 4회전으로 가요. 나머지 두 팀은 최종 탈락이에요.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      '팀마다 한 번, 호스트가 지목한 뒤 30초 안에 "우선권"을 써서 지목된 사람 대신 원하는 팀원을 내보낼 수 있어요.',
      '틀린 답을 내면 10초 동안 상대만 답할 수 있어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '이 릴레이 매치의 핵심은 **목숨 분배**예요. 목숨 여섯 개를 네 명에게 나누니, 누군가에게 몰아 주면 다른 누군가는 한 번 지면 끝이에요.' },
    { type: 'cards', items: [
      { title: '강한 사람에게 목숨을', body: '승점은 이길 때만 쌓이고, 이긴 사람이 호스트가 되어 다음 종목과 상대를 고르니, 연승할 수 있는 사람에게 목숨을 몰아 주면 그 사람이 판을 오래 끌고 가요. 반대로 상대 팀의 목숨 하나짜리 선수를 골라 지목하면 빠르게 인원을 줄일 수 있어요.' },
      { title: '우선권의 쓰임', body: '호스트는 상대 팀의 약한 사람을 약한 종목으로 지목하려 해요. 한 번뿐인 우선권은 그 지목을 끊고 강한 사람을 내보내는 수단이니, 결정적인 순간까지 아껴 두는 편이 좋아요.' },
      { title: '종목 고갈', body: '종목마다 문제가 여섯 개라, 우리 팀이 강한 종목은 일찍 쓰이지 않게 하고 약한 종목을 먼저 소진시키는 것도 방법이에요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '피라미드 게임 (대학전쟁2)', players: '여러 명', alike: '호스트가 종목과 상대를 고르는 1:1 연전이에요.', differs: '목숨 대신 등급을 오르내리고, 팀 점수로 베네핏을 가려요.' },
    { name: '서바이벌 퀴즈 (목숨제)', players: '여러 명', alike: '틀릴 때마다 목숨을 잃고 다 잃으면 빠져요.', differs: '목숨을 팀 안에서 나누는 전략이 없어요.' },
  ],
  note: '시간 이동 문제의 정확한 형식은 정리 자료에 예시만 있어 일반 규칙으로만 적었어요.',
}, {
  meta: {
    title: 'Relay Match rules — University War 3, round 3 revival match',
    description: 'The rules of the Relay Match (릴레이 매치) from University War season 3’s revival: six lives per team to share out, a host choosing events and opponents, Time Shift, Pixel Art and Photo Memory, a one-time priority call, ten seconds after a miss, and the top team revived.',
    keywords: ['University War 3 revival match', 'Relay Match', 'Pixel Art', 'Photo Memory', '대학전쟁3 릴레이 매치'],
  },
  title: 'Relay Match — University War 3, round 3 revival match',
  name: 'Relay Match (릴레이 매치)',
  lead: 'A sudden second chance for three already-eliminated teams. Each shares six lives among its players and duels one-on-one in events and against opponents chosen by the host.',
  summary: 'Three eliminated teams share out lives and duel one-on-one; only the top scorer returns.',
  setup: [
    { type: 'list', items: [
      '**Players**: the three teams that lost their death matches.',
      '**Lives**: six per team, split freely as long as everyone has at least one.',
      '**Events**: three, six problems each; a spent event cannot be chosen again.',
    ] },
    { type: 'table', head: ['Type', 'Event', 'What you do'], rows: [
      ['Inference', 'Time Shift', 'Use each number in the brackets once to make a sentence true.'],
      ['Spatial', 'Pixel Art', 'Overlay three of nine 3×3 pixel pictures to make the target; rotation allowed, mirroring not; different colours mix one to one.'],
      ['Memory', 'Photo Memory', 'See ten pictures at ten-second intervals, then answer nine questions.'],
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'First host', body: 'The last team to have been eliminated hosts first.' },
      { title: 'Call', body: 'The host picks an event and an opponent for a one-on-one.' },
      { title: 'Result', body: 'The winner earns a team point and becomes host; the loser loses a life and is out at zero.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['When play can no longer continue, **the highest-scoring team** is revived into round 4; the other two are out for good.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Once per team, within 30 seconds of the host’s call, a "priority" swaps the called player for a teammate of your choice.',
      'After a wrong answer, only the opponent may answer for ten seconds.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'This relay turns on **how lives are shared**: six across four players means stacking one player leaves another a single loss from elimination.' },
    { type: 'cards', items: [
      { title: 'Lives to the strong', body: 'Points come only from wins, and the winner hosts next, so stacking lives on a player who can string wins together lets them run the game. Calling an opponent with a single life thins their team fast.' },
      { title: 'Using priority', body: 'Hosts call weak players in weak events; the one-time priority breaks that call and sends in your best. Save it for the moment that matters.' },
      { title: 'Spending events', body: 'Six problems per event: burn off your weak events and keep your strong ones from being used up early.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Pyramid Game (University War 2)', players: 'Many', alike: 'A host picks events and opponents for one-on-one duels.', differs: 'Grades rise and fall instead of lives; team totals decide a benefit.' },
    { name: 'Lives-based quiz shows', players: 'Many', alike: 'Lose a life per miss, out at zero.', differs: 'No sharing of lives within a team.' },
  ],
  note: 'The exact format of Time Shift is known only from examples, so only the general rule is given.',
});

export const averageDilemma = uwGame({ season: S, slug: 'average-dilemma', kind: 'main', when: round(4), episode: R4, page: 4, related: ['timeAuction', 'goldSilverBronze', 'equationSignal'] }, {
  meta: {
    title: '평균의 딜레마 규칙 — 대학전쟁3 4회전 메인 매치, 가장 큰 값·작은 값·그 평균',
    description: '대학전쟁 시즌3 4회전 메인 매치 평균의 딜레마의 규칙을 정리했어요. 0–40 숫자 카드와 +·−·× 기호로 만드는 세 칸 수식, 맥시멈·미니멈 매치 1점과 평균값 매치 2점, 동점 처리, 순서 교체권과 한 칸 공개권, 남은 다섯 장의 연속 보너스까지.',
    keywords: ['평균의 딜레마', '대학전쟁3 평균의 딜레마', '대학전쟁3 메인 매치', '심리 게임', '대학전쟁 시즌3'],
  },
  title: '평균의 딜레마 — 대학전쟁3 4회전 메인 매치',
  name: '평균의 딜레마',
  lead: '숫자 카드 두 장과 기호 하나로 수식을 만들어 가장 큰 값, 0 이상의 가장 작은 값, 그리고 그 둘의 평균을 차례로 겨뤄요. 한 번 쓴 숫자는 사라져요.',
  summary: '0–40 카드로 최댓값·최솟값·그 평균을 차례로 겨루는 심리 전략전. 한 번 쓴 카드는 사라져요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 계열이 사라지고 남은 네 팀의 팀 대항전이에요.',
      '**카드**: 팀마다 0–40 숫자 카드(41장)와 +, −, × 기호 카드 3장.',
      '**수식**: 숫자–기호–숫자, 세 칸.',
      '**라운드**: 6라운드. 라운드마다 맥시멈·미니멈·평균값 매치를 해요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '맥시멈 매치 (1점)', body: '세 칸 중 한 칸을 가린 채 수식을 내요. 가장 큰 값을 만든 팀이 1점이에요.' },
      { title: '미니멈 매치 (1점)', body: '역시 한 칸을 가린 채 내요. 0 이상의 가장 작은 값을 만든 팀이 1점이에요.' },
      { title: '평균값 매치 (2점)', body: '세 칸을 모두 공개해 내요. 맥시멈 1등 값과 미니멈 1등 값의 평균을 만든 팀이 2점이에요. 정확히 만든 팀이 없으면 가장 가까운 팀이 가져가요.' },
      { title: '카드 소모', body: '쓴 숫자 카드는 버려지고, 기호 카드는 라운드마다 다시 채워져요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '6라운드 뒤 **누적 승점 하위 두 팀**이 데스 매치로 가요. 동점이면 남은 카드의 합이 낮은 팀이 하위예요.',
      '6라운드 뒤 남은 숫자 카드 다섯 장이 **연속된 수**면 1점을 더 받아요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '맥시멈·미니멈에서 공동 1등이 나오면 그다음 순위 팀이 1점을 가져가요. 모두 같으면 평균값 매치는 그 값들의 평균을 써요.',
      '평균값 매치에서 두 팀이 공동 1등이면 1점씩, 세 팀 이상이면 아무도 점수를 얻지 못해요.',
      '팀마다 한 번, "순서 교체권"(원하는 순서에 수식 제출)이나 "한 칸 공개권"(세 칸 중 한 칸만 공개) 중 하나를 써요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '평균의 딜레마는 이름 그대로 **딜레마의 연속**이에요. 큰 카드를 써야 맥시멈을 이기지만, 큰 카드는 한 번 쓰면 사라지고, 맥시멈·미니멈의 결과가 평균값 매치의 목표를 정해요.' },
    { type: 'cards', items: [
      { title: '카드 예산', body: '6라운드 × 세 매치 × 숫자 두 장 = 36장을 쓰고 41장 중 다섯 장이 남아요. 큰 수 곱셈(40×39)으로 맥시멈을 한 번 이기면 그 두 장은 영원히 사라지니, 매 라운드 맥시멈을 노리는 것은 불가능해요. 언제 큰 카드를 쓸지 정하는 예산 게임이에요.' },
      { title: '공동 1등을 노리는 방해', body: '공동 1등이면 점수가 다음 팀으로 넘어가요. 상대가 이길 것 같은 값을 똑같이 만들어 공동 1등을 만들면, 내가 이기지 못해도 상대의 점수를 지울 수 있어요.' },
      { title: '평균값은 2점', body: '평균값 매치는 맥시멈·미니멈을 합친 것만큼의 점수예요. 앞의 두 매치에서 가린 한 칸 때문에 1등 값을 정확히 알기 어려우니, 다른 팀의 공개된 두 칸으로 1등 값을 추리하는 능력이 점수로 이어져요. 남은 카드로 원하는 값을 만들 수 있는지도 미리 따져야 해요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '평균의 2/3 맞히기 (Keynesian beauty contest)', players: '여러 명', alike: '다른 사람들이 낼 값을 읽어 평균과 관련된 목표를 맞혀요.', differs: '숫자를 자유롭게 내고, 카드 소모나 수식이 없어요.' },
    { name: '금은동 (PUZZLTHINK)', players: '2명 이상', alike: '한정된 자원을 언제 크게 쓸지 정하는 심리 싸움이에요.', differs: '수식 없이 입찰 순위로 메달을 나눠요.' },
  ],
  note: '네 팀이 수식을 내는 순서와, 가린 칸을 언제 공개하는지는 확인하지 못했어요.',
}, {
  meta: {
    title: 'Average Dilemma rules — University War 3, round 4 main match',
    description: 'The rules of Average Dilemma (평균의 딜레마) from University War season 3: three-square equations from cards 0–40 and +, − and ×, maximum and minimum matches for 1 point and an average match for 2, tie rules, order-swap and one-reveal items, and a bonus for five consecutive leftovers.',
    keywords: ['Average Dilemma', 'University War 3 main match', 'strategy number game', '대학전쟁3 평균의 딜레마'],
  },
  title: 'Average Dilemma — University War 3, round 4 main match',
  name: 'Average Dilemma (평균의 딜레마)',
  lead: 'Build a number–symbol–number equation to win the biggest value, then the smallest value of at least zero, then their average. Every number card can be used only once.',
  summary: 'Compete for the maximum, the minimum and their average with single-use cards 0–40.',
  setup: [
    { type: 'list', items: [
      '**Players**: divisions are gone; the four remaining teams play for themselves.',
      '**Cards**: numbers 0–40 (41 cards) and three symbol cards, +, − and ×, per team.',
      '**Equation**: number, symbol, number — three squares.',
      '**Rounds**: six, each with a maximum, a minimum and an average match.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Maximum (1 pt)', body: 'Submit an equation with one of its three squares hidden; the largest value scores 1.' },
      { title: 'Minimum (1 pt)', body: 'Again with one square hidden; the smallest value of at least zero scores 1.' },
      { title: 'Average (2 pts)', body: 'Submit with all three squares open; the team that makes the average of the maximum and minimum winners scores 2, or the closest if nobody hits it.' },
      { title: 'Cards', body: 'Number cards are discarded after use; symbol cards reset each round.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'After six rounds **the bottom two teams** go to the death match; ties go against the team whose leftover cards sum lower.',
      'If the five number cards left after round 6 are **consecutive**, you gain a point.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'A shared first place in maximum or minimum passes the point to the next team; if all tie, the average match uses the average of those values.',
      'In the average match, two joint winners score 1 each; three or more score nothing.',
      'Once per team: an "order swap" (submit when you like) or a "one reveal" (show only one of the three squares).',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Average Dilemma is, as named, **one dilemma after another**: big cards win maximums but vanish once used, and the maximum and minimum results set the average match’s target.' },
    { type: 'cards', items: [
      { title: 'A card budget', body: 'Six rounds × three matches × two numbers = 36 of 41 cards, leaving five. Winning a maximum with 40×39 spends those cards for good, so you cannot chase every maximum; it is a budgeting game.' },
      { title: 'Spoiling by tying', body: 'A shared first place passes the point down. Matching the value a rival is about to win erases their point even if you do not win.' },
      { title: 'The average is worth 2', body: 'The average match equals the other two combined. The hidden square makes winning values uncertain, so reading them from the open squares pays off — and you must check your remaining cards can make the target.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Guess 2/3 of the average (Keynesian beauty contest)', players: 'Many', alike: 'Read others’ choices to hit a target tied to the average.', differs: 'Numbers are free, with no cards or equations.' },
    { name: 'Gold Silver Bronze (PUZZLTHINK)', players: '2+', alike: 'A mind game of when to spend a limited resource big.', differs: 'No equations: medals by bid rank.' },
  ],
  note: 'The order in which teams submit and when hidden squares are revealed could not be confirmed.',
});

export const blockOmok = uwGame({ season: S, slug: 'block-omok', kind: 'death', when: round(4), episode: R4, page: 4, related: ['blockstack', 'flipOmok', 'pointOmok'] }, {
  meta: {
    title: '블록 오목 규칙 — 대학전쟁3 4회전 데스 매치, 블록을 눕히고 쌓아 위에서 보는 오목',
    description: '대학전쟁 시즌3 4회전 데스 매치 블록 오목의 규칙을 정리했어요. 5×5 판, 팀마다 색이 다른 블록 5개와 고정 블록, 판에 눕히거나 다른 블록 위에 걸치는 두 가지 착수, 고정 블록 뒤쪽 2턴 금지, 10개를 다 놓은 뒤의 이동, 위에서 본 오목 승리와 5라운드까지.',
    keywords: ['블록 오목', '대학전쟁3 블록 오목', '대학전쟁3 데스 매치', '입체 오목', '대학전쟁 시즌3'],
  },
  title: '블록 오목 — 대학전쟁3 4회전 데스 매치',
  name: '블록 오목',
  lead: '돌 대신 블록으로 두는 5×5 오목이에요. 블록을 판에 눕히거나 다른 블록 위에 걸쳐 쌓을 수 있고, 위에서 내려다봤을 때 내 색으로 다섯 칸이 이어지면 이겨요.',
  summary: '블록을 눕히고 쌓아, 위에서 본 판에 내 색 다섯 칸 한 줄을 먼저 만드는 1:1 입체 오목.',
  setup: [
    { type: 'list', items: [
      '**인원**: 1:1, 5라운드. 5라운드에만 같은 사람이 다시 나올 수 있어요.',
      '**판**: 가로 5칸, 세로 5칸.',
      '**블록**: 팀마다 자기 색 블록 5개. 그중 하나씩은 판 위에 고정된 채 시작해요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '착수 (1분)', body: '번갈아 1분 안에 블록 하나를 놓아요. 블록의 세 면이 모두 판에 닿게 눕히거나, 한 면만 판에 닿게 하고 이미 놓인 다른 블록 위에 걸쳐 놓아요.' },
      { title: '이동', body: '열 개의 블록이 모두 놓인 뒤부터는 자기 블록을 옮길 수 있어요. 상대 블록이 위에 얹힌 블록은 옮길 수 없어요.' },
      { title: '판정', body: '위에서 봤을 때 자기 색으로 오목(다섯 칸 한 줄)을 만든 사람이 이겨요.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['위에서 본 판에 **내 색 다섯 칸 한 줄**을 먼저 만들면 라운드 승리예요.'] },
  ],
  exceptions: [
    { type: 'list', items: ['고정 블록 뒤쪽 구역에는 처음 2턴 동안 블록을 놓을 수 없어요.'] },
  ],
  analysis: [
    { type: 'p', text: '5×5 판의 오목은 한 줄이 판의 끝에서 끝까지예요. 줄 하나를 막는 데 한 칸이면 충분하니, 평면에서는 거의 승부가 나지 않아요. 블록 오목은 **위에 덮는 수**로 그 막힘을 풀어요.' },
    { type: 'cards', items: [
      { title: '덮으면 바뀐다', body: '위에서 보는 색으로 판정하니, 상대 블록 위에 내 블록을 걸치면 그 칸들이 내 색으로 바뀌어요. 막힌 줄을 되살리는 유일한 방법이자, 상대의 줄을 지우는 가장 강한 수비예요.' },
      { title: '깔린 블록은 묶인다', body: '상대 블록이 위에 있으면 내 블록을 옮길 수 없어요. 상대의 핵심 블록을 내 블록으로 눌러 두면 이동 단계에서 상대의 선택지가 줄어요.' },
      { title: '블록 다섯 개', body: '블록이 다섯 개뿐이고 하나는 고정이라, 한 블록이 여러 칸을 덮는 효율이 중요해요. 한 번에 두세 칸을 덮는 위치는 공격과 수비를 동시에 해요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '3층 오목 (피의 게임X)', players: '2명', alike: '오목을 입체로 바꿔 쌓는 위치까지 생각해야 해요.', differs: '돌을 이웃 칸의 돌 위로 옮겨 쌓고, 3층을 차지하는 것도 승리 조건이에요.' },
    { name: '블록쌓기 (PUZZLTHINK)', players: '1명 이상', alike: '블록을 쌓고 놓는 위치를 공간적으로 따져요.', differs: '줄을 만드는 대결이 아니에요.' },
  ],
  note: '블록의 정확한 모양(몇 칸짜리인지)과 고정 블록의 위치는 그림으로만 남아 있어 적지 않았어요.',
}, {
  meta: {
    title: 'Block Omok rules — University War 3, round 4 death match',
    description: 'The rules of Block Omok (블록 오목) from University War season 3: a 5×5 board, five coloured blocks per team with one fixed, laying blocks flat or bridging them over others, a two-turn no-go zone, moving after all ten are down, five in a row as seen from above, five games.',
    keywords: ['Block Omok', 'University War 3 death match', '3D gomoku', '대학전쟁3 블록 오목'],
  },
  title: 'Block Omok — University War 3, round 4 death match',
  name: 'Block Omok (블록 오목)',
  lead: 'Gomoku on a 5×5 board played with blocks instead of stones. Blocks can lie flat or bridge over others, and you win when five squares in a row show your colour from above.',
  summary: 'Lay and stack blocks so five squares in a row show your colour from above.',
  setup: [
    { type: 'list', items: [
      '**Players**: 1:1 over five games; repeats only in game 5.',
      '**Board**: 5×5.',
      '**Blocks**: five per team in its own colour, one of them fixed on the board from the start.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Place (1 min)', body: 'Alternately, within a minute, place a block either with all three of its faces on the board, or with one face on the board and the rest resting on a block already placed.' },
      { title: 'Move', body: 'Once all ten are down, you may move your own blocks, except one with an opposing block on top of it.' },
      { title: 'Judge', body: 'Five in a row of your colour, seen from above, wins.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['**Five of your colour in a row seen from above** wins the game.'] },
  ],
  exceptions: [
    { type: 'list', items: ['For the first two turns no block may go in the zone behind the fixed blocks.'] },
  ],
  analysis: [
    { type: 'p', text: 'On a 5×5 board a five runs edge to edge, so one square blocks a line and flat play rarely ends. Block Omok **unblocks by covering**.' },
    { type: 'cards', items: [
      { title: 'Cover to convert', body: 'Colour is judged from above, so bridging over an opposing block turns those squares yours: the only way to revive a blocked line and the strongest way to erase theirs.' },
      { title: 'Pinned blocks', body: 'A block with an enemy block on top cannot move. Pinning their key block limits them in the movement phase.' },
      { title: 'Five blocks only', body: 'With five blocks and one fixed, coverage per block matters; a spot covering two or three key squares attacks and defends at once.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Three-Story Omok (The Bloody Game X)', players: '2', alike: 'Gomoku in three dimensions where height matters.', differs: 'Stones are moved onto neighbouring stacks, and owning the third level also wins.' },
    { name: 'Block Stack (PUZZLTHINK)', players: '1+', alike: 'Reason spatially about where blocks go.', differs: 'Not a line-making contest.' },
  ],
  note: 'The exact block shape and where the fixed blocks sit survive only as diagrams and are not described.',
});

export const secretClub = uwGame({ season: S, slug: 'secret-club', kind: 'main', when: round(5), episode: R5, page: 5, related: ['hiddenWordLiar', 'mysterySign', 'missingStudy'] }, {
  meta: {
    title: '비공개 동아리 규칙 — 대학전쟁3 5회전 메인 매치, 내 동아리와 직책도 모른 채 하는 추리',
    description: '대학전쟁 시즌3 5회전 메인 매치 비공개 동아리의 규칙을 정리했어요. 밴드·댄스·연극 동아리와 회장·총무·부원, 자기 정체도 모르는 시작, 모임·탐색·정체 추리로 된 5라운드, 나눠 받는 승점과 직책별 목숨, 추가 추리권과 추리 무효권까지.',
    keywords: ['비공개 동아리', '대학전쟁3 비공개 동아리', '대학전쟁3 메인 매치', '정체 추리 게임', '대학전쟁 시즌3'],
  },
  title: '비공개 동아리 — 대학전쟁3 5회전 메인 매치',
  name: '비공개 동아리',
  lead: '모든 참가자가 밴드·댄스·연극 동아리 중 하나에 속하고 회장·총무·부원 중 하나를 맡지만, 자기 자신도 그걸 모른 채 시작해요. 모임과 비교로 단서를 모아 다른 사람의 정체를 맞혀요.',
  summary: '자기 동아리와 직책조차 모른 채, 모임과 1:1 비교로 다른 사람의 정체를 추리하는 세 팀 대결.',
  setup: [
    { type: 'list', items: [
      '**인원**: 남은 세 팀, 12명.',
      '**동아리**: 밴드, 댄스, 연극. 동아리마다 회장 1명, 총무 1명, 부원 2명이에요.',
      '**처음 아는 것**: 학교마다 세 동아리의 사람이 모두 있고, 학교마다 회장 1명·총무 1명·부원 2명이 있다는 것뿐이에요.',
      '**목숨**: 직책에 따라 회장 4개, 총무 2개, 부원 1개.',
    ] },
    { type: 'table', head: ['라운드', '모임', '탐색', '정체 추리'], rows: [
      ['1', '○', '○', '—'], ['2', '○', '○', '○'], ['3', '○', '○', '○'], ['4', '—', '—', '○'], ['5', '—', '—', '○'],
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '모임 (라운드당 3번)', body: '학교마다 0–2명이 차례로 참가를 정해요(앞 순서의 참가자를 보고 정해요). 1·3차 모임에서는 참가자 중 가장 많은 동아리와 그 인원수가, 2차 모임에서는 가장 많은 직책과 그 인원수가 알려져요. 결과는 모임에 참가한 사람만 봐요.' },
      { title: '탐색', body: '각자 딜러룸에 들어가, 원하는 한 사람(같은 팀 포함)과 자신의 직책이나 동아리를 비교해요.' },
      { title: '정체 추리', body: '라운드마다 팀별로 세 번, 특정 참가자의 동아리와 직책을 모두 맞히면 승점을 얻고 그 사람의 목숨을 하나 깎아요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**승점이 가장 높은 팀**은 결승으로 바로 가고, 나머지 두 팀은 데스 매치를 해요.',
      '승점은 기본 1점이지만, 같은 사람을 여러 번 맞히면 n번째 성공은 1/n점이에요(1, 0.5, 0.33, 0.25…).',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '목숨을 모두 잃은 사람은 모임과 탐색에서 빠져 더는 정보를 얻지 못해요.',
      '모든 추리가 끝나면 아홉 번의 추리 중 성공 횟수와 목숨을 다 잃은 사람이 발표돼요. 팀별 점수는 공개되지 않아요.',
      '아이템: 추가 추리권(그 라운드에 한 번 더 추리) · 추리 무효권(지정한 팀원에 대한 그 라운드의 추리를 무효로).',
    ] },
  ],
  analysis: [
    { type: 'p', text: '비공개 동아리는 **자신의 정체부터 추리해야 하는** 보기 드문 정체 추리 게임이에요. 남을 맞히려면 남과 나를 비교한 결과를 써야 하는데, 정작 내가 누구인지 모르니 모든 정보가 상대적이에요.' },
    { type: 'cards', items: [
      { title: '학교 안의 구조가 첫 단서', body: '학교마다 직책은 회장·총무·부원·부원으로 정해져 있고, 세 동아리가 모두 있으니 동아리 구성은 2·1·1이에요. 우리 팀 네 명끼리 탐색으로 서로 비교하면, 바깥 정보 없이도 팀 안의 구조를 상당히 좁힐 수 있어요.' },
      { title: '회장은 큰 표적', body: '회장은 목숨이 4개라 오래 살아남고 계속 정보를 모아요. 반대로 부원은 한 번 맞으면 빠져요. 승점은 같은 사람을 맞힐수록 줄어드니, 아직 아무도 맞히지 않은 사람을 먼저 노리는 것이 점수에 유리해요.' },
      { title: '모임은 정보의 경매', body: '모임 결과는 참가한 사람만 봐요. 뒤 순서는 앞 순서의 참가자를 보고 결정하므로, 누가 모이는지가 이미 정보예요. 참가자가 겹치는 두 모임의 결과를 비교하면 한 사람의 동아리가 드러나기도 해요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '레지스탕스 · 마피아류', players: '5–10명', alike: '숨은 정체를 대화와 행동의 단서로 추리해요.', differs: '자기 정체는 처음부터 알고, 속이는 사람이 있어요.' },
    { name: '하나비 (Hanabi)', players: '2–5명', alike: '자기 손의 정보는 모르고, 남이 주는 단서로 알아내요.', differs: '협력 게임이고 정체가 아닌 카드를 다뤄요.' },
  ],
  note: '탐색의 결과가 "같다/다르다"로만 나오는지는 확인하지 못했어요.',
}, {
  meta: {
    title: 'Secret Club rules — University War 3, round 5 main match',
    description: 'The rules of Secret Club (비공개 동아리) from University War season 3: band, dance and theatre clubs with presidents, treasurers and members, players who do not know their own identity, gatherings, probes and identity guesses over five rounds, split points, lives by role, and two items.',
    keywords: ['Secret Club', 'University War 3 main match', 'hidden identity deduction', '대학전쟁3 비공개 동아리'],
  },
  title: 'Secret Club — University War 3, round 5 main match',
  name: 'Secret Club (비공개 동아리)',
  lead: 'Everyone belongs to the band, dance or theatre club and is a president, treasurer or member — but nobody, including themselves, knows which. Gather clues in meetings and comparisons, then name other players’ identities.',
  summary: 'Deduce others’ clubs and roles without even knowing your own; three teams compete.',
  setup: [
    { type: 'list', items: [
      '**Players**: the three remaining teams, twelve people.',
      '**Clubs**: band, dance and theatre, each with one president, one treasurer and two members.',
      '**Known at the start**: every university has members of all three clubs, and one president, one treasurer and two members.',
      '**Lives**: by role — president 4, treasurer 2, member 1.',
    ] },
    { type: 'table', head: ['Round', 'Gatherings', 'Probe', 'Guesses'], rows: [
      ['1', '✓', '✓', '—'], ['2', '✓', '✓', '✓'], ['3', '✓', '✓', '✓'], ['4', '—', '—', '✓'], ['5', '—', '—', '✓'],
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Gatherings (three a round)', body: 'Each university sends 0–2 people, deciding in turn after seeing earlier choices. Gatherings 1 and 3 reveal the most common club among attendees and its count; gathering 2 the most common role. Only attendees see the result.' },
      { title: 'Probe', body: 'Alone in the dealer room, compare your role or club with any one player, teammates included.' },
      { title: 'Guesses', body: 'Three per team per round: name a player’s club and role exactly to score and take one of their lives.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**The top team** goes straight to the final; the other two play the death match.',
      'A guess is worth 1, but repeated hits on the same person split: the nth hit scores 1/n (1, 0.5, 0.33, 0.25…).',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'A player with no lives left is shut out of gatherings and probes.',
      'After all guesses, the number of successes out of nine and who lost all lives are announced; team scores stay hidden.',
      'Items: an extra guess for the round, or nullifying guesses against a chosen teammate for the round.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Secret Club is a rare identity game where **you must deduce yourself first**. Every clue compares someone with you, and you do not know who you are, so all information is relative.' },
    { type: 'cards', items: [
      { title: 'Team structure is the first clue', body: 'Each university has president, treasurer, member, member, and all three clubs, so a 2-1-1 club split. Probing within your own team narrows it a lot with no outside help.' },
      { title: 'Presidents are big targets', body: 'A president has four lives and keeps gathering information; a member is out after one hit. Points shrink with repeat hits, so fresh targets score best.' },
      { title: 'Gatherings auction information', body: 'Only attendees see results, and later teams see who has joined, so attendance itself is information. Comparing two gatherings that share attendees can expose one person’s club.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'The Resistance · Mafia', players: '5–10', alike: 'Deduce hidden identities from words and actions.', differs: 'You know your own role, and some players lie.' },
    { name: 'Hanabi', players: '2–5', alike: 'You cannot see your own hand and learn it from others’ clues.', differs: 'Cooperative, about cards rather than identities.' },
  ],
  note: 'Whether a probe returns only "same" or "different" could not be confirmed.',
});

export const xrayPoker = uwGame({ season: S, slug: 'x-ray-poker', kind: 'death', when: round(5), episode: R5, page: 5, related: ['sniperHoldem', 'choiceHoldem', 'equationSignal'] }, {
  meta: {
    title: '투시 포커 규칙 — 대학전쟁3 5회전 데스 매치, 외운 숫자판으로 족보 수식 만들기',
    description: '대학전쟁 시즌3 5회전 데스 매치 투시 포커의 규칙을 정리했어요. 5×8 숫자판 5분 암기와 상대 판 엿보기, 좌표로 바뀌는 숫자, 트리플·스트레이트·더블 족보, 111이 999를 이기는 예외, 쓴 숫자만큼의 베팅, 수식 변경권과 3라운드 코인 합계까지.',
    keywords: ['투시 포커', '대학전쟁3 투시 포커', '대학전쟁3 데스 매치', '수식 포커', '대학전쟁 시즌3'],
  },
  title: '투시 포커 — 대학전쟁3 5회전 데스 매치',
  name: '투시 포커',
  lead: '숫자 40개가 놓인 판을 5분 외우면 숫자는 사라지고 좌표만 남아요. 외운 숫자를 좌표로 불러 사칙연산을 해, 777이나 345 같은 "족보"가 되는 값을 만들고 코인을 걸어요.',
  summary: '외운 숫자판의 좌표로 수식을 만들어 트리플·스트레이트·더블 족보를 겨루는 베팅 대결.',
  setup: [
    { type: 'list', items: [
      '**인원**: 데스 매치 두 팀, 라운드마다 두 명씩. 1·2라운드는 중복 출전 불가, 3라운드는 가능해요.',
      '**판**: 팀마다 가로 5칸 × 세로 8칸, 숫자 40개. 두 팀의 숫자 구성은 같고 배치만 달라요.',
      '**숫자 범위**: 1라운드 1–50, 2라운드 1–60, 3라운드 1–70. 5의 배수는 쓰지 않아요.',
      '**기호**: 사칙연산 기호 2세트.',
    ] },
    { type: 'table', head: ['족보 (높은 순)', '조건', '예'], rows: [
      ['트리플', '세 자리 수의 세 자리가 모두 같음', '444'],
      ['스트레이트', '세 자리가 오름차순으로 연속', '567'],
      ['더블', '두 자리 수의 두 자리가 같음', '88'],
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '암기 (5분)', body: '자기 판을 외워요. 이때 상대 판을 외워도 돼요.' },
      { title: '좌표로 변환', body: '모든 숫자가 좌표로 바뀌고, 판은 다시 공개되지 않아요.' },
      { title: '수식', body: '라운드마다 세 게임. 원하는 만큼의 숫자 카드(좌표)와 기호로 수식을 만들어 족보를 노려요.' },
      { title: '베팅', body: '수식이 완성되면 코인을 걸어요. 최소 1개, 최대는 수식에 쓴 숫자 카드의 수만큼이에요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '족보가 높은 쪽이 걸린 코인을 모두 가져가요. 족보가 같으면 값이 큰 쪽이 이기고, 족보와 값이 모두 같으면 각자 건 코인만 돌려받아요.',
      '3라운드 뒤 **코인을 가장 많이 가진 팀**이 살아남아요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '**111 트리플은 999 트리플을 이겨요.**',
      '둘 다 족보가 없으면 값이 큰 쪽이 이기지만, **네 자리 수를 만들면 즉시 패배**예요.',
      '쓴 숫자 카드는 버려지고 기호는 다시 쓸 수 있어요.',
      '라운드마다 한 번 수식 변경권: 상대 수식을 본 뒤 3분 동안 자기 숫자 카드를 세 장까지 바꿀 수 있어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '투시 포커는 **기억, 계산, 베팅**이 한 판에 겹쳐 있는 게임이에요. 이름의 "투시"는 상대 판까지 외울 수 있다는 점에서 와요.' },
    { type: 'cards', items: [
      { title: '숫자를 많이 쓸수록 크게 건다', body: '베팅 한도가 쓴 숫자 카드 수라, 길고 복잡한 수식일수록 크게 걸 수 있어요. 하지만 쓴 카드는 버려지니, 큰 판 한 번에 카드를 많이 쓰면 남은 게임의 재료가 줄어요.' },
      { title: '상대 판을 외우는 이유', body: '두 팀의 숫자 구성은 같으니, 상대가 어떤 숫자를 이미 썼는지 알면 상대가 만들 수 있는 족보의 범위가 보여요. 상대 판의 배치까지 외우면 상대의 좌표 호명만 듣고도 수식을 미리 계산할 수 있어요.' },
      { title: '111의 역전', body: '111은 가장 낮은 트리플이지만 999를 이겨요. 상대가 999를 노린다고 읽히면 111로 받아치는 수가 생기고, 그 반대도 있어요. 수식 변경권과 함께 쓰면 마지막에 상대의 족보를 보고 대응할 수 있어요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '포커', players: '2명 이상', alike: '족보의 높낮이로 승부하고 칩을 걸어요.', differs: '카드를 받는 운이 있고, 계산으로 패를 만들지 않아요.' },
    { name: '스나이퍼 홀덤 (PUZZLTHINK)', players: '2명 이상', alike: '족보와 베팅에 숨은 정보를 읽는 심리가 더해진 포커 변형이에요.', differs: '수식이나 암기 요소가 없어요.' },
  ],
  note: '시작 코인 수와 두 사람이 한 팀으로 어떻게 역할을 나누는지는 확인하지 못했어요.',
}, {
  meta: {
    title: 'X-ray Poker rules — University War 3, round 5 death match',
    description: 'The rules of X-ray Poker (투시 포커) from University War season 3: five minutes to memorise a 5×8 number board (and peek at the opponent’s), numbers turned into coordinates, triples, straights and doubles, 111 beating 999, bets capped by numbers used, a formula change, coins over three rounds.',
    keywords: ['X-ray Poker', 'University War 3 death match', 'equation poker', '대학전쟁3 투시 포커'],
  },
  title: 'X-ray Poker — University War 3, round 5 death match',
  name: 'X-ray Poker (투시 포커)',
  lead: 'Memorise a board of forty numbers for five minutes; then only coordinates remain. Call remembered numbers by coordinate and combine them with arithmetic into a "hand" like 777 or 345, and bet coins on it.',
  summary: 'Build poker-like hands — triples, straights, doubles — from memorised numbers, and bet.',
  setup: [
    { type: 'list', items: [
      '**Players**: two death-match teams, two players per round; no repeats in rounds 1–2, allowed in round 3.',
      '**Board**: 5 wide by 8 tall, forty numbers per team; same numbers for both teams, different layout.',
      '**Ranges**: 1–50, 1–60 and 1–70 in rounds 1–3, never a multiple of 5.',
      '**Symbols**: two sets of the four operations.',
    ] },
    { type: 'table', head: ['Hand (high to low)', 'Condition', 'Example'], rows: [
      ['Triple', 'Three-digit number, all digits equal', '444'],
      ['Straight', 'Three digits rising by one', '567'],
      ['Double', 'Two-digit number, both digits equal', '88'],
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Memorise (5 min)', body: 'Learn your board — you may learn the opponent’s too.' },
      { title: 'Coordinates', body: 'Every number becomes a coordinate; the board is never shown again.' },
      { title: 'Equation', body: 'Three games per round: combine any number of number cards (coordinates) and symbols to aim for a hand.' },
      { title: 'Bet', body: 'With the equation done, bet coins: at least one, at most as many as number cards used.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'The higher hand takes all the coins; equal hands go to the larger value; identical hand and value return each side’s bet.',
      'After three rounds **the team with the most coins** survives.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '**Triple 111 beats triple 999.**',
      'With no hand on either side, the larger value wins — but **a four-digit result loses at once**.',
      'Number cards are discarded after use; symbols are reusable.',
      'Once per round, a formula change: after seeing the opponent’s equation, swap up to three of your number cards within three minutes.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'X-ray Poker stacks **memory, arithmetic and betting** in one game; "x-ray" refers to being allowed to memorise the opponent’s board too.' },
    { type: 'cards', items: [
      { title: 'More numbers, bigger bets', body: 'The bet cap is the number of cards used, so long equations allow big bets — but used cards are gone, leaving fewer for later games.' },
      { title: 'Why learn their board', body: 'Both teams have the same numbers, so knowing what they have used bounds the hands they can still make; knowing their layout lets you compute their equation from the coordinates they call.' },
      { title: 'The 111 upset', body: 'The lowest triple beats the highest. If the opponent is reading for 999, 111 is the counter, and vice versa; with the formula change you can answer their hand at the end.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Poker', players: '2+', alike: 'Hand rankings decide, and chips are bet.', differs: 'Hands are dealt by luck, not built by arithmetic.' },
    { name: 'Sniper Hold’em (PUZZLTHINK)', players: '2+', alike: 'A poker variant adding reads on hidden information to hands and bets.', differs: 'No equations or memory.' },
  ],
  note: 'The starting coin count and how the two players split the work could not be confirmed.',
});

export const rainbowChess = uwGame({ season: S, slug: 'rainbow-chess', kind: 'final', when: final(1), episode: FIN, page: 6, related: ['janggi', 'laserJanggi', 'cardJanggi'] }, {
  meta: {
    title: '레인보우 체스 규칙 — 대학전쟁3 결승 1라운드, 숫자를 숨긴 무지개 말',
    description: '대학전쟁 시즌3 결승 1라운드 레인보우 체스의 규칙을 정리했어요. 7×7 판, 합이 15가 되게 숫자를 숨겨 정한 무지개 말 7개, 숫자만큼의 최대 이동, 맞닿으면 벌어지는 숫자 대결과 1의 역전, 말 넷을 잡거나 상대 진영에서 4턴 버티기, 2:2 3라운드까지.',
    keywords: ['레인보우 체스', '대학전쟁3 레인보우 체스', '대학전쟁3 결승', '스트라테고', '대학전쟁 시즌3'],
  },
  title: '레인보우 체스 — 대학전쟁3 결승 1라운드',
  name: '레인보우 체스',
  lead: '무지개 일곱 색의 말에 몰래 숫자를 붙여요. 숫자는 그 말이 움직일 수 있는 최대 칸 수이자 싸울 때의 힘이에요. 상대는 말의 움직임만 보고 숫자를 짐작해야 해요.',
  summary: '합이 15인 숫자를 숨긴 무지개 말 7개로, 움직임으로 서로의 숫자를 읽으며 싸우는 결승전.',
  setup: [
    { type: 'list', items: [
      '**인원**: 결승 두 팀, 라운드마다 2:2. 3라운드에만 중복 출전이 가능해요.',
      '**판**: 7×7. 내 앞 첫 줄의 가운데 다섯 칸이 내 진영이에요.',
      '**말**: 빨강, 주황, 노랑, 초록, 파랑, 남색, 보라 7개. 라운드 전에 각 말에 1 이상의 숫자를, 일곱 개의 합이 15가 되게 정해요. 숫자는 말 바닥에 적혀 상대는 볼 수 없어요.',
      '**배치**: 내 앞 첫째·둘째 줄에 자유롭게 놓아요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '이동', body: '번갈아 자기 말 하나를 반드시 움직여요. 상하좌우 직선으로, 최대 그 말의 숫자만큼 가요. 대각선은 안 돼요.' },
      { title: '대결', body: '이동을 끝낸 말이 상대 말과 맞닿으면 대결이에요. 숫자가 높은 쪽이 이기고 진 말은 제거돼요. 같으면 둘 다 남아요.' },
      { title: '동시 대결', body: '두 개 이상의 상대 말과 맞닿으면 동시에 대결해요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**상대 말 4개를 먼저 잡거나**, **상대 진영에서 4턴을 버티면** 이겨요.',
      '결승은 **두 게임을 먼저** 이긴 팀이 우승해요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '**숫자 1은 상대의 가장 높은 숫자 말을 이겨요.**',
      '1라운드 선후공은 추첨, 그다음은 직전 라운드에서 진 팀이 정해요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '레인보우 체스는 스트라테고처럼 **말의 힘이 숨겨진** 전쟁 게임인데, 숨긴 숫자가 이동 거리이기도 해서 **움직이는 순간 정보가 새어 나가요.**' },
    { type: 'cards', items: [
      { title: '합 15의 배분', body: '일곱 개가 모두 1 이상이니 나머지 8을 어디에 몰지가 전략이에요. 1을 여러 개 두고 한두 말에 큰 숫자(예: 7)를 몰면 강한 말이 생기지만, 그 말은 상대의 1에게 잡힐 수 있어요. 고르게 나누면(2·2·2·2·2·3·2) 1이 없어 역전 수단이 사라져요.' },
      { title: '움직임이 곧 고백', body: '세 칸을 움직인 말은 숫자가 3 이상이에요. 큰 숫자의 말을 짧게만 움직이면 정체를 숨길 수 있지만, 그만큼 이동력을 낭비해요. 숨기기와 쓰기 사이의 줄다리기예요.' },
      { title: '1의 쓰임', body: '1은 가장 약하지만 상대의 최고 숫자 말을 잡아요. 상대의 가장 강한 말을 움직임으로 찾아낸 뒤, 그 말이 다가올 자리에 1을 미리 두는 것이 이 게임의 함정이에요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '스트라테고 (Stratego)', players: '2명', alike: '말의 계급이 숨겨져 있고, 부딪히면 높은 쪽이 이기며, 가장 약한 말(스파이)이 최강의 말을 잡는 예외가 있어요.', differs: '계급이 이동 거리와 묶여 있지 않고, 깃발을 잡아야 이겨요.' },
    { name: '십이장기 (PUZZLTHINK)', players: '2명', alike: '판 위 말들의 힘과 위치로 겨루는 전략 게임이에요.', differs: '모든 말의 정체가 공개돼 있어요.' },
  ],
}, {
  meta: {
    title: 'Rainbow Chess rules — University War 3, final game 1',
    description: 'The rules of Rainbow Chess (레인보우 체스) from University War season 3’s final: a 7×7 board, seven rainbow pieces with hidden numbers summing to 15, moves up to that number, contact battles where 1 beats the top piece, four captures or four turns in the enemy camp, 2:2 over three games.',
    keywords: ['Rainbow Chess', 'University War 3 final', 'hidden strength strategy', '대학전쟁3 레인보우 체스'],
  },
  title: 'Rainbow Chess — University War 3, final game 1',
  name: 'Rainbow Chess (레인보우 체스)',
  lead: 'Secretly number seven rainbow-coloured pieces. A number is both how far the piece may move and how strong it is in a fight, and the opponent can only guess it from how it moves.',
  summary: 'Seven pieces with hidden numbers summing to 15; read strength from movement and fight.',
  setup: [
    { type: 'list', items: [
      '**Players**: the two finalists, 2:2 each game; repeats only in game 3.',
      '**Board**: 7×7; the middle five squares of your first row are your camp.',
      '**Pieces**: red, orange, yellow, green, blue, indigo and violet. Before each game give each a number of at least 1, all seven summing to 15, written underneath where the opponent cannot see.',
      '**Set-up**: anywhere in your first two rows.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Move', body: 'Players alternate and must move one piece, in a straight orthogonal line up to its number of squares; no diagonals.' },
      { title: 'Battle', body: 'A piece that ends touching an enemy piece fights it: the higher number wins and the loser is removed; ties leave both.' },
      { title: 'Multiple contact', body: 'Touching two or more enemy pieces starts simultaneous battles.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**Capture four enemy pieces first**, or **hold the enemy camp for four turns**.',
      'The final goes to **the first team to win two games**.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '**A 1 beats the opponent’s highest-numbered piece.**',
      'Game 1’s order is drawn; afterwards the previous game’s loser decides.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Rainbow Chess is a war game with **hidden strengths**, like Stratego — but the hidden number is also the move range, so **every move leaks information**.' },
    { type: 'cards', items: [
      { title: 'Spending 15', body: 'All seven need at least 1, so the choice is where to put the other 8. Several 1s and one big piece (say a 7) make a powerhouse that a single 1 can kill; an even spread (2-2-2-2-2-3-2) has no 1 to spring that trap.' },
      { title: 'Moving is confessing', body: 'A piece that moves three squares is at least a 3. Moving a strong piece only a little hides it, but wastes its range: hiding and using pull against each other.' },
      { title: 'The 1’s job', body: 'The weakest piece kills their strongest. Identify their top piece from its movement, then park a 1 where it is heading.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Stratego', players: '2', alike: 'Hidden ranks, higher wins on contact, and the weakest piece (the spy) beats the strongest.', differs: 'Rank is not tied to movement, and you capture a flag.' },
    { name: '12 Janggi (PUZZLTHINK)', players: '2', alike: 'A strategy game of pieces’ strength and position.', differs: 'All pieces are known.' },
  ],
});

export const equationDeathNote = uwGame({ season: S, slug: 'equation-death-note', kind: 'final', when: final(2), episode: FIN, page: 6, related: ['equationTower', 'equationSignal', 'sniperHoldem'] }, {
  meta: {
    title: '수식 데스노트 규칙 — 대학전쟁3 결승 2라운드, 남은 카드로 상대 코드를 저격',
    description: '대학전쟁 시즌3 결승 2라운드 수식 데스노트의 규칙을 정리했어요. 1–6 카드 두 세트를 모두 써서 만드는 참가자별 오름차순 세 자리 코드, 타깃 넘버 수식, 남은 숫자 카드로 상대 코드 저격, 목숨 2개와 전멸 승리, 그리고 카드 수로 하는 추리까지.',
    keywords: ['수식 데스노트', '대학전쟁3 수식 데스노트', '대학전쟁3 결승', '수식 게임', '대학전쟁 시즌3'],
  },
  title: '수식 데스노트 — 대학전쟁3 결승 2라운드',
  name: '수식 데스노트',
  lead: '팀원마다 세 자리 비밀 코드를 정해 두고, 목표 숫자를 만드는 수식을 완성해요. 그러고 남은 숫자 카드로 상대의 코드를 만들어 내면, 그 사람을 "저격"할 수 있어요.',
  summary: '목표 숫자를 만들고 남은 카드로 상대 팀원의 비밀 코드를 맞혀 저격하는 결승전. 목숨 2개.',
  setup: [
    { type: 'list', items: [
      '**인원**: 결승 두 팀.',
      '**코드**: 게임 전, 1–6 카드 두 세트를 **모두** 써서 팀원 각자의 세 자리 코드를 정해요. 숫자는 오름차순이어야 하고, 완전히 같은 코드를 두 명 이상이 쓸 수 없어요.',
      '**재료**: 1–6 숫자 카드 2세트, 기호 카드(사칙연산, 거듭제곱, 팩토리얼, 괄호) 2세트.',
      '**목숨**: 참가자마다 2개.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '타깃 넘버', body: '타깃 넘버가 공개되면 숫자·기호 카드로 그 수를 만드는 수식을 완성해요.' },
      { title: '저격', body: '수식에 쓰고 남은 숫자 카드로 상대 참가자의 코드를 만들어 저격해요.' },
      { title: '목숨', body: '목숨 두 개를 모두 잃은 참가자는 더는 수식 작성에 참가할 수 없어요.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['상대 팀을 **먼저 전멸**시킨 팀이 이겨요.'] },
  ],
  exceptions: [
    { type: 'list', items: ['정리 자료에 남은 규칙은 위가 전부예요.'] },
  ],
  analysis: [
    { type: 'p', text: '수식 데스노트는 **한 손의 카드로 두 가지 일**을 해요. 목표 숫자를 만드는 데 카드를 많이 쓰면 저격할 카드가 모자라고, 저격용 카드를 아끼면 수식이 어려워져요.' },
    { type: 'cards', items: [
      { title: '상대 코드의 숫자는 이미 안다', body: '상대 팀도 1–6 두 세트를 모두 써서 코드를 만들었으니, 상대 코드 전체에는 1부터 6까지가 정확히 두 번씩 들어 있어요. 한 명의 코드가 드러나면 나머지의 후보가 크게 줄어요.' },
      { title: '오름차순의 힘', body: '코드는 오름차순이라 숫자 세 개만 정해지면 순서는 하나예요. 결국 "어떤 숫자 세 개인가"만 맞히면 되니 경우의 수가 작아요. 1이나 6처럼 끝 숫자가 들어간 코드는 위치(맨 앞·맨 뒤)도 정해져요.' },
      { title: '작게 쓰고 크게 남기기', body: '거듭제곱과 팩토리얼을 쓰면 숫자 카드 두세 장으로도 큰 타깃을 만들 수 있어요. 기호로 숫자를 아껴야 저격에 쓸 세 장이 남아요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '숫자 야구 (Bulls and Cows)', players: '2명', alike: '상대의 숨긴 숫자 조합을 추리해 맞혀요.', differs: '질문과 피드백으로 좁히고, 수식이나 목숨이 없어요.' },
    { name: '수식의 탑 (PUZZLTHINK)', players: '1명 이상', alike: '한정된 숫자와 기호로 목표 수식을 만들어요.', differs: '저격이나 숨긴 코드가 없어요.' },
  ],
  note: '저격이 틀렸을 때의 벌칙, 수식을 먼저 완성해야 저격할 수 있는지(속도 경쟁인지)는 확인하지 못했어요.',
}, {
  meta: {
    title: 'Equation Death Note rules — University War 3, final game 2',
    description: 'The rules of Equation Death Note (수식 데스노트) from University War season 3’s final: three-digit ascending codes built from two full sets of 1–6, target-number equations, sniping an opponent’s code with leftover cards, two lives each, and the counting that cracks codes.',
    keywords: ['Equation Death Note', 'University War 3 final', 'equation sniping game', '대학전쟁3 수식 데스노트'],
  },
  title: 'Equation Death Note — University War 3, final game 2',
  name: 'Equation Death Note (수식 데스노트)',
  lead: 'Every player sets a secret three-digit code. Build an equation for the target number, then spell an opponent’s code with the number cards you have left to "snipe" them.',
  summary: 'Make the target, then snipe opponents by spelling their secret codes with leftover cards; two lives each.',
  setup: [
    { type: 'list', items: [
      '**Players**: the two finalists.',
      '**Codes**: before play, use **all** of two sets of 1–6 cards to make each player’s three-digit code; digits ascend, and no two players may share an identical code.',
      '**Material**: two sets of number cards 1–6 and two sets of symbols (four operations, power, factorial, brackets).',
      '**Lives**: two per player.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Target', body: 'When the target appears, complete an equation for it from number and symbol cards.' },
      { title: 'Snipe', body: 'With the number cards left over, spell an opposing player’s code to snipe them.' },
      { title: 'Lives', body: 'A player who loses both lives can no longer help build equations.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['**The first team to wipe out the other** wins.'] },
  ],
  exceptions: [
    { type: 'list', items: ['These are all the rules on record.'] },
  ],
  analysis: [
    { type: 'p', text: 'Equation Death Note makes **one hand of cards do two jobs**: spend many on the target and you cannot snipe; save them for sniping and the equation gets hard.' },
    { type: 'cards', items: [
      { title: 'You already know their digits', body: 'The opponents also used two full sets of 1–6, so across their codes each digit 1–6 appears exactly twice. Expose one code and the rest shrink fast.' },
      { title: 'Ascending order', body: 'Codes ascend, so three digits fix the order: you only need which three. A code containing 1 or 6 even fixes where it sits.' },
      { title: 'Spend little, keep plenty', body: 'Powers and factorials reach big targets with two or three number cards; let symbols do the work to keep three cards for a snipe.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Bulls and Cows', players: '2', alike: 'Deduce and name an opponent’s hidden digits.', differs: 'Narrowed by feedback, with no equations or lives.' },
    { name: 'Tower of Equations (PUZZLTHINK)', players: '1+', alike: 'Build target equations from limited numbers and symbols.', differs: 'No sniping or hidden codes.' },
  ],
  note: 'The penalty for a wrong snipe, and whether you must finish the equation first (a speed race), could not be confirmed.',
});

export const mazeCraft = uwGame({ season: S, slug: 'maze-craft', kind: 'final', when: final(3), episode: FIN, page: 6, related: ['onestroke', 'wallgo', 'blindGomoku'] }, {
  meta: {
    title: '메이즈 크래프트 규칙 — 대학전쟁3 결승 3라운드, 상대가 만든 미로를 외워 걷기',
    description: '대학전쟁 시즌3 결승 3라운드 메이즈 크래프트의 규칙을 정리했어요. 9×9 판에 벽 45·50개로 만드는 미로와 목적지 두 곳, 3분 동안 상대 미로 암기, 후공의 추가 20초, 칸당 10초와 벽 충돌, 20초 지도 확인, 목적지 두 곳 먼저 도착과 무승부까지.',
    keywords: ['메이즈 크래프트', '대학전쟁3 메이즈 크래프트', '대학전쟁3 결승', '미로 만들기', '대학전쟁 시즌3'],
  },
  title: '메이즈 크래프트 — 대학전쟁3 결승 3라운드',
  name: '메이즈 크래프트',
  lead: '두 팀이 9×9 판에 벽을 세워 상대가 걸을 미로를 직접 만들어요. 그다음 상대가 만든 미로를 3분 외운 뒤, 아무것도 없는 판에서 목적지 두 곳을 찾아가요.',
  summary: '서로를 위한 미로를 직접 짓고, 상대 미로를 외워 빈 판에서 목적지 두 곳을 먼저 찾는 1:1 결승전.',
  setup: [
    { type: 'list', items: [
      '**인원**: 1:1, 3라운드. 3라운드에만 중복 출전이 가능해요.',
      '**판**: 가로 9칸, 세로 9칸.',
      '**벽**: 1·2라운드는 45개, 3라운드는 50개로 미로를 만들어요.',
      '**목적지**: 미로를 만든 팀이 두 곳을 지정해요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '미로 짓기', body: '각 팀이 정해진 수의 벽으로 미로를 만들고 목적지 두 곳을 정해요.' },
      { title: '암기 (3분)', body: '두 팀이 동시에 상대의 미로를 외워요. 이때 목적지는 표시되지 않아요.' },
      { title: '첫 목적지', body: '암기가 끝나면 첫 번째 목적지가 표시되고 선공부터 미로를 걸어요. 후공은 첫 차례 전에 20초를 더 외울 수 있어요.' },
      { title: '두 번째 목적지', body: '첫 목적지에 닿으면 차례가 끝나고, 다음 차례에 시작점에서 두 번째 목적지로 가요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**목적지 두 곳에 먼저** 도착하면 그 라운드를 이겨요.',
      '같은 턴에 두 팀이 함께 두 번째 목적지에 닿으면 무승부예요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '한 칸에 10초 안에 움직여야 해요. 시간을 넘기거나 벽에 부딪히면 차례가 끝나요.',
      '자기 차례에 이동을 포기하고 20초 동안 지도를 볼 수 있어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '메이즈 크래프트는 **기억하기 어려운 미로를 설계하는** 게임이자, **남의 미로를 기억하는** 게임이에요. 공격과 수비가 둘 다 미로 위에서 이뤄져요.' },
    { type: 'cards', items: [
      { title: '목적지가 숨겨진 암기', body: '외우는 3분 동안 목적지가 보이지 않으니, 특정 경로가 아니라 미로 전체를 외워야 해요. 미로를 몇 개의 큰 구역과 그 사이의 통로로 나눠 외우면, 목적지가 어디에 나타나도 길을 조립할 수 있어요.' },
      { title: '헷갈리는 미로 만들기', body: '대칭이거나 비슷한 모양이 반복되는 미로는 외우는 사람이 위치를 착각하기 쉬워요. 막다른 길이 시작점 근처에 많으면 첫 차례부터 부딪힐 확률이 높아져요. 다만 벽이 45–50개로 정해져 있어 모든 칸을 막을 수는 없어요.' },
      { title: '20초 지도의 가치', body: '이동을 포기하고 지도를 보는 선택은 한 차례를 버리는 대신 확실성을 사요. 상대가 벽에 부딪혀 차례를 잃을 가능성이 높다면, 한 번 쉬고 정확히 가는 편이 빠를 수 있어요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '어메이징 미로 (Amazing Labyrinth) 류', players: '2–4명', alike: '미로 속 목적지를 찾아가는 보드게임이에요.', differs: '미로가 보이고, 상대가 미로를 설계하지 않아요.' },
    { name: '삼중 미로 (대학전쟁2 결승)', players: '2팀', alike: '외운 미로를 표시 없는 판에서 칸당 10초로 걷고, 벽에 부딪히면 차례가 끝나요.', differs: '미로는 제작진이 만들고, 지도 세 장을 머릿속에서 합쳐야 해요.' },
  ],
  note: '시작점의 위치와 미로가 반드시 통과 가능해야 하는지는 확인하지 못했어요.',
}, {
  meta: {
    title: 'Maze Craft rules — University War 3, final game 3',
    description: 'The rules of Maze Craft (메이즈 크래프트) from University War season 3’s final: build a maze on a 9×9 board with 45 or 50 walls and set two destinations, memorise the opponent’s maze in three minutes, ten seconds a step, a 20-second map look, first to both destinations, and draws.',
    keywords: ['Maze Craft', 'University War 3 final', 'maze building game', '대학전쟁3 메이즈 크래프트'],
  },
  title: 'Maze Craft — University War 3, final game 3',
  name: 'Maze Craft (메이즈 크래프트)',
  lead: 'Each side builds a maze on a 9×9 board for the other to walk. Then memorise the opponent’s maze for three minutes and find two destinations on an empty board.',
  summary: 'Build a maze for your opponent, memorise theirs, and reach two destinations first on a blank board.',
  setup: [
    { type: 'list', items: [
      '**Players**: 1:1 over three games; repeats only in game 3.',
      '**Board**: 9×9.',
      '**Walls**: 45 in games 1 and 2, 50 in game 3.',
      '**Destinations**: two, set by the maze’s builder.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Build', body: 'Each team builds a maze with its walls and chooses two destinations.' },
      { title: 'Memorise (3 min)', body: 'Both study the other’s maze at the same time; destinations are not shown.' },
      { title: 'First destination', body: 'Then the first destination appears and the first player walks; the second player gets 20 extra seconds before their first turn.' },
      { title: 'Second destination', body: 'Reaching the first destination ends the turn; next turn, start again from the start for the second.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**First to both destinations** wins the game.',
      'If both reach the second destination in the same turn, it is a draw.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Ten seconds per step; a timeout or touching a wall ends the turn.',
      'Instead of moving, you may look at the map for 20 seconds.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Maze Craft is about **designing a maze that is hard to remember** and **remembering someone else’s**: attack and defence both happen in the walls.' },
    { type: 'cards', items: [
      { title: 'Memorising blind to the goal', body: 'Destinations are hidden while you study, so you must learn the whole maze, not a route. Learning it as a few large regions joined by passages lets you assemble any path later.' },
      { title: 'Building confusion', body: 'Symmetry and repeated shapes make the walker misplace themselves; dead ends near the start cost turns early. With only 45–50 walls you cannot close everything.' },
      { title: 'The 20-second look', body: 'Passing to see the map trades a turn for certainty; if the opponent is likely to hit a wall, a careful pause can be faster.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Labyrinth-style board games', players: '2–4', alike: 'Navigate a maze to destinations.', differs: 'The maze is visible and nobody designs it against you.' },
    { name: 'Triple Maze (University War 2 final)', players: '2 teams', alike: 'Walk a memorised maze on an unmarked board at ten seconds a step; a wall ends the turn.', differs: 'The maze is the producers’, split across three maps to merge in your head.' },
  ],
  note: 'Where the start square is and whether a maze must be solvable could not be confirmed.',
});
