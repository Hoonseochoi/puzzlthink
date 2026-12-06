import type { GTArticle } from '../types';
import { GTBarChart } from '@/components/game-theory/GTCharts';
import { CH_SPLIT as D } from '../data/choice-holdem-split';

// Every number in the text comes from the generated data file (scripts/game-theory/choice-holdem-split.ts).
const M = D.model, R = D.rooms;
const n = (x: number) => x.toLocaleString('en-US');
const two = R.matchesBySeats['2'], three = R.matchesBySeats['3'];

const takeChart = (loc: 'ko' | 'en') => (
  <GTBarChart
    label={loc === 'ko' ? '앞면 카드 숫자별로 앞면 카드를 가져간 비율: 실제와 균형' : 'Share taking the face-up card, by its number: real rooms and the equilibrium'}
    categories={['1', '2', '3', '4', '5']}
    series={[
      { name: loc === 'ko' ? '실제 방' : 'real rooms', values: R.takeByUp.map((t) => t.takeUpPct) },
      { name: loc === 'ko' ? '균형' : 'equilibrium', values: M.takeByUp.map((t) => t.takeUpPct) },
    ]}
    max={80}
    xLabel={loc === 'ko' ? '앞면으로 놓인 카드의 숫자' : 'number on the face-up card'}
  />
);
const valueChart = (loc: 'ko' | 'en') => {
  const cats = loc === 'ko'
    ? ['둘 다\n무작위', '균형', '무작위\n분배자에\n최선 대응', '늘 앞면을\n고를 때', '실제 방']
    : ['both\nrandom', 'equilib-\nrium', 'best vs\nrandom\ncutter', 'always\ntakes up', 'real\nrooms'];
  return (
    <GTBarChart
      label={loc === 'ko' ? '고르는 사람의 쇼다운 승률: 여러 전략과 실제' : "The chooser's showdown score under different play, and in real rooms"}
      categories={cats}
      series={[{ name: loc === 'ko' ? '고르는 사람 승률' : 'chooser score', values: [M.randomValue, M.chooserValue, M.brVsRandomCutter, M.alwaysUpVsBestCutter, R.chooserScorePct], ci: [null, null, null, null, R.chooserScoreCI ] }]}
      max={80}
    />
  );
};

const article: GTArticle = {
  slug: 'choice-holdem-split',
  category: 'puzzles',
  updated: '2026-12-06',
  games: ['choiceHoldem'],
  related: ['zero-sum', 'minimax-mixed-strategy', 'nash-equilibrium', 'bluffing'],
  ko: {
    meta: {
      title: '초이스 홀덤, 나누는 사람과 고르는 사람 — 케이크 자르기를 카드로 풀어 본 균형과 실제 | PUZZLTHINK 게임 이론',
      description: `초이스 홀덤의 "한 장은 앞면, 한 장은 뒷면" 분배를 모든 경우의 수(${n(M.deals)}가지 배열)로 풀었어요. 균형에서 고르는 사람이 ${M.chooserValue}%를 이기는 이유, 늘 앞면을 가져가면 ${M.alwaysUpVsBestCutter}%로 떨어지는 이유, 그리고 실제 방 ${R.n}번의 분배가 균형과 얼마나 닮았는지.`,
      keywords: ['초이스 홀덤 공략', '초이스 홀덤 분배', '블러디 게임 초이스 홀덤', '케이크 자르기 게임이론', '나누고 고르기', '공정 분배'],
    },
    title: '초이스 홀덤 — 나누는 사람과 고르는 사람',
    lead: '케이크를 자르는 사람과 고르는 사람. 카드로 옮기면 누가 유리할까요?',
    intro: [
      '"네가 자르면 내가 고를게." 두 사람이 케이크를 나눌 때 쓰는 이 오래된 규칙은 공정 분배 이론의 출발점이에요. 자르는 사람은 어느 쪽을 받아도 괜찮도록 정확히 반으로 자르고, 고르는 사람은 더 커 보이는 쪽을 가져가요. 그래서 둘 다 "적어도 절반"을 보장받아요.',
      '초이스 홀덤의 분배가 바로 이 규칙이에요. 선이 카드 두 장을 받아 **한 장은 앞면, 한 장은 뒷면**으로 놓고, 상대가 하나를 고르면 선은 남은 걸 가져요. 그런데 케이크와 다른 점이 둘 있어요. 나누는 사람은 두 장을 다 보지만 고르는 사람은 한 장만 보고, 카드의 가치는 각자 손에 든 비공개 카드에 따라 달라요. 이 글에서는 이 분배를 하나의 게임으로 떼어 내 **모든 경우의 수로 풀고**, PUZZLTHINK 실제 방의 분배와 나란히 놓았어요.',
    ],
    summary: `균형에서는 고르는 사람이 ${M.chooserValue}%를 이겨요. 실제 방의 고르는 사람들은 거의 균형대로 골랐어요.`,
    sections: [
      {
        id: 'rules',
        title: '분배의 규칙',
        blocks: [
          { type: 'p', text: '덱은 1~5가 네 장씩, 모두 20장이에요. 각자 비공개 카드 한 장, 가운데 공유 카드 세 장을 받고 첫 베팅을 해요. 그다음 선이 두 장을 받아 보고 한 장을 앞면, 한 장을 뒷면으로 놓아요. 상대가 하나를 가져가면 선은 남은 걸 가져요. 이제 각자 비공개 카드 두 장 + 공유 카드 세 장으로 족보를 만들고, 두 번째 베팅 뒤 쇼다운을 해요. 숫자가 다섯 가지뿐이라 다섯 장에는 언제나 원페어 이상이 있어요.' },
          { type: 'p', text: '분배에서 두 사람이 아는 것을 정리하면 이래요.' },
          { type: 'table', head: ['', '나누는 사람(선)', '고르는 사람'], rows: [
            ['내 비공개 카드', '안다', '안다'],
            ['공유 카드 세 장', '안다', '안다'],
            ['분배된 두 장', '둘 다 안다', '앞면 한 장만 안다'],
            ['상대의 비공개 카드', '모른다', '모른다'],
            ['결정', '어느 쪽을 앞면으로 둘지', '앞면을 가져갈지, 뒷면을 가져갈지'],
          ] },
        ],
      },
      {
        id: 'model',
        title: '분배만 떼어 내 풀어 보기',
        blocks: [
          { type: 'p', text: `분배가 얼마나 유리한지를 보려고 베팅을 빼고 "카드만의 승부"로 단순화했어요. 쇼다운에서 이기면 1, 무승부(팟 이월)면 ½, 지면 0이에요. 공유 카드 3장, 두 사람의 비공개 카드, 분배 두 장까지 일곱 장이 나오는 모든 순서(${n(M.deals)}가지, 남은 장수에 따른 가중치 포함)를 다 따졌어요. 나누는 사람은 (내 카드, 공유 카드, 분배된 두 숫자)마다, 고르는 사람은 (내 카드, 공유 카드, 앞면 숫자)마다 행동을 정해요.` },
          { type: 'p', text: `이건 두 사람의 이익이 정확히 반대인 [제로섬 게임](/game-theory/zero-sum)이라, [미니맥스 정리](/game-theory/minimax-mixed-strategy)에 따라 하나의 값이 있어요. 값은 **가상 플레이(fictitious play)**로 구했어요. 두 사람이 상대의 "지금까지 평균 전략"에 최선으로 대응하기를 ${M.iterations}번 반복하는 방법으로, 제로섬 게임에서는 균형으로 수렴한다는 것이 증명돼 있어요. 마지막에 위아래 한계가 ${M.bounds[0]}%와 ${M.bounds[1]}%로 붙었어요.` },
          { type: 'figure', node: valueChart('ko'), caption: `고르는 사람의 쇼다운 승률(무승부는 ½). 균형 ${M.chooserValue}%, 실제 방 ${R.chooserScorePct}%(세로줄은 95% 구간). "늘 앞면을 고를 때"는 그 습관을 아는 분배자를 상대로 한 값이에요.` },
          { type: 'p', text: `결과는 이래요. 둘 다 아무렇게나 하면 당연히 ${M.randomValue}%예요. 두 사람이 모두 최선을 다하는 **균형에서 고르는 사람은 ${M.chooserValue}%**를 이겨요. 나누는 사람은 두 장을 다 보는 정보의 우위가 있는데도 ${M.cutterValue}%에 그쳐요.` },
          { type: 'p', text: `왜 고르는 사람이 유리할까요? 고르는 사람은 **선택권**을 가져요. 내 비공개 카드와 공유 카드를 보고 "나에게 맞는 숫자"를 고를 수 있어요. 예를 들어 내 카드가 3이고 공유 카드에 3이 있으면, 앞면의 3은 트리플을 만들어 줘요. 나누는 사람은 상대 손을 모르는 채로 먼저 배치를 정해야 하니, 상대에게 필요한 카드를 피해 앞면에 놓을 수가 없어요. 케이크 자르기에서 고르는 사람이 "적어도 절반"을 보장받는 것과 같은 이유예요.` },
          { type: 'p', text: `그렇다고 나누는 사람의 정보가 쓸모없는 건 아니에요. 나누는 사람이 아무렇게나 놓는다면 고르는 사람은 ${M.brVsRandomCutter}%까지 이길 수 있어요. 나누는 사람이 균형대로 놓으면 그게 ${M.chooserValue}%로 내려가요. 정보의 우위가 선택권의 우위를 약 6%p 깎아 내는 셈이에요.` },
          { type: 'callout', tone: 'warn', title: '"늘 앞면을 가져가기"의 함정', text: `고르는 사람이 생각 없이 늘 앞면 카드를 가져가면 어떻게 될까요? 그걸 아는 나누는 사람은 자기에게 필요 없는 카드를 앞면에 놓아요. 그러면 고르는 사람의 승률은 **${M.alwaysUpVsBestCutter}%**로 떨어져요. 선택권의 가치는 "고를 수 있다"가 아니라 "상대가 내 선택을 예측할 수 없다"에서 나와요.` },
        ],
      },
      {
        id: 'equilibrium',
        title: '균형은 어떻게 생겼나',
        blocks: [
          { type: 'p', text: `균형의 나누는 사람은 두 숫자가 다를 때 **높은 숫자를 앞면에 ${M.showHigherPct}%** 놓아요. 높은 카드를 보여 주는 쪽이 조금 더 많은 건, 앞면 카드는 고르는 사람이 "가져갈지 말지"를 판단하는 근거가 되기 때문이에요. 높은 숫자를 보여 주면 고르는 사람은 뒷면에 더 낮은 숫자가 있다는 걸 짐작할 수 있고, 반대로 낮은 숫자를 보여 주면 뒷면에 무엇이 있는지 더 불확실해져요. 나누는 사람은 이 둘을 섞어서 앞면 숫자가 아무것도 확실히 알려 주지 않게 만들어요. 이게 [혼합 전략](/game-theory/minimax-mixed-strategy)의 역할이에요.` },
          { type: 'p', text: `균형의 고르는 사람은 전체의 ${M.takeUpPct}%만 앞면을 가져가요. 그리고 **앞면 숫자가 클수록 앞면을 더 많이 가져가요**(앞면이 1이면 ${M.takeByUp[0].takeUpPct}%, 5면 ${M.takeByUp[4].takeUpPct}%). 숫자가 높은 카드는 족보의 높이도 올려 주니, 손에 맞지 않더라도 가져갈 이유가 생겨요.` },
        ],
      },
      {
        id: 'rooms',
        title: '실제 방에서는',
        lead: `친구방과 오픈 대전의 1:1 분배 ${R.n}번을 셌어요.`,
        blocks: [
          { type: 'p', text: `기간은 짧아요. 방 기록은 이틀이 지나면 지워져서, 이 글을 쓸 때 남아 있던 1:1 방 ${two}개(3인 방 ${three}개는 뺐어요)의 분배 ${R.n}번이에요. 그래서 숫자마다 95% 구간을 같이 적었어요.` },
          { type: 'table', caption: '실제 방과 균형 비교', head: ['', '실제 방', '균형'], rows: [
            ['숫자가 다를 때 높은 카드를 앞면으로', `${R.showHigherPct}% (${R.showHigherCI[0]}~${R.showHigherCI[1]}%, ${R.hiShown + R.loShown}번)`, `${M.showHigherPct}%`],
            ['앞면 카드를 가져간 비율', `${R.takeUpPct}% (${R.takeUp}/${R.n})`, `${M.takeUpPct}%`],
            ['높은 카드가 앞면일 때 앞면을 가져감', `${R.takeUpWhenHigherShown.pct}% (${R.takeUpWhenHigherShown.up}/${R.takeUpWhenHigherShown.n})`, `${M.takeUpWhenHigherShownPct}%`],
            ['낮은 카드가 앞면일 때 앞면을 가져감', `${R.takeUpWhenLowerShown.pct}% (${R.takeUpWhenLowerShown.up}/${R.takeUpWhenLowerShown.n})`, `${M.takeUpWhenLowerShownPct}%`],
            ['고르는 사람의 쇼다운 승률', `${R.chooserScorePct}% (${R.chooserScoreCI[0]}~${R.chooserScoreCI[1]}%)`, `${M.chooserValue}% (같은 카드였다면 ${R.eqSameCards.chooserScorePct}%)`],
            ['결과가 갈린 분배에서 고르는 사람이 맞는 쪽을 고름', `${R.hindsight.pct}% (${R.hindsight.right}/${R.hindsight.decisive})`, `${R.eqSameCards.hindsightPct}% (같은 카드)`],
          ] },
          { type: 'figure', node: takeChart('ko'), caption: '앞면 숫자가 클수록 앞면을 더 가져가는 모양이 실제와 균형에서 같아요. 실제 방은 칸마다 30~47번뿐이라 막대 하나하나보다 기울기를 보세요.' },
          { type: 'p', text: `가장 놀라운 건 마지막 줄이에요. 고르는 사람이 어느 쪽을 가져가느냐에 따라 승패가 갈린 분배가 ${R.hindsight.decisive}번 있었는데, 실제 사람들은 그중 ${R.hindsight.pct}%에서 나중에 보니 맞는 쪽을 골랐어요. 같은 카드를 균형의 고르는 사람이 받았다면 ${R.eqSameCards.hindsightPct}%였을 거예요. **사람들은 계산 없이도 거의 균형만큼 잘 골랐어요.**` },
          { type: 'p', text: `나누는 사람 쪽은 조금 달라요. 실제로 높은 카드를 앞면에 놓은 비율은 ${R.showHigherPct}%로, 균형(${M.showHigherPct}%)보다 낮고 동전 던지기에 가까워요. 다만 구간이 ${R.showHigherCI[0]}~${R.showHigherCI[1]}%로 넓어서 균형과 다르다고 단정할 수는 없어요. 또 하나 주의할 점이 있어요. 두 장 중 **첫 번째 카드가 앞면으로 놓인 비율이 ${R.firstUpPct}%**나 돼요. 카드가 나오는 순서는 무작위이니 숫자와는 상관이 없지만, 시간이 다 되면 첫 장이 자동으로 앞면이 되는 규칙 때문에 일부는 "고민 없이 넘어간" 분배일 수 있어요.` },
          { type: 'callout', tone: 'note', title: '왜 실제 승률이 균형보다 높을까', text: `실제 방의 고르는 사람 승률 ${R.chooserScorePct}%는 균형 ${M.chooserValue}%보다 높지만, 같은 카드로 계산한 균형 값(${R.eqSameCards.chooserScorePct}%)과는 거의 같아요. 이번 표본의 카드가 우연히 고르는 사람에게 좋게 나온 거예요. 또 첫 베팅에서 한쪽이 접은 판은 분배까지 가지 않아서 표본에서 빠져요. 베팅까지 넣으면 숫자는 달라질 수 있어요.` },
        ],
      },
      {
        id: 'lessons',
        title: '게임에서 써먹기',
        blocks: [
          { type: 'list', ordered: true, items: [
            `**고르는 사람이 유리해요.** 카드만 놓고 보면 균형에서 ${M.chooserValue}% 대 ${M.cutterValue}%예요. 내가 선일 때 분배에서 밀리는 만큼, 첫 베팅에서 더 신중해야 해요.`,
            `**고를 때는 내 손부터.** 앞면 숫자가 내 카드나 공유 카드와 족보를 만드는지 먼저 보세요. 늘 앞면만 가져가는 습관은 ${M.alwaysUpVsBestCutter}%까지 떨어질 수 있는 약점이에요.`,
            '**나눌 때는 섞기.** 높은 카드를 늘 앞면에 두거나 늘 숨기면 상대가 읽어요. 균형은 높은 카드를 대략 열에 여섯 번 보여 줘요.',
            '**분배 뒤의 정보를 쓰기.** 나누는 사람은 상대가 가져간 카드를 정확히 알아요. 두 번째 베팅에서 이 정보가 선의 가장 큰 무기예요.',
          ] },
        ],
      },
      {
        id: 'method',
        title: '어떻게 셌나',
        blocks: [
          { type: 'list', items: [
            `**모형**: 덱 1~5 × 4장, 공유 3장 + 비공개 1장씩 + 분배 2장의 모든 순서(${n(M.deals)}가지)를 남은 장수로 가중해서 계산했어요. 족보 비교는 게임 엔진의 함수(chHand)를 그대로 썼어요. 베팅과 접기는 넣지 않았어요. 균형은 가상 플레이 ${M.iterations}번으로 구했고, 위아래 한계가 ${M.bounds[0]}~${M.bounds[1]}%로 붙었어요.`,
            `**실제 방**: 친구방과 오픈 대전의 서버 기록(ch_rounds, ch_cards). AI 대전은 이 테이블에 남지 않아요. 기간은 2026년 12월 4일 ~ 12월 6일(한국 시간), 방 기록이 이틀 뒤 지워지기 때문에 남아 있던 것만이에요. 1:1 방 ${two}개의 ${n(R.roundsTwoSeat)}라운드 중 분배가 놓이고 가져가기까지 끝난 ${R.n}번을 썼어요.`,
            `**정의**: 두 장의 숫자가 같은 분배(${R.pairSplit}번)는 "높은 카드" 비교에서 뺐어요. "맞는 쪽"은 두 선택의 쇼다운 결과가 달랐던 분배에서, 고르는 사람에게 더 나은 결과를 낸 쪽이에요. 승률에서 무승부는 ½로 셌어요.`,
            '**개인 정보**: 판 번호와 좌석 키는 스크립트 밖으로 나오지 않고, 개수와 비율만 남겼어요.',
            '**다시 세기**: `node scripts/game-theory/choice-holdem-split.ts --ts src/content/game-theory/data/choice-holdem-split.ts`',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Hugo Steinhaus, "The Problem of Fair Division", Econometrica 16(1), 1948' },
      { title: 'Steven J. Brams, Alan D. Taylor, Fair Division: From Cake-Cutting to Dispute Resolution, Cambridge University Press, 1996' },
      { title: 'John C. Harsanyi, "Games with Incomplete Information Played by Bayesian Players, I–III", Management Science 14, 1967–68' },
      { title: 'George W. Brown, "Iterative Solution of Games by Fictitious Play", in Activity Analysis of Production and Allocation, Wiley, 1951' },
      { title: 'Julia Robinson, "An Iterative Method of Solving a Game", Annals of Mathematics 54(2), 1951' },
      { title: 'PUZZLTHINK 초이스 홀덤 공략 (규칙·족보 확률·분배 읽기)', url: 'https://puzzlthink.com/ko/choice-holdem/guide' },
    ],
  },
  en: {
    meta: {
      title: "Choice Hold'em: the one who cuts and the one who chooses — cake-cutting with cards, solved and observed | PUZZLTHINK game theory",
      description: `We solved Choice Hold'em's "one card up, one card down" split over every deal (${n(M.deals)} orderings): why the chooser wins ${M.chooserValue}% in equilibrium, why always taking the face-up card drops to ${M.alwaysUpVsBestCutter}%, and how closely ${R.n} splits in real rooms match the theory.`,
      keywords: ["Choice Hold'em strategy", "Choice Hold'em split", 'cut and choose', 'I cut you choose game theory', 'fair division', 'cake cutting'],
    },
    title: "Choice Hold'em — the one who cuts and the one who chooses",
    lead: 'One cuts the cake, the other chooses. Move it to cards: who comes out ahead?',
    intro: [
      '"You cut, I choose." This old rule for sharing a cake is where fair-division theory begins. The cutter cuts exactly in half, so either piece is fine; the chooser takes whichever looks bigger. Both are guaranteed at least half.',
      "Choice Hold'em's split is that rule. The first player is dealt two cards and lays **one face up and one face down**; the other takes one, and the first player keeps the rest. Two things differ from a cake: the cutter sees both cards while the chooser sees only one, and a card's value depends on each player's private card. Here we cut the split out as a game of its own, **solve it over every possible deal**, and set it beside the splits made in real PUZZLTHINK rooms.",
    ],
    summary: `In equilibrium the chooser wins ${M.chooserValue}%. Real choosers picked almost exactly as well as the equilibrium.`,
    sections: [
      {
        id: 'rules',
        title: 'The split',
        blocks: [
          { type: 'p', text: 'The deck is four each of 1–5, twenty cards. Each player gets one private card, three shared cards go face up, and there is a first bet. Then the first player is dealt two cards, looks, and lays one face up and one face down. The other player takes one; the first player keeps the other. Now each makes a hand from two private and three shared cards, there is a second bet, and a showdown. With only five numbers, five cards always hold at least a pair.' },
          { type: 'p', text: 'What each side knows at the split:' },
          { type: 'table', head: ['', 'Cutter (first player)', 'Chooser'], rows: [
            ['Own private card', 'known', 'known'],
            ['Three shared cards', 'known', 'known'],
            ['The two split cards', 'both known', 'only the face-up one'],
            ["The other's private card", 'unknown', 'unknown'],
            ['Decision', 'which card goes face up', 'take the face-up or the face-down card'],
          ] },
        ],
      },
      {
        id: 'model',
        title: 'The split on its own, solved',
        blocks: [
          { type: 'p', text: `To see what the split is worth we left betting out and scored only the cards: 1 for winning the showdown, ½ for a tie (carried pot), 0 for losing. We went through every order in which the seven cards can come out (three shared, two private, two split: ${n(M.deals)} orderings, each weighted by the cards left). The cutter decides per (own card, shared cards, the two split numbers); the chooser per (own card, shared cards, face-up number).` },
          { type: 'p', text: `With interests exactly opposed this is a [zero-sum game](/game-theory/zero-sum), and by the [minimax theorem](/game-theory/minimax-mixed-strategy) it has one value. We found it by **fictitious play**: ${M.iterations} rounds of each side best-responding to the other's average strategy so far, which is proven to converge in zero-sum games. The upper and lower bounds closed at ${M.bounds[0]}% and ${M.bounds[1]}%.` },
          { type: 'figure', node: valueChart('en'), caption: `The chooser's showdown score (ties count ½). Equilibrium ${M.chooserValue}%, real rooms ${R.chooserScorePct}% (whisker: 95% interval). "Always takes up" is against a cutter who knows the habit.` },
          { type: 'p', text: `If both play at random it is ${M.randomValue}%, of course. **In equilibrium, with both playing their best, the chooser wins ${M.chooserValue}%.** The cutter, despite seeing both cards, gets ${M.cutterValue}%.` },
          { type: 'p', text: 'Why does the chooser come out ahead? The chooser holds **an option**: looking at their own private card and the shared cards, they can take the number that suits them. With a private 3 and a 3 among the shared cards, a face-up 3 makes trips. The cutter must lay the cards before knowing the chooser’s hand, so cannot keep the card the chooser needs away from the face-up spot. It is the same reason the chooser of a cake is guaranteed at least half.' },
          { type: 'p', text: `The cutter's information is not worthless, though. Against a cutter who lays the cards at random, the chooser could win ${M.brVsRandomCutter}%; an equilibrium cutter brings that down to ${M.chooserValue}%. Information shaves about six points off the value of the option.` },
          { type: 'callout', tone: 'warn', title: 'The "always take the face-up card" trap', text: `What if the chooser simply always takes the face-up card? A cutter who knows it puts the card it does not want face up, and the chooser falls to **${M.alwaysUpVsBestCutter}%**. The option is worth something not because you can choose, but because the other side cannot predict your choice.` },
        ],
      },
      {
        id: 'equilibrium',
        title: 'What the equilibrium looks like',
        blocks: [
          { type: 'p', text: `When the two numbers differ, the equilibrium cutter puts **the higher card face up ${M.showHigherPct}% of the time**. The face-up card is what the chooser decides on: showing the higher card suggests a lower one underneath, while showing the lower card leaves the face-down one more uncertain. The cutter mixes the two so that the face-up number never tells for sure — the job of a [mixed strategy](/game-theory/minimax-mixed-strategy).` },
          { type: 'p', text: `The equilibrium chooser takes the face-up card only ${M.takeUpPct}% of the time overall, and **more often the higher its number** (${M.takeByUp[0].takeUpPct}% when it is a 1, ${M.takeByUp[4].takeUpPct}% when it is a 5). A high card raises the hand's rank too, so it is worth taking even when it does not pair.` },
        ],
      },
      {
        id: 'rooms',
        title: 'In real rooms',
        lead: `We counted ${R.n} one-on-one splits from friend rooms and open matches.`,
        blocks: [
          { type: 'p', text: `The window is short: room records are deleted after two days, so these are the ${R.n} splits from the ${two} one-on-one rooms still there when we counted (the ${three} three-player rooms are left out). Every rate comes with its 95% interval.` },
          { type: 'table', caption: 'Real rooms against the equilibrium', head: ['', 'Real rooms', 'Equilibrium'], rows: [
            ['Higher card face up (numbers differ)', `${R.showHigherPct}% (${R.showHigherCI[0]}–${R.showHigherCI[1]}%, ${R.hiShown + R.loShown} splits)`, `${M.showHigherPct}%`],
            ['Face-up card taken', `${R.takeUpPct}% (${R.takeUp}/${R.n})`, `${M.takeUpPct}%`],
            ['Face-up taken when it is the higher card', `${R.takeUpWhenHigherShown.pct}% (${R.takeUpWhenHigherShown.up}/${R.takeUpWhenHigherShown.n})`, `${M.takeUpWhenHigherShownPct}%`],
            ['Face-up taken when it is the lower card', `${R.takeUpWhenLowerShown.pct}% (${R.takeUpWhenLowerShown.up}/${R.takeUpWhenLowerShown.n})`, `${M.takeUpWhenLowerShownPct}%`],
            ["Chooser's showdown score", `${R.chooserScorePct}% (${R.chooserScoreCI[0]}–${R.chooserScoreCI[1]}%)`, `${M.chooserValue}% (${R.eqSameCards.chooserScorePct}% with the same cards)`],
            ['Chooser took the better card, where it mattered', `${R.hindsight.pct}% (${R.hindsight.right}/${R.hindsight.decisive})`, `${R.eqSameCards.hindsightPct}% (same cards)`],
          ] },
          { type: 'figure', node: takeChart('en'), caption: 'Real players and the equilibrium share the same slope: the higher the face-up number, the more often it is taken. Each real bar rests on only 30–47 splits, so read the slope rather than single bars.' },
          { type: 'p', text: `The last row is the striking one. In ${R.hindsight.decisive} splits the chooser's pick decided the showdown, and real players took the card that turned out better ${R.hindsight.pct}% of the time. An equilibrium chooser holding the same cards would have managed ${R.eqSameCards.hindsightPct}%. **Without doing any sums, people chose almost exactly as well as the equilibrium.**` },
          { type: 'p', text: `Cutters look a little different. They put the higher card face up ${R.showHigherPct}% of the time, below the equilibrium's ${M.showHigherPct}% and close to a coin flip; with an interval of ${R.showHigherCI[0]}–${R.showHigherCI[1]}% we cannot say they differ. One caution: **the first of the two cards went face up ${R.firstUpPct}% of the time**. The deal order is random, so this has nothing to do with the numbers, but when the clock runs out the first card is laid face up automatically, so some splits were made without a decision.` },
          { type: 'callout', tone: 'note', title: 'Why the real score beats the equilibrium', text: `Real choosers scored ${R.chooserScorePct}%, above the equilibrium's ${M.chooserValue}%, but almost exactly the equilibrium value for the same cards (${R.eqSameCards.chooserScorePct}%): this sample's cards happened to favour the chooser. Also, rounds where someone folded at the first bet never reach the split and are not in the sample. With betting included the numbers could change.` },
        ],
      },
      {
        id: 'lessons',
        title: 'Using it in a game',
        blocks: [
          { type: 'list', ordered: true, items: [
            `**The chooser has the edge.** On cards alone the equilibrium is ${M.chooserValue}% to ${M.cutterValue}%. When you are the first player, the split works against you, so be more careful at the first bet.`,
            `**Choose from your hand.** First check whether the face-up number makes a hand with your card or the shared cards. Always taking the face-up card is a leak that can drop you to ${M.alwaysUpVsBestCutter}%.`,
            '**Cut with a mix.** Always showing or always hiding the high card is readable. The equilibrium shows it roughly six times in ten.',
            '**Use what you learn.** The cutter knows exactly which card the other player took. At the second bet that is the first player’s best weapon.',
          ] },
        ],
      },
      {
        id: 'method',
        title: 'How we counted',
        blocks: [
          { type: 'list', items: [
            `**Model**: deck 1–5 × 4; every ordering of three shared, one private each and two split cards (${n(M.deals)}), weighted by the cards left. Hands compared with the game engine's own function (chHand). No betting or folding. Equilibrium by ${M.iterations} rounds of fictitious play; bounds closed at ${M.bounds[0]}–${M.bounds[1]}%.`,
            `**Real rooms**: the server records of friend rooms and open matches (ch_rounds, ch_cards); AI matches are not stored there. 4–6 December 2026 (KST), whatever was left, since room records go after two days. Of ${n(R.roundsTwoSeat)} rounds in ${two} one-on-one rooms we used the ${R.n} whose split was laid and taken.`,
            `**Definitions**: splits with two equal numbers (${R.pairSplit}) are left out of the higher-card comparison. "The better card" is the one that gave the chooser the better showdown, in splits where the two choices differed. Ties count ½ in scores.`,
            '**Privacy**: match ids and seat keys never leave the script; only counts and rates are kept.',
            "**Rerun**: `node scripts/game-theory/choice-holdem-split.ts --ts src/content/game-theory/data/choice-holdem-split.ts`",
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Hugo Steinhaus, "The Problem of Fair Division", Econometrica 16(1), 1948' },
      { title: 'Steven J. Brams, Alan D. Taylor, Fair Division: From Cake-Cutting to Dispute Resolution, Cambridge University Press, 1996' },
      { title: 'John C. Harsanyi, "Games with Incomplete Information Played by Bayesian Players, I–III", Management Science 14, 1967–68' },
      { title: 'George W. Brown, "Iterative Solution of Games by Fictitious Play", in Activity Analysis of Production and Allocation, Wiley, 1951' },
      { title: 'Julia Robinson, "An Iterative Method of Solving a Game", Annals of Mathematics 54(2), 1951' },
      { title: "PUZZLTHINK Choice Hold'em guide (rules, hand odds, reading the split)", url: 'https://puzzlthink.com/en/choice-holdem/guide' },
    ],
  },
};

export default article;
