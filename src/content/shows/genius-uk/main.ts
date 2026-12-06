// Genius Game (UK), the main matches written for this version: Gold Heist (1), Code Breakers (3), Lights Off (4),
// Safari Race (5) and Media Moguls (7). Zombie Game (2) and Diamond Dilemma (6) reuse Korean games: see remade.ts.
import { ukGame } from './shared';

export const goldHeist = ukGame({ slug: 'gold-heist', kind: 'main', ep: 1, related: ['goldSilverBronze', 'timeAuction', 'blackWhite'], check: 'one' }, {
  meta: {
    title: '골드 하이스트 규칙 — 영국판 더 지니어스(Genius Game) 1회전 메인 매치',
    description: 'ITV 「Genius Game」(영국판 더 지니어스) 1회전 메인 매치 골드 하이스트(Gold Heist)의 규칙을 정리했어요. 1점·3점·10점 물건이 든 금고 세 개, 정원을 넘기면 모두 실패, 한 번뿐인 신고, 감옥, 4라운드 합산과 가넷 보상까지. 원작 풍요와 기근과의 차이도 함께.',
    keywords: ['골드 하이스트', 'Gold Heist', '영국판 더 지니어스', 'Genius Game', '지니어스 게임 영국', '더 지니어스 리메이크'],
  },
  title: '골드 하이스트 — 영국판 더 지니어스 1회전 메인 매치',
  name: '골드 하이스트 (Gold Heist)',
  lead: '금고는 세 개, 물건은 아홉 개. 한 금고에 물건 수보다 많은 사람이 몰리면 그 금고를 고른 사람은 모두 빈손이에요. 여기에 남의 선택을 맞혀 감옥에 보내는 신고가 더해져요.',
  summary: '정원이 정해진 금고 세 곳 중 하나를 몰래 고르는 11인 눈치 게임. 한 번뿐인 신고로 남의 도둑질을 막을 수 있어요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 11명 전원.',
      '**금고 A**: 1점짜리 돈자루 5개. 방송에서는 개당 100만 파운드로 불렀어요.',
      '**금고 B**: 3점짜리 금괴 3개.',
      '**금고 C**: 10점짜리 왕관 1개.',
      '**라운드**: 모두 4라운드. 라운드마다 금고는 다시 가득 채워져요.',
      '**신고권**: 각자 게임 전체에서 한 번.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '협상 (10분)', body: '라운드마다 10분 동안 자유롭게 이야기하고 약속을 맺어요.' },
      { title: '선택', body: '한 명씩 딜러룸에 들어가 금고 A·B·C 중 하나를 고르거나, 이번 라운드를 쉬어요(패스).' },
      { title: '신고 (선택)', body: '딜러룸에서 신고권을 쓸 수도 있어요. 다른 플레이어 한 명이 어느 금고를 고를지 예측해 적어요.' },
      { title: '도둑질 판정', body: '한 금고를 고른 사람 수가 그 금고의 물건 수 이하면, 고른 사람 모두 물건 하나씩을 가져가요. 물건 수보다 많으면 그 금고를 고른 사람 모두 실패해요.' },
      { title: '감옥', body: '실패한 사람은 감옥에 가서 다음 라운드에는 딜러룸에 들어갈 수 없어요. 누가 감옥에 갔는지는 공개되지만, 왜 실패했는지는 알려 주지 않아요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '4라운드 합계 점수가 **가장 높은 사람**이 우승해 생명의 징표와 가넷 1개를 받아요. 단독 우승이면 징표가 하나 더 있어 다른 사람에게 줄 수 있어요.',
      '점수가 **가장 낮은 사람**이 탈락 후보가 되어 데스매치에 나가요.',
      '우승과 별개로 15점 이상이면 가넷 1개, 20점 이상이면 가넷 2개를 받아요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '**신고 적중**: 신고당한 사람이 정말 그 금고를 골랐다면, 그 사람은 무조건 실패하고 그 금고의 인원 수에서도 빠져요. 다른 사람들의 성공 여부는 신고당한 사람을 뺀 인원으로 따져요.',
      '라운드가 끝나면 금고마다 물건이 몇 개 나갔는지는 보이지만, 누가 무엇을 가져갔는지와 각자의 누적 점수는 공개되지 않아요.',
      '신고가 빗나갔을 때의 벌칙은 정리에 없어요. 빗나가도 신고권 하나를 쓴 것으로 끝나는 것으로 보여요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '골드 하이스트의 뼈대는 원작 시즌1의 「풍요와 기근」과 같아요. 한 구역에 정원보다 많이 몰리면 모두 잃는다는 딜레마죠. 영국판은 여기에 **신고와 감옥**을 붙여, 누가 어디로 갈지 아는 것 자체가 무기가 되게 바꿨어요.' },
    { type: 'cards', items: [
      { title: '아홉 개의 자리, 열한 명', body: '한 라운드에 물건은 모두 9개(5+3+1)라, 11명이 다 성공할 수는 없어요. 적어도 두 명은 쉬거나 실패해야 해요. 그래서 다수 연합이 "누구를 빼고 나눌지"를 정하는 순간 게임의 큰 틀이 결정돼요.' },
      { title: '세 장의 신고로 한 명 묶기', body: '선택지는 A·B·C·패스 네 가지라, 세 사람이 한 명을 두고 A·B·C를 하나씩 신고하면 그 사람은 패스하지 않는 한 반드시 감옥에 가요. 감옥은 다음 라운드까지 막으니 한 번 묶으면 두 라운드를 빼앗는 셈이에요. 신고권이 한 사람에 한 번뿐이라 이 공격은 다수 연합만 쓸 수 있어요.' },
      { title: '왕관 한 개의 무게', body: '10점짜리 왕관은 라운드마다 한 명만 가질 수 있어요. 돈자루만 네 번 모아도 4점이니, 왕관을 한 번이라도 가져가지 못하면 15점 보너스는 어려워요. 그래서 C 금고는 연합 안에서 돌아가며 맡기로 약속하기 쉽고, 그 약속을 누가 깨느냐가 가장 큰 변수가 돼요.' },
    ], columns: 1 },
    { type: 'p', text: '원작의 「풍요와 기근」에서는 모두가 같은 양을 나눠 가지는 평화로운 해법이 가능했지만, 골드 하이스트는 가넷 보너스가 왕관에 묶여 있어 모두가 만족하는 분배가 없어요. 결국 **최하위만 피하면 되는 다수**와 **판을 뒤집어야 하는 소수**의 싸움이 되고, 소수 쪽은 패스로 신고를 피하며 정보 싸움에 기대야 해요.' },
  ],
  similar: [
    { name: '쿠 (Coup)', players: '2–6명', alike: '남이 무엇을 할지 맞혀 "도전"하면 그 행동을 막고 벌을 줄 수 있어요.', differs: '쿠는 직업 카드로 블러핑하고, 영향력 카드를 잃으면 탈락해요.' },
    { name: '포 세일 (For Sale)', players: '3–6명', alike: '한정된 몫을 여러 사람이 동시에 노릴 때 누가 물러날지 눈치를 보는 구조가 같아요.', differs: '포 세일은 공개 경매로 순서대로 값을 올리고, 몰래 고르거나 신고하는 요소가 없어요.' },
  ],
}, {
  meta: {
    title: 'Gold Heist rules — Genius Game (ITV) round 1 main match',
    description: 'The rules of Gold Heist, the first main match of ITV’s Genius Game (the British The Genius): three vaults worth 1, 3 and 10 points, everyone fails when a vault is oversubscribed, one tip-off per player, jail, four rounds and the garnet bonuses — and how it reworks the original Feast and Famine.',
    keywords: ['Gold Heist', 'Genius Game', 'Genius Game ITV', 'David Tennant Genius Game', 'The Genius UK'],
  },
  title: 'Gold Heist — Genius Game round 1 main match',
  name: 'Gold Heist',
  lead: 'Three vaults, nine items. If more players pick a vault than it has items, everyone who picked it leaves empty-handed — and anyone can spend a one-off tip-off to send a rival to jail.',
  summary: 'An eleven-player guessing game over three vaults with fixed capacity, plus a one-time tip-off that can stop someone else’s theft.',
  setup: [
    { type: 'list', items: [
      '**Players**: all eleven.',
      '**Vault A**: five bags of money worth 1 point each (called £1 million on air).',
      '**Vault B**: three gold bars worth 3 points each.',
      '**Vault C**: one crown worth 10 points.',
      '**Rounds**: four; the vaults are refilled every round.',
      '**Tip-off**: one per player for the whole game.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Negotiation (10 minutes)', body: 'Each round opens with ten minutes of free talk.' },
      { title: 'Choice', body: 'One at a time, players enter the dealer room and pick vault A, B or C, or sit the round out (pass).' },
      { title: 'Tip-off (optional)', body: 'In the dealer room a player may use their tip-off: name another player and the vault they think that player will pick.' },
      { title: 'Theft', body: 'If no more players pick a vault than it holds items, each of them takes one item. If more pick it, all of them fail.' },
      { title: 'Jail', body: 'Players who fail go to jail and cannot enter the dealer room next round. Who is in jail is announced; why is not.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'The **highest total** after four rounds wins a token of life and one garnet; a sole winner gets a second token to give away.',
      'The **lowest total** becomes the elimination candidate and goes to the death match.',
      'Separately, 15 points or more earns one garnet and 20 or more earns two.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '**A correct tip-off**: the named player fails whatever happens and is not counted towards that vault’s headcount, so the others are judged without them.',
      'After each round the vaults show what was taken, but not who took what, and running totals stay hidden.',
      'The written rules give no penalty for a wrong tip-off; it appears simply to be used up.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'The skeleton is season one’s Feast and Famine: crowd a zone beyond its capacity and everyone there loses. The British version adds **tip-offs and jail**, so knowing where someone is going becomes a weapon in itself.' },
    { type: 'cards', items: [
      { title: 'Nine places, eleven players', body: 'There are nine items a round (5 + 3 + 1), so at least two players must pass or fail every time. The moment a majority agrees who gets left out, most of the game is settled.' },
      { title: 'Three tip-offs pin one player', body: 'With only A, B, C or pass to choose from, three allies who each tip a different vault for the same target guarantee that target goes to jail unless they pass — and jail costs the following round too. Since everyone has a single tip-off, only a large alliance can afford this.' },
      { title: 'The weight of one crown', body: 'Only one player a round can take the 10-point crown, and four bags of money make just 4 points, so the 15-point bonus is hard to reach without it. Alliances tend to rotate vault C — and whoever breaks that rotation is the game’s biggest swing.' },
    ], columns: 1 },
    { type: 'p', text: 'In Feast and Famine an even split was possible; here the garnet bonuses hang on the crown, so no split satisfies everyone. It becomes a fight between **a majority that only needs to avoid last place** and **a minority that must break the table**, which can dodge tip-offs only by passing and reading the room.' },
  ],
  similar: [
    { name: 'Coup', players: '2–6', alike: 'Calling out what another player is doing can stop the action and punish them.', differs: 'Coup is about bluffing roles; you lose influence cards rather than points.' },
    { name: 'For Sale', players: '3–6', alike: 'Several players want a limited share at once, and the question is who backs off.', differs: 'For Sale is an open auction in turn order; there are no secret picks or tip-offs.' },
  ],
});

export const codeBreakers = ukGame({ slug: 'code-breakers', kind: 'main', ep: 3, related: ['hiddenWord', 'hiddenWordLiar', 'missingStudy'], check: 'one' }, {
  meta: {
    title: '코드 브레이커스 규칙 — 영국판 더 지니어스(Genius Game) 3회전 메인 매치',
    description: 'ITV 「Genius Game」 3회전 메인 매치 코드 브레이커스(Code Breakers)의 규칙을 정리했어요. 알파벳 10자리 비밀번호, 혼자 보는 단서와 가넷으로 사는 추가 단서, 모든 걸 아는 첩보 요원, 세 칸씩 찍는 1–3라운드와 열 칸을 다 쓰는 4라운드, 위치까지 맞으면 2점·글자만 맞으면 1점까지.',
    keywords: ['코드 브레이커스', 'Code Breakers', '영국판 더 지니어스', 'Genius Game', '지니어스 게임 영국'],
  },
  title: '코드 브레이커스 — 영국판 더 지니어스 3회전 메인 매치',
  name: '코드 브레이커스 (Code Breakers)',
  lead: '알파벳 열 자리 비밀번호를 단서를 모아 맞혀요. 그런데 한 명은 답과 단서를 모두 아는 첩보 요원이고, 그 사람의 목표는 아무도 맞히지 못하게 하는 거예요.',
  summary: '흩어진 단서로 10자리 비밀번호를 맞히는 협력 추리 게임. 모든 걸 아는 첩보 요원 한 명이 몰래 방해해요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 생존자 전원(9명).',
      '**비밀번호**: 알파벳 10자리. 같은 글자가 여러 번 들어갈 수 있어요.',
      '**기본 단서**: 추첨으로 정한 순서대로 딜러룸에 들어가, 혼자서 단서 하나를 확인해요.',
      '**추가 단서**: 게임 중 가넷 1개를 내면 단서 하나를 더 볼 수 있어요. 한 사람이 최대 3개까지 살 수 있어요.',
      '**첩보 요원**: 한 명이 비밀리에 첩보 요원이 되어, 정답과 모든 단서를 처음부터 알아요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '대화 (20분)', body: '라운드마다 20분 동안 자유롭게 단서를 나누고(혹은 숨기고) 추리해요.' },
      { title: '1–3라운드 제출', body: '차례로 딜러룸에 들어가, 10칸 중 원하는 3칸에 알파벳을 적어 내요. 같은 글자를 여러 칸에 써도 돼요.' },
      { title: '점수', body: '비밀번호에 있는 글자를 정확한 자리에 적었으면 그 칸은 2점, 비밀번호에 있는 글자지만 자리가 틀렸으면 1점이에요.' },
      { title: '4라운드 제출', body: '마지막 라운드에는 10칸을 모두 채워 내요. 점수 계산은 같아서, 전부 맞히면 그 라운드에만 20점이에요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**4라운드에서 누군가 비밀번호를 맞히면**: 총점이 가장 높은 플레이어가 우승하고, 첩보 요원이 탈락 후보가 돼요.',
      '**아무도 맞히지 못하면**: 첩보 요원이 우승하고, 총점이 가장 낮은 플레이어가 탈락 후보가 돼요.',
      '우승자는 가넷 3개와 생명의 징표를 받아요. 단독 우승이면 징표가 하나 더 있어요.',
      '총점 20점을 넘긴 사람이 세 명 이하라면, 그 사람들은 각각 가넷 1개를 더 받아요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '첩보 요원이 누구인지는 끝까지 공개되지 않아요. 첩보 요원도 다른 사람처럼 단서를 "가진 척" 대화에 참여해요.',
      '1–3라운드 제출 뒤 각자에게 점수가 어떻게 알려지는지는 정리에 자세히 적혀 있지 않아요. 이 페이지는 점수 규칙만 다뤘어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '코드 브레이커스는 **모두가 협력해야 풀리는 퍼즐 안에 배신자 한 명을 넣은 게임**이에요. 단서가 사람마다 흩어져 있어 혼자서는 답을 낼 수 없고, 단서를 모으려면 남의 말을 믿어야 해요. 그 "믿음"이 바로 첩보 요원이 노리는 틈이에요.' },
    { type: 'cards', items: [
      { title: '세 칸 제출은 실험이에요', body: '1–3라운드에는 세 칸만 적어 내요. 점수가 위치와 글자를 구분해 주니, 이 제출은 마스터마인드처럼 가설을 시험하는 도구가 돼요. 이미 확신하는 칸에 점수를 챙길지, 모르는 칸을 시험해 정보를 얻을지가 매 라운드의 선택이에요.' },
      { title: '첩보 요원은 틀린 단서를 말해요', body: '첩보 요원은 진짜 단서를 모두 알아서, 그럴듯하지만 살짝 틀린 단서를 섞어 말하기 쉬워요. 그래서 서로 다른 사람에게서 같은 단서가 확인될 때만 믿는 "교차 확인"이 가장 강한 방어예요. 가넷으로 산 추가 단서는 이 교차 확인에 쓸 수 있는 몇 안 되는 확실한 정보예요.' },
      { title: '우승과 공동 목표가 엇갈려요', body: '누군가 답을 맞혀야 첩보 요원을 이기지만, 우승은 총점이 가장 높은 한 사람이 가져가요. 내가 알아낸 칸을 모두에게 알려 주면 남의 점수도 오르니, 협력과 독점 사이에서 줄타기가 생겨요. 20점 보너스가 "세 명 이하"일 때만 나오는 것도 정답의 확산을 막는 장치예요.' },
    ], columns: 1 },
    { type: 'p', text: '정해진 필승법은 없지만, 일반 플레이어에게는 **정답을 한 사람에게라도 확실히 전하는 것**이 첫째예요. 4라운드에 아무도 못 맞히면 최하위가 탈락 후보가 되니, 점수가 낮은 사람일수록 정답을 퍼뜨리는 쪽에 서야 해요.' },
  ],
  similar: [
    { name: '마스터마인드 (Mastermind)', players: '2명', alike: '숨겨진 코드를 추측하고, "위치까지 맞음"과 "색만 맞음"을 구분한 답을 받아 좁혀 가요.', differs: '마스터마인드는 1:1이고 거짓말하는 사람이 없어요.' },
    { name: '레지스탕스 (The Resistance)', players: '5–10명', alike: '다수가 함께 목표를 이루려 하고, 숨은 소수가 그 사이에서 방해해요.', differs: '레지스탕스는 임무 성공·실패 투표로 진행되고, 추리할 퍼즐 자체는 없어요.' },
  ],
}, {
  meta: {
    title: 'Code Breakers rules — Genius Game (ITV) round 3 main match',
    description: 'The rules of Code Breakers, round 3 main match of ITV’s Genius Game: a ten-letter password, private clues and extra clues bought with garnets, a secret agent who knows everything, three letters a round then all ten in round 4, and 2 points for the right letter in the right place, 1 for the right letter elsewhere.',
    keywords: ['Code Breakers', 'Genius Game', 'Genius Game ITV', 'The Genius UK'],
  },
  title: 'Code Breakers — Genius Game round 3 main match',
  name: 'Code Breakers',
  lead: 'Crack a ten-letter password by pooling clues. One player is a secret agent who knows the answer and every clue — and wants nobody to get it.',
  summary: 'A cooperative deduction puzzle over a ten-letter password, with one all-knowing secret agent working against the group.',
  setup: [
    { type: 'list', items: [
      '**Players**: all nine survivors.',
      '**Password**: ten letters; letters may repeat.',
      '**Starting clue**: in a drawn order, each player sees one clue alone in the dealer room.',
      '**Extra clues**: one garnet buys another clue during the game, up to three per player.',
      '**Secret agent**: one player is secretly the agent and knows the password and every clue from the start.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Talk (20 minutes)', body: 'Each round opens with twenty minutes to share — or withhold — clues.' },
      { title: 'Rounds 1–3', body: 'In turn, each player enters the dealer room and writes letters in any three of the ten slots. The same letter may be used more than once.' },
      { title: 'Scoring', body: 'A letter that is in the password and in the right slot scores 2; a letter that is in the password but in the wrong slot scores 1.' },
      { title: 'Round 4', body: 'Everyone fills all ten slots. Scoring is the same, so a perfect answer is worth 20 in that round alone.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**If anyone cracks the password in round 4**, the highest total wins and the agent becomes the elimination candidate.',
      '**If nobody does**, the agent wins and the lowest total becomes the candidate.',
      'The winner takes three garnets and a token of life, plus a second token if they win alone.',
      'If no more than three players pass 20 points, each of them earns one more garnet.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'The agent’s identity is never announced; the agent joins the talk like anyone else, “holding” a clue.',
      'How scores from rounds 1–3 are reported back is not written down in detail; this page covers only the scoring rule.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Code Breakers puts **one traitor inside a puzzle that only cooperation can solve**. The clues are spread across players, so nobody can solve it alone, and pooling clues means trusting other people — exactly the gap the agent works in.' },
    { type: 'cards', items: [
      { title: 'Three letters are an experiment', body: 'Because scoring separates “right place” from “right letter”, the three-slot submissions work like Mastermind guesses. Each round you choose between banking points on slots you are sure of and testing slots you are not.' },
      { title: 'The agent tells near-truths', body: 'Knowing every real clue, the agent can offer one that is plausible but slightly wrong. The strongest defence is cross-checking: trust a clue only when two people confirm it independently. Bought clues are among the few certainties available for that.' },
      { title: 'Shared goal, single winner', body: 'Someone must crack the code to beat the agent, but only the top scorer wins. Telling everyone a slot you solved raises their scores too, and the 20-point bonus pays only if three or fewer get there — a brake on spreading the answer.' },
    ], columns: 1 },
    { type: 'p', text: 'There is no forced win, but for ordinary players the first priority is **getting the answer to at least one person for certain**. If nobody cracks it, the lowest scorer is the candidate, so low scorers should be the keenest to spread the solution.' },
  ],
  similar: [
    { name: 'Mastermind', players: '2', alike: 'Guess a hidden code and narrow it down from feedback that separates right place from right colour.', differs: 'It is one-on-one and nobody lies to you.' },
    { name: 'The Resistance', players: '5–10', alike: 'A majority works towards a shared goal while a hidden minority sabotages it.', differs: 'It runs on mission votes; there is no puzzle to solve.' },
  ],
});

export const lightsOff = ukGame({ slug: 'lights-off', kind: 'main', ep: 4, related: ['gradation', 'colorlink', 'mineOblivion'], check: 'one' }, {
  meta: {
    title: '라이츠 오프 규칙 — 영국판 더 지니어스(Genius Game) 4회전 메인 매치',
    description: 'ITV 「Genius Game」 4회전 메인 매치 라이츠 오프(Lights Off)의 규칙을 정리했어요. 다섯 색 8개씩·하양 7개·검정 1개의 블록 48개, 5초만 볼 수 있는 내 보관함, 한 사람과 한 개씩의 교환, 한 번뿐인 잠금, 여섯 개가 한 색이면 고정, 검정 블록을 든 사람이 탈락 후보까지.',
    keywords: ['라이츠 오프', 'Lights Off', '영국판 더 지니어스', 'Genius Game', '지니어스 게임 영국'],
  },
  title: '라이츠 오프 — 영국판 더 지니어스 4회전 메인 매치',
  name: '라이츠 오프 (Lights Off)',
  lead: '내 블록 여섯 개의 색은 처음 5초만 볼 수 있어요. 그다음부터는 기억에 의지해 남과 하나씩 바꿔 가며 한 가지 색으로 맞춰야 하고, 끝까지 검정 블록을 들고 있는 사람은 탈락 후보예요.',
  summary: '5초 동안 본 색을 기억하며 1:1 교환으로 한 색 여섯 개를 모으는 기억·거래 게임. 검정 블록 하나가 폭탄이에요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 생존자 8명.',
      '**블록**: 빨강·파랑·노랑·초록·보라 각 8개, 하양 7개, 검정 1개, 모두 48개.',
      '**보관함**: 블록을 섞어 6개씩 담은 보관함 8개. 각자 하나를 무작위로 받아요.',
      '**확인**: 딜러룸에서 단 한 번, 5초 동안 내 블록의 색을 볼 수 있어요. 평소 조명에서는 모든 블록이 검정처럼 보여요.',
      '**잠금(Padlock)**: 각자 게임 중 한 번.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '교환', body: '라운드마다 메인 홀에서 딜러가 지켜보는 가운데 다른 플레이어와 블록을 바꿔요. 같은 상대와는 한 번에 블록 한 개만 바꿀 수 있어요.' },
      { title: '라운드 공지', body: '라운드가 끝나면 "한 보관함에 가장 많이 모인 색과 그 개수"가 발표돼요. 그 보관함이 누구 것인지는 알려 주지 않아요.' },
      { title: '잠금 (선택)', body: '비공개로 한 명을 지목해 잠금을 걸 수 있어요. 걸린 사람은 다음 라운드에 교환도 고정도 못 해요. 누가 걸었는지는 공개되지 않아요.' },
      { title: '고정 (Lock-in)', body: '내 블록 여섯 개가 모두 같은 색이라고 생각하면 고정을 시도해요. 정말 여섯 개가 같은 색이면 그 자리에서 게임이 끝나요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '고정에 성공한 사람이 **단독 우승**해 생명의 징표 2개와 가넷 3개를 받아요. **하양**으로 고정하면 가넷이 5개예요.',
      '게임이 끝났을 때 **검정 블록을 가진 사람**이 탈락 후보가 되어, 징표가 없는 사람을 데스매치 상대로 지목해요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '하양은 7개뿐이라, 하양 여섯 개를 모으려면 남은 하나 말고 모두를 한 보관함에 모아야 해요. 그래서 보상이 더 커요.',
      '고정에 실패했을 때의 벌칙과 최대 라운드 수는 정리에 적혀 있지 않아요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '라이츠 오프는 **보이지 않는 패로 하는 교환 게임**이에요. 내 손에 무엇이 있는지는 5초의 기억뿐이고, 남이 내미는 블록의 색은 그 사람의 말만 믿어야 해요. 기억, 거래, 거짓말이 한 판에 다 들어 있어요.' },
    { type: 'cards', items: [
      { title: '5초에 외울 것', body: '여섯 개를 모두 외우기보다, 가장 많은 색 하나와 "버릴 블록"의 자리를 외우는 편이 실용적이에요. 교환 뒤에는 받은 블록의 색도 상대의 말로만 알 수 있으니, 내 기억은 라운드마다 흐려져요.' },
      { title: '검정 블록은 돌고 돌아요', body: '검정은 하나뿐이고 끝에 들고 있는 사람만 손해예요. 검정을 처음 받은 사람은 다른 색이라고 속여 넘기려 하고, 받는 사람은 상대 말을 확인할 길이 없어요. 그래서 이 게임에서 신뢰는 곧 정보예요.' },
      { title: '공지 한 줄의 무게', body: '라운드마다 "가장 많이 모인 색과 개수"만 발표되니, 앞서가는 사람이 있다는 건 모두가 알아요. 다섯 개가 모였다는 발표가 나오면 나머지는 그 색 블록을 쥐고 놓지 않거나, 잠금으로 마지막 교환을 막으려 하겠죠.' },
    ], columns: 1 },
    { type: 'p', text: '우승은 단 한 명이고 끝나는 순간도 그 사람이 정해요. 그래서 대부분의 플레이어에게 현실적인 목표는 **검정 블록을 들고 끝나지 않는 것**이고, 여기서 검정의 행방을 추적하는 기억 싸움이 벌어져요.' },
  ],
  similar: [
    { name: '피트 (Pit)', players: '3–8명', alike: '같은 종류의 카드를 모으려고 서로 카드를 바꾸고, 한 종류를 다 모으면 끝나요.', differs: '피트는 자기 카드를 언제든 볼 수 있고, 교환이 시끄럽게 동시에 벌어져요.' },
    { name: '올드 메이드 (도둑잡기)', players: '2명 이상', alike: '하나뿐인 나쁜 카드를 마지막에 들고 있는 사람이 져요.', differs: '도둑잡기는 짝을 버리며 카드를 뽑아 가는 운 게임이에요.' },
  ],
}, {
  meta: {
    title: 'Lights Off rules — Genius Game (ITV) round 4 main match',
    description: 'The rules of Lights Off, round 4 main match of ITV’s Genius Game: 48 blocks (five colours of 8, 7 white, 1 black), five seconds to see your box, one-for-one swaps, one padlock each, lock in six of a colour to win, and the black block making an elimination candidate.',
    keywords: ['Lights Off', 'Genius Game', 'Genius Game ITV', 'The Genius UK'],
  },
  title: 'Lights Off — Genius Game round 4 main match',
  name: 'Lights Off',
  lead: 'You see the colours of your six blocks for five seconds. After that you trade one block at a time from memory, aiming for six of one colour — and whoever ends holding the black block is the elimination candidate.',
  summary: 'A memory-and-trading game: remember five seconds of colour, swap one-for-one to collect six of a kind, and dodge the single black block.',
  setup: [
    { type: 'list', items: [
      '**Players**: the eight survivors.',
      '**Blocks**: red, blue, yellow, green and purple ×8 each, white ×7, black ×1 — 48 in all.',
      '**Boxes**: eight boxes of six shuffled blocks; each player gets one at random.',
      '**Viewing**: once only, for five seconds in the dealer room. Under normal light every block looks black.',
      '**Padlock**: one per player for the game.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Trading', body: 'Each round, players swap blocks in the main hall under a dealer’s supervision — at most one block with any one partner.' },
      { title: 'Announcement', body: 'At the end of a round the largest single-colour count in any box, and its colour, is announced — but not whose box it is.' },
      { title: 'Padlock (optional)', body: 'Secretly name one player; they cannot trade or lock in next round. Who used it is not revealed.' },
      { title: 'Lock-in', body: 'If you believe all six of your blocks match, try to lock in. If they really do, the game ends there.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'A successful lock-in is a **sole win**: two tokens of life and three garnets, or five garnets for **white**.',
      'Whoever holds **the black block** at the end is the elimination candidate and names an opponent without a token.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'There are only seven whites, so six white means gathering all but one of them — hence the bigger reward.',
      'The written rules do not give a penalty for a failed lock-in or a maximum number of rounds.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Lights Off is **a trading game with an invisible hand**. Your own blocks exist only in a five-second memory, and the colour of what you are offered rests on the other player’s word. Memory, trading and lying all sit in one game.' },
    { type: 'cards', items: [
      { title: 'What to memorise in five seconds', body: 'Rather than all six blocks, remember your strongest colour and where your throwaways are. After a swap, even the block you received is known only by your partner’s claim, so memory blurs round by round.' },
      { title: 'The black block travels', body: 'There is one black block and it only hurts whoever holds it at the end. Its holder will pass it off as another colour; the receiver cannot check. Trust here is information.' },
      { title: 'One line of news', body: 'Each round’s announcement tells everyone that someone is close. Once “five of a colour” is called, the rest will cling to that colour or spend a padlock to block the final swap.' },
    ], columns: 1 },
    { type: 'p', text: 'Only one player can win, and they also choose when it ends. For most of the table the realistic goal is **not to finish holding black**, which turns the game into a contest of tracking where the black block went.' },
  ],
  similar: [
    { name: 'Pit', players: '3–8', alike: 'Players trade to collect a full set of one commodity, and a full set ends the round.', differs: 'In Pit you can always look at your cards, and trading is loud and simultaneous.' },
    { name: 'Old Maid', players: '2+', alike: 'Whoever holds the single bad card at the end loses.', differs: 'Old Maid is a luck game of drawing from each other’s hands and discarding pairs.' },
  ],
});

export const safariRace = ukGame({ slug: 'safari-race', kind: 'main', ep: 5, related: ['hitStay', 'goldSilverBronze', 'timeAuction'], check: 'one' }, {
  meta: {
    title: '사파리 레이스 규칙 — 영국판 더 지니어스(Genius Game) 5회전 메인 매치',
    description: 'ITV 「Genius Game」 5회전 메인 매치 사파리 레이스(Safari Race)의 규칙을 정리했어요. 여섯 동물과 12칸 트랙, 몰래 내는 응원 코인 2개와 남은 코인 28개, 4개를 뽑아 세 구역에 놓기, 구역별 1·2·3칸 이동과 동률 처리, 순서를 미루는 코인 포기, 1·2·3등 승점까지.',
    keywords: ['사파리 레이스', 'Safari Race', '영국판 더 지니어스', 'Genius Game', '지니어스 게임 영국'],
  },
  title: '사파리 레이스 — 영국판 더 지니어스 5회전 메인 매치',
  name: '사파리 레이스 (Safari Race)',
  lead: '여섯 동물이 12칸 트랙을 달려요. 내가 응원하는 두 동물은 비밀이고, 동물을 움직이는 코인은 모두가 함께 뽑아 세 구역에 놓아요. 구역마다 코인이 가장 많은 동물이 1칸, 2칸, 3칸씩 나아가요.',
  summary: '응원할 동물 둘을 몰래 정하고, 함께 뽑는 코인으로 경주를 움직이는 7인 경주 게임. 동률이면 아무도 못 움직여요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 생존자 7명. 추첨으로 1–7번 순서를 정해요.',
      '**동물**: 사자, 악어, 얼룩말, 홍학, 코끼리, 기린. 트랙은 12칸이에요.',
      '**코인**: 각자 여섯 동물의 코인을 하나씩 받아요. 그중 응원할 동물의 코인 **2개**를 딜러에게 몰래 내요.',
      '**코인 박스**: 각자 남은 코인 4개가 박스에 들어가, 경주에는 모두 28개가 쓰여요.',
      '**이동 구역**: 1구역(1칸), 2구역(2칸), 3구역(3칸).',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '뽑기', body: '1번부터 차례로 박스에서 코인 4개를 무작위로 뽑아요. 한 번에 뽑아도, 하나씩 뽑아도 돼요.' },
      { title: '놓기', body: '뽑은 4개를 세 구역에 마음대로 놓아요. 한 구역에 몰아도, 나눠도 되지만 그 차례에 모두 써야 해요.' },
      { title: '이동', body: '7명이 다 놓으면 1구역에서 코인이 가장 많은 동물이 1칸, 이어서 2구역의 1위가 2칸, 3구역의 1위가 3칸 움직여요.' },
      { title: '정리', body: '구역의 코인을 모두 박스에 되돌리고 다음 라운드를 해요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '한 동물이 결승선을 넘으면 그 즉시 경주가 끝나요. 남은 동물은 결승선에 가까운 순서로 2등, 3등이에요.',
      '응원한 동물이 1등이면 3점, 2등이면 2점, 3등이면 1점이에요. 응원한 두 동물이 **모두** 3등 안에 들면 1점을 더 받아요.',
      '승점이 가장 높은 사람이 우승해 생명의 징표 2개와 가넷 5개를 받고, 가장 낮은 사람이 탈락 후보가 돼요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '**동률**: 한 구역에서 1위가 둘 이상이면 그 동물들은 움직이지 못하고, 그다음으로 많은 동물이 움직여요. 모두 같은 수라면 아무도 움직이지 못해요.',
      '1구역 이동으로 결승선을 넘으면 2·3구역은 움직이지 않아요. 2구역에서 끝나면 3구역은 움직이지 않아요.',
      '**코인 포기**: 내 차례에 뽑는 대신 포기를 선언하면, 다음 라운드에 마지막(7번) 순서로 밀려나고 내 다음 사람이 1번이 돼요. 한 라운드에 한 명만, 박스에 손을 넣기 전에만 선언할 수 있어요.',
      '공동 2등이면 모두 2점을 받고 그 아래는 3등 점수를 받지 못해요. 공동 3등이면 모두 1점이에요.',
      '코인에 표시하거나 훼손하는 것은 금지예요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '사파리 레이스의 숨은 핵심은 **코인 박스의 구성**이에요. 응원하는 동물의 코인은 각자 딜러에게 냈으니, 박스에는 인기 없는 동물의 코인이 더 많이 남아요. 많은 사람이 응원한 동물일수록 오히려 박스에서 덜 나와요.' },
    { type: 'cards', items: [
      { title: '박스는 응원표의 거울', body: '여섯 동물의 코인은 처음에 7개씩이에요. 어떤 동물을 세 사람이 응원했다면 박스에는 그 동물 코인이 4개만 남고, 아무도 응원하지 않은 동물은 7개가 다 남아요. 뽑히는 코인을 세다 보면 누가 무엇을 응원했는지 거꾸로 짐작할 수 있어요.' },
      { title: '동률은 방어 수단이에요', body: '한 구역의 1위가 동률이면 둘 다 멈춰요. 그래서 남이 응원하는 동물을 막고 싶을 때는 그 구역에 다른 동물 코인을 같은 수만큼 놓아 동률을 만드는 것이 가장 싼 방어예요. 3칸 구역일수록 이 다툼이 치열해요.' },
      { title: '마지막 순서의 힘', body: '7명이 차례로 놓으니, 마지막에 놓는 사람은 모든 구역의 상황을 보고 결정해요. 코인 포기는 이번 라운드를 버리는 대신 다음 라운드의 마지막 자리를 사는 장치라서, 승부처 직전에 쓰는 것이 효과적이에요.' },
    ], columns: 1 },
    { type: 'p', text: '응원 동물을 둘로 나눈 것도 중요해요. 두 동물이 모두 3등 안에 들면 보너스가 있으니, 1등을 노리는 한 마리와 3등권을 지키는 한 마리로 나누는 분산 전략이 자연스럽고, 여러 사람의 응원이 겹치는 동물은 사실상 **공동 이익**이 되어 연합의 축이 돼요.' },
  ],
  similar: [
    { name: '카멜 업 (Camel Up)', players: '2–8명', alike: '여러 동물이 경주하고, 플레이어는 어느 동물이 앞설지에 걸어요.', differs: '카멜 업은 주사위로 움직이고 낙타가 서로 업혀 이동하며, 베팅은 공개돼요.' },
    { name: '롱샷 (Long Shot)', players: '2–8명', alike: '말에 걸면서 동시에 경주의 진행에 직접 손을 대요.', differs: '롱샷은 주사위로 움직일 말을 정하고 돈으로 말을 사요.' },
  ],
}, {
  meta: {
    title: 'Safari Race rules — Genius Game (ITV) round 5 main match',
    description: 'The rules of Safari Race, round 5 main match of ITV’s Genius Game: six animals on a twelve-space track, two secret backing coins each and 28 coins in the box, drawing four and placing them in three zones that move 1, 2 and 3 spaces, ties, skipping a turn, and points for first, second and third.',
    keywords: ['Safari Race', 'Genius Game', 'Genius Game ITV', 'The Genius UK'],
  },
  title: 'Safari Race — Genius Game round 5 main match',
  name: 'Safari Race',
  lead: 'Six animals race down a twelve-space track. The two you back are secret, and the coins that move them are drawn by everyone and placed in three zones; the leader in each zone moves 1, 2 or 3 spaces.',
  summary: 'A seven-player race: back two animals in secret, then steer the race with shared coin draws. Ties freeze everyone involved.',
  setup: [
    { type: 'list', items: [
      '**Players**: the seven survivors, in a drawn order 1–7.',
      '**Animals**: lion, crocodile, zebra, flamingo, elephant, giraffe, on a twelve-space track.',
      '**Coins**: everyone receives one coin of each animal and secretly hands the dealer **two** — the animals they back.',
      '**Coin box**: each player’s other four coins go into the box, 28 in all.',
      '**Zones**: zone 1 moves one space, zone 2 two, zone 3 three.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Draw', body: 'From player 1, each draws four coins at random from the box, all at once or one by one.' },
      { title: 'Place', body: 'Put the four coins in the zones however you like — all in one or spread out — but all four must be used that turn.' },
      { title: 'Move', body: 'After all seven, the animal with most coins in zone 1 moves one space, then zone 2’s leader moves two, then zone 3’s moves three.' },
      { title: 'Reset', body: 'All coins go back in the box and the next round begins.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'The race ends the moment an animal crosses the line; the rest rank by distance from the finish for second and third.',
      'A backed animal scores 3 for first, 2 for second, 1 for third; if **both** of your animals finish in the top three you get 1 more.',
      'The highest score wins two tokens of life and five garnets; the lowest becomes the elimination candidate.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '**Ties**: if two or more animals share the lead in a zone, none of them moves and the next-highest animal moves instead; if every count is equal, nothing moves.',
      'If zone 1 finishes the race, zones 2 and 3 do not move; if zone 2 does, zone 3 does not.',
      '**Skip**: instead of drawing you may skip — you become last (seventh) next round and the next player becomes first. Only one skip per round, and only before touching the box.',
      'Joint second all score 2 and nobody scores for third; joint third all score 1.',
      'Marking or damaging coins is forbidden.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'The hidden key to Safari Race is **what is in the box**. Backing coins go to the dealer, so the box holds more coins of unpopular animals. The more people back an animal, the less often it comes out of the box.' },
    { type: 'cards', items: [
      { title: 'The box mirrors the bets', body: 'Each animal starts with seven coins. If three players back an animal, only four of its coins are in the box; an unbacked animal has all seven. Counting what gets drawn lets you infer who backed what.' },
      { title: 'Ties are a defence', body: 'A tied lead freezes both animals, so the cheapest way to stop a rival’s animal is to match its coins in that zone with another animal’s. The fight is hottest in the three-space zone.' },
      { title: 'The power of going last', body: 'The last player to place sees every zone before deciding. Skipping gives up this round to buy the last seat next round — best used just before the decisive stretch.' },
    ], columns: 1 },
    { type: 'p', text: 'Backing two animals matters too. With a bonus for having both in the top three, a natural split is one animal to win and one to place, and animals backed by several players become **shared interests** that alliances form around.' },
  ],
  similar: [
    { name: 'Camel Up', players: '2–8', alike: 'Animals race and players bet on which will lead.', differs: 'Camel Up moves by dice, camels stack and carry each other, and bets are open.' },
    { name: 'Long Shot', players: '2–8', alike: 'You bet on horses while also steering the race directly.', differs: 'Dice choose which horse moves, and you buy horses with money.' },
  ],
});

export const mediaMoguls = ukGame({
  slug: 'media-moguls', kind: 'main', ep: 7, related: ['timeAuction', 'goldSilverBronze', 'hitStay'], check: 'one',
  when: { ko: '7회전 (결승 진출전)', en: 'Round 7 (to reach the final)' },
}, {
  meta: {
    title: '미디어 모굴스 규칙 — 영국판 더 지니어스(Genius Game) 7회전 메인 매치',
    description: 'ITV 「Genius Game」 7회전 메인 매치 미디어 모굴스(Media Moguls, 언론의 거장)의 규칙을 정리했어요. 10만 파운드 자금, 신문·라디오·SNS·TV 네 투자처, 봉인 투자, 최고액은 대주주 표식·최저액은 자격 상실, 여러 곳을 동시에 잡으면 추가 표식, 우승은 결승 직행·최하위는 즉시 탈락까지.',
    keywords: ['미디어 모굴스', 'Media Moguls', '언론의 거장', '영국판 더 지니어스', 'Genius Game'],
  },
  title: '미디어 모굴스 — 영국판 더 지니어스 7회전 메인 매치',
  name: '미디어 모굴스 (Media Moguls)',
  lead: '다섯 명이 같은 자금으로 네 개의 언론사에 몰래 투자해요. 가장 많이 낸 사람은 대주주 표식을, 가장 적게 낸 사람은 그 언론사에서 영영 쫓겨나요. 1등은 결승으로, 꼴찌는 그 자리에서 탈락이에요.',
  summary: '네 투자처에 몰래 금액을 써 내는 5인 봉인 입찰. 최고액은 표식, 최저액은 퇴출이라 아끼기도 쓰기도 위험해요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 생존자 5명.',
      '**자금**: 각자 10만 파운드(게임 속 돈). 투자 말고는 쓸 곳이 없어요.',
      '**투자처**: 신문, 라디오, SNS, TV.',
      '**라운드**: 모두 4라운드.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '투자 금액 쓰기', body: '라운드마다 제한 시간 안에, 아직 자격이 남은 투자처마다 원하는 금액을 종이에 적어 메인 홀의 투자처 상자에 넣어요. 내지 않으면 0으로 쳐요.' },
      { title: '대주주 표식', body: '투자처마다 가장 많이 낸 사람이 대주주 표식 1개를 받아요. 최고액이 같으면 모두 받아요.' },
      { title: '추가 표식', body: '한 라운드에 여러 투자처에서 표식을 받았다면, (그 라운드에 받은 표식 수 − 1)개를 더 받아요. 두 곳이면 1개, 세 곳이면 2개가 더 붙어요.' },
      { title: '자격 상실', body: '투자처마다 가장 적게 낸 사람은 그곳의 투자 자격을 잃어, 남은 라운드에 그 투자처에는 낼 수 없어요. 최저액이 같으면 모두 잃어요.' },
      { title: '공개', body: '라운드가 끝나면 표식을 받은 사람과 자격을 잃은 사람은 모두에게 공개되지만, 누가 얼마를 냈는지는 공개되지 않아요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '표식이 **가장 많은 사람**이 우승해 가넷 6개와 생명의 징표를 받고 **결승에 바로 올라가요**.',
      '표식이 **가장 적은 사람**은 데스매치 없이 **즉시 탈락**하고, 그 사람의 가넷은 우승 상금에 더해져요.',
      '나머지 세 명은 3인 데스매치(사기 주사위)에서 결승의 남은 한 자리를 다퉈요.',
      '표식 수가 같으면 돈을 더 많이 남긴 사람이 위예요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '**부도 수표**: 남은 돈보다 큰 금액을 적어 내면 그 제출은 무효가 되고 수표는 반송돼요.',
      '적어 낸 금액은 잔액에서 빠지는 것으로 정리돼 있어요. 낙찰되지 않은 금액을 돌려받는다는 규칙은 없어요.',
      '같은 순위 판정에 남은 돈이 쓰이니, 마지막까지 돈을 지키는 것도 의미가 있어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '미디어 모굴스는 **위아래 양쪽이 모두 위험한 봉인 입찰**이에요. 많이 쓰면 표식을 얻지만 돈이 줄고, 적게 쓰면 돈은 남지만 최저액이 되어 그 투자처에서 쫓겨나요. 쫓겨난 투자처가 늘수록 표식을 얻을 기회 자체가 사라져요.' },
    { type: 'cards', items: [
      { title: '0을 내면 생기는 일', body: '한 투자처에 아무것도 내지 않으면 0으로 처리돼, 거의 확실히 그곳의 최저액이 되어 자격을 잃어요. 그래서 "이번엔 이곳을 쉰다"는 선택이 사실상 "이곳을 영원히 포기한다"가 돼요. 모든 투자처에 조금씩이라도 내야 하는 압박이 생겨요.' },
      { title: '한 라운드 몰아치기', body: '한 라운드에 여러 곳을 동시에 잡으면 추가 표식이 붙어요. 세 곳을 잡으면 3+2 = 5개라, 네 라운드에 고르게 하나씩 잡는 것보다 한 번에 몰아치는 편이 더 효율적일 수 있어요. 다만 그 라운드에 큰돈을 써야 해요.' },
      { title: '금액은 비밀, 결과는 공개', body: '누가 표식을 받았는지는 보이지만 얼마로 받았는지는 몰라요. 그래서 상대의 남은 자금을 계속 추정해야 하고, 협상에서 말하는 금액이 진짜인지 확인할 방법이 없어요. 일부러 낮게 써서 자격을 잃는 척하는 것도 가능해요.' },
    ], columns: 1 },
    { type: 'p', text: '1등은 결승 직행, 꼴찌는 즉시 탈락이라 **중간 세 자리는 사실상 같은 결과**(3인 데스매치)예요. 그래서 우승 가능성이 낮다고 판단한 사람은 꼴찌만 피할 만큼만 쓰고 돈을 아끼는 쪽으로 움직이고, 우승을 노리는 사람은 한 라운드 몰아치기를 노리게 돼요.' },
  ],
  similar: [
    { name: '모던 아트 (Modern Art)', players: '3–5명', alike: '봉인 입찰처럼 남이 얼마를 낼지 모른 채 금액을 정하는 경매가 있어요.', differs: '모던 아트는 낙찰받은 그림을 되팔아 돈을 벌고, 최저액에 대한 벌칙이 없어요.' },
    { name: '하이 소사이어티 (High Society)', players: '3–5명', alike: '경매에 돈을 많이 쓰면 이기지만, 끝에 돈이 가장 적은 사람은 무조건 져요.', differs: '하이 소사이어티는 공개 경매이고, 돈 카드를 내 금액을 맞춰요.' },
  ],
}, {
  meta: {
    title: 'Media Moguls rules — Genius Game (ITV) round 7 main match',
    description: 'The rules of Media Moguls, round 7 main match of ITV’s Genius Game: £100,000 each, four outlets (newspaper, radio, social media, TV), sealed investments, top bid takes a majority-shareholder marker and the lowest is shut out, bonus markers for several wins in one round, the winner straight to the final and last place eliminated on the spot.',
    keywords: ['Media Moguls', 'Genius Game', 'Genius Game ITV', 'The Genius UK'],
  },
  title: 'Media Moguls — Genius Game round 7 main match',
  name: 'Media Moguls',
  lead: 'Five players invest the same budget secretly in four media outlets. The top investor in each takes a majority-shareholder marker; the lowest is shut out of that outlet for good. First goes to the final, last is eliminated on the spot.',
  summary: 'A five-player sealed bid over four outlets: the top bid scores, the lowest is shut out, so both saving and spending are risky.',
  setup: [
    { type: 'list', items: [
      '**Players**: the five survivors.',
      '**Money**: £100,000 each (game money), usable only for investing.',
      '**Outlets**: newspaper, radio, social media, TV.',
      '**Rounds**: four.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Write your investments', body: 'Each round, within the time limit, write an amount for every outlet you are still eligible for and post it into that outlet’s box in the main hall. No submission counts as zero.' },
      { title: 'Shareholder markers', body: 'In each outlet the highest investor gets one majority-shareholder marker; tied top investors all get one.' },
      { title: 'Bonus markers', body: 'If you take markers in several outlets in one round, you get (markers that round − 1) extra: one extra for two outlets, two for three.' },
      { title: 'Shut out', body: 'In each outlet the lowest investor loses the right to invest there for the rest of the game; tied lowest investors all do.' },
      { title: 'Results', body: 'Markers and shut-outs are announced; the amounts are not.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'The **most markers** wins six garnets and a token of life and goes **straight to the final**.',
      'The **fewest markers** is **eliminated immediately**, with no death match; their garnets go into the prize pot.',
      'The other three play a three-way death match (Dice Deception) for the last place in the final.',
      'Ties on markers are broken by more money left.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '**Bounced cheques**: an amount larger than your remaining money is void and the cheque bounces.',
      'Amounts written are deducted from your balance; no rule returns money from losing bids.',
      'Because money left breaks ties, holding cash to the end has value.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Media Moguls is **a sealed bid that is dangerous at both ends**. Spend big and you win markers but drain your money; spend little and you keep money but risk being the lowest and shut out — and every outlet you lose removes future chances to score.' },
    { type: 'cards', items: [
      { title: 'What a zero does', body: 'Skipping an outlet counts as zero, which almost certainly makes you its lowest investor. “Resting” an outlet therefore means abandoning it for good, which pressures everyone to put at least something everywhere.' },
      { title: 'One big round', body: 'Winning several outlets in a single round adds bonus markers — three outlets make 3 + 2 = 5 — so one concentrated push can beat steady wins spread over four rounds, at the cost of a big spend that round.' },
      { title: 'Secret amounts, public results', body: 'You see who won, never for how much, so you are always estimating others’ remaining money, and figures quoted in negotiation cannot be checked. Deliberately bidding low to look weak is possible too.' },
    ], columns: 1 },
    { type: 'p', text: 'First goes to the final and last goes home, so **the middle three places lead to the same three-way death match**. Players who rate their chances of first as low spend just enough to avoid last; contenders aim for one big round.' },
  ],
  similar: [
    { name: 'Modern Art', players: '3–5', alike: 'It includes sealed bids where you price without knowing what others will pay.', differs: 'You resell the paintings you win, and there is no penalty for bidding lowest.' },
    { name: 'High Society', players: '3–5', alike: 'Spending wins auctions, but whoever ends with the least money loses outright.', differs: 'Auctions are open, and you bid by playing money cards.' },
  ],
});
