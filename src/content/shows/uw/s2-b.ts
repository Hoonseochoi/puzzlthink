// 대학전쟁 season 2, round 3 to the final: 블라인드 스도쿠, 출구 전략 2, 레인보우 수열, 암호 해독 (semifinal),
// 삼중 미로, 수식 땅따먹기.
import { eps, final, round, uwGame } from './shared';

const S = 2 as const;
const R3 = eps(5, 7);
const R4 = eps(8);

export const blindSudoku = uwGame({ season: S, slug: 'blind-sudoku', kind: 'benefit', when: round(3), episode: R3, page: 3, related: ['sudoku', 'blindGomoku', 'binairo'] }, {
  meta: {
    title: '블라인드 스도쿠 규칙 — 대학전쟁2 3회전 베네핏 매치, 외운 6×6 스도쿠를 빈 판에서 풀기',
    description: '대학전쟁 시즌2 3회전 베네핏 매치 블라인드 스도쿠의 규칙을 정리했어요. 숫자 16개가 놓인 6×6 스도쿠를 2분 30초 외운 뒤 빈 판에서 번갈아 좌표와 숫자 부르기, 30초 제한, 맞혀도 표시되지 않는 답, 11점 선승 토너먼트까지.',
    keywords: ['블라인드 스도쿠', '대학전쟁2 블라인드 스도쿠', '대학전쟁2 베네핏 매치', '6x6 스도쿠', '대학전쟁 시즌2'],
  },
  title: '블라인드 스도쿠 — 대학전쟁2 3회전 베네핏 매치',
  name: '블라인드 스도쿠',
  lead: '6×6 스도쿠를 2분 30초 동안 보고 외워요. 숫자가 모두 사라진 빈 판에서, 머릿속으로 퍼즐을 풀며 빈칸의 좌표와 숫자를 번갈아 불러요.',
  summary: '6×6 스도쿠를 외운 뒤 보이지 않는 판에서 풀며 빈칸의 답을 번갈아 부르는 1:1 토너먼트.',
  setup: [
    { type: 'list', items: [
      '**인원**: 학교마다 한 명씩 나와 1:1 토너먼트로 겨뤄요.',
      '**퍼즐**: 숫자 16개가 채워진 6×6 스도쿠. 채우는 규칙은 보통 스도쿠와 같아요(행·열·구역에 1–6이 한 번씩).',
      '**암기 시간**: 2분 30초.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '암기', body: '판이 2분 30초 동안 공개된 뒤 모든 숫자가 사라져요.' },
      { title: '호명', body: '선공부터 30초 안에 좌표 하나와 그 칸의 숫자를 불러요.' },
      { title: '판정', body: '맞으면 1점이에요. 맞힌 숫자도 판에 표시되지 않아요. 틀리거나 부르지 못하면 상대 차례예요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '번갈아 부르며 **11점을 먼저** 채운 사람이 대결을 이겨요.',
      '토너먼트 우승자의 팀이 메인 매치 베네핏(선후공 결정권)을 받았어요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['정답을 맞혀도 판에 숫자가 나타나지 않으므로, 상대가 맞힌 답까지 스스로 기억해야 해요.'] },
  ],
  analysis: [
    { type: 'p', text: '블라인드 스도쿠는 **외우기와 풀기를 동시에** 해야 하는 게임이에요. 6×6 판 36칸 중 16칸이 주어지니 빈칸은 20개, 11점이면 과반을 먼저 가져가야 해요.' },
    { type: 'cards', items: [
      { title: '외우는 동안 풀기', body: '2분 30초는 16개 숫자를 외우기엔 넉넉하지만, 숫자가 사라진 뒤에 풀기 시작하면 기억과 추론이 서로 방해해요. 공개 시간 동안 이미 확정되는 빈칸까지 풀어서 함께 외우는 쪽이 유리해요.' },
      { title: '상대의 답은 공짜 정보', body: '상대가 맞힌 칸은 판에 표시되지 않지만 호명은 들려요. 맞았는지 판정이 나오면 그 칸의 숫자가 확정되니, 내 머릿속 판에 바로 채워 넣어야 다음 추론에 쓸 수 있어요.' },
      { title: '쉬운 칸부터 쓰지 않기', body: '확정이 쉬운 칸을 먼저 부르면 상대에게도 그 정보가 넘어가 상대의 추론을 돕게 돼요. 나만 아는 어려운 칸을 먼저 쓰는 것도 방법이에요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '스도쿠 (PUZZLTHINK)', players: '1명', alike: '행·열·구역에 숫자가 겹치지 않게 채우는 같은 규칙이에요.', differs: '판이 보이고, 9×9이며 혼자 풀어요.' },
    { name: '블라인드 체스', players: '2명', alike: '판을 보지 않고 머릿속의 판으로 수를 둬요.', differs: '대국이라 상대 수에 대응해야 하고, 정해진 정답이 없어요.' },
  ],
}, {
  meta: {
    title: 'Blind Sudoku rules — University War 2, round 3 benefit match',
    description: 'The rules of Blind Sudoku (블라인드 스도쿠) from University War season 2: memorise a 6×6 sudoku with sixteen givens for 2 minutes 30, then take turns calling a cell and a digit on an empty board, 30 seconds each, answers never shown, first to 11 in a tournament.',
    keywords: ['Blind Sudoku', 'University War 2 benefit match', '6x6 sudoku', '대학전쟁2 블라인드 스도쿠'],
  },
  title: 'Blind Sudoku — University War 2, round 3 benefit match',
  name: 'Blind Sudoku (블라인드 스도쿠)',
  lead: 'Study a 6×6 sudoku for two and a half minutes. Then, on an empty board, solve it in your head and take turns calling cells and their digits.',
  summary: 'Memorise a 6×6 sudoku, then solve it on an invisible board in a one-on-one tournament.',
  setup: [
    { type: 'list', items: [
      '**Players**: one per university, in a one-on-one tournament.',
      '**Puzzle**: a 6×6 sudoku with sixteen givens, solved by the usual rules (1–6 once in each row, column and region).',
      '**Study time**: 2 minutes 30 seconds.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Study', body: 'The board is shown for two and a half minutes, then every digit disappears.' },
      { title: 'Call', body: 'Starting with the first player, call a cell and its digit within 30 seconds.' },
      { title: 'Judging', body: 'A correct call scores 1 but is not written on the board; a wrong or missing call passes the turn.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**First to 11** wins the duel.',
      'The tournament winner’s team won the main-match benefit (choosing the order).',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['Correct answers never appear, so you must remember the opponent’s answers too.'] },
  ],
  analysis: [
    { type: 'p', text: 'Blind Sudoku asks you to **memorise and solve at once**. Sixteen of 36 cells are given, leaving 20; reaching 11 means taking the majority.' },
    { type: 'cards', items: [
      { title: 'Solve while studying', body: 'Two and a half minutes is plenty for sixteen digits, but starting to solve after they vanish makes memory and logic compete. Solve the forced cells while the board is visible and memorise them too.' },
      { title: 'Their answers are free', body: 'You hear every call and its verdict; a confirmed cell must go straight into your mental board.' },
      { title: 'Keep easy cells back', body: 'Calling an easy cell also hands its information to the opponent. Calling hard cells only you have solved can be better.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Sudoku (PUZZLTHINK)', players: '1', alike: 'The same no-repeat rule for rows, columns and regions.', differs: 'The board is visible, 9×9 and solo.' },
    { name: 'Blindfold chess', players: '2', alike: 'Play on a board held only in your head.', differs: 'A contest of moves with no fixed solution.' },
  ],
});

export const exitStrategy2 = uwGame({ season: S, slug: 'exit-strategy-2', kind: 'main', when: round(3), episode: R3, page: 3, related: ['wallgo', 'wallgo2', 'monorail'] }, {
  meta: {
    title: '출구 전략 2 규칙 — 대학전쟁2 3회전 메인 매치, 말할 수 없는 말과 지시하는 리더',
    description: '대학전쟁 시즌2 3회전 메인 매치 출구 전략 2의 규칙을 정리했어요. 출구와 장애물 둘이 있는 7×7 판, 두 학교 연합의 리더 2명과 이동말 6명, 막힐 때까지 직진하는 이동, 말하면 제거, 1분 제한, 5분 작전 타임, 두 명 먼저 탈출과 2선승까지.',
    keywords: ['출구 전략 2', '대학전쟁2 출구 전략', '대학전쟁2 메인 매치', '대학전쟁 시즌2', '리코셰 로봇'],
  },
  title: '출구 전략 2 — 대학전쟁2 3회전 메인 매치',
  name: '출구 전략 2',
  lead: '시즌1 결승의 출구 전략이 연합전으로 돌아왔어요. 판 위의 여섯 명은 말할 수 없고, 판 밖의 리더 두 명이 누가 움직일지만 정해요. 방향은 지목된 사람이 스스로 골라요.',
  summary: '리더는 누가 움직일지만 정하고, 말없이 서 있는 이동말이 방향을 고르는 연합 탈출전.',
  setup: [
    { type: 'list', items: [
      '**인원**: 남은 네 학교가 두 학교씩 연합을 이뤄요. 연합마다 **리더 2명**과 **이동말 6명**이에요.',
      '**판**: 7×7. 가운데 칸(D4)이 출구이고, 같은 줄 양 끝(A4, G4)에 장애물이 있어요.',
      '**배치**: 4행과 D열을 뺀 자기 진영에, 한 줄에 두 명씩 이동말을 세워요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '지목', body: '리더가 1분 안에 움직일 이동말의 번호를 정해요.' },
      { title: '이동', body: '지목된 이동말이 스스로 방향을 골라 일직선으로 움직여요. 장애물이나 다른 이동말에 막힐 때까지 멈추지 않고 가요.' },
      { title: '탈출', body: '출구에 도착한 이동말은 탈출해요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '상대 연합보다 **먼저 두 명을 탈출**시키면 그 라운드를 이겨요.',
      '**두 라운드를 먼저** 이긴 연합이 4회전으로 가고, 진 연합의 두 학교는 데스 매치로 가요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '리더는 베이스캠프에, 이동말은 판 위에 있어 서로 소통할 수 없어요. 대화는 리더끼리만 할 수 있어요.',
      '이동말이 말을 하면 **즉시 판에서 제거**돼요.',
      '리더가 1분 안에 지목하지 못하면 차례가 상대에게 넘어가고, 지목된 이동말이 1분 안에 움직이지 못하면 그 이동말이 제거돼요.',
      '라운드마다 한 번, 리더가 5분 작전 타임을 요청할 수 있어요.',
      '베네핏을 가진 학교는 선후공을 정했어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '출구 전략 2는 **명령과 실행이 갈라진** 게임이에요. 리더는 판 전체를 보며 누구를 움직일지 고르지만, 방향은 판 위의 사람이 판단해요. 같은 상황을 서로 다르게 읽으면 지목은 맞아도 이동은 틀릴 수 있어요.' },
    { type: 'cards', items: [
      { title: '출구는 가운데, 멈춤은 어렵다', body: '미끄러지는 이동에서 가운데 칸에 정확히 멈추려면 그 너머에 막아 줄 무언가가 있어야 해요. 출구와 같은 줄의 양 끝 장애물은 그 줄을 따라 들어오는 길에서만 멈춤 지점이 되므로, 나머지 방향에서는 사람이 벽 역할을 해 줘야 해요.' },
      { title: '내 편이 상대의 발판', body: '판 위의 모든 사람이 서로의 벽이에요. 우리 편을 출구 옆에 세우면 상대도 그 사람을 발판으로 쓸 수 있으니, 벽을 세우는 순서와 타이밍이 핵심이에요.' },
      { title: '약속된 신호 없이 협력하기', body: '이동말은 말할 수 없고 리더의 의도도 직접 들을 수 없어요. 작전 타임 5분에 "이 번호는 이런 역할"을 정해 두면, 지목만으로도 의도가 전해져요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '리코셰 로봇 (Ricochet Robots)', players: '1명 이상', alike: '로봇이 막힐 때까지 미끄러지고, 다른 로봇을 벽 삼아 목표에 멈춰요.', differs: '혼자 최단 경로를 찾는 경쟁이고, 상대 팀이 길을 막지 않아요.' },
    { name: '벽바둑 (PUZZLTHINK)', players: '2명', alike: '말의 이동과 벽이 서로의 길을 막는 판 위의 대결이에요.', differs: '벽을 세워 영역을 넓히는 게임이에요.' },
  ],
  note: '라운드마다 판의 장애물 배치가 바뀌는지는 확인하지 못했어요.',
}, {
  meta: {
    title: 'Exit Strategy 2 rules — University War 2, round 3 main match',
    description: 'The rules of Exit Strategy 2 (출구 전략 2) from University War season 2: a 7×7 board with a central exit and two obstacles, alliances with two leaders and six silent movers, sliding moves until blocked, removal for speaking, one-minute limits, a five-minute timeout, two escapes to win, best of three.',
    keywords: ['Exit Strategy 2', 'University War 2 main match', 'sliding puzzle game', '대학전쟁2 출구 전략 2'],
  },
  title: 'Exit Strategy 2 — University War 2, round 3 main match',
  name: 'Exit Strategy 2 (출구 전략 2)',
  lead: 'Season 1’s final game returns as an alliance match. The six players on the board may not speak; two leaders off the board only choose who moves, and the chosen player picks the direction.',
  summary: 'Leaders choose who moves, silent movers choose where: an alliance race to the exit.',
  setup: [
    { type: 'list', items: [
      '**Players**: the four remaining universities in two alliances, each with **two leaders** and **six movers**.',
      '**Board**: 7×7; the centre square (D4) is the exit, with obstacles at both ends of its row (A4, G4).',
      '**Set-up**: movers stand in their own half, two per row, never in row 4 or column D.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Call', body: 'A leader names the number of the mover to go, within a minute.' },
      { title: 'Move', body: 'That mover chooses a direction and travels straight until stopped by an obstacle or another mover.' },
      { title: 'Escape', body: 'A mover who reaches the exit escapes.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**Two escapes before the other alliance** win a round.',
      '**Two rounds** send an alliance to round 4; the losing pair of universities goes to the death match.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Leaders sit in the base camp and movers on the board, with no contact; only leaders may talk.',
      'A mover who speaks is **removed at once**.',
      'A leader who does not name a mover in time passes the turn; a named mover who does not move within a minute is removed.',
      'Once per round a leader may call a five-minute timeout.',
      'The benefit holder chose who started.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Exit Strategy 2 **splits command from execution**: the leader sees the whole board and chooses who moves, but the person on the board chooses where. Read the position differently and the right call becomes the wrong move.' },
    { type: 'cards', items: [
      { title: 'A central exit is hard to stop on', body: 'With sliding moves, stopping on the centre needs something beyond it. The obstacles at the ends of the exit’s row only help along that row; from other directions a person must act as the wall.' },
      { title: 'Your wall, their stepping stone', body: 'Everyone on the board is a wall for everyone else. A teammate parked beside the exit helps the opponents too, so the order and timing of placing walls decide it.' },
      { title: 'Cooperating without signals', body: 'Movers cannot speak or hear the leaders. Agreeing in the timeout that "this number does this job" lets a call alone carry the plan.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Ricochet Robots', players: '1+', alike: 'Robots slide until blocked and use each other as stoppers.', differs: 'A solo race for the shortest path, with no opposing team.' },
    { name: 'Wall Go (PUZZLTHINK)', players: '2', alike: 'Movement and walls block each other’s paths on a grid.', differs: 'You build walls to claim area.' },
  ],
  note: 'Whether the obstacle layout changed between rounds could not be confirmed.',
});

export const rainbowSequence = uwGame({ season: S, slug: 'rainbow-sequence', kind: 'death', when: round(3), episode: R3, page: 3, related: ['sudoku', 'nemoCount', 'gradation'] }, {
  meta: {
    title: '레인보우 수열 규칙 — 대학전쟁2 3회전 데스 매치, 색깔별 수열을 외워 맞히기',
    description: '대학전쟁 시즌2 3회전 데스 매치 레인보우 수열의 규칙을 정리했어요. 세로줄마다 무지개 일곱 색이 있는 7×7 판, 같은 색끼리 같은 수열, 5분 암기, 1분 안에 좌표와 숫자 부르기, 일반 1점·히든 7번째 항 4점, 라운드별 연속 호명 제한과 3라운드 누적 점수까지.',
    keywords: ['레인보우 수열', '대학전쟁2 레인보우 수열', '대학전쟁2 데스 매치', '수열 게임', '대학전쟁 시즌2'],
  },
  title: '레인보우 수열 — 대학전쟁2 3회전 데스 매치',
  name: '레인보우 수열',
  lead: '7×7 판의 칸이 무지개 일곱 색으로 칠해져 있고, 같은 색의 칸들은 하나의 수열을 이뤄요. 판을 5분 외운 뒤 빈 판에서 숫자를 맞히고, 끝내 공개되지 않은 7번째 항은 규칙으로 찾아내요.',
  summary: '색깔별 수열이 숨은 7×7 판을 외워 숫자를 맞히는 1:1 대결. 공개되지 않은 7번째 항은 4점.',
  setup: [
    { type: 'list', items: [
      '**인원**: 데스 매치 두 팀의 1:1.',
      '**판**: 7×7. 세로줄마다 무지개 일곱 색의 칸이 하나씩 있어요.',
      '**수열**: 같은 색 칸들은 같은 수열이고, 왼쪽에서 오른쪽으로 진행해요. 각 수열의 **7번째 항은 공개되지 않는 히든 숫자**예요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '암기 (5분)', body: '숫자와 물음표가 채워진 판이 5분 동안 공개돼요.' },
      { title: '호명', body: '선공부터 1분 안에 좌표와 그 칸의 숫자를 불러요.' },
      { title: '판정', body: '일반 숫자를 맞히면 1점, 히든 숫자를 맞히면 4점. 틀리거나 부르지 못하면 상대 차례예요.' },
      { title: '라운드 끝', body: '판의 숫자가 모두 채워지면 라운드가 끝나요.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['3라운드의 **누적 점수가 높은 팀**이 살아남고, 진 팀은 탈락해요.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      '1·2라운드는 맞히는 동안 계속 부를 수 있어요. 3라운드는 한 차례에 최대 세 번까지예요.',
      '히든 숫자를 맞히면 연속 기회 없이 바로 상대 차례가 돼요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '레인보우 수열은 **외울 것을 줄여 주는 규칙**을 찾는 게임이에요. 49칸을 그대로 외우기는 어렵지만, 같은 색끼리 하나의 수열이라는 걸 알면 일곱 개의 규칙만 기억해도 돼요.' },
    { type: 'cards', items: [
      { title: '숫자 대신 규칙', body: '등차, 등비, 피보나치처럼 앞 항으로 다음 항이 정해지는 규칙이라면, 첫 항 두어 개와 규칙만 외우면 나머지 숫자는 그 자리에서 계산할 수 있어요. 5분은 숫자를 외우는 시간이 아니라 규칙을 찾는 시간이에요.' },
      { title: '색의 위치가 짐', body: '세로줄마다 일곱 색이 섞여 배치되므로, 어느 칸이 무슨 색인지가 오히려 외울 대상이에요. 규칙을 알아도 좌표를 잘못 부르면 점수가 안 돼요.' },
      { title: '4점의 타이밍', body: '히든 숫자는 4점이지만 맞히면 차례가 바로 넘어가요. 1·2라운드에서는 일반 숫자를 연속으로 맞혀 쌓은 뒤 마지막에 히든을 노리는 순서가 유리해요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '수열 추리 문제 (IQ 테스트형)', players: '1명', alike: '주어진 항의 규칙을 찾아 다음 항을 맞혀요.', differs: '외울 필요 없이 문제를 보며 풀어요.' },
    { name: '메모리 그리드 게임', players: '1명 이상', alike: '판의 숫자를 잠깐 보고 외워 좌표로 맞혀요.', differs: '숫자 사이에 규칙이 없어 순수한 기억력 싸움이에요.' },
  ],
  note: '수열의 종류와, 라운드마다 출전자가 바뀌는지는 확인하지 못했어요.',
}, {
  meta: {
    title: 'Rainbow Sequence rules — University War 2, round 3 death match',
    description: 'The rules of Rainbow Sequence (레인보우 수열) from University War season 2: a 7×7 board with all seven rainbow colours in every column, one sequence per colour, five minutes to memorise, one minute to call a cell and number, 1 point or 4 for a hidden seventh term, and three rounds of totals.',
    keywords: ['Rainbow Sequence', 'University War 2 death match', 'number sequence memory', '대학전쟁2 레인보우 수열'],
  },
  title: 'Rainbow Sequence — University War 2, round 3 death match',
  name: 'Rainbow Sequence (레인보우 수열)',
  lead: 'The squares of a 7×7 board are painted in the seven colours of the rainbow, and each colour is one number sequence. Memorise the board for five minutes, then name numbers on an empty board — and find the never-shown seventh terms by their rule.',
  summary: 'Memorise a board of colour-coded sequences and call its numbers; hidden seventh terms score 4.',
  setup: [
    { type: 'list', items: [
      '**Players**: one-on-one between the two death-match teams.',
      '**Board**: 7×7, every column holding one square of each rainbow colour.',
      '**Sequences**: squares of one colour form a sequence running left to right; each sequence’s **seventh term is a hidden number** never shown.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Memorise (5 min)', body: 'The board of numbers and question marks is shown for five minutes.' },
      { title: 'Call', body: 'Starting with the first player, call a coordinate and its number within a minute.' },
      { title: 'Judging', body: 'A normal number scores 1, a hidden one 4; a wrong or missing call passes the turn.' },
      { title: 'End of round', body: 'The round ends when every number has been filled.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['After three rounds **the higher total** survives; the other team is eliminated.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      'In rounds 1 and 2 you keep calling while correct; in round 3, at most three calls a turn.',
      'A correct hidden number passes the turn immediately.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Rainbow Sequence is about **finding rules that shrink what you must remember**: 49 squares are a lot, but seven sequences are just seven rules.' },
    { type: 'cards', items: [
      { title: 'Rules, not numbers', body: 'If each colour follows a rule such as arithmetic, geometric or Fibonacci-like steps, the first terms and the rule generate the rest on demand. The five minutes are for finding rules, not learning digits.' },
      { title: 'Colours are the burden', body: 'Colours are scattered differently in each column, so which square has which colour is what needs memorising; the right number at the wrong coordinate scores nothing.' },
      { title: 'When to take the 4', body: 'A hidden term is worth 4 but ends your turn. In rounds 1 and 2, run through normal numbers first and take the hidden term last.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Sequence puzzles (IQ tests)', players: '1', alike: 'Find the rule and give the next term.', differs: 'Solved while looking; no memory needed.' },
    { name: 'Memory grid games', players: '1+', alike: 'Glimpse numbers on a grid and recall them by position.', differs: 'No rule links the numbers.' },
  ],
  note: 'The kinds of sequence used, and whether players changed between rounds, could not be confirmed.',
});

export const codeBreaking = uwGame({ season: S, slug: 'code-breaking', kind: 'semi', when: round(4), episode: R4, page: 4, related: ['mysterySign', 'laserJanggi', 'propositionGo'] }, {
  meta: {
    title: '암호 해독 규칙 — 대학전쟁2 4회전 준결승, 블랙박스 판의 암호기와 방해물 찾기',
    description: '대학전쟁 시즌2 4회전 준결승 암호 해독의 규칙을 정리했어요. 28개 채널로 둘러싸인 7×7 판, 숨은 암호기 5개와 방해물 5개, 2분 안에 채널 하나로 알파벳 4개 보내기, 입력과 출력의 차이로 하는 추리, 베이스캠프의 1인 암호, 상위 두 팀 결승까지.',
    keywords: ['암호 해독', '대학전쟁2 암호 해독', '대학전쟁2 준결승', '블랙박스 게임', '대학전쟁 시즌2'],
  },
  title: '암호 해독 — 대학전쟁2 4회전 준결승',
  name: '암호 해독',
  lead: '가장자리의 채널로 알파벳 네 글자를 들여보내면, 판 안에 숨은 암호기와 방해물을 거쳐 바뀐 글자가 나와요. 들어간 것과 나온 것을 비교해 무엇이 어디에 있는지 알아내요.',
  summary: '채널로 신호를 보내고 돌아온 결과로, 7×7 판에 숨은 암호기 5개와 방해물 5개를 찾아내는 준결승.',
  setup: [
    { type: 'list', items: [
      '**인원**: 남은 세 팀. 팀마다 메인홀에서 판을 푸는 **3명**과 베이스캠프에서 따로 암호를 푸는 **1명**으로 나눠요.',
      '**판**: 7×7, 가장자리를 28개의 채널이 둘러싸요.',
      '**숨은 것**: 입력을 정해진 규칙으로 바꾸는 **암호기 5개**와 신호를 교란하는 **방해물 5개**.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '신호 보내기', body: '2분 안에 채널 하나를 골라 알파벳 네 글자로 된 입력값을 내요.' },
      { title: '출력 확인', body: '신호가 판을 지나 나온 출력값을 확인해요.' },
      { title: '추리', body: '입력과 출력의 차이로 암호기의 규칙과 방해물의 위치를 좁혀 가요.' },
      { title: '1인 암호', body: '베이스캠프의 한 명은 암호기 다섯 개의 위치를 알려 주는 별도의 암호를 풀어요. 다 풀면 메인홀로 나와 팀에 합류해요.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['**상위 두 팀**이 결승에 가고, 최하위 한 팀은 바로 탈락해요.'] },
  ],
  exceptions: [
    { type: 'list', items: ['베이스캠프에서 푼 1인 암호가 맞았는지는 알려 주지 않아요.'] },
  ],
  analysis: [
    { type: 'p', text: '암호 해독은 고전 보드게임 **블랙박스**와 같은 뼈대를 가진 추리 게임이에요. 안을 볼 수 없는 상자에 신호를 쏘고, 나온 결과로 내부를 재구성해요.' },
    { type: 'cards', items: [
      { title: '입력을 실험처럼 설계하기', body: '네 글자를 모두 다르게 보내면 어느 글자가 어떻게 바뀌었는지 추적하기 쉬워요. 반대로 같은 글자를 반복하면 변환 규칙의 성질(자리 이동인지 글자 치환인지)을 따로 볼 수 있어요.' },
      { title: '채널 선택', body: '28개 채널 중 어디로 보내느냐가 지나가는 줄을 정해요. 이미 정보를 얻은 줄과 겹치는 줄로 보내면 새로 지나가는 칸의 효과만 분리해서 볼 수 있어요.' },
      { title: '1인 암호의 가치', body: '암호기의 위치를 알면 남은 미지수는 규칙과 방해물뿐이라 문제가 크게 줄어요. 정답 여부를 알려 주지 않으니, 메인홀에서 얻은 결과와 맞는지 대조해 확인해야 해요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '블랙박스 (Black Box)', players: '2명', alike: '격자 상자 가장자리에서 광선을 쏘고, 나오는 위치로 안에 숨은 원자의 자리를 추리해요.', differs: '광선의 경로만 보고, 글자를 바꾸는 장치가 없어요.' },
    { name: '레이저 장기 (PUZZLTHINK)', players: '2명', alike: '판 위의 장치를 지나는 신호의 경로를 계산해요.', differs: '모든 말이 보이는 대국이에요.' },
  ],
  note: '순위를 정하는 기준(먼저 맞히기인지, 맞힌 개수인지)과 암호기의 변환 규칙은 확인하지 못했어요.',
}, {
  meta: {
    title: 'Code Breaking rules — University War 2, round 4 semifinal',
    description: 'The rules of Code Breaking (암호 해독) from University War season 2: a 7×7 board ringed by 28 channels, five hidden cipher units and five obstacles, four letters sent through one channel in two minutes, deduction from input and output, a separate cipher at base camp, top two to the final.',
    keywords: ['Code Breaking', 'University War 2 semifinal', 'Black Box game', '대학전쟁2 암호 해독'],
  },
  title: 'Code Breaking — University War 2, round 4 semifinal',
  name: 'Code Breaking (암호 해독)',
  lead: 'Send four letters in through a channel on the edge and changed letters come out, altered by hidden cipher units and obstacles inside. Compare what went in with what came out to find what is where.',
  summary: 'Probe a 7×7 box through its edge channels to locate five cipher units and five obstacles.',
  setup: [
    { type: 'list', items: [
      '**Players**: the three remaining teams, each split into **three** probing the board in the main hall and **one** solving a separate cipher at base camp.',
      '**Board**: 7×7, surrounded by 28 channels.',
      '**Hidden**: **five cipher units** that transform input by set rules, and **five obstacles** that disrupt signals.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Send', body: 'Within two minutes, choose a channel and submit four letters as input.' },
      { title: 'Read', body: 'See the output after the signal has crossed the board.' },
      { title: 'Deduce', body: 'Use the difference between input and output to narrow down the units’ rules and the obstacles’ positions.' },
      { title: 'Solo cipher', body: 'The base-camp player solves a separate cipher that locates the five cipher units, then joins the team.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['**The top two teams** reach the final; the last is eliminated at once.'] },
  ],
  exceptions: [
    { type: 'list', items: ['Whether the base-camp solution is correct is not announced.'] },
  ],
  analysis: [
    { type: 'p', text: 'Code Breaking shares its skeleton with the classic board game **Black Box**: fire signals into a box you cannot see and rebuild its inside from what comes out.' },
    { type: 'cards', items: [
      { title: 'Design inputs as experiments', body: 'Four different letters make each change traceable; repeating one letter isolates what kind of rule it is (shifting positions or substituting letters).' },
      { title: 'Choose channels', body: 'The channel sets the line crossed. Overlapping a line already understood isolates the effect of the new squares.' },
      { title: 'The solo cipher', body: 'Knowing where the units are leaves only rules and obstacles to find. Its correctness is never confirmed, so check it against the main hall’s results.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Black Box', players: '2', alike: 'Fire rays into a grid from its edge and deduce hidden atoms from where they exit.', differs: 'Only ray paths; nothing rewrites letters.' },
    { name: 'Laser Janggi (PUZZLTHINK)', players: '2', alike: 'Compute a signal’s path through pieces on a board.', differs: 'All pieces are visible.' },
  ],
  note: 'How teams were ranked (first to solve or most found) and the cipher units’ rules could not be confirmed.',
});

export const tripleMaze = uwGame({ season: S, slug: 'triple-maze', kind: 'final', when: final(1), episode: R4, page: 5, related: ['onestroke', 'colorlink', 'blindGomoku'] }, {
  meta: {
    title: '삼중 미로 규칙 — 대학전쟁2 결승 1라운드, 색깔별 미로 지도 세 장을 머릿속에서 합치기',
    description: '대학전쟁 시즌2 결승 1라운드 삼중 미로의 규칙을 정리했어요. 빨강·파랑·초록 벽으로 나뉜 미로 지도 세 장, 세 색으로 이루어진 목적지 다섯 곳, 2분 동안 지도 보기, 표시 없는 실제 미로에서 칸당 10초, 되돌아가기 금지, 목적지 두 곳 먼저 도착까지.',
    keywords: ['삼중 미로', '대학전쟁2 삼중 미로', '대학전쟁2 결승', '미로 게임', '대학전쟁 시즌2'],
  },
  title: '삼중 미로 — 대학전쟁2 결승 1라운드',
  name: '삼중 미로',
  lead: '하나의 미로가 빨강·파랑·초록 벽만 따로 그린 세 장의 지도로 나뉘어 있어요. 세 장을 머릿속에서 겹쳐 목적지를 찾고, 아무 표시 없는 실제 미로에 들어가 길을 찾아가요.',
  summary: '색깔별로 나뉜 미로 지도 세 장을 머릿속에서 합쳐, 표시 없는 실제 미로에서 목적지를 찾아가는 결승전.',
  setup: [
    { type: 'list', items: [
      '**인원**: 결승 두 팀. 차례마다 한 명씩 미로에 들어가요.',
      '**지도**: 빨강, 파랑, 초록 벽을 색깔별로 따로 그린 미로 지도 세 장.',
      '**목적지**: 다섯 곳. 각 목적지는 세 가지 색의 벽으로 이루어진 모양이고, 합친 미로에서 딱 한 곳에만 있어요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '지도 보기 (2분)', body: '자기 차례에 2분 동안 세 장의 지도를 보며 목적지와 가는 길을 찾아 외워요.' },
      { title: '입장', body: '아무 표시도 없는 실제 미로 판에 들어가 움직여요. 한 칸 움직이는 데 10초 제한이 있고, 되돌아갈 수 없어요.' },
      { title: '도착 선언', body: '목적지에 왔다고 판단하면 그 자리에서 "도착"을 외쳐요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '목적지 다섯 곳 중 **두 곳에 먼저** 도착한 쪽이 이겨요.',
      '결승은 **두 게임을 먼저** 이긴 팀이 우승해요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '맞는 목적지에 도착하면 차례가 끝나고 상대에게 넘어가요. 상대가 이미 도착한 목적지라도 또 도착할 수 있어요.',
      '이동 중 벽에 부딪히거나, 틀린 곳에서 "도착"을 외치면 그 차례가 끝나요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '삼중 미로는 **세 장의 지도를 겹치는 정신적 합성**과 **본 길을 몸으로 재현하는 기억**을 동시에 요구해요.' },
    { type: 'cards', items: [
      { title: '목적지 먼저, 길은 나중', body: '목적지는 세 색의 벽이 만드는 모양이라 한 장의 지도만으로는 찾을 수 없어요. 2분 중 앞부분은 세 장을 겹쳐 목적지를 특정하는 데 쓰고, 나머지로 그곳까지의 경로를 외우는 순서가 자연스러워요.' },
      { title: '경로는 말로 외우기', body: '칸당 10초에 되돌아갈 수도 없으니, 경로를 "오른쪽 3, 위 2, 오른쪽 1"처럼 짧은 명령어로 압축해 두면 실제 미로에서 망설이지 않아요.' },
      { title: '가까운 곳부터', body: '두 곳만 먼저 도착하면 되고 같은 목적지에 둘 다 갈 수 있으니, 상대와 다른 곳을 고를 필요는 없어요. 입구에서 가장 짧은 경로의 목적지부터 노리는 것이 실수를 줄여요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '라비린스 류 미로 보드게임', players: '2–4명', alike: '미로 속에서 정해진 목적지를 찾아가요.', differs: '미로가 보이는 상태에서 길을 바꿔 가며 진행해요.' },
    { name: '오버레이 퍼즐', players: '1명', alike: '여러 장의 투명한 그림을 겹쳐야 전체 모양이 보여요.', differs: '실제로 겹쳐 볼 수 있고, 미로를 걷지 않아요.' },
  ],
  note: '라운드가 몇 번이었는지, 미로의 크기는 확인하지 못했어요.',
}, {
  meta: {
    title: 'Triple Maze rules — University War 2, final game 1',
    description: 'The rules of Triple Maze (삼중 미로) from University War season 2’s final: one maze split into red, blue and green wall maps, five destinations each made of three colours, two minutes with the maps, an unmarked real maze at ten seconds a step, no turning back, first to two destinations.',
    keywords: ['Triple Maze', 'University War 2 final', 'maze memory game', '대학전쟁2 삼중 미로'],
  },
  title: 'Triple Maze — University War 2, final game 1',
  name: 'Triple Maze (삼중 미로)',
  lead: 'One maze is split into three maps, one each for its red, blue and green walls. Combine them in your head to find a destination, then walk the unmarked real maze to it.',
  summary: 'Merge three colour maps of one maze in your head, then find destinations in the real, unmarked maze.',
  setup: [
    { type: 'list', items: [
      '**Players**: the two finalists, one player entering per turn.',
      '**Maps**: three maps of the same maze, showing only its red, blue or green walls.',
      '**Destinations**: five, each a shape formed by walls of all three colours, occurring only once in the combined maze.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Study (2 min)', body: 'On your turn, look at the three maps for two minutes to find a destination and memorise the way.' },
      { title: 'Enter', body: 'Walk the real maze, which has no markings: ten seconds per square, no going back.' },
      { title: 'Arrive', body: 'Call "arrived" where you think the destination is.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**The first to reach two** of the five destinations wins.',
      'The final goes to **the first team to win two games**.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'A correct arrival ends your turn; a destination already reached by the other side can be reached again.',
      'Touching a wall or calling a wrong arrival ends the turn.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Triple Maze asks for **mental overlay of three maps** and **memory of a route to be walked**, both at once.' },
    { type: 'cards', items: [
      { title: 'Destination first', body: 'A destination is a shape made by three colours, invisible on any single map. Spend the first part of the two minutes merging maps to pin it down, the rest learning the way.' },
      { title: 'Learn the route as words', body: 'At ten seconds a step with no turning back, compress the path into short commands — "right 3, up 2, right 1" — so the walk is hesitation-free.' },
      { title: 'Nearest first', body: 'Only two are needed and both sides may use the same destination, so there is no need to avoid the opponent’s; go for the shortest route first.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Labyrinth-style maze games', players: '2–4', alike: 'Navigate a maze to set destinations.', differs: 'The maze is visible and changes as you play.' },
    { name: 'Overlay puzzles', players: '1', alike: 'Several transparent images reveal a whole only when stacked.', differs: 'You can physically stack them, and nobody walks a maze.' },
  ],
  note: 'The number of rounds and the maze size could not be confirmed.',
});

export const equationLandGrab = uwGame({ season: S, slug: 'equation-land-grab', kind: 'final', when: final(2), episode: R4, page: 5, related: ['equationTower', 'equationSignal', 'wallgo'] }, {
  meta: {
    title: '수식 땅따먹기 규칙 — 대학전쟁2 결승 2라운드, 수식으로 넓히는 13×13 땅',
    description: '대학전쟁 시즌2 결승 2라운드 수식 땅따먹기의 규칙을 정리했어요. 13×13 판, 1–6을 두 번까지와 연산 기호 무제한, 세 칸 이상 직선 수식, 시작이나 끝은 내 땅, 장애물과 상대 땅 통과 금지, 칸당 1점, 2분 제한, 50점 선승까지.',
    keywords: ['수식 땅따먹기', '대학전쟁2 수식 땅따먹기', '대학전쟁2 결승', '땅따먹기 게임', '대학전쟁 시즌2'],
  },
  title: '수식 땅따먹기 — 대학전쟁2 결승 2라운드',
  name: '수식 땅따먹기',
  lead: '13×13 판에 목표 숫자가 되는 수식을 한 칸에 한 글자씩 써 넣어요. 수식이 지나간 칸은 내 땅이 되고, 내 땅에서 시작하거나 끝나는 수식만 쓸 수 있어요.',
  summary: '목표 숫자를 만드는 수식을 판에 직선으로 써 넣어 땅을 넓히는 결승전. 50칸 먼저.',
  setup: [
    { type: 'list', items: [
      '**인원**: 결승 두 팀.',
      '**판**: 가로 13칸, 세로 13칸. 장애물이 있어요.',
      '**재료**: 숫자 1–6(한 수식에 각각 최대 두 번)과 연산 기호 +, −, ×, ÷, ^, √, (, ), !(무제한).',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '수식 만들기', body: '타깃 넘버가 되는 수식을 만들어요. 숫자를 붙여 두 자리 이상으로 쓸 수는 없어요.' },
      { title: '써 넣기', body: '수식을 세 칸 이상 직선으로, 왼쪽에서 오른쪽 또는 위에서 아래로 읽히게 놓아요.' },
      { title: '땅 얻기', body: '수식이 놓인 칸이 내 땅이 되고, 한 칸에 1점이에요.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['**50점을 먼저** 얻은 팀이 이겨요.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      '수식의 **시작이나 끝 중 하나는 반드시 내 땅**이어야 해요.',
      '장애물이나 상대 땅을 지나는 수식은 놓을 수 없어요.',
      '한 차례 2분 안에 수식 작성과 호명을 모두 끝내야 해요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '수식 땅따먹기는 **긴 수식이 곧 넓은 땅**인 게임이에요. 칸당 1점이니, 같은 값을 만들더라도 기호를 많이 써서 길게 늘이는 것이 이득이에요.' },
    { type: 'cards', items: [
      { title: '길이를 늘리는 기호', body: '괄호, 팩토리얼, 루트는 값을 거의 바꾸지 않고 칸을 늘리는 도구가 돼요. 예를 들어 (3)이나 √(4)처럼 값은 같거나 작게 바뀌면서 칸만 늘어나요. 숫자는 두 번까지라도 기호는 무제한이라는 점을 최대한 쓰는 게임이에요.' },
      { title: '내 땅에서 뻗어 나가기', body: '시작이나 끝이 내 땅이어야 하니, 땅은 덩어리로 자라요. 상대 땅은 지나갈 수 없으므로, 상대가 뻗어 나갈 방향을 내 땅으로 먼저 막는 것이 수비예요.' },
      { title: '읽는 방향의 제약', body: '수식은 왼쪽→오른쪽, 위→아래로만 읽혀요. 내 땅의 왼쪽이나 위쪽으로 넓히려면 수식이 내 땅에서 "끝나도록" 거꾸로 설계해야 해요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '이퀘이트 (Equate, 수학 스크래블)', players: '2–4명', alike: '판에 숫자와 기호를 직선으로 놓아 맞는 식을 만들고 칸 점수를 얻어요.', differs: '목표 숫자 없이 성립하는 등식을 만들고, 영역을 따지지 않아요.' },
    { name: '벽바둑 (PUZZLTHINK)', players: '2명', alike: '판 위의 영역을 넓히고 상대의 확장을 막는 땅따먹기예요.', differs: '수식이 아니라 말과 벽으로 영역을 만들어요.' },
  ],
  note: '타깃 넘버가 어떻게 주어지는지(차례마다 공개인지)는 정리 자료에 자세히 나오지 않았어요.',
}, {
  meta: {
    title: 'Equation Land Grab rules — University War 2, final game 2',
    description: 'The rules of Equation Land Grab (수식 땅따먹기) from University War season 2’s final: a 13×13 board, digits 1–6 up to twice and unlimited symbols, straight equations of three or more squares, starting or ending on your land, no crossing obstacles or enemy land, a point per square, two minutes a turn, first to 50.',
    keywords: ['Equation Land Grab', 'University War 2 final', 'math territory game', '대학전쟁2 수식 땅따먹기'],
  },
  title: 'Equation Land Grab — University War 2, final game 2',
  name: 'Equation Land Grab (수식 땅따먹기)',
  lead: 'Write an equation for the target number onto a 13×13 board, one symbol per square. The squares it covers become yours, and every equation must start or end on your land.',
  summary: 'Grow territory by writing target equations in straight lines on the board; first to 50 squares.',
  setup: [
    { type: 'list', items: [
      '**Players**: the two finalists.',
      '**Board**: 13×13 with obstacles.',
      '**Material**: digits 1–6 (each at most twice per equation) and unlimited +, −, ×, ÷, ^, √, (, ) and !.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Build', body: 'Make an equation for the target number; digits cannot be joined into larger numbers.' },
      { title: 'Write', body: 'Lay it in a straight line of three or more squares, reading left to right or top to bottom.' },
      { title: 'Claim', body: 'Its squares become your land, a point each.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['**The first team to 50** wins.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      '**The start or the end must be on your own land.**',
      'Equations may not cross obstacles or enemy land.',
      'Writing and announcing must both be done within two minutes a turn.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'In Equation Land Grab **a long equation is a big territory**: a point per square rewards stretching the same value with extra symbols.' },
    { type: 'cards', items: [
      { title: 'Symbols that add length', body: 'Brackets, roots and factorials can lengthen an equation while barely changing its value — (3), √(4) and the like. Digits are capped at two uses, symbols are not: exploit that.' },
      { title: 'Grow from your land', body: 'Every equation touches your land at one end, so territory grows in blobs. Enemy land blocks you, so claiming the squares they want to grow into is defence.' },
      { title: 'Reading direction', body: 'Equations read only left-to-right or top-to-bottom; to grow left of or above your land, design the equation to end on it.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Equate (maths Scrabble)', players: '2–4', alike: 'Place digits and symbols in lines on a board to form equations and score squares.', differs: 'Any true equation counts, with no target or territory.' },
    { name: 'Wall Go (PUZZLTHINK)', players: '2', alike: 'A territory game of growing your area and blocking theirs.', differs: 'Territory comes from pieces and walls, not equations.' },
  ],
  note: 'How the target number is given (a new one each turn or otherwise) is not detailed in the written rules.',
});
