// 서바이벌 예능 칼럼 — 두뇌 서바이벌 역대 우승자들의 공통점. Built from our own registry (src/content/shows,
// 2026-12-17): the 44 games filed as finals (kind 'final') across the 24 shows that have one, each given one primary
// skill by us — 기억·관찰·연산 17, 추상 전략 8, 추리 8, 신체·팀 미션 6, 베팅 4, 진영 1. Games first used earlier in a
// season and replayed in its final (e.g. 블랙가넷 결승의 십이장기) are filed where they first appeared, so are not counted.
// All 8 abstract-strategy finals are from 2023 or later. Truel (Gardner's version, accuracies 1/3, 2/3, 1, weakest
// shoots first and fires into the air): survival 25/63 ≈ 39.7%, 8/21 ≈ 38.1%, 2/9 ≈ 22.2% (aiming instead: 59/189).
import type { GTArticle } from '../types';

const article: GTArticle = {
  slug: 'survival-winners-common-traits',
  category: 'shows',
  updated: '2026-12-17',
  publishAt: '2026-12-30',
  games: ['hexagon', 'gyulhap', 'nineMensMorris', 'cardJanggi', 'mysterySign', 'choiceHoldem'],
  related: ['jang-dong-min-strategy', 'tournament-incentives', 'nori-war-preview', 'jang-dong-min-games-to-play'],
  ko: {
    meta: {
      title: '두뇌 서바이벌 역대 우승자들의 공통점 — 결승 게임 44개로 본 우승 조건, 장동민 게임·놀이전쟁 전에 읽기 | PUZZLTHINK 칼럼',
      description: '더 지니어스부터 데블스 플랜3까지 두뇌 서바이벌 24개 방송의 결승 게임 44개를 분류해 보니, 진영을 모아 이기는 결승은 단 하나였어요. 기억·연산이 가장 많고, 2023년부터는 추상 전략 결승이 늘었어요. 가장 강한 사람이 먼저 표적이 되는 삼자 결투까지, 우승의 구조를 숫자로 정리했어요.',
      keywords: ['두뇌 서바이벌 우승자', '서바이벌 우승 조건', '두뇌 서바이벌 결승 게임', '데블스플랜 결승', '더 지니어스 결승', '장동민 게임', '놀이전쟁', '삼자 결투'],
    },
    title: '두뇌 서바이벌 역대 우승자들의 공통점: 결승 게임 44개가 말해 주는 것',
    lead: '연합으로 결승에 가고, 혼자서 결승을 이긴다. 우승은 두 가지 다른 게임을 모두 이기는 일이에요.',
    intro: [
      '「장동민 게임」과 「놀이전쟁」이 나오기 전에, 지금까지의 두뇌 서바이벌을 한 번 정리해 보면 어떨까요? 우승자 개개인의 이야기는 방송마다 다르지만, 우승자가 **마지막에 무엇으로 겨뤘는지**는 기록으로 남아 있어요.',
      'PUZZLTHINK의 [두뇌 서바이벌 게임 정리](/survival-games)에는 2013년 「더 지니어스」부터 2026년 「데블스 플랜: 데드 어게인」까지 방송별 게임이 모여 있어요. 그중 결승으로 처음 나온 게임 44개를 하나씩 분류해 보니, 우승자에게 필요한 조건이 꽤 선명하게 보였어요.',
    ],
    summary: '24개 방송의 결승 게임 44개를 분류했어요. 진영 싸움 결승은 하나뿐, 기억·연산이 최다, 2023년부터 추상 전략 증가. 그리고 가장 강한 사람이 먼저 표적이 되는 이유.',
    sections: [
      {
        id: 'data',
        title: '결승 게임 44개를 나눠 보면',
        blocks: [
          { type: 'callout', tone: 'note', title: '비공식 칼럼과 분류 기준', text: '이 글은 PUZZLTHINK의 비공식 칼럼이에요. 방송사·제작사·출연자와 관계가 없어요. 분류는 우리가 정리한 방송별 게임 페이지를 바탕으로 게임마다 **가장 중요한 능력 하나**를 고른 거예요. 시즌 중에 먼저 나왔다가 결승에서 다시 쓰인 게임(예: 블랙가넷 결승의 십이장기)은 처음 나온 자리에 정리되어 있어서 세지 않았어요.' },
          { type: 'table', head: ['주된 능력', '결승 게임 수', '비율', '예'], rows: [
            ['기억·관찰·연산', '17', '39%', '결! 합!(더 지니어스1), 같은 숫자 찾기(블랙가넷), 헥사곤(데블스 플랜1), 아트경매(피의 게임3)'],
            ['추상 전략 (모든 정보 공개)', '8', '18%', '나인 멘스 모리스(데블스 플랜1), 바그찰(데블스 플랜2), 카드 장기·컬러 링크(데블스 플랜3)'],
            ['추리 (숨은 정보)', '8', '18%', '진실탐지기(더 지니어스2), 숫자장기·미스터리 사인(그랜드 파이널), 수식 신호등(데블스 플랜3)'],
            ['신체·팀 미션', '6', '14%', '소사이어티 게임 1·2의 파이널, 러닝 퍼즐(피의 게임1)'],
            ['베팅', '4', '9%', '초이스 홀덤(피의 게임X), 빅 스몰(데블스 플랜2)'],
            ['진영·투표', '1', '2%', '캐스팅보트(베팅 온 팩트)'],
          ], caption: '24개 방송, 결승 게임 44개. 우리 분류라서 경계에 있는 게임은 다르게 볼 수도 있어요.' },
          { type: 'p', text: '가장 눈에 띄는 숫자는 마지막 줄이에요. 44개 중 **진영을 모아 다수결로 이기는 결승은 단 하나**였어요. 시즌 내내 연합과 배신이 이야기의 중심인데, 마지막 승부는 거의 언제나 혼자 푸는 게임이에요.' },
        ],
      },
      {
        id: 'two-games',
        title: '공통점 1: 우승은 서로 다른 두 게임을 이기는 일',
        blocks: [
          { type: 'p', text: '서바이벌 한 시즌은 사실 두 개의 게임이에요. **결승까지 가는 게임**은 투표, 연합, 정보, 탈락 후보 지목 같은 사회적 게임이고, **결승의 게임**은 대부분 1:1이거나 소수가 각자 푸는 계산 게임이에요. 앞의 게임만 잘하면 결승에서 지고, 뒤의 게임만 잘하면 결승에 가기 전에 표적이 돼요.' },
          { type: 'p', text: '네 번 우승한 장동민의 기록이 이 구조를 잘 보여 줘요. 블랙가넷 10회전에서 그는 메인 매치 최하위로 탈락 후보가 되었고, 데스매치 모노레일에서 살아남았어요. 우승자도 바닥에 떨어질 수 있고, **바닥에서 1:1 계산 게임으로 올라오는 힘**이 사회적 게임의 실수를 메워 줘요. 결승에서 둔 게임(십이장기, 같은 숫자 찾기, 숫자장기, 미스터리 사인 등)도 모두 혼자 푸는 게임이었어요. 그가 둔 게임은 [장동민이 직접 둔 게임 4선](/game-theory/jang-dong-min-games-to-play)에서 자세히 다뤘어요.' },
        ],
      },
      {
        id: 'memory',
        title: '공통점 2: 가장 자주 나오는 결승은 기억과 연산',
        blocks: [
          { type: 'p', text: '결승 게임의 39%가 기억·관찰·연산 게임이에요. 이유는 설계 쪽에서 보면 짐작할 수 있어요. 결승은 결과가 깔끔해야 해요. 기억과 계산은 **누가 이겼는지 모두가 바로 알 수 있고**, 운이나 심판의 판단이 끼어들 틈이 적어요. 시청자가 화면으로 함께 풀어 볼 수도 있어요.' },
          { type: 'p', text: '플레이어 쪽에서 보면 이건 좋은 소식이에요. 기억과 연산은 **연습으로 가장 빨리 느는 능력**이에요. 결! 합!에서 "두 장을 보면 세 번째가 정해진다"는 원리를 익히면 속도가 확 빨라지고, 헥사곤처럼 숫자를 외워 합을 찾는 게임도 외우는 순서를 정하면 실수가 크게 줄어요. 지능의 차이처럼 보이는 결승의 격차 상당 부분은 사실 **준비의 차이**일 수 있어요.' },
          { type: 'callout', tone: 'tip', title: '해 볼 만한 게임', text: '[헥사곤](/hexagon)(데블스 플랜1 결승), [결! 합!](/gyulhap)(더 지니어스1 결승에서 처음 등장). 둘 다 기억과 연산을 동시에 쓰는 결승 게임이에요.' },
        ],
      },
      {
        id: 'abstract',
        title: '공통점 3: 요즘 결승은 추상 전략으로 간다',
        blocks: [
          { type: 'p', text: '분류를 연도별로 다시 보면 흥미로운 변화가 있어요. 추상 전략 결승 8개가 **모두 2023년 이후** 방송에서 나왔어요.' },
          { type: 'table', head: ['방송 (공개 연도)', '추상 전략 결승'], rows: [
            ['데블스 플랜1 (2023)', '나인 멘스 모리스'],
            ['대학전쟁1 (2023)', '출구 전략'],
            ['육각형 게임 (2023)', '경찰과 도둑'],
            ['데블스 플랜2 (2025)', '바그찰'],
            ['지니어스 게임(영국) (2025)', '황금 삼각형'],
            ['피의 게임X (2026)', '카드 체스'],
            ['데블스 플랜3 (2026)', '카드 장기, 컬러 링크'],
          ], caption: '결승으로 처음 나온 게임 기준이에요. 이전 시즌에도 결승에서 다시 쓰인 추상 전략 게임(블랙가넷의 십이장기 등)은 있었어요.' },
          { type: 'p', text: '모든 정보가 공개된 2인 게임은 운이 없고 숨은 정보도 없어서, **순수하게 더 멀리 읽는 사람이 이겨요.** 체스나 바둑처럼 끝에서부터 거꾸로 읽는 [역진 귀납법](/game-theory/backward-induction)이 그대로 통하는 세계예요. 결승을 "가장 공정하게" 끝내고 싶은 설계자에게는 매력적인 선택이고, 이 흐름이 이어진다면 앞으로의 우승자에게는 수읽기 연습이 더 중요해질 거예요.' },
          { type: 'callout', tone: 'tip', title: '해 볼 만한 게임', text: '[나인 멘스 모리스](/nine-mens-morris)(데블스 플랜1 결승), [카드 장기](/card-janggi)(데블스 플랜3 결승). PUZZLTHINK에서 AI와 바로 둘 수 있어요.' },
        ],
      },
      {
        id: 'truel',
        title: '공통점 4: 가장 강해 보이는 사람이 먼저 표적이 된다',
        blocks: [
          { type: 'p', text: '결승까지 가는 사회적 게임에는 직관과 반대되는 성질이 하나 있어요. 셋이 동시에 겨루는 **삼자 결투**로 보면 분명해져요. 마틴 가드너가 소개한 유명한 문제예요. 세 사람이 번갈아 한 발씩 쏘는데, 명중률이 A는 1/3, B는 2/3, C는 100%예요. 가장 못 쏘는 A부터 쏘고, 각자 가장 위협적인 상대를 노려요.' },
          { type: 'p', text: '여기서 A의 최선은 놀랍게도 **허공에 쏘는 것**이에요. A가 C를 맞히면 다음 차례인 B와 1:1이 되어 B가 먼저 쏘니까 불리해요. 허공에 쏘면 B와 C가 서로를 노리게 돼요.' },
          { type: 'table', head: ['사람', '명중률', '살아남을 확률'], rows: [
            ['A', '1/3', '25/63 ≈ **39.7%**'],
            ['B', '2/3', '8/21 ≈ 38.1%'],
            ['C', '100%', '2/9 ≈ 22.2%'],
          ], caption: 'A가 허공에 쏘고 B와 C가 서로를 노릴 때. A가 처음부터 C를 노리면 A의 생존 확률은 59/189 ≈ 31.2%로 떨어져요.' },
          { type: 'p', text: '**가장 잘 쏘는 C가 가장 먼저 사라져요.** 실력이 너무 뚜렷하면 모두의 표적이 되기 때문이에요. 투표로 탈락자를 정하는 서바이벌에서도 같은 일이 일어나요. "저 사람은 결승에서 못 이긴다"는 인식이 퍼진 사람은 초반 표적 1순위가 돼요. 그래서 우승하는 쪽은 실력을 보여 주는 시점과 숨기는 시점을 고르는 일, 즉 **표적 관리**까지 해내야 해요. 순위 경쟁에서 생기는 이런 왜곡은 [토너먼트와 순위 경쟁](/game-theory/tournament-incentives)에서 더 다뤘어요.' },
        ],
      },
      {
        id: 'summary',
        title: '정리: 우승자의 네 가지 조건',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**사회적 게임으로 결승까지 간다**: 연합과 정보로 탈락을 피해요.',
            '**결승은 혼자 이긴다**: 44개 중 43개가 진영 싸움이 아닌 게임이에요.',
            '**기억·연산·수읽기를 준비한다**: 결승에 가장 자주 나오는 능력이고, 연습으로 느는 능력이에요.',
            '**표적이 되지 않는다**: 가장 강해 보이는 사람이 가장 먼저 노려져요.',
          ] },
          { type: 'p', text: '이 네 조건이 「장동민 게임」에서도 그대로일지는 공개되어 봐야 알 수 있어요. 수많은 결승을 이겨 본 사람이 설계한 쇼라면, 결승의 모양부터 달라질지도 몰라요. 팀전인 「놀이전쟁」은 또 다른 문제를 던져요. 이어서 [장동민 게임 공개 전 총정리](/game-theory/jang-dong-min-game-preview)와 [놀이전쟁 첫 방송 전에 알아 둘 것](/game-theory/nori-war-preview)을 읽어 보세요.' },
        ],
      },
    ],
    refs: [
      { title: 'PUZZLTHINK, 두뇌 서바이벌 게임 정리 (방송별 게임 목록, 2026-12-17 기준)', note: '이 글의 결승 게임 44개 출처' },
      { title: 'Martin Gardner, The Colossal Book of Short Puzzles and Problems, W. W. Norton, 2006', note: '삼자 결투 문제 (원래 1960년대 Scientific American 칼럼)' },
      { title: 'D. Marc Kilgour and Steven J. Brams, “The Truel”, Mathematics Magazine 70(5), 1997', note: '삼자 결투의 균형 분석' },
      { title: 'Edward P. Lazear and Sherwin Rosen, “Rank-Order Tournaments as Optimum Labor Contracts”, Journal of Political Economy 89(5), 1981', note: '순위 경쟁의 유인 구조' },
    ],
  },
  en: {
    meta: {
      title: 'What brain-survival champions have in common — 44 final games and what they say about winning | PUZZLTHINK',
      description: 'We classified the 44 final games of 24 brain-survival shows, from The Genius to The Devil’s Plan 3: only one final is won by gathering a camp, memory and calculation lead, and since 2023 abstract-strategy finals have taken off. Plus the three-way duel that explains why the strongest-looking player is targeted first.',
      keywords: ['brain survival show winners', 'survival show final games', 'Devil’s Plan final', 'The Genius final', 'truel', '장동민 게임', '놀이전쟁'],
    },
    title: 'What brain-survival champions have in common: what 44 final games tell us',
    lead: 'Alliances get you to the final; you win the final alone. A championship means winning two different games.',
    intro: [
      'Before “Jang Dong-min Game” and “Nori War” arrive, it is worth taking stock of the brain-survival shows so far. Each champion’s story differs, but **what they finally competed at** is on record.',
      'PUZZLTHINK’s [brain-survival show games](/survival-games) collects the games of each show from The Genius (2013) to The Devil’s Plan: Dead Again (2026). Classifying the 44 games that debuted as finals, one by one, makes the conditions for winning surprisingly clear.',
    ],
    summary: 'We classified 44 final games from 24 shows: only one camp-building final, memory and calculation most common, abstract strategy rising since 2023 — and why the strongest player is targeted first.',
    sections: [
      {
        id: 'data',
        title: 'The 44 final games, sorted',
        blocks: [
          { type: 'callout', tone: 'note', title: 'Unofficial column, and how we classified', text: 'An unofficial column by PUZZLTHINK, with no connection to any broadcaster, producer or cast. From our show-by-show game pages we gave each game **the single most important skill**. Games that appeared earlier in a season and returned in its final (such as 12 Janggi in Black Garnet’s final) are filed where they first appeared and are not counted.' },
          { type: 'table', head: ['Main skill', 'Final games', 'Share', 'Examples'], rows: [
            ['Memory, observation, calculation', '17', '39%', 'Gyul! Hap! (The Genius 1), Same Number Hunt (Black Garnet), Hexagon (Devil’s Plan 1), Art Auction (Bloody Game 3)'],
            ['Abstract strategy (all information open)', '8', '18%', 'Nine Men’s Morris (Devil’s Plan 1), Bagh-Chal (Devil’s Plan 2), Card Janggi and Color Link (Devil’s Plan 3)'],
            ['Deduction (hidden information)', '8', '18%', 'Truth Detector (The Genius 2), Number Janggi and Mystery Sign (Grand Final), Equation Traffic Light (Devil’s Plan 3)'],
            ['Physical or team missions', '6', '14%', 'The Society Game 1 and 2 finals, Running Puzzle (Bloody Game 1)'],
            ['Betting', '4', '9%', 'Choice Hold’em (Bloody Game X), Big Small (Devil’s Plan 2)'],
            ['Camps and voting', '1', '2%', 'Casting Vote (Betting on Fact)'],
          ], caption: '24 shows, 44 final games. Our classification; borderline games could be read differently.' },
          { type: 'p', text: 'The striking number is the last row: of 44, **only one final is won by gathering a camp and winning a majority**. Alliances and betrayal drive every season’s story, yet the last contest is almost always a game you solve alone.' },
        ],
      },
      {
        id: 'two-games',
        title: 'Trait 1: a championship means winning two different games',
        blocks: [
          { type: 'p', text: 'A survival season is really two games. **The game of reaching the final** is social: votes, alliances, information, naming elimination candidates. **The game of the final** is mostly one-on-one, or a few players each solving their own puzzle. Master only the first and you lose the final; master only the second and you become a target before you get there.' },
          { type: 'p', text: 'Four-time champion Jang Dong-min’s record shows the structure well. In Black Garnet round 10 he finished last in the main match, became the elimination candidate, and survived the Monorail death match. Champions fall to the bottom too, and **the power to climb back through a one-on-one calculation game** covers mistakes in the social game. The final games he played — 12 Janggi, Same Number Hunt, Number Janggi, Mystery Sign and others — were all games you solve alone. More in [Four games Jang Dong-min played](/game-theory/jang-dong-min-games-to-play).' },
        ],
      },
      {
        id: 'memory',
        title: 'Trait 2: the most common final tests memory and calculation',
        blocks: [
          { type: 'p', text: '39% of final games test memory, observation and calculation. From the designer’s side the reason is easy to guess: a final needs a clean result. With memory and calculation **everyone can see at once who won**, and there is little room for luck or a referee’s judgement. Viewers can even play along on screen.' },
          { type: 'p', text: 'For players this is good news: memory and calculation are **the skills that improve fastest with practice**. Learn in Gyul! Hap! that two cards fix the third and you get much faster; in a game like Hexagon, where you memorise numbers and find sums, fixing the order you memorise in cuts mistakes sharply. Much of what looks like a gap in intelligence at the final may really be **a gap in preparation**.' },
          { type: 'callout', tone: 'tip', title: 'Games to try', text: '[Hexagon](/hexagon) (Devil’s Plan 1 final) and [Gyul! Hap!](/gyulhap) (introduced in The Genius 1’s final) both use memory and calculation at once.' },
        ],
      },
      {
        id: 'abstract',
        title: 'Trait 3: recent finals turn to abstract strategy',
        blocks: [
          { type: 'p', text: 'Sorting by year reveals a shift: all eight abstract-strategy finals come from shows released **in 2023 or later**.' },
          { type: 'table', head: ['Show (year)', 'Abstract-strategy final'], rows: [
            ['The Devil’s Plan 1 (2023)', 'Nine Men’s Morris'],
            ['University War 1 (2023)', 'Exit Strategy'],
            ['Hexagon Game (2023)', 'Cops and Robbers'],
            ['The Devil’s Plan 2 (2025)', 'Bagh-Chal'],
            ['The Genius Game (UK) (2025)', 'Golden Triangle'],
            ['Bloody Game X (2026)', 'Card Chess'],
            ['The Devil’s Plan 3 (2026)', 'Card Janggi, Color Link'],
          ], caption: 'Counting games that debuted as finals. Earlier seasons did reuse abstract games in finals (12 Janggi in Black Garnet, for one).' },
          { type: 'p', text: 'A two-player game with everything open has no luck and no hidden information, so **whoever reads further simply wins** — the world where [backward induction](/game-theory/backward-induction) works as in chess or go. For a designer who wants the fairest possible ending it is an attractive choice, and if the trend continues, reading ahead will matter even more for future champions.' },
          { type: 'callout', tone: 'tip', title: 'Games to try', text: '[Nine Men’s Morris](/nine-mens-morris) (Devil’s Plan 1 final) and [Card Janggi](/card-janggi) (Devil’s Plan 3 final), playable against the AI on PUZZLTHINK.' },
        ],
      },
      {
        id: 'truel',
        title: 'Trait 4: the strongest-looking player is targeted first',
        blocks: [
          { type: 'p', text: 'The social game on the way to the final has a counter-intuitive property, clearest in a **three-way duel**, the truel popularised by Martin Gardner. Three people take turns firing one shot each; A hits 1/3 of the time, B 2/3, C always. The weakest, A, fires first, and everyone aims at their most dangerous opponent.' },
          { type: 'p', text: 'A’s best move, surprisingly, is to **fire into the air**. If A hit C, A would face B one-on-one with B shooting first — bad for A. Firing into the air leaves B and C aiming at each other.' },
          { type: 'table', head: ['Player', 'Accuracy', 'Chance of surviving'], rows: [
            ['A', '1/3', '25/63 ≈ **39.7%**'],
            ['B', '2/3', '8/21 ≈ 38.1%'],
            ['C', '100%', '2/9 ≈ 22.2%'],
          ], caption: 'With A firing into the air and B and C aiming at each other. If A aims at C from the start, A’s survival drops to 59/189 ≈ 31.2%.' },
          { type: 'p', text: '**The best shot, C, is the likeliest to go.** Obvious strength makes you everyone’s target. The same happens in survival shows that eliminate by vote: someone everyone thinks “cannot be beaten in a final” becomes target number one early. So a champion must also manage **when to show strength and when to hide it**. This kind of distortion in rank competitions is covered further in [Tournaments and rank](/game-theory/tournament-incentives).' },
        ],
      },
      {
        id: 'summary',
        title: 'The four conditions of a champion',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**Reach the final through the social game**: avoid elimination with alliances and information.',
            '**Win the final alone**: 43 of 44 finals are not camp battles.',
            '**Prepare memory, calculation and reading ahead**: the skills finals test most, and the ones practice improves.',
            '**Do not become the target**: the strongest-looking player is aimed at first.',
          ] },
          { type: 'p', text: 'Whether these four hold for “Jang Dong-min Game” we will only know on release; a show designed by someone who has won so many finals may change the shape of the final itself. The team-based Nori War poses different problems again. Read on with [Jang Dong-min Game before release](/game-theory/jang-dong-min-game-preview) and [Before Nori War premieres](/game-theory/nori-war-preview).' },
        ],
      },
    ],
    refs: [
      { title: 'PUZZLTHINK, Brain-survival show games (show-by-show game lists, as of 17 Dec 2026)', note: 'source of the 44 final games' },
      { title: 'Martin Gardner, The Colossal Book of Short Puzzles and Problems, W. W. Norton, 2006', note: 'the truel puzzle (originally from his 1960s Scientific American columns)' },
      { title: 'D. Marc Kilgour and Steven J. Brams, “The Truel”, Mathematics Magazine 70(5), 1997', note: 'equilibrium analysis of three-way duels' },
      { title: 'Edward P. Lazear and Sherwin Rosen, “Rank-Order Tournaments as Optimum Labor Contracts”, Journal of Political Economy 89(5), 1981', note: 'incentives in rank competitions' },
    ],
  },
};

export default article;
