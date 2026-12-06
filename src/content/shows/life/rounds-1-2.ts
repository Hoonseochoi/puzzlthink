// Life's Game rounds 1–2: 사내 이해관계 and 회의실 예약 (round 1), 출근 엘리베이터 and 사무실 땅따먹기 (round 2).
import { lgGame } from './shared';

const R1 = { ko: '1–3화', en: 'Episodes 1–3' };
const R2 = { ko: '3–4화', en: 'Episodes 3–4' };

export const officeInterests = lgGame('office-interests', 'main', 1, R1, ['blackWhite', 'russianRoulette', 'indianPoker'], {
  meta: {
    title: '사내 이해관계 규칙 — Life’s Game 1회전 메인 게임, 불·물·나무·흙 상성 카드 대결',
    description: 'LG 웹예능 Life’s Game(라이프스 게임) 1회전 메인 게임 사내 이해관계의 규칙을 정리했어요. 불·물·나무·흙 카드의 순환 상성, 추첨하는 방어 카드와 세 장의 공격 카드, 숨기는 히든 카드, 크레딧으로 하는 카드 교체, 공격과 방어 승점, 3라운드 합산과 크레딧 보상까지.',
    keywords: ["Life's Game", '라이프스 게임', '라이프스게임', 'LG 서바이벌', '사내 이해관계', 'LG 웹예능'],
  },
  title: '사내 이해관계 — Life’s Game 1회전 메인 게임',
  name: '사내 이해관계',
  lead: '열두 명이 불·물·나무·흙 네 가지 카드로 서로를 몰래 공격해요. 방어 카드는 뽑기로 정해지고, 나머지 세 장으로 누구를 칠지 정해요. 상성이 맞으면 점수, 틀리면 감점이에요.',
  summary: '순환 상성의 네 원소 카드로 다른 사람을 몰래 공격해 점수를 모으는 12인 심리 게임.',
  setup: [
    { type: 'list', items: [
      '**인원**: 12명.',
      '**카드**: 불(결단력), 물(차가움), 나무(성장), 흙(포용력) 네 종류. 처음 더미는 종류마다 9장씩 36장이에요.',
      '**라운드**: 3라운드. 전략 시간은 1라운드 30분, 2·3라운드 20분이에요.',
      '**상성**: 불 < 물 < 흙 < 나무 < 불의 순환 관계예요. 이웃하지 않은 두 원소(불과 흙, 물과 나무)는 서로 "상보" 관계예요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '방어 카드 뽑기', body: '정해진 순서대로 마스터룸에 들어가 더미에서 한 장을 뽑아요. 이 카드가 이번 라운드 내 방어 카드예요. 뽑힌 방어 카드는 더미로 돌아가지 않아서, 더미는 36장 → 24장 → 12장으로 줄어요.' },
      { title: '공격 카드와 히든 카드', body: '방어 카드를 뺀 나머지 세 종류를 공격 카드로 받고, 그중 한 장을 마스터에게 내 "히든 카드"로 정해요. 히든 카드는 남에게 공개되지 않아요.' },
      { title: '공개 정보', body: '모두의 준비가 끝나면 이번 라운드에 가장 많이 뽑힌 방어 카드의 종류와 개수만 발표돼요.' },
      { title: '전략 시간', body: '서로 카드를 보여 줄 수는 있지만 바꾸거나 줄 수는 없어요.' },
      { title: '공격', body: '같은 순서로 마스터룸에 들어가 1분 안에 공격 카드로 다른 사람을 공격해요. 한 라운드에 같은 상대를 두 번 공격할 수 없고, 공격하지 않아도 돼요. 크레딧 1개를 내면 공격 카드 한 장과 방어 카드를 맞바꿀 수 있어요. 누가 누구를 무엇으로 쳤는지는 공개되지 않아요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '공격하거나 공격받을 때마다 두 카드의 상성으로 각자 점수를 얻어요. 이기는 상성 +2, 지는 상성 −1, 상보 관계 +1, 같은 카드 0이에요.',
      '3라운드 누적 점수 1위가 우승자, 최하위가 첫 번째 탈락 후보예요. 우승자는 자신과 최하위를 뺀 한 명을 두 번째 탈락 후보로 지목해요.',
      '1–6위는 크레딧을 받아요(4·2·2·1·1·1개).',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '2·3라운드 시작 전에는 각자 지난 라운드 점수를 공격 점수와 방어 점수로 나눠 확인할 수 있어요.',
      '마스터룸 입장 순서는 1라운드에는 시작 전 크레딧 게임 순위, 이후에는 직전 라운드 순서를 따라요.',
      '공격하지 않더라도 마스터룸에는 반드시 들어가야 하고, 남은 공격 카드는 반납해요.',
      '히든 카드가 점수 계산에 정확히 어떻게 쓰이는지는 정리에 따로 적혀 있지 않아요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '사내 이해관계의 핵심은 **공격받는 것도 점수가 될 수 있다**는 점이에요. 내 방어 카드가 상대 공격 카드를 이기는 상성이면, 공격당한 내가 +2를 얻고 공격한 쪽은 −1이에요. 그래서 공격은 상대의 방어 카드를 정확히 알 때만 이득이고, 모르면 오히려 상대에게 점수를 선물해요.' },
    { type: 'cards', items: [
      { title: '방어 카드를 보여 줄까', body: '전략 시간에 내 방어 카드를 보여 주면, 나를 이기는 카드를 가진 사람만 나를 공격하러 올 거예요. 반대로 숨기면 나를 치는 쪽도 위험을 져야 하니 공격이 줄어요. 다만 아무도 공격하지 않으면 내 점수도 오르지 않아요.' },
      { title: '줄어드는 더미', body: '뽑힌 방어 카드가 빠지므로, 라운드가 지날수록 남은 카드의 구성이 한쪽으로 쏠려요. 1라운드에 많이 나온 원소는 3라운드에 거의 남지 않아, 마지막 라운드에는 남의 방어 카드를 확률로 꽤 정확히 짐작할 수 있어요.' },
      { title: '상보 관계는 안전한 공격', body: '불과 흙, 물과 나무처럼 상보 관계면 공격한 쪽과 받은 쪽이 모두 +1이에요. 상대 방어 카드를 대충만 알아도 쓸 수 있는 "서로 좋은 공격"이라, 협력하는 사이끼리 점수를 나눠 올리는 통로가 돼요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '가위바위보 (확장판 RPSLS 등)', players: '2명', alike: '순환하는 상성으로 이기고 지는 손을 고르는 같은 구조예요.', differs: '동시에 내 한 번에 결판나고, 상대를 고르거나 숨기는 요소가 없어요.' },
    { name: '쿠 (Coup)', players: '2–6명', alike: '공격할 상대를 고르고, 상대가 무엇을 가졌는지 추측해야 해요.', differs: '역할 카드의 능력으로 행동하고, 영향력을 모두 잃으면 탈락해요.' },
  ],
}, {
  meta: {
    title: 'Office Interests rules — Life’s Game round 1 main game: fire, water, wood and earth',
    description: 'The rules of Office Interests (사내 이해관계), round 1 main game of LG’s web show Life’s Game: a fire–water–earth–wood cycle, a drawn defence card and three attack cards, a hidden card, swapping with a credit, points for attacking and defending, three rounds and the credit rewards.',
    keywords: ["Life's Game", 'LG survival show', 'Office Interests', 'Korean web show games'],
  },
  title: 'Office Interests — Life’s Game round 1 main game',
  name: 'Office Interests (사내 이해관계)',
  lead: 'Twelve players secretly attack each other with fire, water, wood and earth cards. Your defence card is drawn at random; the other three decide whom you hit. The right matchup scores, the wrong one costs.',
  summary: 'A twelve-player game of secret attacks with four elements in a cycle of advantages.',
  setup: [
    { type: 'list', items: [
      '**Players**: 12.',
      '**Cards**: fire, water, wood and earth — 36 at first, nine of each.',
      '**Rounds**: three; strategy time is 30 minutes in round 1, 20 after.',
      '**Matchups**: a cycle — fire < water < earth < wood < fire. Non-adjacent elements (fire and earth, water and wood) are “complementary”.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Draw a defence', body: 'In order, each draws one card in the master room — their defence card for the round. Drawn defence cards are removed, so the pile goes 36 → 24 → 12.' },
      { title: 'Attack and hidden cards', body: 'Take the other three elements as attack cards and lodge one with the master as your hidden card, unseen by others.' },
      { title: 'Public information', body: 'Only the most-drawn defence element and its count are announced.' },
      { title: 'Strategy time', body: 'Cards may be shown, never traded or given.' },
      { title: 'Attack', body: 'In the same order, take one minute in the master room to attack others with attack cards — never the same player twice in a round, and not at all if you prefer. A credit swaps one attack card with your defence card. Attacks are never made public.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'Every attack scores both sides by matchup: winning +2, losing −1, complementary +1, identical 0.',
      'After three rounds the top scorer wins and the lowest is the first elimination candidate; the winner names one other player as the second candidate.',
      'Places 1–6 earn credits (4, 2, 2, 1, 1, 1).',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Before rounds 2 and 3 everyone sees their previous score split into attack and defence points.',
      'Master-room order follows the opening credit game in round 1, then the previous round’s order.',
      'Everyone must enter the master room even without attacking; unused attack cards are returned.',
      'Exactly how the hidden card figures in scoring is not written down.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'The key is that **being attacked can score**. If your defence beats the attacking card, you gain +2 and the attacker loses 1. Attacks pay only when you know the target’s defence; guess wrong and you hand them points.' },
    { type: 'cards', items: [
      { title: 'Show your defence?', body: 'Reveal it and only players whose cards beat it will come for you; hide it and attackers take a risk, so fewer come. But with no attacks your score does not move either.' },
      { title: 'A shrinking pile', body: 'Drawn defences leave the pile, so the mix skews each round. Elements common in round 1 are scarce by round 3, when others’ defences can be estimated quite accurately.' },
      { title: 'Complementary attacks are safe', body: 'Fire on earth or water on wood gives both sides +1 — a mutually beneficial attack that allies can use to raise each other’s scores.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Rock-paper-scissors (and extended versions)', players: '2', alike: 'A cycle of advantages decides each clash.', differs: 'Simultaneous and one-shot; no choosing targets or hiding cards.' },
    { name: 'Coup', players: '2–6', alike: 'Choose whom to attack while guessing what they hold.', differs: 'Role powers drive actions, and losing all influence knocks you out.' },
  ],
});

export const meetingRooms = lgGame('meeting-room-booking', 'death', 1, R1, ['nemoCount', 'hexagon', 'binairo'], {
  meta: {
    title: '회의실 예약 규칙 — Life’s Game 1회전 생존 게임, 30초 기억으로 회의 잡기',
    description: 'Life’s Game(라이프스 게임) 1회전 생존 게임 회의실 예약의 규칙을 정리했어요. 30초 동안만 보이는 팀·시간·장소 9칸, 알파벳으로 하는 "팀-시간-장소" 선언, 성공 +2·실패 −1, 겹치는 예약과 실패 조건, 5라운드 합산까지.',
    keywords: ["Life's Game", '라이프스 게임', '회의실 예약', 'LG 서바이벌', '기억력 게임'],
  },
  title: '회의실 예약 — Life’s Game 1회전 생존 게임',
  name: '회의실 예약',
  lead: '팀 이름, 시간, 장소가 적힌 아홉 칸이 30초 동안만 보여요. 그다음엔 알파벳만 보이는 판에서, 겹치지 않게 회의 일정을 번갈아 잡아야 해요.',
  summary: '30초 동안 본 팀·시간·장소 칸을 기억해 겹치지 않는 회의를 번갈아 잡는 1:1 기억·논리 대결.',
  setup: [
    { type: 'list', items: [
      '**인원**: 탈락 후보 2명.',
      '**판**: 앞면에 A–I 알파벳, 뒷면에 팀명·시간·장소가 적힌 9칸. 팀명은 빨강, 장소는 노랑, 시간은 파랑 배경이에요.',
      '**라운드**: 5라운드.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '기억', body: '라운드가 시작되면 판의 뒷면이 30초 동안 공개돼요.' },
      { title: '예약 선언', body: '번갈아 30초 안에 "팀명-시간-장소" 순서로 알파벳 세 개를 말해 회의를 예약해요. 시간 안에 못 하면 점수 없이 차례가 넘어가요.' },
      { title: '판정', body: '예약에 성공하면 +2점, 실패하면 −1점이에요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '5라운드 뒤 점수가 높은 사람이 이겨 크레딧 2개를 받고 2회전에 올라가요. 진 사람은 탈락해요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '**실패가 되는 경우**: 선언 순서가 팀명-시간-장소가 아닐 때, 이미 예약된 시간과 장소를 고를 때, 같은 팀이 같은 시간에 이미 다른 장소에 예약돼 있을 때, 라운드별 주의 사항을 어겼을 때예요.',
      '특정 라운드부터는 배경색이 모두 흰색이 되어, 어느 칸이 팀·시간·장소인지도 기억해야 해요. 팀·시간·장소의 개수가 각각 3개가 아닐 수도 있어요.',
      '더 이상 예약할 수 없거나 한 사람이 다섯 번 실패하면 그 라운드가 끝나요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '회의실 예약은 **기억력 위에 일정 짜기 논리를 얹은 게임**이에요. 30초 안에 아홉 칸의 내용과 위치를 외우고, 이미 잡힌 예약을 떠올리며 남은 가능한 조합을 계산해야 해요.' },
    { type: 'cards', items: [
      { title: '가능한 예약은 빠르게 줄어요', body: '시간과 장소의 조합이 한 번 쓰이면 다시 못 쓰고, 한 팀은 같은 시간에 한 곳에만 있을 수 있어요. 판이 작아서 몇 번만 예약해도 남은 선택지가 몇 개 안 돼요. 마지막 남은 안전한 예약을 누가 가져가느냐가 점수 차를 만들어요.' },
      { title: '틀릴 바엔 넘기기', body: '실패는 −1, 시간 초과는 0이라, 확신이 없을 때는 차라리 시간을 넘기는 편이 나아요. 다섯 번 실패하면 라운드가 끝나는 규칙도 있어, 무리한 선언은 상대에게만 좋은 일이에요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '메모리 (Concentration)', players: '1명 이상', alike: '잠깐 본 칸의 위치와 내용을 기억해 맞혀요.', differs: '짝 맞추기만 하고, 일정 충돌 같은 논리 조건이 없어요.' },
  ],
}, {
  meta: {
    title: 'Meeting Room Booking rules — Life’s Game round 1 survival game',
    description: 'The rules of Meeting Room Booking (회의실 예약), round 1 survival game of Life’s Game: nine squares of teams, times and places shown for 30 seconds, booking by calling letters in team–time–place order, +2 or −1, what counts as a clash, and five rounds.',
    keywords: ["Life's Game", 'Meeting Room Booking', 'LG survival show', 'memory game'],
  },
  title: 'Meeting Room Booking — Life’s Game round 1 survival game',
  name: 'Meeting Room Booking (회의실 예약)',
  lead: 'Nine squares of team names, times and places are shown for 30 seconds. Then, with only letters visible, the two players take turns booking meetings without clashes.',
  summary: 'A one-on-one memory-and-logic duel: remember 30 seconds of teams, times and places and book meetings that do not clash.',
  setup: [
    { type: 'list', items: [
      '**Players**: the two elimination candidates.',
      '**Board**: nine squares lettered A–I, with a team, a time or a place on the back (red, blue and yellow backgrounds).',
      '**Rounds**: five.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Memorise', body: 'The backs are shown for 30 seconds.' },
      { title: 'Book', body: 'Taking turns, within 30 seconds, call three letters in team–time–place order to book a meeting; running out of time passes with no score.' },
      { title: 'Result', body: 'A valid booking scores +2; an invalid one −1.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['The higher score after five rounds wins two credits and goes through; the loser is eliminated.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      '**Invalid bookings**: wrong order; a time and place already booked; the team already booked elsewhere at that time; breaking a round-specific warning.',
      'From a certain round all backgrounds turn white, so you must also remember which squares are teams, times or places; counts need not be three each.',
      'A round ends when nothing more can be booked or someone fails five times.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Meeting Room Booking puts **scheduling logic on top of memory**: remember nine squares in thirty seconds, then keep track of what is booked and what remains possible.' },
    { type: 'cards', items: [
      { title: 'Options vanish fast', body: 'Each time–place pair can be used once and a team can be in one place at a time, so the small board runs out quickly. Who takes the last safe booking makes the difference.' },
      { title: 'Pass rather than miss', body: 'A miss is −1 and a timeout 0, so when unsure, let the clock run. With five misses ending the round, reckless calls only help the opponent.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Concentration (Memory)', players: '1+', alike: 'Remember briefly shown squares and their contents.', differs: 'Only pairs are matched; no scheduling conflicts.' },
  ],
});

export const elevator = lgGame('commute-elevator', 'main', 2, R2, ['heavy13', 'blackWhite', 'goldSilverBronze'], {
  meta: {
    title: '출근 엘리베이터 규칙 — Life’s Game 2회전 메인 게임, 가벼운 엘리베이터가 올라간다',
    description: 'Life’s Game(라이프스 게임) 2회전 메인 게임 출근 엘리베이터의 규칙을 정리했어요. 0·0·1·1·1·2·2 직원 피스, 두 엘리베이터에 몰래 태우기, 숫자 합이 작은 쪽이 출근 성공, 피스 숫자+1의 승점, 크레딧으로 숫자 올리기, 공개되는 정보와 크레딧 보상까지.',
    keywords: ["Life's Game", '라이프스 게임', '출근 엘리베이터', 'LG 서바이벌', '소수결 게임'],
  },
  title: '출근 엘리베이터 — Life’s Game 2회전 메인 게임',
  name: '출근 엘리베이터',
  lead: '두 대의 엘리베이터에 각자 숫자가 적힌 직원 피스를 몰래 태워요. 숫자 합이 작은, 더 가벼운 엘리베이터만 올라가 출근에 성공하고, 그 피스의 주인만 점수를 얻어요.',
  summary: '0–2 숫자 피스를 두 엘리베이터에 몰래 태워, 합이 작은 쪽에 탄 사람만 점수를 얻는 11인 눈치 게임.',
  setup: [
    { type: 'list', items: [
      '**인원**: 생존자 11명.',
      '**직원 피스**: 각자 7개. 0이 2개, 1이 3개, 2가 2개예요. 피스는 서로 자유롭게 주고받을 수 있어요.',
      '**라운드**: 3라운드, 라운드마다 전략 시간 25분.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '배치', body: '정해진 순서대로 마스터룸에 들어가 1분 안에 A·B 엘리베이터에 피스를 태워요. 몇 개를 태우든, 하나도 안 태우든, 양쪽에 나눠 태우든 자유예요. 낸 피스는 돌려받지 못해요.' },
      { title: '숫자 올리기', body: '2·3라운드에는 크레딧 1개로 피스 숫자를 올릴 수 있어요(한 피스 +1, 한 피스 +2, 두 피스 각 +1 중 하나, 라운드당 한 번, 4 이상은 불가).' },
      { title: '출근', body: '두 엘리베이터의 숫자 합을 비교해 **합이 작은 쪽**이 올라가요. 합이 같으면 피스 개수가 적은 쪽, 그것도 같으면 거수로 정해요.' },
      { title: '공개', body: '라운드가 끝나면 엘리베이터별 피스 개수, 각자 남은 피스 개수, 각자의 라운드 점수와 순위가 공개돼요. 피스의 숫자 구성과 누적 점수는 공개되지 않아요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '출근에 성공한 엘리베이터에 내 피스가 있으면, 피스마다 **(적힌 숫자 + 1)점**을 얻어요.',
      '3라운드 누적 1위가 우승자, 최하위가 탈락 후보예요. 우승자는 한 명을 더 탈락 후보로 지목해요.',
      '1–6위는 크레딧을 받아요(3·2·2·1·1·1개).',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '입장 순서는 1라운드에는 크레딧이 많은 순, 이후에는 직전 라운드 점수가 높은 순이에요.',
      '피스를 끝까지 남겨도 점수에는 영향이 없어요. 아무것도 내지 않아도 마스터룸에는 들어가야 해요.',
      '라운드 순위가 같으면, 더 많은 피스로 점수를 얻은 사람이 위예요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '출근 엘리베이터는 **가벼워야 이기는데, 무거울수록 점수가 큰** 게임이에요. 2 피스는 성공하면 3점이지만 엘리베이터를 무겁게 만들어 실패 확률을 높여요. 0 피스는 1점뿐이지만 엘리베이터를 전혀 무겁게 하지 않아요.' },
    { type: 'cards', items: [
      { title: '0 피스는 공짜 승차권', body: '0은 합을 바꾸지 않으니 양쪽 엘리베이터에 하나씩 태우면 어느 쪽이 올라가든 1점을 챙겨요. 그래서 0 피스의 가치가 겉보기보다 커요. 피스를 주고받을 수 있으니, 0을 모으려는 거래가 생겨요.' },
      { title: '개수는 보이고 숫자는 안 보여요', body: '공개되는 것은 엘리베이터별 피스 개수뿐이라, 같은 개수라도 0이 많은지 2가 많은지는 몰라요. 라운드마다 "누가 몇 점을 얻었나"를 보고 숫자 구성을 거꾸로 추리해야 해요.' },
      { title: '다수 연합의 딜레마', body: '여럿이 한 엘리베이터에 몰기로 약속하면 그쪽이 무거워져 반대편이 올라가요. 그래서 크게 뭉친 연합일수록 실패하기 쉽고, 나머지는 소수 쪽에 조용히 타는 쪽이 유리해요. 마지막 순서로 들어가는 사람이 가장 많은 것을 알아요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '엘 파로 바 문제 (소수 게임)', players: '여러 명', alike: '사람이 적은 쪽을 고른 사람만 이득을 보는 소수결 구조예요.', differs: '선택만 있고, 숫자 무게나 점수 차등이 없어요.' },
    { name: '6 니무트 (6 nimmt!)', players: '2–10명', alike: '모두 동시에 카드를 내고, 남들이 무엇을 냈는지에 따라 내 결과가 정해져요.', differs: '줄에 카드를 이어 놓고, 여섯 번째가 되면 벌점을 가져가요.' },
  ],
}, {
  meta: {
    title: 'Commute Elevator rules — Life’s Game round 2 main game: the lighter lift goes up',
    description: 'The rules of Commute Elevator (출근 엘리베이터), round 2 main game of Life’s Game: worker pieces 0, 0, 1, 1, 1, 2, 2, secretly loaded into two elevators, the lighter total rises, each piece scoring its number plus one, credits to raise numbers, what is revealed and the credit rewards.',
    keywords: ["Life's Game", 'Commute Elevator', 'LG survival show', 'minority game'],
  },
  title: 'Commute Elevator — Life’s Game round 2 main game',
  name: 'Commute Elevator (출근 엘리베이터)',
  lead: 'Players secretly load numbered worker pieces into two elevators. Only the lighter one — the smaller total — rises, and only the owners of pieces aboard it score.',
  summary: 'An eleven-player guessing game: load 0–2 pieces into two lifts; only those in the lighter lift score.',
  setup: [
    { type: 'list', items: [
      '**Players**: the eleven survivors.',
      '**Worker pieces**: seven each — two 0s, three 1s, two 2s; freely tradeable.',
      '**Rounds**: three, each with 25 minutes of strategy.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Load', body: 'In order, take one minute in the master room to put pieces in elevator A and/or B — any number, none, or both. Placed pieces cannot be taken back.' },
      { title: 'Raise numbers', body: 'In rounds 2 and 3, one credit raises numbers once per round: one piece +1, one piece +2, or two pieces +1 each, never to 4 or more.' },
      { title: 'Commute', body: 'The elevator with **the smaller total** rises; if equal, the one with fewer pieces; if still equal, a show of hands decides.' },
      { title: 'Reveal', body: 'Piece counts per elevator, everyone’s remaining piece count, and each player’s round score and rank are announced; the numbers and running totals are not.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'Each of your pieces in the rising elevator scores **its number + 1**.',
      'After three rounds the top total wins and the lowest is the candidate; the winner names a second candidate.',
      'Places 1–6 earn credits (3, 2, 2, 1, 1, 1).',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Order is by credits in round 1, then by the previous round’s score.',
      'Unused pieces do not affect the score; everyone must enter the master room regardless.',
      'Tied round ranks go to whoever scored with more pieces.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Commute Elevator rewards **weight you are trying to avoid**: a 2 scores 3 if it rides up but makes its elevator heavier, while a 0 scores only 1 but weighs nothing.' },
    { type: 'cards', items: [
      { title: 'A zero is a free ticket', body: 'Zeros never change a total, so one in each elevator guarantees a point whichever rises. That makes zeros worth more than they look, and trading for them follows.' },
      { title: 'Counts show, numbers do not', body: 'Only piece counts per elevator are revealed, so the same count could be zeros or twos. Who scored how much is the clue for working backwards.' },
      { title: 'The majority’s dilemma', body: 'If many agree to load one elevator, it gets heavy and the other rises. Big alliances fail easily, and quietly riding the minority side pays; the last player in knows the most.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'El Farol bar problem (minority game)', players: 'Many', alike: 'Only those who pick the less crowded option gain.', differs: 'A pure choice, without weights or graded scores.' },
    { name: '6 nimmt!', players: '2–10', alike: 'Everyone plays at once and your outcome depends on what others played.', differs: 'Cards extend rows, and the sixth card takes penalty points.' },
  ],
});

export const officeTerritory = lgGame('office-territory', 'death', 2, R2, ['hexagon', 'wallgo', 'flipOmok'], {
  meta: {
    title: '사무실 땅따먹기 규칙 — Life’s Game 2회전 생존 게임, 육각 판에 칩을 뿌리며 이동',
    description: 'Life’s Game(라이프스 게임) 2회전 생존 게임 사무실 땅따먹기의 규칙을 정리했어요. 육각형 61칸(이동 불가 7, 5점 6, 3점 24, 2점 24), 칩 21개를 두 더미로 나눠 놓기, 한 방향으로 칩을 하나씩 내려놓으며 이동, 더 이상 움직일 수 없을 때의 점수 계산, 3판 2선승까지.',
    keywords: ["Life's Game", '라이프스 게임', '사무실 땅따먹기', '육각형 보드게임', 'LG 서바이벌'],
  },
  title: '사무실 땅따먹기 — Life’s Game 2회전 생존 게임',
  name: '사무실 땅따먹기',
  lead: '육각형 61칸 판에서 칩 더미를 한 방향으로 밀어, 지나가는 칸마다 칩을 하나씩 내려놓아요. 칩이 놓인 칸은 내 사무실이에요. 더 비싼 칸을 더 많이 차지하면 이겨요.',
  summary: '육각 판에서 칩 더미를 한 방향으로 뿌리며 칸을 차지하는 1:1 영역 게임. 3판 2선승이에요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 탈락 후보 2명.',
      '**판**: 육각형 61칸. 이동 불가 칸 7개, 5점 칸 6개, 3점 칸 24개, 2점 칸 24개.',
      '**칩**: 각자 21개(노랑은 R&D팀, 초록은 마케팅팀).',
      '**선**: 1라운드는 지목된 탈락 후보가, 이후에는 직전 라운드 패자가 정해요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '칩 배치', body: '선이 칩 21개를 두 더미로 마음대로 나눠 그중 한 더미를 원하는 칸에 놓아요. 후는 자기 칩을 두 더미로 나눠 둘 다 놓아요. 마지막으로 선이 남은 더미를 놓아요. 더미마다 3분 안에 놓아야 해요.' },
      { title: '칩 이동', body: '내 차례에 더미 하나를 골라 한 방향으로 움직이며, 지나가는 칸마다 칩을 하나씩 내려놓아요. 몇 칸을 가든 자유이고 중간에 멈춰도 돼요.' },
      { title: '막힘', body: '이미 칩이 있는 칸, 이동 불가 칸, 판 밖으로는 갈 수 없어요. 1분 안에 이동을 마치지 못하면 그 라운드를 져요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '두 사람 모두 더 이상 움직일 수 없으면 라운드가 끝나고, 내 칩이 놓인 칸의 점수를 더해 높은 쪽이 이겨요.',
      '3라운드 중 두 라운드를 먼저 이기면 생존 게임 승리예요. 이긴 사람은 크레딧 2개를 받고, 진 사람은 탈락해요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '출발 칸에 남는 칩의 처리 같은 세부는 정리에 적혀 있지 않아요.',
      '판의 정확한 점수 칸 배치는 방송 화면에 나왔지만 이 페이지에는 옮기지 않았어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '사무실 땅따먹기는 **이동하며 흔적으로 땅을 남기는 영역 게임**이에요. 칩 하나가 칸 하나라, 큰 더미는 멀리 많은 칸을 차지할 수 있지만 한 방향으로만 움직여요.' },
    { type: 'cards', items: [
      { title: '더미 나누기가 첫 수예요', body: '21개를 두 더미로 나누는 방식이 전략의 뼈대예요. 큰 더미 하나와 작은 더미 하나로 나누면 큰 더미로 길게 차지하고 작은 더미로 막을 수 있어요. 후는 선의 첫 더미를 본 뒤 두 더미를 한꺼번에 놓고, 선은 그 둘을 보고 마지막 더미를 놓아요.' },
      { title: '길을 막는 것이 곧 점수', body: '칩이 놓인 칸은 다시 지나갈 수 없어, 상대 더미 앞으로 내 칩 줄을 그으면 상대의 이동 경로가 끊겨요. 5점 칸이 여섯 개뿐이라 그쪽으로 가는 길을 먼저 막는 다툼이 생겨요.' },
      { title: '멈추는 용기', body: '끝까지 미끄러질 필요는 없어요. 좋은 칸 앞에서 멈춰 다음 차례에 방향을 바꿀 수 있게 남겨 두는 것이, 한 번에 다 쓰는 것보다 나을 때가 많아요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '헤이, 그건 내 물고기야! (Hey, That’s My Fish!)', players: '2–4명', alike: '육각 타일 판에서 한 방향으로 움직이며 칸을 차지하고 상대의 길을 막아요.', differs: '펭귄 말이 지나온 타일을 가져가며 판이 줄어들고, 칩을 뿌리지 않아요.' },
    { name: '만칼라 (Mancala)', players: '2명', alike: '더미를 들어 한 칸에 하나씩 내려놓으며 나아가요.', differs: '구멍이 정해진 원형 경로를 돌고, 상대 돌을 잡아요.' },
  ],
}, {
  meta: {
    title: 'Office Territory rules — Life’s Game round 2 survival game',
    description: 'The rules of Office Territory (사무실 땅따먹기), round 2 survival game of Life’s Game: a 61-hex board (7 blocked, 6 worth 5, 24 worth 3, 24 worth 2), 21 chips split into two stacks, moving a stack in one direction dropping one chip per space, scoring when nobody can move, best of three.',
    keywords: ["Life's Game", 'Office Territory', 'LG survival show', 'hex territory game'],
  },
  title: 'Office Territory — Life’s Game round 2 survival game',
  name: 'Office Territory (사무실 땅따먹기)',
  lead: 'On a board of 61 hexes, push a stack of chips in a straight line, dropping one chip on each space it passes. Every chip marks an office; claim more valuable spaces than your opponent.',
  summary: 'A one-on-one hex territory game: spread chip stacks in straight lines to claim spaces. Best of three.',
  setup: [
    { type: 'list', items: [
      '**Players**: the two candidates.',
      '**Board**: 61 hexes — 7 blocked, 6 worth 5, 24 worth 3, 24 worth 2.',
      '**Chips**: 21 each (yellow R&D, green marketing).',
      '**First player**: chosen by the nominated candidate in game 1, then by the previous loser.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Placing', body: 'The first player splits 21 chips into two stacks and places one. The second splits theirs and places both. The first then places their other stack. Three minutes per stack.' },
      { title: 'Moving', body: 'On your turn, move one stack in a single direction, dropping one chip on each space it passes; go as far as you like or stop early.' },
      { title: 'Blocked', body: 'You cannot enter occupied or blocked spaces or leave the board. Taking over a minute loses the game.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'When neither player can move, add the values of the spaces holding your chips; the higher total wins the game.',
      'Two games out of three win the survival game and two credits; the loser is eliminated.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Details such as what happens on a stack’s starting space are not written down.',
      'The exact layout of values was shown on air but is not reproduced here.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'This is **a territory game of moving and leaving trails**. One chip claims one space, so a big stack can travel far and claim a lot — but only in a straight line.' },
    { type: 'cards', items: [
      { title: 'The split is the first move', body: 'How you divide 21 chips shapes everything: one big stack to claim long lines and one small to block. The second player places both stacks after seeing the first player’s opening.' },
      { title: 'Blocking is scoring', body: 'Occupied spaces cannot be crossed, so a line of your chips in front of an enemy stack cuts its route. With only six 5-point spaces, the race to wall off their approaches starts early.' },
      { title: 'Knowing when to stop', body: 'You need not slide to the end. Stopping in front of good spaces to change direction next turn often beats spending a stack all at once.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Hey, That’s My Fish!', players: '2–4', alike: 'Move in straight lines over hexes, claim spaces and cut off opponents.', differs: 'Penguins take the tiles they leave, shrinking the board; no chip trails.' },
    { name: 'Mancala', players: '2', alike: 'Pick up a stack and drop one piece per space as you go.', differs: 'Pits run in a fixed loop and you capture opposing stones.' },
  ],
});
