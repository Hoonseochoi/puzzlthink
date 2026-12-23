// 대학전쟁 season 1, rounds 3–4: 생년월일, 블라인드 오목, 침묵 인간 체스, 매치 & 믹스, 주사위의 흔적, 릴레이 매치,
// 나를 찾아줘, 회전! 가위바위보.
import { eps, round, uwGame } from './shared';

const S = 1 as const;

export const birthdays = uwGame({ season: S, slug: 'birthdays', kind: 'selection', when: round(3), episode: eps(5), page: 3, related: ['blindGomoku', 'missingStudy', 'hiddenWord'] }, {
  meta: {
    title: '생년월일 규칙 — 대학전쟁 시즌1 3회전 에이스 선발전, 10명의 생일 2분 암기',
    description: '대학전쟁 시즌1 3회전 에이스 선발전 생년월일의 규칙을 정리했어요. 열 사람의 생년월일을 2분 동안 외운 뒤 맞히는 방식, 5분 안에 에이스를 못 낸 팀이 받는 불이익, 그리고 숫자 암기를 돕는 방법까지.',
    keywords: ['생년월일', '대학전쟁 생년월일', '대학전쟁 에이스 선발전', '대학전쟁 3회전', '암기 게임'],
  },
  title: '생년월일 — 대학전쟁 시즌1 3회전 에이스 선발전',
  name: '생년월일',
  lead: '열 사람의 얼굴과 생년월일이 2분 동안만 보여요. 화면이 꺼진 뒤, 각 사람의 생년월일을 정확히 맞혀야 해요.',
  summary: '열 사람의 생년월일을 2분 동안 외워 맞히는 암기 선발전.',
  setup: [
    { type: 'list', items: [
      '**인원**: 남은 학교의 모든 참가자가 각자 풀어요.',
      '**자료**: 화면에 나오는 열 명의 인물과 각자의 생년월일.',
      '**암기 시간**: 2분.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '암기 (2분)', body: '열 명의 생년월일을 외워요.' },
      { title: '답하기', body: '인물이 제시되면 그 사람의 생년월일을 맞혀요.' },
      { title: '선발', body: '학교마다 가장 먼저 정답을 낸 사람이 에이스가 돼요.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['학교마다 **가장 먼저 다 맞힌 사람**이 에이스예요. 전체 1등이 에이스 매치 상대를 지목해요.'] },
  ],
  exceptions: [
    { type: 'list', items: ['제한 시간 5분 안에 에이스를 뽑지 못한 학교는 **에이스 매치 상대로 지목될 수 없어요.** 베네핏을 다툴 기회 자체를 잃는 셈이에요.'] },
  ],
  analysis: [
    { type: 'p', text: '생년월일은 열 개의 여섯 자리(또는 여덟 자리) 숫자를 **사람과 짝지어** 외우는 게임이에요. 숫자만 외우는 것보다 "누구의 숫자인지"까지 붙잡는 것이 어려워요.' },
    { type: 'cards', items: [
      { title: '연도는 묶음으로', body: '연도는 사람마다 크게 다르지 않을 수 있어요. 같은 연대끼리 묶고, 차이 나는 끝자리만 외우면 기억할 양이 줄어요.' },
      { title: '숫자를 이미지로', body: '월과 일을 계절이나 기념일과 연결하면(3월 1일, 12월 25일처럼) 숫자가 이야기로 바뀌어 오래 남아요. 기억술 대회에서 쓰는 숫자-그림 변환이 같은 원리예요.' },
      { title: '얼굴과 연결', body: '인물의 생김새 한 가지를 숫자의 이미지와 엮어 두면, 얼굴이 다시 나올 때 숫자가 함께 떠올라요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '기억술 대회의 이름·얼굴 종목', players: '1명 이상', alike: '정해진 시간 동안 얼굴과 정보를 짝지어 외운 뒤 맞혀요.', differs: '대회는 이름을 외우고, 여기서는 생년월일 숫자를 외워요.' },
    { name: '메모리 (Concentration)', players: '1명 이상', alike: '잠깐 본 정보를 기억해 짝을 맞혀요.', differs: '카드를 하나씩 뒤집어 보며 진행하고, 한꺼번에 외우지 않아요.' },
  ],
  note: '답을 고르는 방식(직접 입력인지 보기 선택인지)은 확인하지 못했어요.',
}, {
  meta: {
    title: 'Birthdays rules — University War season 1, round 3 ace selection',
    description: 'The rules of Birthdays (생년월일) from University War season 1: memorise ten people’s dates of birth in two minutes, then name them; teams with no ace after five minutes cannot be picked for the ace match.',
    keywords: ['Birthdays memory game', 'University War ace selection', 'memory game', '대학전쟁 생년월일'],
  },
  title: 'Birthdays — University War season 1, round 3 ace selection',
  name: 'Birthdays (생년월일)',
  lead: 'Ten people and their dates of birth are shown for two minutes. Once the screen goes dark, name each person’s birthday exactly.',
  summary: 'Memorise ten people’s dates of birth in two minutes and recall them.',
  setup: [
    { type: 'list', items: [
      '**Players**: every remaining player, alone.',
      '**Material**: ten people on screen with their dates of birth.',
      '**Study time**: two minutes.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Memorise (2 min)', body: 'Learn the ten dates of birth.' },
      { title: 'Answer', body: 'Given a person, give their date of birth.' },
      { title: 'Selection', body: 'The first correct player from each university becomes its ace.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['**The first from each university to get everything right** is its ace; the fastest overall picks the ace-match opponent.'] },
  ],
  exceptions: [
    { type: 'list', items: ['A university with no ace within five minutes **cannot be chosen as the ace-match opponent**, losing its shot at the benefit.'] },
  ],
  analysis: [
    { type: 'p', text: 'Birthdays means memorising ten six- or eight-digit numbers **tied to people**. Holding the numbers is easier than holding whose they are.' },
    { type: 'cards', items: [
      { title: 'Group the years', body: 'Years may not vary much; group by decade and remember only the differing digits.' },
      { title: 'Turn digits into images', body: 'Linking months and days to seasons or holidays (1 March, 25 December) makes numbers into a story. Memory athletes’ number-to-picture systems use the same idea.' },
      { title: 'Hook to the face', body: 'Tie one feature of each face to the image of its number, so the face brings the number back.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Names and Faces (memory sports)', players: '1+', alike: 'Pair faces with information in fixed time, then recall.', differs: 'The event uses names; here it is dates.' },
    { name: 'Memory (Concentration)', players: '1+', alike: 'Recall briefly seen information to make matches.', differs: 'Cards are turned one at a time rather than studied all at once.' },
  ],
  note: 'How answers were given (typed or multiple choice) could not be confirmed.',
});

export const blindGomoku = uwGame({ season: S, slug: 'blind-gomoku', kind: 'ace', when: round(3), episode: eps(5), page: 3, related: ['pointOmok', 'flipOmok', 'fourThree'] }, {
  meta: {
    title: '블라인드 오목 규칙 — 대학전쟁 시즌1 3회전 에이스 매치, 판을 보지 않고 좌표로 두는 오목',
    description: '대학전쟁 시즌1 3회전 에이스 매치 블라인드 오목의 규칙을 정리했어요. 판을 보지 않고 좌표만 불러 두는 방식, 2분 제한, 3-3 금지와 한 번뿐인 재착수, 3판 2선승과 선공 규칙, 그리고 PUZZLTHINK 블라인드 오목과의 차이까지.',
    keywords: ['블라인드 오목', '대학전쟁 블라인드 오목', '대학전쟁 에이스 매치', '대학전쟁 3회전', '눈 감고 오목'],
  },
  title: '블라인드 오목 — 대학전쟁 시즌1 3회전 에이스 매치',
  name: '블라인드 오목',
  lead: '오목판을 보지 않고, 좌표만 불러서 두는 오목이에요. 지금까지 놓인 돌은 모두 머릿속에만 있어요.',
  summary: '판을 보지 않고 좌표만 번갈아 불러 두는 1:1 오목. 3-3 금지, 3판 2선승.',
  setup: [
    { type: 'list', items: [
      '**인원**: 1:1. 선발전 1등이 상대 에이스를 지목해요.',
      '**판**: 두 사람 모두 오목판의 현황을 볼 수 없어요.',
      '**제한 시간**: 한 수에 2분.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '선공', body: '1라운드는 선발전 1위가 선후를 고르고, 2·3라운드는 직전 라운드에서 진 사람이 선공이에요.' },
      { title: '좌표 부르기', body: '번갈아 가며 돌을 둘 좌표를 말해요.' },
      { title: '착수 판정', body: '이미 돌이 있는 곳이나 3-3이 되는 자리에는 둘 수 없어요.' },
      { title: '오목 완성', body: '자기 돌 다섯 개를 한 줄로 먼저 만든 사람이 그 라운드를 이겨요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '3라운드 중 **2라운드를 먼저** 이기면 에이스 매치 승리예요.',
      '시즌1 3회전의 베네핏은 메인 매치(침묵 인간 체스)의 **선후공 결정권**이었어요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '둘 수 없는 자리를 불렀을 때 다시 두는 재착수는 **한 번만** 허용돼요.',
      '3-3은 금지예요. 흑백 모두에 적용되는지는 정리 자료에 따로 적혀 있지 않아요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '보이지 않는 판의 오목은 **오목 실력과 작업 기억의 곱**이에요. 이미 둔 자리를 다시 부르거나, 상대의 3을 잊으면 그 자체로 패배에 가까워요.' },
    { type: 'cards', items: [
      { title: '판을 작게 쓰기', body: '돌이 흩어져 있으면 외울 좌표가 늘어요. 한 구역에 모여 싸우면 돌의 상대 위치로 기억할 수 있어 훨씬 쉬워요. 공격하는 쪽은 판을 좁게, 수비하는 쪽은 멀리 끌어내려는 동기가 생겨요.' },
      { title: '재착수 한 번의 무게', body: '둘 수 없는 자리를 부르는 실수는 한 번까지만 봐줘요. 두 번째부터는 대가가 크니, 애매하면 확실히 비어 있는 자리를 고르는 보수적인 선택이 나을 때가 있어요.' },
      { title: '3-3 금지의 활용', body: '3-3이 되는 자리를 상대가 부르면 무효예요. 상대가 그 자리를 노리는 상황을 만들면, 상대는 금수인지 스스로 계산해야 하는 부담을 져요.' },
    ], columns: 1 },
  ],
  siteDiff: [
    { type: 'list', items: [
      'PUZZLTHINK 블라인드 오목은 데블스 플랜 시즌1의 방식을 따라요. **판과 돌은 보이고**, 돌 윗면이 여러 색으로 칠해져 있어 **누구의 돌인지**를 기억해야 해요. 대학전쟁처럼 판 전체를 가리는 방식은 아니에요.',
      '사이트 버전은 **15×15판, 자유 고모쿠**(3-3 금지 없음, 장목도 승리)예요. 대학전쟁 방송은 3-3을 금지했어요.',
      '재착수 규칙과 3판 2선승은 없고, 한 판으로 끝나요. 혼자 할 때 AI의 기억력은 난이도마다 달라요.',
      '방송의 판 크기는 정리 자료에서 확인하지 못했어요.',
    ] },
  ],
  similar: [
    { name: '블라인드 체스 (Blindfold chess)', players: '2명', alike: '판을 보지 않고 좌표만 말해 두는 대국이에요.', differs: '체스는 말의 종류가 많고 움직이므로 기억할 것이 훨씬 많아요.' },
    { name: '오목 (렌주)', players: '2명', alike: '다섯 개를 한 줄로 먼저 놓는 같은 게임이에요.', differs: '판이 보이므로 기억 부담이 없어요. 렌주 규칙은 흑에게만 금수를 둬요.' },
  ],
}, {
  meta: {
    title: 'Blind Gomoku rules — University War season 1, round 3 ace match',
    description: 'The rules of Blind Gomoku (블라인드 오목) from University War season 1: gomoku played by calling coordinates without seeing the board, two minutes per move, no 3-3, one retry, best of three, and how the PUZZLTHINK Blind Gomoku differs.',
    keywords: ['Blind Gomoku', 'University War ace match', 'blindfold gomoku', '대학전쟁 블라인드 오목'],
  },
  title: 'Blind Gomoku — University War season 1, round 3 ace match',
  name: 'Blind Gomoku (블라인드 오목)',
  lead: 'Gomoku without looking at the board: players only call coordinates, and every stone lives in their heads.',
  summary: 'Gomoku by calling coordinates on an unseen board; no 3-3, best of three.',
  setup: [
    { type: 'list', items: [
      '**Players**: 1:1; the selection winner picks the opposing ace.',
      '**Board**: hidden from both players.',
      '**Time**: two minutes per move.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'First move', body: 'In game 1 the selection winner chooses the order; in games 2 and 3 the loser of the previous game moves first.' },
      { title: 'Call', body: 'Players alternately say the coordinate of their next stone.' },
      { title: 'Legality', body: 'Occupied points and points that make a 3-3 are not allowed.' },
      { title: 'Five', body: 'The first to make five in a row wins the game.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**Two games out of three** win the ace match.',
      'In this round the benefit was **choosing the order** in the main match (Silent Human Chess).',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Calling an illegal point may be corrected **only once**.',
      'The 3-3 is forbidden; whether for both colours is not stated separately.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Gomoku on an unseen board is **skill multiplied by working memory**: calling an occupied point or forgetting an open three is close to losing.' },
    { type: 'cards', items: [
      { title: 'Keep it compact', body: 'Scattered stones mean more coordinates to remember; a fight in one area can be remembered as shapes. The attacker wants a small board, the defender a sprawling one.' },
      { title: 'One retry', body: 'An illegal call is forgiven once. After that, when unsure, a clearly empty point can be wiser than a sharp move.' },
      { title: 'Using the 3-3 ban', body: 'A 3-3 call is void, so steering the opponent toward such points makes them check legality themselves.' },
    ], columns: 1 },
  ],
  siteDiff: [
    { type: 'list', items: [
      'PUZZLTHINK’s Blind Gomoku follows The Devil’s Plan season 1: **the board and stones are visible**, but stones are painted in many colours, so you must remember **whose** each is. The whole board is not hidden as on University War.',
      'The site plays **15×15 free-style gomoku** (no 3-3 ban, overlines win); the broadcast banned the 3-3.',
      'There is no retry rule or best of three; one game decides it. Solo, the AI’s memory depends on the level.',
      'The broadcast board size could not be confirmed.',
    ] },
  ],
  similar: [
    { name: 'Blindfold chess', players: '2', alike: 'Play without seeing the board, by calling coordinates.', differs: 'Many moving piece types make it far heavier to remember.' },
    { name: 'Gomoku (Renju)', players: '2', alike: 'The same five-in-a-row game.', differs: 'The board is visible; Renju forbids moves for black only.' },
  ],
}, { id: 'blindGomoku', name: { ko: '블라인드 오목', en: 'Blind Gomoku' }, file: 'src/lib/blindGomoku.ts' });

export const silentHumanChess = uwGame({ season: S, slug: 'silent-human-chess', kind: 'main', when: round(3), episode: eps(5, 6), page: 3, related: ['janggi', 'laserJanggi', 'cardJanggi'] }, {
  meta: {
    title: '침묵 인간 체스 규칙 — 대학전쟁 시즌1 3회전 메인 매치, 사람이 말이 되는 연합 체스',
    description: '대학전쟁 시즌1 3회전 메인 매치 침묵 인간 체스의 규칙을 정리했어요. 두 학교씩 짠 연합, 룩·비숍·킹 다섯 말과 교체 선수 셋, 정해진 순번대로 1분 안에 한 칸, 말없이 두기, 킹의 점프와 작전 회의, 두 가지 승리 조건까지.',
    keywords: ['침묵 인간 체스', '대학전쟁 인간 체스', '대학전쟁 메인 매치', '대학전쟁 3회전', '인간 체스'],
  },
  title: '침묵 인간 체스 — 대학전쟁 시즌1 3회전 메인 매치',
  name: '침묵 인간 체스',
  lead: '참가자가 직접 체스 말이 되어 판 위에 서요. 판 위에서는 한마디도 할 수 없고, 정해진 차례에 자기 판단으로만 한 칸씩 움직여요.',
  summary: '두 학교 연합이 사람 말로 맞붙는 체스. 판 위에서는 말을 할 수 없어요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 남은 네 학교가 두 학교씩 연합을 이뤄 맞붙어요. 연합은 참가자들이 게임 전에 스스로 정해요.',
      '**역할**: 연합마다 선발 다섯 명이 **룩 2, 비숍 2, 킹 1**을 맡고, 나머지 세 명은 교체 선수예요.',
      '**순번**: 말마다 1–5번이 붙고, 자기 번호 차례에만 움직여요. 순번은 한 번 정하면 못 바꿔요.',
    ] },
    { type: 'table', head: ['말', '움직임'], rows: [
      ['룩', '상하좌우로 한 칸'],
      ['비숍', '대각선으로 한 칸'],
      ['킹', '모든 방향으로 한 칸. 우리 편이든 상대든 말 하나를 뛰어넘을 수 있어요'],
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '배치', body: '선발 다섯 명이 자기 진영에 서요.' },
      { title: '차례', body: '양 연합이 미리 정한 순번대로 번갈아, 1분 안에 말 하나가 움직여요.' },
      { title: '잡기', body: '상대 말이 있는 칸으로 가면 그 말을 잡아요.' },
      { title: '교체', body: '잡힌 말의 역할은 교체 선수가 이어받아요. 잡힌 뒤 그 번호의 차례가 다시 왔을 때, 자기 진영 맨 끝 줄로만 들어올 수 있어요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**상대 킹을 잡거나**, **내 킹이 상대 진영에서 두 턴을 버티면** 이겨요.',
      '이긴 연합의 두 학교는 다음 회전으로 가고, 진 연합의 두 학교가 데스 매치를 해요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '판 위에서 말을 하면 경고를 받고, **경고 2회**면 그 말은 판에서 빠져요.',
      '각 팀의 킹은 게임 중 아무 때나 **한 번** 작전 회의를 요청할 수 있어요.',
      '교체 선수까지 모두 잡혀 그 번호에 말이 없으면, 차례는 상대의 다음 번호로 넘어가요.',
      '에이스 매치 승리 팀은 베네핏으로 **선후공을 정했어요.**',
    ] },
  ],
  analysis: [
    { type: 'p', text: '침묵 인간 체스는 **말할 수 없는 팀이 하나의 수를 두는** 협력 게임이에요. 각자 자기 차례에만, 자기 판단으로 움직이니 계획은 게임 전 회의와 단 한 번의 작전 회의에 모두 담겨야 해요.' },
    { type: 'cards', items: [
      { title: '순번이 곧 전략', body: '말마다 차례가 고정되어 있어, 같은 말을 두 번 연속 움직일 수 없어요. 킹을 몇 번에 두느냐에 따라 킹이 상대 진영에 들어가는 속도와 위기 때 도망칠 수 있는 타이밍이 달라져요.' },
      { title: '두 번째 승리 조건', body: '킹이 상대 진영에서 두 턴을 버티면 이기므로, 킹은 지켜야 할 말이면서 가장 강한 공격수예요. 말 하나를 뛰어넘는 능력은 이 돌파를 위한 장치예요.' },
      { title: '침묵 속의 신호', body: '말을 하면 경고를 받으니, 팀원은 상대의 움직임과 우리 편의 위치만 보고 의도를 읽어야 해요. 미리 "이런 상황에서는 이렇게"를 약속해 둔 팀이 유리해요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '체스', players: '2명', alike: '룩·비숍·킹의 움직임과 킹을 잡는 목표를 빌려 왔어요.', differs: '말이 한 칸씩만 움직이고, 한 사람이 모든 말을 지휘하지 않아요.' },
    { name: '하나비 (Hanabi)', players: '2–5명', alike: '말할 수 있는 정보가 엄격히 제한된 채 팀이 한 목표를 향해 협력해요.', differs: '하나비는 카드 게임이고 상대 팀이 없어요.' },
  ],
  note: '판의 크기와 진영의 범위는 확인하지 못했어요.',
}, {
  meta: {
    title: 'Silent Human Chess rules — University War season 1, round 3 main match',
    description: 'The rules of Silent Human Chess (침묵 인간 체스) from University War season 1: alliances of two universities, two rooks, two bishops and a king played by people, three substitutes, fixed move order, one minute per move, no talking, the king’s jump and two ways to win.',
    keywords: ['Silent Human Chess', 'University War main match', 'human chess', '대학전쟁 침묵 인간 체스'],
  },
  title: 'Silent Human Chess — University War season 1, round 3 main match',
  name: 'Silent Human Chess (침묵 인간 체스)',
  lead: 'Players stand on the board as chess pieces. On the board nobody may speak; each moves one square, in a fixed order, on their own judgement.',
  summary: 'Two-university alliances play chess with people as pieces, in silence.',
  setup: [
    { type: 'list', items: [
      '**Players**: the four remaining universities form two alliances of two, chosen by the players before the game.',
      '**Roles**: five starters per alliance play **two rooks, two bishops and a king**; the other three are substitutes.',
      '**Order**: pieces are numbered 1–5 and move only on their number. The order cannot be changed.',
    ] },
    { type: 'table', head: ['Piece', 'Move'], rows: [
      ['Rook', 'One square orthogonally'],
      ['Bishop', 'One square diagonally'],
      ['King', 'One square any way; may jump over one piece of either side'],
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Set up', body: 'The five starters stand in their own camp.' },
      { title: 'Turns', body: 'Alliances alternate, one piece moving per turn in the agreed order, within one minute.' },
      { title: 'Capture', body: 'Moving onto an enemy piece captures it.' },
      { title: 'Substitution', body: 'A substitute takes over a captured role, entering on the back row of their own camp when that number’s turn next comes.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**Capture the enemy king**, or **keep your king in the enemy camp for two turns**.',
      'Both universities of the winning alliance go through; the losing pair plays the death match.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Speaking on the board earns a warning; **two warnings** remove that piece.',
      'Each king may call **one** team meeting at any time.',
      'If a number has no pieces left at all, its turn passes to the opponent’s next number.',
      'The ace-match winner’s benefit was **choosing who moves first**.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Silent Human Chess is **a team that cannot talk making one game’s moves**. Everyone moves only on their turn and judgement, so the plan must live in the pre-game meeting and the single timeout.' },
    { type: 'cards', items: [
      { title: 'The order is the strategy', body: 'Fixed numbers mean no piece moves twice in a row. Where the king sits in the order decides how fast it can invade and when it can escape.' },
      { title: 'The second win condition', body: 'A king surviving two turns in the enemy camp wins, so the king is both the piece to protect and the strongest attacker; its jump exists to break through.' },
      { title: 'Signals in silence', body: 'Talking is penalised, so teammates read intentions from positions alone. Teams that agreed "in this situation, do this" beforehand have the edge.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Chess', players: '2', alike: 'Borrows the rook, bishop and king and the goal of taking the king.', differs: 'Pieces move one square, and no single player commands them all.' },
    { name: 'Hanabi', players: '2–5', alike: 'A team cooperates while what it may say is tightly limited.', differs: 'A card game with no opposing team.' },
  ],
  note: 'The board size and the extent of each camp could not be confirmed.',
});

export const matchAndMix = uwGame({ season: S, slug: 'match-and-mix', kind: 'death', when: round(3), episode: eps(6), page: 3, related: ['magicswap', 'blindGomoku', 'missingStudy'] }, {
  meta: {
    title: '매치 & 믹스 규칙 — 대학전쟁 시즌1 3회전 데스 매치, 움직이는 타일 위 짝 맞추기',
    description: '대학전쟁 시즌1 3회전 데스 매치 매치 & 믹스의 규칙을 정리했어요. 3×3 칸의 타일 8장과 숫자 칩 20쌍, 10초 안에 칩 두 개 뒤집기, 차례마다 반드시 미는 타일, 11점 선승 3라운드와 3라운드의 히든 룰까지.',
    keywords: ['매치 앤 믹스', '매치 & 믹스', '대학전쟁 매치 앤 믹스', '대학전쟁 데스 매치', '대학전쟁 3회전'],
  },
  title: '매치 & 믹스 — 대학전쟁 시즌1 3회전 데스 매치',
  name: '매치 & 믹스',
  lead: '같은 숫자 칩 두 개를 찾는 짝 맞추기인데, 칩이 올려진 타일이 차례마다 미끄러져 움직여요. 외운 위치가 계속 바뀌어요.',
  summary: '슬라이딩 타일 위의 숫자 칩 20쌍으로 하는 짝 맞추기. 차례가 끝날 때마다 타일 하나를 반드시 밀어요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 데스 매치 두 팀. 1·2라운드는 2:2, 3라운드는 1:1이에요.',
      '**판**: 3×3 칸에 타일 8장(한 칸은 비어 있어요).',
      '**칩**: 1–20 숫자 칩 스무 쌍, 모두 40개가 타일 위에 뒤집혀 있어요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '암기', body: '시작 전, 첫 번째 타일부터 차례로 타일마다 10초씩 칩이 공개돼요.' },
      { title: '두 개 뒤집기', body: '자기 차례에 10초 안에 칩 두 개를 뒤집어요. 같은 숫자면 1점을 얻고 한 번 더 뒤집어요.' },
      { title: '넘김', body: '숫자가 다르거나 시간을 넘기면 상대 차례예요.' },
      { title: '타일 밀기', body: '차례가 끝나면 타일 하나를 빈칸으로 반드시 밀어야 해요. 바로 직전 위치로 되돌리는 이동은 금지예요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**11점을 먼저** 얻으면 라운드 승리. 3라운드 중 두 라운드를 먼저 이긴 팀이 살아남아요.',
      '1라운드에 나온 사람은 2라운드에 연속으로 나올 수 없어요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '1라운드 선후는 주사위로, 그다음부터는 직전 라운드에서 진 팀이 골라요.',
      '**히든 룰**(3라운드 직전 공개): 3라운드에서는 짝을 맞혀도 추가 기회가 없어요. 맞히든 못 맞히든 타일을 밀고 바로 상대 차례가 돼요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '매치 & 믹스는 메모리 게임에 **슬라이딩 퍼즐**을 겹친 게임이에요. 칩의 위치를 "몇 번째 칸"으로 외우면 타일이 밀릴 때마다 무너지므로, "몇 번 타일의 어느 자리"로 외워야 해요.' },
    { type: 'cards', items: [
      { title: '타일 단위로 외우기', body: '칩은 타일과 함께 움직여요. 타일마다 이름을 붙이고, 그 위의 칩 배치를 한 묶음으로 외우면 판이 섞여도 정보가 살아남아요.' },
      { title: '내가 미는 타일', body: '차례마다 반드시 타일을 미니, 내가 잘 아는 타일은 제자리에 두고 상대가 헷갈릴 만한 타일을 움직이는 것이 수비가 돼요. 직전 이동을 되돌릴 수 없다는 규칙 때문에 미는 방향의 선택지는 많지 않아요.' },
      { title: '히든 룰이 바꾸는 것', body: '3라운드에서는 연속 득점이 사라져요. 한 번에 몰아치는 기억력보다 실수 없이 한 쌍씩 쌓는 정확도가 중요해져요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '메모리 (Concentration)', players: '1명 이상', alike: '뒤집힌 칩 중 같은 짝 두 개를 기억해 찾아요.', differs: '칩의 위치가 고정돼 있어요.' },
    { name: '15 퍼즐 (슬라이딩 퍼즐)', players: '1명', alike: '빈칸 하나로 타일을 밀어 움직여요.', differs: '혼자 순서대로 맞추는 퍼즐이고, 짝 맞추기가 없어요.' },
  ],
  note: '짝을 맞힌 칩을 판에서 빼는지는 확인하지 못했어요.',
}, {
  meta: {
    title: 'Match & Mix rules — University War season 1, round 3 death match',
    description: 'The rules of Match & Mix (매치 & 믹스) from University War season 1: eight sliding tiles on a 3×3 grid carrying twenty pairs of number chips, two flips in ten seconds, a compulsory tile slide every turn, first to 11, and the hidden rule of the last game.',
    keywords: ['Match and Mix', 'University War death match', 'memory sliding puzzle', '대학전쟁 매치 앤 믹스'],
  },
  title: 'Match & Mix — University War season 1, round 3 death match',
  name: 'Match & Mix (매치 & 믹스)',
  lead: 'A pairs game in which the tiles carrying the chips slide around every turn, so memorised positions keep moving.',
  summary: 'Find pairs among twenty pairs of chips on sliding tiles; every turn ends with a compulsory slide.',
  setup: [
    { type: 'list', items: [
      '**Players**: the two death-match teams; 2:2 in games 1 and 2, 1:1 in game 3.',
      '**Board**: eight tiles on a 3×3 grid, one space empty.',
      '**Chips**: twenty pairs numbered 1–20, forty chips face down on the tiles.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Study', body: 'Before play, the chips on each tile are shown for ten seconds, tile by tile.' },
      { title: 'Flip two', body: 'On your turn flip two chips within ten seconds; a pair scores 1 and you flip again.' },
      { title: 'Pass', body: 'A mismatch or running out of time passes the turn.' },
      { title: 'Slide', body: 'Every turn ends with sliding one tile into the gap; undoing the previous slide is not allowed.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**First to 11** wins a game; two games out of three win the match.',
      'Game-1 players cannot play game 2 as well.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Game 1’s order is decided by a die; afterwards the previous game’s loser chooses.',
      '**Hidden rule** (revealed before game 3): a pair no longer earns another flip. Hit or miss, slide a tile and the turn passes.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Match & Mix overlays **a sliding puzzle** on a memory game. Remembering chips by grid square fails as soon as tiles move; remember them by tile and position on the tile.' },
    { type: 'cards', items: [
      { title: 'Memorise by tile', body: 'Chips travel with their tile. Name each tile and learn its chips as a unit so the information survives the shuffle.' },
      { title: 'The slide as defence', body: 'You must slide every turn: keep the tiles you know in place and move the ones the opponent is unsure of. With no immediate undo, the options are few.' },
      { title: 'The hidden rule', body: 'Game 3 removes streaks, so steady accuracy, one pair at a time, beats bursts of memory.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Memory (Concentration)', players: '1+', alike: 'Remember face-down chips and find pairs.', differs: 'Positions never change.' },
    { name: '15 puzzle', players: '1', alike: 'Tiles slide into one empty space.', differs: 'A solo ordering puzzle with no pairs.' },
  ],
  note: 'Whether matched chips leave the board could not be confirmed.',
});

export const traceOfDice = uwGame({ season: S, slug: 'trace-of-dice', kind: 'selection', when: round(4), episode: eps(6), page: 4, related: ['nemoCount', 'blockstack', 'equationSignal'] }, {
  meta: {
    title: '주사위의 흔적 규칙 — 대학전쟁 시즌1 4회전 에이스 선발전, 바닥에 찍힌 눈의 합',
    description: '대학전쟁 시즌1 4회전 에이스 선발전 주사위의 흔적의 규칙을 정리했어요. 주사위가 굴러간 바닥에 찍힌 눈의 합을 맞히는 방식, 정답자 모두가 나오는 이번 선발전의 차이, 주사위 굴리기를 머릿속으로 따라가는 요령까지.',
    keywords: ['주사위의 흔적', '대학전쟁 주사위의 흔적', '대학전쟁 에이스 선발전', '대학전쟁 4회전', '주사위 공간지각'],
  },
  title: '주사위의 흔적 — 대학전쟁 시즌1 4회전 에이스 선발전',
  name: '주사위의 흔적',
  lead: '주사위가 판 위를 굴러가며 지날 때마다 바닥에 닿은 면의 눈이 찍혀요. 찍힌 눈을 모두 더한 값을 맞혀요.',
  summary: '굴러간 주사위가 바닥에 남긴 눈의 합을 계산하는 공간 지각 선발전.',
  setup: [
    { type: 'list', items: [
      '**인원**: 남은 학교의 모든 참가자가 각자 풀어요.',
      '**문제**: 주사위의 처음 모습과 굴러가는 경로.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '문제 보기', body: '주사위가 어떤 경로로 굴러가는지 제시돼요.' },
      { title: '계산', body: '한 칸 구를 때마다 바닥에 닿는 면을 따라가며 그 눈을 모두 더해요.' },
      { title: '정답', body: '합을 맞힌 사람은 메인 홀로 나가요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '이번 선발전은 학교당 한 명이 아니라 **정답을 맞힌 사람 모두**가 메인 홀로 나와요. 이어지는 에이스 매치가 전원이 참여하는 릴레이 매치이기 때문이에요.',
      '가장 먼저 맞힌 사람이 릴레이 매치의 첫 상대를 지목해요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['정리 자료에 남은 규칙은 위가 전부예요.'] },
  ],
  analysis: [
    { type: 'p', text: '주사위의 흔적은 **주사위 회전을 머릿속에서 시뮬레이션**하는 문제예요. 마주 보는 면의 합이 7이라는 성질 하나로 계산이 크게 줄어요.' },
    { type: 'cards', items: [
      { title: '두 면만 추적', body: '주사위의 방향은 윗면과 앞면 두 개만 알면 정해져요. 바닥은 7 − 윗면이므로, 구를 때마다 윗면과 앞면만 갱신하면 바닥의 눈을 바로 알 수 있어요.' },
      { title: '같은 방향 네 번은 제자리', body: '한 방향으로 네 번 구르면 원래 자세로 돌아와요. 직선 구간은 4로 나눈 나머지만 따지면 되고, 그 구간에서 바닥에 닿는 네 면의 합은 늘 14예요.' },
      { title: '손으로 굴려 보는 사람들', body: '손가락을 주사위처럼 쓰는 방법도 있지만, 경로가 길면 손이 꼬여요. 숫자로 추적하는 습관이 더 안정적이에요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '주사위 굴리기 퍼즐 (Rolling dice mazes)', players: '1명', alike: '판 위로 주사위를 굴려 면의 변화를 따라가는 퍼즐이에요.', differs: '보통 특정 면이 위로 오게 목적지에 도착하는 것이 목표예요.' },
    { name: '네모 세기 (PUZZLTHINK)', players: '1명', alike: '그림을 머릿속에서 분석해 정확한 수를 내는 공간 지각 문제예요.', differs: '움직임 없이 정지된 도형에서 사각형을 세요.' },
  ],
  note: '문제의 판 모양과 경로 길이는 확인하지 못했어요.',
}, {
  meta: {
    title: 'Trace of Dice rules — University War season 1, round 4 ace selection',
    description: 'The rules of Trace of Dice (주사위의 흔적) from University War season 1: add up the pips a rolling die leaves on the floor, why every correct player went through this time, and how to track a rolling die in your head.',
    keywords: ['Trace of Dice', 'University War ace selection', 'rolling die puzzle', '대학전쟁 주사위의 흔적'],
  },
  title: 'Trace of Dice — University War season 1, round 4 ace selection',
  name: 'Trace of Dice (주사위의 흔적)',
  lead: 'A die rolls across a board, stamping the pips of its bottom face at every step. Give the total of all the stamped pips.',
  summary: 'Sum the pips a rolling die leaves on the floor: a spatial selection game.',
  setup: [
    { type: 'list', items: [
      '**Players**: every remaining player, alone.',
      '**Problem**: the die’s starting position and its rolling path.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'See the path', body: 'The die’s route is shown.' },
      { title: 'Track', body: 'Follow the face that touches the floor at each roll and add the pips.' },
      { title: 'Answer', body: 'A correct total sends you to the main hall.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'This time **every correct player** goes to the main hall, not one per university, because the ace match that follows is a relay for everyone.',
      'The fastest picks the first opponent in the relay.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['These are all the rules on record.'] },
  ],
  analysis: [
    { type: 'p', text: 'Trace of Dice is **simulating a rolling die in your head**. One fact — opposite faces add to 7 — removes most of the work.' },
    { type: 'cards', items: [
      { title: 'Track two faces', body: 'A die’s orientation is fixed by its top and front faces. The bottom is 7 minus the top, so update top and front at each roll and the bottom follows.' },
      { title: 'Four rolls, same pose', body: 'Four rolls in one direction return the die to where it was, and the four bottoms always sum to 14; straight runs only need the remainder after dividing by four.' },
      { title: 'Hands get tangled', body: 'Using your hand as a die works, but long paths twist it; tracking numbers is steadier.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Rolling-die mazes', players: '1', alike: 'Roll a die across a grid and follow its faces.', differs: 'The goal is usually to arrive with a given face up.' },
    { name: 'Count the Rectangles (PUZZLTHINK)', players: '1', alike: 'Analyse a figure in your head to give an exact number.', differs: 'Counts rectangles in a still figure, with no movement.' },
  ],
  note: 'The board shape and path lengths could not be confirmed.',
});

export const relayMatch1 = uwGame({ season: S, slug: 'relay-match', kind: 'ace', when: round(4), episode: eps(6), page: 4, related: ['nemoCount', 'equationSignal', 'blockstack'] }, {
  meta: {
    title: '릴레이 매치 규칙 — 대학전쟁 시즌1 4회전 에이스 매치, 이긴 사람이 다음 상대를 고르는 연승전',
    description: '대학전쟁 시즌1 4회전 에이스 매치 릴레이 매치의 규칙을 정리했어요. 남은 전원이 참가하는 1:1 연승제, 라운드마다 바뀌는 변형 구구단·블록 개수 세기·빈칸 수열, 학교 합산 승점으로 정하는 베네핏까지.',
    keywords: ['릴레이 매치', '대학전쟁 릴레이 매치', '변형 구구단', '대학전쟁 에이스 매치', '대학전쟁 4회전'],
  },
  title: '릴레이 매치 — 대학전쟁 시즌1 4회전 에이스 매치',
  name: '릴레이 매치',
  lead: '이긴 사람이 계속 남아 다음 상대를 직접 고르는 1:1 연승전이에요. 라운드마다 문제의 종류가 바뀌어요.',
  summary: '이긴 사람이 다음 상대를 지목하는 1:1 연승전. 변형 구구단, 블록 세기, 빈칸 수열.',
  setup: [
    { type: 'list', items: [
      '**인원**: 남은 학교의 참가자 전원.',
      '**라운드**: 3라운드. 1·2라운드는 문제 4개, 3라운드는 3개가 나와요.',
    ] },
    { type: 'table', head: ['라운드', '문제'], rows: [
      ['1', '**변형 구구단**: A◈B = A×B + A + B를 계산해요. 예를 들어 3◈4 = 12 + 3 + 4 = 19.'],
      ['2', '**블록 개수 세기**: 그림 속에 쌓인 블록의 전체 개수를 맞혀요.'],
      ['3', '**꼬리에 꼬리를 무는 숫자**: 규칙대로 늘어선 숫자 칸의 빈칸 세 개를 모두 채우면 이겨요.'],
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '첫 대결', body: '선발전 1등이 첫 상대를 지목해요.' },
      { title: '1:1 문제', body: '두 사람이 같은 문제로 맞붙어요.' },
      { title: '연승', body: '이긴 사람이 남아 다음 상대를 지목하고, 대결을 이어 가요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '릴레이가 끝났을 때 **참가자들의 승점을 학교별로 더해** 가장 높은 학교가 메인 매치 베네핏을 받아요.',
      '시즌1 4회전의 베네핏은 "지정 확인권"이었어요. 메인 매치(나를 찾아줘)에서 한 사람을 골라 MBTI에 관한 예/아니오 질문을 할 수 있어요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['라운드마다 문제 유형이 바뀌므로, 한 유형에 강한 사람이 끝까지 남는다는 보장은 없어요.'] },
  ],
  analysis: [
    { type: 'p', text: '릴레이 매치는 **실력 경쟁과 대진 선택**이 함께 있는 게임이에요. 이긴 사람이 상대를 고르니, 누구를 언제 부르느냐가 학교의 승점을 좌우해요.' },
    { type: 'cards', items: [
      { title: '변형 구구단의 지름길', body: 'A×B + A + B = (A+1)(B+1) − 1이에요. 두 수에 1씩 더해 곱하고 1을 빼면 한 번의 곱셈으로 끝나요. 이 변형을 아는지가 1라운드의 속도를 가르는 핵심이에요.' },
      { title: '블록 세기는 층별로', body: '쌓인 블록은 층마다, 또는 바닥 칸마다 높이를 적어 더하면 보이지 않는 블록까지 빠뜨리지 않아요.' },
      { title: '상대 고르기', body: '연승을 이어 가려면 다음 유형에 약한 상대를 골라야 하고, 학교의 승점을 생각하면 승점 경쟁 중인 학교를 먼저 떨어뜨리는 것이 유리해요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '킹 오브 더 힐 방식 대전', players: '여러 명', alike: '이긴 사람이 남아 다음 도전자를 받는 연승제예요.', differs: '보통은 도전자가 순서대로 나오고, 이긴 사람이 상대를 고르지 않아요.' },
    { name: '네모 세기 (PUZZLTHINK)', players: '1명', alike: '그림 속 도형의 개수를 정확히 세는 문제예요.', differs: '블록이 아니라 평면의 사각형을 세요.' },
  ],
  note: '대결 한 번의 승패를 정하는 방식(먼저 맞히기인지)과 승점 계산은 확인하지 못했어요.',
}, {
  meta: {
    title: 'Relay Match rules — University War season 1, round 4 ace match',
    description: 'The rules of the Relay Match (릴레이 매치) from University War season 1: a one-on-one winner-stays relay for every remaining player, with modified times tables, block counting and sequence gaps, and a benefit for the university with the most wins.',
    keywords: ['Relay Match', 'University War ace match', 'winner stays on', '대학전쟁 릴레이 매치'],
  },
  title: 'Relay Match — University War season 1, round 4 ace match',
  name: 'Relay Match (릴레이 매치)',
  lead: 'A winner-stays relay of one-on-one duels where the winner picks the next opponent. The kind of problem changes each round.',
  summary: 'Winner stays and picks the next opponent: modified times tables, block counting, sequence gaps.',
  setup: [
    { type: 'list', items: [
      '**Players**: every remaining player.',
      '**Rounds**: three, with four problems in rounds 1 and 2 and three in round 3.',
    ] },
    { type: 'table', head: ['Round', 'Problems'], rows: [
      ['1', '**Modified times tables**: A◈B = A×B + A + B; for example 3◈4 = 12 + 3 + 4 = 19.'],
      ['2', '**Block counting**: count all the blocks in a stacked picture.'],
      ['3', '**Number chain**: fill all three blanks in a patterned row of numbers.'],
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'First duel', body: 'The selection winner picks the first opponent.' },
      { title: 'Head to head', body: 'Both answer the same problem.' },
      { title: 'Streak', body: 'The winner stays, picks the next opponent and carries on.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'At the end, **wins are added up by university**; the highest gets the main-match benefit.',
      'Here it was a "designated check": in the main match (Find Me), ask a yes/no question about one person’s MBTI.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['Problem types change each round, so a specialist is not guaranteed to stay on.'] },
  ],
  analysis: [
    { type: 'p', text: 'The Relay Match mixes **skill and matchmaking**: the winner chooses opponents, so who is called and when decides the university’s total.' },
    { type: 'cards', items: [
      { title: 'The times-table shortcut', body: 'A×B + A + B = (A+1)(B+1) − 1: add one to each, multiply, subtract one. Knowing this decides round 1.' },
      { title: 'Count blocks by column', body: 'Write the height of each floor square or each layer and add, so hidden blocks are not missed.' },
      { title: 'Choosing opponents', body: 'To keep a streak, pick someone weak at the next type; for the university total, knock out the rival school first.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'King-of-the-hill formats', players: 'Many', alike: 'The winner stays on to face the next challenger.', differs: 'Challengers usually come in order rather than being picked.' },
    { name: 'Count the Rectangles (PUZZLTHINK)', players: '1', alike: 'Count shapes in a figure exactly.', differs: 'Rectangles on a plane, not stacked blocks.' },
  ],
  note: 'How a single duel was decided (first correct answer or otherwise) and how wins were scored could not be confirmed.',
});

export const findMe = uwGame({ season: S, slug: 'find-me', kind: 'main', when: round(4), episode: eps(6, 7), page: 4, related: ['hiddenWordLiar', 'mysterySign', 'propositionGo'] }, {
  meta: {
    title: '나를 찾아줘 규칙 — 대학전쟁 시즌1 4회전 메인 매치, 일치하는 글자 수로 MBTI 추리',
    description: '대학전쟁 시즌1 4회전 메인 매치 나를 찾아줘의 규칙을 정리했어요. 모두 다른 MBTI 16유형, 두 사람이 카드를 함께 내면 공개되는 일치 글자 수, 10분씩 3라운드, 맞힐 때마다 1점과 동점 규칙, 지정 확인권 베네핏까지.',
    keywords: ['나를 찾아줘', '대학전쟁 나를 찾아줘', '대학전쟁 MBTI', '대학전쟁 메인 매치', '대학전쟁 4회전'],
  },
  title: '나를 찾아줘 — 대학전쟁 시즌1 4회전 메인 매치',
  name: '나를 찾아줘',
  lead: '모두가 서로 다른 MBTI 카드를 몰래 받아요. 두 사람이 카드를 함께 내면 몇 글자가 같은지만 모두에게 공개돼요. 그 숫자들로 다른 팀 사람들의 카드를 맞혀요.',
  summary: '서로 다른 MBTI 카드를 숨기고, 두 사람씩 비교한 일치 글자 수로 다른 팀의 카드를 추리하는 팀전.',
  setup: [
    { type: 'list', items: [
      '**인원**: 남은 세 학교, 학교당 4명.',
      '**카드**: 16가지 MBTI 중 하나씩을 무작위로 받아요. 모든 참가자의 유형이 서로 달라요. 다른 팀에게는 공개되지 않아요.',
      '**시간**: 10분씩 3라운드, 모두 30분.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '정보 공유 합의', body: '정보를 나누기로 합의한 두 사람이 진행자 앞 테이블에 자기 카드를 함께 올려요.' },
      { title: '공개', body: '두 카드에서 같은 자리의 알파벳이 몇 개 일치하는지가 메인룸 모니터에 모두에게 공개돼요.' },
      { title: '추리', body: '쌓이는 일치 개수로 다른 팀 참가자의 MBTI를 좁혀 가요.' },
      { title: '답안 제출', body: '3라운드 안에 다른 팀 참가자들의 MBTI를 적어 내요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '다른 팀 참가자의 MBTI를 **한 명 맞힐 때마다 1점**이에요.',
      '**1위 학교는 바로 결승**에 가고, 나머지 두 학교는 데스 매치를 해요.',
      '1위가 동점이면 답안을 **먼저 낸 팀**이 앞서요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['에이스 매치 승리 학교는 **지정 확인권**을 받았어요. 한 사람을 골라 그 사람의 MBTI에 대해 예/아니오 질문을 할 수 있어요.'] },
  ],
  analysis: [
    { type: 'p', text: '나를 찾아줘는 MBTI를 성격 검사가 아니라 **네 자리 이진 암호**로 쓰는 추리 게임이에요. E/I, S/N, T/F, J/P는 각각 두 가지 중 하나라서, 16유형은 0과 1로 된 네 자리 수와 같아요.' },
    { type: 'cards', items: [
      { title: '일치 개수 = 거리', body: '두 카드의 일치 개수가 k라면 다른 글자는 4 − k개예요. 내 유형을 알고 있으니, 나와 비교한 상대의 일치 개수는 "내 유형에서 몇 글자 떨어져 있나"를 알려 줘요. 4개 일치는 불가능하고(모두 다름), 0개 일치는 정반대 유형 하나로 바로 확정돼요.' },
      { title: '공개 정보의 양면', body: '결과는 모든 팀이 봐요. 내가 얻는 정보는 다른 팀도 얻고, 상대가 내 유형을 추리할 단서도 돼요. 우리 팀끼리는 이미 서로의 유형을 아니, 다른 팀과의 비교를 어떻게 설계하느냐가 핵심이에요.' },
      { title: '쓰지 않은 유형', body: '12명이 16유형 중 12개를 가지므로 네 유형은 비어 있어요. 우리 팀의 네 유형을 지우고 나면 다른 팀 8명은 남은 12개 중 8개예요. 후보를 하나씩 지워 가는 소거법이 잘 통해요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '마스터마인드 (Mastermind)', players: '2명', alike: '일치하는 개수만으로 숨겨진 조합을 추리해요.', differs: '한 사람의 암호를 여러 번 질문해 맞히고, 유형끼리 겹치지 않는다는 조건이 없어요.' },
    { name: '숫자 야구 (Bulls and Cows)', players: '2명', alike: '"몇 개가 같은가"라는 피드백으로 상대의 비밀을 좁혀요.', differs: '자리와 숫자를 함께 맞히고, 한 사람과만 주고받아요.' },
  ],
  note: '라운드 사이에 답안을 고칠 수 있는지는 확인하지 못했어요.',
}, {
  meta: {
    title: 'Find Me rules — University War season 1, round 4 main match',
    description: 'The rules of Find Me (나를 찾아줘) from University War season 1: everyone holds a different MBTI type, two players reveal how many letters match, three ten-minute rounds, a point per correct guess, the tie-break and the designated-check benefit.',
    keywords: ['Find Me', 'University War MBTI game', 'University War main match', '대학전쟁 나를 찾아줘'],
  },
  title: 'Find Me — University War season 1, round 4 main match',
  name: 'Find Me (나를 찾아줘)',
  lead: 'Everyone secretly gets a different MBTI card. When two players put theirs down together, only the number of matching letters is shown to all; from those numbers, name the other teams’ cards.',
  summary: 'Hidden, all-different MBTI cards; pairwise match counts reveal the other teams’ types.',
  setup: [
    { type: 'list', items: [
      '**Players**: the three remaining universities, four each.',
      '**Cards**: each player gets one of the sixteen MBTI types at random; all are different and hidden from other teams.',
      '**Time**: three rounds of ten minutes, thirty in all.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Agree to share', body: 'Two players who agree put their cards on the host’s table together.' },
      { title: 'Reveal', body: 'The number of letters that match position by position appears on the main-room monitor for everyone.' },
      { title: 'Deduce', body: 'Narrow down other teams’ types from the accumulating counts.' },
      { title: 'Submit', body: 'Within the three rounds, write down the other teams’ types.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**One point per correct type** of an opposing player.',
      '**The top university goes straight to the final**; the other two play the death match.',
      'A tie at the top goes to **the team that submitted first**.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['The ace-match winner had a **designated check**: a yes/no question about one chosen person’s type.'] },
  ],
  analysis: [
    { type: 'p', text: 'Find Me uses MBTI not as a personality test but as **a four-bit code**: E/I, S/N, T/F and J/P are each one of two, so the sixteen types are four-digit binary numbers.' },
    { type: 'cards', items: [
      { title: 'Matches are distance', body: 'k matching letters means 4 − k differ. Since you know your own type, a comparison with you tells how many letters away the other is. Four matches cannot happen (all types differ), and zero pins the exact opposite type at once.' },
      { title: 'Public results cut both ways', body: 'Every team sees every result: what you learn, they learn, and it hints at your type. Teammates already know each other, so designing comparisons with other teams is the whole game.' },
      { title: 'The unused types', body: 'Twelve players hold twelve of sixteen types. After removing your own team’s four, the other eight are eight of the remaining twelve; elimination works well.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Mastermind', players: '2', alike: 'Deduce a hidden code from match counts only.', differs: 'One code probed repeatedly, with no all-different constraint.' },
    { name: 'Bulls and Cows', players: '2', alike: 'Narrow down a secret from "how many match" feedback.', differs: 'Digits and positions, with a single opponent.' },
  ],
  note: 'Whether answers could be changed between rounds could not be confirmed.',
});

export const rotatingRps = uwGame({ season: S, slug: 'rotating-rock-paper-scissors', kind: 'death', when: round(4), episode: eps(7), page: 4, related: ['laserJanggi', 'blockstack', 'magicswap'] }, {
  meta: {
    title: '회전! 가위바위보 규칙 — 대학전쟁 시즌1 4회전 데스 매치, 주사위를 굴려 바닥 면으로 이기기',
    description: '대학전쟁 시즌1 4회전 데스 매치 회전! 가위바위보의 규칙을 정리했어요. 2분만 보여 주는 가위바위보 주사위 전개도, 7×7 판과 3·4·5 주사위, 바닥 면과 칸의 문양으로 가리는 승부, 20초 제한과 4점 선승, 바닥 면을 고정하는 경로까지.',
    keywords: ['회전 가위바위보', '회전! 가위바위보', '대학전쟁 가위바위보', '대학전쟁 데스 매치', '대학전쟁 4회전'],
  },
  title: '회전! 가위바위보 — 대학전쟁 시즌1 4회전 데스 매치',
  name: '회전! 가위바위보',
  lead: '면마다 가위·바위·보가 그려진 큰 주사위를 판 위에서 굴려요. 멈췄을 때 바닥에 닿은 면이 그 칸의 문양을 이기면 점수예요.',
  summary: '가위바위보 주사위를 굴려, 바닥에 닿은 면으로 칸의 문양을 이기는 공간 지각 대결.',
  setup: [
    { type: 'list', items: [
      '**인원**: 데스 매치 두 팀. 라운드마다 팀에서 1명씩 나와요.',
      '**가위바위보 주사위**: 가위·바위·보가 두 면씩 그려진 주사위 하나를 두 사람이 함께 굴려요.',
      '**전개도**: 시작 전 2분 동안만 보여 주고 다시 보여 주지 않아요. 라운드마다 바뀌어요.',
      '**판**: 칸마다 가위·바위·보 문양이 있는 7×7 판. 주사위는 출발점에서 시작해요.',
      '**이동 주사위**: 3, 4, 5만 적힌 주사위.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '이동 수 정하기', body: '이동 주사위를 던져 나온 수만큼 움직여야 해요.' },
      { title: '굴리기', body: '가위바위보 주사위를 그 수만큼 한 칸씩 굴려요. 상하좌우는 자유지만 방금 지나온 길로 되돌아갈 수는 없어요.' },
      { title: '판정', body: '멈춘 뒤 바닥에 닿은 면과 그 칸의 문양으로 가위바위보를 해요. 이기면 +1, 비기면 0, 지면 −1이에요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**4점을 먼저** 얻으면 라운드 승리. 5라운드 중 **3라운드를 먼저** 이긴 팀이 결승에 가요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '한 차례에 **20초** 안에 굴리지 못하면 1점을 잃어요.',
      '주사위는 출발점 칸으로 들어갈 수 없어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '회전! 가위바위보는 **보이지 않는 면을 추적하는** 게임이에요. 주사위는 눈앞에 있지만 바닥 면은 볼 수 없고, 전개도는 2분 뒤에 사라져요.' },
    { type: 'cards', items: [
      { title: '바닥 면을 그대로 두는 길', body: '한 방향으로 네 칸을 구르면 주사위는 처음 자세로 돌아와요. 이처럼 도착했을 때 바닥 면이 출발할 때와 같은 경로가 3·4·5 각각에 있어서, 바닥 면 하나만 알고 있으면 그 면이 이기는 칸을 골라 갈 수 있어요. 방금 지나온 칸으로 되돌아갈 수 없다는 규칙 때문에 이런 경로는 한 칸 왕복이 아니라 옆으로 돌아가는 모양이 돼요.' },
      { title: '아는 면을 쓰는 팀', body: '전개도 전체를 외우기 어렵다면 지금 바닥 면만 정확히 알고, 그 면이 이기는 문양의 칸으로 가는 "바닥 고정 경로"만 쓰는 것이 현실적이에요. 다만 판 가장자리나 출발점이 그 경로를 막을 수 있어요.' },
      { title: '구석으로 몰기', body: '주사위는 함께 쓰므로, 내 차례가 끝난 위치가 곧 상대의 출발점이에요. 구석에 두면 상대가 고를 수 있는 경로가 줄어요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '주사위 굴리기 미로 (Rolling cube puzzles)', players: '1명', alike: '판 위로 주사위를 굴리며 면의 변화를 따라가요.', differs: '혼자 푸는 퍼즐이고 상대가 없어요.' },
    { name: '레이저 장기 (PUZZLTHINK)', players: '2명', alike: '말의 방향과 면을 머릿속으로 계산해 공격 경로를 짜요.', differs: '레이저의 반사를 계산하고, 운의 요소(주사위)가 없어요.' },
  ],
}, {
  meta: {
    title: 'Rotating Rock-Paper-Scissors rules — University War season 1, round 4 death match',
    description: 'The rules of Rotating Rock-Paper-Scissors (회전! 가위바위보) from University War season 1: a die net shown for two minutes, a 7×7 board of symbols, a 3-4-5 movement die, the bottom face against the square, 20-second turns, first to 4, and the paths that keep the bottom face.',
    keywords: ['Rotating Rock Paper Scissors', 'University War death match', 'rolling die game', '대학전쟁 회전 가위바위보'],
  },
  title: 'Rotating Rock-Paper-Scissors — University War season 1, round 4 death match',
  name: 'Rotating Rock-Paper-Scissors (회전! 가위바위보)',
  lead: 'Roll a big die painted with rock, paper and scissors across the board. When it stops, the face touching the floor plays the symbol on that square.',
  summary: 'Roll a rock-paper-scissors die so its hidden bottom face beats the square it lands on.',
  setup: [
    { type: 'list', items: [
      '**Players**: the two death-match teams, one player each per game.',
      '**RPS die**: rock, paper and scissors on two faces each; both players roll the same die.',
      '**Net**: shown for two minutes before play, never again; it changes every game.',
      '**Board**: 7×7, every square printed with a symbol; the die starts on a start square.',
      '**Movement die**: marked only 3, 4 and 5.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Distance', body: 'Throw the movement die; you must roll that many steps.' },
      { title: 'Roll', body: 'Tip the RPS die one square at a time in any orthogonal direction, never straight back along the path just taken.' },
      { title: 'Judging', body: 'The bottom face plays the square’s symbol: a win +1, a draw 0, a loss −1.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['**First to 4** wins a game; **three games out of five** send the team to the final.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Failing to roll within **20 seconds** costs a point.',
      'The die may not enter the start square.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Rotating Rock-Paper-Scissors is about **tracking a face you cannot see**: the die is in front of you but its bottom is hidden, and the net vanishes after two minutes.' },
    { type: 'cards', items: [
      { title: 'Paths that keep the bottom', body: 'Four rolls in a line bring the die back to its starting pose. Paths that end with the same bottom face exist for 3, 4 and 5 alike, so knowing only the bottom face lets you head for a square it beats. Because you cannot step straight back, these paths bend sideways rather than going there and back.' },
      { title: 'Play what you know', body: 'If the whole net is too much, know the bottom face exactly and use only bottom-preserving paths to a square it beats. Edges and the start square may block them.' },
      { title: 'Corner the die', body: 'The die is shared: where your turn ends is where theirs starts. A corner leaves them fewer paths.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Rolling-cube puzzles', players: '1', alike: 'Roll a die across a grid and follow its faces.', differs: 'Solo puzzles with no opponent.' },
    { name: 'Laser Janggi (PUZZLTHINK)', players: '2', alike: 'Plan routes by computing orientations in your head.', differs: 'You compute laser reflections, and there is no dice luck.' },
  ],
});
