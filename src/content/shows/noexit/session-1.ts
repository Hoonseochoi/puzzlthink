// 노엑싯게임룸 session 1 (episodes 1–2): 수싸움 (main match) and 태세전환 (winners' match).
import { neGame } from './shared';

export const numberFight = neGame('number-fight', 'main', 1, 1, ['equationSignal', 'equationTower', 'heavy13'], {
  meta: {
    title: '수싸움 규칙 — 노엑싯게임룸 1회차 메인 매치, 세 방에서 11을 만들어라',
    description: '노엑싯게임룸 1회차 메인 매치 「수」싸움의 규칙을 정리했어요. 1–7과 Null 역할 카드, A·B·C 세 방, 리더 선출과 방출, 연산 기호와 조력수 2, 11에 가장 가까운 방의 승리와 11 초과 실격, 방을 망쳐야 이기는 Null, 4라운드 전 카드 교환까지.',
    keywords: ['수싸움', '노엑싯게임룸', '노엑싯게임룸 수싸움', '노 엑싯 게임룸', '빠니보틀 게임', '두뇌 서바이벌'],
  },
  title: '수싸움 — 노엑싯게임룸 1회차 메인 매치',
  name: '「수」싸움',
  lead: '여덟 명이 숫자 하나씩을 몰래 들고 세 방으로 흩어져, 방 안의 숫자를 더하고 연산을 붙여 11을 만들어요. 그런데 한 명은 숫자 대신 "Null"을 들고, 자기 방을 망쳐야 점수를 얻어요.',
  summary: '숫자 카드 1–7을 든 일곱 명과 방해꾼 Null이 세 방으로 나뉘어 11에 가장 가까운 식을 만드는 8인 게임.',
  setup: [
    { type: 'list', items: [
      '**인원**: 8명.',
      '**역할 카드**: 1, 2, 3, 4, 5, 6, 7, Null 여덟 장 중 한 장을 무작위로 받아요. 이 카드가 게임 내내 내 숫자(역할)예요.',
      '**방**: A, B, C 세 구역.',
      '**라운드**: 모두 6라운드.',
      '**조력수**: 어느 방의 식에나 마지막에 붙는 숫자 2.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '방 고르기', body: '제한 시간 안에 A·B·C 중 한 방에 들어가요. 남이 방에 들어가는 것을 몸으로 막으면 안 돼요.' },
      { title: '리더 선출', body: '방마다 의논해 과반의 찬성으로 리더 한 명을 뽑아요. 이 투표 시간에 Null은 같은 방 사람 한 명의 숫자를 몰래 복사할 수 있어요. 혼자 들어간 방은 리더 선출을 건너뛰어요.' },
      { title: '방출과 연산', body: '리더는 방에서 내보낼 사람 한 명과, 방 사람들의 숫자 합에 쓸 연산 기호(+, −, ×, ÷)를 정해요. 식은 "(방 사람들의 숫자 합) 연산 2"가 돼요. 누가 리더인지, 어떤 기호를 골랐는지는 따로 공지되지 않아요.' },
      { title: '자진 퇴장', body: '기호가 정해진 뒤, 리더가 아닌 사람은 스스로 방을 나갈지 정할 수 있어요. 나간 사람은 그 라운드의 식에서 빠져요.' },
      { title: '판정', body: '식의 값이 11에 가장 가까운 방이 승리, 나머지는 패배예요. 11을 넘으면 실격이에요. 가장 가까운 방이 둘 이상이면 무승부예요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**숫자를 가진 사람의 승점**: 승리 +3, 패배 −2, 실격 −1, 무승부 0. 혼자 방에 들어갔다면 이기면 1점을 더 얻고, 지면 1점을 더 잃어요.',
      '**Null의 승점**: 자기가 있는 방이 실격이면 +3, 패배 −2, 승리 −1, 무승부 0이에요. Null의 목표는 자기 방을 11 초과로 무너뜨리는 거예요.',
      '6라운드 뒤 누적 승점 1위와 2위, 그리고 1위가 지목한 한 명(1·2위와 꼴찌는 제외)까지 세 명이 위너스 매치에 올라가요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '세 방 중 두 방이 똑같이 11을 만들면, 남은 한 방이 승리해요.',
      '연산은 방 숫자의 합에 먼저 기호를 적용하고 조력수 2를 붙이는 순서예요. 연습 라운드에서 나눗셈으로 정확히 11을 만든 식도 인정됐어요.',
      '**중간 공개**: 4라운드가 시작되기 전, 각자에게 자기 누적 승점이 몰래 알려지고 1위와 꼴찌의 점수만 모두에게 공개돼요. 꼴찌는 한 명을 지목해 서로의 숫자 카드를 바꿀 수 있고, 바꾼 두 사람은 새 숫자를 확인해요.',
      '방출되거나 스스로 나간 사람은 그 라운드에 점수가 바뀌지 않는 것으로 보여요. 정리에 따로 적혀 있지는 않아요.',
      '공동 순위의 처리는 규칙 설명에 없고, 방송에서는 동점자를 투표로 가렸어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '수싸움은 **숫자 조합 퍼즐 위에 얹은 연합 게임**이에요. 1–7 중 몇 개를 더해 ±2, ×2, ÷2로 11을 만드는 방법은 많지 않아서, 누가 어떤 숫자를 가졌는지 아는 순간 "같은 방에 들어갈 짝"이 정해져요.' },
    { type: 'cards', items: [
      { title: '두 장이면 되는 조합', body: '합이 9이면 +2, 합이 13이면 −2로 11이 돼요. 그래서 2와 7, 4와 5, 3과 6처럼 합이 9인 두 장, 6과 7처럼 합이 13인 두 장이 가장 효율적인 짝이에요. 두 사람만으로 11을 만들 수 있으면 남은 동료는 다른 방을 방해하러 갈 수 있어요.' },
      { title: '방출과 자진 퇴장', body: '리더는 한 명을 내보낼 수 있고, 나머지는 기호를 본 뒤 스스로 나갈 수 있어요. 이 두 장치 덕분에 숫자가 맞지 않는 사람이 섞여도 식을 고칠 수 있지만, 반대로 리더 혼자 남겨 두고 모두 나가 리더만 지게 만드는 공격도 가능해요.' },
      { title: 'Null을 찾는 법', body: 'Null은 남의 숫자를 복사하니 겉으로는 평범한 숫자로 보여요. 같은 숫자를 주장하는 사람이 둘이면 그중 하나가 Null이에요. 그래서 숫자를 서로 공개한 연합일수록 Null을 쉽게 걸러내고, Null은 숫자를 숨기는 사람들 사이에 섞이려 해요.' },
    ], columns: 1 },
    { type: 'p', text: '위너스 매치에 가는 자리가 셋뿐이라, 가장 안정적인 구조는 **서로 숫자를 공개한 3인 연합**이에요. 중간 공개 뒤 꼴찌가 카드를 바꿀 수 있다는 점은, 앞서가던 연합의 핵심 숫자를 빼앗아 판을 뒤집는 마지막 장치예요.' },
  ],
  similar: [
    { name: '레지스탕스 (The Resistance)', players: '5–10명', alike: '팀을 꾸려 임무를 수행하는데, 숨은 방해꾼이 팀을 실패시켜야 점수를 얻어요.', differs: '레지스탕스는 임무 성공·실패 카드로 진행되고, 숫자를 맞추는 퍼즐이 없어요.' },
    { name: '더 마인드 (The Mind)', players: '2–4명', alike: '서로의 숫자를 모른 채 함께 정해진 결과를 만들어야 해요.', differs: '더 마인드는 말 없이 카드를 오름차순으로 내는 협력 게임이에요.' },
  ],
}, {
  meta: {
    title: 'Number Fight rules — No Exit Game Room session 1 main match',
    description: 'The rules of Number Fight (「수」싸움), the first main match of No Exit Game Room: role cards 1–7 and Null, rooms A, B and C, electing a leader and expelling one, an operation and the helper number 2, the room closest to 11 wins, over 11 is disqualified, Null scores by wrecking its room, and the card swap before round 4.',
    keywords: ['No Exit Game Room', 'Number Fight', '노엑싯게임룸', 'Korean board game show'],
  },
  title: 'Number Fight — No Exit Game Room session 1 main match',
  name: 'Number Fight (「수」싸움)',
  lead: 'Eight players each secretly hold a number and split into three rooms, adding their numbers and applying one operation to make 11. One of them holds “Null” instead — and scores by wrecking their own room.',
  summary: 'An eight-player game: seven numbers 1–7 and a saboteur, Null, split into three rooms to build the sum closest to 11.',
  setup: [
    { type: 'list', items: [
      '**Players**: 8.',
      '**Role cards**: one each, at random, from 1–7 and Null — your number (or role) for the whole game.',
      '**Rooms**: A, B and C.',
      '**Rounds**: six.',
      '**Helper number**: 2, added to every room’s sum at the end.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Choose a room', body: 'Within the time limit, enter A, B or C. Physically blocking others is not allowed.' },
      { title: 'Elect a leader', body: 'Each room elects a leader by majority. During the vote Null may secretly copy one roommate’s number. A player alone skips the election.' },
      { title: 'Expel and operate', body: 'The leader picks one player to expel and an operation (+, −, ×, ÷). The room’s value is (sum of numbers) operation 2. Leaders and operations are not announced.' },
      { title: 'Walk out', body: 'After the operation is set, anyone but the leader may leave the room; leavers drop out of that round’s sum.' },
      { title: 'Result', body: 'The room closest to 11 wins and the others lose; over 11 is disqualified; tied closest rooms draw.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**Numbered players**: win +3, lose −2, disqualified −1, draw 0. Alone in a room, a win is worth 1 more and a loss costs 1 more.',
      '**Null**: its room disqualified +3, lost −2, won −1, drawn 0 — Null wants its room to overshoot 11.',
      'After six rounds the top two, plus one player chosen by first place (not second or last), go to the winners’ match.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'If two rooms both make exactly 11, the third room wins.',
      'The operation applies to the room’s sum, then the helper 2; a division making exactly 11 was accepted in the practice round.',
      '**Mid-game reveal**: before round 4 everyone privately learns their own total, and only first and last are announced. Last place may name one player and swap number cards; both see their new numbers.',
      'Expelled and departing players appear to score nothing that round; the written rules do not say so outright.',
      'Ties in the standings are not covered by the rules; on the show they were settled by a vote.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Number Fight is **a coalition game sitting on a small arithmetic puzzle**. There are only so many ways to make 11 from a sum of 1–7 with ±2, ×2 or ÷2, so once numbers are known, natural room partners appear.' },
    { type: 'cards', items: [
      { title: 'Two-card answers', body: 'A sum of 9 plus 2, or 13 minus 2, makes 11 — so pairs like 2 + 7, 4 + 5, 3 + 6 or 6 + 7 are the most efficient. A pair that can make 11 alone frees its allies to disrupt the other rooms.' },
      { title: 'Expelling and walking out', body: 'The leader can expel one player and others may walk out after seeing the operation, which fixes a room with a misfit — or lets everyone abandon a leader so only the leader loses.' },
      { title: 'Finding Null', body: 'Null copies someone’s number, so it looks ordinary. Two players claiming the same number means one is Null. Alliances that show each other their cards filter Null out quickly, so Null hides among the secretive.' },
    ], columns: 1 },
    { type: 'p', text: 'With three seats in the winners’ match, the steadiest shape is **a three-player alliance with numbers shared**. Last place’s card swap before round 4 is the late twist that can steal a leading alliance’s key number.' },
  ],
  similar: [
    { name: 'The Resistance', players: '5–10', alike: 'Teams go on missions while a hidden saboteur scores by making them fail.', differs: 'It runs on success and fail cards; there is no number puzzle.' },
    { name: 'The Mind', players: '2–4', alike: 'Players who cannot see each other’s numbers must produce one result together.', differs: 'A wordless cooperative game of playing cards in ascending order.' },
  ],
});

export const turnTables = neGame('turn-the-tables', 'winners', 1, 2, ['blackWhite', 'indianPoker', 'hitStay'], {
  meta: {
    title: '태세전환 규칙 — 노엑싯게임룸 1회차 위너스 매치, 공격과 방어를 번갈아',
    description: '노엑싯게임룸 1회차 위너스 매치 태세전환의 규칙을 정리했어요. 1·1·1·2·2·3·3 카드 일곱 장, 공격 한 명과 방어 두 명, 합계 선언과 블러핑, 혼자 막으면 큰 수·둘이 막으면 작은 수 대결, 진실 선언 보너스, 5점에서 출발해 20점까지.',
    keywords: ['태세전환', '노엑싯게임룸', '노엑싯게임룸 위너스 매치', '블러핑 카드 게임', '빠니보틀 게임'],
  },
  title: '태세전환 — 노엑싯게임룸 1회차 위너스 매치',
  name: '태세전환',
  lead: '셋이 돌아가며 한 명은 공격, 두 명은 방어를 맡아요. 공격은 카드 두 장의 합을 선언하고, 방어는 막을지 말지를 정해요. 한 명이 막으면 큰 수가, 둘이 함께 막으면 작은 수가 이겨요.',
  summary: '공격 1명과 방어 2명이 역할을 돌려 가며 합계 선언과 블러핑으로 겨루는 3인 카드 심리전.',
  setup: [
    { type: 'list', items: [
      '**인원**: 메인 매치를 통과한 3명.',
      '**카드**: 1이 3장, 2가 2장, 3이 2장, 모두 7장.',
      '**점수판**: 1–20칸. 모두 5칸에서 출발해요.',
      '**역할**: 라운드마다 공격, 방어1, 방어2를 돌아가며 맡아요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '카드 나누기', body: '공격은 무작위로 2장, 방어1과 방어2는 1장씩 받아요. 1장은 가운데에 뒤집어 놓고, 남은 2장은 쓰지 않아요.' },
      { title: '선언', body: '공격은 자기 카드 두 장의 합을 선언해요. 진실이어도, 거짓이어도 돼요.' },
      { title: '방어1의 선택', body: '방어1은 가운데 카드를 혼자 확인한 뒤 방어할지 포기할지 정해요.' },
      { title: '방어2의 선택', body: '방어2도 방어할지 포기할지 정해요.' },
      { title: '대결', body: '아무도 막지 않으면 공격이 이겨요. 한 명만 막으면 "막은 사람 카드 + 가운데 카드"와 공격의 합을 비교해 **큰 쪽**이 이겨요(같으면 공격 승). 두 명이 함께 막으면 두 방어 카드의 합과 공격의 합을 비교해 **작은 쪽**이 이겨요(같으면 방어 승).' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**공격**: 성공 +3칸, 실패 −2칸. 진실을 선언하고 이기면 1칸을 더 가요. 거짓 선언에는 벌칙이 없어요.',
      '**혼자 방어**: 성공 +3칸, 실패 −2칸.',
      '**함께 방어**: 성공하면 둘 다 +2칸, 실패하면 둘 다 −1칸.',
      '누군가 점수판 끝(20점)에 이르면 게임이 끝나고, 그때 점수가 가장 높은 사람이 그 회차의 최종 우승자예요. 상금은 100만 원이에요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '포기한 방어는 점수가 바뀌지 않아요.',
      '두 방어가 함께 막아 동시에 20점을 넘길 수 있어서, 규칙은 "20점에 먼저 닿은 사람"이 아니라 "그때 점수가 가장 높은 사람"이 이긴다고 정해요.',
      '플레이어끼리 자기 카드를 말해 주는 것은 허용돼요. 물론 거짓말일 수도 있어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '태세전환의 핵심은 **방어하는 사람 수에 따라 이기는 방향이 뒤집힌다**는 점이에요. 공격의 합이 크면 혼자 막기는 어렵지만, 둘이 함께 막으면 오히려 쉬워져요. 그래서 공격의 선언은 "얼마나 큰가"를 알리는 동시에, 방어가 몇 명 나설지를 유도하는 말이에요.' },
    { type: 'cards', items: [
      { title: '카드는 일곱 장뿐', body: '1이 셋, 2가 둘, 3이 둘이라 공격의 합은 2–6 사이예요. 방어1은 자기 카드와 가운데 카드까지 두 장을 알고, 방어2는 한 장만 알아요. 두 장을 아는 방어1이 가장 정확하게 확률을 계산할 수 있는 자리예요.' },
      { title: '진실 보너스의 딜레마', body: '진실을 말하고 이기면 한 칸을 더 가요. 그런데 진실을 말하면 방어가 정확히 대응할 수 있어요. 좋은 패일 때 진실, 애매한 패일 때 거짓이라는 패턴이 읽히면, 상대는 선언만 보고 패의 강약을 알게 돼요.' },
      { title: '어부지리 자리', body: '셋이 하는 게임이라, 두 사람이 서로 견제하는 사이 세 번째 사람이 조용히 점수를 쌓을 수 있어요. 함께 방어는 실패해도 −1칸이라 손해가 작으니, 앞선 사람을 견제하고 싶을 때 쓰기 좋은 선택이에요.' },
    ], columns: 1 },
    { type: 'p', text: '공격·방어 역할이 계속 돌아가서 한 라운드의 손익보다 **세 사람의 점수 차를 관리하는 것**이 중요해요. 앞선 사람이 공격할 때 두 사람이 함께 막아 끌어내리는 장면이 자연스럽게 반복돼요.' },
  ],
  similar: [
    { name: '블러프 (Bluff, 라이어스 다이스 변형)', players: '2–6명', alike: '숨긴 패를 바탕으로 선언하고, 상대는 그 선언을 믿을지 정해요.', differs: '주사위 개수를 선언하고, 역할이 공격·방어로 나뉘지 않아요.' },
    { name: '쿠 (Coup)', players: '2–6명', alike: '거짓 주장이 허용되고, 상대가 막을지 말지가 승부를 가르는 짧은 심리전이에요.', differs: '역할 카드의 능력을 쓰며, 영향력 두 장을 모두 잃으면 탈락해요.' },
  ],
}, {
  meta: {
    title: 'Turn the Tables rules — No Exit Game Room session 1 winners’ match',
    description: 'The rules of 태세전환 (Turn the Tables), session 1 winners’ match of No Exit Game Room: seven cards (1, 1, 1, 2, 2, 3, 3), one attacker and two defenders, declaring a total and bluffing, high wins against one defender and low against two, a bonus for an honest win, from 5 to 20.',
    keywords: ['No Exit Game Room', 'Turn the Tables', '태세전환', 'bluffing card game'],
  },
  title: 'Turn the Tables — No Exit Game Room session 1 winners’ match',
  name: 'Turn the Tables (태세전환)',
  lead: 'Three players rotate: one attacks, two defend. The attacker declares the total of two cards; each defender decides whether to block. Against one defender the higher total wins — against two, the lower.',
  summary: 'A three-player bluffing duel of declared totals, with attacker and defender roles rotating every round.',
  setup: [
    { type: 'list', items: [
      '**Players**: the three who came through the main match.',
      '**Cards**: three 1s, two 2s, two 3s — seven in all.',
      '**Track**: spaces 1–20; everyone starts on 5.',
      '**Roles**: attacker, defender 1 and defender 2 rotate each round.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Deal', body: 'The attacker gets two random cards, each defender one. One card goes face down in the centre; the last two are unused.' },
      { title: 'Declare', body: 'The attacker announces their two-card total — truthfully or not.' },
      { title: 'Defender 1', body: 'Defender 1 privately looks at the centre card, then defends or gives up.' },
      { title: 'Defender 2', body: 'Defender 2 defends or gives up.' },
      { title: 'Showdown', body: 'No defenders: the attacker wins. One defender: their card plus the centre card against the attack, **higher** wins (ties to the attacker). Two defenders: their two cards against the attack, **lower** wins (ties to the defenders).' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**Attacker**: +3 on success, −2 on failure; +1 more for winning after an honest declaration. Lying carries no penalty.',
      '**Lone defender**: +3 on success, −2 on failure.',
      '**Joint defenders**: +2 each on success, −1 each on failure.',
      'When anyone reaches the end of the track (20), the game ends and the highest score wins the session and ₩1,000,000.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'A defender who gives up does not move.',
      'Two joint defenders can pass 20 together, so the rule names the highest score at that moment, not the first to arrive.',
      'Players may tell each other their cards — truthfully or not.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'The key is that **the winning direction flips with the number of defenders**. A high attack is hard to block alone but easy to beat together, so the declaration both signals strength and steers how many will defend.' },
    { type: 'cards', items: [
      { title: 'Only seven cards', body: 'Attacks total 2–6. Defender 1 knows two cards (their own and the centre), defender 2 only one, so defender 1 is the seat that can calculate best.' },
      { title: 'The honesty bonus', body: 'An honest win moves one extra space, but honesty lets defenders respond precisely. If you tell the truth only with strong hands, your declarations give your hand away.' },
      { title: 'The third player’s gain', body: 'While two players check each other, the third can quietly gain. Joint defence costs only −1 when it fails, so it is a cheap way to drag down a leader.' },
    ], columns: 1 },
    { type: 'p', text: 'Because roles rotate, **managing the gaps between three scores** matters more than any one round. Two players teaming up to block the leader’s attack is a scene the game produces naturally.' },
  ],
  similar: [
    { name: 'Bluff (Liar’s Dice variant)', players: '2–6', alike: 'Declare from a hidden hand and others decide whether to believe it.', differs: 'You bid dice counts, and there are no attacker and defender roles.' },
    { name: 'Coup', players: '2–6', alike: 'A short bluffing game where false claims are legal and blocking decides it.', differs: 'You use role powers and are out after losing two influence cards.' },
  ],
});
