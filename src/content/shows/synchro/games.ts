// 싱크로게임, in broadcast order: 밀실 탈출 게임 (pre-test), 님비 레이스 (stage 1), 퀴즈 아레나 (stage 2),
// 미로 물류창고 (final).
import { syncGame } from './shared';

export const lockedRoom = syncGame('locked-room-escape', 'opening', { ko: '사전 테스트', en: 'Pre-test' }, ['equationTower', 'nemoCount'], {
  meta: {
    title: '밀실 탈출 게임 규칙 — 싱크로게임 사전 테스트, 체력 순위로 받는 수열 단서',
    description: 'tvN 「싱크로게임」 사전 테스트 밀실 탈출 게임의 규칙을 정리했어요. 자물쇠 두 개, 도형별 수열 규칙으로 마지막 다섯 칸 찾기, 체력 종목 순위에 따라 6개부터 1개까지 공개되는 타일, 1등 베네핏과 꼴찌 패널티.',
    keywords: ['싱크로게임', '싱크로게임 밀실 탈출', '싱크로게임 사전 테스트', 'tvN 싱크로게임 게임', '수열 퍼즐'],
  },
  title: '밀실 탈출 게임 — 싱크로게임 사전 테스트',
  name: '밀실 탈출 게임',
  lead: '잠긴 방의 비밀번호는 수열 퍼즐의 답이에요. 그런데 퍼즐의 단서는 피지컬이 운동 기구에서 높은 순위를 낼수록 많이 열려요.',
  summary: '피지컬의 체력 순위만큼 수열 단서를 받아, 브레인이 자물쇠 번호를 찾아 방을 나가는 첫 게임.',
  setup: [
    { type: 'list', items: [
      '**인원**: 6팀, 팀마다 브레인 1명과 피지컬 1명.',
      '**방**: 팀마다 개인 방 하나. 문은 자물쇠 두 개로 잠겨 있고, 벽 너머에 운동 기구가 놓인 공간이 있어요.',
      '**퍼즐**: 모니터에 도형 다섯 종류가 수열 규칙에 따라 늘어선 타일이 나와요. 마지막 다섯 칸에 들어갈 숫자가 비밀번호예요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '퍼즐 공개', body: '도형마다 자기만의 수열 규칙을 따르고, **한 도형만 다른 도형의 값에 따라** 정해져요. 처음에는 타일 대부분이 가려져 있어요.' },
      { title: '체력 측정', body: '피지컬들이 체력 측정 종목을 하나씩 함께 겨뤄요(종목은 모두 다섯 가지).' },
      { title: '단서 받기', body: '종목마다 순위에 따라 다음 타일을 공개받아요. 1등은 6개, 2등은 5개, … 6등은 1개예요.' },
      { title: '탈출', body: '브레인이 규칙을 찾아 마지막 다섯 칸의 숫자를 알아내면 자물쇠를 열고 나가요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '탈락은 없어요. **나온 순서**가 다음 스테이지에 영향을 줘요.',
      '가장 먼저 나간 팀은 다음 스테이지의 강력한 베네핏(님비 레이스의 자리 배치 권한)을, 가장 늦게 나간 팀은 패널티(님비 레이스 시작 폐기물 50kg 추가)를 받아요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['타일 정보는 체력 종목으로만 얻을 수 있어요. 다른 방법으로 단서를 더 받을 수는 없어요.'] },
  ],
  analysis: [
    { type: 'p', text: '이 게임은 싱크로게임 전체의 축소판이에요. **몸이 정보를 벌고, 머리가 그 정보를 답으로 바꿔요.**' },
    { type: 'cards', items: [
      { title: '단서의 양 vs 추론의 깊이', body: '타일을 많이 받은 팀은 규칙을 거의 눈으로 확인할 수 있어요. 적게 받은 팀은 몇 개의 숫자에서 규칙을 추측해야 해요. 등차, 홀짝 번갈아 가기, 소수처럼 흔한 수열을 먼저 대입해 보는 게 빠른 길이에요.' },
      { title: '"한 도형만 남의 영향을 받는다"', body: '나머지 도형들의 규칙을 먼저 풀면, 남은 한 도형은 그 값들을 조합해 계산할 수 있어요. 독립된 도형부터 푸는 순서가 중요해요.' },
      { title: '1등 베네핏의 무게', body: '다음 스테이지 님비 레이스는 이웃 두 집의 폐기물까지 내 점수가 되는 게임이라, 자리를 정하는 권한은 사실상 이웃을 고르는 권한이에요. 탈출 순서 경쟁이 생각보다 큰 판이에요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '언락! (Unlock!)', players: '1–6명', alike: '카드로 단서를 모아 자물쇠 번호를 알아내는 방탈출 게임이에요.', differs: '체력 경쟁 없이 모든 단서가 퍼즐 풀이로 열려요.' },
    { name: '코드 777 (Code 777)', players: '2–5명', alike: '일부만 보이는 숫자 정보에서 규칙과 빠진 숫자를 추론해요.', differs: '다른 사람의 숫자는 보이고 내 숫자를 맞히는 게임이에요.' },
  ],
  note: '퍼즐의 실제 숫자와 정답은 옮기지 않았어요.',
}, {
  meta: {
    title: 'Locked Room Escape rules — Synchro Game pre-test, sequence clues earned by fitness',
    description: 'The rules of the Locked Room Escape (밀실 탈출 게임), the pre-test of tvN’s Synchro Game: two locks, shape sequences whose last five numbers are the code, tiles revealed six to one by fitness ranking, a benefit for the first out and a penalty for the last.',
    keywords: ['Synchro Game', 'Synchro Game escape room', 'tvN Synchro Game games', 'number sequence puzzle'],
  },
  title: 'Locked Room Escape — Synchro Game pre-test',
  name: 'Locked Room Escape',
  lead: 'The door code is the answer to a sequence puzzle — and the puzzle’s clues open up as the physical partner places higher on fitness machines.',
  summary: 'The opening game: the physical earns sequence clues by fitness ranking, the brain turns them into the lock code.',
  setup: [
    { type: 'list', items: [
      '**Players**: six teams, each a brain and a physical.',
      '**Room**: one per team, its door shut with two locks, with fitness machines behind a wall.',
      '**Puzzle**: tiles of five shapes laid out by sequence rules; the numbers for the last five tiles are the code.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'The puzzle', body: 'Each shape follows its own sequence, and **exactly one shape depends on the others**. Most tiles start hidden.' },
      { title: 'Fitness events', body: 'The physicals compete on fitness machines one event at a time (five kinds in all).' },
      { title: 'Clues', body: 'Each event reveals further tiles by rank: six for first, five for second … one for sixth.' },
      { title: 'Escape', body: 'When the brain works out the last five numbers, the locks open.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'No elimination; **escape order** carries into the next stage.',
      'First out earns a strong benefit (choosing the seating for Nimby Race); last out a penalty (50 kg of extra starting waste there).',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['Tiles can be earned only through the fitness events.'] },
  ],
  analysis: [
    { type: 'p', text: 'A miniature of the whole show: **the body earns information, the mind turns it into an answer.**' },
    { type: 'cards', items: [
      { title: 'Clues versus reasoning', body: 'Teams with many tiles can nearly read the rules off the wall; teams with few must guess from a handful of numbers. Trying the usual suspects first — arithmetic steps, alternating terms, primes — is the quick route.' },
      { title: '“One shape depends on the others”', body: 'Solve the independent shapes first; the dependent one is then a calculation from their values.' },
      { title: 'The benefit is big', body: 'In Nimby Race your score includes your two neighbours’ waste, so choosing the seating means choosing your neighbours. The race out of the room matters more than it looks.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Unlock!', players: '1–6', alike: 'Gather clues on cards to find lock codes.', differs: 'No fitness race; every clue comes from solving.' },
    { name: 'Code 777', players: '2–5', alike: 'Deduce missing numbers from partial information.', differs: 'You see others’ numbers and deduce your own.' },
  ],
  note: 'The puzzle’s numbers and answer are not reproduced.',
});

export const nimbyRace = syncGame('nimby-race', 'main', { ko: '스테이지 1', en: 'Stage 1' }, ['goldSilverBronze', 'hitStay'], {
  meta: {
    title: '님비 레이스 규칙 — 싱크로게임 스테이지 1, 우리 집과 이웃의 폐기물 평균 줄이기',
    description: 'tvN 「싱크로게임」 스테이지 1 님비 레이스의 규칙을 정리했어요. 원형으로 놓인 여섯 집, 7라운드의 낮·자유 시간·밤, 1–7 숫자 카드로 가장 큰 수가 폐기물을 떠안는 낮 대결과 동점 배수, 피지컬이 폐기물을 옮기는 밤, 우리 집과 이웃 두 집의 평균으로 하위 2팀 탈락.',
    keywords: ['님비 레이스', '싱크로게임 님비 레이스', '싱크로게임 스테이지 1', '싱크로게임 게임', '숫자 카드 게임'],
  },
  title: '님비 레이스 — 싱크로게임 스테이지 1',
  name: '님비 레이스',
  lead: '여섯 팀의 집이 동그랗게 붙어 있어요. 내 점수는 우리 집과 양옆 두 집에 쌓인 폐기물의 평균이라, 이웃에게 떠넘겨서는 점수가 줄지 않아요.',
  summary: '원형으로 붙은 여섯 집이 낮에는 숫자 카드로 폐기물을 피하고, 밤에는 몸으로 옮기는 7라운드 게임. 이웃까지 합친 평균이 점수예요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 6팀. 이 스테이지부터 브레인은 "브레인 룸"에서 헤드셋으로 지시하고, 피지컬은 이어셋과 머리 카메라를 달고 현장에서 움직여요.',
      '**집**: 여섯 집이 원형으로 둘러 있고, 각 집 뒷마당은 하나의 트랙으로 이어져 있어요. 집마다 처음에 폐기물 200kg이 놓여 있어요.',
      '**숫자 카드**: 팀마다 1부터 7까지 한 장씩. 바꾸거나 넘기거나 버릴 수 없어요.',
      '**폐기물**: 7라운드 동안 나올 무게는 100, 100, 150, 180, 200, 250, 250kg으로 정해져 있지만, 어느 라운드에 무엇이 나올지는 알려 주지 않아요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '낮: 카드 대결', body: '브레인들이 제한 시간 안에 숫자 카드 한 장을 비공개로 내요. **가장 큰 숫자를 낸 팀**이 이번 라운드 폐기물을 자기 뒷마당에 받아요.' },
      { title: '동점이면 배로', body: '가장 큰 숫자를 낸 팀이 여럿이면, 그 팀들 모두가 폐기물 무게에 동점 팀 수를 곱한 만큼씩 받아요. 100kg에 세 팀이 겹치면 세 팀이 각각 300kg이에요.' },
      { title: '자유 시간 7분', body: '팀끼리 자유롭게 이야기할 수 있어요.' },
      { title: '밤: 폐기물 옮기기', body: '피지컬들이 3분 동안 **자기 뒷마당의 폐기물**을 트랙을 따라 시계 방향으로만 옮겨 다른 집에 내려놓아요. 3·6라운드는 5분이고 반시계 방향이에요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '7라운드가 끝나면 **우리 집과 양옆 두 집의 폐기물 합계의 평균**으로 순위를 매겨요. 평균이 작을수록 좋아요.',
      '하위 2팀이 탈락해요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '다른 팀의 폐기물을 옮기거나 정해진 이동 구역을 벗어나면 안 돼요. 구역 밖에 내려놓으면 패널티가 있어요.',
      '팀별 폐기물 양은 공개되지 않아요. 브레인은 피지컬의 머리 카메라 화면으로만 확인할 수 있어요. 3라운드가 끝난 뒤에 한 번 모든 팀의 평균을 알려 줘요.',
      '숫자 카드는 색깔별 봉투에 숨겨져 있어서, 브레인이 논리 퍼즐을 풀어 어느 봉투에 어느 숫자가 있는지 찾아야 했어요.',
      '폐기물은 1–3라운드에 10kg 단위, 4라운드부터 50kg 단위로도 나와요.',
      '4라운드 전 퀴즈를 가장 먼저 맞힌 한 팀이 아이템을 받았어요. 원하는 두 팀의 자리를 맞바꾸는 아이템으로, 자리만 바뀌고 쌓인 폐기물은 그대로예요.',
      '사전 테스트 1등 팀이 처음 자리 배치를 정했고, 꼴찌 팀은 50kg을 더 안고 시작했어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '님비 레이스의 점수 규칙은 **이웃을 남이 아니게** 만들어요. 이 한 가지가 낮과 밤의 전략을 모두 바꿔요.' },
    { type: 'cards', items: [
      { title: '옆집에 버리면 소용없어요', body: '바로 옆집은 내 점수 계산에 들어가요. 폐기물을 옆집에 내려놓으면 내 합계는 그대로예요. 내 점수를 줄이려면 **두 집 이상 떨어진 곳**까지 옮겨야 해요. 3분 안에 무거운 폐기물을 더 멀리 나르는 피지컬의 힘이 곧 점수예요.' },
      { title: '누가 나를 노릴까', body: '같은 이유로, 내 옆집은 나에게 버려도 자기 점수가 줄지 않아요. 나에게 떠넘길 이유가 있는 팀은 두세 집 떨어진 팀이에요. 이웃은 사실상 한편이고, 마주 보는 쪽이 경쟁자예요.' },
      { title: '카드는 동시 입찰', body: '모두 1–7을 한 번씩 쓰므로, 언젠가는 7을 내야 해요. 낼 때 다른 팀의 7과 겹치면 폐기물이 두 배, 세 배가 돼요. 낸 카드가 공개된다면 남은 카드를 세어 갈수록 상대의 패가 보이고, 마지막 라운드에는 모두의 카드가 정해져 있어요.' },
      { title: '가벼운 라운드에 큰 수를', body: '폐기물 무게는 100kg부터 250kg까지 정해져 있으니, 무거운 것이 아직 많이 남았을 때는 큰 숫자를 아끼고 싶어져요. 모두가 같은 생각을 하면 큰 숫자가 한 라운드에 몰려 배수 벌칙이 터져요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '홀즈 데어 가이어 (Hol’s der Geier, Raj)', players: '2–5명', alike: '모두 같은 숫자 카드 세트를 한 장씩 동시에 내고, 가장 큰 수가 그 라운드의 카드를 가져가요.', differs: '홀즈 데어 가이어는 동점이면 서로 상쇄되고, 님비 레이스는 동점이면 벌칙이 배로 커져요.' },
    { name: '6 nimmt! (젝스 님트)', players: '2–10명', alike: '모두 동시에 카드를 내고, 벌점 더미를 떠안지 않으려고 눈치를 봐요.', differs: '젝스 님트에는 이웃이나 자리 개념이 없고, 몸으로 옮기는 단계도 없어요.' },
  ],
  note: '숫자 카드 봉투 퍼즐과 아이템 퀴즈의 내용은 옮기지 않았어요.',
}, {
  meta: {
    title: 'Nimby Race rules — Synchro Game stage 1, keep your block’s waste down',
    description: 'The rules of Nimby Race (님비 레이스), stage 1 of tvN’s Synchro Game: six houses in a ring, seven rounds of day, free time and night, number cards 1–7 where the highest takes the waste and ties multiply it, physicals carrying waste at night, and the average of your house and both neighbours deciding the bottom two.',
    keywords: ['Nimby Race', 'Synchro Game stage 1', 'Synchro Game games', 'number card game'],
  },
  title: 'Nimby Race — Synchro Game stage 1',
  name: 'Nimby Race',
  lead: 'Six houses stand in a ring. Your score is the average waste in your house and the two beside it — so dumping on a neighbour does not help.',
  summary: 'Six houses in a ring dodge waste with number cards by day and carry it by night over seven rounds; your score counts your neighbours too.',
  setup: [
    { type: 'list', items: [
      '**Players**: six teams. From here the brain directs from a “brain room” by headset; the physical works on the set with an earpiece and a head camera.',
      '**Houses**: six in a ring, back yards joined by one track; each starts with 200 kg of waste.',
      '**Number cards**: one each of 1 to 7 per team, not to be traded, given away or discarded.',
      '**Waste**: the seven loads are fixed — 100, 100, 150, 180, 200, 250 and 250 kg — but their order is hidden.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Day: cards', body: 'Brains secretly play one number card. **The highest card** takes the round’s waste into its yard.' },
      { title: 'Ties multiply', body: 'If several teams tie for highest, each takes the load times the number tied: three teams on 100 kg take 300 kg each.' },
      { title: 'Seven minutes free', body: 'Teams may talk freely.' },
      { title: 'Night: carrying', body: 'For three minutes the physicals carry **their own yard’s waste** clockwise along the track and set it down at other houses; rounds 3 and 6 run five minutes, counter-clockwise.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'After seven rounds teams rank by **the average waste of their own house and both neighbours** — lower is better.',
      'The bottom two teams are eliminated.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Moving another team’s waste or leaving the marked lanes is forbidden; dropping waste outside them brings a penalty.',
      'Holdings are hidden; brains see them only through their physical’s head camera. All averages are announced once, after round 3.',
      'Number cards were hidden in coloured envelopes, located by solving a logic puzzle.',
      'Waste came in 10 kg units in rounds 1–3, and also in 50 kg units from round 4.',
      'Before round 4 the first team to solve a quiz won an item that swaps the seats of any two teams; the waste stays where it was.',
      'The pre-test winner set the first seating; the last team started with 50 kg extra.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'The scoring rule **makes neighbours partners**, and that changes both day and night.' },
    { type: 'cards', items: [
      { title: 'Next door does not count as away', body: 'Your neighbours are inside your score, so waste dumped next door leaves your total unchanged. To lower it you must carry waste **at least two houses along** — the physical’s strength over three minutes is the score.' },
      { title: 'Who will dump on you', body: 'Likewise, your neighbours gain nothing by dumping on you. The threat comes from teams two or three houses away: neighbours are allies, the far side is the rival.' },
      { title: 'Cards are a sealed bid', body: 'Everyone plays 1–7 once, so everyone plays a 7 eventually; meeting another 7 doubles or triples the load. If played cards are seen, counting them reveals what others hold, and the last round is fully determined.' },
      { title: 'Big numbers on light loads', body: 'With loads from 100 to 250 kg, everyone wants to save high cards while heavy loads remain — and if all do, high cards collide in one round and the multiplier bites.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Hol’s der Geier (Raj)', players: '2–5', alike: 'Everyone plays from the same number set at once; the highest takes the round’s card.', differs: 'Ties cancel there; here they multiply the penalty.' },
    { name: '6 nimmt!', players: '2–10', alike: 'Simultaneous card play to avoid taking a penalty pile.', differs: 'No neighbours or seating, and no physical carrying.' },
  ],
  note: 'The envelope puzzle and the item quiz are not reproduced.',
});

export const quizArena = syncGame('quiz-arena', 'main', { ko: '스테이지 2', en: 'Stage 2' }, ['equationSignal', 'nemoCount'], {
  meta: {
    title: '퀴즈 아레나 규칙 — 싱크로게임 스테이지 2, 피지컬이 끝내야 열리는 문제',
    description: 'tvN 「싱크로게임」 스테이지 2 퀴즈 아레나의 규칙을 정리했어요. 피지컬 종목 5가지와 수리·공간지각·창의·추론·패턴 퀴즈, 서로 다음 종목과 분야를 고르는 방식, 10분 타이머, 오답 −1, 정답 +3 또는 2점 빼앗기, 종목을 못 끝내면 −3, 9점 선착순 진출과 하위 2팀 탈락.',
    keywords: ['퀴즈 아레나', '싱크로게임 퀴즈 아레나', '싱크로게임 스테이지 2', '싱크로게임 게임'],
  },
  title: '퀴즈 아레나 — 싱크로게임 스테이지 2',
  name: '퀴즈 아레나',
  lead: '피지컬이 운동 종목을 끝내고 버튼을 눌러야 브레인의 화면에 문제가 떠요. 몸이 늦으면 머리는 시작조차 못 해요.',
  summary: '피지컬이 종목을 마쳐야 브레인에게 퀴즈가 열리는 점수 경쟁. 9점이면 바로 진출, 하위 2팀은 탈락.',
  setup: [
    { type: 'list', items: [
      '**인원**: 님비 레이스를 통과한 4팀.',
      '**피지컬 종목 5가지**: 박스 점프, 스프린트 레이스, 슬레드 끌기·밀기, 네트 클라이밍, 몸싸움 줄다리기.',
      '**퀴즈 분야 5가지**: 수리, 공간지각, 창의, 추론, 패턴.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '종목과 분야', body: '1라운드는 종목과 분야를 무작위로 정해요. 2라운드부터는 **퀴즈를 맞힌 팀이 다음 피지컬 종목**을, **피지컬 1등 팀이 다음 퀴즈 분야**를 골라요. 직전 라운드와 같은 종목·분야는 고를 수 없어요.' },
      { title: '피지컬', body: '피지컬이 종목을 끝내고 버튼을 누르는 순간, 그 팀 브레인의 모니터에 문제가 나타나요. 가장 먼저 문제를 본 팀을 기준으로 10분 타이머가 돌아요.' },
      { title: '풀이와 제출', body: '먼저 푼 팀은 피지컬이 단상 위 버튼을 눌러 답을 낼 기회를 얻어요.' },
      { title: '판정', body: '오답이면 1점을 잃고 기회가 다른 팀으로 넘어가요. 정답이면 **3점을 얻거나, 원하는 팀의 점수 2점을 빼앗아요.**' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**9점**에 먼저 닿은 팀은 그 즉시 파이널로 진출해요.',
      '마지막에 남은 하위 2팀은 탈락해요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '피지컬이 종목을 아직 끝내지 못했는데 다른 팀이 정답을 맞히면, 라운드가 그대로 끝나고 **3점을 잃어요**.',
      '모든 팀은 10분 안에 종목과 풀이를 모두 마쳐야 해요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '퀴즈 아레나는 **몸이 머리의 시작 시간을 정하는** 게임이에요. 브레인이 아무리 빨라도 피지컬이 늦으면 문제를 늦게 봐요.' },
    { type: 'cards', items: [
      { title: '서로의 약점을 고르기', body: '퀴즈를 맞힌 팀이 다음 운동 종목을, 운동 1등 팀이 다음 퀴즈 분야를 정해요. 자기 팀이 강한 쪽을 고를 수도 있고, 앞선 팀이 약한 쪽을 고를 수도 있어요. 같은 것을 연달아 고를 수 없으니 몇 라운드 앞을 내다봐야 해요.' },
      { title: '−3이 가장 무서워요', body: '운동을 끝내지 못한 채 누군가 정답을 내면 3점을 잃어요. 정답 한 번(+3)이 그대로 지워지는 셈이라, 피지컬은 브레인이 포기한 라운드에도 종목만은 끝까지 마쳐야 해요. 반대로 빨리 푼 팀은 정답 한 번으로 느린 팀들을 한꺼번에 깎을 수 있어요.' },
      { title: '+3이냐, 빼앗기냐', body: '9점에 가까운 팀이 있으면 그 팀에게서 2점을 빼앗아 진출을 막는 선택이 생겨요. 탈락은 하위 2팀이니, 결국 중요한 건 나보다 아래 있는 팀과의 거리예요.' },
      { title: '오답은 −1', body: '틀리면 1점을 잃고 기회까지 넘어가요. 확신이 없을 때 서둘러 누르는 것보다, 다른 팀의 오답을 기다리는 것이 나을 때도 있어요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '트리비얼 퍼수트 (Trivial Pursuit)', players: '2–6명', alike: '분야가 나뉜 문제를 맞혀 점수를 모아요.', differs: '분야를 상대가 골라 주지 않고, 몸으로 하는 단계가 없어요.' },
    { name: '리코셰 로봇 (Ricochet Robots)', players: '1명 이상', alike: '같은 문제를 모두 동시에 풀고, 먼저 답을 낸 사람이 기회를 얻어요.', differs: '틀렸을 때 기회가 넘어가는 대신 다음 사람이 답을 보여 줘요.' },
  ],
  note: '퀴즈 문제는 옮기지 않았어요. 정답 팀이 빼앗은 2점을 자기 점수에 더하는지는 자료에서 분명하지 않아요.',
}, {
  meta: {
    title: 'Quiz Arena rules — Synchro Game stage 2, the quiz opens when the physical finishes',
    description: 'The rules of Quiz Arena (퀴즈 아레나), stage 2 of tvN’s Synchro Game: five fitness events and five quiz categories, teams choosing each other’s next event and category, a ten-minute timer, −1 for a wrong answer, +3 or steal 2 for a right one, −3 for an unfinished event, first to 9 advances and the bottom two go.',
    keywords: ['Quiz Arena', 'Synchro Game stage 2', 'Synchro Game games'],
  },
  title: 'Quiz Arena — Synchro Game stage 2',
  name: 'Quiz Arena',
  lead: 'A question appears on the brain’s screen only when the physical finishes an event and hits the button. A slow body means a late start for the mind.',
  summary: 'A points race where each quiz opens only after the physical finishes an event; 9 points advances, the bottom two go.',
  setup: [
    { type: 'list', items: [
      '**Players**: the four teams left after Nimby Race.',
      '**Five events**: box jump, sprint, sled pull and push, net climb, and a tug of war.',
      '**Five quiz categories**: maths, spatial, creative, reasoning, pattern.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Event and category', body: 'Round 1 is random. Afterwards **the team that answered the quiz picks the next event** and **the event winner picks the next category**; neither may repeat the previous round’s.' },
      { title: 'Physical', body: 'When the physical finishes and presses the button, the quiz appears on the brain’s monitor; a ten-minute timer runs from the first team to see it.' },
      { title: 'Answer', body: 'The first team to solve gets to answer: the physical presses a button on the podium.' },
      { title: 'Judging', body: 'Wrong: −1 and the chance passes on. Right: **+3, or take 2 points from a team of your choice.**' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'A team reaching **9 points** advances to the final at once.',
      'The bottom two teams left at the end are eliminated.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'If another team answers correctly while your physical has not finished the event, the round ends and you **lose 3 points**.',
      'Every team must finish both event and puzzle within ten minutes.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'In Quiz Arena **the body sets the mind’s start time**: however quick the brain, a slow physical means a late look at the question.' },
    { type: 'cards', items: [
      { title: 'Choosing for each other', body: 'Quiz winners pick the next event, event winners the next category — your own strength or the leader’s weakness — and no repeats, so plan a few rounds ahead.' },
      { title: '−3 is the big one', body: 'An unfinished event when someone answers costs 3, wiping out a whole correct answer. Physicals must finish even in rounds the brain has given up on; fast solvers can dock every slow team at once.' },
      { title: '+3 or steal', body: 'With a team close to 9, taking 2 from it can block its advance. Elimination is the bottom two, so the gap to the teams below you is what counts.' },
      { title: 'Wrong costs 1', body: 'A miss loses a point and the chance; sometimes waiting for another team’s miss beats a rushed answer.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Trivial Pursuit', players: '2–6', alike: 'Score by answering questions in set categories.', differs: 'Opponents don’t choose your category, and there is no physical stage.' },
    { name: 'Ricochet Robots', players: '1+', alike: 'Everyone solves the same puzzle at once; the first to call it gets the chance.', differs: 'A wrong solution passes to the next caller rather than costing points.' },
  ],
  note: 'Quiz questions are not reproduced. Whether the stolen 2 points are added to the stealing team is not clear in the sources.',
});

export const mazeWarehouse = syncGame('maze-warehouse', 'final', { ko: '파이널 스테이지', en: 'Final stage' }, ['blindGomoku', 'mineOblivion'], {
  meta: {
    title: '미로 물류창고 규칙 — 싱크로게임 파이널, 미로에서 물건을 찾아 빙고 한 줄',
    description: 'tvN 「싱크로게임」 파이널 스테이지 미로 물류창고의 규칙을 정리했어요. 5×5 주문서 빙고판, 8개 분류 64가지 물품, 피지컬이 중량바를 들 때만 보이는 배치도, 한 칸을 두 팀이 다툴 수 있는 점유 규칙, 한 줄 빙고와 13칸 선착 규칙.',
    keywords: ['미로 물류창고', '싱크로게임 미로 물류창고', '싱크로게임 파이널', '싱크로게임 결승', '빙고 게임'],
  },
  title: '미로 물류창고 — 싱크로게임 파이널 스테이지',
  name: '미로 물류창고',
  lead: '빙고판 25칸에는 칸마다 다른 주문서가 붙어 있어요. 미로 속 창고에서 주문대로 물건을 가져와 먼저 한 줄을 채우는 팀이 우승해요.',
  summary: '두 팀이 미로에서 주문서대로 물건을 가져와 5×5 빙고 한 줄을 먼저 채우는 결승. 배치도는 누군가 중량바를 들 때만 보여요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 퀴즈 아레나를 통과한 2팀.',
      '**빙고판**: 5×5, 25칸. 칸마다 서로 다른 주문서(물품, 크기, 색, 개수)가 적혀 있어요.',
      '**창고**: 미로 안에 물품이 8개 분류, 분류마다 8가지씩 크기와 색을 달리해 진열돼 있어요.',
      '**배치도**: 미로 한가운데 모니터에 물품 배치도가 있어요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '배치도 보기', body: '피지컬이 모니터 앞 **중량바를 들어 올리고 있는 동안에만** 배치도가 보이고, 그 화면이 **두 팀 브레인 모두**에게 전송돼요. 혼자 들어도, 둘이 함께 들어도 되지만 일정 높이 아래로 내려가면 다시 가려져요.' },
      { title: '물건 가져오기', body: '브레인이 위치를 알려 주면 피지컬이 미로에서 주문서에 맞는 물건을 찾아 나와요.' },
      { title: '빙고판 확인', body: '피지컬이 미로를 나와 빙고판 앞 버저를 누르는 순간부터 그 팀 브레인도 빙고판 현황을 실시간으로 볼 수 있어요.' },
      { title: '칸 점유', body: '주문과 맞는 물건을 올리면 그 칸을 차지해요. 한 팀이 여러 칸을 가질 수 있고, 두 팀이 같은 칸에 물건을 올릴 수도 있어요. 이때는 **나중에 올린 쪽**이 그 칸을 차지해요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '가로, 세로, 대각선 중 **한 줄 빙고**를 먼저 만든 팀이 우승해요.',
      '어느 팀도 빙고를 만들 수 없는 상황이 되면 규칙이 "**13칸을 먼저 차지한 팀**이 승리"로 바뀌어요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['주문서와 크기·색·개수가 하나라도 다르면 그 칸을 차지할 수 없어요.'] },
  ],
  analysis: [
    { type: 'p', text: '미로 물류창고의 묘미는 **배치도가 두 팀에게 똑같이 보인다**는 점이에요.' },
    { type: 'cards', items: [
      { title: '누가 바를 들까', body: '중량바를 드는 쪽은 그동안 물건을 나르지 못하는데, 보이는 배치도는 상대 브레인도 함께 봐요. 서로 상대가 들어 주기를 바라는 "치킨 게임"이 생기기 쉬워요. 브레인이 한 번 볼 때 최대한 많이 외워 두면 바를 드는 시간을 줄일 수 있어요.' },
      { title: '싼 줄을 고르기', body: '주문서마다 가져올 양이 달라요(한 개짜리부터 여러 개, 모든 크기나 모든 색을 요구하는 칸까지). 가로·세로·대각선 12줄 가운데 다섯 칸의 주문이 가장 가벼운 줄을 찾는 게 브레인의 첫 일이에요.' },
      { title: '빼앗을 수 있는 칸', body: '나중에 올린 쪽이 칸을 가져가므로, 상대가 4칸을 채운 줄의 한 칸을 다시 채워 막을 수 있어요. 공격과 수비를 함께 하는 칸(두 팀의 줄이 겹치는 칸)이 가장 값져요.' },
      { title: '13칸 규칙', body: '서로 막기만 해서 빙고가 안 나면, 25칸의 과반인 13칸 경쟁으로 바뀌어요. 그때는 줄보다 칸 수가 중요해져, 가벼운 주문부터 많이 채우는 쪽이 유리해요.' },
    ], columns: 1 },
  ],
  similar: [
    { name: '빙고 (Bingo)', players: '2명 이상', alike: '5×5 판에서 가로·세로·대각선 한 줄을 먼저 채우면 이겨요.', differs: '빙고는 불러 주는 숫자로 칸이 채워지고, 상대 칸을 빼앗을 수 없어요.' },
    { name: '고블렛 (Gobblet)', players: '2명', alike: '이미 차지된 칸도 위에 덮어 빼앗을 수 있는 한 줄 만들기 게임이에요.', differs: '4×4 판이고, 더 큰 말로만 덮을 수 있어요.' },
  ],
  note: '빙고판의 주문서 내용은 옮기지 않았어요.',
}, {
  meta: {
    title: 'Maze Warehouse rules — Synchro Game final, fetch goods from a maze for a bingo line',
    description: 'The rules of the Maze Warehouse (미로 물류창고), the final of tvN’s Synchro Game: a 5×5 board of order slips, 64 goods in eight categories, a floor plan visible only while a weight bar is held up, cells both teams can contest, one bingo line to win or first to 13 cells.',
    keywords: ['Maze Warehouse', 'Synchro Game final', 'Synchro Game games', 'bingo game'],
  },
  title: 'Maze Warehouse — Synchro Game final stage',
  name: 'Maze Warehouse',
  lead: 'Each of the 25 bingo cells carries a different order. Fetch the right goods from a warehouse maze and complete a line first.',
  summary: 'The final: two teams fetch goods from a maze to fill orders on a 5×5 bingo; the floor plan shows only while someone holds up a weight bar.',
  setup: [
    { type: 'list', items: [
      '**Players**: the two teams left after Quiz Arena.',
      '**Board**: 5×5, each cell an order slip (item, size, colour, quantity).',
      '**Warehouse**: goods in eight categories of eight items each, in different sizes and colours, inside a maze.',
      '**Floor plan**: on a monitor at the centre of the maze.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'See the plan', body: 'The plan shows **only while a physical holds a weight bar up**, and it is sent to **both teams’ brains**. One or two people may lift; below a set height it hides again.' },
      { title: 'Fetch', body: 'Guided by the brain, the physical finds goods matching an order.' },
      { title: 'See the board', body: 'Once the physical leaves the maze and hits the buzzer by the board, that team’s brain sees the board live.' },
      { title: 'Claim', body: 'Goods matching an order claim the cell. A team may hold many cells, and both may stock the same cell — **the later one** holds it.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'The first **line** — row, column or diagonal — wins.',
      'If no line can be made, the rule switches to **first to 13 cells**.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['Goods that differ from the order in size, colour or count do not claim the cell.'] },
  ],
  analysis: [
    { type: 'p', text: 'The twist is that **the floor plan is shown to both teams alike**.' },
    { type: 'cards', items: [
      { title: 'Who holds the bar', body: 'Whoever lifts cannot fetch, yet the rival brain sees the plan too — a game of chicken. A brain that memorises as much as possible per look cuts the lifting time.' },
      { title: 'Pick a cheap line', body: 'Orders range from one item to several, or every size or colour. The brain’s first job is to find which of the 12 lines has the lightest five orders.' },
      { title: 'Cells can be stolen', body: 'The later stock wins a cell, so a rival’s four-in-a-row can be broken by restocking one cell. Cells on both teams’ lines are worth most.' },
      { title: 'The 13-cell rule', body: 'If blocking stalls every line, the race becomes a majority of 25 cells, and many light orders beat one clever line.' },
    ], columns: 1 },
  ],
  similar: [
    { name: 'Bingo', players: '2+', alike: 'First complete row, column or diagonal on a 5×5 card wins.', differs: 'Cells are filled by called numbers and cannot be taken.' },
    { name: 'Gobblet', players: '2', alike: 'A line game where occupied cells can be taken by covering them.', differs: 'A 4×4 board, and only bigger pieces may cover.' },
  ],
  note: 'The order slips on the board are not reproduced.',
});
