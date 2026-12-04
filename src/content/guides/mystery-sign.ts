// 미스터리 사인 guide. Rules and numbers follow src/lib/mysterySign.ts (30 calls, random partner 1–99, numbers
// 1–999999, a wrong answer or a skip costs a call, with no call left one last answer) and src/lib/mysterySignRoom.ts
// (2–6 players, pairs / a rotating three, 16 hints per puzzle, buzz +1/−1 with one buzz per seat per hint, rounds 3/5/7/11,
// buzz time 20/40/60 s, DOUBLE · SECRET · 무감점 once each per game). The rules of the hidden signs themselves are
// private (they live on the server only), so this guide never names one: it is about how to experiment.
import type { GameGuide } from './types';

const guide: GameGuide = {
  game: 'mysterySign',
  origin: { kind: 'show', show: 'genius34' },
  updated: '2026-12-05',
  related: ['equationSignal', 'equationTower', 'hiddenWord', 'gyulhap'],
  ko: {
    meta: {
      title: '미스터리 사인 공략 — 더 지니어스 그랜드 파이널 결승, 숨은 규칙 찾기 | PUZZLTHINK',
      description: '더 지니어스: 그랜드 파이널 결승 2회전 미스터리 사인을 웹에서. 숨은 규칙을 찾는 실험 설계법, 좋은 첫 수, 앞/뒤 바꿔 보기, 챌린지에서 수 부르기 30번을 아끼는 법, 친구 대결의 버저 타이밍과 아이템 쓰는 때까지 정리했어요.',
      keywords: ['미스터리 사인', '미스터리 사인 게임', '더 지니어스 미스터리 사인', '그랜드 파이널 결승', '더 지니어스 결승 게임', '숨은 규칙 찾기', '규칙 추리 게임', '넌센스 퀴즈 숫자'],
    },
    title: '미스터리 사인 공략',
    lead: '수를 넣어 보고, 나온 결과로 기호의 정체를 밝혀요.',
    intro: [
      '미스터리 사인은 **54 ✦ 76 = ?** 같은 문제의 가운데 기호가 무슨 일을 하는지 알아내는 게임이에요. 내가 수를 하나 넣으면 같은 기호로 계산한 **힌트**가 나오고, 힌트가 쌓일수록 규칙의 모양이 드러나요. 규칙을 찾으면 문제의 답을 내요.',
      '여기서 나오는 규칙은 평범한 사칙연산만이 아니에요. 숫자를 읽는 법, 쓰는 모양, 자리 놀이처럼 "아, 그거였어?" 하게 되는 발상 규칙이 많아요. 이 공략은 특정 규칙을 알려 주지 않아요. 대신 **어떤 수를 넣어야 규칙이 빨리 드러나는지**, 챌린지와 친구 대결에서 무엇을 아껴야 하는지를 정리했어요.',
    ],
    gamePageTitle: '미스터리 사인 온라인 — 더 지니어스 그랜드 파이널 결승 2회전, 숨은 규칙 찾기',
    summary: '좋은 실험 수, 앞/뒤 바꿔 보기, 수 부르기 아끼기, 버저 타이밍과 아이템.',
    sections: [
      {
        id: 'background',
        onGamePage: true,
        title: '어떤 게임인가요',
        blocks: [
          { type: 'p', text: '「더 지니어스: 그랜드 파이널」 결승 2회전에서 나온 귀납 추리 게임을 PUZZLTHINK가 웹으로 옮겼어요. 문제는 두 수와 가운데의 **미스터리 사인**으로 되어 있고, 사인이 뜻하는 계산은 알려 주지 않아요. 플레이어는 0이 아닌 자연수를 넣어 힌트를 받고, 힌트들로 규칙을 맞혀 문제의 답을 말해요.' },
          { type: 'p', text: '이 사이트의 미스터리 사인에는 규칙이 수십 개 있고, 규칙은 서버에만 있어요. 화면에는 문제와 힌트만 오고, 정답 확인도 서버가 해요. 문제를 풀어도 규칙 이름은 보여 주지 않으니, "아!" 하는 순간은 온전히 내 몫이에요.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: '규칙',
        blocks: [
          { type: 'h3', text: '혼자 하는 챌린지' },
          { type: 'list', items: [
            '한 판에 **수 부르기 30번**. 수를 하나 부르면 1~99 중 랜덤한 수와 짝지어 힌트가 하나 나와요.',
            '내 수를 **앞**에 둘지 **뒤**에 둘지 골라요. 순서가 중요한 규칙도 있어요.',
            '부를 수 있는 수는 1~999,999. 문제의 두 수를 한 힌트에 함께 쓸 수는 없어요 (하나는 괜찮아요).',
            '**오답**과 **넘기기**도 수 부르기 1번을 써요. 수 부르기를 다 쓰면 마지막으로 한 번 답할 수 있어요.',
            '점수는 맞힌 문제 수. 같으면 오답이 적은 쪽, 그다음 시간이 짧은 쪽이 위예요. 앞 문제일수록 쉽고 갈수록 어려워져요.',
          ] },
          { type: 'h3', text: '친구 대결 (2~6명)' },
          { type: 'list', items: [
            '문제가 나오면 **짝끼리 수를 하나씩** 내요. 한 사람 수는 앞에, 다른 사람 수는 뒤에 들어가 힌트 하나가 돼요. 4명이면 2+2로 힌트 2개, 6명이면 3개.',
            '홀수 인원은 셋이 돌아가며 둘씩 짝을 지어요 (A·B → B·C → C·A). 5명은 2명 짝 하나와 이렇게 도는 셋이에요. 짝과 앞뒤는 라운드마다 바뀌어요.',
            '힌트가 나오면 **버저**. 먼저 누른 사람이 답해요. 맞히면 **+1**, 틀리면 **−1**이고 그 힌트에서는 다시 못 눌러요.',
            '아무도 못 맞히면 다음 힌트. 한 문제에 힌트는 16개까지예요.',
            '아이템은 게임마다 하나씩: **DOUBLE**(맞히면 +2, 틀려도 −1), **SECRET**(그 라운드 첫 힌트에서 내 수를 숨김), **무감점**(그 라운드 오답 감점 없음). 라운드 시작 전에 골라요.',
            '정답은 게임이 끝날 때까지 공개하지 않아요. 결과 화면에는 문제, 힌트, 정답이 남고 규칙은 비밀이에요.',
          ] },
        ],
      },
      {
        id: 'first-calls',
        onGamePage: true,
        level: 'beginner',
        title: '첫 수는 이렇게',
        lead: '첫 힌트 두세 개는 "규칙의 종류"를 가르는 데 써요.',
        blocks: [
          { type: 'cards', columns: 1, items: [
            { title: '작고 깔끔한 수', body: '**1, 2, 10** 같은 수는 계산이 단순해 결과가 어떻게 만들어졌는지 보기 쉬워요. 랜덤 짝이 붙어도 내 수의 효과를 가려내기 좋아요.' },
            { title: '앞/뒤를 바꿔 보기', body: '같은 수를 한 번은 앞에, 한 번은 뒤에 넣어 보세요. 결과가 같으면 두 수를 똑같이 다루는 규칙이고, 다르면 **순서가 중요한 규칙**이에요. 이 한 번으로 후보가 반으로 줄어요.' },
            { title: '크기가 아니라 모양이 다른 수', body: '결과가 수의 크기와 상관없어 보이면 계산이 아닐 수 있어요. 자릿수가 다른 수, 같은 숫자가 반복되는 수(111), 0이 든 수를 넣어 보면 "숫자를 어떻게 쓰는지"가 중요한 규칙이 드러나요.' },
            { title: '문제의 수를 하나 빌리기', body: '문제의 두 수 중 하나를 내 수로 넣으면, 문제와 반쯤 닮은 힌트를 얻어요. 두 수를 한꺼번에 쓸 수는 없지만, 하나만 써도 답에 꽤 가까워질 때가 많아요.' },
          ] },
        ],
      },
      {
        id: 'reading-hints',
        level: 'intermediate',
        title: '힌트 읽는 법',
        blocks: [
          { type: 'list', items: [
            '**결과의 길이**를 보세요. 힌트가 유난히 길면 수를 이어 붙이는 규칙, 늘 한두 자리면 무언가를 세는 규칙일 가능성이 커요.',
            '**결과에 내 숫자가 보이는지** 보세요. 내가 넣은 숫자가 그대로, 혹은 순서만 바뀌어 나타나면 계산보다 "자리 놀이"예요.',
            '**변하지 않는 것**을 찾으세요. 한쪽 수를 바꿔도 결과가 그대로라면, 그쪽 수는 규칙에 쓰이지 않거나 아주 일부만 쓰이는 거예요.',
            '**짝수·홀수, 늘 어떤 수의 배수인지**도 단서예요. 결과가 늘 짝수라면 무엇인가를 두 번 더했을지 몰라요.',
            '확신이 들면 **힌트 하나로 확인**해요. 내 가설로 결과를 미리 계산해 보고, 맞으면 그때 답해요.',
          ] },
          { type: 'callout', tone: 'tip', title: '틀린 답도 정보', text: '챌린지에서 틀린 답은 수 부르기를 하나 쓰지만, 내 가설이 틀렸다는 확실한 정보예요. 다만 같은 가설에서 나온 답을 두 번 내지는 마세요.' },
        ],
      },
      {
        id: 'challenge',
        level: 'intermediate',
        title: '챌린지: 30번을 아끼는 법',
        blocks: [
          { type: 'list', items: [
            '쉬운 문제는 힌트 2~3개, 어려운 문제는 5개 이상이 드는 게 보통이에요. 한 문제에 7~8번을 넘게 썼다면 **넘기기**(1번)가 더 싸요.',
            '넘긴 문제와 푼 문제의 정답은 바로 보여 줘요. 그 문제의 힌트와 정답을 다시 보며 규칙을 떠올려 보면 다음 판에 도움이 돼요.',
            '수 부르기가 얼마 안 남았을 때는 힌트보다 **답 한 번**이 나을 때가 많아요. 0번이 되어도 마지막 답은 한 번 낼 수 있어요.',
          ] },
        ],
      },
      {
        id: 'versus',
        level: 'advanced',
        title: '친구 대결: 버저와 아이템',
        blocks: [
          { type: 'cards', columns: 1, items: [
            { title: '내 수는 나만의 실험', body: '힌트는 모두가 보지만, 내 수를 왜 골랐는지는 나만 알아요. 상대 수와 섞여도 의미가 남는 수(1, 10, 같은 숫자 반복)를 고르면 나에게만 유리한 정보가 돼요.' },
            { title: '버저의 기대값', body: '맞히면 +1, 틀리면 −1이니 **확신이 반을 넘을 때** 누르는 게 이득이에요. 무감점 라운드에서는 확신이 낮아도 눌러 볼 만해요.' },
            { title: 'SECRET은 첫 힌트에', body: 'SECRET은 그 라운드에서 내가 처음 부르는 수를 숨겨요. 결과는 모두 보지만 입력을 반만 아니, 그 힌트는 사실상 나만의 것이 돼요. 규칙을 가르는 좋은 실험 수를 준비해 두었다가 쓰세요.' },
            { title: 'DOUBLE은 어려운 라운드에', body: '라운드는 쉬운 문제에서 어려운 문제로 가요. 어려운 문제일수록 맞히는 사람이 적어 DOUBLE의 +2가 승부를 갈라요.' },
          ] },
        ],
      },
    ],
    faq: [
      { q: '규칙은 몇 개나 있나요?', a: '수십 개가 있고, 쉬움·보통·어려움으로 나뉘어 있어요. 원작 결승의 규칙도 들어 있지만 대부분은 PUZZLTHINK가 새로 만든 발상 규칙이에요.' },
      { q: '문제를 풀면 규칙을 알려 주나요?', a: '아니요. 정답은 보여 주지만 규칙 이름은 공개하지 않아요. 다른 사람이 같은 규칙을 만났을 때 "아!" 하는 재미를 지키기 위해서예요.' },
      { q: '0이나 음수를 넣을 수 있나요?', a: '아니요. 1부터 999,999까지의 자연수만 넣을 수 있어요. 답은 0일 수도 있어요.' },
      { q: '챌린지 기록은 어디에 남나요?', a: '로그인하고 한 판을 끝내면 서버가 기록해요. 맞힌 문제 수로 순위가 정해지고, 1위는 왕관 아이콘을 받아요.' },
      { q: '친구 대결에서 정답을 맞힌 사람의 답이 보이나요?', a: '원작처럼 바로 보이지 않아요. 누가 맞혔는지만 나오고, 정답은 게임이 끝난 뒤 결과 화면에서 한꺼번에 보여 줘요.' },
    ],
    cta: { title: '숨은 규칙을 찾아 보세요', body: '수 30번으로 몇 문제나 풀 수 있을까요? 친구와 2~6명 대결도 할 수 있어요.', button: '미스터리 사인 하기' },
    disclaimer: '「더 지니어스: 그랜드 파이널」의 게임을 바탕으로 한 비공식 팬 게임이에요. 문제와 규칙은 PUZZLTHINK가 새로 만들었어요.',
  },
  en: {
    meta: {
      title: 'Mystery Sign guide — The Genius: Grand Final, find the hidden rule | PUZZLTHINK',
      description: 'Play Mystery Sign, the second game of The Genius: Grand Final’s final, on the web. How to design your experiments, good first calls, swapping front and back, saving your 30 calls in the challenge, and when to buzz and use items against friends.',
      keywords: ['Mystery Sign', 'The Genius Grand Final', 'hidden rule game', 'induction puzzle', 'number riddle game', '미스터리 사인'],
    },
    title: 'Mystery Sign guide',
    lead: 'Feed it numbers, read what comes out, and unmask the sign.',
    intro: [
      'In Mystery Sign you work out what the symbol in the middle of a puzzle like **54 ✦ 76 = ?** does. Call a number and you get a **hint** computed by the same sign; the more hints, the clearer the rule. Once you have it, answer the puzzle.',
      'The rules are not just arithmetic. Many are about how numbers are read, how they look when written, or games with their digits: the kind of rule that makes you say "oh, that’s it!". This guide never gives a rule away. It is about **which numbers reveal a rule fastest**, and what to save in the challenge and in a match with friends.',
    ],
    gamePageTitle: 'Mystery Sign online — The Genius: Grand Final, final game 2: find the hidden rule',
    summary: 'Good test numbers, swapping sides, saving calls, buzz timing and items.',
    sections: [
      {
        id: 'background',
        onGamePage: true,
        title: 'What is it?',
        blocks: [
          { type: 'p', text: 'An induction game from the final of The Genius: Grand Final, brought to the web by PUZZLTHINK. A puzzle is two numbers with a **mystery sign** between them; what the sign computes is not revealed. Players feed in positive whole numbers for hints and use them to work out the puzzle’s answer.' },
          { type: 'p', text: 'This version has dozens of rules, and they live only on the server. Your screen gets the puzzle and the hints; the server checks your answer too. Solving a puzzle never shows the rule’s name, so the "aha" is all yours.' },
        ],
      },
      {
        id: 'rules',
        onGamePage: true,
        title: 'Rules',
        blocks: [
          { type: 'h3', text: 'The solo challenge' },
          { type: 'list', items: [
            '**30 calls** per run. Each call pairs your number with a random 1–99 and gives one hint.',
            'Put your number **in front** or **behind**: some rules care about the order.',
            'Numbers go from 1 to 999,999. A hint may not use both of the puzzle’s numbers (one is fine).',
            'A **wrong answer** or a **skip** costs one call too. With no calls left you still get one last answer.',
            'Score: puzzles solved. Ties go to fewer wrong answers, then less time. Early puzzles are easy, later ones hard.',
          ] },
          { type: 'h3', text: 'Friends (2–6 players)' },
          { type: 'list', items: [
            'For each puzzle, **pairs** give one number each: one goes in front, the other behind, and that makes one hint. Four players give two hints at a time, six give three.',
            'An odd count has three players taking turns two at a time (A·B → B·C → C·A); five are a pair plus such a three. Pairs and sides change every round.',
            'After the hints, **buzz**. First to buzz answers: right **+1**, wrong **−1**, and no second buzz on that hint.',
            'If nobody gets it, another hint. A puzzle has up to 16 hints.',
            'Items, once each per game: **DOUBLE** (right +2, wrong still −1), **SECRET** (hides your number in your first hint of the round), **NO PENALTY** (no minus for a wrong answer that round). Chosen before a round.',
            'Answers stay hidden until the game ends. The end screen shows the puzzles, hints and answers; the rules stay secret.',
          ] },
        ],
      },
      {
        id: 'first-calls',
        onGamePage: true,
        level: 'beginner',
        title: 'Your first calls',
        lead: 'Spend the first two or three hints on telling the kind of rule apart.',
        blocks: [
          { type: 'cards', columns: 1, items: [
            { title: 'Small, clean numbers', body: 'Numbers like **1, 2 and 10** keep the working simple, so you can see how a result was made, even with a random partner.' },
            { title: 'Swap the sides', body: 'Try the same number once in front and once behind. Same result: the rule treats both numbers alike. Different: **order matters**. One call halves the candidates.' },
            { title: 'Different shapes, not sizes', body: 'If results ignore how big the numbers are, it may not be arithmetic at all. Try numbers of different lengths, repeated digits (111) or zeros to expose rules about how numbers are written.' },
            { title: 'Borrow one of the puzzle’s numbers', body: 'Calling one of the puzzle’s two numbers gives a hint half like the puzzle itself. You cannot use both at once, but one often gets you close.' },
          ] },
        ],
      },
      {
        id: 'reading-hints',
        level: 'intermediate',
        title: 'Reading the hints',
        blocks: [
          { type: 'list', items: [
            'Look at **how long the result is**. Unusually long results suggest numbers glued together; results that stay one or two digits suggest counting something.',
            'Look for **your own digits in the result**. If they come back as they were, or just reordered, it is a game with digits rather than a sum.',
            'Find **what does not change**. If changing one number leaves the result alone, that side is barely used, or not at all.',
            '**Even or odd, always a multiple of something**: clues too. Results that are always even may be something counted twice.',
            'When you are sure, **check with one hint**: predict the result first, and answer only if it matches.',
          ] },
          { type: 'callout', tone: 'tip', title: 'Wrong answers teach too', text: 'In the challenge a wrong answer costs a call, but it proves your idea wrong. Just never give two answers from the same idea.' },
        ],
      },
      {
        id: 'challenge',
        level: 'intermediate',
        title: 'The challenge: making 30 calls last',
        blocks: [
          { type: 'list', items: [
            'Easy puzzles usually take 2–3 hints, hard ones 5 or more. Past 7 or 8 calls on one puzzle, a **skip** (one call) is cheaper.',
            'Solved and skipped puzzles show their answers right away. Looking at their hints again with the answer in mind helps next time.',
            'With few calls left, one **answer** is often worth more than another hint. Even at zero you get one last answer.',
          ] },
        ],
      },
      {
        id: 'versus',
        level: 'advanced',
        title: 'Against friends: buzzing and items',
        blocks: [
          { type: 'cards', columns: 1, items: [
            { title: 'Your number is your experiment', body: 'Everyone sees the hint, but only you know why you picked your number. Numbers that stay meaningful whatever your partner picks (1, 10, repeated digits) teach you more than them.' },
            { title: 'The buzz is a bet', body: 'Right +1, wrong −1: buzz when you are **more than half sure**. In a NO PENALTY round, a hunch is worth a try.' },
            { title: 'SECRET on a key test', body: 'SECRET hides the first number you call that round. Everyone sees the result but knows only half the input, so the hint is really yours. Save a number that splits the rule types for it.' },
            { title: 'DOUBLE on a hard round', body: 'Rounds go from easy to hard. Hard puzzles have fewer solvers, so DOUBLE’s +2 decides games there.' },
          ] },
        ],
      },
    ],
    faq: [
      { q: 'How many rules are there?', a: 'Dozens, in easy, normal and hard. The rules of the original final are among them, but most are new ones made for PUZZLTHINK.' },
      { q: 'Does solving a puzzle tell me the rule?', a: 'No. You see the answer, never the rule’s name, so the next player still gets their "aha".' },
      { q: 'Can I call 0 or a negative number?', a: 'No: whole numbers from 1 to 999,999 only. An answer can be 0, though.' },
      { q: 'Where is my challenge score kept?', a: 'Signed in, every finished run is recorded by the server. The ranking goes by puzzles solved, and #1 gets the crown icon.' },
      { q: 'Do I see the answer when a friend solves it?', a: 'Not right away, as in the original. You see who got it; the answers come all together on the end screen.' },
    ],
    cta: { title: 'Find the hidden rules', body: 'How many puzzles can you crack with 30 calls? Or play 2–6 friends.', button: 'Play Mystery Sign' },
    disclaimer: 'An unofficial fan game based on a game from The Genius: Grand Final. The puzzles and rules are PUZZLTHINK’s own.',
  },
};

export default guide;
