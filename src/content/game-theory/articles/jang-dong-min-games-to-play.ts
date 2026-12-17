// 서바이벌 예능 칼럼 — 장동민이 직접 둔 게임 4선. Only games he played himself (pairings: English Wikipedia episode
// tables of Black Garnet and Grand Final; see src/content/shows/upcoming/shared.ts). Game facts follow the site guides
// (monorail.ts, janggi.tsx, gyulhap.ts, mystery-sign.ts — practice rule 1 only, never a live rule).
// Worked numbers: 결! 합! has C(9,3) = 84 triples, each a hap with probability 1/25 → 3.36 expected (guide: 3.4);
// 결 is worth calling when P(no hap left) > 1/4 (3q − (1 − q) > 0). Dōbutsu shōgi: weakly solved in 2009, a win for
// the second player (Tanaka).
import type { GTArticle } from '../types';

const article: GTArticle = {
  slug: 'jang-dong-min-games-to-play',
  category: 'shows',
  updated: '2026-12-17',
  publishAt: '2026-12-24',
  games: ['monorail', 'janggi', 'gyulhap', 'mysterySign'],
  related: ['jang-dong-min-strategy', 'jang-dong-min-game-preview', 'backward-induction', 'zero-sum'],
  ko: {
    meta: {
      title: '장동민이 이긴 게임 4선 직접 해 보기 — 장동민 게임 전에, 지니어스 모노레일·십이장기·결합·미스터리 사인 룰 · 온라인 무료',
      description: '장동민이 더 지니어스에서 직접 둔 데스매치·결승 게임 4개(모노레일, 십이장기, 결! 합!, 미스터리 사인)를 게임 이론으로 풀었어요. 짝수 루프와 4칸 함정, 동물 쇼기 풀이, 합 3.4개와 결을 외칠 확률, 실험 설계까지. 모두 온라인에서 무료로 해 볼 수 있어요.',
      keywords: ['장동민 게임', '장동민게임', '장동민 모노레일', '장동민 십이장기', '더 지니어스 결합', '미스터리 사인 지니어스', '지니어스 게임 온라인', '장동민 데스매치'],
    },
    title: '장동민이 직접 둔 게임 4선, 직접 해 보기',
    lead: '모노레일, 십이장기, 결! 합!, 미스터리 사인. 네 게임 모두 1:1이고, 운이 거의 없고, 지금 바로 둘 수 있어요.',
    intro: [
      '「장동민 게임」이 공개되기 전에 설계자의 취향을 엿보는 가장 확실한 방법은, 그가 직접 둔 게임을 직접 둬 보는 거예요. 더 지니어스의 회차별 대진표를 확인해 보면, 장동민이 데스매치와 결승에서 둔 게임 가운데 네 개가 PUZZLTHINK에 있어요.',
      '이 글은 네 게임을 하나씩, **그가 언제 뒀는지 → 게임이 무엇을 시험하는지 → 숫자로 보는 핵심 → 연습 방법** 순서로 정리했어요. 방송의 승부 장면은 다시 적지 않고, 게임 자체의 구조를 봐요.',
    ],
    summary: '모노레일·십이장기·결! 합!·미스터리 사인: 그가 언제 뒀는지, 무엇을 시험하는지, 숫자로 보는 핵심과 연습법.',
    sections: [
      {
        id: 'overview',
        title: '네 게임 한눈에 보기',
        blocks: [
          { type: 'callout', tone: 'note', title: '비공식 칼럼', text: '이 글은 PUZZLTHINK의 비공식 칼럼이에요. 방송사·제작사·출연자와 관계가 없어요. 대진은 영문 위키백과의 회차표로 확인했어요.' },
          { type: 'table', head: ['게임', '장동민이 둔 자리', '게임 이론으로 보면', '정보'], rows: [
            ['[모노레일](/monorail)', '블랙가넷 10회전 데스매치', '마지막 수를 두는 쪽이 이기는 조합 게임', '완전 공개'],
            ['[십이장기](/janggi)', '블랙가넷 결승 1국, 그랜드 파이널 11회전 데스매치', '2인 제로섬 완전 정보 게임', '완전 공개'],
            ['[결! 합!](/gyulhap)', '그랜드 파이널 8회전 데스매치', '속도 경쟁 + 확률로 정하는 멈춤', '완전 공개'],
            ['[미스터리 사인](/mystery-sign)', '그랜드 파이널 결승 2회전', '질문으로 가설을 지우는 탐색', '규칙이 숨어 있음'],
          ] },
          { type: 'p', text: '네 게임은 모두 1:1이고, 주사위나 섞인 카드가 승부를 정하지 않아요. 결! 합!의 판은 무작위로 깔리지만 두 사람이 같은 판을 보고 겨뤄요. 미스터리 사인은 숨은 규칙이 있지만, 상대가 아니라 문제가 숨기고 있어요. 즉 네 게임 모두 **상대를 속이는 게임이 아니라, 상대보다 정확히 읽는 게임**이에요.' },
        ],
      },
      {
        id: 'monorail',
        title: '모노레일: 4로 나눈 나머지 싸움',
        lead: '블랙가넷 10회전, 메인 매치 최하위로 탈락 후보가 된 장동민이 상대를 지목해 치른 데스매치예요.',
        blocks: [
          { type: 'p', text: '모노레일은 기차역 두 장에서 시작해 철로 타일을 번갈아 **1–3장씩** 일직선으로 놓고, 판의 모든 타일이 하나의 순환선이 되게 만드는 사람이 이기는 게임이에요. 철로가 당장 맞지 않아도 놓을 수 있어서, 지금 모양보다 **완성까지 몇 칸이 남는가**가 중요해요.' },
          { type: 'h3', text: '돌 줍기 게임과 같은 뼈대' },
          { type: 'p', text: '한 번에 1–3개를 가져가고 마지막을 가져가는 사람이 이기는 돌 줍기 게임을 생각해 봐요. 남은 돌이 4개면 차례인 사람은 무엇을 가져가도 상대가 나머지를 다 가져가요. 8개, 12개도 마찬가지라, **남은 수가 4의 배수인 차례가 지는 자리**예요. 이 원리는 거꾸로 계산하는 [역진 귀납법](/game-theory/backward-induction)으로 끝에서부터 쉽게 확인할 수 있어요.' },
          { type: 'table', head: ['남은 칸', '1', '2', '3', '4', '5', '6', '7', '8'], rows: [
            ['차례인 사람', '이김', '이김', '이김', '**짐**', '이김', '이김', '이김', '**짐**'],
          ], caption: '한 번에 1–3칸, 마지막 칸을 놓는 사람이 이기는 단순한 모형이에요. 실제 모노레일은 칸이 한 줄로 붙어 있어야 3장을 한 번에 놓을 수 있어서 더 복잡해요.' },
          { type: 'p', text: '실제 모노레일에서는 이 모형에 두 가지가 더해져요. 첫째, 한 번에 놓는 타일은 **한 줄로 붙어 있어야** 해서, 남은 칸이 흩어져 있으면 3장을 한꺼번에 못 놓아요. 둘째, 완성된 고리는 격자 위의 닫힌 길이라 **칸 수가 늘 짝수**예요. 그래서 고리를 돌아가게 만드는 우회는 필요한 칸을 **2칸씩** 늘리고, 4로 나눈 나머지를 0↔2로 바꿔 차례를 뒤집어요. PUZZLTHINK 공략에서 말하는 "한 줄로 붙은 4칸 함정"이 바로 이 4의 배수 자리예요.' },
          { type: 'callout', tone: 'tip', title: '연습법', text: '내 수를 두기 전에 "이 수 뒤에 상대에게 한 줄로 붙은 3칸 이하가 남는가?"와 "남은 칸이 4의 배수 모양으로 넘어가는가?" 두 가지만 확인해 보세요. AI와 몇 판 두면 우회로 나머지를 바꾸는 감각이 생겨요. ([모노레일 공략](/monorail/guide))' },
        ],
      },
      {
        id: 'janggi',
        title: '십이장기: 작은 판이 단순하다는 착각',
        lead: '블랙가넷 결승 첫 경기이자, 그랜드 파이널 11회전 데스매치예요. 장동민은 두 시즌에 걸쳐 이 게임을 두 번 뒀어요.',
        blocks: [
          { type: 'p', text: '십이장기는 3×4 판에서 王·將·相·子 네 개로 두는 미니 장기예요. 상대 王을 잡거나, 내 王이 상대 진영에 들어가 한 차례를 버티면 이겨요. 가장 큰 특징은 **잡은 말을 내 말로 다시 내려놓을 수 있다**는 점이라, 말이 줄지 않고 계속 돌아요.' },
          { type: 'p', text: '게임 이론으로 보면 십이장기는 체스나 바둑처럼 **2인 제로섬 완전 정보 게임**이에요. 이런 게임은 이론적으로 결론이 정해져 있어요. 서로 최선을 다하면 선수가 이기거나, 후수가 이기거나, 비기거나 셋 중 하나예요([제로섬 게임](/game-theory/zero-sum)). 문제는 그 결론을 실제로 계산할 수 있느냐예요.' },
          { type: 'p', text: '판 크기와 말 구성이 거의 같은 일본의 어린이용 미니 쇼기 「동물 쇼기」는 2009년 도쿄대학의 다나카 데쓰로가 컴퓨터로 끝까지 풀었어요. 결과는 **서로 최선을 다하면 후수가 이긴다**는 것이었어요. 세부 규칙(반복 금지, 무승부 수 제한 등)이 조금 달라 십이장기에 그대로 옮길 수는 없지만, 12칸짜리 판도 사람이 머리로 다 읽기에는 충분히 깊다는 증거예요.' },
          { type: 'h3', text: '포로 한 장의 무게' },
          { type: 'p', text: '내려놓기 규칙 때문에 십이장기에서는 말을 잡는 순간 **양쪽의 말 차이가 두 배로** 벌어져요. 상대는 한 장을 잃고 나는 한 장을 얻으니까요. 그래서 "지켜지지 않은 말"을 남기는 실수가 일반 장기보다 훨씬 크게 돌아와요. 그리고 내려놓은 말은 판의 어디든 빈칸에 나타날 수 있어서, 王 주변에 빈칸이 많을수록 위험해요.' },
          { type: 'callout', tone: 'tip', title: '연습법', text: '한 수 둘 때마다 "내 말 중 지켜지지 않은 것이 있나"를 세어 보세요. 그다음엔 상대 포로가 내려올 수 있는 칸 가운데 내 王을 노리는 칸이 있는지를 봐요. 이 두 가지만으로 AI 쉬움 단계는 이길 수 있어요. ([십이장기 공략](/janggi/guide))' },
        ],
      },
      {
        id: 'gyulhap',
        title: '결! 합!: 언제 멈출지 아는 사람이 이긴다',
        lead: '그랜드 파이널 8회전, 장동민이 지목을 받아 치른 데스매치예요.',
        blocks: [
          { type: 'p', text: '결! 합!은 카드 9장에서 **합**, 즉 도형·도형색·배경색이 각각 모두 같거나 모두 다른 세 장을 찾는 게임이에요. 맞는 합은 +1, 틀린 합은 −1이에요. 더 찾을 합이 없다고 생각되면 **결**을 외치는데, 맞으면 +3이고 합이 남아 있으면 −1이에요.' },
          { type: 'h3', text: '한 판에 합은 평균 3.4개' },
          { type: 'p', text: '카드는 세 속성의 세 가지 값을 모두 조합한 27장이에요. 그래서 아무 두 장을 고르면, 합이 되는 세 번째 카드는 **정확히 한 장**으로 정해져요. 9장에서 세 장을 고르는 방법은 84가지이고, 그 세 장이 합일 확률은 (두 장이 정한 단 한 장이 나머지 25장 중 그 카드일 확률) 1/25예요. 그래서 한 판의 합 개수 기댓값은 **84 ÷ 25 ≈ 3.4개**예요. 합이 하나도 없는 판은 아주 드물어요.' },
          { type: 'h3', text: '결을 외칠 기준: 25%' },
          { type: 'p', text: '이제 결의 손익을 따져 봐요. 남은 합이 없을 확률을 q라고 하면, 결을 외쳤을 때 기대 점수는 3q − (1 − q) = 4q − 1이에요. 이 값이 0보다 크려면 **q가 1/4보다 크면** 돼요. 즉 "합이 더 없을 것 같다"는 확신이 25%만 넘어도 결은 이득이에요. 상대가 있는 1:1에서는 내가 머뭇거리는 사이 상대가 결을 가져갈 수 있어서, 이 기준은 더 낮아져요.' },
          { type: 'p', text: '이 25%를 판단하는 데 도움이 되는 건 "지금까지 몇 개를 찾았는가"예요. 9장 판 4,686,825가지를 모두 세어 본 [결합 확률 분석](/devlog/when-to-call-gyul) 글에 합을 k개 찾은 뒤 더 없을 확률을 표로 정리해 두었어요.' },
          { type: 'callout', tone: 'tip', title: '연습법', text: '세 장을 한꺼번에 보지 말고, 두 장을 고른 뒤 "세 번째는 이런 카드"를 떠올려 판에서 찾아보세요. 있으면 합, 없으면 다음 쌍. 이 습관 하나로 속도가 확 달라져요. ([결합 공략](/gyulhap/guide))' },
        ],
      },
      {
        id: 'mystery-sign',
        title: '미스터리 사인: 질문 하나로 가설 몇 개를 지우는가',
        lead: '그랜드 파이널 결승의 두 번째 경기예요.',
        blocks: [
          { type: 'p', text: '미스터리 사인은 **54 ✦ 76 = ?** 같은 문제의 가운데 기호가 무슨 일을 하는지 알아내는 게임이에요. 수를 하나 부르면 같은 기호로 계산한 힌트가 나오고, 힌트가 쌓일수록 규칙이 드러나요. PUZZLTHINK의 실제 출제 규칙은 공개하지 않으니, 여기서는 튜토리얼에 나오는 **연습 규칙**으로만 설명할게요.' },
          { type: 'table', head: ['부른 수', '힌트', '지워지는 가설'], rows: [
            ['1 (앞)', '1 ✦ 3 = 5', '결과가 작아요: 자릿수를 이어 붙이는 규칙은 아니에요'],
            ['1 (뒤)', '3 ✦ 1 = 7', '앞뒤를 바꾸니 달라요: 덧셈·곱셈처럼 순서가 상관없는 규칙이 모두 지워져요'],
            ['10 (앞)', '10 ✦ 3 = 23', '앞 수가 9 늘자 결과가 18 늘었어요: 앞 수에 2가 곱해져요'],
          ], caption: '연습 규칙 1(실제 출제에는 없음). 정리하면 앞 수 × 2 + 뒤 수, 그래서 54 ✦ 76 = 184.' },
          { type: 'p', text: '두 번째 질문이 특히 좋았어요. 숫자는 그대로 두고 **순서만 바꿔서**, "순서가 상관없는 규칙"이라는 큰 묶음을 한 번에 지웠어요. 좋은 질문은 정답을 맞히는 질문이 아니라 **남은 가설을 가장 많이 지우는 질문**이에요. 과학 실험에서 한 번에 한 가지 조건만 바꾸는 것과 같은 원리이고, 정보 이론으로 말하면 답이 어느 쪽으로 나올지 가장 불확실한 질문이 가장 많은 정보를 줘요.' },
          { type: 'p', text: '1:1 결승에서는 여기에 속도가 더해져요. 질문을 하나 더 하면 확실해지지만, 그사이 상대가 먼저 답할 수 있어요. 결! 합!의 결처럼, **얼마나 확신하면 멈출 것인가**가 다시 승부처가 돼요.' },
          { type: 'callout', tone: 'tip', title: '연습법', text: '질문하기 전에 "이 답이 A면 무엇이 지워지고, B면 무엇이 지워지는가"를 먼저 말해 보세요. 어느 답이 나와도 지워지는 게 없는 질문은 버리는 질문이에요. ([미스터리 사인 공략](/mystery-sign/guide))' },
        ],
      },
      {
        id: 'common',
        title: '네 게임의 공통점',
        blocks: [
          { type: 'p', text: '네 게임을 나란히 놓으면 공통점이 보여요. 모두 **규칙은 한 문단이면 충분하지만, 잘 두려면 끝을 거꾸로 세거나(모노레일), 상대의 최선을 가정해 읽거나(십이장기), 확률로 멈출 때를 정하거나(결! 합!), 질문의 가치를 따져야(미스터리 사인)** 해요. 말솜씨나 연합이 끼어들 틈이 없는, 순수한 계산 싸움이에요.' },
          { type: 'p', text: '연합과 배신으로 유명한 서바이벌이지만, 탈락이 걸린 마지막 순간에는 이런 1:1 계산 게임이 기다리고 있어요. 장동민이 연합과 정보 싸움에서 어떻게 움직였는지는 [장동민식 전략 분석](/game-theory/jang-dong-min-strategy)에서, 그가 설계할 게임에 대한 추측은 [장동민 게임 공개 전 총정리](/game-theory/jang-dong-min-game-preview)에서 이어서 읽을 수 있어요.' },
        ],
      },
    ],
    refs: [
      { title: 'Wikipedia, The Genius: Black Garnet', url: 'https://en.wikipedia.org/wiki/The_Genius:_Black_Garnet', note: '회차별 데스매치 대진과 결승' },
      { title: 'Wikipedia, The Genius: Grand Final', url: 'https://en.wikipedia.org/wiki/The_Genius:_Grand_Final', note: '회차별 데스매치 대진과 결승' },
      { title: 'Wikipedia, Dōbutsu shōgi', url: 'https://en.wikipedia.org/wiki/D%C5%8Dbutsu_sh%C5%8Dgi', note: '2009년 다나카 데쓰로의 풀이: 후수 승' },
      { title: 'Charles L. Bouton, “Nim, a Game with a Complete Mathematical Theory”, Annals of Mathematics 3 (1901–1902)', note: '돌 줍기류 게임 분석의 출발점' },
    ],
  },
  en: {
    meta: {
      title: 'Four games Jang Dong-min won, to play yourself — The Genius Monorail, 12 Janggi, Gyul! Hap!, Mystery Sign rules, free online',
      description: 'The four death-match and final games Jang Dong-min played on The Genius — Monorail, 12 Janggi, Gyul! Hap! and Mystery Sign — through game theory: even loops and the four-cell trap, a solved cousin of 12 Janggi, 3.4 haps per board and when to call Gyul, and designing good questions. All free to play online.',
      keywords: ['Jang Dong-min game', '장동민 게임', 'The Genius Monorail', '12 Janggi', 'Gyul Hap', 'Mystery Sign The Genius', 'The Genius games online'],
    },
    title: 'Four games Jang Dong-min played — play them yourself',
    lead: 'Monorail, 12 Janggi, Gyul! Hap! and Mystery Sign: all one-on-one, nearly luck-free, and playable right now.',
    intro: [
      'Before “Jang Dong-min Game” is released, the surest way to sense its designer’s taste is to play the games he played himself. Checking The Genius’s episode-by-episode pairings, four of the games he played in death matches and finals are on PUZZLTHINK.',
      'This article takes them one at a time: **when he played it → what the game tests → the key idea in numbers → how to practise**. It does not retell the broadcast duels; it looks at the games themselves.',
    ],
    summary: 'Monorail, 12 Janggi, Gyul! Hap! and Mystery Sign: when he played each, what it tests, the key numbers and how to practise.',
    sections: [
      {
        id: 'overview',
        title: 'The four games at a glance',
        blocks: [
          { type: 'callout', tone: 'note', title: 'Unofficial column', text: 'An unofficial column by PUZZLTHINK, with no connection to the broadcaster, the producers or the cast. Pairings checked against English Wikipedia’s episode tables.' },
          { type: 'table', head: ['Game', 'Where he played it', 'In game-theory terms', 'Information'], rows: [
            ['[Monorail](/monorail)', 'Black Garnet, round 10 death match', 'A combinatorial game won by the last move', 'Fully open'],
            ['[12 Janggi](/janggi)', 'Black Garnet final game 1; Grand Final round 11 death match', 'Two-player zero-sum, perfect information', 'Fully open'],
            ['[Gyul! Hap!](/gyulhap)', 'Grand Final, round 8 death match', 'A speed race plus a probabilistic stopping rule', 'Fully open'],
            ['[Mystery Sign](/mystery-sign)', 'Grand Final, final game 2', 'Search: questions that eliminate hypotheses', 'Hidden rule'],
          ] },
          { type: 'p', text: 'All four are one-on-one, and no dice or shuffled deck decides them. Gyul! Hap!’s board is dealt at random, but both players race on the same board; Mystery Sign hides a rule, but the puzzle hides it, not the opponent. All four are **games of reading more accurately than the opponent, not of deceiving them**.' },
        ],
      },
      {
        id: 'monorail',
        title: 'Monorail: a fight over remainders mod 4',
        lead: 'Black Garnet round 10: Jang finished last in the main match, became the elimination candidate and named his death-match opponent.',
        blocks: [
          { type: 'p', text: 'Monorail starts from two station tiles; players take turns laying **one to three** rail tiles in a straight row, and whoever makes every tile on the table into a single loop wins. Rails need not match when laid, so what matters is **how many cells the loop still needs**.' },
          { type: 'h3', text: 'The skeleton of a take-away game' },
          { type: 'p', text: 'Think of a take-away game: take one to three stones, and whoever takes the last wins. With four stones left, whatever you take, the opponent takes the rest. Eight and twelve are the same, so **a multiple of four on your turn is a losing position**. Reasoning backwards from the end with [backward induction](/game-theory/backward-induction) confirms it quickly.' },
          { type: 'table', head: ['Cells left', '1', '2', '3', '4', '5', '6', '7', '8'], rows: [
            ['Player to move', 'wins', 'wins', 'wins', '**loses**', 'wins', 'wins', 'wins', '**loses**'],
          ], caption: 'The simple model: one to three cells a turn, the last cell wins. Real Monorail is harder because three tiles go down at once only when the cells are in one straight row.' },
          { type: 'p', text: 'Real Monorail adds two things. First, the tiles laid in one turn must be **in one contiguous row**, so scattered gaps cannot be filled three at a time. Second, a finished loop is a closed path on a grid, so its **length is always even**. A detour therefore adds cells **two at a time**, switching the remainder mod 4 between 0 and 2 and flipping who is on the losing side. The “four cells in a row” trap in the PUZZLTHINK guide is exactly that multiple-of-four position.' },
          { type: 'callout', tone: 'tip', title: 'How to practise', text: 'Before each move, check just two things: does this leave the opponent three or fewer cells in a row, and does it hand them a multiple-of-four shape? A few games against the AI build the feel for flipping the remainder with detours. ([Monorail guide](/monorail/guide))' },
        ],
      },
      {
        id: 'janggi',
        title: '12 Janggi: the illusion that a small board is simple',
        lead: 'Black Garnet’s first final game and Grand Final’s round 11 death match: Jang played it twice, a season apart.',
        blocks: [
          { type: 'p', text: '12 Janggi is a miniature janggi on a 3×4 board with a king, general, minister and pawn each. Capture the king, or bring your own king into the enemy camp and survive a turn, to win. Its defining rule is that **captured pieces can be dropped back as your own**, so material never runs out.' },
          { type: 'p', text: 'In game-theory terms 12 Janggi is, like chess or go, a **two-player zero-sum game of perfect information**. Such games have a determined outcome in theory: with best play the first player wins, the second player wins, or it is a draw ([zero-sum games](/game-theory/zero-sum)). The question is whether anyone can actually compute it.' },
          { type: 'p', text: 'Dōbutsu shōgi, a Japanese mini-shogi for children with nearly the same board and pieces, was solved to the end by computer in 2009 by Tetsuro Tanaka of the University of Tokyo: **with best play, the second player wins**. Small rule differences (repetition, draw limits) mean the result does not carry over to 12 Janggi directly, but it shows that a twelve-square board is still far too deep to read entirely in your head.' },
          { type: 'h3', text: 'The weight of one captured piece' },
          { type: 'p', text: 'Because of drops, every capture in 12 Janggi swings the material **by two**: the opponent loses a piece and you gain one. Leaving a piece unprotected therefore costs far more than in ordinary janggi. And a dropped piece can appear on any empty square, so the more empty squares around your king, the more danger.' },
          { type: 'callout', tone: 'tip', title: 'How to practise', text: 'After every move, count your unprotected pieces. Then check whether any square the opponent could drop on attacks your king. Those two checks alone beat the easy AI. ([12 Janggi guide](/janggi/guide))' },
        ],
      },
      {
        id: 'gyulhap',
        title: 'Gyul! Hap!: the winner knows when to stop',
        lead: 'Grand Final round 8: Jang was named as the opponent in this death match.',
        blocks: [
          { type: 'p', text: 'In Gyul! Hap! you look for **haps** among nine cards: three cards whose shape, shape colour and background are each all-same or all-different. A correct hap scores +1, a wrong one −1. When you think none are left you call **Gyul**: +3 if right, −1 if a hap remains.' },
          { type: 'h3', text: '3.4 haps per board on average' },
          { type: 'p', text: 'The deck is all 27 combinations of three values of three attributes, so any two cards fix the hap-completing third card **uniquely**. Nine cards hold 84 triples, and each is a hap with probability 1/25 (the one card the pair needs, among the 25 others). So a board holds **84 ÷ 25 ≈ 3.4 haps** on average, and a board with none is very rare.' },
          { type: 'h3', text: 'When to call Gyul: 25%' },
          { type: 'p', text: 'Now the payoff of a Gyul call. If q is the chance that no hap is left, calling is worth 3q − (1 − q) = 4q − 1 on average, which is positive whenever **q exceeds 1/4**. Being only 25% sure that nothing is left already makes Gyul worth calling. Against an opponent the bar drops further, because hesitating lets them take the Gyul.' },
          { type: 'p', text: 'What helps judge that 25% is how many haps you have found so far. Our [Gyul! Hap! odds analysis](/devlog/when-to-call-gyul) counts all 4,686,825 nine-card boards and tabulates the chance that none is left after finding k.' },
          { type: 'callout', tone: 'tip', title: 'How to practise', text: 'Do not compare three cards at once. Pick two, picture the third, and look for it on the board: there means hap, absent means next pair. That one habit makes you much faster. ([Gyul! Hap! guide](/gyulhap/guide))' },
        ],
      },
      {
        id: 'mystery-sign',
        title: 'Mystery Sign: how many hypotheses does one question remove?',
        lead: 'The second game of the Grand Final’s final.',
        blocks: [
          { type: 'p', text: 'In Mystery Sign you work out what the symbol in a puzzle like **54 ✦ 76 = ?** does. Call a number and you get a hint computed with the same sign; the more hints, the clearer the rule. PUZZLTHINK never publishes its real rules, so this uses only a **practice rule** from the tutorial.' },
          { type: 'table', head: ['Number called', 'Hint', 'Hypotheses removed'], rows: [
            ['1 (left)', '1 ✦ 3 = 5', 'Small result: not a digit-joining rule'],
            ['1 (right)', '3 ✦ 1 = 7', 'Swapping changes it: every order-free rule like + or × is gone'],
            ['10 (left)', '10 ✦ 3 = 23', 'Left up by 9, result up by 18: the left number is doubled'],
          ], caption: 'Practice rule 1 (never in the real game): left × 2 + right, so 54 ✦ 76 = 184.' },
          { type: 'p', text: 'The second question was the clever one: keep the numbers, **swap only the order**, and a whole family — every rule where order does not matter — disappears at once. A good question is not the one that guesses the answer but **the one that removes the most remaining hypotheses**. It is the scientist’s habit of changing one condition at a time; in information-theory terms, the question whose answer you are least sure of tells you the most.' },
          { type: 'p', text: 'In a one-on-one final, speed joins in. One more question makes you sure, but the opponent may answer first in the meantime. As with Gyul, **how sure is sure enough to stop** decides the game again.' },
          { type: 'callout', tone: 'tip', title: 'How to practise', text: 'Before asking, say what each possible answer would rule out. A question that rules out nothing whichever way it comes back is a wasted question. ([Mystery Sign guide](/mystery-sign/guide))' },
        ],
      },
      {
        id: 'common',
        title: 'What the four have in common',
        blocks: [
          { type: 'p', text: 'Side by side, the four share a pattern. **Each needs only a paragraph of rules, yet playing well means counting backwards from the end (Monorail), assuming the opponent’s best and reading ahead (12 Janggi), stopping on a probability (Gyul! Hap!) or pricing a question (Mystery Sign).** There is no room for talk or alliances: pure calculation.' },
          { type: 'p', text: 'Survival shows are famous for alliances and betrayal, yet at the moment elimination is on the line, games like these are waiting. How Jang moved in alliances and information battles is in [Jang Dong-min’s strategy, analysed](/game-theory/jang-dong-min-strategy); our guesses about the games he will design are in [Jang Dong-min Game before release](/game-theory/jang-dong-min-game-preview).' },
        ],
      },
    ],
    refs: [
      { title: 'Wikipedia, The Genius: Black Garnet', url: 'https://en.wikipedia.org/wiki/The_Genius:_Black_Garnet', note: 'death-match pairings and the final' },
      { title: 'Wikipedia, The Genius: Grand Final', url: 'https://en.wikipedia.org/wiki/The_Genius:_Grand_Final', note: 'death-match pairings and the final' },
      { title: 'Wikipedia, Dōbutsu shōgi', url: 'https://en.wikipedia.org/wiki/D%C5%8Dbutsu_sh%C5%8Dgi', note: 'Tanaka’s 2009 solution: a second-player win' },
      { title: 'Charles L. Bouton, “Nim, a Game with a Complete Mathematical Theory”, Annals of Mathematics 3 (1901–1902)', note: 'where the analysis of take-away games begins' },
    ],
  },
};

export default article;
