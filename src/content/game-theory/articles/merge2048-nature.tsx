import type { GTArticle } from '../types';
import { GTBarChart } from '@/components/game-theory/GTCharts';
import { M2_NATURE as D } from '../data/merge2048-nature';

// Every number in the text comes from the generated data file (scripts/merge2048/nature.ts): 2048 challenge
// aggregates from game_results, and 200 simulated games per strategy on a rules copy checked against src/lib/merge2048.ts.
// Scheduled: goes live 2026-12-10 KST.
type Loc = 'ko' | 'en';
const H = D.humans;
const sim = (id: string) => D.sims.find((s) => s.id === id)!;
const EX = sim('expectimax'), MM = sim('minimax'), GR = sim('greedy'), CO = sim('corner'), RA = sim('random');
const n = (v: number) => v.toLocaleString('en-US');
const hm = (t: number) => H.maxDist.find((x) => x.max === t)!;
const fit = (t: number) => H.fit.find((x) => x.max === t)!;
const minMoves = (t: number) => Math.ceil(t / 2.2 - 2);
const NAMES: Record<Loc, Record<string, string>> = {
  ko: { random: '무작위', corner: '구석 고정 순서', greedy: '한 수 앞 (탐욕)', minimax: '최악 대비 (minimax)', expectimax: '기댓값 (expectimax)', humans: '사람 (챌린지)' },
  en: { random: 'random', corner: 'fixed corner order', greedy: 'one move ahead (greedy)', minimax: 'worst case (minimax)', expectimax: 'expected value (expectimax)', humans: 'people (challenge)' },
};
const ORDER = ['random', 'corner', 'greedy', 'minimax', 'expectimax'] as const;
const SHORT: Record<Loc, Record<string, string>> = {
  ko: { random: '무작위', corner: '구석\n순서', greedy: '한 수\n앞', minimax: '최악\n대비', expectimax: '기댓값', humans: '사람' },
  en: { random: 'random', corner: 'corner', greedy: 'greedy', minimax: 'minimax', expectimax: 'expecti-\nmax', humans: 'people' },
};

const reachChart = (loc: Loc) => (
  <GTBarChart
    label={loc === 'ko' ? '1024와 2048 블럭에 닿은 판의 비율' : 'Share of games reaching 1024 and 2048'}
    categories={[...ORDER.map((id) => SHORT[loc][id]), SHORT[loc].humans]}
    series={[
      { name: loc === 'ko' ? '1024 이상' : '1024 or more', values: [...ORDER.map((id) => sim(id).reach['1024']), H.reach['1024']] },
      { name: loc === 'ko' ? '2048 이상' : '2048 or more', values: [...ORDER.map((id) => sim(id).reach['2048']), H.reach['2048']] },
    ]}
    max={100}
  />
);
const humanChart = (loc: Loc) => (
  <GTBarChart
    label={loc === 'ko' ? '판이 끝났을 때 가장 큰 블럭' : 'Biggest block when the game ended'}
    categories={H.maxDist.map((x) => (x.max === 64 ? '≤64' : x.max === 4096 ? '4096+' : String(x.max)))}
    series={[
      { name: NAMES[loc].humans, values: H.maxDist.map((x) => x.pct) },
      { name: NAMES[loc].expectimax, values: EX.maxDist.map((x) => x.pct) },
    ]}
    xLabel={loc === 'ko' ? '가장 큰 블럭' : 'biggest block'}
  />
);

const article: GTArticle = {
  slug: 'merge2048-nature',
  category: 'puzzles',
  updated: '2026-12-10',
  publishAt: '2026-12-10',
  games: ['merge2048'],
  related: ['minimax-mixed-strategy', 'zero-sum', 'backward-induction', 'dominant-strategy'],
  ko: {
    meta: {
      title: '2048은 자연과 두는 게임 — 최악을 대비하면 왜 지는가 | PUZZLTHINK 게임 이론',
      description: `혼자 하는 2048에도 상대가 있어요. 새 블럭을 놓는 "자연"이에요. 실제 챌린지 ${n(H.games)}판의 기록과, 같은 규칙으로 200판씩 둔 다섯 전략(무작위·구석·탐욕·minimax·expectimax)을 비교해, 자연을 적으로 볼 때와 주사위로 볼 때 2048 도달률이 ${MM.reach['2048']}%와 ${EX.reach['2048']}%로 갈리는 이유를 풀었어요.`,
      keywords: ['2048 공략', '2048 전략', 'expectimax', 'minimax', '자연과의 게임', '결정 이론', '2048 점수 계산', '게임 이론'],
    },
    title: '2048은 자연과 두는 게임',
    lead: '새 블럭은 적이 아니라 주사위예요. 그 차이 하나가 2048에 닿을 확률을 두 배 넘게 바꿔요.',
    intro: [
      '[2048](/2048)은 혼자 하는 퍼즐이에요. 그런데 한 번 밀 때마다 빈칸 하나에 새 블럭이 생기고, 어디에 무엇이 생길지는 내가 정하지 못해요. 게임 이론에서는 이렇게 의도 없이 결과를 섞는 쪽을 **자연(nature)**이라고 불러요. 2048은 나와 자연이 번갈아 두는 2인 게임이에요.',
      `문제는 자연을 어떤 상대로 볼 것인가예요. 바둑의 상대처럼 내가 가장 싫어하는 곳에 블럭을 놓는 적으로 볼 수도 있고, 확률대로 굴러가는 주사위로 볼 수도 있어요. 이 글은 PUZZLTHINK 2048 챌린지 ${n(H.games)}판의 기록을 먼저 보고, 같은 규칙 위에서 다섯 가지 전략을 200판씩 두게 해 두 관점의 차이를 숫자로 확인해요.`,
    ],
    summary: `자연을 적으로 보면 2048 도달률 ${MM.reach['2048']}%, 주사위로 보면 ${EX.reach['2048']}%. 사람의 챌린지는 ${H.reach['2048']}%였어요.`,
    sections: [
      {
        id: 'score',
        title: '점수의 산수: 2048 하나는 최소 20,480점',
        blocks: [
          { type: 'p', text: '규칙부터 짚어요. 4×4 판에서 한 방향으로 밀면 같은 숫자끼리 합쳐지고, **합쳐서 생긴 숫자만큼 점수**가 올라요. 밀 때마다 빈칸 하나에 2(90%) 또는 4(10%)가 생겨요.' },
          { type: 'p', text: '2로만 2ᵏ 블럭 하나를 만들면 점수가 정확히 얼마일까요? 2ᵏ을 만들려면 2ᵏ⁻¹ 두 개를 만들어 합쳐야 하니, 점수를 S(k)라 하면 S(k) = 2·S(k−1) + 2ᵏ이고 S(1) = 0이에요. 풀면 **S(k) = (k−1)·2ᵏ**. 1024는 9×1024 = 9,216점, 2048은 10×2048 = 20,480점이에요. 새 블럭이 4로 생기면 2 두 개를 합친 4점이 빠지니, 4가 하나 생길 때마다 4점씩 줄어요.' },
          { type: 'table', caption: '가장 큰 블럭별: 그 블럭 하나의 최소 점수와 실제 챌린지 점수(중앙값)', head: ['가장 큰 블럭', '판 수', '(k−1)·2ᵏ', '실제 중앙값', '비율'], rows: H.fit.map((f) => [String(f.max), n(hm(f.max).n), n(f.minScore), n(f.medianScore), `${f.ratio}배`]) },
          { type: 'p', text: `실제 점수는 공식보다 ${fit(2048).ratio}~${fit(64).ratio}배 커요. 판에는 가장 큰 블럭 말고도 여러 블럭이 남아 있고, 그 블럭들도 같은 공식으로 점수를 냈으니까요. 큰 블럭일수록 비율이 1에 가까워지는 건, 판의 무게가 한 블럭으로 쏠리기 때문이에요.` },
          { type: 'p', text: `움직임 수도 거의 정해져 있어요. 한 번 밀 때마다 평균 2.2(= 0.9×2 + 0.1×4)만큼 판의 합이 늘고, 판의 합은 합쳐도 변하지 않아요. 그래서 2048 블럭이 판에 있으려면 적어도 2048 ÷ 2.2 − 2 ≈ **${minMoves(2048)}번**은 밀어야 해요. 실제로 2048에서 끝난 판의 움직임 중앙값은 ${n(hm(2048).medianMoves)}번이었어요. 2048 블럭 외의 블럭까지 만드느라 더 밀었죠.` },
        ],
      },
      {
        id: 'humans',
        title: '사람들의 챌린지: 2048은 일곱 판에 한 번꼴',
        blocks: [
          { type: 'figure', node: humanChart('ko'), caption: `노란 막대는 챌린지 ${n(H.games)}판, 파란 막대는 기댓값 전략 200판이에요.` },
          { type: 'p', text: `챌린지(되돌리기 없음)에서 판이 끝났을 때 가장 큰 블럭은 256(${hm(256).pct}%)과 512(${hm(512).pct}%)가 가장 많았어요. 1024 이상에 닿은 판이 ${H.reach['1024']}%, **2048 이상이 ${H.reach['2048']}%**, 4096 이상이 ${H.reach['4096']}%예요. 점수의 중앙값은 ${n(H.medianScore)}점, 움직임은 ${n(H.medianMoves)}번이에요.` },
          { type: 'p', text: '이 숫자를 "사람의 실력"으로 읽기 전에, 같은 규칙에서 기계적인 전략들은 어디까지 가는지 보면 기준이 생겨요. 그 전에 전략을 고르는 원칙부터 정리해요.' },
        ],
      },
      {
        id: 'nature',
        title: '자연을 어떤 상대로 볼 것인가',
        blocks: [
          { type: 'p', text: '두 사람이 하는 제로섬 게임에서는 [미니맥스](/game-theory/minimax-mixed-strategy)가 정답이에요. 상대도 합리적이라 내 약점을 찌를 테니, 최악의 경우를 가장 낫게 만드는 수가 안전해요. 체스나 장기 AI가 수를 읽는 방식이 바로 이거예요.' },
          { type: 'p', text: '자연은 다르게 움직여요. 2048의 새 블럭은 내 판을 망치려고 자리를 고르지 않아요. 빈칸 중 하나를 똑같은 확률로, 2와 4를 9:1로 고를 뿐이에요. 이런 상대에게는 결정 이론의 원칙인 **기댓값 최대화**가 맞아요. 수마다 "이 수를 두면 자연이 할 수 있는 모든 일을 확률로 평균 내면 얼마인가"를 계산해 가장 큰 쪽을 고르는 방식이고, 게임 나무에서는 이걸 **expectimax**라고 불러요. 최댓값을 고르는 내 차례와 평균을 내는 자연의 차례가 번갈아 나와요.' },
          { type: 'callout', tone: 'note', title: '최악 대비(maximin)는 언제 맞을까', text: '통계학자 아브라함 발트는 확률을 전혀 모를 때 최악의 경우를 최대화하는 기준(maximin)을 제안했어요. 확률을 모르면 신중한 선택이에요. 하지만 2048처럼 확률을 정확히 아는 상대에게 이 기준을 쓰면, 일어날 확률이 아주 낮은 최악을 피하느라 대부분의 경우에 좋은 수를 버리게 돼요.' },
        ],
      },
      {
        id: 'simulation',
        title: '다섯 전략, 200판씩',
        blocks: [
          { type: 'p', text: '같은 규칙을 빠르게 돌리는 엔진을 스크립트로 만들고, 게임의 실제 이동 함수와 무작위로 2만 번 넘게 밀어 맞대어 결과가 한 칸도 다르지 않은 걸 확인했어요. 그 위에 다섯 전략을 두고, 똑같은 200개의 씨앗(새 블럭이 생기는 순서)으로 한 판씩 두게 했어요.' },
          { type: 'list', items: [
            '**무작위**: 움직일 수 있는 방향 중 아무거나.',
            '**구석 고정 순서**: 아래, 왼쪽, 오른쪽, 위 순서로 되는 것부터. "큰 블럭은 구석에" 요령을 그대로 옮긴 거예요.',
            '**한 수 앞(탐욕)**: 네 방향을 밀어 본 판을 평가해 가장 좋은 쪽. 평가는 빈칸 수, 바로 합칠 수 있는 짝, 가장 큰 블럭이 구석에 있는지, 줄이 큰 순서로 이어지는지를 더한 점수예요.',
            '**최악 대비(minimax)**: 내가 밀고, 자연이 **가장 나쁜** 칸과 숫자에 블럭을 놓고, 내가 한 번 더 민 판을 평가해요.',
            '**기댓값(expectimax)**: 같은 깊이를 읽되, 자연의 차례는 모든 칸과 숫자의 **확률 평균**으로 계산해요.',
          ] },
          { type: 'figure', node: reachChart('ko'), caption: '전략마다 200판, 사람은 챌린지 기록이에요.' },
          { type: 'table', caption: '전략별 200판의 결과', head: ['전략', '점수 중앙값', '움직임 중앙값', '512 이상', '1024 이상', '2048 이상', '4096 이상'], rows: ORDER.map((id) => { const s = sim(id); return [NAMES.ko[id], n(s.medianScore), n(s.medianMoves), `${s.reach['512']}%`, `${s.reach['1024']}%`, `${s.reach['2048']}%`, `${s.reach['4096']}%`]; }) },
          { type: 'p', text: `읽는 깊이와 평가가 똑같은데도, **자연을 주사위로 본 기댓값 전략은 2048에 ${EX.reach['2048']}%**, **적으로 본 최악 대비 전략은 ${MM.reach['2048']}%**에 닿았어요. 판이 끝나기까지 움직인 수도 ${n(EX.medianMoves)}번 대 ${n(MM.medianMoves)}번으로, 최악 대비 쪽이 훨씬 일찍 막혔어요.` },
          { type: 'p', text: '이유는 계산 방식에 있어요. 최악 대비 전략은 "이 수를 두면 빈칸이 하나 남는데, 하필 거기에 4가 생기면 끝난다"는 경우를 실제로 일어날 일처럼 다뤄요. 그래서 대부분의 판에서 괜찮은 수를 버리고 덜 막히는 수만 고르다가, 결국 판을 정리할 기회를 놓쳐요. 기댓값 전략은 같은 위험을 "확률이 몇 %인 일"로 계산해서, 감수할 만하면 감수해요.' },
        ],
      },
      {
        id: 'corner',
        title: '구석 요령은 반쪽짜리 답',
        blocks: [
          { type: 'p', text: `"큰 블럭을 구석에 두라"는 요령을 순서 하나로 굳힌 구석 전략은 무작위(256 이상 ${RA.reach['256']}%)보다는 훨씬 낫지만, 512에 닿은 판이 ${CO.reach['512']}%뿐이에요. 고정된 순서는 판을 보지 않으니, 위로 밀 수밖에 없는 순간에 구석이 깨져요. 판을 보는 한 수 앞 전략은 512에 ${GR.reach['512']}% 닿았고, 점수 중앙값 ${n(GR.medianScore)}점은 **사람의 중앙값 ${n(H.medianScore)}점과 거의 같아요**.` },
          { type: 'p', text: '한 수 앞과 기댓값 전략의 차이는 "자연의 다음 수까지 생각하느냐"뿐이에요. 그 한 단계가 1024 도달률을 ' + `${GR.reach['1024']}%에서 ${EX.reach['1024']}%로 바꿨어요. 사람의 기록이 탐욕 전략과 비슷한 자리에 있다는 건, 많은 판이 "지금 밀면 어떻게 되나"까지만 보고 두어진다는 뜻으로 읽을 수 있어요.` },
          { type: 'callout', tone: 'warn', title: '비교의 한계', text: '사람 기록에는 연습 삼아 가볍게 둔 판도, 랭킹을 노리고 오래 둔 판도 섞여 있어요. 반대로 스크립트 전략은 한 판도 대충 두지 않아요. 그래서 이 비교는 "사람이 탐욕 전략만큼 둔다"가 아니라 "탐욕 전략만으로 사람의 중간 기록에 닿는다"는 기준선으로 읽어 주세요.' },
        ],
      },
      {
        id: 'lessons',
        title: '게임에서 써먹기',
        blocks: [
          { type: 'list', ordered: true, items: [
            `**최악이 아니라 흔한 경우를 보세요.** 빈칸 하나에 4가 생기는 최악만 피하다 보면 판이 오히려 막혀요. 최악 대비 전략의 2048 도달률은 기댓값 전략의 절반도 안 됐어요(${MM.reach['2048']}% 대 ${EX.reach['2048']}%).`,
            '**한 수 더: 밀고 나서 생길 블럭까지.** 밀기 전에 "어느 칸이 비고, 거기에 2가 생기면 다음에 무엇을 밀 수 있나"를 한 번 더 보세요. 한 수 앞과 기댓값 전략의 차이가 그 한 단계예요.',
            '**구석은 순서가 아니라 목표.** 정해진 순서로 미는 것보다, 가장 큰 블럭이 구석에 남는지와 줄이 큰 순서로 이어지는지를 보고 고르는 편이 훨씬 멀리 가요.',
            `**점수로 내 위치 읽기.** 2048 블럭 하나는 최소 20,480점, 실제로는 2만 7천 점 안팎에서 끝나요. ${n(H.medianScore)}점이 챌린지의 중간이에요.`,
          ] },
          { type: 'p', text: '[2048 챌린지](/2048)에서 이번엔 "다음에 생길 블럭"까지 세어 보세요.' },
        ],
      },
      {
        id: 'method',
        title: '어떻게 셌나',
        blocks: [
          { type: 'list', items: [
            `**사람 기록**: game_results의 2048 챌린지(되돌리기 없음) ${n(H.games)}판, ${H.period.from}~${H.period.to}, 플레이어 ${H.players}명. 되돌리기가 있는 자유 플레이는 뺐어요. 가장 큰 블럭, 점수, 움직임 수만 읽었고 개인을 알 수 있는 값은 쓰지 않았어요.`,
            '**엔진**: src/lib/merge2048.ts의 규칙(밀기, 한 블럭은 한 번만 합치기, 합친 값이 점수, 바뀐 판에만 새 블럭 2(90%)/4(10%))을 빠르게 다시 짜고, 실제 move()와 무작위로 2만 번 넘게 밀어 맞대어 같은 결과인지 확인했어요.',
            '**전략**: 다섯 전략 모두 같은 씨앗 1~200으로 한 판씩. 탐색 전략 셋은 같은 평가 함수(빈칸, 바로 합칠 짝, 구석의 가장 큰 블럭, 줄의 순서)를 써요. 최악 대비와 기댓값 전략은 내 수 → 자연 → 내 수까지 읽어요.',
            '**다시 세기**: `node scripts/merge2048/nature.ts --ts src/content/game-theory/data/merge2048-nature.ts` (1분 남짓)',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Abraham Wald, Statistical Decision Functions, Wiley, 1950' },
      { title: 'Donald Michie, "Game-playing and game-learning automata", in Advances in Programming and Non-numerical Computation, Pergamon, 1966 (expectiminimax)' },
      { title: 'Stuart Russell, Peter Norvig, Artificial Intelligence: A Modern Approach, 4th ed., ch. 5 (stochastic games), 2020' },
      { title: 'Marcin Szubert, Wojciech Jaśkowski, "Temporal Difference Learning of N-Tuple Networks for the Game 2048", IEEE Conference on Computational Intelligence and Games, 2014' },
      { title: 'Gabriele Cirulli, 2048 (2014)', url: 'https://github.com/gabrielecirulli/2048' },
      { title: 'PUZZLTHINK 2048 공략 (규칙·구석 전략·점수)', url: 'https://puzzlthink.com/ko/2048/guide' },
    ],
  },
  en: {
    meta: {
      title: '2048 is a game against nature — why planning for the worst loses | PUZZLTHINK game theory',
      description: `Solo 2048 still has an opponent: "nature", which places the new tiles. We compared ${n(H.games)} real challenge games with five strategies played 200 times each on the same rules (random, corner, greedy, minimax, expectimax). Treat nature as an enemy and 2048 is reached in ${MM.reach['2048']}% of games; treat it as dice and ${EX.reach['2048']}%.`,
      keywords: ['2048 strategy', '2048 tips', 'expectimax', 'minimax', 'game against nature', 'decision theory', '2048 score', 'game theory'],
    },
    title: '2048 is a game against nature',
    lead: 'The new tile is dice, not an enemy. That one difference more than doubles the chance of reaching 2048.',
    intro: [
      '[2048](/2048) is a solo puzzle. Yet after every slide a new tile appears in an empty cell, and you do not choose where or what. Game theory calls a player who mixes in outcomes without intent **nature**. 2048 is a two-player game in which you and nature take turns.',
      `The question is what kind of opponent nature is. It can be treated like a Go opponent, dropping the tile where you least want it, or like dice that roll by known odds. This article first looks at ${n(H.games)} PUZZLTHINK 2048 challenge games, then lets five strategies play 200 games each on the same rules to put numbers on the difference between the two views.`,
    ],
    summary: `Treat nature as an enemy: 2048 in ${MM.reach['2048']}% of games. Treat it as dice: ${EX.reach['2048']}%. People's challenge games: ${H.reach['2048']}%.`,
    sections: [
      {
        id: 'score',
        title: 'Score arithmetic: one 2048 is at least 20,480 points',
        blocks: [
          { type: 'p', text: 'First the rules. Slide the 4×4 board one way and equal numbers merge; **the merged value is added to the score**. After every slide a 2 (90%) or a 4 (10%) appears in an empty cell.' },
          { type: 'p', text: 'How many points does a single 2ᵏ tile built only from 2s give? To make 2ᵏ you make two 2ᵏ⁻¹ and merge them, so with S(k) the score, S(k) = 2·S(k−1) + 2ᵏ and S(1) = 0. Solved: **S(k) = (k−1)·2ᵏ**. A 1024 is 9 × 1024 = 9,216 points; a 2048 is 10 × 2048 = 20,480. A tile that spawns as a 4 skips the 4 points of merging two 2s, so each spawned 4 costs 4 points.' },
          { type: 'table', caption: 'By biggest block: the minimum score of that one block, and real challenge scores (median)', head: ['Biggest block', 'Games', '(k−1)·2ᵏ', 'Real median', 'Ratio'], rows: H.fit.map((f) => [String(f.max), n(hm(f.max).n), n(f.minScore), n(f.medianScore), `×${f.ratio}`]) },
          { type: 'p', text: `Real scores are ${fit(2048).ratio} to ${fit(64).ratio} times the formula: the board holds other blocks besides the biggest, and they scored by the same rule. The ratio approaches 1 for bigger blocks because the board's weight piles into one block.` },
          { type: 'p', text: `The number of slides is nearly fixed too. Each slide adds 2.2 on average (0.9 × 2 + 0.1 × 4) to the board's total, and merging never changes the total. So a 2048 on the board takes at least 2048 ÷ 2.2 − 2 ≈ **${minMoves(2048)} slides**. Real games that ended with a 2048 took a median of ${n(hm(2048).medianMoves)}: the other blocks on the board cost slides as well.` },
        ],
      },
      {
        id: 'humans',
        title: "People's challenge games: 2048 about once in seven",
        blocks: [
          { type: 'figure', node: humanChart('en'), caption: `Yellow: ${n(H.games)} challenge games. Blue: 200 games of the expected-value strategy.` },
          { type: 'p', text: `In the challenge (no undo), the most common biggest block at the end was 256 (${hm(256).pct}%) or 512 (${hm(512).pct}%). ${H.reach['1024']}% of games reached 1024 or more, **${H.reach['2048']}% reached 2048**, and ${H.reach['4096']}% reached 4096. The median score is ${n(H.medianScore)} and the median game is ${n(H.medianMoves)} slides.` },
          { type: 'p', text: 'Before reading this as "human skill", it helps to see how far mechanical strategies go on the same rules. First, the principle for choosing a strategy.' },
        ],
      },
      {
        id: 'nature',
        title: 'What kind of opponent is nature?',
        blocks: [
          { type: 'p', text: 'In a two-player zero-sum game, [minimax](/game-theory/minimax-mixed-strategy) is the answer: the opponent is rational and will hit your weakest spot, so the safe move makes the worst case as good as possible. That is how chess and janggi programs read moves.' },
          { type: 'p', text: "Nature behaves differently. 2048's new tile does not pick its cell to ruin your board; it takes any empty cell with equal chance, and a 2 or a 4 at nine to one. Against such an opponent the decision-theory rule is to **maximise the expected value**: for each move, average over everything nature can do, weighted by probability, and pick the largest. In a game tree this is **expectimax**: your turns take the maximum, nature's turns take the average." },
          { type: 'callout', tone: 'note', title: 'When is planning for the worst right?', text: 'The statistician Abraham Wald proposed maximising the worst case (maximin) for decisions where the probabilities are unknown. Without odds it is a careful choice. Against an opponent whose odds are known exactly, as in 2048, it makes you give up moves that are good almost always, just to dodge a worst case that rarely happens.' },
        ],
      },
      {
        id: 'simulation',
        title: 'Five strategies, 200 games each',
        blocks: [
          { type: 'p', text: "We wrote a fast engine of the same rules and checked it against the game's own move function on more than 20,000 random slides: not one cell differed. Five strategies then played one game on each of the same 200 seeds (the order in which tiles appear)." },
          { type: 'list', items: [
            '**Random**: any slide that changes the board.',
            '**Fixed corner order**: down, left, right, up, the first that works. The "keep the big block in a corner" tip, as a rule.',
            '**One move ahead (greedy)**: score the board after each of the four slides and take the best. The score adds empty cells, merges ready to happen, whether the biggest block is in a corner, and whether rows and columns run in order.',
            '**Worst case (minimax)**: you slide, nature places the **worst** tile in the **worst** cell, you slide again, then the board is scored.',
            '**Expected value (expectimax)**: the same depth, but nature\'s turn is the **probability-weighted average** over every cell and value.',
          ] },
          { type: 'figure', node: reachChart('en'), caption: 'Strategies: 200 games each. People: challenge records.' },
          { type: 'table', caption: 'Results of 200 games per strategy', head: ['Strategy', 'Median score', 'Median slides', '512+', '1024+', '2048+', '4096+'], rows: ORDER.map((id) => { const s = sim(id); return [NAMES.en[id], n(s.medianScore), n(s.medianMoves), `${s.reach['512']}%`, `${s.reach['1024']}%`, `${s.reach['2048']}%`, `${s.reach['4096']}%`]; }) },
          { type: 'p', text: `With the same depth and the same evaluation, **the strategy that treats nature as dice reached 2048 in ${EX.reach['2048']}% of games**, and **the one that treats it as an enemy in ${MM.reach['2048']}%**. Games lasted ${n(EX.medianMoves)} against ${n(MM.medianMoves)} slides: the worst-case player got stuck much earlier.` },
          { type: 'p', text: 'The reason is in the arithmetic. The worst-case player treats "this leaves one empty cell, and if a 4 lands exactly there I am finished" as if it will happen. It keeps discarding moves that are fine on most boards for ones that block less, and misses the chances to tidy up. The expected-value player prices the same danger as "an event with this many per cent" and accepts it when it is worth it.' },
        ],
      },
      {
        id: 'corner',
        title: 'The corner tip is half an answer',
        blocks: [
          { type: 'p', text: `The fixed corner order, the "keep the big block in a corner" tip turned into a rule, is far better than random (256 or more in ${RA.reach['256']}%) but reaches 512 in only ${CO.reach['512']}% of games. A fixed order never looks at the board, so the corner breaks the moment the only legal slide is up. The greedy player, which does look, reached 512 in ${GR.reach['512']}%, and its median score of ${n(GR.medianScore)} is **almost exactly people's median of ${n(H.medianScore)}**.` },
          { type: 'p', text: `The only difference between greedy and expectimax is whether nature's next move is considered. That one step moves the 1024 rate from ${GR.reach['1024']}% to ${EX.reach['1024']}%. People landing next to the greedy strategy suggests that many games are played looking only at "what happens if I slide now".` },
          { type: 'callout', tone: 'warn', title: 'Limits of the comparison', text: 'People\'s records mix casual warm-up games with long ranking attempts, while the scripted players never play a careless game. Read the comparison as a baseline, "greedy alone reaches the middle of human records", not as "people play like the greedy strategy".' },
        ],
      },
      {
        id: 'lessons',
        title: 'Using it in a game',
        blocks: [
          { type: 'list', ordered: true, items: [
            `**Plan for the common case, not the worst.** Dodging the one-cell-left-and-a-4-lands disaster jams the board instead. The worst-case player reached 2048 less than half as often as the expected-value player (${MM.reach['2048']}% vs ${EX.reach['2048']}%).`,
            '**One step more: the tile that will appear.** Before sliding, ask which cells will be empty and what you could slide next if a 2 lands there. That single step is the gap between greedy and expectimax.',
            '**The corner is a goal, not an order.** Choosing by whether the biggest block stays in its corner and the rows stay in order goes much further than sliding in a fixed order.',
            `**Read your place from the score.** One 2048 is at least 20,480 points; in practice such games end around 27,000. ${n(H.medianScore)} is the middle of the challenge.`,
          ] },
          { type: 'p', text: 'In the [2048 challenge](/2048), try counting the next tile too.' },
        ],
      },
      {
        id: 'method',
        title: 'How we counted',
        blocks: [
          { type: 'list', items: [
            `**People**: ${n(H.games)} 2048 challenge games (no undo) in game_results, ${H.period.from} to ${H.period.to}, ${H.players} players. Free play (with undo) is left out. Only the biggest block, score and slide count were read; nothing that identifies a person.`,
            '**Engine**: the rules of src/lib/merge2048.ts (slide, one merge per block per slide, merged value as score, a 2 at 90% / 4 at 10% only after a slide that changes the board) rewritten for speed and checked against the real move() on more than 20,000 random slides.',
            '**Strategies**: all five on the same seeds 1–200. The three searching players share one evaluation (empty cells, merges ready, biggest block in a corner, rows in order). Minimax and expectimax read your slide → nature → your slide.',
            '**Rerun**: `node scripts/merge2048/nature.ts --ts src/content/game-theory/data/merge2048-nature.ts` (about a minute)',
          ] },
        ],
      },
    ],
    refs: [
      { title: 'Abraham Wald, Statistical Decision Functions, Wiley, 1950' },
      { title: 'Donald Michie, "Game-playing and game-learning automata", in Advances in Programming and Non-numerical Computation, Pergamon, 1966 (expectiminimax)' },
      { title: 'Stuart Russell, Peter Norvig, Artificial Intelligence: A Modern Approach, 4th ed., ch. 5 (stochastic games), 2020' },
      { title: 'Marcin Szubert, Wojciech Jaśkowski, "Temporal Difference Learning of N-Tuple Networks for the Game 2048", IEEE Conference on Computational Intelligence and Games, 2014' },
      { title: 'Gabriele Cirulli, 2048 (2014)', url: 'https://github.com/gabrielecirulli/2048' },
      { title: 'PUZZLTHINK 2048 guide (rules, corner strategy, score)', url: 'https://puzzlthink.com/en/2048/guide' },
    ],
  },
};

export default article;
