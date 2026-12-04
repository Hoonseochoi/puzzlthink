// 미스터리 사인 guide. Rules and numbers follow src/lib/mysterySign.ts (50 calls, no time limit, the run waits on the
// server, random partner 1–99, numbers 1–999999, a wrong answer or a skip costs a call, with no call left one last
// answer, ties: fewer wrong answers then who finished first) and src/lib/mysterySignRoom.ts (2–6 players, pairs / a
// rotating three, 16 hints per puzzle, buzz +1/−1 with one buzz per seat per hint, rounds 3/5/7/11, buzz time
// 20/40/60 s, DOUBLE · SECRET · 무감점 once each per game). The real rules are private (server only), so every worked
// example here uses the PRACTICE rules of src/lib/mysterySignPractice.ts, which are not in the real pool. Each worked
// table was checked against those functions (2·a+b, rounded tens, odd digits, the difference twice).
import type { GameGuide } from './types';

const guide: GameGuide = {
  game: 'mysterySign',
  origin: { kind: 'show', show: 'genius34' },
  updated: '2026-12-05',
  related: ['equationSignal', 'equationTower', 'hiddenWord', 'gyulhap'],
  ko: {
    meta: {
      title: '미스터리 사인 공략 — 하는 법, 힌트 뽑는 요령, 버저와 아이템 | 더 지니어스 그랜드 파이널 결승 | PUZZLTHINK',
      description: '더 지니어스: 그랜드 파이널 결승 2회전 미스터리 사인을 웹에서. 하는 법, 한 수 고정하기·1 넣기·자릿수 바꾸기·앞뒤 바꾸기 같은 힌트 요령, 연습 규칙으로 54 ✦ 76을 푸는 과정, 챌린지 수 부르기 50번 쓰는 법, 버저 타이밍과 아이템 쓰는 때까지.',
      keywords: ['미스터리 사인', '미스터리 사인 공략', '미스터리 사인 게임', '더 지니어스 미스터리 사인', '그랜드 파이널 결승', '숨은 규칙 찾기', '규칙 추리 게임', '숫자 넌센스 퀴즈'],
    },
    title: '미스터리 사인 공략',
    lead: '수를 넣어 보고, 나온 결과로 기호의 정체를 밝혀요.',
    intro: [
      '미스터리 사인은 **54 ✦ 76 = ?** 같은 문제의 가운데 기호가 무슨 일을 하는지 알아내는 게임이에요. 수를 하나 부르면 같은 기호로 계산한 **힌트**가 나오고, 힌트가 쌓일수록 규칙의 모양이 드러나요. 규칙을 찾으면 문제의 답을 내요.',
      '실제 게임의 규칙은 공개하지 않아요. 그래서 이 공략의 풀이 예시는 모두 **연습 규칙**으로 보여 줘요. 연습 규칙은 튜토리얼과 이 글에만 나오고 실제 출제에는 없어요. 풀이 순서와 요령은 실제 게임에서도 그대로 써먹을 수 있어요.',
    ],
    gamePageTitle: '미스터리 사인 온라인 — 더 지니어스 그랜드 파이널 결승 2회전, 숨은 규칙 찾기',
    summary: '하는 법, 힌트 뽑는 요령 다섯 가지, 연습 규칙 풀이, 50번 아끼기, 버저와 아이템.',
    sections: [
      {
        id: 'background',
        onGamePage: true,
        title: '어떤 게임인가요',
        blocks: [
          { type: 'p', text: '「더 지니어스: 그랜드 파이널」 결승 2회전에서 나온 귀납 추리 게임을 PUZZLTHINK가 웹으로 옮겼어요. 문제는 두 수와 가운데의 **미스터리 사인**으로 되어 있고, 사인이 뜻하는 계산은 알려 주지 않아요. 플레이어는 0이 아닌 자연수를 넣어 힌트를 받고, 힌트들로 규칙을 맞혀 문제의 답을 말해요.' },
          { type: 'p', text: '이 사이트의 미스터리 사인에는 규칙이 백 개가 넘고, 규칙은 서버에만 있어요. 화면에는 문제와 힌트만 오고, 정답 확인도 서버가 해요. 문제를 풀어도 규칙 이름은 보여 주지 않으니 "아!" 하는 순간은 온전히 내 몫이에요.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: '하는 법',
        blocks: [
          { type: 'h3', text: '혼자 하는 챌린지' },
          { type: 'list', items: [
            '한 판에 **수 부르기 50번**, **시간 제한 없음**. 수를 하나 부르면 1~99 중 랜덤한 수와 짝지어 힌트가 하나 나와요.',
            '내 수를 **앞**에 둘지 **뒤**에 둘지 골라요. 순서가 중요한 규칙도 있어요.',
            '부를 수 있는 수는 1~999,999. 문제에 나온 두 수는 부를 수 없고, 랜덤 짝 수로도 나오지 않아요.',
            '**오답**과 **넘기기**도 수 부르기 1번을 써요. 수 부르기를 다 쓰면 마지막으로 한 번 답할 수 있어요.',
            '판은 서버에 저장돼요. 창을 닫거나 다른 기기로 옮겨도(로그인) 이어서 할 수 있고, 진행 중인 판은 하나만 둘 수 있어요.',
            '점수는 맞힌 문제 수. 같으면 오답이 적은 쪽, 그다음 먼저 끝낸 쪽이 위예요. 앞 문제일수록 쉽고 갈수록 어려워져요.',
            '랭킹 아래 **「랭커들의 풀이」**에서 1~3등의 판을 문제별로 요약해 보고, 부른 수와 힌트, 낸 답을 순서대로 재생해 볼 수 있어요. 규칙은 여기서도 공개하지 않아요.',
          ] },
          { type: 'h3', text: '친구 대결 (2~6명)' },
          { type: 'list', items: [
            '문제가 나오면 **짝끼리 수를 하나씩** 내요. 한 사람 수는 앞에, 다른 사람 수는 뒤에 들어가 힌트 하나가 돼요. 4명이면 2+2로 힌트 2개, 6명이면 3개.',
            '홀수 인원은 셋이 돌아가며 둘씩 짝을 지어요 (A·B → B·C → C·A). 5명은 2명 짝 하나와 이렇게 도는 셋이에요. 짝과 앞뒤는 라운드마다 바뀌어요.',
            '힌트가 나오면 **버저**. 먼저 누른 사람이 답해요. 맞히면 **+1**, 틀리면 **−1**이고 그 힌트에서는 다시 못 눌러요.',
            '아무도 못 맞히면 다음 힌트. 한 문제에 힌트는 16개까지예요.',
            '아이템은 **대결에서만**, 게임마다 하나씩: **DOUBLE**(맞히면 +2, 틀려도 −1), **SECRET**(그 라운드 첫 힌트에서 내 수를 숨김), **무감점**(그 라운드 오답 감점 없음). 라운드 시작 전에 골라요.',
            '정답은 게임이 끝날 때까지 공개하지 않아요. 결과 화면에는 문제, 힌트, 정답이 남고 규칙은 비밀이에요.',
          ] },
        ],
      },
      {
        id: 'hint-tricks',
        onGamePage: true,
        level: 'beginner',
        title: '힌트를 잘 뽑는 요령 다섯 가지',
        lead: '좋은 실험은 한 번에 한 가지만 바꿔요.',
        blocks: [
          { type: 'cards', columns: 1, items: [
            { tag: '1', title: '한 수를 고정하고 다른 수만 바꾸기', body: '앞에 1, 그다음 10을 넣는 식으로 내 수만 바꿔 보세요. 챌린지에서는 짝 수가 랜덤이라 짝 수가 비슷할 때 비교하면 좋고, 대결에서는 짝과 미리 "나는 1, 너는 10"처럼 맞추면 깔끔한 비교가 돼요.' },
            { tag: '2', title: '1이나 같은 수 넣어 보기', body: '1은 계산을 단순하게 만들어요. 1 ✦ 1, 7 ✦ 7처럼 같은 수를 넣으면 두 수를 같게 다루는지, 차를 쓰는지(같은 수면 0이 되는지)도 보여요.' },
            { tag: '3', title: '자릿수가 다른 수 넣어 보기', body: '7, 77, 777처럼 자릿수만 다른 수를 넣어 보세요. 결과가 크기를 따라가면 계산이고, 자릿수나 숫자 모양을 따라가면 "숫자를 쓰는 법"이 규칙이에요.' },
            { tag: '4', title: '앞/뒤 바꿔 보기', body: '같은 수를 한 번은 앞에, 한 번은 뒤에. 결과가 같으면 두 수를 똑같이 다루는 규칙이고, 다르면 **순서가 중요한 규칙**이에요. 이 한 번으로 후보가 반으로 줄어요.' },
            { tag: '5', title: '결과의 크기와 모양으로 계열 짐작하기', body: '결과가 늘 한두 자리면 무언가를 **세는** 규칙, 두 수보다 훨씬 크면 **곱하거나 이어 쓰는** 규칙, 같은 덩어리가 반복되면 **이어 쓰기**예요. 늘 짝수, 늘 10의 배수 같은 특징도 큰 단서예요.' },
          ] },
          { type: 'callout', tone: 'tip', title: '문제의 수 바로 옆을 찔러 보기', text: '문제에 나온 수는 부를 수 없지만 바로 옆 수는 돼요. 54가 나왔다면 53이나 55를 불러 보세요. 결과가 조금씩만 바뀌는 규칙이라면 답이 어디쯤일지 감이 와요.' },
        ],
      },
      {
        id: 'worked',
        onGamePage: true,
        level: 'beginner',
        title: '연습 규칙으로 따라 풀기',
        lead: '아래 규칙들은 연습용이에요. 실제 게임에는 나오지 않아요.',
        blocks: [
          { type: 'h3', text: '연습 1 · 54 ✦ 76 = ? (짝 수 3으로 고정)' },
          { type: 'table', head: ['부른 수', '힌트', '알게 된 것'], rows: [
            ['1 (앞)', '1 ✦ 3 = 5', '작은 수를 넣으니 결과가 작아요. 계산 쪽일 가능성.'],
            ['1 (뒤)', '3 ✦ 1 = 7', '앞뒤를 바꾸니 달라졌어요: 순서가 중요해요.'],
            ['10 (앞)', '10 ✦ 3 = 23', '앞 수가 9 늘자 결과가 18 늘었어요: 앞 수는 두 배.'],
          ], caption: '정리: 앞 수 × 2 + 뒤 수. 54 × 2 + 76 = **184**.' },
          { type: 'h3', text: '연습 2 · 54 ✦ 76 = ? (짝 수 40)' },
          { type: 'table', head: ['부른 수', '힌트', '알게 된 것'], rows: [
            ['1 (앞)', '1 ✦ 40 = 40', '1이 사라졌어요. 결과가 10의 배수예요.'],
            ['4 (앞)', '4 ✦ 40 = 40', '4도 사라져요.'],
            ['5 (앞)', '5 ✦ 40 = 50', '5에서 10이 됐어요: 반올림!'],
            ['15 (앞)', '15 ✦ 40 = 60', '15 → 20. 각각 10 단위로 반올림해 더해요.'],
          ], caption: '정리: 54 → 50, 76 → 80, 50 + 80 = **130**. 4와 5 사이를 찔러 본 게 결정타였어요.' },
          { type: 'h3', text: '연습 3 · 54 ✦ 76 = ? (짝 수 46)' },
          { type: 'table', head: ['부른 수', '힌트', '알게 된 것'], rows: [
            ['2 (앞)', '2 ✦ 46 = 0', '결과가 0! 크기와 상관없는 규칙.'],
            ['1 (앞)', '1 ✦ 46 = 1', '1을 넣으면 1. 무언가를 세는 것 같아요.'],
            ['135 (앞)', '135 ✦ 46 = 3', '홀수 숫자 1, 3, 5가 세 개.'],
          ], caption: '정리: 홀수 숫자 세기. 5, 4, 7, 6 중 홀수는 5와 7 → **2**. 자릿수가 다른 수(135)를 넣은 게 컸어요.' },
          { type: 'h3', text: '연습 4 · 54 ✦ 76 = ? (짝 수 13)' },
          { type: 'table', head: ['부른 수', '힌트', '알게 된 것'], rows: [
            ['1 (앞)', '1 ✦ 13 = 1212', '같은 덩어리 12가 두 번!'],
            ['10 (앞)', '10 ✦ 13 = 33', '덩어리 3이 두 번. 13 − 10 = 3.'],
            ['30 (뒤)', '13 ✦ 30 = 1717', '30 − 13 = 17. 순서와 상관없이 차.'],
          ], caption: '정리: 두 수의 차를 두 번 쓰기. 76 − 54 = 22 → **2222**. 결과의 "모양"이 바로 단서였어요.' },
          { type: 'callout', tone: 'note', title: '연습 규칙은 게임 안에서도', text: '게임 화면 위쪽의 「튜토리얼」에서 연습 1을 손으로 따라 해 보고, 「연습 문제 더 풀기」로 연습 2~4를 랜덤 문제로 풀 수 있어요. 실제 규칙은 이보다 다양해요. 숫자를 읽는 법, 쓰는 모양, 자리 놀이 같은 발상 규칙이 많아요.' },
        ],
      },
      {
        id: 'challenge',
        level: 'intermediate',
        title: '챌린지: 50번을 아끼는 법',
        blocks: [
          { type: 'list', items: [
            '쉬운 문제는 힌트 2~3개, 어려운 문제는 5개 이상이 드는 게 보통이에요. 한 문제에 7~8번을 넘게 썼다면 **넘기기**(1번)가 더 싸요.',
            '시간 제한이 없으니 힌트를 부르기 전에 "이 수로 무엇을 확인할지" 먼저 정하세요. 생각은 공짜, 수 부르기는 유료예요.',
            '넘긴 문제와 푼 문제의 정답은 바로 보여 줘요. 그 문제의 힌트와 정답을 다시 보며 규칙을 떠올려 보면 다음 판에 도움이 돼요.',
            '수 부르기가 얼마 안 남았을 때는 힌트보다 **답 한 번**이 나을 때가 많아요. 0번이 되어도 마지막 답은 한 번 낼 수 있어요.',
            '막히면 「랭커들의 풀이」를 재생해 보세요. 랭커들이 어떤 수로 실험했는지 보면 요령이 보여요.',
          ] },
          { type: 'callout', tone: 'tip', title: '틀린 답도 정보', text: '틀린 답은 수 부르기를 하나 쓰지만, 내 가설이 틀렸다는 확실한 정보예요. 다만 같은 가설에서 나온 답을 두 번 내지는 마세요.' },
        ],
      },
      {
        id: 'versus',
        level: 'advanced',
        title: '대결: 버저 타이밍과 아이템',
        blocks: [
          { type: 'cards', columns: 1, items: [
            { title: '버저는 기대값', body: '맞히면 +1, 틀리면 −1이니 **확신이 반을 넘을 때** 누르는 게 이득이에요. 상대가 같은 힌트를 보고 있으니, 확신이 생기면 망설이지 마세요. 반대로 반반이면 다음 힌트를 기다리는 게 나아요.' },
            { title: '답을 미리 계산해 두기', body: '힌트가 나오는 동안 내 가설로 답을 미리 구해 두면, 버저를 누르고 바로 입력할 수 있어요. 답할 시간은 20초예요.' },
            { title: '내 수는 나만의 실험', body: '힌트는 모두가 보지만, 내 수를 왜 골랐는지는 나만 알아요. 짝의 수와 섞여도 의미가 남는 수(1, 10, 같은 숫자 반복)를 고르면 나에게 더 유리한 정보가 돼요.' },
            { title: 'SECRET은 결정적인 실험에', body: 'SECRET은 그 라운드에서 내가 처음 부르는 수를 숨겨요. 결과는 모두 보지만 입력을 반만 아니, 그 힌트는 사실상 나만의 것이 돼요. 규칙의 종류를 가르는 좋은 실험 수를 준비해 두었다가 쓰세요.' },
            { title: 'DOUBLE은 어려운 라운드에', body: '라운드는 쉬운 문제에서 어려운 문제로 가요. 어려운 문제일수록 맞히는 사람이 적어 DOUBLE의 +2가 승부를 갈라요.' },
            { title: '무감점은 반반일 때', body: '무감점 라운드에는 틀려도 잃을 게 없어요. 확신이 낮아도 일찍 눌러 보고, 틀리면 그 답이 아니라는 정보까지 얻으세요.' },
          ] },
        ],
      },
    ],
    faq: [
      { q: '규칙은 몇 개나 있나요?', a: '백 개가 넘고, 쉬움·보통·어려움으로 나뉘어 있어요. 원작 결승의 규칙도 들어 있지만 대부분은 PUZZLTHINK가 새로 만든 발상 규칙이에요.' },
      { q: '문제를 풀면 규칙을 알려 주나요?', a: '아니요. 정답은 보여 주지만 규칙 이름은 공개하지 않아요. 다른 사람이 같은 규칙을 만났을 때 "아!" 하는 재미를 지키기 위해서예요. 튜토리얼과 공략의 연습 규칙만 공개돼요.' },
      { q: '시간 제한이 있나요? 중간에 나가도 되나요?', a: '시간 제한은 없어요. 판은 서버에 저장돼서, 창을 닫거나 다른 기기로 옮겨도 로그인만 하면 이어서 할 수 있어요.' },
      { q: '0이나 음수를 넣을 수 있나요?', a: '아니요. 1부터 999,999까지의 자연수만 넣을 수 있어요. 답은 0일 수도 있어요.' },
      { q: '「랭커들의 풀이」에는 무엇이 보이나요?', a: '1~3등 판의 문제, 부른 수와 위치, 힌트, 낸 답(오답 포함), 넘긴 기록이 시간 순서대로 보여요. 규칙은 보여 주지 않아요. 그 아래 댓글은 로그인한 회원이 쓸 수 있어요.' },
      { q: '친구 대결에서 정답을 맞힌 사람의 답이 보이나요?', a: '원작처럼 바로 보이지 않아요. 누가 맞혔는지만 나오고, 정답은 게임이 끝난 뒤 결과 화면에서 한꺼번에 보여 줘요.' },
    ],
    cta: { title: '숨은 규칙을 찾아 보세요', body: '수 50번으로 몇 문제나 풀 수 있을까요? 친구와 2~6명 대결도 할 수 있어요.', button: '미스터리 사인 하기' },
    disclaimer: '「더 지니어스: 그랜드 파이널」의 게임을 바탕으로 한 비공식 팬 게임이에요. 문제와 규칙은 PUZZLTHINK가 새로 만들었어요.',
  },
  en: {
    meta: {
      title: 'Mystery Sign guide — how to play, getting good hints, buzzing and items | PUZZLTHINK',
      description: 'Play Mystery Sign, the second game of The Genius: Grand Final’s final, on the web. How to play, five ways to get useful hints, worked examples on practice rules, making 50 calls last, and when to buzz and use items.',
      keywords: ['Mystery Sign', 'Mystery Sign guide', 'The Genius Grand Final', 'hidden rule game', 'induction puzzle', 'number riddle game', '미스터리 사인'],
    },
    title: 'Mystery Sign guide',
    lead: 'Feed it numbers, read what comes out, and unmask the sign.',
    intro: [
      'In Mystery Sign you work out what the symbol in the middle of a puzzle like **54 ✦ 76 = ?** does. Call a number and you get a **hint** computed by the same sign; the more hints, the clearer the rule. Once you have it, answer the puzzle.',
      'The real rules are never published, so every worked example here uses **practice rules** that appear only in the tutorial and this guide, never in the real game. The way of working is exactly the same.',
    ],
    gamePageTitle: 'Mystery Sign online — The Genius: Grand Final, final game 2: find the hidden rule',
    summary: 'How to play, five hint tricks, practice-rule walkthroughs, saving calls, buzzing and items.',
    sections: [
      {
        id: 'background',
        onGamePage: true,
        title: 'What is it?',
        blocks: [
          { type: 'p', text: 'An induction game from the final of The Genius: Grand Final, brought to the web by PUZZLTHINK. A puzzle is two numbers with a **mystery sign** between them; what the sign computes is not revealed. Players feed in positive whole numbers for hints and use them to work out the puzzle’s answer.' },
          { type: 'p', text: 'This version has well over a hundred rules, and they live only on the server. Your screen gets the puzzle and the hints; the server checks your answer too. Solving a puzzle never shows the rule’s name, so the "aha" is all yours.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: 'How to play',
        blocks: [
          { type: 'h3', text: 'The solo challenge' },
          { type: 'list', items: [
            '**50 calls** per run and **no time limit**. Each call pairs your number with a random 1–99 and gives one hint.',
            'Put your number **in front** or **behind**: some rules care about the order.',
            'Numbers go from 1 to 999,999. The two numbers shown in the puzzle cannot be called, and the random partner is never one of them.',
            'A **wrong answer** or a **skip** costs one call too. With no calls left you still get one last answer.',
            'Your run is saved on the server: close the app or switch devices (signed in) and carry on. You have one run in progress at a time.',
            'Score: puzzles solved. Ties go to fewer wrong answers, then whoever finished first. Early puzzles are easy, later ones hard.',
            'Under the ranking, **How the top players solved it** sums up the top three runs puzzle by puzzle and replays their calls, hints and answers in order. The rules stay secret there too.',
          ] },
          { type: 'h3', text: 'Friends (2–6 players)' },
          { type: 'list', items: [
            'For each puzzle, **pairs** give one number each: one goes in front, the other behind, and that makes one hint. Four players give two hints at a time, six give three.',
            'An odd count has three players taking turns two at a time (A·B → B·C → C·A); five are a pair plus such a three. Pairs and sides change every round.',
            'After the hints, **buzz**. First to buzz answers: right **+1**, wrong **−1**, and no second buzz on that hint.',
            'If nobody gets it, another hint. A puzzle has up to 16 hints.',
            'Items, **matches only**, once each per game: **DOUBLE** (right +2, wrong still −1), **SECRET** (hides your number in your first hint of the round), **NO PENALTY** (no minus for a wrong answer that round). Chosen before a round.',
            'Answers stay hidden until the game ends. The end screen shows the puzzles, hints and answers; the rules stay secret.',
          ] },
        ],
      },
      {
        id: 'hint-tricks',
        onGamePage: true,
        level: 'beginner',
        title: 'Five ways to get good hints',
        lead: 'A good experiment changes one thing at a time.',
        blocks: [
          { type: 'cards', columns: 1, items: [
            { tag: '1', title: 'Hold one number, change the other', body: 'Call 1 in front, then 10, changing only your number. In the challenge the partner is random, so compare hints whose partners are close; in a match, agree with your partner ("I play 1, you play 10") for a clean comparison.' },
            { tag: '2', title: 'Try 1, or the same number twice', body: '1 keeps the working simple. 1 ✦ 1 or 7 ✦ 7 shows whether both numbers are treated alike, and whether a difference is involved (equal numbers give 0).' },
            { tag: '3', title: 'Try numbers of different lengths', body: 'Try 7, 77, 777. If the result follows the size, it is arithmetic; if it follows the number of digits or their shapes, the rule is about how numbers are written.' },
            { tag: '4', title: 'Swap the sides', body: 'The same number once in front, once behind. Same result: both numbers are treated alike. Different: **order matters**. One call halves the candidates.' },
            { tag: '5', title: 'Read the size and shape of the result', body: 'Results that stay one or two digits suggest **counting** something; results far bigger than both numbers suggest **multiplying or gluing**; a repeated chunk means **gluing**. Always even, always a multiple of ten: big clues too.' },
          ] },
          { type: 'callout', tone: 'tip', title: 'Probe right next to the puzzle’s numbers', text: 'You cannot call a number shown in the puzzle, but its neighbours are fine. If the puzzle shows 54, try 53 or 55. When a rule changes the result only a little, that tells you roughly where the answer lies.' },
        ],
      },
      {
        id: 'worked',
        onGamePage: true,
        level: 'beginner',
        title: 'Worked examples on practice rules',
        lead: 'These rules are for practice only. They never appear in the real game.',
        blocks: [
          { type: 'h3', text: 'Practice 1 · 54 ✦ 76 = ? (partner fixed at 3)' },
          { type: 'table', head: ['Call', 'Hint', 'What it tells you'], rows: [
            ['1 (front)', '1 ✦ 3 = 5', 'A small input, a small result: probably arithmetic.'],
            ['1 (behind)', '3 ✦ 1 = 7', 'Swapping sides changed it: order matters.'],
            ['10 (front)', '10 ✦ 3 = 23', 'The front went up 9, the result up 18: the front is doubled.'],
          ], caption: 'So: front × 2 + back. 54 × 2 + 76 = **184**.' },
          { type: 'h3', text: 'Practice 2 · 54 ✦ 76 = ? (partner 40)' },
          { type: 'table', head: ['Call', 'Hint', 'What it tells you'], rows: [
            ['1 (front)', '1 ✦ 40 = 40', 'The 1 vanished, and the result is a multiple of ten.'],
            ['4 (front)', '4 ✦ 40 = 40', 'The 4 vanishes too.'],
            ['5 (front)', '5 ✦ 40 = 50', '5 became 10: rounding!'],
            ['15 (front)', '15 ✦ 40 = 60', '15 → 20. Each is rounded to tens, then added.'],
          ], caption: 'So: 54 → 50, 76 → 80, 50 + 80 = **130**. Probing between 4 and 5 settled it.' },
          { type: 'h3', text: 'Practice 3 · 54 ✦ 76 = ? (partner 46)' },
          { type: 'table', head: ['Call', 'Hint', 'What it tells you'], rows: [
            ['2 (front)', '2 ✦ 46 = 0', 'Zero! Size does not matter.'],
            ['1 (front)', '1 ✦ 46 = 1', '1 gives 1: something is being counted.'],
            ['135 (front)', '135 ✦ 46 = 3', 'Three odd digits: 1, 3, 5.'],
          ], caption: 'So: count the odd digits. Of 5, 4, 7, 6 the odd ones are 5 and 7 → **2**. A number of a different length (135) cracked it.' },
          { type: 'h3', text: 'Practice 4 · 54 ✦ 76 = ? (partner 13)' },
          { type: 'table', head: ['Call', 'Hint', 'What it tells you'], rows: [
            ['1 (front)', '1 ✦ 13 = 1212', 'One chunk, 12, twice!'],
            ['10 (front)', '10 ✦ 13 = 33', 'The chunk 3, twice. 13 − 10 = 3.'],
            ['30 (behind)', '13 ✦ 30 = 1717', '30 − 13 = 17: the difference, either way round.'],
          ], caption: 'So: the difference written twice. 76 − 54 = 22 → **2222**. The shape of the result was the clue.' },
          { type: 'callout', tone: 'note', title: 'Practice rules in the game', text: 'Open Tutorial at the top of the game to do practice 1 by hand, then More practice puzzles for practice 2–4 on random puzzles. The real rules are more varied: lots of lateral ideas about reading numbers, the shapes of digits and games with digits.' },
        ],
      },
      {
        id: 'challenge',
        level: 'intermediate',
        title: 'The challenge: making 50 calls last',
        blocks: [
          { type: 'list', items: [
            'Easy puzzles usually take 2–3 hints, hard ones 5 or more. Past 7 or 8 calls on one puzzle, a **skip** (one call) is cheaper.',
            'There is no clock, so decide what a call should test before you make it. Thinking is free; calls are not.',
            'Solved and skipped puzzles show their answers right away. Looking at their hints again with the answer in mind helps next time.',
            'With few calls left, one **answer** is often worth more than another hint. Even at zero you get one last answer.',
            'Stuck? Replay the top players’ runs and watch which numbers they test with.',
          ] },
          { type: 'callout', tone: 'tip', title: 'Wrong answers teach too', text: 'A wrong answer costs a call, but it proves your idea wrong. Just never give two answers from the same idea.' },
        ],
      },
      {
        id: 'versus',
        level: 'advanced',
        title: 'Matches: buzzing and items',
        blocks: [
          { type: 'cards', columns: 1, items: [
            { title: 'The buzz is a bet', body: 'Right +1, wrong −1: buzz when you are **more than half sure**. Everyone sees the same hint, so do not wait once you are sure; at fifty-fifty, wait for the next hint.' },
            { title: 'Have the answer ready', body: 'Work out the answer from your idea while the hints come in, so you can type it the moment you buzz. You get 20 seconds.' },
            { title: 'Your number is your experiment', body: 'Everyone sees the hint, but only you know why you picked your number. Numbers that stay meaningful whatever your partner picks (1, 10, repeated digits) teach you more than them.' },
            { title: 'SECRET on a key test', body: 'SECRET hides the first number you call that round. Everyone sees the result but knows only half the input, so the hint is really yours. Save a number that splits the rule types for it.' },
            { title: 'DOUBLE on a hard round', body: 'Rounds go from easy to hard. Hard puzzles have fewer solvers, so DOUBLE’s +2 decides games there.' },
            { title: 'NO PENALTY on a hunch', body: 'In a NO PENALTY round a wrong answer costs nothing. Buzz early on a hunch; if it is wrong, you have learned what the answer is not.' },
          ] },
        ],
      },
    ],
    faq: [
      { q: 'How many rules are there?', a: 'Well over a hundred, in easy, normal and hard. The rules of the original final are among them, but most are new ones made for PUZZLTHINK.' },
      { q: 'Does solving a puzzle tell me the rule?', a: 'No. You see the answer, never the rule’s name, so the next player still gets their "aha". Only the practice rules of the tutorial and this guide are public.' },
      { q: 'Is there a time limit? Can I leave mid-run?', a: 'No time limit. Your run is saved on the server: close the app or switch devices, sign in, and carry on.' },
      { q: 'Can I call 0 or a negative number?', a: 'No: whole numbers from 1 to 999,999 only. An answer can be 0, though.' },
      { q: 'What do the top players’ replays show?', a: 'The puzzles of each top-three run and, in order, every number called (and on which side), each hint, each answer (wrong ones too) and each skip. Never the rules. Members can comment below them.' },
      { q: 'Do I see the answer when a friend solves it?', a: 'Not right away, as in the original. You see who got it; the answers come all together on the end screen.' },
    ],
    cta: { title: 'Find the hidden rules', body: 'How many puzzles can you crack with 50 calls? Or play 2–6 friends.', button: 'Play Mystery Sign' },
    disclaimer: 'An unofficial fan game based on a game from The Genius: Grand Final. The puzzles and rules are PUZZLTHINK’s own.',
  },
};

export default guide;
