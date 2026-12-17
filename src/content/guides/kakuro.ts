// 카쿠로 guide. Rules follow src/lib/kakuro.ts and the shared logic page (src/components/logic/LogicGame.tsx): 맵 뺏기 on
// 8×8 boards from the server's pool, practice at 입문 6×6 · 보통 8×8 · 어려움 10×10 (the top row and left column hold clues), boards drawn in the browser with exactly one answer
// that the run solver reaches with no guessing, notes, the 조합 hint, red for a repeat or a run that cannot make its sum.
// The combination tables are worked out from the digits 1–9 (combos() in src/lib/kakuro.ts gives the same lists).
import type { GameGuide } from './types';

const guide: GameGuide = {
  game: 'kakuro',
  origin: { kind: 'classic' },
  updated: '2026-12-17',
  related: ['kenken', 'sudoku', 'nonogram', 'hitori'],
  ko: {
    meta: {
      title: '카쿠로 하는 법과 공략 — 합 조합표, 교차 칸 풀이, 막힐 때 요령 | PUZZLTHINK',
      description: '카쿠로(가쿠로, 크로스섬) 하는 법과 공략. 규칙, 조합이 하나뿐인 합 외우기, 가로·세로 교차 칸 좁히기, 한 칸 남은 줄 계산, 큰 합과 작은 합 다루기, 막혔을 때 보는 곳까지 정리했어요.',
      keywords: ['카쿠로', '카쿠로 하는 법', '카쿠로 공략', '카쿠로 규칙', '가쿠로', '카쿠로 조합표', '크로스섬', '덧셈 퍼즐'],
    },
    title: '카쿠로 하는 법과 공략',
    lead: '조합이 하나뿐인 합에서 시작해, 가로와 세로가 만나는 칸을 좁혀 가요.',
    intro: [
      '카쿠로는 **크로스워드의 단어 대신 숫자**를 채우는 퍼즐이에요. 흰 칸에 1~9를 넣어, 가로로 이어진 칸과 세로로 이어진 칸의 합이 검은 칸에 적힌 숫자가 되게 해요. 계산은 덧셈뿐이지만, 한 줄에 같은 숫자를 두 번 쓸 수 없다는 규칙 덕분에 "이 합은 어떤 숫자들로만 만들 수 있나"를 따지는 논리 퍼즐이 돼요.',
      '이 공략은 규칙, 꼭 알아 둘 합 조합, 가로·세로 교차 칸을 좁히는 법, 막혔을 때 볼 곳을 차례로 다뤄요. PUZZLTHINK의 모든 판은 정답이 하나뿐이고, 찍지 않고 논리만으로 끝까지 풀리는지 컴퓨터로 확인했어요.',
    ],
    gamePageTitle: '카쿠로 — 합을 맞추는 덧셈 숫자 퍼즐',
    summary: '규칙, 조합이 하나뿐인 합, 교차 칸 좁히기, 한 칸 남은 줄, 막힐 때 요령.',
    sections: [
      {
        id: 'background',
        title: '어떤 퍼즐인가요',
        blocks: [
          { type: 'p', text: '카쿠로는 미국 퍼즐 잡지에 「크로스 섬(Cross Sums)」이라는 이름으로 실리던 퍼즐이 일본에서 **카쿠로(加算クロス, 덧셈 크로스)**라는 이름으로 크게 알려진 거예요. 스도쿠처럼 숫자를 쓰지만, 정해진 자리마다 숫자를 맞추는 대신 **합**을 맞춘다는 점이 달라요.' },
          { type: 'p', text: '외울 공식은 없어요. 대신 "두 칸으로 3을 만들려면 1과 2뿐"처럼 **조합이 하나뿐인 합**을 몇 개 알아 두면 훨씬 빨라져요. 아래 표를 보면서 풀다 보면 자연스럽게 익숙해져요.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: '하는 법',
        blocks: [
          { type: 'list', items: [
            '판은 **검은 칸**과 **흰 칸**으로 되어 있어요. 흰 칸마다 **1부터 9까지** 숫자 하나를 넣어요(0은 없어요).',
            '검은 칸의 대각선 **위쪽 숫자**는 그 칸 **오른쪽으로 이어진 흰 칸들의 합**이에요. **아래쪽 숫자**는 그 칸 **밑으로 이어진 흰 칸들의 합**이에요.',
            '가로나 세로로 이어진 흰 칸 묶음을 **줄**이라고 해요. 한 줄 안에서는 **같은 숫자를 두 번 쓸 수 없어요.** 다른 줄이라면 같은 숫자가 있어도 괜찮아요.',
            '모든 흰 칸을 채우고 모든 줄이 합을 맞추면 완성이에요.',
          ] },
          { type: 'h3', text: '조작' },
          { type: 'list', items: [
            '흰 칸을 누르고 아래 **숫자판**(또는 키보드 1~9)으로 넣어요. 화살표로 옆 흰 칸으로 옮기고, Backspace나 「지우기」로 지워요.',
            '**메모**(M)를 켜면 칸에 작은 후보 숫자를 적어요. 칸에 숫자를 넣으면 같은 줄 메모에서 그 숫자가 자동으로 빠져요.',
            '**조합**을 켜면 고른 칸의 가로·세로 줄에 맞는 숫자 조합이 보여요. 이미 넣은 숫자와 맞지 않는 조합은 빠져요.',
            '줄에서 숫자가 겹치면 돌이 빨갛게 찡그리고, 줄의 합을 더는 맞출 수 없으면 그 합이 빨개져요. 합을 맞춘 줄은 주황빛으로 웃어요.',
          ] },
          { type: 'table', head: ['난이도', '판 크기', '흰 칸', '느낌'], rows: [
            ['입문', '6×6', '15~20칸', '조합이 하나뿐인 합이 많아 금방 풀려요'],
            ['보통', '8×8', '약 30칸', '교차 칸 좁히기가 필요해요'],
            ['어려움', '10×10', '약 50칸', '여러 줄을 함께 따져야 하는 곳이 나와요'],
          ], caption: '판 크기에는 단서가 들어가는 맨 윗줄과 맨 왼쪽 줄이 포함돼요.' },
          { type: 'callout', tone: 'note', title: '맵 뺏기와 이어 하기', text: '**맵 뺏기**에서는 보통(8×8) 새 맵을 처음 풀어 내 맵으로 만들거나, 다른 사람의 맵을 그 사람 기록보다 빨리 풀어 빼앗아요. 맵을 가장 많이 가진 사람이 랭킹 1위예요. **연습**에서 푸는 중인 판은 이 기기에 저장돼서, 창을 닫았다 와도 이어서 풀 수 있어요. 화면을 떠나 있는 동안은 시계가 멈춰요.' },
        ],
      },
      {
        id: 'unique-sums',
        onGamePage: true,
        level: 'beginner',
        title: '조합이 하나뿐인 합',
        lead: '첫 수는 거의 언제나 여기서 나와요.',
        blocks: [
          { type: 'p', text: '줄의 칸 수와 합이 정해지면 쓸 수 있는 숫자 묶음이 정해져요. 그중 **묶음이 딱 하나뿐인 합**이 있어요. 가장 작은 합과 가장 큰 합이 그래요.' },
          { type: 'table', head: ['칸 수', '작은 쪽', '큰 쪽'], rows: [
            ['2칸', '3 = 1+2 · 4 = 1+3', '16 = 7+9 · 17 = 8+9'],
            ['3칸', '6 = 1+2+3 · 7 = 1+2+4', '23 = 6+8+9 · 24 = 7+8+9'],
            ['4칸', '10 = 1+2+3+4 · 11 = 1+2+3+5', '29 = 5+7+8+9 · 30 = 6+7+8+9'],
            ['5칸', '15 = 1+2+3+4+5 · 16 = 1+2+3+4+6', '34 = 4+6+7+8+9 · 35 = 5+6+7+8+9'],
          ] },
          { type: 'p', text: '예를 들어 2칸 줄의 합이 4라면 두 칸은 1과 3이에요. 어느 칸이 1인지는 아직 몰라도, **2나 4 이상은 절대 들어가지 않는다**는 것만으로도 큰 단서가 돼요. 메모로 「1·3」을 적어 두세요.' },
          { type: 'callout', tone: 'tip', title: '거의 하나뿐인 합', text: '2칸의 5(1+4, 2+3)나 15(6+9, 7+8)처럼 묶음이 두 개뿐인 합도 쓸모가 많아요. 5라면 5 이상은 못 들어가고, 15라면 5 이하는 못 들어가요.' },
        ],
      },
      {
        id: 'crossing',
        onGamePage: true,
        level: 'beginner',
        title: '가로와 세로가 만나는 칸',
        lead: '흰 칸 하나는 언제나 가로 줄 하나와 세로 줄 하나에 같이 들어 있어요.',
        blocks: [
          { type: 'p', text: '한 칸에 들어갈 수 있는 숫자는 **가로 줄의 후보와 세로 줄의 후보 둘 다에 있는 숫자**뿐이에요. 두 줄의 후보가 하나만 겹치면 그 칸은 바로 정해져요.' },
          { type: 'steps', items: [
            { title: '가로 줄: 2칸에 17', body: '들어갈 수 있는 숫자는 8과 9뿐이에요.' },
            { title: '세로 줄: 2칸에 16', body: '들어갈 수 있는 숫자는 7과 9뿐이에요.' },
            { title: '만나는 칸', body: '두 묶음에 모두 있는 숫자는 9 하나라서, 두 줄이 만나는 칸은 9예요.' },
            { title: '나머지 칸', body: '가로의 다른 칸은 17 − 9 = 8, 세로의 다른 칸은 16 − 9 = 7이에요.' },
          ] },
          { type: 'p', text: '이 방법이 카쿠로의 기본기예요. 조합이 하나뿐인 합을 찾고, 그 줄이 지나가는 칸마다 교차하는 줄과 비교해 보세요.' },
        ],
      },
      {
        id: 'last-cell',
        level: 'intermediate',
        title: '한 칸 남은 줄과 큰 수·작은 수',
        blocks: [
          { type: 'cards', items: [
            { title: '한 칸만 비면 뺄셈', body: '줄에 한 칸만 남으면 그 칸은 **합에서 나머지 칸을 뺀 값**이에요. 계산한 값이 이미 그 줄에 있거나 1~9를 벗어나면 앞에서 실수한 거예요.' },
            { title: '이미 쓴 숫자는 빠져요', body: '3칸 합 12에 이미 9가 있으면 나머지 두 칸은 합 3, 곧 1과 2예요. 줄에 숫자가 들어올수록 남은 조합이 빠르게 줄어요.' },
            { title: '큰 합에는 작은 수가 못 와요', body: '2칸 합 14에는 5 이상만 와요(5+9, 6+8). 남은 칸들이 아무리 커도 9+8+… 를 넘을 수 없으니, 거꾸로 "이 칸은 최소 얼마"를 계산할 수 있어요.' },
            { title: '작은 합에는 큰 수가 못 와요', body: '3칸 합 9에는 6 이하만 와요(1+2+6, 1+3+5, 2+3+4). 칸이 많을수록 남은 칸이 최소 1+2+…만큼 차지하니, 한 칸이 가질 수 있는 최대값이 줄어요.' },
          ] },
        ],
      },
      {
        id: 'stuck',
        level: 'advanced',
        title: '막혔을 때 보는 곳',
        blocks: [
          { type: 'list', items: [
            '**메모를 모든 칸에 적어 보세요.** 머릿속으로만 하면 놓치는 교차가 메모에서는 한눈에 보여요.',
            '**한 줄에서 어느 칸에만 들어갈 수 있는 숫자**를 찾아요. 예를 들어 3칸 합 7(1·2·4)에서 4가 들어갈 수 있는 칸이 하나뿐이면, 그 칸이 4예요.',
            '**두 칸이 같은 두 숫자를 나눠 가지면**(예: 둘 다 1·3), 같은 줄의 다른 칸에서는 1과 3을 지울 수 있어요.',
            '**막다른 조합 지우기**: 조합 후보 하나를 골라 그 숫자를 넣으면 교차 줄이 합을 못 맞추는 경우, 그 조합은 지워요. 「조합」 힌트가 이미 넣은 숫자와 맞지 않는 조합을 빼 주니 같이 보세요.',
            '그래도 막히면 다른 구석에서 시작해 보세요. 판의 모든 구석에 조합이 하나뿐인 합이 하나씩은 숨어 있는 경우가 많아요.',
          ] },
          { type: 'callout', tone: 'warn', title: '찍기는 금물', text: '모든 판은 논리만으로 풀리게 만들었어요. 찍어서 넣은 숫자가 맞아 보여도 나중에 다른 곳이 어긋나 처음부터 다시 봐야 하는 일이 많아요.' },
        ],
      },
    ],
    faq: [
      { q: '카쿠로와 가쿠로는 같은 퍼즐인가요?', a: '네. 일본어 「カックロ」를 옮긴 이름이라 카쿠로, 가쿠로 둘 다 써요. 영어로는 Kakuro 또는 Cross Sums라고 해요.' },
      { q: '한 줄에 같은 숫자를 쓰면 안 되나요?', a: '안 돼요. 가로나 세로로 이어진 한 줄 안에서는 숫자가 모두 달라야 해요. 다른 줄이라면 같은 숫자가 있어도 괜찮아요.' },
      { q: '0이나 10 이상도 넣을 수 있나요?', a: '아니요. 흰 칸에는 1부터 9까지만 들어가요. 그래서 2칸 줄의 합은 3~17, 3칸 줄의 합은 6~24 사이예요.' },
      { q: '정답이 여러 개인 판도 있나요?', a: '없어요. PUZZLTHINK의 카쿠로 판은 정답이 딱 하나뿐이고, 찍지 않고 논리만으로 끝까지 풀리는지 만들 때 컴퓨터로 확인해요.' },
      { q: '조합 힌트를 켜면 너무 쉬워지지 않나요?', a: '조합 힌트는 종이 카쿠로를 풀 때 옆에 두는 조합표와 같아요. 어느 칸이 어떤 숫자인지는 알려 주지 않아요. 익숙해지면 꺼 두고 풀어 보세요.' },
      { q: '랭킹이나 기록은 있나요?', a: '있어요. 맵 뺏기에서 새 맵을 풀면 그 맵이 내 것이 되고, 더 빨리 푼 사람이 빼앗아 가요. 맵을 가장 많이 가진 사람이 랭킹 1위이고 1위 왕관을 받아요. 연습 모드의 시간은 기록으로 남지 않아요.' },
      { q: '풀던 판은 어떻게 이어서 하나요?', a: '푸는 중인 판은 이 기기에 저장돼요. 카쿠로 페이지를 다시 열면 같은 판, 같은 시간에서 이어져요. 다른 난이도를 고르면 새 판이 시작돼요.' },
    ],
    cta: { title: '입문 6×6부터 풀어 볼까요?', body: '조합표를 옆에 두고 첫 판을 끝내 보세요. 로그인 없이 바로.', button: '카쿠로 하러 가기' },
  },
  en: {
    meta: {
      title: 'How to play Kakuro — combination tables, crossing cells, what to do when stuck | PUZZLTHINK',
      description: 'How to play Kakuro (cross sums) and how to solve it: the rules, the sums that have only one set of digits, narrowing the cell where an across run meets a down run, the last empty cell of a run, big and small sums, and where to look when you are stuck.',
      keywords: ['Kakuro', 'how to play Kakuro', 'Kakuro rules', 'Kakuro strategy', 'Kakuro combinations', 'cross sums', 'Kakuro tips'],
    },
    title: 'How to play Kakuro',
    lead: 'Start from the sums that have only one set of digits, then narrow the cells where runs cross.',
    intro: [
      'Kakuro is a **crossword with numbers instead of words**. You put 1–9 in the white cells so that every run across and every run down adds up to the number in its black cell. The only arithmetic is addition, but because no digit may repeat within a run, the puzzle becomes a question of logic: which digits can make this sum at all?',
      'This guide covers the rules, the sums worth knowing by heart, how to narrow a cell where two runs cross, and where to look when you are stuck. Every PUZZLTHINK board has exactly one answer and is computer-checked to be solvable by logic alone.',
    ],
    gamePageTitle: 'Kakuro — the cross-sum number puzzle',
    summary: 'Rules, sums with one set of digits, crossing cells, the last cell of a run, getting unstuck.',
    sections: [
      {
        id: 'background',
        title: 'What kind of puzzle is it',
        blocks: [
          { type: 'p', text: 'Kakuro began in American puzzle magazines as **Cross Sums** and became famous in Japan under the name **Kakuro** (from "addition cross"). Like sudoku it uses digits, but instead of placing each digit once per row you make **sums**.' },
          { type: 'p', text: 'There is no formula to learn. Knowing a handful of **sums with only one set of digits**, such as "3 in two cells is always 1 and 2", makes you much faster. Keep the table below at hand and it soon comes naturally.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: 'How to play',
        blocks: [
          { type: 'list', items: [
            'The board has **black cells** and **white cells**. Put one digit from **1 to 9** in every white cell (there is no 0).',
            'In a black cell, the number **above the diagonal** is the sum of the white cells **running to its right**. The number **below** is the sum of the white cells **running down** from it.',
            'Each unbroken line of white cells across or down is a **run**. **No digit may appear twice in the same run.** The same digit in different runs is fine.',
            'Fill every white cell so that every run makes its sum, and the board is solved.',
          ] },
          { type: 'h3', text: 'Controls' },
          { type: 'list', items: [
            'Tap a white cell, then a digit on the **pad** (or type 1–9). Arrows move to the next white cell; Backspace or Erase clears.',
            'Turn on **Notes** (M) to write small candidates in a cell. Placing a digit removes it from the notes of that cell\'s runs.',
            'Turn on **Combos** to see the digit sets that fit the selected cell\'s across and down runs. Sets that clash with digits already placed are left out.',
            'A repeated digit makes its stone frown in red, and a run that can no longer make its sum turns its clue red. A finished run smiles in apricot.',
          ] },
          { type: 'table', head: ['Level', 'Board', 'White cells', 'Feel'], rows: [
            ['Easy', '6×6', '15–20', 'Lots of one-set sums; quick'],
            ['Normal', '8×8', 'about 30', 'Needs crossing-cell work'],
            ['Hard', '10×10', 'about 50', 'Some spots need several runs at once'],
          ], caption: 'The board size counts the top row and left column, which hold clues.' },
          { type: 'callout', tone: 'note', title: 'Map challenge and carrying on', text: 'In the **map challenge** you claim a new 8×8 map by solving it first, or take someone else’s map by solving it faster than their time. Whoever holds the most maps leads the ranking. In **practice**, the board you are solving is saved on this device, so you can close the page and pick it up later. The clock stops while you are away.' },
        ],
      },
      {
        id: 'unique-sums',
        onGamePage: true,
        level: 'beginner',
        title: 'Sums with one set of digits',
        lead: 'Your first move almost always comes from here.',
        blocks: [
          { type: 'p', text: 'Once a run\'s length and sum are known, so are the sets of digits that can make it. Some sums have **exactly one set**: the smallest and the largest.' },
          { type: 'table', head: ['Cells', 'Small', 'Large'], rows: [
            ['2', '3 = 1+2 · 4 = 1+3', '16 = 7+9 · 17 = 8+9'],
            ['3', '6 = 1+2+3 · 7 = 1+2+4', '23 = 6+8+9 · 24 = 7+8+9'],
            ['4', '10 = 1+2+3+4 · 11 = 1+2+3+5', '29 = 5+7+8+9 · 30 = 6+7+8+9'],
            ['5', '15 = 1+2+3+4+5 · 16 = 1+2+3+4+6', '34 = 4+6+7+8+9 · 35 = 5+6+7+8+9'],
          ] },
          { type: 'p', text: 'For a two-cell run adding to 4, the cells are 1 and 3. You may not yet know which is which, but knowing that **2 and anything above 3 can never go there** is already a strong clue. Write "1 3" in the notes.' },
          { type: 'callout', tone: 'tip', title: 'Nearly one set', text: 'Sums with only two sets help too: 5 in two cells (1+4, 2+3) rules out 5 and up; 15 in two cells (6+9, 7+8) rules out 5 and below.' },
        ],
      },
      {
        id: 'crossing',
        onGamePage: true,
        level: 'beginner',
        title: 'Where an across run meets a down run',
        lead: 'Every white cell belongs to one across run and one down run.',
        blocks: [
          { type: 'p', text: 'A cell can only hold a digit that is a **candidate of both its runs**. When the two runs share just one candidate, the cell is settled.' },
          { type: 'steps', items: [
            { title: 'Across: 17 in two cells', body: 'Only 8 and 9 fit.' },
            { title: 'Down: 16 in two cells', body: 'Only 7 and 9 fit.' },
            { title: 'The crossing cell', body: 'The only digit in both sets is 9, so the cell where they meet is 9.' },
            { title: 'Then the rest of each run', body: 'The other across cell is 17 − 9 = 8, and the other down cell is 16 − 9 = 7.' },
          ] },
          { type: 'p', text: 'This is the core of Kakuro: find the one-set sums, then compare every cell they pass through with the run crossing it.' },
        ],
      },
      {
        id: 'last-cell',
        level: 'intermediate',
        title: 'The last cell of a run, big and small digits',
        blocks: [
          { type: 'cards', items: [
            { title: 'One cell left: subtract', body: 'When only one cell of a run is empty, it is **the sum minus the others**. If that value is already in the run or is not 1–9, something earlier is wrong.' },
            { title: 'Used digits drop out', body: 'If a three-cell run of 12 already holds a 9, the other two cells add to 3: they are 1 and 2. Every digit placed shrinks the sets left.' },
            { title: 'Big sums keep small digits out', body: 'A two-cell 14 takes only 5 and up (5+9, 6+8). The other cells can be at most 9, 8, …, so you can work out the least a cell must hold.' },
            { title: 'Small sums keep big digits out', body: 'A three-cell 9 takes only 6 and below (1+2+6, 1+3+5, 2+3+4). The other cells take at least 1, 2, …, which caps the largest digit.' },
          ] },
        ],
      },
      {
        id: 'stuck',
        level: 'advanced',
        title: 'When you are stuck',
        blocks: [
          { type: 'list', items: [
            '**Write notes in every cell.** Crossings you miss in your head stand out on paper.',
            'Look for **a digit that fits only one cell of a run**. In a three-cell 7 (1, 2, 4), if only one cell can take the 4, that cell is 4.',
            '**Two cells sharing the same two digits** (both "1 3") mean no other cell of that run can hold 1 or 3.',
            '**Rule out dead sets**: if putting one set in a run would leave a crossing run unable to make its sum, that set is out. The Combos hint already drops sets that clash with placed digits.',
            'Still stuck? Start from another corner. Most corners hide at least one one-set sum.',
          ] },
          { type: 'callout', tone: 'warn', title: 'No guessing', text: 'Every board is made to be solved by logic alone. A guessed digit that looks right often breaks something far away later, and you end up starting over.' },
        ],
      },
    ],
    faq: [
      { q: 'Can a digit repeat in a run?', a: 'No. All digits in one unbroken run across or down must be different. The same digit in different runs is fine.' },
      { q: 'Can I use 0 or numbers above 9?', a: 'No. White cells take 1 to 9 only, so a two-cell run adds to 3–17 and a three-cell run to 6–24.' },
      { q: 'Can a board have more than one answer?', a: 'No. Every PUZZLTHINK Kakuro board has exactly one answer, and the generator checks that it can be reached by logic with no guessing.' },
      { q: 'Does the Combos hint make it too easy?', a: 'It is the combination table you keep beside a paper Kakuro. It never says which digit goes in which cell. Once you are used to it, try solving with it off.' },
      { q: 'Are there rankings or records?', a: 'Yes. In the map challenge a new map you solve becomes yours, and anyone faster takes it. Whoever holds the most maps is #1 and wears the crown. Practice times are not saved as records.' },
      { q: 'How do I carry on with a board?', a: 'The board you are solving is saved on this device. Open the Kakuro page again and it comes back at the same time. Picking another level starts a new board.' },
    ],
    cta: { title: 'Start with an Easy 6×6?', body: 'Keep the combination table at hand and finish your first board. No sign-in needed.', button: 'Play Kakuro' },
  },
};

export default guide;
