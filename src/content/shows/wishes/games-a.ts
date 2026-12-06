// 네 가지 소원 rounds 2–4: 퀘스트, 숨바꼭질 with its elimination game 미니 숨바꼭질, and 골드 뱅크.
import { fwGame } from './shared';

export const quest = fwGame('quest', 'main', 2, { ko: '2회전', en: 'Round 2' }, ['equationSignal', 'blackWhite', 'nemoCount'], {
  meta: {
    title: '퀘스트 규칙 — 네 가지 소원 2회전, 배수·약수로 잇는 숫자 카드 대결과 여덟 개의 업적',
    description: '네 가지 소원 2회전 퀘스트의 규칙을 정리했어요. 8–84 숫자 카드, 라운드마다 7장, 둘이 딜러룸에 들어가 카드를 내는 대결, 여러 장은 배수·약수로 이어야 하는 제출 규칙, 모든 카드 쌍 비교, 남은 카드 벌점과 −19 카드, 선착순 퀘스트 여덟 개와 별 보상까지.',
    keywords: ['네 가지 소원', '네가지소원', '네 가지 소원 퀘스트', '네 가지 소원 2회전', '두뇌 서바이벌 웹예능'],
  },
  title: '퀘스트 — 네 가지 소원 2회전',
  name: '퀘스트',
  lead: '두 사람이 숫자 카드를 몰래 내 겨루는 대결을 반복해요. 그런데 점수보다 중요한 것은 여덟 개의 "퀘스트"예요. 하나를 가장 먼저 달성하면 그 자리에서 다음 회전 진출이 확정돼요.',
  summary: '배수·약수로 이어 내는 숫자 카드 대결로 선착순 퀘스트 여덟 개를 노리는 10인 게임. 못 깬 두 명이 탈락 후보예요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 10명.',
      '**카드**: 8부터 84까지의 숫자 카드. 라운드마다 각자 7장을 써요.',
      '**라운드**: 3라운드. 1라운드는 70분, 2·3라운드는 30분이에요.',
      '**1라운드 카드**: 미리 준비된 묶음을 받아요.',
      '**2라운드부터**: 8–18, 19–29, 30–40, 41–51, 52–62, 63–73, 74–84 일곱 구간에서 한 장씩 골라 7장을 만들어요. 직전 라운드 점수가 낮은 사람부터 골라요.',
      '카드는 바꾸거나 주거나 버릴 수 없어요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '대결 신청', body: '대결하고 싶은 두 사람이 함께 딜러룸에 들어가요. 여러 쌍이 동시에 원하면 점수가 높은 사람이 있는 쪽이 먼저예요.' },
      { title: '제출', body: '서로 보이지 않게 카드를 한 장 또는 여러 장 내요. 여러 장을 낼 때는 한 줄로 늘어놓되, 각 카드가 바로 앞 카드의 배수나 약수여야 해요. 규칙을 어기면 벌점 1회를 받고 다시 내요.' },
      { title: '비교', body: '동시에 공개해, 내 카드와 상대 카드의 **모든 쌍**을 비교해요. 한 쌍마다 상대 카드가 더 높으면 −1점, 그렇지 않으면 +1점이에요. 2장 대 3장이면 6쌍을 비교해요. 낸 카드는 모두 회수돼요.' },
      { title: '연속 대결', body: '두 사람이 합의하면 딜러룸을 나가지 않고 다음 대결을 이어 갈 수 있어요.' },
      { title: '라운드 끝', body: '쓰지 않은 카드는 회수돼요. 한 장이라도 남겼다면 5점을 잃고, 다음 라운드 카드 중 한 장이 "−19" 카드로 강제돼요. 이 사실은 모두에게 알려져요.' },
    ] },
  ],
  win: [
    { type: 'p', text: '선착순 한 명만 달성할 수 있는 퀘스트 여덟 개가 있어요. 달성한 사람은 그 즉시 별을 받고 게임에서 빠져 다음 회전에 올라가요.' },
    { type: 'table', head: ['퀘스트', '조건', '별'], rows: [
      ['일인자', '3라운드가 끝났을 때 누적 점수 1위', '5'],
      ['이인자', '2라운드가 끝났을 때 누적 점수 2위', '3'],
      ['협상가', '점수 0점 이상이면서 서로 다른 4명과 대결', '4'],
      ['배신자', '한 번의 대결에서 상대보다 정확히 1점 더 얻기', '4'],
      ['동반자', '한 번의 대결에서 나와 상대가 모두 +1점 이상', '3'],
      ['마술사', '한 번의 대결에서 27과 30을 함께 내기', '4'],
      ['전략가', '한 번의 대결에서 7장을 한꺼번에 내기', '5'],
      ['절대자', '한 번의 대결에서 나와 상대가 모두 +10점 이상', '7'],
    ] },
    { type: 'list', items: [
      '**절대자**를 달성하면 남은 퀘스트를 모두 달성한 것으로 보고, 달성자가 남은 퀘스트 수만큼 원하는 사람을 다음 회전에 올린 뒤 게임이 끝나요.',
      '퀘스트를 가장 먼저 달성한 사람과 마지막에 달성한 사람이 2회전의 우승자가 되어, 게임의 비밀에 관한 단서를 받아요.',
      '퀘스트를 못 깬 두 명이 3회전의 탈락 후보가 돼요. 셋 이상이면 그중 점수가 낮은 두 명이에요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '벌점은 1회에 −1점이에요. 남긴 카드 벌점(−5점과 −19 카드)은 라운드마다 쌓여요.',
      '여러 명이 동시에 같은 퀘스트를 달성하면 점수가 높은 사람, 그것도 같으면 직전 라운드에서 카드를 먼저 다 쓴 사람이 우선이에요.',
      '받은 별은 이후 회전, 특히 6회전에서 중요한 화폐로 쓰여요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '퀘스트는 겉으로는 숫자 대결이지만, 실제로는 **퀘스트 조건을 어떻게 "만들어 내느냐"의 퍼즐**이에요. 대부분의 조건이 혼자서는 이룰 수 없고, 상대가 협조하거나 속아 줘야 해요.' },
    { type: 'cards', items: [
      { title: '한 쌍의 합은 0이에요', body: '두 카드가 다르면 한쪽은 +1, 다른 쪽은 −1이라, 한 대결에서 두 사람 점수의 합은 0이 돼요. 그래서 "둘 다 +1 이상"(동반자)이나 "둘 다 +10 이상"(절대자)은 평범하게는 불가능해 보여요. 숫자가 **같으면 둘 다 +1**이라는 점이 열쇠예요. 각자 카드를 고르는 2라운드부터는 같은 숫자를 맞춰 고르는 약속이 가능해요.' },
      { title: '1점 차는 짝수 규칙의 틈', body: '다른 숫자끼리의 대결에서는 두 사람의 점수 차가 늘 짝수예요(한 쌍마다 2점씩 벌어져요). 그런데 배신자는 정확히 1점 차를 요구해요. 이 틈을 메우는 것은 −1점짜리 제출 벌점이에요. 벌점이 손해만은 아닌 이유예요.' },
      { title: '배수·약수 사슬', body: '7장을 한 번에 내려면 일곱 구간에서 한 장씩 고른 카드가 모두 배수·약수로 이어져야 해요. 큰 수(84, 56, 42 같은 약수가 많은 수)를 중심으로 사슬을 설계해야 하고, −19 같은 소수 카드가 끼면 사슬이 거의 끊겨요. 그래서 1라운드에 카드를 남기지 않는 것이 이후 퀘스트의 전제가 돼요.' },
    ], columns: 1 },
    { type: 'p', text: '퀘스트를 깬 사람은 바로 빠지므로, 남은 사람끼리의 협상 상대가 점점 줄어들어요. **늦게 남을수록 불리한 구조**라, 1라운드부터 쉽게 깰 수 있는 협상가·배신자를 노리는 사람과, 보상이 큰 전략가·절대자를 설계하는 사람으로 갈려요.' },
  ],
  similar: [
    { name: '고프스피엘 (Goofspiel)', players: '2–4명', alike: '숫자 카드를 몰래 내 높은 쪽이 점수를 얻는 대결이에요.', differs: '한 장씩만 내고, 퀘스트나 제출 사슬 규칙이 없어요.' },
    { name: '더 게임 (The Game)', players: '1–5명', alike: '숫자 카드를 정해진 규칙에 맞춰 이어 내야 하고, 남는 카드가 벌점이 돼요.', differs: '협력 게임이고, 오름차순·내림차순 더미에 한 장씩 놓아요.' },
  ],
}, {
  meta: {
    title: 'Quest rules — Four Wishes round 2: number-card duels and eight achievements',
    description: 'The rules of Quest, round 2 of the Korean YouTube show Four Wishes (네 가지 소원): number cards 8–84, seven per round, two players dueling in the dealer room, multiple cards chained by multiples and divisors, every pair compared, penalties for leftover cards and the −19 card, and eight first-come quests with star rewards.',
    keywords: ['Four Wishes', '네 가지 소원', 'Quest', 'Korean brain survival web show'],
  },
  title: 'Quest — Four Wishes round 2',
  name: 'Quest (퀘스트)',
  lead: 'Players repeatedly duel in pairs by secretly playing number cards. Points matter less than eight “quests”: be first to complete one and you are through to the next round on the spot.',
  summary: 'A ten-player game of number-card duels chained by multiples and divisors, racing for eight first-come quests. The two who complete none are up for elimination.',
  setup: [
    { type: 'list', items: [
      '**Players**: 10.',
      '**Cards**: numbers 8 to 84; seven per player per round.',
      '**Rounds**: three — 70 minutes, then 30 and 30.',
      '**Round 1 hand**: a prepared set.',
      '**From round 2**: pick one card from each band — 8–18, 19–29, 30–40, 41–51, 52–62, 63–73, 74–84 — lowest score choosing first.',
      'Cards cannot be traded, given or discarded.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Pair up', body: 'Two players who want to duel enter the dealer room together; if several pairs want in, the pair with the highest scorer goes first.' },
      { title: 'Submit', body: 'Each secretly plays one card or several. Several must form a line in which every card is a multiple or divisor of the one before it; breaking this costs a penalty and a resubmission.' },
      { title: 'Compare', body: 'Reveal together and compare **every pair** of cards across the two hands: for each pair you score −1 if the opponent’s card is higher, otherwise +1. Two cards against three makes six pairs. Played cards are removed.' },
      { title: 'Keep going', body: 'If both agree, they can duel again without leaving the room.' },
      { title: 'End of round', body: 'Unused cards are collected. Leaving any costs 5 points, and one card of your next hand is forced to be a “−19”; this is announced to all.' },
    ] },
  ],
  win: [
    { type: 'p', text: 'Eight quests can each be claimed by one player only. Completing one pays stars at once and sends you straight to the next round.' },
    { type: 'table', head: ['Quest', 'Condition', 'Stars'], rows: [
      ['Number One', 'First on total points after round 3', '5'],
      ['Number Two', 'Second on total points after round 2', '3'],
      ['Negotiator', 'Score 0 or more and duel four different players', '4'],
      ['Betrayer', 'Score exactly 1 more than the opponent in one duel', '4'],
      ['Companion', 'Both players score +1 or more in one duel', '3'],
      ['Magician', 'Play 27 and 30 together in one duel', '4'],
      ['Strategist', 'Play all seven cards in one duel', '5'],
      ['Absolute', 'Both players score +10 or more in one duel', '7'],
    ] },
    { type: 'list', items: [
      '**Absolute** counts as completing every remaining quest: its holder sends that many players of their choice through, and the game ends.',
      'The first and the last to complete a quest are the round’s winners and receive a clue about the game’s secret.',
      'The two players without a quest become round 3’s elimination candidates (the lowest two, if more remain).',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Each submission penalty is −1. Leftover-card penalties (−5 and a −19 card) stack round by round.',
      'Simultaneous completions go to the higher score, then to whoever emptied their hand first in the previous round.',
      'Stars become an important currency later, especially in round 6.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'On the surface it is a number duel; in practice it is **a puzzle about manufacturing quest conditions**. Most conditions cannot be met alone — the other player must cooperate or be fooled.' },
    { type: 'cards', items: [
      { title: 'Each pair sums to zero', body: 'With different numbers, one side gets +1 and the other −1, so a duel’s two scores sum to zero. “Both +1” (Companion) or “both +10” (Absolute) look impossible — until you notice that **equal numbers give both +1**. From round 2, when players pick their own cards, agreeing on the same numbers becomes possible.' },
      { title: 'One point needs a penalty', body: 'Between different numbers the score gap is always even (each pair opens two points). Betrayer wants a gap of exactly one, and the −1 submission penalty is what fills it — penalties are not purely bad.' },
      { title: 'Chains of multiples', body: 'Playing seven at once requires one card from each band, all linked by multiples and divisors. Chains have to be built around numbers with many divisors, and a prime like −19 nearly breaks them, so not leaving cards in round 1 underpins the later quests.' },
    ], columns: 1 },
    { type: 'p', text: 'Players who complete a quest leave immediately, so the pool of negotiating partners shrinks. **Being left late is a disadvantage**, which splits players between grabbing the easier early quests and engineering the big-reward ones.' },
  ],
  similar: [
    { name: 'Goofspiel', players: '2–4', alike: 'Secretly play number cards; higher wins.', differs: 'One card at a time; no quests or chaining rules.' },
    { name: 'The Game', players: '1–5', alike: 'Number cards must be played under a linking rule, and leftovers count against you.', differs: 'It is cooperative, one card at a time onto rising and falling piles.' },
  ],
});

export const hideAndSeek = fwGame('hide-and-seek', 'main', 3, { ko: '3회전', en: 'Round 3' }, ['hiddenWord', 'hiddenWordPlus', 'missingStudy'], {
  meta: {
    title: '숨바꼭질 규칙 — 네 가지 소원 3회전, 한글 코드네임으로 숨고 쫓는 팀전',
    description: '네 가지 소원 3회전 숨바꼭질의 규칙을 정리했어요. 블랙·화이트 두 팀의 저승사자와 도망자, 비밀 섭외, 자음 상자 14칸 판, 2–4글자 코드네임의 자음·모음 능력으로 하는 이동, 긴급 이동, 수색과 공격력, 코드네임 맞히기, 승패와 탈락 매치까지.',
    keywords: ['네 가지 소원 숨바꼭질', '네 가지 소원 3회전', '네가지소원', '한글 게임', '두뇌 서바이벌'],
  },
  title: '숨바꼭질 — 네 가지 소원 3회전',
  name: '숨바꼭질',
  lead: '탈락 후보 두 명이 저승사자가 되어 각 팀의 도망자를 쫓아요. 도망자는 자기만 아는 한글 코드네임으로 움직이는데, 단어의 자음과 모음이 곧 이동 규칙이에요.',
  summary: '한글 코드네임의 자음·모음으로 판을 옮겨 다니는 도망자와, 상자를 열어 찾는 저승사자의 5:5 팀전.',
  setup: [
    { type: 'list', items: [
      '**팀**: 블랙 팀과 화이트 팀, 각각 저승사자 1명과 도망자 4명.',
      '**저승사자**: 2회전의 탈락 후보 두 명이 맡아요.',
      '**섭외**: 저승사자는 미리 도망자 한 명을 비밀리에 지목해 자기 팀으로 데려와요. 나머지는 무작위예요. 섭외된 사람도 자기가 섭외됐는지는 몰라요.',
      '**정보**: 도망자는 자기 팀만 알고 팀원은 몰라요. 저승사자도 섭외한 한 명 말고는 팀원을 몰라요.',
      '**판**: 뚜껑에 자음(ㄱ–ㅎ, 14개)이 적힌 상자들이 정해진 모양으로 놓여 있어요.',
      '**라이프**: 도망자마다 10개. 시작 칸은 각자 몰래 정해요.',
      '**코드네임**: 도망자마다 표준국어대사전에 있는 2–4글자 명사 하나를 몰래 제출해요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '라운드 구성', body: '모두 3라운드이고, 한 라운드는 도망자 이동 → 선공 저승사자 공격 → 도망자 이동 → 후공 저승사자 공격 순서예요. 선후공은 2회전 점수가 높은 저승사자가 정해요.' },
      { title: '도망자 이동', body: '모두 판을 등지고 선 뒤, 라이프가 많은 도망자부터 한 명씩 나와 움직여요. 출발 칸과 도착 칸의 뚜껑을 열어 말을 옮기고 닫아요. 이동은 반드시 해야 해요.' },
      { title: '이동 능력', body: '코드네임의 한 글자를 골라, 그 글자의 자음 칸에 있을 때 두 능력 중 하나를 써요. **자음 능력**: 같은 글자의 다른 자음(받침) 칸으로 순간 이동해요. 받침이 없으면 못 써요. **모음 능력**: 그 글자 모음의 튀어나온 획 방향으로, 획 수만큼 칸을 움직여요. ㅡ나 ㅣ처럼 튀어나온 획이 없으면 못 써요.' },
      { title: '긴급 이동', body: '라이프 3을 내면 코드네임 없이 아무 자음 칸으로나 갈 수 있어요. 코드네임으로 움직일 수 없으면 긴급 이동이 강제돼요.' },
      { title: '저승사자 공격', body: '저승사자는 상자를 두 번 열어 수색해요. 도망자를 찾으면 그중 한 명의 라이프를 공격력만큼 깎고, 수색 기회를 잃지 않고 계속 수색해요. 빈 상자면 기회가 하나 줄어요. 별 4개로 수색 기회 1번을 더 살 수 있어요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '3라운드가 끝나거나 한 팀 도망자가 모두 죽으면 끝나요. **죽은 도망자가 적은 팀**이, 같으면 라이프 합이 많은 팀이 이겨요.',
      '이긴 팀은 전원 별 3개씩을 받고 함께 우승해요.',
      '진 팀의 저승사자는 바로 탈락해요. 진 팀 도망자 4명 중 이긴 팀 저승사자가 고른 3명이 탈락 매치 「미니 숨바꼭질」을 해서 한 명이 더 탈락해요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '저승사자의 공격력은 1에서 시작해, 공격에 성공할 때마다 영구히 1씩 올라요.',
      '같은 칸은 여러 번 수색할 수 있지만, 한 라운드에 같은 도망자를 두 번 공격할 수는 없어요. 수색을 건너뛸 수도 없어요.',
      '저승사자는 수색 대신 도망자 한 명을 지목해 코드네임을 맞힐 수 있어요. 맞히면 라이프와 상관없이 그 도망자는 즉사해요.',
      '겹받침 글자는 겹받침을 이루는 자음을 모두 쓸 수 있어요. 이동하려는 방향에 칸이 없으면 움직일 수 없어요.',
      '이동 중 실수하면 긴급 이동을 쓴 것으로 치고, 그 사실이 모두에게 알려져요.',
      '판의 정확한 자음 배치는 방송 화면에 나왔지만, 이 페이지에는 옮기지 않았어요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '숨바꼭질은 **단어 선택이 곧 캐릭터 설계**인 게임이에요. 받침이 많은 단어는 순간 이동이 자유롭고, 획이 여러 개인 모음(ㅑ, ㅕ, ㅛ, ㅠ 같은)은 멀리 뛸 수 있어요. 대신 움직임이 독특할수록 저승사자가 이동 흔적에서 코드네임을 추리하기 쉬워져요.' },
    { type: 'cards', items: [
      { title: '이동이 남기는 흔적', body: '도망자가 움직이는 동안 다른 사람은 등을 돌리지만, 어느 상자에서 도망자가 발견됐는지는 모두가 봐요. 발견된 위치를 이어 보면 "이 사람은 ㄱ에서 ㅇ으로 갈 수 있다" 같은 정보가 쌓이고, 결국 코드네임 지목(즉사)으로 이어져요.' },
      { title: '팀을 모르는 팀전', body: '도망자는 같은 팀이 누군지 몰라요. 그래서 "나를 공격하지 마"라는 협상이 상대 팀 저승사자에게 가면 오히려 위험해요. 저승사자가 섭외한 한 명만이 확실한 아군이라, 그 사람을 통해 정보를 모으는 것이 저승사자의 핵심이에요.' },
      { title: '공격력이 커지는 이유', body: '공격에 성공할수록 공격력이 오르니, 초반에 한 번이라도 찾아내면 뒤로 갈수록 한 번의 수색이 치명적이 돼요. 도망자에게는 라이프 3을 내는 긴급 이동이, 흔적을 끊는 비싼 탈출구예요.' },
    ], columns: 1 },
    { type: 'p', text: '승패가 "죽은 도망자 수"로 먼저 갈리므로, 저승사자에게는 여러 명의 라이프를 조금씩 깎기보다 **한 명을 확실히 죽이는 것**이 중요해요. 코드네임 지목은 수색 기회를 통째로 쓰는 도박이지만, 맞히면 라이프 10을 단번에 없애요.' },
  ],
  similar: [
    { name: '스코틀랜드 야드 (Scotland Yard)', players: '3–6명', alike: '숨은 한 명이 정해진 이동 수단으로 움직이고, 추적자들이 흔적을 모아 위치를 좁혀요.', differs: '도망자는 한 명이고 교통수단 표로 움직이며, 단어나 팀 정체 숨기기가 없어요.' },
    { name: '코드네임 (Codenames)', players: '4–8명', alike: '팀 대결에서 단어가 정보의 열쇠가 돼요.', differs: '단어로 힌트를 주고받는 연상 게임이고, 이동이 없어요.' },
  ],
}, {
  meta: {
    title: 'Hide and Seek rules — Four Wishes round 3: hiding with Korean codenames',
    description: 'The rules of Hide and Seek (숨바꼭질), round 3 of Four Wishes: two teams of a reaper and four runners, secret recruitment, a board of boxes labelled with Korean consonants, moving by the consonants and vowels of a 2–4 syllable codename, emergency moves, searches that grow stronger, guessing a codename, and the elimination game that follows.',
    keywords: ['Four Wishes', '네 가지 소원', 'Hide and Seek', 'Korean alphabet game'],
  },
  title: 'Hide and Seek — Four Wishes round 3',
  name: 'Hide and Seek (숨바꼭질)',
  lead: 'The two elimination candidates become reapers, each hunting runners. Runners move by a secret Korean codename: the word’s consonants and vowels are their movement rules.',
  summary: 'A five-a-side team game: runners move by the letters of a Korean codename, reapers open boxes to find them.',
  setup: [
    { type: 'list', items: [
      '**Teams**: Black and White, each a reaper and four runners.',
      '**Reapers**: the two elimination candidates from round 2.',
      '**Recruitment**: each reaper secretly names one runner for their team; the rest are random, and the recruit is not told.',
      '**Knowledge**: runners know their own team only, not their teammates; reapers know only their recruit.',
      '**Board**: boxes whose lids carry the fourteen Korean consonants, in a fixed layout.',
      '**Lives**: ten per runner; starting boxes are chosen secretly.',
      '**Codename**: each runner submits a 2–4 syllable noun from the standard Korean dictionary.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'A round', body: 'Three rounds of: runners move → first reaper attacks → runners move → second reaper attacks. The reaper with the higher round 2 score chooses the order.' },
      { title: 'Runners move', body: 'Everyone turns away from the board; runners come forward one at a time, most lives first, opening the old and new boxes to move their piece. Moving is compulsory.' },
      { title: 'Movement powers', body: 'Standing on the consonant of one syllable of your codename, use one power. **Consonant**: jump to another consonant of the same syllable (needs a final consonant). **Vowel**: move in the direction of the vowel’s protruding strokes, as many spaces as it has strokes (impossible for ㅡ and ㅣ).' },
      { title: 'Emergency move', body: 'Pay 3 lives to go to any consonant without using the codename. If the codename gives no legal move, this is forced.' },
      { title: 'Reaper attack', body: 'The reaper searches two boxes. Finding runners lets them hit one for their attack power and keep searching; an empty box costs a search. Four stars buy an extra search.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'After three rounds, or when one team’s runners are all dead, **the team with fewer dead runners** wins, then the higher total of lives.',
      'Everyone on the winning team gets three stars and shares the win.',
      'The losing reaper is eliminated. Three of the losing runners, chosen by the winning reaper, play the elimination game Mini Hide and Seek to lose one more.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      'Attack power starts at 1 and rises permanently by 1 with each successful hit.',
      'Boxes can be searched again, but no runner can be hit twice in a round, and passing is not allowed.',
      'Instead of searching, a reaper may name a runner and guess their codename; a correct guess kills them outright.',
      'A double final consonant lets you use both consonants. A move off the board is illegal.',
      'A mistake while moving counts as an emergency move and is announced.',
      'The exact consonant layout was shown on screen but is not reproduced here.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'In Hide and Seek **choosing a word is designing a character**. Final consonants give teleports; vowels with several strokes jump far. But the more distinctive the movement, the easier it is for a reaper to infer the codename from the trail.' },
    { type: 'cards', items: [
      { title: 'Moves leave trails', body: 'Others turn away while runners move, but everyone sees where runners are found. Joining those sightings builds facts like “this runner can go from ㄱ to ㅇ” — which leads to a codename guess and an instant kill.' },
      { title: 'A team game without a roster', body: 'Runners do not know their teammates, so pleading for mercy might reach the wrong reaper. A reaper’s one sure ally is the recruit, the main channel for information.' },
      { title: 'Why attack power grows', body: 'Each hit raises the reaper’s power, so an early find makes every later search deadlier. For runners, the 3-life emergency move is the costly way to break a trail.' },
    ], columns: 1 },
    { type: 'p', text: 'The result is decided first by dead runners, so a reaper gains more from **finishing one runner** than chipping at many. A codename guess spends the whole search for a gamble that removes ten lives at once.' },
  ],
  similar: [
    { name: 'Scotland Yard', players: '3–6', alike: 'A hidden player moves by fixed means while hunters piece together the trail.', differs: 'One fugitive moving by transport tickets; no words or hidden teams.' },
    { name: 'Codenames', players: '4–8', alike: 'Words are the key to information in a team contest.', differs: 'An association game of clues, with no movement.' },
  ],
});

export const miniHideAndSeek = fwGame('mini-hide-and-seek', 'death', 3, { ko: '3회전 탈락 매치', en: 'Round 3 elimination match' }, ['hiddenWord', 'hiddenWordPlus', 'onestroke'], {
  meta: {
    title: '미니 숨바꼭질 규칙 — 네 가지 소원 3회전 탈락 매치, 두 글자 코드네임 찾기',
    description: '네 가지 소원 3회전 탈락 매치 미니 숨바꼭질의 규칙을 정리했어요. 숨바꼭질의 이동 규칙으로 출발 칸에서 도착 칸까지 갈 수 있는 두 글자 단어 찾기, 모든 칸 거치기·모음 능력만 쓰기 같은 추가 조건, 오답 30초 제한, 2점 선착과 마지막 한 명 탈락까지.',
    keywords: ['미니 숨바꼭질', '네 가지 소원 탈락 매치', '네 가지 소원 3회전', '한글 퍼즐'],
  },
  title: '미니 숨바꼭질 — 네 가지 소원 3회전 탈락 매치',
  name: '미니 숨바꼭질',
  lead: '숨바꼭질에서 쓰던 이동 규칙을 퍼즐로 바꾼 탈락 매치예요. 판과 출발·도착 칸이 공개되면, 그 길을 정확히 만들어 내는 두 글자 단어를 먼저 찾아 외쳐야 해요.',
  summary: '숨바꼭질 이동 규칙으로 출발→도착이 되는 두 글자 단어를 먼저 찾는 3인 단어 퍼즐 탈락전.',
  setup: [
    { type: 'list', items: [
      '**인원**: 숨바꼭질에서 진 팀의 도망자 중 이긴 팀 저승사자가 고른 3명.',
      '**문제**: 라운드마다 게임판과 조건(출발 칸, 도착 칸, 추가 조건)이 공개돼요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '찾기', body: '숨바꼭질의 도망자 이동 규칙(자음 능력·모음 능력)으로 출발 칸에서 도착 칸까지 갈 수 있는 두 글자 코드네임을 찾아요.' },
      { title: '추가 조건', body: '판에 따라 "모든 칸을 거쳐야 한다"나 "모음 능력만 쓴다" 같은 조건이 붙을 수 있어요.' },
      { title: '선언', body: '손을 들고 답을 말해요. 맞으면 1점을 얻고 다음 판이 공개돼요. 틀리면 30초 동안 다시 선언할 수 없어요.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['먼저 **2점**을 얻은 사람은 바로 살아남고, 마지막까지 남은 한 명이 탈락해요.'] },
  ],
  exceptions: [
    { type: 'list', items: ['코드네임은 숨바꼭질과 같이 사전에 있는 명사여야 하는 것으로 보이지만, 탈락 매치에서의 단어 기준은 정리에 따로 적혀 있지 않아요.'] },
  ],
  analysis: [
    { type: 'p', text: '숨바꼭질 본게임에서 이동 규칙을 직접 써 본 사람이 유리한 **역방향 퍼즐**이에요. 본게임에서는 단어가 정해지고 길을 찾았다면, 여기서는 길이 정해지고 단어를 찾아요.' },
    { type: 'p', text: '두 글자라 경우의 수는 많지 않지만, 받침(자음 능력)과 모음 획 방향(모음 능력)을 동시에 맞춰야 해요. 도착 칸의 자음을 받침으로 가진 글자, 또는 필요한 방향의 모음을 가진 글자를 먼저 떠올려 거꾸로 좁혀 가는 것이 빠른 길이에요. 오답 30초 제한이 있어 어림짐작보다는 확인 후 선언이 나아요.' },
  ],
  similar: [
    { name: '보글 (Boggle)', players: '1명 이상', alike: '정해진 판의 제약 안에서 조건에 맞는 단어를 남보다 빨리 찾아요.', differs: '보글은 이웃한 글자를 이어 단어를 만들고, 찾은 단어 수로 점수를 매겨요.' },
  ],
}, {
  meta: {
    title: 'Mini Hide and Seek rules — Four Wishes round 3 elimination match',
    description: 'The rules of Mini Hide and Seek, the round 3 elimination match of Four Wishes: using Hide and Seek’s movement rules, find a two-syllable Korean word that gets from the start box to the goal, with extra conditions, a 30-second lockout for wrong answers, and the last player without two points eliminated.',
    keywords: ['Four Wishes', 'Mini Hide and Seek', '네 가지 소원', 'Korean word puzzle'],
  },
  title: 'Mini Hide and Seek — Four Wishes round 3 elimination match',
  name: 'Mini Hide and Seek (미니 숨바꼭질)',
  lead: 'Hide and Seek’s movement rules turned into a puzzle: given a board, a start and a goal, be first to name a two-syllable word that makes exactly that journey.',
  summary: 'A three-player word puzzle: find a two-syllable codename whose letters move you from start to goal.',
  setup: [
    { type: 'list', items: [
      '**Players**: three runners from the losing team, chosen by the winning reaper.',
      '**Puzzles**: each round reveals a board and conditions (start, goal, extras).',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Search', body: 'Find a two-syllable codename that, under the runners’ consonant and vowel powers, moves from start to goal.' },
      { title: 'Extra conditions', body: 'Some boards add “pass through every box” or “vowel powers only”.' },
      { title: 'Call', body: 'Raise a hand and answer: right scores 1 and the next board appears; wrong locks you out for 30 seconds.' },
    ] },
  ],
  win: [
    { type: 'list', items: ['The first to **2 points** is safe at once; the last player left is eliminated.'] },
  ],
  exceptions: [
    { type: 'list', items: ['The word standard (presumably dictionary nouns, as in the main game) is not spelled out for this match.'] },
  ],
  analysis: [
    { type: 'p', text: 'A **reverse puzzle** that rewards anyone who really used the movement rules in the main game: there you had a word and looked for routes; here you have a route and look for a word.' },
    { type: 'p', text: 'Two syllables keep the search small, but final consonants and vowel directions must fit at once. Working backwards from syllables whose final consonant is the goal, or whose vowel points the needed way, is quickest; with a 30-second lockout, checking before calling beats guessing.' },
  ],
  similar: [
    { name: 'Boggle', players: '1+', alike: 'Find words that satisfy a board’s constraints faster than others.', differs: 'You chain adjacent letters and score by words found.' },
  ],
});

export const goldBank = fwGame('gold-bank', 'main', 4, { ko: '4회전', en: 'Round 4' }, ['timeAuction', 'piggyBank', 'goldSilverBronze'], {
  meta: {
    title: '골드 뱅크 규칙 — 네 가지 소원 4회전, 저축과 투자로 재산 쌓기',
    description: '네 가지 소원 4회전 골드 뱅크의 규칙을 정리했어요. 1·10·30골드 금조각, 6라운드의 투자와 저축, "라운드 수 × 저축 합계" 수익을 투자 지분대로 나누는 은행, 최다 투자자의 시간의 방, 재산 50억마다 별 1개, 순위에 따른 5회전 탈락 확률까지. 숨은 진행 순서의 반전도 함께.',
    keywords: ['골드 뱅크', '네 가지 소원 골드 뱅크', '네 가지 소원 4회전', '메멘토', '투자 게임'],
  },
  title: '골드 뱅크 — 네 가지 소원 4회전',
  name: '골드 뱅크',
  lead: '여덟 명이 같은 금을 들고 여섯 라운드 동안 투자와 저축 사이에서 고민해요. 은행의 수익은 모두가 저축한 금에서 나오고, 그 수익은 투자한 사람끼리 나눠요. 그런데 이 게임에는 숨은 이름이 하나 더 있었어요.',
  summary: '모두의 저축이 은행 수익을 만들고, 투자자가 그 수익을 나누는 6라운드 공공재 게임. 진행 순서에 반전이 숨어 있어요.',
  setup: [
    { type: 'list', items: [
      '**인원**: 생존자 8명.',
      '**금**: 각자 1골드 금조각 10개, 10골드 금화 3개, 30골드 금괴 2개(모두 100골드).',
      '**라운드**: 6라운드, 한 라운드 20분.',
      '금과 재산은 마음대로 바꾸거나 주거나 버릴 수 없어요.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: '투자', body: '라운드마다 골드 뱅크(딜러룸)에 들러 원하는 만큼 금을 투자해요. 투자하지 않아도 딜러룸에는 반드시 들러야 하고, 거스름돈은 받을 수 없어요.' },
      { title: '저축', body: '라운드가 끝날 때까지 투자하지 않은 금은 모두 저축된 것으로 쳐요.' },
      { title: '공개와 수익', body: '라운드가 끝나면 각자의 투자·저축이 공개돼요. 은행 수익은 **(라운드 숫자 × 모두가 저축한 골드 합계)억**이고, 투자한 사람들이 투자한 비율대로 나눠 가져요.' },
      { title: '시간의 방', body: '한 라운드에서 가장 많이 투자한 사람이 혼자라면 그 사람은 "시간의 방"에 들어갈 기회를 얻어요. 공동 1위면 아무도 못 들어가요.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      '게임이 끝나면 재산 순으로 순위를 매겨요. 재산 50억마다 별 1개를 받아요.',
      '1위는 2–6위 중 한 명을 골라 2위로 올릴 수 있고, 나머지는 한 칸씩 밀려나요.',
      '최종 순위가 **5회전 대진표의 자리**가 되고, 자리에 따라 탈락할 확률이 크게 달라져요(규칙 설명에 실린 확률은 1위 11%부터 8위 87%까지). 4회전 자체로는 아무도 탈락하지 않아요.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '**숨은 규칙 「메멘토」 (스포일러)**: 라운드는 1 → 6 → 2 → 5 → 3 → 4 순서로 진행됐어요. 미래 라운드(6, 5)의 투자는 앞 라운드 결과를 모른 채 정하고, 그 라운드의 수익은 앞 라운드에서 실제로 남은 저축으로 나중에 정해져요.',
      '미래에 투자하기로 이미 정한 금액을 지킬 수 없을 만큼 과거 라운드에서 써 버리면 "타임 패러독스"가 생겨요. 끝까지 해결하지 못하면 그 플레이어는 최종 정산에서 최하위가 되고, 모순이 생긴 라운드부터는 수익을 받지 못해요.',
      '시간 여행 뒤에는 가진 금이 떠나기 전 상태로 돌아가요.',
    ] },
  ],
  analysis: [
    { type: 'p', text: '겉으로 보면 골드 뱅크는 **공공재 게임**이에요. 수익의 크기는 모두의 저축이 정하고, 그 수익은 투자한 사람만 가져가요. 모두 저축하면 수익은 커지지만 가져갈 사람이 없고, 모두 투자하면 나눌 수익이 사라져요.' },
    { type: 'cards', items: [
      { title: '적게 투자하고 크게 받기', body: '수익은 투자 비율로 나뉘니, 남들이 거의 투자하지 않은 라운드에 1골드만 넣어도 큰 몫을 챙길 수 있어요. 반대로 모두가 몰리는 라운드는 몫이 잘게 쪼개져요. 결국 "다른 사람들이 얼마나 투자할까"를 읽는 눈치 싸움이에요.' },
      { title: '뒤로 갈수록 커지는 은행', body: '수익식에 라운드 숫자가 곱해지니 6라운드의 은행은 1라운드의 여섯 배예요. 금을 아껴 뒤 라운드에 쓰는 것이 자연스러운 전략이고, 그래서 진행 순서의 반전이 더 큰 충격이 돼요.' },
      { title: '정해진 미래와의 싸움', body: '미래 라운드를 먼저 하면, 그때 약속한 투자가 과거의 나를 묶어요. 과거 라운드에서 금을 더 쓰고 싶어도 미래 투자분을 남겨 둬야 하고, 남들이 그 제약을 아는지 모르는지가 정보 싸움이 돼요.' },
    ], columns: 1 },
    { type: 'p', text: '이 회전은 탈락자 대신 **다음 회전의 탈락 확률**을 정해요. 1위의 지명권으로 2위가 정해지는 규칙 덕분에, 1위와 손잡은 사람은 재산이 적어도 안전해질 수 있어 협상의 여지가 커요.' },
  ],
  similar: [
    { name: '공공재 게임 (실험 경제학)', players: '여러 명', alike: '모두의 기여가 공동 수익을 키우고, 개인은 덜 내고 많이 받고 싶어 하는 딜레마예요.', differs: '실험의 공공재 게임은 수익을 모두에게 똑같이 나누고, 투자자만 가져가는 규칙이 없어요.' },
    { name: '하이 소사이어티 (High Society)', players: '3–5명', alike: '돈을 쓰면 이득을 얻지만, 마지막에 가장 가난하면 크게 불리해요.', differs: '공개 경매로 사치품을 사고, 수익 분배가 없어요.' },
  ],
}, {
  meta: {
    title: 'Gold Bank rules — Four Wishes round 4: saving and investing',
    description: 'The rules of Gold Bank, round 4 of Four Wishes: pieces worth 1, 10 and 30 gold, six rounds of investing or saving, a bank paying (round number × total savings) shared by investment, the top investor’s visit to the Room of Time, a star per 5 billion, and finishing rank setting the odds of elimination in round 5 — plus the hidden twist in the round order.',
    keywords: ['Four Wishes', 'Gold Bank', '네 가지 소원', 'investment game'],
  },
  title: 'Gold Bank — Four Wishes round 4',
  name: 'Gold Bank (골드 뱅크)',
  lead: 'Eight players with the same gold weigh investing against saving for six rounds. The bank’s profit comes from everyone’s savings and is shared among the investors. And the game had a second, hidden name.',
  summary: 'A six-round public-goods game where everyone’s savings fund the bank and investors split the profit — with a twist hidden in the round order.',
  setup: [
    { type: 'list', items: [
      '**Players**: the eight survivors.',
      '**Gold**: ten 1-gold pieces, three 10-gold coins and two 30-gold bars each (100 gold).',
      '**Rounds**: six, twenty minutes each.',
      'Gold and wealth cannot be exchanged, given or destroyed.',
    ] },
  ],
  flow: [
    { type: 'steps', items: [
      { title: 'Invest', body: 'Each round, visit the Gold Bank (dealer room) and invest any amount. Everyone must visit even if investing nothing, and no change is given.' },
      { title: 'Save', body: 'Whatever is not invested by the end of the round counts as saved.' },
      { title: 'Reveal and profit', body: 'Investments and savings are announced. The bank earns **(round number × total savings) hundred-million** and pays it to investors in proportion to their stake.' },
      { title: 'Room of Time', body: 'A sole top investor in a round earns a visit to the Room of Time; tied top investors earn nothing.' },
    ] },
  ],
  win: [
    { type: 'list', items: [
      'Final wealth sets the ranking; every 5 billion earns a star.',
      'First place may lift any of 2nd–6th to second; the rest shift down.',
      'The final ranking becomes **each player’s seat in the round 5 bracket**, which changes the odds of elimination sharply (the rules quoted 11% for first up to 87% for eighth). Nobody is eliminated in round 4 itself.',
    ] },
  ],
  exceptions: [
    { type: 'list', items: [
      '**The hidden rule “Memento” (spoiler)**: rounds were played in the order 1 → 6 → 2 → 5 → 3 → 4. Future rounds (6, 5) were invested blind, and their profits were set later by what was actually saved in the earlier rounds.',
      'Spending so much in a past round that a future investment already committed cannot be honoured creates a “time paradox”. If unresolved, that player is ranked last and earns nothing from the contradictory round onward.',
      'After each jump in time, players’ gold returns to what it was before the jump.',
    ] },
  ],
  analysis: [
    { type: 'p', text: 'On its face Gold Bank is **a public-goods game**: everyone’s saving sets the size of the profit, but only investors take it. If all save, the profit is big but unclaimed; if all invest, there is nothing to share.' },
    { type: 'cards', items: [
      { title: 'Invest little, take much', body: 'Shares follow the investment ratio, so one gold in a round nobody else invests in can take a big slice, while crowded rounds split thin. It is a contest of predicting others’ investment.' },
      { title: 'A bank that grows', body: 'The round number multiplies the profit, so round 6 pays six times round 1. Holding gold for later is natural — which is exactly why the order twist hits so hard.' },
      { title: 'Fighting a fixed future', body: 'Playing future rounds first means those commitments bind your past self: you must keep enough gold for them, and whether others realise this becomes its own information battle.' },
    ], columns: 1 },
    { type: 'p', text: 'Instead of eliminating anyone, this round sets **next round’s elimination odds**. Because first place names second, allying with the leader can make a poorer player safe, which widens the room for deals.' },
  ],
  similar: [
    { name: 'Public goods game (experimental economics)', players: 'Many', alike: 'Contributions grow a shared return, and each person is tempted to give less and take more.', differs: 'The return is shared equally, not only among investors.' },
    { name: 'High Society', players: '3–5', alike: 'Spending buys advantage, but ending poorest is heavily punished.', differs: 'An open auction for luxuries, with no profit-sharing.' },
  ],
});
