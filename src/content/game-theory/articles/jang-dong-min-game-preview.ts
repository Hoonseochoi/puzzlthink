// 서바이벌 예능 칼럼 1 — 장동민 게임 공개 전 총정리: what is reported about the show, and what changes when a winning
// player designs the games (mechanism design: dominant strategies, kingmakers, luck vs series length).
// Facts: SPOTV NEWS 2026-04-08, OSEN 2026-11, namu.wiki (see src/content/shows/upcoming/shared.ts). Numbers below are
// worked by hand: best-of-n odds with p = 0.4 (0.400 / 0.352 / 0.317), the kingmaker table.
import type { GTArticle } from '../types';

const article: GTArticle = {
  slug: 'jang-dong-min-game-preview',
  category: 'shows',
  updated: '2026-12-17',
  publishAt: '2026-12-18',
  games: ['monorail', 'janggi', 'gyulhap', 'mysterySign', 'blackWhite'],
  related: ['jang-dong-min-games-to-play', 'jang-dong-min-strategy', 'dominant-strategy', 'voting-coalitions'],
  ko: {
    meta: {
      title: '장동민 게임 공개 전 총정리 — 장동민게임, 플레이어가 설계하면 달라지는 세 가지 | PUZZLTHINK 칼럼',
      description: '장동민이 직접 설계한 두뇌 서바이벌 「장동민 게임」(가제) 공개 전 총정리. 보도로 확인된 정보와 함께, 우승자가 설계자가 되면 무엇이 달라질지 지배 전략·킹메이커·운과 판 수의 관계로 따져 봤어요. 장동민이 직접 둔 게임은 온라인 무료로.',
      keywords: ['장동민 게임', '장동민게임', '장동민 게임 공개 전', '장동민 서바이벌', '장동민 두뇌 서바이벌', '메커니즘 디자인', '서바이벌 게임 설계'],
    },
    title: '장동민 게임 공개 전 총정리: 우승자가 설계자가 되면 무엇이 달라질까',
    lead: '게임을 가장 많이 이겨 본 사람이 게임을 만든다면, 먼저 고칠 곳은 어디일까요?',
    intro: [
      '「장동민 게임」은 두뇌 서바이벌에서 네 번 우승한 장동민이 모든 게임을 직접 설계한다고 알려진 프로그램이에요. 2026년 4월 제작 소식과 참가자 모집이 알려졌고, 장동민은 2027년 공개를 목표로 한다고 말했어요. 게임은 아직 하나도 공개되지 않았어요.',
      '게임을 모르는 상태에서 할 수 있는 이야기는 많지 않을 것 같지만, 질문을 바꾸면 할 이야기가 생겨요. **좋은 서바이벌 게임은 어떤 조건을 갖춰야 하고, 플레이어 출신 설계자는 그중 무엇을 가장 먼저 볼까?** 게임 이론에는 이 질문을 다루는 분야가 있어요. 규칙을 거꾸로 설계하는 **메커니즘 디자인**이에요.',
    ],
    summary: '보도로 확인된 장동민 게임 정보, 그리고 우승자가 설계자가 되면 달라질 세 가지: 지배 전략, 킹메이커, 운과 판 수.',
    sections: [
      {
        id: 'known',
        title: '지금까지 확인된 것',
        blocks: [
          { type: 'callout', tone: 'note', title: '비공식 칼럼', text: '이 글은 PUZZLTHINK가 보도와 공개 자료를 바탕으로 쓴 비공식 칼럼이에요. 방송사·제작사·출연자와 관계가 없고, 공개 전 정보는 공식 발표에 따라 달라질 수 있어요.' },
          { type: 'table', head: ['항목', '내용'], rows: [
            ['설계', '장동민이 모든 게임을 직접 설계 (SPOTV NEWS, 2026-04-08)'],
            ['연출', '「피의 게임」 시리즈의 현정완 PD (같은 보도)'],
            ['공개처', '보도는 넷플릭스를 통해 제작 소식이 알려졌다고 전했어요. 공개일은 미발표'],
            ['촬영', '2026년 7–8월로 알려짐 (나무위키)'],
            ['공개 시기', '2027년 목표 (OSEN, 2026년 11월 장동민 발언)'],
            ['게임', '공개 전'],
          ] },
          { type: 'p', text: '보도에 따르면 장동민은 제작진만으로는 볼 수 없는 사각지대가 있고, 직접 이겨 본 경험으로 그 틈을 채우겠다는 취지로 말했어요. 자세한 출처와 그가 직접 둔 게임 목록은 [장동민 게임 공개 전 정보 페이지](/survival-games/jang-dong-min-game)에 정리해 두었어요. 여기서는 그 "사각지대"가 게임 이론으로 보면 무엇인지 살펴볼게요.' },
        ],
      },
      {
        id: 'mechanism',
        title: '설계자는 답이 아니라 문제를 만든다',
        blocks: [
          { type: 'p', text: '보통의 게임 이론은 규칙이 주어졌을 때 사람들이 어떻게 움직일지를 예측해요. 메커니즘 디자인은 방향이 반대예요. **원하는 결과를 먼저 정하고, 사람들이 각자 이익을 좇았을 때 그 결과가 나오도록 규칙을 짜요.** 경매, 선거 제도, 주파수 배분 같은 것이 대표적인 예이고, 이 분야를 세운 레오니트 후르비치, 에릭 매스킨, 로저 마이어슨은 2007년 노벨 경제학상을 받았어요.' },
          { type: 'p', text: '서바이벌 게임의 설계자가 원하는 결과는 무엇일까요? 대략 세 가지예요. 결과가 끝까지 불확실해야 하고, 실력과 판단이 결과에 드러나야 하고, 출연자들의 선택이 보는 사람에게 이해되어야 해요. 문제는 설계자가 규칙을 만든 뒤 시험해 볼 수 있는 판 수가 아주 적다는 거예요. 반면 출연자는 상금과 생존을 걸고 규칙을 처음부터 끝까지 파고들어요. **설계자 몇 명이 몇 번 시험한 규칙을, 똑똑한 출연자 열 명 넘게가 목숨 걸고 공략하는 구조**예요. 사각지대는 대부분 이 차이에서 생겨요.' },
          { type: 'p', text: '플레이어 출신 설계자의 장점은 이 비대칭을 반대편에서 겪어 봤다는 데 있어요. 아래 세 가지는 그런 설계자가 가장 먼저 확인할 만한 곳이에요.' },
        ],
      },
      {
        id: 'dominant',
        title: '첫째, 지배 전략이 있으면 게임이 죽는다',
        blocks: [
          { type: 'p', text: '상대가 무엇을 하든 늘 더 나은 선택을 **지배 전략**이라고 해요. 지배 전략이 있는 게임은 그것을 찾는 순간 끝나요. 아래는 일부러 잘못 만든 2인 게임이에요. 두 사람이 동시에 "공격"이나 "수비"를 고르고, 칸 안의 숫자가 각자의 점수예요.' },
          { type: 'matrix', rowPlayer: 'A', colPlayer: 'B', rows: ['공격', '수비'], cols: ['공격', '수비'], cells: [[[2, 2], [3, 1]], [[1, 3], [2, 2]]], mark: [[0, 0]], caption: 'B가 공격하면 A는 공격(2) > 수비(1), B가 수비하면 공격(3) > 수비(2). A에게 공격은 언제나 나아요. B도 마찬가지라, 둘 다 공격하는 칸 하나로 끝나요.' },
          { type: 'p', text: '이런 게임은 방송에서 한두 번은 긴장감이 있어도, 출연자가 표를 그려 보는 순간 승부가 사라져요. 반대로 오래 살아남은 게임은 **정답 하나를 정할 수 없게** 짜여 있어요. 더 지니어스의 데스매치 단골 [흑과 백](/black-white)이 그런 예예요. 우리가 타일 수를 줄인 흑과 백을 끝까지 풀어 보니, 균형 전략은 첫 수부터 홀수 타일 두 개를 44% 대 56%처럼 **섞어 내는** 모양이었어요([흑과 백 풀이](/game-theory/solving-black-white)). 상대가 내 수를 읽어도 이용할 수 없게 하려면 섞어야 하고, 섞어야 하는 게임은 매번 새로운 심리전이 돼요.' },
          { type: 'callout', tone: 'tip', title: '공개되면 확인할 것 1', text: '게임 규칙을 듣고 "이것만 하면 절대 안 진다"는 수가 떠오르면, 그 수가 정말 늘 통하는지 따져 보세요. 통한다면 그 게임은 출연자가 일찍 찾아낼 테고, 통하지 않는다면 왜 아닌지가 그 게임의 핵심이에요. ([우월 전략 더 읽기](/game-theory/dominant-strategy))' },
        ],
      },
      {
        id: 'kingmaker',
        title: '둘째, 이길 수 없는 사람이 승자를 정하는 문제',
        blocks: [
          { type: 'p', text: '셋 이상이 겨루는 게임에는 1:1 게임에 없는 문제가 생겨요. 이길 가능성이 없어진 사람이 마지막 선택으로 **다른 두 사람 중 누가 이길지 정해 버리는 것**, 즉 킹메이커 문제예요. 예를 들어 마지막 라운드를 앞두고 점수가 이렇다고 해 봐요.' },
          { type: 'table', head: ['플레이어', '현재 점수', '마지막 라운드에서 할 수 있는 일'], rows: [
            ['A', '40', '최대 +5'],
            ['B', '38', '최대 +5'],
            ['C', '10', '최대 +5, 또는 다른 한 명에게 −4를 줄 수 있음'],
          ], caption: 'C는 어떻게 해도 우승할 수 없어요. 그런데 C가 A에게 −4를 주면 B가, 아무것도 안 하면 A가 이길 가능성이 커요.' },
          { type: 'p', text: 'C의 선택은 C 자신의 결과를 거의 바꾸지 않으면서 A와 B의 운명을 정해요. 이런 구조에서는 **게임 실력보다 C와의 관계**가 승부를 가르고, 시청자는 "게임을 잘한 사람이 졌다"고 느끼기 쉬워요. 연합과 배신이 재미의 핵심인 서바이벌에서는 이게 일부러 넣은 장치일 수도 있지만, 의도하지 않았다면 게임의 질을 떨어뜨려요.' },
          { type: 'p', text: '설계로 줄이는 방법은 여러 가지예요. 이길 수 없는 사람에게도 걸린 것(다음 라운드 혜택, 순위별 보상)을 남겨 두면 C는 자기 이익을 위해 움직이고, 남을 끌어내리는 행동의 대가를 크게 만들면 킹메이킹 자체가 줄어요. 셋이 겨룰 때 꼴찌가 승자를 정하는 문제는 [투표와 연합](/game-theory/voting-coalitions) 글에서 더 자세히 다뤘어요.' },
          { type: 'callout', tone: 'tip', title: '공개되면 확인할 것 2', text: '게임 중반에 탈락이 확정되거나 우승이 불가능해진 사람에게 무엇이 남는지 보세요. 아무것도 남지 않는다면, 그 사람의 표와 아이템이 승부를 정하게 될 가능성이 커요.' },
        ],
      },
      {
        id: 'luck',
        title: '셋째, 운의 양과 판 수',
        blocks: [
          { type: 'p', text: '운이 전혀 없는 게임은 실력 차이가 그대로 결과가 되고, 운이 너무 많은 게임은 실력이 의미가 없어져요. 설계자가 조절할 수 있는 가장 단순한 손잡이는 **몇 판으로 승부를 가리느냐**예요. 한 판에서 약한 쪽이 이길 확률을 40%라고 하고, 판 수를 늘려 봐요.' },
          { type: 'table', head: ['승부 방식', '약한 쪽이 이길 확률', '계산'], rows: [
            ['단판', '40.0%', '0.4'],
            ['3판 2선승', '35.2%', '0.4² + 2 × 0.4² × 0.6'],
            ['5판 3선승', '31.7%', '0.4³ × (1 + 3 × 0.6 + 6 × 0.6²)'],
          ], caption: '판 수가 늘수록 실력이 결과에 더 드러나요. 같은 게임이라도 단판이면 이변이 잦아요.' },
          { type: 'p', text: '더 지니어스의 결승이 여러 게임의 다판제였던 것도 같은 이유로 볼 수 있어요. 장동민이 결승에서 둔 게임들(블랙가넷의 십이장기·같은 숫자 찾기·베팅 가위바위보, 그랜드 파이널의 숫자장기·미스터리 사인)은 성격이 서로 다른 게임을 묶어서, 한 종류의 재능만으로는 이길 수 없게 했어요. 반대로 데스매치는 대개 단판이라 이변의 여지가 커요.' },
          { type: 'p', text: '그가 직접 둔 데스매치·결승 게임([모노레일](/monorail), [십이장기](/janggi), [결! 합!](/gyulhap), [미스터리 사인](/mystery-sign))은 모두 1:1이고 운이 거의 없다는 공통점이 있어요. 이런 게임을 많이 이겨 본 설계자가 운을 얼마나 넣을지는, 공개 전 가장 궁금한 부분 가운데 하나예요.' },
          { type: 'callout', tone: 'tip', title: '공개되면 확인할 것 3', text: '탈락이 단판 게임 하나로 정해지는지, 여러 판이나 누적 점수로 정해지는지 보세요. 단판이면 이변을 즐기는 설계, 다판이면 실력을 드러내려는 설계예요.' },
        ],
      },
      {
        id: 'checklist',
        title: '공개 날을 위한 체크리스트',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**늘 통하는 수가 있는가?** 있다면 출연자가 언제 찾는지 지켜보세요.',
            '**정보는 누구에게 언제 공개되는가?** 숨은 정보가 있는 게임은 베팅과 거짓말이, 다 공개된 게임은 수읽기가 승부처예요.',
            '**이길 수 없는 사람에게 남는 것은?** 아무것도 없다면 킹메이커가 생겨요.',
            '**탈락은 몇 판으로 정해지는가?** 판 수가 운의 양을 정해요.',
            '**규칙 문장에 빈틈은 없는가?** "~할 수 없다"고 적히지 않은 행동은 대개 허용돼요. 서바이벌의 명장면은 자주 거기서 나와요.',
          ] },
          { type: 'p', text: '게임이 공개되면 다른 방송처럼 게임별 규칙 정리를 [장동민 게임 페이지](/survival-games/jang-dong-min-game)에 더할 예정이에요. 그 전에 그가 직접 둔 게임을 해 보고 싶다면 [장동민이 직접 둔 게임 4선](/game-theory/jang-dong-min-games-to-play)부터 읽어 보세요.' },
        ],
      },
    ],
    refs: [
      { title: 'SPOTV NEWS, 장동민 두뇌 서바이벌 설계 보도 (2026-04-08)', url: 'https://www.spotvnews.co.kr/news/articleView.html?idxno=808747' },
      { title: 'OSEN, 장동민 살롱드립2 출연 기사 (2026-11)', url: 'https://www.osen.co.kr/article/G1112907811', note: '‘장동민 게임’ 2027년 공개 목표 발언' },
      { title: '나무위키 「장동민 게임」', url: 'https://namu.wiki/w/%EC%9E%A5%EB%8F%99%EB%AF%BC%20%EA%B2%8C%EC%9E%84', note: '공개 전 문서. 촬영 시기 등' },
      { title: 'The Nobel Prize, The Sveriges Riksbank Prize in Economic Sciences 2007 (mechanism design theory)', url: 'https://www.nobelprize.org/prizes/economic-sciences/2007/summary/' },
    ],
  },
  en: {
    meta: {
      title: 'Jang Dong-min Game before release — three things that change when a champion designs the games | PUZZLTHINK',
      description: 'Everything reported about “Jang Dong-min Game” (working title), the brain-survival show Jang Dong-min designed himself — and what changes when a champion becomes the designer: dominant strategies, kingmakers, and how luck depends on the number of games.',
      keywords: ['Jang Dong-min game', '장동민 게임', 'Jang Dong-min survival show', 'mechanism design', 'game show design'],
    },
    title: 'Jang Dong-min Game before release: what changes when a champion designs the games',
    lead: 'If the person who has won the most games builds one, what does he fix first?',
    intro: [
      '“Jang Dong-min Game” is the show for which Jang Dong-min, a four-time brain-survival champion, is reported to design every game. News of the production and a casting call came out in April 2026, and Jang has said he is aiming for 2027. Not a single game has been revealed.',
      'There seems little to say about games nobody has seen, but change the question and there is plenty. **What makes a good survival game, and what would a player-turned-designer look at first?** Game theory has a field for exactly this: designing the rules backwards, known as **mechanism design**.',
    ],
    summary: 'What has been reported about Jang Dong-min Game, and three things a champion-designer changes: dominant strategies, kingmakers, and luck versus series length.',
    sections: [
      {
        id: 'known',
        title: 'What has been confirmed',
        blocks: [
          { type: 'callout', tone: 'note', title: 'Unofficial column', text: 'An unofficial column by PUZZLTHINK based on news reports and public information, with no connection to the broadcaster, the producers or the cast. Pre-release details may change with official announcements.' },
          { type: 'table', head: ['Item', 'Details'], rows: [
            ['Design', 'Jang designs every game (SPOTV NEWS, 8 Apr 2026)'],
            ['Director', 'Hyun Jung-wan of the Bloody Game series (same report)'],
            ['Where', 'The report said the production was announced through Netflix; no release date yet'],
            ['Filming', 'Reportedly July–August 2026 (namu.wiki)'],
            ['Release', 'Aimed at 2027 (OSEN, Jang in November 2026)'],
            ['Games', 'Not revealed'],
          ] },
          { type: 'p', text: 'According to the reports, Jang said in effect that producers alone have blind spots and that he would fill them with what he learned winning. Sources and the games he played himself are on the [Jang Dong-min Game pre-release page](/survival-games/jang-dong-min-game). Here we look at what those blind spots are in game-theory terms.' },
        ],
      },
      {
        id: 'mechanism',
        title: 'A designer writes the problem, not the answer',
        blocks: [
          { type: 'p', text: 'Ordinary game theory predicts how people will play once the rules are given. Mechanism design runs the other way: **decide the outcome you want, then write rules under which people chasing their own interest produce it.** Auctions, electoral systems and spectrum allocation are classic examples; Leonid Hurwicz, Eric Maskin and Roger Myerson received the 2007 Nobel Memorial Prize in Economic Sciences for founding the field.' },
          { type: 'p', text: 'What does a survival-game designer want? Roughly three things: the result should stay uncertain to the end, skill and judgement should show in the result, and the players’ choices should make sense to viewers. The trouble is that a designer can test the rules only a handful of times, while the cast digs into them from start to finish with prize money and survival at stake. **Rules tested a few times by a few designers are attacked by a dozen clever players who have everything riding on them.** Most blind spots come from that gap.' },
          { type: 'p', text: 'A player-turned-designer has lived that asymmetry from the other side. The three checks below are where such a designer would likely look first.' },
        ],
      },
      {
        id: 'dominant',
        title: 'One: a dominant strategy kills a game',
        blocks: [
          { type: 'p', text: 'A **dominant strategy** is a choice that is better whatever the other side does. A game with one ends the moment someone finds it. Here is a deliberately broken two-player game: both pick Attack or Defend at once, and the numbers are each player’s points.' },
          { type: 'matrix', rowPlayer: 'A', colPlayer: 'B', rows: ['Attack', 'Defend'], cols: ['Attack', 'Defend'], cells: [[[2, 2], [3, 1]], [[1, 3], [2, 2]]], mark: [[0, 0]], caption: 'If B attacks, Attack (2) beats Defend (1) for A; if B defends, Attack (3) beats Defend (2). Attack is always better for A, and likewise for B, so the game collapses to one cell.' },
          { type: 'p', text: 'Such a game may be tense once or twice on air, but the suspense vanishes as soon as a player draws the table. Games that last are built so that **no single answer exists**. [Black and White](/black-white), a death-match staple of The Genius, is one: solving smaller versions to the end, we found the equilibrium **mixes** two odd tiles about 44% to 56% from the very first move ([Black and White solved](/game-theory/solving-black-white)). Mixing is what stops an opponent from exploiting you even when they read you, and a game that needs mixing is a fresh mind game every time.' },
          { type: 'callout', tone: 'tip', title: 'Check after release, 1', text: 'When you hear a game’s rules and a never-lose move comes to mind, test whether it really always works. If it does, the cast will find it early; if it does not, why not is the heart of the game. ([More on dominant strategies](/game-theory/dominant-strategy))' },
        ],
      },
      {
        id: 'kingmaker',
        title: 'Two: when someone who cannot win picks the winner',
        blocks: [
          { type: 'p', text: 'With three or more players a problem appears that one-on-one games do not have: a player who can no longer win uses a last choice to **decide which of the other two wins** — the kingmaker problem. Suppose the scores before the last round are these.' },
          { type: 'table', head: ['Player', 'Score', 'What they can do in the last round'], rows: [
            ['A', '40', 'Up to +5'],
            ['B', '38', 'Up to +5'],
            ['C', '10', 'Up to +5, or give −4 to one other player'],
          ], caption: 'C cannot win whatever happens. But if C gives A −4, B is likely to win; if C does nothing, A is.' },
          { type: 'p', text: 'C’s choice barely changes C’s own result yet decides A’s and B’s fate. Here **the relationship with C matters more than skill**, and viewers easily feel that the better player lost. In a show where alliances and betrayal are the point, that may be intended; if not, it lowers the quality of the game.' },
          { type: 'p', text: 'Design can reduce it in several ways. Leave something at stake for players who cannot win (a benefit next round, rewards by rank) and C plays for C; make dragging others down costly and kingmaking shrinks. The three-player kingmaker is covered further in [Voting and coalitions](/game-theory/voting-coalitions).' },
          { type: 'callout', tone: 'tip', title: 'Check after release, 2', text: 'Watch what remains for a player whose elimination is certain or who can no longer win. If nothing remains, their votes and items are likely to decide the result.' },
        ],
      },
      {
        id: 'luck',
        title: 'Three: how much luck, and how many games',
        blocks: [
          { type: 'p', text: 'With no luck at all the stronger player simply wins; with too much, skill stops mattering. The simplest dial a designer has is **how many games decide the match**. Say the weaker player wins a single game 40% of the time, and add games.' },
          { type: 'table', head: ['Format', 'Weaker player wins', 'Working'], rows: [
            ['One game', '40.0%', '0.4'],
            ['Best of three', '35.2%', '0.4² + 2 × 0.4² × 0.6'],
            ['Best of five', '31.7%', '0.4³ × (1 + 3 × 0.6 + 6 × 0.6²)'],
          ], caption: 'The more games, the more skill shows. The same game played once produces far more upsets.' },
          { type: 'p', text: 'The multi-game finals of The Genius can be read the same way. The final games Jang played — 12 Janggi, Same Number Hunt and Betting Rock-Paper-Scissors in Black Garnet; Number Janggi and Mystery Sign in Grand Final — bundle games of very different kinds, so no single talent wins on its own. Death matches, mostly one game, leave far more room for upsets.' },
          { type: 'p', text: 'The death matches and finals he played himself — [Monorail](/monorail), [12 Janggi](/janggi), [Gyul! Hap!](/gyulhap), [Mystery Sign](/mystery-sign) — are all one-on-one with almost no luck. How much luck a designer who won so many such games will allow is one of the most interesting open questions before release.' },
          { type: 'callout', tone: 'tip', title: 'Check after release, 3', text: 'See whether elimination comes down to one game or to several games or accumulated points. One game means a design that enjoys upsets; several means a design that wants skill to show.' },
        ],
      },
      {
        id: 'checklist',
        title: 'A checklist for release day',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**Is there a move that always works?** If so, watch when the cast finds it.',
            '**Who learns what, and when?** Hidden information makes betting and lying decisive; full information makes reading ahead decisive.',
            '**What remains for players who cannot win?** If nothing, expect kingmakers.',
            '**How many games decide elimination?** The number of games sets the amount of luck.',
            '**Any gaps in the rule text?** What is not forbidden is usually allowed — and that is where survival shows get their famous moments.',
          ] },
          { type: 'p', text: 'Once the games are revealed, rule pages for each will be added to the [Jang Dong-min Game page](/survival-games/jang-dong-min-game). To play the games he played himself before then, start with [Four games Jang Dong-min played](/game-theory/jang-dong-min-games-to-play).' },
        ],
      },
    ],
    refs: [
      { title: 'SPOTV NEWS, report on Jang Dong-min designing a brain-survival show (8 Apr 2026, Korean)', url: 'https://www.spotvnews.co.kr/news/articleView.html?idxno=808747' },
      { title: 'OSEN, Jang Dong-min on Salon Drip 2 (Nov 2026, Korean)', url: 'https://www.osen.co.kr/article/G1112907811', note: 'aiming for a 2027 release' },
      { title: 'namu.wiki: 장동민 게임', url: 'https://namu.wiki/w/%EC%9E%A5%EB%8F%99%EB%AF%BC%20%EA%B2%8C%EC%9E%84', note: 'pre-release page; filming dates' },
      { title: 'The Nobel Prize, The Sveriges Riksbank Prize in Economic Sciences 2007 (mechanism design theory)', url: 'https://www.nobelprize.org/prizes/economic-sciences/2007/summary/' },
    ],
  },
};

export default article;
