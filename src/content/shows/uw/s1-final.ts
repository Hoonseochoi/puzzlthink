// 대학전쟁 season 1, the final (round 5 on the fan wiki): 수식 금고, 출구 전략, 숨은 패턴 찾기. Best of three.
import { eps, final, uwGame } from './shared';

const S = 1 as const;

export const equationSafe = uwGame({ season: S, slug: 'equation-safe', kind: 'final', when: final(1), episode: eps(8), page: 5, related: ['equationTower', 'equationSignal', 'missingStudy'] }, {
  meta: {
    title: '수식 금고 규칙 — 대학전쟁 시즌1 결승 1라운드, 금고 28개를 열어 목표 수 만들기',
    description: '대학전쟁 시즌1 결승 1라운드 수식 금고의 규칙을 정리했어요. 암기 담당과 수식 담당 2명씩, 네 자리 비밀번호 28개를 5분 외우고 10분 동안 열기, 1–10 숫자 카드와 보너스 기호 카드, 라운드마다 세 번 공개되는 타깃 넘버와 5점 선승까지.',
    keywords: ['수식 금고', '대학전쟁 수식 금고', '대학전쟁 결승', '대학전쟁 시즌1 결승', '수식 게임'],
  },
  title: '수식 금고 — 대학전쟁 시즌1 결승 1라운드',
  name: '수식 금고',
  lead: '투명한 금고 28개 안에 숫자 카드와 기호 카드가 들어 있어요. 비밀번호를 외운 두 사람이 금고를 열어 카드를 꺼내고, 다른 두 사람이 그 카드로 목표 수를 만들어요.',
  summary: '비밀번호를 외워 금고에서 카드를 꺼내고, 그 카드로 목표 수를 만드는 2:2 결승전.',
  setup: [
    { type: 'list', items: [
      '**인원**: 결승 두 팀. 팀마다 **암기 담당 2명**, **수식 담당 2명**으로 역할을 나눠요.',
      '**금고**: 네 자리 비밀번호로 잠긴 투명 금고 28개. 어느 금고에 어떤 카드가 있는지는 밖에서 보여요. 두 팀의 비밀번호와 카드 배치는 같아요.',
      '**카드**: 1–10 숫자 카드 두 세트(20장)와 보너스 기호 카드 — 거듭제곱, 루트, 괄호, 팩토리얼 — 두 세트(8장).',
      '**기본 기호**: 사칙연산 카드는 처음부터 수식 담당에게 있어요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '암기 (5분)', body: '암기 담당이 금고 28개의 비밀번호를 외워요.' },
      { title: '금고 열기 (10분)', body: '외운 비밀번호로 자물쇠를 열고 숫자·기호 카드를 꺼내 수식 담당에게 넘겨요.' },
      { title: '타깃 넘버 (5분)', body: '타깃 넘버가 공개되면 수식 담당이 가진 카드로 5분 안에 그 수를 만들어요.' },
      { title: '득점', body: '먼저 완성한 팀이 1점. 한 라운드에 타깃 넘버가 세 번 공개돼요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '최대 3라운드 동안 **5점을 먼저** 얻은 팀이 결승 1라운드를 이겨요.',
      '결승은 세 게임 중 **두 게임을 먼저** 이긴 팀이 우승해요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '숫자 카드를 이어 붙여 두세 자리 수로 쓸 수 없어요.',
      '한 번 쓴 숫자 카드는 다시 써도 돼요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '수식 금고는 **암기를 자원으로 바꾸는** 게임이에요. 금고 속 카드가 보이므로, 어떤 금고를 먼저 열지 고르는 순간부터 수식 담당의 무기가 정해져요.' },
    { type: 'cards', items: [
      { title: '모두 외울 필요는 없다', body: '28개 × 4자리 = 112자리를 5분에 다 외우기는 어려워요. 숫자 카드는 같은 수가 두 장씩이고 재사용도 되니, 한 장이면 충분해요. 필요한 금고만 골라 외우면 부담이 크게 줄어요.' },
      { title: '보너스 기호의 가치', body: '거듭제곱과 팩토리얼은 큰 수를 만드는 지름길이에요. 타깃 넘버가 세 자리, 네 자리로 커질수록 이 카드가 있느냐 없느냐로 수식의 길이가 달라져요.' },
      { title: '마지막 한 자리', body: '네 자리를 다 외우지 못했다면 세 자리만 외우고 마지막 자리는 자물쇠를 돌려 찾는 방법도 있어요. 열 가지만 시도하면 되니 시간 손해가 크지 않아요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '24 게임', players: '1명 이상', alike: '가진 숫자와 연산으로 목표 수를 먼저 만들어요.', differs: '숫자는 처음부터 주어지고, 카드를 얻는 과정이 없어요.' },
    { name: '수식의 탑 (PUZZLTHINK)', players: '1명 이상', alike: '숫자와 기호로 조건에 맞는 수식을 만드는 계산 게임이에요.', differs: '금고나 암기 단계 없이 수식 자체를 겨뤄요.' },
  ],
  note: '라운드마다 금고를 다시 잠그는지, 남은 카드를 다음 라운드에 쓰는지는 확인하지 못했어요.',
}, {
  meta: {
    title: 'Equation Safe rules — University War season 1, final game 1',
    description: 'The rules of Equation Safe (수식 금고) from University War season 1’s final: two memorisers and two calculators per team, 28 four-digit safe codes learned in five minutes and opened in ten, number cards 1–10 and bonus symbols, three targets per round, first to 5.',
    keywords: ['Equation Safe', 'University War final', 'make the number game', '대학전쟁 수식 금고'],
  },
  title: 'Equation Safe — University War season 1, final game 1',
  name: 'Equation Safe (수식 금고)',
  lead: 'Twenty-eight transparent safes hold number and symbol cards. Two players memorise the codes and fetch cards; the other two use them to build target numbers.',
  summary: 'Memorise safe codes, fetch cards, and build target numbers: a 2:2 final.',
  setup: [
    { type: 'list', items: [
      '**Players**: the two finalists, each split into **two memorisers** and **two calculators**.',
      '**Safes**: twenty-eight transparent safes with four-digit locks; you can see which card is in which. Codes and layout are the same for both teams.',
      '**Cards**: two sets of number cards 1–10 (20) and two sets of bonus symbols — power, root, brackets, factorial (8).',
      '**Basic symbols**: the four operations are given to the calculators from the start.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Memorise (5 min)', body: 'The memorisers learn the 28 codes.' },
      { title: 'Open (10 min)', body: 'They open locks from memory and pass the cards to the calculators.' },
      { title: 'Target (5 min)', body: 'When a target is shown, the calculators have five minutes to make it with their cards.' },
      { title: 'Score', body: 'The first team to make it scores 1; three targets are shown per round.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'Over up to three rounds, **the first to 5** wins game 1.',
      'The final goes to **the first team to win two games of three**.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Number cards cannot be joined into two- or three-digit numbers.',
      'Cards may be reused.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Equation Safe **turns memory into resources**. The cards are visible, so choosing which safes to open first decides what the calculators will have.' },
    { type: 'cards', items: [
      { title: 'You need not learn them all', body: '28 × 4 = 112 digits in five minutes is a lot. Numbers come in pairs and cards are reusable, so one of each is enough; learning only the needed safes cuts the load.' },
      { title: 'Bonus symbols', body: 'Powers and factorials are shortcuts to large numbers; as targets grow to three or four digits, they decide how long an equation must be.' },
      { title: 'The last digit', body: 'If you only hold three digits of a code, spin the lock for the fourth: ten tries at most.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '24 Game', players: '1+', alike: 'Make a target from your numbers and operations first.', differs: 'The numbers are simply given.' },
    { name: 'Tower of Equations (PUZZLTHINK)', players: '1+', alike: 'Build equations from numbers and symbols to meet a condition.', differs: 'No safes or memory stage.' },
  ],
  note: 'Whether safes are relocked each round and whether unused cards carry over could not be confirmed.',
});

export const exitStrategy = uwGame({ season: S, slug: 'exit-strategy', kind: 'final', when: final(2), episode: eps(8), page: 5, related: ['wallgo', 'wallgo2', 'monorail'] }, {
  meta: {
    title: '출구 전략 규칙 — 대학전쟁 시즌1 결승 2라운드, 사람이 말이 되어 출구로',
    description: '대학전쟁 시즌1 결승 2라운드 출구 전략의 규칙을 정리했어요. 입구 4개와 출구 1개가 있는 11×11 판, 한 턴에 한 번 곧게 움직이고 장애물이나 사람 앞에서 멈추는 이동, 팀당 판 위 최대 2명, 네 명 모두 먼저 탈출하면 승리까지.',
    keywords: ['출구 전략', '대학전쟁 출구 전략', '대학전쟁 결승', '대학전쟁 시즌1 결승', '탈출 보드게임'],
  },
  title: '출구 전략 — 대학전쟁 시즌1 결승 2라운드',
  name: '출구 전략',
  lead: '11×11 판에 참가자가 직접 들어가 말이 돼요. 한 번에 한 방향으로 곧게 움직이고, 장애물이나 다른 사람 앞에서 멈춰요. 팀원 넷이 먼저 모두 출구로 나가면 이겨요.',
  summary: '사람이 말이 되어 곧게 움직이며 출구를 찾는 4:4 결승전. 남의 몸도 벽이 돼요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 결승 두 팀, 팀마다 4명.',
      '**판**: 11×11. **입구 4개, 출구 1개**, 그리고 장애물. 입구·장애물·출구의 위치는 미리 알려 주지 않아요.',
      '**준비**: 시작 전 10분, 시작 직후 추가 회의 3분.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '선발 입장', body: '팀마다 두 명이 먼저 들어가요. 선발 네 명은 서로 다른 입구를 골라야 해요.' },
      { title: '이동', body: '번갈아 가며, 한 턴에 한 명이 한 번 움직여요. 움직임은 일직선뿐이고, 가는 길에 장애물이나 다른 사람이 있으면 그 앞에서 멈춰요.' },
      { title: '탈출과 교대', body: '출구에 도착하면 탈출해요. 팀원이 탈출한 뒤에야 기다리던 팀원이 들어올 수 있고, 이때는 어느 입구든 골라도 돼요.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['**팀원 네 명이 먼저 모두 탈출**한 팀이 이겨요.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      '판 위에는 팀마다 **최대 2명**만 있을 수 있어요.',
      '한 번 들어간 사람은 출구로만 나갈 수 있어요.',
      '선후공은 주사위로 정해요. 판 안팎을 가리지 않고 자유롭게 대화할 수 있어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '출구 전략은 **미끄러지듯 움직이는 말의 길 찾기**예요. 원하는 칸에 서려면 그 칸 너머에 멈춤 지점(장애물이나 사람)이 있어야 하고, 판 위의 모든 사람이 서로의 벽이 돼요.' },
    { type: 'cards', items: [
      { title: '팀원이 발판', body: '팀원이 먼저 출구 근처에 서 있으면, 다른 팀원이 그 앞에서 멈추며 출구에 붙을 수 있어요. 두 명이 함께 움직이는 설계가 한 명씩 따로 가는 것보다 빨라요.' },
      { title: '상대의 길 막기', body: '같은 원리로, 상대가 노리는 선 위에 서 있으면 그 사람은 원치 않는 곳에서 멈추거나 아예 그쪽으로 갈 수 없어요. 탈출과 방해 사이에서 턴을 어디에 쓸지가 승부처예요.' },
      { title: '판을 모르는 채 준비', body: '장애물 배치를 모르고 10분을 준비해야 해요. 그래서 시작 직후 3분 회의에서 판을 보고 경로를 짜는 능력이 결정적이에요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '리코셰 로봇 (Ricochet Robots)', players: '1명 이상', alike: '로봇이 벽이나 다른 로봇에 막힐 때까지 미끄러지며, 다른 말을 발판 삼아 목표에 닿아요.', differs: '모두가 같은 퍼즐의 최단 수를 동시에 겨루고, 팀이나 턴 대결이 없어요.' },
    { name: '벽바둑 (PUZZLTHINK)', players: '2명', alike: '판 위에서 말의 이동과 벽이 영역과 길을 정해요.', differs: '벽을 직접 세우며 영역을 겨루고, 출구로 나가는 목표가 없어요.' },
  ],
  note: '움직임이 "막힐 때까지 끝까지 미끄러지는지", 아니면 원하는 칸에서 멈출 수 있는지는 정리 자료의 표현만으로는 확실하지 않아요. 이 페이지는 막히는 곳에서 멈추는 쪽으로 읽었어요.',
}, {
  meta: {
    title: 'Exit Strategy rules — University War season 1, final game 2',
    description: 'The rules of Exit Strategy (출구 전략) from University War season 1’s final: players as pieces on an 11×11 board with four entrances and one exit, straight-line moves that stop at obstacles and people, at most two per team on the board, all four out first wins.',
    keywords: ['Exit Strategy', 'University War final', 'human board game', '대학전쟁 출구 전략'],
  },
  title: 'Exit Strategy — University War season 1, final game 2',
  name: 'Exit Strategy (출구 전략)',
  lead: 'Players step onto an 11×11 board as pieces. Each move is a straight line that stops at an obstacle or another person. The first team to get all four out of the exit wins.',
  summary: 'A 4:4 final where players move in straight lines to the exit, and other bodies act as walls.',
  setup: [
    { type: 'list', items: [
      '**Players**: the two finalists, four each.',
      '**Board**: 11×11 with **four entrances, one exit** and obstacles, none of them revealed in advance.',
      '**Preparation**: ten minutes before, plus a three-minute meeting right after the start.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Starters enter', body: 'Two per team go in first; the four starters must use different entrances.' },
      { title: 'Move', body: 'Teams alternate, one player moving once per turn, in a straight line only; an obstacle or person on the way stops them just before it.' },
      { title: 'Escape and replace', body: 'Reaching the exit escapes. Only after a teammate escapes may a waiting one enter, by any entrance.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['**The first team to get all four players out** wins.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      'At most **two players per team** on the board.',
      'Once in, the only way out is the exit.',
      'A die decides who starts; talking is free on and off the board.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Exit Strategy is **path-finding with sliding pieces**: to stop on a square there must be something beyond it, and every person on the board is someone else’s wall.' },
    { type: 'cards', items: [
      { title: 'Teammates as stoppers', body: 'A teammate standing near the exit lets another stop right next to it. Moving the pair together beats sending them separately.' },
      { title: 'Blocking', body: 'Standing on the line an opponent needs makes them stop short or not go at all. Each turn is a choice between escaping and obstructing.' },
      { title: 'Planning blind', body: 'The ten-minute plan is made without seeing the obstacles, so reading the board in the three-minute meeting decides much.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Ricochet Robots', players: '1+', alike: 'Robots slide until blocked and use each other as stoppers to reach a target.', differs: 'Everyone races to solve the same puzzle; no teams or turns.' },
    { name: 'Wall Go (PUZZLTHINK)', players: '2', alike: 'Movement and walls on a grid shape territory and paths.', differs: 'You build walls to claim area; there is no exit.' },
  ],
  note: 'Whether a move always slides until blocked or may stop anywhere is not clear from the written rules; this page reads it as stopping where blocked.',
});

export const hiddenPattern = uwGame({ season: S, slug: 'hidden-pattern', kind: 'final', when: final(3), episode: eps(8), page: 5, related: ['nemoCount', 'colorlink', 'magicswap'] }, {
  meta: {
    title: '숨은 패턴 찾기 규칙 — 대학전쟁 시즌1 결승 3라운드, 화살표 판에서 2×2 패턴 찾기',
    description: '대학전쟁 시즌1 결승 3라운드 숨은 패턴 찾기의 규칙을 정리했어요. 화살표로 된 10×8 판, 회전은 되고 뒤집기는 안 되는 2×2 타깃 패턴, 10초 안에 좌표 말하기, 오답과 중복 −1, "끝"을 맞히면 +3·틀리면 −2, 6라운드 진행까지.',
    keywords: ['숨은 패턴 찾기', '대학전쟁 숨은 패턴 찾기', '대학전쟁 결승', '대학전쟁 시즌1 결승', '패턴 찾기 게임'],
  },
  title: '숨은 패턴 찾기 — 대학전쟁 시즌1 결승 3라운드',
  name: '숨은 패턴 찾기',
  lead: '동서남북 화살표로 가득한 판에서 2×2 목표 무늬를 번갈아 찾아요. 더는 없다고 판단되면 "끝"을 외치는데, 맞으면 크게 얻고 틀리면 크게 잃어요.',
  summary: '화살표 판에서 회전된 2×2 패턴을 번갈아 찾고, 마지막에 "끝"을 맞히는 1:1 대결.',
  setup: [
    { type: 'list', items: [
      '**인원**: 결승 두 팀. 라운드마다 한 명씩 1:1로 맞붙어요.',
      '**판**: 가로 10칸, 세로 8칸. 칸마다 동서남북 중 한 방향의 화살표가 있어요.',
      '**타깃 패턴**: 가로 2칸 × 세로 2칸의 화살표 무늬.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '패턴 공개', body: '라운드마다 새 타깃 패턴이 제시돼요. 판 위에서는 그대로이거나 90°, 180°, 270° 돌아간 모양으로 숨어 있을 수 있어요. 좌우·상하로 뒤집힌 모양은 인정하지 않아요.' },
      { title: '정답 외치기', body: '번갈아 가며 10초 안에 "정답"을 외치고 그 구역의 왼쪽 위 칸 좌표를 말해요.' },
      { title: '판정', body: '맞으면 +1, 틀리면 −1. 이미 나온 답을 또 말해도 −1이에요. 아무 말도 하지 않으면 점수 변화 없이 차례가 넘어가요.' },
      { title: '끝', body: '더 찾을 게 없다고 생각하면 "끝"을 외쳐요. 정말 남은 게 없으면 +3과 함께 라운드가 끝나고, 아직 남아 있으면 −2를 받고 차례가 넘어가요.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['6라운드가 끝났을 때 **점수가 높은 팀**이 이겨요.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      '자기 차례에 정답을 맞힌 뒤 **5초 안에 이어서 "끝"**을 외칠 수 있어요.',
      '1라운드 선후는 주사위로 정해요. 4라운드 전에 판이 바뀌어요.',
      '4라운드까지는 팀원 모두가 한 번씩 나와야 하고, 그 뒤로는 자유롭게 나와요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '숨은 패턴 찾기는 관찰 속도 게임처럼 보이지만, 점수 구조를 보면 **"끝"을 누가 외치느냐**의 게임이에요. 한 개를 찾을 때 +1인데 마지막 판정은 +3이에요.' },
    { type: 'cards', items: [
      { title: '남은 개수의 홀짝', body: '남은 정답 수를 정확히 안다면, 내 차례에 남은 수가 홀수가 되도록 맞춰 가면 마지막 정답과 "끝"을 내가 가져갈 수 있어요. 정답 뒤 5초 안에 "끝"을 붙일 수 있다는 규칙이 이 전략을 완성해요.' },
      { title: '네 방향을 한 번에 보기', body: '패턴이 네 가지 회전으로 숨어 있으니, 2×2 안의 화살표 관계(예: 서로 마주 보는 두 화살표)처럼 회전해도 변하지 않는 특징을 찾으면 한 번에 네 모양을 함께 찾을 수 있어요. 화살표 사이에 생기는 빈 모양을 하나의 도형으로 보는 방법도 쓰였어요.' },
      { title: '침묵의 가치', body: '말하지 않으면 점수가 그대로예요. 상대가 홀짝을 맞추려 할 때 일부러 넘기는 것도 수단이 돼요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '세트 (SET)', players: '1명 이상', alike: '판에 깔린 것 중 조건에 맞는 조합을 남보다 먼저 찾아 외쳐요.', differs: '모두가 동시에 찾고, 더 없음을 선언하는 규칙이 없어요.' },
    { name: '님 (Nim)', players: '2명', alike: '남은 개수의 홀짝을 맞춰 마지막 수를 가져가는 전략이 있어요.', differs: '관찰 없이 순수하게 수를 덜어 내는 수학 게임이에요.' },
  ],
}, {
  meta: {
    title: 'Hidden Pattern rules — University War season 1, final game 3',
    description: 'The rules of Hidden Pattern (숨은 패턴 찾기) from University War season 1’s final: a 10×8 board of arrows, a 2×2 target that may be rotated but not mirrored, ten seconds to call a coordinate, −1 for wrong or repeated answers, +3 or −2 for calling "done", six rounds.',
    keywords: ['Hidden Pattern', 'University War final', 'pattern finding game', '대학전쟁 숨은 패턴 찾기'],
  },
  title: 'Hidden Pattern — University War season 1, final game 3',
  name: 'Hidden Pattern (숨은 패턴 찾기)',
  lead: 'Players take turns finding a 2×2 arrow pattern on a board full of arrows. When you think none are left you call "done" — right pays big, wrong costs big.',
  summary: 'Take turns spotting a rotated 2×2 pattern on an arrow board, then call the end correctly.',
  setup: [
    { type: 'list', items: [
      '**Players**: the two finalists, one-on-one each round.',
      '**Board**: 10 wide and 8 tall; every square has an arrow pointing N, E, S or W.',
      '**Target**: a 2×2 arrow pattern.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Target', body: 'Each round shows a new target. On the board it may appear as is or rotated 90°, 180° or 270°; mirrored versions do not count.' },
      { title: 'Call', body: 'In turn, within ten seconds, call "answer" and give the coordinate of the top-left square of the match.' },
      { title: 'Judging', body: 'Right +1, wrong −1, repeating a found answer −1. Saying nothing passes the turn with no change.' },
      { title: 'Done', body: 'Call "done" when you think none are left: if right, +3 and the round ends; if not, −2 and the turn passes.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['After six rounds, **the higher score** wins.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      'After a correct answer you may call **"done" within five seconds** in the same turn.',
      'A die decides round 1’s order; the board is replaced before round 4.',
      'Every team member must play once by round 4; after that, anyone may play.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Hidden Pattern looks like a spotting race, but the scoring makes it **a game about who calls "done"**: a find is +1, the final call +3.' },
    { type: 'cards', items: [
      { title: 'Parity of what is left', body: 'If you know exactly how many matches remain, keep that number odd on your turn and the last find and the "done" are yours; the five-second follow-up rule completes the plan.' },
      { title: 'All four rotations at once', body: 'Look for features that survive rotation — two arrows facing each other, say — to find all four orientations in one sweep. Reading the blank shape between arrows as a figure was another approach.' },
      { title: 'Silence is a move', body: 'Passing keeps the score; it can spoil an opponent’s parity plan.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'SET', players: '1+', alike: 'Spot qualifying combinations on the table and call them first.', differs: 'Everyone looks at once; there is no "none left" call.' },
    { name: 'Nim', players: '2', alike: 'Parity of the remaining count decides who takes the last one.', differs: 'Pure counting, no spotting.' },
  ],
});
