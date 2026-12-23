// 대학전쟁 season 2, rounds 1–2: 에이스 선발전 (four problem types), 수식 퍼즐, 시그널 수사 2, 가위바위보 체스,
// 피라미드 게임, 백지 수능, 합차 오목.
import { eps, round, uwGame } from './shared';

const S = 2 as const;
const R1 = eps(1, 3);
const R2 = eps(4, 5);

export const aceSelection2 = uwGame({ season: S, slug: 'ace-selection', kind: 'benefit', when: round(1), episode: R1, page: 1, related: ['nemoCount', 'equationSignal', 'gradation'] }, {
  meta: {
    title: '에이스 선발전 규칙 — 대학전쟁2 1회전 베네핏 매치, 네 가지 문제의 서바이벌',
    description: '대학전쟁 시즌2 1회전 베네핏 매치 에이스 선발전의 규칙을 정리했어요. 양자택일·면적 순위·픽셀 넘버2·제로섬 게임 네 문제가 한 사이클, 120초에서 사이클마다 10초씩 줄어드는 제한 시간, 틀리면 바로 탈락하는 방식과 문제 유형별 요령까지.',
    keywords: ['대학전쟁2 에이스 선발전', '대학전쟁2 베네핏 매치', '양자택일', '픽셀 넘버2', '제로섬 게임', '대학전쟁 시즌2'],
  },
  title: '에이스 선발전 — 대학전쟁2 1회전 베네핏 매치',
  name: '에이스 선발전',
  lead: '네 종류의 문제가 한 바퀴를 이루고, 바퀴가 돌 때마다 제한 시간이 10초씩 줄어요. 한 번이라도 틀리거나 늦으면 탈락하고, 끝까지 남은 한 명이 TOP1이에요.',
  summary: '계산·면적·픽셀·암기 네 문제를 점점 짧은 시간에 반복해 푸는 개인 서바이벌. 끝까지 남은 1명의 팀이 베네핏.',
  setup: [
    { type: 'list', items: [
      '**인원**: 일곱 팀의 참가자 전원이 같은 문제를 각자 풀어요.',
      '**사이클**: 문제 네 종류가 한 사이클이에요. 첫 사이클의 제한 시간은 120초이고, 사이클마다 10초씩 줄어요.',
    ] },
    { type: 'table', head: ['문제', '내용'], rows: [
      ['양자택일', '세 자리 수 다섯 개를 더하는 식이 두 개 나와요. 합이 더 큰 쪽의 결과를 입력해요.'],
      ['면적 순위', '네 영역이 나뉘어 있는 그림에서 넓은 영역부터 순서대로 입력해요.'],
      ['픽셀 넘버2', '빨간 픽셀 카드 6장과 파란 픽셀 카드 6장이 나와요. 빨간 카드는 모두 합치고 파란 카드가 덮는 부분은 빼서 나오는 두 자리 수를 입력해요.'],
      ['제로섬 게임', '절댓값이 1–9인 수 18개를 외운 뒤, 제시된 수와 더해 0이 되는 수의 위치를 입력해요.'],
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '문제 풀기', body: '네 문제를 차례로, 제한 시간 안에 풀어 입력해요.' },
      { title: '탈락', body: '시간 안에 못 풀거나 틀리면 그 자리에서 탈락이에요.' },
      { title: '다음 사이클', body: '남은 사람은 10초 줄어든 제한 시간으로 다음 사이클을 풀어요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**끝까지 남은 한 명(TOP1)**의 팀이 메인 매치 베네핏을 받아요.',
      '시즌2 1회전의 베네핏은 메인 매치(수식 퍼즐)의 숨은 조각 하나를 미리 알려 주는 "블랙 퍼즐 오픈권"이었어요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['시즌1의 선발전과 달리 학교마다 에이스를 한 명씩 뽑지 않아요. 전체에서 한 명만 남아요.'] },
  ],
  analysis: [
    { type: 'p', text: '이 선발전은 **약점이 하나라도 있으면 떨어지는** 구조예요. 네 문제가 계산, 시각적 면적 판단, 도형 합성, 단기 기억으로 서로 다른 능력을 재기 때문에, 한 분야만 강한 사람은 시간이 줄어들수록 버티기 어려워요.' },
    { type: 'cards', items: [
      { title: '양자택일은 다 더하지 않기', body: '두 식의 합을 모두 구할 필요는 없어요. 백의 자리 합만 먼저 비교해 차이가 크면 큰 쪽만 끝까지 계산하면 돼요. 다만 입력할 값은 큰 쪽의 정확한 합이라 계산 자체를 건너뛸 수는 없어요.' },
      { title: '픽셀 넘버2는 빼기가 핵심', body: '시즌1의 픽셀 넘버는 겹치기만 했지만, 이번엔 파란 카드가 덮는 칸을 지워야 해요. 빨간 카드 합집합에서 파란 카드 합집합을 빼는 집합 연산을 머릿속에서 하는 셈이에요.' },
      { title: '제로섬은 부호를 따로', body: '18개를 외울 때 양수와 음수를 따로 묶어 위치를 외우면, 제시된 수의 반대 부호 쪽만 떠올리면 돼서 찾는 시간이 줄어요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '두뇌 트레이닝 앱의 미니게임', players: '1명', alike: '계산, 면적 비교, 기억 같은 짧은 문제를 빠르게 이어 풀어요.', differs: '틀려도 탈락하지 않고, 점수만 쌓여요.' },
    { name: '그라데이션 (PUZZLTHINK)', players: '1명 이상', alike: '눈으로 보고 미묘한 크기·정도의 순서를 빠르게 판단해요.', differs: '색의 밝기 순서를 맞추고, 면적 문제는 없어요.' },
  ],
  note: '면적 순위 문제의 정확한 그림 형식과 사이클 사이의 휴식 여부는 확인하지 못했어요.',
}, {
  meta: {
    title: 'Ace Selection rules — University War 2, round 1 benefit match',
    description: 'The rules of the Ace Selection from University War season 2: a cycle of four problems — Either-Or sums, Area Ranking, Pixel Number 2 and Zero Sum — starting at 120 seconds and ten seconds shorter each cycle, with elimination on any miss.',
    keywords: ['University War 2 ace selection', 'University War benefit match', 'Pixel Number 2', 'Zero Sum game', '대학전쟁2 에이스 선발전'],
  },
  title: 'Ace Selection — University War 2, round 1 benefit match',
  name: 'Ace Selection (에이스 선발전)',
  lead: 'Four kinds of problem make a cycle, and each cycle is ten seconds shorter. One miss or one late answer and you are out; the last player standing is TOP1.',
  summary: 'An individual knockout over arithmetic, area, pixel and memory problems on a shrinking clock; the last one standing wins a benefit.',
  setup: [
    { type: 'list', items: [
      '**Players**: everyone from all seven teams, solving the same problems alone.',
      '**Cycle**: four problem types; the first cycle allows 120 seconds, each later one ten seconds less.',
    ] },
    { type: 'table', head: ['Problem', 'What you do'], rows: [
      ['Either-Or', 'Two sums of five three-digit numbers; enter the result of the larger.'],
      ['Area Ranking', 'A figure split into four regions; enter them from largest to smallest.'],
      ['Pixel Number 2', 'Six red and six blue pixel cards; combine the reds, remove whatever the blues cover, and enter the two-digit number left.'],
      ['Zero Sum', 'Memorise eighteen numbers with absolute values 1–9, then enter the position of the one that adds to zero with a given number.'],
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Solve', body: 'Answer the four problems in turn within the limit.' },
      { title: 'Out', body: 'A wrong or late answer eliminates you on the spot.' },
      { title: 'Next cycle', body: 'Survivors face the next cycle with ten seconds less.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'The team of **the last survivor (TOP1)** wins the main-match benefit.',
      'In this round it was the "black piece reveal": the hidden piece of the main match (Equation Puzzle) shown in advance.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['Unlike season 1, there is no ace per university: only one player is left overall.'] },
  ],
  analysis: [
    { type: 'p', text: 'This selection **punishes any single weakness**: arithmetic, judging area by eye, combining shapes and short-term memory are different skills, and a specialist struggles as the clock shrinks.' },
    { type: 'cards', items: [
      { title: 'Either-Or: compare first', body: 'Compare the hundreds first; if the gap is clear, finish only the larger sum. You still have to enter the exact total, so the arithmetic cannot be skipped entirely.' },
      { title: 'Pixel Number 2 subtracts', body: 'Season 1 only overlaid cards; now blue cards erase squares, so it is a set difference — union of reds minus union of blues — done in your head.' },
      { title: 'Zero Sum: split by sign', body: 'Memorise positives and negatives as separate groups; then only the opposite sign needs searching.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Brain-training app mini-games', players: '1', alike: 'Quick arithmetic, area and memory problems in a row.', differs: 'Mistakes cost points, not elimination.' },
    { name: 'Gradation (PUZZLTHINK)', players: '1+', alike: 'Judge subtle orders of size or degree by eye, quickly.', differs: 'You order colours by shade; there are no area problems.' },
  ],
  note: 'The exact figure format of Area Ranking and whether there were breaks between cycles could not be confirmed.',
});

export const equationPuzzle = uwGame({ season: S, slug: 'equation-puzzle', kind: 'main', when: round(1), episode: R1, page: 1, related: ['equationTower', 'equationSignal', 'blockstack'] }, {
  meta: {
    title: '수식 퍼즐 규칙 — 대학전쟁2 1회전 메인 매치, 113칸 다이아몬드 판을 수식으로 채우기',
    description: '대학전쟁 시즌2 1회전 메인 매치 수식 퍼즐의 규칙을 정리했어요. 113칸 다이아몬드 판과 가로·세로 26개의 타깃 숫자, 1–6과 +·× 조각, 같은 음영끼리만 놓는 규칙, 빈 블랙 퍼즐, 정답 칸 개수 확인 2회, 먼저 완성한 네 팀 통과까지.',
    keywords: ['수식 퍼즐', '대학전쟁2 수식 퍼즐', '대학전쟁2 메인 매치', '대학전쟁 시즌2', '수식 퍼즐 게임'],
  },
  title: '수식 퍼즐 — 대학전쟁2 1회전 메인 매치',
  name: '수식 퍼즐',
  lead: '다이아몬드 모양 판의 113칸을 숫자와 기호 조각으로 빈틈없이 채워, 가로 13줄·세로 13줄의 수식이 모두 정해진 값이 되게 만들어요.',
  summary: '1–6과 +·× 조각으로 다이아몬드 판을 채워 가로·세로 26개 목표값을 맞추는 팀 퍼즐.',
  setup: [
    { type: 'list', items: [
      '**인원**: 일곱 팀, 팀마다 4명.',
      '**판**: 113칸 다이아몬드 퍼즐판. 맨 끝줄을 뺀 가로 13줄과 세로 13줄 끝에 타깃 숫자가 있어 모두 26개예요.',
      '**조각**: 1–6의 숫자와 +, × 기호가 적힌 조각. 0, 7, 8, 9와 −, ÷는 없어요.',
      '**음영**: 판과 조각 일부에 음영이 있어요. 조각은 반드시 같은 음영의 칸에 놓아야 해요.',
      '**블랙 퍼즐**: 아무것도 적혀 있지 않은 조각이 하나 있어요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '배치', body: '모든 조각을 써서 판을 빈틈없이 채우고, 가로·세로의 수식이 각 타깃 숫자가 되게 해요.' },
      { title: '블랙 퍼즐', body: '제출할 때 블랙 퍼즐의 위치와, 그 칸에 들어가야 할 숫자나 기호도 함께 적어 내요.' },
      { title: '중간 확인', body: '원하는 때에 최대 두 번, 113칸 중 맞은 칸이 몇 개인지 물어볼 수 있어요. 어느 칸이 맞았는지는 알려 주지 않아요.' },
      { title: '제출', body: '최종 제출 때의 점수로 순위를 정해요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**먼저 완성한 네 팀**이 2회전으로 가고, 하위 세 팀은 데스 매치로 가요.',
      '점수가 같으면 먼저 낸 팀이 앞서요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['베네핏 "블랙 퍼즐 오픈권"을 가진 팀은 블랙 퍼즐의 숫자와 기호를 미리 알 수 있었어요.'] },
  ],
  analysis: [
    { type: 'p', text: '수식 퍼즐은 **크로스워드와 직소 퍼즐을 합친** 구조예요. 칸 하나가 가로식과 세로식에 동시에 속하므로, 한 칸을 정하면 두 식이 함께 제약돼요.' },
    { type: 'cards', items: [
      { title: '음영이 첫 단서', body: '조각은 같은 음영에만 놓을 수 있으니, 음영 칸에 들어갈 후보 조각이 먼저 크게 줄어요. 숫자를 따지기 전에 음영으로 위치를 고정하는 것이 순서예요.' },
      { title: '곱셈이 만드는 큰 수', body: '숫자가 1–6뿐이고 기호가 +와 ×뿐이니, 큰 타깃 숫자는 곱셈 없이는 못 만들어요. 큰 목표값의 줄부터 ×의 위치를 정하면 나머지가 따라와요.' },
      { title: '개수 확인 두 번', body: '맞은 칸의 개수만 알려 주는 확인은 일부를 바꿔 다시 묻는 방식으로 틀린 영역을 좁히는 데 써요. 두 번뿐이라, 어느 시점에 쓰느냐가 전략이에요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '수학 크로스워드 (Cross Math)', players: '1명', alike: '가로·세로로 교차하는 수식을 모두 맞도록 숫자를 채워요.', differs: '보통 빈칸에 숫자만 넣고, 조각의 모양이나 음영 제약이 없어요.' },
    { name: '수식의 탑 (PUZZLTHINK)', players: '1명 이상', alike: '정해진 숫자와 기호로 목표 값의 식을 세워요.', differs: '판을 빈틈없이 채우는 퍼즐 요소가 없어요.' },
  ],
  note: '조각의 모양(몇 칸짜리인지)과 판의 정확한 생김새는 확인하지 못했어요.',
}, {
  meta: {
    title: 'Equation Puzzle rules — University War 2, round 1 main match',
    description: 'The rules of Equation Puzzle (수식 퍼즐) from University War season 2: a 113-square diamond board with 26 row and column targets, pieces showing 1–6, + and ×, matching shades, one blank black piece, two count checks, and the first four teams through.',
    keywords: ['Equation Puzzle', 'University War 2 main match', 'cross math puzzle', '대학전쟁2 수식 퍼즐'],
  },
  title: 'Equation Puzzle — University War 2, round 1 main match',
  name: 'Equation Puzzle (수식 퍼즐)',
  lead: 'Fill all 113 squares of a diamond board with number and symbol pieces so that thirteen rows and thirteen columns each come out to their target.',
  summary: 'Fill a diamond board with 1–6, + and × pieces so 26 row and column targets all hold.',
  setup: [
    { type: 'list', items: [
      '**Players**: seven teams of four.',
      '**Board**: a 113-square diamond. Thirteen rows and thirteen columns (excluding the outer edge) end in target numbers: 26 in all.',
      '**Pieces**: digits 1–6 and the symbols + and ×; no 0, 7, 8, 9, − or ÷.',
      '**Shading**: parts of the board and pieces are shaded; a piece must sit on matching shade.',
      '**Black piece**: one piece is blank.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Place', body: 'Use every piece to fill the board so each row and column equation reaches its target.' },
      { title: 'Black piece', body: 'On submission, state where the black piece is and which digit or symbol belongs there.' },
      { title: 'Checks', body: 'Up to twice, ask how many of the 113 squares are correct; which ones is never said.' },
      { title: 'Submit', body: 'Ranking is by the score of the final submission.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**The first four teams to finish** go to round 2; the bottom three go to the death matches.',
      'Ties go to the earlier submission.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['The team with the "black piece reveal" benefit knew the black piece’s digit or symbol in advance.'] },
  ],
  analysis: [
    { type: 'p', text: 'Equation Puzzle is **a crossword fused with a jigsaw**: every square belongs to a row and a column, so fixing one constrains two equations.' },
    { type: 'cards', items: [
      { title: 'Shading first', body: 'Pieces only fit their shade, which narrows candidates for shaded squares before any arithmetic. Fix positions by shade first.' },
      { title: 'Big targets need ×', body: 'With only 1–6, + and ×, large targets are impossible without multiplication; placing the × in the biggest lines first pulls the rest into place.' },
      { title: 'Two checks', body: 'A count of correct squares narrows the wrong area if you change a part and ask again. With only two, timing matters.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Cross Math puzzles', players: '1', alike: 'Fill crossing row and column equations so all hold.', differs: 'Usually blanks for digits only, with no piece shapes or shading.' },
    { name: 'Tower of Equations (PUZZLTHINK)', players: '1+', alike: 'Build equations to a target from given numbers and symbols.', differs: 'No board to tile.' },
  ],
  note: 'The piece shapes and the exact board outline could not be confirmed.',
});

export const signalInvestigation2 = uwGame({ season: S, slug: 'signal-investigation-2', kind: 'death', when: round(1), episode: R1, page: 1, related: ['hiddenWord', 'hiddenWordPlus', 'mysterySign'] }, {
  meta: {
    title: '시그널 수사2 규칙 — 대학전쟁2 1회전 1차 데스 매치, 가상의 언어를 풀어 범인 찾기',
    description: '대학전쟁 시즌2 1회전 1차 데스 매치 시그널 수사2의 규칙을 정리했어요. 뒤섞인 48문장 속 제3의 언어 24문장과 번역 24문장, 30분씩 2라운드, 범인을 묘사한 세 문장과 용의자 10명, 먼저 낸 두 팀 생존과 연장 라운드까지.',
    keywords: ['시그널 수사2', '대학전쟁2 시그널 수사', '대학전쟁2 데스 매치', '언어 퍼즐', '언어학 올림피아드'],
  },
  title: '시그널 수사2 — 대학전쟁2 1회전 1차 데스 매치',
  name: '시그널 수사2',
  lead: '처음 보는 언어로 쓰인 문장 24개와 그 번역 24개가 뒤섞여 있어요. 짝을 맞춰 문법을 알아낸 뒤, 그 언어로 쓰인 인상착의로 범인을 찾아요.',
  summary: '짝이 섞인 문장과 번역으로 가상의 언어를 해독하고, 그 언어의 인상착의로 범인을 찾는 팀 추리.',
  setup: [
    { type: 'list', items: [
      '**인원**: 메인 매치 하위 세 팀.',
      '**자료**: 무작위로 놓인 48개의 문장. 24개는 제3의 언어, 24개는 그 한국어 번역이고 1:1로 짝이 있어요.',
      '**시간**: 30분씩 2라운드.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '1라운드: 해독', body: '48문장을 보고 어떤 문장이 어떤 번역과 짝인지, 그 언어가 어떻게 짜여 있는지 알아내요.' },
      { title: '2라운드: 수사', body: '용의자 10명의 사진과 함께, 범인의 인상착의를 그 언어로 쓴 문장 세 개가 주어져요.' },
      { title: '지목', body: '문장을 해석해 범인을 특정하고, 시간 안에 용의자 사진을 수사 봉투에 넣어 내요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '세 팀 모두 맞히면 **먼저 낸 두 팀**이 2차 데스 매치로 가요.',
      '상위 두 팀이 2차 데스 매치(가위바위보 체스)로 가고, 최하위 한 팀은 탈락해요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['한 팀만 맞힌 경우에는 범인 묘사 문장이 더 주어지고 연장 라운드를 해요.'] },
  ],
  analysis: [
    { type: 'p', text: '시그널 수사2는 국제 언어학 올림피아드의 문제 형식과 거의 같아요. 모르는 언어를 **대조와 패턴으로 해독하는** 게임이에요.' },
    { type: 'cards', items: [
      { title: '길이와 반복으로 짝 찾기', body: '번역문에 같은 단어가 여러 번 나온다면, 원문에서도 같은 덩어리가 그만큼 반복돼야 해요. 자주 나오는 단어, 문장 길이, 숫자 표현 같은 것부터 맞추면 48문장의 짝이 빠르게 풀려요.' },
      { title: '어순과 꾸밈말', body: '짝을 몇 개 찾으면 형용사가 명사 앞에 오는지 뒤에 오는지, 부정이나 복수를 어떻게 나타내는지가 보여요. 인상착의 문장은 "무엇을 입은/어떤 머리의" 같은 꾸밈 구조가 핵심이라 이 규칙이 결정적이에요.' },
      { title: '팀 분업', body: '한 사람이 사전(단어 목록)을 맡고, 다른 사람들이 문법 가설을 세워 검증하면 30분을 효율적으로 쓸 수 있어요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '언어학 올림피아드 문제 (Rosetta Stone 유형)', players: '1명', alike: '모르는 언어의 문장과 번역 몇 쌍만으로 문법을 알아내 새 문장을 해석해요.', differs: '올림피아드는 보통 짝이 주어지고, 여기서는 짝부터 찾아야 해요.' },
    { name: '히든 워드 (PUZZLTHINK)', players: '1명', alike: '주어진 단서의 패턴으로 숨은 말을 추리해요.', differs: '한국어 단어 하나를 맞히는 퍼즐이에요.' },
  ],
}, {
  meta: {
    title: 'Signal Investigation 2 rules — University War 2, round 1 first death match',
    description: 'The rules of Signal Investigation 2 (시그널 수사2) from University War season 2: 48 shuffled sentences — 24 in an unknown language and their 24 translations — two 30-minute rounds, three descriptions of the culprit among ten suspects, the first two correct teams through and an extra round.',
    keywords: ['Signal Investigation 2', 'University War 2 death match', 'linguistics puzzle', '대학전쟁2 시그널 수사2'],
  },
  title: 'Signal Investigation 2 — University War 2, round 1 first death match',
  name: 'Signal Investigation 2 (시그널 수사2)',
  lead: 'Twenty-four sentences in an unknown language and their twenty-four translations are shuffled together. Pair them, work out the grammar, then find the culprit from a description in that language.',
  summary: 'Decode an invented language from shuffled sentences and translations, then identify a culprit described in it.',
  setup: [
    { type: 'list', items: [
      '**Players**: the bottom three main-match teams.',
      '**Material**: 48 sentences in random order: 24 in a third language and 24 Korean translations, paired one to one.',
      '**Time**: two rounds of 30 minutes.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Round 1: decode', body: 'Work out which sentence matches which translation and how the language is built.' },
      { title: 'Round 2: investigate', body: 'Ten suspects’ photos appear with three sentences describing the culprit in that language.' },
      { title: 'Arrest', body: 'Translate, identify the culprit and submit their photo in the envelope within the time.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'If all three are right, **the first two to submit** go through to the second death match.',
      'The top two play the second death match (Rock-Paper-Scissors Chess); the last is eliminated.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['If only one team is right, extra description sentences are given for an extra round.'] },
  ],
  analysis: [
    { type: 'p', text: 'Signal Investigation 2 is almost exactly the International Linguistics Olympiad format: **decoding an unknown language by contrast and pattern**.' },
    { type: 'cards', items: [
      { title: 'Pair by length and repetition', body: 'A word that recurs in the translations must recur as a chunk in the originals. Frequent words, sentence length and numbers unlock the 48 pairings quickly.' },
      { title: 'Word order and modifiers', body: 'A few pairs reveal whether adjectives precede nouns and how negation or plurals work. Descriptions hinge on "wearing…" or "with … hair" structures, so these rules decide it.' },
      { title: 'Split the work', body: 'One person keeps the dictionary while others test grammar hypotheses: the best use of thirty minutes.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Linguistics Olympiad (Rosetta Stone problems)', players: '1', alike: 'Deduce grammar from a few sentence–translation pairs and translate new ones.', differs: 'The pairs are usually given; here you must find them first.' },
    { name: 'Hidden Word (PUZZLTHINK)', players: '1', alike: 'Infer a hidden word from patterns in the clues.', differs: 'A single Korean word puzzle.' },
  ],
});

export const rpsChess = uwGame({ season: S, slug: 'rock-paper-scissors-chess', kind: 'death', when: round(1), episode: R1, page: 1, related: ['laserJanggi', 'janggi', 'russianJanggi'] }, {
  meta: {
    title: '가위바위보 체스 규칙 — 대학전쟁2 1회전 2차 데스 매치, 굴러가는 주사위 말',
    description: '대학전쟁 시즌2 1회전 2차 데스 매치 가위바위보 체스의 규칙을 정리했어요. 8×8 판, 가위·바위·보가 두 면씩 그려진 주사위 말 4개, 윗면에 따라 3·4·5칸 굴리기, 1분 제한과 시간 초과 벌칙, 맞닿으면 벌어지는 가위바위보, 마지막 한 개끼리의 진영 버티기 승리까지.',
    keywords: ['가위바위보 체스', '대학전쟁2 가위바위보 체스', '대학전쟁2 데스 매치', '주사위 체스', '대학전쟁 시즌2'],
  },
  title: '가위바위보 체스 — 대학전쟁2 1회전 2차 데스 매치',
  name: '가위바위보 체스',
  lead: '체스 말 대신 가위바위보가 그려진 주사위를 굴려 움직여요. 윗면이 무엇이냐에 따라 움직일 칸 수가 정해지고, 상대 말과 맞닿으면 가위바위보로 승부가 나요.',
  summary: '윗면에 따라 3·4·5칸 굴러가는 가위바위보 주사위 말로 상대 말을 모두 잡는 1:1 대결.',
  setup: [
    { type: 'list', items: [
      '**인원**: 1차 데스 매치를 통과한 두 팀. 라운드마다 한 명씩 나와요.',
      '**판**: 가로 8칸, 세로 8칸.',
      '**말**: 팀마다 똑같은 주사위 말 4개. 가위·바위·보가 두 면씩 그려져 있어요.',
      '**시작**: 양 팀 모두 자기 첫 줄에 "가위–바위–보–가위" 순서로 같은 모습으로 놓고 시작해요.',
    ] },
    { type: 'table', head: ['윗면', '굴리는 칸 수'], rows: [['가위', '3칸'], ['바위', '4칸'], ['보', '5칸']] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '말 고르기', body: '자기 차례에 1분 안에 주사위 말 하나를 골라요.' },
      { title: '굴리기', body: '윗면의 문양만큼 칸을 한 칸씩 굴려요. 상하좌우는 자유지만 직전에 지나온 칸으로 돌아갈 수는 없어요. 구를 때마다 윗면이 바뀌어요.' },
      { title: '가위바위보', body: '이동을 끝낸 말이 상대 말과 맞닿으면 가위바위보 대결이 벌어져요. 이긴 말은 남고, 진 말은 바로 판에서 빠져요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '상대 말을 **모두 제거**하면 그 라운드를 이겨요.',
      '양쪽에 말이 한 개씩만 남았을 때는 **상대 진영 첫 줄에서 2턴 이상 버텨도** 이겨요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '1분 안에 이동을 끝내지 못하면 그 말을 원래 상태로 되돌리고, 자기 말 하나를 골라 제거해야 해요.',
      '1라운드 선후는 1차 데스 매치 순위가 높은 팀이, 그다음은 직전 라운드에서 진 팀이 정해요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '가위바위보 체스는 **이동력과 공격력이 같은 면에 묶여 있는** 게임이에요. 굴릴 때마다 윗면이 바뀌므로, 도착한 뒤의 윗면은 다음 턴의 이동 거리가 되고, 옆면은 상대와 맞닿을 때의 무기가 돼요.' },
    { type: 'cards', items: [
      { title: '도착 자세를 먼저 정하기', body: '어디로 가느냐보다 어떤 자세로 도착하느냐가 중요해요. 같은 칸에 도착하는 경로가 여럿이면, 상대 말을 이기는 면이 상대 쪽을 향하게 하는 경로를 골라야 해요.' },
      { title: '먼 거리 = 보', body: '보가 위에 있으면 다섯 칸을 갈 수 있어 공격 범위가 넓어요. 반대로 가위는 세 칸이라 방어적이에요. 다음 턴의 윗면까지 계산하면 상대의 사정거리 밖에 머무는 수를 찾을 수 있어요.' },
      { title: '시간 초과는 말 하나', body: '1분을 넘기면 말을 하나 잃어요. 머릿속 회전이 끝나지 않았다면, 확실히 아는 짧은 경로로 안전하게 두는 편이 나아요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '스트라테고 (Stratego)', players: '2명', alike: '말끼리 부딪히면 정해진 상성으로 승패가 갈려요.', differs: '말의 정체가 숨겨져 있고, 주사위처럼 굴러 면이 바뀌지 않아요.' },
    { name: '레이저 장기 (PUZZLTHINK)', players: '2명', alike: '말의 방향과 면을 계산해 공격과 수비를 동시에 짜요.', differs: '레이저 반사로 잡고, 말이 굴러가지 않아요.' },
  ],
  note: '맞닿은 두 말의 어느 면끼리 비교하는지, 몇 라운드 중 몇 승인지는 정리 자료에서 확인하지 못했어요.',
}, {
  meta: {
    title: 'Rock-Paper-Scissors Chess rules — University War 2, round 1 second death match',
    description: 'The rules of Rock-Paper-Scissors Chess (가위바위보 체스) from University War season 2: an 8×8 board, four dice pieces with each symbol on two faces, rolling 3, 4 or 5 squares by the top face, a one-minute limit and its penalty, contact battles, and the last-piece win by holding the enemy’s back row.',
    keywords: ['Rock Paper Scissors Chess', 'University War 2 death match', 'dice chess', '대학전쟁2 가위바위보 체스'],
  },
  title: 'Rock-Paper-Scissors Chess — University War 2, round 1 second death match',
  name: 'Rock-Paper-Scissors Chess (가위바위보 체스)',
  lead: 'Instead of chessmen, roll dice painted with rock, paper and scissors. The top face sets how far a piece rolls, and pieces that end up touching fight it out by rock-paper-scissors.',
  summary: 'Roll rock-paper-scissors dice pieces 3, 4 or 5 squares by their top face and take every enemy piece.',
  setup: [
    { type: 'list', items: [
      '**Players**: the two teams through the first death match, one player per game.',
      '**Board**: 8×8.',
      '**Pieces**: four identical dice per team, each symbol on two faces.',
      '**Start**: both sides begin on their own first row as scissors–rock–paper–scissors, set up identically.',
    ] },
    { type: 'table', head: ['Top face', 'Squares rolled'], rows: [['Scissors', '3'], ['Rock', '4'], ['Paper', '5']] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Choose', body: 'On your turn pick one piece within a minute.' },
      { title: 'Roll', body: 'Tip it as many squares as its top face says, one square at a time, in any orthogonal direction but never back to the square just left. The top face changes as it rolls.' },
      { title: 'Battle', body: 'A piece that ends touching an enemy piece triggers rock-paper-scissors; the loser leaves the board at once.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**Remove all enemy pieces** to win a game.',
      'With one piece each, you also win by **holding the enemy’s first row for two turns or more**.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Not finishing a move within a minute: the piece is reset and you must remove one of your own pieces.',
      'Game 1’s order is chosen by the team ranked higher in the first death match; then by the previous game’s loser.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Rock-Paper-Scissors Chess **ties movement and attack to the same faces**: every roll changes the top, which becomes next turn’s range, and the sides become your weapons when pieces touch.' },
    { type: 'cards', items: [
      { title: 'Plan the arrival pose', body: 'How you arrive matters more than where. When several paths reach a square, choose the one that points a winning face toward the enemy.' },
      { title: 'Paper reaches far', body: 'Paper on top moves five, a wide threat; scissors moves three, a defensive stance. Counting next turn’s top face finds squares outside the enemy’s reach.' },
      { title: 'A timeout costs a piece', body: 'Over a minute loses a piece; if your mental rotation is not finished, a short path you are sure of is safer.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Stratego', players: '2', alike: 'Pieces that meet are resolved by a fixed ranking.', differs: 'Identities are hidden, and pieces do not roll.' },
    { name: 'Laser Janggi (PUZZLTHINK)', players: '2', alike: 'Compute orientations to attack and defend at once.', differs: 'Captures are by laser reflection; pieces do not roll.' },
  ],
  note: 'Which faces of two touching pieces are compared, and how many games were needed, could not be confirmed from the written rules.',
});

export const pyramidGame = uwGame({ season: S, slug: 'pyramid-game', kind: 'benefit', when: round(2), episode: R2, page: 2, related: ['colorlink', 'nemoCount', 'onestroke'] }, {
  meta: {
    title: '피라미드 게임 규칙 — 대학전쟁2 2회전 베네핏 매치, 1:1 대결로 오르내리는 6단계 등급',
    description: '대학전쟁 시즌2 2회전 베네핏 매치 피라미드 게임의 규칙을 정리했어요. 4등급에서 시작하는 1–6등급, 호스트와 도전자, 연산·암기·추론·공간지각 28문제(요일 수식, 컬러 링크, 히든 알고리즘, 합체 사다리), 1등급 보너스와 6등급 탈락, 최하위 팀 데스 매치 직행까지.',
    keywords: ['피라미드 게임', '대학전쟁2 피라미드 게임', '대학전쟁2 베네핏 매치', '요일 수식', '히든 알고리즘', '합체 사다리'],
  },
  title: '피라미드 게임 — 대학전쟁2 2회전 베네핏 매치',
  name: '피라미드 게임',
  lead: '모두가 4등급에서 시작해, 호스트와의 1:1 대결로 등급을 오르내려요. 게임이 끝났을 때 팀원들의 등급 점수를 더해 베네핏과 데스 매치 직행 팀이 갈려요.',
  summary: '1:1 문제 대결로 6단계 등급을 오르내리는 개인전. 팀 합산 1위는 베네핏, 꼴찌는 데스 매치 직행.',
  setup: [
    { type: 'list', items: [
      '**인원**: 남은 다섯 팀의 참가자 전원.',
      '**등급**: 1–6등급. 모두 4등급에서 시작해요.',
      '**문제**: 연산·암기·추론·공간지각 네 유형, 모두 28문제. 한 유형의 문제가 다 떨어지면 그 유형은 더 고를 수 없어요.',
    ] },
    { type: 'table', head: ['유형', '게임', '내용'], rows: [
      ['연산', '요일 수식', '예시 날짜 하나로 그 달의 달력을 머릿속에 그려, 요일로 된 수식에 들어갈 날짜를 찾아요.'],
      ['암기', '컬러 링크', '칸마다 왼쪽·오른쪽 두 색이 칠해진 5×5 판(빨강·노랑·초록·파랑)을 2분 외운 뒤, 색이 이어지는 칸의 좌표를 번갈아 불러요. 두 좌표가 모두 맞으면 1점, 4점 선승.'],
      ['추론', '히든 알고리즘', '1–4 숫자 사이의 이동 우선순위를 찾아, 출발점에서 도착점에 정확히 멈추게 만들어요.'],
      ['공간지각', '합체 사다리', '순서가 섞인 사다리 다섯 조각을 머릿속에서 다시 맞춰 사다리 타기의 결과를 말해요.'],
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '첫 문제', body: '첫 문제 유형이 공개되면 팀마다 대표가 동시에 풀어요. 가장 먼저 맞힌 사람이 한 등급 오르고 호스트가 되어 다음 유형을 골라요.' },
      { title: '도전', body: '두 번째 문제부터는 호스트와 1:1이에요. 도전하고 싶은 사람이 신청하고, 여럿이면 호스트가 상대를 지목해요.' },
      { title: '등급 변동', body: '대결 결과에 따라 등급이 오르내려요. 진 사람은 바로 다음 대결에는 나올 수 없어요.' },
      { title: '종료와 환산', body: '게임이 끝나면 각자의 등급을 점수로 바꿔 팀별로 더해요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '팀 합산 점수 **1위 팀**이 메인 매치 베네핏(추가 시험지)을 받아요.',
      '**최하위 팀은 데스 매치로 바로** 가고, 메인 매치에는 네 팀만 참여해요. 최하위가 같으면 개인 등급의 합이 더 큰(낮은 등급이 많은) 팀이 최하위예요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '1등급이 된 사람은 호스트 자리를 팀원에게 넘길 수 있어요.',
      '이미 1등급인 사람이 또 이기면 팀 점수 1점을 더 얻어요.',
      '6등급인 사람이 지면 즉시 탈락해 이후 대결에 나올 수 없어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '피라미드 게임은 **누구와, 어떤 종목으로 싸울지 고르는** 게임이에요. 호스트가 유형을 고르고 상대도 지목하므로, 호스트 자리를 쥔 팀이 판을 끌고 가요.' },
    { type: 'cards', items: [
      { title: '종목 고갈을 계산하기', body: '28문제는 네 유형에 나뉘어 있고, 다 쓰면 그 유형은 사라져요. 내가 약한 유형을 먼저 소진시키거나, 상대가 강한 유형을 남겨 두지 않는 것도 전략이 돼요.' },
      { title: '1등급의 쓰임', body: '1등급이 된 사람은 계속 이기면 팀 점수를 더 얻지만, 호스트 자리를 팀원에게 넘겨 그 팀원의 등급을 끌어올릴 수도 있어요. 팀 합산 점수로 겨루는 이상, 한 명의 독주보다 고른 등급이 나을 수 있어요.' },
      { title: '컬러 링크와 히든 알고리즘', body: '컬러 링크는 칸마다 두 색이 있어 "오른쪽 색 → 다음 칸의 왼쪽 색"으로 사슬을 이어 외우면 쉬워요. 히든 알고리즘은 1–4의 순서 24가지 중 하나라, 도착점 근처의 갈림길부터 거꾸로 따지면 후보가 빨리 줄어요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '킹 오브 더 힐 퀴즈 대결', players: '여러 명', alike: '자리를 지키는 사람에게 도전자가 1:1로 붙어요.', differs: '등급 사다리와 팀 합산이 없어요.' },
    { name: '컬러 잇기 (PUZZLTHINK)', players: '1명 이상', alike: '같은 색끼리 이어 가는 발상이 닮았어요.', differs: 'PUZZLTHINK 컬러 잇기는 데블스 플랜3에서 온 색 잇기 퍼즐로, 외워서 좌표를 부르는 이 대결과는 규칙이 달라요.' },
  ],
  note: '등급을 점수로 바꾸는 표와, 대결 한 번에 등급이 몇 단계 움직이는지는 확인하지 못했어요.',
}, {
  meta: {
    title: 'Pyramid Game rules — University War 2, round 2 benefit match',
    description: 'The rules of Pyramid Game (피라미드 게임) from University War season 2: grades 1–6 starting at 4, a host and challengers, 28 problems of calculation, memory, inference and spatial types (Weekday Equation, Color Link, Hidden Algorithm, Combined Ladder), a bonus at grade 1, elimination at grade 6, and the last team straight to the death match.',
    keywords: ['Pyramid Game', 'University War 2 benefit match', 'Hidden Algorithm', 'Combined Ladder', '대학전쟁2 피라미드 게임'],
  },
  title: 'Pyramid Game — University War 2, round 2 benefit match',
  name: 'Pyramid Game (피라미드 게임)',
  lead: 'Everyone starts at grade 4 and climbs or falls through one-on-one duels with the host. At the end, team members’ grades are added up: the top team wins a benefit, the bottom one goes straight to the death match.',
  summary: 'Climb a six-step grade ladder through one-on-one problem duels; team totals decide the benefit and the death-match spot.',
  setup: [
    { type: 'list', items: [
      '**Players**: everyone in the five remaining teams.',
      '**Grades**: 1 to 6; all start at 4.',
      '**Problems**: 28 across calculation, memory, inference and spatial types; once a type runs out it cannot be chosen.',
    ] },
    { type: 'table', head: ['Type', 'Game', 'What you do'], rows: [
      ['Calculation', 'Weekday Equation', 'From one example date, picture the month’s calendar and find the dates that fit an equation written in weekdays.'],
      ['Memory', 'Color Link', 'Memorise for two minutes a 5×5 board whose squares each have a left and right colour (red, yellow, green, blue), then take turns naming squares that continue the colour chain; both coordinates right scores 1, first to 4.'],
      ['Inference', 'Hidden Algorithm', 'Find the movement priority among the numbers 1–4 that makes a path stop exactly on the goal.'],
      ['Spatial', 'Combined Ladder', 'Reassemble five shuffled ladder strips in your head and give the result of the ladder game.'],
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'First problem', body: 'One representative per team solves the first type at once; the fastest goes up a grade, becomes host and picks the next type.' },
      { title: 'Challenges', body: 'From then on it is one-on-one against the host; challengers apply and the host picks one if there are several.' },
      { title: 'Grades move', body: 'Grades rise and fall with results; a loser sits out the very next duel.' },
      { title: 'Scoring', body: 'At the end, grades convert to points and are summed per team.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**The top team** wins the main-match benefit (an extra answer sheet).',
      '**The bottom team goes straight to the death match**, so only four teams play the main match. On a tie for last, the team with the larger grade total (more low grades) is last.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'A player at grade 1 may hand the host role to a teammate.',
      'A grade-1 player who wins again earns an extra team point.',
      'A grade-6 player who loses is eliminated from further duels.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Pyramid Game is about **choosing whom to fight and on what**: the host picks both the type and the opponent, so the team holding the host role steers the game.' },
    { type: 'cards', items: [
      { title: 'Use up categories', body: 'The 28 problems are split by type and a type vanishes when spent. Burning off your weak type, or not leaving a rival’s strong one, is strategy.' },
      { title: 'What grade 1 is for', body: 'A grade-1 player can keep winning for bonus points or hand the host role to lift a teammate. With team totals deciding, even grades may beat a lone star.' },
      { title: 'Color Link and Hidden Algorithm', body: 'Color Link is easier memorised as a chain — right colour to the next square’s left colour. Hidden Algorithm is one of 24 orders of 1–4; working back from the junctions near the goal prunes them fast.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'King-of-the-hill quiz duels', players: 'Many', alike: 'Challengers face the current holder one on one.', differs: 'No grade ladder or team totals.' },
    { name: 'Color Link (PUZZLTHINK)', players: '1+', alike: 'Shares the English name and the idea of linking colours.', differs: 'PUZZLTHINK’s Color Link is the colour-path puzzle from The Devil’s Plan 3, not this memory duel.' },
  ],
  note: 'The grade-to-points table and how many grades a single duel moves could not be confirmed.',
});

export const blankExam = uwGame({ season: S, slug: 'blank-exam', kind: 'main', when: round(2), episode: R2, page: 2, related: ['mysterySign', 'propositionGo', 'hiddenWord'] }, {
  meta: {
    title: '백지 수능 규칙 — 대학전쟁2 2회전 메인 매치, 문제 없는 시험의 정답 추리',
    description: '대학전쟁 시즌2 2회전 메인 매치 백지 수능의 규칙을 정리했어요. 문제지 없이 답안지만 있는 15문항, 1–5가 세 번씩인 정답, 10점 12문항과 30점 3문항, 모의고사 10번과 수능 1번, 30점 문항 힌트, 답안지 교환과 공개 벌칙, 그리고 정보량으로 본 풀이 전략까지.',
    keywords: ['백지 수능', '대학전쟁2 백지 수능', '대학전쟁2 메인 매치', '대학전쟁 시즌2', '마스터마인드'],
  },
  title: '백지 수능 — 대학전쟁2 2회전 메인 매치',
  name: '백지 수능',
  lead: '문제지는 없고 답안지만 있는 시험이에요. 모의고사를 볼 때마다 총점만 알려 주고, 그 점수들로 15문항의 정답을 추리해 마지막 수능에서 겨뤄요.',
  summary: '문제 없이 답안지만 내고 총점만 듣는 모의고사 10번으로 정답을 추리해, 마지막 수능 점수로 겨루는 팀전.',
  setup: [
    { type: 'list', items: [
      '**인원**: 베네핏 매치 최하위 팀을 뺀 네 팀.',
      '**문항**: 15개, 보기 1–5 중 정답은 하나. **1–5가 정답으로 각각 정확히 세 번씩** 나와요.',
      '**배점**: 10점짜리 12문항, 30점짜리 3문항, 만점 210점.',
      '**시험**: 모의고사 10번과 수능 1번. 승패는 **수능 점수로만** 정해요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '모의고사', body: '답안지를 내면 그 답안지의 총점만 알려 줘요. 어느 문항이 맞았는지는 알려 주지 않아요.' },
      { title: '힌트', body: '3월과 6월 모의고사가 끝나면 30점짜리 문항에 대한 힌트가 모두에게 공지돼요.' },
      { title: '답안지 교환', body: '6월과 9월 모의고사 직후, 다른 한 팀과 합의해 원하는 달의 답안지를 최대 두 장까지 1:1로 바꿀 수 있어요.' },
      { title: '수능', body: '마지막 시험의 점수로 순위를 정해요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**수능 점수 최하위 팀**이 데스 매치로 가고, 나머지는 3회전으로 가요.',
      '점수가 같으면 답안을 낸 순서대로 순위를 정해요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '교환 시간 안에 교환하지 못한 팀은 **그 달의 답안지를 모두에게 공개**해야 해요.',
      '베네핏 "추가 시험지": 1–6월 모의고사에 답안지를 한 장씩 더 낼 수 있어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '백지 수능은 마스터마인드의 친척이에요. **총점이라는 한 줄의 정보**로 15자리 비밀을 풀어야 해요.' },
    { type: 'cards', items: [
      { title: '얼마나 많은 정답지가 가능한가', body: '1–5가 세 번씩 들어간 15칸의 배열은 15!/(3!)⁵ = 168,168,000가지예요. 이를 하나로 좁히는 데 필요한 정보는 약 27비트인데, 모의고사 한 번의 점수는 0–210점 사이 몇십 가지 값뿐이라 기껏해야 4–5비트예요. 열 번으로는 빠듯해서, 교환과 힌트가 필수 정보원이에요.' },
      { title: '한 번호로 채운 답안지', body: '15문항을 모두 1번으로 낸 답안지의 점수는 "1이 정답인 세 문항"의 배점 합이에요. 30점 문항이 섞였는지까지 드러나므로, 단순한 답안지가 오히려 해석하기 쉬운 측정 도구예요. 일부만 바꿔 낸 뒤 점수 변화를 보면 그 문항들의 정답 여부가 나와요.' },
      { title: '교환은 양날의 칼', body: '다른 팀의 답안지와 점수는 우리 팀이 쓰지 않은 측정을 공짜로 얻는 것이에요. 대신 우리 정보도 넘어가니, 해석하기 어려운 답안지를 내주고 쓸모 있는 답안지를 받는 협상이 이상적이에요. 교환하지 않으면 전체 공개라 아무것도 안 하는 선택지는 손해예요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '마스터마인드 (Mastermind)', players: '2명', alike: '시도할 때마다 "얼마나 맞았는지"만 듣고 숨은 조합을 맞혀요.', differs: '마스터마인드는 4–5자리 정도이고, 정확한 위치와 색의 일치를 따로 알려 줘요.' },
    { name: '미스터리 사인 (PUZZLTHINK)', players: '1명 이상', alike: '결과만 보고 숨은 규칙을 추리해요.', differs: '정답 배열이 아니라 판정 규칙 자체를 찾아요.' },
  ],
  note: '30점 문항 힌트의 구체적인 내용은 확인하지 못했어요.',
}, {
  meta: {
    title: 'Blank Exam rules — University War 2, round 2 main match',
    description: 'The rules of Blank Exam (백지 수능) from University War season 2: a fifteen-question test with answer sheets but no questions, answers 1–5 three times each, twelve 10-point and three 30-point items, ten mock exams and one real one, hints, sheet swaps, and the information behind the strategy.',
    keywords: ['Blank Exam', 'University War 2 main match', 'Mastermind-like deduction', '대학전쟁2 백지 수능'],
  },
  title: 'Blank Exam — University War 2, round 2 main match',
  name: 'Blank Exam (백지 수능)',
  lead: 'A test with answer sheets but no questions. Each mock exam reports only a total score; from those scores, deduce the fifteen answers before the real exam.',
  summary: 'Answer sheets without questions: deduce the key from ten mock-exam totals and compete on the final score.',
  setup: [
    { type: 'list', items: [
      '**Players**: the four teams not sent straight to the death match.',
      '**Questions**: fifteen, five choices each, one correct. **Each of 1–5 is the answer exactly three times.**',
      '**Points**: twelve items worth 10 and three worth 30, 210 in all.',
      '**Exams**: ten mocks and one final; **only the final counts**.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Mock exams', body: 'Submit an answer sheet and hear only its total; which items were right is never said.' },
      { title: 'Hints', body: 'After the March and June mocks, a hint about the 30-point items is announced to all.' },
      { title: 'Sheet swaps', body: 'Right after the June and September mocks, a team may swap up to two sheets from any month one-for-one with another team, by agreement.' },
      { title: 'The final', body: 'The last exam’s score decides the ranking.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**The lowest final score** goes to the death match; the rest go to round 3.',
      'Ties are broken by submission order.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'A team that fails to swap in time must **reveal that month’s sheet to everyone**.',
      'The "extra answer sheet" benefit allowed one more sheet in each mock from January to June.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Blank Exam is a cousin of Mastermind: **one number per attempt** to crack a fifteen-digit secret.' },
    { type: 'cards', items: [
      { title: 'How many keys', body: 'Fifteen slots with 1–5 three times each allow 15!/(3!)⁵ = 168,168,000 keys, about 27 bits. One mock score takes only a few dozen values between 0 and 210, at most 4–5 bits, so ten mocks are tight: swaps and hints are essential sources.' },
      { title: 'The all-ones sheet', body: 'A sheet of fifteen 1s scores the points of the three items whose answer is 1, even showing whether a 30-pointer is among them. Simple sheets are the easiest instruments to read; change a few answers and the score shift tells you about those items.' },
      { title: 'Swaps cut both ways', body: 'Another team’s sheet and score is a free measurement; but yours goes to them. The ideal trade gives away a hard-to-read sheet for a useful one, and refusing means public disclosure.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Mastermind', players: '2', alike: 'Each guess returns only how well it did.', differs: 'Four or five positions, with exact and colour matches reported separately.' },
    { name: 'Mystery Sign (PUZZLTHINK)', players: '1+', alike: 'Deduce a hidden rule from results alone.', differs: 'You find a judging rule, not an answer key.' },
  ],
  note: 'The content of the 30-point hints could not be confirmed.',
});

export const sumDiffOmok = uwGame({ season: S, slug: 'sum-difference-omok', kind: 'death', when: round(2), episode: R2, page: 2, related: ['pointOmok', 'blindGomoku', 'flipOmok'] }, {
  meta: {
    title: '합차 오목 규칙 — 대학전쟁2 2회전 데스 매치, 숫자 돌의 합과 차로 16 만들기',
    description: '대학전쟁 시즌2 2회전 데스 매치 합차 오목의 규칙을 정리했어요. 1–5가 적힌 돌 4개씩 20개, 가로·세로·대각선 줄의 (내 돌 합 − 상대 돌 합)이 정확히 16이면 승리, 길이 제한 없음, 선공 첫 수 3 이하, 두 판 선승까지.',
    keywords: ['합차 오목', '대학전쟁2 합차 오목', '대학전쟁2 데스 매치', '숫자 오목', '대학전쟁 시즌2'],
  },
  title: '합차 오목 — 대학전쟁2 2회전 데스 매치',
  name: '합차 오목',
  lead: '돌마다 1–5의 숫자가 적혀 있어요. 한 줄로 이어진 돌에서 내 돌의 합에서 상대 돌의 합을 뺀 값이 정확히 16이 되면 이겨요. 다섯 개일 필요는 없어요.',
  summary: '숫자 돌을 놓아 한 줄의 (내 합 − 상대 합)을 정확히 16으로 만드는 1:1 오목 변형. 두 판 선승.',
  setup: [
    { type: 'list', items: [
      '**인원**: 1:1. 판마다 팀에서 한 명씩 나와요.',
      '**돌**: 각자 1, 2, 3, 4, 5가 적힌 돌을 네 개씩, 모두 20개.',
      '**판**: 바둑판 같은 격자. 정리 자료의 기보는 9×9 좌표로 적혀 있어요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '착수', body: '번갈아 가며 숫자 돌 하나를 골라 둬요.' },
      { title: '줄 계산', body: '가로·세로·대각선으로 이어진 돌을 한 줄로 봐요. 상대 돌이 끼어 있어도 줄은 끊기지 않고, 그 줄의 값은 (내 돌의 합) − (상대 돌의 합)이에요.' },
      { title: '16', body: '어느 줄의 값이든 **정확히 16**이 되면 이겨요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '줄의 값이 16이 되면 그 판 승리. 줄의 길이는 4개 이하든 6개 이상이든 상관없어요.',
      '**두 판을 먼저** 이긴 팀이 살아남아요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '16을 넘는 값은 인정하지 않아요. 정확히 16이어야 해요.',
      '선공의 첫 수는 **3 이하의 돌**만 둘 수 있어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '합차 오목은 "다섯 개를 잇는" 오목을 **"값을 맞추는"** 게임으로 바꿨어요. 상대 돌이 줄을 끊지 못하고 값만 깎기 때문에, 수비는 막기가 아니라 빼기예요.' },
    { type: 'cards', items: [
      { title: '16까지의 거리', body: '내 돌만으로 16을 만들려면 5+5+5+1, 4+4+4+4처럼 최소 네 개가 필요해요. 상대 돌이 섞이면 그만큼 더 놓아야 하니, 줄마다 "16까지 남은 값"과 "남은 내 돌"을 함께 따져야 해요.' },
      { title: '큰 돌은 아껴야', body: '5는 네 개뿐이에요. 일찍 다 쓰면 마지막에 남은 값을 정확히 채울 수단이 없어요. 반대로 상대의 줄에 5를 끼워 넣으면 그 줄을 크게 깎는 강한 수비가 돼요.' },
      { title: '두 줄 동시 위협', body: '한 수가 두 줄에 동시에 속하면, 한 줄은 16에, 다른 줄은 15에 걸치게 만들 수 있어요. 오목의 쌍삼처럼 상대가 두 줄을 한 번에 막을 수 없게 만드는 것이 결정타예요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '넘버 틱택토 (Numerical Tic-Tac-Toe)', players: '2명', alike: '숫자 말을 놓아 한 줄의 합을 정해진 값으로 만드는 게임이에요.', differs: '3×3 판에서 합이 15인 줄을 만들고, 상대 숫자를 빼지 않아요.' },
    { name: '포인트 오목 (PUZZLTHINK)', players: '2명', alike: '오목 판에 숫자(점수)를 더한 변형이에요.', differs: '점수로 돌을 경매해 가져가고, 승리는 보통의 오목처럼 다섯 줄이에요.' },
  ],
  note: '줄을 "이어진 돌 전체"로만 보는지, 그 일부 구간도 줄로 인정하는지는 확인하지 못했어요.',
}, {
  meta: {
    title: 'Sum-Difference Omok rules — University War 2, round 2 death match',
    description: 'The rules of Sum-Difference Omok (합차 오목) from University War season 2: twenty stones numbered 1–5, a line wins when your sum minus the opponent’s is exactly 16, any length, the first move limited to 3 or less, best of three.',
    keywords: ['Sum Difference Omok', 'University War 2 death match', 'number gomoku', '대학전쟁2 합차 오목'],
  },
  title: 'Sum-Difference Omok — University War 2, round 2 death match',
  name: 'Sum-Difference Omok (합차 오목)',
  lead: 'Every stone carries a number from 1 to 5. A line wins when your stones minus the opponent’s stones in it add up to exactly 16 — it need not be five long.',
  summary: 'Place numbered stones so a line’s (your sum − their sum) is exactly 16; best of three.',
  setup: [
    { type: 'list', items: [
      '**Players**: 1:1, one player per team each game.',
      '**Stones**: four each of 1, 2, 3, 4 and 5 per player, twenty in all.',
      '**Board**: a go-style grid; the fan wiki’s game records use 9×9 coordinates.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Place', body: 'Take turns placing one numbered stone.' },
      { title: 'Score a line', body: 'Stones joined across, down or diagonally form a line; opposing stones do not break it, and its value is your sum minus theirs.' },
      { title: 'Sixteen', body: 'Any line worth **exactly 16** wins.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'A line of value 16 wins the game, whatever its length (four or fewer, six or more).',
      '**Two wins** keep the team alive.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Values above 16 do not count; it must be exact.',
      'The first player’s first stone must be **3 or less**.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Sum-Difference Omok turns "connect five" into **"hit a value"**. Opposing stones cannot cut a line, only reduce it, so defence is subtraction, not blocking.' },
    { type: 'cards', items: [
      { title: 'Distance to 16', body: 'Your stones alone need at least four to reach 16 (5+5+5+1, 4+4+4+4). Every enemy stone in the line demands more, so track both "value still needed" and "stones left" per line.' },
      { title: 'Save the fives', body: 'There are only four 5s; spending them early leaves nothing to land exactly. Dropped into an enemy line, a 5 is a heavy defensive cut.' },
      { title: 'Double threats', body: 'A stone on two lines can set one at 16 and another at 15; like a double three in gomoku, the opponent cannot answer both.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Numerical Tic-Tac-Toe', players: '2', alike: 'Place numbers so a line sums to a fixed value.', differs: 'A 3×3 board aiming for 15, with no subtraction of the opponent’s numbers.' },
    { name: 'Point Gomoku (PUZZLTHINK)', players: '2', alike: 'A gomoku variant with numbers (points) added.', differs: 'Stones are won by bidding; the goal is still five in a row.' },
  ],
  note: 'Whether only a whole run of joined stones counts as a line, or any segment of it, could not be confirmed.',
});
