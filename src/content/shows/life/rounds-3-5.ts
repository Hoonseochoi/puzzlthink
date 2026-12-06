// Life's Game rounds 3–5: 회사 매출 경쟁 and 팀 예산 확보 (round 3), 신사업 레이스 and 구조 분석 설계 (round 4),
// and the final game 콤비네이션 베팅 (round 5).
import { lgGame } from './shared';

const R3 = { ko: '5–7화', en: 'Episodes 5–7' };
const R4 = { ko: '7–9화', en: 'Episodes 7–9' };
const R5 = { ko: '9–10화', en: 'Episodes 9–10' };

export const salesRace = lgGame('company-sales-race', 'main', 3, R3, ['timeAuction', 'hiddenWordLiar', 'goldSilverBronze'], {
  meta: {
    title: '회사 매출 경쟁 규칙 — Life’s Game 3회전 메인 게임, 스파이가 섞인 5:5 프로젝트 입찰',
    description: 'Life’s Game(라이프스 게임) 3회전 메인 게임 회사 매출 경쟁의 규칙을 정리했어요. 알파·베타 두 회사와 각 회사의 스파이, 1–9 숫자 카드 입찰, 회의실 세 곳과 독방, 다섯 색 일반 프로젝트와 하양·검정 특수 프로젝트, 8개를 넘으면 줄어드는 수익표, 상위 두 색만 수익이 되는 정산까지.',
    keywords: ["Life's Game", '라이프스 게임', '회사 매출 경쟁', '스파이 게임', 'LG 서바이벌'],
  },
  title: '회사 매출 경쟁 — Life’s Game 3회전 메인 게임',
  name: '회사 매출 경쟁',
  lead: '열 명이 알파와 베타 두 회사의 영업팀으로 나뉘어 숫자 카드로 프로젝트를 따내요. 그런데 각 회사에는 상대 회사의 승리를 바라는 스파이가 한 명씩 숨어 있어요.',
  summary: '1–9 카드로 색깔 프로젝트를 입찰하는 5:5 팀전. 각 팀에 숨은 스파이의 수주는 두 배로 계산돼요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 10명. 몰래 역할 카드를 뽑아 알파 직원 4명, 베타 직원 4명, 알파 스파이 1명, 베타 스파이 1명이 돼요.',
      '**스파이**: 겉으로는 자기 회사 소속이지만, 상대 회사가 이겨야 함께 이겨요.',
      '**숫자 카드**: 각자 1–9 한 벌. 바꾸거나 줄 수 없어요.',
      '**진행**: 4분기, 분기마다 2라운드씩 모두 8라운드.',
      '**프로젝트 69개**: 빨강·노랑·초록·파랑·보라 일반 프로젝트 각 9개, 하양·검정 특수 프로젝트 각 12개.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '방 배정', body: '분기마다 전략 시간 뒤, 팀별로 합의해 1번 회의실(팀당 2명), 2번·3번 회의실(팀당 1명), 독방(팀당 1명)에 들어가요. 같은 방 사람끼리는 대화할 수 있고, 독방은 아무와도 말할 수 없어요. 짝수 라운드에는 3번 회의실과 독방의 사람이 바뀌어요.' },
      { title: '입찰', body: '1번, 2번, 3번 회의실 순서로 마스터룸에 들어가요. 숫자 카드 한 장을 동시에 내, 높은 숫자를 낸 사람부터 프로젝트를 골라 가요. 같으면 남은 카드 합이 큰 쪽, 그것도 같으면 지난 메인 게임 순위가 높은 쪽이 먼저예요.' },
      { title: '프로젝트가 흘러가는 길', body: '1번 회의실은 무작위로 뽑힌 3개 중에서 골라요. 이어서 새로 뽑힌 5개 중 3개가 2번 회의실로, 2번 회의실에서 남은 것과 새로 고른 2개가 3번 회의실로 넘어가요. 마지막에 남은 하나는 버려져요. 입찰을 포기한 사람이나 두 번째 입찰자가 다음 방으로 보낼 프로젝트를 고르고, 크레딧으로 후보를 늘릴 수 있어요.' },
      { title: '특수 프로젝트', body: '하양은 원하는 일반 색 하나로 바꿔 내 회사에 더하고, 검정은 원하는 일반 색 하나로 바꿔 상대 회사에 떠넘겨요.' },
      { title: '분기 공지', body: '분기가 끝날 때마다 각 회사에 자기 회사가 가장 많이 가진 색과 그 개수를 알려 줘요.' },
    ] },
  ],
  win: [
    { type: 'table', head: ['한 색의 개수', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12+'], rows: [
      ['금액(억)', '1', '4', '9', '16', '25', '32', '37', '40', '34', '28', '24', '20'],
    ] },
    { type: 'list', items: [
      '회사마다 **가장 많이 가진 두 색의 금액만 수익**이고, 나머지 세 색의 금액은 손해로 계산해요. 총수익이 높은 회사가 이겨요.',
      '스파이가 따낸 프로젝트는 모두 2배로 쳐요.',
      '각자의 기여도는 "수익이 된 색의 프로젝트 수 − 손해가 된 색의 프로젝트 수"예요. 이긴 회사는 기여도 순으로 크레딧을 받아요(3·2·2·1·1개).',
      '상대 회사를 이기게 한 스파이는 기여도와 상관없이 1위, 이 게임의 우승자예요. 자기 회사가 이긴 쪽의 스파이는 최하위 탈락 후보가 되고, 진 회사 직원 중 기여도 하위 3명이 함께 탈락 후보가 돼요. 모두 4명이에요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '1번 회의실에서 입찰 포기는 선착순 한 명만 할 수 있어요.',
      '프로젝트 개수가 같을 때는 빨강–노랑–초록–파랑–보라 순서를 우선으로 했다는 설명이 방송 밖에서 나왔어요. 기여도 동점의 처리는 확인되지 않았어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '회사 매출 경쟁의 수익표는 **많을수록 좋다가 8개를 넘으면 꺾여요**. 그래서 한 색을 끝없이 모으는 것보다 두 색을 7–8개로 맞추는 것이 이상적이고, 나머지 세 색은 손해라 아예 받지 않는 편이 나아요. 검정 프로젝트로 상대 회사의 주력 색을 9개 이상으로 밀어 올리는 것도 공격이 돼요.' },
    { type: 'cards', items: [
      { title: '스파이의 2배', body: '스파이가 따낸 프로젝트는 두 배라, 스파이는 자기 회사에 손해가 되는 색을 일부러 따거나 주력 색을 9개 너머로 밀어 넣어 큰 피해를 줄 수 있어요. 반대로 스파이를 찾아내면 그 사람의 입찰을 피해 갈 방을 배정해 피해를 줄일 수 있어요.' },
      { title: '1–9 카드는 한 번씩', body: '숫자 카드는 한 장씩만 있고 8라운드에 걸쳐 써야 해요. 높은 카드를 언제 쓰느냐가 "언제 원하는 색을 확실히 가져가느냐"예요. 같은 숫자일 때 남은 카드 합이 큰 쪽이 이기니, 큰 카드를 아끼는 것도 동점 대비가 돼요.' },
      { title: '공지 한 줄의 정보', body: '분기마다 자기 회사의 최다 색과 개수만 알려 주니, 회사 안에서도 누가 무엇을 땄는지 말로 확인해야 해요. 그 말이 거짓인 사람이 스파이일 가능성이 커요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '레지스탕스 (The Resistance)', players: '5–10명', alike: '팀 안에 상대 편을 돕는 숨은 사람이 있고, 행동 결과로 그 사람을 찾아요.', differs: '임무 성공·실패 투표로 진행되고, 경매나 수익 계산이 없어요.' },
    { name: '포 세일 (For Sale)', players: '3–6명', alike: '숫자 카드로 입찰해 높은 순서대로 물건을 가져가요.', differs: '개인전이고, 두 단계로 사고팔아 돈을 남겨요.' },
  ],
}, {
  meta: {
    title: 'Company Sales Race rules — Life’s Game round 3 main game: 5-v-5 bidding with spies',
    description: 'The rules of Company Sales Race (회사 매출 경쟁), round 3 main game of Life’s Game: companies Alpha and Beta each with a hidden spy, bidding with number cards 1–9, three meeting rooms and a solitary room, five colours of projects plus white and black specials, a revenue table that drops after eight, and only the top two colours counting as profit.',
    keywords: ["Life's Game", 'Company Sales Race', 'LG survival show', 'hidden spy game'],
  },
  title: 'Company Sales Race — Life’s Game round 3 main game',
  name: 'Company Sales Race (회사 매출 경쟁)',
  lead: 'Ten players form the sales teams of two companies, Alpha and Beta, and bid for projects with number cards. Each company also hides a spy who wants the other side to win.',
  summary: 'A 5-v-5 team game of bidding for coloured projects with cards 1–9; each team’s hidden spy counts double.',
  setup: [
    { type: 'list', items: [
      '**Players**: 10, drawing secret roles: four Alpha staff, four Beta staff, an Alpha spy and a Beta spy.',
      '**Spies**: nominally on their company, they win when the other company wins.',
      '**Number cards**: one set of 1–9 each, not tradeable.',
      '**Length**: four quarters of two rounds — eight rounds.',
      '**Projects (69)**: nine each of red, yellow, green, blue and purple; twelve each of special white and black.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Rooms', body: 'After each quarter’s strategy time, teams agree who goes to meeting room 1 (two per team), rooms 2 and 3 (one each) and the solitary room (one each, no talking). In even rounds room 3 and the solitary room swap.' },
      { title: 'Bidding', body: 'Rooms 1, 2 and 3 visit the master room in turn. Players play a number card simultaneously and pick projects from highest card down; ties go to the higher sum of remaining cards, then to the better previous main-game rank.' },
      { title: 'How projects flow', body: 'Room 1 picks from three random projects; from five newly drawn, three go to room 2; room 2’s leftover plus two newly chosen go to room 3; the last leftover is discarded. The player who passed in room 1, or room 2’s second bidder, chooses what moves on, and credits buy extra draws.' },
      { title: 'Specials', body: 'White becomes any normal colour for your own company; black becomes any normal colour dumped on the other company.' },
      { title: 'Quarterly notice', body: 'Each company is told its most-held colour and its count.' },
    ] },
  ],
  win: [
    { type: 'table', head: ['Count of a colour', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12+'], rows: [
      ['Value (×100 million won)', '1', '4', '9', '16', '25', '32', '37', '40', '34', '28', '24', '20'],
    ] },
    { type: 'list', items: [
      'Only a company’s **two largest colours count as revenue**; the other three count as losses. The higher total wins.',
      'Every project a spy wins counts double.',
      'Contribution = projects in revenue colours − projects in loss colours. The winning company is paid credits by contribution (3, 2, 2, 1, 1).',
      'The spy whose rival company won is first and wins the game regardless of contribution. The other spy is the last-place candidate, joined by the three lowest contributors of the losing company — four candidates.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Only one player in room 1, first come, may pass on bidding.',
      'Ties in colour counts were broken red–yellow–green–blue–purple according to an off-air explanation; ties in contribution are unconfirmed.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'The revenue table **rises, then bends after eight**. Two colours at seven or eight is ideal, and the other three are pure loss, so you would rather not take them at all. Using black projects to push a rival’s main colour past nine is an attack.' },
    { type: 'cards', items: [
      { title: 'The spy’s double', body: 'A spy’s projects count twice, so a spy can take loss colours on purpose or push a main colour past nine. Unmasking the spy lets a team assign rooms to keep them away from key bids.' },
      { title: 'Each card once', body: 'One set of 1–9 must last eight rounds; when you spend a high card is when you are sure of the colour you want. Ties go to the higher remaining sum, so saving big cards also guards ties.' },
      { title: 'One line of news', body: 'The quarterly notice gives only your company’s top colour, so teammates must report what they won — and whoever’s report does not add up may be the spy.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'The Resistance', players: '5–10', alike: 'A team hides someone helping the other side, found from the results of actions.', differs: 'Mission votes, no bidding or revenue.' },
    { name: 'For Sale', players: '3–6', alike: 'Bid with number cards and pick goods from the highest bid down.', differs: 'Individual play, buying then selling for money.' },
  ],
});

export const teamBudget = lgGame('team-budget', 'death', 3, R3, ['piggyBank', 'nemoCount', 'russianRoulette'], {
  meta: {
    title: '팀 예산 확보 규칙 — Life’s Game 3회전 생존 게임, 2:2 만칼라',
    description: 'Life’s Game(라이프스 게임) 3회전 생존 게임 팀 예산 확보의 규칙을 정리했어요. 2:2 팀전, 내 왼쪽 여섯 칸에서 큐브 더미를 들어 반시계 방향으로 하나씩 놓기, 내 집에 놓기, 추가 턴과 캡처, 라운드 끝 정산, 3판 2선승까지.',
    keywords: ["Life's Game", '라이프스 게임', '팀 예산 확보', '만칼라', 'LG 서바이벌'],
  },
  title: '팀 예산 확보 — Life’s Game 3회전 생존 게임',
  name: '팀 예산 확보',
  lead: '네 명이 두 팀으로 나뉘어 만칼라처럼 큐브 더미를 한 칸씩 뿌려요. 마지막 큐브가 내 집에 떨어지면 한 번 더, 빈칸에 떨어지면 이어진 칸의 큐브를 가져와요. 예산 큐브를 더 많이 모은 팀이 살아남아요.',
  summary: '만칼라식으로 큐브를 뿌리며 예산을 모으는 2:2 생존전. 진 팀 두 명이 함께 탈락해요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 탈락 후보 4명, 두 명씩 두 팀.',
      '**팀과 순서**: 메인 게임 순위가 가장 높은 사람이 팀과 선후공을 정해요. 2라운드부터는 직전 라운드 패배 팀이 정해요.',
      '**판**: 네 사람이 둘러앉은 판에 큐브 더미가 놓여 있고, 각자 자기 집이 있어요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '더미 고르기', body: '내 차례에 60초 안에, 내 왼쪽 여섯 칸 중 큐브 더미 하나를 골라요.' },
      { title: '뿌리기', body: '그 더미를 모두 들어 반시계 방향으로 한 칸에 하나씩 내려놓으며 나아가요. 길에 내 집이 있으면 내 집에도 하나 놓을 수 있지만, 다른 사람의 집에는 놓을 수 없어요.' },
      { title: '추가 턴', body: '마지막 큐브가 내 집에 떨어지면 한 번 더 해요.' },
      { title: '캡처', body: '마지막 큐브가 내 왼쪽 여섯 칸 중 빈칸에 떨어지면, 그 칸과 우리 팀 색 선으로 이어진 칸의 큐브를 모두 내 집으로 가져와요. 이어진 칸이 비어 있으면 캡처는 일어나지 않아요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '차례가 된 사람의 왼쪽 여섯 칸이 모두 비면 라운드가 끝나고, 각자 자기 왼쪽 세 칸의 큐브를 집으로 가져가요.',
      '팀원 둘의 큐브를 합쳐 많은 팀이 그 라운드를 이겨요. 3라운드 중 두 라운드를 먼저 이긴 팀이 살아남아 각자 크레딧 2개를 받고, 진 팀 두 명은 탈락해요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '판의 정확한 모양, 팀 색 선이 어떤 칸을 잇는지, 두 번째 차례의 사람에게 주어지는 큐브 하나 빼기·더하기 같은 특별 행동은 정리만으로는 분명하지 않아 자세히 옮기지 않았어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '팀 예산 확보는 고전 만칼라를 **네 명, 두 팀**으로 늘린 게임이에요. 내 차례 뒤에 상대 팀이 두는지, 내 팀원이 두는지에 따라 같은 수의 가치가 달라져요. 내가 남긴 빈칸이 다음 사람에게 캡처 기회가 될 수 있으니까요.' },
    { type: 'cards', items: [
      { title: '개수를 세는 게임', body: '더미의 큐브 수가 곧 몇 칸을 가는지라, 마지막 큐브가 어디에 떨어질지는 정확히 계산할 수 있어요. 추가 턴(내 집)과 캡처(빈칸)를 연달아 만들 수 있는 더미를 찾는 것이 핵심이에요.' },
      { title: '팀원에게 넘기는 판', body: '내 수가 끝난 뒤 판의 모양은 다음 사람이 이어받아요. 다음 차례가 팀원이라면 캡처하기 좋은 빈칸을 남겨 주고, 상대라면 빈칸을 메워 두는 식으로, 한 수가 두 사람의 수가 돼요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '만칼라 (칼라)', players: '2명', alike: '더미를 들어 한 칸에 하나씩 뿌리고, 마지막 돌이 내 저장소에 들어가면 한 번 더, 빈칸이면 잡기예요.', differs: '1:1이고 판이 두 줄이에요.' },
  ],
}, {
  meta: {
    title: 'Team Budget rules — Life’s Game round 3 survival game: two-a-side mancala',
    description: 'The rules of Team Budget (팀 예산 확보), round 3 survival game of Life’s Game: two teams of two, picking a cube pile from the six spaces to your left and sowing it counter-clockwise, dropping cubes in your own house, extra turns and captures, end-of-round collection and best of three.',
    keywords: ["Life's Game", 'Team Budget', 'mancala', 'LG survival show'],
  },
  title: 'Team Budget — Life’s Game round 3 survival game',
  name: 'Team Budget (팀 예산 확보)',
  lead: 'Four players in two teams sow piles of cubes like mancala. End in your own house and you go again; end in an empty space and you capture the linked spaces. The team with more budget cubes survives.',
  summary: 'A two-a-side mancala survival game; both players of the losing team are eliminated.',
  setup: [
    { type: 'list', items: [
      '**Players**: the four candidates, in two pairs.',
      '**Teams and order**: the best-ranked player picks teams and order; from round 2 the losing team chooses.',
      '**Board**: cube piles round a board the four players sit at, each with a house.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Choose a pile', body: 'Within 60 seconds, pick a pile from the six spaces to your left.' },
      { title: 'Sow', body: 'Lift it and drop one cube per space counter-clockwise. You may drop one in your own house as you pass, never in anyone else’s.' },
      { title: 'Extra turn', body: 'If your last cube lands in your house, take another turn.' },
      { title: 'Capture', body: 'If it lands in an empty space among your six, take that space and the spaces linked to it by your team’s coloured line; no capture if the linked spaces are empty.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'When the player to move has six empty spaces, the round ends and everyone collects the three spaces to their left.',
      'The pair with more cubes wins the round; the first pair to two wins survives with two credits each, and the losing pair is eliminated.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['The board shape, which spaces the team lines link, and a special action for the second player (removing or adding a cube) are not clear enough in the written rules to reproduce.'] },
  ],
  analysis: [
    { type: 'p', text: 'Team Budget stretches classic mancala to **four players in two teams**. The same sowing is worth more or less depending on whether a teammate or an opponent moves next, since the gaps you leave are capture chances for them.' },
    { type: 'cards', items: [
      { title: 'A counting game', body: 'A pile’s size is the distance it travels, so where the last cube lands can be calculated exactly. Finding piles that chain an extra turn into a capture is the heart of it.' },
      { title: 'Passing the board', body: 'The next player inherits your position. Leave a capture-ready gap for a teammate, fill it before an opponent — one move effectively plays for two.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Mancala (Kalah)', players: '2', alike: 'Sow piles one per space; a last stone in your store earns another turn, in an empty pit a capture.', differs: 'One on one, two rows.' },
  ],
});

export const newBusinessRace = lgGame('new-business-race', 'main', 4, R4, ['hitStay', 'timeAuction', 'goldSilverBronze'], {
  meta: {
    title: '신사업 레이스 규칙 — Life’s Game 4회전 메인 게임, 블루오션으로 갔다가 불황에서 도망쳐라',
    description: 'Life’s Game(라이프스 게임) 4회전 메인 게임 신사업 레이스의 규칙을 정리했어요. 세 가지 특성을 가진 회사 8개와 비밀리에 뽑는 내 회사, 2라운드 8턴, 1칸·2칸 이동 카드를 회사 아래에 놓기, 푸시, 4턴의 진출 수익과 5–8턴의 철수 수익, 왼쪽으로 다가오는 불황, 특성을 공유한 회사 수익의 2/3·1/3까지.',
    keywords: ["Life's Game", '라이프스 게임', '신사업 레이스', '레이스 보드게임', 'LG 서바이벌'],
  },
  title: '신사업 레이스 — Life’s Game 4회전 메인 게임',
  name: '신사업 레이스',
  lead: '여덟 명이 각자 비밀 회사를 하나씩 맡아, 모두가 함께 회사들을 움직여요. 앞 네 턴에는 블루오션을 향해 오른쪽으로, 뒤 네 턴에는 다가오는 불황을 피해 왼쪽으로 달려야 해요.',
  summary: '내 회사는 비밀, 이동 카드는 누구의 회사에든 놓을 수 있는 8인 레이스. 특성이 겹치는 회사의 수익도 나눠 받아요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 생존자 8명. 순서와 자기 회사를 추첨하고, 회사는 공개되지 않아요.',
      '**회사 8개**: A–H. 업무(R&D·마케팅), 고객(국내·해외), 근무 시간(낮·밤) 세 특성의 조합이 모두 달라요.',
      '**라운드**: 2라운드, 라운드마다 8턴. 1–4턴은 시장 진출, 5–8턴은 시장 철수 단계예요.',
      '**달리는 회사**: 라운드마다 4개. 무작위로 하나를 뽑고 특성이 모두 반대인 회사를 짝으로, 다시 하나를 뽑고 그 반대 회사를 짝으로 정해요. 2라운드에는 나머지 4개가 달려요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '이동 카드', body: '턴마다 모두 1칸 이동 카드와 2칸 이동 카드를 한 장씩 받아요. 1–4턴에는 크레딧 1개로 그 턴의 카드 한 장을 원하는 종류로 바꿀 수 있어요.' },
      { title: '카드 놓기', body: '차례가 되면 40초 안에 회사 하나와 방향을 정해, 그 회사 아래 이동판의 가장 위 빈칸에 카드를 놓아요. 순서는 1번→8번, 다시 8번→1번으로 돌고, 다음 턴에는 한 자리씩 밀려요. 16장이 모두 놓이면 턴이 끝나요.' },
      { title: '이동', body: '한 회사 아래에 세 번째 카드가 놓이면 그때까지의 방향을 합친 만큼 바로 움직이고, 네 번째 카드가 놓이면 그 카드만큼 또 움직여요.' },
      { title: '푸시', body: '이미 다른 회사가 있는 칸에 들어가면 원래 있던 회사가 오른쪽으로 한 칸 밀려나요. 연쇄로 밀릴 수 있지만, 1–3번 칸(No Push Zone)에서는 밀리지 않아요. 트랙은 16칸이고, 왼쪽 끝은 Safe Zone이에요.' },
      { title: '불황 (5–8턴)', body: '철수 단계에는 "불황"이 오른쪽에서 왼쪽으로 다가와요. 턴마다 (그 턴의 한 줄 카드 방향 합의 절댓값 + 턴 순번에 따른 1–4)칸씩 움직여요. 불황과 같은 칸이거나 그보다 오른쪽에 있는 회사는 손실을 입어요(5–6턴 −15억, 7–8턴 −18억).' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '4턴이 끝날 때 각 회사는 서 있는 칸의 진출 수익을, 5–8턴에는 턴마다 철수 수익을 얻어요.',
      '내 점수 = **내 회사 수익 + 특성 두 개가 같은 회사 수익의 2/3 + 특성 한 개가 같은 회사 수익의 1/3**이에요.',
      '두 라운드 합계로 순위를 매기고, 1–4위는 크레딧을 받아요(4·2·1·1개). 6–8위는 탈락 후보이고, 우승자가 한 명을 더 지목해 모두 4명이 생존 게임에 가요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '40초 안에 카드를 놓지 못하면, 게임 마스터가 회사와 방향을 무작위로 골라 남은 카드를 대신 놓아요.',
      '불황은 푸시되지 않아요. 불황이 Safe Zone을 넘을 만큼 움직이면 넘은 만큼 되돌아와요.',
      '동점이면 내 회사의 누적 수익, 그다음 마지막 라운드의 내 회사 수익으로 가려요.',
      '칸별 수익 값은 방송 화면의 판에 있었지만, 이 페이지에는 옮기지 않았어요. 오른쪽 끝 몇 칸은 진출 단계에서도 오히려 손실이었어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '신사업 레이스는 **누구의 말인지 모르는 말을 모두가 함께 움직이는 레이스**예요. 내 카드를 내 회사에만 쓰면 내 회사가 드러나고, 남의 회사에 쓰면 내 회사는 덜 움직여요.' },
    { type: 'cards', items: [
      { title: '내 회사만이 아니에요', body: '특성이 겹치는 회사의 수익도 2/3, 1/3씩 들어와요. 짝으로 뽑힌 회사는 특성이 모두 반대라 나와 겹치는 게 하나도 없지만, 나머지 회사들은 대부분 한두 가지가 겹쳐요. 그래서 여러 사람이 같은 회사를 함께 밀어 줄 동기가 생기고, 연합의 축이 돼요.' },
      { title: '두 단계, 두 방향', body: '진출 단계는 오른쪽, 철수 단계는 왼쪽이 목표예요. 진출 때 너무 오른쪽으로 가면 철수 때 불황에 잡히기 쉬워요. 그래서 진출 단계의 마지막 위치는 4턴 수익과 이후 탈출 거리 사이의 타협이에요.' },
      { title: '푸시와 남의 손', body: '카드는 누구나 어느 회사에든 놓을 수 있고, 회사끼리 부딪히면 밀려나요. 남의 회사를 오른쪽으로 밀어 불황 속에 남겨 두는 것이 대표적인 공격이에요. 그러다 보면 내 회사가 무엇인지 스스로 드러내게 되는 것이 이 게임의 딜레마예요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '카멜 업 (Camel Up)', players: '2–8명', alike: '여러 말이 경주하고, 말끼리 밀거나 얹히며, 어느 말이 앞서는지에 이득이 걸려요.', differs: '주사위로 움직이고, 내 말이 따로 정해져 있지 않아요.' },
    { name: '롱샷 (Long Shot)', players: '2–8명', alike: '여러 말에 이해관계를 걸고 경주의 진행에 손을 대요.', differs: '주사위가 움직일 말을 정하고, 말을 사는 경매가 있어요.' },
  ],
}, {
  meta: {
    title: 'New Business Race rules — Life’s Game round 4 main game: into the blue ocean, out of the recession',
    description: 'The rules of New Business Race (신사업 레이스), round 4 main game of Life’s Game: eight companies with three traits and a secret company each, two rounds of eight turns, one- and two-space move cards placed under any company, pushing, entry revenue after turn 4 and exit revenue in turns 5–8, a recession sweeping left, and two-thirds or one-third of the revenue of companies sharing traits.',
    keywords: ["Life's Game", 'New Business Race', 'LG survival show', 'race board game'],
  },
  title: 'New Business Race — Life’s Game round 4 main game',
  name: 'New Business Race (신사업 레이스)',
  lead: 'Eight players each secretly own one company, and everyone moves the companies together. For four turns the goal is right, towards the blue ocean; for four more it is left, away from an approaching recession.',
  summary: 'An eight-player race where your company is secret and anyone’s move cards can push any company; companies sharing traits share revenue.',
  setup: [
    { type: 'list', items: [
      '**Players**: the eight survivors; turn order and company are drawn, and companies stay secret.',
      '**Eight companies (A–H)**: every combination of three traits — R&D or marketing, domestic or overseas, day or night.',
      '**Rounds**: two of eight turns; turns 1–4 are market entry, 5–8 market exit.',
      '**Racing companies**: four per round — one drawn at random with its exact opposite, then another with its opposite. Round 2 races the other four.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Move cards', body: 'Each turn everyone gets a 1-space and a 2-space card. In turns 1–4 a credit changes one card to the type you want for that turn.' },
      { title: 'Placing', body: 'On your go, within 40 seconds, choose a company and a direction and place a card in the top empty slot under it. Order runs 1→8 then 8→1, shifting one place each turn; the turn ends when 16 cards are down.' },
      { title: 'Movement', body: 'When a company’s third card is placed it moves by the combined directions so far; its fourth card moves it again by that card.' },
      { title: 'Push', body: 'Moving onto an occupied space pushes the occupant one space right, possibly in a chain — except in spaces 1–3 (No Push Zone). The track has 16 spaces with a Safe Zone at the left.' },
      { title: 'Recession (turns 5–8)', body: 'A recession moves leftward each turn by (the absolute sum of that turn’s card row + 1 to 4 by turn). Companies on or right of it lose 1.5 billion (turns 5–6) or 1.8 billion (turns 7–8).' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'Companies earn the entry value of their space after turn 4 and an exit value after each of turns 5–8.',
      'Your score = **your company + ⅔ of each company sharing two traits + ⅓ of each sharing one**.',
      'Two-round totals set the ranking; places 1–4 earn credits (4, 2, 1, 1). Places 6–8 are candidates and the winner adds one more — four go to the survival game.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Miss the 40 seconds and the game master places your remaining cards on a random company and direction.',
      'The recession cannot be pushed; if it would overshoot the Safe Zone it bounces back by the excess.',
      'Ties go to your own company’s total, then its last-round revenue.',
      'Space values were printed on the board on screen but are not reproduced here; the far-right spaces paid negative even at entry.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'New Business Race is **a race where everyone moves pieces nobody admits owning**. Put your cards only on your company and you reveal it; put them elsewhere and it moves less.' },
    { type: 'cards', items: [
      { title: 'Not just your company', body: 'Companies sharing traits pay you ⅔ or ⅓. Your paired company is your exact opposite and shares nothing, but most others share one or two traits, giving several players reasons to push the same company — the seed of alliances.' },
      { title: 'Two phases, two directions', body: 'Entry wants right, exit wants left. Going too far right on entry leaves you in the recession’s path, so your turn-4 position balances entry revenue against escape distance.' },
      { title: 'Pushes and other hands', body: 'Anyone can play on any company, and collisions push. Shoving a rival into the recession is the classic attack — and doing it tends to reveal which company is yours.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Camel Up', players: '2–8', alike: 'Several runners race, push or stack, and players profit from who leads.', differs: 'Dice move the camels, and nobody owns one.' },
    { name: 'Long Shot', players: '2–8', alike: 'Stake in several runners and steer the race.', differs: 'Dice pick the mover, and horses are bought at auction.' },
  ],
});

export const structureAnalysis = lgGame('structure-analysis', 'death', 4, R4, ['blockstack', 'onestroke', 'magicswap'], {
  meta: {
    title: '구조 분석 설계 규칙 — Life’s Game 4회전 생존 게임, 이 조각으로 만들 수 있을까',
    description: 'Life’s Game(라이프스 게임) 4회전 생존 게임 구조 분석 설계의 규칙을 정리했어요. 30초 공개되는 모형 이미지, 주어진 조각을 모두 써서 만들 수 있는지 "가능·불가능" 선언, 맞고 틀릴 때의 점수, 60초 모형 만들기, 라운드마다 한 명 탈락과 조각 추가까지.',
    keywords: ["Life's Game", '라이프스 게임', '구조 분석 설계', '공간 지각 퍼즐', 'LG 서바이벌'],
  },
  title: '구조 분석 설계 — Life’s Game 4회전 생존 게임',
  name: '구조 분석 설계',
  lead: '화면에 모형 그림이 30초 동안 떠요. 손에 든 조각을 전부 써서 그 모양을 만들 수 있을까요? 조각을 만지지 않고 "가능"이나 "불가능"을 먼저 외쳐야 하고, 가능하다면 실제로 만들어 보여야 해요.',
  summary: '주어진 조각으로 그림 속 모형을 만들 수 있는지 판단하고 직접 조립하는 4인 공간 지각 생존전.',
  setup: [
    { type: 'list', items: [
      '**인원**: 탈락 후보 4명.',
      '**조각**: 모두 같은 조각 세트를 받아요. 라운드가 끝날 때마다 조각이 하나씩 늘어요.',
      '**라운드**: 3라운드, 라운드마다 문제 그림 8개.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '그림 공개 (30초)', body: '문제 그림이 30초 동안 나와요. 이때 조각을 만지면 안 돼요.' },
      { title: '선언', body: '조각을 모두 써서 만들 수 있다고 생각하면 "가능", 아니면 "불가능"을 외쳐요. 아무도 외치지 않으면 다음 그림으로 넘어가요.' },
      { title: '정답이 "가능"일 때', body: '"가능"을 외친 사람은 +1점을 얻고 먼저 만들어 볼 기회를 가져요. 실패하면 나머지 사람에게 기회가 가요. "불가능"을 외친 사람은 −2점이고, 나머지 사람들이 만들기에 도전해요.' },
      { title: '모형 만들기 (60초)', body: '다 만들면 "완성"을 외쳐요. 그림과 똑같으면 +1점이고, 다르면 점수 변동이 없어요. 실패한 사람은 그 문제의 시간이 끝날 때까지 다시 할 수 없어요.' },
      { title: '정답이 "불가능"일 때', body: '"가능"을 외친 사람은 −2점, "불가능"을 외친 사람은 +2점이고 바로 다음 문제로 가요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '라운드가 끝날 때마다 누적 점수 최하위가 바로 탈락해요. 세 라운드 동안 세 명이 떨어지고, 남은 한 명이 크레딧 4개를 받고 5회전(최종 게임)에 올라가요.',
      '점수가 같으면 더 나중에 점수를 얻은 사람이 위예요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['조각의 정확한 모양과 문제 그림은 이 페이지에 옮기지 않았어요.'] },
  ],
  analysis: [
    { type: 'p', text: '구조 분석 설계는 **판단과 실행을 나눠서 점수를 주는** 퍼즐이에요. 옳은 판단(가능 +1, 불가능 +2)과 실제 조립(+1)이 따로 점수라, 판단만 빠른 사람도, 손이 빠른 사람도 각자 점수를 낼 수 있어요.' },
    { type: 'cards', items: [
      { title: '"불가능"이 더 비싸요', body: '정답이 불가능일 때 맞히면 +2로 가능(+1)보다 커요. 대신 틀리면 −2라 위험도 커요. 불가능을 증명하는 가장 빠른 길은 "조각 수나 칸 수가 맞지 않는다"처럼 세어서 보이는 근거를 찾는 거예요.' },
      { title: '조각이 늘어나는 이유', body: '라운드마다 조각이 하나씩 늘어 경우의 수가 커지고, 30초 안의 판단이 점점 어려워져요. 초반에 점수를 벌어 두는 것이 뒤로 갈수록 중요해요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '우봉고 (Ubongo)', players: '1–4명', alike: '정해진 조각으로 그림의 모양을 빨리 맞춰요.', differs: '언제나 풀 수 있는 문제이고, 가능·불가능 판단이 없어요.' },
    { name: '탱그램 (Tangram)', players: '1명 이상', alike: '조각을 모두 써서 주어진 실루엣을 만들어요.', differs: '평면 일곱 조각이고, 경쟁 규칙이 없어요.' },
  ],
}, {
  meta: {
    title: 'Structure Analysis rules — Life’s Game round 4 survival game: can these pieces build it?',
    description: 'The rules of Structure Analysis (구조 분석 설계), round 4 survival game of Life’s Game: a model picture shown for 30 seconds, declaring “possible” or “impossible” to build it with all your pieces, scores for right and wrong calls, 60 seconds to build, one elimination per round and a piece added each round.',
    keywords: ["Life's Game", 'Structure Analysis', 'spatial puzzle', 'LG survival show'],
  },
  title: 'Structure Analysis — Life’s Game round 4 survival game',
  name: 'Structure Analysis (구조 분석 설계)',
  lead: 'A model appears on screen for 30 seconds. Can you build it using all your pieces? Without touching them, call “possible” or “impossible” — and if it is possible, prove it by building it.',
  summary: 'A four-player spatial survival game: judge whether your pieces can build a pictured model, then build it.',
  setup: [
    { type: 'list', items: [
      '**Players**: the four candidates.',
      '**Pieces**: identical sets; one piece is added after each round.',
      '**Rounds**: three, eight pictures each.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Picture (30 seconds)', body: 'A model picture is shown; pieces may not be touched.' },
      { title: 'Call', body: 'Shout “possible” if all the pieces can build it, otherwise “impossible”. If nobody calls, the next picture comes.' },
      { title: 'If it is possible', body: 'A “possible” caller scores +1 and builds first; on failure the others get a chance. An “impossible” caller loses 2 and the others try to build.' },
      { title: 'Building (60 seconds)', body: 'Say “done” when finished: an exact match scores +1, otherwise nothing. A failed builder cannot try again on that picture.' },
      { title: 'If it is impossible', body: '“Possible” loses 2, “impossible” gains 2, and the next picture follows.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'At the end of each round the lowest total is eliminated at once. After three rounds the last player standing takes four credits to round 5, the final game.',
      'Ties go to whoever scored more recently.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['The pieces and pictures are not reproduced here.'] },
  ],
  analysis: [
    { type: 'p', text: 'Structure Analysis **scores judgement and execution separately**: a right call (+1 possible, +2 impossible) and a correct build (+1) are distinct, so quick thinkers and quick hands can both score.' },
    { type: 'cards', items: [
      { title: '“Impossible” pays more', body: 'A correct impossible earns +2 against possible’s +1, but a wrong one costs 2. The fastest proof of impossibility is something countable — the number of pieces or cells does not add up.' },
      { title: 'Why pieces are added', body: 'Each extra piece widens the possibilities and makes the 30-second judgement harder, so early points matter more and more.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Ubongo', players: '1–4', alike: 'Fit given pieces to a pictured shape fast.', differs: 'Every puzzle is solvable; there is no possible/impossible call.' },
    { name: 'Tangram', players: '1+', alike: 'Use every piece to form a given silhouette.', differs: 'Seven flat pieces and no competitive scoring.' },
  ],
});

export const combinationBetting = lgGame('combination-betting', 'final', 5, R5, ['equationSignal', 'equationTower', 'sniperHoldem'], {
  meta: {
    title: '콤비네이션 베팅 규칙 — Life’s Game 최종 게임, 수식으로 하는 포커',
    description: 'Life’s Game(라이프스 게임) 최종 게임 콤비네이션 베팅의 규칙을 정리했어요. 초록·노랑·빨강 0–10 숫자 카드 33장과 +·−·×·÷·^ 기호, 기본 목표와 특수 목표 숫자, 한 장씩 골라 옆으로 넘기는 드래프트, 두 번의 베팅, 숫자-기호-숫자 순서의 수식, 승패 기준과 칩이 떨어지면 탈락까지.',
    keywords: ["Life's Game", '라이프스 게임', '콤비네이션 베팅', '수식 포커', 'LG 서바이벌 결승'],
  },
  title: '콤비네이션 베팅 — Life’s Game 최종 게임',
  name: '콤비네이션 베팅',
  lead: '다섯 명이 숫자 카드를 한 장씩 골라 옆으로 넘기며 네 장을 모으고, 목표 숫자에 가장 가까운 수식을 만들어요. 그 사이 포커처럼 칩을 걸고 접어요. 칩을 다 잃으면 탈락, 마지막 한 명이 우승이에요.',
  summary: '드래프트로 모은 숫자 카드 네 장으로 목표에 가까운 수식을 만들고 포커처럼 베팅하는 결승. 마지막 한 명이 우승이에요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 최종 5명.',
      '**숫자 카드**: 초록·노랑·빨강 세 색, 각 0–10. 모두 33장이고 라운드마다 회수해요.',
      '**기호 카드**: +, −, ×, ÷, ^(거듭제곱). 게임이 끝날 때까지 회수되지 않아요.',
      '**칩**: 기본 6개에, 가진 크레딧 1개당 칩 2개를 더해 시작해요. 베팅 말고는 칩을 주고받을 수 없어요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '목표 공개', body: '라운드마다 기본 목표 숫자와 특수 목표 숫자가 공개돼요. 어떤 라운드에는 기호 조건이 붙어요. 기본 목표는 가까우면 되고, 특수 목표는 정확해야 해요.' },
      { title: '기본 베팅과 카드', body: '모두 기본 베팅(처음 1개, 라운드가 지날수록 증가)을 하고, 숫자 카드를 5장씩 받아요.' },
      { title: '히든 카드', body: '5장 중 1장을 골라 뒷면으로 내 앞에 놓아요. 이 카드는 마지막까지 남에게 보이지 않아요. 고르는 시간은 60초예요.' },
      { title: '넘기고 고르기', body: '남은 카드를 왼쪽 사람에게 넘기고, 받은 카드 중 1장을 앞면으로 내려놓아요. 한 번 더 넘기고 골라 앞에 카드가 3장이 되면 **1차 베팅**을 해요. 다시 넘기고 골라 4장이 되면 **2차 베팅**을 해요. 베팅을 포기한 사람은 넘기기에서 빠져요.' },
      { title: '수식', body: '남은 사람은 90초 안에 네 장을 모두 써서 "숫자 기호 숫자 기호 숫자 기호 숫자" 형태의 수식을 만들고, 차례로 20초 안에 공개해요. 계산은 거듭제곱 → 곱셈·나눗셈 → 덧셈·뺄셈 순서예요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '특수 목표를 정확히 만든 사람이 있으면 그 사람이, 없으면 기본 목표에 가장 가까운 사람이 판돈을 모두 가져가요.',
      '같으면 수식에 더 높은 숫자 카드를 쓴 사람, 그것도 같으면 초록 > 노랑 > 빨강 순서로 이겨요.',
      '칩을 모두 잃으면 바로 탈락해요. 마지막 한 명이 Life’s Game의 최종 우승자예요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '베팅은 포커와 같고, 체크 대신 "패스"라고 불러요. 60초 안에 베팅하지 않으면 포기로 처리해요.',
      '각자 게임 중 단 한 번, 2차 베팅 전에 기호 카드 한 장을 더 쓸 수 있어요. 라운드가 끝나면 그 카드는 반납해요.',
      '카드 고르기나 수식 계산 시간을 넘기거나, 받은 카드를 딜러의 신호 전에 보면 그 라운드에서 빠져요.',
      '세 명이 남으면 카드 나누는 규칙이 바뀌는데, 그 내용은 그때 처음 공개됐어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '콤비네이션 베팅은 **드래프트, 계산, 포커**를 한 판에 겹친 결승이에요. 내가 고르지 않고 넘긴 카드는 옆 사람의 손에 들어가니, 고르는 순간마다 "내게 필요한 카드"와 "옆 사람에게 주면 안 되는 카드"를 함께 생각해야 해요.' },
    { type: 'cards', items: [
      { title: '거듭제곱의 힘', body: '0–10 네 장으로 만드는 수식은 덧셈·곱셈만으로는 범위가 좁지만, 거듭제곱이 있으면 큰 목표에도 닿을 수 있어요. 반대로 0과 1은 곱셈·거듭제곱에서 값을 고정하는 "조절용" 카드가 돼요. 특수 목표를 정확히 맞히는 데는 이런 작은 숫자가 결정적이에요.' },
      { title: '공개된 세 장, 숨은 한 장', body: '앞면 세 장은 모두에게 보이니, 상대의 가능한 수식을 상당히 좁힐 수 있어요. 숨은 한 장이 무엇이냐에 따라 결과가 크게 달라지니, 베팅은 "그 한 장으로 상대가 목표에 닿을 수 있나"를 따지는 싸움이에요.' },
      { title: '칩 관리', body: '라운드가 지날수록 기본 베팅이 오르고 칩이 떨어지면 끝이라, 이길 확률이 낮은 판은 일찍 접어 칩을 지키는 것이 중요해요. 크레딧이 칩이 되는 규칙 때문에, 앞선 회전에서 모은 크레딧이 결승의 체력이 돼요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '텍사스 홀덤', players: '2–10명', alike: '숨은 카드와 공개 카드로 승부하고, 단계마다 베팅해요.', differs: '포커 족보로 겨루고, 카드를 드래프트하거나 수식을 만들지 않아요.' },
    { name: '세븐 원더스 (7 Wonders)', players: '3–7명', alike: '카드를 한 장 고르고 나머지를 옆으로 넘기는 드래프트예요.', differs: '문명을 짓는 점수 게임이고, 베팅이 없어요.' },
  ],
}, {
  meta: {
    title: 'Combination Betting rules — Life’s Game final game: poker with equations',
    description: 'The rules of Combination Betting (콤비네이션 베팅), the final game of Life’s Game: 33 number cards 0–10 in green, yellow and red, operators +, −, ×, ÷ and ^, a base and a special target, drafting one card and passing the rest, two betting rounds, equations in number–operator order, how winners are decided and elimination when your chips run out.',
    keywords: ["Life's Game", 'Combination Betting', 'equation poker', 'LG survival show final'],
  },
  title: 'Combination Betting — Life’s Game final game',
  name: 'Combination Betting (콤비네이션 베팅)',
  lead: 'Five players draft number cards one at a time, passing the rest along, to collect four and build the equation closest to a target — betting and folding like poker in between. Run out of chips and you are out; the last player wins.',
  summary: 'The final: draft four number cards, build the equation nearest the target and bet like poker. Last player standing wins.',
  setup: [
    { type: 'list', items: [
      '**Players**: the final five.',
      '**Number cards**: green, yellow and red, each 0–10 — 33 cards, collected every round.',
      '**Operators**: +, −, ×, ÷ and ^ (power), kept for the whole game.',
      '**Chips**: six each plus two per credit held; chips change hands only through betting.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Targets', body: 'Each round reveals a base target and a special target, sometimes with an operator condition. The base target allows near misses; the special must be exact.' },
      { title: 'Ante and deal', body: 'Everyone antes (one chip, rising over time) and gets five number cards.' },
      { title: 'Hidden card', body: 'Keep one face down in front of you, unseen until the end; you have 60 seconds.' },
      { title: 'Pass and pick', body: 'Pass the rest left and place one received card face up; repeat for three cards and the **first bet**; repeat once more for four cards and the **second bet**. Folded players drop out of the passing.' },
      { title: 'Equation', body: 'Players still in have 90 seconds to use all four cards in the form number–operator–number–operator–number–operator–number, then reveal in turn within 20 seconds. Powers first, then × and ÷, then + and −.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'Anyone hitting the special target exactly wins the pot; otherwise the closest to the base target does.',
      'Ties go to the higher number card used, then green over yellow over red.',
      'Losing all your chips eliminates you; the last player left is the champion of Life’s Game.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Betting is ordinary poker, with “pass” in place of check; no bet within 60 seconds counts as a fold.',
      'Once per game, before the second bet, each player may add one operator card, returned at the end of the round.',
      'Running over time, or looking at passed cards before the dealer’s signal, takes you out of the round.',
      'With three left, the dealing rule changed; the change was revealed only then.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Combination Betting stacks **a draft, arithmetic and poker** in one final. Every card you pass lands in your neighbour’s hand, so each pick weighs what you need against what you must not give away.' },
    { type: 'cards', items: [
      { title: 'The power of powers', body: 'With four cards from 0–10, addition and multiplication cover a narrow range; a power reaches big targets. Zeros and ones become tuning cards that pin values in products and powers — decisive for exact special targets.' },
      { title: 'Three shown, one hidden', body: 'Three face-up cards narrow an opponent’s possible equations a lot; the hidden card swings it. Betting becomes a question of whether that one card lets them reach the target.' },
      { title: 'Managing chips', body: 'Antes rise and empty stacks are fatal, so folding long shots early preserves chips. Because credits convert to chips, credits gathered in earlier rounds become stamina in the final.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Texas Hold’em', players: '2–10', alike: 'Hidden and shared cards decide a showdown, with betting in stages.', differs: 'Poker hands, no drafting or equations.' },
    { name: '7 Wonders', players: '3–7', alike: 'Pick one card and pass the rest — a draft.', differs: 'A civilisation-building score game without betting.' },
  ],
});
