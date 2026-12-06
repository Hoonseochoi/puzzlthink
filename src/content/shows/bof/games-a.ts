// 베팅 온 팩트 rounds 1–4: 팩트전쟁, 프로파간다, 분기점게임, 뉴스경매.
import { bofGame } from './shared';

export const factWar = bofGame('fact-war', 'main', { ko: '1라운드', en: 'Round 1' }, { ko: '1화', en: 'Episode 1' }, ['hiddenWordLiar', 'indianPoker'], {
  meta: {
    title: '팩트전쟁 규칙 — 베팅 온 팩트 1라운드, 2인 팀의 진짜·가짜 뉴스 판정',
    description: '웨이브 「베팅 온 팩트」 1라운드 팩트전쟁의 규칙을 정리했어요. 두 명씩 격리된 팀, 뉴스 7개, 뉴스마다 10분 토론과 FACT·FAKE 버튼, 300코인에서 50코인씩 오르는 보상까지.',
    keywords: ['팩트전쟁', '베팅 온 팩트 팩트전쟁', '베팅 온 팩트 1라운드', '베팅 온 팩트 게임', '가짜뉴스 게임'],
  },
  title: '팩트전쟁 — 베팅 온 팩트 1라운드',
  name: '팩트전쟁',
  lead: '두 사람이 한 방에 갇혀 뉴스 일곱 개를 차례로 받아요. 10분 동안 의논한 뒤 FACT와 FAKE 중 하나를 눌러요.',
  summary: '2인 팀이 뉴스 7개의 진위를 하나씩 가리는 첫 라운드. 뒤로 갈수록 보상이 커져요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 8명, 두 명씩 4팀. 팀마다 다른 방에 격리돼요.',
      '**문제**: 뉴스 7개. 진짜 뉴스와 지어낸 뉴스가 섞여 있어요.',
      '**도구**: 팀마다 FACT 버튼과 FAKE 버튼.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '뉴스 공개', body: '모든 팀에 같은 뉴스가 하나 공개돼요.' },
      { title: '10분 토론', body: '팀원 둘이 10분 동안 진짜인지 가짜인지 의논해요.' },
      { title: '버튼', body: '진짜라고 보면 FACT, 가짜라고 보면 FAKE를 눌러요.' },
      { title: '보상', body: '맞힌 팀은 그 뉴스에 걸린 팩트코인을 받아요. 첫 뉴스는 300코인이고, 다음 뉴스로 갈 때마다 50코인씩 올라 마지막 일곱 번째 뉴스는 600코인이에요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '일곱 개를 모두 마친 뒤 **가장 많이 맞힌 팀**이 라운드 1위예요.',
      '받은 코인은 팀원 각자의 개인 코인이 돼요. 이 방송은 탈락 없이 마지막까지 쌓은 개인 코인으로 우승자를 정해요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '틀려도 코인이 깎이지는 않아요. 그 뉴스의 보상을 못 받을 뿐이에요.',
      '1위 팀의 두 사람은 다음 2라운드에서 4:4 팀을 꾸리는 리더가 돼요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '팩트전쟁은 순수한 판단 게임이에요. 다만 **뒤로 갈수록 판돈이 커진다**는 점이 계산을 바꿔요.' },
    { type: 'cards', items: [
      { title: '뒤 문제가 두 배 무거워요', body: '보상은 300, 350, … 600코인으로 모두 3,150코인이에요. 마지막 뉴스 하나가 첫 뉴스 두 개 값이라, 초반에 쉽게 정하고 후반 문제에 시간을 아끼는 쪽이 낫지는 않아요. 시간은 문제마다 똑같이 10분이니까요. 대신 후반 문제에서는 둘의 의견이 갈릴 때 더 오래 따져 볼 가치가 있어요.' },
      { title: '둘이 갈릴 때가 진짜 승부', body: '두 사람이 같은 답을 내면 토론은 확인에 그쳐요. 의견이 갈릴 때 누구의 근거가 더 구체적인지(숫자, 기관 이름, 날짜처럼 확인 가능한 부분이 있는지)를 따지는 습관이 정답률을 올려요.' },
      { title: '틀려도 잃지 않아요', body: '오답 벌점이 없으니 버튼을 안 누르는 선택은 의미가 없어요. 확신이 없어도 더 그럴듯한 쪽을 누르는 게 언제나 이득이에요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '팩트 오어 크랩 (Fact or Crap)', players: '2명 이상', alike: '짧은 문장을 보고 사실인지 지어낸 말인지 맞히는 파티 게임이에요.', differs: '팩트 오어 크랩은 일반 상식 문장이고, 팀 토론이나 점점 커지는 보상이 없어요.' },
    { name: '발더대시 (Balderdash)', players: '2–6명', alike: '그럴듯한 가짜 사이에서 진짜를 골라내는 게임이에요.', differs: '발더대시는 가짜 뜻풀이를 플레이어가 직접 지어내 서로 속여요.' },
  ],
}, {
  meta: {
    title: 'Fact War rules — Betting on Fact round 1, real or fake news in pairs',
    description: 'The rules of Fact War (팩트전쟁), round 1 of Wavve’s Betting on Fact: isolated pairs, seven news items, ten minutes of discussion each, FACT and FAKE buttons, and rewards rising from 300 coins by 50 per item.',
    keywords: ['Fact War', 'Betting on Fact', 'Betting on Fact round 1', 'fake news game'],
  },
  title: 'Fact War — Betting on Fact round 1',
  name: 'Fact War',
  lead: 'Pairs locked in separate rooms see seven news items in turn, talk for ten minutes, then press FACT or FAKE.',
  summary: 'The opening round: pairs judge seven news items one by one, each worth more than the last.',
  setup: [
    { type: 'list', items: [
      '**Players**: 8, in four isolated pairs.',
      '**Items**: seven news stories, some real and some invented.',
      '**Kit**: a FACT button and a FAKE button per pair.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'A story', body: 'The same news item is shown to every pair.' },
      { title: 'Ten minutes', body: 'The two partners discuss whether it is real.' },
      { title: 'Press', body: 'FACT if real, FAKE if invented.' },
      { title: 'Reward', body: 'Correct pairs earn the coins on that item: 300 for the first, 50 more for each following item, 600 for the seventh.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'After all seven, **the pair with the most correct answers** tops the round.',
      'Coins go to each partner individually; the show has no eliminations, and the most coins at the end wins.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'A wrong answer costs nothing beyond the missed reward.',
      'The two players of the top pair lead the 4-v-4 teams in round 2.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Fact War is pure judgement, but **the stakes climb** as it goes.' },
    { type: 'cards', items: [
      { title: 'Late items weigh double', body: 'Rewards run 300, 350 … 600, 3,150 in all, so the last item is worth two of the first. Every item gets the same ten minutes, so the gain lies in arguing longer over late items when partners disagree.' },
      { title: 'Disagreement is the real game', body: 'When both partners agree, discussion is a check. When they split, weighing whose reasons are more specific — numbers, named institutions, dates that could be checked — is what raises the hit rate.' },
      { title: 'No penalty, so always answer', body: 'With no cost for a miss, the more plausible side is always worth pressing even without conviction.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Fact or Crap', players: '2+', alike: 'Players judge short statements as true or made up.', differs: 'General trivia, with no team discussion or rising rewards.' },
    { name: 'Balderdash', players: '2–6', alike: 'Picking the real answer out of convincing fakes.', differs: 'The fakes are written by the players themselves to fool each other.' },
  ],
});

export const propaganda = bofGame('propaganda', 'main', { ko: '2라운드', en: 'Round 2' }, { ko: '2–3화', en: 'Episodes 2–3' }, ['hiddenWordLiar', 'hiddenWordPlus'], {
  meta: {
    title: '프로파간다: 여론을 잡아라! 규칙 — 베팅 온 팩트 2라운드, 4:4 연설 대결',
    description: '웨이브 「베팅 온 팩트」 2라운드 프로파간다의 규칙을 정리했어요. 리더 두 명의 팀 구성, 10개 중 3개 주제 고르기, 리더가 정하는 찬반, 1:1 연설 3분, 익명 네티즌 30명의 여론 조사와 투표, 대결마다 700코인.',
    keywords: ['프로파간다', '베팅 온 팩트 프로파간다', '여론을 잡아라', '베팅 온 팩트 2라운드', '연설 게임'],
  },
  title: '프로파간다: 여론을 잡아라! — 베팅 온 팩트 2라운드',
  name: '프로파간다: 여론을 잡아라!',
  lead: '두 팀이 같은 주제의 찬성과 반대를 하나씩 맡아 3분씩 연설해요. 심판은 얼굴을 모르는 네티즌 30명이에요.',
  summary: '4:4 팀이 세 주제를 두고 1:1 연설로 맞붙어, 익명 청중 30명의 표를 더 많이 가져오는 라운드.',
  setup: [
    { type: 'list', items: [
      '**인원**: 8명, 4:4 두 팀.',
      '**리더**: 1라운드 1위 팀의 두 사람이 각 팀의 리더가 되어 팀원을 골라요. 같은 사람을 원하면 둘이 협상해서 정해요.',
      '**청중**: 익명의 네티즌 30명. 연설을 듣고 여론 조사와 최종 투표를 해요.',
      '**주제 후보**: 찬반이 갈리는 사회 주제 10개.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '주제 고르기', body: '리더 두 사람만 따로 모여, 10개 중 **두 사람의 입장이 서로 갈리는 주제 3개**를 골라요.' },
      { title: '찬반 정하기', body: '주제마다 어느 팀이 찬성, 어느 팀이 반대인지는 리더가 정해요. 팀원은 자기 생각과 달라도 리더가 정한 입장을 따라야 해요.' },
      { title: '연설', body: '추첨으로 정한 선후공에 따라 양 팀에서 한 명씩 나와 3분 동안 연설해요. 한 사람의 연설이 끝날 때마다 네티즌 여론 조사 결과가 모두에게 공개돼요.' },
      { title: '투표', body: '한 주제의 연설이 모두 끝나면 네티즌 30명이 투표해요. 표를 더 많이 받은 팀이 그 대결을 이겨 팀원 모두 팩트코인 700개씩을 받아요.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['주제 3개가 각각 한 번의 대결이에요. **이긴 대결 수만큼** 700코인씩 받아요.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      '연설 준비 중 팀마다 한 명만 10분 동안 인터넷 검색을 할 수 있었어요.',
      '첫 주제 고르기에서 리더 둘의 입장이 대부분 같아 셋을 채우지 못하자, 가위바위보로 이긴 쪽이 주제와 입장을 고르는 방식으로 나머지를 정했어요.',
      '라운드가 끝난 뒤 "트롤 투표"가 열렸어요. 팀마다 가장 도움이 안 된 팀원을 하나씩 뽑았고, 뽑힌 사람은 700코인을 잃었어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '프로파간다는 **사실을 가리는 게임이 아니라 설득하는 게임**이에요. 이 방송에서 유일하게 진짜·가짜를 묻지 않는 메인 라운드예요.' },
    { type: 'cards', items: [
      { title: '주제와 입장을 고르는 순간이 절반', body: '청중 30명이 처음부터 한쪽으로 기운 주제라면, 연설을 잘해도 뒤집기 어려워요. 리더가 상대 팀에 불리한 쪽 입장을 맡기면 연설 전부터 이기고 들어가요.' },
      { title: '중간 여론 조사가 작전 지도', body: '연설마다 여론 조사가 공개되므로, 뒤에 나오는 연사는 지금 어느 쪽이 몇 표 앞서는지 알고 말할 수 있어요. 뒤처진 쪽은 공격적으로, 앞선 쪽은 실수 없이 지키는 쪽이 유리해요.' },
      { title: '16표면 충분해요', body: '30명 가운데 과반은 16명이에요. 모두를 설득할 필요 없이, 처음에 마음을 정하지 않은 사람들을 겨냥하는 연설이 효율적이에요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '스네이크 오일 (Snake Oil)', players: '3–10명', alike: '즉석에서 상품을 홍보하고 심판이 더 설득력 있는 쪽을 골라요.', differs: '심판이 한 명이고, 팀이나 찬반 입장이 없어요.' },
    { name: '퍼넴플로이드 (Funemployed)', players: '3–20명', alike: '주어진 조건으로 즉흥 연설을 해서 표를 얻어요.', differs: '면접 상황극이고, 코인이나 여론 조사가 없어요.' },
  ],
  note: '토론 주제 목록은 옮기지 않았어요.',
}, {
  meta: {
    title: 'Propaganda rules — Betting on Fact round 2, 4-v-4 speeches before 30 voters',
    description: 'The rules of Propaganda (프로파간다), round 2 of Wavve’s Betting on Fact: two leaders pick teams, three of ten topics, stances set by the leaders, three-minute one-on-one speeches, live polls of 30 anonymous viewers and 700 coins per bout.',
    keywords: ['Propaganda', 'Betting on Fact round 2', 'speech game', 'persuasion game'],
  },
  title: 'Propaganda — Betting on Fact round 2',
  name: 'Propaganda: Win the Crowd',
  lead: 'Two teams take opposite sides of a topic and speak for three minutes each, judged by thirty anonymous viewers.',
  summary: 'Two teams of four argue three topics in one-on-one speeches; the side that wins more of 30 anonymous votes takes the bout.',
  setup: [
    { type: 'list', items: [
      '**Players**: 8, in two teams of four.',
      '**Leaders**: the round-1 winning pair become the two leaders and pick teams, negotiating over players both want.',
      '**Audience**: 30 anonymous netizens who are polled and then vote.',
      '**Topics**: ten social questions that split opinion.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Choose topics', body: 'The two leaders, alone, choose **three of the ten on which they disagree**.' },
      { title: 'Set sides', body: 'Leaders decide which team argues for and which against; teammates must follow even against their own view.' },
      { title: 'Speeches', body: 'In a drawn order, one player from each team speaks for three minutes; after each speech the audience poll is shown to all.' },
      { title: 'Vote', body: 'After a topic’s speeches the 30 vote; the team with more votes wins the bout and 700 coins each.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['Each of the three topics is one bout: **700 coins per bout won**.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      'During preparation one player per team could search the internet for ten minutes.',
      'When the leaders agreed on most topics, the rest were settled by rock-paper-scissors: the winner chose a topic and a side.',
      'Afterwards a “troll vote” let each team name its least helpful member, who lost 700 coins.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Propaganda is **about persuading, not about facts** — the only main round that never asks whether something is true.' },
    { type: 'cards', items: [
      { title: 'Half of it is the draft', body: 'If the 30 already lean one way, good speaking rarely turns them. A leader who hands the other team the unpopular side wins before anyone speaks.' },
      { title: 'The live poll is a map', body: 'Because each speech is followed by a poll, later speakers know the margin. Trailing sides should attack; leading sides should avoid mistakes.' },
      { title: 'Sixteen is enough', body: 'A majority is 16 of 30, so speeches aimed at the undecided are worth more than ones aimed at everybody.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Snake Oil', players: '3–10', alike: 'Improvised pitches judged on persuasiveness.', differs: 'A single judge, with no teams or assigned sides.' },
    { name: 'Funemployed', players: '3–20', alike: 'Improvised speeches from given prompts win votes.', differs: 'A mock job interview, with no coins or polls.' },
  ],
  note: 'The list of debate topics is not reproduced.',
});

export const branchPoint = bofGame('branch-point', 'main', { ko: '3라운드', en: 'Round 3' }, { ko: '3화', en: 'Episode 3' }, ['hiddenWordLiar', 'choiceHoldem'], {
  meta: {
    title: '분기점게임 규칙 — 베팅 온 팩트 3라운드, 틀리면 끝나는 네 번의 갈림길',
    description: '웨이브 「베팅 온 팩트」 3라운드 분기점게임의 규칙을 정리했어요. 3인·3인·2인 팀, 뉴스 영상 3편, 영상마다 갈림길 4개, 5분 상의와 A·B 선택, 맞히면 500코인과 다음 갈림길, 틀리면 그 영상에서 즉시 탈락.',
    keywords: ['분기점게임', '베팅 온 팩트 분기점게임', '베팅 온 팩트 3라운드', '베팅 온 팩트 게임'],
  },
  title: '분기점게임 — 베팅 온 팩트 3라운드',
  name: '분기점게임',
  lead: '뉴스 영상이 멈출 때마다 이야기의 결말을 A와 B 중에서 골라요. 맞히면 계속 가고, 틀리면 그 영상은 거기서 끝이에요.',
  summary: '뉴스 영상의 갈림길 네 곳에서 실제로 일어난 쪽을 고르는 팀전. 한 번 틀리면 그 영상에서 빠져요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 8명. 2라운드 팀을 바탕으로 한 3인 팀 둘과, 트롤 투표로 뽑힌 두 사람의 2인 팀 하나.',
      '**문제**: 뉴스 영상 3편. 영상마다 진위를 가르는 갈림길이 4개 있어요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '영상 시청', body: '뉴스 영상을 보다가 갈림길에 이르면 영상이 멈추고 두 가지 결말(A·B)이 제시돼요. 예를 들어 "법원은 이 일을 인정했을까, 아닐까" 같은 물음이에요.' },
      { title: '5분 상의', body: '팀원끼리 5분 동안 의논하고 실제로 일어난 쪽이라고 생각하는 버튼을 눌러요.' },
      { title: '맞히면 계속', body: '정답이면 팀원 각자 팩트코인 500개를 받고 같은 영상의 다음 갈림길로 가요.' },
      { title: '틀리면 끝', body: '오답이면 그 영상에서 바로 탈락해 남은 갈림길에는 참여하지 못해요. 다음 영상에서는 다시 처음부터 참여해요.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['영상 3편, 갈림길 12개를 거치며 **맞힌 갈림길 하나당 500코인**을 모아요. 한 영상을 끝까지 맞히면 2,000코인이에요.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      '틀려도 코인이 깎이지는 않아요. 그 영상에서 더 벌 기회를 잃을 뿐이에요.',
      '중간에 멈추고 코인을 챙기는 선택은 없어요. 살아 있는 한 다음 갈림길에 답해야 해요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '분기점게임의 핵심은 **연쇄**예요. 뒤 갈림길의 500코인은 앞 갈림길을 모두 맞혀야만 받을 수 있어요.' },
    { type: 'cards', items: [
      { title: '첫 갈림길이 가장 비싸요', body: '한 갈림길을 맞힐 확률을 p라고 하면 한 영상의 기댓값은 500 × (p + p² + p³ + p⁴)예요. 첫 갈림길을 틀리면 이 네 항이 모두 사라지므로, 상의 시간 5분은 첫 갈림길에 가장 신중히 써야 해요.' },
      { title: '이야기는 이어져 있어요', body: '같은 영상의 갈림길은 한 사건의 다음 장면이라, 앞의 정답이 뒤의 힌트가 돼요. 앞에서 "인정됐다"가 정답이었다면, 비슷한 조건의 다음 질문에서는 무엇이 달라졌는지에 집중하는 게 좋아요.' },
      { title: '팀 인원이 달라요', body: '2인 팀은 의견이 갈리면 동률이 되기 쉬워요. 3인 팀은 다수결로 빨리 정할 수 있지만, 한 사람이 강하게 밀면 나머지가 따라가기도 쉬워요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '팩트 오어 크랩 (Fact or Crap)', players: '2명 이상', alike: '두 가지 중 사실인 쪽을 고르는 판단 게임이에요.', differs: '문제가 하나씩 떨어져 있고, 틀려도 다음 문제에 그대로 참여해요.' },
    { name: '타임라인 (Timeline)', players: '2–8명', alike: '앞에서 맞힌 정보가 다음 판단의 기준이 돼요.', differs: '사건의 연도를 순서대로 놓는 게임이고, 진짜·가짜를 묻지 않아요.' },
  ],
  note: '갈림길로 나온 뉴스 내용은 옮기지 않았어요.',
}, {
  meta: {
    title: 'Branch Point rules — Betting on Fact round 3, four forks and out on a miss',
    description: 'The rules of the Branch Point Game (분기점게임), round 3 of Wavve’s Betting on Fact: teams of 3, 3 and 2, three news videos with four forks each, five minutes to pick A or B, 500 coins and the next fork for a hit, out of that video on a miss.',
    keywords: ['Branch Point Game', 'Betting on Fact round 3', 'Betting on Fact games'],
  },
  title: 'Branch Point — Betting on Fact round 3',
  name: 'Branch Point Game',
  lead: 'Each time a news video stops, choose which of two outcomes really happened. Right, and you go on; wrong, and that video is over for you.',
  summary: 'Teams pick the real outcome at four forks of each news video; one miss ends that video for them.',
  setup: [
    { type: 'list', items: [
      '**Players**: 8 — two teams of three from round 2, and a pair made of the two players named in the troll vote.',
      '**Items**: three news videos, each with four forks.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Watch', body: 'At a fork the video stops and two outcomes (A, B) are offered — for example, whether a court accepted a claim.' },
      { title: 'Five minutes', body: 'The team discusses, then presses the outcome it thinks really happened.' },
      { title: 'Hit', body: '500 coins to each member and on to the next fork of the same video.' },
      { title: 'Miss', body: 'Out of that video at once; the team rejoins from the start of the next video.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['Over three videos and twelve forks, **500 coins per fork answered correctly**; a clean video is worth 2,000.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      'A miss loses no coins, only the chance to earn more on that video.',
      'There is no option to stop and bank: a team still in must answer the next fork.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'The key is the **chain**: later forks pay only if every earlier one was right.' },
    { type: 'cards', items: [
      { title: 'The first fork is the costliest', body: 'With a hit chance p per fork, a video is worth 500 × (p + p² + p³ + p⁴). Missing the first fork wipes all four terms, so the five minutes matter most there.' },
      { title: 'The story is connected', body: 'Forks of one video are scenes of one case, so earlier answers inform later ones. If an earlier claim was accepted, ask what changed in the next one.' },
      { title: 'Team size matters', body: 'A pair can deadlock; a trio settles by majority but can also fall in behind one forceful voice.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Fact or Crap', players: '2+', alike: 'Choosing the true one of two options.', differs: 'Questions are independent, and a miss does not knock you out of the next.' },
    { name: 'Timeline', players: '2–8', alike: 'What you got right earlier anchors the next judgement.', differs: 'Players order events by year; nothing is real or fake.' },
  ],
  note: 'The news cases used at the forks are not reproduced.',
});

export const newsAuction = bofGame('news-auction', 'main', { ko: '4라운드', en: 'Round 4' }, { ko: '4화', en: 'Episode 4' }, ['timeAuction', 'indianPoker'], {
  meta: {
    title: '뉴스경매 규칙 — 베팅 온 팩트 4라운드, 진짜 뉴스는 두 배, 가짜는 몰수',
    description: '웨이브 「베팅 온 팩트」 4라운드 뉴스경매의 규칙을 정리했어요. 2인 팀, 뉴스 7개를 공개 입찰로 사기, 최소 100코인, 진짜면 낙찰가의 2배, 가짜면 전액 소멸, 진위는 끝나고 공개. 기댓값 계산과 승자의 저주까지.',
    keywords: ['뉴스경매', '베팅 온 팩트 뉴스경매', '베팅 온 팩트 4라운드', '경매 게임', '베팅 온 팩트 게임'],
  },
  title: '뉴스경매 — 베팅 온 팩트 4라운드',
  name: '뉴스경매',
  lead: '뉴스 일곱 개가 하나씩 경매에 나와요. 진짜 뉴스를 사면 낸 코인의 두 배가 돌아오고, 가짜를 사면 낸 코인이 사라져요.',
  summary: '2인 팀이 모은 코인으로 뉴스를 공개 경매로 사는 라운드. 진짜면 두 배, 가짜면 몰수.',
  setup: [
    { type: 'list', items: [
      '**인원**: 8명, 두 명씩 4팀.',
      '**경매 자금**: 지금까지 모은 개인 팩트코인. 팀의 자금은 두 사람 코인의 합이에요.',
      '**물건**: 뉴스 7개. 몇 개가 진짜인지는 알려 주지 않아요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '뉴스 공개', body: '경매사가 뉴스를 하나 소개하면 공개 입찰이 시작돼요.' },
      { title: '입찰', body: '최소 입찰가는 100코인이에요. 팀이 가진 코인보다 많이 부를 수는 없어요. 가장 높게 부른 팀이 낙찰받아요.' },
      { title: '지불', body: '낙찰가는 두 팀원이 상의해서 나눠 내요.' },
      { title: '정산', body: '일곱 개의 경매가 모두 끝난 뒤 진위가 공개돼요. 진짜 뉴스를 산 팀은 낙찰가의 2배를 돌려받고, 가짜 뉴스를 산 팀은 낸 코인을 모두 잃어요.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['정해진 승자는 없어요. **정산 뒤 개인 코인이 얼마나 늘었는지**가 이 라운드의 결과예요.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      '진위와 배당은 경매가 다 끝난 뒤 한꺼번에 공개돼, 앞의 경매 결과를 보고 다음 입찰을 고칠 수 없어요.',
      '라운드 전 숙소에 숨겨진 "황금열쇠" 카드를 찾은 사람은 4라운드 팀 구성에서 한 번 팀원을 맞바꿀 수 있었어요.',
      '아무도 입찰하지 않은 뉴스가 어떻게 처리되는지는 자료에 나와 있지 않아요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '뉴스경매는 **확률 판단을 가격으로 바꾸는 게임**이에요.' },
    { type: 'cards', items: [
      { title: '기댓값: 반반이면 본전', body: '낙찰가 b로 진짜일 확률이 p인 뉴스를 사면, 진짜일 때 +b(두 배를 돌려받으니 순이익 b), 가짜일 때 −b예요. 기댓값은 b × (2p − 1). 진짜일 확률이 50%를 넘는다고 믿을 때만 사는 의미가 있고, 그 믿음이 강할수록 더 높이 불러도 돼요.' },
      { title: '승자의 저주', body: '가장 높게 부른 팀은 대개 그 뉴스를 가장 낙관한 팀이에요. 다른 팀들이 다 멈췄다는 건 "다른 사람들은 그만큼 확신하지 않는다"는 정보이기도 해요. 혼자 끝까지 올라갈 때는 한 번 의심해 볼 만해요.' },
      { title: '돈이 많은 팀이 유리하지만', body: '자금이 큰 팀은 원하는 뉴스를 거의 다 가져갈 수 있어요. 그러나 가짜를 비싸게 사면 크게 잃어요. 자금이 적은 팀은 경쟁이 붙지 않는 뉴스를 싸게 사는 쪽이 현실적이에요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '모던 아트 (Modern Art)', players: '3–5명', alike: '여러 방식의 경매로 물건을 사고, 나중에 정해지는 가치로 이익이 갈려요.', differs: '모던 아트의 가치는 플레이어들의 구매가 만들고, 진짜·가짜 판정이 없어요.' },
    { name: '위츠 앤 웨이저스 (Wits & Wagers)', players: '3–7명', alike: '자기 판단에 칩을 걸고, 맞으면 배당을 받아요.', differs: '숫자 퀴즈의 답에 거는 게임이고, 경매로 값을 올리지 않아요.' },
  ],
  note: '경매에 나온 뉴스 내용은 옮기지 않았어요.',
}, {
  meta: {
    title: 'News Auction rules — Betting on Fact round 4, real news pays double',
    description: 'The rules of News Auction (뉴스경매), round 4 of Wavve’s Betting on Fact: pairs bid open-outcry for seven news items, minimum 100 coins; a real item returns twice the price, a fake one loses it, revealed only at the end. With the expected value and the winner’s curse.',
    keywords: ['News Auction', 'Betting on Fact round 4', 'auction game'],
  },
  title: 'News Auction — Betting on Fact round 4',
  name: 'News Auction',
  lead: 'Seven news items go under the hammer. Buy a real one and get twice your price back; buy a fake and the coins are gone.',
  summary: 'Pairs spend their coins on news items in open auction: real pays double, fake is forfeit.',
  setup: [
    { type: 'list', items: [
      '**Players**: 8, in four pairs.',
      '**Money**: the coins each player has earned; a pair’s budget is the sum of both.',
      '**Lots**: seven news items; how many are real is not disclosed.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'A lot', body: 'An auctioneer presents one item and open bidding begins.' },
      { title: 'Bids', body: 'Minimum 100 coins, never more than the pair holds; the highest bid wins.' },
      { title: 'Pay', body: 'The partners agree how to split the price.' },
      { title: 'Settle', body: 'After all seven lots the truth is revealed: real items return twice the price; fake items lose it all.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['No set winner: the outcome is **how each player’s coins change after settlement**.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      'All results come at the end, so earlier lots give no feedback for later bids.',
      'Before the round, a hidden “golden key” card let its finder make one swap of teammates for this round.',
      'What happens to a lot nobody bids on is not stated in the sources.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'News Auction **turns a probability into a price**.' },
    { type: 'cards', items: [
      { title: 'Expected value: even at 50%', body: 'Buying at price b an item that is real with probability p yields +b if real (double back) and −b if fake: b × (2p − 1). Buy only when you think it is more likely real than not; the more sure, the higher you can go.' },
      { title: 'The winner’s curse', body: 'The top bidder is usually the most optimistic one. When everyone else stops, that is information too — worth a second thought before going higher alone.' },
      { title: 'Deep pockets, deep losses', body: 'A rich pair can take almost any lot it wants, but overpaying for a fake hurts badly. Poorer pairs do best picking up uncontested items cheaply.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Modern Art', players: '3–5', alike: 'Auctions of lots whose value is settled later.', differs: 'Values come from players’ purchases, not from a true/false reveal.' },
    { name: 'Wits & Wagers', players: '3–7', alike: 'Staking chips on a judgement for a payout.', differs: 'Bets on numeric trivia answers, with no rising auction.' },
  ],
  note: 'The news items sold are not reproduced.',
});
