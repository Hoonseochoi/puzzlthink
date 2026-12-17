// 서바이벌 예능 칼럼 — 장동민식 전략 분석: 연합·배신·정보. The analysis is about game structures; statements about
// 장동민 are limited to checked records: death-match pairings (English Wikipedia, Black Garnet / Grand Final episode
// tables), 소사이어티 게임 2 village and strategist role (namu.wiki season page), 피의 게임3 day-4 예측승패 rounds
// (namu.wiki "피의 게임3/4일차"). No quotes, no claims about motives. Worked numbers: coalition shares 1/5 vs 1/9;
// opponent choice 0.7 × 0.3 = 0.21 vs 0.5 × 0.5 = 0.25; unravelling of a finite alliance by backward induction.
import type { GTArticle } from '../types';

const article: GTArticle = {
  slug: 'jang-dong-min-strategy',
  category: 'shows',
  updated: '2026-12-17',
  publishAt: '2026-12-27',
  games: ['monorail', 'gyulhap', 'janggi', 'indianPoker'],
  related: ['voting-coalitions', 'tit-for-tat', 'backward-induction', 'survival-winners-common-traits'],
  ko: {
    meta: {
      title: '장동민식 전략 분석 — 연합·배신·정보를 게임 이론으로, 장동민 게임 전에 읽는 서바이벌 필승 구조 | PUZZLTHINK 칼럼',
      description: '더 지니어스·소사이어티 게임 2·피의 게임3 우승자 장동민의 기록으로 서바이벌의 세 축(연합, 배신, 정보)을 게임 이론으로 분석했어요. 최소 승리 연합, 끝에서부터 무너지는 동맹, 한 수 앞만 읽는 레벨-k 사고, 데스매치 상대 고르기의 기댓값까지 숫자로.',
      keywords: ['장동민 전략', '장동민 게임', '장동민게임', '서바이벌 연합 전략', '최소 승리 연합', '레벨 k 사고', '데스매치 지목', '게임 이론 서바이벌'],
    },
    title: '장동민식 전략 분석: 연합·배신·정보를 게임 이론으로',
    lead: '규칙이 전혀 다른 서바이벌에서 네 번 이겼다면, 이긴 건 게임이 아니라 구조를 읽는 방식이에요.',
    intro: [
      '장동민은 「더 지니어스: 블랙가넷」과 「그랜드 파이널」, 「소사이어티 게임 2」, 「피의 게임3」에서 우승했어요. 개인 순위로 탈락 후보를 가리는 쇼, 두 마을이 팀으로 겨루는 쇼, 팀 생존과 머니 챌린지가 섞인 쇼까지, 규칙의 뼈대가 서로 달라요.',
      '이 글은 그가 어떤 사람인지를 말하지 않아요. 방송 기록으로 확인되는 장면 몇 개를 출발점으로, **서바이벌이라는 게임의 구조가 무엇을 요구하는지**를 게임 이론으로 따져 봐요. 연합, 배신, 정보, 그리고 데스매치 상대 고르기. 네 가지 모두 숫자로 볼 수 있어요.',
    ],
    summary: '최소 승리 연합, 끝에서부터 무너지는 동맹, 한 수 앞만 읽는 레벨-k 사고, 데스매치 상대 고르기의 기댓값. 서바이벌의 구조를 숫자로.',
    sections: [
      {
        id: 'records',
        title: '출발점: 기록으로 확인되는 장면들',
        blocks: [
          { type: 'callout', tone: 'note', title: '비공식 칼럼', text: '이 글은 PUZZLTHINK의 비공식 칼럼이에요. 방송사·제작사·출연자와 관계가 없어요. 인물에 대해서는 아래 표처럼 기록으로 확인되는 사실만 적고, 그 밖의 내용은 게임 구조에 대한 분석이에요.' },
          { type: 'table', head: ['시즌', '확인되는 장면', '출처'], rows: [
            ['블랙가넷 10회전', '메인 매치 최하위로 탈락 후보가 되어 상대를 지목, 데스매치 모노레일에서 승리', '영문 위키백과 회차표'],
            ['그랜드 파이널 8회전', '탈락 후보에게 지목되어 데스매치 결! 합!에서 승리', '영문 위키백과 회차표'],
            ['그랜드 파이널 11회전', '오현민과 함께 데스매치 십이장기에 나가 승리', '영문 위키백과 회차표'],
            ['소사이어티 게임 2', '높동 소속. 이 시즌에 전략가 역할을 맡은 출연자로 꼽힘', '나무위키'],
            ['피의 게임3 4일차', '머니 챌린지 예측승패에 팀 대표로 두 라운드 출전, 다른 팀의 승수 계획을 읽고 대응', '나무위키'],
          ] },
          { type: 'p', text: '표에서 보이는 건 화려한 한 수가 아니라 **구조적인 자리**들이에요. 탈락 후보가 되어 상대를 고르는 자리, 남에게 지목되는 자리, 마을 안에서 연합을 꾸리는 자리, 다른 팀의 계획을 읽는 자리. 아래에서 하나씩 게임 이론으로 풀어 볼게요.' },
        ],
      },
      {
        id: 'coalition',
        title: '연합: 크면 좋은 게 아니라, 딱 이길 만큼',
        blocks: [
          { type: 'p', text: '투표나 팀 대결로 탈락자를 정하는 서바이벌에서 연합은 생존의 기본이에요. 그런데 연합은 클수록 좋을까요? 정치학자 윌리엄 라이커는 1962년 『정치적 연합의 이론』에서 반대로 주장했어요. 이긴 연합이 나눌 몫이 정해져 있다면, 사람들은 **이기는 데 꼭 필요한 만큼만** 모이려 한다는 거예요. 이를 **최소 승리 연합**이라고 해요.' },
          { type: 'table', head: ['연합 크기 (9명 중)', '이기는가?', '한 사람의 몫'], rows: [
            ['4명', '아니요 (과반 미달)', '0'],
            ['5명', '예', '1/5 = 20%'],
            ['9명 전원', '예', '1/9 ≈ 11%'],
          ], caption: '보상이 연합 안에서 나뉘는 단순한 모형. 5명 연합의 구성원은 전원 연합보다 거의 두 배를 가져요.' },
          { type: 'p', text: '최소 승리 연합에는 대가가 있어요. 딱 과반이라 **한 명만 빠져도 무너져요.** 그래서 연합의 가장자리에 있는 사람, 즉 빠지면 연합이 지는 사람의 협상력이 커요. 앞서 [투표와 연합](/game-theory/voting-coalitions)에서 본 섀플리 값으로 말하면, 표 수가 아니라 "결정적인 자리에 몇 번 서는가"가 힘이에요. 서바이벌에서 연합의 중심에 서려면 사람을 많이 모으는 것보다 **누가 결정적인 표인지 정확히 아는 것**이 더 중요해요.' },
        ],
      },
      {
        id: 'betrayal',
        title: '배신: 동맹은 끝에서부터 무너진다',
        blocks: [
          { type: 'p', text: '두 사람이 매 라운드 협력할지 배신할지 고르고, 둘 다 협력하면 각 3점, 한쪽만 배신하면 배신자 5점·당한 쪽 0점, 둘 다 배신하면 각 1점인 [죄수의 딜레마](/game-theory/prisoners-dilemma)를 생각해 봐요. 이 게임을 **몇 번 반복할지 정해져 있다면** 이상한 일이 생겨요.' },
          { type: 'list', ordered: true, items: [
            '**마지막 라운드**: 다음이 없으니 보복도 없어요. 둘 다 배신하는 게 이득이에요.',
            '**마지막에서 두 번째 라운드**: 어차피 마지막에 서로 배신할 테니, 지금 협력해도 얻을 게 없어요. 또 배신해요.',
            '**그 앞 라운드도 같은 논리**로 무너져서, 결국 첫 라운드부터 배신하게 돼요.',
          ] },
          { type: 'p', text: '이게 [역진 귀납법](/game-theory/backward-induction)으로 본 유한 반복 게임의 결론이에요. 서바이벌에 옮기면 뜻이 분명해져요. **남은 인원이 줄어 "다음"이 짧아질수록 동맹의 가치가 떨어져요.** 초반에는 함께 살아남는 게 서로 이득이지만, 결승이 가까워지면 동맹 상대가 곧 마지막 경쟁자예요. 서바이벌 후반부에 연합이 깨지는 장면이 잦은 건 출연자의 성격 때문만이 아니라 게임 구조 때문이에요.' },
          { type: 'p', text: '그렇다고 사람이 이론처럼 첫 라운드부터 배신하지는 않아요. 실험에서는 끝이 정해진 반복 게임에서도 대부분 초반에는 협력하고, 끝이 가까워질 때 배신이 늘어요. 언제 끝이 오는지 모르면(다음 탈락이 누구일지 모르면) 협력은 훨씬 오래가요. 상대의 배신에 한 번 보복하고 다시 협력하는 [팃포탯](/game-theory/tit-for-tat) 같은 전략이 강해지는 것도 그때예요. 결국 동맹을 오래 유지하는 사람은 **"끝"이 언제인지 남보다 정확히 보는 사람**이에요.' },
        ],
      },
      {
        id: 'information',
        title: '정보: 남보다 딱 한 수 앞',
        blocks: [
          { type: 'p', text: '피의 게임3 4일차 예측승패는 라운드마다 팀 대표가 자기가 몇 번 이길지 미리 적고, 정확히 맞혀야 점수를 얻는 트릭 게임이었어요. 이런 게임에서 이기려면 내 카드만이 아니라 **다른 팀이 어떤 계획으로 몇 승을 노리는지**를 읽어야 해요. 기록에 따르면 장동민은 다른 팀의 승수 계획을 읽고 그에 맞춰 대응했어요.' },
          { type: 'p', text: '게임 이론에는 이런 "상대 읽기"를 설명하는 **레벨-k 사고**라는 모형이 있어요. 아무 생각 없이 고르는 사람을 레벨 0이라고 하면, 레벨 1은 상대가 레벨 0이라고 보고 최선을 고르고, 레벨 2는 상대가 레벨 1이라고 보고 최선을 골라요. 유명한 예가 "모두가 낸 숫자 평균의 2/3에 가장 가까운 사람이 이긴다"는 게임이에요.' },
          { type: 'table', head: ['생각의 깊이', '추론', '내는 숫자 (0–100)'], rows: [
            ['레벨 0', '아무 숫자나 (평균 50)', '50 안팎'],
            ['레벨 1', '남들 평균이 50이면 2/3는 33', '33'],
            ['레벨 2', '남들이 33을 내면 2/3는 22', '22'],
            ['끝까지', '계속 줄어들어', '0 (내시 균형)'],
          ], caption: '이론의 답은 0이지만, 실제 실험에서 이기는 숫자는 대개 그보다 훨씬 커요. 사람들이 대부분 한두 단계에서 멈추기 때문이에요.' },
          { type: 'p', text: '여기서 핵심은 **가장 깊이 생각하는 사람이 이기는 게 아니라, 상대보다 딱 한 단계 앞선 사람이 이긴다**는 거예요. 상대가 레벨 1인데 혼자 레벨 5로 0을 내면 오히려 져요. 정보 싸움의 실력은 계산의 깊이가 아니라 상대의 깊이를 정확히 재는 능력이에요. 육각형 게임에 나온 [평균의 2/3 맞히기](/survival-games/hexagon-game/two-thirds-of-average)는 이 고전을 서바이벌 탈락 규칙으로 바꾼 변형이에요.' },
        ],
      },
      {
        id: 'nomination',
        title: '데스매치 상대 고르기: 쉬운 상대가 늘 정답은 아니다',
        blocks: [
          { type: 'p', text: '더 지니어스에서 탈락 후보는 데스매치 상대를 직접 지목해요. 블랙가넷 10회전에서 장동민이 바로 그 자리에 섰어요. 언뜻 보면 정답은 간단해요. 내가 이길 확률이 가장 높은 상대를 고르면 되죠. 그런데 시즌 전체를 보면 계산이 달라질 수 있어요.' },
          { type: 'table', head: ['지목', '이번 데스매치 생존', '살아남은 뒤 우승 확률', '우승까지 전체'], rows: [
            ['쉬운 상대', '70%', '30% (강한 경쟁자가 남음)', '0.7 × 0.3 = **21%**'],
            ['강한 경쟁자', '50%', '50% (가장 큰 장애물이 사라짐)', '0.5 × 0.5 = **25%**'],
          ], caption: '숫자는 예시예요. 당장의 생존 확률은 낮아져도, 시즌 끝까지 보면 강한 상대를 지금 상대하는 쪽이 나을 수 있어요.' },
          { type: 'p', text: '물론 반대 경우도 많아요. 당장 질 확률이 너무 높거나, 강한 경쟁자가 어차피 다른 사람에게 표적이 될 상황이라면 쉬운 상대가 맞아요. 요점은 **지목은 이번 판만의 문제가 아니라 시즌 전체의 문제**라는 거예요. 게다가 지목에는 정치적 비용도 있어요. 누구를 지목했느냐는 남은 사람들에게 "다음엔 누가 표적인가"라는 신호가 되니까요.' },
          { type: 'p', text: '또 하나, 지목은 상대뿐 아니라 **게임도 함께 고르는 일**인 경우가 많아요. 데스매치 종목이 미리 알려져 있다면, "누구에게 이 게임으로 이길 수 있는가"가 질문이 돼요. 1:1 계산 게임에 자신이 있다면 지목은 더 공격적일 수 있어요. 장동민이 데스매치에서 둔 [모노레일](/monorail), [결! 합!](/gyulhap), [십이장기](/janggi)는 모두 운이 거의 없는 1:1 게임이었어요.' },
        ],
      },
      {
        id: 'summary',
        title: '정리: 규칙이 바뀌어도 통하는 세 가지 질문',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**누가 결정적인 표인가?** 연합의 크기보다 연합의 가장자리를 봐요.',
            '**끝은 언제 오는가?** 동맹의 가치는 남은 라운드 수에 달려 있어요.',
            '**상대는 몇 단계까지 생각하는가?** 나보다 깊이가 아니라, 상대보다 한 단계 앞.',
          ] },
          { type: 'p', text: '서바이벌의 규칙은 쇼마다 다르지만, 이 세 질문은 어떤 쇼에서도 통해요. 그가 이제 설계자로 만드는 「장동민 게임」에서 출연자들이 이 질문에 어떻게 답할지는, [장동민 게임 공개 전 총정리](/game-theory/jang-dong-min-game-preview)와 [방송 전 정보 페이지](/survival-games/jang-dong-min-game)에서 이어서 볼 수 있어요.' },
        ],
      },
    ],
    refs: [
      { title: 'William H. Riker, The Theory of Political Coalitions, Yale University Press, 1962', note: '최소 승리 연합' },
      { title: 'Rosemarie Nagel, “Unraveling in Guessing Games: An Experimental Study”, American Economic Review 85(5), 1995', note: '평균의 2/3 맞히기 실험과 레벨-k' },
      { title: 'Reinhard Selten and Rolf Stoecker, “End behavior in sequences of finite Prisoner’s Dilemma supergames”, Journal of Economic Behavior & Organization 7(1), 1986', note: '끝이 정해진 반복 게임에서 협력이 끝 무렵 무너지는 실험' },
      { title: 'Wikipedia, The Genius: Black Garnet / The Genius: Grand Final', url: 'https://en.wikipedia.org/wiki/The_Genius:_Grand_Final', note: '데스매치 대진' },
      { title: '나무위키 「소사이어티 게임 2」', url: 'https://namu.wiki/w/%EC%86%8C%EC%82%AC%EC%9D%B4%EC%96%B4%ED%8B%B0%20%EA%B2%8C%EC%9E%84%202' },
      { title: '나무위키 「피의 게임3/4일차」', url: 'https://namu.wiki/w/%ED%94%BC%EC%9D%98%20%EA%B2%8C%EC%9E%843/4%EC%9D%BC%EC%B0%A8' },
    ],
  },
  en: {
    meta: {
      title: 'Jang Dong-min’s strategy, analysed — alliances, betrayal and information through game theory | PUZZLTHINK',
      description: 'Using the record of Jang Dong-min, winner of The Genius, Society Game 2 and Bloody Game 3, we analyse the three axes of survival shows — alliances, betrayal and information — with game theory: minimal winning coalitions, alliances that unravel from the end, level-k thinking, and the expected value of choosing a death-match opponent.',
      keywords: ['Jang Dong-min strategy', '장동민 게임', 'survival show alliances', 'minimal winning coalition', 'level-k thinking', 'game theory survival show'],
    },
    title: 'Jang Dong-min’s strategy, analysed: alliances, betrayal and information through game theory',
    lead: 'Win four survival shows with entirely different rules, and what you won with is not a game but a way of reading structure.',
    intro: [
      'Jang Dong-min won The Genius: Black Garnet and Grand Final, Society Game 2 and Bloody Game 3: a show that ranks individuals to pick elimination candidates, one where two villages compete as teams, and one mixing team survival with money challenges. Their skeletons differ.',
      'This article does not say what kind of person he is. Starting from a few scenes the broadcast records confirm, it asks **what the structure of a survival game demands**, through game theory: alliances, betrayal, information, and choosing a death-match opponent — all four can be put in numbers.',
    ],
    summary: 'Minimal winning coalitions, alliances that unravel from the end, level-k thinking, and the expected value of choosing a death-match opponent: survival-show structure in numbers.',
    sections: [
      {
        id: 'records',
        title: 'Starting point: scenes the records confirm',
        blocks: [
          { type: 'callout', tone: 'note', title: 'Unofficial column', text: 'An unofficial column by PUZZLTHINK, with no connection to the broadcaster, the producers or the cast. About people it states only what the records confirm, as in the table below; everything else is analysis of game structure.' },
          { type: 'table', head: ['Season', 'What the records show', 'Source'], rows: [
            ['Black Garnet, round 10', 'Last in the main match, became the candidate, named his opponent and won the Monorail death match', 'English Wikipedia episode table'],
            ['Grand Final, round 8', 'Named by the candidate and won the Gyul! Hap! death match', 'English Wikipedia episode table'],
            ['Grand Final, round 11', 'Went into the 12 Janggi death match against Oh Hyun-min and won', 'English Wikipedia episode table'],
            ['Society Game 2', 'On Nopdong village; named among the players who took strategist roles that season', 'namu.wiki'],
            ['Bloody Game 3, day 4', 'Played two rounds of the money challenge Predict the Wins for his team, reading and countering another team’s plan', 'namu.wiki'],
          ] },
          { type: 'p', text: 'What the table shows is not flashy moves but **structural positions**: the candidate choosing an opponent, being chosen by someone else, building a coalition inside a village, reading another team’s plan. We take them one at a time.' },
        ],
      },
      {
        id: 'coalition',
        title: 'Alliances: not bigger, just big enough',
        blocks: [
          { type: 'p', text: 'In survival shows that eliminate by vote or team contest, alliances are basic survival. Is bigger better? Political scientist William Riker argued the opposite in The Theory of Political Coalitions (1962): if the winners split a fixed prize, people gather **only as many as winning requires** — the **minimal winning coalition**.' },
          { type: 'table', head: ['Coalition size (of 9)', 'Wins?', 'Share per member'], rows: [
            ['4', 'No (short of a majority)', '0'],
            ['5', 'Yes', '1/5 = 20%'],
            ['All 9', 'Yes', '1/9 ≈ 11%'],
          ], caption: 'A simple model where the reward is split inside the coalition. Members of a five-person coalition get almost twice as much as in the grand coalition.' },
          { type: 'p', text: 'A minimal winning coalition has a price: at a bare majority, **losing one member breaks it**. So the members at its edge — those whose departure would make it lose — hold more bargaining power. In the language of the Shapley value from [Voting and coalitions](/game-theory/voting-coalitions), power is not vote count but how often you are pivotal. To sit at the centre of an alliance it matters less to gather many people than to **know exactly whose vote is decisive**.' },
        ],
      },
      {
        id: 'betrayal',
        title: 'Betrayal: alliances unravel from the end',
        blocks: [
          { type: 'p', text: 'Take the [prisoner’s dilemma](/game-theory/prisoners-dilemma) played round after round: both cooperate, 3 points each; one defects, 5 for the defector and 0 for the other; both defect, 1 each. If **the number of rounds is fixed and known**, something odd happens.' },
          { type: 'list', ordered: true, items: [
            '**Last round**: no next round, so no retaliation. Both defect.',
            '**Second to last**: both will defect in the last anyway, so cooperating now buys nothing. Defect again.',
            '**Every earlier round** unravels by the same logic, down to defection from round one.',
          ] },
          { type: 'p', text: 'That is the conclusion of [backward induction](/game-theory/backward-induction) in a finitely repeated game, and it translates directly to survival shows: **as the field shrinks and “next time” gets shorter, an alliance is worth less**. Early on, surviving together pays both; near the final, your ally is your last rival. Alliances breaking late in a season come from the structure of the game, not only from personalities.' },
          { type: 'p', text: 'People do not actually defect from round one as the theory says. In experiments, even with a known end, most cooperate early and defect more as the end nears. When you do not know when the end comes — who goes next — cooperation lasts much longer, and that is when strategies like [tit-for-tat](/game-theory/tit-for-tat), retaliating once and returning to cooperation, get strong. The player who keeps alliances longest is **the one who sees more accurately than others when “the end” is**.' },
        ],
      },
      {
        id: 'information',
        title: 'Information: exactly one step ahead',
        blocks: [
          { type: 'p', text: 'Bloody Game 3’s day-4 Predict the Wins was a trick game in which each round’s team players wrote down how many tricks they would win and scored only by hitting it exactly. To win you have to read not just your cards but **what plan the other teams have and how many wins they are aiming for**. The records say Jang read another team’s plan and countered it.' },
          { type: 'p', text: 'Game theory models this “reading the opponent” as **level-k thinking**. Call a player who picks at random level 0; level 1 best-responds to level 0, level 2 to level 1, and so on. The famous example is the game where whoever is closest to two-thirds of the average guess wins.' },
          { type: 'table', head: ['Depth', 'Reasoning', 'Guess (0–100)'], rows: [
            ['Level 0', 'Anything (average 50)', 'around 50'],
            ['Level 1', 'If others average 50, two-thirds is 33', '33'],
            ['Level 2', 'If others guess 33, two-thirds is 22', '22'],
            ['All the way', 'It keeps shrinking', '0 (Nash equilibrium)'],
          ], caption: 'Theory says 0, but in experiments the winning number is usually far higher, because most people stop after one or two steps.' },
          { type: 'p', text: 'The point is that **the deepest thinker does not win — the one exactly one step ahead of the others does**. If everyone else is level 1 and you alone go to level 5 and guess 0, you lose. Skill in an information battle is not depth of calculation but accurately measuring the opponent’s depth. The Hexagon Game’s [Two-Thirds of the Average](/survival-games/hexagon-game/two-thirds-of-average) turned this classic into a survival elimination rule.' },
        ],
      },
      {
        id: 'nomination',
        title: 'Choosing a death-match opponent: the easy one is not always right',
        blocks: [
          { type: 'p', text: 'On The Genius the elimination candidate names the death-match opponent, and in Black Garnet round 10 Jang was in exactly that seat. The answer looks simple — pick whoever you are most likely to beat — but over a whole season the sums can change.' },
          { type: 'table', head: ['Pick', 'Survive this match', 'Then win the season', 'Overall'], rows: [
            ['Easy opponent', '70%', '30% (the strong rival remains)', '0.7 × 0.3 = **21%**'],
            ['Strong rival', '50%', '50% (the biggest obstacle is gone)', '0.5 × 0.5 = **25%**'],
          ], caption: 'Illustrative numbers. Survival now is less likely, yet over the season facing the strong rival now can be better.' },
          { type: 'p', text: 'Often it goes the other way: if the risk now is too high, or the strong rival will be targeted by others anyway, the easy opponent is right. The point is that **a nomination is a season-long decision, not a one-match one** — and it has a political cost, since who you named tells the survivors who might be targeted next.' },
          { type: 'p', text: 'Often, too, naming an opponent is **choosing the game as well**. If the death-match game is known in advance, the question becomes “whom can I beat at this game?” Confidence in one-on-one calculation games allows a bolder choice. The death matches Jang played — [Monorail](/monorail), [Gyul! Hap!](/gyulhap) and [12 Janggi](/janggi) — were all one-on-one games with almost no luck.' },
        ],
      },
      {
        id: 'summary',
        title: 'Three questions that survive any rule change',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**Whose vote is decisive?** Watch the edge of a coalition, not its size.',
            '**When does the end come?** An alliance is worth what the remaining rounds are worth.',
            '**How many steps does the other side think?** Not deeper than you can, one step deeper than them.',
          ] },
          { type: 'p', text: 'Every show has different rules, but these three questions work in all of them. How the cast of “Jang Dong-min Game”, which he now designs, will answer them can be followed in [Jang Dong-min Game before release](/game-theory/jang-dong-min-game-preview) and on the [pre-release page](/survival-games/jang-dong-min-game).' },
        ],
      },
    ],
    refs: [
      { title: 'William H. Riker, The Theory of Political Coalitions, Yale University Press, 1962', note: 'minimal winning coalitions' },
      { title: 'Rosemarie Nagel, “Unraveling in Guessing Games: An Experimental Study”, American Economic Review 85(5), 1995', note: 'two-thirds-of-the-average experiments and level-k' },
      { title: 'Reinhard Selten and Rolf Stoecker, “End behavior in sequences of finite Prisoner’s Dilemma supergames”, Journal of Economic Behavior & Organization 7(1), 1986', note: 'cooperation breaking down near a known end' },
      { title: 'Wikipedia, The Genius: Black Garnet / The Genius: Grand Final', url: 'https://en.wikipedia.org/wiki/The_Genius:_Grand_Final', note: 'death-match pairings' },
      { title: 'namu.wiki: 소사이어티 게임 2 (Society Game 2)', url: 'https://namu.wiki/w/%EC%86%8C%EC%82%AC%EC%9D%B4%EC%96%B4%ED%8B%B0%20%EA%B2%8C%EC%9E%84%202' },
      { title: 'namu.wiki: 피의 게임3/4일차 (Bloody Game 3, day 4)', url: 'https://namu.wiki/w/%ED%94%BC%EC%9D%98%20%EA%B2%8C%EC%9E%843/4%EC%9D%BC%EC%B0%A8' },
    ],
  },
};

export default article;
