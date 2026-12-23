// 서바이벌 예능 칼럼 — 놀이전쟁 첫 방송 전에 알아 둘 것. Facts (MBC, prologue 2026-12-21 22:40, premiere 2027-01-06
// 21:00, 6 episodes, 8 teams of scientists, reported games, commentators, physicist referees) from Ilgan Sports,
// JoyNews24 and Jaekyung Ilbo (Dec 2026). The physics is textbook and idealised, and the text says so:
// equal-mass collision with restitution e → striker keeps (1 − e)/2, target gets (1 + e)/2 of the speed; sliding
// distance v²/(2μg) (10% faster → 21% further); glide distance ≈ height × L/D. Blotto cycle (6 units, 3 fronts):
// (3,3,0) beats (2,2,2), (4,1,1) beats (3,3,0), (2,2,2) beats (4,1,1).
import type { GTArticle } from '../types';

const article: GTArticle = {
  slug: 'nori-war-preview',
  category: 'shows',
  updated: '2026-12-17',
  publishAt: '2026-12-21',
  games: ['blockstack', 'equationSignal', 'nemoCount', 'monorail'],
  related: ['colonel-blotto', 'survival-winners-common-traits', 'jang-dong-min-strategy', 'tournament-incentives'],
  ko: {
    meta: {
      title: '놀이전쟁 첫 방송 전에 알아 둘 것 — 더 플레이 놀이전쟁 게임, 알까기·딱지치기·종이비행기 물리와 팀 전략',
      description: 'MBC 「더 플레이 - 놀이전쟁」 첫 방송(2027년 1월 6일 밤 9시) 전에 알아 둘 것. 보도로 확인된 방송 정보와 함께, 알까기 충돌의 운동량, 딱지치기의 공기와 회전, 종이비행기 활공비를 숫자로 풀고, 8팀 대결에서 누구를 어디에 낼지 블로토 게임으로 따져 봤어요.',
      keywords: ['놀이전쟁', '더 플레이 놀이전쟁', '놀이전쟁 게임', '놀이전쟁 첫 방송', '알까기 물리', '딱지치기 원리', '종이비행기 멀리 날리기', '블로토 게임'],
    },
    title: '놀이전쟁 첫 방송 전에 알아 둘 것: 알까기·딱지·종이비행기의 물리와 팀 전략',
    lead: '과학자들이 어린 시절 놀이로 겨루면, 승부는 손끝이 아니라 공식에서 시작될지도 몰라요.',
    intro: [
      'MBC 「더 플레이 - 놀이전쟁」은 학계·산업계·연구계의 과학기술인들이 8개 팀으로 나뉘어 놀이로 겨루는 6부작 서바이벌이에요. 보도에서는 종이비행기 날리기, 알까기, 딱지치기가 예로 나왔고, 장동민·궤도·유병재·전용준 캐스터가 중계를, 물리학자들이 판정을 맡는다고 해요. 프롤로그는 2026년 12월 21일(월) 밤 10시 40분, 첫 방송은 2027년 1월 6일(수) 밤 9시예요.',
      '실제 규칙은 방송 전이라 알 수 없어요. 그래서 이 글은 **놀이 자체**를 봐요. 보도된 세 놀이에서 물리가 무엇을 말하는지, 그리고 팀 대결이라는 형식이 어떤 전략 문제를 만드는지를 숫자로 따져 봤어요.',
    ],
    summary: '방송 정보와 함께 알까기 충돌, 딱지의 공기와 회전, 종이비행기 활공비를 숫자로 풀고, 8팀 대결의 인원 배치를 블로토 게임으로.',
    sections: [
      {
        id: 'facts',
        title: '방송 전에 확인된 것',
        blocks: [
          { type: 'callout', tone: 'note', title: '비공식 칼럼', text: '이 글은 PUZZLTHINK가 보도를 바탕으로 쓴 비공식 칼럼이에요. MBC·제작진·출연자와 관계가 없고, 물리 계산은 놀이 자체에 대한 우리의 설명이지 방송 규칙이 아니에요.' },
          { type: 'table', head: ['항목', '내용'], rows: [
            ['방송', 'MBC, 6부작'],
            ['프롤로그', '2026년 12월 21일(월) 밤 10시 40분'],
            ['첫 방송', '2027년 1월 6일(수) 밤 9시'],
            ['참가', '학계·산업계·연구계 과학기술인 8개 팀'],
            ['보도된 종목', '종이비행기 날리기, 알까기, 딱지치기'],
            ['중계', '장동민, 궤도, 유병재, 전용준 캐스터'],
            ['판정', '물리학자 김상욱·김범준 교수 등이 규칙에 없는 상황을 판정'],
          ] },
          { type: 'p', text: '출처와 FAQ는 [놀이전쟁 방송 전 정보 페이지](/survival-games/the-play-nori-war)에 정리해 두었어요.' },
        ],
      },
      {
        id: 'alkkagi',
        title: '알까기: 정면 충돌하면 내 알이 선다',
        blocks: [
          { type: 'p', text: '알까기는 내 알을 손가락으로 튕겨 상대 알을 판 밖으로 밀어내는 놀이예요. 물리로 보면 **같은 무게의 두 물체가 부딪히는 충돌 문제**예요. 충돌 전후로 운동량은 보존되고, 얼마나 통통 튀느냐(반발 계수 e)에 따라 속도가 나뉘어요.' },
          { type: 'table', head: ['반발 계수 e', '친 알에 남는 속도', '맞은 알이 받는 속도'], rows: [
            ['1 (완전 탄성)', '0%', '100%'],
            ['0.9', '5%', '95%'],
            ['0.7', '15%', '85%'],
          ], caption: '같은 무게, 정면 충돌. 친 알 (1 − e)/2, 맞은 알 (1 + e)/2. 실제 바둑알의 반발 계수는 재질과 판에 따라 달라서, 표의 값은 예시예요.' },
          { type: 'p', text: '그래서 정면으로 정확히 맞히면 **내 알은 거의 그 자리에 서고 상대 알만 나가요.** 알까기에서 "내 알은 남기고 상대 알만 보낸다"는 이상적인 한 수가 가능한 이유예요. 비스듬히 맞으면 두 알이 대략 **직각으로 갈라지는데**, 이 때문에 상대 알을 판 밖으로 보내는 각도와 내 알이 남는 방향을 동시에 정할 수 있어요.' },
          { type: 'h3', text: '세기 조절이 어려운 이유' },
          { type: 'p', text: '판 위를 미끄러지는 알이 멈출 때까지 가는 거리는 마찰 때문에 **속도의 제곱**에 비례해요(거리 = v² ÷ 2μg). 그래서 10% 세게 튕기면 21% 더 멀리 가고, 두 배로 튕기면 네 배를 가요. 판 끝에 딱 맞춰 멈추는 수가 어려운 건 손의 작은 오차가 거리에서는 두 배 가까이 커지기 때문이에요. 바둑알은 구르고 돌면서 이 이상적인 계산에서 조금씩 벗어나는데, 그 차이를 손으로 익히는 게 실력이에요.' },
        ],
      },
      {
        id: 'ttakji',
        title: '딱지치기: 힘보다 공기와 가장자리',
        blocks: [
          { type: 'p', text: '딱지를 뒤집으려면 상대 딱지의 한쪽을 들어 올려 회전시켜야 해요. 방법은 크게 두 가지예요.' },
          { type: 'list', items: [
            '**공기로 들기**: 내 딱지가 바닥을 세게 치면 그 아래 공기가 순간적으로 옆으로 밀려나요. 상대 딱지 가장자리 바로 옆을 치면 이 공기가 상대 딱지 밑으로 파고들어 들어 올려요.',
            '**가장자리 때리기**: 상대 딱지의 가장자리를 직접 내리치면 맞은 쪽은 눌리고 반대쪽이 들리며 회전력(토크)이 생겨요. 들린 쪽이 충분히 높이 올라가면 넘어가요.',
          ] },
          { type: 'p', text: '두 방법 모두 **어디를, 어떤 각도로** 치느냐가 힘만큼 중요해요. 딱지가 무겁고 평평할수록 들어 올리기 어렵고, 가장자리가 들뜬 딱지는 공기가 파고들기 쉬워요. 바닥이 평평한지, 딱 붙는 재질인지도 결과를 바꿔요. 판정위원으로 물리학자가 앉는다는 건, 이런 애매한 경우가 실제로 많이 생긴다는 뜻이기도 해요.' },
          { type: 'h3', text: '뒤지고 있을 때는 분산을 키워라' },
          { type: 'p', text: '딱지처럼 결과가 들쭉날쭉한 놀이에는 게임 이론적인 교훈이 하나 있어요. 앞서는 팀은 실수가 적은 안전한 수를, **뒤지는 팀은 성공 확률이 낮아도 크게 터질 수 있는 수**를 고르는 게 유리해요. 예를 들어 10점을 내야 동점인 상황을 생각해 봐요.' },
          { type: 'table', head: ['선택', '결과', '10점 이상 낼 확률'], rows: [
            ['안전한 수', '거의 늘 7점 안팎', '거의 0%'],
            ['위험한 수', '50%로 12점, 50%로 2점', '50%'],
          ], caption: '평균은 안전한 수(7점)가 위험한 수(7점)와 같지만, 뒤지는 쪽에게 중요한 건 평균이 아니라 목표를 넘을 확률이에요.' },
          { type: 'p', text: '평균이 같아도 처한 상황에 따라 좋은 선택이 달라져요. 순위로 승부가 갈리는 서바이벌에서 이 원리는 거의 모든 종목에 통해요([토너먼트와 순위 경쟁](/game-theory/tournament-incentives)).' },
        ],
      },
      {
        id: 'plane',
        title: '종이비행기: 무엇을 겨루느냐가 설계를 정한다',
        blocks: [
          { type: 'p', text: '종이비행기에는 엔진이 없어요. 던질 때 받은 높이와 속도를 날개로 조금씩 바꿔 쓰며 내려와요. 이때 핵심 숫자가 **활공비**, 날개가 뜨는 힘(양력)과 공기 저항(항력)의 비율이에요. 바람이 없을 때 높이 h에서 활공만으로 갈 수 있는 거리는 대략 **h × 활공비**예요.' },
          { type: 'table', head: ['던진 높이', '활공비 4', '활공비 6', '활공비 8'], rows: [
            ['2 m', '약 8 m', '약 12 m', '약 16 m'],
          ], caption: '바람과 던진 속도의 효과를 뺀 단순 계산이에요. 실제 기록 경기는 세게 높이 던져 위로 올린 뒤 내려오는 구간이 길어서 이 값보다 훨씬 멀리 가요.' },
          { type: 'p', text: '그래서 무엇을 겨루느냐에 따라 좋은 비행기가 달라요. **멀리**라면 세게 던져도 뒤틀리지 않는 좁고 단단한 날개가, **오래**라면 천천히 가라앉는 넓은 날개가, **정확히**라면 똑바로 가는 안정성이 중요해요. 어떤 기준으로 겨루는지는 아직 보도되지 않았는데, 과학자 팀이라면 기준이 발표되는 순간 설계부터 바꿀 거예요.' },
        ],
      },
      {
        id: 'team',
        title: '8팀 대결의 진짜 문제: 누구를 어디에 낼까',
        blocks: [
          { type: 'p', text: '팀전이라면 종목마다 누가 나갈지 정해야 해요. 가장 잘하는 사람을 가장 중요한 종목에 내면 될 것 같지만, 상대도 똑같이 생각해요. 이런 **인원 배분 문제**는 게임 이론의 [블로토 게임](/game-theory/colonel-blotto)과 같은 구조예요.' },
          { type: 'p', text: '단순한 예로, 두 팀이 각자 전력 6을 세 종목에 나눠 내고, 종목마다 더 많이 낸 쪽이 이기며, 세 종목 중 두 개를 이기면 승리한다고 해 봐요.' },
          { type: 'table', head: ['우리 배치', '상대 배치', '종목별', '결과'], rows: [
            ['(3, 3, 0)', '(2, 2, 2)', '승 · 승 · 패', '**우리 승**'],
            ['(4, 1, 1)', '(3, 3, 0)', '승 · 패 · 승', '**우리 승**'],
            ['(2, 2, 2)', '(4, 1, 1)', '패 · 승 · 승', '**우리 승**'],
          ], caption: '고르게 나누기는 두 종목 몰아주기에 지고, 두 종목 몰아주기는 한 종목 몰빵 + 나머지 분산에 지고, 그 배치는 다시 고르게 나누기에 져요.' },
          { type: 'p', text: '가위바위보처럼 돌고 돌아서, **언제나 이기는 배치는 없어요.** 이런 게임의 해답은 하나의 배치가 아니라, 상대가 읽을 수 없게 배치를 섞는 거예요. 실제 방송에서는 종목마다 필요한 재능이 다르고 사람의 실력이 숫자처럼 깔끔하지 않지만, "상대가 어디에 에이스를 낼지 모른다"는 구조는 똑같아요. 팀이 여럿이고 종목이 여럿이면, 출전자 명단을 정하는 회의가 놀이보다 더 치열한 승부가 될 수도 있어요.' },
        ],
      },
      {
        id: 'watch',
        title: '첫 방송을 볼 때 체크할 것',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**종목별 평가 기준**: 거리인가, 시간인가, 정확도인가? 기준이 설계와 전략을 정해요.',
            '**출전자 선택**: 팀이 종목마다 사람을 고르는가? 고른다면 상대 명단을 알고 고르는가, 동시에 고르는가?',
            '**탈락 방식**: 꼴찌 한 팀이 떨어지는가, 누적 점수인가? 뒤지는 팀이 위험한 수를 고르는 순간을 찾아보세요.',
            '**판정위원의 개입**: 어떤 상황이 "규칙에 없는 상황"으로 판정되는지 보면, 제작진이 규칙을 얼마나 열어 두었는지 알 수 있어요.',
            '**중계석의 해설**: 장동민이 서바이벌 경험으로, 궤도가 과학으로 같은 장면을 어떻게 다르게 읽는지도 볼거리예요.',
          ] },
          { type: 'p', text: '방송 전에 손을 풀고 싶다면, 공간 감각을 쓰는 [블록 쌓기](/block-stack), 피드백으로 가설을 좁히는 [수식 신호등](/equation-signal), 체계적으로 세야 맞히는 [네모 세기](/nemo-count)를 추천해요. 중계석 장동민이 직접 둔 게임은 [장동민이 직접 둔 게임 4선](/game-theory/jang-dong-min-games-to-play)에 있어요.' },
        ],
      },
    ],
    refs: [
      { title: '일간스포츠, 「장동민·궤도·유병재·전용준…과학기술 서바이벌 ‘더 플레이’」 (2026-12-15)', url: 'https://isplus.com/article/view/isp202612150054' },
      { title: '조이뉴스24, 「장동민·궤도, 재회했다⋯MBC 서바이벌 ‘더 플레이-놀이전쟁’ 중계진」 (2026-12-15)', url: 'https://www.joynews24.com/view/2037343' },
      { title: '재경일보, 「과학자들이 딱지치기 전략 짠다…MBC ‘놀이전쟁’ 내년 첫선」 (2026-12)', url: 'https://news.jkn.co.kr/post/1166581' },
      { title: 'Émile Borel, “La théorie du jeu et les équations intégrales à noyau symétrique”, Comptes rendus 173 (1921)', note: '블로토 게임의 출발점' },
      { title: 'Brian Roberson, “The Colonel Blotto game”, Economic Theory 29 (2006)', note: '연속 블로토 게임의 균형' },
    ],
  },
  en: {
    meta: {
      title: 'Before The Play – Nori War premieres — the physics of alkkagi, ttakji and paper planes, and team strategy',
      description: 'What to know before MBC’s The Play – Nori War premieres (6 January 2027, 9 p.m. KST): the confirmed details, the momentum of an alkkagi collision, air and torque in ttakji, the glide ratio of a paper plane, and who to send where in an eight-team contest, through the Colonel Blotto game.',
      keywords: ['The Play Nori War', '놀이전쟁', 'alkkagi physics', 'ttakji', 'paper plane glide ratio', 'Colonel Blotto'],
    },
    title: 'Before Nori War premieres: the physics of alkkagi, ttakji and paper planes, and team strategy',
    lead: 'When scientists compete at childhood games, the contest may start with an equation rather than a fingertip.',
    intro: [
      'MBC’s The Play – Nori War is a six-episode survival show in which scientists and engineers from academia, industry and research form eight teams and compete at childhood games. Reports gave paper-plane flying, alkkagi (flicking go stones off a board) and ttakji (flipping folded paper tiles) as examples, with Jang Dong-min, Gwedo, Yoo Byung-jae and caster Jeon Yong-jun commentating and physicists refereeing. The prologue airs Monday 21 December 2026 at 10:40 p.m. KST, the first episode Wednesday 6 January 2027 at 9 p.m.',
      'The actual rules are not public yet, so this article looks at **the games themselves**: what physics says about the three reported games, and what strategic problem a team format creates — in numbers.',
    ],
    summary: 'The confirmed details, plus alkkagi collisions, ttakji air and torque and paper-plane glide ratios in numbers, and team line-ups as a Colonel Blotto game.',
    sections: [
      {
        id: 'facts',
        title: 'What is confirmed before it airs',
        blocks: [
          { type: 'callout', tone: 'note', title: 'Unofficial column', text: 'An unofficial column by PUZZLTHINK based on news reports, with no connection to MBC, the producers or the cast. The physics is our explanation of the games themselves, not the show’s rules.' },
          { type: 'table', head: ['Item', 'Details'], rows: [
            ['Network', 'MBC, six episodes'],
            ['Prologue', 'Monday 21 December 2026, 10:40 p.m. KST'],
            ['Premiere', 'Wednesday 6 January 2027, 9 p.m. KST'],
            ['Players', 'Eight teams of scientists and engineers'],
            ['Games reported', 'Paper-plane flying, alkkagi, ttakji'],
            ['Commentary', 'Jang Dong-min, Gwedo, Yoo Byung-jae, caster Jeon Yong-jun'],
            ['Referees', 'Physicists including Kim Sang-wook and Kim Beom-jun rule on situations outside the rules'],
          ] },
          { type: 'p', text: 'Sources and an FAQ are on the [Nori War pre-broadcast page](/survival-games/the-play-nori-war).' },
        ],
      },
      {
        id: 'alkkagi',
        title: 'Alkkagi: hit head-on and your stone stops',
        blocks: [
          { type: 'p', text: 'In alkkagi you flick your stone to knock the opponent’s stones off the board. In physics terms it is **a collision of two equal masses**. Momentum is conserved, and how bouncy the impact is (the coefficient of restitution e) decides how the speed is shared.' },
          { type: 'table', head: ['Restitution e', 'Speed the striker keeps', 'Speed the target gets'], rows: [
            ['1 (perfectly elastic)', '0%', '100%'],
            ['0.9', '5%', '95%'],
            ['0.7', '15%', '85%'],
          ], caption: 'Equal masses, head-on: striker (1 − e)/2, target (1 + e)/2. Real go stones vary with material and board, so the values are illustrative.' },
          { type: 'p', text: 'Hit dead centre and **your stone all but stops while the target flies off** — which is why the ideal alkkagi shot, “keep mine, send theirs”, is possible at all. Hit off-centre and the two stones part at roughly **a right angle**, so you can choose the angle that sends the target off and the direction your own stone stays in at the same time.' },
          { type: 'h3', text: 'Why power control is hard' },
          { type: 'p', text: 'Because of friction, the distance a sliding stone travels before stopping grows with **the square of its speed** (distance = v² ÷ 2μg). Flick 10% harder and it goes 21% further; twice as hard and it goes four times as far. Stopping right at the board’s edge is hard because a small error in the hand roughly doubles in the distance. Real stones roll and spin away from this ideal, and learning that drift by hand is the skill.' },
        ],
      },
      {
        id: 'ttakji',
        title: 'Ttakji: air and edges beat brute force',
        blocks: [
          { type: 'p', text: 'To flip a ttakji you must lift one side of the opponent’s tile and turn it over. There are two main ways.' },
          { type: 'list', items: [
            '**Lift it with air.** When your tile slaps the floor hard, the air beneath it is squeezed out sideways. Strike right beside the edge of the other tile and that air rushes under it and lifts it.',
            '**Strike the edge.** Hit the other tile’s edge directly and the struck side is pressed down while the far side rises, creating a turning force (torque). If the rising side goes high enough, it flips.',
          ] },
          { type: 'p', text: 'Either way, **where and at what angle** matters as much as force. Heavy, flat tiles are hard to lift; a tile with a raised edge lets air under easily; the flatness and grip of the floor change things too. Putting physicists on the referee panel suggests that such borderline cases come up a lot.' },
          { type: 'h3', text: 'When behind, increase the variance' },
          { type: 'p', text: 'Games with erratic outcomes, like ttakji, carry a game-theory lesson: the team ahead should choose safe plays, and **the team behind should choose plays that rarely work but pay big when they do**. Suppose you need 10 points to draw level.' },
          { type: 'table', head: ['Choice', 'Outcome', 'Chance of 10 or more'], rows: [
            ['Safe play', 'Almost always about 7', 'Almost 0%'],
            ['Risky play', '12 half the time, 2 half the time', '50%'],
          ], caption: 'Both average 7, but for the trailing side what matters is not the average but the chance of clearing the target.' },
          { type: 'p', text: 'Equal averages, different best choices depending on the situation. In survival shows decided by rank, this holds in almost every event ([tournaments and rank](/game-theory/tournament-incentives)).' },
        ],
      },
      {
        id: 'plane',
        title: 'Paper planes: what is scored decides the design',
        blocks: [
          { type: 'p', text: 'A paper plane has no engine; it spends the height and speed of the throw gradually through its wings. The key number is the **glide ratio**, lift divided by drag. In still air, the distance it can glide from height h is roughly **h × glide ratio**.' },
          { type: 'table', head: ['Launch height', 'Glide ratio 4', 'Glide ratio 6', 'Glide ratio 8'], rows: [
            ['2 m', 'about 8 m', 'about 12 m', 'about 16 m'],
          ], caption: 'A simple calculation ignoring wind and throw speed. Record attempts throw hard and high so the plane climbs first, and go much further than this.' },
          { type: 'p', text: 'So the best plane depends on what is scored. For **distance**, a narrow, stiff wing that does not warp in a hard throw; for **time aloft**, a broad wing that sinks slowly; for **accuracy**, stability in a straight line. The scoring has not been reported; a team of scientists will change the design the moment it is.' },
        ],
      },
      {
        id: 'team',
        title: 'The real problem in an eight-team contest: who goes where',
        blocks: [
          { type: 'p', text: 'In a team format someone has to decide who plays which event. Sending your best player to the most important event sounds right, but the other side thinks the same. This **allocation problem** has the structure of the [Colonel Blotto game](/game-theory/colonel-blotto).' },
          { type: 'p', text: 'A simple example: two teams each split a strength of 6 over three events; whoever puts more into an event wins it, and winning two of three wins the match.' },
          { type: 'table', head: ['Our split', 'Their split', 'By event', 'Result'], rows: [
            ['(3, 3, 0)', '(2, 2, 2)', 'win · win · lose', '**we win**'],
            ['(4, 1, 1)', '(3, 3, 0)', 'win · lose · win', '**we win**'],
            ['(2, 2, 2)', '(4, 1, 1)', 'lose · win · win', '**we win**'],
          ], caption: 'An even split loses to stacking two events; stacking two loses to one big stack plus spread; and that loses to the even split.' },
          { type: 'p', text: 'It cycles like rock-paper-scissors, so **no split always wins**. The answer to such a game is not one line-up but mixing line-ups so the opponent cannot read you. On the show, events need different talents and people are not tidy numbers, but the structure — not knowing where the other side puts its aces — is the same. With many teams and many events, the line-up meeting may be a fiercer contest than the games.' },
        ],
      },
      {
        id: 'watch',
        title: 'What to look for in the first episode',
        blocks: [
          { type: 'list', ordered: true, items: [
            '**How each event is scored**: distance, time or accuracy? The scoring sets both design and strategy.',
            '**Line-ups**: do teams pick players per event, and do they see the others’ line-ups first or pick at the same time?',
            '**Elimination**: does the last team go, or is it accumulated points? Look for the moment a trailing team goes for the risky play.',
            '**The referees**: what counts as “outside the rules” shows how open the producers left them.',
            '**The commentary**: how Jang reads a scene from survival-show experience and Gwedo from science.',
          ] },
          { type: 'p', text: 'To warm up before it airs, try [Block Stack](/block-stack) for spatial sense, [Equation Traffic Light](/equation-signal) for narrowing hypotheses from feedback, and [Count the Rectangles](/nemo-count) for systematic counting. The games commentator Jang Dong-min played himself are in [Four games Jang Dong-min played](/game-theory/jang-dong-min-games-to-play).' },
        ],
      },
    ],
    refs: [
      { title: 'Ilgan Sports, The Play — science-and-technology survival show (15 Dec 2026, Korean)', url: 'https://isplus.com/article/view/isp202612150054' },
      { title: 'JoyNews24, Jang Dong-min and Gwedo commentate MBC’s The Play – Nori War (15 Dec 2026, Korean)', url: 'https://www.joynews24.com/view/2037343' },
      { title: 'Jaekyung Ilbo, scientists plan ttakji strategy — MBC’s Nori War (Dec 2026, Korean)', url: 'https://news.jkn.co.kr/post/1166581' },
      { title: 'Émile Borel, “La théorie du jeu et les équations intégrales à noyau symétrique”, Comptes rendus 173 (1921)', note: 'where the Blotto game begins' },
      { title: 'Brian Roberson, “The Colonel Blotto game”, Economic Theory 29 (2006)', note: 'equilibrium of the continuous Blotto game' },
    ],
  },
};

export default article;
