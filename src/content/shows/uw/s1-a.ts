// 대학전쟁 season 1, rounds 1–2: 전자 두뇌, 소수 체크, 300, 수식 양궁, 퍼펙트 넘버, 밸런스 게임, 시그널 수사, 픽셀 넘버.
import { eps, round, uwGame } from './shared';

const S = 1 as const;

export const electronicBrain = uwGame({ season: S, slug: 'electronic-brain', kind: 'selection', when: round(1), episode: eps(1), page: 1, related: ['equationSignal', 'equationTower', 'nemoCount'] }, {
  meta: {
    title: '전자 두뇌 규칙 — 대학전쟁 시즌1 1회전 에이스 선발전, 세 자리 수 10개 암산',
    description: '쿠팡플레이 대학전쟁 시즌1 1회전 에이스 선발전 전자 두뇌의 규칙을 정리했어요. 화면에 뜨는 세 자리 수 10개를 머릿속으로 더해 답을 입력하고, 학교마다 가장 먼저 맞힌 한 명이 에이스가 되는 방식과 암산을 빠르게 하는 요령까지.',
    keywords: ['전자 두뇌', '대학전쟁 전자 두뇌', '대학전쟁 에이스 선발전', '대학전쟁 1회전', '대학전쟁 시즌1', '암산 게임'],
  },
  title: '전자 두뇌 — 대학전쟁 시즌1 1회전 에이스 선발전',
  name: '전자 두뇌',
  lead: '화면에 세 자리 수 열 개가 지나가요. 종이도 계산기도 없이 그 합을 가장 먼저 입력한 사람이 학교의 에이스가 돼요.',
  summary: '세 자리 수 10개를 암산으로 더해, 학교마다 가장 먼저 맞힌 사람이 에이스가 되는 선발전.',
  setup: [
    { type: 'list', items: [
      '**인원**: 남아 있는 모든 학교의 모든 참가자가 각자 풀어요.',
      '**장소**: 학교마다 따로 있는 베이스. 문제는 베이스의 화면으로 나와요.',
      '**준비물**: 없음. 계산은 머릿속으로만 해요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '문제 공개', body: '세 자리 수 열 개가 화면에 제시돼요.' },
      { title: '암산과 입력', body: '열 개를 모두 더한 값을 정답으로 입력해요. 같은 베이스의 팀원끼리 계산에 관한 말을 주고받는 것은 금지예요.' },
      { title: '메인 홀로', body: '정답을 맞힌 사람은 메인 홀로 나가요. 학교마다 가장 먼저 나온 한 명이 그 회전의 에이스예요.' },
      { title: '종료', body: '모든 참가자가 정답을 입력하면 끝나요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '학교마다 **가장 먼저 정답을 낸 한 명**이 에이스로 뽑혀요.',
      '전체 1등은 이어지는 에이스 매치에서 상대 학교의 에이스를 직접 지목해요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['베이스 안에서 계산과 관련된 대화를 하면 안 돼요. 풀이는 각자의 머리로만 해요.'] },
  ],
  analysis: [
    { type: 'p', text: '전자 두뇌는 **순수한 덧셈 속도** 경쟁이에요. 다만 세 자리 수 열 개를 한 번에 붙잡고 있기는 어렵기 때문에, 기억 부담을 줄이는 쪽이 빨라요.' },
    { type: 'cards', items: [
      { title: '자리별로 나눠 더하기', body: '백의 자리만 먼저 모두 더하고, 십의 자리, 일의 자리 순으로 더해 마지막에 합치면 중간에 들고 있어야 할 수가 작아져요. 열 개의 백의 자리 합은 많아야 90이라 외우기 쉬워요.' },
      { title: '짝 지어 10 만들기', body: '일의 자리에서 3과 7, 4와 6처럼 합이 10이 되는 짝을 먼저 묶으면 받아올림을 한 번에 처리할 수 있어요.' },
      { title: '검산보다 입력 속도', body: '틀려도 다시 낼 수 있는지는 정리 자료에 나오지 않아요. 한 번의 실수가 순위를 크게 바꿀 수 있으니, 끝자리만 다시 확인하는 짧은 검산이 현실적인 타협이에요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '플래시 암산', players: '1명 이상', alike: '화면에 잠깐씩 나오는 여러 자리 수를 머릿속으로 더해 합을 답해요.', differs: '플래시 암산은 수가 한 개씩 빠르게 지나가고, 전자 두뇌는 열 개가 함께 제시돼요.' },
    { name: '넘버 체인 류 계산 퍼즐', players: '1명', alike: '빠르고 정확한 사칙연산이 핵심이에요.', differs: '혼자 푸는 퍼즐이라 순위가 걸려 있지 않아요.' },
  ],
  note: '문제 수가 한 판인지 여러 판인지, 오답을 냈을 때 다시 도전할 수 있는지는 확인하지 못했어요.',
}, {
  meta: {
    title: 'Electronic Brain rules — University War season 1, round 1 ace selection',
    description: 'The rules of Electronic Brain (전자 두뇌) from Coupang Play’s University War season 1: add ten three-digit numbers in your head, the first correct player from each university becomes its ace, plus tips for faster mental addition.',
    keywords: ['Electronic Brain', 'University War', 'University War ace selection', 'mental arithmetic game'],
  },
  title: 'Electronic Brain — University War season 1, round 1 ace selection',
  name: 'Electronic Brain (전자 두뇌)',
  lead: 'Ten three-digit numbers appear on screen. With no paper or calculator, the first to enter their sum becomes the university’s ace.',
  summary: 'Add ten three-digit numbers in your head; the first correct player from each university is its ace.',
  setup: [
    { type: 'list', items: [
      '**Players**: every remaining player, each solving alone.',
      '**Place**: each university’s own base, with the problem on a screen.',
      '**Equipment**: none; all arithmetic is mental.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'The problem', body: 'Ten three-digit numbers are shown.' },
      { title: 'Add and enter', body: 'Enter the sum of all ten. Teammates in the same base may not talk about the calculation.' },
      { title: 'To the main hall', body: 'A correct answer sends you to the main hall; the first to arrive from each university is its ace for the round.' },
      { title: 'End', body: 'The game ends when everyone has entered the right answer.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'From each university, **the first correct player** becomes the ace.',
      'The overall fastest player picks the opposing ace in the ace match that follows.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['No talk about the calculation inside a base: everyone works alone.'] },
  ],
  analysis: [
    { type: 'p', text: 'Electronic Brain is **a pure race of addition**. Holding ten three-digit numbers at once is hard, so whoever lightens the memory load wins.' },
    { type: 'cards', items: [
      { title: 'Add by place value', body: 'Sum the hundreds digits first, then the tens, then the units, and combine at the end. Ten hundreds digits add to at most 90, an easy number to hold.' },
      { title: 'Make tens', body: 'Pair units that make ten (3 and 7, 4 and 6) to handle carries in one go.' },
      { title: 'Speed over full checks', body: 'Whether a wrong answer may be retried is not recorded; one slip can cost the ace slot, so a quick check of the last digit is a sensible compromise.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Flash Anzan', players: '1+', alike: 'Add numbers shown on a screen in your head.', differs: 'Numbers flash one at a time; here all ten are shown together.' },
    { name: 'Arithmetic puzzles', players: '1', alike: 'Fast, accurate arithmetic is the whole game.', differs: 'Solo puzzles have no ranking at stake.' },
  ],
  note: 'Whether there was one problem or several, and whether a wrong answer could be retried, could not be confirmed.',
});

export const primeCheck = uwGame({ season: S, slug: 'prime-check', kind: 'ace', when: round(1), episode: eps(1), page: 1, related: ['nemoCount', 'equationSignal', 'colorlink'] }, {
  meta: {
    title: '소수 체크 규칙 — 대학전쟁 시즌1 1회전 에이스 매치, 숫자 큐브 판에서 소수 찾기',
    description: '대학전쟁 시즌1 1회전 에이스 매치 소수 체크의 규칙을 정리했어요. 숫자 큐브 25개로 된 판, 30초씩 번갈아 소수 말하기, 맞히면 1점과 한 번 더, 가운데 숨은 히든 소수 3점, 6점 선승 3판 2선승과 베네핏까지.',
    keywords: ['소수 체크', '대학전쟁 소수 체크', '대학전쟁 에이스 매치', '대학전쟁 1회전', '소수 찾기 게임'],
  },
  title: '소수 체크 — 대학전쟁 시즌1 1회전 에이스 매치',
  name: '소수 체크',
  lead: '숫자 큐브 25개가 놓인 판에서, 번갈아 가며 소수를 찾아 말해요. 맞히는 동안은 계속 말할 수 있어요.',
  summary: '숫자 큐브 판에서 번갈아 소수를 찾아 말하는 1:1 대결. 가운데 숨은 소수는 3점.',
  setup: [
    { type: 'list', items: [
      '**인원**: 1:1. 선발전 1등이 다른 학교 에이스 중 한 명을 지목해요.',
      '**판**: 숫자 큐브 25개. 가운데 물음표 큐브 하나는 숫자가 가려진 "히든 소수"예요.',
      '**라운드**: 최대 3라운드. 라운드마다 숫자의 범위가 바뀌어요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '선후 정하기', body: '1라운드는 선발전 1등이, 그다음 라운드부터는 직전 라운드에서 진 사람이 선후를 골라요.' },
      { title: '30초 차례', body: '자기 차례에 30초 안에 판에서 소수 하나를 찾아 말해요.' },
      { title: '맞히면 계속', body: '정답이면 1점을 얻고 같은 제한 시간으로 한 번 더 말할 수 있어요.' },
      { title: '틀리면 넘김', body: '틀리거나 시간 안에 말하지 못하면 감점 없이 바로 상대 차례가 돼요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**6점을 먼저** 얻으면 그 라운드를 이겨요. **두 라운드를 먼저** 이기면 에이스 매치 승리예요.',
      '이긴 학교는 메인 매치에서 쓸 베네핏을 받아요. 시즌1 1회전의 베네핏은 메인 매치 문제 5개를 2분 먼저 보는 권리였어요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '가운데 물음표 큐브의 히든 소수를 맞히면 **3점**이에요.',
      '오답에는 감점이 없어요. 대신 차례가 넘어가요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '소수 체크는 **소수 판정 속도와 차례 관리**의 게임이에요. 오답 벌칙이 없으니 모르는 수를 던져 보는 것도 가능하지만, 그러면 상대에게 연속 득점의 기회를 줘요.' },
    { type: 'cards', items: [
      { title: '쉬운 소수부터 쓸어 담기', body: '맞히는 동안 차례가 이어지므로, 확신이 있는 소수를 연달아 말하는 것이 가장 큰 점수원이에요. 판을 처음 볼 때 확실한 소수의 목록을 머릿속에 만들어 두면 차례가 왔을 때 빠르게 쏟아낼 수 있어요.' },
      { title: '애매한 수는 상대에게', body: '7, 11, 13로 나누어 봐야 알 수 있는 수는 시간이 들어요. 남은 소수가 판정하기 어려운 수뿐이라면 상대 차례에도 같은 어려움이 넘어가요.' },
      { title: '히든 소수는 3점', body: '6점 선승에서 3점은 절반이에요. 범위가 바뀌는 라운드마다 가려진 큐브에 들어갈 후보를 줄여 두면 막판 역전 수단이 돼요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '소수 빙고·소수 찾기 놀이', players: '2명 이상', alike: '숫자판에서 소수를 골라내는 수학 놀이예요.', differs: '보통은 동시에 표시하는 방식이고, 차례를 이어 가는 규칙이 없어요.' },
    { name: '보글 (Boggle)', players: '2명 이상', alike: '정해진 판에서 조건에 맞는 것을 남보다 많이 찾아내요.', differs: '보글은 글자판에서 단어를 찾고, 모두가 동시에 적어요.' },
  ],
  note: '라운드별 숫자 범위와 큐브 배치는 확인하지 못했어요.',
}, {
  meta: {
    title: 'Prime Check rules — University War season 1, round 1 ace match',
    description: 'The rules of Prime Check (소수 체크) from University War season 1: a board of 25 number cubes, 30-second turns naming primes, a correct answer scores and keeps the turn, a hidden centre prime worth 3, first to 6 in a best of three.',
    keywords: ['Prime Check', 'University War ace match', 'prime number game', '대학전쟁 소수 체크'],
  },
  title: 'Prime Check — University War season 1, round 1 ace match',
  name: 'Prime Check (소수 체크)',
  lead: 'On a board of 25 number cubes, players take turns naming primes, and keep going as long as they are right.',
  summary: 'A one-on-one race to name primes on a cube board; the hidden centre prime is worth 3.',
  setup: [
    { type: 'list', items: [
      '**Players**: 1:1; the selection winner picks one rival ace.',
      '**Board**: 25 number cubes; a question-mark cube in the middle hides a "hidden prime".',
      '**Rounds**: up to three, with a different number range each round.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Order', body: 'The selection winner chooses for round 1; afterwards the loser of the previous round chooses.' },
      { title: '30-second turns', body: 'Name one prime on the board within 30 seconds.' },
      { title: 'Right: go again', body: 'A prime scores 1 and you get another turn with the same time limit.' },
      { title: 'Wrong: pass', body: 'A wrong or missing answer costs nothing but passes the turn.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**First to 6** takes the round; **two rounds** win the ace match.',
      'The winning university gets a benefit for the main match; in round 1 it was seeing five of the main match’s problems two minutes early.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Naming the hidden prime under the centre cube scores **3**.',
      'Wrong answers carry no penalty other than losing the turn.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Prime Check is about **fast primality tests and turn control**. With no penalty, guessing is possible, but a miss hands the opponent a run of points.' },
    { type: 'cards', items: [
      { title: 'Bank the easy ones', body: 'A turn lasts as long as you are right, so a streak of sure primes is the biggest source of points. Build a mental list of certain primes the moment the board appears.' },
      { title: 'Leave the awkward ones', body: 'Numbers that need checking against 7, 11 or 13 take time; if only those remain, the opponent faces the same difficulty.' },
      { title: 'Three points hidden', body: 'In a race to 6, three is half. Narrowing the hidden cube’s candidates each round gives a late comeback.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Prime-hunting classroom games', players: '2+', alike: 'Pick out primes on a grid of numbers.', differs: 'Usually played simultaneously, with no turn-keeping rule.' },
    { name: 'Boggle', players: '2+', alike: 'Find more qualifying items on a fixed board than your rivals.', differs: 'Words on a letter grid, written simultaneously.' },
  ],
  note: 'The number ranges per round and the cube layout could not be confirmed.',
});

export const threeHundred = uwGame({ season: S, slug: '300', kind: 'main', when: round(1), episode: eps(1, 2), page: 1, related: ['equationSignal', 'equationTower', 'sudoku'] }, {
  meta: {
    title: '300 규칙 — 대학전쟁 시즌1 1회전 메인 매치, 연산 문제 300개 오답 0 만들기',
    description: '대학전쟁 시즌1 1회전 메인 매치 300의 규칙을 정리했어요. 연산 문제 300개, 다 채워야만 알려 주는 오답 개수, 확인할 때마다 드는 10초, 오답 0을 먼저 만든 세 팀 통과와 하위 두 팀 데스 매치, 그리고 팀 분업 전략까지.',
    keywords: ['대학전쟁 300', '300 게임', '대학전쟁 메인 매치', '대학전쟁 1회전', '대학전쟁 시즌1'],
  },
  title: '300 — 대학전쟁 시즌1 1회전 메인 매치',
  name: '300',
  lead: '연산 문제 300개를 팀이 나눠 풀어요. 답을 전부 채워야만 몇 개가 틀렸는지 알려 주고, 어느 문제가 틀렸는지는 알려 주지 않아요.',
  summary: '300문제를 모두 채워야 오답 개수만 알려 주는 팀 계산 경주. 오답 0을 먼저 만든 세 팀이 통과.',
  setup: [
    { type: 'list', items: [
      '**인원**: 남은 다섯 학교, 학교당 4명이 한 팀.',
      '**문제**: 연산 문제 300개.',
      '**입력**: 무대 가운데 태블릿 한 대. 한 페이지에 답 30개, 모두 10페이지예요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '풀이', body: '팀원들이 문제를 나눠 풀어요. 풀이 시간과 제출 횟수에는 제한이 없어요.' },
      { title: '전부 입력', body: '300칸을 하나도 빠짐없이 채워야 제출할 수 있어요. 한 칸이라도 비어 있으면 오답 개수를 볼 수 없어요.' },
      { title: '오답 개수 확인', body: '제출하면 틀린 개수만 공개돼요. 공개와 재입력 대기에 10초가 걸려요.' },
      { title: '고치고 다시', body: '틀린 문제를 찾아 고친 뒤 다시 제출해요. 오답 0이 나올 때까지 반복해요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**오답 0을 먼저 만든 세 팀**이 다음 회전으로 가요.',
      '남은 두 팀은 탈락 후보가 되어 데스 매치를 치러요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '에이스 매치를 이긴 팀은 베네핏으로 **문제 5개를 2분 먼저** 볼 수 있었어요.',
      '어느 문제가 틀렸는지는 알려 주지 않아요. 개수만 알려 줘요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '300은 계산 실력보다 **오류를 찾는 절차**가 승부를 가르는 게임이에요. 300문제 중 한 개만 틀려도 통과할 수 없고, 시스템은 위치를 알려 주지 않아요.' },
    { type: 'cards', items: [
      { title: '처음부터 이중 확인', body: '틀린 개수가 1이라는 걸 알아도 300개를 다시 볼 수는 없어요. 처음 풀 때 두 사람이 같은 문제를 따로 풀어 비교하면 시간은 들지만 나중의 수색 비용이 크게 줄어요.' },
      { title: '제출을 탐색 도구로', body: '제출할 때마다 오답 개수를 알려 주므로, 의심 가는 답 몇 개를 바꿔 다시 제출하면 개수 변화로 어느 쪽이 틀렸는지 좁힐 수 있어요. 한 번에 10초가 드니 몇 번까지 쓸지 계산해야 해요.' },
      { title: '입력도 오류의 원인', body: '태블릿은 하나고 300칸을 손으로 옮겨 적어요. 계산이 맞아도 입력에서 틀릴 수 있으니, 입력하는 사람과 불러 주는 사람을 나누는 편이 안전해요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '마스터마인드 (Mastermind)', players: '2명', alike: '"몇 개가 맞았는지"라는 개수 정보만으로 틀린 곳을 좁혀 가요.', differs: '마스터마인드는 계산 없이 색 조합을 맞히는 추리 게임이에요.' },
    { name: '계산 릴레이', players: '팀', alike: '여러 사람이 문제를 나눠 빨리 정확하게 푸는 팀 경주예요.', differs: '보통은 문제마다 바로 채점돼 어디가 틀렸는지 알 수 있어요.' },
  ],
  note: '문제의 종류(사칙연산의 범위)는 확인하지 못했어요.',
}, {
  meta: {
    title: '300 rules — University War season 1, round 1 main match',
    description: 'The rules of 300 from University War season 1: three hundred arithmetic problems, an error count shown only once every answer is filled in, ten seconds per check, the first three teams to zero errors go through.',
    keywords: ['University War 300', 'University War main match', 'team arithmetic game', '대학전쟁 300'],
  },
  title: '300 — University War season 1, round 1 main match',
  name: '300',
  lead: 'A team splits three hundred arithmetic problems. Only when every answer is filled in does it learn how many are wrong — never which.',
  summary: 'A team race through 300 problems where only the number of errors is revealed; the first three teams to zero go through.',
  setup: [
    { type: 'list', items: [
      '**Players**: the five universities, four per team.',
      '**Problems**: 300 arithmetic questions.',
      '**Entry**: one tablet in the middle of the stage, 30 answers per page, ten pages.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Solve', body: 'Split the problems; time and submissions are unlimited.' },
      { title: 'Fill everything', body: 'All 300 boxes must be filled; with any blank, no error count is shown.' },
      { title: 'Error count', body: 'A submission reveals only the number of wrong answers; showing it and unlocking re-entry takes ten seconds.' },
      { title: 'Fix and resubmit', body: 'Find and correct the mistakes, then submit again until the count is zero.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**The first three teams to reach zero errors** go to the next round.',
      'The last two become candidates for elimination and play the death match.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'The ace-match winner’s benefit was **seeing five problems two minutes early**.',
      'Which answers are wrong is never shown, only how many.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '300 is decided less by arithmetic than by **the procedure for finding errors**: a single wrong answer out of 300 blocks you, and the system never says where.' },
    { type: 'cards', items: [
      { title: 'Double-check from the start', body: 'Knowing one answer is wrong does not let you re-read 300. Having two people solve each problem independently costs time up front but saves the search later.' },
      { title: 'Submissions as a probe', body: 'Each submission reports the count, so changing a few suspect answers and resubmitting narrows down which were wrong. At ten seconds each, decide how many probes to spend.' },
      { title: 'Typing errors count too', body: 'One tablet, 300 answers typed by hand: correct work can still be mis-entered. Splitting caller and typist is safer.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Mastermind', players: '2', alike: 'Narrow down mistakes from "how many are right" counts alone.', differs: 'It is a pure deduction game with colours, no arithmetic.' },
    { name: 'Arithmetic relays', players: 'Teams', alike: 'A team splits problems to solve quickly and accurately.', differs: 'Answers are usually marked one by one, so mistakes are visible.' },
  ],
  note: 'The kind of arithmetic (which operations, how large) could not be confirmed.',
});

export const equationArchery = uwGame({ season: S, slug: 'equation-archery', kind: 'death', when: round(1), episode: eps(2), page: 1, related: ['equationSignal', 'equationTower', 'nemoCount'] }, {
  meta: {
    title: '수식 양궁 규칙 — 대학전쟁 시즌1 1회전 데스 매치, 네 숫자로 과녁의 수 만들기',
    description: '대학전쟁 시즌1 1회전 데스 매치 수식 양궁의 규칙을 정리했어요. 두 팀이 두 장씩 낸 숫자 네 개, 거듭제곱·루트·팩토리얼까지 쓰는 연산, 벨과 3초 선언, 과녁 색깔별 1–5점, 같은 색 세 칸 보너스와 25점 선승까지.',
    keywords: ['수식 양궁', '대학전쟁 수식 양궁', '대학전쟁 데스 매치', '대학전쟁 1회전', '수식 만들기 게임'],
  },
  title: '수식 양궁 — 대학전쟁 시즌1 1회전 데스 매치',
  name: '수식 양궁',
  lead: '두 팀이 고른 숫자 네 개와 연산 기호로, 양궁 과녁에 적힌 수를 먼저 만들어 맞혀요. 가운데로 갈수록 점수가 높아요.',
  summary: '두 팀이 낸 숫자 네 개로 과녁의 수를 만드는 계산 대결. 25점을 먼저 얻으면 생존.',
  setup: [
    { type: 'list', items: [
      '**인원**: 메인 매치 하위 두 팀.',
      '**숫자 카드**: 팀마다 1–6 카드 두 세트.',
      '**연산 기호**: 더하기, 빼기, 곱하기, 나누기, 거듭제곱, 루트, 괄호, 팩토리얼.',
      '**과녁**: 색깔별로 점수가 다른 원 위에 목표 수(타깃 넘버)가 적혀 있어요.',
    ] },
    { type: 'table', head: ['과녁 색', '점수'], rows: [['흰색', '1점'], ['검은색', '2점'], ['파란색', '3점'], ['빨간색', '4점'], ['노란색', '5점']] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '숫자 공개', body: '두 팀이 각자 숫자 카드 두 장을 골라 상대에게 보여 줘요. 이렇게 모인 네 숫자가 재료예요.' },
      { title: '수식 만들기', body: '네 숫자와 연산 기호로 과녁에 있는 수를 만들어요. 숫자와 기호는 여러 번 써도 되고, 기호의 개수에도 제한이 없어요. 분수 꼴로 적어도 돼요.' },
      { title: '벨', body: '완성한 팀은 벨을 누르고 3초 안에 어떤 수를 만들었는지 말한 뒤, 칠판을 들어 수식을 보여 줘요.' },
      { title: '득점', body: '맞으면 그 과녁 원의 점수를 얻어요.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['**25점을 먼저** 얻은 팀이 다음 회전으로 가고, 진 팀은 탈락해요.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      '숫자 카드는 한 자리 수로만 써요. 1과 2를 붙여 12로 쓰는 것은 안 돼요.',
      '같은 색 원 안에서 서로 붙어 있는 타깃 넘버 세 개를 맞히면 **보너스 2점**이에요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '수식 양궁은 **재료를 상대와 공유하는 계산 경주**예요. 내가 낸 두 숫자가 상대에게도 재료가 되므로, 어떤 숫자를 내느냐부터 전략이에요.' },
    { type: 'cards', items: [
      { title: '반복 사용이 열어 주는 수', body: '숫자를 여러 번 쓸 수 있고 거듭제곱과 팩토리얼까지 허용되니, 네 숫자만으로도 만들 수 있는 수가 매우 많아요. 3! = 6, 4! = 24, 5! = 120 같은 값을 손에 쥐고 있으면 큰 수에 빨리 다가가요.' },
      { title: '높은 점수 vs 빠른 점수', body: '노란색 원은 5점이지만 만들기 어려운 수일 수 있어요. 낮은 점수 원 세 개를 같은 색으로 이어 보너스를 노리는 길도 있어, 과녁 전체를 보고 순서를 정해야 해요.' },
      { title: '3초 규칙', body: '벨을 누른 뒤 3초 안에 수를 말해야 하므로, 수식이 머릿속에만 있으면 안 되고 칠판에 정리돼 있어야 해요. 팀원 사이의 분업(계산과 기록)이 속도를 좌우해요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '24 게임 (24 Game)', players: '1명 이상', alike: '주어진 숫자 네 개와 사칙연산으로 목표 수를 먼저 만드는 게임이에요.', differs: '24 게임은 목표가 늘 24이고 숫자를 한 번씩만 써요.' },
    { name: '수식 신호등 (PUZZLTHINK)', players: '2명', alike: '숫자와 기호로 수식을 만들어 조건을 맞추는 계산 대결이에요.', differs: '과녁이나 점수판 없이, 수식의 값이 신호 조건을 만족하는지를 겨뤄요.' },
  ],
  note: '한 판에서 숫자를 몇 번 다시 고르는지, 정답이 틀렸을 때의 벌칙은 확인하지 못했어요.',
}, {
  meta: {
    title: 'Equation Archery rules — University War season 1, round 1 death match',
    description: 'The rules of Equation Archery (수식 양궁) from University War season 1: four numbers chosen by two teams, operations up to powers, roots and factorials, buzz and call within three seconds, target rings worth 1–5, a three-in-a-colour bonus, first to 25.',
    keywords: ['Equation Archery', 'University War death match', 'make the number game', '대학전쟁 수식 양궁'],
  },
  title: 'Equation Archery — University War season 1, round 1 death match',
  name: 'Equation Archery (수식 양궁)',
  lead: 'From four numbers picked by both teams and a set of operations, be first to make the numbers printed on an archery target. The closer to the centre, the more points.',
  summary: 'Make target numbers from four shared digits; first team to 25 survives.',
  setup: [
    { type: 'list', items: [
      '**Players**: the two lowest teams of the main match.',
      '**Number cards**: two sets of 1–6 per team.',
      '**Operations**: +, −, ×, ÷, powers, roots, brackets and factorials.',
      '**Target**: rings of different colours and points, each printed with target numbers.',
    ] },
    { type: 'table', head: ['Ring', 'Points'], rows: [['White', '1'], ['Black', '2'], ['Blue', '3'], ['Red', '4'], ['Yellow', '5']] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Reveal numbers', body: 'Each team picks two number cards and shows them to the other; the four numbers are shared ingredients.' },
      { title: 'Build', body: 'Make a number on the target from the four numbers and the operations. Numbers and operations may be reused, any number of operations is allowed, and fractions may be written.' },
      { title: 'Bell', body: 'Ring the bell, say the number within three seconds and hold up the board with the equation.' },
      { title: 'Score', body: 'A correct equation scores that ring’s points.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['**The first team to 25** goes through; the other is eliminated.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Cards are single digits only: 1 and 2 cannot be joined into 12.',
      'Hitting three adjacent targets in the same colour ring earns **2 bonus points**.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Equation Archery is **an arithmetic race with shared ingredients**: the two numbers you reveal feed the opponent too, so choosing them is already strategy.' },
    { type: 'cards', items: [
      { title: 'Reuse opens everything', body: 'With reuse, powers and factorials allowed, four numbers reach a huge range. Keeping values like 3! = 6, 4! = 24 and 5! = 120 at hand closes in on large targets fast.' },
      { title: 'High points or quick points', body: 'A yellow ring pays 5 but may be hard; three linked low rings of one colour earn a bonus. Look at the whole target before choosing an order.' },
      { title: 'The three-second rule', body: 'You must call the number within three seconds of the bell, so the equation must already be on the board. Splitting calculation and writing within the team decides speed.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '24 Game', players: '1+', alike: 'Make a target from four numbers and arithmetic, faster than others.', differs: 'The target is always 24 and each number is used once.' },
    { name: 'Equation Traffic Light (PUZZLTHINK)', players: '2', alike: 'An arithmetic duel of building equations from numbers and symbols.', differs: 'No target board: you compete over whether an equation meets a signal condition.' },
  ],
  note: 'How often numbers are re-chosen in a game, and any penalty for a wrong call, could not be confirmed.',
});

export const perfectNumber = uwGame({ season: S, slug: 'perfect-number', kind: 'selection', when: round(2), episode: eps(3), page: 2, related: ['sudoku', 'binairo', 'nonogram'] }, {
  meta: {
    title: '퍼펙트 넘버 규칙 — 대학전쟁 시즌1 2회전 에이스 선발전, 일곱 문장을 모두 참으로',
    description: '대학전쟁 시즌1 2회전 에이스 선발전 퍼펙트 넘버의 규칙을 정리했어요. 일곱 개의 문장이 모두 참이 되도록 빈칸의 숫자를 채우는 자기 참조 논리 퍼즐의 진행 방식과, 이런 퍼즐을 푸는 순서까지.',
    keywords: ['퍼펙트 넘버', '대학전쟁 퍼펙트 넘버', '대학전쟁 에이스 선발전', '대학전쟁 2회전', '자기 참조 퍼즐'],
  },
  title: '퍼펙트 넘버 — 대학전쟁 시즌1 2회전 에이스 선발전',
  name: '퍼펙트 넘버',
  lead: '일곱 개의 문장에 빈칸이 있어요. 모든 문장이 동시에 참이 되는 숫자를 찾아 채우면 정답이에요.',
  summary: '일곱 문장이 모두 참이 되도록 빈칸의 숫자를 채우는 논리 퍼즐로 에이스를 뽑는 선발전.',
  setup: [
    { type: 'list', items: [
      '**인원**: 남은 학교의 모든 참가자가 각자 풀어요.',
      '**문제**: 빈칸이 있는 문장 일곱 개.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '문장 공개', body: '빈칸이 있는 일곱 문장이 화면에 나와요.' },
      { title: '빈칸 채우기', body: '일곱 문장이 하나도 빠짐없이 참이 되도록 각 빈칸에 들어갈 숫자를 찾아요.' },
      { title: '선발', body: '선발전 방식대로 학교마다 먼저 맞힌 사람이 에이스가 되고, 모두가 맞히면 끝나요.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['학교마다 **가장 먼저 정답을 낸 사람**이 에이스예요. 전체 1등이 에이스 매치 상대를 지목해요.'] },
  ],
  exceptions: [
    { type: 'list', items: ['정리 자료에 남은 규칙은 위가 전부예요. 실제 문장의 내용은 적지 않았어요.'] },
  ],
  analysis: [
    { type: 'p', text: '문장이 서로의 참거짓에 영향을 주는 퍼즐은 **자기 참조 퍼즐**로 불려요. 이런 퍼즐은 보통 "이 일곱 문장 안에 숫자 3은 모두 몇 번 나온다" 같은 식으로, 빈칸을 채우는 행위가 다른 문장의 답을 바꿔요(이 예시는 퍼즐 유형을 설명하려고 만든 것이고 방송 문제가 아니에요).' },
    { type: 'cards', items: [
      { title: '고정점 찾기', body: '처음엔 대충 숫자를 넣고, 그 상태에서 각 문장이 참인지 세어 본 뒤 틀린 문장에 맞춰 고치기를 반복해요. 몇 번 돌면 값이 한 곳에 수렴하는 경우가 많아요.' },
      { title: '범위부터 좁히기', body: '"몇 번 나온다" 같은 문장은 답이 가능한 범위가 작아요. 일곱 문장이면 어떤 숫자도 열 몇 번 이상 나올 수 없으니, 극단값을 먼저 지우면 후보가 빠르게 줄어요.' },
      { title: '답이 하나인지 의심하기', body: '자기 참조 퍼즐은 해가 둘이거나 없을 수도 있어요. 출제된 문제는 해가 하나로 맞춰져 있으니, 두 번째 후보가 나오면 어느 문장을 잘못 셌는지 다시 봐요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '자기 참조 퀴즈 (Self-referential quiz)', players: '1명', alike: '문항의 답이 다른 문항의 답에 대한 진술이라, 모든 답이 동시에 맞아야 해요.', differs: '보통 객관식 20문항 정도로, 숫자 빈칸 대신 보기를 골라요.' },
    { name: '스도쿠', players: '1명', alike: '모든 조건을 동시에 만족하는 숫자 배치를 찾는 논리 퍼즐이에요.', differs: '스도쿠의 조건은 행·열·박스의 중복 금지로 고정돼 있어요.' },
  ],
  note: '실제 문장과 정답은 이 페이지에 옮기지 않았어요.',
}, {
  meta: {
    title: 'Perfect Number rules — University War season 1, round 2 ace selection',
    description: 'The rules of Perfect Number (퍼펙트 넘버) from University War season 1: fill the blanks so that all seven statements are true at once, a self-referential logic puzzle, and how such puzzles are solved.',
    keywords: ['Perfect Number', 'University War ace selection', 'self-referential puzzle', '대학전쟁 퍼펙트 넘버'],
  },
  title: 'Perfect Number — University War season 1, round 2 ace selection',
  name: 'Perfect Number (퍼펙트 넘버)',
  lead: 'Seven statements, each with blanks. Find the numbers that make every statement true at the same time.',
  summary: 'A self-referential logic puzzle of seven statements decides each university’s ace.',
  setup: [
    { type: 'list', items: [
      '**Players**: every remaining player, solving alone.',
      '**Puzzle**: seven statements with blanks.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Statements', body: 'Seven statements with blanks appear on screen.' },
      { title: 'Fill the blanks', body: 'Find the numbers that make all seven true.' },
      { title: 'Selection', body: 'As in every selection, the first correct player from each university becomes ace; the game ends when all have solved it.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['**The first correct player from each university** becomes its ace; the overall fastest picks the ace-match opponent.'] },
  ],
  exceptions: [
    { type: 'list', items: ['These are all the rules on record; the actual statements are not reproduced here.'] },
  ],
  analysis: [
    { type: 'p', text: 'Puzzles whose statements affect each other’s truth are called **self-referential puzzles**. A typical line reads "the digit 3 appears _ times in these seven statements", so filling one blank changes another’s answer (this example only illustrates the type; it is not from the show).' },
    { type: 'cards', items: [
      { title: 'Find the fixed point', body: 'Fill in rough values, count which statements are now true, fix the false ones and repeat; the values often settle after a few passes.' },
      { title: 'Narrow the range first', body: 'Counting statements have small ranges: in seven sentences no digit can appear dozens of times. Ruling out the extremes shrinks the candidates quickly.' },
      { title: 'Check uniqueness', body: 'Such puzzles can have two solutions or none. A set puzzle is built to have one, so a second candidate means a miscount somewhere.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Self-referential aptitude tests', players: '1', alike: 'Each answer is a claim about other answers, so all must hold at once.', differs: 'Usually around twenty multiple-choice questions instead of number blanks.' },
    { name: 'Sudoku', players: '1', alike: 'Find a placement of numbers that satisfies every condition at once.', differs: 'Its conditions are fixed: no repeats in rows, columns or boxes.' },
  ],
  note: 'The actual statements and solution are not reproduced on this page.',
});

export const balanceGame = uwGame({ season: S, slug: 'balance-game', kind: 'ace', when: round(2), episode: eps(3), page: 2, related: ['indianPoker', 'mysterySign', 'propositionGo'] }, {
  meta: {
    title: '밸런스 게임 규칙 — 대학전쟁 시즌1 2회전 에이스 매치, 합이 20인 네 숫자 맞히기',
    description: '대학전쟁 시즌1 2회전 에이스 매치 밸런스 게임의 규칙을 정리했어요. 합이 20인 서로 다른 한 자리 수 A·B·C·D, 한 글자끼리 또는 두 글자 합끼리의 크기 비교, 2분 차례, 정답 도전과 경우의 수로 본 전략까지.',
    keywords: ['밸런스 게임', '대학전쟁 밸런스 게임', '대학전쟁 에이스 매치', '대학전쟁 2회전', '숫자 추리 게임'],
  },
  title: '밸런스 게임 — 대학전쟁 시즌1 2회전 에이스 매치',
  name: '밸런스 게임',
  lead: '각자 합이 20인 네 숫자를 A·B·C·D에 숨겨요. 서로의 숫자를 저울에 올리듯 크기만 비교하며, 상대의 네 숫자를 먼저 맞혀요.',
  summary: '합이 20인 네 숫자를 숨기고, 크기 비교만으로 상대의 조합을 먼저 알아내는 1:1 추리 대결.',
  setup: [
    { type: 'list', items: [
      '**인원**: 1:1. 선발전 1등이 상대를 지목하고 선후도 정해요.',
      '**숫자**: 각자 A, B, C, D에 서로 다른 한 자리 수를 정해요. 네 수의 합은 20이어야 해요.',
      '**제한**: 소수점이나 분수는 쓸 수 없어요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '한 글자 비교', body: '내 글자 하나와 상대 글자 하나를 골라 어느 쪽이 큰지 확인해요. 예: 내 B와 상대 C.' },
      { title: '또는 두 글자 합 비교', body: '내 글자 두 개의 합과 상대 글자 두 개의 합을 비교해요. 예: 내 A+D와 상대 B+C.' },
      { title: '2분 차례', body: '두 방법 중 하나를 골라 2분 안에 확인하고, 번갈아 진행해요.' },
      { title: '정답 도전', body: '상대의 네 숫자를 안다고 생각하면 도전해요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '정답을 맞히면 **그 자리에서 승리**해요. 틀리면 상대에게 차례가 넘어가요.',
      '이긴 학교는 메인 매치 베네핏(시그널 카드 1장 추가)을 받았어요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['비교는 항상 "내 것 대 상대 것"이에요. 상대의 글자끼리만 비교할 수는 없어요.'] },
  ],
  analysis: [
    { type: 'p', text: '밸런스 게임은 **내 숫자를 자로 삼아 상대 숫자를 재는** 추리 게임이에요. 비교 결과는 크다·작다(또는 같다)뿐이라, 내 숫자를 어떻게 정해 두느냐가 측정의 정밀도를 결정해요.' },
    { type: 'cards', items: [
      { title: '경우의 수', body: '0을 포함한 서로 다른 한 자리 수 네 개로 합 20을 만드는 조합은 16가지, 글자에 배치하는 순서까지 치면 384가지예요(0을 빼면 12가지, 288가지). 한 번의 비교가 남은 경우를 대략 절반으로 자른다면 아홉 번 안팎의 비교가 필요해요.' },
      { title: '내 숫자는 자', body: '내 글자에 1, 4, 6, 9처럼 고르게 퍼진 값을 두면 상대의 한 숫자를 여러 기준선과 비교해 위치를 빠르게 좁힐 수 있어요. 반면 비슷한 값끼리 몰려 있으면 기준선이 겹쳐 정보가 줄어요.' },
      { title: '상대도 나를 잰다', body: '비교 결과는 양쪽 모두에게 공개되는 정보로 보여요. 내 질문이 내 숫자에 대한 힌트도 되므로, 상대에게 덜 알려 주면서 나는 많이 아는 질문이 좋은 질문이에요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '마스터마인드 (Mastermind)', players: '2명', alike: '숨겨진 조합을 질문의 응답만으로 추리해 맞혀요.', differs: '마스터마인드는 한쪽만 숨기고, 응답은 위치·색의 일치 개수예요.' },
    { name: '숫자 야구 (Bulls and Cows)', players: '2명', alike: '서로 숨긴 숫자를 번갈아 추리하고, 먼저 맞히면 이겨요.', differs: '숫자 야구는 자리와 숫자의 일치를 알려 주고, 크기 비교는 없어요.' },
  ],
  note: '0을 쓸 수 있었는지, 같을 때 "같다"고 알려 주는지는 확인하지 못했어요.',
}, {
  meta: {
    title: 'Balance Game rules — University War season 1, round 2 ace match',
    description: 'The rules of Balance Game (밸런스 게임) from University War season 1: four distinct digits A–D summing to 20, comparing one letter or a sum of two against the opponent’s, two-minute turns, guessing, and the strategy behind it.',
    keywords: ['Balance Game', 'University War ace match', 'number deduction game', '대학전쟁 밸런스 게임'],
  },
  title: 'Balance Game — University War season 1, round 2 ace match',
  name: 'Balance Game (밸런스 게임)',
  lead: 'Each player hides four digits summing to 20 under A, B, C and D, then weighs them against the opponent’s, one comparison at a time, until someone names the other’s set.',
  summary: 'Hide four digits that sum to 20; deduce the opponent’s set from size comparisons alone.',
  setup: [
    { type: 'list', items: [
      '**Players**: 1:1; the selection winner picks the opponent and the order.',
      '**Digits**: distinct single digits for A, B, C and D, summing to 20.',
      '**Limits**: no decimals or fractions.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Compare one letter', body: 'Pick one of your letters and one of theirs and learn which is larger, e.g. your B against their C.' },
      { title: 'Or a sum of two', body: 'Compare the sum of two of your letters with two of theirs, e.g. your A+D against their B+C.' },
      { title: 'Two-minute turns', body: 'Use one method per turn within two minutes, alternating.' },
      { title: 'Guess', body: 'When you think you know the opponent’s four digits, call them.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'A correct guess **wins on the spot**; a wrong one passes the turn.',
      'The winning university received the main-match benefit (one extra signal card).',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['Every comparison is yours against theirs; you cannot compare two of the opponent’s letters.'] },
  ],
  analysis: [
    { type: 'p', text: 'Balance Game is deduction where **your own digits are the ruler**. Answers are only larger or smaller (or equal), so how you set your digits decides how precisely you can measure.' },
    { type: 'cards', items: [
      { title: 'How many sets', body: 'Four distinct digits including 0 make 20 in 16 ways, 384 once assigned to letters (12 and 288 without 0). If each comparison roughly halves what is left, about nine are needed.' },
      { title: 'Your digits are a ruler', body: 'Spread values such as 1, 4, 6 and 9 give several reference lines to place an unknown digit; bunched values overlap and tell you less.' },
      { title: 'They measure you too', body: 'Results appear to be visible to both, so each question also hints at your digits. A good question tells you more than it tells them.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Mastermind', players: '2', alike: 'Deduce a hidden combination from answers to probes.', differs: 'Only one side hides a code, and feedback counts matches.' },
    { name: 'Bulls and Cows', players: '2', alike: 'Both hide numbers and race to deduce the other’s.', differs: 'Feedback is about matching digits and positions, not size.' },
  ],
  note: 'Whether 0 was allowed, and whether ties were announced as "equal", could not be confirmed.',
});

export const signalInvestigation = uwGame({ season: S, slug: 'signal-investigation', kind: 'main', when: round(2), episode: eps(3, 4), page: 2, related: ['hiddenWord', 'hiddenWordLiar', 'missingStudy'] }, {
  meta: {
    title: '시그널 수사 규칙 — 대학전쟁 시즌1 2회전 메인 매치, 20자 카드로 범인 알려 주기',
    description: '대학전쟁 시즌1 2회전 메인 매치 시그널 수사의 규칙을 정리했어요. 수사 형사 3명과 검거 형사 1명, 미리 써 두는 20자 시그널 카드 15장, 범인 관찰 20분과 증거 사진 10장, 용의자 8명 중 지목, 3라운드와 동점 규칙까지.',
    keywords: ['시그널 수사', '대학전쟁 시그널 수사', '대학전쟁 메인 매치', '대학전쟁 2회전', '협력 추리 게임'],
  },
  title: '시그널 수사 — 대학전쟁 시즌1 2회전 메인 매치',
  name: '시그널 수사',
  lead: '범인을 본 세 사람은 말할 수 없고, 미리 써 둔 짧은 카드로만 알려 줄 수 있어요. 범인을 못 본 한 사람이 그 카드만 보고 여덟 명 중 범인을 골라요.',
  summary: '미리 써 둔 20자 카드 15장으로만 범인의 정보를 전하는 팀 협력 추리.',
  setup: [
    { type: 'list', items: [
      '**인원**: 학교마다 4명. 범인을 관찰하는 **수사 형사 3명**과 범인을 고르는 **검거 형사 1명**으로 나눠요.',
      '**시그널 카드**: 팀마다 15장. 어떤 내용이든 적을 수 있지만 한 장에 **20자까지**(띄어쓰기 제외)예요.',
      '**용의자**: 라운드마다 여덟 명.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '카드 쓰기 (30분)', body: '게임 전, 네 명이 베이스에 모여 15장의 카드에 범인을 묘사할 자기들만의 정보를 적어요.' },
      { title: '분리', body: '게임이 시작되면 수사 형사 세 명과 검거 형사가 떨어져요.' },
      { title: '관찰과 증거 사진 (20분)', body: '수사 형사들은 범인을 관찰하며, 미리 쓴 카드를 골라 담은 증거 사진을 최대 10장 만들어요. 한 카드를 여러 사진에 거듭 써도 돼요.' },
      { title: '전달', body: '증거 사진을 수사 봉투에 밀봉해 검거 형사에게 보내요.' },
      { title: '지목 (10분)', body: '검거 형사는 봉투의 정보만으로 용의자 여덟 명 중 범인이라고 생각하는 사람의 사진을 봉투에 넣어 내요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '3라운드 동안 **범인을 가장 많이 맞힌 세 팀**이 통과하고, 하위 두 팀은 데스 매치로 가요.',
      '맞힌 수가 같으면 **증거 사진을 적게 쓴 팀**이 앞서요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '라운드가 끝날 때마다 10분 동안 회의하고 카드 15장을 고쳐 쓸 수 있어요.',
      '에이스 매치를 이긴 팀은 베네핏으로 **시그널 카드 1장**을 더 받았어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '시그널 수사는 **보기 전에 언어를 설계하는** 게임이에요. 범인이 어떤 사람일지 모르는 채로 15장의 단어장을 만들어야 하고, 실제 관찰은 그 단어장 안에서만 전할 수 있어요.' },
    { type: 'cards', items: [
      { title: '구분이 되는 속성을 고르기', body: '용의자 여덟 명을 가르는 데 필요한 정보는 이론상 3비트(2×2×2)예요. 성별, 안경, 머리 길이처럼 여덟 명을 반씩 가를 수 있는 속성을 카드로 만들면 적은 사진으로도 범인을 특정할 수 있어요.' },
      { title: '조합으로 늘리기', body: '카드를 여러 사진에 거듭 쓸 수 있으니, "위", "아래", "왼쪽" 같은 방향 카드와 "모자", "가방" 같은 사물 카드를 따로 두면 조합으로 훨씬 많은 뜻을 만들 수 있어요.' },
      { title: '적게 쓸수록 유리', body: '동점이면 증거 사진 수로 순위를 가리므로, 확신이 서는 최소한의 사진만 보내는 습관이 마지막에 차이를 만들어요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '디싯 (Dixit) · 코드네임 (Codenames)', players: '4명 이상', alike: '제한된 단서로 팀원이 정답을 고르게 만드는 소통 게임이에요.', differs: '단서를 그 자리에서 즉석으로 정하고, 미리 만든 카드에 묶이지 않아요.' },
    { name: '게스 후 (Guess Who?)', players: '2명', alike: '여러 얼굴 중 특징으로 한 사람을 좁혀 찾아요.', differs: '질문을 직접 주고받을 수 있고, 협력이 아니라 대결이에요.' },
  ],
}, {
  meta: {
    title: 'Signal Investigation rules — University War season 1, round 2 main match',
    description: 'The rules of Signal Investigation (시그널 수사) from University War season 1: three investigators and one arresting officer, fifteen pre-written 20-character signal cards, twenty minutes of observation, up to ten evidence photos, eight suspects, three rounds and the tie-break.',
    keywords: ['Signal Investigation', 'University War main match', 'cooperative deduction game', '대학전쟁 시그널 수사'],
  },
  title: 'Signal Investigation — University War season 1, round 2 main match',
  name: 'Signal Investigation (시그널 수사)',
  lead: 'Three players see the culprit but cannot speak; they can only pass on short cards written in advance. The fourth, who never saw the culprit, picks them out of eight suspects from those cards alone.',
  summary: 'A cooperative deduction game where a culprit is described only through fifteen pre-written cards.',
  setup: [
    { type: 'list', items: [
      '**Players**: four per university — **three investigators** who watch the culprit and **one arresting officer** who chooses.',
      '**Signal cards**: fifteen per team, anything written on them, **up to 20 characters** each (spaces not counted).',
      '**Suspects**: eight per round.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Write cards (30 min)', body: 'Before the game the four meet at their base and fill the fifteen cards with their own descriptive code.' },
      { title: 'Split', body: 'Once the game starts, the investigators are separated from the arresting officer.' },
      { title: 'Watch and build evidence (20 min)', body: 'The investigators observe the culprit and make up to ten evidence photos from chosen cards; a card may be reused across photos.' },
      { title: 'Hand over', body: 'The photos are sealed in an envelope and sent to the arresting officer.' },
      { title: 'Arrest (10 min)', body: 'From the envelope alone, the officer picks the suspect’s photo among eight and submits it.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'Over three rounds, **the three teams with the most correct arrests** go through; the bottom two play the death match.',
      'Ties go to **the team that used fewer evidence photos**.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'After each round there is a ten-minute meeting and the cards may be rewritten.',
      'The ace-match winner’s benefit was **one extra signal card**.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Signal Investigation is about **designing a language before you see anything**. The team must build a fifteen-word vocabulary without knowing the culprit, then report only within it.' },
    { type: 'cards', items: [
      { title: 'Choose splitting traits', body: 'Picking one of eight takes three bits (2×2×2) in theory. Cards for traits that halve the line-up — glasses, hair length and so on — identify the culprit in few photos.' },
      { title: 'Combine', body: 'Cards can be reused, so separate direction cards ("top", "left") and object cards ("hat", "bag") combine into far more meanings.' },
      { title: 'Fewer is better', body: 'Ties are broken by photo count, so sending only the photos you need makes the difference at the end.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Codenames · Dixit', players: '4+', alike: 'Get a teammate to the answer with limited clues.', differs: 'Clues are made up on the spot, not fixed in advance.' },
    { name: 'Guess Who?', players: '2', alike: 'Narrow a set of faces down by features.', differs: 'You ask questions directly, and it is competitive, not cooperative.' },
  ],
});

export const pixelNumber = uwGame({ season: S, slug: 'pixel-number', kind: 'death', when: round(2), episode: eps(4), page: 2, related: ['nemoCount', 'colorlink', 'magicswap'] }, {
  meta: {
    title: '픽셀 넘버 규칙 — 대학전쟁 시즌1 2회전 데스 매치, 투명 카드를 겹쳐 숫자 만들기',
    description: '대학전쟁 시즌1 2회전 데스 매치 픽셀 넘버의 규칙을 정리했어요. 픽셀 카드 15장과 타깃 넘버 3개, 벨과 10초 안에 카드 조합 말하기, 라운드별 1명씩 5라운드, 마지막 라운드의 비공개 타깃 3점까지.',
    keywords: ['픽셀 넘버', '대학전쟁 픽셀 넘버', '대학전쟁 데스 매치', '대학전쟁 2회전', '공간 지각 게임'],
  },
  title: '픽셀 넘버 — 대학전쟁 시즌1 2회전 데스 매치',
  name: '픽셀 넘버',
  lead: '점이 몇 개씩 찍힌 투명 카드 15장이 있어요. 어떤 카드들을 겹치면 목표 숫자의 모양이 되는지, 머릿속으로 겹쳐 보고 먼저 외쳐요.',
  summary: '투명 픽셀 카드 몇 장을 겹쳐 목표 숫자를 만드는 조합을 먼저 외치는 공간 지각 대결.',
  setup: [
    { type: 'list', items: [
      '**인원**: 메인 매치 하위 두 팀. 라운드마다 팀에서 1명씩 나와요. 출전 순서는 미리 정해요.',
      '**카드**: 픽셀이 찍힌 투명 카드 15장.',
      '**목표**: 라운드마다 타깃 넘버 3개. 카드 두 장 이상을 겹쳐야 만들 수 있어요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '공개', body: '카드 15장과 타깃 넘버 3개가 동시에 공개돼요.' },
      { title: '벨', body: '조합을 찾은 사람이 벨을 눌러요.' },
      { title: '10초 안에 조합', body: '벨을 누른 사람은 10초 안에 어떤 카드들을 겹치면 되는지 외쳐요.' },
      { title: '판정', body: '맞으면 1점. 틀리거나 10초를 넘기면 상대에게 기회가 넘어가요. 세 숫자가 모두 만들어지면 라운드가 끝나요.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['5라운드 뒤 **점수가 높은 팀**이 다음 회전으로 가고, 진 팀은 탈락해요.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      '1–4라운드는 공개 타깃 3개, 5라운드는 공개 타깃 2개와 **비공개 타깃 1개**예요.',
      '비공개 타깃을 맞히면 **3점**이에요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '픽셀 넘버는 **머릿속에서 카드를 겹치는** 공간 지각 게임이에요. 15장 중 두 장 이상의 조합은 3만 개가 넘으니 모두 따져 볼 수는 없고, 목표 모양에서 거꾸로 출발해야 해요.' },
    { type: 'cards', items: [
      { title: '목표에서 거꾸로', body: '목표 숫자에 없는 픽셀이 찍힌 카드는 쓸 수 없어요. 먼저 그런 카드를 지우면 후보가 크게 줄고, 남은 카드로 목표의 모든 픽셀을 덮는 조합만 찾으면 돼요.' },
      { title: '독특한 픽셀부터', body: '목표의 어떤 픽셀을 덮는 카드가 하나뿐이라면 그 카드는 반드시 들어가요. 이런 칸부터 확정하면 나머지가 빠르게 정해져요.' },
      { title: '비공개 타깃의 3점', body: '마지막 라운드의 숨은 목표는 3점이라, 점수 차가 2점 이하라면 결과가 뒤집힐 수 있어요. 앞 라운드에서 쓰인 조합의 패턴을 기억해 두는 것이 도움이 돼요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '우봉고 (Ubongo)', players: '2–4명', alike: '조각을 조합해 정해진 모양을 먼저 완성하는 공간 퍼즐 경주예요.', differs: '우봉고는 조각을 판에 빈틈없이 채우고, 겹치지 않아요.' },
    { name: '오버레이 퍼즐 (투명 카드 퍼즐)', players: '1명', alike: '투명 카드를 겹쳐 숨은 그림이나 글자를 만들어요.', differs: '혼자 푸는 퍼즐이고 속도 경쟁이 없어요.' },
  ],
  note: '카드에 찍힌 픽셀의 수와 판의 크기는 확인하지 못했어요.',
}, {
  meta: {
    title: 'Pixel Number rules — University War season 1, round 2 death match',
    description: 'The rules of Pixel Number (픽셀 넘버) from University War season 1: fifteen transparent pixel cards, three target numbers, buzz and name the combination within ten seconds, one player per round over five rounds, and a hidden 3-point target at the end.',
    keywords: ['Pixel Number', 'University War death match', 'spatial reasoning game', '대학전쟁 픽셀 넘버'],
  },
  title: 'Pixel Number — University War season 1, round 2 death match',
  name: 'Pixel Number (픽셀 넘버)',
  lead: 'Fifteen transparent cards each carry a few dots. Overlay them in your head, find which ones form the target digit, and shout first.',
  summary: 'Find which transparent pixel cards overlap into the target number, faster than the other team.',
  setup: [
    { type: 'list', items: [
      '**Players**: the two lowest main-match teams, one player each per round in an order fixed beforehand.',
      '**Cards**: fifteen transparent cards printed with pixels.',
      '**Targets**: three target numbers per round, each needing two or more cards overlaid.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Reveal', body: 'The fifteen cards and three targets are shown together.' },
      { title: 'Buzz', body: 'Whoever sees a combination presses the bell.' },
      { title: 'Ten seconds', body: 'Name the cards to overlay within ten seconds.' },
      { title: 'Judging', body: 'Correct scores 1; wrong or too slow passes the chance. The round ends when all targets are made.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['After five rounds **the higher score** goes through; the other team is eliminated.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Rounds 1–4 have three open targets; round 5 has two open and **one hidden target**.',
      'The hidden target scores **3**.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Pixel Number is spatial reasoning **by overlaying cards in your head**. Fifteen cards give over 30,000 combinations of two or more, so you have to work backwards from the target.' },
    { type: 'cards', items: [
      { title: 'Start from the target', body: 'A card with any pixel outside the target digit is unusable. Striking those first shrinks the field; then find the cards that cover every target pixel.' },
      { title: 'Unique pixels first', body: 'If only one card covers some pixel of the target, that card must be in. Fixing such cards first settles the rest quickly.' },
      { title: 'The hidden 3 points', body: 'The last round’s hidden target can swing a lead of two or less; remembering the patterns of earlier combinations helps.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Ubongo', players: '2–4', alike: 'A race to combine pieces into a given shape.', differs: 'Pieces tile a board without overlapping.' },
    { name: 'Transparency overlay puzzles', players: '1', alike: 'Overlay clear cards to reveal a hidden figure or letter.', differs: 'Solo, with no race.' },
  ],
  note: 'The number of pixels per card and the grid size could not be confirmed.',
});
