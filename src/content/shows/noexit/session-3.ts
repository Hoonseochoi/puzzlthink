// 노엑싯게임룸 session 3 (episodes 5–6): 격전지 (main match) and 파이브 다이스 (winners' match).
import { neGame } from './shared';

export const battlefield = neGame('battlefield', 'main', 3, 5, ['wallgo', 'hexagon', 'goldSilverBronze'], {
  meta: {
    title: '격전지 규칙 — 노엑싯게임룸 3회차 메인 매치, 주사위로 병사를 보내 점령하라',
    description: '노엑싯게임룸 3회차 메인 매치 격전지의 규칙을 정리했어요. 중앙 배틀필드와 일곱 점령지, 2–10점 전리품 카드, 한 사람에 병사 8명, 병사 주사위와 이동 주사위를 두 번 굴려 고르는 작전, 강제 이동, 같은 수가 셋 이상이면 벌어지는 전투, 최다 병력 순으로 가져가는 전리품과 2세트 합산까지.',
    keywords: ['격전지', '노엑싯게임룸', '노엑싯게임룸 격전지', '영역 점령 보드게임', '빠니보틀 게임'],
  },
  title: '격전지 — 노엑싯게임룸 3회차 메인 매치',
  name: '격전지',
  lead: '일곱 명이 주사위로 병사를 움직여 일곱 점령지를 다퉈요. 세트가 끝났을 때 한 지역에 병사가 가장 많은 사람부터 그곳의 전리품을 가져가요. 단, 가장 많은 사람이 둘 이상이면 둘 다 빈손이에요.',
  summary: '병사 주사위와 이동 주사위로 병사를 보내 일곱 지역의 전리품을 다투는 7인 영역 다툼 게임. 2세트 합산이에요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 7명.',
      '**판**: 가운데 배틀필드 하나와 그것을 둘러싼 점령지 일곱 곳(루인, 포레스트, 클리프, 베이스, 밸리, 빌리지, 플레인).',
      '**전리품 카드**: 2–10점 카드가 4장씩. 지역마다 무작위로 놓되, 한 지역의 합이 10점 이상이 되도록 놓아요.',
      '**병사**: 각자 자기 진영에서 병사 8명으로 시작해요. 그중 1명은 진지 벙커에 고정되어 움직이지 않아요.',
      '**세트**: 2세트, 한 세트는 7라운드. 1세트의 진영은 추첨으로, 2세트의 진영은 1세트 꼴찌가 정해요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '주사위 굴리기', body: '병사 주사위(1·1·2·2·3·3)와 이동 주사위(1–6)를 함께 두 번 굴려, 흑과 백 두 가지 작전 결과를 만들어요. 그중 하나를 골라요. 병사 주사위는 몇 명을, 이동 주사위는 몇 칸을 움직일지예요.' },
      { title: '병사 이동', body: '고른 결과대로 병사를 한 방향으로 움직여요. 예비군 지역의 병사를 시작 점령지로 들여보내는 것도 이동 한 번으로 쳐요. 배틀필드에는 원하면 언제든 들어갈 수 있어요.' },
      { title: '강제 이동', body: '주사위 결과대로 움직일 병사가 모자라면, 모자란 병사를 배틀필드로 보내야 해요. 배틀필드에 들어간 병사는 게임이 끝날 때까지 나오지 못해요.' },
      { title: '전투', body: '배틀필드가 아닌 지역에서 **세 명 이상이 같은 수의 병사**를 두고 있으면 전투가 벌어져요. 그 사람들이 주사위를 하나씩 굴려, 가장 높은 사람을 뺀 나머지는 병사 한 명씩을 예비군 지역으로 되돌려요. 동점이면 다시 굴려요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '세트가 끝나면 지역마다 병사가 많은 순서대로 전리품 카드를 가져가요. 가장 많은 사람이 둘 이상이면 그 사람들은 받지 못하고 다음 순위가 가져가요.',
      '2세트가 끝났을 때 전리품 점수 합이 가장 큰 3명이 위너스 매치에 올라가요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '전리품 카드는 규칙 설명에서 지역마다 2장이라고 했지만, 합이 10점이 안 되면 카드를 더 놓았어요. 그래서 3장이 놓인 지역도 있었어요.',
      '진영, 예비군 지역, 이동 방향 같은 판의 세부 구조는 정리에 그림 없이 짧게만 적혀 있어요. 이 페이지는 확인된 규칙만 다뤘어요.',
      '배틀필드의 병사가 점수에 쓰이는지는 정리에 적혀 있지 않아요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '격전지의 뼈대는 보드게임 「라스베가스」와 닮았어요. 구역마다 보상이 놓이고, 가장 많이 둔 사람이 가져가되 **1위 동률은 함께 탈락**해요. 여기에 병사 이동과 강제 이동, 전투가 더해져 판 위의 상호작용이 훨씬 많아졌어요.' },
    { type: 'cards', items: [
      { title: '흩어지면 강제로 끌려가요', body: '병사를 한 명씩 여러 곳에 흩어 두면, 병사 주사위가 2나 3이 나왔을 때 함께 움직일 무리가 없어 배틀필드로 끌려가기 쉬워요. 배틀필드는 한 번 들어가면 못 나오니, 병사를 적당히 뭉쳐 두는 것이 기본이에요.' },
      { title: '전투는 피할 것', body: '셋 이상이 같은 수일 때만 전투가 나고, 이기는 사람은 한 명뿐이라 내가 살아남을 확률은 많아야 3분의 1이에요. 노리는 지역에는 남보다 한 명이라도 더 두어 "같은 수"를 피하는 것이 전투를 피하는 길이에요.' },
      { title: '동률을 만드는 방해', body: '1위가 동률이면 둘 다 빈손이라, 누군가 독차지하려는 지역에 같은 수를 맞춰 넣으면 그 사람의 전리품을 지울 수 있어요. 나는 2위로 물러나 다음 순위 전리품을 받는 계산도 가능해요.' },
    ], columns: 1 },
    { type: 'p', text: '두 작전 결과 중 하나를 고를 수 있어 운이 조금 줄지만, 주사위의 비중은 여전히 커요. 일곱 명이 위너스 매치 세 자리를 다투니, 한 지역을 크게 가져가기보다 **여러 지역에서 2·3위 전리품을 꾸준히 모으는** 쪽이 안정적이에요.' },
  ],
  similar: [
    { name: '라스베가스 (Las Vegas)', players: '2–5명', alike: '구역마다 놓인 보상을 가장 많이 둔 사람부터 가져가고, 1위가 동률이면 모두 빈손이에요.', differs: '주사위 자체를 구역에 놓고, 이동이나 전투가 없어요.' },
    { name: '엘 그란데 (El Grande)', players: '2–5명', alike: '여러 지역에 병력을 보내 지역마다 순위대로 점수를 받아요.', differs: '카드로 행동과 순서를 정하고, 주사위를 쓰지 않아요.' },
  ],
}, {
  meta: {
    title: 'Battlefield rules — No Exit Game Room session 3 main match',
    description: 'The rules of 격전지 (Battlefield), session 3 main match of No Exit Game Room: a central battlefield ringed by seven territories, loot cards worth 2–10, eight soldiers each, rolling a soldier die and a move die twice and choosing one result, forced moves, battles when three or more players tie, loot by troop count and two sets added up.',
    keywords: ['No Exit Game Room', 'Battlefield', '격전지', 'area control dice game'],
  },
  title: 'Battlefield — No Exit Game Room session 3 main match',
  name: 'Battlefield (격전지)',
  lead: 'Seven players move soldiers by dice to fight over seven territories. At the end of a set, each territory’s loot goes to players in order of troop count — but if the top count is shared, those players get nothing.',
  summary: 'A seven-player area-control game: send soldiers with a soldier die and a move die and claim the loot of seven territories over two sets.',
  setup: [
    { type: 'list', items: [
      '**Players**: 7.',
      '**Board**: a central battlefield ringed by seven territories (Ruin, Forest, Cliff, Base, Valley, Village, Plain).',
      '**Loot cards**: four each of 2–10, dealt randomly so that every territory totals at least 10.',
      '**Soldiers**: eight each, starting in your camp; one is fixed in your bunker and never moves.',
      '**Sets**: two of seven rounds. Camps are drawn in set 1; set 1’s last place assigns them for set 2.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Roll', body: 'Roll the soldier die (1, 1, 2, 2, 3, 3) and the move die (1–6) twice, giving a black and a white option; choose one. The soldier die says how many soldiers move, the move die how far.' },
      { title: 'Move', body: 'Move soldiers in one direction only. Bringing a soldier from the reserve into your starting territory counts as one step. You may enter the battlefield freely.' },
      { title: 'Forced move', body: 'If you cannot move as many soldiers as the roll demands, the shortfall must go into the battlefield — and soldiers there stay until the game ends.' },
      { title: 'Battle', body: 'Outside the battlefield, when **three or more players have the same number of soldiers** in a territory, each rolls a die; everyone but the highest returns one soldier to the reserve (ties re-roll).' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'At the end of a set, players take each territory’s loot cards in order of troop count. If the top count is tied, those players take none and the next takes.',
      'After two sets, the three highest loot totals go to the winners’ match.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'The rules said two loot cards per territory, but a territory under 10 points got more, so some held three.',
      'Board details — camps, the reserve, the direction of travel — are described only briefly; this page sticks to what is confirmed.',
      'Whether soldiers in the battlefield count for anything is not stated.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'The skeleton resembles the board game Las Vegas: rewards sit in each area, the biggest presence takes them, and **tied leaders both get nothing**. Movement, forced moves and battles add a lot of interaction on top.' },
    { type: 'cards', items: [
      { title: 'Spread out and you get dragged in', body: 'Soldiers scattered one by one leave no group to move when the soldier die shows 2 or 3, so they get forced into the battlefield — permanently. Keeping soldiers in clumps is basic.' },
      { title: 'Avoid battles', body: 'Battles need three or more equal counts, and only one player survives intact, so your odds are at most one in three. Having just one more soldier than anyone else in your key territory avoids the tie.' },
      { title: 'Spoiling by tying', body: 'Because tied leaders get nothing, matching a rival’s count in the territory they want wipes their loot — and you can settle for taking the next card down.' },
    ], columns: 1 },
    { type: 'p', text: 'Choosing between two rolled options trims the luck, but dice still weigh heavily. With seven players chasing three seats, **steadily collecting second- and third-place loot across several territories** is steadier than going all-in on one.' },
  ],
  similar: [
    { name: 'Las Vegas', players: '2–5', alike: 'The biggest presence in each area takes its rewards, and tied leaders get nothing.', differs: 'You place the dice themselves; there is no movement or battle.' },
    { name: 'El Grande', players: '2–5', alike: 'Send forces to several regions and score each region by rank.', differs: 'Cards drive actions and order; no dice.' },
  ],
});

export const fiveDice = neGame('five-dice', 'winners', 3, 6, ['sniperHoldem', 'choiceHoldem', 'twoSidedPoker'], {
  meta: {
    title: '파이브 다이스 규칙 — 노엑싯게임룸 3회차 위너스 매치, 주사위로 하는 저격 포커',
    description: '노엑싯게임룸 3회차 위너스 매치 파이브 다이스의 규칙을 정리했어요. 개인 주사위 2개와 공용 주사위 3개, 순응·선택·운명·예측 네 단계, 공용 주사위 눈 바꾸기, 세 번의 베팅, 맞히면 하이 다이스로 떨어지는 족보 예측, 족보 순서와 시간에 따라 오르는 기본 베팅까지. PUZZLTHINK 저격 홀덤과 비교.',
    keywords: ['파이브 다이스', '노엑싯게임룸', '주사위 포커', '저격 홀덤', '빠니보틀 게임'],
  },
  title: '파이브 다이스 — 노엑싯게임룸 3회차 위너스 매치',
  name: '파이브 다이스',
  lead: '개인 주사위 두 개와 모두가 함께 쓰는 공용 주사위 세 개로 포커 족보를 만들어요. 공용 주사위는 돌아가며 눈을 바꿀 수 있고, 마지막에는 상대의 족보를 맞혀 "저격"하면 그 족보가 가장 약한 패로 떨어져요.',
  summary: '개인 주사위 2개 + 공용 3개로 족보를 만들고, 상대 족보를 맞혀 무력화하는 3인 주사위 포커. 저격 홀덤의 주사위판이에요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 메인 매치를 통과한 3명.',
      '**주사위**: 각자 개인 주사위 2개, 공용 주사위 3개.',
      '**선 버튼**: 버튼 앞 사람이 모든 단계에서 첫 순서예요. 라운드마다 시계 방향으로 넘어가요.',
      '**기본 베팅**: 칩 1개에서 시작해, 처음 30분 동안은 10분마다, 그 뒤로는 5분마다 1개씩 올라요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '순응', body: '모두 개인 주사위 두 개를 굴리고, 선부터 포커처럼 1차 베팅을 해요(폴드·체크·콜·레이즈).' },
      { title: '선택', body: '딜러가 공용 주사위 두 개를 굴려요. 순서대로 각자 공용 주사위 하나를 골라 눈을 바꿀 수 있어요. 그다음 2차 베팅을 해요.' },
      { title: '운명', body: '딜러가 세 번째 공용 주사위를 굴리고, 다시 돌아가며 눈을 바꿀 수 있어요. 그다음 마지막 3차 베팅을 해요.' },
      { title: '예측', body: '남은 사람은 한 명을 지목해 족보를 예측할 수 있어요. 예측이 맞으면 그 사람의 족보는 가장 약한 하이 다이스가 돼요. 모두가 서로를 맞혔다면 원래 족보로 겨뤄요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '개인 주사위 2개와 공용 주사위 3개, 다섯 개로 족보를 만들어요. 강한 순서: **파이브 다이스**(다섯 개 같음) > **쿼드**(넷 같음) > **풀하우스**(셋+둘) > **스트레이트**(넷 연속, 1과 6은 이어지지 않음) > **트리플** > **투페어** > **원페어** > **하이 다이스**.',
      '같은 족보면 높은 숫자가 이기고, 숫자까지 같으면 판돈을 나눠요.',
      '최종 승리 조건은 정리에 따로 적혀 있지 않아요. 칩을 겨루는 포커 방식이라 상대의 칩을 모두 가져오는 쪽이 이기는 것으로 보여요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '스트레이트는 다섯 개 중 네 개만 이어지면 돼요(예: 1·2·3·4·6).',
      '시작 칩 수와 공용 주사위 눈을 바꿀 때 아무 숫자로나 바꿀 수 있는지는 정리에 적혀 있지 않아요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '파이브 다이스는 데블스 플랜: 데스룸의 「저격 홀덤」을 주사위로 옮긴 게임이에요. 공용 카드 대신 공용 주사위를 쓰고, **공용 주사위의 눈을 플레이어가 직접 바꾸는** 단계가 더해졌어요. 상대가 무엇을 바꾸는지 보면 그 사람의 패를 추리할 단서가 생겨요.' },
    { type: 'cards', items: [
      { title: '마지막 순서의 힘', body: '공용 주사위를 돌아가며 바꾸니, 마지막에 바꾸는 사람은 앞사람들이 만든 결과를 보고 최종 눈을 정할 수 있어요. 베팅도 남들의 선택을 다 본 뒤에 해요. 선 버튼이 돌아가니, 자기가 마지막 순서인 판에 크게 걸고 나머지 판은 접는 운영이 매우 강해요.' },
      { title: '강한 족보는 들키기 쉬워요', body: '공용 주사위 세 개가 모두에게 보이니, 그 위에 무엇을 얹었는지만 맞히면 돼요. 공용에 같은 숫자가 둘 있으면 트리플 이상을 노리는 사람이 많아지고, 예측도 그쪽으로 몰려요. 저격을 피하려면 일부러 애매한 족보를 만드는 것도 방법이에요.' },
      { title: '오르는 기본 베팅', body: '시간이 지날수록 기본 베팅이 커져, 접기만 하는 운영도 점점 비싸져요. 게임이 끝없이 길어지는 것을 막는 장치예요.' },
    ], columns: 1 },
    { type: 'p', text: '셋이 하는 게임에 1:1용 저격 규칙을 그대로 쓴 탓에, **순서에 따른 이점이 매우 커요**. 마지막 순서의 이점을 줄이려면, 공용 주사위를 바꿀 때 칩을 내게 하거나 저격을 역순으로 한 번 더 하게 하는 식의 보완이 필요해 보여요. 이것은 우리의 의견이에요.' },
  ],
  siteDiff: [],
  similar: [
    { name: '요트 다이스 (Yahtzee)', players: '1명 이상', alike: '주사위 다섯 개로 파이브 다이스(요트), 풀하우스, 스트레이트 같은 족보를 만들어요.', differs: '요트는 다시 굴려 족보를 채우는 점수판 게임이고, 베팅이나 공용 주사위가 없어요.' },
    { name: '텍사스 홀덤', players: '2–10명', alike: '개인 패와 공용 패를 합쳐 족보를 만들고 여러 번 베팅해요.', differs: '카드를 쓰고, 공용 패를 바꿀 수 없으며, 상대 족보를 맞히는 저격이 없어요.' },
  ],
}, {
  meta: {
    title: 'Five Dice rules — No Exit Game Room session 3 winners’ match',
    description: 'The rules of 파이브 다이스 (Five Dice), session 3 winners’ match of No Exit Game Room: two personal dice and three shared dice, four phases, changing a shared die, three betting rounds, guessing a hand to knock it down to high dice, the hand ranking and a base bet that rises over time — compared with PUZZLTHINK’s Sniper Hold’em.',
    keywords: ['No Exit Game Room', 'Five Dice', 'dice poker', 'Sniper Hold’em'],
  },
  title: 'Five Dice — No Exit Game Room session 3 winners’ match',
  name: 'Five Dice (파이브 다이스)',
  lead: 'Make poker hands from two personal dice and three shared ones. Players take turns changing the shared dice, and at the end you can “snipe” an opponent’s hand: guess it right and it drops to the weakest hand.',
  summary: 'Three-player dice poker: two personal dice plus three shared, with a final guess that can knock out an opponent’s hand — Sniper Hold’em with dice.',
  setup: [
    { type: 'list', items: [
      '**Players**: the three who came through the main match.',
      '**Dice**: two personal dice each and three shared dice.',
      '**Button**: whoever has it goes first in every phase; it moves clockwise each round.',
      '**Base bet**: starts at one chip, rising by one every ten minutes for the first half hour, then every five minutes.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Acceptance', body: 'Everyone rolls their two personal dice; betting starts from the button (fold, check, call, raise).' },
      { title: 'Choice', body: 'The dealer rolls two shared dice. In turn, each player may pick one shared die and change its face. Second betting round.' },
      { title: 'Fate', body: 'The dealer rolls the third shared die, and players again take turns changing a shared die. Final betting round.' },
      { title: 'Prediction', body: 'Players still in may name one opponent and predict their hand. A correct prediction drops that hand to high dice; if everyone guessed each other correctly, the original hands stand.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'Hands use your two dice plus the three shared: **five of a kind** > **four of a kind** > **full house** > **straight** (four in a row; 1 and 6 are not consecutive) > **three of a kind** > **two pair** > **one pair** > **high dice**.',
      'Within a rank the higher number wins; an exact tie splits the pot.',
      'The overall win condition is not written down; as a chip game, taking all the chips appears to be the goal.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'A straight needs only four of the five dice in a row (e.g. 1, 2, 3, 4, 6).',
      'Starting chips, and whether a shared die can be set to any face, are not stated.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Five Dice moves Sniper Hold’em from Devil’s Plan: Death Room onto dice, adding a phase where **players themselves change the shared dice**. What someone changes is a clue to their hand.' },
    { type: 'cards', items: [
      { title: 'The last seat', body: 'Changes go in turn, so the last player sets the final faces after seeing everyone else’s, and also bets last. With the button rotating, betting big only when you are last and folding otherwise is very strong.' },
      { title: 'Strong hands show', body: 'All three shared dice are visible, so predictions only need to guess what sits on top. A pair among the shared dice draws both hunters and predictions towards trips or better; a deliberately muddy hand dodges snipes.' },
      { title: 'The rising base bet', body: 'As the base bet climbs, folding every hand gets expensive — a guard against an endless game.' },
    ], columns: 1 },
    { type: 'p', text: 'Using a one-on-one sniping rule with three players makes **seat order matter enormously**. Charging chips to change a shared die, or adding a second round of predictions in reverse order, would soften the last-seat edge — that is our suggestion, not the show’s.' },
  ],
  siteDiff: [],
  similar: [
    { name: 'Yahtzee', players: '1+', alike: 'Five dice make hands like five of a kind, full house and straights.', differs: 'You reroll to fill a scoresheet; no betting or shared dice.' },
    { name: 'Texas Hold’em', players: '2–10', alike: 'Combine private and shared cards and bet in several rounds.', differs: 'Cards cannot be changed and there is no sniping of hands.' },
  ],
});
