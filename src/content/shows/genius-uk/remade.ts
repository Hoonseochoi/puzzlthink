// Genius Game (UK), games reused from the Korean The Genius: Same or Different (결! 합!), Zombie Game, Poker Face
// (인디언 포커), Black and White (흑과 백), Diamond Dilemma (콩의 딜레마) and Picture Hunt (같은 그림 찾기).
// Each page gives the rules briefly, what the British version changed, and links to the original's full page.
import { ukGame } from './shared';

export const sameOrDifferent = ukGame({
  slug: 'same-or-different', kind: 'death', ep: [1, 8], related: ['nemoCount', 'hexagon', 'colorlink'], check: 'site',
  when: { ko: '1회전 데스매치 · 결승 1경기', en: 'Round 1 death match, final game 1' },
  original: ['the-genius-1', 'gyul-hap'],
  site: { id: 'gyulhap', name: { ko: '결! 합!', en: 'Gyul! Hap!' }, file: 'src/lib/gyulhap.ts' },
}, {
  meta: {
    title: '세임 오어 디퍼런트(결! 합!) 규칙 — 영국판 더 지니어스 1회전 데스매치·결승 1경기',
    description: 'ITV 「Genius Game」의 Same or Different는 더 지니어스의 결! 합!이에요. 그림 9장에서 세 속성이 모두 같거나 모두 다른 세 장 찾기, 맞히면 +1·틀리면 −1, 남은 합이 없을 때의 결(Complete) +3, 영국판의 5라운드·버저·결승 아이템까지 정리하고 PUZZLTHINK에서 바로 플레이.',
    keywords: ['결합', '결! 합!', 'Same or Different', '영국판 더 지니어스', 'Genius Game', '결합 게임'],
  },
  title: '세임 오어 디퍼런트(결! 합!) — 영국판 더 지니어스 1회전 데스매치·결승 1경기',
  name: '세임 오어 디퍼런트 (Same or Different) = 결! 합!',
  lead: '영국판의 첫 데스매치이자 결승 첫 경기는 원작의 결! 합!이었어요. 규칙은 그대로이고, 라운드 수가 절반으로 줄고 "합!" 대신 버저를 눌러요.',
  summary: '원작 결! 합!을 그대로 가져온 관찰·계산 대결. 영국판에서는 5라운드에 버저를 쓰고, 결승에서는 아이템이 붙었어요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 1:1.',
      '**그림**: 도형 3종 × 도형 색 3종 × 배경색 3종을 조합한 27장 중, 라운드마다 9장이 판에 깔려요.',
      '**라운드**: 영국판은 **5라운드**예요. 원작은 10라운드였어요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '합 찾기', body: '세 속성이 각각 모두 같거나 모두 다른 세 장이 "합"이에요. 찾으면 버저를 누르고 세 그림의 번호를 말해요.' },
      { title: '채점', body: '맞으면 +1점, 틀리면 −1점이에요.' },
      { title: '결 (Complete)', body: '더 이상 합이 없다고 생각하면 "Complete"를 선언해요. 맞으면 +3점, 틀리면 감점이에요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '5라운드 합계 점수가 높은 사람이 이겨요. 1회전에서는 진 사람이 탈락했고, 결승에서는 3전 2선승의 첫 경기였어요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '원작과 달리 점수를 라운드 끝에 발표하지 않고 화면에 실시간으로 보여 줘요.',
      '"합!"을 외치는 대신 각자 앞의 버저를 눌러요. 결은 영어 방송에서 "Complete"로 옮겨졌어요.',
      '**결승의 아이템**: 이 경기에서는 "합 개수 공개(Reveal)", "점수 2배(Double)", "첫 실점 막기(Penalty Blocker)"를 쓸 수 있었고, 모든 경기에 쓰는 "무효화(Invalidate)", "훔치기(Steal)"도 있었어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '라운드가 10개에서 5개로 줄면서 한 번의 결이 차지하는 비중이 커졌어요. 결은 +3점이라, 짧은 경기에서는 **결을 정확히 판단하는 능력**이 합을 하나 더 찾는 속도보다 중요해져요. 반대로 확신 없는 결은 감점과 함께 흐름을 넘겨줘요.' },
    { type: 'p', text: '결승에서 쓰인 "점수 2배"는 얻는 점수와 잃는 점수를 모두 두 배로 만들어요. 앞선 쪽에게는 위험하고, 뒤진 쪽에게는 따라잡을 기회예요. "첫 실점 막기"가 있는 라운드에는 과감한 결 선언이 덜 위험해지니, 상대의 아이템을 보고 내 선언 기준을 바꾸는 것도 전략이에요.' },
  ],
  siteDiff: [
    { type: 'list', items: [
      'PUZZLTHINK 결! 합!은 그림 27장 중 9장, 합 +1·오답 −1, 결 +3이라는 원작의 핵심 규칙을 그대로 써요.',
      '라운드 수와 제한 시간은 사이트 설정을 따르고, 영국판의 버저나 결승 아이템은 없어요.',
    ] },
  ],
  similar: [
    { name: '셋 (SET)', players: '1명 이상', alike: '네 속성이 각각 모두 같거나 모두 다른 세 장을 먼저 찾아 외치는 같은 원리예요.', differs: '셋은 속성이 4가지(81장)이고, 남은 세트가 없다고 선언하는 "결" 규칙이 없어요.' },
  ],
}, {
  meta: {
    title: 'Same or Different rules — Genius Game round 1 death match and final game 1',
    description: 'Same or Different on ITV’s Genius Game is The Genius’s Gyul! Hap!: find three of nine pictures whose three features are all the same or all different, +1 or −1, +3 for a correct “Complete”, plus the British version’s five rounds, buzzers and final advantages. Playable on PUZZLTHINK.',
    keywords: ['Same or Different', 'Gyul Hap', 'Genius Game', 'Genius Game ITV', 'The Genius UK'],
  },
  title: 'Same or Different (Gyul! Hap!) — Genius Game round 1 death match and final game 1',
  name: 'Same or Different (Gyul! Hap!)',
  lead: 'The British version’s first death match and first final game was the original’s Gyul! Hap!. The rules are unchanged; it is half as long and played on buzzers.',
  summary: 'The original Gyul! Hap!, with five rounds and buzzers in the British version and advantages in the final.',
  setup: [
    { type: 'list', items: [
      '**Players**: one on one.',
      '**Pictures**: 27 combinations of three shapes × three shape colours × three backgrounds; nine are laid out each round.',
      '**Rounds**: **five** in the British version (ten in the original).',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Find a set', body: 'Three pictures whose features are each all the same or all different form a set. Hit your buzzer and call the three numbers.' },
      { title: 'Scoring', body: '+1 for a set, −1 for a wrong call.' },
      { title: 'Complete', body: 'If you think no sets remain, call “Complete”: +3 if right, a penalty if wrong.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['The higher total after five rounds wins. In round 1 the loser was eliminated; in the final it was game one of a best-of-three.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Scores were shown live on screen rather than announced at the end of each round.',
      'Players pressed buzzers instead of shouting “Hap!”; the original’s “Gyul!” became “Complete”.',
      '**Final advantages**: Reveal (number of sets this round), Double (points won and lost doubled) and Penalty Blocker (first penalty cancelled), plus Invalidate and Steal, usable in any final game.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Halving the rounds makes each Complete weigh more. At +3, **judging Complete correctly** matters more in a short match than finding one more set quickly — and a hopeful Complete costs points and momentum.' },
    { type: 'p', text: 'Double in the final doubles losses as well as gains: risky for the leader, a lifeline for the trailer. In a round covered by Penalty Blocker a bold Complete is cheaper, so reading the opponent’s advantages should shift your own threshold.' },
  ],
  siteDiff: [
    { type: 'list', items: [
      'PUZZLTHINK’s Gyul! Hap! keeps the core: nine of 27 pictures, +1/−1 for sets, +3 for a correct Complete.',
      'Round count and timers follow the site’s settings; there are no buzzers or final advantages.',
    ] },
  ],
  similar: [
    { name: 'SET', players: '1+', alike: 'The same principle: three cards whose features are each all the same or all different.', differs: 'SET has four features (81 cards) and no rule for declaring that no set remains.' },
  ],
});

export const zombieGame = ukGame({
  slug: 'zombie-game', kind: 'main', ep: 2, related: ['hiddenWord', 'hiddenWordLiar', 'russianRoulette'], check: 'remake',
  original: ['the-genius-1', 'zombie-game'],
}, {
  meta: {
    title: '좀비 게임 규칙 — 영국판 더 지니어스(Genius Game) 2회전 메인 매치, 원작과 달라진 점',
    description: 'ITV 「Genius Game」 2회전 메인 매치 좀비 게임(Zombie Game)의 규칙을 정리했어요. 숨은 최초 좀비, 1:1 터치, 인간끼리 터치하면 승점, 치료제, 터치하지 않으면 좀비가 되는 규칙에, 영국판에서 바뀐 20분 라운드·가넷 1개 치료제·우승 보상까지.',
    keywords: ['좀비 게임', 'Zombie Game', '영국판 더 지니어스', 'Genius Game', '더 지니어스 좀비 게임'],
  },
  title: '좀비 게임 — 영국판 더 지니어스 2회전 메인 매치',
  name: '좀비 게임 (Zombie Game)',
  lead: '원작 시즌1 4회전의 좀비 게임을 거의 그대로 가져왔어요. 숨은 좀비를 피해 인간끼리 손을 맞대 점수를 모으는 게임이고, 영국판은 시간과 보상을 손봤어요.',
  summary: '원작 좀비 게임의 영국판. 라운드가 짧아지고 치료제가 싸졌으며, 우승 보상은 어느 편이든 가넷 1개예요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 생존자 10명. 몇 명은 비밀리에 최초 좀비로 시작해요.',
      '**진행**: 3라운드. 영국판은 한 라운드가 **20분**이에요(원작 30분).',
      '**치료제**: 모두 하나씩 받고, 영국판은 **가넷 1개**로 더 살 수 있어요(원작 가넷 5개).',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '터치', body: '다른 플레이어와 공개적으로 1:1 터치를 해요. 인간끼리면 둘 다 승점 1점, 인간과 좀비면 인간이 감염돼요. 결과는 당사자만 알아요.' },
      { title: '치료제', body: '감염된 뒤 정해진 시간 안에 치료제를 먹으면 인간으로 돌아와요.' },
      { title: '라운드 끝', body: '한 라운드 동안 터치하지 않은 인간은 좀비가 돼요. 인간과 좀비의 수만 발표돼요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '인간이 남으면 승점이 가장 높은 인간이, 인간이 모두 감염되면 최초 좀비가 우승해요. 자세한 판정은 원작 페이지와 같아요.',
      '영국판에서는 인간 쪽이든 좀비 쪽이든 **우승 보상이 가넷 1개**로 정해졌어요. 원작처럼 승점만큼 가넷을 주는 규칙은 없어요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '보상 변경은 방송 규칙 설명에서는 짧게 넘어갔고, 회차 정리에 따로 적혀 있어요.',
      '원작에서 쓰였던 말장난을 이용한 정체 확인 방법은 영어 방송에서는 통하지 않았어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '치료제가 가넷 5개에서 1개로 싸지면서 **감염이 덜 치명적인 게임**이 됐어요. 감염된 인간이 치료제를 사서 돌아오기 쉬우니, 좀비 쪽은 인간을 전멸시키기 어렵고, 인간 쪽은 위험한 터치를 조금 더 과감하게 할 수 있어요.' },
    { type: 'p', text: '승점에 따른 가넷 보상이 사라진 것도 커요. 원작에서는 승점을 많이 쌓을수록 가넷이 늘었지만, 영국판에서는 우승만 하면 가넷 1개로 같아요. 그래서 터치 수를 늘리는 동기보다 **탈락 후보를 피하는 동기**가 더 강해지고, 인간끼리 똑같은 횟수만 터치해 동점을 만드는 원작의 안전 전략이 더 매력적이 돼요.' },
  ],
  similar: [
    { name: '레지스탕스: 아발론', players: '5–10명', alike: '숨은 편이 누군지 모른 채 함께 행동할 상대를 골라야 해요.', differs: '아발론은 정체가 바뀌지 않고, 감염이 없어요.' },
    { name: '한밤의 늑대인간', players: '3–10명', alike: '말과 행동만으로 숨은 상대 편을 찾아내요.', differs: '한 밤과 한 번의 투표로 끝나요.' },
  ],
}, {
  meta: {
    title: 'Zombie Game rules — Genius Game (ITV) round 2 main match, and what changed',
    description: 'The rules of Zombie Game, round 2 main match of ITV’s Genius Game: hidden first zombies, one-on-one touches, points for human-human touches, cures, and turning if you never touch — plus the British changes: 20-minute rounds, a one-garnet cure and a flat winner’s reward.',
    keywords: ['Zombie Game', 'Genius Game', 'Genius Game ITV', 'The Genius zombie game'],
  },
  title: 'Zombie Game — Genius Game round 2 main match',
  name: 'Zombie Game',
  lead: 'Season one’s Zombie Game came over almost unchanged: humans touch hands to score while hidden zombies spread infection. The British version adjusted the clock and the rewards.',
  summary: 'The original Zombie Game with shorter rounds, a cheaper cure and a flat one-garnet reward for either side.',
  setup: [
    { type: 'list', items: [
      '**Players**: the ten survivors; a few secretly start as zombies.',
      '**Rounds**: three, of **20 minutes** each (30 in the original).',
      '**Cures**: one each, and more cost **one garnet** (five in the original).',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Touch', body: 'Touch hands one on one in the open. Two humans each score a point; a zombie infects a human. Only the two players know the result.' },
      { title: 'Cure', body: 'Taking a cure within the time allowed after infection turns you human again.' },
      { title: 'End of round', body: 'A human who touched nobody that round turns. Only the numbers of humans and zombies are announced.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'If humans survive, the top-scoring human wins; if all are infected, the original zombies win. The detailed outcomes follow the original page.',
      'In the British version **the winner’s reward is one garnet** whichever side wins; there is no garnet-per-point payout.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'The reward change was skipped over in the on-air explanation and is recorded in the episode summary.',
      'A wordplay trick used to check identities in the Korean original did not carry over into English.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Cutting the cure from five garnets to one makes **infection far less final**. Infected humans can buy their way back, so wiping out humanity is harder for the zombies and risky touches are cheaper for the humans.' },
    { type: 'p', text: 'Dropping the per-point garnets matters as well. A bigger score no longer pays more, so the motive shifts from piling up touches to **avoiding the candidate spot**, which makes the original’s safe play — humans touching each other the same number of times to finish level — even more attractive.' },
  ],
  similar: [
    { name: 'The Resistance: Avalon', players: '5–10', alike: 'You must choose whom to act with without knowing who is on the hidden side.', differs: 'Roles never change; there is no infection.' },
    { name: 'One Night Ultimate Werewolf', players: '3–10', alike: 'Find the hidden side from talk and behaviour alone.', differs: 'It is one night and one vote.' },
  ],
});

export const pokerFace = ukGame({
  slug: 'poker-face', kind: 'death', ep: 3, related: ['twoSidedPoker', 'hitStay', 'sniperHoldem'], check: 'site',
  original: ['the-genius-1', 'indian-poker'],
  site: { id: 'indianPoker', name: { ko: '인디언 포커', en: 'Indian Poker' }, file: 'src/lib/indianPoker.ts' },
}, {
  meta: {
    title: '포커 페이스(인디언 포커) 규칙 — 영국판 더 지니어스 3회전 데스매치',
    description: 'ITV 「Genius Game」 3회전 데스매치 Poker Face는 더 지니어스의 인디언 포커예요. 이마에 붙인 1–10 카드, 상대 카드만 보고 베팅, 10을 접으면 벌칙, 칩 30개에서 시작해 라운드마다 커지는 기본 베팅까지 정리하고 PUZZLTHINK에서 바로 플레이.',
    keywords: ['인디언 포커', 'Poker Face', '포커 페이스', '영국판 더 지니어스', 'Genius Game', '인디언포커'],
  },
  title: '포커 페이스(인디언 포커) — 영국판 더 지니어스 3회전 데스매치',
  name: '포커 페이스 (Poker Face) = 인디언 포커',
  lead: '이름만 바뀐 인디언 포커예요. 내 카드는 이마에 붙여 못 보고, 상대 카드만 보며 걸지 접을지를 정해요. 영국판은 가넷을 칩으로 바꿀 수 없고, 판이 거듭될수록 기본 베팅이 커져요.',
  summary: '원작 인디언 포커의 영국판. 칩 30개로 시작하고 라운드가 지날수록 기본 베팅이 올라 승부가 빨라져요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 1:1.',
      '**카드**: 1–10 두 장씩 20장.',
      '**칩**: 각자 30개. 원작과 달리 **가넷을 칩으로 바꿀 수 없어요**.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '카드', body: '한 장씩 받아 보지 않고 이마에 붙여요. 상대 카드만 보여요.' },
      { title: '베팅', body: '기본 베팅 뒤 콜·레이즈·폴드로 베팅해요. 영국판은 **판이 거듭될수록 기본 베팅이 늘어나요**.' },
      { title: '공개', body: '콜이 되면 카드를 열고, 높은 숫자가 판돈을 가져가요.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['상대의 칩을 모두 가져오면 이겨요. 진 사람은 탈락이에요.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      '10을 들고 접었을 때의 벌칙, 비긴 판의 판돈 이월 같은 세부 규칙은 원작과 같아요.',
      '기본 베팅이 몇 판마다 얼마씩 늘었는지는 정리에 구체적으로 적혀 있지 않아요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '기본 베팅이 점점 커지는 것은 **경기를 끝내기 위한 장치**예요. 초반에는 작은 판돈으로 상대의 습관(몇 이상이면 받는지, 언제 블러핑하는지)을 읽고, 후반에는 기본 베팅만으로도 칩이 크게 오가니 초반에 읽어 둔 정보가 곧 승부가 돼요.' },
    { type: 'p', text: '가넷을 칩으로 바꿀 수 없으니, 가넷이 많은 플레이어가 칩을 더 들고 시작하는 원작의 이점도 사라졌어요. 두 사람이 같은 30개로 시작하는 **순수한 1:1 심리전**이에요.' },
  ],
  siteDiff: [
    { type: 'list', items: [
      'PUZZLTHINK 인디언 포커는 원작의 1–10 카드, 이마 카드, 10 폴드 벌칙을 바탕으로 만들었어요. 시작 칩과 기본 베팅은 사이트 설정을 따라요.',
    ] },
  ],
  similar: [
    { name: '블라인드 맨스 블러프 (Blind Man’s Bluff)', players: '2명 이상', alike: '카드를 이마에 대고 남의 카드만 보며 거는 같은 놀이예요.', differs: '정해진 칩 규칙이나 10 폴드 벌칙이 없는 술자리 놀이에 가까워요.' },
  ],
}, {
  meta: {
    title: 'Poker Face (Indian Poker) rules — Genius Game round 3 death match',
    description: 'Poker Face on ITV’s Genius Game is The Genius’s Indian Poker: a 1–10 card on your forehead, bet seeing only the opponent’s card, a penalty for folding a 10, 30 chips each and a base bet that grows as the hands go on. Playable on PUZZLTHINK.',
    keywords: ['Poker Face', 'Indian Poker', 'Genius Game', 'Genius Game ITV', 'The Genius UK'],
  },
  title: 'Poker Face (Indian Poker) — Genius Game round 3 death match',
  name: 'Poker Face (Indian Poker)',
  lead: 'Indian Poker under a new name: your own card is on your forehead, so you bet seeing only your opponent’s. Garnets cannot be turned into chips, and the base bet rises as the hands go on.',
  summary: 'The original Indian Poker with 30 chips each and a rising base bet that speeds the match up.',
  setup: [
    { type: 'list', items: [
      '**Players**: one on one.',
      '**Cards**: two each of 1–10, twenty in all.',
      '**Chips**: 30 each; unlike the original, **garnets cannot be exchanged for chips**.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Cards', body: 'Each takes a card unseen and holds it to their forehead.' },
      { title: 'Betting', body: 'After the base bet, call, raise or fold. In this version **the base bet grows as the hands go on**.' },
      { title: 'Showdown', body: 'On a call, the higher card takes the pot.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['Take all your opponent’s chips to win; the loser is eliminated.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      'The 10-fold penalty and carrying a tied pot forward follow the original.',
      'Exactly how and when the base bet rose is not written down in detail.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'A rising base bet is **a device to end the match**. Early hands are cheap chances to read habits — what number someone calls on, when they bluff — and later even the base bet moves serious chips, so early reads decide it.' },
    { type: 'p', text: 'With no garnet-for-chips exchange, a garnet-rich player no longer starts with a bigger stack. It is a **pure one-on-one duel** from an equal 30.' },
  ],
  siteDiff: [
    { type: 'list', items: ['PUZZLTHINK’s Indian Poker is built on the original’s 1–10 forehead cards and 10-fold penalty; starting chips and base bets follow the site’s settings.'] },
  ],
  similar: [
    { name: 'Blind Man’s Bluff', players: '2+', alike: 'The same forehead-card idea: you see everyone’s card but your own.', differs: 'It is a casual game with no fixed chip rules or 10-fold penalty.' },
  ],
});

export const blackAndWhite = ukGame({
  slug: 'black-and-white', kind: 'death', ep: 5, related: ['blackWhite2', 'indianPoker', 'twoSidedPoker'], check: 'site',
  original: ['the-genius-2', 'black-and-white'],
  site: { id: 'blackWhite', name: { ko: '흑과 백', en: 'Black and White' }, file: 'src/lib/blackWhite.ts' },
}, {
  meta: {
    title: '블랙 앤 화이트(흑과 백) 규칙 — 영국판 더 지니어스 5회전 데스매치',
    description: 'ITV 「Genius Game」 5회전 데스매치 Black and White는 더 지니어스의 흑과 백이에요. 0–8 타일 9장, 짝수는 흑·홀수는 백, 색만 보고 응수, 높은 숫자가 승점, 숫자는 비공개까지 정리하고, 영국판에서 달라진 첫 선 규칙과 PUZZLTHINK 플레이 링크를 함께.',
    keywords: ['흑과 백', '흑과백', 'Black and White', '영국판 더 지니어스', 'Genius Game'],
  },
  title: '블랙 앤 화이트(흑과 백) — 영국판 더 지니어스 5회전 데스매치',
  name: '블랙 앤 화이트 (Black and White) = 흑과 백',
  lead: '원작 시즌2의 흑과 백이 그대로 나왔어요. 0–8 타일을 한 장씩 내 높은 숫자가 이기지만, 상대 타일은 색만 보여요. 달라진 것은 첫 선을 정하는 방법 하나예요.',
  summary: '원작 흑과 백을 그대로 쓴 1:1 추리 게임. 영국판에서는 지목당한 사람이 첫 라운드의 선이에요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 1:1.',
      '**타일**: 각자 0–8 아홉 장. 짝수(0·2·4·6·8)는 흑, 홀수(1·3·5·7)는 백.',
      '**첫 선**: 영국판에서는 **데스매치 상대로 지목된 사람**이 자동으로 1라운드의 선이에요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '선이 낸다', body: '선이 타일 한 장을 숫자가 보이지 않게 내요. 상대는 색만 봐요.' },
      { title: '응수', body: '후가 타일 한 장을 내요.' },
      { title: '판정', body: '높은 숫자를 낸 사람이 1점을 얻고 다음 선이 돼요. 낸 숫자는 공개되지 않아요.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['아홉 번 겨룬 뒤 점수가 높은 사람이 이기고, 진 사람은 탈락이에요.'] },
  ],
  exceptions: [
    { type: 'list', items: ['첫 선 말고는 원작 규칙과 모두 같아요. 동점 처리도 원작 페이지를 따라요.'] },
  ],
  analysis: [
    { type: 'p', text: '첫 선을 지목당한 사람에게 준 것은 작은 변화지만 의미가 있어요. 흑과 백에서 선은 먼저 색을 드러내는 쪽이라, 정보 면에서는 오히려 불리할 수 있어요. 지목한 쪽(탈락 후보)은 상대의 첫 색을 보고 응수하며 시작해요.' },
    { type: 'p', text: '나머지는 원작과 같아서, **남은 타일을 정확히 지워 가는 기록**과 흑 다섯 장(0과 8이 함께 있는 색)의 쓰임을 읽는 추리가 승부를 가려요.' },
  ],
  siteDiff: [
    { type: 'list', items: ['PUZZLTHINK 흑과 백은 원작 규칙(0–8 타일, 흑·백, 이긴 사람 선, 숫자 비공개)을 그대로 쓰고, 친구전의 첫 선은 무작위예요.'] },
  ],
  similar: [
    { name: '고프스피엘 (Goofspiel)', players: '2–4명', alike: '같은 숫자 카드 묶음을 한 장씩 내 높은 쪽이 이기는 배분 게임이에요.', differs: '낸 카드가 공개되고, 라운드마다 걸린 점수가 달라요.' },
  ],
}, {
  meta: {
    title: 'Black and White rules — Genius Game round 5 death match',
    description: 'Black and White on ITV’s Genius Game is The Genius’s 흑과 백: nine tiles 0–8, even black and odd white, answering after seeing only the colour, the higher number scoring and numbers never revealed — plus the British first-lead rule and a link to play it on PUZZLTHINK.',
    keywords: ['Black and White', 'Genius Game', 'Genius Game ITV', 'The Genius UK', '흑과 백'],
  },
  title: 'Black and White — Genius Game round 5 death match',
  name: 'Black and White (흑과 백)',
  lead: 'Season two’s Black and White, unchanged: play tiles 0–8 one at a time and the higher number wins, but you only see the colour of your opponent’s tile. The one change is who leads first.',
  summary: 'The original Black and White; in the British version the nominated player leads the first round.',
  setup: [
    { type: 'list', items: [
      '**Players**: one on one.',
      '**Tiles**: nine each, 0–8; even numbers black, odd white.',
      '**First lead**: in this version **the player nominated for the death match** automatically leads round 1.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Lead', body: 'The leader plays a tile face down; the other sees only its colour.' },
      { title: 'Answer', body: 'The other player plays a tile.' },
      { title: 'Result', body: 'The higher number scores a point and leads next. Numbers are never shown.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['After nine tiles the higher score wins; the loser is eliminated.'] },
  ],
  exceptions: [
    { type: 'list', items: ['Apart from the first lead, everything follows the original, including ties.'] },
  ],
  analysis: [
    { type: 'p', text: 'Giving the first lead to the nominated player is small but telling. Leading means showing your colour first, which can be a disadvantage; the candidate who nominated them starts by answering.' },
    { type: 'p', text: 'Everything else is the original, so it comes down to **tracking the tiles left** and reading the five black tiles, where 0 and 8 hide together.' },
  ],
  siteDiff: [
    { type: 'list', items: ['PUZZLTHINK’s Black and White follows the original rules (0–8 tiles, colours, winner leads, numbers hidden); the first lead in friend games is random.'] },
  ],
  similar: [
    { name: 'Goofspiel', players: '2–4', alike: 'Play matching sets of number cards one at a time; the higher wins.', differs: 'Cards are revealed and each round’s prize differs.' },
  ],
});

export const diamondDilemma = ukGame({
  slug: 'diamond-dilemma', kind: 'main', ep: 6, related: ['blackWhite', 'heavy13', 'timeAuction'], check: 'remake',
  original: ['the-genius-1', 'bean-dilemma'],
}, {
  meta: {
    title: '다이아몬드 딜레마(콩의 딜레마) 규칙 — 영국판 더 지니어스 6회전 메인 매치',
    description: 'ITV 「Genius Game」 6회전 메인 매치 Diamond Dilemma는 더 지니어스 시즌1의 콩의 딜레마예요. 3:3 팀, 각자 다이아몬드 10개, 팀 병에 몰래 넣기, 진 팀만 공개, 3승 선착, 이긴 팀에서 가장 많이 남긴 사람이 우승하는 구조와 영국판의 가넷 보상을 정리했어요.',
    keywords: ['콩의 딜레마', 'Diamond Dilemma', '다이아몬드 딜레마', '영국판 더 지니어스', 'Genius Game'],
  },
  title: '다이아몬드 딜레마(콩의 딜레마) — 영국판 더 지니어스 6회전 메인 매치',
  name: '다이아몬드 딜레마 (Diamond Dilemma) = 콩의 딜레마',
  lead: '콩이 다이아몬드로 바뀌었을 뿐, 원작 시즌1의 콩의 딜레마와 같은 게임이에요. 팀이 이기려면 다이아몬드를 내야 하지만, 우승은 이긴 팀에서 가장 많이 남긴 사람의 몫이에요.',
  summary: '원작 콩의 딜레마의 영국판. 팀 승리와 개인 승리가 엇갈리는 3:3 베팅 게임이에요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 생존자 6명. 추첨으로 화이트 팀 3명, 레드 팀 3명.',
      '**다이아몬드**: 각자 10개.',
      '**라운드**: 최대 5라운드.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '제출', body: '한 명씩 들어가 자기 다이아몬드를 원하는 만큼(0개도 가능) 팀 병에 넣어요.' },
      { title: '판정', body: '병에 든 다이아몬드가 더 많은 팀이 라운드를 이겨요.' },
      { title: '공개', body: '진 팀이 낸 개수만 공개돼요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '먼저 3승을 하거나 5라운드 뒤 승수가 많은 팀이 이겨요.',
      '이긴 팀에서 **다이아몬드가 가장 많이 남은 사람**이 우승하고, 진 팀에서 가장 적게 남은 사람이 탈락 후보예요.',
      '영국판에서는 **우승자에게 남은 개수와 상관없이 가넷 1개씩**을 주는 규칙이 더해졌어요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['다이아몬드라는 이름과 우승 보상 말고는 원작과 같아요. 세부 판정은 원작 페이지를 참고하세요.'] },
  ],
  analysis: [
    { type: 'p', text: '원작에서는 이긴 팀 전원이 남은 콩 1개당 가넷 1개를 받아, 아끼는 것이 팀 안에서도 돈이 됐어요. 영국판은 보상을 "우승자에게 가넷 1개"로 단순하게 바꿨어요. 그래서 다이아몬드를 아끼는 이유가 **보상보다 순위**, 즉 우승하거나 탈락 후보를 피하는 것 하나로 좁혀졌어요.' },
    { type: 'p', text: '팀이 셋씩이라 한 라운드의 최소 승리 차이를 계산하기 쉬워요. 초반에 크게 몰아 빨리 3승을 노리는 전략은 상대가 한 라운드만 크게 막아도 다이아몬드가 바닥나 무너질 수 있어요. 진 쪽 개수만 공개되는 규칙 때문에, **이기는 쪽은 얼마로 이겼는지 숨길 수 있다**는 점이 여전히 핵심이에요.' },
  ],
  similar: [
    { name: '포 세일 (For Sale)', players: '3–6명', alike: '한정된 자원을 얼마나 쓸지 정하고, 덜 쓰고 원하는 것을 얻는 것이 핵심이에요.', differs: '팀이 없고 공개 경매예요.' },
  ],
}, {
  meta: {
    title: 'Diamond Dilemma rules — Genius Game round 6 main match (the Bean Dilemma)',
    description: 'Diamond Dilemma on ITV’s Genius Game is season one’s Bean Dilemma: two teams of three, ten diamonds each, secret contributions to a team jar, only the losing team’s total revealed, first to three wins, and the winner is whoever kept most on the winning team — plus the British garnet reward.',
    keywords: ['Diamond Dilemma', 'Bean Dilemma', 'Genius Game', 'Genius Game ITV', 'The Genius UK'],
  },
  title: 'Diamond Dilemma — Genius Game round 6 main match',
  name: 'Diamond Dilemma (Bean Dilemma)',
  lead: 'Beans became diamonds; otherwise this is season one’s Bean Dilemma. The team needs diamonds in the jar to win, but the individual winner is whoever kept the most on the winning team.',
  summary: 'The original Bean Dilemma: a 3-v-3 betting game where team and personal interests pull apart.',
  setup: [
    { type: 'list', items: [
      '**Players**: the six survivors, drawn into White and Red teams of three.',
      '**Diamonds**: ten each.',
      '**Rounds**: up to five.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Contribute', body: 'One at a time, put any number of your diamonds (even none) into your team’s jar.' },
      { title: 'Result', body: 'The jar with more diamonds wins the round.' },
      { title: 'Reveal', body: 'Only the losing team’s total is announced.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'First to three round wins, or more wins after five, takes the game.',
      'On the winning team, **whoever has most diamonds left** wins; on the losing team, whoever has fewest is the candidate.',
      'This version adds **one garnet for each winner regardless of diamonds left**.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: ['Apart from the name and the reward, it follows the original; see the original page for the details.'] },
  ],
  analysis: [
    { type: 'p', text: 'In the original every member of the winning team earned a garnet per bean left, so saving paid in money too. The British flat reward narrows the reason to save to **rank alone** — winning, or avoiding the candidate spot.' },
    { type: 'p', text: 'With three a side, the minimum winning margin is easy to work out. Rushing three early wins with big contributions collapses if the other team blocks one round hard and you run dry. Because only losers’ totals are shown, **the winners can hide how much they won by** — still the heart of the game.' },
  ],
  similar: [
    { name: 'For Sale', players: '3–6', alike: 'Decide how much of a limited resource to spend; winning cheaply is the key.', differs: 'No teams, and the auction is open.' },
  ],
});

export const pictureHunt = ukGame({
  slug: 'picture-hunt', kind: 'death', ep: 6, related: ['hexagon', 'nemoCount', 'hiddenWord'], check: 'remake',
  original: ['the-genius-1', 'same-picture-hunt'],
}, {
  meta: {
    title: '픽처 헌트(같은 그림 찾기) 규칙 — 영국판 더 지니어스 6회전 데스매치',
    description: 'ITV 「Genius Game」 6회전 데스매치 Picture Hunt는 더 지니어스의 같은 그림 찾기예요. 알파벳 16칸 뒤의 그림 16장, 그림 카드가 놓인 개인 컨베이어 벨트, 맞히면 전진·틀리면 벨트 후진, 결승점과 벨트 낙하에, 영국판의 같은 출발점과 선후공 결정권까지.',
    keywords: ['같은 그림 찾기', 'Picture Hunt', '픽처 헌트', '영국판 더 지니어스', 'Genius Game'],
  },
  title: '픽처 헌트(같은 그림 찾기) — 영국판 더 지니어스 6회전 데스매치',
  name: '픽처 헌트 (Picture Hunt) = 같은 그림 찾기',
  lead: '판 뒤에 숨은 16장의 그림을 외워, 내 컨베이어 벨트 다음 칸의 그림을 찾아 뒤집는 원작의 같은 그림 찾기예요. 영국판은 두 사람을 같은 자리에서 출발시켰어요.',
  summary: '원작 같은 그림 찾기의 영국판. 가넷에 따른 출발 차이 없이 둘 다 10번째 칸에서 시작해요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 1:1.',
      '**그림판**: 앞면에 알파벳 16개, 뒷면에 서로 다른 그림 16장. 영국판은 판 디자인이 바뀌었어요.',
      '**출발**: 두 사람 모두 **10번째 그림 칸**에서 시작해요. 원작은 가넷이 많은 쪽이 두 칸 앞이었어요.',
      '**선후공**: 탈락 후보가 정해요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '찾기', body: '내 벨트에서 말 다음 칸의 그림과 같은 그림을 판에서 찾아 알파벳 하나를 뒤집어요.' },
      { title: '맞으면', body: '한 칸 전진하고 이어서 한 번 더 찾을 수 있어요.' },
      { title: '틀리면', body: '벨트가 한 칸 뒤로 밀리고 차례가 넘어가요.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['결승점에 먼저 닿으면 이기고, 벨트에서 떨어지면 져요. 진 사람은 탈락이에요.'] },
  ],
  exceptions: [
    { type: 'list', items: ['출발점과 선후공 결정권 말고는 원작과 같아요. 그림판은 두 사람이 함께 써서, 내가 연 그림은 상대도 봐요.'] },
  ],
  analysis: [
    { type: 'p', text: '원작에서는 가넷이 많은 쪽이 두 칸 앞에서 출발했는데, 영국판은 이를 없애 **순수한 기억력 대결**로 만들었어요. 대신 선후공을 탈락 후보가 정하니, 먼저 판을 열어 정보를 줄지, 상대가 연 그림을 보고 시작할지를 고르는 것이 첫 수예요.' },
    { type: 'p', text: '그림판을 함께 쓰는 구조는 그대로라, 맞히고 이어서 찾을 때 **확실한 칸만 열고 모르는 칸은 열지 않는** 절제가 중요해요. 틀려서 연 칸은 상대의 기억을 도와줘요.' },
  ],
  similar: [
    { name: '치킨 차차 (Zicke Zacke Hühnerkacke)', players: '2–4명', alike: '뒤집힌 타일에서 다음 칸과 같은 그림을 찾아 앞으로 나아가는 같은 구조예요.', differs: '닭 말이 원형 트랙을 돌고, 앞 말을 따라잡으면 꼬리 깃털을 빼앗아요.' },
  ],
}, {
  meta: {
    title: 'Picture Hunt rules — Genius Game round 6 death match (Same Picture Hunt)',
    description: 'Picture Hunt on ITV’s Genius Game is The Genius’s Same Picture Hunt: sixteen pictures behind lettered tiles, a personal conveyor belt of picture cards, move on a match and slip back on a miss, reach the end or fall off — plus the British equal start and the candidate choosing who goes first.',
    keywords: ['Picture Hunt', 'Same Picture Hunt', 'Genius Game', 'Genius Game ITV', 'The Genius UK'],
  },
  title: 'Picture Hunt — Genius Game round 6 death match',
  name: 'Picture Hunt (Same Picture Hunt)',
  lead: 'Remember sixteen pictures hidden behind lettered tiles and find the one that matches the next card on your conveyor belt — the original’s Same Picture Hunt. The British version starts both players level.',
  summary: 'The original Same Picture Hunt with both players starting on the tenth card and no garnet head start.',
  setup: [
    { type: 'list', items: [
      '**Players**: one on one.',
      '**Board**: sixteen letters on the front, sixteen different pictures behind; the British board was redesigned.',
      '**Start**: both players on **the tenth picture card**; in the original the garnet leader started two ahead.',
      '**Order**: the elimination candidate chooses.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Find', body: 'Turn a letter to find the picture matching the card after your piece on your belt.' },
      { title: 'Match', body: 'Move forward one and look again.' },
      { title: 'Miss', body: 'Your belt slides back one and the turn passes.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['Reach the end first to win; fall off your belt and you lose and are eliminated.'] },
  ],
  exceptions: [
    { type: 'list', items: ['Apart from the start and who chooses the order, it follows the original. The board is shared, so what you reveal, your opponent sees.'] },
  ],
  analysis: [
    { type: 'p', text: 'Removing the garnet head start makes it **a pure memory duel**. The candidate’s choice of order is the first move: open the board and give information first, or start by watching what the opponent reveals.' },
    { type: 'p', text: 'The board is still shared, so when you keep going after a match, the discipline is to **open only tiles you are sure of**. Every miss helps your opponent’s memory.' },
  ],
  similar: [
    { name: 'Zicke Zacke Hühnerkacke (Chicken Cha Cha Cha)', players: '2–4', alike: 'Find the hidden tile matching the next space to move forward.', differs: 'Chickens race round a loop and steal tail feathers when they catch up.' },
  ],
});
