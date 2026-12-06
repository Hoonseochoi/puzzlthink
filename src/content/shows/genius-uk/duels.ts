// Genius Game (UK), the head-to-head games written for this version: Hidden Noughts and Crosses (round 2 death match,
// prepared as final game 3), Tactical Rock-Paper-Scissors (round 4), Dice Deception (round 7, three players) and
// Golden Triangle (final game 2).
import { ukGame } from './shared';

export const hiddenNoughts = ukGame({
  slug: 'hidden-noughts-and-crosses', kind: 'death', ep: [2, 8], related: ['blindGomoku', 'fourThree', 'mineOblivion'], check: 'one',
  when: { ko: '2회전 데스매치 · 결승 3경기(미사용)', en: 'Round 2 death match, final game 3 (unplayed)' },
}, {
  meta: {
    title: '히든 틱택토 규칙 — 영국판 더 지니어스(Genius Game) 2회전 데스매치',
    description: 'ITV 「Genius Game」 2회전 데스매치 히든 틱택토(Hidden Noughts and Crosses)의 규칙을 정리했어요. 금색·흰색 O와 X 36개가 놓인 6×6 판, 90초 암기 뒤 모두 뒤집기, 확인 또는 교체, 같은 색 내 표식 세 개로 고정하면 +3·실패하면 −1, 10점 선착까지.',
    keywords: ['히든 틱택토', 'Hidden Noughts and Crosses', '영국판 더 지니어스', 'Genius Game', '틱택토 기억 게임'],
  },
  title: '히든 틱택토 — 영국판 더 지니어스 2회전 데스매치',
  name: '히든 틱택토 (Hidden Noughts and Crosses)',
  lead: '6×6 판에 깔린 O와 X 서른여섯 개를 90초 동안 외워요. 그다음 모두 뒤집힌 판에서, 같은 색의 내 표식 세 개가 한 줄로 놓인 곳을 기억으로 찾아 "고정"해야 해요.',
  summary: '90초 동안 외운 O·X 판을 뒤집어 놓고, 같은 색 삼목을 기억으로 찾아 점수를 내는 1:1 암기 대결.',
  setup: [
    { type: 'list', items: [
      '**인원**: 1:1.',
      '**판**: 6×6, 36칸. 금색 O, 흰색 O, 금색 X, 흰색 X가 9개씩 무작위로 놓여요.',
      '**표식과 순서**: 탈락 후보가 O와 X 중 자기 표식, 그리고 선후공을 정해요. 남은 쪽이 상대 것이에요.',
      '**암기**: 90초 동안 판을 본 뒤 모든 말을 뒷면으로 뒤집어요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '행동 하나', body: '내 차례에 두 가지 중 하나를 해요. **확인**: 뒤집힌 말 하나를 열어 둘이 함께 본 뒤 다시 덮어요. **교체**: 뒤집힌 말 두 개의 자리를 뒷면인 채로 맞바꿔요.' },
      { title: '고정 시도 (선택)', body: '행동 뒤에 가로·세로·대각선으로 이어진 뒤집힌 말 세 개를 지목해 고정을 시도할 수 있어요.' },
      { title: '성공', body: '세 개가 모두 내 표식이고 색까지 같으면 성공이에요. 3점을 얻고, 그 세 말은 앞면으로 놓여요.' },
      { title: '실패', body: '하나라도 아니면 1점을 잃고, 세 말은 다시 뒷면인 채로 남아요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '먼저 **10점**에 닿는 사람이 이겨요.',
      '판에서 더 이상 삼목을 만들 수 없으면 그때 점수가 높은 사람이 이겨요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '교체는 두 말 모두 뒷면인 채로 해서, 상대도 어느 두 칸이 바뀌었는지는 보지만 무엇이 바뀌었는지는 기억에 의존해야 해요.',
      '결승에서는 세 번째 경기로 준비되어 아이템(공개·점수 2배·첫 실점 막기 계열)이 정해져 있었지만, 결승이 두 경기로 끝나 실제로 하지는 않았어요.',
      '앞면으로 고정된 말을 다시 교체에 쓸 수 있는지, 동점일 때의 처리는 정리에 적혀 있지 않아요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '히든 틱택토는 **기억과 조작이 섞인 게임**이에요. 단순히 외운 삼목을 찾는 것만이 아니라, 교체로 판을 바꿔 내 삼목을 새로 만들거나 상대가 노리던 줄을 망가뜨릴 수 있어요.' },
    { type: 'cards', items: [
      { title: '같은 색까지 맞아야 해요', body: '내 표식은 18개지만 금색 9개, 흰색 9개로 나뉘어요. 한 줄에 내 표식 셋이 있어도 색이 섞이면 실패예요. 그래서 90초 동안 외울 것은 "O가 어디 있나"가 아니라 "같은 색 O 세 개가 이미 한 줄에 놓인 곳"이에요.' },
      { title: '교체는 공격이자 수비예요', body: '거의 완성된 줄의 빈 한 칸에 내 말을 교체로 옮기면 다음 차례에 고정할 수 있어요. 반대로 상대가 노리는 줄의 말 하나를 빼 버리면 상대의 기억이 틀린 기억이 돼요. 상대는 어느 두 칸이 바뀌었는지는 봤으니, 그것까지 기억해야 해요.' },
      { title: '실패의 값', body: '성공은 +3, 실패는 −1이라 확률이 25%만 넘어도 시도할 만해 보여요. 하지만 실패하면 내가 어디를 노리는지 상대에게 알려 주는 셈이고, 상대는 그 줄을 교체로 망가뜨릴 수 있어요.' },
    ], columns: 1 },
    { type: 'p', text: '10점은 삼목 네 번(12점)보다 조금 적은 목표라, 한두 번의 실패를 감수하더라도 **확실한 삼목 네 개**를 기억해 두는 쪽이 유리해요. 확인 행동은 상대에게도 정보를 주니, 상대가 이미 아는 칸을 다시 확인하는 것은 손해예요.' },
  ],
  similar: [
    { name: '틱택토 (Tic-tac-toe)', players: '2명', alike: '가로·세로·대각선으로 같은 표식 세 개를 잇는 목표가 같아요.', differs: '틱택토는 빈 칸에 표식을 그리고, 숨겨진 정보가 없어요.' },
    { name: '메모리 (Concentration)', players: '1명 이상', alike: '뒤집힌 말의 위치를 기억해 맞는 조합을 찾아요.', differs: '메모리는 짝 두 개를 찾고, 말의 위치를 바꾸지 않아요.' },
  ],
}, {
  meta: {
    title: 'Hidden Noughts and Crosses rules — Genius Game round 2 death match',
    description: 'The rules of Hidden Noughts and Crosses, round 2 death match of ITV’s Genius Game: a 6×6 board of gold and white Os and Xs, ninety seconds to memorise before everything is flipped, reveal or swap each turn, +3 for locking in three of your own mark in one colour, −1 for a miss, first to 10.',
    keywords: ['Hidden Noughts and Crosses', 'Genius Game', 'Genius Game ITV', 'memory noughts and crosses'],
  },
  title: 'Hidden Noughts and Crosses — Genius Game round 2 death match',
  name: 'Hidden Noughts and Crosses',
  lead: 'Memorise thirty-six Os and Xs on a 6×6 board in ninety seconds. Then, with every piece face down, find three of your own mark in the same colour in a line — from memory — and lock them in.',
  summary: 'A one-on-one memory duel: memorise a board of Os and Xs, flip it, then find same-coloured lines of three from memory.',
  setup: [
    { type: 'list', items: [
      '**Players**: one on one.',
      '**Board**: 6×6 with nine each of gold O, white O, gold X and white X placed at random.',
      '**Mark and order**: the elimination candidate chooses O or X and who goes first; the opponent takes what is left.',
      '**Memorising**: ninety seconds, then every piece is turned face down.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'One action', body: '**Reveal**: turn one face-down piece up for both to see, then back. **Swap**: exchange the positions of two face-down pieces without looking.' },
      { title: 'Lock in (optional)', body: 'After the action, you may name three face-down pieces in a row, column or diagonal.' },
      { title: 'Success', body: 'If all three are your mark and the same colour, score 3 and turn them face up.' },
      { title: 'Failure', body: 'Otherwise lose 1 point; the pieces stay face down.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'The first to **10 points** wins.',
      'If no line of three can be made any more, the higher score wins.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Swaps happen face down, so your opponent sees which two squares changed but must remember what was in them.',
      'It was prepared as final game three, with advantages (Reveal, Double, Penalty Blocker type), but the final ended after two games.',
      'Whether locked pieces can be swapped again, and how ties are settled, are not written down.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Hidden Noughts and Crosses mixes **memory with manipulation**. You are not only hunting remembered lines: swaps let you build new lines of your own or break the line your opponent is aiming for.' },
    { type: 'cards', items: [
      { title: 'The colour must match too', body: 'Your eighteen marks are split nine gold and nine white, and a mixed line fails. So the ninety seconds are best spent on “where three same-coloured Os already sit in a line”, not “where the Os are”.' },
      { title: 'Swaps attack and defend', body: 'Swap your piece into the one gap of a nearly finished line and you can lock it next turn; pull one piece out of the line your opponent wants and their memory becomes wrong. They saw which two squares moved, so they must track that too.' },
      { title: 'The price of a miss', body: 'At +3 and −1, any attempt above 25% looks worth it. But a miss tells your opponent where you were aiming, and they can wreck that line with a swap.' },
    ], columns: 1 },
    { type: 'p', text: 'Ten points is just under four lines (12), so **knowing four sure lines** leaves room for a miss or two. Reveals inform your opponent as well, so re-checking a square they already know is wasted.' },
  ],
  similar: [
    { name: 'Noughts and crosses (tic-tac-toe)', players: '2', alike: 'The same goal: three of a mark in a row, column or diagonal.', differs: 'You draw marks in empty squares, and nothing is hidden.' },
    { name: 'Concentration (Memory)', players: '1+', alike: 'Remember where face-down pieces are to find a matching set.', differs: 'You match pairs, and pieces never move.' },
  ],
});

export const tacticalRps = ukGame({ slug: 'tactical-rock-paper-scissors', kind: 'death', ep: 4, related: ['blackWhite', 'indianPoker', 'hitStay'], check: 'one' }, {
  meta: {
    title: '전략 가위바위보 규칙 — 영국판 더 지니어스(Genius Game) 4회전 데스매치',
    description: 'ITV 「Genius Game」 4회전 데스매치 전략 가위바위보(Tactical Rock-Paper-Scissors)의 규칙을 정리했어요. 관전자 6명이 몰래 한 장씩 건네는 카드, 30분의 설득 시간, 기본 세 장과 받은 여섯 장으로 9번 겨루기, 5점 선착까지.',
    keywords: ['전략 가위바위보', 'Tactical Rock Paper Scissors', '영국판 더 지니어스', 'Genius Game', '가위바위보 데스매치'],
  },
  title: '전략 가위바위보 — 영국판 더 지니어스 4회전 데스매치',
  name: '전략 가위바위보 (Tactical Rock-Paper-Scissors)',
  lead: '두 사람의 손패를 관전자들이 만들어 줘요. 여섯 명의 관전자가 가위·바위·보 카드를 한 장씩 몰래 건네고, 두 사람은 그 카드와 기본 세 장으로 아홉 번 겨뤄요.',
  summary: '관전자 6명이 몰래 나눠 준 카드로 손패가 정해지는 가위바위보 1:1. 설득과 카드 세기의 싸움이에요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 데스매치 2명과 관전 플레이어 6명.',
      '**관전자 카드**: 관전자마다 가위·바위·보 카드 한 세트(3장).',
      '**기본 세트**: 두 사람 모두 가위·바위·보 한 장씩을 기본으로 가져요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '설득 (30분)', body: '두 사람은 30분 동안 관전자들의 마음을 얻으려 대화해요.' },
      { title: '카드 건네기', body: '관전자는 각자 두 사람에게 카드를 한 장씩 비공개로 건네요. 남은 한 장은 딜러가 가져가요.' },
      { title: '손패', body: '두 사람은 기본 세 장과 받은 여섯 장, 모두 아홉 장을 갖게 돼요.' },
      { title: '승부', body: '카드를 한 장씩 내 가위바위보를 해요. 이기면 1점, 비기거나 지면 점수 변동이 없어요. 아홉 번까지 겨뤄요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '먼저 **5점**을 얻으면 이겨요.',
      '아홉 번 뒤에도 5점에 닿은 사람이 없으면 점수가 높은 사람이 이겨요. 진 사람은 탈락이에요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '관전자는 한 사람에게 두 장을 줄 수 없고, 반드시 양쪽에 한 장씩 줘요. 남는 한 장의 선택이 곧 관전자의 의사 표현이에요.',
      '아홉 번 뒤 동점일 때의 처리는 정리에 적혀 있지 않아요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '전략 가위바위보는 **카드 구성을 남이 정해 주는 가위바위보**예요. 관전자가 나를 돕고 싶다면 나에게 강한 카드를 주는 것보다, 상대에게 무엇을 주는지가 더 중요해요. 상대 손패가 한쪽으로 쏠리면 그 약점을 노리는 카드가 곧 내 점수예요.' },
    { type: 'cards', items: [
      { title: '한 관전자의 세 가지 선택', body: '관전자는 가위·바위·보 중 하나를 나에게, 하나를 상대에게 주고, 하나를 버려요. 예를 들어 나에게 보, 상대에게 바위를 주면 그 두 장이 맞붙을 때 내가 이겨요. 관전자 여섯 명이 모두 이렇게 하면 내 손패가 상대 손패를 정확히 이기는 구조가 돼요.' },
      { title: '손패를 세는 싸움', body: '아홉 장 중 세 장은 공개된 기본 세트라, 실제로 모르는 것은 받은 여섯 장이에요. 낸 카드가 공개될수록 상대의 남은 카드가 좁혀지니, 후반 승부는 카드를 정확히 센 사람에게 유리해요.' },
      { title: '말이 아니라 카드가 진실', body: '관전자가 "너를 도왔다"고 말해도 실제로 무엇을 줬는지는 승부에서 드러나요. 그래서 30분의 설득은 약속을 받는 시간일 뿐, 그 약속이 지켜졌는지는 첫 몇 판을 보며 계속 수정해야 해요.' },
    ], columns: 1 },
    { type: 'p', text: '두 사람의 손패가 관전자들의 지지에 따라 거의 정해지므로, 이 데스매치는 사실상 **관전자 여섯 명의 투표**에 가까워요. 다만 투표 결과가 카드로 숨어 있어, 받은 카드를 언제 쓸지라는 마지막 판단이 남아요.' },
  ],
  similar: [
    { name: '바퀴벌레 포커 (Kakerlakenpoker)', players: '2–6명', alike: '받은 카드가 무엇인지 말로 주장하고, 그 말이 진짜인지가 승부를 가른다는 점이 닮았어요.', differs: '바퀴벌레 포커는 카드를 넘기며 거짓말을 하고, 같은 종류를 네 장 모으면 져요.' },
    { name: '하겐 (Raj)', players: '2–5명', alike: '같은 구성의 카드를 한 장씩 내며 상대가 무엇을 남겼는지 세는 싸움이에요.', differs: '숫자 카드로 점수 카드를 따고, 동시에 내요.' },
  ],
}, {
  meta: {
    title: 'Tactical Rock-Paper-Scissors rules — Genius Game round 4 death match',
    description: 'The rules of Tactical Rock-Paper-Scissors, round 4 death match of ITV’s Genius Game: six spectators each secretly give one card to each player, thirty minutes of persuasion, nine throws with a basic set plus the six cards received, and first to five.',
    keywords: ['Tactical Rock Paper Scissors', 'Genius Game', 'Genius Game ITV', 'The Genius UK'],
  },
  title: 'Tactical Rock-Paper-Scissors — Genius Game round 4 death match',
  name: 'Tactical Rock-Paper-Scissors',
  lead: 'The spectators build the two players’ hands. Six spectators secretly give each player one rock, paper or scissors card; the players then throw nine times using those cards and a basic set.',
  summary: 'One-on-one rock-paper-scissors with hands built from six spectators’ secret gifts: persuasion and card-counting.',
  setup: [
    { type: 'list', items: [
      '**Players**: the two in the death match and six spectators.',
      '**Spectators’ cards**: each spectator has a set of rock, paper and scissors.',
      '**Basic set**: each player also holds one rock, one paper and one scissors.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Persuasion (30 minutes)', body: 'The two players have thirty minutes to win the spectators over.' },
      { title: 'Giving cards', body: 'Each spectator privately gives one card to each player; the third goes back to the dealer.' },
      { title: 'Hands', body: 'Each player now holds nine cards: the basic three and the six received.' },
      { title: 'Throws', body: 'Play one card at a time. A win scores 1; draws and losses score nothing. Up to nine throws.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'The first to **5 points** wins.',
      'If nobody reaches 5 in nine throws, the higher score wins; the loser is eliminated.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'A spectator cannot give two cards to one player; each player gets exactly one, and the discarded card is part of the spectator’s choice.',
      'A tie after nine throws is not covered in the written rules.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'This is **rock-paper-scissors where other people choose your hand**. A spectator who wants to help you matters more through what they give your opponent than what they give you: a lopsided enemy hand is a weakness your cards can target.' },
    { type: 'cards', items: [
      { title: 'One spectator, three choices', body: 'Each spectator gives one card to you, one to your opponent and discards one. Give you paper and them rock, and those two cards win for you when they meet. If all six do this, your hand beats theirs card for card.' },
      { title: 'Counting the hand', body: 'Three of the nine cards are the public basic set; the unknowns are the six received. Each card played narrows what is left, so the late throws favour whoever counts accurately.' },
      { title: 'Cards, not words', body: 'A spectator may say they backed you, but the throws show what they actually gave. The half hour buys promises; the first few throws tell you which were kept.' },
    ], columns: 1 },
    { type: 'p', text: 'Because the hands are largely set by the spectators’ loyalties, this death match is close to **a vote of six** — hidden inside cards, with the final judgement of when to play each one left to the players.' },
  ],
  similar: [
    { name: 'Cockroach Poker', players: '2–6', alike: 'What matters is whether someone’s claim about a card is true.', differs: 'You pass cards with claims, and collecting four of a kind loses.' },
    { name: 'Raj (Hol’s der Geier)', players: '2–5', alike: 'Everyone plays from the same set of cards, and counting what others have left wins.', differs: 'Number cards bid simultaneously for point cards.' },
  ],
});

export const diceDeception = ukGame({
  slug: 'dice-deception', kind: 'death', ep: 7, related: ['hitStay', 'twoSidedPoker', 'sniperHoldem'], check: 'one',
  when: { ko: '7회전 3인 데스매치', en: 'Round 7 three-player death match' },
}, {
  meta: {
    title: '사기 주사위 규칙 — 영국판 더 지니어스(Genius Game) 7회전 3인 데스매치',
    description: 'ITV 「Genius Game」 7회전 3인 데스매치 사기 주사위(Dice Deception)의 규칙을 정리했어요. 0–5 주사위 두 개와 의심 칩 5개, 0–10 중 숫자 선언과 주사위 하나 공개, 10초 의심, 성공·실패에 따라 지워지는 칸, 0 선언의 두 칸, 11칸을 먼저 채우면 결승 진출까지.',
    keywords: ['사기 주사위', 'Dice Deception', '영국판 더 지니어스', 'Genius Game', '주사위 블러핑'],
  },
  title: '사기 주사위 — 영국판 더 지니어스 7회전 3인 데스매치',
  name: '사기 주사위 (Dice Deception)',
  lead: '세 명이 0부터 10까지 열한 칸을 먼저 채우는 경주를 해요. 주사위 두 개의 합을 선언하되 하나만 보여 주고, 남은 하나는 거짓말이어도 돼요. 들키면 이미 채운 칸까지 지워져요.',
  summary: '0–5 주사위 두 개의 합을 선언하고 의심받는 3인 블러핑 경주. 0–10 열한 칸을 먼저 채우면 결승이에요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 3명. 메인 매치의 우승자와 최하위를 뺀 세 사람이에요.',
      '**주사위**: 각자 0·1·2·3·4·5가 적힌 정육면체 주사위 2개.',
      '**의심 칩**: 각자 5개.',
      '**점수판**: 0부터 10까지 숫자 칸 11개.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '굴리기', body: '라운드마다 각자 주사위 두 개를 굴려 혼자 확인해요.' },
      { title: '선언', body: '시계 방향으로 돌아가며 0–10 중 숫자 하나를 선언하고, 주사위 둘 중 하나를 공개해요.' },
      { title: '의심 (10초)', body: '10초 동안 누구든 의심 칩 1개를 내고 그 선언을 의심할 수 있어요.' },
      { title: '판정', body: '의심이 없으면 선언한 칸을 채워요. 의심이 있으면 두 주사위를 공개해, 합이 선언과 다르면 의심 성공, 같으면 의심 실패예요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '**11칸을 먼저 모두 채운 사람**이 이겨 결승에 올라가요. 나머지 두 사람은 탈락이에요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '**의심 성공**: 선언한 칸은 채워지지 않고, 들킨 사람이 이미 채운 칸 하나가 다시 비워져요.',
      '**의심 실패**: 선언한 칸이 채워지고, 의심한 사람이 채운 칸 하나가 비워져요.',
      '**0을 선언했을 때**: 의심의 결과로 비워지는 칸이 하나가 아니라 두 개예요(들킨 쪽이든 의심한 쪽이든).',
      '0 칸은 한 번 채우면 그 뒤로는 지워지지 않아요.',
      '의심 칩을 다 쓰면, 게임 중 한 번만 가넷 1개를 내고 의심할 수 있어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '사기 주사위의 열쇠는 **숫자마다 진짜로 나올 확률이 다르다**는 점이에요. 0–5 주사위 두 개의 합은 5가 가장 흔하고(36가지 중 6가지), 0과 10은 각각 한 가지뿐이에요. 그런데 칸은 0부터 10까지 모두 채워야 하니, 끝 숫자들은 거의 거짓말로만 채울 수 있어요.' },
    { type: 'cards', items: [
      { title: '공개한 주사위가 말해 주는 것', body: '하나를 보여 주니 선언할 수 있는 진짜 합의 범위가 좁혀져요. 4를 보여 주고 10을 선언했다면 남은 주사위가 6이어야 하는데, 주사위에는 6이 없어요. 공개한 눈 + 5를 넘는 선언은 확실한 거짓말이라 반드시 의심받아요.' },
      { title: '0 칸의 가치', body: '0은 한 번 채우면 지워지지 않고, 0을 걸고 벌어진 의심은 두 칸을 지워요. 그래서 0 선언은 성공하면 영구 저장, 실패하면 큰 손해인 고위험 수예요. 0을 보여 주고 0을 선언하면 나머지도 0이어야 해서 의심이 몰리기 쉬워요.' },
      { title: '세 명의 의심', body: '세 명이라 의심은 남이 해 주기도 해요. 내가 칩을 아끼고 다른 사람이 의심하게 두면, 의심이 실패해도 내 칸은 지워지지 않아요. 칩 5개는 금방 바닥나니, 누가 먼저 의심하느냐의 눈치 싸움이 생겨요.' },
    ], columns: 1 },
    { type: 'p', text: '필승법은 없지만, **흔한 합(4–6)은 진실로, 드문 합(0·1·9·10)은 남이 칩을 다 쓴 뒤 거짓으로** 채우는 순서가 자연스러워요. 상대의 남은 의심 칩 수를 세는 것이 곧 거짓말을 할 타이밍을 아는 법이에요.' },
  ],
  similar: [
    { name: '라이어스 다이스 (Liar’s Dice, 페루도)', players: '2–6명', alike: '숨긴 주사위로 선언하고, 의심이 맞았는지에 따라 벌을 받아요.', differs: '라이어스 다이스는 모든 사람의 주사위를 합친 개수를 놓고 선언을 올려 가요.' },
    { name: '캔트 스톱 (Can’t Stop)', players: '2–4명', alike: '주사위 합으로 2–12의 칸을 채워 가며, 흔한 합과 드문 합의 확률을 따져요.', differs: '거짓말이 없고, 욕심을 부리다 한 턴의 진행을 잃는 게임이에요.' },
  ],
}, {
  meta: {
    title: 'Dice Deception rules — Genius Game round 7 three-player death match',
    description: 'The rules of Dice Deception, the three-player death match of ITV’s Genius Game round 7: two 0–5 dice and five doubt chips each, declare a total 0–10 while showing one die, ten seconds to doubt, boxes cleared on a caught lie or a failed doubt, two boxes for a zero, and the first to fill all eleven goes to the final.',
    keywords: ['Dice Deception', 'Genius Game', 'Genius Game ITV', 'The Genius UK', 'dice bluffing game'],
  },
  title: 'Dice Deception — Genius Game round 7 three-player death match',
  name: 'Dice Deception',
  lead: 'Three players race to fill eleven boxes, 0 to 10. Declare the total of your two dice while showing only one; the hidden one may be a lie. Get caught and boxes you already filled are wiped.',
  summary: 'A three-player bluffing race: declare the total of two 0–5 dice, face doubts, and be first to fill 0–10.',
  setup: [
    { type: 'list', items: [
      '**Players**: three — everyone but the main match winner and last place.',
      '**Dice**: two each, with faces 0, 1, 2, 3, 4, 5.',
      '**Doubt chips**: five each.',
      '**Sheet**: eleven boxes numbered 0–10.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Roll', body: 'Each round everyone rolls both dice and looks privately.' },
      { title: 'Declare', body: 'Clockwise, each player names a number from 0 to 10 and shows one of their two dice.' },
      { title: 'Doubt (10 seconds)', body: 'Anyone may spend a doubt chip to challenge the declaration.' },
      { title: 'Result', body: 'Unchallenged, you fill the box you named. Challenged, both dice are shown: a different total means the doubt succeeds; the same total means it fails.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['**The first to fill all eleven boxes** wins and goes to the final; the other two are eliminated.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      '**Doubt succeeds**: the box is not filled, and one of the liar’s filled boxes is cleared.',
      '**Doubt fails**: the box is filled, and one of the doubter’s filled boxes is cleared.',
      '**A declared 0**: whoever loses the challenge has two boxes cleared instead of one.',
      'Once the 0 box is filled it can never be cleared.',
      'With all chips gone, a player may doubt once in the game by paying a garnet.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'The key is that **totals are not equally likely**. With two 0–5 dice, 5 is the most common total (6 ways in 36) and 0 and 10 have one way each — yet every box from 0 to 10 must be filled, so the extremes are filled mostly by lying.' },
    { type: 'cards', items: [
      { title: 'What the shown die tells', body: 'Showing one die limits the honest totals. Show a 4 and declare 10, and the other die would need a 6 — which does not exist. Any total above the shown face plus 5 is a certain lie and will be doubted.' },
      { title: 'The value of zero', body: 'A filled 0 can never be wiped, and a challenge over a 0 clears two boxes. Declaring 0 is high-stakes: permanent if it stands, costly if not. Showing a 0 and declaring 0 needs the other die to be 0 too, which attracts doubts.' },
      { title: 'Three-way doubting', body: 'With three players, someone else may doubt for you. Hold your chips and let another player challenge, and a failed doubt costs them, not you. Five chips go fast, so there is a standoff over who doubts first.' },
    ], columns: 1 },
    { type: 'p', text: 'No line is forced, but a natural order is **common totals (4–6) honestly, rare ones (0, 1, 9, 10) as bluffs once the others are out of chips**. Counting opponents’ remaining chips is how you know when to lie.' },
  ],
  similar: [
    { name: 'Liar’s Dice (Perudo)', players: '2–6', alike: 'Declare from hidden dice and pay when a challenge proves you wrong — or right.', differs: 'Bids are about everyone’s dice combined and keep rising.' },
    { name: 'Can’t Stop', players: '2–4', alike: 'Dice totals fill numbered columns, and common versus rare totals drive every decision.', differs: 'There is no lying; greed costs you a turn’s progress.' },
  ],
});

export const goldenTriangle = ukGame({
  slug: 'golden-triangle', kind: 'final', ep: 8, related: ['hexagon', 'wallgo', 'fourThree'], check: 'one',
  when: { ko: '결승 2경기', en: 'Final, game 2' },
}, {
  meta: {
    title: '황금 삼각형 규칙 — 영국판 더 지니어스(Genius Game) 결승 2경기',
    description: 'ITV 「Genius Game」 결승 2경기 황금 삼각형(Golden Triangle)의 규칙을 정리했어요. 1–10 삼각형 토큰 두 세트, 삼각형 21칸 판, 번갈아 놓기, 마지막에 남은 빈칸이 황금 삼각형, 맞닿은 내 토큰의 합이 점수, 3라운드 합산과 결승 아이템까지.',
    keywords: ['황금 삼각형', 'Golden Triangle', '영국판 더 지니어스', 'Genius Game 결승', '지니어스 게임 결승'],
  },
  title: '황금 삼각형 — 영국판 더 지니어스 결승 2경기',
  name: '황금 삼각형 (Golden Triangle)',
  lead: '삼각형 21칸에 1–10 토큰 스무 개를 번갈아 놓아요. 다 놓고 나면 한 칸이 비는데, 그 빈칸이 황금 삼각형이에요. 황금 삼각형에 맞닿은 내 토큰의 숫자가 곧 내 점수예요.',
  summary: '21칸에 20개를 놓아 마지막 빈칸 주변의 숫자 합을 겨루는 결승 추상 전략 게임. 큰 수는 흩고 작은 수로 막아요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 결승 진출자 2명.',
      '**토큰**: 각자 1부터 10까지 번호가 적힌 삼각형 토큰 10개. 모두 20개예요.',
      '**판**: 삼각형 빈칸 21개.',
      '**라운드**: 3라운드.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '놓기', body: '선부터 번갈아 내 토큰 하나를 판의 빈칸 어디든 놓아요.' },
      { title: '황금 삼각형', body: '20개를 모두 놓으면 한 칸이 남아요. 그 칸이 이번 라운드의 황금 삼각형이에요.' },
      { title: '점수', body: '황금 삼각형과 맞닿은 칸에 놓인 토큰 가운데, 각자 자기 토큰의 숫자를 더한 값이 그 라운드 점수예요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '3라운드 점수를 모두 더해 **더 높은 사람**이 이겨요. 결승은 3전 2선승이었고, 이 게임은 두 번째 경기였어요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '**아이템**: 이 게임에서는 "토큰 하나 복사(Duplicate)"와 "토큰 하나의 숫자를 몰래 2 올리기(Added Value)"를 쓸 수 있었어요. 모든 경기에 쓰는 무효화와 훔치기도 있었어요.',
      '판의 정확한 모양과 라운드마다 선이 바뀌는지, 동점일 때의 처리는 정리에 자세히 적혀 있지 않아요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '황금 삼각형은 **어디가 빌지를 두 사람이 함께 정하는 게임**이에요. 빈칸은 하나만 남으니, 남을 수 있는 후보 칸을 하나씩 메워 가는 과정이 곧 승부예요. 마지막 몇 수는 "어느 칸을 남길지"를 고르는 싸움이 돼요.' },
    { type: 'cards', items: [
      { title: '큰 수는 흩어 놓기', body: '10, 9, 8 같은 큰 토큰은 한곳에 모으기보다 서로 다른 구역에 흩어 놓는 것이 좋아요. 큰 수 옆의 빈칸은 모두 상대가 막아야 하는 위험 지역이 되니, 상대가 토큰을 막는 데 쓰게 만들 수 있어요.' },
      { title: '작은 수로 막기', body: '1, 2, 3 같은 작은 토큰은 점수보다 "메우기"에 써요. 상대의 큰 수 옆 빈칸을 내 작은 토큰으로 채우면, 그 칸은 황금 삼각형이 될 수 없어요. 결국 토큰의 쓰임이 숫자가 아니라 역할로 나뉘어요.' },
      { title: '서로 손대기 싫은 칸', body: '양쪽 큰 수가 같은 빈칸을 바라보면, 그 칸을 먼저 막는 쪽은 토큰만 낭비해요. 그래서 그런 칸은 끝까지 남기 쉽고, 점수가 비슷하게 나와요. 라운드에서 앞선 사람은 이런 칸을 만들어 차이를 굳히려 할 거예요.' },
    ], columns: 1 },
    { type: 'p', text: '토큰이 각자 열 개뿐이라, 막아야 할 곳이 열 곳을 넘으면 다 막을 수 없어요. 그래서 **상대가 막아야 할 칸의 수를 늘리는 배치**가 핵심이고, "몰래 2 올리기" 아이템은 비슷해 보이는 칸을 내 쪽으로 기울이는 한 수가 돼요.' },
  ],
  similar: [
    { name: '블로커스 트리고 (Blokus Trigon)', players: '1–4명', alike: '삼각형 칸으로 된 판에서 자리를 차지하고 상대의 공간을 막는 게임이에요.', differs: '블로커스는 조각을 꼭짓점으로 이어 붙이고, 숫자 점수가 없어요.' },
    { name: '헥스 (Hex)', players: '2명', alike: '번갈아 칸을 차지하며, 어디를 남기고 어디를 막을지가 승부를 가르는 추상 게임이에요.', differs: '헥스는 판 양 끝을 잇는 것이 목표이고, 숫자가 없어요.' },
  ],
}, {
  meta: {
    title: 'Golden Triangle rules — Genius Game (ITV) final, game 2',
    description: 'The rules of Golden Triangle, the second game of ITV’s Genius Game final: two sets of triangular tokens 1–10, a 21-space triangular board, alternate placement, the last empty space becomes the golden triangle, your adjacent tokens score their total, three rounds and the final advantages.',
    keywords: ['Golden Triangle', 'Genius Game final', 'Genius Game ITV', 'The Genius UK'],
  },
  title: 'Golden Triangle — Genius Game final, game 2',
  name: 'Golden Triangle',
  lead: 'Twenty numbered tokens go onto twenty-one triangular spaces, one at a time. The space left empty is the golden triangle, and your tokens touching it score their total.',
  summary: 'An abstract final game: place twenty tokens on twenty-one spaces and score what surrounds the last gap. Spread big numbers, block with small ones.',
  setup: [
    { type: 'list', items: [
      '**Players**: the two finalists.',
      '**Tokens**: ten triangular tokens each, numbered 1–10.',
      '**Board**: twenty-one empty triangular spaces.',
      '**Rounds**: three.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Place', body: 'Starting with the first player, take turns placing one of your tokens on any empty space.' },
      { title: 'Golden triangle', body: 'After all twenty are placed one space remains: this round’s golden triangle.' },
      { title: 'Score', body: 'Each player adds up the numbers on their own tokens touching the golden triangle.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['The higher total over three rounds wins. The final was best of three, and this was game two.'] },
  ],
  exceptions: [
    { type: 'list', items: [
      '**Advantages**: Duplicate (copy one token) and Added Value (secretly raise one token by 2), plus Invalidate and Steal, which worked in any final game.',
      'The exact board shape, whether the first player alternates between rounds, and ties are not described in detail.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'Golden Triangle is **a game where both players decide together which space stays empty**. Only one survives, so filling candidate spaces one by one is the whole contest, and the last few moves are about choosing which space to leave.' },
    { type: 'cards', items: [
      { title: 'Spread the big numbers', body: 'Put 10, 9 and 8 in different areas rather than together. Every space next to a big number is a danger your opponent must fill, so you make them spend tokens blocking.' },
      { title: 'Block with the small ones', body: 'Small tokens like 1, 2 and 3 are for filling, not scoring. Put one next to your opponent’s big number and that space can no longer be the golden triangle. Tokens divide by role, not value.' },
      { title: 'Spaces nobody wants to touch', body: 'When both players’ big numbers face the same gap, whoever fills it first just wastes a token, so such gaps tend to survive and give close scores. A player ahead on rounds will try to create them.' },
    ], columns: 1 },
    { type: 'p', text: 'With only ten tokens each, you cannot block more than ten threats, so **multiplying the spaces your opponent must block** is the core idea — and secretly adding 2 tips an even-looking gap your way.' },
  ],
  similar: [
    { name: 'Blokus Trigon', players: '1–4', alike: 'Claim space on a triangular grid and shut your opponent out.', differs: 'Pieces join corner to corner and there are no number scores.' },
    { name: 'Hex', players: '2', alike: 'Alternate claiming spaces; what to leave and what to block decides it.', differs: 'The goal is connecting your two edges, with no numbers.' },
  ],
});
